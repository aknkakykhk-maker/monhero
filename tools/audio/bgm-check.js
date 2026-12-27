require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// BGM(audio/のmp3)が実際に鳴っているかを、実ブラウザのWeb Audioそのもので確認する。
//
//   python3 tools/serve.py   でリポジトリのルートを配信した状態で
//   node tools/audio/bgm-check.js
//
// ★このツールは2026年8月に作り直した。
//   以前は document.querySelectorAll('audio') を見ていたが、BGMは2026年7月に
//   HTMLAudioElementをやめてfetch → decodeAudioData → AudioBufferSourceNode へ移行している
//   (iOSの消音スイッチを尊重するため。docs/KNOWN_ISSUES.md の KI-006)。
//   そのため <audio> は1つも存在せず、空配列に対する every() が素通りして
//   「7/13項目が成功」のように一部OKを返しながら、実際には何も観測していなかった。
//   いまは AudioContext / AudioBufferSourceNode を差し替えて、
//   「どのmp3がデコードされ、どれが鳴り始め、そのときAudioContextが動いていたか」を直接見る。
//
// Chromiumは --autoplay-policy=no-user-gesture-required を付けると自動再生を許可するので、
// タップを介さずに再生状態を観測できる。実機ではタップ後に鳴り始める。
const { chromium } = require('playwright');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const AUDIO_BASE = PAGE_URL.replace(/index\.html$/, 'audio/');
const ICHIKA = ['bgm-home-ichika.mp3', 'bgm-battle-ichika.mp3', 'bgm-boss-ichika.mp3', 'bgm-clear-ichika.mp3'];
const PANDORA = 'bgm-pandora-boss.mp3';
const MONSTER_HERO = 'bgm-monster-hero-theme.mp3';
const MONSTER_HERO_ALT = 'bgm-monster-hero-theme-alt.mp3';
// タイトル画面の初めの曲(2026-12-26 r1223-892 で -Another- から替えた)
// タイトルで流す時だけ軽い版(r1223-918)。試聴は元の音(TITLE_ORIGINAL)で鳴る
const TITLE_DEFAULT = 'bgm-heroes-horizon-title.mp3', TITLE_ORIGINAL = 'bgm-heroes-horizon.mp3';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail ? ' — ' + detail : ''}`); };

// ページの中でWeb Audioを差し替えて、鳴った/デコードした記録を残す。
// 本体のコードには一切触らず、ブラウザ側のAPIだけを包む
const INSTRUMENT = () => {
  const log = { decoded: [], decodeErrors: [], events: [], resumes: [] };
  window.__bgm = log;
  const urlByBytes = new Map();
  const urlByBuffer = new WeakMap();
  const origFetch = window.fetch;
  window.fetch = function (...args) {
    const url = String(args[0] && args[0].url ? args[0].url : args[0]);
    const p = origFetch.apply(this, args);
    // 2026-09-10: 音源のURLに ?v=<中身のハッシュ> が付くようになった
    // (差し替えても端末に古い音が残る問題を直したため)。ここで見たいのは
    // 「どのファイルが鳴ったか」なので、キーは落としてファイル名だけで突き合わせる。
    if (/\.mp3(\?|$)/.test(url)) {
      p.then((res) => { try { res.clone().arrayBuffer().then((b) => urlByBytes.set(b.byteLength, url.split('/').pop().split('?')[0])).catch(() => {}); } catch (e) {} }).catch(() => {});
    }
    return p;
  };
  const AC = window.AudioContext || window.webkitAudioContext;
  // 本体が作ったAudioContextの実物を掴んでおく(止める/再開させる検査で使う)
  const Wrapped = function () { const ctx = new AC(); window.__lastCtx = ctx; return ctx; };
  Wrapped.prototype = AC.prototype;
  window.AudioContext = Wrapped;
  const origDecode = AC.prototype.decodeAudioData;
  AC.prototype.decodeAudioData = function (data, ok, ng) {
    const bytes = data && data.byteLength;
    const hit = (buf) => {
      try {
        urlByBuffer.set(buf, urlByBytes.get(bytes) || ('bytes:' + bytes));
        log.decoded.push({ url: urlByBytes.get(bytes) || null, bytes, sec: +buf.duration.toFixed(1), sr: buf.sampleRate, ch: buf.numberOfChannels });
      } catch (e) {}
    };
    const miss = (err) => { log.decodeErrors.push({ url: urlByBytes.get(bytes) || null, bytes, err: String((err && err.message) || err) }); };
    return origDecode.call(this, data, (buf) => { hit(buf); if (ok) ok(buf); }, (err) => { miss(err); if (ng) ng(err); });
  };
  const origResume = AC.prototype.resume;
  AC.prototype.resume = function () { log.resumes.push({ before: this.state, at: Date.now() }); return origResume.apply(this, arguments); };
  const BSN = window.AudioBufferSourceNode.prototype;
  const bufDesc = Object.getOwnPropertyDescriptor(BSN, 'buffer');
  Object.defineProperty(BSN, 'buffer', {
    configurable: true, enumerable: bufDesc.enumerable, get: bufDesc.get,
    set(value) { try { this.__url = urlByBuffer.get(value) || null; } catch (e) {} return bufDesc.set.call(this, value); },
  });
  const origStart = BSN.start;
  BSN.start = function () {
    log.events.push({ t: 'start', url: this.__url || null, loop: !!this.loop, ctxState: this.context && this.context.state, at: Date.now() });
    return origStart.apply(this, arguments);
  };
  const origStop = BSN.stop;
  BSN.stop = function () {
    log.events.push({ t: 'stop', url: this.__url || null, at: Date.now() });
    return origStop.apply(this, arguments);
  };
};

// ダイアログの「×」で閉じる(BGMアレンジ画面に「閉じる」という文字のボタンは無い)
//   新しい見た目(石の画面・data-bgm-studio)では、左上の「戻る」を、画面が閉じるまで押す(曲えらび → 場面の一覧 → 閉じる)
const closeDialog = async (page) => {
  for (let i = 0; i < 3 && await page.locator('[data-bgm-studio]').count(); i++) {
    await page.evaluate(() => { const e = [...document.querySelectorAll('[data-bgm-studio]')].pop(); const b = e && e.querySelector('button[aria-label^="戻る"],button[aria-label="場面へ戻る"]'); if (b) b.click(); });
    await page.waitForTimeout(300);
    if (!(await page.locator('[data-bgm-studio]').count())) return true;
  }
  return closeOldDialog(page);
};
const closeOldDialog = (page) => page.evaluate(() => {
  // 閉じるは見出しの中、または窓の下の固い帯(data-bgm-close-band・2026-11-23 API 総点検③ settings-bgm で見出しから移した)
  const dialog = [...document.querySelectorAll('.mh-title-dialog')].pop();
  const head = [...document.querySelectorAll('.mh-dialog-head')].pop();
  const b = (head && head.querySelector('button')) || (dialog && dialog.querySelector('[data-bgm-close-band] button, button.mh-dialog-close'));
  if (b) b.click();
  return !!b;
});
const clickByText = (page, text) => page.evaluate((t) => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(t));
  if (b) b.click();
  return !!b;
}, text);

(async () => {
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  if (process.env.DEBUG_BGM) page.on('console', (msg) => { if (msg.text().startsWith('[DBG]')) console.log(msg.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('mh_breeder_name', JSON.stringify('テスト'));
    localStorage.setItem('mh_se_volume', JSON.stringify(50));
    localStorage.setItem('mh_bgm_volume', JSON.stringify(50));
  });
  // メモリの少ない台(deviceMemory が4以下)では、ゲームは短めの曲も区切って鳴らす。区切ると音源にファイル名が付かず、ここの見分け方では全部赤になる(2026-12-27)。
  // 回す台で結果が変わらないように、丸ごと鳴らす側に決めておく。区切る側は long-song-chunk-check.js が、弱い端末のまねをして見る
  await page.addInitScript(() => { Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
  await page.addInitScript(INSTRUMENT);

  // 音声ファイルが実際に配信されているか(オリジナル・いちかの両方)
  for (const f of ['bgm-title-theme.mp3', MONSTER_HERO, MONSTER_HERO_ALT, TITLE_DEFAULT, TITLE_ORIGINAL, 'bgm-title.mp3', 'bgm-battle.mp3', ...ICHIKA, PANDORA]) {
    const res = await page.request.head(AUDIO_BASE + f).catch(() => null);
    check(`audio/${f} が配信されている`, !!res && res.ok(), res ? `HTTP ${res.status()}` : '取得できず');
  }

  await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.getElementById('root') && document.getElementById('root').children.length > 0, { timeout: 60000 });
  await page.waitForFunction(() => !!document.body && document.body.innerText.includes('TAP TO START'), { timeout: 30000 }).catch(() => {});
  const startBtn = page.getByRole('button', { name: 'TAP TO START' });
  // 起動の扉(21-boot-door.jsx)の形: 始める前でも「設定」を開ける。まだ音が切れている時でも、試聴が鳴ること(2026-12-23「読み込めませんでした」になっていた)
  const door = await page.evaluate(() => typeof bootDoorOn === 'function' && bootDoorOn());
  // 扉の形では、1回目「画面をタップ」(first-tap.js が押す)でタイトルの曲が鳴り始める。設定を開く前の、ここまでの記録で確かめる
  let doorLog = null;
  if (door) {
    await page.waitForTimeout(2500); doorLog = await page.evaluate(() => JSON.parse(JSON.stringify(window.__bgm)));
    await page.locator('.bd-btn.is-set').click(); await page.waitForTimeout(600);
    await clickByText(page, 'BGMアレンジ'); await page.waitForTimeout(800);
    await page.locator('[data-bgm-scene="clear"]').click(); await page.locator('[data-bgm-track="ichika_home"]').click();
    const heard = await page.waitForSelector('[data-bgm-trial-state="play"]', { timeout: 10000 }).then(() => true, () => false);
    const rang = await page.evaluate((f) => window.__bgm.events.filter((e) => e.t === 'start' && e.url === f && e.ctxState === 'running').length, ICHIKA[0]);
    check('扉の画面で、始める前に開いた設定でも、試聴が鳴る', heard && rang === 1, `鳴り始め ${rang}回`);
    await closeDialog(page); await page.waitForTimeout(500);
    for (let i = 0; i < 3 && await page.locator('.mh-title-dialog').count(); i++) { await closeOldDialog(page); await page.waitForTimeout(400); }
    await page.evaluate(() => { window.__bgm.events.length = 0; });
  }
  if (await startBtn.count()) await startBtn.click();
  await page.waitForTimeout(2500);

  const dump = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__bgm)));
  const started = (log, file) => log.events.filter((e) => e.t === 'start' && e.url === file);

  // --- ① タイトルの既定BGM(HEROES' HORIZON)が実際に鳴り始める ---
  let log = doorLog || await dump();
  // 50秒より長い場面の曲は、丸ごと解かず約20秒ずつ区切って鳴らす(14-audio.jsx の BGM_LONG_SEC・2026-12-06 r1206-023 追記1)。
  //   区切りの音源は解いた大きさが曲と違うのでファイル名が付かない。そのときは、鳴っている曲の口(__mhAudioDiagnose の playing)で曲を確かめる。
  //   区切って鳴らす曲の輪(終わり→頭)は区切りを予約してつなぐので、音源1つの loop には出ない(輪の継ぎ目は long-bgm-chunk-check.js が録って確かめる)
  const nowBgm = await page.evaluate(() => { try { return ((window.__mhAudioDiagnose && window.__mhAudioDiagnose().playing) || []).filter((p) => p.kind === 'bgm').map((p) => p.src); } catch (e) { return []; } });
  const chunked = started(log, TITLE_DEFAULT).length === 0 && nowBgm.includes(TITLE_DEFAULT);
  const title = chunked ? log.events.filter((e) => e.t === 'start' && /^bytes:/.test(String(e.url))) : started(log, TITLE_DEFAULT);
  check("タイトルで既定BGM(HEROES' HORIZON)が鳴り始める", title.length >= 1,
    (chunked ? '区切って鳴らしている・' : '') + (log.events.filter((e) => e.t === 'start').map((e) => e.url).join(',') || '再生開始なし'));
  check('AudioContextが動いた状態で鳴らしている', title.every((e) => e.ctxState === 'running'),
    title.map((e) => e.ctxState).join(',') || '—');
  check('BGMはループ再生になっている', title.length >= 1 && (chunked || title.every((e) => e.loop)), chunked ? '区切って鳴らす曲(輪は区切りの予約でつなぐ)' : '');
  check('HTMLAudioElementを1つも作っていない', (await page.evaluate(() => document.querySelectorAll('audio').length)) === 0);

  const toHome = async () => {
    // 初回はログインボーナス・助手えらびを通ってからHOMEへ着く。
    // HOMEに着いたら、それ以上は触らない(案内を開いて別の画面へ行ってしまわないように)
    for (let i = 0; i < 8; i++) {
      const done = await page.evaluate(() => {
        const all = [...document.querySelectorAll('button')];
        if (all.some((x) => /バトル/.test(x.textContent) && !/れんしゅう/.test(x.textContent))) return 'home';
        const b = all.find((x) => x.textContent.includes('この助手にする'))
          || all.find((x) => ['確認', '閉じる', 'OK'].includes(x.textContent.trim()));
        if (b) { b.click(); return 'clicked'; }
        return 'none';
      });
      await page.waitForTimeout(1500);
      if (done !== 'clicked') break;
    }
  };
  // 扉の形では、始めるとすぐ助手えらびか HOME へ着く(タイトルの画面を通らない)。タイトルの曲と設定は、HOME から「タイトルへ戻る」と出る扉の画面で見る
  if (door) {
    // はじめての人の案内(助手えらび)には設定が無いので、もう遊んでいる人として開き直す
    const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require('../boot/quiet-boot-seed');
    await page.addInitScript(() => { for (const [k, v] of [['mh_onboarded', true], ['mh_breeder_icon', 'Mocchi'], ['mh_tutorial_seen_v1', true], ['mh_battle_tutorial_seen_v1', true]]) if (localStorage.getItem(k) !== JSON.stringify(v)) localStorage.setItem(k, JSON.stringify(v)); });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(oneTimeNoticeSeed());
    await page.reload({ waitUntil: 'load' }); await startBtn.waitFor({ timeout: 30000 }); await page.waitForTimeout(500); await startBtn.click(); await page.waitForTimeout(3500);
    await toHome(); await page.waitForTimeout(1500);
    await clickByText(page, '設定'); await page.waitForTimeout(800); await clickByText(page, 'タイトルへ戻る'); await page.waitForTimeout(800);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /^(タイトルへ戻る|戻る|はい|OK)$/.test(x.textContent.trim())).pop(); if (b) b.click(); });
    await page.waitForSelector('.bd-btn.is-set', { timeout: 10000 }).catch(() => {}); await page.waitForTimeout(2000);
    const now = await page.evaluate(() => ((window.__mhAudioDiagnose && window.__mhAudioDiagnose().playing) || []).filter((p) => p.kind === 'bgm').map((p) => p.src));
    check('タイトルへ戻ると、扉の画面でタイトルの曲だけが鳴る', now.length === 1 && now[0] === TITLE_DEFAULT, now.join(','));
  }

  // --- ② いちか4曲とパンドラ専用曲のdecodeAudioDataが成功する ---
  //     BGMアレンジ画面を開き、5曲を順に試聴して本体の経路でデコードさせる
  const openArrangement = async () => {
    await clickByText(page, '設定');
    await page.waitForTimeout(600);
    const ok = await clickByText(page, 'BGMアレンジ');
    await page.waitForTimeout(800);
    return ok;
  };
  check('タイトルからBGMアレンジ画面を開ける', await openArrangement());

  // 「ホーム」の欄をいちかへ切り替えて試聴する
  //   新しい見た目では、HOME の場面を開いて、棚の曲を押す(押した時に試し聴きも始まる)
  const selectTrack = async (trackId) => {
    if (!(await page.locator('[data-bgm-studio]').count())) return selectOld(trackId);
    if (!(await page.locator('[data-bgm-picker="home"]').count())) { await page.evaluate(() => document.querySelector('[data-bgm-scene="home"]')?.click()); await page.waitForSelector('[data-bgm-picker="home"]', { timeout: 5000 }); }
    return page.evaluate((id) => { const b = document.querySelector(`[data-bgm-track="${id}"]`); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); return !!b; }, trackId);
  };
  const selectOld = async (trackId) => page.evaluate((id) => {
    const sel = document.querySelector('select');
    if (!sel) return false;
    sel.value = id;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return sel.value === id;
  }, trackId);
  // 試聴を始める(on = true)・止める(false)。もうその状態なら押さない
  const preview = async (on) => page.evaluate((want) => {
    const b = document.querySelector('[data-bgm-trial]') || [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '試聴' || x.textContent.trim() === '停止');
    if (b && /停止|止める/.test(b.textContent) !== want) b.click();
    return b ? b.textContent.trim() : null;
  }, on);

  // decodeAudioDataはファイルの長さ・サイズに比例して時間がかかる(パンドラ曲は4:34・6MBで
  // 実測3秒前後)。固定の待ち時間だと長い曲だけ試聴イベントを取りこぼすため、
  // 実際に鳴り始める(またはタイムアウトする)まで短い間隔でポーリングする
  const previewOnce = async (trackId, file, maxWaitMs = 8000) => {
    const before = (await dump()).events.length;
    await selectTrack(trackId);
    await page.waitForTimeout(200);
    await preview(true);
    const deadline = Date.now() + maxWaitMs;
    let after = await dump();
    while (Date.now() < deadline) {
      after = await dump();
      const started = after.events.slice(before).some((e) => e.t === 'start' && e.url === file);
      if (started) break;
      await page.waitForTimeout(150);
    }
    return { file, newEvents: after.events.slice(before), log: after };
  };

  const previews = [];
  // タイトルの既定曲(melo_heroes_horizon)の試聴は、軽い版でなく元の音で鳴る。直後のセクション④(試聴を止めるとタイトルの曲へ戻る)と
  // 区別が付くよう、最後に試聴する曲にはしない
  for (const [trackId, file] of [['ichika_home', ICHIKA[0]], ['ichika_battle', ICHIKA[1]], ['ichika_boss', ICHIKA[2]], ['ichika_clear', ICHIKA[3]], ['monster_hero_theme', MONSTER_HERO], ['monster_hero_theme_alt', MONSTER_HERO_ALT], ['melo_heroes_horizon', TITLE_ORIGINAL], ['pandora_boss', PANDORA]]) {
    previews.push(await previewOnce(trackId, file));
    await preview(false); // 停止して次へ
    await page.waitForTimeout(700);
  }
  log = await dump();
  const decodedUrls = log.decoded.map((d) => d.url);
  for (const f of ICHIKA) {
    check(`いちか ${f} のdecodeAudioDataが成功する`, decodedUrls.includes(f),
      log.decodeErrors.filter((e) => e.url === f).map((e) => e.err).join(',') || (decodedUrls.includes(f) ? '' : 'デコード記録なし'));
  }
  check(`パンドラ ${PANDORA} のdecodeAudioDataが成功する`, decodedUrls.includes(PANDORA),
    log.decodeErrors.filter((e) => e.url === PANDORA).map((e) => e.err).join(',') || (decodedUrls.includes(PANDORA) ? '' : 'デコード記録なし'));
  check(`タイトル曲 ${MONSTER_HERO} のdecodeAudioDataが成功する`, decodedUrls.includes(MONSTER_HERO),
    log.decodeErrors.filter((e) => e.url === MONSTER_HERO).map((e) => e.err).join(',') || (decodedUrls.includes(MONSTER_HERO) ? '' : 'デコード記録なし'));
  check(`前のタイトル既定曲 ${MONSTER_HERO_ALT} のdecodeAudioDataが成功する`, decodedUrls.includes(MONSTER_HERO_ALT),
    log.decodeErrors.filter((e) => e.url === MONSTER_HERO_ALT).map((e) => e.err).join(',') || (decodedUrls.includes(MONSTER_HERO_ALT) ? '' : 'デコード記録なし'));
  check('デコードに失敗した曲が1つも無い', log.decodeErrors.length === 0,
    log.decodeErrors.map((e) => `${e.url}:${e.err}`).join(' / ') || 'エラーなし');

  // --- ③ BGMアレンジ画面からの試聴が実際に鳴る ---
  for (const p of previews) {
    const starts = p.newEvents.filter((e) => e.t === 'start' && e.url === p.file);
    check(`試聴で ${p.file} が鳴り始める`, starts.length >= 1,
      starts.length ? `AudioContext=${starts.map((e) => e.ctxState).join(',')}` : p.newEvents.map((e) => `${e.t}:${e.url}`).join(',') || '何も起きない');
    check(`試聴が動いているAudioContextで鳴る（無音にならない）`, starts.length >= 1 && starts.every((e) => e.ctxState === 'running'),
      starts.map((e) => e.ctxState).join(',') || '—');
  }

  // --- ④ 試聴を止めると元のBGMへ戻る ---
  const beforeBack = (await dump()).events.length;
  await selectTrack('ichika_home');
  await page.waitForTimeout(200);
  await preview(true);
  await page.waitForTimeout(2000);
  await preview(false); // 停止
  await page.waitForTimeout(2000);
  const back = (await dump()).events.slice(beforeBack);
  // 既定の曲は区切って鳴らすので、音源にファイル名が付かない(①と同じ)。試聴が止まった後に鳴り始めた音があり、いま鳴っている曲が既定の曲だけなことで見る
  const backNow = await page.evaluate(() => ((window.__mhAudioDiagnose && window.__mhAudioDiagnose().playing) || []).filter((p) => p.kind === 'bgm').map((p) => p.src));
  const trialStop = back.map((e) => e.t === 'stop' && e.url === ICHIKA[0]).lastIndexOf(true);
  check('試聴を止めると元のBGMへ戻る',
    back.some((e) => e.t === 'start' && e.url === ICHIKA[0]) && trialStop >= 0
    && back.slice(trialStop + 1).some((e) => e.t === 'start' && (e.url === TITLE_DEFAULT || /^bytes:/.test(String(e.url))))
    && backNow.length === 1 && backNow[0] === TITLE_DEFAULT,
    `いま鳴っている曲 ${backNow.join(',') || 'なし'} / ` + (back.map((e) => `${e.t}:${e.url}`).join(' → ') || '記録なし'));

  // --- ⑤ 何度試聴しても無音・二重再生にならない ---
  const beforeRepeat = (await dump()).events.length;
  for (let i = 0; i < 3; i++) {
    await preview(true); await page.waitForTimeout(1200);
    await preview(false); await page.waitForTimeout(900);
  }
  const rep = (await dump()).events.slice(beforeRepeat);
  const repStarts = rep.filter((e) => e.t === 'start' && e.url === ICHIKA[0]);
  const repStops = rep.filter((e) => e.t === 'stop');
  check('何度試聴しても毎回鳴り始める（無音にならない）', repStarts.length >= 3, `${repStarts.length}回`);
  check('試聴が二重に鳴らない（鳴らすたび前を止めている）', repStops.length >= repStarts.length - 1,
    `開始 ${repStarts.length}回 / 停止 ${repStops.length}回`);

  // --- ⑥ AudioContextが止められても再開できる ---
  check('BGMアレンジ画面を閉じられる', await closeDialog(page));
  await page.waitForTimeout(600);
  // 端末が省電力や音声フォーカスの奪い合いで止めた状態を、そのまま作る
  const suspended = await page.evaluate(async () => {
    // 本体の BGM の出口を止める。タップ音の出口(data/rhythm-mode.js)が後から作られると「最後の出口」が別物になり、CI でだけ落ちていた(2026-12-10)
    const ctx = (typeof window.__mhAudioMainCtx === 'function' && window.__mhAudioMainCtx()) || window.__lastCtx;
    if (!ctx) return 'context取得できず';
    await ctx.suspend();
    return ctx.state;
  }).catch(() => 'context取得できず');
  check('AudioContextを止めた状態を作れる', suspended === 'suspended', String(suspended));
  if (suspended === 'suspended') {
    const beforeResume = (await dump()).events.length;
    // 復帰にはユーザー操作が要る。画面のどこを押しても画面遷移してしまうので、
    // 画面の中身に影響しないキー入力で「操作した」状態を作る
    await page.keyboard.press('Shift');
    await page.waitForTimeout(2000);
    const state = await page.evaluate(() => { const c = (typeof window.__mhAudioMainCtx === 'function' && window.__mhAudioMainCtx()) || window.__lastCtx; return c && c.state; });
    const ev = (await dump()).events.slice(beforeResume);
    check('止まったあとタップすればAudioContextが再開する', state === 'running', String(state));
    // 止める前から鳴っていたソースは、再開すればそのまま鳴り続ける(onendedは起きない)。
    // 無音のまま終わらないこと＝「止められていない」か「鳴り直した」のどちらか
    check('再開後もBGMが鳴っている状態に戻る',
      state === 'running' && (ev.some((e) => e.t === 'start') || !ev.some((e) => e.t === 'stop')),
      ev.map((e) => `${e.t}:${e.url}`).join(',') || '停止も再開もなし(鳴り続けている)');
  }

  // --- ⑦ アレンジとして設定した曲が、その画面で実際に鳴る ---
  await openArrangement();
  await selectTrack('ichika_home'); // 先頭の欄は「ホーム」
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('[data-bgm-decide]:not([disabled])')?.click()); // 新しい見た目は「この曲にする」で決まる
  await page.waitForTimeout(300);
  await closeDialog(page);
  await page.waitForTimeout(800);
  const beforeScene = (await dump()).events.length;
  // タイトルを触るとゲームへ入る。ログインボーナスなどのダイアログは閉じて進む
  if (door) await page.getByRole('button', { name: 'TAP TO START' }).click(); else await page.mouse.click(195, 500);
  await page.waitForTimeout(3500);
  await toHome();
  await page.waitForTimeout(2500);
  const scene = (await dump()).events.slice(beforeScene).filter((e) => e.t === 'start');
  check('アレンジで選んだ曲がHOMEで実際に鳴る', scene.some((e) => e.url === ICHIKA[0]),
    scene.map((e) => e.url).join(',') || '再生開始なし');

  const ng = results.filter((r) => !r).length;
  console.log(`\n${results.length - ng}/${results.length} 項目が成功`);
  await browser.close();
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
