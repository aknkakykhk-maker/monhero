# 歌詞(行ごと)を音声認識の結果(単語ごとの時刻)に字の単位で合わせる。
# 使い方: python3 align.py <歌詞.txt> <出力.json> <認識1.json> [<認識2.json> ...](先に書いた認識ほど優先)
import sys, json, re, difflib, statistics
lyr_path, out_path, runs = sys.argv[1], sys.argv[2], sys.argv[3:]
lines=[l.rstrip('\n') for l in open(lyr_path,encoding='utf-8') if l.strip()]
SKIP=re.compile(r'[\s　、。，．,.!！?？「」『』（）()〜~…‥—―\-・♡“”"\'’:：]')
def norm(c):
    c=c.lower()
    o=ord(c)
    if 0x30A1<=o<=0x30F6: c=chr(o-0x60)  # カタカナ→ひらがな
    return c
# 歌詞の字(合わせに使う字だけ)と、その字が何行目の何字目か
lchars=[]; lpos=[]
for li,l in enumerate(lines):
    for ci,c in enumerate(l):
        if SKIP.match(c): continue
        lchars.append(norm(c)); lpos.append((li,ci))
anchors=[None]*len(lchars)
for run in runs:
    segs=json.load(open(run,encoding='utf-8'))
    rch=[]; rt=[]
    for s in segs:
        for w in s.get('words',[]):
            t=[c for c in w['w'] if not SKIP.match(c)]
            if not t: continue
            d=(w['e']-w['s'])/len(t)
            for k,c in enumerate(t): rch.append(norm(c)); rt.append(w['s']+d*k)
    sm=difflib.SequenceMatcher(None,lchars,rch,autojunk=False)
    for a,b,n in sm.get_matching_blocks():
        if n<2: continue  # 1字だけの偶然の一致は使わない
        for k in range(n):
            if anchors[a+k] is None: anchors[a+k]=rt[b+k]
# 同じ行の中で、ほかの字の時刻から5秒以上離れた錨は外す(手がかり付きの認識は頭の字の時刻がずれることがある)
for li in range(len(lines)):
    idx=[k for k,(a,_) in enumerate(lpos) if a==li and anchors[k] is not None]
    if len(idx)>=3:
        med=statistics.median(anchors[k] for k in idx)
        for k in idx:
            if abs(anchors[k]-med)>5: anchors[k]=None
# 時刻が前へ戻る錨は外す(前後の並びを守る)
# 時刻が前へ戻らない最長の並び(最長増加列)だけを残す。1つ外れた錨があとの正しい錨を消さないように
import bisect
idx=[i for i,t in enumerate(anchors) if t is not None]
tails=[]; tails_i=[]; prev={}
for i in idx:
    t=anchors[i]; p=bisect.bisect_right(tails,t)
    prev[i]=tails_i[p-1] if p>0 else None
    if p==len(tails): tails.append(t); tails_i.append(i)
    else: tails[p]=t; tails_i[p]=i
keep=set(); k=tails_i[-1] if tails_i else None
while k is not None: keep.add(k); k=prev[k]
for i in idx:
    if i not in keep: anchors[i]=None
known=[i for i,t in enumerate(anchors) if t is not None]
if not known: sys.exit('no anchors')
times=[None]*len(anchors)
for i in range(len(anchors)):
    if anchors[i] is not None: times[i]=anchors[i]; continue
    prev=max([k for k in known if k<i],default=None); nxt=min([k for k in known if k>i],default=None)
    if prev is not None and nxt is not None: times[i]=anchors[prev]+(anchors[nxt]-anchors[prev])*(i-prev)/(nxt-prev)
    elif prev is not None: times[i]=anchors[prev]+0.25*(i-prev)
    else: times[i]=max(0,anchors[nxt]-0.25*(nxt-i))
# 行ごとにまとめる。字の時刻(ms)は表示する字すべてに付ける(記号は次の字と同じ時刻)
out=[]; matched=0
for li,l in enumerate(lines):
    idx=[k for k,(a,_) in enumerate(lpos) if a==li]
    m=sum(1 for k in idx if anchors[k] is not None); matched+=m
    per={lpos[k][1]:times[k] for k in idx}
    ks=[]; nextt=None
    for ci in range(len(l)-1,-1,-1):
        if ci in per: nextt=per[ci]
        ks.append(nextt)
    ks=ks[::-1]
    fill=next((x for x in ks if x is not None),0)
    ks=[x if x is not None else fill for x in ks]
    out.append({'s':l,'t':round(ks[0]*1000),'k':[round(x*1000) for x in ks],'match':round(m/max(1,len(idx)),2)})
json.dump(out,open(out_path,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print('lines',len(out),'anchored chars',matched,'/',len(lchars))
for o in out: print(f"{o['t']/1000:7.2f} {o['match']:.2f} {o['s']}")
