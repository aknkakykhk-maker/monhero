#!/usr/bin/env node
// 新しい見た目(全画面の一新 F組・公開の印は切)でも、マルチの曲選び・結果の画面が切れないか(2026-12-22)。
//
//   node tools/ui/rhythm-multi-refresh-result-check.js       (SHOT_DIR=<フォルダ> で止め絵も撮る)
//
// 見る事は rhythm-multi-assist-result-check.js とまったく同じ(助手を4人呼んで1曲終え、MVP の枠・あいさつの列・友情Lv の行・
// いちばん長い曲名と「連続」が切れない事を、7つの大きさ・向きで測る)。違うのは、手元の切り替えで新しい見た目にして開く所だけ。
// 【なぜ要るか】2026-12-22 窓口「みんなの結果(横)で、いちばん下の「経験値」の行が下の帯に切れている。同じ検査を新しい見た目でも通す」。
//   新しい見た目を公開したら、元の検査がそのまま新しい見た目を見るので、このファイルは消してよい
// run-checks-timeout: 420
process.env.REFRESH_LOOK = '1';
require('./rhythm-multi-assist-result-check.js');
