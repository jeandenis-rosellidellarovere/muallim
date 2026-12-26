'use strict';
// Motore morfologico: verbi triliteri, forme I–X (esclusa IX), sani e deboli.
// Classi: sano, hamzato (ء), assimilato (و iniziale), concavo (و/ي mediana),
// difettivo (و/ي finale), sordo (2ª = 3ª radicale).
// Genera māḍī, muḍāriʿ (marfūʿ, manṣūb, majzūm), amr, participi, maṣdar.
// Le radici hamzate si scrivono con ء: la sede della hamza è calcolata alla fine (orth).

const FA = '\u064E', DA = '\u064F', KA = '\u0650', SU = '\u0652', SH = '\u0651';
const TF = '\u064B', TD = '\u064C', TK = '\u064D'; // tanwīn
const V = { a: FA, u: DA, i: KA };
const DIAC = /[\u064B-\u0652\u0670]/;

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
const IMP_PERSONS = ['2ms', '2fs', '2d', '2mp', '2fp'];

// Desinenze dei verbi non difettivi. Quelle che iniziano con sukūn vogliono il tema «chiuso».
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

// Difettivi: desinenze dopo il tema che termina con la 2ª radicale.
const DEF_PERF = {
  aw: { '3ms': FA + 'ا', '3fs': FA + 'تْ', '3md': FA + 'وَا', '3fd': FA + 'تَا', '3mp': FA + 'وْا', '3fp': FA + 'وْنَ',
        '2ms': FA + 'وْتَ', '2fs': FA + 'وْتِ', '2d': FA + 'وْتُمَا', '2mp': FA + 'وْتُمْ', '2fp': FA + 'وْتُنَّ', '1s': FA + 'وْتُ', '1p': FA + 'وْنَا' },
  ay: { '3ms': FA + 'ى', '3fs': FA + 'تْ', '3md': FA + 'يَا', '3fd': FA + 'تَا', '3mp': FA + 'وْا', '3fp': FA + 'يْنَ',
        '2ms': FA + 'يْتَ', '2fs': FA + 'يْتِ', '2d': FA + 'يْتُمَا', '2mp': FA + 'يْتُمْ', '2fp': FA + 'يْتُنَّ', '1s': FA + 'يْتُ', '1p': FA + 'يْنَا' },
  iy: { '3ms': KA + 'يَ', '3fs': KA + 'يَتْ', '3md': KA + 'يَا', '3fd': KA + 'يَتَا', '3mp': DA + 'وا', '3fp': KA + 'ينَ',
        '2ms': KA + 'يتَ', '2fs': KA + 'يتِ', '2d': KA + 'يتُمَا', '2mp': KA + 'يتُمْ', '2fp': KA + 'يتُنَّ', '1s': KA + 'يتُ', '1p': KA + 'ينَا' },
};
const DEF_SLOT = { '3ms': 's', '3fs': 's', '2ms': 's', '1s': 's', '1p': 's', '3md': 'd', '3fd': 'd', '2d': 'd', '3mp': 'mp', '2mp': 'mp', '3fp': 'fp', '2fp': 'fp', '2fs': 'f2' };
const DEF_IMPF = {
  u: { ind: { s: DA + 'و', d: DA + 'وَانِ', mp: DA + 'ونَ', fp: DA + 'ونَ', f2: KA + 'ينَ' },
       sub: { s: DA + 'وَ', d: DA + 'وَا', mp: DA + 'وا', fp: DA + 'ونَ', f2: KA + 'ي' },
       jus: { s: DA, d: DA + 'وَا', mp: DA + 'وا', fp: DA + 'ونَ', f2: KA + 'ي' } },
  i: { ind: { s: KA + 'ي', d: KA + 'يَانِ', mp: DA + 'ونَ', fp: KA + 'ينَ', f2: KA + 'ينَ' },
       sub: { s: KA + 'يَ', d: KA + 'يَا', mp: DA + 'وا', fp: KA + 'ينَ', f2: KA + 'ي' },
       jus: { s: KA, d: KA + 'يَا', mp: DA + 'وا', fp: KA + 'ينَ', f2: KA + 'ي' } },
  a: { ind: { s: FA + 'ى', d: FA + 'يَانِ', mp: FA + 'وْنَ', fp: FA + 'يْنَ', f2: FA + 'يْنَ' },
       sub: { s: FA + 'ى', d: FA + 'يَا', mp: FA + 'وْا', fp: FA + 'يْنَ', f2: FA + 'يْ' },
       jus: { s: FA, d: FA + 'يَا', mp: FA + 'وْا', fp: FA + 'يْنَ', f2: FA + 'يْ' } },
};

