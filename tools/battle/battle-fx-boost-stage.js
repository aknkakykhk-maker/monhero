// 技の演出の強化を、本物の戦いの画面で動かす手伝い(撮る道具・測る道具・検査が使う)。
//   openBoostBattle … プロモードの戦いまで進めた本物の画面。setup で使う子・技・敵のライフを差し替え、fire で1ターン打つ
//   ★差し替えるのは、この検査用のブラウザの中だけ。ゲームのファイル・保存・通信には触れない(Supabase は空の返事)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path');
const { serve, loadPlaywright } = require('./lib/tactics-battle-page');
const { pickProParty } = require('./lib/pro-party-pick');
const ROOT = path.resolve(__dirname, '../..');
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// ページの中で使う道具。BattleScreen の props から、いまの手札・枠・敵・ターンの実行を取り出す
const inPage = () => {
  // いま画面に出ている側の木を、根もとからたどる(DOM から上へたどると、ひとつ前の props を拾うことがある)
  let host = null;
  const props = () => {
    if (!host || !host.isConnected) host = [document.getElementById('root'), ...document.querySelectorAll('body *')].find((e) => e && Object.keys(e).some((k) => k.startsWith('__reactContainer')));
    if (!host) return null;
    const root = host[Object.keys(host).find((k) => k.startsWith('__reactContainer'))].stateNode.current, L = [root];
    while (L.length) { const f = L.pop(); if (f.memoizedProps && f.memoizedProps.processTurn) return f.memoizedProps; if (f.sibling) L.push(f.sibling); if (f.child) L.push(f.child); }
    return null;
  };
  window.__bt = { props,
    // team = [{ slot, mon, colors }] / hp = 敵のライフ / dist
    setup({ team, hp }) {
      const P = props();
      team.forEach(({ slot, mon, colors }) => { const base = P.slots[slot] || P.slots.find(Boolean), m = ALL_PLAYER_MONSTERS[mon], next = { ...base, ...m, name: m.name, colors: colors || null }; if (P.slots[slot]) { Object.keys(P.slots[slot]).forEach((k) => delete P.slots[slot][k]); Object.assign(P.slots[slot], next); } else P.slots[slot] = next; if (P.tacticsUnits && !P.tacticsUnits[slot]) P.tacticsUnits[slot] = { ...P.tacticsUnits.find(Boolean), id: mon }; else if (P.tacticsUnits) P.tacticsUnits[slot].id = mon; });
      if (hp) { P.enemy.hp = hp; P.enemy.maxHp = Math.max(P.enemy.maxHp, hp); }
      P.setCardAssignments((a) => ({ ...a })); return P.slots.map((s) => s && s.id);
    },
    // cards = [{ slot, name, unique, crit }] を手札の先頭から順に差し替える
    cards(list) { const P = props(); list.forEach((c, i) => { const h = P.hand[i], u = !!c.unique; Object.keys(h).forEach((k) => { if (k !== 'uid') delete h[k]; }); Object.assign(h, { name: c.name, type: u ? 'unique' : 'atk', monId: u ? c.mon : undefined, mult: 1, baseMult: 1, crit: c.crit ? 9999 : 0, icon: '', baseGuts: 0, guts: 0, evoLevel: 0, names: u ? [c.name] : undefined, effectDesc: '' }); }); P.setCardAssignments((a) => ({ ...a })); },
    fire(list) { const P = props(); window.__btDone = false; const E = list.map((c, i) => ({ card: P.hand[i], handIndex: i, slotIdx: c.slot })); return P.processTurn(E); },
    // 敵と、次に出す技を差し替えて、敵の番だけを進める(本物の処理のまま)。act = normal sweep rush pierce special allout roar regen charge pierceCharge
    async foe({ id, act = 'normal', slot = 0, extra = {} }) {
      const P = props(), find = (v) => { const L = [document.getElementById('root')].map((e) => e[Object.keys(e).find((k) => k.startsWith('__reactContainer'))].stateNode.current); while (L.length) { const f = L.pop(); let h = f.memoizedState; for (let n = 0; h && typeof h === 'object' && 'next' in h && n < 4000; n++, h = h.next) if (h.memoizedState === v && h.queue && h.queue.dispatch) return h.queue.dispatch; if (f.sibling) L.push(f.sibling); if (f.child) L.push(f.child); } return null; };
      const T = { roar: 'ROAR', regen: 'REGEN', charge: 'CHARGE', pierceCharge: 'PIERCE_CHARGE', special: 'SPECIAL' }, setE = find(P.enemy), setI = find(P.enemyIntent); if (!setE || !setI) throw new Error('敵か予告の入れ物が見つからない');
      if (id && P.enemy.id !== id) { const D = (typeof TACTICS_ENEMY_DATA !== 'undefined' && TACTICS_ENEMY_DATA[id]) || ENEMY_DATA[id] || {}; setE({ ...P.enemy, specialMovie: undefined, ...D, id, hp: P.enemy.hp, maxHp: P.enemy.maxHp, ...extra }); }
      const v = ['sweep', 'rush', 'pierce', 'allout'].includes(act) ? act : undefined;
      setI({ type: T[act] || 'ATTACK', variant: v, label: (typeof BATTLE_FX_BOOST_FOES !== 'undefined' && BATTLE_FX_BOOST_FOES[id || P.enemy.id] && BATTLE_FX_BOOST_FOES[id || P.enemy.id][act] || [act])[0], value: 10, mult: 1, hits: act === 'rush' ? 3 : 1, target: slot, targetSlot: slot, targetsAll: act === 'allout' || (act === 'special' && (id || P.enemy.id) === 'AwakenedMoo') || undefined, ...(act === 'sweep' ? { sweepDist: slot } : {}) });
      await new Promise((r) => setTimeout(r, 350)); return props().enemyIntent;
    },
    state() { const P = props(); return P && { busy: P.isBusy, boost: P.attackAnim && P.attackAnim.boost, anim: !!P.attackAnim, hp: P.enemy && P.enemy.hp, turn: P.turnCount, speed: P.battleSpeed }; },
  };
};

