// SPDX-License-Identifier: GPL-2.0-or-later
// Stands in for Clutter, GNOME's drawing layer: a tree of actors, painted on
// one canvas. Only what the game uses.

const tweens = new Set();

export const stage = {
    root: null,             // the actor everything is in
    scale: 1,               // how finely things are painted: pixels for each unit of the scene
    view: {scale: 1, x: 0, y: 0},   // what's on the canvas: pixels for each unit, and the corner
    pointer: [0, 0],
    grabbed: null,          // gets all events while something is dragged
};

class Actor {
    constructor(...args) {
        this._init(...args);
    }

    _init(props = {}) {
        this.$children = [];
        this.$parent = null;
        this.$handlers = {};
        this.$w = this.$h = null;
        this.x = this.y = this.translation_x = this.translation_y = 0;
        this.scale_x = this.scale_y = 1;
        this.rotation_angle_z = 0;
        this.$pivotX = this.$pivotY = 0;
        this.opacity = 255;
        this.visible = true;
        this.reactive = false;
        this.content = null;
        Object.assign(this, props);
    }

    get width() {
        return this.$w ?? 0;
    }

    set width(w) {
        this.$w = w;
    }

    get height() {
        return this.$h ?? 0;
    }

    set height(h) {
        this.$h = h;
    }

    set_position(x, y) {
        this.x = x;
        this.y = y;
    }

    set_size(w, h) {
        this.width = w;
        this.height = h;
    }

    // In shares of the size
    set_pivot_point(x, y) {
        this.$pivotX = x;
        this.$pivotY = y;
    }

    show() {
        this.visible = true;
    }

    hide() {
        this.visible = false;
    }

    // Every frame is painted from scratch anyway.
    queue_redraw() {}

    // ---- The tree ----

    get_parent() {
        return this.$parent;
    }

    get_children() {
        return [...this.$children];
    }

    $insert(child, index) {
        child.$parent?.remove_child(child);
        this.$children.splice(index, 0, child);
        child.$parent = this;
    }

    add_child(child) {
        this.$insert(child, this.$children.length);
    }

    insert_child_below(child, sibling) {
        const i = this.$children.indexOf(sibling);
        this.$insert(child, i < 0 ? 0 : i);
    }

    // Without a sibling: to the very front
    set_child_above_sibling(child, sibling) {
        this.$children.splice(this.$children.indexOf(child), 1);
        const i = sibling ? this.$children.indexOf(sibling) + 1 : this.$children.length;
        this.$children.splice(i, 0, child);
    }

    remove_child(child) {
        const i = this.$children.indexOf(child);
        if (i >= 0)
            this.$children.splice(i, 1);
        child.$parent = null;
    }

    destroy_all_children() {
        for (const child of [...this.$children])
            child.destroy();
    }

    destroy() {
        this.destroy_all_children();
        this.$parent?.remove_child(this);
        if (stage.grabbed === this)
            stage.grabbed = null;
        tweens.forEach(t => t.actor === this && tweens.delete(t));
    }

    // ---- Signals ----

    connect(name, handler) {
        (this.$handlers[name] ??= []).push(handler);
    }

    // True if a handler says it has dealt with it
    $emit(name, ...args) {
        return !!this.$handlers[name]?.some(handler => handler(this, ...args) === true);
    }

    // The only animation the game leaves to Clutter is fading.
    ease({opacity, duration}) {
        tweens.add({actor: this, from: this.opacity, to: opacity, duration, t: 0});
    }

    // ---- Painting ----

    // ctx is set up so that (0, 0) is the top left corner of the actor.
    $draw(ctx) {
        if (this.content)
            ctx.drawImage(this.content.sized(this.width * stage.scale), 0, 0, this.width, this.height);
        if (this.vfunc_paint_node)
            this.vfunc_paint_node(new Painter(ctx));
    }

    // [a, b, c, d, e, f] of the parent to the same of this actor
    $place([a, b, c, d, e, f]) {
        const {scale_x: sx, scale_y: sy} = this;
        const px = this.$pivotX * this.width, py = this.$pivotY * this.height;
        const x = this.x + this.translation_x + px, y = this.y + this.translation_y + py;
        const turn = this.rotation_angle_z * Math.PI / 180;
        const cos = turn ? Math.cos(turn) : 1, sin = turn ? Math.sin(turn) : 0;
        const A = cos * sx, B = sin * sx, C = -sin * sy, D = cos * sy;
        const E = x - A * px - C * py, F = y - B * px - D * py;
        return [a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f];
    }
}

// What Flurry paints the falling snow with
class Painter {
    constructor(ctx) {
        this.$ctx = ctx;
    }

