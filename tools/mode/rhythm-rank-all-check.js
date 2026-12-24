#!/usr/bin/env node
// 全国ランキングの「みんな」(全曲・最近の記録・人・人から見る)を、本物の画面を押して確かめる(2026-12-24)。
//   node tools/mode/rhythm-rank-all-check.js [tate,yoko,tate-s,yoko-s,rot]   SHOT_DIR=<フォルダ> で止め絵も残す
// データベースの答えは作り物(名前・点とも)を手元で返す。外へは何も送らない。
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
let playwright; try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { SCENES } = require('../browser/visual-scenes'); const { openSession } = require('../playbot/lib/session'); const { prepareVeteran } = require('../playbot/lib/seeds');
const SIZES = { tate: [390, 844], yoko: [844, 390], 'tate-s': [320, 568], 'yoko-s': [568, 320], rot: [390, 844] };
const want = (process.argv[2] || 'tate,yoko,tate-s,yoko-s,rot').split(','), SHOT = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let failed = 0;
const NAMES = ['ひまわりさん', 'ももまる', 'くろねこ太郎', 'モッチー大好き倶楽部の会長', 'れい', 'そらまめ', 'たけのこ', 'ゆきんこ', 'あおい', 'みかん3世', 'ライガー使い', 'ことり'];
const ICONS = ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Undine', 'Kyubi', 'Mocchi', 'Suezo', 'Golem', 'Tiger'];

// 作り物の答え。人×譜面の点から4つの答えを作る(4番目「れい」が自分)
const makeData = (songs, now) => {
  let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const who = (i) => ({ person: `p${i}`, name: NAMES[i], icon: ICONS[i], frame: null }), recs = [];
  songs.forEach((s, si) => s.diffs.forEach((d) => NAMES.forEach((_, i) => { if (rnd() < 0.75 - i * 0.045 - (si % 7) * 0.05 - (['HELL', 'SINGULARITY'].includes(d) ? 0.25 : 0)) recs.push({ i, song: s.id, diff: d, made: d, score: 1000000 - Math.floor(rnd() * 60000 * (1 + i / 4)), at: new Date(now - Math.floor((rnd() * 40 * 24 + i * 1.7 + 0.05) * 36e5)).toISOString() }); })));
  const all = []; songs.forEach((s) => NAMES.forEach((_, i) => { const mine = recs.filter((r) => r.song === s.id && r.i === i).sort((a, b) => b.score - a.score)[0]; if (mine) all.push({ ...mine, diff: 'ALL' }); }));
  const boards = new Map(); [...recs, ...all].forEach((r) => { const k = `${r.song}|${r.diff}`; (boards.get(k) || boards.set(k, []).get(k)).push(r); });
  boards.forEach((b) => { b.sort((x, y) => y.score - x.score); b.forEach((r, n) => { r.place = n + 1; r.players = b.length; }); });
  const mine = (r) => boards.get(`${r.song}|${r.diff}`).find((x) => x.i === 4);
  return {
    songs: [...boards.values()].map((b) => { const m = b.find((x) => x.i === 4); return { song: b[0].song, diff: b[0].diff, players: b.length, last: b.map((x) => x.at).sort().pop(), top: { ...who(b[0].i), score: b[0].score, diff: b[0].made }, myPlace: m ? m.place : null, myScore: m ? m.score : null }; }),
    recent: (d) => recs.filter((r) => !d || r.diff === d).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 60).map((r) => ({ ...who(r.i), song: r.song, diff: r.diff, score: r.score, place: r.place, players: r.players, at: r.at })),
    people: NAMES.map((_, i) => { const by = {}; [...recs, ...all].filter((r) => r.i === i).forEach((r) => { const v = by[r.diff] || (by[r.diff] = [0, 0, '']); v[0]++; if (r.place === 1) v[1]++; if (r.at > v[2]) v[2] = r.at; }); return { ...who(i), level: 40 - i, by, me: i === 4 }; }),
    person: (p) => { const i = Number(String(p).slice(1)); return { ...who(i), level: 40 - i, me: i === 4, rows: [...recs, ...all].filter((r) => r.i === i).sort((a, b) => (a.at < b.at ? 1 : -1)).map((r) => { const m = mine(r); return { song: r.song, diff: r.diff, made: r.made, score: r.score, place: r.place, players: r.players, at: r.at, myPlace: m ? m.place : null, myScore: m ? m.score : null }; }) }; },
  };
};

