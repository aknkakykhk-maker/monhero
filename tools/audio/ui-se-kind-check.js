#!/usr/bin/env node
require('../shared-serve'); // :8899 が無ければ立てる
// ボタンと画面の音(2026-12-22 社長「11種類で入れる」)。本物のゲームを開いて確かめる。
//   ①押したボタンの種類を見分ける(uiSeKindOf)②11本が先に広がっている ③速く続けて押しても、鳴っているのは1つだけ
//   ④押してから鳴り始めるまでが短い(Tone の先読み 0.1秒を待たない)⑤消音・効果音0 で鳴らない ⑥窓が開いた時は続けて「窓が開く」音
//   ⑦モンヒロビートの演奏の中と事件簿の中は今までどおり ⑧動かして指を離した時は「押せない」音を鳴らさない
'use strict';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
    put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_masu_migrated', true); put('mh_clears_Beginner', 1);
    window.__mhSupabaseStubbed = true;
  });
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto('http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), undefined, { timeout: 90000 });
  // 起動画面のボタンは、押した瞬間(pointerdown)に「押せない」印が付く。続く click でその印を見て「押せない」音を鳴らしていた(2026-12-23)。本物の指の動きで1回押し、ボタンの音が鳴らないことを見る(起動の音は unlock が自分で鳴らす)
  await page.evaluate(() => { window.__boot = []; const o = Audio_.uiTap; Audio_.uiTap = (...a) => { window.__boot.push(a[0]); return o(...a); }; window.__bootBack = () => { Audio_.uiTap = o; }; });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ delay: 70 });
  await page.waitForTimeout(400);
  check('起動画面の TAP TO START を1回押しても、「押せない」音が鳴らない', !(await page.evaluate(() => { window.__bootBack(); return window.__boot; })).length, JSON.stringify(await page.evaluate(() => window.__boot)));
  await page.waitForFunction(() => typeof Audio_ !== 'undefined' && Audio_.uiSeState && Audio_.uiSeState().ready === 11, undefined, { timeout: 60000 }).catch(() => {});
  check('11本の音が、起動のあとで先に広がっている', await page.evaluate(() => Audio_.uiSeState().ready) === 11, JSON.stringify(await page.evaluate(() => Audio_.uiSeState())));

  const CASES = [
    ['<button>閉じる</button>', 'back'], ['<div role="dialog"><button>閉じる</button></div>', 'close'], ['<div aria-modal="true"><button aria-label="閉じる">✕</button></div>', 'close'], ['<button>← 戻る</button>', 'back'], ['<button>HOMEへ戻る</button>', 'back'], ['<button>キャンセル</button>', 'back'],
    ['<button role="tab" aria-selected="false">素材</button>', 'tab'], ['<button aria-pressed="false">炎</button>', 'tab'], ['<button aria-pressed="false">自動 OFF</button>', 'on'], ['<button aria-pressed="true">自動 ON</button>', 'off'],
    ['<button role="switch" aria-checked="false">音</button>', 'on'], ['<button role="switch" aria-checked="true">音</button>', 'off'], ['<button aria-disabled="true">使う</button>', 'error'], ['<button disabled>使う</button>', 'error'],
    ['<button>決定</button>', 'decide'], ['<button>合体する</button>', 'decide'], ['<button>受け取る</button>', 'decide'], ['<button>交換する</button>', 'buy'], ['<button>購入する</button>', 'buy'], ['<button>バトル開始</button>', 'go'], ['<button>挑戦する</button>', 'go'],
    ['<button>モンスター図鑑</button>', 'tap'], ['<button>交換所</button>', 'tap'], ['<button>「戻る」を押すとHOMEへ帰ります</button>', 'tap'], ['<button data-ui-se="go">これで行く</button>', 'go'], ['<button><img alt=""></button>', 'tap'],
  ];
  const got = await page.evaluate((cs) => cs.map(([html]) => { const d = document.createElement('div'); d.innerHTML = html; document.body.appendChild(d); const k = uiSeKindOf(d.querySelector('button')); d.remove(); return k; }), CASES);
  const bad = CASES.map(([h, w], i) => [h, w, got[i]]).filter(([, w, g]) => w !== g);
  check(`ボタンの種類の見分け(${CASES.length}例)`, bad.length === 0, bad.map((x) => x.join(' / ')).join(' ・ '));

  // Tone.Player を包んで、同時に鳴っている数と、鳴り始めの予約を数える
  await page.evaluate(() => {
    window.__ui = { live: 0, starts: [], kinds: [], spans: [] };
    const tap = Audio_.uiTap, P = Tone.Player.prototype, start = P.start, dispose = P.dispose;
    P.start = function (t, ...r) { if (!this.__ui) { this.__ui = true; __ui.live++; __ui.starts.push(Number(t) - Tone.immediate()); this.__span = { from: Number(t), to: Number(t) + this.buffer.duration }; __ui.spans.push(this.__span); } return start.call(this, t, ...r); };
    // 音の時計で見た「鳴っている間」。画面が重くて片づけが遅れても、実際に重なって聞こえる長さは変わらない
    const stopAt = P.stop; P.stop = function (t, ...r) { if (this.__span) this.__span.to = Math.min(this.__span.to, t === undefined ? Tone.now() : Number(t)); return stopAt.call(this, t, ...r); };
    P.dispose = function () { if (this.__span) this.__span.to = Math.min(this.__span.to, Tone.immediate()); if (this.__ui) { this.__ui = false; __ui.live--; } return dispose.call(this); };
    Audio_.uiTap = (k) => { __ui.kinds.push(k); return tap(k); };
  });
  await page.evaluate(() => Audio_.setEnabled(true));
  const burst = await page.evaluate(async () => { __ui.spans.length = 0; for (let i = 0; i < 20; i++) { Audio_.uiTap(i % 2 ? 'tab' : 'go'); await new Promise((r) => setTimeout(r, 50)); } await new Promise((r) => setTimeout(r, 1200));
    // その音が鳴り始めた時に、まだ鳴っている前の音の数(max)と、重なる長さのいちばん大きい物(over・秒)
    const old = (s, i) => __ui.spans.slice(0, i).filter((q) => q.to > s.from + 0.001), max = 1 + Math.max(...__ui.spans.map((s, i) => old(s, i).length)), over = Math.max(0, ...__ui.spans.flatMap((s, i) => old(s, i).map((q) => q.to - s.from)));
    return { max, over: Math.round(over * 1000) / 1000, live: __ui.live, late: Math.max(...__ui.starts), n: __ui.starts.length }; });
  check('1秒に20回押しても、重なるのは前の音の消え際(0.02秒)だけ', burst.n >= 15 && burst.max <= 2 && burst.over <= 0.025, JSON.stringify(burst));
  check('鳴り終わったら全部手放す', burst.n > 0 && burst.live === 0, `残り ${burst.live}`);
  check('押したその場で鳴り始める(先に予約しない)', burst.n > 0 && burst.late < 0.02, `${(burst.late * 1000).toFixed(1)}ms`);
  const quiet = await page.evaluate(async () => { const n = () => __ui.starts.length; const a = n(); await Audio_.setEnabled(false); await Audio_.uiTap('tap'); const muted = n() - a; await Audio_.setEnabled(true); await new Promise((r) => setTimeout(r, 60)); await Audio_.uiTap('tap'); const back = n() - a; const v = Audio_.uiSeVolume(); return { muted, back, v }; });
  check('音を切っている時は鳴らさない・戻すと鳴る', quiet.muted === 0 && quiet.back === 1, JSON.stringify(quiet));

  // お知らせの音は1つだけ: 買えた・もらった・上がった音が鳴る時は、押したボタンの音を出さない(どのファイルでもよいので、今ある se-su-levelup を使う)
  const notice = (kind, wait, then) => page.evaluate(async ([k, w, t]) => { await new Promise((r) => setTimeout(r, 700)); const a = __ui.starts.length; void Audio_.uiTap(k); await new Promise((r) => setTimeout(r, w)); if (t) { await Audio_.fgPlaySeFile('audio/se-su-levelup.mp3'); void Audio_.uiTap('open'); } await new Promise((r) => setTimeout(r, 200)); return __ui.starts.length - a; }, [kind, wait, then]);
  await page.evaluate(() => Audio_.fgPlaySeFile('audio/se-su-levelup.mp3').then((h) => h && h.stop(0)));
  check('「買う」を押してすぐ買えた音が鳴る時は、買えた音の1つだけ(続く「窓が開く」も鳴らさない)', (await notice('buy', 20, true)) === 1);
  check('買えなかった時は、ボタンの音が鳴る', (await notice('buy', 20, false)) === 1);
  // 神殿の儀式の音は、別の口(playSeFile)から鳴る。そこでも同じ決まりが効くこと・裏の周回で鳴らさない時は、ボタンの音を消さないこと(2026-12-23)
  const rite = (quietBg) => page.evaluate(async (q) => { await new Promise((r) => setTimeout(r, 700)); Audio_.setBackgroundSeQuiet(q); const a = __ui.starts.length; void Audio_.uiTap('decide'); await new Promise((r) => setTimeout(r, 20)); const h = await Audio_.playSeFile('audio/se-rt-enh.mp3'); await new Promise((r) => setTimeout(r, 250)); const n = __ui.starts.length - a; if (h) h.stop(0); Audio_.setBackgroundSeQuiet(false); return { n, rite: !!h }; }, quietBg);
  await page.evaluate(() => Audio_.playSeFile('audio/se-rt-enh.mp3').then((h) => h && h.stop(0)));
  const riteOn = await rite(false), riteOff = await rite(true);
  check('「決定」を押して儀式の音が鳴る時は、儀式の音の1つだけ', riteOn.rite && riteOn.n === 1, JSON.stringify(riteOn));
  check('裏の周回で儀式の音を鳴らさない時は、ボタンの音が鳴る', !riteOff.rite && riteOff.n === 1, JSON.stringify(riteOff));
  check('ふつうのボタンは待たずに鳴る', (await page.evaluate(async () => { await new Promise((r) => setTimeout(r, 300)); const a = __ui.starts.length; await Audio_.uiTap('tap'); return __ui.starts.length - a; })) === 1);
  // 裏のバトルの音を消す画面(効果音の口が 0: モンヒロビート・裏の周回中の助手ライフ)。ゲームにある音のファイルを全部鳴らし、表にある音だけがボタンの口から出るのを見る
  const seFiles = require('fs').readdirSync(require('path').join(__dirname, '../../monster-hero/audio')).filter((f) => /^se-.*\.mp3$/.test(f)).map((f) => `audio/${f}`);
  const bus = await page.evaluate(async (files) => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), P = Tone.Player.prototype, con = P.connect; let to = null;
    P.connect = function (n, ...a) { to = n; return con.call(this, n, ...a); };
    const route = async (src, opts, play = Audio_.fgPlaySeFile) => { to = null; const h = await play(src, opts); if (h) h.stop(0); return to; };
    const list = Audio_.uiBusSeList(), here = files.filter((f) => list.includes(f));
    Audio_.setSeVolume(0); Audio_.setUiSeVolume(50); await wait(600);
    const front = await route(here[0]), back = await route(here[0], { back: true }), plain = await route(here[0], undefined, Audio_.playSeFile);
    const vol = { ui: front.gain.value, se: back.gain.value, plain: plain === back };
    const wrong = [];
    for (const f of files) { const n = await route(f); if (n !== (list.includes(f) ? front : back)) wrong.push(f); }
    Audio_.setUiSeVolume(0); await wait(600); const zero = front.gain.value;
    Audio_.setUiSeVolume(50); await Audio_.setEnabled(false); const muted = await route(here[0]); await Audio_.setEnabled(true);
    const area = document.createElement('div'); area.setAttribute('data-rhythm-play-area', ''); document.body.appendChild(area);
    const playing = await route(here[0]); area.remove(); const after = await route(here[0]);
    P.connect = con; return { n: files.length, here: here.length, vol, wrong, zero, muted: muted === null, playing: playing === null, after: after === front };
  }, seFiles);
  check('効果音の口が 0 の画面でも、表にある音は聞こえる', bus.here > 0 && bus.vol.ui > 0.01, JSON.stringify(bus.vol));
  check('裏のバトルの音の口は 0 のまま(back の印・playSeFile も同じ口)', bus.vol.se < 1e-4 && bus.vol.plain);
  check(`音のファイル${bus.n}本のうち、ボタンの口から鳴るのは表の音だけ`, bus.n > 0 && bus.wrong.length === 0, bus.wrong.slice(0, 6).join(' '));
  check('効果音の音量 0・消音・演奏の最中は、表の音も鳴らさない(演奏が終われば鳴る)', bus.zero < 1e-4 && bus.muted && bus.playing && bus.after, JSON.stringify([bus.zero, bus.muted, bus.playing, bus.after]));
  const delay = await page.evaluate(async () => { const P = Tone.Player.prototype, st = P.start, got = []; P.start = function (t, ...r) { got.push(Math.round(((t === undefined ? Tone.now() : Number(t)) - Tone.immediate()) * 1000)); return st.call(this, t, ...r); };
    for (const o of [{ now: true }, undefined]) { const h = await Audio_.fgPlaySeFile('audio/se-su-step.mp3', o); if (h) h.stop(0); } P.start = st; return got; });
  check('now を付けた音のファイルは今すぐ鳴る(付けない音は今までどおり 0.1秒あと)', delay.length === 2 && Math.abs(delay[0]) <= 5 && delay[1] >= 90 && delay[1] <= 110, `${delay.join('ms / ')}ms`);
  const click = (html, sel = 'button') => page.evaluate(async ([h, s]) => { await new Promise((r) => setTimeout(r, 120)); __ui.kinds = []; const d = document.createElement('div'); d.innerHTML = h; document.body.appendChild(d); const btn = d.querySelector(s);
    btn.addEventListener('click', () => { if (btn.dataset.opens) { const w = document.createElement('div'); w.setAttribute('role', 'dialog'); d.appendChild(w); } }); btn.click(); await new Promise((r) => setTimeout(r, 200)); d.remove(); return __ui.kinds; }, [html, sel]);
  check('ふつうのボタンは tap だけ', String(await click('<button>図鑑</button>')) === 'tap');
  check('押して窓が開いた時は、続けて open', String(await click('<button data-opens="1">くわしく</button>')) === 'tap,open');
  check('専用の音を鳴らすボタン(data-ui-se="none")は、共通の音を鳴らさない', (await click('<button data-ui-se="none" data-opens="1">出す</button>')).length === 0);
  check('モンヒロビートの演奏の中は鳴らさない', (await click('<div data-rhythm-play-area><button>x</button></div>')).length === 0);
  check('事件簿の中は、今までの低い音のまま(この口を通らない)', (await click('<div data-xmas-novel><button>次へ</button></div>')).length === 0);
  const off = async (dx) => page.evaluate(async (dx) => { await new Promise((r) => setTimeout(r, 80)); __ui.kinds = []; const btn = document.createElement('button'); btn.disabled = true; btn.textContent = '使う'; document.body.appendChild(btn);
    btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 50, clientY: 50 })); btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 50 + dx, clientY: 50 })); await new Promise((r) => setTimeout(r, 60)); btn.remove(); return __ui.kinds; }, dx);
  check('押せないボタンは error・なぞった時は鳴らさない', String(await off(0)) === 'error' && (await off(40)).length === 0);
  await b.close();
  console.log(failed ? `NG: ${failed}件` : 'OK: 全部');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
