# モンヒロ画像制作ルール（リポジトリ側スキル）

このファイルは窓口（Claude）側がモンヒロの画像を扱うときの要点をまとめたものです。完全なパイプライン（生成の実測設定・透過処理ツール・品質検査ツール・キャラ参照DB）は Muse 側のカスタムスキル `monhero_image_generation`（`~/workspace/custom-skills/monhero_image_generation/`）が正本で、画像の生成・加工・検査は原則そちらで実施します。このファイルは、リポジトリ側で画像ファイルを差し替える・登録する際に守る規約だけを抜き出したものです。

## 表情と命名（リポジトリ規約が正本）

- 助手の表情は8種: normal / happy / wink / surprise / troubled / angry / crying / excited。寝顔は sleep として別管理。
- バスト絵・顔アイコン: `<prefix>_<表情>.PNG`（大文字PNG）。顔アイコンは `images/assistant/face/`、衣装別は `images/assistant/<衣装>/`（halloween / card-master / winter / twintail / hosei / sekiyuou）。
- 立ち絵: `images/assistant/stand-<衣装>/<prefix>_<表情>.png`（小文字png）。
- 全身絵: `images/assistant/fullbody/<名前>.png`（土台）と `images/assistant/fullbody/<名前>__<表情>.png`（アンダースコア2つ）。
- 顔アイコンは 256×256 統一。立ち絵の顔位置は `ASSISTANT_LIFE_STAND_FACE` 系パラメータで登録されるため、ポーズ・画角を変えたら顔位置の再登録が要る。

## キャラの正本

- キャラ設定は `monster-hero/data/assistants.js` と既存公式素材が正本。AIの推測で設定を変えない。
- みゅあの顔・耳の正本はハロウィンバスト絵 `images/assistant/halloween/myua_*.PNG`。耳は帽子ではなく2枚重なりの垂れ耳（仕様は Muse 側スキル参照）。

## ジャケット

- `monster-hero/images/song-art/<song-id>.jpg`、正方形（既存は512×512中心、新規は1170×1170）。曲名は正確に。文字が読めない小さいサムネイルは不合格。

## 差し替え時の注意

- 画像の `?v=` はファイルの sha256 先頭12桁（data 側に直書きされているものだけ更新）。
- asset-manifest.json は data ファイルのハッシュも含むので、画像差し替えと data 編集の後に再生成する。
- 生成物（compiled.js 等）は手で直さず build-and-check で作り直す。イラスト差し替えの前例は changelog のみ更新・告知なし。

## 縁を原本のままにする(2026-11-28 r1126-095 追記2・社長「新着替えでまた同じ現象。実装の仕方が悪い」)

- 透け方は原本の物を Lanczos で広げて使い、AI 拡大(`tools/image/upscale-anime/upscale.py`)は色だけ。
  原本の縁を削る・ぼかす・内側の色で塗り直す掃除はしない(「なめらかにする」「ぼかして馴染ませる」加工は縁にも中身にも入れない)。
  全身は `tools/assistant/life-fullbody-art.py` が `tools/assistant/art_edge.py` を通して作る(新しい服は `LEGACY_CLEAN` に足さない)。
  入れたら `node tools/assistant/art-edge-check.js`(原本と比べて白い縁取り・外の線の消え・ギザギザ・ぼやけが悪ければ落ちる。`run-checks.js --changed` が選ぶ)
- 道具の掃除が外の黒い線を肌色で塗って白い縁取りを作った前例: #8044(止め絵 `docs/progress/assistant-art/edge-fix-2026-11-28/`)

## チャッピーに絵を頼むプロンプト(2026-11-29 r1126-115 追記36 の追記3・社長「作ったやつの保存場所と保存後のクロードへの引き継ぎまでがセットだよ」「忘れないようなちゃんとルール化しといて」)

チャッピー(外部AI)に絵を作らせるプロンプトは、**次の3つを必ずそろえる**(1つでも欠けたら出さない)。書き方の手本(コミット先だけは前の main のまま。art/inbox に読み替える)は `docs/progress/event-xmas-2026/art-requests/PROMPTS-v2.md`・`NOVEL-BG-PROMPTS.md`。

1. **手本はリポジトリの GitHub リンクで書き、チャッピー自身に開いて見させる**(`https://github.com/aknkakykhk-maker/monhero/blob/main/<パス>`)。社長に添付させない。「開けなかったら、作り始めずにそう言う」を入れる
2. **できた絵は art/inbox へコミットさせる**(絵の受け取り専用の枝。2026-12-25 r1223-661 社長「専用の場所にする」): 「描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の art/inbox ブランチへ追加してコミット。main や、ほかのブランチへは入れない」・置き場所 `tools/art-sources/.../received/...`・ファイル名・「同じ名前があれば上書きせず _v2」・「この場所以外のファイルは、追加・変更・削除しない」・コミットメッセージ・「終わったら、コミットのリンクを見せる」・置けなかったときだけ ZIP
4. **切り抜いて使う絵(人物・影絵・アイコン)は、背景を透過した PNG で出させる**(背景画・ポスターは対象外。2026-12-01 社長「透過されてないけどへーき？つぎから透過させるプロンプトにしたほうがいいよ」)。「背景は透明(透過 PNG)。白や単色で塗らない」と書く。白い背景だと切り抜きで白い縁が残りやすい
3. **最後に、クロードへの引き継ぎ文を書かせる**: 「■クロードへの引き継ぎ」の節に、置き場所・コミットのリンク・お願い(どこに何として入れるか・台帳の行)を `---` で囲んで書き、リポジトリの置き場所へコミットさせる(下の「社長は貼るだけ」)

**社長は短い文を貼るだけ(r1223-602)**: 頼み文の中身はリポジトリに置き、社長に渡すのは「このリンクの○番を読んで、そのとおりに作って」という短い貼り付け文だけ(ファイルや長い文を渡さない)。できた絵も引き継ぎ文も、ぽっけがリポジトリの置き場所へコミットし、社長に貼り直してもらわない。窓口と担当が置き場所を見に行く。
頼みがいくつあっても、貼り付け文は1つにまとめる(r1223-603): 「1番から順番に・番号が変わるたびに手本を開き直す・1つの番号がOKになったら絵と引き継ぎ文をコミットして次へ」。

あわせて: 人物の顔が混ざった時は会話を分ける(r1223-603)。関係のある人物(親子・祖父と孫など)は、並べてすぐ分かる顔立ちにする(r1126-115 追記36 の追記2)。
検査: `node tools/art/chappy-prompt-check.js`(docs/progress の頼み文で3つが欠けたら NG。決まりより前の資料は `tools/art/chappy-prompt-old.json` で見逃す。コミット先が main のままの前の頼み文は、`chappy-prompt-main-old.json` の本数までだけ見逃す)。`run-checks.js --changed` が docs/progress の .md を変えたときに選ぶ。
