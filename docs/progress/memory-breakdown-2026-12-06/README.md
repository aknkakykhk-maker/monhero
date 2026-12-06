# メモリの内訳 2026-12-06 ― HOME とグランドスラムの頂点(バトル部・測るだけ・コードは変えていない)

窓口 r1206-026 追記(社長「内訳だけ測る」)。Android の Chrome でレイド・グランドスラム中にタブが落ちる報告(12/04・12/06)の調べ。
測り方: Chromium(Android の Chrome と同じエンジン)・390×844・`deviceScaleFactor 1`・黒いサンタのグランドスラム極級を AUTO で20ターン×3戦続けた。
描画のプロセスの内訳は Chrome の memory-infra。絵の「解いたときの MB」は 元の幅×高さ×4バイト。
「合わせた絵に替えたら」の見積もりは、画面に出る大きさの 3 倍(Android のふつうの細かさ)まで縮めたときの MB との差。手元の Chromium は描画をソフトで行うので、`cc`(描画の面)は実機の GPU 描画より大きめに出る。

## 0. 上位20(全種類・グランドスラムの頂点で大きい順)

絵は1枚ずつ、音は1本ずつ、JS・DOM・キャッシュは部品ごと。単位は MB。絵の「出る画面」は HOME に着いてから8秒ごとに見た分なので、タイトル画面で出た絵や一瞬だけ出る絵は「なし」になることがある。

| # | 種類 | 物 | 大きさ | 減らす手 |
| ---: | --- | --- | ---: | --- |
| 1 | キャッシュ | 解いた画像のキャッシュ(cc/image_memory) | 334.0 | 6章の A で約125MB 減る |
| 2 | キャッシュ | 画面の部品・文字・CSS の置き場(partition_alloc) | 293.0 | HOME で 241MB。ゲームの大きさそのもの |
| 3 | キャッシュ | そのほか(malloc) | 67.0 |  |
| 4 | JS | JS のメモリ(v8) | 64.0 | 増え続けない(51→56MB で横ばい) |
| 5 | DOM | 画面の部品の置き場(blink_gc の確保) | 59.0 | 使っているのは8MB。残りは捨てた部品の跡地(上限で止まる) |
| 6 | 音 | `bgm-monster-hero-theme-alt.mp3` | 52.1 | いま鳴っている曲は捨てられない |
| 7 | JS | JS の元の文字(本体のコード・parkable_strings) | 52.0 | ゲームの大きさそのもの |
| 8 | キャッシュ | 描画のタイル(cc/tile_memory) | 37.0 | 戦闘の演出の分(ソフト描画なので実機は小さめ) |
| 9 | キャッシュ | 読んだファイルのキャッシュ(web_cache) | 26.0 |  |
| 10 | 絵 | `data/images/home-background-square.jpg`(1600×1600・読んだ画面 レイド画面・出る画面 なし) | 9.8 | 先読みで解かなければ 0 に |
| 11 | 絵 | `data/images/home-background-wide.jpg`(2048×1152・読んだ画面 レイド画面・出る画面 なし) | 9.0 | 先読みで解かなければ 0 に |
| 12 | 音 | 戦闘のBGM(約20秒ずつ解いて鳴らす分・1区切り) | 7.0 |  |
| 13 | 絵 | `data/images/title-screen-xmas.jpg`(941×1672・読んだ画面 起動〜HOME・出る画面 なし) | 6.0 | 先読みで解かなければ 0 に |
| 14 | 絵 | `data/images/home-background.jpg`(941×1672・読んだ画面 グランドスラムの戦闘・出る画面 なし) | 6.0 | 先読みで解かなければ 0 に |
| 15 | 絵 | `data/images/title-screen-clean.jpg`(941×1672・読んだ画面 グランドスラムの戦闘・出る画面 なし) | 6.0 | 先読みで解かなければ 0 に |
| 16 | 絵 | `images/monsters/mia.PNG`(1024×1536・読んだ画面 起動〜HOME・出る画面 なし) | 6.0 | 先読みで解かなければ 0 に |
| 17 | 絵 | `images/monsters/pandora.PNG`(1024×1536・読んだ画面 起動〜HOME・出る画面 なし) | 6.0 | 先読みで解かなければ 0 に |
| 18 | 絵 | `images/monsters/undine.PNG`(1024×1536・読んだ画面 起動〜HOME・出る画面 なし) | 6.0 | 先読みで解かなければ 0 に |
| 19 | 絵 | `images/monsters/yaobikuni.PNG`(1024×1536・読んだ画面 起動〜HOME・出る画面 なし) | 6.0 | 先読みで解かなければ 0 に |
| 20 | 絵 | `images/story-bg/xmas_mountain_road.jpg`(1536×1024・読んだ画面 デバッグ画面(検査の通り道)・出る画面 レイド画面) | 6.0 | 表示に合わせた絵で -4.9 |

