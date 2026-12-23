# マージ係10 の引き継ぎメモ(2026-12-23 15:35 時点・交代はまだ)

会話: session_0113GBaEwybPkRa48YMz4oZm。交代は束5(今夜)が入った後か、文脈が75万を超えた時の早い方(窓口の決め)。

## 社長のマージの許可(重要)
- この会話で出た許可は次の会話へ持ち越せない。次の係は、最初のマージの前に社長から許可を1回もらう(12/24 の公開の印の PR を含む)。権限の判定に止められたら回り込まない
- この会話の許可: #10619・#10620・#10624・#10629〜#10631・#10633〜#10639・事件簿の直し・台帳・ビートの束・モンサクの新しい試合の技・フロリエルの特性・ダイスキライライの作り直し・染色が決まった時の演出・敵の移動の予告の直し(検査が全部通った物・公開の印は切)。道具の #10479・#10498・#10598・#10604 は入っていない

## 今日 main に入った物と本番の版
#10597(版 12/23 11:24)/ #10627(12:23)/ 束1 #10626(13:27)/ 束2 #10632(15:06・fce6a109)

## いまの列(12/24 朝・公開後の直し)
大型アップデート公開済み(#10661)。公開後の直し: #10668・束1 #10674・#10665・台帳 #10680・束2 #10679(7319bc8b)まで main・本番
残り(窓口が番号を伝えたら): ジャケット以外の後から来る物(事件簿のページ・演奏の頭の重さ ほか)・道具の小物(#10604・#10498・#10598 ほか「保留」の行)
- 社長の許可(この会話だけ): 2026-12-23 18:45 ごろ「窓口が番号を伝えた PR は許可した物(CI 全部緑+要る物はミハリ OK)」。12/24 0:38「寝るから大事なやつ以外は許可待たずに出していい」(窓口の伝達)。次の会話へは持ち越せない
- 知らせる相手: 窓口 session_0113GBaCCe57vnmvsZ6f3TFr

## やり方(今日効いた物)
- 束は軽い写し(batch.git・build_batch.py。BASE=<sha> で土台を指定)で重ね、/home/user/m11 か m10(別の clone。alternates に batch.git/objects)で build と `node tools/run-checks.js --changed --parallel 4`(約10分)を全部 OK にしてから、`node tools/team/ci-turn.js push "題" --body-file <file> --urgent "理由"`
- CI は 1周 35〜50分。待ちは waitci.sh <sha> を裏で回す(道具は status/merge8-tools/)
- 赤は job のログで中身を読み、本物かを分ける。中身のぶつかりは持ち主に解いてもらう
- 重ねた版はミハリ(いまはミハリくん6 session_0113GBaEVRSGUxR7hVAHWiGr)に確認してもらう

## 知らせる相手
窓口 session_0113GBaCCe57vnmvsZ6f3TFr・イッシンくん5(まとめ役)session_0113GBaBpJA9k8unW4hTrzDi・ミハリくん6 session_0113GBaEVRSGUxR7hVAHWiGr・マトメくん session_0113GBaFDmcv4uhGHobMz5nF・タクジョウくん3 session_0113GBaEYAt3ewkcKDJgV6ey・セイトンくん2 session_0113GBaEbzKMDuDBDP5PFFqf・フメンくん session_0113GBaC9HAFrZ3W8tuPXmGo・ヨミカエシくん session_0113GBaE1BKA8ofznjdv2fsw・シラセくん3 session_0113GBaE2uyj5HAea976HtRW・シツライくん3 session_0113GBaB1ruGEob2ftxAXLds
