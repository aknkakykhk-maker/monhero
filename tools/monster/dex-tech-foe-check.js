#!/usr/bin/env node
// 図鑑の技の画面(モンヒロサクセス)の「相手」選び(2026-12-25 社長「好きな子を選べる」r1223-799)。
//   node tools/monster/dex-tech-foe-check.js      (約50秒)
//   見る物: 何も無い・壊れている・もう選べない時は今までの相手 / 出会っていない子は並ばない / 選ぶと舞台と保存が替わり、次も同じ / どの相手・間合いでも、立っている2体がボタンに重ならない / 動きを減らす端末ではボタンを出さない
'use strict'; const path = require('path'), ROOT = process.env.MH_ROOT || path.resolve(__dirname, '../..'), lib = require('../battle/lib/tactics-battle-page'), KEY = 'mh_dex_tech_foe_v1';
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  const P = Number(process.env.PORT) || 8952, server = await lib.serve(ROOT, P), br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
  const open = async (w, h, o = {}) => { const pg = await (await br.newContext({ viewport: { width: w, height: h }, reducedMotion: o.calm ? 'reduce' : 'no-preference' })).newPage(); pg.on('pageerror', (e) => errors.push(e.message.slice(0, 160))); await pg.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort());
    await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof DexMonsucTechs === 'function' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 90000 });
    await pg.evaluate(() => { window.__MSX_BOUT_KEEP = true; document.querySelector('#root').style.display = 'none'; const h = document.createElement('div'); h.id = 'walk'; h.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0b1020'; document.body.append(h); window.__rt = ReactDOM.createRoot(h); }); return pg; }; // eslint-disable-line no-undef
  const show = async (pg, sp, ids, raw, live = true) => { await pg.evaluate(([sp, ids, raw, KEY]) => { if (raw !== undefined) { if (raw === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, raw); } window.__k = (window.__k || 0) + 1; ReactDOM.flushSync(() => window.__rt.render(React.createElement(MonsterAttackPreviewScreen, { key: window.__k, dexMonsterId: sp, dexAttackPreview: null, unlockedMonsterIds: ids, masuMons: [], dexColorKey: null, onMissing() {}, onBackToDetail() {}, onStopPreview() {}, onPlayPreview() {} }))); [...document.querySelectorAll('#walk .dxm-seg button')].find((b) => b.textContent.includes('サクセス')).click(); }, [sp, ids, raw, KEY]); // eslint-disable-line no-undef
    if (live) await pg.waitForSelector('[data-dex-foe-open]', { timeout: 30000 }); else await pg.waitForTimeout(1500); };
  const foeName = (pg) => pg.evaluate(() => (document.querySelector('[data-dex-foe-open]').getAttribute('aria-label').match(/いまは(.*)\)/) || [])[1]);
  try {
    const logic = async () => {
      const pg = await open(390, 844), ids = ['Mocchi', 'Suezo', 'Ark'], nm = (id) => pg.evaluate((id) => ALL_PLAYER_MONSTERS[id].name, id); // eslint-disable-line no-undef
      const golem = await nm('Golem'), mocchi = await nm('Mocchi'), ark = await nm('Ark');
      for (const [raw, what] of [[null, '保存が無い'], ['{こわれた', '壊れた保存'], ['{"a":1}', '形の違う保存'], ['"NoSuchMonster"', '居ない子'], ['"Zan"', '出会っていない子'], ['"constructor"', '変な名前']]) { await show(pg, 'Mocchi', ids, raw); check(`${what}なら、今までと同じ相手`, (await foeName(pg)) === golem, await foeName(pg)); }
      check('選べない子の保存を、書き直したり消したりしない', (await pg.evaluate((k) => localStorage.getItem(k), KEY)) === '"constructor"');
      await show(pg, 'Golem', ['Golem'], null); check('ゴーレムを見ている時は、今までと同じモッチー', (await foeName(pg)) === mocchi);
      await show(pg, 'Mocchi', ids, null); await pg.click('[data-dex-foe-open]'); const l = await pg.$$eval('[data-dex-foe]', (e) => e.map((x) => [x.dataset.dexFoe, x.getAttribute('aria-pressed')]));
      check('窓に並ぶのは、出会った子(見ている子も)と、今の相手だけ', l.map((x) => x[0]).sort().join() === 'Ark,Golem,Mocchi,Suezo', l.map((x) => x[0]).join()); check('いま選んでいる子が分かる', l.filter((x) => x[1] === 'true').map((x) => x[0]).join() === 'Golem');
      await pg.click('[data-dex-foe="Ark"]'); check('選ぶと窓が閉じる', (await pg.$$('[data-dex-foe]')).length === 0); await pg.waitForSelector('[data-dex-foe-open]', { timeout: 30000 }); check('相手が替わる', (await foeName(pg)) === ark);
      await pg.click('[data-dex-monsuc-dist="1"]'); await pg.waitForTimeout(200); check('替えたあとも技が出る', await pg.evaluate(() => { const g = window.__msxFx; return !!g && ['move', 'tech'].includes(g.row0().e.ev); }));
      check('選んだ相手を覚える', (await pg.evaluate((k) => localStorage.getItem(k), KEY)) === '"Ark"'); await show(pg, 'Suezo', ids); check('ほかの子の画面でも同じ相手', (await foeName(pg)) === ark);
      const calm = await open(390, 844, { calm: true }); await show(calm, 'Mocchi', ids, null, false); check('動きを減らす端末では、相手のボタンを出さない', (await calm.$$('[data-dex-foe-open]')).length === 0 && (await calm.$$('[data-dex-monsuc-stage="still"]')).length === 1);
    };
    const over = async ([w, h]) => { // 立っている2体の枠(舞台が測る spots)と、ボタンの見える所
      const pg = await open(w, h), all = await pg.evaluate(() => dexMonsterList().map((m) => m.id).filter(dexMonsucHas)), bad = [], xs = []; let n = 0; // eslint-disable-line no-undef
      for (const foe of all) { await show(pg, 'Mocchi', all, JSON.stringify(foe)); await pg.waitForTimeout(80); for (const d of [0, 3]) { // いちばん近い時と遠い時(右端に寄る)
        if (d) await pg.evaluate(() => { const e = { r: 1, d: 3, ga: 50, gb: 50, ev: 'stand', aHp: [1000], bHp: [1000], aMoves: [[]], bMoves: [[]] }; window.__msxFx.row({ log: [e, e], frames: ambwFramesOf([e, e]), pos: 1, e, fx: {}, hitMs: 0, total: 900, tier: 1, ended: false, win: null, at: performance.now() }); }); // eslint-disable-line no-undef
        const s = await pg.evaluate(async () => { await new Promise((ok) => setTimeout(ok, 200)); const g = window.__msxFx; for (const k in g.spots) delete g.spots[k]; for (let i = 0; i < 60 && !(g.spots.A && g.spots.B); i++) await new Promise((ok) => setTimeout(ok, 16)); const b = document.querySelector('[data-dex-foe-open]').getBoundingClientRect(), c = document.querySelector('#walk .mbx canvas').getBoundingClientRect(); return { b: [b.left - c.left, b.top - c.top, b.right - c.left, b.bottom - c.top], A: g.spots.A, B: g.spots.B }; }); n++;
        for (const k of ['A', 'B']) { const t = s[k]; if (!t) { bad.push(`${foe} ${k} 測れない`); continue; } const x = Math.min(s.b[2], t[2]) - Math.max(s.b[0], t[0]), y = Math.min(s.b[3], t[3]) - Math.max(s.b[1], t[1]); if (x > 1 && y > 1) bad.push(`${foe} 間合い${d} ${k} ${Math.round(x)}×${Math.round(y)}`); } xs[d ? 1 : 0] = s.B || [0, 0, 0, 0]; } if (!(xs[1].slice(0, 4).reduce((t, v, i) => t + Math.abs(v - xs[0][i]), 0) > w * 0.05)) bad.push(`${foe} 間合いを替えても相手が動いていない(測れていない)`); }
      check(`${w}×${h}: どの相手でも、立っている2体がボタンに重ならない`, n > 50 && !bad.length, bad.slice(0, 8).join(' / ') || `${n}通り`); };
    await Promise.all([logic(), ...[[320, 568], [390, 844], [568, 320], [844, 390]].map(over)]);
    check('エラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await br.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
