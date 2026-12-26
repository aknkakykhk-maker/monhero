// モンヒロビートの難易度 SINGULARITY(HELL と同じ譜面を、激しく動く視点で遊ぶ段・2026-12-22)を見張る。
//
//   node tools/mode/rhythm-singularity-check.js
//
// ① 動き: 配る物(monster-hero/data/rhythm-singularity.js)が、いまの譜面・型・部品から作った物と同じで、読めるようにする決まりを守っている
//    (見せ場はノーツの無い所だけ・叩く直前の動きは指1本ぶんまで・押す場所が画面の外へ出ない・ほかの曲と似すぎない・視点が飛んで見えない)
// ② 指の座標: 絵に掛けた動きの逆で、必ず元の場所へ戻る(見えている所を押せば合う)。ミラーでは左右がそっくり反対になる
// ③ 公正: 譜面・判定・刻み・相棒の数え方が HELL と同じ
// ④ 印: 公開の印が切のあいだは、どこにも出ない・ランキングへ送らない
// ⑤ 記録: HELL の記録と混ざらない。前の版の記録・この段を知らない版の読み書きで消えない(CLAUDE.md ⑦)
// ⑥ 点: コンボボーナスはクリアした時だけ・最大コンボ×100(2026-12-24 社長 r1223-170。前は×10)。ランクはボーナスを抜いた点で決まる
// ⑦ 設定: 「月蝕（固定）」と「視点演出」は、この段を出したあとも残し、HELL までの難易度に効かせる(2026-12-23 社長「傾きと固定の設定は残しとこう」)
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process');
const ROOT=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
let failed=0;const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};

// ① 動き
const script=process.argv.includes('--fast')?{status:0,stdout:'省いた'}:spawnSync(process.execPath,[path.join(__dirname,'rhythm-singularity-script.js'),'--check'],{encoding:'utf8',maxBuffer:1<<24});
ok('全曲の動きが、いまの譜面から作った物と同じで、決まりを守っている',script.status===0,((script.stdout||'').trim().split('\n')[0]||'').slice(0,300)+(script.status?'\n'+(script.stderr||'').slice(0,3000):''));

// ゲームの計算を、公開の印の入・切それぞれで読む
const load=({hell,singularity})=>{const ctx=vm.createContext({console,performance,RELEASE_FLAGS:{rhythmHell:hell}});vm.runInContext(read('monster-hero/data/rhythm-mode.js').replace(/const RHYTHM_SINGULARITY_RELEASE=(true|false);/,`const RHYTHM_SINGULARITY_RELEASE=${singularity};`).replace(/const RHYTHM_CLEAR_VIEW_RELEASE=(true|false);/,`const RHYTHM_CLEAR_VIEW_RELEASE=${singularity};`)+`
  ;globalThis.x={RHYTHM_SONGS,RHYTHM_PLAY_DIFFICULTIES,RHYTHM_SINGULARITY_SWAY,RHYTHM_HELL_CHARTS,rhythmScoredDifficultyIds,rhythmRankingDifficultyKey,parseRhythmRankingDifficultyKey,rhythmRankingCombinedMembers,
    rhythmDifficultyUnlocked,rhythmChartJudgeLevel,rhythmSlideTrackingFor,rhythmSlideCheckpointIntervalMs,rhythmChartTickCount,rhythmChartSpecialFx,rhythmComboBonusOf,rhythmBareScore,rhythmScoreForBest,rhythmRankForScore,rhythmSongDifficultyDefs,rhythmChartDifficultyId,rhythmEclipseCanMove,rhythmEclipseViewOn,rhythmPlayView:typeof rhythmPlayView==='function'?rhythmPlayView:null};`,ctx);return ctx.x;};
const on=load({hell:true,singularity:true}),off=load({hell:true,singularity:false}),songs=Object.keys(on.RHYTHM_SINGULARITY_SWAY);

