#!/usr/bin/env node
// ビートクエスト 第1話の戦いの「次に押す所」の案内と、決めるボタンを撮る(r1226-222)。
//   node tools/mode/beat-quest-first-guide-shots.js --out <フォルダ> [--sizes 390x844,844x390,320x568,568x320] [--only first,chosen] [--scale 2]   大きさの末尾の r は、縦横ボタンで回した横
// 【場面】 first … はじめての戦いの最初の番(技を選ぶ前)/ chosen … 技を選んだ後 / usual … 案内を見終えた人の番(最初から1つ選ばれている)
// --flow … 写真でなく、指で押して進む流れ(選び直し・回す・窓・戻る・開き直す・演奏の頭の説明まで)を確かめる
//          rest … 「ガッツをためる」を選んだ時 / guard … 敵の番(防御)/ idle … 敵の番で「何もしない」/ kill … 撃破可能 / low … ガッツが足りない
// 1回だけ起動し、場面ごとに戦いの状態を直接作る(お話と演奏は通らない)。縦は上47・下34、横は左右47・下21 の切り欠きを付ける。保存は撮るブラウザの中だけ・通信は止める
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const { passTitle } = require('../boot/pass-boot');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), SCALE = Number(argOf('--scale', 2)), WEB = path.resolve(argOf('--root', ROOT));
const SIZES = argOf('--sizes', '390x844,844x390').split(',').map((s) => [...s.replace(/r$/, '').split('x').map(Number), s.endsWith('r')]);
const ALL = ['first', 'chosen', 'usual', 'rest', 'guard', 'idle', 'kill', 'low'], ONLY = argOf('--only', '') ? argOf('--only', '').split(',') : ALL;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const SEEN = ['ep1-pick', 'ep1-go', 'ep1-notes', 'ep1-crit', 'ep1-finish', 'ep1-guard', 'guts-low', 'kill-able', 'ex-gauge', 'ex-full', 'play-guard'];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const { chromium } = require('playwright');
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = []; let page0 = null;
  try {
    const page = await (await browser.newContext({ viewport: { width: SIZES[0][0], height: SIZES[0][1] }, hasTouch: true, isMobile: true, deviceScaleFactor: SCALE })).newPage();
    page0 = page; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Mocchi', joined: [] });
    });
    for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await page.addInitScript(s);
    await page.addInitScript(() => sessionStorage.setItem('mh_check_seeded', '1'));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    const shut = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|この助手にする|次へ|今は見ない|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
    const go = async (sel, want) => { for (let i = 0; i < 60 && !(await page.locator(want).count()); i++) { await page.evaluate((s) => document.querySelector(s)?.click(), sel); await page.waitForTimeout(300); if (await page.locator(want).count()) break; await shut(); } };
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 60000 });
    for (let i = 0; i < 12 && (await shut()); i++) await page.waitForTimeout(250);
    await page.evaluate(async () => { window.__tut = await beatQuestTutorialLoad(); window.__tut.seen.splice(0, 99); }); // 案内の部品が読む印を先に作り、場面ごとに中身を入れ替える
    await go('[data-home-fac="rhythm"]', '[data-rhythm-mode-hub]'); await go('[data-rhythm-mode-hub]', '[data-rhythm-hub-quest]'); await go('[data-rhythm-hub-quest]', '[data-beat-quest]');
    await page.waitForTimeout(500);
    const make = (sc, seen) => page.evaluate(async ([sc, seen]) => {
      window.__tut.seen.splice(0, 99, ...seen); beatQuestTutorialCache = window.__tut;
      await BEAT_QUEST_STORE.update(() => ({ battle: null }));
      await new Promise((r) => setTimeout(r, 450));
      await BEAT_QUEST_STORE.update((s) => {
        const b = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss: beatQuestStoryBossOf(1), tier: 1, seed: 7, equip: beatQuestEquipOf(s, true), progression: true, ch: 1 });
        b.run = { ...b.run, story: 1, ch: 1, firstClear: true };
        const side = sc === 'guard' || sc === 'idle' ? 'foe' : 'ally', at = b.queue.findIndex((q) => q.who === side); b.queue = [...b.queue.slice(at), ...b.queue.slice(0, at)];
        if (sc === 'kill') { b.foe = { ...b.foe, hp: 5 }; b.log = [{ k: 'rest', i: 0 }]; }
        if (sc === 'low') b.members = b.members.map((m) => ({ ...m, guts: 1 }));
        return { battle: b, last: null };
      });
    }, [sc, seen]);
    if (args.includes('--flow')) { // 写真でなく、指で押して進む流れを確かめる
      let bad = 0; const must = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); };
      const coach = async (want) => { let id = ''; for (let t = 0; t < 30; t++) { id = await page.evaluate(() => document.querySelector('[data-beat-quest-coach]')?.getAttribute('data-beat-quest-coach') || ''); if (id === want) break; await page.waitForTimeout(150); } return id; };
      const text = () => page.evaluate(() => document.querySelector('[data-beat-quest-coach] b')?.textContent || ''), seen = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_tutorial_v2') || '{"seen":[]}').seen);
      const tap = (s) => page.locator(s).first().click({ timeout: 5000 });
      await page.evaluate(() => localStorage.removeItem('mh_beat_quest_tutorial_v2')); await make('first', []);
      await page.waitForSelector('[data-beat-quest-battle] .bqv-tech'); await page.waitForTimeout(900);
      must('最初は何も選ばれていない・決めるボタンは押せない', await page.evaluate(() => !document.querySelector('.bqv-tech[aria-pressed="true"]') && !!document.querySelector('[data-beat-quest-attack]:disabled')));
      must('① 技を選ぶ案内', (await coach('ep1-pick')) === 'ep1-pick');
      await tap('[data-beat-quest-techs] .bqv-tech:not(.rest)'); must('② 攻撃するの案内', (await coach('ep1-go')) === 'ep1-go', await text());
      await tap('[data-beat-quest-rest-pick]'); await page.waitForTimeout(500); must('選び直すと、案内の字も替わる', /ガッツをためる/.test(await text()), await text());
      await tap('[data-beat-quest-techs] .bqv-tech:not(.rest)'); await page.waitForTimeout(500); must('技に戻すと「攻撃する」', /攻撃する/.test(await text()), await text());
      must('押すまで、見た事にならない', !(await seen()).some((x) => x === 'ep1-pick' || x === 'ep1-go'), (await seen()).join());
      await page.setViewportSize({ width: SIZES[0][1], height: SIZES[0][0] }); await page.waitForTimeout(800); must('画面を回しても続く', (await coach('ep1-go')) === 'ep1-go');
      await page.setViewportSize({ width: SIZES[0][0], height: SIZES[0][1] }); await page.waitForTimeout(500);
      await tap('[data-beat-quest-techs] ~ .bqv-options [data-bq-battle-effect]'); await page.waitForTimeout(700); must('「効果」の窓の間は案内が引っ込む', !(await page.evaluate(() => !!document.querySelector('[data-beat-quest-coach]'))));
      await tap('[data-bq-notes-sheet] [data-mh-back]'); must('窓を閉じると続く', (await coach('ep1-go')) === 'ep1-go');
      await page.evaluate(() => document.querySelector('[data-beat-quest-battle] .mh-screen-head button')?.click()); await page.waitForTimeout(1200); must('戻ると戦いの画面を離れる', !(await page.locator('[data-beat-quest-battle]').count()));
      must('戻っても、見た事にならない', !(await seen()).some((x) => x === 'ep1-pick' || x === 'ep1-go'));
      await go('[data-rhythm-hub-quest]', '[data-beat-quest]'); await make('first', []); await page.waitForSelector('[data-beat-quest-battle] .bqv-tech'); must('開き直すと①から', (await coach('ep1-pick')) === 'ep1-pick');
      await tap('[data-beat-quest-techs] .bqv-tech:not(.rest)'); await coach('ep1-go'); await tap('[data-beat-quest-go]');
      await page.waitForSelector('[data-beat-quest-play-gate="ep1-notes"]', { timeout: 40000 }).catch(() => {}); must('③ 演奏の頭の説明(叩く)が出る', !!(await page.locator('[data-beat-quest-play-gate="ep1-notes"]').count()));
      must('①②は見た事になった', ['ep1-pick', 'ep1-go'].every((x) => 1) && (await seen()).includes('ep1-pick') && (await seen()).includes('ep1-go'), (await seen()).join());
      console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exitCode = bad ? 1 : 0; SIZES.length = 0;
    }
    for (const [W, H, ROT] of SIZES) {
      await page.setViewportSize({ width: W, height: H });
      await page.evaluate(([w, h]) => { let s = document.getElementById('shot-notch'); if (!s) { s = document.createElement('style'); s.id = 'shot-notch'; document.head.appendChild(s); } s.textContent = w < h ? (h > 700 ? 'html{--mh-safe-top:47px;--mh-safe-bottom:34px}' : '') : (w > 700 ? 'html{--mh-safe-left:47px;--mh-safe-right:47px;--mh-safe-bottom:21px}' : ''); window.dispatchEvent(new Event('resize')); }, [W, H]);
      if (ROT) { await page.locator('[data-rhythm-orientation-toggle]').first().click({ timeout: 5000 }); await page.waitForTimeout(1000); }
      for (const sc of ONLY) {
        const fresh = sc === 'first' || sc === 'chosen';
        await make(sc, fresh ? [] : sc === 'kill' ? SEEN.filter((x) => x !== 'kill-able') : sc === 'low' ? SEEN.filter((x) => x !== 'guts-low') : sc === 'guard' ? SEEN.filter((x) => x !== 'ep1-guard') : SEEN);
        await page.waitForSelector('[data-beat-quest-battle] .bqv-tech', { timeout: 15000 }); await page.waitForTimeout(sc === 'first' ? 1500 : 1100);
        const tap = async (s) => { await page.locator(s).first().click({ timeout: 4000 }).catch((e) => errors.push(`${sc} ${s} ${String(e).slice(0, 80)}`)); };
        if (sc === 'chosen') await tap('[data-beat-quest-techs] .bqv-tech:not(.rest)');
        if (sc === 'rest') await tap('[data-beat-quest-rest-pick]');
        if (sc === 'idle') await tap('[data-beat-quest-idle-pick]');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(OUT, `${sc}-${W}x${H}${ROT ? 'r' : ''}.png`) });
        const m = await page.evaluate(() => { const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); }; const f = document.querySelector('.bqv-options'); return { 案内: document.querySelector('[data-beat-quest-coach]')?.getAttribute('data-beat-quest-coach') || '', 輪: q('.mhbq-coach-ring'), ボタン: [...(f ? f.children : [])].map((e) => { const r = e.getBoundingClientRect(); return `${e.innerText.replace(/\s+/g, ' ')} ${Math.round(r.width)}×${Math.round(r.height)}@${Math.round(r.top)}${(() => { const sp = e.querySelector('span') || e, a = sp.getBoundingClientRect(); return sp.scrollWidth > sp.clientWidth + 1 || a.top < r.top || a.bottom > r.bottom; })() ? '【はみ出し】' : ''}`; }) }; });
        console.log(`${sc} ${W}x${H}${ROT ? 'r' : ''} ${JSON.stringify(m)}`);
      }
    }
  } catch (e) { if (page0) await page0.screenshot({ path: path.join(OUT, 'error.png') }).catch(() => {}); throw e; } finally { await browser.close(); server.close(); }
  console.log(errors.length ? `エラー:\n${errors.join('\n')}` : 'エラーなし');
})().catch((e) => { console.error(e); process.exit(1); });