## 1. 描画のプロセス(Renderer)の内訳

HOME と、いちばん大きかった時(run2 戦闘の途中)。単位は MB。上の段(字下げなし)が部品ごとの合計、字下げは中の内訳。
`cc/image_memory`・`discardable`・`shared_memory` は、同じ「解いた画像」を別の見方で数えているので、足し合わせない(実際の量は `cc/image_memory` で見る)。

| 部品 | 何か | HOME | 頂点 | 増え |
| --- | --- | ---: | ---: | ---: |
| shared_memory | ほかのプロセスと分け合う置き場(描画の面・画像の受け渡し) | 180 | 390 | +210 |
| cc | 描画の面・解いた画像(コンポジタ) | 172 | 371 | +199 |
| discardable | 解いた画像のキャッシュ(足りなくなると捨てられる) | 173 | 343 | +170 |
| 　cc/image_memory |  | 166 | 334 | +168 |
| partition_alloc | 画面の部品・文字・CSS などの置き場(Blink) | 241 | 293 | +52 |
| 　partition_alloc/allocated_objects |  | 241 | 293 | +52 |
| 　partition_alloc/partitions |  | 241 | 293 | +52 |
| malloc | そのほか(C++ の確保) | 52 | 67 | +15 |
| v8 | JS のメモリ | 56 | 64 | +8 |
| 　malloc/partitions |  | 50 | 62 | +12 |
| 　v8/main |  | 51 | 59 | +8 |
| 　malloc/allocated_objects |  | 38 | 56 | +18 |
| parkable_strings | JS の元の文字(本体のコードなど) | 52 | 52 | +0 |
| 　cc/tile_memory |  | 5 | 37 | +32 |
| blink_gc | 画面の部品(DOM)の置き場 | 13 | 30 | +17 |
| web_cache | 読んだファイルのキャッシュ | 26 | 26 | +0 |
| 　web_cache/Script_resources |  | 23 | 23 | +0 |
| skia | 描画の部品 | 1 | 12 | +11 |
| 　skia/sk_resource_cache |  | 0 | 11 | +11 |
| 　blink_objects/blink_gc |  | 6 | 9 | +3 |
| blink_objects | DOM の数え | 6 | 9 | +3 |
| 　v8/shared |  | 4 | 4 | +0 |
| 　web_cache/Image_resources |  | 4 | 3 | -1 |

戦いをまたいだ動き(描画のプロセスの主な部品・MB):

| 時点 | cc | discardable | shared_memory | partition_alloc | v8 | blink_gc 確保 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| home | 172 | 173 | 180 | 241 | 56 | 21 |
| run0 戦闘の途中 | 264 | 228 | 278 | 281 | 63 | 48 |
| run0 after | 261 | 245 | 277 | 276 | 62 | 51 |
| run1 after | 317 | 300 | 336 | 282 | 63 | 55 |
| run2 戦闘の途中 | 371 | 343 | 390 | 293 | 64 | 59 |
| run2 after | 374 | 358 | 395 | 289 | 63 | 59 |

## 2. 絵(読んだ絵の全部・解いたときの MB の大きい順・上位20)

「出る画面」が空のものは、測っている間に画面へ出なかった絵(起動の先読みで取って、裏で解いてキャッシュに置いた物)。
「合わせたら減る」は、画面に出る大きさの3倍まで縮めた絵に替えたときの差(出なかった絵は —)。「先読みで解かなければ減る」は、出ていない絵を先読みで解かずに取るだけにしたときの差(6章)。

