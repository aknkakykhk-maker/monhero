// モンヒロビートの演奏の「初めの設定」を見張る(2026-12-23 社長「デフォルトはかえてね 演奏の」)。
//
//   node tools/mode/rhythm-first-settings-check.js
//
// 決まり
//   ・SINGULARITY の公開の印が入った版から、初めて演奏する人は「月蝕（固定）」・視点演出は切で始まる。印が切のあいだは、全部今のまま
//   ・もう遊んでいる人は「そのまま」。設定を1度も保存していなくても、保存に描画方式の項目が無くても、今までどおり「月蝕」
//   ・「最初の設定に戻す」は、印が入っていれば誰でも「月蝕（固定）」
//   ・鑑賞の初めの値は変えない
//   ・保存してある設定は1文字も書き換えない(CLAUDE.md ⑦)
// 本物の部品(13・18・25)と本物の復元の口を、にせの保存の上で動かす。「開き直す」は、同じ保存のまま部品を読み直すこと。
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8'),P='monster-hero/src/parts/';
let failed=0;const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const KEY={settings:'mh_rhythm_settings_v1',view:'mh_rhythm_view_options_v1',first:'mh_rhythm_first_lane_v1',best:'mh_rhythm_best_v1',best2:'mh_rhythm_best_v2',rank:'mh_rhythm_rank_v1'};

const data=read('monster-hero/data/rhythm-mode.js'),RELEASE=/const RHYTHM_SINGULARITY_RELEASE=(true|false);/;
if(!RELEASE.test(data)){console.log('NG: 公開の印 RHYTHM_SINGULARITY_RELEASE が見つからない');process.exit(1);}
// 部品から、使う関数と、それが使う物だけを本物のまま取り出す(ほかの部品の都合で動かなくならないように)
const WANT=['DEFAULT_RHYTHM_SETTINGS','normalizeRhythmSettings','rhythmStartSettings','rhythmFirstLane','rhythmUnsavedSettings','rhythmUnsavedSettingsNow','rhythmViewFirstFromPlay','rhythmViewOptionsFromPlay','rhythmLaneStyleHint','restoreRhythmPlayDefaultsOnce','saveRhythmSettings','storeGet','storeSet'];
const pieces=[],byName=new Map(),used=new Set();
for(const file of ['10-core.jsx','13-bgm-and-rhythm-settings.jsx','18-player-rank.jsx','25-storage.jsx']){const src=read(P+file);
  for(const node of require('@babel/parser').parse(src,{sourceType:'script',plugins:['jsx']}).program.body){
    const names=node.type==='FunctionDeclaration'?[node.id.name]:node.type==='VariableDeclaration'?node.declarations.map(d=>d.id.name).filter(Boolean):[];if(!names.length)continue;
    const piece={code:src.slice(node.start,node.end)};pieces.push(piece);names.forEach(n=>byName.set(n,piece));}}
