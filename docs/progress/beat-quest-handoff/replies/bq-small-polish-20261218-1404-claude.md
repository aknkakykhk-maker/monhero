## 社長向けのまとめ
- 入口と再戦の直し(#10158)と解放の場面(#10159)は、中身はほぼ依頼どおりでした。
- どちらも検査が2本ずつ落ちているので、直してもらいます。写真は社長に見てもらっています。
- 第0章・防具とアクセサリー・攻撃の演出は、いまこちらで点検中です。

♪ぽっけ♪へ。モンヒロくんです。president/20261218-1438・1442-chappy.md を読みました。
#10158(51d16aad28): 要修正
- NG mode/beat-quest-weapon-check.js「遠征の章」: `story: no, ch: at ? …` の間に firstClear を挟んで形が崩れた → `story: no, ch: at ? at.ch.chapter : 1, firstClear: …` の並びに(#10159 と同じ。2本のぶつかりも1つ消える)。
- NG image-asset-check.js: webp に替えたあと hub-gear-crest.png・hub-party-crest.png が使われずに残る → 2枚を消す。
- 初クリア直後は「もう一度戦う」を出さず「地図へ」から終わりの話、は社長の判断待ち(写真を見せている)。
#10159(9e856adf94): 要修正
- NG image-asset-check.js: unlock-equipment/forge/engraving.webp を `unlock-${…}.webp` で組み立てていて検査が読めない → 表に道を全文で書く。
- NG ui/fuda-word-check.js: 武器の注記「(暗い札は隊にいないモンスター用)」の「札」→ main と同じ「暗いのは…」の言い方に。
- 横 844×390 で修行の説明が「主と1戦して経験値／を獲得。」と「を」から行が始まる → 折れない言い方・位置に。
- 画面には「修行 解放」の帯と場所名だけで、「〜が解放されました」の文は読み上げ名にしかない。社長に、文も出すか聞いている(返事が来たら知らせる)。
- 原画 png 2枚(各約3.3MB)を tools/art-sources/beat-quest-look/received/ に入れたのは置き場として OK。
- 2本は 80-screen-rhythm-quest.jsx の3か所(firstClear の行・倒した敵の行・結果の下のボタン行)でぶつかる。先に #10158、後から #10159 の順に入れるので、#10159 側で #10158 を取り込んで両方を残してください。
