# Yagnavalkkya Smriti – XML Tagging Project (PGDSCL)

XML tagging of the **Yājñavalkya Smṛti** (याज्ञवल्क्यस्मृतिः) for easy learning and understanding: all 1,011 verses in Devanagari with a draft word split, a fully tagged model section (verses 1.1–1.9), Python tools, tree diagrams and a web reader.

## Status

| Part | Status |
| --- | --- |
| Mūla (मूलम्), all 1,011 verses | done, converted from the GRETIL e-text; to be proofread against a printed edition |
| Padaccheda (पदच्छेदः), all verses | **draft** made automatically; 504 of 10,882 words marked `check="yes"` |
| Anvaya (अन्वयः) | done for 1.1–1.9; to be written for 1.10–3.334 |
| Grammar attributes, lakāra analysis, trees, web reader | done for 1.1–1.9 |

## Repository layout

```
data/
  yajnavalkya_prakarana1_tagged.xml   verses 1.1–1.9 fully tagged (the model)
  Yajnavalkya_Smriti_Mulam.txt        Sanskrit text only, all verses
  source/gretil_yajnavalkyasmrti_iast.txt   GRETIL e-text used as the source
starter_files/
  00_Full_Yajnavalkya_Smriti.xml      all 1,011 verses: mūla + draft padaccheda
  01_Rooma_1.1-1.181.xml … 06_G_Naveen_Chary_3.168-3.334.xml   one file per member
  README_starter_files.txt            what each member checks and writes
scripts/
  yajnavalkya.py      validate · stats · search · lakara · trees · html
  template.html       web page template
  autopada.py, mkxml2.py   build the Devanagari files and the draft word split from GRETIL
output/
  index.html          web reader for verses 1.1–1.9
  lakara_report.csv   lakāra analysis
  trees/              structure and kāraka tree diagrams (.png, .svg, .dot)
docs/HOW_TO_RUN.txt
```

## XML scheme

```xml
<grantha nama="याज्ञवल्क्यस्मृतिः">
  <adhyayah sankhya="1" nama="आचाराध्यायः">
    <prakaranam sankhya="1" nama="उपोद्घातप्रकरणम्">
      <vakyam adhyaya="1" sankhya="1">
        <mulam>योगीश्वरं याज्ञवल्क्यं संपूज्य मुनयोऽब्रुवन्। वर्णाश्रमेतराणां नो ब्रूहि धर्मानशेषतः॥</mulam>
        <padacheda>
          <padam prakara="सुबन्त" vibhakti="द्वितीया" vachana="एक">योगीश्वरम्</padam>
          <padam prakara="तिङन्त" dhatu="ब्रू" lakara="लङ्" purusha="प्रथम" vachana="बहु">अब्रुवन्</padam>
          …
        </padacheda>
        <anvaya>मुनयः योगीश्वरं याज्ञवल्क्यं संपूज्य अब्रुवन् – “वर्णाश्रमेतराणां धर्मान् नः अशेषतः ब्रूहि” इति।</anvaya>
        <artha>The sages honoured Yajnavalkya, lord of yogins, and said: …</artha>
      </vakyam>
```

`<vakyam>`, `<mulam>`, `<padacheda>`, `<padam>` and `<anvaya>` are required. `<artha>` and the grammar attributes on `<padam>` are optional; the attributes drive the lakāra analysis. In the starter files `<padacheda auto="yes">` marks a draft word split still to be checked.

## Quick start

Needs Python 3; tree pictures also need [Graphviz](https://graphviz.org/download/).

```bash
python scripts/yajnavalkya.py all data/yajnavalkya_prakarana1_tagged.xml
python scripts/yajnavalkya.py validate starter_files/01_Rooma_1.1-1.181.xml
python scripts/yajnavalkya.py search starter_files/00_Full_Yajnavalkya_Smriti.xml धर्म
python scripts/yajnavalkya.py html starter_files/01_Rooma_1.1-1.181.xml --out rooma_output
```

`validate` lists each member's unfinished verses. To rebuild the starter files from the source text:

```bash
pip install indic_transliteration
python scripts/mkxml2.py data/source/gretil_yajnavalkyasmrti_iast.txt starter_files data/yajnavalkya_prakarana1_tagged.xml
```

## Team and division of work

| Member | Portion | Verses | Shared role |
| --- | --- | --- | --- |
| Rooma | आचार 1.1–1.181 | 181 | Source text collection |
| Tejaswini | आचार 1.182–1.368 | 188 | Proofreading and segmentation |
| Bolli Satyam | व्यवहार 2.1–2.149 | 149 | Tag design and Python processing |
| Ravi Sharma | व्यवहार 2.150–2.307 | 158 | Padaccheda and anvaya review |
| Vishnu Narayana | प्रायश्चित्त 3.1–3.167 | 167 | Morphological analysis and tree diagrams |
| G. Naveen Chary | प्रायश्चित्त 3.168–3.334 | 168 | Validation, web display and documentation |

## Workflow for each member

1. Proofread every `<mulam>` against the printed edition.
2. Check the draft `<padacheda>`: fix each `<padam check="yes">`, split words still joined by vowel sandhi, then remove `auto="yes"`.
3. Write the `<anvaya>`.
4. Run `validate`, then `all`, on your file.

## Source and credits

- Text: Yājñavalkyasmṛti, GRETIL – Göttingen Register of Electronic Texts in Indian Languages (gretil.sub.uni-goettingen.de). Six clear typing errors and one word break were corrected; see `starter_files/README_starter_files.txt`.
- Printed edition used for proofreading: to be named by the team.
- Conversion: indic_transliteration (Python). Diagrams: Graphviz.
