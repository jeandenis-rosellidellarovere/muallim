// Motore morfologico per verbi triliteri sani (forme I–X, esclusa IX).
// Genera māḍī, muḍāriʿ (marfūʿ, manṣūb, majzūm), amr, participi e maṣdar.
const FA = '\u064E', DA = '\u064F', KA = '\u0650', SU = '\u0652', SH = '\u0651';
const V = { a: FA, u: DA, i: KA };

const PERSONS = [
  { id: '3ms', it: '3ª sing. m.', ar: 'هُوَ' },
  { id: '3fs', it: '3ª sing. f.', ar: 'هِيَ' },
  { id: '3md', it: '3ª duale m.', ar: 'هُمَا (m)' },
  { id: '3fd', it: '3ª duale f.', ar: 'هُمَا (f)' },
  { id: '3mp', it: '3ª plur. m.', ar: 'هُمْ' },
  { id: '3fp', it: '3ª plur. f.', ar: 'هُنَّ' },
  { id: '2ms', it: '2ª sing. m.', ar: 'أَنْتَ' },
  { id: '2fs', it: '2ª sing. f.', ar: 'أَنْتِ' },
  { id: '2d',  it: '2ª duale',    ar: 'أَنْتُمَا' },
  { id: '2mp', it: '2ª plur. m.', ar: 'أَنْتُمْ' },
  { id: '2fp', it: '2ª plur. f.', ar: 'أَنْتُنَّ' },
  { id: '1s',  it: '1ª sing.',    ar: 'أَنَا' },
  { id: '1p',  it: '1ª plur.',    ar: 'نَحْنُ' },
];

const PERF_END = {
  '3ms': FA, '3fs': FA + 'تْ', '3md': FA + 'ا', '3fd': FA + 'تَا', '3mp': DA + 'وا', '3fp': SU + 'نَ',
  '2ms': SU + 'تَ', '2fs': SU + 'تِ', '2d': SU + 'تُمَا', '2mp': SU + 'تُمْ', '2fp': SU + 'تُنَّ',
  '1s': SU + 'تُ', '1p': SU + 'نَا',
};
const IMPF_PREF = {
  '3ms': 'ي', '3fs': 'ت', '3md': 'ي', '3fd': 'ت', '3mp': 'ي', '3fp': 'ي',
  '2ms': 'ت', '2fs': 'ت', '2d': 'ت', '2mp': 'ت', '2fp': 'ت', '1s': 'أ', '1p': 'ن',
};
const IMPF_END = {
  ind: { '3ms': DA, '3fs': DA, '3md': FA + 'انِ', '3fd': FA + 'انِ', '3mp': DA + 'ونَ', '3fp': SU + 'نَ',
         '2ms': DA, '2fs': KA + 'ينَ', '2d': FA + 'انِ', '2mp': DA + 'ونَ', '2fp': SU + 'نَ', '1s': DA, '1p': DA },
  sub: { '3ms': FA, '3fs': FA, '3md': FA + 'ا', '3fd': FA + 'ا', '3mp': DA + 'وا', '3fp': SU + 'نَ',
         '2ms': FA, '2fs': KA + 'ي', '2d': FA + 'ا', '2mp': DA + 'وا', '2fp': SU + 'نَ', '1s': FA, '1p': FA },
  jus: { '3ms': SU, '3fs': SU, '3md': FA + 'ا', '3fd': FA + 'ا', '3mp': DA + 'وا', '3fp': SU + 'نَ',
         '2ms': SU, '2fs': KA + 'ي', '2d': FA + 'ا', '2mp': DA + 'وا', '2fp': SU + 'نَ', '1s': SU, '1p': SU },
};

