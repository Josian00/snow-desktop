// SPDX-License-Identifier: GPL-2.0-or-later
// Stands in for Cairo, on top of the browser's canvas. Most of it is the same
// under another name; the differences are explained where they matter.

const scratch = document.createElement('canvas').getContext('2d');
const IDENTITY = new DOMMatrix();
const byte = v => Math.round(Math.min(1, Math.max(0, v || 0)) * 255);
const colour = (r, g, b, a = 1) => `rgba(${byte(r)},${byte(g)},${byte(b)},${Math.min(1, Math.max(0, a || 0))})`;
const same = (m, n) => m.a === n.a && m.b === n.b && m.c === n.c && m.d === n.d && m.e === n.e && m.f === n.f;

class Gradient {
    addColorStopRGBA(at, r, g, b, a) {
        this.native.addColorStop(Math.min(1, Math.max(0, at)), colour(r, g, b, a));
    }
}

class LinearGradient extends Gradient {
    constructor(...points) {
        super();
        this.native = scratch.createLinearGradient(...points);
    }
}

class RadialGradient extends Gradient {
    constructor(x0, y0, r0, x1, y1, r1) {
        super();
        this.native = scratch.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0, r1));
    }
}

class ImageSurface {
    constructor(_format, w, h) {
        this.canvas = document.createElement('canvas');
        this.canvas.width = Math.max(1, w);
        this.canvas.height = Math.max(1, h);
    }

    flush() {}

    finish() {}
}

const CAPS = ['butt', 'round', 'square'], JOINS = ['miter', 'round', 'bevel'];
const OPERATORS = {clear: 'source-over', over: 'source-over', atop: 'source-atop'};
const groups = [];      // canvases for pushGroup(), by depth

export class Context {
    // Takes a surface or the 2d context of a canvas.
    constructor(target) {
        this._c = target.canvas.getContext('2d');
        this._c.save();             // a surface may get another context later
        this._c.lineWidth = 2;
        // The source, where the coordinates were when it was set, and the operator
        this._s = {paint: null, image: null, matrix: null, operator: 'over'};
        this._stack = [];
        this._outer = [];
        this._fresh = false;        // after newSubPath()
        this._x = this._y = NaN;
        this.setSourceRGB(0, 0, 0);
    }

    $dispose() {
        this._c.restore();
    }

    save() {
        this._c.save();
        this._stack.push({...this._s});
    }

    restore() {
        this._c.restore();
        this._s = this._stack.pop() ?? this._s;
    }

    translate(x, y) {
        this._c.translate(x, y);
        this._x = NaN;
    }

    scale(x, y) {
        this._c.scale(x, y);
        this._x = NaN;
    }

    rotate(angle) {
        this._c.rotate(angle);
        this._x = NaN;
    }

    // ---- Paths ----

    moveTo(x, y) {
        this._c.moveTo(this._x = x, this._y = y);
        this._fresh = false;
    }

    lineTo(x, y) {
        // Cairo makes a dot of a line without length, a canvas nothing.
        this._c.lineTo(x === this._x && y === this._y ? x + 1e-4 : x, y);
        this._x = x;
        this._y = y;
        this._fresh = false;
    }

    curveTo(a, b, c, d, x, y) {
        this._c.bezierCurveTo(a, b, c, d, this._x = x, this._y = y);
        this._fresh = false;
    }

    arc(x, y, r, from, to) {
        r = Math.max(0, r);
        if (this._fresh)
            this._c.moveTo(x + r * Math.cos(from), y + r * Math.sin(from));
        this._c.arc(x, y, r, from, to);
        this._fresh = false;
        this._x = NaN;
    }

    rectangle(x, y, w, h) {
        this._c.rect(x, y, w, h);
        this._fresh = false;
        this._x = NaN;
    }

    // What follows isn't connected to what was there.
    newSubPath() {
        this._fresh = true;
    }

    closePath() {
        this._c.closePath();
        this._x = NaN;
    }

