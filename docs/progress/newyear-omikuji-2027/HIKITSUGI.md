# お正月イベント 引き継ぎメモ(オミクジくん → オミクジくん2・2026-12-28)

枝: `claude/newyear-omikuji-1228`。設計・台本・数字の表・画面・確かめ方は [`README.md`](README.md)。
**期限: 12/31 の昼までに main と本番に入っている事**(始まり 1/1 0:00・終わり 1/8 4:00。時刻で自動)。

## 社長の決め(窓口から届いた物)

- 台本=この文で確定(r1226-376)。送った後に口調の検査に合わせて3行だけ言い方を変え、窓口の OK をもらった(社長へは窓口が報告)
- 出やすさ=大凶6・凶11・末吉18・小吉30・中吉18・吉11・大吉6%(r1226-377)
- ぽっけの絵=これで決まり(r1226-380)/ 身長の順(r1226-381。きゅうこ920・あつ865 は窓口 OK)
- フレンドに運勢を見せる(r1226-382)/ 読み直しで自分の運勢を出す(r1226-383・下の「残りの仕事」2)
- 窓口の決め: マンスリーは回数そのまま・1/4 の週は 1/11 3:59 まで緩和・倍の重なり方・友情の上がり方は、今の形で OK

## どこに何があるか

| 物 | 場所 |
| --- | --- |
| 期間・運勢の表・保存・いまの倍・ミッションの緩和・フレンドへ送る値 | `src/parts/17-newyear-omikuji-core.jsx` |
| お話とおみくじの画面・バフの表・ホームの帯・フレンドの印と紙 | `src/parts/82-newyear-omikuji.jsx` |
| 台本・選び方・運勢ごとの紙の文と一言・締め・身長の表 | `data/assistants.js` の `NEWYEAR_2027_*`・`ASSISTANT_STATURE`・`ASSISTANT_FIGURE_MARKS` |
| 晴れ着(届いた表情の一覧)・お話の背景 | `data/breeder.js` の `NEWYEAR_COSTUME_EXPRESSIONS`・`STORY_SCENE_IMAGES` |
| お話を流す所・見終わってからおみくじへ・引いた後 | `60-app.jsx` を `NEWYEAR_STORY_ID`・`newyearScreen`・`newyearDrawn` で引く |
| 倍をかけた所 | ビート `data/rhythm-event.js` の `rhythmEventPointCampaignAt` / カード `82-card-event-bonus.jsx` / バトル `35-raid-xmas.jsx` の `xmasBattleBonusRateAt` / 仲良し度 `17-release…` の `gainAssistantBond` / 友情 `56-assistant-peer.jsx` / 画面の「+40」など `newyearShownGain` |
| 保存 | `mh_newyear_2027_v1`(1つだけ・1度書いたら書き直さない)。`docs/spec/SAVE_DATA.md` |

## 残りの仕事

1. **検査の残り**。下の「検査」を参照
2. **読み直しで、自分が引いた運勢を出す(r1226-383・まだ作っていない)**
   - お話を読み直した時、プレイヤーが引く所で、自分が引いた運勢の紙と、その運勢の助手の一言(`NEWYEAR_2027_RESULTS[運勢].lines`)を出す。引き直しはしない・選び方の2問も出さない・保存もバフも変えない
   - 期間が終わった後も出る(思い出)。**バフの表は出さない**(終わった後に効いているように見えるため)
   - 引かないまま期間が終わった人・記録が無い人・読めない人には、今の1行の場面(`replayOnly` の「からから……ころん。みんなに見守られて、最後の1本が出てきた」)を出す
   - このため、`mh_newyear_2027_v1` は期間が終わっても消さない(いまの作りも消していない)
   - 注意: いま、中身が壊れていて読めない値は小吉として扱う(`normalizeNewyearSave`)。読み直しでは「読めない人は1行の場面」なので、小吉に倒した値かどうかを見分ける印が要る
   - 作る所の案: `60-app.jsx` の `replayOnly` で行を選ぶ所と、`82-newyear-omikuji.jsx` の `NewyearStory`。`replayOnly` の1行の代わりに、紙(`NewyearPaper`)を出す行と一言の行を差し込む
