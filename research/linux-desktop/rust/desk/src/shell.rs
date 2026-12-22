//! The desktop itself: what is on it, where, and what a click does.
use crate::plane::{Paper, Plane, Shader, Tone};
use crate::wayland::Wayland;
use relief::{
    Bitmap, Blit, Ink, MenuItem, TITLE_BAR, draw_bar_trigger, draw_desktop_icon, draw_dock_icon, draw_menu_panel,
    draw_pill, draw_user, draw_window, icon, measure_text, menu_tops, text_bitmap,
};
use smithay::{
    backend::{
        input::{
            AbsolutePositionEvent, Axis, ButtonState, Event, InputBackend, InputEvent, KeyboardKeyEvent,
            PointerAxisEvent, PointerButtonEvent,
        },
        renderer::{
            element::{
                Kind,
                surface::{WaylandSurfaceRenderElement, render_elements_from_surface_tree},
            },
            gles::GlesRenderer,
        },
    },
    desktop::{PopupManager, Window, WindowSurfaceType},
    input::{
        keyboard::FilterResult,
        pointer::{AxisFrame, ButtonEvent, MotionEvent},
    },
    output::Output,
    reexports::{
        calloop::{EventLoop, LoopSignal},
        wayland_protocols::xdg::shell::server::xdg_toplevel::State,
        wayland_server::{Display, DisplayHandle, protocol::wl_surface::WlSurface},
    },
    utils::{Logical, Physical, Point, SERIAL_COUNTER},
};
use std::{
    ffi::OsString,
    process::Command,
    sync::LazyLock,
    time::{Duration, Instant},
};

smithay::backend::renderer::element::render_elements! {
    pub Layer<=GlesRenderer>;
    Plane=Plane,
    Surface=WaylandSurfaceRenderElement<GlesRenderer>,
}

/// Device pixels per logical pixel: what the screen is told to be. Applications draw at this scale.
pub fn scale() -> i32 {
    static SCALE: LazyLock<i32> = LazyLock::new(|| number("DESK_SCALE").unwrap_or(1));
    *SCALE
}

/// Device pixels per tile. Three logical pixels is the everyday pitch, but below four device
/// pixels the space round a tile leaves too little of the tile, and that space is Relief.
pub fn tile() -> i32 {
    static TILE: LazyLock<i32> = LazyLock::new(|| number("DESK_TILE").unwrap_or((3 * scale()).max(4)));
    *TILE
}

fn number(name: &str) -> Option<i32> {
    std::env::var(name).ok()?.parse().ok()
}

/// Device pixels for a length measured where a tile is three.
fn px(n: i32) -> i32 {
    n * tile() / 3
}

const BAR: i32 = 27;
/// The corner that resizes a window. It lies on top of the application.
const GRIP: i32 = 14;
const LEFT: u32 = 0x110;
const DOCK: [(&str, &str); 9] = [
    ("disk", "Finder"),
    ("note", "Messages"),
    ("mail", "Mail"),
    ("paint", "Paint"),
    ("calculator", "Calculator"),
    ("clock", "Clock"),
    ("settings", "Settings"),
    ("terminal", "Terminal"),
    ("trash-full", "Trash"),
];
const TERMINAL: usize = 7;
const ICONS: [(&str, &str); 3] = [("disk", "Relief HD"), ("folder", "Documents"), ("text", "Read Me")];
const MENUS: [&str; 4] = ["File", "Edit", "Special", "Help"];
const FILE: [MenuItem; 4] = [
    MenuItem::Item {
        label: "New Terminal",
        shortcut: "",
        disabled: false,
    },
    MenuItem::Item {
        label: "Close Window",
        shortcut: "",
        disabled: false,
    },
    MenuItem::Divider,
    MenuItem::Item {
        label: "Lock Screen",
        shortcut: "",
        disabled: false,
    },
];
const USERS: [(&str, &str); 3] = [
    ("Ada Lovelace", "user"),
    ("Charles Babbage", "star"),
    ("Guest", "sparkle"),
];

/// A rectangle in tiles.
#[derive(Clone, Copy)]
struct Frame {
    x: i32,
    y: i32,
    w: i32,
    h: i32,
}

