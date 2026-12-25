// SPDX-License-Identifier: GPL-2.0-or-later
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Mtk from 'gi://Mtk';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {Book} from './book.js';
import {FISH_PRICE, Game, PRESENT_PRICES, STYLES} from './game.js';
import {NorthernLights} from './lights.js';
import {Power} from './power.js';
import {Scene} from './scene.js';
import {createTextures} from './textures.js';
import {useFjord} from './wallpaper.js';
import {presentOf} from './wardrobe.js';

// ---- Things you may want to tweak ----
const SLEEP = 60;               // on battery, stops after this many seconds without any input
const DRIFT = 90;               // seconds between colours of the ever changing northern lights
// --------------------------------------

const PAUSED_INTERVAL = 500;
const LOOK_AROUND = 250;        // ms between checks for windows in front
const SAVE_PAUSE = 20;          // seconds between saves while playing

export default class SnowDesktopExtension extends Extension {
    enable() {
        this._scenes = [];
        this._lastRestack = 0;
        this._settings = this.getSettings();
        this._textures = createTextures();
        this._file = GLib.build_filenamev([GLib.get_user_state_dir(), 'snow-desktop.json']);
        this._saved = this._load();
        this._game = new Game(this._saved.progress);
        this._unsaved = 0;

        // Lives among the windows, kept just above the desktop icons.
        this._layer = new Clutter.Actor({name: 'snow-desktop'});
        global.window_group.add_child(this._layer);
        this._restack();

        global.display.connectObject(
            'restacked', () => this._restack(),
            'workareas-changed', () => this._rebuild(), this);
        this._power = new Power(() => this._wake());
        this._lights = new NorthernLights(`${this.path}/art`);
        this._book = new Book(this._game, this._actions());
        Main.panel.addToStatusArea(this.uuid, this._book);
        this._game.onChange = () => this._onGame();
        // Only the very first time, so another wallpaper can be chosen later.
        if (!this._settings.get_boolean('wallpaper-set')) {
            this._settings.set_boolean('wallpaper-set', true);
            useFjord(this._settings, this.path);
        }
        this._background = new Gio.Settings({schema_id: 'org.gnome.desktop.background'});
        this._background.connectObject('changed', () => this._showBoat(), this);
        this._rebuild();
    }

    // Also runs when the screen locks, hence saving the scene here.
    disable() {
        this._stopTimer();
        this._power.destroy();
        this._power = null;
        global.display.disconnectObject(this);
        this._background.disconnectObject(this);
        this._background = this._settings = null;
        this._game.onChange = null;
        this._collect();
        this._store();
        this._book.destroy();
        this._lights.destroy();
        this._scenes.forEach(s => s.scene.destroy());
        this._layer.destroy();
        this._scenes = this._layer = this._textures = this._saved = null;
        this._game = this._book = this._lights = null;
    }

    // Something was earned, found or bought.
    _onGame() {
        this._book.refresh();
        const {built, pages, chosen, counts} = this._game;
        const shown = JSON.stringify([built.size, pages.size, chosen, counts.fed]);
        if (this._shown !== shown) {
            this._shown = shown;
            this._scenes.forEach(s => s.scene.refresh());
        }
        this._unsaved ||= GLib.get_monotonic_time();
    }

