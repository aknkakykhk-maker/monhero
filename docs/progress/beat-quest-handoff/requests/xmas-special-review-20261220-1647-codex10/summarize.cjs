const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||__dirname),dest=path.resolve(process.argv[3]||root);
fs.mkdirSync(dest,{recursive:true});
const summary={};
for (const W of [320,390,844]){
 const file=path.join(root,String(W),'whole.json');
 if(!fs.existsSync(file))continue;
 const q=JSON.parse(fs.readFileSync(file));
 const {reference,errors,issues,play,images,screens,exceptions,hidden,audio,cueErrors}=q;
 const byChapter=q.summary;
 assert.deepEqual(errors,[]);assert.equal(byChapter.length,14);
 const total=k=>byChapter.reduce((s,c)=>s+c[k],0);
 const guests=total('pagesWithGuests'),lines=total('rows'),unlock=total('hidden');
 const arts=[...new Set(byChapter.flatMap(c=>c.bgs))];
 const insert=arts.filter(x=>/^illust-/.test(x)).sort(), regular=arts.filter(x=>/^(g\d|memory)/.test(x)).sort();
 assert.equal(reference.total,4282);assert.equal(lines,4275);assert.equal(unlock,7);
 assert.equal(play.filter(i=>i.startsWith('revealed')).length,7);
 assert.equal(insert.length,12);assert.equal(regular.length,18);
 const optional=exceptions.filter(x=>x[0]===404&&/\/ichika\/ep\d+-r\d+\.webp$/.test(x[1]));
 const missing=[...new Set(optional.map(x=>x[1].split('/').pop()))];
 const badHttp=exceptions.filter(x=>!optional.includes(x));
 assert.deepEqual(badHttp,[]);
 assert.ok(insert.every(x=>images['images/xmas-special-2026/ichika/'+x]===200));
 const offscreen=screens.filter(s=>/^ep/.test(s.name)&&s.buttons.some(b=>!b.hit||b.off));
 const cues=audio?.filter(x=>x.n>0),cover=audio?.filter(x=>x.n<=0);
 let sound;
 if(cues){
   assert.equal(cues.length,136);assert.equal(cover.length,15);
   sound={cues:cues.length,cover:cover.length,music:cues.filter(e=>e.track).length,ambientOnly:cues.filter(e=>!e.track&&e.room!=='none').length,silent:cues.filter(e=>!e.track&&e.room==='none').length,issues:cueErrors,transition:cues.map(({n,i,track,room,key,ambient,active,peak,amb,ms})=>[n,i,track,room,key,ambient,active,peak,amb,ms])};
 }
 summary[W]={engine:q.engine||'Chromium',version:q.version||'156',width:W,height:q.H,lines,unlock,guests,
   maxLines:Math.max(...byChapter.map(c=>c.maxLines)),minStage:Math.min(...byChapter.map(c=>c.minStage)),minGap:Math.min(...byChapter.map(c=>c.minGap)),unavailableButtons:offscreen.map(s=>s.name),issues,regular,insert,optional:{missing,failures:optional.length},badHttp,play,
   enter:screens.find(s=>s.name==='01-entry')?.bgm,cover:screens.find(s=>s.name==='02-cover')?.bgm,exit:screens.find(s=>s.name==='end-event')?.bgm,
   sound,byChapter:byChapter.map(c=>({n:c.n,title:c.title,rows:c.rows,hidden:c.hidden,pagesWithGuests:c.pagesWithGuests,maxLines:c.maxLines,minStage:c.minStage,issues:c.issues,resume:c.resume}))};
 console.log(W,lines,unlock,guests,'HTTP',missing.length,'layout',issues?.length,'buttons',offscreen.length,'cues',cues?.length,cueErrors?.length,'ambient and music',sound?.ambientOnly,sound?.music,sound?.silent);
}
fs.writeFileSync(path.join(dest,'review.json'),JSON.stringify(summary,null,1)+'\n');
