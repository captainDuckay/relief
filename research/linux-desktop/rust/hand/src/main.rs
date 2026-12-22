//! One virtual mouse and one American keyboard that stay plugged in. usage: hand <what to do>... where each is
//! `x,y` to go there, `x,y~n` to glide there in n steps of 16 ms, `down`, `up`, `click`,
//! `=text` to type the text and Return, or `n` to wait n ms.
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

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let connection = Connection::connect_to_env()?;
    let (globals, mut queue): (_, EventQueue<Hand>) = registry_queue_init(&connection)?;
    let q = queue.handle();
    let seat: WlSeat = globals.bind(&q, 1..=7, ())?;
    let mouse = globals
        .bind::<Manager, _, _>(&q, 1..=2, ())?
        .create_virtual_pointer(Some(&seat), &q, ());
    let keyboard = globals
        .bind::<KeyboardManager, _, _>(&q, 1..=1, ())?
        .create_virtual_keyboard(&seat, &q, ());
    let context = xkb::Context::new(xkb::CONTEXT_NO_FLAGS);
    let keymap = xkb::Keymap::new_from_names(&context, "", "", "us", "", None, xkb::KEYMAP_COMPILE_NO_FLAGS)
        .ok_or("no keymap")?;
    let text = keymap.get_as_string(xkb::KEYMAP_FORMAT_TEXT_V1);
    let mut file = std::fs::File::from(rustix::fs::memfd_create("keymap", rustix::fs::MemfdFlags::CLOEXEC)?);
    file.write_all(text.as_bytes())?;
    file.write_all(&[0])?;
    keyboard.keymap(1, file.as_fd(), text.len() as u32 + 1);
    let mut time = 0;
    let mut wait = |ms: u64| {
        time += ms as u32;
        sleep(Duration::from_millis(ms));
        time
    };
    let mut at = (0.0f64, 0.0f64);
    let mut flush = |ms| {
        mouse.frame();
        queue.roundtrip(&mut Hand).map(|_| wait(ms))
    };
    flush(300)?;
    let button = |t: u32, state: ButtonState| mouse.button(t, 0x110, state);
    for what in std::env::args().skip(1) {
        match what.as_str() {
            "down" => button(0, Pressed),
            "up" => button(0, Released),
            "click" => {
                button(0, Pressed);
                flush(50)?;
                button(0, Released);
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
                        keyboard.key(0, 42, 1);
                        keyboard.modifiers(1, 0, 0, 0);
                    }
                    keyboard.key(0, key, 1);
                    keyboard.key(0, key, 0);
                    if shift == 1 {
                        keyboard.key(0, 42, 0);
                        keyboard.modifiers(0, 0, 0, 0);
                    }
                    flush(8)?;
                }
            }
            _ => match what.split_once(',') {
                None => drop(flush(what.parse()?)?),
                Some((x, rest)) => {
                    let (y, steps) = rest.split_once('~').unwrap_or((rest, "1"));
                    let (to, steps) = ((x.parse::<f64>()?, y.parse::<f64>()?), steps.parse::<u32>()?);
                    let from = at;
                    for i in 1..=steps {
                        let part = i as f64 / steps as f64;
                        at = (from.0 + (to.0 - from.0) * part, from.1 + (to.1 - from.1) * part);
                        mouse.motion_absolute(0, at.0 as u32, at.1 as u32, SCREEN.0, SCREEN.1);
                        flush(16)?;
                    }
                }
            },
        }
        flush(50)?;
    }
    Ok(())
}
