import { nameGender, nameSentence } from './names.js';
// Everything personal about a card: who signs it, what it says, and how a name becomes a link.

export const SENDER = 'فارس';
// Where the site lives once published. Links made while running locally use this address.
export const SITE_URL = 'https://faris2027.web.app/';

export const RELATIONS = {
  f: 'صديق',
  o: 'صديق قديم',
  z: 'غالية',
  a: 'من الأهل',
  p: 'والد أو والدة',
  w: 'زميل عمل',
  g: 'معرفة',
};
/** Texts written for a woman first; choosing one switches the wording to feminine. */
export const FEMININE_FIRST = 'z';

// Each card speaks four times: a whisper at night, a letter at dawn, a wish in every
// balloon, and one last line. {male|female|group}
const LETTERS = {
  f: {
    whisper: 'لو كان للسماء أن تحفظ اسمًا واحدًا الليلة، لاخترتُ {اسمك|اسمك|اسمكم}.',
    lines: [
      'مرّت سنة بكل ما فيها، و{كنتَ|كنتِ|كنتم} فيها السند الذي لا يميل.',
      'شكرًا على ضحكة جاءت في وقتها، وعلى سؤال لم أطلبه.',
      'أتمنى أن {تعطيك|تعطيك|تعطيكم} ٢٠٢٧ بقدر ما {تعطي|تعطين|تعطون} من {حولك|حولك|حولكم}.',
    ],
    last: 'مهما تغيّرت السنوات، {مكانك|مكانك|مكانكم} عندي لا يتغيّر.',
  },
  // Fits a friend he still sees and one the years took away: no blame, no romance.
  o: {
    whisper: 'تمرّ السنوات، ويبقى {اسمك|اسمك|اسمكم} من أجمل ما فيها.',
    lines: [
      'من الأيام الأولى إلى اليوم، ما زلتُ أبتسم كلما تذكرتُ مواقفنا القديمة.',
      'قد تأخذنا الدنيا ويقلّ الكلام، لكن العِشرة الطيبة لا تُنسى.',
      'أتمنى {لك|لك|لكم} سنة جميلة، فيها من الضحك ما يشبه أيام زمان.',
    ],
    last: '{الصديق القديم لا يُعوَّض|الصديقة القديمة لا تُعوَّض|الأصدقاء القدامى لا يُعوَّضون}.',
  },
  z: {
    whisper: 'بعض الأسماء يبتسم القلب حين يسمعها، و{اسمك|اسمك|اسمكم} منها.',
    lines: [
      'الناس كثير، والغالون قليل، و{أنتَ|أنتِ|أنتم} من القليل الذي لا يتكرر.',
      'أكثر ما أقدّره {فيك أن قلبك طيب|فيكِ أن قلبك طيب|فيكم أن قلوبكم طيبة} في كل وقت، لا في المناسبات وحدها.',
      'أتمنى {لك سنة تعطيك مثل ما تعطي غيرك، وتفرح|لك سنة تعطيك مثل ما تعطين غيرك، وتفرحين|لكم سنة تعطيكم مثل ما تعطون غيركم، وتفرحون} فيها بكل ما {انتظرتَه|انتظرتِه|انتظرتموه}.',
    ],
    last: '{غلاك|غلاك|غلاكم} عندي لا يحتاج إلى مناسبة.',
  },
  a: {
    whisper: 'مهما ابتعدت الطرق، كلها تعود {إليك|إليك|إليكم}.',
    lines: [
      'كلما قلتُ «البيت»، رأيتُ {وجهك|وجهك|وجوهكم} قبل الباب.',
      'كبرت السنوات، وبقي في قلبي مكان لا يجلس فيه أحد {غيرك|غيرك|غيركم}.',
      'أتمنى {لك|لك|لكم} سنة دافئة، نجتمع فيها كثيرًا ولا ننتظر مناسبة.',
    ],
    last: 'أجمل ما ورثته من هذه الحياة أننا أهل.',
  },
  p: {
    whisper: 'قبل أن أعرف الكلام، عرفتُ {صوتك|صوتك|أصواتكم}.',
    lines: [
      'كل خير وصلتُ إليه بدأ من {عندكَ|عندكِ|عندكم}.',
      '{تعبتَ|تعبتِ|تعبتم} لأرتاح، و{سهرتَ|سهرتِ|سهرتم} لأنام، ولم أسمع {منكَ|منكِ|منكم} شكوى.',
      'أتمنى {لك|لك|لكم} سنة صحة وراحة، وأن أردّ {لك|لك|لكم} شيئًا من عمر {أعطيتَني|أعطيتِني|أعطيتموني} إياه.',
    ],
    last: 'كل جميل فيّ {يشبهك|يشبهك|يشبهكم}.',
  },
  w: {
    whisper: 'بعض الناس يجعلون الأيام الطويلة أخف، و{أنتَ|أنتِ|أنتم} منهم.',
    lines: [
      'شكرًا {لكَ|لكِ|لكم} على سنة كان العمل فيها أجمل {بوجودك|بوجودك|بوجودكم}.',
      'رأيتُ {تعبك|تعبك|تعبكم} حتى حين لم يتحدث عنه أحد.',
      'أتمنى {لك|لك|لكم} في ٢٠٢٧ إنجازًا {تفتخر|تفتخرين|تفتخرون} به، ووقتًا أطول مع من {تحب|تحبين|تحبون}.',
    ],
    last: 'ينتهي الدوام كل يوم، ويبقى التقدير.',
  },
  g: {
    whisper: 'ليس كل لقاء يترك أثرًا، و{لقاؤك|لقاؤك|لقاؤكم} ترك أثرًا جميلًا.',
    lines: [
      'في سنة مزدحمة بالوجوه، كانت {معرفتك|معرفتك|معرفتكم} من أجمل ما ربحت.',
      'أتمنى أن {تكتب|تكتبي|تكتبوا} في ٢٠٢٧ أجمل {أيامك|أيامك|أيامكم}.',
      'وأن {تجد|تجدي|تجدوا} في كل شهر سببًا جديدًا للفرح.',
    ],
    last: 'يسعدني أنني {عرفتك|عرفتك|عرفتكم}.',
  },
};

