// 第12章の通常・短縮の各譜面、音源の登録を確認する。リポジトリ直下から実行。
// node 置き場所/charts.js （第2引数に配信素材一覧か音源の一覧を指定できる）
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const dir=path.resolve('tools/mode');
const {Q,prepare,fieldOf,recommended}=require(path.join(dir,'beat-quest-measure.js'));
const chapter=fs.readFileSync(path.join(dir,'beat-quest-chapter-balance.js'),'utf8');
const profiles=new Function('Q','recommended',chapter.slice(chapter.indexOf('const lvOf'),chapter.indexOf('const rows ='))+'return PROFILES;')(Q,recommended);
const read=p=>fs.readFileSync('monster-hero/'+p,'utf8');
const list=fs.readFileSync(process.argv[2] || 'monster-hero/asset-manifest.json','utf8');
const bgm=read('src/parts/13-bgm-and-rhythm-settings.jsx');
const sounds=vm.runInNewContext(bgm.slice(bgm.indexOf('const BGM_TRACKS = ['),bgm.indexOf('const BGM_PROTO_TRACKS'))+'\nBGM_TRACKS');
const context={console, RHYTHM_LANE_COUNT:6, ALL_PLAYER_MONSTERS:{}};
const generate=vm.runInNewContext([read('data/rhythm-mode.js'),read('data/assistant-masmon-techs.js'),read('src/parts/39-beat-quest-turn.jsx'),'beatQuestTechSong'].join('\n;\n'),context);
const seen = new Set(), audio = new Map(), checks = {}, counts = {};
function inspect(label, team, boss) {
  const keys = new Set();
  const c = { ally:0, foe:0, short:0, notes:0, first:Infinity, last:0 };
  for (let tier=1;tier<=5;tier++) {
    const st=Q.beatQuestTurnStart({...team,boss,tier,progression:true});
    for (const m of [...st.members,st.foe]) {
      const foe=m===st.foe;
      for(const id of m.techs){
        const t=Q.beatQuestTechById(m.sp,id,m);
        assert(t, [label,m.sp,id].join(' '));
        for(const short of (foe?[false,true]:[false])){
          const key=JSON.stringify([boss.songId,t,tier,foe,short]);
          const done=label==='道中'?seen:keys;
          if(done.has(key))continue;
          done.add(key);
          const ts=generate(t,boss,tier,foe,Q.BEAT_QUEST_TIER_DIFF[tier],short,true);
          assert(ts && ts.chart.notes.length>0, [label,boss.songId,t.name,tier,foe,short].join(' '));
          const rec=sounds.find(x=>x.id===ts.song.bgmTrackId);
          assert(rec && list.includes(rec.src), [label,boss.songId,ts.song.bgmTrackId,rec?.src].join(' '));
          if(audio.has(boss.songId))assert.equal(audio.get(boss.songId).id,rec.id);
          audio.set(boss.songId,rec);
          for(const note of ts.chart.notes){
            assert(note.timeMs>=ts.atMs && note.timeMs<ts.song.playDurationMs, [label,boss.songId,t.name,note.timeMs,ts.atMs,ts.song.playDurationMs].join(' '));
            const end=Number(note.endTimeMs)||note.timeMs;
            assert(end>=note.timeMs && end<=ts.song.playDurationMs, [label,boss.songId,t.name,note.timeMs,end,ts.song.playDurationMs].join(' '));
            c.notes++; c.first=Math.min(c.first,note.timeMs); c.last=Math.max(c.last,end);
          }
          c[!foe?'ally':short?'short':'foe']++;
        }
      }
    }
  }
  if(c.notes){
    for(const group of [counts[label]??={},checks[boss.songId]??={}]){
      for(const k of ['ally','foe','short','notes'])group[k]=(group[k]||0)+c[k];
      group.first=Math.min(group.first??Infinity,c.first);
      group.last=Math.max(group.last||0,c.last);
    }
  }
}
for(let no=111;no<=120;no++){
  const team=prepare({field:fieldOf(no),...profiles[1].make(no)}), b=Q.beatQuestStoryBossOf(no);
  const road=new Map();
  for(let seed=1;seed<=400;seed++){
    const plan=Q.beatQuestRunPlan({party:team.party,boss:b,seed});
    for(const one of plan.slice(0,2))road.set(one.id,one);
  }
  for(const one of road.values())inspect('道中',team,one);
  if (b.phases) b.phases.forEach((part,i) => inspect('120-'+(i+1),team,{...b,...part,phase:i}));
  else inspect(''+no,team,b);
}
for(const spot of Q.BEAT_QUEST_TRAIN_SPOTS[12]){
  const no=spot.after+1,team=prepare({field:fieldOf(no),...profiles[1].make(no)});
  for(let lv=spot.lo;lv<=spot.hi;lv++)inspect(spot.name,team,Q.beatQuestTrainLord(spot,lv));
}
console.log(JSON.stringify({audio:Object.fromEntries(audio),counts,checks}));
