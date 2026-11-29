#!/usr/bin/env node
// モンヒロビートの「タッチの診断」を読み、iPhone と Android を比べて、指がどこで消えているかを判定する(2026-09-30)。
// ユーザー報告「iPhoneで両手の高速連打のとき、押しても音も光も出ないことがある」(前からずっと・Androidでは聞かない・
// 同じiPhoneでもほかの音ゲーでは起きない)。ユーザー指示「こっち側に委ねないで調べる仕組みと直せる仕組みを作って」。
// 仕組みの全体: docs/spec/RHYTHM_TOUCH_DIAG.md
//
//   node tools/mode/rhythm-touch-diag.js --fetch            # サーバー(rhythm_touch_diagnostics)から新しい記録を取り、手元へ足す
//   node tools/mode/rhythm-touch-diag.js --import <file>    # サーバーの行と同じ形の JSON / JSONL を取り込む(つながらないとき・検査)
//   node tools/mode/rhythm-touch-diag.js --report [--json] [--days 14]
//
// 手元の置き場所: tools/mode/authoring/touchdiag/rows.jsonl(数だけ。名前・ブリーダーIDは元から入っていない)
'use strict';
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');

const ROOT=path.resolve(__dirname,'..','..');
const arg=(name,fallback=null)=>{const i=process.argv.indexOf(name);return i>=0&&i+1<process.argv.length?process.argv[i+1]:fallback;};
const ROWS_FILE=path.resolve(ROOT,arg('--rows','tools/mode/authoring/touchdiag/rows.jsonl'));
const SUPABASE_URL='https://zrzevudkbgtxlbvmuziy.supabase.co';
const SUPABASE_KEY='sb_publishable_D4WJBXJ1xE97amndZarEPw_0M4LAwOp';
const TABLE='rhythm_touch_diagnostics';

const parseRows=text=>{
  const trimmed=String(text||'').trim();
  if(!trimmed)return [];
  if(trimmed.startsWith('['))return JSON.parse(trimmed);
  return trimmed.split('\n').map(line=>line.trim()).filter(Boolean).map(line=>JSON.parse(line));
};
const readRows=()=>fs.existsSync(ROWS_FILE)?parseRows(fs.readFileSync(ROWS_FILE,'utf8')):[];
const writeRows=rows=>{fs.mkdirSync(path.dirname(ROWS_FILE),{recursive:true});fs.writeFileSync(ROWS_FILE,rows.map(row=>JSON.stringify(row)).join('\n')+(rows.length?'\n':''));};
const mergeRows=(old,incoming)=>{
  const byId=new Map();
  [...old,...incoming].forEach((row,index)=>{if(row&&typeof row==='object')byId.set(row.id!=null?`id:${row.id}`:`n:${index}:${row.created_at||''}`,row);});
  return [...byId.values()].sort((a,b)=>(Number(a.id)||0)-(Number(b.id)||0));
};
const fetchRows=afterId=>{
  const rows=[];let last=afterId;
  for(let page=0;page<200;page++){
    const url=`${SUPABASE_URL}/rest/v1/${TABLE}?select=*&id=gt.${last}&order=id.asc&limit=1000`;
    const result=spawnSync('curl',['-sS','-m','30','-H',`apikey: ${SUPABASE_KEY}`,'-w','\n%{http_code}',url],{encoding:'utf8',maxBuffer:64*1024*1024});
    const lines=(result.stdout||'').trimEnd().split('\n');
    const status=Number(lines.pop());
    if(result.status!==0||status!==200){
      const reason=result.status!==0?(result.stderr||'').trim():`HTTP ${status} ${lines.join(' ').slice(0,200)}`;
      throw new Error(`サーバーから記録を取れませんでした(${reason})`);
    }
    const batch=JSON.parse(lines.join('\n')||'[]');
    rows.push(...batch);
    if(batch.length<1000)break;
    last=batch[batch.length-1].id;
  }
  return rows;
};

// ── 集計 ──
const num=value=>Number.isFinite(Number(value))?Number(value):0;
const groupKey=row=>`${row.platform||'other'}${row.standalone?'・ホーム画面':''}`;
// リザルトの「押したのに反応しないことがあった」で足された報告の行(2026-10-01)。数には入れず、playId で診断の行と結ぶ
const isReportRow=row=>!!(row&&row.stats&&typeof row.stats==='object'&&row.stats.kind==='report');
const reportedPlayIds=rows=>new Set(rows.filter(isReportRow).map(row=>String(row.stats.playId||'')).filter(Boolean));
const aggregate=(rows,{days=null,now=Date.now(),keysOf=row=>[row.platform||'other',groupKey(row)]}={})=>{
  const since=days?now-days*86400000:-Infinity;
  const groups=new Map();
  for(const row of rows){
    if(isReportRow(row))continue;
    const at=Date.parse(row.created_at||'');
    if(Number.isFinite(at)&&at<since)continue;
    const s=row.stats&&typeof row.stats==='object'?row.stats:{};
    if(s.assist)continue;   // アシストモードは叩き方が違うので比べない
    for(const key of keysOf(row)){
      if(!groups.has(key))groups.set(key,{key,plays:0,devices:new Set(),notes:0,taps:0,pointerDowns:0,touchStarts:0,matched:0,pointerOnly:0,touchOnly:0,recovered:0,
        lateStart:0,lateDelivery:0,cancels:0,cancelledTouches:0,misses:0,noInputMisses:0,ignored:0,outside:0,gestures:0,max4:0,max5:0,maxDelayMs:0});
      const g=groups.get(key);
      g.plays++;g.devices.add(row.device_key);g.notes+=num(row.note_count);
      g.taps+=num(s.touchStarts)+num(s.pointerOnly);
      ['pointerDowns','touchStarts','matched','pointerOnly','touchOnly','recovered','lateStart','lateDelivery','cancels','cancelledTouches','misses','noInputMisses','ignored','outside','gestures']
        .forEach(name=>{g[name]+=num(s[name]);});
      if(num(s.maxTouches)>=4)g.max4++;
      if(num(s.maxTouches)>=5)g.max5++;
      if(num(s.maxDelayMs)>g.maxDelayMs)g.maxDelayMs=num(s.maxDelayMs);
    }
  }
  const per=(value,base,unit)=>base>0?value/base*unit:0;
  return [...groups.values()].map(g=>({
    key:g.key,plays:g.plays,devices:g.devices.size,notes:g.notes,taps:g.taps,
    // 1000タッチあたり
    pointerOnlyPer1k:per(g.pointerOnly,g.taps,1000),recoveredPer1k:per(g.recovered,g.taps,1000),touchOnlyPer1k:per(g.touchOnly,g.taps,1000),
    lateStartPer1k:per(g.lateStart,g.taps,1000),lateDeliveryPer1k:per(g.lateDelivery,g.taps,1000),cancelsPer1k:per(g.cancels,g.taps,1000),
    ignoredPer1k:per(g.ignored,g.taps,1000),outsidePer1k:per(g.outside,g.taps,1000),gesturesPer1k:per(g.gestures,g.taps,1000),
    // 1000ノーツあたり
    missPer1k:per(g.misses,g.notes,1000),noInputMissPer1k:per(g.noInputMisses,g.notes,1000),
    max4Share:per(g.max4,g.plays,1),max5Share:per(g.max5,g.plays,1),maxDelayMs:g.maxDelayMs,
    pointerSeen:g.pointerDowns>0,
  })).sort((a,b)=>a.key.localeCompare(b.key));
};

