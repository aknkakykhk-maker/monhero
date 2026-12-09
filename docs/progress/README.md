# docs/progress(作業記録)の置き方

部の作業の記録(報告・止め絵・動画・板・引き継ぎメモ)を置く場所。ゲームには配られない。

## 古い絵・動画は片づける(2026-12-09 r1209-005)

止め絵や動画は、公開が済んで参照が無くなったら作業ツリーから消す(新しい会話の clone とディスクを軽くするため)。
md の報告・json・台本などの文字の資料は消さない。

```
node tools/repo/progress-prune.js --recent <最近さわった物の一覧>          数と大きさだけ見る
node tools/repo/progress-prune.js --recent <最近さわった物の一覧> --apply  消す → git add -A docs/progress
```

残る物(道具が機械で洗う): docs/progress の外(検査・道具・手順書・台帳・スキル・ゲーム本体・追跡表)から
名前で参照されている物とそのフォルダ / そこからたどれる物 / 最近さわったフォルダの物 / 歌詞カードの元絵。

「最近さわった物の一覧」は、中身なしの履歴を別の場所へ取って作る(手元の clone は浅いので日付が分からない)。

```
git clone -q --bare --filter=blob:none --single-branch --branch main --shallow-since="<2週間前の日付>" \
  https://github.com/aknkakykhk-maker/monhero /tmp/hist.git
git -C /tmp/hist.git log --since="<2週間前の日付>" --name-only --format= -- docs/progress | sort -u > /tmp/recent.txt
```

## 消した絵を見たいとき

報告の md に残っている絵のリンクが切れていたら、その絵は片づけ済み。git の履歴から取り出せる。

```
git fetch --depth 1 origin <片づける直前のコミット>
git show <片づける直前のコミット>:docs/progress/<フォルダ>/<ファイル> > /tmp/<ファイル>
```

| 片づけた日 | 直前のコミット | 消した数 |
| --- | --- | --- |
| 2026-12-09 | `b253717fee72a916a3f0106dbdb39687bd950cf5` | docs/progress の絵・動画・音 2259 個(438MB) |
| 2026-12-09 | `b5f6a9f20da44c116fd6a00f77827650dfec76fe` | docs/playbot 853 個(172MB)・docs/proto 226 個(77MB)・docs/screenshots 38 個(7MB)。`--base <場所>` で同じ基準 |

GitHub の画面なら `https://github.com/aknkakykhk-maker/monhero/tree/<直前のコミット>/docs/progress/<フォルダ>` で見られる。