const take=name=>{const piece=byName.get(name);if(!piece||used.has(piece))return;used.add(piece);for(const m of piece.code.replace(/\/\/.*$/gm,'').matchAll(/[A-Za-z_$][\w$]*/g))take(m[0]);};
WANT.forEach(take);
const missing=WANT.filter(n=>!byName.has(n));if(missing.length){console.log('NG: 部品に見つからない: '+missing.join('・'));process.exit(1);}
const logic=new vm.Script(pieces.filter(x=>used.has(x)).map(x=>x.code).join('\n')+`\n;globalThis.g={${WANT.join(',')}};`,{filename:'parts-13-18-25'});
const mode=on=>new vm.Script(data.replace(RELEASE,`const RHYTHM_SINGULARITY_RELEASE=${on};`),{filename:'rhythm-mode.js'}),MODE={true:mode(true),false:mode(false)};
// 端末1台。store は保存(開き直しても残る)。calm … 端末で「視差効果を減らす」を入れている
const open=(store,{on=true,calm=false}={})=>{
  const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{store.set(k,String(v));},removeItem:k=>{store.delete(k);},key:i=>[...store.keys()][i]??null,get length(){return store.size;}};
  const matchMedia=q=>({matches:calm&&/reduced-motion/.test(q),addEventListener(){},addListener(){}});
  const window={localStorage,matchMedia,addEventListener(){},dispatchEvent(){},location:{search:'',hash:''}},element=()=>({style:{},dataset:{},setAttribute(){},appendChild(){},addEventListener(){}}),document={addEventListener(){},querySelector:()=>null,createElement:element,head:element(),body:element(),documentElement:element(),visibilityState:'visible'};
  const React={useState:v=>[typeof v==='function'?v():v,()=>{}],useRef:v=>({current:v}),useEffect(){},useMemo:f=>f(),useCallback:f=>f};
  const ctx=vm.createContext({window,document,localStorage,matchMedia,navigator:{userAgent:''},performance,console,setTimeout,clearTimeout,React,...React,CustomEvent:class{},RELEASE_FLAGS:{rhythmHell:true}});
  MODE[on].runInContext(ctx);logic.runInContext(ctx);
  const g=ctx.g;
  return {g,
    // 60-app.jsx の3つの入口と同じ読み方
    play:async()=>g.normalizeRhythmSettings(await g.restoreRhythmPlayDefaultsOnce(await g.storeGet(KEY.settings,await g.rhythmUnsavedSettings(),false))),
    // 60-app.jsx の ensureRhythmViewOptions が、初めて鑑賞を開いた時に作る値
    view:async play=>g.rhythmViewOptionsFromPlay(g.rhythmViewFirstFromPlay(play,await g.rhythmFirstLane()),{}),
  };
};
const put=o=>new Map(Object.entries(o).map(([k,v])=>[k,typeof v==='string'&&v.startsWith('raw:')?v.slice(4):JSON.stringify(v)]));
const look=s=>`${s.laneStyle}${s.eclipseView?'+視点':''}`,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const played={six_eternel_beat:{HARD:{bestScore:812000,maxCombo:120,played:true,clear:true}}};
const old={bgmVolume:70,noteSpeed:8.5,noteSeVolume:40}; // 描画方式ができる前に保存した設定

