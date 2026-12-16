// The colouring pictures. Each picture is a list of shapes in back-to-front order.
// Shape kinds: { p, c, part }  colourable area (c = colour name it should be; part = unicorn part for the 3D unicorn)
//              { p, fixed }     filled, not colourable (eyes, highlights)
//              { p, deco, lw }  a line only (lashes, smile, curls)
// Every picture has its own unicorn character: own head shape, eyes, mane, horn, body and outfit
// (see the `uni()` options below), and Mommy is a free public-domain drawing (js/art-arousaland.js).
// `defaults` gives colours for unicorn parts the picture does not show (used by the 3D unicorn);
// '=head0' means "the colour she gave the head".
import { path, ell, circ, rrect, poly, star, heart, xf, petals, line, blob, curve, ribbon, spiral, puff } from './shapes.js';
import { R, F, sky, rainbow, sparkle, butterfly, balloon, bubble, fish, seaweed, shell, castle } from './scenery.js';
import { OLD_PICS } from './pictures-old.js';
import { AROUSALAND } from './art-arousaland.js';
import { placeArt, artPoint, groups } from './art.js';
import * as GDJ_PEG from './art/pegasus-gdj.js';

export const COLOURS = {
  red: '#ff5470', orange: '#ff9a3c', yellow: '#ffe14d', green: '#5fd068', mint: '#a6f0cf', teal: '#33c9c4',
  blue: '#4aa3ff', lightblue: '#aee0ff', navy: '#34408f', purple: '#a463ff', lilac: '#dcbcff', pink: '#ff7fc0',
  lightpink: '#ffd3ea', peach: '#ffd2ae', brown: '#b57e55', gold: '#ffbd2e', white: '#ffffff',
};
export const COLOUR_ORDER = Object.keys(COLOURS);
export const EXTRA_COLOURS = ['#ff2d55', '#ff6b00', '#00c389', '#0a84ff', '#bf5af2', '#ff9ff3', '#000000', '#8e8e93'];

const INK = '#3b2650';
// place a free drawing from js/art/ (see js/art.js)
const art = (s, A, o) => placeArt(s, A.ART, A.VB, { COLOURS, ...o });
// extras drawn on top of a free drawing get that artist's line colour and width (shapes from index n0 on)
function lineStyle(s, n0, lc, sw) {
  for (let i = n0; i < s.length; i++) { s[i].lc = lc; if (s[i].deco) s[i].lw = Math.min(s[i].lw || 4, sw); else s[i].sw = sw; }
}
import * as VALENTINE from './art/kawaii-valentine.js';
import * as SLEEPY from './art/sleepy-hyperslower.js';
import * as SITTING from './art/sitting-gdj.js';
import * as HAPPY from './art/happy-horse.js';
import * as SCHADE from './art/walk-schade.js';
import * as CHANELLE from './art/pastel-chanelle.js';
import * as HIRNLICHT from './art/standing-hirnlicht.js';
import * as BUNNY from './art/bunny-walnutty.js';
import * as MAHUA from './art/rearing-mahua.js';

// ---------- drawing kit: r = colour area, f = fixed fill, d = line; all through matrix m ----------
const M = (x = 0, y = 0, sc = 1, flip = false, rot = 0) => new DOMMatrix().translate(x, y).rotate(rot).scale(flip ? -sc : sc, sc);
function kit(s, m = M(), uid = 0) {
  return {
    r: (p, c, part) => s.push(part ? { p: xf(p, m), c, part, uid } : { p: xf(p, m), c }),
    f: (p, fill, nl = false) => s.push({ p: xf(p, m), fixed: fill, nl }),
    d: (p, lw = 4) => s.push({ p: xf(p, m), deco: true, lw }),
  };
}
// rotate point (px, py) by ang degrees, then move to (x, y)
const rp = (x, y, ang, px, py) => { const a = (ang * Math.PI) / 180; return [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]; };
// soft ground shadow under a figure
const shadow = (s, x, y, rx) => F(s, ell(x, y, rx, rx * 0.15), 'rgba(59,38,80,0.13)', true);

// ---------- eyes (dir = 1 lashes to the right, -1 to the left) ----------
function lashes(k, x, y, rx, ry, dir, len = 0.5, n = 3) {
  const set = n === 3 ? [[-70, len], [-45, len * 1.1], [-20, len * 0.95]] : [[-75, len], [-55, len * 1.1], [-35, len * 1.15], [-15, len * 0.95]];
  for (const [a, l] of set) {
    const t = (a * Math.PI) / 180, px = x + dir * Math.cos(t) * rx, py = y + Math.sin(t) * ry;
    const ex = px + dir * Math.cos(t - 0.25) * rx * l, ey = py + Math.sin(t - 0.25) * ry * l * 0.8;
    k.d(curve([[px, py], [(px + ex) / 2 + dir * 2, (py + ey) / 2 - 3], [ex, ey]]), 5);
  }
}
// a big shiny open eye
function eye(k, x, y, rx, ry, dir = 1, lash = true) {
  k.f(ell(x, y, rx, ry), INK);
  k.f(ell(x + dir * rx * 0.28, y - ry * 0.36, rx * 0.42, ry * 0.32, -0.3 * dir), '#ffffff', true);
  k.f(circ(x - dir * rx * 0.32, y + ry * 0.42, rx * 0.2), '#ffffff', true);
  if (lash) lashes(k, x, y, rx, ry, dir);
}
// eye with a twinkle (4-point star highlight) and long lashes
function sparkleEye(k, x, y, rx, ry, dir) {
  k.f(ell(x, y, rx, ry), INK);
  k.f(star(x + dir * rx * 0.18, y - ry * 0.28, rx * 0.62, rx * 0.17, 4, 0), '#ffffff', true);
  k.f(circ(x - dir * rx * 0.36, y + ry * 0.48, rx * 0.17), '#ffffff', true);
  lashes(k, x, y, rx, ry, dir, 0.75, 4);
}
// eye with a big white star inside
function starEye(k, x, y, rx, ry, dir) {
  k.f(ell(x, y, rx, ry), INK);
  k.f(star(x, y - ry * 0.12, rx * 0.66, rx * 0.3), '#ffffff', true);
  k.f(circ(x - dir * rx * 0.4, y + ry * 0.62, rx * 0.13), '#ffffff', true);
  lashes(k, x, y, rx, ry, dir, 0.55);
}
// round baby eye: no lashes, two big shines, little brow
function roundEye(k, x, y, r, dir) {
  k.f(circ(x, y, r), INK);
  k.f(circ(x + dir * r * 0.3, y - r * 0.35, r * 0.38), '#ffffff', true);
  k.f(circ(x - dir * r * 0.35, y + r * 0.4, r * 0.17), '#ffffff', true);
  k.d(curve([[x - r * 0.7, y - r * 1.5], [x, y - r * 1.75], [x + r * 0.7, y - r * 1.55]]), 4.5);
}
// a closed, sleeping eye (a smile-shaped line with lashes underneath)
function sleepyEye(k, x, y, w, dir = 1) {
  k.d(curve([[x - w, y - 4], [x, y + w * 0.42], [x + w, y - 4]]), 5.5);
  for (const t of [0.2, 0.45, 0.7, 0.92]) {
    const px = x - w + 2 * w * t, py = y + Math.sin(Math.PI * t) * w * 0.4;
    k.d(line([[px, py + 2], [px + dir * 6, py + 16]]), 4);
  }
}
// a happy closed eye (upside-down U) with lashes
function happyEye(k, x, y, w, dir = -1) {
  k.d(curve([[x - w, y + 6], [x, y - w * 0.5], [x + w, y + 6]]), 6);
  const ex = x + dir * w;
  k.d(line([[ex, y + 4], [ex + dir * 14, y - 4]]), 4.5);
  k.d(line([[ex - dir * 4, y - 6], [ex + dir * 8, y - 18]]), 4.5);
}
// horn: a soft cone with swirl lines; base centre (x, y), length L, width w, angle from straight up
function horn(k, x, y, L, w, ang, c, part = 'horn', swirls = [0.22, 0.45, 0.66]) {
  const P = (px, py) => rp(x, y, ang, px, py);
  k.r(blob([P(-w / 2, 4), P(-w * 0.3, -L * 0.5), P(0, -L), P(w * 0.3, -L * 0.5), P(w / 2, 4), P(0, 10)], 0.7), c, part);
  for (const t of swirls) {
    const hw = (w / 2) * (1 - t) * 0.96;
    k.d(curve([P(-hw, -L * t + 6), P(0, -L * t - 2), P(hw, -L * t - 10)]), 3.5);
  }
}
// a bow: two loops and a knot (size sz, turned ang degrees)
function bow(k, x, y, sz, c, ang = 0, knot, part) {
  // part: name for the 3D unicorn (e.g. 'bowtie' -> bowtie0..3, knot 'bowknot0')
  const P = (px, py) => rp(x, y, ang, px * sz, py * sz);
  k.r(blob([P(-0.2, 0), P(-1.1, -0.75), P(-1.35, 0), P(-1.1, 0.75)], 0.75), c, part);
  k.r(blob([P(0.2, 0), P(1.1, -0.75), P(1.35, 0), P(1.1, 0.75)], 0.75), c, part);
  k.r(blob([P(-0.15, 0.25), P(-0.55, 1.25), P(-0.2, 1.2)], 0.6), c, part);
  k.r(blob([P(0.15, 0.25), P(0.55, 1.25), P(0.2, 1.2)], 0.6), c, part);
  k.r(circ(x, y, sz * 0.34), knot || c, part && 'bowknot');
  k.d(curve([P(-0.45, -0.1), P(-0.8, -0.25), P(-1.05, -0.15)]), 3);
  k.d(curve([P(0.45, -0.1), P(0.8, -0.25), P(1.05, -0.15)]), 3);
}
// cute flower (petals + middle)
function bloom(k, x, y, r, pc, cc = 'yellow', n = 5, part) {
  k.r(petals(x, y, r, n), pc, part);
  k.r(circ(x, y, r * 0.36), cc, part && part + 'c');
}
function leaf(k, x, y, len, ang, c = 'green') {
  const a = (ang * Math.PI) / 180, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
  const nx = -Math.sin(a) * len * 0.32, ny = Math.cos(a) * len * 0.32;
  k.r(blob([[x, y], [(x + ex) / 2 + nx, (y + ey) / 2 + ny], [ex, ey], [(x + ex) / 2 - nx, (y + ey) / 2 - ny]], 0.8), c);
}
// a scallop shell (fan) pointing up, base at (x, y)
function fan(k, x, y, r, c, ang = 0) {
  const P = (px, py) => rp(x, y, ang, px * r, py * r);
  k.r(blob([P(0, 0.15), P(-0.9, -0.55), P(-0.5, -1.05), P(0, -1.15), P(0.5, -1.05), P(0.9, -0.55)], 0.55), c);
  for (const dx of [-0.45, 0, 0.45]) k.d(line([P(0, 0.05), P(dx, -0.95)]), 3);
}

