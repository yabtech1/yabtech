// SABR web edition: opens offline after the first visit.
// Pages: network first (so updates arrive), cached copy when offline. Files: cache first (their names change when they change).
// scripts/build-web.mjs fills in these two.
const CACHE = 'sabr-0373f20299';
const FILES = ["_expo/static/js/web/[id]-0b170ca6fe50e645b2e3f32541180f3a.js","_expo/static/js/web/__common-bc0ff080f15f9cf43637c0e85b6e533b.js","_expo/static/js/web/__expo-metro-runtime-a75cbb0a3bb0b930e7b6db73a09a7b53.js","_expo/static/js/web/_layout-0ddb8715d71ac5a4e9adaa2fa398ebde.js","_expo/static/js/web/_layout-1a5d18b1e9ff79470103e50e7822f11f.js","_expo/static/js/web/city-47bee5afd498017822ca2380c7caeb04.js","_expo/static/js/web/duas-bc6715c43baf0ffab13855fbbc3d3796.js","_expo/static/js/web/entry-286de8e582551d6194c1210d6e823b79.js","_expo/static/js/web/index-4b98b5364ca9a81d3188cd1558ae028e.js","_expo/static/js/web/kahf-84622274c31f5e95ee5a2f6ac3c0afb4.js","_expo/static/js/web/listen-ce51ad2f3a4cda2e47e379c740f228ed.js","_expo/static/js/web/mulk-f1a8f1abe879d8d94586b4924d81c154.js","_expo/static/js/web/our-apps-33a8b41bbaa86b89a3058ab7249ee26f.js","_expo/static/js/web/own-dhikr-ca58764a4b54b3fb76f1f84648d73192.js","_expo/static/js/web/prayer-9340f7b7d4f529e2c5de3650924be9d3.js","_expo/static/js/web/qibla-8f95eb3e37ceda74dffd4c491b043a70.js","_expo/static/js/web/saved-6ceed416f2de8ca25a8c0194a25253d4.js","_expo/static/js/web/settings-c0a61356516170e8c7d687e085a6b538.js","_expo/static/js/web/support-ee1b8e59578bef99e2e91da8a4acef78.js","_expo/static/js/web/tasbih-4bb87211e0b6fec209814419f93efcd3.js","assets/assets/apps/arrow-shelf.8ba964874eb4799c76651332c0f124b3.png","assets/assets/apps/credit-book.5befa6b8acdd803995a29cd7feec2f9b.png","assets/assets/apps/guilty-grid.8ce037de97ad2e1e341b42cd9b3fb16f.png","assets/assets/logo.d925469a09e7f8e5c67c8b9c8f4d05b5.png","assets/node_modules/@expo-google-fonts/amiri/400Regular/Amiri_400Regular.5801fed976868a25cb76c6969c7d46bd.ttf","assets/node_modules/@expo-google-fonts/amiri/400Regular_Italic/Amiri_400Regular_Italic.4dea2e996611a57914bf0583b9a174aa.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold/Amiri_700Bold.4e6fcae427f9ae65c36f6a77f7f370e5.ttf","assets/node_modules/@expo-google-fonts/amiri/700Bold_Italic/Amiri_700Bold_Italic.59652e5b9181a30bbcb99466a7e44084.ttf","assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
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
