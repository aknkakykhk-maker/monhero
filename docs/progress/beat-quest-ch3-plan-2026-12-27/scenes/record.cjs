// 2本の見本を実際に操作し、静止画と毎秒24コマの映像を同じページから出す。
// 映像の速度と音を揃えるため、手元の時計で操作時刻を固定する。
'use strict';
const {run,check} = require('./check.cjs');
const fs = require('node:fs');
const path = require('node:path');
const {spawn,execFileSync} = require('node:child_process');
const {once} = require('node:events');
const assert = require('node:assert/strict');
const target = path.resolve(__dirname,'../media');
const fps = 24;
const plans = {
  29: {
    // 箱を先に回し、向きの違った茎を直す。
    actions:[[.5,'sound'],[3,'turn'],[5.5,'leaf'],[8,'confirm']],
    photos:[[2,'pack'],[7,'aligned'],[10,'gift']], duration:11
  },
  30: {
    actions:[[.5,'sound'],[3,'sing'],[5.5,'sing'],[7.5,'sing'],[10,'defend'],[12,'attack'],
      [15,'place'],[17,'turn'],[18.5,'turn'],[21,'confirm'],[23,'close'],[24.5,'reopen'],
      [27,'keys'],[29,'step'],[29.5,'step'],[30,'step'],[30.5,'step'],[31,'step'],[31.5,'step'],[34,'step']],
    photos:[[9,'wave'],[20,'return'],[26,'again'],[33,'seven'],[36,'finish']], duration:37
  }
};
async function record(load,ep,w,h,reference=null) {
  const page = await load(ep,w,h);
  const plan = plans[ep], name = ep+'-'+w+'x'+h;
  await page.clock.install({ time:new Date('2026-12-27T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-12-27T00:00:01Z'));
  await page.evaluate(async () => {
    // 先読みは収録用。この見本の音と、押した順を記録する。
    await Promise.all([...Object.values(images).map(f=>art+f),art+'story-bg/bq3_bg_chest_cape_color.jpg'].map(src=>{
      const image = new Image(); image.src = src; return image.decode();
    }));
    reset();
    window.cues = [];
    const old = ding, t0 = performance.now();
    window.ding = (pitch,gain=1) => {
      if(sound) cues.push([(performance.now()-t0)/1000,pitch,gain]);
      old(pitch,gain);
    };
  });
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'island-video-'));
  const silent = path.join(dir,'scene.mp4'), sound = path.join(dir,'cue.raw');
  const movie = path.join(target,name+'.mp4');
  const pipe = spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
    '-vcodec','png','-i','pipe:0','-an','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-threads','2',silent],
    {stdio:['pipe','inherit','inherit']});
  const exit = once(pipe,'close');
  try {
    let now = 0, last = null, pressed = false, dynamicUntil = fps;
    const commands = new Map(plan.actions.map(([sec,id])=>[sec*fps,id]));
    const photos = new Map(plan.photos.map(([sec,id])=>[sec*fps,id]));
    for (let i=0;i<fps*plan.duration;i++) {
      const ms = Math.round(1000*i/fps);
      await page.clock.runFor(ms-now);
      now=ms;
      const down = commands.get(i+3), up = commands.get(i);
      if (down) {
        const box = await page.locator('#'+down).boundingBox();
        assert(box,down);
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
        await page.mouse.down();
        pressed = true;
      }
      if (up) {
        assert(pressed,up);
        await page.mouse.up();
        pressed = false;
        dynamicUntil = i + fps + 3;
        await page.evaluate(()=>Promise.all([...document.images].map(el=>el.decode())));
      }
      // 操作待ちで動かない場面だけ直前のコマをそのまま使う。
      if (down || up || !last || i<=dynamicUntil || ep===30 && (i<13*fps || i>=34*fps)) {
        last = await page.screenshot({type:'png'});
      }
      if (photos.has(i)) {
        const label=photos.get(i);
        const key={aligned:'pack',seven:'path'}[label] || label;
        await check(page,key);
        fs.writeFileSync(path.join(target,name+'-'+label+'.png'), last);
      }
      if (!pipe.stdin.write(last)) await once(pipe.stdin,'drain');
    }
    pipe.stdin.end();
    assert.equal((await exit)[0],0);
    // 同じ鈴を同じ時刻で合成。実機の出力を録音したものではない。
    const wav = await page.evaluate(async duration => {
      const ctx = new OfflineAudioContext(1,48000*duration,48000);
      for (const [at,f,v] of cues) ring(ctx,at,f,v);
      const data = (await ctx.startRendering()).getChannelData(0);
      const pcm = new Int16Array(data.length);
      let peak = 0;
      for (let k=0;k<data.length;k++) {
        peak=Math.max(peak,Math.abs(data[k]));
        pcm[k] = Math.round(32767*data[k]);
      }
      let raw='';
      const bytes=new Uint8Array(pcm.buffer);
      for(let k=0;k<bytes.length;k+=8192) raw += String.fromCharCode(...bytes.subarray(k,k+8192));
      return {peak,notes:cues.length,cues,raw:btoa(raw)};
    },plan.duration);
    assert(wav.peak>.01 && wav.peak<1 && wav.notes>2);
    assert.equal(wav.notes,ep===29 ? 4 : 23);
    // 縦も実際に操作して合図を照合。わずかな合成の差を避けるため、音声は横と同じものを使う。
    if (reference) {
      assert.equal(reference.cues.length,wav.cues.length);
      wav.cues.forEach(([at,pitch,volume],i)=>{
        const [time,frequency,gain]=reference.cues[i];
        assert.deepEqual([pitch,volume],[frequency,gain]);
        assert(Math.abs(at-time) < 1/fps);
      });
    } else fs.writeFileSync(sound,Buffer.from(wav.raw,'base64'));
    const input=reference ? ['-i',reference.movie] : ['-f','s16le','-ar','48000','-ac','1','-i',sound];
    const encode=reference ? ['-c:a','copy'] : ['-c:a','aac','-b:a','96k'];
    execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y','-i',silent,...input,
      '-map','0:v','-map','1:a','-map_metadata','-1','-c:v','copy',...encode,'-movflags','+faststart',movie]);
    const {streams:[v,a]} = JSON.parse(execFileSync('ffprobe',['-loglevel','error','-show_streams','-of','json',movie]));
    assert.deepEqual([v.width,v.height,+v.nb_frames,v.codec_name,a.codec_name],[w,h,plan.duration*fps,'h264','aac']);
    assert(Math.abs(+v.duration-Number(a.duration))<.05);
    execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',movie,'-f','null','-']);
    console.log(name+'　'+v.nb_frames+'コマ・鈴'+wav.notes+'音・再読込合格');
    return {movie,cues:wav.cues};
  } finally {
    if (!pipe.stdin.writableEnded) pipe.stdin.end();
    await page.close();
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
run(async load=>{
  fs.mkdirSync(target,{recursive:true});
  for (const ep of [29,30]) {
    if (process.argv[2] && Number(process.argv[2])!==ep) continue;
    const horizontal=await record(load,ep,844,390);
    await record(load,ep,390,844,horizontal);
  }
}).catch(e=>{console.error(e);process.exit(1);});
