process.chdir('/home/user/monhero');
const {Q,begin,fight,seedOf}=require('/home/user/monhero/tools/mode/beat-quest-port-run'),{journey}=require('/home/user/monhero/tools/mode/beat-quest-port-journey');
const out={};
journey('Mocchi',{rate:.8,ex:true,laps:3,practice:3,forge:true,perks:true,armorForge:true,between:true,learn:true,lifeFromPort:true,measureFrom:1,measure:(s,opt,settle)=>{
 if([24,30].includes(opt.no))for(const ch of [2,3])for(const spot of Q.BEAT_QUEST_TRAIN_SPOTS[ch]){const ls=Q.beatQuestTrainLevels(s.story,spot);for(const lv of [ls[0],ls.at(-1)].filter(Boolean)){let w=0,t=0,h=0,sh=0,f;for(let i=0;i<4;i++){const r=fight(structuredClone(s),{...opt,mode:'train',no:Math.min(10*ch,opt.no-1),spot,lv,seed:seedOf(0,lv,3,i),observe:b=>{f=b.foe}},settle);w+=r.win;t+=r.rounds;h+=r.hp;}console.log('隊',opt.no,spot.id,'Lv'+lv,f.name,'HP',f.hpMax,'atk',f.atk,'勝',w+'/4','R',(t/4).toFixed(1),'残',Math.round(h/4));}}
 if([20,22,25,28,30].includes(opt.no)&&0)0;
 return fight(s,opt,settle)}},0,30);
