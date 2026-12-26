const {go,c1,lv}=require('./share.js');const {at,need2}=require('./std.js');const {base}=require('./life.js');
for(const st of [0,.25,.5])for(const [per,lap] of [[0,0],[1,0],[3,0]]){const a=go({per,lap,storyShare:st}),b=go({per,lap,storyShare:st,bank0:false});console.log('物語からも'+st,'修行'+per,'ためた分も使う',a.hit5,'使い切っていた',b.hit5,'  50話で',a.n50,'10話後',a.n60,'/',b.n60);}
// 主力3体に全部振った時の伸び(修行なし・1回・3回、第120話)
const tg=t=>t<=10?1:t>=20?.5:1-.05*(t-10);
for(const per of [0,1,3])for(const st of [0,.25,.5]){let A=0,S=0;const o=[];for(let n=1;n<=120;n++){if(n%20===0&&n>=20){const l=lv(A);o.push(n+':'+(at(n,l)/need2(n)).toFixed(2));}const g=base(n);A+=g+g*st/3;for(let k=0;k<per;k++){const L=lv(A),t=Math.max(1,Math.min(n+1,Math.round(L*1.05))),f=Math.max(.05,Math.min(1,1-.2*(L-t-2))),e=base(t)*tg(t)*f;A+=e;}}console.log('全部主力へ 修行'+per,'物語から'+st,o.join(' '));}
