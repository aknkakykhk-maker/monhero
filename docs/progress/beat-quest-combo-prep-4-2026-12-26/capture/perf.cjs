#!/usr/bin/env node
// リポジトリの先頭から node docs/progress/beat-quest-combo-prep-4-2026-12-26/capture/perf.cjs d25
// 比較用の /tmp/bq16/d08.jsx が必要。結果は /tmp/bq16/perf-d25/ に保存する。
// --check は読み込みと構文の検査だけ。--quick は測る時刻を間引く。
// Assets are fulfilled in Playwright from local files. No server, network or persistent browser data.
const fs=require('fs'), path=require('path'), vm=require('vm'), {createHash}=require('crypto');
const base=path.resolve(__dirname,'../../../..');
const {chromium}=require(path.join(base,'tools/node_modules/playwright'));
const root=path.join(base,'monster-hero'),src=root+'/src/parts/',args=process.argv.slice(2),target=args[0],quick=args.includes('--quick');
const start=Date.now(), log=(...m)=>console.log(((Date.now()-start)/1000).toFixed(1)+'s',...m);
if(!['d25','d52','d45','d59','d53'].includes(target))throw Error('Pass d25 d52 d45 d59 or d53, one per invocation');
const ids=['d08',target], out='/tmp/bq16/perf-'+target+(quick?'-quick':'');
const sceneOf=id=>'39-beat-quest-combo-s-'+id+'.jsx';
const snapshots=new Map();
const read=f=>{
 const filename=f===sceneOf('d08')?'/tmp/bq16/d08.jsx':src+f;
 if(!snapshots.has(filename))snapshots.set(filename,fs.readFileSync(filename,'utf8'));
 return snapshots.get(filename);
};
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
const ref=read(sceneOf('d08'));
// Git blob of monster-hero/src/parts/39-beat-quest-combo-s-d08.jsx at 11538fc8.
if(createHash('sha1').update('blob '+Buffer.byteLength(ref)+'\0'+ref).digest('hex')!=='51385cfb3db9f45e196f55b78c23c69a86421ddb')throw Error('Unexpected d08 benchmark reference');
const before=(f,t)=>{const s=read(f); if(!s.includes(t))throw Error(t);return s.slice(0,s.indexOf(t))};
const files=JSON.parse(read('parts.json')).parts.map(x=>x.file).filter(f=>/^39-beat-quest-(power-sheets|tiger-side|maru|combo-(?!lines))/.test(f));
for(const id of ids)if(files.filter(f=>f===sceneOf(id)).length!==1)throw Error('Expected exactly one '+sceneOf(id));
const dye = read('15-dye-and-art.jsx');
const section = (start,stop) => {
  const a = dye.indexOf('const '+start+' ='), b = dye.indexOf('const '+stop+' =',a);
  if (a<0||b<a) throw Error('No art section '+start);
  return dye.slice(a,b);
};
const source=[
  ...['images/images-ally.js','lineages.js','ally-monsters.js'].map(f=>fs.readFileSync(root+'/data/'+f,'utf8')),
  section('MONSTER_ART_SCALE_MAX_W','monsterArtScaleSources'),
  section('_drawContain','monsterArtBakeSpill'),
  section('bakeDyedMonsterCanvas','_bakeDyedMonsterCanvasRaw'),
  "const beatQuestElOf=()=>'fire', BEAT_QUEST_SE={master:0}, beatQuestSeFile=x=>x;",
  "Object.defineProperty(CanvasRenderingContext2D.prototype,'filter',{get(){return 'none'},set(){}});",
  read('24-canvas-blur.jsx'),read('24-battle-fx-boost-sheets.jsx'),
  before('39-beat-quest-ex-show.jsx','// 場面。log は'),
  before('39-beat-quest-combo.jsx','// ── 編み出した合体技と'),
  ...['56-monsuc-boutfx-gl.jsx','56-monsuc-boutfx-tex.jsx',...files,'39-beat-quest-combo-lines.jsx'].map(read),
  ...ids.map(id=>'if(BEAT_QUEST_COMBO_SCENES.'+id+'!==BEAT_QUEST_SCENE_'+id.toUpperCase()+')throw Error("Registry mismatch '+id+'");')
].join('\n');
new vm.Script(source,{filename:'perf-snapshot.js'});
log('source',digest(source),...files.filter(f=>/^39-beat-quest-combo-s-d(08|25|52|45|53|59)\./.test(f)).map(f=>f.slice(-7,-4)+'='+digest(read(f))));
async function main(){
 if(args.includes('--check'))return;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--disable-background-networking','--proxy-server=http://127.0.0.1:1','--disable-component-update','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND']});
 try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:844,height:390}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const assertNoErrors=()=>{if(errors.length)throw Error(errors.join('\n'))};
  // Offline interposition covers every URL. No requests are ever continued.
  const origin='https://bench.invalid';
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.origin!==origin)return r.abort();
    if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel="icon" href="data:,">'});
    if(u.pathname==='/perf.js')return r.fulfill({contentType:'application/javascript',body:source});
    if(!/^\/images\/[a-zA-Z0-9_.\/-]+$/.test(u.pathname)||u.pathname.includes('..'))return r.abort();
    const file=root+u.pathname;
    if(!fs.existsSync(file)){errors.push('Missing '+file);return r.abort()}
    return r.fulfill({path:file});
  });
  await page.goto(origin+'/');
  await page.addScriptTag({url:origin+'/perf.js'});
  assertNoErrors();
  log('scripts loaded');
  const end=await page.evaluate(async ids=>{
    window.beatQuestMonImg=sp=>ALL_PLAYER_MONSTERS[sp].imgUrl;
    window.BEAT_QUEST_POLISH_ART=384;
    // Match the replay's DPR 1. Normalize before applying lineage scale, as in 15-dye-and-art.
    window._bakeDyedMonsterCanvasRaw=async({src},size)=>{
      const im=await beatQuestExArt.load(src);
      if(!im) throw Error('Missing image '+src);
      const bitmap=await createImageBitmap(im), c=document.createElement('canvas');
      c.width=c.height=size;
      const g=c.getContext('2d');g.imageSmoothingQuality='high';
      _drawContain(g,bitmap,size);bitmap.close();
      return c;
    };
    window.beatQuestBakeArt=async(kind,sp,colors,size)=>{
      const c=await bakeDyedMonsterCanvas({baseId:sp,src:beatQuestMonImg(sp),plainPlace:true},size);
      return new Promise(ok=>c.toBlob(b=>ok(URL.createObjectURL(b)),'image/png'));
    };
    window.paint={};const ends={};
    // Fetch and decode sprites before throttling. Preloading overlaps only the I/O.
    const bg=await beatQuestExArt.load('images/ui/beat-quest-battle/battle-bg.png');
    const foe=await beatQuestExArt.foe({sp:'Monol'});
    if(!bg || !foe)throw Error('No background or foe');
    const sheetCache=new Map();
    for(const id of ids){
      const combo=BEAT_QUEST_COMBOS.find(c=>c.id===id), scene=BEAT_QUEST_COMBO_SCENES[id], look=BEAT_QUEST_COMBO_LOOK[id];
      if (!scene)throw Error('Unregistered scene '+id);
      const L=BEAT_QUEST_EX_LOOKS[look.el],sheets={};
      const team=await Promise.all(combo.sps.map(async sp=>{
        const art=await beatQuestExArt.mon({sp});
        if(!art||!art.im.src.startsWith('blob:')||art.im.naturalWidth!==BEAT_QUEST_POLISH_ART)throw Error('Invalid baked art '+sp);
        return {sp,art};
      }));
      await Promise.all([...new Set(['acts',L.sheet,'flame',...(scene.stage?.sheets||[])])].map(async key=>{
        if(!sheetCache.has(key))sheetCache.set(key,beatQuestExArt.sheet(key));
        sheets[key]=await sheetCache.get(key);if(!sheets[key])throw Error('sheet '+key);
      }));
      const A={sheets,look:L,bit:look.bit,scene,bg,team,mons:team,foe,name:combo.name,v:combo.parts.some(p=>p[0]==='hit')?1234:0,kill:false,note:'',W:844,H:390,wide:true,talk:[],beats:3,lite:false,calm:false};
      if(scene.stage){
        const st=scene.stage; A.stage=beatQuestStageArt(A);
        await A.stage.ready(st.tex,[...team.map((q,i)=>[q.art,q.sp,st.team[i]||[]]),[foe,'',st.foe||[]]]);
        if (id==="d52" && typeof beatQuestDewGuests!=="undefined") {for(let i=0;i<250&&!beatQuestDewGuests.has(A.team);i++)await new Promise(ok=>setTimeout(ok,12)); if (!beatQuestDewGuests.has(A.team)) throw Error("No guest")}
        const miss=st.tex.filter(k=>!A.stage.tex(k));if(miss.length)throw Error(miss.join(' '));
      }
      const canvas=document.createElement('canvas');canvas.width=1266;canvas.height=585;const g=canvas.getContext('2d');
      paint[id]=t=>{g.setTransform(1.5,0,0,1.5,0,0);beatQuestExDraw(g,{...A},['scene',99999,-1,0,99999],t,t+3000);g.getImageData(0,0,1,1)};
      ends[id]=Math.max(...scene.flow.filter(Array.isArray).map(x=>x[1]));
    }
    return ends;
  },ids);
  assertNoErrors();
  if(end.d08!==7500 || !(end[target]>0))throw Error('Invalid scene lengths '+JSON.stringify(end));
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  log('Chromium',browser.version(),end,'5 repeats, alternate order, minimum per time, CPU x4, 844x390 @1.5');
  const times=quick?[0,2400,4600]:Array.from({length:Math.ceil(Math.max(...Object.values(end))/200)},(_,i)=>200*i);
  const data=await page.evaluate(async ({times,ids,end})=>{
    const data=Object.fromEntries(ids.map(id=>[id,[]]));
    for(const t of times){
      const order=ids.filter(id=>t<end[id]);if((t/200)%2)order.reverse();
      for(const id of order){
        const r=[];
        for(let i=0;i<5;i++){
          const a=performance.now();paint[id](t);r.push(+(performance.now()-a).toFixed(1));
        }
        data[id].push([t,Math.min(...r),...r]);
      }
      // Yield between timestamps, outside the timed interval.
      await new Promise(ok=>setTimeout(ok,0));
    }
    return data;
  },{times,ids,end});
  assertNoErrors();
  for(const id of ids){
    const expected=times.filter(t=>t<end[id]);
    if(data[id].length!==expected.length || data[id].some(([t,min,...r],i)=>t!==expected[i]||r.length!==5||Math.min(...r)!==min||!Number.isFinite(min)||min<=0))throw Error('Invalid timing rows '+id);
  }
  const changed=[...snapshots].filter(([f,s])=>s!==fs.readFileSync(f,'utf8')).map(([f])=>path.basename(f));
  if(changed.length)console.warn('Files changed after snapshot, re-run if relevant:',changed.join(' '));
  fs.mkdirSync(out,{recursive:true});
  let summary='| 組 | 時刻数 | 中央値 | 95％点 | 最長 | 最長の時刻 | 平均 |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n';
  for(const id of ids){
    const rows=data[id], vals=rows.map(r=>r[1]).sort((a,b)=>a-b),n=vals.length,peak=vals[n-1], mean=vals.reduce((a,b)=>a+b)/n;
    summary+='| '+[id,n,vals[n>>1],vals[Math.floor(n*.95)],peak,rows.find(r=>r[1]===peak)[0],mean.toFixed(1)].join(' | ')+' |\n';
    fs.writeFileSync(out+'/'+id+'.csv','場面内の時刻ms,最小ms,1回目ms,2回目ms,3回目ms,4回目ms,5回目ms\n'+rows.map(r=>r.join(',')).join('\n')+'\n');
  }
  fs.writeFileSync(out+'/summary.md',summary);log(out,summary);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
