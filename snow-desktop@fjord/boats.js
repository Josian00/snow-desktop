// SPDX-License-Identifier: GPL-2.0-or-later
// The angler's boats and their paint. Names and prices are in game.js.
import Cairo from 'cairo';

const mix = (a, b, t) => a + (b - a) * t;

export const rgb = (cr, hex, a = 1) => cr.setSourceRGBA(...[1, 3, 5].map(i =>
    parseInt(hex.slice(i, i + 2), 16) / 255), a);

export function blob(cr, hex, x, y, rx, ry, angle = 0) {
    cr.save();
    cr.translate(x, y);
    cr.rotate(angle);
    cr.scale(rx, ry);
    cr.newSubPath();
    cr.arc(0, 0, 1, 0, 2 * Math.PI);
    cr.restore();
    rgb(cr, hex);
    cr.fill();
}

export function stroke(cr, hex, width, ...points) {
    rgb(cr, hex);
    cr.setLineWidth(width);
    points.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.stroke();
}

export function shape(cr, hex, ...points) {
    rgb(cr, hex);
    points.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.closePath();
    cr.fill();
}

function shine(cr, hex, x, y, radius, a) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const g = new Cairo.RadialGradient(x, y, 0, x, y, radius);
    g.addColorStopRGBA(0, ...c, a);
    g.addColorStopRGBA(1, ...c, 0);
    cr.setSource(g);
    cr.rectangle(x - radius, y - radius, radius * 2, radius * 2);
    cr.fill();
}

// Everything is in boat units; (0, 0) is the middle of the boat at the
// waterline, the angler sits at 6 and the cat at -45.
// planks: from the rim down. line: between them. rim: the top edge.
const PAINTS = {
    wood: {rim: '#a37a4c', line: '#2a1a12'},
    red: {planks: ['#b3303a', '#dfe4e6', '#a32a34', '#6d1c24'], rim: '#e9edef', line: '#4d151b', sail: '#b3303a'},
    blue: {planks: ['#2f6d8f', '#dbe5ea', '#275c7b', '#183c52'], rim: '#e9edef', line: '#12303f', sail: '#2f6d8f'},
    pink: {planks: ['#e58fb0', '#f6d3df', '#d9749a', '#94466a'], rim: '#fff0f5', line: '#7c3a58', sail: '#e07ba8'},
    viking: {planks: ['#54331f', '#472a19', '#3a2114', '#28160d'], rim: '#d9a93a', line: '#1a0e08', sail: '#a3303a'},
    rose: {planks: ['#1f4a4f', '#1f4a4f', '#1a3e43', '#12292d'], rim: '#d9a93a', line: '#0e2326', sail: '#c9803a'},
    lights: {planks: ['#2b3a55', '#243149', '#1d283c', '#141c2b'], rim: '#8494b5', line: '#10161f', sail: '#3a5080'},
    gold: {planks: ['#f0c04a', '#d9a032', '#b57d20', '#7f5414'], rim: '#fff0b8', line: '#5f3d0c', sail: '#d9a032'},
};
const NATURAL = {
    row: ['#6e4a2d', '#5c3c25', '#4a2f1e', '#38241a'],
    sail: ['#8a5c36', '#744b2b', '#5c3a21', '#432917'],
    swan: ['#eef3f6', '#dfe8ed', '#c3d2da', '#93a7b2'],
    cutter: ['#e4e9ea', '#24506e', '#1f435c', '#8e252e'],
};
const LIGHTS = ['#ff5a4d', '#ffd24a', '#5fe07f', '#6ea8ff', '#ff7fd0'];

// The edge of the hull at t (-1 to 1), sunk by a share of its height.
const HULLS = {
    row: (t, sink) => {
        const up = Math.abs(t) ** 3.2;
        return [100 * t * (1 - 0.12 * sink), -22 - 22 * up + sink * (25 + 20 * up)];
    },
    sail: (t, sink) => {
        const up = t > 0 ? 24 * t ** 2.6 : 10 * Math.abs(t) ** 3;
        return [(t > 0 ? 112 : 102) * t * (1 - (t > 0 ? 0.2 : 0.06) * sink), -23 - up + sink * (26 + up * 0.92)];
    },
    swan: (t, sink) => {
        const up = t < 0 ? 26 * Math.abs(t) ** 2.4 : 8 * t ** 3;
        return [(t > 0 ? 92 : 108) * t * (1 - 0.2 * sink * Math.abs(t)), -23 - up + sink * (27 + up * 0.6)];
    },
    cutter: (t, sink) => {
        const up = t > 0 ? 30 * t ** 2.2 : 5 * t * t;
        return [(t > 0 ? 122 : 124) * t * (1 - (t > 0 ? 0.17 : 0.04) * sink), -25 - up + sink * (28 + up * 0.96)];
    },
};

// How far the speech bubbles have to be above the waterline
export const BUBBLE_HEIGHT = {row: 152, sail: 212, swan: 152, cutter: 176};

