# Snow Desktop in the browser

The same game as the GNOME extension, on a web page. It needs an up-to-date Firefox, Chrome, Edge or Safari,
and works with a mouse or with fingers.

## Try it

```sh
./play.sh
```

Then open <http://localhost:8000/web/>. Opening `index.html` directly doesn't work, because browsers don't load modules from files.

## Phones and tablets

Turn a phone sideways, because the fjord is wide. Fingers work like this:

| | |
|---|---|
| Drag | Roll snowballs, throw them, move trees and everything else |
| Tap | Open presents |
| Pinch, or tap an empty spot twice | Look closer, or back at the whole fjord |
| Drag an empty spot, or two fingers anywhere | Look around while you're closer |
| Hold a tree and pull with a second finger | Change its size |
| Press and hold until the ring is full | Remove a tree, smash a snowball or sell something |

On Android the game switches to full screen with the first tap. iPhones don't allow that for web pages, so there it asks for a swipe
that hides the bars of the browser; the home screen (below) is the only real full screen. The button at the top right does it again.

**Add it to the home screen** to play without the bars of the browser and without the internet. On Android, that's in the settings
of the game or in the menu of the browser. On an iPhone or iPad, tap Share and then "Add to Home Screen". The app starts with its own
game there, so copy yours as a link first and open it in the app.

**Save power** in the settings draws 30 instead of 60 pictures a second.

## Your game

It's saved in the browser by itself. If several tabs are open, the one you play in saves, and the others catch up when you go back to them.
The settings (the gear in the book) have more:

- **Protect my game** asks the browser not to clear it on its own when space runs low.
- **Copy as a link** puts the whole game into a link. Keep it as a bookmark, open it on another computer or send your fjord to a friend.
  The game is in the part after the `#`, which browsers don't send to the website.
- **Save to a file** and **Load from a file** use the same format as the desktop version. To take a game to the desktop, run:

  ```sh
  gnome-extensions disable snow-desktop@fjord
  cp ~/Downloads/snow-desktop.json ~/.local/state/snow-desktop.json
  gnome-extensions enable snow-desktop@fjord
  ```

  This replaces the game on your desktop, so make a copy of the old file first if you want to keep it.

## Put it on a website

```sh
./build.sh
```

This fills `dist/web` with everything it needs. Upload that folder to any web server; there's nothing to install.

There's also an extension that shows it [on every new tab](../newtab/README.md).

## How it works

| | |
|---|---|
| `../snow-desktop@fjord/*.js` | The game itself, shared with the extension and unchanged |
| `gnome/` | Small stand-ins for the parts of GNOME it uses, drawn on a canvas. The book becomes HTML. |
| `main.js` | Starts it and passes on the mouse, like `extension.js` does in GNOME |
| `camera.js` | Looking closer |
| `touch.js` | Turns fingers into what the game knows from the mouse |
| `sw.js`, `manifest.webmanifest` | For the home screen, and for playing without the internet |
| `saves.js` | Keeps the game in the browser, in files and in links |
| `art/` | Smaller copies of the pictures, made by `make-art.py`. The `app-*.png` icons come from `icon.svg`. |

`index.html` has an import map that sends `gi://Clutter` and the like to the stand-ins. If the game starts to use another
function of GNOME, add it there.
