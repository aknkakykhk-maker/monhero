## 何を直したか

古い Android の Chrome(98 まで)に無い書き方を、ゲーム全体から探してやめました。ビートクエストの公開の印は切のままです。

| 場所 | 前は | 直し方 |
| --- | --- | --- |
| ビートクエストの武器の持ち替え | `findLast` で戦いの画面が開けない恐れ | 後ろから回す |
| ビートクエストの案内 | `:has()` で物を探す所が止まる(Chrome 104 まで) | 探せない時は、その案内だけ出さない |
| 合体技の絵 2か所・★公開中の神殿の儀式の虹 | `createConicGradient` が無く、虹の「再生」が真っ暗 | 無い時は線のグラデーション |
| ★公開中の技の絵(ゴースト・キュービ・ユグドラシル) | `roundRect` が無く、12枚の絵が作れない | `index.html` のいちばん先で、**無い端末にだけ**代わりを足す(編集元 `tools/site-source.html`) |

代わりを足したので、古い端末のモンヒロビートのノーツも、前からの板から、ほかの端末と同じ見た目に替わります(窓口OK)。処理を4分の1に落としても、コマの間は 33→17ミリ秒で、伸びていません。

新しい端末の見え方は変わりません(神殿の「再生」は画素の差0・`roundRect` は元の関数のまま)。本物の古い端末では見ていません。
保存(`mh_*`)・ランキングは触っていません。

## どこを見ればよいか

`docs/progress/old-android-writing-2026-12-28/`(README と写真3枚)

## 検査

- 足した検査: `new-writing-check.js`(部品・`data`・`sw.js` に、守りの無い新しい書き方が無いか)・`boot/round-rect-fallback-check.js`(代わりの絵が本物と同じか・91枚)
- `beat-quest-map-go-check.js`・`beat-quest-arm-hold-check.js` の待ち方を直し、`arm-hold` を必ず選ぶ表に載せました
- `node tools/run-checks.js --changed`: 471本 OK(eafe562cd)。2本(`ep1-flow`・`teach-later`)は、4組で同時に回した1回目に落ち、1本ずつで通りました。`teach-later` はブラウザが落ちた物(Target crashed)。`ep1-flow` は落ちた中身が残っておらず、わけは確かめられていません
- その後に足した更新履歴・注釈・資料の分は、更新履歴の検査19本が OK。main 16a737d1b を取り込んだ後に、必須23本と、足した2本・`guide-place`・`arm-hold` が OK
- 1回目の CI(c1b10a145)は `beat-quest-teach-later-check.js` が赤。公開の印を書き換えるために、25MB の本体をブラウザの側(Playwright の `route.fetch`)で取り寄せ直していて、それが失敗すると「NG」も書かずに落ちる形だった(同じ形の落ち方を、取り寄せを途中で切って再現)。配る側で書き換える形に直した。#11278 の CI でも1回目に同じ検査が赤になっていて、この PR の中身だけが元ではない。落ちた時に、わけの行も出すようにした
- `beat-quest-arm-hold-check.js` は、1コマずつの時間を見る検査なので、「最後に1本ずつ回す組」へ移した。見る物・判定は同じ

更新履歴: 細かい直しを1件(窓口が文を決めた)。ヘルプ: 遊び方が変わらないので変えていません。

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_0113GBaEmVpJRcSYvBNLy4cP
