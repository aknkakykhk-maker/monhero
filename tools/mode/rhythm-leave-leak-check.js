#!/usr/bin/env node
// モンヒロビートを出入りしたあと、画面の部品(DOM)とイベントの監視が増えていないかを確かめる(実ブラウザ)。
//
// 【なぜあるか】(2026-12-08 r1207-008・r1207-012 ② ビート部)
//   テスターの Android の Chrome で、モンヒロビートの最中にタブが落ちた(「このウェブページの表示中に問題が発生しました」)。
//   バトル部の測定で「ビートの曲えらびを出て HOME に戻っても DOM 約8,500・監視 約850 が残る」と出たので調べたところ、
//   ゲームの側は HOME へ戻ると入る前の数へ戻っていた。残って見えたのは、測る道具が page.waitForSelector で受け取った
//   「部品の握り」が曲えらびの画面を持ち続けていたため(握らずに待つと消える)。
//   この検査は、ゲームの側で本当に残るようになったら止める。★部品を待つときは locator(...).waitFor() を使い、握りを持たない。
//
// 【手順】起動 → HOME(数える)→ 2回くり返す: モード選び → ソロライブの曲えらび → 1曲始めて数秒叩かずに流す → 一時停止 → やめる
//          → 曲えらび → HOME(数える)。最後にモード選びだけの出入りも1回。数える前に GC を3回。
// 【止める決まり】HOME の DOM が 入る前 + 200 を超えた / 監視が 入る前 + 60 を超えた / 2回目が1回目より DOM 100・監視 30 を超えて増えた
//   (1回だけ作って持ち続ける物 = 先読みの絵など、は1回目で出るので許し、くり返すたびに増える物を止める)
//   node tools/mode/rhythm-leave-leak-check.js [--loops 2]
// 本物の Supabase へは送らない(偽の Supabase)。保存は新しいセーブの中だけ。
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const LOOPS = Math.max(2, Number(arg('loops', 2)) || 2);
const NODE_SLACK = 200, LISTENER_SLACK = 60, NODE_GROW = 100, LISTENER_GROW = 30;
const mime = (f) => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[path.extname(f).toLowerCase()] || 'application/octet-stream';

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); return; }
  const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
  const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  let failed = 0;
  const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    const sb = createFakeSupabase();
    await context.route('**/*', async (route) => {
      const r = route.request(), u = r.url(); const m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (m) {
        const f = path.join(ROOT, decodeURIComponent(m[1].split('?')[0]));
        if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f) } });
      }
      if (/supabase\.co/.test(u)) return sb.handle(route);
      return route.abort();
    });
    await context.addInitScript(() => {
      window.__mhSupabaseStubbed = true;
      const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_intro_done', true);
      put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
      // 「アカウント連携のおすすめ」(41-cloud-backup-ui.jsx・2026-12-11 r1211-024)は、遊んで HOME へ戻ったときに一度だけ出る窓。
      // 初めて body へ窓を描くと React が body に約145の監視を1回だけ付けるので、ビートの漏れでないのに「監視 +60 まで」を超えていた。
      // この検査はビートを出入りした漏れを見るものなので、ほかの機能の一度きりの窓は見たことにする(上限は緩めない)
      put('mh_cloud_link_tip_seen_v1', true);
      put('mh_cloud_link_assistant_tip_seen_v1', true);
      // クリスマス特別編の初回案内も、ほかの窓を待って最初の帰還時に開くと body に約130の監視が付く。
      // 入る前と帰ったあとで条件をそろえるため、この検査用のセーブでだけ案内を既読にする。
      put('mh_seen_update_notices_v1', ['xmas_special_2026_home_v1']);
    });
    await context.addInitScript(eventStorySeed());
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const cdp = await context.newCDPSession(page);
    const clickText = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find((x) => x.offsetParent && !x.disabled && new RegExp(p).test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; }, re).catch(() => false);
    const pointerDown = (sel) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; }, sel);
    const closeDialogs = async (n) => { for (let i = 0; i < n; i++) { if (!(await clickText('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる|とじる)$'))) break; await page.waitForTimeout(400); } };
    const atHome = () => page.evaluate(() => !!document.querySelector('main.mh-home-scene') && !!document.querySelector('[data-home-fac="rhythm"]')).catch(() => false);
    const count = async () => {
      for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); }
      const dc = await cdp.send('Memory.getDOMCounters');
      // DOM は「いま画面にある部品」+「画面から外れたのに握られている部品」で数える(2026-12-23)。getDOMCounters の数には、CSS の背景に使う SVG の画像の中身(画像1枚が
      // 1つの文書。新しい見た目では約25枚・約150個)も入る。1回だけ読む画像で、ビートの漏れではない。上限(+200・+100)は変えない。
      // 画像の中身を除いただけで、漏れは今までどおり数に出る(--plant で、曲えらびの部品をわざと握ると落ちる)
      const live = await page.evaluate(() => { let n = 0; const w = document.createTreeWalker(document, NodeFilter.SHOW_ALL); while (w.nextNode()) n++; return n; });
      await cdp.send('DOM.enable'); const { detachedNodes } = await cdp.send('DOM.getDetachedDomNodes'); await cdp.send('DOM.disable');
      const size = (n) => 1 + (n.children || []).reduce((a, c) => a + size(c), 0) + (Number(n.childNodeCount) > 0 && !(n.children || []).length ? Number(n.childNodeCount) : 0);
      dc.nodes = live + detachedNodes.reduce((a, d) => a + size(d.treeNode), 0);
      return { nodes: dc.nodes, listeners: dc.jsEventListeners, media: await page.evaluate(() => document.querySelectorAll('audio,video').length) };
    };
    const show = (c) => `DOM ${c.nodes}・監視 ${c.listeners}・audio/video ${c.media}`;
    const goHome = async () => {
      for (let i = 0; i < 10 && !(await atHome()); i++) {
        const ok = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-song-select-back]') || document.querySelector('[data-rhythm-mode-select] [data-rhythm-back]'); if (b) { b.click(); return true; } return false; });
        if (!ok) await clickText('^(← ?)?(戻る|もどる|HOME|ホーム)$');
        await page.waitForTimeout(1000); await closeDialogs(3);
      }
      await page.waitForTimeout(2500);
      return atHome();
    };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 120000 }).catch(() => {});
    await pointerDown({ text: 'TAP TO START' }); await page.waitForTimeout(2500);
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 });
    await pointerDown({ aria: 'トップ画面へ進む' });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    await page.waitForTimeout(3000); await closeDialogs(12);
    // HOME を一度ビートへ入る前と同じ形にそろえる(最初の数は起動直後の揺れを含むので、少し置く)
    await page.waitForTimeout(2000);
    const base = await count();
    console.log(`  HOME(入る前): ${show(base)}`);
    const after = [];
    for (let k = 1; k <= LOOPS; k++) {
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      await page.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await closeDialogs(4);
      await clickText('ソロライブ');
      await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await closeDialogs(3);
      await page.evaluate(() => document.querySelector('[data-rhythm-event-notice-close]')?.click());
      await page.waitForTimeout(1200);
      const sel = await count();
      // --plant … 検査そのものの確かめ。曲えらびの画面をわざと握り続けて、落ちるかを見る
      if (process.argv.includes('--plant')) await page.evaluate(() => { (window.__mhPlant = window.__mhPlant || []).push(document.querySelector('[data-rhythm-demo-start]').closest('main')); });
      // 1曲始めて、数秒流してからやめる(演奏画面・音・背景の片付けも通す)
      await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]')?.click());
      const played = await page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 3000, null, { timeout: 60000, polling: 250 }).then(() => true).catch(() => false);
      const play = await count();
      for (let i = 0; i < 6; i++) {
        await page.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click());
        if (await page.locator('[data-rhythm-pause-menu]').first().waitFor({ timeout: 1500 }).then(() => true).catch(() => false)) break;
      }
      await page.evaluate(() => document.querySelector('[data-rhythm-pause-exit]')?.click());
      await page.waitForTimeout(2000); await closeDialogs(3);
      const home = await goHome();
      const c = await count();
      after.push(c);
      console.log(`  ${k}回目: 曲えらび ${show(sel)} / 演奏中 ${show(play)}${played ? '' : '(曲が進まなかった)'} / HOME ${show(c)}`);
      // 2026-12-20: CI でだけ HOME に約1,300個(曲の一覧の1組ぶん)が残る。手元では出ないので、どこに残っているかを出す(合否は変えない)
      if (c.nodes > base.nodes + NODE_SLACK) console.log(`    残りの手がかり: ${await page.evaluate(() => {
        const rows = document.querySelectorAll('[data-rhythm-song-row]').length;
        const big = [...document.querySelectorAll('body *')].filter((e) => e.children.length >= 30).slice(0, 6)
          .map((e) => `${e.tagName.toLowerCase()}${[...e.attributes].filter((x) => x.name.startsWith('data-')).slice(0, 2).map((x) => `[${x.name}]`).join('')}.${String(e.className || '').slice(0, 30)}:${e.querySelectorAll('*').length}`);
        return `画面の中の曲の行 ${rows}・画面の中の部品 ${document.querySelectorAll('*').length} / 子の多い部品 ${big.join(' | ')}`;
      })}`);
      check(`${k}回目: HOME へ戻れた`, home);
      check(`${k}回目: 演奏が始まった`, played);
    }
    // モード選びだけの出入り
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1000); await closeDialogs(4);
    check('モード選びだけの出入りでも HOME へ戻れた', await goHome());
    const last = await count();
    console.log(`  モード選びのあと HOME: ${show(last)}`);
    const worst = [...after, last].reduce((a, b) => (b.nodes > a.nodes ? b : a));
    check(`ビートを出たあと HOME の DOM が増えていない(入る前 ${base.nodes} + ${NODE_SLACK} まで)`, worst.nodes <= base.nodes + NODE_SLACK, `いちばん多い ${worst.nodes}`);
    const worstL = Math.max(...[...after, last].map((x) => x.listeners));
    check(`ビートを出たあと HOME の監視が増えていない(入る前 ${base.listeners} + ${LISTENER_SLACK} まで)`, worstL <= base.listeners + LISTENER_SLACK, `いちばん多い ${worstL}`);
    const grow = after[after.length - 1], first = after[0];
    check('出入りをくり返しても増え続けない', grow.nodes - first.nodes <= NODE_GROW && grow.listeners - first.listeners <= LISTENER_GROW, `1回目 ${first.nodes}/${first.listeners} → ${after.length}回目 ${grow.nodes}/${grow.listeners}`);
    check('HOME に audio/video が残っていない', last.media === 0, `${last.media} 個`);
    check('実行時エラーなし', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで動いた', false, String(e && e.message || e).split('\n')[0].slice(0, 200));
  } finally { await browser.close(); }
  console.log(failed ? `\n✗ ${failed} 件` : '\n✓ ビートを出入りしても DOM と監視は増えない');
  process.exit(failed ? 1 : 0);
})();
