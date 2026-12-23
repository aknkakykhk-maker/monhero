// 戦いの画面を読む検査の共通部品。いまの画面と、新しいタクティクスの画面(71-tactics-clear.jsx・全画面の一新の印が入)のどちらでも同じように読む(2026-12-23)
'use strict';
// 「TURN 3/20」(いまの画面)・「ターン 3/20」(新しい画面)から、いまのターンを読む。無ければ null
const TURN_RE = /(?:TURN|ターン) ?(\d+)\/\d+/;
const turnOf = (text) => { const m = String(text).replace(/\s+/g, ' ').match(TURN_RE); return m ? Number(m[1]) : null; };
// バトルの記録を開く。新しい画面では「調べる」の中にある
const openBattleLog = async (page) => {
  const viaLook = await page.evaluate(() => { const b = document.querySelector('[data-battle-log-button]') || document.querySelector('[data-tactics-clear-look]'); if (b) b.click(); return !!b && b.hasAttribute('data-tactics-clear-look'); });
  if (viaLook) await page.locator('[data-tc-look="log"]').click({ timeout: 3000 }).catch(() => {});
};
// CLEAR=1 を付けて回すと、公開の印が切でも新しい画面で確かめられる(印を入れた端末と同じ)。page.goto の前に呼ぶ
const useClearIfAsked = async (page) => { if (process.env.CLEAR === '1') await page.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1')); };
// 新しいタクティクスの画面か
const isClear = (page) => page.evaluate(() => !!document.querySelector('[data-tactics-clear]'));
// 新しい画面の、味方の枠の印を読む。kind … cookie・note(溜まる物の数)/ exTurns(その子のEXの残りターン)。{ count, inSlot, last } か null。読むのは画面に見えている物だけ
const clearSlotMark = (page, slot, kind) => page.evaluate(([i, k]) => {
  const box = document.querySelector(`button[data-slot-index="${i}"]`), a = box && box.getBoundingClientRect();
  const inside = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.left >= a.left - 0.5 && b.right <= a.right + 0.5 && b.top >= a.top - 0.5 && b.bottom <= a.bottom + 0.5; };
  if (!box) return null;
  if (k === 'exTurns') { const e = box.querySelector('[data-tactics-ex-mark]'), m = e && e.textContent.match(/^EX中 (\d+)$/); return m ? { count: Number(m[1]), inSlot: inside(e), last: e.getAttribute('data-ex-last') === 'true' } : null; }
  const fx = box.querySelector('[data-tactics-clear-fx]'), m = fx && (fx.getAttribute('aria-label') || '').match(new RegExp(`${{ cookie: 'クッキー', note: '黒音符' }[k]}[^、]*×(\\d+)`));
  return m ? { count: Number(m[1]), inSlot: [...fx.children].every(inside) } : null;
}, [slot, kind]);
// 新しい画面の「全員の強化」を開いて、並んでいる文を読んで閉じる(「🍪6/10」などの札は、ここに移った)
const clearTeamText = async (page) => {
  await page.evaluate(() => document.querySelector('[data-battle-buff-toggle]')?.click()); await page.waitForTimeout(400);
  const t = await page.evaluate(() => (document.querySelector('[data-tactics-clear-sheet="buffs"]')?.innerText || '').replace(/\s+/g, ' '));
  await page.evaluate(() => [...document.querySelectorAll('[data-tactics-clear-sheet] button')].find((b) => /閉じる/.test(b.textContent))?.click()); await page.waitForTimeout(300);
  return t;
};
// 「WAVE ▼」を押した窓の文(モード・難易度・点)。いまの画面では上の帯に出ている物が、新しい画面ではここに移った
const clearWaveText = async (page) => {
  await page.evaluate(() => document.querySelector('[data-tactics-clear-wave]')?.click()); await page.waitForTimeout(400);
  const t = await page.evaluate(() => (document.querySelector('[data-tactics-clear-sheet="wave"]')?.innerText || '').replace(/\s+/g, ' '));
  await page.evaluate(() => [...document.querySelectorAll('[data-tactics-clear-sheet] button')].find((b) => /閉じる/.test(b.textContent))?.click()); await page.waitForTimeout(300);
  return t;
};
// 行動回数 { used, limit }。いまの画面は「Action Cards 1/3」、新しい画面は行動のボタンの中の印(読み上げは「カード 1/3」・塗られた印の数)
//   カードを出せずに「ターンを進める」になっている時は、印が無い。上限は「WAVE ▼」の窓の「1ターンに使えるカード N枚」で読む
const actionCardsOf = async (page) => {
  const got = await actionCardsShown(page); if (got || !(await isClear(page)) || await page.locator('[data-battle-card-count]').count()) return got;
  const m = (await clearWaveText(page)).match(/1ターンに使えるカード\s*(\d+)枚/); return m ? { used: 0, limit: Number(m[1]) } : null;
};
const actionCardsShown = (page) => page.evaluate(() => {
  const c = document.querySelector('[data-tactics-clear] [data-battle-card-count]');
  const m = c ? (c.getAttribute('aria-label') || '').match(/カード (\d+)\/(\d+)/) : document.body.innerText.match(/Action Cards\s*(\d+)\/(\d+)/i);
  if (!m) return null;
  // 見えている印の数が、読み上げと食い違っていれば読めなかったことにする
  if (c && (c.children.length !== Number(m[2]) || [...c.children].filter((e) => e.classList.contains('on')).length !== Number(m[1]))) return null;
  return { used: Number(m[1]), limit: Number(m[2]) };
});
// 勇者モンのステータスの窓を開く。新しい画面では「調べる」の中
const openStatus = async (page) => {
  if (await isClear(page)) { await page.locator('[data-tactics-clear-look]').dispatchEvent('click'); await page.locator('[data-tc-look="status"]').click({ timeout: 5000 }); }
  else await page.locator('button[aria-label="勇者モンのステータス"]').dispatchEvent('click');
};
module.exports = { openStatus, clearWaveText, actionCardsOf, TURN_RE, turnOf, openBattleLog, useClearIfAsked, isClear, clearSlotMark, clearTeamText };