impl Frame {
    /// The room for the application: where it is, in device pixels, and its size, in logical ones.
    fn body(&self) -> (Point<i32, Physical>, (i32, i32)) {
        let at = ((self.x + 2) * tile(), (self.y + BAR + TITLE_BAR + 2) * tile());
        let size = |tiles: i32| tiles * tile() / scale();
        (at.into(), (size(self.w - 5), size(self.h - TITLE_BAR - 5)))
    }
}

pub struct Program {
    pub window: Window,
    frame: Frame,
    drawn: Option<(Plane, String, bool)>,
    grip: Option<Plane>,
}

impl Program {
    /// An application may refuse to be as small as its frame. Then the frame gives way.
    pub fn grow(&mut self) {
        let size = self.window.geometry().size;
        let tiles = |n: i32| (n * scale() + tile() - 1) / tile();
        let (w, h) = (tiles(size.w) + 5, tiles(size.h) + TITLE_BAR + 5);
        if w > self.frame.w || h > self.frame.h {
            (self.frame.w, self.frame.h) = (self.frame.w.max(w), self.frame.h.max(h));
            self.drawn = None;
        }
    }
}

enum Drag {
    Move { from: (f64, f64), start: Frame },
    Size { from: (f64, f64), start: Frame },
}

/// Everything that is not a window, back to front.
#[derive(Default)]
struct Scenery {
    paper: Vec<Plane>,
    dock: Vec<Plane>,
    menu: Vec<Plane>,
}

pub struct Desk {
    pub wayland: Wayland,
    pub display: DisplayHandle,
    pub socket: OsString,
    pub stop: LoopSignal,
    pub output: Output,
    pub popups: PopupManager,
    /// Something changed that is not on the screen yet.
    pub stale: bool,
    /// Back to front; the last one is active.
    pub programs: Vec<Program>,
    born: Instant,
    shader: Shader,
    scenery: Option<Scenery>,
    locked: bool,
    user: usize,
    menu: Option<Option<usize>>,
    hovered: Option<usize>,
    drag: Option<Drag>,
    at: (f64, f64),
    time: String,
    opened: i32,
    program: String,
}

fn clock() -> (String, String) {
    let now = std::env::var("DESK_NOW")
        .ok()
        .and_then(|t| t.parse::<jiff::civil::DateTime>().ok());
    let now = now.unwrap_or_else(|| jiff::Zoned::now().datetime());
    (
        now.strftime("%I:%M %p").to_string(),
        now.strftime("%A, %B %-d").to_string(),
    )
}

impl Desk {
    pub fn new(
        events: &EventLoop<Desk>,
        display: Display<Desk>,
        output: Output,
        r: &mut GlesRenderer,
    ) -> Result<Self, Box<dyn std::error::Error>> {
        let dh = display.handle();
        let (wayland, socket) = Wayland::new(events, display);
        Ok(Self {
            wayland,
            display: dh,
            socket,
            stop: events.get_signal(),
            output,
            popups: PopupManager::default(),
            stale: true,
            programs: vec![],
            born: Instant::now(),
            shader: Shader::new(r)?,
            scenery: None,
            locked: std::env::var_os("DESK_UNLOCKED").is_none(),
            user: 0,
            menu: None,
            hovered: None,
            drag: None,
            at: (0.0, 0.0),
            time: String::new(),
            opened: 0,
            program: std::env::var("DESK_PROGRAM").unwrap_or("foot".into()),
        })
    }

    fn screen(&self) -> (i32, i32) {
        self.output.current_mode().map_or((1280, 800), |m| (m.size.w, m.size.h))
    }

    pub fn resized(&mut self) {
        self.redo();
    }

    fn redo(&mut self) {
        self.scenery = None;
        self.stale = true;
    }

    pub fn tick(&mut self) {
        if clock().0 != self.time {
            self.redo();
        }
    }

    /// Tells applications that their last picture is on the screen, so that they draw the next one.
    pub fn shown(&mut self) {
        for p in &self.programs {
            let output = self.output.clone();
            p.window
                .send_frame(&self.output, self.born.elapsed(), Some(Duration::ZERO), |_, _| {
                    Some(output.clone())
                });
        }
        self.popups.cleanup();
    }

    // -------------------------------------------------------- what it looks like

