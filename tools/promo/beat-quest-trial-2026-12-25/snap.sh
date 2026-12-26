#!/bin/bash
# REPO=<リポジトリ> KIT_OUT=<置き場> bash snap.sh 名前 … snap.sh と同じ。ただし絵・音・src も写す(同じ実体を指すリンクなので場所は食わない)。写しを作った後に枝を替えても、写しの中身は変わらない
B=${REPO:-/home/user/monhero}; [ -d "$B/monster-hero" ] || { echo "REPO=<リポジトリの場所> を付ける"; exit 1; }; D=${KIT_OUT:?}/snap-$1; rm -rf "$D"; mkdir -p "$D"; cp -rl "$B/monster-hero" "$B/tools" "$D/"; [ -f "$B/package.json" ] && cp "$B/package.json" "$D/"; mkdir -p "$D/docs"
for f in $(grep -rlE "const BEAT_QUEST_(RELEASE|TRIAL_NOTICE_RELEASE|WIELD_RELEASE) = false" "$D/monster-hero/game" "$D/monster-hero/game-system.compiled.js"); do cp "$f" "$f.x"; mv -f "$f.x" "$f"; sed -i -E "s/const BEAT_QUEST_(RELEASE|TRIAL_NOTICE_RELEASE|WIELD_RELEASE) = false/const BEAT_QUEST_\1 = true/" "$f"; done
for k in RELEASE TRIAL_NOTICE_RELEASE WIELD_RELEASE; do echo "$k $(grep -rl "const BEAT_QUEST_$k = true" "$D/monster-hero/game" | wc -l)か所"; done
# 会話の node が、作業ツリーの first-tap.js を先に読んでいる。写しの方は、もう付いていたら何もしない
F="$D/tools/boot/first-tap.js"; sed "s/  await context.exposeBinding(\(.*\));$/  try { await context.exposeBinding(\1); } catch (e) { return context; }/" "$F" > "$F.x"; mv -f "$F.x" "$F"
