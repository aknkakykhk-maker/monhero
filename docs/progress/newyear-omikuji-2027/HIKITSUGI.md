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
3. **フレンドに運勢を見せる件(r1226-382)は作ってある。窓口「その作りでよい。外さず残す」**。画面の検査も通り、写真も置いた。残りは社長に写真を見せる事だけ
   - 送り方の案: いつものプロフィールの送信の `records` に `ny: ['2027', 運勢の id]` を1つ足す。追加の SQL・サーバーの変更は要らない。「いまの状態をフレンドに見せる」が切なら載せず、次の送信で前の分も消える。引いた直後は `friendSpotTick` を1つ進め、今ある間隔の下限(15秒)のまま1回送る
   - 受け取り: `newyearFriendRead`(年の印と7種類のどれかだけ)。画面は期間中だけ(`newyearFriendFortune`)
   - 出す所: 一覧は名前の頭の小さな印、プロフィールは名前の下の小さな紙(`75-screen-friends.jsx`)
   - 「まだ引いていません」は出さない案。引いていない人・見せない設定の人・古い版の人を、受け取る側では区別できず、うそになる場合があるため(窓口の OK)
   - 検査 `node tools/friends/newyear-friend-check.js`。写真は見せる用の枝にある
4. **表情の絵を入れて、位置を1枚ずつ合わせる**(r1226-384・387。社長「ぽっけから画像きたら顔アイコンとか立ち絵の位置調整はちゃんとやってね」)
   - いま入っているのは8人とも normal だけ(足りない表情は normal で出る)。**みゅあの前の8表情は不採用**(ポーズが固定だったため。ぽっけが作り直し中)。`art/inbox` にはまだ残っているので、まちがえて入れない
   - **届いても、窓口が「使ってよい版」を知らせるまで入れない。** みゅあの normal は `mua_newyear_normal.png`(`_v2` でない方)が窓口の指定
   - 入れる手順:
     1. `git fetch --depth=1 --filter=blob:none origin +refs/heads/art/inbox:refs/remotes/origin/art-inbox`(先頭の `+` が無いと古いままになる)→ 使ってよい物だけ `git checkout origin/art-inbox -- <パス>`
     2. `tools/assistant/newyear-costume-make.py` の `USE` に、使うファイルの名前を書く(書いた物だけが入る)
     3. 回して(`--sheet <確かめの絵.jpg>`)、最後に出る1行を `data/breeder.js` の `NEWYEAR_COSTUME_EXPRESSIONS` に写す → `node tools/build.js`
   - 位置合わせ。新しい絵は**表情ごとにポーズ(手・腕・体の傾き)も変わる**ので、**8人×8枚を1枚ずつ合わせる**。機械の切り抜きだけで済ませない。いま入っている normal 8枚も同じ確かめをする
     - **顔アイコン**(256×256・`images/assistant/newyear/face/`): 8枚で顔の大きさ・目の高さ・真ん中がそろう。耳・リボン・王冠・鏡もちが変な所で切れない。ふだんの服・サンタ服のアイコンと並べて、顔の大きさが同じに見える。合わせる所は同じ道具の `FACE_BY`(助手と表情ごとの枠)
     - **立ち絵・寄り**: 表情を切りかえても、顔の位置と大きさが飛ばない・足もとが浮かない・手や扇や羽子板が枠で変に切れない・台詞の箱や名前に顔がかからない。横844×390・縦390・縦320で見る。合わせる所は `data/assistants.js` の `ASSISTANT_FIGURE_MARKS` の `by`(表情ごとの頭のてっぺん・目・足もと・顔の真ん中 `cx`)。お正月の画面はもうこの値で動く
     - 顔の位置の表(`56-assistant-life-house.jsx` の `ASSISTANT_LIFE_STAND_FACE_OUTFIT` など)にも服の分を足し、要る所は表情ごとに持つ
     - 2人以上が並ぶ場面は、身長の順(`ASSISTANT_STATURE`)を守る。ドラは顔だけの絵なので、アイコンと同じ合わせ方で
   - 確かめの写真: 1人1段で8表情を並べた**アイコンの一覧**と、**立ち絵の一覧**(目の高さの線を1本引いた物)を枝に置いて窓口へ。窓口が見て、社長に見せてから入れる
