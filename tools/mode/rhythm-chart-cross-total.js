// クロス(端に寄ったHOLDを内側へ寄せて置く)が、MASTER のほうが EXPERT より多く出るかを、公開中の曲の合計で見る(検査の本体)。
//
//   node tools/mode/rhythm-chart-cross-total-check.js     公開中の曲の1組目(曲を順番に3組へ配る)
//   node tools/mode/rhythm-chart-cross-total-2-check.js   2組目
//   node tools/mode/rhythm-chart-cross-total-3-check.js   3組目
//
// 【3組に分けた】(2026-12-21・#10391 の CI)1本にまとめると CPU を約9分使い、CI で4組が同時に動くと 600秒を越えた。
// 組ごとに「MASTER のほうが多い」を見るので、全曲の合計で見るより厳しい(緩めていない)。
// 2026-12-21 の実測: 1組目 EXPERT 115/MASTER 174・2組目 90/136・3組目 95/161
//
// 【なぜ分けたか】(2026-12-21・夜の検査 #10414・新曲 #10391 の CI)
// もとは rhythm-phrase-copy-check.js の5章だった。公開中の全曲(115曲)× EXPERT・MASTER を1本ずつ生成するので、
// その検査は手元でも約9分かかり、CI の上限(600秒)を重い時に越えて時間切れになっていた。
// 見ている物・判定はそのまま、ここへ分けて、生成は数本ずつ並べて回す(PHRASE_COPY_JOBS で本数を変えられる)。
'use strict';
const fs=require('fs'),path=require('path'),os=require('os');
const {spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'..','..');
const {RELEASED_TRACKS}=require('./rhythm-runtime-notes.js');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'chart-cross-'));
const generate=(trackId,difficulty)=>new Promise(resolve=>{
  const dir=path.join(tmp,`${trackId}-${difficulty}`);
  fs.mkdirSync(dir,{recursive:true});
  const child=spawn(process.execPath,[path.join(ROOT,'tools/mode/rhythm-chart-v3-generate.js'),
    '--track',trackId,'--difficulty',difficulty,'--write','--output-dir',dir],{cwd:ROOT,stdio:['ignore','ignore','pipe']});
  let stderr='';child.stderr.on('data',d=>{stderr+=d;});
  child.on('close',code=>{
    if(code!==0){console.error(stderr.split('\n').slice(0,6).join('\n'));resolve(null);return;}
    const file=path.join(dir,`${trackId.replace(/_/g,'-')}-v3-chart-${difficulty.toLowerCase()}.json`);
    resolve(fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')).notes.filter(note=>note.cross===true).length:null);
  });
});
const JOBS=Math.max(1,Math.min(4,Number(process.env.PHRASE_COPY_JOBS)||Math.min(2,os.cpus().length)));
const PARTS=3;

const run=part=>(async()=>{
  try{
    const jobs=Object.values(RELEASED_TRACKS).filter((_,i)=>i%PARTS===part-1).flatMap(trackId=>['EXPERT','MASTER'].map(difficulty=>[trackId,difficulty]));
    ok(`${part}/${PARTS}組目: 比べる曲がある(この確認が空振りしていない)`,jobs.length>0,`${jobs.length/2}曲`);
    const crossTotal={EXPERT:0,MASTER:0};
    let made=0,next=0;
    await Promise.all(Array.from({length:Math.min(JOBS,jobs.length)},async()=>{
      while(next<jobs.length){const [trackId,difficulty]=jobs[next++];const n=await generate(trackId,difficulty);if(n==null)continue;made++;crossTotal[difficulty]+=n;}
    }));
    console.log(`      生成できた譜面 ${made}/${jobs.length}(${JOBS}本ずつ)`);
    ok(`${part}/${PARTS}組目: MASTERのクロスがEXPERTより多い(この組の曲の合計)`,crossTotal.MASTER>crossTotal.EXPERT,
      `EXPERT ${crossTotal.EXPERT} / MASTER ${crossTotal.MASTER}`);
  }finally{
    fs.rmSync(tmp,{recursive:true,force:true});
  }
  console.log(failed?`\n✗ ${failed}件NG`:'\n✓ クロスは MASTER のほうが多い');
  process.exit(failed?1:0);
})();
module.exports={run,PARTS};
