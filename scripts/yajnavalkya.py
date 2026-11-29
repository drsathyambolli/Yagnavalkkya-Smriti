#!/usr/bin/env python3
"""
yajnavalkya.py - tools for the Yajnavalkya Smriti XML tagging project (PGDSCL)

Works on the demo file and on every member's starter file.
Uses only the Python standard library; tree pictures also need Graphviz
(https://graphviz.org/download/ - the `dot` command). Without Graphviz the
.dot files are still written and can be pasted into an online Graphviz viewer.

Usage
  python yajnavalkya.py validate FILE.xml       check tags, find unfinished verses
  python yajnavalkya.py stats    FILE.xml       counts and tagging progress
  python yajnavalkya.py search   FILE.xml WORD  find a word in mulam / padam
  python yajnavalkya.py lakara   FILE.xml       lakara analysis -> output/lakara_report.csv
  python yajnavalkya.py trees    FILE.xml       tree diagrams   -> output/trees/
  python yajnavalkya.py html     FILE.xml       web page        -> output/index.html
  python yajnavalkya.py all      FILE.xml       everything above
Add  --out DIR  to choose the output folder (default: output).
"""
import argparse, csv, html, json, os, shutil, subprocess, sys
import xml.etree.ElementTree as ET
from collections import Counter

# ---------------------------------------------------------------- reading
def load(path):
    """Parse the XML and return a list of verse dictionaries."""
    root = ET.parse(path).getroot()
    verses = []
    for adh in root.iter('adhyayah'):
        for prak in adh.iter('prakaranam'):
            for v in prak.iter('vakyam'):
                pc = v.find('padacheda')
                padas = []
                if pc is not None:
                    for p in pc.findall('padam'):
                        word = (p.text or '').strip()
                        if word:
                            padas.append(dict(word=word, **p.attrib))
                verses.append(dict(
                    adhyaya=v.get('adhyaya'), sankhya=v.get('sankhya'),
                    ref=f"{v.get('adhyaya')}.{v.get('sankhya')}",
                    adhyaya_nama=adh.get('nama', ''),
                    prakarana=prak.get('sankhya', ''), prakarana_nama=prak.get('nama', ''),
                    mulam=text(v, 'mulam'), anvaya=text(v, 'anvaya'),
                    artha=text(v, 'artha'), padas=padas))
    return root.get('nama', ''), verses

def text(el, tag):
    x = el.find(tag)
    return (x.text or '').strip() if x is not None else ''

def is_done(v):
    return bool(v['mulam'] and v['padas'] and v['anvaya'])

# ---------------------------------------------------------------- validate
REQUIRED = ['mulam', 'padacheda', 'anvaya']
def cmd_validate(path, out):
    try:
        root = ET.parse(path).getroot()
    except ET.ParseError as e:
        print(f'NOT WELL-FORMED: {e}')
        print('Open the file in Notepad++ and check the line shown above for a missing or mismatched tag.')
        return False
    problems, unfinished = [], []
    for v in root.iter('vakyam'):
        ref = f"{v.get('adhyaya')}.{v.get('sankhya')}"
        for t in REQUIRED:
            if v.find(t) is None:
                problems.append(f'{ref}: missing <{t}>')
        pc = v.find('padacheda')
        filled = pc is not None and any((p.text or '').strip() for p in pc.findall('padam'))
        if pc is not None:
            for child in pc:
                if child.tag != 'padam':
                    problems.append(f'{ref}: <{child.tag}> inside <padacheda> (only <padam> allowed)')
        if not filled or not text(v, 'anvaya'):
            unfinished.append(ref)
    print(f'Well-formed XML: yes')
    print(f'Tag problems: {len(problems)}')
    for p in problems: print('  ' + p)
    n = len(root.findall('.//vakyam'))
    print(f'Verses finished: {n - len(unfinished)} of {n}')
    if unfinished:
        show = ', '.join(unfinished[:15]) + (' ...' if len(unfinished) > 15 else '')
        print(f'Still to do: {show}')
    return not problems

