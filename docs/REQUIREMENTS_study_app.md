# Yājñavalkya Smṛti Study App — Requirements Specification

## 1. Product goal

Build a study app that presents the *Yājñavalkya Smṛti* verse by verse, with a dependable Sanskrit text, transparent source references, and structured linguistic and translation support for learners.

The app should distinguish the text of the Smṛti from editorial choices, commentary, translation, and grammar analysis. It should not present a disputed reading or interpretation as settled without identifying its source.

## 2. Audience

- Sanskrit learners who want guided, verse-by-verse study.
- Teachers and students who need consistent references and reusable explanations.
- Readers comparing editions, translations, or traditional commentaries.
- Users who want to study in Hindi, English, or Sanskrit.

## 3. Required verse view

Each verse page should follow this sequence:

1. **मूल श्लोक** — Sanskrit text in Devanagari, with an optional transliteration display.
2. **अन्वय** — The verse’s words arranged in prose order, with any supplied words or interpretive choices clearly identified.
3. **हिन्दी अर्थानुसार पदक्रम** — Sanskrit words or phrases aligned with their Hindi meanings.
4. **हिन्दी अर्थ** — A clear Hindi translation that preserves the verse’s sense and marks interpretive uncertainty where relevant.
5. **English meaning** — An accurate English translation, independently sourced or authored with provenance recorded.
6. **सम्पूर्ण व्याकरणिक विश्लेषण** — A word-by-word table covering each form in the verse:
   - Sanskrit form and contextual meaning
   - Lemma or base form; *prātipadika* for nominal forms or root for verbal forms
   - Case (*vibhakti*), number (*vacana*), and gender (*liṅga*) where applicable
   - Person and number for finite verbs
   - Indeclinable status and function where applicable
   - Syntactic role and relevant contextual notes
7. **क्रियापद का विशेष विश्लेषण** — For each verb, where the evidence supports it:
   - Root and source reference
   - Conjugation class (*gaṇa*) and voice (*pada*)
   - Lakāra, person, and number
   - Tense, mood, or other grammatical force
   - Relevant stem and affix information, with a derivation when available
8. **सन्धि एवं समास** — Applicable sandhi splits, compound constituents, vigraha, and compound type.

**Completeness rule:** No verse word should be silently omitted from grammatical analysis. Where a form is uncertain, disputed, indeclinable, or not confidently derivable, the app should say so rather than invent a parse.

**Grammar default:** Use Pāṇinian terminology and analysis as the primary standard, while recording alternative analyses when a cited source supports them.

## 4. Text, editions, and variants

### Authoritative base text

The project must select and document a base edition before publishing verse content. The selection record should include:

- Editor or publisher, title, publication details, edition or printing, and year where known.
- Whether the text is based on manuscripts, a prior printed edition, or another stated source.
- The chosen chapter and verse numbering system.
- Any known limitations in the source.

“Authoritative” should mean *the project’s declared base text*, not a claim that all textual questions are settled.

### Verse identifiers and numbering

- Give each verse a stable internal identifier that does not change when display numbering changes.
- Store chapter and verse numbers as edition-specific labels.
- If editions differ, show the selected edition’s numbering by default and provide cross-references to other numbering systems where available.
- Do not merge numbering systems or silently renumber verses.

### Variants and editorial interventions

- Record variant readings with their edition or witness source.
- Mark emendations, supplied text, uncertain readings, and editorial punctuation.
- Let users compare readings without obscuring the selected base text.
- Preserve the original source spelling and a normalized search form separately.

## 5. Commentaries, translations, and rights

- Identify the author, title, edition, and location for each commentary or translation excerpt.
- Keep commentary clearly separate from the verse text and the app’s own explanation.
- Obtain permission before reproducing copyrighted translations, commentary, introductions, or editorial notes.
- Do not assume that a Sanskrit work’s age makes a modern edition, translation, or commentary free to reproduce.
- Maintain a rights register for every content asset: rights holder or source, license or permission, allowed uses, attribution, and review date.
- Prefer public-domain or appropriately licensed materials where suitable, while verifying the status of the particular edition and content.
- If permission is unavailable, use original explanations, permitted short quotations where legally appropriate, or links and bibliographic references rather than copying protected material.

