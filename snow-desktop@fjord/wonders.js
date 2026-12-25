// SPDX-License-Identifier: GPL-2.0-or-later
// The big things on the fjord wallpaper that take a long time to save for,
// and the stars of past winters on the summit cross.
import Clutter from 'gi://Clutter';
import Cairo from 'cairo';
import St from 'gi://St';

import {WATER, along, box, drawPath, lamp, lightChain, oval, shape, shine, stroke} from './village.js';
import {wrapUp} from './wardrobe.js';

// ---- Things you may want to tweak ----
const RIDE = {trip: 35, wait: 15};              // seconds up the mountain, and at the stations
const STAR_PAUSE = [150, 360];                  // seconds between two shooting stars
const STAR_TIME = 5.5;                          // seconds to catch one
const GIFT_PAUSE = [480, 900];                  // seconds between two presents from the elves
const MAIL_PAUSE = [180, 330];                  // seconds until the mail ship comes back
// --------------------------------------

const TAU = 2 * Math.PI;
const WIDTH = 2880;
// Where they are, in pixels of the wallpaper
const VALLEY = [2424, 1124], TOP = [2306, 712];
const RUN = [[2290, 716], [2216, 768], [2246, 842], [2184, 906], [2232, 974], [2186, 1040], [2212, 1104]];
const WORKSHOP = [650, 1224], BELL = [112, -74];
const OBSERVATORY = [484, 700];
const STATUE = [1190, WATER - 3];
const NEST = [1500, 1404];
const MAIL_LANE = 1338, MAIL_STOP = 1300;
const CROSS = [610, 575];

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = list => list[Math.floor(Math.random() * list.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---- The drawings. (0, 0) is where they stand or float. ----

function drawStation(cr) {
    shape(cr, '#7e97a4', [-46, 3], [-34, -7], [34, -7], [46, 3]);
    box(cr, '#4a3a30', -28, -36, 56, 31);
    box(cr, '#3a2d25', 8, -36, 20, 31);
    shape(cr, '#8fa9b5', [-35, -34], [-24, -50], [26, -50], [35, -34]);
    lamp(cr, -21, -28, 10, 11);
    lamp(cr, -6, -28, 10, 11);
    box(cr, '#15191f', 12, -26, 12, 21);
    shine(cr, 0, -20, 44, 0.45);
    oval(cr, '#20262e', 0, -52, 11, 4);
    oval(cr, '#d9a93a', 0, -52, 3, 2);
}

// The ropes from the valley to the top, with two pylons
const ropeAt = (t, side) => [
    VALLEY[0] + (TOP[0] - VALLEY[0]) * t + side * (11 - 2 * t),
    VALLEY[1] - 52 + (TOP[1] - VALLEY[1]) * t + 14 * Math.sin(Math.PI * t),
];

function drawRopes(cr) {
    for (const t of [0.33, 0.68]) {
        const [x, y] = ropeAt(t, 0);
        stroke(cr, '#20262e', 3, [x - 5, y + 46], [x, y]);
        stroke(cr, '#20262e', 3, [x + 5, y + 46], [x, y]);
        stroke(cr, '#20262e', 3, [x - 14, y], [x + 14, y]);
        oval(cr, '#ff6a5a', x, y - 4, 2, 2);
    }
    for (const side of [-1, 1])
        stroke(cr, '#8fa3b3', 1.3, ...Array.from({length: 25}, (_, i) => ropeAt(i / 24, side)), ...Array.from({length: 25}, (_, i) => ropeAt(1 - i / 24, side)));
}

function drawCabin(cr, colour) {
    stroke(cr, '#20262e', 2, [0, 0], [0, 12]);
    shine(cr, 0, 23, 25, 0.6);
    box(cr, colour, -11, 11, 22, 24);
    box(cr, '#d9e4ea', -12, 9, 24, 3.5);
    lamp(cr, -8.5, 16, 7.5, 9);
    lamp(cr, 1, 16, 7.5, 9);
}

// Goes to the right
function drawSkier(cr, colour) {
    cr.setLineCap(1);
    stroke(cr, '#e8c15a', 1.8, [-13, 1], [11, 1], [14, -1.5]);
    stroke(cr, '#1d2530', 3.2, [-3, -10], [4, -6], [0, 0]);
    stroke(cr, colour, 6.4, [-2, -11], [4, -18]);
    stroke(cr, colour, 2.6, [4, -18], [9, -12]);
    stroke(cr, '#1d2530', 1.2, [9, -13], [-6, -5]);
    oval(cr, '#dcae8c', 7, -23, 3.1, 3.3);
    shape(cr, colour, [3.6, -24], [5, -30], [10.4, -24.4]);
}

function drawObservatory(cr) {
    // A ledge that fades into the slope
    const g = new Cairo.LinearGradient(0, -6, 0, 46);
    g.addColorStopRGBA(0, 0.3, 0.42, 0.45, 1);
    g.addColorStopRGBA(0.35, 0.36, 0.49, 0.51, 1);
    g.addColorStopRGBA(1, 0.45, 0.6, 0.6, 0);
    cr.setSource(g);
    [[-46, 46], [-44, 12], [-38, -5], [58, -5], [66, 14], [70, 46]].forEach((p, i) => i ? cr.lineTo(...p) : cr.moveTo(...p));
    cr.closePath();
    cr.fill();
    shape(cr, '#a9c3c8', [-43, 5], [-38, -6], [58, -6], [64, 7], [40, 0], [14, 5], [-14, 0]);
    box(cr, '#c3ced4', -30, -36, 60, 32);
    box(cr, '#8895a0', 8, -36, 22, 32);
    box(cr, '#6c7a86', -34, -39, 68, 5);
    for (const x of [-22, -7, 12])
        lamp(cr, x, -27, 7, 10);
    // The dome, its slit and the telescope
    cr.save();
    cr.rectangle(-40, -80, 80, 41);
    cr.clip();
    oval(cr, '#dbe5ea', 0, -39, 31, 33);
    oval(cr, '#9caab5', 14, -39, 20, 32, 0.6);
    cr.restore();
    shape(cr, '#1c2833', [-20, -57], [-11, -73], [-2, -73], [-9, -42], [-18, -42]);
    shine(cr, -11, -56, 24, 0.7);
    stroke(cr, '#d9a93a', 7, [-8, -48], [-26, -80]);
    stroke(cr, '#8a6420', 8.5, [-22, -73], [-26, -80]);
    box(cr, '#4a3a30', 36, -20, 18, 15);
    shape(cr, '#8fabb6', [33, -19], [45, -30], [57, -19]);
    lamp(cr, 41, -15, 6, 7);
}

function drawWorkshop(cr) {
    shape(cr, '#8199a5', [-112, 5], [-90, -8], [98, -8], [128, 5]);
    // The hall, with a lower wing
    box(cr, '#5c3a26', 28, -44, 62, 40);
    shape(cr, '#93adb8', [20, -42], [34, -66], [86, -66], [98, -42]);
    box(cr, '#7b2f2f', -84, -62, 116, 58);
    for (let y = -55; y < -6; y += 8)
        box(cr, '#662626', -84, y, 116, 1.6);
    shape(cr, '#a5bcc6', [-96, -60], [-64, -104], [14, -104], [44, -60]);
    shape(cr, '#7f98a5', [-96, -60], [-92, -66], [40, -66], [44, -60]);
    box(cr, '#4a3130', -52, -124, 15, 26);
    box(cr, '#a5bcc6', -54, -127, 19, 5);
    // A gable with a star, large windows and the door
    shape(cr, '#7b2f2f', [-50, -62], [-26, -98], [-2, -62]);
    shape(cr, '#c5d5dc', [-56, -60], [-26, -106], [4, -60], [-3, -60], [-26, -95], [-49, -60]);
    star(cr, -26, -74, 9);
    for (const x of [-76, 2]) {
        lamp(cr, x, -50, 22, 26);
        stroke(cr, '#5c3a26', 2, [x + 11, -50], [x + 11, -24]);
        stroke(cr, '#5c3a26', 2, [x, -37], [x + 22, -37]);
        shine(cr, x + 11, -36, 40, 0.5);
    }
    box(cr, '#2f6a4a', -39, -44, 26, 40);
    oval(cr, '#d9a93a', -18, -24, 1.8, 1.8);
    oval(cr, '#3f8a5c', -26, -33, 6, 6);
    oval(cr, '#2f6a4a', -26, -33, 3, 3);
    for (const x of [40, 64])
        lamp(cr, x, -32, 13, 14);
    // Candy canes beside the door
    for (const [x, s] of [[-46, -1], [-6, 1]]) {
        stroke(cr, '#f0e8e0', 4, [x, -4], [x, -34], [x + s * 4, -39], [x + s * 8, -35]);
        for (let y = -8; y > -34; y -= 8)
            stroke(cr, '#c8323c', 3, [x - 2, y], [x + 2, y - 3]);
    }
    lightChain(cr, -94, -59, 42, -59, 7, 16);
    lightChain(cr, 32, -41, 96, -41, 5, 7);
    // The post for the bell
    stroke(cr, '#4a3130', 4, [BELL[0] + 13, 0], [BELL[0] + 13, BELL[1] - 6], [BELL[0] - 9, BELL[1] - 6]);
}

function drawBell(cr) {
    shine(cr, 0, 12, 30, 0.5);
    oval(cr, '#a87d24', 0, 23, 3.6, 3.6);
    shape(cr, '#e0b445', [-12, 21], [-8, 14], [-7, 5], [0, 0], [7, 5], [8, 14], [12, 21]);
    shape(cr, '#f6dc8c', [-7, 18], [-4.5, 6], [-1, 3], [-2, 18]);
}

function drawElf(cr, i) {
    const coat = ['#2f7a4c', '#a92c36'][i];
    stroke(cr, '#1d2530', 3, [-3, -6], [-3, 0]);
    stroke(cr, '#1d2530', 3, [3, -6], [3, 0]);
    shape(cr, coat, [-7, -5], [-4, -17], [4, -17], [7, -5]);
    oval(cr, '#dcae8c', 0, -20, 4.4, 4.4);
    shape(cr, ['#a92c36', '#2f7a4c'][i], [-5, -22], [-3, -34], [5, -22]);
    oval(cr, '#f0e8e0', -3, -34, 1.9, 1.9);
    // One of them always carries a present
    if (i) {
        box(cr, '#24506e', 3, -15, 11, 9);
        box(cr, '#e0b445', 7.5, -15, 2, 9);
    }
}

function star(cr, x, y, r, hex = '#ffd66e') {
    shine(cr, x, y, r * 2.4, 0.6);
    shape(cr, hex, ...Array.from({length: 10}, (_, i) => {
        const a = -Math.PI / 2 + i * TAU / 10, s = i % 2 ? r * 0.43 : r;
        return [x + s * Math.cos(a), y + s * Math.sin(a)];
    }));
}

// Bow to the right
function drawMailship(cr) {
    shine(cr, 0, -40, 210, 0.16);
    // Three white decks
    [[-150, -52, 290, 20], [-132, -72, 236, 21], [-96, -91, 168, 20]].forEach(([x, y, w, h], i) => {
        box(cr, '#dfe7eb', x, y, w, h);
        box(cr, '#a9b8c1', x, y + h - 3, w, 3);
        for (let k = x + 8; k < x + w - 12; k += 14)
            lamp(cr, k, y + 5, 8, i === 1 ? 9 : 7);
    });
    shape(cr, '#dfe7eb', [62, -91], [78, -91], [92, -72], [62, -72]);      // the bridge
    lamp(cr, 66, -88, 13, 8);
    box(cr, '#8e252e', -46, -122, 38, 32);                                 // the funnel
    box(cr, '#15191f', -48, -126, 42, 9);
    box(cr, '#f0e8e0', -46, -110, 38, 5);
    star(cr, -27, -99, 6);
    for (const [x, y] of [[-112, -128], [104, -122]]) {                    // masts
        stroke(cr, '#c9a24a', 3, [x, -52], [x, y]);
        shine(cr, x, y, 20, 0.8);
        oval(cr, '#fff1bd', x, y, 2.4, 2.4);
    }
    lightChain(cr, -204, -36, -112, -126, 12, 10);
    lightChain(cr, -112, -126, 104, -120, 14, 20);
    lightChain(cr, 104, -120, 212, -44, 12, 11);
    // The hull
    shape(cr, '#1a222c', [-206, -36], [-150, -33], [140, -33], [214, -46], [186, 4], [168, 12], [-176, 12], [-194, 2]);
    shape(cr, '#8e252e', [-195, 2], [186, 3], [168, 12], [-176, 12]);
    stroke(cr, '#f0e8e0', 2.4, [-205, -30], [-150, -27], [140, -27], [209, -39]);
    for (let x = -168; x < 160; x += 22) {
        oval(cr, '#ffd77c', x, -14, 3.6, 3.6);
        oval(cr, '#fff1bd', x - 0.8, -15, 1.6, 1.6);
    }
}

function drawNest(cr) {
    shape(cr, '#1c2833', [-66, 10], [-52, -8], [-26, -17], [24, -18], [50, -9], [68, 10]);
    shape(cr, '#7e97a4', [-50, -8], [-26, -18], [24, -19], [46, -11], [14, -12], [-14, -10]);
    for (const [x, y, dx] of [[-34, -16, 22], [-18, -13, 30], [4, -13, 28], [-26, -20, 20], [12, -20, 20], [-8, -10, 26]])
        stroke(cr, '#6b5236', 3.4, [x, y], [x + dx, y - 5]);
}

function drawEgg(cr) {
    shine(cr, 0, -26, 58, 0.5);
    oval(cr, '#2f8f8a', 0, -25, 20, 27);
    oval(cr, '#63c2b4', -5, -31, 12, 17, 0.7);
    for (const [x, y, r] of [[-9, -40, 3.4], [6, -34, 4.4], [-7, -22, 4], [9, -16, 3.6], [0, -9, 2.8], [13, -27, 2.4]])
        oval(cr, '#e8c15a', x, y, r, r);
}

const HIDE = '#2f8f8a', BELLY = '#a8dcc4', FIN = '#e8a54a';

// Head and neck, looking to the right
function drawSerpent(cr) {
    cr.setLineCap(1);
    cr.setLineJoin(1);
    for (const [y, x] of [[-20, -20], [-42, -25], [-64, -22], [-85, -13]])     // fins down the neck
        shape(cr, FIN, [x + 5, y + 9], [x - 12, y - 4], [x + 6, y - 9]);
    const neck = (hex, width, dx) => {
        cr.newSubPath();
        cr.moveTo(-4 + dx, 6);
        cr.curveTo(-30 + dx, -40, -14 + dx, -84, 14, -98);
        cr.setLineWidth(width);
        cr.setSourceRGBA(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), 1);
        cr.stroke();
    };
    neck(HIDE, 25, 0);
    neck(BELLY, 8, 7);
    oval(cr, HIDE, 20, -103, 20, 15);
    oval(cr, HIDE, 38, -98, 17, 10.5);
    oval(cr, BELLY, 36, -92, 15, 4.6);
    oval(cr, '#1c5a58', 49, -101, 1.6, 1.2);
    stroke(cr, '#1c5a58', 1.6, [28, -93], [40, -91.5], [50, -95]);
    shape(cr, FIN, [8, -114], [-4, -133], [16, -117]);
    shape(cr, FIN, [18, -116], [14, -135], [27, -116]);
    oval(cr, '#ffffff', 27, -108, 5.4, 6);
    oval(cr, '#15151a', 28.8, -107.5, 2.7, 3.5);
    oval(cr, '#ffffff', 29.6, -109, 1, 1);
    oval(cr, '#ff9c8a', 21, -98, 4, 2.6, 0.5);
    // Somebody has knitted a scarf for it
    stroke(cr, '#b3303a', 10, [-24, -62], [6, -58]);
    stroke(cr, '#b3303a', 8, [-2, -58], [4, -36]);
    stroke(cr, '#f0e8e0', 3, [-1, -47], [6, -48.5]);
    shine(cr, 20, -100, 60, 0.16);
}

function drawHump(cr, i) {
    const r = [30, 25, 19][i];
    cr.save();
    cr.rectangle(-60, -60, 120, 60);
    cr.clip();
    for (const x of [-0.5, 0, 0.5])
        shape(cr, FIN, [x * r - 6, -r * 0.8], [x * r - 5, -r * (1.45 - Math.abs(x) * 0.7)], [x * r + 7, -r * 0.8]);
    oval(cr, HIDE, 0, 0, r, r);
    oval(cr, '#63c2b4', -r * 0.2, -r * 0.55, r * 0.5, r * 0.26, 0.5);
    cr.restore();
    oval(cr, '#9fc4cc', 0, 1, r * 1.2, 2.4, 0.4);
}

function drawTail(cr) {
    cr.setLineCap(1);
    stroke(cr, HIDE, 9, [-2, 2], [-9, -14], [-7, -27]);
    shape(cr, FIN, [-7, -24], [-24, -42], [-5, -36], [10, -45], [-3, -25]);
    oval(cr, '#9fc4cc', -2, 1, 13, 2.2, 0.4);
}

function drawStatue(cr) {
    // Stone steps with lamps on them
    box(cr, '#4d5b68', -52, -12, 104, 14);
    box(cr, '#8ea4b0', -52, -14, 104, 3);
    box(cr, '#5f6e7b', -38, -36, 76, 23);
    box(cr, '#a5bcc6', -40, -39, 80, 4);
    box(cr, '#e0b445', -20, -30, 40, 10);
    box(cr, '#8a6420', -15, -26, 30, 2);
    shine(cr, 0, -84, 96, 0.5);
    const g = new Cairo.LinearGradient(-34, 0, 36, 0);
    g.addColorStopRGBA(0, 1, 0.9, 0.55, 1);
    g.addColorStopRGBA(0.45, 0.89, 0.68, 0.24, 1);
    g.addColorStopRGBA(1, 0.54, 0.37, 0.1, 1);
    const gold = (x, y, rx, ry) => {
        cr.save();
        cr.translate(x, y);
        cr.scale(rx, ry);
        cr.newSubPath();
        cr.arc(0, 0, 1, 0, TAU);
        cr.restore();
        cr.setSource(g);
        cr.fill();
    };
    stroke(cr, '#b98a2e', 9, [24, -45], [38, -50], [40, -66], [34, -74]);
    gold(0, -64, 27, 27);
    gold(0, -84, 20, 27);
    for (const s of [-1, 1]) {
        shape(cr, s < 0 ? '#f3cf6a' : '#b98a2e', [s * 20, -120], [s * 18, -142], [s * 4, -128]);
        gold(s * 11, -43, 10, 6);
    }
    gold(0, -114, 22, 19);
    // A content face
    cr.setLineCap(1);
    for (const s of [-1, 1]) {
        stroke(cr, '#6b4a14', 2, [s * 13, -115], [s * 9, -118], [s * 5, -115]);
        stroke(cr, '#6b4a14', 1.2, [s * 11, -107], [s * 25, -109]);
        stroke(cr, '#6b4a14', 1.2, [s * 11, -104], [s * 24, -102]);
        stroke(cr, '#6b4a14', 1.6, [0, -106], [s * 4, -103], [s * 7, -105]);
    }
    shape(cr, '#6b4a14', [-3, -110], [3, -110], [0, -106]);
    stroke(cr, '#c8323c', 5, [-15, -97], [0, -93], [15, -97]);
    oval(cr, '#fff1bd', 0, -90, 4.4, 4.4);
    oval(cr, '#fff6d8', -9, -124, 5, 3, 0.8);
    for (const x of [-46, 46]) {
        lamp(cr, x - 4, -24, 8, 10);
        shine(cr, x, -20, 30, 0.6);
    }
}

// left, top, width, height and the drawing
const FRAMES = {
    station: [-60, -66, 120, 72, drawStation],
    observatory: [-72, -90, 146, 138, drawObservatory],
    workshop: [-116, -132, 248, 140, drawWorkshop],
    mailship: [-212, -150, 432, 164, drawMailship],
    nest: [-70, -34, 142, 46, drawNest],
    egg: [-60, -86, 120, 90, drawEgg],
    serpent: [-52, -164, 134, 172, drawSerpent],
    statue: [-98, -182, 196, 186, drawStatue],
};

// Pictures for the shop
const SHOWN = {
    cable: [-62, -84, 134, 126, cr => {
        shape(cr, '#31475a', [-62, 42], [6, -58], [72, 42]);
        shape(cr, '#8fb0b8', [6, -58], [-30, -5], [-14, 4], [-4, -12], [8, 12], [16, -36]);
        stroke(cr, '#8fa3b3', 1.6, [58, 14], [8, -72]);
        cr.save();
        cr.translate(34, -27);
        cr.scale(1.25, 1.25);
        drawCabin(cr, '#a92c36');
        cr.restore();
        cr.save();
        cr.translate(-22, 14);
        cr.scale(-1, 1);
        drawSkier(cr, '#d9a93a');
        cr.restore();
    }],
    workshop: [-116, -132, 248, 140, cr => {
        drawWorkshop(cr);
        cr.translate(...BELL);
        drawBell(cr);
    }],
    observatory: FRAMES.observatory, mailship: FRAMES.mailship, statue: FRAMES.statue,
    egg: [-70, -92, 142, 104, cr => {
        drawNest(cr);
        cr.translate(0, -14);
        drawEgg(cr);
    }],
    serpent: FRAMES.serpent,
};

// For the shop: fits the drawing into w x h.
export function drawWonder(cr, id, w, h) {
    const [left, top, wide, high, draw] = SHOWN[id];
    const k = Math.min(w / wide, h / high);
    cr.translate((w - wide * k) / 2, (h - high * k) / 2);
    cr.scale(k, k);
    cr.translate(-left, -top);
    draw(cr);
}

export class Wonders {
    // village has the layers and the scale, game what has been bought. smoke,
    // sparkle and tell are the same as for the village; say(text, x, y, seconds)
    // opens a bubble, splash(x, y, count) sprays snow, give(kind, x, y) throws
    // a present and scene is where all of this is.
    constructor(village, textures, game, scene, {smoke, sparkle, tell, say, splash, give}) {
        Object.assign(this, {_village: village, _tex: textures, _game: game, _scene: scene,
            _smoke: smoke, _sparkle: sparkle, _tell: tell, _say: say, _splash: splash, _give: give});
        this._k = village.scale;
        this._time = rand(0, 100);
        this._parts = {};
        this._shown = {};
        this._star = null;
    }

    // For fingers: the middle of something to click on within reach
    at(x, y, reach) {
        const {_star: s, _parts: {workshop}} = this;
        const close = (spot, size) => Math.max(Math.abs(x - spot.x), Math.abs(y - spot.y)) < size;
        if (!this._village.visible)
            return null;
        if (s && close(s, s.reach / 2 + reach))
            return {x: s.x, y: s.y};
        return workshop && close(workshop.spot, reach) ? workshop.spot : null;
    }

    // Shows what has been bought.
    show(celebrate) {
        const {built, hatched, winters} = this._game;
        const now = {winters};
        for (const id of ['cable', 'workshop', 'observatory', 'mailship', 'statue'])
            now[id] = built.has(id) ? 1 : 0;
        now.serpent = built.has('serpent') ? 1 + hatched : 0;
        for (const [id, state] of Object.entries(now)) {
            if (state === (this._shown[id] ?? 0))
                continue;
            this._shown[id] = state;
            const layer = this._village.layer(id);
            layer.destroy_all_children();
            delete this._parts[id];
            if (id === 'observatory')
                this._drop();
            if (!state)
                continue;
            const place = {
                cable: VALLEY, workshop: WORKSHOP, observatory: OBSERVATORY, mailship: [MAIL_STOP, MAIL_LANE],
                statue: STATUE, serpent: NEST, winters: CROSS,
            }[id];
            this._parts[id] = this[`_build_${id}`](layer, state) ?? {};
            if (celebrate && this._village.visible) {
                const [x, y] = this._village.place(...place);
                this._sparkle(x, y - 40 * this._k);
                layer.opacity = 0;
                layer.ease({opacity: 255, duration: 1500});
            }
        }
    }

    _picture(layer, frame, [x, y], mirror = 0) {
        return this._village.picture(layer, frame, x, y, mirror);
    }

    _move(holder, x, y) {
        this._village.move(holder, this._village.place(x, y));
    }

    // Something invisible to click on
    _button(parent, x, y, w, h, onClick) {
        const actor = new Clutter.Actor({reactive: true, x, y, width: w, height: h});
        actor.connect('button-press-event', () => {
            onClick();
            return Clutter.EVENT_STOP;
        });
        parent.add_child(actor);
        return actor;
    }

    // ---- The stars of past winters, around the summit cross ----

    _build_winters(layer, count) {
        const n = Math.min(count, 9);
        this._picture(layer, [-90, -130, 180, 130, cr => {
            for (let i = 0; i < n; i++) {
                const a = (i - (n - 1) / 2) * 0.42;
                star(cr, 66 * Math.sin(a), -32 - 62 * Math.cos(a), i === (n - 1) / 2 ? 9 : 7.5);
            }
        }], CROSS);
    }

    // ---- The cable car and its skiers ----

    _build_cable(layer) {
        const left = 2150, top = 640, size = [340, 500];
        this._picture(layer, [0, 0, ...size, cr => {
            cr.translate(-left, -top);
            drawPath(cr, RUN, 0.45);
            drawRopes(cr);
        }], [left, top]);
        const skiers = new Clutter.Actor();     // behind the cabins and stations
        layer.add_child(skiers);
        const cabins = ['#a92c36', '#24506e'].map(colour =>
            this._picture(layer, [-26, -3, 52, 52, cr => drawCabin(cr, colour)], VALLEY));
        this._picture(layer, FRAMES.station, VALLEY);
        this._picture(layer, FRAMES.station, TOP);
        return {skiers, cabins, going: 0.4, up: 0, wait: 0, queue: 0, due: 0, racing: []};
    }

    _ride(c, dt) {
        if (c.wait > 0) {
            c.wait -= dt;
        } else if ((c.going += dt / RIDE.trip) >= 1) {
            c.going = 0;
            c.up = 1 - c.up;
            c.wait = RIDE.wait;
            c.queue = 1 + Math.floor(rand(1, 3));
            c.due = 2;
            this._tell('ride', ...this._village.place(TOP[0], TOP[1] - 80));
        }
        const t = c.going ** 2 * (3 - 2 * c.going);
        c.cabins.forEach((cabin, i) => {
            this._move(cabin, ...ropeAt(i === c.up ? t : 1 - t, i ? 1 : -1));
            cabin.rotation_angle_z = 2.5 * Math.sin(this._time * 1.7 + i * 2) * Math.min(1, t * 9, (1 - t) * 9);
        });
        if (c.queue && (c.due -= dt) <= 0) {
            c.queue--;
            c.due = rand(1.2, 2.6);
            const colour = pick(['#b3303a', '#3f7fb0', '#d9a93a', '#4d9a68', '#8d5fb5']);
            const actor = this._picture(c.skiers, [-16, -33, 34, 37, cr => drawSkier(cr, colour)], RUN[0]);
            c.racing.push({actor, t: 0, speed: rand(0.075, 0.1), sway: rand(-7, 7), down: 0, x: 0, y: 0});
        }
        for (const s of [...c.racing]) {
            if (s.down > 0) {
                s.down -= dt;               // sits in the snow for a while
            } else {
                s.t += s.speed * (0.45 + Math.min(1, s.t * 3)) * dt;
                if (s.t >= 1) {
                    c.racing.splice(c.racing.indexOf(s), 1);
                    s.actor.destroy();
                    continue;
                }
                const [x, y] = along(RUN, s.t), [ahead] = along(RUN, s.t + 0.02);
                s.actor.scale_y = 0.72 + 0.3 * s.t;
                s.actor.scale_x = Math.sign(ahead - x || 1) * s.actor.scale_y;
                s.actor.rotation_angle_z = 16 * s.actor.scale_x;
                [s.x, s.y] = this._village.place(x + s.sway, y);
                this._village.move(s.actor, [s.x, s.y]);
                s.actor.opacity = 255 * Math.min(1, s.t * 20, (1 - s.t) * 12);
                if (Math.random() < dt * 7)
                    this._smoke(s.x, s.y, 0.3);
            }
        }
    }

    // A thrown snowball: returns true if it hit a skier.
    hit(x, y, r) {
        if (!this._village.visible)
            return false;
        const s = this._parts.cable?.racing.find(q => q.down <= 0 && q.t < 0.97 &&
            Math.hypot(x - q.x, y - q.y + 13 * this._k) < r + 15 * this._k + 4);
        if (!s)
            return false;
        s.down = 2.6;
        s.actor.rotation_angle_z = -100 * Math.sign(s.actor.scale_x);
        this._splash(s.x, s.y, 16);
        this._say(pick(['Oof!', 'Hei!!', 'Avalanche!', 'Who put that there?', 'My skis!']), s.x, s.y - 34 * this._k, 2.2);
        this._tell('skier', s.x, s.y - 45);
        return true;
    }

    // ---- The workshop ----

    _build_workshop(layer) {
        const [x, y] = WORKSHOP, k = this._k;
        this._picture(layer, FRAMES.workshop, WORKSHOP);
        const elves = [0, 1].map(i => ({
            actor: this._picture(layer, [-16, -38, 34, 40, cr => drawElf(cr, i)], [x, y + 3]),
            x: i ? 40 : -60, to: i ? -70 : 60, rest: 0,
        }));
        const bell = this._picture(layer, [-32, -20, 64, 64, drawBell], [x + BELL[0], y + BELL[1]]);
        const [bx, by] = this._village.place(x + BELL[0], y + BELL[1] + 12);
        this._button(layer, bx - Math.max(22, 40 * k), by - Math.max(24, 44 * k), Math.max(44, 80 * k), Math.max(48, 88 * k), () => {
            if (!this._ringBell())
                this._say(this._game.bellRests ? `Santa can be called again in ${this._game.bellRests} min` : 'He is already on his way!', bx, by - 34 * k, 3);
        });
        return {elves, bell, spot: {x: bx, y: by}, swing: 0, puff: 0, gift: rand(60, 240)};
    }

    _ringBell() {
        return this._game.ring(this._scene);
    }

    // The bell of this workshop has been rung.
    ding() {
        if (this._parts.workshop)
            this._parts.workshop.swing = 3.5;
    }

    _work(w, dt) {
        const [x, y] = WORKSHOP;
        for (const e of w.elves) {
            if (e.rest > 0) {
                e.rest -= dt;
                continue;
            }
            const dir = Math.sign(e.to - e.x);
            e.x += dir * 24 * dt;
            if ((e.to - e.x) * dir <= 0) {
                e.rest = rand(1, 7);
                e.to = rand(-95, 100);
            }
            e.actor.scale_x = dir || 1;
            this._move(e.actor, x + e.x, y + 3 - 2 * Math.abs(Math.sin(this._time * 8)));
        }
        if (w.swing > 0) {
            w.swing = Math.max(0, w.swing - dt);
            w.bell.rotation_angle_z = 13 * w.swing * Math.sin(w.swing * 11);
        }
        if ((w.puff -= dt) <= 0) {
            w.puff = 0.8;
            this._smoke(...this._village.place(x - 44, y - 130), 0.8);
        }
        if ((w.gift -= dt) <= 0) {
            w.gift = rand(...GIFT_PAUSE);
            if (this._game.earns(this._scene)) {
                const [gx, gy] = this._village.place(x + w.elves[1].x, y - 30);
                this._give(wrapUp(), gx, gy);
                this._say(pick(['This one is left over!', 'For you!', 'Fresh from the workbench!']), gx, gy - 14 * this._k, 3);
            }
        }
    }

    // ---- The observatory and the shooting stars ----

    _build_observatory(layer) {
        this._picture(layer, FRAMES.observatory, OBSERVATORY);
        return {wait: rand(20, 60), falling: null};
    }

    _drop() {
        this._star?.root.destroy();
        this._star = null;
    }

    // One appears now.
    fall() {
        this._drop();
        const k = this._k, dir = Math.random() < 0.5 ? 1 : -1;
        const root = this._picture(this._village.layer('stars'), [-230, -9, 246, 18, cr => {
            const g = new Cairo.LinearGradient(-230, 0, 0, 0);
            g.addColorStopRGBA(0, 0.7, 0.85, 1, 0);
            g.addColorStopRGBA(0.7, 0.85, 0.93, 1, 0.35);
            g.addColorStopRGBA(1, 1, 1, 0.92, 1);
            cr.moveTo(-230, 0);
            cr.lineTo(0, -4.5);
            cr.lineTo(0, 4.5);
            cr.closePath();
            cr.setSource(g);
            cr.fill();
            oval(cr, '#ffffff', 0, 0, 5.5, 5.5);
        }], [0, 0]);
        const size = 78 * k;
        root.add_child(new Clutter.Actor({content: this._tex.lights[1], x: -size / 2, y: -size / 2, width: size, height: size}));
        // Generous, as it's moving
        const reach = Math.max(110, 180 * k);
        this._button(root, -reach / 2, -reach / 2, reach, reach, () => {
            const {x, y} = this._star;
            this._drop();
            this._sparkle(x, y);
            this._tell('star', x, y - 20);
        });
        const vx = dir * rand(150, 200), vy = rand(14, 40);
        root.rotation_angle_z = Math.atan2(vy, vx) * 180 / Math.PI;
        const [side, top] = this._village.corner, high = Math.max(210, top + 140);
        this._star = {
            root, vx, vy, reach, left: STAR_TIME, x: 0, y: 0,
            wx: WIDTH / 2 - dir * rand(0.2, 0.7) * (WIDTH / 2 - side), wy: rand(high, Math.max(high + 40, 400)),
        };
        this._fly(0);
    }

    _fly(dt) {
        const s = this._star;
        s.left -= dt;
        if (s.left <= 0) {
            this._drop();
            return;
        }
        s.wx += s.vx * dt;
        s.wy += s.vy * dt;
        [s.x, s.y] = this._village.place(s.wx, s.wy);
        this._village.move(s.root, [s.x, s.y]);
        s.root.opacity = 255 * clamp(Math.min((STAR_TIME - s.left) * 3, s.left * 1.6), 0, 1);
    }

    // ---- The mail ship ----

    _build_mailship(layer) {
        const ship = this._picture(layer, FRAMES.mailship, [0, MAIL_LANE], 110);
        ship.visible = false;
        return {ship, x: 0, dir: Math.random() < 0.5 ? 1 : -1, phase: 'away', wait: rand(15, 60), puff: 0};
    }

    _deliver(m, dt) {
        const near = 520, far = 2300;
        if (m.phase === 'away') {
            if ((m.wait -= dt) > 0)
                return;
            m.phase = 'come';
            m.x = m.dir > 0 ? near : far;
            m.ship.visible = true;
        } else if (m.phase === 'halt') {
            if ((m.wait -= dt) <= 0)
                m.phase = 'leave';
        } else {
            const left = (MAIL_STOP - m.x) * m.dir;
            m.x += m.dir * dt * (m.phase === 'come' ? Math.min(46, 5 + left * 0.3) : Math.min(46, 5 - left * 0.3));
            if (m.phase === 'come' && (MAIL_STOP - m.x) * m.dir <= 1) {
                Object.assign(m, {phase: 'halt', wait: 9});
                const [x, y] = this._village.place(m.x, MAIL_LANE - 160);
                if (this._game.earns(this._scene)) {
                    this._say(this._game.hold ? 'We buy all your fish!' : 'No fish today? Next time!', x, y, 4);
                    this._tell('mail', x, y - 70);
                }
            } else if (m.x < near || m.x > far) {
                Object.assign(m, {phase: 'away', wait: rand(...MAIL_PAUSE), dir: -m.dir});
                m.ship.visible = false;
                return;
            }
        }
        // It comes out of the haze and vanishes in it again.
        m.ship.opacity = 255 * clamp(Math.min(m.x - near, far - m.x) / 190, 0, 1);
        m.ship.scale_x = m.dir;
        this._move(m.ship, m.x, MAIL_LANE);
        const heave = 1.2 * Math.sin(this._time * 0.8) * this._k;
        m.ship.art.translation_y = heave;
        m.ship.mirror.translation_y = -heave * 0.5;
        if ((m.puff -= dt) <= 0 && m.ship.opacity > 200) {
            m.puff = 0.35;
            this._smoke(...this._village.place(m.x - 27 * m.dir, MAIL_LANE - 128), 1.1);
        }
    }

    // ---- The egg, and what comes out of it ----

    _build_serpent(layer, state) {
        const [x, y] = NEST;
        this._picture(layer, FRAMES.nest, NEST);
        if (state < 2)
            return {egg: this._picture(layer, FRAMES.egg, [x, y - 14]), shake: 0, next: 4};
        const parts = [
            this._picture(layer, [-34, -50, 60, 56, drawTail], NEST),
            ...[2, 1, 0].map(i => this._picture(layer, [-40, -50, 80, 56, cr => drawHump(cr, i)], NEST)),
            this._picture(layer, FRAMES.serpent, NEST, 70),
        ];
        return {parts, x: x + 150, dir: 1, to: x + 400, rest: 0, joy: 0};
    }

    get _size() {
        return 0.62 + 0.58 * clamp((this._game.serpent.fed - 10) / 90, 0, 1);
    }

    // Is this close enough to give it a fish?
    near(x, y) {
        const p = this._parts.serpent;
        if (!p || !this._village.visible)
            return false;
        const [px, py] = this._village.place(p.egg ? NEST[0] : p.x, NEST[1] - (p.egg ? 35 : 60 * this._size));
        return Math.hypot(x - px, y - py) < Math.max(48, 95 * this._k);
    }

    feed(rarity) {
        const p = this._parts.serpent, egg = !!p.egg;
        const [x, y] = this._village.place(egg ? NEST[0] : p.x, NEST[1] - (egg ? 84 : 150 * this._size));
        if (egg)
            p.shake = 1.6;
        else
            p.joy = 3;
        this._game.feedSerpent(rarity, this._scene);
        if (!egg)
            this._say(pick(['Glub! ♥', 'Slurp!', 'Blub blub ♥']), x, y, 2.4);
        else if (!this._game.hatched)
            this._say(pick(['Crack…', 'Knock knock', 'It moved!']) + `  ${this._game.serpent.fed} of ${this._game.eggNeeds} fish`, x, y, 2.6);
    }

    _swim(p, dt) {
        if (p.egg) {
            if ((p.next -= dt) <= 0) {
                p.next = rand(5, 14);
                p.shake = Math.max(p.shake, 0.7);
            }
            p.shake = Math.max(0, p.shake - dt);
            p.egg.rotation_angle_z = 9 * Math.min(1, p.shake) * Math.sin(this._time * 24);
            return;
        }
        if (p.rest > 0) {
            p.rest -= dt;
        } else {
            const step = (p.to - p.x) * p.dir;
            p.x += p.dir * dt * Math.min(26, 4 + step * 0.4);
            if (step <= 1) {
                p.rest = rand(3, 14);
                p.to = rand(1370, 2020);
            }
        }
        p.joy = Math.max(0, p.joy - dt);
        const facing = Math.sign(p.to - p.x) || 1;
        if (facing !== p.dir)       // dives and comes up the other way round
            p.turn = (p.turn ?? 1) - dt * 1.6;
        else
            p.turn = Math.min(1, (p.turn ?? 1) + dt * 1.6);
        if (p.turn <= 0) {
            p.turn = 0;
            p.dir = facing;
        }
        const size = this._size, last = p.parts.length - 1;
        p.parts.forEach((part, i) => {
            const back = [212, 168, 118, 60, 0][i] * size;
            const wave = Math.sin(this._time * (p.joy ? 5 : 1.7) + (last - i) * 1.1);
            const up = p.turn * (i === last ? 0.95 + 0.05 * wave : 0.62 + 0.38 * wave);
            part.scale_x = p.dir * size;
            part.scale_y = Math.max(0.02, up) * size;
            part.opacity = 255 * Math.min(1, p.turn * 4);
            this._move(part, p.x - p.dir * back, NEST[1] + 8);
        });
        if (this._game.earns(this._scene) && p.turn === 1 && this._game.giftDue(dt)) {
            p.joy = 5;
            const [x, y] = this._village.place(p.x + p.dir * 30 * size, NEST[1] - 110 * size);
            this._splash(x, y + 80 * size * this._k, 26);
            this._give(wrapUp(true), x, y);
            this._say(pick(['Glub! (For you!)', 'Look what I found!', 'This was at the bottom.']), x, y - 45 * this._k, 3.5);
        }
    }

    // ---- The golden cat ----

    _build_statue(layer) {
        this._picture(layer, FRAMES.statue, STATUE);
        return {next: 1};
    }

    // Returns true while something needs the higher frame rate.
    step(dt) {
        if (!this._village.visible)
            return false;
        this._time += dt;
        const {cable, workshop, observatory, mailship, serpent, statue} = this._parts;
        if (cable)
            this._ride(cable, dt);
        if (workshop)
            this._work(workshop, dt);
        if (mailship)
            this._deliver(mailship, dt);
        if (serpent)
            this._swim(serpent, dt);
        if (statue && (statue.next -= dt) <= 0) {
            statue.next = rand(0.6, 2.2);
            this._smoke(...this._village.place(STATUE[0] + rand(-30, 30), STATUE[1] - rand(45, 140)), 0.9, 'glitter', 1);
        }
        if (observatory) {
            if (this._star)
                this._fly(dt);
            else if ((observatory.wait -= dt) <= 0) {
                observatory.wait = rand(...STAR_PAUSE);
                if (this._game.earns(this._scene))
                    this.fall();
            }
        }
        return !!this._star || !!cable?.racing.length;
    }
}