// ── 判定 ──
// iPhone(ios)と Android(android)を比べ、指が消えている段階を言葉で返す。どの行も「根拠の数字」と「次にやること」を持つ。
const MIN_PLAYS=20;   // これより少ないと判定しない(偶然に振り回されないように)
const diagnose=summary=>{
  const ios=summary.find(g=>g.key==='ios'),android=summary.find(g=>g.key==='android');
  const lines=[];
  if(!ios||ios.plays<MIN_PLAYS){lines.push({level:'wait',text:`iPhone の記録がまだ足りません(${ios?ios.plays:0}曲。${MIN_PLAYS}曲そろったら判定します)`});return lines;}
  const base=android&&android.plays>=MIN_PLAYS?android:null;
  const ratio=(a,b)=>b>0?a/b:(a>0?Infinity:1);
  const fmt=x=>Number.isFinite(x)?x.toFixed(2):'∞';
  if(!ios.pointerSeen)lines.push({level:'info',text:'iPhone からポインタが1つも届いていません。突き合わせができないので、取り戻しは動いていません'});
  // ① ブラウザがタッチを落としている(ポインタは届いた)。取り戻しが効いている
  if(ios.pointerOnlyPer1k>=1)
    lines.push({level:'found',text:`iPhone のブラウザがタッチを落としています: 1000タッチに ${fmt(ios.pointerOnlyPer1k)} 回(ポインタだけ届いた)。`
      +`取り戻し ${fmt(ios.recoveredPer1k)} 回。取り戻しでこの分は音も判定も出ています`});
  // ② 指がブラウザより手前で消えている(どちらも届かない)。入力の無いMISSが Android より多い
  if(base&&ios.noInputMissPer1k>=3&&ratio(ios.noInputMissPer1k,base.noInputMissPer1k)>=2)
    lines.push({level:'found',text:`叩いている最中なのに入力が1つも来ないMISSが、iPhone は Android の ${fmt(ratio(ios.noInputMissPer1k,base.noInputMissPer1k))} 倍`
      +`(1000ノーツに iPhone ${fmt(ios.noInputMissPer1k)} / Android ${fmt(base.noInputMissPer1k)})。指がポインタにもタッチにもならずに消えています`});
  // ③ 同時の指の上限(iPhone は5本)
  if(ios.max5Share>=.05)
    lines.push({level:'found',text:`指が同時に5本触れた曲が ${Math.round(ios.max5Share*100)}%。iPhone は6本目を受け付けません。手のひら・指のつけ根が画面に触れている疑い`});
  // ④ 端末に指を取り消された
  if(ios.cancelsPer1k>=1&&(!base||ratio(ios.cancelsPer1k,base.cancelsPer1k)>=2))
    lines.push({level:'found',text:`端末に指を取り消された回数が 1000タッチに ${fmt(ios.cancelsPer1k)} 回${base?`(Android ${fmt(base.cancelsPer1k)})`:''}。システムのジェスチャーに取られています`});
  // ⑤ 処理が詰まって、タッチが遅れて届いている
  if(ios.lateDeliveryPer1k>=20&&(!base||ratio(ios.lateDeliveryPer1k,base.lateDeliveryPer1k)>=2))
    lines.push({level:'found',metric:'lateDeliveryPer1k',text:`50ms以上遅れて届いたタッチが 1000タッチに ${fmt(ios.lateDeliveryPer1k)} 回(最大 ${Math.round(ios.maxDelayMs)}ms)。叩いた瞬間の処理が重い疑い`});
  // ⑥ 道の外で無視している
  if(ios.ignoredPer1k>=10)
    lines.push({level:'found',metric:'ignoredPer1k',text:`道の外に触れて無視した指が 1000タッチに ${fmt(ios.ignoredPer1k)} 回。端の受け付け範囲が狭い疑い`});
  if(!lines.some(line=>line.level==='found'))
    lines.push({level:'none',text:base?'iPhone と Android のあいだに、はっきりした差はありません':'Android の記録が足りないので比べられません(iPhone だけの数字では差が出たものはありません)'});
  return lines;
};

// ── タイミングの診断(2026-10-07・stats.timing) ──
// 実機でしか分からないこと(入力が届くまでの遅れ・曲の時計の階段・アプリを離れた回数・端末の音の遅れ・mp3の頭の無音)を、
// 端末の系統ごとに集める。直し方は data/rhythm-mode.js の RHYTHM_TOUCH_FIXES(inputAgeCap / smoothSongClock / autoPauseOnHidden)。
// 入れるのはユーザーが了承してから。週の定期実行は報告するだけで、勝手に true にしない
const TIMING_MIN_PLAYS=10;
const median=list=>{const v=list.filter(Number.isFinite).sort((a,b)=>a-b);return v.length?v[Math.floor(v.length/2)]:null;};
const timingSummary=(rows,{days=null,now=Date.now()}={})=>{
  const since=days?now-days*86400000:-Infinity;
  const groups=new Map();
  for(const row of rows){
    if(isReportRow(row))continue;
    const at=Date.parse(row.created_at||'');
    if(Number.isFinite(at)&&at<since)continue;
    const s=row.stats&&typeof row.stats==='object'?row.stats:{};
    const t=s.timing&&typeof s.timing==='object'?s.timing:null;
    if(!t||s.assist)continue;
    const key=row.platform||'other';
    if(!groups.has(key))groups.set(key,{key,plays:0,inputs:0,capped:0,backed:0,unbacked:0,over150:0,over300:0,frames:0,stalls:0,hiddenPlays:0,penPlays:0,hasTs:0,hasTsKnown:0,outLat:[],baseLat:[],tsLat:[],bias:[],head:new Map()});
    const g=groups.get(key);
    const hist=Array.isArray(t.ageHist)?t.ageHist.map(num):[0,0,0,0,0,0];
    g.plays++;g.inputs+=hist.reduce((a,b)=>a+b,0);g.capped+=num(t.ageCapped);g.backed+=num(t.ageBacked);g.unbacked+=num(t.ageUnbacked);g.over150+=(hist[4]||0)+(hist[5]||0);g.over300+=hist[5]||0;
    g.frames+=num(t.frames);g.stalls+=num(t.stalls);
    if(num(t.hidden)>0)g.hiddenPlays++;if(num(t.pen)>0)g.penPlays++;
    if(typeof t.hasTs==='boolean'){g.hasTsKnown++;if(t.hasTs)g.hasTs++;}
    if(Number.isFinite(Number(t.outLatMs)))g.outLat.push(Number(t.outLatMs));
    if(Number.isFinite(Number(t.baseLatMs)))g.baseLat.push(Number(t.baseLatMs));
    if(t.tsLatMs!==null&&t.tsLatMs!==undefined&&Number.isFinite(Number(t.tsLatMs)))g.tsLat.push(Number(t.tsLatMs));
    if(t.biasMs!==null&&t.biasMs!==undefined&&Number.isFinite(Number(t.biasMs))&&num(t.biasN)>=30)g.bias.push(Number(t.biasMs));
    if(Number.isFinite(Number(t.headMs))&&Number(t.headMs)>=0){const song=String(row.song_id||'');if(!g.head.has(song))g.head.set(song,[]);g.head.get(song).push(Number(t.headMs));}
  }
  const per=(a,b,unit)=>b>0?a/b*unit:0;
  return [...groups.values()].map(g=>({key:g.key,plays:g.plays,inputs:g.inputs,
    cappedPer1k:per(g.capped,g.inputs,1000),backedPer1k:per(g.backed,g.inputs,1000),unbackedPer1k:per(g.unbacked,g.inputs,1000),over150Per1k:per(g.over150,g.inputs,1000),over300Per1k:per(g.over300,g.inputs,1000),
    stallShare:per(g.stalls,g.frames,1),hiddenShare:per(g.hiddenPlays,g.plays,1),penShare:per(g.penPlays,g.plays,1),
    hasTsShare:g.hasTsKnown?g.hasTs/g.hasTsKnown:null,outLatMedian:median(g.outLat),baseLatMedian:median(g.baseLat),tsLatMedian:median(g.tsLat),biasMedian:median(g.bias),biasPlays:g.bias.length,
    headBySong:Object.fromEntries([...g.head].map(([song,v])=>[song,median(v)]))})).sort((a,b)=>a.key.localeCompare(b.key));
};
// 判定と、合う直し方。数字の目安は初期値。ageBacked / ageUnbacked は、2026-10-09 からは直し方を入れていない端末の記録にも入る(それより前は inputAgeCap を入れた端末だけ)。実際の記録を見て、ユーザーと決める
const TIMING_FIX_FOR={cappedPer1k:'inputAgeCap',stallShare:'smoothSongClock',hiddenShare:'autoPauseOnHidden'};
const timingLines=summary=>{
  const lines=[];
  const ios=summary.find(g=>g.key==='ios'),android=summary.find(g=>g.key==='android');
  for(const g of summary){
    if(g.plays<TIMING_MIN_PLAYS){lines.push({level:'wait',text:`[${g.key}] タイミングの記録がまだ足りません(${g.plays}曲。${TIMING_MIN_PLAYS}曲そろったら判定します)`});continue;}
    if(g.cappedPer1k>=10)lines.push({level:'found',metric:'cappedPer1k',text:`[${g.key}] 補正の上限(80ms)を超えて遅れて届いた入力が 1000入力に ${g.cappedPer1k.toFixed(1)} 回(150ms超 ${g.over150Per1k.toFixed(1)} / 300ms超 ${g.over300Per1k.toFixed(1)})。処理が詰まった回の空判定・隣のノーツ取りの疑い`});
    // 直し方 inputAgeCap を入れた端末だけに出る数。「遅れて届いた」入力のうち、コマ落ちが見えたもの(本当に重かった)/見えなかったもの(イベントの時刻が古いだけの疑い)
    if(g.unbackedPer1k>0&&g.unbackedPer1k>=g.backedPer1k)lines.push({level:'found',text:`[${g.key}] 遅れて届いたと言う入力のうち、コマ落ちが見えなかったものが 1000入力に ${g.unbackedPer1k.toFixed(1)} 回(見えたもの ${g.backedPer1k.toFixed(1)} 回)。端末側の時刻(イベントの時刻)が古いだけの疑い。この端末では、広げた上限は使わせない方がよい`});
    if(g.stallShare>=0.02)lines.push({level:'found',metric:'stallShare',text:`[${g.key}] 曲の時計が前のコマと同じ値だったコマが ${(g.stallShare*100).toFixed(1)}%。時計が階段状で、曲が止まって見える疑い`});
    if(g.hiddenShare>=0.05)lines.push({level:'found',metric:'hiddenShare',text:`[${g.key}] 演奏中にアプリを離れた曲が ${(g.hiddenShare*100).toFixed(1)}%。裏へ回ったあとに戻ると、大量のMISSになる疑い`});
    if(g.penShare>0)lines.push({level:'info',text:`[${g.key}] ペンで直接押した曲が ${(g.penShare*100).toFixed(1)}%(二重入力の疑いは、押した回数と入力の数を見て確かめる)`});
  }
  if(ios&&ios.outLatMedian!==null&&android&&android.outLatMedian!==null&&(ios.outLatMedian+ios.baseLatMedian)<android.outLatMedian*.5)
    lines.push({level:'found',text:`iPhone の出力遅延(中央値 ${ios.outLatMedian}ms・基準遅延 ${ios.baseLatMedian}ms)が、Android(${android.outLatMedian}ms)よりずっと小さい。Safari は出力遅延を申告しない疑い(耳で合わせる人は、遅れて判定される)`});
  if(ios&&android){
    const diffs=[];
    for(const song of Object.keys(ios.headBySong))if(song in android.headBySong&&Number.isFinite(ios.headBySong[song])&&Number.isFinite(android.headBySong[song])){const d=ios.headBySong[song]-android.headBySong[song];if(Math.abs(d)>=8)diffs.push(`${song} ${d>0?'+':''}${d}ms`);}
    if(diffs.length)lines.push({level:'found',text:`曲の頭の無音が iPhone と Android で違う曲があります(mp3 の先頭の遅れの扱いの差。${diffs.slice(0,6).join(' / ')})。曲ごとの音の位置が、端末でその分ずれる疑い`});
  }
  if(!lines.some(l=>l.level==='found'))lines.push({level:'none',text:'タイミングの診断に、はっきりした疑いはありません'});
  return lines;
};
const timingFixesFor=lines=>[...new Set(lines.filter(l=>l.level==='found'&&TIMING_FIX_FOR[l.metric]).map(l=>TIMING_FIX_FOR[l.metric]))];

