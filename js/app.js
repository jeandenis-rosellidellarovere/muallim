'use strict';
/* global PERSONS, IMP_PERSONS, FORMS, VERBS, ROMAN, TENSES, CLASSES, perfect, imperfect, imperative, perfectP, imperfectP, hasPassive,
   participles, citation, vclass, VOCAB, DECKS, OLD_VOCAB_KEYS, SENTENCES, TEXTS, ROLES, ROLE_GROUPS,
   t, LANG, LANGS, setLang, PASSIVE_RULE_L */

// ---------- Stato ----------
const KEY = 'arabo-colto:v1'; // chiave storica: non cambiarla, contiene i progressi
const ALL_CLASSES = ['sound', 'hamz', 'assim', 'hollow', 'def', 'gem', 'dw', 'quad'];
const ALL_FORMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14];
const ALL_TENSES = ['perf', 'ind', 'sub', 'jus', 'imp', 'pperf', 'pind', 'psub', 'pjus'];
const DEFAULTS = {
  v: 3,
  settings: { newPerDay: 8, goal: 60 },
  xp: {},              // { 'YYYY-MM-DD': n }
  cards: {},           // lessico: { parolaAraba: { due, iv, ef, reps, lapses } }
  newIntro: {},        // { 'YYYY-MM-DD': n parole nuove introdotte }
  deck: 'all',
  sent: {},            // frasi: { id: { due, iv, ef, reps, lapses } }
  sentCfg: { mode: 'tr', cat: 'all' },
  texts: {},           // { idTesto: { i: frase corrente, ok, ko } }
  verbs: {
    classes: ALL_CLASSES.slice(), forms: ALL_FORMS.slice(),
    tenses: ['perf', 'ind', 'sub', 'jus', 'imp', 'pperf', 'pind'], kinds: ['conj', 'parse', 'form', 'root'],
    ok: 0, ko: 0, best: 0, byClass: {},
  },
};
let S = load();

function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* stato illeggibile: si riparte */ }
  if (!raw) return structuredClone(DEFAULTS);
  if (!raw.v) raw = migrateV1(raw);
  if (raw.v === 2) raw = migrateV2(raw);
  return merge(structuredClone(DEFAULTS), raw);
}
// Versione 1: carte indicizzate per posizione nel vecchio elenco, sessioni miste.
function migrateV1(old) {
  const cards = {};
  for (const [i, c] of Object.entries(old.cards || {})) { const k = OLD_VOCAB_KEYS[+i]; if (k) cards[k] = c; }
  const xp = { ...(old.xp || {}) };
  for (const d of Object.keys(old.sessions || {})) xp[d] = Math.max(xp[d] || 0, 1);
  return { v: 3, xp, cards, newIntro: old.newIntro || {}, settings: { goal: old.settings?.goal || 60 } };
}
// Versione 2: aggiunge alla selezione le nuove classi, forme e il passivo.
function migrateV2(st) {
  const V = st.verbs || {};
  if (V.classes) V.classes = [...new Set([...V.classes, 'dw', 'quad'])];
  if (V.forms) V.forms = [...new Set([...V.forms, 9, 11, 12, 14])];
  if (V.tenses) V.tenses = [...new Set([...V.tenses, 'pperf', 'pind'])];
  st.v = 3;
  return st;
}
function merge(base, extra) {
  for (const k of Object.keys(extra)) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && extra[k] && typeof extra[k] === 'object') base[k] = merge(base[k], extra[k]);
    else base[k] = extra[k];
  }
  return base;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(t('o.saveFail')); } }

