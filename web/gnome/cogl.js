// SPDX-License-Identifier: GPL-2.0-or-later
// Stands in for Cogl.
export default {
    Color: class {
        constructor(channels) {
            Object.assign(this, channels);
        }
    },
    PixelFormat: {RGBA_8888: 0, RGBA_8888_PRE: 1},
};
