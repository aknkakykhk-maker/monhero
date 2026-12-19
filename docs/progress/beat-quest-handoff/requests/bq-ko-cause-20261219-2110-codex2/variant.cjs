'use strict';
const assert=require('node:assert/strict');
module.exports=text=>{
 const match=text.match(/@keyframes mhqsKnock\{[^\n]+?filter:none\}\}/g);
 assert.equal(match?.length,1);
 const old=match[0];assert(old.includes('60%{'));
 return text.replace(old,()=>old.replace('filter:none','filter:brightness(1)'));
};
