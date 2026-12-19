'use strict';
// Preload into the repo's read-only checks to evaluate both JSX changes in memory.
const fs=require('node:fs'), path=require('node:path'), apply=require('./variants.cjs');
const read=fs.readFileSync;
fs.readFileSync=function(file,...args){
 const data=read.call(this,file,...args);
 if(typeof file==='string'&&path.resolve(file)===path.resolve('monster-hero/src/game-system.jsx')){
  const trial=apply(apply(data.toString(),'chat'),'notice');
  return Buffer.isBuffer(data)?Buffer.from(trial):trial;
 }
 return data;
};
