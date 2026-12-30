// クリスマス特別編の台本・CG・解放条件・しおりを確認する。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync('monster-hero/src/parts/79-xmas-special.jsx','utf8');
const book = require('../monster-hero/data/xmas-special-2026.json');
const ctx={localStorage:{getItem:()=>'{'}};
vm.runInNewContext(script.slice(0,script.indexOf('const XmasSpecial ='))+';this.cuts=xmasCuts;this.xmasArt=xmasArt;this.open=XMAS_SPECIAL_OPEN',ctx);
assert.equal(ctx.open,true);
assert.equal(ctx.xmasRestore().last,0);
ctx.localStorage.getItem=()=>'{"last":999,"chapter":13,"line":-1}';
assert.equal(ctx.xmasRestore().chapter,0);
assert.equal(book.length,14);
assert.equal(book.reduce((a,b)=>a+b[1].length,0),4282);
const pictures=new Set();
for(const last of [0,13]) for(const thoughts of [true,false]){
  const seen=[];
  book.forEach(([,rows],idx)=>{
    const n=idx+1;
    rows.forEach((row,i)=>{
      const show=ctx.xmasVisible(row,n,{last,thoughts});
      if(n===14 || !row[1].includes('心の声')) assert(show);
      else assert.equal(show,thoughts && (!row[1].endsWith('*') || last===13));
      const cut=ctx.cuts[n]?.find(([a,b])=>i>=a && i<=b);
      if(show && cut) {
        pictures.add(cut[2]);
        if(n===7) seen.push(cut[2]);
      }
    });
  });
  assert.deepEqual(seen,last===13 && thoughts?['memory1','memory4']:[]);
}
assert.equal(pictures.size,18);
for(const file of pictures) assert(fs.existsSync('monster-hero/images/xmas-special-2026/'+file+'.webp'));
assert.deepEqual([19,20,50,242,248,308,332].map(i=>ctx.xmasForm(11,i)),['flowers','bouquet','bare','bouquet','armed','bare','flowers']);

// 立ち絵: 話している人は必ず画面にいる・同時に2人まで・出る絵の表がそろっている・抱く側が消えない
const babel=require('./node_modules/@babel/core');
const from=script.indexOf('const xmasSpecialExpressions'),to=script.indexOf('function XmasIllustration');
vm.runInNewContext(babel.transformSync(script.slice(from,to)+';Object.assign(this,{people:xmasPeopleAt,fit:xmasStandFit,eye:xmasStandEye,guestFit:xmasGuestFit,ids:xmasGuestIds,speaker:xmasSpeakerId,off:xmasOffscreenSpeaker,holder:xmasHolder,spots:xmasSpots,hakase:xmasStandHakase,hakaseMoods:xmasHakaseMoods,plan:xmasStagePlan})',
  {presets:[[require.resolve('./node_modules/@babel/preset-react'),{runtime:'classic'}]],babelrc:false,configFile:false}).code,ctx);