// ③ 公正
const diff=[];
for(const id of songs){
  const song=on.RHYTHM_SONGS.find(s=>s.songId===id),a=song&&song.difficulties.HELL,b=song&&song.difficulties.SINGULARITY;
  if(!a||!b){diff.push(id+' 譜面が無い');continue;}
  if(a.notes!==b.notes)diff.push(id+' ノーツの並びが別の物');
  if(!(b.level>a.level))diff.push(id+` 表示の Lv.(${a.level} → ${b.level})`);
  for(const [name,f] of [['判定に使う Lv.',c=>on.rhythmChartJudgeLevel(id,c[0],c[1])],['スライドの確かめの細かさ',c=>on.rhythmSlideCheckpointIntervalMs(c[0],on.rhythmChartJudgeLevel(id,c[0],c[1]))],
    ['追従の許し',c=>on.rhythmSlideTrackingFor(c[0])],['刻みの数',c=>on.rhythmChartTickCount(song,c[1],c[0])],['その譜面だけの演出',c=>on.rhythmChartSpecialFx(id,c[0])]])
    if(JSON.stringify(f(['HELL',a]))!==JSON.stringify(f(['SINGULARITY',b])))diff.push(id+' '+name+'が HELL と違う');
}
ok(`譜面・判定・刻みが HELL と同じ(${songs.length}曲)`,songs.length>0&&!diff.length,diff.slice(0,8).join(' / '));
// ミラー・アシストで作り直した譜面でも、判定に使う Lv.(judgeLevel)が残る
const turned=(()=>{const src=read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'),at=src.indexOf('const rhythmTransformChart = ');return src.slice(at,src.indexOf('\n};',at)+3);})();
ok('ミラー・アシストの譜面も、判定は HELL の Lv. で決める',/\{\.\.\.chart\b/.test(turned));
const buddy=read('monster-hero/src/parts/33-rhythm-buddy.jsx');
ok('相棒の上手さ・慣れ・記録は HELL として数える',/const rhythmBuddyDiffOf = /.test(buddy)&&(buddy.match(/rhythmBuddyDiffOf\(/g)||[]).length>=3&&!/RHYTHM_BUDDY_DIFF_IDS = Object\.freeze\(\[[^\]]*SINGULARITY/.test(buddy));
for(const [f,re] of [['monster-hero/src/parts/18-player-rank.jsx',/BEAT_RANK_XP = [^;]*SINGULARITY: \d+/],['monster-hero/src/parts/35-raid-jack.jsx',/RAID_JACK_RHYTHM_DIFFICULTY_FACTORS = [^;]*SINGULARITY: [\d.]+/],['monster-hero/data/rhythm-event.js',/RHYTHM_EVENT_PLAY_BONUS_RATES = [^;]*SINGULARITY: [\d.]+/]])
  ok('もらえる物の表に SINGULARITY がある(無いと0になる): '+path.basename(f),re.test(read(f)));

// ④ 印
ok('公開の印は1か所だけで、本体の印はそれを読む',(read('monster-hero/data/rhythm-mode.js').match(/const RHYTHM_SINGULARITY_RELEASE=/g)||[]).length===1&&/get rhythmSingularity\(\) \{ try \{ return RHYTHM_SINGULARITY_RELEASE === true;/.test(read('monster-hero/src/parts/17-release-changelog-login-missions.jsx')));
const any=off.RHYTHM_SONGS.find(s=>s.songId===songs[0]);
ok('印が切のあいだは、どの曲にも出ない',songs.every(id=>!off.RHYTHM_SONGS.find(s=>s.songId===id).difficulties.SINGULARITY)&&!off.rhythmSongDifficultyDefs(any).some(d=>d.id==='SINGULARITY'));
ok('印が切のあいだは、数える難易度に入らず、ランキングの鍵も作らない',!off.rhythmScoredDifficultyIds().includes('SINGULARITY')&&off.rhythmRankingDifficultyKey(songs[0],'SINGULARITY',1)===null&&off.rhythmScoredDifficultyIds().includes('HELL'));
ok('HELL の印が切なら、SINGULARITY も出ない',!load({hell:false,singularity:true}).RHYTHM_SONGS.find(s=>s.songId===songs[0]).difficulties.SINGULARITY);
const key=on.rhythmRankingDifficultyKey(songs[0],'SINGULARITY',1);
ok('印を入れると、HELL と別の鍵で送る',key===`Rhythm-${songs[0]}-SINGULARITY`&&on.parseRhythmRankingDifficultyKey(key).difficultyId==='SINGULARITY'&&on.rhythmRankingCombinedMembers(songs[0]).includes(key)&&on.rhythmRankingCombinedMembers(songs[0]).includes(`Rhythm-${songs[0]}-HELL`));
const noView=Object.keys(on.RHYTHM_HELL_CHARTS).find(id=>!songs.includes(id)&&on.RHYTHM_SONGS.some(s=>s.songId===id));
ok('専用の動きが無い曲(空中のノーツが無い曲)には出ない',!noView||(!on.RHYTHM_SONGS.find(s=>s.songId===noView).difficulties.SINGULARITY&&!on.rhythmRankingCombinedMembers(noView).some(k=>k.includes('SINGULARITY'))),noView||'対象なし');
ok('その曲の MASTER を1回クリアすると開く(HARD だけでは開かない)',on.rhythmDifficultyUnlocked('a','SINGULARITY',{a:{MASTER:{clear:true}}})===true&&on.rhythmDifficultyUnlocked('a','SINGULARITY',{a:{HARD:{clear:true},EXPERT:{clear:true}}})===false&&on.rhythmDifficultyUnlocked('a','SINGULARITY',{b:{MASTER:{clear:true}}})===false);

// ⑤ 記録・⑥ 点
const settings=read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx');
const pick=name=>{const at=settings.indexOf(`const ${name} = `);return settings.slice(at,settings.indexOf('\n};',at)+3);};
const records=game=>{const ctx={RHYTHM_SONGS:game.RHYTHM_SONGS,rhythmSongDifficultyDefs:game.rhythmSongDifficultyDefs,RHYTHM_JUDGMENT_IDS:['MARVELOUS','EXCELLENT','GREAT','GOOD','BAD','MISS'],Object,Number,Math,Array,JSON,String};
  vm.runInNewContext(['normalizeRhythmBestRecord','normalizeRhythmBestRecords','mergeRhythmBestRecord'].map(pick).join('\n')+'\nthis.r={one:normalizeRhythmBestRecord,all:normalizeRhythmBestRecords,merge:mergeRhythmBestRecord};',ctx);return ctx.r;};
const R=records(on),old=records(off),id=songs[0];
const saved={[id]:{HELL:{bestScore:1001234,maxCombo:700,played:true,clear:true},SINGULARITY:{bestScore:1049000+8780,comboBonus:8780,maxCombo:878,played:true,clear:true,judgments:{MARVELOUS:900}}}};
const now=R.all(saved),kept=old.all(saved);
ok('SINGULARITY の記録とボーナスの項目が、読み直しても残る',now[id].SINGULARITY.bestScore===1057780&&now[id].SINGULARITY.comboBonus===8780&&now[id].HELL.bestScore===1001234);
ok('この段を知らない版(印が切)で読み書きしても、記録が消えない',kept[id].SINGULARITY&&kept[id].SINGULARITY.bestScore===1057780&&kept[id].SINGULARITY.comboBonus===8780);
ok('ほかの難易度の記録には、ボーナスの項目が付かない',!('comboBonus' in now[id].HELL)&&!('comboBonus' in R.one({bestScore:5,maxCombo:3})));
const better=R.merge(now[id].SINGULARITY,{score:1060000,comboBonus:9000,maxCombo:900,cleared:true,judgments:{}}),worse=R.merge(now[id].SINGULARITY,{score:900000,comboBonus:9990,maxCombo:999,cleared:true,judgments:{}});
ok('新記録ではボーナスも一緒に替わり、届かない時は前のまま',better.bestScore===1060000&&better.comboBonus===9000&&worse.bestScore===1057780&&worse.comboBonus===8780&&worse.maxCombo===999);
ok('コンボボーナスは、クリアした SINGULARITY だけ・最大コンボ×100点',on.rhythmComboBonusOf('SINGULARITY',878,true)===87800&&on.rhythmComboBonusOf('SINGULARITY',878,false)===0&&on.rhythmComboBonusOf('SINGULARITY',878)===0&&['EASY','MASTER','HELL'].every(d=>on.rhythmComboBonusOf(d,878,true)===0));
// 倍率を変える前(最大コンボ×10)の記録と混ざった時(2026-12-24 r1223-170)。足した分は記録ごとに残っているので、今の倍率で計算し直さない
{const before=now[id].SINGULARITY,run={score:1040000+on.rhythmComboBonusOf('SINGULARITY',878,true),comboBonus:on.rhythmComboBonusOf('SINGULARITY',878,true),maxCombo:878,cleared:true,judgments:{}},after=R.merge(before,run),again=R.all({[id]:{SINGULARITY:after}})[id].SINGULARITY;
  ok('前の倍率の記録は、読んでも点もボーナスも変わらず、抜いた点も前のまま',before.bestScore===1057780&&before.comboBonus===8780&&on.rhythmBareScore(before.bestScore,before)===1049000);
  ok('前の倍率の記録を今の倍率の演奏が越えたら、点とボーナスが一緒に替わる',after.bestScore===1127800&&after.comboBonus===87800&&on.rhythmBareScore(again.bestScore,again)===1040000);
  ok('クリアしなかった演奏(ボーナス無し)は、前の倍率の記録を越えない',R.merge(before,{score:1040000,maxCombo:878,cleared:false,judgments:{}}).bestScore===1057780);}
// ビートダンジョンの体力は、演奏の点で減る。ボーナスの大きい SINGULARITY を階に出さない(出すなら、抜いた点で数える)
ok('ビートダンジョンの階に SINGULARITY は出ない',!read('monster-hero/src/parts/39-rhythm-dungeon.jsx').includes("'SINGULARITY'"));
ok('ランクは、ボーナスを抜いた点で決まる(105万に届かない点に MF を付けない)',on.rhythmRankForScore(1057780)==='MF'&&on.rhythmRankForScore(on.rhythmBareScore(1057780,now[id].SINGULARITY))!=='MF'&&on.rhythmRankForScore(on.rhythmBareScore(1050000+8780,{comboBonus:8780}))==='MF'&&on.rhythmBareScore(1001234,now[id].HELL)===1001234);
// 点からランクを出す所が、全部ボーナスを抜いているか。部品を全部見る(新しい画面を足した時の抜けを見つける)。
// そのままでよいのは、ボーナスの無い点だけ: 演奏中の点・部屋の平均・難易度の満点
const bare=[];for(const f of fs.readdirSync(path.join(ROOT,'monster-hero/src/parts')).filter(x=>x.endsWith('.jsx'))){const s=read('monster-hero/src/parts/'+f);for(const m of s.matchAll(/rhythmRankForScore\(([^;]{0,60})/g)){const line=s.slice(0,m.index).split('\n').length;if(!/^(rhythmBareScore|bareScore|eventRankScore|rankScore|h\.score|average\b|rec\.bestAvg|x\.avg|d\.maxScore)/.test(m[1])&&!/^\s*(\/\/|\*|\/\*)/.test(s.split('\n')[line-1]))bare.push(f+':'+line);}}
ok('点からランクを出す画面は、全部ボーナスを抜いた点を渡している',!bare.length,bare.join(' / '));
const play=read('monster-hero/src/parts/30-rhythm-play.jsx'),multi=read('monster-hero/src/parts/77-screen-rhythm-multi.jsx');
// 演奏の途中で自己ベストと比べる所(「ベスト比」)。自己ベストはボーナス込みの点なので、比べる側も同じ種類の点にする
{const total=1000,best={bare:1031400,combo:878,score:1031400+87800},at=(n,bare,combo,alive=true)=>Math.round(on.rhythmScoreForBest('SINGULARITY',bare*n/total,Math.floor(combo*n/total),alive)-best.score*n/total);
  ok('ベスト比: 自己ベストと同じ演奏なら、曲のどこでも差が出ない',[50,250,500,777,1000].every(n=>Math.abs(at(n,best.bare,best.combo))<=100/* 1コンボの端数 = 100点まで */),[50,500,1000].map(n=>at(n,best.bare,best.combo)).join('・'));
  ok('ベスト比: 曲の終わりの差は、新記録を決める点の差と同じ',[[1031400,900],[1032000,700],[1020000,1000]].every(([bare,combo])=>at(total,bare,combo)===bare+on.rhythmComboBonusOf('SINGULARITY',combo,true)-best.score));
  ok('ベスト比: ボーナスの無い難易度と、ライフが尽きたあとは、点そのまま',['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'].every(d=>on.rhythmScoreForBest(d,987654,700,true)===987654)&&on.rhythmScoreForBest('SINGULARITY',500000,700,false)===500000);
  ok('演奏の画面のベスト比は、この点で比べている',/rhythmScoreForBest\(difficulty\.id,score,run\.maxCombo,run\.lifeDepleted!==true\)-Number\(run\.startBestScore\)/.test(play)&&!/[^\w]score-Number\(run\.startBestScore\)/.test(play));
  // 新しい表示「刃」(30-rhythm-hud-look.jsx)が入ったら、その「自己ベスト更新」と自己ベストの印も同じ決まりにする
  const blade='monster-hero/src/parts/30-rhythm-hud-look.jsx';
  if(fs.existsSync(path.join(ROOT,blade)))ok('「刃」の「自己ベスト更新」と自己ベストの印も、同じ種類の点どうしで比べている',/rhythmScoreForBest\(/.test(read(blade))&&/rhythmBareScore\(/.test(read(blade)+play.split('\n').filter(l=>l.includes('<RhythmHudScore ')).join('')),'越えたかは rhythmScoreForBest、印の場所はボーナスを抜いた自己ベスト(rhythmBareScore)で決める');
}
ok('ビートPと部屋の順位は、ボーナスを抜いた点で数える',/rhythmEventPointAwardAt\(Date\.now\(\),song\.songId,bareScore,/.test(play)&&/score: result && rhythmBareScore\(result\.score, result\)/.test(multi));

// ② 指の座標(画面の部品なしで、カメラの計算だけを動かす)
const {loadGame,readOut}=require('./singularity/game'),game=loadGame({songs:readOut().songs});
const area={querySelector:()=>null,querySelectorAll:()=>[],childElementCount:0};let far=0,asym=0,seen=0,again=0;
for(const song of songs.filter((_,i)=>i%7===0)){
  const cam=game.sg.camera(song),twin=game.sg.camera(song),mirror=game.sg.camera(song,{mirror:true}),end=game.hellChart(song).durationMs;
  for(const [w,h,lift] of [[390,797,.25],[844,390,.39]]){
    game.LIFT.ratio=game.LIFT.base=lift;game.LINE.ratio=.8;const rect={left:12,top:40,width:w,height:h};
    for(let t=1000;t<end;t+=977){
      cam.draw(area,t,rect);mirror.draw(area,t,rect);seen++;
      for(const [x,y] of [[60,300],[200,350],[330,120]]){
        const s=cam.toScreen(x,y),b=cam.toStage(s);far=Math.max(far,Math.hypot(b.x-x,b.y-y));
        const m=mirror.toScreen(2*12+w-x,y);asym=Math.max(asym,Math.hypot(m.x-(2*12+w-s.x),m.y-s.y));
      }
    }
    // 巻き戻しても、同じ時刻なら同じ姿勢
    for(const t of [end*.7,end*.2,end*.5]){cam.draw(area,t,rect);twin.draw(area,t,rect);const a=cam.toScreen(100,200),b=twin.toScreen(100,200);again=Math.max(again,Math.hypot(a.x-b.x,a.y-b.y));}
  }
}
ok('絵に掛けた動きの逆で、指の座標が元へ戻る',seen>100&&far<.01,`ずれ 最大 ${far.toFixed(4)}px・${seen}か所`);
ok('ミラーの時は、動きも左右がそっくり反対になる',asym<.01,`ずれ 最大 ${asym.toFixed(4)}px`);
ok('同じ曲の同じ時刻は、いつ見ても同じ動き(巻き戻しても)',again===0);

// 視点が飛んで見えないか(r1223-169)。上限そのものは singularity/jump.js の LIMITS。全曲を見るのは ① の中(measure.js)で、ここでは見張りが働くことを確かめる
{const {jumps,LIMITS}=require('./singularity/jump'),{PRESS}=require('./singularity/chart'),S=game.ctx.__songs,one='make_room',tall=PRESS.shapes[0];
  const quiet={...S[one],ch:{},tops:[],pulse:0},put=(c,q)=>{quiet.ch={[c]:require('./singularity/game').pack(q,game.sg.UNIT[c],game.sg)};S[one]=quiet;const n=jumps(game,one,game.sg.camera(one),tall,[]).length;S[one]=real;return n;},real=S[one];
  ok('上限は、100ミリ秒でノーツの場所が画面の幅の12%・判定線が7%・傾きが5度まで(ゆるめない)',LIMITS.play.note<=.12&&LIMITS.play.line<=.07&&LIMITS.play.angle<=5&&LIMITS.play.line1<=.018&&LIMITS.play.far1<=.045);
  ok('同じ傾きでも、1コマで切り替わる動きは見つけ、ゆっくりの動きは通す',put('roll',[[0,0],[50000,0],[50015,12],[90000,12]])===1&&put('roll',[[0,0],[50000,0],[50700,12],[90000,12]])===0);
  // 拍の寄りは、拍の前からふくらむ(1コマで寄らない)
  let snap=0,peak=0;const grid=game.beatGrid(one);for(let t=96300;t<119000;t+=1000/60){const a=game.sg.pulseAt(one,grid,1,t-1000/60),b=game.sg.pulseAt(one,grid,1,t);snap=Math.max(snap,b-a);peak=Math.max(peak,b);}
  ok('拍の寄りは残っていて、1コマで寄り切らない',peak>.9&&snap<.25,`1コマで ${(snap*100).toFixed(0)}%`);
  // 1ミリ秒で置き直す所(1回転の 360度→0度)が、台本の目盛りで離れて、間の姿勢が映らない
  const {pack}=require('./singularity/game'),bad=[];for(let i=0;i<40;i++){const at=1000+i*.7,q=game.sg.unpack(pack([[0,0],[at,360],[at+1,0]],game.sg.UNIT.spin,game.sg),game.sg.UNIT.spin);if(q[1][0]!==q[2][0])bad.push(at);}
  ok('1回転の終わりの置き直しは、必ず同じ時刻になる',!bad.length,bad.join('・'));
}

// コンボ数を道とかぶる間だけ薄くする(r1223-181・r1223-187)
{const look=read('monster-hero/src/parts/30-rhythm-hud-look.jsx');game.LIFT.ratio=game.LIFT.base=.39;game.LINE.ratio=.8;let times=0,close=0,all=0,dim=0,odd=0;
  // 全曲を見る。抜き取りだと、曲が増えて順番がずれるたびに当たる曲が変わり、前からある曲で急に落ちた(2026-12-26)
  // 道が画面の真ん中から外れてよいのは、叩くノーツが1つも無い間だけ(MŪ：偽りの凱歌の 76.9〜79.0秒のような、休みの見せ場)
  const offRoad=[];
  for(const song of songs){const chart=game.hellChart(song),cam=game.sg.camera(song),end=chart.durationMs,o=cam.covers({far:[-900,-900,-800,-800],road:[380,250,460,300],combo:[742,51,838,102]},844,390,end);
    const gaps=[];let from=0;for(const [x,y] of o.road){if(x>from)gaps.push([from,x]);from=Math.max(from,y);}if(from<end)gaps.push([from,end]);
    const hit=gaps.filter(([x,y])=>chart.notes.some(n=>n.timeMs<=y&&(n.endTimeMs||n.timeMs)>=x));if(gaps.length)offRoad.push(`${song} ${gaps.map(([x,y])=>(x/1000).toFixed(1)+'〜'+(y/1000).toFixed(1)+'秒').join('・')}`);
    if(o.far.length||!o.road.length||hit.length)odd++;all+=end;for(const [i,[a,b]] of o.combo.entries()){times++;dim+=b-a;if(b-a<250||(i&&a-o.combo[i-1][1]<=1200))close++;}}
  ok('コンボ数と道がかぶる時間を台本から出せる(画面の外は0・道の真ん中は、ノーツのある間はずっと)',!odd&&times>0,`横画面で薄いのは ${(dim/all*100).toFixed(1)}%・休みの間だけ外れる曲 ${offRoad.join(' / ')||'なし'}`);
  ok('かぶりが細かく出入りしても、ちらつかない(1.2秒以内はつなぐ・0.25秒未満は数えない)',!close);
  const css=look.split('\n').filter(l=>/hl-dim|LOOK_WILD_COMBO\}/.test(l)&&l.startsWith('$'));
  ok('小さくする・薄くするのは、道が大きく動く段だけ',css.length>0&&css.every(l=>l.includes('[data-rhythm-view-wild="1"]'))&&/camera=\{singularCam\?eclipseCam:null\}/.test(play)&&/if\(!area\|\|!camera\|\|!camera\.covers\)return null/.test(look));
  ok('演奏の毎コマの処理からは呼ばない',!/rhythmHudLookDim|\.covers\(/.test(play));
}

// 測る時は箱を戻す・端末では読めるまで始めない
const common=read('tools/mode/song-files/common.txt'),loader=read('tools/mode/song-files/loader.js');
ok('判定線の高さは、道を動かす前の場所で測る',/closest\?\.\('\[data-eclipse-rig\]'\)\?\._still/.test(common)&&/b\._still=still/.test(read('tools/mode/singularity/runtime.js')));
ok('「もう1度プレイ」で演奏の場所が新しくなっても、道の箱を入れ直す',/rigs\[0\]\.parentNode!==area\)area\.append\(\.\.\.rigs\);\}\);/.test(play));
ok('動きを読めない時は、動かないまま始めずに「戻る」へ返す',/throw mhSingularity\.error/.test(loader)&&/retryChart/.test(loader.slice(loader.indexOf('mhSingularityLoad'))));
// 先読みの失敗は残さない: 選んだ時に電波が無くても、始める時に取り直す(本物の読みこみの作りを、にせの画面で動かす)
{const start=loader.indexOf('const mhSingularityFile'),src=loader.slice(start,loader.indexOf('// 起動時にノーツから',start)),scripts=[],box={made:null,ready:null,error:null};
  const doc={createElement:()=>({remove(){}}),head:{appendChild:x=>scripts.push(x)}};
  const {load,view}=new Function('mhSingularity','mhSingularityVersion','document',src+';return {load:mhSingularityLoad,view:mhSingularityView};')(box,['1','x'],doc);
  const look=()=>{try{return view();}catch(e){return e;}};
  load(true);scripts[0].onerror();const early=!box.error&&!box.ready;
  const wait=look();const asked=scripts.length===2&&typeof wait.then==='function';scripts[1].onerror();const stop=look();
  const same=stop instanceof Error&&look()===stop&&scripts.length===2;stop.retryChart();const again=typeof look().then==='function'&&scripts.length===3;box.made={ok:1};scripts[2].onload();
  ok('選んだ時に読めなくても、始める時に取り直す・それでも読めなければ止めて「戻る」・戻ったあとは取り直す',early&&asked&&same&&again&&look().ok===1,`先読みの失敗を残さない ${early}・取り直す ${asked}・止める ${same}・戻ったあと ${again}`);
}
const room=read('monster-hero/src/parts/77-screen-rhythm-multi.jsx');
ok('印が切のあいだは、試しに開いていてもレイドでは選べない(ダメージを本番へ送らない)',/filter\(d=>!raidChallenge\|\|d\.id!=='SINGULARITY'\|\|rhythmSingularityReleased\(\)\)/.test(read('monster-hero/src/parts/58-screen-rhythm.jsx')));
ok('曲えらびでも部屋でも、SINGULARITY を選んだ時に先に読む',/singularityPicked&&typeof mhSingularityLoad==='function'\)mhSingularityLoad\(true\)/.test(read('monster-hero/src/parts/29-rhythm-screens.jsx'))&&/myDiffId === 'SINGULARITY' && typeof mhSingularityLoad === 'function'\) mhSingularityLoad\(true\)/.test(room));
// ⑦ 設定。見やすい視点(RHYTHM_CLEAR_VIEW_RELEASE)が一緒に入っても、選べる物と効き方は変えない
{const screens=read('monster-hero/src/parts/29-rhythm-screens.jsx'),from=settings.indexOf('const RHYTHM_LANE_STYLE_CHOICES = '),top=settings.slice(from,settings.indexOf('// 本オープン記念だけは',from));
  const look=open=>vm.runInNewContext(`const RHYTHM_CLEAR_VIEW_RELEASE=${open},RELEASE_FLAGS={rhythmSingularity:${open}},rhythmClearViewActive=()=>${open},rhythmSingularityOpen=()=>${open};${top};({note:rhythmSingularityOptionNote(),list:(typeof rhythmLaneStyleView==='function'?rhythmLaneStyleView('ECLIPSE_STILL').choices:RHYTHM_LANE_STYLE_CHOICES).map(c=>c[0]).join('・')})`,{Object});
  ok('この段を出しても、描画方式の3つ(月蝕・月蝕（固定）・クラシック)を選べる',[true,false].every(open=>look(open).list==='ECLIPSE・ECLIPSE_STILL・CLASSIC'),look(true).list);
  ok('この段を出しても、視点演出は演奏と鑑賞の両方の設定に出る(隠すのはクラシックを選んだ時だけ)',/\{v\.laneStyle!=='CLASSIC'&&<div[^>]*>\s*\{lamp\('eclipseView','視点演出'/.test(screens)&&/\{draft\.laneStyle!=='CLASSIC'&&field\('視点演出',toggle\('eclipseView'\)/.test(screens));
  const move=(laneStyle,eclipseView)=>{const set={laneStyle,eclipseView};return on.rhythmPlayView?(({tilt,view})=>[tilt,view])(on.rhythmPlayView({settings:set,hasSky:true})):[on.rhythmEclipseCanMove(set),on.rhythmEclipseViewOn(set)];};
  ok('HELL までの難易度では、傾きと視点の設定がそのまま効く',JSON.stringify([move('ECLIPSE',false),move('ECLIPSE',true),move('ECLIPSE_STILL',false),move('ECLIPSE_STILL',true),move('CLASSIC',true)])==='[[true,false],[true,true],[false,false],[false,true],[false,false]]');
  ok('「専用の動きになる」の一言は、この段を選べる端末にだけ、演奏と鑑賞の両方の設定に出る',/SINGULARITY/.test(look(true).note)&&look(false).note===''&&/data-rhythm-option-singularity/.test(screens)&&/data-rhythm-view-singularity/.test(screens));
}
console.log(failed?`\n${failed}件 NG`:'\nすべてOK');process.exit(failed?1:0);
