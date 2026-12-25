// SPDX-License-Identifier: GPL-2.0-or-later
// Everything that can come out of a present, and how it is drawn.
import Cairo from 'cairo';

const TAU = 2 * Math.PI;

export function ellipse(cr, x, y, rx, ry, angle = 0) {
    cr.save();
    cr.translate(x, y);
    cr.rotate(angle);
    cr.scale(rx, ry);
    cr.newSubPath();
    cr.arc(0, 0, 1, 0, TAU);
    cr.restore();
}

export function line(cr, width, ...points) {
    cr.setLineWidth(width);
    cr.moveTo(...points[0]);
    for (const p of points.slice(1))
        cr.lineTo(...p);
    cr.stroke();
}

const ink = (cr, hex, a = 1) => cr.setSourceRGBA(...[1, 3, 5].map(i =>
    parseInt(hex.slice(i, i + 2), 16) / 255), a);

function dot(cr, hex, x, y, rx, ry = rx, angle = 0) {
    ink(cr, hex);
    ellipse(cr, x, y, rx, ry, angle);
    cr.fill();
}

function shape(cr, hex, ...points) {
    ink(cr, hex);
    points.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.closePath();
    cr.fill();
}

// A soft round glow
function glow(cr, hex, x, y, radius, strength) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const g = new Cairo.RadialGradient(x, y, 0, x, y, radius);
    g.addColorStopRGBA(0, ...c, strength);
    g.addColorStopRGBA(0.4, ...c, strength * 0.35);
    g.addColorStopRGBA(1, ...c, 0);
    cr.setSource(g);
    cr.rectangle(x - radius, y - radius, 2 * radius, 2 * radius);
    cr.fill();
}

function star(cr, hex, x, y, radius, points = 5, inner = 0.42, angle = 0) {
    ink(cr, hex);
    for (let i = 0; i < points * 2; i++) {
        const q = radius * (i % 2 ? inner : 1), a = angle - Math.PI / 2 + i * Math.PI / points;
        cr.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
    }
    cr.closePath();
    cr.fill();
}

// The colours of the northern lights, drifting along with the time.
function auroraPaint(x0, y0, x1, y1, t) {
    const g = new Cairo.LinearGradient(x0, y0, x1, y1);
    for (let i = 0; i <= 6; i++) {
        const a = i * 0.9 + t * 1.3;
        g.addColorStopRGBA(i / 6, 0.42 + 0.32 * Math.sin(a), 0.55 + 0.35 * Math.sin(a + 2.3),
            0.72 + 0.2 * Math.sin(a + 4), 1);
    }
    return g;
}

// ---- Presents and Santa's hat ----

// Plain wrapping paper; the rarer presents have their own, see WRAPPING.
export const PRESENT_COLOURS =
    [[0.78, 0.2, 0.24], [0.2, 0.52, 0.32], [0.66, 0.5, 0.34], [0.24, 0.46, 0.48]];

export function drawPresent(cr, px, py, s, angle, [r, g, b], ribbon = [1, 0.86, 0.4]) {
    cr.save();
    cr.translate(px, py);
    cr.rotate(angle);
    cr.setSourceRGB(r, g, b);
    cr.rectangle(-s / 2, -s / 2, s, s);
    cr.fill();
    cr.setSourceRGB(...ribbon);
    cr.rectangle(-s * 0.09, -s / 2, s * 0.18, s);
    cr.rectangle(-s / 2, -s * 0.09, s, s * 0.18);
    cr.fill();
    cr.restore();
}

export function drawSantaHat(cr) {
    cr.setSourceRGB(0.8, 0.1, 0.13);
    cr.moveTo(0.05, -1.14);
    cr.curveTo(0.1, -1.55, 0.0, -1.62, -0.32, -1.42);
    cr.curveTo(-0.05, -1.75, 0.45, -1.7, 0.53, -1.16);
    cr.closePath();
    cr.fill();
    cr.setSourceRGB(1, 1, 1);
    line(cr, 0.12, [0.07, -1.14], [0.53, -1.17]);
    ellipse(cr, -0.34, -1.39, 0.09, 0.09);
    cr.fill();
}

// ---- Hats: in head radii, (0, 0) is where the brim meets the head ----

