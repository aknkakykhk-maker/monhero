#!/usr/bin/env node
// 遠征の受け取りで、上限のモンスターを先に自動限界突破してから絆を配る(社長 r1226-083)
//   計算(ブラウザなし・乱数): 合計が変わらない・入った数と使った数が合う・OFF は突破しない・固定Lv/ブリーダーLvの半分/Lv.400 をこえない・残す数を割らない・元の値を書き換えない・余りが残るのは、もう突破できない時だけ
//   本物の画面: 出した数(回数・ダイヤ・虹のプシュケー)と、本当に使った数・入った絆が同じ(おまかせ・自由・残す数あり)/ 周の数を減らした時の「全部なら」/ 途中で保存できなければ、全部が受け取る前のまま
//   node tools/run/expedition-autobreak-check.js     ONLY=calc,auto で、その場面だけ・SHOT_DIR=… で止め絵も撮る
'use strict';
process.env.PORT = process.env.PORT || '8967';
const fs = require('fs'), path = require('path'), vm = require('vm'), Module = require('module'), { loadDyeModule } = require('../harness');
const ROOT = path.resolve(__dirname, '..', '..'), file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'), only = (process.env.ONLY || '').split(',').filter(Boolean), SHOT = process.env.SHOT_DIR || '', X = loadDyeModule(), PSY = X.BREAKTHROUGH_ITEM_ID;
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail && !ok ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const xpCache = new Map(), breederXpFor = (lv) => { if (!xpCache.has(lv)) { let lo = 0, hi = 1e13; while (lo < hi) { const c = Math.floor((lo + hi) / 2); if (X.levelInfo(c).level >= lv) hi = c; else lo = c + 1; } xpCache.set(lv, lo); } return xpCache.get(lv); };

