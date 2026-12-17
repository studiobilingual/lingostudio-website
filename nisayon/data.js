// Content for the internal trial (lessons 0-2). Phase 1 rewrite, 17 Dec 2026.
// Source of truth: pilot-design-review-2026-12-16/DESIGN-final.md (§3 lesson 0, §4 signs/words, §5 step, §7 content)
// and BUILD-NOTES.md. Checked automatically by nisayon/tools/check-content.js (run: node nisayon/tools/check-content.js).
//
// Rules kept here:
// - Ids never change. New items get new ids (w216, w217); the second form of a pair gets the same id + "b" (w110b).
// - Full nikud on all Hebrew (Hebrew Academy rules), ktiv male. Anything the teacher must decide is marked "NIKUD?".
// - Every sentence, card example and dialogue line uses ONLY words taught by that point (names allowed).
//   Lesson-0 reading words do NOT count as taught words.
// - Every Hebrew text uses only letters and vowel signs taught by that point (lesson 0 parts, then the §4 table).
// - No audio recording / text-to-speech here: audio files are nisayon/audio/<id>.mp3 (teacher's own voice).
//
// Positions: a lesson-1/2 sign card has step:'L1S1' and at:<word id> = shown right before that word
// (at:'end' = right before the cloze / grammar / dialogue part of the step). order sorts cards with the same "at".

