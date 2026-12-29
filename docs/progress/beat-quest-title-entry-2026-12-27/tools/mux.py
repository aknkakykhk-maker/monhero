import json,subprocess,sys
A='/home/user/monhero/monster-hero/audio/';o='/tmp/claude-0/s/997896748307/scratchpad/film/'
for z in ('390x844','844x390'):
    T=json.load(open(f'{o}m-{z}.json'));L=T['trip']-T['title']-2.3
    f=f"[1:a]volume=-2dB,adelay={int(T['title']*1000)}:all=1[a];[2:a]atrim=0:{L+.25:.2f},afade=t=out:st={L:.2f}:d=0.25,volume=-3dB,adelay={int((T['title']+2.3)*1000)}:all=1[b];[3:a]adelay={int(T['trip']*1000)}:all=1[c];[a][b][c]amix=inputs=3:normalize=0:duration=longest,alimiter=limit=0.9:level=0,apad[o]"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{o}v-{z}.mp4','-i',A+'se-bq-title.mp3','-i',A+'bgm-brand-new-sky.mp3','-i',A+'se-bq-trip.mp3','-filter_complex',f,'-map','0:v','-map','[o]','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',f'{o}{z}.mp4'],check=True);print(z,T)
