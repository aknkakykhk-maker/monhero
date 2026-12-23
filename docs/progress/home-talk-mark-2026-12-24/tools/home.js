// node home.js <出力dir> [--rev X] [--tag x] : ホームの下のメニューの印
const fs=require('fs');let t=fs.readFileSync(__dirname+'/room.js','utf8');
const i=t.indexOf('let opened=false;'),j=t.indexOf("await c.close();console.log(z,(Date.now()");
t=t.slice(0,i)+`
const seed=t=>p.evaluate(t=>{const b=document.querySelector('[data-alf-badge]');if(b)b.textContent=t},t);
await p.locator('[data-alf-badge]').waitFor({timeout:9000}).catch(()=>console.log(z,'印なし'));
const FAC=await p.evaluate(()=>Object.entries(ASSISTANT_LIFE_SPOT_FAC).find(([k,v])=>v!=='life'&&v!=='card')[0]);for(const n of [1,3])for(const txt of ['🏘 10','知らせ10']){await p.evaluate(([n,L8,F])=>{const l=ASSISTANT_LIFE_STORE.state.life;ASSISTANT_LIFE_STORE.set({life:{...l,groups:[],solo:Object.fromEntries(L8.map((i,k)=>[i,{doing:'idle',place:k<n?'home':F}]))}})},[n,L8,FAC]);await seed(txt);await p.waitForTimeout(900);
const m=await p.evaluate(()=>{const f=e=>{const q=e.getBoundingClientRect();return[q.left,q.top,q.right,q.bottom].map(Math.round).join()};const L=document.querySelector('[data-home-fac="life"]');return{badge:[...document.querySelectorAll('[data-alf-badge]')].map(f),faces:[...document.querySelectorAll('[data-assistant-life-home-faces="life"]')].map(f),btn:f(L),lab:[...L.querySelectorAll('span,b')].filter(e=>/ライフ/.test(e.textContent)&&!e.children.length).map(f)}});console.log(z,n,txt,JSON.stringify(m));
await p.screenshot({path:OUT+'/'+z+'-home-'+n+(txt[0]==='知'?'-kotoba':'')+opt('--tag','')+'.png'})}
`+t.slice(j);
t=t.replace("a[1].split(',')","'mua:awake:15'.split(',')");
module.filename;const M=new (require('module'))(__filename);M.filename=__filename;M.paths=module.paths;M._compile(t,__filename);