const calc = () => {
  const env = { out: {}, Math, JSON, Number, Object, Array, String, Promise, Date, Map, Set, console, window: {}, ...Object.fromEntries(['buildAutoRepeatBreakthroughs', 'applyBondXpGain', 'cappedBondXp', 'masuBondLevelInfo', 'ownedItemCount', 'BREAKTHROUGH_ITEM_ID'].filter((k) => X[k] !== undefined).map((k) => [k, X[k]])) };
  if (!env.cappedBondXp) env.cappedBondXp = (m, gain, max) => X.applyBondXpGain(m, gain, max).masu.bondXp;
  vm.createContext(env); vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/45-expedition-core.jsx'), 'utf8')}\nout.plan=expeditionBondPlan;out.free=expeditionFreeBond;out.auto=expeditionAutoBond;`, env);
  let seed = 20261226; const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), bad = new Map(), seen = { 突破: 0, 続けて突破: 0, 余り: 0, 前より入る: 0 }, no = (name, ok) => { if (!ok) bad.set(name, (bad.get(name) || 0) + 1); };
  for (let run = 0; run < 900; run++) {
    const n = ri(1, 8), masus = Array.from({ length: n + 2 }, (_, k) => { const c = ri(0, 36), cap = X.breakthroughLevelCap(c), mode = ['off', 'follow', 'follow', 'fixed'][ri(0, 3)]; return X.normalizeMasuProgression({ id: `m${k}`, baseId: 'Mocchi', name: 'x', bondXp: X.totalBondXpForLevel(R() < .6 ? cap : ri(1, cap)), rebirthCount: c, levelCap: cap, statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, autoRepeatBreakthroughMode: mode, autoRepeatBreakthroughLevel: mode === 'fixed' ? [100, 150, 200, 400][ri(0, 3)] : 0 }); });
    const awards = masus.slice(0, n).map((m) => ({ masuId: m.id, gain: Math.floor(10 ** (2 + R() * 6) / n) })), total = awards.reduce((s, a) => s + a.gain, 0), free = R() < .5, alloc = {};
    if (free) { let left = 100; for (const m of masus) if (R() < .7 && left > 0) { const v = Math.min(left, ri(1, 50)); alloc[m.id] = v; left -= v; } if (left) alloc.m0 = (alloc.m0 || 0) + left; }
    const lv = [120, 300, 500, 700, 800, 1000][ri(0, 5)], cap = R() < .8 ? lv : Math.ceil(lv / ri(2, 4)), o = { awards, free, alloc, masuMons: masus, cap, gold: ri(0, 5e6), psyche: ri(0, 400), breederXp: breederXpFor(lv), reserveGold: R() < .5 ? ri(0, 1e6) : 0, reservePsyche: R() < .5 ? ri(0, 50) : 0 };
    const raw = JSON.stringify(o), p = env.out.plan(o), old = free ? env.out.free(total, alloc, masus, cap, awards) : env.out.auto(awards, masus, cap), left = free ? p.left : p.rest, used = p.broke || { count: 0, gold: 0, psyche: 0 };
    let count = 0, gold = 0, psyche = 0;
    masus.forEach((m, k) => {
      const q = p.masus[k], times = q.rebirthCount - m.rebirthCount, gain = p.gains[m.id] || 0; count += times; if (times > 1) seen.続けて突破++;
      for (let z = 0; z < times; z++) { gold += X.masuRebirthCost(X.breakthroughLevelCap(m.rebirthCount + z)); psyche += X.breakthroughItemCost(m.rebirthCount + z + 1); }
      no('配る数と、入った絆が同じ', q.bondXp - m.bondXp === gain && gain >= 0); no('絆が入らないモンスターは突破しない', gain > 0 || !times);
      if (times) { no('OFF のモンスターは突破しない', m.autoRepeatBreakthroughMode !== 'off'); no('Lv.400・ブリーダーLvの半分をこえない', q.levelCap <= 400 && q.levelCap <= lv / 2); no('固定Lvをこえない', m.autoRepeatBreakthroughMode !== 'fixed' || q.levelCap <= m.autoRepeatBreakthroughLevel); }
    });
    seen.突破 += count; if (left > 0) seen.余り++; if (p.rest < old.rest) seen.前より入る++;
    no('元の値を書き換えない', raw === JSON.stringify(o)); no('配った数＋余り＝合計', Object.values(p.gains).reduce((s, v) => s + v, 0) + p.rest === total); no('前より余りが増えない', p.rest <= old.rest);
    no('回数・ダイヤ・虹のプシュケーが、1回ずつの費用の合計と同じ', count === used.count && gold === used.gold && psyche === used.psyche); no('残すダイヤ・残す虹のプシュケーを割らない', !count || (o.gold - gold >= o.reserveGold && o.psyche - psyche >= o.reservePsyche));
    if (left > 0 && cap === lv) { const again = X.buildAutoRepeatBreakthroughs({ masuIds: masus.filter((m) => p.gains[m.id]).map((m) => m.id), masuMons: p.masus, gold: o.gold - gold, ownedItems: { [PSY]: o.psyche - psyche }, breederXp: o.breederXp, reserveGold: o.reserveGold, reservePsyche: o.reservePsyche }); no('余りが残るのは、もう突破できない時だけ', !again.succeededMasuIds.length); }
    if (masus.every((m) => m.autoRepeatBreakthroughMode === 'off')) no('全部 OFF なら、今までの配り方と同じ', JSON.stringify(p.gains) === JSON.stringify(old.gains) && !p.broke);
  }
  check('計算: 乱数900通りで食い違いが無い', !bad.size, [...bad].map((x) => x.join(' ')).join(' / ')); check(`計算: 見たい場面が十分に出ている(${Object.entries(seen).map((x) => x.join(' ')).join('・')})`, Object.values(seen).every((v) => v >= 50));
};

