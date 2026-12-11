# あつ～る

LINEモンスターファームの相性計算・手持ち秘伝管理ツール。モンヒロのタイトル画面の端から開く。
ゲーム本体とは独立した1ページの静的HTML（音は鳴らさない）。

## 置き場所
- `index.html` … 配信される本体（**生成物。直接直さない**）
- `ocr/` … スクショ読み取り用（tesseract.js 5.1.1 と日本語学習データ）。`jpn_traineddata.wasm` は学習データ（gz）を配信できる拡張子にしたもの。`ocrworker.js` が名前を差し替えて読む。ファイル名・構成は変えない
- `src/template.html` … 画面とロジックの元（`__DATA__` `__ICONS__` `__PROTO__` `__SEED__` を差し込む）
- `src/data.json` … 相性表（33体）/ `src/icons.json` … 血統アイコン / `src/proto.json` … 秘伝カード判定の見本
- `src/build.js` … `node monster-hero/atsutool/src/build.js` で `index.html` を作り直す

## 保存キー（ブラウザ）
- `lmf_aisho_v1` 育成プランの状態 / `lmf_hiden_v1` 手持ち秘伝 / `lmf_hiden_seeded` 初回データ投入の印
- ゲーム本体の `mh_*` とは別。消したり名前を変えたりしない

## 大きいファイル
`index.html`（約0.5MB）、`src/*.json`、`ocr/*` は全文を開かない。直すのは `src/template.html` の必要な箇所だけ。
