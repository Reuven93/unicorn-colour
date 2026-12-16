// The 3D play world: her coloured unicorn gallops, jumps and flies.
import * as THREE from './vendor/three.module.min.js';
import * as sfx from './audio.js';

const RAINBOW = [0xff5470, 0xff9a3c, 0xffe14d, 0x5fd068, 0x4aa3ff, 0xa463ff];
const OUTLINE = 0x5b3d7c;

export const WORLDS = [
  { id: 'meadow', name: 'Rainbow Meadow', icon: '🌈', sky: ['#7cc8ff', '#fff0fa'], ground: 0x9be38a, fog: 0xe9f6ff },
  { id: 'castle', name: 'Princess Castle', icon: '🏰', sky: ['#ff9fd0', '#fff1f8'], ground: 0xa9ec98, fog: 0xffe6f4 },
  { id: 'clouds', name: 'Cloud Land', icon: '☁️', sky: ['#8fd0ff', '#ffffff'], ground: 0xf4f7ff, fog: 0xeaf6ff },
  { id: 'sea', name: 'Under the Sea', icon: '🐠', sky: ['#0d6ea8', '#56dccb'], ground: 0xffe2ae, fog: 0x3fb7c9 },
  { id: 'night', name: 'Starry Night', icon: '🌙', sky: ['#14124a', '#6b4ca3'], ground: 0x3c6f63, fog: 0x2f2870 },
  { id: 'garden', name: 'Flower Garden', icon: '🌸', sky: ['#9ad9ff', '#fffbe6'], ground: 0x8bdb74, fog: 0xf4fbe9 },
  { id: 'candy', name: 'Candy Land', icon: '🍭', sky: ['#c8a6ff', '#ffe3f3'], ground: 0xffc6e3, fog: 0xffe3f3 },
];

// ---------- shared helpers ----------
let GRAD = null;
function gradMap() {
  if (!GRAD) {
    GRAD = new THREE.DataTexture(new Uint8Array([110, 180, 255]), 3, 1, THREE.RedFormat);
    GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  }
  return GRAD;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradMap(), ...extra });
const outlineMat = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide });

function glitterTex(hex) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = hex; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      x.fillStyle = ['#ffffff', '#fff6a8', '#ffd6f2', '#d4f5ff'][i % 4];
      x.globalAlpha = 0.5 + Math.random() * 0.5;
      x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 0.8 + Math.random() * 2.4, 0, 7); x.fill();
    }
  });
}
function rainbowTex() {
  return canvasTex(64, 256, (x, w, h) => {
    const cols = ['#ff5470', '#ff9a3c', '#ffe14d', '#5fd068', '#4aa3ff', '#a463ff'];
    cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, (i * h) / 6, w, h / 6 + 1); });
  });
}
const twinklers = [];
function partMat(p) {
  const c = p && p.c ? p.c : '#ffffff';
  if (p && p.fx === 'glitter') {
    const m = toon(0xffffff, { map: glitterTex(c), emissive: new THREE.Color(c), emissiveIntensity: 0.15 });
    twinklers.push(m); return m;
  }
  if (p && p.fx === 'rainbow') return toon(0xffffff, { map: rainbowTex() });
  return toon(new THREE.Color(c));
}
function withOutline(mesh, k = 1.06) {
  const o = new THREE.Mesh(mesh.geometry, outlineMat);
  o.scale.setScalar(k);
  mesh.add(o);
  return mesh;
}
function mk(parent, geo, mat, pos, scale, rot, outline = true) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (scale) m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  if (outline) withOutline(m);
  parent.add(m);
  return m;
}
const SPH = new THREE.SphereGeometry(1, 28, 20);
const SPH_LO = new THREE.SphereGeometry(1, 14, 10);

