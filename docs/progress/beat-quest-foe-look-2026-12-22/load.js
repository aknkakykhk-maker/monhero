const fs=require('fs'),vm=require('vm');
const P='/home/user/monhero/monster-hero/';
const a=fs.readFileSync(P+'data/assistants.js','utf8').split('\n');
const st=a.findIndex(l=>l.startsWith('const BEAT_QUEST_STORY_CH1 ='));
let out={};
// 章ごとに切り出す
for(let c=1;c<=12;c++){const s=a.findIndex(l=>l.startsWith(`const BEAT_QUEST_STORY_CH${c} =`));let e=s;while(!/^\}\);/.test(a[e]))e++;
 const ctx={};try{out[c]=vm.runInNewContext('('+a.slice(s,e+1).join('\n').replace(/^const \w+ = /,'').replace(/;\s*$/,'')+')',new Proxy({Object,Array,Number,Math},{has:()=>true,get:(t,k)=>k in t?t[k]:(k===Symbol.unscopables?undefined:'$'+String(k))}));}catch(x){console.error(c,x.message)}
}
const q=fs.readFileSync(P+'src/parts/80-screen-rhythm-quest.jsx','utf8');
const foes=vm.runInNewContext(q.match(/const BEAT_QUEST_STORY_FOES = (Object\.freeze\(\{[\s\S]*?\n\}\));/)[1],{Object});
module.exports={ch:out,foes,lines:a};
