#!/bin/sh
# SPDX-License-Identifier: GPL-2.0-or-later
# Packs the extension into dist/, ready for "gnome-extensions install".
set -e
cd "$(dirname "$0")"
mkdir -p dist
set -- --extra-source=../LICENSE --extra-source=art --extra-source=wallpaper
for file in snow-desktop@fjord/*.js; do
    case "$file" in
        */extension.js|*/prefs.js) ;;       # always included
        *) set -- "$@" "--extra-source=$(basename "$file")" ;;
    esac
done
gnome-extensions pack --force --out-dir=dist "$@" snow-desktop@fjord
ls -lh dist
