# 引き継ぎメモ: フロリエルの技の専用の絵と音を本体へ(残り17技)(2026-12-19)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。
(担当はクロード側スコアくん。中身は戦いの演出なので、戦い・モンスターの部の手引きも要る所だけ読む)

## 頼まれていること(窓口 12/19 10:07・10:20)

フロリエルの18技(通常9・固有9)のうち、**入っていない17技**の専用の絵と音を本体へ入れる。1つの PR に複数入れてよい。
CI 緑で自分でマージし、入れた技の一覧を【報告】完了で窓口へ返す(報告は最後の発言に書いて止まる。send_message は使わない)。

- まとめ: 引き継ぎの枝 `chappy/beat-quest-handoff` の `docs/progress/beat-quest-handoff/requests/floriel-all-18-assets-20261219-1014.md`
  (各技の素材のコミット・枝・時刻・尺の指定と「組み込み共通条件」がある。**まずこれを全部読む**)
- 技ごとの依頼書(同じフォルダ): `floriel-ice-u9-approved-20261219-0953`(固有 Lv.8)・`floriel-oath-u8-v2-approved-20261219-0955`(固有 Lv.7)・
  `floriel-petal-n9-approved-20261219-0958`(通常 Lv.8)・`floriel-inherited-u1-u4-reviewed-20261219-0959`・`floriel-inherited-winter-u7-reviewed-20261219-1001`・
  `floriel-normal-n2-n6-reviewed-20261219-1003`・`floriel-n3-n4-u2-reviewed-20261219-1006`・`floriel-n1-n7-u3-reviewed-20261219-1008`
- ぽっけの枝を丸ごと取り込まない。対象のファイルだけ(`git checkout <コミット> -- <パス>` か `git show <コミット>:<パス>`)
- 決まり: 技の数字・効き目・技名・着弾の判定・保存・ランキングは変えない / `FLORIEL_OPEN` は false のまま / 効果音は音の決まり(`monster-hero/audio/CLAUDE.md`)と音量をそろえる /
  起動時にまとめて読まない / `attack-preview-parity-check`・`skill-motion-check` を通す / 人物の絵は無加工

### 組み込み共通条件(まとめの最後の段から・要点)

- 通常技は溜めなし。固有技は 650ms の溜め・帯・暗転・属性の粒と、**今までの溜めの音を残す**(Lv.7 だけ swing、ほかは magic-cast)
- 放つ音と今までの基本の音を二重に鳴らさない
- 会心・軽量・動きを減らす設定・ミュート・音量は今までどおり。終わった後・画面を移った後に遅れて鳴らない

## もう入っている物(Lv.5 で作った仕組み・これを広げる)

- 固有 Lv.5「雪原の花よ奇跡を灯せ」: PR #10251(マージ済み)。音の時刻の直しが PR #10262(この会話の最後に出した・CI 待ち。マージ済みかを先に確かめる)
- 資料: `docs/progress/floriel-u6-bouquet-2026-12-19/README.md`
- 仕組み(`monster-hero/src/parts/24-battle-fx-renew.jsx`):
  - 絵: `BATTLE_FX_RENEW_SHEETS` に `lazy: true` で足す。4コマは横1列の帯にして `f`(決まったコマ)で1コマずつ出す(2×2 の素材は可逆で並べ替える。Lv.5 のやり方は README)
  - 音: `BATTLE_FX_RENEW_SE_LAZY` に足す(バトルを開いた時の先読みに入らない)。先読みは `BATTLE_FX_RENEW_LAZY_OF.Floriel` に足すと、フロリエルが並んだ時だけ読む
  - 技の見分け: `battleFxRenewIsFlorielU6`(`skillMotionSlotOf` の 出自・固有/通常・枠)。**名前の文字列で決め打ちしない**。17技に広げるなら「枠 → 組み立て」の表にして一般化する
  - 組み立て: `BATTLE_FX_RENEW` の `florielU6Charge`(溜め)・`florielU6`(放つ)。hide で今までの絵(光の雨 `.ark-holy-rain__*` など)を隠す
  - 図鑑の攻撃アクション: `57-screen-monster-dex.jsx` の `BattleFxRenewLayer only={[...]}`(出す技をしぼる)と、`60-app.jsx` の `playDexAttackPreview` の音(`battleFxRenewPreviewSe`・`BATTLE_FX_RENEW_PREVIEW_SE_KINDS`)。通常技は溜めが無いので、放つ時に鳴らす形を足す要る
- 見分けの注意: 固有 Lv.5 と通常 Lv.7(冬虹)などは型の表で `sig`(見せ場の動き。フロリエルは `arkHolyRain` の光の雨)なので、型(theme)では引けない。`skillMotionSlotOf` で枠を見る
- 確かめる道具: `tools/battle/floriel-u6-fx-shots.js`(撮るブラウザでだけ公開の印を入にする・本番の部品を台に並べる・図鑑の本物の画面を開く・音の記録)。17技に広げて使う
- 音量: 戦いの効果音は -18 LUFS・真のピーク -1 dBTP 未満・倍率1つだけ・圧縮なし・44.1kHz ステレオ 192kbps・タグなし(`tools/battle/battle-fx-renew-assets.js` と同じ)。
  **承認の比較動画の音の位置と、本体で鳴らす時刻がそろうかを、動画の音の大きさの時間変化で確かめる**(Lv.5 は 90ms ずれていた)

## 進め方の案

1. まとめと8件の依頼書を読み、技ごとに「素材のコミットとパス・絵の形(384²/448²・コマ数)・放つ尺・着弾の時刻・音の位置・今の音(残す/替える)」の表を作る
2. 仕組みを「枠 → 組み立て」の表に一般化する(Lv.5 も同じ表へ)
3. 数技ずつ入れて、撮る道具で 縦390・縦320・横844 を確かめる(バトル・図鑑)。写真(着弾の止め絵・左=今・右=直し)を PR に載せる
4. main がよく進むので、CI 緑のあとマージ前に生成物(`game/10-core.js`・`index.html`)がぶつかったら、`merge-main.js` → main 側を取ってビルド → 手元の検査 → 送る → すぐマージ、でよい(中身の CI が緑なら)
