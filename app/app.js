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
  function sec(num, hi, en, body) {
    return `<section class="sec" aria-labelledby="s${num}"><h3 id="s${num}"><span class="num">${num}</span> <span lang="sa">${hi}</span> <span class="en">${en}</span></h3><div class="body">${body}</div></section>`;
  }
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
             ['Explanation', filled(v => v.expl), 'Ravi Sharma'],
             ['Validation & documentation', '', 'G. Naveen Chary']]
            .map(r => `<tr><td>${r[0]}</td><td>${r[1] === '' ? '—' : `<span class="bar" style="--p:${(100 * r[1] / n).toFixed(1)}%"></span> ${r[1]} / ${n}`}</td><td>${r[2]}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="prov">The topic of each shloka is first assigned from its prakaraṇa and is refined verse by verse during Subject Classification.</p>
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

    h += sec(1, 'मूलश्लोकः', 'Sanskrit text', sa(lines(v.mulam), lines(v.iast), 'mula'));
    h += sec(2, 'पदच्छेदः', 'Word split', `<div class="split">${v.padas.map(p =>
      state.script === 'deva' ? `<span lang="sa">${esc(p[0])}</span>` : state.script === 'iast' ? `<span lang="sa-Latn"><i>${esc(p[1])}</i></span>`
        : `<span><span lang="sa">${esc(p[0])}</span><small lang="sa-Latn">${esc(p[1])}</small></span>`).join('')}</div>`);
    h += sec(3, 'अन्वयः', 'Prose order', v.anvaya
      ? sa(supplied(v.anvaya), supplied(v.anvaya_iast), 'anv') + `<p class="prov">Words in ( ) are supplied to complete the sense; they are not in the shloka.</p>`
      : pending('The anvaya'));
    h += sec(4, 'पदार्थः', 'Word-by-word meaning', v.padartha.length
      ? `<div class="tablewrap"><table><thead><tr><th scope="col">पदम्</th><th scope="col">अर्थः</th></tr></thead><tbody>${v.padartha.map(p => `<tr><td class="w" lang="sa">${esc(p[0])}</td><td lang="hi">${esc(p[1])}</td></tr>`).join('')}</tbody></table></div>`
      : pending('Word-by-word meanings (padārtha)', 'Meaning & Translation'));
    h += sec(5, 'हिन्दी अर्थः', 'Hindi meaning', v.hi ? `<p lang="hi" class="hi">${esc(v.hi)}</p>` : pending('The Hindi meaning', 'Meaning & Translation'));
    h += sec(6, 'आङ्ग्लार्थः', 'English meaning', v.en ? `<p>${esc(v.en)}</p>` : pending('The English meaning', 'Meaning & Translation'));
    h += sec(7, 'विषयः व्याख्या च', 'Topic and explanation',
      `<p><a class="chip" href="#/topic/${esc(v.topic)}">${esc(topicName(v.topic))}</a> <span class="en">${esc(v.subject)}</span></p>` +
      (v.expl ? `<p>${esc(v.expl)}</p>` : pending('A short explanation')) +
      (v.xref.length ? `<p>See also: ${v.xref.map(r => `<a href="#/${esc(r)}">${esc(r)}</a>`).join(', ')}</p>` : ''));

    const issue = `${REPO}/issues/new?title=${encodeURIComponent(`Shloka ${v.label} (${v.id})`)}&body=${encodeURIComponent(`Shloka: ${v.label} (${v.id})\nWhich part (मूलश्लोकः, पदच्छेदः, अन्वयः, पदार्थः, meaning, topic):\n\nWhat should be corrected:\n`)}`;
    h += `<div class="actions"><button type="button" id="copyCite">Copy reference &amp; link</button>
      <a href="${issue}" target="_blank" rel="noopener">Suggest a correction</a></div>`;
    view.innerHTML = h;
    $('#copyCite').addEventListener('click', ev => {
      const text = `Yājñavalkya Smṛti ${v.label} — ${location.href.split('#')[0]}#/id/${v.id}`;
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
        .then(() => { ev.target.textContent = 'Copied ✓'; }).catch(() => window.prompt('Copy this reference:', text));
    });
    syncNav(v);
  }
  document.addEventListener('keydown', e => {
    if (current < 0 || e.target.matches('input, textarea, select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' && current > 0) location.hash = '#/' + DATA.verses[current - 1].label;
    if (e.key === 'ArrowRight' && current < DATA.verses.length - 1) location.hash = '#/' + DATA.verses[current + 1].label;
  });

  /* ---------- search ---------- */
  const foldRom = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '');
  const devaKey = s => s.normalize('NFC').replace(/[।॥|\-—–“”‘’"()[\],;:.!?=]/g, ' ').replace(/[ंँ]/g, 'म्').replace(/\s+/g, ' ').trim();
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#q').value.trim(); if (!q) return;
    location.hash = byLabel.has(q) ? '#/' + q : '#/search/' + encodeURIComponent(q);
  });
  function renderResults(q, aF, tF, scope) {
    document.title = `Search: ${q} · याज्ञवल्क्यस्मृतिः`;
    const deva = isDeva(q), key = deva ? devaKey(q) : foldRom(q), low = q.toLowerCase();
    // an English word that names a topic also matches that topic
    const topicHit = !deva && DATA.topics.find(t => t.name.toLowerCase().includes(low) || t.key === low);
    const hits = DATA.verses.filter(v => {
      if (aF && String(v.a) !== aF) return false;
      if (tF && v.topic !== tF) return false;
      if (scope === 'mulam') return (deva ? devaKey(v.mulam) : foldRom(v.iast)).includes(key);
      if (scope === 'words') return v.padas.some(p => (deva ? devaKey(p[0]) : foldRom(p[1])) === key);
      if (scope === 'meaning') return v.k_mean.includes(low);
      return (deva ? v.k_deva : v.k_rom).includes(key) || v.k_mean.includes(low) || (topicHit && v.topic === topicHit.key);
    });
    const opt = (val, label, cur) => `<option value="${val}" ${val === cur ? 'selected' : ''}>${esc(label)}</option>`;
    const chs = [...new Map(DATA.verses.map(v => [String(v.a), v.adh_nama])).entries()];
    let h = `<section class="block"><h1>${hits.length} result${hits.length === 1 ? '' : 's'} for “<span ${deva ? 'lang="sa"' : ''}>${esc(q)}</span>”</h1>
      <form class="filters" id="filt">
        <label>Chapter <select name="a">${opt('', 'All', aF)}${chs.map(([a, n]) => opt(a, a + '. ' + n, aF)).join('')}</select></label>
        <label>Topic <select name="t">${opt('', 'All', tF)}${DATA.topics.map(t => opt(t.key, t.name, tF)).join('')}</select></label>
        <label>Search in <select name="in">${opt('all', 'Everything', scope)}${opt('mulam', 'Sanskrit text', scope)}${opt('words', 'Exact word (padaccheda)', scope)}${opt('meaning', 'Meanings and explanations', scope)}</select></label>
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
    const key = foldRom(q), chars = [...text]; let folded = '', map = [];
    chars.forEach((ch, idx) => { for (const c of foldRom(ch)) { folded += c; map.push(idx); } });
    const at = key ? folded.indexOf(key) : -1;
    if (at < 0) return esc(text);
    const s = map[at], e = map[at + key.length - 1] + 1;
    return esc(chars.slice(0, s).join('')) + '<mark>' + esc(chars.slice(s, e).join('')) + '</mark>' + esc(chars.slice(e).join(''));
  }
})();
