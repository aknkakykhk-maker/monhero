# 引き継ぎメモ: 演奏画面の見た目(リッタイくん2 → 次の人・2026-12-23)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係9 session_0113GBaFKYtVLoRjhrcyesfd / ミハリ2 session_0113GBaER4FT2ffSzpcp1DZz /
ヒカリくん(光)session_0113GBaErzxpL9w8osqxFPtt / カルワザくん2(軽量化)session_0113GBaCPg6D2gi2phUEMRzx / オンガクくん(音)session_0113GBaBRp4MhLGSjtfyfdRd /
ダンくん(SINGULARITY)session_0113GBaB9HdCUBQHNDwwi3Wm / ミトオシくん(視点)session_0113GBaCMjX2HBMwKTDcdRwQ

資料: [`hud-blade-2026-12-22`](../beat/hud-blade-2026-12-22/README.md)(刃の形・置き方・重さ・写真)・[`light-polish-2026-12-22`](../beat/light-polish-2026-12-22/README.md)(光)

## 1. 目的

モンヒロビートの演奏画面を作り直して公開する。①演奏中の表示「刃」②叩いた光「もっと派手」③サビ「月が満ちる」と曲の終わり「月蝕」④タップ音2つ。
**大型アプデとは別に、演奏画面だけで出す。公開の条件は、重さが今の本番以下。** 更新履歴とヘルプは、4つをまとめて1つにする。

## 2. 社長の言葉と決め

| 番号 | 中身 |
| --- | --- |
| r1222-082 | 「案1 刃」。「演奏中の残り時間とかスコアとかその他色々改良してね ジャケットの出し方とかますもんとかも」「もっとちゃんと考えて軽量化と品質の良質をして」 |
| r1222-167 | ジャケットは吊り画面・マスモンは四隅 |
| r1222-180 | 「この形で決まり」(仕上げの指摘4つ: 曲名を省かない・横の能力の札・ダンジョンの札・小さい端末のジャケット。直し済み) |
| r1222-168 | 叩いた光は強くする(そのあと「もっと派手」に決定) |
| r1222-177 | サビは「月が満ちる」・曲の終わりは「月蝕」 |
| r1222-144・175 | タップ音は今の6種類を残して2つ足す(「スパーク」「ポップ」)・演奏画面の強化と一緒に |
| r1119-160 | 端のコンボの数は、ノーツより手前に描く(変えない) |

ほかに: ノーツは65% / モンスターの体は変に動かさない / 新しい絵は足さない / 社長が iPhone で見て OK を出してから印を入れる

## 3. いまの状態

- **1本目 = PR #10587**(枝 `claude/beat-play-polish-off`)。4つのうち①②③を、公開の印を**切ったまま**入れる。ほかに、ふちのならし(#10554・#10566)・空中の線の直し・500 COMBO の位置(#10574)・止まるマスモンの直し
  - 印は3つ: `RHYTHM_HUD_LOOK_RELEASE`(30-rhythm-hud-look.jsx)・`RHYTHM_LIGHT_RELEASE`・`RHYTHM_SCENE_LIGHT_RELEASE`(17-release-changelog-login-missions.jsx)
  - ミハリ2は、16組を取り込む前の中身に「直す所なし」。最後の先端で OK を返すと言っている
- **2本目(公開)の下ごしらえ = 枝 `claude/beat-play-release`**(PR にしていない)。印3つを入・タップ音2つ・ヘルプ・オプションの説明・更新履歴まで入れて、検査が通っている
- #10568・#10566・#10574 は、中身が #10587 に全部入っている。**#10587 が main に入ったのを確かめてから閉じる**(窓口の決め)

## 4. 次の1手(この順)

1. #10587: CI が緑 → ミハリ2の OK → マージ係9へ「マージしてよい」→ main に入ったら、元の3本を閉じ、カルワザくん2とヒカリくんへ番号を知らせる
2. 窓口へ、社長に見てもらう所を渡す。デバッグ設定 → モンヒロビート デバッグ → ⚙️ 設定・記録 →「演奏中の表示「刃」」の「刃」と「演奏の光・サビ・曲の終わり」の「新しい物(全部)」。次の演奏から変わる。
   演出量が「最小」だと光が控えめになるので、「標準」で見てもらう。折り返す空中スライドの山と谷(ふちのならし)も、iPhone で見てもらう所
