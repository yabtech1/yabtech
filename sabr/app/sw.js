// SABR web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'sabr-3230155575';
const FILES = ["_expo/static/js/web/[id]-e4d1e9ec3615039986f4150a948519d3.js","_expo/static/js/web/__common-45b35920b2e8feb7d11878d9f8f5755f.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-4eb68fc2c1688965954d81c961e99427.js","_expo/static/js/web/_layout-61f50bea18ff72e53418c76e9ad69212.js","_expo/static/js/web/city-0d806033773b712e92bd42e65cbcf284.js","_expo/static/js/web/duas-30b876cc41335b0a073bac2cd2d3e405.js","_expo/static/js/web/entry-7159edc4a6b2c7904208e5a3bf335f9e.js","_expo/static/js/web/index-7b13765b43999091ed90f060a7da9e3a.js","_expo/static/js/web/listen-f2ef43ef51ec7760797adc3ff5423117.js","_expo/static/js/web/mulk-91abc158af1109047be96947443453d5.js","_expo/static/js/web/own-dhikr-3740bc4de27146cf0af6f27d45777e3c.js","_expo/static/js/web/prayer-61170f93358be00d48436ffe78fe821d.js","_expo/static/js/web/qibla-54603a3e7f437da9014cdc7a2cf32b33.js","_expo/static/js/web/saved-0a98ee314090d03f21b2a2d86be413eb.js","_expo/static/js/web/settings-75ab0b5da6aafffdf016f330ac547015.js","_expo/static/js/web/support-70dc182a51d89f5ed791d2cf1b2a6980.js","_expo/static/js/web/tasbih-75f03abcce40ddb90987f2c437738936.js","assets/assets/logo.432dd33ba881b280a6fc22c79b049c8a.png","assets/node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.5801fed976868a25cb76c6969c7d46bd.ttf","assets/node_modules/@expo-google-fonts/amiri/400Regular_Italic/Amiri_400Regular_Italic.4dea2e996611a57914bf0583b9a174aa.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold/Amiri_700Bold.4e6fcae427f9ae65c36f6a77f7f370e5.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold_Italic/Amiri_700Bold_Italic.59652e5b9181a30bbcb99466a7e44084.ttf","assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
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
