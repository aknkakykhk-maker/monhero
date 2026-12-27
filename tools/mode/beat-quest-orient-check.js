#!/usr/bin/env node
// ビートクエストの地図・戦い・装備を「縦 / 端末を横 / 縦横ボタンで回した横」で開き、
//   指で上から下まで送れる・見えるボタンが全部押せる(画面の外・札の下に隠れない)・戻れる を確かめる。
//   node tools/mode/beat-quest-orient-check.js [--out <dir>] [--cases 390x844,844x390,390x844r] [--only 地図,装備,戦い] [--scale 1]   末尾の r が、縦横ボタンで回した横
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = opt('--out', ''), SETS = { tate: '390x844,320x568', yoko: '844x390,568x320', rot: '390x844r,320x568r' }, CASES = opt('--cases', require('../ci/parts').pick(['tate', 'yoko', 'rot']).map((p) => SETS[p]).join(',')).split(','); // 台に分ける時は --part tate / yoko / rot(tools/ci/parts.js)
let PORT = 0;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
let chromium; try { ({ chromium } = require('playwright')); } catch (_) { try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch (e) { console.log('SKIP: playwright が入っていない'); process.exit(0); } }
const Z = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const SEED = () => {
  if (sessionStorage.getItem('mh_check_seeded')) return; sessionStorage.setItem('mh_check_seeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_first_battle_done_v1']) put(k, true);
  const seq = Array.from({ length: 5 }, (_, i) => i + 1);
  put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq }); localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge', 'play-guard'] });
  put('mh_beat_quest_bag_v2', { v: 1, items: Array.from({ length: 30 }, (_, i) => ({ uid: `t${i}`, base: ['wood_bangle', 'ribbon', 'traveler_scarf', 'earring', 'flower_crown', 'crown_shard'][i % 6], from: 'quest' })), mats: { shard: 0, stone: 0 } });
  window.__mhBeatQuestAllChapters = true;
};
let ng = 0; const lines = {};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0); await new Promise((ok) => srv.once('listening', ok)); PORT = srv.address().port;
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const run = async (name, part) => {
    const t0 = Date.now(), log = lines[`${name} ${part}`] = [], check = (t, ok, d = '') => { log.push(`${ok ? 'OK' : 'NG'}: ${name} ${t}${d ? ` — ${String(d).slice(0, 420)}` : ''}`); if (!ok) ng++; };
    const rot = name.endsWith('r'), [W, H] = name.replace('r', '').split('x').map(Number);
    const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(opt('--scale', 1)), hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage(), errs = [], cdp = await ctx.newCDPSession(page), wait = (ms) => page.waitForTimeout(ms);
    try {
      page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
      await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(Z[f]());
      await page.addInitScript(SEED);
      const txt = (p) => page.evaluate((s) => { const rx = new RegExp(s), x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (x) x.click(); return !!x; }, p);
      const cl = (q) => page.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); return !!b; }, q);
      const shot = (n) => (OUT ? page.screenshot({ path: path.join(OUT, `${n}-${name}.png`) }) : null);
      // 本物の指で押す・なぞる
      const tap = async (q) => { const p = await page.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent); if (!b) return null; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); if (!p) return false; await page.touchscreen.tap(p[0], p[1]); return true; };
      const swipe = async (x, y, dx, dy) => { const T = (type, a, b) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a, y: b }] }); await T('touchStart', x, y); for (let i = 1; i <= 8; i++) { await T('touchMove', x + dx * i / 8, y + dy * i / 8); await wait(16); } await T('touchEnd'); await wait(260); };
      // 見えるボタンが全部押せるか。送る箱の中は、送って見える所へ出してから真ん中を当てる
      const audit = async (n) => {
        const bad = await page.evaluate(() => {
          const out = [], W = innerWidth, H = innerHeight, top = [...document.querySelectorAll('[data-mh-modal],[role=dialog]')].filter((e) => e.offsetWidth).pop(), base = top || document;
          const sc = [...document.querySelectorAll('*')].filter((e) => e.scrollTop || e.scrollLeft).map((e) => [e, e.scrollTop, e.scrollLeft]);
          for (const b of base.querySelectorAll('button,[role=button]')) {
            if (!b.offsetWidth || b.disabled || getComputedStyle(b).visibility === 'hidden' || getComputedStyle(b).pointerEvents === 'none') continue;
            b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = (b.innerText || b.getAttribute('aria-label') || b.className || '').replace(/\s+/g, ' ').slice(0, 18);
            if (r.left < -1.5 || r.top < -1.5 || r.right > W + 1.5 || r.bottom > H + 1.5) { out.push(`外[${t}]${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); continue; }
            const side = (r.width > r.height ? [[r.left + r.width * 0.1, y], [r.left + r.width * 0.9, y]] : [[x, r.top + r.height * 0.1], [x, r.top + r.height * 0.9]]).map(([a, c]) => document.elementFromPoint(a, c)).find((e) => e && !b.contains(e) && !e.contains(b) && e.closest('button,.mh-screen-head,.bqp-party,.mhqg-who')); if (side) { out.push(`端が隠れる[${t}]←${(side.closest('button') || side).className.toString().slice(0, 24)}`); continue; }
            const h = document.elementFromPoint(x, y); if (!h || !(b.contains(h) || h.contains(b) && h.closest('button') === b)) out.push(`下[${t}]←${h ? (h.className && h.className.baseVal === undefined ? h.className : h.tagName).toString().slice(0, 30) : 'なし'}`);
          }
          sc.forEach(([e, a, b]) => { e.scrollTop = a; e.scrollLeft = b; }); return out;
        });
        check(`${n}: ボタンが全部押せる`, !bad.length, bad.slice(0, 8).join(' / '));
        // 決まった字の切れ
        const cut = await page.evaluate(() => [...document.querySelectorAll('button b,button span,button small,h1,h2,h3,dt,dd,p')].filter((e) => e.offsetWidth && !e.children.length && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && getComputedStyle(e).display !== 'inline').map((e) => e.textContent.trim().slice(0, 16)).slice(0, 6));
        if (cut.length) log.push(`  見る: ${name} ${n} 省略の字 ${cut.join(' / ')}`);
      };
      // 送れる箱を、指でなぞって終わりまで送れるか
      const scrolls = async (n) => {
        const N = await page.evaluate(() => { let i = 0; document.querySelectorAll('[data-oc]').forEach((e) => e.removeAttribute('data-oc')); for (const e of document.querySelectorAll('*')) { const s = getComputedStyle(e); if (!e.offsetWidth || e.offsetWidth < 60 || e.offsetHeight < 40) continue; const v = /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4, h = /auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 4; if (v || h) { const r = e.getBoundingClientRect(), t = document.elementFromPoint(Math.min(innerWidth - 2, r.left + r.width / 2), Math.min(innerHeight - 2, r.top + r.height / 2)); if (t && e.contains(t)) e.setAttribute('data-oc', `${i++}${v ? 'v' : 'h'}`); } } return [...document.querySelectorAll('[data-oc]')].map((e) => [e.getAttribute('data-oc'), (e.className || e.tagName).toString().slice(0, 28)]); });
        for (const [id, c] of N) {
          const vert = id.endsWith('v'), get = () => page.evaluate(([i, v]) => { const e = document.querySelector(`[data-oc="${i}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { p: v ? e.scrollTop : e.scrollLeft, m: v ? e.scrollHeight - e.clientHeight : e.scrollWidth - e.clientWidth, x: Math.max(8, r.left) / 2 + Math.min(innerWidth - 8, r.right) / 2, y: Math.max(8, r.top) / 2 + Math.min(innerHeight - 8, r.bottom) / 2, w: Math.min(innerWidth, r.width), h: Math.min(innerHeight, r.height) }; }, [id, vert]);
          await page.evaluate(([i, v]) => { const e = document.querySelector(`[data-oc="${i}"]`); if (v) e.scrollTop = 0; else e.scrollLeft = 0; }, [id, vert]);
          // 見る人から見て「上へ(左へ)なぞる」向きを、端末の向きへ直す(右へ90度回した器: 下 = 端末の左、右 = 端末の下)
          const ang = await page.evaluate(() => RHYTHM_VIEW_ROTATION.get()), dir = vert ? (ang === 90 ? [1, 0] : ang === 270 ? [-1, 0] : [0, -1]) : (ang === 90 ? [0, -1] : ang === 270 ? [0, 1] : [-1, 0]);
          let g = await get(), last = -1; for (let k = 0; k < 40 && g && g.p < g.m - 3 && g.p !== last; k++) { last = g.p; const len = Math.max(30, (dir[0] ? g.w : g.h) * 0.6); await swipe(g.x - dir[0] * len / 2, g.y - dir[1] * len / 2, dir[0] * len, dir[1] * len); g = await get(); }
          check(`${n}: 指で終わりまで送れる(${c})`, !!g && g.p >= g.m - 3, g ? `${Math.round(g.p)}/${g.m}` : '消えた');
          await page.evaluate(([i, v]) => { const e = document.querySelector(`[data-oc="${i}"]`); if (e) { if (v) e.scrollTop = 0; else e.scrollLeft = 0; } }, [id, vert]);
        }
      };
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 });
      await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
      for (let i = 0; i < 8; i++) { if (!(await txt('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await wait(250); }
      await cl('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await cl('[data-rhythm-mode-hub]'); await wait(1200); await cl('[data-rhythm-hub-intro-ok]'); await wait(300); await cl('[data-rhythm-hub-quest]');
      await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await wait(700);
      if (rot) { check('縦横ボタンを指で押せる', await tap('[data-rhythm-orientation-toggle]')); await wait(1000); const g = await page.evaluate(() => RHYTHM_VIEW_ROTATION.active()); check('画面が横に回った', g); check('案内を指で閉じられる', await tap('[data-rhythm-orientation-note]')); await wait(300); }
      if (part === '地図') { await shot('0-home'); await audit('入口'); await scrolls('入口');
      check('地図を開ける', await tap('[data-beat-quest-story-open]') || await cl('[data-beat-quest-story-open]')); await page.waitForSelector('[data-beat-quest-road]', { timeout: 9000 }); await wait(1800); await shot('1-map'); await audit('地図'); await scrolls('地図');
      await cl('[data-beat-quest-train="c1_gate"]'); await wait(1600); await shot('2-map-train'); await audit('地図(修行の場)');
      await page.evaluate(() => { document.querySelector('.road-view').scrollLeft = 99999; }); await wait(600); await shot('2-map-end');
      await cl('[data-beat-quest-map-ch="2"]'); await wait(900); await shot('2-map-ch2'); await audit('地図(第2章)'); await scrolls('地図(第2章)'); await cl('[data-beat-quest-map-ch="1"]'); await wait(700);
      check('地図から指で戻れる', await tap('[data-beat-quest-map] .mh-screen-head button')); await wait(700); check('戻った', await page.evaluate(() => !document.querySelector('[data-beat-quest-road]')));
      } else if (part === '装備') {
      await cl('[data-beat-quest-gear-open]'); await page.waitForSelector('[data-beat-quest-gear]', { timeout: 9000 }); await wait(800); await shot('3-gear'); await audit('装備'); await scrolls('装備');
      await cl('[data-beat-quest-gear-slot^="acc"]'); await wait(700); await shot('3-gear-pick'); await audit('装備(選択中)'); await scrolls('装備(選択中)'); check('候補を指で押せる', await tap('[data-beat-quest-story-candidate]')); await wait(500); await shot('3-gear-cand'); await audit('装備(候補を見る)'); await scrolls('装備(候補を見る)');
      check('装備から指で戻れる', await tap('[data-beat-quest-gear] .mh-screen-head button')); await wait(500); for (let k = 0; k < 2 && await page.evaluate(() => !!document.querySelector('[data-beat-quest-gear]')); k++) { await tap('[data-beat-quest-gear] .mh-screen-head button'); await wait(500); } check('装備が閉じた', await page.evaluate(() => !document.querySelector('[data-beat-quest-gear]')));
      } else {
      await page.evaluate(() => { const members = ['Pixie', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })), plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(5), seed: 11 }), step = plan.length - 1; const b = beatQuestTurnStart({ party: { members }, boss: plan[step], tier: 2, equip: null, progression: true }); b.run = { step, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: 5, ch: 1 }; return BEAT_QUEST_STORE.update(() => ({ battle: b })); });
      await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 }); await wait(3200);
      const hit = async (r) => { await page.evaluate(async (rt) => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b), m = now.who === 'ally' ? b.members[now.i] : null; await beatQuestTurnDone({ judgments: { MARVELOUS: rt, GREAT: 6, MISS: 0 }, fullCombo: true, cleared: true, precise: 12 }, { turn: true, techId: m ? m.techs[0] : null }); }, r); };
      const who = () => page.evaluate(() => beatQuestTurnNow(BEAT_QUEST_STORE.get().battle)?.who);
      // 結果の場面は、絵の用意を待ってから少し遅れて出る。出る前を「終わった」と読まないよう、出たのを見てから、消えるのを待つ。速さは見ていないので、混んだ台(4組同時)でも足りる長さにする(5秒では足りず、1回目だけ落ちた・2026-12-26)
      const sceneOver = async () => { const on = '[data-beat-quest-scene],[data-beat-quest-total]'; check('結果の場面が出る', await page.waitForSelector(on, { state: 'attached', timeout: 25000 }).then(() => true, () => false)); check('結果の場面が終わる', await page.waitForFunction((q) => !document.querySelector(q), on, { timeout: 30000 }).then(() => true, () => false)); };
      for (const w of ['ally', 'foe']) { for (let k = 0; k < 5 && (await who()) !== w; k++) { await hit(30); await sceneOver(); await wait(1500); }
        await shot(`4-battle-${w}`); await audit(`戦い(${w === 'ally' ? '味方の番' : '敵の番'})`); await scrolls(`戦い(${w === 'ally' ? '味方の番' : '敵の番'})`); }
      if (await cl('[data-bq-battle-effect]')) { await wait(500); await shot('5-effect'); await audit('戦い(効果の窓)'); await scrolls('戦い(効果の窓)'); check('効果の窓を指で閉じる', await tap('[data-bq-notes-sheet] [data-mh-back]')); await wait(500); check('効果の窓が閉じた', await page.evaluate(() => !document.querySelector('[data-bq-notes-sheet]'))); }
      await hit(36); await wait(1200); await shot('6-foe-hit'); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-scene],[data-beat-quest-total]'), null, { timeout: 9000 }).catch(() => {}); await wait(600);
      for (let k = 0; k < 4 && (await who()) !== 'ally'; k++) { await hit(30); await wait(3500); } await hit(36); await wait(1150); await shot('6-hit'); await wait(650); await shot('6-total');
      await page.waitForFunction(() => !document.querySelector('[data-beat-quest-scene],[data-beat-quest-total]'), null, { timeout: 9000 }).catch(() => {}); await wait(600);
      check('戦いから指で戻れる', await tap('[data-beat-quest-battle] .mh-screen-head button')); await wait(700); await shot('7-back'); }
    } catch (e) { check('最後まで進む', false, String(e).split('\n')[0]); await page.screenshot({ path: path.join(OUT || require('os').tmpdir(), `x-${name}.png`) }).catch(() => {}); }
    check('エラーが出ない', !errs.length, errs.slice(0, 2).join(' / ')); log.push(`  見る: ${name} ${part} ${Math.round((Date.now() - t0) / 1000)}秒`); await ctx.close();
  };
  const PARTS = opt('--only', '地図,装備,戦い').split(','), q = CASES.flatMap((c) => PARTS.map((p) => [c, p]));
  await Promise.all(Array.from({ length: Math.min(4, require('os').cpus().length) }, async () => { while (q.length) await run(...q.shift()); })); // 台の芯の数まで。多すぎると遅くなって待ち時間が切れる
  await br.close(); srv.close(); for (const l of Object.values(lines).flat()) if (A.includes('-v') || !l.startsWith('OK')) console.log(l); const n = Object.values(lines).flat().filter((l) => l.startsWith('OK')).length; console.log(ng ? `NG ${ng}件(OK ${n}件)` : `すべてOK(${n}件)`); process.exit(ng ? 1 : 0);
})();
