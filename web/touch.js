// SPDX-License-Identifier: GPL-2.0-or-later
// Fingers instead of a mouse. A tap is a click and dragging drags, but only
// once the finger has moved a little, so that holding still can be a right
// click. Two fingers look closer, or change the size of a tree that one of
// them was already holding.
import {camera, glideTo, hold, settle, toScene} from './camera.js';
import {deliver} from './gnome/clutter.js';

// ---- Things you may want to tweak ---- (sizes in CSS pixels)
const SLOP = 8;                         // a finger is never quite still
const HOLD_SHOWN = 300, HOLD = 1000;    // ms until the ring appears, and until it's full
const REACH = 22;                       // how far beside something small a finger may land
const REACH_ON_TREE = 14, REACH_ON_BALL = 6;
const LIFT = 30;                        // dragged things show above the finger
const STEADY = 250;                     // ms a finger has to be on a tree before the second one resizes it
const DOUBLE = 350, CLOSER = 2.2;       // ms between two taps, and how much closer they go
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
    const wonder = scene.wonders.at(x, y, REACH_ON_TREE / zoom);
    if (wonder)
        return {...wonder, removable: false};
    const tree = treeAt(scene, x, y), reach = (tree ? REACH_ON_TREE : REACH) / zoom;
    return near(itemAt, scene, x, y, reach) ?? (tree ? exact : near(ballAt, scene, x, y, reach) ??
        (animalAt(scene, x, y) ? null : near(animalAt, scene, x, y, reach)) ?? {x, y, removable: false});
}

// view() returns the scene and how many CSS pixels one of its units has.
export function listen(canvas, view) {
    const fingers = new Map();      // where they are
    let finger = null;              // the one that plays
    let pinch = null;               // of a tree
    let spread = null;              // of the view
    let lastTap = null;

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
        // Nothing there: look around instead
        finger.pressed = deliver('button-press-event', {...finger.aim, button: 1});
        finger.looks = !finger.pressed;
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

    // Two fingers: a tree that's already held, otherwise the view
    function startPinch() {
        const {scene} = view(), {x, y, apart} = middle();
        if (finger?.pressed && !scene._heldTree)
            return;             // busy with something else
        const steady = finger && performance.now() - finger.since > STEADY && !itemAt(scene, finger.aim.x, finger.aim.y) &&
            !ballAt(scene, finger.aim.x, finger.aim.y) && treeAt(scene, finger.aim.x, finger.aim.y);
        const tree = finger?.pressed ? scene._heldTree : steady;
        if (finger)
            letGo(fingers.get(finger.id));
        if (tree)
            pinch = {tree, apart, scene};
        else
            spread = {point: toScene(x, y), apart, k: camera.k};
    }

    function doubleTap(at) {
        const now = performance.now();
        if (lastTap && now - lastTap.now < DOUBLE && Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < 40) {
            lastTap = null;
            glideTo(camera.k > 1.1 ? 1 : CLOSER, at.x, at.y);
        } else {
            lastTap = {now, ...at};
        }
    }

    // No menus, no magnifier, and no going back when a finger starts at the edge.
    canvas.addEventListener('touchstart', e => e.cancelable && e.preventDefault(), {passive: false});

    canvas.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' || !view().scene)
            return;
        const {scene, zoom} = view(), at = {x: e.clientX, y: e.clientY}, {x, y} = toScene(at.x, at.y);
        canvas.setPointerCapture(e.pointerId);
        fingers.set(e.pointerId, at);
        if (fingers.size === 2)
            startPinch();
        if (fingers.size > 1)
            return;
        finger = {
            id: e.pointerId, ...at, since: performance.now(), aim: aim(scene, x, Math.min(scene.h - 1, y), zoom),
            point: {x, y}, pressed: false, looks: false, lifts: false,
        };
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
        } else if (spread) {
            const {x, y, apart} = middle();
            hold(spread.point, x, y, spread.k * apart / spread.apart);
        } else if (finger?.id === e.pointerId) {
            if (!finger.pressed && !finger.looks && Math.hypot(at.x - finger.x, at.y - finger.y) > SLOP)
                press();
            if (finger.pressed)
                deliver('motion-event', place(at));
            else if (finger.looks)
                hold(finger.point, at.x, at.y);
        }
    });

    const up = tap => e => {
        if (!fingers.delete(e.pointerId))
            return;
        if (fingers.size < 2) {
            pinch = null;
            if (spread) {
                spread = null;
                if (camera.k < 1.1)
                    glideTo(1, e.clientX, e.clientY);
                settle();
            }
        }
        if (finger?.id !== e.pointerId)
            return;
        const at = {x: e.clientX || finger.x, y: e.clientY || finger.y};
        if (tap && !finger.pressed && !finger.looks) {
            press();
            if (finger.looks)
                doubleTap(at);
        }
        letGo(at);
    };
    canvas.addEventListener('pointerup', up(true));
    canvas.addEventListener('pointercancel', up(false));
}
