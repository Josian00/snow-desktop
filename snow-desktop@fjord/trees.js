// SPDX-License-Identifier: GPL-2.0-or-later
// The Christmas trees in the foreground: moving, resizing, and their styles.
import Cairo from 'cairo';
import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {ellipse, line} from './wardrobe.js';

// ---- Things you may want to tweak ----
// Default trees: position across the screen (0 to 1) and height in px.
const TREES = [{at: 0.08, size: 330}, {at: 0.19, size: 215}, {at: 0.76, size: 280}];
export const MAX_TREES = 12;
const SMALLEST = 120, BIGGEST = 620;    // height in px
const PLANTED = 270;                    // height of a new tree
// --------------------------------------

const TAU = 2 * Math.PI;
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const RATIO = 0.7;          // width / height
const GROUND = 56;          // fixed ground level, px above the screen bottom
const TRUNK = 0.11;         // trunk showing above that, as a share of the size

const ink = (cr, hex, a = 1) => cr.setSourceRGBA(...[1, 3, 5].map(i =>
    parseInt(hex.slice(i, i + 2), 16) / 255), a);

function dot(cr, hex, x, y, r, a = 1) {
    ink(cr, hex, a);
    ellipse(cr, x, y, r, r);
    cr.fill();
}

// ---- The drawings: 1 unit high, x = 0 is the trunk. ----

const tiers = narrow => Array.from({length: 5}, (_, i) => ({
    half: (0.31 - i * 0.053) * narrow,
    bottom: 0.93 - i * 0.155,
    top: 0.63 - i * 0.14,
}));

function garlandPoint(tier, t) {    // t from -1 to 1
    return [t * tier.half * 0.56,
        tier.bottom - 0.066 + 0.036 * (1 - t * t) + 0.012 * t];
}

function drawStar(cr, hex, y = 0.06) {
    ink(cr, hex);
    for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.02 : 0.047, a = -Math.PI / 2 + i * Math.PI / 5;
        cr.lineTo(r * Math.cos(a), y + r * Math.sin(a));
    }
    cr.closePath();
    cr.fill();
}

// The trunk runs down to the screen edge, so digging only uncovers more.
function drawTrunk(cr, foot, [light, dark], from = 0.85) {
    const bark = new Cairo.LinearGradient(-0.05, 0, 0.05, 0);
    for (const [at, hex] of [[0, light], [1, dark]])
        bark.addColorStopRGBA(at, ...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), 1);
    cr.setSource(bark);
    cr.moveTo(-0.036, from);
    cr.lineTo(0.036, from);
    cr.lineTo(0.05, foot);
    cr.lineTo(-0.05, foot);
    cr.closePath();
    cr.fill();
}

