// The colouring screen engine: finger painting that stays inside the lines,
// magic fill, glitter and rainbow crayons, stickers, numbers, pinch zoom, undo.
import { COLOURS } from './pictures.js';
import * as sfx from './audio.js';

const PW = 1000, PH = 700;   // picture units
const K = 2;                 // paint pixels per unit
const LR = 4;                // low-res units per pixel (for analysis)
const LINE = '#5b3d7c';

export class Colouring {
  constructor(canvas, cb = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.cb = cb;
    this.tool = 'fill'; this.colour = '#ff7fc0'; this.size = 1;
    this.sticker = '🦄'; this.stickerBig = false;
    this.view = { s: 1, x: 0, y: 0 };
    this.pointers = new Map();
    this.fx = []; this.undo = [];
    this.lineCv = document.createElement('canvas');
    this.paint = document.createElement('canvas'); this.paint.width = PW * K; this.paint.height = PH * K;
    this.pctx = this.paint.getContext('2d');
    this.tmp = document.createElement('canvas'); this.tctx = this.tmp.getContext('2d');
    this.bindEvents();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.loop = this.loop.bind(this); this.running = false;
  }

  // ---------- picture setup ----------
  load(pic, saved) {
    this.pic = pic;
    this.shapes = pic.shapes;
    this.regions = [];
    const partCount = {};
    this.shapes.forEach((sh, i) => {
      if (sh.c) {
        const key = sh.part ? `${sh.uid || 0}:${sh.part}` : null;
        let pi = 0;
        if (key) { pi = partCount[key] || 0; partCount[key] = pi + 1; }
        this.regions.push({ i, sh, target: COLOURS[sh.c] || sh.c, part: sh.part, uid: sh.uid || 0, pi, counts: {}, cover: 0, fx: null });
      }
    });
    this.regionOf = new Map(this.regions.map((r) => [r.i, r]));
    this.analyse();
    this.pctx.clearRect(0, 0, this.paint.width, this.paint.height);
    this.stickers = [];
    this.undo = [];
    if (saved) this.restore(saved);
    else this.prefillTiny();
    this.linesDirty = true;
    this.dirty = true;
    this.resetView();
    this.start();
  }