// ---------- 1. Kawaii unicorn: front view, sitting, big head ----------
function kawaii() {
  const s = []; sky(s, 'lightpink');
  const k = kit(s);
  R(s, puff(150, 130, 230, 110), 'white'); R(s, puff(860, 170, 220, 100), 'white');
  for (const [x, y, r, c] of [[110, 330, 30, 'red'], [905, 360, 32, 'purple'], [250, 250, 18, 'pink'], [770, 290, 18, 'pink']]) R(s, heart(x, y, r), c);
  for (const [x, y, r] of [[300, 70, 26], [700, 60, 24], [60, 470, 20], [950, 520, 20]]) R(s, star(x, y, r), 'yellow');
  R(s, path('M -20 590 C 200 560 400 600 600 585 C 800 570 900 590 1020 580 L 1020 720 L -20 720 Z'), 'mint');
  bloom(k, 140, 625, 34, 'purple'); bloom(k, 250, 665, 24, 'orange'); bloom(k, 860, 630, 34, 'blue'); bloom(k, 955, 670, 22, 'red');
  // "Valentine Unicorn" (FreeSVG, CC0): chunky kawaii sticker with thick black lines, hugging a heart
  art(s, VALENTINE, { x: 215, y: 62, w: 570, ink: '#1a1a1a', areas: {
    0: ['red', 'mark'], 1: ['lightblue', 'head'], 2: ['lightblue', 'body'], 3: ['pink', 'mane'], 4: ['lightblue', 'leg'], 5: ['lightblue', 'leg'],
    6: ['lilac', 'hoof'], 7: ['lilac', 'hoof'], 8: ['purple', 'tail'], 9: ['lilac', 'hoof'], 10: ['lilac', 'hoof'], 11: ['purple', 'mane'],
    12: ['pink', 'earin'], 13: ['pink', 'earin'], 14: ['blue', 'mane'], 15: ['yellow', 'mane'], 16: ['lightblue', 'ear'], 17: ['lightblue', 'ear'],
    18: ['lilac', 'mane'], 19: ['pink', 'tail'], 20: ['lightblue', 'ear'], 21: ['mint', 'mane'], 22: ['lightblue', 'ear'], 23: ['lightblue', 'mane'],
    24: ['yellow', 'horn'], 25: ['pink', 'mane'], 26: ['gold', 'horn'], 27: ['yellow', 'horn'], 28: ['purple', 'mane'], 29: ['gold', 'horn'],
    30: ['blue', 'tail'], 31: ['gold', 'horn'], 32: ['teal', 'mane'] } });
  return s;
}

// ---------- side-view unicorn kit (faces right; flip = faces left) ----------
// Options that make each character her own:
//   head:  'long' (elegant, long nose) | 'baby' (round, short nose) | 'chibi' (baby head, extra big)
//   eyes:  'open' | 'sparkle' | 'star' | 'round' | 'sleepy' | 'happy'      mouth: 'smile' | 'open' | 'tongue'
//   mane:  'flow' | 'stream' | 'curly' | 'tufts' | 'braid' | 'pigtails' | 'wave'
//   horn:  'spiral' | 'nub' | 'star'          tail: 'flow' | 'curly' | 'tufts'
//   chub:  body fullness (1 = normal)         acc: list of outfit pieces (see uAccHead / uAccBody)
const TAU = Math.PI * 2;
const P0 = (m, x, y) => { const q = m.transformPoint(new DOMPoint(x, y)); return [q.x, q.y]; };
const UCOL = { body: 'white', mane: ['pink', 'purple', 'blue', 'lilac'], tail: ['purple', 'pink', 'blue'], hoof: 'lilac', horn: 'gold',
  earin: 'pink', snout: 'lightpink', cheek: 'pink', mark: 'yellow', wing: 'lilac', crown: 'gold', gem: 'blue', bow: 'pink', acc: 'purple', acc2: 'yellow' };