// ---------- Letters ----------
// part = lesson-0 part (1-3) or 0. step = lesson 1-2 step that teaches it (null in lesson 0 / after the pilot).
// final = the end-of-word form, taught on the same card. Lesson-0 cards have no example word (ex:null):
// the reading words of the part are the examples. In lessons 1-2 the example is the step word that needs the sign.
// clips = audio clips per form [shown form, audio id from the content sheet, sheet English]; default = letter-<id>.
// twin = the same-sound line on the card. check = the built-in 1-tap check (lessons 1-2).
// sound = what the learner picks in the quiz. Letters with the same sound (א/ע, ט/ת, ח/כ, ס/שׂ) are never offered together.
const LETTERS = [
  // Lesson 0, part 1: א ב ת + "a"
  {id:'alef',  ch:'א', name:'Alef', sound:'silent', part:1, step:null, ex:null, exEn:null, mark:'א',
    shape:'Two little arms on a slanted line.',
    note:'Alef has no sound of its own. It carries the vowel: אַ = a.'},
  {id:'bet',   ch:'ב', clips:[['בּ','letter-bet','Bet (b)'],['ב','letter-vet','Vet (v)']], name:'Bet / Vet', sound:'b / v', part:1, step:null, ex:null, exEn:null, mark:'ב',
    shape:'A house with a floor that sticks out at the bottom.',
    note:'With a dot inside (בּ) = b. Without the dot (ב) = v.'},
  {id:'tav',   ch:'ת', name:'Tav', sound:'t', part:1, step:null, ex:null, exEn:null, mark:'ת',
    shape:'Two legs, the left one has a little foot.',
    note:'A dot inside (תּ) changes nothing: still t.'},
  // Lesson 0, part 2: ג ד ה + "o" (incl. וֹ)
  {id:'gimel', ch:'ג', name:'Gimel', sound:'g', part:2, step:null, ex:null, exEn:null, mark:'ג',
    shape:'A neck with one foot kicking forward.',
    note:'Always a hard g, as in "go". A dot inside (גּ) changes nothing.'},
  {id:'dalet', ch:'ד', name:'Dalet', sound:'d', part:2, step:null, ex:null, exEn:null, mark:'ד',
    shape:'A sharp corner at the top right, like a door frame.',
    note:'A dot inside (דּ) changes nothing.'},
  {id:'he',    ch:'ה', name:'Hey', sound:'h', part:2, step:null, ex:null, exEn:null, mark:'ה',
    shape:'Like ד, with a little window open at the top left.',
    note:'ה = h, as in "hello".'},
  // ו in lesson 0 only as part of the "o" sign (וֹ): taught on the v-o card, not on its own card (onCard).
  // ו = v comes as a mini card in L1S1 (m-v), ו = u (וּ) on the u card in L1S2.
  {id:'vav',   ch:'ו', name:'Vav', sound:'o (וֹ)', part:2, onCard:'v-o', step:null, ex:null, exEn:null, mark:'ו',
    shape:'A straight line with a small hook on top.',
    note:'With a dot on top, וֹ = o.'},
  // Lesson 0, part 3: מ/ם ל י + "i"
  {id:'mem',   ch:'מ', clips:[['מ','letter-mem','Mem (m)'],['ם','letter-mem-s','Final Mem (m (end))']], final:'ם', name:'Mem', sound:'m', part:3, step:null, ex:null, exEn:null, mark:'מ',
    shape:'מ is open at the bottom left. At the end of a word it is a closed box: ם.',
    note:'One letter, two shapes: מ, and at the end of a word ם. Both = m.'},
  {id:'lamed', ch:'ל', name:'Lamed', sound:'l', part:3, step:null, ex:null, exEn:null, mark:'ל',
    shape:'The tallest letter. It goes up above the line.',
    note:'ל = l.'},
  {id:'yod',   ch:'י', name:'Yod', sound:'y', part:3, step:null, ex:null, exEn:null, mark:'י',
    shape:'The smallest letter, a little hanging hook.',
    note:'With a vowel of its own י = y. After the "i" dot it is silent, part of "i".'},
  // Lesson 1, step 1: ש (shin/sin dot), נ/ן  (+ shva family and "e" in VOWELS)
  {id:'shin',  ch:'ש', clips:[['שׁ','letter-shin','Shin (sh)'],['שׂ','letter-sin','Sin (s)']], name:'Shin / Sin', sound:'sh / s', part:0, step:'L1S1', at:'w101', ex:'שָׁלוֹם', exEn:'hello', mark:'ש',
    shape:'Three arms, like a crown.',
    note:'Dot on the right (שׁ) = sh. Dot on the left (שׂ) = s.',
    check:{q:'Which one is "sh"?', opts:['שׁ','שׂ'], ok:'שׁ'}},
  {id:'nun',   ch:'נ', clips:[['נ','letter-nun','Nun (n)'],['ן','letter-nun-s','Final Nun (n (end))']], final:'ן', name:'Nun', sound:'n', part:0, step:'L1S1', at:'w102', order:2, ex:'אֲנִי', exEn:'I', mark:'נ',
    shape:'נ is a narrow hook. At the end of a word it is a long line down: ן.',
    note:'One letter, two shapes: נ, and at the end of a word ן. Both = n.',
    check:{q:'Which letter is "n"?', opts:['נ','ג'], ok:'נ'}},
  // Lesson 1, step 2: כּ/כ/ך  (+ "u" in VOWELS)
  {id:'kaf',   ch:'כ', clips:[['כּ','letter-kaf','Kaf (k)'],['כ','letter-khaf','Khaf (kh)'],['ך','letter-kaf-s','Final Khaf (kh (end))']], final:'ך', name:'Kaf / Khaf', sound:'k / kh', part:0, step:'L1S2', at:'w110', ex:'כֵּן', exEn:'yes', mark:'כ',
    shape:'A round back, open on the left.',
    note:'With a dot (כּ) = k. Without the dot (כ) = kh. At the end of a word: ך (kh), with a long leg down.',
    check:{q:'Which one is "k"?', opts:['כּ','כ'], ok:'כּ'}},
  // Lesson 1, step 3: ח, פּ/פ/ף, ע
  {id:'het',   ch:'ח', name:'Het', sound:'kh', part:0, step:'L1S3', at:'w107', ex:'אֲנַחְנוּ', exEn:'we', mark:'ח',
    shape:'Like ה, but closed at the top left.',
    note:'A "kh" from the throat, like Bach in German.', twin:'Sounds like כ without a dot.',
    check:{q:'Which letter is "kh"?', opts:['ח','ה'], ok:'ח'}},
  {id:'pe',    ch:'פ', clips:[['פּ','letter-pe','Pe (p)'],['פ','letter-fe','Fe (f)'],['ף','letter-pe-s','Final Fe (f (end))']], final:'ף', name:'Pe / Fe', sound:'p / f', part:0, step:'L1S3', at:'w112', order:1, ex:'מִשְׁפָּחָה', exEn:'family', mark:'פ',
    // BUILD-NOTES (review 7): the פ card must not show מֵאֵיפֹה before the ֵי mini card, so its example is מִשְׁפָּחָה.
    shape:'A mouth with a tooth inside.',
    note:'With a dot (פּ) = p. Without the dot (פ) = f. At the end of a word: ף (f).',
    check:{q:'Which one is "f"?', opts:['פּ','פ'], ok:'פ'}},
  {id:'ayin',  ch:'ע', name:'Ayin', sound:'silent', part:0, step:'L1S3', at:'w113', order:1, ex:'נָעִים', exEn:'pleasant', mark:'ע',
    // taught like א: no sound of its own; its check and warm-up task is reading a syllable, never a sound quiz.
    shape:'Two arms meeting in a tail at the bottom left.',
    note:'No sound of its own, like א. It carries the vowel: עַ = a, עִ = i.', twin:'Sounds like א.',
    check:{q:'How do you read עַ?', opts:['a','i'], ok:'a'}},
  // Lesson 2: ר (S1), ס (S2), ט (S3)
  {id:'resh',  ch:'ר', name:'Resh', sound:'r', part:0, step:'L2S1', at:'w202', ex:'גָּר', exEn:'lives (m)', mark:'ר',
    shape:'A round corner. ד has a sharp corner.',
    note:'ר = r, from the back of the throat.',
    check:{q:'Which letter is "r"?', opts:['ר','ד'], ok:'ר'}},
  {id:'samekh',ch:'ס', name:'Samekh', sound:'s', part:0, step:'L2S2', at:'w207', ex:'מִסְפָּר', exEn:'number', mark:'ס',
    shape:'A closed circle.',
    note:'ס = s.', twin:'Sounds like שׂ (ש with the dot on the left).',
    check:{q:'Which letter is "s"?', opts:['ס','ם'], ok:'ס'}},
  {id:'tet',   ch:'ט', name:'Tet', sound:'t', part:0, step:'L2S3', at:'w215', ex:'טוֹב', exEn:'good', mark:'ט',
    shape:'A round cup with one arm curled in.',
    note:'ט = t.', twin:'Sounds like ת.',
    check:{q:'Which letter is "t"?', opts:['ט','מ'], ok:'ט'}},
  // After the pilot (not taught in lessons 0-2): shown on the letter chart only.
  {id:'zayin', ch:'ז', name:'Zayin', sound:'z', part:0, step:null, ex:null, exEn:null, mark:'ז', shape:'Looks like ו with a little hat.', note:'ז = z.'},
  {id:'tzadi', ch:'צ', clips:[['צ','letter-tzadi','Tzadi (tz)'],['ץ','letter-tzadi-s','Final Tzadi (tz (end))']], final:'ץ', name:'Tzadi', sound:'tz', part:0, step:null, ex:null, exEn:null, mark:'צ', shape:'A Y-shape with a flat foot.', note:'"tz" as in "pizza". At the end of a word: ץ.'},
  {id:'kuf',   ch:'ק', name:'Kuf', sound:'k', part:0, step:null, ex:null, exEn:null, mark:'ק', shape:'Its leg goes below the line.', note:'Sounds like כּ (Kaf with a dot).'}
];

