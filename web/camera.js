// SPDX-License-Identifier: GPL-2.0-or-later
// Looking closer: which part of the scene is on the screen.
import {stage} from './gnome/clutter.js';

// ---- Things you may want to tweak ----
export const CLOSEST = 3.5;
const SHARPEST = 2;             // how much finer things are painted at most when they are closer
const GLIDE = 0.4;              // seconds
// --------------------------------------

export const camera = {k: 1, x: 0, y: 0};       // how much closer, and the corner in units of the scene
const sky = document.getElementById('sky');
let width = 1, height = 1, plain = 0, zoom = 1, base = 1;
let glide = null;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function look(k, x, y) {
    camera.k = k = clamp(k, 1, CLOSEST);
    camera.x = x = clamp(x, 0, width - width / k);
    camera.y = y = clamp(y, 0, height - plain * (1 - 1 / k) - height / k);      // no more plain snow than from afar
    stage.view = {scale: base * k, x, y};
    sky.style.transform = k === 1 ? '' : `translate(${-x * k * zoom}px, ${-y * k * zoom}px) scale(${k})`;
}

// Paints everything as finely as it's seen now. Not all the time, because that's a lot of work.
export function settle() {
    stage.scale = base * (camera.k < 1.1 ? 1 : Math.min(SHARPEST, Math.ceil(camera.k * 2) / 2));
}

// The size of the scene, how much of that is plain snow, CSS pixels per unit and canvas pixels per unit
export function setUp(w, h, snow, cssPixels, canvasPixels) {
    if (w !== width || h !== height) {
        glide = null;
        camera.k = 1;
    }
    [width, height, plain, zoom, base] = [w, h, snow, cssPixels, canvasPixels];
    look(camera.k, camera.x, camera.y);
    settle();
}

// From CSS pixels on the screen to the scene
export const toScene = (x, y) => ({x: camera.x + x / zoom / camera.k, y: camera.y + y / zoom / camera.k});

// Puts a point of the scene at this place on the screen.
export function hold(point, x, y, k = camera.k) {
    glide = null;
    k = clamp(k, 1, CLOSEST);
    look(k, point.x - x / zoom / k, point.y - y / zoom / k);
}

// Closer to what's at this place on the screen, or back.
export function glideTo(k, x, y) {
    glide = {from: camera.k, to: k, point: toScene(x, y), x, y, t: 0};
}

export function step(dt) {
    if (!glide)
        return;
    const g = glide;
    g.t = Math.min(1, g.t + dt / GLIDE);
    hold(g.point, g.x, g.y, g.from * (g.to / g.from) ** ((1 - Math.cos(g.t * Math.PI)) / 2));
    glide = g.t < 1 ? g : null;
    if (!glide)
        settle();
}
