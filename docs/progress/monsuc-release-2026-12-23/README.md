# モンヒロサクセスの公開の準備(2026-12-23 ソダテくん3)

枝 `claude/monsuc-release-prep-20261223`(土台は `claude/monsuc-new-aids-plan` の `7c67e593`)。公開の印は切のまま。印が切の間のヘルプは、前と1文字も変わらない(データを突き合わせて確認)。

## 1. お知らせ

[`release-entries.js`](release-entries.js) を `changelog.js` へ貼る。`READY` の3件。文は3件とも窓口の OK(12/23)。

- 3件目(β4 で変わること)を足した訳: β4 では、編成の仲間の能力のうち250を超えた分を半分に数える(台帳 r1220-008・芯の `fitEff`)。強い編成ほど弱くなる変更なのに、前の下書きに無かった。みゅあ・あつ・ききの力の「前 → 後」、お願い、ライバルもここへ集めた
- 前の下書きから外した文: 「横画面で空いていた所を使い、一覧が見やすくなりました」。スマホを横にすると今も「縦向きにしてね」が出るので、合わない
- 助手の告知の台詞(`update_notice_monsuc_beta4_v1`)は使わない。告知は「大型アップデート!」の1件だけ(窓口 12/23)

力の数字は 12/23 に測り直した。`7c67e593` で96組(1組120育成)が、前の測り `core-b4-merged-result.json` と全部同じ値。このあと芯(`data/monhero-success*.js`)が変わったら測り直す:
`MH_B4=1 node docs/progress/monsuc-new-aids-2026-12-22/core-sim.js <助手> <off|own> <上手|回す> '<設定>' 30 <weak|mid|strong|sharp>`(設定は own の上手だけ `{"easy":1}`、ほかは `{}`。4つ同時で全部が約15分)

## 2. ヘルプ

`data/help.js` に入れ済み。印 `monsucBeta4` で前と後の文が替わる。助手のひとことも、`assistantAfter` で印が入ったあとだけ替わる。モンサクの新しい試合は、印 `monsucBoutNew`(`monsucBeta4` とは別)で「大会」の頁の5つの節が替わり、「前の見た目で出るとき」が足される(写真: [`help-bout.webp`](help-bout.webp))。

- 新しい頁: `success-wish`「助手からのお願い」
- 替わる頁: β版について・助手ごとの特別な力・トレーニング・修行・ランキング / 足す頁: 期とターン・結果・大会・アシスト効果・引退と合体

## 3. β4 のランキングの SQL(窓口が流す)

1. いつ: 印の PR をマージする30分ほど前。印が切の間はだれも β4 を送らないので、早くても害は無い
2. 流す前: `node tools/success/monsuc-beta4-sql-check.js` が OK(部で確認済み)
3. 予行: `docs/sql/monsuc-rank/MONSUC_RANK_BETA4_REOPEN_APPLY_TEST.sql`(最後に取り消す)。エラーが出たら本番は流さず、ソダテくん3へ
4. 本番: 同じ場所の `MONSUC_RANK_BETA4_REOPEN_APPLY.sql`。表・前の記録・β1〜3 の登録先は変えない
5. 確かめる: `MONSUC_RANK_BETA4_REOPEN_VERIFY.sql`。4行出て、`ok` と `rights_ok` が全部 true ならよい。β4 は0件で正しい
6. 5 がよければ、印の PR をマージする。先にマージしても記録は消えず、端末の登録待ちに残って、流した後に送られる
7. 戻す時: `revoke execute on function public.monsuc_rank_submit_beta4(text,text,jsonb) from public, anon, authenticated;` の1行で送信口だけ閉じる(12/21 に流した文と同じ)。記録は残る。β3 の SQL は流し直さない

## 4. 助手の絵

印を入れた形で12枚とも撮れた([`aid-guide.webp`](aid-guide.webp))。前の道具のままでは撮れなかった: 前の版(β3)の育成で撮っていた・木の画面では「💪 トレーニング」の絵文字が無くボタンを押せなかった。どちらも直した。
新しい助手3人の6枚と、助手6人が並ぶ1枚は、この枝に入れ済み(印が入るまで画面に出ない)。残りは みゅあ・あつ・きき の6枚。

印を入れる PR での手順(約5分):

1. 印 `monsucBeta4` を `true` にして `node tools/build.js`
2. `node tools/success/monsuc-aid-guide-shoot.js` … 12枚を v4 で書き、参照を替え、v3 を消す。ほかの重い作業と同時に回さない
3. `node tools/build.js` → `node tools/image-asset-check.js` → `node tools/help-guide-check.js`

印を入れる前に試す時: `MSX_B4=1 node tools/success/monsuc-aid-guide-shoot.js --check --dir <フォルダ>`(ゲームの絵は書き替えない)

助手を選ぶ段は 12/23 に作り直した(社長「この案で入れる」)。上の12枚(助手ごとの使う画面・カットイン)には写らないので、手順は変わらない。写る `monsuc-b4-aids.jpg` は撮り直して入れ済み。前後の写真は [`aid-pick.webp`](../monsuc-aid-pick-2026-12-23/aid-pick.webp)。

## 5. 印を入れた形で通した結果(12/23・手元だけ。枝には印を切に戻して入れた)

印を入れ、お知らせ3件を貼り、絵を撮り直した形で72本を回した。67本 OK。ヘルプの写真は [`help-after.webp`](help-after.webp)。

- `monsuc-aid2-check.js` … 「印が切のまま」を見る1行だけで落ちる。**印を入れる PR で、その行(`印 monsucBeta4 が入っている`)を「入っている」側へ直す**
- `success-layout-check.js` と `-ip`・`-land`・`-small` … 4本とも全画面で赤0(12/23 15:41・版 `0dd6a5b9e`)。**ただし、この回は始める4〜6段目を見られていなかった**(検査が3段目の「詳しく ▶」を「次へ」と間違えて押していた)。直した検査で回し直した結果は、引き継ぎメモ `dev-success-2026-12-23c.md` に書く。回し方は `MSX_B4=1 node tools/success/success-layout-check.js`。直した所の前後は [`layout/layout-fix.webp`](layout/layout-fix.webp) と [`layout/bigfont-fix.webp`](layout/bigfont-fix.webp)
- 名前に browser が付く検査は、印を入れた形では `monsuc-ax3`・`monsuc-atsu-arrange`・`monsuc-aid2` の3本だけ回した(3本とも OK)