// Letters to dear old friends written for one name alone; each name also has a night of its
// own (nightscenes.js) and a keepsake of its own.
const ONE_NAME = {
  ماريا: {
    lines: [
      'ماريا، صديقة السنين، ومكانك عندي أكبر من الكلام.',
      'فيكِ من القمر هدوؤه، ومن البحر قلبه الواسع.',
      'أتمنى أن تكون ٢٠٢٧ سنة على ذوقك، كل ما فيها كما تحبين.',
    ],
    last: 'كلما رأيتِ القمر ابتسمي، فعليه بحار تحمل اسمك.',
    wish: 'اسم جميل، وقلب صاحبته أجمل منه.',
  },
  آمنة: {
    lines: [
      'آمنة، صديقة السنين، وغلاك عندي لا تغيّره الأيام.',
      'بعض الناس يرتاح القلب لمجرد وجودهم، وأنتِ منهم.',
      'أتمنى أن تكون ٢٠٢٧ سنة مطمئنة، لا يقلقك فيها شيء.',
    ],
    last: 'أينما كنتِ، أتمنى أن يكون الأمان معك.',
    wish: 'اسم معناه الاطمئنان، وأتمنى أن يبقى معك دائمًا.',
  },
};
const JOY = ['فرح', 'فرح {يأتيك من حيث لا تتوقع، ويبقى معك|يأتيك من حيث لا تتوقعين، ويبقى معك|يأتيكم من حيث لا تتوقعون، ويبقى معكم} طويلًا.'];

const GREETING = 'كل عام و{أنتَ|أنتِ|أنتم} بخير يا';

const WISHES = [
  ['صحة', 'صحة {تسندك|تسندك|تسندكم} حين يثقل الطريق، وعافية لا تغيب.'],
  ['راحة بال', 'ليلة {تنام|تنامين|تنامون} فيها بلا قلق، ثم كل الليالي مثلها.'],
  ['رزق', 'رزق واسع، وباب يُفتح في اللحظة التي {تظن|تظنين|تظنون} فيها أن الأبواب أُغلقت.'],
  ['نجاح', 'يوم {تلتفت|تلتفتين|تلتفتون} فيه إلى الوراء و{تقول|تقولين|تقولون}: كان التعب يستحق.'],
  ['لَمّة', 'مجلس لا ينقصه أحد ممن {تحب|تحبين|تحبون}.'],
];
const OLD_DAYS = ['ذكريات', 'ذكريات جديدة، بجمال القديمة.'];
const DEAR = ['غلا', 'غلا يكبر مع الأيام، ولا تنقصه مسافة ولا انشغال.'];

