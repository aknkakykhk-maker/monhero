// フロリエルの「花開く意志」の写真を撮り、実際の画面で花・ガッツが動くかも書き出す(前後の比べ用)。
//   node tools/battle/floriel-support-shoot.js <classic|tactics> <出す先のフォルダ> [ゲームの置き場所]
const path = require('path');
const fs = require('fs');
const { openTacticsBattle } = require('./lib/tactics-battle-page');
const { openCardBattle } = require('./lib/card-battle-page');
const [mode, out, root = path.join(__dirname, '..', '..')] = process.argv.slice(2);
const SIZES = [['390tate', 390, 844], ['320tate', 320, 568], ['390yoko', 844, 390], ['320yoko', 568, 320]];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const port = 9100 + (process.pid % 700);
  const ids = ['Floriel', 'Melody', 'Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro'];
  const open = mode === 'classic' ? openCardBattle : openTacticsBattle;
  const b = await open({ root: path.resolve(root), port, hero: process.env.HERO || 'フロリエル', storage: { mh_unlocked_monsters: ids, mh_monster_roster: ids, mh_tactics_intro_seen_v1: true } });
  if (b.skip) { console.log(b.skip); return; }
  const { page } = b;
  const shots = async (name) => { for (const [k, width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(out, `${name}-${k}.png`) }); } await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400); };
  const state = () => page.evaluate(() => ({ turn: (document.body.innerText.match(/TURN\s*(\d+)/) || [])[1],
    marks: [...document.querySelectorAll('[data-ex-effect*="lower"],[data-ex-effect="chip:floriel"],[data-stack-mark="flower"]')].map((e) => (e.querySelector('img') ? '[絵]' : '') + e.textContent.trim()),
    chips: [...document.querySelectorAll('[data-battle-buffs] [aria-label]')].map((e) => e.getAttribute('aria-label')).filter((t) => t.includes('花')),
    guts: (document.body.innerText.match(/\d+\s*\/\s*\d+/g) || []).slice(0, 8) }));
  try {
    console.log('戦いに入れた:', b.inBattle);
    if (!b.inBattle) { console.log((await page.evaluate(() => document.body.innerText)).slice(0, 500)); await page.screenshot({ path: path.join(out, 'stuck.png') }); return; }
    await page.evaluate(() => { window.__pops = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { const t = (n.textContent || '').trim(); if (/花/.test(t) && t.length < 60) window.__pops.push(t); }))).observe(document.body, { childList: true, subtree: true }); });
    console.log('始め', JSON.stringify(await state()));
    await shots('1-start');
    for (let turn = 0; turn < 2; turn += 1) {
      const before = (await state()).turn;
      const idx = await page.evaluate(() => [...document.querySelectorAll('[data-hand-card]')].findIndex((c) => /guard/.test(c.getAttribute('data-card-type') || '') && c.getAttribute('data-card-usable') !== 'false'));
      if (idx >= 0) {
        await page.locator('[data-hand-card]').nth(idx).click({ timeout: 8000 });
        await page.waitForTimeout(500);
        // 1体だけのときは置き先が自動で決まる。決まっていないときだけ枠を押す
        if (await page.evaluate(() => !!document.querySelector('[data-battle-action]')?.disabled)) { await page.evaluate(() => [...document.querySelectorAll('button[data-slot-index]')].find((x) => x.querySelector('img'))?.click()); await page.waitForTimeout(400); }
      }
      await page.evaluate(() => document.querySelector('[data-battle-action]')?.click());
      for (let k = 0; k < 40; k += 1) { await page.waitForTimeout(400); if ((await state()).turn !== before) break; }
      await page.waitForTimeout(1200);
      console.log(`ガード${idx >= 0 ? 'あり' : 'なし'}の後`, JSON.stringify(await state()));
    }
    await shots('2-guard');
    await page.evaluate(() => document.querySelector('[data-battle-buff-toggle="open"]')?.click());
    await page.waitForTimeout(400);
    await shots('3-detail');
    console.log('出た文', JSON.stringify(await page.evaluate(() => [...new Set(window.__pops)])));
    console.log('画面のエラー', b.errors.length, b.errors.slice(0, 2).join(' / '));
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
