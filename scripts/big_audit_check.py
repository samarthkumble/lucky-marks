# A second, separate count in Python. Shares no code with the TypeScript audit.
import re,sys,json,random,xml.etree.ElementTree as ET
from fractions import Fraction as F
from math import gcd
from decimal import Decimal
random.seed(5)
U='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
T=dict(zip('twenty thirty forty fifty sixty seventy eighty ninety'.split(),range(20,100,10)))
def nums(t):
    t=t.lower().replace('\u2019',"'"); r=[]
    one='|'.join(U[1:10]); ten='|'.join(T); teen='|'.join(reversed(U))
    def val(w): p=re.split('[- ]',w); return U.index(p[0]) if p[0] in U else T[p[0]]+(U.index(p[1]) if len(p)>1 else 0)
    t=re.sub(rf'\b({one}) hundred(?: (?:and )?((?:{ten})(?:[- ](?:{one}))?|{teen}))?\b',lambda m:str(U.index(m.group(1))*100+(val(m.group(2)) if m.group(2) else 0)),t)
    toks=re.findall(r'\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+|\d+|\.\d+|[a-z]+',t); i=0
    while i<len(toks):
        w=toks[i]
        if w[0].isdigit() or w[0]=='.': r.append(F(w.replace(',','')))
        elif w in T:
            if i+1<len(toks) and toks[i+1] in U[1:10] and re.search(w+r'[- ]'+toks[i+1],t): r.append(F(T[w]+U.index(toks[i+1]))); i+=1
            else: r.append(F(T[w]))
        elif w in U: r.append(F(U.index(w)))
        i+=1
    return list(dict.fromkeys(r))
def L(a,b): return a*b//gcd(a,b)
class G:  # tiny calculator, recursive descent
    def __init__(s,x,env): s.t=re.findall(r'\d+(?:\.\d+)?|\.\d+|GCD|LCM|[-+*/(),]',x); s.i=0; s.e=env
    def pk(s): return s.t[s.i] if s.i<len(s.t) else None
    def nx(s): s.i+=1; return s.t[s.i-1]
    def ex(s):
        v=s.tm()
        while s.pk() in('+','-'): v=v+s.tm() if s.nx()=='+' else v-s.tm()
        return v
    def tm(s):
        v=s.at()
        while s.pk() in('*','/'): v=v*s.at() if s.nx()=='*' else v/s.at()
        return v
    def at(s):
        w=s.nx()
        if w=='-': return -s.at()
        if w=='(':
            v=s.ex(); assert s.nx()==')'; return v
        if w in('GCD','LCM'):
            assert s.nx()=='('; a=[s.ex()]
            while s.pk()==',': s.nx(); a.append(s.ex())
            assert s.nx()==')' and all(x.denominator==1 and x>0 for x in a)
            v=int(a[0])
            for y in a[1:]: v=gcd(v,int(y)) if w=='GCD' else L(v,int(y))
            return F(v)
        v=F(w); return s.e.get(v,v)
def ev(x,env={}):
    g=G(x,env); v=g.ex(); assert g.i==len(g.t); return v
def sums(ns):
    out=[(('c',a),lambda e,a=a:e[a]) for a in ns]
    for a in ns:
        for b in ns:
            if a==b: continue
            if a<b: out+=[(('+',a,b),lambda e,a=a,b=b:e[a]+e[b]),(('*',a,b),lambda e,a=a,b=b:e[a]*e[b])]
            out+=[(('-',a,b),lambda e,a=a,b=b:e[a]-e[b]),(('/',a,b),lambda e,a=a,b=b:e[a]/e[b] if e[b] else None)]
    return out