// ---------- the unicorn ----------
export function buildUnicorn(col) {
  const P = (k, fb) => col[k] || col[fb] || { c: '#ffffff' };
  const M = {};
  const mat = (k, fb) => (M[k] ||= partMat(P(k, fb)));
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const U = { root, body, legs: [], wings: [] };

  mk(body, SPH, mat('body0'), [0, 1.58, 0], [0.8, 0.68, 1.12]);
  mk(body, new THREE.CylinderGeometry(0.3, 0.44, 1.05, 20), mat('neck0', 'body0'), [0, 2.2, 0.74], null, [0.55, 0, 0]);
  // star marks on both hips
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 0.08 : 0.19;
    i ? starShape.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, -Math.sin(a) * r);
  }
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.ShapeGeometry(starShape), toon(new THREE.Color(P('mark0').c), { side: THREE.DoubleSide }));
    st.position.set(s * 0.72, 1.74, -0.5); st.rotation.y = s * Math.PI / 2; body.add(st);
  }

  // head
  const head = new THREE.Group(); head.position.set(0, 2.78, 1.12); body.add(head); U.head = head;
  mk(head, SPH, mat('head0', 'body0'), [0, 0, 0], [0.54, 0.52, 0.64]);
  mk(head, SPH, mat('snout0'), [0, -0.17, 0.5], [0.42, 0.33, 0.38]);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x3b2650 }), whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) {
    const eye = mk(head, SPH, eyeM, [s * 0.4, 0.07, 0.25], [0.07, 0.15, 0.12], [0, s * 0.35, 0], false);
    eye.renderOrder = 2;
    mk(head, SPH_LO, whiteM, [s * 0.455, 0.13, 0.3], [0.03, 0.045, 0.045], null, false);
    mk(head, SPH_LO, whiteM, [s * 0.46, 0.02, 0.25], [0.015, 0.022, 0.022], null, false);
    // lashes
    for (let k = 0; k < 3; k++) mk(head, new THREE.CylinderGeometry(0.012, 0.012, 0.09, 5), eyeM,
      [s * 0.44, 0.22 + k * 0.005, 0.2 + k * 0.05], null, [0.4 - k * 0.3, 0, s * -0.6], false);
    mk(head, SPH_LO, toon(new THREE.Color(P('cheek0').c)), [s * 0.43, -0.13, 0.36], [0.05, 0.07, 0.09], null, false);
    mk(head, SPH_LO, eyeM, [s * 0.13, -0.12, 0.86], [0.035, 0.045, 0.02], null, false);
    // ears
    const ear = mk(head, new THREE.ConeGeometry(0.13, 0.38, 14), mat('ear0', 'body0'), [s * 0.25, 0.52, -0.12], null, [-0.15, 0, -s * 0.28]);
    mk(ear, new THREE.ConeGeometry(0.075, 0.26, 12), toon(new THREE.Color(P('earin0').c)), [0, -0.02, 0.06], null, null, false);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16, Math.PI), eyeM);
  smile.position.set(0, -0.32, 0.8); smile.rotation.set(-0.3, 0, Math.PI); head.add(smile);
  // horn with swirl rings
  const horn = mk(head, new THREE.ConeGeometry(0.12, 0.85, 20), mat('horn0'), [0, 0.8, 0.2], null, [0.38, 0, 0]);
  const ringM = toon(0xffffff, { transparent: true, opacity: 0.75 });
  for (const y of [-0.27, -0.08, 0.1]) {
    const r = 0.12 * (0.425 - y) / 0.85;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 6, 20), ringM);
    ring.position.y = y; ring.rotation.x = Math.PI / 2 + 0.25; horn.add(ring);
  }
  U.horn = horn;
  // crown
  if (col.crown0) {
    const cr = new THREE.Group(); cr.position.set(0, 0.5, -0.06); cr.rotation.x = -0.15; head.add(cr);
    const cm = mat('crown0');
    mk(cr, new THREE.CylinderGeometry(0.2, 0.22, 0.12, 20, 1, true), toon(new THREE.Color(P('crown0').c), { side: THREE.DoubleSide }), null, null, null, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mk(cr, new THREE.ConeGeometry(0.05, 0.16, 8), cm, [Math.sin(a) * 0.2, 0.13, Math.cos(a) * 0.2], null, null, false);
    }
    mk(cr, SPH_LO, toon(new THREE.Color(P('gem0').c), { emissive: new THREE.Color(P('gem0').c), emissiveIntensity: 0.3 }), [0, 0.02, 0.22], [0.055, 0.055, 0.04], null, false);
  }
  // mane (6 tufts from top of head down the neck) + forelock
  const mane = new THREE.Group(); body.add(mane); U.mane = mane;
  const MP = [[3.24, 0.88], [3.02, 0.6], [2.76, 0.38], [2.5, 0.18], [2.24, 0.0], [1.98, -0.14]];
  MP.forEach(([y, z], j) => {
    const m = mat('mane' + (5 - j), 'mane0');
    const t = new THREE.Group(); t.position.set(0, y, z - 0.12); mane.add(t);
    mk(t, SPH, m, [0.1, 0, 0], [0.2, 0.25, 0.24]);
    mk(t, SPH, m, [-0.1, 0, 0], [0.2, 0.25, 0.24]);
    mk(t, SPH, m, [0, 0.05, -0.12], [0.16, 0.22, 0.2]);
  });
  mk(head, SPH, mat('mane6', 'mane0'), [0, 0.44, 0.3], [0.17, 0.12, 0.16], [0.5, 0, 0]);
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 1.92, -1.05); body.add(tail); U.tail = tail;
  for (let s = 0; s < 3; s++) for (let k = 0; k < 3; k++) {
    const t = (s * 3 + k) / 8;
    mk(tail, SPH, mat('tail' + s, 'mane0'), [Math.sin(t * 5) * 0.07, -t * 1.25, -0.28 - Math.sin(t * 2.6) * 0.32], [0.23 - t * 0.07, 0.23 - t * 0.06, 0.23 - t * 0.07]);
  }
  // legs: far back, far front, near back, near front (near = left side = +x)
  const LEGS = [[-0.4, -0.62], [-0.4, 0.62], [0.4, -0.62], [0.4, 0.62]];
  LEGS.forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 1.32, z); body.add(g);
    mk(g, new THREE.CylinderGeometry(0.23, 0.19, 1.08, 16), mat('leg' + i, 'body0'), [0, -0.56, 0]);
    mk(g, new THREE.CylinderGeometry(0.21, 0.25, 0.26, 16), mat('hoof' + i, 'hoof0'), [0, -1.2, 0]);
    U.legs.push(g);
  });
  // wings
  const ws = new THREE.Shape();
  ws.moveTo(0, -0.1);
  ws.bezierCurveTo(0.5, -0.32, 1.3, -0.42, 1.78, -0.18);
  ws.quadraticCurveTo(1.82, 0.22, 1.48, 0.3);
  ws.quadraticCurveTo(1.45, 0.58, 1.1, 0.52);
  ws.quadraticCurveTo(1.02, 0.8, 0.72, 0.68);
  ws.quadraticCurveTo(0.56, 0.92, 0.32, 0.7);
  ws.quadraticCurveTo(0.1, 0.8, 0, 0.5);
  ws.lineTo(0, -0.1);
  const wGeo = new THREE.ShapeGeometry(ws, 16);
  const wc = new THREE.Color(P('wing0').c);
  const wMat = P('wing0').fx ? partMat(P('wing0')) : toon(wc);
  wMat.side = THREE.DoubleSide;
  const wLight = toon(wc.clone().lerp(new THREE.Color(0xffffff), 0.45), { side: THREE.DoubleSide });
  const wEdge = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 0.5, 2.08, 0.3); g.scale.x = s; body.add(g);
    const inner = new THREE.Group(); inner.rotation.x = -Math.PI / 2; g.add(inner);
    const edge = new THREE.Mesh(wGeo, wEdge); edge.scale.setScalar(1.04); edge.position.set(-0.02, -0.01, -0.006); inner.add(edge);
    inner.add(new THREE.Mesh(wGeo, wMat));
    const l2 = new THREE.Mesh(wGeo, wLight); l2.scale.setScalar(0.62); l2.position.set(0, 0.0, 0.01); inner.add(l2);
    U.wings.push({ g, s });
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return U;
}

