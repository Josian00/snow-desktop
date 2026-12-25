// SPDX-License-Identifier: GPL-2.0-or-later
// Is the laptop running on its battery, and has the user gone away?
import Gio from 'gi://Gio';

export class Power {
    // changed() is called when the charger is plugged in or out.
    constructor(changed) {
        this._cancel = new Gio.Cancellable();
        this._idle = global.backend.get_core_idle_monitor();
        this._watch = 0;
        this.forced = null;         // true or false overrides the battery, for tests
        Gio.DBusProxy.new_for_bus(Gio.BusType.SYSTEM, Gio.DBusProxyFlags.NONE, null,
            'org.freedesktop.UPower', '/org/freedesktop/UPower', 'org.freedesktop.UPower',
            this._cancel, (_o, result) => {
                try {
                    this._proxy = Gio.DBusProxy.new_for_bus_finish(result);
                    this._proxy.connectObject('g-properties-changed', () => changed(), this);
                    changed();
                } catch (e) {
                    if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        console.warn(`Snow Desktop: can't tell whether this runs on battery: ${e.message}`);
                }
            });
    }

    get onBattery() {
        return this.forced ?? this._proxy?.get_cached_property('OnBattery')?.unpack() ?? false;
    }

    // Seconds since the mouse, touchpad or keyboard was last used
    get away() {
        return this._idle.get_idletime() / 1000;
    }

    // Calls back once, as soon as the user does anything.
    onReturn(callback) {
        this.forget();
        this._watch = this._idle.add_user_active_watch(() => {
            this._watch = 0;
            callback();
        });
    }

    forget() {
        if (this._watch)
            this._idle.remove_watch(this._watch);
        this._watch = 0;
    }

    destroy() {
        this.forget();
        this._cancel.cancel();
        this._proxy?.disconnectObject(this);
        this._proxy = null;
    }
}