    fn dock_at(&self) -> (i32, i32) {
        let (w, h) = self.screen();
        ((w - 362 * tile()) / 2, h - 57 * tile())
    }

    fn user_boxes(&self) -> Vec<(i32, i32, i32, i32)> {
        let widths = USERS.map(|(name, _)| ((measure_text(name) + 12).max(64)) * tile());
        let (w, h) = self.screen();
        let mut x = (w - widths.iter().sum::<i32>() - 2 * px(24)) / 2;
        let boxes = widths.map(|w| {
            let at = x;
            x += w + px(24);
            (at, h / 2 + px(8), w, 67 * tile())
        });
        boxes.to_vec()
    }

    fn scenery(&self, r: &mut GlesRenderer) -> Scenery {
        let (w, h) = self.screen();
        let mut s = Scenery::default();
        let (time, date) = clock();
        let tone = if self.locked { Tone::pale() } else { Tone::deep() };
        let shader = &self.shader;
        let mut lay = |b: &Bitmap, x: i32, y: i32, device: i32| {
            s.paper
                .push(Plane::new(r, shader, b, (x, y), device, Paper::Behind(h), tone));
        };
        lay(&Bitmap::new(w / tile() + 1, h / tile() + 1), 0, 0, tile());
        if self.locked {
            let big = text_bitmap(&time);
            lay(&big, (w - big.width * 4 * tile()) / 2, h / 2 - px(208), 4 * tile());
            let date = text_bitmap(&date);
            lay(
                &date,
                (w - date.width * tile() + px(1)) / 2,
                h / 2 - px(70),
                tile(),
            );
            for (i, ((name, avatar), at)) in USERS.iter().zip(self.user_boxes()).enumerate() {
                lay(&draw_user(name, avatar, i == self.user), at.0, at.1, tile());
            }
            return s;
        }
        lay(&icon("sparkle"), px(15), px(21), tile());
        let mut x = px(63);
        for (i, name) in MENUS.iter().enumerate() {
            let b = draw_bar_trigger(name, i == 0 && self.menu.is_some());
            lay(&b, x, px(9), tile());
            x += b.width * tile() + tile();
        }
        let time = text_bitmap(&time);
        lay(&time, w - px(15) - time.width * tile(), px(24), tile());
        lay(Bitmap::new(w / tile(), 1).hline(0, 0, w / tile()), 0, px(78), tile());
        for (i, (name, label)) in ICONS.iter().enumerate() {
            lay(
                &draw_desktop_icon(name, label, false),
                w - px(246),
                px(105 + 165 * i as i32),
                tile(),
            );
        }

        let (dx, dy) = self.dock_at();
        let own = Paper::Shared(h);
        let mut shelf = draw_pill(362, 54);
        for (i, (name, label)) in DOCK.iter().enumerate() {
            let on = self.hovered == Some(i);
            let left = 15 + 37 * i as i32;
            shelf.blit(
                &draw_dock_icon(name, i == TERMINAL && !self.programs.is_empty()),
                left,
                if on { 5 } else { 10 },
                Blit::Or,
            );
            if on {
                let width = measure_text(label);
                let width = width + width % 2 + 10;
                let mut b = Bitmap::new(width, 16);
                b.fill_round(0, 0, width, 16, 4, Ink::Lit);
                relief::draw_text(&mut b, label, 5, 4, Ink::Clear, i32::MAX);
                s.dock.push(Plane::new(
                    r,
                    shader,
                    &b,
                    (dx + (left + (36 - width) / 2) * tile(), dy - px(48)),
                    tile(),
                    own,
                    tone,
                ));
            }
        }
        s.dock.push(Plane::new(r, shader, &shelf, (dx, dy), tile(), own, tone));
        if let Some(active) = self.menu {
            let b = draw_menu_panel(&FILE, active);
            s.menu
                .push(Plane::new(r, shader, &b, (px(63), px(69)), tile(), own, tone));
        }
        s
    }

