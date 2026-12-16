// Places a free drawing (made by tools/svg-import.mjs into js/art/<name>.js) into a picture.
// Every artist keeps their own line style: their black/dark shapes stay as "ink" on top, their outlines keep
// their own colour and width, and flat-colour art gets a thin line in a colour chosen per picture.
//   placeArt(s, ART, VB, { x, y, w, flip, uid, map, idx, areas, drop, ink, lc, sw, lineScale })
//   map:   { '#hex': spec }  spec per fill colour of the drawing
//   idx:   { i: spec }       spec for shape number i (wins over map)
//   areas: { id: spec }      spec for traced white areas of line art ('area' rows)
//   spec:  'pink' | ['pink', 'mane'] | 'ink' | 'skip' | { fixed: '#hex' } | { shade: 'rgba(..)' }
import { path, xf } from './shapes.js';

const lum = (h) => { const n = parseInt(h.slice(1).padEnd(6, '0').slice(0, 6), 16); return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255); };
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
// the game colour closest to a colour of the drawing
export function nearest(hex, COLOURS) {
  const [r, g, b] = rgb(hex.length === 4 ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex);
  let best = 'white', bd = 1e9;
  for (const [name, h] of Object.entries(COLOURS)) {
    const [R, G, B] = rgb(h); const d = (r - R) ** 2 * 0.3 + (g - G) ** 2 * 0.59 + (b - B) ** 2 * 0.11;
    if (d < bd) { bd = d; best = name; }
  }
  return best;
}

export function placeArt(s, ART, VB, o) {
  const sc = o.w / VB[2];
  const m = new DOMMatrix().translate(o.flip ? o.x + o.w : o.x, o.y).scale(o.flip ? -sc : sc, sc).translate(-VB[0], -VB[1]);
  const ls = o.lineScale || 1;
  // traced areas first (under the artist's lines), then the drawing in its own order
  const order = ART.map((row, i) => [row, i]).sort((a, b) => (b[0][0] === 'area') - (a[0][0] === 'area'));
  const hasAreas = ART.some((r) => r[0] === 'area');
  order.forEach(([row, i]) => {
    if (o.drop && o.drop.includes(i)) return;
    if (o.keep && row[5] && !o.keep(row[5][0], row[5][1])) return;
    // line art: its white fills are replaced by the traced areas
    if (hasAreas && row[0] && row[0] !== 'area' && lum(row[0]) >= 238 && !(o.idx && o.idx[i] !== undefined)) return;
    const [fill, stroke, sw, d, mm] = row;
    const area = fill === 'area';
    const mat = mm ? m.multiply(new DOMMatrix(mm)) : m;
    const p = xf(path(d), mat);
    const lw = sw * sc * (mm ? Math.sqrt(Math.abs(mm[0] * mm[3] - mm[1] * mm[2])) : 1) * ls;
    let spec = o.idx && o.idx[i] !== undefined ? o.idx[i] : area ? (o.areas && o.areas[stroke]) : fill ? o.map && o.map[fill] : undefined;
    if (spec === 'skip') return;
    if (!fill) { // a line only (the artist's own outline)
      s.push({ p, deco: true, lw: Math.max(o.minSw || 1.2, lw), lc: o.lc || stroke });
      return;
    }
    if (spec === undefined) spec = area ? (o.area || 'white') : lum(fill) < 70 ? 'ink'
      : o.greyShade && isGrey(fill) ? { shade: 'rgba(59,38,80,0.12)' } : nearest(fill, o.COLOURS);
    const line = stroke && !area ? { sw: Math.max(o.minSw || 1.2, lw), lc: o.lc || stroke } : { sw: o.sw ?? 0, lc: o.lc };
    const obj = spec && typeof spec === 'object' && !Array.isArray(spec); // ('white'.fixed is a built-in string method!)
    if (spec === 'ink') s.push({ p, fixed: o.ink || fill, nl: !stroke, ...line });
    else if (obj && spec.fixed) s.push({ p, fixed: spec.fixed, nl: !stroke && !o.sw, ...line });
    else if (obj && spec.shade) s.push({ p, shade: spec.shade });
    else {
      let [c, part] = Array.isArray(spec) ? spec : [spec];
      if (!c) c = area ? (o.area || 'white') : nearest(fill, o.COLOURS); // null colour = the art's own colour
      s.push(part ? { p, c, part, uid: o.uid || 0, ...line } : { p, c, ...line });
    }
    if (row[6]) s[s.length - 1].rule = row[6]; // 'evenodd' shapes keep their holes
    s[s.length - 1].src = i; // index in the art file (for tools/art-debug.html)
  });
}
const isGrey = (h) => { const [r, g, b] = rgb(h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h); return Math.max(r, g, b) - Math.min(r, g, b) < 14 && r < 236 && r > 90; };
// a point of the import debug picture (tools/shots/<name>-*.png, 1000 px wide) -> picture coordinates
export const artPoint = (VB, o, px, py) => {
  const k = o.w / 1000;
  return [o.flip ? o.x + o.w - px * k : o.x + px * k, o.y + py * k];
};
// the same grouped list for many shapes: { part: [colour or null, [i, i, ...]] } -> idx map for placeArt
export function groups(g) {
  const idx = {};
  for (const [part, [c, list]] of Object.entries(g)) for (const i of list) idx[i] = part.startsWith('-') ? c : [c, part.replace(/\d+$/, '')];
  return idx;
}
