// SPDX-License-Identifier: GPL-2.0-or-later
// Rare visitors: a fox, a moose and a troll. Click one before it's gone, or
// throw snowballs at it.
import Clutter from 'gi://Clutter';
import St from 'gi://St';

// ---- Things you may want to tweak ----
const FIRST_VISIT = [120, 240];     // seconds until the first one shows up
const VISIT_PAUSE = [240, 600];    // seconds between visits after that
// --------------------------------------

// The skyline of the fjord wallpaper where the troll lives, every 8 pixels
const RIDGE_X = 1688;
const RIDGE = [800, 805, 813, 822, 830, 837, 844, 855, 866, 872, 880, 890, 903, 919, 913, 909, 905, 901, 897, 894, 890, 895, 902, 909, 903, 898, 893, 888, 880, 868, 861, 855, 850, 846, 842, 839, 835, 831, 826, 821, 816];
const TROLL = {x: 1764, wide: 180, high: 170};

const TAU = 2 * Math.PI;
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = list => list[Math.floor(Math.random() * list.length)];

const ink = (cr, hex, a = 1) => cr.setSourceRGBA(...[1, 3, 5].map(i =>
    parseInt(hex.slice(i, i + 2), 16) / 255), a);

function oval(cr, hex, x, y, rx, ry = rx, angle = 0) {
    cr.save();
    cr.translate(x, y);
    cr.rotate(angle);
    cr.scale(rx, ry);
    cr.newSubPath();
    cr.arc(0, 0, 1, 0, TAU);
    cr.restore();
    ink(cr, hex);
    cr.fill();
}

function shape(cr, hex, ...points) {
    ink(cr, hex);
    points.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.closePath();
    cr.fill();
}

function stroke(cr, hex, width, ...points) {
    ink(cr, hex);
    cr.setLineWidth(width);
    points.forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.stroke();
}

// Both walk to the right; (0, 0) is on the ground below the middle.
const FOX_SNOW = [[-8, -34, 9, 4], [14, -37, 7, 4], [34, -45, 8, 3.5], [-40, -33, 9, 4], [46, -37, 5, 3]];
const MOOSE_SNOW = [[-20, -104, 22, 7], [20, -113, 18, 8], [58, -164, 13, 6], [98, -121, 11, 5], [68, -139, 12, 6]];
const SNOW = '#d5e2ee';

function drawFox(cr, phase) {
    cr.setLineCap(1);
    cr.setLineJoin(1);
    const leg = (x, offset, hex) => {
        const s = Math.sin(phase + offset), up = Math.max(0, Math.cos(phase + offset)) * 5;
        stroke(cr, hex, 5, [x, -20], [x + s * 4, -10 - up * 0.5]);
        stroke(cr, '#2b2024', 4.2, [x + s * 4, -10 - up * 0.5], [x + s * 9, -2 - up]);
    };
    leg(17, 0.4, '#9c4c1f');
    leg(-14, 3.5, '#9c4c1f');
    const wag = 3 * Math.sin(phase * 0.5);
    ink(cr, '#c96428');                 // tail
    cr.moveTo(-20, -27);
    cr.curveTo(-34, -40 + wag, -52, -34 + wag, -62, -24 + wag);
    cr.curveTo(-50, -12 + wag, -34, -16, -20, -20);
    cr.fill();
    shape(cr, '#eef0f0', [-62, -24 + wag], [-52, -31 + wag], [-49, -24 + wag], [-52, -17 + wag]);
    oval(cr, '#c96428', 0, -25, 26, 10.5);
    oval(cr, '#c96428', 18, -28, 11, 11);
    oval(cr, '#eef0f0', 25, -22, 7, 7);
    leg(13, 3.6, '#c96428');
    leg(-18, 0, '#c96428');
    shape(cr, '#c96428', [20, -30], [25, -44], [40, -46], [54, -35], [40, -30], [28, -26]);
    shape(cr, '#eef0f0', [34, -34], [54, -35], [40, -29], [30, -28]);
    shape(cr, '#c96428', [24, -42], [24, -56], [33, -45]);
    shape(cr, '#2b2024', [32, -44], [35, -57], [41, -45]);
    oval(cr, '#15151a', 53.5, -35.5, 2, 1.8);
    oval(cr, '#15151a', 40, -39.5, 1.6, 1.9);
}

