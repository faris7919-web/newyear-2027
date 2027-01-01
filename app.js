import { SENDER, cardText, decodeCard } from './cards.js';
import { LANTERN, SKINS, balloonSvg } from './balloons.js';
import { layout, paintSky, paintClouds, paintFar, paintNear, palms, paintPalm } from './scene.js';
import { createFx, hex } from './fx.js';
import { drawKeepsake } from './keepsake.js';
import { paintMoon } from './moon.js';
import { moonPlace, nightScene } from './nightscenes.js';
import { nameScene } from './names.js';
import { newVisit, post } from './post.js';
import { openingTime, openingWords } from './opening.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id);
const all = (q) => [...document.querySelectorAll(q)];
const body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const LAST_YEAR = ['٢٠٢', '٦'];
const THIS_YEAR = ['٢٠٢', '٧'];
const LIGHTS = { old: ['#8fd8cf', '#dff8f2'], year: ['#ffd27a', '#ff8a5c'], name: ['#ffe9b8', '#ff8f7a', '#7fe8d8'], love: ['#ffd9c9', '#ff7f9b', '#ffc2cf'], maria: ['#fff6df', '#ffd9a0', '#ffb9c4'], haven: ['#fff1d6', '#ffd27a', '#ffb070'] };

// The journey: (locked →) (choose →) embers → flame → show (wipe, sky) → sun → dawn → end
let W = 0, H = 0, L, card, text, stage = 'embers', run = 0, pass = null;
const fx = createFx($('fx'));

// ---- Card contents -----------------------------------------------------------
/** Splits a line into words that arrive one after another. */
function words(el, line, from = 0, step = 0.13) {
  el.replaceChildren(...line.split(' ').flatMap((w, i) => {
    const s = Object.assign(document.createElement('span'), { className: 'w', textContent: w });
    s.style.setProperty('--at', `${(from + i * step).toFixed(2)}s`);
    return i ? [' ', s] : [s];
  }));
  return from + line.split(' ').length * step;
}
function fillCard() {
  card = decodeCard(location.hash);
  $('choice').replaceChildren(...(card.names.length > 1 ? card.names.map((n) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: n });
    b.addEventListener('click', () => callMe(n));
    return b;
  }) : []));
  dress();
}
/** Someone who goes by two names picks one, and the whole night follows it. */
let called = false;
function callMe(name) {
  if (stage !== 'choose') return;
  card.name = name; called = true;
  dress(); W = 0; resize(); doorway();
  const p = document.querySelector('#intro .name').getBoundingClientRect();
  if (!calm) fx?.confetti(p.left + p.width / 2, p.top + p.height / 2, 40);
  sound.startSound(); sound.whoosh(0.5); navigator.vibrate?.(12);
}
function dress() {
  text = cardText(card);
  all('.name').forEach((el) => { el.textContent = card.name; });
  words($('greeting'), text.greeting);
  let at = 0.7;
  $('lines').replaceChildren(...text.lines.map((l) => {
    const p = document.createElement('p');
    at = words(p, l, at) + 0.45;
    return p;
  }));
  $('sign').textContent = SENDER;
  $('sign').style.setProperty('--at', `${at.toFixed(2)}s`);
  readTime = at + 1.2;
  document.querySelector('label[for=own]').textContent = text.guide.own;
  $('keep').textContent = text.guide.keep;
  $('save').textContent = text.guide.save;
  $('memoryTitle').textContent = text.guide.memory;
  $('answer').textContent = text.guide.reply;
  $('replyTitle').textContent = text.guide.reply;
  document.querySelector('label[for=words]').textContent = text.guide.words;
  scene = nameScene(card.name, card.gender);
  body.classList.toggle('petalnight', scene === 'petals');
  body.dataset.rel = card.relation;
  makeBalloons(); makePetals();
}
let readTime = 6, scene = 'meteors';
/** Hearts and petals are for «غالية» and for the names with a night of their own. */
const OWN_NIGHT = ['maria', 'haven'];
const dear = () => card.relation === 'z' || OWN_NIGHT.includes(scene);
function hint(t) { if ($('hint').textContent !== t) $('hint').textContent = t; }

