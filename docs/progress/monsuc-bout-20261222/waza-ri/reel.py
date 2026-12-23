# reel.py <動画のコマの親> <出す.mp4> <一言.json: [[番号, 一言]…]>
import sys,json,subprocess,os
V,O,C=sys.argv[1:4];L=json.load(open(C));P=[];B=os.path.join(os.getcwd(),'tools/success/bout-fx/bout-cards.py')
for n,(d,t) in enumerate(L):
    i=json.load(open(f'{V}/{d}/info-1.json'))[0];j=f'{V}/{d}/c.json';json.dump({i['name']:t},open(j,'w'));P.append((f'{V}/{d}.mp4',subprocess.Popen(['python3',B,f'{V}/{d}',f'{V}/{d}.mp4',j])))
    if n%4==3:[p.wait() for _,p in P]
[p.wait() for _,p in P];open(V+'/l.txt','w').write(''.join(f"file '{f}'\n" for f,_ in P))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',V+'/l.txt','-c','copy',O],check=True);print(O,os.path.getsize(O)//1024,'KB')