function drawMoose(cr, phase) {
    cr.setLineCap(1);
    cr.setLineJoin(1);
    const leg = (x, offset, hex) => {
        const s = Math.sin(phase + offset), up = Math.max(0, Math.cos(phase + offset)) * 7;
        stroke(cr, hex, 11, [x, -72], [x + s * 7, -40 - up * 0.6]);
        stroke(cr, '#b9a58c', 7, [x + s * 7, -40 - up * 0.6], [x + s * 13, -5 - up]);
        stroke(cr, '#231a17', 8, [x + s * 13, -5 - up], [x + s * 13 + 3, -4 - up]);
    };
    leg(42, 0.5, '#2f221c');
    leg(-40, 3.6, '#2f221c');
    const antler = (dx, hex) => {
        ink(cr, hex);
        cr.moveTo(74 + dx, -132);
        cr.curveTo(62 + dx, -142, 44 + dx, -140, 32 + dx, -160);
        for (const [x, y] of [[40, -156], [41, -172], [49, -160], [54, -177], [60, -162], [68, -176], [70, -159], [81, -168]])
            cr.lineTo(x + dx, y);
        cr.curveTo(80 + dx, -150, 84 + dx, -142, 82 + dx, -132);
        cr.closePath();
        cr.fill();
    };
    antler(14, '#8d795e');
    ink(cr, '#463228');
    cr.moveTo(-60, -84);
    cr.curveTo(-56, -106, -20, -104, 8, -110);
    cr.curveTo(30, -124, 50, -116, 58, -98);
    cr.curveTo(58, -76, 46, -62, 30, -60);
    cr.curveTo(0, -54, -30, -54, -48, -62);
    cr.curveTo(-60, -66, -62, -76, -60, -84);
    cr.fill();
    shape(cr, '#463228', [36, -114], [64, -140], [84, -128], [62, -84]);
    leg(34, 3.7, '#463228');
    leg(-46, 0.1, '#463228');
    ink(cr, '#463228');                 // long face
    cr.moveTo(66, -140);
    cr.curveTo(84, -144, 92, -132, 108, -116);
    cr.curveTo(120, -108, 118, -94, 106, -95);
    cr.curveTo(92, -98, 82, -108, 68, -114);
    cr.fill();
    oval(cr, '#6b5241', 109, -103, 9, 7, 0.5);
    oval(cr, '#15100e', 113, -106, 1.8, 2.4);
    shape(cr, '#33241d', [74, -108], [86, -104], [80, -84 + 2 * Math.sin(phase)]);
    shape(cr, '#33241d', [66, -136], [48, -138], [62, -126]);
    oval(cr, '#15100e', 86, -127, 2.3, 2.6);
    stroke(cr, '#b3303a', 11, [44, -108], [68, -90]);       // someone gave it a scarf
    stroke(cr, '#b3303a', 9, [50, -102], [46, -78 + 2 * Math.sin(phase + 1)]);
    antler(0, '#b39c7b');
}