function makeBalloons() {
  $('balloons').replaceChildren(...text.wishes.map((w, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'balloon'; b.style.setProperty('--i', i);
    b.setAttribute('aria-label', `أمنية: ${w.label}`); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<span>${balloonSvg(SKINS[i], w.label)}</span>`;
    b.addEventListener('click', () => openWish(b, w.text));
    return b;
  }));
}
function openWish(b, t) {
  all('.balloon').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  b.classList.add('opened');
  say(t);
  const r = b.getBoundingClientRect();
  if (!calm) fx?.confetti(r.left + r.width / 2, r.top + r.height * 0.35, 46);
  sound.whoosh(0.5); navigator.vibrate?.(10);
  if (all('.balloon.opened').length === all('.balloon').length && !body.classList.contains('done')) finale(run);
}
async function finale(id) {
  try {
    body.classList.add('done');
    await wait(3.6, id);
    say(text.last, true);
    if (calm || !fx) return;
    for (let i = 0; i < 9; i++) {
      const x = W * (0.12 + Math.random() * 0.76), y = H * (0.12 + Math.random() * 0.4);
      if (dear() && i % 2) fx.heart(x, y, 0.7, ['#d32f55', '#ff8aa3']); else fx.confetti(x, y, 44);
      sound.boom(0.3);
      await wait(0.34, id);
    }
  } catch { /* restarted */ }
}
let sayTimer;
function say(t, last = false) {
  clearTimeout(sayTimer);
  body.classList.remove('wished');
  sayTimer = setTimeout(() => { $('wish').textContent = t; $('wish').classList.toggle('last', last); body.classList.add('wished'); }, 240);
}

/** Rose petals for someone dear. */
function makePetals() {
  const kind = { z: ['#e0476b', '#f27a94', '#fff3d6'] }[card.relation] || ((scene === 'petals' || OWN_NIGHT.includes(scene)) && ['#f27a94', '#fff3d6', '#e0476b']);
  $('petals').replaceChildren(...(kind && !calm ? Array.from({ length: 22 }, (_, i) => {
    const p = document.createElement('i');
    const s = 9 + Math.random() * 10;
    p.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s * 1.25}px;background:${kind[i % 3]};--d:${8 + Math.random() * 8}s;--at:${-Math.random() * 14}s;--x:${(Math.random() - 0.5) * 180}px`;
    return p;
  }) : []));
}
function makeBirds() {
  const spots = [[0, 0], [22, 10], [40, 26], [-20, 13], [-42, 28], [64, 36], [-66, 46]];
  $('birds').innerHTML = [0, 1].map((k) => `<div class="flock" style="--k:${k}">${spots.slice(0, k ? 4 : 7).map(([x, y], i) => `<svg viewBox="0 0 24 12" style="left:${x + 80}px;top:${y}px;--at:${-(i * 0.13).toFixed(2)}s"><path d="M12 7Q8 0 1 3.500 8 3.500 12 9 16 3.500 23 3.500 16 0 12 7z"/></svg>`).join('')}</div>`).join('');
}

// ---- Layout --------------------------------------------------------------------
const spots = () => (L.wide
  ? [[8, 40, 1.1], [22, 17, 0.86], [77, 14, 0.9], [92, 33, 1.12], [83, 51, 0.72]]
  : [[11, 56.5, 0.9], [31, 61, 0.78], [50.5, 55.8, 1], [71, 60.5, 0.8], [89, 55.5, 0.95]]);