function drawSpruce(cr, foot, {shape, leaf, snow, bark = ['#80522f', '#402414'], deep = false, canes = false,
    cable = '#f2cc66', balls = ['#d11f29', '#f2bf40', '#4073d9'], star = '#ffd44d'}) {
    drawTrunk(cr, foot, bark);
    if (canes) {            // a striped stick
        cr.save();
        cr.rectangle(-0.05, 0.85, 0.1, foot);
        cr.clip();
        ink(cr, '#d23a48');
        for (let y = 0.86; y < foot + 0.1; y += 0.05)
            line(cr, 0.018, [-0.06, y + 0.03], [0.06, y - 0.03]);
        cr.restore();
    } else {
        ink(cr, '#2b170d', 0.5);
        for (const x of [-0.018, 0.004, 0.023])
            line(cr, 0.004, [x, 0.96], [x * 1.3, foot]);
    }
    const all = new Cairo.LinearGradient(-0.1, 0.95, 0.12, 0.05);   // for leaves that change up the tree
    for (const tier of shape) {
        const {half, bottom, top} = tier;
        const mid = (top + bottom) / 2;
        const scallops = 6, step = 2 * half / scallops;
        const outline = () => {
            cr.moveTo(0, top);
            cr.curveTo(half * 0.18, mid, half * 0.55, bottom - 0.06, half, bottom);
            for (let i = 0; i < scallops; i++) {
                const x = half - i * step;
                cr.curveTo(x - step * 0.25, bottom + 0.03, x - step * 0.75, bottom + 0.03,
                    x - step, bottom);
            }
            cr.curveTo(-half * 0.55, bottom - 0.06, -half * 0.18, mid, 0, top);
            cr.closePath();
        };
        const g = leaf.length > 3 ? all : new Cairo.LinearGradient(-half, top, half * 0.7, bottom + 0.03);
        leaf.forEach((hex, i) => g.addColorStopRGBA(leaf.length > 3 ? i / (leaf.length - 1) : [0, 0.55, 1][i],
            ...[1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255), 1));
        outline();
        cr.setSource(g);
        cr.fill();
        if (leaf.length > 3) {      // some shade under the tier above
            const s = new Cairo.LinearGradient(0, top, 0, bottom);
            s.addColorStopRGBA(0, 0.03, 0.05, 0.12, 0.5);
            s.addColorStopRGBA(1, 0.03, 0.05, 0.12, 0);
            outline();
            cr.setSource(s);
            cr.fill();
        }

        ink(cr, snow, 0.95);
        if (deep) {                 // thick snow with ragged edges
            cr.moveTo(0, top + 0.06);
            cr.curveTo(half * 0.2, mid, half * 0.6, bottom - 0.06, half * 0.99, bottom - 0.002);
            const n = 7;
            for (let i = 0; i < n; i++) {
                const a = half * (0.99 - 1.98 * i / n), b = half * (0.99 - 1.98 * (i + 1) / n);
                const drop = (i % 2 ? 0.075 : 0.035) - 0.03 * Math.abs(a + b) / half;
                cr.curveTo(a, bottom - drop, b, bottom - drop, b, i === n - 1 ? bottom - 0.002 : bottom - 0.085);
            }
            cr.curveTo(-half * 0.6, bottom - 0.06, -half * 0.2, mid, 0, top + 0.06);
            cr.fill();
        } else {                    // only on the branch tips
            for (const s of [-1, 1]) {
                cr.moveTo(s * half * 1.01, bottom + 0.004);
                cr.curveTo(s * half * 0.75, bottom - 0.05, s * half * 0.55, bottom - 0.075,
                    s * half * 0.4, bottom - 0.115);
                cr.curveTo(s * half * 0.48, bottom - 0.055, s * half * 0.62, bottom - 0.03,
                    s * half * 0.72, bottom - 0.022);
                cr.curveTo(s * half * 0.82, bottom - 0.002, s * half * 0.9, bottom - 0.004,
                    s * half * 1.01, bottom + 0.004);
                cr.fill();
            }
        }

        ink(cr, cable, 0.75);
        cr.setLineWidth(0.006);
        cr.moveTo(...garlandPoint(tier, -1));
        for (let t = -0.8; t <= 1.01; t += 0.2)
            cr.lineTo(...garlandPoint(tier, t));
        cr.stroke();
    }

    [[0, -0.45], [0, 0.4], [1, -0.05], [1, 0.75], [2, -0.6], [2, 0.3], [3, -0.1]].forEach(([i, t], n) => {
        const x = t * shape[i].half * 0.8, y = shape[i].bottom + 0.012;
        if (canes) {
            for (const [hex, dash] of [['#f4f1ee', []], ['#d23a48', [0.012, 0.012]]]) {
                ink(cr, hex);
                cr.setLineWidth(0.013);
                cr.setLineCap(0);
                cr.setDash(dash, 0);
                cr.moveTo(x, y + 0.045);
                cr.lineTo(x, y);
                cr.curveTo(x, y - 0.026, x + 0.03, y - 0.026, x + 0.03, y);
                cr.stroke();
            }
            cr.setDash([], 0);
            cr.setLineCap(1);
            return;
        }
        dot(cr, balls[n % balls.length], x, y, 0.02);
        dot(cr, '#ffffff', x - 0.006, y - 0.007, 0.005, 0.7);
    });
    drawStar(cr, star);
}

