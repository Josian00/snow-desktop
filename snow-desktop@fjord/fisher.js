// SPDX-License-Identifier: GPL-2.0-or-later
// The angler and his cat in their boat on the lake of the fjord wallpaper.
import Clutter from 'gi://Clutter';
import Cairo from 'cairo';
import St from 'gi://St';

import {BUBBLE_HEIGHT, blinks, blob, drawBehind, drawHull, rgb, shape, stroke} from './boats.js';
import {createBubble} from './christmas.js';
import {drawFish} from './wardrobe.js';

// ---- Things you may want to tweak ----
const BITE_PAUSE = [20, 60];        // seconds between bites
// What bites how often. Names and rarities are in game.js.
const BITES = {
    fish: 20, herring: 14, perch: 13, boot: 12, big: 10, salmon: 8, flounder: 7, bottle: 6,
    puffer: 3.5, lobster: 3, lantern: 2, gold: 1.5,
};
// Better boats: a share of the time between bites, and how much more often
// anything but the common catches bites.
const BOATS = {
    row: {pause: 1, luck: 1}, sail: {pause: 0.75, luck: 1.3},
    swan: {pause: 0.75, luck: 1.8}, cutter: {pause: 0.5, luck: 2.2},
};
const COMMON = ['fish', 'herring', 'perch', 'boot'];
const RELEASED = ['boot', 'bottle', 'gold', 'puffer', 'lantern'];   // the cat gets the rest
const SIZE = 1.2;                   // size of the boat
// Where it floats, in pixels of the 2880 x 1800 wallpaper
const PLACE = {x: 985, y: 1392, width: 2880, height: 1800};
// --------------------------------------

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = list => list[Math.floor(Math.random() * list.length)];
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

// The drawing area in boat units; (0, 0) is the middle of the boat at the waterline.
const LEFT = -132, TOP = -206, WIDE = 317, HIGH = 241;
const DEPTH = 125;                  // height of the reflection
const HAND = [33, -47], CAT = [-42, -44], FLOAT = [154, 4];

function drawHat(cr) {
    shape(cr, '#8e252e', [-2.5, -78], [-1.5, -89], [6, -94], [14, -88], [16.5, -79]);
    stroke(cr, '#c4cdca', 4.4, [-1.5, -79], [15.5, -80]);
    blob(cr, '#c4cdca', 6, -95, 3.8, 3.8);
}

function drawHead(cr, s) {
    blob(cr, '#c99a78', 7, -74, 8.6, 9.4);
    blob(cr, s.cold ? '#d0605a' : '#c99a78', 15.5, -73, 2.6, 2.2);
    shape(cr, '#a8a49c', [0, -73], [3, -62], [11, -60], [16, -68], [10, -70]);
    blob(cr, '#15151a', 11.5, -76, 1.1, 1.3);
    if (s.angry)
        stroke(cr, '#77716a', 1.6, [8.5, -80], [14, -78]);
    if (s.hat)
        drawHat(cr);
    else
        stroke(cr, '#a8a49c', 1.2, [3, -82], [1, -87], [4, -83], [5, -89], [7, -83], [10, -88]);
}

function drawAngler(cr, s) {
    stroke(cr, '#26303b', 11, [6, -28], [27, -31], [32, -14]);
    shape(cr, s.jumper ? '#a92c36' : '#2f5063', [-7, -24], [-7, -52], [-1, -65], [11, -66], [18, -56], [17, -24]);
    for (let k = 0; k < 5; k++)
        blob(cr, '#c4cdca', -4 + k * 4.8, -51, 1.3, 1.3);
    stroke(cr, '#b9c4c2', 1.4, [-7, -46.5], [17, -46.5]);
    drawHead(cr, s);
    if (s.angry) {                  // shaking a fist
        const up = s.beat ? 5 : 0;
        stroke(cr, '#274455', 8, [2, -57], [-13, -66], [-15, -84 - up]);
        blob(cr, '#c99a78', -15, -91 - up, 4.4, 4.4);
    }
}

