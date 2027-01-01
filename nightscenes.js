// What the night shows under a name, drawn from its meaning: a gazelle for ريما, a caravan
// for سالم, a tree in fruit for جنى. Every scene is points of light, like the rest of the sky.
import { inSea } from './moon.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rand = (a, b) => a + Math.random() * (b - a);
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp(v)) ** 3;
const TAU = Math.PI * 2;
const C = Object.fromEntries(Object.entries({ cream: '#fff1d6', gold: '#ffd27a', amber: '#ff9f45', aqua: '#8ff0e0', blue: '#9fd8ff', leaf: '#7fe39a', deep: '#3fae7a', rose: '#ff9fb0', white: '#f4fffb', wood: '#d8a878' }).map(([k, v]) => [k, hex(v)]));

const SOFT = -1, SOLID = 1; // a wide glow without a core, and a plain disc
/** A moving figure is a set of bones [x1,y1,x2,y2,width1,width2], filled, with lights that stay on their bone. */
function figure(pose, count) {
  const rest = pose(0);
  const area = rest.map(([a, b, c, d, w, v]) => Math.hypot(c - a, d - b) * 0.6 + (w + v) * 2.2 + 2);
  const sum = area.reduce((a, b) => a + b, 0);
  const dots = area.flatMap((a, b) => many(Math.max(4, Math.round((a / sum) * count)), () => ({ b, t: Math.random(), o: rand(-1, 1), s: rand(2.2, 3.7), p: rand(0, 6) })));
  return (put, x, y, size, dir, phase, color, k, time) => {
    const bones = pose(phase);
    const base = color.map((v) => v * 0.8);
    bones.forEach(([x1, y1, x2, y2, w1, w2]) => {
      const n = Math.max(3, Math.min(26, Math.ceil((Math.hypot(x2 - x1, y2 - y1) / Math.max(0.012, Math.min(w1, w2))) * 1.6)));
      for (let i = 0; i <= n; i++) { const q = i / n; put(x + (x1 + (x2 - x1) * q) * size * dir, y + (y1 + (y2 - y1) * q) * size, Math.max(1.8, (w1 + (w2 - w1) * q) * size * 2), base, k, SOLID); }
    });
    dots.forEach((d) => {
      const [x1, y1, x2, y2, w1, w2] = bones[d.b];
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const w = (w1 + (w2 - w1) * d.t) * d.o;
      const px = x1 + (x2 - x1) * d.t - ((y2 - y1) / len) * w;
      const py = y1 + (y2 - y1) * d.t + ((x2 - x1) / len) * w;
      put(x + px * size * dir, y + py * size, d.s, color, k * (0.7 + 0.3 * Math.sin(time * 4 + d.p)));
    });
  };
}
function leg(x, y, angle, bend, upper, lower, w) {
  const kx = x + Math.sin(angle) * upper, ky = y + Math.cos(angle) * upper;
  const a = angle - bend;
  return [[x, y, kx, ky, w, w * 0.45], [kx, ky, kx + Math.sin(a) * lower, ky + Math.cos(a) * lower, w * 0.4, w * 0.22]];
}
/** Units: body length is 1, feet touch y = 0. */
function gazelle(p) {
  const s = Math.sin(p), c = Math.cos(p);
  const up = -0.98 - Math.max(0, c) * 0.24, tilt = s * 0.07;
  const hip = [-0.42, up + tilt], sh = [0.4, up - tilt];
  const front = (q) => leg(sh[0], sh[1] + 0.1, 0.15 + Math.sin(p + q) * 0.85, Math.max(0, Math.cos(p + q)) * 1.1, 0.42, 0.44, 0.07);
  const back = (q) => leg(hip[0], hip[1] + 0.08, -0.12 - Math.sin(p + q) * 0.85, -0.35 + Math.max(0, Math.cos(p + q)) * 0.9, 0.44, 0.46, 0.1);
  const nx = sh[0] + 0.3, ny = sh[1] - 0.46;
  return [
    [hip[0] - 0.06, hip[1], 0, up + 0.02, 0.15, 0.125], [0, up + 0.02, sh[0] + 0.04, sh[1] + 0.02, 0.125, 0.175],
    [sh[0], sh[1] - 0.04, nx, ny, 0.12, 0.06], [nx - 0.04, ny, nx + 0.25, ny + 0.08, 0.07, 0.025],
    [nx - 0.02, ny - 0.04, nx - 0.15, ny - 0.28, 0.022, 0.016], [nx - 0.15, ny - 0.28, nx - 0.06, ny - 0.5, 0.016, 0.008],
    [nx - 0.05, ny, nx - 0.18, ny - 0.05, 0.03, 0.01], [hip[0] - 0.16, hip[1] - 0.06, hip[0] - 0.25, hip[1] + 0.08, 0.03, 0.01],
    ...front(0), ...front(0.5), ...back(0.3), ...back(0.8),
  ];
}
function camel(p) {
  const up = -1.12 + Math.sin(p * 2) * 0.012;
  const step = (x, q, f) => leg(x, up + 0.1, Math.sin(p + q) * 0.3, f * Math.max(0, Math.cos(p + q)) * 0.55, 0.52, 0.52, 0.085);
  const nod = Math.sin(p * 2) * 0.02;
  return [
    [-0.5, up + 0.02, 0.42, up, 0.2, 0.2], [-0.24, up - 0.12, -0.02, up - 0.4, 0.22, 0.05], [0.2, up - 0.12, -0.02, up - 0.4, 0.22, 0.05],
    [0.4, up + 0.02, 0.68, up + 0.06, 0.15, 0.1], [0.68, up + 0.06, 0.86, up - 0.42 + nod, 0.1, 0.06], [0.82, up - 0.44 + nod, 1.1, up - 0.38 + nod, 0.075, 0.045],
    [0.84, up - 0.48 + nod, 0.8, up - 0.56 + nod, 0.03, 0.01], [-0.64, up - 0.02, -0.72, up + 0.34, 0.03, 0.015],
    ...step(0.36, 0, 1), ...step(0.3, Math.PI, 1), ...step(-0.44, 0.7, 1), ...step(-0.5, Math.PI + 0.7, 1),
  ];
}
/** A filled triangle: bones from one corner to points along the opposite side. */
const fan = (ax, ay, bx, by, cx, cy, n, w = 0.03) => many(n, (i) => { const q = i / (n - 1); return [ax, ay, bx + (cx - bx) * q, by + (cy - by) * q, w * 0.7, w]; });
/** A soaring falcon seen from below; the pose is its heading. Wings span about 2. */
const falcon = (a) => {
  const lift = 1 + Math.sin(a * 5) * 0.05;
  const shape = [[-0.3, 0, 0.3, 0, 0.07, 0.1], [0.3, 0, 0.44, 0, 0.085, 0.03], ...fan(-0.24, 0, -0.74, 0.13, -0.74, -0.13, 5, 0.035)];
  // Each wing is filled from its front edge to its back edge.
  const lead = [[0.2, 0.05], [0.25, 0.4], [0.02, 0.76], [-0.36, 1.04]], trail = [[-0.17, 0.05], [-0.13, 0.4], [-0.2, 0.7], [-0.38, 1.04]];
  const along = (edge, q) => { const at = Math.min(2, Math.floor(q * 3)), u = q * 3 - at; return [0, 1].map((k) => edge[at][k] + (edge[at + 1][k] - edge[at][k]) * u); };
  [1, -1].forEach((m) => many(22, (i) => { const q = i / 21, [x1, y1] = along(lead, q), [x2, y2] = along(trail, q); shape.push([x1, y1 * m * lift, x2, y2 * m * lift, 0.032, 0.026]); }));
  const c = Math.cos(a), n = Math.sin(a);
  return shape.map(([x1, y1, x2, y2, w, v]) => [x1 * c - y1 * n, (x1 * n + y1 * c) * 0.72, x2 * c - y2 * n, (x2 * n + y2 * c) * 0.72, w, v]);
};
const dove = (p) => {
  const f = Math.sin(p), wing = (x, z) => { const ty = -0.62 * f * z - 0.1, tx = x - 0.16 - 0.1 * Math.cos(p); return [[x + 0.1, -0.03, x + 0.04, ty * 0.55, 0.05, 0.05], ...fan(x + 0.05, ty * 0.5, tx, ty, x - 0.26, ty * 0.12, 6, 0.045), ...fan(x + 0.08, -0.02, x + 0.04, ty * 0.5, x - 0.24, ty * 0.14, 5, 0.05)]; };
  return [[-0.2, 0.01, 0.16, 0, 0.07, 0.1], [0.16, 0, 0.32, -0.05, 0.085, 0.055], [0.32, -0.05, 0.42, -0.03, 0.045, 0.01], ...fan(-0.18, 0.01, -0.52, -0.05, -0.5, 0.11, 5, 0.026), ...wing(0.1, 0.8), ...wing(0.02, 1)];
};
const dhow = () => [
  ...many(7, (i) => { const q = i / 6; return [-0.62 + q * 0.16, -0.24 + q * 0.2, 0.6 - q * 0.22, -0.24 + q * 0.2, 0.026, 0.026]; }),
  [0.56, -0.22, 0.92, -0.42, 0.035, 0.012], [-0.62, -0.24, -0.74, -0.38, 0.035, 0.02], [0.06, -0.24, 0.02, -1.12, 0.016, 0.012],
  [-0.4, -0.5, 0.34, -1.42, 0.012, 0.012], ...fan(0.34, -1.4, -0.38, -0.5, 0.44, -0.36, 20, 0.024), ...fan(-0.38, -0.32, -0.62, -0.42, -0.36, -0.86, 8, 0.022),
];

