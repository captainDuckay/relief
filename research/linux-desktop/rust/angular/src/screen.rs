//! A real screen: the compositor starts from a text console and drives the graphics card and the input devices itself.
use crate::shell::Desk;
use smithay::{
    backend::{
        allocator::{
            Fourcc,
            gbm::{GbmAllocator, GbmBufferFlags, GbmDevice},
        },
        drm::{DrmDevice, DrmDeviceFd, DrmEvent, GbmBufferedSurface},
        egl::{EGLContext, EGLDisplay},
        libinput::{LibinputInputBackend, LibinputSessionInterface},
        renderer::{
            Bind, ExportMem,
            damage::OutputDamageTracker,
            gles::{GlesRenderer, ffi},
        },
        session::{Event as SessionEvent, Session, libseat::LibSeatSession},
        udev::primary_gpu,
    },
    output::{Mode, Output, PhysicalProperties, Scale, Subpixel},
    reexports::{
        calloop::{
            EventLoop, LoopHandle,
            timer::{TimeoutAction, Timer},
        },
        drm::control::{Device, ModeTypeFlags, connector, crtc},
        input::Libinput,
        rustix::fs::OFlags,
    },
    utils::{DeviceFd, Rectangle},
};
use std::{
    cell::RefCell,
    error::Error,
    ffi::CStr,
    fs::File,
    io::{BufWriter, Write},
    path::PathBuf,
    rc::Rc,
    time::{Duration, Instant},
};

pub struct Screen {
    pub renderer: GlesRenderer,
    pub output: Output,
    session: LibSeatSession,
    drm: DrmDevice,
    surface: GbmBufferedSurface<GbmAllocator<DrmDeviceFd>, ()>,
    damage: OutputDamageTracker,
    /// A frame is on its way to the screen, so the next has to wait.
    waiting: bool,
    active: bool,
    born: Instant,
    stats: bool,
}

type Wanted = (i32, i32, Option<i32>);

/// `DESK_MODE`: `2560x1440` or `2560x1440@60`.
fn wanted() -> Option<Wanted> {
    let text = std::env::var("DESK_MODE").ok()?;
    let (size, rate) = text
        .split_once('@')
        .map_or((&*text, None), |(s, r)| (s, r.parse().ok()));
    let (w, h) = size.split_once('x')?;
    Some((w.parse().ok()?, h.parse().ok()?, rate))
}

