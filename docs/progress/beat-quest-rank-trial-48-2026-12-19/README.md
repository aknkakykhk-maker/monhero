# 技ランクの試し打ちに曲選び(48曲・#10177 の続き・2026-12-19)

社長 12/18「譜面の広げもやっていいよ」「25じゃなくてもっと増やしたい」。デバッグ設定の「技ランク譜面の試し打ち」(#10174)は Sheriruth だけだったのを、曲を選べるようにした。**デバッグ画面の中だけ**で、ゲームの遊び・公開譜面・保存・送信・ランキングは変えていない。

## 直したこと

- 曲の候補は48曲。ビートクエストの曲の表(25曲)に、拍を確かめた23曲(`BEAT_QUEST_TRIAL_EXTRA_GRID`・ぽっけの候補表 `extra-candidates.json` と同じ数字)を足した
- 選べるのは、今の購入・解放の条件で遊べる曲だけ(買っていない有料の曲は出さない)。手下戦の曲(戦いの BGM)は無料
- 譜面の作り方は、ぽっけの点検の道具と同じ(同じ5つの並びを各曲の拍に合わせる。完全新作の譜面ではない)。Sheriruth は今のまま
- 成績は曲とランクごと(開いている間だけ・閉じると消える・保存・送信はしない)

## 確かめたこと

- `node tools/mode/beat-quest-rank-trial-expansion-probe.js monster-hero/src/parts/31-debug-ui.jsx . docs/progress/beat-quest-look-2026-12-17/chart-ranks-trial/extra-candidates.json`: 本体に入った形で48曲 × 5ランク = 240組すべて errors なし。前に点検した結果(#10235 の時)と1曲ずつまったく同じ
- `node tools/mode/beat-quest-rank-trial-song-shots.js`(ブラウザ・390×844 と 320×568):
  - 買っていない端末で **32曲**、有料の曲を全部持っている端末で **48曲**(ぽっけの見込みと同じ)
  - 買っていない端末に、ココ☆ナツ・Battle #5・BRAND NEW SKY は出ない
  - Close To Your Heart・ヒューマノイド・(持っている時の)BRAND NEW SKY でランク3を叩き(何も押さない)、最後まで進んで結果の表に戻る。表には曲とランクごとの成績が出て、別の曲へ替えると空に戻る(曲をまたいで混ざらない)
  - 保存のキー(`mh_*`)に書き込まない(落ちた時の見張りの記録は試し打ちと関係なく書かれるので除いた)
- 見ていないこと: 音そのもの(撮るブラウザでは鳴った音を聞けない)。Close To Your Heart(20秒の区切りの前後)と BRAND NEW SKY(140秒の区切りの前後)で、曲の先頭が混ざらない・区切りで切れないかは、実機で耳で確かめてほしい

## 写真(左=今・右=直し)

- [list-390x844.jpg](list-390x844.jpg) / [list-320x568.jpg](list-320x568.jpg): 試し打ちの画面(左は Sheriruth だけ・右は曲を選べる)
- [play-390x844.jpg](play-390x844.jpg) / [play-320x568.jpg](play-320x568.jpg): Close To Your Heart と BRAND NEW SKY のランク3の演奏(曲の途中の比べる区間から鳴る)
- [result-390x844.jpg](result-390x844.jpg) / [result-320x568.jpg](result-320x568.jpg): 叩き終わった後の表(曲ごとの成績)
