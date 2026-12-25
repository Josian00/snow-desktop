// SPDX-License-Identifier: GPL-2.0-or-later
// Puts the fjord wallpaper on the desktop, and the old one back.
// Used by the extension and by its settings window.
import Gio from 'gi://Gio';

const KEYS = ['picture-uri', 'picture-uri-dark', 'picture-options'];

export const openBackground = () => new Gio.Settings({schema_id: 'org.gnome.desktop.background'});

export const isFjord = background =>
    KEYS.slice(0, 2).some(key => background.get_string(key).includes('/fjord-'));

export function useFjord(settings, folder) {
    const background = openBackground();
    if (isFjord(background))
        return;
    settings.set_strv('old-wallpaper', KEYS.map(key => background.get_string(key)));
    const uri = Gio.File.new_for_path(`${folder}/wallpaper/fjord-aurora.png`).get_uri();
    [uri, uri, 'zoom'].forEach((value, i) => background.set_string(KEYS[i], value));
}

export function useOld(settings) {
    const background = openBackground(), old = settings.get_strv('old-wallpaper');
    KEYS.forEach((key, i) => old[i] ? background.set_string(key, old[i]) : background.reset(key));
}
