// Screens, buttons and saving: ties the colouring screen and the 3D world together.
import { PICTURES, getPicture, COLOURS, COLOUR_ORDER, EXTRA_COLOURS, NAMES } from './pictures.js';
import { Colouring } from './colour.js';
import * as sfx from './audio.js';
import * as store from './store.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const STICKERS = ['🦄', '🌈', '⭐', '💖', '🦋', '🌸', '👑', '💎', '🍭', '🧁', '✨', '🎀', '🌟', '🍓', '🐰', '☁️', '🌙', '🍦', '🎈', '🐱'];

let colouring = null, play = null, playMod = null;
let current = null;           // { id, picId, name, ... } record being coloured or played
let saveTimer = null;

// ---------- background sparkles ----------
(() => {
  const bg = $('#bg-sparkles');
  const items = ['✨', '⭐', '💖', '🌸', '✨', '☁️', '💜', '🌟'];
  for (let i = 0; i < 18; i++) {
    const e = document.createElement('i');
    e.textContent = items[i % items.length];
    e.style.left = Math.random() * 100 + 'vw'; e.style.top = Math.random() * 100 + 'vh';
    e.style.fontSize = 18 + Math.random() * 26 + 'px'; e.style.animationDelay = -Math.random() * 9 + 's';
    bg.appendChild(e);
  }
})();

// ---------- screens ----------
function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  document.body.classList.toggle('in-colour', id === 'colour');
  document.body.classList.toggle('in-play', id === 'play');
  $('#bg-sparkles').style.display = id === 'play' ? 'none' : '';
  if (id !== 'colour' && colouring) colouring.stop();
  if (id !== 'play' && play) play.stop();
  if (id === 'pick') buildPick();
  if (id === 'gallery') buildGallery();
}
document.addEventListener('pointerdown', () => sfx.unlock(), { capture: true });
$$('[data-go]').forEach((b) => b.addEventListener('click', () => { sfx.pop(); show(b.dataset.go); }));
$$('[data-say]').forEach((b) => b.addEventListener('click', () => sfx.say(b.dataset.say)));
$('#btn-colour').addEventListener('click', () => { sfx.chime(); show('pick'); });
$('#btn-gallery').addEventListener('click', () => { sfx.chime(); show('gallery'); });

function syncMute() {
  $$('.mute-btn:not(.music-btn)').forEach((b) => { b.textContent = sfx.isMuted() ? '🔇' : '🔊'; });
  $$('.music-btn').forEach((b) => b.classList.toggle('off', !sfx.isMusicOn()));
}
$$('.mute-btn:not(.music-btn)').forEach((b) => b.addEventListener('click', () => { sfx.setMuted(!sfx.isMuted()); syncMute(); }));
$$('.music-btn').forEach((b) => b.addEventListener('click', () => { sfx.setMusic(!sfx.isMusicOn()); syncMute(); }));
syncMute();

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.add('hidden'), 1800); }

// ---------- picture picker ----------
const previewCache = {};
function picturePreview(id, w = 360) {
  if (previewCache[id]) return previewCache[id];
  const pic = getPicture(id), h = Math.round(w * 0.7), s = w / 1000;
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const x = c.getContext('2d'); x.scale(s * 2, s * 2);
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 700);
  x.lineJoin = 'round'; x.lineCap = 'round';
  for (const sh of pic.shapes) {
    if (sh.deco) { x.strokeStyle = sh.lc || '#5b3d7c'; x.lineWidth = sh.lw || 4; x.stroke(sh.p); continue; }
    if (sh.shade) { x.fillStyle = sh.shade; x.fill(sh.p, sh.rule || 'nonzero'); continue; }
    x.fillStyle = sh.fixed || COLOURS[sh.c] || sh.c; x.fill(sh.p, sh.rule || 'nonzero');
    if (sh.fixed && sh.nl) continue;
    if ((sh.sw ?? 5) > 0) { x.strokeStyle = sh.lc || '#5b3d7c'; x.lineWidth = sh.sw ?? 5; x.stroke(sh.p); }
  }
  previewCache[id] = c;
  return c;
}
function buildPick() {
  const g = $('#pick-grid'); g.innerHTML = '';
  PICTURES.forEach((p, i) => {
    const card = document.createElement('button'); card.className = 'card';
    card.style.animation = `fadein .4s ${i * 0.04}s both`;
    const cv = document.createElement('canvas'); card.appendChild(cv);
    const lab = document.createElement('div'); lab.className = 'label'; lab.textContent = p.title; card.appendChild(lab);
    requestAnimationFrame(() => { const src = picturePreview(p.id); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); });
    card.addEventListener('click', () => { sfx.chime(); sfx.say(p.title); startColouring({ id: store.newId(), picId: p.id, name: p.name, created: Date.now() }); });
    g.appendChild(card);
  });
}

