// Small helpers that build Path2D shapes in picture units (1000 x 700).
const TAU = Math.PI * 2;

export const path = (d) => new Path2D(d);

export function ell(cx, cy, rx, ry, rot = 0) {
  const p = new Path2D();
  p.ellipse(cx, cy, rx, ry, rot, 0, TAU);
  p.closePath();
  return p;
}
export const circ = (cx, cy, r) => ell(cx, cy, r, r);

export function rrect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  const p = new Path2D();
  p.moveTo(x + r, y);
  p.arcTo(x + w, y, x + w, y + h, r);
  p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r);
  p.arcTo(x, y, x + w, y, r);
  p.closePath();
  return p;
}

export function poly(pts) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

// polygon with rounded corners
export function roundPoly(pts, rad) {
  const p = new Path2D();
  const n = pts.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = mid(pts[n - 1], pts[0]);
  p.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    p.arcTo(a[0], a[1], b[0], b[1], rad);
  }
  p.closePath();
  return p;
}

export function star(cx, cy, R, r = R * 0.5, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rr = i % 2 ? r : R;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return roundPoly(pts, R * 0.12);
}

export function heart(cx, cy, s) {
  const p = new Path2D();
  p.moveTo(cx, cy + s * 0.95);
  p.bezierCurveTo(cx - s * 1.35, cy + s * 0.05, cx - s * 0.95, cy - s * 1.05, cx, cy - s * 0.42);
  p.bezierCurveTo(cx + s * 0.95, cy - s * 1.05, cx + s * 1.35, cy + s * 0.05, cx, cy + s * 0.95);
  p.closePath();
  return p;
}

export function union(...ps) {
  const p = new Path2D();
  for (const q of ps) p.addPath(q);
  return p;
}

export function xf(p, m) {
  const q = new Path2D();
  q.addPath(p, m);
  return q;
}

// a band of a ring (rainbow stripe)
export function ring(cx, cy, R1, R2, a0 = Math.PI, a1 = TAU) {
  const p = new Path2D();
  p.arc(cx, cy, R1, a0, a1, false);
  p.arc(cx, cy, R2, a1, a0, true);
  p.closePath();
  return p;
}

// teardrop curl (mane / tail / flame); angDeg = direction of the tip
export function tuft(cx, cy, r, angDeg) {
  const a = (angDeg * Math.PI) / 180;
  const th = 0.95;
  const tip = [cx + Math.cos(a) * r * 1.75, cy + Math.sin(a) * r * 1.75];
  const p = new Path2D();
  p.moveTo(tip[0], tip[1]);
  p.quadraticCurveTo(cx + Math.cos(a + 0.55) * r * 1.15, cy + Math.sin(a + 0.55) * r * 1.15,
    cx + Math.cos(a + th) * r, cy + Math.sin(a + th) * r);
  p.arc(cx, cy, r, a + th, a - th + TAU, false);
  p.quadraticCurveTo(cx + Math.cos(a - 0.55) * r * 1.15, cy + Math.sin(a - 0.55) * r * 1.15, tip[0], tip[1]);
  p.closePath();
  return p;
}

export function cloud(cx, cy, s = 1) {
  return union(
    ell(cx, cy + 12 * s, 92 * s, 30 * s),
    circ(cx - 52 * s, cy + 2 * s, 34 * s),
    circ(cx - 12 * s, cy - 22 * s, 44 * s),
    circ(cx + 36 * s, cy - 10 * s, 38 * s),
    circ(cx + 70 * s, cy + 8 * s, 26 * s),
  );
}

export function petals(cx, cy, r, n = 5, rot = 0) {
  const ps = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n - Math.PI / 2;
    ps.push(ell(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.5, r * 0.4, a));
  }
  return union(...ps);
}

export function line(pts) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  return p;
}

