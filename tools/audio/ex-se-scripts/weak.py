import json
d=json.load(open('audit.json'))
# 場面の役: big=見せ場 / hit=当たり・動き / mid=知らせ / small=何度も鳴る
BIG='win lose great grand tag tagfin burst bond fuse-light levelup period qi impact flash appear gather'.split()
def role(k):
    g,n=k.split(':')
    if g=='now':return None
    if n.startswith(('pk-','pkb-','ui-','cb-','bt2-','ex-','boss-')):return None
    b=n.split('-',1)[1] if '-' in n else n
    if n.startswith('rt-'):return 'mid' if 'line' in n or 'donation' in n else 'big'
    if n.startswith('su-'):
        if b in('fuse','fuse-spin'):return None
        return 'big' if b in BIG else 'small' if b in('step','place','throw') else 'mid'
    if n.startswith('pka-'):return 'big' if b in('kira-open','alt-open','shine','result') else 'small' if b in('rustle','flip','hold') else 'mid'
    if n.startswith('rw-'):return 'big' if b in('special','happy') else 'mid'
    if n.startswith('lf-'):return 'small' if b in('grab','poke','hush') else 'mid'
    if n.startswith('ho-'):return 'mid'
T={'big':(-15.5,8),'mid':(-19.5,8),'small':(-25,6)}
R=[]
for k,m in d.items():
    r=role(k)
    if not r:continue
    core=m['b'][3]+m['b'][4];a,c=T[r];s=max(0,c-core)*1.2+max(0,a-m['rms'])*1.0+max(0,40-(m['b'][1]+core))*.1
    R.append((round(s,1),k[4:],r,m['rms'],core,m['b'][1],int(m['t20'])))
R.sort(reverse=True)
for x in R:print(*x)
