// Run from the main checkout with the files in this directory together.
const {compare,sha}=require('./strict.cjs'), fs=require('fs'), assert=require('assert/strict');
const results=require('./results.json');
let pixels=0, count=0;
for(const shape of ['portrait','landscape','small'])for(const scene of ['map','Dino','Moo']){
  const key='final-'+shape+'-'+scene, m=results[key];
  const file=s=>fs.readFileSync(__dirname+'/'+key+'-'+scene+'-'+s+'.png');
  const c=compare(file('before'),file('after'));
  assert.equal(c.differentPixels,0);
  assert.deepEqual(c,m.comparison);
  assert.equal(m.viewport[0]*3,c.width);
  assert.equal(m.viewport[1]*3,c.height);
  for(const prop of ['controls','saves','calls','audio','states'])assert.deepEqual(m[prop][0],m[prop][1]);
  assert.deepEqual(m.changedKeys,[]);
  assert.deepEqual(m.stats,[{renders:1,looks:1,counts:1},{renders:1,looks:0,counts:0}]);
  assert(m.timings.storage.base && m.timings.storage.trial && m.timings.storage.count>0);
  assert.equal(m.errors,0);assert.deepEqual(m.missing,[]);
  assert.equal(m.states[0],scene==='map'?'HOME':'BATTLE');
  const audio=m.audio[0];
  assert(audio.enabled && audio.ctxState==='running' && audio.playing.length===1 && audio.gains[1]>0);
  assert.equal(sha(fs.readFileSync('monster-hero/audio/'+audio.playing[0].src)),m.audioSHA256);
  console.log(key,c.width,c.height,c.differentPixels,audio.playing[0].src);
  pixels+=c.width*c.height;count++;
}
console.log('PASS',count,'pairs,',pixels,'pixels, no mismatch');
