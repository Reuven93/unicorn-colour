// Turn a free SVG drawing into a game art file (js/art/<name>.js). No sound: the page only reads shapes.
// Run: node tools/svg-import.mjs <file.svg> <name> [--regions] [--px 900]
//   every shape -> [fill, stroke, strokeWidth, d, matrix]   (SVG units; the picture places and scales it)
//   --regions (for line art with no fills): also traces the white areas between the lines and adds them as
//             [ 'area', null, 0, d, null ] entries (biggest first), plus writes tools/shots/<name>-areas.png
//             with each area's number, so the picture can give each area a colour.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [file, name, ...rest] = process.argv.slice(2);
const REG = rest.includes('--regions');
const PX = +(rest[rest.indexOf('--px') + 1] || 900);
const CLOSE = +(rest.includes('--close') ? rest[rest.indexOf('--close') + 1] : 0);
const svgText = readFileSync(file, 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<!DOCTYPE[^>]*>/, '');
const scratch = resolve(process.env.LOCALAPPDATA + '/hermes/cache/scratch');

// ---- this runs inside the page ----
function pageMain(REG, PX, CLOSE) {
  const svg = document.querySelector('#host svg');
  const vb = svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : { x: 0, y: 0, width: svg.width.baseVal.value, height: svg.height.baseVal.value };
  svg.setAttribute('width', vb.width); svg.setAttribute('height', vb.height);
  const root = svg.getScreenCTM().inverse();
  const hex = (c) => {
    if (!c || c === 'none' || c === 'transparent') return null;
    const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c;
    const [r, g, b, a] = m[1].split(',').map(Number);
    if (a === 0) return null;
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  };
  const grad = (v) => { // url(#id) -> colour of the middle stop
    const id = v.match(/url\(["']?#([^"')]+)/); if (!id) return v;
    let g = document.getElementById(id[1]);
    while (g && !g.querySelector('stop') && g.getAttribute('xlink:href')) g = document.getElementById(g.getAttribute('xlink:href').slice(1));
    const stops = g ? [...g.querySelectorAll('stop')] : [];
    return stops.length ? getComputedStyle(stops[Math.floor(stops.length / 2)]).stopColor : null;
  };
  const r4 = (v) => Math.round(v * 1000) / 1000;
  const out = [], boxes = [], rules = [];
  for (const el of svg.querySelectorAll('path,circle,ellipse,rect,polygon,polyline,line')) {
    if (el.closest('defs,clipPath,mask,pattern,symbol,marker,linearGradient,radialGradient')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    let op = 1; for (let e = el; e && e !== svg; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (op < 0.05) continue;
    let fill = cs.fill.startsWith('url') ? grad(cs.fill) : cs.fill;
    let stroke = cs.stroke.startsWith('url') ? grad(cs.stroke) : cs.stroke;
    fill = +cs.fillOpacity * op < 0.05 ? null : hex(fill);
    // see-through fills (shadows) become their colour mixed with white, as they look on paper
    const fo = +cs.fillOpacity * op;
    if (fill && fo < 0.95) fill = '#' + [1, 3, 5].map((k) => Math.round(255 - (255 - parseInt(fill.slice(k, k + 2), 16)) * fo).toString(16).padStart(2, '0')).join('');
    rules.push(cs.fillRule === 'evenodd' ? 'evenodd' : null);
    stroke = +cs.strokeOpacity * op < 0.05 || parseFloat(cs.strokeWidth) === 0 ? null : hex(stroke);
    if (!fill && !stroke) { rules.pop(); continue; }
    const t = el.tagName.toLowerCase(), A = (k) => +el.getAttribute(k) || 0;
    let d;
    if (t === 'path') d = el.getAttribute('d');
    else if (t === 'circle' || t === 'ellipse') {
      const cx = A('cx'), cy = A('cy'), rx = t === 'circle' ? A('r') : A('rx'), ry = t === 'circle' ? A('r') : A('ry');
      d = `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0 Z`;
    } else if (t === 'rect') d = `M${A('x')},${A('y')} h${A('width')} v${A('height')} h${-A('width')} Z`;
    else if (t === 'line') d = `M${A('x1')},${A('y1')} L${A('x2')},${A('y2')}`;
    else d = 'M' + el.getAttribute('points').trim().replace(/\s+/g, ' ') + (t === 'polygon' ? ' Z' : '');
    if (!d) { rules.pop(); continue; }
    const m = root.multiply(el.getScreenCTM());
    const mm = [m.a, m.b, m.c, m.d, m.e, m.f].map(r4);
    const ident = mm.join() === '1,0,0,1,0,0';
    const sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    out.push([fill, stroke, stroke ? r4(parseFloat(cs.strokeWidth) * sc) : 0, d.replace(/\s+/g, ' ').trim(), ident ? null : mm]);
    try { const b = el.getBBox(), p1 = new DOMPoint(b.x + b.width / 2, b.y + b.height / 2).matrixTransform(m); boxes.push([p1.x, p1.y, b.width * b.height * sc * sc]); } catch (e) { boxes.push([0, 0, 0]); }
  }
  const result = { vb: [vb.x, vb.y, vb.width, vb.height], shapes: out, areas: [], boxes, rules };
  if (!REG) return new Promise((res) => { // numbered shapes picture (fill art): index at each shape's centre
    const img = new Image();
    const W = PX, H = Math.round(PX * vb.height / vb.width), k = W / vb.width;
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
      g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      boxes.forEach(([bx, by, ba], i) => {
        if (ba * k * k < 150) return;
        const X = (bx - vb.x) * k, Y = (by - vb.y) * k;
        g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(X - 11, Y - 7, 22, 14); g.fillStyle = '#c00'; g.fillText(i, X, Y);
      });
      result.debug = c.toDataURL('image/png'); res(result);
    };
    img.onerror = () => res(result);
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(svg))));
  });
  // ---- trace the white areas between the lines ----
  return new Promise((res) => {
    const img = new Image();
    const W = PX, H = Math.round(PX * vb.height / vb.width), k = W / vb.width;
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
      const px = x.getImageData(0, 0, W, H).data;
      const lab = new Int32Array(W * H); // 0 = not yet, -1 = ink
      for (let i = 0; i < W * H; i++) { const l = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]; if (l < 160) lab[i] = -1; }
      // close small gaps in sketchy lines: thicken the lines by CLOSE px for finding the areas, then let the areas grow back
      const ink = lab.slice();
      if (CLOSE) {
        for (let i = 0; i < W * H; i++) if (ink[i] === -1) {
          const xx = i % W, yy = (i / W) | 0;
          for (let dy = -CLOSE; dy <= CLOSE; dy++) for (let dx = -CLOSE; dx <= CLOSE; dx++) {
            const X2 = xx + dx, Y2 = yy + dy;
            if (dx * dx + dy * dy <= CLOSE * CLOSE && X2 >= 0 && Y2 >= 0 && X2 < W && Y2 < H) lab[Y2 * W + X2] = -1;
          }
        }
      }
      let n = 0; const info = [];
      for (let i = 0; i < W * H; i++) {
        if (lab[i]) continue;
        n++; let area = 0, sx = 0, sy = 0, edge = false; const st = [i]; lab[i] = n;
        while (st.length) {
          const j = st.pop(), xx = j % W, yy = (j / W) | 0; area++; sx += xx; sy += yy;
          if (xx === 0 || yy === 0 || xx === W - 1 || yy === H - 1) edge = true;
          for (const q of [xx > 0 ? j - 1 : -1, xx < W - 1 ? j + 1 : -1, yy > 0 ? j - W : -1, yy < H - 1 ? j + W : -1]) if (q >= 0 && !lab[q]) { lab[q] = n; st.push(q); }
        }
        info[n] = { n, area, cx: sx / area, cy: sy / area, edge, start: i };
      }
      if (CLOSE) { // grow every area back into the extra line pixels (not into real line pixels)
        let front = [];
        for (let i = 0; i < W * H; i++) if (lab[i] > 0) front.push(i);
        while (front.length) {
          const nx = [];
          for (const j of front) {
            const xx = j % W;
            for (const q of [xx > 0 ? j - 1 : -1, xx < W - 1 ? j + 1 : -1, j - W, j + W]) if (q >= 0 && q < W * H && lab[q] === -1 && ink[q] !== -1) { lab[q] = lab[j]; nx.push(q); }
          }
          front = nx;
        }
        // new start pixel per area (top-most, left-most) after growing
        for (const o of info) if (o) o.start = -1;
        for (let i = 0; i < W * H; i++) { const o = lab[i] > 0 && info[lab[i]]; if (o && o.start < 0) o.start = i; }
      }
      // outline of one area: walk the pixel-corner boundary (keeps area on the left), then simplify
      const inA = (xx, yy, id) => xx >= 0 && yy >= 0 && xx < W && yy < H && lab[yy * W + xx] === id;
      const trace = (id, s) => {
        const sx0 = s % W, sy0 = (s / W) | 0; // top-left corner of the first (top-most, left-most) pixel; walk east along its top edge
        let X = sx0, Y = sy0, dir = 0; const pts = []; const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
        for (let guard = 0; guard < 4 * W * H; guard++) {
          pts.push([X, Y]);
          X += DX[dir]; Y += DY[dir];
          if (X === sx0 && Y === sy0) break;
          // next edge: inside pixel on its right, outside pixel on its left (try right turn, straight, left, back)
          for (const nd of [(dir + 1) % 4, dir, (dir + 3) % 4, (dir + 2) % 4]) {
            // edge from (X,Y) in direction nd has inside pixel on its right and outside on its left
            const rx = nd === 0 ? X : nd === 1 ? X - 1 : nd === 2 ? X - 1 : X, ry = nd === 0 ? Y : nd === 1 ? Y : nd === 2 ? Y - 1 : Y - 1;
            const lx = nd === 0 ? X : nd === 1 ? X : nd === 2 ? X - 1 : X - 1, ly = nd === 0 ? Y - 1 : nd === 1 ? Y : nd === 2 ? Y : Y - 1;
            if (inA(rx, ry, id) && !inA(lx, ly, id)) { dir = nd; break; }
          }
        }
        // simplify (Ramer-Douglas-Peucker, 0.9 px)
        const rdp = (p, eps) => {
          if (p.length < 3) return p;
          const [a, b] = [p[0], p[p.length - 1]]; let dm = 0, im = 0;
          const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L2; if (d > dm) { dm = d; im = i; } }
          return dm > eps ? rdp(p.slice(0, im + 1), eps).slice(0, -1).concat(rdp(p.slice(im), eps)) : [a, b];
        };
        const half = Math.floor(pts.length / 2);
        const sp = rdp(pts.slice(0, half + 1), 0.9).slice(0, -1).concat(rdp(pts.slice(half).concat([pts[0]]), 0.9).slice(0, -1));
        return 'M' + sp.map(([a, b]) => `${Math.round(a / k * 100) / 100},${Math.round(b / k * 100) / 100}`).join(' ') + ' Z';
      };
      const keep = info.filter((o) => o && !o.edge && o.area >= 30).sort((a, b) => b.area - a.area);
      keep.forEach((o, i) => { o.id = i; result.areas.push({ id: i, area: Math.round(o.area / k / k), cx: Math.round(o.cx / k), cy: Math.round(o.cy / k), d: trace(o.n, o.start) }); });
      // numbered debug picture
      const dbg = document.createElement('canvas'); dbg.width = W; dbg.height = H; const g = dbg.getContext('2d');
      const im = g.createImageData(W, H);
      const col = (n) => [(n * 97) % 200 + 40, (n * 57) % 200 + 40, (n * 141) % 200 + 40];
      for (let i = 0; i < W * H; i++) { const l = lab[i]; const o = l > 0 ? info[l] : null; const cc = l < 0 ? [0, 0, 0] : o && o.id !== undefined ? col(o.id + 1) : [255, 255, 255]; im.data.set([...cc, 255], i * 4); }
      g.putImageData(im, 0, 0);
      g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const o of keep) { g.fillStyle = '#fff'; g.fillRect(o.cx - 10, o.cy - 7, 20, 14); g.fillStyle = '#000'; g.fillText(o.id, o.cx, o.cy); }
      result.debug = dbg.toDataURL('image/png');
      res(result);
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(svg))));
  });
}