    // Unlike a canvas, Cairo forgets the path once it has been used.
    _done() {
        this._c.beginPath();
        this._fresh = false;
        this._x = NaN;
    }

    clip() {
        this._c.clip();
        this._done();
    }

    // ---- Colours ----

    setSourceRGB(r, g, b) {
        this.setSourceRGBA(r, g, b, 1);
    }

    setSourceRGBA(r, g, b, a) {
        this._c.fillStyle = this._c.strokeStyle = colour(r, g, b, a);
        Object.assign(this._s, {paint: null, image: null, matrix: null});
    }

    setSource(gradient) {
        this._c.fillStyle = this._c.strokeStyle = gradient.native;
        Object.assign(this._s, {paint: gradient, image: null, matrix: this._c.getTransform()});
    }

    setSourceSurface({canvas}, x, y) {
        Object.assign(this._s, {paint: null, image: {canvas, x, y}, matrix: this._c.getTransform()});
    }

    setOperator(name) {
        this._s.operator = name;
        this._c.globalCompositeOperation = OPERATORS[name];
    }

    // A gradient stays where it was when it was set, even if the coordinates
    // have changed since. A canvas moves it along, so go back for a moment.
    _paint(what) {
        const c = this._c, {paint, matrix} = this._s;
        const now = paint ? c.getTransform() : null;
        if (!paint || same(now, matrix)) {
            c[what]();
            return;
        }
        const width = c.lineWidth, size = m => Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
        c.setTransform(matrix);
        c.lineWidth = width * size(now) / size(matrix);
        c[what]();
        c.lineWidth = width;
        c.setTransform(now);
    }

    fillPreserve() {
        this._paint('fill');
    }

    fill() {
        this._paint('fill');
        this._done();
    }

    stroke() {
        this._paint('stroke');
        this._done();
    }

    paint() {
        this.paintWithAlpha(1);
    }

    // Everywhere, or as far as the clip goes
    paintWithAlpha(alpha) {
        const c = this._c, {image, matrix, operator} = this._s, {width, height} = c.canvas;
        c.save();
        c.globalAlpha *= Math.min(1, Math.max(0, alpha));
        if (image && operator !== 'clear') {
            c.setTransform(matrix);
            c.drawImage(image.canvas, image.x, image.y);
        } else {
            c.setTransform(IDENTITY);
            c.beginPath();
            c.rect(0, 0, width, height);
            if (matrix)
                c.setTransform(matrix);
            if (operator === 'clear')
                c.clearRect(0, 0, width, height);
            else
                c.fill();
        }
        c.restore();
        this._done();
    }

    // ---- Groups: painted elsewhere first, then used like a picture ----

    pushGroup() {
        const outer = this._c, {width, height} = outer.canvas;
        const canvas = groups[this._outer.length] ??= document.createElement('canvas');
        canvas.width = width;           // also clears it
        canvas.height = height;
        const c = canvas.getContext('2d');
        c.setTransform(outer.getTransform());
        for (const key of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin'])
            c[key] = outer[key];
        c.setLineDash(outer.getLineDash());
        this._outer.push([outer, {...this._s}, this._stack]);
        this._stack = [];
        this._c = c;
        this._done();
    }

    popGroupToSource() {
        const {canvas} = this._c;
        [this._c, this._s, this._stack] = this._outer.pop();
        Object.assign(this._s, {paint: null, image: {canvas, x: 0, y: 0}, matrix: IDENTITY});
        this._done();
    }

    // ---- Lines ----

    setLineWidth(w) {
        this._c.lineWidth = w;
    }

    setLineCap(cap) {
        this._c.lineCap = CAPS[cap];
    }

    setLineJoin(join) {
        this._c.lineJoin = JOINS[join];
    }

    setDash(dashes, offset) {
        this._c.setLineDash(dashes.map(d => Math.max(0, d)));
        this._c.lineDashOffset = offset;
    }
}

export default {
    Context, ImageSurface, LinearGradient, RadialGradient,
    Format: {ARGB32: 0},
    Operator: {CLEAR: 'clear', OVER: 'over', ATOP: 'atop'},
};
