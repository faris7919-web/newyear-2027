// The owner's page: who opened a card, who finished it, and what they wrote back.
// The database refuses to answer any account but the owner's, whoever opens this page.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import { Timestamp, collection, deleteDoc, doc, getFirestore, limit, onSnapshot, orderBy, query, setDoc } from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
import { APP_ID, AUTH_DOMAIN, KEY, PROJECT } from '../project.js';
import { RELATIONS, cleanName, decodeCard, encodeCard } from '../cards.js';
import { dayAndTime, openingWords } from '../opening.js';
import { summary } from './summary.js';

const $ = (id) => document.getElementById(id);
const app = initializeApp({ apiKey: KEY, authDomain: AUTH_DOMAIN, projectId: PROJECT, appId: APP_ID });
const auth = getAuth(app), db = getFirestore(app);
const when = (d) => (d ? dayAndTime(d) : 'الآن');
const make = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
const digits = (n) => new Intl.NumberFormat('ar-u-nu-arab').format(n);

/** Which link it came from, with the relation it was made for. */
function from(link) {
  const p = make('p', 'when', `من رابط ${RELATIONS[decodeCard(link).relation]}: `);
  const a = Object.assign(make('a', '', `#${link}`), { href: `../?see#${link}`, dir: 'ltr' });
  p.append(a);
  return p;
}

let stop, stopTime;
onAuthStateChanged(auth, (user) => {
  stop?.(); stopTime?.(); stop = stopTime = null;
  $('enter').hidden = Boolean(user); $('inside').hidden = true;
  if (!user) { $('state').textContent = 'هذه الصفحة لفارس وحده.'; return; }
  $('state').textContent = 'لحظة، نفتح الردود.';
  stop = onSnapshot(query(collection(db, 'events'), orderBy('at', 'desc'), limit(3000)), (all) => {
    $('state').textContent = 'تتحدّث الصفحة وحدها كلما فتح أحد تهنئته أو كتب لك.';
    $('inside').hidden = false;
    stopTime ??= onSnapshot(OPENING, (d) => { opening = d.data()?.at?.toDate() || null; showOpening(); });
    draw(all.docs.map((d) => ({ id: d.id, ...d.data(), link: d.data().link.replace(/h$/, 'z'), at: d.data().at?.toDate() })));
  }, (e) => {
    $('state').textContent = e.code === 'permission-denied' ? 'هذا الحساب ليس حساب فارس. ادخل بالحساب الصحيح.' : 'لم تُفتح الردود. تأكد من الإنترنت ثم حدّث الصفحة.';
    if (e.code === 'permission-denied') $('enter').hidden = false;
  });
});
// ---- The opening time: his to set, change or remove -------------------------------------------
const OPENING = doc(db, 'settings', 'opening');
let opening = null;
const local = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function showOpening(note) {
  const shut = opening && opening > new Date();
  $('openState').textContent = note || (shut ? `مقفلة الآن، وتفتح للجميع ${openingWords(opening)}.` : 'مفتوحة الآن لأي أحد عنده الرابط.');
  $('openNow').hidden = !shut;
  if (shut && !note) $('at').value = local(opening);
}
async function save(work, failed) {
  try { await work(); } catch { showOpening(failed); }
}
const PICKS = [['الأربعاء ١١ الليل', new Date(2026, 11, 30, 23)], ['١٢ الليل، بداية الخميس', new Date(2026, 11, 31)]];
$('picks').replaceChildren(...PICKS.filter(([, d]) => d > new Date()).map(([label, d]) => {
  const b = Object.assign(make('button', '', label), { type: 'button' });
  b.addEventListener('click', () => { $('at').value = local(d); });
  return b;
}));
$('setTime').addEventListener('click', () => {
  const d = new Date($('at').value);
  if (Number.isNaN(d.getTime())) { showOpening('اختر اليوم والساعة أولًا.'); return; }
  if (d <= new Date()) { showOpening('هذا الوقت مضى. اختر وقتًا قادمًا.'); return; }
  save(() => setDoc(OPENING, { at: Timestamp.fromDate(d) }), 'لم يُحفظ الموعد. تأكد من الإنترنت ثم حاول مرة أخرى.');
});
$('openNow').addEventListener('click', () => {
  if (confirm('تفتح التهنئة الآن لكل من عنده الرابط.')) save(() => deleteDoc(OPENING), 'لم تُفتح. تأكد من الإنترنت ثم حاول مرة أخرى.');
});
setInterval(() => { if (opening && !$('openNow').hidden && opening <= new Date()) showOpening(); }, 5000);

$('enter').addEventListener('click', async () => {
  try { await signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' })); } catch (e) {
    if (!/closed|cancelled/.test(e.code)) $('state').textContent = `لم يكتمل الدخول (${e.code}).`;
  }
});
$('leave').addEventListener('click', () => signOut(auth));

function draw(events) {
  let list = [];
  try { list = JSON.parse(localStorage.getItem('newyear-2027')) || []; } catch { /* private mode */ }
  const { replies, people, finished, waiting } = summary(events, list.map((p) => ({ name: cleanName(p.name), link: encodeCard(p).split('.').slice(0, 2).join('.') })));
  $('sums').replaceChildren(...[[people.length, 'فتحوها'], [finished, 'أكملوها'], [replies.length, 'ردود']].map(([n, t]) => { const d = make('div', '', t); d.prepend(make('b', '', digits(n))); return d; }));
  $('replies').replaceChildren(...replies.map((r) => {
    const li = document.createElement('li');
    const del = make('button', '', 'احذف الرد');
    del.addEventListener('click', () => { if (confirm(`يُحذف رد ${r.name} نهائيًا، ولا يمكن استرجاعه.`)) deleteDoc(doc(db, 'events', r.id)); });
    li.append(make('strong', '', r.name), make('p', 'words', r.text), make('p', 'when', when(r.at)), from(r.link), del);
    return li;
  }));
  $('people').replaceChildren(...people.map((p) => {
    const li = document.createElement('li');
    const wipe = make('button', '', 'امسح الزيارات');
    wipe.addEventListener('click', () => {
      if (confirm(`تُمسح زيارات ${p.name} نهائيًا، كأن الرابط لم يُفتح. الردود لا تتأثر.`)) events.filter((e) => e.type !== 'reply' && e.link === p.link).forEach((e) => deleteDoc(doc(db, 'events', e.id)));
    });
    const times = p.visits === 1 ? 'فتحها مرة واحدة' : p.visits === 2 ? 'فتحها مرتين' : `فتحها ${digits(p.visits)} ${p.visits < 11 ? 'مرات' : 'مرة'}`;
    li.append(make('strong', '', p.name), make('p', 'when', `أول مرة: ${when(p.first)}`), make('p', 'when', `${p.finished ? 'أكملها إلى آخرها' : 'لم يكملها بعد'}، و${times}`), from(p.link), wipe);
    return li;
  }));
  $('noReplies').hidden = replies.length > 0;
  $('noPeople').hidden = people.length > 0;
  $('waitTitle').hidden = $('waiting').hidden = waiting.length === 0;
  $('waiting').textContent = waiting.join('، ');
}
