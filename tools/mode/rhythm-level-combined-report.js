#!/usr/bin/env node
// 刻み(節を含む)の合算と、スライド・CHAIN SLIDE の動きの難しさを入れたときの Lv. の前後一覧
// (2026-12-10 r1210-086・社長「管理的には合算で考えてね」「Lv. の計算も合算に」「そもそもスライドを難易度にいれてないのもおかしいね」「チェインスライドもちゃんと入れてね」)。
//
//   node tools/mode/rhythm-level-combined-report.js                  # 要約(案ごとの数・差の大きい順・逆転・ボス曲・MŪ の目安・社長の値との近さ)
//   node tools/mode/rhythm-level-combined-report.js --plan B+normal  # 詳しく見る案(A・B・C・B+mild・B+normal・B+strong)
//   node tools/mode/rhythm-level-combined-report.js --md <file>      # 全曲・全難易度の表を Markdown で書き出す
//   node tools/mode/rhythm-level-combined-report.js --shapes         # CHAIN SLIDE の12の形(試しの譜面)の重さ
//
// 読むだけ。譜面にも表示の Lv. にも触らない(社長が一覧を見て OK するまで、ゲームに出る Lv. は変えない)。
// 【合算後の表示案の出し方】
//   ・式の値がそのまま出ている譜面 … 案の式の値
//   ・式の値と表示が違う譜面(社長の値・固定・難易度の順の +1) … 表示 × (案の生の値 ÷ 今の生の値)。社長が決めた「式からのずれ」を残す
//   ・最後に、同じ曲の中で上の難易度が下の難易度以下にならないように +1 する(songLevels と同じ決まり)
'use strict';
const fs=require('fs'),path=require('path');
const L=require('./rhythm-chart-level.js');
const H=require('./rhythm-hell-level.js');
const {HAND_MODEL}=require('./rhythm-hand-model.js');
const ROOT=path.resolve(__dirname,'..','..');
const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
const DIFFS=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
const KIND_C=Object.freeze({HOLD:.5,SLIDE:1,CHAIN:1});
// 案: 刻みの重み(tick)とスライドの動きの強さ(slide)
const PLANS=Object.freeze([
  {id:'A',label:'A 刻み=1',tick:1,slide:null},
  {id:'B',label:'B 刻み=0.5',tick:.5,slide:null},
  {id:'C',label:'C HOLD の刻みだけ0.5',tick:KIND_C,slide:null},
  {id:'B+mild',label:'B+スライド控えめ',tick:.5,slide:'mild'},
  {id:'B+normal',label:'B+スライドふつう',tick:.5,slide:'normal'},
  {id:'B+strong',label:'B+スライド強め',tick:.5,slide:'strong'},
]);
const planId=String(argOf('--plan')||'B+normal');
const pctf=v=>`${Math.round(v*100)}%`,sign=v=>(v>0?'+':'')+v;
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN;};