const HEADS = {
  long: { head: [[-85, -30], [-62, -80], [0, -98], [58, -82], [98, -45], [132, -8], [152, 38], [136, 80], [76, 96], [0, 92], [-55, 72], [-88, 28]],
    snout: [[90, 14], [134, -4], [154, 38], [136, 80], [80, 94], [64, 56]], nose: [[140, 26], [149, 34], [144, 44]], mouth: [[76, 68], [104, 84], [132, 70]],
    eye: [26, -16], cheek: [28, 48], hb: [14, -92] },
  baby: { head: [[-94, -22], [-74, -76], [-16, -106], [50, -94], [94, -54], [114, -4], [116, 44], [92, 84], [32, 100], [-34, 94], [-80, 62], [-98, 20]],
    snout: [[70, 26], [108, 14], [122, 48], [106, 84], [62, 94], [48, 62]], nose: [[108, 32], [116, 40], [112, 48]], mouth: [[62, 72], [84, 84], [106, 74]],
    eye: [30, -14], cheek: [18, 52], hb: [8, -100] },
};
// leg centre lines [hip, knee, foot]: far back, far front, near back, near front
const LEGS = {
  stand: [[[-90, 20], [-96, 100], [-98, 165]], [[50, 25], [52, 100], [54, 165]], [[-40, 35], [-38, 105], [-40, 165]], [[96, 35], [100, 105], [102, 165]]],
  prance: [[[-90, 20], [-112, 95], [-124, 162]], [[50, 25], [56, 100], [60, 165]], [[-40, 35], [-36, 105], [-34, 165]], [[96, 35], [148, 80], [126, 128]]],
  fly: [[[-75, 20], [-50, 104], [-4, 150]], [[60, 25], [132, 14], [196, -18]], [[-50, 35], [-92, 112], [-140, 170]], [[88, 35], [134, 104], [190, 136]]],
  swim: [[[-75, 20], [-125, 55], [-160, 62]], [[60, 25], [105, 70], [86, 112]], [[-50, 35], [-100, 80], [-140, 95]], [[88, 35], [140, 68], [124, 112]]],
  lie: [null, [[55, 30], [120, 58], [178, 58]], [[-55, 30], [-5, 64], [45, 66]], [[85, 34], [150, 66], [210, 66]]],
};
function uLeg(k, pts, c, lw = 1) {
  k.r(ribbon(pts, [86 * lw, 76 * lw, 70 * lw]), c.body, 'leg');
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
  // hoof: a wide, flat cap across the end of the leg
  k.r(ell(b[0] + dx * 6, b[1] + dy * 6, 40 * lw, 22 * lw, Math.atan2(dy, dx) - Math.PI / 2), c.hoof, 'hoof');
}
// the mane behind the head and down the neck (head coords; drawn before the head)
function uMane(k, c, o) {
  const m = c.mane, st = o.mane || 'flow', len = o.maneLen || 1;
  if (st === 'curly') {
    [[-40, -90, 38], [-86, -64, 44], [-112, -18, 46], [-124, 38, 46], [-128, 94, 44], [-118, 146, 38]].forEach(([x, y, r], i) => {
      k.r(circ(x, y * len, r), m[i % m.length], 'mane');
      k.d(spiral(x, y * len, r * 0.45, 1.3, i), 3.5);
    });
  } else if (st === 'tufts') {
    const B = [[-30, -96], [-78, -74], [-106, -30], [-116, 26]], N = [[-0.25, -1], [-0.72, -0.72], [-0.95, -0.35], [-1, -0.05]];
    B.forEach(([bx, by], i) => {
      const [nx, ny] = N[i], tx = -ny, ty = nx, L = 86;
      k.r(blob([[bx - tx * 36 + nx * -24, by - ty * 36 + ny * -24], [bx + nx * L - tx * 18, by + ny * L - ty * 18 + 10], [bx + tx * 36 + nx * -24, by + ty * 36 + ny * -24]], 0.45), m[i % m.length], 'mane');
    });
  } else if (st === 'braid') {
    const C = [[-50, -84], [-88, -52], [-110, -8], [-120, 42], [-122, 94], [-118, 146], [-110, 198]];
    C.forEach(([x, y], i) => {
      const nx = C[Math.min(i + 1, C.length - 1)], pv = C[Math.max(i - 1, 0)];
      const ang = Math.atan2(nx[1] - pv[1], nx[0] - pv[0]) + (i % 2 ? 0.45 : -0.45);
      k.r(ell(x, y, 44, 32, ang), m[i % 2], 'mane');
    });
    k.r(ribbon([[-112, 220], [-130, 262], [-150, 292]], [34, 52, 30]), m[0], 'mane');
    bow(k, -110, 222, 30, c.bow, 15);
  } else if (st === 'pigtails') {
    // two bunches tied with bows, hanging behind the head and neck
    k.r(ribbon([[-30, -94], [-80, -70], [-100, -20], [-100, 24]], [44, 52, 48, 36]), m[2 % m.length], 'mane');
    k.r(ribbon([[-74, -76], [-138, -60], [-176, -6], [-160, 54]], [36, 64, 60, 18]), m[0], 'mane');
    k.r(ribbon([[-100, 14], [-146, 52], [-158, 116], [-134, 166]], [36, 62, 56, 18]), m[1], 'mane');
    bow(k, -78, -76, 26, c.bow, 30);
    bow(k, -102, 14, 26, c.bow, 60);
  } else if (st === 'stream') {
    // blown back by the wind while flying
    [[-20, -88], [-55, -66], [-80, -30], [-92, 10]].forEach(([x, y], i) => {
      k.r(ribbon([[x, y], [x - 46, y - 16 + i * 6], [x - 92, y + 8], [x - 134, y - 6]], [56, 62, 50, 8]), m[i % m.length], 'mane');
    });
  } else {
    const wave = st === 'wave';
    [[-20, -88], [-55, -72], [-80, -42], [-92, -2]].forEach(([x, y], i) => {
      const pts = wave
        ? [[x, y], [x - 50, y + 46 * len], [x - 26, y + 110 * len], [x - 64, y + 170 * len], [x - 40, y + 226 * len]]
        : [[x, y], [x - 44, y + 40 * len], [x - 50, y + 100 * len], [x - 20, y + 140 * len]];
      k.r(ribbon(pts, wave ? [56, 64, 60, 52, 10] : [58, 64, 50, 8]), m[i % m.length], 'mane');
    });
  }
}
// head parts in head coords (centre 0,0, facing right)
function uHead(k, c, o = {}) {
  const Hd = HEADS[o.head === 'long' ? 'long' : 'baby'], eyes = o.eyes || 'open', st = o.mane || 'flow';
  const acc = o.acc || [], hb = Hd.hb;
  if (!acc.includes('nightcap') && !acc.includes('partyhat')) k.r(blob([[-28, -82], [-20, -150], [10, -92]], 0.8), c.body, 'ear');
  k.r(blob(Hd.head), c.body, 'head');
  if (!acc.includes('nightcap')) {
    k.r(blob([[-60, -62], [-66, -150], [-14, -90]], 0.8), c.body, 'ear');
    k.r(blob([[-52, -78], [-58, -128], [-30, -92]], 0.8), c.earin, 'earin');
  }
  k.r(blob(Hd.snout), c.snout, 'snout');
  k.r(ell(Hd.cheek[0], Hd.cheek[1], 22, 14), c.cheek, 'cheek');
  k.d(curve(Hd.nose), 4.5);
  const [m0, m1, m2] = Hd.mouth;
  if (o.mouth === 'open') {
    k.r(path(`M ${m0[0]} ${m0[1] - 2} Q ${m1[0]} ${m1[1] + 30} ${m2[0]} ${m2[1] - 4} Q ${m1[0]} ${m1[1] - 8} ${m0[0]} ${m0[1] - 2} Z`), 'red');
  } else {
    k.d(curve([m0, m1, m2]), 5);
    if (o.mouth === 'tongue') k.r(blob([[m1[0] - 6, m1[1] - 2], [m1[0] + 14, m1[1] - 2], [m1[0] + 12, m1[1] + 22], [m1[0] - 2, m1[1] + 22]], 0.9), 'pink');
  }
  const [ex, ey] = Hd.eye;
  if (eyes === 'sleepy') sleepyEye(k, ex - 2, ey + 8, 26, -1);
  else if (eyes === 'happy') happyEye(k, ex - 2, ey + 6, 23);
  else if (eyes === 'sparkle') sparkleEye(k, ex, ey, 25, 32, -1);
  else if (eyes === 'star') starEye(k, ex, ey, 25, 32, -1);
  else if (eyes === 'round') roundEye(k, ex, ey, 27, -1);
  else eye(k, ex, ey, 23, 30, -1);
  // forelock
  const m = c.mane;
  if (acc.includes('nightcap')) { /* the cap covers it */ }
  else if (st === 'curly') { for (const [x, y, r, i] of [[-30, -96, 28, 1], [2, -108, 24, 0]]) { k.r(circ(x, y, r), m[i], 'mane'); k.d(spiral(x, y, r * 0.45, 1.2, i), 3); } }
  else if (st === 'tufts') {
    k.r(blob([[-34, -92], [-18, -152], [4, -96]], 0.45), m[1], 'mane');
    k.r(blob([[-6, -98], [30, -146], [30, -88]], 0.45), m[2 % m.length], 'mane');
  } else if (!acc.includes('tiara')) k.r(ribbon([[-40, -88], [5, -100], [38, -78], [44, -44]], [40, 50, 36, 8]), m[0], 'mane');
  else k.r(ribbon([[-40, -88], [0, -96], [28, -72], [30, -44]], [34, 40, 30, 8]), m[0], 'mane');
  // party hat sits on top of the head, behind the horn
  if (acc.includes('partyhat')) partyHat(k, c, -46, -94, -18);
  // horn
  if (o.horn === 'nub') horn(k, hb[0], hb[1], 56, 42, 16, c.horn, 'horn', [0.35]);
  else if (o.horn === 'star') {
    horn(k, hb[0], hb[1], 92, 42, 18, c.horn);
    const t = rp(hb[0], hb[1], 18, 0, -106);
    k.r(star(t[0], t[1], 30, 14, 5, -Math.PI / 2 + 0.3), c.gem, 'gem');
  } else horn(k, hb[0], hb[1], 112, 48, 18, c.horn);
  uAccHead(k, c, acc, o);
}
function partyHat(k, c, x, y, ang, tag) {
  // straight cone, so the one wide band fits it exactly; tag = true names the parts for the 3D unicorn
  const P = (px, py) => rp(x, y, ang, px, py), hw = (h) => 52 * (1 + h / 130);
  k.r(poly([P(-52, 0), P(0, -130), P(52, 0)]), c.acc, tag && 'hat');
  k.r(poly([P(-hw(-40), -40), P(-hw(-80), -80), P(hw(-80), -80), P(hw(-40), -40)]), c.acc2, tag && 'hatband');
  k.r(circ(...P(0, -134), 26), c.bow, tag && 'hatbow');
}
function uAccHead(k, c, acc, o) {
  if (acc.includes('nightcap')) {
    // one soft cap that droops back to a pom-pom
    k.r(ribbon([[-4, -96], [-40, -168], [-120, -186], [-184, -134], [-198, -64]], [150, 118, 76, 44, 22]), c.acc);
    k.r(puff(-198, -46, 64, 60, 7, 0.4), 'white');
    k.r(ribbon([[-108, -54], [-40, -84], [20, -92], [70, -86]], [40, 42, 42, 38]), 'white');
    for (const [x, y, r] of [[-40, -140, 18], [-130, -150, 14]]) k.r(star(x, y, r), c.acc2);
    // the horn pokes out through a hole in the cap
    horn(k, 40, -88, 78, 40, 30, c.horn, 'horn', [0.3, 0.6]);
  }
  if (acc.includes('tiara')) {
    const P = (px, py) => rp(-38, -90, -22, px, py);
    k.r(blob([P(-44, 10), P(-48, -18), P(-30, -8), P(-16, -40), P(0, -14), P(16, -40), P(30, -8), P(48, -18), P(44, 10), P(0, 16)], 0.35), c.crown, 'crown');
    const g = P(0, -6); k.r(heart(g[0], g[1] + 2, 13), c.gem, 'gem');
  }
  if (acc.includes('bow')) bow(k, ...(o.bowAt || [-62, -98]), o.bowSz || 34, c.bow, o.bowAng ?? -30);
  if (acc.includes('daisy')) { bloom(k, -70, -112, 34, 'white', 'yellow', 7); }
  if (acc.includes('starfish')) { k.r(star(-64, -100, 36, 18, 5, -0.4), c.acc2); for (const [x, y] of [[-64, -112], [-54, -96], [-74, -94]]) k.f(circ(x, y, 3.5), INK, true); }
}
// outfit on the body (body coords; drawn after the body)
const COLLAR = [[44, -134], [96, -82], [154, -46]];
function uAccBody(k, c, acc) {
  if (acc.includes('blanket')) {
    k.r(blob([[-126, -40], [-96, -88], [-10, -102], [40, -92], [62, -50], [60, 30], [40, 50], [-10, 54], [-80, 50], [-124, 30]], 0.9), c.acc);
    k.r(ribbon([[-124, 30], [-80, 56], [-10, 60], [56, 40]], [34, 36, 36, 32]), c.acc2);
    for (const [x, y, r] of [[-84, -44, 30]]) k.r(star(x, y, r), 'yellow');
    k.r(heart(8, -26, 24), 'pink');
  }
  if (acc.includes('cape')) {
    k.r(blob([[40, -140], [112, -96], [96, -30], [40, 46], [-50, 74], [-148, 50], [-160, -10], [-112, -76], [-20, -110]], 0.85), c.acc);
    k.r(ribbon([[-148, 50], [-50, 80], [40, 52]], [30, 34, 30]), c.acc2);
    k.r(circ(96, -100, 22), c.crown);
    k.r(heart(96, -100, 11), c.gem);
  }
  if (acc.includes('scarf')) {
    k.r(ribbon([[52, -112], [-30, -150], [-110, -120], [-190, -150]], [40, 40, 36, 28]), c.acc);
    k.r(ribbon([[52, -112], [-20, -116], [-90, -82], [-160, -96]], [36, 34, 30, 22]), c.acc2);
    k.r(ribbon(COLLAR, [42, 44, 42]), c.acc);
    for (const x of [-60, -130]) k.d(line([[x, -150 + (x === -60 ? 6 : 12)], [x + 14, -124]]), 4);
  }
  if (acc.includes('bandana')) {
    k.r(blob([[78, -96], [150, -42], [176, 30], [116, -12]], 0.35), c.acc);
    k.r(ribbon(COLLAR, [26, 28, 26]), c.acc);
    for (const [x, y] of [[124, -46], [148, -6], [104, -72]]) k.r(circ(x, y, 9), 'white');
  }
  if (acc.includes('shells')) {
    k.d(curve([[40, -138], [92, -72], [160, -40]]), 4);
    fan(k, 78, -76, 30, c.acc, 40); fan(k, 112, -52, 34, c.acc2, 50); fan(k, 146, -30, 28, c.acc, 60);
  }
  if (acc.includes('bowtie')) bow(k, 158, -40, 34, c.bow, 52, c.acc2);
}
// ballerina tutu: a frilly skirt on the middle of the body that flares out downwards (body coords)
function skirt(x0, x1, top, bx0, bx1, bot, n) {
  let d = `M ${x0} ${top} L ${x1} ${top} L ${bx1} ${bot}`;
  const w = (bx1 - bx0) / n;
  for (let i = 0; i < n; i++) { const a = bx1 - i * w, b = a - w; d += ` Q ${(a + b) / 2} ${bot + 34} ${b} ${bot}`; }
  return path(d + ' Z');
}
function uTutu(k, c, at = [0, 0], tag) {
  // level skirt around the hips; 'at' is the hip point, so it stays flat even when the body leans
  const tr = (p) => { const q = new Path2D(); q.addPath(p, new DOMMatrix().translate(at[0], at[1])); return q; };
  k.r(tr(skirt(-70, 70, -46, -150, 150, 52, 8)), c.acc, tag && 'tutu');
  k.r(tr(skirt(-70, 70, -46, -112, 112, 6, 6)), c.acc2, tag && 'tutulace');
}
function uWing(k, c, ws, dx = 0, dy = 0) {
  const W = [-5 + dx, -50 + dy];
  [[-165, 150], [-145, 185], [-123, 195], [-101, 165]].forEach(([a, L]) => {
    const r = (a * Math.PI) / 180, e = [W[0] + Math.cos(r) * L * ws, W[1] + Math.sin(r) * L * ws];
    const mid = [W[0] + Math.cos(r + 0.12) * L * ws * 0.55, W[1] + Math.sin(r + 0.12) * L * ws * 0.55];
    k.r(ribbon([W, mid, e], [44 * ws, 48 * ws, 8 * ws]), c.wing, 'wing');
  });
  k.r(ell(W[0] - 6 * ws, W[1] - 8 * ws, 40 * ws, 30 * ws, -0.5), c.wing, 'wing');
}
function uTail(k, c, o, pose) {
  const t = c.tail, st = o.tail || 'flow';
  if (o.mermaid) {
    k.r(ribbon([[-40, 20], [-150, 60], [-215, 130], [-232, 196]], [150, 118, 80, 48]), t[0], 'tail');
    // one fan-shaped fin at the end of the tail
    k.r(blob([[-226, 186], [-290, 176], [-334, 236], [-272, 234], [-246, 296], [-196, 250]], 0.7), t[1], 'tail');
    for (const [tx, ty] of [[-140, 70], [-175, 120], [-120, 105]]) k.d(curve([[tx - 14, ty - 6], [tx, ty + 8], [tx + 14, ty - 6]]), 3.5);
    return;
  }
  if (pose === 'lie') {
    k.r(ribbon([[-110, 10], [-170, 0], [-215, 40], [-190, 82], [-130, 80]], [46, 60, 58, 44, 8]), t[0], 'tail');
    if (st === 'curly') k.d(spiral(-196, 44, 16, 1.3), 3.5);
    return;
  }
  if (st === 'tufts') {
    [[[-108, -16], [-180, -70], [-236, -66]], [[-108, 0], [-190, -6], [-250, 30]], [[-104, 16], [-170, 60], [-214, 120]]].forEach((p, i) =>
      k.r(ribbon(p, [40, 50, 6]), t[i % t.length], 'tail'));
    return;
  }
  k.r(ribbon([[-108, -12], [-170, -58], [-228, -32], [-232, 40], [-198, 86]], [42, 58, 60, 50, 8]), t[0], 'tail');
  k.r(ribbon([[-106, 12], [-160, 24], [-190, 80], [-168, 122]], [38, 50, 46, 6]), t[1], 'tail');
  if (st === 'curly') { k.d(spiral(-200, -10, 18, 1.4, 0), 3.5); k.d(spiral(-176, 76, 14, 1.3, 1), 3.5); }
}
function uni(s, o = {}) {
  const { x = 500, y = 400, sc = 1, flip = false, uid = 0, pose = 'stand', tilt = 0, chub = 1, lw = 1 } = o;
  const c = { ...UCOL, ...(o.col || {}) };
  const base = M(x, y, sc, flip);
  const chibi = o.head === 'chibi';
  let Gl = new DOMMatrix(), H = chibi ? [162, -212] : o.head === 'long' ? [182, -232] : [170, -220], ht = tilt;
  if (pose === 'sit') { Gl = new DOMMatrix().translate(-70, 50).rotate(-28).translate(70, -50); ht += 22; }
  if (pose === 'rear') { Gl = new DOMMatrix().translate(-80, 60).rotate(-35).translate(80, -60); ht += 16; }
  if (pose === 'lie') H = [204, -128];
  const G = base.multiply(Gl);
  const hs = (o.hs || 0.9) * (chibi ? 1.2 : 1);
  const kb = kit(s, base, uid), kg = kit(s, G, uid), kh = kit(s, G.translate(H[0], H[1]).rotate(ht).scale(hs), uid);
  // legs: [kit, pts] far ones first
  let far = [], near = [];
  if (pose === 'sit') {
    const f1 = P0(Gl, 55, 25), f2 = P0(Gl, 82, 35);
    far = [[kb, [f1, [f1[0] + 4, 40], [f1[0] + 6, 106]]]];
    near = [[kb, [f2, [f2[0] + 4, 45], [f2[0] + 8, 106]]]];
  } else if (pose === 'rear') {
    far = [[kb, [P0(Gl, -75, 20), [-150, 40], [-214, 0]]], [kg, [[60, 25], [122, 18], [160, 52]]]];
    near = [[kb, [P0(Gl, -50, 35), [-52, 105], [-46, 165]]], [kg, [[88, 35], [158, 78], [146, 132]]]];
  } else {
    const L = LEGS[pose];
    far = [L[0], L[1]].filter(Boolean).map((p) => [kg, p]);
    near = [L[2], L[3]].filter(Boolean).map((p) => [kg, p]);
  }
  if (o.mermaid) { far = []; near = []; }
  far.forEach(([k, p]) => uLeg(k, p, c, lw));
  // (one wing only: a far wing made too many thin areas)
  uTail(kg, c, o, pose);
  near.forEach(([k, p]) => uLeg(k, p, c, lw));
  kg.r(ribbon([[45, -20], [112, -100], [H[0] + 4, H[1] + 40]], [164, 118, 98]), c.body, 'neck');
  const bodyPts = [[-120, -10], [-95, -60], [-20, -75], [60, -70], [115, -35], [120, 20], [80, 70], [0, 78], [-80, 70], [-118, 40]]
    .map(([px, py]) => [px, py > 0 ? py * chub : py * (1 + (chub - 1) * 0.5)]);
  kg.r(blob(bodyPts), c.body, 'body');
  if (pose === 'sit') {
    kb.r(ell(-52, 62, 80, 64, -0.3), c.body, 'leg');
    kb.r(ribbon([[-28, 106], [28, 106]], [46, 48]), c.hoof, 'hoof');
  }
  const acc = o.acc || [];
  if (!o.mermaid && o.mark !== false && !acc.includes('cape') && !acc.includes('blanket') && !acc.includes('tutu'))
    (pose === 'sit' ? kb : kg).r((o.markShape === 'heart' ? heart : star)(pose === 'sit' ? -60 : -62, pose === 'sit' ? 50 : 0, 28), c.mark, 'mark');
  if (o.wings) uWing(kg, c, o.ws || 1);
  uAccBody(kg, c, acc);
  if (acc.includes('tutu')) uTutu(kb, c, P0(Gl, -40, 0));
  uMane(kh, c, { ...o, maneLen: o.maneLen || (pose === 'lie' ? 0.75 : 1) });
  uHead(kh, c, o);
}
function crescent(s, cx, cy, r, d, c) {
  const r2 = r * 0.84, phi = -0.6;
  const A = Math.acos((r * r + d * d - r2 * r2) / (2 * r * d)), B = Math.acos((r2 * r2 + d * d - r * r) / (2 * r2 * d));
  const ix = cx + Math.cos(phi) * d, iy = cy + Math.sin(phi) * d;
  const p = new Path2D();
  p.arc(cx, cy, r, phi + A, phi - A + TAU, false);
  p.arc(ix, iy, r2, phi + Math.PI + B, phi + Math.PI - B, true);
  p.closePath();
  R(s, p, c);
}
const ground = (s, c, y = 570) => R(s, path(`M -20 ${y} C 200 ${y - 30} 420 ${y + 14} 620 ${y - 8} C 800 ${y - 26} 900 ${y + 4} 1020 ${y - 10} L 1020 720 L -20 720 Z`), c);

