#!/usr/bin/env node
// HOME の「助手どうしの会話」(台帳 r1126-073 直し1・追記3)を、4つの大きさの本物の画面で確かめる。
//   ① 会話が始まっても窓は勝手に開かず、助手の顔の右どなりに2人の顔の印が付く(2026-12-24 r1223-189)
//   ② 印を押すと会話の窓が開く
//   ③ 窓はイベントの帯の下・画面の中にあり、縦は下の入口(ドック)にかぶらない。台詞は切れない
//   ④ 遊びのあとのひとことも勝手に開かず印になる。押さずに読み込み直しても、待っている会話は残り、1日の回数は増えない
// 会話はふだんは4割の確率でしか始まらないので、Math.random を小さい値に固定して必ず始まるようにする(撮り方で💬が出ない回を除くため)
//   ⑦ ミッションの「助手とふれあう」は、印が付いただけ・開いただけでは進まず、見終えた時に1回だけ進む。遊びのあとのひとことも同じ(r1223-986)
//   node tools/browser/home-peer-mark-check.js
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8965;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const shiftClock = (iso) => ({ content: `(() => { const off = Date.parse(${JSON.stringify(iso)}) - Date.now(); const RD = Date;
  class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
  D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` });
const VPS = [
  { tag: 'スマホ縦 390×844', viewport: { width: 390, height: 844 } },
  { tag: 'スマホ横 844×390', viewport: { width: 844, height: 390 } },
  { tag: 'タブレット縦 820×1180', viewport: { width: 820, height: 1180 } },
  { tag: 'タブレット横 1180×820', viewport: { width: 1180, height: 820 } },
];
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  const { chromium } = (() => { try { return require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { return require('playwright'); } })();
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const shotDir = process.env.SHOT_DIR || '';
  if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  for (const vp of VPS) {
    const ctx = await browser.newContext({ viewport: vp.viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    try {
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(shiftClock('2026-11-28T10:05:00+09:00'));
      await page.addInitScript(() => { Math.random = () => 0.05; });
      await page.addInitScript(() => { window.__touch = 0; window.addEventListener('mh:mission-progress', (e) => { if (e.detail && e.detail.event === 'assistantTouch') window.__touch += 1; }); });
      await page.addInitScript(() => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_rhythm_tutorial_seen_v1', true);
      });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      for (let i = 0; i < 8; i++) {
        const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
        if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
        await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
      }
      const mark = page.locator('[data-home-talk-sign]').first();
      await mark.waitFor({ timeout: 15000 }).catch(() => {});
      const st = await page.evaluate(() => ({ mark: !!document.querySelector('[data-home-talk-sign]'), win: !!document.querySelector('[data-assistant-peer-talk]') }));
      check(`① ${vp.tag}: 会話が始まると顔の右どなりに印が付き、窓は勝手に開かない`, st.mark && !st.win, JSON.stringify(st));
      const kept = await page.evaluate(async () => {
        const before = ASSISTANT_PEER_STORE.state, n = before.talkDay.home;
        ASSISTANT_PEER_STORE.set({ playNote: { pair: ['kiki', 'mua'], kind: 'play' } });
        await new Promise(r => setTimeout(r, 400));
        const saved = normalizeAssistantPeerHomeWait(JSON.parse(localStorage.getItem('mh_assistant_peer_home_wait_v1') || '[]'));
        return { ids: saved.map(x => x.talk.id), was: before.homeWait.map(x => x.talk.id), day: ASSISTANT_PEER_STORE.state.talkDay.home - n, win: !!document.querySelector('[data-assistant-peer-talk]'), bad: normalizeAssistantPeerHomeWait([null, { talk: { id: 'x' } }, 'a']).length };
      });
      check(`④ ${vp.tag}: 遊びのあとのひとことも印だけ。前から待っていた会話も保存に残り、1日の回数は増えない`, !kept.win && kept.ids.length === 2 && /^react-play-/.test(kept.ids[0]) && kept.ids[1] === kept.was[0] && kept.day === 0 && kept.bad === 0, JSON.stringify(kept));
      await mark.click({ timeout: 5000 }).catch(() => {});
      await page.locator('[data-assistant-peer-talk]').waitFor({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const r = await page.evaluate(() => {
        const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; };
        const win = document.querySelector('[data-assistant-peer-talk]');
        const box = document.querySelector('[data-assistant-peer-home-box]');
        const face = document.querySelector('.mh-home-band') || document.querySelector('.mh-hr-news');
        const line = document.querySelector('[data-assistant-peer-line]'), body = line && line.closest('.mh-talk-body');
        const dock = document.querySelector('.mh-home-dock');
        const area = R(win), cut = !!(line && body && (line.getBoundingClientRect().bottom > win.getBoundingClientRect().bottom || line.scrollWidth > body.clientWidth));
        return { win: R(win), area, inBox: !!(win && box && box.contains(win)), cut, face: R(face), dock: R(dock), W: innerWidth, H: innerHeight };
      });
      if (shotDir) await page.screenshot({ path: path.join(shotDir, `peer-${vp.viewport.width}x${vp.viewport.height}.jpg`), type: 'jpeg', quality: 80 });
      check(`② ${vp.tag}: 印を押すと会話の窓が開く`, !!r.win, JSON.stringify(r.win));
      if (r.win && r.area) {
        const low = r.W > r.H && r.H < 600;
        check(`③ ${vp.tag}: 窓はイベントの帯の下に出て、台詞が切れない`, r.inBox && r.area.t >= r.face.b && r.area.t - r.face.b <= 90 && !r.cut, `窓 ${JSON.stringify(r.area)} / 帯 ${JSON.stringify(r.face)} / 切れ ${r.cut}`);
        check(`③ ${vp.tag}: 窓は画面の中にある${low ? '' : '・下の入口にかぶらない'}`, r.dock && (low || r.area.b <= r.dock.t + 1) && r.area.l >= 0 && r.area.r <= r.W && r.area.t >= 0 && r.area.b <= r.H, `窓 ${JSON.stringify(r.area)} / 入口の上端 ${r.dock && r.dock.t}`);
      }
      // ⑤ 開いて途中で離れても残る・見終えると外れて点は1回だけ・返事を選んだら、その時に外れる
      const g = await page.evaluate(async () => {
        const S = ASSISTANT_PEER_STORE, wait = (ms) => new Promise(r => setTimeout(r, ms)), q = (x) => document.querySelector(x);
        const ids = () => normalizeAssistantPeerHomeWait(JSON.parse(localStorage.getItem('mh_assistant_peer_home_wait_v1') || '[]')).map(x => x.talk.id);
        const open = async () => { S.set({ homeOpenAt: Date.now() + Math.random() }); await wait(250); };
        const away = async () => { ASSISTANT_LIFE_STORE.set({ open: true }); await wait(500); ASSISTANT_LIFE_STORE.set({ open: false }); await wait(700); };
        if (q('[data-assistant-peer-close]')) { q('[data-assistant-peer-close]').click(); await wait(250); }
        const t = { ...assistantPeerTalkList().find(x => x.pair && !x.choice && !x.special), choice: undefined };
        assistantPeerHomeWaitSave([{ talk: t, special: false, reaction: false }]); await wait(200);
        await open(); const opened = ids().join(); await away();
        const kept = ids().join() === t.id && !q('[data-assistant-peer-talk]') && !!q('[data-home-talk-sign]');
        const bond = () => JSON.stringify(S.state.bond), b0 = bond();
        await open(); q('[data-assistant-peer-close]').click(); await wait(300);
        const b1 = bond(), gone = !ids().includes(t.id); S.set({ homeOpenAt: Date.now() + 9 }); await wait(250);
        const again = !!q('[data-assistant-peer-talk="' + t.id + '"]') || bond() !== b1;
        if (q('[data-assistant-peer-close]')) { q('[data-assistant-peer-close]').click(); await wait(200); }
        const c0 = [...assistantPeerExtraTalks().events, ...assistantPeerTalkList()].find(x => x.choice && x.choice.length), c = { ...c0, lines: c0.lines.slice(-1) };
        assistantPeerHomeWaitSave([{ talk: c, special: false, reaction: false }]); await wait(200); await open();
        q('[data-assistant-peer-talk]').click(); await wait(200); const before = ids().includes(c.id);
        q('[data-assistant-peer-choice]').click(); await wait(250); const after = ids().includes(c.id);
        return { opened: opened === t.id, kept, gone, again, changed: b0 !== b1, before, after };
      });
      check(`⑤ ${vp.tag}: 途中で離れても会話は残り、見終えると外れて2回は見られない。返事を選んだ会話は、選んだ時に外れる`, g.opened && g.kept && g.gone && !g.again && g.before && !g.after, JSON.stringify(g));
      const m = await page.evaluate(async () => {
        const S = ASSISTANT_PEER_STORE, wait = (ms) => new Promise(r => setTimeout(r, ms)), close = () => document.querySelector('[data-assistant-peer-close]');
        if (close()) { close().click(); await wait(300); }
        const t = assistantPeerTalkList().filter(x => x.pair && !x.choice && !x.special)[2], note = assistantPeerReactionTalk('play', ['kiki', 'mua']);
        const one = async (entry) => {
          const n = window.__touch, d = () => window.__touch - n;
          assistantPeerHomeWaitSave([entry]); await wait(300); const mark = d();
          S.set({ homeOpenAt: Date.now() + Math.random() }); await wait(300); const open = d(), seen = !!close();
          if (close()) close().click(); await wait(400); const done = d();
          await wait(600); return { mark, open, seen, done, after: d() };
        };
        const before = window.__touch; assistantPeerMarkShown(t, { scene: 'market', special: false }); await wait(200); const auto = window.__touch - before;
        const life0 = window.__touch; assistantPeerMarkShown(t, { scene: 'life', special: false }); await wait(200); const life = window.__touch - life0;
        return { auto, life, talk: await one({ talk: t, special: false, reaction: false }), note: await one({ talk: note, special: false, reaction: true }) };
      });
      const once = (x) => x.mark === 0 && x.open === 0 && x.seen && x.done === 1 && x.after === 1;
      check(`⑦ ${vp.tag}: 「助手とふれあう」は、自動で流れた会話と印だけでは進まず、印から見終えると1回だけ進む(遊びのあとのひとことも)`, m.auto === 0 && m.life === 1 && once(m.talk) && once(m.note), JSON.stringify(m));
      // ⑥ 「会話を自動で進める」が入の人は、前と同じく見なくても点が付き、会話は残る。あとで読んでも2重に付かない。切の人には付かない
      if (vp === VPS[0]) {
        const p = await page.evaluate(async () => {
          const S = ASSISTANT_PEER_STORE, wait = (ms) => new Promise(r => setTimeout(r, ms)), bond = () => JSON.stringify(S.state.bond);
          const t0 = assistantPeerTalkList().filter(x => x.pair && !x.choice && !x.special)[1], t = { ...t0, lines: t0.lines.slice(0, 1) };
          if (document.querySelector('[data-assistant-peer-close]')) { document.querySelector('[data-assistant-peer-close]').click(); await wait(300); }
          assistantPeerHomeWaitSave([{ talk: t, special: false, reaction: false }]);
          const b0 = bond(); await wait(4200); const off = bond() === b0;
          ASSISTANT_PEER_AUTO_STORE.setOn(true); await wait(4200);
          const b1 = bond(), x = (S.state.homeWait || [])[0], on = b1 !== b0 && !!x && x.paid === true && !document.querySelector('[data-assistant-peer-talk]');
          S.set({ homeOpenAt: Date.now() }); await wait(300); const el = document.querySelector('[data-assistant-peer-close]'); if (el) el.click(); await wait(400);
          return { off, on, read: !!el, once: bond() === b1, gone: !(S.state.homeWait || []).length };
        });
        check(`⑥ ${vp.tag}: 「自動で進める」が入なら、見なくても前と同じく点が付き、読んでも2重に付かない`, p.off && p.on && p.read && p.once && p.gone, JSON.stringify(p));
      }
    } catch (e) { check(`${vp.tag}: 最後まで確かめられる`, false, String(e).split('\n')[0]); }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
