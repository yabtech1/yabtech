import { ALL, BALL, CUPS, FAR, H, MAX_THROWS, R, RANGE, SIDE, aim, cleanName, fly, newId, read, walk, write } from './rules.js';

// ---------- saved on this phone only ----------
const KEY = 'cupduel1';
let mem = { name: '', mute: false, best: 0, games: {} };
try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* first visit */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private window */ } };
const keyOf = (g) => `${g.id}${g.pair}`;
const keep = () => { if (g.solo) return; g.at = Date.now(); mem.games[keyOf(g)] = g; const k = Object.keys(mem.games).sort((a, b) => mem.games[b].at - mem.games[a].at); for (const x of k.slice(30)) delete mem.games[x]; save(); };

const $ = (id) => document.getElementById(id), cv = $('c'), cx = cv.getContext('2d');
let g = null, s = null, mode = 'home', shown = ALL, ball = null, gone = [], drops = [], last = null, drag = null, W = 1, V = 1, F = 1, OY = 0, solo = null;
const FAST = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('fast');

// ---------- camera ----------
const CY = 6.1, CZ = -5.2, SIN = 0.42, COS = Math.sqrt(1 - SIN * SIN);
function see(x, y, z) { const b = y - CY, d = z - CZ, depth = d * COS - b * SIN, up = b * COS + d * SIN, k = F / depth; return [W / 2 + x * k, OY - up * k, k]; }
function size() {
  const r = Math.min(2, devicePixelRatio || 1); W = innerWidth; V = innerHeight; cv.width = W * r; cv.height = V * r; cx.setTransform(r, 0, 0, r, 0, 0);
  F = Math.min(W * 2.15, V * 1.2); OY = 0; OY = V * 0.235 - see(0, H, 9.16)[1];
}
addEventListener('resize', size); size();

// ---------- sound, made on the phone ----------
let ac;
function tone(f, t, type = 'sine', vol = 0.2, to = f, wait = 0) {
  if (mem.mute || !ac) return; const o = ac.createOscillator(), v = ac.createGain(), n = ac.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); v.gain.setValueAtTime(vol, n); v.gain.exponentialRampToValueAtTime(0.001, n + t); o.connect(v).connect(ac.destination); o.start(n); o.stop(n + t);
}
const fx = { table: () => tone(420, 0.07, 'triangle', 0.25, 260), rim: () => tone(1250, 0.06, 'square', 0.06, 900), side: () => tone(700, 0.06, 'square', 0.05, 500), go: () => tone(260, 0.16, 'sine', 0.12, 620), in: () => { tone(300, 0.12, 'sine', 0.3, 900); [660, 880, 1100].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, f, 0.1 + i * 0.07)); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.2, f, i * 0.12)) };
addEventListener('pointerdown', () => { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); });
const muteText = () => { $('mute').textContent = mem.mute ? '🔇' : '🔊'; $('mute').setAttribute('aria-label', mem.mute ? 'Turn sound on' : 'Turn sound off'); };
$('mute').onclick = () => { mem.mute = !mem.mute; save(); muteText(); }; muteText();

