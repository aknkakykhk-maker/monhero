// 光の輪に花が咲くまで。タイトル・台本・絵は入口を押すまで読み込まない。
const XMAS_SPECIAL_OPEN = true;
const xmasSpecialKey = 'mh_xmas_special_2026_v1';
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
function xmasLab(scene) {
  if (/入口/.test(scene)) return ['images/xmas-special-2026/lab-entry.webp','50% 69%'];
  if (/処置室/.test(scene)) return ['images/xmas-special-2026/lab-treatment.webp','56.6% 43%'];
  if (/モンスターたちの部屋|^研究所／過去の記憶/.test(scene)) return ['images/xmas-special-2026/lab-playroom.webp','54% 68%'];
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
  return {last,chapter,line, thoughts:raw?.thoughts !== false};
}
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
  11:[[20,31,'g03'],[272,279,'g08']],
  12:[[35,60,'g04a'],[61,61,'g04b'],[99,109,'g04a'],[110,118,'g04b'],[119,128,'g04c'],[129,132,'g04d'],[133,139,'g04e']],
  13:[[78,95,'g10']],14:[[38,43,'memory1'],[74,79,'memory2'],[97,100,'memory3'],[116,122,'g13'],[146,157,'memory4']]
};
// 作者指定の追加CG。引用文から対応づけた、元の本文行番号（0始まり・終端を含まない）。
const xmasIchikaCgCuts = {
  1:[[167,174,'ichika01']],
  2:[[323,328,'ichika02']],
  3:[[20,22,'ichika03'],[103,115,'ichika04'],[280,298,'ichika05']],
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
    }).catch(()=>{if (!controller.signal.aborted) setError('読み込めませんでした。閉じて、もう1度開いてください。');});
    return ()=>{controller.abort();latestWrite.current=null;};
  },[]);
  const save = change => {
    const next = {...progress,...change};
    setProgress(next);
    const write = xmasBookmarkWrite.then(()=>storeSet(xmasSpecialKey,next)).catch(()=>false);
    xmasBookmarkWrite = latestWrite.current = write;
    write.then(ok=>{if (latestWrite.current===write) setUnsaved(!ok);});
  };
  const {chapter,last,thoughts,line} = progress;
  const n = chapter+1;
  const rows = book?.[chapter][1];
  const i = rows && line<rows.length ? line : 0;
  const clearPortraits=!rows || i===rows.length-1 || xmasPortraitSceneStarts[n]?.includes(i) || !xmasVisible(rows[i],n,progress);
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
    setReading(true);setIndex(false);setHide(false);
  };
  const move = delta => {
    let k=i+delta;
    while (rows[k] && !xmasVisible(rows[k],n,progress)) k+=delta;
    if (rows[k]) save({line:k});
    else if (delta>0) {
      const next=Math.min(n,13);
      save({last:Math.max(last,next),chapter:next,line:0});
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
      /* 縦横とも一段の舞台。透過枠ではなく、絵の足元を同じ床の奥行に合わせる。 */
      .fl-cast-frame{display:contents}
      .fl-cast-frame>img{position:absolute;inset:0;z-index:-1}
      .fl-guest-stage{pointer-events:none;display:flex;justify-content:center;position:relative;isolation:isolate;flex:1;min-height:0;min-width:0;
        width:100%;max-width:780px;align-self:center;gap:clamp(0px,1vw,10px);padding:clamp(26px,6vh,58px) 3% var(--floor-gap,22px)}
      .fl-guest-stage[data-floor="open"]{--floor-gap:17px}
      .fl-guest-stage[data-floor="room"]{--floor-gap:13px}
      .fl-guest-stage[data-floor="room"][data-seats="1"]{padding-right:24%}
      .fl-guest-stage[data-floor="dining"][data-seats="1"]{padding-left:22%}
      .fl-seat{min-width:0;min-height:0;height:100%;position:relative;flex:0 1 var(--slot,152px);container-type:size}
      .fl-seat-human{--slot:224px}
      .fl-seat-rabbit{--slot:140px}
      .fl-seat-rabbit.fl-seat-grown{--slot:208px}
      .fl-seat:nth-child(even){--depth:clamp(3px,1vh,9px)}
      .fl-guest-stage[data-carry="mua"]>.fl-seat-human{--slot:156px}
      .fl-guest-stage[data-carry="mua"]>.fl-seat-rabbit{--slot:44px;--rise:min(43cqh,132px);z-index:1}
      .fl-guest-stage[data-carry="mua"]>.fl-seat-rabbit>.fl-figure{left:-34px;--size:78px;width:min(78px,23vmin,max(0px,100cqh - var(--rise,0px) - var(--depth,0px)))}
      .fl-guest-stage[data-carry="golem"]{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr)}
      .fl-guest-stage[data-carry="golem"]>.fl-seat{grid-area:1/1}
      .fl-guest-stage[data-carry="golem"]>.fl-guest>.fl-figure{--size:min(54vmin,204px)}
      .fl-guest-stage[data-carry="golem"]>.fl-seat-human,.fl-guest-stage[data-carry="golem"]>.fl-seat-rabbit{--rise:min(65cqh,32vmin,122px);z-index:1}
      .fl-guest-stage[data-carry="golem"]>.fl-seat-human>.fl-figure{left:calc(50% - 10vmin);--size:clamp(28px,9vmin,42px)}
      .fl-guest-stage[data-carry="golem"]>.fl-seat-rabbit>.fl-figure{left:calc(50% + 10vmin);--size:clamp(40px,13vmin,54px)}
      .fl-seat[data-ground="free"]{--rise:8cqh}
      .fl-seat[data-ground="held"]{--rise:25cqh}
      .fl-seat[data-ground="table"]{--rise:min(55cqh,clamp(48px,calc(46vh - 128px),265px))}
      .fl-seat[data-ground="table"]>.fl-figure{--size:104px}
      .fl-seat[data-ground="chair"]{--rise:clamp(28px,10vh,84px)}
      .fl-seat[data-ground="lap"]{--rise:23cqh}
      .fl-seat[data-ground="soar"]{--rise:min(68cqh,36vmin,175px);z-index:1}
      .fl-seat>.fl-figure{position:absolute;left:50%;bottom:calc(var(--depth,0px) + var(--rise,0px));aspect-ratio:var(--ar,1);
        width:min(100cqw,var(--size,100cqw),calc(max(0px,100cqh - var(--rise,0px) - var(--depth,0px))*var(--ar,1)));
        transform:translate(-50%,var(--foot,0%))}
      .fl-seat-human>.fl-figure{--ar:.666667;--foot:1%}
      .fl-seat-rabbit>.fl-figure{--size:132px;--foot:5.8%}
      .fl-seat-grown>.fl-figure{--ar:.666667;--size:176px;--foot:1%}
      .fl-seat-dra>.fl-figure{--ar:1;--size:clamp(58px,19vmin,116px);--foot:7%}
      .fl-seat[data-ground="held"]>.fl-figure{--size:100px}
      .fl-actor>img,.fl-pet>img,.fl-guest-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;display:block}
      .fl-actor>img:not(:first-child){inset:auto}
      .fl-guest-art img{width:100%!important;height:100%!important;transform:none!important}
      .fl-seat[data-ground="floor"]::before{content:"";position:absolute;bottom:calc(var(--depth,0px) - 6px);left:50%;
        width:min(66%,84px);height:12px;transform:translateX(-50%);background:radial-gradient(ellipse,#080d1760,transparent 70%);pointer-events:none}
      .mh-flower .fl-cast-frame~button.fl-page,.mh-flower .fl-cast-frame~button.fl-page:active{flex:none;position:static;transform:none;overflow:visible}
      .fl-cast-frame~.fl-page:before{content:"";position:absolute;inset:0}
      @media(orientation:landscape){
        .fl-frame>.fl-story-bg{object-position:var(--floor-frame,50% 94%)}
        .fl-guest-stage{gap:clamp(12px,3vw,30px);padding-top:28px}
        .fl-seat[data-ground="table"]{--rise:min(50cqh,22vh,86px)}
        .fl-guest-stage[data-floor="room"][data-seats="1"]{padding-right:30%}
      }
      @media(orientation:portrait){
        .fl-frame>.fl-story-bg{object-position:var(--portrait-frame,50% 50%)}
        /* 手前の床が本文に隠れる背景だけ、立ち絵とは別に画角を床側へ寄せる。 */
        .fl-frame>.fl-story-bg[data-floor="room"],.fl-frame>.fl-story-bg[data-floor="dining"],.fl-frame>.fl-story-bg[data-floor="hall"]{
          height:calc(100% - var(--floor-pan,0px));mask-image:linear-gradient(#000 92%,transparent)
        }
        .fl-story-bg[data-floor="room"]{--floor-pan:clamp(64px,15vh,132px)}
        .fl-story-bg[data-floor="dining"]{--floor-pan:clamp(28px,8vh,66px)}
        .fl-story-bg[data-floor="hall"]{--floor-pan:clamp(14px,4vh,34px)}
      }
      @media(prefers-reduced-motion:no-preference){.fl-guest-art>img,.fl-guest-art>span{animation:flIn .2s ease-out}}
      .mh-flower .fl-page{flex:1;min-height:0;display:flex;align-items:end;justify-content:center;padding:0;background:none;border:0;box-shadow:none;transform:none}
      .fl-paper{width:min(100%,740px);background:linear-gradient(110deg,#101c38f7,#172f52ef);border:2px solid var(--ink,#94aed1);box-shadow:0 4px 10px #03061c88;border-radius:16px;padding:14px 18px;text-align:left;font-size:clamp(15px,4.2vw,18px);line-height:1.65;min-height:128px;text-shadow:0 1px 2px #000}
      .fl-paper b{display:table;color:#10162a;background:var(--ink);padding:2px 14px;border-radius:16px;font-size:13px;margin:-28px 0 9px;box-shadow:0 2px 4px #131d38}
      .fl-paper small{float:right;color:#ffdf9a}
      @media(orientation:landscape){
        .fl-cover{flex-direction:row;gap:14px}.fl-cover>img{width:63%;max-height:100%}.fl-choices{width:32%;gap:6px}
        .fl-paper{min-height:84px;padding:12px 16px;font-size:16px;line-height:1.5}
      }
    `}</style>
    {unsaved && <div role="alert">この端末にしおりを保存できません</div>}
    {(!hide || (!cg && !showInsert)) && <header aria-hidden={hide||undefined} style={hide?{visibility:'hidden'}:undefined}>
      <button onClick={()=>reading ? setReading(false) : index ? setIndex(false) : onClose()}>← {reading||index?'表紙':backTo}へ</button>
      {reading ? <>
        <span>{book[chapter][0].split('「')[0]}</span>
        {i>0 && <button className="fl-prev" onClick={()=>move(-1)}>前へ</button>}
        <button onClick={()=>setHide(true)}>絵を見る</button>
      </> : <span>クリスマス特別編</span>}
    </header>}
    {!reading ? index ?
      <div style={{display:'grid',gap:9,overflowY:'auto',padding:'16px 5%'}}>
        {book.slice(0,last+1).map(([title],ch)=><button className="mhg-plate thin" key={title} onClick={()=>open(ch)}>{title}</button>)}
      </div> :
      <div className="fl-cover">
        <div className="fl-winter"/>
        <img src={xmasArt(last===13?'t02':'t01')} alt="光の輪に花が咲くまで"/>
        <div className="fl-choices">
          {!book ? error || '読み込み中…' : <>
            <div className="fl-chapter"><small>{book[chapter][0].split('「')[0]}</small>{book[chapter][0].split('「')[1].slice(0,-1)}</div>
            <button className="mhg-plate fl-go" onClick={()=>open(chapter,line)}>{line?'つづきから':'読みはじめる'}</button>
            <div className="fl-choice-row"><button aria-pressed={thoughts} onClick={()=>save({thoughts:!thoughts})}>心の声　{thoughts?'あり':'なし'}</button>
            <button onClick={()=>setIndex(true)}>お話を選ぶ</button></div>
          </>}
        </div>
      </div> : <>
        {!showInsert && <XmasIllustration {...{n,i,scene,who,body,cg,hide,clearPortraits}}/>}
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
    happy:[22,23,25,33,34,51,55,56,66,71,80,82,83,90,91,104,116,125,126,141,162,173,185],
    excited:[11,24,41,43,61,65,73,74,99,101,108,118,147,153],
    wink:[53,62,92,106,111,119,121,124,158,176,184],
    surprise:[12,13,28,29,39,40,48,54,72,77,79,102,122,145,149,151,171],
    troubled:[18,20,21,26,30,36,47,49,59,67,68,78,84,86,94,105,107,109,155,160,165,175,177],
    angry:[35,52,85,93,112],
  },
  2:{  // 第2話「雪だるま作り」
    happy:[16,19,24,32,39,52,73,107,137,139,145,146,188,197,207,221,242,246,253,255,274,276,280,288,299,307,308,321],
    excited:[12,22,27,37,62,64,74,76,117,120,124,130,191,198,241,247,269,278,285,287,311,313,322],
    wink:[21,46,53,114,119,121,185,217,232,234,266,291,320],
    surprise:[13,43,65,75,102,127,136,141,157,162,169,194,196,227,239,240,254,290,305,326],
    troubled:[9,10,33,34,44,55,66,67,68,78,147,164,172,184,201,226,231,248,250,261,265,279,293],
    angry:[36,51,138,235,256,281],
  },
  3:{  // 第3話「たぬきと羊の練習試合」
    happy:[10,23,35,39,46,54,60,64,73,80,93,107,124,131,135,146,192,193,195,197,211,213,219,228,254,258,265,266,281],
    excited:[0,29,44,48,56,62,65,71,74,84,99,106,118,130,147,159,168,177,179,189,240,260],
    wink:[4,12,37,49,61,75,88,141,196,244,263,287],
    surprise:[3,21,25,34,38,42,47,72,87,122,133,137,161,167,180,183,218,226,250,253,261,273,304],
    troubled:[15,24,27,31,43,45,51,57,89,91,117,123,134,140,144,148,163,170,174,194,208,221,264,267],
    angry:[18,145,285],
  },
  4:{  // 第4話「今日は何して遊ぼう？」
    happy:[18,19,42,44,62,65,81,90,101,129,140,151,163,203,217,221,230,231,269,291,299,305,348],
    excited:[4,22,35,40,94,98,104,158,225,232,245,251,276,285,300,303,309],
    wink:[107,109,236,304,306],
    surprise:[16,26,30,37,51,61,80,83,97,112,116,146,164,206,223,228,235,258,272,288,294,307,320,325],
    troubled:[9,33,56,89,108,114,119,122,145,148,171,224,237,296,324,328,329,330,331,343,345,347,362,364,365,366,368],
  },
  5:{  // 第5話「お揃いの花の輪」
    happy:[8,15,64,78,93,108,112,125,137,144,183,232,253,255,263,276,302,333,335,348,356],
    excited:[3,14,60,76,84,89,107,130,139,184,186,226,241,260,266,275,294,303,354],
    wink:[9,58,62,98,143,268,272,299,349],
    surprise:[32,34,46,53,63,96,104,110,118,136,140,142,185,224,227,242,243,246,250,270,273,284,312,323,327],
    troubled:[41,43,48,50,57,99,120,123,124,149,155,158,160,163,170,180,181,187,201,202,203,204,206,207,208,210,213,214,236,239,247,274,283,287,290,291,292,313],
    angry:[65],
  },
  6:{  // 第6話「メリークリスマス！」
    happy:[0,10,13,38,57,66,77,105,127,128,137,143,147,148,180,184,185,187,197,225,235,242,265,275,289,297,303,305,328,331,344,348,352,363,367,369,398,405,418,425],
    excited:[6,14,18,46,59,70,88,124,144,145,182,196,211,220,259,266,286,293,309,318,336,388,391,408,419,422,428],
    wink:[17,33,43,62,67,74,99,116,181,188,198,214,237,247,288,307,315,340,351,366,386],
    surprise:[9,22,24,55,60,64,69,75,76,101,107,134,139,201,215,219,224,232,236,244,248,249,250,257,267,282,291,311,316,327,332,334,338,345,347,349,350,356,370,404,406,421],
    troubled:[8,54,63,65,72,78,98,106,112,115,213,216,222,226,241,246,276,278,279,287,292,308,323,324,329,342,346,407,409,411],
    angry:[25,56,71,97,231,243,251,254,310,330],
  },
  7:{  // 第7話「ずっと一緒に」
    happy:[6,21,27,33,47,66,79,81,101,109,140,146,161,165,197,208,235,243],
    excited:[0,2,7,15,19,25,30,61,65,103,108,121,147,156,162,169,198,217],
    wink:[3,23,34,80,107,145,195],
    surprise:[1,35,38,43,59,77,93,159,168,222,234],
    troubled:[26,28,36,46,75,84,86,88,89,90,158,178,184,187],
  },
  8:{  // 第8話「小さな足跡」
    happy:[11,13,26,50,85,100,110,242],
    excited:[20,21,49,52,83],
    surprise:[3,16,25,37,56,65,79,81,88,109,138,153,159,169,190],
    troubled:[34,45,47,62,67,69,75,97,118,126,129,130,131,133,134,136,141,142,149,151,152,154,155,161,163,168,171,172,179,182,185,188,189,192,193,198,199,202,203,206,209,218,238],
  },
  9:{  // 第9話「もう一度、あの温もりを」
    surprise:[100,106,111,117,120,125,126,130,134,136,296,298,305],
    troubled:[101,104,109,114,116,118,121,123,128,129,132,133,137,143,145,146,301,311,315,316],
    crying:[122,299,323,324,326],
    angry:[138,148,290,292,306],
  },
  10:{  // 第10話「守りたいもの」
    excited:[154,263],
    surprise:[15,24,26,27,33,69,81,84,99,116,132,142,145,168,181,185,194,202,259,275,281,286,321,322,339],
    troubled:[5,31,39,42,55,57,58,61,62,63,75,76,78,92,93,94,95,103,110,111,117,119,120,163,172,174,195,199,203,210,219,237,239,269,293,296,298,315,317,329,332,333],
    crying:[30,176,217,252],
    angry:[20,41,43,46,49,51,86,87,100,101,104,121,122,205,208,282,288,308,324,343],
  },
  11:{  // 第11話「氷華の幻影」
    happy:[57,74,92,101,107,125,202,217,304,318,320],
    excited:[61,73,131,135,144,205,310,314],
    surprise:[9,46,54,59,64,70,86,103,115,147,153,158,168,283,286,288,327],
    troubled:[36,68,71,108,117,118,163,169,173,188,189,190,195,197,301],
    crying:[80,332],
    angry:[121,126,132,206,220],
  },
  12:{  // 第12話「わたしだけの居場所」
    happy:[161,162,184,195,201,202,208,212,250,252],
    excited:[199,251,253],
    wink:[192,210],
    surprise:[15,25,144,198,233,243,255],
    troubled:[0,4,5,8,12,17,22,146,175,178,179,206,209,225,234,236,242],
    crying:[18,21,28,31,32,34,150,151,153,207],
  },
  13:{  // エピローグ「だいすき」
    happy:[9,14,60,72,104,119],
    excited:[97,102,110,120],
    wink:[10,111,115],
    surprise:[2,5,22,114,121],
    troubled:[6,23,67,71],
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
  7:{4:['momosuke','wink'],5:['mua','excited']},
};
// 腕輪の中心（立ち絵に対する左・上からの%）と傾き。左手首がポーズごとに動く。
const xmasSpecialWrist = {
  regular:{
    normal:[73.3,50.1,-32],happy:[75.2,13.7,36],excited:[59.5,35.2,-18],
    wink:[64.5,43,32],surprise:[52.8,28.4,-16],troubled:[56.4,36.7,-27],
    crying:[67.8,47.1,-25],angry:[64,44.1,43],
  },
  santa:{
    normal:[72,51.4,-32],happy:[75,14,34],excited:[58.2,37,-19],
    wink:[64.5,44,32],surprise:[54,31,-18],troubled:[58.2,41.2,-21],
    crying:[68,51.8,-32],angry:[64.5,45,40],
  },
};
function xmasSpecialBraceletStyle(costume,mood) {
  const [x,y,angle]=xmasSpecialWrist[costume?'santa':'regular'][mood];
  return {width:costume?'10%':'9%',height:'auto',left:x+'%',top:y+'%',transform:'translate(-50%,-50%) rotate('+angle+'deg)'};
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
  [[32,37,"Suezo"],[38,82,"Golem"],[115,125,"Illumine,Dreamy"]], // 1
  [[26,55,"Metalner"],[76,78,"Metalner"],[119,136,"Metalner"],[268,293,"Metalner"],[314,320,"Metalner"]], // 2
  [[2,5,"Iblis"],[6,65,"Iblis,Ark"],[76,99,"Ark,Iblis"],[198,203,"Ark,Iblis"],[204,238,"Iblis"],[243,268,"Ark,Iblis"]], // 3
  [[85,152,"Suezo"],[161,245,"Golem"],[253,283,"Illumine,Dreamy"],[284,352,"Illumine,Dreamy"]], // 4
  [[12,16,"Iblis"]], // 5
  [[19,26,"Metalner"],[117,120,"Iblis"],[154,181,"Iblis"],[183,192,"Metalner,Iblis"],[238,240,"Golem"],[395,399,"Iblis"],[417,426,"Iblis"],[427,429,"Iblis,Metalner"]], // 6
  [[7,16,"Metalner"],[17,17,"Iblis,Metalner"],[18,24,"Metalner"],[29,36,"Suezo"],[41,42,"Suezo"],[60,60,"Suezo"],[62,69,"Illumine,Dreamy"],[105,148,"Illumine,Dreamy"],[166,167,"Iblis"],[194,215,"Iblis"],[245,250,"Iblis"]], // 7
  [[8,17,"Iblis"],[106,137,"Iblis"],[225,230,"Iblis"],[244,247,"Iblis"],[307,312,"Iblis"]], // 8
  [[77,81,"Iblis"],[82,94,"Iblis"],[96,105,"Iblis"],[140,147,"Iblis"],[180,184,"Dino"],[190,210,"Dino"],[282,294,"Dino"]], // 9
  [[4,23,"Dino"],[36,42,"Dino"],[43,45,"Illumine,Dino"],[46,48,"Metalner,Dino"],[49,50,"Orihime,Dino"],[51,53,"KenshiMocchi,Dino"],[79,80,"Ark"],[82,86,"Illumine,Dino"],[87,105,"KenshiMocchi,Dino"],[106,112,"Dino"],[113,117,"KenshiMocchi,Dino"],[118,122,"Dino"],[123,123,"Illumine,Dino"],[124,125,"Orihime,Dino"],[133,192,"Dino"],[196,203,"Golem,Dino"],[204,211,"Golem,Suezo"],[323,323,"Orihime"],[325,325,"KenshiMocchi"],[326,326,"Metalner,Illumine"]], // 10
  [[10,19,"Dino"],[35,38,"Dino,KenshiMocchi"],[39,39,"Illumine,Orihime"],[40,40,"Golem"],[52,57,"Illumine"],[58,64,"Metalner"],[65,65,"KenshiMocchi,Dino"],[66,72,"Golem"],[121,131,"Golem,Dino"],[132,144,"Suezo,Dino"],[145,148,"Suezo,Dino"],[149,154,"Dino"],[155,162,"Golem,Dino"],[163,177,"Dino"],[179,182,"Dino"],[183,185,"KenshiMocchi,Dino"],[191,198,"Dino"],[204,218,"Illumine,Dino"],[219,224,"Orihime,Dino"],[225,241,"Dino"],[250,252,"Illumine,Dino"],[253,258,"Orihime,Dino"],[259,279,"Dino"],[280,286,"Dino"],[287,288,"KenshiMocchi,Dino"],[289,290,"Illumine,Dino"],[291,302,"Dino"],[303,303,"KenshiMocchi"]], // 11
  [[62,73,"Ark"],[169,203,"Iblis"],[214,216,"Metalner"],[217,225,"Dino"],[234,236,"Golem"],[245,246,"Iblis"],[269,275,"Iblis"]], // 12
  [[75,112,"Iblis"],[113,125,"Iblis"]], // 13
  [[2,30,"Ark"],[31,43,"Ark"],[47,53,"Ark"],[54,60,"Ark"],[97,100,"Ark"],[101,109,"Ark"]], // 14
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
  [[0,332]], // 11
  [[0,275]], // 12
  [[73,125]], // 13
  [[3,230]], // 14
];
// 画面外からの台詞や追跡の声。本文・台詞表示は変えず、話者を目の前に立たせない。
const xmasOffscreenSpeaker = {
  1:[141],2:[12],3:[284,285,293],14:[66,70,190,199,208,210,213],
};
// 白いふちではなく、既存画像の不透明部分の下端から測った割合。浮く姿は床に影を置かない。
const xmasGuestFoot = {
  Ark:[1,20.7], Iblis:[1,21.4], Golem:[1,9.9], Suezo:[1,10.7], KenshiMocchi:[1,4.5],
  Metalner:[.63,0], Dino:[.83,0], Dreamy:[.70,0], Illumine:[.86,0], Orihime:[.87,0],
};
function xmasRabbitGround(n,i) {
  if (n===4 && i>=194 && i<242) return 'held'; // ゴーレムの手から肩へ
  if ((n===5 && i>=354 && i<385) || (n===6 && i>=51 && i<84) ||
      (n===8 && i>=194 && i<231) || (n===12 && i>=3 && i<35)) return 'held';
  if (n===7 && i>=173 && i<216) return 'lap';
  if (n===6 && i>=163 && i<193) return 'chair';
  if ((n===9 && i>=61 && i<77) || (n===14 && i>=158 && i<190)) return 'table'; // 処置台
  if (n===11 && i>=262 && i<=263) return 'soar'; // ディノの頭上に回る
  if (n===11 && (i>=11 && i<=13 || i>=45 && i<=48 || i>=265 && i<280)) return 'free';
  return 'floor';
}
function XmasIllustration({n,i,scene,who,body,cg,hide,clearPortraits}) {
  const costume=(n===6 && i>=18)||n===7;
  const cast={'みゅあ':'mua','あつ':'atsu','きき':'kiki','きゅうこ':'kyuko','ソラシド':'sorashido','ももすけ':'momosuke','えるびん':'erubin','ドラ':'dra'};
  const gesture=xmasSpecialGestures[n]?.[i];
  const id=cast[who] || gesture?.[0];
  const moods=xmasSpecialExpressions[n] || {};
  const mood=gesture?.[1] || (id && Object.keys(moods).find(key=>moods[key].includes(i))) || 'normal';
  // ホームの着替えに関係なく、物語で指定された服の全身画を使う。
  const actor=clearPortraits || xmasOffscreenSpeaker[n]?.includes(i)?null:who==='イッサ博士'?'images/success/issa-hakase.png':
    // ドラは全身画の表が無いので、助手の記録(絵の置き場・名前の頭)から立ち絵を組み立てる(パスを直書きしない)
    id==='dra'?xmasSpecialDraArt(costume,mood):
    id?assistantFullBodyImageOf(id+(costume?'_santa':''),mood):null;
  const bracelet=id==='mua' && n>=6 && !(n===7&&i>=239) && !(n===8&&(i<32||i>=231)) && !(n===9 && i<106);
  const bg=/意識/.test(scene)?'dark_void':/屋外|研究所の外/.test(scene)?'xmas_snowfield_cliff':
    /廊下/.test(scene)?'xmas_corridor_2f':/研究所/.test(scene)?'lab':
    /食卓/.test(scene)?'xmas_dining':/みゅあの部屋/.test(scene)?'xmas_guest_room':
    /大通り/.test(scene)?'monhero_plaza_evening':/雪道/.test(scene)?'xmas_mountain_road':
    /中庭|軒下|建物脇|物置前|玄関前/.test(scene)?'xmas_snowfield_dawn':
    n===1||n===6||n===7||n===8&&i>230?'xmas_hall_night':'xmas_hall_day';
  const [background,objectPosition] = bg==='lab' ? xmasLab(scene) : ['images/story-bg/'+bg+'.jpg'];
  const form=n===11 && i===247?'sword':xmasForm(n,i);
  const small=form==='halo'||form==='flowers';
  const face=small && xmasSpecialRabbitFaces[n]?.find(([start,end])=>i>=start && i<=end)?.[2];
  const rabbitCue=who.includes('心の声')||/うさぎ|みゅアーク/.test(body)||
    (n===1?(i<11||i>=150):n===9?(i<77||i>=151&&i<211):n===13?i>=73:n!==10||i>210);
  const rabbit=!clearPortraits && rabbitCue && xmasRabbitOnScene[n]?.some(([start,end])=>start<=i && i<=end);
  // この台本に出るのは固定のNPC。所持一覧から同じ種族を探して別個体の色を借りない。
  const guests=cg || clearPortraits?[]:xmasGuestIds(n,i).map(sp=>ALL_PLAYER_MONSTERS[sp]||UPCOMING_MONSTER_DRAFTS[sp]).filter(mon=>mon?.imgUrl);
  const seats=guests.length+Number(!!actor)+Number(rabbit);
  const onStage=!cg && seats>0;
  const floor=bg==='dark_void'?'void':bg==='xmas_guest_room'?'room':bg==='xmas_dining'?'dining':
    /snowfield|mountain_road|plaza/.test(bg)?'open':bg==='lab'?'lab':'hall';
  const backdropStyle={
    '--portrait-frame':floor==='dining'?'86% 50%':floor==='room'?'43% 50%':objectPosition,
    '--floor-frame':floor==='room'?'50% 100%':floor==='dining'?'58% 100%':
      floor==='lab'?(/処置室/.test(scene)?'56.6% 48%':(objectPosition?.split(' ')[0] || '50%')+' 80%'):undefined,
    filter:'brightness(.77)',
  };
  const actorGround=floor==='void'||id==='dra'?'free':id==='kiki'&&n===4&&i>=222&&i<242?'held':'floor';
  const rabbitGround=floor==='void'?'free':xmasRabbitGround(n,i);
  const carrier=rabbit && rabbitGround==='held' && (
    actor && id==='mua'?'mua':n===4 && guests[0]?.id==='Golem'?'golem':undefined
  ) || undefined;
  return <div className={onStage?'fl-frame fl-cast-frame':'fl-frame'}>
    {cg && !hide && <div className="fl-glow" style={{backgroundImage:'url('+xmasArt(cg)+')'}}/>}
    {cg?<img key={cg} src={xmasArt(cg)} alt="" style={{objectFit:'contain',height:hide?'100%':'84%',filter:n===7?'saturate(.58)':'none'}}/>:<>
      <img className="fl-story-bg" data-floor={floor} src={background} alt="" style={backdropStyle}/>
      {onStage && <div className="fl-guest-stage" data-seats={seats} data-floor={floor} data-carry={carrier}>
        {actor && <div className={'fl-seat fl-seat-human'+(id==='dra'?' fl-seat-dra':'')} data-ground={actorGround}>
          <div className="fl-figure fl-actor">
            <img src={actor} alt=""/>
            {bracelet&&<img src={xmasArt('bracelet')} alt="" style={xmasSpecialBraceletStyle(costume,mood)}/>}
          </div>
        </div>}
        {rabbit && <div className={'fl-seat fl-seat-rabbit'+(small?'':' fl-seat-grown')} data-ground={rabbitGround}>
          <div className={'fl-figure '+(small?'fl-pet':'fl-actor')} style={form==='sword'?{'--foot':'2.1%'}:undefined}>
            <img key={form} src={xmasArt(form)} alt=""/>
            {small && face && <XmasSpecialRabbitFace face={face}/>}
          </div>
        </div>}
        {guests.map(mon=>{
          const [ar,foot]=xmasGuestFoot[mon.id]||[1,0];
          const ground=floor==='void' || /^(Illumine|Orihime)$/.test(mon.id)?'free':'floor';
          return <div key={mon.id} className="fl-seat fl-guest" data-xmas-guest={mon.id} data-ground={ground}>
            <div className="fl-figure fl-guest-art" style={{'--ar':ar,'--foot':foot+'%'}}><DexMonsterArt mon={mon} alt={mon.name}/></div>
          </div>;
        })}
      </div>}
    </>}
  </div>;
}
// 本文の段落は0始まり。直前の再生状態ではなく、開いた位置から曲と場所の音を決める。
// xmas-special-score:start
const xmasSpecialScore = {
  cover: "original_title",
  episodes: {
    "1": [[0,"silence","snowMorning"],[11,"original_prep","none"],[46,"silence","room"],[96,"original_home","none"],[113,"original_title","none"],[120,"silence","none"],[128,"silence","snowMorning"],[144,"silence","none"],[178,"original_home","none"]],
    "2": [[0,"silence","snowMorning"],[16,"original_prep","none"],[79,"original_home","none"],[144,"silence","none"],[152,"silence","snowMorning"],[194,"original_home","none"],[264,"silence","snowMorning"]],
    "3": [[0,"original_prep","none"],[66,"silence","snowMorning"],[100,"original_battle","none"],[159,"silence","snowMorning"],[175,"silence","none"],[201,"original_home","none"],[270,"silence","snowMorning"]],
    "4": [[0,"silence","snowMorning"],[9,"original_prep","none"],[45,"silence","room"],[84,"original_home","none"],[153,"silence","none"],[187,"silence","snowMorning"],[238,"original_title","none"],[257,"silence","none"],[263,"original_title","none"],[284,"silence","none"],[310,"original_title","none"],[324,"silence","none"],[353,"silence","snowMorning"],[362,"silence","room"]],
    "5": [[0,"silence","none"],[71,"original_prep","none"],[81,"original_home","none"],[91,"silence","none"],[113,"silence","snowMorning"],[145,"silence","room"],[191,"silence","snowMorning"],[226,"original_prep","none"],[283,"silence","room"],[294,"silence","none"],[353,"original_home","none"],[369,"silence","none"]],
    "6": [[0,"original_prep","none"],[51,"original_home","none"],[82,"silence","fire"],[105,"original_prep","none"],[144,"silence","none"],[151,"original_home","none"],[193,"original_prep","none"],[259,"original_home","none"],[280,"silence","none"],[295,"melo_sparkling_pink_overture","none"],[318,"original_prep","none"],[380,"silence","room"],[419,"silence","none"],[423,"melo_sparkling_pink_overture","none"]],
    "7": [[0,"melo_sparkling_pink_overture","none"],[19,"silence","none"],[29,"original_prep","none"],[60,"silence","none"],[122,"original_title","none"],[156,"silence","none"],[171,"silence","fire"],[216,"silence","room"],[223,"silence","snowMorning"],[230,"silence","room"]],
    "8": [[0,"silence","room"],[32,"original_home","none"],[59,"silence","snowMorning"],[105,"original_prep","none"],[117,"silence","room"],[216,"original_home","none"],[231,"silence","room"],[248,"silence","none"],[306,"silence","room"],[322,"silence","snowMorning"]],
    "9": [[0,"silence","none"],[28,"silence","snowMorning"],[56,"silence","room"],[106,"silence","snowMorning"],[125,"original_prep","none"],[151,"silence","none"],[211,"senjou_no_shippuu","none"],[240,"silence","none"],[293,"original_battle","none"],[319,"silence","snowMorning"]],
    "10": [[0,"silence","none"],[20,"original_battle","none"],[57,"silence","snowMorning"],[81,"senjou_no_shippuu","none"],[165,"silence","none"],[195,"original_battle","none"],[212,"silence","snowMorning"],[275,"senjou_no_shippuu","none"],[290,"silence","none"]],
    "11": [[0,"silence","snowMorning"],[20,"silence","none"],[48,"silence","snowMorning"],[100,"original_battle","none"],[165,"silence","snowMorning"],[202,"senjou_no_shippuu","none"],[235,"silence","none"],[259,"silence","snowMorning"],[325,"silence","none"]],
    "12": [[0,"silence","snowMorning"],[35,"silence","none"],[62,"original_home","none"],[85,"silence","none"],[140,"silence","snowMorning"],[153,"original_home","none"],[172,"silence","snowMorning"],[205,"original_home","none"],[247,"silence","snowMorning"]],
    "13": [[0,"silence","room"],[11,"original_home","none"],[21,"silence","room"],[73,"original_home","none"],[107,"silence","snowMorning"]],
    "14": [[0,"original_home","none"],[31,"silence","room"],[44,"silence","none"],[74,"silence","room"],[80,"silence","none"],[97,"silence","room"],[114,"silence","none"],[146,"silence","room"],[158,"silence","none"],[190,"silence","room"],[206,"silence","snowMorning"]]
  }
};
// xmas-special-score:end
const xmasSpecialSilentCue = [0,'silence','none'];
function xmasSpecialCueAt(reading,episode,i) {
  if (!reading) return [0,xmasSpecialScore.cover,'none'];
  let cue=xmasSpecialSilentCue;
  for (const row of xmasSpecialScore.episodes[episode] || []) {
    if (row[0]>i) break;
    cue=row;
  }
  return cue;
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
    369:['audio/se-xmas-heartbeat-slow.mp3',-13]
  },
  6:{
    419:[null,-11]
  },
  7:{
    19:[null,-13], 60:[null,-13], 104:[xmasSpecialSe['拍手'],-14], 156:[null,-12],
    223:['audio/se-xmas-gust.mp3',-12]
  },
  8:{
    306:['audio/se-xmas-door-creak.mp3',-16], 320:['audio/se-xmas-gust.mp3',-13],
    322:['audio/se-xmas-steps-snow.mp3',-9], 336:['audio/se-xmas-gust.mp3',-11]
  },
  9:{
    0:['audio/nv-amb-boil.mp3',4], 12:['audio/se-xmas-knock-wood-2.mp3',-13],
    38:['audio/se-xmas-door-creak.mp3',-13], 81:['audio/se-xmas-steps-wood.mp3',-9],
    87:['audio/se-xmas-gust.mp3',-13], 112:['audio/se-xmas-gust.mp3',-10],
    159:['audio/se-raid-boom.mp3',-10], 164:['audio/se-xmas-glass-break.mp3',-18],
    175:['audio/se-xmas-glass-break.mp3',-12], 195:['audio/se-xmas-fall-heavy.mp3',-11],
    227:['audio/se-raid-boom.mp3',-13], 240:[null,-7], 262:['audio/se-xmas-gust.mp3',-14],
    279:['audio/se-xmas-fall-heavy.mp3',-14], 319:['audio/se-xmas-gust.mp3',-10]
  },
  10:{
    0:['audio/se-raid-boom.mp3',-9], 17:['audio/se-xmas-fall-heavy.mp3',-11],
    107:['audio/se-xmas-fall-heavy.mp3',-11], 166:['audio/se-raid-boom.mp3',-11],
    192:['audio/se-raid-boom.mp3',-10], 279:['audio/se-bt-punch.mp3',-10],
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
  const [,bgm,amb]=xmasSpecialCueAt(reading,episode,i);
  // App の通常BGMと同じ窓口で選ぶ（親子が別々に再生すると裏周回でイベント曲に戻る）。
  // 描画確定時に最新の希望を先に渡し、曲と曲の間には一瞬もイベント曲を入れない。
  React.useLayoutEffect(()=>{ onSpecialBgm?.(bgm); },[bgm,onSpecialBgm]);
  React.useLayoutEffect(()=>()=>{ onSpecialBgm?.(null); },[onSpecialBgm]);
  // 紙送りの連打で環境音を何層も開かない。離脱・非表示で予約と再生を両方片づける。
  useEffect(()=>{
    let timer=null;
    const sync=()=>{
      clearTimeout(timer);
      if (document.hidden || !amb || amb==='none') { void Audio_.nvAmbient('none'); return; }
      timer=setTimeout(()=>{ void Audio_.nvAmbient(amb); },250);
    };
    sync();
    document.addEventListener('visibilitychange',sync);
    return ()=>{ clearTimeout(timer); document.removeEventListener('visibilitychange',sync); void Audio_.nvAmbient('none'); };
  },[amb]);
  useEffect(()=>{
    if (!reading || document.hidden) return;
    const [file,db]=xmasSpecialFx[episode]?.[i] || [];
    const src=xmasSpecialSe[se] || file;
    if (!src) return;
    let wanted=true, voice=null;
    const stop=()=>{ wanted=false; voice?.stop(0); voice=null; };
    const hide=()=>{ if (document.hidden) stop(); };
    document.addEventListener('visibilitychange',hide);
    Audio_.fgPlaySeFile(src,{db,wanted:()=>wanted}).then(player=>{
      if (wanted) voice=player;
      else player?.stop(0);
    }).catch(()=>{});
    return ()=>{ document.removeEventListener('visibilitychange',hide); stop(); };
  },[reading,se,episode,i]);
}
