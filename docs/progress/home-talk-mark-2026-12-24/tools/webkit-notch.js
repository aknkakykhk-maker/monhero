const {serve}=require('./site'),{openGame}=require('./wk-game');const O=process.argv[2],side=process.argv[3];
(async()=>{const s=await serve({dir:'/home/user/monhero',insets:{top:0,bottom:21,left:side==='L'?47:0,right:side==='R'?47:0}});const g=await openGame({base:s.base,w:844,h:390,assistant:'mua'});
try{for(let i=0;i<3;i++){await g.closeAll();await g.press('^スキップ$');await g.sleep(900)}
for(let i=0;i<14;i++){if(await g.ev(()=>/アカウント連携のおすすめ/.test(document.body.innerText))){await g.press('^あとで');await g.sleep(900);break}await g.sleep(500)}
await g.ev(()=>{const t=assistantPeerTalkList().find(t=>t.special&&/最初に会ったころ/.test(t.lines[0].t))||assistantPeerTalkList().find(t=>t.special&&t.pair.includes('kiki')&&t.pair.includes('mua'));window.__t=t;assistantPeerHomeWaitSave([{talk:t,special:false,reaction:false}])});
await g.sleep(1500);await g.shot(`${O}/${side}-1.png`);await g.tap('[data-home-talk-sign]');await g.sleep(900);await g.shot(`${O}/${side}-2.png`);
await g.tap('[data-assistant-peer-close]');await g.ev(()=>HOME_ASSISTANT_COMMENT_STORE.setOn(true));await g.sleep(4000);await g.shot(`${O}/${side}-3.png`);
console.log(side,'窓が重なる',await g.ev(()=>/アカウント連携のおすすめ/.test(document.body.innerText)),await g.ev(()=>{const r=document.querySelector('.mh-talk').getBoundingClientRect();return JSON.stringify([r.left,r.right,innerWidth])}));
}catch(e){console.log(side,String(e.message).slice(0,300))}finally{await g.close();s.close()}})();
