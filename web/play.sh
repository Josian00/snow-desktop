#!/bin/sh
# SPDX-License-Identifier: GPL-2.0-or-later
# Starts the browser game on this computer. Stop it with Ctrl+C.
cd "$(dirname "$0")/.."
port=${1:-8000}
echo "Open http://localhost:$port/web/ in your browser."
exec python3 -m http.server "$port" --bind 127.0.0.1