// Branches of the birch: [from, to, width], always the same ones.
const BRANCHES = (() => {
    let seed = 11;
    const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const list = [], tips = [];
    const grow = (x, y, angle, length, width, depth) => {
        const x1 = x + Math.sin(angle) * length, y1 = y - Math.cos(angle) * length;
        list.push([[x, y], [x1, y1], width]);
        if (!depth) {
            tips.push([x1, y1]);
            return;
        }
        for (const s of [-1, 1])
            grow(x1, y1, angle * 1.05 + s * (0.2 + 0.25 * next()), length * (0.6 + 0.2 * next()), width * 0.6, depth - 1);
    };
    for (let i = 0; i < 9; i++) {
        const y = 0.66 - i * 0.056;
        grow(0, y, (i % 2 ? 1 : -1) * (1.02 - i * 0.055), 0.125 - i * 0.008, 0.011 - i * 0.0005, 2);
    }
    return {list, tips};
})();

function drawBirch(cr, foot) {
    ink(cr, '#cfd6da');
    cr.moveTo(-0.004, 0.1);
    cr.lineTo(0.004, 0.1);
    cr.lineTo(0.034, foot);
    cr.lineTo(-0.034, foot);
    cr.closePath();
    cr.fill();
    ink(cr, '#7f8c96', 0.6);
    cr.moveTo(0.001, 0.1);
    cr.lineTo(0.004, 0.1);
    cr.lineTo(0.034, foot);
    cr.lineTo(0.012, foot);
    cr.closePath();
    cr.fill();
    ink(cr, '#2a2f36');
    for (let i = 0; i < 15; i++) {
        const y = 0.3 + i * 0.055, w = 0.004 + 0.026 * (y - 0.1), s = i % 2 ? 1 : -1;
        line(cr, 0.008, [s * w, y], [s * w * (0.1 + 0.5 * (i % 3) / 2), y + 0.004]);
    }
    for (const [a, b, width] of BRANCHES.list) {
        ink(cr, width > 0.008 ? '#aeb8be' : '#6d5a52');
        line(cr, width, a, b);
        ink(cr, '#c6d5e0', 0.75);           // a little snow on top
        line(cr, width * 0.5, [a[0], a[1] - width * 0.5], [b[0], b[1] - width * 0.5]);
    }
    drawStar(cr, '#ffd44d');
}

// Leaves of the palm: direction and length
const FRONDS = [[-1.5, 0.3], [-1.05, 0.33], [-0.5, 0.27], [0.12, 0.22], [0.62, 0.29], [1.12, 0.33], [1.55, 0.3], [-1.95, 0.24], [1.98, 0.24]];
const frondPoint = ([angle, length], t) => [
    0.03 + Math.sin(angle) * length * t,
    0.24 - Math.cos(angle) * length * t * 0.62 + 0.2 * t * t * Math.abs(Math.sin(angle))];
const palmX = y => 0.03 * Math.sin((1.06 - y) * 2.1) + 0.008;

