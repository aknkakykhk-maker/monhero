# ビークエの道具の絵(自作の立体・約75点)

枝 `codex-item-art-1231`。モンヒロサクセスで使い始めた、自作の立体で絵を作る道具を元にする。
元の道具は枝 `codex-monsuc-full-1231` の `tools/success/cup-trophies/`(`scene.js`・`render.js`。three は手元に入れて `--three` で渡す。リポジトリに three を入れない)。
その枝の `docs/progress/monsuc-full-1231/finish/dishes.jpg` が見本。**同じ明かり・同じつや・同じ丸み**にそろえる。

- 新しい場所 `tools/beat-quest/item-art/` に作る(元の2つのファイルは変えない。要る所は写して使う)
- 出す先 `monster-hero/images/beat-quest/items/<id>.webp`(256×256・背景は透明・1点 20KB まで)
- **1点ずつ形を変える。** 同じ形の色ちがいで済ませない。名前を見なくても何か分かる物にする
- 一般の物(桃・肉・石・笛・太鼓・長グツ・鏡・壺など)として自分で形を考える。参考ゲームの絵を探して写さない
- 小さく(40px)しても見分けがつく事を、並べた写真で確かめる。5倍に拡大して、部品の継ぎ目・浮き・欠けを見る

## 作る物(id と名前)
- 回復: oily オイリーオイル / natsumi 夏美草 / fuyumi 冬美草 / peach_g 黄金モモ / peach_s 白銀モモ / banana ソンナ・バナナ / prune スタープルーン / gummy フルーツグミ / hokkai ホッカイイラブ / torokachin トロカチン / torokachin_ex トロカチンEX / rarox ラロックス / tororon トロロン / paradoxin パラドクシン
- 食べ物: nikumodoki ニクもどき / sakana サカナもどき / jaga ジャガもどき / jelly ゼリーもどき / vitamin ビタミンもどき / garoe ガロエの実 / senbei ガロエせんべい / niku_big ニクてんこもり / candy_rock 岩石アメ / mango カララギマンゴー / alta_cake アルタケーキ / colt_cake コルトのケーキ
- 道具: jug_twin ふたごの水さし / artemis アルテミス像 / danro だんろ石 / hikari ひかり石 / ice 氷のかたまり / hero_badge ヒーローバッチ / heal_badge ヒールバッチ / dino ディノのしっぽ / kaze_fue 風ブエ / kaze_taiko 風ダイコ
- 合体のカギ: disc_piece 円盤石のかけら / dragon_fang ドラゴンの牙 / old_mirror 古代の鏡 / magic_pot 魔法の壺 / flame_feather ほのおの羽根 / water_tablet 水神の石版 / gods_tablet 神々の石版 / double_sword もろはの剣 / old_sheath 古びたサヤ / crab_claw カニのはさみ / gaa_doll ガァー人形 / nyan_doll ニャーニャー人形 / glue 万能のり / big_boots 大きな長グツ / fushigi 不思議だね / crystal クリスタル
- 集める物: kedama 七色毛玉 / kagayaki かがやき石 / papas パパス杉の丸太 / gold 金のかたまり / silver 銀のかたまり / diamond ダイヤモンド / emerald エメラルド / orgel オルゴール / chikuonki ちくおんき
- 育てる物: kakusei 覚醒の実 / uketsugi うけつぎ草 / guide 博士の導き書 / loupe 博士のルーペ / hachimaki 修行のハチマキ / misanga 出会いのミサンガ / omamori 縁結びのお守り / dango モモのキビダンゴ / juice ガロエ印の野菜ジュース / intelringo インテリンゴ / powerfruit パワフルーツ / mindjam マインドジャム

形に迷う物(ラロックス・不思議だね・ガァー人形など)は、名前から自分で考えて、考え方を1行ずつ PR に書く。
**まだゲームからは読み込まない**(使われていない絵を見張る検査があるので、`image-asset-check.js` を通すために絵の場所の表 `39-beat-quest-item-art.jsx` を1つだけ作り、`parts.json` に載せる。画面には出さない)。
10点できるごとに並べた写真を PR に足す。

## 4つの仕事に共通の決まり
- リポジトリ `aknkakykhk-maker/monhero`。最初に `CLAUDE.md`・`AGENTS.md` を読む。会話・コミット・PR はすべて日本語。
- 自分の枝だけに送る。**下書きPRまで。マージ・公開・main への push・強制 push はしない。**
- 保存データ(`mh_*`)の名前・形・意味を変えない。ランキングの点の式と送る値を変えない。`lmf_` で始まる保存には触れない。
- 検査を消さない・緩めない・飛ばさない。ワークフロー(yml)を増やさない・起動条件を変えない。
- 参考ゲーム・ほかの作品の絵や文を写さない。社長といちかさんの絵を描き直さない・縮めない。
- API キー・個人の情報・モデル名を、コード・コミット・PR に書かない。
- 報告は「直した/作った」「残った」「確かめられなかった」に分ける。見ていない物を「確認した」と書かない。
- 画面を変えたら 390×844・320×568・844×390 の前後の写真を PR に付ける。

## 終わったら「モンヒロくんに貼る文」を必ず出す(社長の決め 2026-12-31)
仕事が終わった時・途中で止まった時は、社長への報告のいちばん最後に、**モンヒロくん(窓口)にそのまま貼れる文を、コード枠1つで**出す。社長はそれを写して貼るだけにする。中身は次のとおり。
1. 1行目は日本語の題 `【〇〇 できました】`(途中なら `【〇〇 途中まで】`)
2. PR の番号と URL・枝の名前・先端の40桁
3. 作った物・直した物(箇条書き)
4. 残った物・確かめられなかった物・自信がない所
5. モンヒロくんに見てほしい所と、写真・動画の場所
6. 検査の結果(通った物・落ちた物の名前)
