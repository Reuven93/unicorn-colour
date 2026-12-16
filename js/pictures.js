// The colouring pictures. Each picture is a list of shapes in back-to-front order.
// Shape kinds: { p, c, part }  colourable area (c = colour name it should be)
//              { p, fixed }     filled, not colourable (eyes)
//              { p, deco, lw }  a line only (eyelashes, smile, strings)
import { path, ell, circ, rrect, poly, star, heart, xf, ring, tuft, cloud, petals, line } from './shapes.js';

export const COLOURS = {
  red: '#ff5470', orange: '#ff9a3c', yellow: '#ffe14d', green: '#5fd068', mint: '#a6f0cf', teal: '#33c9c4',
  blue: '#4aa3ff', lightblue: '#aee0ff', navy: '#34408f', purple: '#a463ff', lilac: '#dcbcff', pink: '#ff7fc0',
  lightpink: '#ffd3ea', peach: '#ffd2ae', brown: '#b57e55', gold: '#ffbd2e', white: '#ffffff',
};
export const COLOUR_ORDER = Object.keys(COLOURS);
export const EXTRA_COLOURS = ['#ff2d55', '#ff6b00', '#00c389', '#0a84ff', '#bf5af2', '#ff9ff3', '#000000', '#8e8e93'];

const RAINBOW = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];

// leg poses: [hipX, hipY, angleDeg, length]  far back, far front, near back, near front
const POSES = {
  stand: [[-95, 35, 3], [95, 35, -3], [-122, 42, -2], [112, 42, 2]],
  fly: [[-95, 35, 50, 104], [95, 30, -58, 94], [-122, 40, 38, 110], [112, 38, -46, 100]],
  prance: [[-95, 35, 8], [95, 30, -64, 98], [-122, 42, -6], [112, 38, -34, 104]],
};

function legPaths(hx, hy, a, len = 118, w = 44) {
  const m = new DOMMatrix().translate(hx, hy).rotate(a);
  return { leg: xf(rrect(-w / 2, -14, w, len + 14, w * 0.45), m), hoof: xf(rrect(-w / 2 - 3, len - 30, w + 6, 36, 12), m) };
}

const WING = 'M 40 -42 C 30 -120 -20 -200 -122 -236 C -106 -206 -116 -196 -142 -190 C -112 -170 -122 -154 -148 -144 C -118 -124 -124 -110 -142 -94 C -96 -84 -62 -70 -40 -42 Z';

