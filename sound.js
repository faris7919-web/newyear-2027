// Natural sounds only, made on the spot: fire, rockets, wind and morning birds. No music.
let ctx, out, noise, fireGain, muted = false, birds, stuck = false, fireLevel = 0.06;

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
  stuck = false;
  // A notification, a call or Siri can stop the sound while the page stays open.
  const mine = ctx;
  ctx.onstatechange = () => { if (mine === ctx && mine.state !== 'running') setTimeout(revive, 300); };
  out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const crackle = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const k = crackle.getChannelData(0);
  for (let i = 0; i < 70; i++) {
    const at = (Math.random() * (k.length - 900)) | 0;
    const amp = Math.random() ** 2;
    for (let j = 0; j < 800; j++) k[at + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / 90);
  }
  fireGain = loop(crackle, 'highpass', 900, fireLevel);
  loop(noise, 'lowpass', 260, 0.05);
}
/** Brings the sound back after an interruption, and notices when it did not come back. */
export function revive() {
  if (!ctx || document.hidden) return;
  const c = ctx, t = c.currentTime;
  if (c.state !== 'running') c.resume().catch(() => {});
  setTimeout(() => { if (c === ctx && !document.hidden) stuck = c.state !== 'running' || c.currentTime === t; }, 600);
}
/** Runs on every touch: iPhone may refuse to resume, or to start again, without one. */
export function wake() {
  if (!ctx) return;
  if (stuck) { const old = ctx; build(); old.close().catch(() => {}); }
  if (ctx.state !== 'running') revive();
}
function loop(buffer, type, freq, vol) {
  const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start();
  return g;
}
function hit(type, f0, f1, dur, vol, attack = 0.005) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource(); s.buffer = noise;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = type === 'bandpass' ? 3 : 0.7;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur);
}
export const whoosh = (dur = 1) => hit('bandpass', 400, 2600, dur, 0.22, dur * 0.7);
export function boom(size = 1) {
  hit('lowpass', 900, 60, 0.9 * size, 0.7 * size);
  setTimeout(() => hit('highpass', 2500, 5000, 0.8, 0.05 * size, 0.1), 160);
}
export const ignite = () => { hit('lowpass', 300, 1500, 1.1, 0.5, 0.25); setFire(0.24); };
export const brush = () => hit('highpass', 3500, 7000, 0.22, 0.05, 0.05);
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
export const pause = (v) => { if (v) ctx?.suspend().catch(() => {}); else revive(); };