// ---------- gallery ----------
async function buildGallery() {
  const g = $('#gallery-grid'); g.innerHTML = '';
  let list = [];
  try { list = await store.all(); } catch (e) { toast('Could not open saved pictures'); }
  $('#gallery-empty').classList.toggle('hidden', list.length > 0);
  list.forEach((r, i) => {
    const card = document.createElement('div'); card.className = 'card';
    card.style.animation = `fadein .4s ${i * 0.04}s both`;
    const img = document.createElement('img'); img.src = r.thumb || ''; card.appendChild(img);
    const lab = document.createElement('div'); lab.className = 'label'; lab.textContent = r.name || 'Unicorn'; card.appendChild(lab);
    if (r.played) {
      const b = document.createElement('div'); b.className = 'badge'; b.textContent = '🌟'; card.appendChild(b);
    }
    const playBtn = document.createElement('button'); playBtn.className = 'small-btn'; playBtn.textContent = '▶️';
    const editBtn = document.createElement('button'); editBtn.className = 'small-btn left'; editBtn.textContent = '🎨';
    card.append(playBtn, editBtn);
    playBtn.addEventListener('click', (e) => { e.stopPropagation(); sfx.chime(); sfx.say(r.name); startPlay(r); });
    editBtn.addEventListener('click', (e) => { e.stopPropagation(); sfx.chime(); startColouring(r); });
    card.addEventListener('click', () => { sfx.chime(); sfx.say(r.name); r.colours ? startPlay(r) : startColouring(r); });
    g.appendChild(card);
  });
}

// ---------- colouring ----------
function initColouring() {
  if (colouring) return;
  colouring = new Colouring($('#paint-canvas'), {
    onChange: (left) => { $('#c-done').classList.toggle('glow', left === 0); scheduleSave(); refreshTicks(); if (left === 0 && !current._cheered) { current._cheered = true; sfx.fanfare(); sfx.say('You did it! Tap done!'); } },
    onZoom: (z) => $('#c-zoom').classList.toggle('hidden', !z),
    onStickerDrag: (on) => $('#bin').classList.toggle('hidden', !on),
    onStickerOver: (over) => $('#bin').classList.toggle('over', over),
    binRect: () => $('#bin').getBoundingClientRect(),
  });
  colouring.showNumbers = true;
  // tools
  $$('.tool').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
  $$('.size').forEach((b) => b.addEventListener('click', () => {
    $$('.size').forEach((x) => x.classList.toggle('active', x === b)); colouring.size = +b.dataset.size; sfx.bloop(+b.dataset.size);
  }));
  $('#c-undo').addEventListener('click', () => { if (colouring.popUndo()) sfx.whoosh(); });
  $('#c-numbers').addEventListener('click', (e) => {
    colouring.showNumbers = !colouring.showNumbers; colouring.dirty = true;
    e.currentTarget.classList.toggle('off', !colouring.showNumbers); sfx.pop();
  });
  $('#c-zoom').addEventListener('click', () => { colouring.resetView(); sfx.pop(); });
  $('#c-finish').addEventListener('click', () => { colouring.magicFinish(); sfx.say('Magic!'); });
  $('#c-home').addEventListener('click', async () => { sfx.pop(); await saveNow(); show('home'); });
  $('#c-done').addEventListener('click', () => { sfx.fanfare(); openNameModal(); });
  $('#pal-more-btn').addEventListener('click', () => { $('#pal-more').classList.toggle('hidden'); sfx.pop(); });
  // extra colours
  const more = $('#pal-more');
  for (const c of [...COLOUR_ORDER.map((k) => COLOURS[k]), ...EXTRA_COLOURS]) more.appendChild(swatch(c, null, true));
  // stickers
  const tray = $('#sticker-tray');
  STICKERS.forEach((s, i) => {
    const b = document.createElement('button'); b.className = 'stk' + (i === 0 ? ' active' : ''); b.textContent = s;
    b.addEventListener('click', () => { colouring.sticker = s; $$('.stk').forEach((x) => x.classList.toggle('active', x === b)); sfx.pop(); });
    tray.appendChild(b);
  });
  const sizer = document.createElement('button'); sizer.className = 'stk sizer'; sizer.textContent = '⭐ small';
  sizer.addEventListener('click', () => { colouring.stickerBig = !colouring.stickerBig; sizer.textContent = colouring.stickerBig ? '🌟 BIG' : '⭐ small'; sfx.boing(); });
  tray.appendChild(sizer);
}

