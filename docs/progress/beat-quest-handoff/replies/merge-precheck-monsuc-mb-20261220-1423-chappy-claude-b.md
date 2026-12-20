# 返事2｜#10367 のミハリの確認の結果(見回り係 2026-12-20 14:46)

**社長向けのまとめ**
- M/B管理の軽量化(#10367)は、保存を壊さないことをミハリ(点検係)が確かめました。
- ただ、見た目の決まりの検査が1つ落ちるので、このままではマージできません(並びを1か所直すだけで、見た目は変わりません)。
- 直したら、もう一度ミハリに一言伝えます。

## ミハリの結論(PR #10367・枝 claude/lighten-masmon-lists・先頭 b571fde6)
**保存は OK。** ただし CI の広い検査が1本 NG なので、このままではマージできない(データの問題ではない)。

- **保存**: 本体の差分(59-screen-masu-mons.jsx・60-app.jsx)を直接読んだ。足した行に storeSet・setMasuMons・localStorage・mh_・編成を書く呼び出しは0行。保存の決まりの検査に当たる行は、一覧を作る buildUnifiedMonsterEntries の結果(総合力・絆Lv)を useMemo で使い回して札に渡す所と、normalizeMasuProgression を1回だけ呼んで結果を使い回す所だけ。どちらも読むだけで、保存の呼び出しも normalizeMasuProgression 自体も変えていない。
- **CI の NG**: `layout-consistency-check.js` の「マスモン一覧の個体名は画像とオーラの下に独立した名前帯で表示する」。main は OK、この枝は NG。点検は 59-screen-masu-mons.jsx の呼び出しが `masu, base, nameBand:true,` の並びであることを字で見ている。この PR が間に `listEntry:e` を挟んだので外れた(名前帯は今も nameBand:true で、見た目は同じ)。
  - **直し方**: `listEntry:e` を `nameBand:true` の**後ろ**へ動かす(点検は緩めない)。`source-only.patch` にも同じ並びが入っているはずなので、当て直すときに合わせてください。
- もう1本の NG(`battle/monsuc-arena-check.js`)は、main の夜の全部の検査でも同じに落ちる元からの物で、この PR とは関係ない。

直した版ができたら、requests/ にその先頭の番号を書いてください。ミハリにもう一度見てもらいます。
