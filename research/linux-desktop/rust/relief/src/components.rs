//! What the components draw: window, dock, menus, desktop icons and the lock screen.
use crate::{Bitmap, Blit, GLYPH_HEIGHT, Ink, big_icon, draw_text, icon, measure_text, truncate_text};

const ASCENT: i32 = 8;
const ICON: i32 = 12;
const MARGIN: i32 = 2;

pub const TITLE_BAR: i32 = 18;

pub struct Window<'a> {
    pub width: i32,
    pub height: i32,
    pub title: &'a str,
    pub active: bool,
    pub collapsed: bool,
    pub minimizable: bool,
}

pub fn draw_window(w: &Window) -> Bitmap {
    let Window { width, height, .. } = *w;
    let mut b = Bitmap::new(width, height);
    b.frame_rect(0, 0, width - 1, height - 1)
        .vline(width - 1, 1, height - 1)
        .hline(1, height - 1, width - 1);
    if !w.collapsed {
        b.hline(1, TITLE_BAR - 1, width - 3);
    }
    let title_width = measure_text(w.title).min(width - 60);
    let title_x = ((width - 1 - title_width).div_euclid(2)).max(26);
    if w.active {
        for y in (4..TITLE_BAR - 4).step_by(2) {
            b.hline(3, y, width - 7);
        }
        b.fill_rect(title_x - 5, 2, title_width + 10, TITLE_BAR - 4, Ink::Clear);
        let mut slot = |x: i32| {
            b.fill_rect(x, 2, 14, TITLE_BAR - 4, Ink::Clear)
                .frame_rect(x + 2, 4, 10, 10);
        };
        slot(5);
        slot(width - 21);
        if w.minimizable {
            slot(width - 37);
            b.hline(width - 33, 11, 6);
        }
        b.frame_rect(width - 19, 4, 6, 6);
    }
    draw_text(&mut b, w.title, title_x, 4, Ink::Lit, title_x + title_width);
    if w.active && !w.collapsed {
        let (x, y) = (width - 14, height - 14);
        b.hline(x, y, 12).vline(x, y, 12).frame_rect(x + 3, y + 3, 8, 8);
    }
    b
}

pub fn draw_dock_icon(name: &str, running: bool) -> Bitmap {
    let mut b = Bitmap::new(36, 38);
    b.blit(&big_icon(name, false), 2, 0, Blit::Or);
    if running {
        b.fill_rect(17, 35, 3, 3, Ink::Lit);
    }
    b
}

/// The floating toolbar's pill, which is also the dock's shelf.
pub fn draw_pill(w: i32, h: i32) -> Bitmap {
    let mut b = Bitmap::new(w, h);
    let r = w.min(h) / 2;
    b.frame_round(0, 0, w, h, r, 1)
        .frame_round(2, 2, w - 4, h - 4, r - 2, 1);
    b
}

pub fn draw_bar_trigger(label: &str, open: bool) -> Bitmap {
    let w = measure_text(label) + 12;
    let mut b = Bitmap::new(w + 2 * MARGIN, 16 + 2 * MARGIN);
    if open {
        b.fill_rect(MARGIN, MARGIN, w, 16, Ink::Lit);
    }
    let ink = if open { Ink::Clear } else { Ink::Lit };
    draw_text(&mut b, label, MARGIN + 6, MARGIN + 4, ink, i32::MAX);
    b
}

#[derive(Clone, Copy)]
pub enum MenuItem<'a> {
    Divider,
    Item {
        label: &'a str,
        shortcut: &'a str,
        disabled: bool,
    },
}

pub const MENU_ROW: i32 = 16;

/// Where each item of a menu panel sits.
pub fn menu_tops(items: &[MenuItem]) -> (Vec<i32>, i32) {
    let mut y = 3;
    let tops = items.iter().map(|item| {
        let top = y;
        y += if matches!(item, MenuItem::Divider) { 7 } else { MENU_ROW };
        top
    });
    let tops = tops.collect();
    (tops, y + 3)
}

pub fn draw_menu_panel(items: &[MenuItem], active: Option<usize>) -> Bitmap {
    let (mut label_w, mut shortcut_w) = (0, 0);
    for item in items {
        if let MenuItem::Item { label, shortcut, .. } = item {
            label_w = label_w.max(measure_text(label));
            shortcut_w = shortcut_w.max(if shortcut.is_empty() {
                0
            } else {
                measure_text(shortcut) + 12
            });
        }
    }
    let width = (14 + label_w + shortcut_w + 12).max(80);
    let (tops, height) = menu_tops(items);
    let mut b = Bitmap::new(width + 1, height + 1);
    b.frame_rect(0, 0, width, height)
        .vline(width, 1, height)
        .hline(1, height, width);
    for (i, (item, y)) in items.iter().zip(tops).enumerate() {
        let MenuItem::Item {
            label,
            shortcut,
            disabled,
        } = *item
        else {
            b.dotted_hline(1, y + 3, width - 2);
            continue;
        };
        let on = active == Some(i) && !disabled;
        if on {
            b.fill_rect(1, y, width - 2, MENU_ROW, Ink::Lit);
        }
        let ink = if on {
            Ink::Clear
        } else if disabled {
            Ink::Quiet
        } else {
            Ink::Lit
        };
        draw_text(&mut b, label, 14, y + 4, ink, i32::MAX);
        draw_text(
            &mut b,
            shortcut,
            width - 6 - measure_text(shortcut),
            y + 4,
            ink,
            i32::MAX,
        );
    }
    b
}

pub fn draw_desktop_icon(name: &str, label: &str, selected: bool) -> Bitmap {
    let mut b = Bitmap::new(76, 49);
    b.blit(&big_icon(name, selected), 22, 0, Blit::Or);
    let label = truncate_text(label, 70);
    let w = measure_text(&label);
    let x = (76 - w).div_euclid(2);
    if selected {
        b.fill_rect(x - 3, 35, w + 6, 14, Ink::Lit);
    }
    draw_text(
        &mut b,
        &label,
        x,
        38,
        if selected { Ink::Clear } else { Ink::Lit },
        i32::MAX,
    );
    b
}

/// A person to choose on the lock screen.
pub fn draw_user(name: &str, avatar: &str, focused: bool) -> Bitmap {
    let name_w = measure_text(name);
    let (w, h) = ((name_w + 12).max(64), 6 + 40 + 5 + GLYPH_HEIGHT + 6);
    let mut face = Bitmap::new(40, 40);
    face.ring(20.0, 20.0, 20.0, 18.0).blit(
        &icon(avatar).scale(2),
        (40 - ICON * 2) / 2,
        (40 - ICON * 2) / 2,
        Blit::Or,
    );
    let mut b = Bitmap::new(w, h);
    b.blit(&face, (w - 40) / 2, 6, Blit::Or);
    draw_text(&mut b, name, (w - name_w) / 2, 6 + 40 + 5, Ink::Lit, i32::MAX);
    if focused {
        b.frame_round(0, 0, w, h, 6, 1);
    }
    b
}

const _: () = assert!(TITLE_BAR - 1 - ASCENT == 9);