function placeBalloons() {
  const base = L.wide ? Math.min(H * 0.19, W * 0.12) : Math.min(W * 0.215, H * 0.115);
  all('.balloon').forEach((b, i) => {
    const [x, y, k] = spots()[i];
    b.style.left = `${x}%`; b.style.top = `${y}%`; b.style.setProperty('--w', `${base * k}px`);
  });
}
function resize() {
  const w = innerWidth, h = innerHeight;
  // Phone toolbars and keyboards change the height; do not repaint the desert for that.
  if (w === W && (Math.abs(h - H) < 130 || $('memory').open) && touch) return;
  W = w; H = h; L = layout(W, H);
  const dpr = Math.min(devicePixelRatio || 1, W * H > 700000 ? 1.5 : 2);
  const paint = (el, cw, ch, fn) => {
    el.width = Math.round(cw * dpr); el.height = Math.round(ch * dpr);
    const c = el.getContext('2d'); c.scale(dpr, dpr); fn(c);
  };
  paint($('skyN'), W, H, (c) => paintSky(c, W, H, true)); paint($('skyD'), W, H, (c) => paintSky(c, W, H, false));
  paint($('clouds'), W * 1.3, H * 0.75, (c) => paintClouds(c, W * 1.3, H));
  paint($('farN'), W, H, (c) => paintFar(c, W, H, true)); paint($('farD'), W, H, (c) => paintFar(c, W, H, false));
  paint($('nearN'), W, H, (c) => paintNear(c, W, H, true)); paint($('nearD'), W, H, (c) => paintNear(c, W, H, false));
  $('palms').replaceChildren(...palms(W, H).map((p, i) => {
    const box = document.createElement('div');
    const bw = p.H * 1.7, bh = p.H * 1.6;
    box.style.cssText = `left:${p.x - bw / 2}px;top:${p.y - bh * 0.97}px;width:${bw}px;height:${bh}px;--i:${i}`;
    [true, false].forEach((night) => {
      const el = document.createElement('canvas');
      if (!night) el.className = 'dawn';
      paint(el, bw, bh, (c) => paintPalm(c, i, bw / 2, bh * 0.97, p.H, p.lean, night));
      box.append(el);
    });
    return box;
  }));
  fx?.resize(W, H, dpr);
  if (fx) Object.assign(fx.fire, { x: L.fire.x, y: L.fire.y - 4 * L.prop, scale: L.prop * 1.15 });
  $('spark').style.transform = `translate(${L.fire.x}px,${L.fire.y}px)`;
  $('up').style.top = `${L.fire.y - 74 * L.prop}px`;
  $('glow').style.top = `${L.fire.y}px`;
  root.setProperty('--fire', `${L.fire.y}px`);
  body.classList.toggle('wide', L.wide);
  // The longest word decides how large the name can be.
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = '100px Rakkas';
  const longest = Math.max(...card.name.split(' ').map((x) => probe.measureText(x).width));
  // Some letters (يحيى) rise far above their line: measure the ink and give it its own room.
  const ink = card.name.split(' ').map((x) => probe.measureText(x));
  const above = Math.max(...ink.map((m) => m.actualBoundingBoxAscent)) / 100, below = Math.max(...ink.map((m) => m.actualBoundingBoxDescent)) / 100;
  const { fontBoundingBoxAscent: fa, fontBoundingBoxDescent: fd } = ink[0];
  const lead = Math.max(1.16, above + below + 0.06), base = (lead - (fa + fd) / 100) / 2 + fa / 100;
  root.setProperty('--lead', lead.toFixed(3));
  root.setProperty('--above', `${Math.max(0.1, above - base + 0.1).toFixed(3)}em`);
  root.setProperty('--below', `${Math.max(0.16, below - (lead - base) + 0.16).toFixed(3)}em`);
  const whole = probe.measureText(card.name).width;
  const room = Math.min(W - 48, 900);
  const one = (room / whole) * 100;
  const max = Math.min(H * 0.15, 132);
  const size = one > max * 0.62 ? Math.min(max, one * 0.97) : Math.min(max * 0.72, (room / longest) * 97);
  fitCard(size);
  placeBalloons();
  if (scene === 'maria' && !calm) {
    const d = moonPlace({ W, H }).R * 2, n = Math.round(Math.min(1300, d * Math.min(devicePixelRatio || 1, 3)));
    if (moon.width !== n) paintMoon(moon, n, { land: [138, 149, 159], deep: [44, 68, 84] });
    moon.style.width = moon.style.height = `${d}px`;
  }
}
/** The painted moon rises behind the rocks, and the stars behind it go out. */
const moon = $('moon');
function moveMoon() {
  const up = scene === 'maria' && fx.scene;
  moon.style.visibility = up ? 'visible' : 'hidden';
  fx.hide = null;
  if (!up) return;
  const { x, y, R } = moonPlace({ W, H }, fx.scene.t);
  moon.style.opacity = fx.scene.k;
  moon.style.transform = `translate(${x - R}px,${y - R}px)`;
  fx.hide = { x, y, r: R };
}
const root = document.documentElement.style;
/** Long names and long letters shrink until the signature clears the balloons. */
function fitCard(size) {
  const limit = H * (L.wide ? 0.68 : 0.5);
  root.setProperty('--name', `${Math.max(30, size)}px`);
  root.setProperty('--k', 1);
  for (let k = 0.96; k > 0.55 && $('card').getBoundingClientRect().bottom > limit; k -= 0.04) {
    root.setProperty('--k', k);
    root.setProperty('--name', `${Math.max(26, size * k ** 1.7)}px`);
  }
}

