// Percorso di lettura graduale. Ogni frase: ar (vocalizzato, ortografia corrente non ʿuthmānī),
// it (traduzione di lavoro), w (analisi parola per parola: [forma, glossa, radice, nota]).
// Le traduzioni sono proprie e volutamente letterali, per lo studio.
const TEXTS = [
  {
    id: 'ikhlas', level: 1, cat: 'Corano', title: 'Sūrat al-Ikhlāṣ (112)', src: 'Corano 112:1–4',
    intro: 'Quattro versetti brevissimi: imperativo, frase nominale, negazione con لَمْ + iussivo.',
    s: [
      { ar: 'قُلْ هُوَ اللَّهُ أَحَدٌ', it: 'Di\u2019: Egli, Dio, è Uno.', w: [
        ['قُلْ', 'di\u2019!', 'ق و ل', 'amr di قَالَ (verbo concavo): la vocale lunga cade nella sillaba chiusa'],
        ['هُوَ', 'egli', '', 'pronome; per molti grammatici ḍamīr al-shaʾn («la cosa è che…»)'],
        ['اللَّهُ', 'Dio', 'أ ل ه', 'marfūʿ'],
        ['أَحَدٌ', 'uno, unico', 'أ ح د', 'khabar indeterminato, marfūʿ con tanwīn'],
      ] },
      { ar: 'اللَّهُ الصَّمَدُ', it: 'Dio, l\u2019Assoluto (Colui al quale tutti si rivolgono).', w: [
        ['اللَّهُ', 'Dio', 'أ ل ه', 'mubtadaʾ'],
        ['الصَّمَدُ', 'l\u2019Assoluto, il Sostegno a cui si ricorre', 'ص م د', 'khabar determinato: frase nominale «Dio è l\u2019Assoluto»'],
      ] },
      { ar: 'لَمْ يَلِدْ وَلَمْ يُولَدْ', it: 'Non ha generato e non è stato generato.', w: [
        ['لَمْ', 'non (passato)', '', 'particella che regge il majzūm e nega il passato'],
        ['يَلِدْ', 'genera', 'و ل د', 'majzūm di وَلَدَ يَلِدُ: verbo assimilato, la wāw cade nel muḍāriʿ'],
        ['وَلَمْ', 'e non', '', ''],
        ['يُولَدْ', 'è generato', 'و ل د', 'muḍāriʿ passivo (yūlad), majzūm'],
      ] },
      { ar: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ', it: 'E nessuno Gli è pari.', w: [
        ['وَلَمْ', 'e non', '', ''],
        ['يَكُنْ', 'è', 'ك و ن', 'majzūm di كَانَ: yakūnu → yakun (sillaba chiusa)'],
        ['لَهُ', 'a Lui', '', 'li + hu'],
        ['كُفُوًا', 'pari, uguale', 'ك ف ء', 'khabar di kāna anticipato, manṣūb'],
        ['أَحَدٌ', 'alcuno', 'أ ح د', 'ism di kāna posposto, marfūʿ'],
      ] },
    ],
  },
  {
    id: 'kawthar', level: 1, cat: 'Corano', title: 'Sūrat al-Kawthar (108)', src: 'Corano 108:1–3',
    intro: 'Forma IV di un verbo difettivo, imperativi, ḍamīr al-faṣl.',
    s: [
      { ar: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ', it: 'In verità Noi ti abbiamo dato al-Kawthar (l\u2019Abbondanza).', w: [
        ['إِنَّا', 'in verità noi', '', 'إِنَّ + نَا'],
        ['أَعْطَيْنَاكَ', 'ti abbiamo dato', 'ع ط و', 'forma IV, māḍī 1ª plur. + suffisso ـكَ; verbo difettivo'],
        ['الْكَوْثَرَ', 'l\u2019abbondanza', 'ك ث ر', 'schema faw\u02bfal; secondo oggetto, manṣūb'],
      ] },
      { ar: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ', it: 'Prega dunque il tuo Signore e sacrifica.', w: [
        ['فَصَلِّ', 'prega dunque', 'ص ل و', 'fa + amr di صَلَّى (forma II difettiva): ṣallā → ṣalli'],
        ['لِرَبِّكَ', 'per il tuo Signore', 'ر ب ب', 'li + rabb + ka, majrūr'],
        ['وَانْحَرْ', 'e sacrifica', 'ن ح ر', 'amr di نَحَرَ يَنْحَرُ, la hamzat al-waṣl non si pronuncia'],
      ] },
      { ar: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ', it: 'In verità chi ti odia è lui il reciso (privo di posterità).', w: [
        ['إِنَّ', 'in verità', '', 'regge il manṣūb'],
        ['شَانِئَكَ', 'colui che ti odia', 'ش ن أ', 'participio attivo (fāʿil), ism di inna, manṣūb'],
        ['هُوَ', 'lui', '', 'ḍamīr al-faṣl: separa e rafforza il predicato'],
        ['الْأَبْتَرُ', 'il reciso', 'ب ت ر', 'schema afʿal, khabar di inna, marfūʿ'],
      ] },
    ],
  },
  {
    id: 'asr', level: 1, cat: 'Corano', title: 'Sūrat al-ʿAṣr (103)', src: 'Corano 103:1–3',
    intro: 'Giuramento, lām di rafforzamento, plurale femminile sano, forma VI reciproca.',
    s: [
      { ar: 'وَالْعَصْرِ', it: 'Per il tempo (che declina)!', w: [
        ['وَالْعَصْرِ', 'per il tempo', 'ع ص ر', 'wāw del giuramento + majrūr'],
      ] },
      { ar: 'إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ', it: 'In verità l\u2019uomo è in perdita,', w: [
        ['إِنَّ', 'in verità', '', ''],
        ['الْإِنْسَانَ', 'l\u2019uomo', 'أ ن س', 'ism di inna, manṣūb'],
        ['لَفِي', 'è davvero in', '', 'lām al-muzaḥlaqa (rafforzativa) + fī'],
        ['خُسْرٍ', 'perdita', 'خ س ر', 'majrūr con tanwīn'],
      ] },
      { ar: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ', it: 'eccetto coloro che credono e compiono le opere buone, e si raccomandano a vicenda la verità e si raccomandano a vicenda la pazienza.', w: [
        ['إِلَّا', 'eccetto', '', 'istithnāʾ: ciò che segue è manṣūb'],
        ['الَّذِينَ', 'coloro che', '', 'relativo plurale maschile'],
        ['آمَنُوا', 'credettero / credono', 'أ م ن', 'forma IV (ʾaʾmana → āmana), māḍī 3ª plur. m.'],
        ['وَعَمِلُوا', 'e compirono', 'ع م ل', 'forma I, māḍī 3ª plur. m.'],
        ['الصَّالِحَاتِ', 'le opere buone', 'ص ل ح', 'plur. f. sano del participio ṣāliḥ; manṣūb con kasra'],
        ['وَتَوَاصَوْا', 'e si raccomandarono a vicenda', 'و ص ي', 'forma VI (reciproca), difettiva, 3ª plur. m.'],
        ['بِالْحَقِّ', 'la verità', 'ح ق ق', 'bi + majrūr'],
        ['بِالصَّبْرِ', 'la pazienza', 'ص ب ر', 'bi + majrūr'],
      ] },
    ],
  },
  {
    id: 'alaq', level: 2, cat: 'Corano', title: 'Sūrat al-ʿAlaq (96:1–5)', src: 'Corano 96:1–5',
    intro: 'Imperativo di verbo hamzato, forma II con doppio oggetto, elativo.',
    s: [
      { ar: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ', it: 'Leggi (recita) nel nome del tuo Signore, che ha creato,', w: [
        ['اقْرَأْ', 'leggi! recita!', 'ق ر أ', 'amr di قَرَأَ يَقْرَأُ'],
        ['بِاسْمِ', 'nel nome', 'س م و', 'bi + ism, majrūr'],
        ['رَبِّكَ', 'del tuo Signore', 'ر ب ب', 'muḍāf ilayhi, majrūr'],
        ['الَّذِي', 'che', '', 'relativo singolare maschile'],
        ['خَلَقَ', 'creò', 'خ ل ق', 'māḍī 3ª sing. m.'],
      ] },
      { ar: 'خَلَقَ الْإِنْسَانَ مِنْ عَلَقٍ', it: 'ha creato l\u2019uomo da un grumo aderente.', w: [
        ['خَلَقَ', 'creò', 'خ ل ق', ''],
        ['الْإِنْسَانَ', 'l\u2019uomo', 'أ ن س', 'mafʿūl bihi'],
        ['مِنْ', 'da', '', ''],
        ['عَلَقٍ', 'grumo aderente', 'ع ل ق', 'nome collettivo, majrūr'],
      ] },
      { ar: 'اقْرَأْ وَرَبُّكَ الْأَكْرَمُ', it: 'Leggi! Il tuo Signore è il Generosissimo,', w: [
        ['اقْرَأْ', 'leggi!', 'ق ر أ', ''],
        ['وَرَبُّكَ', 'e il tuo Signore', 'ر ب ب', 'wāw circostanziale; mubtadaʾ'],
        ['الْأَكْرَمُ', 'il più generoso', 'ك ر م', 'elativo (ism al-tafḍīl) afʿal, khabar'],
      ] },
      { ar: 'الَّذِي عَلَّمَ بِالْقَلَمِ', it: 'che ha insegnato per mezzo del calamo,', w: [
        ['الَّذِي', 'che', '', ''],
        ['عَلَّمَ', 'insegnò', 'ع ل م', 'forma II causativa di عَلِمَ'],
        ['بِالْقَلَمِ', 'col calamo', 'ق ل م', 'bāʾ strumentale'],
      ] },
      { ar: 'عَلَّمَ الْإِنْسَانَ مَا لَمْ يَعْلَمْ', it: 'ha insegnato all\u2019uomo ciò che non sapeva.', w: [
        ['عَلَّمَ', 'insegnò', 'ع ل م', 'regge due oggetti'],
        ['الْإِنْسَانَ', 'all\u2019uomo', 'أ ن س', 'primo oggetto'],
        ['مَا', 'ciò che', '', 'relativo, secondo oggetto'],
        ['لَمْ يَعْلَمْ', 'non sapeva', 'ع ل م', 'lam + majzūm = passato negato'],
      ] },
    ],
  },
  {
    id: 'fatiha', level: 2, cat: 'Corano', title: 'Sūrat al-Fātiḥa (1)', src: 'Corano 1:1–7',
    intro: 'Iḍāfa, aggettivi, forma X, participi attivi e passivi.',
    s: [
      { ar: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', it: 'Nel nome di Dio, il Compassionevole, il Misericordioso.', w: [
        ['بِسْمِ', 'nel nome', 'س م و', 'nella basmala l\u2019alif di ism non si scrive'],
        ['اللَّهِ', 'di Dio', 'أ ل ه', 'muḍāf ilayhi'],
        ['الرَّحْمَنِ', 'il Compassionevole', 'ر ح م', 'schema faʿlān, naʿt majrūr'],
        ['الرَّحِيمِ', 'il Misericordioso', 'ر ح م', 'schema faʿīl, naʿt majrūr'],
      ] },
      { ar: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', it: 'La lode appartiene a Dio, Signore dei mondi,', w: [
        ['الْحَمْدُ', 'la lode', 'ح م د', 'mubtadaʾ (maṣdar)'],
        ['لِلَّهِ', 'a Dio', 'أ ل ه', 'li + Allāh: khabar (sintagma preposizionale)'],
        ['رَبِّ', 'Signore', 'ر ب ب', 'apposizione, majrūr, muḍāf'],
        ['الْعَالَمِينَ', 'dei mondi', 'ع ل م', 'plur. m. sano, majrūr in -īna'],
      ] },
      { ar: 'الرَّحْمَنِ الرَّحِيمِ', it: 'il Compassionevole, il Misericordioso,', w: [
        ['الرَّحْمَنِ', 'il Compassionevole', 'ر ح م', ''],
        ['الرَّحِيمِ', 'il Misericordioso', 'ر ح م', ''],
      ] },
      { ar: 'مَالِكِ يَوْمِ الدِّينِ', it: 'Padrone del giorno del giudizio.', w: [
        ['مَالِكِ', 'padrone', 'م ل ك', 'participio attivo fāʿil, muḍāf'],
        ['يَوْمِ', 'del giorno', 'ي و م', 'muḍāf ilayhi e a sua volta muḍāf'],
        ['الدِّينِ', 'del giudizio / della retribuzione', 'د ي ن', ''],
      ] },
      { ar: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', it: 'Te noi adoriamo e Te invochiamo in aiuto.', w: [
        ['إِيَّاكَ', 'Te (solo)', '', 'pronome oggetto isolato, anticipato: valore restrittivo'],
        ['نَعْبُدُ', 'adoriamo', 'ع ب د', 'muḍāriʿ 1ª plur.'],
        ['نَسْتَعِينُ', 'chiediamo aiuto', 'ع و ن', 'forma X di verbo concavo: nastaʿwinu → nastaʿīnu'],
      ] },
      { ar: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', it: 'Guidaci sulla via retta,', w: [
        ['اهْدِنَا', 'guidaci', 'ه د ي', 'amr di هَدَى يَهْدِي (difettivo: la yāʾ cade) + نَا'],
        ['الصِّرَاطَ', 'la via', 'ص ر ط', 'secondo oggetto'],
        ['الْمُسْتَقِيمَ', 'retta', 'ق و م', 'participio attivo forma X (concavo): mustaqīm'],
      ] },
      { ar: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', it: 'la via di coloro che hai colmato di grazia, non di coloro su cui è l\u2019ira, né degli sviati.', w: [
        ['صِرَاطَ', 'la via', 'ص ر ط', 'badal (apposizione), manṣūb'],
        ['الَّذِينَ', 'di coloro che', '', ''],
        ['أَنْعَمْتَ', 'hai beneficato', 'ن ع م', 'forma IV, māḍī 2ª sing. m.'],
        ['عَلَيْهِمْ', 'su di loro', '', ''],
        ['غَيْرِ', 'non (altri che)', 'غ ي ر', 'majrūr: qualifica al-ladhīna'],
        ['الْمَغْضُوبِ', 'oggetto d\u2019ira', 'غ ض ب', 'participio passivo forma I mafʿūl'],
        ['وَلَا', 'e non', '', ''],
        ['الضَّالِّينَ', 'gli sviati', 'ض ل ل', 'participio attivo di verbo sordo (ḍāll), plur. m. sano, majrūr'],
      ] },
    ],
  },
  {
    id: 'niyyat', level: 2, cat: 'Hadith', title: 'Le azioni secondo le intenzioni', src: 'al-Bukhārī n. 1; Muslim (ḥadīth di ʿUmar)',
    intro: 'إِنَّمَا restrittivo, plurali fratti, verbo difettivo.',
    s: [
      { ar: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', it: 'Le azioni valgono soltanto secondo le intenzioni,', w: [
        ['إِنَّمَا', 'soltanto', '', 'particella restrittiva (ḥaṣr); non regge il manṣūb'],
        ['الْأَعْمَالُ', 'le azioni', 'ع م ل', 'plurale fratto afʿāl di عَمَل, mubtadaʾ'],
        ['بِالنِّيَّاتِ', 'secondo le intenzioni', 'ن و ي', 'plur. f. sano di نِيَّة'],
      ] },
      { ar: 'وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى', it: 'e a ciascuno spetta soltanto ciò che ha inteso.', w: [
        ['لِكُلِّ', 'a ciascun', 'ك ل ل', 'khabar anticipato'],
        ['امْرِئٍ', 'uomo, persona', 'م ر أ', 'majrūr di امْرُؤٌ (la vocale di rāʾ segue il caso)'],
        ['مَا', 'ciò che', '', 'mubtadaʾ posposto'],
        ['نَوَى', 'intese', 'ن و ي', 'māḍī di verbo difettivo'],
      ] },
    ],
  },
  {
    id: 'akh', level: 2, cat: 'Hadith', title: 'Amare per il fratello', src: 'al-Bukhārī; Muslim (ḥadīth di Anas)',
    intro: 'حَتَّى + manṣūb, forma IV di verbo sordo, i «cinque nomi».',
    s: [
      { ar: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ', it: 'Nessuno di voi crede (veramente) finché non ama per il suo fratello ciò che ama per sé stesso.', w: [
        ['لَا يُؤْمِنُ', 'non crede', 'أ م ن', 'forma IV, muḍāriʿ marfūʿ negato da lā'],
        ['أَحَدُكُمْ', 'uno di voi', 'أ ح د', 'fāʿil'],
        ['حَتَّى', 'finché', '', 'regge il manṣūb'],
        ['يُحِبَّ', 'ami', 'ح ب ب', 'forma IV sorda (aḥabba), manṣūb'],
        ['لِأَخِيهِ', 'per suo fratello', 'أ خ و', 'akh è uno dei «cinque nomi»: majrūr in -ī'],
        ['مَا', 'ciò che', '', 'relativo'],
        ['يُحِبُّ', 'ama', 'ح ب ب', 'marfūʿ'],
        ['لِنَفْسِهِ', 'per sé stesso', 'ن ف س', 'nafs + pronome = riflessivo'],
      ] },
    ],
  },
  {
    id: 'husn', level: 2, cat: 'Hadith', title: 'Lasciare ciò che non riguarda', src: 'al-Tirmidhī; Ibn Māja; al-Nawawī, Arbaʿūn n. 12',
    intro: 'Predicato anticipato, maṣdar con valore verbale.',
    s: [
      { ar: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ', it: 'Fa parte della bellezza dell\u2019Islam di una persona lasciare ciò che non la riguarda.', w: [
        ['مِنْ حُسْنِ', 'fa parte della bellezza', 'ح س ن', 'khabar anticipato'],
        ['إِسْلَامِ', 'dell\u2019islam', 'س ل م', 'maṣdar della forma IV'],
        ['الْمَرْءِ', 'della persona', 'م ر أ', ''],
        ['تَرْكُهُ', 'il suo lasciare', 'ت ر ك', 'maṣdar, mubtadaʾ posposto; regge un oggetto come un verbo'],
        ['مَا', 'ciò che', '', ''],
        ['لَا يَعْنِيهِ', 'non lo riguarda', 'ع ن ي', 'verbo difettivo + suffisso'],
      ] },
    ],
  },
  {
    id: 'nasiha', level: 2, cat: 'Hadith', title: 'La religione è lealtà', src: 'Muslim (ḥadīth di Tamīm al-Dārī)',
    intro: 'Frase nominale definita, verbo concavo al māḍī, catena di genitivi.',
    s: [
      { ar: 'الدِّينُ النَّصِيحَةُ', it: 'La religione è la lealtà (il consiglio sincero).', w: [
        ['الدِّينُ', 'la religione', 'د ي ن', 'mubtadaʾ'],
        ['النَّصِيحَةُ', 'la lealtà, il consiglio sincero', 'ن ص ح', 'khabar determinato: valore restrittivo'],
      ] },
      { ar: 'قُلْنَا: لِمَنْ؟ قَالَ: لِلَّهِ وَلِكِتَابِهِ وَلِرَسُولِهِ وَلِأَئِمَّةِ الْمُسْلِمِينَ وَعَامَّتِهِمْ', it: 'Dicemmo: verso chi? Disse: verso Dio, il Suo Libro, il Suo Messaggero, le guide dei musulmani e la loro gente comune.', w: [
        ['قُلْنَا', 'dicemmo', 'ق و ل', 'māḍī concavo: qāla → qul-nā davanti a desinenza consonantica'],
        ['لِمَنْ', 'per chi?', '', ''],
        ['قَالَ', 'disse', 'ق و ل', ''],
        ['وَلِكِتَابِهِ', 'e al Suo Libro', 'ك ت ب', ''],
        ['وَلِرَسُولِهِ', 'e al Suo Messaggero', 'ر س ل', ''],
        ['وَلِأَئِمَّةِ', 'e alle guide', 'أ م م', 'plurale fratto di إِمَام'],
        ['الْمُسْلِمِينَ', 'dei musulmani', 'س ل م', 'participio attivo forma IV, plur. sano'],
        ['وَعَامَّتِهِمْ', 'e della loro gente comune', 'ع م م', ''],
      ] },
    ],
  },
  {
    id: 'najat', level: 3, cat: 'Filosofia', title: 'Ibn Sīnā: la definizione dell\u2019anima', src: 'Ibn Sīnā, al-Najāt / al-Shifāʾ (Nafs), sulla scia di Aristotele',
    intro: 'Catena di aggettivi (nuʿūt) e lessico tecnico della falsafa.',
    s: [
      { ar: 'النَّفْسُ كَمَالٌ أَوَّلٌ لِجِسْمٍ طَبِيعِيٍّ آلِيٍّ ذِي حَيَاةٍ بِالْقُوَّةِ', it: 'L\u2019anima è la perfezione prima di un corpo naturale organico che ha la vita in potenza.', w: [
        ['النَّفْسُ', 'l\u2019anima', 'ن ف س', 'mubtadaʾ'],
        ['كَمَالٌ', 'perfezione (entelechia)', 'ك م ل', 'khabar'],
        ['أَوَّلٌ', 'prima', 'أ و ل', 'naʿt'],
        ['لِجِسْمٍ', 'di un corpo', 'ج س م', ''],
        ['طَبِيعِيٍّ', 'naturale', 'ط ب ع', 'nisba'],
        ['آلِيٍّ', 'organico (dotato di strumenti)', 'أ و ل', 'nisba da آلَة «strumento»'],
        ['ذِي حَيَاةٍ', 'dotato di vita', 'ح ي ي', 'ذُو «possessore di», majrūr ذِي'],
        ['بِالْقُوَّةِ', 'in potenza', 'ق و ي', 'termine tecnico, opposto a بِالْفِعْلِ «in atto»'],
      ] },
    ],
  },
  {
    id: 'tahafut', level: 3, cat: 'Filosofia', title: 'al-Ghazālī: causa ed effetto', src: 'al-Ghazālī, Tahāfut al-falāsifa, questione XVII',
    intro: 'Passivo del muḍāriʿ, ḥāl/tamyīz all\u2019accusativo, negazione di frase nominale con لَيْسَ.',
    s: [
      { ar: 'الِاقْتِرَانُ بَيْنَ مَا يُعْتَقَدُ فِي الْعَادَةِ سَبَبًا وَبَيْنَ مَا يُعْتَقَدُ مُسَبَّبًا لَيْسَ ضَرُورِيًّا عِنْدَنَا', it: 'La congiunzione tra ciò che abitualmente si ritiene causa e ciò che si ritiene effetto non è, per noi, necessaria.', w: [
        ['الِاقْتِرَانُ', 'la congiunzione', 'ق ر ن', 'maṣdar della forma VIII, mubtadaʾ'],
        ['بَيْنَ', 'tra', '', ''],
        ['يُعْتَقَدُ', 'è ritenuto', 'ع ق د', 'forma VIII passiva, muḍāriʿ'],
        ['فِي الْعَادَةِ', 'abitualmente', 'ع و د', ''],
        ['سَبَبًا', 'causa', 'س ب ب', 'secondo complemento del verbo «ritenere», manṣūb'],
        ['مُسَبَّبًا', 'effetto (causato)', 'س ب ب', 'participio passivo forma II'],
        ['لَيْسَ', 'non è', '', 'sorella di kāna: khabar manṣūb'],
        ['ضَرُورِيًّا', 'necessario', 'ض ر ر', 'nisba, khabar di laysa'],
        ['عِنْدَنَا', 'per noi', '', 'cioè secondo la nostra dottrina'],
      ] },
    ],
  },
  {
    id: 'munqidh', level: 3, cat: 'Filosofia', title: 'al-Ghazālī: la sete di verità', src: 'al-Ghazālī, al-Munqidh min al-ḍalāl (prologo)',
    intro: 'Prosa d\u2019arte: coppie sinonimiche, ḥāl, forma VII, passivo.',
    s: [
      { ar: 'وَقَدْ كَانَ التَّعَطُّشُ إِلَى دَرْكِ حَقَائِقِ الْأُمُورِ دَأْبِي وَدَيْدَنِي مِنْ أَوَّلِ أَمْرِي وَرَيْعَانِ عُمُرِي', it: 'La sete di cogliere la realtà vera delle cose era la mia abitudine e la mia consuetudine fin dall\u2019inizio della mia vita e dal fiore della mia età,', w: [
        ['قَدْ كَانَ', 'era (già)', 'ك و ن', 'qad + māḍī: valore di compiutezza'],
        ['التَّعَطُّشُ', 'la sete', 'ع ط ش', 'maṣdar forma V, ism di kāna'],
        ['دَرْكِ', 'il cogliere', 'د ر ك', 'maṣdar'],
        ['حَقَائِقِ', 'le realtà vere', 'ح ق ق', 'plurale fratto di حَقِيقَة'],
        ['الْأُمُورِ', 'delle cose', 'أ م ر', 'plurale di أَمْر'],
        ['دَأْبِي وَدَيْدَنِي', 'mia abitudine e mia consuetudine', 'د أ ب', 'coppia sinonimica; khabar di kāna'],
        ['رَيْعَانِ', 'il fiore, il primo vigore', 'ر ي ع', ''],
        ['عُمُرِي', 'della mia vita', 'ع م ر', ''],
      ] },
      { ar: 'غَرِيزَةً وَفِطْرَةً مِنَ اللَّهِ وُضِعَتَا فِي جِبِلَّتِي، لَا بِاخْتِيَارِي وَحِيلَتِي', it: 'istinto e natura innata posti da Dio nella mia costituzione, non per mia scelta e mio artificio,', w: [
        ['غَرِيزَةً', 'istinto', 'غ ر ز', 'ḥāl, manṣūb'],
        ['فِطْرَةً', 'natura innata', 'ف ط ر', ''],
        ['وُضِعَتَا', 'furono poste (le due)', 'و ض ع', 'māḍī passivo, 3ª duale f.'],
        ['جِبِلَّتِي', 'la mia costituzione', 'ج ب ل', ''],
        ['بِاخْتِيَارِي', 'per mia scelta', 'خ ي ر', 'maṣdar forma VIII'],
        ['حِيلَتِي', 'mio espediente', 'ح و ل', ''],
      ] },
      { ar: 'حَتَّى انْحَلَّتْ عَنِّي رَابِطَةُ التَّقْلِيدِ، وَانْكَسَرَتْ عَلَيَّ الْعَقَائِدُ الْمَوْرُوثَةُ عَلَى قُرْبِ عَهْدِ سِنِّ الصِّبَا', it: 'finché si sciolse da me il vincolo dell\u2019imitazione (taqlīd) e si spezzarono le credenze ereditate, quando ero ancora vicino all\u2019età della giovinezza.', w: [
        ['انْحَلَّتْ', 'si sciolse', 'ح ل ل', 'forma VII di verbo sordo'],
        ['رَابِطَةُ', 'il vincolo', 'ر ب ط', 'fāʿil'],
        ['التَّقْلِيدِ', 'del taqlīd', 'ق ل د', 'maṣdar forma II: accettazione per autorità'],
        ['وَانْكَسَرَتْ', 'e si spezzarono', 'ك س ر', 'forma VII'],
        ['الْعَقَائِدُ', 'le credenze', 'ع ق د', 'plurale fratto di عَقِيدَة'],
        ['الْمَوْرُوثَةُ', 'ereditate', 'و ر ث', 'participio passivo forma I'],
        ['قُرْبِ عَهْدِ', 'vicinanza di tempo', 'ق ر ب', ''],
        ['سِنِّ الصِّبَا', 'l\u2019età della giovinezza', 'ص ب و', ''],
      ] },
    ],
  },
  {
    id: 'fasl', level: 4, cat: 'Filosofia', title: 'Ibn Rushd: lo scopo del Faṣl al-maqāl', src: 'Ibn Rushd, Faṣl al-maqāl (incipit)',
    intro: 'Periodo argomentativo: أَنْ + manṣūb, interrogativa indiretta con هَلْ… أَمْ, lessico giuridico.',
    s: [
      { ar: 'فَإِنَّ الْغَرَضَ مِنْ هَذَا الْقَوْلِ أَنْ نَفْحَصَ، عَلَى جِهَةِ النَّظَرِ الشَّرْعِيِّ', it: 'Lo scopo di questo discorso è esaminare, dal punto di vista della speculazione giuridico-religiosa,', w: [
        ['الْغَرَضَ', 'lo scopo', 'غ ر ض', 'ism di inna'],
        ['الْقَوْلِ', 'il discorso, trattato', 'ق و ل', ''],
        ['أَنْ نَفْحَصَ', 'che esaminiamo', 'ف ح ص', 'an + manṣūb = maṣdar muʾawwal, khabar'],
        ['عَلَى جِهَةِ', 'dal punto di vista', 'و ج ه', ''],
        ['النَّظَرِ', 'speculazione', 'ن ظ ر', ''],
        ['الشَّرْعِيِّ', 'legale-religiosa', 'ش ر ع', 'nisba'],
      ] },
      { ar: 'هَلِ النَّظَرُ فِي الْفَلْسَفَةِ وَعُلُومِ الْمَنْطِقِ مُبَاحٌ بِالشَّرْعِ، أَمْ مَحْظُورٌ، أَمْ مَأْمُورٌ بِهِ: إِمَّا عَلَى جِهَةِ النَّدْبِ، وَإِمَّا عَلَى جِهَةِ الْوُجُوبِ', it: 'se lo studio della filosofia e delle scienze logiche sia permesso dalla Legge, o vietato, o prescritto: o a titolo di raccomandazione, o a titolo di obbligo.', w: [
        ['هَلِ', 'se', '', 'kasra di collegamento davanti all\u2019articolo'],
        ['الْفَلْسَفَةِ', 'la filosofia', '', 'prestito dal greco, quadrilittero'],
        ['عُلُومِ الْمَنْطِقِ', 'le scienze della logica', 'ن ط ق', ''],
        ['مُبَاحٌ', 'permesso', 'ب و ح', 'participio passivo forma IV (concavo)'],
        ['مَحْظُورٌ', 'vietato', 'ح ظ ر', 'participio passivo forma I'],
        ['مَأْمُورٌ بِهِ', 'prescritto', 'أ م ر', 'participio passivo + preposizione'],
        ['النَّدْبِ', 'raccomandazione', 'ن د ب', 'categoria giuridica (mandūb)'],
        ['الْوُجُوبِ', 'obbligo', 'و ج ب', 'categoria giuridica (wājib)'],
      ] },
    ],
  },
  {
    id: 'mu3allaq', level: 4, cat: 'Filosofia', title: 'Ibn Sīnā: l\u2019uomo sospeso', src: 'Ibn Sīnā, al-Shifāʾ, Nafs I,1',
    intro: 'Periodo lungo: passivi coordinati, maṣdar assoluto (mafʿūl muṭlaq), proposizione consecutiva.',
    s: [
      { ar: 'يَجِبُ أَنْ يَتَوَهَّمَ الْوَاحِدُ مِنَّا كَأَنَّهُ خُلِقَ دَفْعَةً وَخُلِقَ كَامِلًا', it: 'Bisogna che ciascuno di noi immagini di essere stato creato tutto in un colpo e creato perfetto,', w: [
        ['يَجِبُ', 'è necessario', 'و ج ب', 'verbo assimilato'],
        ['يَتَوَهَّمَ', 'immagini', 'و ه م', 'forma V, manṣūb dopo an'],
        ['الْوَاحِدُ مِنَّا', 'ciascuno di noi', 'و ح د', ''],
        ['كَأَنَّهُ', 'come se egli', '', 'sorella di inna'],
        ['خُلِقَ', 'fosse stato creato', 'خ ل ق', 'māḍī passivo'],
        ['دَفْعَةً', 'in un colpo', 'د ف ع', 'avverbiale, manṣūb'],
        ['كَامِلًا', 'perfetto', 'ك م ل', 'ḥāl'],
      ] },
      { ar: 'لَكِنَّهُ حُجِبَ بَصَرُهُ عَنْ مُشَاهَدَةِ الْخَارِجَاتِ، وَخُلِقَ يَهْوِي فِي هَوَاءٍ أَوْ خَلَاءٍ هُوِيًّا لَا يَصْدِمُهُ فِيهِ قِوَامُ الْهَوَاءِ', it: 'ma con la vista impedita dall\u2019osservare le cose esterne, e creato mentre precipita nell\u2019aria o nel vuoto, di una caduta in cui la consistenza dell\u2019aria non lo urta.', w: [
        ['حُجِبَ', 'fu velato, impedito', 'ح ج ب', 'māḍī passivo'],
        ['بَصَرُهُ', 'la sua vista', 'ب ص ر', 'nāʾib al-fāʿil'],
        ['مُشَاهَدَةِ', 'osservazione', 'ش ه د', 'maṣdar forma III'],
        ['الْخَارِجَاتِ', 'le cose esterne', 'خ ر ج', 'plur. f. del participio attivo'],
        ['يَهْوِي', 'precipita', 'ه و ي', 'difettivo; ḥāl in forma di frase verbale'],
        ['خَلَاءٍ', 'vuoto', 'خ ل و', ''],
        ['هُوِيًّا', 'una caduta', 'ه و ي', 'mafʿūl muṭlaq qualificato'],
        ['يَصْدِمُهُ', 'lo urta', 'ص د م', ''],
        ['قِوَامُ الْهَوَاءِ', 'la consistenza dell\u2019aria', 'ق و م', 'fāʿil'],
      ] },
    ],
  },
];

if (typeof module !== 'undefined') module.exports = { TEXTS };
