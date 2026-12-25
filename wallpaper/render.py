#!/usr/bin/python3
# SPDX-License-Identifier: GPL-2.0-or-later
"""Draws the Norwegian fjord wallpaper for Snow Desktop: render.py out.png [seed] [--boat]

--aurora=NAME  other colours for the northern lights: see AURORAS
--over=x.png   write only what differs from x.png, transparent elsewhere
--ridge        also print the skyline as JSON, every 8 pixels
"""
import json
import sys
import cairo
import numpy as np
from PIL import Image, ImageFilter

W, H = 2880, 1800
WATER = 1235                      # far shoreline
rng = np.random.default_rng(next((int(a) for a in sys.argv[2:] if a.isdigit()), 7))
yy = np.arange(H)[:, None]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))


def smooth_noise(n, step, amp):
    k = n // step + 3
    f = np.arange(n) / step
    i = f.astype(int)
    t = f - i
    t = t * t * (3 - 2 * t)
    v = rng.uniform(-1, 1, k)
    return amp * (v[i] * (1 - t) + v[i + 1] * t)


def blur(a, r):
    im = Image.fromarray((np.clip(a, 0, 1) * 65535 / 257).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(float) / 255


class Layer:
    """A transparent cairo layer that is composited onto the numpy image."""
    def __init__(self):
        self.s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        self.c = cairo.Context(self.s)

    def onto(self, img):
        self.s.flush()
        a = np.ndarray((H, W, 4), np.uint8, self.s.get_data()).astype(float) / 255
        return img * (1 - a[..., 3:]) + a[..., 2::-1]


def poly(c, pts, fill):
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.close_path()
    if isinstance(fill, cairo.Pattern):
        c.set_source(fill)
    else:
        c.set_source_rgba(*fill)
    c.fill()


def vgrad(y0, y1, *stops):
    g = cairo.LinearGradient(0, y0, 0, y1)
    for i, (h, *a) in enumerate(stops):
        g.add_color_stop_rgba(i / (len(stops) - 1), *rgb(h), a[0] if a else 1)
    return g


# ---- Sky ----
def sky():
    stops = [(0, '#04060c'), (380, '#070b14'), (760, '#0d1722'), (1040, '#172833'), (WATER, '#263d44')]
    img = np.zeros((H, W, 3))
    for k in range(3):
        img[..., k] = np.interp(yy, [s[0] for s in stops], [rgb(s[1])[k] for s in stops])
    l = Layer()
    for _ in range(520):
        x, y = rng.uniform(0, W), rng.uniform(0, 1) ** 1.4 * 900
        r = rng.choice([1.1, 1.5, 2.0, 2.8], p=[.45, .33, .17, .05])
        l.c.set_source_rgba(0.9, 0.95, 1, rng.uniform(.3, .9) * (1 - y / 1100))
        l.c.arc(x, y, r, 0, 7)
        l.c.fill()
    return l.onto(img)


# Three colours each, from the lower edge of the curtains upwards
AURORAS = {
    'rose': ([1.0, .34, .60], [.72, .30, .95], [.34, .36, 1.0]),
    'ice': ([.42, .90, 1.0], [.26, .55, 1.0], [.42, .36, .95]),
    'violet': ([.74, .42, 1.0], [.50, .28, .98], [.95, .34, .78]),
    'ember': ([1.0, .52, .22], [.96, .24, .26], [.62, .14, .42]),
    'gold': ([1.0, .84, .36], [.98, .60, .24], [.80, .30, .40]),
    'rainbow': ([.36, 1.0, .50], [1.0, .74, .26], [1.0, .26, .62]),
}


def aurora(img):
    curtains = [
        # x start, x end, base y, wave amplitude, fold, ray length, strength
        (-250, 2350, 560, 120, 74, 420, 1.25),
        (700, 3200, 400, 90, 66, 320, 0.8),
        (1500, 3250, 690, 60, 44, 270, 0.55),
    ]
    total = np.zeros((H, W, 3))
    green, teal, violet = np.array([.30, 1.0, .62]), np.array([.18, .75, .80]), np.array([.62, .32, .92])
    name = next((a[9:] for a in sys.argv if a.startswith('--aurora=')), None)
    if name:
        green, teal, violet = (np.array(c) for c in AURORAS[name])
    for x0, x1, base, amp, fold, length, strength in curtains:
        n = 9000
        t = np.linspace(0, 1, n)
        ph = rng.uniform(0, 6.28, 5)
        px = x0 + (x1 - x0) * t + fold * np.sin(t * 13 + ph[0]) + fold * .5 * np.sin(t * 27 + ph[1])
        py = base + amp * np.sin(t * 6.5 + ph[2]) + amp * .4 * np.sin(t * 15 + ph[3]) - 130 * t
        ray = 1 + smooth_noise(n, 55, .28) + smooth_noise(n, 19, .13)
        power = np.clip(.62 + smooth_noise(n, 900, .45), .12, 1.2) * np.sin(np.pi * t) ** .5
        light, tint = np.zeros((H, W)), np.zeros((H, W))
        for i in range(n):
            x = int(px[i])
            if not 0 <= x < W:
                continue
            up = (py[i] - yy[:, 0]) / (length * ray[i])
            v = np.where(up >= 0, np.exp(-2.6 * np.maximum(up, 0)), np.exp(np.minimum(up, 0) * 26))
            v *= power[i] * ray[i]
            light[:, x] += v
            tint[:, x] += v * np.clip(up, 0, 1.4)
        light *= (x1 - x0) / n
        tint *= (x1 - x0) / n
        # Soften across the rays, but keep them visible
        for a in (light, tint):
            k = np.hanning(25)
            k /= k.sum()
            a[:] = np.apply_along_axis(np.convolve, 1, a, k, 'same')
        q = np.clip(tint / np.maximum(light, 1e-4), 0, 1.2)[..., None]
        col = np.where(q < .45, green + (teal - green) * q / .45,
                       teal + (violet - teal) * np.clip((q - .45) / .5, 0, 1))
        total += (1 - np.exp(-light * strength * .8))[..., None] * col
    glow = blur(np.clip(total * .8, 0, 1), 70)
    out = 1 - (1 - img) * (1 - np.clip(total * .74, 0, .95)) * (1 - glow * .42)
    return out


# ---- Mountains ----
def jag(p, q, rough, depth):
    """Midpoint displacement between two points."""
    if depth == 0:
        return [p]
    m = ((p[0] + q[0]) / 2 + rng.uniform(-.12, .12) * abs(q[0] - p[0]),
         (p[1] + q[1]) / 2 + rng.uniform(-1, 1) * rough)
    return jag(p, m, rough * .52, depth - 1) + jag(m, q, rough * .52, depth - 1)


def mountain(c, x, top, left, right, bottom, cols, snow, rough=34):
    """A faceted peak: lit on the left, shaded on the right, snow on top."""
    lit, dark, snow_lit, snow_dark = cols
    a = jag((x - left, bottom), (x, top), rough, 5)
    b = jag((x, top), (x + right, bottom), rough, 5) + [(x + right, bottom)]
    h = bottom - top
    spine = [(x, top)]
    side = 1
    for f in (.1, .2, .33, .47, .62, .8, 1):
        side = -side
        spine.append((x + side * rng.uniform(.03, .085) * h * (0.6 + f) + .1 * f * h, top + f * h))
    poly(c, a + spine, vgrad(top, bottom, *lit))
    poly(c, b + spine[::-1], vgrad(top, bottom, *dark))

    def cut(edge, n, level):
        """Snow down to a zigzag line between the spine and an outer edge."""
        pts = []
        for i in range(n + 1):
            f = i / n
            drop = level * (1 - .30 * f) * (1.24 if i % 2 else .7) * rng.uniform(.85, 1.15)
            y = top + h * min(.97, drop)
            sx = np.interp(y, [p[1] for p in spine], [p[0] for p in spine])
            ex = edge(y)
            pts.append((sx + (ex - sx) * f, y))
        return pts

    ea, eb = sorted(a + [(x, top)], key=lambda p: p[1]), sorted(b, key=lambda p: p[1])
    left_edge = lambda y: np.interp(y, [p[1] for p in ea], [p[0] for p in ea])
    right_edge = lambda y: np.interp(y, [p[1] for p in eb], [p[0] for p in eb])
    for edge, col, outline in ((left_edge, snow_lit, a), (right_edge, snow_dark, b)):
        zig = cut(edge, 9, snow)
        # Clip to this face so the snow follows the silhouette exactly
        c.save()
        for i, p in enumerate((outline + spine) if outline is a else (outline + spine[::-1])):
            (c.move_to if i == 0 else c.line_to)(*p)
        c.close_path()
        c.clip()
        far = x - left - 400 if outline is a else x + right + 400
        poly(c, [(x + (300 if outline is a else -300), top - 40), (x + (300 if outline is a else -300), zig[0][1])]
             + zig + [(far, zig[-1][1]), (far, top - 40)], vgrad(top, top + h * snow, *col))
        # A few gullies of snow further down
        for _ in range(6):
            y = top + h * rng.uniform(snow * .9, .82)
            sx = np.interp(y, [p[1] for p in spine], [p[0] for p in spine])
            gx = sx + (edge(y) - sx) * rng.uniform(.12, .85)
            lean = -.55 if outline is a else .55
            l = h * rng.uniform(.08, .2)
            w = l * .055
            poly(c, [(gx, y), (gx + lean * l * .45 + w, y + l * .45), (gx + lean * l, y + l),
                     (gx + lean * l * .45 - w, y + l * .45)], (*rgb(col[-1][0]), .7))
        c.restore()


def ranges(img):
    before = img
    l = Layer()
    far = ((['#1f323f'], ['#2a424b']), (['#1a2a37'], ['#263c46']), (['#48646c'], ['#3b555e']), (['#304854'], ['#2f4751']))
    for x, top, le, r in ((250, 880, 420, 400), (760, 905, 420, 380), (1330, 850, 430, 430),
                          (1850, 890, 420, 400), (2330, 860, 400, 420), (2790, 900, 400, 350)):
        mountain(l.c, x, top, le, r, WATER + 10, far, .55, 22)
    img = l.onto(img)
    img = mist(img, 1010, WATER, .42)

    l = Layer()
    mid = ((['#1a2937'], ['#22353f']), (['#0f1a26'], ['#192933']), (['#86a9a8'], ['#4d6d74']), (['#3f5869'], ['#2c4251']))
    for x, top, le, r in ((1690, 800, 390, 420), (1130, 830, 380, 360), (2700, 700, 540, 420),
                          (120, 690, 520, 520), (2200, 610, 580, 560), (610, 575, 570, 600)):
        mountain(l.c, x, top, le, r, WATER + 10, mid, .5)
    img = l.onto(img)
    if '--ridge' in sys.argv:
        changed = np.abs(img - before).max(2)[:, ::8] > .02
        # The skyline: everything below it is mountain
        print(json.dumps([int(np.argmax(changed[400:, i])) + 400 for i in range(changed.shape[1])]))
    return mist(img, 1080, WATER, .5)


def mist(img, y0, y1, a):
    m = np.clip((yy - y0) / (y1 - y0), 0, 1)[..., None] ** 1.6 * a * (yy <= y1 + 12)[..., None]
    return img * (1 - m) + np.array(rgb('#2c4a50')) * m


def summit_cross(img, x, y, h):
    """A wooden cross on the summit with a faint warm light at its foot."""
    spot(img, x, y - h * .5, h * 1.9, (1, .68, .36), .3)
    l = Layer()
    c = l.c
    for dx, col in ((1.3, '#2a1d15'), (0, '#c79a63')):      # shaded edge, lit wood
        c.set_source_rgba(*rgb(col))
        c.rectangle(x - 2 + dx, y - h, 4, h + 5)
        c.rectangle(x - h * .29 + dx, y - h * .76, h * .58, 4)
        c.fill()
    poly(c, [(x - 7, y + 4), (x, y - 3), (x + 5, y + 2), (x, y + 6)], (*rgb('#86a9a8'), 1))
    img = l.onto(img)
    spot(img, x - 5, y - 2, 24, (1, .74, .4), .6)           # small lantern
    spot(img, x - 5, y - 2, 6, (1, .95, .8), 1)
    return img


# ---- Shore, pines and cabins ----
def pine(c, x, y, h, col, snow=None):
    for i in range(4):
        w = h * (.25 - i * .048)
        b = y - h * (.1 + i * .2)
        poly(c, [(x, b - h * .38), (x + w, b), (x, b - h * .03), (x - w, b)], (*rgb(col), 1))
        if snow:
            poly(c, [(x, b - h * .38), (x - w, b), (x - w * .5, b - h * .07), (x - w * .15, b - h * .16)], (*rgb(snow), .8))
    c.set_source_rgba(*rgb(col))
    c.rectangle(x - h * .018, y - h * .12, h * .036, h * .13)
    c.fill()


def cabin(c, x, y, w, wall='#8e252e', side='#581620'):
    """y is the waterline or ground under the cabin's stilts."""
    h, d = w * .52, w * .38
    base = y - w * .16
    c.set_source_rgba(*rgb('#2b2338'))
    for f in (.05, .35, .65, .95, 1.33):
        c.rectangle(x + w * f - w * .014, base, w * .028, w * .17)
    c.fill()
    poly(c, [(x + w, base), (x + w + d, base), (x + w + d, base - h), (x + w + d / 2, base - h * 1.62), (x + w, base - h)], (*rgb(side), 1))
    c.set_source_rgba(*rgb(wall))
    c.rectangle(x, base - h, w, h)
    c.fill()
    c.set_source_rgba(*rgb('#7f1d2a'), .5)
    for i in range(1, 12):
        c.rectangle(x + w * i / 12, base - h, w * .008, h)
    c.fill()
    # Snowy roof
    poly(c, [(x - w * .05, base - h * .93), (x + d / 2 - w * .03, base - h * 1.7), (x + w + d / 2, base - h * 1.7), (x + w + w * .03, base - h * .93)],
         vgrad(base - h * 1.7, base - h * .9, ('#7f97a3',), ('#566f80',)))
    c.set_line_width(w * .045)
    c.set_source_rgba(*rgb('#6d8693'))
    c.move_to(x + w + d / 2, base - h * 1.67)
    c.line_to(x + w + d * 1.08, base - h * .9)
    c.stroke()
    c.set_source_rgba(*rgb('#54354a'))
    c.rectangle(x + w * .3, base - h * 1.98, w * .09, h * .5)
    c.fill()
    c.set_source_rgba(*rgb('#8299a4'))
    c.rectangle(x + w * .285, base - h * 2.03, w * .12, h * .1)
    c.fill()
    lamps = []
    for f, ww in ((.12, .17), (.42, .17), (.72, .17), (1 + d / w * .5 - .055, .11)):
        wx, wy, wh = x + w * f, base - h * .72, h * .4
        c.set_source_rgba(.72, .68, .66, 1)
        c.rectangle(wx - w * .015, wy - w * .015, w * ww + w * .03, wh + w * .03)
        c.fill()
        c.set_source(vgrad(wy, wy + wh, ('#ffe9a3',), ('#ffb84f',)))
        c.rectangle(wx, wy, w * ww, wh)
        c.fill()
        c.set_source_rgba(1, 1, 1, .85)
        c.rectangle(wx + w * ww / 2 - w * .006, wy, w * .012, wh)
        c.rectangle(wx, wy + wh * .45, w * ww, w * .012)
        c.fill()
        lamps.append((wx + w * ww / 2, wy + wh / 2, w * .55))
    return lamps


def glow(img, lamps, a=.5):
    for x, y, r in lamps:
        x0, x1, y0, y1 = int(max(0, x - r)), int(min(W, x + r)), int(max(0, y - r)), int(min(H, y + r))
        gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
        g = np.clip(1 - np.hypot(gx - x, gy - y) / r, 0, 1)[..., None] ** 2.2 * a
        img[y0:y1, x0:x1] = 1 - (1 - img[y0:y1, x0:x1]) * (1 - g * np.array([1, .68, .3]))
    return img


def spot(img, x, y, rad, col, a, flat=1):
    """Adds a soft round (or flattened) light."""
    ry = rad * flat
    x0, x1, y0, y1 = int(max(0, x - rad)), int(min(W, x + rad)), int(max(0, y - ry)), int(min(H, y + ry))
    gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
    g = np.clip(1 - np.hypot((gx - x) / rad, (gy - y) / ry), 0, 1)
    img[y0:y1, x0:x1] = 1 - (1 - img[y0:y1, x0:x1]) * (1 - g[..., None] ** 2 * a * np.array(col))


def village_tree(img, x, y, h):
    """A big snow-laden spruce on the village square, lit with warm white lights."""
    own = np.random.default_rng(24)             # leaves the rest of the picture as it is
    u = own.uniform

    # The square: a low bank of snow, lit from the tree
    l = Layer()
    c = l.c
    bank = [(x + d, y + 4 - 17 * np.exp(-(d / 105) ** 4)) for d in range(-190, 191, 5)]
    poly(c, bank, vgrad(y - 14, y + 4, ('#74848a',), ('#3a4f5b',)))
    img = l.onto(img)
    y -= 11
    spot(img, x, y - h * .42, h * .8, (1, .62, .28), .26)

    l = Layer()
    c = l.c
    c.set_source_rgba(*rgb('#21160f'))
    c.rectangle(x - 5, y - h * .1, 10, h * .1 + 2)
    c.fill()
    # Boughs from the bottom up, each a drooping, ragged fan with its own reach
    levels = 15
    reach = lambda f: h * .235 * (1 - f) ** .86 + 3
    for k in range(levels):
        f = k / levels
        by = y - h * (.075 + .87 * f)
        for side in (-1, 1):
            w = reach(f) * u(.8, 1.16)
            droop = h * .05 * (1 - f * .6) * u(.75, 1.25)
            tip = (x + side * w, by + droop)
            under = [tip]
            n = 6
            for q in range(1, n):
                g = 1 - q / n
                under.append((x + side * w * (g + .05), by + droop * g * .9 + h * .021 * (1 - f * .5)))
                under.append((x + side * w * (g - .04), by + droop * g * .55))
            shape = [(x - side * 2, by - h * .085)] + \
                    [(x + side * w * t, by - h * .085 + (droop + h * .085) * t ** .72) for t in (.2, .45, .7, .88)] + \
                    under + [(x - side * 2, by + h * .012)]
            poly(c, shape, (*rgb('#0f2a22' if side < 0 else '#0a1f1c'), 1))
            # Snow lying along the top of the bough
            upper = [(x + side * w * t, by - h * .085 + (droop + h * .085) * t ** .72) for t in (.34, .5, .66, .82, 1)]
            thick = h * .017 * (1 - f * .45)
            lower = [(px - side * 1.5, py + thick * m * u(.8, 1.3)) for (px, py), m in zip(upper, (.3, 1.1, .8, 1.2, .1))]
            poly(c, upper + lower[::-1], (*rgb('#8fa3a4' if side < 0 else '#5b727b'), .95))
    poly(c, [(x - 4, y - h * .93), (x, y - h * 1.03), (x + 4, y - h * .93)], (*rgb('#0f2a22'), 1))
    img = l.onto(img)

    # One long string of lights wound around the tree; only its front shows
    turns = 8.5
    for t in np.linspace(0, 1, 210):
        a = t * turns * 2 * np.pi
        if np.cos(a) < -.1:
            continue
        f = t ** .85 * .95
        px = x + np.sin(a) * reach(f) * .86 + u(-1.6, 1.6)
        py = y - h * (.1 + .87 * f) + h * .034 * (1 - f) * (1 + .5 * np.cos(a)) + u(-1.5, 1.5)
        b = u(.6, 1)
        spot(img, px, py, 13 * b, (1, .66, .28), .55)
        spot(img, px, py, 4.2 * b, (1, .93, .74), 1)

    # A simple shining star with four long rays
    top = y - h * 1.05
    spot(img, x, top, 46, (1, .78, .42), .8)
    l = Layer()
    c = l.c
    for ln, wd, turn in ((19, 3.4, 0), (10, 2.8, np.pi / 4)):
        for k in range(4):
            a = turn + k * np.pi / 2
            m = ln * (1.25 if turn == 0 and k == 1 else 1)
            ca, sa = np.cos(a), np.sin(a)
            poly(c, [(x + ca * m, top + sa * m), (x - sa * wd, top + ca * wd), (x + sa * wd, top - ca * wd)],
                 (1, .95, .8, 1))
    img = l.onto(img)
    spot(img, x, y + 4, h * .62, (1, .64, .3), .5, .11)
    return img


def light_string(img, p, q, sag, n):
    """A sagging string of small warm bulbs between two points."""
    l = Layer()
    pts = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n)]
    l.c.set_source_rgba(.1, .08, .08, .9)
    l.c.set_line_width(1.6)
    for k, a in enumerate(pts):
        (l.c.move_to if k == 0 else l.c.line_to)(*a)
    l.c.stroke()
    img = l.onto(img)
    for a in pts[1:-1]:
        spot(img, *a, 15, (1, .72, .34), .7)
        spot(img, *a, 4.5, (1, .95, .8), 1)
    return img