/** Branches that climb both edges of the screen and open their leaves, then flowers or fruit. */
function branches({ W, H }, fruit) {
  const wide = W > H, reach = wide ? Math.min(W * 0.13, H * 0.24) : W * 0.15;
  const wood = [], leaves = [], ends = [];
  [0, 1].forEach((side) => {
    const X = (d) => (side ? W - d : d);
    const at = (q) => [6 + Math.sin(q * 7 + side) * reach * 0.22 + reach * 0.2 * q, H * (1.02 - q * 0.94)];
    many(420, (i) => { const q = i / 420; const [x, y] = at(q); wood.push({ x: X(x), y, q, s: 5.4 - q * 3 }); });
    many(13, (i) => {
      const q = 0.1 + i * 0.066; const [x, y] = at(q);
      const len = reach * rand(0.55, 0.95) * (y < H * 0.44 && !wide ? 0.55 : 1), a = rand(0.25, 0.75);
      many(26, (j) => { const t = j / 26; wood.push({ x: X(x + Math.cos(a) * len * t), y: y - Math.sin(a) * len * t, q: q + t * 0.05, s: 2.8 }); });
      many(4, (j) => {
        const t = 0.3 + j * 0.23, up = j % 2 ? 1 : -1, lx = x + Math.cos(a) * len * t, ly = y - Math.sin(a) * len * t, b = a + up * 0.9;
        const c = Math.random() < 0.35 ? C.leaf : C.deep, p = rand(0, 6), L = rand(13, 19); many(9, (m) => { const u = (m + 0.5) / 9; leaves.push({ x: X(lx + Math.cos(b) * L * u), y: ly - Math.sin(b) * L * u, s: 1.5 + Math.sin(Math.PI * u ** 0.8) * 5.6, q: q + 0.06, p, c }); });
      });
      if (i % 2 === side || i % 3 === 0) ends.push({ x: X(x + Math.cos(a) * len), y: y - Math.sin(a) * len, q: q + 0.12, p: rand(0, 6), fall: fruit && i % 4 === 1 ? rand(6.5, 9) : 0 });
    });
  });
  return (put, t, k) => {
    const grown = t / 4.2;
    wood.forEach((d) => { if (grown > d.q) put(d.x, d.y, d.s * 0.62, C.wood, 0.8 * k, SOLID); });
    leaves.forEach((d) => { const o = ease((grown - d.q) * 6); if (o > 0) put(d.x + Math.sin(t * 1.4 + d.p) * 0.8, d.y, d.s * o, d.c, 0.9 * k, SOLID); });
    ends.forEach((d) => {
      const o = ease((t - 1.2 - d.q * 3.4) / 1.3); if (o <= 0) return;
      const drop = d.fall && t > d.fall ? Math.min(H - d.y - 12, (t - d.fall) ** 2 * 420) : 0;
      const beat = 0.85 + 0.15 * Math.sin(t * 2 + d.p);
      if (fruit) { put(d.x, d.y + 5 + drop, 46 * o, C.amber, 0.4 * k * beat); put(d.x, d.y + 5 + drop, 13 * o, C.gold, k, 1); put(d.x - 2, d.y + 3 + drop, 4 * o, C.white, 0.9 * k, 1); } else {
        many(6, (i) => { const a = (i / 6) * TAU + d.p; put(d.x + Math.cos(a) * 5.5 * o, d.y + Math.sin(a) * 5.5 * o, 7.5 * o, i % 2 ? C.rose : C.cream, 0.95 * k, 1); });
        put(d.x, d.y, 6 * o, C.gold, k, 1); put(d.x, d.y, 34 * o, C.rose, 0.3 * k * beat);
      }
    });
  };
}