    add_child({texture, colour, boxes}) {
        const alpha = this.$ctx.globalAlpha;
        this.$ctx.globalAlpha = alpha * colour.alpha / 255;
        for (const {x, y, w, h} of boxes)
            this.$ctx.drawImage(texture.sized(w * stage.scale), x, y, w, h);
        this.$ctx.globalAlpha = alpha;
    }
}

class TextureNode {
    static new(texture, colour) {
        return Object.assign(new TextureNode(), {texture, colour, boxes: []});
    }

    add_rectangle(box) {
        this.boxes.push(box);
    }
}

class ActorBox {
    constructor({x1, y1, x2, y2}) {
        Object.assign(this, {x: x1, y: y1, w: x2 - x1, h: y2 - y1});
    }

    set_origin(x, y) {
        this.x = x;
        this.y = y;
    }
}

// Nothing of it can be seen (only asked while looking at a part of the scene)
function outside({canvas}, {width: w, height: h}, [a, b, c, d, e, f]) {
    if (!w || !h)
        return false;
    const x = [e, e + a * w, e + c * h, e + a * w + c * h], y = [f, f + b * w, f + d * h, f + b * w + d * h];
    return Math.max(...x) < 0 || Math.max(...y) < 0 || Math.min(...x) > canvas.width || Math.min(...y) > canvas.height;
}

function paint(ctx, actor, parent, alpha) {
    alpha *= Math.min(1, Math.max(0, actor.opacity / 255));
    if (!actor.visible || alpha < 0.003)
        return;
    actor.$layout?.();
    const m = actor.$place(parent);
    ctx.setTransform(...m);
    ctx.globalAlpha = alpha;
    if (!(stage.view.x || stage.view.y) || !outside(ctx, actor, m))
        actor.$draw(ctx);
    for (const child of actor.$children)
        paint(ctx, child, m, alpha);
}

export function render(ctx) {
    const {width, height} = ctx.canvas, {scale: s, x, y} = stage.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    paint(ctx, stage.root, [s, 0, 0, s, -x * s, -y * s], 1);
}

export function animate(dt) {
    for (const t of tweens) {
        t.t = Math.min(1, t.t + dt * 1000 / t.duration);
        t.actor.opacity = t.from + (t.to - t.from) * (1 - Math.cos(t.t * Math.PI)) / 2;
        if (t.t === 1)
            tweens.delete(t);
    }
}

// ---- The mouse ----

function pick(actor, parent, x, y) {
    if (!actor.visible)
        return null;
    const m = actor.$place(parent);
    for (let i = actor.$children.length - 1; i >= 0; i--) {
        const found = pick(actor.$children[i], m, x, y);
        if (found)
            return found;
    }
    if (!actor.reactive)
        return null;
    const [a, b, c, d, e, f] = m, det = a * d - b * c;
    if (!det)
        return null;
    const u = (d * (x - e) - c * (y - f)) / det, v = (a * (y - f) - b * (x - e)) / det;
    return u >= 0 && v >= 0 && u <= actor.width && v <= actor.height ? actor : null;
}

// Goes to the actor at this point and then up the tree until one handles it.
export function deliver(name, {x, y, button = 0, scroll = 0}) {
    stage.pointer = [x, y];
    const event = {
        get_coords: () => [x, y],
        get_button: () => button,
        get_flags: () => 0,
        get_scroll_direction: () => Clutter.ScrollDirection.SMOOTH,
        get_scroll_delta: () => [0, scroll],
    };
    const chain = [];
    for (let a = stage.grabbed ?? pick(stage.root, [1, 0, 0, 1, 0, 0], x, y); a; a = a.$parent)
        chain.push(a);
    return chain.some(a => a.$emit(name, event));
}

// What GNOME Shell has as a global variable
globalThis.global = {
    get_pointer: () => stage.pointer,
    stage: {
        context: {get_backend: () => ({get_cogl_context: () => null})},
        grab(actor) {
            stage.grabbed = actor;
            return {dismiss: () => (stage.grabbed = null)};
        },
    },
};

const Clutter = {
    Actor, ActorBox, TextureNode,
    BinLayout: class {},
    BoxLayout: class {
        constructor(props) {
            Object.assign(this, props);
        }
    },
    ActorAlign: {FILL: 0, START: 1, CENTER: 2, END: 3},
    AnimationMode: {EASE_IN_OUT_SINE: 0},
    EVENT_PROPAGATE: false,
    EVENT_STOP: true,
    EventFlags: {POINTER_EMULATED: 1},
    Orientation: {HORIZONTAL: 0, VERTICAL: 1},
    ScalingFilter: {LINEAR: 0},
    ScrollDirection: {UP: 0, DOWN: 1, SMOOTH: 4},
};
export default Clutter;
