//! Between the page and the applications: Angular decides, and this does what it asks.
use crate::js::{Arg, Ask, Js, asks, now};
use crate::scene::{Item, Plane, Scene};
use crate::wayland::Wayland;
use smithay::{
    backend::{
        input::{
            AbsolutePositionEvent, Axis, ButtonState, Event, InputBackend, InputEvent, KeyState, KeyboardKeyEvent,
            PointerAxisEvent, PointerButtonEvent, PointerMotionEvent,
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
        calloop::EventLoop,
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

/// The key for the first text console, with Ctrl and Alt down, and Backspace.
const CONSOLE_1: u32 = 0x1008_fe01;
const BACKSPACE: u32 = 0xff08;
const PRINT: u32 = 0xff61;

/// Device pixels per logical pixel.
pub fn scale() -> i32 {
    static SCALE: LazyLock<i32> = LazyLock::new(|| {
        std::env::var("DESK_SCALE")
            .ok()
            .and_then(|s| s.parse().ok())
            .unwrap_or(1)
    });
    *SCALE
}

pub struct Program {
    pub window: Window,
    id: u32,
    title: String,
    /// The page has been told about it.
    known: bool,
    /// Where the page last put it, in device pixels.
    at: Point<i32, Physical>,
}

impl Program {
    pub fn grow(&mut self) {}
}

pub struct Desk {
    pub wayland: Wayland,
    pub display: DisplayHandle,
    pub socket: OsString,
    pub output: Output,
    pub popups: PopupManager,
    pub stale: bool,
    pub programs: Vec<Program>,
    pub stopped: bool,
    /// Milliseconds the page took since the last frame.
    pub thought: f64,
    /// The text console to go to, and the file to save the next frame in. Only a real screen does these.
    pub console: Option<i32>,
    pub shot: Option<String>,
    real: bool,
    shots: u32,
    js: Js,
    scene: Scene,
    fresh: Vec<Ask>,
    born: Instant,
    outside: Option<OsString>,
    at: (f64, f64),
    opened: u32,
    out: String,
}

impl Desk {
    pub fn new(
        events: &EventLoop<Desk>,
        display: Display<Desk>,
        output: Output,
        r: &mut GlesRenderer,
        js: Js,
        real: bool,
    ) -> Result<Self, Box<dyn std::error::Error>> {
        let dh = display.handle();
        let (wayland, socket) = Wayland::new(events, display);
        Ok(Self {
            wayland,
            display: dh,
            socket,
            output,
            popups: PopupManager::default(),
            stale: true,
            programs: vec![],
            stopped: false,
            thought: 0.0,
            console: None,
            shot: None,
            real,
            shots: 0,
            js,
            scene: Scene::new(r)?,
            fresh: vec![],
            born: Instant::now(),
            outside: std::env::var_os("WAYLAND_DISPLAY"),
            at: (0.0, 0.0),
            opened: 0,
            out: std::env::var("DESK_SCENES")
                .or(std::env::var("DESK_SHOTS"))
                .unwrap_or_default(),
        })
    }

    fn screen(&self) -> (i32, i32) {
        self.output.current_mode().map_or((1280, 800), |m| (m.size.w, m.size.h))
    }

    pub fn resized(&mut self) {
        let (w, h) = self.screen();
        let logical = |n: i32| Arg::Number((n / scale()) as f64);
        self.call("resize", &[logical(w), logical(h), Arg::Number(scale() as f64)]);
    }

    // -------------------------------------------------------- the page

    fn call(&mut self, name: &str, args: &[Arg]) -> f64 {
        let t = now();
        let back = self.js.call(name, args);
        self.thought += now() - t;
        for a in asks() {
            self.answer(a);
        }
        back
    }

    /// Lets the page do all it has to do now. Returns how long it can be left alone.
    pub fn turn(&mut self) -> Duration {
        for i in 0..self.programs.len() {
            let p = &self.programs[i];
            let Some(surface) = p.window.toplevel().map(|t| t.wl_surface().clone()) else {
                continue;
            };
            let (id, title, size) = (p.id, crate::wayland::title(&surface), p.window.geometry().size);
            if !p.known && size.w > 0 {
                (self.programs[i].known, self.programs[i].title) = (true, title.clone());
                let [w, h] = [size.w, size.h].map(|n| Arg::Number(n as f64));
                self.call("opened", &[Arg::Number(id as f64), Arg::Text(&title), w, h]);
            } else if p.known && p.title != title {
                self.programs[i].title = title.clone();
                self.call("titled", &[Arg::Number(id as f64), Arg::Text(&title)]);
            }
        }
        for _ in 0..500 {
            let idle = self.call("step", &[]);
            if idle > 0.0 {
                return Duration::from_micros((idle * 1e3) as u64);
            }
        }
        Duration::ZERO
    }

    fn answer(&mut self, ask: Ask) {
        match ask {
            Ask::Bitmap { .. } | Ask::Scene(_) | Ask::Pointer(_) => {
                self.fresh.push(ask);
                self.stale = true;
            }
            Ask::Spawn(command) => {
                let command = std::env::var("DESK_PROGRAM").unwrap_or(command);
                if let Err(e) = Command::new(&command).spawn() {
                    eprintln!("{command}: {e}");
                }
            }
            Ask::Close(id) => {
                if let Some(t) = self.program(id).and_then(|p| p.window.toplevel()) {
                    t.send_close();
                }
            }
            Ask::Focus(id) => {
                for p in &self.programs {
                    p.window.set_activated(p.id == id);
                    if let Some(t) = p.window.toplevel().filter(|t| t.is_initial_configure_sent()) {
                        t.send_pending_configure();
                    }
                }
                let to = self
                    .program(id)
                    .and_then(|p| p.window.toplevel())
                    .map(|t| t.wl_surface().clone());
                let keyboard = self.wayland.seat.get_keyboard().expect("a keyboard");
                keyboard.set_focus(self, to, SERIAL_COUNTER.next_serial());
            }
            Ask::Resize(id, w, h) => {
                if let Some(t) = self.program(id).and_then(|p| p.window.toplevel()) {
                    t.with_pending_state(|s| {
                        s.size = Some((w, h).into());
                        for state in [State::TiledLeft, State::TiledRight, State::TiledTop, State::TiledBottom] {
                            s.states.set(state);
                        }
                    });
                    t.send_pending_configure();
                }
            }
            Ask::Shot(name) if self.real => {
                self.shot = Some(format!("{}/{name}.ppm", self.out));
                self.stale = true;
            }
            Ask::Shot(name) => {
                let mut grim = Command::new("grim");
                grim.arg(format!("{}/{name}.png", self.out));
                if let Some(outside) = &self.outside {
                    grim.env("WAYLAND_DISPLAY", outside);
                }
                grim.spawn().ok();
            }
            Ask::Quit => self.stopped = true,
        }
    }

    fn program(&self, id: u32) -> Option<&Program> {
        self.programs.iter().find(|p| p.id == id)
    }

    // -------------------------------------------------------- frames

    pub fn elements(&mut self, r: &mut GlesRenderer) -> Vec<Layer> {
        for ask in std::mem::take(&mut self.fresh) {
            match ask {
                Ask::Bitmap { id, w, h, data } => self.scene.bitmap(r, id, w, h, &data),
                Ask::Scene(numbers) => self.scene.take(r, &numbers),
                Ask::Pointer(numbers) => self.scene.point(r, &numbers),
                _ => {}
            }
        }
        let s = scale() as f64;
        let at = (self.at.0 as i32, self.at.1 as i32);
        let mut out: Vec<Layer> = self.scene.pointer(at).map(Layer::from).collect();
        for item in self.scene.items.iter().rev() {
            let (id, x, y) = match item {
                Item::Plane(plane) => {
                    out.push(plane.clone().into());
                    continue;
                }
                Item::Surface(id, x, y) => (*id, *x, *y),
            };
            let Some(p) = self.programs.iter_mut().find(|p| p.id == id) else {
                continue;
            };
            p.at = (x, y).into();
            let Some(surface) = p.window.toplevel().map(|t| t.wl_surface().clone()) else {
                continue;
            };
            for (popup, offset) in PopupManager::popups_for_surface(&surface) {
                let at = p.at + (offset - popup.geometry().loc).to_physical(scale());
                let kind = Kind::Unspecified;
                out.extend(render_elements_from_surface_tree(
                    r,
                    popup.wl_surface(),
                    at,
                    s,
                    1.0,
                    kind,
                ));
            }
            let at = p.at - p.window.geometry().loc.to_physical(scale());
            out.extend(render_elements_from_surface_tree(
                r,
                &surface,
                at,
                s,
                1.0,
                Kind::Unspecified,
            ));
        }
        out
    }

    pub fn shown(&mut self) {
        for p in &self.programs {
            let output = self.output.clone();
            let now = self.born.elapsed();
            p.window
                .send_frame(&self.output, now, Some(Duration::ZERO), |_, _| Some(output.clone()));
        }
        self.popups.cleanup();
    }

    // -------------------------------------------------------- applications

    pub fn open(&mut self, window: Window) {
        self.opened += 1;
        let (id, at) = (self.opened, (0, 0).into());
        self.programs.push(Program {
            window,
            id,
            title: String::new(),
            known: false,
            at,
        });
    }

    pub fn closed(&mut self, surface: &WlSurface) {
        let gone = |p: &Program| p.window.toplevel().is_none_or(|t| t.wl_surface() == surface);
        let ids: Vec<u32> = self.programs.iter().filter(|p| gone(p)).map(|p| p.id).collect();
        self.programs.retain(|p| !ids.contains(&p.id));
        for id in ids {
            self.call("closed", &[Arg::Number(id as f64)]);
        }
    }

    // -------------------------------------------------------- input

    fn logical(&self) -> Point<f64, Logical> {
        Point::<f64, Physical>::from(self.at).to_logical(scale() as f64)
    }

    /// The surface of a program under the pointer, and where that surface starts.
    fn surface(&self, p: &Program, kind: WindowSurfaceType) -> Option<(WlSurface, Point<f64, Logical>)> {
        let origin = p.at.to_f64().to_logical(scale() as f64) - p.window.geometry().loc.to_f64();
        let (s, at) = p.window.surface_under(self.logical() - origin, kind)?;
        Some((s, at.to_f64() + origin))
    }

    /// An open menu of an application lies over the page, so the page is not asked about it.
    fn popup(&self) -> Option<(WlSurface, Point<f64, Logical>)> {
        self.programs
            .iter()
            .find_map(|p| self.surface(p, WindowSurfaceType::POPUP | WindowSurfaceType::SUBSURFACE))
            .filter(|(s, _)| self.popups.find_popup(s).is_some())
    }

    fn send_motion(&mut self, under: Option<(WlSurface, Point<f64, Logical>)>, time: u32) {
        let pointer = self.wayland.seat.get_pointer().expect("a pointer");
        let (location, serial) = (self.logical(), SERIAL_COUNTER.next_serial());
        pointer.motion(self, under, &MotionEvent { location, serial, time });
        pointer.frame(self);
    }

    fn moved(&mut self, x: f64, y: f64, time: u32) {
        let (w, h) = self.screen();
        self.at = (x.clamp(0.0, w as f64 - 1.0), y.clamp(0.0, h as f64 - 1.0));
        self.stale |= self.real;
        let mut under = self.popup();
        if under.is_none() {
            let at = self.logical();
            let id = self.call("motion", &[Arg::Number(at.x), Arg::Number(at.y)]) as u32;
            let kind = WindowSurfaceType::TOPLEVEL | WindowSurfaceType::SUBSURFACE;
            under = self.program(id).and_then(|p| self.surface(p, kind));
        }
        self.send_motion(under, time);
    }

    pub fn input<I: InputBackend>(&mut self, event: InputEvent<I>) {
        let serial = SERIAL_COUNTER.next_serial();
        let flag = |on: bool| Arg::Number(on as i32 as f64);
        match event {
            InputEvent::Keyboard { event } => {
                let keyboard = self.wayland.seat.get_keyboard().expect("a keyboard");
                let (code, state, time) = (event.key_code(), event.state(), event.time_msec());
                keyboard.input::<(), _>(self, code, state, serial, time, |desk, mods, key| {
                    let raw = key.modified_sym().raw();
                    if state == KeyState::Pressed && (CONSOLE_1..CONSOLE_1 + 12).contains(&raw) {
                        desk.console = Some((raw - CONSOLE_1) as i32 + 1);
                        return FilterResult::Intercept(());
                    }
                    if raw == PRINT && desk.real && !desk.out.is_empty() {
                        if state == KeyState::Pressed {
                            desk.shots += 1;
                            desk.answer(Ask::Shot(format!("screen-{}", desk.shots)));
                        }
                        return FilterResult::Intercept(());
                    }
                    if mods.ctrl && mods.alt && raw == BACKSPACE {
                        desk.stopped = true;
                        return FilterResult::Intercept(());
                    }
                    let sym = Arg::Number(key.modified_sym().raw() as f64);
                    let down = flag(state == KeyState::Pressed);
                    let args = [
                        sym,
                        down,
                        flag(mods.shift),
                        flag(mods.ctrl),
                        flag(mods.alt),
                        flag(mods.logo),
                    ];
                    if desk.call("key", &args) > 0.0 {
                        FilterResult::Forward
                    } else {
                        FilterResult::Intercept(())
                    }
                });
            }
            InputEvent::PointerMotionAbsolute { event } => {
                let at = event.position_transformed(Point::<i32, Logical>::from(self.screen()).to_size());
                self.moved(at.x, at.y, event.time_msec());
            }
            InputEvent::PointerMotion { event } => {
                let s = scale() as f64;
                let (x, y) = (self.at.0 + event.delta_x() * s, self.at.1 + event.delta_y() * s);
                self.moved(x, y, event.time_msec());
            }
            InputEvent::PointerButton { event } => {
                let (button, state, time) = (event.button_code(), event.state(), event.time_msec());
                let over = self.popup().is_some();
                let down = flag(state == ButtonState::Pressed);
                if over || self.call("button", &[Arg::Number(button as f64), down]) > 0.0 {
                    let pointer = self.wayland.seat.get_pointer().expect("a pointer");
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
                let mut by = [0.0; 2];
                for (i, axis) in [Axis::Horizontal, Axis::Vertical].into_iter().enumerate() {
                    let v120 = event.amount_v120(axis);
                    by[i] = event.amount(axis).unwrap_or_else(|| v120.unwrap_or(0.0) * 15.0 / 120.0);
                    if by[i] != 0.0 {
                        frame = frame.value(axis, by[i]);
                        if let Some(v) = v120 {
                            frame = frame.v120(axis, v as i32);
                        }
                    }
                }
                if self.popup().is_some() || self.call("wheel", &by.map(Arg::Number)) > 0.0 {
                    let pointer = self.wayland.seat.get_pointer().expect("a pointer");
                    pointer.axis(self, frame);
                    pointer.frame(self);
                }
            }
            _ => {}
        }
    }
}
