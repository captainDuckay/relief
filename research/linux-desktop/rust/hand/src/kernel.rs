//! The mouse and the keyboard as devices of the kernel, through uinput.
use crate::{Devices, Done, SCREEN};
use evdev::{
    AbsInfo, AbsoluteAxisCode, AttributeSet, BusType, InputEvent, InputId, KeyCode, KeyEvent, RelativeAxisCode,
    UinputAbsSetup, uinput::VirtualDevice,
};
use std::{thread::sleep, time::Duration};

/// Shows a text console.
pub fn console(n: usize) -> Done {
    const VT_ACTIVATE: rustix::ioctl::Opcode = 0x5606;
    let tty = std::fs::File::options().write(true).open("/dev/tty0")?;
    // SAFETY: this call takes a number, and touches no memory of ours.
    unsafe { rustix::ioctl::ioctl(&tty, rustix::ioctl::IntegerSetter::<VT_ACTIVATE>::new_usize(n))? };
    sleep(Duration::from_millis(400));
    Ok(())
}

/// How long udev and the desktop may take to notice a new device.
const PLUGGED_IN: Duration = Duration::from_millis(1200);

pub struct Kernel {
    /// Goes to a place, as a tablet does. libinput does not take one device that does both.
    tablet: VirtualDevice,
    mouse: VirtualDevice,
    keyboard: VirtualDevice,
}

impl Kernel {
    pub fn new() -> Result<Self, Box<dyn std::error::Error>> {
        let id = |n| InputId::new(BusType::BUS_VIRTUAL, 0x1209, n, 1);
        let buttons: AttributeSet<KeyCode> = [KeyCode::BTN_LEFT, KeyCode::BTN_RIGHT].into_iter().collect();
        let axis = |code, size: u32| UinputAbsSetup::new(code, AbsInfo::new(0, 0, size as i32, 0, 0, 0));
        let tablet = VirtualDevice::builder()?
            .name("Relief test tablet")
            .input_id(id(1))
            .with_keys(&buttons)?
            .with_absolute_axis(&axis(AbsoluteAxisCode::ABS_X, SCREEN.0))?
            .with_absolute_axis(&axis(AbsoluteAxisCode::ABS_Y, SCREEN.1))?
            .build()?;
        let wheels: AttributeSet<RelativeAxisCode> =
            [RelativeAxisCode::REL_X, RelativeAxisCode::REL_Y].into_iter().collect();
        let mouse = VirtualDevice::builder()?
            .name("Relief test mouse")
            .input_id(id(2))
            .with_keys(&buttons)?
            .with_relative_axes(&wheels)?
            .build()?;
        // Every key of a plain keyboard, so that udev knows it for one.
        let keys: AttributeSet<KeyCode> = (1..=111).map(KeyCode::new).collect();
        let keyboard = VirtualDevice::builder()?
            .name("Relief test keyboard")
            .input_id(id(3))
            .with_keys(&keys)?
            .build()?;
        sleep(PLUGGED_IN);
        Ok(Self {
            tablet,
            mouse,
            keyboard,
        })
    }
}

fn sent(done: std::io::Result<()>) {
    done.expect("an event for the kernel");
}

impl Devices for Kernel {
    fn go(&mut self, x: f64, y: f64) {
        let to = |axis: AbsoluteAxisCode, n: f64| InputEvent::new(evdev::EventType::ABSOLUTE.0, axis.0, n as i32);
        sent(
            self.tablet
                .emit(&[to(AbsoluteAxisCode::ABS_X, x), to(AbsoluteAxisCode::ABS_Y, y)]),
        );
    }
    fn shove(&mut self, x: i32, y: i32) {
        let by = |axis: RelativeAxisCode, n| InputEvent::new(evdev::EventType::RELATIVE.0, axis.0, n);
        sent(
            self.mouse
                .emit(&[by(RelativeAxisCode::REL_X, x), by(RelativeAxisCode::REL_Y, y)]),
        );
    }
    fn button(&mut self, down: bool) {
        sent(
            self.tablet
                .emit(&[KeyEvent::new(KeyCode::BTN_LEFT, down as i32).into()]),
        );
    }
    fn key(&mut self, code: u32, down: bool) {
        sent(
            self.keyboard
                .emit(&[KeyEvent::new(KeyCode::new(code as u16), down as i32).into()]),
        );
    }
    fn wait(&mut self, ms: u64) -> Done {
        sleep(Duration::from_millis(ms));
        Ok(())
    }
}
