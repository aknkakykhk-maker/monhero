import glob,re,os
import sys;S=sys.argv[1]+'/';N={'スターバースト・ストリーム':'star','デスブルーム':'bloom','悪夢フィナーレ':'akumu','ライジングブースト':'rising','エクリプスノヴァ':'eclipse','ダイスキライライ':'daisuki'}
for d in ('bo-mi','bo-o'):
    for f in glob.glob(S+d+'/*.jpg'):
        m=re.match(r'.*/\d+-(.*)-(\d+)\.jpg',f);o=S+'bo/'+N[m[1]];os.makedirs(o,exist_ok=True);t=f'{o}/f{int(m[2]):05d}.jpg'
        if os.path.lexists(t): os.unlink(t)
        os.symlink(f,t)
