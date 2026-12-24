SP=${BQ_TMP:-/tmp/bq}/diff; T=${BQ_NEW:-/home/user/cuts}/tools/mode/beat-quest-scene-preview.js; ID=${1:-d10}; ST=${2:-33.3}
for v in "390x844" "844x390 --lite" "320x568"; do n=$(echo $v|tr -d ' -'); (BQ_ROOT=/home/user/monhero node $T $ID --frames $SP/$n-old --step $ST --size $v; node $T $ID --frames $SP/$n-new --step $ST --size $v) 2>&1 | grep -v 404 & done; wait
python3 - <<'P'
import os,numpy as np
from PIL import Image
S=__import__('os').environ.get('BQ_TMP','/tmp/bq')+'/diff/'
for n in ['390x844','844x390lite','320x568']:
    fs=sorted(os.listdir(S+n+'-old')); m=0; bad=[]
    for f in fs:
        d=np.abs(np.asarray(Image.open(S+n+'-old/'+f).convert('RGB')).astype(np.int16)-np.asarray(Image.open(S+n+'-new/'+f).convert('RGB')).astype(np.int16)); 
        if d.max(): bad.append((f,int(d.max()),round(float(d.mean()),4)))
    print(n,len(fs),'コマ 違うコマ',len(bad),bad[:8])
P
