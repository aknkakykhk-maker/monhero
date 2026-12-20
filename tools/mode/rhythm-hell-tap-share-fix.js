// HELL のタップを9割以下にする(2026-12-05 テンポ・新曲 Thunderbolt・Almagest)。
//   rhythm-width-variety-check.js の決まり(MASTER・HELL はタップ9割以下)を、MASTER は手の仕上げ(rhythm-chart-flow-fix.js)が
//   「拍の頭の単打を音の強い順にフリックへ替える」で満たしている。HELL(rhythm-hell-mix.js が書く)にはその段が無いので、同じ直し方をここでする。
//   替えるのは: 地上のタップ(t(…))・モンスターでない・拍の頭(±12ms)・同じ時刻にほかのノーツが無い もの。位置・時刻・ノーツ数は変えない。
//   node tools/mode/rhythm-hell-tap-share-fix.js --song <曲> [--write]      書かなければ数だけ出す
// 配信中の曲には使わない(譜面を変えない決まり)。新曲の HELL を rhythm-hell-mix.js --write で書いた直後にだけ通す。
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..','..'),RUNTIME=path.join(ROOT,'monster-hero/data/rhythm-mode.js');
const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
const song=argOf('--song'),write=args.includes('--write'),LIMIT=0.895;
const {SONGS}=require('./rhythm-hell-mix.js');
const conf=SONGS[song];if(!conf){console.error('曲が rhythm-hell-mix.js の SONGS にありません: '+song);process.exit(1);}
const audio=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring',`${(conf.track||song).replace(/_/g,'-')}-v3-audio.json`),'utf8'));
const strength=t=>{let best=0;for(const o of audio.onsets)if(Math.abs(o.timeMs-t)<=30)best=Math.max(best,o.strength||0);return best;};
let src=fs.readFileSync(RUNTIME,'utf8');
const open=`// <${conf.marker}-hell-notes>`,close=`// </${conf.marker}-hell-notes>`;
const i=src.indexOf(open),j=src.indexOf(close);if(i<0||j<0){console.error('HELL の目印が見つかりません');process.exit(1);}
const block=src.slice(i,j);
const calls=[...block.matchAll(/([thfsTFS])\((\d+),([^)]*)\)/g)];
const at={};for(const c of calls){const t=+c[2];at[t]=(at[t]||0)+1;}
const isTap=c=>c[1]==='t'||c[1]==='T';
const total=calls.length;let taps=calls.filter(isTap).length;
const need=Math.max(0,Math.ceil(taps-LIMIT*total));
const cand=calls.filter(c=>{if(c[1]!=='t')return false;const a=c[3].split(',');if(Number(a[2]||0)!==0)return false;const t=+c[2];
  const off=((t-conf.zero)%conf.beat+conf.beat)%conf.beat;return (off<=12||conf.beat-off<=12)&&at[t]===1;})
  .map(c=>({c,s:strength(+c[2])})).sort((x,y)=>y.s-x.s||(+x.c[2])-(+y.c[2]));
const pick=cand.slice(0,need);
console.log(`${song} HELL: ${total}ノーツ・タップ ${(taps/total*100).toFixed(1)}% → 替える ${pick.length}個(候補 ${cand.length}) → タップ ${((taps-pick.length)/total*100).toFixed(1)}%`);
if(pick.length<need){console.error('候補が足りません');process.exit(1);}
if(write&&pick.length){let b=block;for(const {c} of pick){const a=c[3].split(',');const to=`f(${c[2]},${a[0]},${a[1]})`;if(b.split(c[0]).length!==2)throw new Error('同じ書き方が2つある: '+c[0]);b=b.replace(c[0],to);}
  src=src.slice(0,i)+b+src.slice(j);fs.writeFileSync(RUNTIME,src);console.log('書いた: '+pick.map(p=>(+p.c[2]/1000).toFixed(2)).join(' '));}
