// Transform only the touch-span listener in memory, on an unmodified checkout.
'use strict';
module.exports = function applyTrial(source) {
  const first = source.indexOf('const RHYTHM_TOUCH_SPAN_RUNTIME=');
  const last = source.indexOf('\n})();', first);
  if(first<0||last<0)throw Error('touch-span runtime not found');
  let body=source.slice(first,last);
  function once(s,t){
    if(body.split(s).length!==2)throw Error('unexpected source: '+s);
    body=body.replace(s,t);
  }
  once('    const actions=[];', '    const actions=[];\n    let glowChanged=false;');
  const marker='      touchStates.set(id,{...next,touch,centerAnchorX:stabilized.centerAnchorX,acceptedRadiusX,sky});';
  once(marker,`      // 押したままの微動でも位置と半径は更新する。光る段・レーンの増減は指ごとに確認する。
      if(!glowChanged&&(!previous||previous.sky!==sky||previous.subLanes.length!==next.subLanes.length||
        next.subLanes.some((lane,i)=>lane!==previous.subLanes[i])))glowChanged=true;
`+marker);
  once('    if(!actions.length){defer(applyTouchSpanGlow);return;}',`    if(!actions.length){
      // すでに同じ場所を光らせている間は、光だけの予約を省く。初回・画面の作り直し時は従来どおり。
      if(glowChanged||!glowNodes?.[0]?.isConnected)defer(applyTouchSpanGlow);
      return;
    }`);
  return source.slice(0,first)+body+source.slice(last);
};
