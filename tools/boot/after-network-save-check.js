#!/usr/bin/env node
// 通信のあとの保存の見張り。通信を待っている間に変わった記録を、通信の前の中身で上書きしない。送れなくても自己ベストは残る。
//   node tools/boot/after-network-save-check.js
//   ① レイドの与ダメージを送っている間に買い足した回数が残る(クリスマス)
//   ② 報酬を確かめている間に使った回数が残る
//   ③ 送り直している間に控えへ入った次の曲が残り、送れた曲だけが控えから外れる(バトルの記録も同じ)
//   ④ 電波が無いときに出した自己ベストが残る(チャレンジ・プロ・極限)
//   ⑤ 個人杯の通信は、返事が来なくても8秒で打ち切る
require('../shared-serve');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const { eventStorySeed } = require('./quiet-boot-seed');
const ROOT = path.resolve(__dirname, '../..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };

(async () => {
  {
    const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/99-card-cup-prize.jsx'), 'utf8');
    const at = src.indexOf('const cardCupPrizeRpc = '), code = src.slice(at, src.indexOf('\n};', at) + 3);
    const waits = [];
    const ctx = vm.createContext({ AbortController, JSON, SUPABASE_URL: '', SB_HEADERS: {}, clearTimeout: () => {},
      setTimeout: (fn, ms) => { waits.push(ms); setImmediate(fn); return 1; },
      fetch: (_, o) => new Promise((_res, rej) => { if (o.signal) o.signal.addEventListener('abort', () => rej(new Error('abort'))); }) });
    vm.runInContext(`${code}\nthis.rpc = cardCupPrizeRpc;`, ctx);
    const reply = await Promise.race([ctx.rpc('x', {}), new Promise((r) => setTimeout(() => r('待ち続ける'), 1500))]);
    check('⑤ 個人杯: 返事が来ないときは8秒で打ち切り、「途切れた」の扱いになる', reply === null && waits[0] === 8000, String(reply));
  }
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) }); });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.addInitScript(() => {
      if (localStorage.getItem('mh_gold')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1']) put(k, true);
      put('mh_breeder_name', '確かめ'); put('mh_breeder_icon', 'Mocchi'); put('mh_gold', 1);
    });
    await context.addInitScript(eventStorySeed());
    const page = await context.newPage();
    await page.goto(process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') === true, null, { timeout: 60000 });

    // 通信の代わり: fetch を差し替え、待っている間に during を動かす。ok なら成功・そうでなければ途切れ
    await page.evaluate(() => {
      const real = window.fetch.bind(window);
      window.__net = { on: null, ok: true, during: null, sent: [] };
      window.fetch = async (url, opt) => {
        const n = window.__net, u = String(url && url.url ? url.url : url);
        if (!/supabase\.co/.test(u)) return real(url, opt);
        if (n.on && n.on.test(u) && (opt && opt.method) === 'POST') {
          n.sent.push(JSON.parse(opt.body));
          if (n.during) { const f = n.during; n.during = null; await f(); }
          if (n.ok) return new Response('[]', { status: 201, headers: { 'Content-Type': 'application/json' } });
        }
        throw new TypeError('offline');
      };
    });
    const KEY = 'mh_raid_xmas_v1';
    const raid = await page.evaluate(async (KEY) => {
      const out = {};
      for (const ok of [true, false]) {
        const s = raidJackDefaultState(); s.a.day = raidJackDayKey(Date.now()); s.a.used = 1;
        await storeSet(KEY, s, false);
        window.__net = { on: /raid_jack_hits/, ok, sent: [], during: async () => { const c = await raidXmasLoadState(); c.a.extra += 1; await raidXmasSaveState(c); } };
        const r = await raidXmasAddDamage({ source: 'battle', kind: 'a', tierIndex: 0, damage: 1000, eventId: RAID_XMAS_EVENT.id, defeated: true });
        const c = await raidXmasLoadState();
        out[ok ? 'ok' : 'ng'] = { outcome: r.outcome, extra: c.a.extra, used: c.a.used, defeated: c.a.defeated.length, pending: c.pending.length, opened: r.opened };
      }
      return out;
    }, KEY);
    check('① 送っている間に買い足した回数が残る', raid.ok.outcome === 'sent' && raid.ok.extra === 1 && raid.ok.used === 1 && raid.ok.defeated === 1 && raid.ok.pending === 0, JSON.stringify(raid.ok));
    check('① 送れなかったときも残り、送れなかった分は控えに入る', raid.ng.outcome === 'pending' && raid.ng.extra === 1 && raid.ng.defeated === 1 && raid.ng.pending === 1, JSON.stringify(raid.ng));

    const app = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8');
    const claims = ['claimRaidJackRewards', 'claimRaidXmasRewards'].map((n) => { const i = app.indexOf(`const ${n} = async`); return app.slice(i, app.indexOf('ClaimingRef.current = false', i)); });
    check('② 報酬の保存は、確かめの通信のあとで読み直した記録へ印を足す(2か所)', claims.every((b, i) => {
      const read = b.indexOf(`const latest = await ${i ? 'raidXmasLoadState' : 'raidJackLoadState'}()`);
      return b.indexOf('raidJackCollectDueRewards(') > 0 && read > b.indexOf('raidJackCollectDueRewards(') && /\{ \.\.\.latest, claimed:\[\.\.\.latest\.claimed,/.test(b) && /before:latest, next:nextState/.test(b);
    }));

    const resend = await page.evaluate(async () => {
      const row = (id) => ({ difficulty: 'Rhythm-x-EASY', user_name: 'a', hero: 'EASY', party: [], score: 5, level: 1, icon: null, clear_id: id, at: Date.now() });
      const local = (id) => ({ userName: 'a', score: 7, level: 1, hero: 'モッチー', party: [], clearId: id, at: Date.now(), nationalSaved: false });
      await storeSet(RHYTHM_RANKING_PENDING_KEY, [row('r1')], false); await storeSet('mh_rank_Normal', [], false);
      window.__net = { on: /rankings/, ok: true, sent: [], during: async () => { await storeSet(RHYTHM_RANKING_PENDING_KEY, [...await storeGet(RHYTHM_RANKING_PENDING_KEY, [], false), row('r2')], false); } };
      await window.__APP('resendPendingRankingScores')();
      const beat = (await storeGet(RHYTHM_RANKING_PENDING_KEY, [], false)).map((x) => x.clear_id);
      await storeSet(RHYTHM_RANKING_PENDING_KEY, [], false); await storeSet('mh_rank_Normal', [local('b1')], false);
      window.__net = { on: /rankings/, ok: true, sent: [], during: async () => { await storeSet('mh_rank_Normal', [...await storeGet('mh_rank_Normal', [], false), local('b2')], false); } };
      await window.__APP('resendPendingRankingScores')();
      const battle = (await storeGet('mh_rank_Normal', [], false)).map((x) => `${x.clearId}:${x.nationalSaved}`);
      return { beat, battle };
    });
    check('③ モンヒロビート: 送れた曲だけが控えから外れ、間に入った次の曲は残る', resend.beat.join() === 'r2', resend.beat.join());
    check('③ バトル: 送れた記録に印が付き、間に入った記録は残る', resend.battle.join() === 'b1:true,b2:false', resend.battle.join());

    for (const [label, key, setup] of [
      ['チャレンジ', 'mh_hs_Normal', "setRunMode(BATTLE_MODE_CHALLENGE); extremeRunRef.current = false;"],
      ['プロ', 'mh_pro_hs_Normal', "setRunMode(BATTLE_MODE_PRO); extremeRunRef.current = false;"],
      ['極限', null, "setRunMode(EXTREME_MODE.id); extremeRunRef.current = true;"],
    ]) {
      const saveKey = key || await page.evaluate(() => extremeBestScoreKey(window.__APP('extremeDifficulty')));
      await page.evaluate(async ({ setup, saveKey }) => {
        window.__net = { on: null, ok: false, sent: [] };
        await storeSet(saveKey, 5, false);
        window.__APP(`setDifficulty('Normal'); setScore(12); scoreSubmittedRef.current = false; debugBattleRef.current = false; speciesChallengeBattleRunRef.current = null; runIdRef.current = 'check-' + Math.random(); ${setup}`);
      }, { setup, saveKey });
      await page.waitForFunction(() => window.__APP('score') === 12, null, { timeout: 5000 });
      await page.waitForTimeout(150);
      const got = await page.evaluate(async (k) => { const r = await window.__APP('submitRunScoreOnce')(); return { best: await storeGet(k, 0, false), national: !!(r && r.nationalSaved) }; }, saveKey);
      check(`④ ${label}: 全国ランキングへ送れなくても、自己ベストは残る`, got.best === 12 && got.national === false, JSON.stringify(got));
    }
  } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