function drawLantern(cr) {
    stroke(cr, '#3b2a1e', 3.4, [-84, -22], [-86, -84], [-74, -88]);
    stroke(cr, '#2a2020', 1.6, [-74, -88], [-74, -80]);
    shape(cr, '#ffd173', [-80, -80], [-68, -80], [-66, -62], [-82, -62]);
    stroke(cr, '#2a2020', 2, [-80, -80], [-68, -80], [-66, -62], [-82, -62], [-80, -80]);
}

function drawSails(cr, paint) {
    const colour = PAINTS[paint].sail ?? '#a3303a';
    stroke(cr, '#4b3626', 4, [-20, -20], [-20, -200]);
    const sail = (...points) => {
        cr.save();
        points.forEach((p, i) => i ? cr.curveTo(...p) : cr.moveTo(...p));
        cr.closePath();
        cr.clip();
        rgb(cr, '#cfd3cf');
        cr.paint();
        for (let y = -196; y < -40; y += 30) {
            rgb(cr, colour);
            cr.rectangle(-140, y, 300, 14);
            cr.fill();
        }
        const g = new Cairo.LinearGradient(-105, 0, 80, 0);
        g.addColorStopRGBA(0, 0.03, 0.06, 0.12, 0.45);
        g.addColorStopRGBA(0.45, 0.03, 0.06, 0.12, 0.12);
        g.addColorStopRGBA(1, 0.03, 0.06, 0.12, 0.42);
        cr.setSource(g);
        cr.paint();
        cr.restore();
    };
    sail([-23, -194], [-50, -170, -92, -130, -104, -100], [-80, -94, -50, -95, -23, -98]);
    sail([-16, -186], [8, -150, 50, -100, 96, -50], [60, -72, 15, -92, -16, -104]);
    stroke(cr, '#4b3626', 3.4, [-20, -97], [-108, -98]);
    shape(cr, colour, [-20, -200], [-46, -193], [-20, -187]);
}

function drawWheelhouse(cr, paint) {
    const roof = paint === 'wood' ? '#8e252e' : PAINTS[paint].planks[0];
    shape(cr, '#dfe4e4', [-120, -24], [-118, -92], [-64, -92], [-62, -24]);
    shape(cr, '#b4bec2', [-120, -24], [-118, -92], [-110, -92], [-111, -24]);
    shape(cr, roof, [-125, -91], [-120, -101], [-62, -101], [-56, -91]);
    for (const [x, w] of [[-106, 17], [-84, 17]]) {
        shape(cr, '#39434b', [x - 1.6, -83], [x + w + 1.6, -83], [x + w + 1.6, -60], [x - 1.6, -60]);
        shape(cr, '#ffd173', [x, -81.5], [x + w, -81.5], [x + w, -61.5], [x, -61.5]);
        shape(cr, '#fff0c0', [x + 2, -79], [x + w - 6, -79], [x + 4, -66], [x + 2, -66]);
    }
    blob(cr, '#c8323c', -86, -43, 8.5, 8.5);        // a lifebelt
    blob(cr, '#f0f2f2', -86, -43, 6.6, 6.6);
    blob(cr, '#b4bec2', -86, -43, 4, 4);
    // Mast and a string of lights down to the bow
    stroke(cr, '#39434b', 3, [-91, -100], [-91, -166]);
    stroke(cr, '#39434b', 1.6, [-102, -152], [-80, -152]);
    const at = t => [mix(-91, 114, t), mix(-164, -56, t) + 34 * Math.sin(Math.PI * t) * (0.55 - 0.4 * t)];
    stroke(cr, '#222a31', 1, ...Array.from({length: 21}, (_, i) => at(i / 20)));
    for (let i = 1; i < 14; i++) {
        const [x, y] = at(i / 14);
        shine(cr, '#ffc65c', x, y + 2, 7, 0.6);
        blob(cr, '#ffe9a8', x, y + 2, 1.8, 2.1);
    }
}

function drawSwanNeck(cr, paint) {
    const white = paint === 'wood' ? '#eef3f6' : PAINTS[paint].planks[0];
    rgb(cr, white);
    cr.setLineWidth(15);
    cr.moveTo(76, -22);
    cr.curveTo(118, -40, 66, -70, 92, -98);
    cr.stroke();
    blob(cr, white, 96, -101, 12, 10);
    shape(cr, '#e8843a', [104, -106], [122, -97], [104, -94]);
    shape(cr, '#1b1c22', [101, -107], [108, -104], [104, -96], [100, -99]);
    blob(cr, '#1b1c22', 98, -104, 1.9, 1.9);
    // and a small crown
    shape(cr, '#f0c14b', [86, -109], [83, -121], [90, -115], [95, -124], [99, -115], [106, -119], [103, -109]);
}

// What's behind the angler and the cat.
export function drawBehind(cr, boat, paint) {
    if (boat === 'sail')
        drawSails(cr, paint);
    if (boat === 'cutter')
        drawWheelhouse(cr, paint);
    else
        drawLantern(cr);
    if (boat === 'swan') {          // tail feathers
        const c = paint === 'wood' ? ['#dfe8ed', '#eef3f6'] : PAINTS[paint].planks;
        [[-122, -72], [-112, -80], [-98, -76]].forEach(([x, y], i) =>
            shape(cr, c[i % 2], [-104 + i * 8, -26], [x, y], [-78 + i * 10, -26]));
    }
}

