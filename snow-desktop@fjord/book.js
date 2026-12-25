// SPDX-License-Identifier: GPL-2.0-or-later
// The star in the top bar with the collection book, the shop and the goals, and
// next to it how many fish the cat has had.
import Cairo from 'cairo';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {paintBoat} from './boats.js';
import {drawPrey} from './fisher.js';
import {ACHIEVEMENTS, CATCHES, FISH_PRICE, PAGES, PRESENT_PRICES, STYLES, UPGRADES, WONDERS, itemName, itemRarity} from './game.js';
import {paintAurora} from './lights.js';
import {MAX_TREES, paintTree} from './trees.js';
import {drawUpgrade} from './village.js';
import {drawWonder} from './wonders.js';
import {RARITIES, describe, drawFish, presentOf} from './wardrobe.js';

const WIDTH = 590;
const COLUMNS = 5;
const SHELVES = ['Presents', 'Village', 'Wonders', 'Boat', 'Northern lights'];
const TILE = 'border-radius: 12px; padding: 7px 4px; background-color: #1d2d3c;';
const DIM = 'color: #8fa3b3;';

const V = Clutter.Orientation.VERTICAL;
const CENTER = Clutter.ActorAlign.CENTER;

const column = (style = '', props = {}) => new St.BoxLayout({orientation: V, style, ...props});
const row = (style = '', props = {}) => new St.BoxLayout({style, ...props});

function label(text, style = '', props = {}) {
    const l = new St.Label({text, style, ...props});
    l.clutter_text.line_wrap = true;
    l.clutter_text.ellipsize = 0;
    return l;
}

// paint(cr, w, h) draws the picture; shadow turns it into a silhouette.
function picture(w, h, paint, shadow = false) {
    const area = new St.DrawingArea({width: w, height: h, x_align: CENTER});
    area.connect('repaint', a => {
        const cr = a.get_context();
        const [sw, sh] = a.get_surface_size();
        cr.save();
        cr.scale(sw / w, sh / h);
        paint(cr, w, h);
        cr.restore();
        if (shadow) {
            cr.setOperator(Cairo.Operator.ATOP);
            cr.setSourceRGB(0.05, 0.09, 0.13);
            cr.paint();
        }
        cr.$dispose();
    });
    return area;
}

function paintItem(kind) {
    return (cr, w, h) => {
        cr.translate(w / 2, h / 2);
        if (kind in CATCHES) {
            const prey = kind.slice(6), upright = ['boot', 'bottle', 'lobster'].includes(prey);
            const k = w / ({big: 53, fish: 46, herring: 46, salmon: 40, lantern: 44}[prey] ?? 36);
            cr.scale(k, k);
            if (upright)
                cr.translate(prey === 'boot' ? -4 : 0, -12);
            else
                cr.translate(prey === 'big' ? -25 : prey === 'salmon' ? -19 : -14, prey === 'lantern' ? 3 : 0);
            drawPrey(cr, prey, 0, 0, upright ? Math.PI / 2 : 0);
        } else {
            cr.scale(w * 0.98, h * 0.98);
            describe(kind).draw(cr, 1.2);
        }
    };
}

