import { FEMININE_FIRST, bothNames, cardText, RELATIONS, SITE_URL, cleanName, encodeCard, guessGender, guessRelation } from '../cards.js';
import { nameMeaning } from '../names.js';
import { openingTime } from '../opening.js';
import { message, messageText, openingLine } from './messages.js';

const KEY = 'newyear-2027';
const $ = (id) => document.getElementById(id);
const local = /^(localhost|127\.|192\.168\.|10\.|\[)/.test(location.hostname);
const here = new URL('../', location.href).href.split('#')[0];
const home = local ? SITE_URL : here;

let people = [];
try { people = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* start empty */ }
// Names saved while «حبيبة» was a choice.
people.forEach((p) => { if (p.relation === 'h') p.relation = 'z'; });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(people)); } catch { /* private mode */ } };

const link = (p, base = home) => `${base}#${encodeCard(p)}`;

// The opening time he saved on his page goes into every message.
let opens = null;
function showOpening() {
  const line = openingLine(opens);
  document.querySelectorAll('.opens').forEach((el) => { el.hidden = !line; el.textContent = line; });
  const a = Object.assign(document.createElement('a'), { href: '../replies/', textContent: line ? 'غيّر الموعد' : 'حدّد موعدًا' });
  $('when').replaceChildren(opens === null ? 'لم يصل موعد الفتح، فلن يظهر في الرسائل. تأكد من الإنترنت.' : line ? `${line}، وهذا السطر في كل رسالة. ` : 'التهنئة مفتوحة الآن بلا موعد. ', ...(opens === null ? [] : [a]));
}
async function askOpening() {
  if (document.hidden) return;
  const at = await openingTime();
  if (at !== null) opens = at;
  showOpening();
}
['focus', 'pageshow'].forEach((n) => addEventListener(n, askOpening));
document.addEventListener('visibilitychange', askOpening);
setInterval(askOpening, 30000);
askOpening();

let timer;
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(timer); timer = setTimeout(() => $('toast').classList.remove('on'), 1800); }
async function copy(t, done) {
  try { await navigator.clipboard.writeText(t); } catch {
    const a = Object.assign(document.createElement('textarea'), { value: t });
    document.body.append(a); a.select(); document.execCommand('copy'); a.remove();
  }
  toast(done);
}

function row(p) {
  const li = $('row').content.firstElementChild.cloneNode(true);
  const q = (s) => li.querySelector(s);
  q('.relation').append(...Object.entries(RELATIONS).map(([v, t]) => new Option(t, v)));
  q('.who').value = p.name; q('.gender').value = p.gender; q('.relation').value = p.relation; q('.custom').value = p.custom || '';
  q('details').open = !!p.custom;
  const sync = () => {
    q('.link').textContent = link(p).replace('https://', '');
    q('.sky').textContent = `في السماء: ${cardText({ ...p, name: bothNames(p.name)[0] || '' }).whisper}`;
    const meaning = nameMeaning(p.name);
    q('.meaning').textContent = meaning ? `معنى الاسم: ${meaning}` : 'لا توجد جملة خاصة بهذا الاسم، فتظهر الجملة العامة.';
    if (document.activeElement !== q('.text')) q('.text').value = messageText(p);
    q('.other').textContent = p.text ? 'ارجع إلى الرسالة الجاهزة' : 'رسالة أخرى';
    q('.see').href = link(p, `${here}?see`);
    li.classList.toggle('sent', !!p.sent);
    q('.send').textContent = p.sent ? 'أُرسلت' : 'أرسل';
    save();
  };
  q('.who').addEventListener('input', (e) => { p.name = e.target.value; if (!p.fixed) { p.gender = guessGender(p.name); q('.gender').value = p.gender; } sync(); });
  q('.who').addEventListener('blur', (e) => { if (!cleanName(p.name)) { p.name = 'صديقي'; e.target.value = p.name; sync(); } });
  q('.gender').addEventListener('change', (e) => { p.gender = e.target.value; p.fixed = true; sync(); });
  q('.relation').addEventListener('change', (e) => { p.relation = e.target.value; if (!p.fixed && FEMININE_FIRST.includes(p.relation)) { p.gender = 'f'; q('.gender').value = 'f'; } sync(); });
  q('.custom').addEventListener('input', (e) => { p.custom = e.target.value; sync(); });
  q('.text').addEventListener('input', (e) => { p.text = e.target.value; sync(); });
  q('.text').addEventListener('blur', sync);
  q('.other').addEventListener('click', () => { q('.text').blur(); if (p.text) p.text = ''; else p.turn = (p.turn || 0) + 1; sync(); });
  q('.del').addEventListener('click', () => { people = people.filter((x) => x !== p); save(); render(); });
  q('.copy').addEventListener('click', () => copy(message(p, home, opens), openingLine(opens) ? 'نُسخت الرسالة مع الموعد والرابط' : 'نُسخت الرسالة مع الرابط'));
  q('.send').addEventListener('click', async () => {
    if (navigator.share) {
      try { await navigator.share({ text: message(p, home, opens) }); } catch { return; }
    } else window.open(`https://wa.me/?text=${encodeURIComponent(message(p, home, opens))}`, '_blank', 'noopener');
    p.sent = true; sync();
  });
  sync();
  return li;
}

function render() {
  $('list').replaceChildren(...people.map(row));
  if (opens !== null) showOpening();
  $('empty').hidden = people.length > 0;
  $('bar').hidden = people.length === 0;
  const n = people.length;
  $('count').textContent = n === 1 ? 'اسم واحد' : n === 2 ? 'اسمان' : n <= 10 ? `${n} أسماء` : `${n} اسمًا`;
}

$('add').addEventListener('submit', (e) => {
  e.preventDefault();
  const fresh = $('names').value.split(/[\n،,]+/).map(cleanName).filter(Boolean);
  if (!fresh.length) { $('names').focus(); return; }
  const known = new Set(people.map((p) => p.name));
  const added = [...new Set(fresh)].filter((n) => !known.has(n)).map((name) => ({ name, gender: guessGender(name), relation: guessRelation(name), custom: '' }));
  people = [...added, ...people];
  $('names').value = '';
  save(); render();
  toast(added.length ? 'أضيفت الأسماء' : 'هذه الأسماء موجودة');
});
$('copyAll').addEventListener('click', () => copy(people.map((p) => `${cleanName(p.name)}: ${link(p)}`).join('\n'), 'نُسخت كل الروابط'));
render();
