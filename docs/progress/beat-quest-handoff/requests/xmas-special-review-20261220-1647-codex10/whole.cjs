const assert=require('node:assert/strict');
module.exports=async({p,fs,path,W,H,book,out,log,write,shot,wait,tap,button,bookmark,cover,check,current})=>{
 const audio=process.env.CHECK_SCORE?await require('./sound.cjs')({p,log}):null;
 const key=(n,i)=>'ep'+String(n).padStart(2,'0')+'-'+String(i).padStart(3,'0');
 const entryCheck=async n=>{
   const before=await bookmark();
   await tap('.mh-flower header button');await wait('[data-xmas-special-entry]');
   await p.waitForFunction(()=>!document.querySelector('[data-xmas-special-entry]').innerText.includes('しおりを確認中'));
   await shot('direct-event-'+n,980);
   const view=await p.evaluate(()=>{const e=document.querySelector('[data-xmas-special-entry]');return {t:e.innerText,newPart:e.querySelector('.mh-fl-new')?.getAttribute('aria-label')||null,bgm:Audio_.currentBgmKey()}});
   (log.entryChecks||=[]).push({n,before,...view});console.log('after',n,view.t.replace(/\s+/g,' '),view.newPart);
   await tap('[data-xmas-special-entry]');await wait('.fl-go');
   assert.deepEqual(before,await bookmark());
 };
 const issues=log.issues=[],skipped=log.hidden=[],source=log.reference={total:0},modes=log.modes={};
 const listed=(chapter,last,thoughts)=>book[chapter][1].map(([body,who,scene],index)=>({body,who,scene,index})).filter(({who})=>chapter===13||!who.includes('心の声')||(thoughts&&(!who.endsWith('*')||last===13)));
 const checkControl=async(ch,i)=>{
   await check(ch,i);const before=await bookmark();
   await button('絵を見る');await p.waitForSelector('.fl-paper',{state:'detached'});await wait('.fl-page[aria-label="文章に戻る"]');
   await shot(key(ch+1,i)+'-art');await tap('.fl-page');await check(ch,i);assert.deepEqual(await bookmark(),before);
 };
 const pageStats=async (rows)=>{
   return p.evaluate(async seq=>{
    const root=document.querySelector('.mh-flower');
    const find=x=>root?.querySelector(x),rect=el=>el.getBoundingClientRect(),flat=r=>[r.left,r.top,r.width,r.height].map(x=>Math.round(x*10)/10);
    const raf=()=>new Promise(r=>requestAnimationFrame(r));
    const stats=[],errors=[];
    for(const [pos,row] of seq.entries()){
      const paper=find('.fl-paper'),page=find('.fl-page'),header=find('header'),prev=find('.fl-prev'),name=find('.fl-paper b');
      if(!paper||paper.lastChild?.textContent!==row.body||(name?.innerText||'')!==row.who.replace('*','')){
        throw Error('row '+row.index+' '+(paper?.innerText||'<none>')+' wanted '+row.body);
      }
      const imgs=[...root.querySelectorAll('.fl-frame img,.fl-insert-sheet img')];
      if(imgs.some(im=>!im.complete))await Promise.all(imgs.filter(im=>!im.complete).map(im=>im.decode().catch(()=>{})));
      const imgKey=el=>el.src.split('/').pop().split('?')[0];
      const bad=imgs.filter(im=>im.complete&&!im.naturalWidth).map(imgKey);
      const inserted=find('.fl-insert-sheet img');
      const poster=find('.fl-frame>img');
      const sheet=rect(paper),view=rect(page),gap=sheet.top-(prev?rect(prev).bottom:rect(header).bottom),r=new Range();
      r.selectNodeContents(paper.lastChild);const t=r.getBoundingClientRect(),buttons=[...header.querySelectorAll('button')];
      const problem=[];
      const away=e=>{const a=rect(e);return !e.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2))};
      if(!page.contains(document.elementFromPoint(innerWidth/2,innerHeight/2)))problem.push('stage-center');
      if(!page.contains(document.elementFromPoint(sheet.left+sheet.width/2,sheet.top+sheet.height/2)))problem.push('text-center');
      if(buttons.some(away))problem.push('header');
      if(t.right>innerWidth+.5||t.left<-.5||t.top<0||t.bottom>innerHeight+.5||t.bottom>sheet.bottom+.5||t.right>sheet.right+.5)problem.push('text-cut');
      if(name&&rect(name).top<0)problem.push('name-cut');
      if(prev&&rect(prev).bottom>Math.min(sheet.top,name?rect(name).top:sheet.top)&&rect(prev).right>sheet.left)problem.push('prev-on-text');
      if(document.documentElement.scrollWidth>innerWidth+1)problem.push('horizontal');
      if(find('[role=alert]'))problem.push('save');
      if(bad.some(x=>!/^ep\d\d-r\d{4}\.webp/.test(x)))problem.push('image');
      const ct=find('.fl-guest-stage');
      if(ct&&(rect(ct).height<2||[...ct.querySelectorAll('.fl-seat')].some(e=>rect(e).height<1)))problem.push('missing-stage');
      if(problem.length)errors.push({i:row.index,problem,bad,box:flat(sheet),text:flat(t),prev:prev?flat(rect(prev)):null});
      stats.push({i:row.index,bodyBottom:Math.round(t.bottom),lines:r.getClientRects().length,boxHeight:Math.round(sheet.height),gap:Math.round(gap),bg:poster?imgKey(poster):'-',stage:ct?Math.round(rect(ct).height):null,insert:inserted?imgKey(inserted):'',bad});
      if(pos+1<seq.length){
       page.click();await Promise.resolve();
       let steps=0;
       while(paper.isConnected&&steps++<20)await raf();
       if(paper.isConnected)throw Error('no advance '+row.index);
       if(pos%5===4)await raf();
      }
    }
    return {stats,errors};
   },rows)
 };
 const advance=async()=>p.evaluate(async()=>{
   const prev=document.querySelector('.mh-flower .fl-paper');prev.closest('button').click();await Promise.resolve();
   let k=0;while(prev.isConnected&&k++<30)await new Promise(r=>requestAnimationFrame(r));
   if(prev.isConnected)throw Error('did not advance');
 });
 const scenario=process.env.REPLAY||'first';
 const end=+process.env.EPISODES||14;
 const seenCG=new Set();
 const targets={1:[17,26,140,167],2:[79,323],3:[20,103,280],4:[24,70,141,273],5:[39,111,362],6:[47,149,371],7:[203],8:[332],9:[210],10:[243],11:[247,273],12:[36,115,139],13:[78],14:[38,116,146]};
 const alt=scenario==='off';
 if(alt)await tap('.fl-choice-row button[aria-pressed=true]');
 for(let ch=0;ch<end;ch++){
  const n=ch+1,rows=listed(ch,ch,!alt),all=book[ch][1];
  const ids=rows.map(r=>r.index);source.total+=all.length;
  skipped.push({n,indices:all.map((_,i)=>i).filter(i=>!ids.includes(i))});
  const cues=audio?audio.cues(n):new Map();
  if(audio)await audio.cover(n);
  const go=await p.locator('.fl-chapter').innerText();
  assert.ok(go.includes(book[ch][0].split('「')[0]),go);
  const stamp=key(n,0);
  if(ch===13||ch===12||ch===6)await shot(stamp+'-cover');
  await tap('.fl-go');await wait('.fl-paper');await check(ch,ids[0]);await shot(stamp,Number(process.env.BGM_WAIT||1400));
  const saved=await bookmark();assert.deepEqual([saved.chapter,saved.last,saved.line,saved.thoughts],[ch,ch,ids[0],!alt]);
  const snapshots=new Set(process.env.FAST?[]:targets[n]);snapshots.add(ids.at(-1));
  const metrics=[],my=[];
  let pos=0;
  while(pos<rows.length){
    let stop=Math.min(rows.length,pos+45);
    for(let j=pos;j<stop;j++)if(snapshots.has(rows[j].index)||cues.has(rows[j].index)){stop=j+1;break}
    const part=rows.slice(pos,stop);
    const {stats,errors}=await pageStats(part);metrics.push(...stats);my.push(...errors);
    const entry=part.at(-1).index,final=stop===rows.length;
    if(cues.has(entry))await audio.sample(n,cues.get(entry));
    if(snapshots.has(entry))await shot(key(n,entry));
    if(!process.env.FAST&&([1,6,11,13,14].includes(n))&&entry===targets[n][0])await checkControl(ch,entry);
    if(final){
      const b=await bookmark();assert.equal(b.line,entry);
      await tap('.fl-page');await wait('.fl-go');
    }else await advance();
    pos=stop;
  }
  issues.push(...my.map(x=>({n,...x})));const done=await bookmark();
  assert.deepEqual([done.chapter,done.last,done.line,done.thoughts],[Math.min(ch+1,13),Math.min(ch+1,13),0,!alt]);
  if((ch===12&&W===390)||ch===13)await entryCheck(n);
  const uniq=[...new Set(metrics.map(r=>r.bg))];uniq.filter(x=>x.startsWith('illust-')).forEach(x=>seenCG.add(x));
  const stage=metrics.filter(x=>x.stage!==null);
  const summary={n,title:book[ch][0],rows:metrics.length,hidden:all.length-rows.length,scenes:new Set(rows.map(r=>r.scene)).size,pagesWithGuests:stage.length,minStage:stage.length?Math.min(...stage.map(x=>x.stage)):null,bgs:uniq,missingOption:metrics.filter(x=>x.insert&&x.bad.includes(x.insert)).length,issues:my.length,minGap:Math.min(...metrics.map(x=>x.gap)),maxBody:Math.max(...metrics.map(x=>x.bodyBottom)),maxLines:Math.max(...metrics.map(x=>x.lines)),artwork:seenCG.size,resume:done};
  log.summary.push(summary);write();console.log('walk',n,summary.rows,summary.issues,summary.missingOption,summary.minGap,summary.maxLines,'CG',seenCG.size);
 }
 if(end===14){
  if(audio)await audio.cover(15);
  await shot('end-cover');await button('お話を選ぶ');await shot('end-index');const ix=p.locator('.mh-flower .mhg-plate');
  assert.equal(await ix.count(),14);await ix.last().scrollIntoViewIfNeeded();await shot('end-index-last');await ix.first().tap({timeout:15000});await check(0,0);
  if(!alt){
    for(const h of skipped.filter(x=>x.indices.length)){
      const ch=h.n-1;if(ch!==0){await cover();await button('お話を選ぶ');await ix.nth(ch).tap({timeout:13000});await check(ch,0)}
      const rows=listed(ch,13,true).filter(x=>x.index<=h.indices.at(-1));let pos=0;
      for(const t of h.indices){
       const j=rows.findIndex(x=>x.index===t);const {errors}=await pageStats(rows.slice(pos,j+1));issues.push(...errors.map(x=>({n:h.n,replay:true,...x})));await check(ch,t);
       await shot(key(h.n,t)+'-thought');log.play.push('revealed '+h.n+'/'+t);if(t!==h.indices.at(-1))await advance();pos=j+1;
      }
    }
  }
  await cover();await shot('end-replay');await tap('.mh-flower header button');await wait('[data-xmas-special-entry]');await shot('end-event',1200);
 }
 write();
};