// Looks over the ridge; (0, 0) is its chin.
function drawTroll(cr, t, caught) {
    cr.setLineCap(1);
    cr.setLineJoin(1);
    oval(cr, '#2b3a33', 0, -2, 74, 34);
    for (const s of [-1, 1]) {          // big ears
        shape(cr, '#4f6656', [s * 44, -66], [s * 84, -92], [s * 78, -58], [s * 46, -44]);
        shape(cr, '#7c6a62', [s * 50, -64], [s * 75, -82], [s * 71, -61]);
    }
    oval(cr, '#5b7463', 0, -56, 52, 54);
    oval(cr, '#4f6656', 0, -22, 44, 26);
    // Moss, and two small pines growing on its head
    for (let i = -5; i <= 5; i++)
        oval(cr, i % 2 ? '#39513a' : '#2d4231', i * 9.5, -102 + i * i * 1.15, 10, 9);
    for (const [x, y, h] of [[-19, -106, 34], [9, -108, 44]]) {
        for (const k of [0, 0.3, 0.6])
            shape(cr, '#16261f', [x - h * 0.3 * (1 - k), y - h * k], [x, y - h * (k + 0.45)], [x + h * 0.3 * (1 - k), y - h * k]);
    }
    const blink = t % 3.1 < 0.14;
    for (const s of [-1, 1]) {
        if (blink || caught) {
            stroke(cr, '#22302a', 3, [s * 19 - 8, -64], [s * 19, caught ? -70 : -62], [s * 19 + 8, -64]);
        } else {
            oval(cr, '#ffe9a3', s * 19, -64, 9.5, 10);
            oval(cr, '#22302a', s * 19 + 3.5 * Math.sin(t * 1.1), -63, 4.2, 5);
        }
        stroke(cr, '#2d4231', 5, [s * 31, -82], [s * 10, -78]);
    }
    oval(cr, '#6d8a72', 0, -45, 15, 18);
    oval(cr, '#87a389', -4, -51, 5, 6);
    oval(cr, '#4a3b2f', 9, -36, 2.6);
    ink(cr, '#22302a');
    cr.setLineWidth(4);
    cr.moveTo(-27, -23);
    cr.curveTo(-12, caught ? -6 : -14, 12, caught ? -6 : -14, 27, -23);
    cr.stroke();
    shape(cr, '#e9e2c8', [-17, -19], [-13, -31], [-8, -16]);
    shape(cr, '#e9e2c8', [11, -16], [15, -28], [20, -20]);
}

const WALKERS = {
    fox: {draw: drawFox, size: 0.95, box: [-68, -62, 128, 66], speed: 120, gait: 13, says: ['Yip!', 'Yip yip!'], y: 60},
    moose: {draw: drawMoose, size: 1.0, box: [-68, -182, 192, 188], speed: 42, gait: 3.6, says: ['Mmmööh?', 'Mööö!'], y: 185},
};

export class Visitors {
    // walkers and mountains are layers; place(x, y) maps wallpaper pixels to
    // the scene; caught(who, x, y) is called when one is clicked in time,
    // struck(who, x, y, fights) when a snowball hits. throwBack(x, y) throws one
    // at the pointer.
    constructor({walkers, mountains, width, village, surface, say, caught, struck, throwBack}) {
        Object.assign(this, {_walkers: walkers, _mountains: mountains, _w: width, _village: village,
            _surface: surface, _say: say, _caught: caught, _struck: struck, _throwBack: throwBack});
        this._wait = rand(...FIRST_VISIT);
        this._visit = null;
    }

    // Is the troll's mountain there?
    get _hasRidge() {
        return this._mountains.visible;
    }

    set hasRidge(on) {
        this._mountains.visible = on;
        if (!on && this._visit?.who === 'troll')
            this._leave();
    }

