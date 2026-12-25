# Snow Desktop on every new tab

The [browser game](../web/README.md) as an extension for Firefox and Chrome. It works without the internet and collects nothing.
The game on your new tabs is separate from the one on the website. To move a game over, open the gear in the book and use
**Copy as a link** there and **Open a link** here.

## Build

```sh
./build.py
```

This makes `dist/newtab-firefox.zip` and `dist/newtab-chrome.zip`, and a folder of each.

## Try it

**Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and choose `dist/newtab-firefox.zip`.
It's gone again after Firefox restarts, because Firefox only keeps extensions that Mozilla has signed.

**Chrome, Edge, Brave and Chromium:** open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose
the folder `dist/newtab-chrome`. It stays, as long as the folder does.

## Publish

The texts and pictures for the stores are in [store/](store/listing.md).

- **Firefox:** upload `newtab-firefox.zip` at <https://addons.mozilla.org/developers/>. An account is free. Choose *On this site* to list it
  for everybody, or *On your own* to only get a signed file back that you can install and share yourself.
- **Chrome:** upload `newtab-chrome.zip` at <https://chrome.google.com/webstore/devconsole/>. This needs an account with a one-time fee.

Raise the version in `manifest.json` for every upload.
