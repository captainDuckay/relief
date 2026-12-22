//! Prints the same list as `../parity.ts`, drawn by this crate.
use relief::*;

fn main() {
    drawings(&std::env::args().nth(1).unwrap_or_default(), |name, b| {
        println!("{name} {}x{} {}", b.width, b.height, hash(&b));
    });
}

pub fn hash(b: &Bitmap) -> u32 {
    let step = |h: u32, &v: &u8| (h ^ v as u32).wrapping_mul(16777619);
    b.data.iter().fold(2166136261, step)
}

/// Makes each drawing and hands it to `show` with its name.
pub fn drawings(characters: &str, mut show: impl FnMut(String, Bitmap)) {
    for c in characters.chars() {
        show(format!("glyph {c}"), text_bitmap(&c.to_string()));
    }
    for t in ["Relief HD", "Every pixel is a place.", "åæø ☃ “quoted”"] {
        show(format!("text {t}"), text_bitmap(t));
    }
    for w in [0, 5, 20, 41, 70, 200] {
        show(
            format!("cut {w}"),
            text_bitmap(&truncate_text("Holiday budget 2026", w)),
        );
    }
    for name in ICON_NAMES.iter() {
        show(format!("icon {name}"), icon(name));
    }
    for name in BIG_ICON_NAMES {
        for on in [false, true] {
            show(format!("big {name} {on}"), big_icon(name, on));
            show(format!("dock {name} {on}"), draw_dock_icon(name, on));
            show(
                format!("desktop {name} {on}"),
                draw_desktop_icon(name, "Holiday budget 2026", on),
            );
        }
    }
    for width in [60, 101, 160, 236, 419] {
        for height in [18, 42, 127] {
            for flags in 0..8 {
                let (active, minimizable, collapsed) = (flags & 1 != 0, flags & 2 != 0, flags & 4 != 0);
                let w = Window {
                    width,
                    height,
                    title: "ada@relief: ~",
                    active,
                    minimizable,
                    collapsed,
                };
                show(format!("window {width} {height} {flags}"), draw_window(&w));
            }
        }
    }
    for (w, h) in [(362, 54), (40, 40), (41, 90), (12, 7)] {
        show(format!("pill {w} {h}"), draw_pill(w, h));
    }
    for label in ["File", "Edit", "Special"] {
        for open in [false, true] {
            show(format!("trigger {label} {open}"), draw_bar_trigger(label, open));
        }
    }
    let item = |label, shortcut, disabled| MenuItem::Item {
        label,
        shortcut,
        disabled,
    };
    let items = [
        item("New Terminal", "⌘N", false),
        MenuItem::Divider,
        item("Close Window", "⌘W", true),
        item("Log Out", "", false),
    ];
    for active in [-1, 0, 2, 3] {
        show(
            format!("menu {active}"),
            draw_menu_panel(&items, usize::try_from(active).ok()),
        );
    }
    for (name, avatar) in [
        ("Ada Lovelace", "star"),
        ("Charles Babbage", "star"),
        ("Guest", "sparkle"),
    ] {
        for focused in [false, true] {
            show(format!("user {name} {focused}"), draw_user(name, avatar, focused));
        }
    }
}
