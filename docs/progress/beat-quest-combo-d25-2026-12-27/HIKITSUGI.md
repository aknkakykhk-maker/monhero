# 引き継ぎ(ガッタイくん → 次の会話)2026-12-27

- 枝 `claude/beat-quest-combo-d25-20261227`。d25 は窓口(session_0113GBaCCe57vnmvsZ6f3TFr)が見て、直しはひじだけ → ガッタイくん2が直した。**朝に窓口が社長に見せる**。社長の OK まで PR・main・公開の印に触らない
- 先に読む物: このフォルダの `README.md`(流れ・部品の使い方・撮り方・重さ・確かめていない事)
- d25 に直しが来たら: `39-beat-quest-combo-s-d25.jsx` を直す → `render.cjs d25 --live --wide --times …` で6秒で見る → `node tools/build.js`(約80秒)→ `render.cjs d25 --wide` と `--portrait` を同時に(約30秒)→ 5倍の写真
- 合格したら次の組へ1組ずつ: d52 → d45 → d59 → d53(材料は枝 `claude/codex-bq-combo-prep-4-20261226`、直す所の表はその README)。d52・d59・d53 は、ここの人魚の体がそのまま使える
- `render.cjs` の `--live` は d25 だけに書いてある。次の組は、差しこむファイルの名前と `d25:` の所を、その番号に広げる
- 体験版4組の20コマは `render.cjs d01 --wide --sheet 20 --from 2300 --to 9200`(d02 は 1430〜8240・d05 は 3200〜8620・t01 は 2000〜7500)
- Chromium は `/opt/pw-browsers/chromium`。日本語の字は `apt-get update && apt-get install -y fonts-noto-cjk`(入れないと字が細くなる)
- やって駄目だった事: 光の皮(`lit`)を味方にかけると、ふちがぼける → 味方は `im` のまま / 敵を大きく回すと、逆立ちが手に見える → 傾きは1ラジアンまで / ガラスの板 `P.ball` は氷の絵と合わない / 顔の前を通る腕 → 手は顔の外を通す
- 技の名前を、表(`39-beat-quest-combo.jsx`)と parts.json のほかのコードに書くと `beat-quest-combo-check.js` が落ちる(コメントも)
