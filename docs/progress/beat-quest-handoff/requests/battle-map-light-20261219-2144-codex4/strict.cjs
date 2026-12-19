const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {PNG} = require('pngjs');
function sha(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}
function compare(a,b) {
  const x=PNG.sync.read(a), y=PNG.sync.read(b);
  const {width,height}=x;
  assert.equal(width,y.width,'width');
  assert.equal(height,y.height,'height');
  let count=0;
  for(let i=0;i<x.data.length;i+=4){
    if(x.data.readUInt32LE(i)!==y.data.readUInt32LE(i))count++;
  }
  return {width,height,differentPixels:count,baseRGBA:sha(x.data),trialRGBA:sha(y.data)};
}
if(require.main===module){
  if(process.argv[2]==='--test'){
    const x=new PNG({width:1170,height:2532});
    x.data.fill(255);
    const frame=PNG.sync.write(x);
    assert.equal(compare(frame,frame).differentPixels,0);
    x.data[x.data.length-4]--;
    assert.equal(compare(frame,PNG.sync.write(x)).differentPixels,1);
    x.data[3]--;
    assert.equal(compare(frame,PNG.sync.write(x)).differentPixels,2);
    assert.throws(()=>compare(frame,PNG.sync.write(new PNG({width:50,height:50}))), /width/);
    console.log('PASS: identical, 1 RGB step in last pixel, alpha step, dimension mismatch');
  } else {
    const result=compare(...process.argv.slice(2,4).map(file=>fs.readFileSync(file)));
    console.log(result);
    if(result.differentPixels)process.exitCode=1;
  }
}
module.exports={compare,sha};
