#!/usr/bin/env python3
"""
build_app.py - build the data file for the study app (app/) from the project XML.

Usage
  python scripts/build_app.py
  python scripts/build_app.py --full data/Yajnavalkya_Smriti_full.xml \
                              --model data/yajnavalkya_prakarana1_tagged.xml \
                              --ids data/verse_ids.csv --out app/data/verses.json

What it does
  * reads every <vakyam> from the full XML (mulam, padacheda, anvaya);
  * merges in grammar attributes on <padam> and <artha> from the model file
    wherever the model file has the same verse and the same words;
  * gives each verse a STABLE internal id from data/verse_ids.csv. New verses
    get a new id appended to that file; existing ids are never changed, so
    links keep working even if the display numbering changes later;
  * adds IAST transliteration and accent-free search keys
    (needs:  pip install indic_transliteration).

The app is a static site: after running this, open app/index.html through any
web server (e.g.  python -m http.server -d app) or publish app/ with GitHub Pages.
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
    t = sanscript.transliterate(s, sanscript.DEVANAGARI, sanscript.IAST)
    return t.replace('||', '॥').replace('|', '।')


def fold(s):
    """Search key: lower-case ASCII without diacritics (jñ -> jn, ṛ -> r ...)."""
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9 ]", '', s.replace("'", ''))


def deva_key(s):
    """Devanagari search key: drop punctuation, nukta and anusvara/visarga variation."""
    s = unicodedata.normalize('NFC', s)
    s = re.sub(r'[।॥|\-—–“”‘’"()\[\],;:.!?]', ' ', s)
    s = s.replace('ं', 'म्').replace('ँ', 'म्')  # anusvara ~ m (simple normalisation)
    return re.sub(r'\s+', ' ', s).strip()


def txt(el, tag):
    x = el.find(tag)
    return (x.text or '').strip() if x is not None else ''


def read(path):
    root = ET.parse(path).getroot()
    out = []
    for adh in root.iter('adhyayah'):
        for prak in adh.iter('prakaranam'):
            for v in prak.iter('vakyam'):
                pc = v.find('padacheda')
                padas = []
                if pc is not None:
                    for p in pc.findall('padam'):
                        w = (p.text or '').strip()
                        if w:
                            padas.append(dict(w=w, **p.attrib))
                out.append(dict(
                    a=int(v.get('adhyaya')), n=v.get('sankhya'),
                    adh_nama=adh.get('nama', ''),
                    pk=int(prak.get('sankhya')), pk_nama=prak.get('nama', ''),
                    mulam=txt(v, 'mulam'), anvaya=txt(v, 'anvaya'),
                    artha=txt(v, 'artha'), padas=padas))
    return root.get('nama', ''), out


def load_ids(path):
    ids = {}
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            for row in csv.DictReader(f):
                ids[row['edition_label']] = row['id']
    return ids


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--full', default=os.path.join(ROOT, 'data', 'Yajnavalkya_Smriti_full.xml'))
    ap.add_argument('--model', default=os.path.join(ROOT, 'data', 'yajnavalkya_prakarana1_tagged.xml'))
    ap.add_argument('--ids', default=os.path.join(ROOT, 'data', 'verse_ids.csv'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'app', 'data', 'verses.json'))
    a = ap.parse_args()

    title, verses = read(a.full)
    model = {}
    if a.model and os.path.exists(a.model):
        for v in read(a.model)[1]:
            model[(v['a'], v['n'])] = v

    ids = load_ids(a.ids)
    new_ids = []
    nxt = max([int(i.split('-')[1]) for i in ids.values()] or [0]) + 1
    merged = 0
    for v in verses:
        label = f"{v['a']}.{v['n']}"
        if label not in ids:
            ids[label] = f"ys-{nxt:04d}"
            new_ids.append((ids[label], label))
            nxt += 1
        v['id'] = ids[label]
        v['label'] = label
        m = model.get((v['a'], v['n']))
        if m:
            if [p['w'] for p in m['padas']] == [p['w'] for p in v['padas']]:
                v['padas'] = m['padas']
                merged += 1
            else:
                print(f"  note: {label} word split differs from the model file; grammar not merged")
            if m['artha'] and not v['artha']:
                v['artha'] = m['artha']
        v['iast'] = iast(v['mulam'])
        v['anvaya_iast'] = iast(v['anvaya']) if v['anvaya'] else ''
        for p in v['padas']:
            p['t'] = iast(p['w'])
        v['k_deva'] = deva_key(' '.join([v['mulam'], v['anvaya'], ' '.join(p['w'] for p in v['padas'])]))
        v['k_rom'] = fold(' '.join([v['iast'], v['anvaya_iast'], ' '.join(p['t'] for p in v['padas'])]))

    if new_ids:
        exists = os.path.exists(a.ids)
        with open(a.ids, 'a', encoding='utf-8', newline='') as f:
            w = csv.writer(f)
            if not exists:
                w.writerow(['id', 'edition_label'])
            w.writerows(new_ids)

    doc = dict(
        title=title,
        title_iast=iast(title),
        built=date.today().isoformat(),
        source_file=os.path.basename(a.full),
        edition=dict(
            declared=False,
            note="Base printed edition not yet declared by the team. Verse text is from a digital e-text "
                 "converted to Devanagari; numbering follows that e-text.",
            numbering="adhyaya.verse (e-text numbering)"),
        verses=verses)
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
    print(f"{len(verses)} verses -> {a.out}")
    print(f"grammar merged from model file for {merged} verses; {len(new_ids)} new stable ids")


if __name__ == '__main__':
    main()