let changes=0;
book.forEach(([,rows],idx)=>{
  const n=idx+1;
  let before='';
  rows.forEach(([,who],i)=>{
    const at=n+'話'+i,people=ctx.people(n,rows,i),id=ctx.speaker[who];
    assert(people.length<=2,at+' 人が3人以上');
    assert(new Set(people.map(p=>p.lane)).size===people.length,at+' 同じ所に2人');
    if(id && !ctx.off[n]?.includes(i)) assert(people.some(p=>p.id===id),at+' 話している人がいない');
    if(ctx.holder(n,i)) assert(people.some(p=>p.id===ctx.holder(n,i)),at+' 抱く側がいない');
    for(const p of people) for(const wear of ['','_santa']) if(ctx.eye[p.id] && p.id!=='hakase') assert.equal(ctx.fit[p.id+wear][p.mood]?.length,3,at+' '+p.id+p.mood+' の大きさが無い');
    for(const p of people) if(p.id==='hakase') assert.equal(ctx.hakase[p.mood]?.length,3,at+' 博士の絵 '+p.mood);
    for(const sp of ctx.ids(n,i)) assert(ctx.guestFit[sp],at+' '+sp+' の大きさが無い');
    const now=people.map(p=>p.id).sort().join();
    if(now!==before) changes++;
    before=now;
  });
  for(const [i,ops] of Object.entries(ctx.plan[n]||{})) for(const op of ops.split(' ')){
    assert(+i<rows.length,n+'話'+i+' の出入りが台本の外');
    const [id,mood]=op.slice(1).split(':');
    assert(/^[+-]/.test(op) && (op==='-*' || Object.values(ctx.speaker).includes(id)),op);
    if(mood) assert(ctx.fit.mua[mood],op);
  }
});
// 博士の表情の表: 段落が台本の中・重ならない・絵がある
for(const [n,rows] of Object.entries(ctx.hakaseMoods)) rows.forEach(([a,b,mood],k)=>{
  assert(a<=b && b<book[n-1][1].length && (!k || a>rows[k-1][1]) && ctx.hakase[mood],n+'話'+a+' の博士の表情');
});
for(const m of Object.keys(ctx.hakase)) assert(fs.existsSync('monster-hero/'+ctx.xmasArt('issa_'+m)),'博士の絵が無い '+m);
// 地の文のたびに全員が消える作りへ戻っていないか(直す前は約2100回)
assert(changes<700,'人の顔ぶれが '+changes+' 回変わる');
// 別枠の音量: 無い・壊れている値は 50(r1223-592)
const volumeOf=raw=>{const {v,bgm,se,amb}=ctx.xmasSpecialVolumeOf(raw);assert.equal(v,1);return [bgm,se,amb];};
for(const raw of [null,undefined,'x',[1],{}]) assert.deepEqual(volumeOf(raw),[50,50,50]);
assert.deepEqual(volumeOf({bgm:-5,se:'x',amb:70.4}),[0,50,70]);
assert.deepEqual(volumeOf({bgm:900,se:null,amb:0}),[100,50,0]);

