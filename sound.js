// Natural sounds only, made on the spot: fire, rockets, wind and morning birds. No music.
let ctx, out, noise, fireGain, muted = false, birds, watch, stuck = false, heard = -1, lastBoom = -9, fireLevel = 0.12;

export function startSound() {
  if (ctx) { wake(); return; }
  build();
}
function build() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  // Without this, an iPhone in silent mode plays nothing.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
  ctx = new AC();
  stuck = false; heard = -1;
  // A notification, a call or Siri can stop the sound while the page stays open.
  const mine = ctx;
  ctx.onstatechange = () => { if (mine === ctx && mine.state !== 'running') setTimeout(revive, 300); };
  // Many fireworks at once are held together, so a crowd of them is hardly louder than one.
  out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8;
  const hold = ctx.createDynamicsCompressor();
  hold.threshold.value = -20; hold.knee.value = 18; hold.ratio.value = 8; hold.attack.value = 0.004; hold.release.value = 0.22;
  const soft = ctx.createWaveShaper();
  soft.curve = Float32Array.from({ length: 1025 }, (_, n) => Math.tanh((n / 512 - 1) * 1.4) * 0.8);
  out.connect(hold).connect(soft).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const crackle = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const k = crackle.getChannelData(0);
  for (let i = 0; i < 90; i++) {
    const at = (Math.random() * (k.length - 900)) | 0;
    const amp = 0.15 + 0.45 * Math.random() ** 2;
    for (let j = 0; j < 800; j++) k[at + j] += (Math.random() * 2 - 1) * amp * Math.min(1, j / 40) * Math.exp(-j / 110);
  }
  fireGain = loop(crackle, 'bandpass', 950, fireLevel, 0.8);
  loop(noise, 'lowpass', 420, 0.05);
  // iPhone sometimes reports a running sound whose clock has stopped: watch the clock itself.
  clearInterval(watch);
  watch = setInterval(() => {
    if (document.hidden) { heard = -1; return; }
    if (ctx.currentTime === heard) { stuck = true; ctx.resume().catch(() => {}); }
    heard = ctx.currentTime;
  }, 900);
}
/** Tries to bring the sound back at once; the next touch starts it afresh, whatever the phone reports. */
export function revive() {
  if (!ctx || document.hidden) return;
  if (ctx.state !== 'running') { stuck = true; ctx.resume().catch(() => {}); }
}
/** Runs whenever a finger lifts: the one moment an iPhone never refuses to start sound. */
export function wake() {
  if (!ctx) return;
  if (stuck) { const old = ctx; old.onstatechange = null; build(); old.close().catch(() => {}); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
function loop(buffer, type, freq, vol, q = 0.7) {
  const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start();
  return g;
}
function hit(type, f0, f1, dur, vol, attack = 0.02, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = type === 'bandpass' ? 1.2 : 0.5;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur);
}
export const whoosh = (dur = 1) => hit('bandpass', 350, 1300, dur, 0.12, dur * 0.7);
/** A firework heard from across the desert: a round thump, then a faint patter. */
export function boom(size = 1) {
  if (!ctx) return;
  // Close bursts blend into the one before instead of piling up.
  const near = Math.min(1, 0.35 + (ctx.currentTime - lastBoom) * 1.6);
  lastBoom = ctx.currentTime;
  const v = Math.min(1.2, size) * near;
  hit('lowpass', 620, 130, 0.7 + 0.5 * size, 0.95 * v, 0.03);
  hit('bandpass', 1300, 700, 0.9, 0.04 * v, 0.2, 0.15);
}
export const ignite = () => { hit('lowpass', 300, 1100, 1.2, 0.4, 0.3); setFire(0.4); };
export const brush = () => hit('bandpass', 2200, 1500, 0.26, 0.05, 0.08);
export const setFire = (v) => { fireLevel = v; fireGain?.gain.setTargetAtTime(v, ctx.currentTime, 0.4); };
export function chirp() {
  if (!ctx) return;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  const t0 = ctx.currentTime; const f = 2300 + Math.random() * 1500;
  g.gain.value = 0; o.connect(g).connect(out);
  const n = 2 + ((Math.random() * 4) | 0);
  for (let i = 0; i < n; i++) {
    const t = t0 + i * 0.13;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.95, t + 0.1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.1);
  }
  o.start(t0); o.stop(t0 + n * 0.13 + 0.1);
}
export function morning(on) {
  clearInterval(birds);
  if (on) birds = setInterval(() => !document.hidden && Math.random() < 0.6 && chirp(), 1500);
}
export function setMuted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.05); }
export const pause = (v) => { if (!ctx) return; if (v) { stuck = true; ctx.suspend().catch(() => {}); } else revive(); };
