// SPDX-License-Identifier: GPL-2.0-or-later
// Generates the snowflake and snowball images in code, so no image files are needed.
import Cogl from 'gi://Cogl';
import GLib from 'gi://GLib';
import St from 'gi://St';

function toContent(size, pixelFn) {
    const data = new Uint8Array(size * size * 4);
    for (let y = 0, i = 0; y < size; y++) {
        for (let x = 0; x < size; x++, i += 4) {
            const [r, g, b, a] = pixelFn(x + 0.5, y + 0.5);
            data[i] = r * a;
            data[i + 1] = g * a;
            data[i + 2] = b * a;
            data[i + 3] = 255 * a;
        }
    }
    const content = St.ImageContent.new_with_preferred_size(size, size);
    content.set_bytes(global.stage.context.get_backend().get_cogl_context(),
        new GLib.Bytes(data), Cogl.PixelFormat.RGBA_8888_PRE, size, size, size * 4);
    return content;
}

const clamp01 = v => Math.max(0, Math.min(1, v));

function hash(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
}

function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const sx = (x - xi) ** 2 * (3 - 2 * (x - xi));
    const sy = (y - yi) ** 2 * (3 - 2 * (y - yi));
    const top = hash(xi, yi) * (1 - sx) + hash(xi + 1, yi) * sx;
    const bottom = hash(xi, yi + 1) * (1 - sx) + hash(xi + 1, yi + 1) * sx;
    return top * (1 - sy) + bottom * sy;
}

export function createTextures() {
    const flake = toContent(32, (x, y) => {
        const d = Math.hypot(x - 16, y - 16) / 16;
        return [255, 255, 255, clamp01((1 - d) * 1.8) ** 1.5];
    });

    const S = 384, C = S / 2;
    const k = 224 / S;      // keeps the grain the same size relative to the ball

    // Lighting: stays fixed while the ball rolls.
    const ball = toContent(S, (x, y) => {
        const nx = (x - C) / (C - 2), ny = (y - C) / (C - 2);
        const d = Math.hypot(nx, ny);
        const angle = Math.atan2(ny, nx);
        const edge = 0.985 + 0.003 * Math.sin(angle * 3) + 0.002 * Math.sin(angle * 7 + 1);
        const alpha = clamp01((edge - d) * C * 0.7);
        if (alpha === 0)
            return [0, 0, 0, 0];
        const nz = Math.sqrt(Math.max(0, 1 - d * d));
        // Soft light from the upper left, a dusky underside and a faint sheen
        // from the snow below, in the same tones as the snow on the ground.
        const l = clamp01(0.4 + 0.66 * (-0.4 * nx - 0.66 * ny + 0.62 * nz));
        const light = l * l * (3 - 2 * l);
        const bounce = clamp01(ny - 0.35) * clamp01(d - 0.6) * 0.5;
        return [
            84 + 118 * light + 40 * bounce,
            106 + 112 * light + 44 * bounce,
            138 + 94 * light + 46 * bounce,
            alpha,
        ];
    });

    // Barely visible broad dents: this layer rotates, so rolling can be seen.
    const lumps = toContent(S, (x, y) => {
        const d = Math.hypot(x - C, y - C) / C;
        const n = noise(x * k / 46 + 3, y * k / 46) * 0.8 + noise(x * k / 23 + 40, y * k / 23) * 0.2;
        const fade = clamp01((0.9 - d) * 3);
        return n > 0.5
            ? [226, 237, 248, clamp01((n - 0.5) * 0.5) * fade]
            : [76, 100, 138, clamp01((0.5 - n) * 0.28) * fade];
    });

    // Glowing lights: a white-hot centre in a coloured halo. 0 is red (also
    // Rudolph's nose), 1 is gold (also the star and Santa's glitter).
    const lights = [[255, 40, 35], [255, 195, 60], [60, 225, 95], [80, 150, 255], [255, 95, 200], [225, 236, 255]]
        .map(colour => toContent(64, (x, y) => {
            const d = Math.hypot(x - 32, y - 32) / 32;
            const core = clamp01((0.24 - d) * 9);
            const white = clamp01((0.2 - d) * 5) * 0.8;
            const halo = clamp01(1 - d) ** 2.4 * 0.7;
            return [...colour.map(c => c + (255 - c) * white), Math.max(core, halo)];
        }));

    // Soft light that the trees throw on the snow around them.
    const pool = toContent(64, (x, y) =>
        [255, 190, 105, clamp01(1 - Math.hypot(x - 32, y - 32) / 32) ** 1.7 * 0.62]);

    return {flake, ball, lumps, lights, pool};
}
