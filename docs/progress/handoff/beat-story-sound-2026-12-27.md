# ビートクエストの物語の音 引き継ぎメモ(ネイロくん → 次の担当・2026-12-27 21:30)

## 済んだ事
- 当たる音が聞こえない(r1226-220): PR **#11204**(枝 `claude/neiro-bq-hit-se`・先端 1014269ef)。音は社長 OK(r1226-250)。ミハリくん55(session_0113GBaDA2bGUYGmem6rMtYw)へ点検を頼んだ。**まだ**: 点検の返事・CI・マージ係へ渡す事。手元の検査は466本まで、赤は時間切れの1本だけ(title-first-tap-sound-check・単独で緑)
- 曲の表と聞き比べ: この枝の `docs/progress/beat-quest-story-sound-2026-12-27/README.md`(声の有無・10話の表・検査の形)

## 社長の決め(r1226-274〜277)。次にする事
1. 場面の曲を、表の「おすすめ」に全部替える。題の画面・ホーム = Emerald Rush。話の始まり = 環境音だけ → ボスに勝つと、その土地の「戻った曲」
2. 戦いの待ちは、物語の初めての時も新しい3曲(手下 FIRST CLASH / 中ボス TITAN'S MARCH / ボス FATEBREAKER)。**表の3章の「案A」は採らない**
3. 第10話の祭り = マーケットテーマで決まり
4. 声ありは、旅の絵の「音と色が奪われる場面」のお母さんの歌の一節だけ名指しで例外。ファイルは `audio/se-bq-trip.mp3` の1本だけ(出す場面は、旅の絵と、地図の「始まりを見る」の2か所。ハジメくん2)。ほかに声ありが入ったら落ちる検査を足す
5. 第2話の始まりなどで音を全部消す所は、故障に見えないよう小さい空気の音を残す
6. 組み込み → 検査 → ミハリくん55 → 見せて OK → マージ係。公開の印は切のまま。組み込む前に #11204 が main に入っている事(環境音も同じ出口を通る)

## 曲3つの組み込み
- 元: 枝 `chappy/beat-quest-handoff`(`--depth=1`)の `docs/progress/beat-quest-handoff/battle-bgm-1227/`。声なし(頭・真ん中・終わりを測った)
- `tools/art-sources/song-audio/<曲>/` へ元の音を残す / -14 LUFS・-1dBTP(圧縮しない)/ 終わりの約1秒が小さくなるので、拍に合わせてつなぎ目を作る(速さの見込み 150・136・183。自分の測りは 150・68(=136の半分)・122(=183の3分の2))/ `BGM_TRACKS` に id。後でモンヒロビートの曲にも同じ物を使う / `node tools/build.js`
- 曲を作った道具・アカウントの名前は、どこにも書かない

## 仕組みの場所
- 場面の曲: `39-beat-quest.jsx` の `BEAT_QUEST_BGM`・`beatQuestBattleBgmScene`・`beatQuestSetBgmScene`。決めている行は `80-screen-rhythm-quest.jsx` の `const bgmScene =`(体験版では、戦いの外はいつも `map`)。鳴らすのは `60-app.jsx` の `bgmKeyForState`。`'__silence_bgm__'` で曲を止める
- お話の曲: `data/assistants.js` の `BEAT_QUEST_STORY_BGM`・`BEAT_QUEST_STORY_MOOD`・`beatQuestStoryLines`。台本の行の `bgm` が優先
- 環境音: `Audio_.nvAmbient(名前)`(録音は `nv-amb-*.mp3`)。いまは第0章の行の `bq0Amb` だけで動く(`60-app.jsx` の `bq0AudioRoute`)。第1〜10話でも読むように広げる。止める時、`bq0Out`・`bq0Room` は即座・ほかは1.2秒で消える。Tone の部品を自分で持ち続けない(出口を作り直した後に鳴らなくなる・オキバくん7の #11200)
- 1回の音: 行の `bq0Se`。エンくんの台本が `joinBeat`・`joinGrass`・`joinClap` を使う(**名前だけ約束した。音はまだ付けていない**)。`joinBell`・`joinSteps` も約束した名前
- 案: 話の番号と場面 → 環境音・曲・1回の音の表を、新しいファイル1つに置く(台本の行は触らない)
- 動画: `tools/mode/beat-quest-song-video.js`(`--boss-in` でボスの登場から)。本物の音が入る

## いっしょに動いている人
- エンくん session_0113GBaBRauuLs5sWwNQTKhJ: 第1〜3話の仲間の流れ。全話に「1戦目と2戦目の間(mid)」が入り、ボスの前の行が戦いの直前へ移る。枝 `claude/beat-quest-nakama-enkun`
- アンナイくん: 第1話の戦いの順(1戦目 → 2戦目 → ハム戦 → 装備 → 仲間になる)。話の行と表の対応を見直す
- ビークエくん138 session_0113GBaChUuo1TpFtDGVrYqE: 戦いの入りの演出「音の波」と、倒した後のファンファーレ。`const bgmScene =` の行を先に直す。「すっと消す」口はまだ無く、`Audio_.fadeOutBGM` を使うよう返した
- ハジメくん2 session_0113GBaD4VCqGgEBNZrEhud8: 題の画面・旅の絵。曲は伝えた。#11204 が main に入ったら知らせる約束
