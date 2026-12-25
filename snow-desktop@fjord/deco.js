// SPDX-License-Identifier: GPL-2.0-or-later
// Cairo drawings for snowman parts. The area is 4r x 4r with the ball centred.

import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {drawArms, drawButtons, drawJacket, drawLimb, drawNose, drawScarf, LIMBS, raised} from './wardrobe.js';

function circle(cr, x, y, r) {
    cr.newSubPath();
    cr.arc(x, y, r, 0, 2 * Math.PI);
}

function drawCarrot(cr) {
    cr.setSourceRGB(0.95, 0.48, 0.1);
    cr.moveTo(-0.04, -0.05);
    cr.curveTo(-0.13, 0.02, -0.12, 0.15, -0.02, 0.18);
    cr.lineTo(0.72, 0.17);
    cr.closePath();
    cr.fill();
    cr.setSourceRGBA(0.6, 0.25, 0.02, 0.6);
    cr.setLineWidth(0.025);
    for (const [x, y] of [[0.14, 0.04], [0.32, 0.09]]) {
        cr.moveTo(x, y);
        cr.lineTo(x + 0.01, y + 0.06);
        cr.stroke();
    }
}

function drawHead(cr, ownHat, scarf, nose, t) {
    drawScarf(cr, scarf, t);

    // Eyes
    for (const x of [-0.33, 0.33]) {
        cr.setSourceRGB(0.09, 0.09, 0.12);
        circle(cr, x, -0.2, 0.105);
        cr.fill();
        cr.setSourceRGBA(1, 1, 1, 0.85);
        circle(cr, x - 0.03, -0.235, 0.032);
        cr.fill();
    }

    // Smile made of coal
    cr.setSourceRGB(0.12, 0.12, 0.15);
    for (let i = -2; i <= 2; i++) {
        circle(cr, i * 0.17, 0.47 - i * i * 0.035, 0.05);
        cr.fill();
    }

    if (nose)
        drawNose(cr, nose, t);
    else
        drawCarrot(cr);

    if (!ownHat)
        return;     // wearing another one
    // Top hat, slightly tilted
    cr.save();
    cr.rotate(-0.1);
    cr.setSourceRGB(0.13, 0.13, 0.17);
    cr.moveTo(-0.52, -0.82);
    cr.lineTo(-0.57, -1.68);
    cr.curveTo(-0.3, -1.76, 0.3, -1.76, 0.57, -1.68);
    cr.lineTo(0.52, -0.82);
    cr.closePath();
    cr.fill();
    cr.setSourceRGB(0.78, 0.13, 0.17);
    cr.rectangle(-0.53, -1.04, 1.06, 0.2);
    cr.fill();
    cr.setSourceRGB(0.13, 0.13, 0.17);
    cr.setLineWidth(0.15);
    cr.moveTo(-0.86, -0.77);
    cr.lineTo(0.86, -0.77);
    cr.stroke();
    cr.setSourceRGBA(1, 1, 1, 0.12);
    cr.rectangle(-0.42, -1.62, 0.13, 0.56);
    cr.fill();
    cr.restore();
}

function drawTorso(cr, {arms, jacket, buttons}, t) {
    if (!(arms in LIMBS))
        drawArms(cr, arms, t);
    if (jacket)
        drawJacket(cr, jacket, t, arms);
    if (buttons || !jacket)
        drawButtons(cr, buttons, t);
}

// 'jacket-suit' becomes 'suit'
const style = item => item?.kind.split('-')[1];

// Any ball between the arms and the base. It only has arms and a scarf when it
// was given some, and its buttons match those further up unless it has its own.
function drawBelly(cr, ball) {
    let from = ball;
    while (!from.buttons && from.role === 'belly')
        from = from.child;
    if (ball.arms && !(style(ball.arms) in LIMBS))
        drawArms(cr, style(ball.arms), ball.time);
    if (ball.jacket)
        drawJacket(cr, style(ball.jacket), ball.time, style(ball.arms) ?? null);
    if (from.buttons || !ball.jacket)
        drawButtons(cr, style(from.buttons), ball.time || from.time);
}

