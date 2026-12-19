'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const parts=path.join(path.resolve(process.argv[2]||'.'),'monster-hero','src','parts');
const a=fs.readFileSync(path.join(parts,'60-app.jsx'),'utf8'), b=fs.readFileSync(path.join(parts,'80-screen-rhythm-quest.jsx'),'utf8');
const excerpt=(s,lo,hi)=>{const from=s.indexOf(lo),to=s.indexOf(hi,from+lo.length);assert.ok(from!==-1 && to!==-1,lo);return s.slice(from,to);};
const source=excerpt(b,'const BEAT_QUEST_BG_QUICK_RELEASE','// ── 保存の窓口')
  + excerpt(b,'const beatQuestTurnClose =','// 1つの技の短い譜面')
  + excerpt(b,'const beatQuestTurnAfter =','\n};')+'\n};'
  + excerpt(b,'const beatQuestStoryFinish =','\n};')+'\n};';
const fence=excerpt(a,'  const bqQuickScheduledOk =','  const bqQuickNotify =');
let groups=0; const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function ok(name,del){await del();groups++;console.log('OK',name);}
function api(opts={}){
  let uid=0,calls=[],data={battle:null,last:null};
  const ctx={ crypto:{randomUUID:()=>String(++uid)}, Date,
    beatQuestPreviewOn:()=>opts.preview===true,
    beatQuestStoryMark:async()=>opts.storySave!==false,
    beatQuestPlayStory:()=>{}, beatQuestStoryIdOf:()=>'', beatQuestRankFlush:()=>{},
    MHBqQuickReceiptV1:{
      begin:async(p)=>{calls.push(['begin',p]);return {status:opts.blockStorage?'blocked':'armed'};},
      abandon:async(p)=>{calls.push(['void',p]);return {status:'void',paid:false};},
      settle:async(p)=>{calls.push(['settle',p]);return opts.paid?{status:'settled',paid:true,battleId:p.battleId,loops:p.loops}:{status:'pending',paid:false};},
    },
    BEAT_QUEST_STORE:{get:()=>data, update:async(f)=>{
      const patch=f(data); if(!patch || opts.store===false) return false;
      data={...data,...patch}; return true;
    }}
  };
  const sourceOff=opts.flag===false?source:source.replace('const BEAT_QUEST_BG_QUICK_RELEASE = false;', 'const BEAT_QUEST_BG_QUICK_RELEASE = true;');
  vm.runInNewContext(sourceOff+'\nthis.start=beatQuestQuickStart; this.snap=s=>{BEAT_QUEST_QUICK_BRIDGE.snapshot=s;}; this.final=beatQuestTurnAfter; this.close=beatQuestTurnClose; this.noCatchup=beatQuestQuickNoSongCatchup;',ctx);
  let id=opts.offAtStart?null:'quick:base';
  ctx.snap(()=>id?{quickRunId:id}:null);
  return {ctx,calls,move:next=>{id=next;},get:()=>data,
    start:async (k)=>{await ctx.start(k,()=>({battle:{run:k==='story'?{story:1}:k==='training'?{train:'a'}:{cond:{week:'w'}}},last:null}));await flush();},
    outcome:async ({win=true,terminal=true,committed=true}={})=>{const prev=data.battle;
      data={...data,battle:{...prev,over:win?'win':'lose',run:{...prev.run,ended:terminal}},last:{won:win,story:prev.run.story,train:prev.run.train}};
      ctx.final(committed);await flush();},
    tags:()=>calls.map(c=>c[0]).join(',')
  };
}
(async()=>{
  await ok('before / OFF: no enrollment or settlement',async()=>{
    assert.ok(b.includes('const BEAT_QUEST_BG_QUICK_RELEASE = false;')); const p=api({flag:false});await p.start('story');await p.outcome();assert.equal(p.tags(),'');assert.equal(p.ctx.noCatchup(),false);
  });
  for(const k of ['story','training']) await ok(k+': no interim award; terminal wins once; pending not displayed',async()=>{
    const p=api();await p.start(k);assert.equal(p.tags(),'begin');assert.equal(p.ctx.noCatchup(),true);
    await p.outcome({terminal:false});assert.equal(p.tags(),'begin');
    await p.outcome();p.ctx.final(true);await flush();assert.equal(p.tags(),'begin,settle');
    assert.equal(p.calls[1][1].battleId,p.calls[0][1].battleId);assert.equal(p.calls[1][1].quickRunId,'quick:base');assert.equal(p.calls[1][1].loops,1);
    assert.equal(p.get().last.quickAwardedLoops,undefined);
  });
  await ok('Paid:true shows one clear only (injected explicit backend result)',async()=>{
    const p=api({paid:true}); await p.start('training');await p.outcome();assert.equal(p.get().last.quickAwardedLoops,1);
  });
  await ok('trial/preview and weekly never enroll, do not intercept native catch-up',async()=>{
    const p=api({preview:true});await p.start('story');await p.outcome();assert.equal(p.tags(),'');assert.equal(p.ctx.noCatchup(),false);
    const q=api();await q.start('week');await q.outcome();assert.equal(q.tags(),'');assert.equal(q.ctx.noCatchup(),false);
  });
  await ok('off at battle start, turn on before finish: no retroactive result',async()=>{
    const p=api({offAtStart:true});await p.start('training');p.move('quick:new');await p.outcome();assert.equal(p.tags(),'');
  });
  await ok('late Quick session change / defeat / user exit void instead of paying',async()=>{
    for(const mode of ['switch','loss','abandon']){const p=api();await p.start('story');
      if(mode==='switch'){p.move('quick:new');await p.outcome();}
      else if(mode==='loss'){await p.outcome({win:false});}
      else {await p.ctx.close();await flush();}
      assert.equal(p.tags(),'begin,void');
    }
  });
  await ok('bad save: story completion or training settlement returns no payout',async()=>{
    const p=api({storySave:false});await p.start('story');await p.outcome();assert.equal(p.tags(),'begin,void');
    const q=api();await q.start('training');await q.outcome({committed:false});assert.equal(q.tags(),'begin');
    const x=api({store:false});await x.start('training');assert.equal(x.tags(),'');
  });
  await ok('receipt backend failure, no unsafe fallback',async()=>{
    const p=api({blockStorage:true});await p.start('training');await p.outcome();assert.equal(p.tags(),'begin');
    assert.ok(!source.includes('awardRhythmPlayRunLoops'));
  });
  await ok('queued actions stop at current scene, saving, visibility, generation; legacy OFF',async()=>{
    const c={on:true,gameStateNowRef:{current:'RHYTHM_QUEST'}, bqQuickEpochRef:{current:10},bqQuickOverlayRef:{current:false},
      bqQuickBusyRef:{current:0},bqQuickAreaRef:{current:'map'},autoRepeatRef:{current:true},debugBattle:false,document:{hidden:false},storeReady:true};
    vm.runInNewContext('const bqQuickV1On=()=>on;const bqQuickStoreReady=()=>storeReady;'+fence+'this.f=bqQuickScheduledOk;',c);
    assert.equal(c.f(10),true);
    for(const area of ['gear','battle','result','recovery','story','']){c.bqQuickAreaRef.current=area; assert.equal(c.f(10),area==='gear');}
    c.bqQuickAreaRef.current='map';c.gameStateNowRef.current='RHYTHM_PLAY';assert.equal(c.f(10),false);
    c.gameStateNowRef.current='RHYTHM_QUEST';c.bqQuickOverlayRef.current=true;assert.equal(c.f(10),false);
    c.bqQuickOverlayRef.current=false;c.bqQuickBusyRef.current=1;assert.equal(c.f(10),false);
    c.bqQuickBusyRef.current=0;c.document.hidden=true;assert.equal(c.f(10),false);c.document.hidden=false;
    c.storeReady=false;assert.equal(c.f(10),false);c.storeReady=true;
    assert.equal(c.f(9),false);c.on=false;assert.equal(c.f(9),true);
  });
  console.log(groups+' integration-rule groups passed; product functions with isolated store/receipt stub.');
})().catch(e=>{console.error(e);process.exitCode=1;});