// Per ogni forma: tema del perfetto e dell'imperfetto fino a L (esclusa la vocale di L),
// vocale del prefisso dell'imperfetto, prefisso dell'imperativo, participi, maṣdar.
const FORMS = {
  1: {
    pat: 'فَعَلَ', semantics: 'Forma base: significato fondamentale della radice.',
    perf: (f, a, l, v) => f + FA + a + V[v.p] + l,
    impf: (f, a, l, v) => f + SU + a + V[v.i] + l,
    pv: FA, impPref: v => (v.i === 'u' ? 'اُ' : 'اِ'),
    ap: (f, a, l) => f + FA + 'ا' + a + KA + l + 'ٌ',
    pp: (f, a, l) => 'مَ' + f + SU + a + DA + 'و' + l + 'ٌ',
  },
  2: {
    pat: 'فَعَّلَ', semantics: 'Intensivo o causativo (عَلِمَ «sapere» → عَلَّمَ «insegnare»); denominale.',
    perf: (f, a, l) => f + FA + a + SH + FA + l,
    impf: (f, a, l) => f + FA + a + SH + KA + l,
    pv: DA, impPref: () => '',
    ap: (f, a, l) => 'مُ' + f + FA + a + SH + KA + l + 'ٌ',
    pp: (f, a, l) => 'مُ' + f + FA + a + SH + FA + l + 'ٌ',
    ms: (f, a, l) => 'تَ' + f + SU + a + KA + 'ي' + l + 'ٌ',
  },
  3: {
    pat: 'فَاعَلَ', semantics: 'Azione rivolta verso qualcuno, reciprocità o tentativo (قَاتَلَ «combattere contro»).',
    perf: (f, a, l) => f + FA + 'ا' + a + FA + l,
    impf: (f, a, l) => f + FA + 'ا' + a + KA + l,
    pv: DA, impPref: () => '',
    ap: (f, a, l) => 'مُ' + f + FA + 'ا' + a + KA + l + 'ٌ',
    pp: (f, a, l) => 'مُ' + f + FA + 'ا' + a + FA + l + 'ٌ',
    ms: (f, a, l) => 'مُ' + f + FA + 'ا' + a + FA + l + FA + 'ةٌ',
  },
  4: {
    pat: 'أَفْعَلَ', semantics: 'Causativo (خَرَجَ «uscire» → أَخْرَجَ «far uscire»).',
    perf: (f, a, l) => 'أَ' + f + SU + a + FA + l,
    impf: (f, a, l) => f + SU + a + KA + l,
    pv: DA, impPref: () => 'أَ',
    ap: (f, a, l) => 'مُ' + f + SU + a + KA + l + 'ٌ',
    pp: (f, a, l) => 'مُ' + f + SU + a + FA + l + 'ٌ',
    ms: (f, a, l) => 'إِ' + f + SU + a + FA + 'ا' + l + 'ٌ',
  },
  5: {
    pat: 'تَفَعَّلَ', semantics: 'Riflessivo/passivo della II (عَلَّمَ «insegnare» → تَعَلَّمَ «imparare»).',
    perf: (f, a, l) => 'تَ' + f + FA + a + SH + FA + l,
    impf: (f, a, l) => 'تَ' + f + FA + a + SH + FA + l,
    pv: FA, impPref: () => '',
    ap: (f, a, l) => 'مُتَ' + f + FA + a + SH + KA + l + 'ٌ',
    pp: (f, a, l) => 'مُتَ' + f + FA + a + SH + FA + l + 'ٌ',
    ms: (f, a, l) => 'تَ' + f + FA + a + SH + DA + l + 'ٌ',
  },
  6: {
    pat: 'تَفَاعَلَ', semantics: 'Reciproco della III o simulazione (تَشَاوَرَ «consultarsi a vicenda»).',
    perf: (f, a, l) => 'تَ' + f + FA + 'ا' + a + FA + l,
    impf: (f, a, l) => 'تَ' + f + FA + 'ا' + a + FA + l,
    pv: FA, impPref: () => '',
    ap: (f, a, l) => 'مُتَ' + f + FA + 'ا' + a + KA + l + 'ٌ',
    pp: (f, a, l) => 'مُتَ' + f + FA + 'ا' + a + FA + l + 'ٌ',
    ms: (f, a, l) => 'تَ' + f + FA + 'ا' + a + DA + l + 'ٌ',
  },
  7: {
    pat: 'اِنْفَعَلَ', semantics: 'Mediopassivo della I (كَسَرَ «rompere» → اِنْكَسَرَ «rompersi»).',
    perf: (f, a, l) => 'اِنْ' + f + FA + a + FA + l,
    impf: (f, a, l) => 'نْ' + f + FA + a + KA + l,
    pv: FA, impPref: () => 'اِ',
    ap: (f, a, l) => 'مُنْ' + f + FA + a + KA + l + 'ٌ',
    pp: null,
    ms: (f, a, l) => 'اِنْ' + f + KA + a + FA + 'ا' + l + 'ٌ',
  },
  8: {
    pat: 'اِفْتَعَلَ', semantics: 'Riflessivo/medio della I, spesso «per sé» (جَمَعَ «radunare» → اِجْتَمَعَ «riunirsi»).',
    perf: (f, a, l) => 'اِ' + f + SU + 'تَ' + a + FA + l,
    impf: (f, a, l) => f + SU + 'تَ' + a + KA + l,
    pv: FA, impPref: () => 'اِ',
    ap: (f, a, l) => 'مُ' + f + SU + 'تَ' + a + KA + l + 'ٌ',
    pp: (f, a, l) => 'مُ' + f + SU + 'تَ' + a + FA + l + 'ٌ',
    ms: (f, a, l) => 'اِ' + f + SU + 'تِ' + a + FA + 'ا' + l + 'ٌ',
  },
  10: {
    pat: 'اِسْتَفْعَلَ', semantics: 'Richiedere, ritenere qualcosa tale (غَفَرَ «perdonare» → اِسْتَغْفَرَ «chiedere perdono»).',
    perf: (f, a, l) => 'اِسْتَ' + f + SU + a + FA + l,
    impf: (f, a, l) => 'سْتَ' + f + SU + a + KA + l,
    pv: FA, impPref: () => 'اِ',
    ap: (f, a, l) => 'مُسْتَ' + f + SU + a + KA + l + 'ٌ',
    pp: (f, a, l) => 'مُسْتَ' + f + SU + a + FA + l + 'ٌ',
    ms: (f, a, l) => 'اِسْتِ' + f + SU + a + FA + 'ا' + l + 'ٌ',
  },
};

