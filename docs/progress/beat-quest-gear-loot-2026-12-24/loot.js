// 落ちた武器・防具・アクセが混ざった時の、結果の画面2つ(クエストバトル・ラッシュ)を撮る。
//   先に MHROOT=<見るフォルダ> node docs/progress/beat-quest-farm-2-2026-12-24/tool/serve.js を裏で動かす → OUT=<置き場> MHROOT=<同じ> node loot.js 320 568
const [,,W,H]=process.argv,{open}=require('../beat-quest-farm-2-2026-12-24/tool/lib.js'),O=process.env.OUT+'/';
(async()=>{const{page}=await open('gear',+W,+H),w=ms=>page.waitForTimeout(ms),wide=+W>+H;
await page.evaluate(()=>{const q={from:'quest'};window.__got=[{uid:'w1',form:'hammer',rarity:'R',tier:1,plus:0,dup:0},{uid:'bqa-1',base:'heavy_shield',armorTier:2,rarity:'R',...q},{uid:'bqa-2',base:'kiki_ribbon_l',armorTier:3,rarity:'L',later:true,...q},{uid:'bqa-3',base:'drum_stick',armorTier:1,rarity:'U',melt:3,...q}];
const sum={down:4,exp:300,shared:75,fade:1,farmGot:window.__got,farmMats:{stone:4,skin:1},farmShard:11,farmTicket:1},st=BEAT_QUEST_STORE.get();window.__st={...st,battle:{over:'win',tier:2,foe:{kind:'boss',sp:'Golem',name:'ボス'},run:{lap:true,story:7,step:3,foes:[{},{},{},{}],sum}}};
window.__last={state:'done',run:{no:7,kills:['minion','minion','boss'],diff:'HARD'},song:{displayName:'ラミア'},difficulty:{id:'HARD'},bg:'images/beat-quest-map/ch1.webp',team:st.party.members,bossLook:'Golem',looks:['Pixie','Ham'],got:{got:window.__got,shard:11,mats:{stone:4},ticket:0,exp:300,common:75,fade:1,best:true}};});
const show=async(js,n)=>{await page.evaluate(`{let d=document.querySelector('#loot-root');if(d)d.remove();d=document.createElement('div');d.id='loot-root';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#1b140c';document.body.appendChild(d);ReactDOM.createRoot(d).render(${js})}`);await w(3500);
const ng=await page.evaluate(()=>[...document.querySelectorAll('#loot-root :is(li,.bqrr-d) :is(b,span,small)')].filter(x=>x.scrollWidth>x.clientWidth+1&&getComputedStyle(x).display!=='inline'||x.getBoundingClientRect().right>innerWidth+1).map(x=>x.textContent));console.log(n,W,ng.length?'はみ出し '+ng.join(' | '):'はみ出しなし');
await page.screenshot({path:`${O}${n}-${W}.jpg`,type:'jpeg',quality:86})};
await show(`React.createElement(BeatQuestLapResult,{st:window.__st,wide:${wide},onStory(){}})`,'lap');
await show(`React.createElement(BeatQuestRushResult,{last:window.__last,onAgain(){},onPick(){},onBack(){}})`,'rush');
await page.context().close();process.exit(0)})().catch(e=>{console.log('NG',W,String(e).slice(0,300));process.exit(1)});