// ---------- Vowel signs ----------
// marks = the nikud signs that make this vowel (used to find which signs a word needs).
// Not taught in the pilot (the checker rejects them): segol ֶ, qubuts ֻ, hataf segol ֱ, hataf kamatz ֳ, kamatz katan ׇ.
const VOWELS = [
  {id:'v-a', part:1, step:null, marks:'\u05B7\u05B8', show:'בָּ  בַּ', say:'a',
    note:'Two marks, same sound: a line (בַּ) or a small T (בָּ) under the letter = "a".'},
  {id:'v-o', part:2, step:null, marks:'\u05B9\u05BA', show:'בּוֹ  בֹּ', say:'o',
    note:'A dot on top = "o". Often on a ו: וֹ = o, as in דּוֹד.'},
  {id:'v-i', part:3, step:null, marks:'\u05B4', show:'בִּי  בִּ', say:'i',
    note:'One dot under the letter = "i": בִּ = bi. Often with a י after it, which is then silent: מִי = mi.'},
  // shva family (L1S1): ְ = silent or a very quick "e"; ֲ = short "a". Card example only שְׁמִי (BUILD-NOTES review 6).
  {id:'v-shva', noAudio:true, part:0, step:'L1S1', at:'w102', order:1, marks:'\u05B0\u05B2', show:'שְׁמִי  ·  אֲ', say:'silent or quick e · short a', ex:'שְׁמִי', exEn:'my name',
    note:'Two dots one above the other under a letter (like under שׁ in שְׁמִי) = silent, or a very quick "e": שְׁמִי = shmi. With a line beside them (אֲ) = a short "a" (you need it in the next word).',
    check:{q:'How do you read שְׁמִי?', opts:['shmi','sha-MI'], ok:'shmi'}},
  // e (L1S1) = tsere ֵ only.
  {id:'v-e', part:0, step:'L1S1', at:'w109', marks:'\u05B5', show:'בֵּ', say:'e', ex:'שֵׁם', exEn:'name',
    note:'Two dots side by side under the letter = "e": שֵׁם = shem.',
    check:{q:'How do you read שֵׁ?', opts:['she','sha'], ok:'she'}},
  // u (L1S2) = וּ (shuruk). The card shows וּ / וֹ / ו (v) side by side (BUILD-NOTES review 5).
  {id:'v-u', part:0, step:'L1S2', at:'w105', marks:'', show:'וּ  ·  וֹ  ·  ו', say:'u', ex:'הוּא', exEn:'he',
    note:'A ו with a dot in its middle (וּ) = "u": הוּא = hu. Compare: וֹ = o, and ו with a vowel of its own = v.',
    check:{q:'How do you read הוּ?', opts:['hu','ho'], ok:'hu'}}
];

// ---------- Mini cards (not new signs: second jobs of known letters, prefixes, the dagesh note) ----------
// Shown inline, right before the first item that needs them (at most 2 per step).
const MINI = [
  {id:'m-dagesh', kind:'note', part:1, he:'בּ', say:'dot inside', note:'A dot inside a letter: in בּ it makes "b". In most letters it changes nothing (תּ = t).'},
  {id:'m-y',  kind:'sign', part:3, atRead:'r-yam', he:'יָם', say:'y', note:'י with a vowel of its own = y: יָם = yam. After the "i" dot it is part of "i": מִי = mi.'},
  {id:'m-ha', kind:'prefix', part:2, atRead:'r-hadod', step:'L2S1', at:'w205', order:1, he:'הַ', say:'ha = the',
    note:'הַ at the start of a word = "the".', ex:'הַבַּיִת', exEn:'the house', exL0:'הַדּוֹד', exL0En:'the uncle'},
  {id:'m-h-silent', kind:'sign', step:'L1S1', at:'w103', he:'אַתָּה', say:'silent ה', note:'ה at the end of a word is silent: אַתָּה = a-TA.'},
  {id:'m-v',  kind:'sign', step:'L1S1', at:'end', he:'דָּוִד', say:'v', note:'ו with a vowel of its own = v: דָּוִד = da-VID.', twin:'ב without a dot sounds the same as ו.'},
  {id:'m-ve', kind:'prefix', step:'L1S3', at:'w107', he:'וְ', say:'ve = and', note:'וְ at the start of a word = "and": דָּן וְדַלְיָה = Dan and Dalya.'},
  {id:'m-ei', kind:'sign', step:'L1S3', at:'w112', order:2, he:'אֵי', say:'ei', note:'ֵי = "ei", as in English "hey": מֵאֵיפֹה = me-EI-fo.'},
  {id:'m-av', kind:'sign', step:'L1S3', at:'w113', order:2, he:'שָׁיו', say:'av', note:'At the end of a word, ָ + י + ו = "av": עַכְשָׁיו = akh-SHAV.'},
  {id:'m-be', kind:'prefix', step:'L2S1', at:'end', he:'בְּ', say:'be = in', note:'בְּ at the start of a word = "in": בְּתֵל אָבִיב = in Tel Aviv.'}
];
// מִ / מֵ = "from" is the L1S3 grammar note (not a mini card); allowed as a prefix from the end of L1S3.
const PREFIXES = [
  {he:'וְ', from:'L1S3', at:'w107'}, {he:'מִ', from:'L1S3', at:'end'}, {he:'מֵ', from:'L1S3', at:'end'},
  {he:'הַ', from:'L2S1', at:'w205'}, {he:'בְּ', from:'L2S1', at:'end'}
];

