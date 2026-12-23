# 引き継ぎメモ: 演奏画面の見た目(リッタイくん2 → 次の人・2026-12-23)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

窓口 session_0113GBaCCe57vnmvsZ6f3TFr / マージ係9 session_0113GBaFKYtVLoRjhrcyesfd / ミハリ2 session_0113GBaER4FT2ffSzpcp1DZz /
ヒカリくん(光)session_0113GBaErzxpL9w8osqxFPtt / カルワザくん2(軽量化)session_0113GBaCPg6D2gi2phUEMRzx / オンガクくん(音)session_0113GBaBRp4MhLGSjtfyfdRd /
ダンくん(SINGULARITY)session_0113GBaB9HdCUBQHNDwwi3Wm / ミトオシくん(視点)session_0113GBaCMjX2HBMwKTDcdRwQ

資料: [`hud-blade-2026-12-22`](../beat/hud-blade-2026-12-22/README.md)(刃の形・置き方・重さ・写真)・[`light-polish-2026-12-22`](../beat/light-polish-2026-12-22/README.md)(光)

## 1. 目的

モンヒロビートの演奏画面を作り直して公開する。①演奏中の表示「刃」②叩いた光「もっと派手」③サビ「月が満ちる」と曲の終わり「月蝕」④タップ音2つ。
**公開は、大型アップデートと同じ日に「全部まとめる」**(12/23 社長の決定。演奏画面の強化・SINGULARITY・見やすい視点・上がる/下がるスライド。前の「演奏画面だけで単独で出す」は取り消し)。
公開の条件は、重さが今の本番以下。更新履歴とヘルプは、4つをまとめて1つにする。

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
  - ミハリ2は、先端 92f6e912 に OK(12/23)。main の取り込みだけなら見直しは要らない
- **公開の下ごしらえ = 枝 `claude/beat-play-release`**(PR にしない。push して止めてある)。単独では出さず、**大型アップデートの公開の PR にまとめる**。入れ方は §4b
- #10568・#10566・#10574 は、中身が #10587 に全部入っている。**#10587 が main に入ったのを確かめてから閉じる**(窓口の決め)

## 4. 次の1手(この順)

1. #10587: CI が緑 → ミハリ2の OK → マージ係9へ「マージしてよい」→ main に入ったら、元の3本を閉じ、カルワザくん2とヒカリくんへ番号を知らせる
2. 窓口へ、社長に見てもらう所を渡す。デバッグ設定 → モンヒロビート デバッグ → ⚙️ 設定・記録 →「演奏中の表示「刃」」の「刃」と「演奏の光・サビ・曲の終わり」の「新しい物(全部)」。次の演奏から変わる。
   演出量が「最小」だと光が控えめになるので、「標準」で見てもらう。折り返す空中スライドの山と谷(ふちのならし)も、iPhone で見てもらう所
3. **「刃」の印を入れる前に直す**: コンボの数字は、段が上がった瞬間にその場で焼く作り(`RHYTHM_HUD_INK` の `digitSet`。ふつうの段は10字・500コンボの虹色は40字)。
   今の表示の同じ作りでは、500コンボの瞬間に、電話に近い遅さで 113ms 止まっていた(カルワザくん2の測定)。次の段の数字を、演奏中に1コマ1字ずつ先に焼く形にする。手本は枝 `claude/beat-small-text-gc` の `30-rhythm-stage-canvas.jsx`・`stepEarly`(19ms まで下がった)
4. SINGULARITY での「刃」: **社長の決定(12/23)「B 道の奥へ置く」** = ジャケットは引っ込め、マスモンは薄くしてノーツの奥へ(写真は資料の `6-singularity-2an.jpg`)。
   **#10601(SINGULARITY)が main に入ったあとの別の PR で、印は切のまま**、`30-rhythm-hud-look.jsx` の CSS に足す。印は `main[data-rhythm-tap-test]` に付く `data-rhythm-view-wild="1"`(ダンくんの側が付ける)
   `main[data-rhythm-hud-look][data-rhythm-view-wild="1"] :is([data-hl-jacket],[data-hl-screen],[data-hl-rail]){display:none!important}` と `… [data-rhythm-side-monsters]{z-index:-1;opacity:.7}`
5. 立体の舞台の仕上げ(最初の依頼の4番)。試作は枝 `claude/beat-hud-blade`(消さない)。「刃」の公開のあと。ミトオシくんと、面の濃さ・縁・高さの数字を1か所の定数にそろえる約束
6. 窓口の言う「質感」は、中身を聞いていない。始める前に窓口へ確かめる

## 4b. 公開の入れ方(大型アップデートの PR へ)

