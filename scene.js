// Paints the desert once for night and once for dawn. Nothing here runs per frame:
// the two versions are stacked and cross-faded, which keeps phones cool.

const NIGHT = {
  sky: [[0, '#03171d'], [0.38, '#07303a'], [0.62, '#125056'], [0.78, '#3d766c'], [1, '#8a8a6c']],
  far: ['#1c5557', '#124347'],
  rockTop: '#215457', rockBottom: '#0d3237', rockShade: 'rgba(2,20,26,.55)', rockLit: 'rgba(150,214,200,.30)',
  strata: 'rgba(3,24,30,.35)', haze: 'rgba(70,140,130,.28)',
  plain: ['#174549', '#0b2b31'], dune: ['#12383d', '#061b21'], ripple: 'rgba(120,190,180,.07)', duneEdge: 'rgba(140,205,195,.22)',
  palm: '#04161b', palmLit: '#0d3036', trunk: '#04161b',
  tent: '#081c21', tentStripe: '#b9b7a0', tentIn: '#f2a65a', tentInLow: '#a84a2c',
  shadow: 'rgba(1,10,14,.5)', metal: '#d89a4e', metalLit: '#ffe0a8', cup: '#f4ead2', stone: '#1b3b3f', stoneLit: '#e08a4c', log: '#3a1d14',
};
const DAWN = {
  sky: [[0, '#4fb3b8'], [0.3, '#8fd0c6'], [0.52, '#dfe7c9'], [0.66, '#ffdcae'], [0.8, '#ffb184'], [1, '#f58a6c']],
  far: ['#e79a86', '#d98274'],
  rockTop: '#e2805c', rockBottom: '#b9503f', rockShade: 'rgba(116,34,52,.42)', rockLit: 'rgba(255,226,170,.75)',
  strata: 'rgba(120,36,40,.20)', haze: 'rgba(255,208,160,.45)',
  plain: ['#f0a478', '#e08a66'], dune: ['#ffd29a', '#f0a874'], ripple: 'rgba(176,84,56,.13)', duneEdge: 'rgba(255,244,214,.9)',
  palm: '#1f5a4c', palmLit: '#5d9a62', trunk: '#7c4636',
  tent: '#33262b', tentStripe: '#fff3dc', tentIn: '#8c3a34', tentInLow: '#5b2529',
  shadow: 'rgba(140,58,56,.30)', metal: '#c9853a', metalLit: '#fff0c4', cup: '#fffaf0', stone: '#a86a56', stoneLit: '#ffe2b4', log: '#4a2a22',
};

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;

function gradient(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)));
  return g;
}

/** Smooth closed outline through points. */
function smooth(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const l = pts[pts.length - 1];
  c.lineTo(l[0], l[1]);
}

export function layout(w, h) {
  const wide = w > h;
  return {
    wide,
    horizon: h * 0.755,
    fire: { x: w / 2, y: h * (wide ? 0.865 : 0.862) },
    unit: Math.min(h * 0.21, w * (wide ? 0.24 : 0.46)),
    prop: Math.max(0.8, Math.min(1.5, Math.min(w / 420, h / 780) * (wide ? 1.6 : 1))),
  };
}

export function paintSky(c, w, h, night) {
  const T = night ? NIGHT : DAWN;
  const r = rng(7);
  const { horizon } = layout(w, h);
  c.fillStyle = gradient(c, 0, horizon + h * 0.03, T.sky);
  c.fillRect(0, 0, w, h);
  if (night) {
    // Milky Way: soft clouds, then dust along a diagonal.
    const L = Math.hypot(w, h);
    c.save();
    c.translate(w * 0.56, h * 0.3);
    c.rotate(-0.95);
    for (let i = 0; i < 60; i++) {
      const x = (r() - 0.5) * L;
      const y = (r() + r() - 1) * L * 0.07;
      const R = L * (0.05 + r() * 0.08);
      const g = c.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, r() < 0.3 ? 'rgba(255,190,150,.030)' : 'rgba(140,225,215,.034)');
      g.addColorStop(1, 'rgba(120,220,210,0)');
      c.fillStyle = g;
      c.fillRect(x - R, y - R, R * 2, R * 2);
    }
    for (let i = 0; i < 1500; i++) {
      const x = (r() - 0.5) * L;
      const y = (r() + r() + r() - 1.5) * L * 0.11;
      const s = r() < 0.05 ? 1.3 : 0.7;
      c.fillStyle = `rgba(226,250,244,${0.12 + r() * 0.45})`;
      c.fillRect(x, y, s, s);
    }
    c.restore();
  }
}

