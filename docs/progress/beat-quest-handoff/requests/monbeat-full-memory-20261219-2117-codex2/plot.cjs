// node plot.cjs > memory.svg
'use strict';
const assert=require('node:assert/strict');
const series=['base','headlog'].map(name=>{
  const data=require('./'+name+'.json');
  const rows=data.samples.filter(r=>r.phase==='play');
  assert.equal(data.variant,name);
  assert.equal(data.song,'departure');
  assert(!data.partial && !data.short && !data.errors && !data.missing.length);
  assert(rows.length>50 && rows[0].songMs<3000 && rows.at(-1).songMs>=290000);
  assert(rows.every((r,i)=>r.songMs<=300000&&(!i||rows[i-1].songMs<r.songMs)));
  return rows;
});
const ink='#102e40',muted='#536979',grid='#d8e3e9',colors=['#006c92','#b14f08'];
const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 970 766" width="970" height="766" role="img" aria-labelledby="title desc">',
  '<title id="title">departure! の演奏中に持っていたメモリ</title>',
  '<desc id="desc">縦390のWebKitで測った現行と試作。曲の時計に合わせて約5秒おきに採取。上からページのPSS、ゲームの保持量概算、展開済みの分割音声をそれぞれMiBで示す。</desc>',
  '<rect width="970" height="766" fill="white"/>',
  '<g font-family="Noto Sans CJK JP, Hiragino Sans, sans-serif" font-size="15" fill="'+ink+'">'];
function label(x,y,t,size=15,c=ink,w=400,a='start'){
  svg.push('<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" fill="'+c+'" font-size="'+size+'" font-weight="'+w+'">'+t+'</text>');
}
function line(x,y,u,v,color=grid){
  svg.push('<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'"/>');
}
function trace(points,i){
  svg.push('<polyline fill="none" stroke="'+colors[i]+'" stroke-width="3" stroke-linejoin="round" points="'+points+'"'+(i?' stroke-dasharray="8 4"':'')+'/>');
}
label(32,38,'departure!　原曲 HARD の演奏中に持っていたメモリ',23,ink,700);
label(32,68,'WebKit 26.5　縦390 × 844　各1走　約5秒ごとに採取',15,muted);
trace('646,63 688,63',0);label(696,68,'現行',16,colors[0],700);
trace('755,63 797,63',1);label(805,68,'試作 2本同時',16,colors[1],700);
const x=ms=>88+ms/300000*825;
const panels=[
  ['ページの常駐メモリ（WebProcess の PSS）',r=>r.memory.webPss,200],
  ['ゲーム内で持つ量の概算（MEM_HELD）',r=>r.total,10],
  ['展開済みの区切り音声（AudioBuffer）',r=>r.chunks.flat().reduce((a,e)=>a+e[1],0)/1048576,2],
];
panels.forEach(([title,value,tick],i)=>{
  const all=series.map(rows=>rows.map(value));
  assert(all.flat().every(n=>Number.isFinite(n)&&n>=0));
  const hi=Math.ceil(Math.max(...all.flat())/(tick*2))*tick*2;
  const top=130+i*198, y=v=>top+(1-v/hi)*132;
  label(32,top-18,title,17,ink,700);
  label(668,top-18,'最大',14,muted);
  for(let k=0;k<2;k++)label(715+k*111,top-18,Math.max(...all[k]).toFixed(1)+' MiB',15,colors[k],700);
  for(const n of [0,hi/2,hi]){
    line(x(0),y(n),x(300000),y(n));
    label(76,y(n)+5,n.toString(),14,muted,400,'end');
  }
  for(let j=0;j<=5;j++){
    const px=x(j*60000);
    line(px,y(hi),px,y(0));
    if(i===2)label(px,y(0)+25,j+'分',14,muted,400,'middle');
  }
  series.forEach((rows,k)=>trace(rows.map(r=>x(r.songMs).toFixed(1)+','+y(value(r)).toFixed(1)).join(' '),k));
});
line(32,705,938,705);
label(32,734,'縦軸の単位はすべて MiB。3つの指標は一部が重なるため合算しない。最大値は演奏中の採取時点での比較。',15,muted);
svg.push('</g></svg>');
console.log(svg.join('\n'));
