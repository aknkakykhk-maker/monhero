# モンサクの全部の技へ広げる時の、音の割り当て(作った。正は tools/art-sources/battle-se/monsuc-table.json)

元: 枝 claude/battle-fx-boost-proto(b9fe002e)の tools/success/bout-fx/bout-techs.js。31の型・349の名前。引く時は技の名前。

| 分け | 型(技の数) | 使う音 |
| --- | --- | --- |
| 当たりの音がある(溜めと放つは足す) | slash 32・burst 27・bump 20・hit 18・kick 16・beam 16・gaze 16・cannon 13・bolt 12・charm 11・ground 10・lick 9・sing 8・claw 5・pierce 5・bite 4・gas 2・upper 2・flick 1・shock 1・reach 1 = 229 | `beatquest/` の k-*(cut・bomb・body・palm・fist・foot・beam・mind・blast・bolt・heart・quake・whip・sound・claw・thrust・teeth・gas)と `monsuc/` の物 |
| 新しく作る | shot 22・toss 19・storm 17・fall 16・roll 11・press 10・combo 9・wave 9・warp 5・throw 2 = 120 | 弾の連なり・放る物ごと(カード・コイン・爆弾)・包んで舞う・降ってくる・転がる・のしかかる・連打・波・消えて現れる・投げて落とす |

- 同じ型の中でも「使う物」で変える(例: shot のツバはきは水、種ガンは小さい硬い弾)。火・雷・氷の音は、名前がはっきりそう言う技だけ
- 最後に回す(名前だけでは自信のない物): RSF・ダークホウスト・アルスマグナ・ダイスキライライ・Woフォーチュン・おんば・わらわら
