#!/usr/bin/env node
// 新しい作り方(分けた音の書き足し・場面の顔・句の動きの置き直し)の見張り(2026-12-22)。数秒で終わる軽い検査。譜面の作り直しはしない。
//   ① 公開中の曲に効かない(曲の一覧に印が無い・解析の置き場所へ書けない・場面の情報が無い譜面は1文字も変わらない)
//   ② 同じ入力なら毎回同じ結果  ③ 足すノーツは鳴っている音の上だけ・モンスターノーツ4個のまま・EASY に同時押しとフリックを足さない
//   ④ 場面の見分けと「自信なし」の出方  ⑤ 動きの大きさの上限と、急に変わらないこと
// 控えの曲は Rising Hope(分けた音を拾った数字だけ。音そのものは入れていない)。読むだけで、譜面・解析は書かない。
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),zlib=require('zlib'),{spawnSync}=require('child_process');
const {merge}=require('./stems/merge.js'),{scenesFor,applyFaces,sceneLines}=require('./rhythm-chart-scenes.js'),{relane}=require('./rhythm-chart-phrase-lanes.js');
let ng=0;const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'} ${name}${cond||!detail?'':` — ${detail}`}`);if(!cond)ng++;};
const A=path.join(__dirname,'authoring'),read=f=>JSON.parse(fs.readFileSync(path.join(A,f),'utf8')),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x));
const audio=read('rising-hope-v3-audio.json'),layers=read('rising-hope-v3-layers.json'),stems=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'stems/fixture-rising-hope.json.gz'))));
// ①
const songs=read('rhythm-song-registry.json').songs;
ok('公開中の曲の解析に、分けた音は書き足されていない(印 stemsV4 の無い曲)',Object.keys(songs).filter(t=>!songs[t].stemsV4).every(t=>{const f=path.join(A,`${t.replace(/_/g,'-')}-v3-audio.json`);if(!fs.existsSync(f))return true;const fd=fs.openSync(f,'r'),size=fs.fstatSync(fd).size,n=Math.min(4096,size),b=Buffer.alloc(n);fs.readSync(fd,b,0,n,size-n);fs.closeSync(fd);return !/"type":\s*"rhythm-audio-stems-v4"/.test(b.toString());}));
{const tmp=path.join(os.tmpdir(),`mh-stems-${process.pid}.json`);fs.writeFileSync(tmp,JSON.stringify(stems));const r=spawnSync(process.execPath,[path.join(__dirname,'stems/merge.js'),'--track','rising_hope','--stems',tmp,'--out',A],{encoding:'utf8'});fs.unlinkSync(tmp);ok('公開中の曲の解析の置き場所へは書けない',r.status===1&&/書かない/.test(r.stderr));}
{const c=read('rising-hope-v3-chart-master.json');ok('場面の情報が無い解析では、譜面の顔は1文字も変わらない',same(applyFaces(copy(c),audio),c));}
// ②③
const build=()=>{const r=merge(audio,layers,stems);r.audio.scenes=scenesFor(audio,layers,stems);return r;},m=build();
ok('同じ入力なら、書き足しは毎回同じ',same(build(),m));
ok('書き足しても、テンポ・区切り・もとの解析は変わらない',same(m.audio.timing,audio.timing)&&same(m.audio.structure,audio.structure)&&same(audio,read('rising-hope-v3-audio.json')));
const onsets=new Set(m.audio.onsets.map(o=>o.grid)),chords=c=>{const n={};for(const x of c.notes)n[x.grid]=(n[x.grid]||0)+1;return Object.values(n).filter(v=>v>1).length;};
for(const d of ['easy','hard','master']){const c=read(`rising-hope-v3-chart-${d}.json`),was=new Set(c.notes.map(n=>n.grid)),run=()=>relane(applyFaces(copy(c),m.audio,{minNotes:Math.round(c.notes.length*.95)}),m.audio,m.layers),x=run();
  ok(`${d}: 毎回同じ譜面になる`,same(run(),x));
  ok(`${d}: 足したノーツは鳴っている音の上だけ`,x.notes.every(n=>was.has(n.grid)||onsets.has(n.grid)),x.notes.filter(n=>!was.has(n.grid)&&!onsets.has(n.grid)).map(n=>n.grid).join(' '));
  ok(`${d}: モンスターノーツは4個のまま・ノーツは画面の中`,x.notes.filter(n=>n.monsterSlot).length===4&&x.notes.every(n=>n.type==='SLIDE'?n.slidePoints.every(p=>p.lane>=-.01&&p.lane<=5.01):n.subLane>=0&&n.subLane+n.subLaneWidth<=12));
  ok(`${d}: 使うノーツの種類は今までと同じ`,x.notes.every(n=>['TAP','HOLD','FLICK','SLIDE'].includes(n.type)));
  if(d==='easy'){ok('easy: 同時押しとフリックを足さない・下限(95%)を割らない',chords(x)<=chords(c)&&x.notes.filter(n=>n.type==='FLICK').length<=c.notes.filter(n=>n.type==='FLICK').length&&x.notes.length>=Math.round(c.notes.length*.95),`同時 ${chords(c)}→${chords(x)}・ノーツ ${c.notes.length}→${x.notes.length}`);}
  // ⑤
  const v=Object.values(x.moveSize.byBar),cap={easy:.6,hard:.75,master:2}[d];ok(`${d}: 動きの大きさは上限まで・1小節で0.25より大きく変わらない`,Math.max(...v)<=cap+.001&&v.slice(1).every((a,i)=>Math.abs(a-v[i])<=.255),`${Math.min(...v)}〜${Math.max(...v)}`);}
