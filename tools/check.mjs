// Automatic check: opens the game in a silent headless Chrome, plays it, saves screenshots.
// Run: node tools/check.mjs [outDir]   (needs a local web server on port 8731 serving this folder)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'tools/shots';
mkdirSync(OUT, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--mute-audio', '--no-first-run', '--no-default-browser-check',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
  `--user-data-dir=${process.env.LOCALAPPDATA}/hermes/cache/scratch/uc-chrome`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws, id = 0; const pending = new Map(); const errors = [];
async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') errors.push('EXC ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
    if (d.method === 'Runtime.consoleAPICalled' && (d.params.type === 'error' || d.params.type === 'warning')) errors.push(d.params.type + ' ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push('LOG ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
  });
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) errors.push('EVAL ' + expr.slice(0, 60) + ' -> ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result?.result?.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64'));
}
async function tap(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}
async function drag(pts) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pts[0][0], y: pts[0][1], button: 'left', clickCount: 1 });
  for (const [x, y] of pts.slice(1)) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 }); await sleep(12); }
  const [lx, ly] = pts[pts.length - 1];
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: lx, y: ly, button: 'left', clickCount: 1 });
}
const click = (sel) => ev(`document.querySelector(${JSON.stringify(sel)}).click()`);
// picture units -> screen point
const P = (px, py) => ev(`(() => { const c = __uc.colouring, r = c.cv.getBoundingClientRect(), [f, ox, oy] = c.baseMatrix(); return [r.left + (px*f+ox)/c.dpr, r.top + (py*f+oy)/c.dpr]; })()`.replace('px*', `${px}*`).replace('py*', `${py}*`));

