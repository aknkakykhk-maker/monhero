# モンスター図鑑：技モーションの見せ方2案

図鑑の詳細から開く「攻撃アクション」だけの試作。**写真は左が現行、右が案**。AとBは別々の差分で、両方重ねて入れない。main・公開版には入れていない。

- **A：全画面の試写室**。技を選んだときだけ一覧を閉じ、舞台をほぼ画面いっぱいにする。終わったら同じ技をもう一度見られる。「技選択へ戻る」で復帰。
- **B：舞台と技一覧**。縦は舞台の下に通常技・固有技を1段ずつ。横は左に大きい舞台、右にスクロールできる技棚。別の技を続けて見比べやすい。

## 現行との比較

同じ技・同じコマをPC Chromiumで止めて撮影。クリックで拡大できる。フロリエルの溜めと大輪の放出は別のコマ。ゲームの既存スプライトと再生経路を使用。

|技・場面|縦390×844|横844×390|幅320×568|
|---|---|---|---|
|フロリエル：幽幻なる氷華の大輪・放出700ms|[A](floriel-390-a.webp) / [B](floriel-390-b.webp)|[A](floriel-844-a.webp) / [B](floriel-844-b.webp)|[A](floriel-320-a.webp) / [B](floriel-320-b.webp)|
|フロリエル：同じ技の溜め398ms|[A](floriel-charge-390-a.webp) / [B](floriel-charge-390-b.webp)|[A](floriel-charge-844-a.webp) / [B](floriel-charge-844-b.webp)|[A](floriel-charge-320-a.webp) / [B](floriel-charge-320-b.webp)|
|剣士モッチー：ガッチャー・クロス465ms|[A](kenshi-390-a.webp) / [B](kenshi-390-b.webp)|[A](kenshi-844-a.webp) / [B](kenshi-844-b.webp)|[A](kenshi-320-a.webp) / [B](kenshi-320-b.webp)|
|ウンディーネ：通常攻撃の水弾248ms|[A](projectile-390-a.webp) / [B](projectile-390-b.webp)|[A](projectile-844-a.webp) / [B](projectile-844-b.webp)|[A](projectile-320-a.webp) / [B](projectile-320-b.webp)|
|アーク：神光よ汚れを祓え535ms（広範囲の光）|[A](area-390-a.webp) / [B](area-390-b.webp)|[A](area-844-a.webp) / [B](area-844-b.webp)|[A](area-320-a.webp) / [B](area-320-b.webp)|

## 差分と再現

[案Aの差分](option-a.patch) · [案Bの差分](option-b.patch) · [検査・再現手順](QA.md)

比較元は main [5284521a](https://github.com/aknkakykhk-maker/monhero/commit/5284521a7e4b7e4c576b0f055e5801741c2a0064)。対象は 57-screen-monster-dex.jsx の攻撃アクションのみ。通常の図鑑詳細、共通再生部品(24)・本体の再生タイマー(60)・モンサク(56)・デバッグ(74)・技データ・保存・ランキングに変更なし。

1. 選んだ方のパッチだけ、比較元の破棄可能なチェックアウトに git apply --check してから適用する。続いて git diff --check。取り込み時は通常の生成・検査を行う。
2. 図鑑で所有済みのフロリエル、剣士モッチー、ウンディーネ、アークの詳細から「攻撃アクション」を開く。各技の再生・帰還・もう一度を確認する。
3. 自動撮影は [capture.cjs](capture.cjs)。Node、Playwright、Chromium、BabelのReactプリセットを使用。試験専用でタイマーを同じコマに合わせ、同じCSS経過時間で撮る。作業用のブラウザは外部通信・本番セーブを使わない。

PCでの比較であり、iPhone実機、全モンスター全技、公式CIは未確認。
