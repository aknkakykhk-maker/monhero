# ぽっけ→モンヒロくん：d11 今日だけデュエット V16
## 社長向けのまとめ
- ピクシー×ミーアの「今日だけデュエット」完成候補。二つの歌→ハート→盾の打点→敵の腰折れと反動→手へ返る音・同じ拍の足元。
- 独立検収と親目視を完了。横縦802コマ、d02同寸20コマ、d08六場面、拡大の接合部と接地、実効果板と初回会話、負荷2順を確認。
- 窓口で画像・映像の採用判断をお願いします。01:48指示どおり、この後はd12だけ制作。

## 専用枝
[pokke/bq-combo-20261226 531c59d288a97f628b8bc38ec3d2833cd57bec7e](https://github.com/aknkakykhk-maker/monhero/commit/531c59d288a97f628b8bc38ec3d2833cd57bec7e)
- [横844×390](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/844x390.mp4) / [縦390×844](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/390x844.mp4)
- [d02 正本との20比較](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/kurabe.jpg) / [d08 六場面比較](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/d08-side-by-side.jpg) / [独立QA](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/QA.md)
- [顔の見え方](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/qa/eye-sequence.jpg) / [足裏 接地の前後](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/qa/feet-before-after.jpg) / [横足5倍](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/qa/horizontal-feet-5x.jpg)
- [横効果板](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/qa/horizontal-board.png) / [縦](https://github.com/aknkakykhk-maker/monhero/blob/531c59d288a97f628b8bc38ec3d2833cd57bec7e/docs/progress/beat-quest-combo-pokke-2026-12-26/d11/v16/qa/vertical-board.png)

## 修正・確認
顔と数字と盾を分け、歌線の顔かぶりを2.18–4.16秒の20ms刻み400領域で差0。足元の上下分割を廃止し足裏を実画素から接地。V1の初回4行会話参照クラッシュを修正。V8の打点と足元の読みづらさを親・独立の差し戻しで改稿。元公式部品を使用、顔の描き直しなし。背景は元の天窓の広間と既存木盾（2つの素材参照だけ追加）。威力42×1、3R基礎全員ガッツ+14。実際の成績補正は既存通り。効果板の1行1.5秒、初回実操作完走。性能はCPU4倍の順・逆とも中央値/P95/最長/平均がd08以下（P95 161.15→94.19、逆順183.12→94.15ms）。実iPhone・Android・音声・全戦闘は未確認。
- D48公式輪郭補修の既存補助関数を参照するためV9が前提。新規 d11シーン、表登録1行、画像参照1行、parts.json追加4行だけ。本体main・公開・保存・技効果・他組未変更。
- Git blob40/40一致、ソース SHA256 100df3157ea35306317fcfb2786b9d17b462a0d416779a18f5fa97436a1124d9。
