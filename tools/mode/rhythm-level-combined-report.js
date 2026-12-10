#!/usr/bin/env node
// 刻み(節を含む)を合算したときの Lv. の前後一覧(2026-12-10 r1210-086・社長「管理的には合算で考えてね」「Lv. の計算も合算に」)。
//
//   node tools/mode/rhythm-level-combined-report.js              # 要約(差の大きい順の上位・逆転・ボス曲)
//   node tools/mode/rhythm-level-combined-report.js --md <file>  # 全曲・全難易度の一覧を Markdown で書き出す
//   node tools/mode/rhythm-level-combined-report.js --weight .5  # 刻み1つの重み(既定は rhythm-chart-level.js の TICK_WORK=1)
//
// 読むだけ。譜面にも表示の Lv. にも触らない(社長が一覧を見て OK するまで、ゲームに出る Lv. は変えない)。
// 【合算後の表示案の出し方】
//   ・式の値がそのまま出ている譜面 … 刻みを足して測った式の値
//   ・社長の値・固定の値が出ている譜面(LEVEL_OVERRIDES・HELL の固定など。式の値と表示が違うもの)
//       … 社長が決めた「式からのずれ」を残すため、表示 × (合算の生の値 ÷ 今の生の値)
//   ・最後に、同じ曲の中で上の難易度が下の難易度以下にならないように +1 する(songLevels と同じ決まり)
'use strict';
const fs=require('fs'),path=require('path');
const L=require('./rhythm-chart-level.js');
const H=require('./rhythm-hell-level.js');
const ROOT=path.resolve(__dirname,'..','..');
const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
const weight=Number.isFinite(Number(argOf('--weight')))?Number(argOf('--weight')):L.TICK_WORK;
const altWeight=Number.isFinite(Number(argOf('--alt')))?Number(argOf('--alt')):.5;
// 案C: 動かない帯(HOLD)の刻みは半分・動く帯(SLIDE・CHAIN SLIDE)の刻みは1つぶん
const kindWeight=Object.freeze({HOLD:.5,SLIDE:1,CHAIN:1});
const mdOut=argOf('--md');
const DIFFS=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];

