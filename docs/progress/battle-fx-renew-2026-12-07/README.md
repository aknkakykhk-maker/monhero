# モンヒロバトルの演出の一新 — 印を入れる前と後の撮り比べ(2026-12-07)

- 台帳: r1205-056 追記4・追跡表 r1207-014(社長の選択「推奨で」)
- 担当: バトル部 ジンくん / 撮った日: 2026-12-07 11時(JST)・main `f6abbf55` の作り
- **公開の印 `BATTLE_FX_RENEW_PUBLIC_RELEASE` はまだ切のまま**(この PR は資料だけ。ゲームのコードは変えていない)
- 前の資料(案と作った物の一覧): [`../battle-fx-renew-2026-12-05/README.md`](../battle-fx-renew-2026-12-05/README.md)

## 見方

- **前** = いまの本番(印は切) / **後** = 印を入れたときの見え方。どちらも今の main の本物の部品と本物の音
- 音は前も後も入っている(12/5 の動画は「いま」の音が録れず無音だった。今回はページの中で鳴った音をそのまま録った)。
  効果音の音量 100・曲の音量は台の場面 60 / 本物の戦い 35
- 画面はスマホ縦 390×844
- まず [`video/all-compare.mp4`](video/all-compare.mp4)(全場面を「前 → 後」の順に続けた1本・約1分)を見るのがおすすめ

## 場面ごと(動画は「前 → 後」を続けた1本。前だけ・後だけの動画も同じ名前の `-before` / `-after` にある)

| 場面 | 動画(前 → 後) | 止め絵(上の段=前・下の段=後) | 前と比べて変わった所 |
| --- | --- | --- | --- |
| 通常の技 ハム「ワンツー」 | [01-ham-punch-compare.mp4](video/01-ham-punch-compare.mp4) | [01-ham-punch.jpg](still/01-ham-punch.jpg) | 当たりの共通の光の玉 → 橙の星形のはじけ(小 → 大)。音は合成の「ドン」→ 風切り・軽い拳・重い拳 |
| 通常の技 ミタラシの炎 | [02-mitarashi-fire-compare.mp4](video/02-mitarashi-fire-compare.mp4) | [02-mitarashi-fire.jpg](still/02-mitarashi-fire.jpg) | 光の玉 → 敵の上で渦を巻く炎。音は吹く → 燃え上がる |
| 通常の技 ザンの連撃 | [03-zan-slash-compare.mp4](video/03-zan-slash-compare.mp4) | [03-zan-slash.jpg](still/03-zan-slash.jpg) | 光の筋 → 角度の違う刃の跡3本。音は「シュッ」1回 → 斬るたびに刃の音3つ |
| 通常の技 ピクシー「なげキッス」 | [04-pixie-kiss-compare.mp4](video/04-pixie-kiss-compare.mp4) | [04-pixie-kiss.jpg](still/04-pixie-kiss.jpg) | 光の玉 → 桃色の光の粒がはじける。音は魔法陣が光る → はじける |
| 必殺技 ライガー「雷撃」(溜め → 放つ → 当たる) | [05-liger-special-compare.mp4](video/05-liger-special-compare.mp4) | [05-liger-special.jpg](still/05-liger-special.jpg) | 溜めに金の電気が立ちのぼる。当たりは使い回しの雷の絵・衝撃の輪 → 金の雷が2度はじける。音は合成音 → 電気を溜める → 雷が落ちる |
| 敵の技 イナリ(前は肉球の絵文字) | [06-enemy-inari-paw-compare.mp4](video/06-enemy-inari-paw-compare.mp4) | [06-enemy-inari-paw.jpg](still/06-enemy-inari-paw.jpg) | 当たった枠の肉球の絵文字 → 星形のはじけ |
| 敵の技 ドクドクの投げキッス(前はキスの絵文字) | [07-enemy-dokudoku-kiss-compare.mp4](video/07-enemy-dokudoku-kiss-compare.mp4) | [07-enemy-dokudoku-kiss.jpg](still/07-enemy-dokudoku-kiss.jpg) | 飛ぶキスの絵文字 → 光の玉が飛び、当たった枠で桃色の粒 |
| 敵の技 メタルナーの必殺技(前は爆発の絵文字) | [08-enemy-metalner-special-compare.mp4](video/08-enemy-metalner-special-compare.mp4) | [08-enemy-metalner-special.jpg](still/08-enemy-metalner-special.jpg) | 当たりに星形のはじけが足される(交差の光・輪は前と同じ) |
| 敵の技 コイノボリの必殺技(前は波の絵文字) | [09-enemy-koinobori-special-compare.mp4](video/09-enemy-koinobori-special-compare.mp4) | [09-enemy-koinobori-special.jpg](still/09-enemy-koinobori-special.jpg) | 飛ぶ波の絵文字 → 水しぶきのエフェクト |
| 敵の技 ラミアの必殺技(前は炎の絵文字) | [10-enemy-lamia-special-compare.mp4](video/10-enemy-lamia-special-compare.mp4) | [10-enemy-lamia-special.jpg](still/10-enemy-lamia-special.jpg) | 当たりの炎の絵文字 → 渦を巻く炎 |
| 勝ち(敵を倒した → VICTORY!) | [11-win-ko-compare.mp4](video/11-win-ko-compare.mp4) | [11-win-ko.jpg](still/11-win-ko.jpg) | 画面全体の白い光 → 敵の上の大きな星形のはじけと輪。砕ける音が足される。VICTORY! とジングルは同じ |
| 負け・リタイア | [12-lose-compare.mp4](video/12-lose-compare.mp4) | [12-lose.jpg](still/12-lose.jpg) | 前は無音 → 結果の画面に入るときに下がる短い音 |
| 操作音(選ぶ → 出す → ガード) | [13-ui-sounds-compare.mp4](video/13-ui-sounds-compare.mp4) | [13-ui-sounds.jpg](still/13-ui-sounds.jpg) | 同じ高さの電子音 → カードをめくる音・カードを置く音・盾で受ける音(絵は変わらない) |
| **本物のタクティクスプロ(オート・約74秒・WAVE 1〜5)** | 左右に並べた1本(音は後): [20-live-tactics-side-by-side.mp4](video/20-live-tactics-side-by-side.mp4) / 前: [before](video/20-live-tactics-before.mp4) / 後: [after](video/20-live-tactics-after.mp4) | [20-live-1.jpg](still/20-live-1.jpg) [2](still/20-live-2.jpg) [3](still/20-live-3.jpg) [4](still/20-live-4.jpg) | 実際の画面で、上の変化(味方の技・敵の技の絵文字・撃破・操作音)がまとめて見られる |

