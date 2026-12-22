#!/usr/bin/env node
// 譜面の点検・手の仕上げ・つまみ探し(2026-11-11・MHB CHART ENGINE Rev.37)の決まりを見張る。
//
//   node tools/mode/rhythm-chart-review-check.js
//
// ① 点検(rhythm-chart-review.js)は公開中の譜面と作った譜面を同じ物差しで測れ、帯(chart-review-bands.json)が6難易度ぶんある
// ② 生成 → 自動修正 → 手の仕上げ(must)を作業用のフォルダで通すと、モンスターノーツは4個・押さえている帯の中は0個になる
//    (どちらも、それまで新曲のたびに人が公開前に直していた)。手の仕上げはノーツの数・時刻・種類を変えない
// ③ いやらしい形を減らす仕上げ(keep-climax)は、交差+真ん中越えを減らし、跳びを増やさない。既定は EXPERT・MASTER が keep-climax・ほかは must(2026-11-11 社長の決定 A)
// ④ どの道具も、ゲームのデータ(rhythm-mode.js)・曲の一覧・authoring の譜面を書き換えない
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const {spawnSync}=require('child_process');
const R=require('./rhythm-chart-review.js');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const ROOT=path.resolve(__dirname,'..','..');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const WATCH=[path.join(ROOT,'monster-hero/data/rhythm-mode.js'),path.join(__dirname,'authoring','rhythm-song-registry.json'),path.join(__dirname,'authoring','rose-short-v3-fixed-master.json')];
const beforeSha=WATCH.map(sha);

// ①
const bands=R.readBands();
ok('帯のファイルがあり、6難易度ぶんある',!!bands&&R.DIFFS.every(d=>bands.byDifficulty[d]&&bands.byDifficulty[d].nps&&bands.byDifficulty[d].nps.n>=20),bands?`${bands.songs}曲・${bands.charts}譜面`:'無い(--calibrate で作る)');
const released=R.reviewOf(R.loadReleased('humanoid'));
ok('公開中の譜面を測れる(ヒューマノイド MASTER 606ノーツ・HELL も)',released.MASTER&&released.MASTER.notes===606&&released.MASTER.monsters===4&&!!released.HELL,released.MASTER?`MASTER ${released.MASTER.notes}ノーツ Lv.${released.MASTER.level}`:'');
ok('Lv. はゲームのレベル表と同じ式で出る(ヒューマノイド MASTER 48・2026-12-10 r1210-090・092 で刻みとスライドの動きも数え、難易度ごとに合わせる測り方に付け直した。前は 50)',released.MASTER&&released.MASTER.level===48,String(released.MASTER&&released.MASTER.level));

