// SPDX-License-Identifier: GPL-2.0-or-later
// Gives the northern lights of the fjord wallpaper other colours.
import Cairo from 'cairo';
import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const FADE = 5000;      // ms
const USED = 0.44;      // the lights end here, the rest of the pictures is empty

// From the lower edge of the lights upwards, for the small pictures in the
// shop. The big ones are art/aurora-*.png, made by wallpaper/render.py.
const COLOURS = {
    green: ['#4dff9e', '#2ebfcc', '#9e52eb'],
    rose: ['#ff5799', '#b84df2', '#575cff'],
    ice: ['#6be6ff', '#428cff', '#6b5cf2'],
    violet: ['#bd6bff', '#8047fa', '#f257c7'],
    ember: ['#ff8538', '#f53d42', '#9e246b'],
    gold: ['#ffd65c', '#fa993d', '#cc4d66'],
    rainbow: ['#5cff80', '#ffbd42', '#ff429e'],
};

export function paintAurora(cr, name, w, h) {
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const names = name === 'drift' ? Object.keys(COLOURS) : [name];
    cr.setSourceRGB(0.03, 0.05, 0.09);
    cr.rectangle(0, 0, w, h);
    cr.fill();
    const n = 42;
    for (let i = 0; i < n; i++) {
        const [low, mid, high] = COLOURS[names[Math.floor(i / n * names.length)]].map(rgb);
        const x = i / n * w, foot = h * (0.74 + 0.1 * Math.sin(i * 0.2 + 0.6));
        const top = foot - h * (0.52 + 0.14 * Math.sin(i * 1.9) + 0.06 * Math.sin(i * 4.1));
        const g = new Cairo.LinearGradient(0, foot + h * 0.05, 0, top);
        g.addColorStopRGBA(0, ...low, 0);
        g.addColorStopRGBA(0.12, ...low, 0.9);
        g.addColorStopRGBA(0.5, ...mid, 0.5);
        g.addColorStopRGBA(1, ...high, 0);
        cr.setSource(g);
        cr.rectangle(x, 0, w / n + 0.5, h);
        cr.fill();
    }
    cr.setSourceRGB(0.09, 0.15, 0.2);
    cr.moveTo(0, h);
    for (const [x, y] of [[0, 0.9], [0.2, 0.74], [0.38, 0.92], [0.62, 0.68], [0.85, 0.93], [1, 0.82], [1, 1]])
        cr.lineTo(x * w, y * h);
    cr.closePath();
    cr.fill();
}

// The pictures only hold what differs from the wallpaper. They lie directly on
// the wallpaper, so the desktop icons stay in front.
export class NorthernLights {
    constructor(folder) {
        this._folder = folder;
        this._cancel = new Gio.Cancellable();
        this._pictures = new Map();     // by colour; null while loading
        this._overlays = new Map();     // by monitor and colour
        this.possible = false;
    }

    destroy() {
        this._cancel.cancel();
        this._overlays.forEach(o => o.destroy());
        this._overlays.clear();
        this._pictures.clear();
    }

    // wanted: [monitor, colour] pairs; 'green' is the wallpaper itself.
    show(wanted) {
        const keys = new Set();
        for (const [i, colour] of this.possible ? wanted : []) {
            const m = Main.layoutManager.monitors[i];
            if (colour === 'green' || !m)
                continue;
            const key = `${colour} ${i} ${m.x},${m.y},${m.width},${m.height}`;
            keys.add(key);
            if (this._overlays.has(key))
                continue;
            const picture = this._pictures.get(colour);
            if (picture)
                this._overlays.set(key, this._create(m, picture, key));
            else if (!this._pictures.has(colour))
                this._load(colour);
        }
        const group = Main.layoutManager._backgroundGroup;
        for (const [key, overlay] of [...this._overlays]) {
            const on = keys.has(key);
            // A new wallpaper picture may have been put on top.
            if (on && !this._overlays.has(group.get_last_child()?.lightsKey))
                group.set_child_above_sibling(overlay, null);
            if (overlay.on !== on) {
                overlay.on = on;
                overlay.ease({opacity: on ? 255 : 0, duration: FADE, mode: Clutter.AnimationMode.EASE_IN_OUT_SINE});
            } else if (!on && overlay.opacity === 0) {
                overlay.destroy();
                this._overlays.delete(key);
            }
        }
        // They're big, so only keep what's in use.
        const shown = [...keys, ...this._overlays.keys()].map(key => key.split(' ')[0]);
        for (const [colour, picture] of [...this._pictures]) {
            if (picture && !shown.includes(colour))
                this._pictures.delete(colour);
        }
    }

    _create(monitor, {content, w, h}, key) {
        const overlay = new Clutter.Actor({
            x: monitor.x, y: monitor.y, width: monitor.width, height: monitor.height,
            clip_to_allocation: true, opacity: 0,
        });
        overlay.lightsKey = key;
        // Scaled like the wallpaper ("zoom")
        const zoom = Math.max(monitor.width / w, monitor.height / h);
        overlay.add_child(new Clutter.Actor({
            content, width: w * zoom, height: Math.round(h * USED) * zoom,
            x: (monitor.width - w * zoom) / 2, y: (monitor.height - h * zoom) / 2,
        }));
        Main.layoutManager._backgroundGroup.add_child(overlay);
        return overlay;
    }

    // In the background, because it's a big picture.
    _load(colour) {
        this._pictures.set(colour, null);
        const file = Gio.File.new_for_path(`${this._folder}/aurora-${colour}.png`);
        file.read_async(0, this._cancel, (_f, result) => {
            try {
                const stream = file.read_finish(result);
                GdkPixbuf.Pixbuf.new_from_stream_async(stream, this._cancel, (_s, done) => {
                    try {
                        const p = GdkPixbuf.Pixbuf.new_from_stream_finish(done);
                        const w = p.get_width(), h = p.get_height(), used = Math.round(h * USED);
                        const content = St.ImageContent.new_with_preferred_size(w, used);
                        content.set_bytes(global.stage.context.get_backend().get_cogl_context(),
                            GLib.Bytes.new_from_bytes(p.read_pixel_bytes(), 0, p.get_rowstride() * used),
                            Cogl.PixelFormat.RGBA_8888, w, used, p.get_rowstride());
                        this._pictures.set(colour, {content, w, h});
                    } catch (e) {
                        this._failed(e);
                    }
                });
            } catch (e) {
                this._failed(e);
            }
        });
    }

    _failed(e) {
        if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
            console.warn(`Snow Desktop: no other northern lights: ${e.message}`);
    }
}