function drawRod(cr, s) {
    const tip = [mix(150, 96, s.lift) - 12 * s.bend, mix(-92, -128, s.lift) + 34 * s.bend];
    rgb(cr, '#6b4a2c');
    cr.setLineWidth(2.6);
    cr.moveTo(26, -42);
    cr.curveTo(mix(75, 48, s.lift), mix(-78, -90, s.lift), tip[0] - 32, tip[1] - 6 - 14 * s.bend, ...tip);
    cr.stroke();
    const end = [mix(FLOAT[0], 62, s.reel), mix(FLOAT[1], -58, s.reel)];
    cr.setSourceRGBA(0.75, 0.85, 0.86, 0.6);
    cr.setLineWidth(1.1);
    cr.moveTo(...tip);
    cr.lineTo(...end);
    cr.stroke();
    if (s.prey && s.reel > 0.04)
        drawPrey(cr, s.prey, end[0], end[1], Math.PI / 2 + 0.25 * (s.beat ? 1 : -1));
}

export function drawPrey(cr, kind, x, y, angle) {
    cr.save();
    cr.translate(x, y);
    cr.rotate(angle);
    if (kind === 'boot') {
        cr.rotate(-Math.PI / 2);
        shape(cr, '#4b3a2c', [-6, 0], [6, 0], [6, 14], [17, 17], [18, 24], [-7, 24]);
        stroke(cr, '#2a2019', 2.4, [-7, 24], [18, 24]);
        stroke(cr, '#8a7a5c', 1.2, [2, 5], [7, 6]);
    } else if (kind === 'bottle') {
        cr.rotate(-Math.PI / 2);
        shape(cr, '#4d8a6a', [-2.5, 0], [2.5, 0], [2.5, 7], [6.5, 11], [6.5, 27], [-6.5, 27], [-6.5, 11], [-2.5, 7]);
        shape(cr, '#efe2bd', [-3, 13], [3.5, 12], [3.5, 24], [-3, 24]);
        stroke(cr, '#8b2f36', 1.6, [-3, 18], [3.5, 18]);
        stroke(cr, '#b98a55', 4, [0, -2.5], [0, 0]);
        stroke(cr, '#a8d8bd', 1.2, [-4.8, 12.5], [-4.8, 24]);
    } else if (kind === 'lobster') {
        cr.rotate(-Math.PI / 2);
        cr.setLineCap(1);
        for (const s of [-1, 1]) {
            stroke(cr, '#b5372c', 2.4, [s * 3, 8], [s * 9, 4], [s * 9, -1]);
            blob(cr, '#d2473a', s * 9.5, -4, 3.6, 5.2, s * 0.3);
            shape(cr, '#121d28', [s * 9, -10], [s * 12, -9.5], [s * 9.7, -4.5]);
            for (const y of [12, 15, 18])
                stroke(cr, '#b5372c', 1.4, [s * 3, y], [s * 9, y + 2]);
            stroke(cr, '#d2473a', 0.9, [s * 1.5, 4], [s * 4, -8]);
        }
        blob(cr, '#d2473a', 0, 12, 4.8, 9);
        for (const y of [20, 23.5, 27])
            blob(cr, y === 23.5 ? '#b5372c' : '#d2473a', 0, y, 4.2 - (y - 20) * 0.12, 2.3);
        for (const a of [-0.6, 0, 0.6])
            blob(cr, '#b5372c', a * 6, 31, 2, 3.2, -a);
        blob(cr, '#15151a', -2, 5.5, 0.9, 0.9);
        blob(cr, '#15151a', 2, 5.5, 0.9, 0.9);
    } else if (kind === 'gold') {
        shape(cr, '#d9932a', [20, 0], [31, -8], [28, 0], [31, 8]);
        shape(cr, '#d9932a', [7, -4], [13, -10], [17, -3]);
        blob(cr, '#f3bd3f', 11, 0, 12, 6);
        blob(cr, '#ffe38f', 10, 2, 8, 2.8);
        blob(cr, '#12181c', 3, -1.4, 1.2, 1.2);
        for (const [x, y, q] of [[-1, -8, 3], [25, -11, 2.4], [18, 11, 3]])
            shape(cr, '#fff6cf', [x - q, y], [x, y - q * 0.3], [x, y - q], [x + q * 0.3, y], [x + q, y], [x, y + q * 0.3], [x, y + q], [x - q * 0.3, y]);
    } else {
        const k = kind === 'big' ? 1.75 : kind === 'salmon' ? 1.3 : 1;
        cr.scale(k, k);
        drawFish(cr, kind === 'fish' || kind === 'big' ? 'trout' : kind);
    }
    cr.restore();
}

