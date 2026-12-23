// 台本を作る側(compose.js・calm.js)と測る側(measure.js・jump.js)が一緒に使う、ノーツの読み方と測る画面の形
'use strict';
// 押す場所の動きの上限(px)。limit は点検の上限、aim は台本を作る時のねらい(拍の寄りと丸めの分だけ小さめ)
const PRESS={ms:200,ground:.8,shapes:[{name:'縦',w:390,h:797,lift:.25,aim:38,limit:43},{name:'横',w:844,h:390,lift:.39,aim:46,limit:54}]};
const endOf=n=>Math.max(Number(n.endTimeMs)||0,n.timeMs);
const skyOf=n=>Number(n.skyHeight)>0||(n.slidePoints||[]).some(p=>Number(p.sky)>0);
const laneOf=n=>n.type==='SLIDE'?Number(n.slidePoints[0].lane)+.5:(Number(n.subLane)+(Number(n.subLaneWidth)||2)/2)/2;
module.exports={PRESS,endOf,skyOf,laneOf};