impl Screen {
    /// Takes the first connected screen, or the one that `DESK_OUTPUT` names.
    pub fn open(events: &LoopHandle<Desk>, born: Instant) -> Result<Rc<RefCell<Self>>, Box<dyn Error>> {
        let (mut session, seat_events) = LibSeatSession::new()?;
        let seat = session.seat();
        let card = match std::env::var_os("DESK_CARD") {
            Some(path) => PathBuf::from(path),
            None => primary_gpu(&seat)?.ok_or("no graphics card")?,
        };
        let flags = OFlags::RDWR | OFlags::CLOEXEC | OFlags::NOCTTY | OFlags::NONBLOCK;
        let fd = DrmDeviceFd::new(DeviceFd::from(session.open(&card, flags)?));
        let (mut drm, drm_events) = DrmDevice::new(fd.clone(), true)?;

        let name = std::env::var("DESK_OUTPUT").ok();
        let resources = drm.resource_handles()?;
        let mut found = None;
        for &handle in resources.connectors() {
            let info = drm.get_connector(handle, true)?;
            let called = format!("{}-{}", info.interface().as_str(), info.interface_id());
            println!("output {called} {:?} {} modes", info.state(), info.modes().len());
            let right = name.as_ref().is_none_or(|n| *n == called);
            if found.is_none() && right && info.state() == connector::State::Connected && !info.modes().is_empty() {
                found = Some((called, info));
            }
        }
        let (called, info) = found.ok_or("no connected screen")?;
        let fits = |&&(w, h, rate): &&Wanted, m: &smithay::reexports::drm::control::Mode| {
            (m.size().0 as i32, m.size().1 as i32) == (w, h) && rate.is_none_or(|r| r == m.vrefresh() as i32)
        };
        let mode = match wanted() {
            Some(w) => info.modes().iter().find(|m| fits(&&w, m)).ok_or("no such mode")?,
            None => {
                let preferred = |m: &&_| {
                    let m: &smithay::reexports::drm::control::Mode = m;
                    m.mode_type().contains(ModeTypeFlags::PREFERRED)
                };
                info.modes().iter().find(preferred).unwrap_or(&info.modes()[0])
            }
        };
        let crtc = info
            .encoders()
            .iter()
            .filter_map(|&e| drm.get_encoder(e).ok())
            .find_map(|e| resources.filter_crtcs(e.possible_crtcs()).first().copied())
            .ok_or("nothing to drive the screen with")?;
        println!(
            "mode {}x{} at {} Hz on {called}",
            mode.size().0,
            mode.size().1,
            mode.vrefresh()
        );

        let gbm = GbmDevice::new(fd)?;
        // SAFETY: the device outlives the display, and the context is made for this thread only.
        let renderer = unsafe { GlesRenderer::new(EGLContext::new(&EGLDisplay::new(gbm.clone())?)?)? };
        let surface = drm.create_surface(crtc, *mode, &[info.handle()])?;
        let allocator = GbmAllocator::new(gbm, GbmBufferFlags::RENDERING | GbmBufferFlags::SCANOUT);
        let formats = renderer.egl_context().dmabuf_render_formats().clone();
        let surface = GbmBufferedSurface::new(surface, allocator, &[Fourcc::Xrgb8888, Fourcc::Argb8888], formats)?;

        let (w, h) = info.size().unwrap_or((0, 0));
        let output = Output::new(
            called,
            PhysicalProperties {
                size: (w as i32, h as i32).into(),
                subpixel: Subpixel::Unknown,
                make: "Relief".into(),
                model: "Screen".into(),
            },
        );
        let scale = Some(Scale::Integer(crate::shell::scale()));
        output.change_current_state(Some(Mode::from(*mode)), None, scale, Some((0, 0).into()));
        output.set_preferred(Mode::from(*mode));

        let mut devices = Libinput::new_with_udev(LibinputSessionInterface::from(session.clone()));
        devices.udev_assign_seat(&seat).map_err(|()| "no input devices")?;
        events.insert_source(LibinputInputBackend::new(devices.clone()), |event, _, desk| {
            desk.input(event);
        })?;

        let this = Rc::new(RefCell::new(Self {
            damage: OutputDamageTracker::from_output(&output),
            renderer,
            output,
            session,
            drm,
            surface,
            waiting: false,
            active: true,
            born,
            stats: std::env::var_os("DESK_STATS").is_some(),
        }));
        let screen = this.clone();
        events.insert_source(drm_events, move |event, about, desk| match event {
            DrmEvent::VBlank(on) => screen
                .borrow_mut()
                .flipped(on, about.as_ref().map(|a| a.sequence), desk),
            DrmEvent::Error(e) => eprintln!("the screen failed: {e}"),
        })?;
        let screen = this.clone();
        events.insert_source(seat_events, move |event, (), desk| {
            let mut screen = screen.borrow_mut();
            match event {
                SessionEvent::PauseSession => {
                    devices.suspend();
                    screen.drm.pause();
                    screen.active = false;
                }
                SessionEvent::ActivateSession => {
                    if devices.resume().is_err() {
                        eprintln!("the input devices did not come back");
                    }
                    if let Err(e) = screen.drm.activate(true) {
                        eprintln!("the screen did not come back: {e}");
                    }
                    screen.surface.reset_buffers();
                    (screen.active, screen.waiting, desk.stale) = (true, false, true);
                }
            }
        })?;
        Ok(this)
    }

