#!/usr/bin/env node
// タクティクスプロの戦闘画面(新画面・2×2)を、スマホ縦の 320×568 と 390×844 で開いて「読めるか・押せるか」を測る(2026-12-07 台帳 r1207-002 追記4・追跡表 r1207-011)。
//   node tools/battle/tactics-mobile-layout-check.js [--shots <フォルダ>]
//
// 場面: (a) 味方4体 + 手札5枚 + 敵の連撃の予告 / (b) 札を1枚選んだ直後 / (r) 右寄りの札を選んだ直後 / (c) 助手の案内(EXの初回案内)が出ているあいだ
//       (e) 札を置いて合計DMG の内訳を開いたところ / (d) 全員のガッツが少ない(使えない札に「ゴーレム ⚡35不足」の帯)
//   WAVE 1 は勇者モン1体なので、開いたあとに画面の状態(React の state)だけを差し替えて4体・連撃の予告にする。ゲームのコードは変えない。
// 測ること(どれか1つでも外れたら NG):
//   ① 敵の絵(data-enemy-art-box)が舞台(data-battle-stage)の中に収まる(上下が切れない)
//   ② 予告の帯(data-enemy-intent)が画面の中・1行。技名・狙い・数字が帯の外へ出ない。数字は省略されない
//   ③ 4体の枠の名前・ライフ・ガッツが枠の中。下の段の2枠が、助手の吹き出しや他の物に隠れない
//   ⑤ 手札の技名は帯の中で10px以上・2行まで(3行目は省略)。消費ガッツの丸札が読める大きさ(11px)
//   ④ 手札の札と行動確定(data-battle-action)が画面の中。押せる物どうしが重ならない(ログ・ステータス・解析・強化の詳細・山札・緊急・AUTO・確定・札・案内の×。
//      絵の札は見た目だけ拡大しているので札がからむ所は 8px まで見逃す)
// 止め絵: --shots を付けると <フォルダ>/tactics-<幅>-<場面>.png に撮る
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const { openTacticsBattle } = require('./lib/tactics-battle-page');
const { collectNames } = require('./lib/card-names');

const args = process.argv.slice(2);
const shotDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const SIZES = [[320, 568], [390, 844]];
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 画面の state を差し替える(4体・連撃の予告)。差し替えられなければ理由を返す
const stage4 = () => {
  const rootEl = document.getElementById('root');
  const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer'));
  const hooks = []; const seen = new Set(); const stack = [rootEl[key]];
  while (stack.length) {
    const f = stack.pop(); if (!f || seen.has(f)) continue; seen.add(f);
    if (typeof f.type === 'function' && f.memoizedState) { let hk = f.memoizedState; let i = 0; while (hk && i < 3000) { if (hk.queue && hk.queue.dispatch) hooks.push(hk); hk = hk.next; i++; } }
    if (f.child) stack.push(f.child); if (f.sibling) stack.push(f.sibling);
  }
  const find = (pred) => hooks.find((hk) => { try { return pred(hk.memoizedState); } catch { return false; } });
  const unitsH = find((v) => Array.isArray(v) && v.length === 4 && v[0] && 'maxGuts' in v[0] && 'hp' in v[0]);
  const slotsH = find((v) => Array.isArray(v) && v.length === 4 && v[0] && v[0].id && v[0].name && !('maxGuts' in v[0]) && v[1] === null);
  const intentH = find((v) => v && typeof v === 'object' && !Array.isArray(v) && 'notice' in v && 'type' in v);
  if (!unitsH || !slotsH || !intentH) return '画面の state が見つからない';
  const hero = slotsH.memoizedState[0];
  const others = Object.values(ALL_PLAYER_MONSTERS).filter((m) => m && !m.debugOnly && m.id !== hero.id);
  const pick = ['Golem', 'Undine', 'Liger'].map((id) => others.find((m) => m.id === id)).filter(Boolean);
  while (pick.length < 3) pick.push(others.find((m) => !pick.includes(m)));
  slotsH.queue.dispatch([hero, ...pick]);
  const units = [unitsH.memoizedState[0], ...pick.map((m) => createTacticsUnit(m, {}))];
  units[2] = { ...units[2], hp: Math.floor(units[2].maxHp * 0.45) };
  unitsH.queue.dispatch(units);
  intentH.queue.dispatch({ ...intentH.memoizedState, type: 'ATTACK', variant: 'rush', hits: 3, notice: '3連撃', label: '連続はり手', targetSlot: 1 });
  return null;
};

