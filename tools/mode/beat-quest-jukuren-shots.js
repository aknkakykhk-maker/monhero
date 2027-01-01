#!/usr/bin/env node
// ビートクエストの武器の熟練の画面を、印を入れた時の形で撮り、字の崩れ・はみ出し・無い絵を数える。本体の印(BEAT_QUEST_JUKUREN_ON)は変えず、配信物を渡す時だけ差し替える。
//   node tools/mode/beat-quest-jukuren-shots.js --out <フォルダ> [--sizes 390x844,320x568,844x390] [--only status,one,...] [--kind katana --sp Eiki]
//   先に node tools/build.js。保存と通信は撮るブラウザの中だけ。崩れがあれば終わりの値が1
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), R = path.resolve(__dirname, '../..');
const { passTitle } = require('../boot/pass-boot'), { chromium } = require('playwright');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '/tmp/bq-jukuren')), SIZES = argOf('--sizes', '390x844,320x568,844x390').split(',').map((s) => s.split('x').map(Number)), ONLY = argOf('--only', 'status,one,trial-row,all,result,result4,result12,up').split(','), KIND = argOf('--kind', 'katana'), SP = argOf('--sp', 'Eiki');
const g5 = fs.readFileSync(__dirname + '/beat-quest-gear5-shots.js', 'utf8'), fn = (n) => { const a = g5.indexOf(`const ${n} = `) + `const ${n} = `.length; return eval('(' + g5.slice(a, g5.indexOf('\n};', a) + 2) + ')'); };
const INIT = fn('INIT'), SEED = fn('SEED'), ARMS = fn('SEED_ARMS');
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
// 印を入れた配信物。印の字が1つだけ見つからない時は止める
const FLAG = /const BEAT_QUEST_JUKUREN_ON\s*=\s*(?:false|!1)/g;
const MOUNT = ({ id, kind, sp }) => {
  for (const x of document.body.children) if (x.id !== 'jk-host' && !x.dataset.jkHide && !/^(STYLE|SCRIPT)$/.test(x.tagName)) { x.dataset.jkHide = '1'; x.style.display = 'none'; }
  document.getElementById('jk-host')?.remove(); beatQuestArmReachNow = 20; BEAT_QUEST_JUKUREN_SEEN.id = '';
  const host = document.createElement('div'); host.id = 'jk-host'; host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column'; document.body.appendChild(host);
  const arm = (uid, form, rarity, tier, plus = 0) => ({ uid, form, rarity, tier, plus, dup: 0 }), E = (lv, into) => beatQuestJukurenTotal(lv) + into, can = BEAT_QUEST_ARM_CAN[sp], four = [kind, ...can.filter((f) => f !== kind)].slice(0, 4);
  const exp = { [sp]: { [four[0]]: E(34, 3199), [four[1]]: E(21, 700), [four[2]]: E(12, 410), [four[3]]: E(2, 70) }, Mocchi: { stick: E(41, 3300), bell: E(17, 1226), hammer: E(6, 90) }, Tiger: { claw: E(52, 3600), katana: E(19, 900) } }, LV = Number(/\d+$/.exec(id)?.[0]) || 30, won = /^shiren/.test(id) ? { [sp]: LV > 30 ? { [four[0]]: LV === 100 ? 50 : 30 } : {} } : id === 'trial-row' ? {} : { [sp]: { [four[0]]: 30 }, Mocchi: { stick: 30 }, Tiger: { claw: 50 } };
  if (/^shiren/.test(id)) exp[sp][four[0]] = E(LV, 200);
  const done = Array.from({ length: 20 }, (_, i) => i + 1), items = [...four.map((f, i) => arm(`k${i}`, f, ['R', 'U', 'U', 'N'][i], 4 - i, i * 2)), arm('k5', 'stick', 'R', 3, 5), arm('k6', 'bell', 'U', 2, 2), arm('k7', 'claw', 'R', 3, 4), arm('k8', 'katana', 'U', 2, 1)];
  const st = { ...BEAT_QUEST_STORE.get(), starter: null, jukurenOk: true, jukuren: beatQuestNormalizeJukuren({ v: 1, exp, won }), story: beatQuestStoryNormalize({ started: done, cleared: done }), party: { members: [{ sp, exp: 42000 }, { sp: 'Mocchi', exp: 42000 }, { sp: 'Tiger', exp: 42000 }], techs: {}, bank: {} }, arms: beatQuestNormalizeArms({ items }), armWield: { [sp]: ['k0', 'k1', 'k2', 'k3'], Mocchi: ['k5', 'k6', null, null], Tiger: ['k7', 'k8', null, null] } };
  BEAT_QUEST_STORE = { ...BEAT_QUEST_STORE, get: () => st }; const h = React.createElement, m = st.party.members[0], none = () => {}, bg = { '--bq-ch2-battle-bg': 'url("images/story-bg/bq_wheat_maze.webp")' };
  // 節目の試練: shiren… 入口 / shirenB 戦いの間(味方の番) / shirenF 敵の番 / shirenW 勝ち / shirenL 負け。後ろの数は Lv.
  if (/^shiren[BFWL]/.test(id)) { let b = beatQuestShirenBattle(st, sp, kind, 7); if (!b) throw Error(beatQuestShirenWhy(st, sp, kind)); const who = id[6] === 'F' ? 'foe' : 'ally'; for (let n = 0; n < 9 && beatQuestTurnNow(b).who !== who; n++) b = beatQuestTurnApply(b, { rate: 0.9, crit: false }, b.members[beatQuestTurnNow(b).i].techs[0]);
    if (/[WL]/.test(id[6])) { b = { ...b, over: id[6] === 'W' ? 'win' : 'time', trial: { ...b.trial, n: id[6] === 'W' ? b.trial.goal : Math.max(1, b.trial.goal - 2) } }; b = beatQuestRunSettle(b); if (id[6] === 'W') Object.assign(st, beatQuestShirenResolve(st, b)); } BEAT_QUEST_BOSS_SEEN.key = `${b.run.seed}|0|0`; b.log = b.log.slice(0, 0); st.battle = b; }
  const row = (key, form, add) => ({ key, form, from: exp[key][form], to: exp[key][form] + add }), two = [row(sp, four[0], 340), row(sp, four[1], 220), row('Mocchi', 'stick', 280), row('Mocchi', 'bell', 300), row('Tiger', 'claw', 400), row('Tiger', 'katana', 160)];
  const el = { status: () => h(BeatQuestStatusScreen, { st, story: st.story, first: sp, onBack: none }), one: () => h(BeatQuestJukurenScreen, { st, m, form: kind, backLabel: '一覧へ', onBack: none }), 'trial-row': () => h(BeatQuestJukurenScreen, { st, m, form: kind, backLabel: '一覧へ', onBack: none, onTrial: none }), ...Object.fromEntries([id].filter((x) => /^shiren/.test(x)).map((x) => [x, () => (/^shiren[BF]/.test(x) ? h(BeatQuestBattle, { st, onBack: none, onPlay: none }) : /^shiren[WL]/.test(x) ? h(BeatQuestShirenEnd, { st, onDone: none }) : h(BeatQuestShirenScreen, { st, m, form: kind, onBack: none }))])), all: () => h(BeatQuestJukurenList, { st, onBack: none, onPick: none }),
    result: () => h(BeatQuestJukurenGate, { id: 'a', rows: two, bg }, () => h('p', null, '結果')), result12: () => h(BeatQuestJukurenGate, { id: 'd', rows: [sp, 'Mocchi', 'Tiger'].flatMap((k) => BEAT_QUEST_ARM_CAN[k].slice(0, 4).map((f, n) => ({ key: k, form: f, from: E(9 + n, 20), to: E(9 + n, 20) + 300 }))), bg }, () => h('p', null, '結果')), result4: () => h(BeatQuestJukurenGate, { id: 'b', rows: [...two.slice(0, 2), row(sp, four[2], 180), row(sp, four[3], 90), ...two.slice(2)], bg }, () => h('p', null, '結果')), up: () => h(BeatQuestJukurenGate, { id: 'c', rows: two, bg }, () => h('p', null, '結果')) }[id]();
  ReactDOM.createRoot(host).render(el);
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); let swapped = 0, bad = 0;
  const srv = http.createServer((q, s) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' });
    if (path.extname(f) === '.js' && !/\/data\//.test(f)) { const t = fs.readFileSync(f, 'utf8'), n = (t.match(FLAG) || []).length; swapped += n; return s.end(n ? t.replace(FLAG, 'const BEAT_QUEST_JUKUREN_ON=true') : t); } fs.createReadStream(f).pipe(s); });
  await new Promise((o) => srv.listen(0, o)); const b = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shoot = async ([w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage();
    p.on('pageerror', (e) => { bad++; console.log('ERR', String(e).slice(0, 300)); }); await p.route(/supabase\.co/, (r) => r.abort());
    await p.addInitScript(() => { window.__mhBeatQuestFull = true; window.__mhBeatQuestAll31 = true; }); await p.addInitScript(INIT); await p.addInitScript(SEED); await p.addInitScript(ARMS, 'full');
    const over = async () => { for (let i = 0; i < 20; i++) { const ok = await p.evaluate(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]'); const x = [...document.querySelectorAll('button')].find((v) => !mine(v) && v.offsetParent !== null && /^(確認|受け取る|閉じる|OK|あとで|わかった|次へ|はい)/.test(v.innerText.trim())); if (x) x.click(); return !!x; }); if (!ok) break; await p.waitForTimeout(350); } };
    const click = async (s) => { await p.waitForSelector(s, { timeout: 20000, state: 'attached' }); await p.evaluate((v) => document.querySelector(v).click(), s); await p.waitForTimeout(350); };
    try {
      await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await p.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(p, { timeout: 30000 });
      await p.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 }); await over();
      await click('[data-home-fac="rhythm"]'); await p.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await over(); await click('[data-rhythm-mode-hub]'); await p.waitForTimeout(2500);
      for (const id of ONLY) {
        await p.evaluate(MOUNT, { id, kind: KIND, sp: SP }); await p.waitForTimeout(2300); if (id === 'up') { await p.evaluate(() => document.querySelector('[data-beat-quest-jukuren-next]').click()); await p.waitForTimeout(900); }
        const ng = await p.evaluate(() => { const o = [], out = (t) => o.push(t); for (const e of document.querySelectorAll('#jk-host *')) { if (e.closest('style,svg')) continue; const r = e.getBoundingClientRect(); if (e.tagName === 'IMG' && e.complete && !e.naturalWidth) out(`絵が無い ${e.src.split('/').pop()}`); if (e.tagName === 'BUTTON' && r.width && (r.height < 30 || r.width < 38)) out(`小さいボタン ${Math.round(r.width)}x${Math.round(r.height)} ${e.textContent.slice(0, 10)}`); if (!r.width || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; const cs = getComputedStyle(e); if (parseFloat(cs.fontSize) < 11 && e.closest('.bqj,.bqj-st') && !/^[縦横]画面$/.test(e.textContent)) out(`小さい字 ${cs.fontSize} ${e.textContent.slice(0, 12)}`); if (e.closest('.bqj,.bqj-st') && e.scrollWidth > e.clientWidth + 1 && cs.display !== 'inline' && cs.textOverflow !== 'ellipsis') out(`はみ出し ${e.textContent.slice(0, 16)}`); if (r.right > innerWidth + 1 || r.left < -1) out(`外 ${e.textContent.slice(0, 16)}`); }
          for (const g of document.querySelectorAll('#jk-host .bqj.res .gr, #jk-host .bqj .row>div')) { const G = g.getBoundingClientRect(); for (const e of g.querySelectorAll('b,span,em')) { const r = e.getBoundingClientRect(); if (r.width && r.right > G.right - 2) out(`紙の外 ${e.textContent.slice(0, 14)}`); } for (const l of g.querySelectorAll('.l1,.top')) { let x = -1e9; for (const e of l.children) { const r = e.getBoundingClientRect(); if (r.width && Math.abs(r.top - l.getBoundingClientRect().top) < 12 && r.left < x - 1) out(`重なる ${e.textContent.slice(0, 14)}`); x = Math.max(x, r.right); } } }
          const near = document.querySelector('#jk-host .near'), gs = document.querySelector('#jk-host .gains'); if (near && (near.getBoundingClientRect().bottom > innerHeight || (gs && gs.getBoundingClientRect().bottom > near.getBoundingClientRect().top + 1))) out('次に覚える物が切れる');
          const more = document.querySelector('#jk-host .bqs[data-wide="1"] .bqs-more'); if (more && more.getBoundingClientRect().bottom > innerHeight - 2) out(`横のステータスの下の段が切れる ${Math.round(more.getBoundingClientRect().bottom)}`);
          const go = document.querySelector('#jk-host .bqj.res .ft button, #jk-host .bqj.tri .rule>.bqk-btn, #jk-host .bqj.tri .rule .two button:last-child, #jk-host .bqj-up .nw button'); if (go && go.getBoundingClientRect().bottom > innerHeight) out('主ボタンが画面の外'); return [...new Set(o)]; });
        bad += ng.length; console.log(`${id} ${w}x${h}`, ng.length ? 'NG ' + JSON.stringify(ng.slice(0, 12)) : 'OK'); await p.screenshot({ path: `${OUT}/${id}-${w}x${h}.png` });
      }
    } catch (e) { bad++; await p.screenshot({ path: `${OUT}/FAIL-${w}x${h}.png` }).catch(() => {}); console.log('FAIL', `${w}x${h}`, String(e).slice(0, 400)); }
    await c.close();
  };
  await Promise.all(SIZES.map(shoot)); await b.close(); srv.close(); if (!swapped) { bad++; console.log('NG 配信物に印が見つからない(node tools/build.js を先に)'); }
  process.exitCode = bad ? 1 : 0;
})();
