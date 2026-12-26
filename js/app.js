'use strict';
/* global PERSONS, FORMS, VERBS, ROMAN, TENSES, perfect, imperfect, imperative, participles, citation, TEXTS, VOCAB */

// ---------- Stato ----------
const KEY = 'arabo-colto:v1';
const DEFAULTS = {
  settings: { newPerDay: 4, reviewsPerSession: 10, drillsPerSession: 5, sentencesPerSession: 2, goal: 60 },
  xp: {},            // { 'YYYY-MM-DD': n }
  sessions: {},      // { 'YYYY-MM-DD': n sessioni completate }
  cards: {},         // { indiceVocab: { due, iv, ef, reps, lapses } }
  newIntro: {},      // { 'YYYY-MM-DD': n parole nuove introdotte }
  texts: {},         // { idTesto: indice prossima frase }
  drillStats: { ok: 0, ko: 0 },
};
let S = load();

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw) return merge(structuredClone(DEFAULTS), raw);
  } catch (e) { /* stato corrotto: si riparte */ }
  return structuredClone(DEFAULTS);
}
function merge(base, extra) {
  for (const k of Object.keys(extra)) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) base[k] = merge(base[k], extra[k]);
    else base[k] = extra[k];
  }
  return base;
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

// ---------- Date ----------
function today(offset = 0) {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function addXP(n) { const t = today(); S.xp[t] = (S.xp[t] || 0) + n; save(); }
const days = n => n === 1 ? '1 giorno' : n + ' giorni';
function streak() {
  const active = d => (S.sessions[d] || 0) > 0;
  let n = 0, off = active(today()) ? 0 : -1;
  while (active(today(off))) { n++; off--; }
  return n;
}

// ---------- Utilità ----------
const $ = (sel, el = document) => el.querySelector(sel);
const rand = n => Math.floor(Math.random() * n);
const pick = arr => arr[rand(arr.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
// Testo misto italiano/arabo: isola i tratti arabi perché il bidi non li rimescoli.
const mixed = s => esc(s).replace(/[\u0600-\u06FF](?:[\u0600-\u06FF\u064B-\u0652\u0670 ]*[\u0600-\u06FF\u064B-\u0652\u0670])?/g, m => `<span class="ar-in" lang="ar" dir="rtl">${m}</span>`);
const ar = (s, cls = '') => `<span class="ar ${cls}" lang="ar" dir="rtl">${esc(s)}</span>`;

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
function dueCards() {
  const t = today();
  return Object.entries(S.cards).filter(([, c]) => c.due <= t).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([i]) => +i);
}
function newCardsAvailable() {
  const introduced = S.newIntro[today()] || 0;
  const left = Math.max(0, S.settings.newPerDay - introduced);
  const ids = [];
  for (let i = 0; i < VOCAB.length && ids.length < left; i++) if (!S.cards[i]) ids.push(i);
  return ids;
}
function grade(i, g) { // g: 0 di nuovo, 1 difficile, 2 bene, 3 facile
  const c = S.cards[i] || { iv: 0, ef: 2.5, reps: 0, lapses: 0 };
  if (g === 0) { c.reps = 0; c.lapses++; c.iv = 1; c.ef = Math.max(1.3, c.ef - 0.2); }
  else {
    let iv = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.round(c.iv * c.ef);
    if (g === 1) { iv = Math.max(1, Math.round(c.iv * 1.2) || 1); c.ef = Math.max(1.3, c.ef - 0.15); }
    if (g === 3) { iv = Math.round(iv * 1.3) + 1; c.ef += 0.15; }
    c.iv = iv; c.reps++;
  }
  c.due = today(c.iv);
  S.cards[i] = c; save();
}

// ---------- Esercizi di grammatica ----------
function allForms(verb) {
  const out = [];
  for (const t of TENSES) for (const p of PERSONS) {
    const s = t.fn(verb, p.id);
    if (s) out.push({ s, t, p });
  }
  return out;
}

function drillConjugate() {
  const verb = pick(VERBS);
  const t = pick(TENSES);
  const persons = t.id === 'imp' ? PERSONS.filter(p => p.id.startsWith('2')) : PERSONS;
  const p = pick(persons);
  const answer = t.fn(verb, p.id);
  const pool = shuffle([...new Set(allForms(verb).map(x => x.s).filter(s => s !== answer))]);
  const opts = shuffle([answer, ...pool.slice(0, 3)]);
  return {
    kind: 'Coniugazione',
    prompt: `${ar(citation(verb), 'big')}<div class="sub">${esc(verb.it)} · forma ${ROMAN[verb.f]}</div>
      <div class="ask">${esc(t.it)} — <b>${esc(p.it)}</b> ${ar(p.ar, 'small')}</div>`,
    options: opts.map(o => ({ html: ar(o), ok: o === answer })),
    explain: `${ar(answer)} · ${esc(t.it)}, ${esc(p.it)}`,
  };
}

function drillParse() {
  const verb = pick(VERBS);
  const forms = allForms(verb);
  const chosen = pick(forms);
  const label = x => `${x.t.it.split(' (')[0]} · ${x.p.it}`;
  const valid = new Set(forms.filter(x => x.s === chosen.s).map(label));
  const wrong = shuffle([...new Set(forms.map(label).filter(l => !valid.has(l)))]);
  const near = wrong.filter(l => l.startsWith(chosen.t.it.split(' (')[0]) || l.endsWith(chosen.p.it));
  const distract = [...new Set([...shuffle(near).slice(0, 2), ...wrong])].slice(0, 3);
  const opts = shuffle([label(chosen), ...distract]);
  return {
    kind: 'Analisi',
    prompt: `${ar(chosen.s, 'big')}<div class="sub">da ${ar(citation(verb), 'small')} (${esc(verb.it)}, forma ${ROMAN[verb.f]})</div>
      <div class="ask">Che tempo/modo e persona è?</div>`,
    options: opts.map(o => ({ html: esc(o), ok: valid.has(o) })),
    explain: `Valido: ${esc([...valid].join(' / '))}`,
  };
}

const CATS = [
  { id: 'perf', it: 'māḍī', fn: v => citation(v) },
  { id: 'impf', it: 'muḍāriʿ', fn: v => imperfect(v, '3ms') },
  { id: 'ms', it: 'maṣdar', fn: v => participles(v).ms },
  { id: 'ap', it: 'participio attivo', fn: v => participles(v).ap },
  { id: 'pp', it: 'participio passivo', fn: v => participles(v).pp },
];
function drillForm() {
  const verb = pick(VERBS.filter(v => v.f > 1));
  const cat = pick(CATS.filter(c => c.fn(verb)));
  const word = cat.fn(verb);
  const answer = `${ROMAN[verb.f]} · ${cat.it}`;
  const otherForms = shuffle(Object.keys(FORMS).filter(f => +f !== verb.f && +f !== 1));
  const otherCats = shuffle(CATS.filter(c => c.id !== cat.id));
  const distract = [
    `${ROMAN[otherForms[0]]} · ${cat.it}`,
    `${ROMAN[verb.f]} · ${otherCats[0].it}`,
    `${ROMAN[otherForms[1]]} · ${otherCats[1].it}`,
  ];
  return {
    kind: 'Forme derivate',
    prompt: `${ar(word, 'big')}<div class="sub">radice ${ar([...verb.r].join(' '), 'small')}</div>
      <div class="ask">Forma e categoria?</div>`,
    options: shuffle([answer, ...distract]).map(o => ({ html: esc(o), ok: o === answer })),
    explain: `${ar(citation(verb))} (forma ${ROMAN[verb.f]}, schema ${ar(FORMS[verb.f].pat, 'small')}): ${esc(verb.it)}. ${mixed(FORMS[verb.f].semantics)}`,
  };
}
const makeDrill = () => pick([drillConjugate, drillConjugate, drillParse, drillForm, drillForm])();

// ---------- Percorso testi ----------
function textDone(t) { return (S.texts[t.id] || 0) >= t.s.length; }
function currentText() { return TEXTS.find(t => !textDone(t)) || null; }
function nextSentences(n) {
  const out = [];
  for (const t of TEXTS) {
    let i = S.texts[t.id] || 0;
    while (i < t.s.length && out.length < n) out.push({ t, i: i++ });
    if (out.length >= n) break;
  }
  return out;
}

// ---------- Sessione ----------
let session = null;

function buildSession() {
  const st = S.settings;
  const reviews = dueCards().slice(0, st.reviewsPerSession).map(i => ({ type: 'card', i }));
  const fresh = newCardsAvailable().map(i => ({ type: 'new', i }));
  const drills = Array.from({ length: st.drillsPerSession }, () => ({ type: 'drill', d: makeDrill() }));
  const reading = nextSentences(st.sentencesPerSession).map(x => ({ type: 'text', ...x }));
  // Intreccia: lessico e grammatica alternati, lettura alla fine.
  const vocab = [...fresh, ...reviews];
  const mixed = [];
  while (vocab.length || drills.length) {
    mixed.push(...vocab.splice(0, 3));
    if (drills.length) mixed.push(drills.shift());
  }
  return { queue: [...mixed, ...reading], pos: 0, xp: 0, ok: 0, total: 0, free: false };
}

function startSession(custom) {
  session = custom || buildSession();
  if (!session.queue.length) { toast('Niente da fare: tutto ripassato!'); return; }
  go('session');
}

function sessionItem() { return session.queue[session.pos]; }
function advance(xp = 0) {
  session.xp += xp; addXP(xp);
  session.pos++;
  if (session.pos >= session.queue.length) finishSession(); else render();
}
function finishSession() {
  if (!session.free) { const t = today(); S.sessions[t] = (S.sessions[t] || 0) + 1; save(); }
  const s = session; session = null;
  view = 'done'; renderDone(s);
}

// ---------- Navigazione ----------
let view = 'home', param = null;
function go(v, p = null) { view = v; param = p; render(); window.scrollTo(0, 0); }

function render() {
  const main = $('#main');
  document.body.dataset.view = view;
  const fn = { home: renderHome, session: renderSession, texts: renderTexts, reader: renderReader, grammar: renderGrammar, vocab: renderVocab, settings: renderSettings }[view];
  main.innerHTML = fn ? fn() : '';
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.go === view || (view === 'reader' && b.dataset.go === 'texts')));
  afterRender();
}

