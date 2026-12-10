#!/usr/bin/env node
// 譜面の「手の決まり」(rhythm-chart-hand-rules.js)を見張る(2026-10-12・オンプくん。社長「譜面製作ツールも今回のことで大きく改良できそうだから更新しといてね」)。
//
//   node tools/mode/rhythm-chart-hand-rules-check.js
//   node tools/mode/rhythm-chart-hand-rules-check.js --update --reason "<理由>"   # 公開中の譜面の件数の控えを書き直す
//
// 見ること:
//   1. 物差しが正しく数える(作った小さな譜面で。同時押しは数えない・長押しの終わりも点に入る・左右はレーンの真ん中で分ける)
//   2. 公開中の全譜面で、どの決まりの件数も控え(rhythm-chart-hand-rules-baseline.json)より増えていない。
//      公開中の譜面は作り直さない(tools/mode/CLAUDE.md ⑩-2)ので、いまの件数を控えにして「これから悪くしない」を見張る。
//      新しい曲を足したら --update --reason で控えに足す(そのとき件数を見て、多ければ置き方を直してから足す)
//   3. 空中の無い公開譜面は、空中の決まり(sideHeightSwitch・skyAfterGround)が0件
//   4. HELL(試作の枠)は件数と場所を出すだけ(公開前・直すかは社長が決める)
//   5. HELL の交差は上下に分ける: 同じ高さのまま左右が入れ替わる「水平クロス」が0(2026-10-13 社長「クロスのときは上下を活用してほしい」)
//   6. 押さえている帯の中にノーツを置かない(2026-10-13 社長「ホールド・スライド中に同じところにノーツを出すのはやめたほうがいい」)。
//      同じ高さで重なる・幅1が絡む半レーンの重なりは0件(地上の押さえと空中のノーツは同じ位置でもよい・両方幅1.5以上の半レーンは許す)。
//      決まりより前からある譜面は rhythm-held-band-existing.json の件数を上限に見るだけ(公開中の譜面は変えない・直すかは社長が決める)。新しい曲・新しい HELL は0
//   8. 押さえ中の交差(片手がホールド・スライドを押さえている間に、もう片手がその帯をまたいで叩く・rhythm-held-cross.js)を、
//      公開中の MASTER・HELL で控え(rhythm-held-cross-baseline.json)より増やさない。控えに無い譜面(新しい曲・新しい HELL)は0
//      (2026-11-22 台帳 r1119-096 社長「片手ホールドで片手タップならいいけど、クロス混じりでやりづらい」「親指2本じゃ押せない」)。
//      見つかったら node tools/mode/rhythm-held-cross.js --fix --song <曲> --diff <難易度> --write で横の位置だけ直せる
//   9. 親指2本のモデル(rhythm-ref-tiers.js の thumbCheck)の「押せない」を、横持ち・縦持ちの両方で、公開中の MASTER・HELL の控え
//      (rhythm-thumb-impossible-baseline.json)より増やさない。控えに無い譜面は0(2026-11-22 社長「Desert Crown の HELL まだ押せないとこ残ってた」:
//      118.07秒・134.42秒は縦持ちだけで押せない、82.81秒は前の直しが作った押せない。どれも押さえ中の交差ではないので 8 では拾えなかった)
'use strict';
const fs=require('fs'),path=require('path');
const R=require('./rhythm-chart-hand-rules.js');
const BASELINE=path.join(__dirname,'rhythm-chart-hand-rules-baseline.json');
const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
let ng=0;const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?' — '+detail:''}`);if(!cond)ng++;};

// ── 1. 物差しの正しさ ──
{
  const T=(t,sub,sky=0)=>({type:'TAP',timeMs:t,lane:Math.floor(sub/2),subLane:sub,subLaneWidth:2,...(sky?{skyHeight:1}:{})});
  const H=(t,e,sub)=>({type:'HOLD',timeMs:t,endTimeMs:e,lane:Math.floor(sub/2),subLane:sub,subLaneWidth:2});
  const S=(t,e,lane,skyA,skyB)=>({type:'SLIDE',timeMs:t,endTimeMs:e,lane,endLane:lane,subLaneWidth:2,slidePoints:[{timeMs:t,lane,subLaneWidth:2,sky:skyA},{timeMs:e,lane,subLaneWidth:2,sky:skyB}]});
  // 左手(サブレーン0〜1)で地上→81ms後に空中: 高さの切り替え1・地上から空中1・速い押し始め1
  const a=R.analyze([T(1000,0),T(1081,0,1)]);
  ok('同じ側で81msの地上→空中を、高さの切り替え・地上からの空中・速い押し始めに数える',a.sideHeightSwitch.length===1&&a.skyAfterGround.length===1&&a.fastSameSide.length===1);
  // 同時押し(時間差0)は数えない・左右に分かれていれば数えない
  ok('同時押しは数えない',R.analyze([T(1000,0),T(1000,1,1)]).sideHeightSwitch.length===0);
  ok('左右に分かれた2つは数えない(真ん中はレーン3)',R.analyze([T(1000,0),T(1081,10,1)]).sideHeightSwitch.length===0&&R.sideAt(T(0,4),0)==='L'&&R.sideAt(T(0,5),0)==='R');
  // 長押しの終わり(地上)から72ms後に空中のタップ: 終わりも点に入る
  ok('長押しの終わりも点に入る',R.analyze([H(1000,2000,0),T(2072,1,1)]).sideHeightSwitch.length===1);
  // 150ms ちょうどは数え、151ms は数えない(150ms 以上あける決まり)
  ok('150ms以内を数え、それより開いていれば数えない',R.analyze([T(1000,0),T(1150,0,1)]).sideHeightSwitch.length===1&&R.analyze([T(1000,0),T(1151,0,1)]).sideHeightSwitch.length===0);
  // 空中から始まるスライドも空中として数える
  ok('空中から始まるスライドを、地上からの空中に数える',R.analyze([T(1000,0),S(1200,1800,0.5,1,1)]).skyAfterGround.length===1);
  // 左で押さえている間に左へタップ、右も押さえている → 反対の手もふさがっている
  ok('押さえている帯と同じ側のノーツで、反対の手もふさがっているものを数える',R.analyze([H(1000,3000,0),H(1000,3000,10),T(2000,2)]).besideHeldBand.length===1);
  ok('反対の手が空いていれば数えない',R.analyze([H(1000,3000,0),T(2000,2)]).besideHeldBand.length===0);
  // 右手が右端で長押し中に、右側の地上タップ(サブレーン8)を左手で叩き、143ms後に左側の空中タップへ上がる(テンポくん 52.60秒の型)。
  // レーンの左右で手を分けると「右の地上 → 左の空中」で別の手に見えるが、長押し中の手は使えないので、どちらも左手
  {const a=R.analyze([H(1000,3000,10),T(2000,8),T(2143,4,1)]);
    ok('長押し中の手は使えないとして、反対の手の高さの切り替えを数える(レーンの左右では見えない形)',a.heldHandSwitch.length===1&&a.sideHeightSwitch.length===0&&a.skyAfterGround.length===0,JSON.stringify(a.heldHandSwitch));}
  ok('長押しが無ければ、長押し中の手の数え方では数えない',R.analyze([T(2000,8),T(2143,4,1)]).heldHandSwitch.length===0);
  // 水平クロス: 左の帯が右へ・右の帯が左へ動いて入れ替わる。同じ高さなら数え、交わる瞬間に高さが分かれていれば数えない
  {const X=(t,e,from,to,skyA,skyB)=>({type:'SLIDE',timeMs:t,endTimeMs:e,lane:from,endLane:to,subLaneWidth:2,slidePoints:[{timeMs:t,lane:from,subLaneWidth:2,sky:skyA},{timeMs:e,lane:to,subLaneWidth:2,sky:skyB}]});
    ok('同じ高さのまま左右が入れ替わる2本を、水平クロスに数える',R.flatCross([X(1000,2000,1,4,1,1),X(1000,2000,4,1,1,1)]).length===1&&R.flatCross([X(1000,2000,1,4,0,0),X(1000,2000,4,1,0,0)]).length===1);
    ok('交わる瞬間に片方が空中・片方が地上なら、水平クロスに数えない',R.flatCross([X(1000,2000,1,4,1,1),X(1000,2000,4,1,0,0)]).length===0);
    ok('入れ替わらない2本は数えない',R.flatCross([X(1000,2000,1,2,1,1),X(1000,2000,4,5,1,1)]).length===0);}
  // 押さえている帯の中: 幅1レーン(サブレーン2つ)のホールド(サブレーン2〜3)に、同じ位置のタップは「重なる」、半レーンずれたタップは「幅1が絡む半レーン」。どちらも置かない形
  {const W=(t,sub,w,sky=0)=>({...T(t,sub,sky),subLaneWidth:w}),HW=(t,e,sub,w)=>({...H(t,e,sub),subLaneWidth:w});
    const k=list=>R.onHeldBand(list).map(x=>x.kind).join(',');
    ok('同じ高さで同じ位置は「重なる」、半レーンずれは幅1が絡めば「半レーン(幅1が絡む)」で、どちらも置かない形',k([H(1000,2000,2),T(1500,2)])==='overlap'&&k([H(1000,2000,2),T(1500,3)])==='halfThin'&&R.heldBandBlocked([H(1000,2000,2),T(1500,3)]).length===1);
    ok('両方とも幅1.5レーン以上の半レーンの重なりは許す(数だけ)',k([HW(1000,2000,2,4),W(1500,5,4)])==='halfWide'&&k([HW(1000,2000,2,3),W(1500,4,3)])==='halfWide'&&R.heldBandBlocked([HW(1000,2000,2,3),W(1500,4,3)]).length===0);
    ok('帯の外(端が接するだけ)・地上の押さえと空中のノーツ・押さえる前と離した後は数えない',R.onHeldBand([H(1000,2000,2),T(1500,4)]).length===0&&R.onHeldBand([H(1000,2000,2),T(1500,2,1)]).length===0
      &&R.onHeldBand([H(1000,2000,2),T(1000,2),T(2000,2)]).length===0);
    ok('空中のスライドの帯の中の空中のタップも数える',R.heldBandBlocked([S(1000,2000,1,1,1),T(1500,2,1)]).length===1);
    // 直す道具: 左手で押さえている帯の上のタップを、時刻はそのまま、右(押さえていない手の側)へ半レーンあけて置き直す
    {const list=[H(1000,2000,2),T(1500,2)],res=R.fixHeldBand(list);
      ok('直す道具は、帯の上のタップを押さえていない手の側へ置き直す(時刻はそのまま)',res.moved===1&&list[1].timeMs===1500&&list[1].subLane===5&&R.heldBandBlocked(list).length===0,JSON.stringify(list[1]));}}
}

// ── 2〜4. 公開中の譜面と HELL ──
const {loadRuntimeSongs}=require('./rhythm-chart-level.js');const runtime=loadRuntimeSongs();
// 8 で使う: 公開中の MASTER・HELL の押さえ中の交差の件数
const HELD_CROSS_BASELINE=path.join(__dirname,'rhythm-held-cross-baseline.json');
const heldCrossCounts=()=>{const X=require('./rhythm-held-cross.js'),{songs,chartOf}=X.loadCharts(),out={};
  for(const s of songs)for(const d of ['MASTER','HELL']){const c=chartOf(s.songId,d);if(c&&Array.isArray(c.notes)&&c.notes.length)out[`${s.songId}/${d}`]=X.heldCrosses(c.notes).list.length;}
  return out;};
const THUMB_BASELINE=path.join(__dirname,'rhythm-thumb-impossible-baseline.json');
const thumbImpossibleCounts=()=>{const T=require('./rhythm-ref-tiers.js'),X=require('./rhythm-held-cross.js'),{songs,chartOf}=X.loadCharts(),out={};
  for(const s of songs)for(const d of ['MASTER','HELL']){const c=chartOf(s.songId,d);if(!c||!Array.isArray(c.notes)||!c.notes.length)continue;const draft=T.fromRuntime(c.notes);
    for(const p of ['landscape','portrait'])out[`${s.songId}/${d}/${p}`]=T.thumbCheck(draft,T.THUMB_PROFILES[p]).issues.filter(i=>i.kind==='impossible').length;}
  return out;};
const released={};
for(const s of runtime.RHYTHM_SONGS||[])for(const [d,c] of Object.entries(s.difficulties||{}))if(c&&Array.isArray(c.notes))released[`${s.songId}/${d}`]=R.countsOf(c.notes);
if(args.includes('--update')){
  const reason=argOf('--reason');if(!reason){console.error('NG: --update には --reason "<理由>" を付ける');process.exit(1);}
  const old=fs.existsSync(BASELINE)?JSON.parse(fs.readFileSync(BASELINE,'utf8')):{history:[]};
  const changed=Object.keys(released).filter(k=>JSON.stringify((old.charts||{})[k])!==JSON.stringify(released[k]));
  const next={note:'公開中の譜面の「手の決まり」の件数の控え。rhythm-chart-hand-rules-check.js が、これより増えていないかを見る。書き直しは --update --reason',
    rules:R.RULE_LABELS,charts:released,history:[...(old.history||[]),{at:new Date().toISOString().slice(0,16),reason,changed:changed.length}]};
  fs.writeFileSync(BASELINE,JSON.stringify(next,null,1)+'\n');
  {const oldH=fs.existsSync(HELD_CROSS_BASELINE)?JSON.parse(fs.readFileSync(HELD_CROSS_BASELINE,'utf8')):{history:[]};const now=heldCrossCounts();
    const ch=Object.keys(now).filter(k=>(oldH.charts||{})[k]!==now[k]);
    fs.writeFileSync(HELD_CROSS_BASELINE,JSON.stringify({note:'公開中の MASTER・HELL の「押さえ中の交差」(rhythm-held-cross.js)の件数の控え。rhythm-chart-hand-rules-check.js が、これより増えていないかを見る。控えに無い譜面は0。書き直しは --update --reason',
      charts:now,history:[...(oldH.history||[]),{at:new Date().toISOString().slice(0,16),reason,changed:ch.length}]},null,1)+'\n');
    console.log(`押さえ中の交差の控えも書き直した(${ch.length}譜面)`);}
  {const oldT=fs.existsSync(THUMB_BASELINE)?JSON.parse(fs.readFileSync(THUMB_BASELINE,'utf8')):{history:[]};const now=thumbImpossibleCounts();
    const ch=Object.keys(now).filter(k=>(oldT.charts||{})[k]!==now[k]);
    fs.writeFileSync(THUMB_BASELINE,JSON.stringify({note:'公開中の MASTER・HELL の、親指2本のモデル(thumbCheck)の「押せない」の件数の控え(横持ち landscape・縦持ち portrait)。rhythm-chart-hand-rules-check.js が、これより増えていないかを見る。控えに無い譜面は0。書き直しは --update --reason',
      charts:now,history:[...(oldT.history||[]),{at:new Date().toISOString().slice(0,16),reason,changed:ch.length}]},null,1)+'\n');
    console.log(`押せない(親指2本)の控えも書き直した(${ch.length}件)`);}
  console.log(`控えを書き直した(${changed.length}譜面): ${changed.slice(0,10).join(' ')}${changed.length>10?' …':''}`);process.exit(0);}
const base=fs.existsSync(BASELINE)?JSON.parse(fs.readFileSync(BASELINE,'utf8')):null;
ok('控え(rhythm-chart-hand-rules-baseline.json)がある',!!base);
if(base){
  const missing=Object.keys(released).filter(k=>!base.charts[k]);
  ok('公開中の譜面がすべて控えにある(新しい曲は件数を見てから --update --reason で足す)',missing.length===0,missing.slice(0,8).join(' '));
  const worse=[];
  for(const [k,c] of Object.entries(released)){const b=base.charts[k];if(!b)continue;for(const [rule,n] of Object.entries(c))if(n>(b[rule]||0))worse.push(`${k} ${R.RULE_LABELS[rule]} ${b[rule]||0}→${n}`);}
  ok('公開中の譜面で、手の決まりの件数が控えより増えていない',worse.length===0,worse.slice(0,6).join(' / '));
}
const skyInGround=Object.entries(released).filter(([,c])=>c.sideHeightSwitch||c.skyAfterGround).map(([k])=>k);
ok('空中の無い公開譜面は、空中の決まりが0件',skyInGround.length===0,skyInGround.join(' '));
// HELL(試作の枠の空中のある譜面)は件数と場所だけ
for(const s of runtime.RHYTHM_PROTO_SONGS||[])for(const [d,c] of Object.entries(s.difficulties||{})){
  if(!c||!Array.isArray(c.notes)||!c.notes.some(n=>Number(n.skyHeight)>0||(n.slidePoints||[]).some(p=>Number(p.sky)>0)))continue;
  const res=R.analyze(c.notes);
  console.log(`参考: ${s.songId}/${d} `+Object.entries(res).map(([k,v])=>`${R.RULE_LABELS[k]} ${v.length}`+(v.length&&k!=='fastSameSide'?`(${v.slice(0,8).map(x=>(x.at/1000).toFixed(2)).join(' ')}${v.length>8?' …':''})`:'')).join(' / '));}
// 5. HELL(空中のある譜面)の交差は上下に分ける: 同じ高さのまま左右が入れ替わる水平クロスは0(2026-10-13 社長の決定)
{const flats=[];
  for(const s of runtime.RHYTHM_PROTO_SONGS||[])for(const [d,c] of Object.entries(s.difficulties||{})){
    if(!c||!Array.isArray(c.notes)||!R.hasSky(c.notes))continue;
    for(const x of R.flatCross(c.notes))flats.push(`${s.songId}/${d} ${(x.at/1000).toFixed(2)}秒(${x.level})`);}
  ok('HELL の交差は上下に分かれている(水平クロス0)',flats.length===0,flats.slice(0,8).join(' / '));}
// 6. 押さえている帯の中にノーツを置かない(2026-10-13 社長の決定)。前からある譜面は控えの件数を上限に、新しい譜面は0
{const caps=JSON.parse(fs.readFileSync(path.join(__dirname,'rhythm-held-band-existing.json'),'utf8')).charts||{},bad=[];let wide=0;
  for(const s of [...(runtime.RHYTHM_SONGS||[]),...(runtime.RHYTHM_PROTO_SONGS||[])])for(const [d,c] of Object.entries(s.difficulties||{})){
    if(!c||!Array.isArray(c.notes))continue;const key=`${s.songId}/${d}`,all=R.onHeldBand(c.notes),list=all.filter(x=>x.blocked),limit=caps[key]||0;wide+=all.length-list.length;
    if(list.length>limit)bad.push(`${key} ${list.length}件`+(limit?`(上限${limit})`:'')+` ${list.slice(0,6).map(x=>`${(x.at/1000).toFixed(2)}秒(${R.HELD_BAND_KINDS[x.kind]})`).join(' ')}`);}
  ok('押さえている帯の中にノーツを置かない(前からある譜面は控えの件数より増えない・新しい譜面は0)',bad.length===0,bad.slice(0,6).join(' / '));
  console.log(`参考: 両方幅1.5以上の半レーンの重なり(許す) ${wide}件 / 控えに残っている置かない形 ${Object.values(caps).reduce((a,b)=>a+b,0)}件(${Object.keys(caps).length}譜面)`);}
// 7. 見分けにくい所(2026-10-21 社長「見分けづらいってのが相当難易度高い」)。見分けにくい形を入れない決まりで作った HELL は、ゲームに読み込んだ形で0。
//   数え方は同時のノーツの並び順で変わらない(Journey の HELL で、道具の形では0・ゲームの形では2と食い違った)
{const NO_CONFUSE=['rose_hell_debug','rose_short_hell_debug','sad_song_hell_debug','sad_song_short_hell_debug','toward_the_stars_short_hell_debug','anima_hell_debug','journey_hell_debug'];
  const bad=[];
  for(const id of NO_CONFUSE){const s=(runtime.RHYTHM_PROTO_SONGS||[]).find(x=>x.songId===id),c=s&&s.difficulties&&s.difficulties.HELL;
    if(!c||!Array.isArray(c.notes)||!c.notes.length){bad.push(`${id} 譜面が無い`);continue;}
    const cf=R.skyConfusable(c.notes);if(cf.length)bad.push(`${id} ${cf.length}件 ${cf.slice(0,4).map(x=>`${(x.at/1000).toFixed(2)}秒`).join(' ')}`);}
  ok('見分けにくい形を入れない決まりで作った HELL は、ゲームの形で見分けにくい所0',bad.length===0,bad.join(' / '));
  // 同時の点の並びを入れ替えても数が同じ(同じ時刻のノーツを逆順にして数え直す)
  const flip=notes=>{const out=notes.slice().sort((a,b)=>a.timeMs-b.timeMs);for(let i=0;i<out.length;){let j=i;while(j+1<out.length&&out[j+1].timeMs-out[i].timeMs<=2)j++;
    out.splice(i,j-i+1,...out.slice(i,j+1).reverse());i=j+1;}return out;};
  const diff=[];
  for(const s of runtime.RHYTHM_PROTO_SONGS||[])for(const [d,c] of Object.entries(s.difficulties||{})){if(!c||!Array.isArray(c.notes)||!R.hasSky(c.notes))continue;
    const a=R.skyConfusable(c.notes).length,b=R.skyConfusable(flip(c.notes)).length;if(a!==b)diff.push(`${s.songId}/${d} ${a}→${b}`);}
  ok('見分けにくい所の数は、同時のノーツの並び順で変わらない',diff.length===0,diff.slice(0,6).join(' / '));}
// 6-2. 山場で片手空中(rhythm-hell-mix.js の peakSky・2026-12-10 社長の決定 r1210-096「山場だけ見分けにくい形を許す」)。
//   書いた曲の HELL は、見分けにくい所が書いた区間の中だけ(外は0)・区間は合わせて曲の長さの12%まで
{const HM=require('./rhythm-hell-mix.js'),bad=[];let n=0;
  for(const [id,conf] of Object.entries(HM.SONGS||{})){if(!Array.isArray(conf.peakSky)||!conf.peakSky.length)continue;
    const s=(runtime.RHYTHM_PROTO_SONGS||[]).find(x=>x.songId===`${id}_hell_debug`),c=s&&s.difficulties&&s.difficulties.HELL;if(!c||!Array.isArray(c.notes)||!c.notes.length)continue;n++;
    const inW=t=>conf.peakSky.some(w=>t>=w[0]&&t<w[1]),out=R.skyConfusable(c.notes).filter(v=>!inW(v.at));
    const ts=c.notes.map(x=>x.timeMs),span=Math.max(...c.notes.map(x=>Number(x.endTimeMs)||x.timeMs))-Math.min(...ts),used=conf.peakSky.reduce((a,w)=>a+(w[1]-w[0]),0);
    if(out.length)bad.push(`${id} 区間の外に${out.length}件 ${out.slice(0,4).map(v=>(v.at/1000).toFixed(2)+'秒').join(' ')}`);
    if(used>span*HM.PEAK_SHARE+1)bad.push(`${id} 区間が${(used/1000).toFixed(1)}秒(曲の${Math.round(HM.PEAK_SHARE*100)}%=${(span*HM.PEAK_SHARE/1000).toFixed(1)}秒まで)`);}
  ok(`山場で片手空中(peakSky)の HELL は、見分けにくい所が区間の中だけ・区間は曲の12%まで(${n}曲)`,bad.length===0,bad.join(' / '));}
// 7. 空中が絡む「指が同じ位置に来る形」(空中スライドの通り道・押さえている所の真上真下)は、HELL の Lv. ごとの許す数まで
//    (2026-10-22 社長「空中入り交じるとまじで厳しいからなんでもかんでもそういうのいれないで。高難易度ならまだしも」。
//    許す数は Lv.45未満0・45〜54は2・55〜64は4・65以上は6。rhythm-hell-sameplace-fix.js の SAME_PLACE_ALLOW)。
//    直したあとも許す数を超えて残った曲は、そのときの件数を上限にする(これ以上ふやさない)。新しい HELL は rhythm-hell-mix.js が直して書く
{const SP=require('./rhythm-hell-sameplace-fix.js');
  const OVER_CAP={monster_hero_another:1,six_eternel_beat:5,stay_with_me:2,kiki_issen:3,sad_song_short:1};
  const bad=[];
  for(const s of runtime.RHYTHM_PROTO_SONGS||[]){const c=(s.difficulties||{}).HELL;if(!c||!Array.isArray(c.notes)||!R.hasSky(c.notes))continue;
    // 許す数は、譜面を作ったときの Lv.(付け直す前の Lv. の控え・2026-12-10 r1210-090)で決める。控えに無い新しい曲は表示の Lv.
    const id=s.songId.replace(/_hell_debug$/,''),lv=runtime.chartJudgeLevel?runtime.chartJudgeLevel(id,'HELL',c):c.level;
    const n=SP.skyHits(c.notes).length,cap=Math.max(SP.SAME_PLACE_ALLOW(lv),OVER_CAP[id]||0);
    if(n>cap)bad.push(`${id} Lv.${lv} ${n}件(上限${cap})`);}
  ok('HELL の「指が同じ位置に来る形」は Lv. ごとの許す数まで',bad.length===0,bad.slice(0,8).join(' / '));}
// 8. 押さえ中の交差を控えより増やさない(控えに無い譜面は0)
{const now=heldCrossCounts(),b=fs.existsSync(HELD_CROSS_BASELINE)?JSON.parse(fs.readFileSync(HELD_CROSS_BASELINE,'utf8')).charts:null;
  ok('押さえ中の交差の控え(rhythm-held-cross-baseline.json)がある',!!b);
  if(b){const worse=Object.entries(now).filter(([k,n])=>n>(b[k]??0)).map(([k,n])=>`${k} ${b[k]??'新しい譜面 0'}→${n}`);
    ok('公開中の MASTER・HELL で、押さえ中の交差が控えより増えていない(新しい譜面は0。直す道具: rhythm-held-cross.js --fix)',worse.length===0,worse.slice(0,6).join(' / '));
    // 物差しが正しく数える: Desert Crown HELL は直したので0(2.99秒・3.29秒のように帯の左右両側へ来るタップを数えていた)
    ok('押さえ中の交差: 直した Desert Crown HELL は0',now['desert_crown/HELL']===0,String(now['desert_crown/HELL']));}
  // 物差しの正しさ(作った小さな譜面): 真ん中のホールドを押さえたまま左右両側へタップ → 1件 / 片側だけ → 0件
  const tp=(t,sub)=>({type:'TAP',timeMs:t,lane:Math.floor(sub/2),subLane:sub,subLaneWidth:2}),hd={type:'HOLD',timeMs:1000,endTimeMs:3000,lane:2,subLane:5,subLaneWidth:2};
  const X=require('./rhythm-held-cross.js');
  ok('押さえ中の交差: 帯の左右両側へ来るタップを数え、片側だけなら数えない',X.heldCrosses([hd,tp(1500,0),tp(2000,10)]).list.length===1&&X.heldCrosses([hd,tp(1500,0),tp(2000,1)]).list.length===0);}
// 9. 親指2本のモデルの「押せない」(横持ち・縦持ち)を控えより増やさない(控えに無い譜面は0)
{const now=thumbImpossibleCounts(),b=fs.existsSync(THUMB_BASELINE)?JSON.parse(fs.readFileSync(THUMB_BASELINE,'utf8')).charts:null;
  ok('押せない(親指2本)の控え(rhythm-thumb-impossible-baseline.json)がある',!!b);
  if(b){const worse=Object.entries(now).filter(([k,n])=>n>(b[k]??0)).map(([k,n])=>`${k} ${b[k]??'新しい譜面 0'}→${n}`);
    ok('公開中の MASTER・HELL で、親指2本の「押せない」(横持ち・縦持ち)が控えより増えていない(新しい譜面は0)',worse.length===0,worse.slice(0,6).join(' / '));
    ok('押せない(親指2本): 直した Desert Crown HELL は横持ち・縦持ちとも0',now['desert_crown/HELL/landscape']===0&&now['desert_crown/HELL/portrait']===0,`${now['desert_crown/HELL/landscape']}/${now['desert_crown/HELL/portrait']}`);}}
console.log(ng?`\n✗ ${ng}件NG`:'\nすべてOK');
process.exit(ng?1:0);
