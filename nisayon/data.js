// Content for the internal trial (lessons 0-2).
// Words come from /lernen/1.html and /lernen/2.html (same text), with 3 small fixes noted below.
// Audio: put a recording at nisayon/audio/<id>.mp3 and its play button starts working.

// ---------- Letters ----------
// No whole-alphabet gate (outside review, 14 Dec 2026): lesson 0 teaches 3-4 letters + 1 vowel per part
// and ends each part by reading real words. part:0 = taught "just in time", right before the first word that needs it.
// sound = what the learner picks in the quiz. Letters with the same sound (א/ע, ט/ת) are never offered together.
const LETTERS = [
  // part 1
  {id:'alef',  ch:'א', name:'Alef',  sound:'silent', ex:'אֲנִי', exEn:'I', mark:'א', note:'Alef has no sound of its own. It carries a vowel: אֲ = "a".', part:1},
  {id:'bet',   ch:'ב', name:'Bet / Vet', sound:'b / v', ex:'בַּיִת', exEn:'house', mark:'ב', note:'With a dot inside (בּ) = b. Without the dot (ב) = v, as in תֵּל אָבִיב.', part:1},
  {id:'gimel', ch:'ג', name:'Gimel', sound:'g', ex:'גַּם', exEn:'also', mark:'ג', note:'Always a hard g, as in "go". A dot inside (גּ) changes nothing.', part:2},
  {id:'dalet', ch:'ד', name:'Dalet', sound:'d', ex:'דָּן', exEn:'Dan (a name)', mark:'ד', note:'Looks a bit like ר (r). Dalet has a corner. A dot inside (דּ) changes nothing.', part:2},
  {id:'he',    ch:'ה', name:'Hey',    sound:'h', ex:'הוּא', exEn:'he', mark:'ה', note:'At the end of a word ה is usually silent: מִשְׁפָּחָה.', part:2},
  {id:'vav',   ch:'ו', name:'Vav',   sound:'v (or o, u)', ex:'וֶרֶד', exEn:'rose', mark:'ו', note:'Vav is a v, but it is also a vowel: וֹ = o (שָׁלוֹם), וּ = u (הוּא).', part:2},
  // part 2
  {id:'zayin', ch:'ז', name:'Zayin', sound:'z', ex:'זֶה', exEn:'this', mark:'ז', note:'Looks like ו (v) with a little hat.', part:0},
  {id:'het',   ch:'ח', name:'Het',   sound:'kh', ex:'חָמֵשׁ', exEn:'five', mark:'ח', note:'A "kh" from the throat, like Bach in German.', part:0},
  {id:'tet',   ch:'ט', name:'Tet',   sound:'t', ex:'טוֹב', exEn:'good', mark:'ט', note:'Sounds the same as ת (Tav).', part:0},
  {id:'yod',   ch:'י', name:'Yod',   sound:'y', ex:'יִשְׂרָאֵל', exEn:'Israel', mark:'י', note:'The smallest letter. It is also part of the vowel "i": מִי.', part:3},
  {id:'kaf',   ch:'כ', name:'Kaf / Khaf', sound:'k / kh', ex:'כֵּן', exEn:'yes', mark:'כ', note:'With a dot (כּ) = k. Without the dot (כ) = kh, as in עַכְשָׁיו.', part:0},
  {id:'lamed', ch:'ל', name:'Lamed', sound:'l', ex:'לֹא', exEn:'no', mark:'ל', note:'The tallest letter. It goes up above the line.', part:3},
  // part 3
  {id:'mem',   ch:'מ', name:'Mem',   sound:'m', ex:'מִי', exEn:'who?', mark:'מ', note:'At the end of a word it looks different: ם.', part:3},
  {id:'nun',   ch:'נ', name:'Nun',   sound:'n', ex:'נָעִים', exEn:'pleasant', mark:'נ', note:'At the end of a word it looks different: ן.', part:0},
  {id:'samekh',ch:'ס', name:'Samekh',sound:'s', ex:'סְטוּדֶנְט', exEn:'student', mark:'ס', note:'A closed circle. Sounds like שׂ (Sin).', part:0},
  {id:'ayin',  ch:'ע', name:'Ayin',  sound:'silent', ex:'עִיר', exEn:'city', mark:'ע', note:'Like Alef, it carries a vowel and has no sound of its own today.', part:0},
  {id:'pe',    ch:'פ', name:'Pe / Fe', sound:'p / f', ex:'פֹּה', exEn:'here', mark:'פ', note:'With a dot (פּ) = p. Without the dot = f. At the end of a word: ף.', part:0},
  {id:'tzadi', ch:'צ', name:'Tzadi', sound:'tz', ex:'צִפּוֹר', exEn:'bird', mark:'צ', note:'"tz" as in "pizza". At the end of a word: ץ.', part:0},
  // part 4
  {id:'kuf',   ch:'ק', name:'Kuf',   sound:'k', ex:'קָטָן', exEn:'small', mark:'ק', note:'Sounds like כּ (Kaf with a dot). Its leg goes below the line.', part:0},
  {id:'resh',  ch:'ר', name:'Resh',  sound:'r', ex:'רְחוֹב', exEn:'street', mark:'ר', note:'Round corner. Compare ד (d), which has a sharp corner.', part:0},
  {id:'shin',  ch:'ש', name:'Shin / Sin', sound:'sh / s', ex:'שֵׁם', exEn:'name', mark:'ש', note:'Dot on the right (שׁ) = sh. Dot on the left (שׂ) = s, as in יִשְׂרָאֵל.', part:0},
  {id:'tav',   ch:'ת', name:'Tav',   sound:'t', ex:'תֵּל אָבִיב', exEn:'Tel Aviv', mark:'ת', note:'Sounds the same as ט (Tet). A dot inside (תּ) changes nothing.', part:1},
  {id:'kaf-s', ch:'ך', name:'Final Khaf', sound:'kh (end)', ex:'מֶלֶךְ', exEn:'king', mark:'ך', note:'This is כ at the end of a word. Long leg down.', part:0},
  {id:'mem-s', ch:'ם', name:'Final Mem',  sound:'m (end)', ex:'שָׁלוֹם', exEn:'hello', mark:'ם', note:'This is מ at the end of a word. A closed box.', part:3},
  {id:'nun-s', ch:'ן', name:'Final Nun',  sound:'n (end)', ex:'כֵּן', exEn:'yes', mark:'ן', note:'This is נ at the end of a word. A long line down.', part:0},
  {id:'pe-s',  ch:'ף', name:'Final Fe',   sound:'f (end)', ex:'כֶּסֶף', exEn:'money', mark:'ף', note:'This is פ at the end of a word.', part:0},
  {id:'tzadi-s',ch:'ץ',name:'Final Tzadi',sound:'tz (end)', ex:'אֶרֶץ', exEn:'country', mark:'ץ', note:'This is צ at the end of a word.', part:0}
];

