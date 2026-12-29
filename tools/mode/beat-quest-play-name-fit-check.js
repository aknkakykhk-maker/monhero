#!/usr/bin/env node
// 演奏中の左上の札で、技の名前が1行に収まるか(「すりぬけテレポー/ト」のように1字だけ折れない)を、本物の画面で測る(窓口 2026-12-28)。
//   node tools/mode/beat-quest-play-name-fit-check.js [--sizes 390x844,390x664,375x553,360x640,320x568] [--shots <フォルダ>]
//   名前 = 隊に入れられる子の技・武器で覚える技・敵の技の全部。演奏を始めた画面の札へ、名前だけを順に入れて測る(収める動きは本物の beatQuestLaneFit)
//   見る事: 1行に収まる / 入らない時は2行を同じくらいに分ける(終わりの行が2字以下にならない。「・」がある名前はそこで折る)/ 字は10px以上 / 札の外へ出ない
//   保存は検査のブラウザの中だけ。通信は全部止める
'use strict';
const { passTitle } = require('../boot/pass-boot');
const { beatQuestTutorialAllSeed } = require('../boot/quiet-boot-seed');
const http = require('http'), path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const SIZES = opt('--sizes', '390x844,390x664,375x553,360x640,320x568').split(','), SHOTS = opt('--shots', ''), SCALE = SHOTS ? 2 : 1, PARTY = [['Suezo', 'staff+tome'], ['Mocchi', 'sword+bow'], ['Tiger', 'hammer+spear']]; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
// 戦いの種は、武器を持つ姿の撮影の道具と同じ物を使う。技は [メイン, サブ, 自分の技] の3つを持たせる
const src = fs.readFileSync(path.join(__dirname, 'beat-quest-wield-shots.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a) + a.length; return src.slice(i, src.indexOf(b, i)).trim().replace(/;$/, ''); };
const INIT = eval(`(${cut('const INIT = ', '\n// 1戦を作る')})`), BATTLE = eval(`(${cut('const BATTLE = ', '\n(async () => {').replace("b.members[0].techs = tech === 'wa' ?", () => "b.members[0].techs = tech === 'all' ? ['wa:a0', 'wa:a0x', own[0].chartId || own[0].id] : tech === 'wa' ?")})`);
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((done) => srv.listen(0, done));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (size) => {
    const [W, H] = size.split('x').map(Number), page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); await page.addInitScript(INIT); await page.addInitScript(() => localStorage.setItem('mh_beat_quest_open_guide_v1', JSON.stringify({ v: 1, stop: true })));
    // 技名を測る戦い。案内が増えても最初の操作が「次へ」に使われないようにする。
    await page.addInitScript(beatQuestTutorialAllSeed());
    const wait = (ms) => page.waitForTimeout(ms);
    await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 8 && await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }); i++) await wait(250);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForSelector('[data-rhythm-hub-quest]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await wait(300); await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await wait(300);
    await page.evaluate(BATTLE, [PARTY, 3, 3, 'ally', 'all', true]); await page.waitForSelector('.bqp-allies img', { timeout: 60000 });
    // 技の文字を含む別のボタンと区別し、戦闘の準備が整ったら「演奏する」側を押す。
    await page.locator('[data-beat-quest-attack].wait:enabled').click({ timeout: 60000 });
    await page.waitForSelector('[data-beat-quest-play-turn] .lb b', { timeout: 60000 }); await wait(300);
    const r = await page.evaluate(() => {
      const names = new Set(), foes = new Set(); for (const sp of Object.keys(BEAT_QUEST_ARM_MOVES)) { beatQuestTechsOf(sp).forEach((t) => names.add(t.name)); BEAT_QUEST_ARM_MOVES[sp].split('|').forEach((x) => x.split('>').forEach((n) => names.add(n))); [...Object.values(BEAT_QUEST_ARM_STEPS[sp] || {}), ...Object.values(BEAT_QUEST_ARM_LINE_NAMES[sp] || {})].forEach((x) => x.split(/[|/]/).forEach((n) => names.add(n))); }
      BEAT_QUEST_FOE_OWN.forEach((x) => foes.add(x.split('/')[1]));
      const box = document.querySelector('[data-beat-quest-play-turn]'), root = box.closest('[data-beat-quest-front]'), nm = box.querySelector('.lb b'), t = [...nm.childNodes].find((x) => x.nodeType === 3), was = t.data, out = { n: 0, bad: [], two: [], small: 99, long: 0, w: 0 };
      const put = (name) => { t.data = name; beatQuestLaneFit(root); const g = document.createRange(); g.selectNodeContents(t); const L = []; for (const c of g.getClientRects()) if (c.width > 0.5) { const l = L.find((x) => Math.abs(x.y - c.top) < 4); if (l) l.w += c.width; else L.push({ y: c.top, w: c.width }); } const fs = parseFloat(getComputedStyle(nm).fontSize), b = box.getBoundingClientRect(), all = g.getBoundingClientRect(); return { L, fs, over: all.right > b.right + 0.5 || all.left < b.left - 0.5 || all.bottom > b.bottom + 0.5, wide: b.width, long: box.hasAttribute('data-long'), gap: ((em, fc) => (!em || (fc && fc.getBoundingClientRect().width > 0) ? 0 : Math.max(0, Math.round(em.getBoundingClientRect().left - all.left - 1))))(box.querySelector('.lb em'), [...box.children].find((x) => !x.classList.contains('lb'))) }; };
      for (const [list, foe] of [[names, false], [foes, true]]) for (const name of list) { if (!name) continue; if (foe) box.classList.add('foe'); const m = put(name); if (foe) box.classList.remove('foe'); out.n++; out.w = Math.round(m.wide); out.small = Math.min(out.small, m.fs); if (m.long) out.long++; const last = m.L[m.L.length - 1]; if (m.gap) out.bad.push(`${name}: 「叩いて攻撃」の左が ${m.gap}px ずれる`); if (m.over) out.bad.push(`${name}: 札の外へ出る`); if (m.fs < 10) out.bad.push(`${name}: 字が ${m.fs}px`); if (m.L.length > 2 || (m.L.length === 2 && last.w < m.fs * 2.5)) out.bad.push(`${name}: 折れて、終わりの行が短い(${m.L.length}行)`); else if (m.L.length === 2) { out.two.push(name); const r = document.createRange(), i = name.indexOf('・'); if (i > 0 && i < name.length - 1) { r.setStart(t, i); r.setEnd(t, i + 1); const a = r.getBoundingClientRect().top; r.setStart(t, i + 1); r.setEnd(t, i + 2); if (Math.abs(r.getBoundingClientRect().top - a) < 4) out.bad.push(`${name}: 「・」でない所で折れる`); } } }
      const longest = [...names].sort((a, b) => b.length - a.length)[0]; out.longest = longest; put(window.__name || was); return out;
    });
    ok(`${size}: 技の名前 ${r.n}個が、1行か、同じくらいの2行に収まる`, r.n > 100 && !r.bad.length, `札の幅 ${r.w}px・いちばん小さい字 ${r.small}px・顔の上の段へ移した ${r.long}個・2行 ${r.two.length}個${r.two.length ? `(${r.two.slice(0, 3).join('、')})` : ''}${r.bad.length ? ` / ${r.bad.length}個 NG: ${r.bad.slice(0, 5).join(' / ')}` : ''}`);
    if (SHOTS) { const L = [...new Set(['すりぬけテレポート', r.longest, ...r.two.slice(0, 1)])]; for (let i = 0; i < L.length; i++) { await page.evaluate((x) => { const box = document.querySelector('[data-beat-quest-play-turn]'); if (!box) return; const t = [...box.querySelector('.lb b').childNodes].find((y) => y.nodeType === 3); t.data = x; if (typeof beatQuestLaneFit === 'function') beatQuestLaneFit(box.closest('[data-beat-quest-front]')); }, L[i]); await page.screenshot({ path: path.join(SHOTS, `${size}-${i}.png`), clip: { x: 0, y: 0, width: W, height: 260 } }); } }
    ok(`${size}: 画面の誤りなし`, !errs.length, errs.join(' / ')); await page.context().close();
  };
  try { for (const z of SIZES) await run(z); } /* 1枚ずつ。並べて開くと、ほかの検査と重なった時に台が追いつかず、開く前に時間切れになる */ finally { await br.close(); srv.close(); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });
