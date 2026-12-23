#!/bin/bash
# 外の網を切った囲いの中で命令を動かす(囲いの中の localhost だけ使える)。
#   ./offline.sh node 見る道具.js
# この環境は proxy が無くても外へ出られる。WebKit で開いたゲームが本番の Supabase へ届かないよう、WebKit は必ずこの中で動かす(wk.js が、外なら始めない)。
exec unshare -r -n bash -c 'python3 -c "import fcntl,socket,struct; s=socket.socket(); fcntl.ioctl(s,0x8914,struct.pack(\"16sH14s\",b\"lo\",0x49,b\"\"))" && exec "$@"' _ "$@"