3. 社長の OK が出たら2本目を出す。`claude/beat-play-release` に main を取り込み、
   - 更新履歴: 同じ日のビートの改善は2件まで(検査が止める)。3件になる日は「描き方を軽くしました」「助手がお祝いの声を…」と1件にまとめる。題と文は枝に入っている(窓口は OK 済み。**最後の形を社長に見せてから出す**。助手の告知は付けない)
   - 撮り比べ `node tools/browser/visual-compare-check.js` の違いは、演奏中の画面(縦・横・回した横・PC)だけになるはず(12/23 に確かめた)。`tools/browser/visual-intended.json` へ、上の番号つきで1件ずつ書く
   - ミハリ2にもう1度見せる(印を真にする PR は、マージの前にもう1度と言われている)
4. SINGULARITY での「刃」: ジャケットは引っ込め、マスモンは薄くしてノーツの奥へ(案 B。朝に社長が見る。写真は資料の `6-singularity-2an.jpg`)。決まったら `30-rhythm-hud-look.jsx` の CSS に足す。
   印は `main[data-rhythm-tap-test]` に付く `data-rhythm-view-wild="1"`(ダンくんの枝 `claude/beat-singularity-20261223` に入っている)
   `main[data-rhythm-hud-look][data-rhythm-view-wild="1"] :is([data-hl-jacket],[data-hl-screen],[data-hl-rail]){display:none!important}` と `… [data-rhythm-side-monsters]{z-index:-1;opacity:.7}`
5. 立体の舞台の仕上げ(最初の依頼の4番)。試作は枝 `claude/beat-hud-blade`(消さない)。「刃」の公開のあと。ミトオシくんと、面の濃さ・縁・高さの数字を1か所の定数にそろえる約束
6. 窓口の言う「質感」は、中身を聞いていない。始める前に窓口へ確かめる

## 5. 触るファイルと関数

- `monster-hero/src/parts/30-rhythm-hud-look.jsx` … 刃の全部。置き場所の CSS(`RHYTHM_HUD_LOOK_CSS`)・字の板(`RHYTHM_HUD_INK`)・曲名(`rhythmHudLookNameFit`)・字の幅が広い端末(`rhythmHudLookFont`)
- `30-rhythm-play.jsx` … 刃へ値を渡す所(`hudLook`)だけ。1行が長いので `node tools/ctx.js find hudLook` で探す
- `30-rhythm-hit-light.jsx`・`30-rhythm-light-pen.jsx`・`30-rhythm-scene-light.jsx`・`30-rhythm-light-debug.jsx` … 光(ヒカリくん)
- 見張り: `rhythm-hud-look-check.js`(約2分。止め絵は `rhythm-hud-look-shots.js --views 縦,375,320,横,小横,回 --out <フォルダ>`)・`rhythm-hud-wedge-check.js`・`rhythm-landscape-hud-check.js`・`rhythm-screen-layout-check.js`・`rhythm-hit-light-check.js`(どれも tools/mode)
- 重さ: `node tools/mode/rhythm-layer-ablation.js --variants now,hud1 --runs 3 --to 24000 --raster 1 --mons 1 [--view 横]`。光も入れる時は、`mh_rhythm_light_v1`=`on` を足した版を作る。
  12/23 の値(合計の中央・3回ずつ): 縦 印が切 25.1 / 刃 23.2 / 全部 23.1 ms、横 24.3 / 22.5 / 21.3 ms。**iPhone の実機は、まだ測っていない**。1回のぶれは ±2ms

## 6. 試して駄目だった事・つまずいた所

- **CI の箱の字体(DejaVu Sans)は、手元(Inter)より字の幅が広い。** 手元で通っても CI で「道へ入る」と落ちた。手元で同じ物を見るには `--font "DejaVu Sans"`
- コンボの数の置き場所は、板の「色の付いている所」で測る。箱の大きさで見ると見落とす(12/23 まで検査がそうなっていた)
- 更新履歴のぶつかりを「両方残す」だけで解くと、main が1件にまとめた項目を戻してしまう。**main 側を正として、自分の足した分だけを差し込む**
- 印の定数を 30番台の部品に置くと、`RELEASE_FLAGS`(17番)が読む時にまだ無く、ヘルプが「公開前」のまま固まる(`help-live-flags-check.js` が見張る)
- `RELEASE_FLAGS` に印を足したら、`tools/mode/raid-jack-check.js` の印の一覧にも足す
- `rhythm-webgl-notes-check.js`(3分)と `rhythm-gpu-band-check.js`(6分)に短い時間切れを付けると、「ブラウザが閉じた」で落ちたように見える
- 刃の CSS で `main` 自身を対象にした `@container` は効かない(main が入れ物なので)。main の変数は `clamp()` と cqw・cqh で書く
- 演奏中の光の描き手は、WebGL の頂点の番号 5〜7 を使う。ほかの描き手を足す時は 5〜7 を使わない
