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

const inArabic = (d, o) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', o).format(d);
/** Midnight carries the date it really falls on, and says the day is only starting, so nobody comes a day late. */
export function openingWords(at) {
  const d = new Date(at), h = d.getHours();
  const part = h === 0 || h >= 18 ? 'الليل' : h < 6 ? 'الفجر' : h < 12 ? 'الصباح' : h < 15 ? 'الظهر' : 'العصر';
  const digits = (n) => new Intl.NumberFormat('ar-u-nu-arab', { minimumIntegerDigits: n > 0 && n < 10 ? 2 : 1 }).format(n);
  const hour = new Intl.NumberFormat('ar-u-nu-arab').format(h % 12 || 12);
  const date = `${inArabic(d, { weekday: 'long' })} ${inArabic(d, { day: 'numeric' })} ${inArabic(d, { month: 'long' })}`;
  const time = `الساعة ${hour}${d.getMinutes() ? `:${digits(d.getMinutes())}` : ''} ${part}`;
  return h === 0 ? `${time}، مع بداية ${date}` : `${date} ${time}`;
}