// ---------- the world ----------
function skyTex(top, bottom) {
  return canvasTex(4, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
function spriteTex(kind) {
  return canvasTex(128, 128, (x, w, h) => {
    x.translate(w / 2, h / 2);
    if (kind === 'heart') {
      x.fillStyle = '#ffffff';
      x.beginPath(); x.moveTo(0, 40);
      x.bezierCurveTo(-70, 0, -40, -55, 0, -22); x.bezierCurveTo(40, -55, 70, 0, 0, 40); x.fill();
    } else if (kind === 'dot') {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(-64, -64, 128, 128);
    } else if (kind === 'shadow') {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, 'rgba(60,30,90,0.35)'); g.addColorStop(1, 'rgba(60,30,90,0)');
      x.fillStyle = g; x.fillRect(-64, -64, 128, 128);
    } else {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 22); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill();
      x.fillStyle = '#fff';
      x.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 9 : 60; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath(); x.fill();
    }
  });
}

function rand(a, b) { return a + Math.random() * (b - a); }
function ringPos(rMin, rMax) { const a = Math.random() * Math.PI * 2, r = rand(rMin, rMax); return [Math.cos(a) * r, Math.sin(a) * r]; }

function cloudMesh(scale = 1, color = 0xffffff) {
  const g = new THREE.Group(), m = toon(color);
  [[0, 0, 0, 1.4], [1.3, -0.2, 0.2, 1.0], [-1.3, -0.2, -0.1, 1.05], [0.5, 0.6, 0, 1.0], [-0.6, 0.5, 0.2, 0.9]]
    .forEach(([x, y, z, r]) => mk(g, SPH_LO, m, [x, y, z], [r, r * 0.85, r], null, false));
  g.scale.setScalar(scale);
  return g;
}
function tree(color = 0x6fd36a) {
  const g = new THREE.Group();
  mk(g, new THREE.CylinderGeometry(0.22, 0.3, 2, 10), toon(0xb57e55), [0, 1, 0]);
  mk(g, SPH, toon(color), [0, 2.8, 0], [1.4, 1.3, 1.4]);
  mk(g, SPH_LO, toon(0xff7fa0), [0.9, 3.2, 0.7], [0.18, 0.18, 0.18], null, false);
  mk(g, SPH_LO, toon(0xff7fa0), [-0.7, 2.4, 1.0], [0.18, 0.18, 0.18], null, false);
  return g;
}
function flower(petal, size = 1) {
  const g = new THREE.Group();
  mk(g, new THREE.CylinderGeometry(0.04, 0.05, 0.8, 6), toon(0x4caf50), [0, 0.4, 0], null, null, false);
  const pm = toon(petal);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mk(g, SPH_LO, pm, [Math.cos(a) * 0.2, 0.85, Math.sin(a) * 0.2], [0.17, 0.06, 0.17], null, false); }
  mk(g, SPH_LO, toon(0xffe14d), [0, 0.88, 0], [0.11, 0.08, 0.11], null, false);
  g.scale.setScalar(size);
  return g;
}
function rainbowArch(R = 22, w = 1.4) {
  const g = new THREE.Group();
  RAINBOW.forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(R - i * w, w * 0.5, 10, 64, Math.PI), toon(c));
    g.add(m);
  });
  return g;
}
function castleMesh() {
  const g = new THREE.Group(), wall = toon(0xe6d3ff), roof = toon(0xa463ff), roof2 = toon(0x4aa3ff), pink = toon(0xff9fd0);
  mk(g, new THREE.BoxGeometry(8, 5, 5), wall, [0, 2.5, 0]);
  mk(g, new THREE.CylinderGeometry(1.6, 1.6, 9, 20), wall, [0, 4.5, 0]);
  mk(g, new THREE.ConeGeometry(2.1, 4, 20), roof, [0, 11, 0]);
  for (const x of [-4.5, 4.5]) {
    mk(g, new THREE.CylinderGeometry(1.2, 1.2, 7, 20), wall, [x, 3.5, 1]);
    mk(g, new THREE.ConeGeometry(1.6, 3, 20), roof2, [x, 8.5, 1]);
    mk(g, SPH_LO, toon(0xffe14d), [x, 10.2, 1], [0.3, 0.3, 0.3], null, false);
  }
  mk(g, new THREE.BoxGeometry(2, 3, 0.3), toon(0xb57e55), [0, 1.5, 2.55]);
  mk(g, SPH_LO, pink, [0, 6, 1.62], [0.5, 0.5, 0.15], null, false);
  mk(g, SPH_LO, toon(0xffe14d), [0, 13.2, 0], [0.35, 0.35, 0.35], null, false);
  return g;
}
function lollipop(c) {
  const g = new THREE.Group();
  mk(g, new THREE.CylinderGeometry(0.12, 0.12, 4, 8), toon(0xffffff), [0, 2, 0]);
  const top = mk(g, new THREE.CylinderGeometry(1.3, 1.3, 0.4, 28), toon(0xffffff, { map: swirlTex(c) }), [0, 4.6, 0], null, [Math.PI / 2, 0, 0]);
  top.userData.spin = true;
  return g;
}
function swirlTex(c) {
  return canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    x.translate(w / 2, h / 2); x.strokeStyle = c; x.lineWidth = 12; x.beginPath();
    for (let a = 0; a < 18; a += 0.1) { const r = a * 3.4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.stroke();
  });
}
function cupcake() {
  const g = new THREE.Group();
  mk(g, new THREE.CylinderGeometry(1.1, 0.8, 1.2, 16), toon(0x4aa3ff), [0, 0.6, 0]);
  mk(g, SPH, toon(0xffb3d9), [0, 1.4, 0], [1.2, 0.8, 1.2]);
  mk(g, SPH, toon(0xffb3d9), [0, 2.0, 0], [0.8, 0.6, 0.8]);
  mk(g, SPH_LO, toon(0xff3355), [0, 2.65, 0], [0.3, 0.3, 0.3]);
  return g;
}
function seaweed(c) {
  const g = new THREE.Group(), m = toon(c);
  for (let i = 0; i < 7; i++) mk(g, SPH_LO, m, [Math.sin(i) * 0.25, 0.4 + i * 0.6, 0], [0.25, 0.4, 0.15], null, false);
  g.userData.sway = Math.random() * 6;
  return g;
}
function fishMesh(c) {
  const g = new THREE.Group(), m = toon(c);
  mk(g, SPH, m, [0, 0, 0], [0.3, 0.45, 0.7]);
  mk(g, new THREE.ConeGeometry(0.35, 0.5, 4), m, [0, 0, -0.8], null, [-Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) mk(g, SPH_LO, new THREE.MeshBasicMaterial({ color: 0x3b2650 }), [s * 0.25, 0.1, 0.4], [0.06, 0.08, 0.08], null, false);
  return g;
}
function bigFlower(c) {
  const g = new THREE.Group();
  mk(g, new THREE.CylinderGeometry(0.15, 0.2, 5, 8), toon(0x4caf50), [0, 2.5, 0]);
  const head = new THREE.Group(); head.position.y = 5.2; head.rotation.x = 0.4; g.add(head);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mk(head, SPH, toon(c), [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], [0.7, 0.2, 0.55], [0, -a, 0]); }
  mk(head, SPH, toon(0xffe14d), [0, 0.1, 0], [0.55, 0.3, 0.55]);
  return g;
}
function butterfly(c) {
  const g = new THREE.Group(), m = toon(c, { side: THREE.DoubleSide });
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); g.add(w);
    mk(w, SPH_LO, m, [s * 0.35, 0, 0.1], [0.35, 0.03, 0.3], null, false);
    mk(w, SPH_LO, m, [s * 0.25, 0, -0.25], [0.22, 0.03, 0.2], null, false);
    wings.push({ w, s });
  }
  mk(g, SPH_LO, toon(0x7a4bb0), [0, 0, 0], [0.06, 0.06, 0.3], null, false);
  g.userData.wings = wings;
  return g;
}

