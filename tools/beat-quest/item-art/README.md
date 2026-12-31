# ビートクエストの道具の絵

モンヒロサクセスの `tools/success/cup-trophies/`（枝 `codex-monsuc-full-1231`）の環境光、照明、材質、面取りを使う。形はこのフォルダの立体から作る。ゲームの実行時にはこの道具も three も使わない。

## 描き直す

リポジトリの根元で実行する。開発用の `tools/` の依存関係（Playwright と sharp）と Chromium が必要。three はリポジトリの外へ入れる。

```sh
npm install --prefix "$HOME/monhero-art" three@0.180.0
node tools/beat-quest/item-art/render.js --three "$HOME/monhero-art/node_modules/three"
```

- `--chromium /usr/bin/chromium` で手元の Chromium を指定できる。省略すると Playwright の標準のものを使う。
- `--only peach_g,peach_s` で対象を絞り、`--out <フォルダ>` で試し描きの出力先を指定できる。
- 出力先の既定は `monster-hero/images/beat-quest/items/`。512px で描き、透明の余白を四辺に8px以上残して256pxの正方形に収める。WebP はまず可逆圧縮を試し、20,000バイトを超えた物だけ画質を段階的に調整する。収まらない場合はその画像を書き出さずに止める。

## 形を直す

`shapes.js` の部品は Y が上、Z が手前。各関数はグループに立体を加える。`scene.js` が全体に同じ傾きと照明を付けて撮影する。

| ファイル | 中身 |
| --- | --- |
| recovery.js | 回復 |
| foods.js | 食べ物、育てる物の団子・ジュース・果物・ジャム |
| gear.js | 道具 |
| keys.js | 合体のカギ |
| treasures.js | 集める物と、育てる物の実・草・小物 |

ID と画像パスの対応は `monster-hero/src/parts/39-beat-quest-item-art.jsx`。絵を入れ替えたら `node tools/build.js` と `node tools/image-asset-check.js` を実行する。
