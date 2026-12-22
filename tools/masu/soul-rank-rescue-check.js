require('../shared-serve');
// 魂格を持つのに超越していないマスモンの救済(11-masu-progression.jsx の buildSoulRankRescue・60-app.jsx の起動時)を見張る。
//   ① 計算: 対象だけを直す・ほかの個体は1文字も変えない・確かな経験値だけ足す・もう一度通しても変わらない
//   ② 本物のゲーム: 起動で1回だけ直り、写しが残り、お知らせが1回だけ出て、続きを育てられる・書けないときは何も変えない
const fs = require('fs');
const { chromium } = require('playwright');
const { loadDyeModule } = require('../harness');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const api = loadDyeModule();
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const cap400 = api.totalBondXpForLevel(400), cap600 = api.totalBondXpForLevel(600);
const base = (id, more) => ({ id, baseId: 'Mocchi', name: id, bondXp: 5000, colors: [], levelCap: 30, rebirthCount: 0, reincarnateCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], fusionHistory: [], createdAt: 1, ...more });
const fused = (level, xp, count = 0) => ({ subName: '副', subBaseId: 'Suezo', subBondLevel: level, xpGained: xp, inherited: false, inheritedReincarnateCount: count, timestamp: 2 });
const BIG = Math.floor((cap400 + cap600) / 2);
const stuck = (id, more) => base(id, { bondXp: cap400, levelCap: 400, rebirthCount: 3, soulRankStage: 1, fusionHistory: [fused(40, 900), fused(560, BIG), fused(30, 700)], ...more });
const list = () => [base('ふつう'), base('超越済み', { transcended: true, levelCap: 600, soulRankStage: 1, rebirthCount: 35, bondXp: cap400 }), stuck('止まった')];

console.log('① 計算');
{
  const src = list(), r = api.buildSoulRankRescue(src), one = r.nextMasuMons[2];
  check('対象は1体だけ。ほかの個体はそのまま', r.changed && r.before.length === 1 && r.nextMasuMons[0] === src[0] && r.nextMasuMons[1] === src[1]);
  check('超越済み・Lv上限600・限界突破35回になる', one.transcended === true && one.levelCap === 600 && one.rebirthCount === 35 && one.soulRankStage === 1);
  check('足りない限界突破の回数ぶん、固有技ポイントが入る(3回→35回で32)', one.uniqueSkillPoints === 32 && api.buildSoulRankRescue([stuck('z', { rebirthCount: 35, uniqueSkillPoints: 4 })]).nextMasuMons[0].uniqueSkillPoints === 4);
  check('原因の合体から後ろの分だけ、確かな経験値が入る', one.bondXp === BIG + 700, `${cap400} → ${one.bondXp}`);
  check('名前・見た目・技・合体の記録は変わらない', ['id', 'baseId', 'name', 'colors', 'statPoints', 'inheritedUniques', 'fusionHistory', 'uniqueSkillLevels'].every((k) => JSON.stringify(one[k]) === JSON.stringify(src[2][k])));
  check('もう一度通しても変わらない', api.buildSoulRankRescue(r.nextMasuMons).changed === false);
  const rec = api.reconcileMasuPoints(one);
  check('起動時の補いを2回通しても、強化ポイントが増え続けない', JSON.stringify(api.reconcileMasuPoints(rec)) === JSON.stringify(rec));
  const only = (label, more) => { const x = api.buildSoulRankRescue([stuck('x', more)]).nextMasuMons[0]; check(`${label}: 経験値は足さず、上限と超越だけ直す`, x.bondXp === cap400 && x.transcended && x.levelCap === 600); };
  only('原因の合体を言い切れない(候補が2つ)', { fusionHistory: [fused(560, BIG), fused(450, BIG)] });
  only('副が魂格を持っていたと言い切れない', { fusionHistory: [fused(480, BIG)] });
  only('転生した副が混ざっている', { fusionHistory: [fused(560, BIG), fused(200, 500, 2)] });
  only('主が転生している', { reincarnateCount: 1 });
  only('記録が無い', { fusionHistory: undefined });
  const high = api.buildSoulRankRescue([stuck('y', { soulRankStage: 5, fusionHistory: [fused(990, 1e15)] })]).nextMasuMons[0];
  check('魂格Ⅴなら上限1000。経験値は上限で止まる', high.levelCap === 1000 && high.bondXp === api.totalBondXpForLevel(1000));
}

