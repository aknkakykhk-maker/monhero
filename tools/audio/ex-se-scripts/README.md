# 音の撮影・測定の台本(控え)

オンガクくんが 2026-12-22〜23 に使った物。道は `/tmp/claude-0/…/scratchpad` のままなので、使う時に置き場所を直す。

- `cmpvid.py`・`secmp.py` … 前→後の動画を作る(前後の音量をそろえ、BGM を重ねる)/ `vwh.py` … どこで鳴るかの動画
- `meas.py`・`weak.py`・`audit.py` … 大きさ・山・余韻・帯域を測る
- `lat.js` … 鳴らす指示から音が出るまでの遅れと、連打の抜けを、出口の波形で測る
- `recD.js`(カードの対戦)・`recL.js`(助手ライフ)・`recDg.js`(ダンジョン)・`recTc.js`(タクティクスで倒れる)・`recM.js`(マルチ)・`recR.js`(ランクアップ)… 本物の画面を動かして録り、鳴った音の時刻を記録する
- `voice-rec.js`・`voice-init.js`・`voice-fan.js`・`voice-vid.py` … 結果の声(ロボットの本物の演奏・音の録り込み・動画)
