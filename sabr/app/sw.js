// SABR web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'sabr-2943d7a5ee';
const FILES = ["_expo/static/js/web/[id]-b44637da975b48e9e9d0ba60e28096fb.js","_expo/static/js/web/__common-57fd5308b5c4a61eb386a91889a92954.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-02cdda285ccf92541d3b2eeb97f336dc.js","_expo/static/js/web/_layout-c3d8708557bb60418d0939459eabf95e.js","_expo/static/js/web/city-26f925510e2496b37228bfc960ab9610.js","_expo/static/js/web/duas-cbd383ad93a3c001bd7f446a144a54c4.js","_expo/static/js/web/entry-500337a88d5181a38d5dc433c0688957.js","_expo/static/js/web/index-b4861fde41e3b90b940499219af7c92c.js","_expo/static/js/web/kahf-7f5cc8704ab745c30cbbf0ee5ce4ebce.js","_expo/static/js/web/listen-2be25e97d4f8e775c6fc7985262024d0.js","_expo/static/js/web/mulk-e2ba9d7901646ba19e0793b6889f5d7e.js","_expo/static/js/web/own-dhikr-f5f8249cec4e1af178cd61c1e81b95ef.js","_expo/static/js/web/prayer-43af6e52cc5d62f7117154f533f63803.js","_expo/static/js/web/qibla-c75220734ad2a25f6fc479a586d44d33.js","_expo/static/js/web/saved-46b9329686bba801a294b61fe7913d9a.js","_expo/static/js/web/settings-c444fee43915c4fd2ba3b2fef0254e30.js","_expo/static/js/web/support-745bf0fd41a7ea3090b7f8fad948c0e2.js","_expo/static/js/web/tasbih-fec3549e30abfb082bf9e1e29b87c5c8.js","assets/assets/logo.d925469a09e7f8e5c67c8b9c8f4d05b5.png","assets/node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.5801fed976868a25cb76c6969c7d46bd.ttf","assets/node_modules/@expo-google-fonts/amiri/400Regular_Italic/Amiri_400Regular_Italic.4dea2e996611a57914bf0583b9a174aa.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold/Amiri_700Bold.4e6fcae427f9ae65c36f6a77f7f370e5.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold_Italic/Amiri_700Bold_Italic.59652e5b9181a30bbcb99466a7e44084.ttf","assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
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