export function unicorn(o = {}) {
  const { x = 500, y = 400, s = 1, flip = false, pose = 'stand', uid = 0, crown = true } = o;
  const C = Object.assign({ body: 'lightpink', snout: 'peach', mane: RAINBOW, hoof: 'purple', horn: 'gold', wing: 'lilac',
    crown: 'gold', gem: 'blue', cheek: 'pink', ear: 'pink', mark: 'yellow' }, o.col || {});
  const m = new DOMMatrix().translate(x, y).scale(flip ? -s : s, s);
  const T = (p) => xf(p, m);
  const out = [];
  const r = (p, c, part) => out.push({ p: T(p), c, part, uid });
  const f = (p, fill, nl) => out.push({ p: T(p), fixed: fill, nl, uid });
  const d = (p, lw = 3.5) => out.push({ p: T(p), deco: true, lw });
  const M = C.mane;
  const lp = POSES[pose].map(([hx, hy, a, len]) => legPaths(hx, hy, a, len));

  for (const i of [0, 1]) { r(lp[i].leg, C.body, 'leg'); r(lp[i].hoof, C.hoof, 'hoof'); }
  r(tuft(-176, -50, 30, 205), M[1 % M.length], 'tail');
  r(tuft(-196, -2, 32, 185), M[3 % M.length], 'tail');
  r(tuft(-184, 46, 30, 162), M[5 % M.length], 'tail');
  r(path('M 70 -50 C 85 -120 115 -165 150 -190 L 225 -150 C 190 -110 170 -60 150 5 Z'), C.body, 'neck');
  r(ell(0, 0, 150, 95), C.body, 'body');
  r(star(-82, -6, 24), C.mark, 'mark');
  for (const i of [2, 3]) { r(lp[i].leg, C.body, 'leg'); r(lp[i].hoof, C.hoof, 'hoof'); }
  r(path(WING), C.wing, 'wing');
  d(path('M 14 -60 C -4 -120 -52 -172 -104 -206'));
  d(path('M 0 -54 C -34 -98 -82 -132 -128 -152'));
  const MP = [[52, -48, 28, 200], [68, -86, 33, 195], [86, -128, 37, 190], [106, -172, 39, 185], [132, -214, 40, 178], [168, -246, 37, 168]];
  MP.forEach(([cx, cy, rr, a], i) => r(tuft(cx, cy, rr, a), M[(MP.length - 1 - i) % M.length], 'mane'));
  r(path('M 150 -228 Q 138 -292 172 -298 Q 188 -262 182 -236 Z'), C.body, 'ear');
  r(path('M 158 -238 Q 151 -280 170 -285 Q 178 -262 176 -242 Z'), C.ear, 'earin');
  r(ell(205, -185, 78, 66, 0.15), C.body, 'head');
  r(ell(268, -150, 50, 40, 0.35), C.snout, 'snout');
  r(ell(200, -163, 14, 8, 0.1), C.cheek, 'cheek');
  f(ell(210, -200, 12.5, 17, 0.1), '#3b2650');
  f(circ(214, -206, 5), '#ffffff', true);
  f(circ(206, -192, 2.6), '#ffffff', true);
  d(path('M 219 -212 L 228 -219'), 3); d(path('M 214 -216 L 219 -226'), 3); d(path('M 222 -205 L 232 -208'), 3);
  d(path('M 294 -166 q 6 -5 11 1'), 3);
  d(path('M 256 -122 Q 270 -111 286 -123'), 3.5);
  if (crown) {
    r(path('M 170 -240 L 164 -278 L 178 -262 L 187 -288 L 196 -262 L 210 -278 L 206 -238 Z'), C.crown, 'crown');
    r(circ(187, -252, 5.5), C.gem, 'gem');
  }
  r(path('M 212 -240 L 262 -342 L 240 -234 Z'), C.horn, 'horn');
  const A = [212, -240], B = [240, -234], Tp = [262, -342];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (const t of [0.28, 0.52, 0.74]) d(line([lerp(A, Tp, t), lerp(B, Tp, t + 0.1)]), 3);
  r(tuft(224, -242, 20, 38), M[0], 'mane');
  return out;
}

// ---------- small scenery helpers (push into list s) ----------
const R = (s, p, c, part) => s.push({ p, c, part });
const D = (s, p, lw = 4) => s.push({ p, deco: true, lw });
const F = (s, p, fill, nl) => s.push({ p, fixed: fill, nl });
const sky = (s, c) => R(s, rrect(-20, -20, 1040, 740, 0), c, 'sky');

