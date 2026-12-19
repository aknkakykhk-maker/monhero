// ビートクエストの技譜面を候補曲ごとに作り、全5ランクの配置・間隔・ギミックの安全性を点検する。
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const path = require('node:path');
const [trialFile, root='.', extraFile ]=process.argv.slice(2);
if(!trialFile) throw Error('使い方: node tools/mode/beat-quest-rank-trial-expansion-probe.js 試し打ちの31-debug-ui.jsx [mainの作業場所] [追加候補JSON]');
const read=(p)=>fs.readFileSync(path.resolve(root,p),'utf8');
const between=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j);};
const turn=read('monster-hero/src/parts/39-beat-quest-turn.jsx'), trial=fs.readFileSync(trialFile,'utf8');
const scroll=read('monster-hero/data/rhythm-mode.js'), lazy=scroll;
const hash=turn.match(/^const beatQuestHash = .+;$/m)[0];
const rankSource=between(trial,'const BEAT_QUEST_TRIAL_RANKS','const beatQuestTrialRankResult');
// 本体に曲選び(BEAT_QUEST_TRIAL_EXTRA_GRID・beatQuestTrialRankSong(rank, songId))が入った後は、本体の関数をそのまま使う
const integrated=rankSource.includes('const BEAT_QUEST_TRIAL_EXTRA_GRID');
const expanded=integrated ? 'const beatQuestExpanded = (rank, songId) => beatQuestTrialRankSong(rank, songId);' : rankSource.slice(rankSource.indexOf('const beatQuestTrialRankSong'))
 .replace('const beatQuestTrialRankSong = rank =>','const beatQuestExpanded = (rank, songId) =>')
 .replace("song.songId === 'sheriruth'","song.songId === songId")
 .replace('const section = base.section, beat = section.beatMs,', "const original = base.section, beat = original.beatMs, section = songId === 'sheriruth' ? original : { ...original, bars: Math.max(5, original.bars), endMs: Math.max(original.endMs, original.startMs + 20 * beat) },")
 .replace('{ ...base, notes, totalNotes:notes.length, fx }', '{ ...base, section, durationMs:Math.round(section.endMs), notes, totalNotes:notes.length, fx }')
 .replace('(k + delta) * beat', "(k + (songId !== 'sheriruth' && rank === 5 && beat < 320 && k === 5 && delta === .5 ? .375 : delta)) * beat")
 .replace('rank === 5 && k === 3', "rank === 5 && k === 3 && (songId === 'sheriruth' || beat >= 320)");