/** Thin dawn clouds, lit from below; painted alone so that they can drift. */
export function paintClouds(c, w, h) {
  const r = rng(7);
  for (let i = 0; i < 17; i++) {
    const y = h * (0.05 + 0.6 * r());
    const x = w * (0.08 + 0.84 * r());
    const len = Math.min(w / 1.3, h) * (0.32 + r() * 0.6);
    for (let k = 0; k < 9; k++) {
      const t = k / 8 - 0.5;
      const rx = len * (0.24 - Math.abs(t) * 0.2);
      const ry = h * 0.006 * (1.4 - Math.abs(t) * 1.6) * (0.7 + r());
      const cx = x + t * len;
      const cy = y + (r() - 0.5) * h * 0.012;
      c.fillStyle = 'rgba(255,250,236,.20)';
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,176,150,.10)';
      c.beginPath(); c.ellipse(cx, cy + ry * 0.7, rx * 0.86, ry * 0.5, 0, 0, TAU); c.fill();
    }
  }
}

/** Fills the current path as sandstone: strata, vertical flutes, shaded left, lit right. */
function sandstone(c, T, r, x0, x1, top, base, dir = 1) {
  const W = x1 - x0;
  const H = base - top;
  c.save();
  c.clip('evenodd');
  c.fillStyle = gradient(c, top, base, [T.rockTop, T.rockBottom]);
  c.fillRect(x0, top - 4, W, H + 8);
  for (let y = top; y < base; y += H * (0.03 + r() * 0.06)) {
    c.strokeStyle = T.strata;
    c.lineWidth = 0.6 + r() * H * 0.016;
    c.beginPath();
    const p = r() * 6;
    for (let x = x0; x <= x1; x += W / 24) c.lineTo(x, y + Math.sin(x * 0.03 + p) * H * 0.012 + Math.sin(x * 0.11 + p) * H * 0.006);
    c.stroke();
  }
  for (let i = 0; i < W / 9; i++) {
    const x = x0 + r() * W;
    const y = top + r() * H * 0.25;
    const len = H * (0.25 + r() * 0.6);
    const s = 1.5 + r() * W * 0.02;
    c.globalAlpha = 0.25 + r() * 0.4;
    c.fillStyle = T.rockShade;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * dir, y + len * 0.5, x, y + len); c.quadraticCurveTo(x + s * 0.2, y + len * 0.5, x, y); c.fill();
    c.globalAlpha *= 0.5;
    c.fillStyle = T.rockLit;
    c.beginPath(); c.moveTo(x + s, y); c.quadraticCurveTo(x + s * 1.7 * dir, y + len * 0.5, x + s, y + len); c.quadraticCurveTo(x + s * 0.7, y + len * 0.5, x + s, y); c.fill();
  }
  c.globalAlpha = 1;
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(dir > 0 ? 0 : 1, T.rockShade);
  g.addColorStop(0.55, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x0, top - 4, W, H + 8);
  c.restore();
}

function mesa(c, T, r, x, base, W, H) {
  const pts = [[x - W * 0.66, base], [x - W * 0.52, base - H * 0.16], [x - W * 0.44, base - H * 0.3]];
  pts.push([x - W * 0.42, base - H * 0.78]);
  const n = 7;
  for (let i = 0; i <= n; i++) pts.push([x - W * 0.38 + (W * 0.76 * i) / n, base - H * (0.9 + r() * 0.1 + (i === 2 || i === 3 ? 0.06 : 0))]);
  pts.push([x + W * 0.42, base - H * 0.74], [x + W * 0.45, base - H * 0.3], [x + W * 0.55, base - H * 0.14], [x + W * 0.7, base]);
  smooth(c, pts);
  sandstone(c, T, r, x - W * 0.7, x + W * 0.72, base - H * 1.06, base);
  smooth(c, pts.slice(3, n + 6));
  c.strokeStyle = T.rockLit;
  c.lineWidth = Math.max(1, H * 0.012);
  c.stroke();
}

