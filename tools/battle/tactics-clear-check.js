#!/usr/bin/env node
// タクティクスバトルの戦いの画面を分かりやすくした形(71-tactics-clear.jsx・公開の印は全画面の一新と同じで切)を実際のブラウザで測る。
//   node tools/battle/tactics-clear-check.js [--shots <フォルダ>] [--sizes 390x844,320x568,844x390,568x320]
// 見本と決めごと: docs/progress/tactics-clear-2026-12-22/README.md
// 場面: (a) 味方4体 / (b) カードを1枚選んで置いた所。大きさごとに別のページで同時に開く
// 測ること: ① 押せる物は 44px 以上(見た目が低い物は ::after で広げた範囲)・となりの押せる物と重ならない
//   ② 戦いの字は 10px 以上 ③ 字が枠の外へ出ない(味方の枠・予告・見出し) ④ 見出し・枠・手札・行動のボタンが画面の中
//   ⑤ 味方の絵がいまの箱(58px)以上で、頭が枠の上へ出ない ⑥ 舞台の低い画面(縦320・横)で、合計ダメージが敵の絵の真ん中に乗らない
//   ⑦ 端末の印が無い時は、公開の印のとおり(切なら新しい形の物が1つも出ない・入なら新しい形が出る)
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', '..');
const { openTacticsBattle } = require('./lib/tactics-battle-page');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SHOTS = opt('--shots', ''), SIZES = opt('--sizes', '390x844,320x568,844x390,568x320').split(',').map((s) => s.split('x').map(Number));
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// WAVE 1 は1体なので、画面の state だけを4体に差し替える(ゲームのコードは変えない)
const stage4 = () => {
  const el = document.getElementById('root'), key = Object.keys(el).find((k) => k.startsWith('__reactContainer'));
  const hooks = [], seen = new Set(), stack = [el[key]];
  while (stack.length) { const f = stack.pop(); if (!f || seen.has(f)) continue; seen.add(f);
    if (typeof f.type === 'function' && f.memoizedState) { let h = f.memoizedState, i = 0; while (h && i++ < 3000) { if (h.queue && h.queue.dispatch) hooks.push(h); h = h.next; } }
    if (f.child) stack.push(f.child); if (f.sibling) stack.push(f.sibling); }
  const find = (ok) => hooks.find((h) => { try { return ok(h.memoizedState); } catch { return false; } });
  const units = find((v) => Array.isArray(v) && v.length === 4 && v.some((u) => u && 'maxGuts' in u && 'hp' in u));
  const slots = find((v) => Array.isArray(v) && v.length === 4 && v.filter(Boolean).length === 1 && v.some((u) => u && u.id && u.name && !('maxGuts' in u)));
  if (!units || !slots) return '画面の state が見つからない';
  const mon = slots.memoizedState.find(Boolean), unit = units.memoizedState.find(Boolean);
  const names = ['スネグーラチカ', 'オボロゲソウ', 'ザン', 'メルホイップ'];
  slots.queue.dispatch(slots.memoizedState.map((s, i) => s || { ...mon, name: names[i], masuId: null }));
  units.queue.dispatch(units.memoizedState.map((u, i) => u || { ...unit, name: names[i], hp: 1234, maxHp: 1888, guts: 142, maxGuts: 188 }));
  return '';
};
const measure = () => {
  const bad = [], R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0; };
  const base = document.querySelector('[data-tactics-clear]');
  if (!base) return { bad: ['新しい形が出ていない'] };
  const name = (e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 12);
  const hit = (e) => { const r = R(e), a = getComputedStyle(e, '::after'); if (a.content === 'none' || a.position !== 'absolute' || a.display === 'none') return r;
    const px = (v) => parseFloat(v) || 0, bt = px(getComputedStyle(e).borderTopWidth), bl = px(getComputedStyle(e).borderLeftWidth); if (a.pointerEvents === 'none') return r;
    const t = r.t + bt + px(a.top), l = r.l + bl + px(a.left), w = px(a.width), h = px(a.height); return { l: Math.min(l, r.l), t: Math.min(t, r.t), r: Math.max(l + w, r.r), b: Math.max(t + h, r.b), get w() { return this.r - this.l; }, get h() { return this.b - this.t; } }; };
  const taps = [...base.querySelectorAll('button,[role="button"]')].filter((e) => vis(e) && !e.closest('[data-tactics-ex-intro]') && e.getAttribute('data-enemy-ring') === null).map((e) => ({ e, r: hit(e), n: name(e) }));
  taps.forEach(({ r, n }) => { if (r.w < 43.5 || r.h < 43.5) bad.push(`小さい「${n}」${Math.round(r.w)}×${Math.round(r.h)}`); });
  let small = '';
  taps.forEach((a, i) => taps.slice(i + 1).forEach((b) => { if (a.e.contains(b.e) || b.e.contains(a.e)) return;
    const card = (e) => e.closest('[data-tc-cards]'); if (card(a.e) && card(b.e)) { if (a.e.parentElement === b.e.parentElement) return; }
    const x = Math.min(a.r.r, b.r.r) - Math.max(a.r.l, b.r.l), y = Math.min(a.r.b, b.r.b) - Math.max(a.r.t, b.r.t), slack = card(a.e) || card(b.e) ? 8 : 1.5;
    if (x > slack && y > slack) bad.push(`重なる「${a.n}」と「${b.n}」${Math.round(x)}×${Math.round(y)}`); }));
  let min = 99;
  base.querySelectorAll('*').forEach((e) => { if (e.closest('[data-enemy-popups],.tc-debug,svg') || !vis(e)) return; const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) return;
    const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < min) { min = fs; small = e.textContent.trim().slice(0, 10); }
    const box = e.closest('.tc-hit,.tc-chip,.tc-name,.tc-int,.tc-rail>span,.tc-top .tc-stone,.tc-act .tc-stone,.tc-go,.tc-strip,.tc-foe'); if (box) { const g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), b = R(box); if (a.left < b.l - 1.5 || a.right > b.r + 1.5) { if (getComputedStyle(e).textOverflow !== 'ellipsis') bad.push(`はみ出す「${e.textContent.trim().slice(0, 12)}」${Math.round(a.width)}>${Math.round(b.w)}`); } } });
  if (min < 10) bad.push(`小さい字 ${min}px「${small}」`);
  ['.tc-top', '[data-enemy-bar]', '.tc-int', '.tc-rail', '[data-tactics-debug-layout]', '[data-tc-cards]', '.tc-act'].forEach((q) => { const e = base.querySelector(q); if (!e) { bad.push(`無い ${q}`); return; } const r = R(e); if (r.l < -1 || r.t < -1 || r.r > innerWidth + 1 || r.b > innerHeight + 1) bad.push(`画面の外 ${q} 下${Math.round(r.b)}`); });
  let art = 999;
  base.querySelectorAll('[data-tactics-attack-image]').forEach((e) => { const s = e.closest('[data-slot-index]'); if (!s || s.hasAttribute('data-slot-empty')) return; art = Math.min(art, e.offsetHeight); if (R(e).t < R(s).t - 3) bad.push(`絵${s.dataset.slotIndex}が枠の上へ ${Math.round(R(s).t - R(e).t)}px`); });
  if (art < 58) bad.push(`味方の絵 ${art}px(いま 58px)`);
  const stage = R(base.querySelector('[data-battle-stage]')), foe = base.querySelector('[data-enemy-art-box],[data-moo-slot]'), total = base.querySelector('.tc-total');
  if (total && foe && innerHeight < 700) { const f = R(foe), t = R(total), cx = (f.l + f.r) / 2; if (t.l < cx + 8 && t.r > cx - 8 && t.t < (f.t + f.b) / 2 + 6) bad.push('合計ダメージが敵の真ん中に乗る'); }
  return { bad: [...new Set(bad)], stage: Math.round(stage.h), foe: foe ? Math.round(R(foe).h) : 0, art, min };
};
const open = (w, h, port, on) => openTacticsBattle({ root, port, viewport: { width: w, height: h }, mobile: true, storage: on ? { mh_home_refresh_preview_proto: '1' } : {} });
const run = async ([w, h], k) => {
  const r = await open(w, h, 9120 + k, true); const at = `${w}×${h}`;
  if (r.skip) { console.log(`SKIP: ${r.skip}`); return; }
  try {
    if (!r.inBattle) { check(`${at}: 戦いが開く`, false); return; }
    const p = r.page; await p.waitForTimeout(1200);
    for (let i = 0; i < 3; i++) { await p.evaluate(() => document.querySelector('[aria-label="この案内を閉じる"],[aria-label="この知らせを閉じる"]')?.click()); await p.waitForTimeout(250); }
    const why = await p.evaluate(stage4); check(`${at}: 味方4体にできる`, !why, why); await p.waitForTimeout(900);
    for (const sc of ['a', 'b']) {
      if (sc === 'b') { // カードは指の動きで受けるので、click() でなく本物のタップで選ぶ。どのカードも選べない手札のときは、選べる物をどれか
        const q = '[data-hand-card][data-card-usable="true"]', atk = `${q}:is([data-card-type="atk"],[data-card-type="range_atk"],[data-card-type="unique"])`;
        const n = await p.locator(atk).count(); await p.locator(n ? atk : q).first().click({ force: true }); await p.waitForTimeout(600);
        if (await p.locator('[data-slot-assignable="true"]').count()) { await p.locator('[data-slot-assignable="true"]').first().click({ force: true }); await p.waitForTimeout(800); }
        const used = await p.evaluate(() => document.querySelector('[data-battle-card-count]')?.getAttribute('aria-label')); check(`${at}: カードを1枚置ける`, /カード 1\//.test(used || ''), used);
      }
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `clear-${w}x${h}-${sc}.png`) }); }
      const m = await p.evaluate(measure);
      check(`${at} (${sc}) 舞台${m.stage}px・敵${m.foe}px・味方の絵${m.art}px・いちばん小さい字${m.min}px`, !m.bad.length, m.bad.slice(0, 8).join(' / '));
    }
    for (const [sel, sheet] of [['[data-tactics-clear-wave]', 'wave'], ['[data-tactics-clear-look]', 'look'], ['[data-battle-buff-toggle]', 'buffs'], ['button[data-enemy-intent]', 'intent']]) {
      const has = await p.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sel); if (!has) continue;
      await p.waitForTimeout(250); check(`${at}: 押すと窓が開く(${sheet})`, await p.evaluate((s) => !!document.querySelector(`[data-tactics-clear-sheet="${s}"]`), sheet));
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `clear-${w}x${h}-${sheet}.png`) });
      await p.evaluate(() => [...document.querySelectorAll('[data-tactics-clear-sheet] button')].find((b) => /閉じる/.test(b.textContent))?.click()); await p.waitForTimeout(200);
    }
    // WAVE 10 の敵の名前の赤・低い画面の「BOSS」の札(いまの画面にある知らせ)。最初の WAVE では出ないので、印と札だけ足して見た目を測る
    const lastWave = () => p.evaluate(() => { const row = document.querySelector('.tc-foe-row'), n = row.querySelector('b'); const was = n.hasAttribute('data-last-wave'); n.setAttribute('data-last-wave', 'true'); const t = document.createElement('i'); t.className = 'tc-boss'; t.textContent = 'BOSS'; n.after(t);
      const c = getComputedStyle(n), out = { was, color: c.color, move: c.animationName, boss: t.getBoundingClientRect().width > 0, fit: row.scrollWidth <= row.clientWidth + 1 && n.scrollWidth <= n.clientWidth + 1 }; t.remove(); if (!was) n.removeAttribute('data-last-wave'); return out; });
    const lw = await lastWave(); await p.emulateMedia({ reducedMotion: 'reduce' }); const still = await lastWave(); await p.emulateMedia({ reducedMotion: 'no-preference' });
    check(`${at}: WAVE 10 の敵の名前は赤く点滅し、動きを減らす端末では赤のまま止まる`, !lw.was && lw.color === 'rgb(255, 133, 112)' && lw.move === 'tcLastWave' && still.move === 'none' && still.color === lw.color, JSON.stringify({ lw, still }));
    check(`${at}: 「BOSS」の札は層のゲージが出ない低い画面だけに出て、名前が切れない`, lw.boss === (h <= 640 || (w > h && h <= 520)) && lw.fit, JSON.stringify(lw));
    const errs = (r.errors || []).filter((e) => !/ResizeObserver/.test(e)); check(`${at}: 画面のエラーが出ない`, !errs.length, errs.slice(0, 2).join(' / '));
  } finally { await r.close(); }
};
{ const src = require('fs').readFileSync(path.join(__dirname, '../../monster-hero/src/parts/71-screen-battle.jsx'), 'utf8'); check('敵の名前へ「WAVE 10」と「層のあるボス」を渡している', /<TacticsClearFoeHead[^>]*last=\{wave===10\} bossTag=\{!!infernoShellView\?\.boss\}/.test(src)); }
(async () => {
  const off = async () => { const r = await open(390, 844, 9119, false); if (r.skip) return; try { const s = await r.page.evaluate(() => ({ on: homeRefreshOn(), base: !!document.querySelector('[data-tactics-clear]'), parts: document.querySelectorAll('[class^="tc-"],[class*=" tc-"]').length }));
    check(s.on ? '公開の印が入: 端末の印が無くても、新しい形が出る' : '公開の印が切: 端末の印が無ければ、新しい形の物が1つも出ない', r.inBattle && (s.on ? s.base && s.parts > 20 : !s.base && !s.parts), JSON.stringify(s)); } finally { await r.close(); } };
  await Promise.all([off(), ...SIZES.map(run)]);
  console.log(failed ? `\n${failed} 件 NG` : '\nすべて OK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
