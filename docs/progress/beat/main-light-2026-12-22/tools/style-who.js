// ふつうの時計で演奏中、見た目の計算(UpdateLayoutTree)の部品の数・時間と、無効にした理由(部品ごと)を数える: node style-who.js <song> <diff> <view> <root> [秒]
const S=require('../../../../../tools/mode/lib/rhythm-play-session'),{denseStart}=require('../../../../../tools/mode/rhythm-main-profile');const [song,diff,view,root,sec]=process.argv.slice(2);
(async()=>{const from=denseStart(song,diff);const p=await S.openPlay({song,diff,view,from,lead:700,raster:false,root});
 try{const c=p.cdp||await p.context.newCDPSession(p.page);await p.page.waitForTimeout(3000);const ev=[];c.on('Tracing.dataCollected',e=>ev.push(...e.value));
 await p.page.evaluate(()=>{window.__fc=0;const f=()=>{window.__fc++;requestAnimationFrame(f);};requestAnimationFrame(f);});
 await c.send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{includedCategories:['devtools.timeline','disabled-by-default-devtools.timeline.invalidationTracking','disabled-by-default-devtools.timeline']}});await p.page.waitForTimeout((+sec||8)*1000);const n=await p.page.evaluate(()=>window.__fc);
 const done=new Promise(r=>c.once('Tracing.tracingComplete',r));await c.send('Tracing.end');await done;
 const main=ev.filter(e=>e.name==='UpdateLayoutTree'&&e.dur!==undefined);const el=main.map(e=>[e.dur/1000,e.args?.elementCount||e.args?.beginData?.elementCount||0]);const tot=el.reduce((a,b)=>a+b[0],0),cnt=el.reduce((a,b)=>a+b[1],0);
 console.log(`${song} ${diff} ${view}: ${n}コマ・見た目の計算 ${el.length}回 ${(tot/n).toFixed(3)}ms/コマ・部品 ${(cnt/n).toFixed(1)}個/コマ`);
 const bins={};for(const [d,k] of el){const b=k<5?'〜4':k<10?'5〜9':k<20?'10〜19':k<50?'20〜49':k<100?'50〜99':k<200?'100〜199':'200〜';bins[b]=bins[b]||[0,0,0];bins[b][0]++;bins[b][1]+=d;bins[b][2]+=k;}for(const [b,v] of Object.entries(bins))console.log('  部品',b,':',v[0],'回',(v[1]/v[0]).toFixed(2)+'ms/回','平均',(v[2]/v[0]).toFixed(0)+'個','合計',(v[1]/n).toFixed(3)+'ms/コマ');
 const by={};for(const e of ev){if(!/InvalidationTracking/.test(e.name))continue;const d=e.args?.data||{};const st=(d.stackTrace||[])[0];const k=[e.name.replace('InvalidationTracking',''),d.nodeName,d.reason||'',d.extraData||'',d.changedAttribute||d.changedClass||d.changedId||d.changedPseudo||'',st?st.functionName+':'+st.lineNumber:''].join(' | ');by[k]=(by[k]||0)+1;}
 for(const [k,v] of Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,40))console.log('  '+(v/n).toFixed(2)+'/コマ  '+k.slice(0,260));
 }finally{await p.browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
