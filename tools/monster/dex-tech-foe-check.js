#!/usr/bin/env node
// 図鑑の技の画面(モンヒロサクセス)の「相手」選び(2026-12-25 社長「好きな子を選べる」r1223-799)。
//   node tools/monster/dex-tech-foe-check.js      (約50秒)
//   見る物: 何も無い・壊れている・もう選べない時は今までの相手 / 出会っていない子は並ばない / 選んだ物の絵が読めない時は今までの相手とスタジアム / 選ぶと舞台と保存が替わり、次も同じ / どの相手・間合いでも、立っている2体がボタンに重ならない / 動きを減らす端末ではボタンを出さない
'use strict'; const path = require('path'), ROOT = process.env.MH_ROOT || path.resolve(__dirname, '../..'), lib = require('../battle/lib/tactics-battle-page'), KEY = 'mh_dex_tech_foe_v1';
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  const P = Number(process.env.PORT) || 8952, server = await lib.serve(ROOT, P), br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [];
  const open = async (w, h, o = {}) => { const pg = await (await br.newContext({ viewport: { width: w, height: h }, reducedMotion: o.calm ? 'reduce' : 'no-preference', serviceWorkers: o.off ? 'block' : 'allow' })).newPage(); pg.on('pageerror', (e) => errors.push(e.message.slice(0, 160))); await pg.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort());
    await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof DexMonsucTechs === 'function' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 90000 });
    await pg.evaluate(() => { window.__MSX_BOUT_KEEP = true; document.querySelector('#root').style.display = 'none'; const h = document.createElement('div'); h.id = 'walk'; h.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0b1020'; document.body.append(h); window.__rt = ReactDOM.createRoot(h); }); return pg; }; // eslint-disable-line no-undef
  const show = async (pg, sp, ids, raw, live = true) => { await pg.evaluate(([sp, ids, raw, KEY]) => { if (raw !== undefined) { if (raw === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, raw); } window.__k = (window.__k || 0) + 1; ReactDOM.flushSync(() => window.__rt.render(React.createElement(MonsterAttackPreviewScreen, { key: window.__k, dexMonsterId: sp, dexAttackPreview: null, unlockedMonsterIds: ids, masuMons: [], dexColorKey: null, onMissing() {}, onBackToDetail() {}, onStopPreview() {}, onPlayPreview() {} }))); [...document.querySelectorAll('#walk .dxm-seg button')].find((b) => b.textContent.includes('サクセス')).click(); }, [sp, ids, raw, KEY]); // eslint-disable-line no-undef
    if (live) await pg.waitForSelector('[data-dex-foe-open]', { timeout: 30000 }); else await pg.waitForTimeout(1500); };
  const foeName = (pg) => pg.evaluate(() => (document.querySelector('[data-dex-foe-open]').getAttribute('aria-label').match(/いまは(.*)\)/) || [])[1]);
  // 押したあと、技が始まるのを待つ。時計ではなく進んだコマで数える(60コマ進んでも始まらなければ赤。下の「測る」と同じ理由)
  const techOut = (pg) => pg.evaluate(async () => { const t0 = performance.now(), on = () => { const g = window.__msxFx, r = g && g.row0(); return !!r && ['move', 'tech'].includes(r.e.ev); }; let raf = 0, go = true; const tick = () => { raf++; if (go) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    while (!on() && raf <= 60 && performance.now() - t0 < 20000) await new Promise((ok) => setTimeout(ok, 16)); go = false; return on(); });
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
      await pg.click('[data-dex-monsuc-dist="1"]'); check('替えたあとも技が出る', await techOut(pg));
      check('選んだ相手を覚える', (await pg.evaluate((k) => localStorage.getItem(k), KEY)) === '"Ark"'); await show(pg, 'Suezo', ids); check('ほかの子の画面でも同じ相手', (await foeName(pg)) === ark);
      // 会場(r1223-803)。無い値は 'null' で置く(読む側では「無い」と同じ)
      const V = 'mh_dex_tech_venue_v1', venueNow = () => pg.evaluate(() => document.querySelector('#walk .mbx').dataset.mbx), setV = (raw) => pg.evaluate(([k, v]) => localStorage.setItem(k, v), [V, raw]);
      await show(pg, 'Mocchi', ids); check('会場: 何も選んでいなければ、今までのスタジアム', (await pg.evaluate((k) => localStorage.getItem(k), V)) === null && (await venueNow()) === 'stadium', await venueNow());
      for (const [raw, what] of [['{こわれた', '壊れた保存'], ['["cup"]', '形の違う保存'], ['"nowhere"', '知らない会場'], ['"constructor"', '変な名前']]) { await setV(raw); await show(pg, 'Mocchi', ids); check(`会場: ${what}なら、今までのスタジアム`, (await venueNow()) === 'stadium', await venueNow()); }
      check('会場: 知らない名前の保存を、書き直したり消したりしない', (await pg.evaluate((k) => localStorage.getItem(k), V)) === '"constructor"');
      const got = new Set(); pg.on('request', (r) => { const m = r.url().match(/success\/bout\/([^/]+)\/[^/]+\.webp/); if (m && m[1] !== 'thumb') got.add(m[1]); }); await setV('"hero"'); await show(pg, 'Mocchi', ids); check('会場: 覚えている会場で始まる', (await venueNow()) === 'hero');
      await pg.click('[data-dex-foe-open]'); await pg.click('[data-dex-set-tab="venue"]'); const vl = await pg.$$eval('[data-dex-venue]', (e) => e.map((x) => [x.dataset.dexVenue, x.getAttribute('aria-pressed')])), all8 = await pg.evaluate(() => Object.keys(MSX_BOUT_VENUES)); // eslint-disable-line no-undef
      check('会場: 試合の8つが全部並び、いまの会場が分かる', vl.length === 8 && vl.map((x) => x[0]).sort().join() === all8.sort().join() && vl.filter((x) => x[1] === 'true').map((x) => x[0]).join() === 'hero', vl.map((x) => x[0]).join());
      check('会場: 小さな絵が全部読める', await pg.waitForFunction(() => { const e = [...document.querySelectorAll('[data-dex-venue] img')]; return e.length === 8 && e.every((x) => x.complete && x.naturalWidth > 0); }, null, { timeout: 20000, polling: 100 }).then(() => true, () => false));
      await pg.click('[data-dex-venue="summit"]'); await pg.waitForSelector('[data-dex-foe-open]', { timeout: 30000 }); check('会場: 選ぶと窓が閉じて舞台が替わり、相手はそのまま', (await pg.$$('[data-dex-venue]')).length === 0 && (await venueNow()) === 'summit' && (await foeName(pg)) === ark);
      check('会場: 絵は選んだ物だけ読む', [...got].sort().join() === 'hero,summit', [...got].join()); await pg.click('[data-dex-monsuc-dist="1"]'); check('会場: 替えたあとも技が出る', await techOut(pg));
      check('会場: 選んだ会場を覚える', (await pg.evaluate((k) => localStorage.getItem(k), V)) === '"summit"'); await show(pg, 'Suezo', ids); check('会場: ほかの子の画面でも同じ会場', (await venueNow()) === 'summit');
      // 選んだ物の絵が読めない時(通信が切れた時)。相手と会場を別々に止める
      for (const [what, foe9, venue9, stop] of [['相手', 'Ark', 'hero', null], ['会場', 'Ark', 'summit', /success\/bout\/summit\//]]) {
        const off = await open(390, 844, { off: true }); /* Service Worker を通すと、止めたつもりの絵が渡ってしまう */ let hit = 0; await off.evaluate(([k, f, v, w]) => { localStorage.setItem(k, JSON.stringify(f)); localStorage.setItem(v, JSON.stringify(w)); }, [KEY, foe9, V, venue9]);
        const src = stop ? null : await off.evaluate((f) => msaStandSrc(f).split('?')[0].split('/').pop(), foe9); await off.route((u) => (stop ? stop.test(u.href) : u.href.includes(src)), (r) => { hit++; r.abort(); }); // eslint-disable-line no-undef
        await show(off, 'Mocchi', ids); const now9 = await off.evaluate(() => document.querySelector('#walk .mbx').dataset.mbx), keep = await off.evaluate(([a, b]) => [localStorage.getItem(a), localStorage.getItem(b)].join(), [KEY, V]);
        check(`${what}の絵が読めない時は、今までの相手とスタジアムで動く`, hit > 0 && (await foeName(off)) === golem && now9 === 'stadium', `${await foeName(off)}・${now9}・止めた絵 ${hit}`); check(`${what}の絵が読めない時も、選んだ物の保存はそのまま`, keep === `"${foe9}","${venue9}"`, keep);
        await off.click('[data-dex-foe-open]'); await off.click(stop ? '[data-dex-set-tab="venue"]' : '[data-dex-foe="Suezo"]'); if (stop) await off.click('[data-dex-venue="cup"]'); await off.waitForTimeout(300); await off.waitForSelector('[data-dex-foe-open]', { timeout: 30000 });
        check(`${what}を読める物に替えると、選んだ物で出る`, stop ? (await off.evaluate(() => document.querySelector('#walk .mbx').dataset.mbx)) === 'cup' && (await foeName(off)) === ark : (await foeName(off)) === (await nm('Suezo'))); await off.close(); }
      const calm = await open(390, 844, { calm: true }); await show(calm, 'Mocchi', ids, null, false); check('動きを減らす端末では、相手のボタンを出さない', (await calm.$$('[data-dex-foe-open]')).length === 0 && (await calm.$$('[data-dex-monsuc-stage="still"]')).length === 1);
    };
    const over = async ([w, h]) => { // 立っている2体の枠(舞台が測る spots)と、ボタンの見える所
      const pg = await open(w, h), all = await pg.evaluate(() => dexMonsterList().map((m) => m.id).filter(dexMonsucHas)); // eslint-disable-line no-undef
      const bad = [], xs = []; let n = 0, slow = 0, lost = false; // lost: 1度測れなければ、この大きさはそこで止める(残りも待つと時間切れになり、理由が残らない)
      for (const foe of all) { if (lost) break; await show(pg, 'Mocchi', all, JSON.stringify(foe)); await pg.waitForTimeout(80); for (const d of [0, 3]) { // いちばん近い時と遠い時(右端に寄る)
        if (d) await pg.evaluate(() => { const e = { r: 1, d: 3, ga: 50, gb: 50, ev: 'stand', aHp: [1000], bHp: [1000], aMoves: [[]], bMoves: [[]] }; window.__msxFx.row({ log: [e, e], frames: ambwFramesOf([e, e]), pos: 1, e, fx: {}, hitMs: 0, total: 900, tier: 1, ended: false, win: null, at: performance.now() }); }); // eslint-disable-line no-undef
        const s = await pg.evaluate(async () => { await new Promise((ok) => setTimeout(ok, 200)); const g = window.__msxFx, t0 = performance.now(); let raf = 0, go = true; const tick = () => { raf++; if (go) requestAnimationFrame(tick); }; requestAnimationFrame(tick); for (const k in g.spots) delete g.spots[k]; 
          // 待つ長さは、時計ではなく、画面が進んだコマで数える(60コマ描いても測れなければ赤)。混んだ機械では、舞台を開いた直後に画面が1秒を超えて1コマも進まない事があり、時計で約1秒と切ると、描く前に赤になっていた(2026-12-26)。止まったままなら20秒で赤
          while (!(g.spots.A && g.spots.B) && raf <= 60 && performance.now() - t0 < 20000) await new Promise((ok) => setTimeout(ok, 16));
          go = false; const open = document.querySelector('[data-dex-foe-open]');
          if (!(open && g.spots.A && g.spots.B)) return { why: [`${['A', 'B'].filter((k) => !g.spots[k]).join('と') || 'ボタン'} 測れない`, `舞台は${g === window.__msxFx ? '同じ' : '作り直された'}`, `描画面は${g.ok() ? '生きている' : '失われた'}`, `${Math.round(performance.now() - t0)}ms待った`, `画面は${raf}コマ`, open ? (open.getAttribute('aria-label').match(/いまは.*(?=\))/) || [''])[0] : 'ボタンが無い'].join('・') }; // 次に赤になった時の手がかり
          const b = open.getBoundingClientRect(), c = document.querySelector('#walk .mbx canvas').getBoundingClientRect(); const z = c.width / document.querySelector('#walk .mbx canvas').clientWidth; /* 舞台は試合の寸法で描いて縮めてある */ return { b: [b.left - c.left, b.top - c.top, b.right - c.left, b.bottom - c.top].map((v) => v / z), A: g.spots.A, B: g.spots.B, ms: performance.now() - t0 }; }); n++; slow = Math.max(slow, s.ms || 0); if (s.why) { bad.push(`${foe} 間合い${d} ${s.why}`); lost = true; break; }
        for (const k of ['A', 'B']) { const t = s[k], x = Math.min(s.b[2], t[2]) - Math.max(s.b[0], t[0]), y = Math.min(s.b[3], t[3]) - Math.max(s.b[1], t[1]); if (x > 1 && y > 1) bad.push(`${foe} 間合い${d} ${k} ${Math.round(x)}×${Math.round(y)}`); } xs[d ? 1 : 0] = s.B; } if (!lost && !(xs[1].slice(0, 4).reduce((t, v, i) => t + Math.abs(v - xs[0][i]), 0) > w * 0.05)) bad.push(`${foe} 間合いを替えても相手が動いていない(測れていない)`); }
      check(`${w}×${h}: どの相手でも、立っている2体がボタンに重ならない`, n > 50 && !bad.length, bad.slice(0, 8).join(' / ') || `${n}通り・測るまで最長 ${Math.round(slow)}ms`); };
    await Promise.all([logic(), ...[[320, 568], [390, 844], [568, 320], [844, 390]].map(over)]);
    check('エラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await br.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
