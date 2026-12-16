// The colouring pictures. Each picture is a list of shapes in back-to-front order.
// Shape kinds: { p, c, part }  colourable area (c = colour name it should be; part = unicorn part for the 3D unicorn)
//              { p, fixed }     filled, not colourable (eyes, highlights)
//              { p, deco, lw }  a line only (lashes, smile, curls)
// Every picture has its own unicorn drawing (different pose, face and scene).
// `defaults` gives colours for unicorn parts the picture does not show (used by the 3D unicorn);
// '=head0' means "the colour she gave the head".
import { path, ell, circ, rrect, poly, star, heart, xf, petals, line, blob, curve, ribbon, spiral, puff } from './shapes.js';
import { R, sky, rainbow, sparkle, butterfly, balloon, bubble, fish, seaweed, shell, castle } from './scenery.js';
import { OLD_PICS } from './pictures-old.js';

export const COLOURS = {
  red: '#ff5470', orange: '#ff9a3c', yellow: '#ffe14d', green: '#5fd068', mint: '#a6f0cf', teal: '#33c9c4',
  blue: '#4aa3ff', lightblue: '#aee0ff', navy: '#34408f', purple: '#a463ff', lilac: '#dcbcff', pink: '#ff7fc0',
  lightpink: '#ffd3ea', peach: '#ffd2ae', brown: '#b57e55', gold: '#ffbd2e', white: '#ffffff',
};
export const COLOUR_ORDER = Object.keys(COLOURS);
export const EXTRA_COLOURS = ['#ff2d55', '#ff6b00', '#00c389', '#0a84ff', '#bf5af2', '#ff9ff3', '#000000', '#8e8e93'];

const INK = '#3b2650';

// ---------- drawing kit: r = colour area, f = fixed fill, d = line; all through matrix m ----------
const M = (x = 0, y = 0, sc = 1, flip = false, rot = 0) => new DOMMatrix().translate(x, y).rotate(rot).scale(flip ? -sc : sc, sc);
function kit(s, m = M(), uid = 0) {
  return {
    r: (p, c, part) => s.push(part ? { p: xf(p, m), c, part, uid } : { p: xf(p, m), c }),
    f: (p, fill, nl = false) => s.push({ p: xf(p, m), fixed: fill, nl }),
    d: (p, lw = 4) => s.push({ p: xf(p, m), deco: true, lw }),
  };
}

