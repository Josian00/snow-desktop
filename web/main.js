// SPDX-License-Identifier: GPL-2.0-or-later
// Snow Desktop in a browser: what extension.js is for GNOME. Everything in
// game/ is shared with the desktop version.
import {Book} from 'game/book.js';
import {FISH_PRICE, Game, PRESENT_PRICES, STYLES} from 'game/game.js';
import {Scene} from 'game/scene.js';
import {createTextures} from 'game/textures.js';
import {presentOf} from 'game/wardrobe.js';

import * as camera from './camera.js';
import Clutter, {animate, deliver, render, stage} from './gnome/clutter.js';
import {text as sceneText, wording} from './gnome/st.js';
import * as saves from './saves.js';
import {listen} from './touch.js';

// ---- Things you may want to tweak ----
const TALLEST = 1080, LOWEST = 860;     // height of the scene, in its own units
const NARROWEST = 1200;
const LOWEST_ON_PHONES = 760;           // the lower, the larger everything in it
const READABLE = 13 / 15;               // on touch screens: size of speech bubbles, compared to the desktop
const SHARPNESS_ON_PHONES = 1.5;
const EDGE = 26;                        // CSS pixels of plain snow at the bottom of touch screens, where swipes belong to the system
const SHARPNESS = 2;                    // at most this many pixels per CSS pixel
const BLURRIEST = 0.7;                   // how far that may go down on slow computers
const SHORTEST_FRAME = 12;              // ms; fast screens needn't cost more power
const CALM_FRAME = 28;                  // the same when saving power, for 30 a second
const DRIFT = 90;                       // seconds between colours of the ever changing northern lights
const SAVE_PAUSE = 20;                  // seconds between saves while playing
// --------------------------------------

const PICTURE = 1800 / 2880;             // height of the landscape, compared to its width
const SCENE = 'monitor-0', COLUMN = 6;    // the same format as the desktop version
const CALM = 'snow-desktop-calm';       // whether to save power; only for this device

const touchScreen = matchMedia('(pointer: coarse)').matches;
const phone = touchScreen && Math.min(screen.width, screen.height) < 600;
const root = document.documentElement;
root.classList.toggle('touch', touchScreen);
root.classList.toggle('phone', phone);

const $ = id => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d');

wording.set('at the right end of the top bar', 'at the top right');
wording.set('On the desktop: drag', 'In the snow: drag');
if (touchScreen) {
    wording.set('Click ', 'Tap ');
    wording.set('scroll over it to', 'hold it and pull with a second finger to');
    wording.set('right-click it to', 'press and hold it to');
}

// ---- Saving ----

// Opened with a link that holds a game?
if (saves.isLink(location.hash)) {
    const link = location.hash;
    history.replaceState(null, '', location.pathname + location.search);
    try {
        const text = await saves.fromLink(link);
        if (saves.stale() ? confirm('Replace your current game with the one from this link?') : true)
            await saves.replace(text);
    } catch (e) {
        console.warn('Snow Desktop:', e);
        alert("This link doesn't hold a saved game.");
    }
}

const saved = await saves.open();
let game, textures;
let scene = null, zoom = 1, sharpest = phone ? SHARPNESS_ON_PHONES : SHARPNESS;
let edge = 0;               // height of the plain snow at the bottom
let upright = false;        // a phone that has to be turned first
let offered = false;        // to hide the bars of the browser
let welcome = !Object.hasOwn(saved, SCENE);
let leaving = false;        // the page is about to be loaded again
let touched = false;        // somebody plays in this tab
let progressed = false;     // or something was earned without doing anything
let savedAt = null;

function collect() {
    if (scene)
        saved[SCENE] = scene.serialize();
    saved.progress = game.serialize();
}

function store() {
    if (leaving || !scene || !(touched || progressed))
        return;
    collect();
    progressed = false;
    savedAt = saves.write(saved) ? new Date() : null;
}

