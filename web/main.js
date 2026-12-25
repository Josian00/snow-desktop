// SPDX-License-Identifier: GPL-2.0-or-later
// Snow Desktop in a browser: what extension.js is for GNOME. Everything in
// game/ is shared with the desktop version.
import {Book} from 'game/book.js';
import {FISH_PRICE, Game, PRESENT_PRICES, STYLES} from 'game/game.js';
import {Scene} from 'game/scene.js';
import {createTextures} from 'game/textures.js';
import {presentOf} from 'game/wardrobe.js';

import Clutter, {animate, deliver, render, stage} from './gnome/clutter.js';
import {wording} from './gnome/st.js';

// ---- Things you may want to tweak ----
const TALLEST = 1080, LOWEST = 860;     // height of the scene, in its own units
const NARROWEST = 1200;
const SHARPNESS = 2;                    // at most this many pixels per CSS pixel
const BLURRIEST = 0.7;                   // how far that may go down on slow computers
const SHORTEST_FRAME = 12;              // ms; fast screens needn't cost more power
const DRIFT = 90;                       // seconds between colours of the ever changing northern lights
const SAVE_PAUSE = 20;                  // seconds between saves while playing
// --------------------------------------

const KEY = 'snow-desktop', SCENE = 'monitor-0', COLUMN = 6;    // the same format as the desktop version

const $ = id => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d');

wording.set('at the right end of the top bar', 'at the top right');
wording.set('On the desktop: drag', 'In the snow: drag');

// ---- Saving ----

function load() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        return saved && typeof saved === 'object' ? saved : {};
    } catch {
        return {};
    }
}

const saved = load();
const game = new Game(saved.progress);
const textures = createTextures();
let scene = null, zoom = 1, sharpest = SHARPNESS, unsaved = 0, leaving = false;

function collect() {
    if (scene)
        saved[SCENE] = scene.serialize();
    saved.progress = game.serialize();
}

function store() {
    if (leaving)
        return;         // the page is about to load another game
    unsaved = 0;
    collect();
    try {
        localStorage.setItem(KEY, JSON.stringify(saved));
    } catch (e) {
        console.warn('Snow Desktop: could not save the game:', e);
    }
}

// Moves everything to the same place in a scene of another width.
function stretch(old, width) {
    if (!Array.isArray(old?.depth) || old.depth.length < 2)
        return old;
    const last = old.depth.length - 1, k = width / (last * COLUMN);
    if (Math.abs(k - 1) < 0.01)
        return old;
    const move = list => Array.isArray(list) ? list.map(i => ({...i, x: i?.x * k})) : list;
    return {
        ...old, balls: move(old.balls), loot: move(old.loot),
        depth: Array.from({length: Math.ceil(width / COLUMN) + 1}, (_, i) => old.depth[Math.min(last, Math.round(i / k))]),
    };
}

// ---- The scene ----

function build() {
    const {innerWidth: w, innerHeight: h} = window;
    if (w < 50 || h < 50)
        return;
    zoom = h / Math.min(TALLEST, Math.max(LOWEST, h / 0.8));
    zoom = Math.min(zoom, w / NARROWEST);
    const width = Math.round(w / zoom), height = Math.round(h / zoom);
    const sharp = Math.min(sharpest, devicePixelRatio || 1);
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    stage.scale = canvas.width / width;
    if (scene && scene.w === width && scene.h === height)
        return;
    if (scene) {
        collect();
        scene.destroy();
    }
    stage.root = new Clutter.Actor({width, height});
    const area = {x: 0, y: 0, width, height, monitor: {x: 0, y: 0, width, height}};
    scene = new Scene(stage.root, area, textures, stretch(saved[SCENE], width), game);
}

// ---- The northern lights, in the colour chosen in the shop ----

function aurora(seconds) {
    const {aurora: chosen} = game.chosen;
    if (chosen !== 'drift')
        return chosen;
    const own = STYLES.aurora.map(a => a.id).filter(id => id !== 'drift' && game.owns('aurora', id));
    return own[Math.floor(seconds / DRIFT) % own.length];
}

let shining = 'green';      // the wallpaper itself
function shine(colour) {
    if (colour === shining)
        return;
    shining = colour;
    for (const old of $('sky').querySelectorAll('.lights')) {
        old.classList.remove('on');
        setTimeout(() => old.remove(), 6000);
    }
    if (colour === 'green')
        return;
    const lights = new Image();
    lights.className = 'lights';
    lights.alt = '';
    lights.src = `art/aurora-${colour}.webp`;
    $('sky').append(lights);
    lights.decode().then(() => {
        if (shining === colour)
            requestAnimationFrame(() => lights.classList.add('on'));
    }, e => console.warn('Snow Desktop: no other northern lights:', e));
}

// ---- The book ----

