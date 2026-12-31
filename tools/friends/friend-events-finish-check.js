#!/usr/bin/env node
// 「最近のできごと」が、バトルと育成を本物の画面で終わりまで進めた時に1件ずつ正しく出るかを確かめる(r1223-776 の後の確かめ)。
//   node tools/friends/friend-events-finish-check.js [challenge|quick|giveup|retire|gameover]   (無ければ全部。同時に2つまで)
//   LAPS=2 … challenge  同じ難易度を2回続けて戦い、2回目で増えない事まで見る(約4分)
// 見ること: ①チャレンジの難易度を初めてクリア → 1件(同じ難易度の2回目は増えない) ②クイックのクリア → 出ない ③途中であきらめる → 出ない
//   ④育成を46ターンまで進めて引退 → 1件(評価は記録帳と同じ・付けた名前は入らない) ⑤ゲームオーバー → 出ない
// 通信は外へ出さない。戦いは AUTO。演出の待ち時間だけ縮める(計算・保存・画面の順番はそのまま)。育成の46ターンは本物の芯で進め、終わりの画面から先は押して進む
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const { openSession } = require('../playbot/lib/session'), { prepareVeteran } = require('../playbot/lib/seeds'), { startBattle } = require('../browser/visual-scenes');
const ONLY = process.argv[2] || '', FAST = Number(process.env.FAST || 6);
let ng = 0; const ok = (name, pass, detail = '') => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail && !pass ? ` — ${detail}` : ''}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const NICK = 'ひみつのなまえ';
// 育成を、本物の芯で終わりまで進める(ページの中で動く)
const raise = async ({ nick, lose }) => {
  await msxLoad(); const SUC = msxSuc.SUC, team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: `fef-${Date.now()}`, species: 'Mocchi', aid: 'mua', team, aidBondLv: 4, items: { sand: 2, rainbow: 1 } }), guard = 0;
  if (lose) s = { ...s, turn: 7, debutLoss: 3, over: 'gameover' };
  while (!s.over && guard++ < 400) {
    const v = SUC.peek(s); let a;
    if (v.can.includes('cond')) a = { kind: 'cond' }; else if (v.can.includes('retry')) a = { kind: 'retry' }; else if (s.hp < s.hpMax * 0.45) a = { kind: 'rest' };
    else { const keys = Object.keys(v.cards).filter((k) => k.startsWith('light:') || k.startsWith('train:')); keys.sort((x, y) => v.cards[y].mult - v.cards[x].mult); a = { kind: v.cards[keys[0]].kind, stat: v.cards[keys[0]].stat }; }
    s = SUC.act(s, a).state; if (s.last && ['train', 'shugyo'].includes(s.last.kind)) s = SUC.react(s, 'praise').state; if (SUC.peek(s).issa) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state; let g = 0; while (s.battle && g++ < 5) s = SUC.settle(s, true).state;
  }
  localStorage.setItem('mh_monsuc_run_v1', JSON.stringify({ v: 1, id: s.id, s, nick, colors: [], from: { base: 'Mocchi' }, items: [], used: 0, phase: 'over', out: null, log: [], startAt: Date.now() - 3600000 }));
  return { turn: s.turn, over: s.over, rank: (SUC.evaluate(s) || {}).rank };
};
const scenario = async (kind, playwright, port) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'fef-')); let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() }, errors = [], outside = [];
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand, persona: `fef-${kind}`, report, viewport: { width: 390, height: 844 } }), { page } = s;
  try {
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => { outside.push(r.request().method()); return /\/rest\/v1\//.test(r.request().url()) ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, contentType: 'application/json', body: '[]' }) : r.abort(); });
    await page.addInitScript((f) => { window.__mhSupabaseStubbed = true; const t = window.setTimeout.bind(window); window.setTimeout = (fn, ms, ...a) => t(fn, ms > 60 && ms < 15000 ? Math.max(30, ms / f) : ms, ...a); }, FAST);
    await prepareVeteran(s);
    await page.addInitScript((k) => { if (localStorage.getItem('fef_seed')) return; localStorage.setItem('fef_seed', '1'); // まだ1度もクリアしていない人にする(クイックは、入口が開くだけの記録を残す)
      Object.keys(localStorage).filter((x) => /^mh_(quick_|pro_|extreme_)?clears_/.test(x)).forEach((x) => localStorage.removeItem(x)); if (k === 'quick') localStorage.setItem('mh_clears_Beginner', '1');
      localStorage.setItem('mh_masu_mons', JSON.stringify(['Suezo', 'Golem', 'Tiger', 'Pixie'].map((baseId, i) => ({ id: `fef-${i}`, baseId, name: baseId, bondXp: 900000, createdAt: Date.now() - i * 1000 })))); }, kind);
    await s.boot();
    const read = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key), list = async () => ((await read('mh_friend_events_v1')) || { list: [] }).list.filter((e) => e[1] !== 'k');
    const until = async (sel, ms) => page.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
    if (kind === 'challenge' || kind === 'quick') {
      const laps = kind === 'challenge' ? Number(process.env.LAPS || 1) : 1, head = kind === 'challenge' ? 'mh_clears_' : 'mh_quick_clears_';
      const wins = () => page.evaluate((h) => Object.keys(localStorage).filter((k) => k.startsWith(h) && Number(localStorage.getItem(k)) > 0).map((k) => [k.slice(h.length), Number(localStorage.getItem(k))]), head); // [[難易度, クリアした回数]]
      for (let lap = 1; lap <= laps; lap++) {
        ok(`${kind}: ${lap}回目の戦いに入れる`, await startBattle(s, kind === 'challenge' ? 'systemClassic' : 'systemQuick'));
        await page.evaluate(() => { const sp = document.querySelector('[data-battle-controls] button'); for (let i = 0; i < 3 && sp && !sp.disabled; i++) sp.click(); const a = document.querySelector('button[aria-label^="AUTO"]'); if (a && !a.disabled) a.click(); });
        ok(`${kind}: ${lap}回目を最後まで戦って勝つ`, await page.waitForFunction(([h, n]) => Object.keys(localStorage).filter((k) => k.startsWith(h)).reduce((m, k) => m + (Number(localStorage.getItem(k)) || 0), 0) >= n, [head, lap], { timeout: 170000, polling: 500 }).then(() => true, () => false) && (await wins()).reduce((n, w) => n + w[1], 0) === lap, JSON.stringify(await wins()));
        await s.wait(1500); const got = await list(), won = (await wins()).map((w) => w[0]);
        if (kind === 'challenge') ok(`challenge: ${lap}回目の後、できごとは勝った難易度(${won.join()})の初クリアが1件ずつだけ`, got.length === won.length && got.length > 0 && got.every((e) => e[1] === 'b' && e[2] === 'challenge' && won.includes(e[3]) && e[4]) && await page.evaluate((e) => friendsEventView(e).title === `${DIFFICULTY_SETTINGS[e[3]].label}を初クリア` && friendsPickEvents([e]).length === 1, got[0]), JSON.stringify([got, won]));
        else ok('quick: クリアしても、できごとは出ない', got.length === 0, JSON.stringify(got));
        if (lap < laps) await s.boot();
      }
    } else if (kind === 'giveup') {
      ok('giveup: 戦いに入れる', await startBattle(s, 'systemClassic'));
      const word = (re) => page.evaluate((x) => { const r = new RegExp(x), b = [...document.querySelectorAll('button')].reverse().find((e) => !e.disabled && e.getClientRects().length && r.test(e.innerText.replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; }, re);
      await page.evaluate(() => document.querySelector('[data-battle-menu-button]')?.click()); await s.wait(800); await word('あきらめる'); await s.wait(800); await word('^(あきらめる|はい)$');
      ok('giveup: 途中であきらめて終わる', await until('.mh-game-over-screen', 15000)); await s.wait(1500); ok('giveup: できごとは出ない', (await list()).length === 0, JSON.stringify(await list()));
    } else {
      const run = await page.evaluate(raise, { nick: NICK, lose: kind === 'gameover' });
      ok(`${kind}: 育成が終わりまで進む`, kind === 'gameover' ? run.over === 'gameover' : !!run.over && run.over !== 'gameover' && run.turn >= 46, JSON.stringify(run));
      await s.boot(); await page.evaluate(() => document.querySelector('[data-home-monhero-success]').click()); await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 });
      const press = (re) => page.evaluate((x) => { const r = new RegExp(x), b = [...document.querySelectorAll('.msx button, .msx-modal button')].find((e) => !e.disabled && e.getClientRects().length && r.test(e.innerText.replace(/\s+/g, ''))); if (b) b.click(); return !!b; }, re);
      await press('続きから|結果を見る'); await s.wait(1500); const box = () => page.evaluate(() => (JSON.parse(localStorage.getItem('mh_monsuc_box_v1') || 'null') || { mons: [] }).mons.length), before = await box();
      if (kind === 'retire') {
        await page.waitForSelector('[data-msx-r3-auto],[data-msx-r3-bal]', { timeout: 30000 }).catch(() => {});
        for (let i = 0; i < 40 && await box() === before; i++) { const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-msx-r3-decide],[data-msx-r3-bal],[data-msx-r3-auto]')].find((e) => !e.disabled && e.hasAttribute('data-msx-r3-decide')); if (b) { b.click(); return true; } return false; }); if (!hit) { const meal = await page.evaluate(() => { const b = document.querySelector('[data-msx-meal-go]:not([disabled]),[data-meal-done]'); if (b) b.click(); return !!b; }); /* 決勝に勝った育成は、引退の前に勝利のごはんを1回選ぶ(2026-12-31) */ if (!meal) await press('次へ|つぎへ|▶'); } await s.wait(700); }
        ok('retire: 引退まで進み、モンスターが保存枠に入る', await box() === before + 1, String(await box())); await s.wait(800);
        const books = await page.evaluate(() => ['mh_monsuc_record_v1', 'mh_monsuc_record_beta4_v2'].map((k) => JSON.parse(localStorage.getItem(k) || 'null')).filter((b) => b && b.list && b.list[0]).map((b) => b.list[0])), got = await list();
        ok('retire: できごとは「育成完了」が1件だけで、評価は記録帳と同じ', got.length === 1 && got[0][1] === 'g' && got[0][2] === 'Mocchi' && books.length === 1 && got[0][3] === books[0].rank, JSON.stringify([got, books.map((b) => [b.species, b.rank])]));
        ok('retire: 付けた名前は入らない', !JSON.stringify(await read('mh_friend_events_v1')).includes(NICK));
      } else { for (let i = 0; i < 8; i++) { if (!(await press('次へ|つぎへ|終わる|ホームへ|▶'))) break; await s.wait(600); } ok('gameover: できごとは出ない', (await list()).length === 0, JSON.stringify(await list())); }
    }
    ok(`${kind}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) { ok(`${kind}: 通しで動く`, false, e.message); if (process.env.OUT) await page.screenshot({ path: path.join(process.env.OUT, `fef-${kind}.png`) }).catch(() => {}); }
  finally { await (s.close ? s.close() : page.context().browser().close()); fs.rmSync(out, { recursive: true, force: true }); }
};
(async () => {
  let playwright; try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  await new Promise((r) => server.listen(0, r)); const port = server.address().port, kinds = ONLY ? [ONLY] : ['challenge', 'quick', 'giveup', 'retire', 'gameover'];
  await Promise.all([0, 1].map(async () => { while (kinds.length) await scenario(kinds.shift(), playwright, port); }));
  server.close(); console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exit(ng ? 1 : 0);
})();
