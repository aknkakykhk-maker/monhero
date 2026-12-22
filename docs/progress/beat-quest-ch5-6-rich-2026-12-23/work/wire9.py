
import sys,re,os,hashlib,glob
from PIL import Image, ImageEnhance
K=S='/tmp/claude-0/s/734829422156/scratchpad/kit/'; D='monster-hero/images/story-bg/'; CH=[int(x) for x in sys.argv[1:]]
P={7:('thunder','slope tea teaclear shelter inn path gorge bell cliff wood ridge chute dais summit doorstep cargo night dawn'),8:('clock','bridge street inn workshop factory wire table window box spring hall gate'),9:('mist','gate bridge rest edge pond flower door stone stand garden stage dawn castle'),10:('night','gate star garden inn stable hall load back frame platform parlor watch knight dawn'),11:('tower','ladder practice inn lift store bench desk core square summit'),12:('sky','stair shelf window bridge wall return seats lights wings stage release')}
for ch in CH:
    pre,names=P[ch]; names=names.split(); f=lambda n:f'{K}F{ch}/{n}.webp'; miss=[n for n in names+['road'] if not os.path.exists(f(n))]; assert not miss,miss
    im=Image.open(f('road')).convert('RGB').crop((0,600,1080,940)); im=ImageEnhance.Contrast(im).enhance(.78); rd=f'{D}bq{ch}_bg_road.webp'; im.save(rd,quality=78,method=6); IM={n:Image.open(f(n)).convert('RGB') for n in names}; qv=84
    while True:
        qv-=4; tot=os.path.getsize(rd); lo=qv
        for n in names:
            dst=f'{D}bq{ch}_bg_{n}.webp'; q=qv; IM[n].save(dst,quality=q,method=6)
            while os.path.getsize(dst)>198000: q-=3; IM[n].save(dst,quality=q,method=6)
            lo=min(lo,q); tot+=os.path.getsize(dst)
        if tot<2950000: break
    print(ch,'枚',len(names)+1,'合計',round(tot/1e6,2),'MB 画質',qv,'いちばん下げた物',lo,'最大KB',max(os.path.getsize(f'{D}bq{ch}_bg_{n}.webp') for n in names)//1000)
H=lambda ch,n:hashlib.sha256(open(f'{D}bq{ch}_bg_{n}.webp','rb').read()).hexdigest()[:12]
p='monster-hero/data/breeder.js'; s=open(p).read()
for ch in CH: s=re.sub(rf'const STORY_BG_BQ{ch}_.*\n|  bq{ch}_\w+: STORY_BG_BQ{ch}_.*\n','',s)
for ch in CH:
    names=P[ch][1].split(); k=[m.end() for m in re.finditer(rf'const STORY_BG_BQ{ch-1}_.*\n',s)][-1]; s=s[:k]+''.join(f'const STORY_BG_BQ{ch}_{n.upper()} = "images/story-bg/bq{ch}_bg_{n}.webp?v={H(ch,n)}";\n' for n in names)+s[k:]
    k=[m.end() for m in re.finditer(rf'  bq{ch-1}_\w+: STORY_BG_BQ{ch-1}_.*\n',s)][-1]; s=s[:k]+''.join(f'  bq{ch}_{n}: STORY_BG_BQ{ch}_{n.upper()},\n' for n in names)+s[k:]
open(p,'w').write(s)
p='monster-hero/data/assistants.js'; s=open(p).read()
for ch in CH:
    pre,names=P[ch]; names=names.split(); a=s.index(f'const BEAT_QUEST_STORY_BG_CH{ch} = '); b=s.index('});\n',a); old=set(re.findall(r"'<\w+・仮>'",s[a:b])); new=[(f"'<{pre}_{n}・仮>'",f'bq{ch}_{n}') for n in names]
    if ch==12: new+=[("'<sky_bell・仮>'",'bq0_bell_tower'),("'<sky_door・仮>'",'bq0_birthday_door')]
    assert {x for x,_ in new}==old or old<{x for x,_ in new},(old^{x for x,_ in new}); s=s[:a]+f'const BEAT_QUEST_STORY_BG_CH{ch} = Object.freeze({{\n'+''.join(f"  {x}: '{y}',\n" for x,y in new)+s[b:]; s=s.replace(f'...Object.keys(BEAT_QUEST_STORY_BG_CH{ch}), ','').replace(f', ...Object.keys(BEAT_QUEST_STORY_BG_CH{ch})','').replace(f'[...Object.keys(BEAT_QUEST_STORY_BG_CH{ch})]','[]')
s=s.replace('// 第5〜8章の背景(2026-12-22。',f'// 第5〜{max(8,max(CH))}章の背景(2026-12-22。'); open(p,'w').write(s)
p='monster-hero/src/parts/80-screen-rhythm-quest.jsx'; s=open(p).read(); I='images/story-bg/'
T={9:dict(c9_mist='gate',c9_pond='pond',c9_flower='flower',c9_echo='stone'),10:dict(c10_garden='garden',c10_stable='stable',c10_load='load',c10_window='hall'),11:dict(c11_ladder='ladder',c11_inn='inn',c11_store='store',c11_wind='core'),12:dict(c12_stair='stair',c12_span='bridge',c12_wall='wall',c12_wings='wings')}
RD={9:'gate:c9_mist bridge rest:c9_pond pond flower:c9_flower door stone:c9_echo stand garden stage',10:'gate:c10_garden garden inn:c10_stable stable hall:c10_load load frame:c10_window platform parlor knight',11:'ladder:c11_ladder practice inn:c11_inn lift store:c11_store bench desk:c11_wind core square summit',12:'stair:c12_stair shelf window:c12_span bridge wall:c12_wall return seats:c12_wings lights wings stage'}
NX={8:'bq9_bg_gate.webp',9:'bq10_bg_gate.webp',10:'bq11_bg_ladder.webp',11:'bq12_bg_stair.webp',12:'bq0_bell_tower.jpg'}
for ch in CH:
    if ch<9: continue
    for i,f in T[ch].items(): s,n=re.subn(r"(id: '"+i+r"', .*?pic: ')[^']+",r"\g<1>"+f'{I}bq{ch}_bg_{f}.webp',s,count=1); assert n==1,i
    first=RD[ch].split()[0].split(':')[0]; s,n=re.subn(rf"(  {ch}: Object\.freeze\(\{{ pic: ')[^']+(', nodes: BEAT_QUEST_MAP_CH{ch})",rf"\g<1>{I}bq{ch}_bg_{first}.webp\g<2>",s); assert n==1
    m=re.search(r'BEAT_QUEST_MAP_STANDIN = Object\.freeze\(\[([^\]]*)\]\)',s); v=[x for x in m.group(1).replace(' ','').split(',') if x and int(x)!=ch]; s=s[:m.start(1)]+', '.join(v)+s[m.end(1):]
    if f'bq{ch}_bg_road' not in s:
        rows=''.join(f"  Object.freeze({{ ep: {i+1}, pic: '{I}bq{ch}_bg_{q.split(':')[0]}.webp', y: 0.75{', train: '+chr(39)+q.split(':')[1]+chr(39) if ':' in q else ''} }}),\n" for i,q in enumerate(RD[ch].split())); k=s.index("]) });\nconst BEAT_QUEST_ROAD_NEXT"); s=s[:k]+f"]), {ch}: Object.freeze([\n"+rows+s[k:]
        a=s.index('const BEAT_QUEST_ROAD_NEXT'); e=s.index('\n',a); ln=s[a:e]; ln=re.sub(rf"{ch-1}: Object\.freeze\(\{{ pic: '[^']+'",f"{ch-1}: Object.freeze({{ pic: '{I}{NX[ch-1]}'",ln); ln=re.sub(r"\) \}\)(; // 道の終わり)",rf"), {ch}: Object.freeze({{ pic: '{I}{NX[ch] if ch==12 else 'bq0_bell_tower.jpg'}', y: 0.75 }}) }})\1",ln); s=s[:a]+ln+s[e:]
        s=re.sub(r"(BEAT_QUEST_ROAD_DIRT = Object\.freeze\(\{.*?)( \}\);)",rf"\1, {ch}: '{I}bq{ch}_bg_road.webp'\2",s,count=1); s=re.sub(r"(BEAT_QUEST_ROAD_STRIP = Object\.freeze\(\{.*?)( \}\);)",rf"\1, {ch}: true\2",s,count=1)
open(p,'w').write(s)
