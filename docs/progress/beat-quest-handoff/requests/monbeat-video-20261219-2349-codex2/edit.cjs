'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync:run}=require('node:child_process');
const at=(...p)=>path.join(__dirname,...p);
const cuts=[
 ['rush','mu-itsuwari-no-gaika',20.5,7,'01    連打と同時押し'],
 ['chain','matane-no-atode',18,9.5,'02    長押しとチェイン'],
 ['sky','beyond-the-same-sky',24.5,5,'03    空中タップと左フリック']
];
const font=process.env.FONT||'/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';
const box=(x,y,w,h,c)=>'drawbox=x='+x+':y='+y+':w='+w+':h='+h+':color='+c+':t=fill';
const text=(s,x,y,size,c='white')=>"drawtext=fontfile="+font+":text='"+s+"':x="+x+":y="+y+":fontsize="+size+":fontcolor="+c;
const ff=args=>run('ffmpeg',['-y','-nostdin','-hide_banner','-loglevel','error','-filter_complex_threads','2',...args],{stdio:'inherit'});
const args=process.argv.slice(2);
const test=args[0]==='test',single=args[0]==='solo';
const tags=['base','gold','prism'];
const color=['0xc6d4e9','0xffdf91','0xb5beff'];
function colLabel(){
 return ['現在','①  星環 ＋ 金色の光','②  星晶'].map((s,i)=>[box(16+563*i,83,546,4,color[i]),text(s,(289+563*i)+'-tw/2','41-th/2',34,color[i])].join(',')).join(',');
}
function panel(k){
 return [
  '[c0][c1][c2]xstack=inputs=3:layout=0_0|563_0|1126_0:fill=0x081327,',
  'pad=1704:1350:16:90:color=0x081327,',colLabel(),',',
  text('モンヒロビート　／　星渡りの夜',30,'1310-th/2',26,'0xb5cbea'),',',
  text('HELL     '+cuts[k][4],'w-tw-30','1310-th/2',26,'0xf5d89b')
 ].join('');
}
if(test){
 const input=tags.flatMap(t=>['-i',at('master',t+'-chain',t==='gold'?'0090.jpg':'0045.jpg')]);
 const filters=tags.map((_,i)=>'['+i+':v]scale=546:1182:flags=lanczos,format=yuv420p,setsar=1[c'+i+'];').join('')+panel(1);
 ff([...input,'-filter_complex',filters,'-frames:v','1','-q:v','2',at('layout.jpg')]);
 process.exit(0);
}
const input=[],graph=[];
let stream=0,idx=0;
for(const [name,bgm,start,duration] of cuts){
 const which=single?['gold']:tags;
 for(const [i,tag] of which.entries()){
  const fps=tag==='gold'?60:30;
  const dir=at('master',tag+'-'+name),meta=JSON.parse(fs.readFileSync(path.join(dir,'meta.json')));
  assert.equal(meta.log.length,duration*fps);assert.equal(meta.start,start);
  input.push('-threads','1','-framerate',String(fps),'-i',path.join(dir,'%04d.jpg'));
  const rescale=single?'scale=780:1688:in_range=pc:out_range=tv:out_color_matrix=bt709':
    (tag==='gold'?"select='not(mod(n,2))',setpts=N/(30*TB),fps=30,":'')+'scale=546:1182:in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos';
  graph.push('['+stream+++':v]'+rescale+',setsar=1,format=yuv420p['+(single?'v'+idx:'c'+i)+']');
 }
 if(!single)graph.push(panel(idx)+'[v'+idx+']');
 input.push('-ss',String(start),'-t',String(duration),'-i',path.resolve('monster-hero/audio/bgm-'+bgm+'.mp3'));
 const fade=idx===2?.32:.10;
 graph.push('['+stream+++':a]aresample=48000,atrim=duration='+duration+',asetpts=PTS-STARTPTS,volume='+(idx===1?'0dB':'-1dB')+
  ',afade=t=in:d=0.055,afade=t=out:st='+(duration-fade)+':d='+fade+'[a'+idx+']');
 idx++;
}
graph.push('[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]');
ff([...input,'-filter_complex',graph.join(';'),'-map','[v]','-map','[a]','-threads','3','-c:v','libx264',
 '-pix_fmt','yuv420p','-profile:v','high','-level:v','4.2','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
 '-r',single?'60':'30','-g',single?'120':'60','-preset','veryfast','-crf',single?'18':'19','-maxrate','3350k','-bufsize','4800k',
 '-c:a','aac','-b:a','192k','-ar','48000','-metadata','title=モンヒロビート　星渡りの夜　'+(single?'星環と金色の光':'現在・星環と金色の光・星晶'),
 '-movflags','+faststart',at(single?'star-ring.mp4':'compare.mp4')]);
