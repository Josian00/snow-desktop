// SPDX-License-Identifier: GPL-2.0-or-later
// The snow scene for one monitor: flakes, snow cover, snowballs and snowmen.
import Clutter from 'gi://Clutter';
import Cairo from 'cairo';
import St from 'gi://St';

import {Santa} from './christmas.js';
import {Deco} from './deco.js';
import {Flurry, SHADES} from './flakes.js';
import {Fisher} from './fisher.js';
import {Loot} from './loot.js';
import {Notes} from './notes.js';
import {Trees} from './trees.js';
import {Village} from './village.js';
import {Visitors} from './visitors.js';
import {wrapUp} from './wardrobe.js';
import {Wonders} from './wonders.js';

// ---- Things you may want to tweak ----
const FLAKES_PER_MEGAPIXEL = 75;
const SNOW_DEPTH = 48;          // average starting depth, px
const REFILL = 0.35;            // how much each landing flake adds
const MAX_RADIUS = 130;         // biggest snowball, px
const GROWTH = 4.5;             // how fast balls grow while rolling
const MAX_BALLS = 40;
// --------------------------------------

const COL = 6;                  // width of one snow column, px
const STRIP = 150;              // height of the area snow is drawn in, px
const MIN_DEPTH = 7;
const SCOOP_RADIUS = 13;
const SCOOP_HEIGHT = 24;        // clicks this close to the bottom always scoop
const GRAVITY = 1900;
const SMASH_SPEED = 800;        // impact speed at which a small ball bursts
const SMASH_SPEED_BIG = 520;    // the same for a big one
const WRECKER = 40;             // thrown balls from this radius destroy snowmen
const CRUMBLE_RADIUS = 20;      // balls chipped smaller than this fall apart
const SPLAT_SPEED = 1150;
const THROW_SPEED = 500;
const PARTICLES = 240;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand = (lo, hi) => lo + Math.random() * (hi - lo);

export class Scene {
    // game keeps the stars and the collection, for all monitors together.
    constructor(parent, area, textures, saved, game) {
        this._tex = textures;
        this._game = game;
        const tell = (event, x, y, data) => game.tell(event, this, x, y, data);
        this.w = area.width;
        this.h = area.height;
        this.balls = [];
        this._held = null;
        this._grab = null;
        this._time = 0;
        this._groundDirty = true;       // changed by the user, shown at once
        this._groundStale = false;      // changed by falling snow, shown now and then
        this._groundAge = this._snowAge = 0;

        this.actor = new Clutter.Actor({
            name: 'snow-scene',
            x: area.x, y: area.y, width: this.w, height: this.h,
            clip_to_allocation: true,
        });
        parent.add_child(this.actor);
        this._listen(this.actor);
        // Falling snow changes the whole picture in every frame anyway. Saying so
        // for one big rectangle, wider than anything that sticks out of the scene,
        // spares the graphics card from cutting out a complicated shape.
        const {x, y, width, height} = area.monitor;
        this._canvas = new Clutter.Actor({x: x - width, y: y - height, width: 3 * width, height: 3 * height});
        this.actor.add_child(this._canvas);

        this._createGround(saved);
        this._backFlakes = this._layer();
        const smoke = (x, y, scale, what = 'smoke', light = 1) => this._puff(what, x, y, scale, light);
        const sparkle = (x, y) => this._spray(x, y, 50, 420, 15, this._tex.lights);
        this.village = new Village(this._layer(), area.monitor, textures, smoke, sparkle, tell);
        this.wonders = new Wonders(this.village, textures, game, this, {
            smoke, sparkle, tell, say: (...args) => this._notes.say(...args),
            splash: (x, y, count) => this._spray(x, y, count, 190, 5),
            give: (kind, x, y) => this.loot.add(kind, x, y, rand(-70, 70), -300),
        });
        const mountains = this._layer();
        this.fisher = new Fisher(this._layer(), area.monitor, textures,
            (x, y, count) => this._spray(x, y, count, 190, 5), game, tell);
        this._santa = new Santa(this._layer(), this.w, this.h, textures,
            (x, y) => this._throwAtPointer(x, y), (...item) => this.loot.add(...item),
            game.pages, tell);
        this.visitors = new Visitors({
            walkers: this._layer(), mountains, width: this.w, village: this.village,
            surface: x => this.surface(x),
            say: (...args) => this._notes.say(...args),
            caught: (who, x, y) => {
                this.loot.add(wrapUp(true), x, y, rand(-60, 60), -320);
                tell('visitor', x, y - 40, {who});
            },
            struck: (who, x, y, fights) => {
                tell('animal', x, y, {who});
                if (fights)
                    tell('moose', x, y);
            },
            throwBack: (x, y) => {
                this._spray(x, y + 25, 14, 330, 8);
                this._throwAtPointer(x, y);
            },
        });
        this._trees = new Trees(this._layer(), this.w, this.h, textures, saved?.trees,
            actor => this._listen(actor), tree => this.loot.shake(tree));
        this._heldTree = this._heldItem = null;

        // Invisible strip that receives clicks on the snow itself.
        this._hit = new Clutter.Actor({reactive: true, width: this.w});
        this._listen(this._hit);
        this.actor.add_child(this._hit);

        this._ballLayer = this._layer();
        this.loot = new Loot(this._layer(), this.w, this.h, {
            balls: () => this.balls,
            trees: this._trees,
            summits: () => this.fisher.summits(),
            fisher: this.fisher,
            wonders: this.wonders,
            confetti: (x, y) => this._spray(x, y, 34, 420, 15, this._tex.lights),
            puff: (...args) => this._puff(...args),
            found: () => game.found,
            tell,
            listen: actor => this._listen(actor),
        });
        this._ground = new St.DrawingArea({y: this.h - STRIP, width: this.w, height: STRIP});
        this._ground.connect('repaint', a => this._drawGround(a));
        this.actor.add_child(this._ground);
        this._trees.addGlow(this._layer());     // on top of the snow it lights up
        this._frontFlakes = this._layer();
        this._notes = new Notes(this._layer(), this.w);
        this._wishOpen = 0;

        this._createFlakes();
        this._createParticles();
        this._restoreBalls(saved);
        this._updateHitStrip();
        this._sync();
        this.loot.restore(saved?.loot);
        // Whatever is lying around already belongs in the book.
        this.loot.items.forEach(i => game.find(i.kind));
        this.refresh(false);
    }