// Infisso della forma VIII con le assimilazioni regolari.
function inf8(f, vow) {
  if ('ويت'.includes(f)) return 'ت' + SH + vow;                 // اِتَّصَلَ
  if (f === 'ط') return 'ط' + SH + vow;                         // اِطَّلَعَ
  if (f === 'د') return 'د' + SH + vow;                         // اِدَّعَى
  if ('صضظ'.includes(f)) return f + SU + 'ط' + vow;              // اِصْطَبَرَ، اِضْطَرَبَ
  if ('زذ'.includes(f)) return f + SU + 'د' + vow;               // اِزْدَادَ
  return f + SU + 'ت' + vow;
}

// Forme: valore semantico e schema di citazione.
const FORMS = {
  1: { pat: 'فَعَلَ', semantics: 'Forma base: significato fondamentale della radice.' },
  2: { pat: 'فَعَّلَ', semantics: 'Intensivo o causativo (عَلِمَ «sapere» → عَلَّمَ «insegnare»); denominale.' },
  3: { pat: 'فَاعَلَ', semantics: 'Azione rivolta verso qualcuno, reciprocità o tentativo (قَاتَلَ «combattere contro»).' },
  4: { pat: 'أَفْعَلَ', semantics: 'Causativo (خَرَجَ «uscire» → أَخْرَجَ «far uscire»).' },
  5: { pat: 'تَفَعَّلَ', semantics: 'Riflessivo/passivo della II (عَلَّمَ «insegnare» → تَعَلَّمَ «imparare»).' },
  6: { pat: 'تَفَاعَلَ', semantics: 'Reciproco della III o simulazione (تَشَاوَرَ «consultarsi a vicenda»).' },
  7: { pat: 'اِنْفَعَلَ', semantics: 'Mediopassivo della I (كَسَرَ «rompere» → اِنْكَسَرَ «rompersi»).' },
  8: { pat: 'اِفْتَعَلَ', semantics: 'Riflessivo/medio della I, spesso «per sé» (جَمَعَ «radunare» → اِجْتَمَعَ «riunirsi»).' },
  10: { pat: 'اِسْتَفْعَلَ', semantics: 'Richiedere, ritenere qualcosa tale (غَفَرَ «perdonare» → اِسْتَغْفَرَ «chiedere perdono»).' },
};
const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 10: 'X' };

// Temi «sani»: [parte fino alla 2ª radicale inclusa, vocale della 2ª radicale]; la 3ª si aggiunge dopo.
// pv = vocale del prefisso del muḍāriʿ; ip = prefisso dell'imperativo.
function sound(form, f, a, v) {
  switch (form) {
    case 1: return { p: [f + FA + a, V[v.p]], i: [f + SU + a, V[v.i]], pv: FA, ip: v.i === 'u' ? 'اُ' : 'اِ',
      ap: [f + FA + 'ا' + a, KA], pp: ['مَ' + f + SU + a, DA + 'و'] };
    case 2: return { p: [f + FA + a + SH, FA], i: [f + FA + a + SH, KA], pv: DA, ip: '',
      ap: ['مُ' + f + FA + a + SH, KA], pp: ['مُ' + f + FA + a + SH, FA], ms: ['تَ' + f + SU + a, KA + 'ي', TD] };
    case 3: return { p: [f + FA + 'ا' + a, FA], i: [f + FA + 'ا' + a, KA], pv: DA, ip: '',
      ap: ['مُ' + f + FA + 'ا' + a, KA], pp: ['مُ' + f + FA + 'ا' + a, FA], ms: ['مُ' + f + FA + 'ا' + a, FA, FA + 'ةٌ'] };
    case 4: return { p: ['أَ' + f + SU + a, FA], i: [f + SU + a, KA], pv: DA, ip: 'أَ',
      ap: ['مُ' + f + SU + a, KA], pp: ['مُ' + f + SU + a, FA], ms: ['إِ' + f + SU + a, FA + 'ا'] };
    case 5: return { p: ['تَ' + f + FA + a + SH, FA], i: ['تَ' + f + FA + a + SH, FA], pv: FA, ip: '',
      ap: ['مُتَ' + f + FA + a + SH, KA], pp: ['مُتَ' + f + FA + a + SH, FA], ms: ['تَ' + f + FA + a + SH, DA] };
    case 6: return { p: ['تَ' + f + FA + 'ا' + a, FA], i: ['تَ' + f + FA + 'ا' + a, FA], pv: FA, ip: '',
      ap: ['مُتَ' + f + FA + 'ا' + a, KA], pp: ['مُتَ' + f + FA + 'ا' + a, FA], ms: ['تَ' + f + FA + 'ا' + a, DA] };
    case 7: return { p: ['اِنْ' + f + FA + a, FA], i: ['نْ' + f + FA + a, KA], pv: FA, ip: 'اِ',
      ap: ['مُنْ' + f + FA + a, KA], pp: null, ms: ['اِنْ' + f + KA + a, FA + 'ا'] };
    case 8: return { p: ['اِ' + inf8(f, FA) + a, FA], i: [inf8(f, FA) + a, KA], pv: FA, ip: 'اِ',
      ap: ['مُ' + inf8(f, FA) + a, KA], pp: ['مُ' + inf8(f, FA) + a, FA], ms: ['اِ' + inf8(f, KA) + a, FA + 'ا'] };
    case 10: return { p: ['اِسْتَ' + f + SU + a, FA], i: ['سْتَ' + f + SU + a, KA], pv: FA, ip: 'اِ',
      ap: ['مُسْتَ' + f + SU + a, KA], pp: ['مُسْتَ' + f + SU + a, FA], ms: ['اِسْتِ' + f + SU + a, FA + 'ا'] };
  }
}

