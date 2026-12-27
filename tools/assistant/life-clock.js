// 助手ライフの検査を、時刻の変わり目(22:00 など)をまたがせずに開く道具。
//
//   const { settleClock } = require('./life-clock');
//   const page = await browser.newPage(…); await settleClock(page);   // ページを開く(goto)前に呼ぶ
//
// 【なぜ要るか】助手の居場所・寝起きは、ちょうどの時刻に変わる(寝る 21〜3時・起きる 5〜10時・時間帯の区切り)。
//   検査の途中でまたぐと、先に見た場面と後で見た場面が食い違う。2026-12-27 22:00 に、地図⑨と家具④が CI の別々の台で同時に赤になった。
// 【すること】次のちょうどの時刻まで15分を切っている時だけ、ページの時計を20分もどして始める(時計はそのまま進む)。
//   それ以外の時は何もしない。いつ回しても同じ時刻に固定すると、ほかの時間帯の様子を見なくなるので、固定にはしない。
// LIFE_CLOCK=2026-12-27T21:59:15+09:00 … いまがその時刻だった事にする(手元で確かめる用)
// LIFE_CLOCK_MARGIN=0 … もどさない(またいだ時の赤を手元で出す用)
'use strict';
const HOUR = 3600000, MARGIN = 15 * 60000, BACK = 20 * 60000;
// いま(ms)から、始める時刻(ms)を返す。日本時間もちょうどの時刻は同じなので、時差は考えなくてよい
const settledTime = (now, margin = MARGIN) => (margin > 0 && HOUR - (now % HOUR) < margin ? now - BACK : now);
// ページの Date だけを、決まった分ずらす(ページの中で動く)。
//   page.clock は使わない。タイマーまで差し替わり、動きのコマを測る項目(家具⑥の仲良し度の札)が、時刻と関係なく赤になった
const shiftDate = (shift) => {
  const D = Date;
  window.Date = new Proxy(D, {
    construct: (t, args, target) => (args.length ? Reflect.construct(t, args, target) : Reflect.construct(t, [t.now() + shift], target)),
    apply: (t) => new t(t.now() + shift).toString(),
    get: (t, key) => (key === 'now' ? () => t.now() + shift : Reflect.get(t, key)),
  });
};
const settleClock = async (page) => {
  const set = process.env.LIFE_CLOCK ? Date.parse(process.env.LIFE_CLOCK) : NaN;
  const now = Number.isFinite(set) ? set : Date.now();
  const margin = process.env.LIFE_CLOCK_MARGIN === undefined ? MARGIN : Number(process.env.LIFE_CLOCK_MARGIN) * 60000;
  const time = settledTime(now, margin);
  const shift = time - Date.now();
  if (Number.isFinite(set) || time !== now) await page.addInitScript(shiftDate, shift);
  return time;
};
module.exports = { settleClock, settledTime };
