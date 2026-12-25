// SPDX-License-Identifier: GPL-2.0-or-later
// Santa's flyby.
import Clutter from 'gi://Clutter';
import Cairo from 'cairo';
import St from 'gi://St';

import {drawPresent, drawSantaHat, ellipse, line, PRESENT_COLOURS, wrapUp} from './wardrobe.js';

// ---- Things you may want to tweak ----
const FIRST_FLYBY = [20, 40];       // seconds until the first flyby
const FLYBY_PAUSE = [60, 180];     // seconds between flybys after that
const FLYBY_SPEED = 135;            // px per second
const UNIT = 46;                    // size of Santa's team
// --------------------------------------

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const TAU = 2 * Math.PI;

// ---- Santa's team. One unit is roughly the length of a reindeer. ----

const TEAM_W = 9.6, TEAM_H = 3.6;
const FRAMES = 8;
const RUDOLPH_X = 8.0, TEAM_Y = 2.2;
const NOSE = [RUDOLPH_X + 0.99, TEAM_Y - 0.47];

function drawDeer(cr, x, y, phase, {far = false, rudolph = false, scarf = false, red = false} = {}) {
    const shade = far ? 0.68 : 1;
    const coat = () => cr.setSourceRGB(0.55 * shade, 0.35 * shade, 0.2 * shade);
    const dark = () => cr.setSourceRGB(0.38 * shade, 0.23 * shade, 0.13 * shade);
    cr.save();
    cr.translate(x, y);
    cr.setLineCap(1);
    cr.setLineJoin(1);

    const leg = (hx, offset, front) => {
        const swing = 0.75 * Math.sin(phase + offset);
        const bend = 0.35 + 0.45 * Math.max(0, Math.cos(phase + offset));
        const kx = hx + Math.sin(swing) * 0.3, ky = 0.12 + Math.cos(swing) * 0.3;
        const lower = swing + (front ? -bend : -bend * 0.8);
        const fx = kx + Math.sin(lower) * 0.32, fy = ky + Math.cos(lower) * 0.32;
        line(cr, 0.12, [hx, 0.08], [kx, ky]);
        line(cr, 0.075, [kx, ky], [fx, fy]);
    };
    dark();
    leg(0.3, 0.5, true);
    leg(-0.36, 3.5, false);

    // Antlers
    cr.setSourceRGB(0.8 * shade, 0.66 * shade, 0.46 * shade);
    for (const dx of [0.1, 0]) {
        line(cr, 0.05, [0.6 + dx, -0.66], [0.5 + dx, -0.92], [0.56 + dx, -1.2]);
        line(cr, 0.04, [0.52 + dx, -0.88], [0.36 + dx, -1.04]);
        line(cr, 0.04, [0.53 + dx, -1.0], [0.7 + dx, -1.12]);
    }

    coat();
    leg(0.36, 0, true);
    leg(-0.32, 3, false);
    ellipse(cr, 0, 0, 0.5, 0.235);
    cr.fill();
    ellipse(cr, -0.34, 0, 0.2, 0.225);
    cr.fill();
    cr.moveTo(0.18, -0.14);             // neck
    cr.curveTo(0.4, -0.2, 0.48, -0.4, 0.55, -0.66);
    cr.lineTo(0.78, -0.5);
    cr.curveTo(0.68, -0.25, 0.6, 0, 0.44, 0.12);
    cr.closePath();
    cr.fill();
    ellipse(cr, 0.76, -0.56, 0.23, 0.125, 0.38);    // head
    cr.fill();
    ellipse(cr, 0.53, -0.68, 0.12, 0.05, 0.35);     // ear
    cr.fill();
    cr.setSourceRGB(0.95 * shade, 0.9 * shade, 0.82 * shade);
    ellipse(cr, -0.53, -0.1, 0.1, 0.065, -0.5);     // tail
    cr.fill();
    cr.setSourceRGB(0.06, 0.05, 0.05);
    ellipse(cr, 0.74, -0.61, 0.03, 0.035);          // eye
    cr.fill();

    if (rudolph) {
        cr.setSourceRGB(1, 0.12, 0.1);
        ellipse(cr, 0.99, -0.47, 0.095, 0.095);
        cr.fill();
        cr.setSourceRGBA(1, 1, 1, 0.8);
        ellipse(cr, 0.965, -0.505, 0.028, 0.028);
    } else if (red) {
        const g = new Cairo.RadialGradient(0.98, -0.475, 0, 0.98, -0.475, 0.3);
        g.addColorStopRGBA(0, 1, 0.3, 0.2, 0.7);
        g.addColorStopRGBA(1, 1, 0.2, 0.1, 0);
        cr.setSource(g);
        cr.rectangle(0.68, -0.775, 0.6, 0.6);
        cr.fill();
        cr.setSourceRGB(1, 0.16, 0.12);
        ellipse(cr, 0.98, -0.475, 0.07, 0.065);
    } else {
        ellipse(cr, 0.97, -0.475, 0.045, 0.04);
    }
    cr.fill();

    if (scarf) {
        cr.setSourceRGB(0.2 * shade, 0.55 * shade, 0.36 * shade);
        line(cr, 0.15, [0.36, -0.36], [0.62, -0.27]);
        line(cr, 0.11, [0.4, -0.34], [0.2, -0.3 + 0.06 * Math.sin(phase)], [0.04, -0.36 + 0.1 * Math.sin(phase + 1)]);
        cr.setSourceRGB(0.95 * shade, 0.93 * shade, 0.88 * shade);
        line(cr, 0.05, [0.45, -0.38], [0.42, -0.28]);
        line(cr, 0.05, [0.55, -0.35], [0.52, -0.24]);
    }

    // Harness and bell
    cr.setSourceRGB(0.8 * shade, 0.12 * shade, 0.14 * shade);
    line(cr, 0.075, [0.33, -0.2], [0.58, 0.0]);
    line(cr, 0.06, [0.02, -0.23], [0.02, 0.23]);
    cr.setSourceRGB(shade, 0.8 * shade, 0.3 * shade);
    ellipse(cr, 0.58, 0.05, 0.055, 0.055);
    cr.fill();
    cr.restore();
}

