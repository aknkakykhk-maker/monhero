// main 4bb983e のルートで実行（Node.js）。無指定で下表用の15組を実行。開始番号と組数を明示した場合は連番。
// node monsuc-laps.cjs > laps.jsonl
// node monsuc-laps.cjs --report < laps.jsonl
// 少数で動作確認する場合は node monsuc-laps.cjs 0 1 > sample.jsonl または node monsuc-laps.cjs 0 1 | node monsuc-laps.cjs --report
// ファイル名を変更した場合は monsuc-laps.cjs を読み替える。標準出力は1行1育成のJSON。
// 各番号で助手3人×10周。番号は31種を順番に割り当て、周ごとに次の種へ。全種解放済み、アシモンなしから開始。
// 比較用のbaseは同じ乱数・種・助手で毎回ベースモンだけ。nowが現行。Aが敵強化、Bが編成効果調整。
'use strict';
const assert = require('node:assert/strict');
if(process.argv[2]==='--report'){
  report(require('node:fs').readFileSync(0,'utf8'));
  return;
}
const fromRoot = require('node:module').createRequire(process.cwd() + '/review.cjs');
const { CORE, loadDeps, depsFor } = fromRoot('./tools/success/load.js');
const { makeGameFight } = fromRoot('./tools/success/game-fight.js');
const { engine } = fromRoot('./tools/masmon-battle/load.js').load();

// game-fight.js は monsucMoveAtkRule を読み出さない。公開状態で渡る moveAttack を simulate に補う。
const battle = { ...engine, simulate: x => engine.simulate({ ...x, moveAttack:true }) };
const deps = loadDeps();
const names = fromRoot('node:vm').runInNewContext(
  fromRoot('./tools/success/load.js').sliceConst(fromRoot('node:fs').readFileSync('monster-hero/data/ally-monsters.js','utf8'), 'HERO_ATK_NAMES')+'\nHERO_ATK_NAMES',
  {FLORIEL_OPEN: !!deps.ALL_PLAYER_MONSTERS.Floriel});
const make = bench => require(CORE).create(depsFor(deps, {linEv: () => true, bench, atkNames:names}));
const current = make({});
assert.equal(current.BENCH.middle,1820);
assert.equal(current.speciesList.length,31);
const msCatalog = engine.buildCatalog({
  ALL_PLAYER_MONSTERS:deps.ALL_PLAYER_MONSTERS,
  ASSISTANT_MASMON_TECHS:{...deps.ASSISTANT_MASMON_TECHS,species:{...deps.ASSISTANT_MASMON_TECHS.species,Floriel:current.techsOf('Floriel')}}
});
const fight = makeGameFight(msCatalog).msxR3Fight;
const K = current.KEYS;
const sum = s => K.reduce((t,k) => t + s.stats[k], 0);
const first = x => { assert.ok(x.out.ok, JSON.stringify(x.out)); return x.state; };


// E2 のおまかせ・引退登録→読み戻し→編成。実画面の純粋な変換を使う。外部 I/O はソースの読み出しだけ。
const fs=require('node:fs'), vm=require('node:vm');
const {sliceConst}=fromRoot('./tools/success/load.js');
const AT=depsFor(deps).assist;
assert.equal(AT.VERSION,3);
const parts=(file,ns)=>{
  const src=fs.readFileSync('monster-hero/src/parts/56-monhero-success-'+file+'.jsx','utf8');
  return ns.split(' ').map(n=>sliceConst(src,n)).join('\n');
};
const boxMember=vm.runInNewContext([
  parts('r3-store','msxR3AssistsToSave msxR3BoxMonOf'),
  parts('store','MSX_STATS msxIsObj msxNum msxStr msxColors msxTechCanon msxCanonTechs msxNormBoxMon'),
  parts('start','msxTeamSrc'),
  `(s,ev,assists)=>{
    const m=msxNormBoxMon(JSON.parse(JSON.stringify(msxR3BoxMonOf({id:s.id},s,ev,assists,null))));
    return msxTeamSrc({box:m.id},{mons:[m]},s.species);
  }`
].join('\n'),{window:{MONHERO_SUCCESS_ASSIST:AT},ASSISTANT_MASMON_TECHS:deps.ASSISTANT_MASMON_TECHS,
  MSX_STAT_ABS:current.STAT_ABS,msxR3Grade:current.gradeOf,msxR3FinalTitles:s=>s.titles,msxMonName:sp=>deps.ALL_PLAYER_MONSTERS[sp].name});