// ── 報告のあった曲と無い曲を比べる(2026-10-01) ──
// 同じ iPhone の記録のなかで、「押したのに反応しないことがあった」と報告された曲だけ多い数字が、指の消えている段階を指す
const MIN_REPORTED=5;
const COMPARE_METRICS=[
  ['pointerOnlyPer1k','ポインタだけ届いた(ブラウザがタッチを落とした)',1,'1000タッチ'],
  ['lateStartPer1k','touchstart が来ずに、あとで見えた指',1,'1000タッチ'],
  ['lateDeliveryPer1k','50ms以上遅れて届いたタッチ',5,'1000タッチ'],
  ['cancelsPer1k','端末に指を取り消された',1,'1000タッチ'],
  ['ignoredPer1k','道の外で無視した指',5,'1000タッチ'],
  ['noInputMissPer1k','入力が1つも来ないMISS',3,'1000ノーツ'],
];
const compareReported=(rows,{days=null}={})=>{
  const ids=reportedPlayIds(rows);
  const reports=rows.filter(isReportRow).length;
  const summary=aggregate(rows,{days,keysOf:row=>{const reported=ids.has(String(row.stats&&row.stats.playId||''));return [`${row.platform||'other'}:${reported?'報告あり':'報告なし'}`];}});
  const lines=[];
  const yes=summary.find(g=>g.key==='ios:報告あり'),no=summary.find(g=>g.key==='ios:報告なし');
  if(!yes||yes.plays<MIN_REPORTED){lines.push({level:'wait',text:`「押したのに反応しないことがあった」の報告がついた iPhone の曲がまだ足りません(${yes?yes.plays:0}曲。${MIN_REPORTED}曲そろったら比べます)`});return {reports,summary,lines};}
  if(!no||no.plays<MIN_REPORTED){lines.push({level:'wait',text:'報告の無い iPhone の曲が足りないので比べられません'});return {reports,summary,lines};}
  for(const [name,label,floor,unit] of COMPARE_METRICS){
    const a=yes[name],b=no[name];
    if(a>=floor&&(b<=0||a/b>=2))lines.push({level:'found',metric:name,text:`報告のあった曲では「${label}」が ${unit}に ${a.toFixed(2)} 回。報告の無い曲(${b.toFixed(2)} 回)の ${b>0?(a/b).toFixed(1)+' 倍':'0 回から増えた'}`});
  }
  if(yes.max5Share>=.2&&yes.max5Share>=no.max5Share*2)lines.push({level:'found',metric:'max5Share',text:`報告のあった曲の ${Math.round(yes.max5Share*100)}% で指が同時に5本触れていました(報告の無い曲は ${Math.round(no.max5Share*100)}%)`});
  if(!lines.length)lines.push({level:'none',text:'報告のあった曲と無い曲のあいだに、はっきりした差はありません(指はブラウザに届く前に消えているか、数えていない段階)'});
  return {reports,summary,lines};
};

