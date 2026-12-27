// お知らせの画面で、畳んである所(遊びの札・直した所・前の更新・もっと見る)を全部ひらく(2026-12-27 r1226-181)。
//   遊びごとの札は、ひらくまで中の題を描かない。項目を数える・探す検査は、先にこれを通す。
//   scope … この中だけひらく / past:false … 「前の更新」はひらかない
//   ひらくだけでは既読にならない(題を押した時だけ)。
const unfoldNews = (page, { scope = '[data-changelog-list]', past = true } = {}) => page.evaluate(async ([q, withPast]) => {
  for (let i = 0; i < 120; i++) {
    const more = [...document.querySelectorAll(`${q} [data-news-fold][aria-expanded="false"],${q} [data-news-more]`)].filter(b => withPast || !(b.dataset.newsFold || '').startsWith('past:'));
    if (!more.length) return true;
    more.forEach(b => b.click());
    await new Promise(r => setTimeout(r, 40));
  }
  return false;
}, [scope, past]);
module.exports = { unfoldNews };
