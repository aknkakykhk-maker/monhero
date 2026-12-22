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
  desk: 'images/home-refresh/scenes/missions.webp', guild: 'images/home-refresh/scenes/profile.webp', barn: 'images/home-refresh/scenes/management.webp',
  market: 'images/home/facility-market.webp', temple: 'images/home/facility-temple.webp', success: 'images/home/facility-success.webp', stage: 'images/home-refresh/home/beat-scene.webp',
  spring: 'images/home-refresh/scenes/temple.webp', forest: 'images/small-art/story-bg/forest_morning.jpg',
});
const BGM_TRACK_DISC = Object.freeze({
  original_title: 'plaza', original_home: 'plaza', ichika_home: 'plaza', original_home_2: 'success', monsuc_training: 'success', monsuc_rest: 'success', monsuc_cup: 'success', monsuc_menu: 'success', monsuc_win: 'success', monsuc_lose: 'success',
  original_prep: 'desk', original_enhance: 'desk', original_result: 'guild', original_profile: 'guild', original_market: 'market', original_fusion: 'temple', original_game_over: 'night', ichika_clear: 'win',
  original_battle: 'arena', ichika_battle: 'arena', original_pro_battle_01: 'arena', senjou_no_shippuu: 'arena', original_boss: 'foe', ichika_boss: 'foe', original_pro_battle_02: 'foe', makutsu_no_senritsu: 'foe',
  original_dullahan: 'knight', melo_dullahan_clockwork: 'knight', melo_dullahan_clockwork_alt: 'knight', melo_dullahan_steel_ghost: 'knight', melo_dullahan_steel_ghost_alt: 'knight', original_event_01: 'evening', original_event_02: 'evening',
});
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
const bgmJacketOf = (trackId) => {
  if (!bgmJacketMap) {
    bgmJacketMap = {};
    try {
      (typeof RHYTHM_SONGS !== 'undefined' && Array.isArray(RHYTHM_SONGS) ? RHYTHM_SONGS : []).forEach(song => {
        if (!song || !song.bgmTrackId || bgmJacketMap[song.bgmTrackId]) return;
        if (typeof rhythmSongReleased === 'function' && !rhythmSongReleased(song.songId)) return;
        const src = typeof rhythmSongArtThumbSrc === 'function' ? rhythmSongArtThumbSrc(song) : '';
        if (src) bgmJacketMap[song.bgmTrackId] = src;
      });
    } catch (_) { /* 絵が無くても、曲の名前で選べる */ }
  }
  if (bgmJacketMap[trackId]) return bgmJacketMap[trackId];
  // 全編だけ・ショートだけがモンヒロビートにある曲は、同じ曲のもう片方のジャケットを使う
  const base = String(trackId || '').replace(/_(short|full|beat)$/, '');
  return bgmJacketMap[base] || bgmJacketMap[`${base}_short`] || bgmJacketMap[`${base}_beat`] || '';
};
function BgmArt({ trackId, spin = false }) {
  const jacket = bgmJacketOf(trackId);
  if (jacket) return <span className="mhs-art" aria-hidden="true"><img src={jacket} alt="" loading="lazy" decoding="async" draggable={false}/></span>;
  const art = BGM_DISC_ART[BGM_TRACK_DISC[trackId]] || BGM_DISC_ART.stage;
  return <span className={`mhs-art is-disc${spin ? ' is-spin' : ''}`} aria-hidden="true"><BgmPlacePic src={art}/></span>;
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
  const turn = useRef(0);
  const stop = () => { turn.current += 1; setTrial({ id: null, state: 'off' }); if (Audio_.previewingKey()) Audio_.stopPreview(true); };
  const start = async (id) => {
    const mine = ++turn.current;
    if (muted || !(volume > 0)) { setTrial({ id, state: 'quiet' }); return; }
    setTrial({ id, state: 'load' });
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

const BGM_PICK_FILTERS = Object.freeze([
  { id: 'all', label: '全て' },
  { id: 'game', label: 'ゲーム' },
  { id: 'jacket', label: 'ジャケット' },
]);

// 1つの場面の曲を選ぶ。上に選んでいる曲を大きく、下にジャケットの棚
function BgmScenePicker({ scene, sceneLabel, current, muted, volume, onDecide, onBack }) {
  const fallback = DEFAULT_BGM_ARRANGEMENT[scene];
  const [pick, setPick] = useState(current);
  const [filter, setFilter] = useState('all');
  const [word, setWord] = useState('');
  const { trial, start, stop } = useBgmTrial({ muted, volume });
  // いまの曲とデフォルトの曲を棚の先頭に置く
  const tracks = useMemo(() => {
    const list = bgmListedTracks();
    const first = [current, fallback].filter((id, i, all) => BGM_TRACK_BY_ID[id] && all.indexOf(id) === i);
    return [...first.map(id => BGM_TRACK_BY_ID[id]), ...list.filter(track => !first.includes(track.id))];
  }, [current, fallback]);
  const key = word.trim().toLowerCase();
  const shown = tracks.filter(track => (filter === 'all' || (filter === 'jacket') === !!bgmJacketOf(track.id)) && (!key || track.name.toLowerCase().includes(key)));
  const playing = trial.id === pick && (trial.state === 'play' || trial.state === 'load');
  const note = trial.id === pick && trial.state === 'quiet' ? (muted ? '消音中です' : 'BGMの音量が0です')
    : trial.id === pick && trial.state === 'fail' ? '読み込めませんでした'
    : trial.id === pick && trial.state === 'load' ? '読み込み中'
    : trial.id === pick && trial.state === 'play' ? '試し聴き中'
    : pick === fallback ? 'デフォルトの曲' : '';
  const choose = (id) => { setPick(id); if (id === pick && playing) stop(); else void start(id); };
  return (
    <div className={`${SCREEN_SHELL_CLASS} mhs-shell`} data-bgm-picker={scene}>
      <ScreenHead title={sceneLabel} onBack={() => { stop(); onBack(); }} backLabel="場面へ戻る"/>
      <div className="mhs-pick">
        <div className="mhs-stage">
          <BgmArt trackId={pick} spin={trial.id === pick && trial.state === 'play'}/>
          <div className="mhs-stage-side">
            <small data-bgm-trial-state={trial.state} className={playing ? 'is-on' : ''}>{note || '\u00a0'}</small>
            <b>{bgmTrackName(pick)}</b>
            <PlateButton thin wide data-bgm-trial onClick={() => (playing ? stop() : void start(pick))}>{playing ? '■ 止める' : '▶ 試し聴き'}</PlateButton>
          </div>
          <PlateButton wide className="mhs-decide" data-bgm-decide disabled={pick === current} onClick={() => onDecide(pick)}>{pick === current ? 'いまの曲' : 'この曲にする'}</PlateButton>
        </div>
        <div className="mhs-shelf">
          <div className="mhs-find">
            <SegSwitch items={BGM_PICK_FILTERS} value={filter} onChange={setFilter}/>
            <input type="search" value={word} onChange={e => setWord(e.target.value)} placeholder="曲名" aria-label="曲名で探す"/>
          </div>
          <div className="mhs-scroll" data-bgm-shelf>
            {shown.length ? <div className="mhs-jackets">{shown.map(track => (
              <button key={track.id} type="button" data-bgm-track={track.id} aria-pressed={track.id === pick} onClick={() => choose(track.id)}>
                <BgmArt trackId={track.id}/>
                <span>{track.name}</span>
                {track.id === current ? <em>いまの曲</em> : track.id === fallback ? <em className="is-default">デフォルト</em> : null}
              </button>
            ))}</div> : <ScreenEmpty emoji="" lines={['その名前の曲はありません', 'ほかの言葉で探してください']}/>}
          </div>
        </div>
      </div>
    </div>
  );
}

function BgmArrangeStone({ categories, battleModes, toggles, arrangement, onChange, onReset, muted, volume, titleArtUrl, backLabel, onClose }) {
  const [tab, setTab] = useState('basic');
  const [scene, setScene] = useState(null); // { id, label }
  const [askReset, setAskReset] = useState(false);
  const scroller = useRef(null);
  const place = useRef(0); // 曲えらびから戻った時に、見ていた所へ戻す
  React.useLayoutEffect(() => { if (!scene && scroller.current) scroller.current.scrollTop = place.current; }, [scene]);
  const open = (id, label) => { place.current = scroller.current ? scroller.current.scrollTop : 0; setScene({ id, label }); };
  const changed = (id) => arrangement[id] !== DEFAULT_BGM_ARRANGEMENT[id];
  if (scene) return (
    <StoneFullScreen label={`${scene.label}の曲`} data-bgm-studio="pick">
      <BgmScenePicker key={scene.id} scene={scene.id} sceneLabel={scene.label} current={arrangement[scene.id]} muted={muted} volume={volume} onBack={() => setScene(null)}
        onDecide={(id) => {
          // 試し聴きを先に止めてから曲を入れ、そのあとで場面の曲へ戻す(前の曲が一瞬鳴る・2つ重なる、を防ぐ)
          Audio_.stopPreview(false); onChange(scene.id, id); setScene(null); setTimeout(() => Audio_.stopPreview(true), 0);
        }}/>
    </StoneFullScreen>
  );
  const category = categories.find(item => item.id === tab) || categories[0];
  const sceneButton = (kind, id, name, fullName = name) => (
    <button key={id} type="button" className={`mhs-${kind}${changed(id) ? ' is-own' : ''}`} data-bgm-scene={id} aria-label={`${fullName}の曲を選ぶ。いまは${bgmTrackName(arrangement[id])}`} onClick={() => open(id, fullName)}>
      {kind === 'place' && (id === 'title' && titleArtUrl ? <ShrunkArt src={titleArtUrl} maxHeight={420} className="mhs-place-bg is-title"/> : <BgmPlacePic className="mhs-place-bg" src={BGM_DISC_ART[BGM_SCENE_ART[id]] || BGM_DISC_ART.plaza}/>)}
      <BgmArt trackId={arrangement[id]}/>
      <span className="mhs-words"><b>{name}</b><small>{bgmTrackName(arrangement[id])}</small></span>
    </button>
  );
  return (
    <StoneFullScreen label="BGMアレンジ" data-bgm-studio="scenes">
      <div className={`${SCREEN_SHELL_CLASS} mhs-shell`}>
        <ScreenHead title="BGMアレンジ" onBack={onClose} backLabel={backLabel}/>
        <div className="mhs-board">
          <ScreenTabs items={categories.map(item => ({ id: item.id, label: item.label }))} value={category.id} onChange={(id) => { setTab(id); place.current = 0; if (scroller.current) scroller.current.scrollTop = 0; }}/>
          <div className="mhs-scroll" ref={scroller}>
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
        footer={<><ModalSheetButton back onClick={() => setAskReset(false)}>キャンセル</ModalSheetButton><ModalSheetButton kind="danger" data-bgm-reset-ok onClick={() => { onReset(); setAskReset(false); }}>戻す</ModalSheetButton></>}>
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
            <p className="mhs-caption"><b>{shown.label}</b><small style={JA_LABEL_STYLE}>{jaWrap(shown.desc)}</small></p>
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
      {children || <span aria-hidden="true" className="mhr-seal"><GameMark id={mark} size={20}/></span>}
      <span className="mhs-words"><b>{label}</b>{now ? <small>{now}</small> : null}</span>
    </button>
  );
}
const SETTINGS_BGM_PEEK = Object.freeze([['home', 'HOME'], ['battle', 'バトル'], ['market', 'マーケット']]);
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
    <section className="mhs-sec"><h3>音</h3>
      <SettingsTile className="is-bgm" label="BGMアレンジ" now="場面の曲を選ぶ" onClick={actions.bgm}>
        <span className="mhs-peek" aria-hidden="true">{SETTINGS_BGM_PEEK.map(([id, name]) => <i key={id}><BgmArt trackId={g.arrangement ? g.arrangement[id] : ''}/><small>{name}</small></i>)}</span>
      </SettingsTile>
      <SettingsTile mark="sound" label="音量設定" now={g.muted ? '消音中' : `BGM ${g.bgmVolume}・効果音 ${g.seVolume}`} onClick={actions.audio}/>
    </section>
    <section className="mhs-sec is-two"><h3>見た目</h3>
      {art(g.titleArt, resolveTitleArt(g.titleArt), TITLE_ART_OPTIONS, 'タイトル画像アレンジ', titleArtSrc(g.titleArt, shape), actions.titleArt, { 'data-open-title-art': '' })}
      {art(g.homeArt, resolveHomeArt(g.homeArt), HOME_ART_OPTIONS, 'ホーム画面アレンジ', homeArtSrc(g.homeArt, shape), actions.homeArt, { 'data-open-home-art': '' })}
      <SettingsTile mark="brush" label="画面テーマ" onClick={actions.theme} data-open-screen-theme=""/>
      <SettingsTile mark="day" label="時間帯と時計" onClick={() => onOpenPage('time')}/>
    </section>
    <section className="mhs-sec is-two"><h3>遊びやすさ</h3>
      <SettingsTile mark="attack" label="バトル設定" onClick={() => onOpenPage('battle')} data-open-battle-settings=""/>
      <SettingsTile mark="talk" label="助手の表示" onClick={() => onOpenPage('assistant')} data-open-assistant-settings=""/>
      <SettingsTile mark="smart" label="ヘルプ" onClick={actions.help}/>
      <SettingsTile mark="warn" label="更新のお知らせ" onClick={() => onOpenPage('notice')} data-open-notice-settings=""/>
    </section>
    <section className="mhs-sec is-two"><h3>データ</h3>
      <SettingsTile mark="save" label="データ引き継ぎ" onClick={actions.backup}/>
      <SettingsTile mark="down" label="ダウンロード" onClick={() => onOpenPage('download')} data-open-asset-download=""/>
      <SettingsTile mark="turn" label="ゲームを更新" onClick={actions.update} disabled={updateDisabled}/>
      {showHomeScreenGuide && <SettingsTile mark="phone" label="ホーム画面に追加" onClick={actions.homeScreen} data-open-home-screen-guide=""/>}
    </section>
  </>;
}