// Part 5: vowels (nikud), then reading real words from lessons 1-2.
// Vowel signs. part = taught in lesson 0; part 0 = just in time. marks = nikud signs that make this vowel.
const VOWELS = [
  {id:'v-a', part:1, marks:'ֲַָ', show:'בָּ  בַּ', say:'a', note:'A small T or a line under the letter = "a": בָּ = ba. A line with two dots beside it, under the letter (אֲ, as in אֲנִי), is a short "a".'},
  {id:'v-i', part:3, marks:'ִ', show:'בִּי  בִּ', say:'i', note:'One dot under the letter = "i": בִּ = bi. Often with a י after it, which is then silent.'},
  {id:'v-o', part:2, marks:'\u05B9\u05BA\u05C7\u05B3', show:'בּוֹ  בֹּ', say:'o', note:'A dot on top = "o": בּוֹ = bo. Often on a ו (וֹ): then the ו is not "v", it is "o".'},
  {id:'v-u', part:0, marks:'\u05BB', show:'בּוּ  בֻּ', say:'u', note:'A ו with a dot in its middle (וּ) = "u": בּוּ = bu. Three slanted dots (בֻּ) are also "u".'},
  {id:'v-e', part:0, marks:'ֱֵֶ', show:'בֶּ  בֵּ', say:'e', note:'Three dots or two dots under the letter = "e": בֶּ = be.'},
  {id:'v-sh', part:0, marks:'ְ', show:'בְּ', say:'short e / nothing', note:'Two dots one above the other (shva) = a very short "e", or no vowel at all: אַתְּ = at.'}
];
// Lesson 0: what each part reads at the end. Only letters and vowels taught so far.
const READ = {
  1:{items:[{id:'r-aba',he:'אַבָּא', say:'A-ba', en:'dad'},{id:'r-bat',he:'בַּת', say:'bat', en:'daughter'},{id:'r-ba',he:'בָּא', say:'ba', en:'comes / came (m)'}], fake:['ta','at','tab']},
  2:{items:[{id:'r-dag',he:'דָּג', say:'dag', en:'fish'},{id:'r-gag',he:'גַּג', say:'gag', en:'roof'},{id:'r-dod',he:'דּוֹד', say:'dod', en:'uncle'},{id:'r-hadod',he:'הַדּוֹד', say:'ha-DOD', en:'the uncle'}], fake:['gad','dad','ha-DAG','dud']},
  3:{items:[{id:'w108',he:'מִי', say:'mi', en:'who?'},{id:'r-ima',he:'אִמָּא', say:'I-ma', en:'mom'},{id:'r-yam',he:'יָם', say:'yam', en:'sea'},{id:'r-li',he:'לִי', say:'li', en:'to me'}], fake:['ma','lam','YI-ma']}
};

