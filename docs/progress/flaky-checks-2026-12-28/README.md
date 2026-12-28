# 揺れる検査の直し(途中の引き継ぎ・2026-12-28)

使用枠が残り少ないため、窓口の合図で止めた。枝は `claude/okiba9-flaky-1`(PR はまだ作っていない)。

## 数えた表

[`first-try-red.txt`](first-try-red.txt) … 12-28 04:28〜20:41 の PR の CI 59回分。「1回目が赤・1本で回し直すと緑」の検査 44本・のべ94回と、その落ち方。

## 束1(10本・直し済み・この枝に入っている)

| 検査 | 落ちていた理由 | 直し方 |
| --- | --- | --- |
| beat-quest-fx-off | 技の場面が出るまで、遅い台で7秒近くかかる(上限6秒) | 場面の始まりから終わりまで見張る |
| beat-quest-se-hold | 音の先読みが済む前に技を当てていた・場面が始まる前に次の番へ進んでいた | 先読みと場面の始まりを待つ |
| beat-quest-se-audible | 代わりの2本が届く前に戦いへ入る・口が開く途中を測る | 届くまで・動かなくなるまで待つ。画面ごと止まった分は遅れに数えない |
| beat-quest-battle-loud | ボタンが出る前に押す・口が動く途中を測る | 出てから押す・動かなくなった所を読む |
| news-board | 検査が4日進めるので、次の日のログインボーナスの窓が約20秒後に重なる | その日の分まで受け取った人にしておく |
| dex-tech-pick | なめらかに送る途中を測る | 送り終わるまで待つ |
| rhythm-song-art-zoom | 最初の曲を選び終える前に「押す前の曲」を控える | 選ばれるまで待つ |
| outlet-dead-launch | 共通の部品 first-tap と検査が、1回目のタップを取り合う | `byHand()` で自分で押す |
| title-first-tap-sound | 曲の読み直しが6秒・16秒に収まらない・代わりの HOME の曲を頼んだ曲と取り違える | 頼んだ曲そのものが鳴るまで待つ |
| asset-storage --part hold | 前の回の短い待つ長さ(1.2秒)が残り、前の曲が HOME の曲に替わる | 前の曲を鳴らす前に戻す |

確かめた事:

- CPU を絞った台(1コアの20〜60%)で、直した10本はどれも通った
- 同じ絞り方で前の版が落ちたのは、fx-off・se-hold・se-audible・news-board・song-art-zoom・title-first-tap-sound。asset-storage は、曲の読みを1.5秒遅らせると前の版だけが CI と同じ行で落ちた
- outlet-dead-launch は、前の版は別の行(⑥)で落ち、CI と同じ「60秒待って落ちる」は直す途中の版で再現して原因を見つけた
- **battle-loud と dex-tech-pick は、前の版が落ちる所を手元で再現できていない**
- わざと壊したゲームで、10本とも赤になる(12通り)

残っている心配:

- 最後の一括の回し(`--changed`)で、dex-tech-pick と dex-tech-foe が1回目だけ赤。落ちた行を残せておらず、あとから十数回回しても出ない。**原因は分かっていない**。一覧が出るのを待つ上限は15秒 → 60秒にした(この直しの後は dex-tech-pick だけを3回回した。一括は回していない)
- se-hold は、登場の幕の1つ目の音(k-sound-2)を、先読みが済む前に鳴った分だけ数えない形にした。下の「本体の話」とつながる。ミハリに見てもらう所

次にする事: 最新の main を取り込む → `run-checks.js --changed` → ミハリに「緩めていないか」を見てもらう → `ctx.js ci-turn push` → マージ係へ。

## 本体の話(検査では直していない。ビートクエストの担当へ)

- ボスの登場の幕は `k-sound-2` から鳴るが、地図で先に読む一覧 `BEAT_QUEST_SE_BOSS_IN` に入っていない。遅い台・細い回線では、この音が遅れるか抜ける
- 戦いを閉じた時に読んでいる途中だった音は、手放した後に届いて残るように見える(1本ほど・次に閉じる時には消えるはず)。コードを読んだ見立てで、まだ確かめていない

## 束2(まだ): CI で SKIP を赤にする(`tools/run-checks.js`)

部品(canvas・react・playwright)が入らない台では、検査が SKIP になり、そのまま緑に数えられる。
見つけた台は #11245(束133・1/8〜8/8 のうち8番)。SKIP になった6本(main での回し直しは、していない):

- `image/art-source-fidelity-check.js`
- `image/dye-v2-check.js`
- `monster/kenshi-mocchi-check.js`
- `masu/enhance-point-total-check.js`
- `masu/rebirth-check.js`
- `battle/damage-parity-check.js`

直す所は、並べて回す側・1本ずつ回す側の2か所の集計(`allBad` を作る行が `SKIP` を除いている)。CI かどうかは環境変数 `CI` で見分ける。
検査が自分で `SKIP:` と書いて終わる形(終わりのコード0)も緑に数えられるので、一緒に見る。

ポートの重なりは #11281 で直し済みなので、ここではしない。

## 束3(まだ)

- 3回: beat-quest-audio-fail・beat-quest-battle-bgm-loop
- 2回以下: `first-try-red.txt` の下の方。beat-quest-outlet-retry・first-song-early・starter-flow・gear-board から
- マージ係から: turned-same --part a が、ボタンが出る前に探して落ちる
- マージ係から: `run-checks.js` の「変えた部品から検査を選ぶ表」に、ほかにも漏れが無いか
- teach-later・ep1-flow・arm-hold は #11279 で直し済み。触らない

## 遅い台の作り方

cgroup の `cpu.cfs_quota_us` で、検査1本とそのブラウザをまとめて絞る(`cpu.cfs_period_us` 50000 に対して 20000 なら1コアの40%)。空回しを足すだけでは遅くならなかった。
わざと壊す時は、`fs.readFileSync`・`createReadStream` を差し替える部品を `NODE_OPTIONS` で読ませ、`game-system.compiled.js` だけ壊した写しを配る。
