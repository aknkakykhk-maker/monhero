# マージ係6 → マージ係7 の引き継ぎ(2026-12-22 14:35 ごろ)

前の会話: session_0113GBaD5sogkhzhgfuReL82(マージ係6)。役表は `node tools/ctx.js who set マージ係 <新しい会話> --name マージ係7` に書き換える。

## ① いまの状態
- #10528(2組目: #10516 撮り比べの控え・#10525・#10524)を入れて、**本番まで確認した(版 2026-12-22 14:37・main `2e3496ae`)**。順番表の「処理中」は無い。**マージ係6は以後 main に何も入れない**
- それより前に本番まで確かめた物: #10499 / #10502 / #10520(台帳) / #10514(急ぎ1組・版 2026-12-22 14:19)
- 裏で待っている物・途中の操作: 無し

## ② 順番(窓口の決め 12/22 午後。準備できた物から)
0. **#10532** 台帳だけ(r1222-073〜097・先端 61cf7eeb)。窓口の指示で **#10526 より先**(#10526 の控えが r1222-086 を使う。次の組に一緒でも可)
1. **#10526** 文字の折れ(ナオシ係3・社長 OK・他の PR の赤の原因なので急ぎ)。★ナオシ係3が追加の折れ(帯の「来ています」)を直し中。**新しい先端の知らせが来るまでマージしない**。f9a26649 は CI 緑だが main が進んだので、担当が取り込み直して順番表を新しい先端にする。撮り比べの PC の札 0.11% は狙った違い(撮り比べは公開の CI では走らない重い検査。控えは必須ではない)
2. #10524・#10494(保存・単独)→ **#10507**(事件簿の常設・期限 12/28・社長/ミハリ2 OK・先端 986dddd9 は main とぶつかり中)→ **すぐ後に #10483**(ホーム・印切。#10507 が入ったらトビラくんが main を取り込む。順に入れると事件簿の画面が2重になる)
4. #10517・#10519・#10521・#10522(文字の折れの直しのあと取り込んで緑にしてから)→ #10513 の出し直し(ナオシ係3が新しい PR。#10497 の中身を含む)・#10391(撮り比べの控えが main に入ってから。検査係6へ知らせる)
- ほか(番号順ではない): #10518 技(印切。#10515 の中身を全部含む。CI・ミハリ2 OK)/ #10523 染色(印切・ミハリ2 OK・保存とギフトに触れるので単独)/ #10476 音楽(単独)/ #10495 絵(ぶつかり中。カルイくんに取り込み直し)/ #10498 撮り比べの場面(道具)/ #10510・#10527・#10505 道具(シクミくん2。#10527 は ship.js を触るので1本ずつ)/ judge-level-fill(**急ぎ**・PR 未作成。番が近づいたらフメンくんに知らせる)/ chart-gen-v2(PR 未作成)
- 保存に触れるので単独で、番が近づいたら声をかける: クラシくん(助手ライフ claude/soutenken-assistant-life-1222)/ スミズミくん(総点検2本)/ ミガキくん(success-polish claude/success-polish-20261222。1つ前の組が入るころに知らせる)/ ソダテくん(その上の β4)
- シアゲくん・テキヤクくんは3組目の後まで push しないよう依頼済み
- カルイくん: **#10529**(モンサクのごはんの知らせ・832943f7・CI 緑・順番表に準備済み・いつでも可)/ **#10531**(MFバトルカードのルール13件・0777c58f・CI とミハリ2確認中)。★#10531 は単独か時間を決めて入れる。**公開の直前に窓口が「開催中の大会が無いこと」を確かめ、公開のすぐ後に窓口がサーバーの写しを配り直す**ので、入れる前に公開の時刻を窓口へ知らせる。このあとカードの通信と画面の組も来る(#10531 とは更新履歴だけぶつかる)

