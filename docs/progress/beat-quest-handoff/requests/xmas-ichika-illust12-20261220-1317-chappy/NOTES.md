# 『光の輪に花が咲くまで』作者指定の追加CG 12枚
基点: main `b3f80e06c598333bcb3f1a6a0552af40ac7558d8` (#10380、立ち絵と任意挿絵の受け口を取り込み済み)。台本JSON SHA-256 `ba1954e3b54f615ce7fd5c634dc2ac0d8b5dfeacb0402c13defe814379036c48`。zipはすでに受領枝にあるため再収録しない。

- [差分](ichika12.patch)は追加12枚を既存イベントCGの描画に通すだけ。元のイベントCGが優先。また任意挿絵の受け口もそのまま。
- [引用と段落範囲、素材ハッシュ](matches.json)：開始を含み、終了は含めない。No.07/08/09/12は指定の場面区切りの直前で終える。No.04の心の声を非表示にすれば、最後の心の声を跨いで次の通常文に進むと同時に絵が消える。表示条件を変えていない。
- 12枚計4,113,368 byte。全て作者のWebP 1672×941とバイト単位で同一。トリム・色調整・圧縮・生成なし。写真は実際のCG表示とテキストの重なり確認用。
- 台本の本文・順番・音・報酬・保存・ランキング・公開フラグには無変更。特別編内に専用のCGギャラリーはないので、鑑賞機能を足さない。

## 取り込み順
本体の作業枝で以下を実行。先に指定のzip（`received/xmas-special-ichika-illust12-20261220/hikari-no-wa-illust12-20261220.zip`）を取得する。zip SHA-256 `68cc64f3595333bd3bf2a00dd93ef0ab38753719d720d90c29bbf14c26c41f7e`。以下は主にポータブルな検査で、Pillowが必要。ソースを数えた段落は0始まり。
```sh
python /path/verify-and-copy.py /path/hikari-no-wa-illust12-20261220.zip monster-hero/data/xmas-special-2026.json --out /tmp/ichika12-matches.json --copy-to monster-hero/images/xmas-special-2026/ichika
diff -u /path/matches.json /tmp/ichika12-matches.json
git apply --check /path/ichika12.patch
git apply /path/ichika12.patch
```
以後、通常の本体ビルド・生成物・配信前正式検査は取り込み側の担当。立ち絵のパッチの重ね直し不要。サンプルは入れない。正規の入力と比較した結果が違えば止める。

## 写真・操作
- [縦390×844](contact-390x844.jpg) / [幅320×568](contact-320x568.jpg) / [横844×390](contact-844x390.jpg)
- [実行手順](verify-browser.cjs)で、ゲームの特別編コンポーネント（しおりのみ合成、音は無音・通信はlocalhost）を使用。全12枚の開始直前→開始、範囲の最後→終了（終了は絵なし）、前へ、絵だけ→本文復帰、No.04心の声ON/OFFを確認。画面実機は未確認。

## カオくんへ｜配信されるファイル12枚の最終確認
この差分だけには画像本体が付いていません。既存の直接CG表示は画像取得失敗時に背景・立ち絵へ戻らないので、**差分が適用できたことや、元zipが正しいことだけで配信済み扱いにしない**でください。#10380の配信は立ち絵と受け口までで、追加12枚は別です。

1. 取り込み前に、ビルド元だけでなく**実際に配信する成果物**を展開し、`monster-hero/` を基準に [matches.json](matches.json) の12パスすべての存在・バイト数・SHA-256を照合。個別の絵の置き場所は同じでも、どれか1つ違えば取り込みを止める。
2. 窓口で写真を確認し、公開を承認してもらった後、対象コミットの配信成功を確認。ブラウザの新規プロファイルでキャッシュとService Workerに頼らず、公開版の12パスを各1回読み込む。全件200・WebPとしてデコード・1672×941・元と同一のSHA-256を確認。拡張子や200だけではHTMLの代替応答を見落とすので、必ずデコードまで。
3. 受け入れ画面では、作者指定の各場面の最初・終了後を確認。No.04の心の声OFFでは次の通常文に戻った時点で絵が消えることも確認。問題があれば画像番号・対象コミット・失敗の種類を記録し、12枚公開済みとは報告しない。

成果物の手元照合（引数1 = 展開済み成果物の `monster-hero/` ディレクトリ、引数2 = こちらの `matches.json`）：

```sh
python - /path/to/artifact/monster-hero /path/to/matches.json <<'PY'
import hashlib, json, sys
from pathlib import Path
root, manifest = map(Path, sys.argv[1:])
rows = json.loads(manifest.read_text(encoding='utf-8'))
if len(rows) != 12 or len({row['file'] for row in rows}) != 12:
    raise SystemExit('Expected 12 distinct CG paths')
for row in rows:
    path = root / row['file']
    data = path.read_bytes()
    if len(data) != row['bytes'] or hashlib.sha256(data).hexdigest() != row['sha256']:
        raise SystemExit(f'CG bytes differ: {path}')
print('12/12: packaged CGs match the originals')
PY
```