const buy = (price, deliverTo) => game.spend(price) && deliverTo(scene);
const book = new Book(game, {
    settings: () => $('settings').showModal(),
    fetch: kind => {
        // One copy at a time
        if (!scene.loot.items.some(i => i.copy && i.kind === kind))
            scene.deliver(kind, {copy: true});
    },
    buyPresent: rarity => buy(PRESENT_PRICES[rarity], s => s.deliver(presentOf(rarity), {sure: true})),
    buyFish: () => buy(FISH_PRICE, s => s.deliver(Math.random() < 0.5 ? 'fish' : 'fish-herring')),
    build: id => game.build(id, scene),
    plant: style => scene.plant(style),
    trees: () => scene.trees.map(tree => ({tree, scene})).sort((a, b) => a.tree.x - b.tree.x),
    newWish: () => game.newWish([scene]),
    goods: () => scene.loot.loose.map(item => ({item, scene})),
    inUse: kind => scene.loot.items.some(i => i.kind === kind && !i.landed),
    villageVisible: () => true,
});
book.element().setAttribute('aria-label', 'Your collection, the shop and your goals');
$('bar').append(book.element(), book.menu.element());

let shown = '';
game.onChange = () => {
    book.refresh();
    const now = JSON.stringify([game.built.size, game.pages.size, game.chosen, game.counts.fed]);
    if (shown !== now) {
        shown = now;
        scene?.refresh();
    }
    unsaved ||= performance.now();
};

// ---- The mouse ----

const point = e => ({x: e.clientX / zoom, y: e.clientY / zoom});
// Counted from 1 here; Ctrl and a click is a right click on a Mac.
const button = e => e.button === 0 && e.ctrlKey ? 3 : e.button + 1;

canvas.addEventListener('pointerdown', e => {
    book.menu.close();
    canvas.setPointerCapture(e.pointerId);
    deliver('button-press-event', {...point(e), button: button(e)});
});
canvas.addEventListener('pointermove', e => deliver('motion-event', point(e)));
canvas.addEventListener('pointerup', e => deliver('button-release-event', {...point(e), button: button(e)}));
canvas.addEventListener('pointercancel', () => {
    const [x, y] = stage.pointer;
    deliver('button-release-event', {x, y, button: 1});
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const notch = e.deltaMode ? 3 : 100;
    deliver('scroll-event', {...point(e), scroll: Math.max(-3, Math.min(3, e.deltaY / notch))});
}, {passive: false});
addEventListener('keydown', e => e.key === 'Escape' && book.menu.close());

// ---- Help and settings ----

$('help').onclick = () => $('howto').showModal();
$('fullscreen').onclick = () => {
    $('settings').close();
    if (document.fullscreenElement)
        document.exitFullscreen();
    else
        document.documentElement.requestFullscreen?.();
};
$('save').onclick = () => {
    store();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(saved)], {type: 'application/json'}));
    link.download = 'snow-desktop.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('load').onclick = () => $('file').click();
$('file').onchange = async () => {
    const [file] = $('file').files;
    $('file').value = '';
    try {
        const other = JSON.parse(await file.text());
        if (!Number.isFinite(other?.progress?.stars))
            throw new Error('no game in it');
        if (confirm('Replace your current game with the one from the file?'))
            replace(JSON.stringify(other));
    } catch (e) {
        console.warn('Snow Desktop:', e);
        $('problem').textContent = "That file doesn't hold a saved game.";
    }
};
$('restart').onclick = () => {
    if (confirm('Start over? Your snowmen, stars and collection will be gone.'))
        replace(null);
};
$('settings').onclose = () => ($('problem').textContent = '');

function replace(text) {
    if (text === null)
        localStorage.removeItem(KEY);
    else
        localStorage.setItem(KEY, text);
    leaving = true;
    location.reload();
}

// ---- Every frame ----

// Rather a little less sharp than stuttering: looks at three seconds at a time.
let frames = 0, spent = 0;
function pace(ms) {
    if (ms > 250) {             // was hidden or just loading
        frames = spent = 0;
        return;
    }
    frames++;
    spent += ms;
    if (spent < 3000)
        return;
    const slow = spent / frames > 22, now = canvas.width / innerWidth;
    frames = spent = 0;
    if (slow && now > BLURRIEST) {
        sharpest = Math.max(BLURRIEST, now * 0.75);
        build();
    }
}

let last = performance.now();
function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < SHORTEST_FRAME)
        return;
    const dt = Math.min(0.1, (now - last) / 1000);
    pace(now - last);
    last = now;
    try {
        // Long steps would let fast snowballs jump over things.
        const parts = Math.ceil(dt / 0.05);
        for (let i = 0; i < parts; i++)
            scene.step(dt / parts);
        game.step(dt, [scene]);
        animate(dt);
        shine(aurora(now / 1000));
        render(ctx);
    } catch (e) {
        console.error('Snow Desktop:', e);      // and carry on
    }
    if (unsaved && now - unsaved > SAVE_PAUSE * 1000)
        store();
}

let resizing = 0;
addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(build, 200);
});
document.addEventListener('visibilitychange', () => document.hidden && store());
addEventListener('pagehide', store);

build();
if (!Object.hasOwn(saved, SCENE))
    $('howto').showModal();
requestAnimationFrame(frame);

// For tests
globalThis.snow = {game, book, get scene() {
    return scene;
}};
