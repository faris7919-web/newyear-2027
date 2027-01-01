// The keepsake: one picture with the guest's name, the letter and the wish they wrote.
// It is drawn on the guest's own device and never leaves it unless they share it.
import { SENDER } from './cards.js';
import { LANTERN, SKINS, balloonSvg } from './balloons.js';
import { paintMoon } from './moon.js';
import { paintSky, paintClouds, paintFar, paintNear, palms, paintPalm } from './scene.js';

const W = 540, H = 960, SCALE = 2;
let scenery, sceneryFor;

const image = (svg) => new Promise((ok) => {
  const i = new Image();
  i.onload = () => ok(i); i.onerror = () => ok(null);
  i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
});

/** The full moon with its real seas, behind the name. */
function placeMoon(c, x, y, R) {
  const halo = c.createRadialGradient(x, y, R * 0.9, x, y, R * 2.1);
  halo.addColorStop(0, 'rgba(255,240,205,.5)'); halo.addColorStop(1, 'rgba(255,240,205,0)');
  c.fillStyle = halo; c.fillRect(0, 0, W, H);
  c.drawImage(paintMoon(document.createElement('canvas'), R * SCALE * 2, { land: [248, 237, 214], deep: [158, 172, 172], relief: 0.6, edge: 0.22 }), x - R, y - R, R * 2, R * 2);
}

/** Lanterns gathered around the name. */
async function paintLanterns(c, x, y) {
  const halo = c.createRadialGradient(x, y, 0, x, y, 250);
  halo.addColorStop(0, 'rgba(255,170,84,.5)'); halo.addColorStop(1, 'rgba(255,170,84,0)');
  c.fillStyle = halo; c.fillRect(0, 0, W, H);
  const pic = await image(LANTERN);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2, px = x + Math.cos(a) * 196, py = y + Math.sin(a) * 104, w = 25 + (i % 3) * 3;
    const glow = c.createRadialGradient(px, py, 0, px, py, 46);
    glow.addColorStop(0, 'rgba(255,186,100,.55)'); glow.addColorStop(1, 'rgba(255,186,100,0)');
    c.fillStyle = glow; c.fillRect(px - 46, py - 46, 92, 92);
    if (pic) c.drawImage(pic, px - w / 2, py - w * 0.63, w, w * 1.267);
  }
}

const MOON = { y: 214, r: 132 };
async function paintScenery(labels, night) {
  const el = Object.assign(document.createElement('canvas'), { width: W * SCALE, height: H * SCALE });
  const c = el.getContext('2d');
  c.scale(SCALE, SCALE);
  paintSky(c, W, H, Boolean(night));
  if (night === 'maria') placeMoon(c, W / 2, MOON.y, MOON.r);
  else if (night) await paintLanterns(c, W / 2, MOON.y);
  else {
    const sun = c.createRadialGradient(W * 0.66, H * 0.545, 0, W * 0.66, H * 0.545, 210);
    [[0, '#fffef4'], [0.4, '#fff6d2'], [0.42, 'rgba(255,238,180,.62)'], [1, 'rgba(255,226,160,0)']].forEach(([o, k]) => sun.addColorStop(o, k));
    c.fillStyle = sun; c.fillRect(0, H * 0.25, W, H * 0.6);
    paintClouds(c, W, H);
  }
  const layer = (fn) => {
    const t = Object.assign(document.createElement('canvas'), { width: el.width, height: el.height });
    const k = t.getContext('2d'); k.scale(SCALE, SCALE); fn(k);
    c.drawImage(t, 0, 0, W, H);
  };
  layer((k) => paintFar(k, W, H, Boolean(night)));
  layer((k) => paintNear(k, W, H, Boolean(night)));
  palms(W, H).forEach((p, i) => paintPalm(c, i, p.x, p.y, p.H, p.lean, Boolean(night)));
  const pics = await Promise.all(SKINS.map((s) => image(balloonSvg(s))));
  [[11, 57, 0.92], [31, 62.5, 0.8], [50.5, 57.5, 1], [71, 62, 0.82], [89, 57, 0.95]].forEach(([x, y, k], i) => {
    const w = 104 * k;
    const left = (W * x) / 100 - w / 2, top = (H * y) / 100;
    if (pics[i]) c.drawImage(pics[i], left, top, w, w * 1.46);
    c.fillStyle = '#fff8e8'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = 'rtl';
    c.font = `${26 * k}px Rakkas`; c.fillText(labels[i], left + w / 2, top + w * 0.64);
  });
  return el;
}