const HATS = {
    beanie(cr) {
        ink(cr, '#2f5f8f');
        cr.moveTo(-0.72, 0.05);
        cr.curveTo(-0.75, -1.25, 0.75, -1.25, 0.72, 0.05);
        cr.closePath();
        cr.fill();
        for (let i = -3; i <= 3; i++)
            shape(cr, '#e6ecef', [i * 0.2 - 0.09, -0.42], [i * 0.2, -0.56], [i * 0.2 + 0.09, -0.42], [i * 0.2, -0.28]);
        ink(cr, '#e6ecef');
        cr.setLineCap(1);
        line(cr, 0.27, [-0.66, 0.02], [0.66, 0.02]);
        ink(cr, '#b9c7d0');
        for (let i = -6; i <= 6; i++)
            line(cr, 0.025, [i * 0.11, -0.08], [i * 0.11, 0.12]);
        dot(cr, '#e6ecef', 0, -1.02, 0.22);
    },
    cowboy(cr) {
        ink(cr, '#7a4f2b');
        cr.moveTo(-0.62, 0);
        cr.curveTo(-0.62, -0.7, -0.5, -1.05, -0.24, -0.95);
        cr.curveTo(-0.1, -0.86, 0.1, -0.86, 0.24, -0.95);
        cr.curveTo(0.5, -1.05, 0.62, -0.7, 0.62, 0);
        cr.closePath();
        cr.fill();
        ink(cr, '#c9a24a');
        line(cr, 0.13, [-0.61, -0.14], [0.61, -0.14]);
        ink(cr, '#8d5d34');
        cr.moveTo(-1.32, -0.3);
        cr.curveTo(-0.9, 0.12, -0.4, -0.05, 0, -0.05);
        cr.curveTo(0.4, -0.05, 0.9, 0.12, 1.32, -0.3);
        cr.curveTo(1.05, 0.28, 0.5, 0.24, 0, 0.24);
        cr.curveTo(-0.5, 0.24, -1.05, 0.28, -1.32, -0.3);
        cr.fill();
    },
    crown(cr) {
        shape(cr, '#e8b93c', [-0.68, 0.14], [-0.8, -0.72], [-0.42, -0.3], [0, -0.95],
            [0.42, -0.3], [0.8, -0.72], [0.68, 0.14]);
        ink(cr, '#b98420');
        line(cr, 0.12, [-0.68, 0.08], [0.68, 0.08]);
        dot(cr, '#d23a48', 0, -0.2, 0.12);
        dot(cr, '#3f7fd0', -0.42, -0.1, 0.085);
        dot(cr, '#3fa866', 0.42, -0.1, 0.085);
        for (const [x, y] of [[-0.8, -0.74], [0, -0.98], [0.8, -0.74]])
            dot(cr, '#fbe39a', x, y, 0.085);
    },
    viking(cr) {
        for (const s of [-1, 1]) {
            ink(cr, '#e6d9bd');
            cr.moveTo(s * 0.62, -0.32);
            cr.curveTo(s * 1.15, -0.28, s * 1.3, -0.75, s * 1.14, -1.22);
            cr.curveTo(s * 1.02, -0.8, s * 0.86, -0.62, s * 0.56, -0.62);
            cr.closePath();
            cr.fill();
        }
        ink(cr, '#8c98a3');
        cr.moveTo(-0.78, 0.1);
        cr.curveTo(-0.8, -1.2, 0.8, -1.2, 0.78, 0.1);
        cr.closePath();
        cr.fill();
        ink(cr, '#b8893c');
        line(cr, 0.17, [-0.8, 0.04], [0.8, 0.04]);
        line(cr, 0.13, [0, 0.3], [0, -0.86]);
        for (const x of [-0.6, -0.3, 0.3, 0.6])
            dot(cr, '#f0d490', x, 0.04, 0.045);
    },
    earmuffs(cr) {
        ink(cr, '#4a3b5c');
        cr.setLineWidth(0.13);
        cr.newSubPath();
        cr.arc(0, 0.66, 1.0, Math.PI * 1.06, Math.PI * 1.94);
        cr.stroke();
        for (const s of [-1, 1]) {
            dot(cr, '#d9679b', s * 0.97, 0.47, 0.25, 0.31);
            dot(cr, '#ee9cc0', s * 0.93, 0.39, 0.13, 0.16);
        }
    },
    elf(cr) {
        for (const s of [-1, 1])        // pointed ears
            shape(cr, '#e8b99a', [s * 0.72, 0.02], [s * 1.2, -0.22], [s * 0.78, 0.36]);
        ink(cr, '#2f8a52');
        cr.moveTo(-0.72, 0.05);
        cr.curveTo(-0.6, -0.8, -0.1, -1.1, 0.72, -1.32);
        cr.curveTo(0.55, -0.9, 0.7, -0.5, 0.72, 0.05);
        cr.closePath();
        cr.fill();
        for (let i = -3; i <= 3; i++)
            shape(cr, '#c7303a', [i * 0.22 - 0.12, -0.1], [i * 0.22, 0.24], [i * 0.22 + 0.12, -0.1]);
        ink(cr, '#c7303a');
        cr.setLineCap(1);
        line(cr, 0.17, [-0.7, -0.08], [0.7, -0.08]);
        dot(cr, '#e8b93c', 0.76, -1.28, 0.13);
        dot(cr, '#8a6414', 0.78, -1.21, 0.04);
    },
    // The crown of candles worn on St Lucia's day
    lucia(cr, t) {
        ink(cr, '#2c6b41');
        cr.setLineCap(1);
        line(cr, 0.24, [-0.7, 0.02], [0.7, 0.02]);
        for (let i = -4; i <= 4; i++) {
            dot(cr, i % 2 ? '#3f8a58' : '#24573a', i * 0.17, i % 2 ? -0.1 : 0.12, 0.13, 0.07, i * 0.5);
            if (i % 2)
                dot(cr, '#c7303a', i * 0.17, 0.04, 0.05);
        }
        [-0.56, -0.28, 0, 0.28, 0.56].forEach((x, i) => {
            const flick = Math.sin(t * 9 + i * 2.1) * 0.03, top = -0.62 - 0.1 * (2 - Math.abs(i - 2));
            ink(cr, '#f2ead6');
            line(cr, 0.11, [x, -0.12], [x, top]);
            glow(cr, '#ffb648', x, top - 0.16, 0.42, 0.75 + flick * 5);
            dot(cr, '#ffb02e', x + flick, top - 0.16, 0.062, 0.14 + flick);
            dot(cr, '#fff2b8', x + flick * 0.5, top - 0.12, 0.034, 0.075);
        });
    },
    // A brick chimney; the scene adds the smoke
    chimney(cr) {
        ink(cr, '#8c4335');
        cr.rectangle(-0.5, -1.12, 1, 1.12);
        cr.fill();
        ink(cr, '#b97a66');
        for (let row = 0; row < 6; row++) {
            line(cr, 0.03, [-0.5, -row * 0.19], [0.5, -row * 0.19]);
            for (let x = row % 2 ? -0.33 : -0.16; x < 0.5; x += 0.34)
                line(cr, 0.03, [x, -row * 0.19], [x, -(row + 1) * 0.19]);
        }
        ink(cr, '#5d2c24');
        cr.rectangle(-0.6, -1.26, 1.2, 0.18);
        cr.fill();
        ink(cr, '#cfdce6');
        cr.setLineCap(1);
        line(cr, 0.12, [-0.54, -1.29], [-0.1, -1.3]);
        line(cr, 0.14, [-0.76, 0.05], [0.76, 0.05]);
    },
    // The scene adds the glitter
    wizard(cr) {
        ink(cr, '#2a2560');
        cr.moveTo(-0.66, 0);
        cr.curveTo(-0.4, -0.6, -0.25, -1.1, 0.2, -1.62);
        cr.curveTo(0.12, -1.2, 0.5, -0.6, 0.66, 0);
        cr.closePath();
        cr.fill();
        ink(cr, '#393282');
        ellipse(cr, 0, 0.03, 1.12, 0.2);
        cr.fill();
        ink(cr, '#d9a93a');
        line(cr, 0.12, [-0.63, -0.1], [0.63, -0.1]);
        star(cr, '#ffd866', -0.18, -0.46, 0.15);
        star(cr, '#ffd866', 0.24, -0.72, 0.11, 5, 0.42, 0.3);
        star(cr, '#fff1b8', 0.02, -1.06, 0.09, 5, 0.42, 0.6);
        star(cr, '#fff1b8', 0.42, -0.32, 0.08);
    },
};

// ---- Scarves: in head radii around the head's centre ----

const SCARVES = {
    red: {base: '#c7212b', fringe: '#f2d4bf'},
    green: {base: '#2f8a52', fringe: '#e9efe6', stripes: ['#e9efe6']},
    rainbow: {base: '#d8434b', fringe: '#f4d35e', stripes: ['#f0b13c', '#3f9c63', '#3d74c4']},
    nordic: {base: '#24466e', fringe: '#dfe7ec', stripes: ['#dfe7ec', '#b5323c']},
    candy: {base: '#d5303d', fringe: '#f6efe9', stripes: ['#f6efe9']},
    lights: {base: '#1f4a35', fringe: '#e8b93c', lights: true},
};

export function drawScarf(cr, name, t = 0) {
    const {base, fringe, stripes = [], lights = false} = SCARVES[name] ?? SCARVES.red;
    const neck = () => {
        cr.moveTo(-0.66, 0.68);
        cr.curveTo(-0.3, 0.98, 0.3, 0.98, 0.66, 0.68);
    };
    const tail = () => {
        cr.moveTo(0.42, 0.88);
        cr.lineTo(0.56, 1.45);
    };
    for (const [path, width] of [[neck, 0.27], [tail, 0.25]]) {
        ink(cr, base);
        cr.setLineCap(1);
        cr.setLineWidth(width);
        path();
        cr.stroke();
        cr.setLineCap(0);
        const step = 0.11, all = step * (stripes.length + 1);
        stripes.forEach((colour, i) => {
            ink(cr, colour);
            cr.setDash([step, all - step], -step * (i + 1));
            path();
            cr.stroke();
        });
        cr.setDash([], 0);
    }
    ink(cr, fringe);
    line(cr, 0.05, [0.4, 1.24], [0.63, 1.18]);
    if (!lights)
        return;
    const spots = [[-0.55, 0.78], [-0.3, 0.88], [-0.02, 0.92], [0.27, 0.89], [0.53, 0.79], [0.46, 1.07], [0.53, 1.3]];
    spots.forEach(([x, y], i) => {
        const hex = ['#ff5a4d', '#ffd24a', '#5fe07f', '#6ab0ff'][i % 4];
        const on = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3 + i * 1.7));
        glow(cr, hex, x, y, 0.24, on);
        ink(cr, hex, 0.45 + 0.55 * on);
        ellipse(cr, x, y, 0.055, 0.055);
        cr.fill();
    });
}

// ---- Jackets: patterns in ball radii around the ball's centre ----