// ---------- drawing ----------
const INK = [['#FF8A5C', '#E8502F', '#A92F17'], ['#4FC3FF', '#1D8AE0', '#0D559A']]; // each side's cups
function oval(x, y, z, r, fill) { const [a, b, k] = see(x, y, z), tilt = Math.min(0.9, Math.abs(CY - y) / Math.hypot(CY - y, z - CZ)); cx.beginPath(); cx.ellipse(a, b, r * k, r * k * tilt, 0, 0, 7); if (fill) { cx.fillStyle = fill; cx.fill(); } return [a, b, r * k, r * k * tilt]; }
function cup(c, ink, lift = 0, fade = 1) {
  const [x, z] = CUPS[c]; cx.globalAlpha = fade;
  if (!lift) oval(x + 0.1, 0, z + 0.05, R * 1.02, 'rgba(20,8,45,.28)');
  const [bx, by, br, bt] = oval(x, lift, z, R * 0.72), [tx, ty, tr, tt] = oval(x, H + lift, z, R);
  const f = cx.createLinearGradient(tx - tr, 0, tx + tr, 0); f.addColorStop(0, ink[1]); f.addColorStop(0.28, ink[0]); f.addColorStop(0.7, ink[1]); f.addColorStop(1, ink[2]);
  cx.beginPath(); cx.moveTo(tx - tr, ty); cx.lineTo(bx - br, by); cx.ellipse(bx, by, br, bt, 0, Math.PI, 0, true); cx.lineTo(tx + tr, ty); cx.fillStyle = f; cx.fill();
  cx.save(); cx.clip(); cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = tr * 0.1; const [mx, my, mr, mt] = oval(x, H * 0.55 + lift, z, R * 0.875); cx.beginPath(); cx.ellipse(mx, my, mr, mt, 0, 0, Math.PI); cx.stroke(); cx.restore();
  cx.beginPath(); cx.ellipse(tx, ty, tr, tt, 0, 0, 7); cx.fillStyle = ink[2]; cx.fill();
  cx.beginPath(); cx.ellipse(tx, ty + tt * 0.28, tr * 0.84, tt * 0.66, 0, 0, 7); cx.fillStyle = '#BFEFFF'; cx.fill();
  cx.beginPath(); cx.ellipse(tx, ty, tr, tt, 0, 0, 7); cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(2, tr * 0.11); cx.stroke(); cx.globalAlpha = 1;
}
function orb([x, y, z]) {
  if (y > 0 && z < FAR && Math.abs(x) < SIDE) oval(x, 0, z, BALL * (1 + y * 0.12), `rgba(20,8,45,${Math.max(0.08, 0.35 - y * 0.06)})`);
  const [a, b, k] = see(x, y, z), r = Math.max(5, BALL * k * 1.12), f = cx.createRadialGradient(a - r * 0.35, b - r * 0.4, r * 0.1, a, b, r); f.addColorStop(0, '#fff'); f.addColorStop(0.6, '#FFF3C4'); f.addColorStop(1, '#E9B949');
  cx.beginPath(); cx.arc(a, b, r, 0, 7); cx.fillStyle = f; cx.fill();
}
const REST = [0, 0.55, 0.35];
function draw(now) {
  requestAnimationFrame(draw);
  const sky = cx.createLinearGradient(0, 0, 0, V); sky.addColorStop(0, '#2B1B5A'); sky.addColorStop(0.3, '#6A2C8F'); sky.addColorStop(0.55, '#3A2270'); cx.fillStyle = sky; cx.fillRect(0, 0, W, V);
  const top = V * 0.115; cx.strokeStyle = 'rgba(255,255,255,.25)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, top); cx.quadraticCurveTo(W / 2, top + 46, W, top); cx.stroke();
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, y = top + 4 * 23 * t * (1 - t) + 7, on = 0.72 + 0.28 * Math.sin(now / 700 + i * 1.9); cx.globalAlpha = on; cx.fillStyle = ['#FFD84D', '#FF8A5C', '#4FC3FF'][i % 3]; cx.beginPath(); cx.arc(W * t, y, 5.5, 0, 7); cx.fill(); cx.globalAlpha = on * 0.2; cx.beginPath(); cx.arc(W * t, y, 14, 0, 7); cx.fill(); cx.globalAlpha = 1; }
  const quad = (a, b, z0, z1, y, fill) => { const p = [see(a, y, z0), see(b, y, z0), see(b, y, z1), see(a, y, z1)]; cx.beginPath(); p.forEach((q, i) => (i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]))); cx.closePath(); cx.fillStyle = fill; cx.fill(); };
  const wood = cx.createLinearGradient(0, see(0, 0, FAR)[1], 0, V); wood.addColorStop(0, '#22A37F'); wood.addColorStop(1, '#0F6E58');
  quad(-SIDE - 0.14, SIDE + 0.14, -2.6, FAR + 0.16, 0, '#FFE9C7'); quad(-SIDE, SIDE, -2.6, FAR, 0, wood); quad(-0.035, 0.035, -2.6, FAR, 0.001, 'rgba(255,255,255,.3)'); quad(-SIDE, SIDE, 5.0, 5.07, 0.001, 'rgba(255,255,255,.45)');
  {
    const seat = solo ? 0 : s ? thrower : 0, ink = INK[1 - seat], items = [];
    for (let c = 0; c < 6; c++) if (shown & (1 << c)) items.push([CUPS[c][1], () => cup(c, ink)]);
    gone = gone.filter((q) => now - q.at < 900); for (const q of gone) { const t = Math.max(0, (now - q.at - 260) / 640); items.push([CUPS[q.c][1], () => cup(q.c, ink, t * t * 2.4 + 0.0001, 1 - t)]); }
    const at = ball ? place(now) : null; if (at) items.push([at[2], () => orb(at)]); else if (mode === 'aim' || mode === 'home') items.push([-1, () => orb(drag ? grip() : REST)]);
    items.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
    if (last && mode === 'aim') { const [a, b, r, t] = oval(last[0], 0.002, last[1], 0.2); cx.beginPath(); cx.ellipse(a, b, r, t, 0, 0, 7); cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 2; cx.setLineDash([4, 4]); cx.stroke(); cx.setLineDash([]); }
    drops = drops.filter((d) => now - d.at < 700); for (const d of drops) { const t = (now - d.at) / 700, [a, b, k] = see(CUPS[d.c][0], H, CUPS[d.c][1]); cx.globalAlpha = 1 - t; for (let i = 0; i < 12; i++) { const q = i * 0.524, v = (0.5 + (i % 3) * 0.22) * k; cx.fillStyle = i % 2 ? '#BFEFFF' : '#FFD84D'; cx.beginPath(); cx.arc(a + Math.cos(q) * v * t, b - v * 1.7 * t + v * 2.1 * t * t + Math.sin(q) * v * 0.3 * t, 4.5, 0, 7); cx.fill(); } cx.globalAlpha = 1; }
    if (mode === 'aim' && !drag && !ball) { const p = see(...REST), t = (now / 1100) % 1; cx.globalAlpha = Math.sin(t * Math.PI) * 0.8; cx.strokeStyle = '#fff'; cx.lineWidth = 5; cx.lineCap = cx.lineJoin = 'round'; const y = p[1] - 34 - t * 46; cx.beginPath(); cx.moveTo(p[0] - 13, y + 11); cx.lineTo(p[0], y); cx.lineTo(p[0] + 13, y + 11); cx.stroke(); cx.globalAlpha = 1; }
  }
}
let thrower = 0;
const grip = () => { const p = see(...REST), k = p[2]; return [(drag.x - p[0]) / k, REST[1] - (drag.y - p[1]) / k * 0.9, REST[2]]; };