// (d) 用: 全員のガッツを少なくして、使えない札の帯(「ゴーレム ⚡35不足」)を出す
const lowGuts = () => {
  const rootEl = document.getElementById('root');
  const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer'));
  const seen = new Set(); const stack = [rootEl[key]];
  while (stack.length) {
    const f = stack.pop(); if (!f || seen.has(f)) continue; seen.add(f);
    if (typeof f.type === 'function' && f.memoizedState) { let hk = f.memoizedState; let i = 0; while (hk && i < 3000) {
      const v = hk.memoizedState;
      if (hk.queue && hk.queue.dispatch && Array.isArray(v) && v.length === 4 && v[0] && 'maxGuts' in v[0] && 'hp' in v[0]) {
        const next = v.map((u, k) => (u ? { ...u, guts: 4 + k * 3 } : u));
        // 札が使えるかは参照(tacticsUnitsRef)の値で決まるので、同じ配列を指している参照も差し替える
        let r = f.memoizedState; let j = 0; while (r && j < 3000) { const m = r.memoizedState; if (m && typeof m === 'object' && !Array.isArray(m) && Array.isArray(m.current) && m.current.length === 4 && m.current[0] && typeof m.current[0] === 'object' && 'maxGuts' in m.current[0]) m.current = next; r = r.next; j++; }
        hk.queue.dispatch(next); return null; }
      hk = hk.next; i++; } }
    if (f.child) stack.push(f.child); if (f.sibling) stack.push(f.sibling);
  }
  return '味方の state が見つからない';
};