# ---------------------------------------------------------------- stats
def cmd_stats(path, out):
    name, vs = load(path)
    done = [v for v in vs if is_done(v)]
    words = [p for v in vs for p in v['padas']]
    print(f'{name}: {len(vs)} verses, {len(done)} fully tagged ({100*len(done)//max(len(vs),1)}%)')
    print(f'Words (padam) tagged: {len(words)}')
    if words:
        print('Word types (prakara):')
        for k, c in Counter(p.get('prakara', '—') for p in words).most_common():
            print(f'  {k:8s} {c}')
        vib = Counter(p['vibhakti'] for p in words if p.get('vibhakti'))
        if vib:
            print('Cases (vibhakti):')
            for k, c in vib.most_common(): print(f'  {k:8s} {c}')
    return dict(verses=len(vs), done=len(done), words=len(words))

# ---------------------------------------------------------------- search
def cmd_search(path, out, word):
    _, vs = load(path)
    hits = 0
    for v in vs:
        in_pada = [p['word'] for p in v['padas'] if word in p['word']]
        if word in v['mulam'] or in_pada:
            hits += 1
            print(f"{v['ref']}: {v['mulam']}")
            if in_pada: print('      padam: ' + ', '.join(in_pada))
    print(f'{hits} verse(s) found for "{word}"')

# ---------------------------------------------------------------- lakara
LAKARA_ORDER = ['लट्', 'लिट्', 'लुट्', 'लृट्', 'लेट्', 'लोट्', 'लङ्', 'विधिलिङ्', 'आशीर्लिङ्', 'लुङ्', 'लृङ्']
LAKARA_MEANING = {'लट्': 'present', 'लिट्': 'perfect (remote past)', 'लुट्': 'periphrastic future',
    'लृट्': 'simple future', 'लोट्': 'imperative', 'लङ्': 'imperfect (past)', 'विधिलिङ्': 'optative / injunction',
    'आशीर्लिङ्': 'benedictive', 'लुङ्': 'aorist', 'लृङ्': 'conditional', 'लेट्': 'Vedic subjunctive'}

def lakara_data(vs):
    rows = [dict(ref=v['ref'], word=p['word'], dhatu=p.get('dhatu', ''), lakara=p.get('lakara', ''),
                 purusha=p.get('purusha', ''), vachana=p.get('vachana', ''), prayoga=p.get('prayoga', 'कर्तरि'))
            for v in vs for p in v['padas'] if p.get('prakara') == 'तिङन्त']
    counts = Counter(r['lakara'] for r in rows)
    ordered = sorted(counts.items(), key=lambda kv: (-kv[1], LAKARA_ORDER.index(kv[0]) if kv[0] in LAKARA_ORDER else 99))
    dhatus = Counter(r['dhatu'] for r in rows).most_common()
    return rows, ordered, dhatus

def cmd_lakara(path, out):
    _, vs = load(path)
    rows, ordered, dhatus = lakara_data(vs)
    os.makedirs(out, exist_ok=True)
    f = os.path.join(out, 'lakara_report.csv')
    with open(f, 'w', newline='', encoding='utf-8-sig') as fh:   # utf-8-sig opens correctly in Excel
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()) if rows else ['ref'])
        w.writeheader(); w.writerows(rows)
    print(f'Finite verbs (tinanta) found: {len(rows)}')
    for k, c in ordered:
        print(f"  {k:9s} {c}   {LAKARA_MEANING.get(k, '')}")
    print('Roots (dhatu): ' + ', '.join(f'{d} ×{c}' for d, c in dhatus))
    print(f'Saved {f}')
    return rows, ordered, dhatus