    pub fn elements(&mut self, r: &mut GlesRenderer) -> Vec<Layer> {
        if self.scenery.is_none() {
            self.scenery = Some(self.scenery(r));
            self.time = clock().0;
        }
        let scenery = self.scenery.take().expect("scenery just drawn");
        let mut out: Vec<Layer> = vec![];
        let front = |out: &mut Vec<Layer>, planes: &[Plane]| out.extend(planes.iter().rev().cloned().map(Layer::from));
        front(&mut out, &scenery.menu);
        front(&mut out, &scenery.dock);
        let top = self.programs.len().saturating_sub(1);
        if !self.locked {
            for (i, p) in self.programs.iter_mut().enumerate().rev() {
                let Some(surface) = p.window.toplevel().map(|t| t.wl_surface().clone()) else {
                    continue;
                };
                let at = p.frame.body().0;
                if i == top {
                    let grip = p.grip.get_or_insert_with(|| {
                        let mut b = Bitmap::new(GRIP, GRIP);
                        b.frame_rect(0, 0, GRIP, GRIP).frame_rect(3, 3, 8, 8);
                        Plane::new(r, &self.shader, &b, (0, 0), tile(), Paper::Own, Tone::pale())
                    });
                    let Frame { x, y, w, h } = p.frame;
                    grip.move_to((x + w - GRIP) * tile(), (y + BAR + h - GRIP) * tile());
                    out.push(grip.clone().into());
                }
                for (popup, offset) in PopupManager::popups_for_surface(&surface) {
                    let at = at + (offset - popup.geometry().loc).to_physical(scale());
                    out.extend(render_elements_from_surface_tree(
                        r,
                        popup.wl_surface(),
                        at,
                        scale() as f64,
                        1.0,
                        Kind::Unspecified,
                    ));
                }
                let inner = at - p.window.geometry().loc.to_physical(scale());
                out.extend(render_elements_from_surface_tree(
                    r,
                    &surface,
                    inner,
                    scale() as f64,
                    1.0,
                    Kind::Unspecified,
                ));
                let title = crate::wayland::title(&surface);
                if p.drawn
                    .as_ref()
                    .is_none_or(|(_, t, on)| *t != title || *on != (i == top))
                {
                    let Frame { w, h, .. } = p.frame;
                    let b = draw_window(&relief::Window {
                        width: w,
                        height: h,
                        title: &title,
                        active: i == top,
                        collapsed: false,
                        minimizable: false,
                    });
                    let plane = Plane::new(r, &self.shader, &b, (0, 0), tile(), Paper::Own, Tone::pale());
                    p.drawn = Some((plane, title, i == top));
                }
                if let Some((plane, ..)) = &mut p.drawn {
                    plane.move_to(p.frame.x * tile(), (p.frame.y + BAR) * tile());
                    out.push(plane.clone().into());
                }
            }
        }
        front(&mut out, &scenery.paper);
        self.scenery = Some(scenery);
        out
    }

    // -------------------------------------------------------- windows

    pub fn open(&mut self, window: Window) {
        let step = 14 * (self.opened % 6);
        self.opened += 1;
        let p = Program {
            window,
            frame: Frame {
                x: 24 + step,
                y: 16 + step,
                w: 232,
                h: 132,
            },
            drawn: None,
            grip: None,
        };
        self.fit(&p);
        self.programs.push(p);
        self.focus_top();
        self.redo();
    }

    pub fn closed(&mut self, surface: &WlSurface) {
        self.programs
            .retain(|p| p.window.toplevel().is_none_or(|t| t.wl_surface() != surface));
        self.focus_top();
        self.redo();
    }

    fn fit(&self, p: &Program) {
        let Some(top) = p.window.toplevel() else { return };
        top.with_pending_state(|s| {
            s.size = Some(p.frame.body().1.into());
            // Relief draws the frame, so an application should fill its room to the corners.
            for state in [State::TiledLeft, State::TiledRight, State::TiledTop, State::TiledBottom] {
                s.states.set(state);
            }
        });
    }

    fn focus_top(&mut self) {
        let last = self.programs.len().saturating_sub(1);
        for (i, p) in self.programs.iter().enumerate() {
            p.window.set_activated(i == last && !self.locked);
            if let Some(t) = p.window.toplevel().filter(|t| t.is_initial_configure_sent()) {
                t.send_pending_configure();
            }
        }
        let to = self
            .programs
            .last()
            .filter(|_| !self.locked)
            .and_then(|p| p.window.toplevel());
        let to = to.map(|t| t.wl_surface().clone());
        let keyboard = self.wayland.seat.get_keyboard().expect("a keyboard");
        keyboard.set_focus(self, to, SERIAL_COUNTER.next_serial());
    }

