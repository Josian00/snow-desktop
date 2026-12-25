// SPDX-License-Identifier: GPL-2.0-or-later
// Lets the game start without the internet. Always tries the website first, so
// nobody is stuck with an old version. main.js puts the first copies here.
const CACHE = 'snow-desktop', PATIENCE = 4000;      // ms

addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));

addEventListener('fetch', e => {
    const {request} = e;
    if (request.method !== 'GET' || new URL(request.url).origin !== location.origin)
        return;
    const online = fetch(request).then(async answer => {
        if (answer.status === 200)
            await (await caches.open(CACHE)).put(request, answer.clone());
        return answer;
    });
    e.waitUntil(online.catch(() => {}));
    e.respondWith(Promise.race([
        online,
        new Promise((_, reject) => setTimeout(reject, PATIENCE)),
    ]).catch(async () => await caches.match(request, {cacheName: CACHE, ignoreSearch: true}) ?? online));
});