// ---------- smooth hand-drawn shapes (Catmull-Rom splines through points) ----------
function crSeg(p0, p1, p2, p3, k) {
  return [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
}
// closed smooth shape through the points
export function blob(pts, tension = 1) {
  const p = new Path2D(), n = pts.length, k = tension / 6;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = crSeg(pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], k);
    p.bezierCurveTo(a, b, c, d, pts[(i + 1) % n][0], pts[(i + 1) % n][1]);
  }
  p.closePath();
  return p;
}
// open smooth line through the points (for deco lines)
export function curve(pts, tension = 1) {
  const p = new Path2D(), n = pts.length, k = tension / 6;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = crSeg(pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n - 1, i + 2)], k);
    p.bezierCurveTo(a, b, c, d, pts[i + 1][0], pts[i + 1][1]);
  }
  return p;
}
// points along the smooth open curve
function sample(pts, per = 14) {
  const out = [], n = pts.length, k = 1 / 6;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const [ax, ay, bx, by] = crSeg(p0, p1, p2, p3, k);
    for (let j = 0; j < per; j++) {
      const t = j / per, u = 1 - t;
      out.push([u * u * u * p1[0] + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * p2[0],
        u * u * u * p1[1] + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * p2[1]]);
    }
  }
  out.push(pts[n - 1]);
  return out;
}
// a band along a smooth centre line; w = width per point (array) or [start, end]; 0 = pointed tip
export function ribbon(pts, w, cap = true) {
  const s = sample(pts);
  const ws = Array.isArray(w) && w.length === pts.length ? w : [Array.isArray(w) ? w[0] : w, Array.isArray(w) ? w[1] : w];
  const L = [0];
  for (let i = 1; i < s.length; i++) L.push(L[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  const tot = L[L.length - 1] || 1;
  const width = (i) => {
    const t = (L[i] / tot) * (ws.length - 1), a = Math.min(ws.length - 2, Math.floor(t)), f = t - a;
    return (ws[a] * (1 - f) + ws[a + 1] * f) / 2;
  };
  const left = [], right = [];
  for (let i = 0; i < s.length; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const h = width(i);
    left.push([s[i][0] + nx * h, s[i][1] + ny * h]); right.push([s[i][0] - nx * h, s[i][1] - ny * h]);
  }
  const p = new Path2D();
  left.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  const he = width(s.length - 1), hs = width(0);
  if (cap && he > 1) { const e = s[s.length - 1], r = right[right.length - 1], lft = left[left.length - 1];
    p.arc(e[0], e[1], he, Math.atan2(lft[1] - e[1], lft[0] - e[0]), Math.atan2(r[1] - e[1], r[0] - e[0]), true); }
  for (let i = right.length - 1; i >= 0; i--) p.lineTo(right[i][0], right[i][1]);
  if (cap && hs > 1) { const e = s[0], r = right[0], lft = left[0];
    p.arc(e[0], e[1], hs, Math.atan2(r[1] - e[1], r[0] - e[0]), Math.atan2(lft[1] - e[1], lft[0] - e[0]), true); }
  p.closePath();
  return p;
}
// one-piece puffy cloud (scalloped outline, no inner lines); flatter bumps underneath
export function puff(cx, cy, w, h, n = 8, bump = 0.32) {
  const p = new Path2D(), rx = w / 2, ry = h / 2;
  const at = (a, k = 1) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  const a0 = Math.PI * 0.5;
  p.moveTo(...at(a0));
  for (let i = 0; i < n; i++) {
    const a = a0 + ((i + 0.5) / n) * TAU, b = a0 + ((i + 1) / n) * TAU;
    const under = Math.sin(a) > 0.35;
    p.quadraticCurveTo(...at(a, 1 + (under ? bump * 0.25 : bump) * 1.25), ...at(b));
  }
  p.closePath();
  return p;
}
// a spiral line (curl inside a mane lock or a shell)
export function spiral(cx, cy, r, turns = 1.4, rot = 0, dir = 1) {
  const p = new Path2D(), n = Math.round(turns * 40);
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = rot + dir * t * turns * TAU, rr = r * (1 - t * 0.85);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    i ? p.lineTo(x, y) : p.moveTo(x, y);
  }
  return p;
}