    // who: 'fox', 'moose' or 'troll', otherwise a random one.
    come(who = pick(this._hasRidge ? ['fox', 'fox', 'moose', 'moose', 'troll'] : ['fox', 'moose'])) {
        this._leave();
        const v = this._visit = {who, t: 0, phase: 0, caught: false, scared: false, beat: 0, rise: 0,
            hits: 0, hop: 0, fight: 0, due: 0};
        if (who === 'troll') {
            const k = this._village._k, {x, wide, high} = TROLL;
            v.base = Math.max(...RIDGE);
            v.actor = new St.DrawingArea({width: wide * k, height: high * k, reactive: true});
            const [left, top] = this._village.place(x, v.base - high);
            v.actor.set_position(left, top);
            v.actor.connect('repaint', a => this._paintTroll(a));
            this._mountains.add_child(v.actor);
        } else {
            const {draw, size, box: [l, t, w, h]} = WALKERS[who];
            v.dir = Math.random() < 0.5 ? 1 : -1;
            v.x = v.dir > 0 ? -130 : this._w + 130;
            v.actor = new St.DrawingArea({width: w * size, height: h * size, reactive: true});
            v.actor.set_pivot_point(-l / w, -t / h);
            v.actor.connect('repaint', a => {
                const cr = a.get_context();
                const scale = a.get_surface_size()[0] / w;
                cr.scale(scale, scale);
                cr.translate(-l, -t);
                draw(cr, v.phase);
                // Snow sticks to whoever was hit
                for (const [x, y, rx, ry] of v.who === 'fox' ? FOX_SNOW.slice(0, v.hits * 2) : MOOSE_SNOW.slice(0, v.hits * 2))
                    oval(cr, SNOW, x, y, rx, ry, -0.1);
                cr.$dispose();
            });
            this._walkers.add_child(v.actor);
        }
        v.actor.connect('button-press-event', (_a, event) => {
            if (event.get_button() !== 1)
                return Clutter.EVENT_PROPAGATE;
            this.catch();
            return Clutter.EVENT_STOP;
        });
    }

    _paintTroll(area) {
        const v = this._visit, cr = area.get_context();
        const {x, wide, high} = TROLL;
        const scale = area.get_surface_size()[0] / wide;
        cr.scale(scale, scale);
        cr.translate(-x, high - v.base);
        cr.moveTo(x, 0);                // only what's above the skyline
        for (let i = 0; i < RIDGE.length; i++)
            cr.lineTo(RIDGE_X + i * 8, RIDGE[i]);
        cr.lineTo(RIDGE_X + RIDGE.length * 8, 0);
        cr.closePath();
        cr.clip();
        cr.translate(x + wide / 2, v.base + 134 * (1 - v.rise) - 8);
        cr.scale(0.86, 0.86);
        drawTroll(cr, v.t, v.caught);
        cr.$dispose();
    }

    _leave() {
        this._visit?.actor.destroy();
        this._visit = null;
        this._wait = rand(...VISIT_PAUSE);
    }

    // Where the visitor is, in the scene
    _spot() {
        const v = this._visit;
        if (v.who === 'troll')
            return this._village.place(TROLL.x + TROLL.wide / 2, v.base - 165);
        return [v.x, this._surface(v.x) - WALKERS[v.who].y];
    }

    catch() {
        const v = this._visit;
        if (!v || v.caught || (v.who === 'troll' && v.rise < 0.25))
            return;
        v.caught = true;
        const [x, y] = this._spot();
        this._say(v.who === 'troll' ? pick(['Hrrm! You saw me?', 'Ho ho hrrm!']) : pick(WALKERS[v.who].says), x, y - 34, 2.4);
        if (v.who === 'troll')
            v.t = Math.max(v.t, 9);
        this._caught(v.who, x, y);
    }

    // Is a fox or moose here? They partly walk in front of clickable snow.
    at(x, y) {
        const v = this._visit;
        if (!v || v.who === 'troll')
            return false;
        const {box: [l, t, w, h]} = WALKERS[v.who];
        const dx = (x - v.x) * v.dir, dy = y - this._surface(v.x) - 5;
        return dx > l && dx < l + w && dy > t && dy < t + h;
    }