/** Elephant Rock of AlUla: a body, an arch, and a trunk that reaches the sand. */
function elephant(c, T, r, x, base, W, H) {
  const P = (a, b) => [x + a * W, base - b * H];
  const body = [P(0.0, 0), P(0.035, 0.2), P(0.02, 0.45), P(0.03, 0.66), P(0.1, 0.86), P(0.24, 0.97), P(0.38, 0.95), P(0.52, 1.02), P(0.7, 0.96), P(0.84, 0.84), P(0.93, 0.66), P(0.96, 0.42), P(1.02, 0.18), P(1.1, 0)];
  const arch = [P(0.17, -0.02), P(0.15, 0.2), P(0.155, 0.42), P(0.2, 0.6), P(0.3, 0.68), P(0.4, 0.6), P(0.455, 0.42), P(0.47, 0.2), P(0.52, -0.02)];
  const outline = new Path2D();
  const trace = (p, pts) => {
    p.moveTo(...pts[0]);
    for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    p.lineTo(...pts[pts.length - 1]);
    p.closePath();
  };
  trace(outline, body);
  trace(outline, arch);
  c.save();
  c.clip(outline, 'evenodd');
  c.beginPath(); c.rect(x - W, base - H * 1.2, W * 3, H * 1.3);
  sandstone(c, T, r, x - W * 0.02, x + W * 1.1, base - H * 1.04, base);
  c.restore();
  // Thickness of the arch: the inner wall that faces away from the light.
  c.save();
  c.clip(outline, 'evenodd');
  c.strokeStyle = T.rockShade;
  c.lineWidth = W * 0.05;
  smooth(c, arch); c.stroke();
  c.restore();
  c.strokeStyle = T.rockLit;
  c.lineWidth = Math.max(1, H * 0.013);
  smooth(c, body.slice(3, 13)); c.stroke();
}

export function paintFar(c, w, h, night) {
  const T = night ? NIGHT : DAWN;
  const { horizon, unit, wide } = layout(w, h);
  const r = rng(21);
  // Two pale ranges.
  T.far.forEach((color, k) => {
    c.fillStyle = color;
    c.globalAlpha = k ? 1 : 0.75;
    c.beginPath();
    c.moveTo(0, h);
    let x = -20;
    let y = horizon - unit * (0.42 - k * 0.12);
    c.lineTo(x, y);
    while (x < w + 40) {
      const run = unit * (0.16 + r() * 0.5);
      const ny = horizon - unit * (0.16 + r() * (0.5 - k * 0.2));
      c.bezierCurveTo(x + run * 0.1, y, x + run * 0.12, ny, x + run * 0.3, ny);
      c.lineTo(x + run, ny + unit * 0.01);
      x += run;
      y = ny;
    }
    c.lineTo(w + 40, h);
    c.fill();
  });
  c.globalAlpha = 1;
  const base = horizon + h * 0.012;
  if (wide) {
    mesa(c, T, r, w * 0.07, base, unit * 1.5, unit * 1.06);
    mesa(c, T, r, w * 0.27, base, unit * 0.8, unit * 0.62);
    elephant(c, T, r, w * 0.71, base, unit * 1.25, unit * 0.98);
    mesa(c, T, r, w * 0.965, base, unit * 0.9, unit * 0.74);
  } else {
    mesa(c, T, r, w * 0.09, base, unit * 0.95, unit * 0.86);
    mesa(c, T, r, w * 0.39, base, unit * 0.5, unit * 0.4);
    elephant(c, T, r, w * 0.57, base, unit * 0.86, unit * 0.72);
  }
  // Valley floor, with haze at the foot of the rocks.
  c.fillStyle = gradient(c, base, h, T.plain);
  c.beginPath();
  c.moveTo(0, base);
  c.quadraticCurveTo(w * 0.3, base - h * 0.012, w * 0.6, base);
  c.quadraticCurveTo(w * 0.8, base + h * 0.008, w, base - h * 0.004);
  c.lineTo(w, h); c.lineTo(0, h); c.fill();
  const haze = c.createLinearGradient(0, base - unit * 0.35, 0, base + h * 0.05);
  haze.addColorStop(0, 'rgba(0,0,0,0)');
  haze.addColorStop(0.65, T.haze);
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = haze;
  c.fillRect(0, base - unit * 0.35, w, unit * 0.35 + h * 0.05);
  c.restore();
  // A small oasis across the valley.
  const spots = wide ? [0.37, 0.4, 0.425, 0.6, 0.625] : [0.3, 0.345, 0.38, 0.6];
  spots.forEach((s) => palm(c, T, r, w * s, base + h * 0.02 + r() * h * 0.01, unit * (0.2 + r() * 0.1), 0.6, 9));
}

