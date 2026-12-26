#!/usr/bin/env node
// ビートクエストの研究所(前の名前は鍛冶場)と「育てる」を、体験版の形の本物の画面で開いて撮る(r1226-058・061)。
//   node tools/mode/beat-quest-lab-shots.js --out <フォルダ> [--size 844x390,390x844] [--cleared 7] [--tag 前] [--shard 3] [--luck 0.999] [--css <足して試す CSS>]
//   --luck … 強化を押す時だけ、抽選の数を決める(0 = うまくいく・0.999 = うまくいかない)
// 大きさごとに同時に撮る。保存データは撮るブラウザの中だけ。通信は止める。体験版の印(BEAT_QUEST_TRIAL)はそのまま
'use strict';
const { passTitle } = require('../boot/pass-boot'), path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'tools', 'out', 'beat-quest-lab'))), SIZES = argOf('--size', '844x390,390x844,320x568,568x320').split(','), CLEARED = Number(argOf('--cleared', '7')), TAG = argOf('--tag', ''), MORE_ON = args.includes('--more'), LUCK = argOf('--luck', ''), SHARD = Number(argOf('--shard', '214')), CSS = argOf('--css', '');
fs.mkdirSync(OUT, { recursive: true });
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ物
const MORE = ([n, shard]) => {
  if (localStorage.getItem('lab-seeded')) return; localStorage.setItem('lab-seeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), all = Array.from({ length: n }, (_, i) => i + 1);
  put('mh_beat_quest_story_v2', { v: 1, started: all, cleared: all }); put('mh_beat_quest_farm_v1', { v: 1, shard, owed: [], mats: { stone: 60, skin: 9, grass: 9, note: 5, straw: 20, vane: 8 } });
  const it = (uid, base, rarity, o = {}) => ({ uid, base, from: 'quest', rarity, ...o });
  put('mh_beat_quest_weapons_v2', { v: 1, items: [{ uid: 'w1', sp: 'Mocchi', form: 'hammer', rarity: 'R', tier: 1, plus: 2 }] });
  put('mh_beat_quest_bag_v2', { v: 1, items: [it('g1', 'heavy_shield', 'R', { plus: 5, insc: [{ id: 'hp', v: 25 }] }), it('g2', 'leather_vest', 'N', { plus: 3 }), it('g3', 'wood_shield', 'N', { insc: [{ id: 'guard', v: 6 }] })] });
};
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
(async () => {
  let bad = 0; const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    if (MORE_ON && path.extname(f) === '.js') { res.end(fs.readFileSync(f, 'utf8').replace('const BEAT_QUEST_GC_ON = false;', 'const BEAT_QUEST_GC_ON = true;').replace('const BEAT_QUEST_AI_ON = false;', 'const BEAT_QUEST_AI_ON = true;')); return; } // --more … 防具とアクセの「育てる」と刻印の公開の印を、配る JS の中だけで入にする
    fs.createReadStream(f).pipe(res);
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const one = async (size) => {
    const [W, H] = size.split('x').map(Number), say = (ok, t) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'} ${size} ${t}`); };
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => say(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
    await page.route(/supabase\.co/, (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(MORE, [CLEARED, SHARD]);
    const click = (sel) => page.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); if (x.disabled) throw new Error('押せない: ' + s); x.click(); }, sel);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await page.evaluate(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); return !!b; }); if (!c) break; await page.waitForTimeout(300); } };
    const shot = async (name) => {
      await page.waitForTimeout(700); await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); })))));
      // 横へのはみ出し・画面の外のボタン・抜けた絵を測る
      const ng = await page.evaluate(() => { const root = document.querySelector('[data-beat-quest-gear]'); if (!root) return []; const out = []; for (const x of root.querySelectorAll('b,h3,p,small,span,button,img')) { const r = x.getBoundingClientRect(); if (!r.width || x.closest('.bql-fig,.bqf-list,.wp,.own,.mhqg-list') || root.dataset.beatQuestGear === 'loadout') continue; if (r.right > innerWidth + 1 || r.left < -1) out.push('横に出る ' + (x.textContent || x.src).slice(0, 20)); if (x.tagName === 'BUTTON' && r.bottom > innerHeight + 1) out.push('下に出る ' + x.textContent.slice(0, 20)); if (x.tagName === 'IMG' && !x.naturalWidth) out.push('絵が無い ' + x.src.slice(-40)); } return [...new Set(out)]; });
      say(!ng.length, `${name}${ng.length ? ' → ' + ng.join(' | ') : ''}`); await page.screenshot({ path: path.join(OUT, `${TAG ? TAG + '-' : ''}${name}-${size}.jpg`), type: 'jpeg', quality: 86 });
    };
    try {
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 });
      await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 }); await closeAll(); await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await closeAll();
      await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]'); await closeAll();
      say(await page.evaluate(() => !window.__mhBeatQuestFull), '体験版の形'); await page.screenshot({ path: path.join(OUT, `${TAG ? TAG + '-' : ''}0-home-${size}.jpg`), type: 'jpeg', quality: 86 }); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-rhythm-hub] button')].find((x) => /装備工房|研究所/.test(x.textContent)); if (!b) throw new Error('装備工房の入口が無い'); b.click(); }); await page.waitForSelector('[data-beat-quest-gear]'); await shot('1-equip');
      if (CSS) await page.addStyleTag({ path: CSS });
      const back = () => page.evaluate(() => document.querySelector('[data-beat-quest-gear] .mhqg-hd button').click());
      if (await page.$('[data-beat-quest-farm-open]')) {
        await click('[data-beat-quest-farm-open]'); await page.waitForSelector('[data-beat-quest-gear=arms]'); await shot('2-grow');
        if (args.includes('--film')) { // 強化する → うまくいった → うまくいかなかった を、1本の動画にする(ffmpeg が要る)
          const cdp = await page.context().newCDPSession(page), frames = []; cdp.on('Page.screencastFrame', (f) => { frames.push([f.metadata.timestamp, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => 0); });
          await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: W * 2, maxHeight: H * 2 }); await page.waitForTimeout(1200);
          for (const x of [0, 0.999]) { await page.evaluate((v) => { window.__r = Math.random; Math.random = () => v; }, x); await click('[data-beat-quest-farm-plus]'); await page.waitForTimeout(300); await page.evaluate(() => { Math.random = window.__r; }); await page.waitForTimeout(2900); }
          await cdp.send('Page.stopScreencast'); const dir = fs.mkdtempSync(path.join(OUT, 'film-')), list = frames.map(([t, d], i) => { const f = path.join(dir, `${i}.jpg`); fs.writeFileSync(f, Buffer.from(d, 'base64')); return `file '${f}'\nduration ${Math.max(0.01, i + 1 < frames.length ? frames[i + 1][0] - t : 2.4).toFixed(3)}`; }).join('\n');
          fs.writeFileSync(path.join(dir, 'list.txt'), `${list}\nfile '${path.join(dir, `${frames.length - 1}.jpg`)}'\n`); /* 最後の1枚は、もう一度書かないと長さが効かない */ require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-crf', '20', path.join(OUT, `film-${size}.mp4`)]); say(frames.length > 10, `動画 ${frames.length} 枚`); return;
        }
        if (await page.$('[data-beat-quest-farm-plus]:not([disabled])')) { if (LUCK) await page.evaluate((x) => { window.__r = Math.random; Math.random = () => x; }, Number(LUCK)); await click('[data-beat-quest-farm-plus]'); await page.waitForSelector('[data-beat-quest-farm-result]', { timeout: 8000 }); if (LUCK) await page.evaluate(() => { Math.random = window.__r; }); await shot('3-grow-after'); }
        if (await page.$('[data-beat-quest-grow-tab=craft]:not([disabled])')) { await click('[data-beat-quest-grow-tab=craft]'); await page.waitForSelector('[data-beat-quest-gear=craft]'); await shot('4-craft'); }
        if (MORE_ON) {
          const tab = async (id, name) => { if (await page.$(`[data-beat-quest-grow-tab=${id}]:not([disabled])`)) { await click(`[data-beat-quest-grow-tab=${id}]`); await page.waitForTimeout(300); await shot(name); } else say(false, `札が押せない ${id}`); };
          await tab('insc', '7-weapon-insc'); await click('[data-beat-quest-gc-kind=armor]'); await page.waitForTimeout(300); await tab('grow', '8-armor-grow');
          if (await page.$('[data-beat-quest-gc-plus]:not([disabled])')) { await click('[data-beat-quest-gc-plus]'); await page.waitForSelector('[data-beat-quest-gc-result]', { timeout: 8000 }); await shot('8-armor-after'); }
          await tab('insc', '8-armor-insc'); if (await page.$('[data-beat-quest-gc-pick]:not([disabled])')) { await click('[data-beat-quest-gc-pick]:not([disabled])'); await shot('8-armor-pick'); await back(); await page.waitForTimeout(300); }
          await tab('craft', '8-armor-craft'); if (await page.$('[data-beat-quest-gc-make]:not([disabled])')) { await click('[data-beat-quest-gc-make]'); await page.waitForSelector('[data-beat-quest-gc-made]', { timeout: 8000 }); await shot('8-armor-made'); await back(); await page.waitForTimeout(300); }
        }
        await back(); await page.waitForSelector('[data-beat-quest-gear=loadout]');
      } else console.log(`  -- ${size} 「育てる」はまだ開いていない`);
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear=inv]'); const invTab = async (re) => { await page.evaluate((x) => { const b = [...document.querySelectorAll('[data-beat-quest-gear=inv] button[aria-pressed]')].find((e) => new RegExp(x).test(e.textContent.trim())); if (b) b.click(); }, re); await page.waitForTimeout(300); };
      await invTab('^武器'); if (await page.$('[data-beat-quest-gear-inv-weapon=w1]')) { await click('[data-beat-quest-gear-inv-weapon=w1]'); await page.waitForSelector('[data-beat-quest-gear=wforge],[data-beat-quest-gear=weapon-detail]'); await shot('5-wforge'); await back(); await page.waitForSelector('[data-beat-quest-gear=inv]'); } else console.log(`  -- ${size} 前の形の武器の札が無い`);
      await invTab('^全部');
      await click('[data-beat-quest-gear=inv] [data-beat-quest-gear-uid=g1]'); await page.waitForTimeout(400);
      const went = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(鍛冶場|強化)$/.test(x.textContent.trim())); if (b) b.click(); return !!b; });
      if (went) { await page.waitForSelector('[data-beat-quest-gear=forge]'); await shot('5-forge'); } else console.log(`  -- ${size} 持ち物の詳細に、鍛冶場のボタンが無い`);
      if (args.includes('--coach')) { // 第6話に勝った結果を保存の窓口から直に作り、「開いた時」の案内を撮る
        await page.evaluate(() => { for (let i = 0; i < 4; i++) { const b = document.querySelector('[data-beat-quest-gear] .mhqg-hd button'); if (b) b.click(); } }); await page.waitForTimeout(600);
        for (let i = 0; i < 4 && await page.$('[data-beat-quest-gear]'); i++) { await page.evaluate(() => { const c = document.querySelector('[data-beat-quest-gear-detail] .mh-msheet-foot button'); if (c) c.click(); const b = document.querySelector('[data-beat-quest-gear] .mhqg-hd button'); if (b) b.click(); }); await page.waitForTimeout(500); }
        await page.evaluate(() => { const b = [...document.querySelectorAll('[data-rhythm-hub] button')].find((x) => /物語/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(900);
        await page.evaluate(async () => { await BEAT_QUEST_STORE.update((s) => { const b = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss: beatQuestStoryBossOf(6), tier: 2, seed: 96, equip: beatQuestEquipOf(s, true), progression: true }); b.run = { ...b.run, step: b.run.foes.length - 1, story: 6, ch: 1, exp: 40, firstClear: true, ended: true, drop: [], dropTaken: null, got: [] }; b.foe = { ...b.foe, kind: 'boss', hp: 0 }; b.over = 'win'; b.killed = true; b.log = []; return { battle: b, last: { dealt: 1160, exp: 88, won: true } }; }); });
        await page.waitForSelector('[data-bq-ch1-unlock]', { timeout: 15000 }); await page.waitForTimeout(1200); await shot('6-coach');
      }
    } catch (e) { say(false, String(e.message).slice(0, 300)); await page.screenshot({ path: path.join(OUT, `ng-${size}.jpg`), type: 'jpeg', quality: 70 }).catch(() => 0); }
    await page.close();
  };
  await Promise.all(SIZES.map(one)); await browser.close(); server.close(); console.log(bad ? `NG ${bad}` : 'OK 全部'); process.exit(bad ? 1 : 0);
})();