const measure = () => {
  const R = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const vis = (el) => { if (!el) return false; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0; };
  const inside = (a, b, pad = 1) => a.l >= b.l - pad && a.r <= b.r + pad && a.t >= b.t - pad && a.b <= b.b + pad;
  const vw = innerWidth; const vh = innerHeight; const view = { l: 0, t: 0, r: vw, b: vh };
  const out = { problems: [] };
  const bad = (m) => out.problems.push(m);
  const stage = document.querySelector('[data-battle-stage]'); const art = document.querySelector('[data-enemy-art-box]');
  if (!stage || !art) bad('舞台か敵の絵が無い');
  else { const a = R(art); const s = R(stage); if (!inside(a, s, 2)) bad(`敵の絵が舞台の外へ出る(絵 ${Math.round(a.t)}〜${Math.round(a.b)} / 舞台 ${Math.round(s.t)}〜${Math.round(s.b)})`); if (a.h < 40) bad(`敵の絵が小さすぎる(${Math.round(a.h)}px)`); }
  const strip = document.querySelector('[data-enemy-intent]');
  if (!strip) bad('予告の帯が無い');
  else {
    const s = R(strip); if (!inside(s, view)) bad('予告の帯が画面の外'); 
    // 2026-12-24 の新しい画面の帯は「技名」と「何連撃 ▶ 狙い」の2段(71-tactics-clear.jsx の TacticsClearIntent)。どちらも1行で、省略されず、帯の中に収まること
    const text = strip.querySelector('.tc-int-tx');
    const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); const mids = []; for (const q of r.getClientRects()) { if (q.width < 1) continue; const m = (q.top + q.bottom) / 2; if (!mids.some(x => Math.abs(x - m) < 6)) mids.push(m); } return mids.length; };
    const rows = [['技名', text && text.querySelector('b')], ['説明', text && text.querySelector('small')]];
    if (s.h > 50) bad(`予告の帯が2段より高い(${Math.round(s.h)}px)`);
    for (const [name, el] of rows) {
      if (!vis(el)) { bad(`予告の帯に${name}が無い`); continue; }
      if (lines(el) !== 1) bad(`予告の${name}が${lines(el)}行`);
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') bad(`予告の${name}が省略されている`);
    }
    if (rows.every(([, el]) => vis(el)) && R(rows[0][1]).b > R(rows[1][1]).t + 2) bad('予告の技名と説明が重なる');
    for (const el of strip.querySelectorAll('.tc-int-tx > *, .tc-int-dm')) { const e = R(el); if (vis(el) && (e.t < s.t - 1 || e.b > s.b + 1)) bad(`予告の帯の上下へ字がはみ出す: 「${el.textContent.trim().slice(0, 12)}」`); }
    for (const el of strip.querySelectorAll('span,b')) { if (!vis(el)) continue; const e = R(el); if (e.r > s.r + 1 || e.l < s.l - 1) bad(`予告の帯から字がはみ出す: 「${el.textContent.trim().slice(0, 12)}」`); }
    const num = strip.querySelector('.tc-int-dm'); if (num && num.scrollWidth > num.clientWidth + 1) bad('予告の数字が省略されている');
    out.intent = strip.innerText.replace(/\s+/g, ' ').trim();
  }
  const slots = [...document.querySelectorAll('[data-slot-index]')];
  if (slots.length !== 4) bad(`枠が4つでない(${slots.length})`);
  const blockers = [...document.querySelectorAll('[data-tactics-ex-intro] > div, [data-assistant-bubble]')].filter(vis).map(R);
  slots.forEach((el, i) => {
    const s = R(el); if (!inside(s, view)) bad(`枠${i}が画面の外`);
    const head = el.querySelector('[data-slot-head]'); if (head) { const h = R(head); if (!inside(h, s, 2)) bad(`枠${i}の名前の帯が枠の外`); }
    if (i >= 2) for (const b of blockers) { const ov = Math.max(0, Math.min(s.b, b.b) - Math.max(s.t, b.t)) * Math.max(0, Math.min(s.r, b.r) - Math.max(s.l, b.l)); if (ov > s.w * s.h * 0.05) bad(`下の段の枠${i}に助手の吹き出しが重なる`); }
  });
  const action = document.querySelector('[data-battle-action], [data-tactics-ex-pass]'); if (!action || !inside(R(action), view)) bad('行動確定のボタンが画面の外');
  const hand = [...document.querySelectorAll('[data-hand-card]')]; if (hand.length < 5) bad(`手札が5枚でない(${hand.length})`);
  hand.forEach((el, i) => { if (!inside(R(el), view, 2)) bad(`札${i}が画面の外`); });
  // 押せる物どうしの重なり(見た目の箱どうし。2px までは縁の重なりとして見逃す)
  const taps = [...document.querySelectorAll('[data-battle-log-button], [aria-label="勇者モンのステータス"], [aria-label="敵を解析する"], [data-battle-buff-toggle], [data-battle-view-button], [aria-label="緊急回復"], [data-battle-auto-button], [data-battle-action], [data-tactics-ex-pass], [data-hand-card], [aria-label="この案内を閉じる"]')]
    .filter(vis).map((el) => ({ el, r: R(el), name: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 10) }));
  for (let i = 0; i < taps.length; i++) for (let j = i + 1; j < taps.length; j++) {
    const a = taps[i]; const b = taps[j]; if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ox = Math.min(a.r.r, b.r.r) - Math.max(a.r.l, b.r.l); const oy = Math.min(a.r.b, b.r.b) - Math.max(a.r.t, b.r.t);
    // 絵の札は見た目だけ拡大している(index.html の [data-hand-card][data-card-art] の scale)ので、札どうし・札と並びは 8px まで縁の重なりとして見逃す
    const slack = (a.el.hasAttribute('data-hand-card') || b.el.hasAttribute('data-hand-card')) ? 8 : 2;
    if (ox > slack && oy > slack) bad(`押せる物が重なる: 「${a.name}」と「${b.name}」(${Math.round(ox)}×${Math.round(oy)}px)`);
  }
  hand.forEach((el, i) => {
    const nm = el.querySelector('[data-card-name-band]'); if (!nm) { bad(`札${i}の技名の帯が無い`); return; }
    const fs = parseFloat(getComputedStyle(nm).fontSize); if (fs < 10) bad(`札${i}の技名が ${fs}px`);
    // 行数は、拡大の掛かっていない高さ ÷ 行の高さで数える。12px の字の2行ぶん(31.6px)と比べていたので、今の約13px の字では2行の「ニコラオ／の力」(31.7px)も3行と数え、手札にその札が来た時だけ落ちていた(2026-12-26)
    const lh = parseFloat(getComputedStyle(nm).lineHeight) || fs * 1.2, lines = Math.round(nm.offsetHeight / lh); if (lines > 2) bad(`札${i}の技名が${lines}行(${nm.innerText.replace(/\s+/g, '／')})`);
    const gem = el.querySelector('[data-card-gem]'); if (gem && parseFloat(getComputedStyle(gem).fontSize) < 11) bad(`札${i}の消費ガッツが小さい`);
  });
  for (const b of document.querySelectorAll('[data-tactics-card-block]')) { if (vis(b) && parseFloat(getComputedStyle(b).fontSize) < 10) bad('使えない札の帯の字が 10px 未満'); }
  out.stageH = stage ? Math.round(R(stage).h) : 0; out.artH = art ? Math.round(R(art).h) : 0;
  return out;
};

