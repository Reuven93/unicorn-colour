// Scenery pieces shared by the pictures (flowers, sun, rainbow, sea life, sweets, castle).
// Each helper pushes shapes into the list s.
import { path, ell, circ, rrect, poly, star, heart, xf, ring, cloud, petals, line } from './shapes.js';

export const RAINBOW = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];

export const R = (s, p, c, part) => s.push({ p, c, part });
export const D = (s, p, lw = 4) => s.push({ p, deco: true, lw });
export const F = (s, p, fill, nl) => s.push({ p, fixed: fill, nl });
export const sky = (s, c) => R(s, rrect(-20, -20, 1040, 740, 0), c, 'sky');

export function flower(s, x, y, r, pc, cc = 'yellow', stem = true) {
  if (stem) D(s, path(`M ${x} ${y} q ${r * 0.3} ${r * 1.2} 0 ${r * 2.4}`), 5);
  R(s, petals(x, y, r), pc);
  R(s, circ(x, y, r * 0.34), cc);
}
export function sun(s, x, y, r) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const p = (rr, da) => [x + Math.cos(a + da) * rr, y + Math.sin(a + da) * rr];
    R(s, poly([p(r * 1.15, -0.2), p(r * 1.75, 0), p(r * 1.15, 0.2)]), 'orange');
  }
  R(s, circ(x, y, r), 'yellow');
}
export function rainbow(s, cx, cy, R1, w) {
  RAINBOW.forEach((c, i) => R(s, ring(cx, cy, R1 - i * w, R1 - (i + 1) * w), c));
}
export function sparkle(s, x, y, r) {
  D(s, line([[x - r, y], [x + r, y]]), 3);
  D(s, line([[x, y - r], [x, y + r]]), 3);
}
export function butterfly(s, x, y, k, c1, c2) {
  R(s, ell(x - 22 * k, y - 14 * k, 24 * k, 18 * k, -0.5), c1);
  R(s, ell(x + 22 * k, y - 14 * k, 24 * k, 18 * k, 0.5), c1);
  R(s, ell(x - 16 * k, y + 14 * k, 15 * k, 12 * k, 0.4), c2);
  R(s, ell(x + 16 * k, y + 14 * k, 15 * k, 12 * k, -0.4), c2);
  R(s, ell(x, y, 6 * k, 24 * k), 'purple');
  D(s, path(`M ${x - 3 * k} ${y - 22 * k} q -6 -14 -14 -16 M ${x + 3 * k} ${y - 22 * k} q 6 -14 14 -16`), 3);
}
export function balloon(s, x, y, c) {
  D(s, path(`M ${x} ${y + 52} q 14 40 -6 80 q -16 34 4 70`), 3);
  R(s, poly([[x - 8, y + 58], [x + 8, y + 58], [x, y + 46]]), c);
  R(s, ell(x, y, 40, 50), c);
  F(s, ell(x - 14, y - 20, 7, 12, 0.5), 'rgba(255,255,255,0.85)', true);
}
export function bubble(s, x, y, r) {
  R(s, circ(x, y, r), 'lightblue');
  F(s, ell(x - r * 0.35, y - r * 0.35, r * 0.22, r * 0.14, -0.7), '#ffffff', true);
}
export function fish(s, x, y, k, c, flip = false) {
  const m = new DOMMatrix().translate(x, y).scale(flip ? -k : k, k);
  R(s, xf(poly([[-38, 0], [-62, -22], [-58, 22]]), m), c);
  R(s, xf(ell(0, 0, 44, 28), m), c);
  R(s, xf(path('M -6 -26 Q 6 -44 20 -24 Z'), m), 'yellow');
  F(s, xf(circ(22, -6, 6), m), '#3b2650');
  F(s, xf(circ(24, -8, 2), m), '#ffffff', true);
}
export function seaweed(s, x, y, h, c) {
  const p = new Path2D();
  p.moveTo(x - 14, y);
  for (let i = 1; i <= 4; i++) p.quadraticCurveTo(x - 14 + (i % 2 ? 26 : -26), y - h * (i - 0.5) / 4, x - 14 + (i === 4 ? 10 : 0), y - h * i / 4);
  for (let i = 3; i >= 0; i--) p.quadraticCurveTo(x + 14 + (i % 2 ? -26 : 26) + 0, y - h * (i + 0.5) / 4, x + 14, y - h * i / 4);
  p.closePath();
  R(s, p, c);
}
export function shell(s, x, y, k, c) {
  const p = path(`M ${x} ${y} L ${x - 34 * k} ${y - 26 * k} Q ${x} ${y - 70 * k} ${x + 34 * k} ${y - 26 * k} Z`);
  R(s, p, c);
  for (const dx of [-16, 0, 16]) D(s, line([[x, y], [x + dx * k, y - 46 * k]]), 3);
}
export function lollipop(s, x, y, r, c) {
  R(s, rrect(x - 7, y, 14, 170, 7), 'white');
  R(s, circ(x, y, r), c);
  D(s, path(`M ${x} ${y} m -${r * 0.15} 0 a ${r * 0.2} ${r * 0.2} 0 1 1 ${r * 0.4} 0 a ${r * 0.4} ${r * 0.4} 0 1 1 -${r * 0.8} 0 a ${r * 0.62} ${r * 0.62} 0 1 1 ${r * 1.24} 0`), 4);
}
export function cupcake(s, x, y, k, fc, wc) {
  R(s, poly([[x - 42 * k, y - 40 * k], [x + 42 * k, y - 40 * k], [x + 30 * k, y + 20 * k], [x - 30 * k, y + 20 * k]]), wc);
  R(s, cloud(x, y - 60 * k, 0.55 * k), fc);
  R(s, circ(x + 4 * k, y - 98 * k, 11 * k), 'red');
}
export function castle(s) {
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