def smoke(c, x, y, s):
    for i in range(16):
        f = i / 15
        c.set_source_rgba(.6, .68, .72, .1 * (1 - f))
        c.arc(x + s * (.9 * f * f + .1 * np.sin(f * 9)), y - s * 1.5 * f, s * (.05 + .16 * f), 0, 7)
        c.fill()


def shore(img):
    l = Layer()
    c = l.c
    xs = np.arange(0, W + 20, 20)
    for off, col, edge, seed in ((0, '', '#4c6770', 34), (1, '', '#5d7a83', 20)):
        lift = np.interp(xs, [0, 420, 900, 1300, 1700, 2150, 2550, 2880],
                         [120, 84, 26, 6, 10, 46, 92, 128] if off == 0 else [74, 40, 8, 2, 4, 30, 38, 66])
        lift = lift + np.abs(smooth_noise(len(xs), 7, seed * .5)) * (lift > 12)
        top = [(x, WATER - v) for x, v in zip(xs, lift)]
        if off == 0:
            for _ in range(190):
                x = rng.uniform(0, W)
                v = np.interp(x, xs, lift)
                if v > 24:
                    pine(c, x, WATER - v + 8, rng.uniform(34, 66), '#0b1720', '#2c434c')
        poly(c, top + [(W + 20, WATER + 3), (0, WATER + 3)], vgrad(WATER - 120, WATER, (edge,), ('#2f4654',)))
    for _ in range(46):
        x = rng.choice([rng.uniform(0, 520), rng.uniform(2560, W)])
        pine(c, x, WATER - rng.uniform(6, 26), rng.uniform(62, 104), '#08131b', '#3a545d')
    img = l.onto(img)
    l = Layer()
    lamps = []
    for x, w, wall, side in ((1772, 98, '#a06c2b', '#68451b'), (2112, 108, '#8e252e', '#581620'),
                             (2300, 90, '#7d8a86', '#4c5957'), (2440, 112, '#8e252e', '#581620'),
                             (800, 86, '#8e252e', '#581620')):
        lamps += cabin(l.c, x, WATER + 2, w, wall, side)
        smoke(l.c, x + w * .345, WATER + 2 - w * .16 - w * 1.05, w)
    img = l.onto(img)
    for x, y, _ in lamps:                       # window light on the snow
        spot(img, x, WATER - 2, 120, (1, .66, .32), .22, .2)
    img = glow(img, lamps, .62)
    img = village_tree(img, 2000, WATER, 218)
    # Strings of lights from the tree to the roofs around the square
    img = light_string(img, (1975, WATER - 128), (1890, WATER - 90), 16, 8)
    img = light_string(img, (2025, WATER - 128), (2140, WATER - 100), 18, 10)
    return light_string(img, (2262, WATER - 72), (2306, WATER - 62), 8, 5)


