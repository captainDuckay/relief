#version 100

//_DEFINES_

#if defined(EXTERNAL)
#extension GL_OES_EGL_image_external : require
#endif

// Draws one plane of Relief from its bitmap: a texel is a pixel of the bitmap, red for ink
// (one step lit, two steps quiet) and green for paper. Tiles, shadows and colour all come from here.
precision highp float;
#if defined(EXTERNAL)
uniform samplerExternalOES tex;
#else
uniform sampler2D tex;
#endif
uniform float alpha;
#if defined(DEBUG_FLAGS)
uniform float tint;
#endif
varying vec2 v_coords;

uniform vec2 cells;    // size of the bitmap, in tiles
uniform float device;  // screen pixels per tile
uniform vec3 tile;     // where a tile starts in its cell, its side and its corner radius, in tiles
uniform vec4 near;     // contact shadow: offset, sigma and strength, in tiles
uniform vec4 far;      // cast shadow, the same
uniform vec3 top;      // the paper's gradient, in Oklab
uniform vec3 bottom;
uniform vec2 gradient; // where the paper starts above this plane, and its height, in screen pixels
uniform vec3 ink;
uniform vec3 quiet;
uniform vec3 shade;
uniform vec4 bevel;    // a large tile's edges: height in tiles, light tone, dark tone, quiet ink's share
uniform float night;   // 1 when ink lights the plane instead of darkening it

vec2 texel(vec2 cell) {
    if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= cells.x || cell.y >= cells.y) return vec2(0.0);
    return floor(texture2D(tex, (cell + 0.5) / cells).rg * 255.0 + 0.5);
}

// The share of a normal distribution below x.
vec2 below(vec2 x) {
    vec2 a = abs(x) * 0.70710678;
    vec2 d = 1.0 + a * (0.278393 + a * (0.230389 + a * (0.000972 + a * 0.078108)));
    d *= d;
    return 0.5 + 0.5 * sign(x) * (1.0 - 1.0 / (d * d));
}

vec3 srgb(vec3 lab) {
    vec3 lms = vec3(lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z,
                    lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z,
                    lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z);
    lms = lms * lms * lms;
    vec3 c = clamp(vec3(4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
                        -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
                        -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z), 0.0, 1.0);
    return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
    vec2 at = v_coords * cells;
    vec2 cell = floor(at);
    vec2 here = texel(cell);

    float lit = 0.0;
    if (here.r > 0.0) {
        vec2 q = abs(at - cell - tile.x - 0.5 * tile.y) - 0.5 * tile.y + tile.z;
        float edge = length(max(q, 0.0)) - tile.z;
        lit = tile.z > 0.0 ? clamp(0.5 - edge * device, 0.0, 1.0) : step(edge, 0.0);
    }

    // Each shadow is the tiles blurred by a Gaussian: a sum over the tiles near enough to matter.
    float contact = 0.0;
    float thrown = 0.0;
    if (lit < 1.0) {
        for (int j = -3; j <= 2; j++) {
            float y = cell.y + float(j) + tile.x;
            vec2 wy = below(vec2(at.y - near.y - y, at.y - far.y - y) / vec2(near.z, far.z))
                    - below(vec2(at.y - near.y - y - tile.y, at.y - far.y - y - tile.y) / vec2(near.z, far.z));
            for (int i = -3; i <= 2; i++) {
                if (texel(cell + vec2(float(i), float(j))).r == 0.0) continue;
                float x = cell.x + float(i) + tile.x;
                vec2 wx = below(vec2(at.x - near.x - x, at.x - far.x - x) / vec2(near.z, far.z))
                        - below(vec2(at.x - near.x - x - tile.y, at.x - far.x - x - tile.y) / vec2(near.z, far.z));
                contact += wx.x * wy.x;
                thrown += wx.y * wy.y;
            }
        }
        if (here.r > 0.0) thrown = 0.0;
        contact = 1.0 - (1.0 - min(contact, 1.0) * near.w) * (1.0 - min(thrown, 1.0) * far.w);
        contact *= 1.0 - lit;
    }

    vec4 color;
    if (here.g > 0.0) {
        vec3 paper = srgb(mix(top, bottom, clamp((at.y * device + gradient.x) / gradient.y, 0.0, 1.0)));
        paper *= 1.0 - contact * (1.0 - shade);
        vec3 pigment = here.r > 1.0 ? quiet : ink;
        float down = at.y - cell.y - tile.x;
        if (bevel.x > 0.0 && (down < bevel.x || down > tile.y - bevel.x)) {
            float edge = down < bevel.x ? bevel.y : bevel.z;
            pigment = vec3(here.r > 1.0 ? mix(night > 0.0 ? 0.0 : 1.0, edge, bevel.w) : edge);
        }
        vec3 inked = night > 0.0 ? 1.0 - (1.0 - paper) * (1.0 - pigment) : paper * pigment;
        color = vec4(mix(paper, inked, lit), 1.0);
    } else {
        color = vec4(shade * 0.4 * contact, contact);
    }
    color *= alpha;
#if defined(DEBUG_FLAGS)
    if (tint == 1.0) color = vec4(0.0, 0.2, 0.0, 0.2) + color * 0.8;
#endif
    gl_FragColor = color;
}