// --- CHAIN SLIDE の12の形(試しの譜面)の重さ ---
if(args.includes('--shapes')){
  const dir=path.join(ROOT,'docs/progress/chain-slide-shapes-2026-12-10/notes');
  const catalog=require('./rhythm-chart-chain-shapes.js').CHAIN_SHAPE_CATALOG;
  console.log('形 | 長さ | 節 | 今の式の足し分(帯の頭) | 控えめ | ふつう | 強め | 内訳(ふつう)');
  for(const shape of catalog){
    const file=path.join(dir,`${shape.id}.json`);if(!fs.existsSync(file))continue;
    const notes=JSON.parse(fs.readFileSync(file,'utf8')).notes;
    const start=Math.min(...notes.map(n=>n.timeMs)),end=Math.max(...notes.map(n=>n.endTimeMs||n.timeMs));
    // 今の式の足し分: SLIDE の頭に足す 折り返し0.2×回数(最大0.8)+いちばん速い区間の速さ(最大0.9)
    const old=notes.filter(n=>n.type==='SLIDE').reduce((a,n)=>{let turns=0,last=0,fast=0;
      for(const sg of L.slideSegments(n)){if(sg.dir&&last&&sg.dir!==last)turns++;if(sg.dir)last=sg.dir;fast=Math.max(fast,sg.speed);}
      return a+Math.min(L.WORK.slideTurnMax,turns*L.WORK.slideTurn)+Math.min(L.WORK.slideTrackMax,L.WORK.slideTrack*fast/HAND_MODEL.laneSpeedComfort);},0);
    const sum=k=>L.slideMotionWorks(notes,L.SLIDE_MOTION_PRESETS[k]).works.reduce((a,b)=>a+b.work,0);
    const count=L.slideMotionWorks(notes,L.SLIDE_MOTION_PRESETS.normal).count;
    console.log(`${shape.name} | ${end-start}ms | ${notes.reduce((a,n)=>a+(n.nodeMs||[]).length,0)} | ${old.toFixed(2)} | ${sum('mild').toFixed(2)} | ${sum('normal').toFixed(2)} | ${sum('strong').toFixed(2)} | `
      +Object.entries(count).filter(([,v])=>v).map(([k,v])=>`${k}${v}`).join(' '));
  }
  process.exit(0);
}

