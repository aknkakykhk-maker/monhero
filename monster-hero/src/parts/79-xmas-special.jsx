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
const XmasSpecial = ({onClose}) => {
  const [book,setBook] = useState(null);
  const [progress,setProgress] = useState(xmasRestore);
  const [reading,setReading] = useState(false);
  const [error,setError] = useState('');
  const [unsaved,setUnsaved] = useState(false);
  const [hide,setHide] = useState(false);
  const [index,setIndex] = useState(false);
  const latestWrite = useRef(null);
  useEffect(()=>{
    const controller = new AbortController();
    const script = fetch('data/xmas-special-2026.json',{signal:controller.signal}).then(r=>r.json());
    Promise.all([script,xmasReadBookmark()]).then(([data,saved])=>{
      if (data.length!==14 || !data.every(x=>Array.isArray(x[1]) && x[1].length)) throw Error();
      if (controller.signal.aborted) return;
      setProgress(saved);
      setBook(data);
    }).catch(()=>{if (!controller.signal.aborted) setError('読み込めませんでした。イベントから開き直してください。');});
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
  const [body,who,scene,music,se] = rows?.[i] || [];
  const cg = xmasCuts[n]?.find(([a,b])=>i>=a && i<=b)?.[2];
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
  useXmasSpecialSound(reading,music,scene,se,chapter,i);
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
      .fl-glow{position:absolute;inset:-20px;z-index:-1;background:center/cover;filter:blur(18px) brightness(.52)}
      @keyframes flIn{from{opacity:.25;transform:translateY(4px)}}
      @media(prefers-reduced-motion:no-preference){.fl-paper,.fl-frame>img{animation:flIn .2s ease-out}}
      .mh-flower header{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;position:relative;z-index:2}
      .fl-cover{display:flex;align-items:center;justify-content:center;flex:1;min-height:0;gap:clamp(14px,5vh,44px);flex-direction:column}
      .fl-cover>img{flex-shrink:1;max-width:none;width:calc(100% + 20px);filter:drop-shadow(0 5px 9px #090b1d);object-fit:contain;min-height:0;max-height:52vh}
      .fl-choices{display:grid;gap:10px;width:min(90%,340px);flex-shrink:0;text-align:center}
      .fl-frame{position:absolute;inset:0;overflow:hidden;z-index:-1}
      .fl-frame>img{width:100%;height:100%;object-fit:cover}
      .fl-actor{position:absolute;bottom:17%;height:67%;aspect-ratio:2/3;left:48%;transform:translateX(-50%)}
      .fl-actor>img,.fl-pet img{position:absolute;width:100%;height:100%;object-fit:contain}
      .fl-pet{position:absolute;width:min(60vw,42vh);aspect-ratio:1;bottom:21%;right:-3%}
      .mh-flower .fl-page{flex:1;min-height:0;display:flex;align-items:end;justify-content:center;padding:0;background:none;border:0;box-shadow:none;transform:none}
      .fl-paper{width:min(100%,740px);background:linear-gradient(110deg,#101c38f7,#172f52ef);border:2px solid var(--ink,#94aed1);box-shadow:0 4px 10px #03061c88;border-radius:16px;padding:14px 18px;text-align:left;font-size:clamp(15px,4.2vw,18px);line-height:1.65;min-height:128px;text-shadow:0 1px 2px #000}
      .fl-paper b{display:table;color:#10162a;background:var(--ink);padding:2px 14px;border-radius:16px;font-size:13px;margin:-28px 0 9px;box-shadow:0 2px 4px #131d38}
      .fl-paper small{float:right;color:#ffdf9a}
      @media(orientation:landscape){
        .fl-cover{flex-direction:row;gap:14px}.fl-cover>img{width:63%;max-height:100%}.fl-choices{width:32%;gap:6px}
        .fl-pet{right:18%;bottom:23%;width:52vh}.fl-actor{height:80%;left:40%;bottom:14%}
        .fl-paper{min-height:84px;padding:12px 16px;font-size:16px;line-height:1.5}
      }
    `}</style>
    {unsaved && <div role="alert">この端末にしおりを保存できません</div>}
    {!hide && <header>
      <button onClick={()=>reading ? setReading(false) : index ? setIndex(false) : onClose()}>← {reading||index?'表紙':'イベント'}へ</button>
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
        <XmasIllustration {...{n,i,scene,who,body,cg,hide}}/>
        <button className="fl-page" aria-label={hide?'文章に戻る':'次へ'} onClick={()=>hide?setHide(false):move(1)}>
          {!hide && <span className="fl-paper" key={i} style={{'--ink':who.includes('心の声')?'#ade5ff':who==='みゅあ'?'#ffbdd7':who?'#fdd78a':'#97b6d6'}}>
            <small>{i===rows.length-1?'表紙へ':'▼'}</small>
            {who && <b>{who.replace('*','')}</b>}{body}
          </span>}
        </button>
      </>}
  </div>;
};
function XmasIllustration({n,i,scene,who,body,cg,hide}) {
  const costume=(n===6 && i>=18)||n===7;
  const cast={'みゅあ':'mua','あつ':'atsu','きき':'kiki','きゅうこ':'kyuko','ソラシド':'sorashido','ももすけ':'momosuke','えるびん':'erubin','ドラ':'dra'};
  const id=cast[who];
  const actor=who==='イッサ博士'?'success/issa-hakase.png':id==='dra'?'assistant/'+(costume?'santa/':'')+'dra_normal.webp':
    id?'assistant/fullbody/'+id+(costume?'_santa':'')+'.webp':null;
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
  const face=/眠っ|眠り|目を閉じ|目を瞑/.test(body)?'sleep':
    /苦し|力が抜け|動けな|寂し|息が荒/.test(body)?'weak':
    /怖|怯え|驚い|不安|身を隠|震え/.test(body)?'worry':
    /嬉し|喜ん|楽しい|跳ね|だいすき/.test(body)?'joy':'';
  const rabbit=who.includes('心の声')||/うさぎ|みゅアーク/.test(body)||
    (n===1?(i<11||i>=150):n===9?(i<77||i>=151&&i<211):n===13?i>=73:n!==10||i>210);
  return <div className="fl-frame">
    {cg && !hide && <div className="fl-glow" style={{backgroundImage:'url('+xmasArt(cg)+')'}}/>}
    {cg?<img key={cg} src={xmasArt(cg)} alt="" style={{objectFit:'contain',height:hide?'100%':'84%',filter:n===7?'saturate(.58)':'none'}}/>:<>
      <img src={background} alt="" style={{objectPosition,filter:'brightness(.77)'}}/>
      {actor && <div className="fl-actor" style={{left:rabbit?'34%':'50%'}}>
        <img src={'images/'+actor} alt=""/>
        {bracelet&&<img src={xmasArt('bracelet')} alt="" style={costume?{width:'10%',height:'auto',left:'65%',top:'48%',transform:'rotate(-32deg)'}:{width:'9%',height:'auto',left:'69%',top:'48%',transform:'rotate(-32deg)'}}/>}
      </div>}
      {rabbit && <div className={small?'fl-pet':'fl-actor'} style={actor?{left:'72%',transform:'translateX(-50%)'}:{left:'50%',transform:'translateX(-50%)'}}>
        <img key={form} src={xmasArt(form)} alt=""/>
        {small && face && <img src={xmasArt(face)} alt=""/>}
      </div>}
    </>}
  </div>;
}
// 音は事件簿と同じ作り(2026-12-19 社長「ストーリーのBGMもっと事件簿みたいに工夫して」)。
//   曲は台本の「曲」の欄に書いてある場面だけ流す(空の段落・「停止」「終了」では止める)。曲の無い所は、場所の欄から選んだ環境音で見せる。
//   環境音は事件簿の録音(Audio_.nvAmbient・14-audio.jsx の NV_AMB_LAYERS)を使い回す。新しい音は作らない
const XMAS_SPECIAL_BGM = [
  [/停止|終了/, null], [/最終決戦/, 'melo_battle_5'], [/戦闘|バトル/, 'original_battle'], [/緊迫/, 'original_pro_battle_02'],
  [/ダンス/, 'melo_winter_fall'], [/演奏会/, 'melo_kiss_mystery'], [/パーティー|クリスマス/, 'melo_dear_santa'],
  [/日常|明るく穏やか/, 'ichika_home'], [/ピアノ|幻想|静か|穏やか/, 'melo_erfolg_piano'],
];
const xmasSpecialBgmOf = (music) => { if (!music) return null; const hit = XMAS_SPECIAL_BGM.find(([re]) => re.test(music)); return hit ? hit[1] : 'melo_dear_santa'; };
// 場所 → 環境音(上から順に当てる)。意識世界と過去の記憶は音を置かない(曲と静けさで見せる)
const XMAS_SPECIAL_AMB = [
  [/意識世界|過去の記憶/, 'none'],
  [/戦線/, 'blizzard'],
  [/研究所.*(屋外|の外)|研究所／深夜/, 'wind'],
  [/(部屋|処置室).*(深夜|夜)|みゅあの部屋／深夜/, 'roomNight'],
  [/廊下|玄関$|玄関／|入口/, 'corridor'],
  [/実験室|処置室|モンスターたちの部屋|みゅあの部屋/, 'room'],
  [/物置/, 'attic'],
  [/食卓/, 'kitchen'],
  [/ロビー|談話/, 'hearth'],
  [/大通り/, 'snowMorning'],
  [/中庭|玄関前|軒下|建物脇|雪道/, 'snowCalm'],
];
const xmasSpecialAmbOf = (scene) => { const hit = XMAS_SPECIAL_AMB.find(([re]) => re.test(String(scene || ''))); return hit ? hit[1] : 'none'; };
function useXmasSpecialSound(reading,music,scene,se,chapter,i) {
  const original=useRef(null);
  useEffect(()=>{
    original.current=Audio_.currentBgmKey();
    return ()=>{if(original.current) Audio_.playBGM(original.current);else Audio_.stopBGM();};
  },[]);
  const bgm = reading ? xmasSpecialBgmOf(music) : 'melo_dear_santa';
  useEffect(()=>{
    if (bgm) Audio_.playBGM(bgm); else Audio_.stopBGM();
  },[bgm]);
  // 場所の環境音。表紙では鳴らさない。画面を隠したとき・閉じたときは止める
  const amb = reading ? xmasSpecialAmbOf(scene) : 'none';
  useEffect(()=>{
    if (typeof Audio_.nvAmbient !== 'function') return undefined;
    const set = () => { void Audio_.nvAmbient(document.hidden ? 'none' : amb); };
    set();
    document.addEventListener('visibilitychange', set);
    return ()=>{ document.removeEventListener('visibilitychange', set); };
  },[amb]);
  useEffect(()=>()=>{ if (typeof Audio_.nvAmbient === 'function') void Audio_.nvAmbient('none'); },[]);
  useEffect(()=>{
    const src = reading && xmasSpecialSe[se];
    if (!src) return;
    let wanted=true, voice=null;
    Audio_.fgPlaySeFile(src,{wanted:()=>wanted}).then(player=>{
      if (wanted) voice=player;
      else player?.stop(0);
    }).catch(()=>{});
    return ()=>{wanted=false;voice?.stop(.05);};
  },[reading,se,chapter,i]);
}