(async()=>{
  const dev=open(new Map()).g,START=dev.normalizeRhythmSettings(dev.rhythmStartSettings()),NOW=open(new Map(),{on:false}).g.normalizeRhythmSettings(null);
  ok('印が入った版の初めの値は「月蝕（固定）」・視点演出は切。ほかの項目は今の初めの値と同じ',START.laneStyle==='ECLIPSE_STILL'&&START.eclipseView===false&&same({...START,laneStyle:'ECLIPSE'},NOW),look(START));

  // ① 保存が1つも無い人
  {const store=new Map(),a=await open(store).play();ok('保存なし → 「月蝕（固定）」・視点演出は切',look(a)==='ECLIPSE_STILL',look(a));
    ok('観戦の道も、同じ初めの値で描く',look(open(store).g.normalizeRhythmSettings(open(store).g.rhythmUnsavedSettingsNow()))==='ECLIPSE_STILL');
    ok('設定の保存は作らない(決めた印だけを新しいキーに書く)',!store.has(KEY.settings)&&store.get(KEY.first)==='"STILL"',[...store.keys()].join('・'));
    // 遊ぶと記録ができる。次に開いても変わらない
    for(const [k,v] of put({[KEY.best]:played,[KEY.rank]:{v:1,xp:40}}))store.set(k,v);
    const b=await open(store).play();ok('その人が遊んで記録ができた後に開き直しても、「月蝕（固定）」のまま',look(b)==='ECLIPSE_STILL',look(b));
    // 設定を1つ変えて保存しても、描画方式は動かない
    const d=open(store);await d.g.saveRhythmSettings({...await d.play(),noteSpeed:7});const c=await open(store).play();ok('その人がほかの設定を変えて保存しても、描画方式は「月蝕（固定）」のまま',look(c)==='ECLIPSE_STILL'&&c.noteSpeed===7,look(c));}
  // ② 保存があって、描画方式の項目だけ無い人
  {const store=put({[KEY.settings]:old}),before=store.get(KEY.settings),a=await open(store).play();ok('保存あり・描画方式の項目なし → 今までどおり「月蝕」',look(a)==='ECLIPSE'&&a.noteSpeed===8.5,look(a));ok('その人の保存は、1文字も変わらない',store.get(KEY.settings)===before);}
  // ③ 保存があって、選んである人
  for(const [name,laneStyle,eclipseView,want] of [['「月蝕」','ECLIPSE',false,'ECLIPSE'],['「月蝕」+視点演出','ECLIPSE',true,'ECLIPSE+視点'],['「月蝕（固定）」','ECLIPSE_STILL',false,'ECLIPSE_STILL'],['「クラシック」','CLASSIC',false,'CLASSIC']]){
    const store=put({[KEY.settings]:{...old,laneStyle,eclipseView}}),before=store.get(KEY.settings),a=await open(store).play();ok(`保存あり・${name} → そのまま`,look(a)===want&&store.get(KEY.settings)===before,look(a));}
  // ④ 印が切なら、全部今のまま・何も書かない
  {const cases=[new Map(),put({[KEY.best]:played}),put({[KEY.settings]:old}),put({[KEY.settings]:{...old,laneStyle:'ECLIPSE_STILL'}}),put({[KEY.first]:'STILL'})],got=[];
    for(const store of cases){const d=open(store,{on:false});got.push(look(await d.play())+'/'+look(d.g.normalizeRhythmSettings(d.g.rhythmUnsavedSettingsNow()))+(store.get(KEY.first)&&store!==cases[4]?' 書いた':''));}
    ok('印が切 → 保存なし・記録だけ・項目なし・固定・決めた印がある、のどれも今のまま',same(got,['ECLIPSE/ECLIPSE','ECLIPSE/ECLIPSE','ECLIPSE/ECLIPSE','ECLIPSE_STILL/ECLIPSE','ECLIPSE/ECLIPSE']),got.join('・'));
    ok('印が切 → 「最初の設定に戻す」も、描画方式の一言も今のまま',same(open(new Map(),{on:false}).g.normalizeRhythmSettings(open(new Map(),{on:false}).g.rhythmStartSettings()),NOW)&&/^標準。/.test(open(new Map(),{on:false}).g.rhythmLaneStyleHint('ECLIPSE')));}
  // ⑤ 設定は1度も保存していないが、もう遊んでいる人
  for(const [name,data] of [['自己ベストがある',{[KEY.best]:played}],['新しい数え方の自己ベストだけがある',{[KEY.best2]:played}],['ビートランクの経験値だけがある',{[KEY.rank]:{v:1,xp:12}}]]){
    const store=put(data),a=await open(store).play(),b=await open(store).play();ok(`設定の保存なし・${name}人 → もう遊んでいるので「月蝕」のまま`,look(a)==='ECLIPSE'&&look(b)==='ECLIPSE'&&store.get(KEY.first)==='"MOVE"'&&!store.has(KEY.settings),look(a));}
  // ⑥ 保存が壊れている人
  {const store=put({[KEY.settings]:'raw:{"noteSpeed":8.5,'}),a=await open(store).play();ok('保存が壊れていて読めない人 → 今までどおり「月蝕」',look(a)==='ECLIPSE'&&store.get(KEY.first)==='"MOVE"',look(a));}
  {const store=put({[KEY.first]:'raw:"こわれた"'}),a=await open(store).play();ok('決めた印が知らない値なら、決め直す',look(a)==='ECLIPSE_STILL'&&store.get(KEY.first)==='"STILL"');}
  // ⑦ 最初の設定に戻す
  {const d=open(put({[KEY.settings]:{...old,laneStyle:'ECLIPSE',eclipseView:true}})),a=d.g.normalizeRhythmSettings(d.g.rhythmStartSettings());ok('「最初の設定に戻す」は、前から遊んでいる人でも「月蝕（固定）」・視点演出は切',look(a)==='ECLIPSE_STILL');
    ok('設定の一言の「標準。」も「月蝕（固定）」へ移る',/^標準。/.test(d.g.rhythmLaneStyleHint('ECLIPSE_STILL'))&&!/標準/.test(d.g.rhythmLaneStyleHint('ECLIPSE'))&&!!d.g.rhythmLaneStyleHint('CLASSIC'));}
  // ⑧ 鑑賞の初めの値
  {const fresh=open(new Map()),a=await fresh.view(await fresh.play());ok('鑑賞の初めの値は変わらない: 初めての人でも「月蝕」',look(a)==='ECLIPSE',look(a));
    const store=new Map(),d=open(store);await d.g.saveRhythmSettings({...await d.play(),noteSpeed:9});const e=open(store),b=await e.view(await e.play());ok('初めての人が、演奏の設定を保存してから初めて鑑賞を開いても「月蝕」(ほかの項目は写す)',look(b)==='ECLIPSE'&&b.noteSpeed===9,look(b));
    const vet=open(put({[KEY.settings]:{...old,laneStyle:'ECLIPSE_STILL'},[KEY.best]:played})),c=await vet.view(await vet.play());ok('前から「月蝕（固定）」を選んでいる人は、今までどおりそのまま写る',look(c)==='ECLIPSE_STILL',look(c));
    const pick=open(put({[KEY.first]:'STILL',[KEY.settings]:{...old,laneStyle:'CLASSIC'}})),h=await pick.view(await pick.play());ok('初めての人が自分で選んだ「クラシック」は、そのまま写る',look(h)==='CLASSIC',look(h));}
  // ⑨ 端末で動きを減らしている人は、演奏も鑑賞も今までどおり「月蝕（固定）」
  {const got=[];for(const on of [true,false]){const d=open(new Map(),{on,calm:true}),a=await d.play();got.push(look(a),look(await d.view(a)));}ok('端末で「視差効果を減らす」を入れている人は、演奏も鑑賞も今までどおり「月蝕（固定）」',got.every(x=>x==='ECLIPSE_STILL'),got.join('・'));}
  // ⑩ 機種を替えた人: 新しい端末で1度開いてから、前の端末のバックアップを戻す
  {const restore=(store,backup)=>{const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{store.set(k,String(v));},removeItem:k=>{store.delete(k);},key:i=>[...store.keys()][i]??null,get length(){return store.size;}};
      const win={localStorage,location:{reload(){}},mhBlockStorageWrites(){}},ctx=vm.createContext({window:win,document:{addEventListener(){},querySelectorAll:()=>[],documentElement:{},readyState:'loading'},MutationObserver:class{observe(){}},setTimeout:()=>0});
      vm.runInContext(read('monster-hero/data/mhsave-backup.js'),ctx);const data=Object.fromEntries(put(backup));win.mhApplyBackupRestore(data,Object.keys(data));};
    const run=async backup=>{const store=new Map();await open(store).play();restore(store,{mh_onboarded:true,...backup});return {s:await open(store).play(),store};};
    const a=await run({[KEY.best]:played});ok('前の端末の記録を戻した人(設定の保存なし) → 決め直して「月蝕」',look(a.s)==='ECLIPSE'&&a.store.get(KEY.first)==='"MOVE"',look(a.s));
    const b=await run({[KEY.best]:played,[KEY.first]:'STILL'});ok('印が入ってから始めた人のバックアップなら、「月蝕（固定）」のまま',look(b.s)==='ECLIPSE_STILL',look(b.s));}

  // 入口の取りこぼし。演奏の設定を読む所・戻す所・比べる所に、古い初めの値を直に渡していないか(音量だけを読む 39-rhythm-song-owned は対象外)
  const left=[];for(const f of fs.readdirSync(path.join(ROOT,P)).filter(x=>x.endsWith('.jsx')&&x!=='39-rhythm-song-owned.jsx'))
    for(const m of read(P+f).matchAll(/storeGet\(RHYTHM_SETTINGS_KEY,\s*DEFAULT_RHYTHM_SETTINGS|normalizeRhythmSettings\(DEFAULT_RHYTHM_SETTINGS\)/g))left.push(f+' '+m[0]);
  ok('演奏の設定を読む・戻す・比べる所は、全部この初めの値を通す',!left.length,left.join(' / '));
  const app=read(P+'60-app.jsx');
  ok('起動・ソロの入口・デバッグの入口の3か所が、同じ読み方をする',(app.match(/storeGet\(RHYTHM_SETTINGS_KEY,\s*await rhythmUnsavedSettings\(\),\s*false\)/g)||[]).length===3);
  ok('鑑賞を初めて開く所は初めの値を守り、「演奏から写す」はそのまま写す',/value = rhythmViewFromPlay\(rhythmViewFirstFromPlay\(rhythmSettings, await rhythmFirstLane\(\)\)\)/.test(app)&&/onCopyPlay=\{\(\)=>changeRhythmViewOptions\(rhythmViewFromPlay\(\)\)\}/.test(app));
  console.log(failed?`\n${failed}件 NG`:'\nすべてOK');process.exit(failed?1:0);
})().catch(e=>{console.log('NG: 途中で止まった',e&&e.stack||e);process.exit(1);});
