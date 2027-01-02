// 表の元の数(武器の能力・装備1つで増える総合力・いちばん強い装備)を出す。BQT_PLAN=B node -r ./plan-preload.js tables.js 出す先のフォルダ
const {J,member,F}=require('./lib');const fs=require('fs');
const B=require('./plans').B, forms=Object.keys(B.stat);
const out={solo:{},item:{},step:{},max:{}};
for(const [sp,lv] of [['Mocchi',5],['Tiger',5],['Suezo',12]])for(const f of forms)for(const r of 'NURL')for(const t of [1,2,4])for(const p of [0,3,5,8,10]){const m=member(sp,lv,[{form:f,rarity:r,tier:t,plus:p}]);const ts=Object.values(m.wt).filter(x=>x.power>0);out.solo[[sp,f,r,t,p]]=[F(m),ts.length?(20+.6*Math.max(m.pow,m.wise))*ts[0].power:0];}
for(const f of forms)out.step[f]=Array.from({length:11},(_,p)=>J.beatQuestArmStatOf({form:f,rarity:'N',tier:1,plus:p}));
out.cannonU=Array.from({length:11},(_,p)=>J.beatQuestArmStatOf({form:'cannon',rarity:'U',tier:1,plus:p}).atk);
out.pow={};for(const f of ['greatsword','cannon','bell'])out.pow[f]=Array.from({length:11},(_,p)=>{const m=member('Tiger',5,[{form:f,plus:p}]);const t=Object.values(m.wt)[0];return [t.power,t.name,t.say,F(m)]});
const ins={N:[],U:[{id:'atk',v:14}],R:[{id:'atk',v:18},{id:'hp',v:21}],L:[{id:'atk',v:21},{id:'hp',v:25},{id:'guard',v:13}]};
const W=[{form:'greatsword',plus:3},{form:'bell',plus:3}],b=F(member('Tiger',5,W));out.base=b;
for(const base of ['kiki','plain_sword','plain_charm','wood_shield','heavy_shield','leather_vest','traveler_scarf','combo_gauntlet'])for(const r of 'NURL')for(const t of [1,4,7,10,14])for(const p of [0,5,10])out.item[[base,r,t,p]]=F(member('Tiger',5,W,[{base:base==='kiki'?'kiki_ribbon_'+r.toLowerCase():base,rarity:r,tier:t,plus:p,insc:ins[r]}]))-b;
// 上限: 攻めのそろえ(伝説・刻印3つ・+10) 防具1 アクセ3
const top=(lv,t,p,wp)=>{const I=[{id:'atk',v:25},{id:'hp',v:30},{id:'guard',v:15}];const m=member('Tiger',lv,['greatsword','axe','gauntlet','flute'].map(form=>({form,rarity:'L',tier:t,plus:wp,dup:6})),['stone_pendant','kiki_ribbon_l','plain_sword','drum_stick'].map(x=>({base:x,rarity:'L',tier:t,plus:p,star:1,insc:I})));return {f:F(m),atk:m.fx.atk,hp:m.fx.hp,guard:m.fx.guardUp,pw:Math.max(m.pow,m.wise),life:m.hpMax}};
out.max={ch1:top(20,3,14,14),xiv10:top(40,14,10,10),xiv30:top(60,14,36,36)};
fs.writeFileSync(process.argv[2]+'/t3_'+(process.env.BQT_PLAN||'0')+'.json',JSON.stringify(out));console.log(process.env.BQT_PLAN,JSON.stringify(out.max),JSON.stringify(out.pow.cannon.map(x=>x[0])),JSON.stringify(out.pow.greatsword.map(x=>x[0])),out.pow.cannon[0][2],out.pow.bell[0][2]);