const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 10: 'X' };

// Verbi per gli esercizi: radici sane, senza hamza/w/y né assimilazioni, L ≠ ن/ت.
const VERBS = [
  { r: 'كتب', f: 1, v: { p: 'a', i: 'u' }, ms: 'كِتَابَةٌ', it: 'scrivere' },
  { r: 'فتح', f: 1, v: { p: 'a', i: 'a' }, ms: 'فَتْحٌ', it: 'aprire' },
  { r: 'ضرب', f: 1, v: { p: 'a', i: 'i' }, ms: 'ضَرْبٌ', it: 'colpire; proporre (un esempio)' },
  { r: 'علم', f: 1, v: { p: 'i', i: 'a' }, ms: 'عِلْمٌ', it: 'sapere, conoscere' },
  { r: 'حكم', f: 1, v: { p: 'a', i: 'u' }, ms: 'حُكْمٌ', it: 'giudicare' },
  { r: 'نظر', f: 1, v: { p: 'a', i: 'u' }, ms: 'نَظَرٌ', it: 'guardare; speculare' },
  { r: 'عبد', f: 1, v: { p: 'a', i: 'u' }, ms: 'عِبَادَةٌ', it: 'adorare, servire' },
  { r: 'خلق', f: 1, v: { p: 'a', i: 'u' }, ms: 'خَلْقٌ', it: 'creare' },
  { r: 'فهم', f: 1, v: { p: 'i', i: 'a' }, ms: 'فَهْمٌ', it: 'comprendere' },
  { r: 'عمل', f: 1, v: { p: 'i', i: 'a' }, ms: 'عَمَلٌ', it: 'fare, operare' },
  { r: 'ذكر', f: 1, v: { p: 'a', i: 'u' }, ms: 'ذِكْرٌ', it: 'ricordare, menzionare' },
  { r: 'عرف', f: 1, v: { p: 'a', i: 'i' }, ms: 'مَعْرِفَةٌ', it: 'conoscere' },
  { r: 'شكر', f: 1, v: { p: 'a', i: 'u' }, ms: 'شُكْرٌ', it: 'ringraziare' },
  { r: 'صبر', f: 1, v: { p: 'a', i: 'i' }, ms: 'صَبْرٌ', it: 'essere paziente' },
  { r: 'حمد', f: 1, v: { p: 'i', i: 'a' }, ms: 'حَمْدٌ', it: 'lodare' },
  { r: 'سجد', f: 1, v: { p: 'a', i: 'u' }, ms: 'سُجُودٌ', it: 'prosternarsi' },
  { r: 'علم', f: 2, it: 'insegnare' },
  { r: 'قدم', f: 2, it: 'presentare, anteporre' },
  { r: 'فكر', f: 2, it: 'pensare (con insistenza)' },
  { r: 'جهد', f: 3, it: 'sforzarsi, lottare' },
  { r: 'شهد', f: 3, it: 'osservare, contemplare' },
  { r: 'كتب', f: 3, it: 'corrispondere per lettera' },
  { r: 'خرج', f: 4, it: 'far uscire, produrre' },
  { r: 'سلم', f: 4, it: 'sottomettersi; abbracciare l\u2019Islam' },
  { r: 'نزل', f: 4, it: 'far scendere, rivelare' },
  { r: 'رسل', f: 4, it: 'inviare' },
  { r: 'علم', f: 5, it: 'imparare' },
  { r: 'كلم', f: 5, it: 'parlare' },
  { r: 'فكر', f: 5, it: 'riflettere, meditare' },
  { r: 'شور', f: 6, it: 'consultarsi a vicenda' },
  { r: 'قبل', f: 6, it: 'incontrarsi, stare di fronte' },
  { r: 'عمل', f: 6, it: 'avere a che fare con, trattare' },
  { r: 'كسر', f: 7, it: 'rompersi' },
  { r: 'قطع', f: 7, it: 'interrompersi' },
  { r: 'صرف', f: 7, it: 'andarsene, allontanarsi' },
  { r: 'جمع', f: 8, it: 'riunirsi' },
  { r: 'خلف', f: 8, it: 'differire, dissentire' },
  { r: 'عقد', f: 8, it: 'credere fermamente, ritenere' },
  { r: 'خرج', f: 10, it: 'estrarre, ricavare' },
  { r: 'عمل', f: 10, it: 'usare, impiegare' },
  { r: 'غفر', f: 10, it: 'chiedere perdono' },
  { r: 'نبط', f: 10, it: 'dedurre, ricavare (una norma)' },
];

