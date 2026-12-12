#!/usr/bin/env node
// 「複数候補を作って自動で批評する」段(rhythm-chart-v3-candidates.js)が
// ちゃんと働いているかを確かめる。
//
//   node tools/mode/rhythm-chart-v3-candidates-check.js
//
// 【なぜ要るか】(2026-09-12)
// V2にあった STEP5 をV3へ移したもの。ここでいちばん怖いのは次の2つ。
//   ・候補ちがい(--variant)が既定(0)の出力を変えてしまうこと → 既存曲の譜面が変わる(運用ルール ⑩-2)
//   ・候補がどれも同じ点数で、選ぶ意味が無くなっていること
'use strict';
const fs=require('fs'),path=require('path'),os=require('os');
const {spawnSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..','..');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};

const generate=(variant,dir)=>{
  fs.mkdirSync(dir,{recursive:true});
  const run=spawnSync('node',[path.join(ROOT,'tools/mode/rhythm-chart-v3-generate.js'),
    '--variant',String(variant),'--write','--output-dir',dir],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<26});
  return run.status===0;
};
const chartsOf=dir=>fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort();

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'v3-cand-check-'));
try{
  // ── ① variant 0 は「指定しないとき」と1バイトも変わらない ──────────────────
  const plain=path.join(tmp,'plain'),zero=path.join(tmp,'zero');
  fs.mkdirSync(plain,{recursive:true});
  const plainRun=spawnSync('node',[path.join(ROOT,'tools/mode/rhythm-chart-v3-generate.js'),
    '--write','--output-dir',plain],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<26});
  ok('候補を指定せずに生成できる',plainRun.status===0);
  ok('variant 0 で生成できる',generate(0,zero));
  const files=chartsOf(plain);
  ok('難易度ぶんの譜面が出る',files.length>=5,`${files.length}件`);
  const same=files.every(file=>
    fs.readFileSync(path.join(plain,file),'utf8')===fs.readFileSync(path.join(zero,file),'utf8'));
  // ★ここが最重要。既定の出荷は variant 0 なので、ここが崩れると既存曲の譜面が変わる
  ok('variant 0 は指定なしと完全に同じ(既存曲の譜面を変えない)',same,
    same?`${files.length}件すべて一致`:'差がある');

  // ── ② 候補ちがいは、ちゃんと別の譜面になる ────────────────────────────────
  const one=path.join(tmp,'one');
  ok('variant 1 で生成できる',generate(1,one));
  const laneSeq=dir=>{
    const chart=JSON.parse(fs.readFileSync(path.join(dir,'monster-hero-theme-v3-chart-master.json'),'utf8'));
    return (chart.notes||[]).map(note=>note.subLane!==undefined?note.subLane:note.lane);
  };
  const a=laneSeq(zero),b=laneSeq(one);
  const differing=a.filter((value,index)=>value!==b[index]).length;
  // 下限は最新リビジョンで測った値から(2026-10-12: Rev.30 の MASTER で 33/556=5.9%。フレーズの写しで繰り返しの小節が候補ちがいでもそろうため。
  // 一覧の Rev.21 で作っていたころは 351/553 だった)。半分の3%を下回ったら、候補が分かれなくなったと見る
  ok('候補ちがいで譜面が実際に変わる',differing>=a.length*.03,
    `${differing}/${a.length}ノーツが違う`);
  // ノーツの数は音源で決まる(候補ちがいで譜面を作り直しても、拾う音は同じ)。
  // ただし**譜面の形に乗って決まる段**があるので、候補ごとに少しちがう。
  //   ・同時押さえ / 同時スライド / 分岐・合流 … 置ける場所の数が形で変わる
  //   ・指の本数と叩き直しの間隔 … 落ちる打点の数が形で変わる
  // 実測は 620/622(2026-09-12) → 叩き直しの下限を入れたあと 624/617。
  // 「候補ちがいで密度そのものが変わる」のは行きすぎなので、2%までに抑える。
  const countGap=Math.abs(a.length-b.length);
  const allowed=Math.max(6,Math.round(a.length*.02));
  ok('ノーツの数はほぼ変わらない(音源で決まるので。見せ場と指の都合のぶんだけ動く)',
    countGap<=allowed,`${a.length} と ${b.length}（差 ${countGap} / 許容 ${allowed}）`);

  // ── ③ 採点して順位が付く ──────────────────────────────────────────────────
  const judged=spawnSync('node',[path.join(ROOT,'tools/mode/rhythm-chart-v3-candidates.js'),
    '--count','6'],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<26});
  ok('候補を作って採点できる',judged.status===0,(judged.stderr||'').split('\n')[0]);
  const out=judged.stdout||'';
  const totals=[...out.matchAll(/^\s+[★ ]\s*v(\d+)\s+(\d+\.\d)/gm)].map(m=>({v:Number(m[1]),total:Number(m[2])}));
  ok('候補ぜんぶの点数が出る',totals.length>=6,`${totals.length}件`);
  if(totals.length>=2){
    const spread=Math.max(...totals.map(t=>t.total))-Math.min(...totals.map(t=>t.total));
    // ★候補がどれも同じ点数だと、選ぶ意味が無い。
    //   種だけを変えていたときは差が0.2点しか出なかったので、好み(prefer)も変えている
    // ★版6(2026-09-26)からは、フリック・同時押しの場所を音の性格で決めるので、候補の違いはレーンの並びだけになり、
    //   どの候補も高い点に寄る(実測 monster_hero_theme 0.6点・dullahan 1.4点。版5では1点以上)。
    //   「種だけ」の0.2点とは見分けられる 0.5点を下限にする
    ok('候補どうしに点数の差が付く(選ぶ意味がある)',spread>=.5,`いちばん上と下で ${spread.toFixed(1)}点`);
  }
  ok('勝った候補が1つ決まる',/勝った候補: v\d+/.test(out),
    (out.match(/勝った候補: v\d+（合計 [\d.]+）/)||[])[0]||'');
  ok('押せない箇所がある候補は失格にする',/失格（押せない箇所あり）|押せない\s*$/m.test(out)||!/\d+件/.test(out),
    (out.match(/失格（押せない箇所あり）: .*/)||['失格は今回なし'])[0]);
  ok('ランタイムへ勝手に反映しない',
    out.includes('ランタイムへは反映しません')&&!out.includes('rhythm-mode.js へ書き'));
  // ④ 生成と採点だけを子プロセス内で固定し、選考・表示・コピーは実際のCLIを通す。
  function fixture(){
    const fs=require('fs'),path=require('path');
    const quality=require('./rhythm-chart-quality-report.js');
    require('child_process').spawnSync=(_,args)=>{
      const dir=args[args.indexOf('--output-dir')+1];
      fs.writeFileSync(path.join(dir,'chart.json'),JSON.stringify(path.basename(dir)));
      return {status:0};
    };
    quality.reportFor=(_,{dir})=>{
      const first=path.basename(dir)==='v0';
      const scores=Object.fromEntries(quality.AXES.map(axis=>[axis,first?100:90]));
      const difficulties={};
      for(const d of ['EASY','NORMAL','HARD','EXPERT','MASTER']){
        if(process.argv[1]==='missing'&&first&&d==='MASTER')continue;
        const blocked=process.argv[1]==='blocked'&&d===(first?'HARD':'EXPERT');
        const issues=blocked?[{severity:'impossible',timeMs:1234,type:'同時押し',detail:'近すぎる'}]:[];
        difficulties[d]={scores,gate:{impossible:issues.length},hand:{issues}};
      }
      return {difficulties};
    };
    require('./rhythm-chart-v3-candidates.js');
  }
  const trial=name=>{
    const dir=path.join(tmp,name);
    fs.mkdirSync(dir);
    const run=spawnSync(process.execPath,['-e',`(${fixture.toString()})()`,name,
      '--count','2','--write','--input-dir',dir],{cwd:__dirname,encoding:'utf8'});
    return {dir,status:run.status,log:run.stdout+run.stderr};
  };
  const blocked=trial('blocked');
  ok('全部失格なら勝者なし・終了コード1で何も書き出さない',
    blocked.status===1&&!/★|勝った候補/.test(blocked.log)&&fs.readdirSync(blocked.dir).length===0);
  ok('失格の理由を候補・難易度・時刻ごとに表示する',
    blocked.log.includes('v0 HARD: 押せない箇所 1件')&&blocked.log.includes('v1 EXPERT: 押せない箇所 1件')
    &&(blocked.log.match(/1234ms 同時押し 近すぎる/g)||[]).length===2);

  // ⑤ 残り4難易度が満点でも、5難易度そろった候補だけが勝てる。
  const missing=trial('missing');
  ok('測れなかった難易度を表示し、部分平均を出さない',
    missing.log.includes('v0  測れなかった難易度: MASTER')&&!/v0\s+\d+\.\d/.test(missing.log));
  const written=path.join(missing.dir,'chart.json');
  ok('全難易度を採点できた候補を書き出す',missing.status===0&&missing.log.includes('勝った候補: v1')
    &&fs.existsSync(written)&&fs.readFileSync(written,'utf8')==='"v1"');
}finally{
  fs.rmSync(tmp,{recursive:true,force:true});
}
console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
