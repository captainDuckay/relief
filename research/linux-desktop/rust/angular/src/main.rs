//! The Angular desktop as a Wayland compositor. V8 runs the real components, `scene` draws what they
//! show with a shader, and Smithay speaks to the applications. usage: angular <host.js>
//! It is a window when a desktop already runs, and takes the screen when none does.
mod js;
mod scene;
mod screen;
mod shell;
#[path = "../../desk/src/wayland.rs"]
mod wayland;

use js::{Js, Setup};
use shell::{Desk, scale};
use smithay::{
    backend::{
        renderer::{damage::OutputDamageTracker, gles::GlesRenderer},
        winit::{self, WinitEvent},
    },
    output::{Mode, Output, PhysicalProperties, Scale, Subpixel},
    reexports::{
        calloop::EventLoop,
        wayland_server::Display,
        winit::{dpi::LogicalSize, window::Window},
    },
    utils::Transform,
};
use std::time::{Duration, Instant};

type Done = Result<(), Box<dyn std::error::Error>>;

fn main() -> Done {
    if ["WAYLAND_DISPLAY", "DISPLAY"]
        .iter()
        .any(|name| std::env::var_os(name).is_some())
    {
        nested()
    } else {
        alone()
    }
}

/// Starts the page for a screen of this many device pixels.
fn page(w: i32, h: i32, pointer: bool) -> Result<Js, Box<dyn std::error::Error>> {
    let source = std::fs::read_to_string(std::env::args().nth(1).ok_or("usage: angular <host.js>")?)?;
    Ok(Js::new(
        &source,
        Setup {
            width: w,
            height: h,
            scale: scale(),
            scenes: std::env::var_os("DESK_SCENES").is_some(),
            pointer,
        },
    ))
}

/// On a real screen, from a text console.
fn alone() -> Done {
    let born = Instant::now();
    let mut events: EventLoop<Desk> = EventLoop::try_new()?;
    let display: Display<Desk> = Display::new()?;
    let screen = screen::Screen::open(&events.handle(), born)?;
    screen::limit(&events)?;
    let mut desk = {
        let mut screen = screen.borrow_mut();
        println!("{}", screen::about(&mut screen.renderer));
        let output = screen.output.clone();
        output.create_global::<Desk>(&display.handle());
        let size = output.current_mode().ok_or("no mode")?.size;
        let js = page(size.w, size.h, true)?;
        Desk::new(&events, display, output, &mut screen.renderer, js, true)?
    };
    // SAFETY: as in `nested`.
    unsafe { std::env::set_var("WAYLAND_DISPLAY", &desk.socket) };
    while !desk.stopped {
        let idle = desk.turn();
        screen.borrow_mut().draw(&mut desk)?;
        desk.display.flush_clients().ok();
        events.dispatch(Some(idle.min(Duration::from_secs(1))), &mut desk)?;
    }
    Ok(())
}

/// In a window of another desktop.
fn nested() -> Done {
    let born = Instant::now();
    let mut events: EventLoop<Desk> = EventLoop::try_new()?;
    let display: Display<Desk> = Display::new()?;
    let dh = display.handle();
    let attributes = Window::default_attributes()
        .with_inner_size(LogicalSize::new(1280.0, 800.0))
        .with_title("Relief")
        .with_decorations(false);
    let (mut backend, input) = winit::init_from_attributes::<GlesRenderer>(attributes)?;

    let physical = PhysicalProperties {
        size: (0, 0).into(),
        subpixel: Subpixel::Unknown,
        make: "Relief".into(),
        model: "Nested".into(),
    };
    let output = Output::new("relief-1".into(), physical);
    output.create_global::<Desk>(&dh);
    let mode = |size| Mode { size, refresh: 60_000 };
    let size = backend.window_size();
    let turned = Some(Transform::Flipped180);
    output.change_current_state(
        Some(mode(size)),
        turned,
        Some(Scale::Integer(scale())),
        Some((0, 0).into()),
    );

    let js = page(size.w, size.h, std::env::var_os("DESK_POINTER").is_some())?;
    let mut desk = Desk::new(&events, display, output.clone(), backend.renderer(), js, false)?;
    // SAFETY: V8's helper threads do not read the environment, and nothing else runs yet.
    unsafe { std::env::set_var("WAYLAND_DISPLAY", &desk.socket) };
    let mut damage = OutputDamageTracker::from_output(&output);
    let stats = std::env::var_os("DESK_STATS").is_some();
    println!("{}", screen::about(backend.renderer()));

    let window = backend.window() as *const Window;
    events
        .handle()
        .insert_source(input, move |event, _, desk| match event {
            WinitEvent::Resized { size, .. } => {
                output.change_current_state(Some(mode(size)), None, None, None);
                desk.resized();
            }
            WinitEvent::Input(event) => desk.input(event),
            WinitEvent::Redraw => {
                let mut t = Instant::now();
                let age = backend.buffer_age().unwrap_or(0);
                let blank;
                let done = {
                    let (renderer, mut target) = backend.bind().expect("a frame to draw in");
                    let elements = desk.elements(renderer);
                    desk.thought += t.elapsed().as_secs_f64() * 1e3;
                    t = Instant::now();
                    blank = elements.is_empty();
                    let done = damage.render_output(renderer, &mut target, age, &elements, [0.0; 4]);
                    let done = done.expect("a drawn frame");
                    if stats {
                        // Waits for the graphics card, so that the time below is all of the drawing.
                        done.sync.wait().ok();
                    }
                    done.damage.cloned()
                };
                if let Some(damage) = done {
                    backend.submit(Some(&damage)).expect("a shown frame");
                    if stats && !blank {
                        let thought = std::mem::take(&mut desk.thought);
                        let drawn = t.elapsed().as_secs_f64() * 1e3;
                        println!(
                            "frame at {} drew {drawn:.2} thought {thought:.2}",
                            born.elapsed().as_millis()
                        );
                    }
                }
                desk.shown();
            }
            WinitEvent::CloseRequested => desk.stopped = true,
            WinitEvent::Focus(_) => {}
        })?;

    while !desk.stopped {
        let idle = desk.turn();
        if std::mem::take(&mut desk.stale) {
            // SAFETY: the backend, and the window with it, lives as long as the event loop it was moved into.
            unsafe { &*window }.request_redraw();
        }
        desk.display.flush_clients().ok();
        events.dispatch(Some(idle.min(Duration::from_secs(1))), &mut desk)?;
    }
    Ok(())
}
