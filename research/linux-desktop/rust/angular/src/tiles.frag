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
uniform vec4 shadow;   // offset, sigma and strength, in tiles
uniform vec3 shade;
uniform vec4 tones;    // ink, quiet ink, and 1 when ink lights the plane instead of darkening it, sink in tiles
uniform vec4 edges;    // the light and dark edge of a large tile, for ink and for quiet ink
uniform float bevel;   // height of those edges, in tiles

float texel(vec2 cell) {
    if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= cells.x || cell.y >= cells.y) return 0.0;
    return floor(texture2D(tex, (cell + 0.5) / cells).r * 255.0 + 0.5);
}

// How much of a tile's shadow falls on the sample `n` tiles away. The library cuts it off at `reach`.
float reach;
float weight(float n) {
    return abs(n) > reach ? 0.0 : exp(-0.5 * n * n / (shadow.z * shadow.z));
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

    // The library blurs the layer with one sample per tile, and scales that up. The tiles are cut out of it.
    float dark = 0.0;
    if (lit < 1.0 && shadow.w > 0.0) {
        reach = clamp(ceil(3.0 * shadow.z), 1.0, 2.0);
        float whole = weight(0.0) + 2.0 * (weight(1.0) + weight(2.0));
        vec2 to = at - shadow.xy - 0.5;
        vec2 first = floor(to);
        to -= first;
        for (int j = -2; j <= 3; j++) {
            float wy = mix(weight(float(j)), weight(float(j) - 1.0), to.y);
            if (wy == 0.0) continue;
            for (int i = -2; i <= 3; i++) {
                float wx = mix(weight(float(i)), weight(float(i) - 1.0), to.x);
                if (wx > 0.0 && texel(first + vec2(float(i), float(j))) > 0.0) dark += wx * wy;
            }
        }
        dark = min(dark / (whole * whole), 1.0) * shadow.w * (1.0 - lit);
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