// ④
{const s=m.audio.scenes,at=ms=>s.byBar[audio.structure.bars.find(b=>b.endMs>ms).bar],lines=sceneLines(m.audio);
  ok('場面: 31秒からサビ・その前は盛り上がる前・56秒から最後のサビ・終わりは「終わり」',at(33000)==='chorus'&&at(28500)==='build'&&at(60000)==='final'&&at(88000)==='outro',lines.join(' / '));
  ok('見分けの境目に近い場面は「自信なし」と出る(全部ではない)',lines.some(l=>/自信なし/.test(l))&&lines.some(l=>!/自信なし/.test(l)));
  ok('曲調を人が決められる・知らない名前は止まる',scenesFor(audio,layers,stems,{style:'ballad'}).style.id==='ballad'&&(()=>{try{scenesFor(audio,layers,stems,{style:'x'});return false;}catch{return true;}})());}
// ⑥ 曲の読み取り(rhythm-song-map.js): 公開中の全曲で形がそろい、分けた音が有っても無くても同じ形・毎回同じ
{const {songMap,mapFrom}=require('./rhythm-song-map.js'),{RELEASED_TRACKS}=require('./rhythm-runtime-notes.js'),shape=o=>Object.keys(o).sort().join();
  const plain=songMap('rising_hope'),full=mapFrom('rising_hope',m.audio,m.layers),near=(a,b)=>Math.abs(a-b)<=2*4*audio.timing.beatMs+1,first=x=>x.runs.find(r=>r.scene==='chorus').startMs;
  ok('読み取り: 毎回同じ・分けた音の有無で形が同じ・最初のサビの位置がそろう',same(songMap('rising_hope'),plain)&&shape(plain)===shape(full)&&shape(plain.bars[0])===shape(full.bars[0])&&plain.source==='plain'&&full.source==='stems'&&near(first(plain),first(full)));
  ok('読み取り: 曲の id で呼んでも、トラック名と同じ',same(songMap('mf_ichika_mix'),songMap(RELEASED_TRACKS.mf_ichika_mix)));
  const bad=[...new Set(Object.values(RELEASED_TRACKS))].filter(t=>{const x=songMap(t);return !(x.bars.length&&x.drops.length&&x.runs.some(r=>r.scene==='chorus'||r.scene==='final')&&x.bars.every(b=>b.endMs>b.startMs&&b.energy>=0&&b.energy<=1&&b.scene)&&x.runs.every((r,i)=>!i||r.fromBar===x.runs[i-1].toBar+1)&&x.drops.every((d,i)=>d.size>0&&d.size<=1&&(!i||d.ms>x.drops[i-1].ms)));});
  ok('読み取り: 公開中の全曲で、小節・場面・落差・サビがそろう',!bad.length,bad.join(' '));
  // ゲームの拍(つなぎ目・ずれの曲線を入れた物)と、小節の頭の時刻が同じ
  const ctx={console};require('vm').runInNewContext(fs.readFileSync(path.join(__dirname,'../../monster-hero/data/rhythm-mode.js'),'utf8')+';this.grid=rhythmSongBeatGrid;this.at=rhythmBeatLineTime;',ctx);
  const off=[],hits=[];for(const [id,t] of Object.entries(RELEASED_TRACKS)){const x=songMap(t),g=ctx.grid(id);if(!g||x.bars.some(b=>Math.abs(b.startMs-ctx.at(g,g.zeroMs+b.bar*g.bar*g.beatMs))>1))off.push(id);
    if(!x.accents.length||x.accents.length>x.bars.length||x.accents.some((a,i)=>!(a.size>0&&a.size<=1)||(i&&a.ms<=x.accents[i-1].ms)))hits.push(id);}
  ok('読み取り: 小節の頭が、ゲームの拍と同じ時刻(つなぎ目のある曲も)',!off.length,off.join(' '));ok('読み取り: 決めの一打は1小節に1つくらいまで・時刻の順',!hits.length,hits.join(' '));}
console.log(ng?`${ng}件 NG`:'すべて合格');process.exit(ng?1:0);
