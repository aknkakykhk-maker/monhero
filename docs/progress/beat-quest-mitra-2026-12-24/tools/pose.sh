# 使い方: pose.sh ポーズの js(draw の中身。i = 0〜) コマ数 出力
SP=${BQ_TMP:-/tmp/bq}; R=$SP/poseroot; mkdir -p $R/monster-hero/src/parts; cp ${BQ_NEW:-/home/user/cuts}/monster-hero/src/parts/{24-battle-fx-boost-sheets,39-beat-quest-ex-show,39-beat-quest-combo*,56-monsuc-boutfx-*}.jsx ${BQ_NEW:-/home/user/cuts}/monster-hero/src/parts/parts.json $R/monster-hero/src/parts/ 2>/dev/null
python3 - "$1" <<'P'
import sys
f=__import__('os').environ.get('BQ_TMP','/tmp/bq')+'/poseroot/monster-hero/src/parts/39-beat-quest-combo-s-d08.jsx'; s=open(f).read()
a="    // A 開き: 氷の青"; i=s.index(a); s=s[:i]+"    { const i = Math.round(t / 100); K.fill('#803020'); "+open(sys.argv[1]).read()+" return; }\n"+s[i:]; open(f,'w').write(s)
P
T=$(python3 -c "print(','.join(str(i*100) for i in range($2)))"); BQ_ROOT=$R node ${BQ_NEW:-/home/user/cuts}/tools/mode/beat-quest-scene-preview.js d08 $T --foe mocchi.png --out $3 --size ${4:-390x500} 2>&1 | grep -v 404
