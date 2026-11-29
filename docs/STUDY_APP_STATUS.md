# Study app — status against the requirements

The requirements are in [`REQUIREMENTS_study_app.md`](REQUIREMENTS_study_app.md). The app lives in `app/`
and is built from `data/Yajnavalkya_Smriti_full.xml` by `scripts/build_app.py`.

## What the app does now

| Requirement | Status |
| --- | --- |
| Verse page in the 8-section order (§3) | Done. Each section shows real data or is marked **Pending**; nothing is guessed. |
| 1 मूल श्लोक, Devanagari / IAST / both | Done, all 1,011 verses. |
| 2 अन्वय, supplied words marked | Done, all 1,011 verses. Words in ( ) are shown as supplied (italic + dotted underline + screen-reader label, not colour alone). |
| 3 हिन्दी पदक्रम | Word list shown; Hindi meanings pending. |
| 4 हिन्दी अर्थ | Pending. |
| 5 English meaning | Team draft for 1.1–1.9; pending elsewhere. |
| 6 Grammar table, every word listed (completeness rule) | Every word of every verse is listed; attributes for 1.1–1.3, 1.5–1.9 from the model file. |
| 7 Verb analysis | From the model file where tagged; gaṇa / pada / derivation shown as "not yet recorded". |
| 8 Sandhi and samāsa | Padaccheda split shown; sandhi rules and compound analysis pending. |
| Stable IDs separate from numbering (§4) | `data/verse_ids.csv` (`ys-0001` …). Never edit existing rows; the build only appends. Links of the form `#/id/ys-0001` keep working if numbering changes. |
| Navigation by adhyāya / prakaraṇa / verse, previous / next, ← → keys | Done. |
| Search: Devanagari, IAST, diacritic-free roman, exact word, English | Done, with chapter filter. Hindi search waits for Hindi content. Lemma search waits for lemma data. |
| Copy citation and link; report an issue | Done (issue opens on GitHub with the verse prefilled). |
| Draft / reviewed status, base-edition notice | Every verse shows "Draft · unreviewed" and a notice that the base edition is not declared. |
| Compact / expanded view, glossary, responsive, dark mode, keyboard, `lang` tags | Done. |
| Offline downloads, accounts, sync | Deferred (spec §11). |

## Data notes for the team

- Two verse labels are not plain numbers: **1.308A** and **3.283:1**. They are kept as text labels.
- **Verse 1.4:** the model file splits `…योशनः अङ्गिराः` but the full file keeps
  `मन्वत्रिविष्णुहारीतयाज्ञवल्क्योशनोऽङ्गिराः` as one word. Because the two splits differ, the grammar from
  the model file is not shown for 1.4. Please decide which split is right and update one file.

## Decisions still to make (spec §14)

1. **Base printed edition** — not yet named. Until it is, the app shows the draft-text notice.
2. **MVP verses** — suggested: prakaraṇa 1 (1.1–1.9), which already has grammar and English.
3. **Translations and grammar** — write our own, or use published ones with permission?
4. **Transliteration** — IAST is supported now; add others (e.g. Harvard-Kyoto) if wanted.
5. **Offline** — not in the first release unless required.
6. **Platforms** — web (works on phone, tablet and desktop).

## Adding content later

Add optional elements and attributes to each `<vakyam>` in the XML and rerun `python scripts/build_app.py`.
The app already reads `<artha>` and the `<padam>` attributes `prakara, pratipadika, dhatu, pratyaya, vibhakti,
vachana, linga, purusha, lakara, gana, pada, prayoga`. Hindi meanings, samāsa and review records need new
tags; agree the tag names first, then the app can be extended to show them.