// ---------- Home ----------
function renderHome() {
  const xpT = S.xp[today()] || 0, goal = S.settings.goal;
  const due = dueCards().length, nw = newCardsAvailable().length;
  const ct = currentText();
  const doneToday = (S.sessions[today()] || 0) > 0;
  const learned = Object.keys(S.cards).length;
  return `
  <section class="hero">
    <div class="stats">
      <div class="stat"><b>🔥 ${streak()}</b><span>${streak() === 1 ? 'giorno' : 'giorni'} di fila</span></div>
      <div class="stat"><b>⭐ ${xpT}</b><span>XP oggi</span></div>
      <div class="stat"><b>📚 ${learned}</b><span>parole avviate</span></div>
    </div>
    <div class="goal"><div class="bar"><i style="width:${Math.min(100, xpT / goal * 100)}%"></i></div><small>obiettivo ${goal} XP</small></div>
    <button class="primary big-btn" data-act="start">${doneToday ? 'Un\u2019altra sessione' : 'Inizia la lezione di oggi'}</button>
    <p class="muted center">≈ 10 minuti · ${Math.min(due, S.settings.reviewsPerSession)} ripassi · ${nw} parole nuove · ${S.settings.drillsPerSession} esercizi · ${S.settings.sentencesPerSession} frasi</p>
  </section>
  ${ct ? `<section class="card">
    <div class="kicker">${esc(ct.cat)} · livello ${ct.level}</div>
    <h3>${esc(ct.title)}</h3>
    <p class="muted">${mixed(ct.intro)}</p>
    <div class="bar thin"><i style="width:${(S.texts[ct.id] || 0) / ct.s.length * 100}%"></i></div>
    <button class="ghost" data-go="reader" data-p="${ct.id}">Apri il testo</button>
  </section>` : `<section class="card"><h3>Percorso completato 🎓</h3><p class="muted">Hai tradotto tutti i testi. Rileggili dalla scheda Testi.</p></section>`}
  <section class="grid2">
    <button class="tile" data-act="free-drill"><b>🧩 Allenamento</b><span>10 esercizi su tempi, modi e forme</span></button>
    <button class="tile" data-act="review" ${due ? '' : 'disabled'}><b>🃏 Solo ripasso</b><span>${due} carte da ripassare</span></button>
  </section>`;
}

