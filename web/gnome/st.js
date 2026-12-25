// SPDX-License-Identifier: GPL-2.0-or-later
// Stands in for St, GNOME Shell's toolkit. In the scene its widgets are painted
// on the canvas like every other actor. In the book they become HTML elements,
// which is what element() is for.
import {Context} from './cairo.js';
import Clutter, {stage} from './clutter.js';

const FONT = "Ubuntu, 'Adwaita Sans', Cantarell, 'Segoe UI', system-ui, sans-serif";
const {START, CENTER, END} = Clutter.ActorAlign;
const ALIGN = {[START]: 'start', [CENTER]: 'center', [END]: 'end'};
const {VERTICAL} = Clutter.Orientation;

// Words that only fit a desktop: [what the game says, what to say here]
export const wording = new Map();

// Makes text in the scene larger where the whole scene is small.
export const text = {scale: 1};

// 'color: red; padding: 1px' as an object
const parse = style => Object.fromEntries((style ?? '').split(';').filter(s => s.includes(':'))
    .map(s => [s.slice(0, s.indexOf(':')).trim(), s.slice(s.indexOf(':') + 1).trim()]));

const ruler = document.createElement('canvas').getContext('2d');

class Widget extends Clutter.Actor {
    _init(props = {}) {
        this.$element = null;
        this.$style = '';
        this.$opacity = 255;
        super._init(props);
    }

    get style() {
        return this.$style;
    }

    set style(style) {
        this.$style = style;
        this.$look = null;
        this.$restyle();
    }

    get opacity() {
        return this.$opacity;
    }

    set opacity(opacity) {
        this.$opacity = opacity;
        this.$restyle();
    }

    // ---- As HTML ----

    element() {
        if (!this.$element) {
            this.$element = this.$create();
            if (this.accessible_name)
                this.$element.setAttribute('aria-label', this.accessible_name);
            for (const child of this.$children)
                this.$element.append(child.element());
            this.$restyle();
        }
        return this.$element;
    }

    $create() {
        return document.createElement('div');
    }

    $restyle() {
        if (this.$element) {
            this.$element.style.cssText = `${this.$css()};${this.$style.replace(/\bspacing:/g, 'gap:')};` +
                `${this.$fit()};opacity:${this.$opacity / 255}`;
        }
    }

    // How it lays out its children
    $css() {
        const {layout_manager: layout, $h: h} = this;
        const height = h === null ? '' : `;height:${h}px`;
        if (layout instanceof Clutter.BoxLayout)
            return `display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:${layout.spacing}px${height}`;
        return `display:grid${height}`;
    }

    // Where it sits in its parent
    $fit() {
        const {x_align: x, y_align: y, $parent: parent} = this;
        const css = ['min-width:0'];
        if (parent instanceof BoxLayout && parent.orientation !== VERTICAL) {
            if (this.x_expand)
                css.push('flex:1 1 0', x === END ? 'text-align:right' : '');
            if (y)
                css.push(`align-self:${ALIGN[y]}`);
        } else if (parent instanceof BoxLayout) {
            if (x)
                css.push(`align-self:${ALIGN[x]}`);
        } else {
            if (x)
                css.push(`justify-self:${ALIGN[x]}`);
            if (y)
                css.push(`align-self:${ALIGN[y]}`);
        }
        return css.join(';');
    }

    add_child(child) {
        super.add_child(child);
        this.$element?.append(child.element());
    }

    destroy() {
        super.destroy();
        this.$element?.remove();
    }

    // ---- On the canvas ----

    // Its style in numbers
    get look() {
        if (!this.$look) {
            const css = parse(this.$style), k = text.scale, size = parseFloat(css['font-size'] ?? 14) * k;
            const [v = 0, h = v] = (css.padding ?? '0').split(' ').map(p => parseFloat(p) * k);
            const border = css.border?.match(/^([\d.]+)px solid (.+)$/);
            this.$look = {
                v, h, line: border ? parseFloat(border[1]) : 0, lineColour: border?.[2],
                back: css['background-color'], radius: parseFloat(css['border-radius'] ?? 0) * k,
                colour: css.color ?? 'white', size,
                font: `${css['font-weight'] ?? 'normal'} ${size}px ${FONT}`,
            };
        }
        return this.$look;
    }

