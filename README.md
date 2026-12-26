# Muʿallim (مُعَلِّم)

PWA (app web installabile, funziona offline) per esercitare l'arabo classico, divisa in quattro sezioni:

- **Verbi** — allenamento ad oltranza: coniugare, analizzare, riconoscere forme derivate e radici. Classi: sani,
  hamzati, assimilati, concavi, difettivi, sordi; forme I–X (esclusa IX); māḍī, muḍāriʿ nei tre modi, amr, participi, maṣdar.
  Filtri per classe, forma, tempo e tipo di esercizio; tabelle di coniugazione complete.
- **Lessico** — flashcard con ripetizione spaziata (SM-2 semplificato), 376 voci in quattro mazzi: lessico di base,
  Corano, teologia, filosofia.
- **Frasi** — frasi di una o due righe dal Corano e dagli hadith: traduci (con aiuti parola per parola) o ricomponi
  l'ordine delle parole; le frasi sbagliate tornano prima.
- **Testi** — testi più lunghi (Corano, al-Ghazālī, prosa giornalistica) con l'iʿrāb di ogni parola, colori sintattici
  e domande del tipo «tocca il fāʿil».

Progressi salvati sul dispositivo; Esporta/Importa in ⚙︎ per spostarli tra telefono e PC.

## Provarla sul PC

    cd muallim && python3 -m http.server 8000

## Struttura

- `js/morph.js` — motore morfologico ed elenco dei verbi (`VERBS`). Le radici hamzate si scrivono con ء.
  Esclusi: verbi doppiamente deboli (رأى، جاء…), passivo, quadrilitteri, 3ª radicale ن/ت nelle forme con contrazioni particolari.
- `js/vocab.js` — lessico `[arabo, italiano, radice, nota, mazzo]`.
- `js/sentences.js` — frasi brevi con analisi `[forma, glossa, radice, nota]` (le forme devono comparire nella frase).
- `js/texts.js` — testi per la sintassi: ogni parola `[forma, funzione, glossa, nota]`, funzioni in `ROLES`.

Dopo modifiche, aumentare `VERSION` in `sw.js` perché le app installate si aggiornino.
