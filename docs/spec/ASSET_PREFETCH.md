# 事前ダウンロード(曲・画像を端末にためておく)

2026-10-11 社長依頼「よくゲームにある事前ダウンロードのように、曲や画像を前もって端末にダウンロードしておける仕組み」。
「モンビー周り、バトル周り、全部」で選べるようにし、アップデートでは変わった分だけ落とし直す。

| もの | 置き場 |
| --- | --- |
| Service Worker 本体 | `monster-hero/sw.js`(手書き。ビルドでは変えない) |
| 一覧と版の印 | `monster-hero/asset-manifest.json`(`node tools/build.js` が `tools/build-asset-manifest.js` で作る。手で書かない) |
| ページ側 | `monster-hero/src/parts/25-asset-cache.jsx`(`ASSET_CACHE`) |
| 設定の画面 | `51-screen-settings.jsx` の `AssetDownloadPage`(設定 → ダウンロード) |
| デバッグの切り替え | DEBUG MENU → ⑤その他 →「📥 事前ダウンロード」(`data-asset-cache-toggle`) |
| 検査 | `node tools/boot/asset-prefetch-check.js`(実ブラウザ。`build.js --check` も一覧の古さを見る) |
| 検査(本体・データ) | `node tools/boot/code-prefetch-check.js`(実ブラウザ。版を出し直すと必ず新しい本体が動くか。案は [`download-plan.md`](../progress/speed/download-plan.md)) |

## 仕組み

1. **一覧** — `asset-manifest.json` に、曲別の譜面(`rhythm-charts/*.js`)・音源(`audio/*.mp3`)・画像(`images/**`・`data/images/*.jpg`)を1件ずつ
   `{ v: 中身の sha256 先頭12桁, size, pack }` で載せる。`v` は画像の `?v=`(stamp-version.js)・音源の `?v=`
   (stamp-audio-keys.js)と同じ計算なので、ゲームが使う URL とそのまま合う。
2. **まとまり** — データから機械的に決める。
   - `beat`(モンヒロビート): `rhythm-mode.js` の `bgmTrackId` → BGM 一覧の `src` の音源、`rhythm-charts/` の譜面、`images/song-art/`、`images/rhythm-look/`
   - `battle`(バトル): それ以外の音源と画像(バトル・HOME の BGM、モンスター、敵、演出、助手、アイコン、背景)
   - `card`(バトルカード): MFバトルカードのカードの絵 `images/card-battle/`(小さい版 `s` と大きい版 `l`。2026-10-25 社長「両方入れる」・約26MB)。
     **公開の印 `RELEASE_FLAGS.cardBattle` が false のあいだは、遊ぶ人には設定に出さず、「全部」にも自動ダウンロードにも入れない。**
     デバッグの合言葉が合った端末だけに出す(`25-asset-cache.jsx` の `assetPackOpen`)。印を立てた日から、遊ぶ人にも出て、自動ダウンロードでは
     よく使う画像・最近の曲のあとに、小さい版(`images/card-battle/s/`)→大きい版(`images/card-battle/l/`)の順に落とす(2026-10-25 社長「両方入れる」。1回の起動の上限はほかと同じ)
   - `all`(全部): 出してよいまとまりの全部(公開前はモンヒロビートとバトル。公開後はバトルカードも)
   - 2026-10-11 時点: モンヒロビート 77件 83MB / バトル 436件 101MB / 全部 184MB
   - `movies/` は入れない(`<video>` は Range で取るため、丸ごと返すと iPhone で再生できないことがある)
3. **ためる鍵** — Cache Storage の `mh-assets-v1` に「パス?v=<v>」で置く。中身が変われば鍵が変わるので、
   **古い絵や音が出ることはない**。
4. **アップデート** — ページを開くたび(navigate のたび)に SW が一覧を取り直す。一覧の `id` が変わっていたら、
   一覧に無い・版の違うものを消す。変わった・増えたファイルは、使った時点か「残りを入れる」で入る。
   設定には「一部が入っています」と出て、「残りを入れる」で差分だけ落とす。
5. **版のない取得**(`?v=` を付けずに取っている古い作りの絵) — SW はページを開いたときの一覧の取り直しが
   終わるまで待ってから、一覧の版で返す。だから新しい版を出した直後でも、古い絵は返らない。
