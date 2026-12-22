//! What Angular put on the screen, as things the compositor can stack. The places in a step are those of `host.mjs`.
use smithay::{
    backend::{
        allocator::Fourcc,
        renderer::{
            Bind, Color32F, Frame, ImportMem, Offscreen, Renderer, Texture,
            element::{Element, Id, Kind, RenderElement},
            gles::{
                GlesError, GlesFrame, GlesPixelProgram, GlesRenderer, GlesTexProgram, GlesTexture, Uniform,
                UniformName, UniformType, ffi,
            },
            utils::{CommitCounter, DamageSet, OpaqueRegions},
        },
    },
    utils::{Buffer, Physical, Rectangle, Scale, Transform},
};
use std::collections::HashMap;

pub const STEP: usize = 32;
const FILL: f64 = 1.0;
const TILES: f64 = 2.0;
const SURFACE: f64 = 3.0;
/// Blank tiles round a bitmap, for its shadows.
const MARGIN: i32 = 4;

type Step = [f64; STEP];

pub enum Item {
    Plane(Plane),
    /// An application's window goes here: its number, and where.
    Surface(u32, i32, i32),
}

#[derive(Clone)]
pub struct Plane {
    id: Id,
    commit: CommitCounter,
    step: Box<Step>,
    rect: Rectangle<i32, Physical>,
    look: Look,
}

#[derive(Clone)]
enum Look {
    Paper(GlesPixelProgram),
    /// Tiles made by the shader from a bitmap, one texel a tile.
    Tiles(GlesTexProgram, GlesTexture),
    /// The same tiles, kept as pixels.
    Kept(GlesTexture),
}

pub struct Scene {
    paper: GlesPixelProgram,
    tiles: GlesTexProgram,
    bitmaps: HashMap<u32, GlesTexture>,
    kept: HashMap<(u32, u32, u32), Plane>,
    pub items: Vec<Item>,
    pointer: Vec<Plane>,
    /// Whether to keep tiles as pixels. DESK_KEEP=0 runs the shader each time.
    keep: bool,
}