// mood: {hatless, robbed, angry}, and the rewards {gold, scarves, noses}
function drawSleigh(cr, x, y, mood, frame) {
    cr.save();
    cr.translate(x, y);
    cr.setLineCap(1);
    cr.setLineJoin(1);

    // Runners
    cr.setSourceRGB(0.93, 0.74, 0.28);
    cr.setLineWidth(0.08);
    cr.moveTo(-1.05, 0.62);
    cr.lineTo(0.85, 0.62);
    cr.curveTo(1.25, 0.62, 1.4, 0.3, 1.15, 0.18);
    cr.stroke();
    line(cr, 0.06, [-0.6, 0.25], [-0.68, 0.62]);
    line(cr, 0.06, [0.45, 0.25], [0.52, 0.62]);

    // Sack with presents
    if (!mood.robbed) {
        drawPresent(cr, -0.82, -1.12, 0.36, -0.25, PRESENT_COLOURS[0]);
        drawPresent(cr, -0.45, -1.16, 0.34, 0.2, PRESENT_COLOURS[1]);
    }
    cr.setSourceRGB(0.55, 0.38, 0.22);
    cr.moveTo(-1.0, 0);
    cr.curveTo(-1.3, -0.6, -1.0, -1.0, -0.88, -1.02);
    cr.lineTo(-0.38, -1.02);
    cr.curveTo(-0.15, -0.8, -0.1, -0.4, -0.2, 0);
    cr.closePath();
    cr.fill();

    // Santa
    cr.setSourceRGB(0.8, 0.1, 0.13);
    ellipse(cr, 0.2, -0.38, 0.38, 0.45);
    cr.fill();
    cr.setSourceRGB(0.1, 0.1, 0.1);
    line(cr, 0.09, [-0.12, -0.2], [0.55, -0.2]);
    cr.setSourceRGB(0.95, 0.78, 0.3);
    cr.rectangle(0.33, -0.27, 0.14, 0.14);
    cr.fill();
    cr.setSourceRGB(0.97, 0.79, 0.68);         // face
    ellipse(cr, 0.3, -0.98, 0.23, 0.24);
    cr.fill();
    cr.setSourceRGB(0.97, 0.97, 1);            // beard
    cr.moveTo(0.08, -1.0);
    cr.curveTo(0.02, -0.6, 0.25, -0.42, 0.45, -0.52);
    cr.curveTo(0.6, -0.62, 0.58, -0.8, 0.52, -0.9);
    cr.curveTo(0.4, -0.82, 0.25, -0.85, 0.2, -1.0);
    cr.closePath();
    cr.fill();
    cr.setSourceRGB(0.95, 0.55, 0.48);         // nose
    ellipse(cr, 0.53, -0.96, 0.055, 0.05);
    cr.fill();
    cr.setSourceRGB(0.08, 0.08, 0.1);
    ellipse(cr, 0.41, -1.04, 0.028, 0.035);
    cr.fill();
    if (mood.hatless) {                        // bald, with three hairs
        cr.setSourceRGB(0.97, 0.79, 0.68);
        ellipse(cr, 0.28, -1.1, 0.215, 0.17);
        cr.fill();
        cr.setSourceRGB(0.9, 0.9, 0.93);
        ellipse(cr, 0.09, -1.0, 0.06, 0.1);
        cr.fill();
        for (const dx of [-0.07, 0, 0.07])
            line(cr, 0.02, [0.27 + dx, -1.25], [0.25 + dx * 2, -1.38]);
    } else {
        drawSantaHat(cr);
    }
    if (mood.angry) {
        cr.setSourceRGB(0.35, 0.3, 0.3);       // frown
        line(cr, 0.045, [0.33, -1.14], [0.47, -1.08]);
    }
    // The arm holds the reins, or shakes a fist
    const hand = !mood.angry ? [0.78, -0.55]
        : Math.floor(frame / 2) % 2 ? [0.86, -1.22] : [0.7, -1.32];
    const elbow = mood.angry ? [0.68, -0.72] : [0.5, -0.42];
    cr.setSourceRGB(0.7, 0.07, 0.1);
    line(cr, 0.2, [0.2, -0.55], elbow, hand);
    cr.setSourceRGB(1, 1, 1);
    line(cr, 0.21, hand, [hand[0] + 0.02, hand[1] - 0.01]);
    cr.setSourceRGB(0.12, 0.12, 0.14);
    ellipse(cr, hand[0] + (mood.angry ? 0.03 : 0.11), hand[1] - (mood.angry ? 0.13 : 0.06), 0.1, 0.1);
    cr.fill();

    // Sleigh body
    const g = new Cairo.LinearGradient(0, -0.6, 0, 0.35);
    if (mood.gold) {
        g.addColorStopRGBA(0, 1, 0.86, 0.42, 1);
        g.addColorStopRGBA(0.5, 0.93, 0.68, 0.2, 1);
        g.addColorStopRGBA(1, 0.6, 0.36, 0.06, 1);
    } else {
        g.addColorStopRGBA(0, 0.85, 0.14, 0.17, 1);
        g.addColorStopRGBA(1, 0.5, 0.04, 0.09, 1);
    }
    const body = () => {
        cr.moveTo(-1.32, -0.62);
        cr.curveTo(-1.2, -0.1, -1.15, 0.3, -0.75, 0.3);
        cr.lineTo(0.65, 0.3);
        cr.curveTo(1.05, 0.3, 1.2, -0.1, 1.12, -0.42);
        cr.curveTo(0.95, -0.1, 0.75, -0.12, 0.45, -0.12);
        cr.curveTo(-0.2, -0.12, -0.75, -0.1, -1.32, -0.62);
        cr.closePath();
    };
    body();
    cr.setSource(g);
    cr.fill();
    body();
    if (mood.gold)
        cr.setSourceRGB(1, 0.95, 0.75);
    else
        cr.setSourceRGB(0.93, 0.74, 0.28);
    cr.setLineWidth(0.055);
    cr.stroke();
    cr.restore();
}