function drawPalm(cr, foot) {
    for (let y = foot; y > 0.24; y -= 0.032) {
        const w = 0.026 + 0.02 * (y - 0.24);
        ink(cr, '#5b3d26');
        cr.moveTo(palmX(y) - w, y);
        cr.lineTo(palmX(y - 0.034) - w * 0.8, y - 0.034);
        cr.lineTo(palmX(y - 0.034) + w * 0.8, y - 0.034);
        cr.lineTo(palmX(y) + w, y);
        cr.closePath();
        cr.fill();
        ink(cr, '#8f6640');
        line(cr, 0.007, [palmX(y) - w, y], [palmX(y) + w * 0.3, y]);
    }
    FRONDS.forEach((f, n) => {
        const points = Array.from({length: 11}, (_, i) => frondPoint(f, i / 10));
        ink(cr, n % 2 ? '#1f7346' : '#175a38');
        points.slice(1).forEach(([x, y], i) => {
            const t = (i + 1) / 10, long = 0.085 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.18));
            for (const s of [-1, 1])
                line(cr, 0.013, [x, y], [x + Math.sign(f[0]) * long * 0.45, y + (s > 0 ? long : -long * 0.35)]);
        });
        ink(cr, '#38a06a');
        line(cr, 0.009, ...points);
        ink(cr, '#d5e2ec', 0.85);
        line(cr, 0.008, ...points.slice(3, 8).map(([x, y]) => [x, y - 0.007]));
    });
    for (const [x, y] of [[0.0, 0.27], [0.055, 0.275], [0.028, 0.295]]) {
        dot(cr, '#4b2f1c', x, y, 0.026);
        dot(cr, '#8a6140', x - 0.008, y - 0.009, 0.008);
    }
    cr.save();
    cr.translate(0.03, 0);
    drawStar(cr, '#ffd44d');
    cr.restore();
}

// ---- The styles. Names and prices are in game.js. ----

const spruce = (look, shape = tiers(1)) => ({
    draw: (cr, foot) => drawSpruce(cr, foot, {shape, ...look}),
    points: shape.flatMap((tier, i) => {
        const n = 6 - i;
        return Array.from({length: n}, (_, k) => garlandPoint(tier, n === 1 ? 0 : -0.94 + 1.88 * k / (n - 1)));
    }),
    covers: down => (down < 0.96 ? (0.03 + 0.3 * down) * shape[0].half / 0.31 : 0.05),
});
const GREEN = ['#33854f', '#175c36', '#0a3824'];

// lights: which of textures.lights they use
const STYLES = {
    classic: {...spruce({leaf: GREEN, snow: '#b3c9e0'}), lights: [0, 1, 2, 3, 4]},
    slim: {...spruce({leaf: ['#2b6d57', '#134a3d', '#0a2e29'], snow: '#b3c9e0', balls: ['#e8edf0', '#d11f29']}, tiers(0.62)), lights: [1]},
    snowy: {...spruce({leaf: ['#2c6b4a', '#14492f', '#0a2f20'], snow: '#bccde0', deep: true}), lights: [1, 0]},
    birch: {
        draw: drawBirch, points: BRANCHES.tips.filter((_, i) => i % 2 === 0), lights: [1, 1, 5],
        covers: down => (down < 0.8 ? 0.05 + 0.24 * Math.min(1, down * 2) : 0.05),
    },
    silver: {
        ...spruce({leaf: ['#c3d5e4', '#8fa9c0', '#566f8c'], snow: '#eef5fb', bark: ['#7d8894', '#3f4954'],
            cable: '#dfe9f2', balls: ['#3f6fd1', '#e9f1f8', '#7fb2ea'], star: '#eaf4ff'}), lights: [3, 5],
    },
    candy: {
        ...spruce({leaf: ['#f7b3cf', '#e07ba8', '#a8487a'], snow: '#fff4f8', bark: ['#f4eeee', '#cfc3c8'],
            canes: true, cable: '#ffffff', star: '#ffffff'}), lights: [4, 5, 0],
    },
    palm: {
        draw: drawPalm, lights: [2, 4, 1, 3, 0],
        points: [...FRONDS.flatMap(f => [0.45, 0.72, 0.97].map(t => frondPoint(f, t))),
            ...[0.42, 0.55, 0.68, 0.81, 0.94].map((y, i) => [palmX(y) + (i % 2 ? 0.02 : -0.02), y])],
        covers: down => (down < 0.5 ? 0.33 : 0.07), top: 0.03,
    },
    gold: {
        ...spruce({leaf: ['#ffdf86', '#d99e2c', '#7d5210'], snow: '#fff3cf', bark: ['#8a6320', '#4a3210'],
            cable: '#fff0b8', balls: ['#fff6da', '#b3202c', '#fff6da'], star: '#fff3c4'}), lights: [1, 5],
    },
    aurora: {
        ...spruce({leaf: ['#1d7a68', '#2fd48c', '#33b5cf', '#7a5cf0', '#d45fd8'], snow: '#d9f2ff',
            bark: ['#4d5a78', '#232c44'], cable: '#c9fff0', balls: ['#9bffd8', '#c7b0ff', '#ff9fe0'], star: '#e6fff6'}),
        lights: [2, 3, 4],
    },
};