function setTool(t) {
  colouring.tool = t;
  $$('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
  $('#sizes').classList.toggle('hidden', t === 'fill' || t === 'sticker');
  $('#palette').classList.toggle('stickers', t === 'sticker');
  $('#sticker-tray').classList.toggle('hidden', t !== 'sticker');
  colouring.dirty = true;
  sfx.pop();
}

function swatch(c, num, small) {
  const b = document.createElement('button');
  b.className = 'swatch' + (small ? ' small' : '') + (isLight(c) ? ' light' : ' dark');
  b.style.background = c; b.dataset.c = c;
  if (num) b.textContent = num;
  b.addEventListener('click', () => selectColour(c, b));
  return b;
}
function selectColour(c, b) {
  colouring.colour = c; colouring.dirty = true;
  $$('.swatch').forEach((x) => x.classList.toggle('active', x === b));
  if (colouring.tool === 'eraser' || colouring.tool === 'sticker' || colouring.tool === 'rainbow') setTool('fill');
  sfx.bloop(Math.floor(Math.random() * 6));
}
function buildPalette() {
  const pm = $('#pal-main'); pm.innerHTML = '';
  colouring.palette.forEach((c, i) => pm.appendChild(swatch(c, i + 1)));
  const first = pm.querySelector('.swatch');
  if (first) selectColour(first.dataset.c, first);
  refreshTicks();
}
function refreshTicks() {
  if (!colouring || !colouring.regions) return;
  $$('#pal-main .swatch').forEach((b) => {
    const c = b.dataset.c;
    const left = colouring.regions.some((r) => !r.hidden && !r.done && r.target === c && r.label && r.label.r >= 9);
    let t = b.querySelector('.tick');
    if (!left && !t) { t = document.createElement('span'); t.className = 'tick'; t.textContent = '✅'; b.appendChild(t); }
    if (left && t) t.remove();
  });
}

async function startColouring(rec) {
  initColouring();
  current = rec; current._cheered = false;
  show('colour');
  colouring.resize();
  const pic = getPicture(rec.picId);
  colouring.load(pic, rec.paint ? rec : null);
  current._cheered = colouring.regions.every((r) => r.hidden || r.done || !r.label || r.label.r < 9);
  $('#c-done').classList.toggle('glow', current._cheered);
  buildPalette();
  setTool('fill');
  if (!rec.paint) setTimeout(() => sfx.say('Pick a colour, then tap!'), 400);
}

function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1500); }
async function saveNow() {
  clearTimeout(saveTimer);
  if (!current || !colouring || !colouring.regions) return;
  try {
    const data = await colouring.serialize();
    Object.assign(current, data, { thumb: colouring.snapshot(420).toDataURL('image/jpeg', 0.85), colours: colouring.unicornColours(0), baby: colouring.regions.some((r) => r.uid === 1 && r.part) ? colouring.unicornColours(1) : null, updated: Date.now() });
    const { _cheered, ...rec } = current;
    await store.put(rec);
  } catch (e) { console.warn('save failed', e); }
}

// ---------- name ----------
function openNameModal() {
  const m = $('#name-modal');
  $('#name-thumb').src = colouring.snapshot(640).toDataURL('image/jpeg', 0.9);
  const opts = new Set([current.name || 'Sparkle']);
  while (opts.size < 4) opts.add(NAMES[Math.floor(Math.random() * NAMES.length)]);
  const box = $('#name-options'); box.innerHTML = '';
  [...opts].forEach((n) => {
    const b = document.createElement('button'); b.className = 'name-opt' + (n === current.name ? ' active' : ''); b.textContent = n;
    b.addEventListener('click', () => { current.name = n; $$('.name-opt').forEach((x) => x.classList.toggle('active', x === b)); sfx.say(n); sfx.sparkle(); });
    box.appendChild(b);
  });
  if (!current.name) current.name = [...opts][0];
  m.classList.remove('hidden');
  sfx.say('Wow! What a beautiful unicorn! What is her name?');
}
$('#name-dice').addEventListener('click', () => { sfx.boing(); current.name = NAMES[Math.floor(Math.random() * NAMES.length)]; openNameModal(); sfx.say(current.name); });
$('#name-go').addEventListener('click', async () => {
  $('#name-modal').classList.add('hidden');
  sfx.chime();
  await saveNow();
  startPlay(current);
});