// ---------- 2. Sleepy baby unicorn on a cloud: night cap and star blanket ----------
function sleepy() {
  const s = []; sky(s, 'navy');
  crescent(s, 165, 135, 88, 46, 'yellow');
  for (const [x, y, r] of [[340, 70, 24], [520, 120, 18], [640, 55, 26], [900, 90, 22], [960, 250, 16], [60, 330, 18], [380, 220, 14], [820, 200, 18]]) R(s, star(x, y, r), 'yellow');
  R(s, puff(480, 585, 860, 230, 9, 0.3), 'white');
  R(s, puff(900, 470, 200, 90), 'lightblue');
  // "Sleeping unicorn" by hyperslower (Openclipart, CC0): soft round baby style with purple lines
  const SL = { x: 150, y: 190, w: 650 };
  art(s, SLEEPY, { ...SL, idx: groups({
    body: ['lightblue', [0, 17, 24]], head: ['lightblue', [4]], snout: ['lightblue', [26]], ear: ['lightblue', [6]], earin: ['pink', [15]],
    cheek: ['pink', [23]], horn: ['gold', [5, 8, 10, 14]], horn2: ['yellow', [16, 19, 20]],
    mane: ['lilac', [1]], mane2: ['mint', [2]], mane3: ['pink', [3, 9]], mane4: ['lightpink', [7, 21]], mane5: ['yellow', [12, 13]],
    tail: ['mint', [18]], tail2: ['yellow', [28]], tail3: ['lilac', [34]], leg: ['lightblue', [30]], hoof: ['gold', [31, 32, 33]] }) });
  // a star blanket over her back
  const bk = kit(s), n0 = s.length;
  const [bx, by] = artPoint(SLEEPY.VB, SL, 560, 420);
  bk.r(blob([[bx - 120, by - 30], [bx - 40, by - 70], [bx + 80, by - 66], [bx + 150, by - 20], [bx + 150, by + 70], [bx - 110, by + 76]], 0.8), 'purple', 'blanket');
  bk.r(star(bx + 20, by + 4, 34), 'yellow', 'blanketstar');
  for (const [dx, dy, r] of [[-80, -10, 18], [90, 20, 16], [-30, 45, 14], [110, -30, 13]]) bk.r(star(bx + dx, by + dy, r), 'yellow');
  lineStyle(s, n0, '#6b3f8f', 2.5);
  for (const [zx, zy, zs] of [[760, 240, 34], [810, 175, 42], [872, 100, 52]]) {
    const t = zs * 0.3;
    R(s, poly([[zx, zy], [zx + zs, zy], [zx + zs, zy + t], [zx + t * 1.3, zy + zs - t], [zx + zs, zy + zs - t], [zx + zs, zy + zs], [zx, zy + zs], [zx, zy + zs - t], [zx + zs - t * 1.3, zy + t], [zx, zy + t]]), 'white');
  }
  return s;
}

