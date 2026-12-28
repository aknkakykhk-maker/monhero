# 検査部の道具(68)

`.txt` を外し、`@S@` を自分の作業置き場へ置き換える。写しは `@S@/r`(作り方は下)。前の道具は `kensa-tools-67/README.md`。

写し: `git worktree add -f --detach <作業置き場>/r <先端>` → `ln -s /home/user/monhero/tools/node_modules tools/node_modules` → `node tools/build.js`(約80秒)。約9GB あり、1つ作るのに数分かかる。2つ目は作らず、中で `git checkout --detach <先端>` → 組み直して使い回す。

★写しの中で画面の検査を回す時は、先にこれを打つ。打たないと、番人の道具が手元と写しの2か所から読まれて、ブラウザを開く所で止まる(番人は外さない。写しの側の1つに揃えるだけ)。

```
export NODE_OPTIONS="--use-openssl-ca --max-old-space-size=8192 --require=$PWD/tools/ci/no-production.js"
```

| 道具 | 使い所 |
| --- | --- |
| `flow.js` | 仲間が倒れた後の戦いが続くか。`--case a,b,…,q --size 844x390`(ふつう・短く・なし・周回・飛ばす・連打・全員・相打ち) |
| `trim.js` | 持ち物が上限の時の戦利品と「持ち物を減らす」。`--case mid,end --pre 1 --taps 2 --gap 250 --size 390x664` |
| `rest.js` | 窓を閉じた後に指を受け止める1枚が、残り続けないか。`--case mid,end --size …` |
| `keshi.js` | 公開の形で、消えるのが名簿の27個だけか・公開の後の記録が残るか(保存の口を見張る)。`node keshi.js 1,2,3,4`。公開の形は写しの中だけで作り、終わったら `git checkout -- .` で戻す |
