/* Yājñavalkya Smṛti — PGDSCL Dharmashastra Project app.
   Static site. Data: data/verses.json, built by scripts/build_app.py from data/Yajnavalkya_Smriti.xml. */
(function () {
  'use strict';
  const REPO = 'https://github.com/drsathyambolli/Yagnavalkkya-Smriti';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pref = {
    get: (k, d) => { try { return localStorage.getItem('ys.' + k) || d; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('ys.' + k, v); } catch (e) { /* not available */ } }
  };

  /* ---------- project content (from the project proposal) ---------- */
  const TEAM = [
    { name: 'Rooma', role: 'Text Collection', work: 'Selection, verification, and collection of authentic Dharmashastra source texts.' },
    { name: 'Tejaswini', role: 'Text Classification', work: 'Segmenting selected texts systematically into chapters (Adhyayas), sections, and verses.' },
    { name: 'Bolli Sathyam', role: 'XML Tagging', work: 'Designing the XML schema, creating tags, and structuring the Sanskrit corpus.' },
    { name: 'Ravi Sharma', role: 'Meaning & Translation', work: 'Compiling accurate word-by-word meanings (Padartha) and clear Hindi/English translations.' },
    { name: 'Vishnu Narayana', role: 'Subject Classification', work: 'Identifying and tagging verses across thematic categories (Dharma, Vyavahara, etc.).' },
    { name: 'G. Naveen Chary', role: 'Testing & Documentation', work: 'Validating XML well-formedness, organizing final datasets, and compiling documentation.' }
  ];
  const ANUBANDHA = [
    ['१. अधिकारी', 'Adhikari — Eligible Reader', 'संस्कृतच्छात्राः, शोधार्थिनः, अध्यापकाः, धर्मशास्त्रजिज्ञासवः च सामान्यपाठकाः ।',
      'Sanskrit students, academic researchers, educators, and general readers seeking structured access to Dharmashastra.'],
    ['२. विषयः', 'Vishaya — Subject Matter', 'एक्स.एम्.एल्. (XML) तन्त्रज्ञानेन धर्मशास्त्रग्रन्थानां सुव्यवस्थितं वर्गीकरणं, पदच्छेदः, अर्थप्रकाशनं च ।',
      'Digital structuring, XML markup, lexical segmentation, and thematic classification of selected Dharmashastra texts.'],
    ['३. सम्बन्धः', 'Sambandha — Relation', 'प्रतिपाद्य-प्रतिपादक-भावः (संस्कृतवाङ्मयस्य आधुनिकसङ्गणकशास्त्रेण सह समन्वयः) ।',
      'The structural link between traditional Dharmashastra content (subject) and XML encoding architecture (medium).'],
    ['४. प्रयोजनम्', 'Prayojana — Ultimate Purpose', 'धर्मशास्त्रग्रन्थानां सुगमता, शीघ्रान्वेषणम्, सरलतया ज्ञानप्राप्तिः, डिजिटल-संरक्षणं च ।',
      'Effortless comprehension, rapid topic-based retrieval, systematic pedagogy, and long-term digital preservation.']
  ];
  const OBJECTIVES = [
    ['Digital Structuring', 'Digitally organise selected Dharmashastra texts using standardized, hierarchical XML markup.'],
    ['Granular Element Tagging', 'Identify and tag core textual elements including chapters (Adhyaya), verses (Shloka), word meanings (Padartha), translations, and cross-references.'],
    ['Thematic Classification', 'Categorise verses by subject domains such as Dharma, Vyavahara (law/procedure), Rajadharma (governance), inheritance, duties, and social ethics.'],
    ['Enhanced Accessibility', 'Make dense Sanskrit verses easy to search, filter, read, and comprehend for learners at all levels.'],
    ['Academic Infrastructure', 'Build a reusable digital resource supporting Sanskrit pedagogy and computational linguistics research.']
  ];
  const STEPS = [
    ['Text Selection', 'Verify authentic Yajnavalkya Smriti source texts'],
    ['Segmentation', 'Divide into Adhyayas, sections & individual Shlokas'],
    ['XML Encoding', 'Tag Padartha, meanings, topics & explanations'],
    ['Python Analysis', 'Validate XML schema, query & analyze corpus']
  ];
  const OUTCOMES = [
    'Transforms complex traditional Sanskrit texts into an accessible, reader-friendly digital format.',
    'Enables students and educators to study Dharmashastra systematically with integrated lexical aids.',
    'Supports rapid, topic-based search and cross-referencing across verses and chapters.',
    'Bridges classical Indian Knowledge Systems (IKS) with modern computational tools.',
    'Establishes a foundational dataset for future Digital Humanities and Sanskrit NLP projects.'
  ];

  let DATA = null, byLabel = new Map(), byId = new Map(), topicByKey = new Map(), current = -1;
  const state = { script: pref.get('script', 'deva') };
  const view = $('#view'), statusEl = $('#status');

  fetch('data/verses.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => {
      DATA = d;
      d.verses.forEach((v, i) => { byLabel.set(v.label, i); byId.set(v.id, i); });
      d.topics.forEach(t => topicByKey.set(t.key, t));
      statusEl.textContent = '';
      buildNav(); applyPrefs(); route();
    })
    .catch(() => {
      statusEl.innerHTML = navigator.onLine === false
        ? 'You appear to be offline. Connect to the internet and reload.'
        : 'The text could not be loaded. If you opened <code>index.html</code> straight from disk, run <code>python -m http.server -d app</code> and open <code>http://localhost:8000</code>.';
    });

  /* ---------- script preference ---------- */
  function applyPrefs() { document.querySelectorAll('input[name=script]').forEach(r => { r.checked = r.value === state.script; }); }
  document.addEventListener('change', e => {
    if (e.target.name === 'script') { state.script = e.target.value; pref.set('script', state.script); route(); }
  });

  /* ---------- chapter navigation ---------- */
  function groups() {
    const out = [];
    DATA.verses.forEach(v => {
      let a = out.find(g => g.a === v.a);
      if (!a) out.push(a = { a: v.a, nama: v.adh_nama, pks: [] });
      let p = a.pks.find(x => x.pk === v.pk);
      if (!p) a.pks.push(p = { pk: v.pk, nama: v.pk_nama, subject: v.subject, topic: v.topic, vs: [] });
      p.vs.push(v);
    });
    return out;
  }
  function buildNav() {
    let html = '<p class="nav-h">Chapters · अध्यायाः</p>';
    groups().forEach(a => {
      html += `<details class="adh" data-a="${a.a}"><summary><span lang="sa">${a.a}. ${esc(a.nama)}</span></summary>`;
      a.pks.forEach(p => {
        html += `<details class="pk"><summary><span lang="sa">${esc(p.nama)}</span><small>${esc(p.subject)} · ${p.vs[0].label}–${p.vs[p.vs.length - 1].label}</small></summary><div class="vlist">`;
        p.vs.forEach(v => { html += `<a href="#/${v.label}" data-label="${esc(v.label)}" aria-label="Shloka ${esc(v.label)}">${esc(v.n)}</a>`; });
        html += `</div></details>`;
      });
      html += `</details>`;
    });
    $('#nav').innerHTML = html;
    $('#nav').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  }
  function syncNav(v) {
    document.querySelectorAll('#nav a[aria-current]').forEach(a => a.removeAttribute('aria-current'));
    if (!v) return;
    const link = document.querySelector(`#nav a[data-label="${CSS.escape(v.label)}"]`);
    if (!link) return;
    link.setAttribute('aria-current', 'page');
    link.closest('.pk').open = true; link.closest('.adh').open = true;
  }
  const menuBtn = $('#menuBtn');
  menuBtn.addEventListener('click', () => {
    const open = !$('#nav').classList.contains('open');
    $('#nav').classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open);
  });
  function closeMenu() { $('#nav').classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  function setTab(t) { document.querySelectorAll('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === t)); }

  /* ---------- routing ---------- */
  window.addEventListener('hashchange', () => route(true));
  function route(scroll) {
    if (!DATA) return;
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    let tab = 'read';
    if (!h || h === 'home') { tab = 'home'; renderHome(); }
    else if (h === 'team') { tab = 'team'; renderTeam(); }
    else if (h === 'topics') { tab = 'topics'; renderTopics(); }
    else if (h.startsWith('topic/')) { tab = 'topics'; renderTopic(h.slice(6)); }
    else if (h === 'glossary') { tab = 'glossary'; renderGlossary(); }
    else if (h === 'references') { tab = 'references'; renderReferences(); }
    else if (h.startsWith('quiz')) { tab = 'quiz'; renderQuizStart(); }
    else if (h === 'saved') { tab = 'saved'; renderSaved(); }
    else if (h.startsWith('search/')) {
      const [q, qs] = h.slice(7).split('?'); const p = new URLSearchParams(qs || '');
      $('#q').value = q; tab = ''; renderResults(q, p.get('a') || '', p.get('t') || '', p.get('in') || 'all');
    } else {
      let i = byLabel.get(h);
      if (h.startsWith('id/')) i = byId.get(h.slice(3));
      if (i === undefined) { view.innerHTML = `<p class="state">Shloka “${esc(h)}” was not found. <a href="#/1.1">Go to 1.1</a></p>`; }
      else renderVerse(i);
    }
    setTab(tab);
    if (tab !== 'read') { current = -1; syncNav(null); }
    if (scroll) { window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
  }

  /* ---------- helpers ---------- */
  const isDeva = s => /[ऀ-ॿ]/.test(s);
  function lines(s) { return s.split(/(?<=[।|])\s*/).filter(Boolean).map(x => `<span class="ln">${esc(x)}</span>`).join(''); }
  function sa(deva, rom, cls = '') {
    const d = `<div class="${cls}" lang="sa">${deva}</div>`, r = `<div class="${cls} rom" lang="sa-Latn">${rom}</div>`;
    return state.script === 'deva' ? d : state.script === 'iast' ? r : d + r;
  }
  function supplied(s) { return esc(s).replace(/\(([^)]*)\)/g, '(<span class="supplied" title="supplied word — not in the verse">$1<span class="sr"> (supplied)</span></span>)'); }
  const pending = (what, who) => `<p class="pending">${what} will be added by the project team${who ? ` (${who})` : ''}.</p>`;
  function sec(num, hi, en, body, open = true) {
    return `<details class="sec" ${open ? 'open' : ''}><summary><h3 id="s${num}"><span class="num">${num}</span> <span lang="sa">${hi}</span> <span class="en">${en}</span></h3></summary><div class="body">${body}</div></details>`;
  }
  const draftNote = '<p class="prov draftnote">AI-assisted draft · awaiting review by the project team</p>';

  /* ---------- bookmarks & notes (stored in this browser only) ---------- */
  const BM = {
    all() { try { return JSON.parse(localStorage.getItem('ys.bm') || '{}'); } catch (e) { return {}; } },
    save(o) { try { localStorage.setItem('ys.bm', JSON.stringify(o)); return true; } catch (e) { return false; } },
    get(id) { return this.all()[id]; },
    set(id, rec) { const o = this.all(); if (rec) o[id] = rec; else delete o[id]; return this.save(o); }
  };
  const topicName = k => (topicByKey.get(k) || {}).name || k;

  /* ---------- home ---------- */
  function renderHome() {
    document.title = 'याज्ञवल्क्यस्मृतिः — PGDSCL Dharmashastra Project';
    const n = DATA.verses.length;
    const filled = k => DATA.verses.filter(k).length;
    view.innerHTML = `
      <section class="hero">
        <p class="kicker">Project Proposal · PGDSCL · Dharmashastra &amp; IKS · XML &amp; Python</p>
        <h1>Digital Encoding and Computational Analysis of Yajnavalkya Smriti Using XML and Python</h1>
        <p class="tag"><i>Transforming Classical Sanskrit Dharmashastra into a Structured, Searchable, and Pedagogically Accessible Digital Corpus</i></p>
        <p class="sanskrit-line" lang="sa">॥ याज्ञवल्क्यस्मृतिः — धर्मशास्त्रस्य डिजिटल-संरक्षणं विश्लेषणं च ॥</p>
        <div class="stats">
          <div><b>3</b><span>Adhyāyas</span></div><div><b>${new Set(DATA.verses.map(v => v.a + '.' + v.pk)).size}</b><span>Prakaraṇas</span></div>
          <div><b>${n.toLocaleString()}</b><span>Shlokas</span></div><div><b>${DATA.topics.length}</b><span>Topics</span></div>
        </div>
        <p class="cta"><a class="btn" href="#/1.1">Start reading 1.1 →</a> <a class="btn ghost" href="#/topics">Browse by topic</a></p>
      </section>

      <section class="block"><h2>Executive snapshot</h2>
        <p>This project encodes selected Dharmashastra texts — centered on the Yajnavalkya Smriti — into standardized XML and analyzes them using Python. By integrating classical Sanskrit textual frameworks (Anubandhachatushtayam) with modern markup architecture, it delivers an open, searchable, and scholarly resource for students, educators, and NLP researchers.</p>
        <p class="vision"><b>Core Vision:</b> <i>Preserve the textual authenticity of Yajnavalkya Smriti while unlocking rapid thematic retrieval, word-by-word lexical aids, and computational linguistics readiness.</i></p>
      </section>

      <section class="block"><h2><span lang="sa">अनुबन्धचतुष्टयम्</span> <span class="en">Anubandhachatushtayam</span></h2>
        <div class="tablewrap"><table class="anub"><thead><tr><th scope="col">अङ्गम् (Component)</th><th scope="col">संस्कृतम् (Sanskrit Formulation)</th><th scope="col">English Explanation</th></tr></thead><tbody>
        ${ANUBANDHA.map(r => `<tr><th scope="row"><span lang="sa">${r[0]}</span><br><small><i>${r[1]}</i></small></th><td lang="sa">${r[2]}</td><td>${r[3]}</td></tr>`).join('')}
        </tbody></table></div>
      </section>

      <section class="block"><h2>Objectives</h2><ol class="obj">
        ${OBJECTIVES.map(o => `<li><b>${o[0]}</b> — ${o[1]}</li>`).join('')}</ol></section>

      <section class="block"><h2>Methodology</h2><ol class="steps">
        ${STEPS.map((s, i) => `<li><span class="stepno">Step ${i + 1}</span><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ol>
        <p>Each shloka is encoded with Text Name, Chapter (Adhyaya), Verse Number (Shloka), Original Sanskrit Text, Padaccheda and Anvaya, Word-by-Word Meanings (Padartha), Hindi/English Translations, Subject Topic, and Contextual Explanation.</p>
        <pre class="xml" aria-label="Sample XML for shloka 1.1">${esc(sampleXml())}</pre>
      </section>

      <section class="block"><h2>Progress of the encoding</h2>
        <div class="tablewrap"><table class="prog"><thead><tr><th scope="col">Element</th><th scope="col">Shlokas done</th><th scope="col">Responsible</th></tr></thead><tbody>
          ${[['SanskritText (mūla)', filled(v => v.mulam), 'Rooma · Tejaswini'],
             ['Padaccheda and Anvaya', filled(v => v.padas.length && v.anvaya), 'Bolli Sathyam'],
             ['Topic', filled(v => v.topic), 'Vishnu Narayana'],
             ['Padartha (word meanings)', filled(v => v.padartha.length), 'Ravi Sharma'],
             ['Hindi meaning', filled(v => v.hi), 'Ravi Sharma'],
             ['English meaning', filled(v => v.en), 'Ravi Sharma'],
             ['Explanation (Hindi / English)', filled(v => v.expl || v.expl_en), 'Ravi Sharma'],
             ['Chandas (metre, computed)', filled(v => v.chandas), 'scripts/chandas.py'],
             ['Dhāturūpa / śabdarūpa, kāraka, sūtra', filled(v => v.vyak.length), 'Bolli Sathyam'],
             ['Sandhi and samāsa', filled(v => v.sandhi.length || v.samasa.length), 'Bolli Sathyam'],
             ['Validation & documentation', '', 'G. Naveen Chary']]
            .map(r => `<tr><td>${r[0]}</td><td>${r[1] === '' ? '—' : `<span class="bar" style="--p:${(100 * r[1] / n).toFixed(1)}%"></span> ${r[1]} / ${n}`}</td><td>${r[2]}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="prov">The topic of each shloka is first assigned from its prakaraṇa and is refined verse by verse during Subject Classification. Content marked “AI-assisted draft” is awaiting review by the team.</p>
      </section>

      <section class="block"><h2>Topics</h2>${topicTiles()}</section>
      <section class="block"><h2>Project team</h2>${teamCards()}</section>
      <section class="block"><h2>Expected outcomes</h2><ul class="ticks">${OUTCOMES.map(o => `<li>${o}</li>`).join('')}</ul></section>
      <section class="block"><h2>Conclusion</h2>
        <p>This project establishes a meaningful synthesis between ancient Indian intellectual heritage and modern information technology. Through structured XML tagging, selected Dharmashastra texts will be transformed into a searchable, well-documented digital corpus. Ultimately, this initiative ensures not only the digital preservation of classical Sanskrit literature, but also its broad pedagogical accessibility for students, scholars, and curious readers worldwide.</p>
        <p class="prov">PGDSCL Project Team · Project proposal submitted 30 November 2026 · <a href="${REPO}/blob/main/docs/Dharmshastra_Project_Proposal.pdf">Read the proposal (PDF)</a></p>
      </section>`;
  }
  function sampleXml() {
    const v = DATA.verses[0];
    return `<Dharmashastra>
  <TextName>${DATA.title}</TextName>
  <Chapter number="1" name="${v.adh_nama}">
    <Section number="1" name="${v.pk_nama}" subject="${v.subject}">
      <Shloka number="1" id="${v.id}">
        <SanskritText>${v.mulam}</SanskritText>
        <Padaccheda><Pada>${v.padas[0][0]}</Pada> <Pada>${v.padas[1][0]}</Pada> …</Padaccheda>
        <Anvaya>${v.anvaya.slice(0, 40)}…</Anvaya>
        <Padartha lang="hi">पदम् = अर्थ; …</Padartha>
        <Meaning lang="hi">…</Meaning>
        <Meaning lang="en">${v.en ? v.en.slice(0, 50) + '…' : '…'}</Meaning>
        <Topic key="${v.topic}">${topicName(v.topic)}</Topic>
        <Explanation>…</Explanation>
      </Shloka>
    </Section>
  </Chapter>
</Dharmashastra>`;
  }
  function topicTiles() {
    return `<div class="tiles">${DATA.topics.map(t => `<a class="tile" href="#/topic/${t.key}"><b>${esc(t.name)}</b><span>${t.count} shlokas</span></a>`).join('')}</div>`;
  }
  function teamCards() {
    return `<div class="team">${TEAM.map(m => `<div class="member"><h3>${m.name}</h3><p class="role">${m.role}</p><p>${m.work}</p></div>`).join('')}</div>`;
  }

  /* ---------- team ---------- */
  function renderTeam() {
    document.title = 'Team · याज्ञवल्क्यस्मृतिः';
    view.innerHTML = `<section class="block"><h1>Project team</h1>
      <p>The project is carried out by a six-member PGDSCL team with clearly delineated responsibilities.</p>${teamCards()}</section>`;
  }

  /* ---------- topics ---------- */
  function renderTopics() {
    document.title = 'Topics · याज्ञवल्क्यस्मृतिः';
    view.innerHTML = `<section class="block"><h1>Browse by topic</h1>
      <p>Thematic classification of the shlokas: Dharma, Vyavahara (law and procedure), Rajadharma (governance), inheritance, duties, social ethics and more.</p>${topicTiles()}</section>`;
  }
  function renderTopic(key) {
    const t = topicByKey.get(key);
    if (!t) { view.innerHTML = `<p class="state">No topic “${esc(key)}”. <a href="#/topics">See all topics</a></p>`; return; }
    document.title = `${t.name} · याज्ञवल्क्यस्मृतिः`;
    const vs = DATA.verses.filter(v => v.topic === key);
    let h = `<section class="block"><p class="crumbs"><a href="#/topics">Topics</a> ›</p><h1>${esc(t.name)}</h1><p>${vs.length} shlokas</p>`;
    let last = '';
    vs.forEach(v => {
      const sk = v.a + '.' + v.pk;
      if (sk !== last) { h += `<h2 class="sub"><span lang="sa">${esc(v.pk_nama)}</span> <span class="en">${esc(v.subject)}</span></h2>`; last = sk; }
      h += hitCard(v, state.script === 'iast' ? esc(v.iast) : esc(v.mulam), state.script === 'iast');
    });
    view.innerHTML = h + '</section>';
  }
  function hitCard(v, html, rom) {
    return `<a class="hit" href="#/${v.label}"><span class="ref">${esc(v.label)}</span> · <span lang="sa">${esc(v.pk_nama)}</span>
      <div class="txt${rom ? ' rom' : ''}" lang="${rom ? 'sa-Latn' : 'sa'}">${html}</div>${v.en ? `<div class="mean">${esc(v.en)}</div>` : ''}</a>`;
  }

  /* ---------- verse ---------- */
  function renderVerse(i) {
    current = i;
    const v = DATA.verses[i], prev = DATA.verses[i - 1], next = DATA.verses[i + 1];
    document.title = `${v.label} · याज्ञवल्क्यस्मृतिः`;
    const rom = state.script === 'iast';
    let h = `<p class="crumbs"><span lang="sa">${v.a}. ${esc(v.adh_nama)}</span> › <span lang="sa">${esc(v.pk_nama)}</span> <span class="en">(${esc(v.subject)})</span></p>
      <div class="verse-head"><h1>Shloka ${esc(v.label)}</h1>
      <div class="pager">
        <a href="#/${prev ? prev.label : ''}" ${prev ? '' : 'aria-disabled="true" tabindex="-1"'}>← ${prev ? esc(prev.label) : ''}<span class="sr"> previous shloka</span></a>
        <a href="#/${next ? next.label : ''}" ${next ? '' : 'aria-disabled="true" tabindex="-1"'}>${next ? esc(next.label) : ''} →<span class="sr"> next shloka</span></a>
      </div></div>`;

    const bm = BM.get(v.id);
    h = h.replace('<h1>', `<h1><button type="button" class="star" id="star" aria-pressed="${bm ? 'true' : 'false'}" title="Bookmark this shloka">${bm ? '★' : '☆'}<span class="sr"> bookmark</span></button> `);
    if (v.draft) h += `<p class="banner">This shloka has AI-assisted meanings and analysis that are <b>awaiting review</b> by the project team.</p>`;

    // 1-3 text
    h += sec(1, 'मूलश्लोकः', 'Sanskrit text', sa(lines(v.mulam), lines(v.iast), 'mula'));
    h += sec(2, 'पदच्छेदः', 'Word split', `<div class="split">${v.padas.map(p =>
      state.script === 'deva' ? `<span lang="sa">${esc(p[0])}</span>` : state.script === 'iast' ? `<span lang="sa-Latn"><i>${esc(p[1])}</i></span>`
        : `<span><span lang="sa">${esc(p[0])}</span><small lang="sa-Latn">${esc(p[1])}</small></span>`).join('')}</div>`);
    h += sec(3, 'अन्वयः', 'Prose order', v.anvaya
      ? sa(supplied(v.anvaya), supplied(v.anvaya_iast), 'anv') + `<p class="prov">Words in ( ) are supplied to complete the sense; they are not in the shloka.</p>`
      : pending('The anvaya'));
    // 4-7 meaning
    h += sec(4, 'पदार्थः', 'Word-by-word meaning', v.padartha.length
      ? `<div class="tablewrap"><table><thead><tr><th scope="col">पदम्</th><th scope="col">अर्थः</th></tr></thead><tbody>${v.padartha.map(p => `<tr><td class="w" lang="sa">${esc(p[0])}</td><td lang="hi">${esc(p[1])}</td></tr>`).join('')}</tbody></table></div>${v.padartha_src === 'ai-draft' ? draftNote : ''}`
      : pending('Word-by-word meanings (padārtha)', 'Meaning & Translation'), !!v.padartha.length);
    h += sec(5, 'हिन्दी अर्थः', 'Hindi meaning', v.hi ? `<p lang="hi" class="hi">${esc(v.hi)}</p>${v.hi_src === 'ai-draft' ? draftNote : ''}` : pending('The Hindi meaning', 'Meaning & Translation'), !!v.hi);
    h += sec(6, 'आङ्ग्लार्थः', 'English meaning', v.en ? `<p>${esc(v.en)}</p><p class="prov">${v.en_src === 'team-draft' ? 'Project team draft' : v.en_src === 'ai-draft' ? 'AI-assisted draft · awaiting review' : ''}</p>` : pending('The English meaning', 'Meaning & Translation'), !!v.en);
    h += sec(7, 'व्याख्या', 'Explanation', (v.expl || v.expl_en)
      ? (v.expl ? `<p lang="hi" class="hi">${esc(v.expl)}</p>` : '') + (v.expl_en ? `<p>${esc(v.expl_en)}</p>` : '') + draftNote
      : pending('A short explanation'), !!(v.expl || v.expl_en));
    // 8-11 grammar
    h += sec(8, 'धातुरूप एवं शब्दरूप', 'Verb and noun forms', formsTable(v), !!v.vyak.length);
    h += sec(9, 'कारक विश्लेषण', 'Kāraka (syntactic roles)', karakaTable(v), !!v.vyak.length);
    h += sec(10, 'सन्धि एवं समास', 'Sandhi and compounds', sandhiSamasa(v), !!(v.sandhi.length || v.samasa.length));
    h += sec(11, 'पाणिनीय सूत्र संदर्भ', 'Pāṇinian sūtras used', sutraList(v), !!v.vyak.length);
    // 12-13 verse study
    h += sec(12, 'छन्द एवं श्लोक-विचार', 'Metre and verse notes', chandasBlock(v));
    h += sec(13, 'टीका एवं भाष्य', 'Commentaries', tikaBlock(v), false);
    // notes
    h += `<details class="sec" open><summary><h3><span class="num">✎</span> <span lang="hi">मेरी टिप्पणी</span> <span class="en">My notes (saved in this browser)</span></h3></summary><div class="body">
      <label for="note" class="sr">Note for shloka ${esc(v.label)}</label>
      <textarea id="note" rows="3" placeholder="अपनी टिप्पणी लिखें… / Write a note…">${esc(bm ? bm.note : '')}</textarea>
      <p class="prov" id="noteStatus" aria-live="polite"></p></div></details>`;

    const issue = `${REPO}/issues/new?title=${encodeURIComponent(`Shloka ${v.label} (${v.id})`)}&body=${encodeURIComponent(`Shloka: ${v.label} (${v.id})\nWhich part (मूलश्लोकः, पदच्छेदः, अन्वयः, पदार्थः, meaning, grammar, sandhi/samāsa, sūtra, chandas):\n\nWhat should be corrected:\n`)}`;
    h += `<div class="actions"><button type="button" id="copyCite">Copy reference &amp; link</button>
      <a href="#/quiz?scope=pk:${v.a}.${v.pk}">Quiz on this prakaraṇa</a>
      <a href="${issue}" target="_blank" rel="noopener">Suggest a correction</a></div>`;
    view.innerHTML = h;
    $('#copyCite').addEventListener('click', ev => {
      const text = `Yājñavalkya Smṛti ${v.label} — ${location.href.split('#')[0]}#/id/${v.id}`;
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
        .then(() => { ev.target.textContent = 'Copied ✓'; }).catch(() => window.prompt('Copy this reference:', text));
    });
    const star = $('#star');
    star.addEventListener('click', () => {
      const on = !BM.get(v.id);
      const ok = BM.set(v.id, on ? { label: v.label, note: $('#note').value, t: Date.now() } : null);
      star.textContent = on ? '★' : '☆'; star.setAttribute('aria-pressed', on);
      $('#noteStatus').textContent = ok ? (on ? 'Bookmarked.' : 'Bookmark removed.') : 'This browser does not allow saving.';
    });
    let tmr;
    $('#note').addEventListener('input', e => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const note = e.target.value, cur = BM.get(v.id);
        const ok = (note || cur) ? BM.set(v.id, { label: v.label, note, t: Date.now() }) : true;
        if (note && !cur) { star.textContent = '★'; star.setAttribute('aria-pressed', 'true'); }
        $('#noteStatus').textContent = ok ? 'Saved in this browser.' : 'This browser does not allow saving.';
      }, 400);
    });
    syncNav(v);
  }

  /* ---------- grammar layers ---------- */
  const dash = x => x ? esc(x) : '<span class="na">—</span>';
  function formsTable(v) {
    if (!v.vyak.length) return pending('Verb and noun forms (dhāturūpa and śabdarūpa)', 'XML Tagging');
    const verbs = v.vyak.filter(g => /तिङन्त|कृदन्त/.test(g.type || ''));
    const nouns = v.vyak.filter(g => !/तिङन्त|कृदन्त/.test(g.type || ''));
    let h = '';
    if (verbs.length) h += `<h4 lang="hi">धातुरूप (क्रियापद)</h4><div class="tablewrap"><table><thead><tr><th>पदम्</th><th>धातु</th><th>गण</th><th>पद</th><th>लकार / प्रत्यय</th><th>पुरुष</th><th>वचन</th></tr></thead><tbody>${verbs.map(g =>
      `<tr><td class="w" lang="sa">${esc(g.form)}</td><td lang="sa">${dash(g.dhatu || g.base)}</td><td lang="sa">${dash(g.gana)}</td><td lang="sa">${dash(g.pada)}</td><td lang="sa">${dash(g.lakara || g.pratyaya)}</td><td lang="sa">${dash(g.purusha)}</td><td lang="sa">${dash(g.vachana)}</td></tr>`).join('')}</tbody></table></div>`;
    if (nouns.length) h += `<h4 lang="hi">शब्दरूप (सुबन्त एवं अव्यय)</h4><div class="tablewrap"><table><thead><tr><th>पदम्</th><th>प्रकार</th><th>प्रातिपदिक</th><th>लिङ्ग</th><th>विभक्ति</th><th>वचन</th></tr></thead><tbody>${nouns.map(g =>
      `<tr><td class="w" lang="sa">${esc(g.form)}</td><td lang="sa">${dash(g.type)}</td><td lang="sa">${dash(g.base)}</td><td lang="sa">${dash(g.linga)}</td><td lang="sa">${dash(g.vibhakti)}</td><td lang="sa">${dash(g.vachana)}</td></tr>`).join('')}</tbody></table></div>`;
    const notes = v.vyak.filter(g => g.note);
    if (notes.length) h += `<ul class="notes">${notes.map(g => `<li><b lang="sa">${esc(g.form)}:</b> <span lang="hi">${esc(g.note)}</span></li>`).join('')}</ul>`;
    return h + draftNote;
  }
  function karakaTable(v) {
    if (!v.vyak.length) return pending('Kāraka analysis', 'XML Tagging');
    return `<div class="tablewrap"><table><thead><tr><th>पदम्</th><th>कारक / भूमिका</th><th>विभक्ति</th></tr></thead><tbody>${v.vyak.map(g =>
      `<tr><td class="w" lang="sa">${esc(g.form)}</td><td lang="sa">${dash(g.karaka)}</td><td lang="sa">${dash(g.vibhakti)}</td></tr>`).join('')}</tbody></table></div>` + draftNote;
  }
  function sandhiSamasa(v) {
    let h = '';
    h += v.sandhi.length ? `<h4 lang="hi">सन्धि</h4><div class="tablewrap"><table><thead><tr><th>सन्धि-रूप</th><th>विच्छेद</th><th>प्रकार</th><th>सूत्र</th></tr></thead><tbody>${v.sandhi.map(s =>
      `<tr><td class="w" lang="sa">${esc(s.result)}</td><td lang="sa">${esc(s.split)}</td><td lang="sa">${dash(s.type)}</td><td lang="sa">${dash(s.sutra)}</td></tr>`).join('')}</tbody></table></div>` : pending('Sandhi analysis', 'XML Tagging');
    h += v.samasa.length ? `<h4 lang="hi">समास</h4><div class="tablewrap"><table><thead><tr><th>समस्त पद</th><th>विग्रह</th><th>समास</th><th>सूत्र</th></tr></thead><tbody>${v.samasa.map(s =>
      `<tr><td class="w" lang="sa">${esc(s.word)}</td><td lang="sa">${esc(s.vigraha)}</td><td lang="sa">${dash(s.type)}</td><td lang="sa">${dash(s.sutra)}</td></tr>`).join('')}</tbody></table></div>` : (v.sandhi.length ? '<p>No compounds noted.</p>' : '');
    return h + (v.sandhi.length || v.samasa.length ? draftNote : '');
  }
  function sutraList(v) {
    const m = new Map();
    const add = (txt, where) => (txt || '').split(/;\s*/).filter(Boolean).forEach(t => {
      const k = t.trim(); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(where);
    });
    v.vyak.forEach(g => add(g.sutra, g.form));
    v.sandhi.forEach(s => add(s.sutra, s.result));
    v.samasa.forEach(s => add(s.sutra, s.word));
    if (!m.size) return pending('Pāṇinian sūtra references', 'XML Tagging');
    const num = k => { const x = /\(([०-९0-9.]+)\)/.exec(k); return x ? x[1] : ''; };
    const rows = [...m.entries()].sort((a, b) => num(a[0]).localeCompare(num(b[0]), 'hi', { numeric: true }));
    return `<div class="tablewrap"><table><thead><tr><th>सूत्र (अष्टाध्यायी)</th><th>प्रयोग</th></tr></thead><tbody>${rows.map(([k, w]) =>
      `<tr><td lang="sa">${esc(k)}</td><td lang="sa">${[...w].map(esc).join(', ')}</td></tr>`).join('')}</tbody></table></div>` + draftNote;
  }
  function chandasBlock(v) {
    const c = v.chandas;
    let h = '';
    if (c) {
      const pads = (c.pattern || '').split(' | ');
      h += `<p><b lang="sa">${esc(c.name)}</b> <span lang="sa">${c.type ? '· ' + esc(c.type) : ''}</span></p>
        <div class="tablewrap"><table class="scan"><thead><tr><th>पाद</th><th>लघु (।) / गुरु (ऽ)</th><th>अक्षर</th></tr></thead><tbody>${pads.map((p, k) =>
          `<tr><td>${k + 1}</td><td class="pat" lang="sa">${esc(p)}</td><td>${[...p].length}</td></tr>`).join('')}</tbody></table></div>
        <p class="prov">Computed from the text: a syllable is guru (ऽ) if its vowel is long, or it is followed by anusvāra, visarga or two consonants. Anuṣṭubh: in every pāda syllables 5–6–7; even pādas need । ऽ ।. Odd pādas with । ऽ ऽ are पथ्या, other patterns are विपुला.</p>`;
    }
    h += `<p><b>विषयः:</b> <a class="chip" href="#/topic/${esc(v.topic)}">${esc(topicName(v.topic))}</a> · <span lang="sa">${esc(v.pk_nama)}</span> <span class="en">(${esc(v.subject)})</span></p>`;
    if (v.xref.length) h += `<p>See also: ${v.xref.map(r => `<a href="#/${esc(r)}">${esc(r)}</a>`).join(', ')}</p>`;
    return h;
  }
  function tikaBlock(v) {
    const c = (DATA.references.commentaries || []);
    return `<p>Classical commentaries on this shloka (${esc(v.label)}). Their text is not reproduced here; read the verse in these works:</p>
      <ul class="refs">${c.map(x => `<li><b lang="sa">${esc(x.name)}</b> — <span lang="sa">${esc(x.author)}</span>${x.edition ? `<br><small>${esc(x.edition)}</small>` : ''}</li>`).join('')}</ul>
      <p class="prov">Verse numbers differ slightly between commentaries. See <a href="#/references">संदर्भ ग्रन्थ</a> for details. A summary of the Mitākṣarā on each verse can be added to the XML once the team has prepared it.</p>`;
  }

  document.addEventListener('keydown', e => {
    if (current < 0 || e.target.matches('input, textarea, select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' && current > 0) location.hash = '#/' + DATA.verses[current - 1].label;
    if (e.key === 'ArrowRight' && current < DATA.verses.length - 1) location.hash = '#/' + DATA.verses[current + 1].label;
  });

  /* ---------- search ---------- */
  const foldRom = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '');
  // Harvard-Kyoto / ITRANS / plain-ASCII input -> IAST, so all roman schemes search the same text
  function toIAST(q) {
    if (!/[A-Z~^]|z|aa|ii|uu|RRi|sh/.test(q)) return q;            // already IAST or plain
    const itrans = [['RRi', 'ṛ'], ['R^i', 'ṛ'], ['~N', 'ṅ'], ['~n', 'ñ'], ['Sh', 'ṣ'], ['sh', 'ś'], ['aa', 'ā'], ['ii', 'ī'], ['uu', 'ū'], ['.N', 'ṃ'], ['.h', '']];
    const hk = [['RR', 'ṝ'], ['lR', 'ḷ'], ['A', 'ā'], ['I', 'ī'], ['U', 'ū'], ['R', 'ṛ'], ['M', 'ṃ'], ['H', 'ḥ'], ['G', 'ṅ'], ['J', 'ñ'], ['T', 'ṭ'], ['D', 'ḍ'], ['N', 'ṇ'], ['z', 'ś'], ['S', 'ṣ']];
    let t = q.replace(/(^|\s)([GJ])/g, (m, a, b) => a + b.toLowerCase());   // “Gita”, “Janaka” are title case, not HK
    itrans.concat(hk).forEach(([a, b]) => { t = t.split(a).join(b); });
    return t;
  }
  const devaKey = s => s.normalize('NFC').replace(/[।॥|\-—–“”‘’"()[\],;:.!?=]/g, ' ').replace(/[ंँ]/g, 'म्').replace(/\s+/g, ' ').trim();
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#q').value.trim(); if (!q) return;
    location.hash = byLabel.has(q) ? '#/' + q : '#/search/' + encodeURIComponent(q);
  });
  function renderResults(q, aF, tF, scope) {
    document.title = `Search: ${q} · याज्ञवल्क्यस्मृतिः`;
    const deva = isDeva(q), key = deva ? devaKey(q) : foldRom(toIAST(q)), low = q.toLowerCase();
    // an English word that names a topic also matches that topic
    const topicHit = !deva && DATA.topics.find(t => t.name.toLowerCase().includes(low) || t.key === low);
    const hits = DATA.verses.filter(v => {
      if (aF && String(v.a) !== aF) return false;
      if (tF && v.topic !== tF) return false;
      if (scope === 'mulam') return (deva ? devaKey(v.mulam) : foldRom(v.iast)).includes(key);
      if (scope === 'words') return v.padas.some(p => (deva ? devaKey(p[0]) : foldRom(p[1])) === key);
      if (scope === 'meaning') return v.k_mean.includes(low);
      if (scope === 'gram') return v.k_gram.includes(deva ? q.trim() : '\u0000');
      return (deva ? v.k_deva : v.k_rom).includes(key) || v.k_mean.includes(low) || (topicHit && v.topic === topicHit.key);
    });
    const opt = (val, label, cur) => `<option value="${val}" ${val === cur ? 'selected' : ''}>${esc(label)}</option>`;
    const chs = [...new Map(DATA.verses.map(v => [String(v.a), v.adh_nama])).entries()];
    let h = `<section class="block"><h1>${hits.length} result${hits.length === 1 ? '' : 's'} for “<span ${deva ? 'lang="sa"' : ''}>${esc(q)}</span>”</h1>
      <form class="filters" id="filt">
        <label>Chapter <select name="a">${opt('', 'All', aF)}${chs.map(([a, n]) => opt(a, a + '. ' + n, aF)).join('')}</select></label>
        <label>Topic <select name="t">${opt('', 'All', tF)}${DATA.topics.map(t => opt(t.key, t.name, tF)).join('')}</select></label>
        <label>Search in <select name="in">${opt('all', 'Everything', scope)}${opt('mulam', 'Sanskrit text', scope)}${opt('words', 'Exact word (padaccheda)', scope)}${opt('meaning', 'Meanings and explanations', scope)}${opt('gram', 'Root / stem / lakāra (analysed shlokas)', scope)}</select></label>
      </form>`;
    if (topicHit && scope === 'all') h += `<p>Includes every shloka under the topic <a href="#/topic/${topicHit.key}">${esc(topicHit.name)}</a>.</p>`;
    if (!hits.length) h += `<p class="state">No shlokas match. Try part of the word, the other script (Devanagari ↔ roman), or “Everything”. Roman search ignores diacritics: <i>dharma</i>, <i>yajnavalkya</i>, <i>sraddha</i> all work.</p>`;
    h += hits.slice(0, 200).map(v => {
      const rom = !deva;
      return hitCard(v, highlight(rom ? v.iast : v.mulam, q, deva), rom);
    }).join('');
    if (hits.length > 200) h += `<p class="state">Showing the first 200. Narrow by chapter or topic to see more.</p>`;
    view.innerHTML = h + '</section>';
    $('#filt').addEventListener('change', e => {
      const f = new FormData(e.currentTarget);
      location.hash = `#/search/${encodeURIComponent(q)}?a=${f.get('a')}&t=${f.get('t')}&in=${f.get('in')}`;
    });
  }
  function highlight(text, q, deva) {
    if (deva) {
      const i = text.indexOf(q.trim());
      return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(q.trim()) + '</mark>' + esc(text.slice(i + q.trim().length));
    }
    const key = foldRom(toIAST(q)), chars = [...text]; let folded = '', map = [];
    chars.forEach((ch, idx) => { for (const c of foldRom(ch)) { folded += c; map.push(idx); } });
    const at = key ? folded.indexOf(key) : -1;
    if (at < 0) return esc(text);
    const s = map[at], e = map[at + key.length - 1] + 1;
    return esc(chars.slice(0, s).join('')) + '<mark>' + esc(chars.slice(s, e).join('')) + '</mark>' + esc(chars.slice(e).join(''));
  }
  /* ---------- glossary ---------- */
  function renderGlossary() {
    document.title = 'शब्दावली · याज्ञवल्क्यस्मृतिः';
    const g = DATA.glossary || [];
    view.innerHTML = `<section class="block"><h1><span lang="hi">महत्वपूर्ण शब्दावली</span> <span class="en">Key terms</span></h1>
      <p>${g.length} important Dharmaśāstra terms. “Shlokas” counts the shlokas whose text contains the term; click it to see them.</p>
      <label class="filterbox">Filter <input id="gf" type="search" placeholder="धर्म / duty"></label>
      <div class="tablewrap"><table id="gt"><thead><tr><th>शब्द</th><th>IAST</th><th lang="hi">अर्थ</th><th>Meaning</th><th>Shlokas</th></tr></thead><tbody>
      ${g.map(t => `<tr data-k="${esc((t.term + ' ' + t.iast + ' ' + t.meaning_hi + ' ' + t.meaning_en).toLowerCase())}"><td class="w" lang="sa">${esc(t.term)}</td><td lang="sa-Latn"><i>${esc(t.iast)}</i></td><td lang="hi">${esc(t.meaning_hi)}</td><td>${esc(t.meaning_en)}</td><td>${t.count ? `<a href="#/search/${encodeURIComponent(t.search)}">${t.count}</a>` : '—'}</td></tr>`).join('')}
      </tbody></table></div><p class="prov">Glossary drafted with AI assistance; to be reviewed by the project team. Add terms in <code>data/source/glossary.csv</code>.</p></section>`;
    $('#gf').addEventListener('input', e => {
      const k = e.target.value.toLowerCase().trim();
      document.querySelectorAll('#gt tbody tr').forEach(r => { r.hidden = k && !r.dataset.k.includes(k); });
    });
  }

  /* ---------- references ---------- */
  function renderReferences() {
    document.title = 'संदर्भ · याज्ञवल्क्यस्मृतिः';
    const R = DATA.references || {};
    const li = (arr, f) => `<ul class="refs">${(arr || []).map(f).join('')}</ul>`;
    view.innerHTML = `<section class="block"><h1><span lang="hi">संदर्भ ग्रन्थ एवं स्रोत</span> <span class="en">References and sources</span></h1>
      <h2><span lang="hi">टीका एवं भाष्य</span> <span class="en">Classical commentaries</span></h2>
      ${li(R.commentaries, c => `<li><b lang="sa">${esc(c.name)}</b> — <span lang="sa">${esc(c.author)}</span><br>${esc(c.note)}${c.edition ? `<br><small>${esc(c.edition)}</small>` : ''}</li>`)}
      <h2>Editions and translations</h2>
      ${li(R.editions_translations, c => `<li><i>${esc(c.title)}</i>${c.by ? '. ' + esc(c.by) : ''}${c.pub ? '. ' + esc(c.pub) : ''}.<br><small>${esc(c.note)}</small></li>`)}
      <h2>Digital sources</h2>
      ${li(R.digital, c => `<li>${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.title)}</a>` : esc(c.title)}<br><small>${esc(c.note)}</small></li>`)}
      <p class="prov">Modern editions and translations are under copyright and are cited, not reproduced. Verse numbering differs between editions; this app follows its source e-text.</p></section>`;
  }

  /* ---------- quiz (questions are generated from the data, so the answers are always the text's own) ---------- */
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function scopeVerses(sc) {
    if (sc.startsWith('pk:')) { const [a, pk] = sc.slice(3).split('.').map(Number); return DATA.verses.filter(v => v.a === a && v.pk === pk); }
    if (sc.startsWith('a:')) { const a = Number(sc.slice(2)); return DATA.verses.filter(v => v.a === a); }
    return DATA.verses;
  }
  function makeQuestion(v, pool, sc) {
    const kinds = [];
    const blanks = v.padas.filter(p => [...p[0]].length >= 4 && v.mulam.includes(p[0]));
    if (blanks.length) kinds.push('blank');
    if (!sc.startsWith('pk:')) kinds.push('prakarana');
    kinds.push('topic');
    const withMeaning = DATA.verses.filter(x => x.hi || x.en);
    if ((v.hi || v.en) && withMeaning.length >= 4) kinds.push('meaning', 'meaning');
    if (v.vyak.some(g => g.lakara || g.vibhakti)) kinds.push('gram', 'gram');
    const k = pick(kinds);
    if (k === 'blank') {
      const w = pick(blanks)[0];
      const others = shuffle(DATA.verses.flatMap(x => x === v ? [] : x.padas.map(p => p[0])).filter(x => x !== w && Math.abs([...x].length - [...w].length) <= 2)).slice(0, 40);
      const opts = shuffle([w, ...[...new Set(others)].slice(0, 3)]);
      return { v, q: 'रिक्त स्थान में सही पद चुनें:', text: v.mulam.replace(w, ' ______ '), opts, ans: w, sa: true };
    }
    if (k === 'prakarana') {
      const names = [...new Set(DATA.verses.filter(x => x.a === v.a).map(x => x.pk_nama))].filter(n => n !== v.pk_nama);
      return { v, q: 'यह श्लोक किस प्रकरण का है?', text: v.mulam, opts: shuffle([v.pk_nama, ...shuffle(names).slice(0, 3)]), ans: v.pk_nama, sa: true };
    }
    if (k === 'meaning') {
      const own = v.hi || v.en, field = v.hi ? 'hi' : 'en';
      const others = shuffle(withMeaning.filter(x => x !== v && x[field]).map(x => x[field])).slice(0, 3);
      if (others.length === 3) return { v, q: 'इस श्लोक का सही अर्थ चुनें:', text: v.mulam, opts: shuffle([own, ...others]), ans: own, sa: false };
    }
    if (k === 'gram') {
      const g = pick(v.vyak.filter(x => x.lakara || x.vibhakti));
      const isL = !!g.lakara;
      const all = isL ? ['लट्', 'लङ्', 'लिट्', 'लुङ्', 'लृट्', 'लोट्', 'विधिलिङ्'] : ['प्रथमा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी'];
      const ans = isL ? g.lakara : g.vibhakti;
      return { v, q: `श्लोक में ‘${g.form}’ पद ${isL ? 'किस लकार में है' : 'किस विभक्ति में है'}?`, text: v.mulam, opts: shuffle([ans, ...shuffle(all.filter(x => x !== ans)).slice(0, 3)]), ans, sa: true };
    }
    const tn = DATA.topics.map(t => t.name).filter(n => n !== topicName(v.topic));
    return { v, q: 'इस श्लोक का विषय क्या है?', text: v.mulam, opts: shuffle([topicName(v.topic), ...shuffle(tn).slice(0, 3)]), ans: topicName(v.topic), sa: false };
  }
  function renderQuizStart() {
    document.title = 'प्रश्नोत्तरी · याज्ञवल्क्यस्मृतिः';
    const qs = new URLSearchParams(location.hash.split('?')[1] || '');
    const sc = qs.get('scope') || 'a:1';
    const pks = [...new Map(DATA.verses.map(v => [`pk:${v.a}.${v.pk}`, `${v.a}.${v.pk} ${v.pk_nama}`])).entries()];
    const opt = (val, label) => `<option value="${val}" ${val === sc ? 'selected' : ''}>${esc(label)}</option>`;
    view.innerHTML = `<section class="block"><h1><span lang="hi">श्लोक आधारित प्रश्नोत्तरी</span> <span class="en">Shloka quiz</span></h1>
      <p>Questions are made from the text itself: fill in the missing word, name the prakaraṇa or the topic, and — where meanings and grammar have been added — choose the meaning or the lakāra / vibhakti.</p>
      <form id="qform" class="filters">
        <label>Section <select name="scope">${opt('all', 'Whole text')}${[1, 2, 3].map(a => opt('a:' + a, `Adhyāya ${a} — ${DATA.verses.find(v => v.a === a).adh_nama}`)).join('')}${pks.map(([k, l]) => opt(k, l)).join('')}</select></label>
        <label>Questions <select name="n"><option>5</option><option selected>10</option><option>20</option></select></label>
        <button type="submit" class="btn solid">Start quiz</button>
      </form><div id="quiz"></div></section>`;
    $('#qform').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      runQuiz(f.get('scope'), Number(f.get('n')));
    });
  }
  function runQuiz(sc, n) {
    const pool = scopeVerses(sc);
    const qs = shuffle(pool.slice()).slice(0, Math.min(n, pool.length)).map(v => makeQuestion(v, pool, sc));
    let i = 0, score = 0;
    const box = $('#quiz');
    const show = () => {
      if (i >= qs.length) {
        box.innerHTML = `<div class="quizcard"><h2>${score} / ${qs.length}</h2><p>${score === qs.length ? 'उत्तम! All correct.' : 'Review the shlokas below and try again.'}</p>
          <ul class="refs">${qs.map(x => `<li>${x.ok ? '✔' : '✘'} <a href="#/${x.v.label}">Shloka ${esc(x.v.label)}</a> — ${esc(x.q)} <b lang="${x.sa ? 'sa' : 'hi'}">${esc(x.ans)}</b></li>`).join('')}</ul>
          <button type="button" class="btn solid" id="again">New quiz</button></div>`;
        $('#again').addEventListener('click', () => runQuiz(sc, n));
        return;
      }
      const x = qs[i];
      box.innerHTML = `<div class="quizcard"><p class="prov">Question ${i + 1} of ${qs.length} · Shloka ${esc(x.v.label)}</p>
        <p class="qtext mula" lang="sa">${lines(x.text)}</p><h2 lang="hi">${esc(x.q)}</h2>
        <div class="opts" role="group" aria-label="Answers">${x.opts.map((o, k) => `<button type="button" class="opt" data-k="${k}" ${x.sa ? 'lang="sa"' : ''}>${esc(o)}</button>`).join('')}</div>
        <p id="fb" class="fb" aria-live="assertive"></p></div>`;
      box.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
        const chosen = x.opts[b.dataset.k];
        x.ok = chosen === x.ans; if (x.ok) score++;
        box.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (x.opts[o.dataset.k] === x.ans) o.classList.add('right'); });
        if (!x.ok) b.classList.add('wrong');
        $('#fb').innerHTML = (x.ok ? '✔ सही! Correct.' : `✘ सही उत्तर: <b ${x.sa ? 'lang="sa"' : ''}>${esc(x.ans)}</b>`) +
          ` <a href="#/${x.v.label}" target="_blank">Open shloka</a> <button type="button" class="btn solid" id="nextq">${i + 1 < qs.length ? 'Next →' : 'See score'}</button>`;
        $('#nextq').addEventListener('click', () => { i++; show(); });
        $('#nextq').focus();
      }));
    };
    show();
  }

  /* ---------- saved: bookmarks and notes ---------- */
  function renderSaved() {
    document.title = 'Saved · याज्ञवल्क्यस्मृतिः';
    const all = BM.all();
    const items = Object.entries(all).map(([id, r]) => ({ id, r, i: byId.get(id) })).filter(x => x.i !== undefined).sort((a, b) => a.i - b.i);
    view.innerHTML = `<section class="block"><h1>★ <span lang="hi">बुकमार्क एवं टिप्पणियाँ</span> <span class="en">Bookmarks and notes</span></h1>
      <p>Saved only in this browser on this device. Use Export to keep a copy or move it to another device.</p>
      <div class="actions"><button type="button" id="exp">Export (.json)</button>
        <label class="filebtn">Import (.json) <input type="file" id="imp" accept="application/json,.json"></label>
        <span id="impStatus" class="prov" aria-live="polite"></span></div>
      ${items.length ? items.map(({ id, r, i }) => { const v = DATA.verses[i]; return `<div class="hit saved"><a href="#/${v.label}"><span class="ref">${esc(v.label)}</span> · <span lang="sa">${esc(v.pk_nama)}</span>
        <div class="txt" lang="sa">${esc(v.mulam)}</div></a>${r.note ? `<p class="note">✎ ${esc(r.note)}</p>` : ''}
        <button type="button" class="rm" data-id="${esc(id)}">Remove</button></div>`; }).join('')
        : '<p class="state">No bookmarks yet. Open a shloka and press ☆ next to its number, or write a note at the bottom of the page.</p>'}</section>`;
    view.querySelectorAll('.rm').forEach(b => b.addEventListener('click', () => { BM.set(b.dataset.id, null); renderSaved(); }));
    $('#exp').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ app: 'yajnavalkya-smriti', exported: new Date().toISOString(), bookmarks: BM.all() }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'yajnavalkya-bookmarks.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#imp').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        const d = JSON.parse(t), inc = d.bookmarks || {};
        const merged = Object.assign(BM.all(), Object.fromEntries(Object.entries(inc).filter(([k]) => byId.has(k))));
        $('#impStatus').textContent = BM.save(merged) ? `Imported ${Object.keys(inc).length} bookmarks.` : 'This browser does not allow saving.';
        setTimeout(renderSaved, 600);
      }).catch(() => { $('#impStatus').textContent = 'That file could not be read.'; });
    });
  }
})();
