'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=function inject(code,root){
  const src=fs.readFileSync(path.join(root,'monster-hero/src/parts/30-rhythm-play.jsx'),'utf8');
  const block=(s,from,to)=>{const i=s.indexOf(from),j=s.indexOf(to,i);assert(i>0&&j>i);return s.slice(i,j)};
  const a=block(src,'const syncTouches=e=>','RHYTHM_GESTURE_RUNTIME.invalidateAreaRect();');
  const b=block(code,'const syncTouches = e =>','RHYTHM_GESTURE_RUNTIME.invalidateAreaRect();');
  assert(a.includes('RHYTHM_TOUCH_BRIDGE')&&b.includes('RHYTHM_TOUCH_BRIDGE'));
  const capture=block(src, 'const onTouchStart=e=>', 'const onTouchCancel=');
  const oldCapture=block(code, 'const onTouchStart = e =>', 'const onTouchCancel =');
  return code.replace(oldCapture,()=>capture+'\n').replace(b,()=>a+'\n');
};
