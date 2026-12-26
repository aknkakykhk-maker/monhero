#!/usr/bin/env node
// モンサク: 画面に書いてあることと、計算の芯の動きがそろっているか(2026-12-22 総点検 16〜20・63〜66・97〜99・101・187番)。
//   どれも「書いてあるのに効かない・起きない」「見込みと実際がずれる」が実際に起きていた物。直す前の中身に戻すと落ちる。
//   使い方: node tools/success/monsuc-says-what-it-does-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { load } = require('./load');
const ROOT = path.join(__dirname, '..', '..');
const PARTS = path.join(ROOT, 'monster-hero', 'src', 'parts');
const { SUC } = load();
const AT = SUC.ASSIST_TABLE || (() => { const c = vm.createContext({}); c.window = c; c.globalThis = c; vm.runInContext(fs.readFileSync(path.join(ROOT, 'monster-hero/data/monhero-success-assist.js'), 'utf8'), c); return c.MONHERO_SUCCESS_ASSIST; })();
let fail = 0; let pass = 0;
const ok = (c, m) => { if (c) pass += 1; else { fail += 1; console.log(`✗ ${m}`); } };
const clone = (v) => JSON.parse(JSON.stringify(v));
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const stats = (v, over = {}) => ({ ...Object.fromEntries(K.map((k) => [k, v])), ...over });
const mate = (i, o = {}) => ({ kind: 'raised', species: ['Mocchi', 'Golem', 'Pixie', 'Tiger', 'Undine', 'Kyubi'][i], name: `箱${i}`, stats: stats(400), lv: 30, loy: 70, pop: 40, ...o });
const B3 = { uketsugu3: true, hpAssist3: true, muaHalf: true, aidSkill3: true, atsuArrange3: true };
const run = (o = {}) => SUC.newRun({ id: 'chk', species: 'Mocchi', aid: 'mua', team: [0, 1, 2, 3, 4, 5].map((i) => mate(i)), aidBondLv: 1, ...B3, ...o });

