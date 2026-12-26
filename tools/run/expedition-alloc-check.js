#!/usr/bin/env node
// 遠征の「絆を分ける」の自由を、本物のゲームで見る(社長 r1226-059・060)
//   1. 「均等」に直して戻り、「全部受け取る」を押すと、直した割合で配られる(前は、前に受け取った時の割合のまま配っていた)
//   2. 空きがあるのに0%のままのモンスターが編成に居る時は、1度だけ分ける画面へ寄せて知らせる。そのまま受け取ったら、次からは止めない
//   3. 上限のモンスターに割合を入れたままでも受け取れて、覚える割合は変わらない
//   4. 残り0でも「＋」が押せて、いちばん多いモンスターから移る。「クリア」の後の長押しで、1体に100%
//   5. 編成外のマスモンは、見出し・検索・並べ替えで選べる
//   node tools/run/expedition-alloc-check.js     ONLY=fixed,zero で、その場面だけ
'use strict';
process.env.PORT = process.env.PORT || '8961';
const fs = require('fs'), path = require('path'), Module = require('module'), { loadDyeModule } = require('../harness');
const ROOT = path.resolve(__dirname, '..', '..'), file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'), only = (process.env.ONLY || '').split(',').filter(Boolean), X = loadDyeModule();
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail && !ok ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright'));
const D = 'GrandMaster', LV = [['Mocchi', 786], ['Suezo', 896], ['Golem', 700], ['Tiger', 832], ['Ham', 767], ['Pixie', 785], ['Monol', 700], ['Oboro', 685]], ids = LV.map((_, i) => `q${i}`), EVEN = Object.fromEntries(ids.map((id) => [id, 12.5])), ZERO = { q0: 37.5, q1: 12.5, q3: 12.5, q4: 12.5, q5: 12.5, q7: 12.5 };
// open=false … Lv.700 の2体が上限(700)で止まっている / true … 魂格が上がって上限800
const mons = (open) => [...LV.map(([baseId, lv], i) => ({ id: `q${i}`, baseId, name: `編成${i}`, bondXp: X.totalBondXpForLevel(lv), rebirthCount: 40, createdAt: 1, statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, transcended: true, soulRankStage: lv > 800 ? 4 : lv === 700 && !open ? 2 : 3, levelCap: lv > 800 ? 900 : lv === 700 && !open ? 700 : 800, soulPointMaxReachedLevel: lv })),
  ...['ミント', 'ソラ', 'ベル'].map((name, i) => ({ id: `x${i}`, baseId: LV[i][0], name, bondXp: X.totalBondXpForLevel(100 + i * 50), rebirthCount: 35, levelCap: 400, createdAt: 2, statPoints: { hp: 0, atk: 0, def: 0, guts: 0 } }))];
