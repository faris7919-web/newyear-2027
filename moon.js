// The full moon, painted at the screen's own resolution: seas and bright craters where they
// really lie on the near side, then relief, rays and the shade at the edge.

// The seas («maria»): [x, y, radius] with the moon's radius as 1, north up.
const SEAS = [[-0.28, -0.52, 0.33], [0.27, -0.45, 0.2], [0.46, -0.15, 0.25], [0.82, -0.28, 0.11], [0.76, 0.1, 0.17], [0.56, 0.27, 0.11], [-0.66, -0.16, 0.3], [-0.5, 0.1, 0.24], [-0.24, 0.34, 0.2], [-0.62, 0.41, 0.12], [0.05, -0.2, 0.1], [-0.05, -0.84, 0.1], [0.2, -0.82, 0.09]];
// Young craters that throw rays: [x, y, radius, rays, reach].
const RAYED = [[-0.14, 0.69, 0.034, 70, 1.25], [-0.34, -0.17, 0.028, 44, 0.34], [-0.6, -0.14, 0.014, 26, 0.24], [-0.67, -0.4, 0.014, 18, 0.16], [0.7, -0.27, 0.012, 16, 0.17], [0.64, 0.15, 0.013, 14, 0.15]];
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const q = clamp(v); return q * q * (3 - 2 * q); };
/** Neighbouring seas run into each other, as they do on the real moon. */
const water = (u, v) => SEAS.reduce((sum, [x, y, r]) => sum + Math.exp(-(((u - x) ** 2 + (v - y) ** 2) / (r * r))), 0);
export const inSea = (u, v) => water(u, v) > 0.6;

const canvas = (n) => Object.assign(document.createElement('canvas'), { width: n, height: n });
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** Soft noise in many sizes: small random pictures stretched over one another. */
function noise(n, rnd) {
  const el = canvas(n), c = el.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#808080'; c.fillRect(0, 0, n, n);
  c.imageSmoothingQuality = 'high';
  [7, 15, 31, 63, 127, 255, 511].filter((m) => m < n).forEach((m, i) => {
    const tile = canvas(m), k = tile.getContext('2d'), px = k.createImageData(m, m);
    for (let j = 0; j < px.data.length; j += 4) { px.data[j] = px.data[j + 1] = px.data[j + 2] = rnd() * 255; px.data[j + 3] = 255; }
    k.putImageData(px, 0, 0);
    c.globalAlpha = [0.9, 0.5, 0.42, 0.34, 0.27, 0.19, 0.12][i];
    c.drawImage(tile, 0, 0, n, n);
  });
  return c.getImageData(0, 0, n, n).data;
}

