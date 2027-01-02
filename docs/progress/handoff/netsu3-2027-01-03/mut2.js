const pw=require('/home/user/monhero/tools/node_modules/playwright'),L=pw.chromium.launch.bind(pw.chromium),M=process.env.MUT;
const sub={A:['im.width > 2','im'],B:['!SURE_ART.inked(full)','false'],C:['!SURE_ART.inked(own || base)','false'],N:['何も変えない','']}[M];let hit=0;
pw.chromium.launch=async(o)=>{const b=await L(o),np=b.newPage.bind(b);b.newPage=async(...a)=>{const p=await np(...a);await p.route(/monster-hero\/.*\.js/,async(r)=>{const x=await r.fetch();let t=await x.text();const n=t.split(sub[0]).length-1;if(n){hit+=n;t=t.split(sub[0]).join(sub[1]);}await r.fulfill({response:x,body:t});});return p;};return b;};
process.on('exit',()=>console.log('壊した所',M,hit));
