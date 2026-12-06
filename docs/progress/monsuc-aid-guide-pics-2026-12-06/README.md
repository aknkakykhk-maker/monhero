# モンサク: 助手の「特別な力の使い方」の絵を今の画面で撮り直す(2026-12-06・台帳 r1206-027)

社長「そもそも画面古い？たぶんみゅあききも古いんじゃないこれ？」「(あつも)みゅあ・ききと同じ形に」。開発部 クラフトくん。

## 撮り直した絵(助手を選ぶ画面の詳細ページ・ヘルプ「助手ごとの特別な力」の両方)

| 助手 | 使う画面 | カットイン |
| --- | --- | --- |
| みゅあ | `images/guide/monsuc-aid-mua-use-v3.jpg`(声援の判子の札) | `monsuc-aid-mua-cut-v3.jpg` |
| きき | `monsuc-aid-kiki-use-v3.jpg`(入魂の判子の札) | `monsuc-aid-kiki-cut-v3.jpg` |
| あつ | `monsuc-aid-atsu-use-v3.jpg`(能力を選ぶ窓) | `monsuc-aid-atsu-cut-v3.jpg`(新しく足した2枚目) |

- 前の絵(`monsuc-b3-mua-btn2` など5枚)は消した。特別な力を持つ助手はこの3人だけ(芯の AX3)
- 幅390の見た目を2倍の細かさで JPEG(quality 80・mozjpeg)。助手の見た目の試し(aidlook)は切った絵 = 公開中の見た目。呼び名は「ブリーダーさん」

## 撮り直し方

```
node tools/build.js
node tools/success/monsuc-aid-guide-shoot.js --check   # 今の絵と見比べるだけ。大きく違えば「撮り直しどき」
node tools/success/monsuc-aid-guide-shoot.js           # 撮り直す(v<N+1> で書き、start.jsx と help.js の参照を替え、古い絵を消す)
node tools/build.js && node tools/image-asset-check.js
```

- ヘルプの絵にはキャッシュキーが付かないので、撮るたびに名前の v を上げる(道具がする)
- `help-guide-check.js` ⑥: 6枚がそろっているかを見張り、撮ったあとに写る部品(56-monsuc-aidx / atsuarr / aidlook)が変わったら「知らせ」を出す(NG にはしない)。指紋は `tools/success/monsuc-aid-guide-shots.json`
- 見比べの線: 撮るたびの揺れは みゅあのカットインだけ 10 前後、ほかは 0〜1。前の絵との違いは 12〜29 だった