// ---- Turning text into points of light -------------------------------------------
function sample(draw, colors, budget, size, tag) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#fff'; c.textBaseline = 'middle';
  draw(c);
  const d = c.getImageData(0, 0, W, H).data;
  let area = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i] > 128) area += 4;
  const step = Math.max(2, Math.sqrt(area / budget));
  const pts = [];
  const cs = colors.map(hex);
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    const xi = Math.round(x), yi = Math.round(y);
    if (xi >= W || yi >= H || d[(yi * W + xi) * 4 + 3] < 128) continue;
    const t = Math.min(0.999, x / W) * (cs.length - 1);
    const a = cs[t | 0], b = cs[(t | 0) + 1], f = t % 1;
    pts.push({ x: x + (Math.random() - 0.5) * step * 0.5, y: y + (Math.random() - 0.5) * step * 0.5, c: a.map((v, i) => v + (b[i] - v) * f), s: step * size, key: `${tag}${xi},${yi}` });
  }
  return pts;
}
const budget = () => (W < 700 ? 2300 : 3600);
const yearSize = () => Math.min(W * 0.36, H * 0.36);
function yearPoints([head, last], colors) {
  return sample((c) => {
    c.font = `${yearSize()}px Rakkas`; c.direction = 'ltr';
    const a = c.measureText(head).width, b = c.measureText(THIS_YEAR[1]).width;
    const x = W / 2 + (a - b) / 2;
    c.textAlign = 'right'; c.fillText(head, x, H * 0.36);
    c.textAlign = 'left'; c.fillText(last, x, H * 0.36);
  }, colors, budget(), 2.3, 'y');
}
function namePoints() {
  const parts = card.name.split(' ');
  return sample((c) => {
    c.direction = 'rtl'; c.textAlign = 'center';
    c.font = '100px Rakkas';
    const room = W * (scene === 'haven' ? 0.6 : 0.88); // the lanterns need the edges
    const fit = (lines) => Math.min((room / Math.max(...lines.map((l) => c.measureText(l).width))) * 100, (H * 0.4) / lines.length / 1.15, 300);
    let lines = [card.name];
    for (let i = 1; i < parts.length; i++) {
      const two = [parts.slice(0, i).join(' '), parts.slice(i).join(' ')];
      if (fit(two) > fit(lines) * 1.15) lines = two;
    }
    const size = fit(lines);
    c.font = `${size}px Rakkas`;
    lines.forEach((l, i) => c.fillText(l, W / 2, H * 0.33 + (i - (lines.length - 1) / 2) * size * 1.12));
  }, LIGHTS[scene] || (dear() ? LIGHTS.love : LIGHTS.name), budget(), 2.3, 'n');
}

// ---- The journey --------------------------------------------------------------------
const wait = (s, id) => new Promise((ok, no) => { setTimeout(() => (id === run ? ok() : no(new Error('restarted'))), s * 1000); });
/** Waits for the guest to act, but never forever. */
async function gate(s, id) {
  await Promise.race([wait(s, id), new Promise((ok) => { pass = ok; })]);
  pass = null;
  if (id !== run) throw new Error('restarted');
}
function flash(v) { $('flash').animate([{ opacity: v }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }); }
function firework(x = W * (0.12 + Math.random() * 0.76), y = H * (0.1 + Math.random() * 0.42), quick = 0.8) {
  sound.whoosh(quick * 0.9);
  fx.rocket(W * (0.3 + Math.random() * 0.4), H * 0.95, x, y, quick, () => {
    if (dear() && Math.random() < 0.45) fx.heart(x, y, 0.55 + Math.random() * 0.3);
    else fx.burst(x, y, { power: 0.55 + Math.random() * 0.4, n: 90, kind: ['peony', 'ring', 'willow'][(Math.random() * 3) | 0] });
    sound.boom(0.55);
  });
}
const mark = (name) => { body.classList.remove('embers', 'flame', 'show', 'wipe', 'sky', 'sun'); if (name) body.classList.add(...name.split(' ')); };

/** One touch on the embers: the camp wakes up, and sound is allowed from here on. */
function light() {
  if (stage !== 'embers') return;
  stage = 'flame'; mark('flame'); tint('night');
  hint(text.guide.flame);
  sound.startSound(); sound.ignite();
  if (fx) { fx.embers(50); fx.fire.power = 2.4; }
  navigator.vibrate?.(18);
  post('open', card);
}

async function show(from) {
  if (stage !== 'flame') return;
  stage = 'show';
  const id = ++run;
  if (!fx || calm) { dawn(id); return; }
  try {
    await document.fonts.load('100px Rakkas', card.name + '٢٠٢٦٧');
    mark('show');
    fx.ember = null;
    sound.whoosh(1.1);
    const cx = W / 2, cy = H * 0.36;
    fx.rocket(from.x, from.y, cx, cy, 0.95, null, true);
    await wait(0.95, id);
    flash(0.55); sound.boom(1.2); navigator.vibrate?.([20, 40, 60]);
    fx.burst(cx, cy, { n: 200, power: 1.15 });
    fx.form(yearPoints(LAST_YEAR, LIGHTS.old), { kick: 1.3, from: { x: cx, y: cy } });
    await wait(1.7, id);

    // The guest brushes the old year away.
    stage = 'wipe'; mark('show wipe'); hint(text.guide.wipe);
    await gate(9, id);
    stage = 'show'; mark('show');
    for (let i = 0; i < 14; i++) { fx.wipe(cx + (i / 13 - 0.5) * yearSize() * 2.4, cy, 8, -3, yearSize() * 0.7); await wait(0.02, id); }
    sound.whoosh(0.9);
    await wait(0.75, id);
    fx.form(yearPoints(THIS_YEAR, LIGHTS.year), { kick: 0.9 });
    flash(0.3); sound.boom(1);
    for (let i = 0; i < 5; i++) { await wait(0.42, id); firework(); }
    await wait(0.9, id);

    // The name, and one sentence only for its owner. Touches answer with fireworks.
    flash(0.35); sound.boom(1.3);
    if (dear()) fx.heart(cx, cy, 1.5); else fx.burst(cx, cy, { n: 170, power: 1.2, kind: 'ring' });
    fx.form(namePoints(), { kick: 1 });
    words($('whisper'), text.whisper, 0, 0.2);
    stage = 'sky'; mark('show sky'); hint(text.guide.sky);
    // What the name means appears under it.
    if (scene !== 'petals') fx.scene = { draw: nightScene(scene, { W, H }), t: 0, k: 1 };
    for (let i = 0; i < 2; i++) { await wait(0.8, id); firework(); }
    await wait(5.4 + text.whisper.split(' ').length * 0.22, id);
    firework(); await wait(0.6, id); firework(); await wait(1.4, id);

    // The guest lifts the sun.
    stage = 'sun'; mark('sun'); hint(text.guide.sun);
    await gate(10, id);
    dawn(id);
  } catch (e) { if (e.message !== 'restarted') { console.error(e); dawn(run); } }
}

