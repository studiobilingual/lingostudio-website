# Content sheet → data.js sync (17 Dec 2026)

Source: the content sheet export of 17 Dec (kept outside the public repo) (teacher's sheet, source of truth for item text).
Rule used: only rows with status "מוכן להקלטה" whose code is used in the pilot (lessons 0–2) were copied.
Sentences (s1xx / s2xx, status "טיוטה") were NOT copied: they still contain untaught words
(e.g. מִיִּשְׂרָאֵל, מִגֶּרְמַנְיָה, דִּיזֶנְגוֹף, אֶחָד, שְׁנַיִם). Phase 1's checked sentences stay.
After the sync `node tools/check-content.js` passes.

## Copied into data.js

| Code | Field | Before (data.js) | After (sheet) |
|---|---|---|---|
| w112 מֵאֵיפֹה | transliteration | me-ei-FO | **me-EI-fo** (D-12, stress as in speech). Tip and the ֵי mini card (m-ei) updated to me-EI-fo too |
| w201 אֵיפֹה | transliteration | ei-FO | **EI-fo** (D-12) |
| w211 אַרְבַּע | transliteration | ar-BA | **AR-ba** (D-12) |
| w211 אַרְבַּע | English | Four (counting) | Four (f / counting) |
| w210 שָׁלוֹשׁ | English | Three (counting) | Three (f / counting) |
| w212 חָמֵשׁ | English | Five (counting) | Five (f / counting) |
| אַחַת | id + English | w208, One (counting) | **w208b**, One (f) |
| שְׁתַּיִם | id + English | w209, Two (counting) | **w209b**, Two (f) |
| v-a | shown form | בַּ  בָּ | בָּ  בַּ (sheet order) |
| letters | audio ids | one clip per letter card (`letter-<id>`) | new `clips` field on the card: ב → letter-bet / letter-vet; כ → letter-kaf / letter-khaf / letter-kaf-s; פ → letter-pe / letter-fe / letter-pe-s; ש → letter-shin / letter-sin; מ → letter-mem-s; נ → letter-nun-s; צ → letter-tzadi-s. The card shows one 🔊 button per form |
| v-sh (data id v-shva) | audio | probed | `noAudio:true`: the shva card shows no audio button and no "Recording soon" (sheet: never recorded) |
| r-aba / r-ima | stress comment | "NIKUD? teacher pass" | A-ba / I-ma confirmed (same text as before, comment updated) |

All other ready rows (reading words r-*, w101–w115, w110/w110b, w202/w202b, w203–w205, w207, w213/w213b, w215)
match data.js exactly (nikud text, English, transliteration): nothing to change.

## Differences found but NOT copied (with reason)

| Code | Sheet | data.js | Why not copied |
|---|---|---|---|
| letter-* English | e.g. "Bet (b)", "Vav (v (or o, u))" | card names "Bet / Vet", "Vav", sound "o (וֹ)" | The sheet English is per clip; the card name covers all forms and the `sound` field drives the sound quiz (ו is taught only as וֹ in lesson 0). The sheet English is kept as the clip label in `clips`. |
| letter-bet/kaf/pe/shin text | בּ / כּ / פּ / שׁ (with dot) | ב / כ / פ / ש (card letter) | The card shows the plain letter; the dotted forms are now in `clips` |
| v-u | בּוּ  בֻּ | וּ · וֹ · ו | בֻּ (qubuts) is not taught in the pilot (check-content rejects it); BUILD-NOTES (review 5) wants וּ / וֹ / ו side by side. The clip v-u (bu) is still used |
| v-e | בֶּ  בֵּ | בֵּ | segol ֶ is not taught in the pilot (only tsere) |
| v-a/v-i/v-o/v-u/v-e English | vowel "a" … | a … | the card shows the sound only; same meaning |
| w206 שְׁכוּנָה, w214 עוֹלֶה חָדָשׁ | ready | in REMOVED | T6: out of the pilot |
| w208 אֶחָד, w209 שְׁנַיִם | ready | – | m forms, out of the pilot (T3) |
| num-* | draft, lesson 6 | – | not pilot |
| s101–s215 | draft sentences | – | drafts with untaught words (instruction: do not copy) |

## In data.js but not in the sheet (teacher to add rows)
- **w216 מָה** (ma, What?) and **w217 תּוֹדָה** (to-DA, Thank you): T6 words, no sheet rows yet, so no recording plan.
- Names (דָּוִד, דַּלְיָה, דָּן, תָּמָר, תֵּל אָבִיב, חֵיפָה), cloze sentences, dialogue lines, mini cards: no sheet rows.

## For the teacher
- English of w208b / w209b says "(f)", w210–w212 say "(f / counting)". Lesson 2 teaches only the counting form (T3),
  so "One (f / counting)" / "Two (f / counting)" would be consistent. Copied as written; please decide.
- `audio/README.md` still lists the old ids (w208, w209, w206 …); regenerate the clip list from data.js before batch 3.

## 17 Dec, build review 1: text changed in data.js (copy back to the content sheet)
- w102 English: "I (me)" (a bare "I" looked like a bar on the phone).
- w203 עִיר: new tip "Here הִיא links the two, like "is"".
- w207 example and cloze c-L2S2-3: מָה הַמִּסְפָּר? (was מַה; Academy rule: מָה before הַ).
- Cloze options changed so only one answer fits: c-L2S3-2 פֹּה / אֵיפֹה / תּוֹדָה; c-L2S3-4 תּוֹדָה / מִסְפָּר / רְחוֹב; c-L2S3-5 שָׁם / מִסְפָּר / תּוֹדָה.
