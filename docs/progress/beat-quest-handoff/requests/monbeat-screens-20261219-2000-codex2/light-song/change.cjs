'use strict';
const assert=require('node:assert/strict');
module.exports=function change(text){
  function once(a,b){
    assert.equal(text.split(a).length,2,a);
    text=text.replace(a,()=>b);
  }
  once('const noteSong = (songId, {\n    front = true','const noteSong = (songId, {\n    front = true, defer = false');
  once('if (settings.enabled && settings.auto) enqueue(paths, front);','if (!defer && settings.enabled && settings.auto) enqueue(paths, front);');
  once('ASSET_CACHE.noteSong(rhythmSelectedSongId);',"ASSET_CACHE.noteSong(rhythmSelectedSongId,{defer:gameState==='RHYTHM_MODE_SELECT'});");
  return text;
};