try {
  await connect();
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); // always load the newest files
  // SILENT: the OS voice ignores --mute-audio, so remove speech and Web Audio before the page runs
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); } catch (e) {}
    try { delete window.SpeechSynthesisUtterance; window.SpeechSynthesisUtterance = undefined; } catch (e) {}
    try { window.AudioContext = undefined; window.webkitAudioContext = undefined; window.Audio = undefined; HTMLMediaElement.prototype.play = () => Promise.reject(new Error('silent test')); } catch (e) {}
    localStorage.setItem('uc-muted', '1');
    window.__errs = []; addEventListener('error', e => __errs.push(String(e.message))); addEventListener('unhandledrejection', e => __errs.push('rej ' + String(e.reason && (e.reason.stack || e.reason))));` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1194, height: 834, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8731/index.html' });
  await sleep(1500);
  const silent = await ev(`!window.speechSynthesis && !window.AudioContext && !window.webkitAudioContext && !window.Audio`);
  if (!silent) throw new Error('page is not silent - stopping before any sound');
  await shot('01-home');
  await click('#btn-colour'); await sleep(900); await shot('02-pick');
  await ev(`document.querySelector('#pick-grid .card').click()`); await sleep(900);
  await shot('03-colour-start');
  // tap-fill the body, the sky and a mane tuft with picked colours
  const regs = await ev(`__uc.colouring.regions.filter(r => !r.hidden && r.label).map(r => ({ part: r.part || 'scene', x: r.label.x, y: r.label.y, n: r.num }))`);
  const body = regs.find((r) => r.part === 'body'), sky = regs[0], mane = regs.find((r) => r.part === 'mane');
  await click('#pal-main .swatch:nth-child(2)');
  await tap(...(await P(sky.x, sky.y))); await sleep(500);
  await ev(`(() => { const b = [...document.querySelectorAll('#pal-more .swatch')].find(s => s.dataset.c === '#a463ff'); document.querySelector('#pal-more').classList.remove('hidden'); b.click(); })()`);
  await tap(...(await P(body.x, body.y))); await sleep(500);
  // glitter crayon scribble on the mane
  await click('[data-tool="glitter"]');
  await ev(`(() => { const b = [...document.querySelectorAll('#pal-more .swatch')].find(s => s.dataset.c === '#ff7fc0'); b.click(); document.querySelector('[data-tool="glitter"]').click(); })()`);
  const pts = []; for (let i = 0; i < 30; i++) pts.push(await P(mane.x - 30 + i * 2, mane.y + Math.sin(i / 2) * 25));
  await drag(pts); await sleep(400);
  // a crayon stroke that runs far outside the leg: must stay in the lines
  const leg = regs.filter((r) => r.part === 'leg').pop();
  await click('[data-tool="crayon"]');
  const pts2 = []; for (let i = 0; i < 30; i++) pts2.push(await P(leg.x - 80 + i * 6, leg.y + (i % 2) * 10));
  await drag(pts2); await sleep(400);
  // stickers
  await click('[data-tool="sticker"]'); await tap(...(await P(150, 120))); await sleep(200);
  await ev(`document.querySelectorAll('.stk')[3].click()`); await tap(...(await P(870, 520))); await sleep(400);
  await shot('04-colour-painted');
  const info = await ev(`(() => { const c = __uc.colouring; return { regions: c.regions.length, hidden: c.regions.filter(r=>r.hidden).length, palette: c.palette.length, stickers: c.stickers.length, body: c.unicornColours(0).body0, mane: c.unicornColours(0).mane2, leg: c.unicornColours(0).leg3 }; })()`);
  console.log('colour state', JSON.stringify(info));
  // zoom test via code
  await ev(`(() => { const c = __uc.colouring; c.view = { s: 2.5, x: -900, y: -500 }; c.clampView(); c.linesDirty = true; c.dirty = true; })()`); await sleep(300);
  await shot('05-zoomed');
  await ev(`__uc.colouring.resetView()`);
  await click('#c-finish'); await sleep(900); await shot('06-magic-finish');
  await click('#c-done'); await sleep(900); await shot('07-name');
  console.log('after done', await ev(`JSON.stringify({ modal: document.querySelector('#name-modal').className, errs: window.__errs })`));
  await click('#name-go');
  for (let i = 0; i < 40 && !(await ev(`!!(__uc.play && __uc.play.U)`)); i++) await sleep(500);
  console.log('play ready', await ev(`!!(__uc.play && __uc.play.U)`)); await sleep(1500); await shot('08-play');
  console.log('after go', await ev(`JSON.stringify({ errs: window.__errs, screen: document.querySelector('.screen.active').id })`));
  const pinfo = await ev(`(() => { const p = __uc.play; return { worlds: document.querySelectorAll('.world-btn').length, stars: p.stars.length, children: p.scene.children.length, gl: !!p.renderer.getContext() }; })()`);
  console.log('play state', JSON.stringify(pinfo));
  // gallop forward with the joystick
  await ev(`__uc.play.input.jy = -1`); await sleep(1500); await shot('09-gallop');
  await ev(`__uc.play.input.jy = 0; __uc.play.jump()`); await sleep(250); await shot('10-jump');
  await ev(`document.querySelector('#p-fly').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`); await ev(`__uc.play.input.jx = 0.6; __uc.play.input.jy = -1`); await sleep(2500); await shot('11-fly');
  await ev(`__uc.play.input.jx = 0; __uc.play.input.jy = 0; __uc.play.trick()`); await sleep(500); await shot('12-trick');
  // every world
  const worlds = await ev(`[...document.querySelectorAll('.world-btn')].map(b => b.dataset.w)`);
  for (const w of worlds) { await ev(`document.querySelector('.world-btn[data-w="${w}"]').click()`); await sleep(1200); await shot('20-world-' + w); }
  // every picture: finished preview, line art and stats
  const pics = await ev(`__uc.PICTURES.map(p => p.id)`);
  for (const p of pics) {
    await ev(`__uc.startColouring({ id: 'test-${p}', picId: '${p}', name: 'T' })`); await sleep(700);
    await shot('30-lines-' + p);
    const st = await ev(`(() => { const c = __uc.colouring; return { n: c.regions.length, numbered: c.regions.filter(r => !r.hidden && r.label && r.label.r >= 9).length, palette: c.palette.length }; })()`);
    console.log('picture', p, JSON.stringify(st));
  }
  await ev(`__uc.show('gallery')`); await sleep(1000); await shot('40-gallery');
  console.log('ERRORS', errors.length ? '\n' + errors.join('\n') : 'none');
} catch (e) {
  console.log('CHECK FAILED', e, errors);
} finally {
  try { ws && ws.close(); } catch (e) {}
  chrome.kill();
  process.exit(0);
}
