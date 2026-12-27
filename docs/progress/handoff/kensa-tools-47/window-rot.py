# window-rot.py <window-look-shoot.js の道> <出す道(写しの tools/ui の下)>: 窓を🔄横(縦のまま画面を回す)で撮る台本を作る
# 使う: node <出す道> --out <置き場> --only pick-icon,mb-fuse --sizes tate --workers 2。写真は左へ90度回して見る。終わったら写しから消す
# 窓を開いた後に回すと、窓だけ縦のまま残る。必ず回してから開く
import sys
t = open(sys.argv[1]).read(); k = "        await page.evaluate(() => { window.__before = window.__fixed(); });"
assert k in t
open(sys.argv[2], 'w').write(t.replace(k, "        await page.evaluate(() => { if (!RHYTHM_VIEW_ROTATION.active()) RHYTHM_VIEW_ROTATION.set(RHYTHM_VIEW_ROTATION.preferredAngle()); }); await page.waitForTimeout(1300);\n" + k))