// ── 直し方を入れる前と後を比べる(2026-10-05) ──
// 直し方を入れたあとの診断の行には stats.fixes に名前が入る。同じ iPhone の記録を「入れたあと」と「入れる前」に分けて、
// 直し方が狙った数字を下げたか、ほかの数字を悪くしていないかを見る
const compareFix=(rows,fixName,{days=null}={})=>{
  const has=row=>Array.isArray(row.stats&&row.stats.fixes)&&row.stats.fixes.includes(fixName);
  const summary=aggregate(rows,{days,keysOf:row=>row.platform==='ios'?[`ios:${has(row)?'入れたあと':'入れる前'}`]:[]});
  const after=summary.find(g=>g.key==='ios:入れたあと'),before=summary.find(g=>g.key==='ios:入れる前');
  const lines=[];
  if(!after||after.plays<MIN_REPORTED){lines.push({level:'wait',text:`「${fixName}」を入れたあとの iPhone の記録がまだ足りません(${after?after.plays:0}曲。${MIN_REPORTED}曲そろったら比べます)`});return {fixName,summary,lines};}
  if(!before||before.plays<MIN_REPORTED){lines.push({level:'wait',text:'入れる前の iPhone の記録が足りないので比べられません'});return {fixName,summary,lines};}
  for(const [name,label,floor,unit] of COMPARE_METRICS){
    const a=after[name],b=before[name];
    if(b>=floor&&a<=b*.5)lines.push({level:'good',metric:name,text:`入れたあと「${label}」が ${unit}に ${b.toFixed(2)} 回 → ${a.toFixed(2)} 回(半分以下)`});
    else if(a>=floor&&a>=b*1.5)lines.push({level:'bad',metric:name,text:`入れたあと「${label}」が ${unit}に ${b.toFixed(2)} 回 → ${a.toFixed(2)} 回(1.5倍以上。直し方が悪さをしていないか見る)`});
  }
  if(!lines.length)lines.push({level:'none',text:'入れる前と後のあいだに、はっきりした差はありません'});
  return {fixName,summary,lines};
};

// ── 判定ごとの、用意してある直し方(data/rhythm-mode.js の RHYTHM_TOUCH_FIXES。既定はすべて切ってある) ──
// 入れるのはユーザーが了承してから。週の定期実行は報告するだけで、勝手に true にしない
const FIX_FOR={
  lateDeliveryPer1k:{fix:'lateInputEffectDown',text:'タッチの遅れが続いたら演出を一段下げる'},
  ignoredPer1k:{fix:'wideEdge',text:'道の外の受け付けを、サブレーン1本ぶんから2本ぶんへ広げる'},
};
const fixesFor=(verdict,compared)=>{
  const metrics=new Set();
  verdict.forEach(line=>{if(line.level==='found'&&line.metric)metrics.add(line.metric);});
  (compared?compared.lines:[]).forEach(line=>{if(line.level==='found'&&line.metric)metrics.add(line.metric);});
  return [...metrics].filter(metric=>FIX_FOR[metric]).map(metric=>({metric,...FIX_FOR[metric]}));
};