    fn flipped(&mut self, on: crtc::Handle, sequence: Option<u32>, desk: &mut Desk) {
        if on != self.surface.crtc() {
            return;
        }
        if let Err(e) = self.surface.frame_submitted() {
            eprintln!("a frame was lost: {e}");
        }
        self.waiting = false;
        if self.stats {
            println!(
                "shown {} at {:.2}",
                sequence.unwrap_or(0),
                self.born.elapsed().as_secs_f64() * 1e3
            );
        }
        desk.shown();
    }

    /// Draws a frame if there is something new, and the last one is on the screen.
    pub fn draw(&mut self, desk: &mut Desk) -> Result<(), Box<dyn Error>> {
        if let Some(vt) = desk.console.take() {
            self.session.change_vt(vt)?;
        }
        if !desk.stale || self.waiting || !self.active {
            return Ok(());
        }
        desk.stale = false;
        let mut t = Instant::now();
        let elements = desk.elements(&mut self.renderer);
        desk.thought += t.elapsed().as_secs_f64() * 1e3;
        t = Instant::now();
        let (mut buffer, age) = self.surface.next_buffer()?;
        let mut target = self.renderer.bind(&mut buffer)?;
        let black = [0.0, 0.0, 0.0, 1.0];
        let done = self
            .damage
            .render_output(&mut self.renderer, &mut target, age as usize, &elements, black)?;
        let (sync, damage) = (done.sync.clone(), done.damage.cloned());
        if self.stats {
            // Waits for the graphics card, so that the time below is all of the drawing.
            sync.wait().ok();
        }
        let drawn = t.elapsed().as_secs_f64() * 1e3;
        if let Some(path) = desk.shot.take() {
            let size = self.output.current_mode().ok_or("no mode")?.size;
            let all = Rectangle::from_size((size.w, size.h).into());
            let copy = self.renderer.copy_framebuffer(&target, all, Fourcc::Abgr8888)?;
            save(&path, size.w, size.h, self.renderer.map_texture(&copy)?)?;
        }
        drop(target);
        let Some(damage) = damage else {
            desk.shown();
            return Ok(());
        };
        self.surface.queue_buffer(Some(sync), Some(damage), ())?;
        self.waiting = true;
        if self.stats && !elements.is_empty() {
            let thought = std::mem::take(&mut desk.thought);
            let at = self.born.elapsed().as_millis();
            println!("frame at {at} drew {drawn:.2} thought {thought:.2}");
        }
        Ok(())
    }
}

/// What draws: the graphics card and its driver, or a program in their place.
pub fn about(r: &mut GlesRenderer) -> String {
    let name = r.with_context(|gl| {
        // SAFETY: the driver answers with a text that ends in a zero and stays where it is, or with nothing.
        let text = unsafe { gl.GetString(ffi::RENDERER) };
        (!text.is_null()).then(|| unsafe { CStr::from_ptr(text.cast()) }.to_string_lossy().into_owned())
    });
    format!("drawn by {}", name.ok().flatten().unwrap_or_default())
}

/// A plain picture file: a line of text, then the pixels.
fn save(path: &str, w: i32, h: i32, pixels: &[u8]) -> std::io::Result<()> {
    let mut out = BufWriter::new(File::create(path)?);
    writeln!(out, "P6 {w} {h} 255")?;
    for p in pixels.as_chunks::<4>().0 {
        out.write_all(&p[..3])?;
    }
    out.flush()
}

/// Ends the desktop after `DESK_SECONDS`, so that a test never keeps the screen.
pub fn limit(events: &EventLoop<Desk>) -> Result<(), Box<dyn Error>> {
    if let Some(n) = std::env::var("DESK_SECONDS").ok().and_then(|s| s.parse().ok()) {
        let timer = Timer::from_duration(Duration::from_secs(n));
        events.handle().insert_source(timer, |_, _, desk| {
            desk.stopped = true;
            TimeoutAction::Drop
        })?;
    }
    Ok(())
}
