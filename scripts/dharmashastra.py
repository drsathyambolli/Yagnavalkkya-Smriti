#!/usr/bin/env python3
"""
dharmashastra.py - check and query the project XML (Python standard library only).

  python scripts/dharmashastra.py validate data/Yajnavalkya_Smriti.xml
  python scripts/dharmashastra.py stats    data/Yajnavalkya_Smriti.xml
  python scripts/dharmashastra.py search   data/Yajnavalkya_Smriti.xml धर्म
  python scripts/dharmashastra.py topic    data/Yajnavalkya_Smriti.xml inheritance
  python scripts/dharmashastra.py csv      data/Yajnavalkya_Smriti.xml          -> output/shlokas.csv

validate  well-formedness, required tags, duplicate ids, and what is still to fill in
stats     shlokas per chapter and per topic, and progress of each field
search    find a Sanskrit word (verse text, padaccheda, anvaya, padartha) or an English/Hindi word
topic     list the shlokas of one topic (run without a key to see all topics)
csv       one row per shloka, for Excel / Google Sheets
"""
import argparse, csv, os, sys
import xml.etree.ElementTree as ET
from collections import Counter, OrderedDict

REQUIRED = ('SanskritText', 'Padaccheda', 'Anvaya', 'Topic')
KNOWN = ('SanskritText', 'Padaccheda', 'Anvaya', 'Chandas', 'Padartha', 'Meaning', 'Explanation', 'Topic',
         'Vyakarana', 'Sandhi', 'Samasa', 'CrossRef')
FILL = OrderedDict([
    ('Padartha', ('Padartha', None, 'Meaning & Translation')),
    ('Hindi meaning', ('Meaning', 'hi', 'Meaning & Translation')),
    ('English meaning', ('Meaning', 'en', 'Meaning & Translation')),
    ('Telugu meaning', ('Meaning', 'te', 'Meaning & Translation')),
    ('Topic', ('Topic', None, 'Subject Classification')),
    ('Explanation (hi)', ('Explanation', 'hi', 'Meaning & Translation')),
    ('Explanation (en)', ('Explanation', 'en', 'Meaning & Translation')),
    ('Explanation (te)', ('Explanation', 'te', 'Meaning & Translation')),
    ('Chandas', ('Chandas', None, 'computed: scripts/chandas.py')),
    ('Vyakarana', ('Vyakarana', None, 'XML Tagging')),
    ('Sandhi', ('Sandhi', None, 'XML Tagging')),
    ('Samasa', ('Samasa', None, 'XML Tagging')),
])


def val(sh, tag, lang=None):
    for el in sh.findall(tag):
        if lang is None or el.get('lang') == lang:
            if tag == 'Padaccheda':
                return ' '.join((p.text or '').strip() for p in el.findall('Pada'))
            if tag == 'Chandas':
                return el.get('name', '')
            if tag in ('Vyakarana', 'Sandhi', 'Samasa'):
                return str(len(el)) if len(el) else ''
            return (el.text or '').strip()
    return ''


def shlokas(root):
    for ch in root.findall('Chapter'):
        for sec in ch.findall('Section'):
            for sh in sec.findall('Shloka'):
                yield ch, sec, sh


def ref(ch, sh):
    return f"{ch.get('number')}.{sh.get('number')}"


def load(path):
    try:
        return ET.parse(path).getroot()
    except ET.ParseError as e:
        sys.exit(f"NOT well-formed XML: {e}")


def cmd_validate(root, a):
    print("Well-formed XML: yes")
    problems, ids, n = [], Counter(), 0
    if root.tag != 'Dharmashastra':
        problems.append(f"root element is <{root.tag}>, expected <Dharmashastra>")
    if not root.findtext('TextName'):
        problems.append("missing <TextName>")
    for ch, sec, sh in shlokas(root):
        n += 1
        r = ref(ch, sh)
        ids[sh.get('id')] += 1
        if not sh.get('number') or not sh.get('id'):
            problems.append(f"{r}: Shloka needs number and id attributes")
        for tag in REQUIRED:
            if not val(sh, tag):
                problems.append(f"{r}: <{tag}> is empty or missing")
        for el in sh:
            if el.tag not in KNOWN:
                problems.append(f"{r}: unknown tag <{el.tag}>")
    problems += [f"id {i} is used {c} times" for i, c in ids.items() if c > 1]
    print(f"Shlokas: {n}")
    print(f"Problems: {len(problems)}")
    for p in problems[:50]:
        print("  -", p)
    print("\nStill to fill in:")
    for label, (tag, lang, role) in FILL.items():
        done = sum(1 for _, _, sh in shlokas(root) if val(sh, tag, lang))
        print(f"  {label:<17} {done:>5} of {n} done   ({role})")
    drafts = sum(1 for _, _, sh in shlokas(root) if any(e.get('source') == 'ai-draft' for e in sh))
    print(f"\nShlokas with AI-drafted content awaiting review: {drafts}")
    return 1 if problems else 0


