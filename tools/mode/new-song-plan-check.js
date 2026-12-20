// 新曲と共通の検査の配分。PR の全台を合わせて、以前の必須・領域検査も抜けないことを調べる。
'use strict';
const assert=require('node:assert/strict');
const rc=require('../run-checks');
const { ids, extend }=require('./new-song-plan');
const areas=rc.discoverAreas();
const plan=rc.planForChanges(['monster-hero/data/rhythm-mode.js'],areas,false,60);
const original=[...plan.picked];
const added=ids("const RHYTHM_DEMO_SONG_IDS=['a','new_b','new_c'];").slice(1);
assert.throws(()=>ids("const RHYTHM_DEMO_SONG_IDS=['a','a'];"));
assert.throws(()=>ids("const RHYTHM_DEMO_SONG_IDS=['a --option'];"));
extend(plan,areas,added);
const split=rc.splitLocal(plan,{parallel:4,newSongs:added});
const commands=rc.shardPlan(plan.picked,4).flatMap(l=>l.commands);
assert.deepEqual(commands.slice().sort(),[...split.local,...split.ci].sort());
assert.equal(new Set(commands).size,commands.length);
const set=new Set(commands);
for(const c of [...original,...['required','always','mode','audio','changelog','newsong'].flatMap(k=>areas.get(k))]) assert.ok(set.has(c),c);
for(const c of original.filter(c=>rc.PROTECT_RE.test(c)||areas.get('required').includes(c))) assert.ok(split.local.includes(c),c);
for(const id of added){
  assert.ok(split.local.includes('mode/new-song.js --song '+id));
  assert.ok(split.local.includes('audio/rhythm-loudness-check.js --song '+id));
  assert.ok(split.ci.includes('mode/rhythm-stall-check.js --song '+id));
}
for(const c of ['mode/rhythm-chart-hand-rules-check.js','mode/rhythm-chart-level-check.js','audio/rhythm-loudness-check.js']) assert.ok(split.ci.includes(c),c);
const times={a:5,b:12};
const lines=[2,1,4,300].map(sec=>JSON.stringify({command:'a',sec,at:Date.now()}));
assert.deepEqual(rc.localTimes(times,[...lines,'{','{"at":1,"command":"b","sec":30}']),{a:4,b:12});
assert.equal(times.a,5);
console.log('OK: 新曲2曲の手元 '+split.local.length+' 本、CIへ '+split.ci.length+' 本、PR全台 '+commands.length+' 本。漏れ・重複なし');

// 普通の修正でも手元の実測で重くなった物だけを送り、編集した検査そのものや錠は残す。
const general=['first.js','second.js','third.js','save-lock-check.js','force.js','required.js'];
const kinds=['always','costlyAlways','self','always','force','required'];
const sample={picked:general,kind:new Map(general.map((c,i)=>[c,kinds[i]])),readers:new Map(),rank:new Map()};
const slow=Object.fromEntries(general.map(c=>[c,22]));
const generalSplit=rc.splitLocal(sample,{localTimes:slow,parallel:4});
assert.deepEqual(generalSplit.ci,general.slice(0,2));
assert.deepEqual(generalSplit.local,general.slice(2));
assert.deepEqual(rc.splitLocal(sample,{localTimes:slow,localMin:60}).local,general);
assert.deepEqual(generalSplit.local.concat(generalSplit.ci).sort(),general.slice().sort());

const audio='audio/rhythm-loudness-check.js';
const timing=rc.planLanes([audio,audio+' --song new_b'],4);
assert.deepEqual(timing.solo,[audio]);
assert.deepEqual(timing.lanes.flatMap(l=>l.commands),[audio+' --song new_b']);