// Classe effettiva per una data forma (es. un concavo in II/III/V/VI si comporta da sano).
function behaviour(verb) {
  const c = verb.c || 'sound';
  if (c === 'hollow' && [2, 3, 5, 6].includes(verb.f)) return 'sound';
  if (c === 'gem' && [2, 3, 5, 6].includes(verb.f)) return 'sound';
  if (c === 'assim' && verb.f !== 1 && verb.f !== 8) return 'sound';
  return c;
}

// ---------- Temi per classe: { perf:[open,closed], impf:[open,closed], impv:[open,closed] } ----------
// open = davanti a desinenza vocalica; closed = davanti a desinenza che inizia con sukūn.
function stems(verb) {
  const [f, a, l] = [...verb.r];
  const S = sound(verb.f, f, a, verb.v || {});
  const b = behaviour(verb);
  const pv = S.pv;
  if (b === 'hollow') {
    const v = verb.v || {};
    const w = a === 'و';
    let P, I, M;
    if (verb.f === 1) {
      const cl = v.p === 'i' ? KA : w ? DA : KA;          // قُلْتُ، سِرْتُ، خِفْتُ
      const long = { u: 'و', i: 'ي', a: 'ا' }[v.i];
      P = [f + FA + 'ا' + l, f + cl + l];
      I = [f + V[v.i] + long + l, f + V[v.i] + l];
      M = [f + V[v.i] + long + l, f + V[v.i] + l];
    } else {
      const pre = { 4: ['أَ', '', 'أَ'], 7: ['اِنْ', 'نْ', 'اِنْ'], 8: ['اِ', '', 'اِ'], 10: ['اِسْتَ', 'سْتَ', 'اِسْتَ'] }[verb.f];
      const F = verb.f === 8 ? inf8(f, '') : f;
      const iv = verb.f === 4 || verb.f === 10 ? [KA, 'ي'] : [FA, 'ا'];
      P = [pre[0] + F + FA + 'ا' + l, pre[0] + F + FA + l];
      I = [pre[1] + F + iv[0] + iv[1] + l, pre[1] + F + iv[0] + l];
      M = [pre[2] + F + iv[0] + iv[1] + l, pre[2] + F + iv[0] + l];
    }
    return { perf: P, impf: I, impv: M, pv };
  }
  if (b === 'gem') {
    const v = verb.v || {};
    let P, I, M;
    if (verb.f === 1) {
      P = [f + FA + a + SH, f + FA + a + V[v.p] + l];
      I = [f + V[v.i] + a + SH, f + SU + a + V[v.i] + l];
      M = [f + V[v.i] + a + SH, S.ip + f + SU + a + V[v.i] + l];
    } else {
      const pre = { 4: ['أَ', '', 'أَ', KA], 7: ['اِنْ', 'نْ', 'اِنْ', KA], 8: ['اِ', '', 'اِ', KA], 10: ['اِسْتَ', 'سْتَ', 'اِسْتَ', KA] }[verb.f];
      const F = verb.f === 8 ? inf8(f, '') : f;
      const iv = verb.f === 4 || verb.f === 10 ? KA : FA;     // يُحِبُّ، يَسْتَمِدُّ / يَنْشَقُّ، يَمْتَدُّ
      const sep = (verb.f === 4 || verb.f === 10) ? SU : '';    // أَحْبَبْتُ، اِسْتَمْدَدْتُ / اِنْشَقَقْتُ
      const Fp = sep ? F + SU : F + FA;
      P = [pre[0] + F + FA + a + SH, pre[0] + Fp + a + FA + l];
      I = [pre[1] + F + iv + a + SH, pre[1] + Fp + a + KA + l];
      M = [pre[2] + F + iv + a + SH, pre[2] + Fp + a + KA + l];
    }
    return { perf: P, impf: I, impv: M, pv };
  }
  if (b === 'assim' && verb.f === 1 && verb.drop) {
    // وَعَدَ يَعِدُ: la wāw cade nel muḍāriʿ e nell'amr.
    const v = verb.v;
    const P = S.p[0] + S.p[1] + l;
    const I = a + V[v.i] + l;
    return { perf: [P, P], impf: [I, I], impv: [I, I], pv };
  }
  // sano, hamzato, assimilato senza caduta
  const P = S.p[0] + S.p[1] + l, I = S.i[0] + S.i[1] + l;
  let M = S.ip + I;
  if (verb.impv) M = verb.impv;                           // خُذْ، كُلْ، مُرْ
  return { perf: [P, P], impf: [I, I], impv: [M, M], pv };
}

