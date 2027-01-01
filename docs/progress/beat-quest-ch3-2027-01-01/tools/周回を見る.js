process.chdir('/home/user/monhero');
const {Q,fight,seedOf}=require('/home/user/monhero/tools/mode/beat-quest-port-run'),{journey}=require('/home/user/monhero/tools/mode/beat-quest-port-journey');
for(const pick of ['Mocchi','Ham'])journey(pick,{rate:.8,ex:true,laps:3,practice:3,forge:true,perks:true,armorForge:true,between:true,learn:true,lifeFromPort:true,measureFrom:1,measure:(s,opt,settle)=>{
 if(opt.no>17){const no=opt.no-1;for(const auto of [false,true]){let w=0,t=0,h=0,n=6,f,turns=0;for(let i=0;i<n;i++){const r=fight(structuredClone(s),{...opt,mode:'lap',auto,no,seed:seedOf(0,no,5,i),observe:b=>{f=b.foe}},settle);w+=r.win;t+=r.rounds;h+=r.hp;turns+=r.turns}console.log(pick,'周回',no,auto?'オート':'手動',f.name,'HP',f.hpMax,'atk',f.atk,'勝',w+'/'+n,'R',(t/n).toFixed(1),'残',Math.round(h/n),'手',Math.round(turns/n));}}
 return fight(s,opt,settle)}},0,30);
