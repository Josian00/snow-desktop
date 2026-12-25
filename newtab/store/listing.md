# Texts for the add-on stores

Everything to copy into the form at <https://addons.mozilla.org/developers/>. The Chrome Web Store asks for nearly the same.

## Name

Snow Desktop: a snowy new tab

## Add-on URL

snow-desktop

## Summary (at most 250 characters)

Play in a snowy Norwegian fjord on every new tab. Build and dress snowmen, throw snowballs at Santa, open presents and help the village grow. No account, no ads, no data collection.

## Description

Every new tab opens onto a snowy fjord under the northern lights. Just watch the snow fall, or start playing:

- Roll snowballs and stack them into snowmen, as tall as you like.
- Throw snowballs at Santa when he flies by. He drops presents, and after three hits he throws back.
- Open presents to find hats, scarves, jackets, noses and even wings for your snowmen, and ornaments for your trees.
- Put a hat on every mountain top.
- Feed fish to the angler's cat, and look out for the fox, the moose and the troll.
- Earn stars for a skating rink, a lighthouse, a Viking ship, a castle with a dragon and more.
- Save up for a cable car, Santa's workshop, an observatory with shooting stars, and a mysterious egg.
- Paint the northern lights in other colours, choose a new boat and plant unusual trees.
- Fill the book with everything you find, and reach all the goals.

Your game is saved in the browser. You can also copy it as a link or save it to a file, to keep a backup or to carry on with another computer.

Good to know:

- This replaces your browser's new tab page, including its search box and shortcuts. You can still search from the address bar.
- It's an animated scene, so it uses more power than an empty page. It only runs while you can see the tab.
- It works without the internet.
- It's made for a mouse and a larger screen.
- Removing the extension deletes your game, so copy it as a link or save it to a file first.

You can try the game without installing anything at https://josian00.github.io/snow-desktop/web/, and there's a version for the GNOME desktop background too. It's all free software: https://github.com/Josian00/snow-desktop

## Form

| Field | Answer |
|---|---|
| Works on | Firefox for desktop only (not Android) |
| Categories | Games & Entertainment; Tabs |
| Tags | game, new tab |
| Experimental | No |
| Requires payment | No |
| Support website | https://github.com/Josian00/snow-desktop/issues |
| Support email | Optional and shown publicly. The website above is enough. |
| License | GNU General Public License v2.0 (choose "or later" if the form offers it) |
| Privacy policy | Not needed, because nothing is collected or sent |
| Do you use a code generator, minifier or bundler? | No. See the note for reviewers. |

## Note for reviewers

The code isn't minified or bundled and has no outside libraries. The source is at https://github.com/Josian00/snow-desktop.
`newtab/build.py` copies the browser game from `web/` and the shared game files from `snow-desktop@fjord/`, and replaces
the import map with relative paths, because extension pages can't have inline scripts. The files in `gnome/` stand in for
the few GNOME functions that the shared files use.

"storage" is the only permission. It keeps the saved game when the browser's history is cleared. The extension makes no
network requests. The only addresses in it are links the player can choose to copy.

To test: open a new tab, close the help, drag on the snow to roll a ball, and click the star at the top right for the book.

## Pictures

Upload them in this order. The captions can be entered next to each picture.

1. `1-fjord.jpg`: Every new tab opens onto the fjord
2. `2-santa.jpg`: Throw snowballs at Santa. After three hits, he throws back
3. `3-book.jpg`: Collect hats, jackets, ornaments and much more
4. `4-shop.jpg`: Earn stars for new buildings and watch the village grow
5. `5-lights.jpg`: Choose the colour of the northern lights

The icon is `../icons/128.png`.