// round: from 0 to 1, how much of your fish it has eaten
function drawCat(cr, mood, crown, round) {
    const fur = '#a8683a';
    if (mood === 'hide') {          // only ears and eyes over the edge
        shape(cr, fur, [-50, -22], [-49, -35], [-45, -30], [-40, -30], [-36, -35], [-35, -22]);
        blob(cr, '#1a1512', -45.5, -27, 1.4, 1.7);
        blob(cr, '#1a1512', -39.5, -27, 1.4, 1.7);
        return;
    }
    const arch = mood === 'hiss' ? 5 : 0;
    if (crown)
        shape(cr, '#f0c14b', [-46, -51 - arch], [-47, -60 - arch], [-44, -56 - arch], [-42, -62 - arch], [-40, -56 - arch], [-37, -60 - arch], [-38, -51 - arch]);
    blob(cr, fur, -45, -31 - arch / 2, 8 + 6 * round, 12 + arch);
    if (round > 0)
        blob(cr, '#c08a5c', -41 + 3 * round, -29 - arch / 2, 5.5 * round, 8 * round);
    blob(cr, fur, -42, -46 - arch, 6.6 + 1.8 * round, 6 + 0.6 * round);
    shape(cr, fur, [-48, -49 - arch], [-46.5, -56.5 - arch], [-42.5, -51 - arch]);
    shape(cr, fur, [-41.5, -51 - arch], [-37.5, -56.5 - arch], [-36.5, -48 - arch]);
    stroke(cr, fur, arch ? 5 : 3.2, [-51, -24], [-59, -27], [-61, arch ? -52 : -36]);
    if (mood === 'happy') {
        stroke(cr, '#1a1512', 1.2, [-45.6, -46], [-44, -48], [-42.4, -46]);
        stroke(cr, '#1a1512', 1.2, [-41, -46], [-39.6, -48], [-38, -46]);
    } else {
        blob(cr, '#1a1512', -43.8, -46.5 - arch, 1.1, 1.4);
        blob(cr, '#1a1512', -39.6, -46.5 - arch, 1.1, 1.4);
    }
}

// Paints the whole boat; cr is in boat units already.
function drawBoat(cr, s) {
    cr.setLineCap(1);
    cr.setLineJoin(1);
    drawBehind(cr, s.boat, s.paint);
    drawCat(cr, s.cat, s.crown, s.round);

    const seated = s.fall === 0;
    if (seated) {
        drawAngler(cr, s);
        drawRod(cr, s);
        stroke(cr, '#274455', 8, [4, -57], [15, -43], [31, -46]);
        blob(cr, '#c99a78', ...HAND, 4, 3.6);
    } else {                        // the rod is left lying in the boat
        stroke(cr, '#6b4a2c', 2.6, [-20, -26], [80, -52]);
    }
    if (s.thrown)
        drawPrey(cr, s.prey, s.thrown[0], s.thrown[1], s.thrown[2]);
    drawHull(cr, s.boat, s.paint, s.blink);
    if (s.fall > 0 && s.fall < 1) { // head over heels over the edge
        cr.save();
        cr.translate(mix(6, 46, s.fall), mix(-50, 2, s.fall) - 60 * Math.sin(Math.PI * s.fall));
        cr.rotate(2.6 * s.fall);
        cr.translate(-6, 50);
        drawAngler(cr, s);
        cr.restore();
    } else if (s.fall >= 1) {       // in the water, hat adrift
        cr.save();
        cr.rectangle(LEFT, TOP, WIDE, 7 - TOP);
        cr.clip();
        const dip = s.beat ? 2 : 0;
        stroke(cr, '#274455', 7, [38, 10], [30, -8 - dip], [26, -20 + dip * 2]);
        stroke(cr, '#274455', 7, [62, 10], [70, -8 + dip], [75, -19 - dip]);
        cr.translate(43, 75 + dip);
        drawHead(cr, s);
        cr.restore();
        cr.save();
        cr.translate(98, 86 - dip);
        drawHat(cr);
        cr.restore();
    }
}