async function dawn(id) {
  stage = 'dawn';
  mark(); body.classList.add('day');
  lift(1, false); tint('day');
  sound.setFire(0.1); sound.morning(true);
  try {
    if (fx && !calm) { fx.touch = null; await wait(1.5, id); settle(); await wait(1.5, id); } else await wait(0.4, id);
    body.classList.add('read');
    await wait(calm ? 1 : readTime, id);
    post('end', card);
    if (!document.querySelector('.balloon.opened')) say(text.guide.balloons);
    body.classList.add('end');
    stage = 'end';
  } catch { /* restarted */ }
}
/** How high the sun is, 0 to 1; everything on screen follows it. */
let height = 0;
function lift(p, dragging) {
  height = p;
  body.classList.toggle('dragging', dragging);
  root.setProperty('--sun', p.toFixed(3));
}
/** Browser bars follow the sky and the sand. Safari only looks again when the strips are new. */
const BARS = { dark: ['#02090d', '#030e13'], night: ['#03171d', '#061b21'], day: ['#4fb3b8', '#f0a874'] };
function tint(mode) {
  const [top, low] = BARS[mode];
  document.querySelector('meta[name=theme-color]').content = top;
  all('.edge').forEach((old) => {
    const el = old.cloneNode();
    el.style.backgroundColor = old.classList.contains('low') ? low : top;
    old.replaceWith(el);
  });
}
/** The letters leave the sky and land where the printed name appears. */
function settle() {
  const box = document.querySelector('#card .name');
  const range = document.createRange(); range.selectNodeContents(box);
  const r = range.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(box).fontSize);
  if (r.height > size * 1.8) return; // wraps on two lines: a plain fade reads better
  fx.form(sample((c) => { c.direction = 'rtl'; c.textAlign = 'center'; c.font = `${size}px Rakkas`; c.fillText(card.name, r.left + r.width / 2, r.top + r.height / 2); }, ['#ffd9a0', '#ffb08a'], budget() * 0.6, 2, 's'), { kick: 0.25 });
}
function restart() {
  run++; newVisit(); stage = 'embers'; called = false; pass = null; finger = null;
  clearTimeout(sayTimer);
  if (fx) { fx.clear(); fx.fire.power = 0.1; fx.stars = 0.3; }
  mark('embers'); body.classList.remove('day', 'read', 'end', 'wished', 'done');
  lift(0, false); tint('dark'); doorway();
  $('lanterns').replaceChildren(); $('whisper').replaceChildren();
  all('.balloon').forEach((o) => { o.setAttribute('aria-pressed', 'false'); o.classList.remove('opened'); });
  sound.setFire(0.12); sound.morning(false);
}

