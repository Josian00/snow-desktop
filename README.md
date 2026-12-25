# Snow Desktop

A snowy Norwegian fjord that you can play with, right on your GNOME desktop background.
Roll snowballs, build and dress snowmen, throw snowballs at Santa, open presents and help the village grow.

![Snowmen, Christmas trees and a village by a fjord under pink and purple northern lights](docs/scene.jpg)

> **This uses a lot of battery.** The desktop is animated for as long as you can see it. On the laptop it was made on,
> that took about 5.5 W extra at 60 frames per second, which cut the battery life of the otherwise idle laptop by more than half.
> See [Battery](#battery) for how to use less.

**[Play it in your browser](https://josian00.github.io/snow-desktop/web/)**, on any computer and without GNOME. ([How that works](web/README.md))
It also comes [as an extension for new tabs](newtab/README.md).

## What you need

- GNOME Shell 50 (it comes with Ubuntu 26.04, for example). Other versions aren't supported.
- It has only been tested on Ubuntu 26.04 with Wayland and one monitor. Reports from other systems are welcome.

## Install

1. Download `snow-desktop@fjord.shell-extension.zip` from the [latest release](../../releases/latest).
2. In the folder with the download, run:

   ```sh
   gnome-extensions install --force snow-desktop@fjord.shell-extension.zip
   ```

3. Log out. Wait about 15 seconds before you log in again.
4. Turn it on:

   ```sh
   gnome-extensions enable snow-desktop@fjord
   ```

The first time, it replaces your wallpaper with its own, because the boat, the village, the castle and the
northern lights are drawn to fit it. The settings have a button that puts your old one back.

### Remove

Open the settings and click **Put my old one back**, then run:

```sh
gnome-extensions uninstall snow-desktop@fjord
```

Your progress stays in `~/.local/state/snow-desktop.json`. Delete that file too if you don't want to keep it.

## How to play

![Three snowballs are rolled and stacked, turn into a snowman with a hat and scarf, and a big snowball flies across the fjord](docs/play.webp)

**Snow and snowmen**
- Press on the snow and drag to roll a ball. Stack three or more, in any order of size, for a snowman.
- Throw a small ball to knock pieces off. Throw a big one to wreck the whole snowman.
- Right-click a ball to smash it.

**Trees**
- Drag a Christmas tree to move it, scroll over it to change its size, and right-click to remove it.
- Plant new ones in the Trees tab of the book.

**Santa**
- He flies by every few minutes. Throw snowballs at him, his reindeer or Rudolph. After three hits he throws back.
- Knock his hat and presents off the sleigh. Hats go on snowmen, trees and mountain tops.

**Presents**
- Click one to open it. There are hats, scarves, jackets, arms, noses and buttons for snowmen, ornaments for trees,
  and fish for the cat.
- Clothes fit on every ball between the head and the bottom one.
- Drag an unopened present into a snowman's hands or onto a tree. Right-click something to sell it.

**Neighbours**
- Watch what the angler catches, or throw snowballs at him. Feed fish to his cat.
- Villagers and the cat make wishes. Click the "…" bubble to read one.
- A fox, a moose or a troll shows up now and then. Click them before they're gone.

### Stars and the book

![The book, open at the collection of hats](docs/book.jpg)

Click the golden star in the top bar for the collection, the shop, your trees, selling and the goals.
You earn stars with hits, snowmen, feeding the cat, wishes, achievements and full pages of the book.
They buy presents, buildings for the village, boats, tree styles and other colours for the northern lights.

Most buildings also earn stars by themselves. Each has three levels: the second costs 3 times as much as the building,
the third 10 times. They look grander every time.

| | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Skating rink, for every skater who comes | 1 ★ | 2 ★ | 4 ★ |
| Mountain train, each time it leaves | 3 to 8 ★ | 6 to 16 ★ | 12 to 32 ★ |
| Viking ship, for every trip (or it finds a treasure) | 2 to 5 ★ | 4 to 10 ★ | 8 to 20 ★ |
| Castle, for every flight of the dragon | 5 to 10 ★ | 10 to 20 ★ | 20 to 40 ★ |
| Lighthouse, every minute, also while the computer is off (for up to 3 hours) | 1 ★ | 2 ★ | 4 ★ |
| Stave church, on top of everything you earn | 10% | 20% | 35% |
| Fireworks, how much more often Santa comes | 10% | 20% | 30% |

### Wonders

Six big things to save for:

| | | |
|---|---|---|
| Cable car | 1,500 ★ | 3 to 5 ★ for every ride. The skiers race down the mountain, and you can hit them with snowballs. |
| Santa's workshop | 2,500 ★ | The elves give away a present now and then. Ring the bell to call Santa, once an hour. |
| Observatory | 3,500 ★ | Brings shooting stars. Click one before it's gone for 10 to 30 ★. |
| Mail ship | 5,000 ★ | Buys everything the angler has caught since its last visit. Rare catches and better boats pay more. |
| Mysterious egg | 8,000 ★ | Drop ten fish on it and see. |
| Golden cat | 15,000 ★ | Completely useless. |

Once you own the whole village and all six, you can start **a new winter**: the village starts over, but you keep your
stars, your collection, the golden cat and what came out of the egg. You earn 25% more for good, and a golden star
appears above the highest summit.

The number next to the stars is how many fish the cat has had.

## Settings

![The settings, with a slider for the frame rate plugged in and one on battery](docs/settings.jpg)

Click the gear in the book, or run `gnome-extensions prefs snow-desktop@fjord`. You can choose the frame rate, from 30 to 60,
separately for when you're plugged in and on battery, and switch the wallpaper.

## Battery

- Both sliders start at 60 frames per second. Lowering **On battery** is the easiest way to use less power.
- Nothing is drawn while windows cover the whole desktop.
- On battery it also stops after a minute without any input. Moving the mouse wakes it.

## If something goes wrong

- **Only snow, but no village or boat:** another wallpaper is in use. Choose the fjord wallpaper in the settings.
- **Something else:** open an issue with your distribution, your GNOME version and the output of
  `journalctl --user -b | grep -i "snow desktop"`. Check that it holds nothing private first.
- **Start over:** run `gnome-extensions disable snow-desktop@fjord`, delete `~/.local/state/snow-desktop.json`, then enable it again.

## Changing it

Everything is drawn in code, apart from the wallpaper and the northern lights. To run it from a copy of this repository:

```sh
glib-compile-schemas snow-desktop@fjord/schemas
ln -s "$PWD/snow-desktop@fjord" ~/.local/share/gnome-shell/extensions/
```

Changes take effect after logging out and in. `./pack.sh` makes the zip file in `dist/`.

| What | Where |
|---|---|
| Seconds until it stops on battery | `SLEEP` in `extension.js` |
| Number of flakes, depth of the snow, size of the balls | top of `scene.js` |
| How often Santa comes | top of `christmas.js` |
| How often the fox, the moose and the troll come | top of `visitors.js` |
| The angler and what bites | top of `fisher.js` |
| Trees at the start, and their sizes | top of `trees.js` |
| Stars, prices, wishes, achievements | `game.js` |
| All the things in presents, and how rare they are | `NAMES` and `RARITIES` in `wardrobe.js` |

`wallpaper/render.py` draws the wallpaper; it needs Python with NumPy, Pillow and pycairo. After changing it, make the pictures of
the other northern lights again, for each colour (rose, ice, violet, ember, gold, rainbow):

```sh
cd wallpaper
python3 render.py ../snow-desktop@fjord/wallpaper/fjord-aurora.png
python3 render.py ../snow-desktop@fjord/art/aurora-ice.png --aurora=ice --over=fjord-aurora.png
```

## Licence

Snow Desktop is free software under the [GNU General Public License](LICENSE), version 2 or, at your option, any later version.
That includes the wallpaper and the other pictures.