function drawTeam(area, frame, mood) {
    const cr = area.get_context();
    const [w, h] = area.get_surface_size();
    cr.scale(w / TEAM_W, h / TEAM_H);
    const phase = frame / FRAMES * TAU;
    const rows = [3.85, 5.25, 6.65];
    const bob = i => 0.05 * Math.sin(phase + i * 1.4);
    rows.forEach((x, i) =>
        drawDeer(cr, x + 0.2, TEAM_Y - 0.17 + bob(i + 0.5), phase + i * 1.4 + 0.8, {far: true, scarf: mood.scarves, red: mood.noses}));
    cr.setSourceRGB(0.45, 0.2, 0.12);
    line(cr, 0.035, [2.4, TEAM_Y - 0.55], [3.85, TEAM_Y - 0.22], [6.65, TEAM_Y - 0.22],
        [RUDOLPH_X + 0.35, TEAM_Y - 0.2]);
    rows.forEach((x, i) => drawDeer(cr, x, TEAM_Y + bob(i), phase + i * 1.4, {scarf: mood.scarves, red: mood.noses}));
    drawDeer(cr, RUDOLPH_X, TEAM_Y, phase + 4.5, {rudolph: true, scarf: mood.scarves});
    drawSleigh(cr, 1.5, TEAM_Y + 0.1, mood, frame);
    cr.$dispose();
}

