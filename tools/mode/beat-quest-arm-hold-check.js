#!/usr/bin/env node
// 戦いで技を選んだ時に、その技の武器へ持ち替わるか(社長 r1226-395)を、本物の戦いの画面で確かめる。保存は検査のブラウザの中だけ・通信は止める
//   node tools/mode/beat-quest-arm-hold-check.js                       … 3体 × 2本の武器を、1コマ(1/30秒)ずつ見る(横と縦を並べて)
//   node tools/mode/beat-quest-arm-hold-check.js --film <フォルダ>     … 同じ所を1コマずつ jpg に撮る(動画の元。<フォルダ>/<大きさ>/00000.jpg …)
// 見張る事: 選んだ武器を持つ / 自分の技と「ガッツをためる」はメイン武器 / 武器なし・空の絵のコマが無い / 続けて押しても、最後に選んだ武器で止まる
//   演奏の奥の絵も、はじめのコマからその武器 / 「武器」のランプが消えている間は出ない / 戦いの保存の中身は変わらない
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const FILM = opt('--film', ''), SIZES = opt('--sizes', '844x390,390x844').split(','), SCALE = Number(opt('--scale', FILM ? 2 : 1)), PARTY = [['Mocchi', 'sword+bow'], ['Tiger', 'hammer+spear'], ['Suezo', 'staff+tome']];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
// 戦いの種は、武器を持つ姿の撮影の道具と同じ物を使う。技は [メイン, サブ, 自分の技] の3つを持たせる
const src = fs.readFileSync(path.join(__dirname, 'beat-quest-wield-shots.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a) + a.length; return src.slice(i, src.indexOf(b, i)).trim().replace(/;$/, ''); };
const INIT = eval(`(${cut('const INIT = ', '\n// 1戦を作る')})`), BATTLE = eval(`(${cut('const BATTLE = ', '\n(async () => {').replace("b.members[0].techs = tech === 'wa' ?", () => "b.members[0].techs = tech === 'all' ? ['wa:a0', 'wa:a0x', own[0].chartId || own[0].id] : tech === 'wa' ?")})`);
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((done) => srv.listen(0, done));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  const run = async (size) => {
    const [W, H] = size.split('x').map(Number), page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); await page.addInitScript(INIT); await page.addInitScript(() => localStorage.setItem('mh_beat_quest_open_guide_v1', JSON.stringify({ v: 1, stop: true }))); await page.clock.install();
    const wait = (ms) => page.waitForTimeout(ms);
    await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    // 円盤石の扉で音を出す時だけ、開始ボタンの前に1回押す。
    await page.waitForSelector('.bd-tap, .mhb-start', { timeout: 90000 });
    await page.evaluate(() => document.querySelector('.bd-tap')?.click());
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 8 && await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }); i++) await wait(250);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
    // 先に題の画面が出る(#11307)。人と同じに「続きから」で入る
    await page.waitForSelector('[data-beat-quest-title-continue]:not([disabled])', { timeout: 60000 }); await page.evaluate(() => document.querySelector('[data-beat-quest-title-continue]').click()); await page.waitForSelector('[data-rhythm-hub]', { timeout: 60000 }); await wait(900); await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await wait(300); await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await wait(300);
    await page.evaluate(() => { const M = new Map(); window.__css = (dt) => { for (const a of document.getAnimations()) { let m = M.get(a); if (m === undefined) { m = Number(a.currentTime) || 0; try { a.pause(); } catch (e) {} } else m += dt * (a.playbackRate || 1); M.set(a, m); try { const e = a.effect && a.effect.getComputedTiming().endTime; if (Number.isFinite(e) && m >= e) a.finish(); else a.currentTime = m; } catch (e) {} } };
      // 出ている絵が、どの武器を持った絵か(焼いた絵の控えから引く)。'' … 武器なし / '空' … 絵が出ていない
      window.__arm = (x) => { if (!x || !x.complete || x.naturalWidth < 2) return '空'; for (const [k, u] of beatQuestArtDone) if (u === x.src) return k.split('|')[4] || ''; return x.hasAttribute('data-wield') ? '控えに無い武器' : ''; }; });
    const dir = FILM ? path.join(path.resolve(FILM), size) : ''; if (dir) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); } let n = 0;
    const step = async (i, stage = false) => { const ms = i % 3 === 2 ? 34 : 33; await page.clock.runFor(ms); await page.evaluate((m) => window.__css(m), ms); await wait(stage ? 25 : 15); if (dir) await page.screenshot({ path: path.join(dir, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 }); return page.evaluate((s) => window.__arm(document.querySelector(s ? '[data-beat-quest-stage] .hero img' : '.bqp-allies .p0 img')), stage); };
    const pick = (k) => page.evaluate((i) => { const x = document.querySelectorAll('.bqv-tech')[i]; x.scrollIntoView({ block: 'nearest' }); x.click(); }, k), key = (id) => page.evaluate((t) => { const m = BEAT_QUEST_STORE.get().battle.members[0], v = m.wield.by[t]; return v[1].replace(/^.*\/|\.webp$/g, ''); }, id), saved = () => page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().battle.members.map((m) => m.wield)));
    for (let who = 0; who < PARTY.length; who++) {
      const sp = PARTY[who][0], tag = `${size} ${sp}`; await page.evaluate(BATTLE, [[...PARTY.slice(who), ...PARTY.slice(0, who)], 3, 3, 'ally', 'all', true]); await page.waitForFunction(() => { const l = [...document.querySelectorAll('.bqp-allies img')]; return l.length === 3 && l.every((x) => window.__arm(x) && window.__arm(x) !== '空'); }, null, { timeout: 60000 }); await wait(1500);
      const main = await key('wa:a0'), sub = await key('wa:a0x'), was = await saved();
      // 武器を持った絵は、戦いを開いた後に1枚ずつ作られる(BEAT_QUEST_WIELD.warm)。遅い台では、できる前に測り始めて、替わるのが遅く見えた。メインとサブの絵ができたのを見てから時計を止める(替わる速さの線は同じ)
      await page.waitForFunction(([s, l]) => l.every((k) => [...beatQuestArtDone.keys()].some((x) => { const v = x.split('|'); return v[0] === 'body' && v[1] === s && v[4] === k; })), [sp, [main, sub]], { timeout: 60000 }); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1500)));
      const N = FILM ? 20 : 8, look = async (k, want, name, max = 3) => { await pick(k); const s = []; for (let i = 0; i < N; i++) s.push(await step(i)); const at = s.indexOf(want); ok(`${tag}: ${name}`, at >= 0 && at <= max && s.slice(at).every((x) => x === want) && s.every((x) => x === main || x === sub), s.filter((x, i) => !i || x !== s[i - 1]).join(' → ')); };
      for (let i = 0; i < (FILM ? 14 : 2); i++) await step(i);
      const order = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle, l = [...document.querySelectorAll('.bqv-tech')], names = b.members[0].techs.map((id) => beatQuestTechById(b.members[0].sp, id, b.members[0]).name), at = (i) => l.findIndex((x) => x.dataset.techName === names[i]); return [at(0), at(1), at(2), l.findIndex((x) => x.hasAttribute('data-beat-quest-rest-pick'))]; });
      await look(order[1], sub, 'サブ武器の技を選ぶと、サブ武器に持ち替わる'); await look(order[0], main, 'メイン武器の技でメイン武器へ'); await look(order[1], sub, 'もう1度サブ武器へ'); await look(order[2], main, '自分の技はメイン武器'); if (!FILM) { await look(order[1], sub, 'サブ武器へ'); await look(order[3], main, '「ガッツをためる」はメイン武器');
        const seen = []; for (let i = 0; i < 16; i++) { await pick(order[i % 2 ? 1 : 0]); seen.push(await step(i)); } for (let i = 0; i < 6; i++) seen.push(await step(i)); ok(`${tag}: 続けて押しても、最後に選んだ武器で止まる・消えるコマが無い`, seen.every((x) => x === main || x === sub) && seen.slice(-3).every((x) => x === sub), [...new Set(seen)].join('・')); }
      ok(`${tag}: 戦いの保存の中身は変わらない`, await saved() === was);
      if (!who && !FILM) { await page.evaluate(() => beatQuestWieldSeeAll(false)); const s = []; for (const k of [order[0], order[1]]) { await pick(k); for (let i = 0; i < 6; i++) s.push(await step(i)); } ok(`${tag}: 「武器」のランプが消えている間は、選んでも出ない`, s.slice(3).every((x) => x === ''), [...new Set(s)].join('・')); await page.evaluate(() => beatQuestWieldSeeAll(true)); for (let i = 0; i < 6; i++) await step(i); }
      if (who === PARTY.length - 1) { // 選んだまま演奏へ。奥の絵は、はじめのコマからその武器
        await pick(order[1]); for (let i = 0; i < 12; i++) await step(i); await page.clock.resume(); await wait(400); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 700)));
        await page.evaluate(() => {
          const go = document.querySelector('[data-beat-quest-attack]:enabled'), m = BEAT_QUEST_STORE.get().battle.members[0];
          const verb = beatQuestGoVerb(beatQuestTechById(m.sp, 'wa:a0x', m));
          if (!go || !go.offsetParent || !go.innerText.includes(verb) || go.dataset.beatQuestGo !== verb) throw Error('サブ武器の決定ボタンが違う ' + verb);
          go.click();
        }); const s = [];
        // 見るのは、この番の演奏の間だけ。音は本当の時間で進むので、遅い台では見終わる前に演奏が最後まで行き、次の番の子の絵になる(番が進んだかと絵は、同じ時に読む)
        for (let i = 0; i < (FILM ? 40 : 24); i++) { await step(i, true); const [arm, over] = await page.evaluate(() => [window.__arm(document.querySelector('[data-beat-quest-stage] .hero img')), BEAT_QUEST_STORE.get().battle.log.length > 0]); if (over) break; s.push(arm); } const got = s.slice(s.findIndex((x) => x !== '空')); ok(`${tag}: 選んだ武器のまま演奏に入る`, got.length > 5 && got.every((x) => x === sub), got.filter((x, i) => !i || x !== got[i - 1]).join(' → '));
        // 演奏が終わって舞台が消えるまで、同じ子・同じ武器のまま(次の番の子に入れ替わって見えない)。時計を戻して、画面の1コマごとに見る
        if (!FILM) { await page.clock.resume(); const end = await page.evaluate(() => new Promise((done) => { const l = [], t = performance.now(); let after = 0, gone = 0; const go = () => { const x = document.querySelector('[data-beat-quest-stage] .hero img'), over = BEAT_QUEST_STORE.get().battle.log.length > 0; if (x) { const v = window.__arm(x); if (over) after++; if (v !== l[l.length - 1]) l.push(v); } else if (over) gone = 1; if (gone || performance.now() - t > 40000) return done({ l, after, gone }); requestAnimationFrame(go); }; go(); }));
          ok(`${tag}: 演奏が終わって舞台が消えるまで、奥の絵が次の子に替わらない`, end.gone && end.after > 0 && end.l.every((x) => x === sub), `${end.l.join(' → ')}・番が進んでから ${end.after}コマ`); }
        break;
      }
      await page.clock.resume();
    }
    ok(`${size}: 画面の誤りなし`, !errs.length, errs.join(' / ')); if (dir) console.log(`${dir} ${n}コマ`);
  };
  try { await Promise.all(SIZES.map(run)); } finally { await br.close(); srv.close(); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });
