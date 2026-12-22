//! One virtual mouse and one American keyboard that stay plugged in. usage: hand <what to do>... where each is
//! `x,y` to go there, `x,y~n` to glide there in n steps of 16 ms, `down`, `up`, `click`,
//! `=text` to type the text and Return, `print` for the Print Screen key, or `n` to wait n ms.
//! With HAND=kernel the two are real to the whole machine, for a desktop that reads its devices itself. There,
//! `console:n` alone goes to a text console, also as root.
//! `+x,y` moves by so many counts, as a mouse does. That needs root.
mod kernel;

use std::{io::Write, os::fd::AsFd, thread::sleep, time::Duration};
use wayland_client::{
    Connection, Dispatch, EventQueue, QueueHandle, delegate_noop,
    globals::{GlobalListContents, registry_queue_init},
    protocol::{
        wl_pointer::ButtonState::{self, Pressed, Released},
        wl_registry::WlRegistry,
        wl_seat::WlSeat,
    },
};
use wayland_protocols_misc::zwp_virtual_keyboard_v1::client::{
    zwp_virtual_keyboard_manager_v1::ZwpVirtualKeyboardManagerV1 as KeyboardManager,
    zwp_virtual_keyboard_v1::ZwpVirtualKeyboardV1 as Keyboard,
};
use wayland_protocols_wlr::virtual_pointer::v1::client::{
    zwlr_virtual_pointer_manager_v1::ZwlrVirtualPointerManagerV1 as Manager,
    zwlr_virtual_pointer_v1::ZwlrVirtualPointerV1 as Mouse,
};
use xkbcommon::xkb;

struct Hand;
impl Dispatch<WlRegistry, GlobalListContents> for Hand {
    fn event(
        _: &mut Self,
        _: &WlRegistry,
        _: <WlRegistry as wayland_client::Proxy>::Event,
        _: &GlobalListContents,
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
    }
}
delegate_noop!(Hand: ignore WlSeat);
delegate_noop!(Hand: Manager);
delegate_noop!(Hand: Mouse);
delegate_noop!(Hand: KeyboardManager);
delegate_noop!(Hand: Keyboard);

const SCREEN: (u32, u32) = (1280, 800);

/// What can be done with a mouse and a keyboard. Key codes are those of the kernel.
trait Devices {
    fn go(&mut self, x: f64, y: f64);
    fn shove(&mut self, x: i32, y: i32);
    fn button(&mut self, down: bool);
    fn key(&mut self, code: u32, down: bool);
    /// Makes what was done so far arrive, and waits.
    fn wait(&mut self, ms: u64) -> Done;
}
type Done = Result<(), Box<dyn std::error::Error>>;

const SHIFT: u32 = 42;
const PRINT: u32 = 99;

struct Virtual {
    mouse: Mouse,
    keyboard: Keyboard,
    queue: EventQueue<Hand>,
    _keymap: std::fs::File,
}

impl Virtual {
    fn new(keymap: &xkb::Keymap) -> Result<Self, Box<dyn std::error::Error>> {
        let connection = Connection::connect_to_env()?;
        let (globals, queue): (_, EventQueue<Hand>) = registry_queue_init(&connection)?;
        let q = queue.handle();
        let seat: WlSeat = globals.bind(&q, 1..=7, ())?;
        let mouse = globals
            .bind::<Manager, _, _>(&q, 1..=2, ())?
            .create_virtual_pointer(Some(&seat), &q, ());
        let keyboard = globals
            .bind::<KeyboardManager, _, _>(&q, 1..=1, ())?
            .create_virtual_keyboard(&seat, &q, ());
        let text = keymap.get_as_string(xkb::KEYMAP_FORMAT_TEXT_V1);
        let mut file = std::fs::File::from(rustix::fs::memfd_create("keymap", rustix::fs::MemfdFlags::CLOEXEC)?);
        file.write_all(text.as_bytes())?;
        file.write_all(&[0])?;
        keyboard.keymap(1, file.as_fd(), text.len() as u32 + 1);
        Ok(Self {
            mouse,
            keyboard,
            queue,
            _keymap: file,
        })
    }
}

impl Devices for Virtual {
    fn go(&mut self, x: f64, y: f64) {
        self.mouse.motion_absolute(0, x as u32, y as u32, SCREEN.0, SCREEN.1);
    }
    fn shove(&mut self, x: i32, y: i32) {
        self.mouse.motion(0, x as f64, y as f64);
    }
    fn button(&mut self, down: bool) {
        let state: ButtonState = if down { Pressed } else { Released };
        self.mouse.button(0, 0x110, state);
    }
    fn key(&mut self, code: u32, down: bool) {
        self.keyboard.key(0, code, down as u32);
        if code == SHIFT {
            self.keyboard.modifiers(down as u32, 0, 0, 0);
        }
    }
    fn wait(&mut self, ms: u64) -> Done {
        self.mouse.frame();
        self.queue.roundtrip(&mut Hand)?;
        sleep(Duration::from_millis(ms));
        Ok(())
    }
}

fn main() -> Done {
    if let Some(n) = std::env::args()
        .nth(1)
        .as_deref()
        .and_then(|a| a.strip_prefix("console:"))
    {
        return kernel::console(n.parse()?);
    }
    let context = xkb::Context::new(xkb::CONTEXT_NO_FLAGS);
    let keymap = xkb::Keymap::new_from_names(&context, "", "", "us", "", None, xkb::KEYMAP_COMPILE_NO_FLAGS)
        .ok_or("no keymap")?;
    let mut hand: Box<dyn Devices> = if std::env::var("HAND").as_deref() == Ok("kernel") {
        Box::new(kernel::Kernel::new()?)
    } else {
        Box::new(Virtual::new(&keymap)?)
    };
    let mut at = (0.0f64, 0.0f64);
    hand.wait(300)?;
    for what in std::env::args().skip(1) {
        match what.as_str() {
            "down" => hand.button(true),
            "up" => hand.button(false),
            "click" => {
                hand.button(true);
                hand.wait(50)?;
                hand.button(false);
            }
            "print" => {
                hand.key(PRINT, true);
                hand.wait(8)?;
                hand.key(PRINT, false);
            }
            _ if what.starts_with('=') => {
                for c in what[1..].chars().chain(['\r']) {
                    let sym = xkb::utf32_to_keysym(c as u32);
                    let key = (9..=65).find_map(|k| {
                        let level = (0..2).find(|&l| keymap.key_get_syms_by_level(k.into(), 0, l).contains(&sym))?;
                        Some((k - 8, level))
                    });
                    let (key, shift) = key.ok_or("a character that is not on the keyboard")?;
                    if shift == 1 {
                        hand.key(SHIFT, true);
                    }
                    hand.key(key, true);
                    hand.key(key, false);
                    if shift == 1 {
                        hand.key(SHIFT, false);
                    }
                    hand.wait(8)?;
                }
            }
            _ if what.starts_with('+') => {
                let (x, y) = what[1..].split_once(',').ok_or("two numbers after a +")?;
                hand.shove(x.parse()?, y.parse()?);
            }
            _ => match what.split_once(',') {
                None => hand.wait(what.parse()?)?,
                Some((x, rest)) => {
                    let (y, steps) = rest.split_once('~').unwrap_or((rest, "1"));
                    let (to, steps) = ((x.parse::<f64>()?, y.parse::<f64>()?), steps.parse::<u32>()?);
                    let from = at;
                    for i in 1..=steps {
                        let part = i as f64 / steps as f64;
                        at = (from.0 + (to.0 - from.0) * part, from.1 + (to.1 - from.1) * part);
                        hand.go(at.0, at.1);
                        hand.wait(16)?;
                    }
                }
            },
        }
        hand.wait(50)?;
    }
    Ok(())
}
