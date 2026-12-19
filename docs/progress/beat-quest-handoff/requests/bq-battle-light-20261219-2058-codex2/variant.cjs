// End the opacity-only transitions with the same CSS value, without a forwards fill.
'use strict';
const assert=require('node:assert/strict');
module.exports=function change(text){
  const once=(s,r)=>{assert.equal(text.split(s).length,2,s);text=text.replace(s,r)};
  for(const duration of ['.3','.4'])once('animation:bqvGone '+duration+'s ease-out both}', 'opacity:0;animation:bqvGone '+duration+'s ease-out backwards}');
  once('animation:bqvFaint .45s ease-out both}', 'animation:bqvFaint .45s ease-out backwards}');
  for(const dir of ['L','R'])once('.bqv-stage .'+(dir==='L'?'foe{left':'hero{right')+':0;animation:bqvIn'+dir+' .35s ease-out both}', '.bqv-stage .'+(dir==='L'?'foe{left':'hero{right')+':0;animation:bqvIn'+dir+' .35s ease-out backwards}');
  once('animation:bqvTurnCue 1.1s ease-out both}', 'opacity:0;animation:bqvTurnCue 1.1s ease-out backwards}');
  once('animation:bqvFade 1.6s ease-out forwards}', 'opacity:0;animation:bqvFade 1.6s ease-out backwards}');
  for(const decl of ['mhqsPaint .50s 1.22s','mhqsFlare .09s 1.35s'])once(decl+' steps(1,end) forwards}',decl+' steps(1,end)}');
  return text;
};
