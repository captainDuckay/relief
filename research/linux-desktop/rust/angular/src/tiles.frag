#version 100

//_DEFINES_

#if defined(EXTERNAL)
#extension GL_OES_EGL_image_external : require
#endif

// Draws one canvas of the Angular library from its bitmap, as a layer that is multiplied with what is
// behind it. A texel is a pixel of the bitmap: one step lit, two steps quiet. See desk/src/tiles.frag.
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

uniform vec2 cells;    // size of the bitmap with its margin, in tiles
uniform float device;  // screen pixels per tile
uniform vec3 tile;     // where a tile starts in its cell, its side and its corner radius, in tiles
uniform vec4 near;     // contact shadow: offset, sigma and strength, in tiles
uniform vec4 far;      // cast shadow, the same
uniform vec3 shade;
uniform vec4 tones;    // ink, quiet ink, and 1 when ink lights the plane instead of darkening it, sink in tiles
uniform vec4 edges;    // the light and dark edge of a large tile, for ink and for quiet ink
uniform float bevel;   // height of those edges, in tiles

float texel(vec2 cell) {
    if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= cells.x || cell.y >= cells.y) return 0.0;
    return floor(texture2D(tex, (cell + 0.5) / cells).r * 255.0 + 0.5);
}

// The share of a normal distribution below x.
vec2 below(vec2 x) {
    vec2 a = abs(x) * 0.70710678;
    vec2 d = 1.0 + a * (0.278393 + a * (0.230389 + a * (0.000972 + a * 0.078108)));
    d *= d;
    return 0.5 + 0.5 * sign(x) * (1.0 - 1.0 / (d * d));
}

void main() {
    vec2 at = v_coords * cells;

    vec2 up = at - vec2(0.0, tones.w);
    vec2 cell = floor(up);
    float kind = texel(cell);
    float lit = 0.0;
    if (kind > 0.0) {
        vec2 q = abs(up - cell - tile.x - 0.5 * tile.y) - 0.5 * tile.y + tile.z;
        float edge = length(max(q, 0.0)) - tile.z;
        lit = tile.z > 0.0 ? clamp(0.5 - edge * device, 0.0, 1.0) : step(edge, 0.0);
    }
    float down = up.y - cell.y - tile.x;

    // Each shadow is the tiles blurred by a Gaussian: a sum over the tiles near enough to matter.
    float dark = 0.0;
    if (lit < 1.0 && near.w > 0.0) {
        cell = floor(at);
        float contact = 0.0;
        float thrown = 0.0;
        // As in the library: with gaps, a contact shadow falls on its own cell and the three below and right.
        bool tight = near.z <= 0.46 && tile.y < 1.0;
        for (int j = -3; j <= 2; j++) {
            float y = cell.y + float(j) + tile.x;
            vec2 wy = below(vec2(at.y - near.y - y, at.y - far.y - y) / vec2(near.z, far.z))
                    - below(vec2(at.y - near.y - y - tile.y, at.y - far.y - y - tile.y) / vec2(near.z, far.z));
            for (int i = -3; i <= 2; i++) {
                if (texel(cell + vec2(float(i), float(j))) == 0.0) continue;
                float x = cell.x + float(i) + tile.x;
                vec2 wx = below(vec2(at.x - near.x - x, at.x - far.x - x) / vec2(near.z, far.z))
                        - below(vec2(at.x - near.x - x - tile.y, at.x - far.x - x - tile.y) / vec2(near.z, far.z));
                if (!tight || (i >= -1 && i <= 0 && j >= -1 && j <= 0)) contact += wx.x * wy.x;
                thrown += wx.y * wy.y;
            }
        }
        if (texel(cell) > 0.0) thrown = 0.0;
        dark = 1.0 - (1.0 - min(contact, 1.0) * near.w) * (1.0 - min(thrown, 1.0) * far.w);
        dark *= 1.0 - lit;
    }

    float ink = kind > 1.0 ? tones.y : tones.x;
    if (bevel > 0.0 && down < bevel) ink = kind > 1.0 ? edges.z : edges.x;
    if (bevel > 0.0 && down > tile.y - bevel) ink = kind > 1.0 ? edges.w : edges.y;

    if (tones.z > 0.0) {
        // Ink that lights: an ordinary layer, since its shadows are black.
        float glow = ink * lit;
        gl_FragColor = vec4(vec3(glow), 1.0 - (1.0 - glow) * (1.0 - dark));
    } else {
        gl_FragColor = vec4(mix(1.0 - dark * (1.0 - shade), vec3(ink), lit), 1.0);
    }
}