## 6. Search and navigation

Users should be able to:

- Navigate by *kāṇḍa*, chapter, and verse.
- Move to previous and next verses.
- Search Sanskrit in Devanagari and, where supported, transliteration.
- Search Hindi and English meanings, names, and subject tags.
- Find words by lemma or grammatical form.
- Filter results by chapter, topic, or content type.
- Copy a stable verse citation or link to a verse page.

Search normalization should support common input differences—such as Devanagari spelling conventions, transliteration schemes, and diacritic variation—without changing the displayed source text.

## 7. Content and editorial workflow

Each verse should move through a reviewable workflow:

1. **Source capture:** Record the edition, page or location, text, numbering, and any variant notes.
2. **Text review:** Verify the transcription against the declared source.
3. **Analysis:** Prepare the *anvaya*, aligned gloss, translations, grammar, sandhi, and compounds.
4. **Rights review:** Confirm that every included translation, commentary, note, and media asset may be used.
5. **Editorial review:** Have a Sanskrit-qualified reviewer check text and linguistic claims; use a separate reviewer for translations when feasible.
6. **Publication:** Record reviewer, date, content version, and publication status.
7. **Correction:** Accept reported issues, retain an audit trail, and publish corrections without losing prior source and version information.

Every content record should support draft, reviewed, published, and deprecated states. Corrections should not erase the citation or history of a previously published reading.

## 8. User experience

- Make the required study sequence easy to scan, with clear section headings.
- Offer compact and expanded views so beginners can read translations while advanced learners open full derivations and notes.
- Support Devanagari rendering with suitable fonts and correct conjunct display.
- Keep verse text, editorial additions, translations, and commentary visually distinguishable.
- Provide persistent chapter and verse context while browsing.
- Allow users to choose Devanagari or supported transliteration for Sanskrit display.
- Include a glossary for grammatical terms and abbreviations.
- Communicate loading, empty-search, offline, and content-unavailable states clearly.

## 9. Offline and accessibility

### Offline

- Make downloaded text and core study content available without a network connection.
- Show download size and last-updated date.
- Synchronize bookmarks, notes, and reading progress when a connection returns, if accounts and sync are included.
- Make clear when commentary or other material is unavailable offline because of rights or technical constraints.

### Accessibility

- Support screen readers with correctly labeled Sanskrit and language-specific text.
- Preserve logical reading order for verse, gloss, translation, and grammar tables.
- Provide scalable text, strong contrast, and keyboard-accessible controls.
- Do not rely on color alone to distinguish variants, uncertain readings, or editorial additions.
- Test Devanagari display and assistive-technology behavior with actual Sanskrit content.

## 10. Technical architecture requirements

The implementation may choose its stack, but it should meet these requirements:

- **Structured content model:** Keep verse text, numbering, variants, translations, commentary, grammar, citations, and rights metadata in distinct fields or linked records.
- **Source-aware data:** Every published content element must be traceable to a source or identified as original editorial work.
- **Stable identifiers:** Use persistent IDs for verses and content records; keep edition numbering as metadata.
- **Unicode support:** Store and serve Sanskrit, Hindi, and English reliably, preserving source text while supporting separate normalized search fields.
- **Search index:** Index Sanskrit forms, transliterations, lemmas, Hindi and English text, and topical metadata.
- **Versioning:** Track content revisions, reviewer status, and publication dates.
- **Client behavior:** Support responsive reading on phone, tablet, and desktop. Offline storage and synchronization may be phased in.
- **Security and privacy:** Collect only data needed for app features; protect account information and user-created notes if accounts are added.
- **Maintainability:** Keep content ingestion and validation separate from the reading interface so new editions or reviewed content can be added without rebuilding the app.