// Several tabs can be open. The one that's played in saves the game, and the
// others load it again when somebody comes back to them.
function catchUp() {
    if (!leaving && saves.stale()) {
        leaving = true;
        location.reload();
    }
    return leaving;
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
    upright = phone && h > w;
    root.classList.toggle('upright', upright);
    if (upright)
        return;
    zoom = h / Math.min(TALLEST, Math.max(phone ? LOWEST_ON_PHONES : LOWEST, h / 0.8));
    zoom = Math.min(zoom, w / NARROWEST);
    if (touchScreen)
        sceneText.scale = Math.max(1, READABLE / zoom);
    const width = Math.round(w / zoom), height = Math.round(h / zoom);
    const sharp = Math.min(sharpest, devicePixelRatio || 1);
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    const top = touchScreen ? height - Math.round(EDGE / zoom) : height;     // of that plain snow
    edge = height - top;
    camera.setUp(width, height, edge, zoom, canvas.width / width);
    // Wide screens cut off some of the landscape. Rather more of the sky, so that the lake shows above the snow.
    const lift = touchScreen ? Math.max(0, Math.min(EDGE + 14, (w * PICTURE - h) / 2)) : 0;
    root.style.setProperty('--lift', `${lift}px`);
    if (scene && scene.w === width && scene.h === top)
        return;
    if (scene) {
        collect();
        scene.destroy();
        scene = null;
    }
    stage.root = new Clutter.Actor({width, height});
    const area = {x: 0, y: 0, width, height: top, monitor: {x: 0, y: -lift / zoom, width, height}};
    scene = new Scene(stage.root, area, textures, stretch(saved[SCENE], width), game);
    if (welcome)
        $('howto').showModal();
    else
        offerRoom();
    welcome = false;
}

// Carries the bottom of the scene on to the edge of the screen.
function drawEdge() {
    const {width, height} = canvas, {scale, y: above} = stage.view;
    const y = Math.round((scene.h - above) * scale), tall = edge * scale;
    if (y >= height)
        return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(canvas, 0, y - 2, width, 1, 0, y - 1, width, tall + 1);
    ctx.fillStyle = 'rgba(12, 20, 32, 0.12)';
    for (let i = 1; i < 5; i++)
        ctx.fillRect(0, y + tall * i / 5, width, tall);
}

// ---- As much room as possible on phones ----

const isApp = () => navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const canFill = !!document.fullscreenEnabled;
const apple = /iPhone|iPod|iPad/.test(navigator.userAgent) || 'standalone' in navigator;
const canSwipe = phone && !canFill && apple;

async function fillScreen() {
    try {
        await root.requestFullscreen({navigationUI: 'hide'});
        if (phone)
            await screen.orientation.lock('landscape');
    } catch (e) {
        console.info('Snow Desktop: no full screen:', e);
    }
}

// How high the bars of the browser are
const bars = () => Math.min(screen.width, screen.height) - innerHeight;

function offerRoom() {
    $('wider').hidden = !phone || isApp() || !!document.fullscreenElement || !(canFill || canSwipe && bars() > 10);
    if (canSwipe && !isApp() && !upright && bars() > 10 && !offered)
        showSwipe();
}

function showSwipe() {
    offered = true;
    root.classList.add('tall');
    if (scrollY > 2000)
        scrollTo(0, 0);
    $('swipe').hidden = false;
}

$('wider').onclick = () => canFill ? fillScreen() : showSwipe();
$('stay').onclick = () => ($('swipe').hidden = true);
let swiped = 0;
addEventListener('scroll', () => {
    if ($('swipe').hidden || scrollY < 30)
        return;
    clearTimeout(swiped);
    swiped = setTimeout(() => ($('swipe').hidden = true), 350);
});

if (phone && canFill && !saves.inExtension) {
    // Browsers only allow it right after a tap. Once is enough, in case somebody doesn't want it.
    let asked = false;
    addEventListener('pointerup', e => {
        if (asked || isApp() || e.pointerType === 'mouse')
            return;
        asked = true;
        fillScreen();
    }, true);
    $('tap').hidden = false;
    $('turn').onclick = fillScreen;
    document.addEventListener('fullscreenchange', offerRoom);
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
    const lights = document.createElement('div'), picture = new Image();
    lights.className = 'lights';
    picture.src = `art/aurora-${colour}.webp`;
    lights.style.backgroundImage = `url(${picture.src})`;
    $('sky').append(lights);
    picture.decode().then(() => {
        if (shining === colour)
            requestAnimationFrame(() => lights.classList.add('on'));
    }, e => console.warn('Snow Desktop: no other northern lights:', e));
}

// ---- The book ----

try {
    game = new Game(saved.progress);
    textures = createTextures();
    build();
} catch (e) {
    if (await saves.recover())
        location.reload();
    else
        $('broken').hidden = false;
    throw e;
}

