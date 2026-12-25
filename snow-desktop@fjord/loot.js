// SPDX-License-Identifier: GPL-2.0-or-later
// Things lying around: what Santa lost and what was in the presents. They can
// be put on snowmen, trees and mountain tops, or given to the cat.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {RARITIES, LIMBS, describe, handAt, surprise} from './wardrobe.js';

const MAX_PRESENTS = 20, MAX_OTHERS = 60;
const HAND = [1.72, -0.86];     // snowman's hand, in ball radii from the ball with the arms

// Clothes are painted as part of the snowman. These are the parts that can
// wear them: the belly is every ball between the one with the arms and the base.
const BODY = ['torso', 'belly'];
const PAINTING = 0.01;      // share of the time each twinkling thing may take

const CLOTHES = {scarf: ['head', ...BODY], jacket: BODY, arms: BODY, nose: ['head'], buttons: BODY};
const HANDHELD = ['present', 'ornament', 'food'];

const rand = (lo, hi) => lo + Math.random() * (hi - lo);

// Can something of this slot be on this ball? Hats only need a ball.
function fits(slot, {role, arms}) {
    if (HANDHELD.includes(slot))
        return role === 'torso' || (role === 'belly' && !!arms);
    return slot === 'hat' || !!CLOTHES[slot]?.includes(role);
}

export class Loot {
    // balls() returns the snowballs, summits() the mountain tops, fisher has
    // the cat, wonders the sea serpent, confetti(x, y) celebrates an opened present, puff(what, x, y)
    // adds smoke or glitter, and found() is what's in the collection.
    // tell(event, x, y, data) reports what happens.
    constructor(layer, width, height, {balls, trees, summits, fisher, wonders, confetti, puff, found, tell, listen}) {
        Object.assign(this, {_layer: layer, _w: width, _h: height, _balls: balls, _trees: trees,
            _summits: summits, _fisher: fisher, _wonders: wonders, _confetti: confetti, _puff: puff,
            _found: found, _tell: tell, _listen: listen});
        this.items = [];
        this._time = 0;
        this._redraw = 0;
    }

    // x and y mean the point it's worn at: a hat's brim, the middle of the rest.
    add(kind, x, y, vx = 0, vy = 0) {
        const {slot, plain, pivot, middle = pivot, lift = 0, draw, rarity, live, fumes, glitter} = describe(kind);
        const actor = new Clutter.Actor({reactive: true});
        const art = new St.DrawingArea();
        art.connect('repaint', a => {
            const cr = a.get_context();
            const [w, h] = a.get_surface_size();
            cr.translate(w / 2, h / 2);
            cr.scale(w, h);
            draw(cr, this._time);
            cr.$dispose();
        });
        actor.add_child(art);
        actor.set_pivot_point(middle, pivot);
        this._layer.add_child(actor);
        this._listen(actor);
        const item = {
            actor, art, kind, slot, isHat: slot === 'hat', plain, lift, px: middle, py: pivot,
            x, y, vx, vy, size: plain, shown: 0,
            angle: 0, turn: rand(-220, 220), held: false, landed: false,
            rarity, live, fumes, glitter, fume: 0,
            copy: false,        // from the book: worth nothing
            sure: false,        // a present with something new in it
            ball: null, side: 0, tree: null, dx: 0, dy: 0, summit: -1,
        };
        this.items.push(item);
        const isPresent = slot === 'present';
        const same = this.items.filter(i => (i.slot === 'present') === isPresent);
        if (same.length > (isPresent ? MAX_PRESENTS : MAX_OTHERS))
            this.remove(this._leastWanted(same));
        return item;
    }

    // The oldest of the most common ones, if possible one that's lying around.
    _leastWanted(items) {
        const ranks = Object.keys(RARITIES);
        const rank = i => (i.ball || i.tree || i.summit >= 0 ? 10 : 0) + (i.copy ? -1 : ranks.indexOf(i.rarity));
        return items.slice(0, -1).reduce((a, b) => rank(b) < rank(a) ? b : a);
    }

    remove(item) {
        this._takeOff(item);
        item.actor.destroy();
        this.items.splice(this.items.indexOf(item), 1);
    }