// 案Bは実際の相性計算の後に、250を超えた部分だけ半分で数える。ベースモンの全能力は250以下。
// 4つの用途（初期、練習、上限、修行）に共通する関数だけ、メモリ上で置換。保存する値は変えない。
const src=fs.readFileSync(CORE,'utf8');
const altered=src.replace(/const fitEff = ([^;]+);/, `const fullFit = $1;
  const fitEff = (v,k,fit) => { const x=fullFit(v,k,fit); return fit && x>250 ? 250+(x-250)*0.5 : x; };`);
assert.notEqual(src,altered);
const alt={exports:{}};
new Function('module','globalThis',altered)(alt,{});
const B=alt.exports.create(depsFor(deps,{linEv:()=>true,atkNames:names}));
assert.equal(Math.max(...current.speciesList.flatMap(species=>Object.values(current.memberOf({kind:'base',species}).stats))),224);
// 得意1位650を入れた場合（得意1位が重ならない1体分）。報告表に使う実値の検証。
const k=K[0], fit={apt:[k]};
const example={kind:'raised',species:'Mocchi',stats:{[k]:650}};
for (const [s,v,add,cap] of [[current,650,26,130],[B,450,18,90]]){
  const m=s.memberOf(example,fit);
  assert.equal(m.stats[k],650);
  assert.equal(s.fitEff(m.stats[k],k,fit),v);
  assert.equal(m.startAdd.v,add);
  assert.equal(s.capOfTeam([m],fit)[k],999+cap);
}
// 案Aは29T、41T、ファイナルだけ。アシモン1体につき相手の基準+5%、最大+30%。任意大会・序盤を含めそれ以外は現行。
const foes=Array.from({length:7},(_,n)=>make(Object.fromEntries(['middle','pro','summit'].map(k=>[k,current.BENCH[k]*(1+.05*n)]))));
function run(mode,species,aid,id,team) {
  const S = mode==='B'? B : current;
  const used = new Set();
  let s = S.newRun({ id, species, aid, team, aidBondLv:1,
    assistFit:true, hpAssist3:true, uketsugu3:true, aidSkill3:true, rankBeta3:true,
    muaHalf:aid==='mua', atsuArrange3:aid==='atsu' });
  assert.deepEqual([s.afit,s.uk3,s.hp3,s.rankBeta],[1,1,1,3]);
  assert.equal(Boolean(s.ax3),aid!=='atsu');
  assert.equal(s.ar3===1,aid==='atsu');
  assert.equal(s.mh05===1,aid==='mua');
  for(let j=0;j<team.length;j++){
    const m=s.team[j];
    assert.equal(m.kind,'raised');
    assert.equal(m.assists.map(a=>a.id+a.n).join(','), team[j].assists.map(a=>a.id+a.n).join(','));
    assert.ok(K.every(k=>m.stats[k]===team[j].stats[k]));
  }
  const row = {mode,species,aid,id,n:team.length,init:sum(s),assists:s.team.reduce((t,m)=>t+m.assists.length,0),
    over999:team.filter(m=>Math.max(...Object.values(m.stats))>999).length,
    cap:K.reduce((t,k)=>t+s.cap[k],0),fights:[],train:0,rest:0,shugyo:0,play:0};
  const strong = S.aptTop3(species); // 種ごとの得意3つ。編成・案が変わっても選び方を固定
  function event(slot) {
    const o = S.events.open(s,slot); s=o.state;
    const e = o.out.ev; if (!e) return;
    const choice = e.watch ? null : e.choices.find(c=>c.ok)?.c;
    if(choice!==undefined) s=first(S.events.pick(s,choice));
  }
  function action() {
    const v = S.peek(s);
    for(const kind of ['cond','retry','clinic']) if(v.can.includes(kind)) return {kind};
    if(s.hp < s.hpMax*.35) return {kind:'rest'};
    if(s.stress>65 || [15,27].includes(s.turn)) return {kind:'play'};
    const cup = v.cups.find(c=>c.entry.ok);
    if(cup && [11,23,35].includes(s.turn)) return {kind:'cup',id:cup.id};
    const t = v.shugyo.techs[0];
    if([9,19,30,39].includes(s.turn) && v.can.includes('shugyo') && t && !v.shugyo.short)
      return {kind:'shugyo',course:'fire',techs:[t.id]};
    const w = K.map(k => (strong.includes(k)?2:1) * (1+v.cards['train:'+k].members.length));
    let z = S.rngOf(id,s.turn,'review')()*w.reduce((a,b)=>a+b);
    return {kind:'train',stat:K.find((k,j)=>(z-=w[j])<=0)||K[0]};
  }
  for(let g=0;!s.over && g<120;g++) {
    if(s.battle) {
      const b = s.battle;
      const f = fight(battle,mode==='A' && ['middle','pro','summit'].includes(b.kind) ? foes[team.length] : S,{s,nick:''});
      assert.ok(f);
      const stageTurn = {debut:5+(b.retry||0),junior:17,middle:29,pro:41,summit:44+b.round};
      // けがなどがあれば、デビュー再挑戦は手当ての後になる。
      if(b.kind==='debut' && b.retry) assert.ok(s.turn>=stageTurn.debut);
      else if(b.kind!=='cup') assert.equal(s.turn,stageTurn[b.kind]);
      assert.equal(f.opp.species,f.teamB.members[0].species);
      assert.equal(s.species,f.teamA.members[0].species);
      assert.equal(f.input.judgeTie,'B');
      assert.equal(f.input.antiStall,true);
      assert.equal(f.input.cpuFocus,true);
      const stage = b.kind==='summit' ? 'f'+(b.round+1) : b.kind==='debut' && b.retry ? 'retry' : b.kind;
      row.fights.push({stage,won:f.won,sum:sum(s),opp:sum(f.opp)});
      s = first(S.settle(s, f.won, f.use));
      if(s.mealReady && !s.over) s = first(S.meal(s,S.mealOpts(s)[0]));
      continue;
    }
    s = S.awakeOpen(s,'start').state;
    if(S.storyDue(s)!=null) s=first(S.storyStep(s,'a'));
    event('start');
    if([17,29,41,44].includes(s.turn)) s=first(S.autoPts(s));
    const a = action();
    const phase = S.periodOf(s.turn).key;
    if(a.kind==='train' && ['junior','middle','pro'].includes(phase) && !used.has(phase)) {
      if(S.ax3Can(s)?.ok) a.ax=true;
      if(S.arrLeft(s)>0) a.arr=strong;
      if(a.ax||a.arr) used.add(phase);
    }
    s=first(S.act(s,a));
    if(a.kind in row) row[a.kind]++;
    if(a.kind!=='retry') {
      if(['train','shugyo'].includes(a.kind)) s=first(S.react(s,S.reactOf(s)?'praise':null));
      if(['train','play'].includes(a.kind)) event('after');
      if(S.issaComes(s)) s=first(S.issa(s,'none'));
      s=S.awakeOpen(s,'end').state;
    }
    s=first(S.endTurn(s));
  }
  assert.ok(s.over);
  if(s.over!=='gameover') s=first(S.autoPts(s));
  const ev=S.evaluate(s), pts=AT.pointsOf(ev.power), {picks,used:spent}=AT.autoPick(pts,s.hints);
  assert.ok(spent<=pts);
  const member=s.over==='gameover'? null:boxMember(s,ev,picks);
  return {row:{...row,over:s.over,skill:used.size,final:sum(s),power:ev.power,beat:s.beatEarned||0,prize:s.fameTotal||0,
    pts:member?pts:null,spent:member?spent:null,picks:member?picks:[],max:Math.max(...Object.values(s.stats))},member};
}
const start=Number(process.argv[2]||0), n=Number(process.argv[3]||31);
assert.ok(Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(start)&&start>=0);
const starts=process.argv[2]===undefined
  ? [0,2,4,6,8,11,13,15,17,19,21,23,25,27,29]
  : Array.from({length:n},(_,i)=>i+start);
