#!/usr/bin/env node
// 修行の1日5回と日本時間4時の切り替わり・書き込み保護を確かめる。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const part = (f) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/', f + '.jsx'), 'utf8');
const cut = (s, a, b) => { const i=s.indexOf(a), j=s.indexOf(b,i); assert(i>=0&&j>i); return s.slice(i,j); };
const src = part('80-screen-rhythm-quest');
const pure = [
  cut(part('33-rhythm-buddy'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'),
  cut(src, 'const BEAT_QUEST_TRAIN_DAILY_KEY', 'const BEAT_QUEST_SAVE_KEYS'),
  cut(src, 'const beatQuestSaveOne', '// 読む前に:'),
  '({beatQuestTrainDayKey,beatQuestTrainDailySpend,beatQuestTrainDailyLeft,beatQuestSaveKeys})',
].join('\n'), q = vm.runInNewContext(pure);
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
  // 端末の時計が先の日付になっている間に使い、後で直った人・時計を動かした人(2027-01-02)。守る事: どの日も、その日の分は5回だけ
  const at=(d,h='12:00')=>Date.parse(`${d}T${h}:00+09:00`), json=(x)=>JSON.parse(JSON.stringify(x));
  const drain=(z,r,t)=>{let n=0;for(;n<99;n++){const x=z.beatQuestTrainDailySpend(r,t);if(!x)break;r=json(x);}return [n,r];};
  const clock=(z)=>{
    const bad=[], must=(ok,m)=>{if(!ok)bad.push(m);}; let n,r;
    must(z.beatQuestTrainDailyLeft({day:'2027-01-20',used:5},at('2027-01-05'))===5,'記録が先の日付でも、今日の分が使える');
    [n,r]=drain(z,{day:'2027-01-20',used:5},at('2027-01-05')); must(n===5&&r.day==='2027-01-05'&&r.used===5,'今日の分は5回だけ');
    must(z.beatQuestTrainDailyLeft(r,at('2027-01-06','03:59'))===0&&z.beatQuestTrainDailyLeft(r,at('2027-01-06','04:00'))===5,'次の朝4時に戻る');
    must(drain(z,r,at('2027-01-20'))[0]===0,'先に使った日の分は、その日が来ても2回使えない');
    must(drain(z,drain(z,r,at('2027-01-21'))[1],at('2027-01-05'))[0]===0,'使い切った日へ時計を戻しても増えない');
    // 同じ日の間を何周しても、合わせて「日の数 × 5」まで
    r=null; let sum=0; for(let lap=0;lap<4;lap++) for(const d of ['05','09','06','12','07','05']){[n,r]=drain(z,r,at(`2027-01-${d}`));sum+=n;} must(sum===25,`時計を何周させても5日ぶんの25回だけ(${sum})`);
    // 数えない日は0回。今日に戻れば、今日の残りはそのまま
    must(z.beatQuestTrainDailyLeft({day:'2027-01-20',used:2},at('2026-12-25'))===0,'直しより前の日は0回');
    r={day:'2027-03-20',used:2,log:{'2027-03-01':5},far:'2027-02-01'}; must(z.beatQuestTrainDailyLeft(r,at('2027-03-12'))===0&&z.beatQuestTrainDailyLeft(r,at('2027-03-13'))===5&&z.beatQuestTrainDailyLeft(r,at('2027-03-20'))===3,'記録の日から7日より前は0回・7日までと今日は使える');
    // 7日より先へ進んでいた時計を直した人は、1回だけ今日へ戻れる。続けて遊ぶのも今までどおり
    for(const ahead of [{day:'2027-06-01',used:5},{day:'2027-06-02',used:5,log:{'2027-06-01':5,'2027-01-10':5}}]){ r=ahead; for(const d of ['11','12','13']){ [n,r]=drain(z,r,at(`2027-01-${d}`)); must(n===5,`時計を直した後、1/${d} の5回が使える(${n})`); } must(r.far==='2027-06-01','先へ進んでいた日を覚える');
      [,r]=drain(z,r,at('2027-04-01')); must(drain(z,r,at('2027-01-20'))[0]===0,'2回目の大きな戻りは0回'); }
    // 7日ずつ、少しずつ昔へ戻っても、遊ばなかった昔の日を全部は拾えない
    r={day:'2027-09-30',used:5}; sum=0; for(let i=1;i<200;i++){[n,r]=drain(z,r,at('2027-09-30')-i*86400000);sum+=n;} must(sum<=5*16,`昔へ1日ずつ戻っても、合わせて16日ぶんまで(${sum/5}日)`);
    must(drain(z,{day:'2027-01-05',used:5},at('2027-05-05'))[0]===5,'長く休んだ人も、今日の5回が使える');
    // 覚えるのをやめた日は、どの順に行き来しても2回使えない
    r=null; for(let i=0;i<45;i++) [,r]=drain(z,r,at('2027-02-01')+i*86400000); must(r.log&&Object.keys(r.log).length===30&&r.floor==='2027-02-14',`過ぎた日は30日まで覚える(${r.log&&Object.keys(r.log).length}・${r.floor})`); must(drain(z,r,at('2027-02-10'))[0]===0,'覚えるのをやめた日は0回');
    const used=new Map(); let seed=7; const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648; for(let t=0;t<60;t++){ r=null; used.clear(); let d=40; for(let k=0;k<160;k++){ d=rnd()<.6?d+1:Math.max(0,Math.floor(rnd()*120)); [n,r]=drain(z,r,at('2027-02-01')+d*86400000); used.set(d,(used.get(d)||0)+n); if(r) r=json(r); } const over=[...used].filter(([,v])=>v>5); must(!over.length,`行き来の順 ${t}: 同じ日が5回を超えた ${JSON.stringify(over)}`); }
    return bad;
  };
  assert.deepEqual(clock(q),[]);
  const r0=json(q.beatQuestTrainDailySpend({day:'2027-01-20',used:5},at('2027-01-05'))); assert.deepEqual(r0,{day:'2027-01-05',used:1,log:{'2027-01-20':5},far:'2027-01-20'},'先の日の分は log に残る(day と used の意味は前のまま)');
  assert.deepEqual(json(q.beatQuestTrainDailySpend(null,at('2027-01-05'))),{day:'2027-01-05',used:1},'初めての記録は前と同じ形');
  for(const log of ['x',[1],{a:3},{'2027-01-09':'5'},{'2027-01-09':-1},null]) assert.equal(q.beatQuestTrainDailyLeft({day:'2027-01-05',used:2,log,floor:7},at('2027-01-05')),3,'使えない log・floor は読まない');
  // わざと壊した形で落ちるか
  const broken=(a,b)=>{assert(pure.includes(a),a);return vm.runInNewContext(pure.replace(a,b));};
  assert(clock(broken('return today > rec.day || (today >','return today > rec.day || (false && today >')).length>0,'前の形(先の日付まで戻らない)を見つける');
  assert(clock(broken("(rec.log && rec.log[day]) || 0","0")).length>0,'使った日を忘れる形を見つける');
  assert(clock(broken('today > BEAT_QUEST_TRAIN_DAY_FLOOR &&','')).length>0,'昔の日へ戻すと増える形を見つける');
  assert(clock(broken('(!rec.far || !beatQuestTrainDayFar(rec, today))','true')).length>0,'7日の決まりが無い形を見つける');
  assert(clock(broken('if (rec.floor && today <= rec.floor) return false;','')).length>0,'覚えるのをやめた日をもう1度数える形を見つける');
  // 画面と保存のつなぎ: 眠っていた端末が起きた時・1分ごとに見る / 使えない形は開いた時に書き直す
  const hook=cut(src,'const useBeatQuestTrainDailyLeft','// ── 物語の地図'); for(const w of ["'visibilitychange', update","'pageshow', update","'focus', update",'Math.min(60000']) assert(hook.includes(w),w);
  assert(/if \(active\(\) && loaded && state\.trainBroken\) void this\.update/.test(src),'使えない形を開いた時に書き直す');
  console.log('日本時間4時・5回・読み直し・日付巻き戻し・破損値・保存失敗・先の日付の記録・時計の行き来を確認');
})().catch(e=>{console.error(e);process.exitCode=1;});
