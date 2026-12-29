# ビートクエスト体験版: 公開の日にする手順(2026-12-29)

**社長の合図が窓口から来るまで、何も動かさない。** 使う枝は `claude/beat-quest-kokai-1229`(公開の印は切)。準備した物の一覧は枝の `docs/progress/beat-quest-tooshi2-2026-12-29/KOKAI-ICHIRAN.md`。

1. `git fetch --depth=1 origin main` → 最新の main を取り込む(重なったら両方を残す。新しい保存キーが増えていたら `beat-quest-tried-drop-check.js` が落ちて知らせる)
2. `python3 docs/progress/beat-quest-trial-release-2026-12-25/kokai.py --aizu <合図の台帳の番号> [--pin 留める期限]` → `node tools/build.js`(合わせて約3分)
3. 年が明けていたら、`data/assistants.js` の「12月のある朝」を今の月に直し、`node tools/build.js` をもう1回
4. すぐ終わる物: `beat-quest-release-flags-check.js`・`beat-quest-trial-check.js`・`beat-quest-tried-drop-check.js`・`player-words-check.js`・`image-asset-check.js`(同時に回して約10秒)
5. 画面を使う物: `beat-quest-release-flip-check.js`・`beat-quest-full-bag-landscape-check.js`・`beat-quest-story-browser-check.js`・`beat-quest-turn-check.js`(2列で約5分)と、`node docs/progress/beat-quest-kokai-junbi-2026-12-29/yontoori.js`(約2分半)
6. コミット → PR → CI が緑になるのを待つ → マージ → 本番の URL で、モード選びの帯・お知らせ・ヘルプを見る
7. 手元の作業は約15分。ほかに CI の待ちと、公開が行き渡るまでの待ちがかかる
8. 困った時: **公開の PR を取り消す PR を出す**(入口・お知らせ・ヘルプが消え、印と検査の値が一緒に戻る)。遊んだ人の記録は端末に残り、もう一度公開すれば続きから遊べる
9. 公開の後は、キーの名前(`mh_beat_quest_open_*`)を二度と替えない。公開前に試した記録は、捨てた後は戻せない(前に書き出したセーブを除く)

## 確かめた結果(12/29・手元だけで公開の形にした物)

- 名簿27個を1回だけ捨てる仕組みを、本物の画面で4通り(試した記録あり・無し・公開の後に遊んで開き直す・窓を2つ)確かめ、全部 OK(`yontoori.js`)。知らせの見え方は [1-kiroku-ari.jpg](1-kiroku-ari.jpg)
- お知らせとヘルプの「」で書いた画面の名前は、全部いまの本体にある。「前の記録は残してある」は、もう無い
- `kokai.py` が値を替え忘れていた検査が1本あった(`beat-quest-armor-tier-check.js`)。一緒に替えるように直した
- 画面を使わない物を中心にビートクエストの検査など88本を、公開の形と、印が切の形の両方で回した。印が切の形は全部 OK。公開の形は `beat-quest-orb-check.js` だけ1度落ちた(ほかの検査を重ねて、4コアに負荷35まで上がっていた時。叩いた数が 8 / 18)。静かな時に単独で4回(防ぐ番だけ3回・全部入り1回)測り、4回とも叩いた数がそろって OK。叩く時刻を見る検査なので、公開の日はほかと重ねずに回す

## 公開用の PR(#11295・枝 `claude/beat-quest-kokai-pr-1229`)

- 手順の 1〜5 は済み。**公開の合図の後にするのは、最新の main の取り込み → CI → マージだけ**(`kokai.py` はもう動かさない)
- お知らせの日時は 2026-12-29 15:28。公開が 2027-01-01 15:28 より後になる時は、NEW が付かないので `data/changelog.js` の日時を直す。年が明けたら「12月のある朝」「12月のある日」も直す
- 保存のキーは増えていない(27個は新しい名前へ・残す物は `play_v1`・`wield_see_v1`・`rank_v1`・`volume_v1`・`preview_proto` と前の `_v1`)
- 新しい3曲は公開前の曲の表のまま。ビートクエストの中では鳴り、BGM の一覧には出ない(前の戦いの3曲と同じ扱い)
- デバッグ設定の「ビートクエストを試す」は行ごと外した。「最初からやり直す」は公開の印が真なら出ない
- 入口から相棒選びまで: [縦](iriguchi-tate.jpg)・[横](iriguchi-yoko.jpg)(上が試した記録あり・下が無し)。撮り直しは `iriguchi.js`