// Tipi del difettivo
function defTypes(verb) {
  const v = verb.v || {};
  if (verb.f === 1) {
    const perf = v.p === 'i' ? 'iy' : verb.r[2] === 'و' ? 'aw' : 'ay';
    return { perf, impf: v.i };
  }
  return { perf: 'ay', impf: verb.f === 5 || verb.f === 6 ? 'a' : 'i' };
}
function defBases(verb) {
  const [f, a] = [...verb.r];
  const S = sound(verb.f, f, a, verb.v || {});
  return { p: S.p[0], i: S.i[0], m: S.ip + S.i[0], pv: S.pv };
}

// ---------- Coniugazione ----------
function perfect(verb, pid, opt = {}) {
  if (behaviour(verb) === 'def') {
    const B = defBases(verb), T = defTypes(verb);
    return orth(B.p + DEF_PERF[T.perf][pid]);
  }
  const st = stems(verb), end = PERF_END[pid];
  let closed = end[0] === SU;
  if (opt.swap) closed = !closed;
  return orth(st.perf[closed ? 1 : 0] + end);
}

function imperfect(verb, pid, mood = 'ind', opt = {}) {
  if (behaviour(verb) === 'def') {
    const B = defBases(verb), T = defTypes(verb);
    return orth(IMPF_PREF[pid] + B.pv + B.i + DEF_IMPF[T.impf][mood][DEF_SLOT[pid]]);
  }
  const st = stems(verb), end = IMPF_END[mood][pid];
  let closed = end[0] === SU;
  if (opt.swap) closed = !closed;
  let pre = IMPF_PREF[pid] + st.pv;
  if (opt.keepW && verb.drop) return orth(pre + 'و' + SU + st.impf[0].slice(0) + end); // trappola: *يَوْعِدُ
  return orth(pre + st.impf[closed ? 1 : 0] + end);
}

function imperative(verb, pid, opt = {}) {
  if (!IMP_PERSONS.includes(pid)) return null;
  if (behaviour(verb) === 'def') {
    const B = defBases(verb), T = defTypes(verb);
    return orth(B.m + DEF_IMPF[T.impf].jus[DEF_SLOT[pid]]);
  }
  const st = stems(verb), end = IMPF_END.jus[pid];
  let closed = end[0] === SU;
  if (opt.swap) closed = !closed;
  return orth(st.impv[closed ? 1 : 0] + end);
}

function participles(verb) {
  const [f, a, l] = [...verb.r];
  const S = sound(verb.f, f, a, verb.v || {});
  const b = behaviour(verb);
  let ap, pp, ms;
  if (b === 'def') {
    if (verb.f === 1) {
      ap = S.ap[0] + TK;
      pp = S.pp[0] + (l === 'و' ? DA + 'و' + SH + TD : KA + 'ي' + SH + TD);
    } else {
      ap = S.ap[0] + TK;
      pp = S.pp ? S.pp[0] + TF + 'ى' : null;
      ms = { 2: S.ms && 'تَ' + f + SU + a + KA + 'يَةٌ', 3: S.ms && 'مُ' + f + FA + 'ا' + a + FA + 'اةٌ', 5: S.ms && S.ms[0] + TK, 6: S.ms && S.ms[0] + TK }[verb.f]
        || (S.ms ? S.ms[0] + S.ms[1] + 'ءٌ' : null);
    }
  } else if (b === 'hollow') {
    if (verb.f === 1) {
      ap = f + FA + 'ا' + 'ء' + KA + l + TD;
      pp = 'مَ' + f + (a === 'و' && verb.v.i !== 'i' ? DA + 'و' : KA + 'ي') + l + TD;
    } else {
      const F = verb.f === 8 ? inf8(f, '') : f;
      const pre = { 4: 'مُ', 7: 'مُنْ', 8: 'مُ', 10: 'مُسْتَ' }[verb.f];
      const iv = verb.f === 4 || verb.f === 10 ? KA + 'ي' : FA + 'ا';
      ap = pre + F + iv + l + TD;
      pp = verb.f === 7 ? null : pre + F + FA + 'ا' + l + TD;
      ms = { 4: 'إِ' + f + FA + 'ا' + l + FA + 'ةٌ', 7: 'اِنْ' + f + KA + 'يَا' + l + TD, 8: 'اِ' + inf8(f, KA) + 'يَا' + l + TD, 10: 'اِسْتِ' + f + FA + 'ا' + l + FA + 'ةٌ' }[verb.f];
    }
  } else if (b === 'gem' && verb.f !== 1) {
    const F = verb.f === 8 ? inf8(f, '') : f;
    const pre = { 4: 'مُ', 7: 'مُنْ', 8: 'مُ', 10: 'مُسْتَ' }[verb.f];
    const iv = verb.f === 4 || verb.f === 10 ? KA : FA;
    ap = pre + F + iv + a + SH + TD;
    pp = verb.f === 7 ? null : pre + F + FA + a + SH + TD;
    ms = S.ms[0] + S.ms[1] + l + (S.ms[2] || TD);
  } else if (b === 'gem') {
    ap = f + FA + 'ا' + a + SH + TD;
    pp = S.pp[0] + S.pp[1] + l + TD;
  } else {
    ap = S.ap[0] + S.ap[1] + l + TD;
    pp = S.pp ? S.pp[0] + S.pp[1] + l + TD : null;
    if (S.ms) ms = S.ms[0] + S.ms[1] + l + (S.ms[2] || TD);
  }
  if (verb.f === 1) ms = verb.ms;
  if (verb.ap) ap = verb.ap;
  if (verb.pp !== undefined) pp = verb.pp;
  if (verb.msx) ms = verb.msx;
  return { ap: ap && orth(ap), pp: pp && orth(pp), ms: ms && orth(ms) };
}

