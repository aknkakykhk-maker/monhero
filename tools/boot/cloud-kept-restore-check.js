#!/usr/bin/env node
// アカウント連携の「控えから復元」(総点検8番・2026-12-22)の見張り。偽のサーバーにつなぎ、本物のゲームの窓を押して確かめる。
//   node tools/boot/cloud-kept-restore-check.js     写真も撮るときは OUT=<置き場>
//   ① 残っている控えだけが、日時・名前・Lv・マスモン・ダイヤつきで並ぶ。ほかの人の行は出さない
//   ② 押す前に、入れ替わって消える控えが言葉で出る
//   ③ 復元の前に、いまのデータがもう一方の控えへ入る。復元したら開き直して、控えのデータで遊べる。同じ控えへもう1度戻せる
//   ④ 途中で失敗したら(控えを取れない・壊れている・端末の空きが足りない)、この端末のデータは変わらない
require('../shared-serve');
const fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const { eventStorySeed } = require('./quiet-boot-seed');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const UID = '11111111-2222-3333-4444-555555555555';
const mon = (n) => Array.from({ length: n }, (_, i) => ({ id: `m${i}`, baseId: 'Mocchi', name: `モッチー${i}`, bondXp: 100, colors: [], levelCap: 100, rebirthCount: 5, reincarnateCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], fusionHistory: [], createdAt: 1 }));
const FLAGS = ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_masu_migrated', 'mh_masu_level_cap_migrated_v1', 'mh_points_migrated', 'mh_inherited_unique_level_compensation_v1'];
const save = (name, gold, count) => Object.fromEntries(Object.entries({ ...Object.fromEntries(FLAGS.map((k) => [k, true])), mh_breeder_name: name, mh_breeder_icon: 'Mocchi', mh_gold: gold, mh_breeder_xp: gold, mh_masu_mons: mon(count) }).map(([k, v]) => [k, JSON.stringify(v)]));

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const server = { rows: {}, objects: new Map(), failUpload: false, extra: [] };
  const seedRow = (slot, data, at, lv) => {
    const json = JSON.stringify(data), body = Buffer.concat([Buffer.from('MHC1'), Buffer.from([0]), Buffer.from(json)]), key = `${UID}/${slot}/seed`;
    server.objects.set(key, body);
    server.rows[slot] = { slot, rev: 3, object_path: key, saved_at: at, device_id: 'other', last_played_at: at, size_bytes: body.length, hash: crypto.createHash('sha256').update(json).digest('hex').slice(0, 32), summary: { name: JSON.parse(data.mh_breeder_name), lv, mons: JSON.parse(data.mh_masu_mons).length, gold: Number(data.mh_gold), keys: 9 } };
  };
  const reset = () => {
    server.rows = {}; server.objects.clear(); server.failUpload = false; server.extra = [];
    seedRow('latest', save('いまの人', 500, 2), '2026-12-22T01:00:00Z', 5);
    seedRow('not_chosen', save('前の端末', 88000, 6), '2026-12-20T03:20:00Z', 41);
    seedRow('before_restore', save('昔のデータ', 1200, 1), '2026-12-11T11:05:00Z', 8);
  };
  const handle = async (route) => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname, method = req.method();
    const head = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,apikey,content-type,x-upsert,prefer,x-client-info', 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS' };
    const json = (status, v) => route.fulfill({ status, headers: head, contentType: 'application/json', body: JSON.stringify(v) });
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: head });
    if (p === '/rest/v1/cloud_saves') return json(200, [...Object.values(server.rows), ...server.extra]);
    if (p === '/rest/v1/rpc/cloud_save_put') {
      const b = req.postDataJSON(), cur = server.rows[b.p_slot], rev = cur ? cur.rev + 1 : 1;
      if (b.p_slot === 'latest' && ((cur && b.p_expected_rev !== cur.rev) || (!cur && b.p_expected_rev !== null))) return json(200, { ok: false, reason: 'conflict', current_rev: cur ? cur.rev : null });
      server.rows[b.p_slot] = { slot: b.p_slot, rev, object_path: b.p_object_path, saved_at: new Date().toISOString(), device_id: b.p_device_id, last_played_at: b.p_last_played_at, size_bytes: b.p_size_bytes, hash: b.p_hash, summary: b.p_summary };
      return json(200, { ok: true, rev });
    }
    if (p.startsWith('/storage/v1/object/list/cloud-saves')) { const pre = `${req.postDataJSON().prefix}/`; return json(200, [...server.objects.keys()].filter((k) => k.startsWith(pre)).map((k) => ({ name: k.slice(pre.length) }))); }
    if (p.startsWith('/storage/v1/object/authenticated/cloud-saves/')) { const b = server.objects.get(p.slice(45)); return b ? route.fulfill({ status: 200, headers: head, contentType: 'application/octet-stream', body: b }) : json(404, null); }
    if (p === '/storage/v1/object/cloud-saves' && method === 'DELETE') { req.postDataJSON().prefixes.forEach((k) => server.objects.delete(k)); return json(200, []); }
    if (p.startsWith('/storage/v1/object/cloud-saves/') && method === 'POST') { if (server.failUpload) return json(500, null); server.objects.set(p.slice(31), req.postDataBuffer()); return json(200, {}); }
    return route.abort();
  };
  try {
    reset();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) }); });
    await context.route(/supabase\.co/, handle);
    await context.addInitScript(({ data, UID }) => {
      window.__mhSupabaseStubbed = true; // supabase.co 宛ては全部、上の偽のサーバーが受ける(本物へは1つも出ない)
      const set = Storage.prototype.setItem; window.__full = false;
      Storage.prototype.setItem = function (k, v) { if (window.__full && k === 'mh_masu_mons' && String(v).includes('モッチー5')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
      if (localStorage.getItem('mh_gold')) return;
      for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
      localStorage.setItem('mhcloud_auth_v1', JSON.stringify({ v: 1, access_token: 'AT', refresh_token: 'RT', expires_at: 9e9, user_id: UID, providers: ['google'] }));
    }, { data: save('いまの人', 500, 2), UID });
    await context.addInitScript(eventStorySeed());
    const page = await context.newPage();
    const boot = async () => {
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') === true && typeof CloudBackupSheet === 'function', null, { timeout: 60000 });
      await page.waitForTimeout(800);
    };
    const sheet = async () => {
      await page.evaluate(() => { mhCloudSetAuto(false); cloudWriteState({ conflictRev: null }); if (window.__root) window.__root.unmount(); const d = document.createElement('div'); document.body.appendChild(d); window.__root = ReactDOM.createRoot(d); window.__root.render(React.createElement(CloudBackupSheet, { onClose() {} })); });
      await page.waitForSelector('[data-cloud-kept-open]', { timeout: 15000 });
    };
    const tap = async (sel) => { await page.waitForFunction((s) => { const b = document.querySelector(s); return b && !b.disabled; }, sel, { timeout: 10000 }); await page.evaluate((s) => document.querySelector(s).click(), sel); await page.waitForTimeout(400); };
    const text = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), sel);
    const mine = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /^mh_(gold|breeder_name|breeder_xp|masu_mons|owned_items)$/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
    const gold = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_gold')));
    const inKept = (slot) => { const r = server.rows[slot], b = r && server.objects.get(r.object_path); if (!b) return null; const raw = b[4] === 1 ? require('zlib').gunzipSync(b.subarray(5)) : b.subarray(5); return JSON.parse(JSON.parse(raw.toString()).mh_gold); };
    const shots = async (name) => { if (!process.env.OUT) return; for (const [w, h, tag] of [[390, 844, 'tate'], [320, 568, '320'], [844, 390, 'yoko']]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(350); await page.screenshot({ path: `${process.env.OUT}/kept-${name}-${tag}.png` }); } await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200); };

    await page.goto(process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
    await boot();
    server.extra = [{ ...server.rows.not_chosen, object_path: '99999999-2222-3333-4444-555555555555/not_chosen/x', summary: { name: 'ほかの人', lv: 1, mons: 1, gold: 1 } }];
    await sheet(); await shots('main'); await tap('[data-cloud-kept-open]');
    const list = await text('[data-cloud-kept]');
    check('① 控えが2つ、日時・名前・Lv・マスモン・ダイヤつきで並ぶ', /選ばなかったデータ 控えた日時 12\/\d+ \d\d:\d\d · 前の端末/.test(list) && /41/.test(list) && /6体/.test(list) && /88,000/.test(list) && /復元する前のデータ/.test(list) && /昔のデータ/.test(list), list);
    check('① ほかの人の行は出さない', !/ほかの人/.test(list));
    server.extra = [];
    await shots('list'); await tap('[data-cloud-kept="not_chosen"]');
    const warn = await text('[data-cloud-kept-replace]'), cards = await text('[data-cloud-kept-card]');
    check('② 消える控えが、押す前に言葉と日時で出る', /「復元する前のデータ」に入っている控えは消えます/.test(warn) && /12\/11/.test(warn) && /マスモン 1体/.test(warn), warn);
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(300);
    const seen = await page.evaluate(() => { const w = document.querySelector('[data-cloud-kept-replace]').getBoundingClientRect(), g = document.querySelector('[data-cloud-kept-go]').getBoundingClientRect(); return { warnBottom: Math.round(w.bottom), goTop: Math.round(g.top), top: Math.round(w.top) }; });
    await page.setViewportSize({ width: 390, height: 844 });
    check('② 横画面でも、送らずに「消えます」が見える', seen.top >= 0 && seen.warnBottom <= seen.goTop, JSON.stringify(seen));
    check('② 戻すデータと、いまのデータの行き先が出る', /前の端末|戻すデータ/.test(cards) && /「復元する前のデータ」の控えに入れます/.test(cards), cards);
    await shots('confirm');

    const before = await mine();
    server.failUpload = true; await tap('[data-cloud-kept-go]'); await page.waitForTimeout(700);
    check('④ いまのデータを控えられなければ、復元しない', (await mine()) === before && /控えられなかった/.test(await text('[data-cloud-note]')) && inKept('before_restore') === 1200, await text('[data-cloud-note]'));
    server.failUpload = false;
    const good = server.objects.get(server.rows.not_chosen.object_path); server.objects.set(server.rows.not_chosen.object_path, Buffer.from('MHC1x壊れた'));
    await tap('[data-cloud-kept-open]'); await tap('[data-cloud-kept="not_chosen"]'); await tap('[data-cloud-kept-go]'); await page.waitForTimeout(700);
    check('④ 控えが壊れていたら、何も変えない(もう一方の控えも残る)', (await mine()) === before && inKept('before_restore') === 1200, await text('[data-cloud-note]'));
    server.objects.set(server.rows.not_chosen.object_path, good);
    await page.evaluate(() => { window.__full = true; });
    await tap('[data-cloud-kept-open]'); await tap('[data-cloud-kept="not_chosen"]'); await tap('[data-cloud-kept-go]'); await page.waitForTimeout(900);
    await page.evaluate(() => { window.__full = false; });
    check('④ 途中で端末がいっぱいになっても、この端末のデータはそのまま', (await mine()) === before && /空きが足りない/.test(await text('[data-cloud-note]')), await text('[data-cloud-note]'));

    reset(); await sheet(); await tap('[data-cloud-kept-open]'); await tap('[data-cloud-kept="not_chosen"]');
    const loaded = page.waitForEvent('load', { timeout: 20000 });
    await page.evaluate(() => document.querySelector('[data-cloud-kept-go]').click());
    await page.waitForSelector('[data-cloud-restored]', { timeout: 15000 });
    check('③ 終わったことが画面に出る', /開き直しています/.test(await text('[data-cloud-restored]')));
    await loaded; await boot();
    check('③ 復元すると開き直して、控えのデータになる', (await gold()) === 88000 && (await page.evaluate(() => window.__APP('masuMons').length)) === 6, String(await gold()));
    check('③ 復元する前のデータが、もう一方の控えに入っている', inKept('before_restore') === 500 && inKept('not_chosen') === 88000, `${inKept('before_restore')} / ${inKept('not_chosen')}`);
    const back = async (slot) => { await sheet(); await tap('[data-cloud-kept-open]'); await tap(`[data-cloud-kept="${slot}"]`); const l = page.waitForEvent('load', { timeout: 20000 }); await page.evaluate(() => document.querySelector('[data-cloud-kept-go]').click()); await l; await boot(); return gold(); };
    const undo = await back('before_restore'), redo = await back('not_chosen');
    check('③ 元のデータへ戻し、もう1度選び直すこともできる', undo === 500 && redo === 88000, `${undo} → ${redo}`);
    if (process.env.OUT) { // 終わった後の写真(開き直しを待たせて撮る)
      reset(); await sheet(); await page.evaluate(() => { const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => (ms === 900 ? 0 : real(f, ms, ...a)); });
      await tap('[data-cloud-kept-open]'); await tap('[data-cloud-kept="not_chosen"]'); await tap('[data-cloud-kept-go]'); await page.waitForSelector('[data-cloud-restored]'); await shots('done'); await page.reload({ waitUntil: 'load' }); await boot();
    }
    server.rows = { latest: server.rows.latest };
    await page.evaluate(() => { if (window.__root) window.__root.unmount(); const d = document.createElement('div'); document.body.appendChild(d); window.__root = ReactDOM.createRoot(d); window.__root.render(React.createElement(CloudBackupSheet, { onClose() {} })); });
    await page.waitForFunction(() => { const b = document.querySelector('[data-cloud-restore]'); return b && !b.disabled; }, null, { timeout: 10000 });
    check('① 控えが無いときは、ボタンを出さない', !(await page.$('[data-cloud-kept-open]')));
    await context.close();
  } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
