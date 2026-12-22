#!/usr/bin/env node
require('../shared-serve'); // :8899 が無ければ立てる
// モンヒロビートの結果の声(30-rhythm-result-voice.jsx・2026-12-22 社長)。
//   node tools/audio/rhythm-result-voice-check.js
//   ①もらった声が元のまま残っている・アレンジ48本と共通の音2本がそろう ②結果の段と助手に合った1本だけ・2本とも出る ③音量・OFF・消音に従う・頭が欠けない・大きさがそろう
//   ④1回だけ・止めたら止まる・間に合わなければ鳴らさない ⑤用意は段が決まってから1本だけ ⑥練習や鑑賞では鳴らさない・2か所だけから呼ぶ
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '../..'), AUDIO = path.join(ROOT, 'monster-hero/audio');
let ng = 0; const ok = (name, pass, detail = '') => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!pass) ng++; };
const WHO = ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'], TIER = ['fc', 'ae', 'am'];
const names = WHO.flatMap((w) => TIER.flatMap((t) => [1, 2].map((k) => `${w}_${t}_${k}.mp3`)));

// zip の中身(目次から読む)
const readZip = (buf) => {
  const out = new Map(); let end = buf.length - 22; while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  let at = buf.readUInt32LE(end + 16); const n = buf.readUInt16LE(end + 10);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), nl = buf.readUInt16LE(at + 28), el = buf.readUInt16LE(at + 30), cl = buf.readUInt16LE(at + 32), lo = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nl), from = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.subarray(from, from + size);
    if (!name.endsWith('/')) out.set(name.split('/').pop(), method ? zlib.inflateRawSync(raw) : raw);
    at += 46 + nl + el + cl;
  }
  return out;
};
const zip = readZip(fs.readFileSync(path.join(ROOT, 'tools/art-sources/beat-result-voices/monbee-result-voices.zip')));
ok('もらった声48本が、手を加えずに残っている(戻せる)', names.every((n) => zip.has(n)) && require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'tools/art-sources/beat-result-voices/monbee-result-voices.zip'))).digest('hex') === '13ce188b07595f46e5e0b6827d9f80fc2d7eb62bf7552ac201a53d4f6106c38c');
const shipped = fs.readdirSync(AUDIO).filter((f) => /^voice-/.test(f)), want = [...names.map((n) => `voice-result2-${n}`), 'voice-fx-ae.mp3', 'voice-fx-am.mp3'];
ok('ゲームに入る声は、アレンジした48本と共通の音2本だけ', shipped.length === want.length && want.every((f) => shipped.includes(f)), shipped.filter((f) => !want.includes(f)).slice(0, 3).join(' '));
{ const sum = (l) => l.reduce((a, b) => a + b, 0), now = sum(shipped.map((f) => fs.statSync(path.join(AUDIO, f)).size)), was = sum(names.map((n) => zip.get(n).length)); ok('重さは、もらった声の1.5倍まで', now <= was * 1.5, `${(now / 1048576).toFixed(2)}MB / 元 ${(was / 1048576).toFixed(2)}MB`); }

{ const files = JSON.parse(fs.readFileSync(path.join(ROOT, 'monster-hero/asset-manifest.json'), 'utf8')).files; ok('事前ダウンロードでは、モンヒロビートの組に入る', want.every((f) => files[`audio/${f}`] && files[`audio/${f}`].pack === 'beat')); }

const PLAY = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/30-rhythm-play.jsx'), 'utf8');
ok('練習・タイミング合わせ・鑑賞(lineAdjust)・試作曲・ターン制では鳴らさない', /const on=!tutorial&&!calibrating&&!debugPlay&&!\(dungeon&&dungeon\.quest&&dungeon\.quest\.turn\);/.test(PLAY) && PLAY.indexOf('tutorial=tutorial||!!lineAdjust||rankTrial;') < PLAY.indexOf('const on=!tutorial&&!calibrating'));
ok('鳴らすのはフルコンボの音と同じ2か所だけ(お祝いに入った時・お祝いが出ない設定で結果に入った時)', (PLAY.match(/resultVoiceRef\.current\.play\(/g) || []).length === 2
  && /playFullCombo\(rhythmCelebrateTierOf\(achievements\)\|\|'fc'\);\}catch\{\}resultVoiceRef\.current\.play\(rhythmCelebrateTierOf\(achievements\)\);\}/.test(PLAY)
  /* 曲の終わりの場面(finale。ふつうのクリア・失敗にも付く)は音だけが使う。声には称号だけを渡す(クリア・失敗の声は無い) */
  && /playFullCombo\(finale\|\|rhythmCelebrateTierOf\(view\.result\)\|\|'fc'\);\n {4}resultVoiceRef\.current\.play\(rhythmCelebrateTierOf\(view\.result\)\);/.test(PLAY) && !/resultVoiceRef\.current\.play\([^)]*finale/.test(PLAY));