// 16: 体力のアシストの説明の数 = 本当に減る・戻る数
{
  ok(AT.valueText('itawari', 25) === '−7%' && /減る体力 −7%/.test(AT.describe('itawari', 25)), `16: 体力消費ダウンの最大の説明が本当の数(−7%)でない: ${AT.describe('itawari', 25)}`);
  ok(AT.valueText('kaifuku', 10) === '+2.8' && /体力 \+2\.8/.test(AT.describe('kaifuku', 10)), `16: トレ後回復の最大の説明が本当の数(+2.8)でない: ${AT.describe('kaifuku', 10)}`);
  ok(!/編成の合計 [\d.]+/.test(AT.describe('itawari', 1) + AT.describe('kaifuku', 1)), '16: 使われていない合計の上限を書いている');
  // 何体も集まった札で比べる(上限で止まらず、説明の数 × 体数ぶん効く)
  const hpOf = (id, n, turn, seed) => { const s = run({ id: seed, team: [0, 1, 2, 3, 4, 5].map((i) => mate(i, n ? { assists: [{ id, n, lv: 1 }] } : {})) }); s.turn = turn; const v = SUC.peek(s);
    const k = K.slice().sort((p, q) => v.cards[`train:${q}`].members.length - v.cards[`train:${p}`].members.length)[0]; return { hp: SUC.preview(s, { kind: 'train', stat: k }).hp, m: v.cards[`train:${k}`].members.length }; };
  let most = 0; const bad = [];
  for (let i = 0; i < 60; i++) { const at = [5 + (i % 30), `h${i}`]; const b = hpOf('itawari', 0, ...at); const it = hpOf('itawari', 25, ...at); const kf = hpOf('kaifuku', 10, ...at); most = Math.max(most, b.m);
    if (it.m !== b.m || Math.abs(it.hp - b.hp * (1 - 0.07 * b.m)) > 1 || Math.abs(kf.hp - (b.hp - 2.8 * b.m)) > 1) bad.push(`${b.m}体 元 ${b.hp}/ダウン ${it.hp}/回復 ${kf.hp}`); }
  ok(!bad.length && most >= 3, `16: 説明の数 × 体数と、トレーニングの見込みの体力が合わない(最大 ${most}体・${bad.slice(0, 3).join('・')})`);
  console.log(`  16番: いちばん集まった札は ${most}体`);
}
// 17: 借りたフレンドのモンスターの印が残り、出来事の相手に選ばれる。保存して読み直しても残る
{
  const s = run({ team: [mate(0, { friend: { id: 'x', name: 'フレンド' } }), ...[1, 2, 3, 4, 5].map((i) => mate(i))] });
  ok(s.team[0].friend === true && s.team.slice(1).every((m) => !m.friend), '17: 借りた印が編成に残らない・自分のモンスターにも付く');
  const back = SUC.restore(clone(s)); ok(back && back.team[0].friend === true, '17: 読み直すと借りた印が消える');
  const e = SUC.events.BY_ID['ev.team.friend']; ok(e && e.pickA(s, { team: (x, fn) => x.team.map((m, i) => (fn(m) ? i : -1)).filter((i) => i >= 0) }).join() === '0', '17: 出来事の相手に選ばれない');
}
// 18: 作戦を練ったターンの大会は、初めのガッツが +5。次のターンには残らない
{
  const s = run({ aid: 'kiki' }); s.turn = 22; s.battle = { kind: 'middle', round: 0 }; s.ev = SUC.events.norm({});
  const g0 = ((SUC.battleBuffs(s) || {}).A || {}).guts || 0; s.ev.flags.guts = 22; const g1 = ((SUC.battleBuffs(s) || {}).A || {}).guts || 0; s.ev.flags.guts = 21; const g2 = ((SUC.battleBuffs(s) || {}).A || {}).guts || 0;
  ok(g1 === g0 + SUC.events.EFFECT.guts && g2 === g0, `18: 作戦を練ったガッツが試合に入らない(${g0} → ${g1}・次のターン ${g2})`);
}
// 63: どの成長の型でも、ピークが終わったあとの出来事が、重なって見送られても3ターンのうちに出る
{
  const seen = []; for (let type = 0; type < 6; type++) { let got = false; for (let i = 0; i < 6 && !got; i++) { let s = run({ id: `p${type}-${i}`, type }); s.ev = SUC.events.norm({}); for (let t = 2; t <= 46 && !got; t++) { s.turn = t; s.acted = false; s.battle = null; s.cond = null; const o = SUC.events.open(s, 'start'); const ev = o.out.ev; s = o.state; if (ev) { if (ev.id === 'ev.self.peakout') got = true; const c = (ev.choices || []).find((x) => x.ok); const r = SUC.events.pick(s, c ? c.id || c.k || c.c || 'a' : null); s = r && r.state ? r.state : s; s.ev.pend = null; if (!s.ev.seen.includes(ev.id)) s.ev.seen.push(ev.id); } } } seen.push(got); }
  ok(seen.slice(0, 4).every(Boolean) && seen[5], `63: ピークが終わった出来事が1度も出ない型がある(超早熟・早熟・普通・晩成・超晩成・持続: ${seen.join(' ')})`);
}
// 2026-12-26: イッサ博士の目盛り(選ぶ前)= 本当の成功率。訪問が2回目以降の上がり分と、博士のルーペも入る
{
  const jsx = fs.readFileSync(path.join(PARTS, '56-monsuc-issa.jsx'), 'utf8'); const m = /const p = (s\.issaSure \? 1 : SUC\.issaRate\(.*?, x\.key\));/.exec(jsx); const shown = m ? vm.runInNewContext(`(s, x, SUC) => ${m[1]}`, { Number }) : null; const bad = [];
  for (const met of [0, 1]) for (const key of ['stat', 'hpmax', 'loyal', 'pop']) { let win = 0; let p = 0; let all = 0; const base = { ...run({ id: 'is' }), turn: 20, issaMet: met };
    for (let i = 0; i < 90000 && all < 900; i++) { const s = { ...base, id: `is${met}${key}${i}` }; if (!SUC.issaComes(s)) continue; const r = SUC.issa(s, key); if (!r.out.ok) continue; all += 1; if (r.out.win) win += 1; p = shown ? shown(s, { key }, SUC) : 0; }
    if (all < 900 || Math.abs(win / all - p) > 0.055) bad.push(`${met + 1}回目 ${key}: 目盛り ${p.toFixed(2)} 本当 ${(win / all).toFixed(2)}(${all}回)`); }
  ok(shown && !bad.length, `イッサ博士の目盛りが本当の成功率と違う: ${bad.join('・')}`);
  const lo = run({ id: 'loupe' }); lo.turn = 20; lo.issaSure = true; lo.issaForce = true; ok(shown && shown(lo, { key: 'stat' }, SUC) === 1 && SUC.issa(lo, 'stat').out.win, 'イッサ博士: ルーペを使っても目盛りが100%でない');
}
// 2026-12-26: 受け継ぎ草の例の数 = 本当に足される数(ちから500の1体)
{
  const src = fs.readFileSync(path.join(PARTS, '56-monhero-success-start.jsx'), 'utf8'); const m = /const msxGrassEx = .*$/m.exec(src); const ex = (b4) => (m ? vm.runInNewContext(`${m[0]};msxGrassEx`, { Math, msxBeta4Rel: () => b4 })(SUC) : 0);
  const add = (b4) => SUC.newRun({ id: 'gr', species: 'Mocchi', aid: 'mua', team: [mate(1, { stats: stats(100, { pow: 500 }) })], ...(b4 ? { rankBeta3: true, rankBeta4: true, assistFit: true } : {}) }).team[0].startAdd.v;
  ok(ex(true) === add(true) && ex(false) === add(false), `受け継ぎ草の例の数が本当と違う(例 ${ex(true)}・${ex(false)} / 本当 ${add(true)}・${add(false)})`);
  const help = fs.readFileSync(path.join(ROOT, 'monster-hero/data/help.js'), 'utf8'); ok(help.includes(`ちから500のモンスター1体なら +${add(true)}→+${add(true) * 2})`), '受け継ぎ草のヘルプの数が本当と違う');
}
// 64: 育成を終えたときのビートPは、総合力が上のランクほど減らない
{ const r = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'M'].map((k) => SUC.beatOfEnd(k)); ok(r.every((x, i) => !i || x >= r[i - 1]), `64: 上のランクのほうが少ない: ${r.join('/')}`); }
// 20・65: あつの弟子
{
  const at = (tk, sp, lv = 4) => { const s = run({ aid: 'atsu', disciple: 0, team: [mate(0, { species: sp.s, stats: stats(200, { [sp.k]: 900 }) }), ...[1, 2, 3, 4, 5].map((i) => mate(i))] }); s.turn = 12; s.ds = { ...s.ds, i: 0, lv, tk }; return s; };
  const c = { life: at(0, { s: 'Golem', k: 'life' }), life3: at(3, { s: 'Golem', k: 'life' }), wise: at(0, { s: 'Pixie', k: 'wise' }), wise3: at(3, { s: 'Pixie', k: 'wise' }) };
  const pv = (s, stat) => SUC.preview(s, { kind: 'train', stat });
  ok(pv(c.life3, 'pow').hp < pv(c.life, 'pow').hp, '20: 弟子の技「打たれ強さ」が体力の見込みに入っていない');
  const low = K.slice().sort((p, q) => c.wise.stats[p] - c.wise.stats[q])[0]; const st = K.find((k) => !(low in pv(c.wise, k).gain)) || 'pow';
  ok((pv(c.wise3, st).gain[low] || 0) > (pv(c.wise, st).gain[low] || 0), '20: 弟子の技「見て覚える」が能力の見込みに入っていない');
  for (const s of [c.life3, c.wise3]) { let n = 0; for (let i = 0; i < 40 && n < 5; i++) { const x = clone(s); x.id = `z${i}`; const p = pv(x, 'pow'); const r = SUC.act(x, { kind: 'train', stat: 'pow' }); if (!r.out.ok || r.state.last.res !== 'ok') continue; n += 1; const d = x.hp - r.state.hp; const ev = r.out.event || r.out.ev; if (!ev) ok(Math.abs(d - p.hp) <= 1, `20: 見込みの体力 ${p.hp} と実際 ${d} がずれる`); } }
  for (const [lv0, mile] of [[2, 3], [5, 6]]) { const s = at(0, { s: 'Golem', k: 'life' }, lv0); s.acted = true; s.dsEv = { who: 1, lv: lv0, mile: 0 }; const r = SUC.dscChoose(s, 'hard'); ok(r.state.dsEv && r.state.dsEv.mile === mile && SUC.dscChoices(r.state).includes('trust'), `65: 厳しく鍛えて Lv${mile} に届いたのに、節目のイベントが続かない`);
    const r2 = SUC.dscChoose(r.state, 'trust'); ok(r2.out.ok && !r2.state.dsEv && r2.state.ds.tk === 1, '65: 続いた節目で技を覚えられない'); const back = SUC.restore(clone(r.state)); ok(back && back.dsEv && back.dsEv.mile === mile, '65: 節目の途中で閉じると、節目が消える');
    ok(!SUC.endTurn(r.state).state.dsEv, '65: 選ばずに進めると、弟子のイベントが残る'); }
}
// 66: 優勝した大会は 105 種類ぶん全部、次の育成と保存に残る
{ const won = Array.from({ length: 105 }, (_, i) => `c${i}:1`); const s = run({ wonBefore: won }); ok(s.wonBefore.length === 105 && SUC.restore(clone(s)).wonBefore.length === 105, `66: 優勝した大会が途中で切れる(${s.wonBefore.length})`); }
// 98・99: 大会に出られない理由に、画面の大会名が出る。タイプ違いは先に「タイプ」と言う
{
  const s = run({ species: 'Mocchi' }); s.turn = 20; s.stats = stats(990); const low = SUC.canEnter(s, { sys: 'dist1', star: 2 });
  ok(low.why === 'chain' && low.wonNames.length > 0 && low.wonNames.every((n) => /杯|カーニバル|バレー/.test(n)), `98: 勝つべき大会の名前が無い: ${JSON.stringify(low)}`);
  const src = fs.readFileSync(path.join(PARTS, '56-monhero-success-r3-cup.jsx'), 'utf8'); const at = src.indexOf('const msxR3WhyText'); const f = vm.runInNewContext(`${src.slice(at, src.indexOf('\n};', at) + 3)}\nmsxR3WhyText`, { MSX_STAT_NAME: {}, msxFmt: String });
  ok(f(low, s).includes(`「${low.wonNames[0]}」`), '98: 画面の文に大会の名前が出ない');
  const gems = SUC.EX_CUPS ? SUC.EX_CUPS.filter((c) => c.type) : Object.values(SUC.EX_BY_SYS).filter((c) => c.type); const rs = gems.map((c) => SUC.canEnter(s, c));
  ok(gems.length > 0 && rs.some((r) => r.why === 'type') && rs.filter((r) => r.why === 'won').every((r) => !/タイプ\(|^[a-z]/.test(r.wonName)), `99: 宝石の記念の理由がおかしい: ${rs.map((r) => `${r.why}:${r.wonName || ''}`).join(' ')}`);
}
// 97: 「あと◯回で方針が変わる」が、本当に続けたときの回数
{
  const src = fs.readFileSync(path.join(PARTS, '56-monhero-success-main.jsx'), 'utf8'); const at = src.indexOf('const msxReactPreview');
  const f = vm.runInNewContext(`${src.slice(at, src.indexOf('\n};', at) + 3)}\nmsxReactPreview`, { msxSuc: { SUC }, MSX_POLICY_SCALE: ['超溺愛', '溺愛', '甘い', '普通', '厳しい', 'スパルタ', '超スパルタ'] }); let seen = 0;
  for (const how of ['praise', 'scold']) for (const [ama, fear] of [[0, 0], [3, 0], [0, 3], [8, 2], [2, 9]]) { const s = run({ aid: 'kiki' }); s.turn = 9; s.ama = ama; s.fear = fear; s.pol = SUC.polOfBond(ama, fear); s.last = { kind: 'train', stat: 'pow', res: 'fail' }; s.reacted = false; const t = f(s, how); const m = /あと(\d+)回で/.exec(t || ''); if (!m) continue; seen += 1;
    let x = s; let n = 0; while (n < 30) { x = SUC.react({ ...x, reacted: false }, how).state; n += 1; if (x.pol !== s.pol) break; } ok(n === Number(m[1]), `97: 「あと${m[1]}回」だが、本当は ${n}回(甘え ${ama}・恐れ ${fear}・${how})`); }
  ok(seen > 0, '97: 回数の文が1度も出ない');
}
// 100: 優勝のごはんが残っている間は、月替わりの画面で「次の行動をすると消える」と知らせ、自動で進めない。HOME から開いた時は、保存を待ってからファームへ戻るボタンも出す
{
  const main = fs.readFileSync(path.join(PARTS, '56-monhero-success-main.jsx'), 'utf8'); const store = fs.readFileSync(path.join(PARTS, '56-monhero-success-store.jsx'), 'utf8');
  ok(/const mealWait = s\.mealReady === true && !s\.over;/.test(main) && /\{mealWait \? <div[^>]*data-msx-meal-notice/.test(main) && /\{mealWait \? \(onFarm \? <button[^>]*data-msx-meal-go>[^<]*<\/button> : null\) : <MsxAutoNext/.test(main), '100: 優勝のごはんが消える知らせが無い・読む前に自動で進む');
  ok(/msxSaveWait\(\) : Promise\.resolve\(\)\)\.then\(onFarm\)/.test(main) && /<MonheroSuccessScreen onClose=\{\(\) => setOpen\(false\)\} onFarm=/.test(store), '100: ファームへ戻る前に保存を待たない・HOME から渡していない');
}
// 101: ランキングを読むとき、返事が来なければ打ち切る(列を変えて何度も待たない)
{
  const src = fs.readFileSync(path.join(PARTS, '56-monsuc-rank.jsx'), 'utf8'); const a = src.indexOf('const monsucRankGet = async'); const b = src.indexOf('// lineage を渡すと血統別。', a); let calls = 0;
  const f = vm.runInNewContext(`${src.slice(a, b)}\nmonsucRankGetTry`, { MONSUC_RANK_TIMEOUT_MS: 60, MONSUC_RANK_COLS_TRY: ['a', 'b', 'c'], SB_HEADERS: {}, SUPABASE_URL: '', AbortController, setTimeout, clearTimeout, fetch: (_u, o) => { calls += 1; return new Promise((_, no) => o.signal.addEventListener('abort', () => no(new Error('abort')))); } });
  Promise.race([f((c) => c, true), new Promise((r) => setTimeout(() => r('待ち続けた'), 2000))]).then((r) => { ok(r === null && calls === 1, `101: 返事が来ないとき打ち切らない(${r}・${calls}回)`);
    console.log(fail ? `モンサクの文と動き: ${fail} 件の失敗(${pass} 件は通過)` : `✓ モンサクの文と動き: ${pass} 件すべて通過`); process.exit(fail ? 1 : 0); });
}
