// 扉の1回目のタップで、タイトルの曲が「本当に音として」出るかを確かめる(2026-12-26 社長「タイトルの音が最初は出なくてマーケットの視聴を押したらでた」)。
//
//   node tools/audio/title-first-tap-sound-check.js
//
// 曲がタップより先に読めていると、ゲームの中では「再生中」なのに無音のままだった。前からある title-bgm-check は「再生中」の印を見ていて通っていた。
// ここでは出口を流れる波の大きさ(__mhAudioDiagnose().level)を測る。
//   ・曲がタップより先に届いた時 / 後に届いた時 / 開き直した2回目
//   ・iPhone のまね: 指を離した時だけ音の鍵が開く・ボタンでない所を押した時は click が来ない・鍵が開くまで resume() は返事をしない
//     (本物の iPhone で測った物ではなく、いちばん厳しい場合のまね)
//   ・長く押した時も鳴る / 音を切っている人は鳴らない / 同じ曲が二重に鳴らない
//   ・頭の無音を飛ばす曲(ホーム・イベント・レイド戦などの曲も、鳴らす口は同じ playBGM)を続けて2回頼んでも、必ず鳴る
//   ・通信が切れていて曲が取れなくても、つながり直せば、触らなくても鳴り始める
//   ・別のアプリへ切り替えて戻る・ほかの曲に替えてから戻す、のあとも鳴る(社長の端末では、どちらも無音から直った操作)
//   ・曲を取り損ねた後に試聴を押しても、場面の曲と試聴が重ならない
//   ・音量0のまま試聴を押しても、音量を戻せば場面の曲が鳴る / 取り損ねた後のジングルも、取り直しに消されない
//     取り損ねた形は2つ見る(2026-12-27): 公開物に残す曲(MH_ASSET_SOURCE.stay)は、無音のまま間をあけて取り直す /
//     公開物から外した曲は、HOME の曲が代わりに鳴る。どちらも、試聴やジングルの後は、頼んだ曲そのものへ戻る
//   ・音をずっと取り上げられたままの時、1回のタップで出口を作り直すのは1回まで
//   ・画面を出したまま iOS に音を取り上げられた(interrupted)・時計だけ止まった後も、次の1回のタップで鳴る(マイクを使うアプリがある時など)
// 外へはつながない(ローカルのサーバーだけ)
require('../boot/first-tap').byHand(); // 1回目のタップを見る検査なので、自分で押す
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${!ok ? ' — ' + JSON.stringify(detail) : ''}`); };

// lock … iPhone の音の鍵のまね。どちらでも、長い音(曲の区切り)が同時にいくつ鳴っているかを数える
const RIG = (lock) => {
  const taken = new WeakMap(); // 出口 → 'interrupted'(音を取り上げられた) / 数(その時刻で時計が止まった)
  window.__takeAudio = (how) => { const c = window.__mhAudioMainCtx(); taken.set(c, how === 'stall' ? c.currentTime : how); };
  const Orig = window.AudioContext, P = Orig.prototype;
  window.__started = [];
  const live = new Map(); // 音 → 鳴り始める時刻。先に予約しただけの次の区切りは、まだ鳴っていないので数えない
  window.__songSources = () => [...live].filter(([s, at]) => s.context.currentTime >= at).length;
  const SP = AudioBufferSourceNode.prototype, start = AudioScheduledSourceNode.prototype.start, stop = AudioScheduledSourceNode.prototype.stop, bufStart = SP.start;
  SP.start = function (...a) { if (this.context instanceof Orig && this.buffer && this.buffer.duration > 5) { const d = this.buffer.getChannelData(0); let n = 0; for (let i = 0; i < d.length; i += 97) n += Math.abs(d[i]); window.__started.push(n.toFixed(2)); /* 鳴らした音の中身の目印 */ live.set(this, Number(a[0]) || 0); this.addEventListener('ended', () => live.delete(this)); } return (bufStart || start).apply(this, a); };
  SP.stop = function (...a) { if (!a.length || a[0] <= this.context.currentTime) live.delete(this); return stop.apply(this, a); };
  // 曲の頭を解き終わったか(押せばすぐ鳴る所まで用意できたか)を見る。0.6秒のあいだ、解いている物が無ければ済み
  const decode = BaseAudioContext.prototype.decodeAudioData; let busy = 0, done = 0, quietAt = 0;
  BaseAudioContext.prototype.decodeAudioData = function (...a) {
    busy++; const p = decode.apply(this, a), end = () => { busy--; done++; quietAt = performance.now(); }; p.then(end, end); return p;
  };
  window.__songPrimed = () => done >= 3 && !busy && performance.now() - quietAt > 600; // 曲の頭・置き場所を測る短い所・曲の終わり の3つ
  let vis = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => vis });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => vis === 'hidden' });
  window.__setVis = (v) => { vis = v; document.dispatchEvent(new Event('visibilitychange')); };
  window.__heard = async (ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { const d = window.__mhAudioDiagnose(); if (d.level > 0.002 && d.ctxState === 'running') return Math.round(performance.now() - t0); await new Promise((r) => setTimeout(r, 50)); } return null; };
  window.__twice = async (key, primed) => { // 同じ曲を続けて2回頼み、聞こえるまで(最長6秒)待つ
    Audio_.stopBGM(); if (primed) await Audio_.primeBGM(key);
    await new Promise((r) => setTimeout(r, 1500)); // 先に解いた頭は、解け終わるまで待つ
    Audio_.playBGM(key); Audio_.playBGM(key);
    let level = 0, most = 0; const t0 = performance.now();
    while (performance.now() - t0 < 6000 && level <= 0.002) { await new Promise((r) => setTimeout(r, 50)); level = Math.max(level, window.__mhAudioDiagnose().level || 0); most = Math.max(most, window.__songSources()); }
    return { key, primed, level, most };
  };
  const find = (k) => { for (let o = P; o; o = Object.getPrototypeOf(o)) { const d = Object.getOwnPropertyDescriptor(o, k); if (d) return d; } return null; };
  const state = find('state'), resume = find('resume').value, suspend = find('suspend').value;
  const clock = find('currentTime');
  Object.defineProperty(P, 'currentTime', { configurable: true, get() { const t = taken.get(this); return typeof t === 'number' ? t : clock.get.call(this); } });
  const open = new WeakSet(), waiting = new WeakMap();
  const allowed = () => {
    const e = window.event; if (!e || !/^(pointerup|touchend|click|keydown)$/.test(e.type)) return false;
    return e.type !== 'click' || !!(e.target.closest && e.target.closest('button,a,input,label'));
  };
  window.AudioContext = function (...a) { const c = new Orig(...a); if (!lock || allowed()) open.add(c); else suspend.call(c); return c; };
  window.AudioContext.prototype = P;
  Object.defineProperty(P, 'state', { configurable: true, get() { const s = state.get.call(this); if (s !== 'closed' && (window.__allTaken || taken.get(this) === 'interrupted')) return 'interrupted'; return s === 'closed' || !lock || open.has(this) ? s : 'suspended'; } });
  P.resume = function () {
    if (window.__allTaken || taken.get(this) === 'interrupted') return new Promise(() => {}); // 取り上げられた出口は、返事をしない
    if (!lock || open.has(this)) return resume.call(this);
    if (allowed()) { open.add(this); return resume.call(this).then(() => { (waiting.get(this) || []).forEach((f) => f()); waiting.delete(this); }); }
    return new Promise((r) => { waiting.set(this, [...(waiting.get(this) || []), r]); });
  };
};

(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });

  // slow … タイトルの曲が届くまでの遅れ(ミリ秒) / hold … 指を置いている長さ / word … 「画面をタップ」の字を押す(ふだんは絵の上) / again … 開き直してから見る
  const one = async (name, { lock = true, slow = 0, hold = 80, word = false, muted = false, again = false, then = null, cut = false } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    try {
      await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await ctx.addInitScript(quietBootSeed());
      await ctx.addInitScript(RIG, lock);
      await ctx.addInitScript((mute) => {
        const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
        put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
        for (const k of ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_volume_curve_migrated_v1']) put(k, true);
        put('mh_bgm_volume', 100); put('mh_se_volume', 0); if (mute) put('mh_audio_muted', true); // 曲だけを、はっきり測れる大きさで
      }, muted);
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
      if (slow) await page.route((u) => /\.mp3$/.test(u.pathname) && /heroes-horizon/.test(u.pathname), async (r) => { await new Promise((x) => setTimeout(x, slow)); r.continue().catch(() => {}); });
      let online = !cut; // cut … タイトルの曲だけ、つながらない所から始める
      if (cut) await page.route((u) => /heroes-horizon.*\.mp3$/.test(u.pathname), (r) => (online ? r.continue() : r.abort()).catch(() => {}));
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
      const ready = page.locator(muted ? '.bd-start' : '.bd-tap'); await ready.waitFor({ timeout: 60000 });
      if (again) { await page.reload({ waitUntil: 'commit' }); await ready.waitFor({ timeout: 60000 }); }
      if (!slow && !muted && !cut) await page.waitForFunction(() => window.__songPrimed(), null, { timeout: 30000 }); // 押せばすぐ鳴る所まで待つ(ここで無音になっていた)
      const cdp = await ctx.newCDPSession(page);
      let at = { x: 60, y: 120 };
      if (word) { const b = await page.locator('.bd-tap').boundingBox(); at = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
      await page.waitForTimeout(hold);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      if (cut) { await page.waitForTimeout(4000); check(`${name}: つながらない間は鳴らない(まねが効いている)`, await page.evaluate(() => !window.__mhAudioDiagnose().playing.length), 0); online = true; }
      // 音が出るまで待ち、出てからも少し見る(二重に鳴っていないか)
      const got = await page.evaluate(async ([limit, more]) => {
        const t0 = performance.now(); let heard = 0, level = 0, most = 0, last = null;
        while (performance.now() - t0 < limit && !(heard && performance.now() - heard > more)) {
          last = window.__mhAudioDiagnose(); level = Math.max(level, last.level || 0); most = Math.max(most, window.__songSources());
          if (!heard && last.level > 0.002 && last.ctxState === 'running') heard = performance.now();
          await new Promise((r) => setTimeout(r, 50));
        }
        return { ms: heard ? Math.round(heard - t0) : null, level, most, ctx: last.ctxState, src: last.playing.map((p) => p.src), rebuilds: last.rebuilds, want: window.__mhAudioExpectedSrc('title') };
      }, [muted ? 4000 : cut ? 12000 : slow + 5000, 3000]);
      if (muted) check(`${name}: 鳴らない`, got.ms === null && got.level === 0 && !got.src.length, got);
      else {
        check(`${name}: 1回のタップで、音が出る`, got.ms !== null && got.src.length === 1 && got.src[0] === got.want, got);
        check(`${name}: 二重に鳴らない・出口を作り直さない`, got.most === 1 && got.rebuilds === 0, got);
      }
      if (then) await then(name, page, async () => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await page.waitForTimeout(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); });
      check(`${name}: JS のエラーが無い`, !errs.length, errs.slice(0, 2));
    } catch (e) { check(`${name}: 最後まで進む`, false, String(e && e.message).split('\n')[0]); } finally { await ctx.close(); }
  };
  // 頭の無音を飛ばす曲を、全部2回ずつ頼む(頭を先に解いてある時・ない時)
  const twice = async (name, page) => {
    const got = await page.evaluate(async () => { const out = []; for (const key of Object.keys(BGM_HEAD_SKIP_SEC)) for (const primed of [true, false]) out.push(await window.__twice(key, primed)); return out; });
    check(`${name}: 頭の無音を飛ばす曲(${got.length / 2}曲)を続けて2回頼んでも、1つだけ鳴る`, got.length >= 2 && got.every((g) => g.level > 0.002 && g.most === 1), got.filter((g) => !(g.level > 0.002 && g.most === 1)));
  };
  // 鳴っている最中に音を止められて、次の1回のタップで戻るか
  const taken = (how, label) => async (name, page, tap) => {
    await page.evaluate((h) => { window.__takeAudio(h); window.__dead = window.__mhAudioMainCtx(); }, how); await page.waitForTimeout(1500);
    await tap();
    const ok = await page.waitForFunction(() => { if (window.__mhAudioMainCtx() === window.__dead) return false; /* 出口が替わるまで診断を呼ばない(呼ぶと、時計を比べる目印が置き直される) */ const d = window.__mhAudioDiagnose(); return d.ctxState === 'running' && d.level > 0.002; }, null, { timeout: 8000, polling: 50 }).then(() => true, () => false);
    check(`${name}: ${label}あと、次の1回のタップで曲が戻る`, ok, await page.evaluate(() => { const d = window.__mhAudioDiagnose(); return { ctx: d.ctxState, level: d.level, rebuilds: d.rebuilds, src: d.playing.map((p) => p.src) }; }));
  };
  const leave = async (name, page) => {
    const got = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), title = Audio_.currentBgmKey(), out = {};
      window.__setVis('hidden'); await wait(800); out.hidden = window.__mhAudioDiagnose().playing.length; window.__setVis('visible'); out.back = await window.__heard(6000);
      Audio_.playBGM('monster_hero_theme'); Audio_.playBGM('monster_hero_theme'); await wait(500); out.other = await window.__heard(6000); out.otherIs = Audio_.currentBgmKey() !== title;
      await Audio_.primeBGM(title); await wait(1500); Audio_.playBGM(title); Audio_.playBGM(title); await wait(300); out.again = await window.__heard(6000); out.src = window.__mhAudioDiagnose().playing.map((p) => p.src);
      return out;
    });
    check(`${name}: 隠すと止まり、戻ると鳴る`, got.hidden === 0 && got.back !== null, got);
    check(`${name}: ほかの曲に替えると鳴り、タイトルの曲へ戻しても鳴る`, got.other !== null && got.otherIs && got.again !== null && got.src.length === 1, got);
  };
  // 場面の曲を取り損ねた形を作る。公開物に残す曲なら無音、外した曲なら HOME の曲が代わりに鳴っているのが正しい
  // 返り値 … ok: その形になったか(先に読めている曲では、ならない) / sub: 代わりに鳴った曲の目印
  const miss = async (page, scene) => {
    const got = await page.evaluate(async (k) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), off = MH_ASSET_NET.alone(BGM_TRACK_BY_ID[k].src);
      let home = null; if (off) { Audio_.stopBGM(); window.__started.length = 0; Audio_.playBGM('original_home'); for (let i = 0; i < 100 && !window.__started.length; i++) await wait(100); home = window.__started[0] || null; }
      Audio_.stopBGM(); window.__started.length = 0; Audio_.playBGM(k); for (let i = 0; i < 200 && off && !window.__started.length; i++) await wait(100); await wait(500);
      return { off, home, sub: window.__started[0] || null, playing: window.__mhAudioDebug().playing.map((p) => p.kind).join(), key: Audio_.currentBgmKey() };
    }, scene);
    return { ...got, ok: got.key === scene && (got.off ? !!got.home && got.sub === got.home && got.playing === 'bgm' : got.sub === null && got.playing === '') };
  };
  // 場面の曲を取り損ねる → 試聴を押す(遅く届く)。byTap … 試聴を押したその指で、場面の曲の取り直しも始まる
  const overlap = async (name, page) => {
    for (const [scene, listen, byTap, off] of [['kaze_ga_soyogu', 'melo_battle_5', false, false], ['pandora_boss_remix', 'melo_battle_5_short', true, false], ['melo_winter_fall', 'melo_megalovania_sans', false, true], ['melo_kiss_mystery', 'melo_dullahan_clockwork', true, true]]) {
      const src = await page.evaluate((ks) => ks.map((k) => BGM_TRACK_BY_ID[k].src.split('/').pop()), [scene, listen]);
      let open = false; const is = (i) => (u) => decodeURIComponent(u.pathname).endsWith('/' + src[i]);
      await page.route(is(0), async (r) => { if (open) { await new Promise((x) => setTimeout(x, byTap ? 600 : 0)); r.continue().catch(() => {}); } else r.abort().catch(() => {}); });
      await page.route(is(1), async (r) => { await new Promise((x) => setTimeout(x, 3500)); r.continue().catch(() => {}); });
      const m = await miss(page, scene), missed = m.ok && m.off === off; open = true;
      const got = await page.evaluate(async ([k, tap, sub]) => {
        if (tap) document.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        Audio_.previewBGM(k); let most = 0, from = null; const t0 = performance.now(), kinds = new Set();
        // 混んだ台では、届いてから解き終わるまでが延びる。鳴り始めるまで(最長20秒)待ち、鳴り始めてから3秒、重ならないかを見る。待つ間も数える
        while (performance.now() - t0 < (from === null ? 20000 : Math.max(6500, from + 3000))) { if (from === null && window.__mhAudioDebug().playing.some((p) => p.kind === 'preview')) from = performance.now() - t0; most = Math.max(most, window.__songSources()); window.__mhAudioDebug().playing.forEach((p) => kinds.add(p.kind)); await new Promise((r) => setTimeout(r, 30)); }
        const last = window.__mhAudioDebug().playing[0] || {}; Audio_.stopPreview(); let back = null;
        // 頼んだ曲そのもの(代わりの HOME の曲ではない物)が鳴り始めるまで待つ。止めた直後の余韻は数えない。混んだ台では、読み直すのに6秒では足りない(2026-12-28)
        for (const t1 = performance.now(); performance.now() - t1 < 30000 && back === null;) { await new Promise((r) => setTimeout(r, 200)); if ((window.__mhAudioDebug().playing[0] || {}).kind === 'bgm' && window.__started[window.__started.length - 1] !== sub) back = await window.__heard(3000); }
        return { most, from: from === null ? null : Math.round(from), kinds: [...kinds], last: last.kind, back, backTo: Audio_.currentBgmKey(), now: (window.__mhAudioDebug().playing[0] || {}).key, sound: window.__started[window.__started.length - 1] };
      }, [listen, byTap, m.sub]);
      check(`${name}・${off ? '外した曲(HOME の曲が代わり)' : '残す曲(無音)'}: ${byTap ? '取り直しと同じ指で試聴を押しても' : '取り直しの時間が来ても'}、重ならず試聴が鳴る。止めると場面の曲へ戻る`, missed && !(off && got.sound === m.sub) && got.most === 1 && got.last === 'preview' && got.back !== null && got.backTo === scene && got.now === scene, { missed, ...m, ...got }); if (process.env.MH_SAY) console.log('試聴の鳴り始め', JSON.stringify(got));
    }
  };
  const quiet = async (name, page) => {
    const got = await page.evaluate(async () => {
      const key = Audio_.currentBgmKey(); Audio_.setBgmVolume(0); const ok = await Audio_.previewBGM('melo_battle_5');
      await new Promise((r) => setTimeout(r, 300)); Audio_.setBgmVolume(100); const ms = await window.__heard(6000), now = window.__mhAudioDebug().playing[0] || {};
      return { ok, ms, kind: now.kind, same: now.key === key };
    });
    check(`${name}: 音量0で試聴を押しても、音量を戻すと場面の曲が鳴る`, got.ok === false && got.ms !== null && got.kind === 'bgm' && got.same, got);
    // 場面の曲を取り損ねる → ジングルを読み込んでいる間に、取り直しの時間が来る
    await page.route((u) => /jingle-victory/.test(u.pathname), async (r) => { await new Promise((x) => setTimeout(x, 3500)); r.continue().catch(() => {}); });
    for (const [scene, off] of [['kaze_ga_soyogu', false], ['melo_winter_fall', true]]) {
      let open = false;
      const src = await page.evaluate((k) => BGM_TRACK_BY_ID[k].src.split('/').pop(), scene);
      await page.route((u) => decodeURIComponent(u.pathname).endsWith('/' + src), (r) => (open ? r.continue() : r.abort()).catch(() => {}));
      const m = await miss(page, scene); open = true;
      const j = await page.evaluate(async (sub) => {
        Audio_.playJingle('victory'); const order = []; const t0 = performance.now(); let most = 0;
        // 外した曲では、ジングルが届くまで代わりの曲が鳴っている。ジングルの後に、場面の曲そのもの(代わりの曲ではない物)が鳴るまで見る。混んだ台では16秒を超えるので、上限だけ長めに取る
        while (performance.now() - t0 < 60000 && !(order.includes('jingle') && order[order.length - 1] === 'bgm' && window.__started[window.__started.length - 1] !== sub)) { const p = window.__mhAudioDebug().playing; if (p[0] && order[order.length - 1] !== p[0].kind) order.push(p[0].kind); most = Math.max(most, window.__songSources()); await new Promise((r) => setTimeout(r, 40)); }
        return { order, most, sound: window.__started[window.__started.length - 1], key: Audio_.currentBgmKey() };
      }, m.sub);
      check(`${name}・${off ? '外した曲(HOME の曲が代わり)' : '残す曲(無音)'}: 取り損ねた後のジングルが鳴り、終わると場面の曲へ戻る`, m.ok && m.off === off && j.order.join() === (off ? 'bgm,jingle,bgm' : 'jingle,bgm') && j.most <= 1 && j.key === scene && !!j.sound && j.sound !== m.sub, { ...m, ...j });
      if (process.env.MH_SAY) console.log('ジングル', JSON.stringify({ ...m, ...j }));
    }
  };
  const allTaken = async (name, page, tap) => {
    const before = await page.evaluate(() => { window.__allTaken = true; return window.__mhAudioDiagnose().rebuilds; });
    await tap(); await page.waitForTimeout(1300);
    const n = await page.evaluate(() => window.__mhAudioDiagnose().rebuilds) - before;
    check(`${name}: 1回のタップで、作り直すのは1回`, n === 1, n);
    await page.evaluate(() => { window.__allTaken = false; }); await page.waitForTimeout(400); await tap();
    check(`${name}: 音が返れば、次の1回のタップで鳴る`, await page.evaluate(() => window.__heard(6000)) !== null, 0);
  };
  const jobs = [
    ['音量0の試聴・ジングル', { lock: false, then: quiet }],
    ['取り損ねた後の試聴', { lock: false, then: overlap }],
    ['切り替えて戻る・曲を替えて戻す', { then: leave }],
    ['音をずっと取り上げられたまま', { then: allTaken }],
    ['続けて2回頼む', { lock: false, then: twice }],
    ['iPhone のまね・音を取り上げられる', { then: taken('interrupted', '音を取り上げられた') }],
    ['音の時計が止まる', { lock: false, then: taken('stall', '時計だけ止まった') }],
    ['ふつうの端末・曲が先に届く', { lock: false }],
    ['iPhone のまね・曲が先に届く・絵の上を押す', {}],
    ['iPhone のまね・曲が先に届く・字の上を押す', { word: true }],
    ['iPhone のまね・曲があとから届く', { slow: 7000 }],
    ['iPhone のまね・長く押す', { hold: 1300 }],
    ['iPhone のまね・開き直した2回目', { again: true }],
    ['つながらない所から戻る', { cut: true }],
    ['音を切っている人', { muted: true }],
  ];
  // 3つずつ同時に進める(多すぎると端末の側が詰まって、鳴り始めを測れない)
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await one(...jobs.shift()); }));
  await browser.close(); server.close();
  console.log(bad ? `\n${bad} 件 NG` : '\nすべて OK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
