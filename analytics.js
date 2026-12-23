/* Google Analytics 4 + cookie choice for yabtech.site.
   Europe (judged by the device time zone): nothing loads until the visitor presses Accept.
   Elsewhere: Analytics runs, and "Cookie settings" in the footer turns it off. */
(function () {
  var ID = 'G-8F0Y90ZQNR';
  if (!/^G-[A-Z0-9]{6,}$/.test(ID) || /^G-X+$/.test(ID)) return;
  if (!/(^|\.)yabtech\.site$/.test(location.hostname)) return; // don't count local previews

  var KEY = 'yab-cookie-choice', started = false, bar = null;
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    window['ga-disable-' + ID] = false;
    if (started) return;
    started = true;
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    // Second safeguard: a European visitor whose device shows another time zone gets no analytics cookies.
    if (saved() !== 'yes') gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
      region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']
    });
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  function stop() {
    window['ga-disable-' + ID] = true;
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^_ga/.test(n)) return;
      ['', '; domain=.yabtech.site', '; domain=' + location.hostname].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  function choose(yes) {
    save(yes ? 'yes' : 'no');
    if (bar) { bar.remove(); bar = null; }
    if (yes) { if (started) gtag('consent', 'update', { analytics_storage: 'granted' }); start(); } else stop();
  }

  function ask() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'cookie-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie choice');
    bar.innerHTML =
      '<style>#cookie-bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:9000;max-width:560px;margin:0 auto;box-sizing:border-box;padding:18px 20px;border-radius:16px;background:#0B0D17;color:#fff;font:500 15px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;box-shadow:0 18px 50px rgba(11,13,23,.35)}' +
      '#cookie-bar p{margin:0 0 14px}#cookie-bar a{color:#fff;text-decoration:underline}#cookie-bar div{display:flex;gap:10px}' +
      '#cookie-bar button{flex:1;padding:12px 16px;border:0;border-radius:999px;background:#fff;color:#0B0D17;font:inherit;font-weight:800;cursor:pointer}' +
      '#cookie-bar button:focus-visible{outline:3px solid #8B7BFF;outline-offset:2px}</style>' +
      '<p>Can we use Google Analytics cookies to count visits and see which pages people use? No ads. <a href="/privacy/">Privacy policy</a></p>' +
      '<div><button type="button" data-c="no">Decline</button><button type="button" data-c="yes">Accept</button></div>';
    bar.addEventListener('click', function (e) {
      var c = e.target.getAttribute && e.target.getAttribute('data-c');
      if (c) choose(c === 'yes');
    });
    document.body.appendChild(bar);
  }

  function inEurope() {
    try {
      var z = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return !z || /^(Europe\/|UTC|GMT|Etc\/|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|Africa\/Ceuta|Arctic\/)/.test(z);
    } catch (e) { return true; }
  }

  var choice = saved();
  if (choice === 'yes') start();
  else if (choice === 'no') stop();
  else if (inEurope()) ask();
  else start();

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.hasAttribute('data-cookie-settings')) { e.preventDefault(); ask(); return; }
    if (!started) return;
    // Client contact clicks
    var h = a.href, name =
      /^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(h) ? 'whatsapp_click' :
      /^mailto:/i.test(h) ? 'email_click' :
      /^tel:/i.test(h) ? 'phone_click' : '';
    if (name) gtag('event', name, { link_text: (a.innerText || '').trim().slice(0, 80), transport_type: 'beacon' });
  }, true);
})();
