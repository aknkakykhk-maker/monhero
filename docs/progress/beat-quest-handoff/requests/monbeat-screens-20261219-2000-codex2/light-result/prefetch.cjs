// Apply the same hunk to source and the compiled response in memory.
'use strict';
const lines=require('node:fs').readFileSync(__dirname+'/prefetch.patch','utf8').trimEnd().split('\n').slice(3);
const by=prefix=>lines.filter(l=>l.startsWith(prefix)).map(l=>l.slice(1)).join('\n');
module.exports=src=>{
  const before=by('-'),after=by('+');
  if(src.split(before).length!==2)throw Error('prefetch: unexpected source');
  return src.replace(before,after);
};
