#!/usr/bin/env python3
"""
chandas.py - metrical analysis (छन्दोविचार) of every shloka, computed from the text.

  pip install indic_transliteration
  python scripts/chandas.py                 # adds/updates <Chandas> in data/Yajnavalkya_Smriti.xml
  python scripts/chandas.py --report        # only print a summary

For each half-verse (ending in । or ॥) the syllables are marked laghu (।) or guru (ऽ):
a syllable is guru if its vowel is long (ā ī ū ṝ e ai o au), or it is followed by
anusvāra / visarga, or by two or more consonants (saṃyoga, also across word boundaries).
The last syllable of a pāda is free (anceps).

  Anuṣṭubh (8 syllables per pāda): even pādas need syllables 5-6-7 = । ऽ ।
    odd pāda 5-6-7 = । ऽ ऽ  -> पथ्या ;  ।।। न-विपुला ; ऽ।। भ-विपुला ; ऽऽऽ म-विपुला ; ऽ।ऽ र-विपुला
  Triṣṭubh (11 per pāda): इन्द्रवज्रा  ऽऽ।ऽऽ।।ऽ।ऽऽ , उपेन्द्रवज्रा  ।ऽ।ऽऽ।।ऽ।ऽऽ , a mix = उपजाति
"""
import argparse, os, re, sys
import xml.etree.ElementTree as ET
from collections import Counter

try:
    from indic_transliteration import sanscript
except ImportError:
    sys.exit("Please run:  pip install indic_transliteration")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XML = os.path.join(ROOT, 'data', 'Yajnavalkya_Smriti.xml')

VOWELS = ['ai', 'au', 'ā', 'ī', 'ū', 'ṝ', 'ḹ', 'a', 'i', 'u', 'ṛ', 'ḷ', 'e', 'o']
LONG = {'ā', 'ī', 'ū', 'ṝ', 'ḹ', 'e', 'ai', 'o', 'au'}
ASP = ['kh', 'gh', 'ch', 'jh', 'ṭh', 'ḍh', 'th', 'dh', 'ph', 'bh']


def phonemes(iast):
    # keep word boundaries as '_' so that a + u across words (hiatus) is not read as 'au'
    s = re.sub(r"\s+", '_', iast.lower().strip())
    s = re.sub(r"[^a-zāīūṛṝḷḹṃḥṅñṭḍṇśṣ_]", '', s)
    out, i = [], 0
    while i < len(s):
        if s[i] == '_':
            i += 1; continue
        two = s[i:i + 2]
        if two in ('ai', 'au'):
            out.append(('V', two)); i += 2; continue
        if two in ASP:
            out.append(('C', two)); i += 2; continue
        c = s[i]
        if c in VOWELS:
            out.append(('V', c))
        elif c in 'ṃḥ':
            out.append(('M', c))
        else:
            out.append(('C', c))
        i += 1
    return out


def weights(iast):
    ph = phonemes(iast)
    res = []
    for k, (t, v) in enumerate(ph):
        if t != 'V':
            continue
        j, cons, mark = k + 1, 0, False
        while j < len(ph) and ph[j][0] != 'V':
            if ph[j][0] == 'M':
                mark = True
            else:
                cons += 1
            j += 1
        res.append('G' if (v in LONG or mark or cons >= 2) else 'L')
    return ''.join(res)


SYM = {'G': 'ऽ', 'L': '।'}
VIPULA = {'LGG': 'पथ्या', 'LLL': 'न-विपुला', 'GLL': 'भ-विपुला', 'GGG': 'म-विपुला', 'GLG': 'र-विपुला'}
INDRA, UPENDRA = 'GGLGGLLGLG', 'LGLGGLLGLG'      # first 10 syllables (11th is free)


def analyse(mulam):
    halves = [h for h in re.split(r'[।॥|]+', mulam) if h.strip()]
    pats = [weights(sanscript.transliterate(h, sanscript.DEVANAGARI, sanscript.IAST)) for h in halves]
    lens = [len(p) for p in pats]
    if all(n == 16 for n in lens):
        kinds, ok = [], True
        for p in pats:
            odd, even = p[:8], p[8:]
            kinds.append(VIPULA.get(odd[4:7], 'अनियमित'))
            ok &= even[4:7] == 'LGL'
        kind = 'पथ्या' if all(k == 'पथ्या' for k in kinds) else ', '.join(sorted(set(kinds), key=kinds.index))
        name = 'अनुष्टुप्' if ok and 'अनियमित' not in kinds else 'अनुष्टुप् (अनियमित)'
        padas = [p[i:i + 8] for p in pats for i in (0, 8)]
        return name, kind, padas
    if all(n == 22 for n in lens):
        padas = [p[i:i + 11] for p in pats for i in (0, 11)]
        tags = ['I' if q[:10] == INDRA else 'U' if q[:10] == UPENDRA else '?' for q in padas]
        if '?' in tags:
            return 'त्रिष्टुभ्', 'अनियमित', padas
        name = 'इन्द्रवज्रा' if set(tags) == {'I'} else 'उपेन्द्रवज्रा' if set(tags) == {'U'} else 'उपजाति'
        return 'त्रिष्टुभ्', name, padas
    return 'अनिर्धारित', f"अक्षर {'+'.join(map(str, lens))}", pats


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--xml', default=XML)
    ap.add_argument('--report', action='store_true')
    a = ap.parse_args()
    src = open(a.xml, encoding='utf-8').read()
    head = src[:src.index('<Dharmashastra')]
    root = ET.fromstring(src[len(head):])
    count = Counter()
    for sh in root.iter('Shloka'):
        name, kind, padas = analyse(sh.findtext('SanskritText') or '')
        count[(name, kind)] += 1
        if a.report:
            continue
        for old in sh.findall('Chandas'):
            sh.remove(old)
        el = ET.Element('Chandas', name=name, type=kind, source='computed',
                        pattern=' | '.join(''.join(SYM[c] for c in q) for q in padas))
        # place after Anvaya
        kids = list(sh)
        pos = next((i + 1 for i, k in enumerate(kids) if k.tag == 'Anvaya'), len(kids))
        sh.insert(pos, el)
    for (n, k), c in count.most_common():
        print(f"{c:>5}  {n} — {k}")
    if not a.report:
        ET.indent(root, '  ')
        with open(a.xml, 'w', encoding='utf-8') as f:
            f.write(head + ET.tostring(root, encoding='unicode') + '\n')
        print('updated', a.xml)


if __name__ == '__main__':
    main()
