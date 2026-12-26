'use strict';
/* global MORPH_DE, VOCAB_DE, DECKS_DE, SENT_DE, TEXTS_DE, ROLES_DE, ROLE_GROUPS_DE,
   VERBS, FORMS, CLASSES, PERSONS, TENSES, VOCAB, DECKS, SENTENCES, TEXTS, ROLES, ROLE_GROUPS, PASSIVE_RULE */
// Lingua dell'interfaccia: italiano (predefinito) o tedesco. Preferenza per dispositivo.

const LANGS = { it: { flag: '🇮🇹', name: 'Italiano' }, de: { flag: '🇩🇪', name: 'Deutsch' } };
const LANG_KEY = 'muallim:lang';
let LANG = 'it';
try {
  const saved = localStorage.getItem(LANG_KEY);
  LANG = saved && LANGS[saved] ? saved : (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'it';
} catch (e) { /* storage non disponibile: italiano */ }
function setLang(l) {
  try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* ignora */ }
  location.reload();
}

const STR = {
  it: {
    'nav.home': 'Oggi', 'nav.verbs': 'Verbi', 'nav.vocab': 'Lessico', 'nav.sentences': 'Frasi', 'nav.texts': 'Testi',
    settings: 'Impostazioni', close: 'Esci', language: 'Lingua', listen: 'Ascolta', back: 'Indietro',
    // home
    'home.streak': n => n === 1 ? 'giorno di fila' : 'giorni di fila', 'home.xp': 'XP oggi', 'home.goal': g => `obiettivo ${g} XP`,
    'home.verbs': (p, b) => `${p}% corretti · record ${b}`, 'home.verbs0': 'Coniugazione ad oltranza, deboli inclusi',
    'home.vocabDue': n => `${n} ${n === 1 ? 'carta' : 'carte'} da ripassare`, 'home.vocabNew': n => `${n} parole nuove oggi`,
    'home.sentDue': n => `${n} da ripassare`, 'home.sentNew': n => `${n} nuove dal Corano e dagli hadith`,
    'home.texts': (a, b) => `${a}/${b} completati · sintassi interattiva`,
    // verbi
    'v.title': 'Verbi', 'v.done': 'esercizi', 'v.correct': 'corretti', 'v.best': 'record di fila', 'v.start': 'Allenati ad oltranza',
    'v.pool': (n, t) => `${n} verbi nella selezione · ${t} in tutto`, 'v.classes': 'Classi', 'v.forms': 'Forme', 'v.tenses': 'Tempi e modi',
    'v.passive': 'Passivo', 'v.kinds': 'Esercizi', 'v.byClass': 'Per classe', 'v.rules': 'Le regole dei verbi deboli', 'v.tables': '📋 Tabelle di coniugazione',
    'v.atLeastOne': 'Lascia almeno una voce', 'v.next': 'Avanti ⏎', 'v.right': 'Esatto!', 'v.wrong': 'Non è così.',
    'v.trap': 'è l\u2019errore tipico di questa classe.', 'v.paradigm': 'Paradigma', 'v.which': 'Che tempo/modo e persona è?',
    'v.from': 'da', 'v.form': 'forma', 'v.formcat': 'Forma e categoria?', 'v.root': 'radice', 'v.whichRoot': 'Qual è la radice?',
    'v.valid': 'Valido', 'v.ambiguous': 'La forma è ambigua: il contesto decide.', 'v.of': 'di', 'v.pattern': 'schema',
    'k.conj': 'Coniuga', 'k.parse': 'Analizza', 'k.form': 'Forme derivate', 'k.root': 'Radice',
    'cat.perf': 'māḍī', 'cat.impf': 'muḍāriʿ', 'cat.ms': 'maṣdar', 'cat.ap': 'part. attivo', 'cat.pp': 'part. passivo',
    'cat.apL': 'participio attivo', 'cat.ppL': 'participio passivo',
    'cls1.sound': 'Sano', 'cls1.hamz': 'Hamzato', 'cls1.assim': 'Assimilato', 'cls1.hollow': 'Concavo', 'cls1.def': 'Difettivo',
    'cls1.dw': 'Doppiamente debole', 'cls1.quad': 'Quadrilittero', 'cls1.gem': 'Sordo', 'cls1.pass': 'Passivo',
    't.title': 'Tabelle di coniugazione', 't.active': 'Attivo', 't.passive': 'Passivo', 't.noPassive': 'Questo verbo non ha passivo personale.',
    't.derived': 'Le forme derivate', 't.form': 'Forma', 't.value': 'Valore', 't.moods': 'Promemoria sui modi',
    't.moodsText': `<b>manṣūb</b>: dopo أَنْ، لَنْ، كَيْ، لِـ، حَتَّى.<br><b>majzūm</b>: dopo لَمْ، لَمَّا, لَا proibitivo, لِـ esortativo, nelle condizionali con إِنْ e come risposta a un imperativo.<br>Le desinenze ـُونَ / ـِينَ / ـَانِ perdono la ن in entrambi i modi; ـْنَ resta invariata.`,
    // lessico
    'l.title': 'Lessico', 'l.all': 'Tutti', 'l.started': 'avviate', 'l.mature': 'consolidate', 'l.due': 'da ripassare',
    'l.start': (d, n) => `Flashcard: ${d} ripassi + ${n} nuove`, 'l.more': '＋ Studia altre 10 parole nuove', 'l.search': 'Cerca (arabo o traduzione)…',
    'l.today': 'oggi', 'l.days': n => `${n} g`, 'l.new': 'nuova', 'l.nothing': 'Nulla da ripassare in questo mazzo', 'l.noNew': 'Nessuna parola nuova in questo mazzo',
    'l.newWord': '✨ Parola nuova', 'l.reverse': 'Traduzione → arabo', 'l.review': 'Ripasso', 'l.learned': 'L\u2019ho memorizzata ⏎', 'l.show': 'Mostra ␣',
    'l.g0': 'Di nuovo', 'l.g1': 'Difficile', 'l.g2': 'Bene', 'l.g3': 'Facile', 'l.root': 'radice',
    'l.doneTitle': 'Mazzo ripassato', 'l.doneText': n => `${n} carte in questa sessione.`, 'l.more10': 'Altre 10 parole nuove', 'l.backTo': 'Torna al lessico',
    // frasi
    's.title': 'Frasi', 's.intro': 'Frasi di una o due righe dal Corano e dagli hadith. Quelle sbagliate tornano prima, quelle sicure si diradano.',
    's.all': 'Tutte', 's.quran': 'Corano', 's.hadith': 'Hadith', 's.tr': '✍︎ Traduci', 's.order': '🧩 Ricomponi', 's.mix': '🔀 Alterna',
    's.seen': 'affrontate', 's.due': 'da ripassare', 's.start': 'Esercitati ad oltranza', 's.list': 'Tutte le frasi',
    's.note': 'Testo coranico in ortografia corrente (non ʿuthmānī). Traduzioni di lavoro, volutamente letterali.',
    's.count': n => `${n} ${n === 1 ? 'frase' : 'frasi'}`, 's.review': 'ripasso', 's.seenOne': 'già vista', 's.new': 'nuova',
    's.translation': 'Traduzione', 's.g0': 'Da rivedere', 's.g1': 'Parziale', 's.g2': 'Bene',
    's.orderK': '🧩 Ricomponi', 's.tapOrder': 'tocca le parole nell\u2019ordine giusto', 's.orderOk': 'Ordine corretto!', 's.orderRight': 'Ordine giusto:',
    's.check': 'Controlla ⏎', 's.trK': '✍︎ Traduci', 's.hint': 'Tocca una parola sottolineata per un aiuto. Poi scrivi la tua traduzione (o pensala) e confronta.',
    's.yours': 'La tua traduzione…', 's.compare': 'Confronta ⏎', 's.done': n => n === 1 ? '1 frase esercitata' : `${n} frasi esercitate`,
    // testi
    'x.title': 'Testi', 'x.intro': 'Testi più lunghi per la sintassi: tocca le parole per vederne la funzione (iʿrāb), accendi i colori per vedere la struttura, poi mettiti alla prova con le domande.',
    'x.cat.Corano': 'Corano', 'x.cat.al-Ghazālī': 'al-Ghazālī', 'x.cat.Giornale': 'Giornali (fuṣḥā moderna, articoli veri)',
    'x.note': 'I brani di al-Ghazālī sono citati da memoria delle edizioni correnti: confrontali con un\u2019edizione critica prima di citarli. Gli articoli di giornale sono tratti da Global Voices (licenza CC BY 3.0); vocalizzazione e analisi sono aggiunte.',
    'x.back': '← Testi', 'x.explore': '🔎 Esplora', 'x.quiz': '❓ Domande', 'x.colors': 'colori', 'x.sentence': (i, n) => `Frase ${i}/${n}`,
    'x.questions': (a, b) => `domande ✓ ${a}/${b}`, 'x.tap': 'Tocca', 'x.complete': 'Frase completata ✓',
    'x.answerHint': 'Rispondi toccando una parola del testo.', 'x.exploreHint': 'Tocca una parola per la sua funzione sintattica.',
    'x.showTr': 'Mostra traduzione', 'x.hideTr': 'Nascondi traduzione', 'x.prev': '← Precedente', 'x.next': 'Successiva →', 'x.end': 'Fine ✓',
    'x.whole': 'Tutto il testo', 'x.reset': 'Ricomincia questo testo', 'x.done': 'Testo completato', 'x.right': 'Esatto!',
    'x.wrong': (w, r) => `<b class="koc">No:</b> ${w} è ${r}. La risposta è evidenziata in verde.`, 'x.source': 'Leggi l\u2019articolo originale ↗',
    // impostazioni
    'o.newPerDay': 'Parole nuove al giorno (flashcard)', 'o.goal': 'Obiettivo XP giornaliero', 'o.sync': 'Progressi tra telefono e PC',
    'o.syncText': 'I progressi sono salvati su questo dispositivo. Per spostarli: esporta qui, poi importa il file sull\u2019altro dispositivo.',
    'o.export': '⬇︎ Esporta progressi', 'o.import': '⬆︎ Importa progressi', 'o.voice': 'Voce araba',
    'o.voiceFound': n => `Voce trovata: ${n}.`, 'o.voiceNone': 'Nessuna voce araba installata: su Android aggiungila da Impostazioni → Sintesi vocale (Google) → Installa dati vocali → Arabo.',
    'o.keys': 'Sul PC: nei verbi i tasti <b>1–4</b> scelgono la risposta e <b>Invio</b> va avanti; nelle flashcard <b>Spazio</b> gira la carta e <b>1–4</b> danno il voto.',
    'o.reset': 'Azzera tutti i progressi', 'o.resetConfirm': 'Cancellare davvero tutti i progressi?', 'o.footer': 'Muʿallim · funziona offline',
    'o.importConfirm': 'Sostituire i progressi di questo dispositivo con quelli del file?', 'o.imported': 'Progressi importati', 'o.badFile': 'File non valido',
    'o.saveFail': 'Impossibile salvare i progressi', 'o.lang': 'Lingua dell\u2019app',
    'yt.kicker': '🎄 Una chicca', 'yt.play': 'Guarda il video',
    'yt.note': 'Il maltese è una lingua semitica, discesa dall\u2019arabo siculo-maghrebino e scritta in caratteri latini: <i>ġej</i> è جَاءٍ («che viene», participio di جَاءَ), <i>il-Milied</i> è الْمِيلَادُ («la Natività», maṣdar di وَلَدَ). «Ġej il-Milied» = «il Natale sta arrivando».',
  },
  de: {
    'nav.home': 'Heute', 'nav.verbs': 'Verben', 'nav.vocab': 'Wortschatz', 'nav.sentences': 'Sätze', 'nav.texts': 'Texte',
    settings: 'Einstellungen', close: 'Beenden', language: 'Sprache', listen: 'Anhören', back: 'Zurück',
    'home.streak': n => n === 1 ? 'Tag in Folge' : 'Tage in Folge', 'home.xp': 'XP heute', 'home.goal': g => `Ziel ${g} XP`,
    'home.verbs': (p, b) => `${p}% richtig · Rekord ${b}`, 'home.verbs0': 'Endlos konjugieren, schwache Verben inklusive',
    'home.vocabDue': n => `${n} ${n === 1 ? 'Karte' : 'Karten'} zu wiederholen`, 'home.vocabNew': n => `${n} neue Wörter heute`,
    'home.sentDue': n => `${n} zu wiederholen`, 'home.sentNew': n => `${n} neue aus Koran und Hadith`,
    'home.texts': (a, b) => `${a}/${b} abgeschlossen · interaktive Syntax`,
    'v.title': 'Verben', 'v.done': 'Übungen', 'v.correct': 'richtig', 'v.best': 'Rekord in Folge', 'v.start': 'Endlos üben',
    'v.pool': (n, t) => `${n} Verben in der Auswahl · ${t} insgesamt`, 'v.classes': 'Klassen', 'v.forms': 'Stämme', 'v.tenses': 'Tempora und Modi',
    'v.passive': 'Passiv', 'v.kinds': 'Übungen', 'v.byClass': 'Nach Klasse', 'v.rules': 'Die Regeln der schwachen Verben', 'v.tables': '📋 Konjugationstabellen',
    'v.atLeastOne': 'Mindestens eine Auswahl behalten', 'v.next': 'Weiter ⏎', 'v.right': 'Richtig!', 'v.wrong': 'Leider nicht.',
    'v.trap': 'ist der typische Fehler dieser Klasse.', 'v.paradigm': 'Paradigma', 'v.which': 'Welches Tempus/welcher Modus und welche Person?',
    'v.from': 'von', 'v.form': 'Stamm', 'v.formcat': 'Stamm und Kategorie?', 'v.root': 'Wurzel', 'v.whichRoot': 'Wie lautet die Wurzel?',
    'v.valid': 'Richtig', 'v.ambiguous': 'Die Form ist mehrdeutig: der Kontext entscheidet.', 'v.of': 'von', 'v.pattern': 'Muster',
    'k.conj': 'Konjugieren', 'k.parse': 'Bestimmen', 'k.form': 'Abgeleitete Stämme', 'k.root': 'Wurzel',
    'cat.perf': 'māḍī', 'cat.impf': 'muḍāriʿ', 'cat.ms': 'maṣdar', 'cat.ap': 'Part. Aktiv', 'cat.pp': 'Part. Passiv',
    'cat.apL': 'Partizip Aktiv', 'cat.ppL': 'Partizip Passiv',
    'cls1.sound': 'Starkes Verb', 'cls1.hamz': 'Hamziertes Verb', 'cls1.assim': 'Verbum primae w', 'cls1.hollow': 'Hohles Verb', 'cls1.def': 'Defektives Verb',
    'cls1.dw': 'Doppelt schwaches Verb', 'cls1.quad': 'Vierradikaliges Verb', 'cls1.gem': 'Verbum mediae geminatae', 'cls1.pass': 'Passiv',
    't.title': 'Konjugationstabellen', 't.active': 'Aktiv', 't.passive': 'Passiv', 't.noPassive': 'Dieses Verb hat kein persönliches Passiv.',
    't.derived': 'Die abgeleiteten Stämme', 't.form': 'Stamm', 't.value': 'Bedeutung', 't.moods': 'Merkhilfe zu den Modi',
    't.moodsText': `<b>manṣūb</b>: nach أَنْ، لَنْ، كَيْ، لِـ، حَتَّى.<br><b>majzūm</b>: nach لَمْ، لَمَّا, verbietendem لَا, Jussiv-لِـ, in Bedingungssätzen mit إِنْ und als Antwort auf einen Imperativ.<br>Die Endungen ـُونَ / ـِينَ / ـَانِ verlieren in beiden Modi das ن; ـْنَ bleibt unverändert.`,
    'l.title': 'Wortschatz', 'l.all': 'Alle', 'l.started': 'begonnen', 'l.mature': 'gefestigt', 'l.due': 'fällig',
    'l.start': (d, n) => `Karteikarten: ${d} Wiederholungen + ${n} neue`, 'l.more': '＋ 10 weitere neue Wörter lernen', 'l.search': 'Suchen (arabisch oder Übersetzung)…',
    'l.today': 'heute', 'l.days': n => `${n} T`, 'l.new': 'neu', 'l.nothing': 'In diesem Stapel ist nichts fällig', 'l.noNew': 'Keine neuen Wörter in diesem Stapel',
    'l.newWord': '✨ Neues Wort', 'l.reverse': 'Übersetzung → arabisch', 'l.review': 'Wiederholung', 'l.learned': 'Gemerkt ⏎', 'l.show': 'Zeigen ␣',
    'l.g0': 'Nochmal', 'l.g1': 'Schwer', 'l.g2': 'Gut', 'l.g3': 'Leicht', 'l.root': 'Wurzel',
    'l.doneTitle': 'Stapel wiederholt', 'l.doneText': n => `${n} Karten in dieser Sitzung.`, 'l.more10': '10 weitere neue Wörter', 'l.backTo': 'Zurück zum Wortschatz',
    's.title': 'Sätze', 's.intro': 'Ein- bis zweizeilige Sätze aus Koran und Hadith. Falsch beantwortete kommen früher wieder, sichere seltener.',
    's.all': 'Alle', 's.quran': 'Koran', 's.hadith': 'Hadith', 's.tr': '✍︎ Übersetzen', 's.order': '🧩 Ordnen', 's.mix': '🔀 Abwechseln',
    's.seen': 'bearbeitet', 's.due': 'fällig', 's.start': 'Endlos üben', 's.list': 'Alle Sätze',
    's.note': 'Korantext in heutiger Orthographie (nicht ʿuthmānī). Arbeitsübersetzungen, bewusst wörtlich.',
    's.count': n => `${n} ${n === 1 ? 'Satz' : 'Sätze'}`, 's.review': 'Wiederholung', 's.seenOne': 'schon gesehen', 's.new': 'neu',
    's.translation': 'Übersetzung', 's.g0': 'Nochmal', 's.g1': 'Teilweise', 's.g2': 'Gut',
    's.orderK': '🧩 Ordnen', 's.tapOrder': 'tippe die Wörter in der richtigen Reihenfolge an', 's.orderOk': 'Richtige Reihenfolge!', 's.orderRight': 'Richtige Reihenfolge:',
    's.check': 'Prüfen ⏎', 's.trK': '✍︎ Übersetzen', 's.hint': 'Tippe auf ein unterstrichenes Wort für eine Hilfe. Dann schreib deine Übersetzung (oder denk sie dir) und vergleiche.',
    's.yours': 'Deine Übersetzung…', 's.compare': 'Vergleichen ⏎', 's.done': n => n === 1 ? '1 Satz geübt' : `${n} Sätze geübt`,
    'x.title': 'Texte', 'x.intro': 'Längere Texte für die Syntax: Tippe auf die Wörter, um ihre Funktion (iʿrāb) zu sehen, schalte die Farben ein, um die Struktur zu sehen, und teste dich dann mit den Fragen.',
    'x.cat.Corano': 'Koran', 'x.cat.al-Ghazālī': 'al-Ghazālī', 'x.cat.Giornale': 'Zeitungen (modernes Hocharabisch, echte Artikel)',
    'x.note': 'Die Ghazālī-Passagen sind aus dem Gedächtnis nach den gängigen Ausgaben zitiert: vor dem Zitieren mit einer kritischen Edition abgleichen. Die Zeitungsartikel stammen von Global Voices (Lizenz CC BY 3.0); Vokalisierung und Analyse sind hinzugefügt.',
    'x.back': '← Texte', 'x.explore': '🔎 Erkunden', 'x.quiz': '❓ Fragen', 'x.colors': 'Farben', 'x.sentence': (i, n) => `Satz ${i}/${n}`,
    'x.questions': (a, b) => `Fragen ✓ ${a}/${b}`, 'x.tap': 'Tippe auf', 'x.complete': 'Satz abgeschlossen ✓',
    'x.answerHint': 'Antworte, indem du auf ein Wort im Text tippst.', 'x.exploreHint': 'Tippe auf ein Wort, um seine syntaktische Funktion zu sehen.',
    'x.showTr': 'Übersetzung zeigen', 'x.hideTr': 'Übersetzung ausblenden', 'x.prev': '← Zurück', 'x.next': 'Weiter →', 'x.end': 'Fertig ✓',
    'x.whole': 'Der ganze Text', 'x.reset': 'Diesen Text neu beginnen', 'x.done': 'Text abgeschlossen', 'x.right': 'Richtig!',
    'x.wrong': (w, r) => `<b class="koc">Nein:</b> ${w} ist ${r}. Die Antwort ist grün markiert.`, 'x.source': 'Originalartikel lesen ↗',
    'o.newPerDay': 'Neue Wörter pro Tag (Karteikarten)', 'o.goal': 'Tägliches XP-Ziel', 'o.sync': 'Fortschritt zwischen Handy und PC',
    'o.syncText': 'Der Fortschritt wird auf diesem Gerät gespeichert. Zum Übertragen: hier exportieren und die Datei auf dem anderen Gerät importieren.',
    'o.export': '⬇︎ Fortschritt exportieren', 'o.import': '⬆︎ Fortschritt importieren', 'o.voice': 'Arabische Stimme',
    'o.voiceFound': n => `Gefundene Stimme: ${n}.`, 'o.voiceNone': 'Keine arabische Stimme installiert: unter Android über Einstellungen → Sprachausgabe (Google) → Sprachdaten installieren → Arabisch hinzufügen.',
    'o.keys': 'Am PC: bei den Verben wählen <b>1–4</b> die Antwort und <b>Enter</b> geht weiter; bei den Karteikarten dreht <b>Leertaste</b> die Karte und <b>1–4</b> bewerten.',
    'o.reset': 'Gesamten Fortschritt löschen', 'o.resetConfirm': 'Wirklich den gesamten Fortschritt löschen?', 'o.footer': 'Muʿallim · funktioniert offline',
    'o.importConfirm': 'Den Fortschritt auf diesem Gerät durch den aus der Datei ersetzen?', 'o.imported': 'Fortschritt importiert', 'o.badFile': 'Ungültige Datei',
    'o.saveFail': 'Fortschritt konnte nicht gespeichert werden', 'o.lang': 'Sprache der App',
    'yt.kicker': '🎄 Ein Leckerbissen', 'yt.play': 'Video ansehen',
    'yt.note': 'Maltesisch ist eine semitische Sprache, hervorgegangen aus dem sizilianisch-maghrebinischen Arabisch und in lateinischer Schrift geschrieben: <i>ġej</i> ist جَاءٍ („kommend“, Partizip von جَاءَ), <i>il-Milied</i> ist الْمِيلَادُ („die Geburt Christi“, maṣdar von وَلَدَ). „Ġej il-Milied“ = „Weihnachten kommt“.',
  },
};
function t(key, ...args) {
  const v = (STR[LANG] && STR[LANG][key]) ?? STR.it[key];
  if (v === undefined) return key;
  return typeof v === 'function' ? v(...args) : v;
}