// The hull hides their feet. blink switches the lights over.
export function drawHull(cr, boat, paint, blink) {
    const edge = HULLS[boat], look = PAINTS[paint];
    const planks = look.planks ?? NATURAL[boat];
    if (boat === 'swan')
        drawSwanNeck(cr, paint);
    const ts = Array.from({length: 33}, (_, i) => i / 16 - 1);
    planks.forEach((colour, k) => {
        const lower = ts.map(t => edge(t, (k + 1) / 4));
        shape(cr, colour, ...ts.map(t => edge(t, k / 4)), ...[...lower].reverse());
        stroke(cr, boat === 'swan' && !look.planks ? '#a9bbc5' : look.line, 1.1, ...lower);
    });
    stroke(cr, boat === 'cutter' && !look.planks ? '#8e252e' : look.rim, 3.6, ...ts.map(t => edge(t, 0)));

    if (boat === 'swan') {          // folded wings
        for (const [x, w] of [[-48, 44], [-30, 34], [-14, 24]]) {
            rgb(cr, planks[x === -30 ? 1 : 0]);
            cr.moveTo(x + w, -17);
            cr.curveTo(x + w * 0.5, 6, x - w * 0.4, -2, x - w * 0.8, -20);
            cr.curveTo(x - w * 0.2, -10, x + w * 0.4, -20, x + w, -17);
            cr.fill();
        }
    } else if (boat === 'cutter') {
        for (const x of [-52, 20, 62]) {        // fenders
            stroke(cr, '#d9dfe0', 1.2, [x, -25], [x, -14]);
            blob(cr, '#e07b2c', x, -9, 4.4, 6);
        }
    } else {
        stroke(cr, '#8a6640', 3.4, [-18, -27], [-62, -4]);      // the oar
        shape(cr, '#8a6640', [-58, -9], [-80, 0], [-78, 5], [-56, -3]);
    }

    const along = (n, sink, paintOne) => {
        for (let i = 0; i < n; i++) {
            const t = mix(-0.86, 0.86, i / (n - 1));
            paintOne(...edge(t, sink), i);
        }
    };
    if (paint === 'viking') {
        along(7, 0.36, (x, y, i) => {
            blob(cr, '#1a0e08', x, y, 10, 10);
            blob(cr, ['#a3303a', '#d9a93a', '#2f6d8f', '#cfc6b4'][i % 4], x, y, 8.4, 8.4);
            stroke(cr, '#1a0e08', 1.2, [x - 8, y], [x + 8, y]);
            blob(cr, '#c9ced2', x, y, 2.6, 2.6);
        });
    } else if (paint === 'rose') {              // rosemaling, as on old chests
        along(8, 0.3, (x, y, i) => {
            rgb(cr, '#d9a93a');
            cr.setLineWidth(1.5);
            cr.moveTo(x - 12, y + 3);
            cr.curveTo(x - 6, y - 8, x + 5, y + 9, x + 12, y - 2);
            cr.stroke();
            for (let k = 0; k < 5; k++) {
                const a = k * 2 * Math.PI / 5 + i;
                blob(cr, i % 2 ? '#e8e2d2' : '#c8433f', x + 3.4 * Math.cos(a), y + 3.4 * Math.sin(a), 2.5, 2.5);
            }
            blob(cr, '#f0c14b', x, y, 1.9, 1.9);
        });
    } else if (paint === 'lights') {
        along(13, 0.12, (x, y, i) => {
            const on = (i + (blink ? 1 : 0)) % 2 === 0, hex = LIGHTS[i % 5];
            shine(cr, hex, x, y + 1, on ? 13 : 7, on ? 0.85 : 0.35);
            blob(cr, on ? '#fffbe8' : hex, x, y + 1, 2.2, 2.2);
        });
    } else if (paint === 'gold') {
        along(5, 0.3, (x, y, i) => {
            const q = (i + (blink ? 1 : 0)) % 2 ? 5.5 : 2.5;
            shape(cr, '#fffbe2', [x - q, y], [x - q * 0.2, y - q * 0.2], [x, y - q], [x + q * 0.2, y - q * 0.2],
                [x + q, y], [x + q * 0.2, y + q * 0.2], [x, y + q], [x - q * 0.2, y + q * 0.2]);
        });
    }
}

export const blinks = paint => paint === 'lights' || paint === 'gold';

// For the shop: an empty boat in w x h.
export function paintBoat(cr, boat, paint, w, h) {
    const high = BUBBLE_HEIGHT[boat] + 6, k = Math.min(w / 262, h / high);
    cr.translate(w / 2, h - 7 * k);
    cr.scale(k, k);
    cr.setLineCap(1);
    cr.setLineJoin(1);
    drawBehind(cr, boat, paint);
    drawHull(cr, boat, paint, false);
}