// ---------- Sessione: rendering ----------
function progressBar() {
  return `<div class="sess-top"><button class="icon-btn" data-act="quit" aria-label="Esci">✕</button>
    <div class="bar"><i style="width:${session.pos / session.queue.length * 100}%"></i></div>
    <span class="muted">${session.pos + 1}/${session.queue.length}</span></div>`;
}
function renderSession() {
  const it = sessionItem();
  if (!it) return '';
  const body = it.type === 'drill' ? renderDrill(it.d) : it.type === 'text' ? renderTextStep(it) : renderCard(it);
  return progressBar() + body;
}

function renderCard(it) {
  const [w, itx, root, note] = VOCAB[it.i];
  const isNew = it.type === 'new';
  const reverse = !isNew && (S.cards[it.i]?.reps || 0) >= 2 && Math.random() < 0.4;
  it.reverse ??= reverse;
  const front = it.reverse ? `<div class="it-big">${esc(itx)}</div>` : `${ar(w, 'huge')} ${speakBtn(w)}`;
  const back = `${it.reverse ? ar(w, 'huge') + speakBtn(w) : `<div class="it-big">${esc(itx)}</div>`}
    <div class="meta">${root ? `radice ${ar(root, 'small')}` : ''} ${note ? ' · ' + mixed(note) : ''}</div>`;
  return `<section class="card flash">
    <div class="kicker">${isNew ? '✨ Parola nuova' : it.reverse ? 'Lessico · italiano → arabo' : 'Lessico · ripasso'}</div>
    ${front}
    <div class="reveal ${isNew ? 'open' : ''}">${back}</div>
    ${isNew ? `<button class="primary" data-act="card-new">L\u2019ho memorizzata</button>` :
      `<button class="primary show-btn" data-act="card-show">Mostra</button>
      <div class="grades hidden">
        <button data-g="0" class="g0">Di nuovo</button><button data-g="1" class="g1">Difficile</button>
        <button data-g="2" class="g2">Bene</button><button data-g="3" class="g3">Facile</button>
      </div>`}
  </section>`;
}