export function createBubble(text) {
    return new St.Label({
        text,
        style: 'background-color: white; color: #222; border-radius: 14px; ' +
            'padding: 7px 13px; font-weight: bold; font-size: 15px;',
    });
}

const pick = list => list[Math.floor(Math.random() * list.length)];

export class Santa {
    // throwBall(x, y) is called when Santa throws a snowball back, and
    // lose(kind, x, y, vx, vy) when something falls off the sleigh. rewards is
    // the set of finished pages, tell(event, x, y) reports what happens.
    constructor(layer, width, height, textures, throwBall, lose, rewards, tell) {
        this._lose = lose;
        this._rewards = rewards;
        this._tell = tell;
        this._throwBall = throwBall;

        this._layer = layer;
        this._w = width;
        this._h = height;
        this._tex = textures;
        this._wait = rand(...FIRST_FLYBY);
        this.eager = 1;             // how fast that goes by
        this._flight = null;
    }

    // Returns false if he is here already.
    call() {
        if (this._flight)
            return false;
        this.launch();
        return true;
    }

    launch() {
        this._end();
        const u = Math.min(UNIT, this._w / 14);
        const w = TEAM_W * u, h = TEAM_H * u;
        const dir = Math.random() < 0.5 ? 1 : -1;
        const root = new Clutter.Actor({width: w, height: h});
        root.set_pivot_point(0.5, 0.5);
        root.scale_x = dir;
        const mood = {
            hatless: false, robbed: false, angry: false,
            gold: this._rewards.has('hats'), scarves: this._rewards.has('scarves'),
            noses: this._rewards.has('noses'),
        };
        const frames = Array.from({length: FRAMES}, (_, i) => {
            const area = new St.DrawingArea({width: w, height: h, opacity: 0});
            area.connect('repaint', a => drawTeam(a, i, mood));
            root.add_child(area);
            return area;
        });
        const glowSize = 1.5 * u;
        const glow = new Clutter.Actor({
            content: this._tex.lights[0], width: glowSize, height: glowSize,
            x: NOSE[0] * u - glowSize / 2, y: NOSE[1] * u - glowSize / 2,
        });
        root.add_child(glow);
        const sparks = Array.from({length: 45}, () => {
            const actor = new Clutter.Actor({content: this._tex.lights[1], opacity: 0});
            this._layer.add_child(actor);
            return {actor, life: 0};
        });
        this._layer.add_child(root);
        this._flight = {
            root, frames, glow, sparks, dir, u, w, h,
            mood, hits: 0, calm: 0, shake: 0, loop: 0, rush: 0, nose: 0, volley: 0, reload: 0,
            bubble: null, bubbleAt: 0, bubbleLeft: 0,
            told: new Set(), gift: this._rewards.has('arms'),
            t: 0, dist: 0, x: 0, y: 0, shown: -1, next: 0, due: 0,
            baseY: rand(0.08, 0.3) * this._h,
            climb: rand(-0.05, 0.08) * this._h,
            length: this._w + w * 2,
        };
    }

