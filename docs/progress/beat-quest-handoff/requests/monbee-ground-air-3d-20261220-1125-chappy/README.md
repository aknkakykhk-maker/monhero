# モンビー：空中3Dを選ぶと地上ノーツまで旧表示になる問題（候補）

- 今の状態：空中ノーツの「立体」を選ぶと、WebGLだけでなくCanvasでも、通常の地上ノーツの「星渡りの夜」の装飾が無効になる。
- 候補：地上専用ノーツの頭の見た目だけ、空中3Dの設定から切り離す。空中ノーツ・空中を通るスライド・判定ライン・空中の立体箱/管・演出/効果音・設定値には触れない。ノーツの色・形のカスタム、地上3D試作、旧端末のフォールバックは現状を維持する。
- 注意：これは地上ノーツの表示だけの問題で、「レーン全体も旧表示だった」という報告を説明するものではない。差分に選曲/コンボの修正は含まない。未公開・未マージ。

## 比較
[ground-air-3d-before-after.jpg](ground-air-3d-before-after.jpg) — 左：現状／右：候補。同じ曲・同じ時刻（the kiosk beat HELL の12秒付近）。設定は空中ノーツ「立体」、描画方式「Canvas」、ゲームの横向きボタンで iPhone 相当の390×844画面を90°回転。地上の青いノーツに中央の輪が戻り、空中の板・背景・上下の判定線はそのまま。

## 確認
[verification.json](verification.json) — 同じ曲を決め打ち入力して21秒まで再生。標準のCanvasで縦390×844・端末横844×390・ゲーム内90°（390×844から844×390）を確認。3方向とも地上の新表示が0→6,884回、空中の既存板の描画は1,547回で前後同じ。カスタムとDOMでも意図せず新表示にならない。各組のスコアとコンボ／判定カウンターは前後同値。比較画像の組ではブラウザ検査の譜面とノーツごとの判定のハッシュも同じ。

[renderer-verification.jsonl](renderer-verification.jsonl) — 本物の描画部品を実WebGL（Chromium SwiftShader）とCanvasに分け、90°の座標でタップと混在スライドを描画する隔離テスト。WebGLの標準で空中の立体箱／管が保たれ、地上タップのみ新表示に戻る。端末のSafari/WebKit、公式CI、WebGLでの曲通しは未確認。保存・ランキング・譜面・入力・点の処理には変更なし。

## 適用・再検査
配布版10:11（7cd36538）と同一SHA-256 e1f479fdbb2f7296890dc28ffa63544a60b8d3b082acf749b88be0072c7f2598 の monster-hero/data/rhythm-mode.js を基準に git apply --check と node --check 済み。

1. 作業枝で git apply --check ground-air-3d-fix.patch → git apply ground-air-3d-fix.patch → node --check monster-hero/data/rhythm-mode.js。リポジトリの既存手順に従って、配信用のキャッシュ識別子を再生成する。
2. 検証用ページでモンビー→ソロライブ→the kiosk beat HELL。「空中のノーツの見た目」を「立体」、色・形を「標準」にして再生。地上の輪は標準と同じ。WebGLの空中は箱と管のまま、Canvasの空中は旧設定の描写のまま。カスタム形状・色、縦/端末横/ゲーム内の横も前後を比較する。
3. 隔離描画を再実行するなら、パッチを適用する前後のファイルを base/monster-hero/data/rhythm-mode.js と changed/monster-hero/data/rhythm-mode.js に置き、Playwrightを使える場所で node renderer.cjs（バンドル外のChromiumを使う場合は CHROME を設定）。出力はJSON Lines。
