// Every moving light (stars, fire, rockets, the letters) is a point in one WebGL draw call.

const VS = `attribute vec2 p;attribute float s;attribute vec4 c;attribute float k;uniform vec2 r;uniform float d;varying vec4 v;varying float m;
void main(){gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0.,1.);gl_PointSize=max(1.,s*d);v=c;m=k;}`;
const FS = `precision mediump float;varying vec4 v;varying float m;
void main(){float e=length(gl_PointCoord-.5)*2.;
if(m>.5){float a=v.a*(1.-smoothstep(.8,1.,e));gl_FragColor=vec4(v.rgb*a,a);return;}
float g=max(0.,1.-e);if(m<-.5){float a=g*g*v.a;gl_FragColor=vec4(v.rgb*a,a*.35);return;}
float a=(g*g*.55+smoothstep(.42,.12,e))*v.a;vec3 o=min(vec3(1.),(v.rgb+smoothstep(.3,.0,e)*.35)*a);gl_FragColor=vec4(o,max(o.r,max(o.g,o.b))*.55);}`;
const STRIDE = 8;
const MAX = 24000;

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const PALETTE = ['#ff7a5c', '#ffd27a', '#6fe3d2', '#fff1d6', '#ff9fb0'].map(hex);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

export function createFx(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const buf = new Float32Array(MAX * STRIDE);
  let W = 1, H = 1, dpr = 1, count = 0, loc;

  function init() {
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([type, src]) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    [['p', 2, 0], ['s', 1, 2], ['c', 4, 3], ['k', 1, 7]].forEach(([n, size, off]) => {
      const a = gl.getAttribLocation(prog, n);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, size, gl.FLOAT, false, STRIDE * 4, off * 4);
    });
    loc = { r: gl.getUniformLocation(prog, 'r'), d: gl.getUniformLocation(prog, 'd') };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  init();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', init);

  const put = (x, y, s, c, a, solid = 0) => {
    if (count >= MAX || a <= 0.004) return;
    const i = count++ * STRIDE;
    buf[i] = x; buf[i + 1] = y; buf[i + 2] = s; buf[i + 3] = c[0]; buf[i + 4] = c[1]; buf[i + 5] = c[2]; buf[i + 6] = a; buf[i + 7] = solid;
  };

  const fx = {
    fire: { x: 0, y: 0, scale: 1, power: 1 },
    stars: 1,
    skyShift: 0,
    hide: null, // the moon stands in front of the stars: {x,y,r}
    swarmAlpha: 0,
    scene: null, // what the name means: {draw, t, k}
    ember: null, // the flame while a finger carries it: {x,y}
    touch: null, // a finger resting among the letters: {x,y}
  };
  let stars = [], flames = [], sparks = [], rockets = [], swarm = [], meteor = null, time = 0, next = 3, owed = 0;

  fx.resize = (w, h, ratio) => {
    W = w; H = h; dpr = ratio;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const n = Math.min(420, Math.round((w * h) / 1500));
    stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() ** 1.2 * h * 0.55, s: rand(1.6, 3.4) + (Math.random() < 0.06 ? 4 : 0), p: rand(0, 6), v: rand(0.6, 2.4), c: Math.random() < 0.2 ? hex('#ffd9b0') : hex('#dff8f2') }));
  };

  // ---- Fireworks
  const spark = (x, y, vx, vy, c, life, size, o = {}) => { if (sparks.length < 3200) sparks.push({ x, y, vx, vy, c, life, t: 0, size, drag: 1.6, g: 60, tail: 0.05, ...o }); };
  fx.burst = (x, y, { color = pick(PALETTE), n = 110, power = 1, kind = 'peony' } = {}) => {
    const v = Math.min(W, H) * 0.62 * power;
    const second = pick(PALETTE);
    spark(x, y, 0, 0, [1, 0.97, 0.9], 0.3, 110 * power, { g: 0, tail: 0 });
    for (let i = 0; i < n; i++) {
      const a = kind === 'ring' ? (i / n) * Math.PI * 2 : Math.random() * Math.PI * 2;
      const k = kind === 'ring' ? rand(0.92, 1) : Math.sqrt(1 - rand(-1, 1) ** 2) * rand(0.75, 1);
      const willow = kind === 'willow';
      spark(x, y, Math.cos(a) * v * k, Math.sin(a) * v * k * (kind === 'ring' ? 0.55 : 1), willow ? hex('#ffd08a') : i % 3 ? color : second, willow ? rand(1.8, 2.8) : rand(0.9, 1.7), rand(5, 8) * Math.sqrt(power), willow ? { drag: 2.1, g: 95, tail: 0.11 } : {});
    }
  };
  /** A heart that opens in the sky. */
  fx.heart = (x, y, size = 1, colors = ['#ff6f8c', '#ffc2cf']) => {
    const v = Math.min(W, H) * 0.036 * size;
    const cs = colors.map(hex);
    for (let i = 0; i < 150; i++) {
      const t = (i / 150) * Math.PI * 2;
      const k = i % 3 ? 1 : rand(0.3, 0.95);
      const hx = 16 * Math.sin(t) ** 3;
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      spark(x, y, hx * v * k, hy * v * k, cs[i % 2], rand(1.6, 2.3), rand(6, 9), { drag: 2.3, g: 14, tail: 0.02 });
    }
  };
  /** Dust that follows a finger. */
  fx.dust = (x, y, n = 2, solid = 0) => { for (let i = 0; i < n; i++) spark(x + rand(-6, 6), y + rand(-6, 6), rand(-30, 30), rand(-30, 30), solid ? hex('#fff6e0') : pick(PALETTE), rand(0.4, 1), rand(3, 6), { g: 40, tail: 0, solid }); };
  fx.confetti = (x, y, n = 60) => {
    const colors = ['#e4553f', '#0f7f80', '#fff6e0', '#f4a62a', '#d8476b'].map(hex);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = Math.min(W, H) * rand(0.15, 0.75);
      spark(x, y, Math.cos(a) * v, Math.sin(a) * v - 60, pick(colors), rand(1.3, 2.4), rand(4, 8), { solid: 1, drag: 2.4, g: 130, tail: 0 });
    }
  };
  fx.rocket = (x, y, tx, ty, dur, onEnd, big = false) => rockets.push({ x, y, x0: x, y0: y, tx, ty, dur, t: 0, onEnd, big, w: rand(0, 6) });
  fx.embers = (n) => { for (let i = 0; i < n; i++) spark(fx.fire.x + rand(-8, 8), fx.fire.y - 10, rand(-50, 50), rand(-260, -90), hex('#ffb054'), rand(0.7, 1.7), rand(2.5, 5), { g: -30, drag: 0.9 }); };

  // ---- Letters made of light
  /** points: [{x,y,c}] ; shared points keep their particle, so only what differs moves. */
  fx.form = (points, { kick = 1, from } = {}) => {
    const free = [];
    const taken = new Map();
    swarm.forEach((p) => { if (p.key && !taken.has(p.key)) taken.set(p.key, p); else free.push(p); });
    const nextSwarm = [];
    const homeless = [];
    points.forEach((q) => {
      const p = taken.get(q.key);
      if (p) { taken.delete(q.key); p.next = q.c; nextSwarm.push(p); } else homeless.push(q);
    });
    taken.forEach((p) => free.push(p));
    free.sort(() => Math.random() - 0.5);
    homeless.forEach((q) => {
      let p = free.pop();
      if (!p) {
        const o = from || (swarm.length ? pick(swarm) : { x: W / 2, y: H * 0.35 });
        p = { x: o.x, y: o.y, vx: 0, vy: 0, w: rand(0, 6), k: rand(14, 34), reach: rand(0.6, 1.15) };
      }
      const a = Math.random() * Math.PI * 2;
      const v = Math.min(W, H) * rand(0.2, 1.1) * kick;
      p.vx += Math.cos(a) * v; p.vy += Math.sin(a) * v;
      p.loose = false; p.fade = 1; p.tx = q.x; p.ty = q.y; p.c = q.c; p.next = null; p.s = q.s; p.key = q.key;
      nextSwarm.push(p);
    });
    free.forEach((p) => spark(p.x, p.y, rand(-120, 120), rand(-120, 80), p.c || PALETTE[1], rand(0.5, 1.2), 5));
    swarm = nextSwarm;
    fx.swarmAlpha = 1;
  };
  /** Brushes letters away along a finger's path; returns how much of them is gone. */
  fx.wipe = (x, y, dx, dy, R) => {
    let gone = 0;
    swarm.forEach((p) => {
      if (!p.loose && Math.hypot(p.x - x, p.y - y) < R * p.reach) {
        p.loose = true; p.fade = 1; p.key = null;
        p.vx = dx * rand(3, 9) + rand(-60, 60); p.vy = dy * rand(3, 9) + rand(-110, 20);
      }
      if (p.loose) gone++;
    });
    return swarm.length ? gone / swarm.length : 1;
  };
  fx.clear = () => { sparks = []; rockets = []; swarm = []; fx.ember = null; fx.touch = null; fx.scene = null; };

  const HOT = hex('#ffe2a0'), MID = hex('#ff9238'), LOW = hex('#e23c1c'), SMOKE = hex('#fff0e0');
  fx.frame = (dt) => {
    time += dt; count = 0;
    if (fx.stars > 0.01) {
      const h = fx.hide, clear = (x, y) => !h || (x - h.x) ** 2 + (y - h.y) ** 2 > h.r * h.r;
      stars.forEach((s) => { if (clear(s.x, s.y)) put(s.x, s.y + fx.skyShift, s.s, s.c, fx.stars * (0.45 + 0.4 * Math.sin(time * s.v + s.p))); });
      next -= dt;
      if (next < 0) { next = rand(4, 9); meteor = { x: rand(0.3, 1) * W, y: rand(0.04, 0.25) * H, t: 0 }; }
      if (meteor) {
        meteor.t += dt / 0.8;
        for (let i = 0; i < 26; i++) { const q = meteor.t - i * 0.012, x = meteor.x - q * W * 0.4, y = meteor.y + q * H * 0.12; if (clear(x, y)) put(x, y, 4 - i * 0.12, [0.9, 1, 0.97], fx.stars * Math.sin(Math.PI * Math.min(1, meteor.t)) * (1 - i / 26)); }
        if (meteor.t > 1) meteor = null;
      }
    }
    if (fx.scene) { fx.scene.t += dt; fx.scene.draw(put, fx.scene.t, fx.scene.k * Math.min(1, fx.scene.t / 0.8), dt); }
    // Fire
    const { x: fx0, y: fy0, scale, power } = fx.fire;
    if (power > 0.02) {
      owed += 105 * Math.min(1.6, power) * dt;
      for (; owed > 1; owed--) {
        flames.push({ x: rand(-1, 1) * 9 * scale, y: 0, vx: rand(-8, 8), vy: -rand(38, 78) * scale * (0.75 + power * 0.5), t: 0, life: rand(0.45, 0.95), s: rand(18, 30) * scale * (0.7 + power * 0.3), w: rand(0, 6) });
      }
      if (Math.random() < dt * 5 * power) spark(fx0 + rand(-6, 6), fy0 - 14 * scale, rand(-20, 20), rand(-130, -60), MID, rand(0.8, 1.8), rand(2, 3.6), { g: -20, drag: 0.7, tail: 0.02 });
    } else if (Math.random() < dt * 7) {
      flames.push({ smoke: 1, x: rand(-3, 3), y: -4, vx: rand(2, 9), vy: -rand(16, 26), t: 0, life: rand(2, 3.4), s: rand(10, 16) * scale, w: rand(0, 6) });
    }
    flames = flames.filter((f) => (f.t += dt) < f.life);
    flames.forEach((f) => {
      const q = f.t / f.life;
      f.x += (f.vx - (f.smoke ? 0 : f.x * 2.2)) * dt + Math.sin(time * 7 + f.w) * 12 * dt * scale; f.y += f.vy * dt;
      if (f.smoke) put(fx0 + f.x, fy0 + f.y, f.s * (1 + q * 2.4), SMOKE, 0.13 * Math.sin(Math.PI * q), 1);
      else put(fx0 + f.x, fy0 + f.y, f.s * (1 - q * 0.75), q < 0.25 ? HOT : q < 0.6 ? MID : LOW, 0.6 * (1 - q) * Math.min(1, power * 1.4));
    });
    // The flame in the guest's hand
    if (fx.ember) {
      const { x, y } = fx.ember;
      put(x, y, 74 + Math.sin(time * 22) * 8, MID, 0.75); put(x, y, 34, HOT, 1);
      for (let i = 0; i < 3; i++) spark(x + rand(-7, 7), y + rand(-4, 8), rand(-26, 26), rand(-10, 90), i ? MID : HOT, rand(0.35, 1), rand(3, 7), { tail: 0.02 });
    }
    // Rockets
    rockets = rockets.filter((r) => {
      r.t += dt / r.dur;
      const e = 1 - (1 - Math.min(1, r.t)) ** 2;
      r.x = r.x0 + (r.tx - r.x0) * e + Math.sin(r.t * 14 + r.w) * 3; r.y = r.y0 + (r.ty - r.y0) * e;
      put(r.x, r.y, r.big ? 26 : 15, HOT, 1);
      for (let i = 0; i < (r.big ? 5 : 2); i++) spark(r.x + rand(-2, 2), r.y + rand(0, 10), rand(-22, 22), rand(20, 120), i % 2 ? MID : HOT, rand(0.3, 0.9), rand(3, 6), { tail: 0.02 });
      if (r.t >= 1) { r.onEnd?.(r.tx, r.ty); return false; }
      return true;
    });
    // Sparks
    sparks = sparks.filter((s) => (s.t += dt) < s.life);
    sparks.forEach((s) => {
      const d = Math.exp(-s.drag * dt);
      s.vx *= d; s.vy = s.vy * d + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const q = 1 - s.t / s.life;
      const a = Math.min(1, q * 1.7) * (q < 0.35 && !s.solid ? 0.55 + 0.45 * Math.sin(time * 40 + s.x) : 1);
      put(s.x, s.y, s.size * (s.solid ? 1 : 0.5 + q * 0.5), s.c, a, s.solid);
      if (s.tail) for (let i = 1; i < 7; i++) put(s.x - s.vx * s.tail * i * 0.24, s.y - s.vy * s.tail * i * 0.24, s.size * (0.9 - i * 0.1), s.c, a * (0.62 - i * 0.09));
    });
    // Letters
    if (swarm.length && fx.swarmAlpha > 0.01) {
      swarm.forEach((p) => {
        if (p.next) p.c = p.c.map((v, i) => v + (p.next[i] - v) * Math.min(1, dt * 2.2));
        const c = 2 * Math.sqrt(p.k) * 0.62;
        if (p.loose) {
          p.fade -= dt * 0.75; p.vx *= Math.exp(-1.5 * dt); p.vy = p.vy * Math.exp(-1.5 * dt) + 120 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          put(p.x, p.y, p.s, p.c, Math.max(0, p.fade)); return;
        }
        if (fx.touch) {
          const ax = p.x - fx.touch.x; const ay = p.y - fx.touch.y; const d = Math.hypot(ax, ay) + 1; const R = 74;
          if (d < R) { const f = ((R - d) / R) * 5200 * dt / d; p.vx += ax * f; p.vy += ay * f; }
        }
        p.vx += ((p.tx - p.x) * p.k - p.vx * c) * dt; p.vy += ((p.ty - p.y) * p.k - p.vy * c) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        put(p.x + Math.sin(time * 1.7 + p.w) * 0.7, p.y + Math.cos(time * 1.3 + p.w) * 0.7, p.s, p.c, fx.swarmAlpha * (0.72 + 0.28 * Math.sin(time * 5 + p.w * 3)));
      });
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(loc.r, W, H); gl.uniform1f(loc.d, dpr);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, count * STRIDE));
    gl.drawArrays(gl.POINTS, 0, count);
  };
  return fx;
}
