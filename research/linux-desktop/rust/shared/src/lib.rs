//! The second option in small: the drawing core in Rust, called from the browser as WebAssembly.
#[allow(dead_code)]
#[path = "../../relief/examples/parity.rs"]
mod parity;

use relief::{Bitmap, Window, draw_window};
use std::cell::RefCell;

/// Makes all drawings this many times. Returns a hash of them, to compare with the library's.
#[unsafe(no_mangle)]
pub extern "C" fn play(rounds: u32) -> u32 {
    let mut all = 0;
    for _ in 0..rounds {
        parity::drawings("", |_, b| all ^= parity::hash(&b));
    }
    all
}

thread_local!(static LAST: RefCell<Bitmap> = RefCell::new(Bitmap::new(0, 0)));

/// Draws a window as a component would: numbers in, and a place in memory with the pixels out.
#[unsafe(no_mangle)]
pub extern "C" fn window(width: i32, height: i32, active: bool) -> *const u8 {
    let window = Window {
        width,
        height,
        title: "ada@relief: ~",
        active,
        minimizable: true,
        collapsed: false,
    };
    LAST.with_borrow_mut(|last| {
        *last = draw_window(&window);
        last.data.as_ptr()
    })
}
