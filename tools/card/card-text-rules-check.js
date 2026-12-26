// MFバトルカード: カードの文に書いてあるとおりに動くか(2026-12-22 総点検 158〜164・648〜650・656〜664・678番。ルールの版13)+ 前の版(12)の見返しが、前の動きのままなぞれるか
//   使い方: node tools/card/card-text-rules-check.js
//   card-rules12-games.json … 版12のルールで最後まで戦った14試合(手の並びと終わりの場)。版13のままなぞると、どれも違う場になる
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const G = path.join(__dirname, '../../monster-hero');
const read = (f) => fs.readFileSync(path.join(G, f), 'utf8');
const ctx = vm.createContext({ console });
vm.runInContext(`${read('data/card-battle-cards.js')}\n;${read('src/parts/82-card-battle-core.jsx')}\n;this.E = { CARD_BATTLE_DATA, cardCreateGame, cardApplyAction, cardAttackOptions, cardGuardOptions, cardActionCost, cardGuardPreview };`, ctx);
const E = ctx.E, db = E.CARD_BATTLE_DATA, C = db.cards;
let fail = 0;
const check = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok ? '' : ` — ${JSON.stringify(got)}(正しくは ${JSON.stringify(want)})`}`); if (!ok) fail++; };
// C-001 ライガー・C-003 ゴーレム・C-005 ピクシー・C-009 モッチー・C-022 ゲル・C-023 モノリス・C-025 ヘンガー・C-050 コロペンドラ・C-004 スエゾー
const [T, GO, P, M, GE, MO, HE, CP, SU] = ['C-001', 'C-003', 'C-005', 'C-009', 'C-022', 'C-023', 'C-025', 'C-050', 'C-004'];
const POW = '005'; // 突き刺し(4ダメージ・ガッツ3)
const scene = (a, b, ha = [], hb = [], guts = [20, 20]) => {
  let st = E.cardCreateGame(db, { decks: [a, b].map((m) => ({ monsters: m, cards: Array(50).fill('100') })), seed: 3, first: 0 });
  st = E.cardApplyAction(db, st, { type: 'setupGuts', hand: [] });
  st.players.forEach((p, i) => { p.hand = [ha, hb][i].slice(); p.guts = Array(guts[i]).fill('100'); p.mons.forEach((m) => { m.life = m.max = 30; }); });
  st.active = 0; st.phase = 'main'; return st;
};
const act = (st, a) => { const n = a && E.cardApplyAction(db, st, a); if (!n) throw Error(`出せない手: ${JSON.stringify(a)}`); return n; };
const pass = (st) => { while (st.pending) st = act(st, { type: 'pass' }); return st; };
const opts = (st, no, mon) => E.cardAttackOptions(db, st).filter((o) => st.players[st.active].hand[o.hand[0]] === no && (mon === undefined || o.mon === mon));
const atk = (st, no, mon) => { const o = opts(st, no, mon).find((x) => x.hand.length === 1 && (!x.target || x.target.p === st.active || x.target.m === 0)); return o ? act(st, o) : null; };
const guard = (st, no) => { const o = E.cardGuardOptions(db, st).find((x) => st.players[st.pending.defender].hand[x.hand] === no); return o ? act(st, o) : null; };
const next = (st) => act(act(st, { type: 'endAttacks' }), { type: 'guts', hand: [] });
const lost = (st, p) => st.players[p].mons.map((m) => 30 - m.life);
const give = (st, p, hand) => { st.players[p].hand = hand.slice(); st.players[p].guts = Array(20).fill('100'); return st; };
const field = (st, no) => { st.field = { no, p: 0, effects: C[no].effects }; return st; };

{ // 648
  const only = (st) => { st.players[0].mons.slice(1).forEach((m) => { m.ko = true; m.life = 0; }); return st; };
  const count = (st) => { let n = 0, x; while ((x = atk(st, POW, 0))) { st = pass(x); n++; } return n; };
  check('648 孤軍奮闘: 出したあと2回攻撃できる', count(atk(only(scene([T, GO, P], [T, GO, P], ['250', POW, POW, POW])), '250', 0)), 2);
  check('648 孤軍奮闘: 1回攻撃したあとでも出せて、もう1回攻撃できる', count(atk(pass(atk(only(scene([T, GO, P], [T, GO, P], ['250', POW, POW, POW])), POW, 0)), '250', 0)), 1);
}
{ // 649
  let st = next(next(atk(scene([P, GO, T], [T, GO, P], ['251']), '251', 0))); st = give(st, 0, ['053', '052', '052']); const d = [];
  for (const no of ['053', '052', '052']) { const l = lost(st, 1)[0]; st = pass(atk(st, no, 0)); d.push(lost(st, 1)[0] - l); }
  check('649 怒りの次のターン: 続けて出した技が全部2倍', d, [4, 2, 2]);
  const twice = (gs) => { let s = scene([T, T, T].map((x, i) => [T, 'C-002', 'C-003'][i]), [T, GO, P], [POW, POW], gs); s.players[0].mons[1] = { ...s.players[0].mons[0] }; gs.forEach((g, i) => { s = atk(s, POW, i); s = pass(guard(s, g)); }); s = give(next(s), 1, [POW]); return lost(pass(atk(s, POW, 0)), 0)[0]; };
  check('664 倍の印が重なったら掛け合わせる(肉を切らせて→ジャンプ)', twice(['249', '012']), 24);
  { // いまのターンの倍が効いている間に、もう1回攻撃できるモンスターが「怒り」を出しても、残りの技の倍は消えない
    let s = atk(scene([T, GO, P], [P, GO, T], [POW]), POW, 0); s = pass(s); s = next(s); s.active = 1; s.players[1].mons[0].mult = { turn: s.turn, by: { pow: 2, int: 2 }, kinds: ['pow', 'int'], n: 2 };
    s = give(s, 1, ['251', '053']); s = atk(s, '251', 0); const now = s && !!s.players[1].mons[0].multNow; const l0 = lost(s, 0)[0]; s.players[1].mons[0].attacks = 0; const a2 = atk(s, '053', 0);
    check('649 倍が効いているターンに「怒り」を出しても、そのターンの残りの技は2倍のまま・次のターンの2倍も付く', [now, a2 ? lost(pass(a2), 0)[0] - l0 : null, s.players[1].mons[0].mult.turn > s.turn], [true, 4, true]);
  }
  check('664 順番を逆にしても同じ', twice(['012', '249']), 24);
}
{ // 650
  const names = (no) => { const st = give(next(atk(scene([no === '269' ? 'C-033' : SU, GO, P], [P, GO, T], [no]), no, 0)), 1, ['057', '053']); return [...new Set(E.cardAttackOptions(db, st).map((o) => st.players[1].hand[o.hand[0]]))]; };
  check('650 挑発: ダメージの無い特殊技は出せない', names('046'), ['053']);
}
{ // 656・657・658
  const st = atk(scene([CP, T, GO], [T, GO, P], ['342', POW, '121']), '342', 0);
  check('656 友情の証: 技に付ける特殊技も0ガッツ', E.cardActionCost(db, st, 0, st.players[0].hand, [0, 1], 1), C[POW].guts);
  const k = (f) => { const s = scene([HE, GO, P], [T, GO, P], ['178', '178']); if (f) field(s, f); return E.cardActionCost(db, s, 0, s.players[0].hand, [0, 1], 0); };
  check('657 キック2枚(2+2)に、ホリィの声援・師匠のまなざし: 1枚ごとに足し引きした合計', [k('F118'), k('F256')], [2, 6]);
  const c = scene([T, GO, P], [T, GO, P], [POW, '121']); const before = E.cardAttackOptions(db, c).filter((o) => o.hand.length === 2).length;
  check('658 がんじがらめ: 技に付ける特殊技も出せない', [before > 0, E.cardAttackOptions(db, field(c, 'F257')).filter((o) => o.hand.length === 2).length], [true, 0]);
}
{ // 659・162
  const shot = (sp, b, hb) => { const st = scene([P, GO, T], b, ['054'], hb); return act(st, E.cardAttackOptions(db, st).find((o) => o.split && o.split.join() === sp)); };
  check('659 みんな下がれ: 割り振ったショットガンにも出せる', lost(pass(guard(shot('1,1,1', [T, GO, P], ['123']), '123')), 1), [0, 0, 0]);
  const hider = Object.keys(db.monsters).find((k) => db.monsters[k].species === C['107'].user) || T;
  const h = lost(pass(guard(shot('3,0,0', [hider, 'C-004', 'C-009'], ['107']), '107')), 1);
  check('162 隠れる: 割り振られた3点が、移した先に入る', [h[0], h[1] + h[2]], [0, 3]);
}
{ // 660
  let st = scene([GO, T, P], [T, GO, P], ['112', '030']); const pow = Object.values(C).find((c) => c.user === 'golem' && c.kind === 'pow' && !(c.effects || []).length); st.players[0].hand[1] = pow.no; st.players[0].mons[0].charge = { kinds: ['pow'], n: 2 };
  st = pass(act(st, E.cardAttackOptions(db, st).find((o) => o.type === 'breeder' && o.mon === 0 && o.target && o.target.m === 0))); const a = lost(st, 1)[0]; st = pass(atk(st, pow.no, 0));
  check('660 加勢は倍にならず、力をためた2倍はモンスターの技に残る', [a, lost(st, 1)[0] - a], [1, pow.damage * 2]);
}
{ // 661・161・662
  let st = scene([M, GO, P], [T, MO, P], ['104'], ['163']); st.players[1].mons[1].life = 3; st = pass(guard(atk(st, '104'), '163'));
  check('661 盾になる: 途中で倒れても、同じ攻撃の残りも引き受ける', st.players[1].mons.map((m) => m.life), [30, 0, 30]);
  st = atk(scene([GO, T, 'C-002'], [T, MO, 'C-002'], ['033'], ['163']), '033'); st = pass(guard(st, '163'));
  check('161 盾になる: 攻撃した側の味方のぶんは引き受けない', lost(st, 0)[1], 3);
  st = scene([GO, T, 'C-002'], [T, GO, 'C-002'], ['033'], ['036']); st.players[1].mons[1].airUntil = 99; st = pass(guard(atk(st, '033'), '036'));
  check('662 友をかばう: 空中のモンスターがかばっても、ダメージは消えない', lost(st, 1)[1], 3);
}
{ // 663・164
  let st = atk(scene([T, GO, P], [GE, GO, P], [POW], ['151', '151', '151']), POW, 0); st.pending.base = 8; const see = []; for (let i = 0; i < 3; i++) { st = guard(st, '151'); see.push(E.cardGuardPreview(db, st).after); }
  check('663 うけとめる: 重ねた枚数だけ半分になり、受けるダメージの見込みも合う', [see, lost(pass(st), 1)[0]], [[4, 2, 1], 1]);
  st = guard(atk(scene([M, GO, P], [T, GO, P], ['104'], ['123']), '104'), '123'); st = act(st, { type: 'pass' });
  check('164 みんな下がれのあと、次のモンスターの受けるダメージの見込みは0', E.cardGuardPreview(db, st).before === 0 || E.cardGuardPreview(db, st).after === 0, true);
}
{ // 678
  let st = scene([T, GO, P], [T, GO, P], [POW], ['111', '036']); st.players[1].mons[0].life = 1; st.players[1].mons[1].life = 1; st = pass(guard(guard(atk(st, POW, 0), '111'), '036'));
  check('678 根性: かばった側が受けたときは、出していない側は残らない', st.players[1].mons.slice(0, 2).map((m) => m.life), [1, 0]);
  st = scene([T, GO, P], [T, GO, P], [POW], ['111']); st.players[1].mons[0].life = 1; check('678 根性: 出した本人が受けるときは、ライフ1で残る', pass(guard(atk(st, POW, 0), '111')).players[1].mons[0].life, 1);
}
{ // 158・159
  const other = Object.values(C).find((c) => c.user === 'pixie' && c.damage && !(c.effects || []).length).no; let st = scene([P, GO, T], [T, GO, P], ['053', '052', '254', other]);
  st = pass(atk(pass(atk(st, '053', 0)), '052', 0)); st = act(st, opts(st, '254').find((o) => (o.target ? o.target.m === 0 : o.mon === 0))); check('158 オイリーオイル: 続けて2回攻撃したモンスターも、もう1回攻撃できる', !!atk(st, other, 0), true);
  const kick = Object.keys(C).find((n) => C[n].name === 'キック' && n !== '178'); st = scene([HE, GO, P], [T, GO, P], ['178', kick, '178']);
  check('159 キック: 同じ番号のキックとだけ組める', [...new Set(E.cardAttackOptions(db, st).filter((o) => o.hand.length === 2).map((o) => o.hand.join('+')))], ['0+2']);
}
{ // 前の版の見返し
  const games = JSON.parse(fs.readFileSync(path.join(__dirname, 'card-rules12-games.json'), 'utf8'));
  const run = (g, rules) => { let st = E.cardCreateGame(db, { decks: g.decks, seed: g.seed, first: g.first }); if (rules) st.rules = rules; for (const a of g.acts) { st = E.cardApplyAction(db, st, a); if (!st) return null; } return { turn: st.turn, winner: st.winner, life: st.players.map((p) => p.mons.map((m) => m.life)), hand: st.players.map((p) => p.hand.join()) }; };
  check(`版12で戦った${games.length}試合は、版12と伝えれば前の動きのままなぞれる`, games.filter((g) => JSON.stringify(run(g, 12)) === JSON.stringify(g.end)).length, games.length);
  check('版を伝えないと、どれも違う場になる(見本がルールの違いを見ている)', games.filter((g) => JSON.stringify(run(g)) === JSON.stringify(g.end)).length, 0);
  const rp = read('src/parts/93-card-replay.jsx');
  check('見返しは、記録の版を場に入れてからなぞる・版は14', [/const CARD_REPLAY_RULES = 14;/.test(rp), /rec\.rules < CARD_REPLAY_RULES\) st\.rules = rec\.rules;/.test(rp)], [true, true]);
}
console.log(fail ? `\n${fail}件のNGがあります` : '\nすべてOK');
process.exit(fail ? 1 : 0);