impl Scene {
    pub fn new(r: &mut GlesRenderer) -> Result<Self, GlesError> {
        use UniformType::*;
        let named = |all: &[(&'static str, UniformType)]| -> Vec<UniformName<'static>> {
            all.iter().map(|&(name, kind)| UniformName::new(name, kind)).collect()
        };
        let paper = named(&[("start", _3f), ("stop", _3f), ("where", _4f), ("unit", _1f)]);
        let tiles = named(&[
            ("cells", _2f),
            ("device", _1f),
            ("tile", _3f),
            ("shadow", _4f),
            ("shade", _3f),
            ("tones", _4f),
            ("edges", _4f),
            ("bevel", _1f),
        ]);
        Ok(Self {
            paper: r.compile_custom_pixel_shader(include_str!("paper.frag"), &paper)?,
            tiles: r.compile_custom_texture_shader(include_str!("tiles.frag"), &tiles)?,
            bitmaps: HashMap::new(),
            kept: HashMap::new(),
            items: vec![],
            pointer: vec![],
            keep: std::env::var("DESK_KEEP").as_deref() != Ok("0"),
        })
    }

    pub fn bitmap(&mut self, r: &mut GlesRenderer, id: u32, w: i32, h: i32, data: &[u8]) {
        let (cw, ch) = (w + 2 * MARGIN, h + 2 * MARGIN);
        let mut texels = vec![0u8; (cw * ch * 4) as usize];
        for (y, row) in data.chunks_exact(w as usize).enumerate() {
            let at = (((y as i32 + MARGIN) * cw + MARGIN) * 4) as usize;
            row.iter().enumerate().for_each(|(x, &v)| texels[at + x * 4] = v);
        }
        let texture = r.import_memory(&texels, Fourcc::Abgr8888, (cw, ch).into(), false);
        self.bitmaps.insert(id, texture.expect("a texture"));
    }

    /// Takes a new mouse pointer, top layer first.
    pub fn point(&mut self, r: &mut GlesRenderer, numbers: &[f64]) {
        self.pointer.clear();
        for &step in numbers.as_chunks::<STEP>().0 {
            let Some(bitmap) = self.bitmaps.remove(&(step[6] as u32)) else {
                continue;
            };
            let (d, size) = (step[9] as i32, bitmap.size());
            let at = (step[7] as i32 - MARGIN * d, step[8] as i32 - MARGIN * d);
            let mut plane = Plane {
                id: Id::new(),
                commit: CommitCounter::default(),
                step: Box::new(step),
                rect: Rectangle::new(at.into(), (size.w * d, size.h * d).into()),
                look: Look::Tiles(self.tiles.clone(), bitmap.clone()),
            };
            if let Ok(kept) = plane.pixels(r, &self.tiles, &bitmap) {
                plane.look = Look::Kept(kept);
            }
            self.pointer.push(plane);
        }
    }

    pub fn pointer(&self, (x, y): (i32, i32)) -> impl Iterator<Item = Plane> {
        self.pointer.iter().cloned().map(move |mut plane| {
            plane.step[7] += x as f64;
            plane.step[8] += y as f64;
            plane.rect.loc += (x, y).into();
            plane
        })
    }

    /// Takes a new frame. What looks as it did keeps its identity, so only the rest is drawn again.
    pub fn take(&mut self, r: &mut GlesRenderer, numbers: &[f64]) {
        let mut before = std::mem::take(&mut self.kept);
        let mut nth: HashMap<(u32, u32), u32> = HashMap::new();
        let mut used = vec![];
        self.items.clear();
        for &step in numbers.as_chunks::<STEP>().0 {
            let int = |i: usize| step[i] as i32;
            if step[0] == SURFACE {
                self.items.push(Item::Surface(step[6] as u32, int(2), int(3)));
                continue;
            }
            let tiled = step[0] == TILES;
            let mut rect = Rectangle::new((int(2), int(3)).into(), (int(4) - int(2), int(5) - int(3)).into());
            let look = if tiled {
                let Some(texture) = self.bitmaps.get(&(step[6] as u32)) else {
                    continue;
                };
                used.push(step[6] as u32);
                let (m, size) = (MARGIN * int(9), texture.size());
                let whole = Rectangle::new(
                    (int(7) - m, int(8) - m).into(),
                    (size.w * int(9), size.h * int(9)).into(),
                );
                let Some(seen) = whole.intersection(rect) else { continue };
                rect = seen;
                Look::Tiles(self.tiles.clone(), texture.clone())
            } else {
                Look::Paper(self.paper.clone())
            };
            if rect.is_empty() {
                continue;
            }
            let n = nth.entry((step[0] as u32, step[1] as u32)).or_default();
            let key = (step[0] as u32, step[1] as u32, *n);
            *n += 1;
            let mut plane = before.remove(&key).unwrap_or_else(|| Plane {
                id: Id::new(),
                commit: CommitCounter::default(),
                step: Box::new([0.0; STEP]),
                rect,
                look: look.clone(),
            });
            // Tiles that are the same twice in a row are drawn once more, to a texture. Moving them is then cheap.
            let same = tiled && plane.step[6] == step[6] && plane.step[9..] == step[9..];
            let changed = *plane.step != step;
            if changed {
                plane.commit.increment();
                (*plane.step, plane.rect) = (step, rect);
            }
            match &plane.look {
                Look::Kept(_) if same => {}
                Look::Tiles(program, bitmap) if same && self.keep => {
                    if let Ok(kept) = plane.pixels(r, program, bitmap) {
                        plane.look = Look::Kept(kept);
                    }
                }
                _ if changed => plane.look = look,
                _ => {}
            }
            self.kept.insert(key, plane.clone());
            self.items.push(Item::Plane(plane));
        }
        self.bitmaps.retain(|id, _| used.contains(id));
    }
}

impl Plane {
    fn paper(&self) -> Vec<Uniform<'static>> {
        let s = |i: usize| self.step[i] as f32;
        if self.step[0] != FILL {
            return vec![
                Uniform::new("start", [0.0f32; 3]),
                Uniform::new("stop", [0.0f32; 3]),
                Uniform::new("where", [0.0f32; 4]),
                Uniform::new("unit", s(6)),
            ];
        }
        let part = if s(8) > 0.0 { 1.0 } else { 255.0 };
        vec![
            Uniform::new("start", [s(9) / part, s(10) / part, s(11) / part]),
            Uniform::new("stop", [s(12) / part, s(13) / part, s(14) / part]),
            Uniform::new("where", [0.0, s(3) - s(6), s(7), s(8)]),
            Uniform::new("unit", 0.0f32),
        ]
    }

    fn pixels(
        &self,
        r: &mut GlesRenderer,
        program: &GlesTexProgram,
        bitmap: &GlesTexture,
    ) -> Result<GlesTexture, GlesError> {
        let (cells, d) = (bitmap.size(), self.step[9] as i32);
        let size = (cells.w * d, cells.h * d);
        let mut kept: GlesTexture = r.create_buffer(Fourcc::Abgr8888, size.into())?;
        let all = Rectangle::from_size(size.into());
        let from = Rectangle::from_size((cells.w as f64, cells.h as f64).into());
        let mut target = r.bind(&mut kept)?;
        let mut frame = r.render(&mut target, size.into(), Transform::Normal)?;
        frame.clear(Color32F::TRANSPARENT, &[all])?;
        let uniforms = self.tiles(bitmap);
        frame.render_texture_from_to(
            bitmap,
            from,
            all,
            &[all],
            &[],
            Transform::Normal,
            1.0,
            Some(program),
            &uniforms,
        )?;
        let _ = frame.finish()?;
        drop(target);
        Ok(kept)
    }

    fn tiles(&self, texture: &GlesTexture) -> Vec<Uniform<'static>> {
        let s = |i: usize| self.step[i] as f32;
        let (d, gap, size) = (s(9), s(10), texture.size());
        let bevel = if s(29) > 0.0 {
            (d * 0.08).round().max(1.0) / d
        } else {
            0.0
        };
        vec![
            Uniform::new("cells", [size.w as f32, size.h as f32]),
            Uniform::new("device", d),
            Uniform::new("tile", [(gap / 2.0).floor() / d, (d - gap) / d, s(11) / d]),
            Uniform::new("shadow", [(s(13) + s(19)) / d, (s(14) + s(20)) / d, s(12) / d, s(18)]),
            Uniform::new("shade", [s(15), s(16), s(17)]),
            Uniform::new("tones", [s(23), s(24), s(22), s(21) / d]),
            Uniform::new("edges", [s(25), s(26), s(27), s(28)]),
            Uniform::new("bevel", bevel),
        ]
    }
}