    // ---- The game ----

    // Shows what has been bought and won; new buildings with some glitter.
    refresh(celebrate = true) {
        this.village.show(id => this._game.level(id), celebrate);
        this.wonders.show(celebrate);
        this._santa.eager = this._game.eager;
        this._trees.dancing = this._game.pages.has('ornaments');
        this.fisher.showRewards();
    }

    get trees() {
        return this._trees.trees;
    }

    // A new tree appears with some glitter; false if there are too many.
    plant(style) {
        const tree = this._trees.plant(style);
        if (tree) {
            this._spray(tree.x, this.h - tree.size * 0.6, 44, 420, 15, this._tex.lights);
            this.onActivity?.();
        }
        return !!tree;
    }

    fell(tree) {
        if (this._heldTree === tree)
            this._endGrab();
        this._spray(tree.x, this.h - tree.size * 0.6, 40, 380, 8);
        this._trees.remove(tree);
        this.onActivity?.();
    }

    // steps: how many notches of the mouse wheel
    scaleTree(tree, steps) {
        this._trees.resize(tree, tree.size * 1.07 ** steps);
        this.onActivity?.();
    }

    // Is something being held?
    get busy() {
        return !!(this._held || this._heldItem || this._heldTree);
    }

    float(text, x, y, colour) {
        this._notes.float(text, x, y, colour);
    }

    announce(title, about) {
        this._notes.announce(title, about);
        this.village.celebrate(4);
    }

    // Somebody has rung the bell. Returns false if Santa is here already.
    callSanta() {
        if (!this._santa.call())
            return false;
        this.wonders.ding();
        this.onActivity?.();
        return true;
    }

    // Opens the bubble of whoever has a wish for a while.
    showWish() {
        this._wishOpen = 9;
    }

    _wishSpot(who) {
        return who === 'cat' ? this.fisher.catSpot : this.village.place(2000, 985);
    }

    thank(who, text) {
        if (!this.fisher.visible)
            return;
        const [x, y] = this._wishSpot(who);
        this._notes.say(text, x, y - 36, 3.5);
    }

    _stepWish(dt) {
        this._wishOpen = Math.max(0, this._wishOpen - dt);
        const game = this._game;
        const text = !game.wish || !this.fisher.visible ? null : this._wishOpen > 0 ? game.wishText : '…';
        const [x, y] = text ? this._wishSpot(game.wishFrom) : [0, 0];
        this._notes.showWish(text, x, y, () => (this._wishOpen = this._wishOpen > 0 ? 0 : 9));
    }

    // Sold things vanish in a little cloud of glitter.
    clear(items) {
        for (const item of items) {
            this._spray(item.x, item.y, 7, 260, 13, [this._tex.lights[1]]);
            this.loot.remove(item);
        }
        this.onActivity?.();
    }

    // Something from the shop or the book falls from the sky.
    deliver(kind, props = {}) {
        const item = this.loot.add(kind, rand(0.3, 0.7) * this.w, 30);
        Object.assign(item, props);
        this.onActivity?.();
        return item;
    }

    // During a drag, events go to the actor that was pressed or, if the pointer
    // is grabbed, to the scene itself, so both need the handlers.
    _listen(actor) {
        for (const name of ['button-press-event', 'motion-event', 'button-release-event', 'scroll-event'])
            actor.connect(name, (_a, event) => this._onEvent(name, event));
    }

    _layer() {
        const layer = new Clutter.Actor({width: this.w, height: this.h});
        this.actor.add_child(layer);
        return layer;
    }

    // ---- Snow cover ----