const JACKETS = {
    // A Norwegian jumper
    jumper(cr) {
        ink(cr, '#1f3a5c');
        cr.paint();
        ink(cr, '#e6ebee');
        cr.rectangle(-2, -0.38, 4, 0.52);
        cr.fill();
        ink(cr, '#a92c36');
        for (let i = -6; i <= 6; i++) {
            const x = i * 0.24;
            cr.moveTo(x, -0.33);
            cr.lineTo(x + 0.11, -0.12);
            cr.lineTo(x, 0.09);
            cr.lineTo(x - 0.11, -0.12);
            cr.closePath();
            cr.fill();
        }
        for (let i = -8; i <= 8; i++) {
            dot(cr, '#e6ebee', i * 0.17, 0.32, 0.035);
            dot(cr, '#e6ebee', i * 0.17 + 0.085, 0.47, 0.035);
        }
        ink(cr, '#a92c36');
        line(cr, 0.05, [-2, -0.44], [2, -0.44]);
        line(cr, 0.05, [-2, 0.2], [2, 0.2]);
    },
    // A puffy winter jacket
    puffer(cr) {
        ink(cr, '#d9772b');
        cr.paint();
        for (let y = -0.85; y < 1; y += 0.31) {
            ink(cr, '#a9541a');
            cr.setLineWidth(0.045);
            cr.moveTo(-1.6, y - 0.12);
            cr.curveTo(-0.6, y + 0.1, 0.6, y + 0.1, 1.6, y - 0.12);
            cr.stroke();
            ink(cr, '#f0a059', 0.55);
            cr.moveTo(-1.6, y - 0.03);
            cr.curveTo(-0.6, y + 0.19, 0.6, y + 0.19, 1.6, y - 0.03);
            cr.stroke();
        }
        ink(cr, '#3a3f48');
        line(cr, 0.07, [0, -1], [0, 1]);
        ink(cr, '#d5dade');
        line(cr, 0.05, [0, -0.42], [0, -0.3]);
    },
    // A dinner jacket
    suit(cr) {
        ink(cr, '#1d1f29');
        cr.paint();
        shape(cr, '#e9edf0', [-0.42, -1], [0.42, -1], [0, 0.32]);
        shape(cr, '#343847', [-0.42, -1], [-0.62, -0.62], [0, 0.4], [-0.02, 0.18]);
        shape(cr, '#343847', [0.42, -1], [0.62, -0.62], [0, 0.4], [0.02, 0.18]);
        shape(cr, '#b3202c', [0, -0.43], [-0.25, -0.57], [-0.25, -0.29]);
        shape(cr, '#b3202c', [0, -0.43], [0.25, -0.57], [0.25, -0.29]);
        dot(cr, '#8c1822', 0, -0.43, 0.065);
        dot(cr, '#5a6072', 0.02, 0.52, 0.05);
        dot(cr, '#5a6072', 0.02, 0.74, 0.05);
        shape(cr, '#e9edf0', [0.42, -0.24], [0.5, -0.38], [0.58, -0.24]);
    },
    // Oilskins
    raincoat(cr) {
        ink(cr, '#e0b325');
        cr.paint();
        ink(cr, '#b98d14');
        line(cr, 0.04, [0.13, -1], [0.13, 1]);
        line(cr, 0.035, [-0.62, 0.36], [-0.26, 0.36], [-0.26, 0.42]);
        line(cr, 0.035, [0.36, 0.36], [0.72, 0.36], [0.72, 0.42]);
        ink(cr, '#f2d264', 0.7);
        line(cr, 0.05, [-0.6, -0.5], [-0.7, 0.2]);
        for (const y of [-0.4, 0, 0.4]) {
            dot(cr, '#3b3f45', 0, y, 0.065);
            dot(cr, '#7b828b', -0.02, y - 0.02, 0.02);
        }
    },
    // Santa has a spare one
    santa(cr) {
        ink(cr, '#b91f2b');
        cr.paint();
        ink(cr, '#eef1f3');
        line(cr, 0.26, [0, -1], [0, 1]);
        line(cr, 0.2, [-2, 0.86], [2, 0.86]);
        ink(cr, '#1c1a1d');
        line(cr, 0.2, [-2, 0.32], [2, 0.32]);
        ink(cr, '#e8b93c');
        cr.setLineWidth(0.06);
        cr.rectangle(-0.16, 0.19, 0.32, 0.26);
        cr.stroke();
    },
    // Woven from northern lights
    aurora(cr, t) {
        cr.setSource(auroraPaint(-1, -0.8, 1, 0.8, t));
        cr.paint();
        for (let i = 0; i < 9; i++) {
            const x = -0.95 + i * 0.24, a = 0.12 + 0.12 * Math.sin(t * 1.7 + i * 1.9);
            cr.setSourceRGBA(1, 1, 1, a);
            cr.moveTo(x, -1);
            cr.curveTo(x + 0.15, -0.3, x - 0.15, 0.3, x + 0.06, 1);
            cr.setLineWidth(0.09);
            cr.stroke();
        }
        [[-0.5, -0.3], [0.35, -0.55], [0.55, 0.2], [-0.2, 0.45], [0.05, -0.1]].forEach(([x, y], i) => {
            const on = Math.max(0, Math.sin(t * 2.2 + i * 2.4));
            star(cr, '#ffffff', x, y, 0.04 + 0.08 * on, 4, 0.25);
        });
    },
};

// Arms turn around the shoulder, at (0.86, -0.15) for the right one.
const SHOULDER = [0.86, -0.15];

// How far an arm is raised right now, in radians
export function raised(arms, s, t) {
    if (arms === 'wings')
        return 0.13 * Math.sin(t * 2.4);
    if (arms !== 'waving')
        return 0;
    // Waves hello every now and then, one arm at a time
    const turn = Math.floor(t / 4.5) % 2 ? 1 : -1, into = t % 4.5;
    const lively = s === turn ? Math.min(1, into * 2, Math.max(0, (3.4 - into) * 2)) : 0;
    return lively * (0.32 + 0.3 * Math.sin(t * 9));
}

// The hand of an arm, for things that are held: in ball radii.
export function handAt(arms, s, t = 0) {
    const a = raised(arms, s, t), x = 1.72 - SHOULDER[0], y = -0.86 - SHOULDER[1];
    return [s * (SHOULDER[0] + x * Math.cos(a) + y * Math.sin(a)), SHOULDER[1] + y * Math.cos(a) - x * Math.sin(a)];
}

// Arms that only turn at the shoulder and carry small moving parts are painted
// once and then moved by the graphics card. t = null paints one without those.
// pivot: where it turns. box: [x, y, width, height] of the picture, right side.
// parts: at [x, y], painted within box, and moved by step.
export const LIMBS = {
    waving: {pivot: SHOULDER, box: [0.4, -1.5, 1.6, 1.8], parts: []},
    wings: {
        pivot: [0.75, 0], box: [0.3, -1.6, 1.7, 2.1],
        parts: [0, 1, 2].map(i => ({
            at: [1.2 + i * 0.22, -0.75 + i * 0.3], box: [-0.11, -0.11, 0.22, 0.22],
            draw: cr => star(cr, '#fff6cf', 0, 0, 0.1, 4, 0.25),
            step(actor, s, t) {
                actor.scale_x = actor.scale_y = 0.3 + 0.7 * Math.max(0, Math.sin(t * 3 + i * 2));
            },
        })),
    },
    lantern: {
        pivot: SHOULDER, box: [0.4, -1.5, 1.6, 1.8],
        parts: [{
            at: [1.66, -0.72], box: [-0.5, -0.12, 1, 1],
            draw: cr => glow(cr, '#ffb648', 0, 0.38, 0.5, 1),
            step(actor, s, t) {
                actor.opacity = 255 * (0.75 + 0.12 * Math.sin(t * 8 + s * 2));
            },
        }, {
            at: [1.66, -0.72], box: [-0.22, -0.02, 0.44, 0.6],
            draw: cr => drawLantern(cr),
            step(actor, s, t) {
                actor.rotation_angle_z = 0.05 * Math.sin(t * 1.6 + s) * 180 / Math.PI;
            },
        }],
    },
};

// One such arm, with the sleeve of the jacket.
export function drawLimb(cr, arms, s, jacket, t) {
    ARMS[arms](cr, s, null);
    if (jacket && sleeveOf(arms))
        drawSleeve(cr, c => JACKETS[jacket](c, t), sleeveOf(arms), s);
}

// Short sleeves, right side. Wings come out of the back and don't have any.
const SLEEVE = [[0.6, -0.3], [0.74, -0.42], [1.12, -0.56], [1.3, -0.3], [0.7, 0.2]];
const SLEEVES = {
    strong: [[0.6, -0.42], [0.95, -0.53], [1.24, -0.5], [1.3, 0.13], [0.7, 0.2]],
    candy: [[0.6, -0.3], [0.74, -0.42], [1.02, -0.66], [1.27, -0.46], [0.74, 0.2]],
    wings: null,
};

const sleeveOf = arms => arms === null ? null : arms in SLEEVES ? SLEEVES[arms] : SLEEVE;

function drawSleeve(cr, pattern, sleeve, s) {
    cr.save();
    sleeve.forEach(([x, y], i) => i ? cr.lineTo(s * x, y) : cr.moveTo(s * x, y));
    cr.closePath();
    cr.clip();
    pattern(cr);
    cr.setSourceRGBA(0.02, 0.04, 0.1, 0.22);
    cr.paint();
    cr.restore();
}

