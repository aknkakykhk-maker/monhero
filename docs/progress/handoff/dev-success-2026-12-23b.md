# 引き継ぎメモ: ソダテくん2(モンヒロサクセス)(2026-12-23 昼)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモ、の順に読む。前のメモ `dev-success-2026-12-23.md` は、下に無い事を調べる時だけ。前の会話の中身は読みに行かない。

## いまの状態

| 枝(どちらも PR なし・印は切) | 先端 | 中身 |
|---|---|---|
| `claude/monsuc-overall4-20261223` | `8712b7744` | 総点検の4つ(8・11・12・15位)。#10585 の控えの上 |
| `claude/monsuc-new-aids-plan` | このメモのコミット | 新しい助手3人と β4。上の枝と `claude/monsuc-tsuika-show` を取り込み済み |

- 土台は #10585 の控え `claude/success-wood-rooms-20261222-review`(`e3644ace4`・#10583 の全画面の一新の上に重ね直した版)。控えはその後 `dc4385b6` へ進んでいる。main に入ってから取り込めばよい
- #10600(友情タッグの「×」)は main に入った
- アワセくん(session_0113GBaBs5axLmCo8oAN9ibQ)へ2本の枝名を送った。全部を重ねて検査している
- ミハリ3(session_0113GBaF1oYLnb2dTF8s8t1X)へ助手の枝の確認を頼む(頼んだかどうかは、このメモの最後の「頼んだ事」)

## ミハリの確認(2026-12-23)

- **ミハリ3 の OK**: 助手の枝の `5a46cb75f5b940da63cae1d95c18665116bc261c`。総点検の枝 `8712b7744` も OK。そのあとに足したのは、このメモだけ
- **`claude/monsuc-tsuika-show` は単独の PR で出さない**(公開の印が無く、入れるとすぐ見えてしまう)。助手の枝に、印の後ろへ入れた形で取り込み済み
- main を取り込むだけなら見直しは要らない。手で解いた所・検査で直した所が出たら、新しい先端とファイルの名前を送る
- マージの条件: #10585 と、下に重ねた枝が先に入る・PR の先端で CI が全部成功
- 印 `monsucBeta4` を入れる PR は、もう1度見てもらう。SQL はその前に窓口が流す
- 取り下げた最初の β4(版10)の記録は控え(`meta.beta4`・`mh_monsuc_record_beta4_v1`)。新しい β4 は `beta4v11`・`mh_monsuc_record_beta4_v2`。混ぜない・消さない

## 社長の決定(窓口から)

- 大型アップデートは 12/24 20:00 より前に出すのが目標
- 総点検の4つと、メモリアルモンスターの助手3人の一言は「この形で進める」
- 新しい助手3人の画面は「この形で入れる」(縦320と横の結果の直しも)
- ききの +17.1%(上手な人・はじめから居る6体)は「このまま出す」。変えない
- 前からの決まり: 新しい絵は作らない・いまのβ版のランキングの計算は変えない・公開の印は社長の合図まで切

## ① #10585 が main に入った後の手順

1. `git fetch origin main` → 総点検の枝で `node tools/merge-main.js`。#10585 がこの枝の控えと同じ中身なら、ぶつからない
2. `node tools/run-checks.js --changed` → `node tools/ctx.js gate` → `node tools/ctx.js ship "<題>" --no-merge` で PR。写真の OK は済み。更新履歴とヘルプは書かない(印が切なので、プレイヤーには見えない)
3. 総点検の PR が入ったら、助手の枝で同じ事をする。台詞の `data/monhero-success-script-*.js` がぶつかったら手で解かず `node tools/success/build-script.js`。ほかの解き方は `docs/progress/monsuc-new-aids-2026-12-22/MERGE-2026-12-23.md`
4. 助手の枝はミハリの OK が必須。先端が動いたら、その最終版で確かめ直してもらう(`REVIEW-REQUEST.md` の番号も直す)
5. CI が全部緑で、マージはマージ係9(session_0113GBaFKYtVLoRjhrcyesfd)へ。PR の枝へは `git push` でなく `node tools/ctx.js ci-turn push`

