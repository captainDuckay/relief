/// A lit pixel in quiet ink, for secondary text.
pub const QUIET: u8 = 2;

pub type Pattern = [u8; 8];
pub mod patterns {
    use super::Pattern;
    pub const GRAY: Pattern = [0xaa, 0x55, 0xaa, 0x55, 0xaa, 0x55, 0xaa, 0x55];
    pub const DARK: Pattern = [0x77, 0xff, 0xdd, 0xff, 0x77, 0xff, 0xdd, 0xff];
    pub const DUST: Pattern = [0x80, 0, 0, 0, 0x08, 0, 0, 0];
}

#[derive(Clone, Copy, PartialEq)]
pub enum Ink {
    Clear,
    Lit,
    Quiet,
    Xor,
}
use Ink::*;

#[derive(Clone, Copy, PartialEq)]
pub enum Blit {
    Or,
    Quiet,
    Clear,
    Xor,
    Copy,
}

/// The only drawing surface in Relief: a pixel is either lit or not.
#[derive(Clone, PartialEq, Debug)]
pub struct Bitmap {
    pub width: i32,
    pub height: i32,
    pub data: Vec<u8>,
}

impl Bitmap {
    pub fn new(width: i32, height: i32) -> Self {
        let (width, height) = (width.max(0), height.max(0));
        Self {
            width,
            height,
            data: vec![0; (width * height) as usize],
        }
    }

    pub fn from_rows(rows: &[&str]) -> Self {
        let width = rows.iter().map(|r| r.len()).max().unwrap_or(0);
        let mut b = Self::new(width as i32, rows.len() as i32);
        for (y, row) in rows.iter().enumerate() {
            for (x, c) in row.bytes().enumerate() {
                b.data[y * width + x] = (c == b'#') as u8;
            }
        }
        b
    }

    fn index(&self, x: i32, y: i32) -> Option<usize> {
        let inside = x >= 0 && y >= 0 && x < self.width && y < self.height;
        inside.then(|| (y * self.width + x) as usize)
    }

    pub fn get(&self, x: i32, y: i32) -> u8 {
        self.index(x, y).map_or(0, |i| self.data[i])
    }

    pub fn set(&mut self, x: i32, y: i32, ink: Ink) {
        let Some(i) = self.index(x, y) else { return };
        self.data[i] = match ink {
            Clear => 0,
            Lit => 1,
            Quiet => QUIET,
            Xor => (self.data[i] == 0) as u8,
        };
    }

    pub fn fill_rect(&mut self, x: i32, y: i32, w: i32, h: i32, ink: Ink) -> &mut Self {
        for yy in y..y + h {
            for xx in x..x + w {
                self.set(xx, yy, ink);
            }
        }
        self
    }

    pub fn hline(&mut self, x: i32, y: i32, w: i32) -> &mut Self {
        self.fill_rect(x, y, w, 1, Lit)
    }

    pub fn vline(&mut self, x: i32, y: i32, h: i32) -> &mut Self {
        self.fill_rect(x, y, 1, h, Lit)
    }

    pub fn dotted_hline(&mut self, x: i32, y: i32, w: i32) -> &mut Self {
        for xx in (x..x + w).filter(|xx| (xx + y) % 2 == 0) {
            self.set(xx, y, Lit);
        }
        self
    }

    pub fn frame_rect(&mut self, x: i32, y: i32, w: i32, h: i32) -> &mut Self {
        self.hline(x, y, w).hline(x, y + h - 1, w);
        self.vline(x, y + 1, h - 2).vline(x + w - 1, y + 1, h - 2)
    }

    pub fn fill_pattern(&mut self, x: i32, y: i32, w: i32, h: i32, pattern: Pattern) -> &mut Self {
        for yy in y..y + h {
            for xx in x..x + w {
                if pattern[yy.rem_euclid(8) as usize] >> (7 - xx.rem_euclid(8)) & 1 == 1 {
                    self.set(xx, yy, Lit);
                }
            }
        }
        self
    }

