import re
R='/home/user/monhero/monster-hero/'
pat=r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n'
def res(f,fn):
    s=open(R+f,encoding='utf-8').read(); k=[0]
    def g(m): k[0]+=1; return fn(k[0],m.group(1),m.group(2))
    s=re.sub(pat,g,s,flags=re.S); assert '<<<<<<<' not in s; open(R+f,'w',encoding='utf-8').write(s); print(f,k[0])
def main(i,a,b): x="...(b3 ? { rankBeta3: true } : {}) });"; assert b.count(x)==1; return b.replace(x,x[:-4]+", ...(b4 ? { rankBeta4: true, aidSkill2: true } : {}) });")
def look(i,a,b):
    if i==1: x='<span className="lk-ic">{cardIconNode(t.icon, 16)}</span>'; assert x in a; return a.replace(x,'<span className="lk-ic" data-ki={msxKiOf(t.icon)}>{msxKiOf(t.icon) ? null : cardIconNode(t.icon, 16)}</span>')
    x='<span className="lk-ic">{t.icon}</span>'; assert x in a; return a.replace(x,'<span className="lk-ic" data-ki={msxKiOf(t.icon)}>{msxKiOf(t.icon) ? null : t.icon}</span>')
def core(i,a,b):
    def r(t,x,y): assert t.count(x)==1,(i,x,t.count(x)); return t.replace(x,y)
    if i==1:
        b=r(b,"const axm = ax3Mul(s, stat, axOn); // 助手の独自の仕組み β3(切","const axm = ax3Mul(s, stat, axOn); const a2x = a2Mul(s, stat); // 助手の独自の仕組み(切")
        b=r(b,"- 1] * pol.gain","- 1] * a2x.mul * pol.gain"); return r(b,"arr ? ARRANGE.shares","arr ? arrFor(isB4(s)).shares")
    if i==2: return b.rstrip('\n')+'\n'+[l for l in a.split('\n') if 'a2End(s)' in l][0]+'\n'
    b=r(b,"      AX3, ax3Can,","      arcOf, AID2, a2Of, a2Pick, a2Plan, a2Write, a2See, a2Look, a2Bet, a2Trouble, a2Help, a2Guests, a2Today,\n      AX3, ax3For, arrFor, ax3Can,"); return b
import sys
for f,g in [('src/parts/56-monhero-success-main.jsx',main),('src/parts/56-monsuc-aidlook.jsx',look)]:
    if '<<<<<<<' in open(R+f,encoding='utf-8').read(): res(f,g)
res('data/monhero-success.js',core)