function renderDrill(d) {
  return `<section class="card drill">
    <div class="kicker">${esc(d.kind)}</div>
    <div class="prompt">${d.prompt}</div>
    <div class="options">${d.options.map((o, k) => `<button class="opt" data-k="${k}">${o.html}</button>`).join('')}</div>
    <div class="feedback hidden"></div>
    <button class="primary hidden" data-act="next">Continua</button>
  </section>`;
}

function renderTextStep(it) {
  const s = it.t.s[it.i];
  return `<section class="card reading">
    <div class="kicker">${esc(it.t.cat)} · ${esc(it.t.title)} · frase ${it.i + 1}/${it.t.s.length}</div>
    <div class="ar-text" lang="ar" dir="rtl">${wordsHTML(s)}</div>
    ${speakBtn(s.ar)}
    <p class="muted small">Tocca una parola per un aiuto (costa 1 XP). Poi scrivi la tua traduzione.</p>
    <div class="gloss hidden"></div>
    <textarea id="tr" rows="3" placeholder="La tua traduzione…"></textarea>
    <button class="primary" data-act="text-check">Confronta</button>
    <div class="solution hidden">
      <div class="ref"><b>Traduzione di riferimento</b><p>${esc(s.it)}</p></div>
      ${analysisTable(s)}
      <div class="grades three">
        <button data-tg="0" class="g0">Da rivedere</button><button data-tg="1" class="g1">Parziale</button><button data-tg="2" class="g2">Corretta</button>
      </div>
    </div>
  </section>`;
}