    /// Fills a rectangle with pixel-stepped round corners.
    pub fn fill_round(&mut self, x: i32, y: i32, w: i32, h: i32, r: i32, ink: Ink) -> &mut Self {
        let insets = corner_insets(r.min(w / 2).min(h / 2));
        for row in 0..h {
            let edge = row.min(h - 1 - row) as usize;
            let inset = insets.get(edge).copied().unwrap_or(0);
            self.fill_rect(x + inset, y + row, w - 2 * inset, 1, ink);
        }
        self
    }

    pub fn frame_round(&mut self, x: i32, y: i32, w: i32, h: i32, r: i32, t: i32) -> &mut Self {
        let mut ring = Bitmap::new(w, h);
        ring.fill_round(0, 0, w, h, r, Lit);
        ring.fill_round(t, t, w - 2 * t, h - 2 * t, (r - t).max(0), Clear);
        self.blit(&ring, x, y, Blit::Or)
    }

    pub fn disc(&mut self, cx: f64, cy: f64, radius: f64) -> &mut Self {
        self.ring(cx, cy, radius, -1.0)
    }

    /// Everything farther than `inner` from the centre and no farther than `outer`.
    pub fn ring(&mut self, cx: f64, cy: f64, outer: f64, inner: f64) -> &mut Self {
        let i2 = if inner < 0.0 { -1.0 } else { inner * inner };
        for y in (cy - outer).floor() as i32..=(cy + outer).ceil() as i32 {
            for x in (cx - outer).floor() as i32..=(cx + outer).ceil() as i32 {
                let (dx, dy) = (x as f64 + 0.5 - cx, y as f64 + 0.5 - cy);
                let d = dx * dx + dy * dy;
                if d <= outer * outer && d > i2 {
                    self.set(x, y, Lit);
                }
            }
        }
        self
    }

    pub fn line(&mut self, x0: i32, y0: i32, x1: i32, y1: i32) -> &mut Self {
        self.line_in(x0, y0, x1, y1, Lit)
    }

    pub fn line_in(&mut self, mut x0: i32, mut y0: i32, x1: i32, y1: i32, ink: Ink) -> &mut Self {
        let (dx, dy) = ((x1 - x0).abs(), -(y1 - y0).abs());
        let (sx, sy) = (if x0 < x1 { 1 } else { -1 }, if y0 < y1 { 1 } else { -1 });
        let mut err = dx + dy;
        loop {
            self.set(x0, y0, ink);
            if x0 == x1 && y0 == y1 {
                return self;
            }
            let e2 = 2 * err;
            if e2 >= dy {
                err += dy;
                x0 += sx;
            }
            if e2 <= dx {
                err += dx;
                y0 += sy;
            }
        }
    }

    pub fn blit(&mut self, src: &Bitmap, x: i32, y: i32, mode: Blit) -> &mut Self {
        for sy in 0..src.height {
            for sx in 0..src.width {
                let v = src.data[(sy * src.width + sx) as usize];
                let ink = match mode {
                    Blit::Copy => [Clear, Lit, Quiet][v as usize],
                    _ if v == 0 => continue,
                    Blit::Or => Lit,
                    Blit::Quiet => Quiet,
                    Blit::Clear => Clear,
                    Blit::Xor => Xor,
                };
                self.set(x + sx, y + sy, ink);
            }
        }
        self
    }

    pub fn scale(&self, f: i32) -> Bitmap {
        let mut out = Bitmap::new(self.width * f, self.height * f);
        for y in 0..out.height {
            for x in 0..out.width {
                out.data[(y * out.width + x) as usize] = self.get(x / f, y / f);
            }
        }
        out
    }
}

/// How far each row of a round corner is pulled in, from the outermost row inwards.
fn corner_insets(r: i32) -> Vec<i32> {
    match r {
        ..=0 => vec![],
        1 | 2 => vec![1],
        3 => vec![2, 1],
        _ => (0..r)
            .map(|i| {
                let (r, dy) = (r as f64, (r - i) as f64 - 0.5);
                (r - (r * r - dy * dy).sqrt()).round() as i32
            })
            .take_while(|&inset| inset > 0)
            .collect(),
    }
}
