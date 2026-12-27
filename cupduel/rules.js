// The rules, the ball's flight and the links. No page code here, so it can be tested with node.
// The flight uses only + - * / and sqrt, which every phone works out identically, so a friend sees exactly the throw you made.
export const R = 0.46, H = 1.1, BALL = 0.17, FAR = 10.6, SIDE = 2.7, ALL = 63, PER_TURN = 3, MAX_THROWS = 160;
export const CUPS = [[0, 7.4], [-0.5, 8.28], [0.5, 8.28], [-1, 9.16], [0, 9.16], [1, 9.16]];
const G = 10, UP = 5.2, START = 1.5, DT = 1 / 240;
/** Time a throw takes to come down to the cups' rims. */
export const REACH = (UP + Math.sqrt(UP * UP + 2 * G * (START - H))) / (2 * G) * 2;
export const RANGE = { x: [-2.4, 2.4], z: [3.5, 11.5] };
const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
const pack = (v, r) => Math.round(((clamp(v, r) - r[0]) / (r[1] - r[0])) * 4095);
const unpack = (n, r) => r[0] + (n / 4095) * (r[1] - r[0]);
export const makeThrow = (vx, vz) => [pack(vx, RANGE.x), pack(vz, RANGE.z)];

/** Follows one throw. Gives the cup it lands in (-1 for a miss), and the path and bounces when asked. */
export function fly([a, b], cups, path) {
  let x = 0, y = START, z = 0, vx = unpack(a, RANGE.x), vz = unpack(b, RANGE.z), vy = UP, bounces = 0;
  const hits = [];
  for (let i = 0; i < 1100; i++) {
    vy -= G * DT; x += vx * DT; y += vy * DT; z += vz * DT;
    if (y < BALL && vy < 0 && x > -SIDE && x < SIDE && z < FAR) {
      y = BALL; vy = -vy * 0.68; vx *= 0.86; vz *= 0.8; bounces++;
      hits.push({ i, kind: 'table', x, z });
      if (bounces > 3) break;
    }
    if (z > 6.5 && y < H + BALL) {
      for (let c = 0; c < 6; c++) {
        if (!(cups & (1 << c))) continue;
        const dx = x - CUPS[c][0], dz = z - CUPS[c][1], d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
        if (d > R + BALL) continue;
        if (y < H - 0.06 && d < R) return { cup: c, path, hits, end: i };
        const ux = dx / d, uz = dz / d;
        if (y >= H - 0.06) {
          // The rim is a thin ring: bounce off its nearest point.
          const rx = x - (CUPS[c][0] + ux * R), ry = y - H, rz = z - (CUPS[c][1] + uz * R), m = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1e-6;
          if (m < BALL) {
            const nx = rx / m, ny = ry / m, nz = rz / m, into = vx * nx + vy * ny + vz * nz;
            x += nx * (BALL - m); y += ny * (BALL - m); z += nz * (BALL - m);
            if (into < 0) {
              vx -= 1.5 * into * nx; vy -= 1.5 * into * ny; vz -= 1.5 * into * nz;
              hits.push({ i, kind: 'rim', cup: c });
            }
          }
        } else {
          // The outside of a cup.
          const into = vx * ux + vz * uz;
          x = CUPS[c][0] + ux * (R + BALL); z = CUPS[c][1] + uz * (R + BALL);
          if (into < 0) { vx -= 1.5 * into * ux; vz -= 1.5 * into * uz; hits.push({ i, kind: 'side', cup: c }); }
        }
      }
    }
    if (path && i % 4 === 0) path.push([x, y, z]);
    if (y < -4 || z < -2) break;
  }
  return { cup: -1, path, hits, end: 1100 };
}

/** Works out the whole match from its throws. Seat 0 started it. `last` means one side is done and the other has a last chance. */
export function walk(throws) {
  const s = { cups: [ALL, ALL], seat: 0, turn: 0, left: PER_TURN, streak: 0, last: false, winner: null, log: [], fresh: true };
  for (const t of throws) {
    if (s.winner !== null) return null;
    const { cup } = fly(t, s.cups[s.seat]), hit = cup >= 0;
    if (hit) s.cups[s.seat] &= ~(1 << cup);
    s.log.push({ seat: s.seat, turn: s.turn, cup });
    s.left--; s.fresh = false;
    if (hit) s.streak++;
    const done = s.cups[s.seat] === 0;
    if (s.last) {
      if (done) s.winner = 'draw';
      else if (!hit) s.winner = 0;
      else s.left = 1;
    } else if (done && s.seat === 1) s.winner = 1;
    else if (done) { next(s); s.last = true; s.left = 1; }
    else if (s.left === 0) { if (s.streak === PER_TURN) { s.left = PER_TURN; s.streak = 0; } else next(s); }
  }
  return s;
}
function next(s) { s.seat = 1 - s.seat; s.turn++; s.left = PER_TURN; s.streak = 0; s.fresh = true; }

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const two = (n) => ABC[n >> 6] + ABC[n & 63];
const sum = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) % 262139; return ABC[h >> 12 & 63] + ABC[h >> 6 & 63] + ABC.slice(0, 62)[h % 62]; };
export const cleanName = (n) => String(n ?? '').replace(/[\u0000-\u001f\u007f.~<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
const nameOut = (n) => encodeURIComponent(cleanName(n).toWellFormed?.() ?? cleanName(n)).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16));
export const newId = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ABC[b % 62]).join('');

/** A match as text for a link: everything is inside it, so no server is needed. */
export function write(g) {
  const body = ['1', g.id, g.pair || '-', g.throws.map(([a, b]) => two(a) + two(b)).join(''), nameOut(g.names[0]) || '-', nameOut(g.names[1]) || '-'].join('.');
  return `${body}.${sum(body)}`;
}
/** Reads a link's text. Anything damaged or impossible gives null. */
export function read(text) {
  try {
    const at = text.lastIndexOf('.'), body = text.slice(0, at), p = body.split('.');
    if (sum(body) !== text.slice(at + 1) || p.length !== 6 || p[0] !== '1') return null;
    if (!/^\w{6}$/.test(p[1]) || !/^(-|\w{4})$/.test(p[2]) || !/^([\w-]{4})+$/.test(p[3]) || p[3].length > MAX_THROWS * 4) return null;
    const n = (i) => ABC.indexOf(p[3][i]) * 64 + ABC.indexOf(p[3][i + 1]), throws = [];
    for (let i = 0; i < p[3].length; i += 4) throws.push([n(i), n(i + 2)]);
    const s = walk(throws);
    if (!s || !(s.fresh || s.winner !== null)) return null; // links are only made when a turn is finished
    const name = (t) => (t === '-' ? '' : cleanName(decodeURIComponent(t)));
    return { id: p[1], pair: p[2] === '-' ? '' : p[2], throws, names: [name(p[4]), name(p[5])] };
  } catch { return null; }
}

/** Turns an aimed spot into a throw. A gentle nudge toward the nearest cup makes up for clumsy fingers; the ball itself is never pulled. */
export const HELP = 0.42;
export function aim(x, z, cups) {
  let best = 1.1, to = null;
  for (let c = 0; c < 6; c++) if (cups & (1 << c)) {
    const d = Math.sqrt((x - CUPS[c][0]) ** 2 + (z - CUPS[c][1]) ** 2);
    if (d < best) { best = d; to = CUPS[c]; }
  }
  if (to) { x += (to[0] - x) * HELP; z += (to[1] - z) * HELP; }
  return makeThrow(x / REACH, z / REACH);
}
