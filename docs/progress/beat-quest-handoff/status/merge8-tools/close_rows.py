import sys, subprocess, os
S='/tmp/claude-0/s/486803649599/scratchpad'; sys.path.insert(0,S+'/m8'); import queue_row as q
from datetime import datetime, timedelta, timezone
def merged(sha):
    return subprocess.run(['git','-C','/home/user/m9','merge-base','--is-ancestor',sha,'origin/main'],capture_output=True,timeout=100).returncode==0
q.git('fetch','-q','--depth=1','origin',q.BRANCH); base=q.out('rev-parse','FETCH_HEAD')
lines=q.git('cat-file','blob',f'{base}:{q.PATH}').stdout.decode().split('\n')
now=datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'); done=[]
for i,l in enumerate(lines):
    if not q.is_row(l): continue
    c=l.split('|',9)
    if c[7].strip() not in ('準備済み','処理中') or not merged(c[4].strip()): continue
    done.append(c[1].strip()); c[6]=f' {now} '; c[7]=' マージ済み '
    rec=c[9].rstrip().rstrip('|').rstrip()
    c[9]=f' {rec.strip()}【{now[11:]} マージ係9: main に入ったのを確かめて片づけ】 |'
    lines[i]='|'.join(c)
blob=q.out('hash-object','-w','--stdin',data='\n'.join(lines).encode())
env=dict(os.environ,GIT_INDEX_FILE=os.path.join(q.GIT_DIR,'queue.index'))
q.git('read-tree',base,env=env); q.git('update-index','--cacheinfo',f'100644,{blob},{q.PATH}',env=env)
tree=q.out('write-tree','--missing-ok',env=env)
commit=q.out('commit-tree',tree,'-p',base,data=(f'順番表: main に入った {len(done)} 行を「マージ済み」にする(マージ係9)'+q.TRAILER).encode())
assert q.out('diff-tree','-r','--name-only','--no-renames',base,commit)==q.PATH
r=q.git('push','origin',f'{commit}:refs/heads/{q.BRANCH}',check=False)
print(r.returncode, len(done), ' '.join(done))
