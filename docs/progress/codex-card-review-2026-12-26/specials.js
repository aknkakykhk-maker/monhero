// node specials.js > specials.md
// 各札の文から期待値を手で設定。本体の効果データを正解表にしない。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.resolve(__dirname, '../../../monster-hero', file), 'utf8');
const { db, cardCreateGame, cardAttackOptions, cardGuardOptions, cardApplyAction, cardMonType, cardActionCost } =
  vm.runInNewContext([read('data/card-battle-cards.js'), read('src/parts/82-card-battle-core.jsx'),
    '({ db:CARD_BATTLE_DATA, cardCreateGame, cardAttackOptions, cardGuardOptions, cardApplyAction, cardMonType, cardActionCost })'
  ].join('\n;\n'));
const cards = Object.values(db.cards).filter(c => ['spe', 'fld'].includes(c.kind)).sort((a,b) => a.no.localeCompare(b.no));
const rows = [];
let st, me, foe, id;
const arr = (n, no) => Array(n).fill(no);
function set(state) {
  if (!state) throw new Error(id + 'で操作できません');
  st = state;
  [me,foe] = st.players;
}
function start(a = '009', b = '009', ally = '021', enemy = '001') {
  const deck = (one,two) => ({
    cards: [...arr(20,'098'), '100','101','102','103','104'],
    monsters: [one, one===two?'004':two, [one,two].includes('003')?'030':'003'].map(n => 'C-' + n)
  });
  set(cardCreateGame(db, {decks: [deck(a,ally),deck(b,enemy)], seed: 1226}));
  apply({type: 'setupGuts',hand: []});
  st.turn = 7;
  for (const player of st.players) {
    player.guts = ['001','002','003','004','005','006','007','008'];
    player.hand = ['106','108','350','109','100'];
    player.discard = ['188','297','104','109','101'];
  }
  me.hand = [id,'100','105','097','098'];
}
const mon = () => me.mons[0];
const target = () => foe.mons[0];
function apply(action) { set(cardApplyAction(db, st, action)); }
function options(no, extra) {
  const hand = st.players[st.active].hand;
  return cardAttackOptions(db, st).filter(a => hand[a.hand[0]] === no &&
    (extra ? a.hand.length === 2 && hand[a.hand[1]] === extra : a.hand.length === 1));
}
const possible = (no, extra) => options(no,extra).length > 0;
function play(no = id, extra, pred = () => true) {
  const act = options(no,extra).find(pred);
  if (!act) throw new Error([id, no, extra, '手がありません'].join(' '));
  if (extra === '366') act.bind = '転がる';
  apply(act);
  if (st.pendingPray) apply({type:'pray'});
}
function pass() { while (st.pending) apply({type:'pass'}); }
function next() { apply({type:'endAttacks'}); apply({type:'guts', hand:[]}); }
const choose = pick => apply({type:'choose', pick});
const ko = x => Object.assign(x, {ko:true, life:0});
const guards = () => cardGuardOptions(db, st).map(g => st.players[st.pending.defender].hand[g.hand]).join(',');
const cost = (no,mi=0) => cardActionCost(db, st,st.active,[no],[0],mi);
const type = m => cardMonType(m,st.turn);
const hit = no => {
  const before = target().life;
  play(no);
  pass();
  return before - target().life;
};
const fmt = x => String(JSON.stringify(x)).replaceAll('true','○').replaceAll('false','×').replaceAll('"','');
function check(label, want, got) {
  rows.push({id, label, want:fmt(want), got:fmt(got), ok: JSON.stringify(want) === JSON.stringify(got)});
}
for (const c of cards) {
  id = c.no;
  const normal = Object.values(db.monsters).find(m=>m.species===c.user && !m.main);
  const user = normal ? normal.no.slice(2) : '009';
  start(user);
  switch (id) {
    case '009': case '070': case '362': case '363': case '274': case '349': case '366': case '346': {
      const base = ({'009':'005','070':'061','362':'061','363':'074'})[id] || '100';
      if (id === '346') start('009','056');
      me.hand = [base,id];
      if (id === '349') target().guardTurn = st.turn;
      play(base,id);
      const expected = {
        '009':'106,350','070':'106,350','362':'108,109','363':'','274':'108,350',
        '349':'','366':'106,350,109','346':'350'
      }[id];
      check(base + 'に付けた時の守備候補' + (id === '349' ? '（守備済み）' : id === '346' ? '（派生056）' : id === '366' ? '（転がる指定）' : ''), expected || 'なし', guards() || 'なし');
      if (id==='349') {
        start('009','009','001'); me.hand=['005','104','349']; foe.hand=['350','123'];
        play('005',null,a=>a.target.m===1);
        apply(cardGuardOptions(db,st).find(g=>g.hand===0)); pass();
        const before = foe.mons[1].life;
        play('104','349');
        apply(cardGuardOptions(db,st).find(g=>g.hand===0)); pass();
        check('005を350で守った2体目の被害（104＋349に1体目が123）',2,before-foe.mons[1].life);
      }
      break;
    }
    case '010': case '273': case '277':
      play(); next();
      check('相手の次の番に攻撃禁止の位置', id==='010' ? [1,2,3] : [1], foe.mons.flatMap((m,i)=>m.stunTurn===st.turn ? [i+1] : [])); break;
    case '022': case '137': case '186': case '303': {
      const pick = id==='186' ? 0 : id==='303' ? 1 : 2;
      const expected = id==='186' ? ['188','109'] : id==='303' ? ['297'] : null;
      play();
      if (expected) check('回収候補', expected, st.pendingChoice.cands.map(i=>me.discard[i]));
      choose(pick);
      check(id==='137'?'山札の底':'選んだ後の手札末尾', ['188','297','104'][pick], id==='137'?me.deck[0]:me.hand.at(-1)); break;
    }
    case '034': case '210': case '246': {
      const [no,damage] = {'034':['025',3],'210':['202',2],'246':['243',5]}[id];
      start(user,'027'); me.hand=[id,no]; play(); next(); next();
      check(no+'の被害と溜め消費', [damage*2,true], [hit(no),!mon().charge]);
      start(user); me.hand=[id,no]; play(); next(); play('100'); pass(); next();
      check('途中で被弾した場合の被害', damage, hit(no)); break;
    }
    case '045': case '304': {
      const seen = foe.hand.join(',');
      play();
      if (id==='304') apply({type:'reveal'});
      check('見た相手の手札', seen, st.events.find(e=>e.t==='peek')?.hand.join(','));
      if (id==='304') { choose(1); check('相手の手札枚数と捨てた札',[4,'108'],[foe.hand.length,foe.discard.at(-1)]); }
      else check('山札の減少',1,20-me.deck.length);
      break;
    }
    case '046': case '057': case '269': case '365':
      foe.hand=['100','104','365'];
      play(); next();
      check('次の番の100の対象、104と365の可否',
        id==='057'?[[2,3],false,true]:id==='269'?[[1],false,true]:[[1],true,false],
        [[...new Set(options('100').map(a=>a.target.m+1))],possible('104'),possible('365')]); break;
    case '047':
      play(); next(); check('7手番目から次の担当と手番数',[0,9],[st.active,st.turn]); break;
    case '058': case '113':
      mon().life=1; play(); check('ライフ1から回復',id==='113'?2:4,mon().life); break;
    case '082': case '305':
      start(user,'009','009');
      play(); play('100'); check('味方の100に対する守備候補',id==='082'?'106,350':'108,109',guards()); break;
    case '083': case '175': case '294': {
      const no = {'083':'074','175':'173','294':'288'}[id];
      me.hand=[id,no,no]; play(); play(no); pass();
      check(no+'をもう1枚使用',true,possible(no)); break;
    }
    case '094':
      play(); choose(0);
      check('100を捨てた後の手札、引いた枚数、捨てた札',[5,2,'100'],[me.hand.length,20-me.deck.length,me.discard.at(-1)]); break;
    case '095':
      play();
      check('捨てる担当と枚数',[1,1],[st.pendingDiscard.p,st.pendingDiscard.n]);
      apply({type:'discard',hand:[1]});
      check('相手手札と捨てた札',[4,'108'],[foe.hand.length,foe.discard.at(-1)]); break;
    case '110': case '121': case '124': case '345': case '330': {
      const base = id==='330'?'322':'100';
      me.hand=[id,base];
      if (id==='110'||id==='345') {
        mon().life=3; check('ライフ3で付ける',false,possible(base,id)); mon().life=2;
      }
      if (id==='124') { check('山札ありで付ける',false,possible(base,id)); me.deck=[]; }
      const life=mon().life;
      play(base,id); pass();
      check(base+'の打点と自傷', [{'110':6,'121':5,'124':9,'345':5,'330':4}[id],id==='330'?2:0],
        [st.events.find(e=>e.t==='hit'&&e.p===1).dmg,life-mon().life]);
      break;
    }
    case '114':
      play(); check('山札減、支払後のガッツ、追加攻撃',[5,10,false],[20-me.deck.length,me.guts.length,possible('100')]);
      start(); me.playedTurn=st.turn; check('既にカード使用後',false,possible(id)); break;
    case '122': {
      const contents = [...me.deck,'100'].sort().join(',');
      const seed=me.rng; play(); choose(0);
      check('山札枚数、手札枚数、乱数進行、札の保存',[20,4,true,true],[me.deck.length,me.hand.length,me.rng!==seed,[...me.deck,me.hand.at(-1)].sort().join(',')===contents]); break;
    }
    case '125':
      mon().life=3; play();
      check('ライフ3でのKO、ガッツ増',[true,3],[mon().ko,me.guts.length-8]); break;
    case '126':
      play(); check('双方のガッツ',[0,0],[me.guts.length,foe.guts.length]); break;
    case '127': case '250':
      check('味方3体で使う',false,possible(id));
      me.mons.slice(1).forEach(ko); play();
      if (id==='127') check('山札20枚で支払後の山札とガッツ',[0,24],[me.deck.length,me.guts.length]);
      else { hit('100'); check('100の後にさらに098',true,possible('098')); }
      break;
    case '128': case '174':
      ko(me.mons[1]); mon().life=3; play();
      check('復活した子のライフと攻撃禁止、使用者のKO',[id==='128'?4:3,true,id==='174'],[me.mons[1].life,me.mons[1].stunTurn===st.turn,mon().ko]);
      if (id==='174') {
        start(user); ko(me.mons[1]); play();
        check('ゴースト5からヒノトリ（上限4）へ。仕様書の上限を適用',4,me.mons[1].life);
      }
      break;
    case '149': {
      const orig = foe.hand.join(',');
      play(); check('元の5枚が山札の底、引いた後の手札と山札',[true,4,21],[foe.deck.slice(0,5).join(',')===orig,foe.hand.length,foe.deck.length]); break;
    }
    case '150':
      check('他種の100を単独、付属、かしこさ105に付属',[false,true,false],[possible('100'),possible('100',id),possible('105',id)]);
      play('100',id); pass(); check('100の実被害',3,7-target().life); break;
    case '185': case '293':
      check('選べる持ちょう',['air','ground'],options(id).map(a=>a.form));
      play(); check('空中を選択した結果、引いた数',['air',1],[type(mon()),20-me.deck.length]); break;
    case '197':
      me.hand=[id,'113','253','278']; mon().life=1; play(); play('113'); play('253');
      check('ブリーダー3枚目',true,possible('278')); break;
    case '198':
      play(); next(); play('100'); pass();
      check('相手番に100を受けた被害',0,mon().max-mon().life);
      next(); check('次の自分の番で安全が終了',true,mon().safeUntil<st.turn); break;
    case '209': case '343': case '347': {
      const base = {'209':'205','343':'337','347':'104'}[id];
      me.hand=[base,id]; play(base,id); pass();
      check(base+'（元3）の合計支払',{'209':1,'343':2,'347':3}[id],8-me.guts.length);
      if (id==='347') {
        for (const [species,no] of [['005','054'],['050','340']]) {
          start(species); me.hand=[no,id]; foe.hand=['123'];
          const multi = a=>a.split.filter(Boolean).length>=2;
          const multiUsed=options(no,id).some(multi);
          play(no,null,multi);
          check(no+'を複数に割り振る場合の123、347の可否',[true,true],[guards()==='123',multiUsed]);
        }
      }
      break;
    }
    case '221': case '222':
      me.hand=['221','222','213']; mon().life=id==='222'?2:6;
      if (id==='222') check('まゆ化前に羽化',false,possible(id));
      play('221'); next();
      if (id==='221') {
        me.hand=['222','213','224','109'];
        play('100'); check('守りの選択数',0,cardGuardOptions(db,st).length); pass();
        next(); check('213、羽化の可否',[false,true],[possible('213'),possible('222')]);
      } else {
        next(); play('222');
        check('交代後のサブと全快',['worm',true],[mon().sub,mon().life===mon().max]);
      }
      break;
    case '234':
      me.hand=[id,'225']; play();
      check('対象と再攻撃',['air',true],[type(target()),possible('225')]);
      next(); check('次の番の対象','ground',type(target())); break;
    case '245':
      foe.hand=['278','100']; play(); next(); play('278');
      check('泣き真似のガッツ減少',0,8-me.guts.length); break;
    case '251':
      play(); next(); play('100');
      check('守りの選択数',0,cardGuardOptions(db,st).length);
      pass(); next(); check('次の自分のターン100の被害',6,hit('100')); break;
    case '252': {
      const seed=me.rng; play();
      check('ガッツ、山札、乱数進行',[0,28,true],[me.guts.length,me.deck.length,me.rng!==seed]); break;
    }
    case '253':
      play(); check('減ったライフ、引いた数',[1,1],[mon().max-mon().life,20-me.deck.length]); break;
    case '254':
      check('攻撃前の使用',false,possible(id)); hit('100');
      play(); check('100の後に098',true,possible('098')); break;
    case '276':
      me.hand=[id,'114','127','F115'];
      check('突進、4消費、全体への付属',[true,false,false],[possible('114',id),possible('127',id),possible('F115',id)]);
      play('114',id); check('突進の5枚分を除く支払',0,13-me.guts.length); break;
    case '278':
      play(); check('相手ガッツ減',1,8-foe.guts.length); break;
    case '279':
      play(); check('残り4枚を捨てて引いた数と手札',[4,4],[20-me.deck.length,me.hand.length]); break;
    case '306':
      play(); check('相手山札減、捨て札増',[3,3],[20-foe.deck.length,foe.discard.length-5]); break;
    case '342':
      start(user,'009','003');
      me.hand=[id,'034','026','121','278']; play();
      check('味方の034、026＋121、278の必要ガッツ',[0,3,1],
        [cost('034',1),cardActionCost(db,st,0,['026','121'],[0,1],1),cost('278',-1)]); break;
    case '348':
      start('054'); me.hand=[id,'010'];
      check('派生054のサブ種族の010を単独、付属',[false,true],[possible('010'),possible('010',id)]);
      play('010',id); next(); check('次の番で攻撃を止めた数',3,foe.mons.filter(m=>m.stunTurn===st.turn).length);
      start('054'); me.hand=['074','009','348'];
      check('派生054、074＋サブの009＋348を出せるか',true,cardAttackOptions(db,st).some(a=>a.mon===0 && a.hand.length===3)); break;
    case '351':
      mon().stunTurn=st.turn; check('使用前の100',false,possible('100'));
      play(); check('使用後の100',true,possible('100')); break;
    case '352':
      start('001','009','002');
      play(id,null,a=>a.fuse.a===0 && a.fuse.b===1);
      check('合体後のメイン、サブ、2体目KO、攻撃禁止',['tiger','gali',true,true],
        [mon().main,mon().sub,me.mons[1].ko,mon().stunTurn===st.turn]); break;
    case '364':
      play(); check('双方の残った手札',[0,0],[me.hand.length,foe.hand.length]); break;
    case '912':
      play(); check('ガッツ増、使用札を除く捨て札減',[2,2],[me.guts.length-8,6-me.discard.length]); break;
    case '931':
      start('921','009','004','921');
      play(); next();
      check('地上100と105、水中923の費用',[4,6,2],[cost('100'),cost('105'),cost('923',1)]);
      start('921','009','004','921'); me.hand=[id,'047','277'];
      play(); play('277',null,a=>a.target.m===2); play('047'); next(); next();
      check('047で相手番を飛ばした後、次に相手が動く手番と地上100の費用',[10,4],[st.turn,cost('100')]);
      check('同時に使った277が3体目の攻撃を止める',true,foe.mons[2].stunTurn===st.turn); break;
    case 'F115':
      play(); check('山札減、手札枚数',[1,5],[20-me.deck.length,me.hand.length]); break;
    case 'F116': case 'F117': case 'F261':
      play(); check('105（元6）の実被害',id==='F117'?4:7,hit('105'));
      start(); play(); check('100（元3）の実被害',id==='F116'?4:3,hit('100')); break;
    case 'F118': case 'F256':
      me.guts.push('011'); me.hand=[id,'100','121']; play(); play('100','121');
      check('100＋121（元2＋2）の合計支払',id==='F118'?2:6,st.pending.cost); break;
    case 'F119': case 'F258':
      me.hand=[id,'100','102','121']; play();
      check('3、4、3＋2の技の可否',id==='F119'?[false,true,true]:[true,false,false],
        [possible('100'),possible('102'),possible('100','121')]); break;
    case 'F120': {
      const top=foe.deck.slice(-2).reverse().join(',');
      play(); next(); check('上2枚の捨て札行きと山札減（満杯でガッツ1）',[true,3],
        [foe.discard.slice(-2).join(',')===top,20-foe.deck.length]); break;
    }
    case 'F255':
      start('009','056'); play(); play('100'); check('派生056に残る守り','350',guards()); break;
    case 'F257':
      me.hand=[id,'365','100','121']; play();
      check('特殊単独、100＋121、100単独の可否',[false,false,true],[possible('365'),possible('100','121'),possible('100')]); break;
    case 'F259': case 'F262': {
      const types = () => st.players.flatMap(pl=>pl.mons.map(type));
      const orig=types(); foe.hand=['F115']; play();
      check('場の全員の持ちょう',arr(6,id==='F259'?'ground':'air'),types());
      next(); play('F115'); check('場の交代で全員が元通り',true,types().join()===orig.join()); break;
    }
    case 'F260':
      play(); apply({type:'endAttacks'});
      check('攻撃側3体と防御側3体の被害',[1,1,1,0,0,0],st.players.flatMap(pl=>pl.mons.map(m=>m.max-m.life))); break;
    case 'F263':
      play(); apply({type:'endAttacks'});
      check('2枚、3枚をガッツにする可否',[true,false],[[0,1],[0,1,2]].map(hand=>!!cardApplyAction(db,st,{type:'guts',hand}))); break;
    default: throw new Error('未対応 ' + id);
  }
}
if (new Set(rows.map(r=>r.id)).size !== cards.length) throw new Error('未照合あり');

