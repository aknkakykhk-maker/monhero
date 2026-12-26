// 経験値だけの早い計算。要る経験値の倍率の表を、成績60%・目安の周回で Lv = 話の番号 になるように決める
const G=require('./grow.js');const {base,Q,curve,STD}=G;
const run=(C,{rate=.6,m=1,k='mid',l1=0,train=0,eps=121,story=1})=>{let x=0,fr=0;const o={};const tg=t=>t<=10?1:t>=20?.5:1-.05*(t-10);
 for(let n=1;n<=eps;n++){o[n]=C.lv(x);x+=base(n)*Math.max(.6,rate)/.8*story;fr+=train;while(fr>=1-1e-9){fr--;if(n>=2){const l=C.lv(x),t=Math.max(1,n);x+=base(t)*tg(t)*Math.max(.05,Math.min(1,1-.2*(l-t-2)))*Math.max(.6,rate)/.8;}}
  const N=n<=10?l1:STD[k](n)*m;let st=0;for(let q=0;q<Math.ceil(N-1e-9);q++){const w=Math.min(1,N-q);for(const kind of [1,1,1,10]){st++;const mul=1+Math.min(.5,(st-1)*.1),l=C.lv(x);x+=w*base(n)*.25*kind/13*Math.max(.6,rate)/.8*mul*Math.max(.05,Math.min(1,1-.2*(l-n-2)));}}}return o;};
const mk=(T)=>{const f=l=>{if(l<=10)return base(l);const i=Math.min(T.length-2,Math.floor((l-10)/10)),t=Math.min(1,(l-10-i*10)/10);return Math.round(base(l)*(T[i]+(T[i+1]-T[i])*t));};return curve(f);};
module.exports={run,mk};
if(require.main===module){
 let T=[1,1.2,1.4,1.7,2,2.1,2.1,2.1,2.3,3,3.2,3.2,3.2];
 for(let it=0;it<400;it++){const C=mk(T),o=run(C,{});for(let i=1;i<=11;i++){const n=(i+1)*10+1,e=o[n]-n;/* 表の i 番 = Lv 10+10i */T[i]=Math.max(1,T[i]*(1+.004*e));}T[12]=T[11];for(let i=1;i<12;i++)T[i]=.9*T[i]+.05*(T[i-1]+T[i+1]);}
 console.log(T.map(v=>v.toFixed(2)).join(' '));
 const show=(T,nm)=>{const C=mk(T);for(const [l,p] of [['60目安',{}],['60下',{k:'lo'}],['60上',{k:'hi'}],['60 0周',{m:0}],['60半分',{m:.5}],['60 2倍',{m:2}],['80目安',{rate:.8}],['95目安',{rate:.95}],['95 0周',{rate:.95,m:0}],['80 0周',{rate:.8,m:0}],['60 1章1周',{l1:1}]]){const o=run(C,p);console.log(nm,l.padEnd(9),[11,16,21,26,31,41,51,61,71,81,91,101,111,121].map(n=>n+':'+o[n]).join(' '));}};
 show(T,'fit');
 const now=l=>Q.beatQuestExpToNext(l)/base(l);console.log('今の本体の倍率',[10,15,20,30,40,60,80,100,120].map(l=>l+':'+now(l).toFixed(2)).join(' '));
}