// ---------- one throw, shown ----------
function place(now) {
  const t = Math.max(0, now - ball.t0) / 1000 * 60 * (FAST ? 12 : 1), i = Math.floor(t);
  while (ball.hits.length && ball.hits[0].i / 4 <= t) fx[ball.hits.shift().kind]();
  if (i >= ball.path.length - 1) { const b = ball; ball = null; setTimeout(() => b.done(b.res), 0); return null; }
  const a = ball.path[i], b = ball.path[i + 1], f = t - i; return a.map((v, j) => v + (b[j] - v) * f);
}
const show = (t, cups) => new Promise((done) => { const res = fly(t, cups, [REST.slice()]); last = null; const land = res.hits.find((h) => h.kind === 'table'); fx.go();
  ball = { t0: performance.now(), path: res.path, hits: res.hits.slice(), res, done: (r) => { if (r.cup >= 0) { shown &= ~(1 << r.cup); gone.push({ c: r.cup, at: performance.now() }); drops.push({ c: r.cup, at: performance.now() }); fx.in(); navigator.vibrate?.(30); } else if (land) last = [land.x, land.z]; done(r); } }; });
const wait = (ms) => new Promise((r) => setTimeout(r, FAST ? ms / 10 : ms));
function shout(t) { const e = $('shout'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }

// ---------- flicking ----------
let trail = [];
const BOTTOM = () => see(...REST);
cv.addEventListener('pointerdown', (e) => { if (mode !== 'aim' || ball || drag) return; const p = BOTTOM(); if (e.clientY < p[1] - V * 0.2) return; drag = { x: p[0], y: p[1], sx: e.clientX, sy: e.clientY, id: e.pointerId }; trail = [[e.clientX, e.clientY, e.timeStamp]]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const p = BOTTOM(); drag.x = p[0] + e.clientX - drag.sx; drag.y = Math.min(V - 20, p[1] + e.clientY - drag.sy); trail.push([e.clientX, e.clientY, e.timeStamp]); });
const drop = (e) => { if (drag && e.pointerId === drag.id) { drag = null; trail = []; } };
cv.addEventListener('pointercancel', drop);
cv.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return; trail.push([e.clientX, e.clientY, e.timeStamp]);
  const end = trail.at(-1), near = trail.filter((q) => end[2] - q[2] <= 110), from = near.length > 1 ? near[0] : trail.at(-2), dy = from[1] - end[1], dx = end[0] - from[0], dt = Math.max(8, end[2] - from[2]) / 1000;
  const speed = dy / V / dt; drop(e);
  if (dy < 12 || speed < 0.35) { $('tip').textContent = 'Flick the ball up toward the cups'; return; }
  // Speed gives distance, softly, so different phones feel alike. Direction is exactly where the finger went.
  const z = Math.min(11.3, Math.max(4.5, 8.3 + 1.75 * Math.log(speed / 1.9))), b = BOTTOM(), rim = see(0, H, z), x = (b[0] + (dx / dy) * (b[1] - rim[1]) - W / 2) / rim[2];
  toss(aim(Math.max(RANGE.x[0], Math.min(RANGE.x[1], x)), z, solo ? shown : s.cups[s.seat]));
});

