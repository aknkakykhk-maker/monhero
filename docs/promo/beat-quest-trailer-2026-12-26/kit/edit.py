"""Frame EDL. All source offsets, lengths and music clocks are 60 Hz."""
import json,os,sys
from pathlib import Path
out=Path(os.environ['OUT'])

def cut(src,start,n,title='',field=1,**kw):
    return dict(src=src,n=n,title=title,field=field,**{'in':start},**kw)
def score(cuts,bg):
    for c in cuts:
        c['bg']=bg
        bg+=c['n']
    return cuts
def story():
    return [
        cut('s/story-bell',3,179,'いつもの鐘の音。',5),
        cut('s/story-king',2,149,'ある日、世界から',6),
        cut('s/story-field',6,149,'音が消えた。',0),
        cut('u/starter',0,255,'きみの相棒は？',1,pos=[.5,.45],zoom=[1.,1.011]),
        cut('u/starter',255,92,'きみの相棒は？',1,pos=[.5,.45],zoom=[1.011,1.])]

def first():
    shots=story()
    if os.getenv('INTRO')=='alt':
        # Leave the rest of the music and cuts at their original positions.
        shots[0]['in']+=12
        shots[0]['n']-=12
        return score(alt()+shots,1184)
    return score([cut('g/gattai-d01',842,168,'もちのり雷特急',4,calm=35)]+shots,1184)
def lead():
    # 出だし。題が出る拍から曲が入り、そのまま「もちのり雷特急」へ続く
    import intro
    quiet, soon, n = intro.DON3, intro.TRIAL, intro.N
    # 「体験版 近日公開」の所で分けておく(kit/soon.py が、そこだけ差し替えられる)
    return [cut('o/intro',0,quiet,mute=1), cut('o/intro',quiet,soon-quiet,bg=1184-(n-quiet)),
            cut('o/intro',soon,n-soon,bg=1184-(n-soon))]
# 最初の紹介から攻撃の紹介へ移る所。ここだけ、最初の曲を下げて一呼吸おく
FALL=78                        # 曲を下げる長さ 1.3秒
REST=24                        # 下げ切った後の一呼吸 0.4秒
PICK=200                       # 技選び。1曲目の、最初のノーツのちょうど12拍前から始まる長さ
def sample():
    # 直した所だけの短い見本: もちのり雷特急の当たり〜1曲目の技が当たった後
    head=first()
    head[0]=dict(head[0],n=108,bg=head[0]['bg']+60,**{'in':head[0]['in']+60})
    return head+opening()[-1:]+choose()+songs()[:1]
def alt():
    return score([cut('g/gattai-d01',417,50,'背中に、ぽふっ。',1),
                  cut('g/gattai-d01',1035,97,'そのまま、ぽよーんっ！',1),
                  cut('g/gattai-d01',1145,33,'着地！',1)],4752)
def write(name,cuts,count=None):
    if count is not None:assert sum(c['n'] for c in cuts)==count
    (out/(name+'.json')).write_text(json.dumps(cuts,ensure_ascii=False,indent=2))

def play(i,start,end):
    song=['Monster Hero','Emerald Rush','Glass Crown','Rebellion ～Beyond the Lock～','全部必殺技でつ( `･ω･)'][i-1]
    title=['叩いて、攻めろ！','雷を落とせ！','叩いて、守れ！','熱視線！','超ガッチョ！'][i-1]
    return cut('t/play'+str(i),start,end-start,title,[1,3,4,2,0][i-1],who=[0,1,2,2,0][i-1],song=song)
def drum():
    return [cut('p/boss-in',0,76,'ボス、登場！',2,sharp=1),
            cut('p/boss-tech',10,148,'百雷・乱れ打ち',2,calm=35)]
def three():
    return [cut('g/gattai-t01',32,148,'３体で、放て！',4),
            cut('g/gattai-t01',779,468,'中庭トリオ全速力',1)]
def bridge():
    return [play(5,552-313,552)]+score(drum()+three(),6430)

def opening():
    return first()+score([cut('u/map',24,330+REST,'音を、取り戻せ。',0,last=353,fall=FALL,fall_at=330-FALL,dusk=[330-66,66])],1184+992)
def songs():
    # 1曲目(攻撃)と3曲目(防御)の後ろに、叩きそこねた時との比べを入れる。曲はそのまま続く
    import extra
    comp=lambda name,i,at:cut('o/'+name,0,extra.SIZES[name],after=f't/play{i}',song_at=at)
    return [play(1,16,522),comp('cmp1',1,522),play(2,27,526),play(3,25,443),comp('cmp3',3,443),
            play(4,20,495),play(5,20,552)]

def battle():
    # In the feature keep the conversation and the entire move in the same take.
    return score(drum()+[cut('p/boss-tech2',2,148,'スカーレットノヴァ',3),
                         cut('g/gattai-t01',32,1219,'中庭トリオ全速力',1,calm=40)],6083)

def choose():
    return [cut('u/select',0,PICK,'技を選んで、',1,who=0,last=194,zoom=[1,1.012],ahead='t/play1',song_at=16-PICK,sharp=1,dawn=16)]
def finish():
    # BNS: from the last hit to the natural decay at 149.25 s.
    return score([
        cut('p/arm1',4,123,'モッチー × 斧',3,who=0),
        cut('p/arm2',0,86,'ライガー × 剣',2,who=1),
        cut('p/arm3',2,123,'スエゾー × 扇',4,who=2),
        cut('u/gear',0,320,'相棒に、どの装備？',0,zoom=[1,1.014],pos=[.5,.51]),
        cut('u/forge',9,197,'武器を鍛えろ！',8,who=0,zoom=[1,1.018]),
        cut('o/last',0,87),
        cut('poster',0,345)],7674)

def feature():
    return lead()+opening()+choose()+songs()+battle()+finish()

if __name__=='__main__':
    write('sample',sample())
    cuts=feature()
    write('trailer',cuts)
    f=0
    for c in cuts:
        src=c['src']
        print(f"{f/60:7.2f}–{(f+c['n'])/60:7.2f}  {src}  {c['title']}")
        f+=c['n']
        if src!='poster':
            p=out/src
            from design import source_frame
            end=source_frame(c,c['n']-1)
            if not (p/f'f{end:05d}.jpg').exists():raise FileNotFoundError(f'{p} コマ不足')
            if src.startswith('t/'):
                log=(out/'log'/(p.name+'.txt')).read_text()
                if '取り逃し []' not in log or 'MISS' in log:raise ValueError(p)
    assert cuts[-1]['bg']+cuts[-1]['n']==8955