// a big shiny open eye; dir = 1 looks right, -1 left (lashes on the outer top)
function eye(k, x, y, rx, ry, dir = 1, lashes = true) {
  k.f(ell(x, y, rx, ry), INK);
  k.f(ell(x + dir * rx * 0.28, y - ry * 0.36, rx * 0.42, ry * 0.32, -0.3 * dir), '#ffffff', true);
  k.f(circ(x - dir * rx * 0.32, y + ry * 0.42, rx * 0.2), '#ffffff', true);
  if (!lashes) return;
  for (const [a, len] of [[-70, 0.5], [-45, 0.55], [-20, 0.48]]) {
    const t = (a * Math.PI) / 180, px = x + dir * Math.cos(t) * rx, py = y + Math.sin(t) * ry;
    const ex = px + dir * Math.cos(t - 0.25) * rx * len, ey = py + Math.sin(t - 0.25) * ry * len * 0.8;
    k.d(line([[px, py], [ex, ey]]), 5);
  }
}
// a closed, sleeping eye (a smile-shaped line with lashes underneath)
function sleepyEye(k, x, y, w, dir = 1) {
  k.d(curve([[x - w, y - 4], [x, y + w * 0.42], [x + w, y - 4]]), 5);
  for (const t of [0.25, 0.55, 0.85]) {
    const px = x - w + 2 * w * t, py = y + Math.sin(Math.PI * t) * w * 0.4;
    k.d(line([[px, py + 2], [px + dir * 5, py + 15]]), 4);
  }
}
// a happy closed eye (upside-down U)
function happyEye(k, x, y, w) {
  k.d(curve([[x - w, y + 6], [x, y - w * 0.5], [x + w, y + 6]]), 6);
}
// horn: a soft cone with swirl lines; base centre (x, y), length L, width w, angle from straight up
function horn(k, x, y, L, w, ang, c, part = 'horn') {
  const m = new DOMMatrix().translate(x, y).rotate(ang);
  const P = (px, py) => { const q = m.transformPoint(new DOMPoint(px, py)); return [q.x, q.y]; };
  k.r(blob([P(-w / 2, 4), P(-w * 0.3, -L * 0.5), P(0, -L), P(w * 0.3, -L * 0.5), P(w / 2, 4), P(0, 10)], 0.7), c, part);
  for (const t of [0.22, 0.45, 0.66]) {
    const hw = (w / 2) * (1 - t) * 0.96;
    k.d(curve([P(-hw, -L * t + 6), P(0, -L * t - 2), P(hw, -L * t - 10)]), 3.5);
  }
}
// cute flower (petals + middle)
function bloom(k, x, y, r, pc, cc = 'yellow', n = 5) {
  k.r(petals(x, y, r, n), pc);
  k.r(circ(x, y, r * 0.36), cc);
}
function leaf(k, x, y, len, ang, c = 'green') {
  const a = (ang * Math.PI) / 180, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
  const nx = -Math.sin(a) * len * 0.32, ny = Math.cos(a) * len * 0.32;
  k.r(blob([[x, y], [(x + ex) / 2 + nx, (y + ey) / 2 + ny], [ex, ey], [(x + ex) / 2 - nx, (y + ey) / 2 - ny]], 0.8), c);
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
  // tail on the right, behind the body
  k.r(ribbon([[600, 632], [700, 640], [775, 600], [790, 540], [760, 505], [728, 520]], [40, 54, 58, 52, 42, 34]), 'purple', 'tail');
  
  // long wavy mane behind the head
  k.r(ribbon([[372, 215], [330, 285], [348, 355], [322, 420], [345, 472], [385, 470]], [72, 74, 68, 58, 44, 34]), 'pink', 'mane');
  k.r(ribbon([[628, 215], [670, 285], [652, 355], [678, 420], [655, 472], [615, 470]], [72, 74, 68, 58, 44, 34]), 'purple', 'mane');
  // body (sitting, front view)
  k.r(blob([[500, 400], [585, 420], [630, 500], [640, 590], [600, 645], [400, 645], [360, 590], [370, 500], [415, 420]]), 'white', 'body');
  // haunches with the back hooves
  k.r(ell(390, 582, 70, 60, -0.35), 'white', 'leg');
  k.r(ell(610, 582, 70, 60, 0.35), 'white', 'leg');
  k.r(star(392, 574, 28), 'yellow', 'mark');
  k.r(ell(366, 632, 46, 24), 'lilac', 'hoof');
  k.r(ell(634, 632, 46, 24), 'lilac', 'hoof');
  // front legs
  k.r(rrect(422, 400, 62, 232, 30), 'white', 'leg');
  k.r(rrect(516, 400, 62, 232, 30), 'white', 'leg');
  k.r(ell(458, 630, 40, 22), 'lilac', 'hoof');
  k.r(ell(542, 630, 40, 22), 'lilac', 'hoof');
  // ears
  k.r(blob([[372, 225], [345, 165], [352, 100], [405, 140], [432, 195]], 0.9), 'white', 'ear');
  k.r(blob([[384, 200], [368, 160], [370, 128], [398, 156], [410, 192]], 0.9), 'pink', 'earin');
  k.r(blob([[628, 225], [655, 165], [648, 100], [595, 140], [568, 195]], 0.9), 'white', 'ear');
  k.r(blob([[616, 200], [632, 160], [630, 128], [602, 156], [590, 192]], 0.9), 'pink', 'earin');
  // head and muzzle
  k.r(ell(500, 295, 176, 140), 'white', 'head');
  k.r(ell(500, 378, 70, 40), 'lightpink', 'snout');
  // two big fringe curls
  k.r(ribbon([[530, 160], [460, 164], [412, 198], [414, 238], [446, 246]], [40, 60, 54, 40, 28]), 'pink', 'mane');
  k.r(ribbon([[470, 160], [548, 166], [586, 196], [588, 226], [564, 236]], [40, 56, 48, 36, 26]), 'purple', 'mane');
  horn(k, 500, 172, 124, 72, 0, 'gold');
  // face
  eye(k, 420, 292, 31, 39, -1);
  eye(k, 580, 292, 31, 39, 1);
  k.r(ell(358, 345, 28, 17), 'pink', 'cheek');
  k.r(ell(642, 345, 28, 17), 'pink', 'cheek');
  k.f(ell(478, 372, 6, 8, -0.3), INK); k.f(ell(522, 372, 6, 8, 0.3), INK);
  k.d(curve([[470, 396], [500, 410], [530, 396]]), 5);
  return s;
}