// ── 1コマの重さ(2026-10-11・stats.frame) ──
// 端末の系統 × 描き方(dom / 2d / webgl / gpu)ごとに、1コマの平均・ゲームの1コマの JS の時間の中央値と、33ms を超えたコマの割合を出す。
// frame が無い古い行・壊れた行は数えない(読み飛ばすだけ)。ボットの重さ表(tools/playbot/rhythm-perf-bench.js)と並べて、CPU 何倍が実機相当かを決める
const frameSummary=(rows,{days=null,now=Date.now()}={})=>{
  const since=days?now-days*86400000:-Infinity,groups=new Map();
  for(const row of rows){
    if(isReportRow(row))continue;
    const at=Date.parse(row.created_at||'');if(Number.isFinite(at)&&at<since)continue;
    const f=row.stats&&typeof row.stats==='object'&&row.stats.frame&&typeof row.stats.frame==='object'?row.stats.frame:null;
    const n=Number(f&&f.n);if(!f||!(n>0))continue;
    const key=`${row.platform||'other'}:${String(f.draw||'?')}`;
    if(!groups.has(key))groups.set(key,{key,plays:0,frames:0,over34:0,avg:[],tick:[],gpu:new Set()});
    const g=groups.get(key);g.plays++;g.frames+=n;g.over34+=Number(f.over34)||0;
    if(Number.isFinite(Number(f.avg)))g.avg.push(Number(f.avg));if(Number.isFinite(Number(f.tickAvg)))g.tick.push(Number(f.tickAvg));if(f.gpu)g.gpu.add(String(f.gpu));
  }
  return [...groups.values()].map(g=>({key:g.key,plays:g.plays,frameAvg:median(g.avg),tickAvg:median(g.tick),over34Share:g.frames?g.over34/g.frames:0,gpu:[...g.gpu].slice(0,3)})).sort((a,b)=>b.plays-a.plays);
};
// ── 同期の総点検の数(2026-11-11) ──
// ①曲の時計の直し(smoothSongClock)が入ったり切れたりしていないか ②上限(80ms)を超えて遅れて届いた入力の時刻を信じてよいか
// ③遅れて届くタッチは画面のふち・ほかの指と関係があるか ④自分の touchstart なしに見えた指の内訳。
// ①は古い行でも出る(入れている回の stalls は、2026-11-11 より前の版では「なめらかにした後の時計」で数えていたので 0 に見える)。②〜④は足した版からの行だけ
const SYNC_LATE_MIN=30;
const syncSummary=(rows,{days=null,now=Date.now()}={})=>{
  const since=days?now-days*86400000:-Infinity,groups=new Map();
  for(const row of rows){
    if(isReportRow(row))continue;
    const at=Date.parse(row.created_at||'');if(Number.isFinite(at)&&at<since)continue;
    const st=row.stats&&typeof row.stats==='object'?row.stats:null,t=st&&st.timing&&typeof st.timing==='object'?st.timing:null;
    if(!st||!t||st.assist)continue;
    const key=row.platform||'other';
    if(!groups.has(key))groups.set(key,{key,plays:0,devices:new Map(),lateN:0,lateAct:[],lateFull:[],lateBias:[],lateEx:[],lateHist:[0,0,0,0],edgeAll:[0,0,0,0],edgeLate:[0,0,0,0],
      multiAll:0,multiLate:0,taps:0,late:0,newPlays:0,afterN:0,afterAct:[],afterBias:[],relAlt:[0,0,0,0],relHit:[0,0,0,0],altPlays:0,altNotes:0,tapMissAlt:[0,0,0],eoPlays:0,eoTaps:0,endOnly:[0,0],routes:[0,0,0,0],tapMiss:[0,0,0,0],eoMisses:0,eoByDiff:new Map(),midMultiN:0,midMulti:[],midMultiBias:[],midSingleN:0,midSingle:[],midSingleBias:[],b2ByDev:new Map(),b2ByDiff:new Map(),b2MidN:0,b2Mid:[],b2MidBias:[],b2LateN:0,b2Late:[],b2LateBias:[],midN:0,midAct:[],midTyp:[],midBias:[],revN:0,revAct:[],revBias:[],smoothLive:0,lateStart:0,lsBack:0,lsBackGuard:0,lsByStart:0,lsByMove:0,lsByEnd:0,lsFollow:0,lsFollowEarlier:0,lsFollowMaxMs:0,shownFrames:0,shownStalls:0});
    const g=groups.get(key);g.plays++;
    const dk=String(row.device_key||'?');
    if(!g.devices.has(dk))g.devices.set(dk,{on:0,off:0,offFrames:0,offStalls:0,onFrames:0,onStalls:0});
    const d=g.devices.get(dk),smooth=Array.isArray(st.fixes)&&st.fixes.includes('smoothSongClock');
    if(smooth){d.on++;d.onFrames+=num(t.frames);d.onStalls+=num(t.stalls);}else{d.off++;d.offFrames+=num(t.frames);d.offStalls+=num(t.stalls);}
    if(t.stallsShown!==undefined&&smooth){g.shownFrames+=num(t.frames);g.shownStalls+=num(t.stallsShown);}
    if(Array.isArray(st.lateHist)){
      g.newPlays++;g.taps+=num(st.touchStarts);g.late+=num(st.lateDelivery);
      st.lateHist.forEach((v,i)=>{if(i<4)g.lateHist[i]+=num(v);});
      (Array.isArray(st.edgeAll)?st.edgeAll:[]).forEach((v,i)=>{if(i<4)g.edgeAll[i]+=num(v);});
      (Array.isArray(st.edgeLate)?st.edgeLate:[]).forEach((v,i)=>{if(i<4)g.edgeLate[i]+=num(v);});
      g.multiAll+=num(st.multiAll);g.multiLate+=num(st.multiLate);g.lateStart+=num(st.lateStart);
      for(const name of ['lsBack','lsBackGuard','lsByStart','lsByMove','lsByEnd','lsFollow','lsFollowEarlier'])g[name]+=num(st[name]);
      g.lsFollowMaxMs=Math.max(g.lsFollowMaxMs,num(st.lsFollowMaxMs));
    }
    // 2026-11-14 の直し(lateStampTypical)を入れた回は別に数える(入れる前の「いまの判定」と混ぜない)。50〜80ms の帯・見えた指も、1曲に3回以上ある曲だけ
    const typical=Array.isArray(st.fixes)&&st.fixes.includes('lateStampTypical'),biasOk=Number.isFinite(Number(t.biasMs))&&num(t.biasN)>=30&&t.biasMs!==null;
    if(t.smoothLive)g.smoothLive++;
    // 2026-11-17 の案B(ふだんの遅れ + 10ms・50ms 超から)のあとの行(timing.staleV が 2 以上)は別に数える
    const b2=num(t.staleV)>=2&&typical;
    // r1117-002(2026-11-17): 離しの合図だけ届いた接触・入力の経路・MISS の単押しの内訳(足した版の行だけ)
    if(Array.isArray(st.endOnly)&&Array.isArray(st.tapMiss)){
      g.eoPlays++;g.eoTaps+=num(st.touchStarts);g.eoMisses+=num(st.misses);
      st.endOnly.forEach((v,i)=>{if(i<2)g.endOnly[i]+=num(v);});(Array.isArray(st.routes)?st.routes:[]).forEach((v,i)=>{if(i<4)g.routes[i]+=num(v);});st.tapMiss.forEach((v,i)=>{if(i<4)g.tapMiss[i]+=num(v);});
      const dk2=String(row.difficulty||'?');if(!g.eoByDiff.has(dk2))g.eoByDiff.set(dk2,{taps:0,eo:0,alt:0,notes:0});
      const e=g.eoByDiff.get(dk2);e.taps+=num(st.touchStarts);e.eo+=num(st.endOnly[0])+num(st.endOnly[1]);e.alt+=num(st.tapMiss[0]);e.notes+=num(row.note_count);
    }
    // r1117-002 その2(2026-11-29): 交互の抜け候補の内訳(足した版の行だけ)
    if(st.tapRel&&Array.isArray(st.tapRel.alt)&&Array.isArray(st.tapRel.hit)){st.tapRel.alt.forEach((v,i)=>{if(i<4)g.relAlt[i]+=num(v);});st.tapRel.hit.forEach((v,i)=>{if(i<4)g.relHit[i]+=num(v);});}
    if(Array.isArray(st.tapMissAlt)){g.altPlays++;g.altNotes+=num(row.note_count);st.tapMissAlt.forEach((v,i)=>{if(i<3)g.tapMissAlt[i]+=num(v);});}
    if(b2&&biasOk){
      if(num(t.midMultiN)>=3&&Number.isFinite(Number(t.midMultiActMs))){g.midMultiN+=num(t.midMultiN);g.midMulti.push(Number(t.midMultiActMs));g.midMultiBias.push(Number(t.biasMs));}
      if(num(t.midSingleN)>=3&&Number.isFinite(Number(t.midSingleActMs))){g.midSingleN+=num(t.midSingleN);g.midSingle.push(Number(t.midSingleActMs));g.midSingleBias.push(Number(t.biasMs));}
      if(num(t.midN)>=3&&Number.isFinite(Number(t.midActMs)))for(const [map,key2] of [[g.b2ByDev,dk.slice(0,5)+'・'+String(row.app_build||'').slice(5,10)],[g.b2ByDiff,String(row.difficulty||'?')]]){
        if(!map.has(key2))map.set(key2,{n:0,d:[]});const m=map.get(key2);m.n+=num(t.midN);m.d.push(Number(t.midActMs)-Number(t.biasMs));}
    }
    if(b2&&biasOk&&num(t.midN)>=3&&Number.isFinite(Number(t.midActMs))){g.b2MidN+=num(t.midN);g.b2Mid.push(Number(t.midActMs));g.b2MidBias.push(Number(t.biasMs));}
    if(b2&&biasOk&&num(t.lateN)>=3&&Number.isFinite(Number(t.lateActMs))){g.b2LateN+=num(t.lateN);g.b2Late.push(Number(t.lateActMs));g.b2LateBias.push(Number(t.biasMs));}
    if(!b2&&biasOk&&num(t.midN)>=3&&Number.isFinite(Number(t.midActMs))&&Number.isFinite(Number(t.midTypMs))){g.midN+=num(t.midN);g.midAct.push(Number(t.midActMs));g.midTyp.push(Number(t.midTypMs));g.midBias.push(Number(t.biasMs));}
    if(biasOk&&num(t.revN)>=3&&Number.isFinite(Number(t.revActMs))){g.revN+=num(t.revN);g.revAct.push(Number(t.revActMs));g.revBias.push(Number(t.biasMs));}
    if(b2){}else if(typical){if(biasOk&&num(t.lateN)>=3&&Number.isFinite(Number(t.lateActMs))){g.afterN+=num(t.lateN);g.afterAct.push(Number(t.lateActMs));g.afterBias.push(Number(t.biasMs));}}
    else if(num(t.lateN)>=3&&Number.isFinite(Number(t.lateActMs))&&Number.isFinite(Number(t.lateFullMs))&&Number.isFinite(Number(t.biasMs))&&num(t.biasN)>=30){
      g.lateN+=num(t.lateN);g.lateAct.push(Number(t.lateActMs));g.lateFull.push(Number(t.lateFullMs));g.lateBias.push(Number(t.biasMs));if(Number.isFinite(Number(t.lateExMs)))g.lateEx.push(Number(t.lateExMs));
    }
  }
  const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:null;
  return [...groups.values()].map(g=>{
    const devices=[...g.devices.values()];
    // 入り切りをくり返している端末: 入れた回と切れた回がどちらも3回以上あり、切れた回の元の時計の止まりが基準(2%)以上
    const flapping=devices.filter(d=>d.on>=3&&d.off>=3&&d.offFrames>=3000&&d.offStalls/d.offFrames>=.02);
    const offStally=devices.filter(d=>d.offFrames>=3000&&d.offStalls/d.offFrames>=.02);
    const actGap=g.lateAct.length?mean(g.lateAct.map((v,i)=>Math.abs(v-g.lateBias[i]))):null,fullGap=g.lateFull.length?mean(g.lateFull.map((v,i)=>Math.abs(v-g.lateBias[i]))):null;
    return {key:g.key,plays:g.plays,devices:devices.length,flappingDevices:flapping.length,stallyDevices:offStally.length,
      flappingOffPlays:flapping.reduce((a,d)=>a+d.off,0),flappingOnPlays:flapping.reduce((a,d)=>a+d.on,0),
      shownStallShare:g.shownFrames?g.shownStalls/g.shownFrames:null,
      newPlays:g.newPlays,taps:g.taps,late:g.late,lateHist:g.lateHist,edgeAll:g.edgeAll,edgeLate:g.edgeLate,multiAll:g.multiAll,multiLate:g.multiLate,
      lateStart:g.lateStart,lsBack:g.lsBack,lsBackGuard:g.lsBackGuard,lsByStart:g.lsByStart,lsByMove:g.lsByMove,lsByEnd:g.lsByEnd,lsFollow:g.lsFollow,lsFollowEarlier:g.lsFollowEarlier,lsFollowMaxMs:g.lsFollowMaxMs,
      lateN:g.lateN,latePlays:g.lateAct.length,lateActMs:median(g.lateAct),lateFullMs:median(g.lateFull),lateBiasMs:median(g.lateBias),lateExMs:median(g.lateEx),lateActGap:actGap,lateFullGap:fullGap,
      afterN:g.afterN,afterPlays:g.afterAct.length,afterDiff:median(g.afterAct.map((v,i)=>v-g.afterBias[i])),
      midN:g.midN,midPlays:g.midAct.length,midActDiff:median(g.midAct.map((v,i)=>v-g.midBias[i])),midTypDiff:median(g.midTyp.map((v,i)=>v-g.midBias[i])),
      revN:g.revN,revPlays:g.revAct.length,revDiff:median(g.revAct.map((v,i)=>v-g.revBias[i])),smoothLive:g.smoothLive,
      relAlt:g.relAlt,relHit:g.relHit,altPlays:g.altPlays,altNotes:g.altNotes,tapMissAlt:g.tapMissAlt,
      eoPlays:g.eoPlays,eoTaps:g.eoTaps,eoMisses:g.eoMisses,endOnly:g.endOnly,routes:g.routes,tapMiss:g.tapMiss,
      eoByDiff:[...g.eoByDiff.entries()].map(([k,e])=>({key:k,...e})).sort((a,b)=>b.taps-a.taps),
      midMultiN:g.midMultiN,midMultiDiff:median(g.midMulti.map((v,i)=>v-g.midMultiBias[i])),midSingleN:g.midSingleN,midSingleDiff:median(g.midSingle.map((v,i)=>v-g.midSingleBias[i])),
      b2ByDev:[...g.b2ByDev.entries()].map(([k,m])=>({key:k,n:m.n,diff:median(m.d)})),b2ByDiff:[...g.b2ByDiff.entries()].map(([k,m])=>({key:k,n:m.n,diff:median(m.d)})),
      b2MidN:g.b2MidN,b2MidPlays:g.b2Mid.length,b2MidDiff:median(g.b2Mid.map((v,i)=>v-g.b2MidBias[i])),b2LateN:g.b2LateN,b2LatePlays:g.b2Late.length,b2LateDiff:median(g.b2Late.map((v,i)=>v-g.b2LateBias[i]))};
  }).sort((a,b)=>b.plays-a.plays);
};
const syncLines=summary=>{
  const lines=[],pct=(a,b)=>b?`${(a/b*100).toFixed(1)}%`:'-';
  for(const g of summary){
    if(g.flappingDevices)lines.push(`▲ [${g.key}] 曲の時計の直し(smoothSongClock)が入ったり切れたりしている端末が ${g.flappingDevices}台(入り ${g.flappingOnPlays}曲 / 切れ ${g.flappingOffPlays}曲)。2026-11-11 の版より前の記録なら、その版で直してある(止まりを元の時計で数える)。新しい版でも続くなら直っていない`);
    else if(g.stallyDevices)lines.push(`・ [${g.key}] 元の時計が止まるコマの多い端末(2%以上)は ${g.stallyDevices}台。入り切りのくり返しは見えない`);
    if(g.shownStallShare!==null)lines.push(`${g.shownStallShare<.005?'◎':'▲'} [${g.key}] 直しを入れた回の、画面に出している時計の止まり ${(g.shownStallShare*100).toFixed(2)}%(0.5%未満なら効いている)`);
    if(g.newPlays){
      lines.push(`・ [${g.key}] 遅れて届いた touchstart(足した版 ${g.newPlays}曲・${g.late}回): 50〜80ms ${g.lateHist[0]} / 〜150 ${g.lateHist[1]} / 〜300 ${g.lateHist[2]} / 300ms超 ${g.lateHist[3]}`);
      const all=g.edgeAll.reduce((a,b)=>a+b,0),late=g.edgeLate.reduce((a,b)=>a+b,0);
      if(all&&late>=SYNC_LATE_MIN){
        const nearAll=(g.edgeAll[0]+g.edgeAll[1])/all,nearLate=(g.edgeLate[0]+g.edgeLate[1])/late;
        lines.push(`${nearLate>=nearAll*2&&nearLate>=.3?'●':'・'} [${g.key}] ふちから60px未満のタッチ: 全体の ${pct(g.edgeAll[0]+g.edgeAll[1],all)} / 遅れて届いたものの ${pct(g.edgeLate[0]+g.edgeLate[1],late)}${nearLate>=nearAll*2&&nearLate>=.3?'。遅れは画面のふち(端末のジェスチャー待ち)に寄っている。叩く場所をふちから離す案が効く':''}`);
        lines.push(`${g.taps&&g.multiLate/late>=g.multiAll/g.taps*2?'●':'・'} [${g.key}] ほかの指が触れている最中のタッチ: 全体の ${pct(g.multiAll,g.taps)} / 遅れて届いたものの ${pct(g.multiLate,late)}`);
      }
      const ls=g.lsBack+g.lsByStart+g.lsByMove+g.lsByEnd;
      if(ls)lines.push(`・ [${g.key}] 自分の touchstart なしに見えた指 ${ls}回: 消えていた指が戻っただけ ${g.lsBack}(うち押した扱いにしなかった ${g.lsBackGuard}) / 別の指の touchstart で ${g.lsByStart} / touchmove で ${g.lsByMove} / 離しの合図で ${g.lsByEnd}。あとから自分の touchstart が届いた ${g.lsFollow}(その時刻のほうが古かった ${g.lsFollowEarlier}・最大 ${g.lsFollowMaxMs}ms)`);
    }
    if(g.lateN>=SYNC_LATE_MIN&&g.latePlays>=3){
      const trust=g.lateFullGap+5<g.lateActGap,stale=g.lateActGap+5<g.lateFullGap;
      lines.push(`${trust||stale?'●':'・'} [${g.key}] 上限(80ms)を超えて遅れた入力で取れた単押し ${g.lateN}回(${g.latePlays}曲): いまの判定のずれ ${g.lateActMs}ms / 合図の時刻まで戻したら ${g.lateFullMs}ms / ふだんのずれ ${g.lateBiasMs}ms(戻し切れなかった分の中央値 ${g.lateExMs}ms)。`
        +(trust?'合図の時刻まで戻したほうがふだんのずれに近い=**合図の時刻は本当に指の触れた時刻**。コマが止まっていなくても戻してよい(遅く判定されている)':stale?'いまの判定のほうがふだんのずれに近い=**合図の時刻だけ古い**。上限は今のままでよい':'どちらとも言えない(差が5ms未満)'));
    }else if(g.newPlays&&!g.afterPlays)lines.push(`… [${g.key}] 遅れた入力の時刻を信じてよいかは、取れた単押しが ${SYNC_LATE_MIN}回たまってから(いま ${g.lateN}回)`);
    // 2026-11-14 の直し(ふだんの遅れだけ戻す)を入れたあと
    const r1=v=>Math.round(v*10)/10;
    if(g.afterN>=SYNC_LATE_MIN&&g.afterPlays>=3)lines.push(`${Math.abs(g.afterDiff)<=15?'◎':'▲'} [${g.key}] 直し(lateStampTypical)を入れたあと、上限(80ms)を超えて遅れた入力で取れた単押し ${g.afterN}回(${g.afterPlays}曲): ずれ − ふだんのずれ = ${r1(g.afterDiff)}ms(入れる前は約 -49ms。±15ms に入っていれば効いている${Math.abs(g.afterDiff)<=15?'':'。外れているので RHYTHM_TOUCH_FIXES.lateStampTypical を false へ戻すことを考える'})`);
    else if(g.afterPlays||g.afterN)lines.push(`… [${g.key}] 直し(lateStampTypical)の効き目は、取れた単押しが ${SYNC_LATE_MIN}回たまってから(いま ${g.afterN}回)`);
    if(g.revN>=SYNC_LATE_MIN&&g.revPlays>=3)lines.push(`${Math.abs(g.revDiff)<=15?'◎':'・'} [${g.key}] 別の指の合図の中で初めて見えた指で取れた単押し ${g.revN}回(${g.revPlays}曲): ずれ − ふだんのずれ = ${r1(g.revDiff)}ms`);
    if(g.midN>=SYNC_LATE_MIN&&g.midPlays>=3){
      const typBetter=Math.abs(g.midTypDiff)+5<Math.abs(g.midActDiff);
      lines.push(`${typBetter?'●':'・'} [${g.key}] 50〜80ms 遅れた入力で取れた単押し ${g.midN}回(${g.midPlays}曲): いまの判定(合図の時刻まで戻す)のずれ − ふだん = ${r1(g.midActDiff)}ms / ふだんの遅れだけ戻したら ${r1(g.midTypDiff)}ms。${typBetter?'**この帯も合図の時刻が古い**。ふだんの遅れだけ戻すほうが合う(案B)':'この帯は今のままでよい(差が5ms未満か、いまのほうが近い)'}`);
    }
    // 2026-11-17 の案B のあと
    if(g.b2MidN>=SYNC_LATE_MIN&&g.b2MidPlays>=3)lines.push(`${Math.abs(g.b2MidDiff)<=15?'◎':'▲'} [${g.key}] 案B(ふだんの遅れ + 10ms)のあと、50〜80ms 遅れた入力で取れた単押し ${g.b2MidN}回(${g.b2MidPlays}曲): ずれ − ふだんのずれ = ${r1(g.b2MidDiff)}ms(入れる前は約 -29ms。±15ms に入っていれば効いている)`);
    else if(g.b2MidN||g.b2LateN)lines.push(`… [${g.key}] 案B の効き目(50〜80ms の帯)は、取れた単押しが ${SYNC_LATE_MIN}回たまってから(いま ${g.b2MidN}回)`);
    if(g.b2LateN>=SYNC_LATE_MIN&&g.b2LatePlays>=3)lines.push(`${Math.abs(g.b2LateDiff)<=15?'◎':'▲'} [${g.key}] 案B のあと、80ms を超えて遅れた入力で取れた単押し ${g.b2LateN}回(${g.b2LatePlays}曲): ずれ − ふだんのずれ = ${r1(g.b2LateDiff)}ms(11/14 の直しでは +9ms)`);
    // 50〜80ms の帯の内訳(11/20 の見直し用): 端末・版 / 難易度 / ほかの指あり・なし
    if(g.b2ByDev.length)lines.push(`・ [${g.key}] 案B のあとの 50〜80ms の帯(ずれ − ふだん): 端末・版ごと ${g.b2ByDev.map(x=>`${x.key} ${r1(x.diff)}ms(${x.n}回)`).join(' / ')}`);
    if(g.b2ByDiff.length)lines.push(`・ [${g.key}] 同・難易度ごと ${g.b2ByDiff.map(x=>`${x.key} ${r1(x.diff)}ms(${x.n}回)`).join(' / ')}`);
    if(g.midMultiN||g.midSingleN)lines.push(`・ [${g.key}] 同・ほかの指あり ${g.midMultiN}回 ${g.midMultiDiff===null?'-':r1(g.midMultiDiff)+'ms'} / ほかの指なし ${g.midSingleN}回 ${g.midSingleDiff===null?'-':r1(g.midSingleDiff)+'ms'}`);
    // r1117-002: 離しの合図だけ届いた接触(押したのに入力にならなかった)・MISS の単押しの内訳・入力の経路
    if(g.eoPlays){
      const eo=g.endOnly[0]+g.endOnly[1],per=g.eoTaps?eo/g.eoTaps*1000:0,tm=g.tapMiss.reduce((a,b)=>a+b,0);
      lines.push(`${per>=5?'●':'・'} [${g.key}] 離しの合図だけ届いた接触(touchstart も指の一覧にも出なかった・足した版 ${g.eoPlays}曲): ${eo}回 = 1000タッチに ${per.toFixed(1)}回(ほかの指あり ${g.endOnly[1]} / なし ${g.endOnly[0]})${per>=5?'。**押したのに入力になっていない接触がある**。離しの合図から1打として救う直しの候補':''}`);
      if(g.eoByDiff.length)lines.push(`・ [${g.key}] 同・難易度ごと(1000タッチあたり / 交互の抜け候補は1000ノーツあたり): ${g.eoByDiff.map(x=>`${x.key} ${(x.taps?x.eo/x.taps*1000:0).toFixed(1)} / ${(x.notes?x.alt/x.notes*1000:0).toFixed(1)}`).join(' ・ ')}`);
      if(tm)lines.push(`・ [${g.key}] MISS になった単押し ${tm}回の内訳: 交互の抜け候補 ${g.tapMiss[0]}(その位置に入力なし・同じ頃ほかの位置に入力あり)/ 別のノーツを取った ${g.tapMiss[1]} / 空打ち ${g.tapMiss[2]} / どこにも入力なし ${g.tapMiss[3]}`);
      const rt=g.routes.reduce((a,b)=>a+b,0);
      if(rt)lines.push(`・ [${g.key}] 入力の経路: 自分の touchstart ${g.routes[0]} / 別の指の合図で見えた ${g.routes[1]} / ポインタで取り戻した ${g.routes[2]} / 指の接触幅からの疑似タップ ${g.routes[3]}`);
    }
    // 抜けたとき・取れたときで、ノーツの前後に指が離れていたか(2026-11-29・社長の手がかり「両手で叩くと抜けるが、滑らせると抜けない」)
    {
      const an=g.relAlt.reduce((a,b)=>a+b,0),hn=g.relHit.reduce((a,b)=>a+b,0);
      if(an>=10&&hn>=100){
        const ao=(g.relAlt[0]+g.relAlt[2])/an,ho=(g.relHit[0]+g.relHit[2])/hn,as=(g.relAlt[1]+g.relAlt[2])/an,hs=(g.relHit[1]+g.relHit[2])/hn,hot=ao>=ho*2&&ao>=.3;
        lines.push(`${hot?'●':'・'} [${g.key}] ノーツの ±100ms に別の位置で指が離れていた割合: 抜けたとき ${(ao*100).toFixed(1)}%(${an}回)/ 取れたとき ${(ho*100).toFixed(1)}%(${hn}回)。同じ位置で直前に離れていた割合: 抜けたとき ${(as*100).toFixed(1)}% / 取れたとき ${(hs*100).toFixed(1)}%${hot?'。**抜けは、別の指を離す合図と押す合図が重なったときに起きている**(指を離さない滑らせでは起きない、という社長の手がかりと合う)':''}`);
      }else if(an||hn)lines.push(`… [${g.key}] 抜けたとき・取れたときの「指が離れていたか」の比べは、抜け 10回・取れた 100回たまってから(いま ${an}回 / ${hn}回)`);
    }
    // 交互の抜け候補の内訳(2026-11-29)。10回たまってから読む
    if(g.altPlays){
      const [fit,other,never]=g.tapMissAlt,tot=fit+other+never;
      if(tot>=10){
        const verdict=fit>=tot*.5?'**0.2秒以上遅れて届いた合図の時刻が本当**。その合図だけ、合図の時刻まで戻して拾う直しの候補(判定の窓は変えない)':never>=tot*.6?'**合図が届いていない**(ゲームの中では拾えない)。叩く帯の位置・指の離し方の検証か、タッチの受け口の別方式へ':'どちらとも言えない(混ざっている)';
        lines.push(`${fit>=tot*.5||never>=tot*.6?'●':'・'} [${g.key}] 交互の抜け候補 ${tot}回の内訳(足した版 ${g.altPlays}曲・1000ノーツに ${(g.altNotes?tot/g.altNotes*1000:0).toFixed(2)}回): 遅れて届いた・合図の時刻は合う ${fit} / 遅れて届いた・合わない ${other} / あとにも来ていない ${never}。${verdict}`);
      }else lines.push(`… [${g.key}] 交互の抜け候補の内訳は、10回たまってから(いま ${tot}回・足した版 ${g.altPlays}曲): 遅れて届いた・時刻は合う ${fit} / 合わない ${other} / あとにも来ていない ${never}`);
    }
    if(g.smoothLive)lines.push(`・ [${g.key}] 曲の時計の直しを、その曲の中で入れた曲 ${g.smoothLive}曲`);
  }
  return lines;
};
const report=(rows,{json=false,days=null}={})=>{
  const summary=aggregate(rows,{days});
  const verdict=diagnose(summary);
  const compared=compareReported(rows,{days});
  const fixes=fixesFor(verdict,compared);
  const fixCompare=Object.values(FIX_FOR).map(item=>item.fix).filter((name,i,list)=>list.indexOf(name)===i).map(name=>compareFix(rows,name,{days}));
  if(json){const timing=timingSummary(rows,{days}),timingVerdict=timingLines(timing);console.log(JSON.stringify({summary,verdict,compared,fixes,fixCompare,timing,timingVerdict,frames:frameSummary(rows,{days}),sync:syncSummary(rows,{days}),syncVerdict:syncLines(syncSummary(rows,{days}))},null,1));return {summary,verdict,compared,fixes,fixCompare,timing,timingVerdict};}
  console.log(`タッチの診断: ${rows.length}行${days?`(直近${days}日)`:''}`);
  for(const g of summary){
    console.log(`\n[${g.key}] ${g.plays}曲・${g.devices}端末・${g.taps}タッチ・${g.notes}ノーツ`);
    console.log(`  1000タッチあたり: ポインタだけ ${g.pointerOnlyPer1k.toFixed(2)} / 取り戻し ${g.recoveredPer1k.toFixed(2)} / タッチだけ ${g.touchOnlyPer1k.toFixed(2)} / 遅れて見えた ${g.lateStartPer1k.toFixed(2)}`);
    console.log(`                   50ms以上遅れた ${g.lateDeliveryPer1k.toFixed(2)}(最大${Math.round(g.maxDelayMs)}ms) / 取り消し ${g.cancelsPer1k.toFixed(2)} / 道の外 ${g.ignoredPer1k.toFixed(2)} / エリアの外 ${g.outsidePer1k.toFixed(2)} / 二本指 ${g.gesturesPer1k.toFixed(2)}`);
    console.log(`  1000ノーツあたり: MISS ${g.missPer1k.toFixed(1)} / 入力の無いMISS ${g.noInputMissPer1k.toFixed(2)}   同時4本以上の曲 ${Math.round(g.max4Share*100)}% / 5本 ${Math.round(g.max5Share*100)}%`);
  }
  console.log('\n判定:');
  verdict.forEach(line=>console.log(`  ${line.level==='found'?'●':line.level==='wait'?'…':'・'} ${line.text}`));
  console.log(`\n「押したのに反応しないことがあった」の報告: ${compared.reports}件`);
  for(const g of compared.summary.filter(g=>g.key.startsWith('ios:')))
    console.log(`  [${g.key}] ${g.plays}曲  ポインタだけ ${g.pointerOnlyPer1k.toFixed(2)} / 遅れて見えた ${g.lateStartPer1k.toFixed(2)} / 50ms以上遅れた ${g.lateDeliveryPer1k.toFixed(2)} / 取り消し ${g.cancelsPer1k.toFixed(2)} / 道の外 ${g.ignoredPer1k.toFixed(2)} / 入力の無いMISS ${g.noInputMissPer1k.toFixed(2)}`);
  compared.lines.forEach(line=>console.log(`  ${line.level==='found'?'●':line.level==='wait'?'…':'・'} ${line.text}`));
  const timing=timingSummary(rows,{days}),timingVerdict=timingLines(timing),timingFixes=timingFixesFor(timingVerdict);
  console.log('\nタイミングの診断(stats.timing):');
  for(const g of timing)console.log(`  [${g.key}] ${g.plays}曲・${g.inputs}入力  80ms超 ${g.cappedPer1k.toFixed(1)}/1000入力 / 150ms超 ${g.over150Per1k.toFixed(1)} / 止まったコマ ${(g.stallShare*100).toFixed(1)}% / 離れた曲 ${(g.hiddenShare*100).toFixed(1)}% / 出力遅延 ${g.outLatMedian===null?'-':g.outLatMedian}ms・基準遅延 ${g.baseLatMedian===null?'-':g.baseLatMedian}ms・端末の申告 ${g.tsLatMedian===null?'-':g.tsLatMedian}ms・押したずれの中央値 ${g.biasMedian===null?'-':g.biasMedian}ms(${g.biasPlays}曲、正=遅い側) / getOutputTimestamp ${g.hasTsShare===null?'-':Math.round(g.hasTsShare*100)+'%'}`);
  timingVerdict.forEach(line=>console.log(`  ${line.level==='found'?'●':line.level==='wait'?'…':'・'} ${line.text}`));
  if(timingFixes.length)timingFixes.forEach(name=>console.log(`  → ${name}(デバッグ画面の「実機の直し方」で、この端末だけ試せます)`));
  console.log('\n用意してある直し方(入れるのはユーザーが了承してから。data/rhythm-mode.js の RHYTHM_TOUCH_FIXES を true にする):');
  if(fixes.length)fixes.forEach(item=>console.log(`  → ${item.fix}: ${item.text}`));
  else console.log('  いまの判定に合う直し方はありません');
  console.log('\n直し方を入れる前と後(iPhoneの同じ記録を、stats.fixes で分ける):');
  for(const item of fixCompare){
    for(const g of item.summary)console.log(`  [${item.fixName}・${g.key}] ${g.plays}曲  50ms以上遅れた ${g.lateDeliveryPer1k.toFixed(2)} / 遅れて見えた ${g.lateStartPer1k.toFixed(2)} / 入力の無いMISS ${g.noInputMissPer1k.toFixed(2)} / MISS ${g.missPer1k.toFixed(1)}`);
    item.lines.forEach(line=>console.log(`  ${line.level==='good'?'◎':line.level==='bad'?'▲':line.level==='wait'?'…':'・'} ${line.text}`));
  }
  const frames=frameSummary(rows,{days});
  console.log('\n1コマの重さ(stats.frame・端末:描き方):');
  if(!frames.length)console.log('  まだ記録がありません(frame を送る版からの行だけ数える)');
  for(const g of frames)console.log(`  [${g.key}] ${g.plays}曲  1コマ平均の中央値 ${g.frameAvg??'-'}ms / ゲームの JS ${g.tickAvg??'-'}ms / 33ms超 ${(g.over34Share*100).toFixed(1)}%${g.gpu.length?` / ${g.gpu.join('・')}`:''}`);
  const sync=syncSummary(rows,{days}),syncText=syncLines(sync);
  console.log('\n同期の総点検の数(曲の時計の直しの入り切り・遅れた入力の時刻・ふち・見えた指の内訳):');
  if(!syncText.length)console.log('  まだ記録がありません');
  syncText.forEach(line=>console.log(`  ${line}`));
  return {summary,verdict,compared,fixes,fixCompare,frames,sync};
};

