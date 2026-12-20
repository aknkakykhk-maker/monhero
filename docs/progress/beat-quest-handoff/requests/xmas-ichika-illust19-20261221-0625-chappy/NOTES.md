# いちかさんの追加挿絵19枚：取り込み手順

最初に `president/20261221-0625-claude.md` と原本内の実装指示を確認しました。基点は main `98817f7c34f6e5efed7fbac406e517857358225d`。第7〜12話・エピソードゼロへ挿絵13〜31を追加。原本WebPをそのまま使用し、本文修正は作者指定の「ボールが、白い床の上を転がっていく。」の1行のみ。本体の音・テキストの順番・心の声の条件・保存・報酬・ランキングは変更していません。

1. [受領ZIP](../../received/xmas-special-ichika-illust19-20261221/hikari-no-wa-illust19-20261221.zip) を取得。SHA-256: `dc623587a540df39a8846f26496093ecf6826898569845bfd847459137fa1e1a`。原本の再収録は不要。
2. `python /path/verify.py /path/original.zip monster-hero/data/xmas-special-2026.json --copy-to monster-hero/images/xmas-special-2026/ichika --out /tmp/matches-ichika19.json`（Pillowが必要）。同梱の [matches.json](matches.json) と一致すること。
3. `git apply --check /path/source.patch && git apply /path/source.patch`。本体の生成・検査・取り込みは窓口担当。ZIP内の正式脚本2ファイルは正本資料。ゲームの本文はJSONの該当1行にだけ反映。
4. 正式検査時に写真と実画面を確認し、ビルド成果物でも [matches.json](matches.json) の19パスすべてをバイト数・SHA-256・WebPデコードで照合。マージ・配信後はキャッシュに頼らず再照合。どれか不一致なら完了扱いにしない。

表示は前回の12枚と同じCG描画。開始含む・終了含まず。正式脚本の区切りの直後に再開する本文を特定してインデックス化しており、同じ「場所」が続いても範囲を広げない。挿絵20〜23・28〜29は直接切替。26・27・30は途中の区切りをまたいで表示。既存CG優先、旧12枚と任意挿絵の受け口は変更なし。

PC隔離確認：[縦390×844](contact-390x844.jpg)・[幅320×568](contact-320x568.jpg)・[横844×390](contact-844x390.jpg)。現行の特別編ソースを隔離した描画の土台に載せ、しおりを合成し、音を止めて撮影。実機・正式ビルド・本番は未確認。[操作確認スクリプト](verify-browser.cjs)。