const page = resolve(scratch, `svg-import-${name}.html`);
writeFileSync(page, `<!doctype html><body><div id="host">${svgText}</div><pre id="out"></pre><script>
(${pageMain})(${REG}, ${PX}, ${CLOSE}).then((r) => { document.getElementById('host').remove(); document.getElementById('out').textContent = JSON.stringify(r); })
  .catch((e) => { document.getElementById('out').textContent = 'ERROR ' + e.stack; });
</script></body>`);
const r = spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--mute-audio', '--disable-gpu', '--allow-file-access-from-files',
  `--user-data-dir=${scratch}/uc-import-chrome`, '--virtual-time-budget=20000', '--dump-dom', 'file:///' + page.replace(/\\/g, '/')],
{ windowsHide: true, timeout: 120000, maxBuffer: 256 * 1024 * 1024, encoding: 'utf8' });
const txt = (r.stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/) || [])[1] || '';
if (!txt.startsWith('{')) { console.log('FAILED', r.status, txt.slice(0, 2000), r.stderr?.slice(0, 500)); process.exit(1); }
const res = JSON.parse(txt.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'));
mkdirSync('js/art', { recursive: true });
const rows = res.shapes.map((e, i) => '  ' + JSON.stringify([...e, res.boxes[i].slice(0, 2).map(Math.round), ...(res.rules[i] ? [res.rules[i]] : [])])).concat(res.areas.map((a) => '  ' + JSON.stringify(['area', a.id, a.area, a.d, null, [a.cx, a.cy]])));
writeFileSync(`js/art/${name}.js`, `// Made by tools/svg-import.mjs from ${file.split(/[\\/]/).pop()} (public domain / CC0, see CREDITS.md).\n` +
  `// [fill, stroke, strokeWidth, path, matrix] in SVG units; 'area' rows = white areas between the lines [ 'area', id, size, path ].\n` +
  `export const VB = ${JSON.stringify(res.vb)};\nexport const ART = [\n${rows.join(',\n')},\n];\n`);
if (res.debug) writeFileSync(`tools/shots/${name}-${REG ? "areas" : "shapes"}.png`, Buffer.from(res.debug.split(',')[1], 'base64'));
const fills = {}; for (const [f, s] of res.shapes) { const k = (f || '-') + ' / ' + (s || '-'); fills[k] = (fills[k] || 0) + 1; }
console.log(name, 'shapes', res.shapes.length, 'areas', res.areas.length, 'vb', res.vb.join(' '));
console.log(Object.entries(fills).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join('  '));
