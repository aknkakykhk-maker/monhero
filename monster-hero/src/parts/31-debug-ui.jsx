// ==================== デバッグ画面の共通部品 ====================
// デバッグ画面は「必要になったら1つずつ足す」で増えてきたため、画面ごとに頭の作りが
// ばらばらになっていた(2026-09-17・ユーザー指摘「デバッグモード自体がほんとに適当に
// 追加してったその場しのぎの作りになってる」)。
//
// とくに困るのが**「この画面はセーブを書き換えるのか」の伝わり方が画面ごとに違う**こと。
// 赤帯(mh-debug-banner)を出すものもあれば、見出しの下に8pxの小さい字で書くだけのものもあり、
// 何も書いていないものもあった。押す前に分からないのは危ない。
//
// そこで、どのデバッグ画面も同じ頭を持つようにする。
//
//   ← 戻る ／ 画面の名前 ／ 「保存しません」か「保存します」のバッジ
//
// saves=true のときだけ赤くなる。バッジは必ず同じ位置に出るので、
// 「書いていない＝たぶん大丈夫」という読み取りが起きない。

// デバッグ画面の頭。すべてのデバッグ画面がこれを使う。
//   title … 画面の名前(日本語)
//   note  … 補足(省略可。本番と同じ部品を使っていることなど)
//   saves … セーブデータを書き換える画面なら true
//   onBack… 戻るときにすること(画面は自分の戻り先を知らない)
const DebugScreenHead = ({ title, note = '', saves = false, onBack, backLabel = 'デバッグ設定へ戻る', right = null }) => (
  <header className="mb-2 flex shrink-0 items-center gap-2">
    <button aria-label={backLabel} onClick={onBack} className="p-3 text-slate-400 active:scale-90"><ArrowLeft size={20}/></button>
    <div className="min-w-0">
      <h2 className="truncate text-sm font-black text-white">{title}</h2>
      {note && <small className="block text-[9px] font-bold leading-snug text-slate-400 [overflow-wrap:anywhere]">{note}</small>}
    </div>
    <span data-debug-saves={saves ? 'yes' : 'no'}
      className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[9px] font-black ${saves ? 'bg-rose-700 text-white' : 'border border-white/15 bg-slate-900 text-slate-300'}`}>
      {saves ? '保存します' : '保存しません'}
    </span>
    {right}
  </header>
);

// デバッグメニューの1行。入口はすべてこの形にそろえる。
// **メニューには入口だけを置き、道具そのものを埋めない**のが決めごと。
// 以前はデバッグ戦の「難易度9個 → 敵10個 → 勇者モン → 開始」がメニューの中に直接あり、
// 次の欄へ行くのに1500pxスクロールする必要があった。
//   tone … 'go'(画面へ移る) / 'play'(その場で再生する) / 'save'(セーブを書き換える)
const DEBUG_ROW_TONE = {
  go:   'border-cyan-400/50 bg-cyan-950/40 text-cyan-50',
  play: 'border-pink-400/50 bg-pink-950/40 text-pink-50',
  save: 'border-rose-400/60 bg-rose-950/50 text-rose-50',
};
const DebugMenuRow = ({ icon = '', label, desc = '', tone = 'go', onClick, ...rest }) => (
  <button type="button" onClick={onClick} {...rest}
    className={`w-full min-h-[56px] rounded-2xl border-2 px-3 py-2 text-left font-black active:scale-95 ${DEBUG_ROW_TONE[tone] || DEBUG_ROW_TONE.go}`}>
    <span className="flex items-center gap-2">
      {icon && <span className="shrink-0 text-[15px]">{icon}</span>}
      <span className="min-w-0 flex-1 text-[12px] leading-tight">{label}</span>
      {tone === 'save' && <span className="shrink-0 rounded-full bg-rose-600 px-1.5 py-0.5 text-[8px] text-white">保存</span>}
    </span>
    {desc && <small className="mt-0.5 block text-[9px] font-bold leading-relaxed opacity-75">{desc}</small>}
  </button>
);

// デバッグメニューのまとまり(2026-10-27 社長「デバッグモードがまたごちゃついてきてるから、使いやすく見やすく整備して」)。
// 見出しを押すと開く。開いているまとまりは、この端末だけに覚える(デバッグ専用の新しいキー。ほかの保存には触らない)。
//   id   … 覚えるときの名前(data-debug-group にも出す)
//   open … true ならいつも開いた状態で始める(「よく使う」用)
const DEBUG_MENU_OPEN_KEY = 'mh_debug_menu_open_v1';
const debugMenuOpenRead = () => { try { const v = JSON.parse(localStorage.getItem(DEBUG_MENU_OPEN_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch (e) { return []; } };
const debugMenuOpenWrite = (id, open) => {
  try { const set = new Set(debugMenuOpenRead()); if (open) set.add(id); else set.delete(id); localStorage.setItem(DEBUG_MENU_OPEN_KEY, JSON.stringify([...set].slice(-40))); } catch (e) {}
};
const DebugAudioLog = () => {
  const [log, setLog] = useState(() => Audio_.readOutletLog());
  const now = Audio_.outletSnap(), ua = String((typeof navigator !== 'undefined' && navigator.userAgent) || '');
  const version = (/Version\/([\d.]+)/.exec(ua) || /OS ([\d_]+)/.exec(ua) || ['', '?'])[1].replace(/_/g, '.');
  const when = (at) => new Date(at).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <div data-debug-audio-log className="rounded-xl border border-white/10 bg-slate-950/70 p-2.5 text-left">
      <b className="block text-[12px] font-black text-white">音の記録</b>
      <p className="mt-1 text-[10px] font-bold leading-snug text-slate-300">いま 曲 {now.bgm}・効果音 {now.se}<br />ブラウザの版 {version}・{typeof BUILD_DATE !== 'undefined' ? BUILD_DATE : ''}</p>
      {log.length === 0 ? <p className="mt-1 text-[10px] font-bold text-slate-400">出口が動かなかった記録は、ありません。</p>
        : <ul className="mt-1 space-y-1">{log.slice().reverse().map((x, i) => <li key={i} data-debug-audio-log-row className="border-t border-white/10 pt-1 text-[10px] font-bold leading-snug text-slate-300">
          <span className="text-amber-200">{when(x.at)} {x.which === 'se' ? '効果音' : '曲'}</span> 開いて{x.up}秒・{x.tries}回目・{x.app ? 'アプリ' : 'ブラウザ'}<br />前 {x.before?.[x.which] || '?'} → 後 {x.after?.[x.which] || '?'}</li>)}</ul>}
      <button type="button" onClick={() => setLog(Audio_.readOutletLog())} className="mt-2 min-h-[44px] w-full rounded-xl bg-slate-700 text-[11px] font-black text-white">読み直す</button>
    </div>
  );
};

// ページと検索の履歴は設定を閉じるまで。別画面に移っても戻り先を保つ。
const DebugNavigation = React.createContext(null);
const DEBUG_PAGES = {
  "quest": "ビートクエスト",
  "rhythm": "モンヒロビート",
  "story": "お話を見る",
  "battle": "バトル",
  "home": "助手・モンスター",
  "device": "音・端末とデータ",
  "trials": "試作の入り切り",
  "reset": "データを最初からにする",
  "old": "昔の試作",
  "active": "いま入の試作"
};
const DEBUG_RHYTHM_TOOLS = [
  ['settings','座標校正'],
  ['settings','性能計測'],
  ['settings','演奏中の表示「刃」'],
  ['settings','演奏の光・サビ・曲の終わり'],
  ['settings','ノーツの描き方'],
  ['settings','スライドの帯の描き方'],
  ['settings','床と空中の見た目（設定）','床と空中の見た目'],
  ['settings','叩いたときの光の粒'],
  ['settings','入力の記録'],
  ['settings','最後の演奏の記録をコピー','入力の記録'],
  ['settings','判定の文字の大きさの変わり方'],
  ['settings','叩いたときの光の描き方'],
  ['settings','動く物を1枚の板へ描く'],
  ['settings','演奏前の準備'],
  ['settings','ホールドの離しの遅れの戻し方'],
  ['settings','ライブ背景の描き方'],
  ['settings','モンスターノーツのマスモン設定'],
  ['settings','保存中の設定'],
  ['play','全解放の曲選びを開く'],
  ['play','縦画面の空中の高さの差'],
  ['play','空中の受け付けを構えに合わせる'],
  ['play','SKY TAP の見た目'],
  ['play','空中のレーンの見せ方'],
  ['play','HELL の見やすさ'],
  ['play','空中を叩いたときの手ごたえ'],
  ['play','空中のタップと上フリックの見分け'],
  ['play','地上の判定の文字の置き場所'],
  ['play','HELL のお話と説明'],
  ['play','新しいホームを見る'],
  ['play','ビートダンジョン'],
  ['play','試作曲'],
  ['play','SINGULARITY を試す','HELL のお話と説明'],
  ['play','HELL を試す','HELL のお話と説明'],
  ['play','ビートダンジョンのお話を見る','ビートダンジョン'],
  ['settings','記録をクリア','性能計測'],
  ['settings','装飾を全部元に戻す','性能計測'],
  ['settings','いまの記録を見る','性能計測'],
  ['settings','装飾を切って切り分ける','性能計測'],
  ['chart','譜面制作'],
  ['play','オプション'],
];
const DEBUG_PLATE = 'min-h-[44px] rounded-xl border border-cyan-400/50 bg-cyan-950 px-3 py-2 text-sm font-black text-cyan-50 shadow-[0_3px_0_#0f172a] active:translate-y-0.5';
const DebugMenuGroup = ({id, title, children}) => <div data-debug-group={id} aria-label={title?.replace(/^\S+ /,'')} style={{display:'contents'}}>{children}</div>;

function DebugTool({page, name, children, reset, order, aliases='', hint, impact}) {
  const nav = React.useContext(DebugNavigation);
  const [expanded,setExpanded] = useState(()=>!!hint && debugMenuOpenRead().includes(name));
  const visible = nav.page === page && !nav.query;
  return <div data-tool={name} data-location={page} data-aliases={aliases} hidden={!visible} style={{order}}>
    {hint ? <div className="rounded-xl bg-slate-900 p-2">
      <div className="flex items-center gap-2">
        <button aria-expanded={expanded} className="flex-1 text-left font-bold" onClick={()=>{debugMenuOpenWrite(name,!expanded);setExpanded(!expanded);}}>{name} {expanded?'▴':'▾'}</button>
        {React.cloneElement(children, {
          'aria-label':name,
          className:'rounded-xl px-4 font-black '+(children.props['aria-pressed']?'bg-lime-400 text-slate-950':'bg-slate-700 text-white'),
        }, children.props['aria-pressed']?'入':'切')}
      </div>
      {expanded && <p className="text-slate-300">{hint}</p>}
    </div> : reset ? <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 p-2">
      <strong>{reset}</strong>
      {React.cloneElement(children, {className:DEBUG_PLATE+' shrink-0 border-rose-400 bg-rose-950', onClick:()=>nav.ask({reset, impact, run:children.props.onClick})}, '最初からにする')}
    </div> : children}
  </div>;
}

function debugRhythmLinks() {
  return [
    ...DEBUG_RHYTHM_TOOLS,
    ...(!rhythmDungeonV2Released() ? [['play','ダンジョンの違う遊びを見る','ビートダンジョン']] : []),
    ...(!RHYTHM_DUNGEON_CODEX_RELEASE ? [['play','ダンジョンのハクスラの追加を見る','ビートダンジョン']] : []),
    ...(!rhythmDungeonShortOn(Date.now()) ? [['play','ダンジョンの新しい階の数を見る','ビートダンジョン']] : []),
    ...RHYTHM_PROTO_SONGS.map(song=>['play',[song.displayName,song.subtitle,song.songId].filter(Boolean).join(' '),song.songId]),
  ];
}

function DebugMenuSearch({rootRef}) {
  const nav = React.useContext(DebugNavigation);
  const [matches,setMatches] = useState([]);
  React.useEffect(()=>{
    const q = nav.query.trim().normalize('NFKC').replace(/モンビー/g,'モンヒロビート').toLowerCase();
    if (!q) { setMatches([]); return; }
    const rows = Array.from(rootRef.current.querySelectorAll('[data-tool]'), el=>el.dataset);
    setMatches(rows.filter(({tool,location,aliases})=>{
      const synonyms = {reset:'初期化 リセット 消す 最初から',quest:'ビークエ',rhythm:'モンビー'};
      return [tool,DEBUG_PAGES[location],synonyms[location],aliases].join(' ').normalize('NFKC').toLowerCase().includes(q);
    }));
  },[nav.query,rootRef]);
  return <>
    <div className="flex shrink-0 items-center rounded-xl border border-white/20 bg-slate-900 px-3">
      <input type="search" aria-label="道具を探す" data-debug-menu-search className="min-h-[44px] min-w-0 flex-1 bg-transparent text-base text-white" placeholder="名前で探す（初期化・染色など）" value={nav.query} onChange={e=>nav.search(e.target.value)}/>
      {nav.query && <button data-debug-menu-search-clear className="min-h-[44px] min-w-[44px]" onClick={()=>nav.search('')}>消す</button>}
    </div>
    {nav.query && <div className="min-h-0 overflow-y-auto mh-scroll">
      <p data-debug-menu-search-hits className="py-2">{matches.length}件</p>
      {matches.map(({tool,location})=><button data-result={tool} key={tool} className="block min-h-[52px] w-full border-b border-white/15 px-2 text-left font-bold" onClick={()=>nav.go(location,tool)}>
        {tool}<small className="block text-cyan-300">{DEBUG_PAGES[location]}</small>
      </button>)}
    </div>}
  </>;
}

function DebugHub({historyRef,onBack,children,searchBox,onTrial,onQuest,onRhythm,battleTrials}) {
  const [,refresh] = useState(0);
  const [confirm,setConfirm] = useState(null);
  const rootRef = useRef(null);
  const stack = historyRef.current;
  const current = stack[stack.length-1];
  const {page,query,target} = current;
  const update = ()=>refresh(n=>n+1);
  const search = value=>{current.query=value; update();};
  const go = (next,tool='')=>{
    const link = debugRhythmLinks().find(([,name])=>name===tool);
    if (link) return onRhythm(link[0],link[2]||link[1]);
    stack.push({page:next,query:'',target:tool});
    update();
  };
  const back = ()=>{
    if (confirm) return setConfirm(null);
    if (query) return search('');
    if (stack.length===1) return onBack();
    stack.pop(); update();
  };
  React.useLayoutEffect(()=>{
    const root=rootRef.current;
    if (!root || query) return;
    root.scrollTop=0;
    const row=Array.from(root.querySelectorAll('[data-tool]')).find(el=>el.dataset.tool===target);
    if (!row) return;
    row.dataset.found='';
    root.scrollTop=row.getBoundingClientRect().top-root.getBoundingClientRect().top-8;
    return ()=>{delete row.dataset.found;};
  },[page,query,target,rootRef]);
  const extras = [...debugOtherTrials().filter(debugTrialRead), ...battleTrials.filter(t=>t.enabled)];
  const active = [...DEBUG_TRIALS.filter(debugTrialRead), ...extras];
  const toggle = (trial,on)=>{
    if (trial.disable) return trial.disable();
    debugTrialWrite(trial,on);
    if (!trial.extra) debugTrialsMarkSeen(trial.id);
    onTrial(trial);
    update();
  };
  const nav = {page,query,go,search,toggle,extras,onQuest,ask:setConfirm};
  return <DebugNavigation.Provider value={nav}>
    <ViewCss>{`
      .mh-debug-hub {padding:var(--mh-sa-top,0px) max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));font-size:14px}
      .mh-debug-hub [hidden]{display:none!important}
      .mh-debug-hub :is(small,p,b,span,button,label,select,summary){font-size:max(13px,1em)}
      .mh-debug-hub button{min-height:44px;min-width:44px}
      .mh-debug-hub .mh-debug-grid button{font-size:16px;line-height:1.35;padding:4px}
      .mh-debug-hub [data-tool]>button{width:100%}
      .mh-debug-hub [data-tool]:not([hidden]){flex-shrink:0}
      .mh-debug-hub [data-tool][data-found]{outline:2px solid #67e8f9;outline-offset:-2px;border-radius:12px}
      .mh-debug-grid {grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr}
      @media (orientation:landscape) and (max-height:480px){.mh-debug-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
    `}</ViewCss>
    <div className="mh-debug-hub flex min-h-0 flex-1 flex-col gap-2 bg-slate-950 text-white">
      <header className="flex shrink-0 items-center gap-2">
        <button aria-label="戻る" className="flex items-center justify-center rounded-xl bg-slate-800 p-3" onClick={back}><ArrowLeft size={20}/></button>
        <h2 className="font-black">{DEBUG_PAGES[page]||'DEBUG MENU'}</h2>
        {!page && <small className="ml-auto text-slate-300">用途ごとに畳んであります</small>}
      </header>
      {confirm ? <section role="dialog" aria-modal="true" className="overflow-auto rounded-2xl border border-rose-400 bg-slate-900 p-4">
        <h3 className="text-base font-black">{confirm.reset}</h3>
        <p className="my-3">{confirm.impact || 'この案内の既読・表示済みの印だけを消します。モンスターやダイヤなどのセーブデータは消えません。'}</p>
        <div className="grid grid-cols-2 gap-2">
          <button className={DEBUG_PLATE} onClick={back}>やめる</button>
          <button className={DEBUG_PLATE+' border-rose-400 bg-rose-950'} onClick={()=>{back();confirm.run();}}>最初からにする</button>
        </div>
      </section> : <>
        {searchBox}
        {!query && !page && <>
          <nav className="mh-debug-grid grid min-h-0 flex-1 gap-2">
            {Object.keys(DEBUG_PAGES).slice(0,8).map(id=><button key={id} data-category={id} className={DEBUG_PLATE} style={id==='reset'?{background:'#4c0519',borderColor:'#fb7185'}:id==='quest'?{background:'#155e75',borderColor:'#67e8f9'}:undefined} onClick={()=>go(id)}>{DEBUG_PAGES[id]}</button>)}
          </nav>
          <button className="shrink-0 rounded-xl bg-slate-800 font-bold text-lime-200" data-active-trials onClick={()=>go('active')}>いま入: {active.length}つ　›</button>
        </>}
        <div ref={rootRef} hidden={!page||!!query} className="mh-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-2">
          {page==='active' && <button style={{order:2}} className={DEBUG_PLATE} disabled={!active.length} onClick={()=>active.forEach(t=>toggle(t,false))}>{active.length?'全部切にする':'入の試作はありません'}</button>}
          {children}
          {debugRhythmLinks().map(([tab,name,destination])=><DebugTool key={name} page="rhythm" name={name} aliases={name==='HELL のお話と説明'?'説明だけ見る お話を見る':name==='新しいホームを見る'?'ホームの試作':''}>
            <button className={DEBUG_PLATE+' text-left'} onClick={()=>onRhythm(tab,destination||name)}>{name}</button>
          </DebugTool>)}
          {page==='trials' && <button className={DEBUG_PLATE} onClick={()=>go('old')}>昔の試作　›</button>}
        </div>
      </>}
    </div>
  </DebugNavigation.Provider>;
}

// ビートクエストの技ランクの試し打ち(r1218-003)。デバッグ画面の中だけ。
const BEAT_QUEST_TRIAL_RANKS = Object.freeze([
  Object.freeze({ label:'地上・交互押し', counts:[1,1,2,1,2,1,2,2,1,2,1,2,2,1,2,2,1] }),
  Object.freeze({ label:'地上・フリック', counts:[1,2,2,1,2,2,2,3,1,2,2,1,2,2,2,2,1] }),
  Object.freeze({ label:'空中・緩い加速', counts:[2,2,3,2,2,2,3,2,2,3,2,2,3,2,2,2,1] }),
  Object.freeze({ label:'停止・急加速', counts:[2,3,3,2,3,3,2,3,2,3,3,3,2,3,3,3,1] }),
  Object.freeze({ label:'逆走・急加速', counts:[3,3,4,3,3,4,3,3,4,3,4,3,4,3,3,4,1] }),
]);
const beatQuestTrialRankTotal = row => row.counts.reduce((sum, count) => sum + count, 0);
// 試し打ちの曲を広げる(社長 12/18「譜面の広げもやっていいよ」「25じゃなくてもっと増やしたい」・#10177 の引き取り)。
//   ビートクエストの曲の表(BEAT_QUEST_SONG_GRID・25曲)に、拍を確かめた23曲を足して48曲。足す曲は比べる区間(5小節)の頭と曲の終わりを持つ。
//   ぽっけの点検(tools/mode/beat-quest-rank-trial-expansion-probe.js・48曲 × 5ランク)と同じ作り方。完全新作の譜面ではなく、同じ5つの並びを各曲の拍に合わせる
//   選べるのは、今の購入・解放の条件で遊べる曲だけ(買っていない有料の曲は出さない)。曲の表・公開譜面・保存・送信は変えない
const BEAT_QUEST_TRIAL_EXTRA_GRID = Object.freeze({
  black_shout: Object.freeze({ bpm: 185.07, zeroMs: 2285.8, startMs: 74906.97, endMs: 109188 }),
  brand_new_sky: Object.freeze({ bpm: 146.143, zeroMs: 438.1, startMs: 138385.18, endMs: 150024 }),
  close_to_your_heart: Object.freeze({ bpm: 129.967, zeroMs: 570.5, startMs: 17190.1, endMs: 120204 }),
  kiki_issen: Object.freeze({ bpm: 155.011, zeroMs: 188.4, startMs: 189078.22, endMs: 261841 }),
  emerald_rush: Object.freeze({ bpm: 151.507, zeroMs: 487.8, startMs: 87612.49, endMs: 146052 }),
  makutsu_no_senritsu: Object.freeze({ bpm: 143.903, zeroMs: 38, startMs: 28390.43, endMs: 148584 }),
  monster_hero_another: Object.freeze({ bpm: 171.097, zeroMs: 1268.3, startMs: 72806.67, endMs: 154720 }),
  mou_hitotsu_no_sekai_e: Object.freeze({ bpm: 187.5, zeroMs: 384.1, startMs: 145024.1, endMs: 226980 }),
  seasons_of_a_little_plaza: Object.freeze({ bpm: 169.505, zeroMs: 417.8, startMs: 25903.77, endMs: 149304 }),
  senjou_no_shippuu: Object.freeze({ bpm: 139.966, zeroMs: 321.3, startMs: 15753.62, endMs: 193593 }),
  six_eternel_remix: Object.freeze({ bpm: 162.641, zeroMs: 1452.6, startMs: 70807.81, endMs: 150408 }),
  the_kiosk_beat: Object.freeze({ bpm: 196.98, zeroMs: 1082.2, startMs: 113174.8, endMs: 185760 }),
  winter_fall: Object.freeze({ bpm: 166.09, zeroMs: 2010, startMs: 38134.99, endMs: 291866 }),
  anima: Object.freeze({ bpm: 183.5, zeroMs: 200, startMs: 59055.59, endMs: 115344 }),
  monster: Object.freeze({ bpm: 135.01, zeroMs: 494, startMs: 238698.58, endMs: 265068 }),
  crazy_party_night_full: Object.freeze({ bpm: 127.992, zeroMs: 456, startMs: 186092.6, endMs: 245160 }),
  mf_ichika_mix: Object.freeze({ bpm: 169, zeroMs: 40, startMs: 12821.07, endMs: 144640 }),
  kindan_no_resistance: Object.freeze({ bpm: 179.997, zeroMs: 76.1, startMs: 36076.7, endMs: 163440 }),
  the_city_beneath_the_comets: Object.freeze({ bpm: 170.466, zeroMs: 1054.3, startMs: 110870.92, endMs: 160020 }),
  pandora_boss_remix: Object.freeze({ bpm: 161.718, zeroMs: 452.7, startMs: 117693.82, endMs: 199414 }),
  crossing_field: Object.freeze({ bpm: 178.97, zeroMs: 792.7, startMs: 12861.76, endMs: 89208 }),
  big_bridge_no_shitou: Object.freeze({ bpm: 177.72, zeroMs: 349.6, startMs: 97581.2, endMs: 144612 }),
  lamia: Object.freeze({ bpm: 199.03, zeroMs: 155.9, startMs: 12214.38, endMs: 143491 }),
});
// その端末で試せる曲(Sheriruth を先頭に、あとは曲名の順)。owned … 持っている曲(useRhythmOwnedSongs)
const beatQuestTrialRankSongs = (owned) => {
  const listed = new Set((typeof rhythmDemoSongs === 'function' ? rhythmDemoSongs(RHYTHM_SONGS) : RHYTHM_SONGS).map(song => song.songId));
  const out = [];
  for (const songId of new Set([...Object.keys(BEAT_QUEST_SONG_GRID), ...Object.keys(BEAT_QUEST_TRIAL_EXTRA_GRID)])) {
    const grid = BEAT_QUEST_SONG_GRID[songId], track = RHYTHM_SONGS.find(song => song.songId === songId);
    if (grid && grid.bgm && !track) { out.push({ songId, name:grid.name || songId }); continue; } // 手下戦の曲(ゲームの戦いの BGM・無料)
    if (!track || !listed.has(songId)) continue;
    if (typeof rhythmSongLocked === 'function' && rhythmSongLocked(songId, owned)) continue;
    out.push({ songId, name:track.displayName || songId });
  }
  return out.sort((a, z) => (a.songId === 'sheriruth' ? -1 : z.songId === 'sheriruth' ? 1 : a.name.localeCompare(z.name, 'ja')));
};
const beatQuestTrialRankSong = (rank, songId = 'sheriruth') => {
  const sample = BEAT_QUEST_TRIAL_RANKS[rank - 1];
  const technique = ASSISTANT_MASMON_TECHS.species.Mocchi.find(t => t.id === 'sk-0400');
  const extra = BEAT_QUEST_TRIAL_EXTRA_GRID[songId], grid = BEAT_QUEST_SONG_GRID[songId];
  const listed = RHYTHM_SONGS.find(song => song.songId === songId);
  const track = listed ? { bgmTrackId:listed.bgmTrackId, artwork:listed.artwork, name:listed.displayName } : grid && grid.bgm ? { bgmTrackId:grid.bgm, artwork:'', name:grid.name || songId } : null;
  const difficulty = RHYTHM_DIFFICULTIES.find(d => d.id === 'EXPERT');
  if (!sample || !technique || !track || !difficulty) return null;
  // 足した曲は比べる区間(5小節)を表から作る。ビートクエストの曲は技の譜面の区間を使い、短ければ5小節まで伸ばす(Sheriruth は今のまま)
  const extraBeat = extra ? 60000 / extra.bpm : 0;
  const base = extra ? { section:{ startMs:extra.startMs, endMs:extra.startMs + 20 * extraBeat, beatMs:extraBeat, t0:extra.startMs + 2 * extraBeat, bars:5 }, level:1, durationMs:Math.round(extra.startMs + 20 * extraBeat), laneCount:6 }
    : beatQuestTechChart(technique, songId, 3, false);
  if (!base) return null;
  const original = base.section, beat = original.beatMs;
  const section = songId === 'sheriruth' ? original : { ...original, bars:Math.max(5, original.bars || 0), endMs:Math.max(original.endMs, original.startMs + 20 * beat) };
  const start = Number.isFinite(section.t0) ? section.t0 : section.startMs + 2 * beat;
  let step = 0;
  const notes = sample.counts.flatMap((n, k) => {
    const chord = rank >= 2 && n === 2 && (k === 1 || k === 9);
    const times = chord ? [0, 0] : n === 1 ? [0] : n === 2 ? [0, .5] : n === 3 ? (k % 2 ? [0, .25, .5] : [0, .5, .75]) : [0, .25, .5, .75];
    return times.map((delta, i) => {
      const hand = step++ % 2, timeMs = Math.round(start + (k + (songId !== 'sheriruth' && rank === 5 && beat < 320 && k === 5 && delta === .5 ? .375 : delta)) * beat);
      const air = rank >= 3 && (k === 6 || k === 7 || (rank >= 4 && (k === 12 || k === 13)) || (rank === 5 && k === 3 && (songId === 'sheriruth' || beat >= 320)));
      const lane = (rank === 1 ? (k >> 2) % 2 : (k + i + Math.floor(k / 4)) % 3) + 3 * hand;
      const flick = rank >= 2 && !air && !chord && i === 0 && (k === 4 || k === 12 || (rank > 2 && k === 8));
      if (flick) {
        const subLane = hand ? 7 : 2;
        return { type:'FLICK', timeMs, lane:Math.floor((subLane + 1) / 2), subLane, subLaneWidth:3, flickDir:hand ? 'right' : 'left' };
      }
      return { type:'TAP', timeMs, lane, subLane:lane * 2, subLaneWidth:2, ...(air ? { skyHeight:1 } : {}) };
    });
  });
  const fx = rank <= 2 ? [] : rank === 3 ? beatQuestTechFx({ ...technique, habit:'sure', rank:1 }, section, 1)
    : rank === 4 ? beatQuestTechFx({ ...technique, rank:1 }, section, 1)
    : beatQuestTechFx({ ...technique, rank:5 }, section, 5);
  const chart = beatQuestWithFx({ ...base, section, durationMs:Math.round(section.endMs), notes, totalNotes:notes.length, fx });
  // 元の曲・公開譜面には書き込まない。ランクにかかわらず同じ判定条件・同じ曲の区間。
  // 末尾の MISS が遅れた入力の回収で残っても、数え終わってから表へ戻る。
  // 現行の最大485ms(判定窓185+入力待ち300)と設定+100msを見込んだ共通の余韻。
  const song = { songId:'beat_quest_debug_rank_trial', displayName:`${track.name}・技ランク${rank}`, bgmTrackId:track.bgmTrackId, artwork:track.artwork,
    chunkAudio:true, playDurationMs:notes[notes.length - 1].timeMs + 700,
    difficulties:{ [difficulty.id]:chart } };
  return { rank, songId, song, difficulty, atMs:Math.max(0, Math.round(section.startMs - 400)) };
};
const beatQuestTrialRankResult = result => {
  const counts = result?.judgments || {};
  const total = RHYTHM_JUDGMENT_IDS.reduce((sum, id) => sum + (Number(counts[id]) || 0), 0);
  return { total, marvelous:Number(counts.MARVELOUS) || 0, misses:Number(counts.MISS) || 0, rate:beatQuestRateOf(result) };
};
const BeatQuestTrialRankScreen = ({ settings, onClose }) => {
  const [active, setActive] = useState(null), [results, setResults] = useState({}), [error, setError] = useState(false);
  const lock = useRef(false), runBgm = useRef(null);
  // 曲は今の購入・解放の条件で遊べる物だけ。成績は曲とランクごと(開いている間だけ・保存・送信はしない)
  const owned = useRhythmOwnedSongs();
  const songs = useMemo(() => beatQuestTrialRankSongs(owned), [owned]);
  const [songId, setSongId] = useState('sheriruth');
  const pick = songs.some(x => x.songId === songId) ? songId : (songs[0] && songs[0].songId) || 'sheriruth';
  const songName = (songs.find(x => x.songId === pick) || {}).name || 'Sheriruth';
  const choose = rank => {
    if (lock.current) return;
    const plan = beatQuestTrialRankSong(rank, pick);
    if (!plan) { setError(true); return; }
    lock.current = true;
    runBgm.current = Audio_.currentBgmKey();
    setError(false);
    setActive(plan);
  };
  const returnFromPlay = () => {
    lock.current = false;
    setActive(null);
    const previous = runBgm.current;
    runBgm.current = null;
    if (previous && !Audio_.currentBgmKey()) void Audio_.playBGM(previous);
  };
  const complete = result => {
    if (!active || !lock.current) return;
    const values = beatQuestTrialRankResult(result);
    const key = `${active.songId}:${active.rank}`;
    setResults(prev => ({ ...prev, [key]:{ ...values, plays:(prev[key]?.plays || 0) + 1 } }));
    returnFromPlay();
  };
  if (active) return <div className="flex min-h-0 flex-1 flex-col" data-bq-rank-trial-play={active.rank}>
    <RhythmTapTest song={active.song} difficulty={active.difficulty} settings={settings} monsterEntries={[]}
      rankTrialAtMs={active.atMs} debugPlay onComplete={complete} onExit={returnFromPlay}/>
  </div>;
  const pct = value => `${(100 * value).toFixed(1)}%`;
  return <main data-bq-rank-trial className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-slate-100" aria-label="技ランク譜面の試し打ち">
    <header className="flex shrink-0 items-center gap-3 border-b border-amber-100/25 px-3 pb-2" style={{paddingTop:'max(6px, env(safe-area-inset-top))'}}>
      <button type="button" data-bq-rank-trial-close onClick={onClose} aria-label="デバッグ設定へ戻る"
        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-500 bg-slate-900"><ArrowLeft size={20}/></button>
      <div className="min-w-0"><h2 className="text-base font-black text-amber-100">技ランク譜面の試し打ち</h2>
        <p className="text-[11px] text-slate-300">{songName}・同じ区間を5つの譜面で</p></div>
    </header>
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-2" style={{paddingBottom:'max(12px, env(safe-area-inset-bottom))'}}>
      <div className="mx-auto max-w-2xl">
        <label className="mb-2 block text-xs text-slate-300">曲({songs.length}曲)
          <select data-bq-rank-trial-song value={pick} onChange={e => setSongId(e.target.value)}
            className="mt-1 block w-full min-h-[44px] rounded-lg border border-amber-100/35 bg-slate-900 px-2 text-sm text-amber-50">
            {songs.map(x => <option key={x.songId} value={x.songId}>{x.name}</option>)}
          </select>
        </label>
        <p className="mb-2 text-xs text-slate-300">曲とランクごとの直近の成績。保存・送信はしません。</p>
        <table className="w-full table-fixed border-collapse text-left text-xs">
          <colgroup><col style={{width:'49%'}}/><col style={{width:'27%'}}/><col style={{width:'14%'}}/><col style={{width:'10%'}}/></colgroup>
          <thead className="border-y border-slate-600 bg-slate-900 text-[11px] text-slate-200">
            <tr><th scope="col" className="p-1.5">試す譜面</th><th scope="col">マーベラス</th><th scope="col">成績</th><th scope="col">ミス</th></tr>
          </thead>
          <tbody>{BEAT_QUEST_TRIAL_RANKS.map((row, index) => {
            const rank = index + 1, score = results[`${pick}:${rank}`], n = beatQuestTrialRankTotal(row);
            return <tr data-bq-rank-trial-row={rank} key={rank} className="border-b border-slate-700">
              <th scope="row" className="py-1 pr-1"><button type="button" data-bq-rank-trial-start={rank} onClick={()=>choose(rank)}
                className="w-full min-h-[44px] rounded-lg border border-amber-100/35 bg-slate-900 px-2 text-left text-amber-50 active:bg-slate-800">
                <b className="text-xs">ランク{rank}　{n}ノーツ</b>
                <small className="block text-[11px] font-normal text-slate-300">{row.label}</small>
              </button></th>
              <td data-bq-rank-trial-marvelous className="tabular-nums">{score?.total ? <><b className="block text-white">{pct(score.marvelous / score.total)}</b><small className="text-[10px] text-slate-300">{score.marvelous}/{score.total}</small></> : '—'}</td>
              <td data-bq-rank-trial-rate className="tabular-nums">{score?.total ? pct(score.rate) : '—'}</td>
              <td data-bq-rank-trial-miss className="tabular-nums">{score ? score.misses : '—'}</td>
            </tr>;
          })}</tbody>
        </table>
        <p className="mt-2 text-[11px] text-slate-300">何度でも打ち直せます。閉じると成績は消えます。</p>
        {error&&<p role="alert" className="mt-2 text-xs text-red-200">試し打ちの曲を用意できませんでした。</p>}
      </div>
    </div>
  </main>;
};
