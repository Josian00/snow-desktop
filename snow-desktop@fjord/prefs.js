// SPDX-License-Identifier: GPL-2.0-or-later
// The settings window.
import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {isFjord, openBackground, useFjord, useOld} from './wallpaper.js';

function slider(settings, key, title, subtitle) {
    const adjustment = new Gtk.Adjustment({lower: 30, upper: 60, step_increment: 5, page_increment: 10});
    settings.bind(key, adjustment, 'value', Gio.SettingsBindFlags.DEFAULT);
    const scale = new Gtk.Scale({
        adjustment, digits: 0, draw_value: true, value_pos: Gtk.PositionType.RIGHT,
        width_request: 260, valign: Gtk.Align.CENTER,
    });
    for (const fps of [30, 45, 60])
        scale.add_mark(fps, Gtk.PositionType.BOTTOM, `${fps}`);
    const row = new Adw.ActionRow({title, subtitle});
    row.add_suffix(scale);
    return row;
}

export default class SnowDesktopPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        window.add(page);

        const frames = new Adw.PreferencesGroup({
            title: 'Frames per second',
            description: 'More frames look smoother, fewer use less power. ' +
                'Nothing is drawn while windows cover the desktop.',
        });
        frames.add(slider(settings, 'fps-mains', 'Plugged in', ''));
        frames.add(slider(settings, 'fps-battery', 'On battery', 'Stops after a minute without any input'));
        page.add(frames);

        const group = new Adw.PreferencesGroup({
            title: 'Wallpaper',
            description: 'The boat, the village, the castle and the northern lights only appear with the fjord wallpaper. ' +
                'Put your old one back before you remove the extension.',
        });
        const background = openBackground();
        const row = new Adw.ActionRow({title: 'Fjord wallpaper'});
        const button = new Gtk.Button({valign: Gtk.Align.CENTER});
        const update = () => {
            const on = isFjord(background);
            row.subtitle = on ? 'In use' : 'Not in use';
            button.label = on ? 'Put my old one back' : 'Use it';
        };
        button.connect('clicked', () => isFjord(background) ? useOld(settings) : useFjord(settings, this.path));
        const changed = background.connect('changed', update);
        window.connect('close-request', () => {
            background.disconnect(changed);
            return false;
        });
        update();
        row.add_suffix(button);
        group.add(row);
        page.add(group);
    }
}
