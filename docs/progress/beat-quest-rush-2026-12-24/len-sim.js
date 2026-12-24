const kills=(tot,f,u)=>{let k=0,l=tot;for(;;){const hp=f*(1+u*k)*((k+1)%6?1:2);if(l<hp)return k+l/hp;l-=hp;k++}};
let D=0;while(kills(D,.8,.18)<134/24.83)D+=.001; // 2分・演奏80%で与えるダメージ(手下1体の体力=1)
console.log('2分の総ダメージ',D.toFixed(2),'(60%は 0.75倍・95%は 1.19倍で見る)');
for(const [n,f,u] of [['今の表 .8/.18',.8,.18],['案 .45/.10',.45,.1],['案 .45/.05',.45,.05],['案 .5/.06',.5,.06]]){console.log(n);for(const s of [90,120,150,180,240]){const r=[.75,1,1.19].map(m=>{const k=kills(D*m*s/120,f,u);return `${k.toFixed(1)}体(${(k*3600/(s+25)).toFixed(0)}/時)`});console.log('  ',s+'秒',r.join(' | '))}}