6. **使ったものもためる** — SW が扱う範囲(一覧に載っている音源・画像)は、遊んで取ったときにもためる。
   音源を Supabase の置き場から読んだときは、ページ側(`13-asset-source.jsx`)が同じ場所・同じ鍵にためる([`ASSET_STORAGE.md`](ASSET_STORAGE.md))。

### 載せない絵と、前の道筋の受け皿(2026-12-22)

- 助手の全身画の原本 `images/assistant/fullbody/` のうち、画面には縮小版 `fullbody-view/` を出す服の分は、公開物にも一覧にも入れない
  (決まり: `tools/image/unpublished-art.js`)。原本は道具と検査が読むので、リポジトリには残す
- 公開の前からゲームを開いたままの人が、もう配っていない絵を取りに来て 404 になったら、`sw.js` の `movedArt` が今の絵へ回す
  (`fullbody/` → `fullbody-view/`・`png` → 劣化なしの `webp`)
- 検査: `node tools/image/unpublished-art-check.js` / `node tools/image/unpublished-art-browser-check.js`(実ブラウザ)

## ゲーム本体の更新を止めない約束

- SW が `respondWith` するのは「`audio/` `images/` `data/images/` の下の mp3・png・jpg・webp」と、
  下の「本体とデータ」の JS・CSS だけ。HTML(index.html)・JSON・version.json・Supabase には手を出さない
  (ブラウザがふつうに取りに行く)。なので、新しい版を出したら今まで通り必ず新しい版が動く。
- ページ本体(navigate)にも `respondWith` しない。オフラインで遊べるようにするものではない。
- Range つきの取得には手を出さない。

## 本体とデータ(2026-10-27〜)

社長「本体とデータもダウンロードに入れる」。案は [`docs/progress/speed/download-plan.md`](../progress/speed/download-plan.md)。

- **版を決めるのは index.html。** index.html は毎回ネットから取る(SW は触らない)。index.html が読む同じサイトの JS・CSS
  (`game-system.compiled.js`・`tailwind.css`・`data/*.js`・`data/images/*.js`・`vendor/*.js`)は、どれも `?v=<版>` 付き。
  本体の版 `GAME_BUILD` は中身のハッシュ(`tools/stamp-game-build.js`)
- **一覧**: `build-asset-manifest.js` が index.html から拾い、`asset-manifest.json` の files に `pack:'core'` で載せる(版は index.html の `?v=` のまま)。
  本体の版は本体を書き出したあとに決まるので、`build.js` のいちばん最後に作る。「全部」のまとまりには数えない
- **SW**: 置き場は `mh-code-v1`(画像・音源の `mh-assets-v1` とは分ける)。URL の `?v=` が一覧の版と**ぴったり同じ**ときだけ返し・ためる。
  `?v=` の無い取得・`&retry=` 付き(index.html の読み込み直し)は素通し。新しい版を出した直後は、ページを開いたときの一覧の取り直しを
  待ってからためる。ためるのは中身の大きさが一覧と同じときだけで、見出しは種類(Content-Type)だけ写す
- **古い版**: 一覧が変わったら、一覧に無い・版の違うものを `mh-code-v1` から消す
- **本体の切れ端(2026-12-11 r1211-031・12-12 見直し)**: 本体を部品の境目で切った `game/*.js`(index.html の `GAME_CHUNKS` = [ファイル, 版, 大きさ])と、
  その並び(一覧の `game` = { v, size, chunks })を持つ。ページは本体を**URL の決まった** `<script src="game-system.compiled.js?v=<版>">` で1本読む
  (端末がコンパイルの結果を使い回せる。12/11 の Blob にまとめる形は URL が毎回変わり、iPhone で毎回解析し直していた)。
  SW が組み立てを知っていれば(ページが `mh-game-assemble` で聞く)、ページは先に切れ端を取り、SW が置き場の切れ端をつないで本体を返し・ためる
  (`assembleGame`)。ネットから取るのは変わった切れ端だけ。SW が無い・答えない・組み立てられないときは、本体を丸ごと取る。
  つなぐと本体と1バイトも違わない(`tools/game-chunks.js --check`)
