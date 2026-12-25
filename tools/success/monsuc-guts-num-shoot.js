#!/usr/bin/env node
// 技の絵の右下の消費ガッツ(r1223-813)を、本物の画面で撮る。CI では回さない
//   node tools/success/monsuc-guts-num-shoot.js <出す先> <名札> [390,320,yoko]
//   SPECIES=Snegurochka で、修行の技の表をその子で撮る(同じ升に技が2つある印 ⇄ を見る) / KIND=mid で場面を絞る(box・mid・qmix・dex)
//   場面: hyou 育成の技の表 / erabi 覚える技を選ぶ窓 / shugyo 修行の技の表 / kuji 技のくじ / kekka 修行の結果 / zukan 図鑑 / tobira 図鑑の入口
//   数字とその画面の「消費ガッツ」の字が同じかも見る(ちがえば NG を出して 1 で終わる)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), lib = require(ROOT + '/tools/battle/lib/tactics-battle-page');
const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const [out, tag, only = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const src = fs.readFileSync(path.join(__dirname, 'success-r3-shoot.js'), 'utf8');
const mk = src.slice(src.indexOf('const makeRun = ') + 16, src.indexOf('\n};', src.indexOf('const makeRun = ')) + 2); // 途中の育成の作り方は success-r3-shoot.js と同じ物
const SIZES = [['390', 390, 844], ['320', 320, 568], ['yoko', 844, 390]].filter((s) => !only || only.split(',').includes(s[0]));
let ng = 0;
(async () => {
  const P = 9300 + process.pid % 500; await lib.serve(ROOT, P);
  const br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(SIZES.flatMap(([nm, w, h]) => ['box', 'mid', 'qmix', 'dex'].filter((k) => !process.env.KIND || process.env.KIND.split(',').includes(k)).map(async (kind) => {
    const pg = await (await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
    pg.on('pageerror', (e) => { ng++; console.log('NG', nm, kind, e.message.slice(0, 200)); });
    await pg.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort());
    await pg.addInitScript((sp) => { window.__SHOT_SPECIES = sp; }, process.env.SPECIES || ''); await pg.addInitScript(quietBootSeed()); await pg.addInitScript(updateNoticeSeed());
    await pg.addInitScript(() => { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, meal: 1, rank: 1, scn: 1, firstend: 1, prep: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, retire: 1 } })); });
    await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof MsxR3 === 'function' && typeof msxLoad === 'function' && typeof MASMON_CALC !== 'undefined' && typeof DexMonsucTechs === 'function', null, { timeout: 90000 });
    const shot = async (n) => {
      await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(out, `${tag}-${n}-${nm}.png`) });
      const r = await pg.evaluate(() => { const vis = (q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length); const v = vis('.tg-g');
        return { imgs: vis('.tg-img').length, nums: v.length, px: [...new Set(v.map((x) => Math.round(x.getBoundingClientRect().height * 10) / 10))] }; });
      if (tag !== 'mae' && r.imgs !== r.nums) { ng++; console.log('NG', nm, n, '数字の無い絵がある'); }
      console.log(nm, n, JSON.stringify(r));
    };
    // 技を1つずつ押して、絵の数字と、その画面の「消費ガッツ」の字を比べる
    const same = async (n, cell, txt) => { if (tag === 'mae') return; const r = await pg.evaluate(async ([cell, txt]) => { const bad = []; let c = 0; for (const b of [...document.querySelectorAll(cell)]) { b.click(); await new Promise((f) => setTimeout(f, 60)); const g = b.querySelector('.tg-g'); const row = [...document.querySelectorAll(txt)].filter((x) => x.innerText.includes('消費ガッツ')).pop(); const t = row ? row.innerText.replace(/\D/g, '') : 'なし'; c++; if (!g || g.dataset.tgG !== t) bad.push(`${g ? g.dataset.tgG : 'なし'}≠${t}`); } return { c, bad }; }, [cell, txt]); if (!r.c || r.bad.length) { ng++; console.log('NG', nm, n, '数字が字と違う', r.bad.join(' ')); } else console.log(nm, n, `${r.c}技とも、絵の数字=「消費ガッツ」の字`); };
    const click = async (sel, txt) => { const ok = await pg.evaluate(([sel, txt]) => { const b = [...document.querySelectorAll(sel)].find((x) => !txt || x.innerText.replace(/\s/g, '').startsWith(txt)); if (!b) return false; b.scrollIntoView({ block: 'nearest' }); b.click(); return true; }, [sel, txt]); if (!ok) { ng++; console.log('NG', nm, kind, 'が押せない', sel, txt || ''); } await pg.waitForTimeout(500); return ok; };
    if (kind === 'dex') {
      await pg.evaluate(() => { window.__MSX_BOUT_KEEP = true; document.querySelector('#root').style.display = 'none'; const d = document.createElement('div'); d.id = 'walk'; d.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0b1020'; document.body.append(d); window.__rt = ReactDOM.createRoot(d); const all = dexMonsterList().map((m) => m.id);
        ReactDOM.flushSync(() => window.__rt.render(React.createElement(MonsterAttackPreviewScreen, { dexMonsterId: 'KenshiMocchi', dexAttackPreview: null, unlockedMonsterIds: all, masuMons: [], dexColorKey: null, onMissing() {}, onBackToDetail() {}, onStopPreview() {}, onPlayPreview() {} })));
        [...document.querySelectorAll('#walk .dxm-seg button')].find((b) => b.textContent.includes('サクセス')).click(); });
      await pg.waitForSelector('#walk [data-dex-monsuc-tech]'); await pg.waitForSelector('[data-dex-monsuc-stage=live]', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(700); await shot('zukan'); for (const d of [0, 1, 2, 3]) { await pg.click(`[data-dex-monsuc-dist="${d}"]`); await pg.waitForTimeout(150); await same('zukan', '#walk [data-dex-monsuc-tech]', '#walk .dxm-gr span'); }
      await pg.evaluate(() => { window.__rt.render(React.createElement('div', { style: { padding: 12 } }, React.createElement(DexMonsucDoor, { mon: ALL_PLAYER_MONSTERS.KenshiMocchi, dexMonsterId: 'KenshiMocchi', monId: 'KenshiMocchi', id: 'KenshiMocchi', onOpen() {} }))); }); await pg.waitForTimeout(500); await shot('tobira');
    } else {
      await pg.evaluate(async ({ kind, mk }) => {
        if (kind === 'box') { const st = { life: 600, pow: 700, wise: 400, hit: 500, eva: 450, tough: 650 }; localStorage.setItem('mh_monsuc_box_v1', JSON.stringify({ v: 1, cap: 30, memory: [], mons: [{ id: 'b1', species: 'Snegurochka', nick: 'スネ', colors: [], gen: 1, st, techs: [], mast: [], fav: ['pow', 'tough'], coach: 'mua', loy: 80, pop: 60, lv: 8, rank: 'A', grade: 'A2', score: 11800, raised: true, assists: [], titles: [] }] })); }
        else { const run = await new Function(`return (${mk})`)()(kind); localStorage.setItem('mh_monsuc_run_v1', JSON.stringify(run)); }
        const el = document.createElement('div'); document.body.append(el); ReactDOM.createRoot(el).render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: false }));
      }, { kind, mk });
      await pg.waitForSelector('[data-msx-view="home"]', { timeout: 30000 }); await pg.waitForTimeout(600);
      if (kind === 'box') { await click('[data-msx-r3-openbox]'); await click('[data-msx-r3-mmlist]'); await click('[data-msx-r3-boxmon="b1"]'); await click('[data-msx-detail-btab="tech"]'); await shot('hyou'); await same('hyou', '[data-msx-tech]', '.msx-md-kv');
        await pg.evaluate(() => { const el = document.createElement('div'); el.id = 'er'; document.body.append(el); const SUC = msxSuc.SUC; ReactDOM.createRoot(el).render(React.createElement('div', { className: 'msx', style: { position: 'fixed', inset: 0, zIndex: 9999 } }, React.createElement(MsxMonDetail, { species: 'Snegurochka', name: 'スネグーラチカ', st: { life: 100, pow: 100, wise: 100, hit: 100, eva: 100, tough: 100 }, apt: ['C', 'C', 'C', 'C', 'C', 'C'], type: 2, peak: '', grades: ['C', 'C', 'C', 'C'], known: [], power: 500, rank: 'E', SUC, pick: { sel: {}, locked: () => false, onPick() {} }, onClose() {} }))); }); await pg.waitForTimeout(500);
        await pg.evaluate(() => { const c = document.querySelector('#er [data-msx-alt]'); if (c) c.closest('button').click(); }); await pg.waitForTimeout(300); await click('#er [data-msx-alt-open]'); await pg.evaluate(() => document.querySelectorAll('#er .msx-md-tg').forEach((x) => { x.style.visibility = ''; })); await shot('erabi'); { const r = await pg.evaluate(() => [...document.querySelectorAll('.msx-tpk')].map((x) => [x.querySelector('.tg-g') && x.querySelector('.tg-g').dataset.tgG, (x.innerText.match(/消費ガッツ\s*(\d+)/) || [])[1]])); if (tag !== 'mae' && (!r.length || r.some(([a, b]) => a !== b))) { ng++; console.log('NG', nm, 'erabi', JSON.stringify(r)); } }
      } else {
        await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /つづき|続き/.test(x.innerText)); if (b) b.click(); }); await pg.waitForTimeout(900);
        await click('.v-p,button', '修行'); await pg.waitForTimeout(500);
        if (kind === 'mid') { await pg.evaluate(() => { const c = document.querySelector('.q-cell.ok'); if (c) c.click(); const l = document.querySelector('[data-msx-r3-techlist]'); if (l) l.scrollIntoView({ block: 'end' }); }); await shot('shugyo'); await same('shugyo', '[data-msx-r3-tech]', '.q-td-rows .kv'); }
        else { for (const n of [0, 1]) { await pg.evaluate((n) => { const c = document.querySelectorAll('.q-cell.ok')[n]; if (c) c.click(); }, n); await pg.waitForTimeout(250); await pg.evaluate((n) => { const b = [...document.querySelectorAll('.q-td-act button')].find((x) => x.innerText.includes(n ? '2つ目に入れる' : '1つ目に入れる')); if (b) b.click(); }, n); await pg.waitForTimeout(250); }
          await click('[data-msx-r3-shugyo]'); await pg.waitForSelector('[data-msx-qlot] .ql', { timeout: 20000 }).catch(() => { ng++; console.log('NG', nm, 'くじが出ない'); }); await pg.waitForTimeout(1500); await shot('kuji'); await pg.waitForSelector('[data-msx-r3-qri]', { timeout: 20000 }).catch(() => {}); await shot('kekka'); }
      }
    }
    await pg.context().close();
  })));
  await br.close(); console.log(ng ? `NG ${ng}件` : 'OK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
