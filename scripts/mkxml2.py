import re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from autopada import padas as auto_padas
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape, quoteattr
from indic_transliteration import sanscript as s
src, outdir, demo = sys.argv[1], sys.argv[2], sys.argv[3]
lines = open(src, encoding='utf8').read().splitlines()

FIXES = {  # obvious typos in the e-text, corrected (listed in README)
 'Yj_1.155': ('noccchiṣṭo','nocchiṣṭo'),
 'Yj_1.216': ('devātithiarcanakṛte','devātithyarcanakṛte'),
 'Yj_3.178': ('īśravaḥ','īśvaraḥ'),
 'Yj_3.297': ('strīmām','strīṇām'),
 'Yj_3.323': ('kṛṣne','kṛṣṇe'),
 'Yj_3.334': ('yājñavaklyo','yājñavalkyo'),
 'Yj_2.238': ('ādhānay āciteṣu','ādhānayāciteṣu'),
}
CONS = set('kgṅcjñṭḍṇtdnpbmyrlvśṣsh')
VOW = ('a','ā','i','ī','u','ū','ṛ','ṝ','e','o')
def join_sandhi(half):
    half = re.sub(r'-\s+', '', half)          # compound split across pada
    half = re.sub(r"\s+'", "'", half)          # avagraha joins previous word
    w = half.split()
    out = [w[0]] if w else []
    for x in w[1:]:
        if out[-1][-1] in CONS:
            out[-1] += x                       # consonant-final word joins the next (as in printed editions)
        else:
            out.append(x)
    return ' '.join(out)
def deva(t): return s.transliterate(t, s.IAST, s.DEVANAGARI)

ADH = {'1':'आचाराध्यायः','2':'व्यवहाराध्यायः','3':'प्रायश्चित्ताध्यायः'}
verses = []; prak = None; buf = []
for raw in lines:
    l = raw.strip()
    m = re.match(r'\[(\d+)\.?\s*([^\]]+prakaraṇam)\]$', l)
    if m: prak = (m.group(1), m.group(2)); continue
    if not l or l.startswith('['): continue
    if prak is None: continue
    buf.append(l)
    mm = re.search(r'//\s*(Yj_([123])\.([\d]+(?:A|:\d+)?))\s*//\s*$', l)
    if mm:
        text = ' '.join(buf); buf = []
        vid, adh, num = mm.groups()
        text = re.sub(r'//\s*Yj_[^/]+//\s*$', '', text).strip()
        if vid in FIXES:
            a, b = FIXES[vid]; assert a in text, vid; text = text.replace(a, b)
        halves = [h.strip() for h in re.split(r'\s/\s|//', text) if h.strip()]
        dev = [deva(join_sandhi(h)) for h in halves]
        mulam = '। '.join(dev) + '॥'
        verses.append(dict(id=vid, adh=adh, num=num, prak=prak, mulam=mulam, padas=auto_padas(text)))

DEMO = {}
for v in ET.parse(demo).getroot().iter('vakyam'):
    raw = ET.tostring(v, encoding='unicode').strip()
    DEMO[f"{v.get('adhyaya')}.{v.get('sankhya')}"] = raw

def vak(v):
    ref = f"{v['adh']}.{v['num']}"
    if ref in DEMO:
        L = DEMO[ref].splitlines()
        return ['      ' + L[0]] + L[1:]
    o = [f'      <vakyam adhyaya="{v["adh"]}" sankhya="{v["num"]}">',
         f'        <mulam>{escape(v["mulam"])}</mulam>',
         '        <padacheda auto="yes">']
    for w, f in v['padas']:
        o.append(f'          <padam check="yes">{escape(w)}</padam>' if f else f'          <padam>{escape(w)}</padam>')
    o += ['        </padacheda>', '        <anvaya></anvaya>', '      </vakyam>']
    return o

def build(vs, member, label):
    o = ['<?xml version="1.0" encoding="UTF-8"?>',
         f'<!-- Yajnavalkya Smriti XML tagging project (PGDSCL)',
         f'     Member: {member}   Portion: {label}   Verses: {len(vs)}',
         '     Source: digital e-text, converted from IAST to Devanagari. Proofread every <mulam> against the printed edition.',
         '     <padacheda auto="yes"> = draft word split made automatically from the e-text word divisions. Check every one;',
         '     words marked check="yes" have an ending the rules could not decide (-a: -e or -aḥ? / -ā: -ā or -āḥ?).',
         '     Vowel-sandhi joins and compounds are left as one word: split them where needed. Then write the <anvaya>.',
         '     Verses 1.1-1.9 are fully tagged by hand as the model. -->',
         '<grantha nama="याज्ञवल्क्यस्मृतिः">']
    cur_a = cur_p = None
    for v in vs:
        if v['adh'] != cur_a:
            if cur_p: o.append('    </prakaranam>')
            if cur_a: o.append('  </adhyayah>')
            cur_a = v['adh']; cur_p = None
            o.append(f'  <adhyayah sankhya="{cur_a}" nama={quoteattr(ADH[cur_a])}>')
        if v['prak'] != cur_p:
            if cur_p: o.append('    </prakaranam>')
            cur_p = v['prak']
            o.append(f'    <prakaranam sankhya="{cur_p[0]}" nama={quoteattr(deva(cur_p[1]))}>')
        o += vak(v)
    o += ['    </prakaranam>', '  </adhyayah>', '</grantha>', '']
    return '\n'.join(o)

def idx(vid): return next(i for i,v in enumerate(verses) if v['id']==vid)
parts = [('01_Rooma','Rooma','Yj_1.1','Yj_1.181'),
 ('02_Tejaswini','Tejaswini','Yj_1.182','Yj_1.368'),
 ('03_Bolli_Sathyam','Bolli Sathyam','Yj_2.1','Yj_2.149'),
 ('04_Ravi_Sharma','Ravi Sharma','Yj_2.150','Yj_2.307'),
 ('05_Vishnu_Narayana','Vishnu Narayana','Yj_3.1','Yj_3.167'),
 ('06_G_Naveen_Chary','G. Naveen Chary','Yj_3.168','Yj_3.334')]
os.makedirs(outdir, exist_ok=True)
total = 0
for fn, mem, a, b in parts:
    vs = verses[idx(a):idx(b)+1]; total += len(vs)
    label = f'{a[3:]}–{b[3:]}'
    name = f'{fn}_{a[3:]}-{b[3:]}.xml'
    open(os.path.join(outdir, name), 'w', encoding='utf8').write(build(vs, mem, label))
    print(name, len(vs))
open(os.path.join(outdir, '00_Full_Yajnavalkya_Smriti.xml'),'w',encoding='utf8').write(build(verses,'Whole team','1.1–3.334'))
print('total', total, len(verses))