let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright')); if (SHOT) src = src.replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
// q0 勇者・q1〜q3 供・q4〜q7 控え。q0〜q3 は上限で止まっている。q3 だけ自動限界突破が OFF
const D = 'GrandMaster', CAPS = [10, 12, 8, 10, 14, 6, 9, 11], ids = CAPS.map((_, i) => `q${i}`), EVEN = Object.fromEntries(ids.map((id) => [id, 12.5]));
const mons = CAPS.map((c, i) => { const cap = X.breakthroughLevelCap(c); return { id: `q${i}`, baseId: ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro'][i], name: `編成${i}`, bondXp: X.totalBondXpForLevel(i < 4 ? cap : cap - 3), rebirthCount: c, levelCap: cap, createdAt: 1, statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, autoRepeatBreakthroughMode: i === 3 ? 'off' : 'follow', autoRepeatBreakthroughLevel: 0 }; });
const game = ({ free = false, gold = 9e8, reserve = 0, laps = 200 }) => {
  const trip = { v: 1, started: true, pace: { [D]: 30000 }, pool: { [D]: { laps, units: laps } }, total: { trips: 3, laps: 10, ms: 1e7 }, prefs: { policy: 'growth', difficulty: D, free, alloc: free ? EVEN : {} }, since: { ms: 1e6 } };
  const auto = { strategy: 'random', allies: [1, 2, 3].map((n) => ({ rosterEntry: `masu:q${n}`, slot: null })), breakthroughReserve: { gold: reserve, psyche: 0 }, quickRun: { heroRosterEntry: 'masu:q0', distance: 2, difficulty: D, autoStart: false } };
  const seed = `put('mh_gold', ${gold}); window.__mhExpeditionPreview = true; put('mh_owned_items',{ ${JSON.stringify(PSY)}: 90000 }); put('mh_masu_mons',${JSON.stringify(mons)}); put('mh_masu_migrated',true); put('mh_breeder_xp',${breederXpFor(900)}); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_monster_roster',${JSON.stringify(ids.map((id) => `masu:${id}`))}); put('mh_expedition_v1',${JSON.stringify(trip)}); put('mh_expedition_tutorial_v1',{ v: 1, seen: true, opened: true, home: true }); put('mh_auto_settings_v1',${JSON.stringify(auto)});`;
  const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${src.replace("put('mh_gold', 1000);", () => seed)}\nmodule.exports={serve,boot};`, file); return m.exports;
};
const until = (p, fn, arg = null, ms = 30000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true).catch(() => false), wait = (p, q) => until(p, (x) => !!document.querySelector(x), q);
const tap = async (p, q) => { await until(p, (x) => { const b = document.querySelector(x); return b && !b.disabled; }, q); return p.evaluate((x) => { const b = document.querySelector(x); if (!b || b.disabled) return false; b.click(); return true; }, q); };
const open = async (p) => { await tap(p, '[data-expedition-chip]'); await wait(p, '[data-expedition="get"]'); await until(p, () => { const b = document.querySelector('[data-expedition-same]'); return b && !b.disabled; }); };
const KEYS = ['mh_gold', 'mh_owned_items', 'mh_masu_mons', 'mh_breeder_xp', 'mh_expedition_v1', 'mh_breeder_points'], saved = (p) => p.evaluate(([keys, psy]) => { const j = (k) => JSON.parse(localStorage.getItem(k) || 'null'), m = j('mh_masu_mons'), e = j('mh_expedition_v1'); return { raw: Object.fromEntries(keys.map((k) => [k, k === 'mh_expedition_v1' ? JSON.stringify([e.pool, e.prefs, e.total.trips]) : localStorage.getItem(k)])), gold: j('mh_gold'), psyche: j('mh_owned_items')[psy], xp: j('mh_breeder_xp'), bond: Object.fromEntries(m.map((x) => [x.id, x.bondXp])), breaks: Object.fromEntries(m.map((x) => [x.id, x.rebirthCount])), alloc: e.prefs.alloc, trips: e.total.trips }; }, [KEYS, PSY]);
const line = (p, all = false) => p.evaluate((q) => { const e = document.querySelector(`.xpd [${q}]`), m = e && e.textContent.match(/自動限界突破 ([\d,]+)回ダイヤ −([\d,]+)・プシュケー −([\d,]+)/); return m ? m.slice(1).map((v) => Number(v.replace(/,/g, ''))) : null; }, all ? 'data-expedition-break-all' : 'data-expedition-break');
const goods = (p) => p.evaluate(() => [...document.querySelectorAll('.xpd .rw b')].map((e) => Number(e.textContent.replace(/[^0-9]/g, '')))), claimed = async (p, trips) => { await until(p, (n) => JSON.parse(localStorage.getItem('mh_expedition_v1')).total.trips > n, trips); await p.waitForTimeout(400); return saved(p); };
const sum = (o) => Object.values(o).reduce((s, v) => s + v, 0), shot = async (p, name) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); for (const [w, h] of (process.env.SIZES ? JSON.parse(process.env.SIZES) : [[844, 390], [390, 844], [320, 568]])) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(450); await p.screenshot({ path: path.join(SHOT, `${name}-${w}x${h}.png`) }); } };
// 画面の数 n=[回数, ダイヤ, プシュケー]・受け取る物 g と、受け取る前後の保存を比べる
const same = (name, n, g, a, b) => { check(`${name}: 出した回数・ダイヤ・虹のプシュケーと、本当に使った数が同じ`, !!n && n[0] > 0 && sum(b.breaks) - sum(a.breaks) === n[0] && a.gold + g[1] - b.gold === n[1] && a.psyche + g[3] - b.psyche === n[2], JSON.stringify([n, g, a.gold, b.gold, a.psyche, b.psyche, sum(a.breaks), sum(b.breaks)])); check(`${name}: 絆の合計が、全部入る`, sum(b.bond) - sum(a.bond) === g[2], `${sum(b.bond) - sum(a.bond)} / ${g[2]}`); };
const SCENES = {
  auto: [{}, async (p) => {
    await open(p); const a = await saved(p), g = await goods(p), n = await line(p); check('おまかせ: 周の数を減らしていない時は、「全部なら」を出さない', !!n && await line(p, true) === null); await shot(p, '減らしていない');
    await tap(p, '[data-expedition-same]'); const b = await claimed(p, a.trips); same('おまかせ', n, g, a, b);
    check('おまかせ: 上限のモンスターが何回か突破して、自分の分を受け取る', b.breaks.q0 - a.breaks.q0 > 1 && b.bond.q0 - a.bond.q0 > b.bond.q4 - a.bond.q4, JSON.stringify(b.breaks)); check('おまかせ: OFF のモンスターは突破しない', b.breaks.q3 === a.breaks.q3 && b.bond.q3 === a.bond.q3);
  }],
  free: [{ free: true }, async (p) => {
    await open(p); const a = await saved(p), g = await goods(p), first = await line(p); await tap(p, '[data-expedition-next]'); await wait(p, '[data-expedition="alloc"]'); const n = await line(p), v = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-expedition-alloc-row]')].map((r) => [r.dataset.expeditionAllocRow, Number(r.querySelector('[data-expedition-alloc-value]').dataset.expeditionAllocValue.split('/')[1])]))); check('自由: 受け取る画面と分ける画面で、同じ数が出る', !!n && JSON.stringify(first) === JSON.stringify(n), JSON.stringify([first, n])); await shot(p, '分ける画面');
    await tap(p, '[data-expedition-claim]'); const b = await claimed(p, a.trips); same('自由', n, g, a, b); check('自由: 1体ずつの数も、画面と同じ', ids.every((id) => b.bond[id] - a.bond[id] === v[id]), JSON.stringify(v)); check('自由: 覚えている割合は変わらない', JSON.stringify(b.alloc) === JSON.stringify(EVEN));
  }],
  reserve: [{ gold: 100000, reserve: 1000000, laps: 400 }, async (p) => {
    await open(p); const a = await saved(p), g = await goods(p), n = await line(p); await tap(p, '[data-expedition-next]'); await wait(p, '[data-expedition="alloc"]'); await tap(p, '[data-expedition-claim]'); const b = await claimed(p, a.trips);
    check('残すダイヤ: 出した数と使った数が同じで、残す数を割らない', (!n ? sum(b.breaks) === sum(a.breaks) : sum(b.breaks) - sum(a.breaks) === n[0] && a.gold + g[1] - b.gold === n[1]) && b.gold >= 1000000, JSON.stringify([n, g, a.gold, b.gold]));
    check('残すダイヤ: 残す数の手前で止まり、突破が途中で終わっている', !!n && n[0] > 0 && b.gold < 1000000 + 50000, JSON.stringify([n, g, b.gold, b.breaks]));
  }],
  less: [{}, async (p) => {
    await open(p); const a = await saved(p), g = await goods(p), n = await line(p); await p.fill('[data-expedition-count]', '20'); await p.evaluate(() => document.activeElement.blur()); await until(p, () => !!document.querySelector('[data-expedition-break-all]')); const few = await line(p), all = await line(p, true); await shot(p, '減らした時');
    for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); const hid = await p.evaluate(() => ['[data-expedition-break]', '[data-expedition-break-all]', '.dfr', '[data-expedition-same]', '[data-expedition-next]'].filter((q) => { const e = document.querySelector(`.xpd ${q}`), r = e && e.getBoundingClientRect(); return !r || r.bottom > innerHeight || r.right > innerWidth || [0.05, 0.95].some((y) => { const o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y); return !o || !(e.contains(o) || o.contains(e) || (e.closest('.brks') && e.closest('.brks').contains(o))); }); }).concat(document.querySelector('.xpd [data-expedition-break-all]').getBoundingClientRect().top < document.querySelector('.xpd [data-expedition-break]').getBoundingClientRect().bottom - 1 ? ['2行が重なる'] : [])); check(`周の数を減らした時 ${w}×${h}: 突破の2行も、難易度も、下のボタンも隠れない`, !hid.length, hid.join()); } await p.setViewportSize({ width: 390, height: 844 });
    check('周の数を減らした時: 「全部なら」に、全部の時の数が出る', JSON.stringify(all) === JSON.stringify(n) && (!few || few[0] < n[0]), JSON.stringify([few, all, n])); await tap(p, '[data-expedition-same]'); const b = await claimed(p, a.trips); same('周の数を減らして「全部受け取る」', all, g, a, b);
  }],
  ...Object.fromEntries(['mh_masu_mons', 'mh_gold', 'mh_owned_items', 'mh_expedition_v1'].map((key) => [`save-${key}`, [{}, async (p) => {
    await open(p); const a = await saved(p); await p.evaluate((k) => { const set = Storage.prototype.setItem; let hit = 0; Storage.prototype.setItem = function (name, v) { if (name === k && !window.__saveOk && !hit++) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, name, v); }; }, key);
    await tap(p, '[data-expedition-same]'); const told = await until(p, () => /端末に保存できませんでした/.test(document.querySelector('.xpd')?.innerText || '')), b = await saved(p); check(`${key} を保存できない: 知らせて、絆・ダイヤ・虹のプシュケー・たまった周が全部もとのまま`, told && JSON.stringify(a.raw) === JSON.stringify(b.raw), `${told} ${KEYS.filter((k) => a.raw[k] !== b.raw[k])}`);
    await p.evaluate(() => { window.__saveOk = true; }); const g = await goods(p), n = await line(p); await tap(p, '[data-expedition-same]'); const c = await claimed(p, a.trips); same(`${key} を保存できなかった後のやり直し`, n, g, a, c);
  }]])),
};
(async () => {
  if (!only.length || only.includes('calc')) calc();
  const { chromium } = require('playwright'), list = Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k)); if (!list.length) process.exit(failed ? 1 : 0);
  const server = await game({}).serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all([0, 1, 2].map(async () => { while (list.length) { const [name, [opt, run]] = list.shift(), { page, fatal } = await game(opt).boot(browser, false, undefined, D); await run(page).catch((e) => check(`${name}: 最後まで動く`, false, e.message.slice(0, 200))); check(`${name}: エラーが出ない`, fatal.length === 0, fatal.join(' / ')); await page.close(); } })); } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
