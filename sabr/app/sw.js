// SABR web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'sabr-c912b2a786';
const FILES = ["_expo/static/js/web/[id]-02aa3e554818f650a4bd5ba0d8569cc4.js","_expo/static/js/web/__common-829f0b5d2b52cb7e776a147816588e05.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-0ddb8715d71ac5a4e9adaa2fa398ebde.js","_expo/static/js/web/_layout-e155a16ec7abc3bc03db9caaf39f6104.js","_expo/static/js/web/city-b10c3217333abb356ccfd01ee65c7530.js","_expo/static/js/web/duas-bc6715c43baf0ffab13855fbbc3d3796.js","_expo/static/js/web/entry-c543faf071aeccff86fc3996ed7e88b4.js","_expo/static/js/web/index-8ca9eba96705bfb7cb90ef89344a4d31.js","_expo/static/js/web/kahf-a4d9b247e6f8d6c06c757fd7a4f13a8b.js","_expo/static/js/web/listen-e838f91bfa1275035d3a186b1d222af8.js","_expo/static/js/web/mulk-21c3f914bff9d7322b216c291256a7c8.js","_expo/static/js/web/our-apps-155f49439706852bc764203bbe672b9f.js","_expo/static/js/web/own-dhikr-1f6dd2ed2e4b01f9925b7ce6deafd3e2.js","_expo/static/js/web/prayer-6bdf5dba6f0a4f04305247e9b5c85c26.js","_expo/static/js/web/qibla-53a1a9344349aefdea86429d2f391c2a.js","_expo/static/js/web/saved-a6a8eea0917af5bdb48acd63243865e4.js","_expo/static/js/web/settings-1e46d08f983e09b9beed683109d193e5.js","_expo/static/js/web/support-077bc0f7df5dc590adb37566d51c55a8.js","_expo/static/js/web/tasbih-f883ac9086a53129091f8889759c4aad.js","assets/assets/apps/arrow-shelf.8ba964874eb4799c76651332c0f124b3.png","assets/assets/apps/credit-book.5befa6b8acdd803995a29cd7feec2f9b.png","assets/assets/apps/guilty-grid.8ce037de97ad2e1e341b42cd9b3fb16f.png","assets/assets/logo-light.f6f18ab0f4587eb4e27be5305fb3b46c.png","assets/assets/logo.d925469a09e7f8e5c67c8b9c8f4d05b5.png","assets/node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.5801fed976868a25cb76c6969c7d46bd.ttf","assets/node_modules/@expo-google-fonts/amiri/400Regular_Italic/Amiri_400Regular_Italic.4dea2e996611a57914bf0583b9a174aa.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold/Amiri_700Bold.4e6fcae427f9ae65c36f6a77f7f370e5.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold_Italic/Amiri_700Bold_Italic.59652e5b9181a30bbcb99466a7e44084.ttf","assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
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
