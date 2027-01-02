// SABR web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'sabr-ef6e1017c1';
const FILES = ["_expo/static/js/web/[id]-35d6d4bc8d387944f994853e97d4fa5e.js","_expo/static/js/web/[surah]-b6b5c1dc3a31477de42767e1d378086b.js","_expo/static/js/web/__common-abf7e8bc576a89b203cec15f70f8e907.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-3285f6797e2a7f67a9fc15b1593b9b89.js","_expo/static/js/web/_layout-84c55fb0519355a36858531597ed45b3.js","_expo/static/js/web/all-e30d93b6afc7d70d36921e3ffe928815.js","_expo/static/js/web/city-f2ee3b33de0bafa598d53c25f52c4326.js","_expo/static/js/web/duas-bd7662f076e4f764c6c92231042b64f5.js","_expo/static/js/web/entry-2f1011057523407b03f827cdb0932d2e.js","_expo/static/js/web/goal-b91ab8ce4290ab36fccd9e6f0107d5cb.js","_expo/static/js/web/index-7daf5bad21dd782460eec35c35708ba8.js","_expo/static/js/web/index-953e286deb15575324370c3a746bf699.js","_expo/static/js/web/kahf-0082164d0e8149ef3c7a5b6af9dbfc99.js","_expo/static/js/web/listen-4fee34ff81a49fd3378fc58b33e8f796.js","_expo/static/js/web/mulk-0a7956c77cedd6a163a4fcc44b473330.js","_expo/static/js/web/our-apps-6ddf1c27ac455054a0bc861693b1a3f6.js","_expo/static/js/web/own-dhikr-74b327a532bc71b2127b46ca0e1c61ab.js","_expo/static/js/web/prayer-c0b4a3dea8039b101a459c5cef0da69d.js","_expo/static/js/web/qibla-63c438eb798aa8de78140ff9884c2187.js","_expo/static/js/web/saved-945d3ffa4ec6584281e88a5dc3c5ffe6.js","_expo/static/js/web/settings-b15c785541928e49a88c34cd4bfd1d03.js","_expo/static/js/web/support-e8ea09b51e696c28b575f2e695343a6c.js","_expo/static/js/web/tasbih-44b7ba828f2a6b900ca64f762b3ffa49.js","assets/assets/apps/arrow-shelf.8ba964874eb4799c76651332c0f124b3.png","assets/assets/apps/credit-book.5befa6b8acdd803995a29cd7feec2f9b.png","assets/assets/apps/guilty-grid.8ce037de97ad2e1e341b42cd9b3fb16f.png","assets/assets/logo-light.f6f18ab0f4587eb4e27be5305fb3b46c.png","assets/assets/logo.d925469a09e7f8e5c67c8b9c8f4d05b5.png","assets/node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.5801fed976868a25cb76c6969c7d46bd.ttf","assets/node_modules/@expo-google-fonts/amiri/400Regular_Italic/Amiri_400Regular_Italic.4dea2e996611a57914bf0583b9a174aa.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold/Amiri_700Bold.4e6fcae427f9ae65c36f6a77f7f370e5.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold_Italic/Amiri_700Bold_Italic.59652e5b9181a30bbcb99466a7e44084.ttf","assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
const BASE = '/sabr/app/';

self.addEventListener('install', (e) => {
  // Names go in as they are: pages ask for "[surah]-….js", so an encoded %5Bsurah%5D would never be found offline.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([BASE, ...FILES.map((f) => BASE + f)])));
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
