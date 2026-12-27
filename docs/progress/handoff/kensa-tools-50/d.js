// 画面をあちこち乱暴に押す。持ち物の書き込みで、券が2枚以上減る・消える・数でなくなる物だけを拾う。FULL=1 は途中で端末の保存をいっぱいにする
const L=require('./lib');const N=Number(process.argv[2]),SEED=Number(process.argv[3]),MS=Number(process.env.MS||42000);let s=SEED;const R=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;
(async()=>{const o=await L.start();const now=Date.now(),day=new Date(now+5*3600e3).toISOString().slice(0,10);
 const g=(id,rewards)=>({id,title:'ためし',source:'campaign',createdAt:new Date(now).toISOString(),expiresAt:new Date(now+9e8).toISOString(),claimedAt:null,rewards});
 await L.seed(o.ctx,N,{mh_rhythm_buddy_v1:{day,used:99,mons:{},calls:[]},mh_gifts:[g('t1',[{type:'gameItem',itemId:'session_ticket',amount:10}]),g('t2',[{type:'diamond',amount:5000},{type:'rainbowPsyche',amount:9}]),g('t3',[{type:'gameItem',itemId:'hero_proof_shard',amount:5}])]});
 const p=await o.ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,150)));p.on('dialog',d=>d.accept().catch(()=>{}));
 let writes=0,bad=[],seen=new Set(),clicks=0;const pull=async()=>{const w=await p.evaluate(()=>window.__w?window.__w.splice(0):[]).catch(()=>[]);for(const x of w){writes++;Object.keys(x.d).forEach(k=>seen.add(k));const c=x.d.session_ticket;if(c&&!(Number.isInteger(c[1])&&c[1]>=c[0]-1))bad.push(x);if(Object.values(x.d).some(v=>v[1]===undefined))bad.push(x);}};
 await L.home(p,o.url);const T=Date.now(),screens=new Set();let filled=false;
 while(Date.now()-T<MS){
  if(process.env.FULL&&!filled&&Date.now()-T>4000){filled=true;console.log('いっぱいにした',await p.evaluate(()=>{let z=1<<20,i=0;while(z>=1){try{Storage.prototype.setItem.call(sessionStorage,'a','a');localStorage.setItem('zz_'+i,'x'.repeat(z));i++;}catch(e){z=Math.floor(z/2);}}return i;}));}
  const r=R(),r2=R();const t=await p.evaluate(([r,r2])=>{const vis=b=>{const q=b.getBoundingClientRect();if(q.width<8||q.height<8||q.bottom<0||q.top>innerHeight)return false;const e=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,q.x+q.width/2)),Math.min(innerHeight-1,Math.max(0,q.y+q.height/2)));return e&&(b===e||b.contains(e));};
   const bs=[...document.querySelectorAll('button:not([disabled]),[role=button]')].filter(vis).filter(b=>!/再読み込み|更新する|復元|ログアウト|データを消|タイトルへ/.test(b.innerText));if(!bs.length)return '';
   const pick=r2<.45?bs.filter(b=>/受け取|使う|交換|購入|買|呼|贈|確定|決定|はい|OK|最大|MAX|全部|まとめて|実行|送/.test(b.innerText)):bs;const l=pick.length?pick:bs;const b=l[Math.floor(r*l.length)];const n=(b.innerText||b.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,24);b.click();return n;},[r,r2]).catch(()=>'!');
  clicks++;screens.add(t);if(clicks%8===0)await pull();if(clicks%60===0){await p.setViewportSize([{width:360,height:882},{width:884,height:1104}][(clicks/60)%2|0]);}
  if(clicks%70===0){const ok=await p.evaluate(()=>!!document.querySelector('button[data-home-fac="rhythm"]')).catch(()=>false);if(!ok){await pull();await p.goto('about:blank');await L.home(p,o.url).catch(()=>{});}}
  await p.waitForTimeout(70);}
 await pull();const end=await L.items(p).catch(()=>null);
 console.log(`${N} 種${SEED}${process.env.FULL?' いっぱい':''} | 押した ${clicks}・別の字 ${screens.size} | 持ち物の書き込み ${writes} 動いた物 ${[...seen].join(',')} | 終わりの券 ${end&&end.session_ticket} 種類 ${end&&Object.keys(end).length} | おかしい減り ${bad.length}`,JSON.stringify(bad.slice(0,3)));
 console.log('エラー',JSON.stringify([...new Set(errs)].slice(0,3)));await o.close();})().catch(e=>{console.log('NG',N,SEED,String(e).slice(0,400));process.exit(1);});
