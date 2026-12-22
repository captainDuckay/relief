use crate::{Bitmap, Ink, art, draw_text, patterns};
use std::f64::consts::TAU;

const S: i32 = 32;

pub static ICON_NAMES: std::sync::LazyLock<Vec<&'static str>> =
    std::sync::LazyLock::new(|| art::ICONS.iter().map(|(name, _)| *name).collect());

/// A 12 × 12 icon; blank when there is none by that name.
pub fn icon(name: &str) -> Bitmap {
    let rows = art::ICONS.iter().find(|(n, _)| *n == name).map(|(_, rows)| *rows);
    Bitmap::from_rows(rows.unwrap_or(&[]))
}

/// A document with a folded corner: the base of every file icon.
fn page(b: &mut Bitmap) {
    let (x, y, w, h, fold) = (6, 2, 20, 28, 6);
    b.hline(x, y, w - fold).vline(x, y, h).hline(x, y + h - 1, w);
    b.vline(x + w - 1, y + fold, h - fold);
    b.line(x + w - fold, y, x + w - 1, y + fold - 1);
    b.vline(x + w - fold, y, fold).hline(x + w - fold, y + fold - 1, fold);
}

type Draw = fn(&mut Bitmap);
const DRAW: &[(&str, Draw)] = &[
    ("folder", |b| {
        b.hline(3, 7, 10)
            .line(13, 7, 15, 9)
            .hline(15, 9, 14)
            .frame_rect(3, 9, 26, 18);
        b.vline(3, 7, 3).hline(4, 11, 24);
    }),
    ("document", page),
    ("text", |b| {
        page(b);
        for y in (11..27).step_by(3) {
            b.hline(9, y, if y == 26 { 8 } else { 14 });
        }
    }),
    ("disk", |b| {
        b.frame_round(2, 9, 28, 14, 2, 1).hline(3, 18, 26);
        b.fill_rect(5, 20, 3, 1, Ink::Lit).fill_rect(24, 20, 3, 1, Ink::Lit);
        b.fill_pattern(10, 12, 12, 4, patterns::GRAY);
    }),
    ("trash", |b| {
        b.frame_rect(7, 9, 18, 21).hline(5, 7, 22).frame_rect(13, 4, 6, 3);
        for x in (11..23).step_by(4) {
            b.vline(x, 12, 15);
        }
    }),
    ("trash-full", |b| {
        b.frame_rect(7, 9, 18, 21).line(5, 6, 26, 3).line(5, 7, 26, 4);
        b.fill_pattern(8, 7, 16, 3, patterns::DARK);
        for x in (11..23).step_by(4) {
            b.vline(x, 12, 15);
        }
    }),
    ("mail", |b| {
        b.frame_rect(3, 8, 26, 17).line(3, 8, 16, 18).line(28, 8, 16, 18);
    }),
    ("clock", |b| {
        b.ring(15.5, 15.5, 13.0, 12.0).fill_rect(15, 7, 2, 10, Ink::Lit);
        b.line(16, 16, 22, 19).line(16, 17, 22, 20);
        for i in 0..12 {
            let (sin, cos) = (i as f64 / 12.0 * TAU).sin_cos();
            b.set(js_round(15.5 + sin * 10.0), js_round(15.5 - cos * 10.0), Ink::Lit);
        }
    }),
    ("paint", |b| {
        b.frame_rect(3, 3, 26, 26)
            .fill_pattern(4, 4, 24, 6, patterns::GRAY)
            .hline(4, 10, 24);
        b.line(8, 26, 22, 12)
            .line(9, 26, 23, 12)
            .fill_rect(22, 10, 4, 3, Ink::Lit);
    }),
    ("calculator", |b| {
        b.frame_round(6, 2, 20, 28, 2, 1).frame_rect(9, 5, 14, 6);
        draw_text(b, "42", 13, 6, Ink::Lit, i32::MAX);
        for i in 0..12 {
            b.fill_rect(9 + i % 3 * 5, 14 + i / 3 * 4, 3, 2, Ink::Lit);
        }
    }),
    ("settings", |b| {
        b.ring(15.5, 15.5, 9.0, 7.0).ring(15.5, 15.5, 3.5, 2.0);
        for i in 0..8 {
            let (sin, cos) = (i as f64 / 8.0 * TAU).sin_cos();
            let (x, y) = (js_round(15.5 + cos * 11.0), js_round(15.5 + sin * 11.0));
            b.fill_rect(x - 1, y - 1, 3, 3, Ink::Lit);
        }
    }),
    ("terminal", |b| {
        b.frame_rect(2, 4, 28, 22).fill_rect(3, 5, 26, 20, Ink::Lit);
        b.line_in(6, 9, 10, 13, Ink::Clear).line_in(6, 17, 10, 13, Ink::Clear);
        b.fill_rect(12, 18, 7, 1, Ink::Clear).vline(13, 27, 2).hline(9, 29, 14);
    }),
    ("note", |b| {
        b.frame_round(2, 3, 28, 20, 6, 1).line(8, 22, 6, 29).line(6, 29, 13, 22);
        b.fill_rect(11, 9, 2, 3, Ink::Lit).fill_rect(19, 9, 2, 3, Ink::Lit);
        b.line(10, 16, 13, 18).hline(13, 18, 6).line(19, 18, 22, 16);
    }),
    ("music", |b| {
        b.fill_rect(11, 6, 2, 17, Ink::Lit).fill_rect(23, 4, 2, 17, Ink::Lit);
        b.line(12, 6, 24, 4).line(12, 7, 24, 5).line(12, 8, 24, 6);
        b.disc(9.5, 23.5, 3.2).disc(21.5, 21.5, 3.2);
    }),
];

pub const BIG_ICON_NAMES: &[&str] = &[
    "folder",
    "document",
    "text",
    "disk",
    "trash",
    "trash-full",
    "mail",
    "clock",
    "paint",
    "calculator",
    "settings",
    "terminal",
    "note",
    "music",
];

/// JavaScript rounds halves up; Rust rounds them away from zero.
fn js_round(n: f64) -> i32 {
    (n + 0.5).floor() as i32
}

fn silhouette(lines: &Bitmap) -> Bitmap {
    let mut out = Bitmap::new(S, S);
    out.fill_rect(0, 0, S, S, Ink::Lit);
    let mut stack: Vec<(i32, i32)> = (0..S).flat_map(|i| [(i, 0), (i, S - 1), (0, i), (S - 1, i)]).collect();
    while let Some((x, y)) = stack.pop() {
        if out.get(x, y) == 0 || lines.get(x, y) != 0 {
            continue;
        }
        out.set(x, y, Ink::Clear);
        stack.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]);
    }
    out
}

/// A 32 × 32 desktop icon; selected, it is inverted inside its silhouette.
pub fn big_icon(name: &str, selected: bool) -> Bitmap {
    let mut lines = Bitmap::new(S, S);
    if let Some((_, draw)) = DRAW.iter().find(|(n, _)| *n == name) {
        draw(&mut lines);
    }
    if !selected {
        return lines;
    }
    let mask = silhouette(&lines);
    let mut b = Bitmap::new(S, S);
    for y in 0..S {
        for x in (0..S).filter(|&x| mask.get(x, y) != 0) {
            let edge = [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)];
            let edge = edge.iter().any(|&(x, y)| mask.get(x, y) == 0);
            if edge || lines.get(x, y) == 0 {
                b.set(x, y, Ink::Lit);
            }
        }
    }
    b
}