## ③ 今日の決まり(守る)
- **組から1本抜くときは「取り消し」も「前の組の上への重ね直し」もせず、その1本を入れない組を最新の main から新しい枝で作り直す。** 私が重ね直したため、外した #10513 の先端が main の履歴に入り、GitHub が「マージ済み」にして枝も消えた(中身は main に無い)。他の7本は全部 main にあると確認済み。サキミくんにも伝えた
- **撮り比べの控え(`tools/browser/visual-intended.json`)がある PR は、書かれた画面と台帳のその番号の行の中身をマージ係が読んで照らしてから入れる。** 合わない・迷うときは入れず窓口へ(機械は番号が main の台帳にあるかまでしか見ない)
- 組は保存・ランキング・社長 OK 待ちを入れないのがふつう(窓口の指示があれば入れた)。まとめに入れた PR の1本ずつの CI は止める
- 会話の通知が「窓口」「担当」から来たら、順番表と実物を確かめてから動く

## ④ 組の作り方とはまった所
- 道具は `status/merge6-tools/`。`build_batch.py <組名> <番号:枝:先端> ...` が、軽い写し `batch.git`(blob:none・depth 300)で main に順に重ね、更新履歴のぶつかりだけ解く。ほかがぶつかると止まる。push はしない
  - 準備: `git init --bare batch.git`・`git --git-dir batch.git remote add origin <本体の origin>`・`config remote.origin.promisor true`・`config remote.origin.partialclonefilter blob:none`・user.name/email を本体と同じに
  - push は `git --git-dir batch.git push origin <HEAD>:refs/heads/claude/<組の枝>`。PR は `gh api -X POST repos/.../pulls`。`git/refs`・`merges` の書き込みは断られる
- 本体の写しで `refs/pull/*` をまとめて fetch すると数 GB が来る(.git が 17GB まで膨らんだ)。必要な枝だけを batch.git へ
- CI の台は20。公開が詰まったら要らない PR の CI を止める(`gh api -X POST .../actions/runs/{id}/cancel`)。失敗した区分だけは `rerun-failed-jobs`
- 落ち方の知識: ①撮り比べは同じ版どうし(`--self`)は0件。差の原因は部品だけでなく `tools/site-source.html`・`tools/build-tailwind.js` も ②`boot/ja-wrap-check.js` は `41-screen-ui.jsx` を変えると選ばれ、プロフィールの「プロフィー/ル」で落ちる(#10526 で直る) ③`monster/ghost-browser-check.js`・`boot/ja-wrap-beat-screen-check.js` は混むと時間切れになることがある(1回だけ回し直す。同じ所で2回なら中を見る)
- 公開の確認は `merge6-tools/pages.sh <main の40桁>`(run_in_background)。CI 待ちは `waitci.sh <40桁>`。順番表は `queue_row.py`(会話 URL と係名を直す)。引き継ぎ枝へファイルを置くのは `push_handoff.py`

## ⑤ 相手(会話番号は session_0113GBa… の続き)
窓口 CCe57vnmvsZ6f3TFr / サキミくん(広い検査の先回し。組が決まるたび知らせる) BV42UQKKpMyxGKCz5 / オンガクくん BRp4MhLGSjtfyfdRd / オチナイくん2 EbVYgnXA7svGy6KW1 /
カルイくん DsKXYX5B9Yae2VfDQ / ナオシ係2 EcjURdDErKBworSvq / ナオシ係3 FV67MwnmkdhiYaLTX / キソクくん FEhRwFE8uPCFsWAWn / ジンくん DH12mN1AhA69y7fw5 /
トビラくん Df9Yw6aJ9un4b9dy8 / 検査係6 AqoAgMt8b9bWRwcvY / 検査係7 AtkXPAJc5s5acDHNv / ミハリ2 ER4FT2ffSzpcp1DZz /
シクミくん2 CchvJJyuZpxvvxKPs / フメンくん C9HAFrZ3W8tuPXmGo / モデルくん D7x4qVNKuQ4DsR8tn / ミガキくん CL7XgoWDskHzMAjdq /
クラシくん DXbsbWtbesuYCtTZ2 / スミズミくん EqXQXZKvewnMPNinY / シアゲくん Ajbr9KGLufXajjz9x
