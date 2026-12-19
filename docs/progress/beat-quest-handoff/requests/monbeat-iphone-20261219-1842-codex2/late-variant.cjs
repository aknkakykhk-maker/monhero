// Compare by transforming the served rhythm-mode.js in memory. Require exact source matches.
module.exports = function beamTrial(src) {
  function once(before,after) {
    const at = src.indexOf(before);
    if (at < 0 || at !== src.lastIndexOf(before)) throw Error('Unexpected rhythm-mode.js revision: '+before.slice(0,60));
    src = src.slice(0, at) + after + src.slice(at + before.length);
  }
  const shape = src.slice(src.indexOf('    // 形の型: 下の端は幅いっぱい'),src.indexOf('    // 焼いたあとこの板へは描かないので'));
  if (!shape.includes('mc.createLinearGradient')) throw Error('Missing beam mask loop');
  once(shape, '    const mask=hitBeamMask();\n');
  once("c.globalCompositeOperation='destination-in';c.drawImage(m.canvas,0,0);","c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);");
  const title='  // 立ち上がる光の柱(2026-12-05 r1205-066 ②-1)。';
  once(title,`  // 光の柱は色が違っても型は同じ。演奏前に1枚だけ描き、色ごとの初回に行を描き直さない。
  const HIT_BEAM_W=64,HIT_BEAM_H=200;
  const hitBeamMask=()=>{
    const id='hitbeam-mask:'+dpr;
    if(sprites.has(id))return sprites.get(id).mask;
    const BW=HIT_BEAM_W,BHt=HIT_BEAM_H;
${shape}    // 型は合成用。GPU へ渡す完成品の canvas と区別し、解放とメモリの計上は同じにする。
    sprites.set(id,{mask:m.canvas});return m.canvas;
  };
`+title);
  once('const BW=64,BHt=200,s=makeSpriteCanvas(BW,BHt)','const BW=HIT_BEAM_W,BHt=HIT_BEAM_H,s=makeSpriteCanvas(BW,BHt)');
  once('  const warmHitSprites=()=>{\n    if(!hitArea)return;',`  const warmHitSprites=()=>{
    if(!hitArea)return;
    try{hitBeamMask();}catch(e){/* 先に作れなければ必要になったときに試す */}`);
  return src;
};
