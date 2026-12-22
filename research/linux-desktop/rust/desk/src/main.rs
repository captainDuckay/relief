//! Relief as a Wayland desktop in one Rust program: Smithay speaks to the applications, `relief`
//! decides what everything looks like, and one shader draws it. There is no JavaScript.
mod plane;
mod shell;
mod wayland;

use shell::Desk;
use smithay::{
    backend::{
        renderer::damage::OutputDamageTracker,
        winit::{self, WinitEvent},
    },
    output::{Mode, Output, PhysicalProperties, Scale, Subpixel},
    reexports::{
        calloop::{
            EventLoop,
            timer::{TimeoutAction, Timer},
        },
        wayland_server::Display,
        winit::{dpi::LogicalSize, window::Window},
    },
    utils::Transform,
};
use std::time::{Duration, Instant};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let born = Instant::now();
    let mut events: EventLoop<Desk> = EventLoop::try_new()?;
    let display: Display<Desk> = Display::new()?;
    let dh = display.handle();
    let attributes = Window::default_attributes()
        .with_inner_size(LogicalSize::new(1280.0, 800.0))
        .with_title("Relief")
        .with_decorations(false);
    let (mut backend, input) =
        winit::init_from_attributes::<smithay::backend::renderer::gles::GlesRenderer>(attributes)?;

    let physical = PhysicalProperties {
        size: (0, 0).into(),
        subpixel: Subpixel::Unknown,
        make: "Relief".into(),
        model: "Nested".into(),
    };
    let output = Output::new("relief-1".into(), physical);
    output.create_global::<Desk>(&dh);
    let mode = |size| Mode { size, refresh: 60_000 };
    output.change_current_state(
        Some(mode(backend.window_size())),
        Some(Transform::Flipped180),
        Some(Scale::Integer(shell::scale())),
        Some((0, 0).into()),
    );

    let mut desk = Desk::new(&events, display, output.clone(), backend.renderer())?;
    // SAFETY: nothing else runs yet that could read the environment.
    unsafe { std::env::set_var("WAYLAND_DISPLAY", &desk.socket) };
    let mut damage = OutputDamageTracker::from_output(&output);
    let stats = std::env::var_os("DESK_STATS").is_some();
    let mut thought = Duration::ZERO;

    let window = backend.window() as *const Window;
    events
        .handle()
        .insert_source(input, move |event, _, desk| match event {
            WinitEvent::Resized { size, .. } => {
                output.change_current_state(Some(mode(size)), None, None, None);
                desk.resized();
            }
            WinitEvent::Input(event) => {
                let t = Instant::now();
                desk.input(event);
                thought += t.elapsed();
            }
            WinitEvent::Redraw => {
                let mut t = Instant::now();
                let age = backend.buffer_age().unwrap_or(0);
                let done = {
                    let (renderer, mut target) = backend.bind().expect("a frame to draw in");
                    let elements = desk.elements(renderer);
                    thought += t.elapsed();
                    t = Instant::now();
                    let done = damage
                        .render_output(renderer, &mut target, age, &elements, [0.0; 4])
                        .expect("a drawn frame");
                    done.damage.cloned()
                };
                if let Some(damage) = done {
                    backend.submit(Some(&damage)).expect("a shown frame");
                    if stats {
                        let [drew, thought] =
                            [t.elapsed(), std::mem::take(&mut thought)].map(|d| d.as_secs_f64() * 1e3);
                        println!(
                            "frame at {} drew {drew:.2} thought {thought:.2}",
                            born.elapsed().as_millis()
                        );
                    }
                }
                desk.shown();
            }
            WinitEvent::CloseRequested => desk.stop.stop(),
            WinitEvent::Focus(_) => {}
        })?;
    let tick = Timer::from_duration(Duration::from_secs(1));
    events.handle().insert_source(tick, |_, _, desk| {
        desk.tick();
        TimeoutAction::ToDuration(Duration::from_secs(1))
    })?;

    events.run(None, &mut desk, |desk| {
        // SAFETY: the backend, and the window with it, lives as long as the event loop it was moved into.
        if std::mem::take(&mut desk.stale) {
            unsafe { &*window }.request_redraw();
        }
        desk.display.flush_clients().ok();
    })?;
    Ok(())
}