# ---- Fjord: the scene above mirrored with ripples ----
def fjord(img):
    out = img.copy()
    n = H - WATER
    for i in range(n):
        f = i / n
        src = WATER - 1 - int(i * 1.55 + 2.2 * np.sin(i * .55) * (1 + 2 * f))
        row = img[np.clip(src, 0, H - 1)]
        shift = int(round((3 + 13 * f) * np.sin(i * .33 + 2.2 * np.sin(i * .071))))
        row = np.roll(row, shift, 0)
        out[WATER + i] = row * (.80 - .16 * f) + np.array(rgb('#070f18')) * (.17 + .16 * f)
    k = np.ones(9) / 9                       # smear sideways like calm water
    w = out[WATER:]
    for ch in range(3):
        w[..., ch] = np.apply_along_axis(np.convolve, 1, np.pad(w[..., ch], ((0, 0), (4, 4)), 'edge'), k, 'valid')
    l = Layer()
    for _ in range(150):
        y = WATER + 6 + rng.uniform(0, 1) ** 1.5 * 330
        s = (y - WATER) / 330
        w = rng.uniform(40, 170) * (.4 + s)
        l.c.set_source_rgba(.5, .75, .74, rng.uniform(.04, .15))
        l.c.save()
        l.c.translate(rng.uniform(0, W), y)
        l.c.scale(w, 1 + 1.3 * s)
        l.c.arc(0, 0, 1, 0, 7)
        l.c.restore()
        l.c.fill()
    return l.onto(out)