// ---------- Lessons 1-2: words ----------
// pair:true = two forms on one card (e.g. yes / no). Those are practised by choosing, not by spelling.
const WORDS = [
  // Lesson 1, step 1
  {id:'w101', l:1, s:1, he:'שָׁלוֹם', tr:'sha-LOM', en:'Hello / Peace', ex:'שָׁלוֹם! אֲנִי דָּן.', exEn:'Hello! I am Dan.', tip:'שָׁלוֹם = hello, goodbye and peace.'},
  {id:'w102', l:1, s:1, he:'אֲנִי', tr:'a-NI', en:'I', ex:'אֲנִי גָּר בְּתֵל אָבִיב.', exEn:'I live in Tel Aviv.', tip:'No "am" in Hebrew: אֲנִי דָּן = I am Dan.'},
  {id:'w103', l:1, s:1, he:'אַתָּה', tr:'a-TA', en:'You (m)', g:'m', ex:'אַתָּה יִשְׂרְאֵלִי?', exEn:'Are you (m) Israeli?', tip:'To a man: אַתָּה. To a woman: אַתְּ.'},
  {id:'w104', l:1, s:1, he:'אַתְּ', tr:'at', en:'You (f)', g:'f', ex:'אַתְּ יִשְׂרְאֵלִית?', exEn:'Are you (f) Israeli?', tip:'Said just "at".'},
  {id:'w105', l:1, s:1, he:'הוּא', tr:'hu', en:'He', g:'m', ex:'הוּא סְטוּדֶנְט.', exEn:'He is a student.'},
  // Lesson 1, step 2
  {id:'w106', l:1, s:2, he:'הִיא', tr:'hi', en:'She', g:'f', ex:'הִיא מוֹרָה.', exEn:'She is a teacher.'},
  {id:'w107', l:1, s:2, he:'אֲנַחְנוּ', tr:'a-NAKH-nu', en:'We', ex:'אֲנַחְנוּ עוֹלִים חֲדָשִׁים.', exEn:'We are new immigrants.', tip:'Same for men and women.'},
  {id:'w108', l:1, s:2, he:'מִי', tr:'mi', en:'Who?', ex:'מִי אַתָּה?', exEn:'Who are you (m)?'},
  {id:'w109', l:1, s:2, he:'שֵׁם', tr:'shem', en:'Name', g:'m', ex:'מַה שִּׁמְךָ? שְׁמִי דָּן.', exEn:'What is your (m) name? My name is Dan.'},
  {id:'w110', l:1, s:2, he:'כֵּן / לֹא', tr:'ken / lo', en:'Yes / No', pair:true, ex:'אַתָּה מִגֶּרְמַנְיָה? כֵּן!', exEn:'Are you from Germany? Yes!'},
  // Lesson 1, step 3
  {id:'w111', l:1, s:3, he:'גַּם', tr:'gam', en:'Also / Too', ex:'גַּם אֲנִי!', exEn:'Me too!', tip:'גַּם comes before the word: גַּם אֲנִי = me too.'},
  {id:'w112', l:1, s:3, he:'מֵאֵיפֹה', tr:'me-e-FO', en:'From where?', ex:'מֵאֵיפֹה אַתָּה?', exEn:'Where are you (m) from?', tip:'מֵ = from + אֵיפֹה = where.'},
  {id:'w113', l:1, s:3, he:'עַכְשָׁיו', tr:'akh-SHAV', en:'Now', ex:'עַכְשָׁיו אֲנִי בְּיִשְׂרָאֵל!', exEn:'Now I am in Israel!'},
  {id:'w114', l:1, s:3, he:'נָעִים מְאוֹד', tr:'na-IM me-OD', en:'Nice to meet you', ex:'שְׁמִי דָּן. נָעִים מְאוֹד!', exEn:'My name is Dan. Nice to meet you!'},
  {id:'w115', l:1, s:3, he:'מִשְׁפָּחָה', tr:'mish-pa-KHA', en:'Family', g:'f', ex:'הַמִּשְׁפָּחָה שֶׁלִּי בְּגֶרְמַנְיָה.', exEn:'My family is in Germany.'},
  // Lesson 2, step 1
  {id:'w201', l:2, s:1, he:'אֵיפֹה', tr:'e-FO', en:'Where?', ex:'אֵיפֹה אַתָּה גָּר?', exEn:'Where do you (m) live?'},
  {id:'w202', l:2, s:1, he:'גָּר / גָּרָה', tr:'gar / ga-RA', en:'Lives (m / f)', pair:true, ex:'דָּן גָּר בְּתֵל אָבִיב.', exEn:'Dan lives in Tel Aviv.', tip:'A man: גָּר. A woman: גָּרָה.'},
  {id:'w203', l:2, s:1, he:'עִיר', tr:'ir', en:'City', g:'f', ex:'תֵּל אָבִיב הִיא עִיר גְּדוֹלָה.', exEn:'Tel Aviv is a big city.'},
  {id:'w204', l:2, s:1, he:'רְחוֹב', tr:'re-KHOV', en:'Street', g:'m', ex:'דָּן גָּר בִּרְחוֹב דִּיזֶנְגוֹף.', exEn:'Dan lives on Dizengoff Street.'},
  {id:'w205', l:2, s:1, he:'בַּיִת', tr:'BA-yit', en:'House / Home', g:'m', ex:'הַבַּיִת שֶׁל דָּן קָטָן אֲבָל יָפֶה.', exEn:'Dan\'s house is small but nice.'},
  // Lesson 2, step 2
  {id:'w206', l:2, s:2, he:'שְׁכוּנָה', tr:'shkhu-NA', en:'Neighborhood', g:'f', ex:'דָּן גָּר בִּשְׁכוּנָה שְׁקֵטָה.', exEn:'Dan lives in a quiet neighborhood.'},
  {id:'w207', l:2, s:2, he:'מִסְפָּר', tr:'mis-PAR', en:'Number', g:'m', ex:'מַה מִּסְפַּר הַבַּיִת שֶׁלְּךָ?', exEn:'What is your (m) house number?'},
  {id:'w208', l:2, s:2, he:'אֶחָד / אַחַת', tr:'e-KHAD / a-KHAT', en:'One (m / f)', pair:true, ex:'דָּן גָּר עִם כֶּלֶב אֶחָד.', exEn:'Dan lives with one dog.'},
  {id:'w209', l:2, s:2, he:'שְׁנַיִם / שְׁתַּיִם', tr:'SHNA-yim / SHTA-yim', en:'Two (m / f)', pair:true, ex:'דָּן גָּר בְּקוֹמָה שְׁתַּיִם.', exEn:'Dan lives on floor two.'},
  {id:'w210', l:2, s:2, he:'שָׁלוֹשׁ', tr:'sha-LOSH', en:'Three (f / counting)', ex:'דָּן גָּר שָׁלוֹשׁ שָׁנִים בְּיִשְׂרָאֵל.', exEn:'Dan has lived in Israel for three years.'},
  // Lesson 2, step 3
  {id:'w211', l:2, s:3, he:'אַרְבַּע', tr:'ar-BA', en:'Four (f / counting)', ex:'דָּן גָּר בְּקוֹמָה אַרְבַּע.', exEn:'Dan lives on floor four.'},
  {id:'w212', l:2, s:3, he:'חָמֵשׁ', tr:'kha-MESH', en:'Five (f / counting)', ex:'דָּן גָּר בְּקוֹמָה חָמֵשׁ.', exEn:'Dan lives on floor five.'},
  {id:'w213', l:2, s:3, he:'פֹּה / שָׁם', tr:'po / sham', en:'Here / There', pair:true, ex:'אַתָּה גָּר פֹּה אוֹ שָׁם?', exEn:'Do you live here or there?'},
  {id:'w214', l:2, s:3, he:'עוֹלֶה חָדָשׁ', tr:'o-LE kha-DASH', en:'New immigrant (m)', g:'m', ex:'דָּן עוֹלֶה חָדָשׁ מִגֶּרְמַנְיָה.', exEn:'Dan is a new immigrant from Germany.'},
  {id:'w215', l:2, s:3, he:'טוֹב', tr:'tov', en:'Good (m)', g:'m', ex:'הַבַּיִת שֶׁלְּךָ טוֹב?', exEn:'Is your house good?'}
];

