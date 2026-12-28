# 検査部の道具(66)

道具の本体は 65 の物をそのまま使う(`kensa-tools-65/`)。66 で足した「やり方」だけを書く。

## 写しを作る(必ずこの形で)

```
S=<自分の作業置き場(省略なしの道筋)>; W=<名前>
git worktree add -q --detach "$S/$W" <先端40桁>
ln -s /home/user/monhero/tools/node_modules "$S/$W/tools/node_modules"
sed "s#/home/user/monhero/tools#$S/$W/tools#" /root/.cache/monhero/monhero-no-production.cjs > "$S/guard-$W.cjs"
export NODE_OPTIONS="--use-openssl-ca --max-old-space-size=8192 --require=$S/guard-$W.cjs"
cd "$S/$W" && node tools/build.js      # 約70秒
```

- `NODE_OPTIONS` を替えないと、元の置き場の道具と二重に読まれて「__mhFirstTap has been already registered」で全部落ちる。本番への通信を止める守りは残したまま、写し側の同じ道具を読ませている
- 写しは1つ約9GB。3つで空きが無くなり、命令の出力まで消えた。**同時に2つまで**。片づけは、省略なしの道筋で `git worktree remove --force <道筋>`

## 時々落ちる検査の見分け方

1. 前の先端・ほかの PR・main の CI でも落ちていないかを、台の記録から引く(`cilog.sh`)
2. 「画面の処理を遅くする」(`Emulation.setCPUThrottlingRate`)だけでは再現しない事が多い。**鳴らした・押した直後に短く詰まらせる**、**1コマごとに実時間の待ちを足す**、の2つで再現できた
3. 直しを受け取る時は「わざと詰まらせて緑」と「本物を壊して赤」の両方を自分で回す

## 本物の窓を2つ開く(ビートクエストの保存)

`tools/mode/lib/beat-quest-battle-page.js` の写しで、`browser.newPage(...)` を `browser.newContext(...)` + `newPage()` に替え、`main` へ `cx` を渡す。2つ目の窓には、保存の種(`addInitScript(SEED)`)を**入れない**(入れると開くたびに書き直る)。第10話をクリアした後は `firstClear` が付かないので、続きの記録の確かめは別の回でやる。