    // What's just lying around, without the presents.
    get loose() {
        return this.items.filter(i => i.landed && !i.held && i.slot !== 'present');
    }

    // Unwraps a present: something jumps out of it.
    open(present) {
        const {x, y} = present;
        this.remove(present);
        this._confetti(x, y);
        const kind = surprise(present.rarity, this._found(), present.sure);
        const item = this.add(kind, x, y - 10, rand(-90, 90), -rand(420, 520));
        this._tell('opened', x, y, {rarity: present.rarity, kind});
        return item;
    }

    // ---- Finding things ----

    _covers(i, x, y) {
        const b = i.ball;
        if (!b || !CLOTHES[i.slot]) {
            return Math.hypot(x - i.x + (i.px - 0.5) * i.size,
                y - i.y + (i.py - 0.5) * i.size) < i.size * 0.42;
        }
        const u = (x - b.x) / b.r, v = (y - b.y) / b.r;
        if (i.slot === 'scarf')
            return Math.abs(u) < 0.75 && v > 0.62 && v < 1.08;
        if (i.slot === 'nose')
            return u > -0.2 && u < 0.75 && v > -0.16 && v < 0.27;
        if (i.slot === 'buttons')
            return Math.abs(u) < 0.17 && v > -0.45 && v < 0.62 && !(b.child && Math.hypot(x - b.child.x, y - b.child.y) < b.child.r);
        if (i.slot === 'arms') {
            const t = (Math.abs(u) - 0.95) / 0.9;
            return t > 0 && t < 1.05 && Math.abs(v + 0.15 + 0.72 * t) < 0.27;
        }
        const head = b.child;       // a jacket, where the head doesn't cover it
        return Math.hypot(u, v) < 0.9 && !(head && Math.hypot(x - head.x, y - head.y) < head.r);
    }

    at(x, y) {
        const found = this.items.filter(i => this._covers(i, x, y));
        return found.findLast(i => i.slot !== 'jacket') ?? found.at(-1) ?? null;
    }

    _handFree(ball, side) {
        return !this.items.some(i => HANDHELD.includes(i.slot) && i.ball === ball && i.side === side);
    }

    // What the item would be put on at its current position.
    _target(item) {
        const {x, y, slot} = item;
        if (slot === 'food' && this._fisher.catNear(x, y))
            return {eater: this._fisher};
        if (slot === 'food' && this._wonders.near(x, y))
            return {eater: this._wonders};
        let best = null, nearest = Infinity;
        const consider = (place, d, reach) => {
            if (d < reach && d < nearest) {
                best = place;
                nearest = d;
            }
        };
        for (const ball of this._balls()) {
            if (ball.fragile)
                continue;
            if (slot === 'hat' && !ball.child) {
                consider({ball}, Math.hypot(x - ball.x, y - ball.y + ball.r * 0.7),
                    Math.max(34, ball.r * 1.1));
            } else if (CLOTHES[slot] && fits(slot, ball)) {
                consider({ball}, Math.hypot(x - ball.x, y - ball.y - (slot === 'scarf' ? ball.r * 0.5 : 0)),
                    Math.max(36, ball.r * 1.35));
            } else if (HANDHELD.includes(slot) && fits(slot, ball)) {
                for (const side of [-1, 1]) {
                    if (this._handFree(ball, side)) {
                        consider({ball, side}, Math.hypot(x - ball.x - side * HAND[0] * ball.r,
                            y - ball.y - HAND[1] * ball.r), Math.max(34, ball.r * 0.95));
                    }
                }
            }
        }
        if (best)
            return best;
        if (CLOTHES[slot])
            return null;
        if (item.isHat) {
            for (const tree of [...this._trees.trees].reverse()) {
                const top = tree.actor.translation_y + tree.size * 0.06;
                if (Math.hypot(x - tree.x, y - top) < tree.size * 0.13)
                    return {tree, dx: 0, dy: 0.085};
            }
            const summit = this._summitAt(x, y, 45);
            if (summit >= 0)
                return {summit};
        }
        const tree = this._trees.at(x, y);
        const dy = tree ? (y - tree.actor.translation_y) / tree.size : 1;
        return dy < 0.97 ? {tree, dx: (x - tree.x) / tree.size, dy} : null;
    }

