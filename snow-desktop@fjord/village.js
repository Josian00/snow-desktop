// SPDX-License-Identifier: GPL-2.0-or-later
// The buildings that the stars can buy for the village on the fjord wallpaper.
import Clutter from 'gi://Clutter';
import Cairo from 'cairo';
import St from 'gi://St';

const WIDTH = 2880, HEIGHT = 1800;  // of the wallpaper; all positions are in its pixels
export const WATER = 1235;          // its far shoreline
const TAU = 2 * Math.PI;

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = list => list[Math.floor(Math.random() * list.length)];

const ink = (cr, hex, a = 1) => cr.setSourceRGBA(...[1, 3, 5].map(i =>
    parseInt(hex.slice(i, i + 2), 16) / 255), a);

export function box(cr, hex, x, y, w, h) {
    ink(cr, hex);
    cr.rectangle(x, y, w, h);
    cr.fill();
}

export function shape(cr, hex, ...points) {
    ink(cr, hex);
    points.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.closePath();
    cr.fill();
}

export function stroke(cr, hex, width, ...points) {
    ink(cr, hex);
    cr.setLineWidth(width);
    points.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.stroke();
}

export function oval(cr, hex, x, y, rx, ry, a = 1) {
    cr.save();
    cr.translate(x, y);
    cr.scale(rx, ry);
    cr.newSubPath();
    cr.arc(0, 0, 1, 0, TAU);
    cr.restore();
    ink(cr, hex, a);
    cr.fill();
}

export function shine(cr, x, y, radius, strength) {
    const g = new Cairo.RadialGradient(x, y, 0, x, y, radius);
    g.addColorStopRGBA(0, 1, 0.75, 0.38, strength);
    g.addColorStopRGBA(0.4, 1, 0.7, 0.33, strength * 0.3);
    g.addColorStopRGBA(1, 1, 0.68, 0.3, 0);
    cr.setSource(g);
    cr.rectangle(x - radius, y - radius, radius * 2, radius * 2);
    cr.fill();
}

export function lamp(cr, x, y, w, h) {
    box(cr, '#ffd77c', x, y, w, h);
    box(cr, '#fff1bd', x + w * 0.2, y + h * 0.15, w * 0.6, h * 0.45);
}

// A string of coloured lights that hangs from one point to another
export function lightChain(cr, x0, y0, x1, y1, sag = 8, count = 6) {
    for (let i = 0; i <= count; i++) {
        const t = i / count, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + sag * Math.sin(Math.PI * t);
        shine(cr, x, y, 9, 0.45);
        oval(cr, ['#ff6a5a', '#ffe08a', '#7fd08a', '#8fc4ff'][i % 4], x, y, 1.9, 1.9);
    }
}

// ---- The drawings. (0, 0) is where they meet the water or the ground. ----
// level: 1 to 3, the higher the grander.

function drawRink(cr, level = 1) {
    oval(cr, '#6f8c9b', 0, 3, 176, 25);
    oval(cr, '#9fb9c5', 0, 0, 176, 24);
    oval(cr, '#7fa3b4', 0, 1, 164, 20);
    oval(cr, '#a9c9d6', -30, -4, 92, 9, 0.5);
    cr.save();
    cr.scale(1, 0.12);
    ink(cr, '#dcecf3', 0.5);
    cr.setLineWidth(1.6);
    for (const [x, r, a] of [[-60, 60, 0.3], [40, 80, 2.2], [90, 40, 4], [-100, 38, 1]]) {
        cr.newSubPath();
        cr.arc(x, 0, r, a, a + 3.4);
        cr.stroke();
    }
    cr.restore();
    // Poles with lights around the far side
    const poles = [-164, -82, 0, 82, 164].map(x => [x, -23.5 * Math.sqrt(1 - (x / 180) ** 2)]);
    poles.forEach(([x, y]) => stroke(cr, '#33261d', 2.4, [x, y], [x, y - 34]));
    poles.slice(1).forEach(([x, y], i) => {
        const [px, py] = poles[i];
        for (let k = 0; k <= 5; k++) {
            const t = k / 5, lx = px + (x - px) * t;
            const ly = py + (y - py) * t - 34 + 10 * Math.sin(Math.PI * t);
            if (level === 1) {
                shine(cr, lx, ly, 10, 0.6);
                oval(cr, '#ffe6a6', lx, ly, 1.7, 1.7);
            }
        }
        if (level > 1)
            lightChain(cr, px, py - 34, x, y - 34, 10, 8);
    });
    if (level > 2) {            // a tree in the middle
        oval(cr, '#dcecf3', 0, 0, 20, 4);
        for (const [y, w] of [[-4, 21], [-22, 17], [-39, 12]]) {
            shape(cr, '#1d4a35', [-w, y], [0, y - 27], [w, y]);
            shape(cr, '#8fb0b8', [-w, y], [0, y - 27], [-w * 0.35, y - 6]);
            lightChain(cr, -w * 0.8, y - 4, w * 0.8, y - 7, 4, 4);
        }
        shine(cr, 0, -68, 26, 0.9);
        oval(cr, '#ffe28a', 0, -68, 3.6, 3.6);
    }
}

function drawSkater(cr, colour, stride) {
    cr.setLineCap(1);
    stroke(cr, '#1d2530', 2.6, [-1, -10], [-4 - 2 * stride, -5], [-7 - 3 * stride, -1]);
    stroke(cr, '#1d2530', 2.6, [0, -10], [3, -5], [2, 0]);
    stroke(cr, '#dfe9ef', 1, [-1, 0.6], [5, 0.6]);
    stroke(cr, colour, 6, [0, -11], [2, -18]);
    stroke(cr, colour, 2.4, [2, -18], [-5, -14 - 3 * stride]);
    stroke(cr, colour, 2.4, [2, -18], [8, -14 + 3 * stride]);
    oval(cr, '#dcae8c', 3.5, -23.5, 2.7, 2.9);
    shape(cr, colour, [0.4, -24.5], [3, -29.5], [6.4, -24.8]);
}

