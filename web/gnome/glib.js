// SPDX-License-Identifier: GPL-2.0-or-later
// Stands in for GLib: time, and doing things a little later.
export default {
    PRIORITY_DEFAULT: 0,
    PRIORITY_DEFAULT_IDLE: 200,
    SOURCE_REMOVE: false,
    Bytes: class {
        constructor(data) {
            this.data = data;
        }
    },
    get_monotonic_time: () => performance.now() * 1000,
    idle_add: (_priority, callback) => setTimeout(callback, 0),
    source_remove: id => clearTimeout(id),
};
