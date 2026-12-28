#!/usr/bin/env node
// 事件簿の歌つきのED(79-xmas-novel-ed.jsx・monster-hero/novel-ed/)を、実ブラウザで確かめる。
//   ① G-21 の締めの札を閉じるとEDが始まり、曲と絵が進む(前の曲と環境音は止まる)。札を閉じる前に、絵・動画は1つも読まない
//   ② 飛ばす → OUT-G-1 に1回だけ進み、オート送りでも最初の行を飛ばさない。次の場面の曲が鳴る ③ 終わりまで流しても同じ
//   ④ 決め台詞の探偵が、道の印(f_A1)で替わる。結末だけの見返しでも、読んだ道の探偵になる ⑤ 途中で画面の向きを替えても、曲が止まらず枠に収まる
//   ⑥ 既読飛ばしでも流れる(飛ばしは切れる) ⑦ 事件簿の「曲」の音量に従う ⑧ 裏へ回ると止まり、戻って押すと続きから
//   ⑨ 素材が読めない時も「飛ばす」で先へ進める ⑩ ほかの結末では novel-ed/ を1つも読まない ⑪ 終わった後、書体・絵・動画が残らない ⑫ 「🔄 横」で回していても、立って出る ⑬ 画面が消えないようにする印は、終わり・飛ばす・途中でやめるのどれでも解ける ⑭ 低い画面でも、押す物が画面の中にあって押せる ⑮ 実行時エラーが無い
// 使い方: node tools/novel/xmas-novel-ed-browser-check.js [--only <番号の頭: play,end,replay,turn,close,sizes,other,fail>]   SHOT_DIR=<フォルダ> で止め絵を残す
'use strict';
// --only credits で、夜空の4章・字の余白・回転・見せ場に入る時の解放を確認する。
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const { passTitle } = require('../boot/pass-boot');
const ROOT = path.resolve(__dirname, '..', '..'), seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const SHOT_DIR = process.env.SHOT_DIR || '', only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
const box = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, box);
const S = box.S, sceneOf = (id) => S.scenes.find((s) => s.id === id);
const FILM = JSON.parse(fs.readFileSync(path.join(ROOT, 'monster-hero/novel-ed/timeline.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.otf': 'font/otf' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const size = fs.statSync(f).size, part = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), from = part ? Number(part[1]) : 0, to = part && part[2] ? Math.min(size - 1, Number(part[2])) : size - 1;
  res.writeHead(part ? 206 : 200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Content-Length': to - from + 1, ...(part ? { 'Content-Range': `bytes ${from}-${to}/${size}` } : {}) });
  fs.createReadStream(f, { start: from, end: to }).pipe(res); }); s.listen(0, () => r(s)); });