function drawLighthouse(cr, level = 1) {
    const trim = level > 2 ? '#d9a93a' : '#8e252e';
    shape(cr, '#1c2833', [-62, 8], [-48, -8], [-28, -14], [-10, -20], [20, -18], [38, -9], [60, 8]);
    shape(cr, '#7e97a4', [-46, -8], [-28, -14], [-10, -20], [20, -18], [36, -10], [14, -12], [-14, -13]);
    // Keeper's hut
    box(cr, '#8e252e', 18, -34, 24, 20);
    shape(cr, '#7f97a3', [15, -33], [30, -46], [45, -33]);
    lamp(cr, 26, -29, 7, 7);
    // Tower
    const g = new Cairo.LinearGradient(-16, 0, 16, 0);
    g.addColorStopRGBA(0, 0.86, 0.9, 0.92, 1);
    g.addColorStopRGBA(1, 0.45, 0.53, 0.6, 1);
    cr.moveTo(-17, -16);
    cr.lineTo(-10, -112);
    cr.lineTo(10, -112);
    cr.lineTo(17, -16);
    cr.closePath();
    cr.setSource(g);
    cr.fill();
    for (const y of [-40, -80]) {
        const a = 17 - 7 * (-16 - y) / 96, b = 17 - 7 * (-16 - y + 20) / 96;
        shape(cr, '#a92c36', [-a, y], [-b, y - 20], [b, y - 20], [a, y]);
    }
    lamp(cr, -3, -52 - 19, 6, 9);
    box(cr, '#20262e', -14, -116, 28, 4);
    lamp(cr, -7, -131, 14, 15);
    stroke(cr, '#20262e', 1.5, [0, -131], [0, -116]);
    shape(cr, trim, [-11, -131], [0, -145], [11, -131]);
    if (level > 1) {            // lights wound around the tower
        for (const [y, w] of [[-26, 16], [-52, 14], [-78, 12.5], [-102, 11]])
            lightChain(cr, -w, y, w, y - 9, 4, 4);
        lightChain(cr, 17, -36, 44, -34, 4, 4);
    }
    if (level > 2)
        box(cr, trim, -15, -118, 30, 3);
    stroke(cr, '#20262e', 1.6, [0, -145], [0, -151]);
    shine(cr, 0, -124, 46, 0.85);
}

// The dragon ship, bow to the right
function drawLongship(cr, level = 1) {
    const gold = level > 2;
    cr.setLineCap(1);
    cr.setLineJoin(1);
    stroke(cr, '#3b2a1e', 4, [0, -8], [0, -104]);
    // A striped sail with some wind in it
    cr.save();
    cr.moveTo(-46, -98);
    cr.lineTo(44, -98);
    cr.curveTo(60, -76, 60, -52, 50, -32);
    cr.curveTo(20, -26, -16, -26, -42, -32);
    cr.curveTo(-32, -54, -32, -76, -46, -98);
    cr.clip();
    box(cr, '#cfc6b4', -60, -110, 130, 90);
    for (let x = -50; x < 70; x += 28)
        box(cr, level > 1 ? '#c8962e' : '#a3303a', x, -110, 14, 90);
    const g = new Cairo.LinearGradient(-46, 0, 60, 0);
    g.addColorStopRGBA(0, 0.03, 0.06, 0.12, 0.5);
    g.addColorStopRGBA(0.6, 0.03, 0.06, 0.12, 0.12);
    g.addColorStopRGBA(1, 0.03, 0.06, 0.12, 0.4);
    cr.setSource(g);
    cr.paint();
    cr.restore();
    stroke(cr, '#4b3626', 3.6, [-49, -98], [47, -98]);
    // Hull with a dragon's head and a curled tail
    ink(cr, '#5c3c25');
    cr.moveTo(-88, -24);
    cr.curveTo(-60, -10, 56, -10, 84, -26);
    cr.curveTo(74, 2, 50, 8, 0, 8);
    cr.curveTo(-52, 8, -76, 2, -88, -24);
    cr.fill();
    stroke(cr, gold ? '#e0b445' : '#7d5636', gold ? 3 : 2, [-78, -10], [-40, -2], [36, -2], [74, -11]);
    ink(cr, '#5c3c25');
    cr.setLineWidth(7);
    cr.moveTo(78, -20);
    cr.curveTo(96, -34, 82, -48, 96, -58);
    cr.stroke();
    shape(cr, gold ? '#e0b445' : '#5c3c25', [90, -64], [112, -60], [113, -55], [96, -51]);
    shape(cr, '#d9a93a', [90, -63], [84, -72], [97, -64]);
    oval(cr, '#ffd77c', 100, -60, 1.6, 1.6);
    cr.setLineWidth(5.5);
    ink(cr, '#5c3c25');
    cr.moveTo(-84, -20);
    cr.curveTo(-104, -36, -96, -58, -82, -52);
    cr.stroke();
    ['#a3303a', '#d9a93a', '#2f6d8f', '#cfc6b4', '#a3303a', '#d9a93a', '#2f6d8f'].forEach((c, i) => {
        const x = -54 + i * 18;
        oval(cr, '#2a1a12', x, -11, 8.4, 8.4);
        oval(cr, c, x, -11, 7, 7);
        oval(cr, '#2a1a12', x, -11, 2, 2);
    });
    for (const x of [-70, 70]) {
        stroke(cr, '#2a1a12', 2, [x, -18], [x, -42]);
        shine(cr, x, -46, 26, 0.8);
        lamp(cr, x - 3.5, -51, 7, 10);
    }
    if (level > 1) {
        lightChain(cr, -86, -52, 0, -106, 10, 9);
        lightChain(cr, 0, -106, 94, -64, 10, 9);
    }
}