| # | ファイル | 元の大きさ | 画面に出る大きさ(CSS px) | 解いたとき | 合わせたら減る | 先読みで解かなければ減る | 読んだ画面 | 出る画面 |
| ---: | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| 1 | `data/images/home-background-square.jpg` | 1600×1600 | — | 9.8MB | — | 9.8MB | レイド画面 | (出ていない) |
| 2 | `data/images/home-background-wide.jpg` | 2048×1152 | — | 9.0MB | — | 9.0MB | レイド画面 | (出ていない) |
| 3 | `data/images/title-screen-xmas.jpg` | 941×1672 | — | 6.0MB | — | 6.0MB | 起動〜HOME | (出ていない) |
| 4 | `data/images/home-background.jpg` | 941×1672 | — | 6.0MB | — | 6.0MB | グランドスラムの戦闘 | (出ていない) |
| 5 | `data/images/title-screen-clean.jpg` | 941×1672 | — | 6.0MB | — | 6.0MB | グランドスラムの戦闘 | (出ていない) |
| 6 | `images/monsters/mia.PNG` | 1024×1536 | — | 6.0MB | — | 6.0MB | 起動〜HOME | (出ていない) |
| 7 | `images/monsters/pandora.PNG` | 1024×1536 | — | 6.0MB | — | 6.0MB | 起動〜HOME | (出ていない) |
| 8 | `images/monsters/undine.PNG` | 1024×1536 | — | 6.0MB | — | 6.0MB | 起動〜HOME | (出ていない) |
| 9 | `images/monsters/yaobikuni.PNG` | 1024×1536 | — | 6.0MB | — | 6.0MB | 起動〜HOME | (出ていない) |
| 10 | `images/story-bg/xmas_mountain_road.jpg` | 1536×1024 | 219×110 | 6.0MB | 4.9MB | — | デバッグ画面(検査の通り道) | レイド画面 |
| 11 | `images/monsters/kenshi-mocchi.png` | 1254×1254 | — | 6.0MB | — | 6.0MB | 起動〜HOME | (出ていない) |
| 12 | `data/images/home-background-xmas-square.jpg` | 1254×1254 | — | 6.0MB | — | 6.0MB | レイド画面 | (出ていない) |
| 13 | `data/images/home-background-halloween-wide.jpg` | 1671×941 | — | 6.0MB | — | 6.0MB | デバッグ画面(検査の通り道) | (出ていない) |
| 14 | `data/images/home-background-xmas-wide.jpg` | 1671×941 | — | 6.0MB | — | 6.0MB | レイド画面 | (出ていない) |
| 15 | `images/enemies/moo.png` | 1536×971 | — | 5.7MB | — | 5.7MB | 起動〜HOME | (出ていない) |
| 16 | `images/monsters/pixie.png` | 1174×1174 | 77×84 | 5.3MB | 5.0MB | — | 起動〜HOME | グランドスラムの戦闘 |
| 17 | `images/monsters/suezo.png` | 1159×1159 | 92×100 | 5.1MB | 4.8MB | — | 起動〜HOME | グランドスラムの戦闘 |
| 18 | `images/enemies/santa-black.png` | 985×1347 | 224×232 | 5.1MB | 2.7MB | — | 起動〜HOME | 起動〜HOME・レイド画面・グランドスラムの戦闘 |
| 19 | `data/images/home-background-xmas.jpg` | 853×1516 | 421×912 | 4.9MB | 0.0MB | — | 起動〜HOME | 起動〜HOME |
| 20 | `data/images/home-background-halloween.jpg` | 853×1516 | — | 4.9MB | — | 4.9MB | デバッグ画面(検査の通り道) | (出ていない) |

読んだ絵は全部で 128 枚・解いたときの合計 239MB。そのうち画面に出たのは 37 枚・41MB、出なかったのは 91 枚・198MB。
画面に出た絵を表示の大きさに合わせた絵に替えたら、合計 **26MB** 減る見込み。

上の「画面に出る大きさ」は8秒ごとの見本取りなので、一瞬だけ出る絵(技の演出・カットイン)は「出ていない」側に入っていることがある。

## 3. モンスターの絵が元の大きさ(約1000〜1200px)のまま小さく出ている所

元の幅が1000px以上のモンスター・敵の絵は、読んだ物で **22 枚・解いたときの合計 101MB**(起動の先読みで、画面に出なくても解いている・6章)。

そのうち、測った戦いで画面に出た物: **3 枚・解いたときの合計 14MB**。表示に合わせたら 14MB 減る見込み。

| ファイル | 元の大きさ | 画面に出る大きさ | 解いたとき | 減る見込み | 出る画面 |
| --- | --- | --- | ---: | ---: | --- |
| `images/monsters/pixie.png` | 1174×1174 | 77×84 | 5.3MB | 5.0MB | グランドスラムの戦闘 |
| `images/monsters/suezo.png` | 1159×1159 | 92×100 | 5.1MB | 4.8MB | グランドスラムの戦闘 |
| `images/monsters/mocchi.png` | 1024×1024 | 65×68 | 4.0MB | 3.8MB | 起動〜HOME・グランドスラムの戦闘 |

## 4. 読んだが画面に出なかった絵(参考)(解いたときの MB の大きい順・上位10)

ふつうは画面に出ないと解かないが、このゲームは起動の先読みで解いてしまう(6章)。

