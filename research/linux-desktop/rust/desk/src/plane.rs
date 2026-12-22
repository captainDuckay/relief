//! A plane of Relief as something the compositor can stack: a bitmap on the GPU, drawn by `tiles.frag`.
use relief::Bitmap;
use smithay::{
    backend::{
        allocator::Fourcc,
        renderer::{
            ImportMem, Texture,
            element::{Element, Id, Kind, RenderElement},
            gles::{
                GlesError, GlesFrame, GlesRenderer, GlesTexProgram, GlesTexture, Uniform, UniformName, UniformType,
            },
            utils::{CommitCounter, DamageSet, OpaqueRegions},
        },
    },
    utils::{Buffer, Physical, Point, Rectangle, Scale, Size, Transform},
};

/// Blank tiles round a plane, for its shadows.
const MARGIN: i32 = 4;

#[derive(Clone, Copy, PartialEq)]
pub struct Tone {
    top: [f32; 3],
    bottom: [f32; 3],
    ink: f32,
    quiet: f32,
    /// The light and the dark edge of a large tile, and quiet ink's share of a step.
    edges: [f32; 3],
    shade: [f32; 4],
}

const HUE: f32 = 287.0;
const CHROMA: f32 = 0.105;

impl Tone {
    fn new(l: [f32; 2], chroma: f32, ink: [u8; 3], share: f32, shade: [f32; 4]) -> Self {
        let lab = |l: f32, c: f32| {
            let (sin, cos) = HUE.to_radians().sin_cos();
            [l, c * cos, c * sin]
        };
        let [ink, light, dark] = ink.map(f32::from);
        Self {
            top: lab(l[0], CHROMA * chroma),
            bottom: lab(l[1], CHROMA * chroma * 1.08),
            ink: ink / 255.0,
            quiet: (255.0 + (ink - 255.0) * share).round() / 255.0,
            edges: [light / 255.0, dark / 255.0, share],
            shade: [shade[0] / 255.0, shade[1] / 255.0, shade[2] / 255.0, shade[3]],
        }
    }
    pub fn deep() -> Self {
        // The web demo shows its scenery in the fainter ambient ink; this is for comparing with it.
        let ink = if std::env::var_os("DESK_AMBIENT").is_some() {
            [0xc3, 0xd6, 0xb0]
        } else {
            [0x80, 0x9a, 0x6c]
        };
        Self::new([0.57, 0.45], 1.0, ink, 0.75, [18.0, 4.0, 46.0, 0.46])
    }
    pub fn pale() -> Self {
        Self::new([0.95, 0.87], 0.42, [0x5c, 0x74, 0x4c], 0.75, [30.0, 10.0, 60.0, 0.28])
    }
}

/// Where the paper lies that a plane is drawn on.
#[derive(Clone, Copy)]
pub enum Paper {
    /// The plane has none of its own: it is ink on the paper behind it, which starts at 0 and is this high.
    Behind(i32),
    /// The plane is a sheet of its own, cut to the outline of its tiles.
    Own,
    /// Cut to the outline, but showing the paper of the whole screen, this high.
    Shared(i32),
}

pub struct Shader(GlesTexProgram);

impl Shader {
    pub fn new(renderer: &mut GlesRenderer) -> Result<Self, GlesError> {
        use UniformType::*;
        let names = [
            ("cells", _2f),
            ("device", _1f),
            ("tile", _3f),
            ("near", _4f),
            ("far", _4f),
            ("top", _3f),
            ("bottom", _3f),
            ("gradient", _2f),
            ("ink", _3f),
            ("quiet", _3f),
            ("shade", _3f),
            ("bevel", _4f),
            ("night", _1f),
        ];
        let names = names.map(|(name, kind)| UniformName::new(name, kind));
        renderer
            .compile_custom_texture_shader(include_str!("tiles.frag"), &names)
            .map(Self)
    }
}

#[derive(Clone)]
pub struct Plane {
    id: Id,
    commit: CommitCounter,
    texture: GlesTexture,
    program: GlesTexProgram,
    at: Point<i32, Physical>,
    device: i32,
    gradient: [f32; 2],
    paper: Paper,
    tone: Tone,
    opaque: bool,
}