// ---------- side-view chibi unicorn (faces right; flip = faces left) ----------
const TAU = Math.PI * 2;
const P0 = (m, x, y) => { const q = m.transformPoint(new DOMPoint(x, y)); return [q.x, q.y]; };
const UCOL = { body: 'white', mane: ['pink', 'purple', 'blue', 'lilac'], tail: ['purple', 'pink', 'blue'], hoof: 'lilac', horn: 'gold',
  earin: 'pink', snout: 'lightpink', cheek: 'pink', mark: 'yellow', wing: 'lilac', crown: 'gold', gem: 'blue' };
const HEAD = [[-85, -30], [-62, -80], [0, -98], [58, -82], [90, -40], [110, 0], [126, 42], [110, 80], [60, 94], [0, 92], [-55, 72], [-88, 28]];
const SNOUT = [[72, 22], [110, 6], [124, 42], [108, 78], [64, 90], [50, 58]];
// leg centre lines [hip, knee, foot]: far back, far front, near back, near front
const LEGS = {
  stand: [[[-75, 20], [-80, 100], [-82, 165]], [[60, 25], [62, 100], [64, 165]], [[-50, 35], [-48, 105], [-50, 165]], [[88, 35], [90, 105], [92, 165]]],
  prance: [[[-75, 20], [-100, 95], [-112, 162]], [[60, 25], [66, 100], [70, 165]], [[-50, 35], [-46, 105], [-44, 165]], [[88, 35], [140, 80], [118, 128]]],
  fly: [[[-75, 20], [-125, 55], [-160, 62]], [[60, 25], [105, 70], [86, 112]], [[-50, 35], [-100, 80], [-140, 95]], [[88, 35], [140, 68], [124, 112]]],
  lie: [null, [[55, 30], [120, 58], [178, 58]], [[-55, 30], [-5, 64], [45, 66]], [[85, 34], [150, 66], [210, 66]]],
};
function uLeg(k, pts, c) {
  k.r(ribbon(pts, [64, 54, 48]), c.body, 'leg');
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
  k.r(ribbon([[b[0] - dx * 6, b[1] - dy * 6], [b[0] + dx * 8, b[1] + dy * 8]], [50, 52]), c.hoof, 'hoof');
}
// head parts in head coords (centre 0,0, facing right)
function uHead(k, c, o = {}) {
  const eyes = o.eyes || 'open';
  k.r(blob([[-28, -82], [-20, -150], [10, -92]], 0.8), c.body, 'ear');
  k.r(blob(HEAD), c.body, 'head');
  k.r(blob([[-60, -62], [-66, -150], [-14, -90]], 0.8), c.body, 'ear');
  k.r(blob([[-52, -78], [-58, -128], [-30, -92]], 0.8), c.earin, 'earin');
  k.r(blob(SNOUT), c.snout, 'snout');
  k.r(ell(22, 46, 21, 13), c.cheek, 'cheek');
  k.d(curve([[100, 30], [109, 38], [104, 48]]), 4.5);
  k.d(curve([[58, 66], [80, 82], [104, 70]]), 5);
  if (eyes === 'sleepy') sleepyEye(k, 22, -6, 24, -1);
  else if (eyes === 'happy') happyEye(k, 22, -8, 21);
  else eye(k, 24, -14, 22, 29, -1);
  const m = c.mane;
  if (!o.crown) k.r(ribbon([[-40, -88], [5, -98], [36, -78], [40, -48]], [38, 46, 32, 6]), m[0], 'mane');
  horn(k, 14, -92, 104, 46, 18, c.horn);
  if (o.crown) {
    k.r(path('M -66 -76 L -72 -124 L -50 -102 L -36 -136 L -20 -100 L 0 -122 L -4 -84 Z'), c.crown, 'crown');
    k.r(circ(-36, -95, 10), c.gem, 'gem');
  }
}
// the flowing mane strands down the back of the neck (head coords, drawn before the head)
function uMane(k, c, len = 1) {
  const st = [[-20, -88], [-55, -72], [-80, -42], [-92, -2]];
  st.forEach(([x, y], i) => {
    const pts = [[x, y], [x - 44, y + 40 * len], [x - 50, y + 100 * len], [x - 20, y + 140 * len]];
    k.r(ribbon(pts, [52, 58, 42, 6]), c.mane[i % c.mane.length], 'mane');
  });
}
function uWing(k, c, ws, dx = 0, dy = 0) {
  const W = [-5 + dx, -50 + dy];
  [[-165, 150], [-145, 185], [-123, 195], [-101, 165]].forEach(([a, L]) => {
    const r = (a * Math.PI) / 180, e = [W[0] + Math.cos(r) * L * ws, W[1] + Math.sin(r) * L * ws];
    const mid = [W[0] + Math.cos(r + 0.12) * L * ws * 0.55, W[1] + Math.sin(r + 0.12) * L * ws * 0.55];
    k.r(ribbon([W, mid, e], [44 * ws, 48 * ws, 8 * ws]), c.wing, 'wing');
  });
  k.r(blob([[-55, 10], [-62, -40], [-20, -72], [40, -50], [44, 0], [0, 18]].map(([x, y]) => [W[0] + x * ws, W[1] + y * ws])), c.wing, 'wing');
}
function uni(s, o = {}) {
  const { x = 500, y = 400, sc = 1, flip = false, uid = 0, pose = 'stand', tilt = 0 } = o;
  const c = { ...UCOL, ...(o.col || {}) };
  const base = M(x, y, sc, flip);
  let Gl = new DOMMatrix(), H = [150, -172], ht = tilt;
  if (pose === 'sit') { Gl = new DOMMatrix().translate(-70, 50).rotate(-28).translate(70, -50); ht += 22; }
  if (pose === 'rear') { Gl = new DOMMatrix().translate(-80, 60).rotate(-35).translate(80, -60); ht += 16; }
  if (pose === 'lie') H = [185, -92];
  const G = base.multiply(Gl);
  const kb = kit(s, base, uid), kg = kit(s, G, uid), kh = kit(s, G.translate(H[0], H[1]).rotate(ht).scale(0.9), uid);
  // legs: [kit, pts] far ones first
  let far = [], near = [];
  if (pose === 'sit') {
    const f1 = P0(Gl, 55, 25), f2 = P0(Gl, 82, 35);
    far = [[kb, [f1, [f1[0] + 4, 40], [f1[0] + 6, 106]]]];
    near = [[kb, [f2, [f2[0] + 4, 45], [f2[0] + 8, 106]]]];
  } else if (pose === 'rear') {
    far = [[kb, [P0(Gl, -75, 20), [-100, 100], [-112, 165]]], [kg, [[60, 25], [112, 52], [98, 98]]]];
    near = [[kb, [P0(Gl, -50, 35), [-52, 105], [-46, 165]]], [kg, [[88, 35], [148, 48], [150, 96]]]];
  } else {
    const L = LEGS[pose];
    far = [L[0], L[1]].filter(Boolean).map((p) => [kg, p]);
    near = [L[2], L[3]].filter(Boolean).map((p) => [kg, p]);
  }
  if (o.mermaid) { far = far.filter(([, p]) => p[0][0] > 0); near = near.filter(([, p]) => p[0][0] > 0); }
  far.forEach(([k, p]) => uLeg(k, p, c));
  if (o.wings) uWing(kg, c, o.ws || 1, 38, -16);
  if (o.mermaid) {
    kg.r(ribbon([[-40, 20], [-150, 60], [-200, 140], [-150, 200], [-70, 190]], [150, 120, 86, 56, 34]), c.tail[0], 'tail');
    kg.r(ell(-30, 158, 52, 26, -0.7), c.tail[1], 'tail');
    kg.r(ell(-24, 216, 52, 26, 0.6), c.tail[1], 'tail');
    for (const [tx, ty] of [[-140, 70], [-175, 120], [-120, 105]]) kg.d(curve([[tx - 14, ty - 6], [tx, ty + 8], [tx + 14, ty - 6]]), 3.5);
  } else if (pose === 'lie') {
    kg.r(ribbon([[-110, 10], [-170, 0], [-215, 40], [-190, 82], [-130, 80]], [40, 54, 52, 40, 8]), c.tail[0], 'tail');
  } else {
    kg.r(ribbon([[-108, -12], [-170, -58], [-228, -32], [-232, 40], [-198, 86]], [36, 52, 54, 44, 8]), c.tail[0], 'tail');
    kg.r(ribbon([[-106, 12], [-160, 24], [-190, 80], [-168, 122]], [32, 44, 40, 6]), c.tail[1], 'tail');
  }
  near.forEach(([k, p]) => uLeg(k, p, c));
  kg.r(ribbon([[45, -20], [108, -96], [H[0] + 4, H[1] + 40]], [150, 124, 104]), c.body, 'neck');
  const bodyPts = [[-120, -10], [-95, -60], [-20, -75], [60, -70], [115, -35], [120, 20], [80, 70], [0, 78], [-80, 70], [-118, 40]];
  kg.r(blob(o.mermaid ? bodyPts.map(([px, py]) => [px * 0.8 + 20, py]) : bodyPts), c.body, 'body');
  if (pose === 'sit') {
    kb.r(ell(-52, 62, 76, 60, -0.3), c.body, 'leg');
    kb.r(ribbon([[-24, 106], [24, 106]], [40, 42]), c.hoof, 'hoof');
  }
  if (!o.mermaid && o.mark !== false) (pose === 'sit' ? kb : kg).r(star(pose === 'sit' ? -60 : -62, pose === 'sit' ? 50 : 0, 26), c.mark, 'mark');
  if (o.wings) uWing(kg, c, o.ws || 1);
  uMane(kh, c, o.maneLen || (pose === 'lie' ? 0.75 : 1));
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

// ---------- 2. Sleepy baby unicorn on a cloud ----------
function sleepy() {
  const s = []; sky(s, 'navy');
  crescent(s, 165, 135, 88, 46, 'yellow');
  for (const [x, y, r] of [[340, 70, 24], [520, 120, 18], [640, 55, 26], [900, 90, 22], [960, 250, 16], [60, 330, 18], [380, 220, 14], [820, 200, 18]]) R(s, star(x, y, r), 'yellow');
  R(s, puff(480, 585, 860, 230, 9, 0.3), 'white');
  R(s, puff(900, 470, 200, 90), 'lightblue');
  uni(s, { x: 450, y: 432, sc: 1.12, pose: 'lie', eyes: 'sleepy', tilt: 6, col: { body: 'white', mane: ['lilac', 'pink', 'lightblue', 'purple'], tail: ['pink', 'lilac'], hoof: 'gold', mark: 'yellow' } });
  const k = kit(s);
  for (const [zx, zy, zs] of [[760, 280, 34], [810, 215, 42], [872, 140, 52]]) {
    const t = zs * 0.3;
    R(s, poly([[zx, zy], [zx + zs, zy], [zx + zs, zy + t], [zx + t * 1.3, zy + zs - t], [zx + zs, zy + zs - t], [zx + zs, zy + zs], [zx, zy + zs], [zx, zy + zs - t], [zx + zs - t * 1.3, zy + t], [zx, zy + t]]), 'white');
  }
  return s;
}

// ---------- 3. Flower-crown portrait (head only) ----------
function portrait() {
  const s = []; sky(s, 'lilac');
  for (const [x, y, r, c] of [[110, 120, 38, 'pink'], [205, 330, 22, 'red'], [880, 90, 30, 'pink'], [930, 300, 24, 'purple']]) R(s, heart(x, y, r), c);
  for (const [x, y] of [[300, 60], [70, 450], [960, 470]]) R(s, star(x, y, 20), 'yellow');
  const c = { ...UCOL, body: 'white', mane: ['pink', 'purple', 'blue', 'mint', 'yellow'], horn: 'gold' };
  const k = kit(s, M(520, 352, 1.5, true));
  k.r(ribbon([[-20, 60], [-45, 190], [-60, 320]], [150, 185, 220]), c.body, 'neck');
  // long curly mane
  [[-20, -88], [-52, -76], [-78, -48], [-92, -10], [-90, 30]].forEach(([x, y], i) => {
    k.r(ribbon([[x, y], [x - 50, y + 50], [x - 34, y + 135], [x - 74, y + 205], [x - 52, y + 262]], [50, 58, 56, 50, 40]), c.mane[i], 'mane');
    k.d(spiral(x - 52, y + 258, 15, 1.3, i), 3.5);
  });
  uHead(k, c, { eyes: 'open' });
  // flower crown
  for (const [x, y, ang] of [[-70, -78, -150], [-40, -102, -110], [38, -96, -60], [70, -76, -20]]) leaf(k, x, y, 34, ang);
  [[-88, -52, 'pink'], [-62, -86, 'yellow'], [-30, -100, 'red'], [44, -88, 'blue'], [74, -64, 'pink'], [98, -34, 'purple']].forEach(([x, y, pc], i) =>
    bloom(k, x, y, i % 2 ? 19 : 24, pc, i % 2 ? 'orange' : 'yellow'));
  const kg = kit(s);
  bloom(kg, 80, 620, 44, 'pink'); bloom(kg, 180, 660, 30, 'blue'); bloom(kg, 930, 610, 44, 'purple'); bloom(kg, 840, 665, 28, 'orange');
  leaf(kg, 120, 600, 60, -40); leaf(kg, 890, 590, 60, -140);
  return s;
}

// ---------- 4. Flying pegasus over a rainbow ----------
function pegasus() {
  const s = []; sky(s, 'lightblue');
  rainbow(s, 500, 720, 600, 42);
  R(s, puff(130, 640, 330, 140), 'white'); R(s, puff(870, 650, 330, 140), 'white');
  R(s, puff(110, 140, 170, 76), 'white'); R(s, puff(900, 110, 160, 70), 'white');
  uni(s, { x: 520, y: 362, sc: 0.95, pose: 'fly', wings: true, ws: 1.45, eyes: 'open',
    col: { body: 'white', mane: ['pink', 'purple', 'lilac', 'pink'], tail: ['pink', 'lilac'], wing: 'white', hoof: 'gold', mark: 'pink' } });
  for (const [x, y] of [[60, 60], [320, 80], [860, 220]]) R(s, star(x, y, 22), 'yellow');
  return s;
}

// ---------- 5. Birthday unicorn with a cake ----------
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
  uni(s, { x: 330, y: 418, sc: 0.95, pose: 'stand', eyes: 'happy', crown: true,
    col: { body: 'white', mane: ['pink', 'yellow', 'mint', 'purple'], tail: ['pink', 'mint'], hoof: 'purple', crown: 'gold', gem: 'red' } });
  return s;
}

