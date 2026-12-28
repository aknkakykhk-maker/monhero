// ==== 設定まわりの新しい画面(2026-12-22 社長「BGMアレンジとかそこらへんの設定関連も改良してね」) ====
//
// 全画面の一新(印 homeRefreshOn)が入の端末だけで使う。切の端末は 51-screen-settings.jsx と 60-app.jsx の今までの画面のまま。
//   SettingsStoneTop … 設定のいちばん上(項目を 音・見た目・遊びやすさ・データ に分け、いまの値を札に出す)
//   BgmArrangeStone  … BGMアレンジ。場面の一覧(どこで何が流れるか) → 1つの場面の曲えらび(ジャケット・試し聴き)
//   ArtPickerStone   … タイトル画像アレンジ・ホーム画面アレンジ(大きく見る / 並べて見る・縦画面 / 横画面)
// 保存の鍵・値・既定の決め方は変えない(値を入れるのは、今までと同じ changeBgmArrangement・changeTitleArt・changeHomeArt)。
// 見た目の決まりは 42-refresh-s.jsx

// ---- 曲の絵。ジャケットのある曲はジャケット(小さい版)、無い曲は、流れる場所の絵をはめたレコード盤(円盤石ではない) ----
const BGM_DISC_ART = Object.freeze({
  plaza: 'images/small-art/story-bg/monhero_plaza.jpg', evening: 'images/small-art/story-bg/monhero_plaza_evening.jpg', night: 'images/small-art/story-bg/monhero_night.jpg',
  arena: 'images/home-refresh/home/battle-scene.webp', foe: 'images/home-refresh/home/foe.webp', knight: 'images/enemies/durahan.png', win: 'images/home-refresh/home/arena.webp',
  desk: 'images/home-refresh/home/missions-stage.webp', guild: 'images/home-refresh/home/profile-stage.webp', barn: 'images/home-refresh/scenes/management.webp',
  market: 'images/home/facility-market.webp', temple: 'images/home/facility-temple.webp', success: 'images/home/facility-success.webp', stage: 'images/home-refresh/home/beat-scene.webp',
  spring: 'images/home-refresh/scenes/temple.webp', forest: 'images/small-art/story-bg/forest_morning.jpg', forestNight: 'images/small-art/story-bg/forest_night.jpg', forestDeep: 'images/small-art/story-bg/forest_deep.jpg',
  village: 'images/home-refresh/home/nav-home.webp', life: 'images/home/facility-life.webp', cottage: 'images/home-refresh/home/success-scene.webp', manage: 'images/home/facility-management.webp', board: 'images/home-refresh/home/nav-mb.webp',
  gift: 'images/home-refresh/home/gift.webp', crowd: 'images/home/facility-battle.webp', study: 'images/home-refresh/home/case-scene.webp', notice: 'images/home-refresh/ui/notices-stand.webp',
});
// 同じ絵の曲が棚に並ばないように、曲ごとに別の場面を当てる。場面が足りない曲は、色(tint)を重ねて見分ける
const BGM_TRACK_DISC = Object.freeze({
  original_title: 'village', original_home: 'plaza', ichika_home: 'life', original_home_2: 'cottage', monsuc_training: 'forest', monsuc_rest: 'forestNight', monsuc_cup: 'win', monsuc_menu: 'success', monsuc_win: 'gift', monsuc_lose: 'forestDeep',
  original_prep: 'manage', original_enhance: 'desk', original_result: 'guild', original_profile: 'board', original_market: 'market', original_fusion: 'temple', original_game_over: 'night', ichika_clear: 'crowd',
  original_battle: 'arena', ichika_battle: ['arena', 'pink'], original_pro_battle_01: ['arena', 'violet'], senjou_no_shippuu: ['arena', 'blue'], original_boss: 'foe', ichika_boss: ['foe', 'pink'], original_pro_battle_02: ['foe', 'violet'], makutsu_no_senritsu: ['foe', 'blue'],
  original_dullahan: 'knight', melo_dullahan_clockwork: ['knight', 'gold'], melo_dullahan_clockwork_alt: ['knight', 'violet'], melo_dullahan_steel_ghost: ['knight', 'blue'], melo_dullahan_steel_ghost_alt: ['knight', 'pink'], original_event_01: 'evening', original_event_02: 'study',
});
const BGM_TINTS = Object.freeze({ pink: '#ff5f9e', violet: '#8b5cff', blue: '#2f8bff', gold: '#ffb52e', green: '#2fbf71' });
const bgmDiscOf = (trackId) => {
  const row = BGM_TRACK_DISC[trackId];
  if (row) return Array.isArray(row) ? { art: row[0], tint: BGM_TINTS[row[1]] } : { art: row, tint: '' };
  const sum = String(trackId || '').split('').reduce((n, c) => n + c.charCodeAt(0), 0), tints = Object.values(BGM_TINTS);
  return { art: 'stage', tint: tints[sum % tints.length] };
};
// 場所の絵は 1000px 近い物もあるので、札で使う大きさに1回だけ縮めて、みんなで使い回す(絵の展開を小さくする)
const bgmSmallPics = {};
const loadBgmSmallPic = (src) => {
  if (!bgmSmallPics[src]) bgmSmallPics[src] = { url: '', wait: new Promise(done => {
    const image = new Image(); image.decoding = 'async';
    image.onload = () => { try {
      const scale = Math.min(1, 360 / image.naturalWidth), canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale); canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); done(canvas.toDataURL('image/webp', 0.86));
    } catch (_) { done(src); } };
    image.onerror = () => done(src); image.src = src;
  }).then(url => { bgmSmallPics[src].url = url; return url; }) };
  return bgmSmallPics[src];
};
function BgmPlacePic({ src, ...rest }) {
  const [url, setUrl] = useState(() => (bgmSmallPics[src] ? bgmSmallPics[src].url : ''));
  useEffect(() => { let live = true; const pic = loadBgmSmallPic(src); setUrl(pic.url); if (!pic.url) pic.wait.then(u => { if (live) setUrl(u); }); return () => { live = false; }; }, [src]);
  return <img src={url || undefined} alt="" decoding="async" draggable={false} {...rest}/>;
}
// 曲 → ジャケット。モンヒロビートで公開している曲の絵だけを使う(公開前の曲の絵を先に見せない)
let bgmJacketMap = null;
const bgmJacketLarge = {}; // 小さい版 → 元の絵(選んだ曲を大きく見せる1枚だけに使う)
const bgmJacketOf = (trackId) => {
  if (!bgmJacketMap) {
    bgmJacketMap = {};
    try {
      (typeof RHYTHM_SONGS !== 'undefined' && Array.isArray(RHYTHM_SONGS) ? RHYTHM_SONGS : []).forEach(song => {
        if (!song || !song.bgmTrackId || bgmJacketMap[song.bgmTrackId]) return;
        if (typeof rhythmSongReleased === 'function' && !rhythmSongReleased(song.songId)) return;
        const src = typeof rhythmSongArtThumbSrc === 'function' ? rhythmSongArtThumbSrc(song) : '';
        if (src) { bgmJacketMap[song.bgmTrackId] = src; bgmJacketLarge[src] = (typeof rhythmSongArtSrc === 'function' && rhythmSongArtSrc(song)) || src; }
      });
    } catch (_) { /* 絵が無くても、曲の名前で選べる */ }
  }
  if (bgmJacketMap[trackId]) return bgmJacketMap[trackId];
  // 全編だけ・ショートだけがモンヒロビートにある曲は、同じ曲のもう片方のジャケットを使う
  const base = String(trackId || '').replace(/_(short|full|beat)$/, '');
  return bgmJacketMap[base] || bgmJacketMap[`${base}_short`] || bgmJacketMap[`${base}_beat`] || '';
};
function BgmArt({ trackId }) {
  const jacket = bgmJacketOf(trackId);
  if (jacket) return <span className="mhs-art" aria-hidden="true"><img src={jacket} alt="" loading="lazy" decoding="async" draggable={false}/>{bgmTakeLabel(trackId) ? <u>{bgmTakeLabel(trackId)}</u> : null}</span>;
  const { art: place, tint } = bgmDiscOf(trackId), art = BGM_DISC_ART[place] || BGM_DISC_ART.stage;
  return <span className="mhs-art is-disc" aria-hidden="true"><BgmPlacePic src={art}/>{tint ? <s style={{ background: tint }}/> : null}</span>;
}
// 同じジャケットの曲(全編とショート、別テイクなど)は、絵の下の帯に違いを短く出す
const BGM_TAKES = Object.freeze([[/battle remix/, 'バトルリミックス'], [/(remix|リミックス)/i, 'リミックス'], [/(short ver|ショート)/, 'ショート'], [/ full$/, 'フル'], [/-Another-/, 'Another'], [/-BGM-/, 'BGM'], [/ピアノ/, 'ピアノ'], [/おっくせんまん/, 'おっくせんまん']]);
let bgmSharedJackets = null;
const bgmTakeLabel = (trackId) => {
  if (!bgmSharedJackets) { bgmSharedJackets = {}; BGM_TRACKS.forEach(t => { const art = bgmJacketOf(t.id).split('?')[0]; if (art) bgmSharedJackets[art] = (bgmSharedJackets[art] || 0) + 1; }); }
  if (!(bgmSharedJackets[bgmJacketOf(trackId).split('?')[0]] > 1)) return '';
  const name = bgmTrackName(trackId), take = BGM_TAKES.find(([re]) => re.test(name));
  return take ? take[1] : '';
};
// 曲名を、途中で切らないまとまりに分ける。「BGM 2」「by いちか」「short ver.」「-Another-」「〜テーマ」は離さない。
// まとまりは inline-block なので、行に入らない時はまとまりごと次の行へ送られる(どのブラウザでも同じ)
const bgmNameUnits = (name) => {
  const units = [];
  String(name || '').split(' ').forEach(word => {
    const last = units[units.length - 1];
    const join = last && (/^(\d+|ver\.|DX|full)$/.test(word) || /(^| )(by|DX|64|short|battle|×)$/.test(last) || (/^～[^～]*$/.test(last) && last.length + word.length < 15));
    if (join) units[units.length - 1] = `${last} ${word}`; else units.push(word);
  });
  return units.map(unit => {
    const theme = /^(.{4,})(テーマ)$/.exec(unit), note = /^(.+?)([（～「].+)$/.exec(unit);
    if (unit === 'モンヒロサクセス') return ['モンヒロ', 'サクセス'];
    return theme ? [theme[1], theme[2]] : note ? [note[1], note[2]] : [unit];
  });
};
function BgmName({ id }) {
  return <>{bgmNameUnits(bgmTrackName(id)).map((parts, i) => <React.Fragment key={i}>{i ? ' ' : null}{parts.map((part, k) => <span key={k} className="mhs-u">{part}</span>)}</React.Fragment>)}</>;
}
const bgmTrackName = (trackId) => (BGM_TRACK_BY_ID[trackId] ? BGM_TRACK_BY_ID[trackId].name : '');
const bgmSceneName = (label) => String(label || '').replace(/\s*BGM$/, '');

