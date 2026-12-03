#!/usr/bin/env node
// 公開中の曲の錠を書き換えるときに、社長の決めごとの印を求める仕組み(rhythm-lock-president-mark.js)を見張る(2026-12-03 社長「ふさぐ」)。
//
//   node tools/mode/rhythm-lock-president-mark-check.js
'use strict';
const fs=require('fs'),path=require('path');
const M=require('./rhythm-lock-president-mark.js');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const throws=f=>{try{f();return false;}catch(e){return true;}};
const lines=M.ledgerLines();
ok('台帳から社長の決めごとの行を読めた',lines.length>100,`${lines.length}行`);
const real=lines.find(l=>l.includes('既存曲の譜面'))||lines[lines.length-1];
const frag=real.slice(2,2+24);
const old={a:'1',b:'2'};
ok('既存曲が変わらなければ印は要らない',!throws(()=>M.requireMark('理由だけ',old,{a:'1',b:'2'})));
ok('新曲を足すだけなら印は要らない',!throws(()=>M.requireMark('新曲 X を公開',old,{a:'1',b:'2',c:'3'})));
ok('既存曲が変わるのに印が無ければ断る',throws(()=>M.requireMark('窓口の判断で直す',old,{a:'9',b:'2'})));
ok('既存曲が消えるのに印が無ければ断る',throws(()=>M.requireMark('片づけ',old,{a:'1'})));
ok('台帳に無い文字列の印は断る',throws(()=>M.requireMark('直す 台帳「2099-01-01 だれも決めていない直し」',old,{a:'9',b:'2'})));
ok('8文字未満の印は断る',throws(()=>M.requireMark(`直す 台帳「${frag.slice(0,5)}」`,old,{a:'9',b:'2'})));
ok('台帳の社長の決めごとの行の文字列なら通す',!throws(()=>M.requireMark(`直す 台帳「${frag}」`,old,{a:'9',b:'2'})),frag);
for(const f of ['rhythm-released-chart-lock-check.js','rhythm-released-play-notes-lock-check.js','rhythm-released-audio-lock-check.js']){
  const src=fs.readFileSync(path.join(__dirname,f),'utf8');
  const i=src.indexOf("args.includes('--update')"),j=src.indexOf('requireMark(reason',i),w=src.search(/writeFileSync\(LOCK|writeLock\(LOCK/);
  ok(`${f} の --update は、控えを書く前に印を確かめる`,i>=0&&j>i&&w>j);}
console.log(failed?`\n${failed}件 NG`:'\nすべてOK');process.exit(failed?1:0);