// ---- Fingers ---------------------------------------------------------------------------
let finger = null;
const spark = $('spark');
const point = (e) => ({ x: e.clientX, y: e.clientY });
const isControl = (e) => e.target.closest('nav, dialog, #choice, .balloon, #ending');
document.addEventListener('pointerdown', (e) => {
  if (isControl(e) || !e.isPrimary) return;
  const p = point(e);
  finger = { start: p, last: p, onFire: Boolean(e.target.closest('#spark')) };
  if (stage === 'flame' && finger.onFire && fx) fx.ember = { ...p };
  if (stage === 'sky' && fx) { fx.touch = p; firework(p.x, p.y, 0.45); }
});
document.addEventListener('pointermove', (e) => {
  if (!e.isPrimary) return;
  const p = point(e);
  if (stage === 'end' && !calm) { root.setProperty('--px', ((p.x / W - 0.5) * -2).toFixed(3)); }
  if (!finger || !fx) return;
  const dx = p.x - finger.last.x, dy = p.y - finger.last.y;
  if (stage === 'flame' && finger.onFire) fx.ember = { ...p };
  else if (stage === 'wipe') {
    // Fast swipes skip pixels: brush every step of the way.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 14));
    let gone = 0;
    for (let i = 1; i <= n; i++) gone = fx.wipe(finger.last.x + (dx * i) / n, finger.last.y + (dy * i) / n, dx, dy, yearSize() * 0.3);
    fx.dust(p.x, p.y, 2);
    if (Math.random() < 0.25) sound.brush();
    if (gone > 0.62) pass?.();
  } else if (stage === 'sky') fx.touch = p;
  else if (stage === 'sun') lift(Math.max(0, Math.min(1, (finger.start.y - p.y) / (H * 0.36))), true);
  else if (Math.hypot(dx, dy) > 3) fx.dust(p.x, p.y, 1, stage === 'end' ? 1 : 0);
  finger.last = p;
}, { passive: true });
function release(e) {
  if (!finger || !e.isPrimary) return;
  const f = finger; finger = null;
  const p = e.type === 'pointercancel' ? f.last : point(e);
  if (fx) fx.touch = null;
  if (stage === 'embers') { if (f.onFire) light(); }
  else if (stage === 'flame' && f.onFire) {
    // Lifted, flicked or simply tapped: every way leads to the sky.
    show(f.start.y - p.y > 24 ? p : { x: L.fire.x, y: L.fire.y - 10 });
  } else if (stage === 'sun') { if (height > 0.3) pass?.(); else lift(0, false); }
  else if (stage === 'end' && !calm && Math.hypot(p.x - f.start.x, p.y - f.start.y) < 12) { fx?.confetti(p.x, p.y); sound.boom(0.35); }
}
document.addEventListener('pointerup', release);
document.addEventListener('pointercancel', release);
// iPhone only allows sound once a finger lifts, so every lift tries again.
['touchend', 'click'].forEach((n) => document.addEventListener(n, () => sound.wake(), { passive: true }));
// Keyboard and screen readers: press once to light, once to launch; the rest moves by itself.
spark.addEventListener('click', (e) => { if (e.detail !== 0) return; if (stage === 'embers') light(); else show({ x: L.fire.x, y: L.fire.y - 10 }); });
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('dialog')) e.preventDefault(); });
$('mute').addEventListener('click', () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', String(on)); sound.setMuted(on); });
$('again').addEventListener('click', restart);
addEventListener('resize', resize);
addEventListener('hashchange', () => { $('own').value = ''; $('words').value = ''; fillCard(); restart(); W = 0; resize(); });
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
// Closing the notification screen does not always count as coming back to the page.
['focus', 'pageshow'].forEach((n) => addEventListener(n, () => sound.revive()));

// ---- The keepsake ------------------------------------------------------------------------
const memory = $('memory'), own = $('own');
let file = null, drawing = 0, pictureUrl = '';
async function redraw() {
  const n = ++drawing;
  $('save').disabled = true;
  try {
    const blob = await drawKeepsake({ name: card.name, text, wish: own.value, night: OWN_NIGHT.includes(scene) && scene });
    if (n !== drawing) return;
    file = new File([blob], '2027.jpg', { type: 'image/jpeg' });
    URL.revokeObjectURL(pictureUrl);
    pictureUrl = URL.createObjectURL(blob);
    $('picture').src = pictureUrl;
    $('save').disabled = false;
  } catch (e) { console.error(e); }
}
let typing;
own.addEventListener('input', () => { clearTimeout(typing); $('save').disabled = true; typing = setTimeout(redraw, 450); });
own.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); own.blur(); } });
$('keep').addEventListener('click', () => { memory.showModal(); redraw(); });
$('save').addEventListener('click', async () => {
  if (!file) return;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  Object.assign(document.createElement('a'), { href: pictureUrl, download: `تهنئة 2027 - ${card.name}.jpg` }).click();
});
$('close').addEventListener('click', () => memory.close());
memory.addEventListener('click', (e) => { if (e.target === memory) memory.close(); });
/** A written wish leaves the camp on a paper lantern. */
memory.addEventListener('close', () => {
  const t = own.value.trim();
  if (!t || memory.dataset.sent === t) return;
  memory.dataset.sent = t;
  sendLanterns();
});
function sendLanterns() {
  if (calm) return;
  $('lanterns').replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const d = document.createElement('div');
    d.style.cssText = `left:${i ? 8 + Math.random() * 84 : 50}%;--s:${i ? 0.45 + Math.random() * 0.35 : 1};--at:${i ? 0.6 + Math.random() * 2.6 : 0}s;--x:${(Math.random() - 0.5) * 70}px`;
    d.innerHTML = LANTERN;
    return d;
  }));
  sound.whoosh(1.2);
}

// ---- A reply, sent from the page itself ---------------------------------------------------
const reply = $('reply');
$('answer').addEventListener('click', () => { $('replyNote').textContent = ''; reply.showModal(); });
$('back').addEventListener('click', () => reply.close());
reply.addEventListener('click', (e) => { if (e.target === reply) reply.close(); });
reply.querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const said = $('words').value.trim();
  if (!said) { $('words').focus(); return; }
  if ($('send').disabled) return;
  $('send').disabled = true; $('send').textContent = 'يُرسل الآن';
  const ok = await post('reply', card, { text: said });
  $('send').disabled = false; $('send').textContent = 'أرسل الرد';
  if (!ok) { $('replyNote').textContent = text.guide.failed; return; }
  $('words').value = '';
  reply.close();
  sendLanterns();
  say(text.guide.arrived, true);
});