const buy = (price, deliverTo) => game.spend(price) && deliverTo(scene);
const book = new Book(game, {
    settings: openSettings,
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
$('bar').append(book.element());
document.body.insertBefore(book.menu.element(), $('close'));
book.menu.connect('open-state-changed', (_menu, open) => {
    $('close').hidden = !(open && phone);
    // As large as fits, for fingers
    root.style.setProperty('--book', Math.max(0.8, Math.min(1.25, (book.menu.element().clientWidth || innerWidth) / 600)));
});
$('close').onclick = () => book.menu.close();

let shown = '';
game.onChange = () => {
    book.refresh();
    const now = JSON.stringify([game.built.size, game.pages.size, game.chosen, game.counts.fed]);
    if (shown !== now) {
        shown = now;
        scene?.refresh();
    }
    progressed = true;
};

// ---- The mouse, and fingers in touch.js ----

listen(canvas, () => ({scene, zoom: zoom * camera.camera.k}));
const mouse = handler => e => e.pointerType === 'mouse' && handler(e);
const point = e => camera.toScene(e.clientX, e.clientY);
// Counted from 1 here; Ctrl and a click is a right click on a Mac.
const button = e => e.button === 0 && e.ctrlKey ? 3 : e.button + 1;

canvas.addEventListener('pointerdown', () => book.menu.close());
canvas.addEventListener('pointerdown', mouse(e => {
    canvas.setPointerCapture(e.pointerId);
    deliver('button-press-event', {...point(e), button: button(e)});
}));
canvas.addEventListener('pointermove', mouse(e => deliver('motion-event', point(e))));
canvas.addEventListener('pointerup', mouse(e => deliver('button-release-event', {...point(e), button: button(e)})));
canvas.addEventListener('pointercancel', mouse(() => {
    const [x, y] = stage.pointer;
    deliver('button-release-event', {x, y, button: 1});
}));
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const notch = e.deltaMode ? 3 : 100;
    deliver('scroll-event', {...point(e), scroll: Math.max(-3, Math.min(3, e.deltaY / notch))});
}, {passive: false});
addEventListener('keydown', e => e.key === 'Escape' && book.menu.close());

// ---- Help and settings ----

$('help').onclick = () => $('howto').showModal();
$('howto').onclose = offerRoom;
$('fullscreen').hidden = !canFill;
$('fullscreen').onclick = () => {
    $('settings').close();
    if (document.fullscreenElement)
        document.exitFullscreen();
    else
        fillScreen();
};

const tell = text => ($('message').textContent = text);

function openSettings() {
    store();
    tell(savedAt ? `Last saved at ${savedAt.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}.`
        : touched ? "This browser doesn't let the game save. Use a file or a link instead." : '');
    explainApp();
    $('settings').showModal();
    // The extension's own storage isn't cleared anyway.
    if (!saves.inExtension)
        navigator.storage?.persisted?.().then(safe => ($('protect').hidden = safe), () => {});
}

let calm = false;
try {
    calm = localStorage.getItem(CALM) === '1';
} catch {}              // storage can be switched off
$('calm').checked = calm;
$('calm').onchange = () => {
    calm = $('calm').checked;
    frames = spent = 0;
    try {
        localStorage.setItem(CALM, calm ? '1' : '0');
    } catch {}
};

// ---- On the home screen ----

let offer = null;           // Chrome's own question, for later
if (touchScreen && !saves.inExtension) {
    addEventListener('beforeinstallprompt', e => {
        e.preventDefault();
        offer = e;
        explainApp();
    });
}

function explainApp() {
    $('app').hidden = !touchScreen || saves.inExtension || isApp();
    $('install').hidden = !offer;
    $('how').textContent = offer ? 'It opens without the bars of the browser and works without the internet.'
        : apple ? 'Tap Share and then "Add to Home Screen". It works without the internet, and Safari ' +
            "won't clear it after a while. The app starts with a new game, so copy yours as a link first and open it there."
            : 'Choose "Add to Home screen" or "Install" in the menu of your browser. It also works without the internet.';
}
$('install').onclick = () => {
    offer?.prompt();
    offer = null;
    $('settings').close();
};