/** Breaks a sentence into lines of similar length, so no word is left alone. */
function wrap(c, text, width) {
  const rows = greedy(c, text, width);
  if (rows.length < 2) return rows;
  let best = rows;
  for (let w = width * 0.95; w > width * 0.4; w -= width * 0.05) {
    const next = greedy(c, text, w);
    if (next.length > rows.length) break;
    best = next;
  }
  return best;
}
function greedy(c, text, width) {
  const lines = [];
  let line = '';
  text.split(' ').forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
  });
  return [...lines, line];
}

/** night: 'maria' puts the moon behind the name, 'haven' gathers lanterns around it. */
export async function drawKeepsake({ name, text, wish, night = '' }) {
  await Promise.all([document.fonts.load('40px Rakkas', name + SENDER), document.fonts.load('500 20px "Readex Pro"', text.lines.join('') + wish)]);
  const labels = text.wishes.map((w) => w.label);
  const key = `${night} ${labels}`;
  if (sceneryFor !== key) { scenery = await paintScenery(labels, night); sceneryFor = key; }
  const el = Object.assign(document.createElement('canvas'), { width: W * SCALE, height: H * SCALE });
  const c = el.getContext('2d');
  c.drawImage(scenery, 0, 0);
  c.scale(SCALE, SCALE);
  c.textAlign = 'center'; c.direction = 'rtl'; c.textBaseline = 'middle';
  c.strokeStyle = 'rgba(255,250,236,.85)'; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(16, 16, W - 32, H - 32, 22); c.stroke();

  const put = (t, y, font, color) => { c.font = font; c.fillStyle = color; c.fillText(t, W / 2, y); };
  const tone = night ? '#fff3dc' : '#0b3a41';
  put(text.greeting, night ? 52 : 74, '500 25px "Readex Pro"', tone);
  c.font = '100px Rakkas';
  c.textBaseline = 'alphabetic';
  const ink = c.measureText(name);
  const above = ink.actualBoundingBoxAscent / 100, below = ink.actualBoundingBoxDescent / 100;
  const size = night ? Math.min(150, (222 / ink.width) * 100) : Math.min(112, ((W - 90) / ink.width) * 100, 142 / (above + below));
  const nameY = night ? MOON.y + ((above - below) / 2) * size : 106 + above * size;
  put(name, nameY, `${size}px Rakkas`, night === 'haven' ? '#fff1d6' : '#b5322b');
  c.textBaseline = 'middle';

  // The letter takes whatever room is left above the balloons.
  let y = night ? MOON.y + MOON.r + 10 : nameY + below * size + 24;
  const room = H * 0.545 - y;
  let px = 22, rows;
  for (; px > 13; px -= 0.5) {
    c.font = `500 ${px}px "Readex Pro"`;
    rows = text.lines.map((l) => wrap(c, l, W - 84));
    if (rows.flat().length * px * 1.62 + rows.length * px * 0.4 + 46 <= room) break;
  }
  rows.forEach((group) => {
    group.forEach((l) => { y += px * 0.81; put(l, y, `500 ${px}px "Readex Pro"`, tone); y += px * 0.81; });
    y += px * 0.4;
  });
  put(SENDER, y + 20, '33px Rakkas', night ? '#ffd27a' : tone);

  // At the foot: the guest's own wish, or the last line of the letter.
  const own = wish.trim();
  c.font = '500 20px "Readex Pro"';
  const foot = wrap(c, own || text.last, W - 130).slice(0, 4);
  const h = foot.length * 31 + (own ? 62 : 34);
  const top = H - 40 - h;
  c.save();
  c.shadowColor = 'rgba(110,40,40,.28)'; c.shadowBlur = 16; c.shadowOffsetY = 5;
  c.fillStyle = '#fffaf0';
  c.beginPath(); c.roundRect(42, top, W - 84, h, 16); c.fill();
  c.restore();
  if (own) put('أمنيتي في ٢٠٢٧', top + 29, '25px Rakkas', '#b5322b');
  foot.forEach((l, i) => put(l, top + (own ? 60 : 32) + i * 31, '500 20px "Readex Pro"', '#5b2027'));
  return new Promise((ok, no) => el.toBlob((b) => (b ? ok(b) : no(new Error('no image'))), 'image/jpeg', 0.92));
}
