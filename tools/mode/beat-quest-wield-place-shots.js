#!/usr/bin/env node
// 入口(3体が並ぶ所)と装備の画面で、体験版の3体が武器を持つ絵(39-beat-quest-wield.jsx の dress)を撮る・調べる。印は切のまま(撮るブラウザの中だけ窓の旗で出す)。先に node tools/build.js
//   node tools/mode/beat-quest-wield-place-shots.js --out <dir> [--sizes 390x844,320x568,568x320,844x390] [--party Mocchi:hammer,Tiger:sword,Suezo:whip] [--tier 1] [--rarity N] [--off] [--dye 'Suezo=custom:200:80:55,,…']
//     [--scenes hub,gear,swap,perf]
//     --row … 入口を、武器を持ったまま今までの横一列の並びでも撮る(hub-row-…)
//   hub 入口 / gear 装備の画面を3体分 / swap 1体目の武器を持ち替えて外し、毎コマ、絵が空白にならないか・体の大きさが跳ばないかを数える / perf 画面を開く時間・いちばん長い仕事・メモリ(CPU を4倍遅く・3回の中央)
// 保存は撮るブラウザの中だけ・通信は止める
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, has = (k) => A.includes(k);
const OUT = path.resolve(opt('--out', '.')), SIZES = opt('--sizes', '390x844,320x568,568x320,844x390').split(',').map((s) => s.split('x').map(Number)), PARTY = opt('--party', 'Mocchi:hammer,Tiger:sword,Suezo:whip').split(',').map((s) => s.split(':')), SCENES = opt('--scenes', 'hub,gear').split(','), OFF = has('--off'), NAME = opt('--name', OFF ? 'off' : 'on');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = ([party, tier, rarity, off, dye]) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); window.__mhBeatQuestWield = !off; if (localStorage.getItem('mh_beat_quest_party_v2')) return;
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_dungeon_intro_seen_v1']) put(k, true);
  const col = Object.fromEntries(dye.split(';').filter(Boolean).map((r) => { const [sp, l] = r.split('='); return [sp, l.split(',').map((c) => c || null)]; })), seq = Array.from({ length: 7 }, (_, i) => i + 1);
  localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_party_v2', { members: party.map(([sp]) => ({ sp, exp: 900, ...(col[sp] ? { colors: col[sp] } : {}) })) }); put('mh_beat_quest_starter_v2', { v: 1, pick: party[0][0], joined: [party[1][0], party[2][0]] }); put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard', 'ex-gauge', 'ex-full', 'hub-open', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge'] });
  const items = party.filter((p) => p[1]).map(([, form], i) => ({ uid: `a${i}`, form, rarity, tier, plus: 0, dup: 0 })); for (const [i, form] of ['sword', 'spear', 'hammer'].entries()) items.push({ uid: `s${i}`, form, rarity: 'U', tier: 2, plus: 0, dup: 0 });
  put('mh_beat_quest_weapons_v3', { v: 3, items }); put('mh_beat_quest_wield_v3', Object.fromEntries(party.map(([sp, f], i) => [sp, [f ? `a${party.slice(0, i).filter((p) => p[1]).length}` : null, null, null, null]])));
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); if (/\.js$/.test(f)) { const s = fs.readFileSync(f, 'utf8'); return r.end(s.replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;')); } fs.createReadStream(f).pipe(r); }).listen(0);
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  await Promise.all(SIZES.map(async ([W, H]) => {
    const tag = `${NAME}-${W}x${H}`, page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); await page.addInitScript(INIT, [PARTY, Number(opt('--tier', 1)), opt('--rarity', 'N'), OFF, opt('--dye', '')]);
    const shot = (n) => page.screenshot({ path: path.join(OUT, `${n}-${tag}.jpg`), type: 'jpeg', quality: 92 }), click = (s) => page.evaluate((q) => { const x = document.querySelector(q); if (!x) throw new Error('無い: ' + q); x.click(); }, s);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && !b.closest('[data-rhythm-hub],[data-beat-quest-gear]') && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(250); } };
    const ARMED = OFF ? 0 : PARTY.filter((p) => p[1]).length, ready = (sel, n = ARMED) => page.waitForFunction(([s, n]) => { const l = [...document.querySelectorAll(s)]; return l.length && l.every((x) => x.complete && x.naturalWidth > 1 && /^blob:/.test(x.src)) && l.filter((x) => x.hasAttribute('data-wield')).length >= n; }, [sel, n], { timeout: 25000 }).then(() => page.waitForTimeout(250));
    try {
      await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 }); await close();
      await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await close();
      const HUB = '.mhbh-mem .art', HERO = '.mhqg-hero .mon img';
      if (SCENES.includes('perf')) { // 1回ごとに入口を開き直す。焼いた絵の控えは毎回空にする
        const cdp = await page.context().newCDPSession(page), bcdp = await br.newBrowserCDPSession(), got = [], med = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1]; await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        const back = () => page.evaluate(() => { const b = document.querySelector('[data-rhythm-hub] .mh-screen-head button, [data-beat-quest-gear] .mh-screen-head button'); if (b) b.click(); });
        for (let k = 0; k < 3; k++) for (const [name, go, sel, box] of [['入口', '[data-rhythm-mode-hub]', HUB, '[data-rhythm-hub] .mhbh-mem'], ['装備', '[data-rhythm-hub-gear]', HERO, '[data-beat-quest-gear="loadout"]']]) {
          const r = await page.evaluate(async ([go, sel, box, off]) => { for (const u of [...beatQuestArtDone.values()]) URL.revokeObjectURL(u); beatQuestArtCache.clear(); beatQuestArtDone.clear(); const T = { long: 0, sum: 0 }, ob = new PerformanceObserver((l) => l.getEntries().forEach((e) => { T.long = Math.max(T.long, e.duration); T.sum += e.duration; })); ob.observe({ type: 'longtask' }); const t0 = performance.now(), tick = () => new Promise((ok) => requestAnimationFrame(ok)); document.querySelector(go).click(); while (!document.querySelector(box)) await tick(); T.open = performance.now() - t0; let first = 0; for (;;) { const l = [...document.querySelectorAll(sel)]; const seen = l.length && l.every((x) => x.complete && x.naturalWidth > 1); if (seen && !first) first = performance.now() - t0; if (seen && l.every((x) => /^blob:/.test(x.src) && (off || x.hasAttribute('data-wield')))) break; if (performance.now() - t0 > 30000) { T.late = true; break; } await tick(); } T.first = first; T.done = performance.now() - t0; await new Promise((ok) => setTimeout(ok, 300)); ob.disconnect(); return T; }, [go, sel, box, OFF]);
          got.push({ name, ...r }); if (name === '入口') continue; await back(); await page.waitForTimeout(500); await back(); await page.waitForTimeout(700); if (await page.evaluate(() => !document.querySelector('[data-rhythm-mode-hub]'))) { await back(); await page.waitForTimeout(700); }
        }
        await click('[data-rhythm-mode-hub]'); await ready(HUB); await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(1500); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize, art = await page.evaluate(async () => { const l = [...document.querySelectorAll('.mhbh-mem .art')]; let b = 0; for (const x of l) b += (await (await fetch(x.src)).blob()).size; return [l.reduce((n, x) => n + x.naturalWidth * x.naturalHeight * 4, 0), b]; }), pids = (await bcdp.send('SystemInfo.getProcessInfo')).processInfo.filter((x) => x.type === 'renderer').map((x) => x.id); let pss = 0; for (const p of pids) try { pss = Math.max(pss, Number(/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${p}/smaps_rollup`, 'utf8'))[1])); } catch (e) { /* 見えない時は 0 */ }
        for (const n of ['入口', '装備']) { const l = got.filter((x) => x.name === n), f = (k) => med(l.map((x) => x[k])).toFixed(0); console.log(`${tag} ${n}: 開く ${f('open')}ms・絵が出る ${f('first')}ms・仕上がり ${f('done')}ms・いちばん長い仕事 ${f('long')}ms・長い仕事の合計 ${f('sum')}ms${l.some((x) => x.late) ? '(間に合わず)' : ''}`); }
        console.log(`${tag} メモリ(入口で止まった時): JS ${(heap / 1048576).toFixed(1)}MB・3体の絵 広げて ${(art[0] / 1048576).toFixed(1)}MB(ファイル ${(art[1] / 1024).toFixed(0)}KB)・描く側の全部 ${(pss / 1024).toFixed(0)}MB`); return;
      }
      await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 }); await page.waitForTimeout(700); await close(); await click('[data-rhythm-hub-intro-ok]').catch(() => {});
      if (SCENES.includes('hub')) { await ready(HUB); await shot('hub'); if (has('--row')) { await page.evaluate(() => document.querySelector('[data-rhythm-hub-party]').classList.remove('armed')); await page.waitForTimeout(200); await shot('hub-row'); await page.evaluate(() => document.querySelector('[data-rhythm-hub-party]').classList.add('armed')); } }
      if (SCENES.includes('gear') || SCENES.includes('swap')) {
        await click('[data-rhythm-hub-gear]'); await page.waitForSelector('[data-beat-quest-gear="loadout"]', { timeout: 15000 });
        if (SCENES.includes('gear')) for (let i = 0; i < 3; i++) { await page.evaluate((i) => document.querySelectorAll('[data-beat-quest-gear-who] button')[i].click(), i); await page.waitForTimeout(120); await ready(HERO, !OFF && PARTY[i][1] ? 1 : 0); await shot(`gear${i}`); }
        if (SCENES.includes('swap')) {
          await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-who] button')[0].click()); await page.waitForTimeout(120); await ready(HERO, 1);
          await page.evaluate((s) => { const L = window.__log = []; const f = () => { const x = document.querySelector(s); L.push(x ? [x.complete && x.naturalWidth > 1 && !/^data:/.test(x.src), x.hasAttribute('data-wield'), x.src.slice(-6), Math.round(x.getBoundingClientRect().height / (x.hasAttribute('data-wield') ? 1 + BEAT_QUEST_GRIP_PAD * 2 : 1))] : [null]); if (window.__log === L) requestAnimationFrame(f); }; f(); }, HERO);
          const put = async (uid) => { await click('[data-beat-quest-arm-slot="0"] button'); await page.waitForTimeout(200); await click(uid ? `[data-beat-quest-arm-candidate="${uid}"]` : '[data-beat-quest-arm-off]'); await page.waitForTimeout(200); if (uid === 's0') await shot('swap-pick'); await click('[data-beat-quest-arm-go]'); await page.waitForTimeout(1600); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-beat-quest-arm-window] button')].find((x) => x.innerText.trim() === '閉じる'); if (b) b.click(); }); await page.waitForTimeout(200); await shot(`swap-${uid || 'none'}`); };
          for (const u of ['s0', 's1', 's2', '']) await put(u); const L = await page.evaluate(() => { const l = window.__log; window.__log = null; return l; }), seq = []; for (const q of L) { const k = JSON.stringify(q); if (seq[seq.length - 1] !== k) seq.push(k); }
          const blank = L.filter((q) => !q[0]).length; if (blank) bad++; console.log(`${tag} 持ち替え: ${L.length}コマ・空白 ${blank}コマ・移り変わり ${seq.join(' → ')}`);
        }
      }
    } catch (e) { bad++; console.log(tag, String(e).slice(0, 400)); await shot('error').catch(() => {}); }
    if (errs.length) { bad++; console.log(tag, 'エラー', errs); } else console.log(tag, 'エラー0');
  }));
  await br.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})();