if (!saves.inExtension && isSecureContext && navigator.serviceWorker) {
    navigator.serviceWorker.register('sw.js').then(async () => {
        const cache = await caches.open('snow-desktop');
        const pictures = STYLES.aurora.filter(a => !['green', 'drift'].includes(a.id)).map(a => `art/aurora-${a.id}.webp`);
        const used = performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin));
        for (const file of new Set([location.pathname, 'manifest.webmanifest', ...pictures, ...used])) {
            if (!await cache.match(file, {ignoreSearch: true}))
                await cache.add(file);
        }
    }).catch(e => console.info('Snow Desktop: only works with the internet:', e));
    if (isApp())
        navigator.storage?.persist?.().catch(() => {});
}

$('protect').onclick = async () => {
    const safe = await navigator.storage.persist().catch(() => false);
    $('protect').hidden = safe;
    tell(safe ? 'Done. The browser will only delete the game if you clear its data yourself.'
        : "The browser didn't agree. Keep a file or a link of your game now and then.");
};

$('save').onclick = () => {
    collect();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(saved)], {type: 'application/json'}));
    link.download = 'snow-desktop.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('copy').onclick = async () => {
    collect();
    const link = await saves.toLink(saved);
    try {
        await navigator.clipboard.writeText(link);
        tell('Copied. Whoever opens the link gets a copy of your game as it is now.');
    } catch {
        prompt('Copy this link:', link);
    }
};

// get() returns the text of another game.
async function change(get, complaint) {
    let text;
    try {
        text = await get();
    } catch (e) {
        console.warn('Snow Desktop:', e);
        tell(complaint);
        return;
    }
    if (confirm('Replace your current game with this one?'))
        await start(text);
}

async function start(text) {
    leaving = true;
    await saves.replace(text);
    location.reload();
}

$('load').onclick = () => $('file').click();
$('file').onchange = () => {
    const [file] = $('file').files;
    $('file').value = '';
    if (file)
        change(async () => saves.check(await file.text()), "That file doesn't hold a saved game.");
};
$('paste').onclick = () => {
    const link = prompt('Paste the link here:');
    if (link)
        change(() => saves.fromLink(link), "That link doesn't hold a saved game.");
};
$('restart').onclick = () => {
    if (confirm('Start over? Your snowmen, stars and collection will be gone.'))
        start(null);
};

// ---- Saving at the right moments ----

addEventListener('pointerdown', () => {
    if (!catchUp() && !touched) {
        touched = true;
        store();        // so that other tabs know
    }
}, true);
addEventListener('blur', store);
addEventListener('pagehide', store);
addEventListener('focus', catchUp);
document.addEventListener('visibilitychange', () => document.hidden ? store() : catchUp());
setInterval(() => touched && store(), SAVE_PAUSE * 1000);
// The tab before this one may only just have saved.
const opened = performance.now();
addEventListener('storage', () => !touched && performance.now() - opened < 5000 && catchUp());
addEventListener('hashchange', () => saves.isLink(location.hash) && location.reload());

// ---- Every frame ----

// Rather a little less sharp than stuttering: looks at three seconds at a time.
let frames = 0, spent = 0;
let sharper = null;         // how it was before: [sharpest, ms per frame, steps since]
function pace(ms) {
    if (ms > 250) {             // was hidden or just loading
        frames = spent = 0;
        return;
    }
    frames++;
    spent += ms;
    if (spent < 3000)
        return;
    const average = spent / frames, now = canvas.width / innerWidth;
    frames = spent = 0;
    if (calm || average <= 22 || sharper?.[2] === Infinity)
        return;
    if (sharper?.[2] >= 2 && average > sharper[1] * 0.9) {
        // That isn't why, for example because the phone itself saves power.
        sharpest = sharper[0];
        sharper[2] = Infinity;
        build();
    } else if (now > BLURRIEST) {
        sharper ??= [sharpest, average, 0];
        sharper[2]++;
        sharpest = Math.max(BLURRIEST, now * 0.75);
        build();
    }
}

let last = performance.now();
function frame(now) {
    requestAnimationFrame(frame);
    if (!scene || upright || now - last < (calm ? CALM_FRAME : SHORTEST_FRAME))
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
        camera.step(dt);
        shine(aurora(now / 1000));
        render(ctx);
        if (edge)
            drawEdge();
    } catch (e) {
        console.error('Snow Desktop:', e);      // and carry on
    }
}

let resizing = 0;
addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(build, 200);
});

requestAnimationFrame(frame);

// For tests
globalThis.snow = {game, book, get scene() {
    return scene;
}};