const diffs = rows.filter(r=>!r.ok);
const diffCards = new Set(diffs.map(r=>r.id));
const say = line => console.log(line);
say('# 特殊技と全体カードの照合\n');
say(`特殊技${cards.filter(c=>c.kind==='spe').length}枚、全体カード${cards.filter(c=>c.kind==='fld').length}枚。計${rows.length}項目中${rows.length-diffs.length}項目で想定と一致。読み取りを確認したいのは${diffCards.size}枚、${diffs.length}項目。\n`);
say('同じ場所で `node specials.js` を実行するとこの表を出力する。カードの文は `card-battle-cards.js` の text。各文を読んで期待値を手入力し、`82-card-battle-core.jsx` の cardAttackOptions、cardGuardOptions、cardApplyAction 等で照合した。カード画像に描かれた文字は未照合。\n');
say('乱数の種を1226に固定し、7手番目、両者8ガッツ、山札20枚に設定。標準の防御側の手札は106・108・350・109・100。条件ごとに手札やライフなどを設定し、その後はルール関数で進めた。通常の山札の構成や引く確率は再現していない。対象90枚を少なくとも1場面ずつ調べた。ランダム選択の均一性や全組合せは未確認。\n');
say('## 文からの想定と違った場面\n');
say('以下は今回の実測。各カードの解釈は窓口で確認したい。数字を変える提案は含まない。\n');
say('- **347 急襲**　104さくら吹雪に使うと、3を半分にして切り上げた2と急襲の1で計3。054・340ショットガンでは複数の相手に割り振っても使えない。同じ「複数のモンスターにダメージを与える技」を条件とする123みんな下がれは両方に使える。cardAttachOk が全体攻撃の印だけを見るため。対象に割り振り技を含むかを確認したい。もとの消費ガッツはそれぞれ3と2。仮に付けても全体カードが場にない場合の合計支払いは変わらない。');
say('- **348 太古の記憶**　C-054（メインはナーガ、サブはライガー）で010吠えに付けると発動。ところが074つき＋009電光石火＋348という手は出ない。cardAttackOptions は付ける札を主技として扱わず、cardAttachOk は主技が特殊技であることを求める。サブの特殊技のうち、技に付ける札も対象かを確認したい。');
say('- **349 挟み撃ち**　守備済みの相手本人には防御・回避の候補が出ない。一方、005突き刺しを350光の盾で守った2体目に対し104さくら吹雪＋349で攻撃し、相手1体目が123みんな下がれを出すと、2体目も2点を全て回避。cardGuardOptions は守備済みの子が守りを出すのを止めるが、cardResolveTarget は別の子による一括回避を通す。「回避・防御できない」に味方の助けを含むかを確認したい。');
say('- **931（◆024）アクアドーム**　7手番目に使用。通常は相手の地上の100もちきの費用が2から4へ。さらに277意味不明を3体目に使用し、047歌うで相手番を飛ばすと、相手が次に動く10手番目には100の費用が2に戻る。277はまだ有効。cardApplyAction は飛ばすときに攻撃禁止だけを繰り越す。「次の相手のターン」に飛ばされた番を含めるかを確認したい。\n');
say('別に、174のりうつるは「今のライフ」とあるが、ゴーストのライフ5で上限4のヒノトリを復活させると4。これは[仕様書](../../spec/CARD_BATTLE.md)の上限規定と一致する。\n');
say('## 1枚ごとの記録\n');
say('○は可または真、×は不可または偽。複数の値は項目順。担当は0が自分、1が相手。位置は1から数える。ground は地上、air は空中。「一致」は調べた条件の範囲のみ。\n');
for (const c of cards) {
  const data = rows.filter(r=>r.id===c.no);
  say(`### ${c.no} ${c.name}（${c.guts}ガッツ）\n`);
  say(c.text+'\n');
  say('|場面と見る値|想定|実測|照合|');
  say('|---|---|---|---|');
  data.forEach(r=>say(`|${r.label}|${r.want}|${r.got}|${r.ok?'一致':'**要確認**'}|`));
  if (c !== cards.at(-1)) say('');
}