# ---------------------------------------------------------------- trees
# Karaka (grammatical-relation) trees: head word -> [(dependent, relation)].
# Given here for verse 1.1 as a worked example; add more verses the same way.
KARAKA = {
  '1.1': ('अब्रुवन्', 'क्रिया (लङ्)', {
      'अब्रुवन्': [('मुनयः', 'कर्ता'), ('संपूज्य', 'पूर्वकालिकक्रिया'), ('ब्रूहि', 'उक्तवाक्यम् (कर्म)')],
      'संपूज्य': [('याज्ञवल्क्यम्', 'कर्म')],
      'याज्ञवल्क्यम्': [('योगीश्वरम्', 'विशेषणम्')],
      'ब्रूहि': [('धर्मान्', 'कर्म'), ('नः', 'सम्प्रदानम्'), ('अशेषतः', 'क्रियाविशेषणम्')],
      'धर्मान्': [('वर्णाश्रमेतराणाम्', 'सम्बन्धः (षष्ठी)')],
  }),
}
COLORS = {'सुबन्त': '#DCEBFA', 'तिङन्त': '#FBE3C9', 'कृदन्त': '#E4F2DC', 'अव्यय': '#EDE7F6'}
FONT = 'Noto Sans Devanagari'

def q(s):
    # labels use Graphviz's own \n for line breaks, so only quotes are escaped
    return '"' + s.replace('"', '\\"') + '"'

def wrap(s, width=34):
    out, line = [], ''
    for w in s.split(' '):
        if line and len(line) + len(w) + 1 > width:
            out.append(line); line = w
        else:
            line = (line + ' ' + w).strip()
    out.append(line)
    return '\\n'.join(out)

def wrap_mulam(m):
    return m.replace('। ', '।\\n')

def pada_label(p):
    info = [p.get('prakara', '')]
    if p.get('vibhakti'): info.append(p['vibhakti'] + (' ' + p['vachana'] if p.get('vachana') else ''))
    if p.get('lakara'): info.append(f"{p.get('dhatu','')} · {p['lakara']}")
    if p.get('pratyaya'): info.append(f"{p.get('dhatu','')} + {p['pratyaya']}")
    return p['word'] + '\\n' + '\\n'.join(i for i in info if i)

def structure_dot(v):
    L = ['digraph G {', f'  graph [rankdir=LR, nodesep=0.12, ranksep=0.5, bgcolor="white"];',
         f'  node [fontname="{FONT}", fontsize=13, shape=box, style="rounded,filled", fillcolor="#FFFFFF", color="#7A2020"];',
         '  edge [color="#7A2020", arrowsize=0.6];',
         f'  root [label={q("वाक्यम् " + v["ref"])}, fillcolor="#7A2020", fontcolor="white", fontsize=15];',
         f'  mulam [label={q("मूलम्\\n" + wrap_mulam(v["mulam"]))}, fillcolor="#FFF7E6"];',
         f'  pc [label="पदच्छेदः", fillcolor="#F4F6F8"];',
         f'  anv [label={q("अन्वयः\\n" + wrap(v["anvaya"]))}, fillcolor="#FFF7E6"];',
         '  root -> mulam; root -> pc; root -> anv;']
    for i, p in enumerate(v['padas']):
        L.append(f'  p{i} [label={q(pada_label(p))}, fontsize=11, width=2.6, fillcolor="{COLORS.get(p.get("prakara"), "#FFFFFF")}"];')
        L.append(f'  pc -> p{i};')
    L.append('}')
    return '\n'.join(L)

def karaka_dot(ref):
    head, head_label, deps = KARAKA[ref]
    L = ['digraph K {', '  graph [rankdir=TB, nodesep=0.4, ranksep=0.55, bgcolor="white"];',
         f'  node [fontname="{FONT}", fontsize=14, shape=box, style="rounded,filled", fillcolor="#DCEBFA", color="#2C3E50"];',
         f'  edge [fontname="{FONT}", fontsize=11, color="#2C3E50", fontcolor="#7A2020", arrowsize=0.6];',
         f'  {q(head)} [label={q(head + "\\n" + head_label)}, fillcolor="#FBE3C9"];']
    for h, ds in deps.items():
        for d, rel in ds:
            L.append(f'  {q(h)} -> {q(d)} [label={q(" " + rel)}];')
    L.append('}')
    return '\n'.join(L)