// ---------- 3. Flower-crown portrait (head only) ----------
function portrait() {
  const s = []; sky(s, 'mint');
  for (const [x, y, r, c] of [[110, 120, 38, 'pink'], [205, 330, 22, 'red'], [880, 90, 30, 'pink'], [930, 300, 24, 'purple']]) R(s, heart(x, y, r), c);
  for (const [x, y] of [[300, 60], [70, 450], [960, 470]]) R(s, star(x, y, 20), 'yellow');
  // "Unicorn - Colour Remix" by GDJ (Openclipart, public domain): chunky seated baby with huge shiny eyes and a rainbow horn
  const SP = { x: 300, y: 175, w: 400 };
  const sidx = {};
  const SPC = { '#ddcdcd': ['lilac', 'body'], '#be9494': ['pink', 'snout'], '#646464': ['purple', 'hoof'], '#77c361': ['pink', 'mane'],
    '#c37361': ['pink', 'cheek'], '#896041': ['purple', 'earin'], '#6f6f6f': { shade: 'rgba(59,38,80,0.12)' }, '#f9f9f9': { fixed: '#ffffff' } };
  SITTING.ART.forEach((r, i) => { if (SPC[r[0]]) sidx[i] = SPC[r[0]]; else if (i >= 36 && i <= 43) sidx[i] = [null, 'horn']; });
  art(s, SITTING, { ...SP, ink: '#111', idx: sidx });
  // flower crown around the horn
  const kc = kit(s), n0 = s.length;
  const [hx, hy] = artPoint(SITTING.VB, SP, 617, 262);
  for (const [dx, dy, ang] of [[-120, 10, -160], [-60, -20, -120], [60, -20, -60], [120, 10, -20]]) leaf(kc, hx + dx, hy + dy, 36, ang);
  [[-140, 24, 'pink'], [-96, -6, 'yellow'], [-48, -22, 'red'], [48, -22, 'blue'], [96, -6, 'pink'], [140, 24, 'purple']].forEach(([dx, dy, pc], i) =>
    bloom(kc, hx + dx, hy + dy, i % 2 ? 22 : 27, pc, i % 2 ? 'orange' : 'yellow', 5, 'flower'));
  lineStyle(s, n0, '#111', 5);
  const kg = kit(s);
  bloom(kg, 80, 620, 44, 'pink'); bloom(kg, 180, 660, 30, 'blue'); bloom(kg, 930, 610, 44, 'purple'); bloom(kg, 840, 665, 28, 'orange');
  leaf(kg, 120, 600, 60, -40); leaf(kg, 890, 590, 60, -140);
  return s;
}