used=0;S=set();C=set();ids=[]
for p in ET.parse(sys.argv[1]).getroot().iter('Problem'):
    fo=(p.findtext('Formula')or'').replace('[','(').replace(']',')').strip(); an=p.findtext('Answer')or''
    m=re.match(r'^([^=;:<>]+)=\s*(-?[\d.,]+)\s*%?\s*$',fo); a=re.match(r'^\s*\$?(-?[\d,]*\.?\d+)',an)
    if not m or not a: continue
    x=m.group(1)
    if re.search('[A-Za-z]',x.replace('GCD','').replace('LCM','')): continue
    if not re.search('GCD|LCM',x): x=re.sub(r'(?<=\d),(?=\d{3}(?!\d))','',x)
    try: v=ev(x)
    except Exception: continue
    if v<=0 or abs(v-F(a.group(1).replace(',','')))>F(1,10**9): continue
    ns=nums((p.findtext('Body')or'')+' '+(p.findtext('Question')or''))
    inf=[F(t) for t in re.findall(r'\d+(?:\.\d+)?|\.\d+',x)]
    if not any(n in ns for n in inf): continue
    used+=1;ids.append(p.get('ID'))
    home={n:n for n in ns}
    for k,f in sums(ns):
        if f(home)!=v: continue
        if k[0] in '*/' and (k[2]==1 or (k[0]=='*' and k[1]==1)): continue
        parts=x.replace(' ','').split('+')
        if k[0]=='*' and len(parts)>1 and len(set(parts))==1 and {k[1],k[2]}=={F(parts[0]),F(len(parts))}: continue
        # same as the right method for other numbers? then it is right working
        same=True;tries=0
        while tries<40:
            e={n:F(random.randint(2,60)) for n in ns}
            try: w=ev(x,e)
            except Exception: 
                tries+=1; continue
            tries+=1
            if f(e)!=w: same=False;break
        if not same: (C if k[0]=='c' else S).add(p.get('ID'))
print('python: used',used,'sum',len(S),'copy',len(C),'either',len(S|C))
d=json.load(open(sys.argv[2])); J={r['id']:r for r in d['rows']}
js=set(i for i,r in J.items() if r['sums']);jc=set(i for i,r in J.items() if r['copies'])
print('ids only in one:',sorted(set(ids)^set(J))[:20],'sum diff',sorted(js^S)[:20],'copy diff',sorted(jc^C)[:20])
out={'nluds-'+x for x in '0018 0020 0609 1698 2184 0687 0691 1003 1511 2226 2228 2259'.split()}
print('after taking out',len(out),': either',len((S|C)-out),'same set:',((S|C)-out)==(js|jc))
bad=[]
for i,r in J.items():
    if not r['fix']: continue
    x=r['right'].replace('gcd','GCD').replace('lcm','LCM'); nm='abcdefghijk'
    env={k:F(v) for k,v in zip(nm,r['fix'])}
    y=re.sub(r'\b([a-k])\b',lambda m:'('+str(env[m.group(1)].numerator)+'/'+str(env[m.group(1)].denominator)+')' if env[m.group(1)].denominator!=1 else str(env[m.group(1)].numerator),x)
    v=ev(y); hit=False; ks=list(env)
    def put(e): return re.sub(r'\b([a-k])\b',lambda m:'('+str(e[m.group(1)].numerator)+'/'+str(e[m.group(1)].denominator)+')' if e[m.group(1)].denominator!=1 else str(e[m.group(1)].numerator),x)
    for k,f in sums(ks):
        if f(env)!=v: continue
        if k[0] in '*/' and (F(r['numbers'][ks.index(k[2])])==1 or (k[0]=='*' and F(r['numbers'][ks.index(k[1])])==1)): continue
        diff=False
        for _ in range(40):
            e={q:F(random.randint(2,60)) for q in ks}
            try: w=ev(put(e))
            except Exception: continue
            if f(e)!=w: diff=True;break
        if diff: hit=True
    if hit: bad.append((i,y,str(v),r['numbers'],r['fix']))
print('repairs checked',sum(1 for r in J.values() if r['fix']),'still lucky by the second program:',len(bad),bad[:8])