5. **お知らせの文を窓口に見てもらう**(`data/changelog.js` の 2027-01-01 00:00 のイベントの項目。フレンドの1行も入っている)。助手の告知は付けていない(お話が自動で流れるため)
6. **ミハリくん63(session_0113GBaEynzbYLyFG6rVFUUg)の点検** → PR(枝は `node tools/ctx.js ci-turn push`)→ **マージ係(session_0113GBaEzqzjkcWnz7gTdYCx)**
   - 点検で見てほしい所: 保存(1回だけ書く・読めない時)、ミッションの二重の受け取りと1/8 またぎ、フレンドへの送信

## 検査

- 通った物(フレンドの件まで入った、いまの形で): `newyear-omikuji-core-check.js`(計算・保存・ミッション・身長・フレンドの値)、`newyear-omikuji-browser-check.js`(縦390・横844・縦320 の通し)、`newyear-friend-check.js`(一覧・プロフィール・送信・見せない設定・期間のあと)
- `node tools/run-checks.js --changed --parallel 3`(2026-12-28 11:51・先端 db7603f1d): 手元の506本のうち **499本 OK・7本 NG**。7本は1本ずつ回し直しても落ちる。ほかに GitHub の CI で回る分が360本あり、まだ回していない
- みゅあを normal だけに戻した後は、画面の検査2本(`newyear-omikuji-browser-check.js`・`newyear-friend-check.js`)を回し直していない

| 落ちた検査 | 理由 | 直し方の見立て |
| --- | --- | --- |
| `boot/event-replay-check.js`・`mode/raid-jack-story-check.js` | 検査がお話の画面を切り出して動かす時、`NEWYEAR_STORY_ID` を知らない | 検査の用意に、お正月の id と `NewyearStory` を足す(ゲームでは定義されていて動く) |
| `ui/ui-emoji-label-check.js` | 回想のまとまり「みんなの初詣」の頭に 🎍(`10-core.jsx` の `EVENT_REPLAY_GROUPS`) | `emoji` を外す |
| `image/data-image-source-check.js` | `data/breeder.js` に絵の場所を直に書いた(神社の背景2行・晴れ着の1行) | ほかの背景と同じ、絵の定数の形にする |
| `image-asset-check.js` | `images/newyear/omikuji-tied.webp` が「使われていない」。名前を組み立てて使っている(`82-newyear-omikuji.jsx` の `prop`) | 絵のパスをそのまま書く形にする |
| `assistant/face-icons-cut-check.js` | 晴れ着の顔アイコン8枚が、切り方の表に無い | 位置合わせが決まってから表に足す |
| `image/assistant-art-catalog-check.js` | 助手の絵の目録が古い | `node tools/image/assistant-art-catalog.js` で作り直す |

## 見せる用の動画と写真

枝 `claude/newyear-omikuji-film` の `newyear/`(この枝はマージしない)。`newyear-yoko.mp4`(218秒・小吉)・`newyear-tate.mp4`(236秒・大吉)。
音は録った物が小さかったので、動画だけ +36dB してある(ゲームの音量は変えていない)。撮り直すと同じ事が要る。撮り方: `node tools/boot/newyear-omikuji-film.js`(1本5分ほど)

## 気をつける事

- `git add -A` の前に `node tools/build.js`。撮影や画面の検査を回している間に作り直すと、途中の画面が混ざる
- 画面の検査・撮影は、時計を 2027-01-01 に替えて動かす。外の網は全部切ってある
- 助手の台詞を直すと口調の検査が止める事がある(きき=でつ・まつ、ドラ=関西弁なし)。台本は確定なので、直すなら窓口へ

## オミクジくん2 の進み(2026-12-28)

- 終わった物: 残りの仕事 2(読み直し)・4(8人×8枚の位置合わせ)・話していない助手の透け・おみくじの紙21番(r1226-391)
- `ASSISTANT_LIFE_STAND_FACE_OUTFIT` には足していない。お正月の服は、お話とおみくじの画面だけで着て、助手ライフの立ち絵には出ないため。マーケットに並べる時に測って足す
- 縦書きの写真は、日本語の明朝が入った箱で撮る。無いと中国語の書体になり、漢字が重なって写る(本物の端末では起きない)
