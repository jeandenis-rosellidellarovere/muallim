'use strict';
/* global PERSONS, IMP_PERSONS, FORMS, VERBS, ROMAN, TENSES, CLASSES, perfect, imperfect, imperative, participles, citation,
   VOCAB, DECKS, OLD_VOCAB_KEYS, SENTENCES, TEXTS, ROLES, ROLE_GROUPS */

// ---------- Stato ----------
const KEY = 'arabo-colto:v1'; // chiave storica: non cambiarla, contiene i progressi
const DEFAULTS = {
  v: 2,
  settings: { newPerDay: 8, goal: 60 },
  xp: {},              // { 'YYYY-MM-DD': n }
  cards: {},           // lessico: { parolaAraba: { due, iv, ef, reps, lapses } }
  newIntro: {},        // { 'YYYY-MM-DD': n parole nuove introdotte }
  deck: 'all',
  sent: {},            // frasi: { id: { due, iv, ef, reps, lapses } }
  sentCfg: { mode: 'tr', cat: 'all' },
  texts: {},           // { idTesto: { i: frase corrente, ok, ko } }
  verbs: {
    classes: ['sound', 'hamz', 'assim', 'hollow', 'def', 'gem'], forms: [1, 2, 3, 4, 5, 6, 7, 8, 10],
    tenses: ['perf', 'ind', 'sub', 'jus', 'imp'], kinds: ['conj', 'parse', 'form', 'root'],
    ok: 0, ko: 0, best: 0, byClass: {},
  },
};
let S = load();

function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* stato illeggibile: si riparte */ }
  if (!raw) return structuredClone(DEFAULTS);
  if (!raw.v) raw = migrateV1(raw);
  return merge(structuredClone(DEFAULTS), raw);
}
// Versione 1: carte indicizzate per posizione nel vecchio elenco, sessioni miste.
function migrateV1(old) {
  const cards = {};
  for (const [i, c] of Object.entries(old.cards || {})) { const k = OLD_VOCAB_KEYS[+i]; if (k) cards[k] = c; }
  const xp = { ...(old.xp || {}) };
  for (const d of Object.keys(old.sessions || {})) xp[d] = Math.max(xp[d] || 0, 1);
  return { v: 2, xp, cards, newIntro: old.newIntro || {}, settings: { goal: old.settings?.goal || 60 } };
}
function merge(base, extra) {
  for (const k of Object.keys(extra)) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && extra[k] && typeof extra[k] === 'object') base[k] = merge(base[k], extra[k]);
    else base[k] = extra[k];
  }
  return base;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Impossibile salvare i progressi'); } }