// Short sentences: pick the missing word. Only words already taught (names and places are allowed).
const SENTENCES = [
  {l:1, s:1, pre:'', post:'דָּוִד.', opts:['אַתָּה','הוּא','אֲנִי'], ok:'אֲנִי', en:'I am David.'},
  {l:1, s:1, pre:'', post:'דָּוִד?', opts:['אַתְּ','אֲנִי','אַתָּה'], ok:'אַתָּה', en:'Are you (m) David?'},
  {l:1, s:1, pre:'', post:'דָּלְיָה?', opts:['אַתָּה','הוּא','אַתְּ'], ok:'אַתְּ', en:'Are you (f) Dalya?'},
  {l:1, s:2, pre:'', post:'דָּלְיָה.', opts:['הוּא','אַתָּה','הִיא'], ok:'הִיא', en:'She is Dalya.'},
  {l:1, s:2, pre:'', post:'אַתָּה?', opts:['אֲנִי','הִיא','מִי'], ok:'מִי', en:'Who are you (m)?'},
  {l:1, s:2, pre:'שָׁלוֹם!', post:'דָּוִד וְדָלְיָה.', opts:['אֲנִי','הוּא','אֲנַחְנוּ'], ok:'אֲנַחְנוּ', en:'Hello! We are David and Dalya.'},
  {l:1, s:3, pre:'', post:'אֲנִי!', opts:['לֹא','מִי','גַּם'], ok:'גַּם', en:'Me too!'},
  {l:1, s:3, pre:'', post:'אַתָּה?', opts:['מִי','עַכְשָׁיו','מֵאֵיפֹה'], ok:'מֵאֵיפֹה', en:'Where are you (m) from?'},
  {l:1, s:3, pre:'שָׁלוֹם, אֲנִי דָּוִד.', post:'!', opts:['מִשְׁפָּחָה','עַכְשָׁיו','נָעִים מְאוֹד'], ok:'נָעִים מְאוֹד', en:'Hello, I am David. Nice to meet you!'},
  {l:2, s:1, pre:'', post:'אַתָּה גָּר?', opts:['מִי','גַּם','אֵיפֹה'], ok:'אֵיפֹה', en:'Where do you (m) live?'},
  {l:2, s:1, pre:'דָּן', post:'בְּתֵל אָבִיב.', opts:['גָּרָה','אֵיפֹה','גָּר'], ok:'גָּר', en:'Dan lives (m) in Tel Aviv.'},
  {l:2, s:1, pre:'תָּמָר', post:'בְּחֵיפָה.', opts:['גָּר','עִיר','גָּרָה'], ok:'גָּרָה', en:'Tamar lives (f) in Haifa.'},
  {l:2, s:2, pre:'אַחַת,', post:', שָׁלוֹשׁ', opts:['שְׁנַיִם','אֶחָד','שְׁתַּיִם'], ok:'שְׁתַּיִם', en:'One, two, three (counting uses the female form)'},
  {l:2, s:2, pre:'אַחַת, שְׁתַּיִם,', post:'', opts:['אֶחָד','שְׁנַיִם','שָׁלוֹשׁ'], ok:'שָׁלוֹשׁ', en:'One, two, three'},
  {l:2, s:3, pre:'דָּן גָּר', post:'עַכְשָׁיו.', opts:['שָׁם','אֵיפֹה','פֹּה'], ok:'פֹּה', en:'Dan lives here now.'},
  {l:2, s:3, pre:'דָּן', post:'מִגֶּרְמַנְיָה.', opts:['עוֹלָה חֲדָשָׁה','טוֹב','עוֹלֶה חָדָשׁ'], ok:'עוֹלֶה חָדָשׁ', en:'Dan is a new immigrant (m) from Germany.'},
  {l:2, s:3, pre:'שָׁלוֹשׁ,', post:', חָמֵשׁ', opts:['שְׁתַּיִם','אַרְבַּע','אַחַת'], ok:'אַרְבַּע', en:'Three, four, five'},
  {l:2, s:3, pre:'בַּיִת', post:'!', opts:['טוֹבָה','אַרְבַּע','טוֹב'], ok:'טוֹב', en:'A good house! (house = m)'}
];

