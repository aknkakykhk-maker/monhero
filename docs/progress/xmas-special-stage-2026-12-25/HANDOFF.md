# 引き継ぎメモ: クリスマス特別編の演出の直し(2026-12-25)

仕事の表の番号 108(r1223-578)。枝 `claude/xmas-special-stage-1225`。**PR はまだ作っていない。** ①は全14編とも済み。
次の会話は CLAUDE.md → AGENTS.md → `ui-rules` スキル → このメモ → [README.md](README.md) の順に読む。

## 次にする事

1. 社長の OK(朝・窓口から)を待つ。直しが来たら下の表を直す
2. OK が出たら `node tools/merge-main.js` → 検査 → ミハリくん17(session_0113GBaBwE7hVL3dWg4oXJdn)へ「読み進みと報酬の保存に変わりが無いか」→ PR を作り `node tools/ctx.js ci-turn push` → マージ係(session_0113GBaEzqzjkcWnz7gTdYCx)へ。題に結末を書かない
3. 音(②音の共通の決め・③場面の曲)は、社長が曲を選んだ後。聴き比べは枝 `claude/xmas-bgm-compare-1225`、担当オトアワセくん(session_0113GBaBYfK3wGS5jzv2TNr2)。注意: 第12話の案2は読む速さで盛り上がりがずれる / 第8話の入りは278と290で資料が分かれる(動画は290)/「天翔る翼」は歌入りの疑い / 効果音が1段落遅い5つ(見直しの README-2 の共19)
4. 足りない絵(博士の表情・第5話の雪の街・変身したイブリースとアーク)は、窓口が社長に聞く

## 直す所(`monster-hero/src/parts/79-xmas-special.jsx`)

| 直したい物 | 表 |
| --- | --- |
| 人の大きさ・目の高さ | `xmasStandFit`(`tools/xmas-special-fit.py` が書き出す)・`xmasStandEye` |
| モンスター・うさぎの大きさと所 | `xmasGuestFit`・`xmasRabbitFit`・`xmasGrownFit` |
| 人の並び・同時に出す人数 | `xmasLanes`・`xmasCap` |
| せりふの無い出入り | `xmasStagePlan` |
| 抱く・肩に乗る | `xmasHeld` |
| 1場面だけの例外(理由を書く) | `xmasSpots` |
| 背景・時刻・明るさ | `xmasBackdrop`・`xmasNightTone` |
| 声だけにする段落 | `xmasOffscreenSpeaker` |
| 表情 | `xmasSpecialExpressions`(`tools/expr.json` に足して `expr.js` を回すと一覧も出る) |

## 道具(`tools/`・作業用の置き場にまとめて写して使う)

- `shots.js <幅> <高さ> <出力> 4-230,8-262 [古い jsx]` … ビルドせずに今の jsx を差し込んで撮る(約10秒)
- `measure.js <幅> <高さ> 1,2,3` … 全段落で、大きさ・目の位置・絵の欠けを測る(4つに分けて同時に回すと約1分)。「話者の明るさ」の NG は、声だけの段落なので正しい
- `flow.js 1,2 [list]` … 顔ぶれが変わる段落 / `cast.js`・`comp.py` … 前後の動画 / `pair.py` … 前後の写真

まだ: 実機・WebKit。
