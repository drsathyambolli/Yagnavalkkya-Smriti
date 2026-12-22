"""Build app/data/sutras.json: every Pāṇinian sūtra cited in the grammar layers, with its
text, word split, anuvṛtti, adhikāra, English meaning, Kāśikā and Siddhāntakaumudī.

Source: the sūtra data of ashtadhyayi.com (github.com/ashtadhyayi-com/data, folder sutraani).
    git clone --depth 1 https://github.com/ashtadhyayi-com/data /tmp/ashd
    python scripts/build_sutras.py /tmp/ashd/sutraani
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSES = os.path.join(ROOT, 'app', 'data', 'verses.json')
OUT = os.path.join(ROOT, 'app', 'data', 'sutras.json')
DIG = str.maketrans('०१२३४५६७८९', '0123456789')
NUM = re.compile(r'\b(\d)\.(\d)\.(\d{1,3})\b')
TYPES = {'S': 'संज्ञा', 'V': 'विधिः', 'P': 'परिभाषा', 'AT': 'अतिदेशः', 'AD': 'अधिकारः'}


def cited():
    nums = set()
    for v in json.load(open(VERSES, encoding='utf-8'))['verses']:
        for g in v['vyak'] + v['sandhi'] + v['samasa']:
            nums.update(NUM.findall((g.get('sutra') or '').translate(DIG)))
    return nums


def refs(field):
    """'षष्ठी$11049##स्थाने$11049' or 'पदस्य$8$1$16##…' -> [[word, 'a.p.n'], …]"""
    out = []
    for part in filter(None, field.split('##')):
        bits = part.split('$')
        if len(bits) == 2 and len(bits[1]) == 5:
            i = bits[1]
            out.append([bits[0], f'{i[0]}.{i[1]}.{int(i[2:])}'])
        elif len(bits) >= 4:
            out.append([bits[0], '.'.join(bits[1:4])])
    return out


def main(src):
    load = lambda f: json.load(open(os.path.join(src, f), encoding='utf-8'))
    data = {x['i']: x for x in load('data.txt')['data']}
    en, vasu, ka, sk = load('sutrartha_english.txt'), load('vasu_english_summary.txt'), load('kashika.txt'), load('kaumudi.txt')
    out, missing = {}, []
    for a, p, n in sorted(cited(), key=lambda t: tuple(map(int, t))):
        key, i = f'{a}.{p}.{n}', f'{a}{p}{int(n):03d}'
        x = data.get(i)
        if not x:
            missing.append(key)
            continue
        t, tn = (x['type'].split('$') + ['', ''])[:2]
        out[key] = {
            's': x['s'], 't': TYPES.get(t, t), 'tn': tn,
            'pc': [[b[0], b[2], b[3]] for b in (w.split('$') for w in x['pc'].split('##')) if len(b) >= 4],
            'an': refs(x.get('an', '')), 'ad': refs(x.get('ad', '')), 'ss': x.get('ss', '').strip(),
            'en': en.get(i) or vasu.get(i) or '', 'ka': ka.get(i, ''), 'sk': sk.get(i, ''),
        }
    assert out, 'no sūtras found — check the source folder'
    json.dump({'source': 'ashtadhyayi.com (github.com/ashtadhyayi-com/data)', 'sutras': out},
              open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(out)} sūtras written to {OUT}' + (f'; not found: {", ".join(missing)}' if missing else ''))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ashd/sutraani')