// Short dialogues at the end of each lesson. One line has a gap.
const DIALOGS = [
  {l:1, s:3, lines:[
    {who:'דָּוִד', he:'שָׁלוֹם! מִי אַתְּ?', en:'Hello! Who are you (f)?'},
    {who:'דָּלְיָה', pre:'אֲנִי דָּלְיָה.', post:'אַתָּה?', ok:'מֵאֵיפֹה', opts:['מֵאֵיפֹה','מִי','עַכְשָׁיו'], en:'I am Dalya. Where are you from?'},
    {who:'דָּוִד', he:'אֲנִי מִתֵּל אָבִיב.', en:'I am from Tel Aviv.'}]},
  {l:2, s:3, lines:[
    {who:'תָּמָר', he:'אֵיפֹה אַתָּה גָּר?', en:'Where do you (m) live?'},
    {who:'דָּן', pre:'אֲנִי גָּר', post:', בְּתֵל אָבִיב.', ok:'פֹּה', opts:['פֹּה','אֵיפֹה','חָמֵשׁ'], en:'I live here, in Tel Aviv.'},
    {who:'תָּמָר', he:'גַּם אֲנִי גָּרָה בְּתֵל אָבִיב!', en:'I live in Tel Aviv too!'}]}
];

// One small grammar note per step, shown before the sentences.
const GRAMMAR = {
  L1S1:{t:'No "am / is / are"', b:'Hebrew has no word for "am", "is" or "are" in the present.', ex:[['אֲנִי דָּוִד.','I am David.'],['אַתָּה דָּוִד?','Are you David?']]},
  L1S2:{t:'Man or woman?', b:'Some words change for a man or a woman. Others are the same for both.', ex:[['אַתָּה · הוּא','you · he (a man)'],['אַתְּ · הִיא','you · she (a woman)'],['אֲנִי · אֲנַחְנוּ · מִי','the same for both']]},
  L1S3:{t:'"from" at the start of a word', b:'מֵ or מִ at the start of a word means "from".', ex:[['מֵאֵיפֹה?','from where?'],['מִתֵּל אָבִיב','from Tel Aviv']]},
  L2S1:{t:'Verbs: man or woman', b:'The verb changes for a man or a woman. And בְּ at the start of a word means "in".', ex:[['דָּן גָּר','Dan lives'],['תָּמָר גָּרָה','Tamar lives'],['בְּתֵל אָבִיב','in Tel Aviv']]},
  L2S2:{t:'Numbers have two forms', b:'Every number has a male and a female form. Here you learn the female forms of 3, 4 and 5, because we use them when we count.', ex:[['בַּיִת אֶחָד','one house (house = m)'],['עִיר אַחַת','one city (city = f)'],['אַחַת, שְׁתַּיִם, שָׁלוֹשׁ','counting: 1, 2, 3']]},
  L2S3:{t:'The describing word comes after', b:'First the thing, then what it is like.', ex:[['בַּיִת טוֹב','a good house']]}
};

// Letters that look alike: practised against each other.
const LOOKALIKE = [['ב','כ','פ'],['ד','ר','ך'],['ה','ח','ת'],['ו','ז','ן'],['ס','ם'],['ע','צ'],['ג','נ'],['ט','מ'],['ש','ע']];

// Word groups that are easy to mix up (used for wrong options).
const GROUP = {w102:'pr',w103:'pr',w104:'pr',w105:'pr',w106:'pr',w107:'pr',w108:'q',w112:'q',w201:'q',w208:'n',w209:'n',w210:'n',w211:'n',w212:'n',w203:'pl',w204:'pl',w205:'pl',w206:'pl',w213:'pl'};