// A stave church, all steep roofs
function drawChurch(cr, level = 1) {
    const wood = '#3d2a20', dark = '#2a1c16', snow = '#8aa2b0', edge = level > 2 ? '#e0b445' : '#5a4030';
    const roof = (half, y, tall, top) => {
        shape(cr, dark, [-half, y], [-top, y - tall], [top, y - tall], [half, y]);
        shape(cr, snow, [-half, y], [-top, y - tall], [top * 0.4, y - tall], [-half * 0.25, y - tall * 0.35],
            [-half * 0.45, y - tall * 0.12]);
        stroke(cr, edge, level > 2 ? 2.6 : 1.6, [-half, y], [half, y]);
        if (level > 1)
            lightChain(cr, -half, y + 2, half, y + 2, 5, Math.round(half / 6));
    };
    shape(cr, '#6b8492', [-78, 2], [-60, -7], [60, -7], [78, 2]);
    box(cr, wood, -54, -30, 108, 26);
    for (let x = -48; x < 54; x += 12)
        box(cr, dark, x, -30, 1.6, 26);
    roof(64, -28, 24, 38);
    box(cr, wood, -37, -72, 74, 21);
    for (const x of [-30, -14, 9, 25])
        lamp(cr, x, -67, 6, 10);
    roof(46, -70, 34, 17);
    box(cr, wood, -15, -118, 30, 16);
    lamp(cr, -3.5, -115, 7, 10);
    roof(21, -117, 20, 6);
    shape(cr, dark, [-6, -136], [0, -170], [6, -136]);
    stroke(cr, '#d9a93a', 1.8, [0, -168], [0, -182]);
    stroke(cr, '#d9a93a', 1.8, [-4, -177], [4, -177]);
    for (const [x, y, s] of [[-38, -52, -1], [38, -52, 1], [-17, -104, -1], [17, -104, 1]])   // dragon heads
        stroke(cr, edge, 2.6, [x, y], [x + s * 6, y - 8], [x + s * 11, y - 8]);
    // The porch
    shape(cr, dark, [-17, -26], [0, -46], [17, -26]);
    box(cr, wood, -12, -27, 24, 23);
    lamp(cr, -6, -21, 12, 17);
    stroke(cr, dark, 1.4, [0, -21], [0, -4]);
    for (const x of [-42, 34])
        lamp(cr, x, -21, 8, 10);
    shine(cr, 0, -14, 60, 0.4);
    shine(cr, 0, -62, 60, 0.28);
    if (level > 2) {
        shape(cr, '#e0b445', [-6, -136], [0, -170], [6, -136]);
        shine(cr, 0, -170, 40, 0.6);
    }
}

// On a rock that sticks out of the mountainside. lit: which windows are, wind
// moves the banners.
const WINDOWS = [[-49, -58], [-49, -84], [-20, -52], [-6, -52], [8, -52], [-7, -106], [-7, -128], [5, -84], [31, -66], [31, -90], [48, -40], [-34, -38]];

