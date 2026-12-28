// SABR web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'sabr-823e5f00e5';
const FILES = ["_expo/static/js/web/[id]-c401be7c7a31e4ba03c25ad5b7b77200.js","_expo/static/js/web/__common-2ee038ded7c55ecc0c4df427ef109963.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-6a1f6664a215becc0bd20e05252b09d1.js","_expo/static/js/web/_layout-efcbd2cc2d3923952d9c1d8f67647d98.js","_expo/static/js/web/city-6133f5b28af4cdc5802c1a78215a7c05.js","_expo/static/js/web/duas-30b876cc41335b0a073bac2cd2d3e405.js","_expo/static/js/web/entry-48315cba72875ec98991a9df615b4a5a.js","_expo/static/js/web/index-b4b151768789771cd54430a1f1c50e1b.js","_expo/static/js/web/listen-db82079eeb018d4e030ae3cede505d53.js","_expo/static/js/web/mulk-f5874e5c07fac4ca80343997df9b245f.js","_expo/static/js/web/own-dhikr-d18065102568f47bd124e98f8a079155.js","_expo/static/js/web/prayer-4bc749337ed588e90b761d295f858dcb.js","_expo/static/js/web/qibla-021e13d326fc7f44679d70c0fa236c57.js","_expo/static/js/web/saved-5dd32bd5bda9b6798a6005f6d6ff7fe0.js","_expo/static/js/web/settings-0d19473a941b733a889b2102b2827fab.js","_expo/static/js/web/support-5f66835938389b192e06cc16fca2d1e5.js","_expo/static/js/web/tasbih-2be6c6d0f2668b2cfaa4e088048bdd17.js","assets/assets/logo.d925469a09e7f8e5c67c8b9c8f4d05b5.png","assets/node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.5801fed976868a25cb76c6969c7d46bd.ttf","assets/node_modules/@expo-google-fonts/amiri/400Regular_Italic/Amiri_400Regular_Italic.4dea2e996611a57914bf0583b9a174aa.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold/Amiri_700Bold.4e6fcae427f9ae65c36f6a77f7f370e5.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold_Italic/Amiri_700Bold_Italic.59652e5b9181a30bbcb99466a7e44084.ttf","assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
const BASE = '/sabr/app/';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([BASE, ...FILES.map((f) => BASE + encodeURI(f))])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('sabr-') && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  // Sound goes straight to the network: iPhones ask for it in parts, and a cached whole file would not play.
  if (url.pathname.endsWith('.mp3') || req.headers.has('range')) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(BASE, copy));
            return res;
          }
          // The site has no file for inner pages such as /listen: open the app, which shows the right one.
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
