// 9本の土台+4つ目の枠に1本。空の枠との差。hpx=敵のライフ倍 atk=敵の攻撃倍
const S=require('./sim.js');const [,,part,parts,reps,rates,list,hpx='1.3',atk='1',ex='0']=process.argv;
const SPS=['Mocchi','Tiger','Suezo'],BASE=[['scythe','hammer','bell'],['katana','whip','fan'],['greatsword','axe','flute']];
const names=list.split(',').filter((_,i)=>i%Number(parts)===Number(part));
for(const nm of names){const out=[];for(const r of rates.split(',').map(Number)){const all=[];let use=0;for(const no of [6,8,10])for(const slot of [0,1,2]){const F=BASE.map((x,i)=>i===slot?[...x,nm]:[...x,'blank']);const st=S.start(no,S.team(SPS,10,F));st.foe.hp=st.foe.hpMax=Math.round(st.foe.hpMax*Number(hpx));for(const q of ['atk','pow','wise'])st.foe[q]=Math.round(st.foe[q]*Number(atk));S.reseed(no*100+slot*7+3);for(let i=0;i<Number(reps);i++){const b=S.best(st,r,80,Number(ex)?[0,1,2]:null);all.push({win:b.win,n:b.n,left:b.left});use+=(b.use[nm]||0);}}
 const w=all.filter(x=>x.win);out.push([r,+S.avg(w,x=>x.n).toFixed(2),+S.avg(w,x=>x.left).toFixed(3),+(w.length/all.length).toFixed(2),+(use/all.length).toFixed(2)]);}
 console.log(nm.padEnd(10),out.map(o=>`${o[0]*100}%: ${o[1]}番 残${Math.round(o[2]*100)} 勝${Math.round(o[3]*100)} 使${o[4]}`).join(' | '));}
