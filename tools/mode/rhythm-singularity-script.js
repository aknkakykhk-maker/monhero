// SINGULARITY(モンヒロビートのいちばん上の難易度)の動きを、曲ごとに作る・確かめる。譜面は HELL を使い回すので、作るのは視点の動きだけ。
//
//   node tools/mode/rhythm-singularity-script.js --track <曲>                    1曲を作って確かめ、中身を出す(書かない)
//   node tools/mode/rhythm-singularity-script.js --track <曲> --write            書く(monster-hero/data/rhythm-singularity.js)
//   node tools/mode/rhythm-singularity-script.js --track <曲> --type 激しい,神々しい --write   型を決めて(変えて)作り直す
//   node tools/mode/rhythm-singularity-script.js --all [--write]                 全曲を作り直す(部品や視点の計算を直した時)
//   node tools/mode/rhythm-singularity-script.js --check                         配る物が、いまの材料から作った物と同じか・決まりを守っているか
//
// <曲> は曲の id でも、解析のトラック名でもよい。型がまだ無い曲では、曲の読み取りと14の型の一覧を出して止まる(型は人が決める。音の数字だけでは当たらない)。
// 材料: 曲の拍・盛り上がり・HELL の譜面(ゲームのデータ) + 型(singularity/song-types.json) + 手で組んだ見せ場(singularity/hand/<曲>.json。作り直しても消えない)
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),{Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const {loadGame,songRow,outText,readOut,OUT}=require('./singularity/game');
const {compose}=require('./singularity/compose'),{TYPES,PARTS}=require('./singularity/moves'),{measure,similar,levelOf,SIM_MAX}=require('./singularity/measure');
const TYPE_FILE=path.join(__dirname,'singularity/song-types.json'),HAND=path.join(__dirname,'singularity/hand');
const args=process.argv.slice(2),has=k=>args.includes(k),valueOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:'';};
const clock=t=>{const ms=Math.max(0,t);return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');};
const keyOf=Object.fromEntries(Object.entries(TYPES).map(([k,v])=>[v.name,k]));
const readTypes=()=>JSON.parse(fs.readFileSync(TYPE_FILE,'utf8'));
const handOf=id=>{const f=path.join(HAND,id+'.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;};
const typeKeys=(id,row)=>row.map(n=>{const k=keyOf[n];if(!k)throw Error(id+': 型「'+n+'」は無い(ある型: '+Object.keys(keyOf).join('・')+')');return k;});
// 部品の名前(台本の1小節ぶん)を、人が読む形に
const partName=p=>{const k=p.replace('…','');return PARTS[k]?(p.endsWith('…')?'〃':PARTS[k].name):p.replace(/^(入|大):(.+)$/,(_,a,b)=>a==='入'?'サビの入り':'大きな動き');};

// 1曲を作って、詰めて、測る
// kept … いま配っている曲ごとの表。HELL の譜面が同じなら、表示の Lv. の元(up)は配っている値のまま変えない(動きの直しで、公開中の Lv. が揺れないように)
const build=(game,id,row,kept={})=>{
  const made=compose(game,id,{types:typeKeys(id,row),hand:handOf(id)}),hell=game.hellMark(id),draft=songRow(game,made,{up:0,hell});
  const songs=game.ctx.__songs;songs[id]=draft;const seen=measure(game,id,game.sg.camera(id),draft,made.bars);draft.up=kept[id]&&kept[id].hell===hell?kept[id].up:seen.up;
  return {id,row,made,data:draft,seen};
};
const report=(game,r)=>{
  const {made,seen,id}=r,song=game.songOf(id),level=game.hellChart(id).level,used=new Set(made.bars.map(b=>b.part.replace('…','')).filter(p=>PARTS[p]));
  console.log((song?song.displayName:id)+'('+id+') 型 '+r.row.join('+')+(handOf(id)?' + 手で組んだ見せ場':'')+' | HELL Lv.'+level+' → '+levelOf(level,r.data.up)+'(+'+(levelOf(level,r.data.up)-level)+')');
  console.log('  休み '+Math.round(seen.still*100)+'%・部品 '+used.size+'種・見せ場 '+made.spins.length+'回'+(made.big!==null?'・大きな動き1回':'')+(seen.gap?'(次のノーツまで '+seen.gap+'ミリ秒)':'')+'・叩く直前の動き 縦'+seen.press[0].toFixed(0)+'px 横'+seen.press[1].toFixed(0)+'px・見失いやすいノーツ '+seen.up+'%');
};
const printBars=r=>{let line='  ';for(const b of r.made.bars){const s=clock(b.a)+' '+partName(b.part||'');if(line.length+s.length>150){console.log(line);line='  ';}line+=s+' | ';}console.log(line);};
const printTypes=types=>{
  const by={};for(const [id,row] of Object.entries(types.songs))(by[row[0]]=by[row[0]]||[]).push(id);
  for(const t of Object.values(TYPES))console.log('  '+t.name+' … ふつうの所: '+t.n.map(k=>PARTS[k].name).join('・')+' / サビ: '+[...new Set(t.c)].map(k=>PARTS[k].name).join('・')+' (曲: '+((by[t.name]||[]).slice(0,3).join('・')||'まだ無い')+')');
};
const saveTypes=(types,id,row)=>{
  types.songs[id]=row;const lines=Object.entries(types.songs).map(([k,v])=>'    '+JSON.stringify(k)+': '+JSON.stringify(v));
  fs.writeFileSync(TYPE_FILE,'{\n  "note": '+JSON.stringify(types.note)+',\n  "types": '+JSON.stringify(types.types)+',\n  "songs": {\n'+lines.join(',\n')+'\n  }\n}\n');
};

// 全曲ぶんを手分けして作る(1曲1秒ほど。時間のかかる曲がかたまらないように、1曲ずつ配る)
const buildAll=(ids,types)=>new Promise((done,fail)=>{
  const rows=new Map(),queue=[...ids],n=Math.max(1,Math.min(4,os.cpus().length,ids.length));let open=n;if(!ids.length)return done([]);
  for(let i=0;i<n;i++){
    const w=new Worker(__filename,{workerData:'singularity'}),next=()=>{const id=queue.shift();if(id)w.postMessage([id,types.songs[id]]);else{w.terminate();if(!--open)done(ids.map(k=>rows.get(k)));}};
    w.on('message',m=>{if(m!=='ready')rows.set(m.id,m);next();});w.on('error',fail);
  }
});
const main=async()=>{
  const game=loadGame({songs:{}}),types=readTypes(),ids=game.songIds(),before=readOut();
  const twins=(id,track,rows)=>rows.filter(r=>r.id!==id).map(r=>[similar(track,r.track),r.id]).sort((a,b)=>b[0]-a[0]);
  if(has('--track')){
    const want=valueOf('--track'),tracks=require('./rhythm-runtime-notes').RELEASED_TRACKS||{},id=ids.includes(want)?want:Object.keys(tracks).find(k=>tracks[k]===want);
    if(!ids.includes(id)){console.error('NG: 「'+want+'」は、HELL の譜面と空中のノーツがある曲ではない');return 1;}
    let row=types.songs[id];
    if(has('--type')){row=valueOf('--type').split(',').map(s=>s.trim()).filter(Boolean);if(row.length<2)row=[row[0],row[0]];typeKeys(id,row);}
    if(!row){
      const c=game.hellChart(id),grid=game.beatGrid(id);console.log((game.songOf(id)||{}).displayName+'('+id+') はまだ型が無い');
      console.log('  1拍 '+(grid?grid.beatMs.toFixed(0)+'ミリ秒('+Math.round(60000/grid.beatMs)+' BPM)':'不明')+'・ノーツ '+c.notes.length+'個・1秒に '+(c.notes.length/(c.durationMs/1000)).toFixed(1)+'個・サビ '+(game.climax(id).map(([a,b])=>clock(a)+'〜'+clock(b)).join('・')||'無し'));
      // 曲の読み取り(場面・落差・静かな所)。道具(rhythm-song-map.js)や解析が無い時も、型の一覧は出す
      try{
        const map=require('./rhythm-song-map').songMap(tracks[id]||id),names=(()=>{try{return require('./rhythm-chart-scenes').SCENES;}catch{return {};}})();
        const rows=[['場面',(map.runs||[]).slice(0,14).map(r=>clock(r.startMs)+' '+((names[r.scene]||{}).name||r.scene))],['落差',(map.drops||[]).slice(0,8).map(d=>clock(d.ms)+(d.kind?' '+d.kind:''))],['静かな所',(map.quiet||[]).slice(0,8).map(q=>clock(q.startMs)+'〜'+clock(q.endMs))]];
        for(const [name,list] of rows)if(list.length)console.log('  '+name+' '+list.join(' ・ '));
      }catch{/* 無い時は出さない */}
      console.log('14の型(曲名・歌詞・曲の感じから2つ選び、--type 主,副 を付けて打つ):');printTypes(types);return 2;
    }
    const r=build(game,id,row,before.songs);report(game,r);printBars(r);
    // ほかの曲と似すぎていないか(配る物にある曲と比べる)
    const rest=[];for(const other of Object.keys(before.songs)){if(other===id||!ids.includes(other))continue;game.ctx.__songs[other]=before.songs[other];const bars=compose(game,other,{types:typeKeys(other,types.songs[other]),hand:null}).bars;rest.push({id:other,track:measure(game,other,game.sg.camera(other),before.songs[other],bars).track});if(rest.length>=0&&has('--quick'))break;}
    const near=twins(id,r.seen.track,rest)[0];if(near){console.log('  いちばん似ている曲 '+near[1]+' '+near[0].toFixed(2)+'('+SIM_MAX+' 未満)');if(near[0]>=SIM_MAX)r.seen.bad.push('動きが '+near[1]+' と似すぎている('+near[0].toFixed(2)+')');}
    if(r.seen.bad.length){console.error('NG:\n  '+r.seen.bad.join('\n  '));return 1;}
    if(has('--write')){if(has('--type'))saveTypes(types,id,row);fs.writeFileSync(OUT,outText({...before.songs,[id]:r.data}));console.log('書いた: '+path.relative(process.cwd(),OUT));}
    return 0;
  }
  if(!has('--all')&&!has('--check')){console.log(fs.readFileSync(__filename,'utf8').split('\n').slice(0,12).map(l=>l.replace(/^\/\/ ?/,'')).join('\n'));return 0;}
  const noType=ids.filter(id=>!types.songs[id]),rows=await buildAll(ids.filter(id=>types.songs[id]),types),bad=noType.map(id=>id+': 型が決まっていない(--track '+id+' で、型の一覧が出る)');
  for(const r of rows)for(const b of r.seen.bad)bad.push(r.id+': '+b);
  let top=[0,'',''];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const s=similar(rows[i].seen.track,rows[j].seen.track);if(s>top[0])top=[s,rows[i].id,rows[j].id];if(s>=SIM_MAX)bad.push(rows[i].id+' と '+rows[j].id+' の動きが似すぎている('+s.toFixed(2)+')');}
  const q=(l,p)=>[...l].sort((a,b)=>a-b)[Math.floor(p*(l.length-1))],pick=f=>rows.map(f),adds=pick(r=>levelOf(game.hellChart(r.id).level,r.data.up)-game.hellChart(r.id).level);
  console.log(rows.length+'曲 | 休み '+[0,.5,1].map(p=>Math.round(q(pick(r=>r.seen.still),p)*100)+'%').join('/')+' | 見せ場 '+pick(r=>r.made.spins.length).reduce((a,b)=>a+b,0)+'回・次のノーツまで最短 '+Math.min(...pick(r=>r.seen.gap||9999))+'ミリ秒 | 叩く直前の動き 最大 縦'+Math.max(...pick(r=>r.seen.press[0])).toFixed(0)+'px 横'+Math.max(...pick(r=>r.seen.press[1])).toFixed(0)+'px | いちばん似ている '+top[0].toFixed(2)+'('+top[1]+'×'+top[2]+') | 足す Lv. +'+[0,.5,1].map(p=>q(adds,p)).join('/+'));
  const text=outText(Object.fromEntries(rows.map(r=>[r.id,r.data])));
  if(has('--check')){
    for(const r of rows){const old=before.songs[r.id];if(!old)bad.push(r.id+': 動きがまだ無い(--track '+r.id+' --write)');else if(old.hell!==r.data.hell)bad.push(r.id+': 動きを作ったあとに HELL の譜面が変わった(--track '+r.id+' --write で作り直す)');else if(JSON.stringify(old)!==JSON.stringify(r.data))bad.push(r.id+': 配る物が、いまの材料から作った物と違う(--track '+r.id+' --write)');}
    for(const id of Object.keys(before.songs))if(!ids.includes(id))bad.push(id+': HELL の譜面が無い曲の動きが残っている(--all --write)');
    if(!bad.length&&before.text!==text)bad.push('視点の計算(singularity/runtime.js)が、配る物と違う(--all --write)');
  }
  if(bad.length){console.error('NG:\n  '+bad.slice(0,40).join('\n  ')+(bad.length>40?'\n  ほか '+(bad.length-40)+'件':''));return 1;}
  if(has('--write')){fs.writeFileSync(OUT,text);console.log('書いた: '+path.relative(process.cwd(),OUT)+' '+Math.round(text.length/1024)+'KB');}
  console.log('OK');return 0;
};
if(isMainThread)main().then(code=>{process.exitCode=code;},e=>{console.error(e);process.exitCode=1;});
else if(workerData==='singularity'){const game=loadGame({songs:{}}),kept=readOut().songs;parentPort.on('message',([id,row])=>parentPort.postMessage(build(game,id,row,kept)));parentPort.postMessage('ready');}
