#!/usr/bin/env node
// ビートクエストの戦いの途中の戦利品(39-beat-quest-battle.jsx の panel)で、持ち物が満杯(300/300)の時の「受け取らない」「持ち物を減らす」を、
//   横画面で本当に指で押せるかを確かめる(ぽっけの頼み bq-trial-full-bag-landscape・第5章の点検 #10294 でボタンの下が切れた例)。
//   試し用の記録だけ(撮るブラウザの中): クエストの持ち物にふつうの防具を300個 → 見る印の端末で第1話を始め、最初の手下の体力を1にして倒す →
//   遠征の途中の戦利品の画面。押すのは画面のタップ(touchscreen.tap)とふつうのスクロール(mouse.wheel)だけ。DOM の .click() と force は使わない
//   (押す所まで進める準備 = 戦いを始める・攻撃の番まで送る所だけは関数とボタンの .click() を使う)。
//   node tools/mode/beat-quest-full-bag-landscape-check.js [--out <フォルダ>] [--sizes 844x390,667x331,568x320]
// 見ること(大きさごと・別の試行):
//   ・受け取らない: 押せる(指の位置にそのボタンがある)→ 戦利品の画面が閉じて次へ進める・持ち物は300のまま(今の装備が変わらない)
//   ・持ち物を減らす: 押せる → 分解の一覧が開く → 試し品を1つ分解する(299)→ 戦利品へ戻る(続けて押しても、勝手に受け取らない)→ 戦利品を1つ受け取れる(300)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = argOf('--out', '') ? path.resolve(argOf('--out', '')) : '';
const SIZES = String(argOf('--sizes', '844x390,667x331,568x320')).split(',').map((s) => s.split('x').map(Number));
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${String(detail).slice(0, 200)}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });
const BAG = () => {
  if (sessionStorage.getItem('mh_check_seeded')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_open_story_v2', { v: 1, started: [1], cleared: [] }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'judge', 'crit', 'crit-how', 'super', 'super-how', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge'] });
  // 試し品: ふつうの防具(木の腕輪)を300個。どれも付けていない・鍵なし
  put('mh_beat_quest_open_bag_v2', { v: 1, items: Array.from({ length: 300 }, (_, i) => ({ uid: `full${i}`, base: 'wood_bangle', from: 'quest' })), mats: { shard: 0, stone: 0 } });
  put('mh_beat_quest_open_bag_loadout_v2', { dungeon: {}, quest: {} });
};
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていない'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const [W, H] of SIZES) for (const which of ['skip', 'gear']) {
      const tag = `${which}-${W}x${H}`;
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(BAG);
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
      await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
      const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
      await page.addInitScript(require('../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      for (let i = 0; i < 80; i++) {
        if (await page.locator('.mh-home-player').count()) break;
        await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
        await page.waitForTimeout(500);
      }
      for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
      await page.waitForTimeout(2000);
      // 準備: 第1話を始め、最初の手下を体力1にして攻撃で倒す(遠征の途中の戦利品を出す)
      //   初めての人の画面は、開くと第1話を自動で始める。その戦いが開き切ってから、もう一度1から始め、新しい戦いに替わって切り替えの演出(39-beat-quest-cut.jsx)が消えるのを待つ。待たないと、裏で替わる前の古い戦いを触ってしまう
      const opened = (was) => page.waitForFunction((w) => { const b = BEAT_QUEST_STORE.get().battle; return !!b && b.run.seed !== w && !document.querySelector('[data-beat-quest-cut],[data-event-story]'); }, was, { timeout: 30000 }).then(() => true).catch(() => false);
      check(`${tag}: 準備 第1話が自動で始まる`, await opened(null));
      const was = await page.evaluate(async () => { const b = BEAT_QUEST_STORE.get().battle, p = await beatQuestStoryBegin(1, 1); if (p === false) throw new Error('第1話を始められない'); return b ? b.run.seed : null; });
      check(`${tag}: 準備 始め直した戦いに替わる`, await opened(was));
      let ready = false;
      for (let i = 0; i < 60 && !ready; i++) {
        if (await page.locator('[data-beat-quest-attack]:not([disabled])').count()) { ready = true; break; }
        if (await page.locator('[data-beat-quest-guard]').count()) { await page.evaluate(() => beatQuestTurnIdle()); await page.waitForTimeout(2500); continue; }
        await clickText('^(次へ|閉じる|とじる|OK|スキップ|▶)$'); await page.waitForTimeout(400);
      }
      check(`${tag}: 準備 第1話の味方の番まで進む`, ready);
      if (!ready) { await ctx.close(); continue; }
      // 第1話の1戦目は、1回目の攻撃では倒れない(クリティカルを教えるため・r1226-346)。もう1回攻撃した後の形にしてから、本物の攻撃で倒す
      await page.evaluate(() => BEAT_QUEST_STORE.update((s) => (s.battle && s.battle.foe ? { battle: { ...s.battle, log: [...s.battle.log, { k: 'ally', i: 0, v: 1, rate: 50, tech: '', crit: true }], foe: { ...s.battle.foe, hp: 1 } } } : null)));
      await page.evaluate(() => document.querySelector('[data-beat-quest-attack]:not([disabled])').click());
      await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }).catch(() => {});
      for (let i = 0; i < 120 && (await page.locator('[data-rhythm-play-area]').count()); i++) await page.waitForTimeout(250);
      const atDrop = await page.waitForSelector('[data-beat-quest-result-skip]:enabled', { timeout: 20000 }).then(() => true).catch(() => false);
      const run0 = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return { step: b.run.step, last: b.run.foes.length - 1, gear: BEAT_QUEST_STORE.get().gear.items.length }; });
      check(`${tag}: 遠征の途中(1戦目)で満杯の戦利品の画面が出る`, atDrop && run0.step < run0.last && run0.gear === 300, JSON.stringify(run0));
      if (!atDrop) { await ctx.close(); continue; }
      // 合計ダメージの札(1.6秒で消える・押すと閉じる一時的な札)が消えるのを待つ。残っていれば、人と同じく札を指で押して閉じる
      //   撃破の場面(.mhqs・data-beat-quest-scene)も同じく、終わるまで待つ(残れば指で押して閉じる)
      const COVER = '[data-beat-quest-total],[data-beat-quest-scene],.mhqs';
      for (let i = 0; i < 60 && (await page.locator(COVER).count()); i++) await page.waitForTimeout(200);
      for (let i = 0; i < 3 && (await page.locator(COVER).count()); i++) { await page.touchscreen.tap(W / 2, H / 2); await page.waitForTimeout(600); }
      check(`${tag}: 合計ダメージの札と撃破の場面が終わって、戦利品の画面だけになる`, !(await page.locator(COVER).count()));
      await page.waitForTimeout(400);
      if (OUT) await page.screenshot({ path: path.join(OUT, `drop-${tag}.png`) });
      // 指で押す: ボタンの真ん中が画面の中にあり、そこを指したときにそのボタンが一番上にあるか。無ければふつうのスクロール(ホイール)で寄せる
      const sel = which === 'skip' ? '[data-beat-quest-result-skip]' : '[data-beat-quest-drop-gear]';
      const spot = () => page.evaluate((s) => {
        const b = document.querySelector(s); if (!b) return null; const r = b.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const inView = y >= 0 && y <= innerHeight - 1 && x >= 0 && x <= innerWidth - 1;
        const top = inView ? document.elementFromPoint(x, y) : null;
        const over = top && !(top === b || b.contains(top)) ? ((top.className && String(top.className).slice(0, 40)) || top.tagName) + ' ' + ([...top.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(',')) : '';
        return { x, y, h: r.height, bottom: r.bottom, vh: innerHeight, hit: !!(top && (top === b || b.contains(top))), over };
      }, sel);
      if (which !== 'skip') await page.evaluate(() => document.querySelector('[data-beat-quest-loot]').click()); // 先にカードを1枚選んで見てから、持ち物を減らす
      await page.waitForTimeout(300);
      let p = await spot(), wheels = 0;
      for (; p && !p.hit && wheels < 8; wheels++) { await page.mouse.move(W / 2, H / 2); await page.mouse.wheel(0, 200); await page.waitForTimeout(300); p = await spot(); }
      check(`${tag}: 「${which === 'skip' ? '受け取らない' : '持ち物を減らす'}」を指で押せる所に出せる(スクロール ${wheels} 回)`, !!(p && p.hit), JSON.stringify(p));
      if (!p || !p.hit) { if (OUT) await page.screenshot({ path: path.join(OUT, `ng-${tag}.png`) }); await ctx.close(); continue; }
      await page.touchscreen.tap(p.x, p.y);
      await page.waitForTimeout(1200);
      const tapSel = async (s) => { const q = await page.evaluate((x) => { const b = document.querySelector(x); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, s); if (q) await page.touchscreen.tap(q.x, q.y); await page.waitForTimeout(700); return !!q; };
      if (which === 'skip') {
        await page.waitForSelector('[data-beat-quest-loot-skip-yes]', { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300); await tapSel('[data-beat-quest-loot-skip-yes]'); await page.waitForTimeout(500); // 確かめの窓
        const after = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { gear: s.gear.items.length, panel: !!document.querySelector('[data-beat-quest-result-skip]'), next: !!document.querySelector('[data-beat-quest-next]') }; });
        check(`${tag}: 受け取らないで次へ進める(持ち物は300のまま)`, !after.panel && after.gear === 300, JSON.stringify(after));
      } else {
        const open = await page.waitForSelector('[data-beat-quest-gear-trim] [data-beat-quest-gear-item]', { timeout: 8000 }).then(() => true).catch(() => false);
        check(`${tag}: 持ち物を減らす で、分解できる品の一覧が開く`, open);
        if (open) {
          if (OUT) await page.screenshot({ path: path.join(OUT, `sheet-${tag}.png`) });
          // 窓の中も指で: 試し品を1つ選ぶ → 分解する → 窓が閉じる → 戦利品を1つ
          // 一覧は60個ずつ足される。下まで送って全部出してから、先頭へ戻す
          const many = await page.evaluate(async () => { const box = document.querySelector('[data-beat-quest-gear-trim] .mhqg-list'), count = () => box.querySelectorAll('[data-beat-quest-gear-item]').length; for (let i = 0, was = 0, same = 0; i < 60 && same < 6; i++) { box.scrollTop = box.scrollHeight; await new Promise((r) => setTimeout(r, 120)); const n = count(); same = n === was ? same + 1 : 0; was = n; } const n = count(); box.scrollTop = 0; await new Promise((r) => setTimeout(r, 200)); return n; });
          check(`${tag}: 下まで送ると、持っている300個が全部並ぶ`, many === 300, String(many));
          await tapSel('[data-beat-quest-gear-trim] [data-beat-quest-gear-item]'); 
          // 「分解する」を、同じ場所で続けて3回押す。窓が閉じた後の指が「受け取る」に当たっても、選んでいたカードを勝手に受け取らない
          const go = await page.evaluate(() => { const r = document.querySelector('[data-beat-quest-gear-salv-go]:not([disabled])')?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
          if (go) for (let k = 0; k < 3; k++) { await page.touchscreen.tap(go.x, go.y); await page.waitForTimeout(250); }
          await page.waitForTimeout(700);
          const left = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return { taken: !!(b && b.run.dropTaken), cards: document.querySelectorAll('[data-beat-quest-loot-ready] [data-beat-quest-loot]').length, sel: document.querySelector('.bqlo')?.dataset.sel, go: document.querySelector('[data-beat-quest-loot-take]')?.disabled }; });
          check(`${tag}: 分解を続けて押しても、戦利品は受け取られず、選び直せる`, !!go && !left.taken && left.cards >= 3 && left.sel === '0' && left.go === true, JSON.stringify(left));
          const n1 = await page.evaluate(() => BEAT_QUEST_STORE.get().gear.items.length);
          check(`${tag}: 試し品を1つ分解すると 299`, n1 === 299, String(n1));
          check(`${tag}: 分解すると、戦利品の画面へ戻る`, !(await page.locator('[data-beat-quest-gear-trim]').count()) && !!(await page.locator('[data-beat-quest-loot-ready]').count()));
          await tapSel('[data-beat-quest-loot-ready] button'); await page.waitForTimeout(300); await tapSel('[data-beat-quest-loot-take]:enabled');
          await page.waitForTimeout(800);
          const n2 = await page.evaluate(() => ({ n: BEAT_QUEST_STORE.get().gear.items.length, taken: !!(BEAT_QUEST_STORE.get().battle.run.dropTaken) }));
          check(`${tag}: 戦利品を1つ受け取れる(300)`, n2.n === 300 && n2.taken, JSON.stringify(n2));
        }
      }
      if (OUT) await page.screenshot({ path: path.join(OUT, `after-${tag}.png`) });
      check(`${tag}: 画面のエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
