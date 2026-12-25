// SPDX-License-Identifier: GPL-2.0-or-later
// Stands in for the buttons in GNOME's top bar and the menus below them.
import Clutter from './clutter.js';
import St from './st.js';

class Menu extends St.BoxLayout {
    _init() {
        super._init({orientation: Clutter.Orientation.VERTICAL});
        this.box = this;
        this.isOpen = false;
        this.element().className = 'menu';
        this.element().hidden = true;
    }

    addMenuItem(item) {
        this.add_child(item);
    }

    toggle(open = !this.isOpen) {
        if (open === this.isOpen)
            return;
        this.isOpen = open;
        this.element().hidden = !open;
        this.$emit('open-state-changed', open);
    }

    close() {
        this.toggle(false);
    }
}

export class PopupBaseMenuItem extends St.BoxLayout {
    _init() {
        super._init({orientation: Clutter.Orientation.VERTICAL});
    }
}

export class Button extends St.Button {
    _init(_align, name) {
        super._init({reactive: true, accessible_name: name});
        this.menu = new Menu();
        this.connect('clicked', () => this.menu.toggle());
    }

    destroy() {
        this.menu.destroy();
        super.destroy();
    }
}
