import numpy as np,wave,sys
w=wave.open(sys.argv[1]);sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.
h=441;n=len(x)//h;r=20*np.log10(np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1e-6)
print('onsets(前50msより12dB以上上がる)')
last=-1
for i in range(6,n):
    if r[i]>-38 and r[i]-r[i-6:i-1].mean()>9 and i-last>8: print('%.2fs %.0fdB'%(i*h/sr,r[i:i+10].max()));last=i
print('0.5秒ごとの大きさ',' '.join('%.0f'%r[i:i+50].max() for i in range(0,n,50)))