- **返すときに待たない(2026-12-11 r1211-031)**: SW は取得を返すとき、端末に保存した一覧だけを使う(ネットからの一覧の取り直し・古いものの掃除を待たない)。
  掃除は一覧が変わってから 15 秒ほどあとに裏でする。`?v=` の無い絵だけ、一覧の取り直しを 1.2 秒まで待つ。
  以前は起きたばかりの SW が一覧の取り直しと掃除を待ってから絵・CSS・データを返し、iPhone で起動画面が出ないまま暗かった
- **止め札**: sw.js の `const CODE_CACHE_OFF = false;` を true にして公開すると、次に開いたときから JS・CSS は素通しになり、`mh-code-v1` を消す
- **切にしたとき**: 設定(DEBUG MENU)で事前ダウンロードを切にすると、SW を外し `mh-code-v1` も消す
- **検査**: `tools/boot/asset-prefetch-check.js`(2回目に開くと本体が置き場から返る・返した JS・CSS はどれも一覧の版と同じ・切で消える)。
  版の入れ替えで新しい本体が動くことは `tools/boot/code-prefetch-check.js`(開発部ドライバーくん)

## 保存データ・ランキング

- **入/切の保存値は、本人が押したとき(`enabledChosen:true`)だけ使う。** 既定が切だった 1段目(#2739〜#2743・約20分)は、
  曲えらびで曲を選ぶと `noteSong` が保存を呼び、`enabled:false` が書かれていた。公開後にそれを本人の選択として読んで、
  設定の「ダウンロード」の行が出ない端末があった(社長の端末で発覚)。印の無い `enabled` は既定(入)で読む。
  設定の行は入/切に関係なく出し、切のときはページの中に「ダウンロードを使う」を出す

- localStorage に足したのは `mh_asset_prefetch_v1` だけ(入/切・自動・最近選んだ曲)。`normalizeAssetCacheSettings`
  で壊れた値は既定に戻す。SW は localStorage を触れない。ランキング(Supabase)には触れない。
- 切にすると SW に「何もためない」を伝えてから外し、`mh-assets-*` の置き場を消す。セーブデータは消えない。

## 自動の前もって落とし(画面の名前は「自動ダウンロード」)

- 対象: よく使う画面の画像(`data/images/` `images/ui/` `images/monster-icons/`)と、
  曲えらびで選んだ曲・遊んだ曲(最近12曲。譜面、音源、ジャケットの順で同じ容量枠に数える)。
- 起動時に実行する曲データは `data/rhythm-list.js` だけ。自動ダウンロードが有効なら、
  選曲画面で最初に選択中の曲も、これまでと同じ選曲記録を使い、譜面まで保管する。
  起動45秒後に始まる最近の曲の自動取得でも同じファイルを使う。
- 譜面は演奏に必要になったときに実行する。保管と演奏は同じ `rhythm-charts/<曲ID>.js?v=<v>` を使う。
  演奏時は一覧の版とファイル全体のハッシュを照合する。通信を切って遊ぶには、先に必要な曲を入れておく。
- 1つずつ、0.6秒あけて取る。次のときは止める: まとめてダウンロード中 / 遊んでいる間 / 画面が自分の絵を待っている間 /
  画面が裏 / 通信の節約モード / 2G。
- **ダウンロードの間は、置き場を数え直さない**(2027-01-02)。`cache.keys()` は、iPhone の仕組み(WebKit)では入っているファイルを全部読む。前は2秒ごとに呼び、たくさん入っている人ほど遅かった。
  始めに1回数え、入れた1本ずつを足し(`noteKept`)、終わりに1回数え直す。描き直しは1秒に1回まで
- **遊んでいる間は、手動(まとめてダウンロード)も止める**(2027-01-02)。`25-asset-cache.jsx` の `playing()` が見る:
  曲の準備・演奏の印 / 画面の名前 `ASSET_PLAY_SCREENS`(バトル・カードの対戦・演奏など)/ 出ている部品 `ASSET_PLAY_PARTS`
  (ビートクエスト・お話・特別編・モンサクの試合)。**新しい遊びの画面を作ったら、どちらかに足す。**
  始まったら、取っている途中の物もやめ(0.3秒ごとに見る。だめだった数には入れない)、終わって3秒たったら続きから取る。
  演奏が同じ曲を待っている時は、その1本だけは止めない(`MH_ASSET_NET.stopBack`)。
  画面の `<img>` がまだ届いていない間も、次を取り始めない(10秒まで)
- 1回の起動で落とす上限: Wi-Fi・有線 200MB、モバイル回線 8MB、わからない端末(iPhone は回線の種類を
  教えてくれない)30MB。
- 演奏の準備・演奏中の印は修理部ドライバーくんの仕組みが出す: `window.__mhSongPrepBusy` / `window.__mhSongPlaying`、
  イベント `mh:song-prep-start` / `mh:song-prep-end`(detail.songId) / `mh:song-play-start` / `mh:song-play-end`。
  印がまだ無い版では「準備中ではない」として動く。`mh:song-prep-start` の songId は「遊んだ曲」として覚える。
- 曲の音源は、ドライバーくんの `loadBuffer` が `audio/…mp3?v=<AUDIO_CACHE_KEYS>` で取る。SW の鍵も同じ形なので、
  前もって入れた曲はそのまま当たる。`14-audio.jsx` と `30-rhythm-play.jsx` はこの仕組みからは触らない。

## まとめてダウンロードの取り直し(2027-01-02)

- 届かなかった物は、同じダウンロードの中で 3・10・30秒あけて取り直す(`ASSET_RETRY_WAITS`)。続けて3回だめなら「取れなかった」に数える。
  無いと言われた物(HTTP 4xx)は1回だけ確かめ直す。つながっていない間(`navigator.onLine === false`)は数えずに待つ
- 曲は続きから取る(`ASSET_STORAGE.md`)。届いた量が増えていれば、だめだった数を0に戻す(細い回線でも少しずつ進む)
- 進み具合 `job.bytesDone` には、曲の途中まで届いた分も足す(1秒ごと)
- 検査: `node tools/boot/download-retry-check.js`

## 入れた物の控え(2027-01-02)

- **`cache.keys()` は、たくさん入っている人の端末で呼ばない。** WebKit(iPhone と同じ仕組み)では中身を全部読む。約1GBで1回6秒・CPUも6秒(パソコンの数)。
  ダウンロード中に2秒ごとに呼んでいて、3MB/分まで落ち、CPU を使いきっていた(数: [`docs/progress/speed/download-heat-2027-01-02.md`](../progress/speed/download-heat-2027-01-02.md))
- 何が入っているかは `MH_KEPT`(`13-asset-kept.jsx` と `sw.js` に同じ文)が、IndexedDB の `mh-asset-kept-v1` に持つ。置き場 `mh-assets-v1` の名前・中身・鍵は変えない。控えが使えない端末では、前と同じに数える
- **「無い物を、ある」と言わない方に倒す**
  - 足すのは置き場へ書いた後・消すのは置き場から消す前(消せなければ控えごと使わない)。**置き場へ書く・消す所を足したら、控えも一緒に直す**
  - 置き場ごと消えたら、`mh-assets-meta-v1` の印 `kept-mark` も消えるので、控えは使われない
  - 読むたびに、まとまりごとに12本を抜き取って置き場を見る。1本でも無ければ全部数え直す
  - 1日に1回、一覧の7分の1を置き場と見比べる(`sweep`。遊んでいる時・ダウンロード中・画面が裏の時はしない)
- 「消す」の間に頼まれたダウンロードは、消し終わるまで待つ。用意の間の「やめる」は、数え直しを待たずにその場で終わる
- 控えに無い物は、取る前に置き場も見る(無い物を探すのは軽い)。もうある物を落とし直さない
- 公開の後の掃除(`sw.js` の `pruneCache`)も控えで見る。全部数えるのは、控えが無い時と、前に数えてから30日たった時だけ
- 検査: `node tools/boot/asset-kept-check.js`

## iPhone(Safari・ホーム画面に追加したアプリ)の容量と消される場合

調べた結果(WebKit「Updates to Storage Policy」、MDN「Storage quotas and eviction criteria」、2026-10-11):

- **容量の上限**: iOS 17 / Safari 17 から、ブラウザアプリ(Safari)で1つのサイトにつき**端末の容量の最大60%**、
  全サイト合わせて最大80%。ホーム画面に追加したアプリも、Safari で開いたときと同じ上限(WebKit の説明)。
  184MB は通常どの端末でも上限の内側。空きが足りないと `QuotaExceededError` になり、画面に
  「端末の空きが足りないため止まりました」と出して止める。
- **消される場合**:
  - 端末の空きが少なくなったとき(古く使われていないサイトから消える)
  - Safari では、**7日間そのサイトを開かない**と、スクリプトが書いたデータ(Cache Storage を含む)が消されることがある
    (追跡防止 ITP)。ホーム画面に追加したアプリはこの数え方が別で、アプリを使っていれば消されにくい
  - 設定 → Safari → 履歴とWebサイトデータを消去 / ホーム画面のアプリを削除したとき
- **消されにくくするお願い**: ダウンロードのときに `navigator.storage.persist()` を呼ぶ。Safari は利用状況から黙って
  決める(確認の窓は出ない)。Safari 17 で常に false を返すという報告(WebKit Bug 271401)もあるので、頼りにはしない。
- **消されたとき**: ためたものが無いだけなので、開いたときにネットから読み込む(今までと同じ)。壊れない。
  設定の「ダウンロード」には「まだ入っていません」と出る。
- **localStorage(セーブデータ)との関係**: 7日ルールは localStorage にも同じくかかる(この仕組みとは関係なく前から)。
  この仕組みはセーブデータの置き場を変えない。

## 公開までの段取り

1. いま: デバッグで入/切(`ASSET_CACHE_DEFAULT_ENABLED = false`)。切のあいだは SW を登録しない
2. bot(`asset-prefetch-check.js`)と社長の静止画の確認
3. 既定を入にする(`ASSET_CACHE_DEFAULT_ENABLED = true`)と同時に、更新履歴・ヘルプを書く(changelog-help-update スキル)

## 画面(2026-10-11 の静止画)

設定 → ダウンロード(いまはデバッグで入にしたときだけ出る)

![設定のメニュー](asset-prefetch/settings-menu.jpg) ![ダウンロードのページ](asset-prefetch/download-page.jpg)

## 絵が出ないままにしない(2027-01-02)

`monster-hero/src/parts/21-kept-sure-art.jsx` の `SURE_ART`。canvas へ描いて使う絵は、`new Image()` を直に書かず、これで読む。

- iPhone では、絵の `onload` の後でも `drawImage` が何も描かない事がある(メモリが足りない時と見ている。実機での確かめは社長の写真だけ)。
  前は、その空の絵が「できた」として控えに残り、ゲームを開き直すまで出なかった(ビートクエストの地図・動く敵の絵)
- 決まり: ①ほどける所まで待つ(`decode`)②描いた物を 16×16 に写して、空でないか見る(`inked`)③だめだった事は控えに残さない ④間をあけて読み直す ⑤焼けた絵が描ける所まで届くまで、元の絵を外さない
- ①②は大きい絵を余分に1回ほどくので、地図など要る所だけ `look:true` を付ける。技の場面の絵には付けない(出来上がりの側を `inked` で見る)
- 塗り(灰色・ぼかし)を重ねる前に見る。重ねた後では、空でも色が付いて見分けられない
- 画面の `<img>` は、どの画面の物も `heal` が見ていて、読めなかった物・返事が来ないままの物を読み直す(配っていない絵=404 は、1回で諦める)
- **遅いだけの回線で、同じ絵を二重に取らない。** 読んでいる途中の同じ絵は1本にまとめる。「返事が来ない」とみるのは、ほかの物も25秒なにも届かない時だけ。
  取り直しは全体で同時に1本で、その流れも細ければすぐやめて、次に疑うまでを倍に延ばす(初めの作りは15秒で取り直し、1.5Mbps で自分の回線をふさいだ)
- 取り直しの返事を待つ長さは、返事の頭が来ないたびに 10→20→40秒と延ばす(`HEAD_MS`・`HEAD_MAX`)。10秒のままだと、返事に14秒かかる回線でいつまでも届かなかった
- 読み直しは絵ごとに回数を覚え、1・3・8・15・30秒と間を延ばして12回で止める。電波が戻った時・画面に戻った時に、また始める
- 検査: `node tools/boot/sure-art-check.js`(細い回線の二重取り・描けないままの端末・描くと空・返事が来ない・1回目だけ失敗・ダウンロード中に戦い)。測る道具: `node tools/boot/download-while-playing-measure.js`