function palm(c, T, r, x, y, H, lean = 1, fronds = 15) {
  const tx = x + H * 0.12 * lean;
  const ty = y - H;
  c.strokeStyle = T.trunk;
  c.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = i / 12;
    const b = (i + 1) / 12;
    const px = (t) => x + (tx - x) * t * t;
    c.lineWidth = H * (0.052 - 0.02 * a);
    c.beginPath(); c.moveTo(px(a), y - H * a); c.lineTo(px(b), y - H * b); c.stroke();
  }
  for (let i = 0; i < fronds; i++) {
    const u = (i / (fronds - 1)) * 2 - 1; // -1 left … 1 right
    const a = -Math.PI / 2 + Math.sign(u || 1) * (0.22 + Math.abs(u) * 1.75) + (r() - 0.5) * 0.16;
    const L = H * (0.42 + r() * 0.14);
    const ex = tx + Math.cos(a) * L;
    const ey = ty + Math.sin(a) * L * 0.6 + L * (0.12 + Math.abs(Math.cos(a)) * 0.42);
    const mx = tx + Math.cos(a) * L * 0.5;
    const my = ty + Math.sin(a) * L * 0.95 - L * 0.08;
    c.strokeStyle = Math.cos(a) > 0.1 && i % 2 ? T.palmLit : T.palm;
    c.lineWidth = Math.max(0.6, H * 0.009);
    c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    const leaves = H > 60 ? 20 : 9;
    c.lineWidth = Math.max(0.5, H * 0.0075);
    c.beginPath();
    for (let k = 2; k <= leaves; k++) {
      const t = k / leaves;
      const qx = (1 - t) ** 2 * tx + 2 * (1 - t) * t * mx + t * t * ex;
      const qy = (1 - t) ** 2 * ty + 2 * (1 - t) * t * my + t * t * ey;
      const d = L * 0.2 * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.12));
      const s = Math.sign(Math.cos(a)) || 1;
      c.moveTo(qx, qy); c.lineTo(qx + s * d * 0.5, qy + d);
      c.moveTo(qx, qy); c.lineTo(qx + s * d * 0.9, qy + d * 0.25);
    }
    c.stroke();
  }
}