function citation(verb) { return perfect(verb, '3ms'); }
function imperfectCitation(verb) { return imperfect(verb, '3ms'); }

// ---------- Ortografia ----------
// Sede della hamza (ء) secondo le regole correnti; contrazioni آ; wāw/yāʾ di prolungamento.
function orth(w) {
  if (!w) return w;
  const c = [...w];
  const isD = ch => ch && DIAC.test(ch);
  for (let k = 0; k < c.length; k++) {
    if (c[k] !== 'ء') continue;
    let j = k + 1, own = null;
    while (j < c.length && isD(c[j])) { if (c[j] !== SH) own = own || c[j]; j++; }
    const final = j >= c.length;
    if (own === TD) own = DA; if (own === TK) own = KA; if (own === TF) own = FA;
    // contesto precedente
    let prev = null, prevLong = null, p = k - 1;
    if (p < 0) { c[k] = own === KA ? 'إ' : 'أ'; continue; }
    if (isD(c[p])) { prev = c[p] === SH ? (isD(c[p - 1]) ? c[p - 1] : null) : c[p]; }
    else if (c[p] === 'ا') prevLong = 'a';
    else if (c[p] === 'و' && c[p - 1] === DA) prevLong = 'u';
    else if (c[p] === 'ي' && c[p - 1] === KA) prevLong = 'i';
    else prev = SU;
    if (final) {
      if (prev === FA) c[k] = 'أ'; else if (prev === DA) c[k] = 'ؤ'; else if (prev === KA) c[k] = 'ئ'; else c[k] = 'ء';
      continue;
    }
    if (prevLong === 'a') { c[k] = own === KA ? 'ئ' : own === DA ? 'ؤ' : 'ء'; continue; }
    if (prevLong === 'i') { c[k] = 'ئ'; continue; }
    if (prevLong === 'u') { c[k] = 'ء'; continue; }
    const set = [own, prev];
    c[k] = set.includes(KA) ? 'ئ' : set.includes(DA) ? 'ؤ' : 'أ';
  }
  let s = c.join('');
  s = s.replace(/^أَأْ/, 'آ').replace(/^أَا/, 'آ').replace(/أَا/g, 'آ').replace(/^إِئْ/, 'إِي');
  s = s.replace(/^([ايتن][\u064E\u064F])أَا/, '$1آ');
  s = s.replace(/([نت])\u0652\1/g, '$1' + SH);           // آمَنْنَا → آمَنَّا، كُنْنَ → كُنَّ
  s = s.replace(/\u064Fوْ(?=[^\u064B-\u0652])/g, DA + 'و'); // يُوْجِدُ → يُوجِدُ
  s = s.replace(/\u0650وْ/g, KA + 'ي');                    // إِوْجَاد → إِيجَاد
  return s;
}

function stripVowels(s) { return s.replace(/[\u064B-\u0652\u0670]/g, ''); }