async function toss(t) {
  if (mode !== 'aim') return; mode = 'fly'; $('tip').textContent = '';
  if (solo) { solo.n++; const r = await show(t, shown); call(r); hud(); await wait(650); if (!shown) return soloEnd(); mode = 'aim'; tip(); return; }
  const cups = s.cups[s.seat], turn = s.turn;
  g.throws.push(t); keep(); // saved before the ball lands, so closing the page cannot undo a throw
  const after = walk(g.throws), r = await show(t, cups); s = after; hud(); call(r); await wait(r.cup >= 0 ? 950 : 650);
  if (s.winner !== null || s.turn !== turn) return finish();
  if (s.left === 3 && !s.last) { shout('3 more balls!'); await wait(700); }
  mode = 'aim'; hud(); tip();
}
const YES = ['Splash!', 'Got it!', 'Nice throw!', 'Yes!'];
function call(r) { if (r.cup >= 0) shout(YES[(Math.random() * 4) | 0]); else if (r.hits.some((h) => h.kind === 'rim')) shout('So close!'); else shout(last ? (last[1] < 6.7 ? 'Too soft' : last[1] > 9.8 ? 'Too hard' : 'Missed') : 'Too far'); }

// ---------- words on screen ----------
const me = () => g.seat, them = () => 1 - g.seat;
const friend = () => g.names[them()] || 'your friend', Friend = () => g.names[them()] || 'Your friend';
const count = (m) => [0, 1, 2, 3, 4, 5].filter((c) => m & (1 << c)).length;
function tip() { $('tip').textContent = solo ? 'Flick the ball up into the cups' : s.last ? 'Last chance! Keep hitting or it’s over' : `${s.left} ${s.left === 1 ? 'ball' : 'balls'} left. Flick up to throw`; }
function hud() {
  $('hud').hidden = false; const put = (i, name, line, on) => { const e = $('w' + i); e.hidden = false; e.children[0].textContent = name; e.children[1].textContent = line; e.classList.toggle('on', on); };
  if (solo) { put(0, 'Practice', `${count(shown)} cups left`, true); put(1, `${solo.n} ${solo.n === 1 ? 'throw' : 'throws'}`, mem.best ? `Best: ${mem.best}` : 'Clear all 6', false); return; }
  const left = (i) => { const n = count(s.cups[i]); return n ? `${n} to hit` : 'All hit!'; };
  put(0, 'You', left(me()), s.winner === null && s.seat === me()); put(1, Friend(), left(them()), s.winner === null && s.seat === them());
}
function sheet(parts) { const c = $('card'); c.replaceChildren(...parts); $('shout').classList.remove('pop'); $('sheet').hidden = false; $('tip').textContent = ''; }
const el = (tag, text, cls, on) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (on) e.onclick = on; return e; };
const close = () => { $('sheet').hidden = true; };

function nameBox() { const l = el('label', 'Your name (your friend will see it)'), i = el('input'); i.id = 'name'; i.maxLength = 14; i.autocomplete = 'off'; i.value = mem.name; i.placeholder = 'Type your name'; i.oninput = () => { mem.name = cleanName(i.value); save(); }; l.append(i); return l; }

