// Sends three things to the owner: the card was opened, it was finished, and a reply.
// The card says so on its first screen. No location, address or device details are recorded.
import { KEY, PROJECT } from './project.js';

const BASE = `projects/${PROJECT}/databases/(default)/documents`;
const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
const id = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => letters[b % 36]).join('');
let visit = id(12);
export const newVisit = () => { visit = id(12); };

/** The owner's own previews are not visits: his list of names lives in this same browser. */
function silent() {
  try {
    if (localStorage.getItem('newyear-test')) return false;
    if (JSON.parse(localStorage.getItem('newyear-2027'))?.length) return true;
  } catch { /* private mode */ }
  return /^(localhost|127\.|192\.168\.|10\.|\[)/.test(location.hostname);
}

/** Resolves to true only when the database has confirmed it. */
export async function post(type, card, extra = {}) {
  if (type !== 'reply' && silent()) return false;
  const link = location.hash.replace(/^#/, '').split('.').slice(0, 2).join('.').slice(0, 80);
  const fields = Object.fromEntries(Object.entries({ type, name: card.name, link, visit, ...extra }).filter(([, v]) => v).map(([k, v]) => [k, { stringValue: v }]));
  // The same document name on every try, so a repeat can never be counted twice.
  const body = JSON.stringify({ writes: [{ update: { name: `${BASE}/events/${id(20)}`, fields }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] });
  for (let tries = 0; tries < 3; tries++) {
    if (tries) await new Promise((ok) => { setTimeout(ok, tries * 1500); });
    try {
      const res = await fetch(`https://firestore.googleapis.com/v1/${BASE}:commit?key=${KEY}`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout?.(9000) });
      if (res.ok || res.status === 409) return true;
      if (res.status < 500 && res.status !== 429) return false;
    } catch { /* no connection: try again */ }
  }
  return false;
}
