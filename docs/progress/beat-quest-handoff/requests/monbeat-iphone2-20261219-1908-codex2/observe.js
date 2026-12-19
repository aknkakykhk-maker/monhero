// Temporary local test only. Paste once into the console after loading the game and before playing.
// No data uploads or storage. Records counts in coarse groups. Call mhTouchTrial.stop() to detach.
(()=>{
  'use strict';
  const bridge=RHYTHM_TOUCH_BRIDGE,timing=RHYTHM_TIMING_DIAG;
  if(window.mhTouchTrial)throw Error('probe already installed');
  const original=bridge.touchStart, groups=new Map();
  let at=NaN,stamp=NaN,moved=NaN;
  function start(e){at=performance.now();stamp=e.timeStamp;}
  function move(){moved=performance.now();}
  function count(x,y,ts,now,delay,info){
    if(delay==null||!info||!Number.isFinite(info.edgePx)||info.edgePx<0)return;
    const d=info.edgePx,band=d<24?'0-24':d<60?'24-60':d<120?'60-120':'120+';
    // Only the closest edge label is kept. Ties use left, top, right, bottom in that order.
    const edge=x===d?'left':y===d?'top':window.innerWidth-x===d?'right':window.innerHeight-y===d?'bottom':'other';
    const fingers=info.live>=3?'3+':info.live===2?'2':'0-1';
    const recent=now>=moved&&now-moved<=50?'move':'quiet';
    const key=[band,edge,fingers,recent].join('/');
    if(!groups.has(key))groups.set(key,{band,edge,fingers,recent,n:0,invalid:0,late:0,ms500:0,atWindow:0,crossed:0,unknown:0,tickGap:0,ms500Window:0,ms500Crossed:0,ms500Gap:0});
    const row=groups.get(key);row.n++;
    if(!(Number.isFinite(delay)&&delay>=0&&delay<2000)){row.invalid++;return;}
    if(delay<=50)return;
    row.late++;
    if(delay>=500)row.ms500++;
    if(ts!==stamp||!Number.isFinite(at)||at>now||at<ts)row.unknown++;
    else if(at-ts>50){row.atWindow++;if(delay>=500)row.ms500Window++;}
    else{row.crossed++;if(delay>=500)row.ms500Crossed++;}
    if(timing.stalledSince(now)>=.6*delay){row.tickGap++;if(delay>=500)row.ms500Gap++;}
  }
  function wrapped(id,x,y,ts,now,delay,info){
    const value=original.apply(this,arguments);
    try{count(x,y,ts,now,delay,info);}catch{}
    return value;
  }
  const options={capture:true,passive:true};
  window.addEventListener('touchstart',start,options);
  window.addEventListener('touchmove',move,options);
  bridge.touchStart=wrapped;
  const rows=()=>Array.from(groups.values(),v=>({...v}));
  window.mhTouchTrial={
    rows,
    reset(){groups.clear();at=stamp=moved=NaN;},
    stop(){
      window.removeEventListener('touchstart',start,true);
      window.removeEventListener('touchmove',move,true);
      if(bridge.touchStart===wrapped)bridge.touchStart=original;
      delete window.mhTouchTrial;
      return rows();
    }
  };
})();