// ---------- 4. Flying pegasus over a rainbow: fine line art "Winged Unicorn Line Art" by GDJ (CC0) ----------
// Elegant, detailed ink drawing: the artist's own black lines, the white areas between them are the colour areas.
function pegasus() {
  const s = []; sky(s, 'lightblue');
  rainbow(s, 500, 760, 640, 40);
  R(s, puff(130, 650, 330, 140), 'white'); R(s, puff(880, 660, 330, 140), 'white');
  R(s, puff(110, 120, 170, 76), 'white'); R(s, puff(880, 90, 160, 70), 'white');
  for (const [x, y] of [[60, 260], [330, 50], [930, 250]]) R(s, star(x, y, 22), 'yellow');
  const A = { 0: ['lightpink', 'body'], 1: ['lilac', 'wing'], 2: ['lightblue', 'wing'], 3: ['purple', 'tail'], 4: ['lightpink', 'leg'], 5: ['pink', 'mane'],
    6: ['pink', 'tail'], 7: ['lightpink', 'head'], 8: ['blue', 'mane'], 9: ['lightpink', 'leg'], 10: ['lightpink', 'leg'], 11: ['purple', 'mane'], 12: ['purple', 'mane'],
    13: ['pink', 'mane'], 14: ['pink', 'mane'], 15: ['gold', 'hoof'], 16: ['gold', 'hoof'], 17: ['blue', 'mane'], 18: ['gold', 'hoof'], 19: ['gold', 'hoof'] };
  art(s, GDJ_PEG, { x: 150, y: 30, w: 720, areas: A, area: 'white', ink: '#222', minSw: 2.5 });
  return s;
}

// ---------- 5. Birthday unicorn with a cake: chibi, spiky rainbow mane, party hat, bow tie ----------
function birthday() {
  const s = []; sky(s, 'lightblue');
  const k = kit(s);
  R(s, rrect(-20, 560, 1040, 180, 0), 'lilac');
  k.d(curve([[-10, 38], [250, 92], [500, 40], [750, 92], [1010, 38]]), 4);
  for (let i = 0; i < 9; i++) {
    const bx = 55 + i * 112, by = 40 + 46 * Math.sin((Math.PI * ((bx % 500) + 0)) / 500);
    R(s, poly([[bx - 30, by - 2], [bx + 30, by - 2], [bx, by + 58]]), ['pink', 'yellow', 'blue', 'mint', 'purple', 'orange'][i % 6]);
  }
  balloon(s, 955, 150, 'red'); balloon(s, 885, 110, 'yellow');
  // cake
  R(s, ell(790, 610, 190, 30), 'white');
  const tier = (x, yy, w, h, cc, ic) => {
    R(s, rrect(x, yy, w, h, 18), cc);
    const p = new Path2D(), n = Math.round(w / 40), dw = w / n;
    p.moveTo(x + 10, yy); p.lineTo(x + w - 10, yy); p.quadraticCurveTo(x + w, yy, x + w, yy + 10); p.lineTo(x + w, yy + 26);
    for (let j = n - 1; j >= 0; j--) p.quadraticCurveTo(x + j * dw + dw / 2, yy + 26 + (j % 2 ? 46 : 30), x + j * dw, yy + 26);
    p.lineTo(x, yy + 10); p.quadraticCurveTo(x, yy, x + 10, yy); p.closePath();
    R(s, p, ic);
  };
  tier(650, 470, 280, 132, 'pink', 'white');
  tier(690, 368, 200, 104, 'lightblue', 'white');
  tier(728, 290, 124, 80, 'lilac', 'white');
  for (const cx of [758, 790, 822]) {
    R(s, rrect(cx - 8, 228, 16, 64, 7), ['yellow', 'pink', 'blue'][(cx - 758) / 32]);
    R(s, blob([[cx, 186], [cx + 12, 210], [cx, 224], [cx - 12, 210]], 0.9), 'orange');
  }
  for (const [x, y, c] of [[700, 545, 'red'], [790, 560, 'yellow'], [880, 545, 'blue'], [740, 430, 'pink'], [840, 432, 'yellow']]) R(s, circ(x, y, 12), c);
  shadow(s, 290, 625, 200);
  // "Unicorn happy horse" (FreeSVG, CC0): flat vector, no lines of its own, so it gets a thin dark-pink line
  const HH = { x: 20, y: 105, w: 530 };
  art(s, HAPPY, { ...HH, sw: 3, lc: '#8c2a55', idx: groups({
    tail: ['purple', [0]], tail2: ['pink', [1]], tail3: ['lightpink', [4]], leg: ['peach', [2, 3, 18, 19]], mane: ['lightpink', [5]], mane2: ['pink', [6, 14]],
    mane3: ['purple', [16, 17]], head: ['peach', [7]], horn: ['gold', [9]], body: ['peach', [11]], '-ink': ['ink', [12, 13, 20, 21, 22, 23]] }) });
  // party hat and bow tie on top
  const kh = kit(s), n0 = s.length;
  const [hx, hy] = artPoint(HAPPY.VB, HH, 262, 200);
  partyHat(kh, { acc: 'red', acc2: 'white', bow: 'yellow' }, hx, hy + 6, 22, true);
  const [nx, ny] = artPoint(HAPPY.VB, HH, 330, 470);
  bow(kh, nx, ny, 38, 'yellow', 60, 'red', 'bowtie');
  lineStyle(s, n0, '#8c2a55', 3);
  return s;
}