- 台の場面(01〜13)は、敵の丸枠と味方の枠3つを並べた台の上で、**ゲームの本物の部品**(技の動き・必殺技の帯・敵の技の演出・撃破の演出)を本番と同じ順と待ち時間で動かした。数字の吹き出し・画面の揺れは出していない
- 敵の技の音(敵の攻撃・敵の必殺技の合成音)は一新で変えていないので、前と後で同じ
- 本物の戦い(20)は乱数をそろえて前と後を同じ流れにしたが、一新の絵が乱数を少し使うため、WAVE 2 の途中から数字が少しずれる(戦いの中身は同じ形)

## その後に入った変更とのぶつかり(印を入れた状態で確かめた)

本物のタクティクスプロの新画面(r1207-011 その1 の「敵の予告をライフの下の帯に」・r1207-002 追記1 の挑発で予告を無効・レイドの DEBUG の札を出さない)の上で、印を入れて検査を回した。結果は下の「検査」の節。

### 見つけたこと(判断待ち)

**印を入れても、敵の共通の演出に絵文字が残る所がある**(一新の対象の「敵の技の絵文字48か所」= `TACTICS_ENEMY_MOTION_SETS` などの外にある、昔からの共通の演出)。
本物の戦いの 44 秒ごろ(コイノボリの必殺技「キングウェーブ」の溜め)で、後でも敵の丸枠に大きな 🔥 と ⚡ の輪が出ている([20-live-3.jpg](still/20-live-3.jpg) の左端)。

| 場面 | 出る絵文字 | 場所(`71-screen-battle.jsx`) |
| --- | --- | --- |
| 敵の必殺技の溜め(ムー以外の敵) | 🔥(大)・⚡ 12個の輪 | `enemyAttackFx?.kind==='special'` の「crackling aura」 |
| 敵の移動 | 💨 | `kind==='move'` の演出 |
| 敵の待機中の危険の印 | ❗・回るスパークの記号 | 待機の脈動オーラ |
| ムーの全画面の演出(技ごとの演出を持たないとき) | 回る ⚡ | `kind==='moo'` の共通の演出 |

社長の決め(r1205-057「演出の絵に絵文字を使わない(モンヒロバトルの一新でも同じ)」)に合わせるなら、印を入れる前にこれらもエフェクトに替えるのがよさそう。
ただし `71-screen-battle.jsx` は別の会話がタクティクスの戦闘画面の整理を進めているので、今回は触っていない。

## v2: 残っていた絵文字もエフェクトに(社長「絵文字も替えてから」・r1205-056 追記5)

上の「見つけたこと」で挙げた所を、一新と同じ作りに替えて撮り直した(公開の印は切のまま。印が切の今の本番は変わらない)。
置き場は [`v2/`](v2/)。まず [`v2/video/all-compare.mp4`](v2/video/all-compare.mp4)(7場面を「前 → 後」で続けた1本)。

