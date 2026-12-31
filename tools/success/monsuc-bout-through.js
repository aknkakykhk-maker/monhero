#!/usr/bin/env node
// モンサクの試合の新しい画面(印 monsucBoutNew)を、登場 → 技 → 大技の名前 → とどめ → 結果 まで通しで流し、字のはみ出しと重なりを見る。時計はこちらで送る(同じ物が撮れる)
//   node tools/success/monsuc-bout-through.js <出す先> [--size 320x568] [--speed x1|x2|x4|hl] [--case base,flip,small,big,dye,long,names,draft,draftflip] [--every 100] [--shots] [--skip 9000] [--all]
//     --case … base = 見本の試合 / flip = 左右を入れ替えた試合(右の相手が大技でとどめ・負け)/ small・big = 小さい子どうし・大きい子どうし / dye = 染めた子どうし / long = 名前の長い子どうし / names = 名前の長い技どうし / draft = 技の作り込みの済んでいない子(技だけ今の演出)
//     --film … --every ごとのコマを全部残す(つないで動画にする)
//     --shots … 場面ごと(行の始まり・大技の帯・当たり・結果)の写真も撮る / --skip ms … その時刻に「飛ばす」を押す / --calm reduce|minimal … 動きを抑える設定 / 演出の量「最軽量」
//     --old … 今までの画面 / --all … 一瞬だけの重なりも全部出す
'use strict';
const fs = require('fs'); const path = require('path'); const ROOT = path.resolve(__dirname, '..', '..'); const lib = require('../battle/lib/tactics-battle-page');
const args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; }; const has = (k) => args.includes(k);
const OUT = path.resolve(args[0]); const [W, H] = opt('--size', '390x844').split('x').map(Number); const SPEED = opt('--speed', 'x1'); const EVERY = Number(opt('--every', 100)); const SKIP = Number(opt('--skip', 0)); const OLD = has('--old'); const CALM = opt('--calm', '');
const CASES = { base: {}, flip: { flip: true }, draft: { a: 'Kuromy', draft: true }, draftflip: { flip: true, b: 'Kuromy', draft: true }, small: { a: 'Suezo', b: 'Mocchi' }, big: { a: 'Golem', b: 'Golem', flip: true }, dye: { ca: ['custom:210:70:85', 'custom:120:60:70', null], cb: ['custom:20:80:60', 'custom:280:70:60', null], a: 'Mocchi', b: 'Mocchi' }, long: { na: 'けんしもちまる', nb: 'ゴウリキマスター' }, names: { a: 'KenshiMocchi', b: 'Pandora', techs: { A: ['スターバースト・ストリーム', 'ホリゾンタル・スクエア', 'ヴォーパル・ストライク', 'デュアル・サーキュラー'], B: ['ノヴァコズミックバン', 'カオスファイトクラウド', 'ホーリーライトニング', 'アストラルクロスレイ'] } } };