/** Paints the disc on el, n pixels wide. land and deep are [r, g, b]; relief is 0 to 1. */
export function paintMoon(el, n, { land, deep, relief = 1, edge = 0.5 }) {
  el.width = el.height = n;
  const c = el.getContext('2d'), rnd = seeded(2027), R = n / 2;
  const rough = noise(n, rnd), px = c.createImageData(n, n), d = px.data;
  // The seas change slowly, so they are measured on a coarse grid and read in between.
  const G = 96, grid = new Float32Array((G + 1) ** 2);
  for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) grid[j * (G + 1) + i] = water((i / G) * 2 - 1, (j / G) * 2 - 1);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1;
    if (u * u + v * v > 1.02) continue;
    const at = (j * n + i) * 4, gx = (i / n) * G, gy = (j / n) * G, x = gx | 0, y = gy | 0, fx = gx - x, fy = gy - y, o = y * (G + 1) + x;
    const w = (grid[o] * (1 - fx) + grid[o + 1] * fx) * (1 - fy) + (grid[o + G + 1] * (1 - fx) + grid[o + G + 2] * fx) * fy;
    const r = rough[at] / 255 - 0.5;
    // Deep in the middle, shallow and uneven near the shore.
    const sea = clamp(smooth((w + r * 0.9 - 0.3) / 0.34) * (0.56 + Math.min(0.42, w * 0.3) + r * 0.7));
    // Light falls from the upper left: a slope that faces it is brighter.
    const slope = i > 1 && j > 1 ? (rough[at] - rough[at - 8 - n * 8]) / 255 : 0;
    const light = 1 + r * 0.34 + slope * 1.1 * relief * (1 - sea * 0.6);
    for (let q = 0; q < 3; q++) d[at + q] = (land[q] + (deep[q] - land[q]) * sea) * light;
    d[at + 3] = 255;
  }
  c.putImageData(px, 0, 0);

  const ring = (x, y, r, k) => {
    const X = R + x * R, Y = R + y * R, r0 = r * R;
    if (r0 < 0.7) return;
    const floor = c.createRadialGradient(X + r0 * 0.25, Y + r0 * 0.25, 0, X, Y, r0);
    floor.addColorStop(0, `rgba(20,34,46,${0.05 * k})`); floor.addColorStop(0.75, `rgba(20,34,46,${0.3 * k})`); floor.addColorStop(1, 'rgba(20,34,46,0)');
    c.fillStyle = floor; c.beginPath(); c.arc(X, Y, r0, 0, 7); c.fill();
    c.lineWidth = Math.max(0.6, r0 * 0.16);
    c.strokeStyle = `rgba(255,255,250,${0.4 * k})`; c.beginPath(); c.arc(X, Y, r0, 0.1, 1.5); c.stroke();
    c.strokeStyle = `rgba(14,26,38,${0.34 * k})`; c.beginPath(); c.arc(X, Y, r0, Math.PI + 0.1, Math.PI + 1.5); c.stroke();
  };
  for (let i = 0; i < 900; i++) {
    const a = rnd() * 7, q = Math.sqrt(rnd()) * 0.98, x = Math.cos(a) * q, y = Math.sin(a) * q, r = 0.005 + 0.034 * rnd() ** 7;
    const calm = water(x, y) > 0.35;
    if (calm && rnd() < 0.8) continue;
    ring(x, y, r, (calm ? 0.5 : 0.85) * relief);
  }
  c.globalCompositeOperation = 'lighter';
  RAYED.forEach(([x, y, r, rays, reach]) => {
    const X = R + x * R, Y = R + y * R;
    for (let i = 0; i < rays; i++) {
      const a = rnd() * 7, len = R * reach * (0.25 + 0.75 * rnd() ** 1.6), w = R * r * (0.1 + rnd() * 0.3), from = R * r * 0.8;
      const g = c.createLinearGradient(X, Y, X + Math.cos(a) * len, Y + Math.sin(a) * len);
      const k = 0.05 + rnd() * 0.12; g.addColorStop(0, `rgba(235,240,240,${k})`); g.addColorStop(0.4, `rgba(235,240,240,${k * 0.5})`); g.addColorStop(1, 'rgba(235,240,240,0)');
      c.fillStyle = g; c.beginPath();
      c.moveTo(X + Math.cos(a) * from, Y + Math.sin(a) * from);
      c.lineTo(X + Math.cos(a) * len - Math.sin(a) * w, Y + Math.sin(a) * len + Math.cos(a) * w);
      c.lineTo(X + Math.cos(a) * len + Math.sin(a) * w, Y + Math.sin(a) * len - Math.cos(a) * w);
      c.fill();
    }
    const glow = c.createRadialGradient(X, Y, 0, X, Y, R * r * 3.4);
    glow.addColorStop(0, 'rgba(235,240,236,.26)'); glow.addColorStop(0.3, 'rgba(235,240,236,.13)'); glow.addColorStop(1, 'rgba(235,240,236,0)');
    c.fillStyle = glow; c.fillRect(X - R * r * 4, Y - R * r * 4, R * r * 8, R * r * 8);
  });
  c.globalCompositeOperation = 'source-over';
  RAYED.forEach(([x, y, r]) => ring(x, y, r, 0.9 * relief));

  // A ball, not a coin: darker towards the edge, most of all away from the light.
  const limb = c.createRadialGradient(R * 0.86, R * 0.84, R * 0.35, R, R, R);
  limb.addColorStop(0, 'rgba(8,24,36,0)'); limb.addColorStop(0.62, `rgba(8,24,36,${edge * 0.24})`); limb.addColorStop(1, `rgba(8,24,36,${edge})`);
  c.fillStyle = limb; c.fillRect(0, 0, n, n);
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = '#000';
  c.beginPath(); c.arc(R, R, R - 0.75, 0, 7); c.fill();
  c.globalCompositeOperation = 'source-over';
  return el;
}