def cmd_stats(root, a):
    n = sum(1 for _ in shlokas(root))
    print(root.findtext('TextName'), f"- {n} shlokas\n")
    for ch in root.findall('Chapter'):
        secs = ch.findall('Section')
        print(f"Chapter {ch.get('number')} {ch.get('name')}: {sum(len(s.findall('Shloka')) for s in secs)} shlokas, {len(secs)} sections")
    print("\nTopics:")
    for k, c in Counter(val(sh, 'Topic') for _, _, sh in shlokas(root)).most_common():
        print(f"  {c:>5}  {k}")
    words = Counter(p.text.strip() for p in root.iter('Pada') if p.text)
    print(f"\nWords (pada): {sum(words.values())} total, {len(words)} distinct")
    print("Most frequent:", ', '.join(f"{w} ({c})" for w, c in words.most_common(15)))


def cmd_search(root, a):
    if not a.word:
        sys.exit("give a word to search for")
    w, hits = a.word.lower(), 0
    for ch, sec, sh in shlokas(root):
        fields = [val(sh, 'SanskritText'), val(sh, 'Padaccheda'), val(sh, 'Anvaya'), val(sh, 'Padartha'),
                  val(sh, 'Meaning', 'hi'), val(sh, 'Meaning', 'en'), val(sh, 'Explanation')]
        if any(w in f.lower() for f in fields):
            hits += 1
            print(f"{ref(ch, sh):>8}  {val(sh, 'SanskritText')}")
    print(f"\n{hits} shlokas contain “{a.word}”")


def cmd_topic(root, a):
    topics = OrderedDict()
    for ch, sec, sh in shlokas(root):
        t = sh.find('Topic')
        topics.setdefault(t.get('key') if t is not None else '', []).append((ch, sec, sh))
    if not a.word:
        for k, items in topics.items():
            print(f"{k:<14} {len(items):>4}  {val(items[0][2], 'Topic')}")
        return
    if a.word not in topics:
        sys.exit(f"no topic '{a.word}'. Topics: {', '.join(topics)}")
    for ch, sec, sh in topics[a.word]:
        print(f"{ref(ch, sh):>8}  {sec.get('name')}  {val(sh, 'SanskritText')}")
    print(f"\n{len(topics[a.word])} shlokas")


def cmd_csv(root, a):
    os.makedirs(a.out, exist_ok=True)
    path = os.path.join(a.out, 'shlokas.csv')
    with open(path, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f)
        w.writerow(['id', 'ref', 'chapter', 'section', 'topic', 'sanskrit', 'padaccheda', 'anvaya',
                    'padartha', 'meaning_hi', 'meaning_en', 'explanation'])
        for ch, sec, sh in shlokas(root):
            w.writerow([sh.get('id'), ref(ch, sh), ch.get('name'), sec.get('name'), val(sh, 'Topic'),
                        val(sh, 'SanskritText'), val(sh, 'Padaccheda'), val(sh, 'Anvaya'), val(sh, 'Padartha'),
                        val(sh, 'Meaning', 'hi'), val(sh, 'Meaning', 'en'), val(sh, 'Explanation')])
    print("wrote", path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('command', choices=['validate', 'stats', 'search', 'topic', 'csv'])
    ap.add_argument('file')
    ap.add_argument('word', nargs='?')
    ap.add_argument('--out', default='output')
    a = ap.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    root = load(a.file)
    sys.exit(globals()['cmd_' + a.command](root, a) or 0)


if __name__ == '__main__':
    main()
