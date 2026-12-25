// SPDX-License-Identifier: GPL-2.0-or-later
// Keeps the game: in the browser, in files and in links. The text is the same
// everywhere, and the same as in the desktop version.

const KEY = 'snow-desktop';
const SPARE = `${KEY}-before`;          // the game that was replaced last
const BROKEN = `${KEY}-broken`;         // one that couldn't be started
const MARK = '#game=';
const SITE = 'https://josian00.github.io/snow-desktop/web/';

// Only the browser extension has this. Clearing the history doesn't empty it.
const vault = (globalThis.browser ?? globalThis.chrome)?.storage?.local ?? null;
export const inExtension = !!vault;

let known = null;       // what this tab has last read or written

function read(key = KEY) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;    // not allowed to keep anything
    }
}

const failed = e => console.warn('Snow Desktop: could not save the game:', e);

// The saved game, or an empty object
export async function open() {
    if (vault && read() === null) {
        try {
            const text = (await vault.get(KEY))[KEY];
            if (text)
                localStorage.setItem(KEY, text);
        } catch (e) {
            failed(e);
        }
    }
    known = read();
    try {
        const saved = JSON.parse(known);
        return saved && typeof saved === 'object' ? saved : {};
    } catch {
        return {};
    }
}

// Has another tab saved something newer?
export const stale = () => read() !== known;

// Never overwrites what another tab has saved. Returns false if it can't save.
export function write(saved) {
    if (stale())
        return true;
    const text = JSON.stringify(saved);
    if (text === known)
        return true;
    try {
        localStorage.setItem(KEY, text);
    } catch (e) {
        failed(e);
        return false;
    }
    known = text;
    vault?.set({[KEY]: text}).catch(failed);
    return true;
}

// Puts another game in place, or none; the page has to be loaded again.
export async function replace(text) {
    const old = read();
    if (text === null) {
        localStorage.removeItem(KEY);
        await vault?.remove(KEY);
    } else {
        localStorage.setItem(KEY, text);
        await vault?.set({[KEY]: text});
    }
    if (old !== null)
        localStorage.setItem(SPARE, old);
}

// After a game that can't be started: back to the one before it, or a new one.
// Returns false if there's nothing left to try.
export async function recover() {
    const broken = read(), spare = read(SPARE);
    if (broken === null)
        return false;
    localStorage.setItem(BROKEN, broken);
    await replace(spare);
    localStorage.removeItem(SPARE);
    return true;
}

// Throws if this isn't a saved game.
export function check(text) {
    if (!Number.isFinite(JSON.parse(text)?.progress?.stars))
        throw new Error('no game in it');
    return text;
}

// ---- A link with the whole game in it. What comes after the # stays in the
// browser; it isn't sent to the website. ----

const through = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream));

export async function toLink(saved) {
    const packed = await through(JSON.stringify(saved), new CompressionStream('deflate-raw')).arrayBuffer();
    const text = btoa(Array.from(new Uint8Array(packed), b => String.fromCharCode(b)).join(''));
    return (inExtension ? SITE : location.origin + location.pathname) + MARK +
        text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export const isLink = text => text.includes(MARK);

export async function fromLink(link) {
    const text = atob(link.split(MARK)[1].trim().replaceAll('-', '+').replaceAll('_', '/'));
    return check(await through(Uint8Array.from(text, c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')).text());
}