// ---------- Lesson 0: reading words (examples of the part's letters; NOT taught words for sentences) ----------
// Stress A-ba / I-ma as in everyday speech (D-12; content sheet 17 Dec, status ready to record).
const READ = {
  1:{items:[{id:'r-aba',he:'אַבָּא', say:'A-ba', en:'dad'},{id:'r-bat',he:'בַּת', say:'bat', en:'daughter'},{id:'r-ba',he:'בָּא', say:'ba', en:'comes / came (m)'}], fake:['ta','at','tab']},
  2:{items:[{id:'r-dag',he:'דָּג', say:'dag', en:'fish'},{id:'r-gag',he:'גַּג', say:'gag', en:'roof'},{id:'r-dod',he:'דּוֹד', say:'dod', en:'uncle'},{id:'r-hadod',he:'הַדּוֹד', say:'ha-DOD', en:'the uncle'}], fake:['gad','dad','ha-DAG','dud']},
  3:{items:[{id:'w108',he:'מִי', say:'mi', en:'who?'},{id:'r-ima',he:'אִמָּא', say:'I-ma', en:'mom'},{id:'r-yam',he:'יָם', say:'yam', en:'sea'},{id:'r-li',he:'לִי', say:'li', en:'to me'}], fake:['ma','lam','YI-ma']}
};

// ---------- Names (not counted as words; first time shown with their label) ----------
// NIKUD? stress: da-VID (formal) vs DA-vid (everyday); DAL-ya; KHEI-fa (teacher pass).
const NAMES = [
  {id:'n-david',  he:'דָּוִד', tr:'da-VID', en:'David', label:'name ♂'},
  {id:'n-dalya',  he:'דַּלְיָה', tr:'DAL-ya', en:'Dalya', label:'name ♀'},
  {id:'n-dan',    he:'דָּן', tr:'dan', en:'Dan', label:'name ♂'},
  {id:'n-tamar',  he:'תָּמָר', tr:'ta-MAR', en:'Tamar', label:'name ♀'},
  {id:'n-telaviv',he:'תֵּל אָבִיב', tr:'tel a-VIV', en:'Tel Aviv', label:'city'},
  {id:'n-haifa',  he:'חֵיפָה', tr:'KHEI-fa', en:'Haifa', label:'city'}
];