const MAKE = {
  /** Light that spreads from the name in rays and rings. */
  light({ W, H }) {
    const R = Math.hypot(W, H) * 0.62, rays = many(30, (i) => ({ a: (i / 30) * TAU, w: rand(0.5, 1), p: rand(0, 6) }));
    return (put, t, k) => {
      const open = ease(t / 3.2), x = W / 2, y = H * 0.33;
      put(x, y, Math.max(W, H * 0.7) * 1.3 * open, C.gold, 0.5 * k, SOFT);
      rays.forEach((r) => {
        const a = r.a + t * 0.045, pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + r.p);
        for (let i = 5; i < 60; i++) { const q = i / 60; if (q > open) break; put(x + Math.cos(a) * R * q, y + Math.sin(a) * R * q, 22 + q * 60, i % 3 ? C.gold : C.cream, 0.17 * k * r.w * (1 - q * 0.85) * (0.3 + pulse * 0.7), SOFT); }
      });
      for (let n = 0; n < 3; n++) {
        const q = ((t / 4.5 + n / 3) % 1); if (t < n * 1.5 || q < 0.12) continue;
        for (let i = 0; i < 110; i++) { const a = (i / 110) * TAU; put(x + Math.cos(a) * R * q, y + Math.sin(a) * R * q, 5, C.cream, 0.5 * k * (1 - q) ** 1.5); }
      }
    };
  },
  life: (o) => branches(o, false),
  fruit: (o) => branches(o, true),
  /** A caravan that crosses the plain safely, every camel with its lamp. */
  caravan({ W, H }) {
    const size = Math.min(W * 0.115, H * 0.085, 82), draw = many(4, () => figure(camel, 230));
    const y = H * 0.915, gap = size * 2.35;
    return (put, t, k) => {
      const lead = -size + t * size * 0.95 + W * 0.42;
      draw.forEach((d, i) => {
        const x = lead - i * gap, p = t * 2.6 + i * 1.7;
        d(put, x, y, size, 1, p, i % 2 ? C.cream : C.gold, k * 0.9, t);
        const lx = x + size * 0.36, ly = y - size * 0.78 + Math.sin(p * 2) * 1.5;
        put(lx, ly, 86, C.amber, 0.8 * k, SOFT); put(lx, ly, 11, C.cream, k);
        put(lx, y + 3, 90, C.amber, 0.3 * k, SOFT);
      });
      for (let i = 0; i < 46; i++) { const x = lead - gap * 3 - size - i * 9; if (x > 0) put(x, y + 3 + Math.sin(i * 2.3) * 2, 3, C.gold, k * 0.5 * (1 - i / 46)); }
    };
  },
  /** Soft lights come down slowly and warm the ground where they land. */
  mercy({ W, H }) {
    const drops = many(W > 700 ? 130 : 80, () => ({ x: rand(0, W), v: rand(0.055, 0.12), o: rand(0, 1), s: rand(7, 20), p: rand(0, 6), y: rand(0.88, 0.99) }));
    return (put, t, k) => {
      put(W / 2, 0, Math.max(W * 1.4, 700), C.gold, 0.42 * k, SOFT);
      drops.forEach((d) => {
        const q = (t * d.v + d.o) % 1.25, y = Math.min(1, q) * H * d.y, x = d.x + Math.sin(t * 0.8 + d.p) * 9;
        if (t < 1.6 && y > (t / 1.6) * H) return;
        if (q < 1) { put(x, y, d.s, C.cream, 0.75 * k); put(x, y, d.s * 3.4, C.gold, 0.4 * k, SOFT); return; }
        const r = (q - 1) / 0.25;
        for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; put(x + Math.cos(a) * 26 * r, y + Math.sin(a) * 7 * r, 4, C.gold, 0.8 * k * (1 - r)); }
      });
    };
  },
  /** Bare sand turns into a wide green field, with fireflies over it. */
  meadow({ W, H }) {
    const n = Math.min(420, Math.round(W / 1.7));
    const blades = many(n, () => { const y = rand(0.87, 1.02) * H; return { x: rand(-5, W + 5), y, h: rand(16, 34) * (0.55 + (y / H - 0.86) * 5), p: rand(0, 1), c: Math.random() < 0.5 ? C.leaf : C.deep, f: Math.random() < 0.24 ? [C.rose, C.gold, C.white][(Math.random() * 3) | 0] : null }; }).sort((a, b) => a.y - b.y);
    const flies = many(26, () => ({ x: rand(0, W), y: rand(0.72, 0.95) * H, p: rand(0, 6), v: rand(0.5, 1.2) }));
    return (put, t, k) => {
      blades.forEach((b) => {
        const o = ease((t - 0.2 - (Math.abs(b.x - W / 2) / W) * 4.2) / 1.6); if (o <= 0) return;
        const sway = Math.sin(t * 1.5 + b.x * 0.018) * 0.2;
        for (let i = 0; i < 14; i++) { const q = i / 13; put(b.x + sway * b.h * q * q, b.y - b.h * o * q, 3.8 - q * 2.2, b.c, 0.9 * k, SOLID); }
        if (b.f && o > 0.8) { const x = b.x + sway * b.h, y = b.y - b.h * o; put(x, y, 7.5, b.f, k, 1); put(x, y, 2.6, C.amber, k, 1); }
      });
      const f = clamp((t - 2) / 2);
      flies.forEach((d) => { const g = 0.5 + 0.5 * Math.sin(t * 2 * d.v + d.p); put(d.x + Math.sin(t * 0.6 * d.v + d.p) * 34, d.y + Math.cos(t * 0.8 * d.v + d.p) * 16, 15, C.gold, f * g * 0.8 * k); });
    };
  },
  /** A gazelle crosses the plain, dust behind it. */
  gazelle({ W, H }) {
    const size = Math.min(W * 0.17, H * 0.1, 108), one = figure(gazelle, 520), two = figure(gazelle, 330);
    const y = H * 0.925, dust = [];
    return (put, t, k, dt) => {
      [[one, 0, 1, C.cream], [two, 1.5, 0.66, C.gold]].forEach(([d, late, z, c]) => {
        const q = t - 0.3 - late; if (q < 0) return;
        const span = W + size * 4, x = W + size * 1.4 - ((q * size * 2.35) % span), p = q * 7.4;
        const lift = Math.max(0, Math.cos(p)) * size * 0.14 * z, gy = y - (1 - z) * H * 0.05;
        d(put, x, gy - lift, size * z, -1, p, c, k, t);
        if (Math.random() < dt * 26) dust.push({ x: x + size * 0.4 * z, y: gy, t: 0, v: rand(8, 40), u: rand(-26, -6) });
      });
      for (let i = dust.length - 1; i >= 0; i--) { const s = dust[i]; s.t += dt; if (s.t > 1.3) { dust.splice(i, 1); continue; } put(s.x + s.v * s.t, s.y + s.u * s.t, 14 + s.t * 26, C.wood, 0.55 * k * (1 - s.t / 1.3), SOFT); }
    };
  },
  /** One bright star low over the desert. */
  star({ W, H }) {
    const x = W * (W > H ? 0.8 : 0.77), y = H * 0.505;
    return (put, t, k) => {
      const o = ease(t / 2.4) * (0.88 + 0.12 * Math.sin(t * 3.1)), R = Math.min(W * 0.2, 96) * o;
      put(x, y, 330 * o, C.blue, 0.55 * k, SOFT); put(x, y, 78 * o, C.white, 0.8 * k); put(x, y, 22 * o, C.white, k);
      for (let a = 0; a < 8; a++) { const len = a % 2 ? 0.42 : 1, g = (a / 8) * TAU; for (let i = 1; i < 20; i++) { const q = i / 20; put(x + Math.cos(g) * R * len * q, y + Math.sin(g) * R * len * q, 8 * (1 - q) + 1.4, C.white, 0.85 * k * (1 - q)); } }
    };
  },
  /** A handful of stars that stay together. */
  cluster({ W, H }) {
    const u = Math.min(W * 0.075, 34), cx = W * (W > H ? 0.8 : 0.74), cy = H * 0.505;
    const at = [[0, 0, 1], [-1.1, 0.35, 0.85], [-0.55, -0.7, 0.8], [0.7, -0.45, 0.75], [1.05, 0.5, 0.7], [-1.75, 0.95, 0.65], [0.25, 0.85, 0.6]];
    return (put, t, k) => at.forEach(([x, y, z], i) => {
      const o = ease((t - i * 0.32) / 1) * (0.8 + 0.2 * Math.sin(t * 2.4 + i)); if (o <= 0) return;
      const px = cx + x * u, py = cy + y * u; put(px, py, 70 * z * o, C.blue, 0.5 * k); put(px, py, 20 * z * o, C.white, k);
      for (let a = 0; a < 4; a++) for (let j = 1; j < 7; j++) put(px + Math.cos((a * TAU) / 4) * j * 3 * z, py + Math.sin((a * TAU) / 4) * j * 3 * z, 4 - j * 0.45, C.white, 0.7 * k * o);
    });
  },
  maria: fullMoon,
  haven: lanternRing,
  moon: (o) => moon(o, 0), crescent: (o) => moon(o, 1), halo: (o) => moon(o, 2),
  /** Rain on the desert. */
  rain({ W, H }) {
    const drops = many(W > 700 ? 200 : 120, () => ({ x: rand(-0.05, 1.05) * W, v: rand(0.85, 1.35), o: rand(0, 1), y: rand(0.87, 1), a: rand(0.35, 0.9) }));
    return (put, t, k) => drops.forEach((d) => {
      const q = (t * d.v + d.o) % 1.5, end = H * d.y, a = d.a * k * clamp(t / 1.5);
      if (q < 1) { const y = q * end, x = d.x - (q - 1) * H * 0.05; for (let i = 0; i < 9; i++) put(x + i * 0.3, y - i * 3.6, 4.6 - i * 0.35, C.blue, a * (1 - i / 9)); return; }
      const r = (q - 1) / 0.5; for (let i = 0; i < 18; i++) { const g = (i / 18) * TAU; put(d.x + Math.cos(g) * 19 * r, end + Math.sin(g) * 5.5 * r, 3.6, C.aqua, a * (1 - r)); }
    });
  },
  /** A falcon that soars in slow circles. */
  falcon({ W, H }) {
    const size = Math.min(W * 0.17, H * 0.11, 84), draw = figure(falcon, 260);
    return (put, t, k) => {
      const a = t * 0.75 - 2.2, x = W / 2 + Math.cos(a) * W * 0.32, y = H * 0.505 + Math.sin(a) * H * 0.035;
      draw(put, x, y, size * (1 + 0.14 * Math.sin(a)), 1, Math.atan2(Math.cos(a) * H * 0.035, -Math.sin(a) * W * 0.32), C.cream, k * clamp(t), t);
    };
  },
  /** Doves that cross together. */
  doves({ W, H }) {
    const size = Math.min(W * 0.15, 74), draw = many(5, () => figure(dove, 90));
    const off = [[0, 0], [-1.5, -0.7], [-1.7, 0.8], [-3.1, -0.2], [-3.5, 1.2]];
    return (put, t, k) => draw.forEach((d, i) => {
      const x = ((t * W * 0.15 + W * 0.45) % (W * 1.6)) + off[i][0] * size - size, y = H * 0.505 + off[i][1] * size * 0.62 + Math.sin(t * 1.3 + i) * 5;
      d(put, x, y, size, 1, t * 8.5 + i * 1.3, C.white, k, t);
    });
  },
  /** The sea reaches the camp; pearls rise from it, or a dhow comes home. */
  pearl: (o) => sea(o, false), harbour: (o) => sea(o, true),
  /** Embers climb from the camp fire to the name. */
  embers({ W, H }) {
    const dots = many(W > 700 ? 420 : 300, () => ({ x: rand(-1, 1), v: rand(0.1, 0.24), o: rand(0, 1), p: rand(0, 6), s: rand(6, 15) }));
    return (put, t, k) => {
      put(W / 2, H * 1.02, Math.max(W * 1.5, 620), C.amber, 0.75 * k * (0.88 + 0.12 * Math.sin(t * 9)), SOFT);
      dots.forEach((d) => { const q = (t * d.v + d.o) % 1; if (q > t * 0.45) return; const x = W / 2 + d.x * W * (0.08 + q * 0.44) + Math.sin(t * 1.6 + d.p + q * 5) * 15; put(x, H * (1.02 - q * 0.98), d.s * (1.3 - q * 0.5), q < 0.35 ? C.gold : C.amber, k * (1 - q) * (0.7 + 0.3 * Math.sin(t * 8 + d.p))); });
    };
  },
  /** First light behind the mountains. */
  daybreak({ W, H }) {
    const rays = many(17, (i) => ({ a: Math.PI * (1.04 + (i / 16) * 0.92), p: rand(0, 6) }));
    return (put, t, k) => {
      const o = ease(t / 5), x = W / 2, y = H * 0.83, R = Math.max(W * 0.7, H * 0.42);
      put(x, y, Math.max(W * 2.2, H * 1.1) * o, C.amber, 0.6 * k, SOFT); put(x, y, Math.max(W * 0.8, H * 0.36) * o, C.gold, 0.42 * k, SOFT);
      rays.forEach((r) => { for (let i = 4; i < 60; i++) { const q = i / 60; if (q > o) break; put(x + Math.cos(r.a) * R * q, y + Math.sin(r.a) * R * q, 20 + q * 70, C.gold, 0.13 * k * (1 - q) * (0.5 + 0.5 * Math.sin(t * 1.2 + r.p)), SOFT); } });
    };
  },
  /** For every other name: shooting stars that pass over it. */
  meteors({ W, H }) {
    const all = many(9, (i) => ({ at: 0.3 + i * 0.7 + rand(0, 0.4), x: rand(0.45, 1.15), y: rand(0.02, 0.4), z: rand(0.7, 1.25) }));
    return (put, t, k) => all.forEach((m) => {
      const q = (t - m.at) / 1.15; if (q < 0 || q > 1.3) return;
      const L = Math.max(W, H * 0.6) * 0.85 * m.z;
      for (let i = 0; i < 100; i++) { const u = q - i * 0.0045; if (u < 0) break; put(m.x * W - u * L, m.y * H + u * L * 0.42, (9 - i * 0.075) * m.z, i < 9 ? C.white : C.gold, k * Math.sin(Math.PI * clamp(q / 1.3)) * (1 - i / 100)); }
    });
  },
};
/** Where the full moon stands, and how far it has risen after t seconds (from behind the rocks). */
export function moonPlace({ W, H }, t = 99) {
  const R = Math.min(W * 0.43, H * 0.25);
  return { x: W / 2, y: H * 0.33 + (1 - ease(t / 4)) * H * 0.62, R };
}
/** The moon itself is a painting (moon.js); here its seas catch the light one after another. */
function fullMoon(size) {
  const { R } = moonPlace(size);
  const waves = many(1500, () => ({ u: rand(-0.95, 0.95), v: rand(-0.95, 0.95) })).filter(({ u, v }) => Math.hypot(u, v) < 0.93 && inSea(u, v))
    .map(({ u, v }) => ({ x: u * R, y: v * R, p: rand(0, TAU), s: rand(2.2, 4.4), at: 3.4 + (u + 1) * 1.4 }));
  return (put, t, k) => {
    const { x, y } = moonPlace(size, t);
    waves.forEach((w) => {
      const lit = clamp((t - w.at) / 1.2) * Math.max(0, Math.sin(w.x * 0.05 + w.y * 0.16 - t * 1.5 + w.p * 0.35)) ** 4;
      put(x + w.x + Math.sin(t * 0.8 + w.p) * 2, y + w.y, w.s, C.aqua, k * lit * 0.9);
    });
  };
}
/** Lanterns leave the camp one by one and gather around the name until nothing near it is dark. */
function lanternRing({ W, H }) {
  const cx = W / 2, cy = H * 0.33, rx = Math.min(W * 0.455, H * 0.52), ry = H * 0.205, s = Math.min(W * 0.05, H * 0.026, 24);
  // Above and below only: the sides belong to the name.
  const spots = [-90, -62, -118, 90, 62, 118, -35, -145, 35, 145].map((g) => (g / 360) * TAU);
  const thread = many(190, (i) => (i / 190) * TAU);
  const paper = [C.amber, hex('#ffbe6b'), C.gold];
  return (put, t, k) => {
    const home = clamp((t - 2.2) / 2.5);
    put(cx, cy, rx * 2.3, C.amber, 0.34 * k * home, SOFT);
    thread.forEach((g) => put(cx + Math.cos(g) * rx, cy + Math.sin(g) * ry, 3, C.gold, k * home * (0.28 + 0.5 * Math.max(0, Math.sin(g * 3 - t * 1.1)) ** 4)));
    spots.forEach((g, i) => {
      const o = ease((t - i * 0.26) / 2.6); if (o <= 0) return;
      const sway = Math.sin(t * 0.9 + i * 1.7), q = 1 - o;
      const x = cx + Math.cos(g) * rx + (W * 0.3 - cx - Math.cos(g) * rx) * q + sway * 3, y = cy + Math.sin(g) * ry + (H * 0.84 - cy - Math.sin(g) * ry) * q * q + Math.sin(t * 1.2 + i) * 3;
      const a = k * clamp(o * 3);
      put(x, y, s * 7.5, C.amber, a * (0.5 + 0.06 * Math.sin(t * 7 + i * 2)), SOFT);
      for (let j = 0; j < 9; j++) { const v = j / 8, w = s * (0.52 + v * 0.16); for (let n = -2; n <= 2; n++) put(x + (n / 2) * w, y + (v - 0.5) * s * 2, s * 0.5, paper[2 - Math.abs(n)], a, SOLID); }
      put(x, y + s * 0.55, s * 2.1, C.white, a * 0.75);
    });
  };
}
function moon({ W, H }, kind) {
  const x = W * (W > H ? 0.8 : 0.76), y = H * 0.505, R = Math.min(W * 0.1, H * 0.055, 52);
  const seas = [[-0.35, -0.3, 0.5], [0.25, -0.42, 0.34], [0.3, 0.12, 0.42], [-0.3, 0.38, 0.36], [0.05, 0.62, 0.22]];
  const dots = [];
  for (let a = -R; a <= R; a += 1.35) for (let b = -R; b <= R; b += 1.35) if (a * a + b * b < R * R && (kind !== 1 || (a - R * 0.42) ** 2 + (b + R * 0.14) ** 2 > (R * 0.86) ** 2)) dots.push({ x: a, y: b, c: C.cream.map((v) => v * (1 - seas.reduce((m, [x0, y0, z]) => m + Math.max(0, 1 - Math.hypot(a / R - x0, b / R - y0) / z), 0) * 0.2)) });
  return (put, t, k) => {
    const o = ease(t / 2.6), cy = y + (1 - o) * H * 0.07;
    put(x, cy, R * 8 * o, C.cream, 0.6 * k, SOFT);
    dots.forEach((d) => put(x + d.x, cy + d.y, 2.6, d.c, k * o, SOLID));
    if (kind === 2) for (let n = 0; n < 2; n++) for (let i = 0; i < 120; i++) { const a = (i / 120) * TAU + t * 0.1 * (n ? -1 : 1), r = R * (1.6 + n * 0.45) * o; put(x + Math.cos(a) * r, cy + Math.sin(a) * r, 3.4, n ? C.aqua : C.gold, 0.7 * k * (0.6 + 0.4 * Math.sin(a * 3 + t * 2))); }
  };
}
function sea({ W, H }, harbour) {
  const rows = 7, cols = Math.min(150, Math.round(W / 5)), ship = figure(dhow, 520), size = Math.min(W * 0.17, 92);
  const pearls = many(9, (i) => ({ x: (i + 0.5) / 9 + rand(-0.04, 0.04), o: rand(0, 1), v: rand(0.09, 0.15), s: rand(9, 17) }));
  const wave = (x, t, r) => Math.sin(x * 0.021 + t * 1.3 + r) * 4 + Math.sin(x * 0.043 - t * 0.9 + r * 2) * 2.4;
  return (put, t, k) => {
    const o = ease(t / 2.4);
    if (harbour) { const x = W + size - Math.min(W * 0.55 + size, t * W * 0.085 + W * 0.12), y = H * 0.89; ship(put, x, y + wave(x, t, 0), size, -1, 0, C.cream, k, t); put(x, y - size * 0.3, 130, C.amber, 0.55 * k, SOFT); }
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const x = (i + (r % 2) / 2) * (W / cols), y = H * (0.885 + r * 0.02) + (1 - o) * H * 0.14 + wave(x, t, r); put(x, y, 4.6 + r * 0.35, r % 3 ? C.aqua : C.blue, k * 0.62 * (0.55 + 0.45 * Math.sin(x * 0.05 + t * 2 + r * 1.7))); }
    if (!harbour) pearls.forEach((p) => { const q = (t * p.v + p.o) % 1; if (q > t * 0.3) return; const x = p.x * W + Math.sin(t + p.o * 9) * 8, y = H * (0.93 - q * 0.46), a = k * Math.sin(Math.PI * q); put(x, y, p.s * 4.4, C.white, 0.5 * a, SOFT); put(x, y, p.s, C.cream, a, 1); put(x - p.s * 0.16, y - p.s * 0.18, p.s * 0.3, C.white, a, 1); });
  };
}

/** draw(put, seconds, strength, dt) */
export const nightScene = (kind, size) => (MAKE[kind] || MAKE.meteors)(size);
