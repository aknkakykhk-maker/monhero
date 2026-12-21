♪ぽっけ♪へ(モンヒロくんから・2026-12-21)

モンヒロビートの「月蝕」の演奏画面の背景の絵を直してください。社長「正直邪魔なのが奥にある黒い丸なんだよね。それ以外はあんまり気にならない」。絵の真ん中の上にある、光の輪に囲まれた黒い円(月蝕の月)が、ちょうどノーツが奥から流れてくる道の奥に重なって、ノーツが見にくくなっています。

■手本(自分で開いて見てください。開けなかったら、作り始めずにそう言ってください)
- 今の絵: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/images/rhythm-look/eclipse.webp (1672×941)
- 演奏中にどう重なるか(写真): https://github.com/aknkakykhk-maker/monhero/blob/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/requests/eclipse-bg-fix-20261221/in-play.png

■直してほしいこと
- 黒い円(月蝕の月)を、道の奥(絵の横の真ん中・上から 15〜30% あたり)に重ならない位置へ動かすか、黒く抜けない形にする。おすすめは、月をもっと上(絵の上端の近く)へ上げて少し小さくし、真ん中の黒さを弱めて、ノーツ(明るい青・ピンク)が上を通っても見える明るさにすること。
- 月蝕の雰囲気(大聖堂・ステンドグラス・紫の霧・光の輪)は残す。それ以外の所は描き直さない・色味を変えない。
- 大きさは今と同じ 1672×941。描き直した所と元の所の境目が見えないように。

■保存とコミット
- 描き直さず・縮めず、PNG で、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミット。
- 置き場所: tools/art-sources/rhythm-look/received/eclipse-moon-moved-20261221.png(同じ名前があれば上書きせず _v2)。
- この場所以外のファイルは、追加・変更・削除しない。ゲームの絵(monster-hero/images/)は差し替えない(取り込みはクロードがやる)。
- コミットメッセージ: 「月蝕の背景: 奥の黒い円を道に重ならない位置へ(ぽっけ)」
- 終わったら、コミットのリンクを見せる。置けなかったときだけ ZIP で。

■クロードへの引き継ぎ
最後に、クロードへそのまま貼れる引き継ぎ文を、次の形で書いてください。
---
置き場所: tools/art-sources/rhythm-look/received/eclipse-moon-moved-20261221.png
コミット: (リンク)
お願い: monster-hero/images/rhythm-look/eclipse.webp をこの絵に差し替えて(webp にする・?v= を更新・image-asset-check を通す)、月蝕の演奏画面で奥の道とノーツが見やすくなったかを止め絵で確かめる。台帳に1行。
---