// Mountain tops of the wallpaper: position and how big a hat they need.
const SUMMITS = [
    {x: 610, y: 575, size: 170, cross: true}, {x: 2200, y: 610, size: 170},
    {x: 2700, y: 700, size: 150}, {x: 1690, y: 800, size: 140},
    {x: 1130, y: 830, size: 120}, {x: 1330, y: 850, size: 110}, {x: 1850, y: 890, size: 80},
    {x: 119, y: 690, size: 150, edge: true},    // may be hidden by the dock
];
const VISIBLE = 30;     // px from the side of the scene, for those at the edge

export class Fisher {
    // monitor is the monitor's position and size relative to the scene;
    // splash(x, y, count) sprays some water, rewards is the set of finished
    // pages of the book, game knows the boat and how much the cat was fed,
    // tell(event, x, y, data) reports what happens.
    constructor(layer, monitor, textures, splash, game, tell) {
        this._game = game;
        this._rewards = game.pages;
        this._tell = tell;
        this._layer = layer;
        this._splash = splash;
        // The wallpaper fills the monitor ("zoom"), so follow its scaling.
        const zoom = Math.max(monitor.width / PLACE.width, monitor.height / PLACE.height);
        this._k = zoom * SIZE;
        this.hasCross = true;
        // Where Santa's hat can go: over a peak, or on an arm of the summit cross.
        this._summits = SUMMITS.map(({x, y, size, cross, edge}) => {
            const at = (dx, dy, hat, tilt) => ({
                x: monitor.x + monitor.width / 2 + (x + dx - PLACE.width / 2) * zoom,
                y: monitor.y + monitor.height / 2 + (y + dy - PLACE.height / 2) * zoom,
                size: hat * zoom, tilt,
            });
            const peak = at(-size * 0.03, size * 0.2, size, -4);
            return {peak, arm: cross && at(11, -28, 66, 16), hidden: edge && peak.x < VISIBLE};
        }).filter(s => !s.hidden);
        this.x = monitor.x + monitor.width / 2 + (PLACE.x - PLACE.width / 2) * zoom;
        this.y = monitor.y + monitor.height / 2 + (PLACE.y - PLACE.height / 2) * zoom;

        const k = this._k;
        this._root = new Clutter.Actor();
        this._root.set_position(Math.round(this.x), Math.round(this.y));
        layer.add_child(this._root);

        this._mirror = new St.DrawingArea({
            x: LEFT * k, y: 0, width: WIDE * k, height: DEPTH * k, opacity: 175});
        this._mirror.connect('repaint', a => this._drawMirror(a));
        this._root.add_child(this._mirror);
        this._shine = Array.from({length: 7}, (_, i) => {
            const w = (80 - i * 7) * k;
            const actor = new Clutter.Actor({
                content: textures.pool, width: w, height: 9 * k,
                x: -74 * k - w / 2, y: (4 + i * 16) * k,
            });
            this._root.add_child(actor);
            return actor;
        });
        this._rings = [0, 0.5].map(phase => {
            const size = 90 * k;
            const actor = new St.DrawingArea({
                width: size, height: size * 0.26,
                x: FLOAT[0] * k - size / 2, y: 5 * k - size * 0.13});
            actor.connect('repaint', a => {
                const cr = a.get_context();
                const [w, h] = a.get_surface_size();
                cr.save();
                cr.translate(w / 2, h / 2);
                cr.scale(w / 2 - 2, h / 2 - 2);
                cr.arc(0, 0, 1, 0, 2 * Math.PI);
                cr.restore();
                cr.setSourceRGBA(0.62, 0.82, 0.82, 1);
                cr.setLineWidth(1.6);
                cr.stroke();
                cr.$dispose();
            });
            actor.set_pivot_point(0.5, 0.5);
            this._root.add_child(actor);
            return {actor, phase};
        });
        this._boat = new St.DrawingArea({x: LEFT * k, y: TOP * k, width: WIDE * k, height: HIGH * k});
        this._boat.set_pivot_point(-LEFT / WIDE, -TOP / HIGH);
        this._boat.connect('repaint', a => {
            const cr = a.get_context();
            const scale = a.get_surface_size()[0] / WIDE;
            cr.scale(scale, scale);
            cr.translate(-LEFT, -TOP);
            drawBoat(cr, this._s);
            cr.$dispose();
        });
        this._root.add_child(this._boat);
        const glow = 150 * k;
        this._glow = new Clutter.Actor({
            content: textures.pool, width: glow, height: glow,
            x: -74 * k - glow / 2, y: -71 * k - glow / 2});
        this._root.add_child(this._glow);

        this._s = {
            hat: true, angry: false, cold: false, beat: false, cat: 'sit',
            lift: 0, bend: 0, reel: 0, prey: null, thrown: null, fall: 0,
            jumper: false, crown: false, boat: 'row', paint: 'wood', blink: false, round: 0,
        };
        this.showRewards();
        this._phase = 'wait';
        this._left = rand(8, 20);
        this._time = rand(0, 10);
        this._rock = 0;
        this._hits = 0;
        this._calm = this._catMood = this._angry = this._cold = this._ripple = 0;
        this._bubble = null;
        this._bubbleLeft = 0;
        this._beatTime = 0;
        this._mirrorStale = true;
    }

