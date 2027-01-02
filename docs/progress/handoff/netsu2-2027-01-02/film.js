const fs=require('fs');fs.mkdirSync(process.env.PX,{recursive:true});await fresh(5);await ev(()=>BEAT_QUEST_STORE.update((x)=>({battle:{...x.battle,foe:{...x.battle.foe,look:null,sp:'Ham',el:'fire',name:'ハム',hp:900,hpMax:900}}})));await until('ally');await calm();await T(4500);
const c=await page.locator('.bqp-field').boundingBox();
for(let i=0;i<=120;i++){await ev((t)=>{for(const a of document.getAnimations()){a.pause();a.currentTime=t;}},8000+i*1000/60);await page.screenshot({clip:c,path:`${process.env.PX}/${String(i).padStart(3,'0')}.jpg`,type:'jpeg',quality:92});}
