import subprocess,re,sys
CL='monster-hero/data/changelog.js'
def git(*a): return subprocess.run(['git',*a],capture_output=True,check=True,text=True).stdout
def lines(r):
    t=git('show',f'{r}:{CL}')
    return set(re.findall(r"^      '(.*)',?$",t,re.M)), set(re.findall(r"title:\s*'([^']*)'",t))
H=lines(sys.argv[1])
for r in sys.argv[2:]:
    L=lines(r); base=lines(git('merge-base','origin/main',r).strip())
    ml=L[0]-H[0]; mt=L[1]-H[1]
    if ml or mt: print(r,'抜け 行',len(ml),'題',len(mt)); [print('   題',x) for x in mt]; [print('   行',x[:80]) for x in list(ml)[:12]]