const extra = extraFile ? JSON.parse(fs.readFileSync(extraFile,'utf8')) : {};
// 本体に入った後は、本体の表(BEAT_QUEST_TRIAL_EXTRA_GRID)と候補の JSON が同じ数字かも確かめる(下で読む)
for (const [id,g] of Object.entries(extra)) {
  assert.match(id, /^[a-z0-9_]+$/);
  assert.ok(Number.isFinite(g.bpm) && g.bpm >= 125 && g.bpm <= 200, id);
  assert.ok(Number.isFinite(g.zeroMs) && g.startMs >= 8000 && g.endMs >= g.startMs + 20*60000/g.bpm + 1700, id);
  const bar = (g.startMs - g.zeroMs) / (4*60000/g.bpm);
  assert.ok(Math.abs(Math.round(bar) - bar) < .00001, id);
}
const context={};
vm.createContext(context);
vm.runInContext([
hash,between(turn,'const BEAT_QUEST_SONG_GRID','// 敵の種族 → 手下戦'),
between(turn,'const BEAT_QUEST_TURN_LEN_MS','const BEAT_QUEST_TECH_MAX'),
between(turn,'const beatQuestTechSection','// ── 技の短い譜面'),
between(turn,'const beatQuestTechFx =','// 演奏画面へ渡す'),
between(scroll,'const RHYTHM_SCROLL=', 'const RHYTHM_SKY_FX'),
between(lazy,'const MH_LAZY_NOTES_KEEP=', 'const MONSTER_HERO_EASY_DURATION_MS'),
`const beatQuestTechChart=(tech,songId)=>{const g=EXTRA_TRIAL_GRID[songId], beatMs=g?60000/g.bpm:0; const section=g?{startMs:g.startMs,endMs:g.startMs+20*beatMs,beatMs,bars:5}:beatQuestTechSection(tech,songId);return section&&{section,level:1,durationMs:Math.round(section.endMs),laneCount:6};};
const ASSISTANT_MASMON_TECHS={species:{Mocchi:[{id:'sk-0400',habit:'crit',rank:1}]}};
const EXTRA_TRIAL_GRID=${JSON.stringify(extra)}; const TRIAL_GRID={...BEAT_QUEST_SONG_GRID,...EXTRA_TRIAL_GRID};
const RHYTHM_DIFFICULTIES=[{id:'EXPERT'}]; const RHYTHM_SONGS=Object.keys(TRIAL_GRID).map(songId=>({songId,bgmTrackId:songId}));`,
rankSource,expanded, integrated ? `for (const [id,g] of Object.entries(${JSON.stringify(extra)})) { const h = BEAT_QUEST_TRIAL_EXTRA_GRID[id]; if (!h || ['bpm','zeroMs','startMs','endMs'].some(k => h[k] !== g[k])) throw Error('本体の表と候補の JSON が違う: ' + id); }` : '',
].join('\n'),context);
const run=x=>vm.runInContext(x,context);
let failures=0;
for(const id of Object.keys(extra)) assert.ok(!run(`Object.hasOwn(BEAT_QUEST_SONG_GRID, ${JSON.stringify(id)})`),'既存曲を上書きしない: '+id);
for(const song of run('Object.keys(TRIAL_GRID)')){
 const rows=[];
 for(let rank=1;rank<=5;rank++){
  const play=run(`beatQuestExpanded(${rank},${JSON.stringify(song)})`);
  const c=play.song.difficulties.EXPERT,notes=c.notes||[],side=[[],[]],at=new Map(),errors=[];
  for(const n of notes){side[Number(n.lane>=3)].push(n);at.set(n.timeMs,(at.get(n.timeMs)||0)+1);}
  let same=Infinity,cross=Infinity;
  for(const set of side)for(let i=1;i<set.length;i++){let diff=set[i].timeMs-set[i-1].timeMs; same=Math.min(same,diff);if(!!set[i].skyHeight!==!!set[i-1].skyHeight)cross=Math.min(cross,diff);}
  if(same<95)errors.push('地上同手 '+same);
  if(cross<160)errors.push('高さ切替 '+cross);
  if(Math.max(...at.values())>2)errors.push('同時押し');
  if(notes.at(-1).timeMs>c.section.endMs-c.section.beatMs+0.5)errors.push('小節の終端');
  if(play.song.playDurationMs>=run(`TRIAL_GRID[${JSON.stringify(song)}].endMs`))errors.push('音源の終端');
  context.c=c;
  if(c.scrollChanges&&run('RHYTHM_SCROLL_FX_PROBE_TRAVEL.flatMap(ms=>rhythmScrollEarlyTouches(c.scrollChanges,c.notes,ms,c.scrollGroups)).length'))errors.push('判定線を早く通過');
  const fx=(c.fx||[]).map(f=>f.kind);
  if(rank===1&&fx.length||rank===2&&notes.some(n=>n.skyHeight)||rank===3&&!fx.includes('ease')||rank===4&&!fx.includes('stop')||rank===5&&!fx.includes('backHold'))errors.push('演出');
  if(notes.length!==[26,30,37,44,55][rank-1])errors.push('ノーツ数');
  if(rank>=3&&notes.filter(n=>n.skyHeight).length<([0,0,5,10,13][rank-1]))errors.push('空中のノーツ数');
  if(errors.length)failures++;
  if(song==='sheriruth')assert.deepEqual(JSON.parse(JSON.stringify(notes)),JSON.parse(JSON.stringify(run(`beatQuestTrialRankSong(${rank}).song.difficulties.EXPERT.notes`))));
  rows.push({rank,beat:c.section.beatMs,n:notes.length,air:notes.filter(n=>n.skyHeight).length,same,cross,fx,time:[play.atMs,play.song.playDurationMs],errors});
 }
 console.log(JSON.stringify({song,rows}));
}
if(failures)process.exitCode=1;