    showRewards() {
        this._s.jumper = this._rewards.has('jackets');
        this._s.crown = this._rewards.has('catches');
        this._s.boat = this._game.chosen.boat;
        this._s.paint = this._game.chosen.paint;
        this._s.round = Math.min(1, this._game.counts.fed / 100);
        this._changed();
    }

    // Just above the cat's ears, in the scene
    get catSpot() {
        return [this.x + (CAT[0] - 24) * this._k, this.y - 66 * this._k];
    }

    set visible(on) {
        this._layer.visible = on;
        if (!on) {
            this._bubble?.destroy();
            this._bubble = null;
        }
    }

    get visible() {
        return this._layer.visible;
    }

    // Is this close enough to the cat (or its boat) to hand it a fish?
    catNear(x, y) {
        const ux = (x - this.x) / this._k, uy = (y - this.y) / this._k;
        return this.visible && ux > -105 && ux < 70 && uy > -85 && uy < 8;
    }

    // The better the fish, the happier the cat.
    feed(rarity = 'common') {
        this._s.cat = 'happy';
        this._catMood = rarity === 'common' ? 6 : 12;
        this._rock = Math.max(this._rock, 0.25);
        this._say(pick({
            common: ['Mjau! ♥', 'Purrrr ♥', 'For me?! ♥', 'Takk! ♥'],
            rare: ['Salmon?! ♥♥', 'PURRRRR ♥♥'],
            epic: ['Sushi!! I love you ♥♥♥', 'With wasabi? ♥♥♥'],
        }[rarity] ?? ['Mjau! ♥']), -42, 2.8);
        this._changed();
    }

    // The mountain tops in scene coordinates; none with another wallpaper.
    summits() {
        return this.visible ? this._summits.map(s => this.hasCross && s.arm || s.peak) : [];
    }

