#!/usr/bin/env node
// HOME の入口の動き(69-home-refresh.jsx の openHomeSign)を、本体のまま撮る・測る。通信は全部止める
//   node mihon.js <monhero のフォルダ> shoot tate|yoko … 動画(普通の速さ・ゆっくり)   / measure … 押してから開くまで(5回ずつ)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const ROOT = path.resolve(process.argv[2]), MODE = process.argv[3], SIDE = process.argv[4], HERE = __dirname;
const TOOLS = process.env.TOOLS_ROOT || ROOT, quiet = require(path.join(TOOLS, 'tools/boot/quiet-boot-seed')), { passBoot } = require(path.join(TOOLS, 'tools/boot/pass-boot')), { chromium } = require('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const KINDS = ['rhythm', 'battle', 'success', 'case', 'card'], JA = { rhythm: 'ビート', battle: 'バトル', success: 'サクセス', case: '事件簿', card: 'カード' };
const seed = () => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('hem')) return; sessionStorage.setItem('hem', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_card_battle_intro_seen_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3); put('mh_card_starter_v1', { kit: 'test', at: 1 });
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', ['Mocchi', 'Suezo', 'Golem'].map((b, i) => ({ id: `m${i}`, baseId: b, name: `テスト${i}`, bondXp: 9999, createdAt: i + 1 })));
};
const open = async (browser, port, w, h, { dsf = 1, move = true, calm = false, slow = 1 } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, serviceWorkers: 'block', reducedMotion: calm ? 'reduce' : 'no-preference' }), page = await ctx.newPage();
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-hr-signs', { timeout: 40000 }); await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await page.waitForTimeout(250);
  if (slow > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
  return page;
};
const SEL = { rhythm: '.mh-hr-sign--rhythm', battle: '.mh-hr-sign--battle', success: '.mh-home-success', case: '.mh-hr-sign--case', card: '.mh-hr-sign--card' };
const AFTER = { rhythm: 64, battle: 39, success: 42, case: 27, card: 57 };
const shoot = async (browser, port) => {
  const [w, h] = SIDE === 'yoko' ? [844, 390] : [390, 844], dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'hem-')), list = { futsuu: [], yukkuri: [] };
  await Promise.all([0, 1].map(async (lane) => { for (const [i, kind] of KINDS.entries()) { if (i % 2 !== lane) continue;
    const page = await open(browser, port, w, h, { dsf: 2, move: false }); if (!(await page.$(SEL[kind]))) { console.log(`入口が無い: ${kind}`); await page.context().close(); continue; }
    const shot = async (n) => { const p = path.join(dir, `${i}-${n}.jpg`); await page.screenshot({ path: p, type: 'jpeg', quality: 90 }); return p; };
    const rows = [[await shot('00'), .6]];
    await page.evaluate(([s, k]) => { document.getAnimations().forEach((a) => a.pause()); readyHomeSign(document.querySelector(s)); const was = new Set(document.getAnimations()); window.__undo = playHomeSign(document.querySelector(s), k); window.__a = document.getAnimations().filter((a) => !was.has(a)); window.__a.forEach((a) => a.pause()); }, [SEL[kind], kind]);
    for (let t = 1000 / 60, n = 1; t <= 281; t += 1000 / 60, n++) { await page.evaluate((x) => window.__a.forEach((a) => { a.currentTime = Math.min(x, 279.9); }), t); rows.push([await shot(String(n).padStart(2, '0')), 1 / 60]); }
    if (SIDE !== 'yoko' || kind === 'battle') fs.copyFileSync(path.join(dir, `${i}-10.jpg`), path.join(HERE, `koma-${SIDE}-${kind}.jpg`));
    await page.evaluate(() => { window.__undo(); document.getAnimations().forEach((a) => a.play()); });
    await page.evaluate((s) => document.querySelector(s).click(), SEL[kind]); await page.waitForTimeout(2600); rows[rows.length - 1][1] += AFTER[kind] / 1000; rows.push([await shot('99'), 1]); // 動き終わってから次の画面が出るまでの実測(普通の速さ・5回の中央)も入れる
    list.futsuu[i] = rows; list.yukkuri[i] = rows.map(([p, d], k) => [p, k && k < rows.length - 1 ? d * 7 : d]); if (page.errors.length) console.log(kind, page.errors[0]); await page.context().close(); } }));
  for (const [name, all] of Object.entries(list)) {
    // 1コマずつ番号を付けて並べ、60コマ/秒でつなぐ(長さの指定でつなぐと、1/60秒のコマが半分落ちる)
    const seq = path.join(dir, name); fs.mkdirSync(seq); let n = 0;
    for (const [p, d] of all.filter(Boolean).flat()) for (let k = Math.max(1, Math.round(d * 60)); k > 0; k--) fs.symlinkSync(p, path.join(seq, `${String(n++).padStart(5, '0')}.jpg`));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '60', '-i', path.join(seq, '%05d.jpg'), '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-movflags', '+faststart', path.join(HERE, `${SIDE}-${name}.mp4`)]);
  }
};
// 押してから次の画面が出るまでを5回ずつ(SLOW=6 で6倍遅く)。前の版も同じ命令で測れる
const measure = async (b, port) => { const slow = Number(process.env.SLOW) || 1; for(let n=0;n<5;n++)for(const k of KINDS){const p=await open(b,port,390,844,{move:false,slow});
 // 神殿へ行って戻り、HOME をこの速さで組み立て直す
 const nav=async(re,sel)=>{await p.evaluate((x)=>{[...document.querySelectorAll('.mh-home-refresh-nav button')].find(e=>new RegExp(x).test(e.innerText)).click()},re);await p.waitForFunction(sel,null,{timeout:20000})};
 await nav('神殿','()=>!document.querySelector(".mh-hr-signs")');await p.waitForTimeout(500);await nav('ホーム','()=>!!document.querySelector(".mh-hr-signs")');await p.waitForTimeout(1500);
 const t=await p.evaluate(async(s)=>{const el=document.querySelector(s),at=performance.now();el.click();while(el.isConnected&&!document.querySelector('.msx')&&performance.now()-at<9000)await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return Math.round(performance.now()-at)},SEL[k]);
 const e=await p.evaluate(()=>typeof homeSignHomeMs==='undefined'?0:Math.round(homeSignHomeMs));
 console.log(slow,k,t,e);await p.context().close()}
};
(async () => { await new Promise((r) => server.listen(0, r)); const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); try { await (MODE === 'shoot' ? shoot : measure)(browser, server.address().port); } finally { await browser.close(); server.close(); } })();
