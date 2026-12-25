# Snow Desktop in the browser

The same game as the GNOME extension, on a web page. It needs an up-to-date Firefox, Chrome, Edge or Safari,
and is made for a mouse and a larger screen.

## Try it

```sh
./play.sh
```

Then open <http://localhost:8000/web/>. Opening `index.html` directly doesn't work, because browsers don't load modules from files.

The game is saved in the browser. The settings (the gear in the book) can save it to a file and load it again.
The files have the same format as `~/.local/state/snow-desktop.json` of the desktop version, so you can take your game along.

## Put it on a website

```sh
./build.sh
```

This fills `dist/web` with everything it needs. Upload that folder to any web server; there's nothing to install.

## How it works

| | |
|---|---|
| `../snow-desktop@fjord/*.js` | The game itself, shared with the extension and unchanged |
| `gnome/` | Small stand-ins for the parts of GNOME it uses, drawn on a canvas. The book becomes HTML. |
| `main.js` | Starts it, saves it and passes on the mouse, like `extension.js` does in GNOME |
| `art/` | Smaller copies of the pictures, made by `make-art.py` |

`index.html` has an import map that sends `gi://Clutter` and the like to the stand-ins. If the game starts to use another
function of GNOME, add it there.
