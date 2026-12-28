# ビートクエスト 第1章の後半のボスの癖「大技の構え」(社長 r1226-319・見た目の作り直し)

2026-12-28 カゲンくん4(仕組みと数字はカゲンくん3)。枝 `claude/bq-boss-kamae-272`。270・新しい予測ダメージ(273)・ナラビくん3の影と並び(`claude/beat-quest-foe-shadow`)を重ねた形。測った数字はここに書かない(窓口への便だけ)。

## 見た目
- 第7〜10話のボスだけ。大技が来る番に、手描きの炎のような気が体の後ろから立ちのぼり、足もとが光り、体が沈んで脈打つ。その番に入った時に溜めの音が1回
- 札は1枚のまま(べた塗りの札は無くした)。「次の敵の攻撃」の木の札が「次の大技」に替わり、炎の印と守りの盾が付く。暗い盾 = まだ・光る盾 = 受け止められる。縦390は「守りの技で受け止める」「受け止められる」の字も出る。320幅と横は1行なので盾の印だけ
- 受け止めると、弾けた光 → 「受け止めた！」→ ボスが跳ね返されてのけぞり、割れた盾の印「受けるダメージ +30%」が体に付く。戦いの画面に戻っても、効いている間はボスが傾いてふらつき、割れた盾と「+30%」が付いたまま

## 仕組み(変えていない)
- 守りの効果(かばう・味方全員の受けるダメージ −・次に受ける攻撃 −・EX の守り)がかかっていると受け止められる。ダメージ0.6倍・次のラウンドの終わりまで、ボスの受けるダメージ +30%。守らない時は今までの大技のまま
- 足した項目は、その戦いの中だけの印 `foe.xd.taken.by`(どこから付いた印かを見分ける)

## 場所
- 計算 `39-beat-quest-arm.jsx`(`BEAT_QUEST_QUIRKS.brace`・`beatQuestBraceNow`・`beatQuestBraceReady`・`beatQuestBraceOpen`)/ 気・のけぞり・音 `39-beat-quest-foe-look.jsx`(`.kamae`・`BEAT_QUEST_BRACE_REEL`)/ 札と印 `39-beat-quest-field.jsx` / 場面 `39-beat-quest-bout.jsx`
- 共用の舞台 `56-monsuc-boutfx-stage.jsx` に、技を出した側の姿勢を替える口 `opt.reel` を1つ足した。渡さなければ何も変わらない(サクセスは渡さない)
- 割れた盾の絵 `open-shield.webp` は、味方の盾の絵から `tools/image/beat-quest-open-shield.py` で作る

動画: `kamae-yoko.mp4`(先に見る)・`kamae-tate.mp4`。音は最初の設定(曲38・効果音34)の釣り合い
写真: `1-tate.jpg`・`2-yoko.jpg`・`3-haba320.jpg`(第7話・受け止められる時・第8話・第9話・第10話)
撮る: `beat-quest-wield-shots.js --ep 7 --brace bare|guard|open --film stand,foe` → `beat-quest-wield-film.py` / `beat-quest-pick-shots.js --ep 7 --round 4 [--guard]`

## 弱体でも受け止める(r1226-359 の直し)

写真 `4-uke-tate.jpg`・`5-uke-yoko.jpg`・`6-uke-haba320.jpg`: 左(横は上)から 技を選ぶ番(技の札に「受け止められる」)・敵の番でまだ用意が無い時・敵の次の技を弱らせてある時。撮り直し: `beat-quest-pick-shots.js --ep 7 --round 4 --avg 72 --davg 66`(`--arm hammer` / `--foe` / `--foe --stag`)

## 窓口の直し2つ(12/28)

`8-naoshi.jpg`: 上の段(320幅)= 技を選ぶ番(第7話・第10話)と敵の番2枚。「次の大技」の札をライガーの耳に掛けない。「大技のダメージ」の字を札の縁から離す。下は横(844×390・568×320)と縦390の札

## 敵の番に守りの技を選んだ時

`9-mamori-waza.jpg`: 敵の番に、受け止められる技の札へ「受け止められる」が付き、選ぶとダメージの札が「受け止める」に替わる。印は、選んだ行動で本体の計算を1回試して決める(`beatQuestBraceAct`)
撮り直し: `beat-quest-pick-shots.js --ep 7 --round 4 --foe --arm gauntlet --tech もちもちガード`

`10-uke-30.jpg`(窓口 12/28 案1): 敵の番に使うと防御はしないので、その番の痛さは「防御」に負ける。代わりの得「ボスの受けるダメージ +30%」を札に出した。戦場が低い時(320幅で行動が3つ以上)は期間の行を省く

## 決め技が、本当の戦いで来るようにした直し(12/28 カゲンくん7)

「1ラウンドに2回動く敵の2回目」を、動いた回数の偶数・奇数で見分けていたので、1回しか動かないボスの決め技が外れていた。最後に動いたラウンド(`foe.actAt`)で見る形に直した(`39-beat-quest-turn.jsx` の `beatQuestFoeSecond`・`beatQuestFoeRound`)。見張り: `beat-quest-arm-check.js`(始まりから24ラウンド回す)
写真 `11-nagare-yoko.jpg`(844×390)・`12-nagare-haba320.jpg`(320×568): 第7話を1戦目から進めた本当の流れ。構え(3ラウンド目の敵の番の後から見える)→ 弱らせる技で受け止めた時 → 何もせず受けた時
強さの測り直し: `beat-quest-trial-balance.js --drops --hits --brace 0|1`(1 = 構えを見たら受け止める人)
