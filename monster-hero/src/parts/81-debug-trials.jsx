// ===== 確認待ちの試作(デバッグ設定のいちばん上・2026-10-16 社長「新しいのを確認するのも分かりやすくしないと探すのが大変すぎる」) =====
// 社長に iPhone で確かめてほしい試作だけを、デバッグ設定を開いてすぐの所に並べる。
// ★試作を足すときは DEBUG_TRIALS に1行足すだけ。並び・NEW の印・入/切のボタン・いまの状態は下の部品が作る。
//   ・added … 足した日(JST・'YYYY-MM-DD')。新しいものほど上
//   ・key / on … 入/切を覚える localStorage のキーと「入」の値(切はキーを消す)。試作の本体が読むキーと同じにする
//   ・title / note / when … 名前・何が変わるか1行・いつから効くか
// ★確認が済んで既定に入れたら、その行を消す(一覧から外す)。キーそのものは本体の決まりのとおり残す(SAVE_DATA.md)。
// NEW の印は「まだ一度も入/切を押していない試作」に付く(押した試作は mh_debug_trials_seen_v1 に覚える)。
// デバッグ専用(更新履歴・ヘルプに載せない)。判定・セーブデータの中身には触らない
const DEBUG_TRIALS = [
  // 2026-12-13 社長の選択「社長だけで試す」(窓口より)。ビートクエストは公開しない(公開の印 BEAT_QUEST_RELEASE は切ったまま)。
  // 見る印 mh_beat_quest_preview_proto を '1' にするか消すかだけ(読むのは 80-screen-rhythm-quest.jsx の beatQuestPreviewOn)
  { id: 'beat_quest_preview', added: '2026-12-13', area: 'モンヒロビート', key: 'mh_beat_quest_preview_proto', on: '1',
    title: '🎵 ビートクエストを試す',
    note: 'モンヒロビートに「BEAT QUEST」の入口が出て、体験版を公開した時と同じ形で遊べます(武器を持った姿・アビリティも出ます)。切にすると入口が消えます(遊んだ記録は残ります)',
    when: 'モンヒロビートを開き直したときから' },
  // 2026-10-27 モンスターノーツのかくつきの犯人さがし。1曲の中のモンスターノーツごとに演出を1つずつ止め、止めた物を記録(stats.mon の i.ab)に控える。
  // 同じキーの値 '1' と '2'。どちらも見た目と音だけで、判定・スコア・ライフ・能力の効き目は変わらない
  { id: 'rhythm_mon_ab1', added: '2026-10-27', area: 'モンヒロビート', key: 'mh_rhythm_mon_ab_v1', on: '1',
    title: '🎵 モンスターノーツのかくつき調べ(1)',
    note: 'モンスターノーツを取ったときの演出を、1回目は跳ね・2回目は能力名・3回目は光の輪だけ出さず、4回目はいつもどおりにします。マスモン4体で遊ぶと、どの回にかくついたかが記録に残ります',
    when: '次の演奏から' },
  { id: 'rhythm_mon_ab2', added: '2026-10-27', area: 'モンヒロビート', key: 'mh_rhythm_mon_ab_v1', on: '2',
    title: '🎵 モンスターノーツのかくつき調べ(2)',
    note: 'モンスターノーツを取ったときの演出を、1回目は金色の光・2回目は音・3回目はカットインだけ出さず、4回目は全部出しません。マスモン4体で遊ぶと、どの回にかくついたかが記録に残ります',
    when: '次の演奏から' },
  // 2026-10-16 社長「モンスターノーツでかくつくの直ってない」。見た目は変わらない。入と切で同じ曲を1回ずつ遊ぶと、記録(stats.mon)で比べられる
  { id: 'rhythm_mon_layers', added: '2026-10-16', area: 'モンヒロビート', key: 'mh_rhythm_mon_layers_v1', on: 'on',
    title: '🎵 モンスターノーツのかくつきの手当て',
    note: 'モンスターノーツを取ったときに大きくなる両サイドのマスモンと光の輪を、曲の前から用意しておきます(見た目は変わりません)。入と切で同じ曲を1回ずつ遊ぶと、どちらがかくつかないかを記録で比べられます',
    when: '次の演奏から' },
  // 2026-12-22 社長「いまだにモンスターノーツ取るとかくつくとこがある」。直しは既定で入っている。これは前の動きへ戻して記録(stats.mon の i.st)で比べる口
  { id: 'rhythm_mon_steady', added: '2026-12-22', area: 'モンヒロビート', key: 'mh_rhythm_mon_steady_v1', on: 'off',
    title: '🎵 モンスターノーツのかくつきの直しを止める',
    note: 'モンスターノーツを取った瞬間に新しい物を作らない直し(2026年12月22日・いつもは入っています)を止めて、前の動きに戻します。見た目は変わりません。同じ曲を1回ずつ遊ぶと、どちらがかくつかないかを記録で比べられます',
    when: '次の演奏から' },
  // 2026-12-22 社長の決定「ふちのならしは、切って自前でならす」。既定は新しいほう。これは前のならし方(ブラウザの機能)へ戻して見比べる口(読むのは rhythmEdgeMsaa)
  { id: 'rhythm_edge_msaa', added: '2026-12-22', area: 'モンヒロビート', key: 'mh_rhythm_edge_aa_v1', on: 'msaa',
    title: '🎵 ノーツのふちのならし方を前に戻す',
    note: 'ノーツや帯のふちのギザギザを消すやり方を、2026年12月22日より前に戻します(前のほうが重く、メモリも多く使います)。ふちに段や線が見えたときに、切り替えて見比べてください。判定・スコアは変わりません',
    when: '次の演奏から' },
  // 2026-12-22 社長の選択「A+C 重なりと形」。見やすい視点は SINGULARITY と同時に公開するまで、この口からだけ見られる(読むのは rhythmClearViewActive)
  { id: 'rhythm_clear_view', added: '2026-12-22', area: 'モンヒロビート', key: 'mh_rhythm_easy_view_proto_v1', on: 'on',
    title: '🎵 見やすい視点',
    note: '空中の面にガラスの厚みと床に落ちる影が付き、地上のノーツは床に寝た板、空中のノーツは厚みのある塊になります。地上と空中のあいだを上がり下りするスライドには、床から立ち上がる坂が付きます。道の形・ノーツの位置・速さ・判定・スコアは変わりません。空中のノーツが出る譜面を、見た目「月蝕」か「月蝕（固定）」で遊ぶと見られます(傾きと視点の動きは止まります)',
    when: '次の演奏から' },
  { id: 'bgm_light', added: '2026-10-16', area: '音', key: 'mh_bgm_light_v1', on: 'on',
    title: '🔊 場面のBGMを軽く持つ',
    note: 'タイトル・ホーム・バトルなどの BGM を軽くして(少しこもることがあります)、持つ曲を2本までにします。長く遊んだときのメモリ不足の手当てです。モンヒロビートの曲・効果音は変わりません',
    when: '次に BGM が切り替わったときから' },
  { id: 'rhythm_floor3d', added: '2026-10-16', area: 'モンヒロビート', key: 'mh_rhythm_floor3d_proto_v1', on: 'on',
    title: '🎵 床と空中の見た目',
    note: '地上のノーツを道の床に平たく貼り付け、空中のノーツを厚みのある箱にして床に影を落とします。判定の位置・時刻・指の扱いは変わりません',
    when: '次の演奏から' },
  // 試作2(同じキーの別の値。入れると試作1は切になる・切はどちらもキーを消す)
  { id: 'rhythm_floor3d2', added: '2026-10-16', area: 'モンヒロビート', key: 'mh_rhythm_floor3d_proto_v1', on: 'on2',
    title: '🎵 床と空中の見た目(試作2)',
    note: '色を抜いても高さで見分けられるように、空中のノーツの真下の床に濃い影と白い導線を出し、箱を宙に立てます。空中スライドは床の影と帯の下の薄い幕で浮いたリボンにします。判定は変わりません',
    when: '次の演奏から' },
  // 試作3(2026-10-16 社長「全然だめだね。もっと立体感出せないの？」)。同じキーの値 on3
  { id: 'rhythm_floor3d3', added: '2026-10-16', area: 'モンヒロビート', key: 'mh_rhythm_floor3d_proto_v1', on: 'on3',
    title: '🎵 床と空中の見た目(試作3・立体)',
    note: '空中の層を道と同じ遠近のガラスの床として見せ、道の両端に床と空中をつなぐ柱を立てます。空中のノーツは厚い立方体、空中スライドは厚みのある管に。床にはっきりした影。色・判定は変わりません',
    when: '次の演奏から' },
  // 案3の2段目(2026-10-16)。同じキーの値 c3b。道の遠近と押す場所の計算を一緒に替える
  { id: 'rhythm_floor3d_c3b', added: '2026-10-16', area: 'モンヒロビート', key: 'mh_rhythm_floor3d_proto_v1', on: 'c3b',
    title: '🎵 空中の見た目(案3+カメラを寝かせる)',
    note: '案3の見た目に加えて、カメラを寝かせて道を奥へ深くします(遠くのノーツは小さく、手前で速く近づきます)。押す場所も同じ計算でそろって変わるので、見た目と押す場所はずれません。判定の時刻・色は変わりません',
    when: '次の演奏から' },
  // 案3の1段目(2026-10-16 社長「案3までやる」)。同じキーの値 c3。2段目(カメラを寝かせる)はこのあと
  { id: 'rhythm_floor3d_c3', added: '2026-10-16', area: 'モンヒロビート', key: 'mh_rhythm_floor3d_proto_v1', on: 'c3',
    title: '🎵 空中の見た目(案3・明るい板と光の帯)',
    note: '空中のタップを明るく薄い板と光る縁に、空中スライドを白い芯から手の色がにじむ半透明の光の帯にします(参考動画の見やすさに寄せた見た目)。地上と道は今のまま。色・判定は変わりません',
    when: '次の演奏から' },
  // 段階A(値 a3d)は 2026-10-17 に普通の設定「空中のノーツの見た目」へ移した(RHYTHM_SKY_NOTE_LOOK)ので、ここから外した
];
const DEBUG_TRIALS_SEEN_KEY = 'mh_debug_trials_seen_v1';
// タクティクスのヘイト・モンスターのタイプ表記(表と式は 32-tactics-units.jsx)。2026-10-18 に公開し、試作の一覧から外した。
// いまは公開の印 RELEASE_FLAGS.tacticsHate だけで決まる(試作のときのキー mh_tactics_hate_proto_v1 / mh_monster_type_proto_v1 は読まない・消さない)
const tacticsHateProtoOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.tacticsHate === true;
const monsterTypeProtoOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.tacticsHate === true;
const debugTrialRead = (trial) => { try { return typeof localStorage !== 'undefined' && localStorage.getItem(trial.key) === trial.on; } catch (e) { return false; } };
const debugTrialWrite = (trial, on) => { try { if (on) localStorage.setItem(trial.key, trial.on); else localStorage.removeItem(trial.key); } catch (e) {} return debugTrialRead(trial); };
const debugTrialsSeen = () => { try { const v = JSON.parse(localStorage.getItem(DEBUG_TRIALS_SEEN_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch (e) { return []; } };
const debugTrialsMarkSeen = (id) => { try { const seen = debugTrialsSeen(); if (!seen.includes(id)) localStorage.setItem(DEBUG_TRIALS_SEEN_KEY, JSON.stringify([...seen, id].slice(-100))); } catch (e) {} };
// まだ押していない(NEW)ものを上、そのあと足した日の新しい順
const debugTrialsOrdered = (seen) => DEBUG_TRIALS.map((t, i) => ({ t, i, fresh: !seen.includes(t.id) }))
  .sort((a, b) => (Number(b.fresh) - Number(a.fresh)) || String(b.t.added).localeCompare(String(a.t.added)) || (a.i - b.i)).map((x) => ({ ...x.t, fresh: x.fresh }));

// 画面の高さの数字を、写真1枚で読めるように全部並べる。送信も保存もしない
const screenHeightRead = () => {
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;width:1px;visibility:hidden;pointer-events:none'; document.body.appendChild(box);
  const px = (v) => { box.style.height = '0px'; box.style.height = v; return Math.round(box.getBoundingClientRect().height * 10) / 10; };
  const fill = window.__mhFill || null, vv = window.visualViewport, ua = navigator.userAgent || '';
  const out = {
    端末: `${window.screen.width}×${window.screen.height}`, innerHeight: fill ? fill.raw() : window.innerHeight, 見える範囲: vv ? Math.round(vv.height * 10) / 10 : '-', clientHeight: document.documentElement.clientHeight,
    ...Object.fromEntries(['svh', 'dvh', 'lvh', 'vh'].map((u) => [u, px(`100${u}`)])), // 測るだけ(配置には使わない)
    上の余白: px('env(safe-area-inset-top)'), 下の余白: px('env(safe-area-inset-bottom)'), ゲームの高さ: Math.round(document.body.getBoundingClientRect().height * 10) / 10, ずれ: `${Math.round(window.scrollY)} / ${vv ? Math.round(vv.offsetTop) : '-'}`,
  };
  box.remove();
  const ver = (/OS (\d+(?:_\d+)*) like Mac/.exec(ua) || [])[1], saf = (/Version\/([\d.]+)/.exec(ua) || [])[1];
  return { rows: Object.entries(out), app: mhIsIosHomeScreenApp(), on: !!(fill && fill.on), os: `iOS ${ver ? ver.replace(/_/g, '.') : '-'} / Safari ${saf || '-'}`, log: fill ? fill.log.map((x) => `${x.at}秒 ${x.size}`) : [],
    gap: Math.max(0, Math.min(120, window.screen.height - (fill ? fill.raw() : window.innerHeight))) };
};
function ScreenHeightPanel() {
  const [open, setOpen] = useState(false), [taps, setTaps] = useState(0), [, setTick] = useState(0);
  useEffect(() => { if (!open) return undefined; const id = setInterval(() => setTick((n) => n + 1), 1000); return () => clearInterval(id); }, [open]);
  const start = <button type="button" data-screen-height-open onClick={() => { setTaps(0); setOpen(true); }} className="mt-2 min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black text-slate-200 active:scale-95">画面の高さを測る(写真を1枚とって送ってください)</button>;
  if (!open) return start;
  const m = screenHeightRead(), tall = window.innerHeight > window.innerWidth, h = Math.round(document.body.getBoundingClientRect().height), below = tall && !m.on ? Math.min(70, Math.max(0, window.screen.height - h)) : 0;
  // 目盛りは画面の下の端(端末の本当の高さ)から数える。直しが切の時は、測られた高さの外へはみ出して置き、そこが描かれる・押せるかも同じ写真で分かるようにする
  return <>{start}{ReactDOM.createPortal(
    <div data-screen-height-sheet role="dialog" aria-label="画面の高さ" className="fixed inset-0 bg-slate-950 text-white" style={{ zIndex: 200000 }}>
      <div className="absolute inset-x-0 px-4" style={{ top: 'calc(env(safe-area-inset-top) + 8px)' }}>
        <div className="flex items-center justify-between gap-2"><b className="text-[15px]">画面の高さ</b><button type="button" data-screen-height-close onClick={() => setOpen(false)} className="min-h-[44px] rounded-xl border border-white/30 px-5 text-[13px] font-black">閉じる</button></div>
        <p className="text-[12px] font-bold text-lime-200">アイコンから: {m.app ? 'はい' : 'いいえ'} / 下まで使う: {m.on ? '入' : '切'} / {m.os}</p>
        <dl className="mt-1 grid grid-cols-2 gap-x-4 text-[13px] font-bold leading-6">{m.rows.map(([k, v]) => <div key={k} data-screen-height-row={k} className="flex justify-between border-b border-white/15"><dt className="text-slate-300">{k}</dt><dd className="font-mono">{v}</dd></div>)}</dl>
        <p data-screen-height-log className="mt-1 text-[11px] font-bold text-slate-300">開いてからの大きさ: {m.log.join(' → ') || '-'}</p>
      </div>
      <div className="absolute inset-x-0" style={{ bottom: -below, height: 140 }}>
        {[[100, 140, '#334155'], [81, 100, '#0369a1'], [47, 81, '#15803d'], [34, 47, '#b45309'], [0, 34, '#be123c']].map(([a, b, c]) => <div key={a} className="absolute inset-x-0 flex items-center px-3 text-[12px] font-black" style={{ bottom: a, height: b - a, background: c }}>下から {a}〜{b}</div>)}
        <button type="button" data-screen-height-tap onClick={() => setTaps((n) => n + 1)} className="absolute right-3 rounded-lg bg-white px-3 text-[12px] font-black text-slate-900" style={{ bottom: 36, height: 44 }}>ここを押す: {taps}回</button>
        <i className="absolute inset-x-0 bottom-0 bg-yellow-300" style={{ height: 3 }}/>
      </div>
    </div>, document.body)}</>;
}

// 「全部切」はここに登録された試作だけ。設定・計測・記録は対象に含めない。
const DEBUG_TRIAL_HINTS = {
  beat_quest_preview:'体験版の入口を表示。切にしても記録は残ります。',
  rhythm_mon_ab1:'跳ね・能力名・光の輪を順に省き、4回目は通常です。',
  rhythm_mon_ab2:'金の光・音・カットインを順に省き、4回目は全て省きます。',
  rhythm_mon_layers:'マスモンと光の輪を演奏前に用意します。',
  rhythm_mon_steady:'演出の先読みの改善を止め、以前の動きに戻します。',
  rhythm_edge_msaa:'ふちの処理を以前の重い方式に戻します。判定は同じです。',
  rhythm_clear_view:'月蝕で視点を止め、空中の厚み・影と坂を表示します。',
  bgm_light:'場面の曲を軽くして2曲まで保持。演奏と効果音は同じです。',
  rhythm_floor3d:'地上は平らな板、空中は影のある箱で表示します。',
  rhythm_floor3d2:'空中の箱に影と白い線、スライドに幕を付けます。',
  rhythm_floor3d3:'ガラスの床と柱、空中に立方体と管を表示します。',
  rhythm_floor3d_c3b:'案3の視点を寝かせ、押す位置も合わせます。',
  rhythm_floor3d_c3:'空中は光る板、スライドは半透明の光の帯にします。',
};
// 別画面の「試す」も同じ保存値を読む。既定の表示設定や計測スイッチは含めない。
function debugOtherTrials() {
  return [
    ['HELL を試す',RHYTHM_HELL_PREVIEW_KEY,'MASTER クリアで HELL が開き、初回にお話と説明が出ます。'],
    ['SINGULARITY を試す',RHYTHM_SINGULARITY_PREVIEW_KEY,'MASTER をクリアした曲で SINGULARITY が選べます。'],
    ['新しいホームを見る',HOME_REFRESH_PREVIEW_KEY,'次の起動から新しいホームを表示します。'],
    ['ビートダンジョン',RHYTHM_DUNGEON_PREVIEW_KEY,'モード選びにダンジョンの入口が出ます。'],
    ['ビートダンジョンのお話を見る',RHYTHM_DUNGEON_STORY_PREVIEW_KEY,'ホームにお話が届き、回想とダンジョン内に表示されます。'],
    ['ダンジョンの違う遊びを見る',RHYTHM_DUNGEON_V2_PREVIEW_KEY,'次の挑戦から分かれ道・呪いの階・新しい強化が出ます。'],
    ['ダンジョンのハクスラの追加を見る',RHYTHM_DUNGEON_HS_PREVIEW_KEY,'装備の画面に図鑑が出ます。'],
    ['ダンジョンの新しい階の数を見る',RHYTHM_DUNGEON_SHORT_PREVIEW_KEY,'各級 3・3・5・5 階で各階3曲から選択。記録・ランキング対象外です。'],
  ].map(([title,key,hint])=>({title,key,hint,id:key,on:'1',extra:true}));
}
function DebugPreviewSwitch({storageKey,on,set,pick,detail}) {
  const [open,setOpen]=useState(false);
  const trial=debugOtherTrials().find(t=>t.key===storageKey);
  return <>
    <div className="flex items-center gap-2">
      <button type="button" className="min-h-[44px] flex-1 text-left text-sm font-bold" aria-expanded={open} onClick={()=>setOpen(!open)}>{trial.title} {open?'▴':'▾'}</button>
      <button type="button" role="switch" aria-label={trial.title} aria-checked={on} {...{[pick]:on?'off':'on'}} onClick={()=>set(!on)}
        className={'min-h-[44px] shrink-0 rounded-xl px-4 text-sm font-black '+(on?'bg-lime-400 text-slate-950':'bg-slate-700 text-white')}>{on?'入':'切'}</button>
    </div>
    {open && <p className="text-[13px] text-slate-200">{trial.hint}{detail}</p>}
  </>;
}
function DebugTrialsPanel() {
  const nav = React.useContext(DebugNavigation);
  const [hint,setHint] = useState('');
  const list = debugTrialsOrdered(debugTrialsSeen());
  const preview = list.find(trial=>trial.id==='beat_quest_preview');
  const canReset = trial => trial.id === 'beat_quest_preview' && typeof BeatQuestResetButton === 'function' && debugTrialRead(trial);
  const enabled = debugTrialRead(preview);
  const resetPage = nav.page==='reset';
  return <section data-debug-trials style={{display:'contents'}}>
    <DebugTool page="device" name="画面の高さを測る"><ScreenHeightPanel/></DebugTool>
    <DebugTool page="device" name="モンサクの試合の重さ">{typeof MsxBoutPerfPanel === 'function' && <MsxBoutPerfPanel/>}</DebugTool>
    {nav.page==='active' && nav.extras.map(trial=>
      <div className="rounded-xl bg-slate-900 p-2" key={trial.id}>
        <div className="flex items-center gap-2">
        <button className="flex-1 text-left font-bold" aria-expanded={hint===trial.id} onClick={()=>setHint(hint===trial.id?'':trial.id)}>{trial.title} {hint===trial.id?'▴':'▾'}</button>
        <button className="rounded-xl bg-lime-400 px-4 font-bold text-slate-950" aria-label={trial.title} role="switch" aria-checked="true" onClick={()=>nav.toggle(trial,false)}>入</button>
        </div>
        {hint===trial.id && <p className="text-slate-300">{trial.hint}</p>}
      </div>)}
    {list.map(trial=>{
      const on=debugTrialRead(trial), title=trial.title.replace(/^\S+ /,'');
      const page=trial===preview?'quest':trial.added<'2026-10-29'?'old':'trials';
      const visible=nav.page==='active'?on:nav.page===page || (resetPage && trial===preview && !on);
      return <div key={trial.id} hidden={!visible} data-tool={title} data-location={page} data-aliases={trial.area==='モンヒロビート'?'モンヒロビート モンビー':''}
        data-debug-trial={trial.id} data-debug-trial-on={on?'1':'0'} data-debug-trial-new={trial.fresh?'1':undefined}
        className="rounded-xl border border-white/15 bg-slate-900 p-2" style={{order:trial===preview?-4:0}}>
        <div className="flex items-center gap-2">
          <button className="min-w-0 flex-1 text-left font-bold" aria-expanded={hint===trial.id} onClick={()=>setHint(hint===trial.id?'':trial.id)}>
            {title} {trial.fresh && <span data-debug-trial-new-badge className="text-rose-300">新着</span>} {hint===trial.id?'▴':'▾'}
          </button>
          <button role="switch" aria-label={title} aria-checked={on} data-debug-trial-set={on?'off':'on'} data-debug-trial-state
            className={'shrink-0 rounded-xl px-4 font-black '+(on?'bg-lime-400 text-slate-950':'bg-slate-700 text-white')}
            onClick={()=>nav.toggle(trial,!on)}>{on?'入':'切'}</button>
        </div>
        {hint===trial.id && <p className="text-slate-300">{DEBUG_TRIAL_HINTS[trial.id]}</p>}
      </div>;
    })}
    <DebugTool page="quest" name="ビートクエストを開く" order={-3}>
      <button className={DEBUG_PLATE+' disabled:opacity-60'} disabled={!enabled} onClick={nav.onQuest}>ビートクエストを開く</button>
    </DebugTool>
    <div data-tool="ビートクエストを最初からにする" data-aliases="ビークエ やり直す" data-location="reset" hidden={!resetPage && nav.page!=='quest'} style={{order:-2}} className="rounded-xl border border-rose-400/60 bg-rose-950/50 p-2">
      <div className="flex items-center justify-between gap-2" data-debug-beat-quest-reset>
        <strong>ビートクエスト</strong>
        {canReset(preview) ? <BeatQuestResetButton label="最初からにする"/> : <span>最初からにする</span>}
      </div>
      <p className="mt-1 text-rose-100">{enabled?'隊・物語・装備など、ビートクエストの記録だけを消します。':'「ビートクエストを試す」を入にしてください。'}</p>
    </div>
  </section>;
}

// 助手ライフの帯(ナカヨシ10)が「マーケットの1割引き」を引く受け口(2026-11-11)。ASSISTANT_LIFE_LINKS は 56-assistant-life-house.jsx の定義より後の並びでしか触れないので、ここ(並びの後ろ)に置く
if (typeof ASSISTANT_LIFE_LINKS !== 'undefined' && ASSISTANT_LIFE_LINKS) ASSISTANT_LIFE_LINKS.marketPerkToday = assistantMarketPerkToday;
