// When the cards open. The owner sets the time on his page; with no time set they are open.
import { KEY, PROJECT } from './project.js';

const URL_ = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/settings/opening?key=${KEY}`;

/** Milliseconds, 0 for open, or null when the answer did not arrive. */
export async function openingTime() {
  try {
    const res = await fetch(URL_, { cache: 'no-store', signal: AbortSignal.timeout?.(9000) });
    if (res.status === 404) return 0;
    if (!res.ok) return null;
    return Date.parse((await res.json()).fields?.at?.timestampValue) || 0;
  } catch { return null; }
}

export const dayAndTime = (d) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(d);
