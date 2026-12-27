// 打点を選ぶ生成器と、音に合う種類かを測る道具で、同じ打点を同じ格子から引く。
'use strict';
const {lowLagOf,isLowHit,warpShiftAt}=require('./rhythm-chart-low-lag.js');
const {tempoWarpForRevision}=require('./rhythm-chart-tempo-warp.js');
const {playTuningForRevision}=require('./rhythm-chart-play-tuning.js');
const {soundTraitsFor}=require('./rhythm-sound-traits.js');

const EAR_REVIEW_MS=43;
const alignOnsets=(audio,lowLagMs,warp)=>{
  const {beatZeroMs,gridMs=audio.timing.beatMs/audio.timing.subdivisionsPerBeat}=audio.timing;
  const snap=(o,shift)=>{
    if(!shift)return o;
    const time=o.timeMs-shift,grid=Math.round((time-beatZeroMs)/gridMs);
    return {...o,grid,gridOffsetMs:Math.round((time-(beatZeroMs+grid*gridMs))*100)/100};
  };
  return audio.onsets.map(raw=>{
    const lag=lowLagMs&&isLowHit(raw)?lowLagMs:0,o=snap(raw,lag);
    return warp&&warp.active?snap(raw,lag+warpShiftAt(raw.timeMs-lag,{beatZeroMs,gridMs},warp)):o;
  });
};

const chartOnsets=(audio,revision)=>{
  const {beatZeroMs,gridMs=audio.timing.beatMs/audio.timing.subdivisionsPerBeat}=audio.timing;
  const {lowLagFactor}=playTuningForRevision(revision);
  const tempoWarpInfo=tempoWarpForRevision(revision,audio);
  const lowLagMs=lowLagFactor>0?lowLagOf(audio,{beatZeroMs,gridMs},tempoWarpInfo).lagMs*lowLagFactor:0;
  const onsets=alignOnsets(audio,lowLagMs,tempoWarpInfo);
  // 語尾と余韻は元の時刻・全打点で測る。候補外の音も次の音として数えるが、
  // 同じ格子の候補の性格を上書きさせない。重複は生成器と同じく強い方を残す。
  const traitsByGrid=soundTraitsFor({...audio,onsets:onsets.map(o=>
    Math.abs(o.gridOffsetMs)>EAR_REVIEW_MS?{...o,grid:null}:o)});
  traitsByGrid.delete(null);
  return {lowLagMs,tempoWarpInfo,onsets,traitsByGrid};
};

// pitchCurve は解析時の等間隔の格子。譜面に書く時刻から、最寄りの音高サンプルを逆引きする。
const pitchGridAt=(grid,warp,gridMs)=>warp?.active?Math.round(grid+warp.at(grid)/gridMs):grid;

// EASY・NORMAL では強い低音の拍頭を、写し元にない場合も先頭組にする。
const strongBassBeat=(onset,difficulty,beat)=>(difficulty==='EASY'||difficulty==='NORMAL')
  &&onset.character==='PUNCH'&&onset.strength>=.8&&onset.grid%beat===0;

// 最短の刻みが続く長さを制限し、直後の装飾を休む。
const spaceRuns=(picked,P,BEAT)=>{
  const breathGrids=P.lattice>1?BEAT:Math.round(BEAT/2);
  const isBackbone=onset=>((onset.grid%BEAT)+BEAT)%BEAT===0||onset.character==='FULL';
  const spaced=[];
  let run=1,breathUntil=-Infinity;
  for(const onset of picked){
    const last=spaced[spaced.length-1];
    if(onset.grid<breathUntil&&!isBackbone(onset))continue;
    if(last&&onset.grid-last.grid<=P.lattice){
      if(run>=P.maxRun){
        breathUntil=onset.grid+breathGrids;
        // 連打を切る位置が強拍なら、一つ前の弱い飾りと入れ替える。
        // 直前の拍・FULL は残す。頭の例外などで間隔が不揃いでも必ず一度切る。
        const prev=spaced[spaced.length-2];
        if(onset.grid%BEAT===0&&!isBackbone(last)&&onset.strength>=last.strength+.2
          &&prev&&onset.grid-prev.grid>P.lattice){
          spaced[spaced.length-1]=onset;
          run=1;
        }
        continue;
      }
      run++;
    }else run=1;
    spaced.push(onset);
  }
  return spaced;
};

module.exports={pitchGridAt,chartOnsets,alignOnsets,EAR_REVIEW_MS,spaceRuns,strongBassBeat};