## ② 公開の日の SQL と順番

1. 助手の枝が main に入っている事を確かめる(印は切のまま)
2. **窓口が SQL を流す**: `docs/sql/monsuc-rank/MONSUC_RANK_BETA4_REOPEN_APPLY.sql`(前の `MONSUC_RANK_BETA4_APPLY.sql` は流し済み・その後で送信口を止めてある)
3. `MONSUC_RANK_BETA4_REOPEN_VERIFY.sql` で確かめる
4. そのあとで、印を入れる PR をマージする

- 部は SQL を流さない・Supabase に触れない
- 順番が逆になっても記録は消えない。登録待ち(`mh_monsuc_rank_pending_beta4_v1`)に残り、流した後に送られる
- 流すと β4 は計算の版11以上だけを受ける。取り下げた最初の β4(版10)は、送らず・消さない

## ③ 印を入れる時にする事

印は `RELEASE_FLAGS.monsucBeta4`(`17-release-changelog-login-missions.jsx`)。入れるのは社長の合図のあと。PR はミガキくん2 がまとめる見込みなので、分担を先に聞く。

1. 更新履歴・ヘルプ・告知へ `docs/progress/monsuc-new-aids-2026-12-22/RELEASE-TEXT.md` の文を入れる。数字は 12/23 に芯の値と突き合わせ済み(強さの値を変えたら、もう一度)
2. ヘルプの助手の絵を撮り直す: `node tools/success/monsuc-aid-guide-shoot.js`(いまの6枚は、印が切の画面と合っている。印を入れると木の見た目になる。窓口がミガキくん2 へ伝える)
3. モンサクの木の画面は、ホームの印だけでは出ない。`monsucBeta4` も同時に入れる
4. 印を入れる PR も、マージの前にミハリの確認が要る(ライバルとお願いの保存・能力ポイントが入るため)
5. 告知に「助手が3人増えた」を1言入れるかは、社長の返事を窓口に確かめる(案は `RELEASE-TEXT.md` の3)

## できている物・測った物

- 判子の字・メインのモンスターの高さ・縦320と横の結果: `56-monsuc-kit-lists.jsx` の CSS。写真は `stamp.webp`・`home-top.webp`・`result-small.webp`・`merged-*.webp`
- モンスターが上の字にかからないか: `monsuc-aid2-browser-check.js` が、動きの全部の時刻で測る
- 強さ: `README.md` の7・`core-b4-merged-result.json`

## 残っている物(急がない)

- えるびんの「恩返し」の窓は、横だと仲間の顔の枠が横長になり、キュービの顔が目の下で切れる(`56-monsuc-aid2.jsx` の `.msx-a2 .who`・高さ 24vh)
- きゅうこの勝負の日に仲間が0体でも「読みどおり、みんな集まってるよぉ」と言う。0体の時の台詞が要る(新しい台詞なので、社長に見せてから)
- 前のメモの5にある2つ: 立ち絵の真ん中の部品への寄せ・モンサクの交換所のビートPの印
- 新しい助手の遊びの動画は、木の画面になる前の版。使うなら撮り直す

## 試して駄目だった事

- 撮影や検査は、強さの測り直しと同時に回さない。カットインを撮る瞬間がずれて NG になる
- `success-r3-shoot.js` は木の画面だと「🏆大会」「⚔修行」のボタンを押せない(印の絵文字が無いため)。撮る時は、その2つの手を「大会」「修行」にも当たる形に読み替える
- 検査が `docs/progress/player-raise/shots/beta-2026-11-13/lock.png` を撮り直す。自分の変更ではないので `git checkout --` で戻す
- 浅い取得のままだと `node tools/build.js` が「基点まで履歴を」で止まる。`git fetch --filter=blob:none --deepen=150 origin main <枝>` で足りる
- `ctx.js hold` は `--wait <誰>` と `--what "<何>"` の両方が要る
