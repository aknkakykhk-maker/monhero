# big-shots.js の REC=1 で録った ep3.wav・ep5.wav の、曲と「とん」の大きさを出す: python3 oto-hakaru.py <録ったフォルダ> …
import wave,struct,math,sys
S=''
db=lambda v:20*math.log10(max(1e-6,v))
beats={'ep3':[866,2446],'ep5':[676,1176,1676,4880,6460]}
for d in sys.argv[1:]:
    for e in('ep3','ep5'):
        w=wave.open(f'{S}{d}/{e}.wav'); x=[v/32768 for v in struct.unpack('<%dh'%(w.getnframes()*2),w.readframes(w.getnframes()))[::2]]
        r=lambda a,b:math.sqrt(sum(v*v for v in x[int(a*48):int(b*48)])/max(1,(b-a)*48))
        print(d,e,'山 %.1fdB'%db(max(map(abs,x))),'曲 %.1f'%db(r(0,600)),'とん',' '.join('%.1f'%db(r(b,b+180)) for b in beats[e]),'全体 %.1f'%db(r(0,len(x)/48)))