// What the screen asks the guest to do.
const GUIDE = {
  intro: 'في هذا الليل شيء {لكَ|لكِ|لكم}، يا',
  locked: '{هديتك|هديتك|هديتكم} تفتح',
  which: 'بأي اسم {تناديك|تناديك|تناديكم} السماء الليلة؟',
  choose: '{المس الاسم الذي تحبه|المسي الاسم الذي تحبينه|المسوا الاسم الذي تحبونه}',
  ember: '{المس|المسي|المسوا} الجمر',
  flame: '{اسحب|اسحبي|اسحبوا} الشعلة إلى السماء',
  wipe: 'سنة مضت بحلوها ومرّها. {امسحها بإصبعك|امسحيها بإصبعك|امسحوها بأصابعكم}',
  sky: '{المس|المسي|المسوا} السماء',
  sun: '{ارفع|ارفعي|ارفعوا} الشمس {بإصبعك|بإصبعك|بأصابعكم}',
  keep: '{احتفظ|احتفظي|احتفظوا} بالذكرى',
  save: '{احفظ|احفظي|احفظوا} البطاقة',
  own: '{اكتب أمنيتك أنت|اكتبي أمنيتك أنتِ|اكتبوا أمنيتكم أنتم} في ٢٠٢٧',
  memory: 'ذكرى {باسمك|باسمك|باسمكم}',
  reply: '{رُدّ|ردّي|ردّوا} على فارس',
  words: '{اكتب ما في قلبك|اكتبي ما في قلبك|اكتبوا ما في قلوبكم}',
  arrived: 'وصل {ردّك|ردّك|ردّكم}. {شكرًا لأنك كتبتَ|شكرًا لأنكِ كتبتِ|شكرًا لأنكم كتبتم}.',
  failed: 'لم يصل الرد. {تأكد من الإنترنت ثم أرسله|تأكدي من الإنترنت ثم أرسليه|تأكدوا من الإنترنت ثم أرسلوه} مرة أخرى.',
  balloons: 'في كل منطاد أمنية {لكَ، المسه|لكِ، المسيه|لكم، المسوه}.',
};

const FORMS = { m: 0, f: 1, p: 2 };
export const fill = (text, g) => text.replace(/\{([^}]*)\}/g, (_, s) => s.split('|')[FORMS[g]]);

export function cardText({ name, gender, relation, custom }) {
  const own = relation === 'o' && gender === 'f' && ONE_NAME[name];
  const letter = own || LETTERS[relation];
  const wishes = own ? [WISHES[0], WISHES[1], [name, own.wish], OLD_DAYS, JOY] : relation === 'z' ? [...WISHES.slice(0, 4), DEAR] : relation === 'o' ? [...WISHES.slice(0, 4), OLD_DAYS] : WISHES;
  return {
    greeting: fill(GREETING, gender),
    whisper: nameSentence(name, gender) ?? fill(letter.whisper, gender),
    lines: custom ? [custom] : letter.lines.map((l) => fill(l, gender)),
    last: fill(letter.last, gender),
    wishes: wishes.map(([label, text]) => ({ label, text: fill(text, gender) })),
    guide: Object.fromEntries(Object.entries(GUIDE).map(([k, v]) => [k, fill(v, gender)])),
  };
}

// ---- Links -----------------------------------------------------------------
// Each Arabic letter becomes one Latin letter, so a link stays short, readable and never
// breaks when it is pasted into a chat: فارس → #fars.mf
// The name sits after the # sign, which browsers never send to any server.
const PAIRS =
  'اa أA إI آO بb تt ثv جj حH خx دd ذV رr زz سs شC صS ضD طT ظZ عe غg فf قq كk لl مm نn هh وw يy ىY ةp ءQ ؤW ئE پP چJ ڤF گG';
const TO = new Map(PAIRS.split(' ').map((p) => [p[0], p[1]]));
[[' ', '-'], ['،', '_'], ['\u064B', 'N'], ['.', '!']].forEach(([a, b]) => TO.set(a, b));
const FROM = new Map([...TO].map(([a, b]) => [b, a]));

function pack(text) {
  let out = '';
  for (const run of text.match(/[A-Za-z]+|[^A-Za-z]/gu) || []) {
    if (/^[A-Za-z]/.test(run)) out += `~${run}~`;
    else if (/^[0-9]$/.test(run)) out += run;
    else out += TO.get(run) ?? `~0${run.codePointAt(0).toString(16)}~`;
  }
  return out;
}

function unpack(code) {
  return code.replace(/~0([0-9a-f]+)~|~([A-Za-z]+)~|([\s\S])/g, (_, hex, latin, ch) => {
    if (hex) {
      const n = parseInt(hex, 16);
      return n <= 0x10ffff ? String.fromCodePoint(n) : '';
    }
    return latin ?? FROM.get(ch) ?? ch;
  });
}

