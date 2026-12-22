//! The same as `compare/drawing.ts`, without WebAssembly. Prints microseconds.
use std::{hint::black_box, time::Instant};

fn main() {
    let time = |rounds: u32, f: &dyn Fn()| {
        let mut all: Vec<f64> = (0..15)
            .map(|_| {
                let t = Instant::now();
                (0..rounds).for_each(|_| f());
                t.elapsed().as_secs_f64() * 1e6 / rounds as f64
            })
            .collect();
        all.sort_by(f64::total_cmp);
        all[7]
    };
    let hash = shared::play(1);
    let all = time(20, &|| _ = black_box(shared::play(1)));
    let one = time(500, &|| _ = black_box(shared::window(419, 127, true)));
    println!("rust {hash} {all:.1} {one:.2}");
}
