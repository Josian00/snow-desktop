#!/bin/sh
# SPDX-License-Identifier: GPL-2.0-or-later
# Puts everything the browser game needs into dist/web, ready for any web server.
set -e
cd "$(dirname "$0")"
out=../dist/web
rm -rf "$out"
mkdir -p "$out/game" "$out/art"
cp -r style.css main.js saves.js camera.js touch.js sw.js manifest.webmanifest gnome "$out"
cp art/*.webp art/*.svg art/*.png "$out/art"
cp ../LICENSE "$out"
sed 's|"\.\./snow-desktop@fjord/"|"./game/"|' index.html > "$out/index.html"
for file in ../snow-desktop@fjord/*.js; do
    case "$file" in
        */extension.js|*/prefs.js|*/power.js|*/wallpaper.js) ;;     # only for GNOME
        *) cp "$file" "$out/game" ;;
    esac
done
du -sh "$out"