const game = (open, alloc) => {
  const trip = { v: 1, started: true, pace: { [D]: 30000 }, pool: { [D]: { laps: 40, units: 40 } }, total: { trips: 3, laps: 10, ms: 1e7 }, prefs: { policy: 'growth', difficulty: D, free: true, alloc }, since: { ms: 1e6 } };
  const auto = { strategy: 'random', allies: [1, 2, 3].map((n) => ({ rosterEntry: `masu:q${n}`, slot: null })), breakthroughReserve: { gold: 0, psyche: 0 }, quickRun: { heroRosterEntry: 'masu:q0', distance: 2, difficulty: D, autoStart: false } };
  const seed = `put('mh_gold', 1000); window.__mhExpeditionPreview = true; put('mh_masu_mons',${JSON.stringify(mons(open))}); put('mh_masu_migrated',true); put('mh_breeder_xp',30000000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_monster_roster',${JSON.stringify(ids.map((id) => `masu:${id}`))}); put('mh_expedition_v1',${JSON.stringify(trip)}); put('mh_expedition_tutorial_v1',{ v: 1, seen: true, opened: true, home: true }); put('mh_auto_settings_v1',${JSON.stringify(auto)});`;
  const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${src.replace("put('mh_gold', 1000);", () => seed)}\nmodule.exports={serve,boot};`, file); return m.exports;
};
const until = (p, fn, arg = null, ms = 30000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true).catch(() => false), wait = (p, q) => until(p, (x) => !!document.querySelector(x), q);
const tap = async (p, q) => { await until(p, (x) => { const b = document.querySelector(x); return b && !b.disabled; }, q); return p.evaluate((x) => { const b = document.querySelector(x); if (!b || b.disabled) return false; b.click(); return true; }, q); };
const say = async (p, t) => { await until(p, (x) => [...document.querySelectorAll('.al button')].some((b) => b.textContent === x && !b.disabled), t); await p.evaluate((x) => [...document.querySelectorAll('.al button')].find((b) => b.textContent === x).click(), t); };
const saved = (p) => p.evaluate(() => { const e = JSON.parse(localStorage.getItem('mh_expedition_v1')); return { bond: Object.fromEntries(JSON.parse(localStorage.getItem('mh_masu_mons')).map((m) => [m.id, m.bondXp])), prefs: e.prefs, trips: e.total.trips }; });
const refill = (p) => p.evaluate((d) => { const e = JSON.parse(localStorage.getItem('mh_expedition_v1')); e.pool = { [d]: { laps: 40, units: 40 } }; localStorage.setItem('mh_expedition_v1', JSON.stringify(e)); }, D);
const open = async (p) => { await tap(p, '[data-expedition-chip]'); await wait(p, '[data-expedition="get"]'); await until(p, () => { const b = document.querySelector('[data-expedition-same]'); return b && !b.disabled; }); };
const again = async (p) => { await refill(p); await p.evaluate(() => window.__mhExpeditionProbe.home()); await wait(p, '[data-expedition-chip]'); await open(p); };
const got = async (p, trips) => { await until(p, (n) => JSON.parse(localStorage.getItem('mh_expedition_v1')).total.trips > n, trips); return saved(p); };
const back = async (p) => { await p.evaluate(() => [...document.querySelectorAll('.xpd button')].find((b) => /受け取りへ戻る/.test(`${b.getAttribute('aria-label') || ''}${b.textContent}`)).click()); await wait(p, '[data-expedition="get"]'); };
const values = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-expedition-alloc-row]')].map((r) => [r.dataset.expeditionAllocRow, r.querySelector('[data-expedition-alloc-value]')?.dataset.expeditionAllocValue])));
const plus = (id) => `[data-expedition-alloc-row="${id}"] .pm:last-child`, note = (p) => p.evaluate(() => document.querySelector('[data-expedition-alloc-note]')?.textContent || '');
const SCENES = {
  fixed: [true, ZERO, async (p) => {
    await open(p); await tap(p, '[data-expedition-next]'); await wait(p, '[data-expedition="alloc"]'); await say(p, '均等'); await until(p, () => /^12\.5\//.test(document.querySelector('[data-expedition-alloc-row="q2"] [data-expedition-alloc-value]')?.dataset.expeditionAllocValue || ''));
    const a = await saved(p); await back(p); await tap(p, '[data-expedition-same]'); const b = await got(p, a.trips), gain = ids.map((id) => b.bond[id] - a.bond[id]);
    check('均等に直して戻り「全部受け取る」: 直した割合で配られる', gain[2] > 0 && gain[6] > 0 && Math.max(...gain) - Math.min(...gain) <= 8, gain.join());
    check('均等に直して戻り「全部受け取る」: 直した割合を覚える', JSON.stringify(b.prefs.alloc) === JSON.stringify(EVEN), JSON.stringify(b.prefs.alloc));
  }],
  zero: [true, ZERO, async (p) => {
    await open(p); const a = await saved(p); await tap(p, '[data-expedition-same]'); const moved = await wait(p, '[data-expedition="alloc"]'), same = await saved(p);
    check('0%のまま: 受け取る前に、分ける画面へ寄せて知らせる', moved && same.trips === a.trips && /2体が0%/.test(await note(p)), await note(p));
    await back(p); await tap(p, '[data-expedition-same]'); const b = await got(p, a.trips); check('0%のまま: 2度目は止めずに、そのまま受け取れる', b.trips === a.trips + 1 && b.bond.q2 === a.bond.q2 && b.bond.q0 > a.bond.q0);
    check('0%のまま: 決めた事として覚える', ['q2', 'q6'].every((id) => b.prefs.zero.includes(id)) && b.prefs.zero.length === 2, JSON.stringify(b.prefs.zero));
    await again(p); await tap(p, '[data-expedition-same]'); const c = await got(p, b.trips); check('0%のまま: 次からは止めない', c.trips === b.trips + 1);
  }],
  full: [false, EVEN, async (p) => {
    await open(p); await tap(p, '[data-expedition-next]'); await wait(p, '[data-expedition="alloc"]'); await wait(p, '[data-expedition-alloc-row="q7"]'); const v = await values(p), text = await note(p);
    check('上限の混ざった割合: 上限の2体は0、ほかへ回る', v.q2 === '12.5/0' && v.q6 === '12.5/0' && Number(v.q0.split('/')[1]) > 25000 && /上限で入らない/.test(text), `${JSON.stringify(v)} ${text}`);
    const a = await saved(p), ok = await tap(p, '[data-expedition-claim]'), b = await got(p, a.trips), sum = ids.reduce((s, id) => s + b.bond[id] - a.bond[id], 0);
    check('上限の混ざった割合: 受け取れて、合計が合う', ok && sum === Object.values(v).reduce((s, x) => s + Number((x || '0/0').split('/')[1]), 0) && b.bond.q2 === a.bond.q2, String(sum));
    check('上限の混ざった割合: 覚える割合は変わらず、上限で入らなかった物は「決めた0%」に数えない', JSON.stringify(b.prefs.alloc) === JSON.stringify(EVEN) && b.prefs.zero.length === 0, JSON.stringify(b.prefs));
  }],
  plus: [true, ZERO, async (p) => {
    await open(p); await tap(p, '[data-expedition-next]'); await wait(p, '[data-expedition="alloc"]'); await tap(p, plus('q2')); await until(p, () => /^5\//.test(document.querySelector('[data-expedition-alloc-row="q2"] [data-expedition-alloc-value]').dataset.expeditionAllocValue));
    let v = await values(p); check('残り0の「＋」: いちばん多いモンスターから5%移る', /^5\//.test(v.q2) && /^32\.5\//.test(v.q0) && /^12\.5\//.test(v.q1), JSON.stringify(v));
    await say(p, 'クリア'); await until(p, () => document.querySelector('[data-expedition-claim]').disabled); check('クリア: 全部0%になり、受け取れない', Object.values(await values(p)).every((x) => /^0\//.test(x)) && /まだ決めていない/.test(await note(p)));
    const at = await p.locator(plus('q3')).boundingBox(); await p.mouse.move(at.x + 20, at.y + 20); await p.mouse.down(); await until(p, () => /^100\//.test(document.querySelector('[data-expedition-alloc-row="q3"] [data-expedition-alloc-value]').dataset.expeditionAllocValue)); await p.mouse.up(); await p.waitForTimeout(150);
    v = await values(p); check('「＋」の長押し: 残り全部が1体に入る(離しても変わらない)', /^100\//.test(v.q3) && !(await p.evaluate(() => document.querySelector('[data-expedition-claim]').disabled)), JSON.stringify(v));
  }],
  out: [true, EVEN, async (p) => {
    await open(p); await tap(p, '[data-expedition-next]'); await wait(p, '[data-expedition="alloc"]'); check('編成外: 見出しに数が出る', await p.evaluate(() => document.querySelector('[data-expedition-alloc-out]')?.dataset.expeditionAllocOut) === '3');
    const list = () => p.evaluate(() => [...document.querySelectorAll('[data-expedition-alloc-out] ~ .row')].map((r) => r.dataset.expeditionAllocRow).join()), lv = await list(); await say(p, '空き順'); const room = await list(); check('編成外: Lv順と空き順で並ぶ', lv === 'x2,x1,x0' && room === 'x0,x1,x2', `${lv} ${room}`);
    await p.fill('.xpd .out input', 'ソラ'); await until(p, () => document.querySelectorAll('[data-expedition-alloc-out] ~ .row').length === 1); check('編成外: 名前で探せる・編成の8体は残る', await list() === 'x1' && Object.keys(await values(p)).length === 9);
  }],
};
(async () => {
  const { chromium } = require('playwright'), list = Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k)), server = await game(true, EVEN).serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    await Promise.all([0, 1, 2].map(async () => { while (list.length) { const [name, [cap, alloc, run]] = list.shift(), { page, fatal } = await game(cap, alloc).boot(browser, false, undefined, D); await run(page).catch((e) => check(`${name}: 最後まで動く`, false, e.message.slice(0, 200))); check(`${name}: エラーが出ない`, fatal.length === 0, fatal.join(' / ')); await page.close(); } }));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
