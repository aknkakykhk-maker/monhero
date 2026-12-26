const vm=require('vm'),{execSync}=require('child_process');
const sh=(r,f)=>execSync(`git show ${r}:${f}`,{cwd:'/home/user/monhero',maxBuffer:1e8,encoding:'utf8'});
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw a+b;return s.slice(i,j)};
const F='monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx';
const load=r=>({app:cut(sh(r,F),'const SCREEN_THEME_HALLOWEEN_UNTIL =','const homeArtIsWide ='),is:sh(r,F).split('\n').filter(l=>/^const homeArtIs(Wide|Square) /.test(l)).join('\n'),boot:cut(sh(r,'tools/site-source.html'),'  // 画面の形に合わせた絵(あるものだけ)','  // ホーム画面から開いた iPhone では')});
const A=load('4589b847'),B=load('8b954e9d');
const clock=n=>class extends Date{constructor(...a){a.length?super(...a):super(n)}static now(){return n}};
const app=(x,n)=>vm.runInNewContext(`${x.app}\n${x.is}\n;({titleArtSrc,homeArtSrc,titleArtShapeOf,resolveTitleArt,resolveHomeArt,homeArtIsWide,homeArtIsSquare,titleArtOptionsAt,homeArtOptionsAt,normalizeTitleArt,normalizeHomeArt})`,{Date:clock(n),RAID_XMAS_START_AT:'2026-11-28T10:00:00+09:00',RAID_XMAS_EVENT:{endAt:'2026-12-31T04:00:00+09:00'},HALLOWEEN_NIGHT_END_AT:'2026-11-01T04:00:00+09:00'});
const boot=(x,n,s,w,h)=>vm.runInNewContext(`(function(){${x.boot}\nreturn url+'|'+id})()`,{Date:clock(n),window:{innerWidth:w,innerHeight:h,localStorage:{getItem:()=>s===undefined?null:JSON.stringify(s)}}});
let n=0,bad=[];const at=t=>Date.parse(t+':00+09:00');
for(const t of['2026-12-27T04:00','2026-12-31T03:59','2026-12-31T04:00','2026-12-31T23:59','2027-01-08T04:00','2027-06-01T00:00']){const a=app(A,at(t)),b=app(B,at(t));
 if(t<'2027')for(const k of['titleArtOptionsAt','homeArtOptionsAt']){const f=o=>o[k]().map(x=>x.id).join();n++;if(f(a)!==f(b))bad.push([t,k,f(a),f(b)])}
 for(const s of[undefined,null,'auto','xmas','halloween','classic','zz',5])for(let w=280;w<=1600;w+=60)for(let h=280;h<=1400;h+=70){n+=2;
  const x=a.titleArtSrc(s,a.titleArtShapeOf(w,h)),y=b.titleArtSrc(s,b.titleArtShapeOf(w,h));if(x!==y)bad.push([t,s,w,h,x,y]);
  const p=boot(A,at(t),s,w,h),q=boot(B,at(t),s,w,h);if(p!==q)bad.push([t,s,w,h,p,q]);}
 for(const s of[undefined,'auto','xmas','halloween','classic','zz'])for(const sh of['portrait','square','wide',true,false,undefined]){n+=3;for(const k of['homeArtSrc','homeArtIsWide','homeArtIsSquare'])if(a[k](s,sh)!==b[k](s,sh))bad.push([t,k,s,sh,a[k](s,sh),b[k](s,sh)])}}
const o=app(A,at('2027-01-05T00:00'));console.log('前の版が newyear を読むと',o.normalizeTitleArt('newyear'),o.normalizeHomeArt('newyear'));
console.log('比べた',n,'ちがい',bad.length,JSON.stringify(bad.slice(0,5)));