// For the shop: a whole tree with its lights in w x h.
export function paintTree(cr, style, w, h) {
    const s = STYLES[style], k = h / 1.13;
    cr.translate(w / 2, h * 0.02);
    cr.scale(k, k);
    cr.setLineCap(1);
    s.draw(cr, 1.1);
    const hex = ['#ff5a4d', '#ffd24a', '#5fe07f', '#6ea8ff', '#ff7fd0', '#eef4ff'];
    s.points.forEach(([x, y], i) => {
        dot(cr, hex[s.lights[i % s.lights.length]], x, y, 0.026, 0.3);
        dot(cr, hex[s.lights[i % s.lights.length]], x, y, 0.012);
    });
}

export class Trees {
    // listen(actor) connects the mouse; dropped(tree) is called before one goes.
    constructor(layer, width, height, textures, saved, listen, dropped) {
        Object.assign(this, {_layer: layer, _w: width, _h: height, _tex: textures, _listen: listen, _dropped: dropped});
        this._time = 0;
        this._due = 0;
        this._glows = null;
        this.dancing = false;       // the reward for all ornaments
        this.trees = [];
        const list = Array.isArray(saved) &&
            saved.every(t => Number.isFinite(t?.at) && Number.isFinite(t?.size)) ? saved : TREES;
        list.slice(0, MAX_TREES).forEach(t => this.add(t));
    }

    add({at, size, style}) {
        const tree = {
            actor: new Clutter.Actor({reactive: true}), lights: [], glow: null, x: at * this._w,
            size: clamp(size, SMALLEST, BIGGEST), style: style in STYLES ? style : 'classic',
        };
        this._layer.add_child(tree.actor);
        this._listen(tree.actor);
        this.trees.push(tree);
        this._addGlow(tree);
        this._build(tree);
        return tree;
    }

    // A new one, where there's the most room.
    plant(style) {
        if (this.trees.length >= MAX_TREES)
            return null;
        const taken = [0, ...this.trees.map(t => t.x / this._w).sort((a, b) => a - b), 1];
        let at = 0.5, room = 0;
        for (let i = 1; i < taken.length; i++) {
            // The screen edges only count half.
            const edge = i === 1 || i === taken.length - 1;
            const gap = (taken[i] - taken[i - 1]) * (edge ? 1.5 : 1);
            if (gap > room) {
                room = gap;
                at = i === 1 ? taken[1] * 0.4 : edge ? 1 - (1 - taken[i - 1]) * 0.4 : (taken[i] + taken[i - 1]) / 2;
            }
        }
        return this.add({at: this.trees.length ? at : 0.5, size: PLANTED, style});
    }

    remove(tree) {
        const i = this.trees.indexOf(tree);
        if (i < 0)
            return;
        this._dropped(tree);
        this.trees.splice(i, 1);
        tree.glow?.destroy();
        tree.actor.destroy();
    }

    resize(tree, size) {
        size = clamp(size, SMALLEST, BIGGEST);
        if (size === tree.size)
            return;
        tree.size = size;
        this._build(tree);
    }

