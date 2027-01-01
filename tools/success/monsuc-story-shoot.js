#!/usr/bin/env node
// 助手のお話(56-monsuc-honpen.jsx の MsxHonpen)を、本物のホームから入って1行ずつ撮る。先に node tools/build.js
//   写真: node tools/success/monsuc-story-shoot.js --out <フォルダ> [--aid mua] [--ep 1〜4・0 は特別な1話] [--pick a|b] [--sp Mocchi] [--w 390 --h 844] [--dsf 2] [--at 1500] [--bond 4] [--pt 900 仲良し度の点] [--live 組み立て直さない]
//   動画: … --film <出力.mp4>  普通の速さ・音つき(ゲームが鳴らす音をページの中でそのまま録る。外の網は切ってあり、本番へは何も送らない)
'use strict';
const ROOT = require('path').resolve(__dirname, '..', '..');
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'); const { open } = require('./monsuc-perf-run');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; };
const OUT = opt('--out', '/tmp/monsuc-story'), FILM = opt('--film', ''), W = Number(opt('--w', 390)), H = Number(opt('--h', 844)), DSF = Number(opt('--dsf', FILM ? 2 : 1)), EP = opt('--ep', '1'), PICK = opt('--pick', 'a'), AID = opt('--aid', 'mua'), AT = Number(opt('--at', 1500)), BOND = Number(opt('--pt', 900)); // 仲良し度の点(900 でうちとけた話し方・0 でていねい)
const TURN = { 1: 3, 2: 11, 3: 23, 4: 39 }; fs.mkdirSync(OUT, { recursive: true });
// スピーカーへ行く音を、録る口にも同じだけ流す
const tapSound = () => {
  const conn = AudioNode.prototype.connect, tap = new Map();
  window.__rec = () => { for (const d of tap.values()) if (!d.rec) { d.chunks = []; d.rec = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }); d.rec.ondataavailable = (e) => d.chunks.push(e.data); d.rec.start(500); d.at = Date.now(); } return tap.size; };
  window.__recEnd = () => Promise.all([...tap.values()].filter((d) => d.rec).map(async (d) => { await new Promise((r) => { d.rec.onstop = r; d.rec.stop(); }); const b = new Uint8Array(await new Blob(d.chunks).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return { at: d.at, data: btoa(s) }; }));
  AudioNode.prototype.connect = function (to, ...r) { if (to && to === this.context.destination && !(this.context instanceof OfflineAudioContext)) { let d = tap.get(this.context); if (!d) { d = this.context.createMediaStreamDestination(); tap.set(this.context, d); } conn.call(this, d); } return conn.call(this, to, ...r); };
};
// 組み立て直さずに、いまの 56-monsuc-honpen-eps.jsx と 56-monsuc-honpen.jsx で撮る(--live)。ほかの部品は前に組み立てた物を使う
const live = () => { const babel = require(ROOT + '/tools/node_modules/@babel/core'), src = ['56-monsuc-honpen-eps.jsx', '56-monsuc-honpen.jsx'].map((f) => fs.readFileSync(`${ROOT}/monster-hero/src/parts/${f}`, 'utf8')).join('\n'); return babel.transformSync(`(() => { const L = (() => {\n${src}\nreturn { MsxHonpen, msxHoOf }; })(); window.MsxHonpen = L.MsxHonpen; window.msxHoOf = L.msxHoOf; })();`, { presets: [[ROOT + '/tools/node_modules/@babel/preset-react', { runtime: 'classic' }]], babelrc: false, configFile: false }).code; };
const n0 = Number(EP); // 0 … 特別な1話(--ep 0)
const setStory = async (p) => { if (A.includes('--live')) await p.addScriptTag({ content: live() }); await p.evaluate(({ ep, turn, bond, path }) => { const R = JSON.parse(localStorage.getItem(MSX_KEYS.run)); const n = Number(ep); R.s = { ...R.s, turn, acted: false, aidLv: bond, astory: n ? { ...(R.s.astory || {}), ep: n - 1, ...(n === 4 ? { path } : {}) } : { ep: 4, path: 'good' }, ...(n ? {} : { storyEnd: 'good' }), hp: 80 }; R.phase = 'story'; R.out = { ep: n || 'special' }; localStorage.setItem(MSX_KEYS.run, JSON.stringify(R)); }, { ep: EP, turn: TURN[EP] || 42, bond: Number(opt('--bond', n0 ? 4 : 5)), path: PICK === 'b' ? 'bitter' : 'good' }); };
(async () => {
  const t = await open({ dsf: DSF, throttle: 1, w: W, h: H, species: opt('--sp', 'Mocchi'), aid: AID, args: ['--autoplay-policy=no-user-gesture-required'], init: `(${FILM ? tapSound : () => {}})(); try { ['mh_assistant_bond_v1', 'mh_assistant_bond_${AID}_v1'].forEach((k) => localStorage.setItem(k, JSON.stringify({ points: ${BOND} }))); ${FILM ? "['mh_bgm_volume', 'mh_se_volume'].forEach((k) => localStorage.setItem(k, '100')); localStorage.setItem('mh_volume_curve_migrated_v1', 'true');" : ''} } catch (e) { /* 読み込みの前 */ }`, hook: setStory }), { p } = t, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-story-'));
  const until = async (f, ms = 9000) => { const a = Date.now(); while (Date.now() - a < ms) { if (await f()) return true; await p.waitForTimeout(50); } return false; };
  const snd = FILM ? await p.evaluate(() => window.__rec()) : 0; let n = 0; const frames = [], notes = [];
  const shot = async (x) => { if (FILM) return; await p.screenshot({ path: `${OUT}/${AID}${EP}${PICK}-${String(n++).padStart(2, '0')}-${x}.jpg`, type: 'jpeg', quality: 88, scale: DSF > 1 ? 'device' : 'css' }); };
  await until(() => p.evaluate(() => { const e = [...document.querySelectorAll('.msx button')].find((x) => /^続きから/.test((x.innerText || '').trim())); if (e) e.click(); return !!e; }));
  await p.waitForSelector('[data-msx-ho],.msx-evsc', { timeout: 9000 }); let cdp = null;
  if (FILM) { cdp = await p.context().newCDPSession(p); cdp.on('Page.screencastFrame', (f) => { const o = path.join(TMP, `f${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(o, Buffer.from(f.data, 'base64')); frames.push([o, Date.now()]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: W * DSF, maxHeight: H * DSF }); }
  const now = () => p.evaluate(() => { const e = document.querySelector('[data-msx-ho]'); return e ? { i: Number(e.dataset.msxHoI), part: e.dataset.msxHoPart, t: (document.querySelector('.ho-say p') || {}).innerText || '', opts: document.querySelectorAll('.v-opt').length, end: e.classList.contains('end') } : null; });
  const read = (x) => p.waitForTimeout(FILM ? 1500 + Math.min(3200, x.t.length * 75) : AT);
  if (!(await now())) { await p.waitForTimeout(AT); await shot('before'); } else {
    if ((await now()).i < 0) { await p.waitForTimeout(FILM ? 100 : 1100); await shot('title'); await until(async () => (await now()).i >= 0); }
    for (let k = 0; k < 24; k++) {
      const x = await now(); if (x.end) break; await read(x); await shot(`${x.part}${x.i}`); notes.push(`${x.part}${x.i} ${x.t.replace(/\s+/g, '')}`);
      if (x.opts) { await p.waitForTimeout(700) /* 札は、出てから0.6秒は受けない */; await p.evaluate((c) => document.querySelectorAll('.v-opt')['ab'.indexOf(c)].click(), PICK); await until(async () => { const y = await now(); return y && y.part !== 'q'; }); } else { await p.click('[data-msx-ho-next]'); await until(async () => { const y = await now(); return y.i !== x.i || y.opts !== x.opts || y.end; }); }
    }
    await p.waitForTimeout(FILM ? 3600 : AT + 1500); await shot('result');
  }
  if (FILM) {
    await cdp.send('Page.stopScreencast'); const end = Date.now(), au = await p.evaluate(() => window.__recEnd()), at0 = frames[0][1];
    fs.writeFileSync(`${TMP}/list.txt`, frames.map(([f, a], i) => `file '${f}'\nduration ${Math.max(0.001, ((frames[i + 1] || [0, end])[1] - a) / 1000)}`).join('\n') + `\nfile '${frames[frames.length - 1][0]}'\n`);
    const a = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${TMP}/list.txt`], mix = [];
    au.forEach((x, i) => { fs.writeFileSync(`${TMP}/a${i}.webm`, Buffer.from(x.data, 'base64')); const d = at0 - x.at; a.push(...(d > 0 ? ['-ss', String(d / 1000)] : []), '-i', `${TMP}/a${i}.webm`); mix.push(`[${i + 1}:a]aresample=44100:async=1,adelay=${Math.max(0, -d)}:all=1[s${i}]`); });
    if (au.length) a.push('-filter_complex', `${mix.join(';')};${au.map((_, i) => `[s${i}]`).join('')}amix=inputs=${au.length}:normalize=0,alimiter=limit=0.95[a]`, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k');
    execFileSync('ffmpeg', [...a, '-vf', `fps=30,scale=${W * DSF}:${H * DSF}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-preset', 'fast', '-t', String((end - at0) / 1000), '-movflags', '+faststart', FILM]);
    console.log(`${FILM} ${((end - at0) / 1000).toFixed(1)}秒 ${(fs.statSync(FILM).size / 1048576).toFixed(1)}MB コマ${frames.length} 音の口${snd}・録れた${au.length}`);
  }
  console.log(notes.join('\n')); console.log('エラー', t.errors); fs.rmSync(TMP, { recursive: true, force: true }); await t.close(); process.exit(t.errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
