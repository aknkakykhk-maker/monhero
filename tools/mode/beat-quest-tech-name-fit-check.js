#!/usr/bin/env node
// 戦いの札で、体験版の3体が使う技の名前が「…」で切れずに、読める大きさ(9.5px以上)で全部入るかを、本物の画面で測る。
//   node tools/mode/beat-quest-tech-name-fit-check.js [--sizes 390x844,320x568,844x390,568x320] [--shots <フォルダ>]
//   名前は 武器で覚える技(20種 × 弱い・強い)と、その子の技の全部。札は、武器を4本持たせた隊の戦いの札(攻めの番)
//   保存は検査のブラウザの中だけ。通信は全部止める
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const SIZES = opt('--sizes', '390x844,320x568,844x390,568x320').split(',').map((s) => s.split('x').map(Number)), OUT = opt('--shots', ''); if (OUT) fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const INIT = () => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  const seq = Array.from({ length: 9 }, (_, i) => i + 1); put('mh_beat_quest_open_story_v2', { v: 1, started: seq, cleared: seq }); localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard', 'hub-open'] }); };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(`${c ? 'OK' : 'NG'} ${t}`); };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((k) => srv.listen(0, k));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { await Promise.all(SIZES.map(async ([W, H]) => {
    const page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await page.addInitScript(INIT); const Z = require('../boot/quiet-boot-seed'); for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(Z[f]());
    await page.addInitScript(require('../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(200); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForSelector('[data-rhythm-hub-story]', { timeout: 30000 }); await page.waitForTimeout(500); await page.evaluate(() => document.querySelector('[data-rhythm-hub-story]').click()); await page.waitForSelector('[data-beat-quest-map]', { timeout: 30000 });
    // 武器を4本持たせた隊で戦いを開き、本物の札を4枚出す
    await page.evaluate(async () => { const members = ['Tiger', 'Mocchi', 'Suezo'].map((sp) => ({ sp, exp: 900 })), plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(4), seed: 11 }), forms = ['stick', 'axe', 'claw', 'staff'], items = forms.map((form, i) => ({ uid: `a${i}`, form, rarity: 'N', tier: 1, plus: 0, dup: 0 }));
      const b = beatQuestTurnStart({ party: { members }, boss: plan[0], tier: 2, equip: { arms: { v: 3, items }, armWield: { [beatQuestMemberKey(members[0])]: items.map((x) => x.uid) }, armSlots: 4 }, progression: true }); b.queue = [...b.queue].sort((p, q) => (q.who === 'ally') - (p.who === 'ally') || (p.i || 0) - (q.i || 0)); BEAT_QUEST_BOSS_SEEN.key = '11|0|0'; await BEAT_QUEST_STORE.update(() => ({ battle: b })); });
    await page.waitForSelector('[data-beat-quest-techs] .bqv-tech .fit', { timeout: 20000 }); await page.waitForTimeout(600);
    const r = await page.evaluate(() => {
      const names = new Set(); for (const sp of BEAT_QUEST_TRIAL_TEAM) { beatQuestTechsOf(sp).forEach((t) => names.add(t.name)); BEAT_QUEST_ARM_MOVES[sp].split('|').forEach((x) => x.split('>').forEach((n) => names.add(n))); [...Object.values(BEAT_QUEST_ARM_STEPS[sp] || {}), ...Object.values(BEAT_QUEST_ARM_LINE_NAMES[sp] || {})].forEach((x) => x.split(/[|/]/).forEach((n) => names.add(n))); }
      const cells = [...document.querySelectorAll('[data-beat-quest-techs] .bqv-tech .fit')], out = []; let min = 99;
      for (const n of names) for (const u of cells) { u.textContent = n; u.style.setProperty('--n', Array.from(n).reduce((a, ch) => a + (ch.charCodeAt(0) < 256 ? 0.6 : 1), 0.3)); const g = document.createRange(); g.selectNodeContents(u); const t = g.getBoundingClientRect(), e = u.parentElement.getBoundingClientRect(), c = u.closest('.bqv-tech').getBoundingClientRect(), rk = u.parentElement.nextElementSibling, k = rk && rk.getClientRects().length ? rk.getBoundingClientRect() : null, px = parseFloat(getComputedStyle(u).fontSize), fl = [...u.closest('.bqv-tech').querySelectorAll('.bqv-flames')].map((x) => x.getBoundingClientRect()).filter((x) => x.width > 0); min = Math.min(min, px);
        if (t.right > e.right + 0.6 || t.right > c.right || t.height > px * 1.9 || px < 9.5 || fl.some((x) => t.right > x.left + 0.5 && t.left < x.right && t.bottom > x.top + 2 && t.top < x.bottom - 2) || (k && t.right > k.left + 1 && t.bottom > k.top + 1 && t.top < k.bottom - 1)) out.push(`${n}(${px.toFixed(1)}px 字${Math.round(t.width)} 枠${Math.round(e.width)})`); }
      // 写真用に、長い名前を並べておく
      ['つながるワンツー', 'コンビネーション', '空中回転アタック', '炎撃'].forEach((n, i) => { if (cells[i]) { cells[i].textContent = n; cells[i].style.setProperty('--n', Array.from(n).length + 0.3); } });
      return { n: names.size, cells: cells.length, min, out: [...new Set(out)] }; });
    if (OUT) await page.screenshot({ path: path.join(OUT, `names-${W}x${H}.jpg`), type: 'jpeg', quality: 88 });
    ok(r.n >= 40 && r.cells >= 4, `${W}x${H}: 技の名前 ${r.n}個を、札 ${r.cells}枚に入れて測った`); ok(!r.out.length, `${W}x${H}: どの名前も切れない・重ならない(いちばん小さい字 ${r.min.toFixed(1)}px)${r.out.length ? ' — ' + r.out.slice(0, 6).join(' ') : ''}`); ok(!errs.length, `${W}x${H}: 画面のエラーが無い ${errs[0] || ''}`);
  })); } finally { await br.close(); srv.close(); }
  console.log(bad ? `${bad}件 NG` : '全部OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('NG 検査が最後まで動かなかった', String(e).slice(0, 300)); process.exit(1); });