impl Element for Plane {
    fn id(&self) -> &Id {
        &self.id
    }
    fn current_commit(&self) -> CommitCounter {
        self.commit
    }
    fn src(&self) -> Rectangle<f64, Buffer> {
        let d = match self.look {
            Look::Paper(_) => return Rectangle::from_size((self.rect.size.w as f64, self.rect.size.h as f64).into()),
            Look::Tiles(..) => self.step[9],
            Look::Kept(_) => 1.0,
        };
        // The part of the texture that shows, in texels.
        let s = |i: usize| self.step[i];
        let m = MARGIN as f64 * s(9);
        let at = (
            (self.rect.loc.x as f64 - s(7) + m) / d,
            (self.rect.loc.y as f64 - s(8) + m) / d,
        );
        Rectangle::new(
            at.into(),
            (self.rect.size.w as f64 / d, self.rect.size.h as f64 / d).into(),
        )
    }
    fn geometry(&self, _: Scale<f64>) -> Rectangle<i32, Physical> {
        self.rect
    }
    fn damage_since(&self, _: Scale<f64>, commit: Option<CommitCounter>) -> DamageSet<i32, Physical> {
        if commit == Some(self.commit) {
            DamageSet::default()
        } else {
            DamageSet::from_slice(&[Rectangle::from_size(self.rect.size)])
        }
    }
    fn opaque_regions(&self, _: Scale<f64>) -> OpaqueRegions<i32, Physical> {
        if self.step[0] == FILL {
            OpaqueRegions::from_slice(&[Rectangle::from_size(self.rect.size)])
        } else {
            OpaqueRegions::default()
        }
    }
    fn kind(&self) -> Kind {
        Kind::Unspecified
    }
}

impl RenderElement<GlesRenderer> for Plane {
    fn draw(
        &self,
        frame: &mut GlesFrame<'_, '_>,
        src: Rectangle<f64, Buffer>,
        dst: Rectangle<i32, Physical>,
        damage: &[Rectangle<i32, Physical>],
        opaque: &[Rectangle<i32, Physical>],
    ) -> Result<(), GlesError> {
        let (texture, program, uniforms) = match &self.look {
            Look::Paper(program) => {
                let size = (dst.size.w, dst.size.h).into();
                return frame.render_pixel_shader_to(program, src, dst, size, Some(damage), 1.0, &self.paper());
            }
            Look::Tiles(program, bitmap) => (bitmap, Some(program), self.tiles(bitmap)),
            Look::Kept(pixels) => (pixels, None, vec![]),
        };
        // Ink that darkens is multiplied with what is behind it.
        if self.step[22] == 0.0 {
            // SAFETY: only the blend function changes, and it is put back below.
            frame.with_context(|gl| unsafe { gl.BlendFunc(ffi::DST_COLOR, ffi::ZERO) })?;
        }
        let normal = Transform::Normal;
        let done = frame.render_texture_from_to(texture, src, dst, damage, opaque, normal, 1.0, program, &uniforms);
        frame.with_context(|gl| unsafe { gl.BlendFunc(ffi::ONE, ffi::ONE_MINUS_SRC_ALPHA) })?;
        done
    }
}