    $draw(ctx) {
        const {back, radius, line, lineColour} = this.look, {width: w, height: h} = this;
        if (!back)
            return;
        ctx.beginPath();
        ctx.roundRect(line / 2, line / 2, w - line, h - line, Math.min(radius, h / 2, w / 2));
        ctx.fillStyle = back;
        ctx.fill();
        if (line) {
            ctx.strokeStyle = lineColour;
            ctx.lineWidth = line;
            ctx.stroke();
        }
    }
}

class BoxLayout extends Widget {
    $css() {
        return `display:flex;flex-direction:${this.orientation === VERTICAL ? 'column' : 'row'}`;
    }

    // On the canvas: always one above the other
    get width() {
        const {h, line} = this.look;
        return this.$w ?? Math.max(0, ...this.$children.map(c => c.width)) + 2 * (h + line);
    }

    set width(w) {
        this.$w = w;
    }

    get height() {
        const {v, line} = this.look;
        return this.$h ?? this.$children.reduce((sum, c) => sum + c.height, 0) + 2 * (v + line);
    }

    set height(h) {
        this.$h = h;
    }

    $layout() {
        const {v, line} = this.look, {width} = this;
        let y = v + line;
        for (const child of this.$children) {
            child.x = (width - child.width) / 2;
            child.y = y;
            y += child.height;
        }
    }
}

class Label extends Widget {
    _init(props) {
        this.clutter_text = {};
        this.$text = '';
        super._init(props);
    }

    get text() {
        return this.$text;
    }

    set text(text) {
        this.$text = text;
        for (const [from, to] of wording)
            this.$text = this.$text.replace(from, to);
        this.$measured = null;
        if (this.$element)
            this.$element.textContent = this.$text;
    }

    $create() {
        const element = document.createElement('div');
        element.textContent = this.$text;
        return element;
    }

    $css() {
        return '';
    }

    get width() {
        if (this.$w !== null)
            return this.$w;
        if (!this.$measured) {
            ruler.font = this.look.font;
            this.$measured = Math.ceil(ruler.measureText(this.$text).width);
        }
        return this.$measured + 2 * this.look.h;
    }

    set width(w) {
        this.$w = w;
    }

    get height() {
        return this.$h ?? Math.round(this.look.size * 1.25) + 2 * this.look.v;
    }

    set height(h) {
        this.$h = h;
    }

    $draw(ctx) {
        super.$draw(ctx);
        const {font, colour, h} = this.look;
        ctx.font = font;
        ctx.fillStyle = colour;
        ctx.textBaseline = 'middle';
        ctx.fillText(this.$text, h, this.height / 2 + this.look.size * 0.04);
    }
}

class DrawingArea extends Widget {
    _init(props) {
        this.$stale = true;
        super._init(props);
    }

    queue_repaint() {
        this.$stale = true;
    }

    get_context() {
        return new Context(this.$ctx);
    }

    get_surface_size() {
        return [this.$canvas.width, this.$canvas.height];
    }

    // The picture, painted again if something has changed
    $picture(scale) {
        const w = Math.max(1, Math.ceil(this.width * scale)), h = Math.max(1, Math.ceil(this.height * scale));
        if (!this.$canvas) {
            this.$canvas = document.createElement('canvas');
            this.$ctx = this.$canvas.getContext('2d');
        }
        if (this.$stale || this.$canvas.width !== w || this.$canvas.height !== h) {
            this.$stale = false;
            this.$canvas.width = w;         // also clears it
            this.$canvas.height = h;
            this.$emit('repaint');
        }
        return this.$canvas;
    }

    $draw(ctx) {
        if (this.width > 0 && this.height > 0)
            ctx.drawImage(this.$picture(stage.scale), 0, 0, this.width, this.height);
    }