  // low-res raster per region: visible area, bounding box, best spot for the number
  analyse() {
    const w = PW / LR, h = PH / LR;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    const blockers = this.shapes.map((s, i) => ({ s, i })).filter((o) => !o.s.deco && !o.s.shade);
    const palette = [];
    for (const r of this.regions) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
      x.setTransform(1 / LR, 0, 0, 1 / LR, 0, 0);
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000';
      x.fill(r.sh.p, r.sh.rule || 'nonzero');
      x.globalCompositeOperation = 'destination-out';
      for (const b of blockers) if (b.i > r.i) x.fill(b.s.p, b.s.rule || 'nonzero');
      const d = x.getImageData(0, 0, w, h).data;
      const grid = new Float32Array(w * h);
      let area = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        if (d[(yy * w + xx) * 4 + 3] > 127) {
          grid[yy * w + xx] = 1e9; area++;
          if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
        }
      }
      r.area = area * LR * LR;
      if (!area) { r.hidden = true; continue; }
      r.bbox = [Math.max(0, x0 * LR - 8), Math.max(0, y0 * LR - 8), Math.min(PW, (x1 + 1) * LR + 8), Math.min(PH, (y1 + 1) * LR + 8)];
      // chamfer distance transform
      const at = (xx, yy) => (xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : grid[yy * w + xx]);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        const k = yy * w + xx; if (!grid[k]) continue;
        grid[k] = Math.min(grid[k], at(xx - 1, yy) + 1, at(xx, yy - 1) + 1, at(xx - 1, yy - 1) + 1.41, at(xx + 1, yy - 1) + 1.41);
      }
      for (let yy = h - 1; yy >= 0; yy--) for (let xx = w - 1; xx >= 0; xx--) {
        const k = yy * w + xx; if (!grid[k]) continue;
        grid[k] = Math.min(grid[k], at(xx + 1, yy) + 1, at(xx, yy + 1) + 1, at(xx + 1, yy + 1) + 1.41, at(xx - 1, yy + 1) + 1.41);
      }
      let best = -1, bx = 0, by = 0;
      for (let k = 0; k < w * h; k++) if (grid[k] > best) { best = grid[k]; bx = k % w; by = (k / w) | 0; }
      r.label = { x: (bx + 0.5) * LR, y: (by + 0.5) * LR, r: best * LR };
      if (!palette.includes(r.target)) palette.push(r.target);
    }
    // numbers: one per colour used in this picture, in a stable order
    const order = Object.values(COLOURS);
    palette.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    this.palette = palette;
    for (const r of this.regions) r.num = palette.indexOf(r.target) + 1;
  }

  // a canvas (paint resolution, bbox sized) holding exactly the visible part of region r
  maskFor(r) {
    if (r._mask) return r._mask;
    const [bx0, by0, bx1, by1] = r.bbox;
    const c = document.createElement('canvas');
    c.width = Math.ceil((bx1 - bx0) * K); c.height = Math.ceil((by1 - by0) * K);
    const x = c.getContext('2d');
    x.setTransform(K, 0, 0, K, -bx0 * K, -by0 * K);
    x.fillStyle = '#000'; x.fill(r.sh.p, r.sh.rule || 'nonzero');
    x.globalCompositeOperation = 'destination-out';
    this.shapes.forEach((s, i) => { if (i > r.i && !s.deco && !s.shade) x.fill(s.p, s.rule || 'nonzero'); });
    r._mask = c;
    return c;
  }

  // ---------- view ----------
  resize() {
    const rect = this.cv.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr; this.cw = rect.width; this.ch = rect.height;
    this.cv.width = Math.round(rect.width * dpr); this.cv.height = Math.round(rect.height * dpr);
    this.lineCv.width = this.cv.width; this.lineCv.height = this.cv.height;
    this.fit = Math.min(rect.width / PW, rect.height / PH);
    this.linesDirty = true; this.dirty = true;
  }
  resetView() { this.view = { s: 1, x: 0, y: 0 }; this.linesDirty = true; this.dirty = true; this.cb.onZoom && this.cb.onZoom(false); }
  // css px -> picture units
  toPic(cx, cy) {
    const { s, x, y } = this.view, f = this.fit * s;
    const ox = (this.cw - PW * this.fit) / 2, oy = (this.ch - PH * this.fit) / 2;
    return [(cx - ox - x) / f, (cy - oy - y) / f];
  }
  baseMatrix() {
    const { s, x, y } = this.view, f = this.fit * s;
    const ox = (this.cw - PW * this.fit) / 2, oy = (this.ch - PH * this.fit) / 2;
    return [f * this.dpr, (ox + x) * this.dpr, (oy + y) * this.dpr];
  }

  // ---------- drawing ----------
  start() { if (!this.running) { this.running = true; requestAnimationFrame(this.loop); } }
  stop() { this.running = false; }
  loop(t) {
    if (!this.running) return;
    this.t = t;
    this.render(t);
    requestAnimationFrame(this.loop);
  }

  renderLines() {
    const c = this.lineCv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.lineCv.width, this.lineCv.height);
    const [f, ox, oy] = this.baseMatrix();
    c.setTransform(f, 0, 0, f, ox, oy);
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const s of this.shapes) drawLine(c, s);
    this.linesDirty = false;
  }

  render(t) {
    const animating = this.fx.length || this.hintPulse;
    if (!this.dirty && !animating && t - (this.lastFull || 0) < 33) return;
    this.lastFull = t;
    if (this.linesDirty) this.renderLines();
    const c = this.ctx, [f, ox, oy] = this.baseMatrix();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.cv.width, this.cv.height);
    c.setTransform(f, 0, 0, f, ox, oy);
    c.fillStyle = '#fff'; c.fillRect(0, 0, PW, PH);
    c.imageSmoothingEnabled = true;
    c.drawImage(this.paint, 0, 0, PW, PH);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.lineCv, 0, 0);
    c.setTransform(f, 0, 0, f, ox, oy);
    // number hints
    this.hintPulse = false;
    if (this.showNumbers) {
      const pulse = 1 + 0.12 * Math.sin(t / 180);
      for (const r of this.regions) {
        if (r.hidden || r.done || !r.label || r.label.r < 9) continue;
        const match = this.tool !== 'sticker' && this.tool !== 'eraser' && r.target === this.colour;
        let rad = Math.max(12, Math.min(18, r.label.r * 0.95)) / Math.max(1, this.view.s * 0.6);
        if (match) { rad *= pulse; this.hintPulse = true; }
        c.beginPath(); c.arc(r.label.x, r.label.y, rad, 0, Math.PI * 2);
        c.fillStyle = r.target; c.fill();
        c.lineWidth = match ? 3 : 2.4; c.strokeStyle = match ? '#fff' : LINE; c.stroke();
        if (match) { c.lineWidth = 1.5; c.strokeStyle = LINE; c.beginPath(); c.arc(r.label.x, r.label.y, rad + 2.5, 0, Math.PI * 2); c.stroke(); }
        c.fillStyle = isLight(r.target) ? '#4a2c6a' : '#fff';
        c.font = `900 ${rad * (r.num > 9 ? 1.05 : 1.3)}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(r.num, r.label.x, r.label.y + rad * 0.06);
      }
    }
    // stickers
    for (const s of this.stickers) drawSticker(c, s, t);
    // effects
    this.fx = this.fx.filter((p) => p.life > 0);
    for (const p of this.fx) {
      p.life -= 16; p.x += p.vx; p.y += p.vy; p.vy += 0.05;
      const a = Math.max(0, p.life / p.max);
      c.globalAlpha = a; c.fillStyle = p.col;
      c.fill(starPath(p.x, p.y, p.r * (0.6 + a * 0.4)));
      c.globalAlpha = 1;
    }
    this.dirty = false;
  }

  burst(x, y, n = 14, cols) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
      this.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, r: 5 + Math.random() * 7, life: 700, max: 700,
        col: cols ? cols[i % cols.length] : ['#fff6a8', '#ffd1f0', '#ffffff', '#c9f1ff'][i % 4] });
    }
  }

  // ---------- input ----------
  bindEvents() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => this.down(e));
    cv.addEventListener('pointermove', (e) => this.move(e));
    cv.addEventListener('pointerup', (e) => this.up(e));
    cv.addEventListener('pointercancel', (e) => this.up(e, true));
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  local(e) { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  down(e) {
    e.preventDefault();
    sfx.unlock();
    this.cv.setPointerCapture(e.pointerId);
    const [cx, cy] = this.local(e);
    this.pointers.set(e.pointerId, { cx, cy });
    if (this.pointers.size === 2) {           // second finger: pinch zoom, cancel the stroke
      this.cancelStroke();
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a.cx - b.cx, a.cy - b.cy), mx: (a.cx + b.cx) / 2, my: (a.cy + b.cy) / 2, v: { ...this.view } };
      return;
    }
    if (this.pointers.size > 2) return;
    const [px, py] = this.toPic(cx, cy);
    if (this.tool === 'sticker') return this.stickerDown(px, py);
    const r = this.hit(px, py);
    if (!r) return;
    this.pushUndo();
    this.stroke = { r, last: [px, py], dist: 0, hue: Math.random() * 360, moved: false, start: performance.now() };
    if (this.tool === 'fill') { this.fill(r, px, py); this.stroke = null; return; }
    this.dab(px, py, px, py);
  }

  move(e) {
    if (!this.pointers.has(e.pointerId)) return;
    const [cx, cy] = this.local(e);
    this.pointers.set(e.pointerId, { cx, cy });
    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.cx - b.cx, a.cy - b.cy), mx = (a.cx + b.cx) / 2, my = (a.cy + b.cy) / 2;
      const P = this.pinch, ns = Math.min(5, Math.max(1, P.v.s * d / P.d));
      // keep the picture point under the first midpoint under the fingers
      const ox = (this.cw - PW * this.fit) / 2, oy = (this.ch - PH * this.fit) / 2;
      const ux = (P.mx - ox - P.v.x) / (this.fit * P.v.s), uy = (P.my - oy - P.v.y) / (this.fit * P.v.s);
      this.view = { s: ns, x: mx - ox - ux * this.fit * ns, y: my - oy - uy * this.fit * ns };
      if (ns <= 1.02) this.view = { s: 1, x: 0, y: 0 };
      this.clampView();
      this.linesDirty = true; this.dirty = true;
      this.cb.onZoom && this.cb.onZoom(this.view.s > 1.02);
      return;
    }
    const [px, py] = this.toPic(cx, cy);
    if (this.drag) return this.stickerMove(px, py);
    if (!this.stroke) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const [qx, qy] = this.toPic(...this.local(ev));
      const [lx, ly] = this.stroke.last;
      const dd = Math.hypot(qx - lx, qy - ly);
      if (dd < 1.5) continue;
      this.dab(lx, ly, qx, qy);
      this.stroke.dist += dd; this.stroke.last = [qx, qy]; this.stroke.moved = true;
      if (Math.random() < 0.08) sfx.scribble();
    }
  }

  up(e, cancel) {
    this.pointers.delete(e.pointerId);
    if (this.pinch) { if (this.pointers.size < 2) this.pinch = null; return; }
    if (this.drag) return this.stickerUp();
    if (this.stroke) {
      const s = this.stroke; this.stroke = null;
      this.record(s.r, this.tool === 'eraser' ? null : this.colour, s.dist * this.brushW() + 200);
      this.changed();
    }
  }
  cancelStroke() {
    if (this.stroke) { this.stroke = null; this.popUndo(); }
    if (this.drag) this.drag = null;
  }
  clampView() {
    const v = this.view, w = PW * this.fit * v.s, h = PH * this.fit * v.s;
    const ox = (this.cw - PW * this.fit) / 2, oy = (this.ch - PH * this.fit) / 2;
    v.x = Math.min(-ox + 60, Math.max(this.cw - ox - w - 60, v.x));
    v.y = Math.min(-oy + 60, Math.max(this.ch - oy - h - 60, v.y));
  }

  hit(px, py) {
    const c = this.ctx;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    let found = null;
    for (let i = this.shapes.length - 1; i >= 0; i--) {
      const s = this.shapes[i];
      if (s.deco || s.shade) continue;
      if (c.isPointInPath(s.p, px, py, s.rule || 'nonzero')) { found = s.fixed ? null : this.regionOf.get(i); break; }
    }
    c.restore();
    return found;
  }

  brushW() { return [12, 22, 40][this.size] / Math.max(1, this.view.s * 0.7); }

  // paint one stroke segment, clipped to the region
  dab(x0, y0, x1, y1) {
    const r = this.stroke.r, m = this.maskFor(r), [bx, by] = r.bbox;
    const t = this.tmp, x = this.tctx;
    if (t.width !== m.width || t.height !== m.height) { t.width = m.width; t.height = m.height; }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, t.width, t.height);
    x.setTransform(K, 0, 0, K, -bx * K, -by * K);
    const w = this.brushW();
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = w;
    if (this.tool === 'rainbow') {
      this.stroke.hue = (this.stroke.hue + Math.hypot(x1 - x0, y1 - y0) * 0.6) % 360;
      x.strokeStyle = `hsl(${this.stroke.hue},95%,65%)`;
    } else x.strokeStyle = this.tool === 'eraser' ? '#000' : this.colour;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    if (this.tool === 'glitter') {
      const n = 2 + Math.round(Math.hypot(x1 - x0, y1 - y0) / 6);
      for (let i = 0; i < n; i++) {
        const tt = Math.random(), gx = x0 + (x1 - x0) * tt + (Math.random() - 0.5) * w, gy = y0 + (y1 - y0) * tt + (Math.random() - 0.5) * w;
        x.fillStyle = ['#ffffff', '#fff7b0', '#ffe0f4', '#d9f6ff'][i % 4];
        if (Math.random() < 0.3) x.fill(starPath(gx, gy, 2 + Math.random() * 4));
        else { x.beginPath(); x.arc(gx, gy, 0.8 + Math.random() * 1.6, 0, 7); x.fill(); }
      }
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(m, 0, 0);
    const p = this.pctx;
    p.globalCompositeOperation = this.tool === 'eraser' ? 'destination-out' : 'source-over';
    p.drawImage(t, bx * K, by * K);
    p.globalCompositeOperation = 'source-over';
    if (this.tool === 'glitter' || this.tool === 'rainbow') r.fx = this.tool;
    if (this.tool === 'eraser') { r.fx = null; }
    this.dirty = true;
  }

  // magic fill with a growing circle
  fill(r, px, py) {
    const m = this.maskFor(r), [bx, by, bx1, by1] = r.bbox;
    const colour = this.colour, tool = this.tool;
    const maxR = Math.hypot(Math.max(px - bx, bx1 - px), Math.max(py - by, by1 - py));
    const t0 = performance.now(), dur = 380;
    const before = document.createElement('canvas'); before.width = m.width; before.height = m.height;
    before.getContext('2d').drawImage(this.paint, bx * K, by * K, m.width, m.height, 0, 0, m.width, m.height);
    sfx.chime();
    const stepFn = () => {
      const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      const t = this.tmp, x = this.tctx;
      if (t.width !== m.width || t.height !== m.height) { t.width = m.width; t.height = m.height; }
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, t.width, t.height);
      x.drawImage(before, 0, 0);
      x.setTransform(K, 0, 0, K, -bx * K, -by * K);
      x.fillStyle = colour; x.beginPath(); x.arc(px, py, Math.max(1, maxR * e), 0, Math.PI * 2); x.fill();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
      const p = this.pctx;
      p.save();
      p.setTransform(1, 0, 0, 1, 0, 0);
      p.globalCompositeOperation = 'destination-out'; p.drawImage(m, bx * K, by * K);
      p.globalCompositeOperation = 'source-over'; p.drawImage(t, bx * K, by * K);
      p.restore();
      this.dirty = true;
      if (k < 1) requestAnimationFrame(stepFn);
    };
    stepFn();
    r.fx = null;
    this.record(r, colour, Infinity, true);
    const L = r.label || { x: px, y: py };
    this.burst(L.x, L.y, 12);
    this.changed();
    void tool;
  }

  // remember which colour each part got (for the 3D unicorn and for "done" checks)
  record(r, colour, amount, replace) {
    if (replace) r.counts = {};
    if (colour) {
      r.counts[colour] = (r.counts[colour] || 0) + amount;
      r.cover = replace ? 1 : Math.min(1, r.cover + amount / Math.max(400, r.area * 0.55));
    } else { r.cover = Math.max(0, r.cover - amount / Math.max(400, r.area * 0.55)); if (r.cover < 0.2) r.counts = {}; }
    const wasDone = r.done;
    r.done = r.cover >= 1;
    if (r.done && !wasDone && !replace) { const L = r.label; if (L) this.burst(L.x, L.y, 8); sfx.ding(); }
  }

  changed() {
    this.dirty = true;
    const left = this.regions.filter((r) => !r.hidden && !r.done && r.label && r.label.r >= 9).length;
    this.cb.onChange && this.cb.onChange(left);
  }

  // ---------- stickers ----------
  stickerAt(px, py) {
    for (let i = this.stickers.length - 1; i >= 0; i--) {
      const s = this.stickers[i];
      if (Math.hypot(px - s.x, py - s.y) < s.size * 0.6) return i;
    }
    return -1;
  }
  stickerDown(px, py) {
    const i = this.stickerAt(px, py);
    if (i >= 0) {
      const s = this.stickers.splice(i, 1)[0]; this.stickers.push(s);
      this.drag = { s, dx: s.x - px, dy: s.y - py, moved: false };
      this.cb.onStickerDrag && this.cb.onStickerDrag(true);
      return;
    }
    this.pushUndo();
    const s = { e: this.sticker, x: px, y: py, size: this.stickerBig ? 150 : 90, rot: (Math.random() - 0.5) * 0.5, born: performance.now() };
    this.stickers.push(s);
    sfx.pop(); sfx.sparkle();
    this.burst(px, py, 10);
    this.changed();
  }
  stickerMove(px, py) {
    const d = this.drag; d.s.x = px + d.dx; d.s.y = py + d.dy; d.moved = true; this.dirty = true;
    this.cb.onStickerOver && this.cb.onStickerOver(this.overBin());
  }
  stickerUp() {
    const d = this.drag; this.drag = null;
    this.cb.onStickerDrag && this.cb.onStickerDrag(false);
    if (this.overBin()) { this.pushUndo(); this.stickers.splice(this.stickers.indexOf(d.s), 1); sfx.whoosh(); }
    else if (!d.moved) { d.s.size = d.s.size > 120 ? 90 : 150; d.s.born = performance.now(); sfx.boing(); }
    this.changed();
  }
  overBin() {
    const p = this.pointers.values().next().value || this.lastP;
    if (p) this.lastP = p;
    return !!(p && this.cb.binRect && inRect(this.cb.binRect(), p, this.cv.getBoundingClientRect()));
  }

  // ---------- undo ----------
  pushUndo() {
    const c = document.createElement('canvas'); c.width = this.paint.width; c.height = this.paint.height;
    c.getContext('2d').drawImage(this.paint, 0, 0);
    const meta = this.regions.map((r) => ({ counts: { ...r.counts }, cover: r.cover, done: r.done, fx: r.fx }));
    this.undo.push({ c, meta, stickers: this.stickers.map((s) => ({ ...s })) });
    if (this.undo.length > 12) this.undo.shift();
  }
  popUndo() {
    const u = this.undo.pop(); if (!u) return false;
    this.pctx.globalCompositeOperation = 'source-over';
    this.pctx.clearRect(0, 0, this.paint.width, this.paint.height);
    this.pctx.drawImage(u.c, 0, 0);
    u.meta.forEach((m, i) => Object.assign(this.regions[i], m));
    this.stickers = u.stickers;
    this.changed();
    return true;
  }
  clearAll() {
    this.pushUndo();
    this.pctx.clearRect(0, 0, this.paint.width, this.paint.height);
    for (const r of this.regions) { r.counts = {}; r.cover = 0; r.done = false; r.fx = null; }
    this.stickers = [];
    this.changed();
  }
  // parts too small for a finger start already coloured
  prefillTiny() { this.fillRegions((r) => !r.label || r.label.r < 9); }
  // fill every part not yet coloured with its numbered colour
  magicFinish() {
    this.pushUndo();
    this.fillRegions(() => true, true);
    sfx.fanfare();
    this.changed();
  }
  fillRegions(pick, sparkle) {
    const p = this.pctx;
    for (const r of this.regions) {
      if (r.hidden || r.done || !pick(r)) continue;
      const m = this.maskFor(r), [bx, by] = r.bbox;
      const t = this.tmp, x = this.tctx;
      t.width = m.width; t.height = m.height;
      x.globalCompositeOperation = 'source-over';
      x.drawImage(this.paint, bx * K, by * K, m.width, m.height, 0, 0, m.width, m.height);
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = r.target; x.fillRect(0, 0, t.width, t.height);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
      p.globalCompositeOperation = 'destination-out'; p.drawImage(m, bx * K, by * K);
      p.globalCompositeOperation = 'source-over'; p.drawImage(t, bx * K, by * K);
      if (!Object.keys(r.counts).length) r.counts[r.target] = 1;
      r.cover = 1; r.done = true;
      if (sparkle && r.label) this.burst(r.label.x, r.label.y, 3);
    }
  }

  // ---------- results ----------
  colourOf(r) {
    let best = null, n = -1;
    for (const [c, v] of Object.entries(r.counts)) if (v > n) { n = v; best = c; }
    return best || r.target;
  }
  // colours of the main unicorn's parts, keyed e.g. "body0", "leg2", "mane4"
  unicornColours(uid = 0) {
    const out = {};
    for (const r of this.regions) if (r.uid === uid && r.part) out[r.part + r.pi] = { c: this.colourOf(r), fx: r.fx, painted: !!Object.keys(r.counts).length };
    // parts this picture does not show: colour name, or '=part' to copy a shown part
    const defs = (this.pic && this.pic.defaults) || {};
    for (const [k, v] of Object.entries(defs)) {
      if (out[k] || !v) continue;
      if (v[0] === '=') { if (out[v.slice(1)]) out[k] = { ...out[v.slice(1)] }; }
      else if (COLOURS[v]) out[k] = { c: COLOURS[v], fx: null, painted: false };
    }
    return out;
  }
  snapshot(w = 420) {
    const h = Math.round(w * PH / PW);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    x.drawImage(this.paint, 0, 0, w, h);
    const sc = w / PW;
    x.setTransform(sc, 0, 0, sc, 0, 0);
    x.lineJoin = 'round'; x.lineCap = 'round';
    // lines (with hidden-line removal on a separate layer)
    const l = document.createElement('canvas'); l.width = w; l.height = h;
    const lx = l.getContext('2d'); lx.setTransform(sc, 0, 0, sc, 0, 0); lx.lineJoin = 'round'; lx.lineCap = 'round';
    for (const s of this.shapes) drawLine(lx, s);
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(l, 0, 0);
    x.setTransform(sc, 0, 0, sc, 0, 0);
    for (const s of this.stickers) drawSticker(x, s, 1e9);
    return c;
  }
  async serialize() {
    const blob = await new Promise((res) => this.paint.toBlob(res, 'image/png'));
    return {
      paint: blob,
      regions: this.regions.map((r) => ({ counts: r.counts, cover: r.cover, done: r.done, fx: r.fx })),
      stickers: this.stickers.map(({ e, x, y, size, rot }) => ({ e, x, y, size, rot })),
    };
  }
  restore(saved) {
    if (saved.regions) saved.regions.forEach((m, i) => this.regions[i] && Object.assign(this.regions[i], m));
    this.stickers = (saved.stickers || []).map((s) => ({ ...s, born: 0 }));
    if (saved.paint) {
      createImageBitmap(saved.paint).then((bm) => { this.pctx.drawImage(bm, 0, 0); this.dirty = true; }).catch(() => {});
    }
  }
}

// the line layer for one picture shape: deco = a line, shade = soft shadow over the paint,
// otherwise cut out what is under it, fill fixed parts, then the outline (own colour/width per drawing; sw 0 = none)
export function drawLine(c, s) {
  c.globalCompositeOperation = 'source-over';
  if (s.deco) { c.strokeStyle = s.lc || LINE; c.lineWidth = s.lw || 4; c.stroke(s.p); return; }
  if (s.shade) { c.fillStyle = s.shade; c.fill(s.p, s.rule || 'nonzero'); return; }
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(s.p, s.rule || 'nonzero');
  c.globalCompositeOperation = 'source-over';
  if (s.fixed) { c.fillStyle = s.fixed; c.fill(s.p, s.rule || 'nonzero'); if (s.nl) return; }
  const w = s.sw ?? 5;
  if (w > 0) { c.strokeStyle = s.lc || LINE; c.lineWidth = w; c.stroke(s.p); }
}
function drawSticker(c, s, t) {
  const age = t - (s.born || 0);
  const pop = age < 350 ? 1 + 0.35 * Math.sin((age / 350) * Math.PI) : 1;
  c.save();
  c.translate(s.x, s.y); c.rotate(s.rot || 0); c.scale(pop, pop);
  c.font = `${s.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(80,40,120,0.25)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
  c.fillText(s.e, 0, s.size * 0.06);
  c.restore();
}
function starPath(x, y, r) {
  const p = new Path2D();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? r * 0.38 : r;
    i ? p.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : p.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  p.closePath();
  return p;
}
function isLight(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return r * 0.3 + g * 0.59 + b * 0.11 > 170;
}
function inRect(br, p, cr) {
  const x = p.cx + cr.left, y = p.cy + cr.top;
  return x >= br.left && x <= br.right && y >= br.top && y <= br.bottom;
}
export { PW, PH };