// The jacket on a snowball. arms: what kind it has, or null for none; the
// sleeves of LIMBS are painted together with those.
export function drawJacket(cr, name, t = 0, arms = 'twigs') {
    const pattern = c => JACKETS[name](c, t);
    const sleeve = arms in LIMBS ? null : sleeveOf(arms);
    for (const s of sleeve ? [-1, 1] : [])
        drawSleeve(cr, pattern, sleeve, s);

    cr.save();
    cr.arc(0, 0, 0.985, 0, TAU);
    cr.clip();
    pattern(cr);
    const shade = new Cairo.LinearGradient(-0.6, -0.8, 0.5, 0.9);
    shade.addColorStopRGBA(0, 1, 1, 1, 0.1);
    shade.addColorStopRGBA(0.45, 0, 0.02, 0.08, 0.05);
    shade.addColorStopRGBA(1, 0, 0.02, 0.08, 0.5);
    cr.setSource(shade);
    cr.paint();
    cr.restore();
}

// The same jacket lying around, about 2 units wide.
function drawFolded(cr, name, t) {
    const outline = [[-0.3, -0.72], [0.3, -0.72], [0.62, -0.6], [1.02, 0.1], [0.74, 0.28], [0.55, -0.05],
        [0.55, 0.78], [-0.55, 0.78], [-0.55, -0.05], [-0.74, 0.28], [-1.02, 0.1], [-0.62, -0.6]];
    cr.save();
    outline.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.closePath();
    cr.clip();
    JACKETS[name](cr, t);
    cr.restore();
}

// ---- Arms: in ball radii; s is the side, -1 or 1 ----

function twig(cr, s) {
    ink(cr, '#5c3b24');
    cr.setLineCap(1);
    line(cr, 0.085, [s * 0.86, -0.15], [s * 1.4, -0.5], [s * 1.82, -0.85]);
    line(cr, 0.055, [s * 1.5, -0.58], [s * 1.86, -0.52]);
    line(cr, 0.055, [s * 1.58, -0.65], [s * 1.55, -1.0]);
}

// Hangs from (0, 0)
function drawLantern(cr) {
    ink(cr, '#2a2a33');
    line(cr, 0.03, [0, 0], [0, 0.2]);
    ink(cr, '#ffd873');
    cr.rectangle(-0.12, 0.22, 0.24, 0.3);
    cr.fill();
    dot(cr, '#fff6d2', 0, 0.39, 0.045, 0.09);
    ink(cr, '#2a2a33');
    cr.setLineWidth(0.035);
    cr.rectangle(-0.12, 0.22, 0.24, 0.3);
    cr.stroke();
    shape(cr, '#2a2a33', [-0.17, 0.23], [0, 0.1], [0.17, 0.23]);
    line(cr, 0.05, [-0.15, 0.53], [0.15, 0.53]);
}

const ARMS = {
    twigs: twig,
    mittens(cr, s) {
        twig(cr, s);
        dot(cr, '#b3242f', s * 1.76, -0.85, 0.2, 0.25, s * 0.6);
        dot(cr, '#b3242f', s * 1.56, -0.88, 0.08, 0.14, s * -0.5);
        ink(cr, '#e8ecee');
        line(cr, 0.12, [s * 1.53, -0.72], [s * 1.7, -0.56]);
    },
    candy(cr, s) {
        const path = () => {
            cr.moveTo(s * 0.86, -0.12);
            cr.lineTo(s * 1.5, -0.86);
            cr.curveTo(s * 1.66, -1.06, s * 1.95, -0.92, s * 1.82, -0.66);
        };
        cr.setLineCap(1);
        ink(cr, '#eef1f3');
        cr.setLineWidth(0.17);
        path();
        cr.stroke();
        cr.setLineCap(0);
        ink(cr, '#cf2532');
        cr.setDash([0.12, 0.14], 0);
        path();
        cr.stroke();
        cr.setDash([], 0);
    },
    // Someone has been to the gym
    strong(cr, s) {
        cr.setLineCap(1);
        cr.setLineJoin(1);
        ink(cr, '#8398b3');
        line(cr, 0.42, [s * 0.84, -0.14], [s * 1.42, -0.1], [s * 1.56, -0.72]);
        ink(cr, '#b9c9db');
        line(cr, 0.34, [s * 0.84, -0.17], [s * 1.4, -0.14], [s * 1.53, -0.72]);
        dot(cr, '#c9d6e4', s * 1.12, -0.33, 0.27, 0.19, s * 0.08);
        dot(cr, '#8398b3', s * 1.6, -0.9, 0.23);
        dot(cr, '#c4d2e1', s * 1.58, -0.92, 0.2);
        ink(cr, '#8398b3');
        for (const d of [-0.07, 0.03])
            line(cr, 0.025, [s * 1.58 + d, -1.06], [s * 1.58 + d, -0.92]);
    },
    lantern(cr, s, t) {
        twig(cr, s);
        if (t === null)
            return;
        cr.save();
        cr.translate(s * 1.66, -0.72);
        cr.rotate(0.05 * Math.sin(t * 1.6 + s));
        glow(cr, '#ffb648', 0, 0.38, 0.5, 0.75 + 0.12 * Math.sin(t * 8 + s * 2));
        drawLantern(cr);
        cr.restore();
    },
    waving(cr, s, t) {
        cr.save();
        cr.translate(s * SHOULDER[0], SHOULDER[1]);
        cr.rotate(-s * raised('waving', s, t));
        cr.translate(-s * SHOULDER[0], -SHOULDER[1]);
        ink(cr, '#6d4a2c');
        cr.setLineCap(1);
        line(cr, 0.1, [s * 0.86, -0.15], [s * 1.62, -0.72]);
        ink(cr, '#e6ecef');
        line(cr, 0.13, [s * 1.48, -0.7], [s * 1.62, -0.55]);
        for (const [dx, dy] of [[-0.14, -0.2], [0.02, -0.27], [0.15, -0.2], [0.22, -0.06]]) {
            ink(cr, '#2f7fb8');
            line(cr, 0.09, [s * 1.66, -0.8], [s * (1.66 + dx * 0.9), -0.8 + dy * 0.9]);
        }
        dot(cr, '#2f7fb8', s * 1.66, -0.78, 0.13);
        cr.restore();
    },
    // Snow angel wings
    wings(cr, s, t) {
        cr.save();
        cr.translate(s * 0.75, 0);
        cr.rotate(-s * raised('wings', s, t));
        cr.scale(s, 1);
        glow(cr, '#cfe8ff', 0.55, -0.3, 0.62, 0.35);
        for (let i = 4; i >= 0; i--) {
            const a = -1.2 + i * 0.36, long = 1.12 - i * 0.13;
            const hex = ['#f7fbff', '#e6f0fa', '#d5e4f3', '#c3d6ea', '#b2c8e0'][i];
            dot(cr, hex, Math.cos(a) * long * 0.52, Math.sin(a) * long * 0.52, long * 0.55, 0.15, a);
        }
        for (let i = 0; i < 3 && t !== null; i++) {
            const on = Math.max(0, Math.sin(t * 3 + i * 2));
            star(cr, '#fff6cf', 0.45 + i * 0.22, -0.75 + i * 0.3, 0.03 + 0.07 * on, 4, 0.25);
        }
        cr.restore();
    },
};

export function drawArms(cr, name, t = 0) {
    for (const s of [-1, 1])
        (ARMS[name] ?? twig)(cr, s, t);
}

// ---- Tree ornaments: about 1 unit high, hanging from (0, -0.42) ----

