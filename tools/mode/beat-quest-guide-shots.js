#!/usr/bin/env node
// ビートクエストの遊び方の案内のうち、装備の仕組みの6場面(LEVEL-AND-TECH-PLAN.md §16-11)の止め絵を撮る。
//   node tools/mode/beat-quest-guide-shots.js --out <フォルダ> [--sizes 390x844,844x390,320x568]
// 【撮る物】 wpn-drop(武器の落とし物)・gear-slots / gear-sub / wpn-up(装備の画面)・forge(鍛冶)・tech-wpn(技セットの窓)
//   古い案内は見たことにする。武器・持ち物・熟練の進化(wup)は撮るブラウザの中だけで置く。本物の Supabase へは送らない(通信は止める)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9419));
const SIZES = String(argOf('--sizes', '390x844,844x390,320x568')).split(',').map((s) => s.split('x').map(Number));
fs.mkdirSync(OUT, { recursive: true });
const NEW = ['wpn-drop', 'gear-slots', 'gear-sub', 'wpn-up', 'forge', 'tech-wpn'];
const SRC = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-guide.jsx'), 'utf8');
const OLD = [...SRC.matchAll(/\{ id: '([a-z0-9-]+)', who:/g)].map((m) => m[1]).filter((x) => !NEW.includes(x));

const INIT = ([cl, seen]) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  // 物語の進み具合は場面ごとに決める(addInitScript の引数)。案内は見ていないことにする
  if (!localStorage.getItem('mh_beat_quest_open_story_v2') && cl.length) put('mh_beat_quest_open_story_v2', { v: 1, started: cl, cleared: cl });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // その進み具合の子なら見終わっているはずの案内は見たことにする
  if (seen.length && !localStorage.getItem('mh_beat_quest_open_tutorial_v2')) put('mh_beat_quest_open_tutorial_v2', { v: 1, seen });
};


const coachNow = () => { const el = document.querySelector('[data-beat-quest-coach]'); return el ? el.getAttribute('data-beat-quest-coach') : ''; };

