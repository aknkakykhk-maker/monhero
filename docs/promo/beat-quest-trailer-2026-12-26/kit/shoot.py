"""Local capture. Each scene is a separate, fresh playbot session."""
import os,sys,subprocess,re
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path(__file__).resolve().parent
out=Path(os.environ["OUT"])
shots={}
def add(folder,key,command,**env):
    shots[key]=(folder,command.split(),env)
add("g","gattai-d01","combo.js d01",EP=5)
for name,id_,line in [('bell','1_prologue',5),('king','1_mid',3),('field','2_start',1)]:
    add('s','story-'+name,f'story.js story-{name} bq_ch1_ep{id_} {line} 3.6',LEAD=0)
add('u','starter','ui.js starter')
add('g','gattai-t01','combo.js t01',EP=4)
add('p','boss-in','scene.js boss-in 7 intro')
add('p','boss-tech','scene.js boss-tech 7 foe 0 百雷・乱れ打ち')
def play(i,cmd,take,**env):
    add('t','play'+str(i),f'play.js play{i} {cmd}',VIEW='768x432',EXP=5000,TAKE=take+':7',SEC=16,**env)
play(5,'7 0 超ガッチョ','zenbu_hissatsuwaza:8',TECHS='0:超ガッチョ',XS='88,100,100')
add('u','select','play.js select 2 0 枝垂ざくら',PICK=1,EXP=5000,TECHS='0:枝垂ざくら',TAKE='monster_hero:8:7')
play(1,'2 0 枝垂ざくら','monster_hero:8',TECHS='0:枝垂ざくら')
play(2,'3 1 落雷共鳴','emerald_rush:3',TECHS='1:落雷共鳴')
play(3,'6 2 防御','glass_crown:10',FOETECH='怪盗・髑髏おどし')
play(4,'9 2 熱視線','rebellion:5')
add('u','map','ui.js map',DONE=3)
add('p','boss-tech2','scene.js boss-tech2 4 foe 0 スカーレットノヴァ')
for i in range(3):
    add('p',f'arm{i+1}',f'scene.js arm{i+1} 2 ally {i} 武器',ARMS='Mocchi:axe:R,Tiger:sword:R,Suezo:fan:R')
for name in ['gear','forge']:
    add('u',name,'ui.js '+name,DONE=9,GEAR='full',EXP=5000)
# 出だしの「押す→当たる」に使う、縦いっぱいの技の場面(成績は全部 MARVELOUS の時のもの)
add('p','hit1','scene.js hit1 2 ally 0 枝垂ざくら',PERFECT=1,EXP=5000)
add('p','hit2','scene.js hit2 3 ally 1 落雷共鳴',PERFECT=1,EXP=5000)
add('p','hit3','scene.js hit3 7 ally 0 超ガッチョ',PERFECT=1,EXP=5000)
add('p','hit4','scene.js hit4 9 ally 2 熱視線',PERFECT=1,EXP=5000)
add('p','guard1','scene.js guard1 6 foe 0 怪盗・髑髏おどし',PERFECT=1,EXP=5000)
# 出だしの演奏は、縦の画面で大きく見えるよう、正方形に近い大きさでゲームを開いて撮る(1080×1000)
def near(i,cmd,take,**env):
    add('t','near'+str(i),f'play.js near{i} {cmd}',VIEW='540x500',DPR=2,EXP=5000,TAKE=take+':7',**env)
# FPS は、その曲の8分音符(16分音符)の間が BRAND NEW SKY の拍と同じになる値
near(1,'2 0 枝垂ざくら','emerald_rush:3',TECHS='0:枝垂ざくら',FPS=63.5,SEC=3.1)
near(2,'3 1 落雷共鳴','monster_hero:8',TECHS='1:落雷共鳴',FPS=69,SEC=2.6)
near(3,'7 0 超ガッチョ','glass_crown:9',TECHS='0:超ガッチョ',XS='88,100,100',FPS=57.4,SEC=3.1)
near(4,'6 2 防御','glass_crown:10',FOETECH='怪盗・髑髏おどし',SEC=2.4)
# 成績の違いを見せる比べ。play1・play3 と同じ曲・譜面を、3つに1つだけ叩いた時の技の場面(実際の演奏の結果)
add('c','slip1','play.js slip1 2 0 枝垂ざくら',VIEW='768x432',EXP=5000,TECHS='0:枝垂ざくら',TAKE='monster_hero:8:7',LATE=1,SLIP=3,SEC=4)
add('c','slip3','play.js slip3 6 2 防御',VIEW='768x432',EXP=5000,FOETECH='怪盗・髑髏おどし',TAKE='glass_crown:10:7',LATE=1,SLIP=3,SEC=4)
def shoot(key):
    folder,args,opts=shots[key]
    print("撮影",key,flush=True)
    log=out/'log'/(key+'.txt')
    env=dict(os.environ,VIEW='432x768',OUT=str(out/folder))
    env.update({k:str(v) for k,v in opts.items()})
    with log.open('w') as f:
        p=subprocess.run(['node',*args],cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=1600)
    s=log.read_text()
    ok=not p.returncode and 'ERR' not in s and not re.search(r'エラー [1-9]',s)
    if folder=='t':
        ok=ok and '取り逃し []' in s and 'MARVELOUS' in s and 'MISS' not in s
    print(key,'OK' if ok else 'NG',s[-350:],flush=True)
    return ok
if __name__=='__main__':
    (out/'log').mkdir(parents=True,exist_ok=True)
    with ThreadPoolExecutor(int(os.getenv('JOBS','3'))) as pool:
        if not all(list(pool.map(shoot,sys.argv[1:] or shots))): sys.exit('撮影ログ要確認')