    _createGround(saved) {
        const n = Math.ceil(this.w / COL) + 1;
        const p = Math.random() * 6;
        this._base = Array.from({length: n}, (_, i) => {
            const x = i * COL;
            return SNOW_DEPTH + 13 * Math.sin(x / 210 + p) + 6 * Math.sin(x / 83 + 2 * p);
        });
        const old = saved?.depth;
        this._depth = this._base.map((b, i) =>
            Number.isFinite(old?.[i]) ? clamp(old[i], MIN_DEPTH, STRIP - 10) : b);
        this._crest = Math.max(...this._depth);
    }

    depthAt(x) {
        const f = clamp(x / COL, 0, this._depth.length - 1.001);
        const i = Math.floor(f);
        return this._depth[i] + (this._depth[i + 1] - this._depth[i]) * (f - i);
    }

    surface(x) {
        return this.h - this.depthAt(x);
    }

    // Adds (or with a negative amount, removes) snow in a soft mound around x.
    _addSnow(x, width, amount, slowly = false) {
        const from = Math.max(0, Math.floor((x - width) / COL));
        const to = Math.min(this._depth.length - 1, Math.ceil((x + width) / COL));
        for (let i = from; i <= to; i++) {
            const t = (i * COL - x) / width;
            if (Math.abs(t) < 1) {
                this._depth[i] = clamp(this._depth[i] + amount * (1 - t * t) ** 2,
                    MIN_DEPTH, STRIP - 10);
            }
        }
        this._crest = Math.max(...this._depth);
        if (slowly)
            this._groundStale = true;
        else
            this._groundDirty = true;
    }

    _smoothGround() {
        const d = this._depth;
        let change = 0;
        for (let i = 1; i < d.length - 1; i++) {
            const mean = (d[i - 1] + d[i + 1]) / 2;
            d[i] += (mean - d[i]) * 0.12;
            change = Math.max(change, Math.abs(mean - d[i]));
        }
        this._crest = Math.max(...d);
        // Bumps that are still visibly settling
        if (change > 0.6)
            this._groundDirty = true;
        else
            this._groundStale = true;
    }

    _updateHitStrip() {
        const height = Math.max(SCOOP_HEIGHT, ...this._depth);
        this._hit.set_position(0, this.h - height);
        this._hit.height = height;
    }

    _drawGround(area) {
        const cr = area.get_context();
        const [w, h] = area.get_surface_size();
        cr.scale(w / this.w, h / STRIP);
        const d = this._depth;
        const trace = () => {
            cr.moveTo(0, STRIP - d[0]);
            for (let i = 1; i < d.length; i++)
                cr.lineTo(i * COL, STRIP - d[i]);
        };
        trace();
        cr.lineTo(this.w + COL, STRIP);
        cr.lineTo(0, STRIP);
        cr.closePath();
        const g = new Cairo.LinearGradient(0, STRIP - SNOW_DEPTH - 25, 0, STRIP);
        g.addColorStopRGBA(0, 0.55, 0.64, 0.74, 1);
        g.addColorStopRGBA(0.45, 0.37, 0.46, 0.57, 1);
        g.addColorStopRGBA(1, 0.17, 0.23, 0.32, 1);
        cr.setSource(g);
        cr.fill();
        trace();
        cr.setSourceRGBA(0.72, 0.81, 0.88, 0.75);
        cr.setLineWidth(3);
        cr.stroke();
        cr.$dispose();
    }

    // ---- Falling snow ----

    _createFlakes() {
        const count = Math.round(this.w * this.h / 1e6 * FLAKES_PER_MEGAPIXEL);
        this._flakes = [];
        const shades = Array.from({length: SHADES}, (_, i) => 145 + i * 30);
        const layers = [this._backFlakes, this._frontFlakes].map(parent => {
            const flurry = new Flurry({width: this.w, height: this.h}).setup(this._tex.flake, shades);
            parent.add_child(flurry);
            return flurry;
        });
        for (let i = 0; i < count; i++) {
            const near = Math.random() ** 2;
            const size = 3 + near * 8;
            const shade = clamp(Math.round((rand(130, 190) + near * 60 - 145) / 30), 0, SHADES - 1);
            this._flakes.push({
                box: layers[near > 0.45 ? 1 : 0].addFlake(size, shade), size,
                x: rand(0, this.w), y: rand(-20, this.h),
                speed: 28 + near * 75 + rand(0, 18),
                sway: rand(6, 26), phase: rand(0, 6.28), rate: rand(0.4, 1.2),
            });
        }
    }

    _stepFlakes(dt) {
        const wind = 14 * Math.sin(this._time * 0.13) + 9 * Math.sin(this._time * 0.37);
        const highest = this.h - this._crest - 1;
        for (const f of this._flakes) {
            f.y += f.speed * dt;
            f.x += (wind + f.sway * Math.sin(this._time * f.rate + f.phase)) * dt;
            if (f.x < -12)
                f.x += this.w + 20;
            else if (f.x > this.w + 12)
                f.x -= this.w + 20;
            if (f.y > highest && f.y > this.surface(f.x)) {
                const i = clamp(Math.round(f.x / COL), 0, this._depth.length - 1);
                if (this._depth[i] < this._base[i] * 1.35) {
                    // Worn patches fill up again much faster.
                    const missing = clamp(1 - this._depth[i] / this._base[i], 0, 1);
                    this._addSnow(f.x, 26, REFILL * (1 + 9 * missing), true);
                }
                f.y = -14;
                f.x = rand(0, this.w);
            }
            f.box.set_origin(f.x, f.y);
        }
        this._canvas.queue_redraw();
    }