const ORNAMENTS = {
    bauble(cr) {
        dot(cr, '#6b3fa0', 0, 0.08, 0.32);
        ink(cr, '#f0cf6a');
        cr.setLineWidth(0.05);
        cr.moveTo(-0.31, 0.02);
        cr.curveTo(-0.1, 0.12, 0.1, 0.12, 0.31, 0.02);
        cr.stroke();
        for (const x of [-0.18, 0, 0.18])
            dot(cr, '#f0cf6a', x, 0.22 - Math.abs(x) * 0.3, 0.035);
        ink(cr, '#d8b24c');
        cr.rectangle(-0.07, -0.31, 0.14, 0.09);
        cr.fill();
        ink(cr, '#ffffff', 0.6);
        ellipse(cr, -0.12, -0.05, 0.07, 0.05, -0.6);
        cr.fill();
    },
    gingerbread(cr) {
        ink(cr, '#a8672f');
        cr.setLineCap(1);
        line(cr, 0.17, [-0.25, 0.02], [0.25, 0.02]);
        line(cr, 0.18, [-0.03, 0.12], [-0.15, 0.38]);
        line(cr, 0.18, [0.03, 0.12], [0.15, 0.38]);
        dot(cr, '#a8672f', 0, 0.08, 0.15, 0.18);
        dot(cr, '#a8672f', 0, -0.2, 0.17);
        ink(cr, '#f6ede0');
        line(cr, 0.03, [-0.25, -0.05], [-0.25, 0.09]);
        line(cr, 0.03, [0.25, -0.05], [0.25, 0.09]);
        dot(cr, '#f6ede0', -0.06, -0.23, 0.025);
        dot(cr, '#f6ede0', 0.06, -0.23, 0.025);
        cr.setLineWidth(0.025);
        ink(cr, '#f6ede0');
        cr.arc(0, -0.19, 0.08, 0.4, Math.PI - 0.4);
        cr.stroke();
        dot(cr, '#cf2532', 0, 0.02, 0.028);
        dot(cr, '#2f8a52', 0, 0.13, 0.028);
    },
    // The woven Scandinavian paper heart
    heart(cr) {
        cr.save();
        cr.translate(0, 0.42);
        cr.rotate(-Math.PI / 4);
        cr.scale(0.5, 0.5);
        const lobe = (colour, draw) => {
            ink(cr, colour);
            draw();
            cr.fill();
        };
        lobe('#cf2532', () => {
            cr.rectangle(0, -0.95, 0.95, 0.95);
            cr.newSubPath();
            cr.arc(0.475, -0.95, 0.475, Math.PI, TAU);
        });
        lobe('#f3f1ec', () => {
            cr.newSubPath();
            cr.arc(0.95, -0.475, 0.475, -Math.PI / 2, Math.PI / 2);
        });
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                if ((i + j) % 2) {
                    ink(cr, '#f3f1ec');
                    cr.rectangle(i * 0.2375, -0.95 + j * 0.2375, 0.2375, 0.2375);
                    cr.fill();
                }
            }
        }
        cr.restore();
    },
    cane(cr) {
        const path = () => {
            cr.moveTo(0.1, 0.42);
            cr.lineTo(0.1, -0.12);
            cr.curveTo(0.1, -0.4, -0.27, -0.4, -0.27, -0.12);
        };
        cr.setLineCap(1);
        ink(cr, '#f3f1ec');
        cr.setLineWidth(0.14);
        path();
        cr.stroke();
        cr.setLineCap(0);
        ink(cr, '#cf2532');
        cr.setDash([0.09, 0.1], 0);
        path();
        cr.stroke();
        cr.setDash([], 0);
    },
    bell(cr) {
        dot(cr, '#9a6b1c', 0, 0.33, 0.08);
        ink(cr, '#e8b93c');
        cr.moveTo(-0.34, 0.28);
        cr.curveTo(-0.2, 0.12, -0.24, -0.27, 0, -0.28);
        cr.curveTo(0.24, -0.27, 0.2, 0.12, 0.34, 0.28);
        cr.closePath();
        cr.fill();
        ink(cr, '#f8dd8a', 0.8);
        line(cr, 0.05, [-0.12, -0.1], [-0.17, 0.14]);
        shape(cr, '#b3242f', [0, -0.28], [-0.22, -0.4], [-0.2, -0.18]);
        shape(cr, '#b3242f', [0, -0.28], [0.22, -0.4], [0.2, -0.18]);
    },
    icicle(cr) {
        for (const [x, top, long, w] of [[-0.14, -0.3, 0.44, 0.08], [0.13, -0.3, 0.52, 0.08], [0, -0.32, 0.78, 0.11]]) {
            shape(cr, '#a9d3ea', [x - w, top], [x + w, top], [x, top + long]);
            shape(cr, '#e4f5ff', [x - w * 0.7, top], [x - w * 0.1, top], [x - w * 0.1, top + long * 0.75]);
        }
        ink(cr, '#d8b24c');
        cr.setLineCap(1);
        line(cr, 0.09, [-0.2, -0.32], [0.2, -0.32]);
    },
    robin(cr) {
        shape(cr, '#6a5140', [0.2, 0.06], [0.46, -0.06], [0.42, 0.1]);
        dot(cr, '#7b6150', 0, 0.02, 0.29, 0.25);
        dot(cr, '#7b6150', -0.13, -0.18, 0.18);
        dot(cr, '#d9552b', -0.17, 0.03, 0.17, 0.2);
        dot(cr, '#d9552b', -0.2, -0.16, 0.1, 0.09);
        dot(cr, '#ece4d8', -0.04, 0.19, 0.16, 0.08);
        dot(cr, '#5a4436', 0.1, 0.0, 0.17, 0.1, 0.35);
        shape(cr, '#d8a13a', [-0.29, -0.2], [-0.42, -0.15], [-0.28, -0.12]);
        dot(cr, '#15151a', -0.17, -0.23, 0.027);
        ink(cr, '#6b4a2c');
        cr.setLineCap(1);
        line(cr, 0.06, [-0.32, 0.31], [0.32, 0.28]);
        line(cr, 0.03, [-0.05, 0.24], [-0.05, 0.3]);
        line(cr, 0.03, [0.06, 0.24], [0.06, 0.29]);
    },
    // A snow globe, snowing inside
    globe(cr, t) {
        cr.save();
        ellipse(cr, 0, -0.04, 0.35, 0.35);
        cr.clip();
        const g = new Cairo.LinearGradient(0, -0.4, 0, 0.3);
        g.addColorStopRGBA(0, 0.1, 0.16, 0.32, 1);
        g.addColorStopRGBA(1, 0.3, 0.45, 0.62, 1);
        cr.setSource(g);
        cr.paint();
        dot(cr, '#dfe9f2', 0, 0.33, 0.42, 0.2);
        for (const [y, w] of [[0.18, 0.15], [0.07, 0.12], [-0.03, 0.08]])
            shape(cr, '#2d7a4c', [-0.08 - w, y], [-0.08, y - 0.17], [-0.08 + w, y]);
        ink(cr, '#8e252e');
        cr.rectangle(0.07, 0.07, 0.16, 0.11);
        cr.fill();
        shape(cr, '#dfe9f2', [0.04, 0.08], [0.15, -0.02], [0.26, 0.08]);
        ink(cr, '#ffd873');
        cr.rectangle(0.12, 0.1, 0.05, 0.05);
        cr.fill();
        for (let i = 0; i < 16; i++) {
            const y = -0.4 + ((i * 0.137 + t * (0.1 + (i % 3) * 0.035)) % 0.66);
            dot(cr, '#ffffff', -0.3 + (i * 0.223) % 0.6 + 0.03 * Math.sin(t * 2 + i), y, 0.016);
        }
        cr.restore();
        ink(cr, '#ffffff', 0.35);
        ellipse(cr, -0.16, -0.2, 0.09, 0.05, -0.7);
        cr.fill();
        shape(cr, '#8a5a34', [-0.24, 0.26], [0.24, 0.26], [0.3, 0.42], [-0.3, 0.42]);
        ink(cr, '#d8b24c');
        line(cr, 0.03, [-0.26, 0.31], [0.26, 0.31]);
    },
    // On a tree it changes the colour of the northern lights
    aurora(cr, t) {
        glow(cr, '#ff8ad0', 0, 0, 0.5, 0.5 + 0.12 * Math.sin(t * 2));
        for (let i = 0; i < 16; i++) {
            const q = i % 2 ? 0.13 : i % 4 ? 0.27 : 0.42, a = -Math.PI / 2 + i * Math.PI / 8;
            cr.lineTo(q * Math.cos(a), q * Math.sin(a));
        }
        cr.closePath();
        cr.setSource(auroraPaint(-0.4, -0.4, 0.4, 0.4, t));
        cr.fillPreserve();
        ink(cr, '#ffffff', 0.7);
        cr.setLineWidth(0.02);
        cr.stroke();
        dot(cr, '#ffffff', 0, 0, 0.06);
    },
};

// ---- Noses: in head radii around the head's centre ----

