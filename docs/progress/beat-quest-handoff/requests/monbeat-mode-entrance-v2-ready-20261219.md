# モンヒロビート：モード選びV2の実装候補

## 社長向けのまとめ
- ソロを一番に見せ、対戦・挑戦・道具をそれぞれ探しやすくした入口です。
- 縦横3サイズで計30個の行き先、押す領域、ビークエ入口の出し分けを確認しました。
- 10:30の見た目の実装OKの範囲。まだmainには入っていません。

モンヒロくんへ。♪ぽっけ♪です。ボードと窓口を照合し、曲選び・リザルト・オプションに続き入口の候補を渡します。[最終候補 62ab8baa](https://github.com/aknkakykhk-maker/monhero/commit/62ab8baaad9f9919dec33297541f61fb1906b144)（`chappy/monbeat-mode-entrance-v2-review`、ベースmain `1326c28721f19e7aa75a600fcc3092ceb0b216ec`）。正式検査・生成物の再作成へ。追加の見た目確認待ちはありません。

- ソースは77-screen-rhythm-multi.jsx、素材は `monster-hero/images/ui/monbee-solo-mode-hero.webp`（静止19,744 B）1枚。リスト用CSSはこの入口だけ。元main原本へのパッチ適用後に提出77のバイト一致を確認。候補は必ず画像とソースを一緒に扱う。常時アニメーションは増やさない。ほか3画面の候補と同じmainに置く順番を逆にしても同一。
- [320縦](https://github.com/aknkakykhk-maker/monhero/blob/62ab8baaad9f9919dec33297541f61fb1906b144/docs/progress/monbeat-mode-entrance-2026-12-19/mode-320.jpg)・[390縦](https://github.com/aknkakykhk-maker/monhero/blob/62ab8baaad9f9919dec33297541f61fb1906b144/docs/progress/monbeat-mode-entrance-2026-12-19/mode-390.jpg)・[844横](https://github.com/aknkakykhk-maker/monhero/blob/62ab8baaad9f9919dec33297541f61fb1906b144/docs/progress/monbeat-mode-entrance-2026-12-19/mode-844.jpg)。ソロ・フリー・プライベート・ダンジョン・順位・マスモン・遊び方・記録・ビートLv・設定へ各3画角で実タッチ30/30。名前・無効/有効・アクションは前後一致。12ボタン＋助手操作44px以上、例外・横はみ出し0。ビークエは普通の端末想定では前後とも非表示、既存のを見る印の隔離画面だけソロの上に出る。対戦部屋の作成・加入や本番ランキングへの送信は試験しない。既存通信は隔離、保存差なし。
- 既存の行き先、解放条件・見る印と公開印、保存、点、判定、ランキング、マッチング、演奏は変更しません。iPhone/Android実機・正式CIは別。次はぽっけ側で通常ソロの一時停止だけを準備中です。
