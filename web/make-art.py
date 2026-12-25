#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-2.0-or-later
# Makes the small WebP copies in web/art/ from the pictures of the extension.
# Needs Pillow. Run it again after wallpaper/render.py.
from pathlib import Path

from PIL import Image

web = Path(__file__).resolve().parent
extension = web.parent / 'snow-desktop@fjord'

pictures = {extension / 'wallpaper/fjord-aurora.png': 'fjord'}
pictures |= {path: path.stem for path in sorted((extension / 'art').glob('aurora-*.png'))}
for path, name in pictures.items():
    target = web / 'art' / f'{name}.webp'
    Image.open(path).save(target, quality=92, method=6)
    print(f'{target.name}: {path.stat().st_size // 1024} -> {target.stat().st_size // 1024} KB')