// ---------- Lessons 1-2: words (§4 table: 5 per step, 30 items) ----------
// group: 'pr' pronouns, 'q' questions, 'pl' places, 'n' numbers (used for "near" wrong options), null = none.
// fullSpelling = standard spelling without nikud (accepted in typing, §6 rule 3). rank = spoken-frequency rank (Pinto 2018), to fill.
// pair:true = two forms on one card; forms[] = the 2 Leitner items (second form id ends in "b", recall only, not counted in X/500).
// chunk:true = no spelling tasks. alsoShows = extra forms shown on the card (not separate items).
// ex = card example: only words taught up to and including this word (names allowed). null = hidden until it can be written.
const WORDS = [
  // Lesson 1, step 1 (signs: ש, נ/ן, shva family, e; mini: silent final ה, ו = v)
  {id:'w101', l:1, s:1, he:'שָׁלוֹם', tr:'sha-LOM', en:'Hello / Peace', group:null, fullSpelling:'שלום', rank:null,
    ex:null, exEn:null, tip:'שָׁלוֹם = hello, goodbye and peace.'},
  {id:'w102', l:1, s:1, he:'אֲנִי', tr:'a-NI', en:'I (me)', group:'pr', fullSpelling:'אני', rank:null,
    ex:'שָׁלוֹם! אֲנִי דָּן.', exEn:'Hello! I am Dan.', tip:'The same for a man and a woman.'},
  {id:'w103', l:1, s:1, he:'אַתָּה', tr:'a-TA', en:'You (m)', g:'m', group:'pr', fullSpelling:'אתה', rank:null,
    ex:'אַתָּה דָּן?', exEn:'Are you (m) Dan?', tip:'To a man. (To a woman you say something else: it comes in step 2.)'},
  {id:'w108', l:1, s:1, he:'מִי', tr:'mi', en:'Who?', group:'q', fullSpelling:'מי', rank:null,
    ex:'מִי אַתָּה?', exEn:'Who are you (m)?'},
  {id:'w109', l:1, s:1, he:'שֵׁם', tr:'shem', en:'Name', g:'m', group:null, fullSpelling:'שם', rank:null,
    alsoShows:[{he:'שְׁמִי', tr:'shmi', en:'my name'}],
    ex:'שְׁמִי דָּן.', exEn:'My name is Dan.', tip:'שְׁמִי = my name. It is a form of שֵׁם, not a new word.'},
  // Lesson 1, step 2 (signs: u, כּ/כ/ך)
  {id:'w104', l:1, s:2, he:'אַתְּ', tr:'at', en:'You (f)', g:'f', group:'pr', fullSpelling:'את', rank:null,
    ex:'אַתְּ דַּלְיָה?', exEn:'Are you (f) Dalya?', tip:'To a woman. Said just "at".'},
  {id:'w105', l:1, s:2, he:'הוּא', tr:'hu', en:'He', g:'m', group:'pr', fullSpelling:'הוא', rank:null,
    ex:'מִי הוּא? הוּא דָּוִד.', exEn:'Who is he? He is David.'},
  {id:'w106', l:1, s:2, he:'הִיא', tr:'hi', en:'She', g:'f', group:'pr', fullSpelling:'היא', rank:null,
    ex:'מִי הִיא?', exEn:'Who is she?'},
  {id:'w110', l:1, s:2, he:'כֵּן / לֹא', tr:'ken / lo', en:'Yes / No', pair:true, group:null, fullSpelling:'כן / לא', rank:null,
    forms:[{id:'w110',  he:'כֵּן', tr:'ken', en:'Yes', fullSpelling:'כן'},
           {id:'w110b', he:'לֹא', tr:'lo',  en:'No',  fullSpelling:'לא'}],
    ex:'אַתָּה דָּן? לֹא, אֲנִי דָּוִד.', exEn:'Are you (m) Dan? No, I am David.'},
  {id:'w111', l:1, s:2, he:'גַּם', tr:'gam', en:'Also / Too', group:null, fullSpelling:'גם', rank:null,
    alsoShows:[{he:'גַּם אֲנִי', tr:'gam a-NI', en:'me too'}],
    ex:'גַּם אֲנִי!', exEn:'Me too!', tip:'גַּם comes before the word: גַּם אֲנִי = me too.'},
  // Lesson 1, step 3 (signs: ח, פּ/פ/ף, ע; mini: ֵי = ei, ָיו = av, וְ = and)
  {id:'w107', l:1, s:3, he:'אֲנַחְנוּ', tr:'a-NAKH-nu', en:'We', group:'pr', fullSpelling:'אנחנו', rank:null,
    ex:'אֲנַחְנוּ דָּן וְדַלְיָה.', exEn:'We are Dan and Dalya.', tip:'The same for men and women.'},
  {id:'w112', l:1, s:3, he:'מֵאֵיפֹה', tr:'me-EI-fo', en:'From where?', group:'q', fullSpelling:'מאיפה', rank:null,
    // stress as in everyday speech (D-12, content sheet 17 Dec)
    ex:'מֵאֵיפֹה אַתָּה?', exEn:'Where are you (m) from?', tip:'מֵ = from. Said me-EI-fo.'},
  {id:'w113', l:1, s:3, he:'עַכְשָׁיו', tr:'akh-SHAV', en:'Now', group:null, fullSpelling:'עכשיו', rank:null,
    ex:'עַכְשָׁיו? כֵּן, עַכְשָׁיו!', exEn:'Now? Yes, now!'},
  {id:'w114', l:1, s:3, he:'נָעִים מְאוֹד', tr:'na-IM me-OD', en:'Nice to meet you', chunk:true, group:null, fullSpelling:'נעים מאוד', rank:null,
    ex:'שְׁמִי דָּן. נָעִים מְאוֹד!', exEn:'My name is Dan. Nice to meet you!', tip:'Learn it as one block: "pleasant, very".'},
  {id:'w115', l:1, s:3, he:'מִשְׁפָּחָה', tr:'mish-pa-KHA', en:'Family', g:'f', group:null, fullSpelling:'משפחה', rank:null,
    ex:'אֲנַחְנוּ מִשְׁפָּחָה.', exEn:'We are a family.'},
  // Lesson 2, step 1 (sign: ר; mini: הַ, בְּ)
  {id:'w201', l:2, s:1, he:'אֵיפֹה', tr:'EI-fo', en:'Where?', group:'q', fullSpelling:'איפה', rank:null,
    // stress as in everyday speech (D-12, content sheet 17 Dec)
    ex:'אֵיפֹה דָּן?', exEn:'Where is Dan?'},
  {id:'w202', l:2, s:1, he:'גָּר / גָּרָה', tr:'gar / ga-RA', en:'Lives (m / f)', pair:true, group:null, fullSpelling:'גר / גרה', rank:null,
    forms:[{id:'w202',  he:'גָּר', tr:'gar', en:'Lives (m)', g:'m', fullSpelling:'גר'},
           {id:'w202b', he:'גָּרָה', tr:'ga-RA', en:'Lives (f)', g:'f', fullSpelling:'גרה'}],
    // card shows the 4-form table for reading only, root on one line
    table:[['גָּר','he lives / I (m) live'],['גָּרָה','she lives / I (f) live'],['גָּרִים','they (m) live'],['גָּרוֹת','they (f) live']], root:'ג־ו־ר',
    ex:'אֵיפֹה אַתָּה גָּר? אֵיפֹה אַתְּ גָּרָה?', exEn:'Where do you (m) live? Where do you (f) live?', tip:'A man: גָּר. A woman: גָּרָה.'},
  {id:'w203', l:2, s:1, he:'עִיר', tr:'ir', en:'City', g:'f', group:'pl', fullSpelling:'עיר', rank:null,
    ex:'חֵיפָה הִיא עִיר.', exEn:'Haifa is a city.', tip:'Here הִיא links the two, like "is": Haifa (she) = a city.'},
  {id:'w204', l:2, s:1, he:'רְחוֹב', tr:'re-KHOV', en:'Street', g:'m', group:'pl', fullSpelling:'רחוב', rank:null,
    ex:null, exEn:null}, // hidden: no natural example with taught words only (old one had דִּיזֶנְגוֹף)
  {id:'w205', l:2, s:1, he:'בַּיִת', tr:'BA-yit', en:'House / Home', g:'m', group:'pl', fullSpelling:'בית', rank:null,
    ex:'אֵיפֹה הַבַּיִת?', exEn:'Where is the house?'},
  // Lesson 2, step 2 (sign: ס). Numbers: counting (feminine) form only [T3].
  {id:'w216', l:2, s:2, he:'מָה', tr:'ma', en:'What?', group:'q', fullSpelling:'מה', rank:null,
    sentenceForms:['מַה'], // NIKUD? in sentences the form follows the next word (מַה / מָה / מֶה): teacher pass
    ex:'מָה? אַתְּ גָּרָה בְּחֵיפָה?', exEn:'What? You (f) live in Haifa?', tip:'In a sentence it is often written מַה. Same sound.'},
  {id:'w207', l:2, s:2, he:'מִסְפָּר', tr:'mis-PAR', en:'Number', g:'m', group:null, fullSpelling:'מספר', rank:null,
    ex:'מָה הַמִּסְפָּר?', exEn:'What is the number?'}, // מָה before הַ (Academy rule; build review 1)
  // Ids follow the content sheet: אַחַת = w208b, שְׁתַּיִם = w209b. The m forms w208 אֶחָד / w209 שְׁנַיִם stay out of the pilot (T3).
  {id:'w208b', l:2, s:2, he:'אַחַת', tr:'a-KHAT', en:'One (f)', group:'n', fullSpelling:'אחת', rank:null,
    ex:'מִסְפָּר אַחַת!', exEn:'Number one!'},
  {id:'w209b', l:2, s:2, he:'שְׁתַּיִם', tr:'SHTA-yim', en:'Two (f)', group:'n', fullSpelling:'שתיים', rank:null,
    ex:'אַחַת, שְׁתַּיִם!', exEn:'One, two!'},
  {id:'w210', l:2, s:2, he:'שָׁלוֹשׁ', tr:'sha-LOSH', en:'Three (f / counting)', group:'n', fullSpelling:'שלוש', rank:null,
    ex:'אַחַת, שְׁתַּיִם, שָׁלוֹשׁ!', exEn:'One, two, three!'},
  // Lesson 2, step 3 (sign: ט)
  {id:'w211', l:2, s:3, he:'אַרְבַּע', tr:'AR-ba', en:'Four (f / counting)', group:'n', fullSpelling:'ארבע', rank:null,
    // stress as in everyday speech: AR-ba (D-12, content sheet 17 Dec)
    ex:'אַחַת, שְׁתַּיִם, שָׁלוֹשׁ, אַרְבַּע!', exEn:'One, two, three, four!'},
  {id:'w212', l:2, s:3, he:'חָמֵשׁ', tr:'kha-MESH', en:'Five (f / counting)', group:'n', fullSpelling:'חמש', rank:null,
    ex:'מִסְפָּר חָמֵשׁ.', exEn:'Number five.'},
  {id:'w213', l:2, s:3, he:'פֹּה / שָׁם', tr:'po / sham', en:'Here / There', pair:true, group:'pl', fullSpelling:'פה / שם', rank:null,
    forms:[{id:'w213',  he:'פֹּה', tr:'po', en:'Here', fullSpelling:'פה'},
           {id:'w213b', he:'שָׁם', tr:'sham', en:'There', fullSpelling:'שם'}],
    ex:'דָּן גָּר פֹּה. תָּמָר גָּרָה שָׁם.', exEn:'Dan lives here. Tamar lives there.'},
  {id:'w217', l:2, s:3, he:'תּוֹדָה', tr:'to-DA', en:'Thank you', group:null, fullSpelling:'תודה', rank:null,
    ex:'כֵּן, תּוֹדָה!', exEn:'Yes, thank you!'},
  {id:'w215', l:2, s:3, he:'טוֹב', tr:'tov', en:'Good (m)', g:'m', group:null, fullSpelling:'טוב', rank:null,
    ex:'הַבַּיִת טוֹב.', exEn:'The house is good.'}
];

