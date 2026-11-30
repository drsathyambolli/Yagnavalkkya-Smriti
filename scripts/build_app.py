#!/usr/bin/env python3
"""
build_app.py - build app/data/verses.json from the project master XML.

  pip install indic_transliteration
  python scripts/build_app.py                 # reads data/Yajnavalkya_Smriti.xml

Run it after every change to the XML. Then open the app with
  python -m http.server -d app      and visit http://localhost:8000
"""
import argparse, csv, json, os, re, sys, unicodedata
import xml.etree.ElementTree as ET
from datetime import date

try:
    from indic_transliteration import sanscript
except ImportError:
    sys.exit("Please run:  pip install indic_transliteration")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def iast(s):
    return sanscript.transliterate(s, sanscript.DEVANAGARI, sanscript.IAST).replace('||', '॥').replace('|', '।')


def fold(s):
    """Roman search key: lower-case ASCII without diacritics (jñ -> jn, ṛ -> r ...)."""
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r"[^a-z0-9 ]", '', ''.join(c for c in s if not unicodedata.combining(c)))


def deva_key(s):
    """Devanagari search key: no punctuation; anusvara treated as m."""
    s = re.sub(r'[।॥|\-—–“”‘’"()\[\],;:.!?=]', ' ', unicodedata.normalize('NFC', s))
    return re.sub(r'\s+', ' ', s.replace('ं', 'म्').replace('ँ', 'म्')).strip()


def padartha_pairs(s):
    """'मनुम् = मनु के पास; एकाग्रम् = एकाग्रचित्त' -> [[word, meaning], ...]"""
    out = []
    for part in re.split(r'[;\n]', s or ''):
        if '=' in part:
            w, m = part.split('=', 1)
            if w.strip():
                out.append([w.strip(), m.strip()])
    return out


def text(sh, tag, lang=None):
    for el in sh.findall(tag):
        if lang is None or el.get('lang') == lang:
            return (el.text or '').strip(), el.attrib
    return '', {}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--xml', default=os.path.join(ROOT, 'data', 'Yajnavalkya_Smriti.xml'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'app', 'data', 'verses.json'))
    a = ap.parse_args()
    root = ET.parse(a.xml).getroot()

    verses, topics = [], {}
    for ch in root.findall('Chapter'):
        for sec in ch.findall('Section'):
            for sh in sec.findall('Shloka'):
                label = f"{ch.get('number')}.{sh.get('number')}"
                mulam = text(sh, 'SanskritText')[0]
                anvaya = text(sh, 'Anvaya')[0]
                padas = [(p.text or '').strip() for p in sh.iter('Pada') if (p.text or '').strip()]
                padartha = padartha_pairs(text(sh, 'Padartha')[0])
                hi, hi_at = text(sh, 'Meaning', 'hi')
                en, en_at = text(sh, 'Meaning', 'en')
                expl, expl_at = text(sh, 'Explanation', 'hi')
                expl_en, _ = text(sh, 'Explanation', 'en')
                te, _ = text(sh, 'Meaning', 'te')
                expl_te, _ = text(sh, 'Explanation', 'te')
                ch_el = sh.find('Chandas')
                chandas = dict(ch_el.attrib) if ch_el is not None else None
                lists = {}
                for tag in ('Vyakarana', 'Sandhi', 'Samasa'):
                    el = sh.find(tag)
                    lists[tag] = [dict(c.attrib) for c in el] if el is not None else []
                srcs = {e.get('source') for e in sh if e.get('source')}
                tel = sh.find('Topic')
                tkey = tel.get('key', '') if tel is not None else ''
                tname = (tel.text or '').strip() if tel is not None else ''
                if tkey:
                    topics.setdefault(tkey, dict(key=tkey, name=tname, count=0))['count'] += 1
                verses.append(dict(
                    id=sh.get('id'), label=label, a=int(ch.get('number')), n=sh.get('number'),
                    adh_nama=ch.get('name', ''), pk=int(sec.get('number')), pk_nama=sec.get('name', ''),
                    subject=sec.get('subject', ''),
                    mulam=mulam, iast=iast(mulam), anvaya=anvaya, anvaya_iast=iast(anvaya) if anvaya else '',
                    padas=[[w, iast(w)] for w in padas], padartha=padartha,
                    hi=hi, hi_src=hi_at.get('source', ''), en=en, en_src=en_at.get('source', ''),
                    expl=expl, expl_en=expl_en, te=te, expl_te=expl_te, topic=tkey, chandas=chandas,
                    vyak=lists['Vyakarana'], sandhi=lists['Sandhi'], samasa=lists['Samasa'],
                    draft='ai-draft' in srcs, padartha_src=text(sh, 'Padartha')[1].get('source', ''),
                    xref=[x.get('ref') for x in sh.findall('CrossRef') if x.get('ref')],
                    k_deva=deva_key(' '.join([mulam, anvaya, ' '.join(padas), ' '.join(w for w, _ in padartha)])),
                    k_rom=fold(' '.join([iast(mulam), iast(anvaya) if anvaya else '', ' '.join(iast(w) for w in padas)])),
                    k_mean=' '.join([hi, en, te, expl, expl_en, expl_te, ' '.join(m for _, m in padartha)]).lower(),
                    k_gram=' '.join(' '.join([g.get('base', ''), g.get('dhatu', ''), g.get('lakara', ''), g.get('vibhakti', '')])
                                    for g in lists['Vyakarana'])))

    src_dir = os.path.join(ROOT, 'data', 'source')
    glossary = []
    gpath = os.path.join(src_dir, 'glossary.csv')
    if os.path.exists(gpath):
        for r in csv.DictReader(open(gpath, encoding='utf-8')):
            key = deva_key(r['search'])
            r['count'] = sum(1 for v in verses if key in v['k_deva'])
            r['iast'] = iast(r['term'])
            glossary.append(r)
    tpath = os.path.join(src_dir, 'topics.csv')
    if os.path.exists(tpath):
        sa_names = {r['topic_key']: r['topic_sa'] for r in csv.DictReader(open(tpath, encoding='utf-8'))}
        for t in topics.values():
            t['sa'] = sa_names.get(t['key'], '')
    rpath = os.path.join(src_dir, 'references.json')
    refs = json.load(open(rpath, encoding='utf-8')) if os.path.exists(rpath) else {}
    doc = dict(title=root.findtext('TextName'), title_iast=iast(root.findtext('TextName')),
               built=date.today().isoformat(), topics=list(topics.values()), glossary=glossary,
               references={k: v for k, v in refs.items() if not k.startswith('_')}, verses=verses)
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
    print(f"{len(verses)} shlokas, {len(topics)} topics -> {a.out}")


if __name__ == '__main__':
    main()