async function openBoostBattle({ port, boost = true, viewport = { width: 390, height: 844 }, dpr = 2, hero = 'ライガー', clock = false, soft = true, storage = {}, args = [], classic = false, raid = '' } = {}) { // raid = 'jack' か 'xmas'(デバッグの画面から、レイドのバトルを始める)
  // classic = 5つの遊び。true か遊び方の名前(challenge pro quick …)
  const pw = loadPlaywright(), server = await serve(ROOT, port), browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: [...GL, ...args] });
  const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: dpr }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await ctx.addInitScript(([pairs, b, s]) => { window.__mhBattleFxBoostSoft = s; window.__mhBattleFxBoostElement = true; if (b) window.__mhBattleFxBoostPreview = true; for (const [k, v] of Object.entries(pairs)) localStorage.setItem(k, v); }, [{
    mh_breeder_name: '"検査ブリーダー"', mh_breeder_icon: '"🐣"', mh_onboarded: 'true', mh_tutorial_seen_v1: 'true', mh_battle_tutorial_seen_v1: 'true', mh_battle_tutorial_guide_shown_v1: 'true', mh_masu_migrated: 'true',
    mh_inherited_unique_level_compensation_v1: 'true', mh_inherited_unique_level_compensation_pending_v1: 'false', ...storage }, boost, soft]);
  if (clock) await page.clock.install();
  const close = async () => { await browser.close().catch(() => {}); server.close(); };
  try {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    await page.waitForTimeout(400);
    if (raid) {
      await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click'); await page.waitForTimeout(500);
      await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click'); await page.waitForTimeout(700);
      await page.locator('footer button[aria-label=""]').dispatchEvent('click'); await page.waitForTimeout(700);
      await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click'); await page.waitForTimeout(400); await page.locator('[data-debug-raid-jack]').dispatchEvent('click'); await page.waitForTimeout(1200);
      await page.locator(raid === 'xmas' ? '[data-raid-xmas-fight-start]' : '[data-raid-fight-start]').dispatchEvent('click'); await page.waitForSelector('[data-battle-stage]', { timeout: 20000 });
    } else {
    await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click');
    await page.locator(`[data-battle-system="${classic ? 'systemClassic' : 'systemTactics'}"]`).dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-battle-mode]').first().waitFor({ timeout: 15000 });
    const click = (words) => page.waitForFunction((w) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(w) && !x.disabled); if (b) b.click(); return !!b; }, words, { timeout: 8000 });
    if (classic) { await page.waitForTimeout(1400); await page.evaluate((m) => { const L = [...document.querySelectorAll('[data-battle-mode]')], c = L.find((x) => x.dataset.battleMode === m) || L[0]; [...c.querySelectorAll('button')].find((x) => /難易度を選ぶ|選ぶ|挑戦/.test(x.textContent)).click(); }, typeof classic === 'string' ? classic : 'challenge'); } else await page.evaluate(() => { const L = [...document.querySelectorAll('[data-battle-mode="tacticsPro"]')], b = [...(L[Math.floor(L.length / 2)] || L[0]).querySelectorAll('button')].find((x) => x.textContent.includes('難易度を選ぶ')); b.click(); });
    await click('この難易度で挑戦');
    if (!classic || classic === 'pro') { await page.waitForSelector('[data-pro-party]', { timeout: 15000 }); const err = await pickProParty(page, hero); if (err) throw new Error(err); } else await page.waitForTimeout(1200);
    for (let i = 0; i < 40; i++) {
      if (await page.evaluate(() => /WAVE 1\/10/.test(document.body.innerText) && !!document.querySelector('[data-battle-stage]'))) break;
      await page.evaluate((h) => { const L = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled), b = L.find((x) => /^(習得する|強化する)$/.test(x.textContent.trim())) || L.find((x) => /新規習得|強化後/.test(x.textContent)) || L.find((x) => /出撃|バトル開始|この編成で|(?:始|はじ)める|^決定$|^確定$/.test(x.textContent.trim())) || L.find((x) => /^(零|近|中|遠)距離/.test(x.textContent.trim())) || L.find((x) => /^勇者モンに選ぶ$/.test(x.textContent.trim())) || L.find((x) => x.innerText.replace(/\s+/g, ' ').trim().startsWith(`${h} 総合力`)); if (b) b.click(); }, hero);
      await page.waitForTimeout(400);
    }
    }
    await page.evaluate(inPage);
    await page.waitForFunction(() => window.__bt.props() && !window.__bt.props().isBusy && window.__bt.props().hand.length, null, { timeout: 15000 });
    return { browser, ctx, page, errors, close };
  } catch (e) { if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT }).catch(() => {}); console.log(errors.slice(0, 3)); await close(); throw e; }
}
// 絵と焼きがそろうまで待つ
const waitReady = (page, list) => page.waitForFunction((L) => { const r = BATTLE_FX_BOOST.renderer, P = window.__bt.props(); return r && L.every((c) => battleFxBoostPlanOf({ mon: P.slots[c.slot], slotIndex: c.slot, attackerSkill: c.name, unique: !!c.unique, motionMs: 900, msOf: (v) => v })); }, list, { timeout: 8000 }).then(() => true, () => false);
module.exports = { openBoostBattle, waitReady, ROOT };