// Removed from the pilot by T6 (16 Dec): kept for later lessons. Not loaded by the app.
const REMOVED = [
  {id:'w206', l:2, s:2, he:'שְׁכוּנָה', tr:'shkhu-NA', en:'Neighborhood', g:'f', ex:'דָּן גָּר בִּשְׁכוּנָה שְׁקֵטָה.', exEn:'Dan lives in a quiet neighborhood.'},
  {id:'w214', l:2, s:3, he:'עוֹלֶה חָדָשׁ', tr:'o-LE kha-DASH', en:'New immigrant (m)', g:'m', ex:'דָּן עוֹלֶה חָדָשׁ מִגֶּרְמַנְיָה.', exEn:'Dan is a new immigrant from Germany.'}
  // Also out for now: the masculine numbers אֶחָד / שְׁנַיִם (later lesson, T3).
];

// ---------- Cloze pool: pick the missing word (2 are used per step; each only when all its words are taught) ----------
// gender:true = the sentence fixes the man/woman form (why = feedback). addr:'m' = speaks to a man
// (not shown to a learner who chose "woman" before אַתְּ is taught, §2).
const SENTENCES = [
  {id:'c-L1S1-1', l:1, s:1, pre:'', post:'דָּוִד.', opts:['אֲנִי','מִי','שֵׁם'], ok:'אֲנִי', en:'I am David.'},
  {id:'c-L1S1-2', l:1, s:1, pre:'שָׁלוֹם!', post:'אַתָּה?', opts:['מִי','אֲנִי','שֵׁם'], ok:'מִי', en:'Hello! Who are you (m)?', addr:'m'},
  {id:'c-L1S1-3', l:1, s:1, pre:'שָׁלוֹם,', post:'דַּלְיָה.', opts:['אֲנִי','אַתָּה','מִי'], ok:'אֲנִי', en:'Hello, I am Dalya.'},
  {id:'c-L1S2-1', l:1, s:2, pre:'', post:'דַּלְיָה.', opts:['הוּא','הִיא'], ok:'הִיא', en:'She is Dalya.', gender:true, why:'Dalya is a woman: הִיא.'},
  {id:'c-L1S2-2', l:1, s:2, pre:'אַתְּ דַּלְיָה?', post:', אֲנִי דַּלְיָה.', opts:['כֵּן','לֹא','גַּם'], ok:'כֵּן', en:'Are you (f) Dalya? Yes, I am Dalya.'},
  {id:'c-L1S2-3', l:1, s:2, pre:'הוּא דָּן?', post:', הוּא דָּוִד.', opts:['לֹא','כֵּן','גַּם'], ok:'לֹא', en:'Is he Dan? No, he is David.'},
  {id:'c-L1S2-4', l:1, s:2, pre:'', post:'הוּא? הוּא דָּוִד.', opts:['מִי','גַּם','לֹא'], ok:'מִי', en:'Who is he? He is David.'},
  {id:'c-L1S3-1', l:1, s:3, pre:'', post:'הִיא?', opts:['מֵאֵיפֹה','עַכְשָׁיו','מִשְׁפָּחָה'], ok:'מֵאֵיפֹה', en:'Where is she from?'},
  {id:'c-L1S3-2', l:1, s:3, pre:'שָׁלוֹם, אֲנִי דָּוִד. —', post:'!', opts:['נָעִים מְאוֹד','מִשְׁפָּחָה','מֵאֵיפֹה'], ok:'נָעִים מְאוֹד', en:'Hello, I am David. — Nice to meet you!'},
  {id:'c-L1S3-3', l:1, s:3, pre:'', post:'דָּן וְדַלְיָה.', opts:['אֲנַחְנוּ','אֲנִי','הוּא'], ok:'אֲנַחְנוּ', en:'We are Dan and Dalya.'},
  {id:'c-L2S1-1', l:2, s:1, pre:'דָּן', post:'בְּתֵל אָבִיב.', opts:['גָּר','גָּרָה'], ok:'גָּר', en:'Dan lives in Tel Aviv.', gender:true, why:'Dan is a man: גָּר. גָּרָה is for a woman.'},
  {id:'c-L2S1-2', l:2, s:1, pre:'תָּמָר', post:'בְּחֵיפָה.', opts:['גָּר','גָּרָה'], ok:'גָּרָה', en:'Tamar lives in Haifa.', gender:true, why:'Tamar is a woman: גָּרָה.'},
  {id:'c-L2S1-3', l:2, s:1, pre:'', post:'הִיא גָּרָה?', opts:['אֵיפֹה','מִי','מֵאֵיפֹה'], ok:'אֵיפֹה', en:'Where does she live?'},
  {id:'c-L2S1-4', l:2, s:1, pre:'תֵּל אָבִיב הִיא', post:'.', opts:['עִיר','רְחוֹב','בַּיִת'], ok:'עִיר', en:'Tel Aviv is a city.'},
  {id:'c-L2S2-1', l:2, s:2, pre:'אַחַת,', post:', שָׁלוֹשׁ', opts:['שְׁתַּיִם','מִסְפָּר','מָה'], ok:'שְׁתַּיִם', en:'One, two, three (we count with this form)'},
  {id:'c-L2S2-2', l:2, s:2, pre:'אַחַת, שְׁתַּיִם,', post:'', opts:['שָׁלוֹשׁ','אַחַת','מִסְפָּר'], ok:'שָׁלוֹשׁ', en:'One, two, three'},
  {id:'c-L2S2-3', l:2, s:2, pre:'', post:'הַמִּסְפָּר?', opts:['מָה','מִי','שָׁלוֹשׁ'], ok:'מָה', en:'What is the number?'}, // מָה before הַ (Academy rule)
  {id:'c-L2S2-4', l:2, s:2, pre:'בַּיִת', post:'שָׁלוֹשׁ', opts:['מִסְפָּר','מָה','עִיר'], ok:'מִסְפָּר', en:'House number three'}, // NIKUD? counting form after מִסְפָּר (everyday usage)
  {id:'c-L2S3-1', l:2, s:3, pre:'שָׁלוֹשׁ,', post:', חָמֵשׁ', opts:['אַרְבַּע','שְׁתַּיִם','תּוֹדָה'], ok:'אַרְבַּע', en:'Three, four, five'},
  {id:'c-L2S3-2', l:2, s:3, pre:'דָּן גָּר', post:'עַכְשָׁיו.', opts:['פֹּה','אֵיפֹה','תּוֹדָה'], ok:'פֹּה', en:'Dan lives here now.'},
  {id:'c-L2S3-3', l:2, s:3, pre:'בַּיִת', post:'!', opts:['טוֹב','תּוֹדָה','חָמֵשׁ'], ok:'טוֹב', en:'A good house!'},
  {id:'c-L2S3-4', l:2, s:3, pre:'', post:', דָּוִד!', opts:['תּוֹדָה','מִסְפָּר','רְחוֹב'], ok:'תּוֹדָה', en:'Thank you, David!'},
  {id:'c-L2S3-5', l:2, s:3, pre:'תָּמָר גָּרָה', post:', בְּחֵיפָה.', opts:['שָׁם','מִסְפָּר','תּוֹדָה'], ok:'שָׁם', en:'Tamar lives there, in Haifa.'}
];

