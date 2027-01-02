#!/usr/bin/env node
// HOME からほかの画面へ行って戻ったあと、前の画面が裏に丸ごと残っていないかを確かめる(2027-01-03・実ブラウザ)。
//
// 【なぜあるか】画面から外した部品を、どこかの関数や絵が握っていると、見えないのに丸ごと残る(記憶を使い、監視も残る)。
//   ・HOME の入口へ飛び込む動きの、使い回す絵が、前の HOME(部品約200個)を握っていた(69-home-sign-dive.jsx)
//   ・起動の扉の写し(部品36個)と、起動の静的な画面(27個)が、ゲームを閉じるまで残っていた(21-boot-door.jsx・70-bootstrap.jsx)
// 【決まり】ゴミ集めのあと、画面から外れているのに残っている部品のかたまりで、中に部品が LUMP 個以上ある物が 0。
//   先読みの絵(img 1つ)や絵の下地(canvas 1つ)は、わざと持つ物なので数えない。
//   node tools/mode/home-leave-leak-check.js [--plant(わざと HOME を握って、赤になるかを見る)] [--only 名前]
//     [--undo dive|door|static(配る時だけ直しを1つ外して、赤になるかを見る)]
// モンヒロビートの曲えらび・演奏まで入る行き来は rhythm-leave-leak-check.js が見る。本物の Supabase へは送らない。
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed, quietBootSeed, beatQuestTutorialAllSeed } = require('../boot/quiet-boot-seed');
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js'), path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), LUMP = 10, PLANT = process.argv.includes('--plant'), ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
// [名前, HOME の入口, 先の画面の印(空なら HOME が消えたら着いた), 続けて押す物]
const ROUTES = [
  ['モンヒロビート(モードえらび)', '[data-home-fac="rhythm"]', '[data-rhythm-mode-select]', []],
  ['ビートクエスト(地図)', '[data-home-fac="rhythm"]', '[data-rhythm-mode-select]', ['[data-rhythm-mode-hub]', '[data-rhythm-hub-story]']],
  ['モンヒロバトル', '[data-home-fac="battle"]', '', []],
  ['モンヒロ事件簿', '[data-hr-case]', '', []],
  ['MFバトルカード', '[data-home-fac="card"]', '', []],
  ['モンヒロサクセス', '[data-home-monhero-success]', '.msx', []],
  ['助手ライフ', '[data-home-fac="life"]', '[data-assistant-life-screen]', []],
].filter(([n]) => !ONLY || n.includes(ONLY));
const UNDO = { dive: [/box\.contains\(img\)/, 'false'], door: [/layer = rim = spin = disc = null;/, ''], static: [/(l\.remove\(\);\s*\} catch \(e\) \{\}\s*)l = null;/, '$1'] }[process.argv.includes('--undo') ? process.argv[process.argv.indexOf('--undo') + 1] : ''];
const seed = () => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }, all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_quick_clears_Normal', 20); put('mh_beat_quest_open_story_v2', { v: 1, started: all, cleared: all.slice(0, 9) });
  for (const k of ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_rhythm_hell_story_seen_v1', 'mh_cloud_link_tip_seen_v1', 'mh_cloud_link_assistant_tip_seen_v1']) put(k, true);
  window.__mhSupabaseStubbed = true; window.__mhTestHooks = window.__mhTestHooks || {}; window.__mhBeatQuestSkipOpening = true;
};
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); return; }
  let bad = 0; const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${!ok && detail ? ` — ${detail}` : ''}`); if (!ok) bad++; };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } if (UNDO && /game-system\.compiled\.js$/.test(f)) { const t = fs.readFileSync(f, 'utf8'); if (!UNDO[0].test(t)) { console.log('NG  外す所が見つからない'); process.exit(1); } r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(t.replace(UNDO[0], UNDO[1])); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const browsers = [];
  const walk = async () => {
    const br = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] }); browsers.push(br);
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), sb = createFakeSupabase();
    await ctx.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/supabase\.co/.test(r.request().url()) ? sb.handle(r) : r.abort()));
    for (const s of [seed, quietBootSeed(), eventStorySeed(), beatQuestTutorialAllSeed()]) await ctx.addInitScript(s);
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), T = (ms) => page.waitForTimeout(ms);
    const until = async (f, a, ms, what) => { const end = Date.now() + ms; while (!(await page.evaluate(f, a))) { if (Date.now() > end) throw new Error(what); await T(150); } };
    const closeAll = async () => { for (let i = 0; i < 12; i++) { const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|あとで|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!hit) return; await T(300); } };
    const home = (mark) => page.evaluate((m) => !!document.querySelector('main.mh-home-scene') && !(m && document.querySelector(m)), mark || null);
    // 外れて残っている部品のかたまり(大きい順)
    const lumps = async () => {
      for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await T(200); }
      await cdp.send('DOM.enable'); const { detachedNodes } = await cdp.send('DOM.getDetachedDomNodes'); await cdp.send('DOM.disable');
      const size = (n) => 1 + (n.children || []).reduce((a, c) => a + size(c), 0) + (Number(n.childNodeCount) > 0 && !(n.children || []).length ? Number(n.childNodeCount) : 0);
      return detachedNodes.map(({ treeNode: n }) => { const a = n.attributes || [], i = a.indexOf('class'); return { n: size(n), name: `${n.nodeName.toLowerCase()}.${i >= 0 ? a[i + 1].split(' ').slice(0, 3).join('.') : ''}` }; }).filter((x) => x.n >= LUMP).sort((a, b) => b.n - a.n);
    };
    // 閉じたばかりの窓は、次の描き直しまで1つだけ残る(1秒ほどで消える)。6秒たっても残っている物だけを赤にする
    const look = async (name) => { let l = await lumps(); for (const end = Date.now() + 6000; l.length && Date.now() < end;) { await T(500); l = await lumps(); } check(`${name}: 前の画面が裏に残っていない`, !l.length, l.slice(0, 4).map((x) => `${x.name} 部品${x.n}個`).join(' / ')); };
    const back = async (mark) => {
      // モンヒロサクセスは、はじめての時のお話が上に載っている。押し進めてから戻る
      for (let i = 0; i < 16 && mark === '.msx'; i++) { await page.evaluate(() => { const e = document.elementFromPoint(195, 770); if (e) e.click(); }); await T(120); }
      for (let i = 0; i < 12 && !(await home(mark)); i++) {
        await page.evaluate((m) => { const box = (m && document.querySelector(m)) || document, text = (b) => (b.innerText || '').replace(/\s+/g, ' ').trim(), is = (b) => /^(← ?|‹ ?)?(戻る|もどる|ホームへ戻る|クエストへ|ビートクエストへ)$/.test(text(b)) || /戻る|もどる/.test(b.getAttribute('aria-label') || '');
          const b = document.querySelector('[data-beat-quest-back],[data-rhythm-hub-back]') || [...box.querySelectorAll('button')].find(is) || [...document.querySelectorAll('button')].find(is); if (b) b.click(); }, mark || null);
        await T(700); await closeAll();
      }
      if (!(await home(mark))) throw new Error(`HOME へ戻れない(いま押せる物: ${await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).slice(0, 12).map((b) => (b.getAttribute('aria-label') || b.innerText || '').replace(/\s+/g, ' ').slice(0, 14)).join('|'))})`); await T(1200); // 飛び込む動きの片づけ(0.15秒+0.6秒)を待つ
    };
    let boot = false;
    while (ROUTES.length) {
      const [name, door, mark, path2] = ROUTES.shift();
      try {
        if (!boot) { await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 40000 }); await until(() => !!document.querySelector('main.mh-home-scene') && !document.querySelector('.mhb,[data-boot-door-opening]'), null, 60000, 'HOME が出ない'); await T(1500); await closeAll(); boot = true; await look('起動のあとの HOME'); }
        if (PLANT) await page.evaluate(() => { window.__plant = document.querySelector('main.mh-home-scene'); });
        // 本物の押し方で入る(飛び込む動きは、指が触れた時に絵の支度をする)
        await until((s) => !!document.querySelector(s), door, 8000, `入口が無い(${door})`); await page.locator(door).first().tap({ timeout: 10000 });
        await until((m) => (m ? !!document.querySelector(m) : !document.querySelector('main.mh-home-scene')), mark || null, 20000, '先の画面が出ない'); await T(900); await closeAll();
        // HOME を残したまま上に載る画面(モンヒロサクセス・助手ライフ)では、裏の HOME の動きが止まっている。小さい印が1つ動くだけで、画面全体を毎秒60回描き直すため
        const go = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest('main.mh-home-scene') && a.effect.getComputedTiming().iterations === Infinity).length), under = () => page.evaluate(() => !!document.querySelector('main.mh-home-scene'));
        const probe = mark && await under(); if (probe) { await page.evaluate(() => { const c = document.createElement('style'), e = document.createElement('i'); c.textContent = '@keyframes mhLeakProbe{to{opacity:.5}}'; e.style.cssText = 'position:absolute;width:9px;height:9px;animation:mhLeakProbe 1s infinite'; e.append(c); e.id = 'mh-leak-probe'; document.querySelector('main.mh-home-scene').append(e); }); await T(400); const n = await go(); check(`${name}: 裏に隠れた HOME の動きが止まっている`, !n, `${n}個動いている`); }
        for (const s of path2) { await until((x) => { const e = document.querySelector(x); if (e) e.click(); return !!e; }, s, 15000, `押せない(${s})`); await T(900); await closeAll(); }
        await back(mark); if (probe) { check(`${name}: 戻ると HOME の動きがまた動く`, (await go()) > 0); await page.evaluate(() => document.getElementById('mh-leak-probe')?.remove()); } await look(name);
      } catch (e) { check(`${name}: 行って戻れる`, false, String((e && e.message) || e).split('\n')[0].slice(0, 400)); boot = false; }
    }
  };
  try { await Promise.all([walk(), walk()]); } finally { await Promise.all(browsers.map((b) => b.close())); srv.close(); }
  console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('NG', String(e).slice(0, 300)); process.exit(1); });
