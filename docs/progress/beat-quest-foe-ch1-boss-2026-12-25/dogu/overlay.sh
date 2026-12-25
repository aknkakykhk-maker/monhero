# 手元だけの重ね合わせ: いまの枝+武器の絵。送らない
cd /home/user/monhero; S=__S__; git branch -D tmp-local-rec-71 -q 2>/dev/null; git switch -q -c tmp-local-rec-71 && git apply --3way $S/w2.diff 2>&1 | grep -i "conflict\|error"
python3 - <<'E'
import re
p='monster-hero/src/parts/39-beat-quest-bout.jsx';s=open(p).read()
for m in re.finditer(r'<<<<<<<[^\n]*\n(.*?)=======\n(.*?)>>>>>>>[^\n]*\n',s,re.S): print('--- ours'); print(m[1][:700]); print('--- theirs'); print(m[2][:900])
E