### Suggested data entities

- **Work:** title, work-level metadata, language, description.
- **Edition:** bibliographic details, base-text status, rights status.
- **Verse:** stable ID, chapter, edition-specific verse number, source text, normalized text.
- **Variant:** verse ID, reading, source edition or witness, editorial note.
- **Analysis:** *anvaya*, word alignment, sandhi, compounds, grammar records.
- **Translation:** language, text, author or translator, source, rights status.
- **Commentary:** author, work, edition, excerpt or link, source location, rights status.
- **Citation:** source details and precise page, section, or verse reference.
- **Review record:** reviewer, review type, date, decision, and notes.
- **User study data:** bookmarks, notes, and progress, if those features are enabled.

## 11. MVP scope

The MVP should establish reliable reading and study for a defined initial portion of the text.

### Include

- One documented base edition and an explicit numbering policy.
- A bounded, clearly named initial set of verses.
- The full required verse sequence, including word-by-word grammar, special verb analysis, and applicable sandhi and compounds.
- Source citations and notes for textual uncertainty.
- Hindi and English meanings with clear provenance and rights clearance.
- Chapter/verse navigation, previous/next controls, and basic Sanskrit/Hindi/English search.
- Responsive reading interface with Devanagari support.
- Editorial review and correction workflow.
- A visible way to report a content issue.

### Defer unless required for launch

- Full-text comparison across many editions.
- User accounts, shared notes, and cross-device progress sync.
- Advanced grammar filters and personalized learning plans.
- Audio recitation, quizzes, and spaced repetition.
- Full commentary library and long-form scholarly apparatus.
- Offline downloads, if the first release is explicitly online-only.

The MVP should not be considered content-ready until the chosen initial verses have passed text, linguistic, source, and rights review.

## 12. Phased roadmap

| Phase | Focus | Exit criteria |
|---|---|---|
| **0. Editorial foundation** | Select base edition, define numbering and transcription rules, identify usable sources, establish rights and review policies. | Source and rights register exists; content schema and style guide are approved. |
| **1. MVP** | Publish the initial verse set with the required structure, citations, basic navigation and search, and responsive reading. | All included verses are reviewed; each published claim and reused asset has provenance; users can find and study a verse. |
| **2. Coverage and discovery** | Expand the text, add variant and edition cross-references, improve search by lemma and topic, add bookmarks. | New content follows the same review and citation workflow; edition differences are visible and traceable. |
| **3. Learning features** | Add saved notes, progress tracking, quizzes, audio, and richer grammar exploration according to user demand. | Features preserve source context and work accessibly across supported devices. |
| **4. Offline and scholarly depth** | Add offline library, expanded apparatus, more editions, and commentary integrations where rights permit. | Offline content is versioned; commentary and variants remain clearly attributed and rights-compliant. |

## 13. Acceptance criteria for a published verse

A verse is ready to publish when:

- Its text and numbering identify a specific source edition.
- Variants or editorial interventions relevant to the displayed reading are recorded.
- The *anvaya* and word alignment correspond to the displayed text.
- Every verse word has a grammatical entry or an explicit explanation for an unresolved form.
- Verb analysis includes the requested grammatical fields when they can be established.
- Hindi and English meanings have recorded authorship or sources and cleared reuse rights.
- Commentary excerpts, if any, are separately attributed and cleared.
- A qualified reviewer has completed the relevant text and language checks.
- The verse can be reached through chapter navigation and search.
- The page remains readable with screen-reader, keyboard, and enlarged-text use.

## 14. Decisions to settle before development

1. Which edition will serve as the initial base text?
2. Which chapters or verses are included in the MVP?
3. Will the app commission original translations and grammar analysis, or rely on cited published material where permission is obtained?
4. Which transliteration scheme(s) should be supported?
5. Is offline access required in the first release?
6. Which platforms are in scope for launch: web, iOS, Android, or a subset?