const TENSES = [
  { id: 'perf', it: 'māḍī (perfetto)', short: 'māḍī', fn: (v, p, o) => perfect(v, p, o) },
  { id: 'ind', it: 'muḍāriʿ marfūʿ (indicativo)', short: 'marfūʿ', fn: (v, p, o) => imperfect(v, p, 'ind', o) },
  { id: 'sub', it: 'muḍāriʿ manṣūb (congiuntivo)', short: 'manṣūb', fn: (v, p, o) => imperfect(v, p, 'sub', o) },
  { id: 'jus', it: 'muḍāriʿ majzūm (iussivo)', short: 'majzūm', fn: (v, p, o) => imperfect(v, p, 'jus', o) },
  { id: 'imp', it: 'amr (imperativo)', short: 'amr', fn: (v, p, o) => imperative(v, p, o) },
];

const CLASSES = {
  sound: { it: 'Sani', ar: 'صَحِيح', rule: 'Verbo sano: nessuna radicale debole, le desinenze si aggiungono senza alterazioni.' },
  hamz: { it: 'Hamzati', ar: 'مَهْمُوز', rule: 'Verbo hamzato: la coniugazione è regolare; cambia solo la sede grafica della hamza (أ ؤ ئ ء) secondo le vocali vicine (prevale i > u > a). أَ + ءْ si contrae in آ.' },
  assim: { it: 'Assimilati', ar: 'مِثَال', rule: 'Verbo assimilato (و iniziale): nella I forma la و cade nel muḍāriʿ e nell\u2019amr se la vocale tematica è i (وَعَدَ يَعِدُ عِدْ); nella VIII si assimila alla t (اِتَّصَلَ); dopo u/i diventa vocale lunga (يُوجِدُ، إِيجَاد).' },
  hollow: { it: 'Concavi', ar: 'أَجْوَف', rule: 'Verbo concavo (و/ي mediana): vocale lunga in sillaba aperta (قَالَ، يَقُولُ), breve in sillaba chiusa (قُلْتُ، لَمْ يَقُلْ، قُلْ). Nel māḍī chiuso: u per i verbi in و con muḍāriʿ in u, altrimenti i (سِرْتُ، خِفْتُ).' },
  def: { it: 'Difettivi', ar: 'نَاقِص', rule: 'Verbo difettivo (و/ي finale): la radicale debole si fonde con la desinenza (دَعَا، رَمَى، لَقِيَ). Nel majzūm e nell\u2019amr cade la vocale lunga finale (لَمْ يَدْعُ، اِرْمِ، تَعَالَ).' },
  gem: { it: 'Sordi', ar: 'مُضَاعَف', rule: 'Verbo sordo (2ª = 3ª radicale): le due radicali si fondono con lo shadda davanti a vocale (مَدَّ، يَمُدُّ), si separano davanti a sukūn (مَدَدْتُ، لَمْ يَمْدُدْ). Nel majzūm è corrente anche la forma contratta (لَمْ يَمُدَّ).' },
};

