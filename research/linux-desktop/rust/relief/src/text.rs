use crate::{Bitmap, Blit, Ink, art};
use std::{collections::HashMap, sync::LazyLock};

pub const GLYPH_HEIGHT: i32 = 10;
const TRACKING: i32 = 1;
const FALLBACK: &[&str] = &[
    "######", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "######",
];

static GLYPHS: LazyLock<HashMap<char, Bitmap>> =
    LazyLock::new(|| art::GLYPHS.iter().map(|(c, rows)| (*c, padded(rows))).collect());
static MISSING: LazyLock<Bitmap> = LazyLock::new(|| padded(FALLBACK));

fn padded(rows: &[&str]) -> Bitmap {
    let drawn = Bitmap::from_rows(rows);
    let mut b = Bitmap::new(drawn.width, GLYPH_HEIGHT);
    b.blit(&drawn, 0, 0, Blit::Or);
    b
}

fn glyph(c: char) -> &'static Bitmap {
    GLYPHS.get(&c).unwrap_or(&MISSING)
}

pub fn measure_text(text: &str) -> i32 {
    let glyphs: i32 = text.chars().map(|c| glyph(c).width).sum();
    glyphs + (text.chars().count() as i32 - 1).max(0) * TRACKING
}

/// Draws text with its cap line at `y`, stopping before `clip_right`.
pub fn draw_text(b: &mut Bitmap, text: &str, mut x: i32, y: i32, ink: Ink, clip_right: i32) {
    for c in text.chars() {
        let g = glyph(c);
        for gy in 0..g.height {
            for gx in (0..g.width).filter(|gx| x + gx < clip_right) {
                if g.get(gx, gy) != 0 {
                    b.set(x + gx, y + gy, ink);
                }
            }
        }
        x += g.width + TRACKING;
    }
}

pub fn text_bitmap(text: &str) -> Bitmap {
    let mut b = Bitmap::new(measure_text(text).max(1), GLYPH_HEIGHT);
    draw_text(&mut b, text, 0, 0, Ink::Lit, i32::MAX);
    b
}

/// Text no wider than `max` pixels, cut after the last whole letter that leaves room for "…".
pub fn truncate_text(text: &str, max: i32) -> String {
    if measure_text(text) <= max {
        return text.into();
    }
    let room = max - measure_text("…");
    if room < 0 {
        return String::new();
    }
    let mut width = 0;
    let fits = |c: &char| {
        width += glyph(*c).width + TRACKING;
        width <= room
    };
    let kept: String = text.chars().take_while(fits).collect();
    kept.trim_end().to_owned() + "…"
}