// ---------- 6. Mommy and baby nuzzling ----------
function mommy() {
  const s = []; sky(s, 'lightblue');
  R(s, puff(150, 110, 220, 90), 'white'); R(s, puff(830, 90, 200, 80), 'white');
  ground(s, 'green', 572);
  const k = kit(s);
  bloom(k, 70, 640, 30, 'pink'); bloom(k, 470, 665, 24, 'yellow', 'orange'); bloom(k, 950, 630, 30, 'purple');
  uni(s, { x: 318, y: 398, sc: 0.95, pose: 'stand', tilt: 50, eyes: 'happy',
    col: { body: 'white', mane: ['purple', 'pink', 'lilac', 'blue'], tail: ['purple', 'pink'], hoof: 'gold' } });
  uni(s, { x: 690, y: 480, sc: 0.62, flip: true, uid: 1, pose: 'stand', tilt: -28, eyes: 'happy',
    col: { body: 'lightpink', mane: ['blue', 'mint', 'lightblue', 'teal'], tail: ['blue', 'mint'], hoof: 'lilac', mark: 'pink' } });
  R(s, heart(580, 190, 52), 'red');
  R(s, heart(670, 110, 28), 'pink');
  return s;
}

// ---------- 7. Mermaid unicorn under the sea ----------
function mermaid() {
  const s = []; sky(s, 'lightblue');
  R(s, path('M -20 600 C 150 575 300 610 500 595 C 700 580 850 610 1020 590 L 1020 720 L -20 720 Z'), 'peach');
  seaweed(s, 70, 640, 260, 'green'); seaweed(s, 140, 650, 180, 'mint'); seaweed(s, 930, 640, 240, 'green');
  shell(s, 300, 665, 1.1, 'pink'); R(s, star(820, 640, 34), 'orange');
  fish(s, 160, 200, 0.9, 'orange'); fish(s, 860, 380, 0.8, 'yellow', true);
  uni(s, { x: 530, y: 372, sc: 0.95, pose: 'fly', mermaid: true, eyes: 'open',
    col: { body: 'white', mane: ['teal', 'purple', 'blue', 'mint'], tail: ['teal', 'purple'], hoof: 'lilac' } });
  for (const [x, y, r] of [[890, 130, 26], [940, 70, 16], [860, 240, 14], [420, 80, 18], [360, 170, 12]]) bubble(s, x, y, r);
  return s;
}

