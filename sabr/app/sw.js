// SABR web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'sabr-a8df13e888';
const FILES = ["_expo/static/js/web/[id]-bb9e9e33f3b9e7c1d50d167476d798ae.js","_expo/static/js/web/[surah]-08880cb5d64938a23c5069880b4bfb26.js","_expo/static/js/web/__common-770cdb4ad163ae78cac49d84c7c6cc5c.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-84cc64e05287bfd68014a4fee0ce7d7a.js","_expo/static/js/web/_layout-fffd70db5dbdc1d62809718a6fb4c101.js","_expo/static/js/web/all-78b94a7c75831d014819483b5b099d07.js","_expo/static/js/web/city-af88ba03bb51c6d0e631624c43f586a2.js","_expo/static/js/web/duas-7ca18e3f1c6deff3501e1f5358191adc.js","_expo/static/js/web/entry-9fc812331950b9c42386f9f3f606a70a.js","_expo/static/js/web/index-07a717d34f59ad7076b19fbd3c35fa66.js","_expo/static/js/web/index-2e4b11325e4886e0206f46e5c55d192d.js","_expo/static/js/web/kahf-eb7b36172409eaff24303f7942ce5730.js","_expo/static/js/web/listen-ca2ab93a8de08f9238dce95350c3bc25.js","_expo/static/js/web/mulk-f7336789aeb8cf7061b91a513d4797cd.js","_expo/static/js/web/our-apps-55217eedd657c4a72074afb2010d7154.js","_expo/static/js/web/own-dhikr-6652d2954d34aa3e8d54737affa6b324.js","_expo/static/js/web/prayer-d19c21e8a39ca733833833a1dddbcaee.js","_expo/static/js/web/qibla-e890e943da91cc26619c75cceb5d88cf.js","_expo/static/js/web/saved-98c8c06874afb5792f138d9f97df217c.js","_expo/static/js/web/settings-3a9b1944f550e62425a2423caaed2694.js","_expo/static/js/web/support-2e9e0c1677481e2126347d507dc90f00.js","_expo/static/js/web/tasbih-eab96ed7e433f983ba5ffc4e0ff8db27.js","assets/assets/apps/arrow-shelf.8ba964874eb4799c76651332c0f124b3.png","assets/assets/apps/credit-book.5befa6b8acdd803995a29cd7feec2f9b.png","assets/assets/apps/guilty-grid.8ce037de97ad2e1e341b42cd9b3fb16f.png","assets/assets/logo-light.f6f18ab0f4587eb4e27be5305fb3b46c.png","assets/assets/logo.d925469a09e7f8e5c67c8b9c8f4d05b5.png","assets/node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.5801fed976868a25cb76c6969c7d46bd.ttf","assets/node_modules/@expo-google-fonts/amiri/400Regular_Italic/Amiri_400Regular_Italic.4dea2e996611a57914bf0583b9a174aa.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold/Amiri_700Bold.4e6fcae427f9ae65c36f6a77f7f370e5.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold_Italic/Amiri_700Bold_Italic.59652e5b9181a30bbcb99466a7e44084.ttf","assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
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
