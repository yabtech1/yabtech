// Credit Book web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'creditbook-9acc39d6ce';
const FILES = ["_expo/static/js/web/[id]-e36763031fe29001dd17e61e8357094f.js","_expo/static/js/web/__common-87cfd02d69e332a655dfd4282fbf5d09.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-7e132524fa8475e11b80c9b2cb50e888.js","_expo/static/js/web/entry-2f99cf7c38966012ed4419453467f36f.js","_expo/static/js/web/index-9741ed150c71c73edb378384a937a7b8.js","_expo/static/js/web/new-4d078287b3ea725efc9ef8381876ab5d.js","_expo/static/js/web/new-abdace8cb1964fb4acda7d27cb1d3dcc.js","_expo/static/js/web/pro-c80f2849f786df69f3fbb47668136fa0.js","_expo/static/js/web/remind-all-c83d7a85646f3d1d327a49f63bbfe23d.js","_expo/static/js/web/settings-62fab5f634566619ba466c5f77f02311.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","manifest.webmanifest"];
const BASE = '/creditbook/app/';

self.addEventListener('install', (e) => {
  // Names go in as they are: pages ask for "[id]-….js", so an encoded %5Bid%5D would never be found offline.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([BASE, ...FILES.map((f) => BASE + f)])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('creditbook-') && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(BASE, copy));
            return res;
          }
          // The site has no file for inner pages such as /settings: open the app, which shows the right one.
          return caches.match(BASE).then((app) => app || res);
        })
        .catch(() => caches.match(BASE)),
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