    // The mirror image in thin strips, each pushed sideways by the ripples.
    _drawMirror(area) {
        const cr = area.get_context();
        const [w, h] = area.get_surface_size();
        const scale = w / WIDE, tall = Math.ceil(-TOP * scale);
        if (!this._image || this._imageWidth !== w) {
            this._image?.finish();
            this._image = new Cairo.ImageSurface(Cairo.Format.ARGB32, w, tall);
            this._imageWidth = w;
            this._mirrorStale = true;
        }
        if (this._mirrorStale) {
            const ic = new Cairo.Context(this._image);
            ic.setOperator(Cairo.Operator.CLEAR);
            ic.paint();
            ic.setOperator(Cairo.Operator.OVER);
            ic.scale(scale, scale);
            ic.translate(-LEFT, -TOP);
            // Someone in the water has no mirror image above it
            drawBoat(ic, this._s);
            ic.$dispose();
            this._image.flush();
            this._mirrorStale = false;
        }
        const strip = Math.max(2, Math.round(2 * scale));
        for (let y = 0; y < h; y += strip) {
            const u = y / scale;
            const shift = (0.8 + u * 0.045) * scale *
                Math.sin(u * 0.4 - this._time * 2.1 + 1.6 * Math.sin(u * 0.11 + this._time * 0.7));
            cr.save();
            cr.rectangle(0, y, w, strip);
            cr.clip();
            cr.translate(shift, 0);
            cr.scale(1, -1);
            cr.setSourceSurface(this._image, 0, -tall);
            cr.paintWithAlpha(Math.max(0, 0.8 * (1 - u / DEPTH)));
            cr.restore();
        }
        cr.$dispose();
    }

    _changed() {
        this._boat.queue_repaint();
        this._mirrorStale = true;
    }

    _say(text, unitX = 8, seconds = 2.6) {
        this._bubble?.destroy();
        this._bubble = createBubble(text);
        this._layer.get_parent().add_child(this._bubble);   // in front of any snowmen
        this._bubbleX = unitX;
        this._bubbleLeft = seconds;
    }

    _splashAt(unitX, count) {
        this._splash(this.x + unitX * this._k, this.y - 4, count);
    }

    _enter(phase, seconds) {
        this._phase = phase;
        this._left = this._full = seconds;
    }

    // ---- Snowballs ----

    // Returns true if a thrown ball hit the boat or anyone in it. Balls come
    // from the shore below, so on the way up they pass in front of the hull.
    hit(x, y, r, vy) {
        if (!this.visible)
            return false;
        const ux = (x - this.x) / this._k, uy = (y - this.y) / this._k;
        const m = r * 0.6 / this._k;
        const inside = (x0, x1, y0, y1) =>
            ux > x0 - m && ux < x1 + m && uy > y0 - m && uy < y1 + m;
        const aboard = this._s.fall === 0;
        const angler = aboard && inside(-8, 32, -98, -24);
        const cat = !angler && inside(-62, -34, -58, -24);
        if (!angler && !cat && !(vy > 0 && inside(-96, 96, -34, 2)))
            return false;
        this._rock = Math.min(1, this._rock + (r >= 40 ? 1 : 0.55));
        this._splashAt(ux, 5);
        if (this._calm > 0)
            return true;
        this._calm = 0.3;
        if (cat && r < 40)
            this._hitCat();
        else if (aboard && (angler || r >= 40))
            this._hitAngler(r >= 40);
        return true;
    }

    _hitCat() {
        this._s.cat = 'hiss';
        this._catMood = 5;
        this._say(pick(['FFFFF!', 'MRRAAOW!']), -42, 1.8);
        this._changed();
    }

    _hitAngler(big) {
        const busy = this._phase !== 'wait';
        this._hits += 1;
        this._forget = 45;
        Object.assign(this._s, {lift: 0, bend: 0, reel: 0, prey: null, thrown: null});
        if (big || this._hits >= 3) {
            this._hits = 0;
            this._s.angry = false;
            this._angry = 0;
            this._s.cat = 'hide';
            this._catMood = 7;
            this._rock = 1;
            this._say('WAAAH!', 20, 1);
            this._tell('overboard', this.x, this.y - 100 * this._k);
            this._enter('fall', 0.75);
        } else {
            this._s.angry = true;
            this._angry = 2.6;
            this._say(busy ? 'It got away! Thanks a lot!'
                : this._hits === 1 ? "Hei! You're scaring the fish!" : 'One more and I…');
            this._enter('wait', this._pause());
        }
        this._changed();
    }

