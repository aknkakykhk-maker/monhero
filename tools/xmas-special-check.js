// クリスマス特別編の台本・CG・解放条件・しおりを確認する。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync('monster-hero/src/parts/79-xmas-special.jsx','utf8');
const book = require('../monster-hero/data/xmas-special-2026.json');
const ctx={localStorage:{getItem:()=>'{'}};
vm.runInNewContext(script.slice(0,script.indexOf('const XmasSpecial ='))+';this.cuts=xmasCuts;this.open=XMAS_SPECIAL_OPEN',ctx);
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
vm.runInNewContext(babel.transformSync(script.slice(from,to)+';Object.assign(this,{people:xmasPeopleAt,fit:xmasStandFit,eye:xmasStandEye,guestFit:xmasGuestFit,ids:xmasGuestIds,speaker:xmasSpeakerId,off:xmasOffscreenSpeaker,holder:xmasHolder,spots:xmasSpots,plan:xmasStagePlan})',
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
// 地の文のたびに全員が消える作りへ戻っていないか(直す前は約2100回)
assert(changes<700,'人の顔ぶれが '+changes+' 回変わる');
console.log('OK 14編・4282段落・18CG・心の声4条件・変身・破損したしおり・立ち絵の出入り('+changes+'回)');
