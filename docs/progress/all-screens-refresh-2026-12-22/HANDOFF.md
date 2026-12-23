# 続きのメモ(イッシンくん・2026-12-22 → 12/23 更新)

**#10583 は main に入った**(a8d66f8f・2026-12-23 10:28・印は切)。まとめの枝 `claude/all-screens-refresh-20261222` は終わり。続きは最新の main から新しい枝で進める。

## 入れた物(順番どおり。1組ごとに検査を通してから次へ)
| 組 | 入れた版 | 検査 |
| --- | --- | --- |
| A組・E組・設定の頭の絵・品物の絵61枚・C組・B組 | cd020eec まで | 486本中485本 OK(残り1本は main でも落ちる assistant-life-home-layout-check) |
| もらう演出(オイワイくん → 交代して オイワイくん2) | 400d25a6 | 475本 全部OK |
| 設定まわり(シツライくん) | ebd4d9b6 | 477本中476本 OK。残り1本は直した(買えた時の札を `rewardFxBought` へ) |
| 神殿(ギシキくん。魂格オーラと儀式の音まで) | 046cf4e4(6d10e961 は間違いがあるので使わない) | 478本 全部OK |

## そのあとに入れた物
カード(8a33988f)・パック(6254840b)・助手ライフ(aa93f31c → 助手を押した時の反応 5f1eb4cf)・もらう演出の最後の版(9c3840ed)・神殿の強化の音(4033e29c)・最後の版の音43本(`claude/ex-se-samples` e20eaa85)・#10483 の入った main

## まとめの PR(#10583・main に入った)
- 検査: CI 全部緑(d9ab96fa)・ミハリ2 OK(印は切のまま入れる場合)。**印を入れる PR は、マージの前にもう1度ミハリに見せる**
- 起動(CPU 4倍遅く・20Mbps・3回の中央値。main 8f0f6b8b → b8a575dd): 初めて 23.4 → 24.6秒 / 2回目 5.0 → 5.3秒
- 最後の回で落ちた検査の本当の原因(どれも「揺れ」ではなかった)
  - `assistant-life-browser-check`: 検査が組を作る時に相手のいない助手を消し、60秒ごとの見直しで組が作り直されていた → `solo` へ移す
  - `ghost-browser-check`: ゲームの文が「のこり」→「残り」に変わったのに、切らない側と検査が前のまま
  - `sorashido-copy-predict-browser-check`: ガッツが足りず1枚も置けないのに「緊急回復」を押していなかった
  - `rhythm-options-refresh-check`: 設定の題名が変わり、棚の表(`42-refresh-f-options.jsx` の `RBTO_SHELVES`)が前の題名のままだった

## 次の PR に入れる物
担当には、main を取り込んで検査を通した先端を**窓口へ**知らせるよう頼んである(12/23)。下の先端は、頼んだ時に分かっていた物。
| 物 | 担当・枝 | 先端 |
| --- | --- | --- |
| 立ち絵の真ん中(助手ライフ)。**印を入れる前に必ず main へ** | ヘヤくん2 `claude/refresh-life-art-axis-1223` | ba6cd025 |
| カードの戦い方の画面・対戦の音(写真の確認と VS の作り直し中) | タクジョウくん2 `claude/card-refresh-takujo-20261222` | 0a4e83a9 |
| 戦術カードの絵(パックの枝にも同じ物) | フダエくん `claude/card-tactic-art-20261222` | 496103d3 |
| パック(見た目2つは社長の OK 待ち) | パックくん `claude/card-pack-refresh-20261222` | 25d3aec5 |
| もらう演出 | オイワイくん3 `claude/reward-fx-20261222` | f27f7f61 |
| 神殿 | ギシキくん2 `claude/temple-refresh-d-20261222` | 4e2e08cf |
| ビートの抽選と数え下げの音 / ビートの検査の直し | キョクメンくん `claude/beat-room-sounds-20261222` / `claude/beat-check-fixes-20261223` | 82859b7c / 41dfb3bf |
| 総点検の直し(割り振りは窓口) | `claude/overall-check-20261222` | 399796fe |
| 画面の直し(**本人が別の PR を出す**) | ナフダくん `claude/refresh-fix-run-20261223` | f6fe3ca5 |