for(const i of starts) for(const aid of ['mua','atsu','kiki']){
  const teams={base:[],now:[],A:[],B:[]};
  for(let lap=1;lap<=10;lap++){
    const species=current.speciesList[(i+lap-1)%current.speciesList.length];
    const id=['monsuc11laps',i,aid,lap].join('-');
    let first=null;
    for(const [mode,team] of Object.entries(teams)){
      const {row,member}=run(mode,species,aid,id,team);
      if(lap===1) {
        if(first) assert.deepEqual({...row,mode:'base'},first);
        else first=row;
      }
      console.log(JSON.stringify({...row,i,lap}));
      if(mode!=='base'&&member){
        team.push(member);
        if(team.length>6) team.shift();
      }
    }
  }
}

// ---- 同梱の集計。標準入力に結果を渡す。グループ順が異なっても同じ集計になる。
function report(input) {
  const rows=input.trim().split(/\r?\n/).map(JSON.parse);
  const labels={base:'毎回ベースのみ',now:'現行',B:'B 編成の上積み調整',A:'A 敵の強化'};
  const modes=Object.keys(labels);
  const aids={mua:'みゅあ',atsu:'あつ',kiki:'きき'};
  const starts=[...new Set(rows.map(r=>r.i))].sort((a,b)=>a-b);
  const paths=starts.length*3;
  const count=(rs,f)=>rs.filter(f).length;
  const sum=xs=>xs.reduce((t,x)=>t+x,0);
  const mean=(rs,key,d=0)=>Number((sum(rs.map(x=>typeof key==='function'?key(x):x[key]))/rs.length).toFixed(d));
  const pct=(n,d)=> (100*n/d).toFixed(1)+'%';
  const ratio=(n,d)=>n+'/'+d+' ('+pct(n,d)+')';
  const stat=(rs,k)=>rs.flatMap(r=>r.fights.filter(f=>f.stage===k));
  const rate=(rs,k)=>{const f=stat(rs,k); return ratio(count(f,t=>t.won),f.length);};
  const gap=(rs,k)=>{const f=stat(rs,k); return mean(f,'sum')+' 対 '+mean(f,'opp');};
  const finish=rs=>rs.filter(r=>r.over!=='gameover');
  const clear=rs=>ratio(count(rs,r=>r.over==='done'),rs.length);
  const late=(m)=>rows.filter(r=>r.mode===m&&r.lap>=7);
  const tab=(...cols)=>console.log('| '+cols.join(' | ')+' |');
  const head=(...cols)=>{tab(...cols);tab(...cols.map(()=> '---'));};
  const p=console.log;
  assert.equal(rows.length, paths*10*4);
  assert.equal(new Set(rows.map(r=>r.id+'-'+r.mode)).size,rows.length);
  for(const i of starts) for(const aid of Object.keys(aids)) for(let lap=1;lap<=10;lap++) {
    const q=rows.filter(r=>r.i===i&&r.aid===aid&&r.lap===lap);
    assert.equal(q.length,4);
    assert.equal(new Set(q.map(r=>r.id)).size,1);
    assert.equal(new Set(q.map(r=>r.species)).size,1);
    assert.ok(modes.every(m=>q.some(r=>r.mode===m)));
    if(lap===1) for(const row of q) assert.deepEqual({...row,mode:q[0].mode},q[0]);
  }
  // 毎回、直前までに引退した子が取った効果をそのまま編成。ゲームオーバーの子は数えない。
  for(const i of starts) for(const aid of Object.keys(aids)) for(const mode of modes){
    const team=[];
    for(const r of rows.filter(x=>x.i===i&&x.aid===aid&&x.mode===mode).sort((x,y)=>x.lap-y.lap)){
      assert.equal(r.n,team.length);
      assert.equal(r.assists,sum(team.map(x=>x.picks.length)));
      assert.equal(r.over999,count(team,x=>x.max>999));
      if(r.over!=='gameover'&&mode!=='base'){ team.push(r); if(team.length>6) team.shift(); }
    }
  }
  const now=late('now'),b=late('B'),a=late('A'),base=late('base');
  const cut=(m,k)=>mean(finish(m),k,4)-mean(finish(base),k,4);
  const lateN=now.length;
  const current=mean(finish(now),'final'),prop=mean(finish(b),'final'),control=mean(finish(base),'final');
  const nShift=pct(cut(now,'final')-cut(b,'final'),cut(now,'final'));
  const ever=count(now,r=>r.over999>0);
  const nOver=sum(now.map(r=>r.over999)),nSlots=sum(now.map(r=>r.n));
  const partial=count(now,r=>r.n!==6);
  p('## アシモンの編成を続けるとどう変わるか');
  p('');
  p('**おすすめはB**。7〜10周目の引退時の6能力合計は、毎回ベースのみなら平均'+control+'。直近の子を順に入れると現行'+current+'、Bは'+prop+'。ベースに対する上積みを約'+nShift+'抑え、育てた子を編成する利点も残せる。ファイナル優勝は現行'+clear(now)+'、Bは'+clear(b)+'。');
  p('');
  p('**999を超えた分の相性補正だけでは調整しにくい**。現行の7〜10周で、1能力でも999を超えた編成枠は延べ'+ratio(nOver,nSlots)+'。1体もいない育成が'+(lateN-ever)+'/'+lateN+'あった。初めの能力、練習、修行への上乗せは999以下でも効く。');
  p('');
  p('### 選べる2案');
  p('');
  p('- **B　編成の上積みを緩やかにする**。999を超えた分は今と同じく育てる種の得意3能力だけ75%で加算。こうして相性を反映した値のうち、250を超えた分のみ半分で数える。ベースモンの最大値は224なので初回に影響しない。本人の保存値、基本の伸び、ランク加算、タッグ、取ったアシスト効果の倍率、敵はそのまま。');
  p('- **A　編成数に応じて敵を強くする**。29・41ターンのリーグとファイナルの敵の基準を、育成済み1枠につき5%上げる。6枠なら1820→2366、2020→2626、2050→2665。任意大会・序盤は現行。6枠埋めるだけで最大30%に達し、29ターンの勝率は'+rate(a,'middle')+'。弱い子を試しても敵が強くなるので、この倍率では勧めない。');
  p('');
  p('いちばん高い能力が650の子を1体入れた例。上限ブーストなし、修行は重複なし。');
  p('');
  head('使い道','現行・A','B');
  tab('次の子に効く値','650','450');
  tab('開始時に加える能力','+26','+18');
  tab('同じ能力の練習補正（ランク分を除く）','+16.25%','+11.25%');
  tab('上限への加算（元の能力500超が対象）','+130','+90');
  tab('修行での得意1位の上積み（倍率前）','+13','+9');
  p('');
  if(starts.includes(0)) {
    const one=(lap,m)=>rows.find(r=>r.i===0&&r.lap===lap&&r.aid==='mua'&&r.mode===m);
    const r1=one(1,'now'),r2=one(2,'now'),r2b=one(2,'B'),r0=one(2,'base');
    assert.equal(r1.species,'Mocchi');assert.equal(r2.species,'Suezo');
    assert.deepEqual(r1.picks.map(a=>a.id),['sokoji','kizuna','hirameki','kaketsuke']);
    assert.equal(r2.assists,4);assert.equal(r2b.assists,4);
    p('実例では、みゅあの初回モッチーが総合力'+r1.power+'で引退。'+r1.pts+'Pでトレ効果・忠誠度効果・大成功率・得意率の4つを取った。次のスエゾーはベースだけだと'+r0.init+'→'+r0.final+'。このモッチー1体を入れると現行'+r2.init+'→'+r2.final+'、Bは'+r2b.init+'→'+r2b.final+'。どちらも4つの効果を引き継いでいる。');
    p('');
  }
  p('### 周を重ねたときの変化');
  p('');
  p('各条件とも1周につき'+paths+'育成。各欄は開始時→引退時の6能力合計の平均。引退前のゲームオーバーはその欄の両方から除外。毎回ベースのみの列では、同じ助手・種・乱数でアシモンを入れずに遊んだ。種が周ごとに変わるため、同じ行を横に比べる。');
  p('');
  head('周','現行の育成済み枠（平均）',...modes.map(m=>labels[m]));
  for(let lap=1;lap<=10;lap++){
    const f=m=>rows.filter(r=>r.lap===lap&&r.mode===m);
    tab(lap,mean(f('now'),'n',2),...modes.map(m=>{const r=finish(f(m));return mean(r,'init')+'→'+mean(r,'final');}));
  }
  p('');
  p('### 7〜10周目の勝ち方と見返り');
  p('');
  p('各条件'+lateN+'育成。現行で6枠埋まったのは'+(lateN-partial)+'回。リーグ・ファイナル1回戦の勝率の分母は対戦数、優勝率の分母は育成開始数。決勝まで進めた子だけを数える偏りを避けた。');
  p('');
  head('条件','29ターン勝率','41ターン勝率','ファイナル1回戦勝率','ファイナル優勝率');
  for(const m of modes) {const r=late(m);tab(labels[m],rate(r,'middle'),rate(r,'pro'),rate(r,'f1'),clear(r));}
  p('');
  head('条件','29ターン 自分 対 敵','41ターン 自分 対 敵','ファイナル初戦 自分 対 敵','引退数','引退総合力','次のアシストP','賞金G');
  for(const m of modes){
    const r=late(m),s=finish(r);
    tab(labels[m],gap(r,'middle'),gap(r,'pro'),gap(r,'f1'),s.length,mean(s,'power'),mean(s,'pts'),mean(r,'prize'));
  }
  p('');
  p('対戦は試合前の6能力合計。総合力とアシストPは引退できた子、賞金は育成開始ごとの平均。デビューでゲームオーバーになる回が異なるため、同じ敵設定でも対戦相手の平均にはわずかな差が出る。勝利後の食事・能力ポイント・お祝いも反映するので、敵だけを変えたAでも後の育ち方が変わる。');
  p('');
  head('助手','現行の引退時合計→B','現行の41ターン勝率→B','現行の優勝率→B');
  for(const [id,name] of Object.entries(aids)) {
    const c=now.filter(r=>r.aid===id),d=b.filter(r=>r.aid===id);
    tab(name,mean(finish(c),'final')+'→'+mean(finish(d),'final'),rate(c,'pro')+'→'+rate(d,'pro'),clear(c)+'→'+clear(d));
  }
  p('');
  const together=now.map(c=>[c,b.find(x=>x.id===c.id)]);
  const lost=count(together,([c,d])=>c.over==='done'&&d.over!=='done');
  const won=count(together,([c,d])=>c.over!=='done'&&d.over==='done');
  const paired=together.filter(([c,d])=>c.over!=='gameover'&&d.over!=='gameover');
  const smaller=count(paired,([c,d])=>c.final>d.final);
  p('同じ助手・種・乱数で両方とも引退できた'+paired.length+'組中、Bの引退時合計が低いのは'+smaller+'組。優勝の変化は、現行だけで優勝が'+lost+'回、Bだけで優勝が'+won+'回。技や勝ち負けの違いも後に響くため、下がる幅には個体差がある。');
  p('');
  p('### 試し方と限界');
  p('');
  p('- main 4bb983e の公開β3、血統イベント・移動攻撃あり。'+new Set(rows.map(r=>r.species)).size+'種を使用。開始位置'+starts.length+'通り×助手3人×10周×4条件で計'+rows.length+'育成。全種解放を仮定し、種は一覧で1つずつ進めた。初回は全'+paths+'組で各条件の数値・対戦記録が一致。');
  p('- みゅあ・あつ・ききのいずれかに固定。絆レベル1。持ち込み・合体・フレンド・外部ライバル・強さによる選抜はなし。直近の引退済み6体を順に編成。ファイナル敗退でも残し、デビューでゲームオーバーなら追加しない。空きには別種のベースモン。過去の大会解放履歴は固定し、編成の影響を比較。');
  p('- 種の得意3能力を2倍、仲間のいる練習を人数+1倍の重みで選ぶ。体力35%未満なら休み、ストレス65超か15・27ターンで遊ぶ。任意大会は11・23・35、修行は9・19・30・39ターンで可能なら行う。助手の技は各期1回まで。能力ポイントは自動、試合はオート。');
  p('- 画面の「おまかせ」と同じく、引退時に AT.pointsOf(ev.power) と AT.autoPick(ポイント, ひらめき) を使用。保存形式への変換と再読込は msxR3BoxMonOf → msxNormBoxMon → msxTeamSrc をメモリ上で通し、能力・技・忠誠度・人気・アシスト効果を次の育成へ渡した。各案でその案の子を使い続けた。');
  p('- 同じ10周内の結果には関連がある。実際に遊ぶ人全体の勝率や、同じ種の厳選・手動操作の予測には使えない。新規の育成だけでBを試す場合も、従来の途中セーブは復帰時に旧計算を適用し、編成・引退・修行の予告と実値を照合する。今回の比較はローカルの試算のみ。');
  p('- 再現用の開始番号は '+starts.join('、')+'（0始まり）。同梱の試算ファイルを main のルートから Node.js で実行し、その標準出力を同じファイルの --report に渡す。');
}