export const cleanName = (s) => s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28);
export const cleanMessage = (s) => s.replace(/\s+/g, ' ').trim().slice(0, 160);

/** «الاسم + الاسم» is one person who goes by two names and picks one when the card opens. */
export const bothNames = (name) => cleanName(name).split('+').map((n) => n.trim()).filter(Boolean).slice(0, 2);

export function encodeCard({ name, gender, relation, custom }) {
  const base = `${bothNames(name).map(pack).join('+')}.${gender}${relation}`;
  const extra = cleanMessage(custom || '');
  // The closing dot-less letter keeps chat apps from trimming punctuation off the link.
  return extra ? `${base}.${pack(extra)}.z` : base;
}

export function decodeCard(hash) {
  const [name = '', kind = '', custom = ''] = hash.replace(/^#/, '').split('.');
  const gender = kind[0] in FORMS ? kind[0] : 'p';
  // Links made before the two texts became one end in h; they open the same card as z.
  const asked = kind[1] === 'h' ? 'z' : kind[1];
  const relation = asked in RELATIONS ? asked : 'g';
  let raw = name;
  try { raw = decodeURIComponent(name); } catch { /* keep as typed */ }
  const names = raw.split('+').map((n) => cleanName(unpack(n))).filter(Boolean).slice(0, 2);
  return names.length
    ? { name: names[0], names, gender: kind ? gender : 'p', relation, custom: cleanMessage(unpack(custom)) }
    : { name: 'أحبّتي', names: ['أحبّتي'], gender: 'p', relation: 'g', custom: '' };
}

// ---- Guessing gender from a first name (always editable in the link maker) --
const MALE = 'حمزة أسامة اسامة طلحة معاوية عبيدة حذيفة قتادة عقبة عروة ميسرة عكرمة خليفة جمعة سلامة عطية رحمة علاء بهاء ضياء براء البراء موسى عيسى يحيى مصطفى مرتضى زكريا رضا أبوي ابوي والدي أخوي عمي خالي جدي';
const FEMALE = 'مريم زينب نوف نورة هند ريم رهف شهد سعاد أمل امل لجين جود غلا دانا لينا ديما رنا ندى هدى سارا تالا لانا رزان رغد وعد عهود عهد العنود الجوهرة مها ريما روان جنى لمى سلمى ليلى نجود منال نوال ابتسام أريج اريج أحلام احلام إلهام الهام غدير هديل أسيل اسيل ملاك شوق شروق أروى اروى بشرى يسرى وجدان إيمان ايمان حنان جنان أفنان افنان بيان ياسمين نسرين شيرين ميار لمار تهاني أماني اماني نهى سهام سحر سمر قمر عبير غادة رؤى فرح مرام وسن هيا رنيم ترف أمي امي والدتي أختي اختي عمتي خالتي جدتي حبيبتي زوجتي خطيبتي عزيزتي غاليتي بنتي ابنتي';
const has = (list, n) => list.split(' ').includes(n);

export function guessGender(name) {
  const n = cleanName(name);
  if (/^(عائلة|آل|شباب|بنات|فريق|أهل|اهل|أحبتي|أصدقائي|زملائي)( |$)/.test(n) || / و[\u0621-\u064A]{2,}/.test(n)) return 'p';
  const first = n.split(' ')[0];
  if (/^(أم|ام)$/.test(first)) return 'f';
  const known = nameGender(n);
  if (known) return known;
  if (/^(أبو|ابو|عبد|بو)$/.test(first) || has(MALE, first)) return 'm';
  if (has(FEMALE, first) || /[ةىاء]$/.test(first)) return 'f';
  return 'm';
}

/** A sensible first choice of text: parents and relatives are recognised by what he calls them. */
export function guessRelation(name) {
  const first = cleanName(name).split(' ')[0];
  if (has('حبيبتي حبيبي زوجتي زوجي خطيبتي خطيبي عزيزتي عزيزي غاليتي الغالية الغالي', first)) return 'z';
  if (has('أمي امي أبوي ابوي أبي والدي والدتي الوالد الوالدة', first)) return 'p';
  if (has('أخوي أخي اخوي أختي اختي عمي عمتي خالي خالتي جدي جدتي بنتي ابنتي ولدي ابني عائلة أهلي اهلي العم الخال', first)) return 'a';
  return 'f';
}