export const Book = GObject.registerClass(
class SnowDesktopBook extends PanelMenu.Button {
    // actions: settings(), fetch(kind), buyPresent(rarity), buyFish(), build(id),
    // newWish(), goods(), inUse(kind), villageVisible(), trees(), plant(style)
    _init(game, actions) {
        super._init(0.5, 'Snow Desktop');
        this._game = game;
        this._actions = actions;
        this._tab = 'Collection';
        this._page = PAGES[0].id;
        this._shelf = SHELVES[0];

        const box = row('spacing: 4px;');
        box.add_child(new St.Icon({icon_name: 'starred-symbolic', style_class: 'system-status-icon', style: 'padding: 0; color: #ffd66e;'}));
        this._count = new St.Label({y_align: CENTER, style: 'color: #ffd66e; font-weight: bold;'});
        box.add_child(this._count);
        const fish = picture(21, 12, (cr, w) => {
            cr.scale(w / 31, w / 31);
            cr.translate(1, 9);
            drawFish(cr, 'salmon');
        });
        fish.style = 'margin-left: 7px;';
        fish.y_align = CENTER;
        box.add_child(fish);
        this._fed = new St.Label({y_align: CENTER, style: 'color: #ffb3c7; font-weight: bold;'});
        box.add_child(this._fed);
        this.add_child(box);

        const item = new PopupMenu.PopupBaseMenuItem({reactive: false, can_focus: false});
        item.style = 'padding: 0;';
        this._body = column(`width: ${WIDTH}px; spacing: 12px; padding: 16px; border-radius: 14px; ` +
            'background-color: #121d28; color: #dfe8ef; font-size: 13px;');
        item.add_child(this._body);
        this.menu.box.style = 'background-color: #121d28; border: 1px solid #26394b; padding: 0;';
        this.menu.addMenuItem(item);
        this.menu.connect('open-state-changed', (_m, open) => {
            this._sure = false;         // about starting a new winter
            if (open)
                this._fill();
        });
        this.refresh();
    }

    // Something in the game has changed.
    refresh() {
        this._count.text = `${this._game.stars}`;
        this._fed.text = `${this._game.counts.fed}`;
        if (!this.menu.isOpen || this._idle)
            return;
        // Later, because the button that was just clicked gets replaced too.
        this._idle = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._idle = 0;
            this._fill();
            return GLib.SOURCE_REMOVE;
        });
    }

    destroy() {
        if (this._idle)
            GLib.source_remove(this._idle);
        this._idle = 0;
        super.destroy();
    }

    _button(child, style, onClick, enabled = true) {
        const button = new St.Button({style, can_focus: enabled, reactive: enabled, track_hover: enabled});
        if (typeof child === 'string')
            button.label = child;
        else
            button.set_child(child);
        if (enabled) {
            button.connect('clicked', () => {
                onClick();
                this.refresh();
            });
            button.connect('notify::hover', () => (button.opacity = button.hover ? 215 : 255));
        }
        return button;
    }

    _fill() {
        const scrolled = this._scroll?.vadjustment.value ?? 0;
        this._scroll = null;
        this._body.destroy_all_children();

        const top = row('spacing: 6px;');
        for (const name of ['Collection', 'Shop', 'Trees', 'Sell', 'Goals']) {
            const on = name === this._tab;
            top.add_child(this._button(name, 'padding: 7px 15px; border-radius: 99px; font-weight: bold; ' +
                (on ? 'background-color: #ffd66e; color: #1a2430;' : 'background-color: #1d2d3c; color: #dfe8ef;'),
            () => (this._tab = name)));
        }
        top.add_child(label(`★ ${this._game.stars}`, 'color: #ffd66e; font-weight: bold; font-size: 20px;',
            {x_expand: true, x_align: Clutter.ActorAlign.END, y_align: CENTER}));
        const gear = this._button(new St.Icon({icon_name: 'emblem-system-symbolic', icon_size: 16}),
            'padding: 7px; border-radius: 99px; color: #dfe8ef;', () => {
                this.menu.close();
                this._actions.settings();
            });
        gear.accessible_name = 'Settings';
        gear.y_align = CENTER;
        top.add_child(gear);
        this._body.add_child(top);
        this[`_fill${this._tab}`]();
        if (this._scroll && scrolled)
            this._scroll.vadjustment.value = scrolled;
    }

    // Puts things into rows of equal columns.
    _grid(parent, children, columns, spacing = 8) {
        const box = column(`spacing: ${spacing}px;`);
        for (let i = 0; i < children.length; i += columns) {
            const line = new St.Widget({layout_manager: new Clutter.BoxLayout({homogeneous: true, spacing}), x_expand: true});
            for (let k = 0; k < columns; k++) {
                const child = children[i + k] ?? new St.Widget();
                child.x_expand = true;
                line.add_child(child);
            }
            box.add_child(line);
        }
        parent.add_child(box);
    }

    _chip(text, on, onClick, colour = '#dfe8ef') {
        return this._button(text, 'padding: 4px 9px; border-radius: 8px; font-size: 12px; ' +
            `background-color: ${on ? '#3a5570' : 'transparent'}; color: ${colour};`, onClick);
    }

    // ---- The collection ----

    _fillCollection() {
        const {found, pages} = this._game;
        const chips = PAGES.map(page => {
            const n = page.kinds.filter(k => found.has(k)).length;
            return this._chip(`${page.name} ${n}/${page.kinds.length}`, page.id === this._page,
                () => (this._page = page.id), n === page.kinds.length ? '#ffd66e' : '#dfe8ef');
        });
        this._grid(this._body, chips, 5, 5);

        const page = PAGES.find(p => p.id === this._page);
        this._grid(this._body, page.kinds.map(kind => {
            const known = found.has(kind), rarity = RARITIES[itemRarity(kind)];
            const box = column('spacing: 3px;', {x_expand: true});
            box.add_child(picture(62, 62, paintItem(kind), !known));
            box.add_child(label(known ? itemName(kind) : '? ? ?', 'font-size: 12px; text-align: center;', {x_align: CENTER}));
            box.add_child(label(rarity.name, `font-size: 10px; color: ${rarity.colour};`, {x_align: CENTER}));
            return this._button(box, `${TILE} border: 1px solid ${known ? rarity.colour : '#26394b'};`,
                () => this._actions.fetch(kind), known && !(kind in CATCHES));
        }), COLUMNS);

        const done = pages.has(page.id);
        this._body.add_child(label(`${done ? '✓ Complete' : 'Fill this page'}: 50 ★ and ${page.reward}`,
            done ? 'color: #ffd66e;' : DIM));
        this._body.add_child(label(page.id === 'catches'
            ? 'The angler pulls these out of the lake. Watch the boat.'
            : 'Click something you have found to get a copy of it. So you can sell the original without losing it.', `${DIM} font-size: 12px;`));
    }

    // ---- The shop ----

    _price(price, onClick, text = `${price} ★`) {
        const can = this._game.stars >= price;
        return this._button(text, 'padding: 4px 12px; border-radius: 99px; font-weight: bold; ' +
            (can ? 'background-color: #ffd66e; color: #1a2430;' : 'background-color: #26394b; color: #8fa3b3;'), onClick, can);
    }

    _fillShop() {
        this._grid(this._body, SHELVES.map(name =>
            this._chip(name, name === this._shelf, () => {
                this._shelf = name;
                this._sure = false;
            })), SHELVES.length, 5);
        this[{Presents: '_fillPresents', Village: '_fillVillage', Wonders: '_fillWonders', Boat: '_fillBoat', 'Northern lights': '_fillLights'}[this._shelf]]();
        if (this._shelf !== 'Presents' && !this._actions.villageVisible())
            this._body.add_child(label('This needs the fjord wallpaper.', DIM));
    }

    // A tile for something that can be bought and then used.
    _style(type, {id, name, price, about, needs}, paint, w, h, action = null) {
        const game = this._game, owned = game.owns(type, id), on = game.chosen[type] === id;
        const box = column(`${TILE} spacing: 5px; border: 1px solid ${on ? '#ffd66e' : '#26394b'};`);
        box.add_child(picture(w, h, paint));
        box.add_child(label(name, 'font-size: 12px; font-weight: bold;', {x_align: CENTER}));
        if (about)
            box.add_child(label(about, `${DIM} font-size: 11px; text-align: center;`, {x_align: CENTER}));
        const button = on ? label('✓ In use', 'color: #ffd66e; font-weight: bold; padding: 4px 0;')
            : owned ? this._price(0, action ?? (() => game.choose(type, id)), action ? 'Plant' : 'Use')
                : needs ? label(`Find: ${itemName(needs)}`, `${DIM} font-size: 11px; text-align: center; padding: 4px 0;`)
                    : this._price(price, () => game.buyStyle(type, id));
        button.x_align = CENTER;
        box.add_child(button);
        return box;
    }

    _fillBoat() {
        const {boat, paint} = this._game.chosen;
        this._body.add_child(label('Boats', 'font-weight: bold;'));
        this._grid(this._body, STYLES.boat.map(s => this._style('boat', s, (cr, w, h) => paintBoat(cr, s.id, paint, w, h), 124, 92)), 4);
        this._body.add_child(label('Paint, for all boats', 'font-weight: bold;'));
        this._grid(this._body, STYLES.paint.map(s => this._style('paint', s, (cr, w, h) => paintBoat(cr, boat, s.id, w, h), 100, 66)), 4);
    }

    _fillLights() {
        this._grid(this._body, STYLES.aurora.map(s => this._style('aurora', s, (cr, w, h) => paintAurora(cr, s.id, w, h), 124, 78)), 4);
        this._body.add_child(label('Ever changing goes through all the colours you have. It takes a few seconds until a new colour shows.',
            `${DIM} font-size: 12px;`));
    }

    _fillPresents() {
        this._body.add_child(label('Presents, always with something new while there is any', 'font-weight: bold;'));
        const goods = Object.entries(PRESENT_PRICES).map(([rarity, price]) => ({
            name: RARITIES[rarity].name, colour: RARITIES[rarity].colour, price,
            kind: rarity === 'common' ? 0 : presentOf(rarity), buy: () => this._actions.buyPresent(rarity),
        }));
        goods.push({name: 'Fish for the cat', colour: '#c3ced6', price: FISH_PRICE, kind: 'fish', buy: () => this._actions.buyFish()});
        this._grid(this._body, goods.map(({name, colour, price, kind, buy}) => {
            const box = column(`${TILE} spacing: 5px;`);
            box.add_child(picture(52, 52, paintItem(kind)));
            box.add_child(label(name, `font-size: 12px; color: ${colour};`, {x_align: CENTER}));
            const button = this._price(price, buy);
            button.x_align = CENTER;
            box.add_child(button);
            return box;
        }), COLUMNS);

    }

    // One of the big tiles, with the picture on the left
    _building(name, about, paint, button) {
        const box = row(`${TILE} padding: 9px; spacing: 10px;`);
        box.add_child(picture(84, 76, paint));
        const text = column('spacing: 3px;', {x_expand: true});
        text.add_child(label(name, 'font-weight: bold;'));
        text.add_child(label(about, `${DIM} font-size: 11px; width: 150px;`));
        button.x_align = Clutter.ActorAlign.START;
        text.add_child(button);
        box.add_child(text);
        return box;
    }

    _fillVillage() {
        const game = this._game;
        this._grid(this._body, UPGRADES.map(({id, name, about}) => {
            const level = game.level(id), price = game.nextPrice(id);
            const button = price === null ? label('✓ Level 3', 'color: #ffd66e; font-weight: bold;')
                : this._price(price, () => this._actions.build(id), level ? `Level ${level + 1}:  ${price} ★` : undefined);
            return this._building(level > 1 ? `${name}  ${'I'.repeat(level)}` : name, about(level || 1),
                (cr, w, h) => drawUpgrade(cr, id, w, h, level || 1), button);
        }), 2);
    }

    // What's written on a wonder that is there already, and its button
    _wonderNow(id) {
        const game = this._game, {fed} = game.serpent;
        const there = label('✓ Yours', 'color: #ffd66e; font-weight: bold;');
        switch (id) {
        case 'workshop': {
            const rests = game.bellRests;
            return ['The elves give away a present now and then', rests
                ? label(`The bell rests for ${rests} min`, `${DIM} font-size: 12px;`) : this._price(0, () => this._actions.ring(), 'Call Santa')];
        }
        case 'mailship':
            return [`On its next visit it pays ${game.hold} ★ for the angler's catch`, there];
        case 'serpent':
            return [game.hatched ? `Has eaten ${fed} fish. It brings presents, sooner if you feed it`
                : `Drop fish on it: ${fed} of ${game.eggNeeds}. They are in presents and in the shop`, there];
        }
        return [null, there];
    }

    _fillWonders() {
        const game = this._game;
        this._grid(this._body, WONDERS.map(({id, name, price, about}) => {
            const [now, button] = game.built.has(id) ? this._wonderNow(id) : [null, this._price(price, () => this._actions.build(id))];
            const serpent = id === 'serpent' && game.hatched;
            return this._building(serpent ? 'Sea serpent' : name, now ?? about,
                (cr, w, h) => drawWonder(cr, id === 'serpent' && !serpent ? 'egg' : id, w, h), button);
        }), 2);

        const {winters, winterBonus: share, canStartWinter: can} = game;
        const box = row(`${TILE} padding: 11px 14px; spacing: 12px;`);
        const text = column('spacing: 2px;', {x_expand: true});
        text.add_child(label(winters ? `A new winter  (${winters} so far: +${share * 100 * winters}% ★)` : 'A new winter', 'font-weight: bold;'));
        text.add_child(label(!can ? `Once you own all of the village and all six wonders, you can start over: ${share * 100}% more stars for good, and a golden star on the highest summit.`
            : this._sure ? 'Really? The village and four of the wonders will be gone.'
                : `The village starts over. You keep your stars, your collection, the golden cat and the sea serpent, and earn ${share * 100}% more for good.`, `${DIM} font-size: 12px; width: 400px;`));
        box.add_child(text);
        if (can) {
            const button = this._price(0, () => {
                if (this._sure)
                    this._actions.startWinter();
                this._sure = !this._sure;
            }, this._sure ? 'Yes, start' : 'Start');
            button.y_align = CENTER;
            box.add_child(button);
        }
        this._body.add_child(box);
    }

    // ---- Trees ----

    _fillTrees() {
        const trees = this._actions.trees();
        this._body.add_child(label(`Your trees (${trees.length})`, 'font-weight: bold;'));
        const biggest = Math.max(...trees.map(({tree}) => tree.size));
        const round = (text, onClick) => this._button(text,
            'width: 24px; height: 24px; border-radius: 99px; background-color: #33485c; color: #dfe8ef; font-weight: bold;', onClick);
        this._grid(this._body, trees.map(({tree, scene}) => {
            const box = column(`${TILE} spacing: 4px;`);
            const tall = Math.max(24, 66 * tree.size / biggest);    // to see which one it is
            const frame = new St.Widget({layout_manager: new Clutter.BinLayout(), height: 68, x_expand: true});
            const art = picture(tall * 0.75, tall, (cr, w, h) => paintTree(cr, tree.style, w, h));
            art.y_align = Clutter.ActorAlign.END;
            art.x_expand = art.y_expand = true;
            frame.add_child(art);
            box.add_child(frame);
            const line = row('spacing: 4px;', {x_align: CENTER});
            line.add_child(round('−', () => scene.scaleTree(tree, -2)));
            line.add_child(round('+', () => scene.scaleTree(tree, 2)));
            line.add_child(round('✕', () => scene.fell(tree)));
            box.add_child(line);
            return box;
        }), 6);
        this._body.add_child(label('On the desktop: drag a tree to move it, scroll over it to change its size, right-click it to remove it. ' +
            'What hangs on it falls into the snow.', `${DIM} font-size: 12px;`));
        this._body.add_child(label('Plant another', 'font-weight: bold;'));
        this._grid(this._body, STYLES.tree.map(s => this._style('tree', s, (cr, w, h) => paintTree(cr, s.id, w, h), 62, 78,
            () => this._actions.plant(s.id))), COLUMNS);
        if (trees.length >= MAX_TREES)
            this._body.add_child(label(`There's room for ${MAX_TREES} trees.`, DIM));
    }

    // ---- Selling ----

    _fillSell() {
        const goods = this._actions.goods();
        const kinds = new Map();
        for (const g of goods)
            kinds.set(g.item.kind, [...kinds.get(g.item.kind) ?? [], g]);
        const total = list => list.reduce((sum, g) => sum + this._game.worth(g.item), 0);
        // Fish are for the cat, so they only go one by one.
        const things = [...kinds.values()].filter(list => list[0].item.slot !== 'food');
        // Copies first; one stays unless there's another in use.
        const spare = things.flatMap(list => {
            const sorted = [...list].sort((a, b) => this._game.worth(a.item) - this._game.worth(b.item));
            return this._actions.inUse(list[0].item.kind) ? sorted : sorted.slice(0, -1);
        });

        const top = row('spacing: 8px;');
        for (const [name, list] of [['Sell duplicates', spare], ['Sell everything', things.flat()]]) {
            top.add_child(this._price(list.length ? 0 : Infinity, () => this._game.sell(list),
                `${name}  (${list.length})  +${total(list)} ★`));
        }
        this._body.add_child(top);
        this._body.add_child(label('This is what lies in the snow. Whatever is worn, hanging on a tree or on a mountain stays, ' +
            'and so do presents and fish. Click something to sell just one.', `${DIM} font-size: 12px;`));
        if (!goods.length) {
            this._body.add_child(label('Nothing is lying around right now.', 'padding: 24px 0;', {x_align: CENTER}));
            return;
        }
        const list = column();
        this._grid(list, [...kinds].map(([kind, same]) => {
            const {name, rarity} = describe(kind);
            // The most valuable one, copies last
            const best = same.reduce((a, b) => this._game.worth(b.item) > this._game.worth(a.item) ? b : a);
            const stars = this._game.worth(best.item);
            const box = column('spacing: 3px;', {x_expand: true});
            box.add_child(picture(54, 54, paintItem(kind)));
            box.add_child(label(same.length > 1 ? `${name} ×${same.length}` : name, 'font-size: 12px; text-align: center;', {x_align: CENTER}));
            box.add_child(label(stars ? `+${stars} ★` : 'copy, 0 ★',
                stars ? 'font-size: 12px; font-weight: bold; color: #ffd66e;' : `${DIM} font-size: 12px;`, {x_align: CENTER}));
            return this._button(box, `${TILE} border: 1px solid ${RARITIES[rarity].colour};`, () => this._game.sell([best]));
        }), COLUMNS);
        if (kinds.size <= COLUMNS * 3) {
            this._body.add_child(list);
        } else {
            this._scroll = new St.ScrollView({style: 'height: 380px;', x_expand: true, child: list});
            this._body.add_child(this._scroll);
        }
    }

    // ---- Wishes and achievements ----

    _fillGoals() {
        const game = this._game;
        const wish = row(`${TILE} padding: 11px 14px; spacing: 12px;`);
        const text = column('spacing: 2px;', {x_expand: true});
        text.add_child(label(game.wish ? `${game.wishFrom === 'cat' ? 'The cat' : 'A villager'} wishes  (+${game.wishStars} ★)` : 'Wishes',
            'font-weight: bold;'));
        text.add_child(label(game.wishText ?? 'Nobody needs anything right now. Somebody will ask soon.', 'width: 400px;'));
        wish.add_child(text);
        if (game.wish) {
            const other = this._button('Another', 'padding: 5px 12px; border-radius: 99px; background-color: #26394b; color: #dfe8ef;',
                () => this._actions.newWish());
            other.y_align = CENTER;
            wish.add_child(other);
        }
        this._body.add_child(wish);

        const {fed, shared} = game.counts;
        const cat = row(`${TILE} padding: 9px 14px; spacing: 14px;`);
        cat.add_child(picture(46, 28, (cr, w) => {
            cr.scale(w / 40, w / 40);
            cr.translate(1, 12);
            drawFish(cr, 'salmon');
        }));
        cat.add_child(label(`${fed}`, 'font-size: 24px; font-weight: bold; color: #ffb3c7;', {y_align: CENTER}));
        const about = column('spacing: 1px;', {y_align: CENTER});
        about.add_child(label('fish you have fed to the cat', 'font-weight: bold;'));
        about.add_child(label(`The angler gave it ${shared} more. ${fed >= 100 ? "It can't get any rounder." : 'It gets a little rounder with every one of yours.'}`, `${DIM} font-size: 12px; width: 420px;`));
        cat.add_child(about);
        this._body.add_child(cat);

        const list = column('spacing: 8px;');
        this._grid(list, ACHIEVEMENTS.map(a => {
            const done = game.done.has(a.id);
            const box = column(`${TILE} padding: 9px 12px; spacing: 2px; ${done ? 'border: 1px solid #ffd66e;' : 'border: 1px solid #26394b;'}`);
            const head = row();
            head.add_child(label(`${done ? '✓ ' : ''}${a.name}`, `font-weight: bold; ${done ? 'color: #ffd66e;' : ''}`, {x_expand: true}));
            head.add_child(label(`${a.stars} ★`, done ? DIM : 'color: #ffd66e;'));
            box.add_child(head);
            const count = a.goal && !done ? `  (${Math.min(a.goal, game.count(a))}/${a.goal})` : '';
            box.add_child(label(a.about + count, `${DIM} font-size: 12px;`));
            return box;
        }), 2);
        this._scroll = new St.ScrollView({style: 'height: 380px;', x_expand: true, child: list});
        this._body.add_child(this._scroll);
    }
});
