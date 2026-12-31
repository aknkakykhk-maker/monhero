# ビークエの道具の絵を、武器と同じ絵柄で描き直す(73点)

枝 `codex-bq-item-paint-1231`(最新の main から)。
前に立体で作った73点(PR #11332)は出来は良いが、ビークエの武器(画像生成の、細かい彫りと重い光の絵)と並べると質感が違って浮いた(社長と窓口で確認・2026-12-31)。**武器・防具と同じ絵柄**で描き直す。
- ファイル: `monster-hero/images/beat-quest/items-paint/<id>.webp`(id は下の表)
- 見本はとくに `beat-quest-weapons/tome-L.webp`・`bell-t05.webp`・`staff-t06.webp`、`beat-quest-armor/charm-jewel-t11.webp`・`inst-drum-t08.webp`。食べ物や草も、この重みのあるつや・細かい描きこみ・暗い背景で映える光で描く
- おもちゃ・粘土・つるっとした立体に見えない事

## 作る物(id と名前)
- 回復: oily オイリーオイル / natsumi 夏美草 / fuyumi 冬美草 / peach_g 黄金モモ / peach_s 白銀モモ / banana ソンナ・バナナ / prune スタープルーン / gummy フルーツグミ / hokkai ホッカイイラブ / torokachin トロカチン / torokachin_ex トロカチンEX / rarox ラロックス / tororon トロロン / paradoxin パラドクシン
- 食べ物: nikumodoki ニクもどき / sakana サカナもどき / jaga ジャガもどき / jelly ゼリーもどき / vitamin ビタミンもどき / garoe ガロエの実 / senbei ガロエせんべい / niku_big ニクてんこもり / candy_rock 岩石アメ / mango カララギマンゴー / alta_cake アルタケーキ / colt_cake コルトのケーキ
- 道具: jug_twin ふたごの水さし / artemis アルテミス像 / danro だんろ石 / hikari ひかり石 / ice 氷のかたまり / hero_badge ヒーローバッチ / heal_badge ヒールバッチ / dino ディノのしっぽ / kaze_fue 風ブエ / kaze_taiko 風ダイコ
- 合体のカギ: disc_piece 円盤石のかけら / dragon_fang ドラゴンの牙 / old_mirror 古代の鏡 / magic_pot 魔法の壺 / flame_feather ほのおの羽根 / water_tablet 水神の石版 / gods_tablet 神々の石版 / double_sword もろはの剣 / old_sheath 古びたサヤ / crab_claw カニのはさみ / gaa_doll ガァー人形 / nyan_doll ニャーニャー人形 / glue 万能のり / big_boots 大きな長グツ / fushigi 不思議だね / crystal クリスタル
- 集める物: kedama 七色毛玉 / kagayaki かがやき石 / papas パパス杉の丸太 / gold 金のかたまり / silver 銀のかたまり / diamond ダイヤモンド / emerald エメラルド / orgel オルゴール / chikuonki ちくおんき
- 育てる物: kakusei 覚醒の実 / uketsugi うけつぎ草 / guide 博士の導き書 / loupe 博士のルーペ / hachimaki 修行のハチマキ / misanga 出会いのミサンガ / omamori 縁結びのお守り / dango モモのキビダンゴ / juice ガロエ印の野菜ジュース / intelringo インテリンゴ / powerfruit パワフルーツ / mindjam マインドジャム


## 絵の作り方(3つの頼みに共通)
- **見本**: `monster-hero/images/beat-quest-weapons/` と `monster-hero/images/beat-quest-armor/` の `*-t11.webp`〜`*-t14.webp` を実際に開いて見る。同じ絵柄(厚みのある金の縁取り・宝石・細かい彫り・左上からの光・手描きの絵本のつや)・同じ描きこみ・同じ向きにそろえる。
- **必ず画像生成(イラストの生成)で描く。** コードで立体を組んで描く作り方(Three.js・SVG・canvas)は使わない。画像生成が使えない環境なら、作らずに止めて、その事を報告する。
- 1点ずつ、または 1120×1680 の透過 PNG(横4列×縦5行・各マス 280×336)で作り、`256×256・透過・webp・品質90・長い辺232px・真ん中` で書き出す。切り分けは `tools/art/beat-quest-weapon-cut.py` と同じやり方(縁の掃除・ぼかし・塗り直しはしない)。
- 原本は `tools/art-sources/beat-quest-items/received/`へ置く。
- 背景・文字・手・モンスター・枠・影の床は入れない。道具が切れない。1マスに1点。
- **色を変えただけの絵にしない。** 1点ずつ形を変える。40px に縮めても何の道具か分かる。
- 参考ゲーム・ほかの作品の武器を写さない。今ある絵のファイルは1つも書き換えない。
- 作ったら、今ある武器の絵と新しい道具を交互に並べた写真(濃い茶色の背景)を PR に付ける。5倍に拡大して、縁の欠け・透けの残り・描きこぼしを見る。
- ゲームへのつなぎ込み(画面への追加)は**しない**。使われていない絵を見張る検査が落ちるので、絵の場所だけの表 `39-beat-quest-item-paint.jsx` を1つ作り、`parts.json` に載せる(同じ表に足していく。画面には出さない)。
- 下書きPRまで。前の立体の絵(PR #11332・枝 codex-item-art-1231)は消さない・書き換えない(モンヒロサクセスで使う)。**マージと公開は絶対にしない。** コミット・PR は日本語。モデル名を書かない。

## 終わったら「モンヒロくんに貼る文」を必ず出す(社長の決め 2026-12-31)
仕事が終わった時・途中で止まった時は、社長への報告のいちばん最後に、**モンヒロくん(窓口)にそのまま貼れる文を、コード枠1つで**出す。社長はそれを写して貼るだけにする。中身は次のとおり。
1. 1行目は日本語の題 `【〇〇 できました】`(途中なら `【〇〇 途中まで】`)
2. PR の番号と URL・枝の名前・先端の40桁
3. 作った物・直した物(箇条書き)
4. 残った物・確かめられなかった物・自信がない所
5. モンヒロくんに見てほしい所と、写真・動画の場所
6. 検査の結果(通った物・落ちた物の名前)