ok('用意は、最後のノーツを取った時の1か所だけ(演奏の中では読まない)', (PLAY.match(/resultVoiceRef\.current\.prepare\(/g) || []).length === 1 && />=chart\.totalNotes\)\{run\.fullComboBandShown=true;\s*const ach=[^\n]*?;resultVoiceRef\.current\.prepare\(rhythmCelebrateTierOf\(ach\)\);/.test(PLAY));
ok('お祝い・結果を出たら止める', /useEffect\(\(\)=>voiceScene\?\(\)=>RHYTHM_RESULT_VOICE\.stop\(\):undefined,\[voiceScene\]\);/.test(PLAY) && /RHYTHM_RESULT_VOICE\.stopOnSkip\(\)/.test(PLAY) && /useEffect\(\(\)=>\(\)=>RHYTHM_RESULT_VOICE\.stop\(\),\[\]\);/.test(PLAY));

(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので、ここから先は確認できません'); process.exit(ng ? 1 : 0); }
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage(); const reqs = [];
  page.on('request', (r) => { if (/voice-result/.test(r.url())) reqs.push(r.url()); });
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, body: '{}' })); await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => typeof RHYTHM_RESULT_VOICE !== 'undefined' && typeof RHYTHM_NOTE_SE_RUNTIME !== 'undefined', null, { timeout: 90000 });
  ok('起動しただけでは1本も読まない', reqs.length === 0, `${reqs.length}本`);
  const r = await page.evaluate(async ([WHO, TIER]) => {
    const wait = (ms) => new Promise((f) => setTimeout(f, ms)), out = {};
    const put = (v) => localStorage.setItem('mh_rhythm_settings_v1', JSON.stringify(v)); put({ bgmVolume: 100 });
    // 鳴らし始めを数える(声は1本ずつ BufferSource)
    const S = AudioBufferSourceNode.prototype, start = S.start, stop = S.stop, on = []; S.start = function (t, off, ...a) { if (this.buffer && this.buffer.duration > 0.5) on.push({ t: performance.now(), off, node: this }); return start.call(this, t, off, ...a); };
    S.stop = function (t) { const e = on.find((x) => x.node === this); if (e) e.stopped = performance.now(); return stop.call(this, t); };
    const V = RHYTHM_RESULT_VOICE;
    // 48本の頭と大きさ
    const port = RHYTHM_NOTE_SE_RUNTIME.voicePort(), cut = [], loud = [];
    for (const w of WHO) for (const t of TIER) for (const k of [0, 1]) {
      const buf = await port.audio.decodeAudioData(await (await fetch(rhythmResultVoiceSrc(w, t, k))).arrayBuffer()), d = buf.getChannelData(0);
      let peak = 0; for (const x of d) peak = Math.max(peak, Math.abs(x)); 
      let first = 0; while (first < d.length && Math.abs(d[first]) < peak * 0.05) first++; if (first / buf.sampleRate > 0.15 || Math.abs(d[0]) > peak * 0.05) cut.push(`${w}_${t}_${k + 1} ${Math.round(first / buf.sampleRate * 1000)}ms`);
      // 大きさはラウドネスと同じ重み(低い所を切り、高い所を 4dB 上げる)を付けてから測る
      const oc = new OfflineAudioContext(1, buf.length, buf.sampleRate), src = oc.createBufferSource(), hs = oc.createBiquadFilter(), hp = oc.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 1500; hs.gain.value = 4; hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = -6;
      src.buffer = buf; src.connect(hs); hs.connect(hp); hp.connect(oc.destination); start.call(src); const w2 = (await oc.startRendering()).getChannelData(0);
      const e = []; for (let i = 0; i + 4800 < w2.length; i += 1200) { let s = 0; for (let j = 0; j < 4800; j++) s += w2[i + j] * w2[i + j]; e.push(s / 4800); } const top = Math.max(...e), v = e.filter((x) => x > top / 100);
      loud.push([`${w}_${t}_${k + 1}`, 10 * Math.log10(v.reduce((a, x) => a + x, 0) / v.length), peak]);
    }
    out.cut = cut; out.loud = loud;
    // 段と助手・2本とも出る
    const tried = []; for (const w of WHO) for (const t of TIER) { const seen = new Set(); for (const x of [0.1, 0.9]) { V.stop(0); const one = V.prepare(t, w, [], () => x); seen.add(one.index); tried.push(one.who === w && one.tier === t); } tried.push(seen.size === 2); }
    out.pick = tried.every(Boolean); V.stop(0);
    V.prepare('am', 'mua', []); out.swap = V.prepare('am', 'dra', []).who === 'dra'; V.stop(0);
    out.solo = rhythmResultVoiceCalled(false).length === 0 && Array.isArray(rhythmResultVoiceCalled(true));
    out.called = V.prepare('fc', 'mua', ['kiki'], () => 0).who; V.stop(0); out.none = V.prepare('fc', 'だれか', []); out.noneTier = V.prepare(null, 'mua', []);
    // 用意 → 段が替わったら取り直す → 鳴らす(0.3秒後に1回)
    on.length = 0; const a = V.prepare('am', 'mua', []); out.same = V.prepare('am', 'mua', []) === a; await a.promise; while (!a.fx) await wait(10); const t0 = performance.now(), played = await V.play('am', 'mua', []);
    out.play = { n: on.length, at: Math.round(on[0].t - t0), who: played.who, tier: played.tier, gap: Math.round(on[on.length - 1].t - on[0].t) };
    await wait(200); V.stop(); out.stopped = on.every((x) => x.stopped) && !V._state().live;
    // 待っているあいだに止めたら鳴らない
    on.length = 0; const p = V.play('fc', 'dra', []); await wait(60); V.stop(); await p; await wait(400); out.cancel = on.length;
    // お祝いを押して飛ばしたら止まる・ほかの所を押しても止まらない
    on.length = 0; const box = document.createElement('div'); box.setAttribute('data-rhythm-celebrate', ''); document.body.appendChild(box); const off = V.stopOnSkip();
    await V.play('am', 'kiki', []); document.body.click(); await wait(50); const alive = V._state().live; box.click(); await wait(20); out.skip = alive && !V._state().live; off(); box.remove();
    // 音量・OFF・消音
    const lv = () => RHYTHM_NOTE_SE_RUNTIME.voicePort().level; const level = {}; for (const v of [50, 100, 150]) { put({ bgmVolume: v }); level[v] = lv(); } out.level = level;
    const silent = []; for (const [n, v] of [['音量0', { bgmVolume: 0 }]]) { put(v); on.length = 0; silent.push([n, await V.play('fc', 'mua', []), on.length]); }
    put({ noteSeEnabled: false, noteSeVolume: 0, bgmVolume: 100 }); on.length = 0; const tapOff = await V.play('fc', 'mua', []); out.tapOff = !!tapOff && on.length === 1; V.stop(0); localStorage.removeItem('mh_rhythm_settings_v1'); level.none = lv(); put({ bgmVolume: 100 }); window.__mhAudioEnabled = false; on.length = 0; silent.push(['消音', await V.play('fc', 'mua', []), on.length]); window.__mhAudioEnabled = true; out.silent = silent;
    // 読み込みが間に合わない・失敗
    const f = window.fetch; window.fetch = (u, ...a) => (/voice-result/.test(String(u)) ? new Promise((r) => setTimeout(() => r(f(u, ...a)), 3000)) : f(u, ...a)); on.length = 0; const s0 = performance.now(); const late = await V.play('fc', 'atsu', []); out.late = [late, on.length, Math.round(performance.now() - s0)];
    window.fetch = (u, ...a) => (/voice-result/.test(String(u)) ? Promise.reject(new Error('x')) : f(u, ...a)); V.stop(0); out.fail = [await V.play('fc', 'atsu', []), on.length]; window.fetch = f; await wait(3200); out.lateAfter = on.length;
    return out;
  }, [WHO, TIER]);
  ok('声の頭が欠けない・無音で待たせない(48本)', r.cut.length === 0, r.cut.slice(0, 5).join(' ・ '));
  { const l = r.loud.map((x) => x[1]), lo = Math.min(...l), hi = Math.max(...l); ok('48本の大きさがそろっている(話しているあいだの平均の差が 3.5dB 以内)', hi - lo <= 3.5, `${lo.toFixed(1)}〜${hi.toFixed(1)}dB`); }
  ok('標準の音量で割れない(山 0.9 以下)', r.loud.every((x) => x[2] <= 0.9), `最大 ${Math.max(...r.loud.map((x) => x[2])).toFixed(2)}`);
  ok('助手と段に合った声を選び、2本とも出る(8人×3段)', r.pick);
  ok('用意したあとに助手が替わったら、新しい助手の声に取り直す', r.swap);
  ok('ひとりの時は、呼んだ助手を見ない', r.solo);
  ok('マルチで呼んだ助手がいれば、その助手の声', r.called === 'kiki', r.called);
  ok('声の無い助手・段が無い時は何もしない', r.none === null && r.noneTier === null);
  ok('用意した声を0.5秒後(ALL MARVELOUS)に1回だけ、きらきらと歓声を同時に重ねて鳴らす', r.same && r.play.n === 2 && r.play.gap < 5 && r.play.at >= 490 && r.play.at < 620 && r.play.who === 'mua' && r.play.tier === 'am', JSON.stringify(r.play));
  ok('止めたら止まる・待っているあいだに止めたら鳴らない', r.stopped && r.cancel === 0);
  ok('お祝いを押して飛ばした時だけ止まる', r.skip);
  ok('BGM音量に従う(100 が標準の 1・保存が無い人も 1)', Math.abs(r.level[50] - 0.5) < 1e-6 && r.level[100] === 1 && r.level[150] === 1.5 && r.level.none === 1, JSON.stringify(r.level));
  ok('タップ音を切っていても鳴る', r.tapOff);
  ok('BGM音量0・消音では鳴らさない', r.silent.every(([, v, n]) => v === null && n === 0), JSON.stringify(r.silent));
  ok('読み込みが間に合わない・失敗した時は、鳴らさずに進む(あとから鳴り出さない)', r.late[0] === null && r.late[1] === 0 && r.late[2] < 1300 && r.fail[0] === null && r.fail[1] === 0 && r.lateAfter === 0, JSON.stringify([r.late, r.fail, r.lateAfter]));
  await b.close(); console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG:', e.stack); process.exit(1); });
