#!/usr/bin/env python3
"""
build_app.py - build app/data/verses.json from the project master XML.

  pip install indic_transliteration
  python scripts/build_app.py                 # reads data/Yajnavalkya_Smriti.xml

Run it after every change to the XML. Then open the app with
  python -m http.server -d app      and visit http://localhost:8000
"""
import argparse, json, os, re, sys, unicodedata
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
                expl = text(sh, 'Explanation')[0]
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
                    expl=expl, topic=tkey,
                    xref=[x.get('ref') for x in sh.findall('CrossRef') if x.get('ref')],
                    k_deva=deva_key(' '.join([mulam, anvaya, ' '.join(padas), ' '.join(w for w, _ in padartha)])),
                    k_rom=fold(' '.join([iast(mulam), iast(anvaya) if anvaya else '', ' '.join(iast(w) for w in padas)])),
                    k_mean=' '.join([hi, en, expl, ' '.join(m for _, m in padartha)]).lower()))

    doc = dict(title=root.findtext('TextName'), title_iast=iast(root.findtext('TextName')),
               built=date.today().isoformat(), topics=list(topics.values()), verses=verses)
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
    print(f"{len(verses)} shlokas, {len(topics)} topics -> {a.out}")


if __name__ == '__main__':
    main()