// ---------- Elenco dei verbi ----------
// c: classe; v: vocali della I forma (p = māḍī, i = muḍāriʿ); ms: maṣdar della I forma.
const VERBS = [
  // Sani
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
  { r: 'قرب', f: 1, v: { p: 'u', i: 'u' }, ms: 'قُرْبٌ', it: 'essere vicino' },
  { r: 'كرم', f: 1, v: { p: 'u', i: 'u' }, ms: 'كَرَمٌ', it: 'essere nobile, generoso' },
  { r: 'علم', f: 2, it: 'insegnare' },
  { r: 'قدم', f: 2, it: 'presentare, anteporre' },
  { r: 'فكر', f: 2, it: 'pensare (con insistenza)' },
  { r: 'كون', f: 2, c: 'hollow', it: 'formare, costituire' },
  { r: 'جهد', f: 3, it: 'sforzarsi, lottare' },
  { r: 'شهد', f: 3, it: 'osservare, contemplare' },
  { r: 'قوم', f: 3, c: 'hollow', it: 'resistere, opporsi' },
  { r: 'خرج', f: 4, it: 'far uscire, produrre' },
  { r: 'سلم', f: 4, it: 'sottomettersi; abbracciare l\u2019Islam' },
  { r: 'نزل', f: 4, it: 'far scendere, rivelare' },
  { r: 'رسل', f: 4, it: 'inviare' },
  { r: 'علم', f: 5, it: 'imparare' },
  { r: 'كلم', f: 5, it: 'parlare' },
  { r: 'فكر', f: 5, it: 'riflettere, meditare' },
  { r: 'شور', f: 6, c: 'hollow', it: 'consultarsi a vicenda' },
  { r: 'عون', f: 6, c: 'hollow', it: 'cooperare' },
  { r: 'عمل', f: 6, it: 'avere a che fare con, trattare' },
  { r: 'كسر', f: 7, it: 'rompersi' },
  { r: 'قطع', f: 7, it: 'interrompersi' },
  { r: 'صرف', f: 7, it: 'andarsene, allontanarsi' },
  { r: 'جمع', f: 8, it: 'riunirsi' },
  { r: 'خلف', f: 8, it: 'differire, dissentire' },
  { r: 'عقد', f: 8, it: 'credere fermamente, ritenere' },
  { r: 'صبر', f: 8, it: 'sopportare con pazienza (ṣ + t → ṣṭ)' },
  { r: 'ضرب', f: 8, it: 'agitarsi, essere turbato (ḍ + t → ḍṭ)' },
  { r: 'طلع', f: 8, it: 'prendere conoscenza (ṭ + t → ṭṭ)' },
  { r: 'خرج', f: 10, it: 'estrarre, ricavare' },
  { r: 'عمل', f: 10, it: 'usare, impiegare' },
  { r: 'غفر', f: 10, it: 'chiedere perdono' },
  { r: 'نبط', f: 10, it: 'dedurre, ricavare (una norma)' },
  // Hamzati
  { r: 'ءخذ', f: 1, c: 'hamz', v: { p: 'a', i: 'u' }, ms: 'أَخْذٌ', impv: 'خُذ', it: 'prendere' },
  { r: 'ءكل', f: 1, c: 'hamz', v: { p: 'a', i: 'u' }, ms: 'أَكْلٌ', impv: 'كُل', it: 'mangiare' },
  { r: 'ءمر', f: 1, c: 'hamz', v: { p: 'a', i: 'u' }, ms: 'أَمْرٌ', impv: 'مُر', it: 'ordinare' },
  { r: 'سءل', f: 1, c: 'hamz', v: { p: 'a', i: 'a' }, ms: 'سُؤَالٌ', it: 'chiedere, domandare' },
  { r: 'قرء', f: 1, c: 'hamz', v: { p: 'a', i: 'a' }, ms: 'قِرَاءَةٌ', it: 'leggere, recitare' },
  { r: 'بدء', f: 1, c: 'hamz', v: { p: 'a', i: 'a' }, ms: 'بَدْءٌ', it: 'cominciare' },
  { r: 'ءمن', f: 4, c: 'hamz', it: 'credere' },
  { r: 'نشء', f: 4, c: 'hamz', it: 'produrre, fondare, comporre' },
  { r: 'ءمل', f: 5, c: 'hamz', it: 'contemplare, meditare' },
  { r: 'سءل', f: 6, c: 'hamz', it: 'chiedersi, interrogarsi' },
  { r: 'ءنف', f: 10, c: 'hamz', it: 'riprendere, ricominciare' },
  // Assimilati
  { r: 'وعد', f: 1, c: 'assim', drop: true, v: { p: 'a', i: 'i' }, ms: 'وَعْدٌ', it: 'promettere' },
  { r: 'وصل', f: 1, c: 'assim', drop: true, v: { p: 'a', i: 'i' }, ms: 'وُصُولٌ', it: 'giungere' },
  { r: 'وجد', f: 1, c: 'assim', drop: true, v: { p: 'a', i: 'i' }, ms: 'وُجُودٌ', it: 'trovare' },
  { r: 'ولد', f: 1, c: 'assim', drop: true, v: { p: 'a', i: 'i' }, ms: 'وِلَادَةٌ', it: 'generare, partorire' },
  { r: 'وضع', f: 1, c: 'assim', drop: true, v: { p: 'a', i: 'a' }, ms: 'وَضْعٌ', it: 'porre' },
  { r: 'وقع', f: 1, c: 'assim', drop: true, v: { p: 'a', i: 'a' }, ms: 'وُقُوعٌ', it: 'cadere, accadere' },
  { r: 'وحد', f: 2, c: 'assim', it: 'unificare; professare l\u2019unicità' },
  { r: 'وجه', f: 5, c: 'assim', it: 'dirigersi' },
  { r: 'وجد', f: 4, c: 'assim', it: 'far esistere, produrre' },
  { r: 'وصل', f: 8, c: 'assim', it: 'essere connesso, mettersi in contatto' },
  { r: 'وفق', f: 8, c: 'assim', it: 'concordare, accordarsi' },
  { r: 'وجب', f: 10, c: 'assim', it: 'esigere, richiedere' },
  // Concavi
  { r: 'قول', f: 1, c: 'hollow', v: { p: 'a', i: 'u' }, ms: 'قَوْلٌ', it: 'dire' },
  { r: 'كون', f: 1, c: 'hollow', v: { p: 'a', i: 'u' }, ms: 'كَوْنٌ', it: 'essere' },
  { r: 'زور', f: 1, c: 'hollow', v: { p: 'a', i: 'u' }, ms: 'زِيَارَةٌ', it: 'visitare' },
  { r: 'سير', f: 1, c: 'hollow', v: { p: 'a', i: 'i' }, ms: 'سَيْرٌ', it: 'camminare, procedere' },
  { r: 'بيع', f: 1, c: 'hollow', v: { p: 'a', i: 'i' }, ms: 'بَيْعٌ', it: 'vendere' },
  { r: 'خوف', f: 1, c: 'hollow', v: { p: 'i', i: 'a' }, ms: 'خَوْفٌ', pp: 'مَخُوفٌ', it: 'temere' },
  { r: 'نوم', f: 1, c: 'hollow', v: { p: 'i', i: 'a' }, ms: 'نَوْمٌ', pp: null, it: 'dormire' },
  { r: 'قوم', f: 4, c: 'hollow', it: 'stabilire; risiedere; eseguire (la preghiera)' },
  { r: 'رود', f: 4, c: 'hollow', it: 'volere' },
  { r: 'قود', f: 7, c: 'hollow', it: 'lasciarsi guidare, sottomettersi' },
  { r: 'حوج', f: 8, c: 'hollow', it: 'avere bisogno' },
  { r: 'خير', f: 8, c: 'hollow', it: 'scegliere' },
  { r: 'زيد', f: 8, c: 'hollow', it: 'aumentare (z + t → zd)' },
  { r: 'قوم', f: 10, c: 'hollow', it: 'essere retto' },
  { r: 'فيد', f: 10, c: 'hollow', it: 'trarre profitto' },
  // Difettivi
  { r: 'دعو', f: 1, c: 'def', v: { p: 'a', i: 'u' }, ms: 'دُعَاءٌ', it: 'chiamare, invocare' },
  { r: 'تلو', f: 1, c: 'def', v: { p: 'a', i: 'u' }, ms: 'تِلَاوَةٌ', it: 'recitare' },
  { r: 'رمي', f: 1, c: 'def', v: { p: 'a', i: 'i' }, ms: 'رَمْيٌ', it: 'lanciare' },
  { r: 'هدي', f: 1, c: 'def', v: { p: 'a', i: 'i' }, ms: 'هُدًى', it: 'guidare' },
  { r: 'لقي', f: 1, c: 'def', v: { p: 'i', i: 'a' }, ms: 'لِقَاءٌ', it: 'incontrare' },
  { r: 'نسي', f: 1, c: 'def', v: { p: 'i', i: 'a' }, ms: 'نِسْيَانٌ', it: 'dimenticare' },
  { r: 'بقي', f: 1, c: 'def', v: { p: 'i', i: 'a' }, ms: 'بَقَاءٌ', pp: null, it: 'rimanere' },
  { r: 'سمو', f: 2, c: 'def', it: 'nominare, chiamare' },
  { r: 'ندو', f: 3, c: 'def', it: 'chiamare ad alta voce' },
  { r: 'عطو', f: 4, c: 'def', it: 'dare' },
  { r: 'لقي', f: 5, c: 'def', it: 'ricevere' },
  { r: 'علو', f: 6, c: 'def', pp: null, it: 'essere eccelso (تَعَالَى)' },
  { r: 'قضي', f: 7, c: 'def', it: 'compiersi, finire' },
  { r: 'شري', f: 8, c: 'def', it: 'comprare' },
  { r: 'هدي', f: 8, c: 'def', pp: null, it: 'essere ben guidato' },
  { r: 'دعو', f: 8, c: 'def', it: 'pretendere, rivendicare (d + t → dd)' },
  { r: 'دعو', f: 10, c: 'def', it: 'convocare' },
  // Sordi
  { r: 'مدد', f: 1, c: 'gem', v: { p: 'a', i: 'u' }, ms: 'مَدٌّ', it: 'stendere, estendere' },
  { r: 'ردد', f: 1, c: 'gem', v: { p: 'a', i: 'u' }, ms: 'رَدٌّ', it: 'restituire, respingere' },
  { r: 'دلل', f: 1, c: 'gem', v: { p: 'a', i: 'u' }, ms: 'دَلَالَةٌ', it: 'indicare, significare' },
  { r: 'شكك', f: 1, c: 'gem', v: { p: 'a', i: 'u' }, ms: 'شَكٌّ', it: 'dubitare' },
  { r: 'شدد', f: 2, c: 'gem', it: 'rafforzare, insistere' },
  { r: 'حبب', f: 4, c: 'gem', it: 'amare' },
  { r: 'ضلل', f: 4, c: 'gem', it: 'sviare' },
  { r: 'شقق', f: 7, c: 'gem', it: 'spaccarsi, scindersi' },
  { r: 'مدد', f: 8, c: 'gem', it: 'estendersi' },
  { r: 'حقق', f: 10, c: 'gem', it: 'meritare' },
];
VERBS.forEach(v => { v.c = v.c || 'sound'; });

if (typeof module !== 'undefined') module.exports = { PERSONS, IMP_PERSONS, FORMS, VERBS, ROMAN, TENSES, CLASSES, perfect, imperfect, imperative, participles, citation, imperfectCitation, stripVowels, orth, behaviour };
