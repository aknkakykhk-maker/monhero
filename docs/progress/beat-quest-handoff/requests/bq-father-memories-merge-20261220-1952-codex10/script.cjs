'use strict';
// Validate the chapter 1–6 source against the submitted script and both boundaries against the base in use.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const story='monster-hero/data/assistants.js';
const patch=fs.readFileSync(process.argv[2],'utf8'),base=process.argv[3]||'origin/main',head=process.argv[4]||'HEAD';
const original=git('show',base+':'+story),active=git('show',head+':'+story),submitted=git('show','8e36a23723a812c4f11c2823b1dd3e59e0b993f3:'+story);
const hashes=[...patch.matchAll(/^diff --git a\/\S+ b\/(\S+)\nindex [a-f0-9]+\.\.([a-f0-9]+)/gm)];
assert.equal(hashes.length,5);
for(const [,file,id] of hashes) {
 assert.equal(git('rev-parse','8e36a23723a812c4f11c2823b1dd3e59e0b993f3:'+file).trim(),id);
 if(file!==story) assert.equal(git('rev-parse',head+':'+file).trim(),id);
}
assert.deepEqual(git('diff','--name-only',base,head,'--','docs/','monster-hero/src/parts/','monster-hero/data/','tools/','.github/','supabase/').trim().split('\n').sort(),hashes.map(t=>t[1]).sort());
const ch=i=>'const BEAT_QUEST_STORY_CH'+i+' = Object.freeze(';
const part=(text,l,r)=>{const a=text.indexOf(ch(l)),b=text.indexOf(ch(r),a+1);assert(a>0&&b>a);return text.slice(a,b)};
assert.equal(active.slice(0,active.indexOf(ch(1))),original.slice(0,original.indexOf(ch(1))));
assert.equal(active.slice(active.indexOf(ch(7))),original.slice(original.indexOf(ch(7))));
assert.equal(part(active,1,7),part(submitted,1,7));
const release='monster-hero/src/parts/39-beat-quest.jsx';
assert(/const BEAT_QUEST_RELEASE = false;/.test(git('show',head+':'+release)));
const cues=[
 [1,9,'終わり',['お父さんが階段を三段おりた','三段だけ戻っちゃうんだ']],
 [2,8,'終わり',['ずっと消えない歌','布団の端を握っていた']],
 [3,8,'始まりと終わり',['ひとつ残らずしまっておけ','ひじで戸を、とん、とん','もちまるも耳を戸につけた']],
 [4,7,'戦いの前',['小さな輪を描いた','今度は、綱が逃げない']],
 [5,9,'終わり',['最後の音符の上に','にっこり笑った顔を描き足した']],
 [6,5,'始まり',['鐘に手を当てたまま','まだ聞いてるの？','タクトの先が小さな輪を描いた']]
];
function scripts(text) {
 const block=text.match(/\/\/ <beat-quest-story-ch1>[\s\S]*?\nconst beatQuestStoryScript[^\n]*\n/)[0],ctx={};
 vm.runInNewContext(block+'\nthis.chapters=beatQuestStoryChapters();this.story=beatQuestStoryScript;',ctx);
 return ctx;
}
const prev=scripts(original),next=scripts(active);
let offset=0,delta=0,eps=0,changes=[];
for(const [i,ep,label,phrases] of cues) {
 const c=next.chapters[i-1];
 assert.equal(c.episodes.length,10);
 for(let j=1;j<=c.episodes.length;j++){
  const sc=next.story(offset+j),old=prev.story(offset+j);
  const same=JSON.stringify(sc)===JSON.stringify(old);
  assert.equal(same,j!==ep,'第'+i+'章 第'+j+'話');
  if(!same) {
   const text=sc.map(x=>[x.fxText,x.t].filter(Boolean).join(' '));
   const loc=phrases.map(t=>text.findIndex(q=>q.includes(t)));
   assert(loc.every(x=>x>=0),[i,loc]);
   assert(loc.every((x,k)=>!k||x>loc[k-1]));
   const memories=sc.map((x,k)=>x.memory?k:-1).filter(x=>x>=0);
   assert(memories.length>=2);
   assert(!/(お父さん[はが]ムー|ムー[はが](みゅあの)?お父さん|お父さん、なの？)/.test(text.join(' ')));
   changes.push({chapter:i,episode:j,position:label,id:'bq_ch'+i+'_ep'+j,global:offset+j,before:old.length,after:sc.length,memories,cues:loc});
   delta+=sc.length-old.length;
  }
  eps++;
 }
 offset+=c.episodes.length;
}
assert.equal(eps,60);assert.equal(changes.length,6);
const out={main:git('rev-parse',base).trim(),head:git('rev-parse',head).trim(),exactSourceFiles:hashes.map(a=>a[1]),preservedPrologue:true,preservedCh7Onwards:true,release:false,episodes:eps,changed:changes,delta};
console.log(JSON.stringify(out,null,1));
