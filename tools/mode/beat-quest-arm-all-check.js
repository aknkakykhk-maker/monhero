#!/usr/bin/env node
// ビートクエストの28体の技の表(39-beat-quest-arm-all.jsx)を確かめる。31体で、印を入れた形で見る。
//   node tools/mode/beat-quest-arm-all-check.js            検査
//   node tools/mode/beat-quest-arm-all-check.js --table    31体 × 持てる武器の表(似た技・空振り・強弱の一覧つき)を md で出す
'use strict';
process.env.BQ_ALL31 = '1';
const fs = require('fs'), path = require('path'), { Q } = require('./beat-quest-measure'), { rankOf } = require('./beat-quest-tech-rank');
const ROOT = path.resolve(__dirname, '..', '..'), names31 = require('../masmon-battle/load').load().data.ALL_PLAYER_MONSTERS;
const TRIO = ['Mocchi', 'Tiger', 'Suezo'], SPS = Object.keys(Q.BEAT_QUEST_ARM_CAN), REST = SPS.filter((s) => !TRIO.includes(s));
const T = Q.BEAT_QUEST_ARM_TRIAL, lines = (f) => (Q.BEAT_QUEST_ARM_LINE_KIND[f] || '').split('|').length;
const gift = [...new Set(Object.values(Q.BEAT_QUEST_ARM_GIFTS).flat().map(([f]) => f))];
let bad = 0; const ok = (name, list) => { if (list.length) bad++; console.log(`${list.length ? 'NG' : 'OK'} ${name}${list.length ? `\n   ${list.length}件: ${list.slice(0, 60).join(' / ')}` : ''}`); };
// その種族が使える武器の、効果ごとの行
const rowsOf = (sp) => Object.entries(T[sp]).map(([key, [fx, turns, ...r]]) => ({ key, form: key.slice(0, -1), line: Number(key.slice(-1)), fx, turns, r })).map((x) => ({ ...x, can: Q.beatQuestArmCan(sp, x.form) }));
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8'), at = src.indexOf('const HERO_ATK_NAMES = {');
const HERO = Function('FLORIEL_OPEN', `${src.slice(at, src.indexOf('\n};', at) + 3)}; return HERO_ATK_NAMES;`)(true);
const real = (sp) => new Set([...HERO[sp].map((x) => x.name || x), ...names31[sp].unique.names]); // その種族が前から持っている技
// 相方が要る効果。右のどれかを、自分の武器(か自分の技)でかけられる事
const NEEDS = { longBuff: ['atkUp', 'defUp', 'regen'], spendBuff: ['atkUp', 'defUp', 'regen'], longWeak: ['defDown', 'atkDown', 'elWeak'], perWeak: ['defDown', 'atkDown', 'elWeak'], spendWeak: ['defDown', 'atkDown', 'elWeak'], vsDefDown: ['defDown'] };
const starterFx = (sp) => Object.values(Q.BEAT_QUEST_ARM_OWN[sp] || {}).flatMap((o) => Object.keys(o).filter((k) => !['power', 'guts', 'say', 'turns'].includes(k)));
const whiff = (sp) => { const L = rowsOf(sp).filter((x) => x.can), have = new Set([...L.map((x) => x.fx), ...starterFx(sp)]); return L.filter((x) => NEEDS[x.fx] && !NEEDS[x.fx].some((k) => have.has(k))); };
// 同じ効果で、威力も効果量×続くラウンドも同じか下・ガッツは同じか上(同じ技ランクどうし)
const beaten = (sp) => { const L = rowsOf(sp).filter((x) => x.can), out = []; for (const a of L) for (const b of L) if (a !== b && a.fx === b.fx) a.r.forEach(([, p, g, v], i) => { const [, p2, g2, v2] = b.r[i], w = v * (a.turns || 1), w2 = v2 * (b.turns || 1); if (p <= p2 && w <= w2 && g >= g2 && (a.key < b.key || p < p2 || w < w2 || g > g2)) out.push(`${sp} ${a.key}<${b.key} ${i + 1}段`); }); return out; };

if (process.argv.includes('--table')) {
  const S = { first: '1手目', pierce: '防御無視', crit: 'クリティカル', perWeak: '弱体に強い', vsDefDown: '防御ダウンに強い', spendBuff: '強化を使い切る', spendWeak: '弱体を使い切る', comboUp: '連続で強い', drain: '吸収', defDown: '防御を下げる', atkDown: '攻撃を下げる', elWeak: '属性の弱み', stagger: 'ひるみ', longWeak: '弱体を延ばす', longBuff: '強化を延ばす', calm: 'ヘイト減少', cover: 'かばう', teamGuts: 'ガッツ', atkUp: '与ダメージ', defUp: '被ダメージ減', wall: '次を防ぐ', regen: '毎ラウンド回復', heal: 'すぐ回復', revive: '復活', reload: '1ラウンド休み', reflect: '反射', lastStand: '致死回避' };
  const W = Object.fromEntries(Q.BEAT_QUEST_WEAPON_FORMS ? Q.BEAT_QUEST_WEAPON_FORMS.map((f) => [f.id, f.name]) : []);
  for (const sp of SPS) {
    const L = rowsOf(sp).filter((x) => x.can), n = {}; L.forEach((x) => { n[x.fx] = (n[x.fx] || 0) + 1; });
    console.log(`\n### ${names31[sp].name}\n\n効果 ${Object.keys(n).length}種・いちばん多い効果 ${Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${S[k]}×${v}`).join('、')}\n\n|武器|効果|技ランク1|2|3|4|\n|---|---|---|---|---|---|`);
    for (const x of L) console.log(`|${W[x.form] || x.form}${lines(x.form) > 1 ? x.line : ''}|${S[x.fx]} ${x.r.map((r) => r[3]).join('→')}${x.turns ? `・${x.turns}R` : ''}|${x.r.map(([nm, p, g]) => `${nm} ${p || '—'}/${g}`).join('|')}|`);
  }
  process.exit(0);
}

ok('28体の表がある・印は切のまま', [...REST.filter((s) => !T[s] || !Q.BEAT_QUEST_ARM_ALL[s]), ...(/^const BEAT_QUEST_ALL31_ON = typeof window !== 'undefined' && window\.__mhBeatQuestAll31 === true;/m.test(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-arm-all.jsx'), 'utf8')) ? [] : ['印'])]);
ok('持てる武器は全部の系統・持てない武器はお話でもらう種類だけ', REST.flatMap((sp) => {
  const want = [...Q.BEAT_QUEST_ARM_CAN[sp].flatMap((f) => Array.from({ length: lines(f) }, (_, i) => f + (i + 1))), ...gift.filter((f) => !Q.beatQuestArmCan(sp, f)).map((f) => f + 1)], have = Object.keys(T[sp]);
  return [...want.filter((k) => !have.includes(k)).map((k) => `${sp} ${k}が無い`), ...have.filter((k) => !want.includes(k)).map((k) => `${sp} ${k}が余る`)];
}));
ok('どの技も4段・数字がそろう', REST.flatMap((sp) => rowsOf(sp).filter((x) => x.r.length !== 4 || x.r.some((r) => r.length !== 4 || !r[0] || r.slice(1).some((v) => !Number.isInteger(v)))).map((x) => `${sp} ${x.key}`)));
ok('段が上がって損をしない(威力は1.25倍から・威力÷ガッツは下がらない)', Object.entries(Q.BEAT_QUEST_ARM_GRADES).flatMap(([k, G]) => G.rows.slice(1).flatMap(([p, g, v], i) => { const [p0, g0, v0] = G.rows[i]; return (p0 ? p * 4 >= p0 * 5 && p * g0 >= p0 * g : v / g >= v0 / g0 * 0.99) || k.startsWith('lastStand') ? [] : [`${k} ${i + 2}段`]; })));
ok('1体の中で名前を2回使わない(自分の技とも)', SPS.flatMap((sp) => { const L = [...rowsOf(sp).flatMap((x) => x.r.map((r) => r[0])), ...Q.beatQuestOwnTechs(sp).map((t) => t.name)]; return [...new Set(L.filter((n, i) => L.indexOf(n) !== i))].map((n) => `${sp} ${n}`); }));
// 名前の決まり(社長 r1226-784・785・787、窓口 2027-01-01): もともとの技は、もともとのランクの列にだけ置く。ランク5の名前は技ランク5のために取っておく
const orig = Object.fromEntries(SPS.map((sp) => [sp, new Set([...real(sp), ...rankOf(sp).keys(), ...Q.beatQuestOwnTechs(sp).map((t) => t.name)])])), made = (sp) => rowsOf(sp).flatMap((x) => x.r.map(([n], i) => ({ n, i, key: x.key }))).filter((x) => !orig[sp].has(x.n));
ok('もともとの技は、もともとのランクの列に有る(ランク5の名前は表に無い)', REST.flatMap((sp) => { const rk = rankOf(sp); return rowsOf(sp).flatMap((x) => x.r.map(([n], i) => (rk.has(n) && rk.get(n) !== i + 1 ? `${sp} ${x.key} ${n}(もともと${rk.get(n)}・表は${i + 1})` : ''))).filter(Boolean); }));
ok('作った名前の長さは、もともとの技の最長か9文字まで', REST.flatMap((sp) => { const mx = Math.max(9, ...[...orig[sp]].map((n) => [...n].length)); return made(sp).filter((x) => [...x.n].length > mx).map((x) => `${sp} ${x.n}`); }));
// 似た言葉 … カタカナ3文字から・漢字2文字のかたまり。同じランクの列で、となりの武器(表の並び)に同じ言葉が3つ続いたら赤
const words = (n) => n.match(/[ァ-ヶー]{3,}|[一-龯]{2}/g) || [], runs = (sp) => [0, 1, 2, 3].flatMap((i) => { const L = rowsOf(sp).map((x) => x.r[i][0]); return L.slice(2).flatMap((n, j) => words(n).filter((w) => words(L[j]).includes(w) && words(L[j + 1]).includes(w)).map((w) => `${sp} ランク${i + 1}「${w}」 ${L[j]}・${L[j + 1]}・${n}`)); });
ok('同じランクに、似た言葉が続かない', REST.flatMap(runs));
ok('作った名前が、ほかの種族・港のボスの技と重ならない', (() => { const m = new Map(), s = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-battle.jsx'), 'utf8'), at9 = s.indexOf('const BEAT_QUEST_PORT_MOVES = '), port = Object.keys(Function(`${s.slice(at9, s.indexOf('\n});', at9) + 4)} return BEAT_QUEST_PORT_MOVES;`)()); port.forEach((n) => m.set(n, ['港のボス'])); SPS.forEach((sp) => made(sp).forEach(({ n }) => m.set(n, [...(m.get(n) || []), sp]))); return [...m].filter(([, l]) => l.length > 1).map(([n, l]) => `${n}(${l.join('・')})`); })());
ok('前から持っている技(ランク1〜4)が、持てる武器か、もらう武器のどこかで出る', REST.flatMap((sp) => { const rk = rankOf(sp), L = new Set([...rowsOf(sp).flatMap((x) => x.r.map((r) => r[0])), ...Q.beatQuestOwnTechs(sp).map((t) => t.name)]); return [...real(sp)].filter((n) => rk.get(n) < 5 && !L.has(n)).map((n) => `${sp} ${n}`); }));
ok('同じ効果の武器どうしで、完全に負ける物が無い', SPS.flatMap(beaten));
ok('相方の要る効果が空振りしない', SPS.flatMap((sp) => whiff(sp).map((x) => `${sp} ${x.key} ${x.fx}`)));
ok('回復か吸収の技を、持てる武器に1つは持つ(刻印「いたわり」が空振りしない)', SPS.filter((sp) => !rowsOf(sp).some((x) => x.can && ['heal', 'regen', 'revive', 'drain'].includes(x.fx))));
ok('ボス専用武器の鈴・斧・手甲は、だれが持っても要る能力が付く', REST.flatMap((sp) => [['u_bell', 'bell', 'regen'], ['u_axe', 'axe', 'defDown'], ['u_gauntlet', 'gauntlet', 'cover']].filter(([uniq, form, fx]) => { const t = Q.beatQuestArmTech({ uid: 'x', form, tier: 9, rarity: 'R', uniq }, sp); return !t || !t.armRole[fx]; }).map(([u]) => `${sp} ${u}`)));
ok('似た効果ばかりにならない(持てる武器の効果は10種から・同じ効果は4つまで・値を動かさない3体は5つまで)', SPS.flatMap((sp) => { const n = {}; rowsOf(sp).filter((x) => x.can).forEach((x) => { n[x.fx] = (n[x.fx] || 0) + 1; }); const top = Object.entries(n).filter(([, v]) => v > (TRIO.includes(sp) ? 5 : 4)); return [...(Object.keys(n).length < 10 ? [`${sp} ${Object.keys(n).length}種`] : []), ...top.map(([k, v]) => `${sp} ${k}×${v}`)]; }));
ok('同じ種類の武器で、28体の効果が1つに固まらない', Object.keys(Q.BEAT_QUEST_ARM_LINE_KIND).filter((f) => !['cannon', 'knuckle', 'mirror', 'flag'].includes(f)).flatMap((f) => { const n = {}; REST.filter((sp) => Q.beatQuestArmCan(sp, f)).forEach((sp) => { const k = T[sp][f + 1][0]; n[k] = (n[k] || 0) + 1; }); return Object.keys(n).length < 2 ? [`${f} ${Object.keys(n)}`] : []; }));
ok('自分の技: 1つめは効果なし・2つめは効果1つで、威力もガッツも1つめより大きい', REST.flatMap((sp) => { const [a, b] = Q.beatQuestOwnTechs(sp).map((t) => Q.BEAT_QUEST_ARM_OWN[sp][t.id]).sort((x, y) => Object.keys(x).length - Object.keys(y).length); const fx = (o) => Object.keys(o).filter((k) => !['power', 'guts', 'say', 'turns'].includes(k)); return fx(a).length === 0 && fx(b).length === 1 && b.power > a.power && b.guts > a.guts ? [] : [sp]; }));
ok('効果の文は「名前+数字」', REST.flatMap((sp) => Q.BEAT_QUEST_ARM_CAN[sp].flatMap((form) => Array.from({ length: lines(form) }, (_, i) => Q.beatQuestArmTech({ uid: 'x', form, line: i + 1, tier: 1, rarity: 'N' }, sp))).filter((t) => !t.say || (!/\d/.test(t.say) || [...t.say].length > 20)).map((t) => `${sp} ${t.name} ${t.say}`)).filter((x) => !/次のラウンド使用不可/.test(x)));
// 動きの表(39-beat-quest-arm-all-motion.jsx)。敵へ当てる技は、全部が本当にある振り付けを引ける
const M = (() => { const part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8'), bout = part('39-beat-quest-bout.jsx'), moves = part('56-monsuc-boutfx-moves.jsx'), near = bout.slice(bout.indexOf('const BEAT_QUEST_BOUT_NEAR'), bout.indexOf('const BEAT_QUEST_BOUT_LEND')), fam = /const MSX_FX_FAMILY = .*\n/.exec(moves)[0]; return Function(`${fam}${near}${part('39-beat-quest-arm-all-motion.jsx').split('// 種族 → { 技の名前')[0]};return { FAM: MSX_FX_FAMILY, NEAR: BEAT_QUEST_BOUT_NEAR, KEYS: BEAT_QUEST_ARM_ALL_KEYS, OF: BEAT_QUEST_ARM_ALL_MOTION, BASIC: beatQuestArmAllBasic };`)(); })();
const MOVES = {}, movesOf = (f) => MOVES[f] || (MOVES[f] = fs.readFileSync(path.join(ROOT, `monster-hero/data/bout-moves/${f}.js`), 'utf8')), hasMove = (f, n) => /* 素朴な動きは、28体で共通のファイル(ミタラシはモッチーのファイル)に、その名前で作ってあるか */ (/^(bq:)?素・/.test(n) ? movesOf(n.startsWith('bq:') ? 'beat-quest-basic' : 'beat-quest-mocchi').includes(`${n.startsWith('bq:') ? 'row' : 'so'}('${n.split('・')[1]}', `) : new RegExp(`(^|[\\s{,])["']?${n.replace(/[.*+?^$()|[\]\\]/g, '\\$&')}["']?\\s*[:=]\\s*(\\{|\\(|[A-Za-z])`, 'm').test(movesOf(f)) || movesOf(f).includes(`.${n} =`) || (f === 'mocchi' && /^(大|超)?モッチ砲$/.test(n)));
const motionRows = (sp) => { const f = M.FAM[sp], K = { ...M.BASIC(sp) /* 素朴な動きの記号 */, ...Object.fromEntries((M.KEYS[f] || '').split(' ').filter(Boolean).map((x) => [x[0], x.slice(2)])) }, T9 = Object.fromEntries((M.OF[sp] || '').trim().split(/[|\n]/).filter(Boolean).map((l) => l.split(' '))); return rowsOf(sp).filter((x) => x.r[0][1] > 0).map((x) => ({ ...x, mv: x.r.map(([n], i) => { const c = (T9[x.key] || '')[i]; if (c && c !== '-') return K[c] || `記号${c}`; if (!real(sp).has(n)) return ''; const N = M.NEAR[f] || {}; return N[n] || (f === 'mocchi' && /モッチ砲/.test(n) ? (/^(大モッチ砲|モッチ砲)$/.test(n) ? n : /大モッチ砲$/.test(n) ? '大モッチ砲' : '超モッチ砲') : n); }) })); };
const DONE = REST.filter((sp) => M.OF[sp]); if (DONE.length < REST.length) console.log(`-- 動きの表がまだ無い: ${REST.filter((sp) => !M.OF[sp]).join(' ')}`);
ok('敵へ当てる技が全部、本当にある動きを引ける', DONE.flatMap((sp) => motionRows(sp).flatMap((x) => x.mv.map((m, i) => (!m ? `${sp} ${x.key} ${x.r[i][0]} が無い` : hasMove(M.FAM[sp], m) ? '' : `${sp} ${x.key} ${x.r[i][0]} → ${m} は無い動き`)).filter(Boolean))));
ok('1つの武器の4段に、同じ動きを2回使わない', DONE.flatMap((sp) => motionRows(sp).filter((x) => new Set(x.mv).size < 4).map((x) => `${sp} ${x.key} ${x.mv.join('/')}`)));
ok('持てる武器の同じ動きは、1体の中で 1割2分まで(動きの種類が少ないなかまは、ならした数の1.75倍まで)', DONE.flatMap((sp) => { const L = motionRows(sp).filter((x) => x.can).flatMap((x) => x.mv), n = {}; L.forEach((m) => { n[m] = (n[m] || 0) + 1; }); return Object.entries(n).filter(([, v]) => v > Math.max(5, Math.ceil(L.length * 0.12), Math.ceil(L.length / M.KEYS[M.FAM[sp]].split(' ').length * 1.75))).map(([m, v]) => `${sp} ${m}×${v}/${L.length}`); }));
// カメラの引きの名前 pull は (S) だけを受け取る形。(S, q) の別の関数に使うと、横画面で場面が止まる(モノリスの「わらわら」で起きた)
ok('動きのファイルで、カメラの引きの名前 pull を別の用に使っていない', [...new Set(Object.values(M.FAM))].filter((f) => M.KEYS[f]).filter((f) => /[\s{,]pull(:\s*(\(\w+,|function)|\(\w+,)/.test(movesOf(f))));
// 体の届く所の表(39-beat-quest-bout-room.jsx)。もう無い動き・読めない書き方・時刻の並びの乱れ
const ROOM = Function(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-bout-room.jsx'), 'utf8')};return BEAT_QUEST_BOUT_SPACE;`)();
ok('体の届く所の表が、本当にある動きを指し、読める', Object.entries(ROOM).flatMap(([k, v]) => { const i = k.indexOf('/'), f = k.slice(0, i), n = k.slice(i + 1), out = []; if (!M.KEYS[f] || !(n.startsWith('bq:') || hasMove(f, n))) out.push(`${k} は無い動き`); for (const r of v.split('|')) { const [h, ...L] = r.split(' '), P = L.map((x) => x.split(':').map(Number)); if (!/^[ubfUBFs]$/.test(h) || !L.length || P.some((p) => p.length !== 2 || !p.every(Number.isFinite)) || P.some((p, j) => j && p[0] < P[j - 1][0])) out.push(`${k} の ${h}`); } return out; }));
console.log(bad ? `${bad}件 NG` : `全部OK(28体・武器の技 ${REST.reduce((a, s) => a + rowsOf(s).length * 4, 0)}個)`); process.exit(bad ? 1 : 0);
