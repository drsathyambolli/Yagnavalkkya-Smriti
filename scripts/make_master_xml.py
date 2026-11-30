#!/usr/bin/env python3
"""
make_master_xml.py - create the project master file data/Yajnavalkya_Smriti.xml
in the schema of the project proposal (Dharmashastra / Chapter / Section / Shloka).

Inputs (data/source/)
  Yajnavalkya_Smriti_padaccheda_anvaya.xml   verse text, word split and anvaya (all 1,011 verses)
  yajnavalkya_prakarana1_tagged.xml          English meanings for 1.1-1.9 (team draft)
  topics.csv                                  subject classification by prakarana
  ../verse_ids.csv                            stable verse ids

Safe to run again: if the master file already exists, everything the team has
written in it (Padartha, Meaning, Topic, Explanation) is kept; only the verse
text, word split and anvaya are refreshed from the source file.

  python scripts/make_master_xml.py
"""
import csv, os, sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data', 'source')
OUT = os.path.join(ROOT, 'data', 'Yajnavalkya_Smriti.xml')
TEAM_FIELDS = ('Chandas', 'Padartha', 'Meaning', 'Explanation', 'Topic', 'Vyakarana', 'Sandhi', 'Samasa', 'CrossRef')


def t(el, tag):
    x = el.find(tag)
    return (x.text or '').strip() if x is not None else ''


def main():
    src = ET.parse(os.path.join(SRC, 'Yajnavalkya_Smriti_padaccheda_anvaya.xml')).getroot()
    model = {(v.get('adhyaya'), v.get('sankhya')): t(v, 'artha')
             for v in ET.parse(os.path.join(SRC, 'yajnavalkya_prakarana1_tagged.xml')).getroot().iter('vakyam')}
    topics = {(r['adhyaya'], r['prakarana']): r for r in csv.DictReader(open(os.path.join(SRC, 'topics.csv'), encoding='utf-8'))}
    ids = {r['edition_label']: r['id'] for r in csv.DictReader(open(os.path.join(ROOT, 'data', 'verse_ids.csv'), encoding='utf-8'))}

    old = {}
    if os.path.exists(OUT):
        for s in ET.parse(OUT).getroot().iter('Shloka'):
            old[s.get('id')] = s

    root = ET.Element('Dharmashastra')
    ET.SubElement(root, 'TextName').text = src.get('nama', 'याज्ञवल्क्यस्मृतिः')
    for adh in src.iter('adhyayah'):
        ch = ET.SubElement(root, 'Chapter', number=adh.get('sankhya'), name=adh.get('nama'))
        for pk in adh.iter('prakaranam'):
            tp = topics[(adh.get('sankhya'), pk.get('sankhya'))]
            sec = ET.SubElement(ch, 'Section', number=pk.get('sankhya'), name=pk.get('nama'), subject=tp['subject_en'])
            for v in pk.iter('vakyam'):
                label = f"{v.get('adhyaya')}.{v.get('sankhya')}"
                sid = ids[label]
                sh = ET.SubElement(sec, 'Shloka', number=v.get('sankhya'), id=sid)
                ET.SubElement(sh, 'SanskritText').text = t(v, 'mulam')
                pc = ET.SubElement(sh, 'Padaccheda')
                for p in v.iter('padam'):
                    ET.SubElement(pc, 'Pada').text = (p.text or '').strip()
                ET.SubElement(sh, 'Anvaya').text = t(v, 'anvaya')
                prev = old.get(sid)
                if prev is not None:                       # keep the team's work
                    for tag in TEAM_FIELDS:
                        for el in prev.findall(tag):
                            sh.append(el)
                    continue
                ET.SubElement(sh, 'Padartha', lang='hi')
                ET.SubElement(sh, 'Meaning', lang='hi')
                en = ET.SubElement(sh, 'Meaning', lang='en')
                if model.get((v.get('adhyaya'), v.get('sankhya'))):
                    en.text = model[(v.get('adhyaya'), v.get('sankhya'))]
                    en.set('source', 'team-draft')
                ET.SubElement(sh, 'Topic', key=tp['topic_key']).text = tp['topic_en']
                ET.SubElement(sh, 'Explanation', lang='hi')
                ET.SubElement(sh, 'Explanation', lang='en')

    ET.indent(root, '  ')
    head = ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<!-- Yajnavalkya Smriti - PGDSCL Dharmashastra Project. Master file: edit this file.\n'
            '     Per Shloka, fill in:\n'
            '       <Padartha lang="hi">  word meanings, one "पदम् = अर्थ;" per word   (Meaning & Translation)\n'
            '       <Meaning lang="hi"> / <Meaning lang="en">  translations               (Meaning & Translation)\n'
            '       <Topic key="...">  subject; first set from the prakarana            (Subject Classification)\n'
            '       <Explanation>  short contextual explanation\n'
            '     Then run:  python scripts/dharmashastra.py validate data/Yajnavalkya_Smriti.xml -->\n')
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(head + ET.tostring(root, encoding='unicode') + '\n')
    print(f"wrote {OUT}: {len(list(root.iter('Shloka')))} shlokas ({len(old)} kept from the existing file)")


if __name__ == '__main__':
    main()