    // A thrown snowball: returns true if it hit somebody.
    hit(x, y, r) {
        const v = this._visit;
        if (!v || v.scared || v.fight > 0)
            return false;
        if (v.who === 'troll')
            return this._hitTroll(v, x, y, r);
        const {size, box: [l, t, w, h], y: top, says} = WALKERS[v.who], ground = this._surface(v.x);
        const dx = (x - v.x) * v.dir / size, dy = (y - ground) / size;
        // The outer parts of the box are only tail, ears and antlers.
        if (dx < l * 0.75 - r * 0.7 || dx > (l + w) * 0.95 + r * 0.7 || dy < t * 0.85 - r * 0.7 || dy > h + t + r)
            return false;
        v.hits++;
        v.actor.queue_repaint();
        const say = (text, seconds = 1.6) => this._say(text, v.x, ground - top - 34, seconds);
        const enough = v.hits >= 3 || r >= 40, moose = v.who === 'moose';
        if (!enough) {
            v.hop = 1;
            say(moose ? pick(['Mmmööh?!', 'MÖÖÖ!', 'Hrmpf.']) : pick([`${says[0]}?!`, 'Brrr!', 'Hey, my fur!']));
        } else if (moose) {
            v.fight = 1.9;
            v.due = 0.5;
            say("MÖÖÖÖÖ! THAT'S IT!", 2.2);
        } else {
            v.scared = true;
            v.hop = 1;
            say('YIP YIP YIP!');
        }
        this._struck(v.who, v.x, ground - top, enough && moose);
        return true;
    }

    _hitTroll(v, x, y, r) {
        const k = this._village._k;
        const [tx, ty] = this._village.place(TROLL.x + TROLL.wide / 2, v.base - 62);
        if (v.rise < 0.5 || v.hits >= 3 || Math.hypot(x - tx, y - ty) > 58 * k + r)
            return false;
        v.hits++;
        this._say(pick(['Mmm, snow!', 'Hrrm! More!', 'Tasty.']), tx, ty - 150 * k, 2);
        this._struck('troll', tx, ty - 60 * k, false);
        return true;
    }

    // Returns true while someone is there.
    step(dt) {
        const v = this._visit;
        if (!v) {
            if ((this._wait -= dt) <= 0)
                this.come();
            return !!this._visit;
        }
        v.t += dt;
        v.beat += dt;
        const redraw = v.beat > 0.045;
        if (redraw)
            v.beat = 0;
        if (v.who === 'troll') {
            const up = Math.min(1, v.t / 1.6), down = Math.max(0, Math.min(1, (v.t - 11) / 1.2));
            v.rise = up * up * (3 - 2 * up) * (1 - down * down) * (0.94 + 0.06 * Math.sin(v.t * 1.5));
            if (redraw)
                v.actor.queue_repaint();
            if (v.t > 12.3)
                this._leave();
            return true;
        }
        const {speed, gait} = WALKERS[v.who];
        const hurry = v.scared ? 3.2 : v.caught ? 1.8 : 1;
        // Both stop for a look around on the way.
        const resting = v.fight > 0 || (!v.scared && !v.caught && v.t % 9 > 7);
        v.hop = Math.max(0, v.hop - dt * 2.2);
        if (v.fight > 0) {
            // Paws the ground and kicks snow at the pointer, then has had enough
            v.phase += 16 * dt;
            v.fight -= dt;
            if ((v.due -= dt) <= 0) {
                v.due = 0.45;
                this._throwBack(v.x + v.dir * 40, this._surface(v.x) - 30);
            }
            v.scared = v.fight <= 0;
        }
        if (!resting) {
            v.x += v.dir * speed * hurry * dt;
            v.phase += gait * Math.min(2, hurry) * dt;
        }
        if (redraw)
            v.actor.queue_repaint();
        const {size, box: [l, t]} = WALKERS[v.who];
        v.actor.translation_x = v.x + l * size;
        v.actor.translation_y = this._surface(v.x) + 5 + t * size - 26 * Math.sin(Math.PI * v.hop);
        v.actor.rotation_angle_z = -7 * v.dir * Math.sin(2 * Math.PI * v.hop);
        v.actor.scale_x = v.dir;
        if (v.x < -140 || v.x > this._w + 140)
            this._leave();
        return true;
    }
}