3. **フレンドに運勢を見せる件(r1226-382)は、窓口の「入らなくてよい」が届く前に作ってしまった。中身を見てから使う**
   - 送り方の案: いつものプロフィールの送信の `records` に `ny: ['2027', 運勢の id]` を1つ足す。追加の SQL・サーバーの変更は要らない。「いまの状態をフレンドに見せる」が切なら載せず、次の送信で前の分も消える。引いた直後は `friendSpotTick` を1つ進め、今ある間隔の下限(15秒)のまま1回送る
   - 受け取り: `newyearFriendRead`(年の印と7種類のどれかだけ)。画面は期間中だけ(`newyearFriendFortune`)
   - 出す所: 一覧は名前の頭の小さな印、プロフィールは名前の下の小さな紙(`75-screen-friends.jsx`)
   - 「まだ引いていません」は出さない案。引いていない人・見せない設定の人・古い版の人を、受け取る側では区別できず、うそになる場合があるため(窓口へ知らせた。返事はまだ)
   - 検査 `node tools/friends/newyear-friend-check.js`。写真は見せる用の枝にある
4. **表情の絵**(12/30 の昼までに1人ずつ届く。順は みゅあ → きき → ももすけ → きゅうこ → あつ → ソラシド → えるびん → ドラ)。みゅあは8表情が入っている。足し方:
   1. `git fetch --depth=1 --filter=blob:none origin +refs/heads/art/inbox:refs/remotes/origin/art-inbox`(先頭の `+` が無いと古いままになる)
   2. `git ls-tree -r --name-only origin/art-inbox | grep "assistants/.*newyear/received"` の物を `git checkout origin/art-inbox -- <パス>` で取り込む
   3. `python3 tools/assistant/newyear-costume-make.py --sheet <確かめの絵.jpg>`。`_v2` などは大きい番号を自動で使う。体の形が normal と違う絵は「注意」が出る
   4. 最後に出る1行のとおり、`data/breeder.js` の `NEWYEAR_COSTUME_EXPRESSIONS` を直す(8つそろった人は `NEWYEAR_ALL`)
   5. `node tools/build.js`。ドラの normal も `_v2` が来る。頭のてっぺん・足もとの位置が変わった絵だけ、`ASSISTANT_FIGURE_MARKS` を測り直す
5. **お知らせの文を窓口に見てもらう**(`data/changelog.js` の 2027-01-01 00:00 のイベントの項目。フレンドの1行も入っている)。助手の告知は付けていない(お話が自動で流れるため)
6. **ミハリくん63(session_0113GBaEynzbYLyFG6rVFUUg)の点検** → PR(枝は `node tools/ctx.js ci-turn push`)→ **マージ係(session_0113GBaEzqzjkcWnz7gTdYCx)**
   - 点検で見てほしい所: 保存(1回だけ書く・読めない時)、ミッションの二重の受け取りと1/8 またぎ、フレンドへの送信

## 検査

- 通った物(フレンドの件まで入った、いまの形で): `newyear-omikuji-core-check.js`(計算・保存・ミッション・身長・フレンドの値)、`newyear-omikuji-browser-check.js`(縦390・横844・縦320 の通し)、`newyear-friend-check.js`(一覧・プロフィール・送信・見せない設定・期間のあと)
- 残り: `node tools/run-checks.js --changed --parallel 3`(手元 約500本)。1回目は383本まで通った所で止め、その時の NG 7本は直した。最初から回し直す

## 見せる用の動画と写真

枝 `claude/newyear-omikuji-film` の `newyear/`(この枝はマージしない)。`newyear-yoko.mp4`(218秒・小吉)・`newyear-tate.mp4`(236秒・大吉)。
音は録った物が小さかったので、動画だけ +36dB してある(ゲームの音量は変えていない)。撮り直すと同じ事が要る。フレンドの件を足す前の版で撮った

## 気をつける事

- `git add -A` の前に `node tools/build.js`。撮影や画面の検査を回している間に作り直すと、途中の画面が混ざる
- 画面の検査・撮影は、時計を 2027-01-01 に替えて動かす。外の網は全部切ってある
- 助手の台詞を直すと口調の検査が止める事がある(きき=でつ・まつ、ドラ=関西弁なし)。台本は確定なので、直すなら窓口へ
