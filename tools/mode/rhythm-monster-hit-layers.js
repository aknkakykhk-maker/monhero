#!/usr/bin/env node
// モンスターノーツを取った瞬間に、合成の層がいくつ増え・どれだけの広さを塗り直すかを数える(2026-12-22 社長「モンスターノーツ取るとかくつくとこがある」)。
//
//   node tools/mode/rhythm-monster-hit-layers.js [--song almagest --diff HARD] [--effect MINIMAL] [--cutin 0] [--hits 1] [--steady off(前の動き)] [--shot 絵の名前の頭(叩いた約0.4秒後を撮る。撮る回は数えない)] [--ref 版]
//
// 【なぜあるか】実機の記録(stats.mon)では、叩いて2〜8ms後のコマだけが 60〜140ms。そのコマの JS は1〜5ms で、止まっているのは JS の外(層を作る・塗る)。
// 数える物(叩く0.4秒前〜1.8秒後): 新しくできた層・大きさが変わった層(部品の名前つき)・塗った広さ(Paint の面積)・塗った回数。
// ★Chromium の数え方で、iPhone(WebKit)とは層の決まりが違う。前と後・設定どうしの比べに使う。実機で直ったかは stats.mon を見る。合格・不合格の検査ではない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), fs = require('fs'); const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const SONG = arg('song', 'almagest'), DIFF = arg('diff', 'HARD'), EFFECT = arg('effect', ''), CUTIN = arg('cutin', ''), HITS = Number(arg('hits', 1)) || 1, REF = arg('ref', ''), LY = arg('ly', ''), STEADY = arg('steady', ''), SHOT = arg('shot', '');
const TEAM = arg('team', 'Mocchi,Golem,Tiger,Pixie').split(',');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js'), { installPlayer } = require('../playbot/scenarios/rhythm.js'), { touchInputSource } = require('../playbot/lib/touch-input.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let base = null; const read = (rel) => { if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null; const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null; };
const settings = { ...(EFFECT ? { effectAmount: EFFECT } : {}), ...(CUTIN === '0' ? { monsterCutIn: false } : {}) };
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); localStorage.setItem('mh_rhythm_canvas_v1', 'webgl'); put('mh_rhythm_owned_songs_v1', ['${SONG}']);
  put('mh_masu_migrated', true); put('mh_masu_mons', ${JSON.stringify(TEAM.map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `検査${i + 1}`, bondXp: 5000, createdAt: i + 1 })))}); put('mh_rhythm_monsters_v1', ${JSON.stringify(TEAM.map((b, i) => `m${i + 1}`))});
  put('mh_rhythm_settings_v1', ${JSON.stringify(settings)}); ${LY ? `localStorage.setItem('mh_rhythm_mon_layers_v1', '${LY}');` : ''} ${STEADY ? `localStorage.setItem('mh_rhythm_mon_steady_v1', '${STEADY}');` : ''} window.__mhSupabaseStubbed = true; })()`;
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 797 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
    await ctx.route('**/*', async (route) => { const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort(); const rel = decodeURIComponent(m[1].split('?')[0]), b = read(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(seed); await ctx.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    const text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re), click = (q) => page.evaluate((s) => document.querySelector(s)?.click(), q);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1200); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close(); await click('[data-rhythm-mode-solo]'); await page.waitForSelector('[data-rhythm-song-row]', { timeout: 15000 }); await page.waitForTimeout(600); await close();
    const nm = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName, SONG);
    await page.evaluate((n) => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find((x) => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(n)); (r.matches('button') ? r : r.querySelector('button') || r).click(); }, nm);
    await page.waitForTimeout(600); await click(`[data-rhythm-song-version="${SONG}"]`); await click(`[data-rhythm-difficulty="${DIFF}"]`); await page.waitForTimeout(500); await text('^(▶\\s*)?決定$');
    await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 40000, polling: 100 });
    await page.evaluate(`(${installPlayer})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
    // モンスターノーツの場所は譜面の正本から読む(演奏中の読み出しには枠の番号が無い)。t(時刻,場所,幅,枠)
    const src = String(read(`monster-hero/rhythm-charts/${SONG}.js`)), at = src.search(new RegExp(`${DIFF[0]}${DIFF.slice(1).toLowerCase()}Notes:`)), body = at < 0 ? '' : src.slice(at, src.indexOf('Notes:', at + 20) > 0 ? src.indexOf('Notes:', at + 20) : undefined);
    const mons = [...body.matchAll(/\bt\((\d+),[^,()]+,[^,()]+,([1-4])\)/g)].map((x) => ({ t: +x[1], s: +x[2] })).sort((a, b) => a.t - b.t);
    console.log(`■ ${SONG} ${DIFF} ${EFFECT || '既定の演出量'}${CUTIN === '0' ? '・カットインなし' : ''}${LY ? `・ly=${LY}` : ''}${STEADY ? `・steady=${STEADY}` : ''}${REF ? `・${REF}` : ''} モンスターノーツ ${mons.map((m) => `${m.s}枠@${(m.t / 1000).toFixed(1)}秒`).join(' ')}`);
    let layers = []; const names = new Map(); cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) { layers = e.layers; if (log) log.push([Date.now(), e.layers]); } });
    const nameOf = async (id) => { if (!id) return '(根)'; if (names.has(id)) return names.get(id); let r = '?'; try { const { node } = await cdp.send('DOM.describeNode', { backendNodeId: id }); const at = node.attributes || [], d = at.filter((x, i) => i % 2 === 0 && x.startsWith('data-')); r = `${node.nodeName.toLowerCase()}${node.pseudoType ? '::' + node.pseudoType : ''}${d.length ? `[${d[0]}]` : ''}`; if (node.pseudoType) r += '(両サイドの輪など)'; } catch (e) {} names.set(id, r); return r; };
    let log = null; await cdp.send('DOM.enable'); await cdp.send('LayerTree.enable');
    for (const m of mons.slice(0, HITS)) {
      await page.waitForFunction((t) => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= t, m.t - 900, { timeout: 200000, polling: 16 });
      if (SHOT) { await page.waitForFunction((t) => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= t, m.t + 400, { timeout: 60000, polling: 'raf' }); await page.screenshot({ path: `${SHOT}-${m.s}.png` }); await page.waitForTimeout(1300); await page.screenshot({ path: `${SHOT}-${m.s}-after.png` }); continue; }
      const before = new Map(layers.filter((l) => l.drawsContent).map((l) => [l.layerId, l])); log = [];
      await browser.startTracing(page, { categories: ['devtools.timeline', 'blink.user_timing'] }); await page.waitForFunction((t) => { const n = window.__mhTestHooks?.rhythmSongMs?.() ?? -1; if (n >= t && !window[`__hit${t}`]) { window[`__hit${t}`] = 1; performance.mark('mh-hit'); } return n >= t + 1700; }, m.t - 10, { timeout: 60000, polling: 'raf' });
      const tr = JSON.parse((await browser.stopTracing()).toString()).traceEvents, seen = new Map(), all = log; log = null;
      for (const [, ls] of all) for (const l of ls) if (l.drawsContent) { const b = before.get(l.layerId); if (!b || b.width !== l.width || b.height !== l.height) { const k = `${l.layerId}`; if (!seen.has(k)) seen.set(k, { l, was: b }); } }
      const lastIds = new Set(((all.at(-1) || [])[1] || []).map((l) => l.layerId)), gone = [...before.values(), ...[...seen.values()].map((x) => x.l)].filter((l) => !lastIds.has(l.layerId)).length;
      const hit = (tr.find((e) => e.name === 'mh-hit') || {}).ts || 0, clamp = (v, hi) => Math.max(0, Math.min(hi, v));
      // 塗りは「叩く前の0.6秒」と「叩いた後の0.6秒」で比べる(面積は画面の中だけ)
      const sum = (from, to) => { const by = new Map(); let n = 0, all = 0; for (const e of tr) { if (e.name !== 'Paint' || !e.args?.data?.clip || e.ts < hit + from * 1000 || e.ts >= hit + to * 1000) continue; const c = e.args.data.clip, xs = [c[0], c[2], c[4], c[6]].map((v) => clamp(v, 390)), ys = [c[1], c[3], c[5], c[7]].map((v) => clamp(v, 797)), a = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) / (390 * 797); n += 1; all += a; const k = e.args.data.nodeName || '?'; by.set(k, (by.get(k) || 0) + 1); } return { n, all, by }; };
      const B = sum(-600, 0), A = sum(0, 600), dur = (nm, from, to) => (tr.filter((e) => e.name === nm && e.ts >= hit + from * 1000 && e.ts < hit + to * 1000).reduce((s, e) => s + (e.dur || 0), 0) / 1000).toFixed(1);
      const fresh = [...seen.values()].filter((x) => !x.was), px = fresh.reduce((s, x) => s + x.l.width * x.l.height, 0);
      console.log(`  ${m.s}枠: 層 ${before.size}枚 → 新しくできた層 ${fresh.length}枚・1.7秒後までに消えた層 ${gone}枚(画面 ${(px / (390 * 797)).toFixed(1)}枚ぶん)・塗った回数 前 ${B.n} → 後 ${A.n}・塗った面積 画面 前 ${B.all.toFixed(1)} → 後 ${A.all.toFixed(1)}枚ぶん・スタイル計算 ${dur('UpdateLayoutTree', -600, 0)} → ${dur('UpdateLayoutTree', 0, 600)}ms・配置 ${dur('Layout', -600, 0)} → ${dur('Layout', 0, 600)}ms`);
      console.log(`     増えた塗り: ${[...A.by].map(([k, v]) => [k, v - (B.by.get(k) || 0)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} +${v}`).join(' / ')}`);
      for (const x of fresh.sort((a, b) => b.l.width * b.l.height - a.l.width * a.l.height).slice(0, 12)) console.log(`     新 ${Math.round(x.l.width)}x${Math.round(x.l.height)} ${await nameOf(x.l.backendNodeId)}`);
    }
    if (errs.length) console.log(`  ※エラー ${errs[0]}`);
  } catch (e) { console.log(`NG: ${String(e).split('\n')[0].slice(0, 220)}`); process.exitCode = 1; } finally { await browser.close(); }
})();