const rt=L.loadRuntimeSongs();
// ボス曲の印(曲のジャンルは 13-bgm-and-rhythm-settings.jsx の RHYTHM_SONG_GENRE_TAGS の1か所で決まる)
const genreSrc=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'),'utf8');
const genreBlock=(genreSrc.match(/const RHYTHM_SONG_GENRE_TAGS = Object\.freeze\(\{([\s\S]*?)\n\}\);/)||[])[1]||'';
const BOSS=new Set([...genreBlock.matchAll(/^\s*'?([A-Za-z0-9_]+)'?:\s*Object\.freeze\(\[[^\]]*'boss'/gm)].map(m=>m[1]));

const rows=[];
for(const songId of rt.RHYTHM_DEMO_SONG_IDS){
  const song=rt.RHYTHM_SONGS.find(s=>s.songId===songId);if(!song)continue;
  const formula=L.levelFormulaFor(songId);
  for(const d of DIFFS){
    const hell=d==='HELL';
    const chart=hell?rt.RHYTHM_HELL_CHARTS[songId]:song.difficulties[d];
    if(!chart||!Array.isArray(chart.notes)||!chart.notes.length)continue;
    const ticks=rt.chartTickList(songId,chart,d);
    // HELL の表示は試作の枠(〜_hell_debug)の名前で測った値なので v3。地上の5難易度は曲ごとの測り方
    const f=hell?'v3':formula;
    const before=L.chartLevel(chart,{formula:f});if(!before.strain)continue;
    const after=L.chartLevel(chart,{formula:f,ticks,tickWork:weight});
    const alt=L.chartLevel(chart,{formula:f,ticks,tickWork:altWeight});
    const kindC=L.chartLevel(chart,{formula:f,ticks,tickWork:kindWeight});
    const shown=Number(chart.level)||0;
    const pinned=shown!==before.level; // 式の値と表示が違う(社長の値・固定・難易度の順の +1)
    const ratio=after.strain.raw/before.strain.raw,altRatio=alt.strain.raw/before.strain.raw,cRatio=kindC.strain.raw/before.strain.raw;
    const scaled=r=>Math.max(1,Math.round(shown*r));
    let v4=null;
    if(hell&&L.chartHasSky(chart)){const a=H.hellLevel(chart),b=H.hellLevel(chart,{ticks});if(a&&b)v4={before:a.level,after:b.level};}
    rows.push({songId,title:song.displayName+(song.subtitle?` ${song.subtitle}`:''),d,boss:BOSS.has(songId),
      notes:chart.notes.length,ticks:ticks.length,tickShare:ticks.length/(chart.notes.length+ticks.length),
      shown,formulaBefore:before.level,formulaAfter:after.level,pinned,ratio,
      holdTicks:ticks.filter(t=>t.kind==='HOLD').length,
      next:pinned?scaled(ratio):after.level,nextAlt:pinned?scaled(altRatio):alt.level,nextC:pinned?scaled(cRatio):kindC.level,v4});
  }
}
// 同じ曲の中で、上の難易度が下の難易度以下にならないように(songLevels と同じ決まり)
const bySong=new Map();for(const r of rows){if(!bySong.has(r.songId))bySong.set(r.songId,[]);bySong.get(r.songId).push(r);}
for(const list of bySong.values())for(const key of ['next','nextAlt','nextC']){let prev=0;for(const r of list){if(r[key]<=prev)r[key]=prev+1;prev=r[key];}}
for(const r of rows){r.delta=r.next-r.shown;r.deltaAlt=r.nextAlt-r.shown;r.deltaC=r.nextC-r.shown;}

const PLANS=[['next','A 合算(刻み=1)'],['nextAlt',`B 刻みを${altWeight}`],['nextC','C 動かない帯の刻みだけ0.5']];
const planKey=({A:'next',B:'nextAlt',C:'nextC'})[String(argOf('--plan')||'A').toUpperCase()]||'next';
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN;};
const pct=v=>`${Math.round(v*100)}%`,sign=v=>(v>0?'+':'')+v;
// --- 逆転: 同じ難易度の中で、今は A<B なのに合算後 A>B になる組(はっきり=2以上ひっくり返る) ---
const inversionsOf=key=>{const out=[];for(const d of DIFFS){const list=rows.filter(r=>r.d===d);
  for(const a of list)for(const b of list)if(a.shown<b.shown&&a[key]>b[key])out.push({d,low:a,high:b,gap:a[key]-b[key]});}
  return out.sort((x,y)=>y.gap-x.gap||(y.low[key]-y.low.shown)-(x.low[key]-x.low.shown));};
// --- 曲の中の逆転(式の値。表示は +1 の決まりで逆転しない) ---
const songInversions=[];
for(const list of bySong.values())for(let i=1;i<list.length;i++){const a=list[i-1],b=list[i];
  if(b.d!=='HELL'&&a.formulaAfter>b.formulaAfter)songInversions.push(`${a.title} ${a.d} ${a.formulaAfter} > ${b.d} ${b.formulaAfter}`);}
// --- 新しい曲(CHAIN SLIDE の入った作り方)の上がり方: 公開の新しい順に12曲。新曲 MŪ の目標の目安 ---
const recentIds=rt.RHYTHM_DEMO_SONG_IDS.slice(-12);
const MU_TARGET={EASY:13,NORMAL:18,HARD:25,EXPERT:37,MASTER:51,HELL:76};
const ratioOf=(key,d,filter=()=>true)=>median(rows.filter(r=>r.d===d&&filter(r)).map(r=>r[key]/Math.max(1,r.shown)));

