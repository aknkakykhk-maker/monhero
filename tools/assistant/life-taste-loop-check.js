// 助手の「いまの好み」(assistantLifeTasteOverlay)と「推しの血統」(amtCoreLin)が呼び合って、助手ライフを開く時に画面が止まらないかを見張る(2026-12-23)。
//   前は 好み → assistantLifeCardMaterial → 好み … と戻らず、1人0.1秒、点が大きく動くと固まっていた
//   node tools/assistant/life-taste-loop-check.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/56-assistant-life-masmon-taste.jsx'), 'utf8');
const a = src.indexOf('const amtRawPlan = '), b = src.indexOf('// 段が変わったときの助手のひとこと');
let ng = 0; const check = (name, ok, more = '') => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok ? '' : ` — ${more}`}`); };
check('計算の部分を取り出せる', a > 0 && b > a); if (ng) process.exit(1);
// 小さな作り物の表: 3つの血統 × 4体。推し(先頭)は A の血統
const MONS = {}; for (const l of ['A', 'B', 'C']) for (let i = 0; i < 4; i++) MONS[`${l}${i}`] = {};
const run = new Function('E', `const { ALL_PLAYER_MONSTERS, ASSISTANT_MASMON_PLAN, AMT_STORE } = E; const AMT_LIKE_AT = ${(src.match(/AMT_LIKE_AT = (\d+)/) || [])[1]};
  const amtOn = () => true, assistantLifeEnabled = () => E.on, assistantMasmonLineage = (m) => m[0];
  const assistantLifeCardMaterial = (id) => { E.calls++; if (E.calls > 50) throw new Error('呼び合っている'); const p = assistantLifeTasteOverlay(ASSISTANT_MASMON_PLAN.find(x => x.id === id)); const f = p.likeMon[0]; return { core: f ? (f.lineage || assistantMasmonLineage(f.monster)) : null }; };
  ${src.slice(a, b)}; return { overlay: assistantLifeTasteOverlay, core: amtCoreLin, card: assistantLifeCardMaterial };`);
const make = (likeMon, mon, lin = {}) => { const E = { calls: 0, on: true, ALL_PLAYER_MONSTERS: MONS, ASSISTANT_MASMON_PLAN: [{ id: 'x', likeMon, dislikeMon: [{ monster: 'C0' }] }], AMT_STORE: { loaded: true, state: { by: { x: { mon, lin } } } } }; const f = run(E); return { E, f, plan: E.ASSISTANT_MASMON_PLAN[0] }; };
const all = (v) => Object.fromEntries(Object.keys(MONS).map(m => [m, v]));
for (const [name, mon] of [['少し動いた', { B1: 3 }], ['全部が大きく下がった', all(-100)], ['全部が大きく上がった', all(100)]]) {
  const { E, f, plan } = make([{ monster: 'A0' }, { monster: 'B0' }], mon); const t = Date.now(); const p = f.overlay(plan);
  check(`${name}時も、カードの材料を呼び返さない`, E.calls === 0, `${E.calls}回`); check(`${name}時も、すぐ終わる`, Date.now() - t < 500);
  check(`${name}時も、推し(先頭の行)は好きのまま`, p.likeMon[0] && p.likeMon[0].monster === 'A0', JSON.stringify(p.likeMon));
  check(`${name}時も、推しの血統がカードの材料と同じ`, f.core('x') === 'A' && f.card('x').core === 'A');
}
{ const { f, plan } = make([{ monster: 'A0' }, { monster: 'B0' }], all(-100)); check('推しでない好きは、大きく下がれば好きから外れる', !f.overlay(plan).likeMon.some(x => x.monster === 'B0')); }
{ const { f } = make([{ lineage: 'B' }], {}); check('先頭が血統の行でも引ける', f.core('x') === 'B'); }
{ const { f } = make([], {}); check('好きが1つも無ければ、推しの血統も無い', f.core('x') === null); }
{ const { E, f } = make([{ monster: 'A0' }], {}); E.on = false; check('助手ライフが切なら、推しの血統は無い', f.core('x') === null); }
{ const { E, f, plan } = make([{ monster: 'A0' }], { B1: 3 }); const p1 = f.overlay(plan); E.AMT_STORE.state = { by: { x: { mon: { B1: 100 }, lin: {} } } }; const p2 = f.overlay(plan); check('好みが変わったら、古い答えを返さない', !p1.likeMon.some(x => x.monster === 'B1') && p2.likeMon.some(x => x.monster === 'B1')); }
console.log(ng ? `\nNG: ${ng} 件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
