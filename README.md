# Muʿallim (مُعَلِّم)

PWA (app web installabile, funziona offline) per esercitare ogni giorno l'arabo classico.

- **Lezione quotidiana (~10 min)**: fino a 10 ripassi + 4 parole nuove, 5 esercizi di grammatica, 2 frasi da tradurre. Valori modificabili in ⚙︎.
- **Grammatica**: esercizi generati automaticamente su māḍī, muḍāriʿ (marfūʿ / manṣūb / majzūm), amr, forme derivate I–X, maṣdar e participi; tabelle di coniugazione complete.
- **Testi**: percorso graduale — sure brevi → al-Fātiḥa, hadith → Ibn Sīnā, al-Ghazālī → Ibn Rushd, con analisi parola per parola.
- **Lessico**: 77 voci coraniche, giuridiche e filosofiche con ripetizione spaziata (SM-2 semplificato).
- **Progressi**: salvati sul dispositivo; Esporta/Importa in ⚙︎ per spostarli tra telefono e PC.

## Provarla sul PC (Fedora)

    cd arabo-colto && python3 -m http.server 8000

Aprire http://localhost:8000 in Chrome/Chromium → icona «Installa» nella barra degli indirizzi.

## Installarla su Android

Serve un indirizzo **HTTPS** (requisito delle PWA). La cartella è un sito statico: si può pubblicare
gratis su GitHub Pages, Netlify o Cloudflare Pages. Poi in Chrome su Android: menu ⋮ → «Installa app».

## Aggiungere contenuti

- Testi: `js/texts.js` (frase vocalizzata, traduzione, analisi `[forma, glossa, radice, nota]`).
- Lessico: `js/vocab.js`.
- Verbi per gli esercizi: `VERBS` in `js/grammar.js` (solo radici sane; il generatore non gestisce
  verbi hamzati, assimilati, concavi, difettivi o sordi).

Dopo modifiche, aumentare `VERSION` in `sw.js` perché le app installate si aggiornino.
