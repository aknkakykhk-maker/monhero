#!/usr/bin/env node
// 新曲の検査の束(tools/mode/newsong-checks.json・node tools/run-checks.js --area newsong)の並びを見張る(2026-12-03)。
//
//   node tools/mode/rhythm-newsong-checks-check.js
//
// ① 束に書いた検査がどれも在る(消した・名前を変えたのに束に残ると、回っているつもりになる)
// ② rhythm-song-add スキルが名指しする検査(tools/<分類>/*-check.js)は、束か「別に回す」(separate)のどちらかに入っている
//    (スキルに検査を足したのに束へ書き忘れると、新曲のときに回らない)
// ③ run-checks.js が束を newsong の領域として読む
'use strict';
const fs=require('fs'),path=require('path');
const TOOLS=path.resolve(__dirname,'..'),ROOT=path.resolve(TOOLS,'..');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
let list=null;
try{list=JSON.parse(fs.readFileSync(path.join(__dirname,'newsong-checks.json'),'utf8'));}catch(e){}
ok('newsong-checks.json を読めた',!!list&&Array.isArray(list.checks)&&Array.isArray(list.separate),list?`${list.checks.length}本・別に回す ${list.separate.length}本`:'');
if(list){
  const missing=[...list.checks,...list.separate].filter(c=>!fs.existsSync(path.join(TOOLS,c)));
  ok('束に書いた検査がどれも在る',missing.length===0,missing.join(' '));
  const dup=list.checks.filter((c,i)=>list.checks.indexOf(c)!==i);
  ok('束に同じ検査を2回書いていない',dup.length===0,dup.join(' '));
  const skill=fs.readFileSync(path.join(ROOT,'.claude','skills','rhythm-song-add','SKILL.md'),'utf8');
  const named=[...new Set([...skill.matchAll(/tools\/([a-z]+\/[a-z0-9-]+-check\.js)/g)].map(m=>m[1]))].filter(c=>fs.existsSync(path.join(TOOLS,c)));
  const left=named.filter(c=>!list.checks.includes(c)&&!list.separate.includes(c));
  ok('rhythm-song-add スキルが名指しする検査は、束か「別に回す」に入っている',named.length>5&&left.length===0,left.join(' ')||`${named.length}本`);
}
const rc=fs.readFileSync(path.join(TOOLS,'run-checks.js'),'utf8');
ok('run-checks.js が束を newsong の領域として読む',/areas\.set\('newsong'/.test(rc)&&rc.includes('newsong-checks.json'));
console.log(failed?`\n${failed}件 NG`:'\nすべてOK');process.exit(failed?1:0);