// ---------- 8. Princess unicorn at the castle ----------
function princess() {
  const s = []; sky(s, 'lightblue');
  R(s, puff(620, 90, 200, 80), 'white'); R(s, puff(900, 160, 160, 66), 'white');
  ground(s, 'green', 570);
  castle(s);
  const k = kit(s);
  bloom(k, 470, 650, 26, 'pink'); bloom(k, 960, 640, 30, 'purple'); bloom(k, 560, 680, 20, 'yellow', 'orange');
  uni(s, { x: 700, y: 382, sc: 0.95, flip: true, pose: 'prance', crown: true, eyes: 'open',
    col: { body: 'white', mane: ['pink', 'lilac', 'purple', 'pink'], tail: ['pink', 'purple'], hoof: 'gold', crown: 'gold', gem: 'pink', mark: 'pink' } });
  return s;
}

// ---------- 9. Unicorn and her bunny friend ----------
function bunny() {
  const s = []; sky(s, 'lightblue');
  R(s, puff(140, 100, 210, 86), 'white');
  ground(s, 'green', 560);
  butterfly(s, 560, 140, 1.1, 'pink', 'yellow'); butterfly(s, 880, 120, 0.9, 'blue', 'lilac');
  const k = kit(s);
  bloom(k, 60, 640, 32, 'red'); bloom(k, 520, 660, 26, 'purple'); bloom(k, 960, 650, 30, 'pink');
  uni(s, { x: 360, y: 470, sc: 0.92, pose: 'sit', eyes: 'open',
    col: { body: 'white', mane: ['purple', 'blue', 'pink', 'lilac'], tail: ['purple', 'blue'], hoof: 'pink' } });
  // bunny
  const b = kit(s, M(770, 470, 1));
  b.r(ribbon([[-22, -60], [-34, -140], [-24, -175]], [34, 40, 30]), 'white');
  b.r(ribbon([[22, -60], [40, -140], [34, -172]], [34, 40, 30]), 'white');
  b.r(ribbon([[-24, -80], [-32, -140]], [14, 16]), 'pink');
  b.r(ribbon([[24, -80], [38, -138]], [14, 16]), 'pink');
  b.r(ell(0, 70, 74, 80), 'white');
  b.r(ell(0, 80, 40, 46), 'lightpink');
  b.r(ell(-44, 142, 40, 20), 'white'); b.r(ell(44, 142, 40, 20), 'white');
  b.r(circ(0, -20, 66), 'white');
  eye(b, -24, -24, 12, 15, -1, false); eye(b, 24, -24, 12, 15, 1, false);
  b.r(ell(-42, 6, 13, 8), 'pink'); b.r(ell(42, 6, 13, 8), 'pink');
  b.f(heart(0, 2, 8), INK);
  b.d(curve([[-12, 16], [0, 24], [12, 16]]), 4);
  // carrot in her paws
  b.r(blob([[-14, 40], [14, 40], [4, 110], [-4, 110]], 0.6), 'orange');
  leaf(b, 0, 40, 30, -110); leaf(b, 0, 40, 28, -70);
  b.r(ell(-30, 52, 20, 15), 'white'); b.r(ell(30, 52, 20, 15), 'white');
  return s;
}