    fn lock(&mut self, on: bool) {
        self.locked = on;
        self.focus_top();
        self.redo();
    }

    fn spawn(&self, command: &str) {
        if let Err(e) = Command::new(command).spawn() {
            eprintln!("{command}: {e}");
        }
    }

    // -------------------------------------------------------- input

    fn surface_at(&self, (x, y): (f64, f64)) -> Option<(WlSurface, Point<f64, Logical>)> {
        let at = Point::<f64, Physical>::from((x, y)).to_logical(scale() as f64);
        if self.locked || self.menu.is_some() || self.dock_item().is_some() {
            return None;
        }
        for (i, p) in self.programs.iter().enumerate().rev() {
            let (tx, ty) = self.tile_at(p);
            if i + 1 == self.programs.len() && self.over(p) && tx >= p.frame.w - GRIP && ty >= p.frame.h - GRIP {
                return None;
            }
            let origin = p.frame.body().0.to_f64().to_logical(scale() as f64) - p.window.geometry().loc.to_f64();
            if let Some((s, o)) = p.window.surface_under(at - origin, WindowSurfaceType::ALL) {
                return Some((s, o.to_f64() + origin));
            }
            if self.over(p) {
                return None;
            }
        }
        None
    }

    fn over(&self, p: &Program) -> bool {
        let (x, y) = self.tile_at(p);
        x >= 0 && y >= 0 && x < p.frame.w && y < p.frame.h
    }

    /// Where the pointer is on a window, in tiles.
    fn tile_at(&self, p: &Program) -> (i32, i32) {
        let tile = |n: f64| (n / tile() as f64).floor() as i32;
        (tile(self.at.0) - p.frame.x, tile(self.at.1) - p.frame.y - BAR)
    }

    fn dock_item(&self) -> Option<usize> {
        let (dx, dy) = self.dock_at();
        let i = ((self.at.0 as i32 - dx) / tile() - 15).div_euclid(37);
        (self.at.1 as i32 > dy && (0..DOCK.len() as i32).contains(&i)).then_some(i as usize)
    }

    fn menu_item(&self) -> Option<usize> {
        let y = (self.at.1 as i32 - px(69)) / tile();
        let inside = (px(63)..px(63) + 110 * tile()).contains(&(self.at.0 as i32));
        menu_tops(&FILE).0.iter().zip(&FILE).position(|(&top, item)| {
            inside && matches!(item, MenuItem::Item { .. }) && (top..top + relief::MENU_ROW).contains(&y)
        })
    }

    fn moved(&mut self, time: u32) {
        let offset = |from: (f64, f64)| {
            let tiles = |n: f64| (n / tile() as f64).round() as i32;
            (tiles(self.at.0 - from.0), tiles(self.at.1 - from.1))
        };
        match self.drag {
            Some(Drag::Move { from, start }) => {
                let (dx, dy) = offset(from);
                if let Some(p) = self.programs.last_mut() {
                    (p.frame.x, p.frame.y) = (start.x + dx, (start.y + dy).max(0));
                }
                self.stale = true;
                return;
            }
            Some(Drag::Size { from, start }) => {
                let (dx, dy) = offset(from);
                if let Some(p) = self.programs.last_mut() {
                    (p.frame.w, p.frame.h) = ((start.w + dx).max(60), (start.h + dy).max(TITLE_BAR + 24));
                    p.drawn = None;
                }
                if let Some(p) = self.programs.last() {
                    self.fit(p);
                    p.window.toplevel().map(|t| t.send_pending_configure());
                }
                self.stale = true;
                return;
            }
            None => {}
        }
        let hovered = if self.locked { None } else { self.dock_item() };
        let menu = self.menu.map(|_| self.menu_item());
        if hovered != self.hovered || menu != self.menu {
            (self.hovered, self.menu) = (hovered, menu);
            self.redo();
        }
        let under = self.surface_at(self.at);
        let pointer = self.wayland.seat.get_pointer().expect("a pointer");
        let serial = SERIAL_COUNTER.next_serial();
        pointer.motion(
            self,
            under,
            &MotionEvent {
                location: Point::<f64, Physical>::from(self.at).to_logical(scale() as f64),
                serial,
                time,
            },
        );
        pointer.frame(self);
    }