// ---------- End-of-lesson dialogues: 3 lines; the learner picks the next line from 2-3 options ----------
// Only practised words (+ names). why = feedback for a wrong option.
const DIALOGUES = [
  {id:'d-L1', l:1, s:3, lines:[
    {who:'דַּלְיָה', he:'שָׁלוֹם! אֲנִי דַּלְיָה. מִי אַתָּה?', en:'Hello! I am Dalya. Who are you (m)?'},
    {who:'דָּוִד', he:'אֲנִי דָּוִד. נָעִים מְאוֹד! מֵאֵיפֹה אַתְּ?', en:'I am David. Nice to meet you! Where are you (f) from?'},
    {who:'דַּלְיָה', pick:[
      {he:'מֵחֵיפָה. וְאַתָּה?', en:'From Haifa. And you (m)?', ok:true}, // NIKUD? מֵחֵיפָה (מִ → מֵ before ח)
      {he:'כֵּן, אֲנִי דַּלְיָה.', en:'Yes, I am Dalya.', why:'David asked where she is from.'},
      {he:'הוּא דָּוִד.', en:'He is David.', why:'David asked where she is from.'}]}]},
  {id:'d-L2', l:2, s:3, lines:[
    {who:'תָּמָר', he:'אֵיפֹה אַתָּה גָּר?', en:'Where do you (m) live?'},
    {who:'דָּן', he:'אֲנִי גָּר פֹּה, בְּתֵל אָבִיב. וְאַתְּ?', en:'I live here, in Tel Aviv. And you (f)?'},
    {who:'תָּמָר', pick:[
      {he:'אֲנִי גָּרָה בְּחֵיפָה.', en:'I live in Haifa.', ok:true},
      {he:'אֲנִי גָּר בְּחֵיפָה.', en:'I live in Haifa. (form for a man)', why:'Tamar is a woman: גָּרָה.'},
      {he:'כֵּן, הוּא גָּר שָׁם.', en:'Yes, he lives there.', why:'Dan asked where she lives.'}]}]}
];