// ---------- Date e XP ----------
function today(offset = 0) {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function addXP(n) { if (!n) return; const t = today(); S.xp[t] = (S.xp[t] || 0) + n; save(); }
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
// Testo misto italiano/arabo: isola i tratti arabi perché il bidi non li rimescoli.
const mixed = s => esc(s).replace(/[\u0600-\u06FF](?:[\u0600-\u06FF\u064B-\u0652\u0670 ]*[\u0600-\u06FF\u064B-\u0652\u0670])?/g, m => `<span class="ar-in" lang="ar" dir="rtl">${m}</span>`);
const ar = (s, cls = '') => `<span class="ar ${cls}" lang="ar" dir="rtl">${esc(s)}</span>`;
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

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
const speakBtn = text => arVoice ? `<button class="icon-btn speak" data-say="${esc(text)}" aria-label="Ascolta">🔊</button>` : '';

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

// =====================================================================
// VERBI
// =====================================================================
const KINDS = {
  conj: { it: 'Coniuga', desc: 'dato il verbo, scegli la forma giusta' },
  parse: { it: 'Analizza', desc: 'data la forma, riconosci tempo e persona' },
  form: { it: 'Forme derivate', desc: 'riconosci forma (I–X) e categoria' },
  root: { it: 'Radice', desc: 'ritrova la radice di una forma debole' },
};
function verbPool() {
  const V = S.verbs;
  let pool = VERBS.filter(v => V.classes.includes(v.c) && V.forms.includes(v.f));
  if (!pool.length) pool = VERBS.filter(v => V.classes.includes(v.c));
  return pool.length ? pool : VERBS;
}
function tensePool() {
  const t = TENSES.filter(t => S.verbs.tenses.includes(t.id));
  return t.length ? t : TENSES;
}
function allForms(verb, tenses = TENSES) {
  const out = [];
  for (const t of tenses) for (const p of PERSONS) {
    const s = t.fn(verb, p.id);
    if (s) out.push({ s, t, p });
  }
  return out;
}
const classTag = v => v.c === 'sound' ? '' : ` · ${CLASSES[v.c].it.toLowerCase().replace(/i$/, 'o')}`;
const verbHead = v => `${ar(citation(v), 'big')}<div class="sub">${esc(v.it)} · forma ${ROMAN[v.f]}${esc(classTag(v))}</div>`;

// Colonna del paradigma per il riepilogo dopo la risposta
function tenseColumn(verb, t, hiPid) {
  const ps = t.id === 'imp' ? PERSONS.filter(p => IMP_PERSONS.includes(p.id)) : PERSONS;
  return `<details class="para"><summary>Paradigma: ${esc(t.it)}</summary><table class="conj mini"><tbody>${ps.map(p =>
    `<tr class="${p.id === hiPid ? 'hi' : ''}"><th>${ar(p.ar, 'small')}<small>${esc(p.it)}</small></th><td>${ar(t.fn(verb, p.id))}</td></tr>`).join('')}</tbody></table></details>`;
}
function ruleNote(v) { return v.c === 'sound' ? '' : `<p class="rule"><b>${esc(CLASSES[v.c].it.slice(0, -1) + 'o')}</b> ${ar(CLASSES[v.c].ar, 'small')}: ${mixed(CLASSES[v.c].rule)}</p>`; }

function drillConjugate() {
  const verb = pick(verbPool());
  const t = pick(tensePool());
  const persons = t.id === 'imp' ? PERSONS.filter(p => IMP_PERSONS.includes(p.id)) : PERSONS;
  const p = pick(persons);
  const answer = t.fn(verb, p.id);
  // Trappole: lo sbaglio tipico della classe (tema lungo/breve scambiato, و conservata…)
  const traps = uniq([t.fn(verb, p.id, { swap: true }), verb.drop && (t.id !== 'perf') ? t.fn(verb, p.id, { keepW: true }) : null].filter(s => s && s !== answer));
  const forms = allForms(verb);
  const near = shuffle(uniq(forms.filter(x => (x.p.id === p.id || x.t.id === t.id) && x.s !== answer).map(x => x.s)));
  const far = shuffle(uniq(forms.map(x => x.s).filter(s => s !== answer)));
  const opts = shuffle([answer, ...uniq([...traps.slice(0, 1), ...near, ...far]).filter(s => s !== answer).slice(0, 3)]);
  return {
    kind: 'Coniuga', verb,
    prompt: `${verbHead(verb)}<div class="ask">${esc(t.it)} — <b>${esc(p.it)}</b> ${ar(p.ar, 'small')}</div>`,
    options: opts.map(o => ({ html: ar(o), ok: o === answer })),
    explain: `${ar(answer)} · ${esc(t.it)}, ${esc(p.it)}${traps.length && opts.includes(traps[0]) ? `<br><span class="muted">${ar(traps[0], 'small')} è l\u2019errore tipico di questa classe.</span>` : ''}${ruleNote(verb)}${tenseColumn(verb, t, p.id)}`,
  };
}

function drillParse() {
  const verb = pick(verbPool());
  const tenses = tensePool();
  const forms = allForms(verb, tenses);
  const chosen = pick(forms);
  const all = allForms(verb);
  const label = x => `${x.t.short} · ${x.p.it}`;
  const valid = new Set(all.filter(x => x.s === chosen.s).map(label));
  const wrong = shuffle(uniq(all.map(label).filter(l => !valid.has(l))));
  const near = wrong.filter(l => l.startsWith(chosen.t.short) || l.endsWith(chosen.p.it));
  const distract = uniq([...shuffle(near).slice(0, 2), ...wrong]).slice(0, 3);
  const opts = shuffle([label(chosen), ...distract]);
  return {
    kind: 'Analizza', verb,
    prompt: `${ar(chosen.s, 'big')}<div class="sub">da ${ar(citation(verb), 'small')} (${esc(verb.it)}, forma ${ROMAN[verb.f]}${esc(classTag(verb))})</div>
      <div class="ask">Che tempo/modo e persona è?</div>`,
    options: opts.map(o => ({ html: esc(o), ok: valid.has(o) })),
    explain: `Valido: ${esc([...valid].join(' / '))}${valid.size > 1 ? '<br><span class="muted">La forma è ambigua: il contesto decide.</span>' : ''}${ruleNote(verb)}${tenseColumn(verb, chosen.t, chosen.p.id)}`,
  };
}

const CATS = [
  { id: 'perf', it: 'māḍī', fn: v => citation(v) },
  { id: 'impf', it: 'muḍāriʿ', fn: v => imperfect(v, '3ms') },
  { id: 'ms', it: 'maṣdar', fn: v => participles(v).ms },
  { id: 'ap', it: 'part. attivo', fn: v => participles(v).ap },
  { id: 'pp', it: 'part. passivo', fn: v => participles(v).pp },
];
function drillForm() {
  const pool = verbPool().filter(v => v.f > 1);
  const verb = pick(pool.length ? pool : VERBS.filter(v => v.f > 1));
  const cat = pick(CATS.filter(c => c.fn(verb)));
  const word = cat.fn(verb);
  const validCats = CATS.filter(c => c.fn(verb) === word).map(c => `${ROMAN[verb.f]} · ${c.it}`);
  const answer = `${ROMAN[verb.f]} · ${cat.it}`;
  const otherForms = shuffle(Object.keys(FORMS).filter(f => +f !== verb.f && +f !== 1));
  const otherCats = shuffle(CATS.filter(c => !validCats.includes(`${ROMAN[verb.f]} · ${c.it}`)));
  const distract = uniq([
    `${ROMAN[otherForms[0]]} · ${cat.it}`,
    otherCats[0] && `${ROMAN[verb.f]} · ${otherCats[0].it}`,
    `${ROMAN[otherForms[1]]} · ${(otherCats[1] || cat).it}`,
    `${ROMAN[otherForms[2]]} · ${cat.it}`,
  ].filter(Boolean)).filter(o => !validCats.includes(o)).slice(0, 3);
  const pts = participles(verb);
  return {
    kind: 'Forme derivate', verb,
    prompt: `${ar(word, 'big')}<div class="sub">radice ${ar([...verb.r].join(' ').replace(/ء/g, 'أ'), 'small')}</div><div class="ask">Forma e categoria?</div>`,
    options: shuffle([answer, ...distract]).map(o => ({ html: esc(o), ok: validCats.includes(o) })),
    explain: `${ar(citation(verb))} ${ar(imperfect(verb, '3ms'), 'small')} (forma ${ROMAN[verb.f]}, schema ${ar(FORMS[verb.f].pat, 'small')}): ${esc(verb.it)}.
      <div class="parts">${['ms', 'ap', 'pp'].map(k => pts[k] ? `<div><small>${{ ms: 'maṣdar', ap: 'part. attivo', pp: 'part. passivo' }[k]}</small>${ar(pts[k])}</div>` : '').join('')}</div>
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
  if (L[1] === L[2]) { out.add(L[0] + L[1] + 'و'); out.add(L[0] + 'و' + L[1]); out.add(L[0] + L[1] + 'ي'); }
  else { out.add(L[0] + L[1] + L[1]); }
  if (L[0] === 'و') out.add(L[1] + L[2] + 'و'); // يَعِدُ: «ع د و»?
  out.delete(r);
  return [...out];
}
const showRoot = r => [...r].join(' ').replace(/ء/g, 'أ');
function drillRoot() {
  let pool = verbPool().filter(v => v.c !== 'sound');
  if (!pool.length) pool = VERBS.filter(v => v.c !== 'sound');
  const verb = pick(pool);
  const cands = allForms(verb, tensePool());
  const pts = participles(verb);
  const extra = ['ap', 'pp', 'ms'].filter(k => pts[k] && verb.f > 1).map(k => ({ s: pts[k], lab: { ap: 'participio attivo', pp: 'participio passivo', ms: 'maṣdar' }[k] }));
  const all = [...cands.map(x => ({ s: x.s, lab: `${x.t.short}, ${x.p.it}` })), ...extra];
  const chosen = pick(all);
  const opts = shuffle([verb.r, ...shuffle(rootVariants(verb.r)).slice(0, 3)]);
  return {
    kind: 'Radice', verb,
    prompt: `${ar(chosen.s, 'big')}<div class="ask">Qual è la radice?</div>`,
    options: opts.map(o => ({ html: ar(showRoot(o)), ok: o === verb.r })),
    explain: `${ar(chosen.s)} = ${esc(chosen.lab)} di ${ar(citation(verb))} (${esc(verb.it)}, forma ${ROMAN[verb.f]}).${ruleNote(verb)}`,
  };
}
const DRILLS = { conj: drillConjugate, parse: drillParse, form: drillForm, root: drillRoot };
function makeDrill() {
  const kinds = S.verbs.kinds.length ? S.verbs.kinds : ['conj'];
  const weights = kinds.flatMap(k => k === 'conj' ? [k, k] : [k]);
  return DRILLS[pick(weights)]();
}

let vrun = null; // allenamento verbi in corso: { d, answered, ok, total, streak }

function renderVerbs() {
  const V = S.verbs;
  const chip = (group, val, label, on) => `<button class="chip ${on ? 'on' : ''}" data-chip="${group}" data-val="${val}">${label}</button>`;
  const cls = Object.entries(CLASSES).map(([k, c]) => chip('classes', k, `${esc(c.it)} ${ar(c.ar, 'tiny')}`, V.classes.includes(k))).join('');
  const forms = Object.keys(FORMS).map(f => chip('forms', f, ROMAN[f], V.forms.includes(+f))).join('');
  const tenses = TENSES.map(t => chip('tenses', t.id, esc(t.short), V.tenses.includes(t.id))).join('');
  const kinds = Object.entries(KINDS).map(([k, x]) => chip('kinds', k, esc(x.it), V.kinds.includes(k))).join('');
  const n = verbPool().length;
  const byc = Object.entries(V.byClass).filter(([, s]) => s.ok + s.ko > 0);
  return `<h2>Verbi</h2>
  <div class="stats">
    <div class="stat"><b>${V.ok + V.ko}</b><span>esercizi</span></div>
    <div class="stat"><b>${pct(V.ok, V.ok + V.ko)}%</b><span>corretti</span></div>
    <div class="stat"><b>🔥 ${V.best}</b><span>record di fila</span></div>
  </div>
  <button class="primary big-btn" data-act="vstart">Allenati ad oltranza</button>
  <p class="muted center small">${n} verbi nella selezione · ${VERBS.length} in tutto</p>
  <div class="card cfg">
    <h3>Classi</h3><div class="chips">${cls}</div>
    <h3>Forme</h3><div class="chips">${forms}</div>
    <h3>Tempi e modi</h3><div class="chips">${tenses}</div>
    <h3>Esercizi</h3><div class="chips">${kinds}</div>
  </div>
  ${byc.length ? `<div class="card"><h3>Per classe</h3>${byc.map(([c, s]) => `<div class="statrow"><span>${esc(CLASSES[c].it)}</span><div class="bar thin"><i style="width:${pct(s.ok, s.ok + s.ko)}%"></i></div><b>${pct(s.ok, s.ok + s.ko)}%</b></div>`).join('')}</div>` : ''}
  <h3>Le regole dei verbi deboli</h3>
  ${Object.entries(CLASSES).filter(([k]) => k !== 'sound').map(([, c]) => `<details class="card rulecard"><summary><b>${esc(c.it)}</b> ${ar(c.ar, 'small')}</summary><p>${mixed(c.rule)}</p></details>`).join('')}
  <button class="ghost" data-go="table">📋 Tabelle di coniugazione</button>`;
}

function renderVDrill() {
  if (!vrun) return '';
  const d = vrun.d;
  return `<div class="sess-top"><button class="icon-btn" data-act="vquit" aria-label="Esci">✕</button>
    <span class="score">✓ ${vrun.ok} / ${vrun.total}</span><span class="score">🔥 ${vrun.streak}</span></div>
    <section class="card drill">
    <div class="kicker">${esc(d.kind)}</div>
    <div class="prompt">${d.prompt}</div>
    <div class="options">${d.options.map((o, k) => `<button class="opt" data-k="${k}"><span class="key">${k + 1}</span>${o.html}</button>`).join('')}</div>
    <div class="feedback hidden"></div>
    <button class="primary hidden" data-act="vnext">Avanti ⏎</button>
  </section>`;
}
function answerDrill(k) {
  if (!vrun || vrun.answered) return;
  const o = vrun.d.options[k]; if (!o) return;
  vrun.answered = true; vrun.total++;
  const c = vrun.d.verb.c;
  S.verbs.byClass[c] = S.verbs.byClass[c] || { ok: 0, ko: 0 };
  if (o.ok) { vrun.ok++; vrun.streak++; S.verbs.ok++; S.verbs.byClass[c].ok++; S.verbs.best = Math.max(S.verbs.best, vrun.streak); addXP(3); }
  else { vrun.streak = 0; S.verbs.ko++; S.verbs.byClass[c].ko++; save(); }
  $$('.opt').forEach((b, j) => { if (vrun.d.options[j].ok) b.classList.add('right'); b.disabled = true; });
  if (!o.ok) $$('.opt')[k].classList.add('wrong');
  const fb = $('.feedback'); fb.innerHTML = (o.ok ? '<b class="okc">Esatto!</b> ' : '<b class="koc">Non è così.</b> ') + vrun.d.explain; fb.classList.remove('hidden');
  $('.score').textContent = `✓ ${vrun.ok} / ${vrun.total}`;
  $$('.score')[1].textContent = `🔥 ${vrun.streak}`;
  $('[data-act="vnext"]').classList.remove('hidden');
}
function nextDrill() { vrun.d = makeDrill(); vrun.answered = false; render(); window.scrollTo(0, 0); }

let tableVerb = 0;
function renderTable() {
  const v = VERBS[tableVerb];
  const pts = participles(v);
  const groups = Object.entries(CLASSES).map(([k, c]) => `<optgroup label="${esc(c.it)}">${VERBS.map((x, i) => x.c === k ? `<option value="${i}" ${i === tableVerb ? 'selected' : ''}>${ROMAN[x.f]} · ${citation(x)} — ${esc(x.it)}</option>` : '').join('')}</optgroup>`).join('');
  return `<button class="ghost back" data-go="verbs">← Verbi</button>
  <h2>Tabelle di coniugazione</h2>
  <select id="verbsel">${groups}</select>
  <div class="card">
    <div class="center">${ar(citation(v), 'huge')} ${speakBtn(citation(v))}<div class="sub">forma ${ROMAN[v.f]} · schema ${ar(FORMS[v.f].pat, 'small')} · ${esc(v.it)}${esc(classTag(v))}</div></div>
    <div class="parts">
      ${pts.ms ? `<div><small>maṣdar</small>${ar(pts.ms)}</div>` : ''}
      <div><small>part. attivo</small>${ar(pts.ap)}</div>
      ${pts.pp ? `<div><small>part. passivo</small>${ar(pts.pp)}</div>` : ''}
    </div>
    ${ruleNote(v)}
    <div class="scroll"><table class="conj">
      <thead><tr><th></th>${TENSES.map(t => `<th>${esc(t.short)}</th>`).join('')}</tr></thead>
      <tbody>${PERSONS.map(p => `<tr><th>${ar(p.ar, 'small')}<small>${esc(p.it)}</small></th>${TENSES.map(t => `<td>${t.fn(v, p.id) ? ar(t.fn(v, p.id)) : '—'}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
  </div>
  <h3>Le forme derivate</h3>
  <div class="scroll"><table class="forms">
    <thead><tr><th>Forma</th><th>māḍī</th><th>muḍāriʿ</th><th>maṣdar</th><th>Valore</th></tr></thead>
    <tbody>${Object.keys(FORMS).map(f => {
      const ex = { r: 'فعل', f: +f, v: { p: 'a', i: 'a' }, c: 'sound' };
      const p = participles(ex);
      return `<tr><td><b>${ROMAN[f]}</b></td><td>${ar(citation(ex))}</td><td>${ar(imperfect(ex, '3ms'))}</td><td>${f === '1' ? '—' : ar(p.ms)}</td><td class="small">${mixed(FORMS[f].semantics)}</td></tr>`;
    }).join('')}</tbody>
  </table></div>
  <div class="card small">
    <h3>Promemoria sui modi</h3>
    <p><b>manṣūb</b>: dopo ${ar('أَنْ، لَنْ، كَيْ، لِـ، حَتَّى')}.<br>
    <b>majzūm</b>: dopo ${ar('لَمْ، لَمَّا')}, ${ar('لَا')} proibitivo, ${ar('لِـ')} esortativo, nelle condizionali con ${ar('إِنْ')} e come risposta a un imperativo.<br>
    Le desinenze ${ar('ـُونَ / ـِينَ / ـَانِ')} perdono la ${ar('ن')} in entrambi i modi; ${ar('ـْنَ')} resta invariata.</p>
    <p class="muted">Non inclusi: forma IX, passivo, verbi doppiamente deboli (${ar('رَأَى، جَاءَ، أَتَى، وَقَى')}) e quadrilitteri.</p>
  </div>`;
}

// =====================================================================
// LESSICO
// =====================================================================
const deckWords = d => VOCAB.filter(v => d === 'all' || v[4] === d);
function dueWords(d = S.deck) { return deckWords(d).filter(v => isDue(S.cards[v[0]])).sort((a, b) => S.cards[a[0]].due.localeCompare(S.cards[b[0]].due)); }
function newWordsLeft() { return Math.max(0, S.settings.newPerDay - (S.newIntro[today()] || 0)); }
function freshWords(d = S.deck, n = newWordsLeft()) { return deckWords(d).filter(v => !S.cards[v[0]]).slice(0, n); }

let vs = null; // sessione di flashcard: { queue, pos, seen }
let vocabFilter = '';
function startVocab(extraNew = 0) {
  const due = dueWords().map(v => ({ w: v }));
  const fresh = freshWords(S.deck, extraNew || newWordsLeft()).map(v => ({ w: v, isNew: true }));
  // Le nuove intercalate ai ripassi
  const q = [];
  while (due.length || fresh.length) { q.push(...due.splice(0, 3)); if (fresh.length) q.push(fresh.shift()); }
  if (!q.length) { toast('Nulla da ripassare in questo mazzo'); return; }
  vs = { queue: q, pos: 0, done: 0 };
  go('vcards');
}
function renderVocab() {
  const started = Object.keys(S.cards).length;
  const mature = Object.values(S.cards).filter(c => c.iv >= 21).length;
  const due = dueWords().length, fresh = freshWords().length;
  const deckChip = (k, label, n) => `<button class="chip ${S.deck === k ? 'on' : ''}" data-deck="${k}">${esc(label)} <small>${n}</small></button>`;
  const rows = deckWords(S.deck).filter(v => !vocabFilter || (v[0] + v[1] + v[2] + v[3]).includes(vocabFilter));
  return `<h2>Lessico</h2>
  <div class="chips">${deckChip('all', 'Tutti', VOCAB.length)}${Object.entries(DECKS).map(([k, d]) => deckChip(k, d.it, deckWords(k).length)).join('')}</div>
  ${S.deck !== 'all' ? `<p class="muted small">${esc(DECKS[S.deck].desc)}</p>` : ''}
  <div class="stats">
    <div class="stat"><b>${started}/${VOCAB.length}</b><span>avviate</span></div>
    <div class="stat"><b>${mature}</b><span>consolidate</span></div>
    <div class="stat"><b>${due}</b><span>da ripassare</span></div>
  </div>
  <button class="primary big-btn" data-act="vocab-start" ${due + fresh ? '' : 'disabled'}>Flashcard: ${due} ripassi + ${fresh} nuove</button>
  <button class="ghost" data-act="vocab-more">＋ Studia altre 10 parole nuove</button>
  <input id="vsearch" type="search" placeholder="Cerca (arabo o italiano)…" value="${esc(vocabFilter)}">
  <div class="vlist">${rows.slice(0, 400).map(v => { const c = S.cards[v[0]]; return `<div class="vrow ${c ? '' : 'locked'}">
    ${ar(v[0])}<span><b>${esc(v[1])}</b><small>${v[2] ? ar(v[2], 'small') : ''} ${mixed(v[3])}</small></span>
    <span class="pill ${c && c.iv >= 21 ? 'ok' : ''}">${c ? (isDue(c) ? 'oggi' : c.iv + ' g') : 'nuova'}</span></div>`; }).join('')}</div>`;
}
function renderVCards() {
  if (!vs) return '';
  const it = vs.queue[vs.pos];
  if (!it) return renderVDone();
  const [w, itx, root, note, deck] = it.w;
  const c = S.cards[w];
  it.reverse ??= !it.isNew && (c?.reps || 0) >= 2 && Math.random() < 0.4;
  const front = it.reverse ? `<div class="it-big">${esc(itx)}</div>` : `${ar(w, 'huge')} ${speakBtn(w)}`;
  const back = `${it.reverse ? ar(w, 'huge') + speakBtn(w) : `<div class="it-big">${esc(itx)}</div>`}
    <div class="meta">${root ? `radice ${ar(root, 'small')}` : ''} ${note ? ' · ' + mixed(note) : ''}</div>`;
  return `<div class="sess-top"><button class="icon-btn" data-act="vcquit" aria-label="Esci">✕</button>
    <div class="bar"><i style="width:${vs.pos / vs.queue.length * 100}%"></i></div>
    <span class="muted">${vs.pos + 1}/${vs.queue.length}</span></div>
  <section class="card flash" data-act="card-show">
    <div class="kicker">${it.isNew ? '✨ Parola nuova' : it.reverse ? 'Italiano → arabo' : 'Ripasso'} · ${esc(DECKS[deck].it)}</div>
    ${front}
    <div class="reveal ${it.isNew ? 'open' : ''}">${back}</div>
    ${it.isNew ? `<button class="primary" data-act="card-new">L\u2019ho memorizzata ⏎</button>` :
      `<button class="primary show-btn" data-act="card-show">Mostra ␣</button>
      <div class="grades hidden">
        <button data-g="0" class="g0">Di nuovo<small>1</small></button><button data-g="1" class="g1">Difficile<small>2</small></button>
        <button data-g="2" class="g2">Bene<small>3</small></button><button data-g="3" class="g3">Facile<small>4</small></button>
      </div>`}
  </section>`;
}
function renderVDone() {
  const fresh = freshWords(S.deck, 10).length;
  return `<section class="card center done">
    <div class="trophy">🃏</div><h2>Mazzo ripassato</h2>
    <p>${vs.done} carte in questa sessione.</p>
    ${fresh ? `<button class="primary" data-act="vocab-more">Altre 10 parole nuove</button>` : ''}
    <button class="ghost" data-go="vocab">Torna al lessico</button>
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
let ss = null; // { s, mode, picked: [], hints, checked, n, ok }

function renderSentences() {
  const pool = sentPool();
  const seen = pool.filter(s => S.sent[s.id]).length, due = pool.filter(s => isDue(S.sent[s.id])).length;
  const chip = (grp, k, label) => `<button class="chip ${S.sentCfg[grp] === k ? 'on' : ''}" data-scfg="${grp}" data-val="${k}">${label}</button>`;
  return `<h2>Frasi</h2>
  <p class="muted">Frasi di una o due righe dal Corano e dagli hadith. Quelle sbagliate tornano prima, quelle sicure si diradano.</p>
  <div class="chips">${chip('cat', 'all', 'Tutte')}${chip('cat', 'Corano', 'Corano')}${chip('cat', 'Hadith', 'Hadith')}</div>
  <div class="chips">${chip('mode', 'tr', '✍︎ Traduci')}${chip('mode', 'order', '🧩 Ricomponi')}${chip('mode', 'mix', '🔀 Alterna')}</div>
  <div class="stats">
    <div class="stat"><b>${seen}/${pool.length}</b><span>affrontate</span></div>
    <div class="stat"><b>${due}</b><span>da ripassare</span></div>
  </div>
  <button class="primary big-btn" data-act="sstart">Esercitati ad oltranza</button>
  <h3>Tutte le frasi</h3>
  ${pool.map(s => { const c = S.sent[s.id]; return `<details class="card sent"><summary>${ar(s.ar, 'small')}<span class="pill ${c && c.iv >= 21 ? 'ok' : ''}">${c ? (isDue(c) ? 'oggi' : c.iv + ' g') : 'nuova'}</span></summary>
    <p class="muted small">${esc(s.src)}</p><p class="tr">${esc(s.it)}</p>${analysisTable(s)}</details>`; }).join('')}
  <p class="muted small">Testo coranico in ortografia corrente (non ʿuthmānī). Traduzioni di lavoro, volutamente letterali.</p>`;
}
function startSentence(prevId) {
  const s = nextSentence(prevId);
  const mode = S.sentCfg.mode === 'mix' ? pick(['tr', 'order']) : S.sentCfg.mode;
  const words = s.ar.split(' ');
  // per «Ricomponi»: almeno 3 parole, altrimenti si traduce
  ss = { s, mode: words.length >= 3 ? mode : 'tr', picked: [], pool: shuffle(words.map((w, i) => ({ w, i }))), hints: 0, checked: false, n: ss?.n || 0, ok: ss?.ok || 0 };
  if (ss.mode === 'order' && ss.pool.every((x, k) => x.i === k)) ss.pool.reverse();
  go('ssess');
}
function renderSSess() {
  if (!ss) return '';
  const s = ss.s, c = S.sent[s.id];
  const top = `<div class="sess-top"><button class="icon-btn" data-act="squit" aria-label="Esci">✕</button>
    <span class="score">${ss.n} ${ss.n === 1 ? 'frase' : 'frasi'}</span><span class="muted small">${c ? (isDue(c) ? 'ripasso' : 'già vista') : 'nuova'}</span></div>`;
  const solution = `<div class="solution ${ss.checked ? '' : 'hidden'}">
      <div class="ref"><b>Traduzione</b><p>${esc(s.it)}</p><small class="muted">${esc(s.src)}</small></div>
      ${analysisTable(s)}
      <div class="grades three">
        <button data-sg="0" class="g0">Da rivedere<small>1</small></button><button data-sg="1" class="g1">Parziale<small>2</small></button><button data-sg="2" class="g2">Bene<small>3</small></button>
      </div>
    </div>`;
  if (ss.mode === 'order') {
    const target = s.ar.split(' ');
    const ok = ss.picked.map(x => x.w).join(' ') === s.ar;
    return `${top}<section class="card reading">
      <div class="kicker">🧩 Ricomponi · ${esc(s.cat)}</div>
      <p class="it-prompt">«${esc(s.it)}»</p>
      <div class="ar-text answer-line" lang="ar" dir="rtl">${ss.picked.map((x, k) => `<button class="tok picked ${ss.checked ? (x.w === target[k] ? 'right' : 'wrong') : ''}" data-unpick="${k}">${esc(x.w)}</button>`).join(' ') || '<span class="muted small">tocca le parole nell\u2019ordine giusto</span>'}</div>
      <div class="ar-text bank" lang="ar" dir="rtl">${ss.pool.map((x, k) => `<button class="tok ${ss.picked.includes(x) ? 'used' : ''}" data-pick="${k}" ${ss.picked.includes(x) || ss.checked ? 'disabled' : ''}>${esc(x.w)}</button>`).join(' ')}</div>
      ${ss.checked ? `<p class="${ok ? 'okc' : 'koc'}"><b>${ok ? 'Ordine corretto!' : 'Ordine giusto:'}</b></p>${ok ? '' : `<div class="ar-text" lang="ar" dir="rtl">${esc(s.ar)}</div>`}${speakBtn(s.ar)}` :
        `<button class="primary" data-act="order-check" ${ss.picked.length === target.length ? '' : 'disabled'}>Controlla ⏎</button>`}
      ${solution}
    </section>`;
  }
  return `${top}<section class="card reading">
    <div class="kicker">✍︎ Traduci · ${esc(s.cat)}</div>
    <div class="ar-text" lang="ar" dir="rtl">${wordsHTML(s)}</div>
    ${speakBtn(s.ar)}
    <p class="muted small">Tocca una parola sottolineata per un aiuto. Poi scrivi la tua traduzione (o pensala) e confronta.</p>
    <div class="gloss hidden"></div>
    <textarea id="tr" rows="3" placeholder="La tua traduzione…" ${ss.checked ? 'readonly' : ''}></textarea>
    ${ss.checked ? '' : '<button class="primary" data-act="text-check">Confronta ⏎</button>'}
    ${solution}
  </section>`;
}
function wordsHTML(s) {
  // Rende cliccabili le parole che hanno un\u2019analisi (sequenze fino a 3 parole).
  const map = new Map(s.w.map((w, k) => [w[0], k]));
  const toks = s.ar.split(/(\s+|[،:؟.!])/).filter(t => t !== '');
  const isWord = t => !/^(\s+|[،:؟.!])$/.test(t);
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
let tx = null; // { id, i, mode: 'explore'|'quiz', colors, sel, q: { role, done } , qs: [...] }
function textState(id) { return S.texts[id] || (S.texts[id] = { i: 0, ok: 0, ko: 0 }); }
function renderTexts() {
  const cats = uniq(TEXTS.map(t => t.cat));
  return `<h2>Testi</h2>
  <p class="muted">Testi più lunghi per la sintassi: tocca le parole per vederne la funzione (iʿrāb), accendi i colori per vedere la struttura, poi mettiti alla prova con le domande.</p>
  ${cats.map(c => `<h3 class="lvl">${esc(c === 'Giornale' ? 'Giornali (fuṣḥā moderna)' : c)}</h3>` + TEXTS.filter(t => t.cat === c).map(t => {
    const st = S.texts[t.id];
    const p = st ? Math.min(st.i, t.s.length) : 0;
    return `<button class="row" data-go="reader" data-p="${t.id}">
      <span><b>${esc(t.title)}</b><small>${esc(t.src)}</small></span>
      <span class="pill ${p >= t.s.length ? 'ok' : ''}">${p >= t.s.length ? '✓' : `${p}/${t.s.length}`}</span></button>`;
  }).join('')).join('')}
  <p class="muted small">I brani di al-Ghazālī sono citati da memoria delle edizioni correnti: confrontali con un\u2019edizione critica prima di citarli. I testi giornalistici sono composti per l\u2019esercizio.</p>`;
}
function openText(id) {
  const st = textState(id);
  const t = TEXTS.find(x => x.id === id);
  tx = { id, i: Math.min(st.i, t.s.length - 1), mode: 'explore', colors: false, sel: null, tr: false };
  go('reader', id);
}
function makeQuestions(sent) {
  const roles = uniq(sent.t.map(x => x[1]).filter(r => r !== 'hr'));
  const prefer = roles.filter(r => r !== 'fi');
  return shuffle(prefer.length >= 2 ? prefer : roles).slice(0, 4).map(r => ({ role: r, done: false }));
}
function renderReader() {
  const t = TEXTS.find(x => x.id === param);
  if (!t || !tx) return '';
  const sent = t.s[tx.i];
  if (tx.mode === 'quiz' && !tx.qs) tx.qs = makeQuestions(sent);
  const q = tx.mode === 'quiz' ? tx.qs.find(x => !x.done) : null;
  const sel = tx.sel != null ? sent.t[tx.sel] : null;
  const words = sent.t.map((w, k) => {
    const cls = ['tw', 'g-' + ROLES[w[1]].g];
    if (k === tx.sel) cls.push('sel');
    if (tx.mark && tx.mark[k]) cls.push(tx.mark[k]);
    return `<span class="${cls.join(' ')}" data-tw="${k}">${esc(w[0])}</span>`;
  }).join(' ');
  const legend = tx.colors ? `<div class="legend">${Object.entries(ROLE_GROUPS).map(([g, l]) => `<span class="g-${g}">${esc(l)}</span>`).join('')}</div>` : '';
  const st = textState(t.id);
  return `<button class="ghost back" data-go="texts">← Testi</button>
  <div class="kicker">${esc(t.cat)} · ${esc(t.src)}</div>
  <h2>${esc(t.title)}</h2>
  <p class="muted small">${mixed(t.intro)}</p>
  <div class="seg"><button class="${tx.mode === 'explore' ? 'on' : ''}" data-txmode="explore">🔎 Esplora</button><button class="${tx.mode === 'quiz' ? 'on' : ''}" data-txmode="quiz">❓ Domande</button>
    <label class="switch"><input type="checkbox" id="syncol" ${tx.colors ? 'checked' : ''}> colori</label></div>
  <section class="card reading ${tx.colors ? 'syn-on' : ''}">
    <div class="kicker">Frase ${tx.i + 1}/${t.s.length}${st.ok + st.ko ? ` · domande ✓ ${st.ok}/${st.ok + st.ko}` : ''}</div>
    ${q ? `<div class="question">Tocca: <b>${esc(ROLES[q.role].it)}</b> ${ar(ROLES[q.role].ar, 'small')}</div>` : tx.mode === 'quiz' ? '<div class="question okc">Frase completata ✓</div>' : ''}
    <div class="ar-text" lang="ar" dir="rtl">${words}</div>
    ${speakBtn(sent.t.map(w => w[0]).join(' '))}
    ${legend}
    ${sel ? `<div class="gloss">${ar(sel[0])} <b>${esc(sel[2])}</b><div><span class="role g-${ROLES[sel[1]].g}">${esc(ROLES[sel[1]].it)}</span> ${ar(ROLES[sel[1]].ar, 'small')}</div>${sel[3] ? `<div class="note">${mixed(sel[3])}</div>` : ''}</div>` : `<p class="muted small">${tx.mode === 'quiz' ? 'Rispondi toccando una parola del testo.' : 'Tocca una parola per la sua funzione sintattica.'}</p>`}
    ${tx.feedback ? `<div class="feedback">${tx.feedback}</div>` : ''}
    <button class="ghost" data-act="tx-tr">${tx.tr ? 'Nascondi traduzione' : 'Mostra traduzione'}</button>
    ${tx.tr ? `<p class="tr">${esc(sent.it)}</p>` : ''}
  </section>
  <div class="navrow">
    <button class="ghost" data-act="tx-prev" ${tx.i ? '' : 'disabled'}>← Precedente</button>
    <button class="primary" data-act="tx-next">${tx.i < t.s.length - 1 ? 'Successiva →' : 'Fine ✓'}</button>
  </div>
  <details class="card"><summary>Tutto il testo</summary><div class="ar-text small-ar" lang="ar" dir="rtl">${t.s.map(s => esc(s.t.map(w => w[0]).join(' '))).join(' ۝ ')}</div>
    ${t.s.map(s => `<p class="tr">${esc(s.it)}</p>`).join('')}</details>
  ${(st.i || st.ok + st.ko) ? `<button class="ghost danger" data-act="reset-text">Ricomincia questo testo</button>` : ''}`;
}
function textTap(k) {
  const t = TEXTS.find(x => x.id === param), sent = t.s[tx.i];
  tx.sel = k;
  if (tx.mode === 'quiz') {
    const q = tx.qs.find(x => !x.done);
    if (q) {
      const st = textState(t.id);
      const ok = sent.t[k][1] === q.role;
      tx.mark = {};
      sent.t.forEach((w, j) => { if (w[1] === q.role) tx.mark[j] = 'right'; });
      if (!ok) tx.mark[k] = 'wrong';
      tx.feedback = ok ? `<b class="okc">Esatto!</b> ${mixed(sent.t[k][3] || '')}`
        : `<b class="koc">No:</b> ${ar(sent.t[k][0], 'small')} è ${esc(ROLES[sent.t[k][1]].it)}. La risposta è evidenziata in verde.`;
      q.done = true;
      if (ok) { st.ok++; addXP(3); } else { st.ko++; save(); }
    }
  }
  render();
}
function textMove(d) {
  const t = TEXTS.find(x => x.id === param);
  const st = textState(t.id);
  if (d > 0) st.i = Math.max(st.i, tx.i + 1);
  save();
  if (d > 0 && tx.i >= t.s.length - 1) { toast('Testo completato'); go('texts'); return; }
  tx.i = Math.max(0, Math.min(t.s.length - 1, tx.i + d));
  Object.assign(tx, { sel: null, qs: null, mark: null, feedback: null, tr: false });
  render(); window.scrollTo(0, 0);
}

// =====================================================================
// HOME
// =====================================================================
function renderHome() {
  const xpT = S.xp[today()] || 0, goal = S.settings.goal;
  const V = S.verbs;
  const due = dueWords('all').length;
  const sdue = SENTENCES.filter(s => isDue(S.sent[s.id])).length, snew = SENTENCES.filter(s => !S.sent[s.id]).length;
  const tdone = TEXTS.filter(t => (S.texts[t.id]?.i || 0) >= t.s.length).length;
  return `
  <section class="hero">
    <div class="stats">
      <div class="stat"><b>🔥 ${streak()}</b><span>${streak() === 1 ? 'giorno' : 'giorni'} di fila</span></div>
      <div class="stat"><b>⭐ ${xpT}</b><span>XP oggi</span></div>
    </div>
    <div class="goal"><div class="bar"><i style="width:${Math.min(100, xpT / goal * 100)}%"></i></div><small>obiettivo ${goal} XP</small></div>
  </section>
  <section class="sections">
    <button class="tile big" data-go="verbs"><b>✒︎ Verbi</b><span>${V.ok + V.ko ? `${pct(V.ok, V.ok + V.ko)}% corretti · record ${V.best}` : 'Coniugazione ad oltranza, deboli inclusi'}</span></button>
    <button class="tile big" data-go="vocab"><b>🃏 Lessico</b><span>${due ? `${due} ${due === 1 ? 'carta' : 'carte'} da ripassare` : `${newWordsLeft()} parole nuove oggi`}</span></button>
    <button class="tile big" data-go="sentences"><b>💬 Frasi</b><span>${sdue ? `${sdue} da ripassare` : `${snew} nuove dal Corano e dagli hadith`}</span></button>
    <button class="tile big" data-go="texts"><b>📜 Testi</b><span>${tdone}/${TEXTS.length} completati · sintassi interattiva</span></button>
  </section>`;
}

// =====================================================================
// IMPOSTAZIONI
// =====================================================================
function renderSettings() {
  const st = S.settings;
  const num = (id, label, min, max) => `<label class="field">${label}<input type="number" id="${id}" min="${min}" max="${max}" value="${st[id]}"></label>`;
  return `<h2>Impostazioni</h2>
  <div class="card">
    ${num('newPerDay', 'Parole nuove al giorno (flashcard)', 0, 50)}
    ${num('goal', 'Obiettivo XP giornaliero', 10, 1000)}
  </div>
  <div class="card">
    <h3>Progressi tra telefono e PC</h3>
    <p class="muted">I progressi sono salvati su questo dispositivo. Per spostarli: esporta qui, poi importa il file sull\u2019altro dispositivo.</p>
    <button class="ghost" data-act="export">⬇︎ Esporta progressi</button>
    <label class="ghost filebtn">⬆︎ Importa progressi<input type="file" id="importfile" accept="application/json,.json" hidden></label>
  </div>
  <div class="card">
    <h3>Voce araba</h3>
    <p class="muted">${arVoice ? `Voce trovata: ${esc(arVoice.name)}.` : 'Nessuna voce araba installata: su Android aggiungila da Impostazioni → Sintesi vocale (Google) → Installa dati vocali → Arabo.'}</p>
  </div>
  <div class="card small muted">
    <p>Sul PC: nei verbi i tasti <b>1–4</b> scelgono la risposta e <b>Invio</b> va avanti; nelle flashcard <b>Spazio</b> gira la carta e <b>1–4</b> danno il voto.</p>
  </div>
  <button class="ghost danger" data-act="reset-all">Azzera tutti i progressi</button>
  <p class="muted small center">Muʿallim · funziona offline</p>`;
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
function go(v, p = null) { view = v; param = p; render(); window.scrollTo(0, 0); }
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
  const el = e.target.closest('button, [data-go], .w, .tw, .flash');
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.go === 'reader') return openText(d.p);
  if (d.go) return go(d.go, d.p || null);
  if (d.chip) {
    const arr = S.verbs[d.chip], val = d.chip === 'forms' ? +d.val : d.val;
    const i = arr.indexOf(val);
    if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); else toast('Lascia almeno una voce'); } else arr.push(val);
    save(); return render();
  }
  if (d.deck) { S.deck = d.deck; save(); return render(); }
  if (d.scfg) { S.sentCfg[d.scfg] = d.val; save(); return render(); }
  if (d.txmode) { tx.mode = d.txmode; Object.assign(tx, { qs: null, mark: null, feedback: null, sel: null }); return render(); }
  const act = d.act;
  // generali
  if (act === 'export') return exportFile();
  if (act === 'reset-all') { if (confirm('Cancellare davvero tutti i progressi?')) { S = structuredClone(DEFAULTS); save(); go('home'); } return; }
  // verbi
  if (act === 'vstart') { vrun = { d: makeDrill(), answered: false, ok: 0, total: 0, streak: 0 }; return go('vdrill'); }
  if (act === 'vquit') { vrun = null; return go('verbs'); }
  if (act === 'vnext') return nextDrill();
  if (el.classList.contains('opt')) return answerDrill(+d.k);
  // lessico
  if (act === 'vocab-start') return startVocab();
  if (act === 'vocab-more') {
    const n = freshWords(S.deck, 10).length;
    if (!n) return toast('Nessuna parola nuova in questo mazzo');
    S.newIntro[today()] = Math.max(0, (S.newIntro[today()] || 0) - n); // lo studio extra non consuma la quota di domani
    return startVocab(n);
  }
  if (act === 'vcquit') { vs = null; return go('vocab'); }
  if (act === 'card-new') return cardNew();
  if (d.g !== undefined) return cardGrade(+d.g);
  if (act === 'card-show') return cardShow();
  // frasi
  if (act === 'sstart') { ss = null; return startSentence(); }
  if (act === 'squit') { const n = ss?.n || 0; ss = null; if (n) toast(n === 1 ? '1 frase esercitata' : `${n} frasi esercitate`); return go('sentences'); }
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
  const blob = new Blob([JSON.stringify({ app: 'arabo-colto', v: 2, at: new Date().toISOString(), state: S }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `muallim-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importFile(file) {
  if (!file) return;
  file.text().then(txt => {
    const data = JSON.parse(txt);
    if (data.app !== 'arabo-colto' || !data.state) throw new Error('formato');
    if (!confirm('Sostituire i progressi di questo dispositivo con quelli del file?')) return;
    const st = data.state.v ? data.state : migrateV1(data.state);
    S = merge(structuredClone(DEFAULTS), st); save(); toast('Progressi importati'); go('home');
  }).catch(() => toast('File non valido'));
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2500);
}

// ---------- Avvio ----------
initVoice();
save(); // registra subito l\u2019eventuale migrazione
render();
if ('speechSynthesis' in window) setTimeout(() => { if (arVoice && !FULLSCREEN.includes(view)) render(); }, 800);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
