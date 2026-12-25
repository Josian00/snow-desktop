// SPDX-License-Identifier: GPL-2.0-or-later
// Falling snow: one actor for each layer paints all of its flakes, which is
// much lighter than an actor for each flake.
import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';

const SHADES = 4;       // how many different opacities there are

export const Flurry = GObject.registerClass(
class SnowDesktopFlurry extends Clutter.Actor {
    // shades: opacities from 0 to 255
    setup(content, shades) {
        this._content = content;
        // Colours are premultiplied
        this._groups = shades.map(v => ({
            colour: new Cogl.Color({red: v, green: v, blue: v, alpha: v}), boxes: [],
        }));
        return this;
    }

    // Returns the box to move the flake with.
    addFlake(size, shade) {
        const box = new Clutter.ActorBox({x1: 0, y1: 0, x2: size, y2: size});
        this._groups[shade].boxes.push(box);
        return box;
    }

    // Texture nodes are made for every frame; Clutter can't use them twice.
    vfunc_paint_node(root) {
        const texture = this._content?.get_texture();
        if (!texture)
            return;
        const {LINEAR} = Clutter.ScalingFilter;
        for (const {colour, boxes} of this._groups) {
            const node = Clutter.TextureNode.new(texture, colour, LINEAR, LINEAR);
            for (const box of boxes)
                node.add_rectangle(box);
            root.add_child(node);
        }
    }
});

export {SHADES};