# ---- An angler in a wooden rowing boat ----
def boat_shape(c):
    """Drawn around (0, 0) = middle of the boat at the waterline, 1 unit = 1 px."""
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_join(cairo.LINE_JOIN_ROUND)

    def stroke(col, w, *pts):
        c.set_source_rgba(*rgb(col))
        c.set_line_width(w)
        for i, q in enumerate(pts):
            (c.move_to if i == 0 else c.line_to)(*q)
        c.stroke()

    def blob(col, x, y, rx, ry, rot=0):
        c.save()
        c.translate(x, y)
        c.rotate(rot)
        c.scale(rx, ry)
        c.arc(0, 0, 1, 0, 7)
        c.restore()
        c.set_source_rgba(*rgb(col))
        c.fill()

    # Lantern on a pole at the stern
    stroke('#3b2a1e', 3.4, (-84, -22), (-86, -84), (-74, -88))
    stroke('#2a2020', 1.6, (-74, -88), (-74, -80))
    poly(c, [(-80, -80), (-68, -80), (-66, -62), (-82, -62)], (1, .82, .45, 1))
    stroke('#2a2020', 2, (-80, -80), (-68, -80), (-66, -62), (-82, -62), (-80, -80))

    # A cat waiting for its share
    blob('#a8683a', -45, -31, 8, 12)
    blob('#a8683a', -42, -46, 6.6, 6)
    poly(c, [(-48, -49), (-46.5, -56.5), (-42.5, -51)], (*rgb('#a8683a'), 1))
    poly(c, [(-41.5, -51), (-37.5, -56.5), (-36.5, -48)], (*rgb('#a8683a'), 1))
    stroke('#a8683a', 3.2, (-51, -24), (-59, -27), (-61, -36))
    for ex in (-43.8, -39.6):
        blob('#1a1512', ex, -46.5, 1.1, 1.3)

    # Angler: trousers, jumper, arms, head and woolly hat
    stroke('#26303b', 11, (6, -28), (27, -31), (32, -14))
    poly(c, [(-7, -24), (-7, -52), (-1, -65), (11, -66), (18, -56), (17, -24)], (*rgb('#2f5063'), 1))
    c.set_source_rgba(*rgb('#c4cdca'))
    for k in range(5):                          # knitted pattern
        c.arc(-4 + k * 4.8, -51, 1.3, 0, 7)
        c.fill()
    stroke('#b9c4c2', 1.4, (-7, -46.5), (17, -46.5))
    blob('#c99a78', 7, -74, 8.6, 9.4)
    blob('#c99a78', 15.5, -73, 2.6, 2.2)
    poly(c, [(0, -73), (3, -62), (11, -60), (16, -68), (10, -70)], (*rgb('#a8a49c'), 1))   # beard
    blob('#15151a', 11.5, -76, 1.1, 1.3)
    poly(c, [(-2.5, -78), (-1.5, -89), (6, -94), (14, -88), (16.5, -79)], (*rgb('#8e252e'), 1))
    stroke('#c4cdca', 4.4, (-1.5, -79), (15.5, -80))
    blob('#c4cdca', 6, -95, 3.8, 3.8)
    # Rod, bending a little, and its line
    c.set_source_rgba(*rgb('#6b4a2c'))
    c.set_line_width(2.6)
    c.move_to(26, -42)
    c.curve_to(75, -78, 118, -98, 150, -92)
    c.stroke()
    c.set_source_rgba(.75, .85, .86, .6)
    c.set_line_width(1.1)
    c.move_to(150, -92)
    c.curve_to(153, -60, 154, -30, 154, 5)
    c.stroke()
    stroke('#274455', 8, (4, -57), (15, -43), (31, -46))
    blob('#c99a78', 33, -47, 4, 3.6)

    # Hull with upswept ends, plank by plank
    def rim(t, sink):
        return 100 * t * (1 - .12 * sink), -22 - 22 * abs(t) ** 3.2 + sink * (25 + 20 * abs(t) ** 3.2)
    ts = np.linspace(-1, 1, 41)
    for k, col in enumerate(('#6e4a2d', '#5c3c25', '#4a2f1e', '#38241a')):
        a, b = k / 4, (k + 1) / 4
        poly(c, [rim(t, a) for t in ts] + [rim(t, b) for t in ts[::-1]], (*rgb(col), 1))
        stroke('#2a1a12', 1.1, *[rim(t, b) for t in ts])
    stroke('#a37a4c', 3.6, *[rim(t, 0) for t in ts])
    # Oar resting on the rim
    stroke('#8a6640', 3.4, (-18, -27), (-62, -4))
    poly(c, [(-58, -9), (-80, 0), (-78, 5), (-56, -3)], (*rgb('#8a6640'), 1))