    _end() {
        if (!this._flight)
            return;
        this._flight.sparks.forEach(s => s.actor.destroy());
        this._flight.bubble?.destroy();
        this._flight.root.destroy();
        this._flight = null;
        this._wait = rand(...FLYBY_PAUSE);
    }

    // Called for every flying snowball. Returns true if it hit the team.
    hit(x, y, r) {
        const f = this._flight;
        if (!f)
            return false;
        const ux = (f.dir > 0 ? x - f.x : f.w - (x - f.x)) / f.u;
        const uy = (y - f.y) / f.u - TEAM_Y;
        const m = r * 0.7 / f.u;
        const inside = (x0, x1, y0, y1) =>
            ux > x0 - m && ux < x1 + m && uy > y0 - m && uy < y1 + m;
        const sleigh = inside(0.1, 2.8, -1.5, 0.7);
        const rudolph = !sleigh && inside(7.5, 9.1, -0.9, 0.6);
        if (!sleigh && !rudolph && !inside(3.3, 7.5, -0.8, 0.6))
            return false;
        if (f.calm > 0)
            return true;        // still busy with the previous hit
        f.calm = 0.35;
        f.shake = 1;
        if (sleigh)
            this._hitSanta(f, r >= 40);
        else if (rudolph)
            this._hitRudolph(f);
        else
            this._hitDeer(f);
        return true;
    }

    // Every event counts once per flight.
    _report(f, event, unitX) {
        if (f.told.has(event))
            return;
        f.told.add(event);
        this._tell(event, this._screenX(f, unitX), f.y + f.h);
    }

    // Each hit makes it worse; a big snowball skips straight to the worst.
    _hitSanta(f, big) {
        f.hits = big ? Math.max(3, f.hits + 1) : f.hits + 1;
        f.mood.angry = true;
        if (!f.mood.hatless) {
            f.mood.hatless = true;
            this._drop(f, 'hat', 1.8, -1.1);
        }
        if (f.hits >= 2 && !f.mood.robbed) {
            f.mood.robbed = true;
            for (let i = 0; i < 5; i++)
                this._drop(f, wrapUp(), 0.8, -1.0);
            this._report(f, 'robbed', 1);
        }
        if (f.hits >= 3) {
            f.loop = 1;
            f.volley = 5;
            f.reload = 1.3;
            this._report(f, 'naughty', 1.5);
        }
        this._report(f, 'santa', 2);
        f.frames.forEach(a => a.queue_repaint());
        this._say(f, 1.8, f.hits === 1 ? 'Ho ho… HEY! My hat!'
            : f.hits === 2 ? 'The presents!!'
                : f.hits === 3 ? "That's it. NAUGHTY LIST!"
                    : pick(['Coal for you!', 'Again?!', 'I know where you live!']));
    }

    _hitDeer(f) {
        f.rush = 2.2;
        this._report(f, 'deer', 5.2);
        this._say(f, 5.2, pick(['Watch the antlers!', 'Do I look like a snowman?!', 'Rude!']));
    }

    _hitRudolph(f) {
        f.nose = 5;
        this._report(f, 'rudolph', 8);
        this._say(f, 8.2, pick(['My nose!!', 'Who turned off the light?', 'Not the nose!']));
    }

    _say(f, unitX, text) {
        f.bubble?.destroy();
        f.bubble = createBubble(text);
        this._layer.add_child(f.bubble);
        f.bubbleAt = unitX;
        f.bubbleLeft = 2.6;
    }

    _screenX(f, unitX) {
        return f.dir > 0 ? f.x + unitX * f.u : f.x + f.w - unitX * f.u;
    }

    _drop(f, kind, unitX, unitY) {
        this._lose(kind, this._screenX(f, unitX), f.y + (TEAM_Y + unitY) * f.u,
            f.dir * FLYBY_SPEED * 0.5 + rand(-110, 110), -rand(180, 340));
    }

