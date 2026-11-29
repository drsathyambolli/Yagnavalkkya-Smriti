# Digital Encoding and Computational Analysis of Yajnavalkya Smriti Using XML and Python

**PGDSCL Dharmashastra Project** · Dharmashastra & IKS · XML & Python

*Transforming Classical Sanskrit Dharmashastra into a Structured, Searchable, and Pedagogically Accessible Digital Corpus*

॥ याज्ञवल्क्यस्मृतिः — धर्मशास्त्रस्य डिजिटल-संरक्षणं विश्लेषणं च ॥

📄 **Project proposal:** [PDF](docs/Dharmshastra_Project_Proposal.pdf) · [Word](docs/Dharmshastra_Project_Proposal.docx) — submitted 30 November 2026

🌐 **Web app:** https://drsathyambolli.github.io/Yagnavalkkya-Smriti/

All 1,011 shlokas of the Yājñavalkya Smṛti (3 adhyāyas, 43 prakaraṇas) encoded in XML, with Python tools to validate and query the corpus and a web app to read, search and browse the text by topic.

## Project team

| Member | Role | Responsibilities |
| --- | --- | --- |
| Rooma | Text Collection | Selection, verification, and collection of authentic Dharmashastra source texts. |
| Tejaswini | Text Classification | Segmenting selected texts systematically into chapters (Adhyayas), sections, and verses. |
| Bolli Sathyam | XML Tagging | Designing the XML schema, creating tags, and structuring the Sanskrit corpus. |
| Ravi Sharma | Meaning & Translation | Compiling accurate word-by-word meanings (Padartha) and clear Hindi/English translations. |
| Vishnu Narayana | Subject Classification | Identifying and tagging verses across thematic categories (Dharma, Vyavahara, etc.). |
| G. Naveen Chary | Testing & Documentation | Validating XML well-formedness, organizing final datasets, and compiling documentation. |

## Progress

| Element | Done | Responsible |
| --- | --- | --- |
| SanskritText (mūla) | 1,011 / 1,011 | Rooma · Tejaswini |
| Padaccheda and Anvaya | 1,011 / 1,011 | Bolli Sathyam |
| Topic | 1,011 / 1,011 (assigned by prakaraṇa; to be refined) | Vishnu Narayana |
| Padartha (word meanings) | 0 / 1,011 | Ravi Sharma |
| Hindi meaning | 0 / 1,011 | Ravi Sharma |
| English meaning | 9 / 1,011 (1.1–1.9) | Ravi Sharma |
| Explanation | 0 / 1,011 | Ravi Sharma |

Run `python scripts/dharmashastra.py validate data/Yajnavalkya_Smriti.xml` for the current numbers.

## Repository

```
docs/
  Dharmshastra_Project_Proposal.pdf / .docx   the project proposal
data/
  Yajnavalkya_Smriti.xml        MASTER FILE – all 1,011 shlokas; the team edits this file
  verse_ids.csv                 stable shloka ids (ys-0001 …) – never change existing rows
  source/                       inputs the master file was made from
    yajnavalkyasmrti_iast.txt                  digital e-text (IAST)
    Yajnavalkya_Smriti_padaccheda_anvaya.xml   verse text, word split and anvaya
    yajnavalkya_prakarana1_tagged.xml          model section 1.1–1.9 (English meanings)
    topics.csv                                 subject classification by prakaraṇa
scripts/
  dharmashastra.py      validate · stats · search · topic · csv   (standard library only)
  build_app.py          build app/data/verses.json from the master file
  make_master_xml.py    rebuild the master file from data/source (keeps the team's entries)
app/                    the web app (static site): index.html, app.js, style.css, data/verses.json
```

## XML schema

```xml
<Dharmashastra>
  <TextName>याज्ञवल्क्यस्मृतिः</TextName>
  <Chapter number="1" name="आचाराध्यायः">
    <Section number="1" name="उपोद्घातप्रकरणम्" subject="Introduction and sources of Dharma">
      <Shloka number="1" id="ys-0001">
        <SanskritText>योगीश्वरं याज्ञवल्क्यं संपूज्य मुनयोऽब्रुवन्। वर्णाश्रमेतराणां नो ब्रूहि धर्मानशेषतः॥</SanskritText>
        <Padaccheda><Pada>योगीश्वरम्</Pada> <Pada>याज्ञवल्क्यम्</Pada> …</Padaccheda>
        <Anvaya>मुनयः योगीश्वरं याज्ञवल्क्यं संपूज्य अब्रुवन् — (त्वं) नः … ब्रूहि (इति)।</Anvaya>
        <Padartha lang="hi">योगीश्वरम् = योगियों के स्वामी को; याज्ञवल्क्यम् = याज्ञवल्क्य को; …</Padartha>
        <Meaning lang="hi">…</Meaning>
        <Meaning lang="en">The sages honoured Yajnavalkya, lord of yogins, and said: …</Meaning>
        <Topic key="dharma">Dharma</Topic>
        <Explanation lang="en">…</Explanation>
        <CrossRef ref="1.5"/>                <!-- optional, any number -->
      </Shloka>
```

- **Padartha:** one `पदम् = अर्थ;` per word, separated by `;`. The app shows it as a table.
- **Topic keys:** `dharma, duties, family, purity, ethics, rites, rajadharma, vyavahara, inheritance, offences, prayascitta`. Run `python scripts/dharmashastra.py topic data/Yajnavalkya_Smriti.xml` to list them.
- Words in round brackets in the **Anvaya** are supplied words; the app marks them.
- Two shloka numbers are not plain numbers, **1.308A** and **3.283:1**; they are kept as written.

## How to run

Needs Python 3 (python.org).

```bash
# check the XML and see what is still to fill in
python scripts/dharmashastra.py validate data/Yajnavalkya_Smriti.xml
python scripts/dharmashastra.py stats    data/Yajnavalkya_Smriti.xml
python scripts/dharmashastra.py search   data/Yajnavalkya_Smriti.xml दाय
python scripts/dharmashastra.py topic    data/Yajnavalkya_Smriti.xml inheritance
python scripts/dharmashastra.py csv      data/Yajnavalkya_Smriti.xml     # output/shlokas.csv for Excel

# update and open the web app after editing the XML
pip install indic_transliteration
python scripts/build_app.py
python -m http.server -d app        # then open http://localhost:8000
```

## Web app

Project page (anubandha-catuṣṭaya, objectives, methodology, progress, team), a shloka reader (मूलश्लोकः, पदच्छेदः, अन्वयः, पदार्थः, Hindi and English meaning, topic and explanation), topic browsing, and search in Devanagari, roman (with or without diacritics) and English. It is published with GitHub Pages: turn on **Settings → Pages → Source: GitHub Actions** once, and every push to `main` updates it.

## Source

Text: Yājñavalkyasmṛti, plain-text digital edition in Roman (IAST) script, converted to Devanagari; to be proofread against a printed edition (to be named by the team). Conversion: indic_transliteration (Python).

## How to cite

PGDSCL Project Team (Rooma, Tejaswini, Bolli Sathyam, Ravi Sharma, Vishnu Narayana, G. Naveen Chary). *Digital Encoding and Computational Analysis of Yajnavalkya Smriti Using XML and Python.* 2026. https://github.com/drsathyambolli/Yagnavalkkya-Smriti