// ---------- Date e XP ----------
function today(offset = 0) {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function addXP(n) { if (!n) return; const d = today(); S.xp[d] = (S.xp[d] || 0) + n; save(); }
function streak() {
  const active = d => (S.xp[d] || 0) > 0;
  let n = 0, off = active(today()) ? 0 : -1;
  while (active(today(off))) { n++; off--; }
  return n;
}

// ---------- Utilità ----------
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const rand = n => Math.floor(Math.random() * n);
const pick = arr => arr[rand(arr.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const uniq = a => [...new Set(a)];
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
// Testo misto latino/arabo: isola i tratti arabi perché il bidi non li rimescoli.
const mixed = s => esc(s).replace(/[\u0600-\u06FF](?:[\u0600-\u06FF\u064B-\u0652\u0670 ]*[\u0600-\u06FF\u064B-\u0652\u0670])?/g, m => `<span class="ar-in" lang="ar" dir="rtl">${m}</span>`);
const ar = (s, cls = '') => `<span class="ar ${cls}" lang="ar" dir="rtl">${esc(s)}</span>`;
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const srcL = s => LANG === 'de' ? String(s).replace(/^Corano/, 'Koran') : s;
const catL = c => c === 'Corano' ? t('s.quran') : c === 'Hadith' ? t('s.hadith') : c;

// Sintesi vocale (se il dispositivo ha una voce araba)
let arVoice = null;
function initVoice() {
  if (!('speechSynthesis' in window)) return;
  const pickV = () => { arVoice = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('ar')) || null; };
  pickV(); speechSynthesis.onvoiceschanged = pickV;
}
function speak(text) {
  if (!arVoice) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.voice = arVoice; u.lang = arVoice.lang; u.rate = 0.8;
  speechSynthesis.speak(u);
}
const speakBtn = text => arVoice ? `<button class="icon-btn speak" data-say="${esc(text)}" aria-label="${t('listen')}">🔊</button>` : '';

// ---------- Ripetizione spaziata (SM-2 semplificato) ----------
function grade(store, key, g) { // g: 0 di nuovo, 1 difficile, 2 bene, 3 facile
  const c = store[key] || { iv: 0, ef: 2.5, reps: 0, lapses: 0 };
  if (g === 0) { c.reps = 0; c.lapses++; c.iv = 1; c.ef = Math.max(1.3, c.ef - 0.2); }
  else {
    let iv = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.round(c.iv * c.ef);
    if (g === 1) { iv = Math.max(1, Math.round(c.iv * 1.2) || 1); c.ef = Math.max(1.3, c.ef - 0.15); }
    if (g === 3) { iv = Math.round(iv * 1.3) + 1; c.ef += 0.15; }
    c.iv = iv; c.reps++;
  }
  c.due = today(c.iv);
  store[key] = c; save();
}
const isDue = c => c && c.due <= today();
const dueLabel = c => c ? (isDue(c) ? t('l.today') : t('l.days', c.iv)) : t('l.new');

// =====================================================================
// VERBI
// =====================================================================
const KINDS = ['conj', 'parse', 'form', 'root'];
function verbPool() {
  const V = S.verbs;
  let pool = VERBS.filter(v => V.classes.includes(vclass(v)) && V.forms.includes(v.f));
  if (!pool.length) pool = VERBS.filter(v => V.classes.includes(vclass(v)));
  return pool.length ? pool : VERBS;
}
function tensePool() {
  const x = TENSES.filter(x => S.verbs.tenses.includes(x.id));
  return x.length ? x : TENSES;
}
const personsFor = x => x.id === 'imp' ? PERSONS.filter(p => IMP_PERSONS.includes(p.id)) : PERSONS;
function allForms(verb, tenses = TENSES) {
  const out = [];
  for (const x of tenses) for (const p of PERSONS) {
    const s = x.fn(verb, p.id);
    if (s) out.push({ s, t: x, p });
  }
  return out;
}
const classTag = v => vclass(v) === 'sound' ? '' : ` · ${t('cls1.' + vclass(v)).toLowerCase()}`;
const verbHead = v => `${ar(citation(v), 'big')}<div class="sub">${esc(v.it)} · ${t('v.form')} ${ROMAN[v.f]}${esc(classTag(v))}</div>`;

function tenseColumn(verb, x, hiPid) {
  return `<details class="para"><summary>${t('v.paradigm')}: ${esc(x.it)}</summary><table class="conj mini"><tbody>${personsFor(x).map(p =>
    `<tr class="${p.id === hiPid ? 'hi' : ''}"><th>${ar(p.ar, 'small')}<small>${esc(p.it)}</small></th><td>${ar(x.fn(verb, p.id) || '—')}</td></tr>`).join('')}</tbody></table></details>`;
}
function ruleNote(v, pas) {
  const c = vclass(v);
  const parts = [];
  if (c !== 'sound') parts.push(`<p class="rule"><b>${esc(t('cls1.' + c))}</b> ${ar(CLASSES[c].ar, 'small')}: ${mixed(CLASSES[c].rule)}</p>`);
  if (pas) parts.push(`<p class="rule"><b>${esc(t('cls1.pass'))}</b> ${ar('مَجْهُول', 'small')}: ${mixed(PASSIVE_RULE_L)}</p>`);
  return parts.join('');
}

function drillConjugate() {
  let verb, x, p, answer, n = 0;
  do { // il passivo non esiste per tutti i verbi: si ripesca
    verb = pick(verbPool()); x = pick(tensePool()); p = pick(personsFor(x)); answer = x.fn(verb, p.id);
  } while (!answer && ++n < 50);
  if (!answer) { x = TENSES[0]; answer = x.fn(verb, p.id); }
  const traps = x.pas ? [] : uniq([x.fn(verb, p.id, { swap: true }), verb.drop && x.id !== 'perf' && behaviourIsSimple(verb) ? x.fn(verb, p.id, { keepW: true }) : null].filter(s => s && s !== answer));
  const forms = allForms(verb);
  const near = shuffle(uniq(forms.filter(f => (f.p.id === p.id || f.t.id === x.id) && f.s !== answer).map(f => f.s)));
  const far = shuffle(uniq(forms.map(f => f.s).filter(s => s !== answer)));
  const opts = shuffle([answer, ...uniq([...traps.slice(0, 1), ...near, ...far]).filter(s => s !== answer).slice(0, 3)]);
  return {
    kind: t('k.conj'), verb,
    prompt: `${verbHead(verb)}<div class="ask">${esc(x.it)} — <b>${esc(p.it)}</b> ${ar(p.ar, 'small')}</div>`,
    options: opts.map(o => ({ html: ar(o), ok: o === answer })),
    explain: `${ar(answer)} · ${esc(x.it)}, ${esc(p.it)}${traps.length && opts.includes(traps[0]) ? `<br><span class="muted">${ar(traps[0], 'small')} ${t('v.trap')}</span>` : ''}${ruleNote(verb, x.pas)}${tenseColumn(verb, x, p.id)}`,
  };
}
const behaviourIsSimple = v => v.c === 'assim';

function drillParse() {
  let verb, forms, n = 0;
  do { verb = pick(verbPool()); forms = allForms(verb, tensePool()); } while (!forms.length && ++n < 50);
  const chosen = pick(forms);
  const all = allForms(verb);
  const label = f => `${f.t.short} · ${f.p.it}`;
  const valid = new Set(all.filter(f => f.s === chosen.s).map(label));
  const wrong = shuffle(uniq(all.map(label).filter(l => !valid.has(l))));
  const near = wrong.filter(l => l.startsWith(chosen.t.short) || l.endsWith(chosen.p.it));
  const distract = uniq([...shuffle(near).slice(0, 2), ...wrong]).slice(0, 3);
  const opts = shuffle([label(chosen), ...distract]);
  return {
    kind: t('k.parse'), verb,
    prompt: `${ar(chosen.s, 'big')}<div class="sub">${t('v.from')} ${ar(citation(verb), 'small')} (${esc(verb.it)}, ${t('v.form')} ${ROMAN[verb.f]}${esc(classTag(verb))})</div>
      <div class="ask">${t('v.which')}</div>`,
    options: opts.map(o => ({ html: esc(o), ok: valid.has(o) })),
    explain: `${t('v.valid')}: ${esc([...valid].join(' / '))}${valid.size > 1 ? `<br><span class="muted">${t('v.ambiguous')}</span>` : ''}${ruleNote(verb, chosen.t.pas)}${tenseColumn(verb, chosen.t, chosen.p.id)}`,
  };
}

const CATS = [
  { id: 'perf', fn: v => citation(v) },
  { id: 'impf', fn: v => imperfect(v, '3ms') },
  { id: 'ms', fn: v => participles(v).ms },
  { id: 'ap', fn: v => participles(v).ap },
  { id: 'pp', fn: v => participles(v).pp },
];
const catName = c => t('cat.' + c.id);
function drillForm() {
  const pool = verbPool().filter(v => v.f > 1);
  const verb = pick(pool.length ? pool : VERBS.filter(v => v.f > 1));
  const cat = pick(CATS.filter(c => c.fn(verb)));
  const word = cat.fn(verb);
  const lab = (f, c) => `${ROMAN[f]} · ${catName(c)}`;
  const validCats = CATS.filter(c => c.fn(verb) === word).map(c => lab(verb.f, c));
  const answer = lab(verb.f, cat);
  const sameKind = verb.f >= 11 ? [11, 12, 14] : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const otherForms = shuffle(sameKind.filter(f => f !== verb.f));
  const otherCats = shuffle(CATS.filter(c => !validCats.includes(lab(verb.f, c))));
  const distract = uniq([
    lab(otherForms[0], cat), otherCats[0] && lab(verb.f, otherCats[0]),
    lab(otherForms[1] || otherForms[0], otherCats[1] || cat), lab(otherForms[2] || otherForms[0], cat),
  ].filter(Boolean)).filter(o => !validCats.includes(o) && o !== answer).slice(0, 3);
  const pts = participles(verb);
  return {
    kind: t('k.form'), verb,
    prompt: `${ar(word, 'big')}<div class="sub">${t('v.root')} ${ar(showRoot(verb.r), 'small')}</div><div class="ask">${t('v.formcat')}</div>`,
    options: shuffle([answer, ...distract]).map(o => ({ html: esc(o), ok: validCats.includes(o) })),
    explain: `${ar(citation(verb))} ${ar(imperfect(verb, '3ms'), 'small')} (${t('v.form')} ${ROMAN[verb.f]}, ${t('v.pattern')} ${ar(FORMS[verb.f].pat, 'small')}): ${esc(verb.it)}.
      <div class="parts">${['ms', 'ap', 'pp'].map(k => pts[k] ? `<div><small>${t('cat.' + k)}</small>${ar(pts[k])}</div>` : '').join('')}</div>
      <span class="muted">${mixed(FORMS[verb.f].semantics)}</span>${ruleNote(verb)}`,
  };
}

// Radice di una forma debole: distrattori con le lettere deboli scambiate.
function rootVariants(r) {
  const L = [...r], out = new Set();
  const weak = ['و', 'ي', 'ء'];
  L.forEach((ch, i) => {
    if (weak.includes(ch)) weak.filter(w => w !== ch).forEach(w => { const c = L.slice(); c[i] = w; out.add(c.join('')); });
  });
  if (L.length === 3) {
    if (L[1] === L[2]) { out.add(L[0] + L[1] + 'و'); out.add(L[0] + 'و' + L[1]); out.add(L[0] + L[1] + 'ي'); }
    else out.add(L[0] + L[1] + L[1]);
    if (L[0] === 'و') out.add(L[1] + L[2] + 'و');
  } else { out.add(L[0] + L[1] + L[3]); out.add(L[1] + L[2] + L[3]); out.add(L[0] + L[2] + L[3]); }
  out.delete(r);
  return [...out];
}
const showRoot = r => [...r].join(' ').replace(/ء/g, 'أ');
function drillRoot() {
  let pool = verbPool().filter(v => v.c !== 'sound' || v.f >= 9);
  if (!pool.length) pool = VERBS.filter(v => v.c !== 'sound');
  const verb = pick(pool);
  const pts = participles(verb);
  const extra = ['ap', 'pp', 'ms'].filter(k => pts[k] && verb.f > 1).map(k => ({ s: pts[k], lab: t('cat.' + (k === 'ms' ? 'ms' : k + 'L')) }));
  const all = [...allForms(verb, tensePool()).map(f => ({ s: f.s, lab: `${f.t.short}, ${f.p.it}` })), ...extra];
  const chosen = pick(all);
  const opts = shuffle([verb.r, ...shuffle(rootVariants(verb.r)).slice(0, 3)]);
  return {
    kind: t('k.root'), verb,
    prompt: `${ar(chosen.s, 'big')}<div class="ask">${t('v.whichRoot')}</div>`,
    options: opts.map(o => ({ html: ar(showRoot(o)), ok: o === verb.r })),
    explain: `${ar(chosen.s)} = ${esc(chosen.lab)} ${t('v.of')} ${ar(citation(verb))} (${esc(verb.it)}, ${t('v.form')} ${ROMAN[verb.f]}).${ruleNote(verb)}`,
  };
}
const DRILLS = { conj: drillConjugate, parse: drillParse, form: drillForm, root: drillRoot };
function makeDrill() {
  const kinds = S.verbs.kinds.length ? S.verbs.kinds : ['conj'];
  return DRILLS[pick(kinds.flatMap(k => k === 'conj' ? [k, k] : [k]))]();
}

let vrun = null; // allenamento verbi in corso

function renderVerbs() {
  const V = S.verbs;
  const chip = (group, val, label, on) => `<button class="chip ${on ? 'on' : ''}" data-chip="${group}" data-val="${val}">${label}</button>`;
  const cls = ALL_CLASSES.map(k => chip('classes', k, `${esc(CLASSES[k].it)} ${ar(CLASSES[k].ar, 'tiny')}`, V.classes.includes(k))).join('');
  const forms = ALL_FORMS.map(f => chip('forms', f, ROMAN[f], V.forms.includes(f))).join('');
  const act = TENSES.filter(x => !x.pas).map(x => chip('tenses', x.id, esc(x.short), V.tenses.includes(x.id))).join('');
  const pas = TENSES.filter(x => x.pas).map(x => chip('tenses', x.id, esc(x.short), V.tenses.includes(x.id))).join('');
  const kinds = KINDS.map(k => chip('kinds', k, esc(t('k.' + k)), V.kinds.includes(k))).join('');
  const byc = Object.entries(V.byClass).filter(([c, s]) => CLASSES[c] && s.ok + s.ko > 0);
  return `<h2>${t('v.title')}</h2>
  <div class="stats">
    <div class="stat"><b>${V.ok + V.ko}</b><span>${t('v.done')}</span></div>
    <div class="stat"><b>${pct(V.ok, V.ok + V.ko)}%</b><span>${t('v.correct')}</span></div>
    <div class="stat"><b>🔥 ${V.best}</b><span>${t('v.best')}</span></div>
  </div>
  <button class="primary big-btn" data-act="vstart">${t('v.start')}</button>
  <p class="muted center small">${t('v.pool', verbPool().length, VERBS.length)}</p>
  <div class="card cfg">
    <h3>${t('v.classes')}</h3><div class="chips">${cls}</div>
    <h3>${t('v.forms')}</h3><div class="chips">${forms}</div>
    <h3>${t('v.tenses')}</h3><div class="chips">${act}</div>
    <h3>${t('v.passive')}</h3><div class="chips">${pas}</div>
    <h3>${t('v.kinds')}</h3><div class="chips">${kinds}</div>
  </div>
  ${byc.length ? `<div class="card"><h3>${t('v.byClass')}</h3>${byc.map(([c, s]) => `<div class="statrow"><span>${esc(CLASSES[c].it)}</span><div class="bar thin"><i style="width:${pct(s.ok, s.ok + s.ko)}%"></i></div><b>${pct(s.ok, s.ok + s.ko)}%</b></div>`).join('')}</div>` : ''}
  <h3>${t('v.rules')}</h3>
  ${ALL_CLASSES.filter(k => k !== 'sound').map(k => `<details class="card rulecard"><summary><b>${esc(CLASSES[k].it)}</b> ${ar(CLASSES[k].ar, 'small')}</summary><p>${mixed(CLASSES[k].rule)}</p></details>`).join('')}
  <details class="card rulecard"><summary><b>${t('v.passive')}</b> ${ar('مَجْهُول', 'small')}</summary><p>${mixed(PASSIVE_RULE_L)}</p></details>
  <button class="ghost" data-go="table">${t('v.tables')}</button>`;
}

function renderVDrill() {
  if (!vrun) return '';
  const d = vrun.d;
  return `<div class="sess-top"><button class="icon-btn" data-act="vquit" aria-label="${t('close')}">✕</button>
    <span class="score">✓ ${vrun.ok} / ${vrun.total}</span><span class="score">🔥 ${vrun.streak}</span></div>
    <section class="card drill">
    <div class="kicker">${esc(d.kind)}</div>
    <div class="prompt">${d.prompt}</div>
    <div class="options">${d.options.map((o, k) => `<button class="opt" data-k="${k}"><span class="key">${k + 1}</span>${o.html}</button>`).join('')}</div>
    <div class="feedback hidden"></div>
    <button class="primary hidden" data-act="vnext">${t('v.next')}</button>
  </section>`;
}
function answerDrill(k) {
  if (!vrun || vrun.answered) return;
  const o = vrun.d.options[k]; if (!o) return;
  vrun.answered = true; vrun.total++;
  const c = vclass(vrun.d.verb);
  S.verbs.byClass[c] = S.verbs.byClass[c] || { ok: 0, ko: 0 };
  if (o.ok) { vrun.ok++; vrun.streak++; S.verbs.ok++; S.verbs.byClass[c].ok++; S.verbs.best = Math.max(S.verbs.best, vrun.streak); addXP(3); }
  else { vrun.streak = 0; S.verbs.ko++; S.verbs.byClass[c].ko++; save(); }
  $$('.opt').forEach((b, j) => { if (vrun.d.options[j].ok) b.classList.add('right'); b.disabled = true; });
  if (!o.ok) $$('.opt')[k].classList.add('wrong');
  const fb = $('.feedback'); fb.innerHTML = (o.ok ? `<b class="okc">${t('v.right')}</b> ` : `<b class="koc">${t('v.wrong')}</b> `) + vrun.d.explain; fb.classList.remove('hidden');
  $$('.score')[0].textContent = `✓ ${vrun.ok} / ${vrun.total}`;
  $$('.score')[1].textContent = `🔥 ${vrun.streak}`;
  $('[data-act="vnext"]').classList.remove('hidden');
}
function nextDrill() { vrun.d = makeDrill(); vrun.answered = false; render(); window.scrollTo(0, 0); }

let tableVerb = 0;
function conjTable(v, tenses) {
  return `<div class="scroll"><table class="conj">
      <thead><tr><th></th>${tenses.map(x => `<th>${esc(x.short)}</th>`).join('')}</tr></thead>
      <tbody>${PERSONS.map(p => `<tr><th>${ar(p.ar, 'small')}<small>${esc(p.it)}</small></th>${tenses.map(x => `<td>${x.fn(v, p.id) ? ar(x.fn(v, p.id)) : '—'}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}
function renderTable() {
  const v = VERBS[tableVerb];
  const pts = participles(v);
  const groups = ALL_CLASSES.map(k => `<optgroup label="${esc(CLASSES[k].it)}">${VERBS.map((x, i) => vclass(x) === k ? `<option value="${i}" ${i === tableVerb ? 'selected' : ''}>${ROMAN[x.f]} · ${citation(x)} — ${esc(x.it)}</option>` : '').join('')}</optgroup>`).join('');
  return `<button class="ghost back" data-go="verbs">← ${t('v.title')}</button>
  <h2>${t('t.title')}</h2>
  <select id="verbsel">${groups}</select>
  <div class="card">
    <div class="center">${ar(citation(v), 'huge')} ${speakBtn(citation(v))}<div class="sub">${t('v.form')} ${ROMAN[v.f]} · ${t('v.pattern')} ${ar(FORMS[v.f].pat, 'small')} · ${esc(v.it)}${esc(classTag(v))}</div></div>
    <div class="parts">
      ${pts.ms ? `<div><small>${t('cat.ms')}</small>${ar(pts.ms)}</div>` : ''}
      ${pts.ap ? `<div><small>${t('cat.ap')}</small>${ar(pts.ap)}</div>` : ''}
      ${pts.pp ? `<div><small>${t('cat.pp')}</small>${ar(pts.pp)}</div>` : ''}
    </div>
    ${ruleNote(v)}
    <h3>${t('t.active')}</h3>
    ${conjTable(v, TENSES.filter(x => !x.pas))}
    <h3>${t('t.passive')}</h3>
    ${hasPassive(v) ? conjTable(v, TENSES.filter(x => x.pas)) : `<p class="muted">${t('t.noPassive')}</p>`}
  </div>
  <h3>${t('t.derived')}</h3>
  <div class="scroll"><table class="forms">
    <thead><tr><th>${t('t.form')}</th><th>māḍī</th><th>muḍāriʿ</th><th>maṣdar</th><th>${t('t.value')}</th></tr></thead>
    <tbody>${ALL_FORMS.map(f => {
      const ex = { r: f >= 11 ? 'فعلل' : 'فعل', f, v: { p: 'a', i: 'a' }, c: f >= 11 ? 'quad' : 'sound' };
      const p = participles(ex);
      return `<tr><td><b>${ROMAN[f]}</b></td><td>${ar(citation(ex))}</td><td>${ar(imperfect(ex, '3ms'))}</td><td>${f === 1 ? '—' : ar(p.ms || '—')}</td><td class="small">${mixed(FORMS[f].semantics)}</td></tr>`;
    }).join('')}</tbody>
  </table></div>
  <div class="card small"><h3>${t('t.moods')}</h3><p>${t('t.moodsText').replace(/([\u0600-\u06FF][\u0600-\u06FF\u064B-\u0652\u0670 ،/ـ]*)/g, '<span class="ar-in" lang="ar" dir="rtl">$1</span>')}</p></div>`;
}

// =====================================================================
// LESSICO
// =====================================================================
const deckWords = d => VOCAB.filter(v => d === 'all' || v[4] === d);
function dueWords(d = S.deck) { return deckWords(d).filter(v => isDue(S.cards[v[0]])).sort((a, b) => S.cards[a[0]].due.localeCompare(S.cards[b[0]].due)); }
function newWordsLeft() { return Math.max(0, S.settings.newPerDay - (S.newIntro[today()] || 0)); }
function freshWords(d = S.deck, n = newWordsLeft()) { return deckWords(d).filter(v => !S.cards[v[0]]).slice(0, n); }

let vs = null; // sessione di flashcard
let vocabFilter = '';
function startVocab(extraNew = 0) {
  const due = dueWords().map(v => ({ w: v }));
  const fresh = freshWords(S.deck, extraNew || newWordsLeft()).map(v => ({ w: v, isNew: true }));
  const q = [];
  while (due.length || fresh.length) { q.push(...due.splice(0, 3)); if (fresh.length) q.push(fresh.shift()); }
  if (!q.length) { toast(t('l.nothing')); return; }
  vs = { queue: q, pos: 0, done: 0 };
  go('vcards');
}
function renderVocab() {
  const started = Object.keys(S.cards).length;
  const mature = Object.values(S.cards).filter(c => c.iv >= 21).length;
  const due = dueWords().length, fresh = freshWords().length;
  const deckChip = (k, label, n) => `<button class="chip ${S.deck === k ? 'on' : ''}" data-deck="${k}">${esc(label)} <small>${n}</small></button>`;
  const rows = deckWords(S.deck).filter(v => !vocabFilter || (v[0] + v[1] + v[2] + v[3]).toLowerCase().includes(vocabFilter.toLowerCase()));
  return `<h2>${t('l.title')}</h2>
  <div class="chips">${deckChip('all', t('l.all'), VOCAB.length)}${Object.entries(DECKS).map(([k, d]) => deckChip(k, d.it, deckWords(k).length)).join('')}</div>
  ${S.deck !== 'all' ? `<p class="muted small">${esc(DECKS[S.deck].desc)}</p>` : ''}
  <div class="stats">
    <div class="stat"><b>${started}/${VOCAB.length}</b><span>${t('l.started')}</span></div>
    <div class="stat"><b>${mature}</b><span>${t('l.mature')}</span></div>
    <div class="stat"><b>${due}</b><span>${t('l.due')}</span></div>
  </div>
  <button class="primary big-btn" data-act="vocab-start" ${due + fresh ? '' : 'disabled'}>${t('l.start', due, fresh)}</button>
  <button class="ghost" data-act="vocab-more">${t('l.more')}</button>
  <input id="vsearch" type="search" placeholder="${esc(t('l.search'))}" value="${esc(vocabFilter)}">
  <div class="vlist">${rows.map(v => { const c = S.cards[v[0]]; return `<div class="vrow ${c ? '' : 'locked'}">
    ${ar(v[0])}<span><b>${esc(v[1])}</b><small>${v[2] ? ar(v[2], 'small') : ''} ${mixed(v[3])}</small></span>
    <span class="pill ${c && c.iv >= 21 ? 'ok' : ''}">${dueLabel(c)}</span></div>`; }).join('')}</div>`;
}
function renderVCards() {
  if (!vs) return '';
  const it = vs.queue[vs.pos];
  if (!it) return renderVDone();
  const [w, tr, root, note, deck] = it.w;
  const c = S.cards[w];
  it.reverse ??= !it.isNew && (c?.reps || 0) >= 2 && Math.random() < 0.4;
  const front = it.reverse ? `<div class="it-big">${esc(tr)}</div>` : `${ar(w, 'huge')} ${speakBtn(w)}`;
  const back = `${it.reverse ? ar(w, 'huge') + speakBtn(w) : `<div class="it-big">${esc(tr)}</div>`}
    <div class="meta">${root ? `${t('l.root')} ${ar(root, 'small')}` : ''} ${note ? ' · ' + mixed(note) : ''}</div>`;
  return `<div class="sess-top"><button class="icon-btn" data-act="vcquit" aria-label="${t('close')}">✕</button>
    <div class="bar"><i style="width:${vs.pos / vs.queue.length * 100}%"></i></div>
    <span class="muted">${vs.pos + 1}/${vs.queue.length}</span></div>
  <section class="card flash" data-act="card-show">
    <div class="kicker">${it.isNew ? t('l.newWord') : it.reverse ? t('l.reverse') : t('l.review')} · ${esc(DECKS[deck].it)}</div>
    ${front}
    <div class="reveal ${it.isNew ? 'open' : ''}">${back}</div>
    ${it.isNew ? `<button class="primary" data-act="card-new">${t('l.learned')}</button>` :
      `<button class="primary show-btn" data-act="card-show">${t('l.show')}</button>
      <div class="grades hidden">
        ${[0, 1, 2, 3].map(g => `<button data-g="${g}" class="g${g}">${t('l.g' + g)}<small>${g + 1}</small></button>`).join('')}
      </div>`}
  </section>`;
}
function renderVDone() {
  const fresh = freshWords(S.deck, 10).length;
  return `<section class="card center done">
    <div class="trophy">🃏</div><h2>${t('l.doneTitle')}</h2>
    <p>${t('l.doneText', vs.done)}</p>
    ${fresh ? `<button class="primary" data-act="vocab-more">${t('l.more10')}</button>` : ''}
    <button class="ghost" data-go="vocab">${t('l.backTo')}</button>
  </section>`;
}
function cardAdvance(xp) { addXP(xp); vs.pos++; vs.done++; render(); }
function cardShow() {
  const r = $('.flash .reveal'); if (!r || r.classList.contains('open')) return;
  r.classList.add('open'); $('.show-btn')?.classList.add('hidden'); $('.grades')?.classList.remove('hidden');
}
function cardGrade(g) {
  const it = vs.queue[vs.pos];
  if (!$('.flash .reveal.open') || it.isNew) return;
  grade(S.cards, it.w[0], g);
  if (g === 0 && !it.again) vs.queue.push({ w: it.w, again: true });
  cardAdvance(it.again ? 0 : [1, 2, 2, 2][g]);
}
function cardNew() {
  const it = vs.queue[vs.pos];
  S.newIntro[today()] = (S.newIntro[today()] || 0) + 1;
  grade(S.cards, it.w[0], 2); cardAdvance(2);
}

// =====================================================================
// FRASI
// =====================================================================
const sentPool = () => SENTENCES.filter(s => S.sentCfg.cat === 'all' || s.cat === S.sentCfg.cat);
function nextSentence(excludeId) {
  const pool = sentPool();
  const due = pool.filter(s => isDue(S.sent[s.id]) && s.id !== excludeId);
  if (due.length) return due.sort((a, b) => S.sent[a.id].due.localeCompare(S.sent[b.id].due))[0];
  const fresh = pool.filter(s => !S.sent[s.id]);
  if (fresh.length) return fresh[0];
  return pick(pool.filter(s => s.id !== excludeId)) || pool[0];
}
let ss = null;

function renderSentences() {
  const pool = sentPool();
  const seen = pool.filter(s => S.sent[s.id]).length, due = pool.filter(s => isDue(S.sent[s.id])).length;
  const chip = (grp, k, label) => `<button class="chip ${S.sentCfg[grp] === k ? 'on' : ''}" data-scfg="${grp}" data-val="${k}">${label}</button>`;
  return `<h2>${t('s.title')}</h2>
  <p class="muted">${t('s.intro')}</p>
  <div class="chips">${chip('cat', 'all', t('s.all'))}${chip('cat', 'Corano', t('s.quran'))}${chip('cat', 'Hadith', t('s.hadith'))}</div>
  <div class="chips">${chip('mode', 'tr', t('s.tr'))}${chip('mode', 'order', t('s.order'))}${chip('mode', 'mix', t('s.mix'))}</div>
  <div class="stats">
    <div class="stat"><b>${seen}/${pool.length}</b><span>${t('s.seen')}</span></div>
    <div class="stat"><b>${due}</b><span>${t('s.due')}</span></div>
  </div>
  <button class="primary big-btn" data-act="sstart">${t('s.start')}</button>
  <h3>${t('s.list')}</h3>
  ${pool.map(s => { const c = S.sent[s.id]; return `<details class="card sent"><summary>${ar(s.ar, 'small')}<span class="pill ${c && c.iv >= 21 ? 'ok' : ''}">${dueLabel(c)}</span></summary>
    <p class="muted small">${esc(srcL(s.src))}</p><p class="tr">${esc(s.it)}</p>${analysisTable(s)}</details>`; }).join('')}
  <p class="muted small">${t('s.note')}</p>`;
}
function startSentence(prevId) {
  const s = nextSentence(prevId);
  const mode = S.sentCfg.mode === 'mix' ? pick(['tr', 'order']) : S.sentCfg.mode;
  const words = s.ar.split(' ');
  ss = { s, mode: words.length >= 3 ? mode : 'tr', picked: [], pool: shuffle(words.map((w, i) => ({ w, i }))), hints: 0, checked: false, n: ss?.n || 0, ok: ss?.ok || 0 };
  if (ss.mode === 'order' && ss.pool.every((x, k) => x.i === k)) ss.pool.reverse();
  go('ssess');
}
function renderSSess() {
  if (!ss) return '';
  const s = ss.s, c = S.sent[s.id];
  const top = `<div class="sess-top"><button class="icon-btn" data-act="squit" aria-label="${t('close')}">✕</button>
    <span class="score">${t('s.count', ss.n)}</span><span class="muted small">${c ? (isDue(c) ? t('s.review') : t('s.seenOne')) : t('s.new')}</span></div>`;
  const solution = `<div class="solution ${ss.checked ? '' : 'hidden'}">
      <div class="ref"><b>${t('s.translation')}</b><p>${esc(s.it)}</p><small class="muted">${esc(srcL(s.src))}</small></div>
      ${analysisTable(s)}
      <div class="grades three">${[0, 1, 2].map(g => `<button data-sg="${g}" class="g${g}">${t('s.g' + g)}<small>${g + 1}</small></button>`).join('')}</div>
    </div>`;
  if (ss.mode === 'order') {
    const target = s.ar.split(' ');
    const ok = ss.picked.map(x => x.w).join(' ') === s.ar;
    return `${top}<section class="card reading">
      <div class="kicker">${t('s.orderK')} · ${esc(catL(s.cat))}</div>
      <p class="it-prompt">«${esc(s.it)}»</p>
      <div class="ar-text answer-line" lang="ar" dir="rtl">${ss.picked.map((x, k) => `<button class="tok picked ${ss.checked ? (x.w === target[k] ? 'right' : 'wrong') : ''}" data-unpick="${k}">${esc(x.w)}</button>`).join(' ') || `<span class="muted small">${t('s.tapOrder')}</span>`}</div>
      <div class="ar-text bank" lang="ar" dir="rtl">${ss.pool.map((x, k) => `<button class="tok ${ss.picked.includes(x) ? 'used' : ''}" data-pick="${k}" ${ss.picked.includes(x) || ss.checked ? 'disabled' : ''}>${esc(x.w)}</button>`).join(' ')}</div>
      ${ss.checked ? `<p class="${ok ? 'okc' : 'koc'}"><b>${ok ? t('s.orderOk') : t('s.orderRight')}</b></p>${ok ? '' : `<div class="ar-text" lang="ar" dir="rtl">${esc(s.ar)}</div>`}${speakBtn(s.ar)}` :
        `<button class="primary" data-act="order-check" ${ss.picked.length === target.length ? '' : 'disabled'}>${t('s.check')}</button>`}
      ${solution}
    </section>`;
  }
  return `${top}<section class="card reading">
    <div class="kicker">${t('s.trK')} · ${esc(catL(s.cat))}</div>
    <div class="ar-text" lang="ar" dir="rtl">${wordsHTML(s)}</div>
    ${speakBtn(s.ar)}
    <p class="muted small">${t('s.hint')}</p>
    <div class="gloss hidden"></div>
    <textarea id="tr" rows="3" placeholder="${esc(t('s.yours'))}" ${ss.checked ? 'readonly' : ''}></textarea>
    ${ss.checked ? '' : `<button class="primary" data-act="text-check">${t('s.compare')}</button>`}
    ${solution}
  </section>`;
}
function wordsHTML(s) {
  // Rende cliccabili le parole che hanno un'analisi (sequenze fino a 3 parole).
  const map = new Map(s.w.map((w, k) => [w[0], k]));
  const toks = s.ar.split(/(\s+|[،:؟.!])/).filter(x => x !== '');
  const isWord = x => !/^(\s+|[،:؟.!])$/.test(x);
  let out = '';
  for (let i = 0; i < toks.length;) {
    let hit = null;
    if (isWord(toks[i])) {
      for (let n = 3; n >= 1 && !hit; n--) {
        const words = []; let j = i;
        while (j < toks.length && words.length < n) { if (isWord(toks[j])) words.push(toks[j]); else if (!/^\s+$/.test(toks[j])) break; j++; }
        if (words.length === n && map.has(words.join(' '))) hit = { k: map.get(words.join(' ')), end: j };
      }
    }
    if (hit) { out += `<span class="w" data-w="${hit.k}">${esc(toks.slice(i, hit.end).join(''))}</span>`; i = hit.end; }
    else { out += esc(toks[i]); i++; }
  }
  return out;
}
function analysisTable(s) {
  return `<table class="analysis"><tbody>${s.w.map(([w, g, r, n]) =>
    `<tr><td>${ar(w)}</td><td><b>${esc(g)}</b>${r ? ` <span class="root">${ar(r, 'small')}</span>` : ''}${n ? `<div class="note">${mixed(n)}</div>` : ''}</td></tr>`).join('')}</tbody></table>`;
}
function sentCheck() {
  if (!ss || ss.checked) return;
  ss.checked = true; render();
  $('.solution')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function sentGrade(g) {
  if (!ss?.checked) return;
  grade(S.sent, ss.s.id, g);
  ss.n++; if (g === 2) ss.ok++;
  addXP(Math.max(1, [2, 5, 8][g] - ss.hints));
  startSentence(ss.s.id);
}

// =====================================================================
// TESTI (sintassi)
// =====================================================================
let tx = null;
function textState(id) { return S.texts[id] || (S.texts[id] = { i: 0, ok: 0, ko: 0 }); }
function renderTexts() {
  const cats = uniq(TEXTS.map(x => x.cat));
  return `<h2>${t('x.title')}</h2>
  <p class="muted">${t('x.intro')}</p>
  ${cats.map(c => `<h3 class="lvl">${esc(t('x.cat.' + c))}</h3>` + TEXTS.filter(x => x.cat === c).map(x => {
    const st = S.texts[x.id];
    const p = st ? Math.min(st.i, x.s.length) : 0;
    return `<button class="row" data-go="reader" data-p="${x.id}">
      <span><b>${esc(x.title)}</b><small>${esc(srcL(x.src))}</small></span>
      <span class="pill ${p >= x.s.length ? 'ok' : ''}">${p >= x.s.length ? '✓' : `${p}/${x.s.length}`}</span></button>`;
  }).join('')).join('')}
  <p class="muted small">${t('x.note')}</p>`;
}
function openText(id) {
  const st = textState(id);
  const x = TEXTS.find(y => y.id === id);
  tx = { id, i: Math.min(st.i, x.s.length - 1), mode: 'explore', colors: false, sel: null, tr: false };
  go('reader', id);
}
function makeQuestions(sent) {
  const roles = uniq(sent.t.map(x => x[1]).filter(r => r !== 'hr'));
  const prefer = roles.filter(r => r !== 'fi');
  return shuffle(prefer.length >= 2 ? prefer : roles).slice(0, 4).map(r => ({ role: r, done: false }));
}
function renderReader() {
  const x = TEXTS.find(y => y.id === param);
  if (!x || !tx) return '';
  const sent = x.s[tx.i];
  if (tx.mode === 'quiz' && !tx.qs) tx.qs = makeQuestions(sent);
  const q = tx.mode === 'quiz' ? tx.qs.find(y => !y.done) : null;
  const sel = tx.sel != null ? sent.t[tx.sel] : null;
  const words = sent.t.map((w, k) => {
    const cls = ['tw', 'g-' + ROLES[w[1]].g];
    if (k === tx.sel) cls.push('sel');
    if (tx.mark && tx.mark[k]) cls.push(tx.mark[k]);
    return `<span class="${cls.join(' ')}" data-tw="${k}">${esc(w[0])}</span>`;
  }).join(' ');
  const legend = tx.colors ? `<div class="legend">${Object.entries(ROLE_GROUPS).map(([g, l]) => `<span class="g-${g}">${esc(l)}</span>`).join('')}</div>` : '';
  const st = textState(x.id);
  return `<button class="ghost back" data-go="texts">${t('x.back')}</button>
  <div class="kicker">${esc(t('x.cat.' + x.cat))}</div>
  <h2>${esc(x.title)}</h2>
  <p class="muted small">${esc(srcL(x.src))}${x.url ? ` · <a href="${esc(x.url)}" target="_blank" rel="noopener">${t('x.source')}</a>` : ''}</p>
  <p class="muted small">${mixed(x.intro)}</p>
  <div class="seg"><button class="${tx.mode === 'explore' ? 'on' : ''}" data-txmode="explore">${t('x.explore')}</button><button class="${tx.mode === 'quiz' ? 'on' : ''}" data-txmode="quiz">${t('x.quiz')}</button>
    <label class="switch"><input type="checkbox" id="syncol" ${tx.colors ? 'checked' : ''}> ${t('x.colors')}</label></div>
  <section class="card reading ${tx.colors ? 'syn-on' : ''}">
    <div class="kicker">${t('x.sentence', tx.i + 1, x.s.length)}${st.ok + st.ko ? ` · ${t('x.questions', st.ok, st.ok + st.ko)}` : ''}</div>
    ${q ? `<div class="question">${t('x.tap')}: <b>${esc(ROLES[q.role].it)}</b> ${ar(ROLES[q.role].ar, 'small')}</div>` : tx.mode === 'quiz' ? `<div class="question okc">${t('x.complete')}</div>` : ''}
    <div class="ar-text" lang="ar" dir="rtl">${words}</div>
    ${speakBtn(sent.t.map(w => w[0]).join(' '))}
    ${legend}
    ${sel ? `<div class="gloss">${ar(sel[0])} <b>${esc(sel[2])}</b><div><span class="role g-${ROLES[sel[1]].g}">${esc(ROLES[sel[1]].it)}</span> ${ar(ROLES[sel[1]].ar, 'small')}</div>${sel[3] ? `<div class="note">${mixed(sel[3])}</div>` : ''}</div>` : `<p class="muted small">${tx.mode === 'quiz' ? t('x.answerHint') : t('x.exploreHint')}</p>`}
    ${tx.feedback ? `<div class="feedback">${tx.feedback}</div>` : ''}
    <button class="ghost" data-act="tx-tr">${tx.tr ? t('x.hideTr') : t('x.showTr')}</button>
    ${tx.tr ? `<p class="tr">${esc(sent.it)}</p>` : ''}
  </section>
  <div class="navrow">
    <button class="ghost" data-act="tx-prev" ${tx.i ? '' : 'disabled'}>${t('x.prev')}</button>
    <button class="primary" data-act="tx-next">${tx.i < x.s.length - 1 ? t('x.next') : t('x.end')}</button>
  </div>
  <details class="card"><summary>${t('x.whole')}</summary><div class="ar-text small-ar" lang="ar" dir="rtl">${x.s.map(s => esc(s.t.map(w => w[0]).join(' '))).join(' ۝ ')}</div>
    ${x.s.map(s => `<p class="tr">${esc(s.it)}</p>`).join('')}</details>
  ${(st.i || st.ok + st.ko) ? `<button class="ghost danger" data-act="reset-text">${t('x.reset')}</button>` : ''}`;
}
function textTap(k) {
  const x = TEXTS.find(y => y.id === param), sent = x.s[tx.i];
  tx.sel = k;
  if (tx.mode === 'quiz') {
    const q = tx.qs.find(y => !y.done);
    if (q) {
      const st = textState(x.id);
      const ok = sent.t[k][1] === q.role;
      tx.mark = {};
      sent.t.forEach((w, j) => { if (w[1] === q.role) tx.mark[j] = 'right'; });
      if (!ok) tx.mark[k] = 'wrong';
      tx.feedback = ok ? `<b class="okc">${t('x.right')}</b> ${mixed(sent.t[k][3] || '')}`
        : t('x.wrong', ar(sent.t[k][0], 'small'), esc(ROLES[sent.t[k][1]].it));
      q.done = true;
      if (ok) { st.ok++; addXP(3); } else { st.ko++; save(); }
    }
  }
  render();
}
function textMove(d) {
  const x = TEXTS.find(y => y.id === param);
  const st = textState(x.id);
  if (d > 0) st.i = Math.max(st.i, tx.i + 1);
  save();
  if (d > 0 && tx.i >= x.s.length - 1) { toast(t('x.done')); go('texts'); return; }
  tx.i = Math.max(0, Math.min(x.s.length - 1, tx.i + d));
  Object.assign(tx, { sel: null, qs: null, mark: null, feedback: null, tr: false });
  render(); window.scrollTo(0, 0);
}

// =====================================================================
// HOME E IMPOSTAZIONI
// =====================================================================
const YT_ID = 'Feu3XWrgodA';
function renderHome() {
  const xpT = S.xp[today()] || 0, goal = S.settings.goal;
  const V = S.verbs;
  const due = dueWords('all').length;
  const sdue = SENTENCES.filter(s => isDue(S.sent[s.id])).length, snew = SENTENCES.filter(s => !S.sent[s.id]).length;
  const tdone = TEXTS.filter(x => (S.texts[x.id]?.i || 0) >= x.s.length).length;
  const n = streak();
  return `
  <section class="hero">
    <div class="stats">
      <div class="stat"><b>🔥 ${n}</b><span>${t('home.streak', n)}</span></div>
      <div class="stat"><b>⭐ ${xpT}</b><span>${t('home.xp')}</span></div>
    </div>
    <div class="goal"><div class="bar"><i style="width:${Math.min(100, xpT / goal * 100)}%"></i></div><small>${t('home.goal', goal)}</small></div>
  </section>
  <section class="sections">
    <button class="tile big" data-go="verbs"><b>✒︎ ${t('nav.verbs')}</b><span>${V.ok + V.ko ? t('home.verbs', pct(V.ok, V.ok + V.ko), V.best) : t('home.verbs0')}</span></button>
    <button class="tile big" data-go="vocab"><b>🃏 ${t('nav.vocab')}</b><span>${due ? t('home.vocabDue', due) : t('home.vocabNew', newWordsLeft())}</span></button>
    <button class="tile big" data-go="sentences"><b>💬 ${t('nav.sentences')}</b><span>${sdue ? t('home.sentDue', sdue) : t('home.sentNew', snew)}</span></button>
    <button class="tile big" data-go="texts"><b>📜 ${t('nav.texts')}</b><span>${t('home.texts', tdone, TEXTS.length)}</span></button>
  </section>
  <section class="card yt">
    <div class="kicker">${t('yt.kicker')}</div>
    <h3>Ġej il-Milied <small class="muted">· Fonzu l-Fenek</small></h3>
    <div class="ytbox" id="ytbox">
      <button class="ytthumb" data-act="yt-play" aria-label="${t('yt.play')}" style="background-image:url('https://i.ytimg.com/vi/${YT_ID}/hqdefault.jpg')"><span class="ytplay">▶</span></button>
    </div>
    <p class="muted small">${t('yt.note').replace(/([\u0600-\u06FF][\u0600-\u06FF\u064B-\u0652\u0670 ]*)/g, '<span class="ar-in" lang="ar" dir="rtl">$1</span>')}</p>
  </section>`;
}
function renderSettings() {
  const st = S.settings;
  const num = (id, label, min, max) => `<label class="field">${label}<input type="number" id="${id}" min="${min}" max="${max}" value="${st[id]}"></label>`;
  return `<h2>${t('settings')}</h2>
  <div class="card">
    <h3>${t('o.lang')}</h3>
    <div class="chips">${Object.entries(LANGS).map(([k, l]) => `<button class="chip ${LANG === k ? 'on' : ''}" data-lang="${k}">${l.flag} ${l.name}</button>`).join('')}</div>
  </div>
  <div class="card">
    ${num('newPerDay', t('o.newPerDay'), 0, 50)}
    ${num('goal', t('o.goal'), 10, 1000)}
  </div>
  <div class="card">
    <h3>${t('o.sync')}</h3>
    <p class="muted">${t('o.syncText')}</p>
    <button class="ghost" data-act="export">${t('o.export')}</button>
    <label class="ghost filebtn">${t('o.import')}<input type="file" id="importfile" accept="application/json,.json" hidden></label>
  </div>
  <div class="card">
    <h3>${t('o.voice')}</h3>
    <p class="muted">${arVoice ? t('o.voiceFound', esc(arVoice.name)) : t('o.voiceNone')}</p>
  </div>
  <div class="card small muted"><p>${t('o.keys')}</p></div>
  <button class="ghost danger" data-act="reset-all">${t('o.reset')}</button>
  <p class="muted small center">${t('o.footer')}</p>`;
}

// =====================================================================
// NAVIGAZIONE ED EVENTI
// =====================================================================
let view = 'home', param = null;
const VIEWS = {
  home: renderHome, verbs: renderVerbs, vdrill: renderVDrill, table: renderTable,
  vocab: renderVocab, vcards: renderVCards, sentences: renderSentences, ssess: renderSSess,
  texts: renderTexts, reader: renderReader, settings: renderSettings,
};
const TAB_OF = { vdrill: 'verbs', table: 'verbs', vcards: 'vocab', ssess: 'sentences', reader: 'texts' };
const FULLSCREEN = ['vdrill', 'vcards', 'ssess'];
function go(v, p = null) { view = v; param = p; closeLangMenu(); render(); window.scrollTo(0, 0); }
function renderChrome() {
  $('nav.tabs').innerHTML = [['home', '☀︎'], ['verbs', '✒︎'], ['vocab', '🃏'], ['sentences', '💬'], ['texts', '📜']]
    .map(([k, i]) => `<button data-go="${k}"><span>${i}</span>${t('nav.' + k)}</button>`).join('');
  $('#langbtn').textContent = LANGS[LANG].flag;
  $('#langbtn').setAttribute('aria-label', t('language'));
  $('[data-go="settings"]').setAttribute('aria-label', t('settings'));
  $('#langmenu').innerHTML = Object.entries(LANGS).map(([k, l]) => `<button data-lang="${k}" class="${k === LANG ? 'on' : ''}">${l.flag} ${l.name}</button>`).join('');
}
function closeLangMenu() { $('#langmenu')?.classList.add('hidden'); }
function render() {
  document.body.dataset.view = view;
  document.body.classList.toggle('focus', FULLSCREEN.includes(view));
  $('#main').innerHTML = (VIEWS[view] || renderHome)();
  const tab = TAB_OF[view] || view;
  $$('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.go === tab));
  afterRender();
}
function afterRender() {
  $$('[data-say]').forEach(b => b.onclick = e => { e.stopPropagation(); speak(b.dataset.say); });
  const vsel = $('#verbsel'); if (vsel) vsel.onchange = () => { tableVerb = +vsel.value; render(); };
  const search = $('#vsearch');
  if (search) search.oninput = () => {
    vocabFilter = search.value.trim(); const pos = search.selectionStart; render();
    const s2 = $('#vsearch'); s2.focus(); s2.setSelectionRange(pos, pos);
  };
  const syn = $('#syncol'); if (syn) syn.onchange = () => { tx.colors = syn.checked; render(); };
  $$('.field input').forEach(inp => inp.onchange = () => {
    const v = Math.max(+inp.min, Math.min(+inp.max, Math.round(+inp.value || 0)));
    S.settings[inp.id] = v; inp.value = v; save();
  });
  const imp = $('#importfile'); if (imp) imp.onchange = () => importFile(imp.files[0]);
}

document.addEventListener('click', e => {
  if (!e.target.closest('#langmenu, #langbtn')) closeLangMenu();
  const el = e.target.closest('button, [data-go], .w, .tw, .flash');
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (el.id === 'langbtn') { $('#langmenu').classList.toggle('hidden'); return; }
  if (d.lang) { if (d.lang !== LANG) setLang(d.lang); else closeLangMenu(); return; }
  if (d.go === 'reader') return openText(d.p);
  if (d.go) return go(d.go, d.p || null);
  if (d.chip) {
    const arr = S.verbs[d.chip], val = d.chip === 'forms' ? +d.val : d.val;
    const i = arr.indexOf(val);
    if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); else toast(t('v.atLeastOne')); } else arr.push(val);
    save(); return render();
  }
  if (d.deck) { S.deck = d.deck; save(); return render(); }
  if (d.scfg) { S.sentCfg[d.scfg] = d.val; save(); return render(); }
  if (d.txmode) { tx.mode = d.txmode; Object.assign(tx, { qs: null, mark: null, feedback: null, sel: null }); return render(); }
  const act = d.act;
  if (act === 'yt-play') {
    $('#ytbox').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${YT_ID}?autoplay=1&rel=0" title="Ġej il-Milied" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    return;
  }
  if (act === 'export') return exportFile();
  if (act === 'reset-all') { if (confirm(t('o.resetConfirm'))) { S = structuredClone(DEFAULTS); save(); go('home'); } return; }
  // verbi
  if (act === 'vstart') { vrun = { d: makeDrill(), answered: false, ok: 0, total: 0, streak: 0 }; return go('vdrill'); }
  if (act === 'vquit') { vrun = null; return go('verbs'); }
  if (act === 'vnext') return nextDrill();
  if (el.classList.contains('opt')) return answerDrill(+d.k);
  // lessico
  if (act === 'vocab-start') return startVocab();
  if (act === 'vocab-more') {
    const n = freshWords(S.deck, 10).length;
    if (!n) return toast(t('l.noNew'));
    S.newIntro[today()] = Math.max(0, (S.newIntro[today()] || 0) - n); // lo studio extra non consuma la quota
    return startVocab(n);
  }
  if (act === 'vcquit') { vs = null; return go('vocab'); }
  if (act === 'card-new') return cardNew();
  if (d.g !== undefined) return cardGrade(+d.g);
  if (act === 'card-show') return cardShow();
  // frasi
  if (act === 'sstart') { ss = null; return startSentence(); }
  if (act === 'squit') { const n = ss?.n || 0; ss = null; if (n) toast(t('s.done', n)); return go('sentences'); }
  if (act === 'text-check' || act === 'order-check') return sentCheck();
  if (d.sg !== undefined) return sentGrade(+d.sg);
  if (d.pick !== undefined && ss && !ss.checked) { const x = ss.pool[+d.pick]; if (!ss.picked.includes(x)) ss.picked.push(x); return render(); }
  if (d.unpick !== undefined && ss && !ss.checked) { ss.picked.splice(+d.unpick, 1); return render(); }
  if (el.classList.contains('w') && ss) {
    const w = ss.s.w[+d.w];
    const g = $('.gloss'); g.innerHTML = `${ar(w[0])} <b>${esc(w[1])}</b> ${w[2] ? ar(w[2], 'small') : ''}<div class="note">${mixed(w[3])}</div>`;
    g.classList.remove('hidden');
    if (!el.classList.contains('peeked')) { el.classList.add('peeked'); ss.hints++; }
    return;
  }
  // testi
  if (el.classList.contains('tw')) return textTap(+d.tw);
  if (act === 'tx-tr') { tx.tr = !tx.tr; return render(); }
  if (act === 'tx-prev') return textMove(-1);
  if (act === 'tx-next') return textMove(1);
  if (act === 'reset-text') { delete S.texts[param]; save(); return openText(param); }
});

// Tastiera (PC)
document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === 'Escape') closeLangMenu();
  if (view === 'vdrill' && vrun) {
    if (/^[1-4]$/.test(k)) { e.preventDefault(); answerDrill(+k - 1); }
    else if ((k === 'Enter' || k === ' ') && vrun.answered) { e.preventDefault(); nextDrill(); }
  } else if (view === 'vcards' && vs && vs.queue[vs.pos]) {
    const it = vs.queue[vs.pos];
    if (it.isNew && (k === 'Enter' || k === ' ')) { e.preventDefault(); cardNew(); }
    else if (k === ' ' || k === 'Enter') { e.preventDefault(); cardShow(); }
    else if (/^[1-4]$/.test(k)) { e.preventDefault(); cardGrade(+k - 1); }
  } else if (view === 'ssess' && ss) {
    if (k === 'Enter' && !ss.checked && (ss.mode === 'tr' || ss.picked.length === ss.s.ar.split(' ').length)) { e.preventDefault(); sentCheck(); }
    else if (/^[1-3]$/.test(k) && ss.checked) { e.preventDefault(); sentGrade(+k - 1); }
  }
});

// ---------- Esporta / importa ----------
function exportFile() {
  const blob = new Blob([JSON.stringify({ app: 'arabo-colto', v: 3, at: new Date().toISOString(), state: S }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `muallim-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importFile(file) {
  if (!file) return;
  file.text().then(txt => {
    const data = JSON.parse(txt);
    if (data.app !== 'arabo-colto' || !data.state) throw new Error('formato');
    if (!confirm(t('o.importConfirm'))) return;
    let st = data.state.v ? data.state : migrateV1(data.state);
    if (st.v === 2) st = migrateV2(st);
    S = merge(structuredClone(DEFAULTS), st); save(); toast(t('o.imported')); go('home');
  }).catch(() => toast(t('o.badFile')));
}
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('show'), 2500);
}

// ---------- Avvio ----------
initVoice();
save(); // registra subito l'eventuale migrazione
renderChrome();
render();
if ('speechSynthesis' in window) setTimeout(() => { if (arVoice && !FULLSCREEN.includes(view)) render(); }, 800);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