let bad = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) bad += 1; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const server = await serve(), url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  // 事件簿を cur の所から開く。reads … 開いてから novel-ed/ と曲を読んだ順
  const open = async (cur, { size = [390, 844], auto = 0, volume = null, block = false, more = {} } = {}) => {
    const page = await (await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, isMobile: true })).newPage();
    const errors = [], reads = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('request', (r) => { const m = /monster-hero\/(novel-ed\/[^?]+|audio\/bgm-kanon\.mp3)/.exec(r.url()); if (m) reads.push(m[1]); });
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (block) await page.route(/novel-ed\//, (route) => route.abort());
    const ends = S.scenes.filter((s) => s.ending).map((s) => s.ending.id);
    // 画面を消さない印(Wake Lock)の代わり。いま取っている数を数える
    await page.addInitScript(() => {
      window.__locks = { now: 0, made: 0 };
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { const l = new EventTarget(); let on = true; window.__locks.now += 1; window.__locks.made += 1; l.release = async () => { if (on) { on = false; window.__locks.now -= 1; l.dispatchEvent(new Event('release')); } }; window.__lock = l; return l; } } });
    });
    await page.addInitScript(({ save, volume: v }) => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      const put = (k, x) => localStorage.setItem(k, JSON.stringify(x));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_xmas_novel_v1', save); if (v) put('mh_xmas_novel_volume_v1', v);
    }, { save: { cur, auto, endings: ends, endAt: Object.fromEntries(ends.map((e) => [e, '2026-12-03T12:15:00.000Z'])), ...more }, volume });
    for (const k of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[k]());
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    // 曲の物を捕まえる(時刻を読む・先へ送る)。着いた行も順に控える
    await page.evaluate(() => {
      const made = Audio_.openFilmSong; Audio_.openFilmSong = (...a) => (window.__song = made(...a));
      window.__rows = [];
      new MutationObserver(() => { const el = document.querySelector('.mh-nv[data-xmas-novel="read"]'), r = el && el.getAttribute('data-row'); if (r && r !== window.__rows[window.__rows.length - 1]) window.__rows.push(r); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-row'] });
    });
    return { page, errors, reads, shot: async (n) => { if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${n}.png`) }); } } };
  };
  const row = (page) => page.evaluate(() => { const el = document.querySelector('.mh-nv[data-xmas-novel="read"]'); return el ? el.getAttribute('data-row') : ''; });
  const ui = (page) => page.evaluate(() => { const ed = document.querySelector('[data-xmas-novel-ed]'), host = ed && ed.querySelector('.mh-nv-ed-in > div'), root = host && host.shadowRoot, s = window.__song;
    const c = root && root.querySelector('canvas'), r = c && c.getBoundingClientRect(), veil = root && root.querySelector('.veil');
    return { on: !!ed, state: ed && ed.getAttribute('data-xmas-novel-ed'), t: s ? s.currentTime : -1, paused: s ? s.paused : true, veil: veil ? !veil.hidden : null, notice: veil ? veil.innerText : '', rect: r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null, bgm: Audio_.currentBgmKey(), kind: Audio_.novelOutLevels().ambient.kind }; });
  const until = async (page, fn, ms = 25000) => { const t0 = Date.now(); let v; do { v = await ui(page); if (fn(v)) return v; await wait(150); } while (Date.now() - t0 < ms); return v; };
  const playing = (page, from = 0.4) => until(page, (v) => v.on && !v.paused && !v.veil && v.t > from);
  const click = (page, sel) => page.evaluate((q) => { const b = document.querySelector('.mh-nv-ed-in > div').shadowRoot.querySelector(q); b.click(); }, sel);
  const seek = (page, t) => page.evaluate((v) => { window.__song.currentTime = v; }, t);
  const begin = (page) => page.evaluate(() => { openXmasNovel({ force: true, playerName: 'テスト', page: 'continue' }); });
  const toCard = async (page) => { await page.waitForSelector('[data-xmas-novel-end-close]', { timeout: 20000 }); };
  const closeCard = async (page) => { await wait(4300); await page.locator('.mh-nv-card').first().click({ position: { x: 20, y: 60 } }).catch(() => {}); };
  const G = sceneOf('END-G'), at = (n, f) => ({ scene: 'END-G', idx: G.rows.length + n, flags: { f_A1: f }, clues: [], ans: {}, panel: {} });
  const gone = (page) => page.evaluate(() => ({ ed: !!document.querySelector('[data-xmas-novel-ed]'), video: document.querySelectorAll('video').length, fonts: [...document.fonts].filter((f) => /Kanon/.test(f.family)).length, song: window.__song.readyState }));
  const locks = (page) => page.evaluate(() => window.__locks.now);
  const inside = (r, w, h) => !!r && r[0] >= -1 && r[1] >= -1 && r[2] <= w + 1 && r[3] <= h + 1 && (Math.abs(r[2] - r[0] - w) <= 2 || Math.abs(r[3] - r[1] - h) <= 2);
  const lead = (page) => page.evaluate(() => { let who = null; const P = KanonPicture.prototype, was = P.required; P.required = function (...a) { who = this.lead; return was.apply(this, a); }; return new Promise((r) => setTimeout(() => { P.required = was; r(who); }, 600)); });

  const cases = {
    credits: async () => {
      const o = await open(at(-1, 2), { size: [320, 568] }), { page } = o;
      await begin(page); await toCard(page); await closeCard(page); await playing(page);
      // 実際に画面を描いた時刻と、行の下書きだけを観測する。
      await page.evaluate(() => {
        const p = KanonPicture.prototype, draw = p.toolCredits;
        p.toolCredits = function (t) {
          draw.call(this, t);
          window.__edRoll = { t, picture: this };
        };
      });
      for (const [width, height, time, heading] of [[320, 568, 17, 'STORY'], [844, 390, 67, 'VISUAL'], [568, 320, 103, 'SOUND'], [390, 664, 104, 'SOUND'], [375, 667, 181, 'SAVE DATA'], [390, 844, 28, 'STORY']]) {
        await page.setViewportSize({ width, height });
        await seek(page, time);
        await page.waitForFunction((t) => window.__edRoll?.t >= t && window.__edRoll.picture.vertical === (innerHeight > innerWidth), time);
        const v = await playing(page, time + .3);
        const info = await page.evaluate(() => {
          const p = window.__edRoll.picture;
          const rows = [...p.toolStrips].filter(([r]) => r.tool), box = [];
          // 描いた字の左端と右端(縮小前の画素)。下書きは使い回す
          const kept = rows.every(([r, c]) => {
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, at = (p.vertical ? 195 : 422) + r.seam + c.offset - c.width / 5;
            let lo = 1e9, hi = -1;
            for (let y = 0; y < c.height; y += 1) for (let x = 0; x < c.width; x += 1) if (d[(y * c.width + x) * 4 + 3] > 200) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
            box.push(at + lo / 2.5, at + hi / 2.5);
            return p.blockStrip(r) === c && hi > lo;
          });
          const all = p.toolRows, mid = p.vertical ? 195 : 422, c = p.ctx, before = c.font; c.font = '700 ' + (p.vertical ? 14.4 : 14) + 'px KanonB, serif';
          const left = Math.min(...all.map((r) => mid + r.seam - 7 - c.measureText(r.role).width)), right = p.w - Math.max(...all.map((r) => mid + r.seam + 7 + c.measureText(r.tool).width)); c.font = before;
          return { heading: p.toolSection?.heading, count: rows.length, kept, ink: [Math.min(...box), p.w - Math.max(...box)].map(Math.round), room: [left, right].map(Math.round), w: p.w };
        });
        check(`${width}×${height} ${heading} の字と再利用`, inside(v.rect, width, height) && !v.paused && !v.veil && info.heading === heading && info.count >= 2 && info.kept, JSON.stringify(info));
        check(`${width}×${height} ${heading} が左右の端に寄らない(余白が両側ともある)`, Math.min(...info.ink, ...info.room) >= 14 && (info.w > 400 || Math.abs(info.room[0] - info.room[1]) <= 4), JSON.stringify(info));
        await o.shot(`credits-${width}-${height}-${heading}`);
      }
      await seek(page, 198);
      await page.waitForFunction(() => window.__edRoll.t >= 198);
      check('推理の場面に道具の行を残さない', await page.evaluate(() => !window.__edRoll.picture.toolSection && !window.__edRoll.picture.toolStrips.size));
      // 「Powered by」。時計の輪と光る点は、ロゴの前に消えている
      await seek(page, 233); await page.waitForFunction(() => window.__edRoll.t >= 233);
      check('ロゴの列が出て、後ろに時計の輪が無い', await page.evaluate(() => { const { t, picture: p } = window.__edRoll; return !!p.powered && t < 237 && !p.data.atmosphere.dials.some(([a, b]) => t > a && t < b); }));
      await o.shot('credits-powered');
      return o;
    },
    play: async () => {
      const o = await open(at(-2, 1), { auto: 1, volume: { v: 1, bgm: 50, se: 100, amb: 100, clock: 100 } }), { page } = o;
      await begin(page); await toCard(page);
      check('締めの札までは、EDの絵・動画を読まない', !o.reads.some((f) => /\.(webp|mp4|otf|json)$/.test(f)), o.reads.join(' '));
      await closeCard(page);
      const v = await playing(page);
      check('札を閉じるとEDが始まり、曲が進む', v.on && !v.paused && v.t > 0.4 && !v.veil, JSON.stringify(v));
      check('前の曲と環境音は止まっている', !v.bgm && v.kind === 'none', `${v.bgm} / ${v.kind}`);
      check('縦390の枠に収まる', inside(v.rect, 390, 844), String(v.rect));
      check('流れている間は、画面が消えないようにしている', (await locks(page)) === 1);
      check('決め台詞はあつ', (await lead(page)) === 'atsu');
      const lv = await page.evaluate(() => { const a = Audio_.novelOutLevels(); return [a.want.bgm, a.game100.bgm]; });
      check('曲の音量50の大きさ(50の4乗)で鳴らす', Math.abs(lv[0] / lv[1] - 0.0625) < 0.001, lv.join(' / '));
      // 遠征と裏クイックの3倍は、最後に触れてから3分で1倍へ戻る。流れている間は触っているのと同じ・止まっている間は数えない
      const idle = () => page.evaluate(() => { xmasNovelPresence.touchedAt = Date.now() - 200000; }), rest = () => page.evaluate(() => Date.now() - xmasNovelPresence.touchedAt);
      await idle(); await wait(11500); check('流れている間は、触らなくても「触れた」が進む', (await rest()) < 12000, `${await rest()}ms`);
      const a = (await ui(page)).t; await page.setViewportSize({ width: 844, height: 390 }); await wait(900); const b = await ui(page);
      check('途中で横にしても、曲が止まらず枠に収まる', b.t > a + 0.5 && !b.paused && inside(b.rect, 844, 390), `${a.toFixed(2)} → ${b.t.toFixed(2)} ${b.rect}`);
      await o.shot('play-landscape'); await page.setViewportSize({ width: 320, height: 568 }); await wait(700);
      check('320×568 でも枠に収まる', inside((await ui(page)).rect, 320, 568)); await o.shot('play-320');
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await wait(500);
      const h = await ui(page); await wait(700); const h2 = await ui(page);
      check('裏へ回ると止まる', h.paused && h.t === h2.t, `${h.t} ${h2.t}`);
      await idle(); await wait(11500); check('裏へ回っている間は、「触れた」が進まない', (await rest()) >= 200000, `${await rest()}ms`);
      await page.evaluate(() => window.__lock.release()); // 裏へ回ると、端末が外す
      await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await wait(500);
      check('戻ると、画面が消えないようにし直す(二重に取らない)', (await locks(page)) === 1);
      await idle(); await wait(11500); check('止めている間は、「触れた」が進まない', (await ui(page)).paused && (await rest()) >= 200000, `${await rest()}ms`);
      check('戻ると「続きから再生」が出る', /続きから再生/.test((await ui(page)).notice)); await click(page, '.action');
      const back = await playing(page, h.t + 0.3); check('押すと続きから鳴る', !back.paused && back.t > h.t && back.t < h.t + 8, `${h.t.toFixed(2)} → ${back.t.toFixed(2)}`);
      await wait(4000); check('オート送りが入っていても、EDの間は進まない', (await row(page)) === 'G-21' && (await ui(page)).on);
      await click(page, '.skip'); await wait(400);
      check('飛ばすと OUT-G-1 へ進む(最初の行で待つ)', (await row(page)) === 'OUT-G-1', (await page.evaluate(() => window.__rows)).join(' '));
      check('飛ばすと、画面が消えないようにする印が解ける', (await locks(page)) === 0);
      const g = await gone(page); check('終わった後、書体・動画・曲が残らない', !g.ed && !g.fonts && !g.video && g.song === 0, JSON.stringify(g));
      await wait(1500); check('次の場面の曲に替わる', (await ui(page)).bgm === 'close_to_your_heart_alt', (await ui(page)).bgm);
      check('OUT-G-1 には1回だけ着く', (await page.evaluate(() => window.__rows.filter((r) => r === 'OUT-G-1').length)) === 1);
      return o;
    },
    end: async () => {
      const o = await open(at(-1, 2), { size: [844, 390] }), { page } = o;
      await begin(page); await toCard(page); await closeCard(page);
      const v = await playing(page); check('横844の枠に収まる', inside(v.rect, 844, 390), String(v.rect));
      check('決め台詞はソラシド', (await lead(page)) === 'sorashido');
      for (const [t, n] of [[205.5, 'line'], [282, 'climax']]) { await seek(page, t); const s = await playing(page, t + 1.2); check(`${t}秒へ送っても、曲と絵が続く`, s.t > t + 1.2 && s.t < t + 9 && !s.veil, `${s.t.toFixed(2)} ${s.notice}`); await o.shot(`end-${n}`); }
      // 動画は送った先を読み直すので、コマが届くまで待ってから、曲とのずれを見る
      const film = () => page.evaluate((from) => { const m = document.querySelector('.mh-nv-ed-in > div').shadowRoot.querySelector('video'); return { d: m.currentTime - (window.__song.currentTime - from), p: m.paused, r: m.readyState }; }, FILM.climax.start);
      let mv = await film(); for (let i = 0; i < 40 && (mv.r < 2 || Math.abs(mv.d) >= 0.6); i += 1) { await wait(200); mv = await film(); }
      check('振り返りの動画が曲に合っている', Math.abs(mv.d) < 0.6 && mv.r >= 2, JSON.stringify(mv));
      await seek(page, 307.5); await until(page, (x) => !x.on, 20000); await wait(300);
      check('最後まで流れると OUT-G-1 へ進む', (await row(page)) === 'OUT-G-1', await row(page));
      check('最後まで流れると、印が解ける', (await locks(page)) === 0);
      const g = await gone(page); check('終わった後、書体・動画・曲が残らない(最後まで)', !g.ed && !g.fonts && !g.video && g.song === 0, JSON.stringify(g));
      const twice = o.reads.filter((f, i) => /title-|\.js$|\.mp3$|\.json$/.test(f) && o.reads.indexOf(f) !== i); check('題字・道具・曲を二重に読まない', !twice.length, twice.join(' '));
      return o;
    },
    replay: async () => {
      const snap = { scene: 'C9-1', idx: 0, flags: { f_A1: 2 }, clues: [], ans: {}, panel: {} };
      const rows = [...G.rows, ...sceneOf('OUT-G').rows].map((r) => r.k).filter(Boolean);
      const o = await open(null, { more: { snaps: { C9: snap }, read: rows } }), { page } = o;
      const keep = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /^mh_xmas_novel_/.test(k) && !/ghost_notice/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
      await page.evaluate(() => { openXmasNovel({ force: true, playerName: 'テスト', page: 'endings' }); }); await wait(1500);
      const was = await keep();
      await page.evaluate(() => { const find = (n) => { for (const k in n) if (k.startsWith('__reactFiber')) { let f = n[k]; while (f) { if (f.memoizedProps && typeof f.memoizedProps.onReplay === 'function') return f.memoizedProps.onReplay; f = f.return; } } }; for (const n of document.querySelectorAll('.mh-nv *')) { const fn = find(n); if (fn) { fn('END-G'); return; } } });
      await wait(800); check('結末だけの見返しが始まる', /^G-/.test(await row(page)), await row(page));
      await page.evaluate(() => { const b = [...document.querySelectorAll('.mh-nv button')].find((x) => /スキップ|早送り|既読/.test(`${x.getAttribute('aria-label') || ''}${x.innerText}`)); if (b) b.click(); });
      const v = await until(page, (x) => x.on && !x.paused && x.t > 0.4, 40000);
      check('既読飛ばしでも、G-21 のあとで流れる', v.on && v.t > 0.4 && (await row(page)) === 'G-21', JSON.stringify(v));
      check('見返しでも、読んだ道の探偵(ソラシド)', (await lead(page)) === 'sorashido');
      await click(page, '.skip'); await wait(1500); check('飛ばした後、OUT-G-1 で止まっている(既読飛ばしは切れている)', (await row(page)) === 'OUT-G-1', await row(page));
      check('見返しで、事件簿の保存が変わらない', was === (await keep()));
      return o;
    },
    turn: async () => {
      // 「🔄 横」はアプリの器だけを回す。事件簿は器の外(body)に開くので、EDも回らず、縦の画面いっぱいに立って出る
      const o = await open(at(-1, 1)), { page } = o;
      await page.evaluate(() => { RHYTHM_VIEW_ROTATION.set(90); }); await wait(600);
      await begin(page); await toCard(page); await closeCard(page);
      const v = await playing(page), b = await page.evaluate(() => { const r = document.querySelector('.mh-nv-ed-in > div').shadowRoot.querySelector('.skip').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.width, r.height].map(Math.round); });
      check('「🔄 横」で回していても、EDは縦の画面いっぱいに出る', inside(v.rect, 390, 844), String(v.rect));
      check('「飛ばす」が右上の、押せる大きさで出る', b[2] <= 390 && b[2] > 360 && b[1] >= 0 && b[1] < 40 && b[4] > b[5] && b[5] >= 44, b.join(','));
      await o.shot('turn'); await playing(page, 4.2);
      await page.touchscreen.tap(b[0] + 20, b[1] + 20); await wait(400);
      check('ボタンが消えている時の1回目のタップは、ボタンを出すだけ', (await ui(page)).on && (await row(page)) === 'G-21');
      await page.touchscreen.tap(b[0] + 20, b[1] + 20); await wait(120); await page.touchscreen.tap(b[0] + 20, b[1] + 20); await wait(900);
      check('「飛ばす」を続けて押しても OUT-G-1 で待つ(1行も飛ばさず、上のボタンにも当たらない)', (await row(page)) === 'OUT-G-1' && !(await page.evaluate(() => !!document.querySelector('[data-xmas-novel-sheet], [data-xmas-novel="map"]'))), await row(page));
      return o;
    },
    sizes: async () => {
      // 押す物が画面の中にあり、その真ん中を触ると本当にその物に当たるか(click() は画面の外の物も押せるので、場所で見る)
      const o = await open(at(-1, 1), { size: [568, 320] }), { page } = o, SIZES = [[568, 320], [667, 331], [844, 390], [375, 553], [390, 664], [320, 568], [390, 844]];
      const hits = (sels) => page.evaluate((list) => { const ed = document.querySelector('[data-xmas-novel-ed]'), host = ed.querySelector('.mh-nv-ed-in > div'), root = host && host.shadowRoot;
        return list.map((q) => { const b = (root && root.querySelector(q)) || ed.querySelector(q); if (!b) return `${q} が無い`; const r = b.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
          let hit = document.elementFromPoint(x, y); if (hit && hit.shadowRoot) hit = hit.shadowRoot.elementFromPoint(x, y);
          const inView = r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
          return inView && r.width >= 44 && r.height >= 44 && b.contains(hit) ? '' : `${q} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}${inView ? '' : ' 画面の外'}${b.contains(hit) ? '' : ' 触っても当たらない'}`; }).filter(Boolean); }, sels);
      const each = async (label, sels, before) => { for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await wait(250); if (before) await before(width, height); await wait(120); const ng = await hits(sels); check(`${width}×${height} ${label}`, !ng.length, ng.join(' / ')); await o.shot(`size-${label.slice(0, 3)}-${width}x${height}`); } };
      await page.route(/novel-ed\//, (route) => route.abort()); await begin(page); await toCard(page); await closeCard(page); await page.waitForSelector('[data-xmas-novel-ed="fail"]', { timeout: 15000 });
      await each('読めない時の「もう一度試す」「飛ばす」が押せる', ['[data-xmas-novel-ed-retry]', '[data-xmas-novel-ed-skip]']);
      await page.unroute(/novel-ed\//); await page.locator('[data-xmas-novel-ed-retry]').click(); await playing(page);
      await each('流れている時の「一時停止」「飛ばす」が押せる', ['.pause', '.skip'], (w, h) => page.touchscreen.tap(w / 2, h / 2));
      await click(page, '.pause'); await wait(200);
      await each('止めている時の「続きから再生」「飛ばす」が押せる', ['.action', '.skip']);
      return o;
    },
    close: async () => {
      // 途中で端末の「戻る」: 事件簿の題の画面へ戻り、読んでいた所は G-21 のまま。「つづきから」で、もう一度流れる
      const o = await open(at(-1, 1)), { page } = o;
      await begin(page); await toCard(page); await closeCard(page); await playing(page); const on = await locks(page);
      await page.goBack({ waitUntil: 'commit', timeout: 3000 }).catch(() => {}); await wait(900);
      const g = await gone(page); check('途中で「戻る」を押すと、EDを片づけて印も解ける', on === 1 && !g.ed && !g.fonts && !g.video && g.song === 0 && (await locks(page)) === 0, JSON.stringify([on, g, await locks(page)]));
      const cur = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_xmas_novel_v1')).cur);
      check('読んでいた所は最後の行のまま残る', !!cur && cur.scene === 'END-G' && cur.idx === G.rows.length - 1, JSON.stringify(cur && [cur.scene, cur.idx]));
      return o;
    },
    other: async () => {
      const other = S.scenes.find((s) => s.ending && s.id !== 'END-G' && s.rows.length > 3 && s.next !== 'OUT-G');
      const o = await open({ ...at(0, 1), scene: other.id, idx: other.rows.length - 1 }), { page } = o;
      await begin(page); await toCard(page); await closeCard(page); await wait(2500);
      check(`ほかの結末(${other.id})では流れず、素材を1つも読まない`, !(await ui(page)).on && !o.reads.length, o.reads.join(' '));
      return o;
    },
    fail: async () => {
      const o = await open(at(-1, 1), { size: [320, 568], block: true }), { page } = o;
      await begin(page); await toCard(page); await closeCard(page); await page.waitForSelector('[data-xmas-novel-ed="fail"]', { timeout: 15000 }); await o.shot('fail');
      check('道具が読めない時、「もう一度試す」が出る', await page.locator('[data-xmas-novel-ed-retry]').isVisible());
      await page.unroute(/novel-ed\//); await page.locator('[data-xmas-novel-ed-retry]').click();
      const v = await playing(page); check('読めるようになって押すと、始まる', !v.paused && v.t > 0.4, JSON.stringify(v));
      await click(page, '.skip'); await wait(400); check('飛ばすと OUT-G-1 へ', (await row(page)) === 'OUT-G-1');
      const p = await open(at(-1, 1), { block: true }); await begin(p.page); await toCard(p.page); await closeCard(p.page); await p.page.waitForSelector('[data-xmas-novel-ed="fail"]', { timeout: 15000 });
      await p.page.locator('[data-xmas-novel-ed-skip]').click(); await wait(400); check('読めないままでも、「飛ばす」で OUT-G-1 へ', (await row(p.page)) === 'OUT-G-1');
      return o;
    },
  };
  await Promise.all(Object.entries(cases).filter(([k]) => !only || only.includes(k)).map(async ([k, run]) => {
    try { const o = await run(); check(`実行時エラーが無い(${k})`, !o.errors.length, o.errors.slice(0, 3).join(' / ')); } catch (e) { check(`${k} を最後まで確かめる`, false, String(e).slice(0, 300)); }
  }));
  await browser.close(); server.close();
  console.log(bad ? `NG: ${bad} 件` : 'OK: 事件簿のEDの確かめをすべて通過'); process.exit(bad ? 1 : 0);
})();
