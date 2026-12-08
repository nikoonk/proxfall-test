/* Proxfall service worker -- v__VERSION__
 *
 * The app is one large HTML file, so "offline" mostly means: keep that file.
 * Three caches with different rules, because they age differently.
 *
 *   shell    the app itself. Versioned by release, so a new deploy gets a new
 *            cache and the old one is deleted on activate. A navigation goes to
 *            the network first and the cached index.html is only the offline
 *            fallback; other same-origin files are cache-first.
 *   images   Scryfall card art. Cache-first and capped, since it is immutable
 *            per printing and there are tens of thousands of them.
 *   fonts    Google Fonts. Stale-while-revalidate: shows instantly, updates quietly.
 */
var VERSION = '__VERSION__';
var SHELL = 'proxfall-shell-v' + VERSION;
var IMAGES = 'proxfall-img-v1';
var FONTS = 'proxfall-font-v1';
var IMAGE_CAP = 400;

var PRECACHE = [
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon-64.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (c) {
      // A missing icon must not fail the install, but a missing index.html
      // must: the install then fails, this worker never activates, and the
      // old shell stays in place instead of being deleted.
      return Promise.all(PRECACHE.map(function (u) {
        var added = c.add(new Request(u, { cache: 'reload' }));
        return u === './index.html' ? added : added.catch(function () {});
      }));
    })
  );
  // Deliberately NOT skipWaiting() here. A worker that activates the moment it
  // installs swaps the app out from under whoever is using it -- mid-basket,
  // mid-Deck-Check. Instead it waits, the page offers a reload, and only then
  // does the page post 'skip-waiting' below. The cost is that an update lands
  // one reload later; the benefit is that it never lands mid-action.
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        var keep = (k === SHELL || k === IMAGES || k === FONTS);
        var ours = (k.indexOf('ri-') === 0 || k.indexOf('proxfall-') === 0);
        return (ours && !keep) ? caches.delete(k) : null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function trimCache(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      if (keys.length <= max) return;
      return Promise.all(keys.slice(0, keys.length - max).map(function (k) {
        return c.delete(k);
      }));
    });
  });
}

function cacheFirst(req, cacheName, cap) {
  return caches.open(cacheName).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          c.put(req, res.clone());
          if (cap) trimCache(cacheName, cap);
        }
        return res;
      }).catch(function () { return Response.error(); });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }

  // The app shell, including a reload or a deep link back into it.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true })
          .then(function (hit) {
            return hit || new Response('Offline, and no cached copy yet.',
              { status: 503, headers: { 'Content-Type': 'text/plain' } });
          });
      })
    );
    return;
  }

  if (url.hostname === 'cards.scryfall.io') {
    e.respondWith(cacheFirst(req, IMAGES, IMAGE_CAP));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONTS).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (res) {
            if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
            return res;
          }).catch(function () { return hit || Response.error(); });
          return hit || net;
        });
      })
    );
    return;
  }

  if (url.origin === self.location.origin) {
    e.respondWith(cacheFirst(req, SHELL));
  }
});

// The page asks for this when the user accepts an update.
self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