    // Index of the free mountain top nearest to this point, or -1.
    _summitAt(x, y, reach) {
        let best = -1;
        this._summits().forEach((s, index) => {
            const d = Math.hypot(x - s.x, y - s.y);
            if (d < reach && !this.items.some(i => i.summit === index)) {
                best = index;
                reach = d;
            }
        });
        return best;
    }

    // ---- Putting on and taking off ----

    _isWorn(item) {
        return item.isHat || !!CLOTHES[item.slot];
    }

    // The buttons also go down the balls below.
    _repaint(item) {
        this._decorated(item).forEach(b => b.deco?.queue_repaint());
    }

    _decorated({ball, slot}) {
        const balls = [ball];
        for (let b = ball.parent; b && slot === 'buttons'; b = b.parent)
            balls.push(b);
        return balls;
    }

    _takeOff(item) {
        if (item.ball && this._isWorn(item)) {
            item.ball[item.slot] = null;
            this._repaint(item);                // its own things show again
            if (CLOTHES[item.slot])
                item.size = item.plain;
        }
        item.ball = item.tree = null;
        item.summit = -1;
        item.landed = false;
    }

    _toss(item) {
        this._takeOff(item);
        Object.assign(item, {vx: rand(-160, 160), vy: -260, turn: rand(-200, 200)});
    }

    grab(item) {
        this._takeOff(item);
        item.held = true;
        item.angle = 0;
        this._layer.set_child_above_sibling(item.actor, null);
    }

    _put(item, target) {
        if (target.ball && this._isWorn(item)) {
            const old = target.ball[item.slot];
            if (old && old !== item)
                this._toss(old);                // swap clothes
            target.ball[item.slot] = item;
            Object.assign(item, target);
            this._repaint(item);
        }
        Object.assign(item, target);
    }

    drop(item, vx, vy) {
        item.held = false;
        const target = this._target(item);
        if (target?.eater)
            this._feed(item, target.eater);
        else if (target)
            this._put(item, target);
        else
            Object.assign(item, {vx, vy, turn: vx * 0.4});
        if (target?.tree && item.kind === 'ornament-aurora')
            this._tell('starlight', item.x, item.y);
    }

    _feed(item, eater) {
        const {x, y, rarity} = item;
        this.remove(item);
        eater.feed(rarity);
        if (eater === this._fisher)
            this._tell('fed', x, y + 45, {rarity});
    }

    // The tree is about to go: everything on it falls down.
    shake(tree) {
        for (const item of this.items) {
            if (item.tree === tree)
                this._toss(item);
        }
    }

    // The ball something was on is gone or was built upon.
    popOff(ball, hatOnly = false) {
        for (const item of this.items) {
            if (item.ball === ball && (item.isHat || !hatOnly))
                this._toss(item);
        }
    }

    _fitting(item, place) {
        if (place?.ball)
            return place.ball.r * (item.isHat ? 2.75 : item.slot === 'nose' || item.slot === 'buttons' ? 1 : CLOTHES[item.slot] ? 1.9 : 1.25);
        if (place?.tree) {
            const size = place.tree.size;
            return item.isHat ? Math.max(48, size * 0.23) : Math.max(36, size * 0.15);
        }
        if (place?.summit >= 0)
            return this._summits()[place.summit]?.size ?? item.plain;
        return item.plain;
    }

    // ---- Every frame ----