/* global React, ReactDOM, MonsucArena, ASSISTANT_MASMON_TECHS, MSC_CSS */
// 同じ記録の左右を入れ替える
const mount = (o) => {
  let log = JSON.parse(JSON.stringify(window.__boutLog)); const sw = (s) => (s === 'A' ? 'B' : s === 'B' ? 'A' : s);
  if (o.flip) log = log.map((r) => { const q = { ...r, ga: r.gb, gb: r.ga }; if (r.side) q.side = sw(r.side); if (r.winner) q.winner = sw(r.winner); if (r.ev === 'start') { q.aHp = r.bHp; q.bHp = r.aHp; q.aMoves = r.bMoves; q.bMoves = r.aMoves; } return q; });
  // 技だけ、名前の長い物に替える(当たりはそのまま)
  if (o.techs) { const n = { A: 0, B: 0 }; const find = (s, x) => ASSISTANT_MASMON_TECHS.species[s === 'A' ? o.a : o.b].find((t) => t.name === x); log = log.map((r) => { if (r.ev !== 'tech') return r; const L = o.techs[r.side]; const t = find(r.side, L[n[r.side]++ % L.length]); return { ...r, move: t.id, name: t.name, kind: t.kind }; }); ['A', 'B'].forEach((s) => { log[0][s === 'A' ? 'aMoves' : 'bMoves'] = [o.techs[s].map((x) => { const t = find(s, x); return { ...t, dist: [].concat(t.dist) }; })]; }); }
  const mem = (species, name, v, colors) => ({ members: [{ species, name, lv: 30, ...(colors ? { colors } : {}), stats: Object.fromEntries(window.ASSISTANT_MASMON_BATTLE.STAT_KEYS.map((k) => [k, v])) }] });
  const A = o.a || (o.flip ? 'Golem' : 'Mocchi'); const B = o.b || (o.flip ? 'Mocchi' : 'Golem'); window.__end = 0;
  window.__root = ReactDOM.createRoot(window.__h);
  window.__root.render(React.createElement('div', { className: 'msx msc', 'data-msc-root': '', style: { position: 'absolute', inset: 0, overflow: 'hidden auto', color: '#fff', fontWeight: 700 } }, React.createElement('style', null, MSC_CSS),
    React.createElement(MonsucArena, { s: { id: 'x' }, info: { title: 'さざんか杯', star: 2, venue: 'cup', opp: {} }, input: { catalog: ASSISTANT_MASMON_TECHS }, watch: { r: { log, winner: o.flip ? 'B' : 'A' }, teamA: mem(A, o.na || 'もちまる', 520, o.ca), teamB: mem(B, o.nb || 'ゴウリキ', 430, o.cb) }, onEnd() { window.__end = 1; } })));
};
const look = () => {
  const out = []; const R = document.querySelector('[data-msc-root]'); const st = R && R.querySelector('.msa-stage'); if (!st) return out; const S = st.getBoundingClientRect();
  const vis = (e) => { for (let q = e; q && q !== R; q = q.parentElement) { const c = getComputedStyle(q); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.25) return false; } return true; };
  // 字だけの四角(中の行の枠は数えない)
  const box = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let q = null; while (w.nextNode()) { if (!w.currentNode.textContent.trim() || !vis(w.currentNode.parentElement)) continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); const r = g.getBoundingClientRect(); if (r.width) q = q ? { left: Math.min(q.left, r.left), right: Math.max(q.right, r.right), top: Math.min(q.top, r.top), bottom: Math.max(q.bottom, r.bottom) } : r; } if (!q) return e.getBoundingClientRect(); return { left: q.left, right: q.right, top: q.top, bottom: q.bottom, width: q.right - q.left, height: q.bottom - q.top }; }; const t = (e) => e.textContent.trim().slice(0, 18);
  const get = (q, whole) => [...R.querySelectorAll(q)].filter((e) => e.textContent.trim() && vis(e)).map((e) => ({ e, q, r: whole ? e.getBoundingClientRect() : box(e) })).filter((x) => x.r.width > 1);
  const cut = R.querySelector('.msa-cut'); if (cut && vis(cut)) { const cb = cut.querySelector('.cb'); if (cb && Math.abs(new DOMMatrix(getComputedStyle(cb).transform).e) > 2) return out; /* 帯が横から入る・抜ける途中は見ない */ get('.msa-cut .ct b').concat(get('.msa-cut .ct small')).forEach((x) => { if (x.r.right > S.right - 2 || x.r.left < S.left + 2) out.push(`大技の帯の字が外へ「${t(x.e)}」`); }); return out; }
  const num = get('.mbx-num'); const L = [...num, ...get('.mbx-band b'), ...get('.mbx-ko'), ...get('.msa-end>b'), ...get('.msa-end>small', 1), ...get('.mbv-plate', 1), ...get('.mbv-say', 1), ...get('.msa-gt', 1), ...get('.mbv .msa-band', 1), ...get('.mbv-dist span', 1), ...get('.mbv-round', 1), ...get('.mbv-hud .nm'), ...get('.mbv-hud .msa-g', 1), ...get('.msa-endgo', 1), ...get('.msa-critcut b'), ...get('.msa-dmg'), ...get('.msa-ko')]; R.querySelectorAll('.mbv-desk .msa-tn,.mbv-desk .tn2 i').forEach((e) => { const r = box(e); const b = e.closest('button').getBoundingClientRect(); if (r.left < b.left - 1 || r.right > b.right + 1 || r.bottom > b.bottom + 1 || (!e.closest('.tn2') && e.scrollWidth > e.clientWidth + 1)) out.push(`札の技名が切れる「${t(e)}」`); }); R.querySelectorAll('.mbv-plate b').forEach((e) => { if (vis(e) && e.getClientRects().length && e.scrollHeight > parseFloat(getComputedStyle(e).lineHeight) * 1.6) out.push(`技名が折れる「${t(e)}」`); });
  L.forEach((x) => { if (!(/endgo|mbv-say/.test(x.q) && R.querySelector('[data-msc-end]')) && (x.r.left < S.left - 1 || x.r.right > S.right + 1 || x.r.top < S.top - 1 || x.r.bottom > S.bottom + 1)) out.push(`場の外へ出る ${x.q}「${t(x.e)}」`); });
  L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (a.e.contains(b.e) || b.e.contains(a.e) || a.q === b.q && a.q === '.mbx-num' || (/mbx-num/.test(a.q + b.q) && /mbx-band/.test(a.q + b.q) || /msa-dmg|mbv-plate/.test(a.q + b.q) && /critcut/.test(a.q + b.q)) || /mbx-ko/.test(a.q + b.q) && /hud|round/.test(a.q + b.q)) return; if (/msa-endgo/.test(a.q + b.q) && /say/.test(a.q + b.q) === false) return; const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left); const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (w > 3 && h > 4) out.push(`重なり ${a.q}「${t(a.e)}」と ${b.q}「${t(b.e)}」`); }));
  R.querySelectorAll('.mbv-hud .nm').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) out.push(`名前が切れる「${t(e)}」`); });
  return out;
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const P = 9200 + process.pid % 700; await lib.serve(ROOT, P);
  const br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let ng = 0;
  for (const name of opt('--case', 'base').split(',')) {
    const cx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(opt('--dsf', 1)), reducedMotion: CALM === 'reduce' ? 'reduce' : 'no-preference' }); const pg = await cx.newPage(); const seen = new Map(); const err = (s) => { if (!seen.has(s)) seen.set(s, [0, 1]); };
    pg.on('pageerror', (e) => err(`実行時エラー ${String(e.stack || e).slice(0, 300)}`)); await pg.route(/supabase\.co|cdnjs|googleapis|gstatic/, (r) => r.abort()); if (CALM === 'minimal') await pg.addInitScript(() => localStorage.setItem('mh_battle_fx_v1', JSON.stringify({ load: 'MINIMAL' }))); await pg.clock.install();
    await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof MonsucArena === 'function' && typeof ALL_PLAYER_MONSTERS === 'object' && typeof MsxBoutStage === 'function', null, { timeout: 60000 });
    for (const f of ['assistant-masmon-techs.js', 'assistant-masmon-battle.js']) if (!await pg.evaluate((q) => (/techs/.test(q) ? typeof ASSISTANT_MASMON_TECHS !== 'undefined' : !!window.ASSISTANT_MASMON_BATTLE), f)) await pg.addScriptTag({ url: `data/${f}` });
    await pg.addScriptTag({ path: path.join(__dirname, 'bout-fx', 'bout-log.js') });
    await pg.evaluate(([old, keep]) => { window.__MSX_BOUT = !old; window.__MSX_BOUT_KEEP = keep; document.querySelector('#root').style.display = 'none'; const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#1a1530;overflow:hidden'; document.body.append(h); window.__h = h; const a = Audio_; a.fgPlaySeFile = () => Promise.resolve(null); for (const k in a.fgSe) if (typeof a.fgSe[k] === 'function') a.fgSe[k] = () => {};
      const M = new Map(); window.__css = (dt) => { for (const q of document.getAnimations()) { let m = M.get(q); if (m === undefined) { m = 0; try { q.pause(); } catch (_) {} } else m += dt; M.set(q, m); try { q.currentTime = m; } catch (_) {} } }; }, [OLD, !(CASES[name] || {}).draft]); // 作り込みの済んでいない子は、撮る印を切らないと今の演出にならない
    await pg.clock.pauseAt(new Date(Date.now() + 120000)); await pg.evaluate(mount, CASES[name] || {});
    const step = async (ms) => { await pg.clock.runFor(ms); await pg.evaluate((d) => window.__css(d), ms); };
    if (!OLD && !CALM && !(CASES[name] || {}).draft) { let ok = false; for (let i = 0; i < 120 && !ok; i++) { ok = await pg.evaluate(() => !!window.__msxFx); if (!ok) { await step(10); await pg.waitForTimeout(40); } } if (!ok) err('演出が描き始めない'); }
    if (SPEED !== 'x1') await pg.evaluate((s) => { const b = s === 'hl' ? document.querySelector('[data-msc-hl]') : [...document.querySelectorAll('button')].find((q) => q.textContent.trim() === `×${s.slice(1)}`); if (b) b.click(); }, SPEED);
    let t = 0; let done = 0; let posWas = ''; let posAt = 0; let n = 0; let skipped = false; const shot = (k) => pg.screenshot({ path: path.join(OUT, `${W}-${SPEED}-${name}${CALM ? `-${CALM}` : ''}-${k}.jpg`), type: 'jpeg', quality: 88 }); const taken = new Set();
    for (; t < 60000; t += EVERY) {
      for (let q = EVERY; q > 0; q -= 33) await step(Math.min(33, q));
      if (has('--film')) await shot(`film-${String(Math.round(t / EVERY)).padStart(4, '0')}`);
      if (SKIP && !skipped && t >= SKIP) { skipped = true; await pg.evaluate(() => { const b = document.querySelector('[data-msc-skip]'); if (b) b.click(); }); }
      const info = await pg.evaluate((f) => { const R = document.querySelector('[data-msa-pos]'); const c = document.querySelector('.msa-cut'); return { bad: (0, eval)(`(${f})`)(), pos: R ? R.getAttribute('data-msa-pos') : '', end: !!document.querySelector('[data-msc-end]'), cut: !!c, crit: !!document.querySelector('.msa-critcut') && +getComputedStyle(document.querySelector('.msa-critcut')).opacity > 0.9 && !!document.querySelector('.msa-dmg') || [...document.querySelectorAll('.mbx-band')].some((e) => e.style.visibility === 'visible' && [...document.querySelectorAll('.mbx-num')].some((q) => q.style.visibility === 'visible' && q.children.length && +getComputedStyle(q.lastElementChild).opacity > 0.9 && !/scale\([2-9]/.test(q.style.transform))), num: !!document.querySelector('.msa-dmg') || [...document.querySelectorAll('.mbx-num')].some((e) => e.style.visibility === 'visible') }; }, look.toString());
      if (info.pos !== posWas) { posWas = info.pos; posAt = t; }
      for (const b of OLD ? [] : info.bad) { const q = seen.get(b); if (q) q[1]++; else { seen.set(b, [t, 1]); if (seen.size <= 25) await shot(`ng${seen.size}`); } }
      if (has('--shots')) { const k = info.pos === '0' && t - posAt > 400 ? `p0-${Math.floor((t - posAt) / 700)}` : info.end ? (done > 1300 ? 'end2' : done > 600 ? 'end' : '') : info.crit ? `p${info.pos}-crit`  : info.cut && t - posAt >= 400 ? `p${info.pos}-cut` : info.num && !info.cut ? `p${info.pos}-hit` : t - posAt >= 300 && !info.cut ? `p${info.pos}` : ''; if (k && !taken.has(k)) { taken.add(k); await shot(`${String(n++).padStart(2, '0')}-${k}`); } }
      if (info.end) { done += EVERY; if (done > 1500) break; }
    }
    if (!done) err('決着まで進まない'); // 0.5秒より短い物は、飛び出す・弾む動きの途中(知らせるだけ。NG に数えない)
    const long = [...seen].filter(([k, v]) => v[1] * EVERY >= 500 || /^実行時|^演出が|^決着/.test(k)); const quick = seen.size - long.length; await pg.evaluate(() => window.__root.unmount()); await cx.close(); ng += long.length;
    console.log(`${long.length ? 'NG' : 'OK'}: ${W}x${H} ${SPEED} ${name}${CALM ? ` ${CALM}` : ''}(${(t / 1000).toFixed(1)}秒${quick ? `・一瞬だけの重なり ${quick}種` : ''})${(has('--all') ? [...seen] : long).map(([k, v]) => `\n    ${(v[0] / 1000).toFixed(1)}秒から ${v[1]}回 ${k}`).join('')}`);
  }
  await br.close(); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 900)); process.exit(1); });