// ---------- play ----------
async function initPlay() {
  if (play) return;
  if (!playMod) playMod = await import('./play.js');
  play = new playMod.Play($('#play-stage'), {
    onStars: (n) => { $('#p-stars').textContent = n; },
    onAllStars: () => { const c = $('#cheer'); c.classList.remove('hidden'); sfx.say('Hooray! You found all the stars!'); setTimeout(() => c.classList.add('hidden'), 2400); },
  });
  // worlds
  const strip = $('#world-strip');
  playMod.WORLDS.forEach((w) => {
    const b = document.createElement('button'); b.className = 'world-btn'; b.dataset.w = w.id;
    b.innerHTML = `<span>${w.icon}</span>${w.name}`;
    b.addEventListener('click', () => { setWorld(w.id); strip.classList.add('hidden'); sfx.chime(); sfx.say(w.name); });
    strip.appendChild(b);
  });
  $('#p-world').addEventListener('click', () => { strip.classList.toggle('hidden'); sfx.pop(); });
  $('#p-home').addEventListener('click', () => { sfx.pop(); show('home'); });
  $('#p-colour').addEventListener('click', () => { sfx.pop(); startColouring(current); });
  const hold = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); fn(); });
  hold($('#p-jump'), () => play.jump());
  hold($('#p-trick'), () => play.trick());
  hold($('#p-fly'), () => { const on = play.toggleFly(); $('#p-fly').classList.toggle('on', on); $('#p-fly small').textContent = on ? 'Land' : 'Fly'; });
  // joystick
  const joy = $('#joy'), knob = $('#joy-knob');
  let jid = null;
  const setJ = (e) => {
    const r = joy.getBoundingClientRect(), R = r.width / 2;
    let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const d = Math.hypot(dx, dy), max = R * 0.62;
    if (d > max) { dx *= max / d; dy *= max / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    play.input.jx = dx / max; play.input.jy = dy / max;
  };
  joy.addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); jid = e.pointerId; joy.setPointerCapture(jid); setJ(e); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) setJ(e); });
  const end = (e) => { if (e.pointerId !== jid) return; jid = null; knob.style.transform = ''; play.input.jx = 0; play.input.jy = 0; };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
}
function setWorld(id) {
  play.setWorld(id);
  $$('.world-btn').forEach((b) => b.classList.toggle('active', b.dataset.w === id));
  if (current) { current.world = id; const { _cheered, ...rec } = current; store.put(rec).catch(() => {}); }
}
async function startPlay(rec) {
  current = rec;
  show('play');
  try { await initPlay(); } catch (e) { console.error(e); toast('3D did not start on this device'); return; }
  play.setUnicorn(rec.colours || {}, rec.picId, rec.baby); // picId: the picture's own extras (hat, tail, friend ...)
  setWorld(rec.world || ({ night: 'night', castle: 'castle', clouds: 'clouds', sea: 'sea', garden: 'garden', candy: 'candy' }[rec.picId] || getPicture(rec.picId).world || 'meadow'));
  $('#p-name').textContent = rec.name || 'Unicorn';
  $('#p-fly').classList.remove('on'); $('#p-fly small').textContent = 'Fly';
  play.start();
  if (!rec.played) { rec.played = true; const { _cheered, ...r } = rec; store.put(r).catch(() => {}); }
  setTimeout(() => sfx.neigh(), 300);
  sfx.say([rec.name || 'Unicorn', 'Find the stars!']);
}

function isLight(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return r * 0.3 + g * 0.59 + b * 0.11 > 170;
}

// stop Safari page zoom and bounce
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// test hook (used by the automatic checks only)
window.__uc = { show, startColouring, startPlay, get colouring() { return colouring; }, get play() { return play; }, store, getPicture, PICTURES };
