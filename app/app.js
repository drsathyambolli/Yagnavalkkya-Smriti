/* याज्ञवल्क्यस्मृतिः — reading site.
   Static. Data: data/verses.json, built by scripts/build_app.py from data/Yajnavalkya_Smriti.xml.
   Sanskrit is stored in Devanagari and can be shown in other scripts (लिपिः); explanations in हिन्दी, English and తెలుగు.
   Sūtra panel data: data/sutras.json, built by scripts/build_sutras.py. */
(function () {
  'use strict';
  const REPO = 'https://github.com/drsathyambolli/Yagnavalkkya-Smriti';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ys.' + k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ys.' + k, v); return true; } catch (e) { return false; } }
  };
  const DIG = '०१२३४५६७८९';
  const dn = x => String(x).replace(/[0-9]/g, d => DIG[d]);            // Devanagari numerals
  const LANGS = { hi: 'हिन्दी', en: 'English', te: 'తెలుగు' };

  /* ---------- project content (from the project proposal) ---------- */
  const ANUBANDHA = [
    ['अधिकारी', 'संस्कृतच्छात्राः, शोधार्थिनः, अध्यापकाः, धर्मशास्त्रजिज्ञासवः च सामान्यपाठकाः ।', 'Sanskrit students, researchers, teachers and general readers.'],
    ['विषयः', 'एक्स.एम्.एल्. तन्त्रज्ञानेन धर्मशास्त्रग्रन्थानां सुव्यवस्थितं वर्गीकरणं, पदच्छेदः, अर्थप्रकाशनं च ।', 'XML encoding, word segmentation and thematic classification of the text.'],
    ['सम्बन्धः', 'प्रतिपाद्य-प्रतिपादक-भावः — संस्कृतवाङ्मयस्य आधुनिकसङ्गणकशास्त्रेण सह समन्वयः ।', 'The link between the classical content and its digital encoding.'],
    ['प्रयोजनम्', 'धर्मशास्त्रग्रन्थानां सुगमता, शीघ्रान्वेषणम्, सरलतया ज्ञानप्राप्तिः, डिजिटल-संरक्षणं च ।', 'Easy study, fast retrieval, teaching and long-term preservation.']
  ];

  let DATA = null, byLabel = new Map(), byId = new Map(), topicByKey = new Map(), GROUPS = [], current = -1;
  const view = $('#view'), statusEl = $('#status');
  const pref = {
    lang: store.get('lang', 'hi'), theme: store.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'),
    fs: Number(store.get('fs', '17')), gtab: store.get('gtab', 'rupa'), lipi: store.get('lipi', 'deva')
  };

  /* ---------- settings ---------- */
  function applyPrefs() {
    document.documentElement.dataset.theme = pref.theme;
    document.documentElement.style.setProperty('--fs', pref.fs + 'px');
    $$('#settings [data-lang]').forEach(b => b.setAttribute('aria-checked', b.dataset.lang === pref.lang));
    $$('#settings [data-theme]').forEach(b => b.setAttribute('aria-checked', b.dataset.theme === pref.theme));
    $$('#settings [data-lipi]').forEach(b => b.setAttribute('aria-checked', b.dataset.lipi === pref.lipi));
  }
  applyPrefs();
  $('#setBtn').addEventListener('click', () => {
    const s = $('#settings'); s.hidden = !s.hidden; $('#setBtn').setAttribute('aria-expanded', !s.hidden);
  });
  $('#settings').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lang) { pref.lang = b.dataset.lang; store.set('lang', pref.lang); }
    if (b.dataset.theme) { pref.theme = b.dataset.theme; store.set('theme', pref.theme); }
    if (b.dataset.lipi) { pref.lipi = b.dataset.lipi; store.set('lipi', pref.lipi); }
    if (b.id === 'fMinus') pref.fs = Math.max(14, pref.fs - 1);
    if (b.id === 'fPlus') pref.fs = Math.min(24, pref.fs + 1);
    store.set('fs', pref.fs); applyPrefs();
    if ((b.dataset.lang || b.dataset.lipi) && DATA) route();
  });
  $('#menuBtn').addEventListener('click', () => {
    const n = $('#mainnav'), open = !n.classList.contains('open');
    n.classList.toggle('open', open); $('#menuBtn').setAttribute('aria-expanded', open);
  });
  $('#mainnav').addEventListener('click', e => { if (e.target.closest('a')) { $('#mainnav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); } });

  /* ---------- load ---------- */
  fetch('data/verses.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => {
      DATA = d;
      d.verses.forEach((v, i) => { byLabel.set(v.label, i); byId.set(v.id, i); });
      d.topics.forEach(t => topicByKey.set(t.key, t));
      GROUPS = groups();
      statusEl.remove();
      route();
    })
    .catch(() => {
      statusEl.innerHTML = navigator.onLine === false
        ? 'अन्तर्जालसम्पर्कः नास्ति । You appear to be offline.'
        : 'ग्रन्थः आनेतुं न शक्यते । If you opened index.html from disk, run <code>python -m http.server -d app</code> and open <code>http://localhost:8000</code>.';
    });

  function groups() {
    const out = [];
    DATA.verses.forEach((v, i) => {
      let a = out.find(g => g.a === v.a);
      if (!a) out.push(a = { a: v.a, nama: v.adh_nama, pks: [], vs: [] });
      let p = a.pks.find(x => x.pk === v.pk);
      if (!p) a.pks.push(p = { a: v.a, pk: v.pk, nama: v.pk_nama, subject: v.subject, vs: [] });
      p.vs.push(i); a.vs.push(i);
    });
    return out;
  }
  const pkOf = v => GROUPS.find(g => g.a === v.a).pks.find(p => p.pk === v.pk);

  /* ---------- routing ---------- */
  window.addEventListener('hashchange', () => route(true));
  function route(scroll) {
    if (!DATA) return;
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    let [path, qs] = h.split('?'); const P = new URLSearchParams(qs || '');
    const OLD = { topics: 'vishayah', glossary: 'koshah', quiz: 'prashnah', saved: 'sangrahah', team: 'parichayah', references: 'parichayah', home: '' };
    if (path in OLD) path = OLD[path];
    if (path.startsWith('topic/')) path = 'vishayah/' + path.slice(6);
    if (path.startsWith('search/')) path = 'anveshanam/' + path.slice(7);
    let tab = '';
    current = -1;
    if (!path) { tab = 'home'; renderHome(); }
    else if (path === 'granthah' || path.startsWith('adhyayah/')) { tab = 'granthah'; renderGranthah(Number(path.split('/')[1]) || 1); }
    else if (path === 'vishayah') { tab = 'vishayah'; renderTopics(); }
    else if (path.startsWith('vishayah/')) { tab = 'vishayah'; renderTopic(path.slice(9)); }
    else if (path === 'koshah') { tab = 'koshah'; renderGlossary(); }
    else if (path === 'prashnah') { tab = 'prashnah'; renderQuizStart(P.get('scope')); }
    else if (path === 'sangrahah') { tab = 'sangrahah'; renderSaved(); }
    else if (path.startsWith('parichayah')) { tab = 'parichayah'; renderAbout(); }
    else if (path.startsWith('anveshanam/')) { renderResults(path.slice(11), P.get('a') || '', P.get('t') || '', P.get('in') || 'all'); }
    else {
      let i = byLabel.get(path);
      if (path.startsWith('id/')) i = byId.get(path.slice(3));
      if (i === undefined) view.innerHTML = `<div class="card"><p>श्लोकः “${esc(path)}” न लब्धः । <a href="#/1.1">१.१ इति श्लोकं गच्छतु</a></p></div>`;
      else { tab = 'granthah'; renderVerse(i); }
    }
    $$('#mainnav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab));
    if (scroll) { window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
  }

  /* ---------- helpers ---------- */
  const isDeva = s => /[ऀ-ॿ]/.test(s);
  const lines = s => s.split(/(?<=[।॥|])\s*/).filter(Boolean).map(x => `<span class="ln">${x}</span>`).join('');
  const firstHalf = v => v.mulam.split(/[।|]/)[0];
  const meaningIn = (v, l) => l === 'te' ? v.te : l === 'en' ? v.en : v.hi;
  const explIn = (v, l) => l === 'te' ? v.expl_te : l === 'en' ? v.expl_en : v.expl;
  const anyMeaning = v => meaningIn(v, pref.lang) || v.hi || v.en || '';
  const supplied = s => esc(s).replace(/\(([^)]*)\)/g, '<span class="supplied" title="अध्याहृतम् — not in the verse">($1)</span>');
  const topicName = k => (topicByKey.get(k) || {}).name || k;
  const ornH = (sa, extra = '') => `<div class="orn-h"><span class="flower" aria-hidden="true">✿</span><h2>${sa}</h2><span class="flower" aria-hidden="true">✿</span></div>${extra}`;
  const blockT = (k, title, extra = '') => `<div class="block-t"><span class="k" aria-hidden="true">${k}</span><h2>${title}</h2>${extra}</div>`;
  const vrow = (v, html, mean) => `<li><a class="vrow" href="#/${esc(v.label)}"><span><span class="badge">${dn(esc(v.label))}</span></span>
    <span><span class="t" lang="sa">${html}</span>${mean ? `<span class="m" lang="${mean.l}">${esc(mean.t)}</span>` : ''}</span></a></li>`;
  const rowMean = v => { const l = meaningIn(v, pref.lang) ? pref.lang : (v.hi ? 'hi' : 'en'); const t = meaningIn(v, l); return t ? { l, t: t.length > 150 ? t.slice(0, 148) + '…' : t } : null; };
  const BM = {
    all() { try { return JSON.parse(localStorage.getItem('ys.bm') || '{}'); } catch (e) { return {}; } },
    save(o) { try { localStorage.setItem('ys.bm', JSON.stringify(o)); return true; } catch (e) { return false; } },
    get(id) { return this.all()[id]; },
    set(id, rec) { const o = this.all(); if (rec) o[id] = rec; else delete o[id]; return this.save(o); }
  };
  const done = (idx, k) => idx.filter(i => k(DATA.verses[i])).length;

  /* ---------- लिपिः: show Sanskrit in another script (display only; data stays Devanagari) ---------- */
  const OFFSET = { te: 0x300, kn: 0x380, ml: 0x400, gu: 0x180 };   // Brahmic blocks parallel to Devanagari
  const IV = { 'अ': 'a', 'आ': 'ā', 'इ': 'i', 'ई': 'ī', 'उ': 'u', 'ऊ': 'ū', 'ऋ': 'ṛ', 'ॠ': 'ṝ', 'ऌ': 'ḷ', 'ॡ': 'ḹ', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au' };
  const MV = { 'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ', 'ॢ': 'ḷ', 'ॣ': 'ḹ', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au' };
  const CO = { 'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ṅ', 'च': 'c', 'छ': 'ch', 'ज': 'j', 'झ': 'jh', 'ञ': 'ñ', 'ट': 'ṭ', 'ठ': 'ṭh', 'ड': 'ḍ', 'ढ': 'ḍh', 'ण': 'ṇ',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'ś', 'ष': 'ṣ', 'स': 's', 'ह': 'h', 'ळ': 'ḷ' };
  const SG = { 'ं': 'ṃ', 'ः': 'ḥ', 'ँ': 'm̐', 'ऽ': "'", '।': '|', '॥': '||', 'ॐ': 'oṃ', '॰': '.' };
  function devaToIAST(t) {
    let o = '';
    for (let i = 0; i < t.length; i++) {
      const c = t[i], n = t[i + 1];
      if (CO[c] !== undefined) { o += CO[c]; if (n === '्') i++; else if (MV[n] !== undefined) { o += MV[n]; i++; } else o += 'a'; }
      else if (IV[c] !== undefined) o += IV[c];
      else if (SG[c] !== undefined) o += SG[c];
      else if (c >= '०' && c <= '९') o += DIG.indexOf(c);
      else if (c !== '़') o += c;
    }
    return o;
  }
  function devaTo(t, lipi) {
    if (lipi === 'iast') return devaToIAST(t);
    const off = OFFSET[lipi]; if (!off) return t;
    return t.replace(/ॐ/g, lipi === 'gu' ? 'ॐ' : 'ओं').replace(/[\u0901-\u0963\u0966-\u096F]/g, c => {
      if (/[ऑॉ॒॑]/.test(c)) return c;   // no equivalent in these scripts
      return String.fromCharCode(c.charCodeAt(0) + off);
    });
  }
  function lipiFix(root) {   // convert Sanskrit text nodes (lang="sa" by inheritance) below root
    if (pref.lipi === 'deva' || !root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.parentElement;
      if (!/[\u0900-\u097F]/.test(n.nodeValue) || el.closest('textarea, script, [data-deva]')) continue;
      const l = el.closest('[lang]'); if (l && l.getAttribute('lang') === 'sa') n.nodeValue = devaTo(n.nodeValue, pref.lipi);
    }
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => lipiFix(n.nodeType === 1 ? n : n.parentElement)))).observe(view, { childList: true, subtree: true });

  /* ---------- सूत्रविवरणम्: sūtra detail panel ---------- */
  let SUTRAS = null;
  const toAscii = n => n.replace(/[०-९]/g, d => DIG.indexOf(d));
  // "कर्मणि द्वितीया (२.३.२)" -> sūtra number becomes a button that opens the panel
  const sutLink = t => esc(t).replace(/\(([०-९0-9]+\.[०-९0-9]+\.[०-९0-9]+)\)/g, (m, n) =>
    `(<button type="button" class="sutra-link" data-sutra="${toAscii(n)}" aria-haspopup="dialog" title="सूत्रविवरणम्">${n}</button>)`);
  const vib = (v, n) => v === '0' ? 'अव्ययम्' : `${dn(v)}/${dn(n)}`;
  const tika = t => esc(t).replace(/&lt;&lt;(.*?)&gt;&gt;/g, '«$1»').replace(/\[\[(.*?)\]\]/g, '($1)').split(/\n\s*\n/).map(p => `<p>${p}</p>`).join('');
  const sref = ([w, n]) => `<span class="sd-ref"><span>${esc(w)}</span> <small>(${(SUTRAS[n] ? `<button type="button" class="sutra-link" data-sutra="${n}">${dn(n)}</button>` : dn(n))})</small></span>`;
  async function openSutra(n) {
    const dlg = $('#sutraDlg'), body = $('#sutraBody');
    try { if (!SUTRAS) SUTRAS = (await fetch('data/sutras.json').then(r => { if (!r.ok) throw r.status; return r.json(); })).sutras; }
    catch (e) { body.innerHTML = '<p>सूत्रदत्तांशः न लब्धः (data/sutras.json).</p>'; if (!dlg.open) dlg.showModal(); return; }
    const x = SUTRAS[n];
    body.innerHTML = !x ? `<p>सूत्रम् ${dn(n)} — विवरणं न लब्धम् ।</p>` : `
      <div class="sd-top"><span class="sd-no">${dn(n)}</span><span class="sd-tag">${esc(x.t)}${x.tn ? ' · ' + esc(x.tn) : ''}</span></div>
      <h2 id="sutraTitle" class="sd-s">${esc(x.s)}</h2>
      ${pref.lipi === 'iast' ? '' : `<p class="sd-iast" lang="sa-Latn">${esc(devaToIAST(x.s))}</p>`}
      <div class="sd-pc">${x.pc.map(([w, v, c]) => `<span class="sd-chip">${esc(w)} <small>${vib(v, c)}</small></span>`).join('')}</div>
      ${x.ss ? `<p class="sd-row"><b>सम्पूर्णसूत्रम्</b> ${esc(x.ss)}</p>` : ''}
      ${x.an.length ? `<p class="sd-row"><b>अनुवृत्तिः</b> ${x.an.map(sref).join(' · ')}</p>` : ''}
      ${x.ad.length ? `<p class="sd-row"><b>अधिकारः</b> ${x.ad.map(sref).join(' · ')}</p>` : ''}
      ${x.en ? `<div class="sd-mean"><p lang="en">${esc(x.en)}</p><small lang="en">SŪTRĀRTHA (ENGLISH)</small></div>` : ''}
      ${x.ka ? `<details class="sd-fold"><summary>काशिकावृत्तिः</summary>${tika(x.ka)}</details>` : ''}
      ${x.sk ? `<details class="sd-fold"><summary>सिद्धान्तकौमुदी</summary>${tika(x.sk)}</details>` : ''}
      <p class="sd-src" lang="en">Sūtra text and commentaries: <a href="https://ashtadhyayi.com/sutraani/${n.replace(/\./g, '/')}" target="_blank" rel="noopener">ashtadhyayi.com</a></p>`;
    lipiFix(body);
    if (!dlg.open) dlg.showModal();
    body.scrollTop = 0;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.sutra-link'); if (b) { openSutra(b.dataset.sutra); return; }
    const d = $('#sutraDlg');
    if (e.target.closest('[data-close]') || e.target === d) d.close();
  });

  /* ---------- मुखपृष्ठम् ---------- */
  function renderHome() {
    document.title = 'याज्ञवल्क्यस्मृतिः';
    const V = DATA.verses, n = V.length;
    const today = new Date(); const seed = today.getFullYear() * 1000 + today.getMonth() * 40 + today.getDate();
    const ready = V.map((v, i) => i).filter(i => V[i].hi);
    const dv = V[ready[seed % ready.length]];
    const pkCount = GROUPS.reduce((s, g) => s + g.pks.length, 0);
    view.innerHTML = `
      <section class="hero">
        <p class="shrih">॥ श्रीः ॥</p>
        <h1>याज्ञवल्क्यस्मृतिः</h1>
        <p class="sub">मूलम् · पदच्छेदः · अन्वयः · व्याख्या (हिन्दी · <span lang="en">English</span> · <span lang="te">తెలుగు</span>) · व्याकरणविश्लेषणम्</p>
        <div class="verse-frame" style="max-width:40rem;margin:1rem auto 1.2rem"><div class="mula" lang="sa">${lines(esc(V[0].mulam))}</div><a class="verse-no" href="#/1.1">— १.१</a></div>
        <form class="bigsearch" id="bigSearch" role="search"><label for="bq" class="sr">अन्वेषणम्</label>
          <input id="bq" type="search" placeholder="पदं, विषयं, श्लोकसंख्यां वा अन्विष्यताम्…" autocomplete="off" spellcheck="false"><button type="submit">अन्विष्यताम्</button></form>
        <p class="hint">देवनागरी · IAST · Harvard-Kyoto · ITRANS · हिन्दी · <span lang="en">English</span> · <span lang="te">తెలుగు</span> — यथा <i>धर्म</i>, <i>dharma</i>, <i>zrAddha</i>, <i lang="en">gift</i>, <i>2.1</i></p>
        <div class="stats">
          <div><b>${dn(GROUPS.length)}</b><span>अध्यायाः</span></div><div><b>${dn(pkCount)}</b><span>प्रकरणानि</span></div>
          <div><b>${dn(n)}</b><span>श्लोकाः</span></div><div><b>${dn(DATA.topics.length)}</b><span>विषयाः</span></div>
        </div>
      </section>

      ${ornH('अध्यायाः')}
      <div class="adh-cards">${GROUPS.map(g => {
        const d = done(g.vs, v => v.hi), pct = (100 * d / g.vs.length).toFixed(0);
        return `<a class="adh-card" href="#/adhyayah/${g.a}"><span class="no" aria-hidden="true">${dn(g.a)}</span><h3>${esc(g.nama)}</h3>
          <p>${dn(g.pks.length)} प्रकरणानि · ${dn(g.vs.length)} श्लोकाः</p>
          <div class="prog" role="img" aria-label="${d} / ${g.vs.length}"><i style="width:${pct}%"></i></div>
          <p class="prog-l">व्याख्यातम् — ${dn(d)} / ${dn(g.vs.length)}</p></a>`;
      }).join('')}</div>

      ${ornH('अद्यतनः श्लोकः')}
      <div class="card dina">
        <div class="verse-frame"><div class="mula" lang="sa">${lines(esc(dv.mulam))}</div><a class="verse-no" href="#/${esc(dv.label)}">— ${dn(esc(dv.label))}</a></div>
        ${langTabs(dv, 'dina', true)}
        <p style="text-align:center;margin:.6rem 0 0"><a class="btn solid" href="#/${esc(dv.label)}">सम्पूर्णं विश्लेषणं पश्यतु →</a></p>
      </div>

      ${ornH('प्रकरणसूची')}
      ${GROUPS.map(g => `<h3 style="margin-top:1.2rem">${dn(g.a)}. ${esc(g.nama)}</h3><div class="pk-grid">${g.pks.map(p => {
        const f = DATA.verses[p.vs[0]], l = DATA.verses[p.vs[p.vs.length - 1]];
        return `<a class="pk-tile" href="#/${esc(f.label)}"><b>${esc(p.nama)}</b><span>${dn(f.label)}–${dn(l.n)}</span></a>`;
      }).join('')}</div>`).join('')}

      ${ornH('विषयाः')}${topicTiles()}
      <p class="muted" style="text-align:center;margin-top:2rem">PGDSCL धर्मशास्त्र-परियोजना · <a href="#/parichayah">परिचयः</a></p>`;
    bindLangTabs(view);
    $('#bigSearch').addEventListener('submit', e => { e.preventDefault(); go($('#bq').value); });
  }
  const topicTiles = () => `<div class="tiles">${DATA.topics.map(t => `<a class="tile" href="#/vishayah/${t.key}"><b>${esc(t.sa || t.name)}</b><span lang="en">${esc(t.name)}</span> · <span>${dn(t.count)} श्लोकाः</span></a>`).join('')}</div>`;

  /* ---------- ग्रन्थः (index of one adhyāya) ---------- */
  function renderGranthah(a) {
    const g = GROUPS.find(x => x.a === a) || GROUPS[0];
    document.title = `${g.nama} · याज्ञवल्क्यस्मृतिः`;
    view.innerHTML = `<div class="adh-tabs">${GROUPS.map(x => `<a href="#/adhyayah/${x.a}" ${x.a === g.a ? 'aria-current="page"' : ''}>${dn(x.a)}. ${esc(x.nama)}</a>`).join('')}</div>
      ${g.pks.map(p => `<section class="pk-sec" id="pk-${p.pk}"><header><h2>${dn(p.pk)}. ${esc(p.nama)}</h2><span class="muted" lang="en">${esc(p.subject)}</span>
        <span class="muted">· ${dn(p.vs.length)} श्लोकाः</span></header>
        <ol class="vrows">${p.vs.map(i => { const v = DATA.verses[i]; return vrow(v, esc(firstHalf(v)) + ' ।', rowMean(v)); }).join('')}</ol></section>`).join('')}`;
  }

  /* ---------- श्लोकः ---------- */
  function renderVerse(i) {
    current = i;
    const v = DATA.verses[i], prev = DATA.verses[i - 1], next = DATA.verses[i + 1], p = pkOf(v);
    document.title = `${dn(v.label)} · याज्ञवल्क्यस्मृतिः`;
    const bm = BM.get(v.id);
    const side = `<aside class="side" aria-label="प्रकरणस्य श्लोकाः"><div class="side-h">
        <label for="pkSel" class="sr">प्रकरणम्</label>
        <select id="pkSel">${GROUPS.map(g => `<optgroup label="${dn(g.a)}. ${esc(g.nama)}">${g.pks.map(x =>
          `<option value="${esc(DATA.verses[x.vs[0]].label)}" ${x === p ? 'selected' : ''}>${dn(x.pk)}. ${esc(x.nama)}</option>`).join('')}</optgroup>`).join('')}</select>
        <p class="muted" lang="en">${esc(p.subject)}</p></div>
      <ol>${p.vs.map(k => { const x = DATA.verses[k]; return `<li><a href="#/${esc(x.label)}" ${k === i ? 'aria-current="page"' : ''}><span class="n">${dn(esc(x.label))}</span><span lang="sa">${esc(firstHalf(x))}</span></a></li>`; }).join('')}</ol></aside>`;

    const chandas = v.chandas ? `<a class="chip" href="#cchandas" title="छन्दः">छन्दः — ${esc(v.chandas.name)}${v.chandas.type ? ' (' + esc(v.chandas.type.split(',')[0]) + ')' : ''}</a>` : '';
    let h = `<div class="crumbs"><a href="#/adhyayah/${v.a}">${dn(v.a)}. ${esc(v.adh_nama)}</a> › <a href="#/adhyayah/${v.a}" data-pk="${v.pk}">${esc(v.pk_nama)}</a></div>
      <div class="vhead"><h1>श्लोकः ${dn(esc(v.label))}</h1>
        <button type="button" class="star" id="star" aria-pressed="${bm ? 'true' : 'false'}" title="संग्रहे योजयतु">${bm ? '★' : '☆'}<span class="sr"> संग्रहः</span></button>
        <span class="spacer"></span>
        <nav class="pager" aria-label="पूर्वः उत्तरः">
          <a href="#/${prev ? esc(prev.label) : ''}" ${prev ? '' : 'aria-disabled="true" tabindex="-1"'} rel="prev">‹ ${prev ? dn(esc(prev.label)) : ''}<span class="sr"> पूर्वः श्लोकः</span></a>
          <a href="#/${next ? esc(next.label) : ''}" ${next ? '' : 'aria-disabled="true" tabindex="-1"'} rel="next">${next ? dn(esc(next.label)) : ''} ›<span class="sr"> उत्तरः श्लोकः</span></a>
        </nav></div>

      <div class="verse-frame"><div class="mula" lang="sa">${lines(esc(v.mulam))}</div><span class="verse-no">॥ ${dn(esc(v.label))} ॥</span>
        <div class="chips">${chandas}<a class="chip" href="#/vishayah/${esc(v.topic)}">विषयः — ${esc(topicSa(v.topic))}</a></div></div>

      <section class="card">${blockT('१', 'पदच्छेदः')}
        <div class="pada-row" lang="sa">${v.padas.map(x => `<span class="pada">${esc(x[0])}</span>`).join('')}</div></section>

      <section class="card">${blockT('२', 'अन्वयः')}
        ${v.anvaya ? `<p class="anvaya" lang="sa">${supplied(v.anvaya)}</p><p class="muted">( ) — अध्याहृतानि पदानि (श्लोके न सन्ति)</p>` : '<p class="soon">अन्वयः शीघ्रम् उपलप्स्यते ।</p>'}</section>

      <section class="card">${blockT('३', 'अर्थः व्याख्या च')}${langTabs(v, 'main', false)}</section>

      <section class="card" id="vyakarana">${blockT('४', 'व्याकरणविश्लेषणम्')}${grammarTabs(v)}</section>

      <details class="card fold"><summary>${blockT('५', 'टीकाः भाष्याणि च')}</summary>${tikaBlock(v)}</details>

      <section class="card">${blockT('६', 'मम टिप्पणी', '<span class="muted">— अस्मिन् ब्राउज़रे एव रक्ष्यते</span>')}
        <label for="note" class="sr">टिप्पणी</label>
        <textarea id="note" rows="3" placeholder="अत्र स्वटिप्पणीं लिखतु… / Write a note…">${esc(bm ? bm.note : '')}</textarea>
        <p class="muted" id="noteStatus" aria-live="polite"></p>
        <div class="acts"><button type="button" class="btn" id="copyCite">⧉ सन्दर्भं प्रतिलिखतु</button>
          <a class="btn" href="#/prashnah?scope=pk:${v.a}.${v.pk}">? अस्य प्रकरणस्य प्रश्नोत्तरी</a>
          <a class="btn" href="${issueUrl(v)}" target="_blank" rel="noopener">✎ संशोधनं सूचयतु</a></div></section>

      <nav class="bottom-nav" aria-label="पूर्वः उत्तरः">
        ${prev ? `<a href="#/${esc(prev.label)}"><span class="dir">‹ पूर्वः — ${dn(esc(prev.label))}</span><span class="first" lang="sa">${esc(firstHalf(prev))}</span></a>` : '<span></span>'}
        ${next ? `<a class="nx" href="#/${esc(next.label)}"><span class="dir">उत्तरः — ${dn(esc(next.label))} ›</span><span class="first" lang="sa">${esc(firstHalf(next))}</span></a>` : ''}
      </nav>`;
    view.innerHTML = `<div class="reader">${side}<div>${h}</div></div>`;
    const cur = $('.side a[aria-current]'), sideEl = $('.side'); if (cur && sideEl.scrollHeight > sideEl.clientHeight) sideEl.scrollTop = cur.offsetTop - sideEl.clientHeight / 2;
    $('#pkSel').addEventListener('change', e => { location.hash = '#/' + e.target.value; });
    bindLangTabs(view); bindGrammarTabs();
    $('#copyCite').addEventListener('click', ev => {
      const text = `याज्ञवल्क्यस्मृतिः ${v.label} — ${location.href.split('#')[0]}#/id/${v.id}`;
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
        .then(() => { ev.target.textContent = '✓ प्रतिलिखितम्'; }).catch(() => window.prompt('Copy:', text));
    });
    const star = $('#star');
    star.addEventListener('click', () => {
      const on = !BM.get(v.id);
      const ok = BM.set(v.id, on ? { label: v.label, note: $('#note').value, t: Date.now() } : null);
      star.textContent = on ? '★' : '☆'; star.setAttribute('aria-pressed', on);
      $('#noteStatus').textContent = ok ? (on ? 'संग्रहे योजितम् ।' : 'संग्रहात् अपनीतम् ।') : 'अयं ब्राउज़रः रक्षितुं न शक्नोति ।';
    });
    let tmr;
    $('#note').addEventListener('input', e => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const note = e.target.value, curr = BM.get(v.id);
        const ok = (note || curr) ? BM.set(v.id, { label: v.label, note, t: Date.now() }) : true;
        if (note && !curr) { star.textContent = '★'; star.setAttribute('aria-pressed', 'true'); }
        $('#noteStatus').textContent = ok ? 'रक्षितम् ।' : 'अयं ब्राउज़रः रक्षितुं न शक्नोति ।';
      }, 400);
    });
  }
  const topicSa = k => { const t = topicByKey.get(k) || {}; return t.sa || t.name || k; };
  const issueUrl = v => `${REPO}/issues/new?title=${encodeURIComponent(`Shloka ${v.label} (${v.id})`)}&body=${encodeURIComponent(`Shloka: ${v.label} (${v.id})\nWhich part (मूलम्, पदच्छेदः, अन्वयः, अर्थः — हिन्दी/English/తెలుగు, व्याकरणम्):\n\nWhat should be corrected:\n`)}`;

  /* meaning + explanation in हिन्दी / English / తెలుగు */
  function langTabs(v, key, compact) {
    const id = l => `lp-${key}-${l}`;
    const panel = l => {
      const m = meaningIn(v, l), x = explIn(v, l);
      const head = { hi: ['अर्थ', 'व्याख्या', 'पदार्थ'], en: ['Meaning', 'Explanation'], te: ['అర్థం', 'వివరణ'] }[l];
      if (!m && !x) return l === 'te'
        ? `<p class="soon" lang="te">ఈ శ్లోకానికి తెలుగు అర్థం, వివరణ త్వరలో అందుబాటులోకి వస్తాయి. ప్రస్తుతం హిందీ లేదా ఆంగ్లంలో చదవండి.</p>`
        : `<p class="soon">${l === 'en' ? '<span lang="en">The English meaning will be added soon.</span>' : 'हिन्दी अर्थ शीघ्र उपलब्ध होगा।'}</p>`;
      let s = '';
      if (m) s += `<h3 lang="${l}">${head[0]}</h3><p class="meaning" lang="${l}">${esc(m)}</p>`;
      if (x) s += `<h3 lang="${l}">${head[1]}</h3><p lang="${l}">${esc(x)}</p>`;
      if (l === 'hi' && !compact && v.padartha.length) s += `<h3>पदार्थ</h3><div class="tablewrap"><table><thead><tr><th>पदम्</th><th>अर्थ</th></tr></thead><tbody>${v.padartha.map(p => `<tr><td class="w" lang="sa">${esc(p[0])}</td><td lang="hi">${esc(p[1])}</td></tr>`).join('')}</tbody></table></div>`;
      return s;
    };
    return `<div class="ltabs" role="tablist" aria-label="भाषा">${Object.entries(LANGS).map(([l, name]) =>
      `<button type="button" role="tab" id="t-${id(l)}" aria-controls="${id(l)}" aria-selected="${l === pref.lang}" data-l="${l}" lang="${l}" tabindex="${l === pref.lang ? 0 : -1}">${name}</button>`).join('')}</div>
      ${Object.keys(LANGS).map(l => `<div class="lpanel" role="tabpanel" id="${id(l)}" aria-labelledby="t-${id(l)}" ${l === pref.lang ? '' : 'hidden'}>${panel(l)}</div>`).join('')}`;
  }
  function bindLangTabs(root) {
    $$('.ltabs', root).forEach(bar => {
      if (bar.dataset.g) return;
      const pick = b => {
        $$('button', bar).forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
        if (b.dataset.l) { pref.lang = b.dataset.l; store.set('lang', pref.lang); applyPrefs(); }
        if (b.dataset.g) { pref.gtab = b.dataset.g; store.set('gtab', pref.gtab); }
      };
      bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b); });
      bar.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        const bs = $$('button', bar), k = bs.indexOf(document.activeElement); if (k < 0) return;
        const n = bs[(k + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); pick(n); e.stopPropagation(); e.preventDefault();
      });
    });
  }

  /* ---------- grammar tabs ---------- */
  const dash = x => x ? esc(x) : '<span class="na">—</span>';
  const GT = [['rupa', 'पदपरिचयः'], ['karaka', 'कारकम्'], ['sandhi', 'सन्धिः'], ['samasa', 'समासः'], ['sutra', 'सूत्राणि'], ['chandas', 'छन्दः']];
  function grammarTabs(v) {
    const body = { rupa: formsTable(v), karaka: karakaTable(v), sandhi: sandhiTable(v), samasa: samasaTable(v), sutra: sutraList(v), chandas: chandasBlock(v) };
    const sel = GT.some(g => g[0] === pref.gtab) ? pref.gtab : 'rupa';
    return `<div class="ltabs" role="tablist" aria-label="व्याकरणम्">${GT.map(([k, n]) =>
      `<button type="button" role="tab" id="t-g-${k}" aria-controls="g-${k}" aria-selected="${k === sel}" data-g="${k}" tabindex="${k === sel ? 0 : -1}">${n}</button>`).join('')}</div>
      ${GT.map(([k]) => `<div class="lpanel" role="tabpanel" id="g-${k}" aria-labelledby="t-g-${k}" ${k === sel ? '' : 'hidden'}>${body[k]}</div>`).join('')}`;
  }
  function bindGrammarTabs() {
    $$('a[href="#cchandas"]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); const b = $('#t-g-chandas'); if (b) { b.click(); $('#vyakarana').scrollIntoView({ behavior: 'smooth' }); }
    }));
  }
  const soon = s => `<p class="soon">${s} शीघ्रम् उपलप्स्यते ।</p>`;
  function formsTable(v) {
    if (!v.vyak.length) return soon('पदपरिचयः');
    const verbs = v.vyak.filter(g => /तिङन्त|कृदन्त/.test(g.type || ''));
    const nouns = v.vyak.filter(g => !/तिङन्त|कृदन्त/.test(g.type || ''));
    let h = '';
    if (verbs.length) h += `<h3>धातुरूपाणि</h3><div class="tablewrap"><table><thead><tr><th>पदम्</th><th>धातुः</th><th>गणः</th><th>पदम्</th><th>लकारः / प्रत्ययः</th><th>पुरुषः</th><th>वचनम्</th></tr></thead><tbody>${verbs.map(g =>
      `<tr><td class="w" lang="sa">${esc(g.form)}</td><td lang="sa">${dash(g.dhatu || g.base)}</td><td lang="sa">${dash(g.gana)}</td><td lang="sa">${dash(g.pada)}</td><td lang="sa">${dash(g.lakara || g.pratyaya)}</td><td lang="sa">${dash(g.purusha)}</td><td lang="sa">${dash(g.vachana)}</td></tr>`).join('')}</tbody></table></div>`;
    if (nouns.length) h += `<h3>शब्दरूपाणि</h3><div class="tablewrap"><table><thead><tr><th>पदम्</th><th>प्रकारः</th><th>प्रातिपदिकम्</th><th>लिङ्गम्</th><th>विभक्तिः</th><th>वचनम्</th></tr></thead><tbody>${nouns.map(g =>
      `<tr><td class="w" lang="sa">${esc(g.form)}</td><td lang="sa">${dash(g.type)}</td><td lang="sa">${dash(g.base)}</td><td lang="sa">${dash(g.linga)}</td><td lang="sa">${dash(g.vibhakti)}</td><td lang="sa">${dash(g.vachana)}</td></tr>`).join('')}</tbody></table></div>`;
    const notes = v.vyak.filter(g => g.note);
    if (notes.length) h += `<h3>टिप्पण्यः</h3><ul class="notes">${notes.map(g => `<li><b lang="sa">${esc(g.form)}:</b> <span lang="hi">${esc(g.note)}</span></li>`).join('')}</ul>`;
    return h;
  }
  function karakaTable(v) {
    if (!v.vyak.length) return soon('कारकविश्लेषणम्');
    return `<div class="tablewrap"><table><thead><tr><th>पदम्</th><th>कारकम् / भूमिका</th><th>विभक्तिः</th></tr></thead><tbody>${v.vyak.map(g =>
      `<tr><td class="w" lang="sa">${esc(g.form)}</td><td lang="sa">${dash(g.karaka)}</td><td lang="sa">${dash(g.vibhakti)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function sandhiTable(v) {
    if (!v.sandhi.length) return v.vyak.length ? '<p class="muted">अस्मिन् श्लोके विशेषसन्धिः नोक्तः ।</p>' : soon('सन्धिविश्लेषणम्');
    return `<div class="tablewrap"><table><thead><tr><th>सन्धिरूपम्</th><th>विच्छेदः</th><th>प्रकारः</th><th>सूत्रम्</th></tr></thead><tbody>${v.sandhi.map(s =>
      `<tr><td class="w" lang="sa">${esc(s.result)}</td><td lang="sa">${esc(s.split)}</td><td lang="sa">${dash(s.type)}</td><td lang="sa">${s.sutra ? sutLink(s.sutra) : dash()}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function samasaTable(v) {
    if (!v.samasa.length) return v.vyak.length ? '<p class="muted">अस्मिन् श्लोके समासः नास्ति ।</p>' : soon('समासविश्लेषणम्');
    return `<div class="tablewrap"><table><thead><tr><th>समस्तपदम्</th><th>विग्रहः</th><th>समासः</th><th>सूत्रम्</th></tr></thead><tbody>${v.samasa.map(s =>
      `<tr><td class="w" lang="sa">${esc(s.word)}</td><td lang="sa">${esc(s.vigraha)}</td><td lang="sa">${dash(s.type)}</td><td lang="sa">${s.sutra ? sutLink(s.sutra) : dash()}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function sutraList(v) {
    const m = new Map();
    const add = (txt, where) => (txt || '').split(/;\s*/).filter(Boolean).forEach(t => { const k = t.trim(); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(where); });
    v.vyak.forEach(g => add(g.sutra, g.form)); v.sandhi.forEach(s => add(s.sutra, s.result)); v.samasa.forEach(s => add(s.sutra, s.word));
    if (!m.size) return soon('पाणिनीयसूत्रसन्दर्भः');
    const num = k => { const x = /\(([०-९0-9.]+)\)/.exec(k); return x ? x[1] : ''; };
    const rows = [...m.entries()].sort((a, b) => num(a[0]).localeCompare(num(b[0]), 'hi', { numeric: true }));
    return `<div class="tablewrap"><table><thead><tr><th>सूत्रम् (अष्टाध्यायी)</th><th>प्रयोगः</th></tr></thead><tbody>${rows.map(([k, w]) =>
      `<tr><td lang="sa">${sutLink(k)}</td><td lang="sa">${[...w].map(esc).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function chandasBlock(v) {
    const c = v.chandas; if (!c) return soon('छन्दोविचारः');
    const pads = (c.pattern || '').split(' | ');
    return `<p><b lang="sa">${esc(c.name)}</b>${c.type ? ' · ' + esc(c.type) : ''}</p>
      <div class="tablewrap"><table class="scan"><thead><tr><th>पादः</th><th>लघु (।) / गुरु (ऽ)</th><th>अक्षराणि</th></tr></thead><tbody>${pads.map((p, k) =>
        `<tr><td>${dn(k + 1)}</td><td class="pat" lang="sa">${esc(p)}</td><td>${dn([...p].length)}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted">दीर्घस्वरः, अनुस्वार-विसर्ग-संयोगपूर्वः च वर्णः गुरुः (ऽ) । अनुष्टुभि सर्वेषु पादेषु पञ्चमः लघुः, षष्ठः गुरुः; समपादेषु सप्तमः लघुः । विषमपादे “। ऽ ऽ” पथ्या, अन्यत् विपुला ।</p>`;
  }
  function tikaBlock(v) {
    const c = DATA.references.commentaries || [];
    return `<p>अस्य श्लोकस्य (${dn(esc(v.label))}) प्राचीनटीकाः — मूलपाठः अत्र न उद्धृतः; एतेषु ग्रन्थेषु पठ्यताम् :</p>
      <ul class="refs">${c.map(x => `<li><b lang="sa">${esc(x.name)}</b> — <span lang="sa">${esc(x.author)}</span>${x.edition ? `<br><small lang="en">${esc(x.edition)}</small>` : ''}</li>`).join('')}</ul>
      <p class="muted">टीकासु श्लोकसंख्या किञ्चित् भिद्यते । <a href="#/parichayah#sandarbhah">सन्दर्भग्रन्थाः</a></p>`;
  }

  document.addEventListener('keydown', e => {
    if (current < 0 || e.target.matches('input, textarea, select, [role=tab]') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' && current > 0) location.hash = '#/' + DATA.verses[current - 1].label;
    if (e.key === 'ArrowRight' && current < DATA.verses.length - 1) location.hash = '#/' + DATA.verses[current + 1].label;
  });

  /* ---------- विषयाः ---------- */
  function renderTopics() {
    document.title = 'विषयाः · याज्ञवल्क्यस्मृतिः';
    view.innerHTML = `${ornH('विषयानुसारं श्लोकाः')}<p class="lede" style="text-align:center">धर्मः, व्यवहारः, राजधर्मः, दायविभागः, प्रायश्चित्तम् इत्यादयः विषयाः ।</p>${topicTiles()}`;
  }
  function renderTopic(key) {
    const t = topicByKey.get(key);
    if (!t) { view.innerHTML = `<div class="card"><p>विषयः न लब्धः । <a href="#/vishayah">सर्वे विषयाः</a></p></div>`; return; }
    document.title = `${t.sa || t.name} · याज्ञवल्क्यस्मृतिः`;
    const idx = DATA.verses.map((v, i) => i).filter(i => DATA.verses[i].topic === key);
    let h = `<div class="crumbs"><a href="#/vishayah">विषयाः</a> ›</div><h1>${esc(t.sa || t.name)} <span class="muted" lang="en">${esc(t.name)}</span></h1><p class="muted">${dn(idx.length)} श्लोकाः</p>`;
    let last = '', open = false;
    idx.forEach(i => {
      const v = DATA.verses[i], k = v.a + '.' + v.pk;
      if (k !== last) { if (open) h += '</ol></section>'; h += `<section class="pk-sec"><header><h2>${esc(v.pk_nama)}</h2><span class="muted">${dn(v.a)}. ${esc(v.adh_nama)}</span></header><ol class="vrows">`; last = k; open = true; }
      h += vrow(v, esc(firstHalf(v)) + ' ।', rowMean(v));
    });
    view.innerHTML = h + (open ? '</ol></section>' : '');
  }

  /* ---------- अन्वेषणम् ---------- */
  function go(q) { q = (q || '').trim(); if (!q) return; location.hash = byLabel.has(q) ? '#/' + q : '#/anveshanam/' + encodeURIComponent(q); }
  $('#searchForm').addEventListener('submit', e => { e.preventDefault(); go($('#q').value); });
  const foldRom = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '');
  function toIAST(q) {   // Harvard-Kyoto / ITRANS / plain ASCII -> IAST
    if (!/[A-Z~^]|z|aa|ii|uu|RRi|sh/.test(q)) return q;
    const itrans = [['RRi', 'ṛ'], ['R^i', 'ṛ'], ['~N', 'ṅ'], ['~n', 'ñ'], ['Sh', 'ṣ'], ['sh', 'ś'], ['aa', 'ā'], ['ii', 'ī'], ['uu', 'ū'], ['.N', 'ṃ'], ['.h', '']];
    const hk = [['RR', 'ṝ'], ['lR', 'ḷ'], ['A', 'ā'], ['I', 'ī'], ['U', 'ū'], ['R', 'ṛ'], ['M', 'ṃ'], ['H', 'ḥ'], ['G', 'ṅ'], ['J', 'ñ'], ['T', 'ṭ'], ['D', 'ḍ'], ['N', 'ṇ'], ['z', 'ś'], ['S', 'ṣ']];
    let t = q.replace(/(^|\s)([GJ])/g, (m, a, b) => a + b.toLowerCase());
    itrans.concat(hk).forEach(([a, b]) => { t = t.split(a).join(b); });
    return t;
  }
  const devaKey = s => s.normalize('NFC').replace(/[।॥|\-—–“”‘’"()[\],;:.!?=]/g, ' ').replace(/[ंँ]/g, 'म्').replace(/\s+/g, ' ').trim();
  function renderResults(q, aF, tF, scope) {
    document.title = `अन्वेषणम्: ${q} · याज्ञवल्क्यस्मृतिः`;
    $('#q').value = q;
    const deva = isDeva(q), key = deva ? devaKey(q) : foldRom(toIAST(q)), low = q.toLowerCase();
    const topicHit = !deva && key && DATA.topics.find(t => t.name.toLowerCase().includes(low) || t.key === low);
    const meanOnly = !deva && !key;   // Telugu or other non-roman input: search meanings and explanations only
    const hits = DATA.verses.filter(v => {
      if (aF && String(v.a) !== aF) return false;
      if (tF && v.topic !== tF) return false;
      if (meanOnly) return v.k_mean.includes(low);
      if (scope === 'mulam') return (deva ? devaKey(v.mulam) : foldRom(v.iast)).includes(key);
      if (scope === 'words') return v.padas.some(p => (deva ? devaKey(p[0]) : foldRom(p[1])) === key);
      if (scope === 'meaning') return v.k_mean.includes(low);
      if (scope === 'gram') return deva && v.k_gram.includes(q.trim());
      return (deva ? v.k_deva : v.k_rom).includes(key) || v.k_mean.includes(low) || (topicHit && v.topic === topicHit.key);
    });
    const opt = (val, label, cur) => `<option value="${val}" ${val === cur ? 'selected' : ''}>${esc(label)}</option>`;
    let h = `<h1>“<span ${deva ? 'lang="sa"' : ''}>${esc(q)}</span>” — ${dn(hits.length)} श्लोकाः</h1>
      <form class="filters" id="filt">
        <label>अध्यायः <select name="a">${opt('', 'सर्वे', aF)}${GROUPS.map(g => opt(String(g.a), dn(g.a) + '. ' + g.nama, aF)).join('')}</select></label>
        <label>विषयः <select name="t">${opt('', 'सर्वे', tF)}${DATA.topics.map(t => opt(t.key, t.sa || t.name, tF)).join('')}</select></label>
        <label>क्षेत्रम् <select name="in">${opt('all', 'सर्वत्र', scope)}${opt('mulam', 'मूलपाठे', scope)}${opt('words', 'पूर्णपदम् (पदच्छेदे)', scope)}${opt('meaning', 'अर्थेषु व्याख्यासु च', scope)}${opt('gram', 'धातुः / प्रातिपदिकम् / लकारः', scope)}</select></label>
      </form>`;
    if (topicHit && scope === 'all') h += `<p class="muted">“${esc(topicHit.sa || topicHit.name)}” विषयस्य सर्वे श्लोकाः अपि अन्तर्भूताः ।</p>`;
    if (!hits.length) h += `<div class="card"><p>किमपि न लब्धम् । पदस्य अंशम्, अन्यां लिपिं वा प्रयतताम् — <i>dharma</i>, <i>yajnavalkya</i>, <i>sraddha</i> इत्यादयः अपि सिध्यन्ति ।</p></div>`;
    else h += `<ol class="vrows">${hits.slice(0, 200).map(v => vrow(v, highlight(v, q, deva, key), rowMean(v))).join('')}</ol>`;
    if (hits.length > 200) h += `<p class="muted">प्रथमाः २०० श्लोकाः दर्शिताः । अध्यायेन विषयेण वा संकोचयतु ।</p>`;
    view.innerHTML = h;
    $('#filt').addEventListener('change', e => {
      const f = new FormData(e.currentTarget);
      location.hash = `#/anveshanam/${encodeURIComponent(q)}?a=${f.get('a')}&t=${f.get('t')}&in=${f.get('in')}`;
    });
  }
  function highlight(v, q, deva, key) {
    const text = v.mulam;
    let needle = deva ? q.trim() : '';
    if (!deva) { const p = v.padas.find(x => foldRom(x[1]).includes(key)); if (p) needle = p[0]; }
    // a pada may appear in the verse in its sandhi form; fall back to the stem without the final letter
    let at = needle ? text.indexOf(needle) : -1;
    if (at < 0 && needle.length > 3) { needle = needle.slice(0, -1); at = text.indexOf(needle); }
    return at < 0 ? esc(text) : esc(text.slice(0, at)) + '<mark>' + esc(needle) + '</mark>' + esc(text.slice(at + needle.length));
  }

  /* ---------- शब्दकोशः ---------- */
  function renderGlossary() {
    document.title = 'शब्दकोशः · याज्ञवल्क्यस्मृतिः';
    const g = DATA.glossary || [];
    view.innerHTML = `${ornH('महत्त्वपूर्णशब्दकोशः')}
      <div class="card"><p class="muted">${dn(g.length)} धर्मशास्त्रीयपारिभाषिकशब्दाः । “श्लोकाः” — यत्र शब्दः मूले आगच्छति ।</p>
      <label class="filters"><span class="sr">शब्दं छानयतु</span><input id="gf" class="plain" type="search" placeholder="शब्दं छानयतु — धर्म / duty"></label>
      <div class="tablewrap"><table id="gt"><thead><tr><th>शब्दः</th><th>हिन्दी अर्थ</th><th lang="en">Meaning</th><th>श्लोकाः</th></tr></thead><tbody>
      ${g.map(t => `<tr data-k="${esc((t.term + ' ' + t.iast + ' ' + t.meaning_hi + ' ' + t.meaning_en).toLowerCase())}"><td class="w" lang="sa">${esc(t.term)}</td><td lang="hi">${esc(t.meaning_hi)}</td><td lang="en">${esc(t.meaning_en)}</td><td>${t.count ? `<a href="#/anveshanam/${encodeURIComponent(t.search)}">${dn(t.count)}</a>` : '—'}</td></tr>`).join('')}
      </tbody></table></div></div>`;
    $('#gf').addEventListener('input', e => {
      const k = e.target.value.toLowerCase().trim();
      $$('#gt tbody tr').forEach(r => { r.hidden = k && !r.dataset.k.includes(k); });
    });
  }

  /* ---------- प्रश्नोत्तरी (questions generated from the data) ---------- */
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function scopeVerses(sc) {
    if (sc.startsWith('pk:')) { const [a, pk] = sc.slice(3).split('.').map(Number); return DATA.verses.filter(v => v.a === a && v.pk === pk); }
    if (sc.startsWith('a:')) { const a = Number(sc.slice(2)); return DATA.verses.filter(v => v.a === a); }
    return DATA.verses;
  }
  function makeQuestion(v, sc) {
    const kinds = [];
    const blanks = v.padas.filter(p => [...p[0]].length >= 4 && v.mulam.includes(p[0]));
    if (blanks.length) kinds.push('blank');
    if (!sc.startsWith('pk:')) kinds.push('prakarana');
    kinds.push('topic');
    const field = meaningIn(v, pref.lang) ? pref.lang : (v.hi ? 'hi' : 'en');
    const withM = DATA.verses.filter(x => x !== v && meaningIn(x, field));
    if (meaningIn(v, field) && withM.length >= 3) kinds.push('meaning', 'meaning');
    if (v.vyak.some(g => g.lakara || g.vibhakti)) kinds.push('gram', 'gram');
    const k = pick(kinds);
    if (k === 'blank') {
      const w = pick(blanks)[0];
      const others = shuffle(DATA.verses.flatMap(x => x === v ? [] : x.padas.map(p => p[0])).filter(x => x !== w && Math.abs([...x].length - [...w].length) <= 2)).slice(0, 40);
      return { v, q: 'रिक्तस्थाने उचितं पदं चिनोतु', text: v.mulam.replace(w, ' ______ '), opts: shuffle([w, ...[...new Set(others)].slice(0, 3)]), ans: w, l: 'sa' };
    }
    if (k === 'prakarana') {
      const names = [...new Set(DATA.verses.filter(x => x.a === v.a).map(x => x.pk_nama))].filter(n => n !== v.pk_nama);
      return { v, q: 'अयं श्लोकः कस्मिन् प्रकरणे?', text: v.mulam, opts: shuffle([v.pk_nama, ...shuffle(names).slice(0, 3)]), ans: v.pk_nama, l: 'sa' };
    }
    if (k === 'meaning') {
      const own = meaningIn(v, field), others = shuffle(withM.map(x => meaningIn(x, field))).slice(0, 3);
      return { v, q: 'अस्य श्लोकस्य उचितम् अर्थं चिनोतु', text: v.mulam, opts: shuffle([own, ...others]), ans: own, l: field };
    }
    if (k === 'gram') {
      const g = pick(v.vyak.filter(x => x.lakara || x.vibhakti)), isL = !!g.lakara;
      const all = isL ? ['लट्', 'लङ्', 'लिट्', 'लुङ्', 'लृट्', 'लोट्', 'विधिलिङ्'] : ['प्रथमा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी'];
      const ans = isL ? g.lakara : g.vibhakti;
      return { v, q: `‘${g.form}’ इति पदं ${isL ? 'कस्मिन् लकारे' : 'कस्यां विभक्तौ'}?`, text: v.mulam, opts: shuffle([ans, ...shuffle(all.filter(x => x !== ans)).slice(0, 3)]), ans, l: 'sa' };
    }
    const tn = DATA.topics.map(t => t.sa || t.name).filter(n => n !== topicSa(v.topic));
    return { v, q: 'अस्य श्लोकस्य विषयः कः?', text: v.mulam, opts: shuffle([topicSa(v.topic), ...shuffle(tn).slice(0, 3)]), ans: topicSa(v.topic), l: 'sa' };
  }
  function renderQuizStart(sc0) {
    document.title = 'प्रश्नोत्तरी · याज्ञवल्क्यस्मृतिः';
    const sc = sc0 || 'a:1';
    const opt = (val, label) => `<option value="${val}" ${val === sc ? 'selected' : ''}>${esc(label)}</option>`;
    view.innerHTML = `${ornH('श्लोकाधारिता प्रश्नोत्तरी')}
      <div class="card quizcard"><p class="lede">प्रश्नाः ग्रन्थात् एव निर्मीयन्ते — लुप्तपदम्, प्रकरणम्, विषयः, अर्थः (${LANGS[pref.lang]}), लकारः विभक्तिः च ।</p>
      <form id="qform" class="filters">
        <label>क्षेत्रम् <select name="scope">${opt('all', 'सम्पूर्णः ग्रन्थः')}${GROUPS.map(g => opt('a:' + g.a, `${dn(g.a)}. ${g.nama}`) + g.pks.map(p => opt(`pk:${g.a}.${p.pk}`, `   ${dn(g.a)}.${dn(p.pk)} ${p.nama}`)).join('')).join('')}</select></label>
        <label>प्रश्नसंख्या <select name="n"><option value="5">५</option><option value="10" selected>१०</option><option value="20">२०</option></select></label>
        <button type="submit" class="btn solid">आरभताम्</button>
      </form></div><div id="quiz"></div>`;
    $('#qform').addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.currentTarget); runQuiz(f.get('scope'), Number(f.get('n'))); });
  }
  function runQuiz(sc, n) {
    const pool = scopeVerses(sc);
    const qs = shuffle(pool.slice()).slice(0, Math.min(n, pool.length)).map(v => makeQuestion(v, sc));
    let i = 0, score = 0;
    const box = $('#quiz');
    const show = () => {
      if (i >= qs.length) {
        box.innerHTML = `<div class="card quizcard"><h2 style="text-align:center">${dn(score)} / ${dn(qs.length)}</h2><p style="text-align:center">${score === qs.length ? 'उत्तमम्! सर्वाणि उत्तराणि सम्यक् ।' : 'श्लोकान् पुनः पठित्वा पुनः प्रयतताम् ।'}</p>
          <ol class="vrows">${qs.map(x => vrow(x.v, (x.ok ? '✔ ' : '✘ ') + esc(x.q) + ' — <b>' + esc(x.ans.length > 80 ? x.ans.slice(0, 78) + '…' : x.ans) + '</b>', null)).join('')}</ol>
          <p style="text-align:center;margin-top:1rem"><button type="button" class="btn solid" id="again">नूतना प्रश्नोत्तरी</button></p></div>`;
        $('#again').addEventListener('click', () => runQuiz(sc, n));
        return;
      }
      const x = qs[i];
      box.innerHTML = `<div class="card quizcard"><p class="muted">प्रश्नः ${dn(i + 1)} / ${dn(qs.length)} · श्लोकः ${dn(esc(x.v.label))}</p>
        <div class="verse-frame"><div class="mula" lang="sa">${lines(esc(x.text))}</div></div><h2>${esc(x.q)}</h2>
        <div class="opts" role="group" aria-label="विकल्पाः">${x.opts.map((o, k) => `<button type="button" class="opt" data-k="${k}" lang="${x.l}">${esc(o)}</button>`).join('')}</div>
        <p id="fb" class="fb" aria-live="assertive"></p></div>`;
      $$('.opt', box).forEach(b => b.addEventListener('click', () => {
        x.ok = x.opts[b.dataset.k] === x.ans; if (x.ok) score++;
        $$('.opt', box).forEach(o => { o.disabled = true; if (x.opts[o.dataset.k] === x.ans) o.classList.add('right'); });
        if (!x.ok) b.classList.add('wrong');
        $('#fb').innerHTML = (x.ok ? '✔ सम्यक्!' : '✘ उचितम् उत्तरम् उपरि हरितवर्णे ।') +
          ` <a href="#/${esc(x.v.label)}" target="_blank">श्लोकं पश्यतु</a> &nbsp;<button type="button" class="btn solid" id="nextq">${i + 1 < qs.length ? 'अग्रिमः →' : 'परिणामः'}</button>`;
        $('#nextq').addEventListener('click', () => { i++; show(); }); $('#nextq').focus();
      }));
    };
    show();
  }

  /* ---------- संग्रहः: bookmarks and notes ---------- */
  function renderSaved() {
    document.title = 'संग्रहः · याज्ञवल्क्यस्मृतिः';
    const items = Object.entries(BM.all()).map(([id, r]) => ({ id, r, i: byId.get(id) })).filter(x => x.i !== undefined).sort((a, b) => a.i - b.i);
    view.innerHTML = `${ornH('मम संग्रहः')}
      <div class="card"><p class="muted">अस्मिन् ब्राउज़रे एव रक्षितम् । अन्यत्र नेतुं निर्यातयतु ।</p>
      <div class="acts"><button type="button" class="btn" id="exp">⇩ निर्यातयतु (.json)</button>
        <label class="btn">⇧ आयातयतु (.json)<input type="file" id="imp" accept="application/json,.json" class="sr"></label>
        <span id="impStatus" class="muted" aria-live="polite"></span></div></div>
      ${items.length ? `<ol class="vrows">${items.map(({ i, r }) => { const v = DATA.verses[i]; return vrow(v, esc(v.mulam), r.note ? { l: 'hi', t: '✎ ' + r.note } : rowMean(v)); }).join('')}</ol>`
        : '<div class="card"><p>संग्रहः रिक्तः । श्लोकपृष्ठे ☆ नुदतु, टिप्पणीं वा लिखतु ।</p></div>'}`;
    $('#exp').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ app: 'yajnavalkya-smriti', exported: new Date().toISOString(), bookmarks: BM.all() }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'yajnavalkya-bookmarks.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#imp').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        const inc = JSON.parse(t).bookmarks || {};
        const merged = Object.assign(BM.all(), Object.fromEntries(Object.entries(inc).filter(([k]) => byId.has(k))));
        $('#impStatus').textContent = BM.save(merged) ? `${dn(Object.keys(inc).length)} आयातितानि ।` : 'रक्षितुं न शक्यते ।';
        setTimeout(renderSaved, 700);
      }).catch(() => { $('#impStatus').textContent = 'सञ्चिका पठितुं न शक्यते ।'; });
    });
  }

  /* ---------- परिचयः ---------- */
  function renderAbout() {
    document.title = 'परिचयः · याज्ञवल्क्यस्मृतिः';
    const R = DATA.references || {}, V = DATA.verses, n = V.length;
    const row = (label, k) => { const d = V.filter(k).length; return `<tr><td>${label}</td><td><div class="prog" style="max-width:12rem"><i style="width:${(100 * d / n).toFixed(1)}%"></i></div><span class="muted">${dn(d)} / ${dn(n)}</span></td></tr>`; };
    view.innerHTML = `${ornH('परियोजनापरिचयः')}
      <div class="card"><h2 lang="en" style="font-family:var(--lat)">Digital Encoding and Computational Analysis of Yajnavalkya Smriti Using XML and Python</h2>
        <p lang="en">A PGDSCL project that encodes the Yājñavalkya Smṛti in standard XML and analyses it with Python, giving students, teachers and researchers a searchable text with word-by-word meanings, translations in Hindi, English and Telugu, and full grammatical analysis.</p></div>
      <div class="card">${blockT('१', 'अनुबन्धचतुष्टयम्')}<div class="tablewrap"><table class="anub"><tbody>${ANUBANDHA.map(r => `<tr><th scope="row">${r[0]}</th><td lang="sa">${r[1]}</td><td lang="en">${r[2]}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card">${blockT('२', 'कार्यप्रगतिः')}<div class="tablewrap"><table><thead><tr><th>अंशः</th><th>सम्पन्नम्</th></tr></thead><tbody>
        ${row('मूलपाठः', v => v.mulam)}${row('पदच्छेदः, अन्वयः', v => v.padas.length && v.anvaya)}
        ${row('पदार्थः', v => v.padartha.length)}${row('हिन्दी अर्थः', v => v.hi)}${row('English', v => v.en)}
        ${row('తెలుగు', v => v.te)}${row('व्याकरणम्, सन्धिः, समासः', v => v.vyak.length)}
        ${row('विषयः', v => v.topic)}${row('छन्दः (गणितम्)', v => v.chandas)}
      </tbody></table></div></div>
      <div class="card" id="sandarbhah">${blockT('३', 'सन्दर्भग्रन्थाः स्रोतांसि च')}
        <h3>टीकाः भाष्याणि च</h3><ul class="refs">${(R.commentaries || []).map(c => `<li><b lang="sa">${esc(c.name)}</b> — <span lang="sa">${esc(c.author)}</span><br><span lang="en">${esc(c.note)}</span></li>`).join('')}</ul>
        <h3>संस्करणानि अनुवादाः च</h3><ul class="refs" lang="en">${(R.editions_translations || []).map(c => `<li><i>${esc(c.title)}</i>${c.by ? '. ' + esc(c.by) : ''}${c.pub ? '. ' + esc(c.pub) : ''}.<br><small>${esc(c.note)}</small></li>`).join('')}</ul>
        <h3>डिजिटल-स्रोतांसि</h3><ul class="refs" lang="en">${[...(R.digital || []), { title: 'ashtadhyayi.com — sūtra data', url: 'https://ashtadhyayi.com', note: 'Sūtra text, word split, anuvṛtti, English meaning, Kāśikā and Siddhāntakaumudī shown in the sūtra panel (github.com/ashtadhyayi-com/data).' }].map(c => `<li>${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.title)}</a>` : esc(c.title)}<br><small>${esc(c.note)}</small></li>`).join('')}</ul></div>
      <div class="card">${blockT('४', 'XML-संरचना')}<pre class="xml" lang="en">${esc(sampleXml())}</pre>
        <p><a class="btn" href="${REPO}" target="_blank" rel="noopener">GitHub — XML data &amp; source</a> <a class="btn" href="${REPO}/blob/main/docs/Dharmshastra_Project_Proposal.pdf" target="_blank" rel="noopener">परियोजनाप्रस्तावः (PDF)</a></p></div>`;
    if (location.hash.includes('sandarbhah')) $('#sandarbhah').scrollIntoView();
  }
  function sampleXml() {
    const v = DATA.verses[0];
    return `<Shloka number="1" id="${v.id}">
  <SanskritText>${v.mulam}</SanskritText>
  <Padaccheda><Pada>${v.padas[0][0]}</Pada> …</Padaccheda>
  <Anvaya>…</Anvaya>
  <Chandas name="${v.chandas ? v.chandas.name : ''}" …/>
  <Padartha lang="hi">…</Padartha>
  <Meaning lang="hi">…</Meaning>
  <Meaning lang="en">…</Meaning>
  <Meaning lang="te">…</Meaning>
  <Explanation lang="hi|en|te">…</Explanation>
  <Topic key="${v.topic}">${topicName(v.topic)}</Topic>
  <Vyakarana>…</Vyakarana> <Sandhi>…</Sandhi> <Samasa>…</Samasa>
</Shloka>`;
  }
})();