// 名前を1つずつ、本物の札の技名の帯に置く(折り方と字の大きさは画面と同じ tacticsClearNameLines・tacticsClearNameSize)。測り終えたら元の中身へ戻す
const namesOnCard = (names) => {
  const card = document.querySelector('[data-hand-card="0"]'), nm = card && card.querySelector('[data-card-name-band]');
  if (!nm || !nm.style.getPropertyValue('--n')) return { n: 0, minFs: 0, bad: ['技名の帯が無いか、今の画面の作りではない'] };
  const keep = [...nm.childNodes], keepN = nm.style.getPropertyValue('--n'), keepLen = nm.dataset.nameLen, bad = [], range = document.createRange(); let minFs = 99;
  for (const name of names) {
    const lines = tacticsClearNameLines(name);
    const size = tacticsClearNameSize(name); nm.style.setProperty('--n', size.style['--n']); nm.dataset.nameLen = size['data-name-len'];
    nm.replaceChildren(...lines.flatMap((l, k) => (k ? [document.createElement('br'), l] : [l])));
    const st = getComputedStyle(nm), fs = parseFloat(st.fontSize), n = Math.round(nm.offsetHeight / (parseFloat(st.lineHeight) || fs * 1.2)), c = card.getBoundingClientRect();
    minFs = Math.min(minFs, fs); range.selectNodeContents(nm); const rs = [...range.getClientRects()];
    if (n > 2) bad.push(`「${lines.join('／')}」が${n}行`);
    const out = Math.max(c.left - Math.min(...rs.map((r) => r.left)), Math.max(...rs.map((r) => r.right)) - c.right);
    if (out > 1) bad.push(`「${lines.join('／')}」が札の外へ${Math.round(out)}px`);
  }
  nm.style.setProperty('--n', keepN); nm.dataset.nameLen = keepLen; nm.replaceChildren(...keep);
  return { n: names.length, minFs: Math.round(minFs * 10) / 10, bad };
};

