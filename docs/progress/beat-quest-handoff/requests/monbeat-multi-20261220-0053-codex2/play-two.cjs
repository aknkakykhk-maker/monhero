const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync('tools/mode/local-multi-live-board.js','utf8');
const end=src.indexOf('    for (const p of pages) await setScore(p, 0, 0);');
const tail=src.indexOf('  } catch (e) {',end);
if(end<0||tail<end)throw Error('test source mismatch');
async function testB(){
 const H=window.__mhTestHooks,area=document.querySelector('[data-rhythm-play-area]');
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const now=()=>H.rhythmSongMs();
 const A=H.rhythmNotes().filter(n=>n.type==='TAP'&&!n.skyHeight&&n.timeMs>now()+650);
 const targets=[A[0],A.find(n=>n.timeMs>A[0].timeMs+280)];
 const begin=performance.now();
 for(const [i,n] of targets.entries()){
   while(now()<n.timeMs-6&&performance.now()-begin<36000)await wait(4);
   const rect=area.getBoundingClientRect(),y=RHYTHM_JUDGMENT_LINE_Y.ratio;
   const l=rhythmProjectBoundary(0,y),r=rhythmProjectBoundary(RHYTHM_LANE_COUNT,y);
   const c=Number.isFinite(n.subLane)?(n.subLane+(n.subLaneWidth??2)*.5)/2:n.lane+.5;
   const pos={clientX:rect.left+rect.width*(l+c*(r-l)/RHYTHM_LANE_COUNT),clientY:rect.top+y*rect.height};
   const touch={...pos,target:area,identifier:i+1};
   const ptr=k=>area.dispatchEvent(new PointerEvent('pointer'+k,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:i+111,...pos}));
   const notify=k=>{const e=new Event('touch'+k,{bubbles:true,cancelable:true});Object.defineProperties(e,{touches:{value:[]},changedTouches:{value:[touch]}});area.dispatchEvent(e)};
   ptr('down');if(!i)notify('start');await wait(24);ptr('up');if(!i)notify('end');
 }
 await wait(250);
 const snap=RHYTHM_TOUCH_BRIDGE.snapshot();
 return {song:RHYTHM_PLAY_WATCH.songId,times:targets.map(n=>n.timeMs),grades:targets.map(n=>H.rhythmNoteResults()[n.index]?.judgment),
   score:RHYTHM_PLAY_WATCH.hud.get().score, routes:snap.routes, endOnly:snap.endOnly};
}
async function run(){
 await B.bringToFront();
 const result=await B.evaluate(testB);
 console.log('Input',JSON.stringify(result));
 check('B で変更一覧のみとポインタのみを1打ずつ判定',result.score>0&&result.grades.every(g=>g&&g!=='MISS')&&result.routes.join()==='1,0,1,0');
 const peer=await B.evaluate(()=>RHYTHM_MULTI.view().selfId);
 await A.bringToFront();
 let score;
 for(let i=0;i<24;i++){
  await A.waitForTimeout(380);
  const b=await board(A);
  score=Number(String(b?.rows?.find(r=>r.id===peer)?.score).replace(/[^0-9]/g,''));
  if(score>0&&score===result.score)break;
 }
 const local=await A.evaluate(()=>({score:RHYTHM_PLAY_WATCH.hud.get().score,routes:RHYTHM_TOUCH_BRIDGE.snapshot().routes}));
 console.log('Remote A sees',score,'A personal',JSON.stringify(local));
 check('A の相手欄に B と同じスコアが届く',score>0&&score===result.score);
 check('A の入力と得点に混ざらない',local.score===0&&local.routes.every(n=>n===0));
 check('ページの実行エラーなし',errors.length===0);
}
fs.writeFileSync('tools/mode/local-multi-relay.js',src.slice(0,end)+'    '+testB.toString()+'\n    await ('+run.toString()+')();\n'+src.slice(tail));
