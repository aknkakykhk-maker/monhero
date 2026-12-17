# ビートクエストの防具の絵80枚(チャッピーへの頼み文)

社長 12/17「でもやるなら全部の絵代えたいよね」→「まず80枚で全部替える」(台帳 r1217-004)・形の表(README.md)は「この形でOK」・「ムーの角笛」は「そのままでおけ」。
社長「チャッピーへの依頼は？」で出した。4回(枠ごと20枚)に分けて頼む。下の「---」から「---」までを、そのままチャッピーに貼る。

---

モンスターヒーロー(ブラウザのカードバトルゲーム)の、ビートクエストという冒険モードの「防具」のアイコン絵を80枚作ってください。枠ごとに20枚ずつ、4回に分けて作ってコミットしてください(腕 → 胸 → お守り → 楽器の順)。

■まず手本を自分で開いて見てください(添付はしません)
- 形の表(どの形を作るか): https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-armor-forms-2026-12-17/README.md
- 武器のアイコン(この絵柄・大きさ・レア度の差の付け方にそろえる): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-weapons/axe-N.webp ・ https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-weapons/axe-U.webp ・ https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-weapons/axe-R.webp ・ https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/beat-quest-weapons/axe-L.webp
- 武器の元絵(レア度ごとの並べ方): https://github.com/aknkakykhk-maker/monhero/blob/main/tools/art-sources/beat-quest-weapons/received/beat-quest-weapons-L.png
開けなかったら、作り始めずにそう言ってください。

■作る物
4枠 × 5形 × レア度4枚 = 80枚。1枚に1つの道具だけを、正方形(1024×1024 以上)の真ん中に大きく描く。人物・モンスター・文字・枠・背景の模様は入れない。
**背景は透明(透過 PNG)。白や単色で塗らない。**(切り抜いてゲームの札に乗せるため)
同じ形の4枚は形を変えずに、素材と飾りだけで差を付ける: N ふつう=木・布・鉄 / U レア=青い金属 / R エピック=紫の宝石 / L 伝説=金と光。武器のアイコンと並べて違和感がない絵柄・線の太さ・明るさにする。

形(ファイル名の英字):
- 腕 arm: 籠手 gauntlet(手の甲までの金具)・腕輪 bangle(手首の輪)・指輪 ring(宝石つきの輪)・腕布 band(リボン・巻き布)・手の小道具 tool(木の剣・ばちのような、腕で振る小物)
- 胸 chest: 盾 shield(丸盾・大盾)・胸当て vest(革・金属の胴)・羽衣 mantle(スカーフ・外套の布)・胸飾り pendant(首から下げる石・メダル)・仮面 mask(顔を隠す面)
- お守り charm: 守り袋 pouch(紐つきの小袋・札)・花 flower(花・冠・葉)・宝飾 jewel(耳飾り・ブローチ)・角笛 horn(角・牙の飾り)・木の実 nut(どんぐり・小石)
- 楽器 inst: 鈴 bell・杖 staff(指揮の杖)・羽 feather(羽根・羽ペン)・からくり gear(メトロノームのような仕掛け)・小太鼓 drum

ファイル名: bq_armor_<枠>_<形>_<レア度>.png(例: bq_armor_arm_gauntlet_N.png・bq_armor_inst_drum_L.png)。レア度は N・U・R・L。

■できた絵の置き場所(必ず)
- 描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
- 置き場所: tools/art-sources/beat-quest-armor/received/(ファイル名は上の決まり)
- 同じ名前があれば上書きせず、名前の最後に _v2 を付けてください。
- この場所以外のファイルは、追加・変更・削除しないでください。
- コミットは枠ごとに1回(4回)。コミットメッセージ: 「ビートクエストの防具の絵 <枠>20枚(受け取り)」
- 終わるたびに、コミットのリンクを見せてください。main へ置けなかったときだけ、その20枚を ZIP にしてください。

■最後に、クロードへそのまま貼れる引き継ぎ文を書いてください
「■クロードへの引き継ぎ」の節に、次の3つを `---` で囲んで書いてください(4回目が終わったとき)。
- 置き場所と枚数
- コミットのリンク(4つ)
- お願い: 「ビートクエストの防具の絵を、この80枚に差し替えてください(形 × レア度で引く・台帳 r1217-004)。武器と同じくゲーム用に軽くして、写真を社長に見せてください。台帳に1行」

---
