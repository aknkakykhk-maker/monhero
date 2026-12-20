'use strict';
// 第0章の65行分を、ゲーム本来の再生処理を呼びながら確かめる。
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),crypto=require('node:crypto');
const file=path.resolve('tools/mode/beat-quest-opening-check.js');
const target=path.resolve(process.env.OUT||__dirname);fs.mkdirSync(target,{recursive:true});
const setup=async(page,tone,vol)=>{
 if(vol)await page.addInitScript(({bgm,se})=>{
   if(sessionStorage.getItem('sound-once'))return;
   sessionStorage.setItem('sound-once','1');
   localStorage.setItem('mh_volume_curve_migrated_v1','true');
   localStorage.setItem('mh_se_volume',String(se));localStorage.setItem('mh_bgm_volume',String(bgm));
 },vol);
 await page.route(/^https?:\/\/(?!localhost:|127\.0\.0\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));
 if(tone)await page.route('https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js',r=>r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},path:tone}));
 await page.addInitScript(()=>{
   window.playback=[];
   // BGM と効果音で別々の出力先を監視する。音量もつなぎ先も変えない。
   const meters=new Map(),connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(...args){
     const out=connect.apply(this,args),dest=args[0];
     if(dest instanceof AudioDestinationNode && this.context instanceof AudioContext&&!meters.has(dest)){
       const m=this.context.createAnalyser();m.fftSize=2048;
       connect.call(this,m);meters.set(dest,[m,new Float32Array(m.fftSize)]);
     }
     return out;
   };
   window.readOut=()=>Array.from(meters.values(),([m,v])=>{
     m.getFloatTimeDomainData(v);let energy=0;for(let x of v)energy+=x*x;
     return {main:m.context===window.__mhAudioMainCtx?.(),state:m.context.state,rms:Math.sqrt(energy/v.length)};
   });
   const real=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     const ret=real.apply(this,args),step=document.querySelector('[data-event-story]')?.dataset.storyStep;
     if(step!=null&&this.buffer?.duration>0.25)playback.push({step:Number(step),duration:this.buffer.duration,args});
     return ret;
   };
 });
};
const listen=async({page,dir,fs,path,check,errors,W,H})=>{
 const data=await page.evaluate(()=>{
  const full=beatQuestLiveStoryOf('bq_ch1_ep1_prologue').script;
  window.cues=[];playback.length=0;
  for(const [api,k] of [[Audio_,'playBeatQuestPrologueVocal'],[Audio_,'nvAmbient'],[Audio_,'fgPlaySeFile'],[Audio_.fgSe,'nvRustle']]){
   const real=api[k];api[k]=function(...args){
     cues.push({step:Number(document.querySelector('[data-event-story]')?.dataset.storyStep),k,asset:typeof args[0]==='string'?args[0]:null});
     return real.apply(this,args);
   };
  }
  if(window.MH_SE_SYNTH?.play){
   const real=window.MH_SE_SYNTH.play;
   try{window.MH_SE_SYNTH.play=function(...args){
    if(args[0]==='knockGlass')cues.push({step:Number(document.querySelector('[data-event-story]')?.dataset.storyStep),k:'glass',asset:args[0]});
    return real.apply(this,args);
   }}catch{}
  }
  const {bgmVolumePct,seVolumePct,ctxState,toneState}=Audio_.diagnose();
  const volumes={setting:Audio_.uiSeVolume(),bgmVolumePct,seVolumePct,ctxState,toneState,gains:Audio_.novelOutLevels().node};
  return {volumes,release:BEAT_QUEST_RELEASE,first:full.findIndex(l=>l.fxText?.startsWith('第0章')),length:BEAT_QUEST_STORY_PROLOGUE.length,hold:full.map(l=>l.holdMs||0)};
 });
 check('第0章65行。公開の印は変えない',data.length===65&&data.first>=0&&data.release===false);
 console.log(data.volumes);
 const trace=[],ended=[],t0=Date.now();
 const delay=new Map([[2,1420],[6,1450],[7,1000],[8,850],[13,4140],[14,1400],[21,800],[28,1100],[30,1150],[31,980],[32,1350],[40,1230],[43,1300],[47,1500],[48,1320],[49,1510],[50,1130],[54,1450],[55,1550],[56,1380],[57,1900],[58,1430],[59,1150],[60,1710],[61,1400],[62,1560],[63,1350],[64,1200],[65,1520]]);
 for(let i=0;i<170;i++){
  await page.waitForTimeout(90);
  const step=await page.evaluate(()=>Number(document.querySelector('[data-event-story]')?.dataset.storyStep)),id=step-data.first+1;
  if(!Number.isInteger(id))throw Error('page missing');
  if(id>65)break;
  if(id<1){
    if(!ended.includes(step)){ended.push(step);if(data.hold[step])await page.waitForTimeout(data.hold[step]+25);}
  }else if(trace.at(-1)?.id!==id){
   const snap=await page.evaluate(async ms=>{
    const out=[],level=[],se=[],amb=[],bqSe=[],bqAmb=[],start=performance.now();
    do{
     level.push(Audio_.diagnose().level);
     out.push(readOut());se.push(Audio_.nvMeter('se'));amb.push(Audio_.nvMeter('amb'));
     bqSe.push(Audio_.nvMeter('bqSe'));bqAmb.push(Audio_.nvMeter('bqAmb'));
     await new Promise(r=>setTimeout(r,45));
    }while(performance.now()-start<ms);
    const active=Audio_.isEnabled()&&Audio_.isContextRunning();
    const buses=out.at(-1).map(({main,state},k)=>({main,state,rms:Math.max(...out.map(row=>row[k]?.rms??0)),end:Math.max(...out.slice(-4).map(row=>row[k]?.rms??0))}));
    const max=a=>a.every(v=>v==null)?null:Math.max(...a);
    return {buses,active,setting:Audio_.uiSeVolume(),story:max(bqSe),wind:max(bqAmb),storyEnd:max(bqSe.slice(-4)),windEnd:max(bqAmb.slice(-4)),seVolumePct:Audio_.diagnose().seVolumePct,seGain:Audio_.novelOutLevels().node.se,key:Audio_.currentBgmKey(),ambient:Audio_.novelOutLevels().ambient.kind,peak:Math.max(...level),end:Math.max(...level.slice(-4)),effect:se.every(v=>v==null)?null:Math.max(...se),air:amb.every(v=>v==null)?null:Math.max(...amb),starts:playback.splice(0),cues:cues.splice(0)};
   },Math.max(data.hold[step],delay.get(id)||260));
   snap.starts=snap.starts.filter(x=>x.step===step);snap.cues=snap.cues.filter(x=>x.step===step);
   trace.push({id,...snap});if(delay.has(id))console.log(id,snap.key,snap.ambient,snap.peak.toFixed(6),snap.story??snap.effect,snap.wind??snap.air,snap.buses.map(a=>a.rms.toFixed(6)).join(','),snap.cues.map(a=>a.k==='fgPlaySeFile'?a.asset:a.k).join(' '));
  }
  await page.evaluate(()=>document.querySelector('[data-story-buttons] button:last-child').click());
 }
 const r=n=>trace.find(x=>x.id===n);
 const ids=fn=>trace.filter(fn).map(t=>t.id);
 const fileIds=s=>ids(t=>t.cues.some(c=>c.k==='fgPlaySeFile'&&c.asset.includes(s))).join(',');
 fs.writeFileSync(path.join(dir,'listen.json'),JSON.stringify({W,H,volumes:data.volumes,length:data.length,release:data.release,elapsed:Date.now()-t0,errors,trace},null,1)+'\n');
 check('65行の計測中に音が有効',trace.length===65&&trace.every((t,i)=>t.id===i+1&&t.active));
 check('鐘は6行目の1回だけ',fileIds('bell')==='6');
 check('戸をたたくのは7行目。誕生日の前夜と当日の朝には鳴らない',fileIds('knock')==='7');
 check('広場の歌の再生開始が1回あり、約3.83秒を指定',ids(t=>t.cues.some(c=>c.k==='playBeatQuestPrologueVocal')).join(',')==='13'&&r(13).starts.filter(b=>Math.abs(b.args[2]-3.83)<.01).length===1&&r(13).peak>0);
 check('窓、足音、笛の順と時点',fileIds('door-creak')==='2,55,58'&&fileIds('steps')==='2,55'&&fileIds('whistle')==='60');
 const silent=Number(process.env.VOLUME)===0||process.env.CURRENT==='1';
 const on=[2,6,7,8,40,55,58,60];
 check('もとの戦闘用の効果音は0を保つ', trace.every(t=>t.seVolumePct===0&&t.seGain===0&&t.effect===0&&t.air===0));
 check('音量の値は最初から最後まで同じ',trace.every(t=>t.setting===Number(process.env.VOLUME??30)));
 if(silent){
   check('物語の効果音・環境音の出力がない',trace.every(t=>!(t.story>0||t.wind>0))&&on.every(i=>r(i).effect===0&&r(i).air===0));
 }else{
   check('窓・鐘・戸・衣ずれ・笛で効果音を出力',on.every(i=>r(i).story>0&&r(i).buses.some(o=>!o.main&&o.rms>0)));
   check('窓だけが残る場面、最後の笛に音源と実出力の両方がある',[58,60].every(i=>r(i).starts.length>0&&r(i).story>0));
   check('町と家の中で環境音を出力',[6,8,21,55,58,60].every(i=>r(i).wind>0));
   check('笛が途中で止まり、翌朝には窓の音も止まる',r(61).storyEnd===0&&trace.slice(61).every(t=>t.storyEnd===0&&t.windEnd===0));
 }
 check('57行目以降はBGM停止、62行目から章末まで環境音もなく音量計は0',trace.slice(56).every(t=>!t.key)&&trace.slice(61).every(t=>!t.starts.length&&t.end===0&&t.ambient==='none'&&t.buses.length>=2&&t.buses.every(o=>o.end===0)));
 check('実行時エラー0件',errors.length===0);
};
const tone=process.env.TONE_JS&&path.resolve(process.env.TONE_JS);
if(tone&&!fs.readFileSync('monster-hero/src/parts/14-audio.jsx','utf8').includes('sha384-'+crypto.createHash('sha384').update(fs.readFileSync(tone)).digest('base64')))throw Error('Tone.js が本体と異なります');
let src=fs.readFileSync(file,'utf8');
const i=src.indexOf('    // 閉じて開き直す'),j=src.indexOf('  } finally { await browser.close()');
if(i<0||j<=i)throw Error('opening-check の版を確認してください');
src=src.slice(0,i)+'    await ('+(process.env.LIMITS?require('./limits.cjs'):process.env.ROUTES?require('./routes.cjs'):listen).toString()+')({page,dir:'+JSON.stringify(target)+',fs,path,check,errors,W,H});\n'+src.slice(j);
src=src.replace('const PORT = 8973;', 'const PORT = '+Number(process.env.PORT||18064)+';')
 .replace("require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))","require('playwright')")
 .replace(/const browser = await chromium.launch\([^\n]+/, "const browser = await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});")
 .replace('    await page.goto(', '    await ('+setup.toString()+')(page,'+JSON.stringify(tone)+','+JSON.stringify(process.env.VOLUME?{bgm:38,se:Number(process.env.VOLUME)}:null)+');\n    await page.goto(');
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
