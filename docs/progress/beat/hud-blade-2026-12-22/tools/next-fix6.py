R='/home/user/monhero/monster-hero/src/parts/'
s=open(R+'30-rhythm-hud-look.jsx',encoding='utf-8').read()
def rep(a,b):
    global s
    c=s.count(a); assert c==1,(a[:110],c); s=s.replace(a,b)
rep("${tall}[data-hl-mon=\"2\"] [data-rhythm-side-monster]{left:auto${X};right:1cqw${X};top:22.8%${X};width:26cqw${X};height:26cqw${X}}","${tall}[data-hl-mon=\"2\"] [data-rhythm-side-monster]{left:auto${X};right:1cqw${X};top:24.4%${X};width:25cqw${X};height:25cqw${X}}\n${tall}[data-hl-step][data-hl-mon=\"2\"] ${turn(0)}{--hl-big:1.2;--hl-up:4%}${M}[data-hl-mon=\"2\"] [data-hl-turn]:not(${turn(0)}) [data-hl-name]{display:none}")
rep("${tall}[data-hl-mon=\"1\"] ${mon(3)}{left:1cqw${X};top:40.6%${X};width:17cqw${X};height:17cqw${X}}","${tall}[data-hl-mon=\"1\"] ${mon(3)}{left:.8cqw${X};top:40.6%${X};width:16cqw${X};height:16cqw${X}}")
rep("${tall}[data-hl-mon=\"1\"] ${mon(4)}{left:auto${X};right:1cqw${X};top:40.6%${X};width:17cqw${X};height:17cqw${X}}","${tall}[data-hl-mon=\"1\"] ${mon(4)}{left:auto${X};right:.8cqw${X};top:40.6%${X};width:16cqw${X};height:16cqw${X}}")
open(R+'30-rhythm-hud-look.jsx','w',encoding='utf-8').write(s)
print('fix6 ok')