(async () => {
  for (const [w, h] of SIZES) {
    const r = await openTacticsBattle({ root, port: 8900 + w, viewport: { width: w, height: h }, mobile: true });
    if (r.skip) { console.log(`SKIP: ${r.skip}`); return; }
    const { page, close, inBattle } = r;
    try {
      check(`${w}×${h}: タクティクスプロの戦闘画面(新画面)が開く`, inBattle);
      if (!inBattle) continue;
      await page.waitForTimeout(1200);
      const why = await page.evaluate(stage4);
      check(`${w}×${h}: 味方4体・連撃の予告にできる`, !why, why || '');
      if (why) continue;
      await page.waitForTimeout(1000);
      // 手札は抽選なので、その回に来なかった長い名前の崩れを見逃す。手札に出る名前を全部、本物の札(1枚目)に置いて測る(2026-12-26)
      const long = await page.evaluate(namesOnCard, collectNames());
      check(`${w}×${h}: 手札に出る名前 ${long.n}通りが、札の中に2行までで収まる(いちばん小さい字 ${long.minFs}px)`, long.n >= 100 && !long.bad.length, long.bad.slice(0, 8).join(' / ') + (long.bad.length > 8 ? ` ほか${long.bad.length - 8}件` : ''));
      const scenes = [];
      const intro = await page.locator('[data-tactics-ex-intro]').count();
      if (intro) scenes.push('c');
      for (const sc of ['c', 'a', 'b', 'e', 'd']) {
        if (sc === 'c' && !intro) { console.log(`--: ${w}×${h} (c) 助手の案内が出ていない(初回だけの案内)`); continue; }
        if (sc === 'a' && intro) { await page.locator('[aria-label="この案内を閉じる"]').first().click().catch(() => {}); await page.waitForTimeout(400); }
        if (sc === 'b') {
          // 選んで持ち上がったカードが「行動確定」に重なるのは、右寄りのカードだけ。手札は抽選なので、右端の使えるカードを毎回選んで測る(2026-12-22)
          const right = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-hand-card]')]; for (let i = c.length - 1; i > 2; i--) if (c[i].dataset.cardUsable === 'true') return i; return -1; });
          if (right < 0) console.log(`--: ${w}×${h} (r) 右寄りに使えるカードが無い`);
          else {
            await page.locator(`[data-hand-card="${right}"]`).click({ force: true }).catch(() => {}); await page.waitForTimeout(900);
            const mr = await page.evaluate(measure);
            check(`${w}×${h} (r) 右寄りのカード(${right + 1}枚目)を選んでも重なり・見切れなし`, mr.problems.length === 0, mr.problems.slice(0, 6).join(' / '));
            await page.locator(`[data-hand-card="${right}"]`).click({ force: true }).catch(() => {}); await page.waitForTimeout(900);
          }
        }
        if (sc === 'b') { await page.locator('[data-hand-card="0"]').click({ force: true }).catch(() => {}); await page.waitForTimeout(600); }
        if (sc === 'e') {
          // (b) で選んだ札を置ける枠へ置き、合計DMG を押して内訳を開く
          // 攻撃の札を選び直す(手札は抽選なので、(b) の札が守りのこともある)
          const firstAtk = await page.evaluate(() => /^(atk|range_atk|unique)$/.test(document.querySelector('[data-hand-card="0"]')?.getAttribute('data-card-type') || ''));
          if (!firstAtk) {
            await page.locator('[data-hand-card="0"]').click({ force: true }).catch(() => {}); await page.waitForTimeout(900);
            await page.locator('[data-hand-card][data-card-usable="true"]:is([data-card-type="atk"],[data-card-type="range_atk"],[data-card-type="unique"])').first().click({ force: true }).catch(() => {}); await page.waitForTimeout(600);
          }
          await page.locator('[data-slot-assignable="true"]').first().click({ force: true }).catch(() => {}); await page.waitForTimeout(600);
          await page.locator('[data-battle-total-toggle]').first().click({ force: true }).catch(() => {}); await page.waitForTimeout(400);
          const rows = await page.evaluate(() => { const d = document.querySelector('[data-battle-total-detail]'); if (!d) return null; const r = d.getBoundingClientRect(); return { n: d.querySelectorAll('[data-battle-total-row]').length, inView: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
          check(`${w}×${h} (e) 合計DMG を押すと、置いた順の内訳が画面の中に開く`, !!rows && rows.n >= 1 && rows.inView, JSON.stringify(rows));
        }
        if (sc === 'd') {
          await page.locator('[data-hand-card="0"]').click({ force: true }).catch(() => {}); await page.waitForTimeout(300);
          const why2 = await page.evaluate(lowGuts); await page.waitForTimeout(600);
          const bands = await page.evaluate(() => [...document.querySelectorAll('[data-tactics-card-block]')].map((el) => el.textContent.trim()));
          check(`${w}×${h} (d) 使えない札に「だれが・あといくつ」の帯が出る`, !why2 && bands.some((t) => /⚡\d+不足|ダウン/.test(t)), why2 || bands.join(' / '));
        }
        if (shotDir) await page.screenshot({ path: path.join(shotDir, `tactics-${w}-${sc}.png`) });
        const m = await page.evaluate(measure);
        check(`${w}×${h} (${sc}) 重なり・見切れなし(舞台${m.stageH}px・敵の絵${m.artH}px・予告「${m.intent || ''}」)`, m.problems.length === 0, m.problems.slice(0, 6).join(' / '));
      }
      const errs = (r.errors || []).filter((e) => !/ResizeObserver/.test(e));
      check(`${w}×${h}: 画面のエラーが出ない`, errs.length === 0, errs.slice(0, 2).join(' / '));
    } finally { await close(); }
  }
  console.log(failed ? `\n${failed} 件 NG` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