印を入れる時の表と検査: [`docs/progress/big-update-release/README.md`](../big-update-release/README.md)・`tools/boot/big-update-release-check.js`(印を1つだけ入れると落ちる)

立ち絵のそろえ方(#10551・#10581): ① `DyedMonsterImage` か `MonsterArtFrame` ② 素の img は `style={monsterArtStyle(src, 今のstyle, className)}` ③ 反転は `--mh-art-flip:-1`、下合わせは `--mh-art-py:100%` ④ オーラと影は枠の真ん中

まとめ役が次の PR でやる物:
- マーケット入口の「MFバトルカード」の板
- `body:has` を、部品の側に目印を付ける書き方へ替える(窓口。見た目は変えない)。`69-home-refresh.jsx` の2行(裏クイックの札)と、`77-screen-rhythm-multi.jsx` の `body:has([data-rhythm-mode-select])` の十数行
- 催しのボスと助手の吹き出し(シクミくん2の頼み): **見た(12/23 0:56)。** 長い台詞の時の写真で、320×568・375×667・390×664 は、ボスも帯も吹き出しに隠れていない(320 は耳のすぐ上まで来る)。横568×320 はボスが画面に出ていない(わざとかは未確認)。残り: 320×568 の長い台詞の時、「隠す」と会話のボタンが「モンヒロ事件簿」の札の上に乗る → 直すかを新しいホームの担当と決める

**ボタンの音 `claude/ui-se-release` は次の PR にも入れない**。印を入れる時に、別の PR で一緒に出す(窓口の決め。`docs/progress/handoff/dev-home-refresh-2026-12-22.md` の「公開する時」)。

毎回ぶつかるのは `42-refresh-stone.jsx` の `tag.textContent = (…)` の1行だけ。全部の組の `refresh…Css()` を残す。
検査は `node tools/run-checks.js --changed --base <直前に検査が通った版>` で、変わった分だけ回せる。ただし `29-rhythm-screens.jsx` の題名を変えても `ui/rhythm-options-refresh-check.js` は選ばれなかった(CI で見つかった)。ビートの設定に触れたら手で足す。
CI へは `node tools/ctx.js ci-turn push` で出す。窓口とマージ係の指示が行き違うことがあるので、出す直前に知らせを読み直す。

## 印を入れるまでに
1. 上の表の物を main に入れる(印は切のまま)
2. 重さ(iPhone 実機を含む)と、残っている重い決まり(`… *`・`:has()`)を見直す。印を入れる前まで
3. マーケット入口に「MFバトルカード」の板(スミズミくんの枝が main に入ってから)
4. クラシックの戦いの最中(セイトンくんのタクティクスの形が決まってから)
5. M/B管理から開いた「マスモンの画面」の石の混ざり(ミガキくんの data-msx-wood の案)・帰還の窓の枠・種族ごとの超越の実の描き分け

## 重さを元へ戻す計画(窓口の決め・2026-12-22)
印が切のままでも、新しい画面の分のプログラムは全員に配られる(圧縮した大きさで 4.20 → 4.43MB・+0.23MB)。印を入れて落ち着くまでは、すぐ戻せるように前の画面の部品を残す。落ち着いたら、`homeRefreshOn()` の切の側(前の画面の部品・前の見た目の決まり・使わなくなった絵)を組ごとに消し、最後に印の分かれ道も外す。消し終わった時の大きさが、この PR の前(圧縮 4.20MB)以下になっていることを確かめて終わりにする。

## 時々落ちる検査(1本で回すと通る)
- `card/card-battle-browser-check.js` の⑲「まとめ」。main だけで回して比べてはいない
- `boot/home-screen-guide-check.js`・`ui/home-refresh-layout-check.js`・`browser/feature-check.js`(混んだ時)