    // Returns true while Santa is in the air.
    step(dt) {
        const f = this._flight;
        if (!f) {
            this._wait -= dt * this.eager;
            if (this._wait <= 0)
                this.launch();
            return !!this._flight;
        }
        f.t += dt;
        for (const key of ['calm', 'rush', 'nose', 'bubbleLeft'])
            f[key] = Math.max(0, f[key] - dt);
        f.shake *= Math.exp(-2.2 * dt);
        f.loop = Math.max(0, f.loop - dt / 1.2);
        f.dist += FLYBY_SPEED * (1 + 1.6 * Math.min(1, f.rush)) * dt;
        const p = f.dist / f.length;
        if (p >= 1) {
            this._end();
            return false;
        }
        if (f.gift && p > 0.5) {
            f.gift = false;
            this._drop(f, wrapUp(), 0.8, -1.0);
            if (!f.mood.angry)
                this._say(f, 1.8, pick(['Merry Christmas!', 'God jul!', 'Ho ho ho!']));
        }
        const travelled = p * f.length - f.w;
        const x = f.dir > 0 ? travelled : this._w - travelled - f.w;
        const y = f.baseY - f.climb * p + 16 * Math.sin(f.t * 0.9) +
            9 * f.shake * Math.sin(f.t * 21);
        f.x = x;
        f.y = y;
        f.root.translation_x = x;
        f.root.translation_y = y;
        // A full loop when it's really too much, a wobble otherwise.
        const eased = f.loop * f.loop * (3 - 2 * f.loop);
        f.root.rotation_angle_z = f.dir * (-2 + 2.5 * Math.cos(f.t * 0.9) +
            11 * f.shake * Math.sin(f.t * 16) + 360 * eased);

        if (f.volley > 0 && (f.reload -= dt) <= 0) {
            f.volley--;
            f.reload = 0.28;
            this._throwBall(this._screenX(f, 2.4), y + (TEAM_Y - 1.2) * f.u);
            if (f.volley === 0)
                f.rush = 60;    // and off he goes
        }

        if (f.bubble) {
            if (f.bubbleLeft <= 0) {
                f.bubble.destroy();
                f.bubble = null;
            } else {
                const bw = f.bubble.width;
                f.bubble.translation_x = Math.round(Math.min(this._w - bw - 8,
                    Math.max(8, this._screenX(f, f.bubbleAt) - bw / 2)));
                f.bubble.translation_y = Math.round(Math.max(6, y - 22));
                f.bubble.opacity = 255 * Math.min(1, f.bubbleLeft * 3);
            }
        }

        const frame = Math.floor(f.t * 13 + f.dist * 0.03) % FRAMES;
        if (frame !== f.shown) {
            if (f.shown >= 0)
                f.frames[f.shown].opacity = 0;
            f.frames[frame].opacity = 255;
            f.shown = frame;
        }
        // After a hit Rudolph's nose goes out, then runs through the colours.
        const colours = this._tex.lights;
        const recovering = f.nose > 0 && f.nose < 4;
        f.glow.content = colours[recovering ? Math.floor(f.nose * 6) % colours.length : 0];
        f.glow.opacity = f.nose >= 4 ? 0 : recovering ? 255 : 190 + 65 * Math.sin(f.t * 5);

        // Glitter trailing behind the sleigh
        f.due += dt * 18;
        while (f.due >= 1) {
            f.due--;
            const s = f.sparks[f.next];
            f.next = (f.next + 1) % f.sparks.length;
            const size = rand(10, 24);
            s.life = s.full = rand(1.2, 2.3);
            s.x = (f.dir > 0 ? x + f.u * 0.5 : x + f.w - f.u * 0.5) + rand(-15, 15);
            s.y = y + (TEAM_Y + rand(0, 0.7)) * f.u;
            s.actor.set_size(size, size);
        }
        for (const s of f.sparks) {
            if (s.life <= 0)
                continue;
            s.life -= dt;
            s.y += 22 * dt;
            s.actor.translation_x = s.x;
            s.actor.translation_y = s.y;
            s.actor.opacity = Math.max(0, 255 * s.life / s.full * (0.65 + 0.35 * Math.sin(s.life * 22)));
        }
        return true;
    }
}
