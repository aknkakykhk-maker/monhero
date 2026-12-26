#!/usr/bin/env node
// 遠征だけの編成(45-expedition-team.jsx・社長 r1223-946・971)を、計算と本物のゲームで見る(約1分)
//   1. 変える前は、AUTO設定の編成のまま動く(顔ぶれ・絆の分け方)。見ただけでは何も書かない
//   2. 変えた後は、遠征を変えても AUTO設定は動かず、AUTO設定を変えても遠征は動かない。たまった周も減らない・増えない
//   3. 無い・壊れている・勇者モンが居ない時は AUTO設定へ戻り、供モンだけ居ない時は、その1体だけ「おまかせ」。保存は書き換えない
//   4. 力だめしは遠征の編成で戦い、ふだんの周回は AUTO設定の編成で戦う
//   5. 保存できない時は、知らせて画面に残り、前の編成のまま
//   node tools/run/expedition-team-check.js     ONLY=before,after で、その場面だけ
'use strict';
process.env.PORT = process.env.PORT || '8949';
const fs = require('fs'), path = require('path'), vm = require('vm'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), KEY = 'mh_expedition_team_v1', AUTO = 'mh_auto_settings_v1', file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'), only = (process.env.ONLY || '').split(',').filter(Boolean);
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail && !ok ? ` — ${detail}` : ''}`); if (!ok) failed++; };
// ---- 計算(枠の入れ替え) ----
const part = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/45-expedition-team.jsx'), 'utf8'), ctx = {}; vm.createContext(ctx);
vm.runInContext(`${part.slice(part.indexOf('const expeditionTeamPut'), part.indexOf('const EXPEDITION_TEAM_CSS'))}\nthis.E = { expeditionTeamPut, expeditionTeamDistance, expeditionTeamReady };`, ctx);
const E = ctx.E, D = (hero, a, b, c) => ({ v: 1, hero, distance: 1, difficulty: 'Normal', allies: [a, b, c].map((rosterEntry, i) => ({ rosterEntry, slot: i })) }), names = (d) => [d.hero, ...d.allies.map((x) => x.rosterEntry)].join();
check('枠: 居ないモンスターは入れるだけ・別の枠に居れば入れ替わる', names(E.expeditionTeamPut(D('a', 'b', 'c', null), 0, 'z')) === 'z,b,c,' && names(E.expeditionTeamPut(D('a', 'b', 'c', null), 0, 'c')) === 'c,b,a,' && names(E.expeditionTeamPut(D('a', 'b', 'c', null), 3, 'b')) === 'a,,c,b');
check('枠: 勇者モンの枠は空にならない・供モンは「おまかせ」に戻せる', names(E.expeditionTeamPut(D('a', 'b', null, null), 0, null)) === 'a,b,,' && names(E.expeditionTeamPut(D('a', 'b', null, null), 2, 'a')) === 'a,b,,' && names(E.expeditionTeamPut(D('a', 'b', null, null), 1, null)) === 'a,,,');
check('枠: 距離は枠ごとに持ち、モンスターを替えても残る', E.expeditionTeamPut(E.expeditionTeamDistance(D('a', 'b', 'c', null), 2, 3), 2, 'z').allies[1].slot === 3 && !E.expeditionTeamReady({ ...D('a'), distance: null }) && !E.expeditionTeamReady(D(null)));
// ---- 本物のゲーム ----
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright'));
const MONS = [['Mocchi', 'もちまる'], ['Suezo', 'スエ'], ['Golem', 'ガンタ'], ['Tiger', 'シロ'], ['Ham', 'ハムキチ'], ['Pixie', 'ルル'], ['Monol', 'モノ'], ['Oboro', 'オボロ']].map(([baseId, name], i) => ({ id: `q${i}`, baseId, name, bondXp: 90000, rebirthCount: 40, levelCap: 400, createdAt: 1, autoRepeatBreakthroughMode: 'off', statPoints: { hp: 1e6, atk: 1e5, def: 1e5, guts: 200 } }));
const TRIP = { v: 1, started: true, pace: { Normal: 72000 }, pool: { Normal: { laps: 246.2, units: 276 } }, total: { trips: 11, laps: 2100, ms: 1e8 }, prefs: { policy: 'growth', difficulty: 'Normal' }, since: { ms: 1e7 } };
const auto = { strategy: 'random', allies: [1, 2, 3].map((n) => ({ rosterEntry: `masu:q${n}`, slot: null })), breakthroughReserve: { gold: 0, psyche: 0 }, quickRun: { heroRosterEntry: 'masu:q0', distance: 2, difficulty: 'Normal', autoStart: false } };
const own = (hero, allies = ['masu:q5', 'masu:q6', 'masu:q7']) => ({ v: 1, hero, distance: 1, difficulty: 'Normal', allies: allies.map((rosterEntry) => ({ rosterEntry, slot: null })) });
const seeded = (raw = null, id = 'Normal') => {
  const seed = `put('mh_gold', 1000); window.__mhExpeditionPreview = true; put('mh_masu_mons',${JSON.stringify(MONS)}); put('mh_masu_migrated',true); put('mh_breeder_xp',50000000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_monster_roster',${JSON.stringify(MONS.map((m) => `masu:${m.id}`))}); put('mh_expedition_v1',${JSON.stringify({ ...TRIP, prefs: { ...TRIP.prefs, difficulty: id } })}); put('${AUTO}',${JSON.stringify({ ...auto, quickRun: { ...auto.quickRun, difficulty: id } })});${raw === null ? '' : `localStorage.setItem('${KEY}',decodeURIComponent('${encodeURIComponent(raw)}'));`}`;
  const code = src.replace("put('mh_gold', 1000);", () => seed), m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${code}\nmodule.exports={serve,boot};`, file); return m.exports;
};
// 待つ時間は決め打ちにしない(混んだ機械で落ちる)。押せるようになる・押した結果が出るまで待つ。出なければ、その後の確かめが NG になる
const until = (p, fn, arg = null, ms = 30000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true).catch(() => false);
const click = async (p, s) => { await until(p, (q) => { const b = document.querySelector(q); return b && !b.disabled; }, s); return p.evaluate((q) => { const b = document.querySelector(q); if (!b || b.disabled) return false; b.click(); return true; }, s); }, saved = (p, k) => p.evaluate((q) => localStorage.getItem(q), k), wait = (p, s, ms = 30000) => p.waitForSelector(s, { timeout: ms }).then(() => true).catch(() => false);
const openTeam = async (p) => { await wait(p, '[data-expedition-chip]', 40000); await click(p, '[data-expedition-chip]'); await wait(p, '[data-expedition="get"]'); await click(p, '[data-expedition-edit]'); return wait(p, '[data-expedition="team"]'); };
const shown = (p) => p.evaluate(() => [...document.querySelectorAll('[data-expedition-team-spot] .n')].map((e) => [...e.children].map((c) => c.textContent.trim()).join('/')).join());
const put = async (p, spot, entry, slot = null) => { for (const q of [`[data-expedition-team-spot="${spot}"]`, `[data-expedition-team-mon="${entry}"]`, ...(slot === null ? [] : [`[data-expedition-team-distance="${slot}"]`])]) { await click(p, q); await wait(p, `${q}[aria-pressed="true"]`); } };
const back = async (p) => { const was = await p.evaluate(() => document.querySelector('.xpd')?.dataset.expedition); await p.evaluate(() => [...document.querySelectorAll('.xpd button')].find((b) => /へ戻る/.test(`${b.getAttribute('aria-label') || ''}${b.textContent}`)).click()); await until(p, (v) => document.querySelector('.xpd')?.dataset.expedition !== v, was); };
const bonds = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mh_masu_mons')).map((m) => m.bondXp)), laps = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mh_expedition_v1')).pool.Normal.laps);
// 受け取って、だれに何割入ったか(勇者モン=1 として)
const claim = async (p) => { const a = await bonds(p); await click(p, '[data-expedition-same]'); await wait(p, '[data-expedition-return]'); const b = await bonds(p), d = b.map((v, i) => v - a[i]), top = Math.max(...d); return d.map((v) => (v / top).toFixed(1)).join(); };
const AUTO_SHOWN = '勇者 中距離/もちまる,供① 自動/スエ,供② 自動/ガンタ,供③ 自動/シロ';
const fallback = (name, raw, want) => [raw, async (p) => { await openTeam(p); const s = await shown(p); check(`${name}`, s.replace(/距離/g, '') === want.replace(/距離/g, '') && await saved(p, KEY) === raw, `${s} ${await saved(p, KEY)}`); }];
const SCENES = {
  before: [null, async (p) => {
    await openTeam(p); const s = await shown(p); check('変える前: AUTO設定の編成が出る', s.replace(/距離/g, '') === AUTO_SHOWN.replace(/距離/g, ''), s);
    await back(p); check('変える前: 見ただけでは何も書かない', await saved(p, KEY) === null && await saved(p, AUTO) === JSON.stringify(auto));
    const r = await claim(p); check('変える前: 絆は AUTO設定の勇者モン・供モンに多く入る', r === '1.0,0.5,0.5,0.5,0.3,0.3,0.3,0.3' || /^1\.0,0\.5,0\.5,0\.5,(0\.[0-4],?){4}$/.test(r), r);
  }],
  after: [null, async (p) => {
    await openTeam(p); const was = await laps(p), money = await saved(p, 'mh_gold'); await put(p, 0, 'masu:q4', 0); await put(p, 1, 'masu:q5'); await put(p, 2, 'masu:q6', 3); await put(p, 3, 'masu:q7'); await click(p, '[data-expedition-team-save]'); await wait(p, '[data-expedition="get"]'); await until(p, (k) => !!localStorage.getItem(k), KEY);
    const key = await saved(p, KEY), row = JSON.parse(key || 'null'); check('変えた後: 新しいキーにだけ入り、AUTO設定は1文字も変わらない', row && row.hero === 'masu:q4' && row.distance === 0 && row.allies.map((a) => `${a.rosterEntry}:${a.slot}`).join() === 'masu:q5:null,masu:q6:3,masu:q7:null' && await saved(p, AUTO) === JSON.stringify(auto), key);
    const now = await laps(p); check('変えた後: たまった周・ダイヤは変わらない', now >= was && now - was < 1 && await saved(p, 'mh_gold') === money, `${was} → ${now}`);
    await p.evaluate(() => window.__mhExpeditionProbe.go('MB_MANAGEMENT')); await until(p, () => [...document.querySelectorAll('button')].some((b) => b.offsetParent && /AUTO設定/.test(b.textContent))); await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /AUTO設定/.test(b.textContent)).click()); await wait(p, '#auto-ally-0'); await p.selectOption('#auto-ally-0', 'masu:q4'); await p.evaluate(() => [...document.querySelectorAll('[data-mh-screen] button')].find((b) => b.textContent.trim() === '決定').click()); await until(p, ([k, v]) => localStorage.getItem(k) !== v, [AUTO, JSON.stringify(auto)]);
    const a = JSON.parse(await saved(p, AUTO)); check('AUTO設定を変えても、遠征の編成は動かない', a.allies[0].rosterEntry === 'masu:q4' && a.quickRun.heroRosterEntry === 'masu:q0' && a.quickRun.difficulty === 'Normal' && await saved(p, KEY) === key, JSON.stringify(a));
    await p.evaluate(() => window.__mhExpeditionProbe.home()); await openTeam(p); const s = await shown(p); check('変えた後: 開き直しても、遠征の編成が出る', /ハムキチ.*ルル.*遠.*モノ.*オボロ/.test(s), s); await back(p);
    const r = await claim(p); check('変えた後: 絆は遠征の勇者モン・供モンに多く入る', /^(0\.[0-4],){4}1\.0,0\.5,0\.5,0\.5$/.test(r), r);
  }],
  broken: fallback('保存が途中で切れている: AUTO設定の編成で動き、保存を書き換えない', '{"v":1,"hero":"masu:q4","dist', AUTO_SHOWN),
  odd: fallback('保存の形が違う: AUTO設定の編成で動く', '{"v":1,"hero":7,"distance":"x","allies":{}}', AUTO_SHOWN),
  gone: fallback('勇者モンが居ない: AUTO設定の編成に戻り、保存は残す', JSON.stringify(own('masu:zz')), AUTO_SHOWN),
  ally: fallback('供モンだけ居ない: その1体だけ「おまかせ」', JSON.stringify(own('masu:q4', ['masu:q5', 'masu:zz', 'masu:q7'])), '勇者 近距離/ハムキチ,供① 自動/ルル,供② 自動/おまかせ,供③ 自動/オボロ'),
  trial: [JSON.stringify({ ...own('masu:q4'), difficulty: 'Beginner' }), async (p) => {
    const seen = async (want) => { const set = new Set(); for (let i = 0; i < 250 && want.some((id) => !set.has(id)); i++) { for (const id of (await p.evaluate(() => window.__mhExpeditionProbe.trial().slots)) || []) if (id) set.add(id); await p.waitForTimeout(400); } return [...set].sort().join(); };
    await openTeam(p); await click(p, '[data-expedition-team-trial]'); const on = await wait(p, '[data-expedition-trial]'), a = await seen(['q4', 'q5', 'q6', 'q7']); check('力だめし: 遠征の編成の4体で戦う', on && a === 'q4,q5,q6,q7', a);
    await p.evaluate(() => window.__mhExpeditionProbe.home()); await p.waitForFunction(() => { const t = window.__mhExpeditionProbe.trial(); return !t.on && !t.stage; }, null, { timeout: 30000 }).catch(() => {}); await wait(p, '[data-expedition-chip]'); await p.waitForTimeout(800);
    const ran = await p.evaluate(() => window.__mhExpeditionProbe.run()), b = await seen(['q0', 'q1', 'q2', 'q3']); check('ふだんの周回: 力だめしの後も、AUTO設定の編成の4体で戦う', ran && b === 'q0,q1,q2,q3', b);
    check('力だめし: 編成の保存は変わらない', JSON.parse(await saved(p, KEY)).hero === 'masu:q4' && JSON.parse(await saved(p, AUTO)).quickRun.heroRosterEntry === 'masu:q0');
  }, 'Beginner'],
  full: [null, async (p) => {
    await openTeam(p); await put(p, 0, 'masu:q4'); await p.evaluate((k) => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === k) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, key, v); }; }, KEY);
    await click(p, '[data-expedition-team-save]'); await until(p, () => /端末に保存できませんでした/.test(document.querySelector('[data-expedition="team"] [role="status"]')?.textContent || '')); check('保存できない: 知らせて、編成の画面に残る', await p.evaluate(() => /端末に保存できませんでした/.test(document.querySelector('[data-expedition="team"] [role="status"]')?.textContent || '')) && await saved(p, KEY) === null);
    await back(p); await click(p, '[data-expedition-edit]'); await wait(p, '[data-expedition="team"]'); const s = await shown(p); check('保存できない: 前の編成のまま', /もちまる/.test(s.split(',')[0]), s);
  }],
};
(async () => {
  const { chromium } = require('playwright'), list = Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k)).sort(([a], [b]) => (b === 'trial') - (a === 'trial')), server = await seeded().serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    await Promise.all([0, 1, 2].map(async () => { while (list.length) { const [name, [raw, run, id]] = list.shift(); const { page, fatal } = await seeded(raw, id).boot(browser, false, undefined, 'Normal'); await run(page); check(`${name}: エラーが出ない`, fatal.length === 0, fatal.join(' / ')); await page.close(); } }));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
