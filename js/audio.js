// Soft music-box music and sound effects, made in code (no sound files).
let ctx = null, master, musicBus, sfxBus, echo;
let muted = localStorage.getItem('uc-muted') === '1';
let musicOn = false, musicTimer = null, nextNote = 0, step = 0;

export const isMuted = () => muted;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    echo = ctx.createDelay(1); echo.delayTime.value = 0.32;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(master); musicBus.connect(echo);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master); sfxBus.connect(echo);
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (!musicOn) startMusic();
}

export function setMuted(m) {
  muted = m;
  localStorage.setItem('uc-muted', m ? '1' : '0');
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
  if (m && playing) { queue = []; playing.pause(); }
}

function tone(freq, t, dur, { type = 'sine', vol = 0.3, bus = sfxBus, attack = 0.005, glide = 0 } = {}) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * glide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// ---- music: gentle music box in C major pentatonic ----
const MELODY = [76, 79, 81, 79, 76, 74, 72, 74, 76, 76, 74, null, 72, 76, 79, 84, 81, 79, 76, 79, 81, 79, 76, 74, 72, 74, 72, null, null, null, null, null];
const BASS = [48, 55, 57, 52, 53, 48, 55, 43];
function startMusic() {
  musicOn = true; nextNote = ctx.currentTime + 0.2; step = 0;
  musicTimer = setInterval(() => {
    if (!ctx) return;
    const beat = 60 / 84 / 2;
    while (nextNote < ctx.currentTime + 0.3) {
      const n = MELODY[step % MELODY.length];
      if (n) { tone(midi(n), nextNote, 1.2, { type: 'triangle', vol: 0.22, bus: musicBus }); tone(midi(n + 12), nextNote, 0.6, { vol: 0.05, bus: musicBus }); }
      if (step % 4 === 0) tone(midi(BASS[(step / 4) % BASS.length]), nextNote, 2.2, { vol: 0.12, bus: musicBus, attack: 0.03 });
      nextNote += beat; step++;
    }
  }, 100);
}

// ---- sound effects ----
const now = () => (ctx ? ctx.currentTime : 0);
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
export function bloop(i = 0) { tone(midi(PENTA[i % PENTA.length]), now(), 0.25, { type: 'sine', vol: 0.3, glide: 1.25 }); }
export function chime() { const t = now(); [84, 88, 91, 96].forEach((n, i) => tone(midi(n), t + i * 0.06, 0.6, { type: 'triangle', vol: 0.18 })); }
export function sparkle() { const t = now(); for (let i = 0; i < 5; i++) tone(midi(96 + Math.floor(Math.random() * 10)), t + i * 0.04, 0.25, { vol: 0.07 }); }
export function pop() { tone(500, now(), 0.12, { vol: 0.3, glide: 2.2 }); }
export function scribble() { tone(midi(PENTA[Math.floor(Math.random() * 6)] + 12), now(), 0.12, { vol: 0.035 }); }
export function ding() { const t = now(); tone(midi(88), t, 0.5, { type: 'triangle', vol: 0.25 }); tone(midi(95), t + 0.08, 0.6, { type: 'triangle', vol: 0.2 }); }
export function boing() { tone(220, now(), 0.35, { type: 'sine', vol: 0.3, glide: 2.6 }); }
export function fanfare() {
  const t = now();
  [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone(midi(n), t + i * 0.11, 0.5, { type: 'triangle', vol: 0.25 }));
  for (let i = 0; i < 10; i++) tone(midi(96 + (i % 5) * 2), t + 0.8 + i * 0.05, 0.3, { vol: 0.06 });
}
export function whoosh() {
  if (!ctx) return;
  const t = now(), len = 0.6;
  const buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
  f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + len);
  const g = ctx.createGain(); g.gain.value = 0.25;
  src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t);
}
export function neigh() {
  if (!ctx) return;
  const t = now(), dur = 1.1;
  const o = ctx.createOscillator(); o.type = 'sawtooth';
  const lfo = ctx.createOscillator(); lfo.frequency.setValueAtTime(9, t); lfo.frequency.linearRampToValueAtTime(16, t + dur);
  const lg = ctx.createGain(); lg.gain.value = 40; lfo.connect(lg); lg.connect(o.frequency);
  o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(880, t + 0.25); o.frequency.exponentialRampToValueAtTime(380, t + dur);
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
  chime();
}

// say a short sentence with a recorded lady's voice (files in voice/, made with a natural voice).
// No robot voice: if there is no recording for a sentence, nothing is said.
const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const clips = new Map();
let playing = null, queue = [];
function clip(key) {
  if (!clips.has(key)) { const a = new Audio(`voice/${key}.mp3`); a.preload = 'auto'; clips.set(key, a); }
  return clips.get(key);
}
function next() {
  const key = queue.shift();
  if (!key) { playing = null; return; }
  const a = clip(key);
  playing = a;
  a.onended = next; a.onerror = next;
  try { a.currentTime = 0; } catch (e) { /* not loaded yet */ }
  a.volume = 1;
  const pr = a.play(); if (pr && pr.catch) pr.catch(next);
}
// say('Magic!') or say(['Sparkle', 'Find the stars!'])
export function say(text) {
  if (muted || typeof Audio === 'undefined') return;
  if (playing) { playing.onended = null; playing.onerror = null; playing.pause(); }
  queue = (Array.isArray(text) ? text : [text]).filter(Boolean).map(slug);
  next();
}
