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
      /* 立ち絵の舞台。u は縦390の1px。人数では縮めず、画面の大きさだけで全員を同じ割合に変える。
         line は文の窓(3行ぶん)の上端。長い文で窓が伸びても、立ち絵は動かさない。 */
      .fl-stage{position:absolute;inset:0;container-type:size;pointer-events:none}
      .fl-stage>div{position:absolute;inset:0;
        --line:calc(max(env(safe-area-inset-bottom,0px),10px) + 128px);
        --u:min(100cqw/390,(100cqh - var(--line) - 40px)/345);
        --w:min(100cqw,var(--u)*600);
        --drop:max(0px,var(--u)*440 - (100cqh - var(--line) - 44px))}
      .fl-figure{position:absolute;height:calc(var(--h)*var(--u));
        left:calc(50cqw + (var(--x) - 50)*var(--w)/100 + var(--dx,0)*var(--u));
        bottom:calc(var(--line) + var(--y)*var(--u) - var(--sink,0px));
        transform:translate(calc(var(--cx)*-100%),calc(var(--foot)*100%))}
      .fl-figure[data-tall]{--sink:var(--drop)}
      .fl-figure[data-edge="left"]{left:calc(47*var(--u))}
      .fl-figure[data-edge="right"]{left:calc(100cqw - 47*var(--u))}
      .fl-figure[data-edge="left"]>img{transform:scaleX(-1)}
      .fl-figure>img{height:100%;width:auto;max-width:none;display:block}
      .fl-figure>img:not(:first-child){position:absolute}
      .fl-pet>img:not(:first-child){inset:0}
      .fl-guest-art{aspect-ratio:var(--ar)}
      .fl-guest-art img{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain;transform:none!important}
      .fl-figure[data-ground="floor"]::before{content:"";position:absolute;z-index:-1;left:12%;right:12%;bottom:calc(var(--foot)*100% - 6px);height:14px;background:radial-gradient(ellipse,#080d1770,transparent 70%)}
      .fl-figure[data-quiet]{filter:brightness(.7) saturate(.92)}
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
    happy:[52,83,85,214,215,216],
    excited:[3,11,13,21,26,30,39,49,56,81,90,100,102,109,113,228,236,242,245],
    wink:[20,50,110,162],
    surprise:[16,25,37,79,88,153,159,160,169,190],
    troubled:[34,35,45,47,62,65,67,69,75,97,126,129,130,131,133,134,136,138,141,142,143,149,150,151,152,154,155,161,163,168,171,172,179,185,188,189,193,198,203,238],
    crying:[192,199,209],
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
    happy:[161,162,201,202,212,250,251,253],
    excited:[184,192,195,198,199,208,268,272],
    wink:[210,238],
    surprise:[15,243,254,255],
    troubled:[12,17,25,144,146,175,178,179,225,232,233,234,236,242],
    crying:[0,4,5,18,21,28,31,32,34,150,151,153,207,209],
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
  [[12,16,"Iblis"]], // 5
  [[19,26,"Metalner"],[117,120,"Iblis"],[154,181,"Iblis"],[183,192,"Metalner,Iblis"],[238,240,"Golem"],[395,399,"Iblis"],[417,426,"Iblis"],[427,429,"Iblis,Metalner"]], // 6
  [[7,16,"Metalner"],[17,17,"Iblis,Metalner"],[18,24,"Metalner"],[29,36,"Suezo"],[41,42,"Suezo"],[60,60,"Suezo"],[62,69,"Illumine,Dreamy"],[105,148,"Illumine,Dreamy"],[166,167,"Iblis"],[194,215,"Iblis"],[245,250,"Iblis"]], // 7
  [[8,17,"Iblis"],[105,230,"Iblis"],[244,247,"Iblis"],[307,312,"Iblis"]], // 8
  [[77,81,"Iblis"],[82,94,"Iblis"],[96,105,"Iblis"],[140,147,"Iblis"],[180,184,"Dino"],[190,210,"Dino"],[282,294,"Dino"]], // 9
  [[4,23,"Dino"],[36,42,"Dino"],[43,45,"Illumine,Dino"],[46,48,"Metalner,Dino"],[49,50,"Orihime,Dino"],[51,53,"KenshiMocchi,Dino"],[79,80,"Ark"],[82,86,"Illumine,Dino"],[87,105,"KenshiMocchi,Dino"],[106,112,"Dino"],[113,117,"KenshiMocchi,Dino"],[118,122,"Dino"],[123,123,"Illumine,Dino"],[124,125,"Orihime,Dino"],[133,192,"Dino"],[196,203,"Golem,Dino"],[204,211,"Golem,Suezo"],[323,323,"Orihime"],[325,325,"KenshiMocchi"],[326,326,"Metalner,Illumine"]], // 10
  [[10,19,"Dino"],[35,38,"Dino,KenshiMocchi"],[39,39,"Illumine,Orihime"],[40,40,"Golem"],[52,57,"Illumine"],[58,64,"Metalner"],[65,65,"KenshiMocchi,Dino"],[66,72,"Golem"],[121,131,"Golem,Dino"],[132,144,"Suezo,Dino"],[145,148,"Suezo,Dino"],[149,154,"Dino"],[155,162,"Golem,Dino"],[163,177,"Dino"],[179,182,"Dino"],[183,185,"KenshiMocchi,Dino"],[191,198,"Dino"],[204,218,"Illumine,Dino"],[219,224,"Orihime,Dino"],[225,241,"Dino"],[250,252,"Illumine,Dino"],[253,258,"Orihime,Dino"],[259,279,"Dino"],[280,286,"Dino"],[287,288,"KenshiMocchi,Dino"],[289,290,"Illumine,Dino"],[291,302,"Dino"],[303,303,"KenshiMocchi"]], // 11
  [[62,73,"Ark,Ark,Ark"],[169,203,"Iblis"],[214,216,"Metalner"],[217,225,"Dino"],[234,236,"Golem"],[245,246,"Iblis"],[269,275,"Iblis"]], // 12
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
const xmasStandHakase = [540,.47,.088];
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
  12:{2:'+mua:crying',17:'-hakase',21:'-hakase',28:'-*',140:'+mua:crying',167:'-hakase',247:'+mua'},
};
// 抱く・肩に乗る。[最初,最後,抱く側,抱かれる側]。この間は、せりふが無くても抱く側を必ず一緒に出す。
const xmasHeld = {
  3:[[225,239,'mua','Iblis'],[246,255,'mua','Iblis']],
  4:[[197,201,'palm','rabbit'],[202,240,'golem','rabbit']],
  5:[[362,384,'mua','rabbit']], 6:[[51,83,'mua','rabbit']], 7:[[174,215,'mua','rabbit']],
  8:[[66,73,'mua','rabbit'],[104,104,'mua','rabbit'],[194,230,'mua','rabbit']],
  12:[[2,34,'mua','rabbit'],[140,275,'mua','rabbit']],
};
// 共通の立ち位置から外す所。理由の無い例外を足さない。[最初,最後,だれ,上書き]
const xmasSpots = {
  1:[[148,180,'rabbit',{x:98}]], // 物陰から耳と目だけ
  2:[[18,89,'rabbit',{x:94}]], // 植え込みの下
  3:[[70,199,'rabbit',{x:96}], // 雪だるまの陰
    [306,311,'rabbit',{x:74,y:-28}]], // 毛布で丸くなる(寝姿の絵が無いので低く置く)
  4:[[0,1,'rabbit',{x:74,y:-28}],[355,361,'rabbit',{x:74,y:-28}], // 毛布の中
    [156,245,'Golem',{x:50}], // 手と両肩に乗る場面。真ん中に立つ
    [229,240,'kiki',{x:50,dx:-130,y:366,back:1}], // 左の肩に座る(腰から下はゴーレムの後ろ)
    [225,241,'atsu',{x:40,y:128}]], // 肩の上から見下ろす相手
  6:[[163,192,'rabbit',{y:24}]], // 椅子の上
  8:[[0,1,'rabbit',{x:74,y:-28}],[125,136,'rabbit',{y:-28}],[246,247,'rabbit',{x:74,y:-28}],[308,308,'rabbit',{x:94}]],
  9:[[61,76,'rabbit',{x:50,y:92}]],14:[[158,189,'rabbit',{x:50,y:92}]], // 処置台の上
  11:[[262,263,'rabbit',{y:420}],[11,13,'rabbit',{y:40}],[45,48,'rabbit',{y:270}],[265,279,'rabbit',{y:270}]], // 飛ぶ
};
const xmasSpeakerId = {'みゅあ':'mua','あつ':'atsu','きき':'kiki','きゅうこ':'kyuko','ソラシド':'sorashido','ももすけ':'momosuke','えるびん':'erubin','ドラ':'dra','イッサ博士':'hakase'};
const xmasCalm = {all:{surprise:'normal',angry:'normal',wink:'normal'},mua:{happy:'excited',wink:'excited'},kiki:{excited:'happy'},momosuke:{excited:'happy'},kyuko:{excited:'happy'},erubin:{excited:'happy'},atsu:{excited:'normal',happy:'normal'}};
const xmasIn = (list,i,who) => list?.find(row=>row[0]<=i && i<=row[1] && (!who || row[2]===who));
function xmasMoodAt(n,i,id,held) {
  const moods=xmasSpecialExpressions[n] || {};
  const mood=Object.keys(moods).find(key=>moods[key].includes(i)) || 'normal';
  return held && id==='mua' && mood==='happy'?'excited':mood; // 抱いたまま両手は上げない
}
// 場面の頭から今の段落まで読み直して、その場にいる人を決める。前へ・つづきから・絵だけ でも同じになる。
function xmasPeopleAt(n,rows,i) {
  const start=Math.max(0,...(xmasPortraitSceneStarts[n] || []).filter(k=>k<=i));
  let people=[];
  const enter=(id,mood,k)=>{
    const held=xmasIn(xmasHeld[n],k,'mua');
    let me=people.find(p=>p.id===id);
    if (!me) {
      const rest=people.filter(p=>!(held && p.id==='mua'));
      if (people.length>=2) people.splice(people.indexOf(rest.reduce((a,b)=>a.at<=b.at?a:b)),1);
      me={id,lane:people.some(p=>p.lane===0)?1:0};
      people.push(me);
    }
    Object.assign(me,{mood,at:k});
    if (held && id==='mua' && me.lane===0) { const other=people.find(p=>p!==me); me.lane=1; if (other) other.lane=0; }
  };
  for (let k=start;k<=i;k++) {
    const held=xmasIn(xmasHeld[n],k,'mua');
    for (const op of xmasStagePlan[n]?.[k]?.split(' ') || []) {
      const [id,mood]=op.slice(1).split(':');
      if (op[0]==='+') enter(id,mood || 'normal',k);
      else people=people.filter(p=>id!=='*' && p.id!==id);
    }
    if (held && !people.some(p=>p.id==='mua' && p.lane===1)) enter('mua',people.find(p=>p.id==='mua')?.mood || 'normal',k);
    const gesture=xmasSpecialGestures[n]?.[k];
    const id=gesture?.[0] || xmasSpeakerId[rows[k][1]];
    if (id && !xmasOffscreenSpeaker[n]?.includes(k)) enter(id,gesture?.[1] || xmasMoodAt(n,k,id,held),k);
  }
  // せりふが終わって次の段落も過ぎたら、大きな身ぶりと驚いた顔をやめて落ち着いた姿にする(困り顔・泣き顔は残す)
  return people.map(p=>i-p.at>1?{...p,mood:xmasCalm[p.id]?.[p.mood] || xmasCalm.all[p.mood] || p.mood}:p);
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
  if (/研究所/.test(scene)) { const [file,at]=xmasLab(scene);return [file,at,(at.split(' ')[0])+' 80%',.8]; }
  if (/廊下/.test(scene)) return [room+'xmas_corridor_2f.jpg','50% 50%',undefined,.95];
  if (/食卓/.test(scene)) return [room+'xmas_dining.jpg','86% 50%','58% 80%',.85];
  if (/みゅあの部屋/.test(scene)) {
    const night=n===7 || n===9 || n===8 && i>=231;
    return [room+'xmas_guest_room.jpg','43% 50%','50% 80%',night?1.1:.85,night&&(n===7||n===8&&i<248?'room':'late')];
  }
  if (/大通り/.test(scene)) return [room+'monhero_plaza_evening.jpg','50% 50%',undefined,.8];
  if (/雪道/.test(scene)) return [room+'xmas_mountain_road.jpg','50% 50%','50% 60%',.95,n===8||n===12?'night':'dusk'];
  if (/中庭|軒下|建物脇|物置前|玄関前/.test(scene)) {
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
  const heldBy=held?.[2],heldWho=held?.[3];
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
  const lanes=heldBy==='mua'?[people.length>1?20:25,people.length>1?67:50]:xmasLanes[Math.min(2,big)];
  const pairX=heldBy==='mua'?lanes[1]:0;
  // うさぎしかいない場面だけ、真ん中を歩く
  const alone=!small || people.length || guests.length?false:xmasAloneScene(n,rows,i);
  const at=(o)=>({'--x':o.x,'--dx':o.dx||0,'--y':o.y,'--h':o.h,'--cx':o.cx??.5,'--foot':o.foot,zIndex:o.z});
  const carried={x:pairX+3,y:heldWho==='rabbit'?62:80,z:6};
  const rabbitAt=heldWho!=='rabbit'?{x:alone?50:xmasRabbitFit.x,y:xmasRabbitFit.y,...spot('rabbit')}:
    heldBy==='mua'?carried:heldBy==='palm'?{x:78,y:96}:{x:50,dx:141,y:266,tall:1};
  const [background,portrait,landscape,light,shade]=xmasBackdrop(n,i,scene);
  return <div className="fl-frame">
    {cg && !hide && <div className="fl-glow" style={{backgroundImage:'url('+xmasArt(cg)+')'}}/>}
    {cg?<img key={cg} src={xmasArt(cg)} alt="" style={{objectFit:'contain',height:hide?'100%':'84%',filter:n===7?'saturate(.58)':'none'}}/>:<>
      <img className="fl-story-bg" src={background} alt="" style={{'--portrait-frame':portrait,'--floor-frame':landscape,filter:(shade&&shade!=='dusk'?'url(#fl-'+shade+') ':'')+'brightness('+light+')'}}/>
      {xmasNightTone[shade]&&<svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true"><filter id={'fl-'+shade} colorInterpolationFilters="sRGB"><feColorMatrix values={xmasNightTone[shade]+' 0 0 0 1 0'}/></filter></svg>}
      {shade==='dusk'?<div className="fl-dusk"/>:shade==='night'&&<div className="fl-night"/>}
      {shade==='night'&&<div className="fl-stars"/>}
      <div className="fl-stage"><div>
        {guests.map((mon,k)=>{
          const fit=xmasGuestFit[mon.id],same=guests.slice(0,k).filter(g=>g.id===mon.id).length;
          const place={...fit,...(big===1&&heldBy==='mua'&&fit.big&&!fit.tall?{x:41,y:fit.y+70}:fit.tall&&heldBy==='mua'?{x:40}:heldBy==='mua'&&!fit.big?{x:pairX-28}:null),...spot(mon.id),...(heldWho===mon.id?carried:null)};
          return <div key={mon.id+same} className="fl-figure fl-guest-art" data-xmas-guest={mon.id} data-tall={fit.tall||undefined}
            data-ground={fit.big||heldWho===mon.id?undefined:'floor'}
            style={{...at({...place,x:place.x-same*21,h:fit.h*(1-same*.08),z:place.z||(fit.big?1:5)}),'--ar':fit.ar}}><DexMonsterArt mon={mon} alt={mon.name}/></div>;
        })}
        {/* 並べ替えると出てくる動きが始まり直すので、DOM の順は話者の表のまま固定し、手前は z で決める */}
        {Object.values(xmasSpeakerId).map(id=>{
          const p=people.find(x=>x.id===id);
          if (!p) return null;
          const name=id+(costume&&id!=='hakase'&&id!=='dra'?'_santa':'');
          const [h,cx,eye]=id==='hakase'?xmasStandHakase:id==='dra'?[xmasStandDra[0],.5,1]:xmasStandFit[name][p.mood];
          const own=spot(id);
          const src=id==='hakase'?'images/success/issa-hakase.png':id==='dra'?xmasSpecialDraArt(costume,p.mood):assistantFullBodyImageOf(name,p.mood);
          return <div key={id} className="fl-figure" data-person={id} data-quiet={speaker&&speaker!==id||undefined} data-tall={own?.back||undefined}
            data-edge={id==='hakase'?(p.lane?'right':'left'):undefined}
            style={{...at({x:lanes[p.lane],y:id==='dra'?xmasStandDra[1]:xmasStandEye[id],h,cx:id==='hakase'&&!p.lane?1-cx:cx,foot:1-eye,z:own?.back?0:speaker===id?4:p.at===Math.max(...people.map(x=>x.at))?3:2,...own}),clipPath:own?.back?'inset(0 0 50%)':undefined}}>
            <img src={src} alt=""/>
            {id==='mua'&&wrist&&<img src={xmasArt('bracelet')} alt="" style={xmasSpecialBraceletStyle(costume,p.mood)}/>}
          </div>;
        })}
        {rabbit && (small?
          <div className="fl-figure fl-pet" data-tall={rabbitAt.tall} data-ground={heldWho==='rabbit'?undefined:'floor'} style={at({h:xmasRabbitFit.h,foot:xmasRabbitFit.foot,z:6,...rabbitAt})}>
            <img key={form} src={xmasArt(form)} alt=""/>
            {face && <XmasSpecialRabbitFace face={face}/>}
          </div>:
          <div className="fl-figure" data-quiet={speaker&&!who.includes('心の声')||undefined}
            style={at({...xmasGrownFit,x:people.length||guests.length?xmasGrownFit.x:50,foot:1-xmasGrownFit.eye,z:3,...spot('grown')})}>
            <img key={form} src={xmasArt(form)} alt=""/>
          </div>)}
      </div></div>
    </>}
  </div>;
}
function xmasAloneScene(n,rows,i) {
  const starts=xmasPortraitSceneStarts[n] || [],start=Math.max(0,...starts.filter(k=>k<=i)),next=starts.find(k=>k>i) ?? rows.length;
  if (xmasGuestSpans[n]?.some(([a,b])=>a<next && b>=start)) return false;
  for (let k=start;k<next;k++) if (xmasSpeakerId[rows[k][1]] || xmasStagePlan[n]?.[k]?.includes('+')) return false;
  return true;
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