module.exports={syncSummary,syncLines,frameSummary,timingSummary,timingLines,timingFixesFor,TIMING_MIN_PLAYS,aggregate,diagnose,parseRows,mergeRows,MIN_PLAYS,isReportRow,compareReported,compareFix,fixesFor,FIX_FOR,MIN_REPORTED};

if(require.main===module){
  let rows=readRows();
  if(process.argv.includes('--import')){
    const file=arg('--import');
    const incoming=parseRows(fs.readFileSync(path.resolve(file),'utf8'));
    rows=mergeRows(rows,incoming);writeRows(rows);
    console.log(`取り込み: ${incoming.length}行(手元 ${rows.length}行)`);
  }
  if(process.argv.includes('--fetch')){
    const last=rows.reduce((max,row)=>Math.max(max,Number(row.id)||0),0);
    try{
      const incoming=fetchRows(last);
      rows=mergeRows(rows,incoming);writeRows(rows);
      console.log(`サーバーから ${incoming.length}行(手元 ${rows.length}行)`);
    }catch(error){console.log(`止めました: ${error.message}`);process.exit(2);}
  }
  if(process.argv.includes('--report')){
    const days=arg('--days')?Number(arg('--days')):null;
    report(rows,{json:process.argv.includes('--json'),days});
  }
  if(!['--import','--fetch','--report'].some(flag=>process.argv.includes(flag)))
    console.log('使い方: --fetch / --import <file> / --report [--json] [--days N]');
}
