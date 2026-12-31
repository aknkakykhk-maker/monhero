# 引き継ぎメモ: ビート部・ビートクエストの装備の見た目(2026-12-31・キセカエくん2)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ → [`docs/progress/beat-quest-wear-2-1231/README.md`](../beat-quest-wear-2-1231/README.md)、の順に読んで始める。前の会話の中身は読みに行かない。

### 目的

ビートクエストで、付けた防具・アクセがモンスターの見た目に出るようにする(仕事の番号 198)。モッチー・ライガー・スエゾーは、本当の装備・部位ごとの表示・戦いの場面までつないだ。残りは、社長とミハリのOK → 印を入れて公開 → 残り28体。

### 社長の言葉

- 「防具とかアクセもモンスターの見た目に反映させたいけど流石にそれは難しいよねー」「見た目に反映させるけんね」(12/31・窓口の依頼文から)
- 「部位ごとのオンオフ機能も忘れずに」(12/31)
- 「この方向で広げる」・仮面で葉っぱの帽子が「隠れたままでよい」(12/31 17時20分ごろ・窓口の便から)
- 3体の見本を見て「2つ直して進める」。モッチーはこのままでOK(12/31 18時半・窓口の便から)。直す2つ = ライガーのひもの端 / スエゾーの胴着・首飾り・下げる物

### 決まった事

- 印 `BEAT_QUEST_WEAR_ON` は切・`parts.json` にも入れない。入れる日にする事は README の「印を入れる日にする事」
- 部位の分け方は、武器・頭・体・腕・下げ物(窓口の依頼文)。保存は新しいキー `mh_beat_quest_wear_see_v1`。武器の表示のキーは変えない
- 本体からは差し込み口 `BEAT_QUEST_WEAR_IN` だけを呼ぶ
- 必殺と合体技の場面は、今は武器も出ないので、防具とアクセも出さない(変えるなら窓口の判断)

### 試して駄目だった事

- 一覧用の絵をそのまま貼る: 貼り付けたように見える
- 武器を持たせる前の立ち絵へ装備を焼き込む: 腕を切り出す時に装備も切れる
- 目・口を上から描き直す: くわえた武器や舌が消える。装備の側をくり抜く
- スエゾーの玉の側面に胴着を沿わせる: 布がゆがむ。玉を頭に見立てて、下に着せる
- 場所を、舞台へ渡された立ち絵の大きさで数える: 染めた子は絵の大きさが違い、全部ずれる。元の絵の大きさで数える
- 着せた形を武器ごとに作る: 4倍遅い状態で1回0.85秒かかる。1度だけ作って使い回す(`beatQuestWearDressed`)
- 保存の錠を `saved-value-lock-check.js --update` で更新: 道具の印が切の間のキーまで入り、別の検査と食い違う。自分のキーを手で1行足す
- 撮影を4本以上並べる・検査と同時: 時間切れになる。撮影は3本まで、重さの計測は単独で

### 触るファイルと関数

- `39-beat-quest-wear-gear.jsx`(装備の表)/ `39-beat-quest-wear.jsx`(体の表 `BEAT_QUEST_WEAR_KIDS`・`beatQuestWearLayersGo`・`beatQuestWearDressed`・`beatQuestWearStill`・`beatQuestWearStage`・`beatQuestWearSide`)/ `39-beat-quest-wear-kit.jsx`(`beatQuestWearItems`・`beatQuestWearOf`・`BeatQuestWearPanel`・`beatQuestWearPrep`)
- 本体の差し込み: `BEAT_QUEST_WIELD.begin / dress / look / warm`(`39-beat-quest-wield.jsx`)・`beatQuestArtKey` と `BeatQuestBakedArt`(`80-screen-rhythm-quest.jsx`)・`BeatQuestBoutStill`(`39-beat-quest-bout.jsx`)・`56-monsuc-boutfx-stage.jsx`・`56-monsuc-boutfx-gl.jsx`・`39-beat-quest-status.jsx`
- 道具: `beat-quest-wear-inject.js`(着せる所)・`beat-quest-wear-shots.js`・`beat-quest-wield-shots.js --wear`・`beat-quest-wield-place-shots.js --wear`・`beat-quest-ex-shots.js --wear`・`beat-quest-wear-off-check.js`

### 次の1手

窓口から、下書きPRへの返事(社長のOK・ミハリの指摘)を受け取って直す。OK なら残り28体の体の表を、体の形が近い組から足す(1体につき `BEAT_QUEST_WEAR_KIDS` に1つ。撮るのは `beat-quest-wear-shots.js`)。

### そのほか

- まだ見ていない: 実機
- 位15・16は、絵が main にあるがまだ手に入らないので、表が無い。手に入る日の前に足す
- 配り直し・SQL で窓口に頼んだまま済んでいないもの: なし
