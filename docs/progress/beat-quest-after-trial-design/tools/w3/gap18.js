const {Q}=require('./load.js');const C=Q.BEAT_QUEST_ARM_CAN,SP=Object.keys(C);
const N=['ラブキュ','ミステリ','グラビ','アイス','ピーチ','絶拳','シャイニ','モノクロ','クラウン','エターナ','キラー','ナイト','アブソ','羅刹','紅華','ブラッディ','ライト'];
const F=[['spear'],['axe'],['spear'],['fan','dagger'],['staff'],['gauntlet'],['bow'],['staff'],['axe'],['tome'],['scythe'],['sword'],['staff'],['katana'],['katana'],['sword'],['greatsword']];
const CH0=[2,2,3,4,4,5,5,6,6,7,7,8,9,10,10,11,12];
const ev=(ch)=>{let mx=0,sum=0,w=[];for(const s of SP){const l=[...new Set(ch.filter((c,k)=>F[k].some(x=>C[s].includes(x))))].sort((a,b)=>a-b);let g=0,p=1;for(const c of [...l,13]){g=Math.max(g,c-p-1);p=c;}if(g>mx)mx=g;sum+=g;if(g>=3)w.push(s+':'+l.join(','));}let same=0;for(let i=0;i<17;i++)for(let j=i+1;j<17;j++)if(ch[i]===ch[j]&&F[i][0]===F[j][0])same++;const mv=ch.reduce((a,c,i)=>a+Math.abs(c-CH0[i]),0);return {mx,av:sum/SP.length,same,mv,w,v:mx*10+sum/SP.length*4+same*8+mv*.35};};
let best=ev(CH0),bc=CH0.slice();console.log('もと',best.mx,best.av.toFixed(2),best.w.length);
let z=3;const r=()=>{z=(z*1664525+1013904223)>>>0;return z/4294967296;};
for(let t=0;t<40;t++){let c=CH0.slice(),e=ev(c);for(let k=0;k<1500;k++){const d=c.slice();for(let q=0;q<1+(k%3);q++){const i=Math.floor(r()*16),j=Math.floor(r()*16);[d[i],d[j]]=[d[j],d[i]];}const x=ev(d);if(x.v<=e.v){c=d;e=x;}}if(e.v<best.v){best=e;bc=c;}}
console.log(best.mx,best.av.toFixed(2),'動かした章の合計',best.mv,'3章以上あく',best.w.join(' '));for(let c=2;c<=12;c++)console.log(c,N.filter((_,i)=>bc[i]===c).map((n,_)=>n+(CH0[N.indexOf(n)]!==c?'(もと'+CH0[N.indexOf(n)]+')':'')).join(' '));