    // What the buttons in the book do. Things arrive on the main monitor.
    _actions() {
        const scene = () => (this._scenes.find(s => s.monitor === Main.layoutManager.primaryIndex) ??
            this._scenes[0])?.scene;
        const buy = (price, deliver) => {
            if (scene() && this._game.spend(price))
                deliver(scene());
        };
        return {
            settings: () => this.openPreferences(),
            fetch: kind => {
                // One copy at a time
                if (!this._scenes.some(s => s.scene.loot.items.some(i => i.copy && i.kind === kind)))
                    scene()?.deliver(kind, {copy: true});
            },
            buyPresent: rarity => buy(PRESENT_PRICES[rarity], s => s.deliver(presentOf(rarity), {sure: true})),
            buyFish: () => buy(FISH_PRICE, s => s.deliver(Math.random() < 0.5 ? 'fish' : 'fish-herring')),
            build: id => scene() && this._game.build(id, scene()),
            plant: style => scene()?.plant(style),
            trees: () => this._scenes.flatMap(({scene: s}) => s.trees.map(tree => ({tree, scene: s})))
                .sort((a, b) => a.scene.actor.x + a.tree.x - b.scene.actor.x - b.tree.x),
            newWish: () => this._game.newWish(this._scenes.map(s => s.scene).filter(s => s.fisher.visible)),
            // Everything that could be sold
            goods: () => this._scenes.flatMap(({scene: s}) => s.loot.loose.map(item => ({item, scene: s}))),
            // Is one of these worn, hanging or in a hand?
            inUse: kind => this._scenes.some(s => s.scene.loot.items.some(i => i.kind === kind && !i.landed)),
            villageVisible: () => this._scenes.some(s => s.scene.fisher.visible),
        };
    }

    _load() {
        try {
            const [, bytes] = GLib.file_get_contents(this._file);
            return JSON.parse(new TextDecoder().decode(bytes)) ?? {};
        } catch {
            return {};
        }
    }

    _store() {
        try {
            GLib.mkdir_with_parents(GLib.path_get_dirname(this._file), 0o700);
            Gio.File.new_for_path(this._file).replace_contents(
                new TextEncoder().encode(JSON.stringify(this._saved)),
                null, false, Gio.FileCreateFlags.NONE, null);
        } catch (e) {
            console.warn(`Snow Desktop: could not save the scene: ${e.message}`);
        }
    }

    _collect() {
        for (const {key, scene} of this._scenes)
            this._saved[key] = scene.serialize();
        this._saved.progress = this._game.serialize();
    }

    _rebuild() {
        const areas = Main.layoutManager.monitors.map((m, i) => {
            const a = Main.layoutManager.getWorkAreaForMonitor(i);
            return {
                x: a.x, y: a.y, width: a.width, height: a.height,
                monitor: {x: m.x - a.x, y: m.y - a.y, width: m.width, height: m.height},
            };
        });
        const signature = JSON.stringify(areas);
        if (this._scenes.length && signature === this._signature)
            return;
        this._signature = signature;

        this._stopTimer();
        this._collect();
        this._scenes.forEach(s => s.scene.destroy());
        this._scenes = [];
        areas.forEach((area, monitor) => {
            if (area.width < 200 || area.height < 200)
                return;
            const key = `monitor-${monitor}`;
            const scene = new Scene(this._layer, area, this._textures, this._saved[key], this._game);
            scene.onActivity = () => this._schedule(this._interval);
            this._scenes.push({key, monitor, scene});
        });
        this._showBoat();
        this._last = GLib.get_monotonic_time();
        this._schedule(this._interval);
    }

    // The boat needs the lake of the fjord wallpaper to float on.
    _showBoat() {
        const uris = ['picture-uri', 'picture-uri-dark'].map(key => this._background.get_string(key));
        const lake = uris.some(uri => uri.includes('/fjord-'));
        const cross = !uris.some(uri => uri.includes('fjord-aurora-blue'));     // drawn before it had one
        for (const {scene} of this._scenes) {
            scene.fisher.visible = scene.village.visible = scene.visitors.hasRidge = lake;
            scene.fisher.hasCross = cross;
        }
        this._lights.possible = lake && cross;      // it only fits this one
    }

    _restack() {
        const group = global.window_group;
        let below = Main.layoutManager._backgroundGroup;
        for (const actor of group.get_children()) {
            if (actor instanceof Meta.WindowActor &&
                actor.meta_window?.get_window_type() === Meta.WindowType.DESKTOP)
                below = actor;
        }
        if (this._layer.get_previous_sibling() !== below)
            group.set_child_above_sibling(this._layer, below);
    }

