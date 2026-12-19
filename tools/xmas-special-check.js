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
console.log('OK 14編・4282段落・18CG・心の声4条件・変身・破損したしおり');
// 音(2026-12-19 社長「ストーリーのBGMもっと事件簿みたいに工夫して」): 曲は台本の指定がある所だけ・場所ごとに事件簿の環境音
{
  const a=script.indexOf('const XMAS_SPECIAL_BGM'),b=script.indexOf('function useXmasSpecialSound');
  assert(a>0&&b>a,'音の表がある');
  const snd=new Function(script.slice(a,b)+';return {xmasSpecialBgmOf,xmasSpecialAmbOf};')();
  const audio=fs.readFileSync('monster-hero/src/parts/14-audio.jsx','utf8');
  const layers=audio.slice(audio.indexOf('const NV_AMB_LAYERS = {'),audio.indexOf('const NV_AMB_REC'));
  const kinds=new Set([...layers.matchAll(/(\w+):\s*\[/g)].map(m=>m[1]));
  const bgmSrc=fs.readFileSync('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx','utf8');
  const scenes=new Set(),musics=new Set();
  book.forEach(([,rows])=>rows.forEach(r=>{scenes.add(r[2]||'');musics.add(r[3]||'');}));
  for(const sc of scenes){const k=snd.xmasSpecialAmbOf(sc);assert(k==='none'||kinds.has(k),`場所「${sc}」の環境音 ${k} が事件簿の音に無い`);}
  for(const m of musics){const id=snd.xmasSpecialBgmOf(m);
    if(!m||/停止|終了/.test(m)) assert.equal(id,null,`曲の指定が無い所・「${m}」は曲を止める`);
    else assert(id&&bgmSrc.includes(`id:'${id}'`),`曲の指定「${m}」の曲 ${id} が BGM の一覧に無い`);}
  assert(/xmasSpecialAmbOf\(scene\)/.test(script)&&/nvAmbient\('none'\)/.test(script),'閉じたら環境音を止める');
  console.log(`OK 音: 場所${scenes.size}種が事件簿の環境音へ・曲の指定${musics.size}種(空・停止は曲なし)`);
}