// ---- The opening time --------------------------------------------------------------------------
const preview = location.search === '?see'; // «شاهد» on the owner's pages never waits
let opens = preview ? 0 : null; // null: the answer has not arrived yet
const early = () => ['locked', 'choose', 'embers'].includes(stage);
/** Before the time the embers cannot be touched; when it comes they light up by themselves. */
function doorway() {
  if (!early()) return;
  // The choice of name does not wait for the answer, so no name shows before it is picked.
  const closed = opens > Date.now(), which = !closed && card.names.length > 1 && !called;
  const shut = !which && (opens === null || closed);
  stage = shut ? 'locked' : which ? 'choose' : 'embers';
  body.classList.toggle('locked', shut); body.classList.toggle('choose', which);
  $('tonight').textContent = which ? text.guide.which : text.guide.intro;
  hint(which ? text.guide.choose : !shut ? text.guide.ember : opens ? `${text.guide.locked} ${openingWords(opens)}` : '');
}
async function askOpening() {
  if (preview || !early()) return;
  const at = await openingTime();
  // Without an answer the card opens: a bad connection must not keep a guest out.
  if (at !== null) opens = at; else if (opens === null) opens = 0;
  doorway(); countdown();
}
setTimeout(() => { if (opens === null) { opens = 0; doorway(); countdown(); } }, 5000);
// The owner may move the time while someone is waiting.
setInterval(() => { if (stage === 'locked' && !document.hidden) askOpening(); }, 45000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && stage === 'locked') askOpening(); });

// ---- How long until 2027 --------------------------------------------------------------------
const NEW_YEAR = new Date(2027, 0, 1).getTime();
const digits = (n) => String(n).padStart(2, '0').replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const clock = (units) => units.map(([n, unit]) => `<span><b>${digits(Math.floor(n))}</b>${unit}</span>`).join('');
const parts = (left) => [[left / 86400, 'يوم'], [(left / 3600) % 24, 'ساعة'], [(left / 60) % 60, 'دقيقة'], [left % 60, 'ثانية']];
let shown = '';
function countdown() {
  if (stage === 'locked') doorway();
  if (stage === 'locked') {
    const wait = Math.ceil((opens - Date.now()) / 1000);
    const units = parts(wait);
    const soon = opens ? `<p>تفتح بعد</p>${clock(wait < 86400 ? units.slice(1) : units)}` : '';
    if (soon !== shown) $('count').innerHTML = shown = soon;
    return;
  }
  const left = Math.ceil((NEW_YEAR - Date.now()) / 1000);
  // The first week still says it has begun; after that the line has nothing to add.
  const next = left > 0
    ? clock(parts(left))
    : left > -7 * 86400 ? '<p>بدأت ٢٠٢٧</p>' : '';
  if (next !== shown) $('count').innerHTML = shown = next;
}
setInterval(countdown, 1000);

// ---- Frame loop ------------------------------------------------------------------------------
let last = 0;
const glow = $('glow'), ground = $('ground');
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
  last = now;
  if (!fx) return;
  const day = stage === 'dawn' || stage === 'end';
  const want = day ? 0 : early() ? 0.1 : fx.ember ? 0.45 : 1.05;
  const ease = 1 - Math.exp(-dt * 1.3);
  fx.fire.power += (want - fx.fire.power) * ease;
  fx.stars += ((day ? 0 : early() ? 0.3 : 1 - height) - fx.stars) * ease;
  if (body.classList.contains('read')) fx.swarmAlpha = Math.max(0, fx.swarmAlpha - dt * 1.1);
  if (fx.scene) { fx.scene.k = day ? Math.max(0, fx.scene.k - dt) : 1 - height; if (day && !fx.scene.k) fx.scene = null; }
  // The camera tilts up during the show, and the fire sinks with the ground.
  fx.fire.y = L.fire.y - 4 * L.prop + ground.getBoundingClientRect().top;
  moveMoon();
  fx.frame(dt);
  if (!day) glow.style.opacity = Math.min(1, (0.5 + Math.sin(now * 0.011) * 0.05 + Math.sin(now * 0.027) * 0.05) * Math.min(1.5, 0.12 + fx.fire.power) * (1 - height));
}

try { sessionStorage.removeItem('retry'); } catch { /* private mode */ }
makeBirds();
fillCard();
resize();
restart();
countdown();
askOpening();
document.fonts.load('100px Rakkas', card.name).then(() => { W = 0; resize(); });
requestAnimationFrame(frame);
