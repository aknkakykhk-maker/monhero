// wins.js <写し> <tate|s320|syoko|rot> <写真の置き場> : モンヒロビートの窓(HELL の遊び方・報酬・並べ替え・買う・ジャケット)を開き、はみ出し・切れ・押せないボタンを測る
// 9本目の窓を、大きさと🔄で開いて、はみ出し・字の切れ・押せないボタンを測る。node wins.js <写し> <大きさ> <写真>
const [,,W,Z,OUT]=process.argv;process.chdir(W);process.env.CHECK_ROOT=W;process.env.SHOT_DSF='1';
const L=require(W+'/tools/ui/window-look-shoot.js'),pw=require(W+'/tools/node_modules/playwright');const {SCENES}=require(W+'/tools/ui/window-look-scenes.js');
const rot=Z==='rot';L.SIZES.rot=[390,844];L.SIZES.se=[667,375];
(async()=>{const s=await L.openPage(pw,Z),p=s.page;
 const at=SCENES.find(x=>x.id==='beat-hell').before;await at(s);if(rot){await p.evaluate(()=>RHYTHM_VIEW_ROTATION.set(90));await p.waitForTimeout(900);}
 const m=(q)=>p.evaluate(([q,rot])=>{const d=document.querySelector(q);if(!d)return {出ない:true};const o=[];const seen=[...d.querySelectorAll('button')].filter(b=>getComputedStyle(b).visibility!=='hidden'&&b.getClientRects().length);
   for(const b of seen){b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);const name=(b.getAttribute('aria-label')||b.innerText||'').trim().slice(0,14);if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)o.push(name+' 画面の外');if(!t||!(t===b||b.contains(t)||t.contains(b)))o.push(name+' 押せない('+(t&&(t.className||t.tagName)).toString().slice(0,30)+')');}
   for(const e of d.querySelectorAll('b,small,span,p,h2,h3,button')){if(!e.getClientRects().length||!e.innerText)continue;const cs=getComputedStyle(e);if(cs.display==='inline')continue;if(e.scrollWidth>e.clientWidth+2||(cs.overflowY==='hidden'&&e.scrollHeight>e.clientHeight+2))o.push('切れ「'+e.innerText.slice(0,14)+'」'+e.scrollWidth+'/'+e.clientWidth);}
   const bd=d.querySelector('.mh-msheet-bd');return {問題:[...new Set(o)].slice(0,6),送る:bd?bd.scrollHeight-bd.clientHeight:null,戻る:[...d.querySelectorAll('.mh-hell-gap')].map(b=>getComputedStyle(b).visibility+(b.disabled?'・押せない':''))[0]};},[q,rot]);
 const show=async(id,q)=>{await p.waitForTimeout(500);console.log(Z,id,JSON.stringify(await m(q)));await p.screenshot({path:`${OUT}/${id}-${Z}.png`});};
 const N=await p.evaluate(()=>{__S.rhythmHellGuide[1]({page:0});return 0;});await p.waitForTimeout(400);
 const pages=Number((await p.evaluate(()=>document.querySelector('[data-rhythm-hell-guide]').getAttribute('aria-label'))).split('/')[1]);
 for(let i=0;i<pages;i++){await p.evaluate(g=>__S.rhythmHellGuide[1]({page:g}),i);await show('hell'+(i+1)+'/'.replace('/','-')+pages,'[data-rhythm-hell-guide]');}
 // 進む・戻る・閉じる・幕を押しても閉じない
 await p.evaluate(()=>__S.rhythmHellGuide[1]({page:0}));await p.waitForTimeout(300);const lab=()=>p.evaluate(()=>document.querySelector('[data-rhythm-hell-guide]')?.getAttribute('aria-label')||'閉じた');const lg=[await lab()];
 const tap=q=>p.evaluate(q=>document.querySelector(q).click(),q);await tap('[data-rhythm-hell-guide]');await p.waitForTimeout(200);lg.push('幕:'+await lab());await tap('[data-rhythm-hell-guide-next]');await p.waitForTimeout(200);lg.push('次:'+await lab());await tap('[data-rhythm-hell-guide-prev]');await p.waitForTimeout(200);lg.push('戻:'+await lab());for(let i=0;i<pages;i++){await tap('[data-rhythm-hell-guide-next]');await p.waitForTimeout(150);}lg.push('最後:'+await lab());console.log(Z,'HELL の動き',lg.join(' → '));
 await p.evaluate(()=>__mount(()=>React.createElement(RhythmEventRewardModal,{prize:prizeKit(true),onClaim(){},claiming:false})));await show('prize','[data-rhythm-event-reward]');await p.evaluate(()=>__clear());
 for(const t of ['sort','lineage','filter']){await p.evaluate(t=>buddyKit(t),t);await show('buddy-'+t,'[data-rhythm-buddy-list-sheet]');await p.evaluate(()=>__clear());}
 await p.evaluate(()=>{const list=RHYTHM_SONGS.filter(s=>rhythmSongPrice(s.songId)>0);const q=list.slice().sort((a,b)=>(rhythmSongBundleSongs(b.songId).length-rhythmSongBundleSongs(a.songId).length)||rhythmSongFullName(b).length-rhythmSongFullName(a).length)[0];window.__q=q;__S.buyError[1]('ビートPが足りません');__S.buyAsk[1](q);});await show('buy','[data-rhythm-song-buy-modal]');
 const buy=[];const open=()=>p.evaluate(()=>!!document.querySelector('[data-rhythm-song-buy-modal]'));
 await p.evaluate(()=>__S.buyBusy[1](true));await p.waitForTimeout(250);await tap('[data-rhythm-song-buy-modal]');await p.waitForTimeout(150);buy.push('途中に幕→'+(await open()?'開いたまま':'閉じた'));buy.push('途中のボタン '+await p.evaluate(()=>[...document.querySelectorAll('[data-rhythm-song-buy-modal] button')].map(b=>b.innerText+(b.disabled?'(押せない)':'(押せる)')).join('・')));
 await p.evaluate(()=>window.history.back());await p.waitForTimeout(500);buy.push('途中に端末の戻る→'+(await open()?'開いたまま':'閉じた'));
 await p.evaluate(()=>__S.buyBusy[1](false));await p.waitForTimeout(250);if(await open()){await tap('[data-rhythm-song-buy-modal]');await p.waitForTimeout(200);buy.push('ふだん幕→'+(await open()?'開いたまま':'閉じた'));}console.log(Z,'買う窓',buy.join(' / '));
 await p.evaluate(()=>{__S.buyAsk[1](null);__S.buyError[1]('');__S.artZoom[1](true);});await show('art','[data-rhythm-song-art-modal]');
 console.log(Z,'エラー',s.errs.slice(0,2));await s.close();})().catch(e=>{console.error(Z,String(e).slice(0,500));process.exit(1);});