impl Plane {
    /// `at` is where the bitmap's first tile goes, in screen pixels.
    pub fn new(
        r: &mut GlesRenderer,
        s: &Shader,
        b: &Bitmap,
        at: (i32, i32),
        device: i32,
        paper: Paper,
        tone: Tone,
    ) -> Self {
        let m = MARGIN;
        let (w, h) = (b.width + 2 * m, b.height + 2 * m);
        let mut texels = vec![0u8; (w * h * 4) as usize];
        if let Paper::Behind(_) = paper {
            texels.chunks_mut(4).for_each(|t| t[1] = 1);
        }
        for y in 0..b.height {
            let row = &b.data[(y * b.width) as usize..][..b.width as usize];
            let texels = &mut texels[(((y + m) * w + m) * 4) as usize..];
            row.iter().enumerate().for_each(|(x, &v)| texels[x * 4] = v);
            if let (Some(first), Some(last)) = (row.iter().position(|&v| v != 0), row.iter().rposition(|&v| v != 0)) {
                (first..=last).for_each(|x| texels[x * 4 + 1] = 1);
            }
        }
        let texture = r
            .import_memory(&texels, Fourcc::Abgr8888, (w, h).into(), false)
            .expect("a texture");
        let at: Point<i32, Physical> = (at.0 - m * device, at.1 - m * device).into();
        let opaque = matches!(paper, Paper::Behind(_));
        let mut plane = Self {
            id: Id::new(),
            commit: CommitCounter::default(),
            texture,
            program: s.0.clone(),
            at,
            device,
            gradient: [0.0; 2],
            paper,
            tone,
            opaque,
        };
        plane.lay();
        plane
    }

    fn lay(&mut self) {
        let own = self.texture.height() as i32 - 2 * MARGIN;
        self.gradient = match self.paper {
            Paper::Behind(h) | Paper::Shared(h) => [self.at.y as f32, h as f32],
            Paper::Own => [(-MARGIN * self.device) as f32, (own * self.device) as f32],
        };
    }

    pub fn move_to(&mut self, x: i32, y: i32) {
        self.at = (x - MARGIN * self.device, y - MARGIN * self.device).into();
        self.lay();
    }

    fn size(&self) -> Size<i32, Physical> {
        let s = self.texture.size();
        (s.w * self.device, s.h * self.device).into()
    }

    /// The look of a tile at this size: the resolution tiers of core/functions.ts, without the
    /// flat one. There a tile has no space round it, and Relief is not Relief.
    fn uniforms(&self) -> Vec<Uniform<'static>> {
        let d = self.device as f32;
        let (gap, radius, bevel) = match self.device {
            18.. => ((d * 0.11).round().max(2.0), d * 0.16, (d * 0.08).round().max(1.0)),
            10.. => ((d * 0.12).round().max(1.0), d * 0.12, 0.0),
            _ => (1.0, 0.0, 0.0),
        };
        let near = (d * 0.55).max(1.5) / 2.0 / d;
        let far = (d * 1.1).max(2.0) / 2.0 / d;
        let Tone {
            top,
            bottom,
            ink,
            quiet,
            edges,
            shade,
        } = self.tone;
        let size = self.texture.size();
        vec![
            Uniform::new("cells", [size.w as f32, size.h as f32]),
            Uniform::new("device", d),
            Uniform::new("tile", [(gap / 2.0).floor() / d, (d - gap) / d, radius / d]),
            Uniform::new("near", [0.1, 0.32, near, shade[3]]),
            Uniform::new("far", [0.15, 0.6, far, shade[3] * 0.5]),
            Uniform::new("top", top),
            Uniform::new("bottom", bottom),
            Uniform::new("gradient", self.gradient),
            Uniform::new("ink", [ink; 3]),
            Uniform::new("quiet", [quiet; 3]),
            Uniform::new("shade", [shade[0], shade[1], shade[2]]),
            Uniform::new("bevel", [bevel / d, edges[0], edges[1], edges[2]]),
            Uniform::new("night", 0.0f32),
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
        Rectangle::from_size(self.texture.size().to_f64())
    }
    fn geometry(&self, _: Scale<f64>) -> Rectangle<i32, Physical> {
        Rectangle::new(self.at, self.size())
    }
    fn damage_since(&self, _: Scale<f64>, commit: Option<CommitCounter>) -> DamageSet<i32, Physical> {
        if commit == Some(self.commit) {
            DamageSet::default()
        } else {
            DamageSet::from_slice(&[Rectangle::from_size(self.size())])
        }
    }
    fn opaque_regions(&self, _: Scale<f64>) -> OpaqueRegions<i32, Physical> {
        if self.opaque {
            OpaqueRegions::from_slice(&[Rectangle::from_size(self.size())])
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
        frame.render_texture_from_to(
            &self.texture,
            src,
            dst,
            damage,
            opaque,
            Transform::Normal,
            1.0,
            Some(&self.program),
            &self.uniforms(),
        )
    }
}