    // Returns true while something is moving.
    step(dt, surface) {
        this._time += dt;
        this._redraw += dt;
        const beat = this._redraw > 0.066;
        if (beat)
            this._redraw = 0;
        const stale = new Set();        // snowmen and things with lights that twinkle
        let moving = false;
        for (const i of [...this.items]) {
            // Clothes and hands need the right part of a snowman.
            if (i.ball && !fits(i.slot, i.ball))
                this._toss(i);
            // No mountains with another wallpaper
            const summit = i.summit < 0 ? null : this._summits()[i.summit];
            if (i.summit >= 0 && !summit && dt > 0)
                this._takeOff(i);

            const dressed = !!(i.ball && CLOTHES[i.slot]);
            if (i.dressed !== dressed)
                i.art.visible = !(i.dressed = dressed);
            if (dressed && i.live) {
                i.ball.time = this._time;
                if (i.kind.split('-')[1] in LIMBS)
                    i.ball.deco?.step(this._time);
                else if (beat)
                    this._decorated(i).forEach(b => stale.add(b));
            } else if (beat && i.live) {
                stale.add(i);
            }
            if (dressed) {
                this._followBody(i);
                continue;
            }
            // Takes on the right size as soon as it's held over something.
            const size = this._fitting(i, i.held ? this._target(i) : i);
            if (i.held) {
                moving = true;
            } else if (i.ball && i.isHat) {
                i.x = i.ball.x;
                i.y = i.ball.y - i.ball.r * 0.72;
                i.angle = i.kind === 'hat' ? -5 : -3;
            } else if (i.ball) {
                // A waving hand takes along what it holds.
                const [hx, hy] = handAt(i.ball.arms?.kind.split('-')[1], i.side, i.ball.time);
                i.x = i.ball.x + hx * i.ball.r;
                i.y = i.ball.y + hy * i.ball.r - i.size * 0.12;
                i.angle = i.side * 6;
            } else if (i.tree) {
                i.x = i.tree.x + i.dx * i.tree.size;
                i.y = i.tree.actor.translation_y + i.dy * i.tree.size;
                const sway = 3 * Math.sin(this._time * 1.1 + i.dx * 40);
                i.angle = !i.isHat ? sway : i.dx === 0 ? -4 : -14 + sway;
            } else if (i.summit >= 0) {
                if (summit)
                    Object.assign(i, {x: summit.x, y: summit.y, angle: summit.tilt});
            } else {
                moving = this._fall(i, dt, surface) || moving;
                if (!this.items.includes(i))
                    continue;                   // the cat got it
            }

            i.size += (size - i.size) * Math.min(1, dt * 14);
            if (Math.abs(size - i.size) < 0.5)
                i.size = size;
            else
                moving = true;
            if (i.shown !== i.size) {
                i.shown = i.size;
                i.actor.set_size(i.size, i.size);
                i.art.set_size(i.size, i.size);
            }
            this._show(i, i.x - i.size * i.px, i.y - i.size * i.py, i.angle);
            this._fume(i, dt);
        }
        stale.forEach(x => this._twinkle(x));
        return moving;
    }

    // Big pictures take long to paint, so those change less often.
    _twinkle(x) {
        if (this._time < (x.nextPaint ?? 0))
            return;
        const start = GLib.get_monotonic_time();
        (x.deco ?? x.art)?.queue_repaint();     // paints at once
        const took = (GLib.get_monotonic_time() - start) / 1e6;
        x.nextPaint = this._time + Math.min(0.5, Math.max(0.12, took / PAINTING));
    }

    // Only what's different has to be drawn again.
    _show(i, x, y, angle, visible = true) {
        const at = i.at ??= {};
        if (at.visible !== visible)
            i.actor.visible = at.visible = visible;
        if (at.x !== x)
            i.actor.translation_x = at.x = x;
        if (at.y !== y)
            i.actor.translation_y = at.y = y;
        if (at.angle !== angle)
            i.actor.rotation_angle_z = at.angle = angle;
    }

    // Smoke, and the glitter around the rarer presents.
    _fume(i, dt) {
        if (!i.fumes && i.glitter === undefined)
            return;
        i.fume -= dt;
        if (i.fume > 0)
            return;
        const s = i.size, a = i.angle * Math.PI / 180;
        if (i.fumes) {
            // From the tip of the hat, which may be tilted
            const up = s * (i.fumes === 'smoke' ? 0.46 : 0.3);
            const spread = i.fumes === 'smoke' ? s * 0.08 : s * 0.4;
            i.fume = i.fumes === 'smoke' ? 0.28 : 0.16;
            this._puff(i.fumes, i.x + Math.sin(a) * up + rand(-spread, spread), i.y - Math.cos(a) * up, s / 60);
        } else {
            i.fume = i.rarity === 'legendary' ? 0.09 : 0.25;
            this._puff('glitter', i.x + rand(-0.5, 0.5) * s, i.y + rand(-0.5, 0.4) * s, 1, i.glitter);
        }
    }

