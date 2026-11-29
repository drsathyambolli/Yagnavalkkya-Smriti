"""Draft padaccheda for every verse from the digital e-text.
The e-text already separates words wherever the sandhi allows; this script splits on
those spaces and undoes the regular word-final sandhi changes (pausal forms)."""
import re
from indic_transliteration import sanscript as s

VOICED_OR_VOWEL = re.compile(r"^(?:[aāiīuūṛṝeo]|ai|au|g|gh|j|jh|ḍ|ḍh|d|dh|b|bh|ṅ|ñ|ṇ|n|m|y|r|l|v|h|')")
VOWEL = re.compile(r"^[aāiīuūṛṝeo]")
O_KEEP = {'atho', 'aho', 'ho', 'bho', 'no'}      # 'no' handled separately below
R_KEEP = {'punar', 'antar', 'prātar', 'svar', 'ahar', 'dvār'}

def pausal(w, nxt):
    """Return the pausal (dictionary) form of word-final w given the next word."""
    if w.endswith('ṃ'):
        return w[:-1] + 'm'
    m = re.search(r'ṃ[sś]$', w)                 # devāṃs tarpayed -> devān
    if m:
        return w[:-2] + 'n'
    if w[-1:] in 'sśṣ':                          # kṛṣṇas tasmin, vasiṣṭhaś ca
        return w[:-1] + 'ḥ'
    if w == 'no':
        return 'naḥ'
    if w.endswith('o') and w not in O_KEEP and nxt is not None and VOICED_OR_VOWEL.match(nxt):
        return w[:-1] + 'aḥ'                     # munayo 'bruvan -> munayaḥ
    if w.endswith('r') and w not in R_KEEP and len(w) > 1 and w[-2] not in 'aā':
        return w[:-1] + 'ḥ'                      # agnir, dvir -> agniḥ, dviḥ
    for a, b in (('nn', 'n'), ('ṅṅ', 'ṅ'), ('ṇṇ', 'ṇ')):
        if w.endswith(a) and nxt is not None and VOWEL.match(nxt):
            return w[:-1]                        # japann āsīta -> japan
    if w[-1:] in 'dgḍb':                         # yad yogena -> yat
        return w[:-1] + {'d': 't', 'g': 'k', 'ḍ': 'ṭ', 'b': 'p'}[w[-1]]
    if w[-1:] in 'cjl':                          # tac ca, tal labhet -> tat
        return w[:-1] + 't'
    if w.endswith('ñ'):                          # sarvāñ jayet -> sarvān
        return w[:-1] + 'n'
    if w.endswith('āv') and nxt is not None and VOWEL.match(nxt):
        return w[:-2] + 'au'                     # asāv aham -> asau
    if w.endswith('āy') and nxt is not None and VOWEL.match(nxt):
        return w[:-2] + 'ai'
    if w.endswith('y') and len(w) > 1 and nxt is not None and VOWEL.match(nxt):
        return w[:-1] + 'i'                      # ity uktvā -> iti
    if w.endswith('v') and len(w) > 1 and nxt is not None and VOWEL.match(nxt):
        return w[:-1] + 'u'                      # tv ete -> tu
    return w

VOICED_CONS = re.compile(r"^(?:g|j|ḍ|d|b|ṅ|ñ|ṇ|n|m|y|r|l|v|h)")
SA = {'sa': 'saḥ', 'eṣa': 'eṣaḥ'}

def flagged(orig, nxt, w):
    """(word, needs_check): mark endings the rules cannot decide."""
    if orig in SA and nxt is not None and not VOWEL.match(nxt):
        return SA[orig], False
    if nxt is not None and VOWEL.match(nxt):
        if orig.endswith('ā'):
            return orig + 'ḥ', False            # ā + vowel left apart = lost visarga
        if orig.endswith('a'):
            return w, True                       # could be -e or -aḥ
    if orig.endswith('n') and nxt is not None and nxt[:1] in ('n', 'm'):
        return w, True                           # -n or -t before a nasal
    if orig.endswith('ā') and not orig.endswith('tvā') and nxt is not None and VOICED_CONS.match(nxt):
        return w, True                           # feminine -ā or -āḥ
    return w, False

JOINS = {'caiva': ['ca', 'eva'], 'tathaiva': ['tathā', 'eva'], 'naiva': ['na', 'eva'],
         'yathaiva': ['yathā', 'eva'], 'caivam': ['ca', 'evam'], 'cāpi': ['ca', 'api'],
         'cāpy': ['ca', 'api'], 'vāpi': ['vā', 'api'], 'vāpy': ['vā', 'api'],
         'tathāpi': ['tathā', 'api'], 'tathāpy': ['tathā', 'api'], 'caivāpy': ['ca', 'eva', 'api'],
         'caivāpi': ['ca', 'eva', 'api'], 'hy': ['hi'], 'cāsya': ['ca', 'asya'], 'cāpaḥ': ['ca', 'āpaḥ']}

def split_half(half):
    half = re.sub(r'-\s+', '', half)             # compound broken across pāda
    toks, fixed = [], set()
    for t in half.split():
        if t in JOINS:
            for p in JOINS[t]:
                fixed.add(len(toks)); toks.append(p)
        else:
            toks.append(t)
    for i in range(len(toks) - 1):              # tad dhi -> tat hi
        if toks[i].endswith('d') and toks[i + 1] == 'dhi':
            toks[i + 1] = 'hi'
    words = []
    for i, t in enumerate(toks):
        if t.startswith("'"):
            t = 'a' + t[1:]                      # avagraha restores initial a
        words.append(t)
    out = []
    for i, w in enumerate(words):
        nxt = toks[i + 1] if i + 1 < len(toks) else None
        # t + ś -> c ch: pūrvāc chreyān -> pūrvāt śreyān
        if nxt and nxt.startswith('ch') and w.endswith('c'):
            words[i + 1] = 'ś' + nxt[2:]
            out.append((w[:-1] + 't', False)); continue
        if i in fixed:
            out.append((w, False)); continue
        out.append(flagged(w, nxt, pausal(w, nxt)))
    return out

def padas(text_iast):
    halves = [h for h in re.split(r'\s/\s|//', text_iast) if h.strip()]
    res = []
    for h in halves:
        res += split_half(h.strip())
    return [(s.transliterate(w, s.IAST, s.DEVANAGARI), f) for w, f in res if w]
