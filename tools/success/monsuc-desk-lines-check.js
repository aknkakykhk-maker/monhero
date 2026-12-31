// 2026-12-30 社長がOKした3場面×8人。台本を勝手に言い換えない。
'use strict';
const assert = require('assert/strict');
const E = require('../../monster-hero/data/monhero-success-script-engine.js');
const S = require('../../docs/progress/player-raise/script/turn-desk-1230.js').MONSUC_DESK_1230;
const exact =
{
  "erubin": {
    "turn.cup.desk": "出てみたい大会、あるかな？ 体力と相談しながら、ゆっくり決めようね",
    "turn.cup.none": "今月は出られるのが無いみたいだね。その分、じっくり育てよっか",
    "turn.shugyo.choose": "どの技を覚えたい？ 2つ選ぶと超修行になるよ。組み合わせ、考えるの楽しいよね笑"
  },
  "mua": {
    "turn.cup.desk": "大会、どれ出る？ 賞品もチェックしとこ✨",
    "turn.cup.none": "今月は出れる大会ないっぽい💦 トレーニングがんばろ！",
    "turn.shugyo.choose": "覚えたい技、えらんでね♪ 2つえらんだら超修行だよ！"
  },
  "atsu": {
    "turn.cup.desk": "お、大会あるじゃん。どれで暴れる？笑",
    "turn.cup.none": "今月は出れるのないな。鍛えとくか！",
    "turn.shugyo.choose": "どの技いく？ 2つ入れたら超修行な。欲張っちゃえ笑"
  },
  "kiki": {
    "turn.cup.desk": "出られる大会がありまつ。一気に勝ちに行きましょう",
    "turn.cup.none": "今月は出られないでつね。力をためておきましょう",
    "turn.shugyo.choose": "覚えたい技を選んでください。2つなら超修行でつ"
  },
  "kyuko": {
    "turn.cup.desk": "出られる大会、並べといたよぉ。どれなら勝てるか見よ笑",
    "turn.cup.none": "今月はお休みだねぇ。次に向けて仕込んどこ",
    "turn.shugyo.choose": "どの技で組む？ 2つ選ぶと超修行だよぉ笑"
  },
  "sorashido": {
    "turn.cup.desk": "出られる大会をまとめておきました。体力も計算に入れてくださいね笑",
    "turn.cup.none": "今月は出られる大会がないですね。次の月に合わせて組み直しましょう",
    "turn.shugyo.choose": "覚えたい技を選んでください。2つ入れると超修行になります！"
  },
  "momosuke": {
    "turn.cup.desk": "どの大会で目立っちゃう？ ももはどこでも応援するよ♡",
    "turn.cup.none": "今月は出番なしかぁ。次のために可愛く強くなろ♡",
    "turn.shugyo.choose": "覚えたい技えらんで！ 2つ入れたら超修行だよ w"
  },
  "dra": {
    "turn.cup.desk": "出られる大会があるぞ。体力を見て決めるんだ",
    "turn.cup.none": "今月は出られないな。こういう時に鍛えておくんだ",
    "turn.shugyo.choose": "覚えたい技を選んでくれ。2つなら超修行だ。おでが見ててやる"
  }
}
;
(async () => {
  assert(await E.load(E.ASSTS));
  for (const row of S) assert.equal(row.t, exact[row.who][row.id.replace(/\.[^.]+$/, '')]);
  for (const aid of E.ASSTS) for (const bond of [1, 2, 3, 4, 8, 9, 15, 16, 20]) {
    const ctx = { id:'check', aid, bond, turn:17, mon:'モッチー', cup:'大会' };
    for (const [scene,text] of Object.entries(exact[aid])) {
      const line = E.say(scene, ctx);
      assert.equal(line.who, aid); assert.equal(line.t, text);
    }
    const before = E.say('turn.cup.before', ctx);
    assert.equal(before.who, aid); assert(before.t);
  }
  console.log('OK: 社長承認の24文をそのまま、8人×9段階・既存大会前台詞');
})().catch(e => { console.error(e); process.exitCode=1; });
