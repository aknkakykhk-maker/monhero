// 光の輪に花が咲くまで。タイトル・台本・絵は入口を押すまで読み込まない。
const XMAS_SPECIAL_OPEN = true;
const xmasSpecialKey = 'mh_xmas_special_2026_v1';
// 特別編の音量は、事件簿と同じ「ゲームの音量とは別枠」(r1223-592 社長「付ける」)。ここ1か所で入・切。切にすると、ゲームの音量に従い、「音量」のボタンも出ない。
const XMAS_SPECIAL_OWN_VOLUME = true;
// 別枠の音量 { v:1, bgm, se, amb }(0〜100)。つまみを動かした人だけ保存する。目盛りの聞こえ方は事件簿と同じ(100 = ゲームの音量 100)。
const xmasSpecialVolumeKey = 'mh_xmas_special_volume_v1';
const xmasSpecialVolumeKinds = [
  {k:'bgm',label:'曲',gradient:'from-fuchsia-500 to-pink-500',ring:'border-fuchsia-400'},
  {k:'se',label:'効果音',gradient:'from-cyan-500 to-indigo-500',ring:'border-indigo-400'},
  {k:'amb',label:'環境音',gradient:'from-emerald-500 to-teal-500',ring:'border-emerald-400'},
];
// 無い・壊れている値は 50(社長「始めは50」r1223-592)。ゲームの音量が 0(消音)の時は、ここの値に関わらず鳴らさない。
function xmasSpecialVolumeOf(raw) {
  const at=k=>Number.isFinite(raw?.[k])?Math.max(0,Math.min(100,Math.round(raw[k]))):50;
  return {v:1,bgm:at('bgm'),se:at('se'),amb:at('amb')};
}
function useXmasSpecialVolume() {
  const [vol,setVol]=useState(null);
  const timer=useRef(null);
  useEffect(()=>{
    if (!XMAS_SPECIAL_OWN_VOLUME) return undefined;
    let alive=true;
    const start=raw=>{ if (alive) setVol(xmasSpecialVolumeOf(raw)); };
    storeGet(xmasSpecialVolumeKey,null,false).then(start,()=>start(null));
    return ()=>{ alive=false; Audio_.setNovelVolume(null); };
  },[]);
  useEffect(()=>{ if (vol) Audio_.setNovelVolume({bgm:Math.pow(vol.bgm/100,4),se:Math.pow(vol.se/100,3),amb:Math.pow(vol.amb/100,3),clock:0}); },[vol]);
  const change=(k,n)=>{
    const next={...vol,[k]:Math.max(0,Math.min(100,Math.round(Number(n)||0)))};
    setVol(next);
    clearTimeout(timer.current);
    timer.current=setTimeout(()=>{ storeSet(xmasSpecialVolumeKey,next,false).catch(()=>{}); },300);
  };
  return [vol,change];
}
const xmasArtFiles = {
  armed: 'images/xmas-special-2026/armed.webp',
  bare: 'images/xmas-special-2026/bare.webp',
  bouquet: 'images/xmas-special-2026/bouquet.webp',
  bracelet: 'images/xmas-special-2026/bracelet.webp',
  flowers: 'images/xmas-special-2026/flowers.webp',
  g01: 'images/xmas-special-2026/g01.webp',
  g02: 'images/xmas-special-2026/g02.webp',
  g03: 'images/xmas-special-2026/g03.webp',
  g04a: 'images/xmas-special-2026/g04a.webp',
  g04b: 'images/xmas-special-2026/g04b.webp',
  g04c: 'images/xmas-special-2026/g04c.webp',
  g04d: 'images/xmas-special-2026/g04d.webp',
  g04e: 'images/xmas-special-2026/g04e.webp',
  g05: 'images/xmas-special-2026/g05.webp',
  g08: 'images/xmas-special-2026/g08.webp',
  g10: 'images/xmas-special-2026/g10.webp',
  g12: 'images/xmas-special-2026/g12.webp',
  g13: 'images/xmas-special-2026/g13.webp',
  g14: 'images/xmas-special-2026/g14.webp',
  halo: 'images/xmas-special-2026/halo.webp',
  joy: 'images/xmas-special-2026/joy.webp',
  issa_serious: 'images/xmas-special-2026/issa-serious.webp',
  issa_pain: 'images/xmas-special-2026/issa-pain.webp',
  issa_down: 'images/xmas-special-2026/issa-down.webp',
  issa_gentle: 'images/xmas-special-2026/issa-gentle.webp',
  issa_peace: 'images/success/issa-hakase.png',
  memory1: 'images/xmas-special-2026/memory1.webp',
  memory2: 'images/xmas-special-2026/memory2.webp',
  memory3: 'images/xmas-special-2026/memory3.webp',
  memory4: 'images/xmas-special-2026/memory4.webp',
  sleep: 'images/xmas-special-2026/sleep.webp',
  sword: 'images/xmas-special-2026/sword.webp',
  t01: 'images/xmas-special-2026/t01.webp',
  t02: 'images/xmas-special-2026/t02.webp',
  weak: 'images/xmas-special-2026/weak.webp',
  worry: 'images/xmas-special-2026/worry.webp',
  ichika01: 'images/xmas-special-2026/ichika/illust-01.webp',
  ichika02: 'images/xmas-special-2026/ichika/illust-02.webp',
  ichika03: 'images/xmas-special-2026/ichika/illust-03.webp',
  ichika04: 'images/xmas-special-2026/ichika/illust-04.webp',
  ichika05: 'images/xmas-special-2026/ichika/illust-05.webp',
  ichika06: 'images/xmas-special-2026/ichika/illust-06.webp',
  ichika07: 'images/xmas-special-2026/ichika/illust-07.webp',
  ichika08: 'images/xmas-special-2026/ichika/illust-08.webp',
  ichika09: 'images/xmas-special-2026/ichika/illust-09.webp',
  ichika10: 'images/xmas-special-2026/ichika/illust-10.webp',
  ichika11: 'images/xmas-special-2026/ichika/illust-11.webp',
  ichika12: 'images/xmas-special-2026/ichika/illust-12.webp',
  ichika13: 'images/xmas-special-2026/ichika/illust-13.webp',
  ichika14: 'images/xmas-special-2026/ichika/illust-14.webp',
  ichika15: 'images/xmas-special-2026/ichika/illust-15.webp',
  ichika16: 'images/xmas-special-2026/ichika/illust-16.webp',
  ichika17: 'images/xmas-special-2026/ichika/illust-17.webp',
  ichika18: 'images/xmas-special-2026/ichika/illust-18.webp',
  ichika19: 'images/xmas-special-2026/ichika/illust-19.webp',
  ichika20: 'images/xmas-special-2026/ichika/illust-20.webp',
  ichika21: 'images/xmas-special-2026/ichika/illust-21.webp',
  ichika22: 'images/xmas-special-2026/ichika/illust-22.webp',
  ichika23: 'images/xmas-special-2026/ichika/illust-23.webp',
  ichika24: 'images/xmas-special-2026/ichika/illust-24.webp',
  ichika25: 'images/xmas-special-2026/ichika/illust-25.webp',
  ichika26: 'images/xmas-special-2026/ichika/illust-26.webp',
  ichika27: 'images/xmas-special-2026/ichika/illust-27.webp',
  ichika28: 'images/xmas-special-2026/ichika/illust-28.webp',
  ichika29: 'images/xmas-special-2026/ichika/illust-29.webp',
  ichika30: 'images/xmas-special-2026/ichika/illust-30.webp',
  ichika31: 'images/xmas-special-2026/ichika/illust-31.webp',
};
const xmasArt = name => xmasArtFiles[name];
// 絵の縦横比を保ったまま、縦画面にも横画面にも場面の目印を残す。
function xmasLab(scene,broken) {
  if (/入口/.test(scene)) return ['images/xmas-special-2026/lab-entry.webp','50% 69%'];
  if (/処置室/.test(scene)) return ['images/xmas-special-2026/lab-treatment.webp','56.6% 43%'];
  if (/モンスターたちの部屋|^研究所／過去の記憶/.test(scene)) return ['images/xmas-special-2026/lab-playroom.webp','54% 68%'];
  if (/廊下/.test(scene)) return broken?['images/xmas-special-2026/lab-corridor-broken.webp','78% 50%','50% 35%']:['images/xmas-special-2026/lab-corridor.webp','50% 50%','50% 35%'];
  if (/深夜/.test(scene)) return ['images/xmas-special-2026/lab-night.webp','50% 51%'];
  return ['images/xmas-special-2026/lab-day.webp','50% 51%'];
}
const xmasSpecialSe = {
  'シャッター音':'audio/se-flower-story-shutter.mp3',
  '軽快なクリスマスのメロディ':'audio/se-flower-story-toy-santa.mp3',
  'マイクの音':'audio/se-flower-story-mic-check.mp3',
  '拍手と歓声':'audio/se-flower-story-cheer-claps.mp3',
  '笑い声と拍手':'audio/se-flower-story-laugh-claps.mp3',
  '拍手':'audio/se-flower-story-applause.mp3',
  '爆発音':'audio/se-flower-story-lab-blast.mp3',
};
function xmasRestore(raw) {
  const last = Number.isInteger(raw?.last) && raw.last >= 0 && raw.last <= 13 ? raw.last : 0;
  const chapter = Number.isInteger(raw?.chapter) && raw.chapter >= 0 && raw.chapter <= last ? raw.chapter : last;
  const line = Number.isInteger(raw?.line) && raw.line >= 0 && raw.line < 10000 ? raw.line : 0;
  // front … いちばん先の話(last)の読みかけの所。前の話を読み返しても、ここは動かさない(前のしおりには無いので、その時は line から)。done … 最後の話まで読み終えた
  const front = Number.isInteger(raw?.front) && raw.front >= 0 && raw.front < 10000 ? raw.front : chapter === last ? line : 0;
  return {last,chapter,line,front,done:raw?.done === true, thoughts:raw?.thoughts !== false};
}
// 「お話を選ぶ」の絵(各話の1枚)。まだ読み終えていない話には、表紙の絵を出す
const xmasSpecialPics = ['ichika01','g01','ichika04','ichika07','g02','g12','ichika13','ichika14','ichika18','ichika26','g03','ichika30','g10','ichika31'];
const xmasChapterState = (b,ch) => ch<b.last || (ch===13 && b.done) ? '読んだ' : b.front>0 ? '途中' : '次のお話';
// 連打や閉じてすぐの再開でも、前の書き込みが終わってから次のしおりを扱う。
let xmasBookmarkWrite = Promise.resolve(true);
async function xmasReadBookmark() {
  await xmasBookmarkWrite;
  const saved = await storeGet(xmasSpecialKey,undefined);
  // アプリ側が空で、従来の端末側だけにしおりが残っている場合も拾う。開くだけでは書き直さない。
  return xmasRestore(saved === undefined && hasWinStorage() ? reloadReadJson(xmasSpecialKey) : saved);
}
// 段落番号は正式脚本各話の本文だけを0から数える。心の声を隠してもずらさない。
const xmasCuts = {
  2:[[79,100,'g01']],4:[[187,195,'g05']],5:[[362,380,'g02']],
  6:[[149,178,'g12'],[371,378,'g14']],7:[[203,203,'memory1'],[204,204,'memory4']],
  11:[[13,31,'g03'],[272,279,'g08']],
  12:[[35,60,'g04a'],[61,61,'g04b'],[86,90,'g13'],[99,109,'g04a'],[110,118,'g04b'],[119,128,'g04c'],[129,132,'g04d'],[133,139,'g04e']],
  13:[[78,95,'g10']],14:[[38,43,'memory1'],[74,79,'memory2'],[97,100,'memory3'],[115,122,'g13'],[138,144,'g13'],[146,157,'memory4']]
};
// 作者指定の追加CG。引用文から対応づけた、元の本文行番号（0始まり・終端を含まない）。
const xmasIchikaCgCuts = {
  1:[[167,174,'ichika01']],
  2:[[323,328,'ichika02']],
  3:[[20,22,'ichika03'],[103,115,'ichika04'],[117,122,'ichika04'],[127,130,'ichika04'],[159,161,'ichika04'],[177,182,'ichika04'],[280,298,'ichika05']],
  4:[[24,34,'ichika06'],[70,84,'ichika07'],[141,153,'ichika08'],[273,284,'ichika09']],
  5:[[39,48,'ichika10'],[111,121,'ichika11']],
  6:[[47,51,'ichika12']],
  7:[[231,239,'ichika13']],
  8:[[268,275,'ichika14'],[340,345,'ichika15']],
  9:[[72,77,'ichika16'],[176,185,'ichika17'],[269,278,'ichika18'],[293,300,'ichika19']],
  10:[[43,46,'ichika20'],[46,49,'ichika21'],[49,51,'ichika22'],[51,53,'ichika23'],[204,210,'ichika24'],[212,231,'ichika25'],[346,352,'ichika26']],
  11:[[49,81,'ichika27'],[127,132,'ichika28'],[132,142,'ichika29']],
  12:[[249,276,'ichika30']],
  14:[[28,31,'ichika31']],
};
// いちかさんの任意挿絵。番号は台本の元の段落（0始まり）。ファイルを置いた場面だけで読む。
const xmasIchikaSlots = [
  [17,20], [216,219], [268,269], [85,89], [343,345], [104,105], [167,169],
  [332,335], [30,33], [243,243], [152,154], [200,203], [106,109], [53,55],
];
function xmasIchikaFile(n,i) {
  const range=xmasIchikaSlots[n-1];
  if (!range || i<range[0] || i>range[1]) return null;
  return 'images/xmas-special-2026/ichika/ep'+String(n).padStart(2,'0')+'-r'+String(range[0]).padStart(4,'0')+'.webp';
}
function xmasVisible(row, episode, progress) {
  const who = row[1];
  return episode === 14 || !who.includes('心の声') || (progress.thoughts && (!who.endsWith('*') || progress.last === 13));
}
function xmasForm(n,i) {
  if (n===11 && i>=20 && i<332) {
    if (i<50 || (i>=242 && i<248)) return 'bouquet';
    return i>=248 && i<308 ? 'armed' : 'bare';
  }
  return n<5 || (n===5 && i<353) || n===14 || (n===12 && i>=35 && i<133) ? 'halo' : 'flowers';
}
const xmasSpecialStarted = b => !!b && (b.last>0 || b.line>0);
// backTo … 表紙の「戻る」の行き先の言葉(イベントページ / 過去イベントの一覧)
const XmasSpecial = ({onClose,onSpecialBgm,backTo='イベント'}) => {
  const [book,setBook] = useState(null);
  const [progress,setProgress] = useState(xmasRestore);
  const [reading,setReading] = useState(false);
  const [error,setError] = useState('');
  const [unsaved,setUnsaved] = useState(false);
  const [hide,setHide] = useState(false);
  const [index,setIndex] = useState(false);
  const fromList = backTo==='一覧', [direct,setDirect] = useState(false); // direct … 思い出の一覧から、話ごとの一覧へ直に来た(戻ると、表紙をはさまず思い出の一覧へ)
  const [vol,changeVol] = useXmasSpecialVolume();
  const [volOpen,setVolOpen] = useState(false);
  const latestWrite = useRef(null);
  const insertImage=useRef(null);
  useEffect(()=>expeditionReadStart(xmasSpecialPresence),[]); // 読んでいるあいだ、遠征が3倍(社長 r1223-589)
  const [readyFile,setReadyFile]=useState(null);
  const bindInsertImage=useCallback(img=>{
    insertImage.current=img;
    if (!img) setReadyFile(null);
  },[]);
  useEffect(()=>{
    const controller = new AbortController();
    const script = fetch('data/xmas-special-2026.json',{signal:controller.signal}).then(r=>r.json());
    Promise.all([script,xmasReadBookmark()]).then(([data,saved])=>{
      if (data.length!==14 || !data.every(x=>Array.isArray(x[1]) && x[1].length)) throw Error();
      if (controller.signal.aborted) return;
      setProgress(saved);
      setBook(data);
      if (fromList && saved.last>0) { setDirect(true);setIndex(true); } // 思い出の一覧から来た時は、話ごとの一覧を先に見せる
    }).catch(()=>{if (!controller.signal.aborted) setError('読み込めませんでした。閉じて、もう1度開いてください。');});
    return ()=>{controller.abort();latestWrite.current=null;};
  },[]);
  const save = change => {
    const next = {...progress,...change};
    if (next.chapter===next.last && Number.isInteger(change.line)) next.front=next.line;
    setProgress(next);
    const write = xmasBookmarkWrite.then(()=>storeSet(xmasSpecialKey,next)).catch(()=>false);
    xmasBookmarkWrite = latestWrite.current = write;
    write.then(ok=>{if (latestWrite.current===write) setUnsaved(!ok);});
  };
  const {chapter,last,thoughts,line,front} = progress;
  const n = chapter+1;
  const rows = book?.[chapter][1];
  const i = rows && line<rows.length ? line : 0;
  const clearPortraits=!rows || i===rows.length-1 || !xmasVisible(rows[i],n,progress);
  const [body,who,scene,,se] = rows?.[i] || [];
  const cg = xmasCuts[n]?.find(([a,b])=>i>=a && i<=b)?.[2]
    || xmasIchikaCgCuts[n]?.find(([a,b])=>i>=a && i<b)?.[2];
  const insertFile=reading && !cg ? xmasIchikaFile(n,i) : null;
  const showInsert=!!insertFile && readyFile===insertFile;
  const onInsertLoad=async e=>{
    const img=e.currentTarget;
    try {
      if (img.decode) await img.decode();
      if (insertImage.current===img && img.naturalWidth>0) setReadyFile(insertFile);
    } catch (_) { /* 欠損や途中で別の段落に移った場合は元の場面のまま */ }
  };
  const open = (ch,start=0) => {
    const pages=book[ch][1];
    if (start>=pages.length) start=0;
    while (start<pages.length-1 && !xmasVisible(pages[start],ch+1,progress)) start++;
    save({chapter:ch,line:start});
    setReading(true);setIndex(false);setDirect(false);setHide(false);
  };
  const move = delta => {
    let k=i+delta;
    while (rows[k] && !xmasVisible(rows[k],n,progress)) k+=delta;
    if (rows[k]) save({line:k});
    else if (delta>0) {
      const next=Math.min(n,13);
      save({last:Math.max(last,next),chapter:next,line:n<14 && next===last?front:0,...(n===14?{done:true}:null)}); // 読み返しで、読みかけの話まで戻ってきた時は、その続きから
      setReading(false);setHide(false);
    }
  };
  useXmasSpecialSound(reading,se,chapter,i,onSpecialBgm);
  return <div className="mh-flower">
    <style>{`
      .mh-flower{position:fixed;inset:0;z-index:90;isolation:isolate;display:flex;flex-direction:column;color:#fff9e7;background:radial-gradient(ellipse at top,#325981,#101932 75%);padding:max(env(safe-area-inset-top),6px) max(env(safe-area-inset-right),10px) max(env(safe-area-inset-bottom),10px) max(env(safe-area-inset-left),10px);font-weight:700}
      .mh-flower button{touch-action:manipulation;min-height:44px}
      .mh-flower button:active{transform:translateY(2px)}
      .mh-flower header button,.fl-prev{color:white;text-shadow:0 1px 3px #000;font-size:13px;padding:0 10px}
      .mh-flower header{background:linear-gradient(#081120da,transparent);margin:-6px -10px 0;padding:6px 10px 14px;text-shadow:0 1px 3px black}
      .mh-flower>[role=alert]{position:relative;z-index:3;align-self:flex-start;padding:0 8px;background:var(--mh-surface-low);color:var(--mh-text);border:1px solid var(--mh-border);border-radius:8px}
      .mh-flower header .fl-prev{position:absolute;top:calc(100% - 8px);left:min(10px,env(safe-area-inset-left,0px))}
      .fl-winter{position:absolute;inset:0;z-index:-2;background:linear-gradient(#10153355,#10153388 50%,#080e20ed),url("images/story-bg/xmas_hall_night.jpg") center/cover}
      .fl-chapter{font:900 20px/1.5 "Noto Serif CJK JP",serif;letter-spacing:.06em;color:#fff6df;text-shadow:0 2px 5px #000}
      .fl-chapter small{display:block;color:#ffdc94;font-size:13px;letter-spacing:.3em}
      .fl-choice-row{display:flex;justify-content:space-between;align-items:center;font-size:13px;border-top:1px solid #fff3;margin-top:4px}
      .mh-flower .fl-page.fl-has-insert{display:grid;grid-template-rows:minmax(0,1fr) auto;align-items:stretch;justify-items:center;justify-content:stretch;gap:8px}
      .mh-flower .fl-page.fl-insert-only{grid-template-rows:minmax(0,1fr);gap:0}
      .fl-insert-sheet{min-width:0;min-height:0;width:100%;position:relative;pointer-events:none}
      .fl-insert-sheet>img{position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;object-fit:contain;padding:44px 0 8px}
      .fl-insert-only .fl-insert-sheet>img{padding:0}
      @media(orientation:landscape) and (min-width:560px){
        .mh-flower .fl-page.fl-has-insert:not(.fl-insert-only){grid-template-columns:minmax(0,3fr) minmax(0,2fr);grid-template-rows:minmax(0,1fr);gap:16px}
        .fl-has-insert:not(.fl-insert-only) .fl-paper{align-self:center}
      }
      .fl-glow{position:absolute;inset:-20px;z-index:-1;background:center/cover;filter:blur(18px) brightness(.52)}
      @keyframes flIn{from{opacity:.25;transform:translateY(4px)}}
      @media(prefers-reduced-motion:no-preference){.fl-paper,.fl-frame>img{animation:flIn .2s ease-out}}
      .mh-flower header{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;position:relative;z-index:2}
      .fl-cover{display:flex;align-items:center;justify-content:center;flex:1;min-height:0;gap:clamp(14px,5vh,44px);flex-direction:column}
      .fl-cover>img{flex-shrink:1;max-width:none;width:calc(100% + 20px);filter:drop-shadow(0 5px 9px #090b1d);object-fit:contain;min-height:0;max-height:52vh}
      .fl-choices{display:grid;gap:10px;width:min(90%,340px);flex-shrink:0;text-align:center}
      .fl-frame{position:absolute;inset:0;overflow:hidden;z-index:-1}
      .fl-frame>img{width:100%;height:100%;object-fit:cover}
      /* 立ち絵の舞台。u は縦390の1px。人数では縮めず、画面の大きさだけで全員を同じ割合に変える。
         line は文の窓(3行ぶん)の上端。長い文で窓が伸びても、立ち絵は動かさない。 */
      .fl-stage{position:absolute;inset:0;container-type:size;pointer-events:none}
      .fl-stage>div{position:absolute;inset:0;
        --line:calc(max(env(safe-area-inset-bottom,0px),10px) + 128px);
        --u:min(100cqw/390,(100cqh - var(--line) - 40px)/345);
        --w:min(100cqw,var(--u)*600);
        --drop:max(0px,var(--u)*var(--top,440) - (100cqh - var(--line) - 44px))}
      .fl-figure{position:absolute;height:calc(var(--h)*var(--u));
        left:calc(50cqw + (var(--x) - 50)*var(--w)/100 + var(--dx,0)*var(--u));
        bottom:calc(var(--line) + var(--y)*var(--u) - var(--sink,0px));
        transform:translate(calc(var(--cx)*-100%),calc(var(--foot)*100%))}
      .fl-figure[data-tall]{--sink:var(--drop)}
      .fl-figure>img{height:100%;width:auto;max-width:none;display:block}
      .fl-figure>img:not(:first-child){position:absolute}
      .fl-pet>img:not(:first-child){inset:0}
      .fl-guest-art{aspect-ratio:var(--ar)}
      .fl-guest-art img{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain;transform:none!important}
      .fl-figure[data-ground="floor"]::before{content:"";position:absolute;z-index:-1;left:12%;right:12%;bottom:calc(var(--foot)*100% - 6px);height:14px;background:radial-gradient(ellipse,#080d1770,transparent 70%)}
      .fl-figure[data-quiet]{filter:brightness(.76) saturate(1.12)}
      @media(prefers-reduced-motion:no-preference){
        .fl-figure{transition:left .35s ease,bottom .35s ease,filter .25s;animation:flEnter .25s ease-out}
        @keyframes flEnter{from{opacity:0}}
      }
      /* 夜の外は、昼の雪景色を月明かりの青へ寄せ(窓の明かりなど暖かい色だけ残す)、星を足す。手持ちの研究所の夜の絵の色に合わせた。 */
      .fl-dusk,.fl-night{position:absolute;inset:0;mix-blend-mode:multiply;background:linear-gradient(#6d6aa8,#c9a6b8 45%,#a9a5d8)}
      .fl-night{background:linear-gradient(#36509a,#8aa0dc 38%,#f2f6ff 65%)}
      .fl-stars{position:absolute;inset:0 0 62%;mask-image:linear-gradient(#000 45%,transparent);
        background:radial-gradient(circle at 78% 24%,#dfe8ff50,transparent 34%),
        radial-gradient(1.5px 1.5px at 22px 34px,#fff,transparent),radial-gradient(1px 1px at 71px 96px,#dce7ff,transparent),
        radial-gradient(1.5px 1.5px at 118px 58px,#fffbe8,transparent),radial-gradient(1px 1px at 149px 131px,#fff,transparent),
        radial-gradient(1px 1px at 47px 158px,#cfdcff,transparent),radial-gradient(1px 1px at 96px 12px,#fff,transparent);
        background-size:100% 100%,167px 181px,167px 181px,167px 181px,167px 181px,167px 181px,167px 181px}
      @media(orientation:landscape){
        .fl-stage>div{--line:calc(max(env(safe-area-inset-bottom,0px),10px) + 84px)}
        .fl-frame>.fl-story-bg{object-position:var(--floor-frame,50% 80%)}
      }
      @media(orientation:portrait){
        .fl-frame>.fl-story-bg{object-position:var(--portrait-frame,50% 50%)}
      }
      .mh-flower .fl-page{flex:1;min-height:0;display:flex;align-items:end;justify-content:center;padding:0;background:none;border:0;box-shadow:none;transform:none}
      .fl-paper{width:min(100%,740px);background:linear-gradient(110deg,#101c38,#172f52);border:2px solid var(--ink,#94aed1);box-shadow:0 4px 10px #03061c88;border-radius:16px;padding:14px 18px;text-align:left;font-size:clamp(15px,4.2vw,18px);line-height:1.65;min-height:128px;text-shadow:0 1px 2px #000}
      .fl-paper b{display:table;color:#10162a;background:var(--ink);padding:2px 14px;border-radius:16px;font-size:13px;margin:-28px 0 9px;box-shadow:0 2px 4px #131d38}
      .fl-paper small{float:right;color:#ffdf9a}
      .fl-index{flex:1;min-height:0;overflow-y:auto;padding:12px 4px;display:flex;flex-direction:column;gap:12px}
      .fl-index>.fl-go{align-self:center;width:min(100%,340px);flex-shrink:0}
      .fl-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px;align-items:start}
      .fl-index .fl-voice{align-self:center;flex-shrink:0;padding:0 20px;font-size:13px}
      .mh-flower .fl-card{display:block;text-align:left;border-radius:12px;overflow:hidden;background:#0f1833;border:1px solid #ffffff2e;box-shadow:0 3px 0 #070c1c}
      .mh-flower .fl-card:active{transform:translateY(3px);box-shadow:none}
      .fl-card img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#16264a}
      .fl-card small{display:flex;justify-content:space-between;gap:6px;padding:8px 10px 0;font-size:11px;color:#ffdc94;white-space:nowrap}
      .fl-card i{font-style:normal;color:#b9c8e6}.fl-card i.now{color:#fde047}
      .fl-card b{display:block;min-height:calc(3em + 10px);padding:2px 7px 8px 9px;font-size:13px;line-height:1.5;color:#fff6df}
      @media(orientation:landscape){
        .fl-cards{grid-template-columns:repeat(4,minmax(0,1fr))}
        .fl-cover{flex-direction:row;gap:14px}.fl-cover>img{width:63%;max-height:100%}.fl-choices{width:32%;gap:6px}
        .fl-paper{min-height:84px;padding:12px 16px;font-size:16px;line-height:1.5}
      }
    `}</style>
    {unsaved && <div role="alert">この端末にしおりを保存できません</div>}
    {(!hide || (!cg && !showInsert)) && <header aria-hidden={hide||undefined} style={hide?{visibility:'hidden'}:undefined}>
      <button onClick={()=>reading ? setReading(false) : index && !direct ? setIndex(false) : onClose()}>← {reading||(index && !direct)?'表紙':backTo}へ</button>
      {reading ? <>
        <span style={vol?{margin:'0 auto'}:undefined}>{book[chapter][0].split('「')[0]}</span>
        {i>0 && <button className="fl-prev" onClick={()=>move(-1)}>前へ</button>}
        {vol && <button data-xmas-special-volume onClick={()=>setVolOpen(true)}>音量</button>}
        <button onClick={()=>setHide(true)}>絵を見る</button>
      </> : <>
        <span>{index?'お話を選ぶ':'クリスマス特別編'}</span>
        {vol && <button data-xmas-special-volume onClick={()=>setVolOpen(true)}>音量</button>}
      </>}
    </header>}
    {volOpen && vol && <ModalSheet title="音量" onClose={()=>setVolOpen(false)}>
      <p className="mb-3 text-center text-[11px] font-bold">{Object.values(Audio_.novelOutLevels().gamePct).includes(0)?'ゲームの音量が 0 の音は、ここを上げても鳴りません':'この特別編の中だけの音量です'}</p>
      <div className="space-y-3">{xmasSpecialVolumeKinds.map(({k,label,gradient,ring})=>
        <VolumeSlider key={k} label={label} value={vol[k]} onChange={x=>changeVol(k,x)} gradient={gradient} thumbRing={ring}/>)}</div>
    </ModalSheet>}
    {!reading ? index ?
      <div className="fl-index" data-xmas-special-index>
        {!progress.done && (last<13 || front>0) && <button className="mhg-plate fl-go" data-xmas-special-resume onClick={()=>open(last,front)}>{book[last][0].split('「')[0]}{front>0?'のつづきから':'を読む'}</button>}
        <div className="fl-cards">
          {book.slice(0,last+1).map(([title],ch)=>{const [no,name]=title.split('「'),state=xmasChapterState(progress,ch),read=state==='読んだ'; return (
            <button key={title} className="fl-card" data-xmas-special-chapter={ch+1} onClick={()=>open(ch,ch===last?front:0)}>
              <img src={xmasArt(read?xmasSpecialPics[ch]:last===13?'t02':'t01')} alt="" loading="lazy" decoding="async"/>
              <small><span>{no}</span><i className={read?undefined:'now'}>{state}</i></small>
              <b style={JA_LABEL_STYLE}>{jaWrap(name.slice(0,-1))}</b>
            </button>);})}
        </div>
        <button className="fl-voice" aria-pressed={thoughts} onClick={()=>save({thoughts:!thoughts})}>心の声　{thoughts?'あり':'なし'}</button>
      </div> :
      <div className="fl-cover">
        <div className="fl-winter"/>
        <img src={xmasArt(last===13?'t02':'t01')} alt="光の輪に花が咲くまで"/>
        <div className="fl-choices">
          {!book ? error || '読み込み中…' : <>
            <div className="fl-chapter"><small>{book[chapter][0].split('「')[0]}</small>{book[chapter][0].split('「')[1].slice(0,-1)}</div>
            <button className="mhg-plate fl-go" onClick={()=>open(chapter,line)}>{line?'つづきから':'読みはじめる'}</button>
            {last>0 && <button className="mhg-plate thin" data-xmas-special-pick onClick={()=>setIndex(true)}>お話を選ぶ</button>}
            <div className="fl-choice-row"><button aria-pressed={thoughts} onClick={()=>save({thoughts:!thoughts})}>心の声　{thoughts?'あり':'なし'}</button>
            {last===0 && <button onClick={()=>setIndex(true)}>お話を選ぶ</button>}</div>
          </>}
        </div>
      </div> : <>
        {!showInsert && <XmasIllustration {...{n,i,rows,scene,who,cg,hide,clearPortraits}}/>}
        <button className={'fl-page'+(showInsert?' fl-has-insert'+(hide?' fl-insert-only':''):'')} aria-label={hide?'文章に戻る':'次へ'} onClick={()=>hide?setHide(false):move(1)}>
          {insertFile && <span key={insertFile} className="fl-insert-sheet" style={showInsert?undefined:{display:'none'}}>
            <img ref={bindInsertImage} src={insertFile} alt="" decoding="async" onLoad={onInsertLoad}/>
          </span>}
          {/* 通常場面は絵だけ見る時も本文の高さを残し、立ち絵の足を床から動かさない。CG・挿絵の全画面表示は従来どおり。 */}
          {(!hide || (!cg && !showInsert)) && <span className="fl-paper" key={i} aria-hidden={hide||undefined} style={{visibility:hide?'hidden':undefined,'--ink':who.includes('心の声')?'#ade5ff':who==='みゅあ'?'#ffbdd7':who?'#fdd78a':'#97b6d6'}}>
            <small>{i===rows.length-1?'表紙へ':'▼'}</small>
            {who && <b>{who.replace('*','')}</b>}{body}
          </span>}
        </button>
      </>}
  </div>;
};
// 物語の元の段落番号（0始まり）。話者の気持ちと、うさぎ自身の様子は別に決める。
// 絵だけ・前へ・つづきから・心の声の有無で表情を取り違えないよう、前の表示を引き継がない。
const xmasSpecialExpressions = {
  1:{  // 第1話「待ちに待ったクリスマス」
    happy:[22,23,24,25,33,51,55,56,66,71,80,82,83,91,104,125,126,141,147,158,173],
    excited:[11,34,43,61,65,73,74,99,101,108,116,118,153,185],
    wink:[41,53,62,90,92,106,111,119,121,123,124,152,162,176,184],
    surprise:[12,13,28,29,39,40,48,54,77,79,102,122,145,149,151,171],
    troubled:[18,20,21,26,30,36,47,49,59,67,68,78,84,86,94,105,107,109,155,160,175,177],
    angry:[35,52,72,85,93,112,154],
  },
  2:{  // 第2話「雪だるま作り」
    happy:[16,24,39,119,137,145,146,207,221,242,255,274,276,280,284,287,288,299,307,312,313,321],
    excited:[12,19,22,27,32,37,52,64,73,74,76,84,107,114,117,120,124,130,139,157,185,188,191,217,241,246,247,253,260,269,278,305,308,311,318,322,327],
    wink:[21,46,53,54,121,197,232,234,238,266,270,285,289,291,320],
    surprise:[13,43,44,62,65,75,102,127,141,162,194,196,198,208,239,240,290,326],
    troubled:[9,10,66,67,68,78,147,164,169,201,226,231,233,248,250,261,265,293],
    crying:[136,172,281],
    angry:[33,34,36,51,55,138,228,235,254,256,279],
  },
  3:{  // 第3話「たぬきと羊の練習試合」
    happy:[10,23,35,39,46,49,54,64,78,80,88,93,99,106,107,118,124,131,141,146,147,168,179,192,193,195,196,197,258,263,265,266,279,281,282,287,289,290,297],
    excited:[29,44,47,48,56,60,62,65,71,84,140,189,211,213,222,228,240,254,260,309],
    wink:[37,61,75,135,214,244],
    surprise:[3,25,34,38,42,72,87,122,130,133,137,161,167,183,218,226,253,261,304],
    troubled:[0,4,15,21,24,27,31,43,45,51,89,91,123,138,144,148,163,170,174,180,194,208,262,264,267],
    angry:[9,18,57,73,74,117,134,145,158,159,187,285],
  },
  4:{  // 第4話「今日は何して遊ぼう？」
    happy:[18,19,42,44,51,62,81,90,94,98,101,104,109,129,140,151,163,203,221,230,231,260,269,285,299,303,305],
    excited:[4,22,35,40,65,158,225,232,245,251,276,291,300,309],
    wink:[107,236,258,272,304,306],
    surprise:[16,26,30,56,57,61,80,83,97,112,116,146,164,206,223,228,235,262,288,294,296,307,320],
    troubled:[9,33,37,89,108,114,119,122,145,148,171,217,224,237,324,325,328,329,330,331,343,345,347,362,364,365,366,368],
  },
  5:{  // 第5話「お揃いの花の輪」
    happy:[14,60,64,89,93,96,108,112,125,130,137,182,183,184,228,255,263,276,303,333],
    excited:[3,8,10,15,76,78,84,107,139,186,187,194,226,241,253,254,258,260,266,282,294,302,307,330,332,335,340,342,348,354,356,358,365,381],
    wink:[9,58,62,98,143,144,177,180,232,268,272,299,336,349,353],
    surprise:[32,34,46,53,63,110,118,136,140,142,185,224,227,242,243,246,250,275,312,323,327],
    troubled:[48,50,57,99,120,123,124,149,155,158,160,170,201,202,203,204,206,207,208,210,213,214,236,239,247,274,283,287,289,290,291,313],
    angry:[41,43,65,104,163,273],
  },
  6:{  // 第6話「メリークリスマス！」
    happy:[0,6,13,46,57,59,66,69,70,74,77,100,127,128,139,143,147,148,149,180,184,185,187,197,201,203,210,211,212,214,235,240,242,259,265,275,286,289,290,297,303,305,307,309,315,317,318,328,331,336,344,345,348,351,352,356,363,367,369,408,410,425],
    excited:[10,14,18,38,105,137,144,145,161,173,175,196,220,266,334,337,386,388,398,405,414,418,419,422,428],
    wink:[17,33,43,62,67,99,116,135,181,182,188,198,213,223,225,231,237,253,255,288,293,340,366,374,376,391],
    surprise:[55,60,75,76,101,107,124,134,215,219,224,236,244,248,249,250,257,267,282,291,311,316,327,332,333,347,349,350,370,394,404,406,421],
    troubled:[9,24,54,63,65,72,78,98,103,106,112,115,186,222,232,246,276,278,279,287,292,308,323,324,325,329,342,343,346,372,373,375,407,409],
    crying:[411],
    angry:[22,25,56,64,71,97,216,226,241,243,247,251,254,310,330,338,377],
  },
  7:{  // 第7話「ずっと一緒に」
    happy:[2,6,15,19,21,22,27,30,33,34,47,109,119,140,146,147,161,162],
    excited:[0,7,25,61,65,78,81,97,99,100,103,108,121,156,165,169,174,190,192,195,197,198,208,216,217,235,237,243,246,248],
    wink:[3,23,63,66,80,101,107,145,158],
    surprise:[1,35,38,43,59,77,93,159,168,222,234],
    troubled:[26,28,46,75,84,86,88,89,90,183,184,187],
    angry:[36],
  },
  8:{  // 第8話「小さな足跡」
    happy:[52,83,85,214,215,216],
    excited:[3,11,13,21,26,30,39,49,56,81,90,100,102,109,113,228,236,242,245],
    wink:[20,50,110,162],
    surprise:[16,25,37,79,88,153,159,160,169,190],
    troubled:[34,35,45,47,62,65,67,69,75,97,126,129,130,131,133,134,136,138,141,142,143,149,150,151,152,154,155,161,163,168,171,172,179,185,188,189,193,198,203,238],
    crying:[192,199,209],
  },
  9:{  // 第9話「もう一度、あの温もりを」
    surprise:[100,106,117,120,125,126,130,132,134,136,296],
    troubled:[101,104,109,118,121,128,133,137,143,145,301,305,311],
    crying:[111,122,298,299,323,324,326],
    angry:[123,138,141,142,148,290,292,306,315,316],
  },
  10:{  // 第10話「守りたいもの」
    happy:[200,263],
    excited:[55,154],
    surprise:[5,15,24,26,69,81,84,92,99,116,132,142,145,163,174,181,185,202,275,281,286,321,322,339],
    troubled:[27,28,33,61,62,93,94,95,110,111,117,119,120,172,203,269,296,298,317,332,333,343],
    crying:[30,168,176,217,252,293],
    angry:[20,31,34,41,43,46,49,51,86,87,100,101,104,121,122,194,195,205,208,210,259,282,288,308,312,315,324,329],
  },
  11:{  // 第11話「氷華の幻影」
    happy:[57,73,74,107,125,131,135,144,163,235,304,310,314,320],
    excited:[61,62,64,92,93,95,100,101,205,217,233,318],
    wink:[63,202,203,315],
    surprise:[9,46,54,59,70,86,103,115,147,153,168,169,190,195,283,286,288,297,327],
    troubled:[68,71,78,173,188,189,197,226],
    crying:[80,332],
    angry:[36,108,109,110,117,118,121,126,132,206,218,220],
  },
  12:{  // 第12話「わたしだけの居場所」
    happy:[161,162,201,202,212,250,251,253],
    excited:[184,192,195,198,199,208,268,272],
    wink:[210,238],
    surprise:[15,243,254,255],
    troubled:[12,17,25,144,146,175,178,179,225,232,233,234,236,242],
    crying:[0,4,5,18,21,28,31,32,34,150,151,153,207,209],
  },
  13:{  // エピローグ「だいすき」
    happy:[5,9,10,14,28,60,72,82,102,104,110,119,120,121],
    wink:[97,111,115],
    surprise:[114],
    troubled:[67,71],
    angry:[96],
  },
};
// [最初,最後,表情]。小さい姿のときだけ。指定のない所は元絵の目を使う。
const xmasSpecialRabbitFaces = {
  1:[
    [0,6,'worry'],[138,138,'worry'],[143,143,'worry'],[147,148,'worry'],
    [150,169,'worry'],[174,180,'worry'],
  ],
  2:[
    [101,110,'worry'],[150,154,'joy'],[160,165,'weak'],[166,177,'worry'],
    [178,181,'weak'],[194,202,'joy'],[210,215,'worry'],[221,225,'joy'],
    [246,248,'joy'],[264,265,'worry'],[274,281,'joy'],[307,309,'joy'],
  ],
  3:[
    [70,93,'worry'],[101,200,'worry'],[219,230,'joy'],[239,243,'worry'],
    [275,279,'worry'],[307,312,'sleep'],
  ],
  4:[
    [0,0,'sleep'],[30,34,'worry'],[40,44,'joy'],[80,83,'worry'],
    [112,118,'worry'],[136,144,'joy'],[153,183,'worry'],[184,185,'eyesShut'],
    [186,186,'worry'],[196,198,'joy'],[199,202,'worry'],[205,208,'worry'],
    [209,210,'eyesShut'],[211,211,'peek'],[212,214,'worry'],[219,226,'joy'],
    [257,262,'worry'],[271,287,'joy'],[300,316,'joy'],[317,333,'weak'],
    [334,335,'inPain'],[336,344,'weak'],[353,360,'weak'],[361,370,'sleep'],
  ],
  5:[
    [12,19,'joy'],[24,78,'worry'],[95,105,'joy'],[113,121,'worry'],
    [138,144,'joy'],[260,269,'joy'],[300,311,'joy'],[331,342,'joy'],
    [348,361,'joy'],
  ],
  6:[
    [38,51,'joy'],[87,94,'joy'],[119,125,'worry'],[137,143,'joy'],
    [179,192,'joy'],[211,215,'joy'],[260,267,'joy'],[295,310,'joy'],
    [360,366,'worry'],[387,392,'joy'],[402,418,'joy'],[428,430,'joy'],
  ],
  7:[
    [4,18,'joy'],[58,64,'joy'],[84,90,'worry'],[107,120,'worry'],
    [137,170,'joy'],[182,195,'worry'],[202,202,'worry'],[205,206,'worry'],
    [214,216,'worry'],[236,240,'joy'],[249,251,'sleep'],
  ],
  8:[
    [0,0,'sleep'],[13,19,'joy'],[27,31,'joy'],[52,57,'joy'],
    [59,68,'weak'],[69,72,'worry'],[82,93,'joy'],[95,104,'weak'],
    [113,114,'joy'],[115,124,'weak'],[125,129,'sleep'],[130,136,'eyesShut'],
    [137,138,'weak'],[141,145,'worry'],[185,209,'worry'],[220,227,'worry'],
    [242,243,'joy'],[246,247,'sleep'],[248,248,'inPain'],[249,267,'weak'],
    [268,275,'worry'],[276,279,'weak'],[280,282,'inPain'],[283,292,'worry'],
    [293,300,'weak'],[301,306,'worry'],[313,324,'worry'],[325,331,'weak'],
    [332,338,'worry'],[339,345,'weak'],
  ],
  9:[
    [28,38,'weak'],[39,47,'worry'],[48,55,'weak'],[56,67,'worry'],
    [68,74,'weak'],[75,76,'worry'],[151,158,'weak'],[159,210,'worry'],
    [296,296,'worry'],[330,330,'worry'],
  ],
  10:[
    [26,26,'worry'],[172,172,'weak'],[182,182,'worry'],[189,189,'worry'],
    [211,223,'weak'],[224,243,'worry'],[244,251,'weak'],[260,267,'worry'],
    [268,274,'weak'],[275,292,'worry'],[293,307,'weak'],[308,337,'worry'],
    [338,349,'weak'],
  ],
  11:[
    [0,3,'worry'],[4,8,'weak'],[9,11,'worry'],[12,13,'eyesShut'],
    [332,333,'sleep'],
  ],
  12:[
    [0,34,'sleep'],[62,75,'joy'],[81,84,'worry'],[92,98,'worry'],
    [140,140,'sleep'],[141,146,'weak'],[147,149,'joy'],[159,162,'sleep'],
    [175,181,'worry'],[194,204,'joy'],[207,211,'worry'],[212,221,'joy'],
    [243,257,'joy'],[262,263,'sleep'],[270,270,'sleep'],[273,276,'joy'],
  ],
  13:[
    [33,34,'joy'],[41,41,'joy'],[48,48,'joy'],[76,77,'joy'],
    [96,100,'joy'],[101,103,'worry'],[104,107,'joy'],[115,126,'joy'],
  ],
  14:[
    [6,14,'joy'],[21,30,'joy'],[44,44,'sleep'],[51,57,'worry'],
    [61,66,'worry'],[80,86,'worry'],[94,96,'joy'],[101,103,'joy'],
    [104,113,'worry'],[123,131,'worry'],[139,145,'worry'],[158,165,'worry'],
    [166,171,'weak'],[172,187,'worry'],[191,206,'worry'],[209,214,'worry'],
    [220,226,'worry'],
  ],
};
// 話者欄のない、ももすけのウインクとみゅあの歓声。
const xmasSpecialGestures = {
  5:{280:['momosuke','wink']},
  7:{4:['momosuke','wink'],5:['mua','happy']},
};
// 腕輪の中心（立ち絵に対する左・上からの%）と傾き。左手首がポーズごとに動く。
const xmasSpecialWrist = {
  regular:{normal:[82.6,50.1,-32],happy:[85.2,13.7,36],excited:[63.2,35.2,-18],wink:[69.7,43,32],
    surprise:[53.9,28.4,-16],troubled:[59,36.7,-27],crying:[74.8,47.1,-25],angry:[69.5,44.1,43]},
  santa:{normal:[80.9,51.4,-32],happy:[85,14,34],excited:[61.4,37,-19],wink:[70.3,44,32],
    surprise:[55.6,31,-18],troubled:[61.4,41.2,-21],crying:[75.1,51.8,-32],angry:[70.1,45,40]},
};
function xmasSpecialBraceletStyle(costume,mood) {
  const [x,y,angle]=xmasSpecialWrist[costume?'santa':'regular'][mood];
  return {width:costume?'14%':'12.6%',height:'auto',left:x+'%',top:y+'%',transform:'translate(-50%,-50%) rotate('+angle+'deg)'};
}
// 同じ寸法の表情用の絵を重ねる。目を閉じていても、寝顔とは口元が違う。
// ゴーレムの肩で片目を開ける1段落だけ、右半分の目も見せる。
function XmasSpecialRabbitFace({face}) {
  const peek=face==='peek';
  if (!peek && face!=='eyesShut' && face!=='inPain') return <img src={xmasArt(face)} alt=""/>;
  const mouth=face==='inPain'?'weak':'worry';
  const clipPath=peek?'polygon(50% 0,100% 0,100% 100%,47.5% 100%,47.5% 47%,50% 47%)':'inset(47.5% 47.5% 49.75%)';
  return <>
    <img src={xmasArt('sleep')} alt="" style={peek?{clipPath:'inset(0 50% 0 0)'}:undefined}/>
    <img src={xmasArt(mouth)} alt="" style={{clipPath}}/>
  </>;
}
const xmasSpecialDraArt=(costume,mood)=>{
  const d=typeof ASSISTANTS!=='undefined'?ASSISTANTS.find(a=>a.id==='dra'):null;
  return d?assistantArtFile(`${d.imageDir}/${costume?'santa/':''}${d.imagePrefix}_${mood}.PNG`):null;
};
// 台本の元の段落（0始まり・両端含む）。人間体・変身中・名前を挙げるだけの箇所に種族絵は出さない。
const xmasGuestSpans = [null,
  [[32,37,"Suezo"],[38,86,"Golem"],[115,125,"Illumine,Dreamy"]], // 1
  [[26,78,"Metalner"],[119,151,"Metalner"],[198,327,"Metalner"]], // 2
  [[0,5,"Iblis"],[6,65,"Iblis,Ark"],[76,99,"Ark,Iblis"],[198,203,"Ark,Iblis"],[204,239,"Iblis"],[240,269,"Ark,Iblis"]], // 3
  [[85,152,"Suezo"],[156,246,"Golem"],[253,283,"Illumine,Dreamy"],[284,352,"Illumine,Dreamy"]], // 4
  [[12,30,"Iblis"]], // 5
  [[19,26,"Metalner"],[117,121,"Iblis"],[154,182,"Iblis"],[183,192,"Metalner,Iblis"],[238,240,"Golem"],[395,426,"Iblis"],[427,429,"Iblis,Metalner"]], // 6
  [[7,24,"Metalner"],[29,60,"Suezo"],[62,69,"Illumine,Dreamy"],[105,155,"Illumine,Dreamy"],[163,170,"Iblis"],[191,215,"Iblis"],[245,250,"Iblis"]], // 7
  [[8,17,"Iblis"],[105,230,"Iblis"],[244,247,"Iblis"],[307,312,"Iblis"]], // 8
  [[77,81,"Iblis"],[82,94,"Iblis"],[95,124,"Iblis"],[135,147,"Iblis"],[180,184,"Dino"],[190,210,"Dino"],[282,294,"Dino"]], // 9
  [[4,23,"Dino"],[36,42,"Dino"],[57,80,"Ark"],[82,86,"Illumine,Dino"],[87,107,"KenshiMocchi,Dino"],[112,114,"Metalner,Dino"],[117,122,"Dino"],[123,123,"Illumine,Dino"],[124,125,"Orihime,Dino"],[133,166,"Dino"],[179,193,"Dino"],[196,204,"Golem,Dino"],[205,211,"Golem,Suezo"],[260,282,"Golem,Dino"],[288,308,"Ark"],[312,353,"Dino"]], // 10
  [[0,19,"Dino"],[35,38,"Dino,KenshiMocchi"],[121,131,"Golem,Dino"],[132,148,"Suezo,Dino"],[149,154,"Dino"],[155,157,"Golem,Dino"],[158,162,"Dino"],[176,182,"Dino"],[183,185,"KenshiMocchi,Dino"],[191,203,"Dino"],[204,218,"Illumine,Dino"],[219,222,"Orihime,Dino"],[223,300,"Dino"]], // 11
  [[62,73,"Ark,Ark,Ark"],[169,203,"Iblis"],[214,216,"Metalner"],[217,225,"Dino"],[234,236,"Golem"],[245,246,"Iblis"],[269,275,"Iblis"]], // 12
  [[75,112,"Iblis"],[113,125,"Iblis"]], // 13
  [[2,50,"Ark,Ark,Ark"],[51,60,"Ark,Ark"],[74,79,"Ark,Ark"],[97,109,"Ark"]], // 14
];
function xmasGuestIds(n,i) {
  const span=xmasGuestSpans[n]?.find(([start,end])=>start<=i && i<=end);
  return span?span[2].split(','):[];
}
// 正式脚本【場面】の直後に表示する本文番号（0始まり）。同じ名前の場面も別カット。
const xmasPortraitSceneStarts = [null,
  [0,11,96,128], // 1
  [0,16], // 2
  [0,66,240,270,302], // 3
  [0,9,45,84,153,247,284,353,362], // 4
  [0,81,145,191,226,260,283,294], // 5
  [0,51,59,144,193,379], // 6
  [0,29,68,103,156,171,216,223,230,239], // 7
  [0,32,105,146,231,248,307,313,322], // 8
  [0,28,56,77,82,95,106,125,151,211,319], // 9
  [0,57,81,212], // 10
  [0], // 11
  [0,35,62,74,85,99,140,161,205,247], // 12
  [0,11,73], // 13
  [0,31,44,61,74,80,97,101,114,146,158,190,206,220], // 14
];
// 画面上に本人がいる区間（両端含む）。呼び声・伝聞・窓の向こうだけでは登場させない。
// これは在場の制限。ここでも元の表示キュー・姿・表情はそのまま使う。
const xmasRabbitOnScene = [null,
  [[0,10],[128,189]], // 1
  [[18,327]], // 2
  [[68,239],[270,301],[306,311]], // 3
  [[0,361]], // 4
  [[0,144],[260,282],[294,384]], // 5
  [[0,429]], // 6
  [[0,69],[105,250]], // 7
  [[0,306],[308,308],[313,344]], // 8
  [[28,76],[151,337]], // 9
  [[0,352]], // 10
  [[0,12],[32,332]], // 11
  [[0,275]], // 12
  [[73,125]], // 13
  [[3,230]], // 14
];
// 画面外からの台詞や追跡の声。本文・台詞表示は変えず、話者を目の前に立たせない。
const xmasOffscreenSpeaker = {
  1:[141],2:[12],3:[284,285,293],11:[9],14:[66,70,190,199,208,210,213],
};
// ===== 立ち絵の大きさと立つ所(全編共通・1つの表) =====
// 長さは縦390の画面の px(CSS の u)。人数が増えても縮めず、重ねる。横の位置は舞台の幅に対する%。
// 人: [絵の高さ, 顔の横の真ん中, 目の線](あとの2つは絵の左上からの割合)。表情ごとに描き方の大きさが違うので、
//   目から顎の長さと目の線がどの表情でも同じになるように測ってある(tools/xmas-special-fit.py)。
const xmasStandFit = {
  mua:{normal:[520,.534,.204],happy:[540,.533,.218],excited:[519,.534,.203],wink:[506,.536,.207],surprise:[520,.533,.204],troubled:[520,.536,.204],crying:[524,.534,.204],angry:[511,.537,.207]},
  mua_santa:{normal:[490,.479,.214],happy:[514,.482,.2],excited:[490,.476,.209],wink:[492,.479,.211],surprise:[499,.473,.21],troubled:[490,.476,.213],crying:[487,.478,.213],angry:[488,.47,.214]},
  momosuke:{normal:[433,.549,.192],happy:[433,.494,.193],excited:[421,.492,.2],wink:[440,.472,.191],surprise:[443,.54,.189],troubled:[413,.494,.221],crying:[407,.467,.212],angry:[410,.491,.207]},
  momosuke_santa:{normal:[433,.622,.188],happy:[439,.652,.184],excited:[404,.594,.193],wink:[428,.629,.185],surprise:[430,.606,.176],troubled:[435,.627,.188],crying:[390,.618,.209],angry:[396,.606,.2]},
  atsu:{normal:[578,.414,.129],happy:[573,.423,.13],excited:[546,.407,.134],wink:[573,.413,.132],surprise:[572,.477,.132],troubled:[562,.386,.135],crying:[538,.429,.136],angry:[566,.405,.135]},
  atsu_santa:{normal:[578,.447,.111],happy:[561,.439,.114],excited:[579,.447,.11],wink:[566,.476,.113],surprise:[557,.426,.115],troubled:[564,.504,.113],crying:[563,.434,.114],angry:[573,.438,.113]},
  kiki:{normal:[440,.509,.196],happy:[429,.521,.203],excited:[358,.457,.224],wink:[440,.482,.199],surprise:[420,.488,.209],troubled:[444,.473,.19],crying:[393,.481,.223],angry:[390,.486,.22]},
  kiki_santa:{normal:[440,.392,.181],happy:[412,.367,.187],excited:[406,.373,.185],wink:[413,.39,.192],surprise:[411,.364,.185],troubled:[443,.356,.184],crying:[415,.372,.189],angry:[415,.371,.188]},
  kyuko:{normal:[520,.607,.129],happy:[519,.612,.13],excited:[482,.657,.18],wink:[534,.553,.127],surprise:[537,.596,.127],troubled:[539,.551,.125],crying:[529,.509,.128],angry:[528,.511,.135]},
  kyuko_santa:{normal:[440,.531,.157],happy:[411,.521,.164],excited:[410,.643,.159],wink:[436,.486,.166],surprise:[389,.627,.163],troubled:[466,.583,.151],crying:[446,.535,.158],angry:[405,.515,.171]},
  sorashido:{normal:[480,.44,.114],happy:[480,.444,.115],excited:[480,.44,.115],wink:[475,.44,.118],surprise:[480,.44,.115],troubled:[480,.44,.117],crying:[480,.44,.115],angry:[480,.44,.115]},
  sorashido_santa:{normal:[480,.576,.114],happy:[469,.459,.115],excited:[429,.477,.127],wink:[468,.439,.117],surprise:[466,.547,.118],troubled:[477,.473,.108],crying:[463,.383,.118],angry:[474,.49,.115]},
  erubin:{normal:[495,.493,.107],happy:[517,.44,.103],excited:[548,.521,.138],wink:[539,.503,.108],surprise:[520,.483,.103],troubled:[548,.506,.103],crying:[500,.464,.101],angry:[515,.496,.114]},
  erubin_santa:{normal:[495,.535,.104],happy:[435,.564,.106],excited:[442,.44,.122],wink:[460,.501,.111],surprise:[468,.409,.114],troubled:[495,.496,.115],crying:[466,.507,.118],angry:[465,.527,.108]},
};
// 目の線の高さ(文の窓の上から)。腰から下は窓の裏に隠れる。
const xmasStandEye = {mua:240,momosuke:208,atsu:288,kiki:212,kyuko:250,sorashido:282,erubin:292,hakase:288};
// ドラは顔だけなので、絵の下端を決めて少し浮かせる。[絵の高さ, 下端]
const xmasStandDra = [190,58];
// 博士: 4枚とも足の位置と背がそろっているので、高さと目の線は同じ値にする(前かがみの分だけ顔が下がる)。peace はモンヒロサクセスの絵。
const xmasStandHakase = {serious:[550,.5,.094],pain:[550,.5,.094],down:[550,.5,.094],gentle:[550,.475,.094],peace:[540,.47,.088]};
// 博士の表情。書いていない段落は gentle(おだやか)。真顔は口元が少しほほえんで見えるので、つらい場面には使わない。
const xmasHakaseMoods = {
  5:[[39,57,'serious'],[150,161,'serious'],[169,170,'serious']],
  9:[[0,13,'serious'],[40,51,'serious'],[162,166,'serious'],[167,229,'pain'],[230,238,'down'],[239,274,'pain'],[275,280,'down'],[281,318,'pain']],
  10:[[0,211,'pain'],[212,244,'serious'],[249,353,'pain']],
  11:[[0,332,'pain']],
  12:[[9,16,'serious'],[17,23,'down'],[164,165,'serious'],[216,225,'serious']],
  13:[[29,57,'down'],[61,69,'peace']],
  14:[[183,189,'serious']],
};
// モンスター: h 絵の高さ / ar 縦横比 / foot 絵の下の余白 / x 横 / y 下端(窓の上から。マイナスは窓の裏へ)/ big 人の後ろに立つ大きい子
const xmasGuestFit = {
  Golem:{h:706,ar:1,foot:.099,x:80,y:-170,big:1,tall:1}, Dino:{h:330,ar:.83,foot:0,x:76,y:-40,big:1},
  Metalner:{h:330,ar:.63,foot:0,x:88,y:-45,big:1}, Illumine:{h:236,ar:.86,foot:0,x:77,y:52,big:1},
  Dreamy:{h:236,ar:.7,foot:0,x:96,y:70,big:1}, Orihime:{h:270,ar:.87,foot:0,x:76,y:20,big:1},
  KenshiMocchi:{h:190,ar:1,foot:.045,x:60,y:10,big:1},
  Suezo:{h:190,ar:1,foot:.107,x:51,y:2}, Iblis:{h:169,ar:1,foot:.214,x:44,y:3}, Ark:{h:172,ar:1,foot:.207,x:62,y:6},
};
const xmasRabbitFit = {h:145,foot:.058,x:82,y:3};
const xmasGrownFit = {h:500,cx:.5,eye:.37,x:72,y:232}; // 変身した姿は人と同じ扱い
// 人の並び。左が先に話した子。大きい子が後ろにいる時は左へ詰める。抱いている時は、抱く2人が右。
const xmasLanes = [[22,64],[15,50],[13,47]];
// せりふの無い出入り。+ は出る(:表情)、- はその場を離れる、-* は全員。話した人は書かなくても出て、場面が変わるまで残る。
const xmasStagePlan = {
  1:{31:'+dra:troubled',38:'-dra +kiki',114:'+mua:surprise',115:'+kyuko',142:'+mua:excited',150:'+momosuke:troubled'},
  2:{17:'+momosuke:happy',79:'-momosuke',117:'+mua',152:'-momosuke',191:'+momosuke',283:'+mua'},
  3:{19:'+erubin',204:'-*',270:'-*',274:'+erubin',298:'-erubin',303:'+mua',311:'-mua'},
  4:{5:'+atsu',85:'+dra',158:'+kiki',242:'-*',253:'+kyuko:happy',290:'+mua:surprise',353:'-*'},
  8:{4:'+mua:excited',32:'+mua',105:'+mua:excited',126:'+kyuko',148:'+sorashido',194:'+mua:troubled',231:'+mua'},
  5:{2:'+mua:excited',22:'-momosuke +mua:surprise',39:'+hakase',68:'+mua',80:'-mua',146:'+mua:troubled',172:'-hakase',174:'+mua:troubled',191:'+mua',220:'-atsu',233:'-kiki +mua',262:'+mua:excited',278:'-momosuke -dra',295:'+mua:excited'},
  6:{27:'-*',92:'+dra',95:'+kiki:angry',154:'-* +mua:excited',189:'+mua:excited',202:'+dra',207:'+atsu',258:'+mua:happy',319:'+erubin',353:'+kyuko',387:'+mua:excited',426:'+momosuke:excited'},
  7:{11:'+momosuke:happy',29:'+dra',68:'+mua:excited',118:'+mua:happy',131:'+mua:excited',139:'+kyuko:happy',160:'-dra +mua:excited',171:'+mua',221:'-mua',231:'+mua',239:'+mua'},
  9:{1:'+hakase',107:'+mua:troubled',127:'+sorashido:troubled',135:'+mua:troubled',147:'-mua',244:'-*',318:'+mua:troubled',319:'+mua:troubled'},
  10:{0:'+mua:troubled',80:'+erubin',126:'-* +mua:troubled',143:'+mua:troubled',173:'+erubin:surprise',175:'+mua:crying',217:'+mua:crying',285:'-*',287:'+mua:surprise',344:'+mua:crying',345:'-*'},
  11:{32:'-hakase',34:'-*',41:'+mua:troubled',44:'-*',82:'+mua:surprise',112:'-*',114:'+mua',120:'-*',138:'-*',160:'-*',165:'+mua:surprise',176:'-*',183:'-hakase',191:'-*',196:'-*',198:'-*',213:'-*',221:'-*',228:'+mua:troubled',237:'-*',269:'-*',290:'-*',306:'-*',309:'+mua:excited'},
  12:{2:'+mua:crying',28:'-*',140:'+mua:crying',247:'+mua'},
  13:{3:'+hakase',11:'+hakase +erubin',69:'-hakase',77:'+mua',105:'+mua:happy',112:'+momosuke:happy',118:'-*',123:'-*',125:'+mua:excited +momosuke:happy'},
  14:{46:'+hakase',55:'-hakase',84:'+hakase',95:'-hakase',110:'-hakase',115:'+hakase',145:'-*',159:'+hakase'},
};
// 抱く・肩に乗る。[最初,最後,抱く側,抱かれる側]。この間は、せりふが無くても抱く側を必ず一緒に出す。
const xmasHeld = {
  3:[[225,239,'mua','Iblis'],[246,255,'mua','Iblis']],
  4:[[197,201,'palm','rabbit'],[202,240,'golem','rabbit']],
  5:[[362,384,'mua','rabbit']], 6:[[47,83,'mua','rabbit']], 7:[[163,170,'mua','rabbit'],[173,215,'mua','rabbit']],
  8:[[66,73,'mua','rabbit'],[104,104,'mua','rabbit'],[194,230,'mua','rabbit']],
  9:[[56,60,'hakase','rabbit'],[210,243,'hakase','rabbit'],[300,337,'mua','rabbit']],
  10:[[0,42,'mua','rabbit'],[57,78,'mua','rabbit'],[126,172,'mua','rabbit'],[173,195,'erubin','rabbit'],[287,344,'mua','rabbit']],
  12:[[2,34,'mua','rabbit'],[140,275,'mua','rabbit']],
};
// 共通の立ち位置から外す所。理由の無い例外を足さない。[最初,最後,だれ,上書き]
const xmasSpots = {
  1:[[148,180,'rabbit',{x:98}]], // 物陰から耳と目だけ
  2:[[18,89,'rabbit',{x:94}]], // 植え込みの下
  3:[[70,199,'rabbit',{x:96}], // 雪だるまの陰
    [306,311,'rabbit',{x:66,y:12}]], // 毛布で丸くなる(寝姿の絵が無いので低く置く)
  4:[[0,1,'rabbit',{x:66,y:12}],[355,361,'rabbit',{x:66,y:12}], // 毛布の中
    [156,165,'Golem',{x:50}],[166,169,'Golem',{x:50,y:-290}],[170,196,'Golem',{x:50,y:-400}], // 真ん中に立つ → ひざをつく → うつ伏せ
    [197,207,'Golem',{x:50,y:-300}],[208,240,'Golem',{x:50}],[241,246,'Golem',{x:50,y:-300}], // 手と肩に乗せる → 立ち上がる → ひざをつく
    [229,240,'kiki',{x:50,dx:-134,y:432,seat:1}], // 左の肩に座る(すその下は切って、肩に載せる)
    [225,241,'atsu',{x:40,y:128}]], // 肩の上から見下ろす相手
  6:[[163,192,'rabbit',{y:24}]], // 椅子の上
  8:[[0,1,'rabbit',{x:66,y:12}],[125,136,'rabbit',{y:-14}],[246,247,'rabbit',{x:66,y:12}],[308,308,'rabbit',{x:94}]],
  7:[[241,250,'rabbit',{x:66,y:12}]],
  9:[[0,27,'hakase',{x:50}],[61,76,'rabbit',{x:50,y:92}],[151,202,'rabbit',{x:50,y:92}],[203,209,'rabbit',{x:56}],[244,253,'rabbit',{x:36,y:20}],[254,299,'rabbit',{x:42}], // 処置台の上・博士の腕の中・瓦礫のそば
    [244,309,'hakase',{y:180}]], // 脚を瓦礫に挟まれて起き上がれない
  10:[[0,353,'hakase',{y:190}], // 傷めた脚を押さえて雪の上に座っている
    [133,337,'Dino',{h:520,y:-90,x:76,tall:1}],[338,353,'Dino',{h:520,y:-90,x:76,tall:1}], // 一回り大きなディノ
    [345,352,'rabbit',{x:28}]],
  11:[[0,332,'hakase',{y:190}],[0,19,'Dino',{h:520,y:-90,x:76,tall:1}],[176,302,'Dino',{h:520,y:-90,tall:1}],[0,8,'rabbit',{x:28}],[9,12,'rabbit',{x:28,y:60}],
    [45,48,'grown',{y:330}],[120,142,'grown',{y:330}],[166,171,'grown',{y:180}],[262,263,'grown',{y:380}],[265,276,'grown',{y:330}]], // 飛ぶ・片膝をつく
  13:[[124,124,'rabbit',{x:50,h:200}]], // 物語の結びの1段落だけ寄る
  14:[[41,45,'rabbit',{y:-14}],[158,187,'rabbit',{x:50,y:92}]], // 眠る・処置台
};
const xmasSpeakerId = {'みゅあ':'mua','あつ':'atsu','きき':'kiki','きゅうこ':'kyuko','ソラシド':'sorashido','ももすけ':'momosuke','えるびん':'erubin','ドラ':'dra','イッサ博士':'hakase'};
const xmasCalm = {all:{surprise:'normal',angry:'normal',wink:'normal'},mua:{happy:'excited',wink:'excited'},kiki:{excited:'happy'},momosuke:{excited:'happy'},kyuko:{excited:'happy'},erubin:{excited:'happy'},atsu:{excited:'normal',happy:'normal'}};
const xmasHolder = (n,i) => { const by=xmasIn(xmasHeld[n],i)?.[2]; return xmasStandEye[by]?by:undefined; }; // 抱いている人
// 画面に出す人の数。ふだんは2人。変身した姿がいる間・大きい子が2体並ぶ戦いの間は、話す人だけ
const xmasDuel = (n,i) => { const ids=xmasGuestIds(n,i); return ids.includes('Dino') && ids.filter(sp=>xmasGuestFit[sp]?.big).length===2; };
const xmasCap = (n,i) => n===11 && i>=32 && i<332 || xmasDuel(n,i)?1:2;
const xmasIn = (list,i,who) => list?.find(row=>row[0]<=i && i<=row[1] && (!who || row[2]===who));
function xmasMoodAt(n,i,id,held) {
  if (id==='hakase') return xmasIn(xmasHakaseMoods[n],i)?.[2] || 'gentle';
  const moods=xmasSpecialExpressions[n] || {};
  const mood=Object.keys(moods).find(key=>moods[key].includes(i)) || 'normal';
  return held===id && mood==='happy'?'excited':mood; // 抱いたまま両手は上げない
}
// 場面の頭から今の段落まで読み直して、その場にいる人を決める。前へ・つづきから・絵だけ でも同じになる。
function xmasPeopleAt(n,rows,i) {
  const start=Math.max(0,...(xmasPortraitSceneStarts[n] || []).filter(k=>k<=i));
  let people=[];
  const enter=(id,mood,k)=>{
    const held=xmasHolder(n,k);
    let me=people.find(p=>p.id===id);
    if (!me) {
      const rest=people.filter(p=>p.id!==held);
      if (rest.length && people.length>=xmasCap(n,k)) people.splice(people.indexOf(rest.reduce((a,b)=>a.at<=b.at?a:b)),1);
      me={id,lane:people.some(p=>p.lane===0)?1:0};
      people.push(me);
    }
    Object.assign(me,{mood,at:k});
    if (id===held && me.lane===0) { const other=people.find(p=>p!==me); me.lane=1; if (other) other.lane=0; }
  };
  for (let k=start;k<=i;k++) {
    const held=xmasHolder(n,k);
    for (const op of xmasStagePlan[n]?.[k]?.split(' ') || []) {
      const [id,mood]=op.slice(1).split(':');
      if (op[0]==='+') enter(id,mood || 'normal',k);
      else people=people.filter(p=>id!=='*' && p.id!==id);
    }
    if (held && !people.some(p=>p.id===held && p.lane===1)) enter(held,people.find(p=>p.id===held)?.mood || 'normal',k);
    const gesture=xmasSpecialGestures[n]?.[k];
    const id=gesture?.[0] || xmasSpeakerId[rows[k][1]];
    if (id && !xmasOffscreenSpeaker[n]?.includes(k)) enter(id,gesture?.[1] || xmasMoodAt(n,k,id,held),k);
  }
  // せりふが終わって次の段落も過ぎたら、大きな身ぶりと驚いた顔をやめて落ち着いた姿にする(困り顔・泣き顔は残す)
  const now=xmasHolder(n,i);
  // 大きい子が2体並ぶ戦いでは、最後に話した人だけにする
  if (xmasCap(n,i)===1 && people.length>1) people=[people.reduce((a,b)=>a.at>=b.at?a:b)];
  return people.map(p=>({...p,mood:p.id==='hakase'?xmasMoodAt(n,i,p.id):p.id===now && p.mood==='happy'?'excited':i-p.at>1?xmasCalm[p.id]?.[p.mood] || xmasCalm.all[p.mood] || p.mood:p.mood}));
}
// 夜の色。赤は青の多い所(雪・空)ほど引くので、窓の明かりと木の壁だけ暖かく残る。
const xmasNightTone = {
  night:'.92 .1 -.42 0 0 .4 .42 -.28 0 0 .2 .14 .42 0 .02', // 外
  room:'.62 .05 -.14 0 0 .28 .36 -.1 0 0 .14 .14 .38 0 .01', // 部屋・寝る前(明かりがついている)
  late:'.4 .05 -.05 0 0 .2 .3 -.04 0 0 .12 .18 .4 0 .03', // 部屋・深夜(月明かり)
};
// 背景。[絵, 縦の切り出し, 横の切り出し, 明るさ, 夜の重ね]。夜の絵がある所はその絵を使い、無い所だけ重ねる。
function xmasBackdrop(n,i,scene) {
  const outside='images/story-bg/xmas_snowfield_',room='images/story-bg/';
  if (/意識/.test(scene)) return [room+'dark_void.jpg','50% 50%',undefined,.8];
  if (/屋外|研究所の外/.test(scene)) return ['images/xmas-special-2026/lab-entry.webp','50% 50%','50% 74%',.9];
  if (/研究所/.test(scene)) { const [file,at,wide]=xmasLab(scene,n===9);return [file,at,wide||(at.split(' ')[0])+' 80%',/夜/.test(scene)&&/部屋/.test(scene)?.6:n===9&&/廊下/.test(scene)?1.1:.8]; }
  if (/廊下/.test(scene)) return [room+'xmas_corridor_2f.jpg','50% 50%',undefined,.95];
  if (/食卓/.test(scene)) return [room+'xmas_dining.jpg','86% 50%','58% 80%',1.35,'room'];
  if (/みゅあの部屋/.test(scene)) {
    const night=n===7 || n===9 || n===8 && i>=231;
    return [room+'xmas_guest_room.jpg','43% 50%','50% 80%',night?1.1:.85,night&&(n===7||n===8&&i<248?'room':'late')];
  }
  if (/大通り/.test(scene)) return ['images/xmas-special-2026/town-day.webp','38% 50%','50% 60%',.85];
  if (/雪道/.test(scene)) return [room+'xmas_mountain_road.jpg','50% 50%','50% 60%',.95,n===8||n===12?'night':'dusk'];
  if (/中庭|軒下|建物脇|物置前|玄関前|玄関／/.test(scene)) {
    const night=n===7 || n===4 && i>=353;
    const evening=night || n===1 || n===3 && i>=302 || n===4 && i>=153;
    return [outside+(evening?'dawn':'cliff')+'.jpg','12% 50%','0% 70%',.88,night&&'night'];
  }
  const night=n===1||n===6||n===7||n===8&&i>230||n===9;
  return [room+(night?'xmas_hall_night':'xmas_hall_day')+'.jpg','50% 50%',undefined,night?(n===8||n===9?1:1.9):.85];
}
function XmasIllustration({n,i,rows,scene,who,cg,hide,clearPortraits}) {
  const costume=(n===6 && i>=33)||n===7; // 着替えは、ドレスを見せる段落から
  const wrist=n>=6 && !(n===7&&i>=239) && !(n===8&&(i<32||i>=231)) && !(n===9 && i<106);
  const held=xmasIn(xmasHeld[n],i);
  const heldBy=held?.[2],heldWho=held?.[3],holder=xmasHolder(n,i),pair=!!holder;
  const spot=(id)=>xmasIn(xmasSpots[n],i,id)?.[3];
  // この台本に出るのは固定のNPC。所持一覧から同じ種族を探して別個体の色を借りない。
  const guests=clearPortraits?[]:xmasGuestIds(n,i).map(sp=>ALL_PLAYER_MONSTERS[sp]||UPCOMING_MONSTER_DRAFTS[sp]).filter(mon=>mon?.imgUrl);
  const people=cg||clearPortraits?[]:xmasPeopleAt(n,rows,i);
  const form=n===11 && i===247?'armed':xmasForm(n,i);
  const small=form==='halo'||form==='flowers';
  const face=small && xmasIn(xmasSpecialRabbitFaces[n],i)?.[2];
  const rabbit=!clearPortraits && !!xmasIn(xmasRabbitOnScene[n],i);
  const speaker=xmasSpeakerId[who];
  const big=guests.filter(mon=>xmasGuestFit[mon.id]?.big).length;
  const lanes=pair?[people.length>1?20:25,people.length>1?67:50]:xmasDuel(n,i)&&small?[34,34]:xmasLanes[Math.min(2,big)];
  const pairX=pair?lanes[1]:0;
  // うさぎしかいない場面だけ、真ん中を歩く
  const alone=!small || people.length || guests.length?false:xmasAloneScene(n,rows,i);
  const at=(o)=>({'--x':o.x,'--dx':o.dx||0,'--y':o.y,'--h':o.h,'--cx':o.cx??.5,'--foot':o.foot,zIndex:o.z});
  const carried={x:pairX+3,y:heldWho==='rabbit'?62:80,z:6};
  const rabbitAt=heldWho!=='rabbit'?{...(people.length||guests.length?{x:xmasRabbitFit.x,y:xmasRabbitFit.y}:{x:alone?50:62,y:26}),...spot('rabbit')}:
    pair?carried:heldBy==='palm'?{x:78,y:96}:{x:50,dx:141,y:436+(spot('Golem')?.y ?? -170),tall:1};
  // 横の低い画面で下げる目安の、いちばん高い所(ゴーレムが低くなる段落はその頭・肩に乗る場面はききの頭)
  const golemY=guests.some(g=>g.id==='Golem')?spot('Golem')?.y:undefined;
  const stageTop=golemY!==undefined?636+golemY:n===4&&heldBy==='golem'?540:undefined;
  const [background,portrait,landscape,light,shade]=xmasBackdrop(n,i,scene);
  return <div className="fl-frame">
    {cg && !hide && <div className="fl-glow" style={{backgroundImage:'url('+xmasArt(cg)+')'}}/>}
    {cg?<img key={cg} src={xmasArt(cg)} alt="" style={{objectFit:'contain',height:hide?'100%':'84%',filter:n===7?'saturate(.58)':'none'}}/>:<>
      <img className="fl-story-bg" src={background} alt="" style={{'--portrait-frame':portrait,'--floor-frame':landscape,filter:(shade&&shade!=='dusk'?'url(#fl-'+shade+') ':'')+'brightness('+light+')'}}/>
      {xmasNightTone[shade]&&<svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true"><filter id={'fl-'+shade} colorInterpolationFilters="sRGB"><feColorMatrix values={xmasNightTone[shade]+' 0 0 0 1 0'}/></filter></svg>}
      {shade==='dusk'?<div className="fl-dusk"/>:shade==='night'&&<div className="fl-night"/>}
      {shade==='night'&&<div className="fl-stars"/>}
      <div className="fl-stage"><div style={stageTop?{'--top':stageTop}:undefined}>
        {guests.map((mon,k)=>{
          const fit=xmasGuestFit[mon.id],same=guests.slice(0,k).filter(g=>g.id===mon.id).length;
          // 大きい子どうし・抱く2人・変身した姿と重なる時は、空いている所へずらす
          const shift=pair?(fit.tall?{x:40}:fit.big?{x:k?88:41,y:fit.y+70}:{x:pairX-28}):
            mon.id==='Dino'&&!small&&people.length?{x:47}:guests.length===3?{x:57}:big===2&&guests.some(g=>g.id==='Dino')?(mon.id==='Dino'?{x:90}:{x:fit.tall?43:62,y:fit.y+50}):
            guests.length===1&&!fit.big&&!people.length&&!rabbit?{x:50}:null;
          const place={...fit,...shift,...spot(mon.id),...(heldWho===mon.id?carried:null)};
          return <div key={mon.id+same} className="fl-figure fl-guest-art" data-xmas-guest={mon.id} data-tall={place.tall||undefined}
            data-ground={fit.big||heldWho===mon.id?undefined:'floor'}
            style={{...at({...place,x:place.x-same*20,h:place.h*(1-same*.08),z:place.z||(fit.big?1:5)}),'--ar':fit.ar}}><DexMonsterArt mon={mon} alt={mon.name}/></div>;
        })}
        {/* 並べ替えると出てくる動きが始まり直すので、DOM の順は話者の表のまま固定し、手前は z で決める */}
        {Object.values(xmasSpeakerId).map(id=>{
          const p=people.find(x=>x.id===id);
          if (!p) return null;
          const name=id+(costume&&id!=='hakase'&&id!=='dra'?'_santa':'');
          const [h,cx,eye]=id==='hakase'?xmasStandHakase[p.mood]:id==='dra'?[xmasStandDra[0],.5,1]:xmasStandFit[name][p.mood];
          const own=spot(id);
          const src=id==='hakase'?xmasArt('issa_'+p.mood):id==='dra'?xmasSpecialDraArt(costume,p.mood):assistantFullBodyImageOf(name,p.mood);
          return <div key={id} className="fl-figure" data-person={id} data-quiet={speaker&&speaker!==id||undefined} data-tall={own?.seat||undefined}
            style={{...at({x:lanes[p.lane],y:id==='dra'?xmasStandDra[1]:xmasStandEye[id],h,cx,foot:1-eye,z:speaker===id?4:p.at===Math.max(...people.map(x=>x.at))?3:2,...own}),clipPath:own?.seat?'inset(-5% -20% 42.5%)':undefined}}>
            <img src={src} alt=""/>
            {id==='mua'&&wrist&&<img src={xmasArt('bracelet')} alt="" style={xmasSpecialBraceletStyle(costume,p.mood)}/>}
          </div>;
        })}
        {rabbit && (small?
          <div className="fl-figure fl-pet" data-tall={rabbitAt.tall} data-ground={heldWho==='rabbit'?undefined:'floor'} style={at({h:xmasRabbitFit.h,foot:xmasRabbitFit.foot,z:6,...rabbitAt})}>
            <img key={form} src={xmasArt(form)} alt=""/>
            {face && <XmasSpecialRabbitFace face={face}/>}
          </div>:
          <div className="fl-figure"
            style={at({...xmasGrownFit,x:people.length?xmasGrownFit.x:guests.length?30:50,foot:1-xmasGrownFit.eye,z:3,...spot('grown')})}>
            <img key={form} src={xmasArt(form)} alt=""/>
          </div>)}
      </div></div>
    </>}
  </div>;
}
function xmasAloneScene(n,rows,i) {
  const starts=xmasPortraitSceneStarts[n] || [],start=Math.max(0,...starts.filter(k=>k<=i)),next=starts.find(k=>k>i) ?? rows.length;
  if (xmasGuestSpans[n]?.some(([a,b])=>a<next && b>=start)) return false;
  for (let k=start;k<next;k++) if (xmasSpeakerId[rows[k][1]] && !xmasOffscreenSpeaker[n]?.includes(k) || xmasStagePlan[n]?.[k]?.includes('+')) return false;
  return true;
}
// 本文の段落は0始まり。直前の再生状態ではなく、開いた位置から曲と場所の音を決める。
// 曲: [段落, 曲, 1=ここでぷつりと止める(台本で音楽や動きが急に止まる・音にかき消される所)]。ほかは小さくしてから替える。
const XMAS_SPECIAL_FADE_MS = 1200;
const xmasSpecialCover = 'original_title';
const xmasSpecialScore = {
  1:[[0,'silence'],[11,'original_prep'],[46,'silence',1],[96,'original_home'],[113,'original_title'],[120,'silence',1],[181,'close_to_your_heart_alt'],[190,'silence']],
  2:[[0,'silence'],[16,'original_prep'],[79,'original_home'],[144,'silence',1],[172,'melo_erfolg_piano'],[191,'silence'],[194,'original_home'],[264,'silence']],
  3:[[0,'original_prep'],[66,'silence'],[100,'original_battle'],[159,'silence'],[201,'original_home'],[270,'silence']],
  4:[[0,'silence'],[9,'original_prep'],[45,'silence'],[84,'original_home'],[153,'silence'],[238,'original_title'],[257,'silence',1],[263,'original_title'],[284,'silence'],[310,'original_title'],[324,'silence',1]],
  5:[[0,'silence'],[71,'original_prep'],[81,'original_home'],[91,'silence',1],[226,'original_prep'],[283,'silence'],[353,'original_home'],[368,'silence']],
  6:[[0,'original_prep'],[51,'original_home'],[82,'silence'],[105,'original_prep'],[144,'silence'],[151,'original_home'],[193,'original_prep'],[259,'original_home'],[280,'silence'],[295,'melo_sparkling_pink_overture'],[318,'original_prep'],[380,'silence'],[423,'melo_sparkling_pink_overture']],
  7:[[0,'melo_sparkling_pink_overture'],[19,'silence'],[29,'original_prep'],[60,'silence'],[122,'melo_dear_santa_short'],[156,'silence']],
  8:[[0,'silence'],[32,'original_home'],[59,'silence'],[105,'original_prep'],[117,'silence'],[216,'original_home'],[231,'silence'],[290,'melo_erfolg_piano'],[304,'silence']],
  9:[[0,'silence'],[125,'original_prep'],[151,'silence'],[211,'senjou_no_shippuu'],[240,'silence',1],[293,'original_battle'],[319,'silence'],[324,'close_to_your_heart_alt']],
  10:[[0,'silence'],[20,'original_battle'],[57,'silence'],[81,'senjou_no_shippuu'],[165,'silence',1],[195,'original_battle'],[212,'silence'],[275,'senjou_no_shippuu'],[290,'silence',1]],
  // 光が弾けた。→ がんばれぇ！！ → 夜空に、光が広がった。→ 雪が降っている。
  11:[[0,'silence'],[13,'hyouka_story1'],[235,'hyouka_story2'],[273,'hyouka_story3'],[306,'original_home']],
  12:[[0,'silence'],[62,'original_home'],[85,'silence'],[120,'close_to_your_heart_alt'],[205,'original_home'],[247,'silence']],
  13:[[0,'silence'],[11,'original_home'],[21,'silence'],[73,'original_home'],[107,'silence']],
  14:[[0,'original_home'],[31,'silence']]
};
// 場所の音: 場所だけで決め、曲が鳴っても敷いたままにする。none は息をのむ所(目が合う・苦しくなる・爆発の直後・飛び出す・光に包まれる・倒れる)と、
// 「何も聞こえない」と書かれた意識の中(第12話)だけ。曲も場所の音も無い時間を、ほかに作らない。
const xmasSpecialAmbient = {
  1:[[0,'snowMorning'],[11,'room'],[96,'fire'],[128,'snowMorning'],[144,'none'],[147,'snowMorning']],
  2:[[0,'snowMorning'],[144,'none'],[145,'snowMorning']],
  3:[[0,'fire'],[66,'snowMorning'],[240,'fire'],[270,'snowMorning']],
  4:[[0,'snowMorning'],[45,'room'],[84,'snowMorning'],[247,'room'],[284,'fire'],[324,'none'],[335,'fire'],[353,'snowMorning'],[362,'fire']],
  5:[[0,'fire'],[81,'snowMorning'],[145,'fire'],[191,'snowMorning'],[226,'fire'],[260,'room'],[283,'fire']],
  6:[[0,'room'],[59,'fire']],
  7:[[0,'fire'],[216,'room'],[223,'snowMorning'],[230,'room']],
  8:[[0,'room'],[32,'snowMorning'],[105,'fire'],[231,'room'],[248,'none'],[253,'room'],[322,'snowMorning']],
  9:[[0,'kitchen'],[28,'snowMorning'],[56,'room'],[106,'snowMorning'],[125,'room'],[240,'none'],[248,'room'],[319,'snowMorning']],
  10:[[0,'snowMorning'],[345,'none']],
  11:[[0,'snowMorning'],[8,'none'],[14,'snowMorning'],[325,'none']],
  12:[[0,'snowMorning'],[35,'none'],[62,'room'],[85,'kitchen'],[99,'none'],[140,'snowMorning']],
  13:[[0,'room'],[11,'fire'],[73,'snowMorning']],
  14:[[0,'room'],[114,'kitchen'],[146,'room'],[206,'snowMorning']]
};
// 曲ごとの [大きさの上げ下げ dB, 特別編だけ飛ばす頭の無音 秒(ほかのお話では間を残すので、共通の BGM_HEAD_SKIP_SEC には入れない)]。曲の大きさを測り(ebur128)、どれも -20 LUFS にそろえる。特別編で使う曲は、必ずここにも足す。
const xmasSpecialBgmTune = {
  // 第11話の挿入歌は3曲とも同じ大きさにする。1曲目は繰り返すので、1回再生を示す3つ目の決めを付けない。
  hyouka_story1:[-2], hyouka_story2:[-2,0,{end:134.65,fade:.04}], hyouka_story3:[-2,0,{end:56.77,fade:.04}],
  original_title:[-4.1], original_home:[-1.7], original_home_2:[-6], original_prep:[-5.5], original_market:[-1.6],
  original_battle:[-2.7], original_boss:[-2.7,.33], ichika_boss:[-5.8], senjou_no_shippuu:[-5.6],
  original_fusion:[-.6], original_profile:[-.6], close_to_your_heart_alt:[-5.6],
  melo_sparkling_pink_overture:[-6,.1], melo_seasons_of_a_little_plaza:[-5.7,.14],
  melo_erfolg:[-6,2.07], melo_erfolg_piano:[-4,2.08], melo_hopes_and_dreams:[-6,2.04],
  // 第7話の歌の本番だけ。輪にせず 2.2秒から曲の終わり(約89秒。83秒から自分で静かになる)までを1回流す(3つ目の決めは 14-audio.jsx の onceOf)。静かな出だし(11.7秒まで)は暖炉の音に隠れるので上げる
  melo_dear_santa_short:[-5.8,2.2,{end:88.9,fade:.5,out:2.5,under:20,lift:[12,10.4,11.7]}]
};
// 曲を途中で大きくしていく所: 話ごとの [段落, 曲の大きさに足す dB]。0 で元の大きさ。1段落で変えるのは 3dB まで(いきなり大きくしない)。
// 第12話: 声が遠くから聞こえ始める120で小さく入り、光の輪に花が咲く133で元の大きさになる
const xmasSpecialSwell = {
  12:[[120,-6],[128,-4],[131,-2],[133,0]]
};
const xmasSpecialUnderDb = 8; // 曲と、その下に敷く場所の音との差(歌の本番だけは、曲の決めの under)
function xmasSpecialCueAt(table,i) {
  let cue;
  for (const row of table || []) {
    if (row[0]>i) break;
    cue=row;
  }
  return cue || [0];
}
// [音源, dB]。台本に音の指定がある7か所は元の音源を優先し、音量だけ合わせる。
const xmasSpecialFx = {
  1:{
    3:['audio/se-xmas-gust.mp3',-12]
  },
  2:{
    321:[null,-11]
  },
  3:{
    190:[xmasSpecialSe['拍手と歓声'],-13]
  },
  4:{
    153:['audio/se-xmas-fall-heavy.mp3',-14], 155:['audio/se-xmas-fall-heavy.mp3',-12],
    159:['audio/se-xmas-fall-heavy.mp3',-10], 284:[xmasSpecialSe['拍手'],-13]
  },
  5:{
    20:['audio/se-xmas-door-creak.mp3',-15], 81:['audio/se-xmas-steps-snow.mp3',-7], 91:[null,-14],
    113:['audio/se-xmas-gust.mp3',-10], 145:['audio/se-xmas-door-close.mp3',-15],
    209:['audio/se-xmas-gust.mp3',-11], 262:['audio/se-xmas-steps-wood.mp3',-8],
    368:['audio/se-xmas-heartbeat-slow.mp3',-13]
  },
  6:{
    419:[null,-11]
  },
  7:{
    19:[null,-13], 60:[null,-13], 104:[xmasSpecialSe['拍手'],-14], 156:[null,-12],
    223:['audio/se-xmas-gust.mp3',-12]
  },
  8:{
    305:['audio/se-xmas-door-creak.mp3',-16], 320:['audio/se-xmas-gust.mp3',-13],
    322:['audio/se-xmas-steps-snow.mp3',-9], 336:['audio/se-xmas-gust.mp3',-11]
  },
  9:{
    0:['audio/nv-amb-boil.mp3',4], 12:['audio/se-xmas-knock-wood-2.mp3',-13],
    38:['audio/se-xmas-door-creak.mp3',-13], 81:['audio/se-xmas-steps-wood.mp3',-9],
    87:['audio/se-xmas-gust.mp3',-13], 112:['audio/se-xmas-gust.mp3',-10],
    159:['audio/se-raid-boom.mp3',-10], 164:['audio/se-xmas-glass-break.mp3',-18],
    175:['audio/se-xmas-glass-break.mp3',-12], 195:['audio/se-xmas-fall-heavy.mp3',-11],
    227:['audio/se-raid-boom.mp3',-13], 240:[null,-7], 262:['audio/se-xmas-gust.mp3',-14],
    278:['audio/se-xmas-fall-heavy.mp3',-14], 319:['audio/se-xmas-gust.mp3',-10]
  },
  10:{
    0:['audio/se-raid-boom.mp3',-9], 17:['audio/se-xmas-fall-heavy.mp3',-11],
    107:['audio/se-xmas-fall-heavy.mp3',-11], 165:['audio/se-raid-boom.mp3',-11],
    192:['audio/se-raid-boom.mp3',-10], 278:['audio/se-bt-punch.mp3',-10],
    290:['audio/se-raid-boom-big.mp3',-10], 337:['audio/se-xmas-fall-heavy.mp3',-13]
  },
  11:{
    0:['audio/se-xmas-fall-heavy.mp3',-11], 111:['audio/se-raid-boom.mp3',-14],
    123:['audio/se-bt-punch.mp3',-10], 142:['audio/se-xmas-fall-heavy.mp3',-12],
    186:['audio/se-raid-boom.mp3',-10], 237:['audio/se-xmas-fall-heavy.mp3',-11],
    277:['audio/se-xmas-fall-heavy.mp3',-9]
  },
  12:{
    85:['audio/nv-amb-boil.mp3',4], 140:['audio/se-xmas-gust.mp3',-10],
    247:['audio/se-xmas-steps-snow.mp3',-7]
  },
  13:{
    0:['audio/se-xmas-knock-wood-2.mp3',-12]
  },
  14:{
    44:['audio/se-xmas-door-creak.mp3',-13], 54:['audio/se-xmas-door-close.mp3',-16],
    80:['audio/se-xmas-steps-wood.mp3',-8], 104:['audio/se-xmas-door-creak.mp3',-13],
    110:['audio/se-xmas-door-close.mp3',-14], 114:['audio/nv-amb-boil.mp3',4],
    200:['audio/se-xmas-steps-wood.mp3',-7], 206:['audio/se-xmas-gust.mp3',-10],
    223:['audio/se-xmas-gust.mp3',-12]
  },
};
function useXmasSpecialSound(reading,se,chapter,i,onSpecialBgm) {
  const episode=chapter+1;
  const score=xmasSpecialScore[episode],[from,bgm,cut]=reading?xmasSpecialCueAt(score,i):[0,xmasSpecialCover];
  const amb=reading && xmasSpecialCueAt(xmasSpecialAmbient[episode],i)[1] || 'none';
  const next=reading?score.find(row=>row[0]>i && row[1]!=='silence')?.[1]:null;
  // App の通常BGMと同じ窓口で選ぶ（親子が別々に再生すると裏周回でイベント曲に戻る）。
  // 描画確定時に最新の希望を先に渡し、曲と曲の間には一瞬もイベント曲を入れない。
  React.useLayoutEffect(()=>{ onSpecialBgm?.(bgm,!!cut && from===i); },[bgm,onSpecialBgm]);
  React.useLayoutEffect(()=>()=>{ onSpecialBgm?.(null); },[onSpecialBgm]);
  // 曲の途中の大きさ。上で App が曲ごとの決めを渡した後に、この段落の分を足して渡し直す(鳴っている曲は 0.4秒でなめらかに変わる)
  const swell=reading && xmasSpecialCueAt(xmasSpecialSwell[episode],i)[1] || 0, tune=xmasSpecialBgmTune[bgm];
  React.useLayoutEffect(()=>{ Audio_.setBgmScene(swell && tune?{...xmasSpecialBgmTune,[bgm]:[tune[0]+swell,...tune.slice(1)]}:xmasSpecialBgmTune); },[bgm,swell]);
  // 次に鳴る曲は先に読んでおき、替わる段落で待たせない。
  useEffect(()=>{ if (next?.startsWith('hyouka_story')) void Audio_.primeBGM(next); else if (next) Audio_.preloadBGM(next); },[next]);
  // 曲の下では、場所の音を曲より小さくする。
  useEffect(()=>{ Audio_.setAmbientUnder(bgm==='silence'?null:tune?.[2]?.under || xmasSpecialUnderDb); },[bgm]);
  useEffect(()=>()=>{ Audio_.setAmbientUnder(null); void Audio_.nvAmbient('none'); },[]);
  // 紙送りの連打で環境音を何層も開かない。場所が替わる時は、前の音を残したまま次の音へつなぐ。
  useEffect(()=>{
    let timer=null;
    const sync=()=>{
      clearTimeout(timer);
      if (document.hidden || amb==='none') { void Audio_.nvAmbient('none'); return; }
      timer=setTimeout(()=>{ void Audio_.nvAmbient(amb); },250);
    };
    sync();
    document.addEventListener('visibilitychange',sync);
    return ()=>{ clearTimeout(timer); document.removeEventListener('visibilitychange',sync); };
  },[amb]);
  useEffect(()=>{
    if (!reading || document.hidden) return;
    const [file,db]=xmasSpecialFx[episode]?.[i] || [];
    const src=xmasSpecialSe[se] || file;
    if (!src) return;
    let wanted=true, voice=null;
    const stop=sec=>{ wanted=false; voice?.stop(sec); voice=null; };
    const hide=()=>{ if (document.hidden) stop(0); };
    document.addEventListener('visibilitychange',hide);
    Audio_.fgPlaySeFile(src,{db,wanted:()=>wanted}).then(player=>{
      if (wanted) voice=player;
      else player?.stop(0);
    }).catch(()=>{});
    // 「ドシン。」のような短い段落をすぐ送っても、音を途中でぶつりと切らない。
    return ()=>{ document.removeEventListener('visibilitychange',hide); stop(.8); };
  },[reading,se,episode,i]);
}