def boat(img, x, y, size):
    l = Layer()
    l.c.translate(x, y)
    l.c.scale(size, size)
    boat_shape(l.c)
    l.s.flush()
    a = np.ndarray((H, W, 4), np.uint8, l.s.get_data()).astype(float) / 255
    # Mirror image, broken up by the ripples and fading with distance
    for i in range(int(112 * size)):
        row = np.roll(a[y - 1 - int(i * 1.05)], int(round((1.5 + i * .05) * np.sin(i * .42 + 1.7 * np.sin(i * .11)))), 0)
        k = .62 * (1 - i / (125 * size))
        img[y + i] = img[y + i] * (1 - row[:, 3:] * k) + row[:, 2::-1] * k * .72
    # Lantern light on the water, in ever thinner streaks
    lx = x - 74 * size
    for i in range(13):
        spot(img, lx + 3 * np.sin(i * 2.1), y + (8 + i * 11) * size, (44 - i * 1.8) * size, (1, .66, .3), .55 * (1 - i / 14), .09)
    r2 = Layer()
    c = r2.c
    for rad, al in ((9, .5), (20, .32), (34, .18)):     # rings around the line
        c.save()
        c.translate(x + 154 * size, y + 5 * size)
        c.scale(1, .24)
        c.arc(0, 0, rad * size, 0, 7)
        c.restore()
        c.set_source_rgba(.62, .82, .82, al)
        c.set_line_width(1.6)
        c.stroke()
    for sgn in (-1, 1):                                 # gentle wash along the hull
        c.set_source_rgba(.62, .82, .82, .3)
        c.move_to(x + sgn * 20 * size, y + 5 * size)
        c.curve_to(x + sgn * 60 * size, y + 6 * size, x + sgn * 95 * size, y + 3 * size, x + sgn * 122 * size, y + 5 * size)
        c.stroke()
    img = l.onto(r2.onto(img))
    spot(img, lx, y - 71 * size, 120 * size, (1, .66, .3), .42)
    spot(img, lx, y - 71 * size, 26 * size, (1, .85, .55), .8)
    return img