const NOSES = {
    coal(cr) {
        shape(cr, '#1b1c22', [-0.16, 0], [-0.04, -0.12], [0.13, -0.09], [0.2, 0.06], [0.1, 0.2], [-0.1, 0.18]);
        shape(cr, '#3c3f4a', [-0.08, -0.02], [-0.02, -0.08], [0.08, -0.05], [0.02, 0.04]);
        shape(cr, '#2a2c35', [0.04, 0.07], [0.15, 0.04], [0.08, 0.15]);
    },
    gumdrop(cr) {
        ink(cr, '#3fa866');
        cr.moveTo(-0.17, 0.18);
        cr.curveTo(-0.17, -0.2, 0.17, -0.2, 0.17, 0.18);
        cr.closePath();
        cr.fill();
        for (const [x, y] of [[-0.09, 0.1], [0.02, 0.12], [0.1, 0.05], [-0.04, 0], [0.05, -0.05], [-0.1, 0.02]])
            dot(cr, '#d5f5df', x, y, 0.014);
        ink(cr, '#ffffff', 0.5);
        ellipse(cr, -0.05, -0.05, 0.035, 0.025, -0.6);
        cr.fill();
    },
    icicle(cr) {
        shape(cr, '#9ccbe6', [-0.1, -0.05], [0.82, 0.13], [-0.08, 0.2]);
        shape(cr, '#e6f6ff', [-0.08, -0.02], [0.7, 0.115], [-0.06, 0.07]);
        dot(cr, '#c4e2f2', -0.07, 0.075, 0.075, 0.13);
    },
    pinecone(cr) {
        dot(cr, '#4b3020', 0.2, 0.09, 0.32, 0.155, 0.08);
        for (let row = 0; row < 5; row++) {
            for (const k of [-1, 0, 1]) {
                const x = -0.03 + row * 0.12, y = 0.09 + k * 0.085 * (1 - Math.abs(row - 1.5) * 0.18);
                dot(cr, (row + k) % 2 ? '#8a5c38' : '#734a2c', x, y, 0.065, 0.045, 0.5 * k);
                dot(cr, '#c9d8e2', x + 0.035, y - 0.012, 0.014);
            }
        }
    },
    // Borrowed from a reindeer
    rudolph(cr, t) {
        glow(cr, '#ff3b30', 0, 0.06, 0.62, 0.65 + 0.25 * Math.sin(t * 3));
        dot(cr, '#d91f1f', 0, 0.06, 0.2);
        dot(cr, '#ff5a4d', -0.02, 0.03, 0.14);
        ink(cr, '#ffffff', 0.8);
        ellipse(cr, -0.07, -0.02, 0.05, 0.035, -0.6);
        cr.fill();
    },
    gold(cr, t) {
        glow(cr, '#ffcb57', 0.32, 0.08, 0.48, 0.4);
        ink(cr, '#e5a823');
        cr.moveTo(-0.04, -0.07);
        cr.curveTo(-0.15, 0.02, -0.14, 0.17, -0.02, 0.2);
        cr.lineTo(0.8, 0.17);
        cr.closePath();
        cr.fill();
        shape(cr, '#ffe28a', [-0.05, -0.02], [0.66, 0.145], [-0.07, 0.06]);
        for (const [x, y, p] of [[0.06, 0, 0], [0.34, 0.08, 2], [0.62, 0.15, 4]])
            star(cr, '#ffffff', x, y, 0.02 + 0.09 * Math.max(0, Math.sin(t * 2.4 + p)), 4, 0.22);
    },
};

export function drawNose(cr, name, t = 0) {
    NOSES[name](cr, t);
}

// ---- Buttons: one at (0, 0), i counts them from the top ----

const BUTTONS = {
    wood(cr) {
        dot(cr, '#6b4527', 0, 0, 0.12);
        dot(cr, '#a5713f', 0, -0.008, 0.1);
        ink(cr, '#7d532d');
        cr.setLineWidth(0.012);
        cr.newSubPath();
        cr.arc(0, 0, 0.065, 0, TAU);
        cr.stroke();
        for (const [x, y] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]])
            dot(cr, '#3d2615', x, y, 0.014);
    },
    holly(cr) {
        for (const s of [-1, 1]) {
            shape(cr, '#2c7a48', [0, 0.01], [s * 0.06, -0.07], [s * 0.1, -0.045], [s * 0.15, -0.09],
                [s * 0.21, -0.03], [s * 0.15, 0.0], [s * 0.13, 0.05], [s * 0.07, 0.03]);
        }
        for (const [x, y] of [[-0.035, 0.015], [0.035, 0.02], [0, -0.035]])
            dot(cr, '#d2303a', x, y, 0.042);
        dot(cr, '#ffffff', -0.012, -0.048, 0.01);
    },
    brass(cr) {
        dot(cr, '#8f661a', 0, 0, 0.115);
        dot(cr, '#e3b341', -0.006, -0.008, 0.1);
        dot(cr, '#c4922a', 0, 0, 0.065);
        star(cr, '#ffe08a', 0, 0, 0.055);
    },
    stars(cr, t, i) {
        star(cr, '#b9861d', 0, 0.01, 0.165, 5, 0.46, i * 0.2);
        star(cr, '#ffd35a', 0, 0, 0.145, 5, 0.46, i * 0.2);
    },
    lights(cr, t, i) {
        const hex = ['#ff5a4d', '#ffd24a', '#5fe07f'][i % 3];
        const on = 0.3 + 0.7 * Math.max(0, Math.sin(t * 3.2 - i * 1.5));
        glow(cr, hex, 0, 0, 0.31, on);
        dot(cr, '#2a2f38', 0, 0, 0.1);
        ink(cr, hex, 0.5 + 0.5 * on);
        ellipse(cr, 0, 0, 0.08, 0.08);
        cr.fill();
        ink(cr, '#ffffff', 0.7 * on);
        ellipse(cr, -0.02, -0.025, 0.028, 0.022);
        cr.fill();
    },
    // Ice crystals with the northern lights in them
    crystal(cr, t, i) {
        glow(cr, '#8fd8ff', 0, 0, 0.32, 0.5 + 0.2 * Math.sin(t * 2 + i));
        cr.save();
        cr.rotate(t * 0.25 * (i % 2 ? -1 : 1));
        cr.setSource(auroraPaint(-0.17, -0.17, 0.17, 0.17, t + i));
        cr.setLineCap(1);
        for (let k = 0; k < 6; k++) {
            cr.rotate(TAU / 6);
            line(cr, 0.034, [0, 0], [0, -0.165]);
            line(cr, 0.026, [-0.05, -0.145], [0, -0.095], [0.05, -0.145]);
        }
        cr.restore();
        dot(cr, '#ffffff', 0, 0, 0.028);
    },
};

// Three in a row down a snowball; plain coal without a name.
export function drawButtons(cr, name, t = 0) {
    [-0.3, 0.08, 0.46].forEach((y, i) => {
        if (!name) {
            dot(cr, '#1f1f26', 0, y, 0.085);
            return;
        }
        cr.save();
        cr.translate(0, y);
        BUTTONS[name](cr, t, i);
        cr.restore();
    });
}

// ---- Fish: the nose is at (0, 0), and they are about 29 units long ----

function curvyFish(cr, body, back, belly, tail, half = 5) {
    shape(cr, tail, [20, 0], [29, -6], [26.5, 0], [29, 6]);
    dot(cr, back, 11, 0, 12, half);
    dot(cr, body, 11, half * 0.24, 11.3, half * 0.74);
    dot(cr, belly, 11, half * 0.46, 9, half * 0.42);
}
const eye = (cr, x = 3, y = -1, q = 1.1) => dot(cr, '#12181c', x, y, q);