function letters(root) { return [...root]; }

function perfect(verb, pid) {
  const [f, a, l] = letters(verb.r);
  return FORMS[verb.f].perf(f, a, l, verb.v) + PERF_END[pid];
}

function imperfect(verb, pid, mood = 'ind') {
  const [f, a, l] = letters(verb.r);
  const F = FORMS[verb.f];
  return IMPF_PREF[pid] + F.pv + F.impf(f, a, l, verb.v) + IMPF_END[mood][pid];
}

const IMP_PERSONS = ['2ms', '2fs', '2d', '2mp', '2fp'];
function imperative(verb, pid) {
  if (!IMP_PERSONS.includes(pid)) return null;
  const [f, a, l] = letters(verb.r);
  const F = FORMS[verb.f];
  return F.impPref(verb.v || {}) + F.impf(f, a, l, verb.v) + IMPF_END.jus[pid];
}

function participles(verb) {
  const [f, a, l] = letters(verb.r);
  const F = FORMS[verb.f];
  return {
    ap: F.ap(f, a, l),
    pp: F.pp ? F.pp(f, a, l) : null,
    ms: verb.f === 1 ? verb.ms : F.ms(f, a, l),
  };
}

function citation(verb) { return perfect(verb, '3ms'); }

const TENSES = [
  { id: 'perf', it: 'māḍī (perfetto)', fn: (v, p) => perfect(v, p) },
  { id: 'ind', it: 'muḍāriʿ marfūʿ (indicativo)', fn: (v, p) => imperfect(v, p, 'ind') },
  { id: 'sub', it: 'muḍāriʿ manṣūb (congiuntivo)', fn: (v, p) => imperfect(v, p, 'sub') },
  { id: 'jus', it: 'muḍāriʿ majzūm (iussivo)', fn: (v, p) => imperfect(v, p, 'jus') },
  { id: 'imp', it: 'amr (imperativo)', fn: (v, p) => imperative(v, p) },
];
const TENSE_HINT = {
  perf: '', ind: '', sub: 'es. dopo أَنْ، لَنْ، كَيْ، حَتَّى', jus: 'es. dopo لَمْ، لَا الناهية، لِـ', imp: '',
};

function stripVowels(s) { return s.replace(/[\u064B-\u0652\u0670]/g, ''); }

if (typeof module !== 'undefined') module.exports = { PERSONS, FORMS, VERBS, ROMAN, TENSES, perfect, imperfect, imperative, participles, citation, stripVowels };
