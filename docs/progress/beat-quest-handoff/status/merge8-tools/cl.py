import subprocess,sys
sys.path.insert(0,'/tmp/claude-0/s/804598963059/scratchpad/m8')
from build_batch import resolve, CL
def show(r): return subprocess.run(['git','show',f'{r}:{CL}'],capture_output=True,check=True).stdout.decode()
base=subprocess.run(['git','merge-base','HEAD','MERGE_HEAD'],capture_output=True,check=True).stdout.decode().strip()
t,d=resolve(show(base),show('HEAD'),show('MERGE_HEAD'))
open(CL,'w',encoding='utf-8').write(t); print('足した項目',d)