const FISHES = {
    trout(cr) {
        shape(cr, '#5f8391', [20, 0], [29, -6], [27, 0], [29, 6]);
        dot(cr, '#86a9b1', 11, 0, 12, 5);
        dot(cr, '#c3d6d6', 11, 1.8, 9, 2.4);
        eye(cr);
    },
    herring(cr) {
        curvyFish(cr, '#a9c3d2', '#39617f', '#eef5f8', '#4d7590', 3.6);
        ink(cr, '#ffffff', 0.7);
        cr.setLineWidth(0.5);
        for (let x = 7; x < 19; x += 2.6) {
            cr.newSubPath();
            cr.arc(x, 0.4, 1.3, -1.2, 1.2);
            cr.stroke();
        }
        eye(cr, 2.7, -0.6, 0.95);
    },
    perch(cr) {
        shape(cr, '#6d8a4a', [6, -4], [9, -10], [11, -7], [13, -10], [15, -6.5], [17, -8], [18, -3]);
        curvyFish(cr, '#93a94f', '#64803d', '#e3ddb0', '#d9622d', 5.6);
        ink(cr, '#3d5428', 0.85);
        for (const x of [7, 10.5, 14, 17.5]) {
            cr.moveTo(x - 0.8, -4.6);
            cr.lineTo(x + 1, -4.6);
            cr.lineTo(x + 0.2, 2.4);
            cr.closePath();
            cr.fill();
        }
        shape(cr, '#d9622d', [9, 4.4], [13, 9], [14, 4.4]);
        eye(cr, 3, -1.2, 1.2);
    },
    salmon(cr) {
        shape(cr, '#b0685c', [9, -4.5], [14, -9], [15, -4.4]);
        curvyFish(cr, '#e5917d', '#a9584f', '#f5d3c5', '#a9584f', 5.6);
        for (const [x, y] of [[8, -3], [11, -3.7], [14, -3], [17, -2.4], [10, -1.6], [13, -1.3]])
            dot(cr, '#6d332e', x, y, 0.55);
        shape(cr, '#8a4a42', [0, 0], [3.5, 0.6], [3.2, 1.2]);
        eye(cr, 3.4, -1.4);
    },
    // Flat, with both eyes on top
    flounder(cr) {
        ink(cr, '#7d6a4e');
        ellipse(cr, 11, 0, 12, 9.4);
        cr.fill();
        for (let i = 0; i < 9; i++)
            shape(cr, '#6a583f', [3 + i * 2, -7.4 - 2 * Math.sin((i + 1) * 0.31)], [4 + i * 2, -10.6 - 1.4 * Math.sin((i + 1) * 0.31)], [5 + i * 2, -7.4 - 2 * Math.sin((i + 1) * 0.31)]);
        shape(cr, '#6a583f', [21, -2], [29, -6], [28, 0], [29, 6], [21, 2]);
        dot(cr, '#9c8664', 11, 0, 10, 7.2);
        for (const [x, y, q] of [[9, 3, 1.3], [14, -3, 1.5], [16, 3, 1.1], [11, -1, 0.9], [18, -1, 0.9]])
            dot(cr, '#d08a3c', x, y, q);
        for (const [x, y] of [[4, -3.4], [5.6, 0]]) {
            dot(cr, '#efe6cf', x, y, 1.7);
            eye(cr, x - 0.3, y, 0.9);
        }
    },
    puffer(cr) {
        for (let i = 0; i < 16; i++) {
            const a = i * TAU / 16, c = Math.cos(a), s = Math.sin(a);
            shape(cr, '#c9a349', [12 + c * 9 - s * 1.2, s * 9 + c * 1.2], [12 + c * 13.4, s * 13.4], [12 + c * 9 + s * 1.2, s * 9 - c * 1.2]);
        }
        shape(cr, '#c9a349', [20, -1.4], [29, -5], [27, 0], [29, 5], [20, 1.4]);
        dot(cr, '#e0bd62', 12, 0, 10);
        dot(cr, '#f6edd2', 12, 4, 8, 5.4);
        for (const [x, y] of [[11, -7], [15, -6], [8, -5.5], [18, -4]])
            dot(cr, '#94702a', x, y, 1.1);
        dot(cr, '#ffffff', 6.6, -2.4, 2.5);
        eye(cr, 6.1, -2.4, 1.3);
        dot(cr, '#a8604a', 2.6, 1.6, 1.4, 1.1);
        shape(cr, '#c9a349', [13, 0], [18, -2.6], [18, 3]);
    },
    // From the very bottom of the fjord
    lantern(cr) {
        shape(cr, '#2c2540', [20, -2], [29, -7], [27, 0], [29, 7], [20, 2]);
        dot(cr, '#3a3154', 13, 0, 10.5, 8);
        dot(cr, '#4c4170', 13, -2, 8, 4.6);
        shape(cr, '#15101f', [2.6, 0.4], [11, 1], [9.5, 5.6], [4, 5]);
        for (const x of [4, 6, 8])
            shape(cr, '#efe9d6', [x - 0.7, 0.6], [x, 3.4], [x + 0.7, 0.7]);
        for (const x of [5, 7, 9])
            shape(cr, '#efe9d6', [x - 0.6, 5.2], [x, 2.9], [x + 0.6, 5.3]);
        dot(cr, '#d8f6ff', 8, -3, 1.8);
        eye(cr, 7.6, -3, 0.9);
        ink(cr, '#5a4d82');
        cr.setLineWidth(1);
        cr.moveTo(12, -7);
        cr.curveTo(9, -14, 2, -14, -0.5, -8.6);
        cr.stroke();
        glow(cr, '#8ff0ff', -0.5, -7.4, 5.5, 1);
        dot(cr, '#e8fdff', -0.5, -7.4, 1.6);
    },
    // Not exactly a fish anymore
    sushi(cr) {
        shape(cr, '#5a3a26', [-3, 7], [32, 7], [29, 10.5], [0, 10.5]);
        shape(cr, '#7a5236', [-3, 5.6], [32, 5.6], [32, 7.4], [-3, 7.4]);
        [['#ef8a6a', '#f8c3ad'], ['#d8434b', '#ee8b8b'], ['#f2c14e', '#fbe39a']].forEach(([top, stripe], i) => {
            const x = 4.2 + i * 10.3;
            dot(cr, '#f4f3ee', x, 2.8, 4.7, 3.2);
            dot(cr, top, x, -0.4, 5, 2.6);
            ink(cr, stripe);
            cr.setLineCap(1);
            for (const k of [-2, 0.3, 2.6])
                line(cr, 0.7, [x + k, -2], [x + k - 0.9, 0.9]);
        });
        ink(cr, '#1d3a2c');
        cr.rectangle(23.4, -2.9, 2.6, 8.4);
        cr.fill();
    },
};

export function drawFish(cr, name = 'trout') {
    FISHES[name](cr);
}

// ---- The catalogue ----

// The rarities: odds of a present being one, and the colour of its name.
export const RARITIES = {
    common: {name: 'Common', odds: 62, colour: '#c3ced6'},
    rare: {name: 'Rare', odds: 26, colour: '#6fb4ff'},
    epic: {name: 'Epic', odds: 9.5, colour: '#cf95ff'},
    legendary: {name: 'Legendary', odds: 2.5, colour: '#ffcb57'},
};

// Wrapping paper, ribbon and the light (see textures.js) it glitters in.
const WRAPPING = {
    rare: {paper: [0.2, 0.47, 0.9], ribbon: [0.86, 0.92, 0.98], glitter: 3},
    epic: {paper: [0.5, 0.22, 0.78], ribbon: [1, 0.84, 0.4], glitter: 4},
    legendary: {paper: [0.98, 0.76, 0.24], ribbon: [0.8, 0.12, 0.2], glitter: 1},
};

// Everything in the presents: [name, rarity]
const NAMES = {
    'hat': ["Santa's hat", 'common'],
    'hat-beanie': ['Bobble hat', 'common'],
    'hat-earmuffs': ['Earmuffs', 'common'],
    'hat-elf': ['Elf hat', 'common'],
    'hat-cowboy': ['Cowboy hat', 'rare'],
    'hat-viking': ['Viking helmet', 'rare'],
    'hat-crown': ['Crown', 'epic'],
    'hat-lucia': ['Lucia candles', 'epic'],
    'hat-chimney': ['Smoking chimney', 'epic'],
    'hat-wizard': ["Wizard's hat", 'legendary'],
    'scarf-green': ['Green scarf', 'common'],
    'scarf-candy': ['Candy scarf', 'common'],
    'scarf-rainbow': ['Rainbow scarf', 'rare'],
    'scarf-nordic': ['Nordic scarf', 'rare'],
    'scarf-lights': ['Fairy light scarf', 'epic'],
    'jacket-jumper': ['Norwegian jumper', 'common'],
    'jacket-raincoat': ['Oilskin coat', 'common'],
    'jacket-puffer': ['Puffer jacket', 'rare'],
    'jacket-santa': ["Santa's spare coat", 'rare'],
    'jacket-suit': ['Dinner jacket', 'epic'],
    'jacket-aurora': ['Aurora jacket', 'legendary'],
    'arms-mittens': ['Red mittens', 'common'],
    'arms-candy': ['Candy cane arms', 'rare'],
    'arms-lantern': ['Lantern arms', 'rare'],
    'arms-strong': ['Strong arms', 'epic'],
    'arms-waving': ['Waving arms', 'epic'],
    'arms-wings': ['Snow angel wings', 'legendary'],
    'ornament-bauble': ['Purple bauble', 'common'],
    'ornament-gingerbread': ['Gingerbread man', 'common'],
    'ornament-cane': ['Candy cane', 'common'],
    'ornament-icicle': ['Icicles', 'common'],
    'ornament-heart': ['Woven heart', 'rare'],
    'ornament-bell': ['Golden bell', 'rare'],
    'ornament-robin': ['Robin', 'rare'],
    'ornament-globe': ['Snow globe', 'epic'],
    'ornament-aurora': ['Aurora star', 'legendary'],
    'nose-coal': ['Lump of coal', 'common'],
    'nose-gumdrop': ['Gumdrop nose', 'common'],
    'nose-icicle': ['Icicle nose', 'rare'],
    'nose-pinecone': ['Pine cone nose', 'rare'],
    'nose-rudolph': ["Rudolph's spare nose", 'epic'],
    'nose-gold': ['Golden carrot', 'legendary'],
    'buttons-wood': ['Wooden buttons', 'common'],
    'buttons-holly': ['Holly buttons', 'common'],
    'buttons-brass': ['Brass buttons', 'rare'],
    'buttons-stars': ['Star buttons', 'rare'],
    'buttons-lights': ['Blinking buttons', 'epic'],
    'buttons-crystal': ['Ice crystal buttons', 'legendary'],
    'fish': ['Trout', 'common'],
    'fish-herring': ['Herring', 'common'],
    'fish-salmon': ['Salmon', 'rare'],
    'fish-sushi': ['Sushi platter', 'epic'],
};
export const KINDS = Object.keys(NAMES);