if(mdOut){
  const out=[];
  out.push('# 全曲・全難易度の Lv. 今と合算後(r1210-086)','');
  out.push('作り方: `node tools/mode/rhythm-level-combined-report.js --md <file>`(読むだけ。ゲームに出る Lv. は変えていない)','');
  out.push('- 今 … ゲームに出ている Lv.(社長の値・固定を含む)。★ … 今の表示が式の値と違う譜面(社長の値・固定)。合算後は「今の表示 × 刻みで増えた割合」');
  out.push(`- A … 刻み1つ=ノーツ1つ(そのままの合算)。B … 刻み1つ=${altWeight}。C … 動かない帯(HOLD)の刻みだけ0.5・動く帯(SLIDE・CHAIN SLIDE)は1`);
  out.push('- 刻み … 帯の途中のコンボ(CHAIN SLIDE の節を含む)。曲えらびの「+ 刻み◯」と同じ数。👑 … ボス曲','');
  out.push('| 曲 | 難易度 | ノーツ | 刻み(うちHOLD) | 今 | A | B | C |','|---|---|---:|---:|---:|---:|---:|---:|');
  const cell=(r,k)=>`${r[k]}${r[k]!==r.shown?`(${sign(r[k]-r.shown)})`:''}`;
  for(const r of rows)out.push(`| ${r.boss?'👑 ':''}${r.title} | ${r.d} | ${r.notes} | ${r.ticks}(${r.holdTicks}) | ${r.shown}${r.pinned?'★':''} | ${cell(r,'next')} | ${cell(r,'nextAlt')} | ${cell(r,'nextC')} |`);
  fs.writeFileSync(path.resolve(mdOut),out.join('\n')+'\n');
  console.log(`書き出しました: ${mdOut}(${rows.length}譜面)`);
}
console.log(`${rows.length}譜面(公開中 ${bySong.size}曲)`);
console.log('案 | 変わる譜面 | 差の最大 | +4以上 | はっきりした逆転(2以上) | 難易度ごとの上がり方の中央(E/N/H/EX/M/HELL)');
for(const [key,label] of PLANS){const inv=inversionsOf(key);
  console.log(`${label} | ${rows.filter(r=>r[key]!==r.shown).length} | +${Math.max(...rows.map(r=>r[key]-r.shown))} | ${rows.filter(r=>r[key]-r.shown>=4).length} | ${inv.filter(x=>x.gap>=2).length}組(1の逆転 ${inv.filter(x=>x.gap<2).length}) | ${DIFFS.map(d=>'×'+ratioOf(key,d).toFixed(2)).join(' ')}`);}
console.log('\n新曲 MŪ の目標(今の測り方)→ 合算の目安(新しい12曲の上がり方の中央を掛けた値)');
for(const [key,label] of PLANS)console.log(`  ${label}: ${DIFFS.map(d=>`${d} ${MU_TARGET[d]}→${Math.round(MU_TARGET[d]*ratioOf(key,d,r=>recentIds.includes(r.songId)))}`).join(' / ')}`);
const label=PLANS.find(p=>p[0]===planKey)[1];
console.log(`\n【${label}】差の大きい順(上位12)`);
for(const r of rows.slice().sort((a,b)=>(b[planKey]-b.shown)-(a[planKey]-a.shown)).slice(0,12))
  console.log(`  ${r.title} ${r.d}: ${r.shown}${r.pinned?'★':''} → ${r[planKey]} (${sign(r[planKey]-r.shown)}) ノーツ${r.notes}+刻み${r.ticks}(うちHOLD ${r.holdTicks}・割合 ${pct(r.tickShare)})`);
const inv=inversionsOf(planKey);
console.log(`\n【${label}】はっきりした逆転(同じ難易度で2以上ひっくり返る): ${inv.filter(x=>x.gap>=2).length}組`);
for(const x of inv.filter(x=>x.gap>=2).slice(0,12))console.log(`  ${x.d}: ${x.low.title} ${x.low.shown}→${x.low[planKey]} が ${x.high.title} ${x.high.shown}→${x.high[planKey]} を越える`);
console.log(`\n同じ曲の中の逆転(A の式の値。表示は +1 の決まりで逆転しない): ${songInversions.length}件 ${songInversions.slice(0,6).join(' / ')}`);
console.log(`\n【${label}】ボス曲`);
for(const d of ['MASTER','HELL']){const list=rows.filter(r=>r.boss&&r.d===d);
  console.log(`  ${d} 今: ${list.slice().sort((a,b)=>a.shown-b.shown).map(r=>`${r.title} ${r.shown}`).join(' < ')}`);
  console.log(`  ${d} 後: ${list.slice().sort((a,b)=>a[planKey]-b[planKey]).map(r=>`${r.title} ${r[planKey]}`).join(' < ')}`);}
const hellV4=rows.filter(r=>r.v4);
if(hellV4.length)console.log(`\nHELL の参考値(v4・手ごとに測る・A): 上がり方の中央 ${sign(median(hellV4.map(r=>r.v4.after-r.v4.before)))}・最大 ${sign(Math.max(...hellV4.map(r=>r.v4.after-r.v4.before)))}`);
if(argOf('--json'))fs.writeFileSync(path.resolve(argOf('--json')),JSON.stringify(rows.map(({v4,...r})=>({...r,v4})),null,0));
