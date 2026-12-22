// モンヒロサクセス 台本 下書き(2026-12-22 社長「お願い=能力ポイント10・3種類」): 助手からのお願い(みゅあ・あつ・きき)
// 出るのは公開の印 monsucWish の後ろだけ。回数・残りのターン・ごほうびの数は画面が出す(台詞では言わない)。形は README.md。
//   ask.train / ask.shugyo / ask.cup = お願い / a=引き受けた / b=断った(損はしない)/ done=かなった / miss=かなわなかった
const C = (id) => [{ id:`${id}.choice.a`, who:'choice', c:'a', t:'やってみる' }, { id:`${id}.choice.b`, who:'choice', c:'b', t:'今回はやめておく' }];
const MONSUC_SCRIPT_WISH = Object.freeze([
  { id:'ev.wish.ask.train.mua1', who:'mua', e:'wink', t:'ねぇねぇ、お願いしていい？ {mon}の{stat}、もうちょい伸びるとこ見たいんだけど！' },
  { id:'ev.wish.ask.train.mua1b', who:'mua', e:'happy', bond:[1,2], t:'あの、お願いがあるんです。{mon}の{stat}が伸びるところを、見てみたいです！' },
  { id:'ev.wish.ask.train.atsu1', who:'atsu', e:'normal', t:'ひとつ頼んでいいか？ {mon}の{stat}、ここで集中して鍛えときたいんだよ' },
  { id:'ev.wish.ask.train.kiki1', who:'kiki', e:'normal', t:'お願いがありまつ。{mon}の{stat}を、続けて鍛えてみませんか。きっと光りまつ' },
  ...C('ev.wish.ask.train'),
  { id:'ev.wish.ask.shugyo.mua1', who:'mua', e:'excited', t:'ね、修行行かない？ {mon}が新しい技きめるとこ、まぢ見たい！' },
  { id:'ev.wish.ask.shugyo.mua1b', who:'mua', e:'excited', bond:[1,2], t:'あの、修行に行きませんか？ {mon}が新しい技を決めるところ、見てみたいです！' },
  { id:'ev.wish.ask.shugyo.atsu1', who:'atsu', e:'excited', t:'そろそろ修行どうだ？ {mon}の技、もう1つ増やしたいんだよな' },
  { id:'ev.wish.ask.shugyo.kiki1', who:'kiki', e:'normal', t:'{mon}と、修行に行ってきてくれませんか。技が増えると、一撃の道も増えまつ' },
  ...C('ev.wish.ask.shugyo'),
  { id:'ev.wish.ask.cup.mua1', who:'mua', e:'excited', t:'お願い！ {mon}が大会で勝つとこ、客席から見たいの！ 応援ならまかせて✨' },
  { id:'ev.wish.ask.cup.mua1b', who:'mua', e:'excited', bond:[1,2], t:'お願いです！ {mon}が大会で勝つところを、客席から見たいです！ 応援はまかせてください✨' },
  { id:'ev.wish.ask.cup.atsu1', who:'atsu', e:'excited', t:'大会でひとつ、勝ちを取りにいかないか？ {mon}なら、いけると思うんだよ' },
  { id:'ev.wish.ask.cup.kiki1', who:'kiki', e:'excited', t:'大会で、{mon}の一撃を見せてほしいでつ。押し切るところを、みんなに見せましょ' },
  ...C('ev.wish.ask.cup'),
  { id:'ev.wish.a.mua1', who:'mua', e:'happy', c:'a', t:'やったー！ {mon}、いっしょにがんばろ♪' },
  { id:'ev.wish.a.mua1b', who:'mua', e:'happy', c:'a', bond:[1,2], t:'うれしいです！ {mon}、いっしょにがんばりましょうね♪' },
  { id:'ev.wish.a.atsu1', who:'atsu', e:'happy', c:'a', t:'助かる。{mon}、いっちょやるか！' },
  { id:'ev.wish.a.kiki1', who:'kiki', e:'happy', c:'a', t:'ありがとうございまつ♪♪ 私も、となりで見ていまつ' },
  { id:'ev.wish.b.mua1', who:'mua', e:'normal', c:'b', t:'おっけー、また今度ね！ 今やりたいこと優先でいこ♪' },
  { id:'ev.wish.b.mua1b', who:'mua', e:'normal', c:'b', bond:[1,2], t:'わかりました、また今度ですね！ 今やりたいことを優先しましょう♪' },
  { id:'ev.wish.b.atsu1', who:'atsu', e:'normal', c:'b', t:'了解。{name}の考えがあるなら、そっちでいこう' },
  { id:'ev.wish.b.kiki1', who:'kiki', e:'normal', c:'b', t:'わかりました。{name}の決めた道が、いちばんでつ' },
  { id:'ev.wish.done.mua1', who:'mua', e:'excited', t:'お願い、かなえてくれたの！？ {name}も{mon}も、まぢ大好き！✨' },
  { id:'ev.wish.done.mua1b', who:'mua', e:'excited', bond:[1,2], t:'お願いを、かなえてくれたんですか！？ {name}も{mon}も、大好きです！✨' },
  { id:'ev.wish.done.atsu1', who:'atsu', e:'excited', t:'きっちりやってくれたな。さすがだわ、{name}。{mon}も最高だぞ！' },
  { id:'ev.wish.done.kiki1', who:'kiki', e:'excited', t:'かなえてくれたんでつね。{name}と{mon}に頼んで、よかったでつ ( ˘ω˘)9グッ!' },
  { id:'ev.wish.miss.mua1', who:'mua', e:'happy', t:'ううん、ぜんぜんいいの！ いっしょに考えてくれただけでうれしいもん♪' },
  { id:'ev.wish.miss.mua1b', who:'mua', e:'happy', bond:[1,2], t:'いいえ、大丈夫です！ いっしょに考えてくれただけで、うれしいです♪' },
  { id:'ev.wish.miss.atsu1', who:'atsu', e:'happy', t:'気にすんなって。そういう時もある。また頼むわ笑' },
  { id:'ev.wish.miss.kiki1', who:'kiki', e:'happy', t:'だいじょうぶでつ。気にかけてくれたこと、ちゃんと見ていました' },
]);
if (typeof module !== 'undefined') module.exports = { MONSUC_SCRIPT_WISH };
