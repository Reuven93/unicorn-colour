// Soft music-box music and sound effects, made in code (no sound files).
let ctx = null, master, musicBus, sfxBus, echo;
let muted = localStorage.getItem('uc-muted') === '1';
let musicOn = false, musicTimer = null, nextNote = 0;
let musicWanted = localStorage.getItem('uc-music') !== '0';
const MUSIC_VOL = 0.13;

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
    musicBus = ctx.createGain(); musicBus.gain.value = musicWanted ? MUSIC_VOL : 0;
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1800; // takes the sharp edge off
    musicBus.connect(soft); soft.connect(master);
    const mEcho = ctx.createGain(); mEcho.gain.value = 0.4; soft.connect(mEcho); mEcho.connect(echo);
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

// ---- music: calm songs made fresh each time (never the same loop) ----
// 4 songs, each with its own key, speed and chords. Each song is 32 bars (about 2 minutes):
// sections A A B A, twice, with the tune changed a little each time. Then a short rest and the next song.
// Soft and low: no high bright notes, slow soft start of each note, quiet pads under the tune.
const SONGS = [
  { root: 60, bpm: 68, a: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], b: [[5, 9, 12], [0, 4, 7], [2, 5, 9], [7, 11, 14]] },  // C: lullaby
  { root: 57, bpm: 74, a: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], b: [[5, 8, 12], [3, 7, 10], [8, 12, 15], [10, 14, 17]] }, // A minor-ish: dreamy
  { root: 62, bpm: 80, a: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], b: [[2, 5, 9], [7, 11, 14], [0, 4, 7], [7, 11, 14]] },  // D: walk in the garden
  { root: 55, bpm: 64, a: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], b: [[9, 12, 16], [5, 9, 12], [2, 5, 9], [7, 11, 14]] },   // G: slow waltz feel
];
const PENT = [0, 2, 4, 7, 9];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let song = null, bars = [], barIx = 0, songIx = Math.floor(Math.random() * SONGS.length), rest = 0;

// a 4-bar tune: 8 notes per bar (eighths), many rests; notes close to the last one, chord notes on strong beats
function makeTune(s, chords, from) {
  const tune = []; let last = from;
  const scale = []; for (let o = 12; o <= 21; o++) if (PENT.includes(o % 12)) scale.push(s.root + o);
  for (const ch of chords) {
    const bar = [];
    for (let i = 0; i < 8; i++) {
      const strong = i % 4 === 0;
      if (!strong && Math.random() < (i % 2 ? 0.75 : 0.45)) { bar.push(null); continue; }
      let pool = strong ? ch.map((n) => s.root + 12 + (n % 12)).concat(ch.map((n) => s.root + 24 + (n % 12))) : scale;
      pool = pool.filter((n) => n <= s.root + 21 && Math.abs(n - last) <= 5);
      const n = pool.length ? pick(pool) : last;
      bar.push(n); last = n;
    }
    tune.push(bar);
  }
  return tune;
}
const vary = (tune) => tune.map((bar) => bar.map((n) => (n && Math.random() < 0.2 ? null : n)));
function newSong() {
  song = SONGS[songIx % SONGS.length]; songIx++;
  const A = makeTune(song, song.a, song.root + 16), B = makeTune(song, song.b, song.root + 19);
  bars = [];
  for (let r = 0; r < 2; r++) for (const [t, ch] of [[A, song.a], [vary(A), song.a], [B, song.b], [r ? A : vary(A), song.a]]) t.forEach((bar, i) => bars.push({ bar, ch: ch[i] }));
  barIx = 0;
}
function playBar(t) {
  const { bar, ch } = bars[barIx];
  const beat = 60 / song.bpm, e = beat / 2, barLen = beat * 4;
  ch.forEach((n) => { tone(midi(song.root + n), t, barLen * 1.1, { vol: 0.035, bus: musicBus, attack: 0.6 }); }); // soft pad
  tone(midi(song.root - 12 + (ch[0] % 12)), t, beat * 2.2, { vol: 0.08, bus: musicBus, attack: 0.04 });          // bass
  tone(midi(song.root - 12 + (ch[0] % 12) + 7), t + beat * 2, beat * 2, { vol: 0.05, bus: musicBus, attack: 0.04 });
  bar.forEach((n, i) => { if (n) tone(midi(n), t + i * e, e * 3.2, { type: 'triangle', vol: 0.11, bus: musicBus, attack: 0.025 }); });
  return barLen;
}
function startMusic() {
  musicOn = true; nextNote = ctx.currentTime + 0.3; newSong();
  musicTimer = setInterval(() => {
    if (!ctx) return;
    while (nextNote < ctx.currentTime + 0.5) {
      if (rest > 0) { nextNote += rest; rest = 0; continue; }
      nextNote += playBar(nextNote); barIx++;
      if (barIx >= bars.length) { newSong(); rest = 4; }
    }
  }, 150);
}
export const isMusicOn = () => musicWanted;
export function setMusic(on) {
  musicWanted = on;
  localStorage.setItem('uc-music', on ? '1' : '0');
  if (musicBus) musicBus.gain.setTargetAtTime(on ? MUSIC_VOL : 0, ctx.currentTime, 0.1);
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