(async () => {
  http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? '/monster-hero/index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(f).toLowerCase();
    const t = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
  const rows = [], errors = [];
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    let page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String(e && e.message || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT, [[1, 2], OLD]);
    await page.addInitScript(() => { localStorage.setItem('mh_beat_quest_gear_v1', JSON.stringify({ items: [{ uid: 'gs1', base: 'twin_bell' }, { uid: 'gs3', base: 'heavy_shield' }, { uid: 'gs4', base: 'mu_horn' }] })); localStorage.setItem('mh_beat_quest_loadout_v1', JSON.stringify({ Mocchi: { charm: 'gs3' } })); });
    const got = new Set();
    const boot = async (page) => {
      const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
      const closeOverlays = () => closeOverlaysOf(page);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
      await passTitle(page, { timeout: 30000 });
      await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
      for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
      await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
      await closeOverlays();
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
      await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 });
      await closeOverlays();
      for (let i = 0; i < 40 && (await page.locator('[data-event-story]').count()); i++) { await closeOverlays(); await page.waitForTimeout(300); }
      await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]').click());
      await page.waitForSelector('[data-beat-quest]', { timeout: 15000 });
      await closeOverlays();
    };

    const shotCoach = async (where, waitMs = 2500) => {
      let id = '';
      for (let t = 0; t <= waitMs; t += 100) { id = await page.evaluate(coachNow); if (id && !got.has(id)) break; await page.waitForTimeout(100); }
      if (!id || got.has(id)) return '';
      await page.waitForTimeout(400);
      got.add(id);
      const f = path.join(OUT, `${id}-${tag}.png`), w = f.replace(/\.png$/, '.webp');
      await page.screenshot({ path: f }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-quality', '82', w]); fs.unlinkSync(f);
      rows.push({ tag, id, where, file: path.basename(w), text: await page.evaluate(() => (document.querySelector('[data-beat-quest-coach] b') || {}).textContent || '') });
      console.log(`  ${id}-${tag}`);
      return id;
    };
    const tap = async (sel) => { try { await page.locator(sel).first().click({ timeout: 5000 }); return true; } catch (_) { return false; } };
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    const closeOverlaysOf = async (page) => {
      for (let i = 0; i < 24; i++) {
        const closed = await page.evaluate(() => {
          const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-map],[data-rhythm-mode-select],[data-beat-quest-gear]');
          const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
          if (b) { b.click(); return true; }
          return false;
        });
        if (!closed) break;
        await page.waitForTimeout(400);
      }
    };
    await boot(page);
    // 1体目に武器を持たせ、熟練の進化があったことにする(撮るブラウザの中だけ)
    await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(), m = s.party.members[0], key = beatQuestMemberKey(m);
      const w = beatQuestWeaponMake({ uid: 'shotwpn', sp: m.sp, form: 'bow', rarity: 'U' }, () => 0);
      return BEAT_QUEST_STORE.update(() => ({ weapons: { ...(s.weapons || {}), items: [...((s.weapons && s.weapons.items) || []), w] }, wield: { ...(s.wield || {}), [key]: w.uid }, wup: { n: 1, ups: [{ uid: w.uid }] } })); });
    await page.waitForTimeout(600);
    // 技セットの窓(tech-wpn)
    await tap('[data-beat-quest-techs-open]');
    await shotCoach('技セットの窓');
    await tap('[data-beat-quest-tech-sheet] .mhqb-tech:has(em.wp)'); await page.waitForTimeout(400);
    await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())); if (b) b.click(); });
    await page.waitForTimeout(600);
    // 装備の画面(gear-slots → gear-sub → wpn-up)
    await tap('[data-beat-quest-gear-open]'); await page.waitForTimeout(800);
    for (const [id, sel] of [['gear-slots', '[data-beat-quest-gear-slots] [data-beat-quest-gear-slot="charm"]'], ['gear-sub', '[data-beat-quest-gear-sub="0"]'], ['wpn-up', '[data-beat-quest-gear-wield]']]) {
      const got1 = await shotCoach('装備の画面');
      if (got1) { await tap(sel); await page.waitForTimeout(500); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-beat-quest-gear] button')].find((x) => /^たたむ$/.test((x.innerText || '').trim())); if (b) b.click(); }); await page.waitForTimeout(500); }
    }
    // 鍛冶(forge): 持ち物 → 1品 → 鍛える
    await tap('[data-beat-quest-gear-inv-open]'); await page.waitForTimeout(600);
    await tap('[data-beat-quest-gear-item][data-beat-quest-gear-uid="gs1"]'); await page.waitForTimeout(600);
    await tap('[data-beat-quest-gear-forge-open]'); await page.waitForTimeout(800);
    await shotCoach('鍛冶');
    await page.close();
    // 武器の落とし物(wpn-drop): 戦いを始め、勝った形にして落とし物を見せる
    const p2 = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    p2.on('pageerror', (e) => errors.push(`${tag} ${String(e && e.message || e).slice(0, 200)}`));
    await p2.route(/supabase\.co/, (r) => r.abort());
    await p2.addInitScript(INIT, [[1, 2], [...OLD, 'gear-slots', 'gear-sub', 'wpn-up', 'forge', 'tech-wpn']]);
    await p2.addInitScript(() => { localStorage.setItem('mh_beat_quest_open_party_v2', JSON.stringify({ members: ['Mocchi', 'Tiger', 'Pixie'].map((x) => ({ sp: x, exp: 0 })), bank: {} })); });
    await boot(p2);
    await p2.evaluate(() => document.querySelector('[data-beat-quest-start]').click());
    await p2.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
    await p2.evaluate(() => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return BEAT_QUEST_STORE.update(() => ({ battle: { ...b, over: 'win', run: { ...b.run, drop: ['twin_bell', 'gamble_ring', 'w:Pixie:bow:R:guard'], dropTaken: '' } } })); });
    await p2.waitForSelector('[data-beat-quest-loot-ready] [data-beat-quest-drop-weapon]', { timeout: 15000 });
    { const keep = page; page = p2; await shotCoach('落とし物'); page = keep; }
    await p2.close();
  }
  let md = `# ビートクエストの遊び方の案内(装備の仕組み・§16-11) 止め絵\n\n| 大きさ | 案内 | 出た場所 | 台詞 | 止め絵 |\n| --- | --- | --- | --- | --- |\n`;
  for (const r of rows) md += `| ${r.tag} | ${r.id} | ${r.where} | ${r.text} | ${r.file} |\n`;
  const seen = new Set(rows.map((r) => r.id));
  md += `\n## この道具では出なかった案内\n\n${NEW.filter((x) => !seen.has(x)).map((x) => `- ${x}`).join('\n') || 'なし'}\n`;
  md += `\n## ページのエラー\n\n${errors.length ? errors.map((e) => `- ${e}`).join('\n') : 'なし'}\n`;
  fs.writeFileSync(path.join(OUT, 'report.md'), md);
  console.log(md);
  await browser.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
