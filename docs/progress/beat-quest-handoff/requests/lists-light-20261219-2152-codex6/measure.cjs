const {init,pw}=require('./h.cjs'),fs=require('fs'),crypto=require('crypto');
const v=process.argv[2], w=Number(process.argv[3]);
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 const {ctx,p,wait,txt,shot,until,tap,home,errors,missing}=await init(b,w,true);
 const rows=Array.from({length:50},(_,i)=>({breeder_id:'qa-'+i,user_name:'検査'+(i+1),level:80-i,icon:['Mocchi','illumine_icon','dreamy_disc_icon','kyubi_icon','orihime_disc_icon'][i%5]}));
 const rankRequests=[];
 await ctx.route(/\/rest\/v1\/(rankings|breeder_levels)\b/,r=>{
  const t=new URL(r.request().url());rankRequests.push([r.request().method(),t.pathname,t.searchParams.get('order'),t.searchParams.get('limit'),t.searchParams.get('offset')]);
  return r.fulfill({status:200,json:t.pathname.endsWith('breeder_levels')?rows.slice(Number(t.searchParams.get('offset'))):[]});
 });
 await ctx.addInitScript(()=>{
  window.__sounds=[];
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const x=this.buffer;
    if(x){const row=[x.sampleRate,x.numberOfChannels,x.length];let peak=0,total=0;
      for(let j=0;j<x.numberOfChannels;j++){const y=x.getChannelData(j);for(let k=0;k<Math.min(x.sampleRate,y.length);k++){peak=Math.max(peak,Math.abs(y[k]));total+=y[k]*y[k]}}
      window.__sounds.push([...row,peak,Math.sqrt(total/(Math.min(x.length,x.sampleRate)*x.numberOfChannels))]);}
    return start.apply(this,args)
  };
  window.__tracks=[];window.__gains=[];
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){if(!window.__tracks.includes(this))window.__tracks.push(this);return play.apply(this,args)};
  const g=AudioContext.prototype.createGain;
  AudioContext.prototype.createGain=function(...args){let x=g.apply(this,args);window.__gains.push(x);return x};
 });
 const result={version:b.version(),w,screens:{},rankRequests};
 const clickText=async s=>{await p.evaluate(s=>{const x=[...document.querySelectorAll('button')].find(b=>b.innerText.trim().startsWith(s));if(!x)throw Error(s);x.click()},s);await wait(400)};
 const capture=async(name,sel)=>{
  await p.waitForSelector(sel,{timeout:10000});await wait(450);
  const x=await p.evaluate(async sel=>{
   const el=document.querySelector(sel);
   await document.fonts.ready;
   await Promise.all([...el.querySelectorAll('img')].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode().catch(()=>{})));
   for(const a of document.getAnimations()) {a.pause();a.currentTime=3000}
   const media=window.__tracks.map(m=>[m.currentSrc.split('/').pop(),m.volume,m.muted,!m.paused]).filter(m=>m.at(-1));
   return {text:el.innerText,buttons:[...el.querySelectorAll('button')].map(b=>[b.textContent,b.disabled,b.getAttribute('aria-pressed'),b.getAttribute('aria-expanded')]),count:el.querySelectorAll('*').length,scroll:el.scrollHeight,media,gains:window.__gains.map(g=>g.gain.value).filter(g=>g>0),storage:Object.entries(localStorage).filter(([k])=>/mh_(help_new|changelog_seen|battle_fx|.*volume|.*mute)/.test(k)).sort(),builds:mhLazyNotesStats().builds};
  },sel);
  x.text=sha(x.text);x.buttons=sha(x.buttons);x.storage=sha(x.storage);
  result.screens[name]=x;
  console.log(name,x.count,x.builds,JSON.stringify(x.media),x.gains.slice(-5));
  await shot(name);
  await p.evaluate(()=>{for(const a of document.getAnimations())if(a.playState==='paused')a.play()});
 };
 const measure=async (id,sel,find)=>{
  result[id]=await p.evaluate(async([s,t])=>{
   const before=mhLazyNotesStats(),start=performance.now();document.querySelector(s).click();
   for(let i=0;i<250;i++){await new Promise(requestAnimationFrame);if(document.querySelector(t)){const z=document.querySelector(t).offsetHeight;return {ms:performance.now()-start,builds:mhLazyNotesStats().builds-before.builds}}}throw Error(t)
  },[sel,find]);console.log(id,result[id])
 };
 try{
 await p.clock.setFixedTime(new Date('2026-12-19T12:45:00.000Z'));
 await home();await wait(1100);
 for(let i=0;i<24;i++){
 const more=await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/^(次へ|閉じる|確認|あとで|分かった！|OK|わかった！|受け取る|とじる|あとで読む)$/.test(b.textContent.trim()));if(x){x.click();return true}});
 if(!more)break;await wait(520)}
 console.log('home',await txt());
 const menu=async()=>{if(await p.locator('[data-home-menu-btn]').count())await tap('[data-home-menu-btn]')};
 await menu();await tap('.mh-home-settings',700);
 await measure('settings','[data-open-battle-settings]','[data-battle-settings-page]');await capture('settings-top','[data-battle-settings-page]');
 await tap('[aria-label="設定へ戻る"]',500);await clickText('ヘルプ');await tap('[data-help-cat="rhythm"]');
 for(const [topic,name] of [['rhythm-demo-song','songs'],['rhythm-chart-design','levels']]){
  await measure(name,'[data-help-topic="'+topic+'"]','[data-help-topic-head]');
  await capture(name+'-top','[data-mh-help]');
  await p.evaluate(()=>{const e=document.querySelector('[data-mh-help] .mh-scroll');e.scrollTop=Math.floor(e.scrollHeight*.45)});
  await capture(name+'-mid','[data-mh-help]');
  await tap('[data-mh-help-back]');
 }
 await tap('[data-mh-help-back]');await tap('[data-mh-help-back]');await tap('[aria-label="HOMEへ戻る"]',900);
 await menu();await measure('history','.mh-home-update','[data-changelog-group]');await capture('history-top','[data-changelog-list]');
 await tap('[data-changelog-toggle]');await capture('history-detail','[data-changelog-list]');
 await tap('.mh-dialog-close[data-mh-back]',850);await menu();await tap('.mh-home-update',450);await capture('history-seen','[data-changelog-list]');
 await tap('.mh-dialog-close[data-mh-back]',900);await tap('[data-home-fac="battle"]',800);
 if(await p.locator('[data-battle-select-hint-close]').count())await tap('[data-battle-select-hint-close]');
 await measure('rank','[data-battle-system-ranking]','[data-ranking-kind="breeder"]');await capture('rank-top','[data-battle-system-rank]');
 result.ranks=await p.locator('[data-ranking-kind="breeder"]').count();
 await p.evaluate(()=>{const e=document.querySelector('[data-ranking-kind="breeder"]').parentNode;e.scrollTop=e.scrollHeight});await capture('rank-end','[data-battle-system-rank]');
 console.log('done',result.ranks,rankRequests);
 result.sounds=await p.evaluate(()=>window.__sounds);result.stats=await p.evaluate(()=>{
 const sets=[changelogRowsOfTab('update'),changelogRowsOfTab('issue')];
 const entries=sets.flatMap(s=>s.flatMap(r=>r.entries));
 const charts=rhythmDemoSongs(RHYTHM_SONGS).flatMap(s=>RHYTHM_SELECTABLE_DIFFICULTY_IDS.map(i=>s.difficulties[i])).filter(Boolean);
 return {fx:BATTLE_FX_SETTING_ITEMS.length,rowCounts:sets.map(s=>[s.length,s.reduce((n,r)=>n+r.entries.length,0)]),charts:charts.length,
 diff:charts.filter(c=>rhythmChartHasNotes(c)!==!!(c.notes&&c.notes.length>0)).length,links:document.querySelectorAll('[data-ranking-kind="breeder"] img').length}
 });
 result.table={};
 for(const id of ['rhythmDemoSongList','rhythmDifficultySpread']){
 const t=await p.evaluate(id=>{const times=[],counts=[];let body;
 for(let i=0;i<6;i++){
 const count=mhLazyNotesStats().builds,at=performance.now();body=helpDataRows(id);times.push(performance.now()-at);counts.push(mhLazyNotesStats().builds-count);
 }
 return {body,times,counts}},id);
 result.table[id]={hash:sha(t.body),n:t.body.length,times:t.times,counts:t.counts};
 }
 console.log(result.stats,result.table);
 }catch(e){console.error(e,await txt());await shot('fail');process.exitCode=1}finally{
 result.errors=errors;result.missing=[...missing];console.log(errors,result.missing.slice(0,6));
 fs.writeFileSync(process.env.OUT+'/'+w+'.json',JSON.stringify(result,null,2));await b.close()}
})()