// 音: 曲と場所の音の表。曲は小さくしてから替え、場所の音は敷いたまま、両方とも無い時間は息をのむ所と意識の中だけ
const sound={};
vm.runInNewContext(script.slice(script.indexOf('const XMAS_SPECIAL_FADE_MS'),script.indexOf('function useXmasSpecialSound'))+';Object.assign(this,{fade:XMAS_SPECIAL_FADE_MS,cover:xmasSpecialCover,score:xmasSpecialScore,amb:xmasSpecialAmbient,tune:xmasSpecialBgmTune,fx:xmasSpecialFx,swell:xmasSpecialSwell,at:xmasSpecialCueAt})',Object.assign(sound,{xmasSpecialSe:ctx.xmasSpecialSe||{}}));
const tracks=fs.readFileSync('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx','utf8'),engine=fs.readFileSync('monster-hero/src/parts/14-audio.jsx','utf8'),app=fs.readFileSync('monster-hero/src/parts/60-app.jsx','utf8');
let still=0,cuts=0;
book.forEach(([,rows],idx)=>{
  const n=idx+1;
  for(const table of [sound.score[n],sound.amb[n]]){
    assert.equal(table[0][0],0,n+'話の頭から決まっていない');
    table.forEach((row,k)=>{ if(k) assert(row[0]>table[k-1][0] && row[0]<rows.length && row[1]!==table[k-1][1],n+'話'+row[0]+' の並び'); });
  }
  let run=0;
  rows.forEach((_,i)=>{
    run=sound.at(sound.score[n],i)[1]==='silence' && sound.at(sound.amb[n],i)[1]==='none'?run+1:0;
    if(run) still++;
    assert(run<=(n===12?41:11),n+'話'+i+' 曲も場所の音も無い時間が長すぎる');
  });
  for(const [,key,cut] of sound.score[n]) if(cut){ assert.equal(key,'silence'); cuts++; }
});
assert(still<150,'曲も場所の音も無い段落が '+still);
for(const key of new Set([sound.cover,...Object.values(sound.score).flat().map(r=>r[1]),...Object.keys(sound.tune)])) if(key!=='silence'){
  assert(sound.tune[key],key+' の大きさがそろえてない');
  const src=tracks.match(new RegExp("id:'"+key+"',[^\\n]*src:'([^']+)'"))?.[1];
  assert(src && fs.existsSync('monster-hero/'+src),key+' の曲が無い');
}
for(const [,kind] of Object.values(sound.amb).flat()) if(kind!=='none') assert(new RegExp('\\b'+kind+": \\['rec:").test(engine),kind+' の場所の音が無い');
// 第11話は台詞と地の文を目印にする。2度目の「ドサッ。」まで曲が続くことも確かめる。
const iceRows=book[10][1].map(row=>row[0]);
const iceAt=text=>{const i=iceRows.indexOf(text);assert(i>=0,text);return i;};
const iceStart=iceAt('光が弾けた。');
const cheer=iceAt('「がんばれぇ！！　みゅアーク！！」');
const flash=iceAt('夜空に、光が広がった。');
const calm=iceRows.indexOf('雪が降っている。',flash);
assert(calm>flash && flash>cheer && cheer>iceStart);
assert.equal(ctx.cuts[11].find(r=>r[2]==='g03')[0],iceStart);
assert.equal(iceRows[iceAt('大きなディノが、雪の上に倒れた。')-1],'ドサッ。');
iceRows.forEach((_,i)=>assert.equal(sound.at(sound.score[11],i)[1],i<iceStart?'silence':i<cheer?'hyouka_story1':i<flash?'hyouka_story2':i<calm?'hyouka_story3':'original_home'));
assert.equal(sound.tune.hyouka_story1[2],undefined,'1曲目は繰り返す。3つ目の決めは1回再生になるため使わない');
for(const [id,end] of [['hyouka_story2',134.65],['hyouka_story3',56.77]]){
  const [db,head,plan]=sound.tune[id];
  assert.equal(db,-2); assert.equal(head,0); assert.equal(plan.end,end); assert.equal(plan.fade,.04); assert.equal(plan.under,undefined);
}
assert.equal(sound.tune.hyouka_story1[0],-2);
// 心が動く5つの場面の曲(2026-12-25 r1223-596)。入る段落と、終わる段落
for(const [n,key,a,z] of [[1,'close_to_your_heart_alt',181,190],[2,'melo_erfolg_piano',172,191],[8,'melo_erfolg_piano',290,304],[9,'close_to_your_heart_alt',324,339],[12,'close_to_your_heart_alt',120,205]]){
  const on=i=>sound.at(sound.score[n],i)[1]===key;
  assert(!on(a-1) && on(a) && on(Math.min(z,book[n-1][1].length)-1) && (z>=book[n-1][1].length || !on(z)),n+'話'+a+' の曲');
}
// 1回だけ流す歌(第7話の歌の本番・r1223-696)は、その場面だけ。続けて同じ曲を頼まず、次の場面は曲なしから始まる
for(const [n,key,a,z] of [[7,'melo_dear_santa_short',122,156]]){
  book[n-1][1].forEach((_,i)=>assert.equal(sound.at(sound.score[n],i)[1]===key,i>=a && i<z,n+'話'+i+' の歌'));
  const [,head,once]=sound.tune[key];
  assert(once && head<once.end-once.fade && once.lift[1]<once.lift[2] && once.lift[2]<once.end-once.fade && once.out>0 && once.under>8,key+' の決め');
}
for(const [key,row] of Object.entries(sound.tune)) if(row[2]) assert.equal(Object.values(sound.score).flat().filter(r=>r[1]===key).length,1,key+' は1か所だけ');
// 曲の途中で大きくしていく所: 1段落で変えるのは 3dB まで・最後は元の大きさ・その間ずっと同じ曲
for(const [n,rows] of Object.entries(sound.swell)){
  assert.equal(rows.at(-1)[1],0); const key=sound.at(sound.score[n],rows[0][0])[1];
  assert(sound.score[n].some(r=>r[0]===rows[0][0] && r[1]===key),n+'話 曲の入りと、小さく始める段落が違う');
  rows.forEach(([i,db],k)=>{ assert.equal(sound.at(sound.score[n],i)[1],key); if(k) assert(i>rows[k-1][0] && Math.abs(db-rows[k-1][1])<=3); });
}
// 効果音は、音が書いてある段落で鳴る
for(const [n,i,word] of [[5,368,'とくん'],[8,305,'きぃ'],[9,278,'ドシン'],[10,165,'ドゴォ'],[10,278,'ドゴォォ']]) assert(sound.fx[n][i] && book[n-1][1][i][0].includes(word),n+'話'+i+' の効果音');
assert(app.includes('Audio_.fadeOutBGM(XMAS_SPECIAL_FADE_MS)') && app.includes('Audio_.fadeToBGM(wanted, XMAS_SPECIAL_FADE_MS)') && app.includes('setBgmScene(key === null ? null : xmasSpecialBgmTune)'),'曲をいきなり切り替えている');
console.log('OK 14編・4282段落・18CG・心の声4条件・変身・破損したしおり・立ち絵の出入り('+changes+'回)・曲と場所の音(両方無い '+still+'段落・ぷつりと止める '+cuts+'か所)');
