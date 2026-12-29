#!/usr/bin/env node
// 修行の1日5回と日本時間4時の切り替わり・書き込み保護を確かめる。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const part = (f) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/', f + '.jsx'), 'utf8');
const cut = (s, a, b) => { const i=s.indexOf(a), j=s.indexOf(b,i); assert(i>=0&&j>i); return s.slice(i,j); };
const src = part('80-screen-rhythm-quest');
const q = vm.runInNewContext([
  cut(part('33-rhythm-buddy'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'),
  cut(src, 'const BEAT_QUEST_TRAIN_DAILY_KEY', 'const BEAT_QUEST_SAVE_KEYS'),
  cut(src, 'const beatQuestSaveOne', '// 読む前に:'),
  '({beatQuestTrainDayKey,beatQuestTrainDailySpend,beatQuestTrainDailyLeft,beatQuestSaveKeys})',
].join('\n'));
const key='mh_beat_quest_open_train_daily_v1';
(async()=>{
  const initial=Date.parse('2026-12-18T03:59:59+09:00'), next=initial+1000;
  assert.equal(q.beatQuestTrainDayKey(initial),'2026-12-17');
  assert.equal(q.beatQuestTrainDayKey(next),'2026-12-18');
  for(const bad of [null,[],44,{day:2,used:5},{day:'?',used:5},{day:'2026-12-17',used:'5'},{day:'2026-12-17',used:-3}]) assert.equal(q.beatQuestTrainDailyLeft(bad,initial),5);
  assert.equal(q.beatQuestTrainDailyLeft({unreadable:true},initial),0);
  let rec = null, persisted = null, fail = false;
  const io={set:async(k,v)=>{assert.equal(k,key);if(fail)return false;persisted=v;return true;}};
  for(let i=0;i<5;i++){
    const n=q.beatQuestTrainDailySpend(rec,initial);
    assert.equal(n.used,i+1);
    assert(await q.beatQuestSaveKeys([[key,n,rec]],io));
    rec=JSON.parse(JSON.stringify(persisted));
  }
  assert.equal(q.beatQuestTrainDailySpend(rec,initial),null);
  assert.equal(q.beatQuestTrainDailySpend(rec,initial-86400000),null);
  assert.equal(q.beatQuestTrainDailyLeft(rec,next),5);
  assert.equal(q.beatQuestTrainDailySpend(rec,next).used,1);
  fail=true;
  assert.equal(await q.beatQuestSaveKeys([[key,q.beatQuestTrainDailySpend(rec,next),rec]],io),false);
  assert.equal(persisted.used,5);
  console.log('日本時間4時・5回・読み直し・日付巻き戻し・破損値・保存失敗を確認');
})().catch(e=>{console.error(e);process.exitCode=1;});
