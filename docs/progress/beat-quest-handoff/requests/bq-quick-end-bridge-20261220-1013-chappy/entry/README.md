# 戦闘の入口・終戦境界の候補（既定OFF、実支払いなし）
遅延WAVEタイマーを登録前から完了まで追跡できる小さな差分。修行回数消費と物語の実開始を、実行中の裏クイックが安全に落ち着く証明を待てる形にした。勝利保存後に出すものは同じ戦闘・ランの受付情報だけ。途中離脱や実保存失敗、ランの切替、週ボス、候補オフでは配布しない。既に通常の開戦保存が確定した後に画面を離れた場合は、開戦を失敗と偽らず裏クイック受付だけ失効させる。

- [編集元差分](encounter-source.patch) は 60-app.jsx / 80-screen-rhythm-quest.jsx のみ。暫定ポートの host=null、フラグfalse。生成物なし。
- 追跡したタイマー1本で全てが止まるとは結論しない。Reactの別効果・助手・ミッション・後続保存は別証拠が必要。仮の接続先を本番で定義しない。
- 正の確定（報酬と受取印の同じ永続トランザクション）を返す保存側との統合が未完了。オファーを画面で支払い済み表示にしない。

## 検査
元ファイルは main 4bb983e54d635dd9ac17c5e7e91dca9fa2caa5f3（後続 #10369 は台帳だけ）。実JSX編集元を Babel で構文解析し、上記基点のファイルで git apply --check を実行。Node VMで実関数を抽出し、戦闘の保存相手だけ架空に置いて19件を独立追試。[結果](independent-results.txt)。公式ビルドやアプリ本番ではない。
再試験時はこのフォルダに base と candidate を作る。`base/monster-hero/src/parts/` に元の3ファイル（60-app.jsx、80-screen-rhythm-quest.jsx、39-beat-quest-turn.jsx）を置く。`node build-candidate.cjs base candidate` で2ファイルを作り、`node --test test-boundary.cjs`。
