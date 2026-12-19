'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const apply=require('./variants.cjs'), read=f=>fs.readFileSync(f,'utf8');
const source=read('monster-hero/src/parts/56-assistant-chat.jsx');
const trial=apply(source,'chat');
const list=['剣士モッチー','モッチー','ライガー','ハム','ピクシー','ギンギライガー','テスト'];
const ALL_PLAYER_MONSTERS=Object.fromEntries(list.map((name,id)=>[id,{id,name,imgUrl:'dummy.png',debugOnly:name==='テスト'}]));
const rhythmNoteSwatchKindsInText=t=>['タップ','ロング'].filter(x=>t.includes(x));
function compare(log,mons){
 const sandbox={React:{useMemo:f=>f()},log,ALL_PLAYER_MONSTERS:mons,rhythmNoteSwatchKindsInText};
 function test(src,body){
  const code=src.slice(src.indexOf('const assistantChatNoteKinds ='),src.indexOf('const ASSISTANT_CHAT_RANKING_TOPIC ='));
  return JSON.stringify(vm.runInNewContext(code+body,{...sandbox}));
 }
 const before=test(source,`
  log.map((m,i)=>{
    if (m.role==='user') return null;
    const previous=(log.slice(0,i).reverse().find(x=>x.role==='user')||{}).text;
    return {kinds:assistantChatNoteKinds(m.text, previous),monsters:assistantChatMonsterIds(m.text,previous)};
  })`);
 const after=test(trial,trial.slice(trial.indexOf('  const decorations ='),trial.indexOf('  const saveLog ='))+'decorations;');
 assert.equal(after,before);
}
const sample=['モッチーとハムスター','剣士モッチーとライガーでノーツ','ロングとタップ','テスト','タップノーツとピクシーとハム','ギンギライガー、モッチー、ハム、ピクシー'];
for(let n=0;n<=60;n++){
 const log=Array.from({length:n},(_,i)=>({role:(n+i)%5<2?'user':'assistant',text:sample[i%sample.length]}));
 compare(log,ALL_PLAYER_MONSTERS);compare(log,undefined);
}
const home=apply(read('monster-hero/src/parts/69-screen-home.jsx'),'notice');
const sourceText=home.slice(home.indexOf('const homeNoticeSpeakText ='),home.indexOf('function HomeUpdateGuideBundle('));
const assistantSpeakText=(text,name,level,style,id)=>String(text??'').replaceAll('{name}',[name,level,style,id].join('-'));
const fn=vm.runInNewContext(sourceText+'homeNoticeSpeakText',{assistantSpeakText});
const args=['テスト',5,'さん','mua'];
for(const s of ['',undefined,null,12,'{name} さん、{name} さん','{name_}','{NAME}','お知らせだよ！'])assert.equal(fn(s,...args),assistantSpeakText(s,...args));
console.log('OK 122 chat logs, 8 notice inputs');
// Compare all source notices in memory, independent of public availability.
const data=read('monster-hero/data/changelog.js')+'\n'+read('monster-hero/data/assistants.js');
const speech=read('monster-hero/game-system.compiled.js').match(/^const assistantSpeakText = .*$/m)[0];
const result=vm.runInNewContext(data+'\n'+speech+'\n'+sourceText+`
(()=>{
 let count=0, substitutions=0;
 for(const a of ASSISTANTS){
  for(const n of ASSISTANT_CHANGELOG_UPDATE_NOTICES){
   const lines=assistantNoticePagesFor(n,a.id).map(assistantNoticePageText);
   for(const text of lines){
    if(text.includes('{name}'))substitutions++;
    for(const args of [['テスト',1,null,a.id],['テスト',12,'{name}先生',a.id]]){
     if(assistantSpeakText(text,...args)!==homeNoticeSpeakText(text,...args))throw Error(n.id+' '+a.id);
     count++;
    }
   }
  }
 }
 return {assistants:ASSISTANTS.length,notices:ASSISTANT_CHANGELOG_UPDATE_NOTICES.length,count,substitutions};
})()`);
assert(result.count>0);
console.log(result);
