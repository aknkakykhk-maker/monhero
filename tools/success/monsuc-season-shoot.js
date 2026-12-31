#!/usr/bin/env node
// モンサクの作り込んだ季節の行事(56-monsuc-season-*.jsx)を本物のブラウザで通し、止め絵と動画を撮る。あわせて、はみ出し・ページのエラー・保存を見る。
//   node tools/success/monsuc-season-shoot.js                         … 縦390×844・320×568・横844×390 を最後まで通して確かめる(撮らない)
//   SHOT_DIR=<フォルダ> … 段ごとの止め絵 / --video <ファイル.mp4> … 縦390×844 を通して動画に(音は鳴った時刻を控えて ffmpeg で重ねる)
//   --size tate,w320,yoko / --aid mua,atsu / --species Golem / --hit 2,2,1(2 ぴったり・1 いいね・0 おしい)/ --box a / --only pick,play / --wait-open 900
// 育成は芯で作って 12月に「遊ぶ」を押す所から始める。通信はしない
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'); const args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const DIR = process.env.SHOT_DIR || ''; const VIDEO = opt('--video', ''); const HIT = opt('--hit', '2,2,2').split(',').map(Number); const ONLY = opt('--only', ''); const DSF = Number(opt('--dsf', 1));
const SIZES = { tate: [390, 844], w320: [320, 568], yoko: [844, 390], tall: [430, 932], s568: [568, 320] };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const LIVE = args.includes('--live') ? (() => { const babel = require(path.join(ROOT, 'tools', 'node_modules', '@babel', 'core')); const src = ['memento', 'season-xmas'].map((x) => fs.readFileSync(path.join(ROOT, `monster-hero/src/parts/56-monsuc-${x}.jsx`), 'utf8')).join('\n'); return `(() => {${babel.transformSync(src, { presets: [[path.join(ROOT, 'tools', 'node_modules', '@babel', 'preset-react'), { runtime: 'classic' }]], babelrc: false, configFile: false }).code}\nwindow.MsxXmasShow = MsxXmasShow; window.MsxSeaMem = MsxSeaMem; window.MsxMemHome = MsxMemHome; window.msxMemoKeep = msxMemoKeep; })();`; })() : '';
let ng = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) ng += 1; };
// ページの中: 12月(1年目)の育成を作って開く
const mount = async ({ aid, species }) => {
  /* global msxLoad, msxSuc, MSX_KEYS, React, ReactDOM, MonheroSuccessScreen */
  window.__MSX_SEASON = true; await msxLoad(); const { SUC } = msxSuc; const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => x !== species).map((x) => ({ kind: 'base', species: x }));
  let s = SUC.newRun({ id: 'season-shot', species, aid, team, aidBondLv: 4, assistFit: true, rankBeta4: true, aidSkill2: true, aidSkill3: true, season2: true });
  s = { ...s, turn: 17, debutWon: true, stats: { life: 188, pow: 214, wise: 172, hit: 203, eva: 196, tough: 181 }, hp: 52, stress: 38, pop: 6, astory: { ...s.astory, at: 16, ep: 1 } };
  localStorage.setItem(MSX_KEYS.run, JSON.stringify({ v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: species }, items: [], used: 0, phase: 'main', out: null, log: [], startAt: 1 }));
  const el = document.createElement('div'); document.body.appendChild(el); window.__msxRoot = ReactDOM.createRoot(el);
  window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: false }));
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise((ok) => srv.once('listening', ok)); const url = `http://localhost:${srv.address().port}/monster-hero/index.html`; const b = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const jobs = (VIDEO ? ['tate'] : opt('--size', 'tate,w320,yoko').split(',')).flatMap((z) => opt('--aid', 'mua').split(',').map((aid) => [z, aid]));
  const run1 = async ([z, aid]) => {
    const [w, h] = SIZES[z]; const tag = `${z}${aid === 'mua' ? '' : `-${aid}`}`; const errors = []; const rec = VIDEO ? fs.mkdtempSync('/tmp/season-') : '';
    const cx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DSF, ...(rec ? { recordVideo: { dir: rec, size: { width: w, height: h } } } : {}) }); const p = await cx.newPage(); const t0 = Date.now();
    p.on('pageerror', (e) => errors.push(e.message)); await p.route(/supabase\.co/, (r) => r.abort()); await p.addInitScript(quietBootSeed()); await p.addInitScript(updateNoticeSeed());
    await p.addInitScript(() => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, retire: 1, scn: 1 } })); } catch (e) { /* 使えない */ } });
    await p.goto(url, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof MASMON_CALC !== 'undefined', undefined, { timeout: 60000 });
    if (args.includes('--live')) await p.addScriptTag({ content: LIVE }); // 組み立てずに、部品の今の中身で差し替えて撮る(作っている間だけ)
    await p.evaluate(mount, { aid, species: opt('--species', 'Mocchi') }); await p.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
    // 鳴らした音の名前と時刻を控える(動画に重ねるため)
    await p.evaluate(() => { window.__se = []; const f = SuccessSound.seFile; void f; const o = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (src, x) => { window.__se.push([src, Date.now()]); try { return o && o.call(Audio_, src, x); } catch (e) { return null; } }; });
    const click = (re) => p.evaluate((re) => { const e = [...document.querySelectorAll('.msx button')].find((x) => new RegExp(re).test(x.innerText || '') && !x.disabled); if (e) e.click(); return !!e; }, re);
    await click('続きから'); await p.waitForTimeout(700); await click('^\\s*遊ぶ'); await p.waitForTimeout(450); const cut = Date.now();
    const care = await p.$('[data-msx-care-go]'); if (care) await care.evaluate((e) => e.click());
    const phase = (n, t = 9000) => p.waitForFunction((n) => { const O = ['in', 'drop', 'pick', 'zoom', 'play', 'shake', 'open', 'grow', 'keep']; const e = document.querySelector('[data-msx-season-phase]'); return !!e && O.indexOf(e.getAttribute('data-msx-season-phase')) >= O.indexOf(n); }, n, { timeout: t }); // 重い端末で場面を通り過ぎていても止まらない
    const shot = async (n) => { if (DIR && (!ONLY || ONLY.split(',').includes(n))) { fs.mkdirSync(DIR, { recursive: true }); await p.screenshot({ path: path.join(DIR, `${tag}-${n}.png`) }); } };
    // 題字の下の端より、助手とモンスターの頭(絵の、すき通っていない一番上)が下か、横に離れているか
    const face = async (n, sel) => { const r = await p.evaluate((sel) => { const T = document.querySelector(sel); if (!T) return null; const t = T.getBoundingClientRect(); return [...document.querySelectorAll('.xm-aid img,.xm-mon img,.xm-mon canvas')].filter((e) => e.getBoundingClientRect().width > 40).map((e) => { const b = e.getBoundingClientRect(); const ox = Math.min(t.right, b.right) - Math.max(t.left, b.left); const oy = Math.min(t.bottom, b.bottom) - Math.max(t.top, b.top); return ox > 6 && oy > 6 ? Math.round(oy) : 0; }); }, sel); check(`${tag} ${n}: 題字が助手とモンスターに重ならない`, r && r.length >= 2 && r.every((x) => x === 0), JSON.stringify(r)); };
    const fit = async (n) => { const bad = await p.evaluate(() => { const R = document.querySelector('.msx-xm').getBoundingClientRect(); const out = []; document.querySelectorAll('.msx-xm .xm-tag,.msx-xm .xm-talk,.msx-xm .xm-row,.msx-xm .xm-chips>span,.msx-xm .xm-mem,.msx-xm .v-ft,.msx-xm .xm-cnt span,.msx-xm .xm-title img').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < R.left - 1 || r.right > R.right + 1 || r.top < R.top - 1 || r.bottom > R.bottom + 1)) out.push(`${e.className || e.tagName} が画面の外`); if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth) out.push(`${e.className} の字があふれる`); const f = parseFloat(getComputedStyle(e).fontSize); if ((e.innerText || '').trim() && f < 10) out.push(`${e.className} の字が${f}px`); }); return out; }); check(`${tag} ${n}: はみ出しなし`, !bad.length, bad.slice(0, 3).join(' / ')); };
    if (args.includes('--perf')) { // 場面ごとのコマの間隔(ms)。--throttle 4 で処理を4倍遅くして測る
      if (Number(opt('--throttle', 0))) await (await cx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: Number(opt('--throttle', 0)) });
      await p.evaluate(() => { window.__pf = {}; let w = 0; const f = (n) => { const e = document.querySelector('[data-msx-season-phase]'); const k = e ? e.getAttribute('data-msx-season-phase') : ''; if (w && k) (window.__pf[k] = window.__pf[k] || []).push(n - w); w = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    }
    try {
      await phase('in'); await p.waitForTimeout(2350); await fit('入り'); await face('入り', '.msx-xm .xm-title img'); await shot('1in'); await phase('drop'); await p.waitForTimeout(560); await shot('2drop'); await phase('pick'); await p.waitForTimeout(700); await shot('3pick'); await fit('選ぶ'); if (VIDEO) await p.waitForTimeout(900);
      await p.click(`[data-msx-season-box="${opt('--box', 'a')}"]`); await phase('play');
      for (let i = 0; i < 3; i++) { // 星からのずれが狙いの範囲に入ったコマで押す(1コマずつ見る)
        await p.waitForTimeout(i ? 80 : 300); if (i === 0) { await shot('4play'); await fit('止める'); }
        await p.evaluate(([want, turn]) => new Promise((ok) => { let n = 0; const f = () => { const L = [...document.querySelectorAll('.msx-xm .bl .on')]; const k = L.findIndex((e) => Number(e.style.opacity) === 1); n += 1; const e = document.querySelector('[data-msx-season-stop]'); const held = /\bh[012]\b/.test(document.querySelector('.msx-xm').className); if (!held && n > 20 && e && ((want === 2 && k === 5) || (want === 1 && (k === 4 || k === 6)) || (want === 0 && (k === 1 || k === 9)))) { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return ok(turn); } return requestAnimationFrame(f); }; f(); }), [HIT[i], i]);
        await p.waitForTimeout(230); await shot(`5hit${i + 1}`); await p.waitForFunction(() => !/\bh[012]\b/.test(document.querySelector('.msx-xm').className), undefined, { timeout: 4000 });
      }
      await phase('shake'); await p.waitForTimeout(480); await shot('6shake'); await phase('open'); await p.waitForTimeout(Number(opt('--wait-open', 1050))); await shot('7open'); await phase('grow'); await p.waitForTimeout(1950); await shot('8grow'); await fit('伸びる'); await phase('keep'); await p.waitForTimeout(800); await shot('9keep'); await fit('記念の品'); if (VIDEO) await p.waitForTimeout(1500);
      const sv = await p.evaluate(() => { const r = JSON.parse(localStorage.getItem(MSX_KEYS.run)); return { memo: JSON.parse(localStorage.getItem('mh_monsuc_memento_v1') || 'null'), mem: r.s.ev.mem, sea: r.s.sea, pend: r.s.ev.pend, grade: r.out.picked.grade, st: r.s.stats, d: r.out.picked.delta.stats }; }); const pts = HIT.reduce((x, y) => x + y, 0); const want = pts >= 5 ? 'great' : pts >= 2 ? 'good' : 'miss';
      check(`${tag}: できばえと記念の品が保存された`, sv.grade === want && sv.mem && sv.mem[0] === 'xmas1' && !sv.pend && sv.sea === 1 && sv.memo && sv.memo.got.xmas1 === 1, JSON.stringify(sv));
      await p.click('[data-msx-season-next]'); await p.waitForTimeout(VIDEO ? 700 : 400); check(`${tag}: 次へで行事が終わる`, !(await p.$('.msx-xm')));
      if (DIR && !ONLY) { for (let i = 0; i < 12 && !(await p.$('[data-msx-mem]')); i++) { await click('▶$|^はい|スキップ'); await p.waitForTimeout(500); } await p.waitForTimeout(700); await shot('10home'); }
      if (DIR && !ONLY) { // モンサクの最初の画面に飾りが残り、窓が開く
        await click('中断'); await p.waitForTimeout(500); await click('^\\s*はい|中断する'); await p.waitForSelector('[data-msx-memo-home]', { timeout: 5000 }); await p.waitForTimeout(400); await shot('11collection'); await p.click('[data-msx-memo-home]'); await p.waitForSelector('[data-msx-memo="xmas1"]', { timeout: 4000 }); await p.waitForTimeout(400); await shot('12memo'); check(`${tag}: 記念の品が最初の画面に残る`, true); }
    } catch (e) { check(`${tag}: 最後まで通る`, false, e.message.split('\n')[0]); if (DIR) await p.screenshot({ path: path.join(DIR, `${tag}-ng.png`) }); }
    if (args.includes('--perf')) console.log(tag, JSON.stringify(await p.evaluate(() => Object.fromEntries(Object.entries(window.__pf).map(([k, v]) => { const q = v.slice().sort((a, b) => a - b); return [k, `中央${q[q.length >> 1].toFixed(0)} 5%${q[Math.floor(q.length * 0.95)].toFixed(0)} 最大${q[q.length - 1].toFixed(0)}`]; })))));
    check(`${tag}: ページのエラーなし`, !errors.length, errors.slice(0, 2).join(' / ')); const ses = await p.evaluate(() => window.__se); const vt = p.video(); await cx.close();
    if (rec) { const v = await vt.path(); const st = (cut - t0) / 1000; const L = ses.filter(([, t]) => t >= cut - 200).map(([x, t]) => [path.join(ROOT, 'monster-hero', x), t - cut]); const inp = ['-i', path.join(ROOT, 'monster-hero/audio/bgm-monsuc-xmas.mp3')]; L.forEach(([f]) => inp.push('-i', f));
      const fl = [`[1:a]volume=0.4[b]`, ...L.map(([, ms], i) => `[${i + 2}:a]adelay=${Math.max(0, Math.round(ms))}:all=1[s${i}]`), `[b]${L.map((_, i) => `[s${i}]`).join('')}amix=inputs=${L.length + 1}:normalize=0,alimiter=limit=0.9[a]`].join(';');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, st)), '-i', v, ...inp, '-filter_complex', fl, '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', VIDEO]); fs.rmSync(rec, { recursive: true, force: true }); console.log('動画', VIDEO, `音 ${L.length}つ`); }
  };
  if (VIDEO) for (const j of jobs) await run1(j); else for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(run1));
  await b.close(); srv.close(); console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
})();
