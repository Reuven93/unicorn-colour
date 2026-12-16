// Quick look inside SVG files: element counts, fills, size, author/title metadata.
// Run: node tools/svg-inspect.mjs assets/art/*.svg
import { readFileSync } from 'node:fs';
for (const f of process.argv.slice(2)) {
  const t = readFileSync(f, 'utf8');
  const count = (re) => (t.match(re) || []).length;
  const fills = {};
  for (const m of t.matchAll(/fill[:=]\s*"?(#[0-9a-fA-F]{3,6}|none)/g)) fills[m[1]] = (fills[m[1]] || 0) + 1;
  const strokes = count(/stroke[:=]\s*"?#/g);
  console.log('==', f, 'bytes', t.length);
  console.log('  path', count(/<path/g), 'ellipse/circle', count(/<(ellipse|circle)/g), 'poly', count(/<poly/g), 'rect', count(/<rect/g), 'g', count(/<g/g), 'strokes', strokes);
  console.log('  ', (t.match(/viewBox="[^"]*"/) || [''])[0], (t.match(/<svg[^>]*\swidth="[^"]*"/) || [''])[0].slice(-25));
  console.log('  fills', Object.entries(fills).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ':' + v).join(' '));
  for (const tag of ['dc:title', 'dc:creator', 'dc:description', 'dc:rights', 'title']) {
    const m = t.match(new RegExp(`<${tag}[^>]*>([\\s\\S]{0,300}?)</${tag}>`));
    if (m) console.log('  ', tag, m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160));
  }
}