const rt=L.loadRuntimeSongs();
const genreSrc=require('./song-files/tracks').settings(fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'),'utf8'));
const genreBlock=(genreSrc.match(/const RHYTHM_SONG_GENRE_TAGS = Object\.freeze\(\{([\s\S]*?)\n\}\);/)||[])[1]||'';
const BOSS=new Set([...genreBlock.matchAll(/^\s*'?([A-Za-z0-9_]+)'?:\s*Object\.freeze\(\[[^\]]*'boss'/gm)].map(m=>m[1]));

const rows=[];
for(const songId of rt.RHYTHM_DEMO_SONG_IDS){
  const song=rt.RHYTHM_SONGS.find(s=>s.songId===songId);if(!song)continue;
  for(const d of DIFFS){
    const hell=d==='HELL';
    const chart=hell?rt.RHYTHM_HELL_CHARTS[songId]:song.difficulties[d];
    if(!chart||!Array.isArray(chart.notes)||!chart.notes.length)continue;
    const ticks=rt.chartTickList(songId,chart,d);
    // HELL の表示は試作の枠(〜_hell_debug)の名前で測った値なので v3。地上の5難易度は曲ごとの測り方
    const f=hell?'v3':L.levelFormulaFor(songId);
    const before=L.chartLevel(chart,{formula:f,combined:false});if(!before.strain)continue;
    const shown=Number(chart.level)||0,pinned=shown!==before.level;
    const slides=chart.notes.filter(n=>n.type==='SLIDE'),chains=slides.filter(n=>Array.isArray(n.nodeMs)&&n.nodeMs.length);
    const row={songId,title:song.displayName+(song.subtitle?` ${song.subtitle}`:''),d,boss:BOSS.has(songId),notes:chart.notes.length,
      ticks:ticks.length,holdTicks:ticks.filter(t=>t.kind==='HOLD').length,slides:slides.length,chains:chains.length,
      slideShare:slides.length/chart.notes.length,shown,formulaBefore:before.level,pinned,plan:{},formula:{}};
    for(const p of PLANS){
      const after=L.chartLevel(chart,{formula:f,ticks,tickWork:p.tick,slide:p.slide});
      row.formula[p.id]=after.level;
      row.plan[p.id]=pinned?Math.max(1,Math.round(shown*after.strain.raw/before.strain.raw)):after.level;
    }
    if(hell&&L.chartHasSky(chart)){const pl=PLANS.find(p=>p.id===planId)||PLANS[4];
      const a=H.hellLevel(chart,{combined:false}),b=H.hellLevel(chart,{ticks,tickWork:pl.tick,slide:pl.slide});if(a&&b)row.v4={before:a.level,after:b.level};}
    rows.push(row);
  }
}
const bySong=new Map();for(const r of rows){if(!bySong.has(r.songId))bySong.set(r.songId,[]);bySong.get(r.songId).push(r);}
for(const list of bySong.values())for(const p of PLANS){let prev=0;for(const r of list){if(r.plan[p.id]<=prev)r.plan[p.id]=prev+1;prev=r.plan[p.id];}}

const inversionsOf=id=>{const out=[];for(const d of DIFFS){const list=rows.filter(r=>r.d===d);
  for(const a of list)for(const b of list)if(a.shown<b.shown&&a.plan[id]>b.plan[id])out.push({d,low:a,high:b,gap:a.plan[id]-b.plan[id]});}
  return out.sort((x,y)=>y.gap-x.gap||(y.low.plan[id]-y.low.shown)-(x.low.plan[id]-x.low.shown));};
const recentIds=rt.RHYTHM_DEMO_SONG_IDS.slice(-12);
const MU_TARGET={EASY:13,NORMAL:18,HARD:25,EXPERT:37,MASTER:51,HELL:76};
const ratioOf=(id,d,filter=()=>true)=>median(rows.filter(r=>r.d===d&&filter(r)).map(r=>r.plan[id]/Math.max(1,r.shown)));
// 社長が遊んで決めた値(LEVEL_OVERRIDES)の譜面に、式の値がどれだけ近づくか
const overrideRows=rows.filter(r=>{const o=L.LEVEL_OVERRIDES[r.songId];return o&&Number.isFinite(o[r.d])&&o[r.d]===r.shown;});
const closeness=id=>{const before=overrideRows.map(r=>Math.abs(r.formulaBefore-r.shown)),after=overrideRows.map(r=>Math.abs(r.formula[id]-r.shown));
  return {before:before.reduce((a,b)=>a+b,0)/before.length,after:after.reduce((a,b)=>a+b,0)/after.length};};

if(argOf('--md')){
  const out=[],cols=['A','B','B+mild','B+normal','B+strong'];
  out.push('| 曲 | 難易度 | ノーツ | 刻み | スライド(うちCHAIN) | 今 | 刻みA | 刻みB | B+控えめ | B+ふつう | B+強め |','|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  const cell=(r,k)=>`${r.plan[k]}${r.plan[k]!==r.shown?`(${sign(r.plan[k]-r.shown)})`:''}`;
  for(const r of rows)out.push(`| ${r.boss?'👑 ':''}${r.title} | ${r.d} | ${r.notes} | ${r.ticks} | ${r.slides}(${r.chains}) | ${r.shown}${r.pinned?'★':''} | ${cols.map(k=>cell(r,k)).join(' | ')} |`);
  fs.writeFileSync(path.resolve(argOf('--md')),out.join('\n')+'\n');
  console.log(`書き出しました: ${argOf('--md')}(${rows.length}譜面)`);
}
console.log(`${rows.length}譜面(公開中 ${bySong.size}曲)。CHAIN SLIDE は ${rows.filter(r=>r.chains).length}譜面に ${rows.reduce((a,r)=>a+r.chains,0)}本`);
console.log('案 | 変わる譜面 | 差の最大 | +4以上 | はっきりした逆転(2以上) | 上がり方の中央 E/N/H/EX/M/HELL | 社長の値との差の平均(式の値・今→案)');
for(const p of PLANS){const inv=inversionsOf(p.id),c=closeness(p.id);
  console.log(`${p.label} | ${rows.filter(r=>r.plan[p.id]!==r.shown).length} | +${Math.max(...rows.map(r=>r.plan[p.id]-r.shown))} | ${rows.filter(r=>r.plan[p.id]-r.shown>=4).length} | ${inv.filter(x=>x.gap>=2).length}組 | ${DIFFS.map(d=>'×'+ratioOf(p.id,d).toFixed(2)).join(' ')} | ${c.before.toFixed(1)}→${c.after.toFixed(1)}(${overrideRows.length}譜面)`);}
console.log('\n新曲 MŪ の目標(今の測り方 E13/N18/H25/EX37/M51/HELL76)→ 合算の目安(新しい12曲の上がり方の中央を掛けた値)');
for(const p of PLANS)console.log(`  ${p.label}: ${DIFFS.map(d=>Math.round(MU_TARGET[d]*ratioOf(p.id,d,r=>recentIds.includes(r.songId)))).join('/')}`);
const plan=PLANS.find(p=>p.id===planId)||PLANS[4];
// スライドの多い譜面 … 同じ難易度の中で、スライドの数が多いほうから4分の1
const slideHeavy=new Set(DIFFS.flatMap(d=>{const list=rows.filter(r=>r.d===d).sort((a,b)=>b.slides-a.slides);return list.slice(0,Math.ceil(list.length/4));}));
console.log(`\n【${plan.label}】スライドの多い譜面(同じ難易度でスライドの数が上から4分の1)で、上がり方の大きい順(上位10)`);
for(const r of rows.filter(r=>slideHeavy.has(r)).sort((a,b)=>(b.plan[plan.id]-b.shown)-(a.plan[plan.id]-a.shown)||b.slideShare-a.slideShare).slice(0,10))
  console.log(`  ${r.title} ${r.d}: ${r.shown}${r.pinned?'★':''} → 刻みB ${r.plan.B} → ${r.plan[plan.id]} (${sign(r.plan[plan.id]-r.shown)}) スライド${r.slides}(${pctf(r.slideShare)})・刻み${r.ticks}`);
console.log(`\n【${plan.label}】差の大きい順(上位10)`);
for(const r of rows.slice().sort((a,b)=>(b.plan[plan.id]-b.shown)-(a.plan[plan.id]-a.shown)).slice(0,10))
  console.log(`  ${r.title} ${r.d}: ${r.shown}${r.pinned?'★':''} → ${r.plan[plan.id]} (${sign(r.plan[plan.id]-r.shown)}) スライド${r.slides}(${pctf(r.slideShare)})・刻み${r.ticks}`);
const inv=inversionsOf(plan.id).filter(x=>x.gap>=2);
console.log(`\n【${plan.label}】はっきりした逆転(同じ難易度で2以上ひっくり返る): ${inv.length}組`);
for(const x of inv.slice(0,10))console.log(`  ${x.d}: ${x.low.title} ${x.low.shown}→${x.low.plan[plan.id]} が ${x.high.title} ${x.high.shown}→${x.high.plan[plan.id]} を越える`);
console.log(`\n【${plan.label}】CHAIN SLIDE のある譜面`);
for(const r of rows.filter(r=>r.chains))console.log(`  ${r.title} ${r.d}: CHAIN ${r.chains}本 ${r.shown} → 刻みB ${r.plan.B} → ${r.plan[plan.id]}`);
console.log(`\n【${plan.label}】ボス曲`);
for(const d of ['MASTER','HELL']){const list=rows.filter(r=>r.boss&&r.d===d);
  console.log(`  ${d} 今: ${list.slice().sort((a,b)=>a.shown-b.shown).map(r=>`${r.title} ${r.shown}`).join(' < ')}`);
  console.log(`  ${d} 後: ${list.slice().sort((a,b)=>a.plan[plan.id]-b.plan[plan.id]).map(r=>`${r.title} ${r.plan[plan.id]}`).join(' < ')}`);}
console.log(`\n社長の値の譜面(式の値 今→刻みB→${plan.label})`);
for(const r of overrideRows)console.log(`  ${r.title} ${r.d}: 社長の値 ${r.shown} / 式 ${r.formulaBefore} → ${r.formula.B} → ${r.formula[plan.id]}`);
const hellV4=rows.filter(r=>r.v4);
if(hellV4.length)console.log(`\nHELL の参考値(v4・${(PLANS.find(p=>p.id===planId)||PLANS[4]).label}): 上がり方の中央 ${sign(median(hellV4.map(r=>r.v4.after-r.v4.before)))}・最大 ${sign(Math.max(...hellV4.map(r=>r.v4.after-r.v4.before)))}`);
if(argOf('--json'))fs.writeFileSync(path.resolve(argOf('--json')),JSON.stringify(rows));