// ---------- 6. Mommy and baby nuzzling: Mommy is a free public-domain drawing, baby is a chibi ----------
// Mommy: "Unicorn 5" by Arousaland, Openclipart, public domain (CC0). See CREDITS.md.
function arousaland(s, x, y, sc, uid, col) {
  const k = kit(s, M(x, y, sc), uid);
  for (const [what, d] of AROUSALAND) {
    const p = path(d);
    if (what === 'ink') k.f(p, INK, true);
    else if (what === 'heart') k.r(p, col.mark, 'mark');
    else if (what === 'farleg' || what === 'farleg2') k.r(p, col.body, 'leg');
    else k.r(p, col[what], what);
  }
}
function mommy() {
  const s = []; sky(s, 'lightblue');
  R(s, puff(150, 110, 220, 90), 'white'); R(s, puff(830, 90, 200, 80), 'white');
  ground(s, 'green', 572);
  const k = kit(s);
  bloom(k, 70, 640, 30, 'pink'); bloom(k, 470, 665, 24, 'yellow', 'orange'); bloom(k, 950, 630, 30, 'purple');
  shadow(s, 700, 600, 210); shadow(s, 300, 612, 120);
  arousaland(s, 470, 68, 1.6, 0, { body: 'white', mane: 'pink', tail: 'pink', horn: 'gold', mark: 'mint' });
  uni(s, { x: 290, y: 510, sc: 0.56, uid: 1, pose: 'stand', head: 'chibi', tilt: -26, eyes: 'round', mane: 'flow', maneLen: 0.7, horn: 'nub', chub: 1.15, lw: 1.1,
    acc: ['bow'], bowAt: [-96, -40], bowSz: 36, bowAng: -70, mark: false,
    col: { body: 'lightpink', mane: ['blue', 'mint', 'lightblue', 'teal'], tail: ['blue', 'mint'], hoof: 'lilac', bow: 'yellow' } });
  R(s, heart(470, 150, 46), 'red');
  R(s, heart(400, 90, 26), 'pink');
  return s;
}

// ---------- 7. Mermaid unicorn under the sea: wavy long mane, starfish clip, shell necklace ----------
function mermaid() {
  const s = []; sky(s, 'lightblue');
  R(s, path('M -20 600 C 150 575 300 610 500 595 C 700 580 850 610 1020 590 L 1020 720 L -20 720 Z'), 'peach');
  seaweed(s, 70, 640, 260, 'green'); seaweed(s, 140, 650, 180, 'mint'); seaweed(s, 600, 650, 120, 'green');
  shell(s, 300, 665, 1.1, 'pink'); R(s, star(820, 640, 34), 'orange');
  fish(s, 160, 200, 0.9, 'orange'); fish(s, 150, 470, 0.8, 'yellow');
  // "Cute unicorn" by Schade (Openclipart, CC0): clean cartoon with big round eye; a fish tail covers her legs
  const SC = { x: 250, y: 40, w: 560 };
  // fish tail first, so it grows out from behind her body, then curls up to a big fin on the right
  const tk = kit(s), n0 = s.length;
  tk.r(ribbon([[690, 380], [750, 480], [830, 520], [895, 465], [912, 400]], [170, 140, 100, 70, 50]), 'teal', 'tail');
  tk.r(blob([[880, 410], [860, 320], [890, 250], [935, 300], [945, 230], [990, 280], [975, 370], [925, 420]], 0.6), 'purple', 'tail');
  for (const [x, y, r] of [[745, 520, 32], [810, 530, 26], [862, 490, 18]]) tk.d(path(`M ${x - r} ${y} Q ${x} ${y + r} ${x + r} ${y}`), 3);
  lineStyle(s, n0, '#1b1b2a', 4);
  art(s, SCHADE, { ...SC, minSw: 3, idx: groups({
    horn: ['lilac', [30, 32, 34]], horn2: ['pink', [31, 33, 35]], ear: ['mint', [36]], earin: ['pink', [37]], mane: ['purple', [23, 15]], head: ['mint', [16]],
    snout: ['pink', [4]], body: ['mint', [5, 7]], '-eye': [{ fixed: '#ffffff' }, [18, 21]] }), drop: [0, 1, 2, 3, 6, 8, 13, 14, 9, 10, 11, 12] });
  for (const [x, y, r] of [[890, 130, 26], [940, 70, 16], [860, 240, 14], [640, 60, 16], [700, 105, 11]]) bubble(s, x, y, r);
  return s;
}

// ---------- 8. Princess unicorn at the castle: elegant, braided mane with bow, tiara and cape ----------
function princess() {
  const s = []; sky(s, 'lightblue');
  R(s, puff(620, 90, 200, 80), 'white'); R(s, puff(900, 160, 160, 66), 'white');
  ground(s, 'green', 570);
  castle(s);
  const k = kit(s);
  // a path from the castle door
  R(s, path('M 200 580 C 300 600 420 610 520 640 L 700 720 L 380 720 C 330 660 260 620 160 590 Z'), 'peach');
  bloom(k, 470, 600, 24, 'pink'); bloom(k, 960, 640, 30, 'purple'); bloom(k, 60, 650, 26, 'yellow', 'orange');
  shadow(s, 700, 612, 170);
  // "Pastel unicorn" by Chanelle (Openclipart, CC0): detailed storybook style, many curly mane and tail locks
  const CH = { x: 540, y: 140, w: 430 };
  // parts by where each shape sits (drawing units, 1267 wide, faces left); black = the artist's lines
  const cidx = {};
  CHANELLE.ART.forEach((r, i) => {
    const [f] = r, [x, y] = r[5] || [0, 0];
    if (f === '#000000') return;
    if (y > 1240) cidx[i] = ['gold', 'hoof'];
    else if (x < 330 && y < 430) cidx[i] = f === '#dce0dc' ? ['gold', 'horn'] : f === '#e2def0' ? ['lilac', 'mane'] : ['pink', 'head'];
    else if (['#e2def0', '#d4edf9', '#e9efc6'].includes(f)) cidx[i] = [null, x > 780 ? 'tail' : 'mane'];
    else cidx[i] = ['pink', y > 850 ? 'leg' : 'body'];
  });
  art(s, CHANELLE, { ...CH, ink: '#2a2a2a', idx: cidx, drop: [40, 57, 82, 104] }); // dropped: white paper pieces round the horse
  // a little gold crown and a cape
  const kp = kit(s), n0 = s.length;
  const [cx, cy] = artPoint(CHANELLE.VB, CH, 280, 150);
  kp.r(blob([[cx - 34, cy + 8], [cx - 38, cy - 24], [cx - 20, cy - 10], [cx - 6, cy - 44], [cx + 8, cy - 14], [cx + 24, cy - 42], [cx + 34, cy - 8], [cx + 44, cy - 26], [cx + 40, cy + 10], [cx, cy + 16]], 0.3), 'gold', 'crown');
  kp.r(heart(cx + 4, cy - 2, 10), 'pink', 'gem');
  lineStyle(s, n0, '#2a2a2a', 3);
  return s;
}

