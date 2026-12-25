#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-2.0-or-later
# Packs the browser game as an extension that shows it on every new tab:
# dist/newtab-firefox and dist/newtab-chrome, and a zip of each.
import json
import re
import shutil
import subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
dist = here.parent / 'dist'
subprocess.run([here.parent / 'web/build.sh'], check=True, stdout=subprocess.DEVNULL)

# Extensions may not have scripts inside a page, and the import map is one, so
# write the real paths into the files instead.
page = (dist / 'web/index.html').read_text()
paths = json.loads(re.search(r'<script type="importmap">(.*?)</script>', page, re.S)[1])['imports']


def resolve(text, folder):
    def path(match):
        name = match[2]
        for key, target in paths.items():
            if name == key or (key.endswith('/') and name.startswith(key)):
                target = (target + name[len(key):]).removeprefix('./')
                return f"{match[1]}'{'../' if folder else './'}{target}'"
        return match[0]
    return re.sub(r"(\bfrom )'([^']+)'", path, text)


page = re.sub(r'<!-- The game itself.*?-->\n|<script type="importmap">.*?</script>\n', '', page, flags=re.S)
page = re.sub(r'<link rel="(manifest|apple-touch-icon)".*?>\n', '', page)
page = re.sub(r' onerror="[^"]*"', '', page)

for browser in ('firefox', 'chrome'):
    out = dist / f'newtab-{browser}'
    shutil.rmtree(out, ignore_errors=True)
    shutil.copytree(dist / 'web', out)
    shutil.copytree(here / 'icons', out / 'icons')
    for unused in ['sw.js', 'manifest.webmanifest', *out.glob('art/*.png')]:     # only for a website
        (out / unused).unlink()
    (out / 'index.html').write_text(page)
    for file in out.rglob('*.js'):
        file.write_text(resolve(file.read_text(), file.parent != out))
    manifest = json.loads((here / 'manifest.json').read_text())
    if browser == 'firefox':
        manifest['browser_specific_settings'] = {'gecko': {
            'id': 'snow-desktop@fjord',
            'strict_min_version': '140.0',
            'data_collection_permissions': {'required': ['none']},
        }}
    else:
        manifest['minimum_chrome_version'] = '110'
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=4) + '\n')
    print(shutil.make_archive(str(out), 'zip', out))