function flower(s, x, y, r, pc, cc = 'yellow', stem = true) {
  if (stem) D(s, path(`M ${x} ${y} q ${r * 0.3} ${r * 1.2} 0 ${r * 2.4}`), 5);
  R(s, petals(x, y, r), pc);
  R(s, circ(x, y, r * 0.34), cc);
}
function sun(s, x, y, r) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const p = (rr, da) => [x + Math.cos(a + da) * rr, y + Math.sin(a + da) * rr];
    R(s, poly([p(r * 1.15, -0.2), p(r * 1.75, 0), p(r * 1.15, 0.2)]), 'orange');
  }
  R(s, circ(x, y, r), 'yellow');
}
function rainbow(s, cx, cy, R1, w) {
  RAINBOW.forEach((c, i) => R(s, ring(cx, cy, R1 - i * w, R1 - (i + 1) * w), c));
}
function sparkle(s, x, y, r) {
  D(s, line([[x - r, y], [x + r, y]]), 3);
  D(s, line([[x, y - r], [x, y + r]]), 3);
}
function butterfly(s, x, y, k, c1, c2) {
  R(s, ell(x - 22 * k, y - 14 * k, 24 * k, 18 * k, -0.5), c1);
  R(s, ell(x + 22 * k, y - 14 * k, 24 * k, 18 * k, 0.5), c1);
  R(s, ell(x - 16 * k, y + 14 * k, 15 * k, 12 * k, 0.4), c2);
  R(s, ell(x + 16 * k, y + 14 * k, 15 * k, 12 * k, -0.4), c2);
  R(s, ell(x, y, 6 * k, 24 * k), 'purple');
  D(s, path(`M ${x - 3 * k} ${y - 22 * k} q -6 -14 -14 -16 M ${x + 3 * k} ${y - 22 * k} q 6 -14 14 -16`), 3);
}
function balloon(s, x, y, c) {
  D(s, path(`M ${x} ${y + 52} q 14 40 -6 80 q -16 34 4 70`), 3);
  R(s, poly([[x - 8, y + 58], [x + 8, y + 58], [x, y + 46]]), c);
  R(s, ell(x, y, 40, 50), c);
  F(s, ell(x - 14, y - 20, 7, 12, 0.5), 'rgba(255,255,255,0.85)', true);
}
function bubble(s, x, y, r) {
  R(s, circ(x, y, r), 'lightblue');
  F(s, ell(x - r * 0.35, y - r * 0.35, r * 0.22, r * 0.14, -0.7), '#ffffff', true);
}
function fish(s, x, y, k, c, flip = false) {
  const m = new DOMMatrix().translate(x, y).scale(flip ? -k : k, k);
  R(s, xf(poly([[-38, 0], [-62, -22], [-58, 22]]), m), c);
  R(s, xf(ell(0, 0, 44, 28), m), c);
  R(s, xf(path('M -6 -26 Q 6 -44 20 -24 Z'), m), 'yellow');
  F(s, xf(circ(22, -6, 6), m), '#3b2650');
  F(s, xf(circ(24, -8, 2), m), '#ffffff', true);
}
function seaweed(s, x, y, h, c) {
  const p = new Path2D();
  p.moveTo(x - 14, y);
  for (let i = 1; i <= 4; i++) p.quadraticCurveTo(x - 14 + (i % 2 ? 26 : -26), y - h * (i - 0.5) / 4, x - 14 + (i === 4 ? 10 : 0), y - h * i / 4);
  for (let i = 3; i >= 0; i--) p.quadraticCurveTo(x + 14 + (i % 2 ? -26 : 26) + 0, y - h * (i + 0.5) / 4, x + 14, y - h * i / 4);
  p.closePath();
  R(s, p, c);
}
function shell(s, x, y, k, c) {
  const p = path(`M ${x} ${y} L ${x - 34 * k} ${y - 26 * k} Q ${x} ${y - 70 * k} ${x + 34 * k} ${y - 26 * k} Z`);
  R(s, p, c);
  for (const dx of [-16, 0, 16]) D(s, line([[x, y], [x + dx * k, y - 46 * k]]), 3);
}
function lollipop(s, x, y, r, c) {
  R(s, rrect(x - 7, y, 14, 170, 7), 'white');
  R(s, circ(x, y, r), c);
  D(s, path(`M ${x} ${y} m -${r * 0.15} 0 a ${r * 0.2} ${r * 0.2} 0 1 1 ${r * 0.4} 0 a ${r * 0.4} ${r * 0.4} 0 1 1 -${r * 0.8} 0 a ${r * 0.62} ${r * 0.62} 0 1 1 ${r * 1.24} 0`), 4);
}
function cupcake(s, x, y, k, fc, wc) {
  R(s, poly([[x - 42 * k, y - 40 * k], [x + 42 * k, y - 40 * k], [x + 30 * k, y + 20 * k], [x - 30 * k, y + 20 * k]]), wc);
  R(s, cloud(x, y - 60 * k, 0.55 * k), fc);
  R(s, circ(x + 4 * k, y - 98 * k, 11 * k), 'red');
}
function castle(s) {
  R(s, rrect(185, 150, 100, 200, 0), 'lilac');
  R(s, poly([[175, 155], [235, 50], [295, 155]]), 'purple');
  D(s, line([[235, 50], [235, 18]]), 4);
  R(s, poly([[237, 20], [272, 30], [237, 40]]), 'pink');
  R(s, path('M 110 300 L 110 270 L 140 270 L 140 290 L 165 290 L 165 270 L 195 270 L 195 290 L 220 290 L 220 270 L 250 270 L 250 290 L 275 290 L 275 270 L 305 270 L 305 290 L 330 290 L 330 270 L 360 270 L 360 300 L 360 580 L 110 580 Z'), 'lightblue');
  for (const [x, w] of [[50, 90], [330, 90]]) {
    R(s, rrect(x, 230, w, 350, 0), 'lilac');
    R(s, poly([[x - 12, 235], [x + w / 2, 120], [x + w + 12, 235]]), 'blue');
    D(s, line([[x + w / 2, 120], [x + w / 2, 92]]), 4);
    R(s, poly([[x + w / 2 + 2, 94], [x + w / 2 + 34, 103], [x + w / 2 + 2, 112]]), 'yellow');
    R(s, path(`M ${x + 30} 330 a 15 15 0 0 1 30 0 L ${x + 60} 370 L ${x + 30} 370 Z`), 'yellow');
  }
  R(s, path('M 195 580 L 195 470 a 40 40 0 0 1 80 0 L 275 580 Z'), 'brown');
  R(s, path('M 215 220 a 20 20 0 0 1 40 0 L 255 262 L 215 262 Z'), 'yellow');
  R(s, heart(235, 395, 26), 'pink');
}

