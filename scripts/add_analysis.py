#!/usr/bin/env python3
"""
add_analysis.py - merge study layers from data/source/analysis/*.json into the master XML.

  python scripts/add_analysis.py            # all files in data/source/analysis/
  python scripts/add_analysis.py --force    # also replace fields that already have text

Each JSON file maps a shloka reference ("1.1") to any of:
  padartha, hi, en, te, expl_hi, expl_en, expl_te   text (te = Telugu)
  vyakarana  [{form, type, base, linga, vibhakti, vachana, dhatu, gana, pada,
               lakara, purusha, pratyaya, karaka, sutra, note}]
  sandhi     [{result, split, type, sutra}]
  samasa     [{word, vigraha, type, sutra}]
Without --force, a field that already has text in the XML is left as it is.
"""
import argparse, glob, json, os
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XML = os.path.join(ROOT, 'data', 'Yajnavalkya_Smriti.xml')
ORDER = ['SanskritText', 'Padaccheda', 'Anvaya', 'Chandas', 'Padartha', 'Meaning', 'Explanation',
         'Topic', 'Vyakarana', 'Sandhi', 'Samasa', 'CrossRef']


def find(sh, tag, lang=None):
    for el in sh.findall(tag):
        if lang is None or el.get('lang') == lang:
            return el
    return None


def set_text(sh, tag, lang, text, force, src):
    el = find(sh, tag, lang)
    if el is None:
        el = ET.SubElement(sh, tag)
        if lang:
            el.set('lang', lang)
    if (el.text or '').strip() and not force:
        return 0
    el.text = text
    if src:
        el.set('source', src)
    elif 'source' in el.attrib:
        del el.attrib['source']
    return 1


def set_list(sh, tag, child, items, force, src):
    el = sh.find(tag)
    if el is not None and len(el) and not force:
        return 0
    if el is not None:
        sh.remove(el)
    el = ET.SubElement(sh, tag, {'source': src} if src else {})
    for it in items:
        ET.SubElement(el, child, {k: v for k, v in it.items() if v})
    return 1


def reorder(sh):
    kids = list(sh)
    for k in kids:
        sh.remove(k)
    rank = {t: i for i, t in enumerate(ORDER)}
    for k in sorted(kids, key=lambda e: (rank.get(e.tag, 99), {'hi': 0, 'en': 1, 'te': 2}.get(e.get('lang'), 2))):
        sh.append(k)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    ap.add_argument('files', nargs='*')
    a = ap.parse_args()
    files = a.files or sorted(glob.glob(os.path.join(ROOT, 'data', 'source', 'analysis', '*.json')))
    src = open(XML, encoding='utf-8').read()
    head = src[:src.index('<Dharmashastra')]
    root = ET.fromstring(src[len(head):])
    by_ref = {}
    for ch in root.findall('Chapter'):
        for sh in ch.iter('Shloka'):
            by_ref[f"{ch.get('number')}.{sh.get('number')}"] = sh
    changed = 0
    for f in files:
        data = json.load(open(f, encoding='utf-8'))
        for ref, d in data.items():
            if ref.startswith('_'):
                continue
            sh = by_ref.get(ref)
            if sh is None:
                print(f"  {os.path.basename(f)}: no shloka {ref}")
                continue
            s = d.get('source')
            n = 0
            if d.get('padartha'): n += set_text(sh, 'Padartha', 'hi', d['padartha'], a.force, s)
            if d.get('hi'): n += set_text(sh, 'Meaning', 'hi', d['hi'], a.force, s)
            if d.get('en'): n += set_text(sh, 'Meaning', 'en', d['en'], a.force, s)
            if d.get('expl_hi'): n += set_text(sh, 'Explanation', 'hi', d['expl_hi'], a.force, s)
            if d.get('expl_en'): n += set_text(sh, 'Explanation', 'en', d['expl_en'], a.force, s)
            if d.get('te'): n += set_text(sh, 'Meaning', 'te', d['te'], a.force, s)
            if d.get('expl_te'): n += set_text(sh, 'Explanation', 'te', d['expl_te'], a.force, s)
            if d.get('vyakarana'): n += set_list(sh, 'Vyakarana', 'Pada', d['vyakarana'], a.force, s)
            if d.get('sandhi'): n += set_list(sh, 'Sandhi', 'Sandhiccheda', d['sandhi'], a.force, s)
            if d.get('samasa'): n += set_list(sh, 'Samasa', 'Samasta', d['samasa'], a.force, s)
            reorder(sh)
            changed += 1 if n else 0
    ET.indent(root, '  ')
    with open(XML, 'w', encoding='utf-8') as fh:
        fh.write(head + ET.tostring(root, encoding='unicode') + '\n')
    print(f"{changed} shlokas updated from {len(files)} file(s)")


if __name__ == '__main__':
    main()