    $create() {
        return this.$picture(Math.max(1.5, devicePixelRatio));
    }

    $css() {
        return `flex:none;width:${this.width}px;height:${this.height}px`;
    }
}

class Button extends Widget {
    _init(props) {
        this.hover = false;
        super._init(props);
    }

    set label(text) {
        this.$label = text;
    }

    set_child(child) {
        this.add_child(child);
    }

    $create() {
        const button = document.createElement('button');
        button.type = 'button';
        button.disabled = !this.reactive;
        button.textContent = this.$label ?? '';
        button.onclick = () => this.$emit('clicked');
        const hover = on => () => {
            this.hover = on;
            this.$emit('notify::hover');
        };
        button.onpointerenter = hover(true);
        button.onpointerleave = hover(false);
        return button;
    }

    $css() {
        return '';
    }
}

class ScrollView extends Widget {
    _init({child, ...props}) {
        super._init(props);
        const view = this;
        this.vadjustment = {
            get value() {
                return view.$element?.scrollTop ?? 0;
            },
            set value(v) {
                if (view.$element)
                    view.$element.scrollTop = v;
            },
        };
        this.add_child(child);
    }

    $create() {
        const element = super.$create();
        element.className = 'scroll';
        return element;
    }

    $css() {
        return 'overflow-y:auto';
    }
}

const ICONS = {
    'starred-symbolic': 'M8 .9l2.2 4.6 5 .7-3.6 3.5.9 5L8 12.3l-4.5 2.4.9-5L.8 6.2l5-.7z',
    'emblem-system-symbolic': 'M6.8 0h2.4l.4 2 1.4.6L12.7 1.5l1.8 1.8L13.4 5l.6 1.4 2 .4v2.4l-2 .4-.6 1.4 1.1 1.7-1.8 1.8L11 ' +
        '13.4l-1.4.6-.4 2H6.8l-.4-2L5 13.4l-1.7 1.1-1.8-1.8L2.6 11 2 9.6l-2-.4V6.8l2-.4L2.6 5 1.5 3.3l1.8-1.8L5 ' +
        '2.6 6.4 2zM8 5.2A2.8 2.8 0 1 0 8 10.800 2.8 2.8 0 0 0 8 5.200z',
};

class Icon extends Widget {
    $create() {
        const size = this.icon_size ?? 16;
        const make = (name, attributes) => {
            const part = document.createElementNS('http://www.w3.org/2000/svg', name);
            Object.entries(attributes).forEach(([key, value]) => part.setAttribute(key, value));
            return part;
        };
        const element = document.createElement('span');
        const svg = make('svg', {viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': 'true'});
        svg.append(make('path', {fill: 'currentColor', d: ICONS[this.icon_name]}));
        element.append(svg);
        return element;
    }
}

// A picture made of pixels. Smaller copies keep it smooth when it's shown small.
class ImageContent {
    static new_with_preferred_size() {
        return new ImageContent();
    }

    set_bytes(_context, {data}, _format, w, h) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const image = new ImageData(w, h), out = image.data;
        // The colours come multiplied by the opacity; a canvas wants them without.
        for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3];
            for (let k = 0; k < 3 && a; k++)
                out[i + k] = data[i + k] * 255 / a;
            out[i + 3] = a;
        }
        canvas.getContext('2d').putImageData(image, 0, 0);
        this.$sizes = [canvas];
    }

    get_texture() {
        return this;
    }

    // The smallest copy that's still big enough
    sized(pixels) {
        let i = 0;
        while (this.$sizes[i].width >= pixels * 2 && this.$sizes[i].width > 8) {
            if (!this.$sizes[++i]) {
                const from = this.$sizes[i - 1], half = document.createElement('canvas');
                half.width = half.height = from.width / 2;
                half.getContext('2d').drawImage(from, 0, 0, half.width, half.height);
                this.$sizes.push(half);
            }
        }
        return this.$sizes[i];
    }
}

export default {Widget, BoxLayout, Label, DrawingArea, Button, ScrollView, Icon, ImageContent};
