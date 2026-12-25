# 技の絵356枚のパネルを、同じうすい灰色にそろえる(r1223-807・r1223-800 の続き)

道具: [`tools/success/skill-icon-panel/panel.py`](../../../../tools/success/skill-icon-panel/panel.py)(そろえる前の絵はコミット 435d1ba96)。見張り: `node tools/success/build-skill-icons.js --check`

- パネル: 赤・水色・紫・青・緑・黄・黄緑 → 灰色の1枚(もとから灰色だった絵72枚の真ん中の値)。ふち・下の厚みは356枚で画素まで同じ
  - `kenshimocchi_o01` など剣士モッチーの一部だけ、下のふちがうすい灰色だった。いちばん多い「下が濃い灰色」にそろえた
- 右下の数字: 19枚から消した。2枚(sk-0742・sk-0785)は同じ絵柄の数字なしを写し、17枚は線を描き足した
- うすい絵: 35枚を、ほかの絵と同じ濃さに
- 左下の粗い隅: 頼まれた5枚と、並べて気になった物を描き直した
- 影絵(`MsxSkillArt` の svg)のパネルも同じ光り方・ふちに

写真: `1-zukan-mae-ato.jpg`(図鑑・零〜遠)/ `2-zenbu-mae.jpg`・`2-zenbu-ato.jpg`(356枚)/ `3-iro-goto.jpg`(色ごと3枚・4倍)/ `4-muzukashii-1.jpg`・`-2.jpg`(むずかしかった物・4倍)/ `5-waza-erabi-kagee.jpg`(技選びの行と影絵を並べた見本)/ `6-waza-hyou.jpg`(育成の技の表)

描き足した所は元の絵が無いので想像で補っている。4倍で見ると平らに見える物: sk-0744・sk-0787・kuromy_o18(右下)、sk-0050・pandora_o26・sk-0048(左下)、sk-0083(下)
