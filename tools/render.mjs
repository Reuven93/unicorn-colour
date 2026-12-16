// Renders the pictures to PNG (line art with numbers, and finished) for checking by eye.
// Run: node tools/render.mjs <outDir> [id,id,...]   (needs a local web server on port 8731 serving this folder)
// SILENT: speech and all audio are removed from the page before it runs.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'tools/shots';
const IDS = process.argv[3] || '';
mkdirSync(OUT, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--mute-audio', '--no-first-run', '--no-default-browser-check',
  `--user-data-dir=${process.env.LOCALAPPDATA}/hermes/cache/scratch/uc-render-chrome`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const errors = [];
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
try {
  for (let i = 0; i < 40 && !ws; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch (e) { /* wait */ }
    await sleep(250);
  }
  await new Promise((r) => ws.addEventListener('open', r));
  setTimeout(() => { console.log('RENDER TIMEOUT', errors); chrome.kill(); process.exit(1); }, 150000);
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') errors.push('EXC ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('ERR ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); // always load the newest files
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    try { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); } catch (e) {}
    try { window.SpeechSynthesisUtterance = undefined; window.AudioContext = undefined; window.webkitAudioContext = undefined; window.Audio = undefined; HTMLMediaElement.prototype.play = () => Promise.reject(new Error('silent')); } catch (e) {}` });
  await send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 700, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:8731/tools/render.html?v=${Date.now()}${IDS ? '&ids=' + IDS : ''}` });
  await sleep(800);
  const silent = await ev(`!window.speechSynthesis && !window.AudioContext && !window.Audio`);
  if (!silent) throw new Error('page is not silent - stopping');
  let out = null;
  for (let i = 0; i < 120 && !out; i++) { await sleep(500); out = await ev('window.__out || null'); if (errors.length) break; }
  if (!out) throw new Error('no result ' + errors.join(' | '));
  for (const [k, v] of Object.entries(out)) {
    writeFileSync(`${OUT}/${k}-lines.png`, Buffer.from(v.lines.split(',')[1], 'base64'));
    writeFileSync(`${OUT}/${k}-done.png`, Buffer.from(v.done.split(',')[1], 'base64'));
    console.log(k, JSON.stringify(v.stats));
  }
  console.log('ERRORS', errors.length ? errors.join('\n') : 'none');
} catch (e) { console.log('RENDER FAILED', e.message, errors); } finally { try { ws && ws.close(); } catch (e) {} chrome.kill(); process.exit(0); }
