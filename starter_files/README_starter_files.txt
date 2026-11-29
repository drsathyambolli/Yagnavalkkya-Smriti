YAJNAVALKYA SMRITI - XML TAGGING PROJECT (PGDSCL)
Starter files for the six team members
=================================================

FILES
  00_Full_Yajnavalkya_Smriti.xml      All 1,011 verses (for reference / final merge)
  01_Rooma_1.1-1.181.xml              Acharadhyaya, Prakaranas 1-7        181 verses
  02_Tejaswini_1.182-1.368.xml        Acharadhyaya, Prakaranas 8-13       188 verses
  03_Bolli_Sathyam_2.1-2.149.xml       Vyavaharadhyaya, Prakaranas 1-8     149 verses
  04_Ravi_Sharma_2.150-2.307.xml      Vyavaharadhyaya, Prakaranas 9-25    158 verses
  05_Vishnu_Narayana_3.1-3.167.xml    Prayashchittadhyaya 3.1-3.167       167 verses
  06_G_Naveen_Chary_3.168-3.334.xml   Prayashchittadhyaya 3.168-3.334     168 verses

STRUCTURE
  <grantha>                      the whole text
    <adhyayah sankhya nama>      chapter
      <prakaranam sankhya nama>  section
        <vakyam adhyaya sankhya> one verse
          <mulam>                original verse - FILLED IN
          <padacheda auto="yes"> draft word split - FILLED IN AUTOMATICALLY, CHECK IT
            <padam>              one word per <padam>; check="yes" = ending uncertain
          <anvaya>               prose order - YOU FILL THIS
  Verses 1.1-1.9 are fully tagged by hand (no auto="yes") as the model.

WHAT EACH MEMBER DOES
  1. Proofread every <mulam> against the printed edition and correct it.
  2. Check the draft <padacheda>:
       - every <padam check="yes">: the rules could not decide its ending
           word ending -a before a vowel  -> is it -e or -aḥ?  (काल -> काले, वर -> वरः)
           word ending -ā before a voiced sound -> is it -ā or -āḥ?
           word ending -न् before न/म -> is it -न् or -त्?  (मेहेन् -> मेहेत्)
         correct the word, then delete check="yes"
       - words still joined by vowel sandhi (ध्यात्वाब्रवीत्, नोच्छिष्टः, वाध्यात्मवित्तमः):
         split them into separate <padam> (ध्यात्वा | अब्रवीत्)
       - when the whole verse is checked, delete auto="yes" from <padacheda>
  3. Write the <anvaya>.
  4. Open the file in Notepad++ (or paste into the W3Schools XML Validator)
     and fix any missing or mismatched tags before handing it in.
  Save as UTF-8. Do not rename the tags.

EXAMPLE (verse 1.1, filled in)
  <vakyam adhyaya="1" sankhya="1">
    <mulam>योगीश्वरं याज्ञवल्क्यं संपूज्य मुनयोऽब्रुवन्। वर्णाश्रमेतराणां नो ब्रूहि धर्मानशेषतः॥</mulam>
    <padacheda>
      <padam>योगीश्वरम्</padam> <padam>याज्ञवल्क्यम्</padam> <padam>सम्पूज्य</padam>
      <padam>मुनयः</padam> <padam>अब्रुवन्</padam> <padam>वर्णाश्रमेतराणाम्</padam>
      <padam>नः</padam> <padam>ब्रूहि</padam> <padam>धर्मान्</padam> <padam>अशेषतः</padam>
    </padacheda>
    <anvaya>मुनयः योगीश्वरं याज्ञवल्क्यं सम्पूज्य अब्रुवन् – वर्णाश्रमेतराणां धर्मान् नः अशेषतः ब्रूहि इति।</anvaya>
  </vakyam>

HOW THE DRAFT WORD SPLIT WAS MADE
  The e-text already writes words apart wherever the sandhi allows. The script splits on
  those spaces and restores each word's pausal form: ṃ->म्, -s/-ś->ः (कृष्णस्->कृष्णः),
  -o before a voiced sound->-अः (मुनयो->मुनयः), -d->-त्, 'X->अX (अब्रुवन्), ity->इति,
  tv->तु, asāv->असौ, and splits common joins (चैव->च एव, तथैव->तथा एव, वापि->वा अपि).
  It cannot split vowel sandhi inside a printed word or decide the cases marked check.
  10,882 words in all; 504 (about 5%) are marked check="yes".

ABOUT THE TEXT
  - Source: digital e-text of the Yajnavalkya Smriti (mula only, no commentary),
    converted automatically from Roman (IAST) to Devanagari. Words that the e-text
    splits for searching (e.g. कृष्णस् तस्मिन्) are joined as in printed
    editions (कृष्णस्तस्मिन्). Anusvara is kept as in the e-text (संपूज्य, not सम्पूज्य).
  - Two verses carry special numbers in the e-text: 1.308A and 3.283:1.
    Check how your printed edition numbers them.
  - Obvious typing errors in the e-text that were already corrected:
      1.155  noccchiṣṭo          -> nocchiṣṭo          (नोच्छिष्टो)
      1.216  devātithiarcanakṛte -> devātithyarcanakṛte
      3.178  īśravaḥ             -> īśvaraḥ
      3.297  strīmām             -> strīṇām
      3.323  kṛṣne               -> kṛṣṇe
      3.334  yājñavaklyo         -> yājñavalkyo
      2.238  ādhānay āciteṣu     -> ādhānayāciteṣu (wrong word break in the e-text)
    Other errors may remain - that is what step 1 (proofreading) is for.
  - Two editorial notes in the e-text were left out: a variant reading after 1.144
    ("svāśākhāśrotriye Txt") and the sub-heading "rahasyaprāyaścittam"
    inside verse 3.300.