function drawDeco(area, role, ball) {
    const cr = area.get_context();
    const [w, h] = area.get_surface_size();
    cr.translate(w / 2, h / 2);
    cr.scale(w / 4, h / 4);
    if (role === 'head')
        drawHead(cr, !ball.hat, style(ball.scarf), style(ball.nose), ball.time);
    else if (role === 'torso')
        drawTorso(cr, {arms: style(ball.arms), jacket: style(ball.jacket), buttons: style(ball.buttons)}, ball.time);
    else if (role === 'belly')
        drawBelly(cr, ball);
    if (role !== 'head' && ball.scarf)
        drawScarf(cr, style(ball.scarf), ball.time);
    cr.$dispose();
}

// A picture painted once: box is [x, y, width, height] around (0, 0), in radii.
function picture(parent, box, side, draw) {
    const area = new St.DrawingArea();
    area.connect('repaint', a => {
        const cr = a.get_context();
        const [w, h] = a.get_surface_size();
        cr.scale(w / box[2], h / box[3]);
        cr.translate(side < 0 ? box[0] + box[2] : -box[0], -box[1]);
        draw(cr);
        cr.$dispose();
    });
    // Turns and grows around (0, 0)
    area.set_pivot_point(side < 0 ? (box[0] + box[2]) / box[2] : -box[0] / box[2], -box[1] / box[3]);
    area.place = (x, y, r) => {
        area.set_position((x + (side < 0 ? -box[0] - box[2] : box[0])) * r, (y + box[1]) * r);
        area.set_size(box[2] * r, box[3] * r);
    };
    parent.add_child(area);
    return area;
}

// Everything a snowball wears, except for hats.
export class Deco {
    constructor(ball, role) {
        this._ball = ball;
        this._limbs = [];
        this._r = 0;
        this._area = new St.DrawingArea();
        this._area.connect('repaint', a => drawDeco(a, role, ball));
        ball.actor.add_child(this._area);
        this._dressLimbs();
    }

    destroy() {
        this._limbs.forEach(l => l.actor.destroy());
        this._area.destroy();
    }

    resize(r) {
        this._r = r;
        this._area.set_position(-r, -r);
        this._area.set_size(4 * r, 4 * r);
        this._placeLimbs();
    }

    // After a change of clothes, and for those that glow or twinkle.
    queue_repaint() {
        this._dressLimbs();
        if (this._ball.jacket?.live)
            this._limbs.forEach(l => l.picture.queue_repaint());
        this._area.queue_repaint();
    }

    _dressLimbs() {
        const {arms, jacket, actor, role} = this._ball, kind = role === 'head' ? null : style(arms);
        const wanted = kind in LIMBS ? `${kind} ${jacket?.kind}` : '';
        if (wanted === (this._worn ?? ''))
            return;
        this._worn = wanted;
        this._limbs.forEach(l => l.actor.destroy());
        this._limbs = [];
        if (!wanted)
            return;
        const {pivot, box, parts} = LIMBS[kind];
        this._limbs = [-1, 1].map(side => {
            const limb = new Clutter.Actor();       // its origin is the pivot
            actor.insert_child_below(limb, this._area);
            const own = [box[0] - pivot[0], box[1] - pivot[1], box[2], box[3]];
            return {
                actor: limb, side, kind,
                picture: picture(limb, own, side, cr => {
                    cr.translate(-side * pivot[0], -pivot[1]);
                    drawLimb(cr, kind, side, style(jacket), this._ball.time ?? 0);
                }),
                parts: parts.map(({at, box: b, draw, step}) =>
                    ({at: [side * (at[0] - pivot[0]), at[1] - pivot[1]], step, actor: picture(limb, b, 1, draw)})),
            };
        });
        this._placeLimbs();
        this.step(this._ball.time ?? 0);
    }

    _placeLimbs() {
        const r = this._r;
        if (!r)
            return;
        for (const {actor, side, kind, picture: p, parts} of this._limbs) {
            const [x, y] = LIMBS[kind].pivot;
            actor.set_position((1 + side * x) * r, (1 + y) * r);
            p.place(0, 0, r);
            parts.forEach(q => q.actor.place(...q.at, r));
        }
    }

    // Waving, flapping and swinging
    step(t) {
        for (const l of this._limbs) {
            const angle = -l.side * raised(l.kind, l.side, t) * 180 / Math.PI;
            if (l.angle !== angle)
                l.actor.rotation_angle_z = l.angle = angle;
            l.parts.forEach(p => p.step(p.actor, l.side, t));
        }
    }
}