// 場面の札に敷く絵
const BGM_SCENE_ART = Object.freeze({
  home: 'plaza', autoBattle: 'arena', management: 'barn', clear: 'win', enhance: 'desk', result: 'guild', gameOver: 'night',
  rhythmModeSelect: 'stage', market: 'market', temple: 'temple', trainingMenu: 'spring', trainingBoard: 'forest',
});

// 窓を画面いっぱいに出す入れ物。縦横ボタンで回している時は、回した器の中へ出す
function StoneFullScreen({ label, children, ...rest }) {
  const node = <div className="mhs-full" role="dialog" aria-modal="true" aria-label={label} style={{ zIndex: MODAL_Z.dialog }} onPointerDown={e => e.stopPropagation()} {...rest}>{children}</div>;
  const target = rotationAwarePortalTarget();
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
}

// ---- 試し聴き。1曲だけを読み込んで鳴らす。消音・BGMの音量0の時は、読み込みも音も出さない ----
function useBgmTrial({ muted, volume }) {
  const [trial, setTrial] = useState({ id: null, state: 'off' }); // state: off / load / play / quiet(消音・音量0) / fail
  const turn = useRef(0), lastAt = useRef(0);
  const stop = () => { turn.current += 1; setTrial({ id: null, state: 'off' }); if (Audio_.previewingKey()) Audio_.stopPreview(true); };
  const start = async (id) => {
    const mine = ++turn.current;
    if (muted || !(volume > 0)) { setTrial({ id, state: 'quiet' }); return; }
    setTrial({ id, state: 'load' });
    // 起動の扉の「設定」から来た時は、まだ「TAP TO START」を押していないので音が切れている。この1押しの中で入れる(iOS は押した処理の中だけで許す)
    if (!Audio_.isEnabled()) Audio_.setEnabled(true);
    // 続けて選び替えている間は読み込まず、手が止まった1曲だけを読む(何曲も一度に読み込むと iPhone のメモリを使う)
    const busy = Date.now() - lastAt.current < 450; lastAt.current = Date.now();
    if (busy) { await new Promise(done => setTimeout(done, RHYTHM_PREVIEW_DELAY_MS)); if (turn.current !== mine) return; }
    if (Audio_.previewingKey() === id) Audio_.stopPreview(false);
    const ok = await Audio_.previewBGM(id);
    if (turn.current !== mine) return;
    setTrial({ id, state: ok ? 'play' : 'fail' });
    if (!ok) Audio_.stopPreview(true); // 鳴らせなかったら、元の曲へ戻す
  };
  // 1回だけの曲が終わった・アプリを裏へ回した、で音が止まったら、ボタンも「試し聴き」へ戻す
  useEffect(() => {
    if (trial.state !== 'play') return undefined;
    const timer = setInterval(() => { if (Audio_.previewingKey() !== trial.id) setTrial({ id: null, state: 'off' }); }, 400);
    return () => clearInterval(timer);
  }, [trial]);
  useEffect(() => () => { turn.current += 1; if (Audio_.previewingKey()) Audio_.stopPreview(true); }, []);
  return { trial, start, stop };
}