    fn pressed(&mut self) {
        let (x, y) = (self.at.0 as i32, self.at.1 as i32);
        if self.locked {
            let hit = self
                .user_boxes()
                .iter()
                .position(|b| x >= b.0 && y >= b.1 && x < b.0 + b.2 && y < b.1 + b.3);
            if let Some(user) = hit {
                self.user = user;
                self.lock(false);
            }
            return;
        }
        if self.menu.take().is_some() {
            match self.menu_item() {
                Some(0) => self.spawn(&self.program),
                Some(1) => drop(
                    self.programs
                        .last()
                        .and_then(|p| p.window.toplevel())
                        .map(|t| t.send_close()),
                ),
                Some(3) => self.lock(true),
                _ => {}
            }
            return self.redo();
        }
        if y < px(78) {
            self.menu = (px(63)..px(165)).contains(&x).then_some(None);
            return self.redo();
        }
        if let Some(i) = self.dock_item() {
            if i == TERMINAL {
                self.spawn(&self.program);
            }
            return;
        }
        let Some(i) = self.programs.iter().rposition(|p| self.over(p)) else {
            return;
        };
        if i + 1 < self.programs.len() {
            let p = self.programs.remove(i);
            self.programs.push(p);
            self.focus_top();
            self.redo();
        }
        let p = &self.programs[self.programs.len() - 1];
        let ((tx, ty), start) = (self.tile_at(p), p.frame);
        if ty < TITLE_BAR {
            if (6..18).contains(&tx) {
                if let Some(t) = p.window.toplevel() {
                    t.send_close();
                }
            } else {
                self.drag = Some(Drag::Move { from: self.at, start });
            }
        } else if tx >= start.w - GRIP && ty >= start.h - GRIP {
            self.drag = Some(Drag::Size { from: self.at, start });
        }
    }

    pub fn input<I: InputBackend>(&mut self, event: InputEvent<I>) {
        let serial = SERIAL_COUNTER.next_serial();
        match event {
            InputEvent::Keyboard { event } => {
                if self.locked {
                    if event.state() == smithay::backend::input::KeyState::Pressed {
                        self.lock(false);
                    }
                    return;
                }
                let keyboard = self.wayland.seat.get_keyboard().expect("a keyboard");
                keyboard.input::<(), _>(
                    self,
                    event.key_code(),
                    event.state(),
                    serial,
                    event.time_msec(),
                    |_, _, _| FilterResult::Forward,
                );
            }
            InputEvent::PointerMotionAbsolute { event } => {
                let at = event.position_transformed(Point::<i32, Logical>::from(self.screen()).to_size());
                self.at = (at.x, at.y);
                self.moved(event.time_msec());
            }
            InputEvent::PointerButton { event } => {
                let down = event.state() == ButtonState::Pressed;
                let ours = self.drag.is_some();
                if event.button_code() == LEFT {
                    if down {
                        self.pressed();
                    } else {
                        self.drag = None;
                    }
                }
                if !ours && self.drag.is_none() {
                    let pointer = self.wayland.seat.get_pointer().expect("a pointer");
                    let (button, state, time) = (event.button_code(), event.state(), event.time_msec());
                    pointer.button(
                        self,
                        &ButtonEvent {
                            button,
                            state,
                            serial,
                            time,
                        },
                    );
                    pointer.frame(self);
                }
            }
            InputEvent::PointerAxis { event } => {
                let mut frame = AxisFrame::new(event.time_msec()).source(event.source());
                for axis in [Axis::Horizontal, Axis::Vertical] {
                    let v120 = event.amount_v120(axis);
                    let amount = event.amount(axis).unwrap_or_else(|| v120.unwrap_or(0.0) * 15.0 / 120.0);
                    if amount != 0.0 {
                        frame = frame.value(axis, amount);
                        if let Some(v) = v120 {
                            frame = frame.v120(axis, v as i32);
                        }
                    }
                }
                let pointer = self.wayland.seat.get_pointer().expect("a pointer");
                pointer.axis(self, frame);
                pointer.frame(self);
            }
            _ => {}
        }
    }
}
