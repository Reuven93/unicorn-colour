// 3D check: opens play for each of the 10 pictures (colours as the picture means them) and saves a close-up
// and an in-game shot of each 3D unicorn. Silent: speech and Web Audio are removed before the page runs.
// Run: node tools/play3d.mjs [outDir]   (needs a local web server on port 8731 serving this folder)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'tools/shots/3d';
mkdirSync(OUT, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--mute-audio', '--no-first-run', '--no-default-browser-check',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  `--user-data-dir=${process.env.LOCALAPPDATA}/hermes/cache/scratch/uc-3d-chrome`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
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
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('error ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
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

try {
  await connect();
  await send('Runtime.enable'); await send('Page.enable');
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); } catch (e) {}
    try { delete window.SpeechSynthesisUtterance; window.SpeechSynthesisUtterance = undefined; } catch (e) {}
    try { window.AudioContext = undefined; window.webkitAudioContext = undefined; window.Audio = undefined; HTMLMediaElement.prototype.play = () => Promise.reject(new Error('silent test')); } catch (e) {}
    localStorage.setItem('uc-muted', '1');` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1194, height: 834, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8731/index.html' });
  await sleep(1500);
  const silent = await ev(`!window.speechSynthesis && !window.AudioContext && !window.webkitAudioContext && !window.Audio`);
  if (!silent) throw new Error('page is not silent - stopping before any sound');
  const pics = await ev(`__uc.PICTURES.map(p => p.id)`);
  for (const [i, p] of pics.entries()) {
    await ev(`__uc.startColouring({ id: 't3d-${p}', picId: '${p}', name: '${p}' })`); await sleep(800);
    await ev(`(() => { const c = __uc.colouring; window.__rec = { id: 't3d-${p}', picId: '${p}', name: '${p}', colours: c.unicornColours(0),
      baby: c.regions.some(r => r.uid === 1 && r.part) ? c.unicornColours(1) : null }; })()`);
    await ev(`__uc.startPlay(window.__rec)`);
    for (let k = 0; k < 40 && !(await ev(`!!(__uc.play && __uc.play.U && __uc.play.U.pic === '${p}')`)); k++) await sleep(300);
    await ev(`__uc.play.input.jy = -1`); await sleep(1200); await ev(`__uc.play.input.jy = 0`); await sleep(1500);
    const n = String(i + 1).padStart(2, '0');
    await shot(`${n}-${p}-game`);
    // close-up from her front-left side
    await ev(`(() => { const P = __uc.play; P.stop(); const o = P.U.root.position, y = P.U.root.rotation.y;
      const fx = Math.sin(y), fz = Math.cos(y);
      P.camera.position.set(o.x + fx * 4.2 + fz * 4.2, o.y + 2.7, o.z + fz * 4.2 - fx * 4.2); P.camera.lookAt(o.x, o.y + 1.8, o.z);
      P.renderer.render(P.scene, P.camera); })()`);
    await sleep(200);
    await shot(`${n}-${p}-close`);
    console.log(p, 'ok', await ev(`__uc.play.world.id`), (await ev(`!!__uc.play.U.friend`)) ? 'friend' : '');
    await ev(`__uc.show('home')`); await sleep(300);
  }
} catch (e) { errors.push('RUN ' + (e.stack || e)); }
console.log('errors:', errors.length ? errors.join('\n') : 'none');
chrome.kill();
process.exit(0);
