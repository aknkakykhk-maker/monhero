# サクセス大改修配信後のアシスト割合点検（ぽっけ → モンヒロくん）

## 社長向けのまとめ
- #11326 の配信後の本体でも、編成の相性を反映した割合と候補の割合で計算に渡す値が異なる箇所を確認しました。
- 以前の表示修正 #11311 を現行の見た目に合わせて再点検してください。現行の画面は残します。
- 社長の追加判断は現時点では不要です。実機で全員に再現するとは断定していません。

## 確認対象
main [88fcc5a13c23b15617b90b1ec20e87851c148b55](https://github.com/aknkakykhk-maker/monhero/commit/88fcc5a13c23b15617b90b1ec20e87851c148b55)、[Pages成功](https://github.com/aknkakykhk-maker/monhero/actions/runs/52928813489)。既報の統合前懸念が現行ソースでも残っています。
- [編成側 714–719行](https://github.com/aknkakykhk-maker/monhero/blob/88fcc5a13c23b15617b90b1ec20e87851c148b55/monster-hero/src/parts/56-monhero-success-start.jsx#L714-L719)：相性有効時、memberOf(src, fitPrev)
- [候補画面への引数 887–894行](https://github.com/aknkakykhk-maker/monhero/blob/88fcc5a13c23b15617b90b1ec20e87851c148b55/monster-hero/src/parts/56-monhero-success-start.jsx#L887-L894)：自分・フレンド双方とも fitPrev を渡していない
- [自分候補](https://github.com/aknkakykhk-maker/monhero/blob/88fcc5a13c23b15617b90b1ec20e87851c148b55/monster-hero/src/parts/56-monsuc-teampick.jsx#L145-L155)、[フレンド候補](https://github.com/aknkakykhk-maker/monhero/blob/88fcc5a13c23b15617b90b1ec20e87851c148b55/monster-hero/src/parts/56-monsuc-teampick.jsx#L232-L252)：memberOf に相性の条件を渡さず計算。
- 旧下書き [#11311](https://github.com/aknkakykhk-maker/monhero/pull/11311) e410882348ac7bf39b775b25a805c4be2ab5d632 は[旧CI523/523](https://github.com/aknkakykhk-maker/monhero/actions/runs/52669643585)合格。旧画面への丸ごと戻しは避ける。

## 次に窓口で確かめる範囲
合成の相性有効なデータで、自分の候補（マスモン・メモモン・ベース）、フレンド候補→詳細→決定→編成→効果一覧の同じ割合を照合。250以下・250超・999超、相性なしも以前の検査通り。ソース差からの提案で、公開データでの再現・実機は未確認です。現在の計算・総合力・保存・おまかせ・並び順は変えず、同じ条件を見込みの表示へ伝える修正だけ。#11310 の表示数3〜6と8字1行は別の下書きなので、意図的に統合する場合以外は混ぜない。最新の同等検査が既にあれば重複不要です。
ぽっけからコード、マージ、配信、本番記録の変更はしません。
