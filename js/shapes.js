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