枝 `claude/beat-play-release` には、下の全部が入っていて、印を入れた形の検査が通っている(12/23)。枝ごと取り込んでも、1つずつ移してもよい。

1. 印3つを true にする: `RHYTHM_HUD_LOOK_RELEASE`・`RHYTHM_LIGHT_RELEASE`・`RHYTHM_SCENE_LIGHT_RELEASE`
2. タップ音2つ: 枝 `claude/beat-tap-se-2`(f092b434)
   光の最後の直し3つ(ヒカリくん c73bcb61・665ab93f・fc7c8691): **端末の「動きを減らす」設定でも光を控えめにする直しは、印を入れる前に必ず要る**。#10587 には入っていない。続きのメモは枝 `claude/beat-light-polish-1222` の `docs/progress/handoff/beat-light-2026-12-23.md`
3. ヘルプとオプションの説明: `monster-hero/data/help.js`(`rhythm-play-screen` ほか)・`29-rhythm-screens.jsx`(ラッキー・ベスト比・ライフの大きさ・能力のカットイン)
4. 更新履歴(窓口は OK 済み。**最後の形を社長に見せてから出す**。助手の告知は付けない。`date` は出す時の実時刻)
   - 題: モンヒロビートの演奏画面が新しくなりました(type:'update'・group:'rhythm'・helpId:'rhythm-play-screen')
   - スコア・ライフ・残り時間・コンボ・「MARVELOUS」などの文字の形と、並べ方を変えました。
   - 演奏中に、遊んでいる曲のジャケットが出るようになりました。長い曲名も省かずに出ます。
   - マスモンは左右の足場に立ち、能力の残り時間がそのマスモンのそばに出ます。
   - 設定の「能力のカットイン」は、能力の名前を足もとに出すかどうかに変わりました。
   - 小さい横画面でも、空中と地上の「MARVELOUS」などの文字が重ならないようになりました。
   - 「月蝕」では、ノーツを取ったときの光が大きく明るくなり、火花ときらめきが飛び散ります。
   - サビで道の左右のふちが光り(「月蝕」のとき)、曲の終わりに月がのぼる場面が出ます。
   - タップ音に「スパーク」と「ポップ」が増えました。オプションの「音」の「タップ音のセット」で選べます。
   - 鑑賞・練習・タイミング合わせの画面は、前の表示のままです。叩くタイミング・スコア・記録も変わりません。
5. 撮り比べ: 違いは演奏中の4画面だけ(12/23 に確かめた)。`tools/browser/visual-intended.json` へ書く線は、`beat-play` の rot 6.5・yoko 6.4・tate 5.4・pc 1.8(`ok` は r1222-180)
6. ミハリ2にもう1度見せる(印を真にする PR は、マージの前にもう1度と言われている)

## 4c. 小さい直し2つ(12/23 外の目の指摘。2つとも本当なのを確かめた。#10587 と #10601 が両方入ったあとに直す)

1. **ヘルプの文が合わなくなる**: `help.js` の「月蝕で続けて遊ぶとき」(`次の曲でも使えるように、よく出たノーツの絵を一部残します`)。#10587 から、WebGL の端末では、絵を GPU へ渡したら元の絵を手放し、次の曲で焼き直す(`common.txt` の `dropSpriteCanvases`)。
   更新履歴の「曲が始まる前と曲の途中で、少しずつ先に用意する」とそろう文に直す。案: 「「月蝕」と「月蝕（固定）」では、ノーツの絵を、曲が始まる前と曲の途中で少しずつ用意します。観戦で使った絵は観戦を閉じると手放します。」
2. **サビの光が入の時だけ、続けて遊んだ2回目の始まりで、背景が1回目より少し明るい**(絵の濃さ 0.92 のはずが 1.0。サビの直前で元に戻る)。`RHYTHM_SCENE_LIGHT_RELEASE` が切なので、本番には出ない。印を入れる前に直す。
   わけ: `30-rhythm-play.jsx` の `sceneMarkRef` は「前に書いた印」を覚え、同じ印なら書かない。演奏の画面の部品が作り直されると印は消えるのに、覚えている印は前の曲のまま残る。直し方: 演奏を始める所(`beginRun`)で `sceneMarkRef.current=''` に戻す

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
- 小さい横画面(568×320)は、ライフの線から「COMBO」の字まで45pxしか無い。コンボの数はそこだけ小さくしてある(`C.cap`)
- 刃の CSS で `main` 自身を対象にした `@container` は効かない(main が入れ物なので)。main の変数は `clamp()` と cqw・cqh で書く
- 演奏中の光の描き手は、WebGL の頂点の番号 5〜7 を使う。ほかの描き手を足す時は 5〜7 を使わない