// ---- 1つの場面の曲を選ぶ(2026-12-26 社長「変更する場面を選んだら曲選択画面にいくようにしたい」→「モンヒロビートの曲選びにする」) ----
// 見た目は、モンヒロビートの曲選びと同じ印(data-rbt-songs・data-rhythm-song-…・.rbt-…)を付けて 42-refresh-f.jsx の決まりをそのまま使う。ここだけの違いは 42-refresh-s.jsx の .is-beat。
// BGM の曲には難易度・点・ランクが無く、ゲームの曲は譜面も持たないので、演奏の曲選び(RhythmSongSelect)そのものは呼ばない
const BGM_PICK_GENRES = Object.freeze([
  Object.freeze({ id: 'all', label: '全て', note: '選べる曲を全部', has: () => true }),
  Object.freeze({ id: 'game', label: 'ゲーム', note: 'HOMEやバトルなどの曲', has: (id) => !bgmJacketOf(id) }),
  Object.freeze({ id: 'beat', label: 'モンヒロビート', note: 'モンヒロビートで遊べる曲', has: (id) => !!bgmJacketOf(id) }),
]);
const BGM_PICK_SORTS = Object.freeze([
  Object.freeze({ id: 'list', label: '標準', note: 'ゲームの曲、モンヒロビートの曲の順' }),
  Object.freeze({ id: 'back', label: '標準の逆', note: '標準を下から並べた順' }),
  Object.freeze({ id: 'name', label: '名前順', note: '曲名のあいうえお・アルファベット順' }),
]);
const bgmSortTracks = (tracks, sort) => {
  if (sort === 'back') return [...tracks].reverse();
  if (sort !== 'name') return tracks;
  return [...tracks].sort((a, b) => { try { return a.name.localeCompare(b.name, 'ja'); } catch (_) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; } });
};
// 一覧の行の曲名。1行に入る大きさ(15pxまで)。入らない長い名前は2行に入る大きさ(13〜10px)にし、それでも入らない時だけ「…」(全部の名前は、選んだ曲の欄に出る)
const bgmRowFontSize = (name) => { const em = rhythmTitleFitEm(name).toFixed(2); return `clamp(10px, max(calc(100cqw / ${em}), min(13px, calc(165cqw / ${em}))), 15px)`; };
// 「BGM 2」「short ver.」のように離したくない所は、折れない空白でつなぐ
const bgmRowName = (name) => bgmNameUnits(name).map(parts => parts.map(part => part.replace(/ /g, '\u00a0').replace(/[-～~]/g, '\u2060$&\u2060')).join('\u200b')).join(' ');
// 四角い曲の絵。ジャケットの無い曲は、流れる場所の絵(BGM_TRACK_DISC)
function BgmSquareArt({ trackId, large = false }) {
  const jacket = bgmJacketOf(trackId), { art, tint } = bgmDiscOf(trackId);
  const Box = large ? 'div' : 'span';
  return <Box aria-hidden="true" {...(large ? { 'data-rhythm-song-art-zoom': '' } : {})} className={`mhs-b-art relative block shrink-0 overflow-hidden ${large ? '' : 'w-12 rbt-j'}`}>
    {jacket ? <img key={jacket} src={large ? bgmJacketLarge[jacket] || jacket : jacket} alt="" loading={large ? undefined : 'lazy'} decoding="async" draggable={false}/> : <><BgmPlacePic src={BGM_DISC_ART[art] || BGM_DISC_ART.stage}/>{tint ? <s style={{ background: tint }}/> : null}</>}
  </Box>;
}
// 下から出る選ぶ所(ジャンル・並べ替え)。窓は共通の部品(紫の石)。
function BgmPickSheet({ kind, title, items, value, countOf = null, onPick, onClose }) {
  const box = useRef(null);
  useEffect(() => { const on = box.current && box.current.querySelector('[aria-pressed="true"]'); if (on) on.focus({ preventScroll: true }); }, []);
  return <ModalSheet title={title} place="bottom" stone="violet" onClose={onClose} dataProps={{ [`data-rhythm-${kind}-sheet`]: '', onKeyDown: e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } } }}
    footer={<ModalSheetButton back {...{ [`data-rhythm-${kind}-close`]: '' }} onClick={onClose}>閉じる</ModalSheetButton>}>
    <div ref={box} className="space-y-2">{items.map(item => (
      <button key={item.id} type="button" {...{ [`data-rhythm-${kind}-option`]: item.id }} aria-pressed={item.id === value} onClick={() => onPick(item.id)} className="mh-win-pick" style={{ minHeight: 54 }}>
        <span className="min-w-0 flex-1"><b className="block text-[13px] font-black">{item.label}</b><small className="block text-[11px] font-bold opacity-80">{item.note}</small></span>
        {countOf ? <small className="shrink-0 text-[11px] font-black tabular-nums">{countOf(item)}曲</small> : null}
      </button>
    ))}</div>
  </ModalSheet>;
}
function BgmScenePicker({ scene, sceneLabel, current, muted, volume, sort, onSort, onDecide, onBack }) {
  ensureRefreshBeatCss();
  const fallback = DEFAULT_BGM_ARRANGEMENT[scene];
  const [pick, setPick] = useState(current);
  const [genreId, setGenreId] = useState('all');
  const [word, setWord] = useState('');
  const [sheet, setSheet] = useState(''); // 'genre' / 'sort'
  const [aim, setAim] = useState({ id: current }); // 一覧のまん中へ寄せる曲(開いた時はいまの曲・「デフォルト」を押した時はその曲)
  const list = useRef(null);
  const { trial, start, stop } = useBgmTrial({ muted, volume });
  // 選べる曲は bgmListedTracks のまま。一覧に無い曲を選んである時だけ、その曲とデフォルトの曲を先頭に足す
  const tracks = useMemo(() => {
    const listed = bgmListedTracks(), extra = [current, fallback].filter((id, i, all) => BGM_TRACK_BY_ID[id] && all.indexOf(id) === i && !listed.some(track => track.id === id));
    return [...extra.map(id => BGM_TRACK_BY_ID[id]), ...listed];
  }, [current, fallback]);
  const sorted = useMemo(() => bgmSortTracks(tracks, sort), [tracks, sort]);
  const genre = BGM_PICK_GENRES.find(item => item.id === genreId) || BGM_PICK_GENRES[0], key = word.trim().toLowerCase();
  const shown = sorted.filter(track => genre.has(track.id) && (!key || track.name.toLowerCase().includes(key)));
  // 絵の高さは決まっているので、描いた直後の位置でまん中へ寄せられる。回した横でも、変換前の縦の位置(offsetTop)で合う
  React.useLayoutEffect(() => {
    const box = list.current, row = box && box.querySelector(`[data-bgm-track="${aim.id}"]`);
    if (row) box.scrollTop = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
  }, [aim, sort]);
  React.useLayoutEffect(() => { if (key && list.current) list.current.scrollTop = 0; }, [key, genreId]);
  const mine = trial.id === pick ? trial.state : 'off', playing = mine === 'play' || mine === 'load';
  const note = mine === 'quiet' ? (muted ? '消音中です' : 'BGMの音量が0です') : mine === 'fail' ? '読み込めませんでした' : mine === 'load' ? '読み込み中' : mine === 'play' ? '試し聴き中' : '';
  const choose = (id) => { if (id === pick && playing) { stop(); return; } setPick(id); void start(id); };
  const toDefault = () => { setGenreId('all'); setWord(''); setPick(fallback); setAim({ id: fallback }); if (!(pick === fallback && playing)) void start(fallback); };
  const badge = (id) => <>{id === current ? <em className="is-now">いまの曲</em> : null}{id === fallback ? <em>デフォルト</em> : null}</>;
  const sortNow = BGM_PICK_SORTS.find(item => item.id === sort) || BGM_PICK_SORTS[0];
  const tool = (kind, label, text) => (
    <button type="button" {...{ [kind === 'genre' ? 'data-rhythm-genre-open' : 'data-rhythm-song-sort']: '' }} aria-haspopup="dialog" aria-expanded={sheet === kind} onClick={() => setSheet(kind)}
      className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-1 px-3 text-[11px] font-black landscape:min-h-[52px] landscape:flex-none landscape:px-2">
      <span className="min-w-0 truncate text-left landscape:flex landscape:flex-col landscape:items-start landscape:leading-tight">
        <small className="text-[11px] font-black max-[359px]:hidden landscape:text-[10px]">{label}<span className="landscape:hidden">：</span></small><b className="max-w-full truncate font-black">{text}</b>
      </span><span aria-hidden="true" className="shrink-0">▾</span>
    </button>
  );
  return (
    <main data-rhythm-demo-home data-rbt-songs="1" data-bgm-picker={scene} className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <header className="z-10 flex shrink-0 items-center gap-1 px-2 py-1">
        <button type="button" aria-label="場面へ戻る" onClick={() => { stop(); onBack(); }} className="flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-0.5 px-1 text-slate-300"><ArrowLeft size={20}/><span className="whitespace-nowrap text-[11px] font-black max-[499px]:hidden">場面へ戻る</span></button>
        <div className="mhs-b-scene min-w-0 flex-1"><h2 className="truncate font-black leading-tight text-white" style={{ fontSize: rhythmTitleFitSize(sceneLabel, 19, 11) }}>{sceneLabel}</h2><small className="block text-[11px] font-black leading-tight">この場面の曲</small></div>
      </header>
      <div data-rhythm-song-select className="flex min-h-0 flex-1 flex-col landscape:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col landscape:flex-row">
          <div data-rhythm-song-toolbar className="flex shrink-0 flex-wrap items-center gap-1.5 px-2 pt-2 landscape:w-[104px] landscape:flex-col landscape:flex-nowrap landscape:items-stretch landscape:gap-2 landscape:pb-2 landscape:pr-0">
            {tool('genre', 'ジャンル', genre.label)}{tool('sort', '並べ替え', sortNow.label)}
            <input type="search" value={word} onChange={e => setWord(e.target.value)} placeholder="曲名で探す" aria-label="曲名で探す" autoComplete="off" spellCheck={false}/>
          </div>
          <div ref={list} data-rhythm-song-list data-bgm-shelf className="mh-scroll relative min-h-0 min-w-0 flex-1 overflow-y-auto px-2 py-2">
            {shown.length ? <ul data-rhythm-song-block="main">{shown.map(track => { const on = track.id === pick, jacket = !!bgmJacketOf(track.id); return (
              <li key={track.id}><button type="button" data-bgm-track={track.id} data-bgm-kind={jacket ? 'beat' : 'game'} aria-pressed={on} onClick={() => choose(track.id)} className="rbt-row flex w-full items-center text-left [container-type:inline-size]">
                <BgmSquareArt trackId={track.id}/><RefreshBeatDisc mini/>
                <span className="relative min-w-0 flex-1 [container-type:inline-size]">
                  <span className="rbt-t flex items-center overflow-hidden"><b className="min-w-0 flex-1 font-black text-white" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.2, wordBreak: 'keep-all', overflowWrap: 'anywhere', '--fs': bgmRowFontSize(track.name) }}>{bgmRowName(track.name)}</b></span>
                  <span className="mhs-b-sub">{track.id === current || track.id === fallback ? badge(track.id) : <small>{jacket ? 'モンヒロビート' : 'ゲーム'}</small>}</span>
                </span>
              </button></li>); })}</ul> : <p className="mhs-b-none">その名前の曲はありません。<br/>ほかの言葉で探してください。</p>}
          </div>
        </div>
        <aside data-rhythm-song-detail data-rbt-listen={mine === 'play' ? '1' : '0'} className="shrink-0 landscape:w-[44%] landscape:max-w-[440px] landscape:overflow-y-auto landscape:[container-type:size]">
          <div data-rhythm-song-detail-grid className="grid items-start">
            <div data-rhythm-song-detail-art className="relative" style={{ gridArea: 'art' }}><BgmSquareArt trackId={pick} large/><RefreshBeatDisc/></div>
            <div data-rhythm-song-detail-title className="min-w-0" style={{ gridArea: 'title' }}>
              <div className="flex"><RhythmFitTitle key={pick} song={{ displayName: bgmTrackName(pick) }} maxPx={18} oneMinPx={15} minPx={11} lines={3} maxH={58} lastH={58} className="block min-w-0 flex-1 overflow-hidden font-black leading-[1.15] text-white"/></div>
            </div>
            <div data-rhythm-song-stats className="min-w-0" style={{ gridArea: 'stats' }}><p className="mhs-b-sub">{badge(pick)}<small data-bgm-trial-state={mine} aria-live="polite" className={playing ? 'is-on' : ''}>{note}</small></p></div>
            <PlateRow data-rhythm-song-act cols="var(--side,74px) minmax(0,1fr) var(--side,74px)" style={{ gridArea: 'act' }}>
              <PlateButton thin data-bgm-trial data-on={playing ? '1' : undefined} onClick={() => (playing ? stop() : void start(pick))}>{playing ? '止める' : '試し聴き'}</PlateButton>
              <PlateButton className="min-w-0 flex-1" data-bgm-decide disabled={pick === current} onClick={() => onDecide(pick)}>{pick === current ? 'いまの曲' : 'この曲にする'}</PlateButton>
              <PlateButton thin data-bgm-default disabled={pick === fallback} aria-label="デフォルトの曲に合わせる" onClick={toDefault}>デフォルト</PlateButton>
            </PlateRow>
          </div>
        </aside>
      </div>
      {sheet === 'genre' && <BgmPickSheet kind="genre" title="ジャンル" items={BGM_PICK_GENRES} value={genre.id} countOf={item => tracks.filter(track => item.has(track.id)).length} onPick={id => { setGenreId(id); setAim({ id: pick }); setSheet(''); }} onClose={() => setSheet('')}/>}
      {sheet === 'sort' && <BgmPickSheet kind="sort" title="曲の並べ替え" items={BGM_PICK_SORTS} value={sortNow.id} onPick={id => { onSort(id); setAim({ id: pick }); setSheet(''); }} onClose={() => setSheet('')}/>}
    </main>
  );
}

