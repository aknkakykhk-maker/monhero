#!/usr/bin/env node
// beat-quest-ex-shots.js --film のコマと音の記録を、音つきの動画1本にする: node tools/mode/beat-quest-scene-video.js <フォルダ> <d01-390x844> <出力.mp4>
const fs=require('fs'),{execFileSync}=require('child_process');const [d,tag,out]=process.argv.slice(2);const R=require('path').resolve(__dirname,'../../monster-hero')+'/';
const se=JSON.parse(fs.readFileSync(`${d}/${tag}-se.json`)).filter(x=>fs.existsSync(R+x[1].split('?')[0]));const n=fs.readdirSync(d).filter(f=>f.startsWith(tag+'-f')).length;
const a=['-y','-loglevel','error','-framerate','30','-i',`${d}/${tag}-f%04d.jpg`];se.forEach(x=>a.push('-i',R+x[1].split('?')[0]));
const f=se.map((x,i)=>`[${i+1}:a]aresample=44100,volume=${x[2]}dB,adelay=${x[0]}:all=1[a${i}]`);f.push(se.map((_,i)=>`[a${i}]`).join('')+`amix=inputs=${se.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad[a]`);
a.push('-filter_complex',f.join(';'),'-map','0:v','-map','[a]','-t',String(n/30),'-vf',`scale=${(tag.match(/(\d+)x\d+$/)||[0,390])[1]}:-2`,'-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-preset','fast','-c:a','aac','-b:a','128k','-movflags','+faststart',out);execFileSync('ffmpeg',a,{stdio:'inherit'});console.log(out,(n/30).toFixed(1)+'秒',se.length+'音',(fs.statSync(out).size/1e6).toFixed(2)+'MB');