// ---------- the pictures ----------
const PICS = [
  { id: 'rainbow', title: 'Rainbow Meadow', name: 'Sparkle', build() {
    const s = []; sky(s, 'lightblue');
    sun(s, 890, 100, 50);
    rainbow(s, 420, 580, 420, 34);
    R(s, cloud(140, 170, 1), 'white'); R(s, cloud(730, 110, 0.75), 'white');
    R(s, path('M -20 530 C 150 480 330 510 480 550 L 480 720 L -20 720 Z'), 'mint');
    R(s, path('M -20 600 C 200 548 420 616 620 578 C 800 544 900 566 1020 552 L 1020 720 L -20 720 Z'), 'green');
    flower(s, 100, 628, 24, 'pink'); flower(s, 880, 622, 22, 'purple'); flower(s, 955, 662, 16, 'red'); flower(s, 210, 668, 16, 'orange');
    s.push(...unicorn({ x: 575, y: 430, s: 0.84 }));
    return s; } },
  { id: 'night', title: 'Starry Night', name: 'Moonbeam', build() {
    const s = []; sky(s, 'navy');
    R(s, circ(840, 120, 70), 'yellow');
    R(s, circ(815, 100, 14), 'gold'); R(s, circ(865, 145, 10), 'gold'); R(s, circ(860, 92, 8), 'gold');
    for (const [x, y, r] of [[90, 90, 26], [260, 60, 18], [400, 130, 22], [620, 70, 26], [140, 300, 20], [930, 300, 22], [700, 230, 16], [60, 480, 18]]) R(s, star(x, y, r), 'yellow');
    for (const [x, y] of [[330, 250], [560, 160], [960, 430], [200, 200]]) sparkle(s, x, y, 10);
    R(s, cloud(150, 600, 1.3), 'lilac'); R(s, cloud(500, 640, 1.6), 'lilac'); R(s, cloud(870, 610, 1.3), 'lilac');
    s.push(...unicorn({ x: 500, y: 380, s: 0.86, pose: 'fly', col: { body: 'lilac', snout: 'lightpink', wing: 'lightblue', hoof: 'blue' } }));
    return s; } },
  { id: 'castle', title: 'Princess Castle', name: 'Princess', build() {
    const s = []; sky(s, 'lightpink');
    R(s, cloud(600, 110, 0.8), 'white'); R(s, cloud(900, 180, 0.6), 'white');
    castle(s);
    R(s, path('M -20 580 C 250 550 600 600 1020 560 L 1020 720 L -20 720 Z'), 'green');
    R(s, heart(520, 230, 22), 'red'); R(s, heart(950, 330, 18), 'pink'); R(s, heart(470, 330, 14), 'purple');
    flower(s, 420, 640, 20, 'pink'); flower(s, 960, 640, 20, 'orange');
    s.push(...unicorn({ x: 690, y: 420, s: 0.82, pose: 'prance', col: { body: 'white', wing: 'pink', hoof: 'gold' } }));
    return s; } },
  { id: 'clouds', title: 'Flying in the Clouds', name: 'Twinkle', build() {
    const s = []; sky(s, 'lightblue');
    rainbow(s, 230, 330, 210, 24);
    R(s, cloud(110, 330, 0.9), 'white');
    for (const [x, y] of [[700, 90], [900, 140]]) D(s, path(`M ${x} ${y} q 14 -14 28 0 q 14 -14 28 0`), 4);
    R(s, star(880, 300, 24), 'yellow'); R(s, star(80, 120, 18), 'yellow');
    R(s, cloud(130, 610, 1.5), 'white'); R(s, cloud(470, 650, 1.7), 'lilac'); R(s, cloud(830, 610, 1.6), 'white');
    s.push(...unicorn({ x: 560, y: 360, s: 0.9, pose: 'fly', col: { body: 'lightblue', snout: 'white', wing: 'white', hoof: 'pink' } }));
    return s; } },
  { id: 'sea', title: 'Under the Sea', name: 'Bubbles', build() {
    const s = []; sky(s, 'teal');
    R(s, path('M -20 590 C 200 560 380 610 600 585 C 800 562 900 590 1020 575 L 1020 720 L -20 720 Z'), 'peach');
    seaweed(s, 70, 620, 240, 'green'); seaweed(s, 150, 640, 160, 'mint'); seaweed(s, 930, 630, 220, 'green');
    shell(s, 300, 650, 1, 'pink'); R(s, star(820, 640, 30), 'orange'); shell(s, 700, 665, 0.8, 'lilac');
    for (const [x, y, r] of [[860, 120, 26], [900, 200, 16], [830, 270, 12], [120, 140, 20], [170, 80, 12], [420, 90, 14]]) bubble(s, x, y, r);
    fish(s, 160, 330, 0.9, 'orange'); fish(s, 880, 420, 0.8, 'yellow', true);
    s.push(...unicorn({ x: 520, y: 360, s: 0.84, pose: 'fly', col: { body: 'lightpink', wing: 'mint', hoof: 'teal' } }));
    return s; } },
  { id: 'garden', title: 'Flower Garden', name: 'Daisy', build() {
    const s = []; sky(s, 'lightblue');
    sun(s, 110, 100, 46);
    R(s, path('M -20 560 C 250 520 600 580 1020 540 L 1020 720 L -20 720 Z'), 'green');
    for (const [x, y, r, c] of [[120, 420, 56, 'pink'], [890, 400, 62, 'purple']]) {
      R(s, rrect(x - 8, y, 16, 600 - y + 40, 8), 'green');
      R(s, ell(x + 34, y + 110, 34, 14, -0.5), 'mint');
      R(s, petals(x, y, r, 6), c); R(s, circ(x, y, r * 0.34), 'yellow');
    }
    flower(s, 300, 640, 26, 'red'); flower(s, 700, 650, 24, 'orange'); flower(s, 980, 650, 18, 'pink');
    butterfly(s, 330, 160, 1, 'pink', 'yellow'); butterfly(s, 760, 110, 0.8, 'blue', 'lilac');
    s.push(...unicorn({ x: 555, y: 420, s: 0.8, col: { body: 'white', wing: 'pink', snout: 'lightpink', hoof: 'green' } }));
    return s; } },
  { id: 'family', title: 'Mommy and Baby', name: 'Starlight', build() {
    const s = []; sky(s, 'lightblue');
    rainbow(s, 860, 600, 280, 26);
    R(s, path('M -20 580 C 250 545 600 600 1020 565 L 1020 720 L -20 720 Z'), 'green');
    R(s, heart(520, 120, 30), 'pink'); R(s, heart(600, 70, 18), 'red'); R(s, heart(460, 60, 16), 'purple');
    flower(s, 80, 640, 20, 'yellow', 'orange'); flower(s, 640, 660, 18, 'pink');
    s.push(...unicorn({ x: 330, y: 410, s: 0.78, uid: 0 }));
    s.push(...unicorn({ x: 790, y: 470, s: 0.5, flip: true, uid: 1, crown: false, col: { body: 'lightblue', snout: 'white', wing: 'white', hoof: 'pink' } }));
    return s; } },
  { id: 'party', title: 'Birthday Party', name: 'Confetti', build() {
    const s = []; sky(s, 'lilac');
    D(s, path('M -20 40 Q 250 120 500 50 Q 750 -10 1020 60'), 4);
    [[60, 64, 'pink'], [180, 92, 'yellow'], [300, 96, 'blue'], [420, 72, 'green'], [580, 42, 'orange'], [700, 34, 'pink'], [820, 42, 'yellow'], [940, 56, 'blue']]
      .forEach(([x, y, c]) => R(s, poly([[x - 28, y - 6], [x + 28, y - 6], [x, y + 44]]), c));
    R(s, path('M -20 590 C 250 570 600 600 1020 580 L 1020 720 L -20 720 Z'), 'mint');
    balloon(s, 90, 230, 'red'); balloon(s, 175, 180, 'yellow'); balloon(s, 950, 230, 'blue');
    R(s, ell(820, 590, 120, 22), 'white');
    R(s, rrect(720, 470, 200, 120, 18), 'pink');
    R(s, path('M 720 500 L 720 488 Q 720 470 738 470 L 902 470 Q 920 470 920 488 L 920 500 Q 900 520 880 500 Q 860 520 840 500 Q 820 520 800 500 Q 780 520 760 500 Q 740 520 720 500 Z'), 'white');
    R(s, rrect(750, 380, 140, 92, 16), 'lightpink');
    for (const x of [785, 820, 855]) {
      R(s, rrect(x - 7, 330, 14, 50, 5), 'blue');
      R(s, tuft(x, 312, 9, -90), 'orange');
    }
    R(s, star(820, 525, 18), 'yellow');
    s.push(...unicorn({ x: 420, y: 430, s: 0.8, col: { body: 'white', wing: 'lightblue', hoof: 'pink' } }));
    return s; } },
  { id: 'heart', title: 'Big Love Heart', name: 'Lovely', build() {
    const s = []; sky(s, 'lightpink');
    R(s, heart(500, 300, 270), 'pink');
    R(s, heart(500, 300, 190), 'red');
    for (const [x, y, r, c] of [[100, 120, 30, 'purple'], [900, 110, 34, 'purple'], [140, 420, 20, 'red'], [880, 420, 22, 'pink']]) R(s, heart(x, y, r), c);
    for (const [x, y] of [[60, 260], [950, 260], [260, 40], [740, 40]]) R(s, star(x, y, 18), 'yellow');
    R(s, cloud(120, 620, 1.5), 'white'); R(s, cloud(500, 650, 1.8), 'white'); R(s, cloud(880, 620, 1.5), 'white');
    s.push(...unicorn({ x: 505, y: 430, s: 0.8, col: { body: 'white', wing: 'lilac', snout: 'lightpink', hoof: 'gold', mark: 'pink' } }));
    return s; } },
  { id: 'candy', title: 'Candy Land', name: 'Lolly', build() {
    const s = []; sky(s, 'lightblue');
    R(s, path('M -20 520 C 200 470 400 520 600 500 C 800 480 900 500 1020 490 L 1020 720 L -20 720 Z'), 'lightpink');
    lollipop(s, 110, 330, 62, 'pink'); lollipop(s, 900, 300, 56, 'purple');
    R(s, path('M -20 610 C 250 580 600 620 1020 590 L 1020 720 L -20 720 Z'), 'mint');
    cupcake(s, 230, 640, 1, 'pink', 'yellow'); cupcake(s, 820, 650, 0.9, 'lilac', 'blue');
    R(s, cloud(620, 90, 0.8), 'white'); R(s, star(380, 80, 22), 'yellow');
    s.push(...unicorn({ x: 545, y: 420, s: 0.82, pose: 'prance', col: { body: 'lilac', snout: 'lightpink', wing: 'pink', hoof: 'purple', mane: ['pink', 'purple', 'blue', 'pink', 'purple', 'blue'] } }));
    return s; } },
];

export const PICTURES = PICS.map(({ id, title, name }) => ({ id, title, name }));
const cache = {};
export function getPicture(id) {
  if (!cache[id]) {
    const def = PICS.find((p) => p.id === id);
    cache[id] = { id, title: def.title, name: def.name, shapes: def.build() };
  }
  return cache[id];
}

export const NAMES = ['Sparkle', 'Moonbeam', 'Princess', 'Twinkle', 'Bubbles', 'Daisy', 'Starlight', 'Confetti', 'Lovely', 'Lolly',
  'Rainbow', 'Glitter', 'Cupcake', 'Stardust', 'Sugar', 'Blossom', 'Shimmer', 'Honey', 'Snowflake', 'Pearl'];
