# 引き継ぎメモ: バトル部 事件簿の効果音の質(2026-11-29 夜・2026-11-30 朝に書き足し)

次の会話は、CLAUDE.md → `docs/depts/battle.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。
受け持ちは**効果音の質だけ**(曲と環境音は別の会話 session_0113GBaCZs25ba2VZaTPdb7z)。

## 済んだ(公開済み)

- #8331 環境音の層・到着の曲(いまは曲と環境音の会話の受け持ち)
- #8336 扉を叩く・ぶつかる・殴る・倒れる・閉まる・足音・扉を重く / #8339 柱時計の鐘を予告編と同じ式 / #8341 叩く音を4つに分けて1打ごとに変える
- #8348 OpenGameArt の CC0 の録音9つ(出どころ `tools/art-sources/se-library/opengameart/README.md`)
- その次の PR(枝 `battle/xmas-novel-se-audit`): 手がかり・推理の正解とはずれ・場面の出入り・調書の判・きしみ・鍵・紙の音を素材庫へ
- #8380 柱時計の鐘・振り子・ねじを低く重く不気味に(131Hz の暗い鐘・ねじ clockWind)
- #8412 振り子を CC0 の柱時計の録音(bart「Ticking Clock」)から(`xmasNovelClockPlay`・時計の音の口と環境音の時計の層の口へ流す。音量の経路は変えていない)
- #8413 時計をずっと鳴らすのをやめ、時計に意味がある所だけ(`xmasNovelClockAt`・一覧 `docs/progress/event-xmas-2026/CLOCK-SCENES.md`・検査 `tools/novel/xmas-novel-clock-scenes.js`)
- 全部の一覧と前後の音・数字: `docs/progress/event-xmas-2026/se-quality/README.md`(一覧の「まだ」の行が残り)

## 残り(一覧の「まだ」)

1. 帯の音でまだ前の合成(14-audio.jsx の `fgSe.nv*`)の物: 小さなガラス(カシャ・nvGlass)・吹きこむ風(nvGust)・吹雪とガラス・暖炉(nvFire)・駆ける足音(nvRun)・悲鳴の手前の息(nvGasp)・オルゴール(nvMusicBox)・ねじ(winding)・拍手(clap)・不穏な一音(nvDread・手紙)
   - 作り方: 素材庫 `tools/art-sources/se-library/se-synth.js` に合成を足すか、録音(`tools/audio/se-library.json` に足して `python3 -I tools/audio/se-library-build.py --only <id>`)。写し直しは `node tools/novel/xmas-novel-se-check.js --write`、〔音:〕の名前は `tools/novel/xmas-novel-build.js` の `SOUND_MARKS`(足さないと検査 ② が止める)
   - 帯の音の表は `79-screen-xmas-novel.jsx` の `XMAS_NOVEL_SE_SEQ`(`'L.名前'`/`'F.名前'`/`'F.名前*'` で1打ごとに替える `XMAS_NOVEL_SE_ROTATE`)、直接の音は `XMAS_NOVEL_SE_LIB_DIRECT`
2. 画面のボタンの音(読む画面の上の段・メニュー)はゲーム全体のボタンの音のまま。事件簿だけ替えるかは窓口へ
3. 足音の録音は CC-BY(https://opengameart.org/content/footsteps-on-different-surfaces)ならある。使うならクレジットの置き場所を窓口へ
4. kenney.nl はサイトが自動の取り出しを断った(403)。ブラウザのふりをする取り方は止められた(するべきでない)

## はまった所

- 耳で聞けないので、長さ・250Hz より下の量・音の重心・頭の数を数えて選んだ。測る道具の作り方は README の「数字で比べる」
- Tone.js は cdnjs から読めない。`npm pack tone@14.8.49` を一時置き場に取り、page.route で差し替えるとゲームでも鳴らせる
- 更新履歴の並びの検査(changelog-order-check)の「21か所で逆転」は main のままの既存の NG
- 更新履歴は #8331 の項目「『モンヒロ事件簿』の音の雰囲気が深くなりました」に1行ずつ足している(窓口の文の確認はまだ)
