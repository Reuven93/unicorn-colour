// Contact sheet of SVG files (to look at free art before using it). No sound: the page only shows images.
// Run: node tools/svg-sheet.mjs <out.png> file1.svg file2.svg ...
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [out, ...files] = process.argv.slice(2);
const cols = Math.min(+(process.env.COLS || 4), files.length), rows = Math.ceil(files.length / cols), W = +(process.env.W || 420), H = W + 20;
const html = `<!doctype html><body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px);background:#fff;font:14px sans-serif">` +
  files.map((f) => `<div style="width:${W}px;height:${H}px;border:1px solid #ccc;box-sizing:border-box"><div>${f.split(/[\\/]/).pop()}</div><img src="file:///${resolve(f).replace(/\\/g, '/')}" style="width:${W - 10}px;height:${H - 30}px;object-fit:contain"></div>`).join('') + '</body>';
const page = resolve(process.env.LOCALAPPDATA + '/hermes/cache/scratch/svg-sheet.html');
writeFileSync(page, html);
const r = spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--mute-audio', '--disable-gpu', '--allow-file-access-from-files',
  `--user-data-dir=${process.env.LOCALAPPDATA}/hermes/cache/scratch/uc-sheet-chrome`, `--screenshot=${resolve(out)}`, `--window-size=${cols * W},${rows * H}`, 'file:///' + page.replace(/\\/g, '/')],
  { windowsHide: true, timeout: 60000 });
console.log('done', r.status, out);
