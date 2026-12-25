// SPDX-License-Identifier: GPL-2.0-or-later
// Text in the scene: floating stars, speech bubbles, wishes and banners.
import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {createBubble} from './christmas.js';

export class Notes {
    constructor(layer, width) {
        this._layer = layer;
        this._w = width;
        this._floats = [];
        this._banners = [];
        this._banner = null;
        this._wish = null;
    }

    _put(actor, x, y) {
        const width = actor.wide ??= actor.width;       // measuring is slow
        actor.translation_x = Math.round(Math.max(8, Math.min(this._w - width - 8, x - width / 2)));
        actor.translation_y = Math.round(Math.max(6, y));
    }

    // Rises and fades, for what was earned or found.
    float(text, x, y, colour = '#ffe08a') {
        // Not on top of one that has only just appeared
        while (this._floats.some(f => f.t < 0.9 && Math.abs(f.x - x) < 150 && Math.abs(f.y - y) < 26))
            y -= 28;
        const actor = new St.Label({
            text,
            style: `color: ${colour}; background-color: rgba(12,22,32,0.72); border-radius: 12px; ` +
                'padding: 4px 11px; font-weight: bold; font-size: 16px;',
        });
        this._layer.add_child(actor);
        this._floats.push({actor, x, y, t: 0, life: 2.2, rise: 34});
    }

    // A speech bubble that stays where it is.
    say(text, x, y, seconds) {
        const actor = createBubble(text);
        this._layer.add_child(actor);
        this._floats.push({actor, x, y, t: 0, life: seconds, rise: 0});
    }

    // A banner at the top, one after the other.
    announce(title, about) {
        this._banners.push([title, about]);
    }

    // The bubble of somebody with a wish; click it to read it again.
    showWish(text, x, y, onClick) {
        if (this._wish?.text !== text) {
            this._wish?.actor.destroy();
            this._wish = null;
            if (!text)
                return;
            const actor = createBubble(text);
            actor.reactive = true;
            actor.connect('button-press-event', () => {
                onClick();
                return Clutter.EVENT_STOP;
            });
            this._layer.add_child(actor);
            this._wish = {text, actor};
        }
        if (this._wish)
            this._put(this._wish.actor, x, y - (this._wish.actor.tall ??= this._wish.actor.height));
    }

    step(dt) {
        for (const f of [...this._floats]) {
            f.t += dt;
            if (f.t >= f.life) {
                f.actor.destroy();
                this._floats.splice(this._floats.indexOf(f), 1);
                continue;
            }
            const p = f.t / f.life;
            this._put(f.actor, f.x, f.y - f.rise * (1 - (1 - p) ** 2));
            f.actor.opacity = 255 * Math.min(1, f.t * 8, (f.life - f.t) * 3);
        }
        if (!this._banner && this._banners.length) {
            const [title, about] = this._banners.shift();
            const actor = new St.BoxLayout({
                orientation: Clutter.Orientation.VERTICAL,
                style: 'background-color: rgba(12,22,32,0.88); border: 1px solid rgba(255,208,110,0.6); ' +
                    'border-radius: 18px; padding: 12px 26px;',
            });
            actor.add_child(new St.Label({
                text: title, x_align: Clutter.ActorAlign.CENTER,
                style: 'color: #ffd66e; font-weight: bold; font-size: 19px;',
            }));
            actor.add_child(new St.Label({
                text: about, x_align: Clutter.ActorAlign.CENTER,
                style: 'color: #dfe8ef; font-size: 14px;',
            }));
            this._layer.add_child(actor);
            this._banner = {actor, t: 0};
        }
        const b = this._banner;
        if (b) {
            b.t += dt;
            if (b.t > 4.5) {
                b.actor.destroy();
                this._banner = null;
            } else {
                const into = Math.min(1, b.t * 3);
                this._put(b.actor, this._w / 2, 26 - 40 * (1 - into) ** 2);
                b.actor.opacity = 255 * Math.min(into, (4.5 - b.t) * 2);
            }
        }
        return this._floats.length > 0 || !!b;
    }
}
