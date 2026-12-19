// Source strings shared between game parts and the shipped JS. Transform in memory only.
module.exports=(src,variant)=>{
 function once(a,b){
  if(src.split(a).length!==2) throw Error('Unexpected source revision: '+a);
  src=src.replace(a,b);
 }
 if(variant.includes('delay')){
  once('setTimeout(startAuto, 8000);','setTimeout(startAuto, 45000);');
  const add='imagePreloadQueue.add(imageUrlsFor(allIds.filter(id => !ALL_PLAYER_MONSTERS[id]?.debugOnly)));';
  once(add,'const later = setTimeout(() => { '+add+' }, 15000);\n    return () => clearTimeout(later);');
 }
 if(variant.includes('hud')){
  once('const numRef = useRef(null);','const numRef = useRef(null), detachedAfterHide = useRef(false);');
  once('if (el) writeNum();else if (stageOk && RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.combo(null, 0, 0);','detachedAfterHide.current=el===null&&stageOk&&RHYTHM_STAGE_HUD.active&&RHYTHM_STAGE_HUD.combo(null,0,0)===true;if(el)writeNum();');
  once('writeNum();\n    if (stageOk) RHYTHM_STAGE_HUD.dirty();','writeNum();if(stageOk&&!detachedAfterHide.current)RHYTHM_STAGE_HUD.dirty();detachedAfterHide.current=false;');
  const marker='combo(el, value, tier) {\n      const C = st.combo;';
  once(marker,marker+'if(el===null&&value===0&&tier===0&&C.el&&!dirty&&lastRect&&C.value===0&&C.digits===0&&C.tier===0&&C.anchor===null){C.el=null;window.skip=(window.skip||0)+1;return true;}');
 }
 if(variant.includes('trace')||variant.includes('hud')){
  once('if (dirty || rect !== lastRect) measure(rect);','if (dirty || rect !== lastRect) {window.measures=(window.measures||0)+1;measure(rect);}');
 }
 return src;
};
