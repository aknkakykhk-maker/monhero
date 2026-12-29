#!/usr/bin/env node
// 公開の形(kokai.py を動かして作り直した物)で、公開前に試した記録の捨て方を、本物の画面で4通り確かめる。約1分。
//   node docs/progress/beat-quest-kokai-junbi-2026-12-29/yontoori.js [--old <公開前の形の本体がある場所>] [--shots <フォルダ>] [--only 1,2,3,4]
//   1 試した記録あり / 2 記録無し / 3 公開の後に遊んで開き直す(3回) / 4 窓を2つ(同時に開く・前の版の窓が残っている)
// 保存は試しのブラウザの中だけ。ランキングへは送らない(空の返事)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..'), A = process.argv.slice(2), arg = (k, d) => (A.includes(k) ? A[A.indexOf(k) + 1] : d);
const OLDROOT = arg('--old', ''), SHOTS = arg('--shots', ''), ONLY = arg('--only', '1,2,3,4').split(',');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-starter.jsx'), 'utf8');
if (!/^const BEAT_QUEST_RELEASE = true;/m.test(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest.jsx'), 'utf8'))) { console.log('NG: 公開の形ではない(先に kokai.py と build.js)'); process.exit(1); }
const NAMES = [.../const BEAT_QUEST_TRIED_NAMES = Object\.freeze\(\[([^\]]+)\]/.exec(src)[1].matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]);
const pre = ['mh_beat', 'quest', ''].join('_'), old = (n) => pre + n, now = (n) => `${pre}open_${n}`, DONE = `${pre}tried_drop_v1`;
// 中身のある記録(話の途中まで進んだ形)。足りない名前は、見分けの付く小さい値で埋める
const states = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/mode/lib/beat-quest-teach-states.json'), 'utf8'))).filter((x) => x && typeof x === 'object');
const rich = states[states.length - 1];
const tried = Object.fromEntries(NAMES.map((n) => { const v = rich[now(n)] ?? rich[old(n)]; return [old(n), v && v !== 'null' ? String(v) : JSON.stringify({ v: 1 })]; }));
tried[old('story_v2')] = JSON.stringify({ v: 1, started: [1, 2, 3], cleared: [1, 2] });
const KEEP = { [`${pre}play_v1`]: '{"fx":"short"}', [`${pre}volume_v1`]: '{"v":1,"own":true,"bgm":40,"beat":90,"se":50,"amb":30}', [`${pre}wield_see_v1`]: '{"all":true}', [`${pre}rank_v1`]: '{"week":"x","score":1}', [`${pre}story_v1`]: '{"v":1,"started":[1],"cleared":[1]}', [`${pre}gear_v1`]: '{"items":[]}', lmf_mine: 'そのまま', lmf_beat_quest_guide_v1: '1', mh_bgm_volume: '35', mh_volume_curve_migrated_v1: 'true' };
// 中身は本体が読み直して整える事があるので、「キーが残っているか」だけを見る物
const STAY = { mh_gold: '5', mh_masu_mons: '[]', mh_gear_common_v1: '{"items":[]}', mh_rhythm_best_v1: '{}', mh_rhythm_settings_v1: '{}', mh_owned_items: '{}' };
let ng = 0; const must = (ok, t, d = '') => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${t}${!ok && d ? ` — ${String(d).slice(0, 400)}` : ''}`); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let root = ROOT, port = 0;
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
const BASE = (extra) => { if (localStorage.getItem('mh_onboarded')) return; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1']) put(k, true);
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v); };
(async () => {
  await new Promise((r) => server.listen(0, r)); port = server.address().port; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright')); const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const device = async (extra) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
    await c.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })); await c.addInitScript(BASE, { ...STAY, ...extra });
    for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await c.addInitScript(s); c.errs = []; c.on('weberror', (e) => { const x = e.error(); if (/SecurityError/.test(String(x)) && !/http:\/\/localhost/.test(x.stack || '')) return; /* 空のページで、この道具の下ごしらえの行が動いた分(ゲームの行ではない) */ c.errs.push(String(x)); }); return c; };
  const all = (p) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const oldOf = (o) => NAMES.filter((n) => old(n) in o), openOf = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith(now(''))));
  const kept = (o) => [...Object.entries(KEEP).filter(([k, v]) => o[k] !== v).map(([k]) => `${k}=${o[k]}`), ...Object.keys(STAY).filter((k) => !(k in o)).map((k) => `${k} が無い`)].join(' ');
  const boot = async (p) => { await p.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 90 && !(await p.locator('.mh-home-player').count()); i++) { await p.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 500 }).catch(() => {}); await p.waitForTimeout(300); }
    if (!(await p.locator('.mh-home-player').count())) throw new Error('HOMEに着かない'); await p.waitForTimeout(4600); };
  const toPick = async (p) => { for (let i = 0; i < 240 && !(await p.locator('[data-beat-quest-starter-go]').count()); i++) { await p.evaluate(() => { const vis = (x) => x && x.getClientRects().length, st = document.querySelector('[data-event-story]');
      if (st) { const b = [...st.querySelectorAll('button')]; return (b.find((x) => /^スキップ/.test(x.innerText.trim())) || b.find((x) => /^次へ$/.test(x.innerText.trim())) || st.querySelector('[data-story-sheet]') || st).click(); }
      const close = [...document.querySelectorAll('button')].find((b) => vis(b) && /^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test(b.innerText.trim())); if (close) return close.click();
      for (const s of ['[data-beat-quest-opening-skip]', '[data-beat-quest-opening-go]', '[data-rhythm-hub-intro-ok]', '[data-rhythm-mode-hub]', '[data-home-fac="rhythm"]']) { const x = document.querySelector(s); if (vis(x)) return x.click(); } }); await p.waitForTimeout(250); }
    return p.locator('[data-beat-quest-starter-go]').count(); };
  const line = (p) => p.evaluate(() => document.querySelector('[data-beat-quest-starter-tried]')?.innerText || '');
  const pick = async (p, sp) => { await p.waitForTimeout(500); await p.locator(`[data-beat-quest-starter-card="${sp}"]`).tap(); await p.waitForTimeout(300); await p.locator('[data-beat-quest-starter-go]').tap(); await p.waitForTimeout(2500); };
  const shot = (p, n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, `${n}.png`) }) : null);
  const reopen = async (c, p, tag, times) => { // 進んだ記録を全部のキーに入れて、開き直しても1文字も変わらない事
    const mine = Object.fromEntries(NAMES.map((n) => [now(n), tried[old(n)]])); const have = openOf(await all(p)); await p.close(); const w = await c.newPage(); await w.route('**/blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: ' ' })); await w.goto(`http://localhost:${port}/blank`);
    await w.evaluate((m) => { for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); }, { ...mine, ...have }); const want = openOf(await all(w)); await w.close(); let last;
    for (let i = 1; i <= times; i++) { last = await c.newPage(); await boot(last); const got = openOf(await all(last)); const lost = NAMES.filter((n) => got[now(n)] !== want[now(n)]); must(!lost.length, `${tag}: 公開の後の記録27個は、${i}回目に開き直しても1文字も変わらない`, lost.map((n) => `${n}: ${want[now(n)]} → ${got[now(n)]}`).join(' / ')); if (i < times) await last.close(); }
    return last; };
  const scenes = {
    1: async () => { const c = await device({ ...tried, ...KEEP }); let p = await c.newPage(); await boot(p); let o = await all(p);
      must(oldOf(o).join() === 'story_v2' && !(DONE in o), '1 記録あり: 起動の後は、知らせるための物語の控え1つだけ残る(印はまだ)', oldOf(o).join()); must(!kept(o), '1 記録あり: 残す物はそのまま', kept(o));
      must(await toPick(p), '1 記録あり: 相棒選びから始まる'); must(/初めから/.test(await line(p)), '1 記録あり: 1行の知らせが出る'); await p.waitForTimeout(800); await shot(p, '1-kiroku-ari');
      const before = await all(p); await pick(p, 'Tiger'); o = await all(p); must(!oldOf(o).length && o[DONE] === '{"v":1}', '1 記録あり: 相棒を決めたら27個とも無くなり、専用の印が付く', oldOf(o).join()); must(/Tiger/.test(o[now('starter_v2')] || ''), '1 記録あり: 新しい名前に相棒が入る');
      const gone = Object.keys(before).filter((k) => !(k in o) && !NAMES.some((n) => old(n) === k)); must(!gone.length && !kept(o), '1 記録あり: 27個のほかに消えたキーが無い', gone.join() + kept(o));
      p = await reopen(c, p, '3 遊んで開き直す(試した人)', 2); must(!kept(await all(p)), '3 遊んで開き直す: 残す物もそのまま', kept(await all(p)));
      await p.evaluate((t) => { for (const [k, v] of Object.entries(t)) localStorage.setItem(k, v); }, tried); const was = openOf(await all(p)); await p.close(); p = await c.newPage(); await boot(p); o = await all(p); must(oldOf(o).length === 27 && JSON.stringify(openOf(o)) === JSON.stringify(was), '3 前の名前の物が後から戻っても、印があるので二度と捨てず、公開の後の記録もそのまま', oldOf(o).length); must(!c.errs.length, '1・3 画面のエラーが無い', c.errs.join(' / ')); await c.close(); },
    2: async () => { const c = await device(KEEP); let p = await c.newPage(); await boot(p); let o = await all(p); must(!oldOf(o).length && !(DONE in o) && !kept(o), '2 記録無し: 何も消えず、印も書かない', kept(o));
      must(await toPick(p), '2 記録無し: 相棒選びから始まる'); must((await line(p)) === '', '2 記録無し: 知らせは出ない'); await p.waitForTimeout(800); await shot(p, '2-kiroku-nashi'); await pick(p, 'Mocchi'); o = await all(p); must(/Mocchi/.test(o[now('starter_v2')] || '') && !(DONE in o), '2 記録無し: 相棒が入る・印は無いまま');
      p = await reopen(c, p, '3 遊んで開き直す(初めての人)', 2); must(!kept(await all(p)), '2 記録無し: 残す物はそのまま', kept(await all(p))); must(!c.errs.length, '2 画面のエラーが無い', c.errs.join(' / ')); await c.close(); },
    4: async () => { const c = await device({ ...tried, ...KEEP }); let a = await c.newPage(), b = await c.newPage(); await Promise.all([boot(a), boot(b)]); let o = await all(a); must(oldOf(o).join() === 'story_v2' && !kept(o), '4 窓2つ: 同時に開いても、残るのは物語の控えだけ・残す物はそのまま', oldOf(o).join() + kept(o));
      await a.bringToFront(); must(await toPick(a), '4 窓2つ: 片方で相棒選びへ'); await pick(a, 'Suezo'); o = await all(a); const s = o[now('starter_v2')]; must(/Suezo/.test(s || '') && !oldOf(o).length && DONE in o, '4 窓2つ: 片方で決めると、記録が入り、前の物は無くなる', oldOf(o).join());
      await b.bringToFront(); await b.waitForTimeout(1500); must((await all(b))[now('starter_v2')] === s, '4 窓2つ: もう片方へ移っても、決めた相棒はそのまま'); await b.close(); b = await c.newPage(); await boot(b); must((await all(b))[now('starter_v2')] === s, '4 窓2つ: もう片方を開き直しても、決めた相棒はそのまま'); await b.close(); a = await reopen(c, a, '4 窓2つ', 1);
      if (OLDROOT) { root = path.resolve(OLDROOT); const z = await c.newPage(); await boot(z); root = ROOT; const was = openOf(await all(z)); await z.evaluate(async ([k]) => { await storeSet(k, { v: 1, started: [1], cleared: [] }); }, [old('story_v2')]); o = await all(z); must(oldOf(o).includes('story_v2'), '4 前の版の窓: 前の名前へ書き戻した'); const n = await c.newPage(); await boot(n); o = await all(n); must(JSON.stringify(openOf(o)) === JSON.stringify(was) && !kept(o), '4 前の版の窓が残っていても、公開の後の記録はそのまま', kept(o)); } else console.log('--- 前の版の窓は見ていない(--old で渡す)');
      must(!c.errs.length, '4 画面のエラーが無い', c.errs.join(' / ')); await c.close(); },
  };
  for (const k of [1, 2, 4]) if (ONLY.includes(String(k)) || (k === 1 && ONLY.includes('3'))) { try { await scenes[k](); } catch (e) { must(false, `${k} 止まった`, e.message); } }
  await browser.close(); server.close(); console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
})();