| ファイル | 元の大きさ | 解いたとき(出たら) | 読んだ画面 |
| --- | --- | ---: | --- |
| `data/images/home-background-square.jpg` | 1600×1600 | 9.8MB | レイド画面 |
| `data/images/home-background-wide.jpg` | 2048×1152 | 9.0MB | レイド画面 |
| `data/images/title-screen-xmas.jpg` | 941×1672 | 6.0MB | 起動〜HOME |
| `data/images/home-background.jpg` | 941×1672 | 6.0MB | グランドスラムの戦闘 |
| `data/images/title-screen-clean.jpg` | 941×1672 | 6.0MB | グランドスラムの戦闘 |
| `images/monsters/mia.PNG` | 1024×1536 | 6.0MB | 起動〜HOME |
| `images/monsters/pandora.PNG` | 1024×1536 | 6.0MB | 起動〜HOME |
| `images/monsters/undine.PNG` | 1024×1536 | 6.0MB | 起動〜HOME |
| `images/monsters/yaobikuni.PNG` | 1024×1536 | 6.0MB | 起動〜HOME |
| `images/monsters/kenshi-mocchi.png` | 1254×1254 | 6.0MB | 起動〜HOME |

## 5. 音(解いた大きさ・URL ごと)

いま持っている解いた音の合計: **60MB**(本数 29・持っている曲 bgm-monster-hero-theme-alt.mp3)。起動から解いた合計は 269MB(解いては捨てる分を含む)。

| ファイル | 1回解いた大きさ | 解いた回数 |
| --- | ---: | ---: |
| `bgm-monster-hero-theme-alt.mp3` | 52.1MB | 1 |
| 戦闘のBGM(約20秒ずつ解いて鳴らす・1区切り) | 7MB | 36 |
| `se-raid-boom-big.mp3` | 0.7MB | 1 |
| `se-raid-gong.mp3` | 0.7MB | 1 |
| `se-raid-gas.mp3` | 0.5MB | 1 |
| `se-raid-dark.mp3` | 0.5MB | 1 |
| `se-raid-ice.mp3` | 0.4MB | 1 |
| `se-raid-boom.mp3` | 0.4MB | 1 |
| `se-raid-charge.mp3` | 0.4MB | 1 |
| `se-raid-slash.mp3` | 0.3MB | 1 |
| `se-bt-fire-hit.mp3` | 0.3MB | 1 |
| `se-bt-magic-cast.mp3` | 0.3MB | 1 |
| `se-bt-elec-charge.mp3` | 0.3MB | 1 |
| `se-bt-lose.mp3` | 0.3MB | 1 |
| `se-bt-ko.mp3` | 0.3MB | 1 |
| `se-bt-thunder.mp3` | 0.3MB | 1 |
| `se-raid-whoosh.mp3` | 0.2MB | 1 |
| `se-raid-punch.mp3` | 0.2MB | 1 |
| `se-raid-bell.mp3` | 0.2MB | 1 |
| `se-bt-fire-cast.mp3` | 0.2MB | 1 |

## 6. 起動の先読みが絵を解いてキャッシュに置いている分(見積もり)

`20-market-notices-help.jsx` の `imagePreloadQueue`(画面を開いたとき絵を早く出すための裏の先読み・r1205-010)が、取った絵を1枚ずつ `image.decode()` している。
画面に出ない絵まで解いて、画像のキャッシュ(`cc/image_memory`)に置くので、HOME の時点で 160MB を超える。
計測の中だけ `decode()` を止めた場合と比べた(ゲームのコードは変えていない・同じ手順で1戦)。

| 時点 | 画像のキャッシュ 今のまま | 解かなかった場合 | 減る見込み | 描画の面(cc)今のまま | 解かなかった場合 |
| --- | ---: | ---: | ---: | ---: | ---: |
| home | 167MB | 42MB | 125MB | 172MB | 48MB |
| run0 after | 225MB | 99MB | 126MB | 251MB | 125MB |

減らすなら: 先読みは「取るだけ(通信のキャッシュへ)」にし、解くのは画面に出す直前だけにする。代わりに、初めて開く画面で絵が出るのが少し遅れる(r1205-010 で直した遅れが一部戻る)ので、急ぎの絵(タイトル中の HOME の絵)だけ解く、などの組み合わせになる。直すかどうかは判断待ち。

## 7. 見積もりのまとめ

| 手 | 減る見込み(描画のプロセス) | 手間 | 気をつけること |
| --- | ---: | --- | --- |
| A 先読みで絵を解かない(取るだけ) | 約125MB(HOME・戦闘のどちらでも) | 小(1か所) | 初めて開く画面で絵が出るのが少し遅れる |
| B 画面に出る絵を表示の大きさに合わせた絵に替える | 約26MB | 中(絵を作る・差し替える) | 拡大して見せる画面(図鑑・詳細)には大きい絵が要る。小さい用の絵を別に持つ |
| C モンスター・敵の大きい絵(約1000px以上)のうち、小さく出ている物だけ縮めた絵にする | 約14MB(測った戦いで出た分) | 中 | Bの一部 |