function tent(c, T, x, y, W) {
  const H = W * 0.36;
  const P = (a, b) => [x + a * W, y - b * H];
  c.fillStyle = T.shadow;
  c.beginPath(); c.moveTo(...P(-0.5, 0)); c.lineTo(...P(0.5, 0)); c.lineTo(...P(0.34, -0.3)); c.lineTo(...P(-0.78, -0.3)); c.fill();
  // Inside.
  c.fillStyle = gradient(c, y - H * 0.8, y, [T.tentInLow, T.tentIn]);
  c.beginPath(); c.moveTo(...P(-0.46, 0)); c.lineTo(...P(-0.42, 0.62)); c.lineTo(...P(0.42, 0.62)); c.lineTo(...P(0.46, 0)); c.fill();
  // Rug and cushions.
  c.fillStyle = '#9c2f33'; c.fillRect(x - W * 0.36, y - H * 0.13, W * 0.72, H * 0.13);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i % 2 ? '#f0d9a6' : '#c2433f';
    c.beginPath(); c.roundRect(x - W * 0.34 + i * W * 0.14, y - H * 0.34, W * 0.115, H * 0.22, 3); c.fill();
  }
  // Goat-hair roof: three poles, sagging between them.
  const roof = () => {
    c.beginPath();
    c.moveTo(...P(-0.62, 0.3));
    c.quadraticCurveTo(...P(-0.42, 0.62), ...P(-0.3, 1));
    c.quadraticCurveTo(...P(-0.15, 0.86), ...P(0, 1.08));
    c.quadraticCurveTo(...P(0.15, 0.86), ...P(0.3, 1));
    c.quadraticCurveTo(...P(0.42, 0.62), ...P(0.62, 0.3));
    c.quadraticCurveTo(...P(0.3, 0.46), ...P(0, 0.5));
    c.quadraticCurveTo(...P(-0.3, 0.46), ...P(-0.62, 0.3));
  };
  roof(); c.fillStyle = T.tent; c.fill();
  c.save(); roof(); c.clip();
  c.strokeStyle = T.tentStripe;
  [0.1, 0.24].forEach((d, i) => {
    c.globalAlpha = i ? 0.5 : 0.9;
    c.lineWidth = H * (i ? 0.03 : 0.055);
    c.beginPath(); c.moveTo(...P(-0.62, 0.3 + d * 0.5)); c.quadraticCurveTo(...P(0, 0.62 + d), ...P(0.62, 0.3 + d * 0.5)); c.stroke();
  });
  c.restore();
  // Fringe, poles and ropes.
  c.strokeStyle = T.tentStripe; c.lineWidth = 0.8; c.globalAlpha = 0.7;
  c.beginPath();
  for (let i = 0; i <= 26; i++) { const t = i / 26 - 0.5; const yy = 0.49 - 0.5 * t * t * 1.4; c.moveTo(...P(t * 1.1, yy)); c.lineTo(...P(t * 1.1, yy - 0.06)); }
  c.stroke(); c.globalAlpha = 1;
  c.strokeStyle = T.trunk; c.lineWidth = Math.max(1, W * 0.01);
  c.beginPath();
  [-0.44, 0, 0.44].forEach((a) => { c.moveTo(...P(a, 0)); c.lineTo(...P(a, a ? 0.46 : 0.5)); });
  c.stroke();
  c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(...P(-0.62, 0.3)); c.lineTo(...P(-0.82, -0.04)); c.moveTo(...P(0.62, 0.3)); c.lineTo(...P(0.82, -0.04)); c.stroke();
}

/** The Arabic coffee pot, with two cups: one for the sender, one for the guest. */
function coffee(c, T, x, y, s) {
  c.fillStyle = T.shadow;
  c.beginPath(); c.ellipse(x - s * 0.1, y, s * 1.5, s * 0.16, 0, 0, TAU); c.fill();
  const g = c.createLinearGradient(x - s * 0.5, 0, x + s * 0.5, 0);
  g.addColorStop(0, T.metalLit); g.addColorStop(0.35, T.metal); g.addColorStop(1, '#6b3a1c');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - s * 0.42, y);
  c.quadraticCurveTo(x - s * 0.56, y - s * 0.5, x - s * 0.17, y - s * 0.86);
  c.lineTo(x - s * 0.27, y - s * 1.28);
  c.quadraticCurveTo(x - s * 0.62, y - s * 1.3, x - s * 0.74, y - s * 1.06);
  c.quadraticCurveTo(x - s * 0.66, y - s * 1.46, x - s * 0.24, y - s * 1.44);
  c.quadraticCurveTo(x, y - s * 1.66, x + s * 0.24, y - s * 1.4);
  c.lineTo(x + s * 0.17, y - s * 0.86);
  c.quadraticCurveTo(x + s * 0.56, y - s * 0.5, x + s * 0.42, y);
  c.fill();
  c.beginPath(); c.arc(x, y - s * 1.7, s * 0.09, 0, TAU); c.fill();
  c.strokeStyle = T.metal; c.lineWidth = s * 0.11;
  c.beginPath(); c.moveTo(x + s * 0.2, y - s * 1.3); c.bezierCurveTo(x + s * 0.86, y - s * 1.4, x + s * 0.8, y - s * 0.5, x + s * 0.4, y - s * 0.36); c.stroke();
  [0.98, 1.5].forEach((d) => {
    c.fillStyle = T.cup;
    c.beginPath(); c.moveTo(x + s * (d - 0.2), y - s * 0.34); c.quadraticCurveTo(x + s * (d - 0.17), y, x + s * d, y); c.quadraticCurveTo(x + s * (d + 0.17), y, x + s * (d + 0.2), y - s * 0.34); c.fill();
    c.fillStyle = '#8a5a2c';
    c.beginPath(); c.ellipse(x + s * d, y - s * 0.34, s * 0.2, s * 0.055, 0, 0, TAU); c.fill();
  });
}