// ---------- 9. Unicorn and her bunny friend ----------
function bunny() {
  const s = []; sky(s, 'lightblue');
  R(s, puff(830, 260, 190, 76), 'white');
  ground(s, 'green', 560);
  butterfly(s, 560, 140, 1.1, 'pink', 'yellow'); butterfly(s, 880, 120, 0.9, 'blue', 'lilac');
  const k = kit(s);
  bloom(k, 60, 640, 32, 'red'); bloom(k, 560, 665, 26, 'purple'); bloom(k, 960, 650, 30, 'pink');
  shadow(s, 300, 655, 170);
  // "Standing Unicorn" by Hirnlichtspiele (Openclipart, public domain): elegant heraldic engraving, rearing with a curly tail
  const horn = ['yellow', 'horn'];
  art(s, HIRNLICHT, { x: 70, y: 115, w: 440, ink: '#111', minSw: 2.5, areas: {
    0: ['yellow', 'body'], 1: ['yellow', 'leg'], 2: ['purple', 'tail'], 3: ['yellow', 'leg'], 4: ['purple', 'mane'], 5: ['pink', 'hoof'], 6: ['yellow', 'neck'],
    7: ['pink', 'hoof'], 8: ['pink', 'hoof'], 9: ['pink', 'hoof'], 10: ['lilac', 'mane'], 11: ['pink', 'hoof'], 12: ['yellow', 'head'], 13: ['pink', 'hoof'],
    14: horn, 15: ['pink', 'tail'], 16: horn, 17: horn, 18: horn, 19: ['yellow', 'body'], 20: horn, 21: ['white', 'eye'], 22: horn, 23: ['pink', 'earin'],
    24: horn, 25: horn, 26: ['pink', 'tail'], 27: horn, 28: ['lilac', 'tail'], 29: ['yellow', 'ear'], 30: ['pink', 'tail'], 31: ['lilac', 'tail'],
    32: horn, 33: ['lilac', 'tail'], 34: ['pink', 'tail'] } });
  // "Easter bunny" by walnutty (Openclipart, CC0): her bunny friend, drawn by another hand, holding a big egg
  shadow(s, 770, 640, 90);
  art(s, BUNNY, { x: 660, y: 270, w: 230, greyShade: true, idx: { 13: 'lilac', 3: 'lilac', 14: 'lilac' } });
  return s;
}

// ---------- 10. Dancing (rearing) ballerina unicorn with stars: tutu and curly mane ----------
function rearing() {
  const s = []; sky(s, 'lightblue');
  ground(s, 'mint', 590);
  for (const [x, y, r] of [[120, 120, 40], [880, 140, 46], [800, 330, 26], [180, 360, 28], [330, 60, 20], [660, 50, 22]]) R(s, star(x, y, r), 'yellow');
  const k = kit(s);
  for (const [x, y] of [[250, 230], [930, 260], [60, 520], [940, 520]]) sparkle(s, x, y, 16);
  bloom(k, 120, 650, 30, 'pink'); bloom(k, 880, 655, 30, 'blue');
  shadow(s, 480, 640, 170);
  // "Rearing unicorn" by mahua (Openclipart, CC0): spiky, energetic bold-outline cartoon; parts sorted by where they sit
  const RE = { x: 230, y: 30, w: 600 };
  const idx = {};
  MAHUA.ART.forEach((r, i) => {
    const [f] = r, [x, y] = (r[5] || [0, 0]).map((v) => v * 2); // drawing is 500 wide; thresholds are in 1000-px debug units
    if (f === '#9aa8cb' || f === '#9aa8cc') idx[i] = ['lilac', y < 190 && x < 270 ? 'head' : x < 215 && y > 190 ? 'leg' : y > 330 ? 'leg' : 'body'];
    else if (f === '#4066b0') idx[i] = [x > 290 && y > 250 ? 'blue' : 'lightblue', x > 290 && y > 250 ? 'tail' : 'mane'];
    else if (f === '#214ba0' || f === '#6383c2' || f === '#6384c3') idx[i] = { shade: f === '#214ba0' ? 'rgba(30,20,90,0.22)' : 'rgba(255,255,255,0.35)' };
    else if (f === '#3f403f') idx[i] = ['gold', y < 100 ? 'horn' : 'hoof'];
    else if (f === '#e597c1') idx[i] = ['pink', 'earin'];
  });
  art(s, MAHUA, { ...RE, ink: '#111', idx });
  // a ballerina tutu round her hips
  const kt = kit(s), n0 = s.length;
  const at = artPoint(MAHUA.VB, RE, 600, 610);
  uTutu(kt, { acc: 'pink', acc2: 'lightpink' }, at, true);
  lineStyle(s, n0, '#111', 4);
  return s;
}

// ---------- the list ----------
// defaults: colours for 3D unicorn parts this picture does not show ('=x' copies part x)
const PICS = [
  { id: 'kawaii', title: 'Kawaii Unicorn', name: 'Sparkle', world: 'meadow', build: kawaii, defaults: { neck0: '=body0', wing0: 'lilac' } },
  { id: 'sleepy', title: 'Sleepy Baby Unicorn', name: 'Moonbeam', world: 'night', build: sleepy, defaults: { wing0: 'lilac', mark0: 'yellow', ear0: '=head0', earin0: 'pink' } },
  { id: 'flowercrown', title: 'Flower Crown Unicorn', name: 'Blossom', world: 'garden', build: portrait,
    defaults: { body0: '=head0', leg0: '=head0', hoof0: 'gold', tail0: '=mane0', tail1: '=mane1', mark0: 'pink', wing0: 'lilac' } },
  { id: 'pegasus', title: 'Flying Pegasus', name: 'Twinkle', world: 'clouds', build: pegasus, defaults: {} },
  { id: 'birthday', title: 'Birthday Unicorn', name: 'Confetti', world: 'candy', build: birthday, defaults: { wing0: 'pink' } },
  { id: 'mommy', title: 'Mommy and Baby', name: 'Starlight', world: 'meadow', build: mommy,
    defaults: { head0: '=body0', neck0: '=body0', ear0: '=body0', earin0: 'pink', snout0: '=body0', cheek0: 'pink', leg2: '=leg0', leg3: '=leg1', hoof0: 'gold', wing0: 'lilac' } },
  { id: 'mermaid', title: 'Mermaid Unicorn', name: 'Bubbles', world: 'sea', build: mermaid, defaults: { leg0: '=body0', leg1: '=body0', leg2: '=body0', leg3: '=body0', hoof0: '=tail1', hoof1: '=tail1', hoof2: '=tail1', hoof3: '=tail1', mark0: 'teal', wing0: 'mint' } },
  { id: 'princess', title: 'Princess Unicorn', name: 'Princess', world: 'castle', build: princess, defaults: { wing0: 'pink', mark0: 'pink' } },
  { id: 'bunny', title: 'Unicorn and Bunny', name: 'Daisy', world: 'garden', build: bunny, defaults: { leg3: '=leg0', hoof3: '=hoof0', wing0: 'lilac' } },
  { id: 'dancing', title: 'Dancing Unicorn', name: 'Stardust', world: 'night', build: rearing, defaults: { wing0: 'lilac', mark0: 'pink' } },
];

export const PICTURES = PICS.map(({ id, title, name }) => ({ id, title, name }));
const cache = {};
export function getPicture(id) {
  if (!cache[id]) {
    const def = PICS.find((p) => p.id === id) || OLD_PICS.find((p) => p.id === id) || PICS[0];
    cache[id] = { id, title: def.title, name: def.name, world: def.world, defaults: def.defaults || {}, shapes: def.build() };
  }
  return cache[id];
}

export const NAMES = ['Sparkle', 'Moonbeam', 'Princess', 'Twinkle', 'Bubbles', 'Daisy', 'Starlight', 'Confetti', 'Lovely', 'Lolly',
  'Rainbow', 'Glitter', 'Cupcake', 'Stardust', 'Sugar', 'Blossom', 'Shimmer', 'Honey', 'Snowflake', 'Pearl'];