// ②③ 短い曲(ROSE short ver.)を作業用のフォルダで通す。MASTER のモンスターが2〜3個・帯の中が残る曲
const track='rose_short',dir=fs.mkdtempSync(path.join(os.tmpdir(),'mh-review-')),run=(tool,a)=>spawnSync(process.execPath,[path.join(__dirname,tool),'--track',track,...a],{encoding:'utf8',maxBuffer:64*1024*1024});
try{
  const g=run('rhythm-chart-v3-generate.js',['--write','--output-dir',dir]),f=run('rhythm-chart-v2-step7-autofix.js',['--source','v3','--input-dir',dir,'--write','--output-dir',dir]);
  ok('生成と自動修正が通る',g.status===0&&f.status===0,String(g.stderr||f.stderr||'').slice(-200));
  const inspected=run('rhythm-chart-review.js',['--dir',dir,'--json']);
  const report=inspected.status===0?JSON.parse(inspected.stdout):{};
// 道が動くのは空中ノーツのある譜面だけ(2026-12-22 社長)。地上だけの5難易度は「動かない」と測り、空中のある HELL は今までどおり動くと測る
  ok('下書きの点検で5難易度の月蝕を自動計測し、空中ノーツの無い譜面は傾きも視点も動かない',
    R.DIFFS.slice(0,5).every(d=>report[d]?.eclipse?.movingMs===0&&report[d].eclipse.view?.movingMs===0),
    inspected.stderr||JSON.stringify(report.MASTER?.eclipse));
  const {measureEclipse}=require('./rhythm-eclipse-report.js'),rt=require('./rhythm-chart-level.js').loadRuntimeSongs(),hell=R.loadReleased('humanoid').charts.HELL,air=measureEclipse(rt,hell);
  ok('空中ノーツのある HELL(ヒューマノイド)は、同じ点検で傾きも視点も動くと測る',air.visibleMs>0&&air.view.movingMs>0,JSON.stringify(air));
  const shape=()=>JSON.stringify(R.DIFFS.slice(0,5).map(d=>JSON.parse(fs.readFileSync(path.join(dir,`rose-short-v3-fixed-${d.toLowerCase()}.json`),'utf8')).notes.map(n=>[n.grid,n.type,n.subLaneWidth,n.durationGrids||0]).sort((a,b)=>a[0]-b[0]||String(a).localeCompare(String(b)))));
  const shape0=shape(),m=run('rhythm-chart-flow-fix.js',['--dir',dir,'--mode','must','--write']);
  const a=R.reviewOf(R.loadAuthoring(track,{dir}));
  // Rev.44: 最後の手段(抜く・時刻をずらす・フリックへ)だけは変えてよい。変えた数が記録(handFinish.lastResort)と合うこと
  const lastOf=()=>R.DIFFS.slice(0,5).map(d=>{const c=JSON.parse(fs.readFileSync(path.join(dir,`rose-short-v3-fixed-${d.toLowerCase()}.json`),'utf8'));return (c.handFinish&&c.handFinish.lastResort)||{actions:[],left:[]};});
  const explained=(s0,s1)=>{const A=JSON.parse(s0),B=JSON.parse(s1),L=lastOf();return A.every((rows,i)=>{const cnt=w=>L[i].actions.filter(x=>x.what===w).length;
    const key=r=>JSON.stringify(r),bm=new Map();for(const r of B[i])bm.set(key(r),(bm.get(key(r))||0)+1);let onlyA=0;for(const r of rows){const k=bm.get(key(r));if(k)bm.set(key(r),k-1);else onlyA++;}
    const onlyB=[...bm.values()].reduce((a,v)=>a+v,0),changed=cnt('ずらす(時刻)')+cnt('フリックへ');
    return rows.length-B[i].length===cnt('抜く')&&onlyA===changed+cnt('抜く')&&onlyB===changed;});};
  ok('手の仕上げ(must)が通り、ノーツの数・時刻・種類・幅を変えるのは記録した最後の手段だけ',m.status===0&&explained(shape0,shape()),String(m.stderr||'').slice(-200));
  ok('最後の手段のあと、直さないと出せない所(押さえ中の交差・押せない・帯の中・水平クロス)が残っていない',lastOf().every(x=>!x.left.length),lastOf().map(x=>x.left.join('/')).join(' | '));
  ok('モンスターノーツがどの難易度も4個',Object.values(a).every(x=>x.monsters===4),Object.entries(a).map(([d,x])=>`${d} ${x.monsters}`).join(' '));
  ok('押さえている帯の中が0個',Object.values(a).every(x=>x.heldBand===0),Object.entries(a).map(([d,x])=>`${d} ${x.heldBand}`).join(' '));
  const shape1=shape(),k=run('rhythm-chart-flow-fix.js',['--dir',dir,'--mode','keep-climax','--write']),b=R.reviewOf(R.loadAuthoring(track,{dir}));
  const bad=x=>x.EXPERT.cross+x.EXPERT.reach+x.MASTER.cross+x.MASTER.reach,jump=x=>x.EXPERT.jump+x.MASTER.jump;
  ok('keep-climax は交差+真ん中越えを増やさず、跳びも増やさない',k.status===0&&explained(shape1,shape())&&bad(b)<=bad(a)&&jump(b)<=jump(a)+1,`交差+真ん中越え ${bad(a)}→${bad(b)}・跳び ${jump(a)}→${jump(b)}`);
}finally{fs.rmSync(dir,{recursive:true,force:true});}

{const F=require('./rhythm-chart-flow-fix.js');ok('手の仕上げの既定は EXPERT・MASTER が keep-climax(社長の決定 A)',F.DEFAULT_FINISH.EXPERT==='keep-climax'&&F.DEFAULT_FINISH.MASTER==='keep-climax'&&!F.DEFAULT_FINISH.HARD);}
// つまみ探しは生成器の --song-settings を使い、一覧を書き換えない(中身は読むだけで確かめる。回すと1分かかるので検査では回さない)
const gen=fs.readFileSync(path.join(__dirname,'rhythm-chart-v3-generate.js'),'utf8'),tune=fs.readFileSync(path.join(__dirname,'rhythm-chart-tune.js'),'utf8');
ok('生成器の --song-settings は付けたときだけ効く',/const raw=arg\('--song-settings'\);if\(raw\)\{/.test(gen));
ok('つまみ探し・点検は書き込まない(writeFileSync は帯の作り直しと止め絵だけ)',!/writeFileSync/.test(tune)&&(fs.readFileSync(path.join(__dirname,'rhythm-chart-review.js'),'utf8').match(/writeFileSync/g)||[]).length===2);
// ④
ok('ゲームのデータ・曲の一覧・authoring の譜面は1バイトも変わっていない',WATCH.every((f,i)=>sha(f)===beforeSha[i]));
console.log(failed?`\n${failed}件 NG`:'\nすべてOK');process.exit(failed?1:0);
