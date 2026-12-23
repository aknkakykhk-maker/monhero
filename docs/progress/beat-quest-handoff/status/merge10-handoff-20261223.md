# マージ係10 の引き継ぎメモ(2026-12-23 15:35 時点・交代はまだ)

会話: session_0113GBaEwybPkRa48YMz4oZm。交代は束5(今夜)が入った後か、文脈が75万を超えた時の早い方(窓口の決め)。

## 社長のマージの許可(重要)
- この会話で出た許可は次の会話へ持ち越せない。次の係は、最初のマージの前に社長から許可を1回もらう(12/24 の公開の印の PR を含む)。権限の判定に止められたら回り込まない
- この会話の許可: #10619・#10620・#10624・#10629〜#10631・#10633〜#10639・事件簿の直し・台帳・ビートの束・モンサクの新しい試合の技・フロリエルの特性・ダイスキライライの作り直し・染色が決まった時の演出・敵の移動の予告の直し(検査が全部通った物・公開の印は切)。道具の #10479・#10498・#10598・#10604 は入っていない

## 今日 main に入った物と本番の版
#10597(版 12/23 11:24)/ #10627(12:23)/ 束1 #10626(13:27)/ 束2 #10632(15:06・fce6a109)

## いまの列(12/24 朝 8:00・ここで交代)
main: #10661(公開)・公開後の直し(束1/束2/#10668/#10665/#10680)・#10681・#10682・#10684(18acb96b)。順番表の r1223-192 はマージ済みにした
残り:
1. #10686 台帳(236374bd・CI の stopped-summary の段の直しを私が足した・CI 中)。緑なら入れる
2. #10683 SINGULARITY の札(CI 中)・#10685 ホームの会話の印(ミハリ確認中)・#10594 ビートクエストの敵(印切・CI 中)・ダンくんの軽量化(単独で入れる。版で効き目を比べる)
- 社長の許可は前の係(session_0113GBaEwybPkRa48YMz4oZm)の会話の物で、次の会話へは持ち越せない。最初のマージの前に社長から「窓口が番号を伝えた PR は入れてよい(CI 全部緑+要る物はミハリ OK)」の許可をもらう(AGENTS.md に r1223-138 の行はある。それでも権限の判定に止められたら回り込まない)
- 知らせる相手: 窓口 session_0113GBaCCe57vnmvsZ6f3TFr・ミハリくん10 ほか
- CI の注意: compiled-check.yml の「仕事の無い台」で動く段は if: steps.size.outputs.run == 'yes' が要る

## やり方(今日効いた物)
- 束は軽い写し(batch.git・build_batch.py。BASE=<sha> で土台を指定)で重ね、/home/user/m11 か m10(別の clone。alternates に batch.git/objects)で build と `node tools/run-checks.js --changed --parallel 4`(約10分)を全部 OK にしてから、`node tools/team/ci-turn.js push "題" --body-file <file> --urgent "理由"`
- CI は 1周 35〜50分。待ちは waitci.sh <sha> を裏で回す(道具は status/merge8-tools/)
- 赤は job のログで中身を読み、本物かを分ける。中身のぶつかりは持ち主に解いてもらう
- 重ねた版はミハリ(いまはミハリくん6 session_0113GBaEVRSGUxR7hVAHWiGr)に確認してもらう

## 知らせる相手
窓口 session_0113GBaCCe57vnmvsZ6f3TFr・イッシンくん5(まとめ役)session_0113GBaBpJA9k8unW4hTrzDi・ミハリくん6 session_0113GBaEVRSGUxR7hVAHWiGr・マトメくん session_0113GBaFDmcv4uhGHobMz5nF・タクジョウくん3 session_0113GBaEYAt3ewkcKDJgV6ey・セイトンくん2 session_0113GBaEbzKMDuDBDP5PFFqf・フメンくん session_0113GBaC9HAFrZ3W8tuPXmGo・ヨミカエシくん session_0113GBaE1BKA8ofznjdv2fsw・シラセくん3 session_0113GBaE2uyj5HAea976HtRW・シツライくん3 session_0113GBaB1ruGEob2ftxAXLds