(async () => {
  console.log('② 本物のゲーム');
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const open = async (context) => {
    const page = await context.newPage();
    await page.goto(process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 40000 });
    await page.evaluate(() => document.querySelector('button[aria-label="トップ画面へ進む"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(1200);
    return page;
  };
  const make = async (fail = false) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) }); });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.addInitScript(({ masus, fail }) => {
      if (fail) { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mh_masu_level_rescue_backup_v1' && v !== 'null') throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; }
      if (localStorage.getItem('mh_gold')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true);
      put('mh_breeder_name', '救済の確かめ'); put('mh_breeder_icon', 'Mocchi'); put('mh_gold', 123); put('mh_masu_mons', masus);
    }, { masus: list(), fail });
    await context.addInitScript(eventStorySeed());
    return context;
  };
  const read = (page, k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), k);
  try {
    const context = await make();
    let page = await open(context);
    const saved = await read(page, 'mh_masu_mons'), backup = await read(page, 'mh_masu_level_rescue_backup_v1');
    check('起動で直り、直す前の写しが残る', saved[2].transcended === true && saved[2].levelCap === 600 && backup.length === 1 && backup[0].soulRankStage === 1 && !backup[0].transcended);
    check('ダイヤは動かない', (await read(page, 'mh_gold')) === 123);
    // 先に出ている窓を閉じていくと、最後に1枚だけ出る
    check('ほかの窓が開いている間は出ない', !(await page.$('[data-soul-rank-rescue-notice]')));
    for (let i = 0; i < 30 && !(await page.$('[data-soul-rank-rescue-notice]')); i++) {
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && /^(あとで読む|閉じる|受け取る|とじる|OK|スキップ|あとで)/.test((x.textContent || '').trim())).pop(); if (b) b.click(); });
      await page.waitForTimeout(500);
    }
    const text = await page.evaluate(() => document.querySelector('[data-soul-rank-rescue-notice]')?.innerText || '');
    check('お知らせに、直ったマスモンの名前と上限が出る', text.includes('止まった') && text.includes('上限 Lv.600') && !text.includes('ふつう'), text.replace(/\s+/g, ' '));
    if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/rescue.png` });
    await page.evaluate(() => [...document.querySelectorAll('[data-soul-rank-rescue-notice] button')].pop().click());
    const grown = await page.evaluate((id) => { const m = window.__APP('getMasuMon')(id); return { now: masuBondLevelInfo(m).level, next: masuBondLevelInfo(applyBondXpGain(m, 5e6).masu).level }; }, '止まった');
    check('続きを育てられる(Lv.400 より先へ上がる)', grown.now > 400 && grown.next > grown.now, `Lv.${grown.now} → ${grown.next}`);
    // 見る場所がちがっても、同じ個体の強さは同じ計算から出る
    const power = await page.evaluate((id) => { const m = window.__APP('getMasuMon')(id); return [monsterPowerOf(mergeMasuIntoMon(m)), rankingMasuDetail(m).power]; }, '止まった').catch((e) => String(e.message).split('\n')[0]);
    check('ランキングへ送る写しの総合力が、手元と同じ', Array.isArray(power) && power[0] > 0 && power[0] === power[1], JSON.stringify(power));
    const after = JSON.stringify(await read(page, 'mh_masu_mons'));
    await page.close(); page = await open(context); await page.waitForTimeout(2500);
    check('開き直しても、2度直さず、お知らせも出ない', JSON.stringify(await read(page, 'mh_masu_mons')) === after && !(await page.$('[data-soul-rank-rescue-notice]')));
    await context.close();
    const broken = await make(true); page = await open(broken);
    const kept = await read(page, 'mh_masu_mons');
    check('写しを書けないときは直さず、印も付けない(次に開いたときにやり直す)', !kept[2].transcended && !(await read(page, 'mh_masu_level_rescue_v1')));
    await broken.close();
  } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