# ---- Foreground hills: calm mid-blue, so white snowmen stand out ----
def foreground(img):
    xs = np.arange(0, W + 10, 10)
    l = Layer()
    c = l.c
    layers = (
        ([1375, 1420, 1500, 1545, 1560, 1545, 1500, 1435, 1400], '#3d5464', '#22333f', 0),
        ([1530, 1560, 1600, 1610, 1590, 1600, 1625, 1600, 1560], '#33485a', '#16222e', 1),
    )
    for ys, hi, lo, n in layers:
        kx = np.linspace(0, W, len(ys))
        # Smooth curve through the control points
        y = np.interp(xs, kx, ys)
        k = np.hanning(61)
        y = np.convolve(np.pad(y, 30, 'edge'), k / k.sum(), 'valid')
        if n == 0:
            for x, h in ((60, 235), (175, 180), (290, 205), (385, 130), (470, 95),
                         (2830, 240), (2730, 185), (2640, 150), (2560, 110), (2480, 80)):
                gy = np.interp(x, xs, y) + 12
                pine(c, x, gy, h, '#07121a', '#34505a')
        top = list(zip(xs, y))
        poly(c, top + [(W, H), (0, H)], vgrad(min(y), min(y) + 330, (hi,), (lo,)))
        c.set_line_width(5)
        c.set_source_rgba(.55, .72, .75, .38)
        for i, p in enumerate(top):
            (c.move_to if i == 0 else c.line_to)(*p)
        c.stroke()
        # Soft drifts
        for _ in range(9):
            x, w = rng.uniform(0, W), rng.uniform(240, 560)
            gy = np.interp(x, xs, y) + rng.uniform(40, 150)
            c.save()
            c.translate(x, gy)
            c.scale(w, rng.uniform(12, 26))
            g = cairo.RadialGradient(0, 0, 0, 0, 0, 1)
            g.add_color_stop_rgba(0, .5, .68, .74, .16)
            g.add_color_stop_rgba(1, .5, .68, .74, 0)
            c.set_source(g)
            c.arc(0, 0, 1, 0, 7)
            c.fill()
            c.restore()
    return l.onto(img)


img = aurora(sky())
img = ranges(img)
img = summit_cross(img, 610, 577, 44)
img = shore(img)
img = fjord(img)
if '--boat' in sys.argv:            # Snow Desktop has a live boat instead
    img = boat(img, 985, 1392, 1.0)
img = foreground(img)
img += rng.uniform(-.5, .5, (H, W, 1)) / 128        # hides colour banding
img = (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)
over = next((a[7:] for a in sys.argv if a.startswith('--over=')), None)
if over:
    old = np.asarray(Image.open(over).convert('RGB'))
    alpha = np.clip((np.abs(img.astype(int) - old).max(2) - 2) * 64, 0, 255).astype(np.uint8)
    img = np.dstack([np.where(alpha[..., None] > 0, img, 0), alpha]).astype(np.uint8)
Image.fromarray(img).save(sys.argv[1], optimize=True)