    // ---- Daily life ----

    _bite() {
        const {luck} = BOATS[this._s.boat];
        const odds = Object.entries(BITES).map(([k, n]) => [k, COMMON.includes(k) ? n : n * luck]);
        let left = Math.random() * odds.reduce((sum, [, n]) => sum + n, 0);
        return odds.find(([, n]) => (left -= n) < 0)?.[0] ?? 'fish';
    }

    _pause() {
        return rand(...BITE_PAUSE) * BOATS[this._s.boat].pause;
    }

    _live(dt) {
        const s = this._s;
        this._left -= dt;
        const t = Math.min(1, Math.max(0, 1 - this._left / (this._full || 1)));
        const done = this._left <= 0;
        switch (this._phase) {
        case 'wait':
            if (done) {
                s.prey = this._bite();
                this._say('!', 8, 1.2);
                this._enter('bite', s.prey === 'big' ? 2.6 : 1.6);
            }
            return false;
        case 'bite':
            s.bend = 0.55 + 0.4 * Math.sin(this._time * (s.prey === 'big' ? 17 : 12));
            this._rock = Math.max(this._rock, s.prey === 'big' ? 0.55 : 0.2);
            if (done) {
                this._splashAt(FLOAT[0], 9);
                this._enter('reel', 1.2);
            }
            return true;
        case 'reel':
            s.reel = s.lift = ease(t);
            s.bend = 0.45 * (1 - t);
            if (done) {
                s.bend = 0;
                const lines = {
                    fish: pick(['Got one!', 'Dinner!', 'Look at that!']),
                    big: 'What a monster!!',
                    boot: pick(['Not again…', 'A boot. Of course.', "And it isn't even my size."]),
                    bottle: pick(['A letter! "Merry Christmas!"', 'It says: "Send socks."', 'It says: "Hei! Any fish there?"']),
                    lobster: pick(['Ow! OW! Let go!', 'Fancy dinner tonight!']),
                    gold: 'A golden fish! Make a wish!',
                    herring: pick(['Herring! Pickle it!', 'Sild!', 'Small, but shiny.']),
                    perch: pick(['Nice stripes!', 'A perch! Mind the fin.']),
                    salmon: pick(['Salmon! Now we are talking!', 'Laks!!']),
                    flounder: pick(['Somebody sat on this one.', 'Is it looking at me?']),
                    puffer: pick(['Calm down, calm down!', 'It is… getting bigger?']),
                    lantern: pick(['WHAT is THAT?!', 'You can keep the light on.']),
                };
                this._say(lines[s.prey]);
                this._tell('catch', this.x + 60 * this._k, this.y - 225 * this._k, {prey: s.prey});
                this._enter('show', 2.6);
            }
            return true;
        case 'show':
            if (done)
                this._enter('give', 0.8);
            return false;
        case 'give': {              // food goes to the cat, the rest back into the lake
            const back = RELEASED.includes(s.prey);
            const [x, y] = back ? [118, 6] : CAT;
            s.reel = 0;
            s.lift = 1 - ease(t);
            s.thrown = [mix(62, x, t), mix(-50, y, t) - 55 * Math.sin(Math.PI * t), 5 * t];
            if (done) {
                if (back) {
                    this._splashAt(118, 12);
                } else {
                    this._tell('shared', this.x, this.y);
                    s.cat = 'happy';
                    this._catMood = 5;
                    this._say(s.prey === 'big' ? 'Purrrrrr ♥♥♥' : 'Mjau! ♥', -42, 2);
                }
                Object.assign(s, {thrown: null, prey: null, lift: 0});
                this._enter('wait', this._pause());
            }
            return true;
        }
        case 'fall':
            s.fall = Math.max(0.01, t);
            if (done) {
                s.fall = 1;
                s.hat = false;
                this._splashAt(46, 45);
                this._say(pick(['BRRR! KALDT!', 'C-c-cold!!']), 50, 2.4);
                this._enter('swim', 3.4);
            }
            return true;
        case 'swim':
            if (done)
                this._enter('climb', 0.8);
            return false;
        case 'climb':
            s.fall = 1 - t;
            this._rock = Math.max(this._rock, 0.6);
            if (done) {
                s.fall = 0;
                s.hat = s.cold = true;
                this._cold = 7;
                this._splashAt(30, 8);
                this._say(pick(['Very funny.', 'I had dry socks!', 'The cat saw nothing.']), 8, 3);
                this._enter('wait', this._pause());
            }
            return true;
        }
        return false;
    }

