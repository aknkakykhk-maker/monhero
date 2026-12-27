# 合体技 d45 の野原: 今ある「雨上がりの野原」を、青空の明るい野原に焼き直す(形は変えない)。左が昼、右が光の決めに使う暗い野原
# python3 docs/progress/beat-quest-combo-d45b-2026-12-27/capture/bake-hill.py
import numpy as np, os
from PIL import Image, ImageFilter
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../../'))+'/monster-hero/images/fx/battle/' if 'docs' in __file__ else '/home/user/monhero/monster-hero/images/fx/battle/'
im=Image.open(R+'bq-scene-rain-clear.webp').convert('RGB'); a=np.asarray(im).astype(float)/255; H,W,_=a.shape
L=a@np.array([.3,.59,.11]); y=np.linspace(0,1,H)[:,None]
# 空: 明るい所は白い雲、暗い所は青
lo=np.array(Image.fromarray((L*255).astype('uint8')).filter(ImageFilter.GaussianBlur(60))).astype(float)/255
c=np.clip((L-lo)*5.2+.40+.34*y/.3,0,1)[...,None]; c=c*c*(3-2*c)
top=np.array([.16,.47,.90]);low=np.array([.62,.87,.98]);sky=top+(low-top)*np.clip(y/.31,0,1)[...,None]**.9
cloud=np.array([1,1,1])-(1-np.clip(L*1.25,0,1))[...,None]*np.array([.42,.26,.10]); sky=sky*(1-c)+cloud*c
# 地面と山: 色を濃く、少し明るく
g=a.mean(2,keepdims=True); gr=np.clip((g+(a-g)*1.42)*np.array([.93,1.08,.95])*1.04,0,1)
sat=(a.max(2)-a.min(2))
# 空と山の境: 列ごとに、上から見て最初に青緑に暗くなる所
bl=np.asarray(im.filter(ImageFilter.GaussianBlur(2))).astype(float)/255; BL=bl@np.array([.3,.59,.11])
m=np.zeros((H,W)); e=[]
for x in range(W):
    col=BL[:,x]; y0=int(.24*H); d=col[y0-6:int(.42*H)-6]-col[y0+6:int(.42*H)+6]; e.append(y0+int(np.argmax(d>.045)) if (d>.045).any() else int(.33*H))
e=np.array(e,float); md=np.array([np.median(e[max(0,i-90):i+91]) for i in range(W)]); e=np.where(np.abs(e-md)>.045*H,md,e); k=np.array([np.median(e[max(0,i-14):i+15]) for i in range(W)])
k[880:1050]=np.linspace(k[879],k[1050],170)+16*np.sin(np.linspace(0,np.pi,170)) # 山の切れ目は、両わきをつなぐ
m=1/(1+np.exp((np.arange(H)[:,None]-k[None,:])/1.6))
hill=np.clip(1-(np.linspace(0,1,H)-.3)/.22,0,1)[:,None,None]; gr=gr*(1-.5*hill)+(.5*hill)*np.clip(gr*np.array([.72,.98,1.24])+.05,0,1)
day=sky*m[...,None]+gr*(1-m[...,None])
n=day@np.array([.3,.59,.11]); night=(day*.35+n[...,None]*.65)*np.array([.16,.27,.62])+np.array([.01,.02,.07])
out=np.concatenate([day,night],1); Image.fromarray((np.clip(out,0,1)*255).astype('uint8')).save(R+'bq-scene-hill.webp',quality=80,method=6)
print(os.path.getsize(R+'bq-scene-hill.webp'))
