// SPDX-License-Identifier: GPL-2.0-or-later
// Fingers instead of a mouse. A tap is a click and dragging drags, but only
// once the finger has moved a little, so that holding still can be a right
// click. Two fingers on a tree change its size.
import {deliver} from './gnome/clutter.js';

// ---- Things you may want to tweak ---- (sizes in CSS pixels)
const SLOP = 8;                         // a finger is never quite still
const HOLD_SHOWN = 300, HOLD = 1000;    // ms until the ring appears, and until it's full
const REACH = 22;                       // how far beside something small a finger may land
const REACH_ON_TREE = 14, REACH_ON_BALL = 6;
const LIFT = 30;                        // dragged things show above the finger
const PINCH = 0.09;                     // change in distance that counts as a notch of the wheel
// --------------------------------------

const ring = document.getElementById('hold');

const itemAt = (scene, x, y) => scene.loot.at(x, y);
const ballAt = (scene, x, y) => scene.balls.find(b => Math.hypot(b.x - x, b.y - y) <= b.r);
const animalAt = (scene, x, y) => scene.visitors.at(x, y);
const treeAt = (scene, x, y) => y < scene.surface(x) - 4 ? scene._trees.at(x, y) : null;

// The nearest point within reach where find() finds something.
function near(find, scene, x, y, reach) {
    for (let r = reach / 3; r <= reach + 0.01; r += reach / 3) {
        for (let i = 0; i < 12; i++) {
            const u = x + r * Math.cos(i * Math.PI / 6), v = y + r * Math.sin(i * Math.PI / 6);
            if (find(scene, u, v))
                return {x: u, y: v, removable: find !== animalAt};
        }
    }
    return null;
}

// What somebody who touches this point means.
export function aim(scene, x, y, zoom) {
    const exact = {x, y, removable: true};
    if (itemAt(scene, x, y))
        return exact;
    if (ballAt(scene, x, y))
        return near(itemAt, scene, x, y, REACH_ON_BALL / zoom) ?? exact;
    const tree = treeAt(scene, x, y), reach = (tree ? REACH_ON_TREE : REACH) / zoom;
    return near(itemAt, scene, x, y, reach) ?? (tree ? exact : near(ballAt, scene, x, y, reach) ??
        (animalAt(scene, x, y) ? null : near(animalAt, scene, x, y, reach)) ?? {x, y, removable: false});
}

// view() returns the scene and how many CSS pixels one of its units has.
export function listen(canvas, view) {
    const fingers = new Map();      // where they are
    let finger = null;              // the one that plays
    let pinch = null;

    const middle = () => {
        const [a, b] = [...fingers.values()];
        return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))};
    };

    // Where the finger is in the scene, seen from where it took hold.
    function place({x, y}) {
        const {scene, zoom} = view(), dx = x - finger.x, dy = y - finger.y;
        const lift = finger.lifts ? Math.min(LIFT, Math.hypot(dx, dy)) : 0;
        return {x: finger.aim.x + dx / zoom, y: Math.min(scene.h, finger.aim.y + (dy - lift) / zoom)};
    }

    function press() {
        stopHolding();
        finger.pressed = true;
        deliver('button-press-event', {...finger.aim, button: 1});
        finger.lifts = !!view().scene._heldItem;
    }

    function letGo(at) {
        if (finger?.pressed)
            deliver('button-release-event', {...place(at), button: 1});
        stopHolding();
        finger = null;
    }

    function stopHolding() {
        clearTimeout(finger?.timer);
        ring.hidden = true;
    }

    function showRing() {
        ring.style.left = `${finger.x}px`;
        ring.style.top = `${finger.y}px`;
        ring.style.setProperty('--time', `${HOLD - HOLD_SHOWN}ms`);
        ring.hidden = false;
        finger.timer = setTimeout(() => {
            stopHolding();
            deliver('button-press-event', {...finger.aim, button: 3});
            finger = null;
            navigator.vibrate?.(20);
        }, HOLD - HOLD_SHOWN);
    }

    function startPinch() {
        const {scene, zoom} = view(), {x, y, apart} = middle();
        const tree = (finger && scene._heldTree) || (finger?.pressed ? null : treeAt(scene, x / zoom, y / zoom) ??
            [...fingers.values()].map(f => treeAt(scene, f.x / zoom, f.y / zoom)).find(t => t));
        if (!tree)
            return;
        if (finger)
            letGo(fingers.get(finger.id));
        pinch = {tree, apart, scene};
    }

    // No menus, no magnifier, and no going back when a finger starts at the edge.
    canvas.addEventListener('touchstart', e => e.cancelable && e.preventDefault(), {passive: false});

    canvas.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' || !view().scene)
            return;
        const {scene, zoom} = view(), at = {x: e.clientX, y: e.clientY};
        canvas.setPointerCapture(e.pointerId);
        fingers.set(e.pointerId, at);
        if (fingers.size === 2)
            startPinch();
        if (fingers.size > 1)
            return;
        finger = {id: e.pointerId, ...at, aim: aim(scene, at.x / zoom, Math.min(scene.h - 1, at.y / zoom), zoom), pressed: false, lifts: false};
        if (finger.aim.removable)
            finger.timer = setTimeout(showRing, HOLD_SHOWN);
    });

    canvas.addEventListener('pointermove', e => {
        const at = {x: e.clientX, y: e.clientY};
        if (!fingers.has(e.pointerId))
            return;
        fingers.set(e.pointerId, at);
        if (pinch) {
            const {apart} = middle(), notches = Math.log(apart / pinch.apart) / PINCH;
            if (Math.abs(notches) > 0.2 && pinch.scene === view().scene) {
                pinch.scene.scaleTree(pinch.tree, notches);
                pinch.apart = apart;
            }
        } else if (finger?.id === e.pointerId) {
            if (!finger.pressed && Math.hypot(at.x - finger.x, at.y - finger.y) > SLOP)
                press();
            if (finger.pressed)
                deliver('motion-event', place(at));
        }
    });

    const up = tap => e => {
        if (!fingers.delete(e.pointerId))
            return;
        if (fingers.size < 2)
            pinch = null;
        if (finger?.id !== e.pointerId)
            return;
        if (tap && !finger.pressed)
            press();
        letGo({x: e.clientX || finger.x, y: e.clientY || finger.y});
    };
    canvas.addEventListener('pointerup', up(true));
    canvas.addEventListener('pointercancel', up(false));
}