    // Clothes that are worn: only the arms, which reach beyond the ball, need
    // an area of their own to be clicked on.
    _followBody(i) {
        const {x, y, r} = i.ball;
        i.x = x;
        i.y = y;
        if (i.slot !== 'arms') {
            this._show(i, i.at?.x, i.at?.y, i.at?.angle, false);
            return;
        }
        if (i.shown !== -r) {
            i.shown = -r;
            i.actor.set_size(4 * r, 1.2 * r);
        }
        this._show(i, x - 2 * r, y - 1.15 * r, 0);
    }

    _fall(i, dt, surface) {
        const light = i.isHat || i.slot === 'scarf';
        const floor = surface(i.x) - (i.isHat ? 1 + i.lift * i.size : i.size * 0.25);
        if (i.landed) {
            i.y = floor;
            return false;
        }
        // Hats and scarves sail down, the rest drops.
        i.vy = Math.min(i.vy + (light ? 700 : 1100) * dt, light ? 210 : 900);
        i.vx *= Math.exp(-0.9 * dt);
        const drift = light ? 55 * Math.sin(this._time * 3) : 0;
        i.x = Math.min(this._w - 20, Math.max(20, i.x + (i.vx + drift) * dt));
        i.y += i.vy * dt;
        i.angle += i.turn * dt;
        if (i.vy > 0 && i.slot === 'food' && this._fisher.catNear(i.x, i.y)) {
            this._feed(i);
            return true;
        }
        // With some luck a hat lands right on a snowman or a mountain top.
        const summit = i.isHat && i.vy > 0 ? this._summitAt(i.x, i.y, 13) : -1;
        const ball = i.isHat && i.vy > 0 && this._balls().find(b =>
            b.role === 'head' && !b.hat && !b.fragile &&
            Math.abs(i.x - b.x) < b.r * 0.7 && Math.abs(i.y - (b.y - b.r * 0.8)) < 12);
        if (ball) {
            this._put(i, {ball});
        } else if (summit >= 0) {
            this._put(i, {summit});
        } else if (i.vy > 0 && i.y >= floor) {
            i.y = floor;
            if (i.vy > 300) {
                i.vy *= -0.3;
                i.vx *= 0.5;
            } else {
                i.landed = true;
                i.angle = rand(-12, 12);
            }
        }
        return true;
    }

    // ---- Saving ----

    serialize() {
        const balls = this._balls(), trees = this._trees.trees;
        return this.items.map(i => ({
            kind: i.kind, x: i.x, up: this._h - i.y,
            ball: i.ball ? balls.indexOf(i.ball) : -1, side: i.side,
            tree: i.tree ? trees.indexOf(i.tree) : -1, dx: i.dx, dy: i.dy, summit: i.summit,
            copy: i.copy || undefined, sure: i.sure || undefined,
        }));
    }

    restore(saved) {
        for (const s of (Array.isArray(saved) ? saved : []).slice(0, MAX_PRESENTS + MAX_OTHERS)) {
            if (![s?.x, s?.up, s?.dx, s?.dy].every(Number.isFinite) || !describe(s.kind))
                continue;
            const item = this.add(s.kind, Math.min(this._w, Math.max(0, s.x)), this._h - s.up);
            item.copy = s.copy === true;
            item.sure = s.sure === true;
            const ball = this._balls()[s.ball], tree = this._trees.trees[s.tree];
            if (ball && this._isWorn(item) && !ball[item.slot] && (!item.isHat || !ball.child))
                this._put(item, {ball});
            else if (ball && !this._isWorn(item) && Math.abs(s.side) === 1 && this._handFree(ball, s.side))
                this._put(item, {ball, side: s.side});
            else if (tree && !CLOTHES[item.slot])
                this._put(item, {tree, dx: s.dx, dy: s.dy});
            else if (item.isHat && Number.isInteger(s.summit) && s.summit >= 0)
                this._put(item, {summit: s.summit});
            item.size = this._fitting(item, item);
        }
        this.step(0, () => this._h - 40);
    }
}