// ---------- 10. Dancing (rearing) unicorn with stars ----------
function rearing() {
  const s = []; sky(s, 'lilac');
  ground(s, 'mint', 590);
  for (const [x, y, r] of [[120, 120, 40], [880, 140, 46], [800, 330, 26], [180, 360, 28], [330, 60, 20], [660, 50, 22]]) R(s, star(x, y, r), 'yellow');
  const k = kit(s);
  for (const [x, y] of [[250, 230], [930, 260], [60, 520], [940, 520]]) sparkle(s, x, y, 16);
  bloom(k, 120, 650, 30, 'pink'); bloom(k, 880, 655, 30, 'blue');
  uni(s, { x: 500, y: 444, sc: 0.95, pose: 'rear', eyes: 'happy',
    col: { body: 'white', mane: ['red', 'orange', 'yellow', 'green'], tail: ['blue', 'purple'], hoof: 'pink', mark: 'pink' } });
  return s;
}

// ---------- the list ----------
// defaults: colours for 3D unicorn parts this picture does not show ('=x' copies part x)
const PICS = [
  { id: 'kawaii', title: 'Kawaii Unicorn', name: 'Sparkle', world: 'meadow', build: kawaii, defaults: { neck0: '=body0', wing0: 'lilac' } },
  { id: 'sleepy', title: 'Sleepy Baby Unicorn', name: 'Moonbeam', world: 'night', build: sleepy, defaults: { wing0: 'lilac' } },
  { id: 'flowercrown', title: 'Flower Crown Unicorn', name: 'Blossom', world: 'garden', build: portrait,
    defaults: { body0: '=head0', leg0: '=head0', hoof0: 'gold', tail0: '=mane0', tail1: '=mane1', mark0: 'pink', wing0: 'lilac' } },
  { id: 'pegasus', title: 'Flying Pegasus', name: 'Twinkle', world: 'clouds', build: pegasus, defaults: {} },
  { id: 'birthday', title: 'Birthday Unicorn', name: 'Confetti', world: 'candy', build: birthday, defaults: { wing0: 'pink' } },
  { id: 'mommy', title: 'Mommy and Baby', name: 'Starlight', world: 'meadow', build: mommy, defaults: { wing0: 'lilac' } },
  { id: 'mermaid', title: 'Mermaid Unicorn', name: 'Bubbles', world: 'sea', build: mermaid, defaults: { leg2: '=leg0', leg3: '=leg1', hoof2: '=hoof0', hoof3: '=hoof1', mark0: 'teal', wing0: 'mint' } },
  { id: 'princess', title: 'Princess Unicorn', name: 'Princess', world: 'castle', build: princess, defaults: { wing0: 'pink' } },
  { id: 'bunny', title: 'Unicorn and Bunny', name: 'Daisy', world: 'garden', build: bunny, defaults: { leg3: '=leg0', hoof3: '=hoof0', wing0: 'lilac' } },
  { id: 'dancing', title: 'Dancing Unicorn', name: 'Stardust', world: 'night', build: rearing, defaults: { wing0: 'lilac' } },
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
