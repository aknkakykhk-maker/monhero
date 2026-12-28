# 事件簿の真エンドED「Kanon」に、映画の終わりのようなツール名のクレジットを足す

社長の頼み(2026-12-28): 「スタッフロールをうまいことそれっぽくできない? それっぽいツール名称をぶち込むみたいな」。
感じは「本物っぽい架空の英語名」に決まりました。**見せ方・配置・時間割りは全部おまかせします。** 下は案です。途中で聞かずに、最後まで作ってください。

## いまの物

- EDはもう公開中です。土台は **main に入っている `monster-hero/novel-ed/`**(timeline.json・film.js・player.js・player.css・letters/ ほか)。前の枝の `game/` ではなく、こちらを直してください
- ゲームからの呼び出しは `monster-hero/src/parts/79-xmas-novel-ed.jsx`。検査は `tools/novel/xmas-novel-ed-check.js` と `tools/novel/xmas-novel-ed-browser-check.js`
- 今は、夜空と時計を背景に21人の名前だけがぽつぽつ流れ、間が空いて見えます

## したいこと

- 21人の名前と「主題歌・劇中の曲・舞台」は、そのまま残す(名前に役割は付けない。社長の前の決め)
- 空いている夜空の所へ、映画の終わりのように **左に担当・右にツール名の2列**を、名前より小さめの字でびっしり流す。下から上へ、名前と同じ流れで、ひと続きのロールに見えるように
- ところどころに区切りの見出し(VISUAL / SOUND / STORY / SAVE DATA など)を入れて、まとまりを作る
- 名場面・決め台詞・振り返り・「……ただいま」・題字の時間には出さない。見せ場は今のまま
- 歌詞・名前・台詞・ボタンに重ねない。縦390の幅で2列が窮屈なら、縦だけ「担当の下にツール名」の2段でもよい。スマホで読める字の大きさにする

## ツール名の案(足す・替える・並べるは自由)

全部で30〜50行くらいが目安。読み終えた人だけが気づく言葉(十三番目の鐘・オルゴール・鏡の間・屋根裏・電話線・雪の足跡・呪いのセーブデータなど)を、真面目な英語の道具の名前にする。

| 担当 | ツール名 |
| --- | --- |
| Scenario Engine | THIRTEENTH BELL ENGINE |
| Alibi Simulation | CLOSED CIRCLE SOLVER |
| Route Mapping | ROUTE WEAVER 13 |
| Character Rendering | MONHERO TOON RENDERER |
| Lighting | CANDLELIGHT GI |
| Snow Simulation | SPUR SNOWFIELD SYSTEM |
| Mirror Effects | MIRROR HALL REFLECTOR |
| Sound System | MUSIC BOX AUDIO |
| Bell Reverb | BELL TOWER REVERB |
| Save Data Recovery | CURSED SAVE RESTORER |

- **実在するソフト・会社・人の名前、商標、ロゴは使わない**(使っていない物を載せるとうそになるため)。作った名前は、同じ名前の有名な製品が無いかを確かめる
- 曲や絵を作った道具・アカウントの名前、個人の名前、AIの名前も書かない
- 英語のつづりを確かめる

## 守ること

- 直してよいのは `monster-hero/novel-ed/` の timeline.json・film.js・letters/(英字が足りなければ、同じ書体から足す)と、上の検査2つ(足す分だけ。緩めない・消さない)。player.js・player.css・ゲーム本体・保存・台本・曲・絵は変えない
- 曲との合わせ方(頭の約2秒の飛ばしを含む)、2人の探偵の分岐、「飛ばす」、完走の後の戻りは今のまま
- 演奏時間5分11.88秒は変えない。重くしない(字は毎コマ作り直さず、描いた物を使い回す)
- 素材の合計は今の約22MBから、増えても1MB以内

## 納品

この枝 `claude/codex-kanon-credits-20261228` へコミットして、必ず push してください。main へは入れない・PRは作らない。

置き場所 `docs/progress/kanon-ed-credits-2026-12-28/`
1. `STATUS.md` … 入口。何を足したか・確かめた事・確かめていない事
2. 音つきの全編の試写2本: 横(あつ)・縦(ソラシド)。各80MBまで
3. `frames-landscape.webp`・`frames-portrait.webp` … クレジットが流れている所のコマ
4. `CREDITS.md` … 流す行の全部の一覧(担当・ツール名・元にした場面)
5. `HANDOFF.md` … 窓口への引き継ぎ(変えたファイルの一覧・検査の結果)

確かめる大きさ: 横 844×390・568×320、縦 390×844・390×664・320×568。