function wordsHTML(s) {
  // Rende cliccabili le parole del testo che hanno un\u2019analisi.
  const map = new Map(s.w.map((w, k) => [w[0], k]));
  const toks = s.ar.split(/(\s+|[،:؟.!])/).filter(t => t !== '');
  const isWord = t => !/^(\s+|[،:؟.!])$/.test(t);
  let out = '';
  for (let i = 0; i < toks.length;) {
    let hit = null;
    if (isWord(toks[i])) {
      for (let n = 3; n >= 1 && !hit; n--) { // prova sequenze di 3, 2, 1 parole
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

function renderDone(s) {
  document.body.dataset.view = 'done';
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.remove('on'));
  $('#main').innerHTML = `<section class="card center done">
    <div class="trophy">🏆</div>
    <h2>${s.free ? 'Allenamento finito' : 'Lezione completata!'}</h2>
    <p>+${s.xp} XP ${s.total ? ` · ${s.ok}/${s.total} esercizi corretti` : ''}</p>
    ${s.free ? '' : `<p class="big">🔥 ${days(streak())} di fila</p>`}
    <button class="primary" data-go="home">Torna alla home</button>
  </section>`;
  afterRender();
}

// ---------- Testi ----------
function renderTexts() {
  const levels = [...new Set(TEXTS.map(t => t.level))];
  const names = { 1: 'Livello 1 · Sure brevi', 2: 'Livello 2 · Corano e hadith', 3: 'Livello 3 · Prosa filosofica', 4: 'Livello 4 · Periodo argomentativo' };
  return `<h2>Percorso di lettura</h2>
    <p class="muted">I testi si sbloccano nella lezione quotidiana in quest\u2019ordine, ma puoi aprirli e leggerli quando vuoi.</p>
    ${levels.map(l => `<h3 class="lvl">${names[l] || 'Livello ' + l}</h3>` + TEXTS.filter(t => t.level === l).map(t => {
      const p = S.texts[t.id] || 0;
      return `<button class="row" data-go="reader" data-p="${t.id}">
        <span><b>${esc(t.title)}</b><small>${esc(t.src)}</small></span>
        <span class="pill ${p >= t.s.length ? 'ok' : ''}">${p >= t.s.length ? '✓' : `${p}/${t.s.length}`}</span></button>`;
    }).join('')).join('')}
    <p class="muted small">Testo coranico in ortografia corrente (non ʿuthmānī). I brani filosofici sono citati da memoria delle edizioni correnti: confrontali con un\u2019edizione critica per lo studio filologico.</p>`;
}

function renderReader() {
  const t = TEXTS.find(x => x.id === param);
  if (!t) return '';
  return `<button class="ghost back" data-go="texts">← Testi</button>
    <div class="kicker">${esc(t.cat)} · livello ${t.level}</div>
    <h2>${esc(t.title)}</h2><p class="muted">${esc(t.src)} — ${mixed(t.intro)}</p>
    <label class="switch"><input type="checkbox" id="showtr"> mostra traduzioni</label>
    ${t.s.map((s, k) => `<section class="card sent">
      <div class="ar-text" lang="ar" dir="rtl">${esc(s.ar)}</div>${speakBtn(s.ar)}
      <p class="tr hidden">${esc(s.it)}</p>
      <details><summary>Analisi parola per parola</summary>${analysisTable(s)}</details>
      ${k < (S.texts[t.id] || 0) ? '<span class="pill ok">tradotta</span>' : ''}
    </section>`).join('')}
    ${(S.texts[t.id] || 0) > 0 ? `<button class="ghost danger" data-act="reset-text" data-p="${t.id}">Ricomincia questo testo</button>` : ''}`;
}

// ---------- Grammatica ----------
let gramVerb = 0;
function renderGrammar() {
  const v = VERBS[gramVerb];
  const pts = participles(v);
  return `<h2>Grammatica</h2>
  <button class="primary" data-act="free-drill">🧩 Allenamento: 10 esercizi</button>
  <h3>Tabella di coniugazione</h3>
  <select id="verbsel">${VERBS.map((x, k) => `<option value="${k}" ${k === gramVerb ? 'selected' : ''}>${ROMAN[x.f]} · ${citation(x)} — ${esc(x.it)}</option>`).join('')}</select>
  <div class="card">
    <div class="center">${ar(citation(v), 'huge')} ${speakBtn(citation(v))}<div class="sub">forma ${ROMAN[v.f]} · schema ${ar(FORMS[v.f].pat, 'small')} · ${esc(v.it)}</div></div>
    <div class="parts">
      <div><small>maṣdar</small>${ar(pts.ms)}</div>
      <div><small>part. attivo</small>${ar(pts.ap)}</div>
      ${pts.pp ? `<div><small>part. passivo</small>${ar(pts.pp)}</div>` : ''}
    </div>
    <div class="scroll"><table class="conj">
      <thead><tr><th></th>${TENSES.map(t => `<th>${esc(t.it.split(' (')[0])}</th>`).join('')}</tr></thead>
      <tbody>${PERSONS.map(p => `<tr><th>${ar(p.ar, 'small')}<small>${esc(p.it)}</small></th>${TENSES.map(t => `<td>${t.fn(v, p.id) ? ar(t.fn(v, p.id)) : '—'}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
  </div>
  <h3>Le forme derivate</h3>
  <div class="scroll"><table class="forms">
    <thead><tr><th>Forma</th><th>māḍī</th><th>muḍāriʿ</th><th>maṣdar</th><th>Valore</th></tr></thead>
    <tbody>${Object.keys(FORMS).map(f => {
      const ex = { r: 'فعل', f: +f, v: { p: 'a', i: 'a' } };
      const p = participles(ex);
      return `<tr><td><b>${ROMAN[f]}</b></td><td>${ar(citation(ex))}</td><td>${ar(imperfect(ex, '3ms'))}</td><td>${f === '1' ? '—' : ar(p.ms)}</td><td class="small">${mixed(FORMS[f].semantics)}</td></tr>`;
    }).join('')}</tbody>
  </table></div>
  <div class="card small">
    <h3>Promemoria sui modi</h3>
    <p><b>manṣūb</b> (congiuntivo): dopo ${ar('أَنْ، لَنْ، كَيْ، لِـ، حَتَّى')}.<br>
    <b>majzūm</b> (iussivo): dopo ${ar('لَمْ، لَمَّا')}, ${ar('لَا')} proibitivo, ${ar('لِـ')} esortativo e nelle condizionali con ${ar('إِنْ')}.<br>
    Le desinenze ${ar('ـُونَ / ـِينَ / ـَانِ')} perdono la ${ar('ن')} in entrambi i modi; ${ar('ـْنَ')} (2ª/3ª plur. f.) resta invariata.</p>
    <p class="muted">La forma IX (${ar('اِفْعَلَّ')}, colori e difetti) è rara e non è inclusa negli esercizi.</p>
  </div>`;
}

// ---------- Lessico ----------
let vocabFilter = '';
function renderVocab() {
  const t = today();
  const started = Object.keys(S.cards).length;
  const mature = Object.values(S.cards).filter(c => c.iv >= 21).length;
  const due = dueCards().length;
  const rows = VOCAB.map((v, i) => ({ v, i, c: S.cards[i] }))
    .filter(({ v }) => !vocabFilter || (v[0] + v[1] + v[2]).includes(vocabFilter));
  return `<h2>Lessico</h2>
  <div class="stats">
    <div class="stat"><b>${started}/${VOCAB.length}</b><span>avviate</span></div>
    <div class="stat"><b>${mature}</b><span>consolidate</span></div>
    <div class="stat"><b>${due}</b><span>da ripassare</span></div>
  </div>
  <button class="primary" data-act="review" ${due ? '' : 'disabled'}>Ripassa ora</button>
  <input id="vsearch" type="search" placeholder="Cerca (arabo o italiano)…" value="${esc(vocabFilter)}">
  <div class="vlist">${rows.map(({ v, i, c }) => `<div class="vrow ${c ? '' : 'locked'}">
    ${ar(v[0])}<span><b>${esc(v[1])}</b><small>${v[2] ? ar(v[2], 'small') : ''} ${mixed(v[3])}</small></span>
    <span class="pill ${c && c.iv >= 21 ? 'ok' : ''}">${c ? (c.due <= t ? 'oggi' : c.iv + ' g') : 'nuova'}</span></div>`).join('')}</div>`;
}

// ---------- Impostazioni ----------
function renderSettings() {
  const st = S.settings;
  const num = (id, label, min, max) => `<label class="field">${label}<input type="number" id="${id}" min="${min}" max="${max}" value="${st[id]}"></label>`;
  return `<h2>Impostazioni</h2>
  <div class="card">
    <h3>Lezione quotidiana</h3>
    ${num('newPerDay', 'Parole nuove al giorno', 0, 20)}
    ${num('reviewsPerSession', 'Ripassi per sessione', 0, 50)}
    ${num('drillsPerSession', 'Esercizi di grammatica', 0, 20)}
    ${num('sentencesPerSession', 'Frasi da tradurre', 0, 5)}
    ${num('goal', 'Obiettivo XP giornaliero', 10, 500)}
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
  <button class="ghost danger" data-act="reset-all">Azzera tutti i progressi</button>
  <p class="muted small center">Arabo colto · funziona offline</p>`;
}

// ---------- Eventi ----------
function afterRender() {
  document.querySelectorAll('[data-say]').forEach(b => b.onclick = e => { e.stopPropagation(); speak(b.dataset.say); });
  const vs = $('#verbsel'); if (vs) vs.onchange = () => { gramVerb = +vs.value; render(); };
  const search = $('#vsearch');
  if (search) search.oninput = () => {
    vocabFilter = search.value.trim(); const pos = search.selectionStart; render();
    const s2 = $('#vsearch'); s2.focus(); s2.setSelectionRange(pos, pos);
  };
  const showtr = $('#showtr'); if (showtr) showtr.onchange = () => document.querySelectorAll('.tr').forEach(p => p.classList.toggle('hidden', !showtr.checked));
  document.querySelectorAll('.field input').forEach(inp => inp.onchange = () => {
    const v = Math.max(+inp.min, Math.min(+inp.max, Math.round(+inp.value || 0)));
    S.settings[inp.id] = v; inp.value = v; save();
  });
  const imp = $('#importfile'); if (imp) imp.onchange = () => importFile(imp.files[0]);
}

document.addEventListener('click', e => {
  const el = e.target.closest('button, [data-go], .w');
  if (!el || el.disabled) return;

  if (el.dataset.go) return go(el.dataset.go, el.dataset.p || null);
  const act = el.dataset.act;
  if (act === 'start') return startSession();
  if (act === 'free-drill') return startSession({ queue: Array.from({ length: 10 }, () => ({ type: 'drill', d: makeDrill() })), pos: 0, xp: 0, ok: 0, total: 0, free: true });
  if (act === 'review') return startSession({ queue: dueCards().map(i => ({ type: 'card', i })), pos: 0, xp: 0, ok: 0, total: 0, free: true });
  if (act === 'quit') { if (confirm('Interrompere la sessione? L\u2019XP guadagnato resta.')) { session = null; go('home'); } return; }
  if (act === 'export') return exportFile();
  if (act === 'reset-all') { if (confirm('Cancellare davvero tutti i progressi?')) { S = structuredClone(DEFAULTS); save(); go('home'); } return; }
  if (act === 'reset-text') { delete S.texts[el.dataset.p]; save(); return render(); }

  if (view !== 'session' || !session) return;
  const it = sessionItem();

  // Flashcard
  if (act === 'card-show') { $('.reveal').classList.add('open'); el.classList.add('hidden'); $('.grades').classList.remove('hidden'); return; }
  if (act === 'card-new') {
    S.newIntro[today()] = (S.newIntro[today()] || 0) + 1;
    grade(it.i, 2); return advance(3);
  }
  if (el.dataset.g !== undefined) {
    const g = +el.dataset.g; grade(it.i, g);
    if (g === 0) session.queue.push({ type: 'card', i: it.i, again: true });
    return advance(it.again ? 0 : [1, 2, 2, 2][g]);
  }

  // Esercizi
  if (el.classList.contains('opt') && !it.answered) {
    it.answered = true; session.total++;
    const o = it.d.options[+el.dataset.k];
    S.drillStats[o.ok ? 'ok' : 'ko']++; save();
    if (o.ok) session.ok++;
    document.querySelectorAll('.opt').forEach((b, k) => { if (it.d.options[k].ok) b.classList.add('right'); b.disabled = true; });
    if (!o.ok) el.classList.add('wrong');
    const fb = $('.feedback'); fb.innerHTML = (o.ok ? '<b class="okc">Esatto!</b> ' : '<b class="koc">Non è così.</b> ') + it.d.explain; fb.classList.remove('hidden');
    it.xp = o.ok ? 5 : 1;
    $('[data-act="next"]').classList.remove('hidden');
    return;
  }
  if (act === 'next') return advance(it.xp || 0);

  // Lettura
  if (el.classList.contains('w')) {
    const w = it.t.s[it.i].w[+el.dataset.w];
    const g = $('.gloss'); g.innerHTML = `${ar(w[0])} <b>${esc(w[1])}</b> ${w[2] ? ar(w[2], 'small') : ''}<div class="note">${mixed(w[3])}</div>`;
    g.classList.remove('hidden');
    if (!el.classList.contains('peeked')) { el.classList.add('peeked'); it.hints = (it.hints || 0) + 1; }
    return;
  }
  if (act === 'text-check') { $('.solution').classList.remove('hidden'); el.classList.add('hidden'); $('#tr').readOnly = true; $('.solution').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (el.dataset.tg !== undefined) {
    const tg = +el.dataset.tg;
    if (tg > 0) { S.texts[it.t.id] = Math.max(S.texts[it.t.id] || 0, it.i + 1); save(); }
    return advance(Math.max(1, [2, 6, 10][tg] - (it.hints || 0)));
  }
});

// ---------- Esporta / importa ----------
function exportFile() {
  const blob = new Blob([JSON.stringify({ app: 'arabo-colto', v: 1, at: new Date().toISOString(), state: S }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `arabo-colto-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importFile(file) {
  if (!file) return;
  file.text().then(txt => {
    const data = JSON.parse(txt);
    if (data.app !== 'arabo-colto' || !data.state) throw new Error('formato');
    if (!confirm('Sostituire i progressi di questo dispositivo con quelli del file?')) return;
    S = merge(structuredClone(DEFAULTS), data.state); save(); toast('Progressi importati'); go('home');
  }).catch(() => toast('File non valido'));
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2500);
}

// ---------- Avvio ----------
initVoice();
render();
if ('speechSynthesis' in window) setTimeout(() => { if (arVoice && view !== 'session') render(); }, 800);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
