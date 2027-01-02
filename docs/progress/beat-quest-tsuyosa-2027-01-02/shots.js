// 装備の詳細・強化・見比べを、本物の画面で撮る。 node shots.js 本体のフォルダ 出す先 390x844,320x568   保存は撮るブラウザの中だけ
'use strict';
const [ROOT0, OUT, SIZES] = process.argv.slice(2), http = require('http'), path = require('path'), fs = require('fs'), ROOT = path.resolve(ROOT0), T = ROOT + '/tools/';
const { passTitle } = require(T + 'boot/pass-boot'), Z = require(T + 'boot/quiet-boot-seed'), { chromium } = require('playwright');
const src = fs.readFileSync(T + 'mode/beat-quest-gear5-shots.js', 'utf8'), fn = (n) => { const a = src.indexOf(`const ${n} = `) + `const ${n} = `.length; return eval(`(${src.slice(a, src.indexOf('\n};', a) + 2)})`); };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((done) => srv.listen(0, done)); const br = await chromium.launch();
  await Promise.all(SIZES.split(',').map(async (size) => {
    const [width, height] = size.split('x').map(Number), cx = await br.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await cx.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
    const p = await cx.newPage(); p.on('pageerror', (e) => console.log('NG 画面のエラー', String(e).slice(0, 200)));
    for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await p.addInitScript(Z[f]());
    await p.addInitScript(fn('INIT'), Z.beatQuestTutorialIds()); await p.addInitScript(fn('SEED')); await p.addInitScript(fn('SEED_ARMS'), 'full');
    await p.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), all = [1, 2, 3, 4, 5, 6, 7, 8]; put('mh_beat_quest_open_story_v2', { v: 1, started: all, cleared: all }); put('mh_beat_quest_open_party_v2', { members: [{ sp: 'Mocchi', exp: 1040 }, { sp: 'Tiger', exp: 1040 }, { sp: 'Suezo', exp: 1040 }] }); put('mh_beat_quest_open_farm_v1', { v: 1, exp: 0, shard: 214, owed: [] }); put('mh_beat_quest_open_wield_v3', { Mocchi: ['a1', null, null, null], Tiger: ['a8', 'a3', null, null], Suezo: ['a5', null, null, null] }); put('mh_beat_quest_open_guide_v1', { v: 1, stop: true }); });
    const wait = (ms) => p.waitForTimeout(ms), cl = (q) => p.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); return !!b; }, q);
    const need = async (q) => { await p.waitForSelector(q, { timeout: 9000 }); if (!(await cl(q))) throw new Error('押せない: ' + q); await wait(250); }, shot = async (n) => { await wait(500); await p.screenshot({ path: path.join(OUT, `${n}-${size}.jpg`), type: 'jpeg', quality: 86 }); };
    await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await p.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(p, { timeout: 30000 }); await p.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 12 && await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|あとで引く|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await wait(250);
    await need('[data-home-fac="rhythm"]'); await need('[data-rhythm-mode-hub]'); await p.waitForSelector('[data-rhythm-hub]', { timeout: 15000 }); await wait(400); await cl('[data-rhythm-hub-intro-ok]');
    await p.evaluate(async () => { await BEAT_QUEST_GEAR_BAG.ready(); for (const [uid, base, armorTier, rarity, plus, insc] of [['bqa-k4', 'kiki_ribbon_n', 4, 'N', 3, []], ['bqa-k1', 'kiki_ribbon_u', 1, 'U', 0, [{ id: 'atk', v: 14 }]], ['bqa-s4', 'plain_sword', 4, 'N', 3, []]]) await BEAT_QUEST_GEAR_BAG.apply((cur) => { const v = beatGearQuestView(cur); return beatGearQuestApply(cur, v, { gear: { items: [...v.gear.items, { uid, ...beatQuestArmorDropMeta(base, armorTier, rarity), plus, star: 1, ...(insc.length ? { insc } : {}) }] }, codex: v.codex }); }); });
    await need('[data-rhythm-hub-gear]'); await p.waitForSelector('[data-beat-quest-gear="board"]', { timeout: 15000 }); await wait(500);
    await need('[data-beat-quest-gear-slots] [data-beat-quest-board-slot="acc0"]'); if (!await p.$('[data-beat-quest-board-list]')) await need('[data-beat-quest-board-change]');
    await p.evaluate(() => { const b = [...document.querySelectorAll('[data-beat-quest-story-candidate="kiki_ribbon_n"]')][0]; if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } }); await shot('見比べ'); await cl('[data-beat-quest-board-back]'); await wait(300);
    await need('[data-beat-quest-gear-inv-open]'); for (const t of ['acc', 'charm', 'all']) if (!await p.$('[data-beat-quest-gear-uid="bqa-k4"]')) await cl(`[data-beat-quest-gear-tab="${t}"]`);
    if (!await p.$('[data-beat-quest-gear-uid="bqa-k4"]')) console.log('持ち物の札', await p.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear] [role=tab],[data-beat-quest-gear] button')].slice(0, 20).map((b) => b.innerText.slice(0, 10) + JSON.stringify(Object.keys(b.dataset))).join(' ')));
    await need('[data-beat-quest-gear-uid="bqa-k4"]'); await shot('詳細');
    const forge = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(強化|育てる|鍛冶場)/.test(x.innerText.trim()) && x.closest('[data-beat-quest-gear-detail],[data-bq-adventure-sheet]')); if (b) b.click(); return !!b; }); await wait(600); if (forge) await shot('強化'); else console.log('強化のボタンが無い');
  })); await br.close(); srv.close();
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