function home() {
  mode = 'home'; g = s = solo = null; shown = ALL; thrower = 0; ball = null; last = null; $('hud').hidden = true; if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  const parts = [el('h1', 'Cup Duel'), el('p', 'Hit all 6 cups before your friend does. Take turns in any chat.'), nameBox(), el('button', 'Challenge a friend', 'go', fresh), el('button', 'Practice', '', practice)];
  const list = Object.values(mem.games).map((x) => [x, walk(x.throws)]).filter(([, q]) => q && q.winner === null).sort((a, b) => b[0].at - a[0].at).slice(0, 8);
  if (list.length) { const box = el('div'); box.id = 'games'; for (const [x, q] of list) { const n = x.names[1 - x.seat]; box.append(el('button', q.seat === x.seat ? `Your turn${n ? ' against ' + n : ''}` : `Waiting for ${n || 'a friend'}`, '', () => resume(x))); } parts.push(el('small', 'Your matches'), box); }
  parts.push(el('small', 'No account. Your name and matches stay on this phone and in the links you send.'));
  sheet(parts);
}
$('home').onclick = home;
function fresh() { solo = null; g = { id: newId(6), pair: '', seat: 0, throws: [], names: [mem.name, ''], at: 0 }; s = walk([]); turn(); }
function practice() { g = { solo: true }; s = null; solo = { n: 0 }; shown = ALL; thrower = 0; last = null; close(); mode = 'aim'; hud(); tip(); }
function soloEnd() { const best = !mem.best || solo.n < mem.best; if (best) { mem.best = solo.n; save(); } fx.win(); mode = 'end'; sheet([el('h1', `Cleared in ${solo.n} throws`), el('p', best ? 'That’s your best yet. Think a friend can beat you?' : `Your best is ${mem.best}.`), el('button', 'Challenge a friend', 'go', fresh), el('button', 'Practice again', '', practice), el('button', 'Home', '', home)]); }
function turn() { close(); last = null; thrower = me(); shown = s.cups[me()]; mode = 'aim'; hud(); tip(); }
function resume(x) { solo = null; g = x; s = walk(g.throws); if (s.winner !== null || s.seat !== me()) finish(true); else turn(); }

const linkOf = () => `${location.origin}${location.pathname}#${write(g)}`;
function words() {
  const n = s.log.filter((l) => l.turn === s.log.at(-1).turn && l.cup >= 0).length;
  if (s.winner === 'draw') return 'It’s a draw in Cup Duel! See my throws:';
  if (s.winner !== null) return s.winner === me() ? 'I won our Cup Duel! 🏆 See my last throws:' : 'You won our Cup Duel! 🏆 See how it ended:';
  if (s.last) return 'I hit all 6 cups! 😱 You get one last chance:';
  return g.throws.length && s.turn === 1 ? `I hit ${n} ${n === 1 ? 'cup' : 'cups'}. Can you beat me? 🎯 Play here, no install:` : `I hit ${n} ${n === 1 ? 'cup' : 'cups'}. Your turn! 🎯`;
}
function finish(again) {
  mode = 'end'; thrower = s.log.at(-1).seat; shown = s.cups[thrower]; hud(); const over = s.winner !== null, mine = s.log.at(-1).seat === me(), n = s.log.filter((l) => l.turn === s.log.at(-1).turn && l.cup >= 0).length, parts = [];
  if (over) { const won = s.winner === me(); if (won && !again) fx.win(); parts.push(el('h1', s.winner === 'draw' ? 'It’s a draw!' : won ? 'You won! 🏆' : `${Friend()} won`), el('p', s.winner === 'draw' ? 'You both hit all 6 cups.' : won ? 'You cleared the cups first.' : 'So close. Want another go?')); }
  else parts.push(el('h1', again ? `Waiting for ${friend()}` : s.last ? 'All 6 cups hit!' : n === 0 ? 'No cups this time' : `You hit ${n} ${n === 1 ? 'cup' : 'cups'}!`), el('p', again ? 'They haven’t sent their turn back yet. When they do, open their new link.' : s.last ? `${Friend()} gets one last chance. Send it now.` : `Now send the turn to ${friend()}.`));
  if (mine) {
    if (!g.names[me()]) parts.push((() => { const l = nameBox(); l.querySelector('input').addEventListener('input', () => { g.names[me()] = mem.name; keep(); }); return l; })());
    parts.push(el('button', over ? 'Show them on WhatsApp' : 'Send on WhatsApp', 'wa', () => open(`https://wa.me/?text=${encodeURIComponent(`${words()}\n${linkOf()}`)}`, '_blank', 'noopener')), el('button', 'Send another way', '', other));
  }
  if (over) parts.push(el('button', 'Play again', mine ? '' : 'go', fresh));
  parts.push(el('button', 'Home', '', home)); sheet(parts);
}
async function other(e) {
  const text = `${words()}\n${linkOf()}`, b = e.currentTarget;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = 'Copied! Paste it in any chat'; } } catch (x) { if (x?.name !== 'AbortError') b.textContent = 'Couldn’t copy. Try WhatsApp'; }
}