    // The desktop can't be seen behind a maximized or fullscreen window.
    _isCovered(monitor) {
        const workspace = global.workspace_manager.get_active_workspace();
        return workspace.list_windows().some(w =>
            w.get_monitor() === monitor && !w.minimized &&
            w.get_window_type() !== Meta.WindowType.DESKTOP &&
            (w.is_fullscreen() || w.is_maximized())) || this._isTiled(workspace, monitor);
    }

    // Nor behind several that fill the screen together.
    _isTiled(workspace, monitor) {
        const rest = Mtk.Region.create_rectangle(workspace.get_work_area_for_monitor(monitor));
        for (const w of workspace.list_windows()) {
            if (!w.minimized && w.get_window_type() !== Meta.WindowType.DESKTOP)
                rest.subtract_rectangle(w.get_frame_rect());
        }
        return rest.is_empty();
    }

    _tick() {
        const now = GLib.get_monotonic_time();
        const dt = Math.min(0.1, Math.max(0.001, (now - this._last) / 1e6));
        this._last = now;

        // The icons window appears after us and changes type without a signal.
        if (now - this._lastRestack > 500000) {
            this._lastRestack = now;
            this._restack();
        }

        const seen = [];
        let running = false, active = 0;
        const look = now - (this._looked ?? 0) > LOOK_AROUND * 1000;
        if (look)
            this._looked = now;
        for (const s of this._scenes) {
            const {scene, monitor} = s;
            if (look || s.covered === undefined)
                s.covered = this._isCovered(monitor);
            if (Main.overview.visible || s.covered)
                continue;
            running = true;
            seen.push(scene);
            // Long steps would let fast snowballs jump over things.
            const parts = Math.ceil(dt / 0.05);
            for (let i = 0; i < parts; i++)
                active = Math.max(active, scene.step(dt / parts));
        }
        if (look) {
            const aurora = this._aurora(now / 1e6);
            this._lights.show(this._scenes.map(s => [s.monitor, aurora]));
        }
        if (this._unsaved && now - this._unsaved > SAVE_PAUSE * 1e6) {
            this._unsaved = 0;
            this._collect();
            this._store();
        }
        if (!running)
            return PAUSED_INTERVAL;
        this._game.step(dt, seen);
        if (this._power.onBattery && this._mayStop(active))
            return 0;
        return this._interval;
    }

    // The colour chosen in the shop
    _aurora(time) {
        const {aurora} = this._game.chosen;
        if (aurora === 'drift') {
            const own = STYLES.aurora.map(a => a.id).filter(id => id !== 'drift' && this._game.owns('aurora', id));
            return own[Math.floor(time / DRIFT) % own.length];
        }
        return aurora;
    }

    // Milliseconds from one frame to the next
    get _interval() {
        return 1000 / this._settings.get_int(this._power.onBattery ? 'fps-battery' : 'fps-mains');
    }

    // ---- Saving energy ----

    // Nobody's there: stop until they are, but let Santa and others leave first.
    _mayStop(active) {
        const {away} = this._power;
        if (away < SLEEP || (active && away < SLEEP * 2))
            return false;
        if (this._unsaved) {
            this._unsaved = 0;
            this._collect();
            this._store();
        }
        this._power.onReturn(() => this._wake());
        return true;
    }

    _wake() {
        if (!this._layer || !this._scenes.length)
            return;
        this._power.forget();
        this._last = GLib.get_monotonic_time();
        this._schedule(this._interval);
    }

    _schedule(interval) {
        this._stopTimer();
        // Counted from when the last frame was due, so the time it takes to
        // draw one doesn't slow everything down.
        const now = GLib.get_monotonic_time() / 1000;
        this._due = Math.max(now + 1, Math.min(this._due ?? now, now) + interval);
        this._timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, Math.round(this._due - now), () => {
            this._timer = 0;
            let next = PAUSED_INTERVAL;
            try {
                next = this._tick();
            } catch (e) {
                logError(e, 'Snow Desktop');    // and carry on
            }
            if (next)
                this._schedule(next);
            return GLib.SOURCE_REMOVE;
        });
    }

    _stopTimer() {
        if (this._timer)
            GLib.source_remove(this._timer);
        this._timer = 0;
    }
}
