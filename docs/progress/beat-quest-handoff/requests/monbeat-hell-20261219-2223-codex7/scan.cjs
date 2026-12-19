const fs=require('fs'),path=require('path'),{createRequire}=require('module')
const src=path.resolve('tools/playbot/rhythm-song-jank-scan.js')
let s=fs.readFileSync(src,'utf8').replace(/^#!.*/,'').replace('/opt/pw-browsers/chromium','/usr/bin/chromium')
.replace('deviceScaleFactor: 2',"serviceWorkers:'block', deviceScaleFactor: 2")
.replace('const sb = createFakeSupabase();',`const sb = createFakeSupabase();
 await context.routeWebSocket(/.*/,ws=>ws.close())`)
.replace('const m = u.match',`if(u==='https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js')return route.fulfill({path:process.env.TONE_JS,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})
 const m = u.match`)
.replace("return route.fulfill({ status: 404, body: '' });",`{console.error("MISSING",path.relative(path.join(ROOT,'monster-hero'),f));return route.fulfill({status:404,body:''})}`)
.replace('  const page = await context.newPage();',` for(const k of ['quietBootSeed','loginBonusDoneSeed','updateNoticeSeed']) await context.addInitScript(require('../boot/quiet-boot-seed')[k]())
 const page = await context.newPage();
 page.on('pageerror',e=>console.error(e.message))`)
.replace('  const notes = await page.evaluate',` console.log('audio',await page.evaluate(()=>Audio_.novelOutLevels()))
 const notes = await page.evaluate`)
function variant(code){
 if(!process.env.TRIAL)return code
 const a=code.indexOf('const paintCanvasNote = note => {'),b=code.indexOf('const activeSlideLane =',a)
 if(a<0||b<0)throw Error('paintCanvasNote')
 const head=code.slice(0,a).replace('const progress = 1 - (rhythmScrollPos(t) - rhythmScrollPos(visualTime)) / travelMs,','const progress = 1 - (st - scrollNow) / travelMs,')
 const draw=code.slice(a,b).replace('const progress = 1 - (rhythmScrollPos(note.timeMs, note.scrollGroup) - rhythmScrollPos(visualTime, note.scrollGroup)) / travelMs,','const here = rhythmScrollPos(visualTime, note.scrollGroup); const progress = 1 - (rhythmScrollPos(note.timeMs, note.scrollGroup) - here) / travelMs,')
 if(!draw.includes('const here')||!head.includes('const progress = 1 - (st - scrollNow)'))throw Error('version')
 return head+draw.slice(0,draw.indexOf('const releaseTargetMs ='))+`const hasBody = rhythmNoteHasBody(note);
 const releaseYpx = hasBody ? Math.round(travel.spawnY + rhythmProjectTravelProgress(1 - (rhythmScrollPos(rhythmReleaseTargetMs(note), note.scrollGroup) - here) / travelMs) * travel.travelPx) : null;
 const bodyPx = hasBody ? Math.max(0, yPx - releaseYpx) : 0;
 `+code.slice(b)
}
s=s.replace('body: fs.readFileSync(f),', "body: f.endsWith('game-system.compiled.js') ? variant(fs.readFileSync(f,'utf8')) : fs.readFileSync(f),")
if(process.env.NO_PROFILE)s=s.replace("await cdp.send('Profiler.start');","").replace("const { profile } = await cdp.send('Profiler.stop');","const profile={nodes:[],samples:[],timeDeltas:[]};")
s=s.replace('JSON.stringify({ summary, rows, segs, heap }', 'JSON.stringify({ summary, rows, segs, heap, ft }')
new Function('require' ,'__dirname','variant',s)(createRequire(src),path.dirname(src),variant)
