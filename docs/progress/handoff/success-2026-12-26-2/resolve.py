# cherry-pick の当たりを解く: python3 resolve.py <コミット>
import re,subprocess,sys
R='/home/user/monhero'; c=sys.argv[1]
g=lambda *a: subprocess.run(['git','-C',R,*a],capture_output=True,text=True,check=True).stdout
U=g('diff','--name-only','--diff-filter=U').split()
CL='monster-hero/data/changelog.js'; HP='monster-hero/data/help.js'; H="const CHANGELOG = [\n"
assert set(U)<={CL,HP},U
def heads(s): # 先頭から続く項目を {...}, のかたまりで切り出す
    s=s[s.index(H)+len(H):]; out=[]
    while s.startswith('  {\n'):
        i=s.index('\n  },\n')+6; out.append(s[:i]); s=s[i:]
        if len(out)>12: break
    return out
if CL in U:
    ours=g('show',':2:'+CL); new=[e for e in heads(g('show',c+':'+CL)) if e not in heads(g('show',c+'^:'+CL))]
    t=lambda e: re.search(r"title:'([^']*)'",e).group(1)
    new=[e for e in new if t(e) not in ours]; assert new,'足す項目が無い'
    open(R+'/'+CL,'w',encoding='utf8').write(ours.replace(H,H+''.join(new),1)); print('お知らせを足した',[t(e) for e in new])
if HP in U: # 行ごとに: このコミットで変わった行だけを、いまの行へ当てる(当てられなければ止まる)
    ours=g('show',':2:'+HP); a=g('show',c+'^:'+HP).split('\n'); b=g('show',c+':'+HP).split('\n')
    import difflib
    for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if len(a)<9000 else []:
        if tag=='equal': continue
        if tag=='replace' and i2-i1==j2-j1:
            for x,y in zip(a[i1:i2],b[j1:j2]):
                if ours.count(x)==1: ours=ours.replace(x,y); continue
                done=False # 別の直しで変わった行: 変わった所だけを当てる
                for l in ours.split('\n'):
                    if len(l)>40 and l[:28]==x[:28]:
                        z=l
                        for t2,p1,p2,q1,q2 in reversed(difflib.SequenceMatcher(None,x,y,autojunk=False).get_opcodes()):
                            if t2=='equal': continue
                            pre=x[max(0,p1-14):p1]; post=x[p2:p2+14]; old=pre+x[p1:p2]+post
                            assert z.count(old)==1,('当てられない',old); z=z.replace(old,pre+y[q1:q2]+post)
                        ours=ours.replace(l,z); done=True; break
                assert done,('行が見つからない',x[:80])
        else:
            pre='\n'.join(a[i1-1:i1]); assert ours.count(pre)==1,('前の行',pre[:60]); assert tag=='insert'; ours=ours.replace(pre,pre+'\n'+'\n'.join(b[j1:j2]))
    open(R+'/'+HP,'w',encoding='utf8').write(ours); print('ヘルプを当てた')
subprocess.run(['git','-C',R,'add',*U],check=True)