function BgmArrangeStone({ categories, battleModes, toggles, arrangement, onChange, onReset, muted, volume, titleArtUrl, backLabel, onClose }) {
  const [tab, setTab] = useState('basic');
  const [scene, setScene] = useState(null); // { id, label }
  const [askReset, setAskReset] = useState(false);
  const [sort, setSort] = useState('list'); // 曲の並べ替え。続けて別の場面を替える時も同じ並びのまま(保存はしない)
  const [done, setDone] = useState([]); // この画面を開いてから曲を替えた場面。最後の1つが、いま替えた場面
  const scroller = useRef(null);
  const place = useRef(0); // 曲えらびから戻った時に、見ていた所へ戻す
  React.useLayoutEffect(() => {
    const box = scroller.current; if (scene || !box) return;
    box.scrollTop = place.current;
    // 端末の向きが変わって並びが変わった時も、いま替えた場面が必ず見える所へ
    const card = box.querySelector('[data-bgm-done="last"]'); if (!card) return;
    let top = 0; for (let n = card; n && n !== box; n = n.offsetParent) top += n.offsetTop;
    if (top < box.scrollTop || top + card.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - (box.clientHeight - card.offsetHeight) / 2;
  }, [scene]);
  const open = (id, label) => { place.current = scroller.current ? scroller.current.scrollTop : 0; setScene({ id, label }); };
  const changed = (id) => arrangement[id] !== DEFAULT_BGM_ARRANGEMENT[id];
  if (scene) return (
    <StoneFullScreen label={`${scene.label}の曲`} className="mhs-full is-beat" data-bgm-studio="pick">
      <BgmScenePicker key={scene.id} scene={scene.id} sceneLabel={scene.label} current={arrangement[scene.id]} muted={muted} volume={volume} sort={sort} onSort={setSort} onBack={() => setScene(null)}
        onDecide={(id) => {
          // 試し聴きを先に止めてから曲を入れ、そのあとで場面の曲へ戻す(前の曲が一瞬鳴る・2つ重なる、を防ぐ)
          Audio_.stopPreview(false); onChange(scene.id, id); setDone(ids => [...ids.filter(x => x !== scene.id), scene.id]); setScene(null); setTimeout(() => Audio_.stopPreview(true), 0);
        }}/>
    </StoneFullScreen>
  );
  const category = categories.find(item => item.id === tab) || categories[0];
  const lastDone = done[done.length - 1];
  const sceneButton = (kind, id, name, fullName = name) => (
    <button key={id} type="button" className={`mhs-${kind}${changed(id) ? ' is-own' : ''}${id === lastDone ? ' is-last' : ''}`} data-bgm-scene={id} data-bgm-done={id === lastDone ? 'last' : done.includes(id) ? 'yes' : undefined} aria-label={`${fullName}の曲を選ぶ。いまは${bgmTrackName(arrangement[id])}`} onClick={() => open(id, fullName)}>
      {kind === 'place' && (id === 'title' && titleArtUrl ? <ShrunkArt src={titleArtUrl} maxHeight={420} className="mhs-place-bg is-title"/> : <BgmPlacePic className="mhs-place-bg" src={BGM_DISC_ART[BGM_SCENE_ART[id]] || BGM_DISC_ART.plaza}/>)}
      <BgmArt trackId={arrangement[id]}/>
      <span className="mhs-words"><b>{name}</b><small><BgmName id={arrangement[id]}/></small></span>
      {done.includes(id) ? <em className="mhs-done">変更</em> : null}
    </button>
  );
  return (
    <StoneFullScreen label="BGMアレンジ" data-bgm-studio="scenes">
      <div className={`${SCREEN_SHELL_CLASS} mhs-shell`}>
        <ScreenHead title="BGMアレンジ" onBack={onClose} backLabel={backLabel}/>
        <div className="mhs-board">
          <ScreenTabs items={categories.map(item => ({ id: item.id, label: item.label }))} value={category.id} onChange={(id) => { setTab(id); place.current = 0; if (scroller.current) scroller.current.scrollTop = 0; }}/>
          <div className="mhs-scroll is-scenes" ref={scroller}>
            {category.id === 'battle' ? battleModes.map(mode => (
              <section key={mode.id} className="mhs-mode" data-bgm-mode={mode.id}>
                <h3>{mode.label}</h3>
                <div>{mode.items.map(([id, label]) => sceneButton('foe', id, bgmSceneName(label), `${mode.label} ${bgmSceneName(label)}`))}</div>
              </section>
            )) : category.id === 'event'
              ? <div className="mhs-stories">{category.items.map(([id, label]) => sceneButton('story', id, bgmSceneName(label)))}</div>
              : <div className="mhs-places">{category.items.map(([id, label]) => sceneButton('place', id, bgmSceneName(label)))}</div>}
            {category.id === 'other' && <section className="mhs-mode is-auto"><h3>AUTOのとき</h3>{toggles.map(([id, label]) => (
              <LampToggle key={id} data-bgm-toggle={id} on={arrangement[id] === 'on'} onChange={on => onChange(id, on ? 'on' : 'off')} label={label.replace(/^AUTO時 /, '')} style={{ width: '100%' }}/>
            ))}<p>消えている間は、戦闘の曲を途切れさせません。</p></section>}
            <PlateButton thin wide className="mhs-reset" data-bgm-reset onClick={() => setAskReset(true)}>全てデフォルトの曲へ</PlateButton>
          </div>
        </div>
      </div>
      {askReset && <ModalSheet title="全てデフォルトの曲へ" size="narrow" zIndex={MODAL_Z.confirm} onClose={() => setAskReset(false)}
        footer={<><ModalSheetButton back onClick={() => setAskReset(false)}>キャンセル</ModalSheetButton><ModalSheetButton kind="danger" data-bgm-reset-ok onClick={() => { onReset(); setDone([]); setAskReset(false); }}>戻す</ModalSheetButton></>}>
        <p className="text-[13px] font-bold leading-relaxed" style={JA_LABEL_STYLE}>{jaWrap('自分で選んだ曲も含めて、どの場面もデフォルトの曲に戻ります。')}</p>
      </ModalSheet>}
    </StoneFullScreen>
  );
}

// いまの画面の形(縦横ボタンで回している時は横)
const settingsArtShape = () => {
  const turned = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && RHYTHM_VIEW_ROTATION.active();
  return turned ? titleArtShapeOf(window.innerHeight, window.innerWidth) : titleArtShapeOf(window.innerWidth, window.innerHeight);
};
// ---- 絵を選ぶ(タイトル画像アレンジ・ホーム画面アレンジ) ----
// 開いたときの値を覚え、「やめる」で戻す。「決定」を押すまでは保存しない
function ArtPickerStone({ pickerId, heading, options, value, resolveArt, onChange, onClose }) {
  const [pick, setPick] = useState(value);
  const [view, setView] = useState('big');
  const [shape, setShape] = useState(() => (settingsArtShape() === 'wide' ? 'wide' : 'tall')); // 横で開いたら、横画面の絵から見せる
  const touch = useRef(null);
  const auto = pick === 'auto';
  const shownId = resolveArt(pick);
  const at = Math.max(0, options.findIndex(option => option.id === shownId));
  const shown = options[at] || options[0];
  const srcOf = (option) => (shape === 'wide' && option.wideSrc ? option.wideSrc : option.src);
  const step = (d) => { const next = options[at + d]; if (next) setPick(next.id); };
  const frame = (option, i) => {
    const off = view === 'big' ? i - at : 0;
    return (
      <button key={option.id} type="button" className="is-tile" data-art-option={option.id} data-off={Math.max(-2, Math.min(2, off))} aria-pressed={option.id === shownId} aria-label={option.label} onClick={() => setPick(option.id)}>
        {(view === 'all' || Math.abs(off) <= 1) && <ShrunkArt key={srcOf(option)} src={srcOf(option)} maxHeight={shape === 'wide' ? 520 : view === 'all' ? 640 : 1000}/>}
        <span>{option.label}</span>
      </button>
    );
  };
  return (
    <StoneFullScreen label={heading} data-art-picker={pickerId}>
      <div className={`${SCREEN_SHELL_CLASS} mhs-shell`}>
        <ScreenHead title={heading} onBack={onClose} backLabel="やめる"/>
        <div className="mhs-gallery">
          <div className={`mhs-wall is-${view} is-${shape}`} data-art-wall style={{ '--rest': Math.max(1, options.length - 1) }}
            onTouchStart={e => { touch.current = e.touches[0].clientX; }}
            onTouchEnd={e => { if (view !== 'big' || touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); }}>
            {options.map(frame)}
          </div>
          <div className="mhs-gallery-side">
            <p className="mhs-caption"><b>{shown.label}</b><small style={JA_LABEL_STYLE}>{jaWrap(shape === 'wide' && shown.shapeOnly && !shown.wideSrc ? '縦画面だけの絵です。横画面では、ふだんの絵になります' : shown.desc)}</small></p>
            <div className="mhs-views">
              <SegSwitch items={[{ id: 'big', label: '大きく' }, { id: 'all', label: '並べる' }]} value={view} onChange={setView}/>
              <SegSwitch items={[{ id: 'tall', label: '縦画面' }, { id: 'wide', label: '横画面' }]} value={shape} onChange={setShape}/>
            </div>
            <LampToggle data-art-auto on={auto} onChange={on => setPick(on ? 'auto' : shownId)} label="季節に合わせておまかせ" style={{ width: '100%' }}/>
            <PlateButton wide data-art-picker-ok onClick={() => { if (pick !== value) onChange(pick); onClose(); }}>決定</PlateButton>
          </div>
        </div>
      </div>
    </StoneFullScreen>
  );
}

// ---- 設定のいちばん上 ----
function SettingsTile({ mark, label, now = '', className = '', children = null, ...rest }) {
  return (
    <button type="button" {...rest} data-settings-link="" className={`mhs-tile ${className}`}>
      {children || <span aria-hidden="true" className="mhr-seal">{mark === 'notice' ? <img className="mhs-notice" src={BGM_DISC_ART.notice} alt="" draggable={false}/> : mark === 'clock' ? <Timer size={22} strokeWidth={2.6} className="mhs-clock"/> : <GameMark id={mark} size={20}/>}</span>}
      <span className="mhs-words"><b>{label}</b>{now ? <small>{now}</small> : null}</span>
    </button>
  );
}
const SETTINGS_BGM_PEEK = Object.freeze([['home', 'HOME'], ['battle', 'バトル'], ['market', 'マーケット']]);
// 「画面を下まで使う」(2026-12-27 社長「すぐ全員に出す」)。iPhone のホーム画面のアイコンから開いた時だけ効くので、その時だけ出す。
// 伸ばした所が押せない端末でも自分で戻せるよう、設定の1番上(画面の上のほう)に置く。値は配る HTML の __mhFill が読む('off' のほかは入)。端末ごとの事情なので mhdev_(バックアップに入らず、別の端末へ引き継がれない)
const SCREEN_FILL_KEY = 'mhdev_screen_fill_v1';
const screenFillSet = (on) => {
  try { localStorage.setItem(SCREEN_FILL_KEY, on ? 'on' : 'off'); } catch (e) {}
  // 開き直さずその場で切り替える。resize で、画面の大きさを覚えている所(🔄横の器など)に測り直させる
  try { if (window.__mhFill) window.__mhFill.set(); window.dispatchEvent(new Event('resize')); } catch (e) {}
};
function ScreenFillToggle() {
  const [on, setOn] = useState(() => !!(window.__mhFill && window.__mhFill.on));
  if (!window.__mhFill || !mhIsIosHomeScreenApp()) return null;
  return <section className="mhs-sec"><h3>画面</h3>
    <LampToggle data-screen-fill on={on} onChange={next => { screenFillSet(next); setOn(!!window.__mhFill.on); }} label="画面を下まで使う" sub="下のボタンが押せない時は切に" style={{ width: '100%' }}/>
  </section>;
}
function SettingsStoneTop({ glance, onOpenPage, actions, showHomeScreenGuide, updateDisabled }) {
  const g = glance || {};
  // いまの画面で実際に出ている形の絵を使う(もう読み込んである物なので、設定を開いても増えない)
  const shape = settingsArtShape();
  const art = (id, resolve, options, label, src, open, attr) => (
    <button type="button" className="mhs-artcard" data-settings-link="" onClick={open} {...attr}>
      <ShrunkArt src={src} maxHeight={420}/>
      <span className="mhs-words"><b>{label}</b><small>{(options.find(o => o.id === resolve) || {}).label}{id === 'auto' ? '(おまかせ)' : ''}</small></span>
    </button>
  );
  return <>
    <ScreenFillToggle/>
    <section className="mhs-sec"><h3>音</h3>
      <SettingsTile className="is-bgm" label="BGMアレンジ" now="場面の曲を選ぶ" onClick={actions.bgm}>
        <span className="mhs-peek" aria-hidden="true">{SETTINGS_BGM_PEEK.map(([id, name]) => <i key={id}><BgmArt trackId={g.arrangement ? g.arrangement[id] : ''}/><small>{name}</small></i>)}</span>
      </SettingsTile>
      <SettingsTile mark="sound" label="音量設定" now={g.muted ? '消音中' : `BGM ${g.bgmVolume}・効果音 ${g.seVolume}`} onClick={actions.audio}/>
    </section>
    <section className="mhs-sec is-two"><h3>見た目</h3>
      {art(g.titleArt, titleArtShownId(g.titleArt, shape), TITLE_ART_OPTIONS, 'タイトル画像アレンジ', titleArtSrc(g.titleArt, shape), actions.titleArt, { 'data-open-title-art': '' })}
      {art(g.homeArt, homeArtShownId(g.homeArt, shape), HOME_ART_OPTIONS, 'ホーム画面アレンジ', homeArtSrc(g.homeArt, shape), actions.homeArt, { 'data-open-home-art': '' })}
      <SettingsTile mark="brush" label="画面テーマ" onClick={actions.theme} data-open-screen-theme=""/>
      <SettingsTile mark="clock" label="時間帯と時計" onClick={() => onOpenPage('time')}/>
    </section>
    <section className="mhs-sec is-two"><h3>遊びやすさ</h3>
      <SettingsTile mark="attack" label="バトル設定" onClick={() => onOpenPage('battle')} data-open-battle-settings=""/>
      <SettingsTile mark="talk" label="助手の表示" onClick={() => onOpenPage('assistant')} data-open-assistant-settings=""/>
      <SettingsTile mark="smart" label="ヘルプ" onClick={actions.help}/>
      <SettingsTile mark="notice" label="更新のお知らせ" onClick={() => onOpenPage('notice')} data-open-notice-settings=""/>
    </section>
    <section className="mhs-sec is-two"><h3>データ</h3>
      <SettingsTile mark="save" label="データ引き継ぎ" onClick={actions.backup}/>
      <SettingsTile mark="down" label="ダウンロード" onClick={() => onOpenPage('download')} data-open-asset-download=""/>
      <SettingsTile mark="turn" label="ゲームを更新" onClick={actions.update} disabled={updateDisabled}/>
      {showHomeScreenGuide && <SettingsTile mark="phone" label="ホーム画面に追加" onClick={actions.homeScreen} data-open-home-screen-guide=""/>}
    </section>
  </>;
}

// ---- 設定の中の画面。見出しと、送れる中身だけの形 ----
function StonePage({ title, backLabel, onClose, className = '', children, footer = null, ...rest }) {
  // 下に続きがあるか。中身が変わった時(開く・切り替える)と、送った時・向きが変わった時に見直す
  const scroller = useRef(null);
  const [more, setMore] = useState(false);
  const look = () => { const e = scroller.current; if (e) setMore(e.scrollHeight - e.clientHeight - e.scrollTop > 12); };
  useEffect(() => { look(); });
  useEffect(() => { window.addEventListener('resize', look); return () => window.removeEventListener('resize', look); }, []);
  return (
    <StoneFullScreen label={title} {...rest}>
      <div className={`${SCREEN_SHELL_CLASS} mhs-shell`}>
        <ScreenHead title={title} onBack={onClose} backLabel={backLabel}/>
        <div className="mhs-more" data-more={more ? 'on' : 'off'}><div ref={scroller} onScroll={look} className={`mhs-scroll mhs-page ${className}`}>{children}</div><i aria-hidden="true">▼</i></div>
        {footer ? <div className="mhs-foot">{footer}</div> : null}
      </div>
    </StoneFullScreen>
  );
}
// 音量設定。つまみの部品と調べる札は今までの物(値・保存・動きは同じ)
function AudioSettingsStone({ muted, onToggleMute, seVolume, bgmVolume, onSe, onBgm, helpOpen, onToggleHelp, help, backLabel, onClose }) {
  const [initialMark] = useState(() => ({ bgm: <GameMark id="note" size={24}/>, se: <GameMark id="sound" size={24}/> }));
  return (
    <StonePage title="音量設定" backLabel={backLabel} onClose={onClose} className="is-sound" data-audio-stone="">
      <section className="mhs-slab">
        <LampToggle data-audio-mute-lamp={muted ? 'off' : 'on'} on={!muted} onChange={onToggleMute} label="音を出す" style={{ width: '100%' }}/>
        <div className={`mhs-volume${muted ? ' is-muted' : ''}`}>
          <p><b>BGM</b><strong>{bgmVolume}</strong></p>
          <VolumeSlider label="BGM" icon={initialMark.bgm} value={bgmVolume} onChange={onBgm} gradient="from-fuchsia-500 to-pink-500" thumbRing="border-fuchsia-400"/>
          <p><b>効果音</b><strong>{seVolume}</strong></p>
          <VolumeSlider label="SE" icon={initialMark.se} value={seVolume} onChange={onSe} gradient="from-cyan-500 to-indigo-500" thumbRing="border-indigo-400"/>
        </div>
      </section>
      <ContentVolumeCards/>
      <section className="mhs-slab is-help">
        <PlateButton thin wide aria-expanded={helpOpen} onClick={onToggleHelp}>音が出ないとき {helpOpen ? '▲' : '▼'}</PlateButton>
        {helpOpen ? help : null}
      </section>
    </StonePage>
  );
}
// 画面テーマ。場面の絵を付けて選ぶ。選ぶとすぐ替わり、「やめる」で開いた時の見た目に戻る(今までと同じ)
const SCREEN_THEME_ART = Object.freeze({ menu: 'desk', market: 'market', temple: 'spring', battle: 'arena', rhythm: 'stage' });
function ScreenThemeStone({ rows, note, setAll, onCancel, onClose, titleArt, homeArt }) {
  const shape = settingsArtShape();
  // 「おまかせ」の時も、いま実際に出ている見た目の名前を出す
  const nameOf = (row) => {
    const id = row.id === 'title' ? titleArtShownId(row.value, shape) : row.id === 'home' ? homeArtShownId(row.value, shape) : resolveScreenTheme(row.value);
    return `いまは${((row.choices || SCREEN_THEME_CHOICES).find(choice => choice.id === id) || {}).label || 'クラシック'}`;
  };
  return (
    <StonePage title="画面テーマ" backLabel="やめる" onClose={onCancel} className="is-theme" data-screen-theme-picker=""
      footer={<PlateButton wide onClick={onClose} data-screen-theme-ok>決定</PlateButton>}>
      <section className="mhs-slab is-all"><h3>まとめて変える</h3>
        <div className="mh-theme-chips">{SCREEN_THEME_CHOICES.map(choice => <button key={choice.id} type="button" onClick={() => setAll(choice.id)}>{choice.label}</button>)}</div>
        <p data-screen-theme-auto-note style={JA_LABEL_STYLE}>{jaWrap(note)}</p>
      </section>
      {rows.map(row => (
        <section key={row.id} data-screen-theme-row={row.id} className="mhs-slab is-theme-row">
          <div className="mhs-theme-pic">
            {row.id === 'title' ? <ShrunkArt key={titleArtSrc(titleArt, shape)} src={titleArtSrc(titleArt, shape)} maxHeight={420}/> : row.id === 'home' ? <ShrunkArt key={homeArtSrc(homeArt, shape)} src={homeArtSrc(homeArt, shape)} maxHeight={420}/> : <BgmPlacePic src={BGM_DISC_ART[SCREEN_THEME_ART[row.id]] || BGM_DISC_ART.plaza}/>}
            <span className="mhs-words"><b>{row.label}</b><small>{nameOf(row)}</small></span>
          </div>
          <div className="mh-theme-chips" data-screen-theme-chips>{(row.choices || SCREEN_THEME_CHOICES).map(choice => <button key={choice.id} type="button" aria-pressed={row.value === choice.id} onClick={() => row.set(choice.id)}>{choice.label}</button>)}</div>
        </section>
      ))}
    </StonePage>
  );
}
// 時間帯と時計。4つの時間帯の絵のうち、いまの時間帯に金の縁
const TIME_ZONE_ART = Object.freeze([['morning', '朝', 'forest'], ['day', '昼', 'plaza'], ['evening', '夕方', 'evening'], ['night', '夜', 'night']]);
function TimeZoneStrip() {
  const st = useTimeOfDay();
  const now = timeOfDayAt().id;
  return (
    <div className="mhs-zones w-full max-w-md mx-auto">
      <div>{TIME_ZONE_ART.map(([id, label, art]) => <span key={id} className={id === now ? 'is-now' : ''}><BgmPlacePic src={BGM_DISC_ART[art]}/><b>{label}</b></span>)}</div>
      <p>いま <strong>{timeOfDayClockText(Date.now(), st.settings.format)}</strong></p>
    </div>
  );
}
// バトル設定。項目が13あるので、画面・軽さ・演出の3つに分ける。長い説明は「説明」を押した時だけ出す
const BATTLE_SETTING_GROUPS = Object.freeze([
  { id: 'look', label: '画面', keys: ['idleMotion', 'shake'] },
  { id: 'load', label: '軽さ', keys: ['load', 'autoLoad', 'restPause'] },
  { id: 'fx', label: '演出', keys: null }, // null = ほかの組に入っていない物すべて(項目を足しても消えない)
]);
function BattleSettingsStone({ onBack, screenStyle, onScreenStyle, cardLook, onCardLook, fxSettings, onFx, autoLoad }) {
  const [tab, setTab] = useState('look');
  const [openHelp, setOpenHelp] = useState('');
  const [numStyle, setNumStyle] = useState(() => BATTLE_NUM_STYLE.value);
  const settings = normalizeBattleFxSettings(fxSettings);
  const taken = BATTLE_SETTING_GROUPS.flatMap(group => group.keys || []);
  const group = BATTLE_SETTING_GROUPS.find(item => item.id === tab) || BATTLE_SETTING_GROUPS[0];
  const items = BATTLE_FX_SETTING_ITEMS.filter(item => (group.keys ? group.keys.includes(item.key) : !taken.includes(item.key)));
  const row = ({ key, title, desc, options, value, onChange, attrs, optionAttr, extra = null }) => {
    const picked = options.find(option => option.id === value) || {};
    const lamp = options.length === 2 && options.every(option => option.id === 'ON' || option.id === 'OFF');
    return (
      <section key={key} className="mhs-slab is-choice" {...attrs}>
        <div className="mhs-choice-head">
          {lamp ? <LampToggle data-battle-fx-lamp={key} on={value === 'ON'} onChange={on => onChange(on ? 'ON' : 'OFF')} label={title} style={{ width: '100%' }}/> : <b>{title}</b>}
          <ChipButton aria-expanded={openHelp === key} aria-label={`${title}の説明`} onClick={() => setOpenHelp(openHelp === key ? '' : key)}>説明</ChipButton>
        </div>
        {lamp ? null : <SegSwitch items={options.map(option => ({ id: option.id, label: option.label, attrs: { [optionAttr]: option.id } }))} value={value} onChange={onChange}/>}
        <small className="mhs-choice-note">{picked.note}</small>
        {openHelp === key ? <p style={JA_LABEL_STYLE}>{helpWrap(desc)}</p> : null}
        {extra}
      </section>
    );
  };
  return (
    <div data-mh-screen data-battle-settings-page className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="バトル設定" onBack={onBack} backLabel="設定へ戻る" wrapTitle/>
      <ScreenTabs items={BATTLE_SETTING_GROUPS} value={group.id} onChange={setTab}/>
      <div key={group.id} data-battle-settings className={`${SCREEN_LIST_CLASS} mhs-choices w-full max-w-md mx-auto pb-4`}>
        {group.id === 'look' && row({ key: 'screen', title: 'タクティクスバトル画面', desc: 'タクティクスバトルの表示を選びます。通常のクラシックバトルには影響しません。戦闘ルールは旧／新で共通です。', options: BATTLE_SCREEN_STYLE_LABELS, value: screenStyle, onChange: onScreenStyle, attrs: { 'data-battle-screen-setting': '' }, optionAttr: 'data-battle-screen-style' })}
        {group.id === 'look' && row({ key: 'card', title: '行動カードの見た目', desc: 'タクティクスバトル(新)の手札のカードの見た目を選びます。カードの効果や大きさ・操作は同じです。', options: BATTLE_CARD_LOOKS, value: cardLook, onChange: onCardLook, attrs: { 'data-battle-card-look-setting': '' }, optionAttr: 'data-battle-card-look' })}
        {group.id === 'look' && row({ key: 'num', title: 'ダメージの表示', desc: BATTLE_NUM_STYLE_DESC, options: BATTLE_NUM_STYLES, value: numStyle, onChange: id => setNumStyle(BATTLE_NUM_STYLE.set(id)), attrs: { 'data-battle-num-setting': '' }, optionAttr: 'data-battle-num-style' })}
        {items.map(item => row({ key: item.key, title: item.title, desc: item.desc, options: item.options, value: settings[item.key], onChange: id => onFx(item.key, id), attrs: { 'data-battle-fx-setting': item.key }, optionAttr: 'data-battle-fx-option',
          extra: item.key === 'load' && autoLoad && autoLoad !== settings.load ? <p data-battle-fx-auto-note>かくつきが続いたので、いまは「{(item.options.find(option => option.id === autoLoad) || {}).label}」で表示しています。アプリを開き直すか、ここで選び直すと元に戻ります。</p> : null }))}
      </div>
    </div>
  );
}
// データ引き継ぎ。見た目だけ。保存・復元の中身は 60-app.jsx の今までの処理をそのまま呼ぶ
function BackupStone({ tab, onTab, onSaveFile, onMakeCode, code, onRestoreFile, input, onInput, onRestoreCode, message, backLabel, onClose }) {
  const steps = tab === 'export'
    ? ['保存ボタンを押す', 'iPhone / iPad は「ファイルに保存」を選ぶ。Android / PC はダウンロードフォルダに入る', '別の端末へは、Google Drive などに同じファイルを置く']
    : ['復元ボタンを押す', '保存した .mhsave のファイルを選ぶ', '復元のあと、ゲームが自動で読み込み直す'];
  return (
    <StonePage title="データ引き継ぎ" backLabel={backLabel} onClose={onClose} className="is-backup" data-backup-stone={tab}>
      <div className="mhs-cloud">{typeof CloudBackupEntry === 'function' && <CloudBackupEntry/>}</div>
      <ScreenTabs items={[{ id: 'export', label: 'バックアップ' }, { id: 'import', label: '復元' }]} value={tab} onChange={onTab}/>
      <section className="mhs-slab">
        <h3>ファイルで{tab === 'export' ? '保存' : '復元'}</h3>
        {tab === 'export'
          ? <PlateButton wide data-mhsave-action="export" onClick={onSaveFile}>ファイルを保存</PlateButton>
          : <PlateButton wide data-mhsave-action="import" onClick={onRestoreFile}>ファイルから復元</PlateButton>}
        {tab === 'import' && <p className="mhs-warn" style={JA_LABEL_STYLE}>{jaWrap('いまのセーブデータは、選んだバックアップの中身に置き換わります。')}</p>}
        <ol>{steps.map((step, i) => <li key={i}><i>{i + 1}</i><span style={JA_LABEL_STYLE}>{jaWrap(step)}</span></li>)}</ol>
        {tab === 'export' && <small>ファイル名 MonsterHero_Backup_日付_時刻.mhsave</small>}
      </section>
      <section className="mhs-slab">
        <h3>コードで{tab === 'export' ? '保存' : '復元'}</h3>
        {tab === 'export' ? <>{code && <textarea readOnly value={code} aria-label="バックアップコード"/>}<PlateButton thin wide onClick={onMakeCode}>バックアップコードを作成</PlateButton></>
          : <><textarea value={input} onChange={e => onInput(e.target.value)} placeholder="バックアップコードを貼り付け" aria-label="バックアップコード"/><PlateButton thin wide onClick={onRestoreCode}>このコードで復元する</PlateButton></>}
      </section>
      {message && <p className="mhs-message" role="status">{message}</p>}
    </StonePage>
  );
}
