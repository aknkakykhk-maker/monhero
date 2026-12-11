# あつ～る

LINEモンスターファームの相性計算・手持ち秘伝管理ツール。モンヒロのタイトル画面の端から開く。
ゲーム本体とは独立した1ページの静的HTML（音は鳴らさない）。

## 置き場所
- `index.html` … 配信される本体（**生成物。直接直さない**）
- `ocr/` … スクショ読み取り用（tesseract.js 5.1.1 と日本語学習データ）。`jpn_traineddata.wasm` は学習データ（gz）を配信できる拡張子にしたもの。`ocrworker.js` が名前を差し替えて読む。ファイル名・構成は変えない
- `src/template.html` … 画面とロジックの元（`__DATA__` `__ICONS__` `__PROTO__` `__SEED__` を差し込む）
- `src/data.json` … 相性表（33体）/ `src/icons.json` … 血統アイコン / `src/proto.json` … 秘伝カード判定の見本
- `src/build.js` … `node monster-hero/atsutool/src/build.js` で `index.html` を作り直す

## 更新のしかた（直接直さない）
- このフォルダの元は、claude.ai のチャット側にある社長用アーティファクト「ライモン相性早見」。変更はそちらで作って確かめ、チャット側がまとめて `src/template.html`・`src/proto.json`・`index.html` を送ってマージする（台帳 r1211-028）
- **コード側の会話は `src/` と `index.html` を直接直さない。** 次に送られてきたときに上書きされて消える。直したいことは社長に「チャット側で直して」と伝える
- 送るときは `node monster-hero/atsutool/src/build.js` のあと、**必ず `node tools/build.js`**(atsutool/ はゲームと一緒に配るので `monster-hero/version.json` と `index.html` の作り直しが要る。忘れると公開の回が落ち、後からマージされたほかの部の変更も本番に出なくなる。12/11 の #9657 で起きた)。そのあと `node tools/run-checks.js --changed` を通してから PR
- モンヒロ本体側の入口（`src/parts/41-atsutool-launch.jsx`）と、引き継ぎファイルに足した保存キーはコード側の受け持ち
- 読み取れるボスモン秘伝: キジン・ムー・イブリース・イルミネ・ヒノトリ・ハクタク・妖（全6種）/ ロード秘伝: 皓白・紅華・陽光・蒼空・深翠・漆黒の先導者（全6種）

## 保存キー（ブラウザ）
- `lmf_aisho_v1` 育成プランの状態 / `lmf_hiden_v1` 手持ち秘伝 / `lmf_hiden_seeded`・`lmf_hiden_seeded2` 初回データ投入の印（公開版では社長のデータは入らない）
- ゲーム本体の `mh_*` とは別。消したり名前を変えたりしない

## 大きいファイル
`index.html`（約0.5MB）、`src/*.json`、`ocr/*` は全文を開かない。直すのは `src/template.html` の必要な箇所だけ。
