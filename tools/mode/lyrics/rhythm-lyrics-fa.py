# 歌詞の字を、音の波形そのものに強制的に合わせる(音声認識の書き起こしに頼らないので、早口・英語まじり・聞き違いに強い)。
# 使い方: python3 rhythm-lyrics-fa.py <音源(声だけに分けた物がよい)> <歌詞.txt> <出力.json> [<読み.txt>] [<始まり秒> <終わり秒>]
#   読み.txt … 歌詞.txt と同じ行数で、行ごとの読み。「表記|よみ」を空白で区切る(例: 二鷹|にたか)。無ければ pykakasi で読みを作る
# 要る物: torch torchaudio(MMS_FA のモデルは初回に取り寄せる) pykakasi soundfile。音源は外へ送らない。
# 声だけに分けるのは demucs(-n htdemucs --two-stems vocals)。出力の形は aligned/ と同じ({s,t,k,match})。match は字の合い具合(0〜1)の平均
import sys, os, json, re, subprocess, numpy as np, torch, torchaudio
import pykakasi
args=sys.argv[1:]
src,lyr,out=args[:3]; rest=args[3:]
yomi=rest.pop(0) if rest and rest[0].endswith('.txt') else None
t0,t1=(float(rest[0]),float(rest[1])) if len(rest)>=2 else (0.0,None)
torch.set_num_threads(3)
bundle=torchaudio.pipelines.MMS_FA
CACHE=os.environ.get('MH_FA_CACHE')  # 波形の読み取りを取り置くファイル(.npy)。あれば読むだけなので、読みを直して合わせ直すのが数秒で済む
CACHED=bool(CACHE and os.path.exists(CACHE))
model=None if CACHED else bundle.get_model(with_star=False).eval(); D=bundle.get_dict(star=None); STAR=len(D)  # STAR=行と行の間の、歌詞に無い声(合いの手・息)を受ける印
pcm=subprocess.run(['ffmpeg','-nostdin','-v','error','-i',src,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout
wav=np.frombuffer(pcm,np.int16).astype(np.float32)/32768.0
wav=wav[int(t0*16000):int(t1*16000) if t1 else None]
# 長い曲は30秒ずつ(前後2秒を重ねて)見て、つなぐ
SR=16000; WIN=30*SR; PAD=2*SR; HOP=320
ems=[]
with torch.inference_mode():
    for a in range(0,0 if CACHED else len(wav),WIN):
        s=max(0,a-PAD); e=min(len(wav),a+WIN+PAD); seg=wav[s:e]
        if len(seg)<SR: seg=np.pad(seg,(0,SR-len(seg)))
        em,_=model(torch.from_numpy(seg.copy())[None]); em=torch.log_softmax(em,-1)[0]
        b=(a-s)//HOP; n=(min(len(wav),a+WIN)-a)//HOP
        ems.append(em[b:b+n])
em=torch.from_numpy(np.load(CACHE)) if CACHED else torch.cat(ems)
if CACHE and not CACHED: np.save(CACHE,em.numpy())
em=torch.cat([em,torch.zeros(em.shape[0],1)],1)
kks=pykakasi.kakasi()
def roma(x):
    r=''.join(i['hepburn'] for i in kks.convert(x)).lower()
    return re.sub(r"[^a-z']",'',r)
lines=[l.rstrip('\n') for l in open(lyr,encoding='utf-8') if l.strip()]
ylines=[l.rstrip('\n') for l in open(yomi,encoding='utf-8') if l.strip()] if yomi else [None]*len(lines)
if len(ylines)!=len(lines): sys.exit(f'読みの行数が合わない {len(ylines)} / {len(lines)}')
DIG=dict(zip('0123456789',['zero','ichi','ni','san','yon','go','roku','nana','hachi','kyuu']))
toks=[]; pos=[]  # 字母と、それが何行目の何字目か
def put(li,ci,n,letters):
    # n字ぶんの読みを、字へ均等に割り当てる
    for k,ch in enumerate(letters): toks.append(D[ch]); pos.append((li,ci+min(n-1,k*n//max(1,len(letters)))))
KANA=re.compile(r'[ぁ-ゖァ-ヶー]+')
for li,l in enumerate(lines):
    toks.append(STAR); pos.append((None,0))
    spec=[]; ci=0
    if l.isascii() or re.fullmatch(r'[\x00-\x7f’‘“”]+',l):   # 英語だけの行はつづりのまま
        spec=[(m.start(),m.group(),m.group().replace('’',"'")) for m in re.finditer(r"[A-Za-z'’]+",l)]
    elif ylines[li]:
        for w in ylines[li].split():
            surf,_,rd=w.partition('|'); p=l.find(surf,ci)
            if p<0: sys.exit(f'{li+1}行目: 「{surf}」が歌詞に無い — {l}')
            spec.append((p,surf,rd or surf)); ci=p+len(surf)
    else:
        for w in kks.convert(l):
            o=w['orig']; p=l.find(o,ci)
            if p<0: continue
            spec.append((p,o,w['hira'])); ci=p+len(o)
    for p,surf,rd in spec:
        if surf==rd and KANA.fullmatch(surf):   # かなは1拍ずつ(小さい字・長音は前の字と組む)
            k=0
            while k<len(surf):
                n=1
                while k+n<len(surf) and surf[k+n] in 'ぁぃぅぇぉゃゅょァィゥェォャュョー': n+=1
                if surf[k] in 'っッ' and k+1<len(surf):   # 促音は次の字と組む
                    n=2
                    while k+n<len(surf) and surf[k+n] in 'ぁぃぅぇぉゃゅょァィゥェォャュョー': n+=1
                put(li,p+k,n,roma(surf[k:k+n])); k+=n
        elif rd in DIG: put(li,p,len(surf),DIG[rd])
        else:
            r=rd.lower() if re.fullmatch(r"[A-Za-z' ]+",rd) else roma(rd); r=re.sub(r"[^a-z']",'',r)
            put(li,p,len(surf),r)
toks.append(STAR); pos.append((None,0))
pathx,sc=torchaudio.functional.forced_align(em[None],torch.tensor([toks]),blank=0)
spans=torchaudio.functional.merge_tokens(pathx[0],sc[0].exp())
assert len(spans)==len(toks)
res=[]; fr=HOP/SR
for li,l in enumerate(lines):
    idx=[k for k,(a,_) in enumerate(pos) if a==li]
    per={}
    for k in idx: per.setdefault(pos[k][1],spans[k].start*fr+t0)
    ks=[]; nx=None
    for ci in range(len(l)-1,-1,-1):
        if ci in per: nx=per[ci]
        ks.append(nx)
    ks=ks[::-1]
    last=max(per.values()) if per else 0
    ks=[x if x is not None else last for x in ks]
    conf=float(np.mean([spans[k].score for k in idx])) if idx else 0
    res.append({'s':l,'t':round(ks[0]*1000),'k':[round(x*1000) for x in ks],'match':round(max(conf,0.01),2)})
    end=max(spans[k].end for k in idx)*fr+t0 if idx else 0
    print(f"{ks[0]:7.2f}-{end:7.2f} {conf:.2f} {l}")
json.dump(res,open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
