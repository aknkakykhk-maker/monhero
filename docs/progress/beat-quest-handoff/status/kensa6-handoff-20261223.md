# 検査係6の引き継ぎ(2026-12-23 01:59)

## 次の1手
- **gate と ship の出力に、撮り比べの控えの中身を出す直し**(急ぎではない・未着手)。控え(`tools/browser/visual-intended.json`)に行があるとき、画面・大きさ・上限・理由・台帳の行の頭を並べる
  - 直す所: `tools/ctx.js` の gate / ship。控えの読み方は `tools/browser/visual-intended.js`(検査は `visual-intended-check.js`、決まりは `docs/rules/BUILD_CHECKS.md`)
  - 任意(ミハリ2の提案): `run-checks` が目印で始まる行を残す
  - 道具だけの小さい PR。確認はミハリ2。先に main を取り込み、送るのは `node tools/ctx.js ci-turn push`

## 済んだもの(触らなくてよい)
- #10391 新曲 `Beyond the Falling Sky`(short ver. とフル): 公開済み・本番で確認済み(曲選び・500で両方開く・最後まで鳴る)
- #10516 撮り比べの控えと更新履歴の高さ / #10473 月蝕の直し: 公開済み
- 月蝕の重さの続きは、ほかの担当へ移った(こちらでは持たない)

## 返事待ち・頼んだままの物
- なし。予約した見回りも残っていない

## はまった所(次に本番を確かめるとき)
- ブラウザは `proxy: { server: process.env.HTTPS_PROXY }` を付けて開き、本番の住所だけ通す。Supabase は `tools/playbot/lib/fake-supabase.js` が受ける形(`openSession`)のまま使う
- 曲の再生は `AudioBufferSourceNode` で見られるが、曲選びの試し聴き(繰り返し再生)も同じ形で出る。`loop` でないものだけを数える

## やってはいけないこと
- この引き継ぎの枝を、本体の手元で丸ごと取り寄せない(数GB)。`--filter=blob:none --depth=1 --sparse` の別の手元で `queue` と `status` だけを開く