| 場面 | 動画(前 → 後) | 止め絵 | 前 → 後 |
| --- | --- | --- | --- |
| 敵の必殺技(撃つとき)の光の輪 | [21](v2/video/21-common-special-charge-compare.mp4) | [21](v2/still/21-common-special-charge.jpg) | 大きな 🔥 → 渦を巻く炎のエフェクト / 回る ⚡ → 金の光の筋 |
| 敵の必殺技の予告 | [22](v2/video/22-common-special-warn-compare.mp4) | [22](v2/still/22-common-special-warn.jpg) | 回る ⚡ → 桃紫の光の筋 |
| 敵の通常攻撃の予告 | [23](v2/video/23-common-normal-warn-compare.mp4) | [23](v2/still/23-common-normal-warn.jpg) | ⚡ → 赤い光の筋 / ❗ → 縁取りした太い「!」の字 |
| 敵の通常攻撃 | [24](v2/video/24-common-normal-hit-compare.mp4) | [24](v2/still/24-common-normal-hit.jpg) | ❗ → 縁取りした「!」 |
| 敵の移動 | [25](v2/video/25-common-move-compare.mp4) | [25](v2/still/25-common-move.jpg) | 💨 → 水色の風の刃のエフェクト / 🏃 → 出さない(水色の輪だけ) |
| 敵がためている | [26](v2/video/26-common-charge-compare.mp4) | [26](v2/still/26-common-charge.jpg) | ✨ → 金の光の粒が集まる |
| ムー(カードバトルのラスボス)の攻撃 | [27](v2/video/27-common-moo-compare.mp4) | [27](v2/still/27-common-moo.jpg) | ⚡ → 薄紫の光の筋 |
| 本物のタクティクスプロ(オート・約74秒) | [左右に並べた1本](v2/video/20-live-tactics-side-by-side.mp4)・[前](v2/video/20-live-tactics-before.mp4)・[後](v2/video/20-live-tactics-after.mp4) | [1](v2/still/20-live-1.jpg) [2](v2/still/20-live-2.jpg) [3](v2/still/20-live-3.jpg) [4](v2/still/20-live-4.jpg) | 44秒(コイノボリの必殺技)の 🔥⚡ が炎の渦に替わった |

- 21〜27 は、71 の敵の丸枠の共通の演出を同じ組み(字の大きさ・動き・色)で台へ写して出した(部品に分かれていないため)。絵文字の所は本番と同じく印で替わる部品を使っている
- 光の筋・粒・「!」は絵を使わない CSS の光(軽い)。炎・風はステップ2のエフェクトの絵(1枚ずつ)
- 音はこの組みでは変えていない(前と後で同じ)
- 替えていない物: 敵の技名の札の頭の小さな記号(🔥 キングウェーブ など。予告の文字の一部)・気絶の 💫(状態の印)。演出ではなく札や印なので、そのまま
- ゲームの変更は `24-battle-fx-renew.jsx`(部品を足した)と `71-screen-battle.jsx`(絵文字の所11か所だけ、印が入っているときに部品へ替える)

## 検査(印を入れた状態)

印を `true` にしてビルドし直して回した(回したあと `false` へ戻した。コミットには入れていない)。

- 演出まわりの検査 9 本: **すべて通った** — `battle-fx-lint-check` / `special-move-fx-check` / `ham-counter-fx-check` / `run-abandon-fx-check` / `enemy-defeat-check` /
  `battle-effects-check` / **`tactics-mobile-layout-check`(r1207-011 の新画面)** / **`battle-audit-fixes-check`(r1207-002 の予告の無効)** / `moo-boss-presentation-check`
- `run-checks.js --changed`(手元 470 本): 新しく落ちたのは 3 本(`assistant-check.js`・`assistant/assistant-chat-check.js`・`battle/monsuc-arena-check.js`)。
  **3 本とも印が切の main でも同じ所で落ちる**(助手のセリフの呼び方・助手との会話の質問の振り分け・モンサクの技の札の字のはみ出しと音)。今回の印とは関係ない
- 本物のタクティクスプロ(印を入れた状態)を WAVE 5 まで回して、実行時エラーなし。レイドの DEBUG の札・敵の予告の帯とも重なりは見えない
- **ぶつかりは無し**(ただし上の「絵文字が残る所」は一新の取りこぼしとして判断待ち)

## 撮り直し

```
node tools/battle/battle-fx-renew-compare.js          # 台の場面と本物の戦いの両方(10分ほど)
node tools/battle/battle-fx-renew-compare.js stage    # 台の場面だけ
node tools/battle/battle-fx-renew-compare.js live     # 本物の戦いだけ
```

- ゲームのファイルは変えない(後は `window.__mhBattleFxRenewPreview` で見るだけ)。保存値は撮るブラウザの中だけ
- 音はページの Web Audio をそのまま録る(`tools/battle/lib/audio-tap.js`)。Tone は cdnjs に出られない環境のため、npm の同じ版(ゲームが確かめるハッシュと一致したときだけ)をページへ渡す