    // ---- Snow spray ----

    _createParticles() {
        this._particles = Array.from({length: PARTICLES}, () => {
            const actor = new Clutter.Actor({content: this._tex.flake, visible: false});
            this._frontFlakes.add_child(actor);
            return {actor, life: 0};
        });
        this._nextParticle = 0;
    }

    // contents: textures to choose from instead of plain snow.
    _spray(x, y, count, speed, size, contents = null) {
        for (let i = 0; i < count; i++) {
            const p = this._particles[this._nextParticle];
            this._nextParticle = (this._nextParticle + 1) % PARTICLES;
            const angle = rand(-Math.PI, 0), v = rand(0.2, 1) * speed;
            const s = rand(0.5, 1.3) * size;
            Object.assign(p, {
                x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
                life: rand(0.4, 0.9), soft: 0,
            });
            p.actor.scale_x = p.actor.scale_y = 1;
            p.actor.content = contents
                ? contents[Math.floor(Math.random() * contents.length)] : this._tex.flake;
            p.actor.set_size(s, s);
            p.actor.translation_x = x;
            p.actor.translation_y = y;
            p.actor.show();
        }
    }

    // A single wisp of 'smoke', or 'glitter' in the colour of the given light.
    _puff(what, x, y, scale = 1, light = 1) {
        const p = this._particles[this._nextParticle];
        this._nextParticle = (this._nextParticle + 1) % PARTICLES;
        const smoke = what === 'smoke';
        const size = (smoke ? rand(9, 14) : rand(7, 15)) * scale;
        const life = smoke ? rand(1.8, 2.6) : rand(0.7, 1.4);
        Object.assign(p, {
            x: x - size / 2, y: y - size / 2, life, full: life, soft: smoke ? 120 : 255, grow: smoke ? 1.6 : 0,
            vx: (smoke ? rand(2, 12) : rand(-8, 8)) * scale, vy: (smoke ? -rand(20, 32) : rand(4, 20)) * scale,
        });
        p.actor.content = smoke ? this._tex.flake : this._tex.lights[light];
        p.actor.set_size(size, size);
        p.actor.set_pivot_point(0.5, 0.5);
        p.actor.scale_x = p.actor.scale_y = 1;
        p.actor.opacity = 0;
        p.actor.show();
    }