    // Returns true while something needs the higher frame rate.
    step(dt) {
        if (!this.visible)
            return false;
        const s = this._s;
        this._time += dt;
        let redraw = this._live(dt);

        for (const key of ['_calm', '_bubbleLeft', '_forget'])
            this[key] = Math.max(0, (this[key] ?? 0) - dt);
        if (this._forget === 0)
            this._hits = 0;
        const ends = key => this[key] > 0 && (this[key] -= dt) <= 0;
        if (ends('_catMood')) {
            s.cat = 'sit';
            redraw = true;
        }
        if (ends('_angry')) {
            s.angry = false;
            redraw = true;
        }
        if (ends('_cold')) {
            s.cold = false;
            redraw = true;
        }
        // Small two-step movements: fist, dangling catch, treading water
        if ((this._beatTime += dt) > 0.16) {
            this._beatTime = 0;
            s.beat = !s.beat;
            redraw ||= s.angry || this._phase === 'show' || this._phase === 'swim';
        }
        if (blinks(s.paint) && (this._blinkTime = (this._blinkTime ?? 0) + dt) > 0.8) {
            this._blinkTime = 0;
            s.blink = !s.blink;
            redraw = true;
        }
        if (redraw)
            this._changed();

        // Bobbing, and rocking after a hit
        this._rock *= Math.exp(-0.9 * dt);
        const heave = 1.6 * Math.sin(this._time * 1.1) + 5 * this._rock * Math.sin(this._time * 5.3);
        this._boat.translation_y = heave * this._k;
        this._boat.translation_x = s.cold ? Math.sin(this._time * 55) * 0.7 : 0;
        this._boat.rotation_angle_z = 1.1 * Math.sin(this._time * 0.8 + 1) +
            9 * this._rock * Math.sin(this._time * 4.6);
        this._mirror.translation_y = -heave * this._k * 0.5;
        this._glow.translation_y = heave * this._k;
        const flicker = 0.9 + 0.06 * Math.sin(this._time * 7.3) + 0.04 * Math.sin(this._time * 17.1);
        this._glow.opacity = 215 * flicker;
        this._shine.forEach((a, i) => {
            a.opacity = (190 - i * 24) * flicker * (0.75 + 0.25 * Math.sin(this._time * 1.9 + i * 2));
            a.translation_x = 2.5 * Math.sin(this._time * 1.3 + i * 1.7);
        });
        const fishing = s.fall === 0 && s.reel === 0 && !s.thrown;
        for (const {actor, phase} of this._rings) {
            const p = (this._time * (this._phase === 'bite' ? 1.3 : 0.32) + phase) % 1;
            actor.scale_x = actor.scale_y = 0.15 + 0.85 * p;
            actor.opacity = fishing ? 150 * (1 - p) : 0;
        }
        if ((this._ripple += dt) > 0.09) {
            this._ripple = 0;
            this._mirror.queue_repaint();
        }

        if (this._bubble) {
            if (this._bubbleLeft <= 0) {
                this._bubble.destroy();
                this._bubble = null;
            } else {
                const w = this._bubble.width;
                this._bubble.translation_x = Math.round(Math.max(8, this.x + this._bubbleX * this._k - w / 2));
                this._bubble.translation_y = Math.round(this.y - BUBBLE_HEIGHT[s.boat] * this._k - 14);
                this._bubble.opacity = 255 * Math.min(1, this._bubbleLeft * 3);
            }
        }
        return this._phase !== 'wait' || this._rock > 0.05 || s.cold;
    }

    destroy() {
        this._image?.finish();
        this._image = null;
    }
}
