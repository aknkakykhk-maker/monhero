import sys,json,subprocess,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import all_techs as A,numpy as np
D=json.load(open(A.TP));L=json.load(open(os.environ['WORK']+'/ms/techs.json'));K={}
for r in L:K.setdefault(r['k'],[]).extend(r['names'])
jp=dict(hit='打つ',combo='連打',kick='蹴る',bump='体当たり',press='のしかかる',roll='転がる',lick='しなる',bite='かむ',claw='ひっかく',slash='斬る',pierce='突く',throw='投げ飛ばす',flick='指ではじく',upper='突き上げる',reach='腕が伸びる',shock='空気を飛ばす',shot='撃つ',cannon='太い光線',beam='細い光線',toss='物を放る',fall='降らせる',ground='地面から',storm='舞う',burst='爆ぜる',wave='波',bolt='稲妻',gaze='念・まなざし',charm='ハート',sing='歌・音',gas='おなら',warp='消えて現れる')
P=[('hit','はり手'),('hit','ピコピコハンマー'),('hit','モーニングスター'),('combo','ワンツー'),('combo','ファイトクラウド'),('kick','キック'),('bump','頭突き'),('press','フライングプレス'),('roll','ローリンモッチ'),('roll','巨大雪だるま転がし'),('lick','しっぽアタック'),('bite','かみつき'),('claw','ひっかき'),('slash','バスターソード'),('slash','ブレードダンス'),('pierce','つっつき'),('throw','投げ飛ばし'),('shot','ツバはき'),('shot','シングルショット'),('shot','アサルトアロー'),('beam','レイ'),('cannon','モッチ砲'),('cannon','大モッチ砲'),('cannon','超モッチ砲'),('toss','連続カード'),('toss','グレネード'),('toss','運命のコイン'),('fall','提灯落とし'),('fall','ライスシャワー'),('ground','地震'),('ground','根っこ'),('storm','ブリザード'),('burst','炸裂気泡陣'),('burst','ビッグバン'),('wave','アクアウェイブ'),('bolt','サンダー'),('gaze','テレパシー'),('gaze','クロノキネシス'),('charm','なげキッス'),('sing','歌う'),('sing','終狼咆哮'),('gas','おなら'),('warp','テレポート')]
for k,n in P:assert n in K[k],(k,n)
X=[];cap=[];t=.3;G=10**((D['master']+2)/20)
for k,n in P:
    x,I,M,an=A.render(A.T[n]);x=x*10**(D['techDb'].get(n,0)/20)*G;d=(max(I/44100+.75,an['down']/1000+.6 if k=='throw' else 0,an['sustainEnd']/1000+.6 if k=='cannon' else 0));x=x[:int(d*44100)].copy();x[-6000:]*=np.linspace(1,0,6000);X.append(x);cap.append((t,t+d,jp[k],n));t+=d
y=np.concatenate([np.zeros(int(.3*44100))]+X)*10**(1.5/20);print('長さ %.1f 山 %.2f'%(len(y)/44100,np.abs(y).max()))
O=os.environ['WORK']+'/ms/';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','1','-i','-',O+'smp.wav'],input=y.astype(np.float32).tobytes(),check=True)
F='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf';v=[]
for i,(a,b,k,n) in enumerate(cap):
    e=f"enable='between(t,{a:.3f},{b-.001:.3f})'"
    v+=[f"drawtext=expansion=none:fontfile={F}:text='{n}':x=(w-tw)/2:y=210:fontsize=58:fontcolor=white:{e}",f"drawtext=expansion=none:fontfile={F}:text='{k}':x=(w-tw)/2:y=130:fontsize=34:fontcolor=0xffe08a:{e}",f"drawtext=expansion=none:fontfile={F}:text='{i+1} / {len(cap)}':x=(w-tw)/2:y=330:fontsize=26:fontcolor=0x9a97a8:{e}"]
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f'color=0x14121c:s=720x440:r=30:d={len(y)/44100:.2f}','-i',O+'smp.wav','-vf',','.join(v)+',format=yuv420p','-c:v','libx264','-crf','24','-preset','fast','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',O+'monsuc-tech-sounds-1.mp4'],check=True)