// ---------- opening a link ----------
const starts = (long, short) => short.every((t, i) => long[i] && long[i][0] === t[0] && long[i][1] === t[1]);
function arrive() {
  const text = location.hash.slice(1); if (!text) return home();
  const got = read(text); solo = null; ball = null;
  if (!got) { home(); $('card').children[1].textContent = 'That link isn’t complete. Ask your friend to send it again.'; return; }
  const all = Object.values(mem.games), q = walk(got.throws); let have = got.pair ? mem.games[got.id + got.pair] : all.find((x) => x.id === got.id && x.seat === 1) ?? mem.games[got.id];
  if (have && !(got.throws.length > have.throws.length && starts(got.throws, have.throws))) { // nothing newer in this link
    for (const i of [0, 1]) if (i !== have.seat && got.names[i]) have.names[i] = got.names[i];
    return resume(have);
  }
  let seat, seen;
  if (have) { seat = have.seat; seen = have.throws.length; }
  else if (got.pair && mem.games[got.id]?.seat === 0) { seat = 0; seen = mem.games[got.id].throws.length; if (!starts(got.throws, mem.games[got.id].throws)) return home(); }
  else { seat = q.winner === null ? q.seat : 1 - q.log.at(-1).seat; seen = q.log.findIndex((l) => l.turn === q.log.at(-1).turn); }
  g = { ...got, seat, pair: got.pair || newId(4), at: 0 }; if (mem.name) g.names[seat] = mem.name; s = q;
  if (q.log.at(-1).seat === seat) { keep(); return finish(true); }
  greet(seen);
}
function greet(seen) {
  const from = walk(g.throws.slice(0, seen)); thrower = from.seat; shown = from.cups[thrower]; mode = 'watch'; const now = s; s = from; hud(); s = now;
  const n = s.log.slice(seen).filter((l) => l.cup >= 0).length, first = s.turn === 1 && !s.last;
  const parts = [el('h1', first ? `${Friend()} challenged you!` : `${Friend()} hit ${n} ${n === 1 ? 'cup' : 'cups'}`), el('p', first ? 'Watch their throws, then beat them. Hit all 6 cups first to win.' : 'Watch their throws, then it’s your turn.')];
  if (!g.names[me()]) { const l = nameBox(); l.querySelector('input').addEventListener('input', () => { g.names[me()] = mem.name; }); parts.push(l); }
  parts.push(el('button', 'Watch and play', 'go', async () => {
    close(); keep(); const mine = g; $('tip').textContent = `${Friend()}’s throws`;
    for (let i = seen; i < g.throws.length; i++) { const cups = walk(g.throws.slice(0, i)).cups[thrower], r = await show(g.throws[i], cups); if (g !== mine) return; call(r); await wait(750); if (g !== mine) return; }
    if (s.winner !== null || s.seat !== me()) return finish(); shout(s.last ? 'Last chance!' : 'Your turn!'); await wait(700); if (g === mine) turn();
  })); sheet(parts);
}
addEventListener('hashchange', () => { if (location.hash) arrive(); });
if (FAST) window.__duel = { state: () => ({ mode, seat: g?.seat, n: g?.throws?.length, s, shown, solo }), link: () => linkOf(), see, cups: CUPS, H, max: MAX_THROWS };
requestAnimationFrame(draw); arrive();
