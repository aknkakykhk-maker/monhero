# standin-mk.py <asset-storage-check.js の道> <standin-body.js の道> <出す道(写しの tools/boot の下)>
# 使う: 出来た台本を node <出す道> --part stand-in で回す。ONLY=0,1,2 で場面をしぼる。終わったら写しから消す
import sys
s = open(sys.argv[1]).read(); a = s.index("    const homeOn = (await ask('original_home', OFF)).on")
open(sys.argv[3], 'w').write(s[:a] + open(sys.argv[2]).read() + "\n    await c16.close(); return;\n" + s[a:])
