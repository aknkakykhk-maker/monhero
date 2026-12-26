// 攻撃用のちから技・かしこさ技を、ルール本体の合法手から実行する。
// 期待値は説明と札面の数字から算出。効果テーブル、実装側のダメージ見積もりは使わない。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = p => fs.readFileSync(path.resolve(__dirname, '../../../monster-hero', p), 'utf8');
const { db, cardCreateGame, cardLegalActions, cardApplyAction, cardActionCost, cardFieldPlace } =
  vm.runInNewContext(read('data/card-battle-cards.js') + '\n;\n' + read('src/parts/82-card-battle-core.jsx') +
    '\n;({db:CARD_BATTLE_DATA, cardCreateGame, cardLegalActions, cardApplyAction, cardActionCost, cardFieldPlace})');
const attacks = Object.values(db.cards).filter(c => ['pow', 'int'].includes(c.kind))
  .sort((a, b) => a.no.localeCompare(b.no));
const legal = s => cardLegalActions(db, s);
const play = (s, a) => {
  const next = cardApplyAction(db, s, a);
  if (!next) throw Error('合法手の適用に失敗 ' + JSON.stringify(a));
  return next;
};
const main = s => legal(s).filter(a => a.hand && a.hand[0] === 0 && a.mon === 0);
const match = (txt, re) => Number(txt.match(re)?.[1] || 0);
const types = ['地上', '空中', '水中'];
function fixture(c, extra = [], sing = false) {
  const monster = Object.values(db.monsters).find(m => m.species === c.user && !m.main)?.no || 'C-001';
  const deck = monsters => ({ monsters, cards: Array(20).fill('100') });
  const s = cardCreateGame(db, { decks: [
    deck([monster, sing ? 'C-004' : monster === 'C-003' ? 'C-009' : 'C-003', monster === 'C-002' ? 'C-005' : 'C-002']),
    deck(['C-009', 'C-024', 'C-048'])
  ] });
  Object.assign(s, { turn: 3, active: 0, phase: 'main' });
  const [p, q] = s.players;
  p.hand = [c.no, ...extra];
  p.guts = Array(12).fill(c.no==='358'?'013':'106');
  p.discard = c.no==='358'?['013','017','022','023','024']:['106']; // ガリのちから・かしこさ・特殊・防御・回避を各1枚
  q.guts = Array(8).fill('014');
  q.hand = ['108', '106', '176', '109'];
  if (c.text.includes('ライフが2以下')) p.mons[0].life = 2;
  if (/ライフの減少分|ライフを回復/.test(c.text)) p.mons[0].life -= 3;
  return s;
}

function examine(c) {
  const t = c.text, diffs = [], memo = new Set();
  let n = 0, trials = 0;
  const check = (label, expected, observed) => {
    n++;
    if (JSON.stringify(expected) !== JSON.stringify(observed)) {
      diffs.push(label + ' ' + JSON.stringify(expected) + '→' + JSON.stringify(observed));
    }
  };
  const names = [...t.matchAll(/「([^」]+)」/g)].map(m => m[1]);
  const partner = name => attacks.find(x => x.name === name && x.user === c.user).no;
  const requires = t.includes('出さなければ');
  const extra = requires ? [...new Set(names)].map(partner) : [];
  const area = t.includes('全ての');
  const split = t.includes('割り振れ');
  const restricted = t.includes('空中にいるモンスターには、ダメージ') ? [0,2]
    : t.includes('地上にいるモンスターにしか') ? [0] : [0,1,2];
  const targets = area ? (t.includes('地上') ? [0] : t.includes('空中') ? [1] : [0,1,2]) : restricted;
  const aim = targets[0];
  const initial = fixture(c, extra);
  if (!area && !split) check('狙える相手', targets, main(initial).map(a => a.target?.m));
  if (t.includes('ライフが2以下')) {
    const s = fixture(c);
    s.players[0].mons[0].life = 3;
    check('残り3で出せる', false, !!main(s).length);
    memo.add('残り2と3');
  }
  if (requires) {
    for (const h of [[], [extra[0]], [extra[1]]]) check('不足時', 0, main(fixture(c,h)).length);
    memo.add('必須の2枚・不足時');
  }
  const cost = c.guts + (requires ? 0 : extra.reduce((a,b)=>a+db.cards[b].guts,0));
  if (cost) {
    const s = fixture(c,extra);
    s.players[0].guts.length = cost-1;
    check('ガッツ不足', 0, main(s).length);
  }

  function trial({ h = extra, damage = c.damage, target = aim, guard, shares, toss, last = false,
                   field, payment = cost, handSize = h.length + 1 } = {}) {
    trials++;
    const s = fixture(c, h);
    if (field) cardFieldPlace(db,s,0,field);
    if (last) s.players[1].mons[target].life = 1;
    const a = main(s).find(o => (area || split || o.target?.m === target) &&
      o.hand.length === handSize && (!shares || String(o.split) === String(shares)) &&
      (!toss || String(o.toss) === String(toss)));
    const label = [types[target],guard,shares,toss,field,h].filter(Boolean).join(' ');
    check(label+' 合法手', true, !!a);
    if (!a) return;
    let r = play(s,a);
    check(label+' 支払', payment, s.players[0].guts.length - r.players[0].guts.length);
    const g = no => legal(r).find(o=>o.type === 'guard' && r.players[1].hand[o.hand] === no);
    check(label+' 回避できる', !t.includes('回避されない'), !!g('109'));
    if (r.pending.targets[0].m === 0) {
      check(label+' まるまる可', !t.includes('防御によって'), !!g('106'));
    }
    if (guard) {
      const o = g(guard);
      check(label+' 守り', true, !!o);
      if (!o) return;
      r = play(r,o);
    }
    const hits = [0,0,0];
    while (r.pending) {
      r = play(r,{type:'pass'});
      for (const e of r.events) if (e.t==='hit' && e.p===1) hits[e.m]+=e.dmg;
    }
    if (t.includes('「ガリ」の技')) damage += 3;
    if (t.includes('ライフの減少分')) damage += 3;
    const dodged = ['108','109'].includes(guard);
    const dmg = [0,0,0];
    for (const j of (shares ? [0,1,2] : area ? targets : [target])) {
      let v = shares ? shares[j] : damage;
      if (t.includes(types[j]+'にいるモンスターには2倍')) v *= 2;
      if (j === target) {
        if (dodged) v = t.includes('半分のダメージ') ? Math.ceil(v/2) : 0;
        if (guard === '106') v = Math.max(0,v-3);
        if (guard === '176') v = 0;
        if (t.includes('ライフを0にしては')) v = Math.min(v,s.players[1].mons[j].life-1);
      }
      dmg[j] = v;
    }
    const [me, foe] = r.players;
    check(label+' 被弾値',dmg,hits);
    const hit = dmg.some(x=>x>0);
    check(label+' 相手残り',dmg.map((v,j)=>Math.max(0,s.players[1].mons[j].life-v)),foe.mons.map(m=>m.life));
    check(label+' 味方残り',s.players[0].mons.slice(1).map((m,i)=>Math.max(0,m.life-
      (t.includes('自分以外') && (!t.includes('地上') || i===0) ? damage : 0))),me.mons.slice(1).map(m=>m.life));
    let recoil = match(t,/自分は(\d+)ダメージ/);
    if ((t.includes('回避されなかった') && dodged) || (t.includes('回避された場合') && !dodged)) recoil = 0;
    const drain = t.includes('ライフを回復') ? Math.min(3,s.players[1].mons[target].life,dmg[target]) : 0;
    check(label+' 自分残り',s.players[0].mons[0].life-recoil+drain,me.mons[0].life);
    const loss = t.includes('ガッツを全て失う') ? 8 : match(t,/ガッツを(\d+)減らす/);
    const remain = guard==='109' ? 0 : 8-(guard ? db.cards[guard].guts : 0);
    check(label+' 相手ガッツ', hit ? Math.max(0,remain-loss) : remain,foe.guts.length);
    const returned = hit && t.includes('手札に戻る');
    const convert = hit && t.includes('ガッツになる');
    const gain = hit && t.includes('ランダムに1枚');
    check(label+' 自分ガッツ',12-payment+Number(convert||gain),me.guts.length);
    const count = pile => pile.filter(x=>x===c.no).length;
    const consumed = count([c.no,...h].slice(0,handSize));
    check(label+' 行き先', [count(s.players[0].hand)-consumed+Number(returned),Number(convert),
      consumed-Number(returned||convert)], [count(me.hand),count(me.guts),count(me.discard)]);
    if (toss) check(label+' 捨てた枚数', h.length-toss.length, me.hand.length);
    if (t.includes('次のターン攻撃できない')) {
      check(label+' 攻撃不可', dmg.map(v=>v>0),foe.mons.map(m=>m.stunTurn===4));
    }
    if (t.includes('次の相手のターン')) {
      for (const no of ['100','103']) for (const turn of [4,6]) {
        r.turn = turn;
        check(label+' 費用'+turn+no, dmg.map(v=>db.cards[no].guts+Number(turn===4&&v>0)),
          foe.mons.map((m,j)=>cardActionCost(db,r,1,[no],[0],j)));
      }
    }
    if (t.includes('次に使う')) {
      check(label+' 割引', [1, hit?1:3],['901','906'].map(no=>cardActionCost(db,r,0,[no],[0],0)));
    }
    if (t.includes('次の自分のターンまで')) check(label+' 無傷期限',hit?4:0,me.mons[0].safeUntil||0);
    return r;
  }

  if (split) {
    const d = c.damage;
    check('割り振り総数', (d+2)*(d+1)/2, main(initial).length);
    for (let x=0;x<=d;x++) for (let y=0;y<=d-x;y++) trial({shares:[x,y,d-x-y]});
    memo.add('全配分');
  } else {
    for (const target of area?[aim]:targets) trial({target});
    if (!t.includes('回避されない')) trial({guard: aim===0?'108':'109'});
    if (!t.includes('防御によって')) trial({guard: aim===0?'106':'176'});
    if (area) memo.add('範囲と味方');
    if (/ライフを回復|ライフを0に/.test(t)) {
      trial({last:true});
      memo.add('相手残り1');
    }
  }
  if (t.includes('連続して')) {
    for (const name of names) {
      const h = [partner(name)];
      const r = trial({h,handSize:1});
      check('次の'+name,true,!!r && !!main(r).length);
    }
    memo.add('続けて出せるか');
  }
  if (t.includes('枚同時')) {
    trial({h:[c.no],damage:match(t,/なら(\d+)のダメージ/),payment:2*c.guts});
    memo.add('同名2枚');
  }
  if (t.includes('2種類なら')) {
    const others = names.map(partner);
    for (const h of [...others.map(x=>[x]),...(others.length===2?[others]:[])]) {
      const amount = h.length===1 ? match(t,/2種類なら(\d+)/) : match(t,/3種類なら(\d+)/);
      trial({h,damage:amount,payment:c.guts+h.reduce((a,b)=>a+db.cards[b].guts,0)});
    }
    memo.add('異名の全組');
  }
  if (t.includes('好きな枚数')) {
    const h = ['106','108','109','111'];
    for (let i=0;i<16;i++) {
      const toss = h.map((_,k)=>k+1).filter((_,k)=>(1<<k)&i);
      trial({h,toss,damage:toss.length,handSize:1});
    }
    memo.add('捨て方16通り');
  }
  if (requires) {
    trial({field:'F256',payment:7});
    trial({field:'F118',payment:3});
    memo.add('場で3・4・7');
  }
  return { c, n, trials, diffs, memo:[...memo].join('、') };
}


// 「次の相手のターン」と「047 歌う」の重なりを、ターンを飛ばさない場合と比較する。
// 解釈が確定していないため基礎照合の合否には加えない。
function nextTurn(no, skip, respond) {
  let s = fixture(db.cards[no],['047'],true);
  s.players[1].hand = [respond];
  s = play(s,main(s)[0]);
  while (s.pending) s = play(s,{type:'pass'});
  if (skip) s = play(s,legal(s).find(a=>a.mon===1 && a.hand[0]===0));
  const end = r => play(play(r,{type:'endAttacks'}),{type:'guts',hand:[]});
  s = end(s);
  if (s.active===0) s=end(s);
  if (s.active!==1 || s.turn!==(skip?6:4)) throw Error('相手番を確認できない');
  const attack = main(s)[0];
  if (!attack) return '出せない';
  const after = play(s,attack);
  return String(s.players[1].guts.length-after.players[1].guts.length);
}
const overlaps = ['923','929','357'].map(no=>{
  const costs = [false,true].map(skip=>['100','103'].map(response=>nextTurn(no,skip,response)).join('／'));
  return '|'+[no+' '+db.cards[no].name,...costs].join('|')+'|';
});

const results = attacks.map(examine);
const sum = k=>results.reduce((n,x)=>n+x[k],0);
const ng = results.filter(x=>x.diffs.length);
console.log('# ちから技・かしこさ技の札別照合\n');
console.log(results.length+'枚、攻撃'+sum('trials')+'局面、'+sum('n')+'比較。期待値との差が出た札は'+ng.length+'枚。\n');
console.log('番号はデータ上の番号。「G／点」は札面の消費ガッツと基本ダメージ。比較数には、各局面での複数の値・出せない条件も含む。独立した勝率試験の回数には加えない。\n');
console.log('3ターン目の手札・ガッツなどを固定した局面で、説明と数字から期待値を計算した。地上のモッチー、空中のゴースト、水中のアローヘッドに対する合法手を取得し、実際に手を適用。ガッツの支払い、被弾値、敵味方の残りライフ、ガッツ増減、使用札の行き先を照合した。守りが可能な場合は原則として先頭の対象で回避と軽減も別に試した。半減の端数は残るダメージを切り上げ、吸収は実際に失ったライフまでとした。\n');
console.log('次ターンの攻撃禁止と無傷は期限の印、費用変化は計算関数、連続使用は次の合法手を照合。ランダムな効果は枚数を見た。デッキ全体の合法性、抽選の一様性、全ての場・守り・付加技との組み合わせまでは扱わない。文はカードデータの説明と補足から読んだ。絵の中の文字は照合外。\n');
console.log('読み方に注意が要る札は次の2枚。\n');
console.log('- **227 コンビネーション** は必須の2枚を一緒に出し、通常は補足どおり4ガッツで相手全員に8。全体カード「師匠のまなざし」で3枚に各+1がかかり7、「ホリィの声援」では必要札の0は下がらず3。補足の「4だけ」は通常時の説明と読める。');
console.log('- **358 魔神ファイナル** は「ガリ」の技5枚（ちから・かしこさ・特殊・防御・回避を各1枚）を捨て札に置くと3点。払う7枚もガリのちから技としたが加算されない。使用前の攻撃用3種だけを数えるという補足と一致する。\n');
console.log('## 組み合わせの確認（上の件数とは別に12局面）\n');
console.log('3ターン目の攻撃のあと、スエゾーが「047 歌う」を使う場合と使わない場合を比較。最初に動ける相手番に、被弾したモッチーが「100 もちき／103 ぺろりん」（通常は各2ガッツ）を出せるか、実際にいくつ払ったかを測った。\n');
console.log('|被弾した技|歌うなし（4ターン目）|歌うあり（6ターン目）|\n|---|---|---|');
console.log(overlaps.join('\n'));
console.log('\n**実測**　攻撃禁止は持ち越されるが、消費ガッツの加算は飛ばされた4ターン目で切れる。`82-card-battle-core.jsx` 1249〜1253行の `cardApplyAction` では飛ばすときに `stunTurn` のみを延長する。\n');
console.log('**解釈待ち**　047の補足は攻撃禁止の持ち越しを明記し、加算には触れていない。「次の相手のターン」に飛ばされた番も含めるか窓口で確認したい。\n');
console.log('## 札別の基礎照合\n');
console.log('|番号|札|G／点|効果文|追加条件|局面|比較|結果（差は期待→実測）|\n|---|---|---|---|---|---:|---:|---|');
for (const {c,n,trials,diffs,memo} of results) {
  console.log('|'+[c.no,c.name,c.guts+'／'+c.damage,c.text||'―',memo||'―',trials,n,diffs.join('、')||'一致'].join('|')+'|');
}
if (ng.length) process.exitCode=1;