// ---------- One grammar note per step (§5) ----------
const GRAMMAR = {
  L1S1:{t:'No "am / is / are"', b:'Hebrew has no word for "am", "is" or "are" in the present.', ex:[['אֲנִי דָּוִד.','I am David.'],['מִי אַתָּה?','Who are you (m)?']]},
  L1S2:{t:'Man or woman?', b:'Some words change for a man or a woman. Others are the same for both.', ex:[['אַתָּה · הוּא','you · he (a man)'],['אַתְּ · הִיא','you · she (a woman)'],['אֲנִי · מִי','the same for both']]},
  L1S3:{t:'"from" at the start of a word', b:'מִ or מֵ at the start of a word means "from".', ex:[['מֵאֵיפֹה?','from where?'],['מִתֵּל אָבִיב','from Tel Aviv'],['מֵחֵיפָה','from Haifa']]},
  L2S1:{t:'Verbs: man or woman', b:'The verb changes for a man or a woman.', ex:[['דָּן גָּר בְּתֵל אָבִיב.','Dan lives in Tel Aviv.'],['תָּמָר גָּרָה בְּחֵיפָה.','Tamar lives in Haifa.']]},
  // BUILD-NOTES review 2: add "with things the form can change; later" (teacher to word it).
  L2S2:{t:'Numbers: we count with this form', b:'When we count, we use these forms. With things the form can change: that comes later.', ex:[['אַחַת, שְׁתַּיִם, שָׁלוֹשׁ','counting: 1, 2, 3']]},
  L2S3:{t:'The describing word comes after', b:'First the thing, then what it is like.', ex:[['בַּיִת טוֹב','a good house']]}
};

// Letters that look alike: practised against each other (shape tasks, once both letters are taught).
const LOOKALIKE = [['ב','כ','פ'],['ד','ר','ך'],['ה','ח','ת'],['ו','ז','ן'],['ס','ם'],['ע','צ'],['ג','נ'],['ט','מ'],['ש','ע']];

// ---------- Adapter for the current engine (index.html, phase 1). The engine rewrite is phase 2. ----------
// Word groups for "near" wrong options.
const GROUP = Object.fromEntries(WORDS.filter(w=>w.group).map(w=>[w.id,w.group]));
// Dialogues in the engine's gap format: the pick line becomes a gap whose options are whole lines.
const DIALOGS = DIALOGUES.map(d=>({l:d.l, s:d.s, lines:d.lines.map(L=>L.pick
  ? {who:L.who, pre:'', post:'', ok:L.pick.find(o=>o.ok).he, opts:L.pick.map(o=>o.he), en:L.pick.find(o=>o.ok).en}
  : L)}));