// These are redrawn all the time because something about them moves.
const LIVE = ['hat-lucia', 'scarf-lights', 'jacket-aurora', 'arms-lantern', 'arms-waving', 'arms-wings',
    'ornament-globe', 'ornament-aurora', 'nose-rudolph', 'nose-gold', 'buttons-lights', 'buttons-crystal'];
// These give off smoke or glitter.
const FUMES = {'hat-chimney': 'smoke', 'hat-wizard': 'glitter'};

// How each sort is shown lying around: drawn within -0.5 to 0.5.
// slot: where it can go. plain: its size when lying around, px.
// pivot: the point of the picture (0 to 1) it is held and worn by.
// lift: how far a hat must stay above the snow, as a share of its size.
const glows = name => name === 'lights' || name === 'crystal';     // these need room for it
const SORTS = {
    hat: name => ({
        slot: 'hat', plain: 62, pivot: 0.7, middle: 0.5, lift: name === 'earmuffs' ? 0.27 : 0,
        draw(cr, t) {
            cr.translate(0, 0.2);
            cr.scale(0.364, 0.364);
            HATS[name](cr, t);
        },
    }),
    scarf: name => ({
        slot: 'scarf', plain: 58, pivot: 0.5,
        draw(cr, t) {
            cr.scale(0.55, 0.55);
            cr.translate(0, -1.08);
            drawScarf(cr, name, t);
        },
    }),
    jacket: name => ({
        slot: 'jacket', plain: 66, pivot: 0.5,
        draw(cr, t) {
            cr.scale(0.47, 0.47);
            drawFolded(cr, name, t);
        },
    }),
    arms: name => ({
        slot: 'arms', plain: 66, pivot: 0.5,
        draw(cr, t) {
            cr.scale(0.36, 0.36);
            cr.translate(0, 0.55);
            for (const s of [-1, 1]) {
                cr.save();
                cr.translate(-s * 0.68, 0);
                ARMS[name](cr, s, t);
                cr.restore();
            }
        },
    }),
    ornament: name => ({slot: 'ornament', plain: 44, pivot: 0.5, draw: ORNAMENTS[name]}),
    nose: name => ({
        slot: 'nose', plain: name === 'rudolph' ? 66 : 46, pivot: 0.5,
        draw(cr, t) {
            const long = ['icicle', 'gold', 'pinecone'].includes(name);
            const k = long ? 0.95 : name === 'rudolph' ? 0.78 : 1.5;
            cr.scale(k, k);
            cr.translate(name === 'pinecone' ? -0.2 : long ? -0.34 : 0, -0.07);
            NOSES[name](cr, t);
        },
    }),
    buttons: name => ({
        slot: 'buttons', plain: glows(name) ? 62 : 48, pivot: 0.5,
        draw(cr, t) {
            cr.scale(glows(name) ? 1 : 1.35, glows(name) ? 1 : 1.35);
            for (const [i, x, y] of [[0, -0.17, 0.08], [1, 0, -0.16], [2, 0.17, 0.08]]) {
                cr.save();
                cr.translate(x, y);
                BUTTONS[name](cr, t, i);
                cr.restore();
            }
        },
    }),
    fish: name => ({
        slot: 'food', plain: name === 'herring' ? 42 : name === 'salmon' ? 58 : 54, pivot: 0.5,
        draw(cr) {
            cr.scale(1 / 37, 1 / 37);
            cr.translate(-14, name === 'sushi' ? -4 : 0);
            drawFish(cr, name);
        },
    }),
};

const CATALOGUE = {
    hat: {
        slot: 'hat', plain: 56, pivot: 0.689,
        draw(cr) {
            cr.scale(0.88, 0.88);
            cr.translate(-0.085, 1.37);
            drawSantaHat(cr);
        },
    },
    fish: {
        slot: 'food', plain: 46, pivot: 0.5,
        draw(cr) {
            cr.scale(1 / 31, 1 / 31);
            cr.translate(-14, 0);
            drawFish(cr);
        },
    },
};
for (const [kind, [name, rarity]] of Object.entries(NAMES)) {
    const [sort, style] = kind.split('-');
    CATALOGUE[kind] = {
        ...(CATALOGUE[kind] ?? SORTS[sort](style)),
        name, rarity, live: LIVE.includes(kind), fumes: FUMES[kind],
    };
}

function present(rarity, colour) {
    const {paper, ribbon, glitter} = WRAPPING[rarity] ?? {paper: PRESENT_COLOURS[colour % 4]};
    return {
        slot: 'present', pivot: 0.5, rarity, glitter, name: `${RARITIES[rarity].name} present`,
        plain: glitter === undefined ? 50 + (colour * 7) % 15 : 62,
        draw(cr) {
            drawPresent(cr, 0, 0.06, 0.62, 0, paper, ribbon);
            cr.setSourceRGB(...(ribbon ?? [1, 0.8, 0.3]));
            for (const side of [-1, 1]) {           // bow
                ellipse(cr, side * 0.1, -0.31, 0.11, 0.06, side * -0.45);
                cr.fill();
            }
            if (rarity === 'epic' || rarity === 'legendary') {
                for (const [x, y] of [[-0.19, -0.13], [0.19, -0.1], [-0.2, 0.24], [0.2, 0.25]])
                    star(cr, rarity === 'epic' ? '#d9b3ff' : '#fff3c4', x, y, 0.055);
            }
        },
    };
}

// Looks up a kind: a name from the catalogue, or a present. Common presents
// are just numbers, the others are called present-rare and so on.
export function describe(kind) {
    if (Number.isInteger(kind) && kind >= 0)
        return present('common', kind);
    const [sort, rarity] = String(kind).split('-');
    if (sort === 'present' && Object.hasOwn(WRAPPING, rarity))
        return present(rarity, 0);
    return Object.hasOwn(CATALOGUE, kind) ? CATALOGUE[kind] : null;
}

export const presentOf = rarity =>
    rarity === 'common' ? Math.floor(Math.random() * 5) : `present-${rarity}`;

// A random present; without the common ones for special occasions.
export function wrapUp(special = false) {
    const odds = Object.entries(RARITIES).filter(([rarity]) => !special || rarity !== 'common');
    let roll = Math.random() * odds.reduce((sum, [, {odds: n}]) => sum + n, 0);
    for (const [rarity, {odds: n}] of odds) {
        if ((roll -= n) < 0)
            return presentOf(rarity);
    }
    return presentOf('rare');
}

// Picks what is in a present. Things that haven't been found are three times
// as likely; sure means it is one of those if there are any left.
export function surprise(rarity, found, sure = false) {
    const kinds = KINDS.filter(k => k !== 'hat' && CATALOGUE[k].rarity === rarity);
    const isFood = k => CATALOGUE[k].slot === 'food';      // not in the book
    const fresh = kinds.filter(k => !isFood(k) && !found.has(k));
    if (sure && fresh.length)
        return fresh[Math.floor(Math.random() * fresh.length)];
    const pot = kinds.flatMap(k => Array(isFood(k) || fresh.includes(k) ? 3 : 1).fill(k));
    return pot[Math.floor(Math.random() * pot.length)];
}