const runSize = async (tag, port) => {
  const [W, H] = SIZES[tag], check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: [${tag}] ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(port, r));
  let seed = 12345; const rand = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32;
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: path.join(ROOT, 'tools/out/rank-all', tag), rand, persona: `rankall-${tag}`, report: { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() }, viewport: { width: W, height: H } });
  const p = s.page, errs = []; p.on('pageerror', (e) => errs.push(String(e.message || e)));
  const calls = []; let data = null, mode = 'ok', slow = 0;
  await p.route(/\/rest\/v1\/rpc\/rhythm_rank_all_/, async (route) => {
    const name = route.request().url().match(/rhythm_rank_all_(\w+)/)[1], b = JSON.parse(route.request().postData() || '{}'); calls.push({ name, b });
    if (slow) await new Promise((r) => setTimeout(r, slow));
    if (mode === 'missing') return route.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"PGRST202"}' });
    if (mode === 'down') return route.abort();
    const v = name === 'recent' ? data.recent(b.only_difficulty) : name === 'person' ? data.person(b.person) : data[name];
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
  });
  const cdp = await p.context().newCDPSession(p);
  const snap = async (name) => { if (!SHOT) return; await p.waitForTimeout(1000); /* 画面の外の絵は読まれない(loading=lazy)ので、全部の絵は待たない */ fs.mkdirSync(SHOT, { recursive: true }); const r = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 2 } }); fs.writeFileSync(path.join(SHOT, `${tag}-${name}.png`), Buffer.from(r.data, 'base64')); };
  const tap = async (sel, n = 0) => { const ok = await p.evaluate(([q, i]) => { const e = document.querySelectorAll(q)[i]; if (e) e.click(); return !!e; }, [sel, n]); await p.waitForTimeout(450); if (!ok) check(`押せる: ${sel}`, false); return ok; };
  const count = (sel) => p.evaluate((q) => document.querySelectorAll(q).length, sel), text = (sel) => p.evaluate((q) => (document.querySelector(q) || {}).innerText || '', sel);
  const ready = (kind) => p.waitForSelector(`[data-rhythm-rank-all="${kind}"] [data-rhythm-rank-all-list]`, { timeout: 8000, state: 'attached' }).then(() => true, () => false);
  // 字の切れ・はみ出し・押せる大きさ・一覧が見える行の数
  const fit = async (name) => { const bad = await p.evaluate(() => { const box = document.querySelector('.rx'), B = box.getBoundingClientRect(), rot = !!document.querySelector('[data-mh-view-rotation="true"]'), out = [];
    if (box.scrollWidth > box.clientWidth + 1) out.push(`横へはみ出す ${box.scrollWidth}>${box.clientWidth}`);
    document.querySelectorAll('.rx button').forEach((b) => { if (b.offsetHeight < 44) out.push(`低いボタン ${b.offsetHeight} ${b.innerText.slice(0, 10)}`); if (!b.closest('.rx-list') && b.scrollWidth > b.clientWidth + 2) out.push(`切れる ${b.innerText.slice(0, 12)} ${b.scrollWidth}>${b.clientWidth}`); });
    document.querySelectorAll('.rx-pt,.rx-place,.rx-me,.rx-num b,.rx-vs b').forEach((e) => { if (e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(`切れる ${e.innerText}`); });
    const strip = document.querySelector('.rx-diffs'), on = strip.querySelector('[aria-pressed="true"]'); if (on.offsetLeft - strip.offsetLeft < strip.scrollLeft - 2 || on.offsetLeft - strip.offsetLeft + on.offsetWidth > strip.scrollLeft + strip.clientWidth + 2) out.push('選んだ難易度が帯の外');
    document.querySelectorAll('.rx-ps,.rx-row').forEach((row) => { const m = row.querySelector('.rx-mid'); if (m && [...m.querySelectorAll('.rx-line')].some((l) => l.scrollWidth > l.clientWidth + 1)) out.push(`行の中が重なる ${m.innerText.slice(0, 12)}`); });
    const list = document.querySelector('.rx-list'); if (list && !rot) { const head = document.querySelector('.rx-phead'); if (head && B.height < 220) box.scrollTop = head.offsetHeight + 6; /* 背の低い横は、人の頭が一覧と一緒に上へ送られた所で数える */ const rows = [...list.children].filter((x) => { const r = x.getBoundingClientRect(); return r.top >= document.querySelector('.rx-tools').getBoundingClientRect().bottom - 2 && r.bottom <= B.bottom + 2; }); if (rows.length < 2) out.push(`見える行が ${rows.length}`); box.scrollTop = 0; }
    return [...new Set(out)].slice(0, 5); }); check(`${name}: 字が切れない・44px・行が見える`, !bad.length, bad.join(' / ')); };
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    data = makeData(await p.evaluate(() => rhythmDemoSongs(RHYTHM_SONGS).map((x) => ({ id: x.songId, diffs: rhythmDemoDifficulties(x, RHYTHM_PLAY_DIFFICULTIES).map((d) => d.id).filter(rhythmScoredDifficulty) }))), Date.now());
    if (tag === 'rot') { await SCENES.find((x) => x.id === 'beat-songs-rot').go(s); await p.evaluate(() => { const b = [...document.querySelectorAll('main[data-rhythm-demo-home] button')].find((x) => /戻る/.test((x.getAttribute('aria-label') || '') + x.innerText)); b.click(); }); await p.waitForTimeout(900); await p.evaluate(() => document.querySelector('[data-rhythm-mode-ranking]').click()); }
    else await SCENES.find((x) => x.id === 'beat-rank-hub-national').go(s);
    check('モード選びの「ランキング」は「みんな」の全曲から開く', await ready('songs') && (await text('[data-rhythm-ranking-tab]')) === 'みんな' && (await p.getAttribute('[data-rhythm-ranking-tab="all"]', 'data-rbt-on')) === '1');
    if (tag === 'rot') check('回した横になっている', (await count('[data-mh-view-rotation="true"]')) > 0);
    const total = await p.evaluate(() => rhythmDemoSongs(RHYTHM_SONGS).length); check('公開している全曲が並ぶ', (await count('[data-rhythm-rank-all-list] > li')) === total, `${total}曲`);
    await tap('.rx-diffs [data-rhythm-ranking-diff="MASTER"]'); await fit('全曲'); await snap('1-all');
    const nCalls = calls.length; await tap('.rx-diffs [data-rhythm-ranking-diff="HELL"]'); check('難易度を替えても読み直さない', calls.length === nCalls); await tap('.rx-diffs [data-rhythm-ranking-diff="MASTER"]');
    await tap('[data-rhythm-rank-all-sort]'); await fit('並べ替え'); await tap('[data-rhythm-rank-all-sort-menu] button', 3); check('「まだの曲を先に」で、まだの曲が先頭', (await text('.rx-me')) === 'まだ'); await tap('[data-rhythm-rank-all-sort]'); await tap('[data-rhythm-rank-all-sort-menu] button', 0);
    await tap('[data-rhythm-rank-all-sub="recent"]'); await ready('recent'); check('最近の記録へ、選んだ難易度を引き継ぐ', calls[calls.length - 1].b.only_difficulty === 'MASTER' && (await p.getAttribute('.rx-diffs [data-rhythm-ranking-diff="MASTER"]', 'aria-pressed')) === 'true'); await tap('.rx-diffs [data-rhythm-ranking-diff="ALL"]'); await ready('recent'); await fit('最近の記録'); await snap('2-recent');
    await tap('.rx-diffs [data-rhythm-ranking-diff="MASTER"]'); await tap('[data-rhythm-rank-all-sub="people"]'); await ready('people');
    const M = data.people.filter((x) => x.by.MASTER).sort((a, b) => b.by.MASTER[0] - a.by.MASTER[0]); check('人の一覧は、選んだ難易度の曲数と1位の数', (await p.evaluate(() => [...document.querySelectorAll('.rx-person')].map((e) => [...e.querySelectorAll('.rx-num b')].map((b) => +b.textContent).join()).join('|'))).split('|').sort().join('|') === M.map((x) => x.by.MASTER.slice(0, 2).join()).sort().join('|')); await fit('人'); await snap('3-people');
    await p.evaluate(() => { [...document.querySelectorAll('.rx-person')].find((e) => /ももまる/.test(e.innerText)).click(); }); await ready('person'); const rows = data.person('p1').rows.filter((r) => r.diff === 'MASTER');
    check('人から見る: 選んだ難易度の曲だけ', (await count('[data-rhythm-rank-all-list="person"] > li')) === rows.length && /ももまる/.test(await text('[data-rhythm-rank-all-person]')), `${rows.length}曲`); await fit('人から見る'); await snap('4-person');
    // 端末で字の幅は変わる。1割広い字(字の間 0.06em)と、いちばん長い SINGULARITY でも、行の中が重ならない
    await p.addStyleTag({ content: '.rx-line{letter-spacing:.06em}' }).then((h) => h.evaluate((e) => { e.id = 'wide-text'; })); await fit('人から見る(字が広い時)'); await tap('.rx-diffs [data-rhythm-ranking-diff="SINGULARITY"]'); await fit('人から見る(字が広い時・SINGULARITY)'); await p.evaluate(() => document.getElementById('wide-text').remove()); await tap('.rx-diffs [data-rhythm-ranking-diff="MASTER"]');
    await tap('[data-rhythm-rank-all-filter="none"]'); check('「まだの曲」で絞れる', (await count('[data-rhythm-rank-all-list="person"] > li')) === rows.filter((r) => r.myScore === null).length); await tap('[data-rhythm-rank-all-filter="lose"]'); check('「負けている」で絞れる', (await count('[data-rhythm-rank-all-list="person"] > li')) === rows.filter((r) => r.myScore !== null && r.myScore < r.score).length);
    await tap('main[data-rhythm-ranking] > header > button[aria-label="戻る"]'); check('「戻る」で人の一覧へ', (await count('[data-rhythm-rank-all="people"]')) === 1);
    await tap('[data-rhythm-rank-all-sub="recent"]'); await ready('recent'); await tap('[data-rhythm-rank-all-who]'); check('最近の記録の名前から、その人へ', await ready('person')); await tap('main[data-rhythm-ranking] > header > button[aria-label="戻る"]');
    // 飛ぶ
    await tap('[data-rhythm-rank-all-sub="songs"]'); await ready('songs'); const target = await p.evaluate(() => { const box = document.querySelector('.rx'), e = [...document.querySelectorAll('.rx-row')][30]; box.scrollTop = Math.max(0, e.parentElement.offsetTop - 200); return e.getAttribute('data-rhythm-rank-all-row'); }); await p.waitForTimeout(400); const top = await p.evaluate(() => document.querySelector('.rx').scrollTop);
    const last = await p.evaluate(() => localStorage.getItem('mh_rhythm_last_difficulty_v1')); await p.evaluate((id) => document.querySelector(`.rx-row[data-rhythm-rank-all-row="${id}"]`).click(), target); await p.waitForTimeout(1500);
    const at = await p.evaluate(() => { const r = document.querySelector('main[data-rhythm-demo-home] [data-rhythm-song-row][aria-pressed="true"]'); const list = r && r.closest('ul,ol,.overflow-y-auto'); const a = r && r.getBoundingClientRect(); return { on: r && r.getAttribute('data-rhythm-song-row'), seen: !!a && a.bottom > 0 && a.top < innerHeight && a.right > 0 && a.left < innerWidth, play: !!document.querySelector('[data-rhythm-play-area]'), list: !!list }; });
    check('行を押すと、その曲を選んだ曲選びへ(演奏は始まらない・行が見える所にある)', at.on === target && at.seen && !at.play, JSON.stringify({ target, ...at })); check('前に選んだ難易度の保存は書き換えない', (await p.evaluate(() => localStorage.getItem('mh_rhythm_last_difficulty_v1'))) === last); await snap('5-jump');
    await p.evaluate(() => { const b = [...document.querySelectorAll('main[data-rhythm-demo-home] button')].find((x) => /戻る/.test((x.getAttribute('aria-label') || '') + x.innerText)); b.click(); }); await ready('songs'); await p.waitForTimeout(300);
    const back = await p.evaluate(() => (document.querySelector('.rx') || {}).scrollTop); check('曲選びの「戻る」で、一覧の同じ所へ', Math.abs(back - top) < 3, `${top}→${back}`);
    await tap('main[data-rhythm-ranking] > header > button[aria-label="戻る"]'); await p.waitForTimeout(600); await tap('[data-rhythm-demo-ranking]'); await p.waitForTimeout(500); check('曲選びの「順位」は、今までどおり「この曲」', (await p.getAttribute('[data-rhythm-ranking-tab="song"]', 'data-rbt-on')) === '1' && (await count('[data-rhythm-rank-all]')) === 0);
    // 答えが届く前に閉じて、すぐ開き直す(2026-12-24 ミハリの指摘: 「読み込み中…」のまま止まる形だった)
    slow = 1500; await tap('[data-rhythm-ranking-tab="all"]'); await p.evaluate(() => RHYTHM_RANK_ALL.cache.clear()); await tap('[data-rhythm-ranking-refresh]'); await tap('[data-rhythm-ranking-tab="song"]'); await tap('[data-rhythm-ranking-tab="all"]');
    check('読み込みの途中で開き直しても、一覧が出る', (await count('[data-rhythm-rank-all-loading]')) === 1 && await p.waitForSelector('[data-rhythm-rank-all-list]', { timeout: 4000, state: 'attached' }).then(() => true, () => false)); slow = 0; await tap('[data-rhythm-ranking-tab="song"]');
    // 読めない時
    mode = 'missing'; await tap('[data-rhythm-ranking-tab="all"]'); await p.evaluate(() => RHYTHM_RANK_ALL.cache.clear()); await tap('[data-rhythm-ranking-refresh]'); await p.waitForTimeout(400); check('データベースに関数が無い時は「準備中」', (await count('[data-rhythm-rank-all-not-ready]')) === 1);
    mode = 'down'; await tap('[data-rhythm-ranking-refresh]'); await p.waitForTimeout(400); check('通信できない時は、読み込めなかった知らせ', (await count('[data-rhythm-rank-all-error]')) === 1); mode = 'ok'; await tap('[data-rhythm-rank-all-error] button'); check('「もう1度読み込む」で読み直せる', await ready('songs'));
    check('内部のIDを画面に出さない・エラーが無い', !errs.length, errs.slice(0, 2).join(' / '));
  } catch (e) { check('途中で止まらない', false, String(e.message || e).slice(0, 200)); } finally { try { await p.context().browser().close(); } catch (_) {} server.close(); }
};
(async () => { await Promise.all(want.filter((t) => SIZES[t]).map((t) => runSize(t, 8950 + Object.keys(SIZES).indexOf(t)))); console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0); })();