/** The two tall palms stand on their own, so that the wind can move them. */
export function palms(w, h) {
  const H = h * (w > h ? 0.3 : 0.2);
  return [{ x: w * 0.8, y: h * 0.836, H: H * 0.72, lean: -1 }, { x: w * 0.9, y: h * 0.852, H, lean: 1 }];
}
/** Draws palm number i with its foot at (x, y). */
export function paintPalm(c, i, x, y, H, lean, night) {
  palm(c, night ? NIGHT : DAWN, rng(40 + i), x, y, H, lean);
}

export function paintNear(c, w, h, night) {
  const T = night ? NIGHT : DAWN;
  const { fire, prop, wide } = layout(w, h);
  const r = rng(99);
  const top = (x) => h * 0.822 + Math.sin((x / w) * 3.3 + 0.5) * h * 0.013 - (x / w) * h * 0.012;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, top(x));
  c.lineTo(w, h);
  c.fillStyle = gradient(c, h * 0.81, h, T.dune);
  c.fill();
  c.strokeStyle = T.duneEdge; c.lineWidth = 1.4;
  c.beginPath(); for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, top(x) + 0.7); c.stroke();
  // Wind ripples.
  c.strokeStyle = T.ripple;
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const y = h * (0.835 + 0.165 * t * t + 0.012 * t);
    c.lineWidth = 1 + t * 3;
    c.beginPath();
    for (let x = -10; x <= w + 10; x += 10) c.lineTo(x, y + Math.sin(x * (0.022 - t * 0.008) + i * 1.7) * (2 + t * 5));
    c.stroke();
  }
  for (let i = 0; i < w * 2.2; i++) {
    c.fillStyle = r() < 0.5 ? T.ripple : 'rgba(255,255,255,.05)';
    c.fillRect(r() * w, h * (0.835 + r() * 0.165), 1.4, 1.4);
  }

  const tw = Math.min(w * (wide ? 0.22 : 0.4), 300);
  const tx = wide ? w * 0.24 : w * 0.16;
  tent(c, T, tx, h * 0.848, tw);
  palms(w, h).forEach(({ x, y, H }) => {
    c.fillStyle = T.shadow;
    c.beginPath(); c.ellipse(x - H * 0.18, y, H * 0.24, H * 0.022, 0, 0, TAU); c.fill();
  });

  // Fire pit: stones and crossed logs. The flame itself is alive and drawn elsewhere.
  const s = 13 * prop;
  c.fillStyle = T.shadow;
  c.beginPath(); c.ellipse(fire.x, fire.y + s * 0.4, s * 2.4, s * 0.6, 0, 0, TAU); c.fill();
  c.lineCap = 'round';
  c.strokeStyle = T.log; c.lineWidth = s * 0.42;
  c.beginPath();
  c.moveTo(fire.x - s * 1.2, fire.y + s * 0.15); c.lineTo(fire.x + s * 0.5, fire.y - s * 0.55);
  c.moveTo(fire.x + s * 1.2, fire.y + s * 0.15); c.lineTo(fire.x - s * 0.5, fire.y - s * 0.55);
  c.stroke();
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const x = fire.x + Math.cos(a) * s * 1.75;
    const y = fire.y + s * 0.18 + Math.sin(a) * s * 0.42;
    c.fillStyle = T.stone;
    c.beginPath(); c.ellipse(x, y, s * 0.36, s * 0.28, 0, 0, TAU); c.fill();
    c.fillStyle = T.stoneLit; c.globalAlpha = 0.65;
    c.beginPath(); c.ellipse(x + (fire.x - x) * 0.06, y - s * 0.12, s * 0.22, s * 0.1, 0, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  coffee(c, T, fire.x + s * 3.9, fire.y + s * 0.55, s * 1.05);
}