    _stepParticles(dt) {
        let any = false;
        for (const p of this._particles) {
            if (p.life <= 0)
                continue;
            p.life -= dt;
            if (p.soft) {
                // Drifts instead of falling, and doesn't need a high frame rate
                if (p.life <= 0) {
                    p.actor.hide();
                    continue;
                }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                const t = 1 - p.life / p.full;
                p.actor.scale_x = p.actor.scale_y = 1 + p.grow * t;
                p.actor.opacity = p.soft * Math.min(1, t * 6) * (1 - t);
                p.actor.translation_x = p.x;
                p.actor.translation_y = p.y;
                continue;
            }
            p.vy += GRAVITY * 0.6 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.life <= 0 || p.y > this.surface(p.x)) {
                p.life = 0;
                p.actor.hide();
                continue;
            }
            any = true;
            p.actor.opacity = 255 * Math.min(1, p.life * 3);
            p.actor.translation_x = p.x;
            p.actor.translation_y = p.y;
        }
        return any;
    }

    // ---- Snowballs ----

    _createBall(x, y, r, rot = Math.random() * 360) {
        const actor = new Clutter.Actor({reactive: true});
        const skin = new Clutter.Actor({content: this._tex.ball});
        const lumps = new Clutter.Actor({content: this._tex.lumps});
        lumps.set_pivot_point(0.5, 0.5);
        actor.add_child(skin);
        actor.add_child(lumps);
        this._listen(actor);
        this._ballLayer.add_child(actor);

        const ball = {
            actor, skin, lumps, deco: null, role: null, shownR: 0,
            x, y, r, rot, vx: 0, vy: 0,
            parent: null, child: null, asleep: false, thrown: false, fragile: false, fuse: 0,
            hat: null, scarf: null, jacket: null, arms: null, nose: null, buttons: null, time: 0,
            paid: false,                    // has earned its star
            fromX: x, fromY: y,             // where it was let go
        };
        this.balls.push(ball);
        if (this.balls.length > MAX_BALLS) {
            const oldest = this.balls.find(b => !b.parent && !b.child && b !== ball);
            if (oldest)
                this._removeBall(oldest);
        }
        return ball;
    }

    _removeBall(ball) {
        this.loot.popOff(ball);
        this._detach(ball);
        if (ball.child)
            this._detach(ball.child);
        this.balls.splice(this.balls.indexOf(ball), 1);
        ball.actor.destroy();
        this._updateRoles();
        this._wake();
    }

    _wake() {
        for (const b of this.balls)
            b.asleep = false;
    }

    _root(ball) {
        while (ball.parent)
            ball = ball.parent;
        return ball;
    }

    _top(ball) {
        while (ball.child)
            ball = ball.child;
        return ball;
    }

    _count(ball) {
        let n = 1;
        for (let b = ball.child; b; b = b.child)
            n++;
        return n;
    }

    _detach(ball) {
        if (!ball.parent)
            return;
        ball.parent.child = null;
        ball.parent = null;
        this._updateRoles();
        this._wake();
    }

    _attach(ball, parent) {
        ball.parent = parent;
        parent.child = ball;
        this.loot.popOff(parent, true);
        ball.vx = ball.vy = 0;
        for (let b = ball; b; b = b.child)
            this._ballLayer.set_child_above_sibling(b.actor, null);
        this._updateRoles();
        this._spray(ball.x, ball.y + ball.r * 0.8, 8, 130, 6);
    }

    // Three or more stacked balls become a snowman: the top one is the head,
    // the next has the arms, and any others above the base get buttons.
    _updateRoles() {
        for (const ball of this.balls) {
            let role = null;
            if (ball.parent && this._count(this._root(ball)) >= 3) {
                if (!ball.child)
                    role = 'head';
                else
                    role = ball.child.child ? 'belly' : 'torso';
            }
            if (role === ball.role)
                continue;
            ball.role = role;
            ball.deco?.destroy();
            ball.deco = null;
            if (role)
                ball.deco = new Deco(ball, role);
            ball.shownR = 0;
        }
    }

    _smash(ball) {
        this._spray(ball.x, ball.y, Math.round(clamp(ball.r * 0.8, 12, 70)),
            260 + ball.r * 3, 5 + ball.r * 0.12);
        if (this._game.pages.has('buttons'))
            this._spray(ball.x, ball.y, Math.round(clamp(ball.r * 0.5, 9, 40)), 300 + ball.r * 3, 14, this._tex.lights);
        if (this.surface(ball.x) - ball.y < 250)
            this._addSnow(ball.x, ball.r * 1.8 + 12, ball.r * 0.22);
        this._removeBall(ball);
    }

    _trackThrow(dt) {
        // Smoothed pointer speed, used when something is let go.
        const k = Math.min(1, dt * 18);
        this._throwX += ((this._px - this._lastPx) / dt - this._throwX) * k;
        this._throwY += ((this._py - this._lastPy) / dt - this._throwY) * k;
        this._lastPx = this._px;
        this._lastPy = this._py;
    }

    _stepHeld(dt) {
        const b = this._held;
        const oldX = b.x;
        b.x = clamp(this._px + this._offX, b.r, this.w - b.r);
        b.y = this._py + this._offY;
        const floor = this.surface(b.x) - b.r * 0.82;
        const touching = b.y >= floor - 3;
        b.y = clamp(b.y, b.r, floor);

        const dx = b.x - oldX, dist = Math.abs(dx);
        if (touching && dist > 0.1) {
            b.rot += dx / b.r * 57.3;
            if (!b.child && b.r < MAX_RADIUS) {
                // Grows slower where the snow is nearly used up.
                const rate = this.depthAt(b.x) > MIN_DEPTH + 2 ? GROWTH : GROWTH * 0.35;
                b.r = Math.min(MAX_RADIUS, Math.sqrt(b.r * b.r + rate * dist));
                if (b.r === MAX_RADIUS)
                    this._game.tell('giant', this, b.x, b.y);
                this._addSnow(b.x, b.r * 0.8 + 6, -Math.min(4, dist * 0.09));
                if (Math.random() < dist * 0.03)
                    this._spray(b.x - Math.sign(dx) * b.r * 0.6, b.y + b.r * 0.7, 1, 120, 5);
            }
        }
        this._trackThrow(dt);
    }

    _stepBalls(dt) {
        let moving = false;
        for (const b of [...this.balls]) {
            if (b.parent || b === this._held || b.asleep || !this.balls.includes(b))
                continue;
            b.vy += GRAVITY * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;

            if (b.x < b.r || b.x > this.w - b.r) {
                b.x = clamp(b.x, b.r, this.w - b.r);
                b.vx *= -0.35;
            }
            // Santa's own snowballs burst when they reach the pointer.
            if (b.fuse > 0 && (b.fuse -= dt) <= 0) {
                this._smash(b);
                continue;
            }
            if (!b.fragile && !b.child && this._santa.hit(b.x, b.y, b.r)) {
                this._longShot(b);
                this._smash(b);
                continue;
            }
            if (b.thrown && !b.child && this.fisher.hit(b.x, b.y, b.r, b.vy)) {
                this._smash(b);
                continue;
            }
            if (b.thrown && !b.child && this.visitors.hit(b.x, b.y, b.r)) {
                this._smash(b);
                continue;
            }
            if (b.thrown && !b.child && this.wonders.hit(b.x, b.y, b.r)) {
                this._longShot(b);
                this._smash(b);
                continue;
            }
            if (this._collide(b))
                continue;

            const floor = this.surface(b.x) - b.r * 0.82;
            if (b.y >= floor) {
                if (b.fragile || (b.thrown && b.vy > SPLAT_SPEED && !b.child)) {
                    this._smash(b);
                    continue;
                }
                if (b.vy > 250) {
                    this._spray(b.x, b.y + b.r * 0.7, Math.min(16, Math.round(b.r / 3)),
                        b.vy * 0.25, 6);
                    this._addSnow(b.x, b.r, -Math.min(6, b.vy * 0.004));
                }
                b.y = floor;
                b.vy = b.vy > 420 ? -b.vy * 0.18 : 0;
                b.vx *= Math.exp(-2.6 * dt);
                b.rot += b.vx * dt / b.r * 57.3;
                if (Math.abs(b.vx) < 6 && b.vy === 0) {
                    b.vx = 0;
                    b.asleep = true;
                    b.thrown = false;
                    continue;
                }
            } else {
                b.rot += b.vx * dt / b.r * 30;
            }
            moving = true;
        }
        return moving;
    }

    // Returns true if ball b was destroyed or stuck onto another ball.
    _collide(b) {
        for (const t of this.balls) {
            if (t === b || t === this._held || this._root(t) === b ||
                (this._held && this._root(t) === this._held))
                continue;
            const dx = b.x - t.x, dy = b.y - t.y;
            const dist = Math.hypot(dx, dy) || 1;
            const reach = (b.r + t.r) * 0.9;
            if (dist >= reach)
                continue;

            // Pieces of a wrecked snowman fly freely until they hit the ground.
            if (b.fragile || t.fragile)
                continue;

            const speed = Math.hypot(b.vx - t.vx, b.vy - t.vy);
            const needed = b.r >= WRECKER ? SMASH_SPEED_BIG : SMASH_SPEED;
            if (b.thrown && speed > needed && !b.child) {
                if (this._count(this._root(t)) >= 3) {
                    this._longShot(b);
                    if (b.r >= WRECKER)
                        this._game.tell('wreck', this, t.x, t.y);
                }
                if (b.r >= WRECKER)
                    this._wreck(t, b.vx);
                else
                    this._chip(t, b);
                this._smash(b);
                return true;
            }

            const fits = !t.child && b.vy >= 0 && dy < 0 &&
                Math.abs(dx) < Math.max(t.r, b.r * 0.6) * 0.7;
            if (fits) {
                this._attach(b, t);
                return true;
            }

            // Otherwise bump apart.
            const nx = Math.abs(dx) < 1 ? (Math.random() < 0.5 ? -0.5 : 0.5) : dx / dist;
            const ny = dy / dist;
            b.x += nx * (reach - dist);
            b.y += ny * (reach - dist);
            const into = b.vx * nx + b.vy * ny;
            if (into < 0) {
                b.vx -= 1.25 * into * nx;
                b.vy -= 1.25 * into * ny;
            }
            if (dy < -t.r * 0.5)
                b.vx += Math.sign(nx) * 12;
        }
        return false;
    }

    _longShot(b) {
        if (b.thrown && Math.hypot(b.x - b.fromX, b.y - b.fromY) > this.w / 2)
            this._game.tell('long', this, b.x, b.y - 30);
    }

    // Santa aims at the mouse pointer. These balls pass through snowmen.
    _throwAtPointer(x, y) {
        const [px, py] = global.get_pointer();
        const tx = clamp(px - this.actor.x, 20, this.w - 20) + rand(-25, 25);
        const ty = clamp(py - this.actor.y, 20, this.h - 20) + rand(-15, 15);
        const time = clamp(Math.hypot(tx - x, ty - y) / 1100, 0.35, 0.9);
        const ball = this._createBall(x, y, SCOOP_RADIUS);
        ball.vx = (tx - x) / time;
        ball.vy = (ty - y) / time - GRAVITY * time / 2;
        ball.fragile = true;
        ball.fuse = time;
    }

    // A big hit: the ball that was hit and all below it burst at once, those
    // above are flung off and shatter when they land.
    _wreck(hit, vx) {
        const above = [], burst = [];
        for (let b = hit.child; b; b = b.child)
            above.push(b);
        for (let b = hit; b; b = b.parent)
            burst.push(b);
        for (const b of above) {
            this._detach(b);
            b.fragile = true;
            b.vx = vx * rand(0.2, 0.5) + rand(-120, 120);
            b.vy = -rand(200, 480);
        }
        burst.forEach(b => this._smash(b));
    }

    // A small hit: knocks stacked balls off and wears big ones down.
    _chip(t, b) {
        const push = b.vx * (b.r / t.r) * 0.6;
        t.r = Math.sqrt(Math.max(0, t.r * t.r - 4 * b.r * b.r));
        if (t.r < CRUMBLE_RADIUS) {
            t.r = Math.max(t.r, SCOOP_RADIUS);
            this._smash(t);
        } else if (t.parent) {
            this._detach(t);
            t.vx = push;
            t.vy = -180;
        } else if (!t.child) {
            t.vx += push * 0.6;
            t.asleep = false;
        }
        this._wake();
    }

    // Copies the simulation state to the actors.
    _sync() {
        for (const root of this.balls) {
            if (root.parent)
                continue;
            for (let b = root; b; b = b.child) {
                if (b.parent) {
                    b.x = b.parent.x;
                    // Sink in by a share of the smaller ball, so a big one
                    // never swallows a small one underneath it.
                    b.y = b.parent.y - b.parent.r - b.r + 0.46 * Math.min(b.parent.r, b.r);
                }
                if (Math.abs(b.shownR - b.r) > 0.2) {
                    b.shownR = b.r;
                    const d = b.r * 2;
                    b.actor.set_size(d, d);
                    b.skin.set_size(d, d);
                    b.lumps.set_size(d, d);
                    b.deco?.resize(b.r);
                }
                const x = b.x - b.shownR, y = b.y - b.shownR;
                if (b.shownX !== x || b.shownY !== y || b.shownRot !== b.rot) {
                    b.actor.translation_x = b.shownX = x;
                    b.actor.translation_y = b.shownY = y;
                    b.lumps.rotation_angle_z = b.shownRot = b.rot;
                }
            }
        }
    }

    // ---- Mouse ----

    _ballAt(x, y) {
        for (const actor of this._ballLayer.get_children().reverse()) {
            const ball = this.balls.find(b => b.actor === actor);
            if (ball && Math.hypot(x - ball.x, y - ball.y) <= ball.r)
                return ball;
        }
        return null;
    }

    // The wheel, or two fingers, makes the tree under the pointer grow or shrink.
    _onScroll(event, x, y) {
        const tree = this._heldTree ?? (this._ballAt(x, y) || y >= this.surface(x) - 4 ? null : this._trees.at(x, y));
        if (!tree)
            return Clutter.EVENT_PROPAGATE;
        const {UP, DOWN, SMOOTH} = Clutter.ScrollDirection, direction = event.get_scroll_direction();
        // Wheels report every notch twice
        if (event.get_flags() & Clutter.EventFlags.POINTER_EMULATED)
            return Clutter.EVENT_STOP;
        if (direction === SMOOTH)
            this.scaleTree(tree, -event.get_scroll_delta()[1]);
        else if (direction === UP || direction === DOWN)
            this.scaleTree(tree, direction === UP ? 1 : -1);
        return Clutter.EVENT_STOP;
    }

    _onEvent(name, event) {
        const [sx, sy] = event.get_coords();
        const x = sx - this.actor.x, y = sy - this.actor.y;

        if (name === 'scroll-event')
            return this._onScroll(event, x, y);
        if (this._heldItem) {
            this._heldItem.x = this._px = x + this._offX;
            this._heldItem.y = this._py = y + this._offY;
            this._dragged ||= Math.hypot(x - this._pressX, y - this._pressY) > 6;
            if (name === 'button-release-event' && event.get_button() === 1) {
                const item = this._heldItem;
                this._endGrab();
                // A click opens a present, dragging moves it.
                if (item.slot === 'present' && !this._dragged) {
                    this.loot.open(item);
                    return Clutter.EVENT_STOP;
                }
                this.loot.drop(item, clamp(this._throwX, -900, 900), clamp(this._throwY, -900, 300));
            }
            return Clutter.EVENT_STOP;
        }
        if (this._heldTree) {
            if (name === 'motion-event')
                this._trees.move(this._heldTree, x + this._offX);
            else if (name === 'button-release-event' && event.get_button() === 1)
                this._endGrab();
            return Clutter.EVENT_STOP;
        }
        if (name === 'motion-event' && this._held) {
            this._px = x;
            this._py = y;
            return Clutter.EVENT_STOP;
        }
        if (name === 'button-release-event' && this._held && event.get_button() === 1) {
            this._px = x;
            this._py = y;
            this._release();
            return Clutter.EVENT_STOP;
        }
        if (name !== 'button-press-event' || this._held)
            return Clutter.EVENT_PROPAGATE;

        const item = this.loot.at(x, y);
        if (item && event.get_button() === 3) {
            this._game.tradeIn(item, this);
            this.loot.remove(item);
            return Clutter.EVENT_STOP;
        }
        if (item && event.get_button() === 1) {
            this._heldItem = item;
            this.loot.grab(item);
            this._game.find(item.kind, this, x, y - 40);
            this._dragged = false;
            this._pressX = x;
            this._pressY = y;
            this._offX = item.x - x;
            this._offY = item.y - y;
            this._px = this._lastPx = item.x;
            this._py = this._lastPy = item.y;
            this._throwX = this._throwY = 0;
            this._startGrab();
            return Clutter.EVENT_STOP;
        }

        let ball = this._ballAt(x, y);
        if (event.get_button() === 3 && ball) {
            this._smash(ball);
            return Clutter.EVENT_STOP;
        }
        const tree = ball || y >= this.surface(x) - 4 ? null : this._trees.at(x, y);
        if (tree && event.get_button() === 3) {
            this.fell(tree);
            return Clutter.EVENT_STOP;
        }
        if (event.get_button() !== 1)
            return Clutter.EVENT_PROPAGATE;
        if (tree) {
            this._heldTree = tree;
            this._offX = tree.x - x;
            this._startGrab();
            return Clutter.EVENT_STOP;
        }
        if (!ball && this.visitors.at(x, y)) {
            this.visitors.catch();
            return Clutter.EVENT_STOP;
        }
        if (!ball) {
            if (y < Math.min(this.surface(x) - 4, this.h - SCOOP_HEIGHT))
                return Clutter.EVENT_PROPAGATE;
            ball = this._createBall(x, y, SCOOP_RADIUS);
            this._addSnow(x, 24, -7);
            this._spray(x, this.surface(x), 6, 150, 5);
        }
        this._detach(ball);
        this._wake();
        for (let b = ball; b; b = b.child)
            this._ballLayer.set_child_above_sibling(b.actor, null);
        this._held = ball;
        ball.fragile = false;
        ball.fuse = 0;
        this._offX = ball.x - x;
        this._offY = ball.y - y;
        this._px = this._lastPx = x;
        this._py = this._lastPy = y;
        this._throwX = this._throwY = 0;
        this._startGrab();
        return Clutter.EVENT_STOP;
    }

    _startGrab() {
        this.actor.reactive = true;
        this._grab = global.stage.grab(this.actor);
        this.onActivity?.();
    }

    _release() {
        const b = this._held;
        this._endGrab();
        if (!b)
            return;
        const speed = Math.hypot(this._throwX, this._throwY);
        const k = speed < 120 ? 0 : Math.min(1, 2600 / speed);
        b.vx = this._throwX * k;
        b.vy = this._throwY * k;
        b.thrown = speed > THROW_SPEED;     // dropped balls never smash
        b.fromX = b.x;
        b.fromY = b.y;
        this._wake();
    }

    _endGrab() {
        this._held = this._heldTree = this._heldItem = null;
        this._grab?.dismiss();
        this._grab = null;
        this.actor.reactive = false;
    }

    // ---- Main step. Returns 2 while something the user does is moving, 1 while
    // something else needs the higher frame rate, otherwise 0. ----

    step(dt) {
        this._time += dt;
        this._stepFlakes(dt);
        const flying = this._santa.step(dt);
        const boating = this.fisher.step(dt);
        const partying = [this.village.step(dt), this.wonders.step(dt)].includes(true);
        const visited = this.visitors.step(dt);
        this._stepWish(dt);
        const noted = this._notes.step(dt);
        this._trees.step(dt);
        if (this._held)
            this._stepHeld(dt);
        const moving = this._stepBalls(dt);
        const spraying = this._stepParticles(dt);
        this._sync();
        if (this._heldItem)
            this._trackThrow(dt);
        const lootMoving = this.loot.step(dt, x => this.surface(x));    // after the balls it sits on
        const playing = this.busy || moving || lootMoving;
        const active = playing || spraying || flying || boating || partying || visited || noted;

        // The snow cover is a wide picture, so it's only painted when needed.
        this._groundAge += dt;
        this._snowAge += dt;
        if (this._groundAge > 0.5 && (this._groundDirty || this._groundStale)) {
            this._smoothGround();
            this._updateHitStrip();
            this._groundAge = 0;
        }
        if (this._groundDirty || (this._groundStale && this._snowAge > 3)) {
            this._ground.queue_repaint();
            this._groundDirty = this._groundStale = false;
            this._snowAge = 0;
        }
        return playing ? 2 : active ? 1 : 0;
    }

    // ---- Saving, so snowmen survive locking the screen and logging out ----

    serialize() {
        return {
            depth: this._depth.map(d => Math.round(d * 10) / 10),
            trees: this._trees.serialize(),
            loot: this.loot.serialize(),
            balls: this.balls.map(b => ({
                x: b.x, up: this.h - b.y, r: b.r, rot: b.rot % 360,
                on: b.parent ? this.balls.indexOf(b.parent) : -1, paid: b.paid || undefined,
            })),
        };
    }

    _restoreBalls(saved) {
        const list = (Array.isArray(saved?.balls) ? saved.balls : []).slice(0, MAX_BALLS)
            .filter(s => [s?.x, s?.up, s?.r, s?.rot].every(Number.isFinite));
        const made = list.map(s => {
            const r = clamp(s.r, SCOOP_RADIUS, MAX_RADIUS);
            const ball = this._createBall(clamp(s.x, r, this.w - r), this.h - s.up, r, s.rot);
            ball.paid = s.paid === true;
            return ball;
        });
        list.forEach((s, i) => {
            const parent = made[s.on];
            if (parent && s.on !== i && !parent.child && this._root(parent) !== made[i]) {
                made[i].parent = parent;
                parent.child = made[i];
            }
        });
        for (const root of made.filter(b => !b.parent)) {
            for (let b = root; b; b = b.child)
                this._ballLayer.set_child_above_sibling(b.actor, null);
        }
        this._updateRoles();
    }

    destroy() {
        this._endGrab();
        this.fisher.destroy();
        this.actor.destroy();
    }
}