// Sovrappone i contenuti tedeschi ai dati italiani (una volta, all'avvio).
let PASSIVE_RULE_L = PASSIVE_RULE;
function applyLang() {
  document.documentElement.lang = LANG;
  if (LANG !== 'de') return;
  for (const v of VERBS) { const d = MORPH_DE.verbs[v.r + v.f]; if (d) v.it = d; }
  for (const f of Object.keys(FORMS)) if (MORPH_DE.forms[f]) FORMS[f].semantics = MORPH_DE.forms[f];
  for (const k of Object.keys(CLASSES)) if (MORPH_DE.classes[k]) Object.assign(CLASSES[k], MORPH_DE.classes[k]);
  for (const p of PERSONS) if (MORPH_DE.persons[p.id]) p.it = MORPH_DE.persons[p.id];
  for (const x of TENSES) if (MORPH_DE.tenses[x.id]) [x.it, x.short] = MORPH_DE.tenses[x.id];
  PASSIVE_RULE_L = MORPH_DE.passiveRule;
  for (const v of VOCAB) { const d = VOCAB_DE[v[0]]; if (d) { v[1] = d[0]; v[3] = d[1]; } }
  for (const k of Object.keys(DECKS)) if (DECKS_DE[k]) Object.assign(DECKS[k], DECKS_DE[k]);
  for (const s of SENTENCES) {
    const d = SENT_DE[s.id]; if (!d) continue;
    s.it = d[0]; s.w.forEach((w, k) => { if (d[1][k]) { w[1] = d[1][k][0]; w[3] = d[1][k][1]; } });
  }
  for (const x of TEXTS) {
    const d = TEXTS_DE[x.id]; if (!d) continue;
    x.title = d.title; x.intro = d.intro; if (d.src) x.src = d.src;
    x.s.forEach((s, i) => { const ds = d.s[i]; if (!ds) return; s.it = ds[0]; s.t.forEach((w, j) => { if (ds[1][j]) { w[2] = ds[1][j][0]; w[3] = ds[1][j][1]; } }); });
  }
  for (const k of Object.keys(ROLES)) if (ROLES_DE[k]) ROLES[k].it = ROLES_DE[k];
  Object.assign(ROLE_GROUPS, ROLE_GROUPS_DE);
}
applyLang();