    // Draws the tree at its size and puts the lights on it.
    _build(tree) {
        const {actor, size} = tree, look = STYLES[tree.style];
        const w = size * RATIO, tall = GROUND + size * (0.955 + TRUNK);
        actor.destroy_all_children();
        actor.set_size(w, tall);
        actor.translation_y = this._h - tall;
        const art = new St.DrawingArea({width: w, height: tall});
        art.connect('repaint', a => {
            const cr = a.get_context();
            const [sw, sh] = a.get_surface_size(), scale = sw / RATIO;
            cr.translate(sw / 2, 0);
            cr.scale(scale, scale);
            cr.setLineCap(1);
            look.draw(cr, sh / scale);
            cr.$dispose();
        });
        actor.add_child(art);

        tree.lights = [];
        const addLight = (x, y, glow, colour, rate) => {
            const light = new Clutter.Actor({
                content: this._tex.lights[colour], width: glow, height: glow,
                x: w / 2 + x * size - glow / 2, y: y * size - glow / 2,
            });
            actor.add_child(light);
            tree.lights.push({actor: light, phase: rand(0, TAU), rate, x, y, colour});
        };
        look.points.forEach(([x, y], i) =>
            addLight(x, y, size * 0.15, look.lights[i % look.lights.length], rand(1.2, 3)));
        addLight(look.top ?? 0, 0.06, size * 0.3, tree.style === 'silver' ? 5 : 1, 1.1);
        tree.glow?.set_size(size * 1.5, 120);
        this.move(tree, tree.x);
    }

    // Warm light on the snow at the foot of each tree, in a layer above it.
    addGlow(layer) {
        this._glows = layer;
        for (const tree of this.trees) {
            this._addGlow(tree);
            this.move(tree, tree.x);
        }
    }

    _addGlow(tree) {
        if (!this._glows)
            return;
        tree.glow = new Clutter.Actor({content: this._tex.pool, width: tree.size * 1.5, height: 120});
        tree.glow.translation_y = this._h - GROUND - 120 * 0.42;
        this._glows.add_child(tree.glow);
    }

    // The tree at this point, if any (not its whole box, so the corners stay free).
    at(x, y) {
        return this.trees.findLast(t => {
            const down = (y - t.actor.translation_y) / t.size;
            return down > 0 && down < 1.1 && Math.abs(x - t.x) < STYLES[t.style].covers(down) * t.size;
        }) ?? null;
    }

    move(tree, x) {
        tree.x = clamp(x, 0, this._w);
        tree.actor.translation_x = tree.x - tree.size * RATIO / 2;
        if (tree.glow)
            tree.glow.translation_x = tree.x - tree.size * 0.75;
    }

    step(dt) {
        this._time += dt;
        // Twinkling doesn't need the full frame rate.
        this._due += dt;
        if (this._due < 0.06)
            return;
        this._due = 0;
        for (const t of this.trees) {
            t.glow.opacity = 225 + 30 * Math.sin(this._time * 0.9 + t.size);
            const palette = STYLES[t.style].lights;
            for (const l of t.lights) {
                if (!this.dancing) {
                    l.actor.opacity = 165 + 90 * Math.sin(this._time * l.rate + l.phase);
                    continue;
                }
                // Waves of light and colour running up the tree and around it
                const wave = this._time * 2.4 + l.y * 9 + (Math.floor(this._time / 9) % 2 ? l.x * 9 : 0);
                l.actor.opacity = 150 + 105 * Math.sin(wave);
                if (l !== t.lights.at(-1)) {
                    const shift = palette.indexOf(l.colour) + Math.floor((wave + Math.PI / 2) / TAU);
                    l.actor.content = this._tex.lights[palette[(shift % palette.length + palette.length) % palette.length]];
                }
            }
        }
    }

    serialize() {
        return this.trees.map(t => ({at: t.x / this._w, size: Math.round(t.size), style: t.style}));
    }
}