def render(dot_src, base):
    with open(base + '.dot', 'w', encoding='utf-8') as fh: fh.write(dot_src)
    if not shutil.which('dot'):
        return False
    for fmt in ('svg', 'png'):
        args = ['dot', f'-T{fmt}', base + '.dot', '-o', f'{base}.{fmt}']
        if fmt == 'png': args.insert(1, '-Gdpi=150')
        subprocess.run(args, check=True)
    return True

def cmd_trees(path, out):
    _, vs = load(path)
    d = os.path.join(out, 'trees'); os.makedirs(d, exist_ok=True)
    made = 0; ok = True
    for v in vs:
        if not v['padas']: continue
        ok = render(structure_dot(v), os.path.join(d, f"vakyam_{v['ref']}")) and ok; made += 1
        if v['ref'] in KARAKA:
            ok = render(karaka_dot(v['ref']), os.path.join(d, f"karaka_{v['ref']}")) and ok
    print(f'Trees for {made} tagged verse(s) written to {d}' + ('' if ok else ' (.dot only - install Graphviz for pictures)'))

# ---------------------------------------------------------------- html
def svg_inline(base):
    f = base + '.svg'
    if not os.path.exists(f): return ''
    s = open(f, encoding='utf-8').read()
    return s[s.find('<svg'):]

def cmd_html(path, out):
    name, vs = load(path)
    tdir = os.path.join(out, 'trees')
    rows, ordered, dhatus = lakara_data(vs)
    data = []
    for v in vs:
        data.append(dict(v, tree=svg_inline(os.path.join(tdir, f"vakyam_{v['ref']}")),
                         karaka=svg_inline(os.path.join(tdir, f"karaka_{v['ref']}"))))
    stats = dict(verses=len(vs), done=sum(is_done(v) for v in vs),
                 words=sum(len(v['padas']) for v in vs),
                 prakara=Counter(p.get('prakara', '—') for v in vs for p in v['padas']).most_common(),
                 lakara=[(k, c, LAKARA_MEANING.get(k, '')) for k, c in ordered],
                 dhatus=dhatus, verbs=rows)
    tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'template.html'), encoding='utf-8').read()
    page = (tpl.replace('/*__DATA__*/null', json.dumps(data, ensure_ascii=False).replace('</', '<\\/'))
               .replace('/*__STATS__*/null', json.dumps(stats, ensure_ascii=False))
               .replace('__TITLE__', html.escape(name)))
    os.makedirs(out, exist_ok=True)
    f = os.path.join(out, 'index.html')
    open(f, 'w', encoding='utf-8').write(page)
    print(f'Web page written to {f}')

# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description='Yajnavalkya Smriti XML tools')
    ap.add_argument('command', choices=['validate', 'stats', 'search', 'lakara', 'trees', 'html', 'all'])
    ap.add_argument('file'); ap.add_argument('word', nargs='?')
    ap.add_argument('--out', default='output')
    a = ap.parse_args()
    if a.command == 'search':
        if not a.word: sys.exit('Give a word to search for.')
        return cmd_search(a.file, a.out, a.word)
    if a.command == 'all':
        if not cmd_validate(a.file, a.out): sys.exit(1)
        print(); cmd_stats(a.file, a.out); print(); cmd_lakara(a.file, a.out)
        print(); cmd_trees(a.file, a.out); cmd_html(a.file, a.out); return
    {'validate': cmd_validate, 'stats': cmd_stats, 'lakara': cmd_lakara,
     'trees': cmd_trees, 'html': cmd_html}[a.command](a.file, a.out)

if __name__ == '__main__':
    main()
