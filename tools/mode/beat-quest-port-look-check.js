#!/usr/bin/env node
// 港町の絵の変形、技の見分け、画面端、非公開の入口を本体と同じ定義で検査。
// 目視する20コマ・5倍図は別に記録する。ここでは端末も通信も使わない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = part => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', part + '.jsx'), 'utf8');
const between = (src, a, b) => {
  const start = src.indexOf(a), end = src.indexOf(b, start);
  assert(start >= 0 && end > start, a + '〜' + b);
  return src.slice(start, end);
};
const line = (src, name) => between(src, 'const ' + name + ' = ', '\n');
const base = read('39-beat-quest'), screen = read('80-screen-rhythm-quest');
const look = read('39-beat-quest-foe-look'), battle = read('39-beat-quest-battle');
const isle = read('39-beat-quest-island-stage'), turn = read('39-beat-quest-turn'), arm = read('39-beat-quest-arm');
const trial = [
  ...['BEAT_QUEST_RELEASE', 'BEAT_QUEST_TRIAL', 'BEAT_QUEST_TRIAL_LAST_CHAPTER', 'beatQuestPortTryOn', 'beatQuestTrialForm'].map(x => line(base,x)),
  ...['BEAT_QUEST_PREVIEW_KEY', 'beatQuestPreviewOn', 'beatQuestOpen', 'beatQuestLastChapter'].map(x => line(screen,x)),
  '[BEAT_QUEST_RELEASE, beatQuestOpen(), beatQuestTrialForm(), beatQuestLastChapter()]',
].join('\n;\n');
// 本流は第1章を公開済み。公開前の組み合わせも残し、古い試遊設定だけで港町が開かないことを確かめる。
assert.equal(line(base,'BEAT_QUEST_RELEASE'), 'const BEAT_QUEST_RELEASE = true;');
assert(!read('81-debug-trials').includes('__mhBeatQuestPortTry'));
for (const released of [true,false]) for (const preview of [false,true]) for (const port of [false,true]) {
  const a = vm.runInNewContext(released ? trial : trial.replace(line(base,'BEAT_QUEST_RELEASE'), 'const BEAT_QUEST_RELEASE = false;'), {
    window: {}, __mhBeatQuestPortTry: port,
    localStorage:{ getItem:k => k === 'mh_beat_quest_preview_proto' && preview ? '1' : null },
  });
  assert.deepEqual([...a], [released, released || preview, !(preview && port), preview && port ? 2 : 1]);
}
console.log('公開前後・試遊設定・第2章の組み合わせ8通り。体験版の最終は第1章、手元の検査だけ第2章まで。');
const all = vm.runInNewContext(between(look, 'const beatQuestFoeEase', 'const BEAT_QUEST_FOE_GL') + ';BEAT_QUEST_FOE_RIG', { Math });
const count = Number(look.match(/\bG = (\d+);/)[1]);
assert.equal(count,40);
const unit = 1000/count, cell = unit*unit, grid = new Float64Array(2*(count+1)**2), stride = (count+1)*2;
for (let no = 11; no <= 20; no++) {
  const rig = all['port'+no], p = [0,0];
  let lo = Infinity, hi = 0, lmin = Infinity, lmax = 0;
  // 三角形の有向面積と隣り合う節点の距離。反転・直線状のつぶれ・局所的な伸びを止める。
  const face = (a, b, c) => {
    const x = grid[b]-grid[a], y = grid[b+1]-grid[a+1], s = grid[c]-grid[a], t = grid[c+1]-grid[a+1];
    const det = (x*t-y*s)/cell;
    lo = Math.min(lo,det); hi = Math.max(hi,det);
    const m = Math.hypot(x,y)/unit, z = Math.hypot(s,t)/unit;
    lmin = Math.min(lmin,m,z); lmax = Math.max(lmax,m,z);
  };
  for (let n=0; n<60; n++) for (const charge of [0,1]) {
    const pose = rig.pose(rig.period*n/60, {charge,weak:1,rage:1});
    for (let j=0;j<=count;j++) for (let i=0;i<=count;i++) {
      const k = stride*j+2*i;
      p[0] = unit*i; p[1] = unit*j;
      rig.move(p, p[0], p[1], pose);
      grid[k]=p[0]; grid[k+1]=p[1];
      if (i && j) { face(k-stride-2,k-stride,k-2); face(k,k-2,k-stride); }
    }
  }
  assert(lo>.58 && hi<1.50 && lmin>.68 && lmax<1.42, '絵の変形 第'+no+'話');
  console.log('第'+no+'話　面積の最小・最大、辺の最小・最大', [lo,hi,lmin,lmax].map(v=>v.toFixed(3)).join(' '));
}
// 配信用の絵が台帳の75％になった場合。先に読み込めている時の参照と切り出しも調べる。
const art = { load(src) {
  const sheet = [power,boost].flatMap(o=>Object.values(o)).find(o=>o.src===src);
  assert(sheet, src);
  const [w,h] = sheet.size;
  return { then: done=>done({src,naturalWidth:w*.75,naturalHeight:h*.75}) };
} };
const power = vm.runInNewContext(read('39-beat-quest-power-sheets')+'\n;BEAT_QUEST_POWER_SHEETS');
const boost = vm.runInNewContext(read('24-battle-fx-boost-sheets')+'\n;BATTLE_FX_BOOST_SHEETS');
const {draw,load,list,match,ko} = vm.runInNewContext([
  line(turn, 'beatQuestPortBoss'), between(battle,'const beatQuestGentleNo','const beatQuestSceneKo'), line(battle,'beatQuestSceneKo'),
  // 島の技と決着の見分けも、同じ関数が受け持つ
  ...['beatQuestIslandRace','beatQuestIslandGoal','beatQuestIslandFinishLook'].map(x => line(isle,x)), between(isle,'const BEAT_QUEST_ISLAND_MOVES','const beatQuestIslandFinishLook'),
  ...['beatQuestIslandEpisode','beatQuestIslandBoss'].map(x => line(read('39-beat-quest-island'),x)),
  between(battle,'const BEAT_QUEST_PORT_MOVES','const BeatQuestPortEffect'),
  '({draw:beatQuestPortDraw,load:beatQuestPortInks,list:BEAT_QUEST_PORT_MOVES,match:beatQuestPortMoveLook,ko:beatQuestSceneKo})',
].join('\n;\n'), {BEAT_QUEST_POWER_SHEETS:power,BATTLE_FX_BOOST_SHEETS:boost,beatQuestExArt:art});
const names = Array.from(turn.matchAll(/beatQuestPortMove\('([^']+)'/g), m=>m[1]);
assert.equal(new Set(names).size,42);
const win = { over:'win', foe:{hp:0,kind:'boss',port:{no:20}} };
const ally = { k:'ally', tech:'ピーチトルネード' };
for (const tech of [...names, ally.tech, 'デュー・オルタンシア']) {
  assert(tech in list,tech);
  assert.equal(match(win,{k:names.includes(tech)?'foe':'ally', tech}),list[tech],tech);
  assert.equal(match({foe:{}},{k:'ally', tech}), null);
}
for (const tech of [ally.tech,'デュー・オルタンシア']) {
  assert(arm.includes(tech));
  for (const port of ['untie','finish']) assert.equal(match(win,{...ally,tech,port})[0],'knot');
}
assert(!ko(win,ally));
assert(ko({...win,foe:{...win.foe,kind:'minion'}},ally));
assert(ko({...win,foe:{...win.foe,port:{no:19}}},ally));
assert.equal(Object.keys(list).length,44);
let n=0, cuts=0;
const ctx = new Proxy({},{
  set(target,k,v) {
    assert.notEqual(k,'filter');
    if (typeof v==='number') assert(Number.isFinite(v),k);
    target[k]=v; return true;
  },
  get(target,k) {
    if (k==='globalAlpha') return target[k] ?? 1;
    return (...args) => {
      n++;
      for (const x of args) if (typeof x==='number') assert(Number.isFinite(x),k);
      if (k==='drawImage') {
        const [im,x,y,w,h,,,dw,dh]=args;
        assert(x>=0 && y>=0 && w>0 && h>0 && dw>0 && dh>0 && x+w<=im.naturalWidth && y+h<=im.naturalHeight, im.src);
        cuts++;
      }
      if (k==='createRadialGradient' || k==='createLinearGradient') return {addColorStop(){}};
    };
  },
});
for (const mv of [...Object.values(list),['knot','#ff89c6',1],['bubble','#8ef8ff',1]]) for (const [w,h] of [[320,568],[390,844],[844,390]]) {
  const rect = {w,h,unit:Math.min(w,h),ends:[[w*.3,h*.6]],origin:[w*.65,h*.39],spout:[w*.7,h*.25],knot:mv[0]==='knot'};
  for (let t=0; t<2460; t+=30) draw(ctx,rect,mv,t,rect.knot);
  const inks=load(mv,rect.knot), was=cuts;
  assert(inks.power.sheet.sprites['pwStar'+inks.hue]);
  assert(inks.power.sheet.sprites['pwShock'+inks.hue]);
  if (mv[0]==='spout') assert(inks.water.sheet.sprites.wb2);
  if (mv[0]==='chord') assert(inks.acts.sheet.sprites['x-note2']);
  rect.ends.push([w*.12,h*.66],[w*.48,h*.71]);
  for (let t=0; t<2460; t+=30) draw(ctx,rect,mv,t,rect.knot,inks);
  assert(cuts>was,mv[0]);
}
console.log('道中・山場・伝説44技と救出、3寸法、描画命令',n,'切り出し',cuts);

// 防御の境目は第1章と同じ関数で得る。ひび、玉、砕片を描いた回数と、長い静止の前後を調べる。
const guardOf = vm.runInNewContext(line(read('39-beat-quest-bout'),'beatQuestFoeGuardLv')+';beatQuestFoeGuardLv');
const wall = {width:300,height:300,naturalWidth:300,naturalHeight:300};
const screenAt = (guard, t, loaded, count) => {
  const mv = list['天まで潮吹き'], inks = load(mv,false,guard);
  const glass = inks.glass?.im;
  assert.equal(!!glass,guard===0);
  if (loaded) inks.wall = wall;
  const ends = Array.from({length:count},(_,i)=>[52+i*106,335]);
  const rect = {w:320,h:568,unit:320,ends,guard,walls:ends.map(([x,y])=>[x,y,96]),origin:[165,144],spout:[149,94]};
  let cover=0, broken=0;
  const g = Object.create(ctx,{ drawImage: { value(...args) {
    if (args[0]===wall) cover++;
    if (args[0]===glass) broken++;
    ctx.drawImage(...args);
  } } });
  draw(g,rect,mv,t,false,loaded ? inks : {});
  return [cover,broken];
};
for (const [last,lv] of [[{pre:'sup',rate:100},null],[{rate:59},0],[{rate:60},1],[{rate:89},1],[{rate:90},2]]) {
  const guard = guardOf(last);
  assert.equal(guard,lv);
  for (const count of [1,2,3]) {
    const whole = lv==null ? 0 : count;
    assert.deepEqual(screenAt(guard,1190,true,count),[whole,0]);
    for (const t of [1350,1434,1504]) {
      assert.deepEqual(screenAt(guard,t,true,count),[whole,lv===0?count:0]);
      assert.deepEqual(screenAt(guard,t,false,count),[0,0]);
    }
    assert.deepEqual(screenAt(guard,1610,true,count),[lv?count:0,lv===0?count*12:0]);
    assert.deepEqual(screenAt(guard,2230,true,count),[0,0]);
  }
}
console.log('港の防御　支援・59・60・89・90％ × 1〜3体。接触、停止、押し返しとひび・破片、画像の準備前。');