export class Play {
  constructor(container, cb = {}) {
    this.el = container; this.cb = cb;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.el.appendChild(this.renderer.domElement);
    this.renderer.domElement.className = 'play-canvas';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    this.clock = new THREE.Clock();
    this.tex = { star: spriteTex('star'), heart: spriteTex('heart'), dot: spriteTex('dot'), shadow: spriteTex('shadow') };
    this.particles = [];
    this.input = { jx: 0, jy: 0, target: null };
    this.running = false;
    this.loop = this.loop.bind(this);
    window.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(this.el);
    this.bindTouch();
  }

  // ---------- set up ----------
  setUnicorn(colours) {
    twinklers.length = 0;
    if (this.U) this.scene.remove(this.U.root);
    this.U = buildUnicorn(colours);
    this.scene.add(this.U.root);
    this.glitter = Object.values(colours).some((p) => p && p.fx === 'glitter');
  }
  setWorld(id) {
    const W = WORLDS.find((w) => w.id === id) || WORLDS[0];
    this.world = W;
    const s = this.scene;
    for (const o of [...s.children]) if (!this.U || o !== this.U.root) s.remove(o);
    this.particles = [];
    s.background = skyTex(W.sky[0], W.sky[1]);
    s.fog = new THREE.Fog(W.fog, W.id === 'sea' ? 18 : 40, W.id === 'sea' ? 90 : 150);
    s.add(new THREE.HemisphereLight(0xffffff, 0xffd6f0, W.id === 'night' ? 1.4 : 1.9));
    const sun = new THREE.DirectionalLight(0xffffff, W.id === 'night' ? 0.9 : 1.7); sun.position.set(8, 20, 10); s.add(sun);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), toon(W.ground));
    ground.rotation.x = -Math.PI / 2; s.add(ground); this.ground = ground;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: this.tex.shadow, transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.02; s.add(this.shadow);
    this.anim = [];
    this.props(W.id);
    this.spawnStars();
    if (this.U) s.add(this.U.root);
    this.reset();
  }
  props(id) {
    const s = this.scene, add = (o, x, z, y = 0, ry = Math.random() * 6) => { o.position.set(x, y, z); o.rotation.y = ry; s.add(o); return o; };
    const scatter = (n, rMin, rMax, fn) => { for (let i = 0; i < n; i++) { const [x, z] = ringPos(rMin, rMax); fn(x, z, i); } };
    const clouds = (n, y0, y1, col) => scatter(n, 20, 90, (x, z) => { const c = add(cloudMesh(rand(1.2, 2.4), col), x, z, rand(y0, y1)); this.anim.push({ o: c, drift: rand(0.2, 0.6) }); });
    const flowers = (n, cols) => scatter(n, 4, 60, (x, z, i) => add(flower(cols[i % cols.length], rand(0.8, 1.4)), x, z));
    if (id === 'meadow') {
      add(rainbowArch(26, 1.6), 0, -55, 0, 0);
      scatter(18, 14, 70, (x, z, i) => add(tree([0x6fd36a, 0x8be07a, 0xffa6d2][i % 3]), x, z));
      flowers(90, [0xff7fc0, 0xa463ff, 0xffffff, 0xff9a3c]);
      clouds(14, 14, 24);
    } else if (id === 'castle') {
      add(castleMesh(), 0, -32, 0, 0).scale.setScalar(1.6);
      scatter(14, 16, 70, (x, z) => add(tree(0xffa6d2), x, z));
      flowers(60, [0xff7fc0, 0xffe14d, 0xffffff]);
      clouds(10, 16, 26, 0xfff0f8);
      scatter(10, 6, 40, (x, z) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.heart, color: [0xff5f9e, 0xff9fd0, 0xc28bff][Math.floor(Math.random() * 3)] })); h.scale.setScalar(1.4); add(h, x, z, rand(3, 9)); this.anim.push({ o: h, bob: Math.random() * 6 }); });
    } else if (id === 'clouds') {
      scatter(40, 6, 90, (x, z) => add(cloudMesh(rand(0.8, 1.6), 0xffffff), x, z, rand(-0.6, 0.4)));
      add(rainbowArch(18, 1.3), 10, -40, 0, -0.4);
      add(rainbowArch(14, 1.0), -30, 10, 0, 1.2);
      clouds(16, 10, 30, 0xfdfdff);
    } else if (id === 'sea') {
      scatter(40, 5, 70, (x, z, i) => { const w = add(seaweed([0x3fbf6b, 0x77e2b0, 0x2fa38a][i % 3]), x, z); this.anim.push({ o: w, sway: w.userData.sway }); });
      scatter(16, 8, 60, (x, z, i) => add(new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.6, 1.4)), toon([0xff7fc0, 0xff9a3c, 0xa463ff][i % 3])), x, z, 0.3));
      for (let i = 0; i < 10; i++) {
        const f = fishMesh([0xff9a3c, 0xffe14d, 0xff7fc0, 0x4aa3ff][i % 4]); s.add(f);
        this.anim.push({ o: f, swim: { r: rand(8, 30), y: rand(1.5, 7), sp: rand(0.15, 0.4) * (i % 2 ? 1 : -1), a: Math.random() * 6 } });
      }
      this.bubbles = true;
    } else if (id === 'night') {
      const n = 600, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = rand(0.1, 1.4), r = 150; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      s.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff6c8, size: 1.4, fog: false })));
      const moon = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xfff2a8, fog: false })); moon.scale.setScalar(8); moon.position.set(-40, 60, -100); s.add(moon);
      scatter(14, 14, 70, (x, z) => add(tree(0x4c9a7a), x, z));
      flowers(40, [0xdcbcff, 0xaee0ff]);
      clouds(8, 18, 30, 0x8b7cc8);
      this.fireflies = true;
    } else if (id === 'garden') {
      scatter(16, 10, 50, (x, z, i) => add(bigFlower([0xff7fc0, 0xa463ff, 0xff9a3c, 0xff5470][i % 4]), x, z));
      flowers(140, [0xff7fc0, 0xa463ff, 0xffffff, 0xffe14d, 0xff5470]);
      for (let i = 0; i < 8; i++) { const b = butterfly([0xff7fc0, 0x4aa3ff, 0xffe14d, 0xa463ff][i % 4]); s.add(b); this.anim.push({ o: b, flutter: { r: rand(4, 20), y: rand(1.5, 5), sp: rand(0.2, 0.5), a: Math.random() * 6 } }); }
      clouds(10, 16, 26);
    } else if (id === 'candy') {
      scatter(16, 10, 60, (x, z, i) => add(lollipop(['#ff5470', '#a463ff', '#4aa3ff', '#5fd068'][i % 4]), x, z));
      scatter(12, 8, 60, (x, z) => add(cupcake(), x, z));
      scatter(40, 5, 60, (x, z, i) => add(new THREE.Mesh(SPH_LO, toon([0xff5470, 0xffe14d, 0x5fd068, 0x4aa3ff, 0xa463ff][i % 5])), x, z, 0.3).scale.set(0.5, 0.45, 0.5));
      clouds(12, 14, 26, 0xffe3f3);
    }
    if (id !== 'sea') this.bubbles = false;
    if (id !== 'night') this.fireflies = false;
  }
  spawnStars() {
    this.stars = [];
    const geo = new THREE.ExtrudeGeometry((() => {
      const sh = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.28 : 0.65; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      return sh;
    })(), { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
    geo.center();
    const m = toon(0xffd23f, { emissive: 0xffb300, emissiveIntensity: 0.35 });
    for (let i = 0; i < 12; i++) {
      const st = new THREE.Mesh(geo, m); withOutline(st, 1.08);
      const [x, z] = ringPos(6, 34);
      st.position.set(x, i % 3 === 2 ? rand(5, 8) : 1.4, z);
      st.userData.base = st.position.y;
      this.scene.add(st); this.stars.push(st);
    }
    this.cb.onStars && this.cb.onStars(this.got || 0, this.stars.length);
  }
  reset() {
    this.p = { x: 0, z: 0, y: 0, vy: 0, yaw: Math.PI, speed: 0, fly: false, phase: 0, spin: 0, flyH: 4 };
    this.camYaw = Math.PI * 0.35; this.camDrag = 2.5;
    this.got = 0;
    this.cb.onStars && this.cb.onStars(0, this.stars.length);
    this.camera.position.set(0, 4, -8);
  }

  start() { if (!this.running) { this.running = true; this.resize(); this.clock.getDelta(); requestAnimationFrame(this.loop); } }
  stop() { this.running = false; }
  resize() {
    const r = this.el.getBoundingClientRect(); if (!r.width) return;
    this.renderer.setSize(r.width, r.height, false);
    this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.camera.aspect = r.width / r.height;
    this.camera.fov = r.width / r.height < 1 ? 70 : 55;
    this.camera.updateProjectionMatrix();
  }

  // ---------- actions ----------
  jump() {
    const p = this.p;
    if (p.fly) { p.flyH = Math.min(12, p.flyH + 2.5); sfx.whoosh(); this.sparkles(6); return; }
    if (p.y < 0.05) { p.vy = 9; sfx.boing(); this.sparkles(8); }
  }
  toggleFly() {
    const p = this.p; p.fly = !p.fly;
    if (p.fly) { p.flyH = 4; sfx.whoosh(); sfx.chime(); } else { sfx.chime(); }
    return p.fly;
  }
  trick() {
    if (this.p.spin > 0) return;
    this.p.spin = 1; sfx.neigh();
    for (let i = 0; i < 12; i++) this.emit('heart', [0xff5f9e, 0xff9fd0, 0xc28bff, 0xff5470][i % 4], 1.6, 1.0, 2.2);
  }

  // ---------- touch: drag to turn the camera, tap the ground to go there ----------
  bindTouch() {
    const cv = this.renderer.domElement;
    let start = null;
    cv.addEventListener('pointerdown', (e) => { sfx.unlock(); start = { x: e.clientX, y: e.clientY, t: performance.now(), last: e.clientX, id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.last; start.last = e.clientX;
      if (Math.abs(e.clientX - start.x) > 10) { this.camYaw -= dx * 0.008; this.camDrag = 1.5; }
    });
    cv.addEventListener('pointerup', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved < 12 && performance.now() - start.t < 400) this.tapGround(e.clientX, e.clientY);
      start = null;
    });
  }
  tapGround(cx, cy) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.camera);
    const hit = rc.intersectObject(this.ground)[0];
    if (hit) {
      this.input.target = hit.point.clone();
      this.emit('star', 0xffffff, 1.2, 0.6, 0.8, hit.point.clone().setY(0.4));
      sfx.sparkle();
    }
  }

  // ---------- particles ----------
  emit(kind, color, size, life, speed, at) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex[kind], color, transparent: true, depthWrite: false }));
    const p = this.p, base = at || new THREE.Vector3(p.x, p.y + 2.2, p.z);
    m.position.copy(base).add(new THREE.Vector3(rand(-0.6, 0.6), rand(-0.4, 0.6), rand(-0.6, 0.6)));
    m.scale.setScalar(size);
    this.scene.add(m);
    const a = Math.random() * Math.PI * 2;
    this.particles.push({ m, life, max: life, v: new THREE.Vector3(Math.cos(a) * speed * 0.5, speed * rand(0.5, 1.2), Math.sin(a) * speed * 0.5), size });
    if (this.particles.length > 220) { const o = this.particles.shift(); this.scene.remove(o.m); o.m.material.dispose(); }
  }
  sparkles(n, at) { for (let i = 0; i < n; i++) this.emit('star', [0xffffff, 0xfff3a0, 0xffc8ee, 0xc8f2ff][i % 4], rand(0.4, 0.9), rand(0.5, 1), rand(1, 3), at); }

  // ---------- frame ----------
  loop() {
    if (!this.running) return;
    const dt = Math.min(0.05, this.clock.getDelta()), t = this.clock.elapsedTime;
    this.update(dt, t);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.loop);
  }

  update(dt, t) {
    const p = this.p, U = this.U, inp = this.input;
    // desired move from the joystick (camera-relative) or from a tap target
    let mx = 0, mz = 0, mag = 0;
    const jl = Math.hypot(inp.jx, inp.jy);
    if (jl > 0.15) {
      inp.target = null;
      const f = -inp.jy, r = inp.jx, c = this.camYaw;
      mx = Math.sin(c) * f - Math.cos(c) * r; mz = Math.cos(c) * f + Math.sin(c) * r;
      mag = Math.min(1, jl);
    } else if (inp.target) {
      const dx = inp.target.x - p.x, dz = inp.target.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.6) inp.target = null; else { mx = dx; mz = dz; mag = Math.min(1, d / 2.5); }
    }
    const maxSp = p.fly ? 11 : 8.5;
    const want = mag * maxSp;
    p.speed += (want - p.speed) * Math.min(1, dt * 4);
    if (mag > 0) {
      const ty = Math.atan2(mx, mz);
      let d = ty - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * Math.min(1, dt * 7);
    }
    p.x += Math.sin(p.yaw) * p.speed * dt; p.z += Math.cos(p.yaw) * p.speed * dt;
    const R = Math.hypot(p.x, p.z); if (R > 60) { p.x *= 60 / R; p.z *= 60 / R; }
    // up / down
    if (p.fly) {
      const target = p.flyH + Math.sin(t * 2) * 0.3;
      p.y += (target - p.y) * Math.min(1, dt * 2.5); p.vy = 0;
    } else {
      p.vy -= 22 * dt; p.y += p.vy * dt;
      if (p.y <= 0) { if (p.vy < -6) { this.sparkles(5, new THREE.Vector3(p.x, 0.3, p.z)); } p.y = 0; p.vy = 0; }
    }
    // body animation
    const moving = p.speed / 8.5;
    p.phase += dt * (4 + p.speed * 1.3);
    U.root.position.set(p.x, p.y, p.z);
    if (p.spin > 0) { p.spin = Math.max(0, p.spin - dt * 1.2); }
    U.root.rotation.y = p.yaw + (1 - p.spin) * Math.PI * 2 * (p.spin > 0 ? 1 : 0);
    const onGround = !p.fly && p.y < 0.05;
    const legOff = [0, 0.35, Math.PI, Math.PI + 0.35];
    U.legs.forEach((g, i) => {
      let a;
      if (p.fly || p.y > 0.2) a = i % 2 ? -0.9 : 0.75;            // tucked
      else a = Math.sin(p.phase + legOff[i]) * 0.75 * Math.min(1, moving * 1.4);
      g.rotation.x += (a - g.rotation.x) * Math.min(1, dt * 14);
    });
    U.body.position.y = onGround ? Math.abs(Math.sin(p.phase)) * 0.18 * Math.min(1, moving * 1.5) + Math.sin(t * 2) * 0.02 : 0;
    U.body.rotation.x = onGround ? Math.sin(p.phase * 2) * 0.04 * moving : (p.fly ? -0.12 * Math.min(1, moving + 0.3) : -0.15);
    U.head.rotation.x = Math.sin(p.phase * 2) * 0.08 * moving + Math.sin(t * 1.3) * 0.04;
    U.tail.rotation.y = Math.sin(t * 3 + p.phase) * 0.35; U.tail.rotation.x = -0.25 * moving;
    U.mane.rotation.x = -0.05 * moving;
    const flap = p.fly ? Math.sin(t * 9) * 0.6 + 0.25 : (p.y > 0.05 ? Math.sin(t * 14) * 0.4 + 0.3 : 0.55 + Math.sin(t * 1.5) * 0.05);
    for (const w of U.wings) w.g.rotation.z = w.s * flap;
    U.horn.material.emissive && (U.horn.material.emissiveIntensity = 0.2 + 0.15 * Math.sin(t * 3));
    for (const m of twinklers) m.emissiveIntensity = 0.12 + 0.12 * Math.sin(t * 6);
    // shadow
    this.shadow.position.set(p.x, 0.03, p.z);
    const sh = Math.max(0.35, 1 - p.y / 12); this.shadow.scale.setScalar(sh * 1.1);
    this.shadow.material.opacity = sh;
    // trails
    this.trailT = (this.trailT || 0) + dt;
    if (this.trailT > 0.05) {
      this.trailT = 0;
      const back = new THREE.Vector3(p.x - Math.sin(p.yaw) * 1.3, p.y + 1.7, p.z - Math.cos(p.yaw) * 1.3);
      if (p.fly && p.speed > 1) { this.hue = ((this.hue || 0) + 1) % 6; this.emit('dot', RAINBOW[this.hue], 1.1, 1.0, 0.2, back); }
      else if (p.speed > 2 && onGround) this.emit('star', 0xffffff, 0.35, 0.5, 0.8, new THREE.Vector3(p.x, 0.3, p.z));
      if (this.glitter && Math.random() < 0.5) this.emit('star', [0xffffff, 0xfff3a0, 0xffc8ee][Math.floor(Math.random() * 3)], 0.4, 0.8, 0.6);
      if (this.bubbles && Math.random() < 0.6) { const [bx, bz] = ringPos(2, 25); this.emit('dot', 0xd8f6ff, 0.5, 4, 1.2, new THREE.Vector3(p.x + bx, 0.2, p.z + bz)); }
      if (this.fireflies && Math.random() < 0.4) { const [bx, bz] = ringPos(3, 25); this.emit('dot', 0xfff27a, 0.5, 3, 0.3, new THREE.Vector3(p.x + bx, rand(0.5, 3), p.z + bz)); }
    }
    for (const q of this.particles) {
      q.life -= dt; q.m.position.addScaledVector(q.v, dt); q.v.multiplyScalar(0.98);
      q.m.material.opacity = Math.max(0, q.life / q.max);
    }
    this.particles = this.particles.filter((q) => { if (q.life > 0) return true; this.scene.remove(q.m); q.m.material.dispose(); return false; });
    // stars
    for (const st of this.stars) {
      if (!st.visible) continue;
      st.rotation.y += dt * 2.2;
      st.position.y = st.userData.base + Math.sin(t * 2 + st.id) * 0.25;
      const d = Math.hypot(st.position.x - p.x, st.position.z - p.z), dy = Math.abs(st.position.y - (p.y + 1.6));
      if (d < 1.7 && dy < 2.2) {
        st.visible = false; this.got++;
        sfx.bloop(this.got); this.sparkles(16, st.position.clone());
        this.cb.onStars && this.cb.onStars(this.got, this.stars.length);
        if (this.got === this.stars.length) {
          sfx.fanfare();
          for (let i = 0; i < 30; i++) this.emit('heart', RAINBOW[i % 6], 1.4, 1.6, 3);
          this.cb.onAllStars && this.cb.onAllStars();
          setTimeout(() => { for (const s of this.stars) this.scene.remove(s); this.got = 0; this.spawnStars(); }, 2500);
        }
      }
    }
    // scenery animation
    for (const a of this.anim) {
      if (a.drift) a.o.position.x += Math.sin(t * 0.1 + a.drift * 10) * a.drift * dt;
      if (a.bob !== undefined) a.o.position.y += Math.sin(t * 1.5 + a.bob) * dt * 0.5;
      if (a.sway !== undefined) a.o.rotation.z = Math.sin(t * 1.2 + a.sway) * 0.12;
      if (a.swim) { const s = a.swim; s.a += s.sp * dt; a.o.position.set(Math.cos(s.a) * s.r, s.y + Math.sin(t + s.r) * 0.4, Math.sin(s.a) * s.r); a.o.rotation.y = -s.a + (s.sp > 0 ? Math.PI : 0); }
      if (a.flutter) {
        const s = a.flutter; s.a += s.sp * dt;
        a.o.position.set(Math.cos(s.a) * s.r, s.y + Math.sin(t * 3 + s.r) * 0.5, Math.sin(s.a * 1.3) * s.r);
        a.o.rotation.y = -s.a;
        for (const w of a.o.userData.wings) w.w.rotation.z = w.s * Math.sin(t * 16) * 0.8;
      }
    }
    this.scene.traverse((o) => { if (o.userData.spin) o.rotation.y += dt * 0.6; });
    // camera follows from behind
    if (this.camDrag > 0) this.camDrag -= dt;
    else if (p.speed > 1) { let d = p.yaw - this.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.camYaw += d * Math.min(1, dt * 1.2); }
    const dist = p.fly ? 13 : 11.5, hgt = p.fly ? 3.6 : 3;
    const cp = new THREE.Vector3(p.x - Math.sin(this.camYaw) * dist, Math.max(1.5, p.y + hgt), p.z - Math.cos(this.camYaw) * dist);
    this.camera.position.lerp(cp, Math.min(1, dt * 4));
    this.camera.lookAt(p.x, p.y + 2.3, p.z);
  }
}