function drawCastle(cr, lit = WINDOWS.map(() => true), wind = 0, level = 1) {
    const wall = level > 1 ? '#71828f' : '#5d6f7f', shade = level > 1 ? '#475767' : '#3b4958', snow = '#9db3c0';
    const roof = ['#7c2a38', '#4a3f8c', '#c8962e'][level - 1];
    // The rock, fading into the mountain
    const g = new Cairo.LinearGradient(0, -14, 0, 66);
    g.addColorStopRGBA(0, 0.17, 0.24, 0.31, 1);
    g.addColorStopRGBA(0.5, 0.11, 0.16, 0.22, 1);
    g.addColorStopRGBA(1, 0.09, 0.14, 0.19, 0);
    cr.setSource(g);
    [[-96, 66], [-84, 22], [-76, 2], [-62, -12], [62, -12], [74, 6], [80, 30], [98, 66]].forEach((p, i) =>
        i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.closePath();
    cr.fill();
    shape(cr, snow, [-76, 2], [-62, -13], [62, -13], [74, 6], [50, -4], [28, 3], [6, -5], [-22, 4], [-48, -4]);

    const tower = (x, w, top, bottom, tall) => {
        box(cr, wall, x - w / 2, top, w, bottom - top);
        box(cr, shade, x + w * 0.12, top, w * 0.38, bottom - top);
        box(cr, wall, x - w / 2 - 2, top - 3, w + 4, 6);
        shape(cr, roof, [x - w / 2 - 4, top - 3], [x, top - 3 - tall], [x + w / 2 + 4, top - 3]);
        shape(cr, snow, [x - w / 2 - 4, top - 3], [x, top - 3 - tall], [x - w * 0.02, top - 3 - tall * 0.55], [x - w * 0.18, top - 3 - tall * 0.16]);
        // A banner on top
        const y = top - 3 - tall, len = 17;
        stroke(cr, '#20262e', 1.3, [x, y + 2], [x, y - 15]);
        ink(cr, '#d9a93a');
        cr.moveTo(x, y - 15);
        for (let i = 1; i <= 4; i++)
            cr.lineTo(x + len * i / 4, y - 14 + i * 0.7 + 1.7 * Math.sin(wind * 5 - i * 1.3 + x));
        for (let i = 4; i >= 0; i--)
            cr.lineTo(x + len * i / 4, y - 8 - i * 0.5 + 1.7 * Math.sin(wind * 5 - i * 1.3 + x));
        cr.closePath();
        cr.fill();
    };
    tower(-3, 28, -140, -30, 38);                               // the keep, at the back
    tower(34, 22, -102, -20, 30);
    tower(-46, 24, -96, -12, 32);
    box(cr, wall, -36, -66, 62, 56);                            // the hall
    box(cr, shade, 14, -66, 12, 56);
    shape(cr, roof, [-39, -65], [-30, -80], [20, -80], [29, -65]);
    shape(cr, snow, [-39, -65], [-30, -80], [20, -80], [16, -75], [-18, -74], [-24, -67]);
    box(cr, wall, 20, -48, 42, 38);                             // the outer wall
    box(cr, shade, 46, -48, 16, 38);
    for (let x = 20; x < 62; x += 9)
        box(cr, wall, x, -53, 5, 6);
    // The gate
    box(cr, '#1c232b', -15, -26, 18, 16);
    oval(cr, '#1c232b', -6, -26, 9, 9);
    shine(cr, -6, -17, 26, 0.6);
    box(cr, '#c98a3c', -11, -21, 10, 11);
    oval(cr, '#c98a3c', -6, -21, 5, 5);
    WINDOWS.forEach(([x, y], i) => {
        if (!lit[i]) {
            box(cr, '#222c36', x, y, 5, 8);
            return;
        }
        shine(cr, x + 2.5, y + 4, 13, 0.42);
        lamp(cr, x, y, 5, 8);
    });
    if (level > 1) {
        lightChain(cr, -34, -66, 22, -66, 6, 7);
        lightChain(cr, 22, -52, 60, -52, 4, 5);
        lightChain(cr, -58, -14, -16, -12, 4, 5);
    }
}

// The road up to the castle's gate, from behind the pines on the shore
const ROAD = [[958, 1164], [866, 1128], [952, 1092], [850, 1056], [928, 1022], [826, 988], [888, 956], [830, 930], [843, 900]];

// How far along a road (0 to 1) is where? The bends are rounded.
export function along(road, t) {
    const f = Math.min(0.9999, Math.max(0, t)) * (road.length - 1), i = Math.floor(f), u = f - i;
    const p = [-1, 0, 1, 2].map(k => road[Math.min(road.length - 1, Math.max(0, i + k))]);
    return [0, 1].map(k => {
        const [a, b, c, d] = p.map(q => q[k]);
        const m = (c - a) * 0.3, n = (d - b) * 0.3;
        return b + m * u + (3 * (c - b) - 2 * m - n) * u * u + (2 * (b - c) + m + n) * u * u * u;
    });
}

// A trodden path in the snow, narrower towards its end
export function drawPath(cr, road, strength = 1) {
    cr.setLineCap(1);
    for (const [hex, a, width, dy] of [['#0b131b', 0.35, 4.6, 1.6], ['#5f7c8a', 0.6, 2.6, 0]]) {
        cr.pushGroup();
        ink(cr, hex);
        for (let i = 0; i < 160; i++) {
            const [x0, y0] = along(road, i / 160), [x1, y1] = along(road, (i + 1) / 160);
            cr.setLineWidth(width * (1 - 0.5 * i / 160));
            cr.moveTo(x0, y0 + dy);
            cr.lineTo(x1, y1 + dy);
            cr.stroke();
        }
        cr.popGroupToSource();
        cr.paintWithAlpha(a * strength);
    }
}

// Flies to the right; flap goes from -1 to 1.
function drawDragon(cr, flap, red = false) {
    const skin = red ? '#a8453a' : '#3f7a62';
    cr.setLineCap(1);
    cr.setLineJoin(1);
    const wing = (dx, hex) => shape(cr, hex, [2 + dx, -2], [-4 + dx, -10 - 16 * flap], [-20 + dx, -6 - 20 * flap],
        [-14 + dx, -3 - 9 * flap], [-17 + dx, 0 - 5 * flap], [-9 + dx, 0]);
    wing(5, red ? '#5e2620' : '#27493f');
    ink(cr, skin);
    cr.setLineWidth(4);
    cr.moveTo(-36, 5 + 3 * flap);
    cr.curveTo(-24, -5, -14, 4, 0, 0);
    cr.stroke();
    shape(cr, skin, [-41, 5 + 3 * flap], [-34, 1 + 3 * flap], [-34, 9 + 3 * flap]);
    oval(cr, skin, 0, 0, 11, 5.5);
    oval(cr, red ? '#e0b07a' : '#8fc09a', 1, 2, 8, 2.8);
    ink(cr, skin);
    cr.setLineWidth(4.6);
    cr.moveTo(8, -1);
    cr.curveTo(14, -3, 13, -10, 20, -11);
    cr.stroke();
    shape(cr, skin, [17, -14], [24, -14], [32, -10], [31, -7.5], [19, -8]);
    stroke(cr, '#d9c08a', 1.6, [19, -14], [15, -19]);
    oval(cr, '#ffe28a', 24, -11.6, 1.3, 1.3);
    wing(0, red ? '#8d352c' : '#356a56');
}

const TRACK = 1560;             // length of the railway

function drawTrack(cr) {
    box(cr, '#2a3540', 0, -3, TRACK, 11);
    for (let x = 6; x < TRACK; x += 23)
        box(cr, x % 2 ? '#3a4753' : '#212b35', x, 0, 15, 6);
    box(cr, '#7e97a4', 0, -5, TRACK, 3);
    // The halt
    box(cr, '#4a3a30', TRACK - 104, -10, 96, 7);
    box(cr, '#8299a4', TRACK - 104, -12, 96, 2.5);
    box(cr, '#a06c2b', TRACK - 84, -34, 42, 22);
    shape(cr, '#7f97a3', [TRACK - 91, -33], [TRACK - 63, -47], [TRACK - 35, -33]);
    lamp(cr, TRACK - 77, -28, 9, 9);
    lamp(cr, TRACK - 60, -28, 10, 16);
    stroke(cr, '#20262e', 2, [TRACK - 20, -12], [TRACK - 20, -40]);
    shine(cr, TRACK - 20, -42, 30, 0.7);
    oval(cr, '#ffe6a6', TRACK - 20, -42, 3, 3);
    box(cr, '#8e252e', TRACK - 2, -16, 4, 13);
}

const TRAIN = 236, WAGON = 58;  // length of the train, and of each wagon that a level adds

// Engine on the right
function drawTrain(cr, level = 1) {
    const wagons = 2 + level, gold = level > 2;
    const wheels = (...xs) => xs.forEach(x => {
        oval(cr, '#15191f', x, -5, 5, 5);
        oval(cr, '#7a828b', x, -5, 1.8, 1.8);
    });
    for (let i = 0; i < wagons; i++) {
        const x = i * WAGON;
        box(cr, ['#8e252e', '#24506e', '#8e252e', '#2f6a4a', '#7a5a20'][i], x + 3, -33, 52, 25);
        box(cr, '#d9c08a', x + 3, -14, 52, 2);
        shape(cr, '#8299a4', [x + 1, -32], [x + 5, -38], [x + 53, -38], [x + 57, -32]);
        for (let k = 0; k < 4; k++)
            lamp(cr, x + 7 + k * 12, -28, 8, 9);
        box(cr, '#15191f', x + 54, -12, 7, 2.5);
        wheels(x + 12, x + 24, x + 36, x + 47);
        if (level > 1)
            lightChain(cr, x + 4, -36, x + 54, -36, 3, 5);
    }
    cr.translate((wagons - 3) * WAGON, 0);
    box(cr, '#1f2c28', 176, -36, 20, 28);               // cab
    shape(cr, '#8299a4', [172, -36], [176, -41], [198, -41], [200, -36]);
    lamp(cr, 181, -32, 10, 9);
    box(cr, gold ? '#c8962e' : '#28433a', 196, -28, 32, 18);               // boiler
    oval(cr, gold ? '#c8962e' : '#28433a', 228, -19, 4, 9);
    box(cr, '#d9a93a', 205, -28, 2, 18);
    box(cr, '#15191f', 216, -41, 7, 14);
    box(cr, '#15191f', 214, -43, 11, 3);
    oval(cr, '#d9a93a', 209, -29, 4, 4);
    shape(cr, '#8e252e', [226, -9], [238, -2], [226, -2]);
    wheels(182, 196, 208, 220);
    stroke(cr, '#b9c1c8', 1.8, [182, -5], [208, -5]);
    shine(cr, 233, -22, 28, 0.9);
    oval(cr, '#fff1bd', 231, -22, 2.6, 2.6);
}

function drawFireworks(cr) {
    for (const [x, y, r, hex] of [[-34, -70, 38, '#ff6a5a'], [30, -92, 44, '#ffd24a'], [14, -34, 30, '#7fb6ff']]) {
        for (let i = 0; i < 14; i++) {
            const a = i * TAU / 14, c = Math.cos(a), s = Math.sin(a);
            stroke(cr, hex, 1.8, [x + c * r * 0.35, y + s * r * 0.35], [x + c * r * 0.85, y + s * r * 0.85]);
            oval(cr, '#fff6d8', x + c * r, y + s * r, 2.2, 2.2);
        }
    }
}

// left, top, width and height of each drawing
const FRAMES = {
    rink: [-190, -70, 380, 102, drawRink],
    lighthouse: [-66, -172, 132, 182, drawLighthouse],
    longship: [-110, -108, 226, 118, drawLongship],
    church: [-82, -186, 164, 192, drawChurch],
    castle: [-98, -198, 196, 264, drawCastle],
    train: [0, -52, 266, 56, drawTrain],
    fireworks: [-84, -140, 164, 140, drawFireworks],
};

// How much larger a building is at each level
const GROWTH = {
    rink: [1, 1.12, 1.25], lighthouse: [1, 1.12, 1.25], longship: [1, 1.08, 1.18], church: [1, 1.07, 1.15],
    castle: [1, 1.08, 1.16], train: [1, 1, 1], fireworks: [1, 1, 1],
};

// The frame of a building at a level
function framed(id, level, paint = FRAMES[id][4]) {
    const [left, top, wide, high] = FRAMES[id], s = GROWTH[id][level - 1];
    const longer = id === 'train' ? (level - 1) * WAGON : 0;
    return [left * s, top * s, (wide + longer) * s, high * s, cr => {
        cr.scale(s, s);
        paint(cr, level);
    }];
}

// For the shop: fits the drawing into w x h.
export function drawUpgrade(cr, id, w, h, level = 1) {
    const [left, top, wide, high, draw] = framed(id, level, id === 'castle' ? (c, n) => drawCastle(c, undefined, 0, n) : undefined);
    const k = Math.min(w / wide, h / high);
    cr.translate((w - wide * k) / 2, (h - high * k) / 2);
    cr.scale(k, k);
    cr.translate(-left, -top);
    draw(cr);
}

// Where they stand
const PLACES = {
    rink: [2290, WATER + 46], lighthouse: [1330, WATER + 12], longship: [0, WATER + 78],
    church: [1652, WATER + 1], castle: [849, 902], train: [0, WATER + 4], fireworks: [2120, WATER],
};
const SKATERS = [
    ['#b3303a', 0.23, 0.0], ['#3f7fb0', 0.31, 2.1], ['#d9a93a', -0.27, 3.6],
    ['#4d9a68', 0.19, 4.9], ['#8d5fb5', -0.21, 1.2], ['#d8d3c4', 0.27, 5.6],
];
const COMING = [40, 110], STAYING = [120, 330];     // seconds between two skaters, and how long they skate

export class Village {
    // smoke(x, y, scale, what, light) and sparkle(x, y) are drawn by the scene;
    // tell(event, x, y) reports what brings in stars.
    constructor(layer, monitor, textures, smoke, sparkle, tell) {
        this._layer = layer;
        this._tex = textures;
        this._smoke = smoke;
        this._sparkle = sparkle;
        this._tell = tell;
        this._k = Math.max(monitor.width / WIDTH, monitor.height / HEIGHT);
        this._x0 = monitor.x + monitor.width / 2 - WIDTH / 2 * this._k;
        this._y0 = monitor.y + monitor.height / 2 - HEIGHT / 2 * this._k;
        this._time = rand(0, 100);
        this._parts = {};
        this._levels = {};
        this._sky = [];
        // In the order they overlap
        this._layers = {};
        for (const id of ['fireworks', 'cable', 'observatory', 'winters', 'castle', 'workshop', 'statue', 'train',
            'church', 'lighthouse', 'rink', 'longship', 'mailship', 'serpent', 'stars']) {
            this._layers[id] = new Clutter.Actor();
            layer.add_child(this._layers[id]);
        }
    }

    // From the wallpaper's pixels to the scene
    place(x, y) {
        return [this._x0 + x * this._k, this._y0 + y * this._k];
    }

    // Just above the light of the lighthouse
    get lantern() {
        return this.place(PLACES.lighthouse[0], PLACES.lighthouse[1] - 190 * GROWTH.lighthouse[(this._levels.lighthouse || 1) - 1]);
    }

    set visible(on) {
        this._layer.visible = on;
    }

    get visible() {
        return this._layer.visible;
    }

    // How large a pixel of the wallpaper is here
    get scale() {
        return this._k;
    }

    // The first column and row of the wallpaper that can be seen
    get corner() {
        return [-this._x0, -this._y0].map(v => Math.max(0, v / this._k));
    }

    layer(id) {
        return this._layers[id];
    }

    // Shows all buildings at level(id), which is 0 for those that aren't there;
    // new things appear with some glitter.
    show(level, celebrate) {
        for (const id of Object.keys(PLACES)) {
            const now = level(id);
            if (now === (this._levels[id] ?? 0))
                continue;
            this._levels[id] = now;
            this._layers[id].destroy_all_children();
            if (id === 'fireworks')
                this._sky = [];
            delete this._parts[id];
            if (!now)
                continue;
            this._parts[id] = this[`_build_${id}`](this._layers[id], now) ?? {};
            if (!celebrate || !this._layer.visible)
                continue;
            const [x, y] = this.place(...(id === 'longship' ? [300, WATER + 60]
                : id === 'train' ? [TRACK - 60, WATER] : PLACES[id]));
            this._sparkle(x, y - 30);
            this._layers[id].opacity = 0;
            this._layers[id].ease({opacity: 255, duration: 1500});
            if (this._parts.fireworks)
                this.celebrate(5);
        }
    }

    // A picture that's painted once, in an actor of its own at (x, y).
    picture(parent, frame, x, y, mirror = 0) {
        const [left, top, wide, high, draw] = frame;
        const k = this._k;
        const holder = new Clutter.Actor();
        [holder.x, holder.y] = this.place(x, y);
        holder.home = [holder.x, holder.y];
        parent.add_child(holder);
        const add = (yy, h, paint) => {
            const area = new St.DrawingArea({x: left * k, y: yy * k, width: wide * k, height: h * k});
            area.connect('repaint', a => {
                const cr = a.get_context();
                const scale = a.get_surface_size()[0] / wide;
                cr.scale(scale, scale);
                paint(cr);
                cr.$dispose();
            });
            holder.add_child(area);
            return area;
        };
        if (mirror) {
            // Upside down in wavy strips, fading with the depth
            const h = Math.min(-top, mirror);
            holder.mirror = add(4, h, cr => {
                for (let v = 0; v < h; v += 3) {
                    cr.save();
                    cr.rectangle(0, v, wide, 3);
                    cr.clip();
                    cr.pushGroup();
                    cr.translate(-left + (1 + v * 0.05) * Math.sin(v * 0.5 + 1.7 * Math.sin(v * 0.13)), 0);
                    cr.scale(1, -1);
                    draw(cr);
                    cr.popGroupToSource();
                    cr.paintWithAlpha(0.42 * (1 - v / h));
                    cr.restore();
                }
            });
        }
        holder.art = add(top, high, cr => {
            cr.translate(-left, -top);
            draw(cr);
        });
        return holder;
    }

    // Unlike x and y, this doesn't make the whole desktop work out its layout again.
    move(holder, [x, y]) {
        holder.translation_x = x - holder.home[0];
        holder.translation_y = y - holder.home[1];
    }

    _build_rink(layer, level) {
        const [x, y] = PLACES.rink;
        this.picture(layer, framed('rink', level), x, y);
        const skaters = SKATERS.map(([colour, speed, at], i) => {
            let stride = 0;
            const actor = this.picture(layer, [-12, -32, 24, 36, cr => drawSkater(cr, colour, stride)], x, y);
            // here: 0 beside the ice, 1 on it. Some have been skating for a while.
            const early = i < 3;
            actor.visible = early;
            return {actor, speed, at, here: early ? 1 : 0, stay: early ? rand(30, STAYING[1]) : 0, repaint: v => {
                stride = v;
                actor.art.queue_repaint();
            }};
        });
        return {skaters, beat: 0, wait: rand(15, 50), size: GROWTH.rink[level - 1]};
    }

    _build_lighthouse(layer, level) {
        const [x, y] = PLACES.lighthouse, k = this._k, size = GROWTH.lighthouse[level - 1];
        const beams = [0, Math.PI].map(turn => {
            const actor = new St.DrawingArea({width: 520 * k, height: 110 * k});
            const [bx, by] = this.place(x, y - 124 * size);
            actor.set_position(bx, by - 55 * k);
            actor.set_pivot_point(0, 0.5);
            actor.connect('repaint', a => {
                const cr = a.get_context();
                const [w, h] = a.get_surface_size();
                const g = new Cairo.LinearGradient(0, 0, w, 0);
                g.addColorStopRGBA(0, 1, 0.93, 0.7, 0.55);
                g.addColorStopRGBA(0.35, 1, 0.92, 0.7, 0.18);
                g.addColorStopRGBA(1, 1, 0.92, 0.7, 0);
                // A few narrowing wedges make a soft edge
                for (const s of [1, 0.78, 0.56, 0.34]) {
                    cr.moveTo(0, h / 2 - 2);
                    cr.lineTo(w, h / 2 - h / 2 * s);
                    cr.lineTo(w, h / 2 + h / 2 * s);
                    cr.lineTo(0, h / 2 + 2);
                    cr.closePath();
                    cr.setSource(g);
                    cr.save();
                    cr.clip();
                    cr.paintWithAlpha(0.4);
                    cr.restore();
                }
                cr.$dispose();
            });
            layer.add_child(actor);
            return {actor, turn};
        });
        this.picture(layer, framed('lighthouse', level), x, y, 110);
        return {beams};
    }

    _build_church(layer, level) {
        this.picture(layer, framed('church', level), ...PLACES.church, 120);
    }

    _build_castle(layer, level) {
        const road = [780, 880, 210, 310];
        this.picture(layer, [0, 0, road[2], road[3], cr => {
            cr.translate(-road[0], -road[1]);
            drawPath(cr, ROAD);
        }], road[0], road[1]);
        const lit = WINDOWS.map(() => Math.random() < 0.7);
        const castle = this.picture(layer, framed('castle', level, cr => drawCastle(cr, lit, this._time, level)), ...PLACES.castle);
        const torches = [0, 1, 2, 3].map(i => {
            const size = 26 * this._k;
            const actor = new Clutter.Actor({content: this._tex.lights[1], width: size, height: size});
            layer.add_child(actor);
            return {actor, size, i};
        });
        const dragons = Array.from({length: level > 2 ? 2 : 1}, (_, i) => {
            let flap = 0;
            const actor = this.picture(layer, [-44, -40, 80, 70, cr => drawDragon(cr, flap, i > 0)], 0, 0);
            actor.visible = false;
            return {actor, flap: v => {
                flap = v;
                actor.art.queue_repaint();
            }};
        });
        return {castle, lit, torches, dragons, walk: 0, beat: 0, wind: 0, next: 2, flying: 0, wait: rand(15, 40)};
    }

    // Banners, windows, people with torches, and sometimes a dragon
    _guard(c, dt) {
        if ((c.wind += dt) > 0.2) {
            c.wind = 0;
            if ((c.next -= 0.2) <= 0) {
                c.next = rand(1.5, 5);
                const i = Math.floor(rand(0, c.lit.length));
                c.lit[i] = !c.lit[i] || c.lit.filter(Boolean).length < 6;
            }
            c.castle.art.queue_repaint();
        }
        // Up, a rest at the castle, and down again
        c.walk = (c.walk + dt / 150) % 1;
        for (const {actor, size, i} of c.torches) {
            const p = (c.walk + i * 0.012 + (i > 1 ? 0.45 : 0)) % 1;
            const t = p < 0.42 ? p / 0.42 : p < 0.5 ? 1 : p < 0.92 ? 1 - (p - 0.5) / 0.42 : 0;
            const [x, y] = this.place(...along(ROAD, t));
            actor.translation_x = x - size / 2;
            actor.translation_y = y - 6 * this._k - size / 2;
            actor.opacity = Math.min(1, t * 25, (1 - t) * 25) * (190 + 60 * Math.sin(this._time * 9 + i * 2));
        }
        if (c.flying <= 0) {
            if ((c.wait -= dt) <= 0) {
                c.flying = 1;
                c.wait = rand(70, 160);
            }
            return;
        }
        c.flying = Math.max(0, c.flying - dt / 24);
        if (!c.flying)
            this._tell('dragon', ...this.place(PLACES.castle[0], PLACES.castle[1] - 190));
        const beat = (c.beat += dt) > 0.08;
        if (beat)
            c.beat = 0;
        c.dragons.forEach(({actor, flap}, i) => {
            const a = ((1 - c.flying) * 3 + i * 0.4) * TAU, away = 1 + 2.4 * Math.max(0, 1 - Math.min(c.flying, 1 - c.flying) * 9);
            const [x, y] = this.place(PLACES.castle[0] + 150 * away * Math.sin(a), PLACES.castle[1] - 150 - 40 * away * Math.cos(a * 0.5) - 26 * Math.cos(a));
            actor.visible = c.flying > 0;
            this.move(actor, [x, y]);
            actor.scale_x = (Math.cos(a) < 0 ? -1 : 1) * (0.9 + 0.2 * Math.cos(a));
            actor.scale_y = 0.9 + 0.2 * Math.cos(a);
            actor.opacity = 255 * Math.min(1, c.flying * 14, (1 - c.flying) * 14);
            if (beat) {
                flap(Math.sin(this._time * 6 + i));
                if (Math.sin(a * 1.5) > 0.86)       // breathes fire
                    this._smoke(x + 34 * this._k * Math.sign(actor.scale_x), y - 9 * this._k, 0.6, 'glitter', 0);
            }
        });
    }

    _build_longship(layer, level) {
        const ship = this.picture(layer, framed('longship', level), ...PLACES.longship, 90);
        ship.visible = false;
        return {ship, x: rand(200, 1500), dir: 1, wait: 0};
    }

    _build_train(layer, level) {
        const [x, y] = PLACES.train;
        this.picture(layer, [0, -76, TRACK + 14, 86, drawTrack], x, y);
        const train = this.picture(layer, framed('train', level), x, y - 3), long = TRAIN + (level - 1) * WAGON;
        return {train, long, x: -long - 40, phase: 'away', wait: 4, puff: 0};
    }

    _build_fireworks(_layer, level) {
        return {wait: rand(20, 60), rockets: 0, due: 0, level};
    }

    // Some rockets right now, if there are any.
    celebrate(count) {
        if (this._parts.fireworks)
            this._parts.fireworks.rockets = Math.max(this._parts.fireworks.rockets, count);
    }

    // Returns true while something needs the higher frame rate.
    step(dt) {
        if (!this._layer.visible)
            return false;
        this._time += dt;
        const {rink, lighthouse, castle, longship, train, fireworks} = this._parts;
        if (rink)
            this._skate(rink, dt);
        if (lighthouse) {
            for (const {actor, turn} of lighthouse.beams) {
                const c = Math.cos(this._time * 0.55 + turn);
                actor.scale_x = Math.abs(c) < 0.02 ? 0.02 : c;
                // Brighter when it points at us
                actor.scale_y = 0.75 + 0.5 * Math.max(0, Math.sin(this._time * 0.55 + turn));
                actor.opacity = 70 + 150 * Math.abs(c);
            }
        }
        if (castle)
            this._guard(castle, dt);
        if (longship)
            this._sail(longship, dt);
        if (train)
            this._drive(train, dt);
        return fireworks ? this._fire(fireworks, dt) : false;
    }

    _skate(rink, dt) {
        const [x, y] = PLACES.rink;
        rink.beat += dt;
        const beat = rink.beat > 0.12;
        if (beat)
            rink.beat = 0;
        const absent = rink.skaters.filter(s => s.stay <= 0 && s.here === 0);
        if ((rink.wait -= dt) <= 0) {
            rink.wait = rand(...COMING);
            if (absent.length) {
                const s = pick(absent);
                s.stay = rand(...STAYING);
                s.actor.visible = true;
                this._tell('skater', ...this.place(x, y - 60));
            }
        }
        const alone = absent.length >= rink.skaters.length - 1;
        rink.skaters.forEach((s, i) => {
            if (s.stay <= 0 && s.here === 0)
                return;
            // The last one stays until somebody else comes.
            s.stay = Math.max(alone ? 1 : 0, s.stay - dt);
            const here = Math.min(1, Math.max(0, s.here + (s.stay > 0 ? dt : -dt) / 2.5));
            if (here !== s.here) {
                s.here = here;
                s.actor.opacity = 255 * Math.min(1, here * 2);
                s.actor.visible = here > 0;
            }
            const orbit = 0.62 + 0.24 * Math.sin(this._time * 0.21 + i * 2), out = orbit + (1.08 - orbit) * (1 - here) ** 2;
            const a = s.at + this._time * s.speed;
            this.move(s.actor, this.place(x + 160 * rink.size * out * Math.cos(a), y + 2 + 17 * rink.size * out * Math.sin(a)));
            s.actor.scale_x = Math.sin(a) * s.speed > 0 ? -1 : 1;
            if (beat)
                s.repaint(Math.sin(this._time * 4 + i * 2));
        });
    }

    _sail(s, dt) {
        if (s.wait > 0) {
            s.wait -= dt;
            return;
        }
        s.x += s.dir * 15 * dt;
        if (s.x < -160 || s.x > WIDTH + 160) {
            s.dir *= -1;
            s.x = Math.min(WIDTH + 155, Math.max(-155, s.x));
            s.wait = rand(20, 60);
            this._tell('longship', ...this.place(s.x, PLACES.longship[1] - 110));
            s.ship.visible = false;
            return;
        }
        s.ship.visible = true;
        s.ship.scale_x = s.dir;
        const heave = 1.5 * Math.sin(this._time * 0.9);
        this.move(s.ship, this.place(s.x, PLACES.longship[1]));
        s.ship.art.translation_y = heave * this._k;
        s.ship.art.rotation_angle_z = 0.8 * Math.sin(this._time * 0.7);
        s.ship.mirror.translation_y = -heave * this._k * 0.5;
    }

    _drive(t, dt) {
        const stop = TRACK - t.long - 8, away = -t.long - 40;
        t.wait -= dt;
        if (t.phase === 'away' && t.wait <= 0) {
            t.phase = 'come';
        } else if (t.phase === 'halt' && t.wait <= 0) {
            t.phase = 'leave';
            this._tell('train', ...this.place(t.x + t.long / 2, PLACES.train[1] - 100));
        }
        t.train.visible = t.phase !== 'away';
        let speed = 0;
        if (t.phase === 'come') {
            speed = Math.min(75, 6 + (stop - t.x) * 0.45);
            t.x += speed * dt;
            if (t.x >= stop - 1)
                Object.assign(t, {phase: 'halt', wait: 9});
        } else if (t.phase === 'leave') {
            speed = Math.min(75, 6 + (stop - t.x) * 0.45);
            t.x -= speed * dt;
            if (t.x <= away)
                Object.assign(t, {phase: 'away', wait: rand(50, 120)});
        }
        const [x, y] = this.place(t.x, PLACES.train[1] - 3);
        this.move(t.train, [x, y + (speed > 5 ? 0.35 * Math.sin(this._time * 23) : 0)]);
        if (t.phase !== 'away' && (t.puff -= dt) <= 0) {
            t.puff = speed > 5 ? 0.22 : 0.9;
            this._smoke(...this.place(t.x + t.long - 17, PLACES.train[1] - 50), 0.8);
        }
    }

    _fire(f, dt) {
        if ((f.wait -= dt) <= 0) {
            f.wait = rand(150, 300);
            f.rockets += 9 * f.level;
        }
        f.due -= dt;
        if (f.rockets > 0 && f.due <= 0) {
            f.rockets--;
            f.due = rand(0.25, 1.1) / f.level;
            const [x, y] = this.place(rand(1760, 2560), WATER - 10);
            const top = this._y0 + rand(260, 640) * this._k;
            this._spark({x, y, vx: rand(-14, 14), vy: -(y - top) / 0.95, g: 0, life: 1, size: 20, light: 1, burst: true});
        }
        for (const p of [...this._sky]) {
            p.life -= dt;
            p.vx *= Math.exp(-p.drag * dt);
            p.vy = p.vy * Math.exp(-p.drag * dt) + p.g * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.life <= 0) {
                this._sky.splice(this._sky.indexOf(p), 1);
                p.actor.destroy();
                if (p.burst)
                    this._burst(p.x, p.y);
                continue;
            }
            p.actor.translation_x = p.x - p.size / 2;
            p.actor.translation_y = p.y - p.size / 2;
            p.actor.opacity = 255 * Math.min(1, p.life * 1.6) * (p.burst ? 1 : 0.75 + 0.25 * Math.sin(p.life * 40));
        }
        return this._sky.length > 0 || f.rockets > 0;
    }

    _spark({light, size, drag = 0, ...rest}) {
        const actor = new Clutter.Actor({content: this._tex.lights[light], width: size, height: size, opacity: 0});
        this._layers.fireworks.add_child(actor);
        this._sky.push({actor, size, drag, burst: false, ...rest});
    }

    _burst(x, y) {
        const colours = [pick([0, 1, 2, 3, 4]), pick([0, 1, 2, 3, 4])];
        const count = 34, speed = rand(170, 270) * this._k / 0.6;
        for (let i = 0; i < count; i++) {
            const a = i * TAU / count, ring = i % 2 ? 1 : 0.55;
            this._spark({
                x, y, vx: Math.cos(a) * speed * ring, vy: Math.sin(a) * speed * ring,
                g: 42, drag: 1.7, life: rand(1.1, 1.8), size: rand(15, 25), light: colours[i % 2],
            });
        }
    }
}
