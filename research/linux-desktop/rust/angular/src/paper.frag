precision highp float;

// Paper: a gradient in Oklab or in sRGB, or the dither behind a dialog.
uniform vec2 size;
uniform float alpha;
varying vec2 v_coords;

uniform vec3 start;
uniform vec3 stop;
uniform vec4 where;  // left and top of this piece from where the gradient starts, its height, and 1 for Oklab
uniform float unit;  // side of the dither's squares, or 0 for paper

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
    vec2 at = v_coords * size + where.xy;
    if (unit > 0.0) {
        vec2 odd = mod(floor(at / unit), 2.0);
        gl_FragColor = odd.x == odd.y ? vec4(0.0) : vec4(vec3(10.0, 0.0, 30.0) / 255.0, 1.0) * 0.42;
        return;
    }
    vec3 c = mix(start, stop, clamp(at.y / where.z, 0.0, 1.0));
    gl_FragColor = vec4(where.w > 0.0 ? srgb(c) : c, 1.0);
}
