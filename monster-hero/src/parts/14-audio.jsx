const Audio_ = (() => {
  let Tone = null, ready = false, loading = null, started = false;
  let reverb = null, seBus = null;
  let audioCtx = null, bgmGain = null, masterOut = null, analyser = null, analyserData = null;
  // 動画(お知らせの予告動画など)を再生しているあいだ、ゲームの音を出口(masterOut)で絞る(2026-11-02 社長「BGMを止めて公開」)。
  // 曲は止めずに音量だけ0にするので、再生を終える・一時停止する・枠を閉じると、いま鳴っている曲がそのまま戻る
  let videoHold = false;
  // ツール「あつ～る」をゲームの上に開いているあいだ、音を全部止める(2026-12-11 社長の依頼)。
  //   BGM は videoHold と同じ出口(masterOut)で絞り、効果音(Tone の出口)は消音、タップ音は鳴らさない。閉じたら開く前に戻す
  let toolHold = false, toolHoldPrevToneMute = null;
  // AudioContextが「動いているつもりで止まっていないか」を見るための控え。
  // Androidでは state が running のままでも音が出なくなることがあり、state だけでは気づけない
  let ctxTimeMark = null, ctxRebuildCount = 0, toneLoadFailed = false;
  const buffers = new Map();
  const loadingBuffers = new Map();
  // 解いた音の大きさの数え(読み込み直しの記録に残す。メモリ不足の原因を探る手がかり)。
  //   decodedBytes … 起動してから解いた音の合計(手放して読み直した分も足していく) / decodedCount … 解いた回数
  let decodedBytes = 0, decodedCount = 0;
  const liveLongChunks = new Set(); // 区切って鳴らす曲の区切りの置き場(開いている曲の分だけ)
  const bufferBytes = (buffer) => { try { return Math.max(0, Math.floor(buffer.length * buffer.numberOfChannels * 4)); } catch (e) { return 0; } };
  // ★曲えらびの試聴と演奏で読んだ曲の音は、直近の数曲ぶんだけ持っておく(2026-09-27 の点検で見つけた)。
  //   解いた音は1曲で数十〜百MBあり、以前は一度読んだら二度と捨てなかったので、試聴しながら
  //   何曲も眺めるだけで数百MBに増え、iPhone ではメモリ不足で落ちる・発熱の原因になり得た。
  //   捨てても、次に読むときは通信のキャッシュが効くので、解き直すだけで済む。
  // ★場面のBGM(タイトル・ホーム・バトルなど)も同じ数え方に入れた(2026-10-10)。
  //   以前は「場面のBGMは持ち続ける」としていたが、バトルはWAVEや敵ごとに曲が変わり、長く周回するほど
  //   読んだ曲が増え続けた(クイックを2ウェーブ回すだけで3本→6本。1本は解くと約60MB)。
  //   iPhone の Safari がメモリ不足でタブを読み込み直し、「やっている最中に最初の画面へ戻る」ことがあった。
  //   いま鳴らしている曲・いまの場面の曲・演奏中の曲は捨てない(bufferInUse)。
  //   上限は、いまの場面+次の場面+少し前の2本ぶんで 4
  const SONG_BUFFER_KEEP = 4;
  // ★本数だけでなく、持つ大きさの合計にも上限を置く(2026-11-29「サクセスモードで BGM が鳴らなくなってる？」)。
  //   11/27 からの HOME の曲(Dear Santa)は解くと約74MB、タイトルの曲も約52MB あり、4本でも 200MB を超えた。
  //   スマホではその状態で次の大きい曲が解けず(メモリ不足)、モンサクのメインや大会の曲が鳴らないままになっていた
  //   (小さいトレーニングの曲・勝ちのジングルだけ鳴った)。いま使っている曲は捨てない
  const SONG_BUFFER_MAX_BYTES = 120 * 1048576;
  const songBufferOrder = [];
  // 長さによらず区切って鳴らした曲(ビートクエスト)の mp3 の中身。いちばん新しい1曲だけ(longEntryOf・場面の曲へ移ったら手放す)
  const forcedSongBytes = new Map();
  // ★場面のBGMを軽く持つ(2026-10-16 社長の決定「案1＋案2」・デバッグ設定の入/切で試す。既定は切)。
  //   きっかけ: 「クイックでオート無限を1時間ほどやっていたら、ホームに戻っていた」(iPhone のメモリ不足の読み込み直し)。
  //   ・案1 場面のBGMだけ、解いたあと 24kHz に落として元を捨てる(1本あたり約半分)
  //   ・案2 場面のBGMは「いま鳴っている1本＋直前(または次)の1本」だけ持つ
  //   鳴らし方(AudioBuffer を Web Audio で鳴らす)は変えない(#2991 の <audio> は iPhone で無音になったため使わない)。
  //   モンヒロビートの曲(演奏・試聴)と効果音は対象外。軽くした音は鍵に '#light' を付けて別に持つので、
  //   同じファイルを演奏で読むときは、ふつうの音として別に解く(演奏が軽い音を使うことはない)
  const BGM_LIGHT_KEY = 'mh_bgm_light_v1';
  const BGM_LIGHT_RATE = 24000, BGM_LIGHT_KEEP = 2, BGM_LIGHT_SUFFIX = '#light';
  const bgmLightOn = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem(BGM_LIGHT_KEY) === 'on'; } catch (e) { return false; } };
  const sceneBufferKey = (src) => (bgmLightOn() ? src + BGM_LIGHT_SUFFIX : src);
  const lightOrder = [];
  // 解いた音を BGM_LIGHT_RATE で描き直す(OfflineAudioContext)。できない環境・失敗はそのままの音を返す
  const lightenBuffer = (buffer) => new Promise((resolve) => {
    let settled = false;
    const finish = (b) => { if (settled) return; settled = true; resolve(b && b.length ? b : buffer); };
    try {
      const OAC = typeof window !== 'undefined' ? (window.OfflineAudioContext || window.webkitOfflineAudioContext) : null;
      if (!OAC || !buffer || buffer.sampleRate <= BGM_LIGHT_RATE) { finish(buffer); return; }
      const length = Math.max(1, Math.round(buffer.duration * BGM_LIGHT_RATE));
      const off = new OAC(buffer.numberOfChannels, length, BGM_LIGHT_RATE);
      const src = off.createBufferSource();
      src.buffer = buffer; src.connect(off.destination); src.start(0);
      off.oncomplete = (e) => finish(e && e.renderedBuffer);
      const p = off.startRendering();
      if (p && p.then) p.then(finish, () => finish(buffer));
    } catch (e) { finish(buffer); }
  });
  // previewRequest は試聴の「この呼び出しが今も最新か」を見るための番号。
  // 通常BGM(bgmRequest)と同じ役目で、読み込みを待っているあいだに止められたり
  // 押し直されたりした古い呼び出しが、あとから音を鳴らし始めるのを防ぐ
  let bgmSource = null, bgmSourceKey = null, bgmRequest = 0, previewSource = null, previewKey = null, previewRequest = 0;
  let jingleSource = null, jingleTimer = null;
  // 1回だけ流す曲(MFバトルカードの助手と対戦の曲の並び。2026-10-26)。{ key, onEnd, onFail }
  //   この曲だけ繰り返さずに流し、最後まで流れ終わったときだけ onEnd を呼ぶ(止めた・別の曲にした・裏へ回ったときは呼ばない)。
  //   読み込めなかったときは onFail。ほかの曲を鳴らしたら外れる(ほかの画面の曲には効かない)
  let bgmOnce = null;
  let currentKey = null, bgmVolumePct = 0, seVolumePct = 0, pageHidden = false;
  // ボタンのタップ音だけの口(2026-11-24 r1119-164 社長「モンビーだけタップ音ならない」→ 案B)。
  //   モンヒロビートの画面・助手ライフの裏クイック中は、裏のバトルの音を消すために seBus を0にしている。
  //   タップ音もその seBus を通っていたので一緒に消えていた。タップ音だけはこの uiBus を通し、保存してある効果音の音量に従わせる
  //   (超省エネの0は呼ぶ側 60-app.jsx が渡す)。裏のバトルの音は今までどおり seBus のまま
  let uiBus = null, uiSeVolumePct = 0;
  // 事件簿(ミステリーノベル)の専用の音量(2026-11-28 社長「読んでる最中に専用の音量設定がほしい」・台帳 r1126-116)。
  //   { bgm, se, amb, clock } はそれぞれ 0〜1 の倍率で、ゲーム全体の音量(曲・効果音)に掛ける。事件簿を閉じている間は null(1倍)。
  //   se は事件簿の1回の音(seBus)、amb は環境音(nvAmbBus)、clock は選択肢を待つ間のチクタク(nvClockBus)、bgm は曲
  let nvVol = null;
  const nvScale = (k) => (nvVol && Number.isFinite(nvVol[k]) ? Math.max(0, Math.min(1, nvVol[k])) : 1);
  let nvAmbBus = null, nvClockBus = null;
  let backgroundSeQuiet = false; // 裏の周回の効果音を止める印(下の setBackgroundSeQuiet)
  let enabled = false;
  // 音ゲーのBGM音量は、メインのBGM音量設定(対数カーブ・bgmGain)を経由させず独立させる。
  // ただし全体ミュート(タイトルの「音がオフです」)だけは共通で効かせる。
  // 稼働中のgainノードを覚えておき、ミュート切り替え時にまとめて反映する。
  const activeRhythmGains = new Set();
  // 演奏で鳴らしている曲の音(直近の曲を捨てるときに、鳴らしている最中のものは残すため)
  const rhythmBuffersInUse = new Set();
  const applyRhythmMute = () => { activeRhythmGains.forEach(entry => { entry.node.gain.value = enabled ? entry.raw : 0; }); };

  const load = () => {
    if (ready) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res) => {
      if (typeof window !== 'undefined' && window.Tone) { Tone = window.Tone; res(); return; }
      if (typeof document === 'undefined') { res(); return; }
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js';
      // 完全性検証(KI-009)。ハッシュは 2026-11-15 に実ファイルから求め、cdnjs 公式の SRI と一致を確認した。
      // 中身が差し替わっていたら読み込み失敗(s.onerror)として扱い、音が出ないだけで進行は止めない。
      s.integrity = 'sha384-c6Uo4N9c3SOEigMVzP6IshUG1wQ5uMp3xeoQFiHWAQ86joWdgyajkvopySyKy/Z6';
      s.crossOrigin = 'anonymous';
      s.onload = () => { Tone = window.Tone; res(); };
      s.onerror = () => { toneLoadFailed = true; res(); };
      document.head.appendChild(s);
    }).then(async () => {
      if (!Tone) { toneLoadFailed = true; return; }
      try {
        // ★内部の時計の目覚めを 1秒に20回 → 4回へ減らす(2026-09-24 ユーザー指摘「発熱がすごい」)。
        //   Tone の時計は効果音を鳴らしていないあいだもずっと本体を起こし続けていた。
        //   効果音は Tone.now() から直接鳴らしていて時計の予定表(Transport)を使わないので、音の出方は変わらない
        try { const toneCtx = Tone.getContext && Tone.getContext(); if (toneCtx && 'updateInterval' in toneCtx) toneCtx.updateInterval = 0.25; } catch (e) {}
        seBus = new Tone.Gain(nvSeBase() * nvScale('se')).toDestination();
        uiBus = new Tone.Gain(_gainFromPct(uiSeVolumePct)).toDestination();
        reverb = new Tone.Reverb({ decay: 2.4, wet: 0.22 }).connect(seBus);
        try { await reverb.ready; } catch (e) {}
        ready = true;
      } catch(e){}
    });
    return loading;
  };

  const ensure = async () => { await load(); if (Tone && !started) { try { await Tone.start(); started = true; } catch (e) {} } };

  const JINGLE_FILES = { victory: 'audio/jingle-victory.mp3' };

  // --- 音源のキャッシュキー ---------------------------------------------------
  // (2026-09-10・ユーザー指摘「禁断のレジスタンスまだ音小さい / ほんとに音量調整した？」)
  // 音量をそろえて mp3 を差し替えたのに、端末では**古い音のまま**だった。
  // 下の loadBuffer が fetch(url,{cache:'force-cache'}) で読むので、
  // 一度読んだURLは**期限に関係なくキャッシュが使われる**。URLが同じままだと、
  // 中身を入れ替えても新しい音源を取りに行かない。
  //
  // 画像は data/*.js の側で ?v=<中身のハッシュ> を付けている(stamp-version.js)。
  // 音源も同じ考え方にするが、**BGM_TRACKS の src は素のパスのままにする**。
  // src の文字列はいくつもの検査が丸ごと突き合わせているので、そこへキーを混ぜない。
  // かわりに、読むときだけこの表を引いてキーを足す。
  // 表は node tools/stamp-audio-keys.js が音源の中身から作り直す(build.js が毎回呼ぶ)。
  const AUDIO_CACHE_KEYS = {
// <audio-cache-keys>
    "audio/bgm-4u-hitasura.mp3": "f4fb42472438",
    "audio/bgm-against-my-own-shadow.mp3": "b43d691d4773",
    "audio/bgm-almagest.mp3": "38b066f6627f",
    "audio/bgm-altar-world-tree-short.mp3": "45860ac8bd1d",
    "audio/bgm-altar-world-tree.mp3": "eeeeada93d95",
    "audio/bgm-amakakeru-tsubasa.mp3": "2b283f9e6aea",
    "audio/bgm-anima.mp3": "c81adf3d2fff",
    "audio/bgm-atsu-cup-theme.mp3": "e93502c4df76",
    "audio/bgm-battle-5-short.mp3": "7fc065210067",
    "audio/bgm-battle-5.mp3": "a911ffe142ba",
    "audio/bgm-battle-ichika.mp3": "ca746d1d2ba6",
    "audio/bgm-battle.mp3": "a1e6f8499e9e",
    "audio/bgm-beyond-the-falling-sky-full.mp3": "91e048c11230",
    "audio/bgm-beyond-the-falling-sky.mp3": "01700acdc96b",
    "audio/bgm-beyond-the-same-sky-short.mp3": "fc0c43a87755",
    "audio/bgm-beyond-the-same-sky.mp3": "4719843e73e2",
    "audio/bgm-big-bridge-no-shitou.mp3": "a36d408f3389",
    "audio/bgm-black-shout.mp3": "03a627c682de",
    "audio/bgm-boss-ichika.mp3": "9c8bda857de7",
    "audio/bgm-boss.mp3": "a11bc8056d79",
    "audio/bgm-brand-new-sky.mp3": "b93b1a67de51",
    "audio/bgm-clear-ichika.mp3": "cf8bc41a228c",
    "audio/bgm-close-to-your-heart-alt.mp3": "86bbdc8872f1",
    "audio/bgm-close-to-your-heart.mp3": "990493074a91",
    "audio/bgm-coconatsu.mp3": "63ff958bcb28",
    "audio/bgm-crazy-party-night-full.mp3": "88a00b2a4fa0",
    "audio/bgm-crazy-party-night.mp3": "45e7252c400e",
    "audio/bgm-crossing-field.mp3": "1e2e7cc1d3d5",
    "audio/bgm-datte-sukidamon.mp3": "a27c916ace0c",
    "audio/bgm-dear-santa-short.mp3": "5cc7bd38da68",
    "audio/bgm-dear-santa.mp3": "1d5245547349",
    "audio/bgm-deinos-phainein.mp3": "91c296b58f93",
    "audio/bgm-departure-short.mp3": "d2dcbe5c72a8",
    "audio/bgm-departure.mp3": "ad4d5a6838c8",
    "audio/bgm-desert-crown.mp3": "1a440c813bbb",
    "audio/bgm-dr-wily-stage-1-okkussenman.mp3": "1653c82ce75e",
    "audio/bgm-dr-wily-stage-1.mp3": "80f1ad0c564c",
    "audio/bgm-dullahan-clockwork-alt.mp3": "9e934451770b",
    "audio/bgm-dullahan-clockwork.mp3": "b51e196625c4",
    "audio/bgm-dullahan-steel-ghost-alt.mp3": "1e9c04ccc1db",
    "audio/bgm-dullahan-steel-ghost.mp3": "dbb0da050ab4",
    "audio/bgm-dullahan.mp3": "c66388ff6c14",
    "audio/bgm-eiki-boss-beat.mp3": "1c3e0cb8b29f",
    "audio/bgm-eiki-boss-remix.mp3": "83093750c9ec",
    "audio/bgm-eiyuu-no-akashi-milktea.mp3": "af00bdf4ef24",
    "audio/bgm-eiyuu-no-akashi.mp3": "38f68104d031",
    "audio/bgm-emerald-rush.mp3": "7782e3520275",
    "audio/bgm-enhance.mp3": "eb0690d02d8a",
    "audio/bgm-erfolg-piano.mp3": "44aff91727e2",
    "audio/bgm-erfolg.mp3": "c5a0d9fddca4",
    "audio/bgm-evans.mp3": "37c5c9e21113",
    "audio/bgm-event-01.mp3": "c57069b5ad2f",
    "audio/bgm-event-02.mp3": "d572118c203e",
    "audio/bgm-freedom-dive.mp3": "34616b2fccd3",
    "audio/bgm-fusion.mp3": "6f0d4675789f",
    "audio/bgm-game-over.mp3": "d9fb75a7c827",
    "audio/bgm-glass-crown-short.mp3": "b413fcfdf853",
    "audio/bgm-glass-crown.mp3": "506aa4aa55d9",
    "audio/bgm-gourmet-race-64.mp3": "8d110d3430e4",
    "audio/bgm-gourmet-race-dx.mp3": "cb6d19e5ff52",
    "audio/bgm-grievous-lady.mp3": "28bfeda8d534",
    "audio/bgm-haruka.mp3": "7a7164dbf152",
    "audio/bgm-home-2.mp3": "71bf51ba1f71",
    "audio/bgm-home-ichika.mp3": "29295336d1af",
    "audio/bgm-hopes-and-dreams-short.mp3": "a88b77ee4973",
    "audio/bgm-hopes-and-dreams.mp3": "e6202f9f8356",
    "audio/bgm-humanoid.mp3": "763466fbbf97",
    "audio/bgm-journey.mp3": "816f0cdab93e",
    "audio/bgm-kaze-ga-soyogu-basho.mp3": "e986277401a6",
    "audio/bgm-kiki-issen-short.mp3": "add607be5bec",
    "audio/bgm-kimimachi-loop.mp3": "1be296a6cdb3",
    "audio/bgm-kindan-no-resistance.mp3": "efca5c01d0b7",
    "audio/bgm-kiss-mystery-short.mp3": "104ce98f9f90",
    "audio/bgm-kiss-mystery.mp3": "4decd41ac6c2",
    "audio/bgm-lamia.mp3": "faaab8302652",
    "audio/bgm-light-player-short.mp3": "5d59fb7eb1fb",
    "audio/bgm-light-player.mp3": "c07830c2e774",
    "audio/bgm-make-room.mp3": "f592bbc05ada",
    "audio/bgm-makutsu-no-senritsu.mp3": "8db199451f0b",
    "audio/bgm-market.mp3": "a85ba65f90e7",
    "audio/bgm-matane-no-atode.mp3": "33247da28500",
    "audio/bgm-megalovania-sans.mp3": "8317d65943b6",
    "audio/bgm-megalovania-smash.mp3": "038da79dd59e",
    "audio/bgm-menu.mp3": "a6aef603fd6a",
    "audio/bgm-midnight-studio-short.mp3": "936b28949b4a",
    "audio/bgm-midnight-studio.mp3": "51c39ff9dbbb",
    "audio/bgm-monster-hero-theme-alt.mp3": "6b4eb065c2e2",
    "audio/bgm-monster-hero-theme.mp3": "083a1d9db281",
    "audio/bgm-monster-short.mp3": "415b771e9bbf",
    "audio/bgm-monster.mp3": "6b190639c3fa",
    "audio/bgm-monsuc-cup.mp3": "4e4cf0ca4ae6",
    "audio/bgm-monsuc-lose.mp3": "eff2057aa49e",
    "audio/bgm-monsuc-menu.mp3": "7fdee580d090",
    "audio/bgm-monsuc-rest.mp3": "3bf37f96821c",
    "audio/bgm-monsuc-training.mp3": "9bfeb31fb38a",
    "audio/bgm-monsuc-win.mp3": "b708c1a263da",
    "audio/bgm-mou-hitotsu-no-sekai-e.mp3": "633ed0ee2501",
    "audio/bgm-mu-itsuwari-no-gaika.mp3": "82c7bf6399dd",
    "audio/bgm-neji-wa-ippon.mp3": "d790eb0f03d7",
    "audio/bgm-nnrt.mp3": "994de1aad060",
    "audio/bgm-nothing-without-you.mp3": "4cb261cf1cd9",
    "audio/bgm-nv-forgotten-tombs.mp3": "ad90fb6471d5",
    "audio/bgm-nv-insistent.mp3": "ebf1849e1325",
    "audio/bgm-nv-iswear.mp3": "11c16dbee3ba",
    "audio/bgm-nv-snowfall.mp3": "89c98c7275d8",
    "audio/bgm-only-my-railgun.mp3": "62fb741fe3f1",
    "audio/bgm-pandora-boss-beat.mp3": "b70636c619b2",
    "audio/bgm-pandora-boss-remix.mp3": "0faa4d713fdc",
    "audio/bgm-pandora-boss.mp3": "b6683818f250",
    "audio/bgm-paranoia-revolution.mp3": "4c41b2c40983",
    "audio/bgm-pro-battle-01.mp3": "59a3a0fbfef1",
    "audio/bgm-pro-battle-02.mp3": "f572c81a9ef6",
    "audio/bgm-profile.mp3": "523789845ff1",
    "audio/bgm-reason-short.mp3": "37d33cda31c5",
    "audio/bgm-reason.mp3": "2e8320b09352",
    "audio/bgm-rebellion-short.mp3": "92a340e95441",
    "audio/bgm-rebellion.mp3": "c16005aa72de",
    "audio/bgm-result.mp3": "c4dc9d2fb8a5",
    "audio/bgm-rising-hope.mp3": "5b56b8f9d099",
    "audio/bgm-rose-short.mp3": "fd5f8290037c",
    "audio/bgm-rose.mp3": "1a030e41df75",
    "audio/bgm-rpg-short.mp3": "7d4428d73d94",
    "audio/bgm-rpg.mp3": "36abe34289f9",
    "audio/bgm-sad-song-short.mp3": "2ff39f50eddd",
    "audio/bgm-sad-song.mp3": "47d16979bb90",
    "audio/bgm-saudade-short.mp3": "e7a88d84c06a",
    "audio/bgm-saudade.mp3": "5364f7be63a5",
    "audio/bgm-seasons-of-a-little-plaza.mp3": "b75ae2e2592d",
    "audio/bgm-senjou-no-shippuu.mp3": "dfcd5d833fec",
    "audio/bgm-sheriruth-proto.mp3": "a6f3c4e66746",
    "audio/bgm-sheriruth.mp3": "5044be9b5c0d",
    "audio/bgm-six-eternel-beat.mp3": "151f94091a34",
    "audio/bgm-six-eternel-remix-beat.mp3": "b1a024d5b16f",
    "audio/bgm-six-eternel-remix.mp3": "5f56c89739f8",
    "audio/bgm-six-eternel.mp3": "e26412179f3a",
    "audio/bgm-sparkling-pink-overture.mp3": "6e474b21b5d9",
    "audio/bgm-stay-with-me-short.mp3": "d836a069998d",
    "audio/bgm-sweet-trap-short.mp3": "f5c6c2092219",
    "audio/bgm-sweet-trap.mp3": "2cee023e3469",
    "audio/bgm-the-city-beneath-the-comets-full.mp3": "2969e4c93a71",
    "audio/bgm-the-city-beneath-the-comets.mp3": "900fda0dc05e",
    "audio/bgm-the-kiosk-beat.mp3": "36f844c9cfab",
    "audio/bgm-three-y-three-s.mp3": "904d75645164",
    "audio/bgm-thunderbolt.mp3": "83edd9692808",
    "audio/bgm-title-theme.mp3": "8af0684e79e7",
    "audio/bgm-title.mp3": "b7bdc68bb0c0",
    "audio/bgm-toriko.mp3": "3870d26f6322",
    "audio/bgm-toward-the-stars-short.mp3": "88907da29e09",
    "audio/bgm-tsuki-ga-michiru-mae-ni-short.mp3": "fe27c9332589",
    "audio/bgm-tsuki-ga-michiru-mae-ni.mp3": "74eb2d433abd",
    "audio/bgm-walkure-short.mp3": "4ac3e2f2af3e",
    "audio/bgm-walkure.mp3": "c0643f725dff",
    "audio/bgm-winter-fall-short.mp3": "619d095a922a",
    "audio/bgm-winter-fall.mp3": "7ba38a0b2856",
    "audio/bgm-wrath-of-the-thorn-king.mp3": "d1ea326a4ee2",
    "audio/bgm-zenbu-hissatsuwaza.mp3": "5b91503c1743",
    "audio/jingle-victory.mp3": "689c9715a824",
    "audio/nv-amb-blizzard.mp3": "7bfea5f641ff",
    "audio/nv-amb-boil.mp3": "80ad8b27dbcc",
    "audio/nv-amb-draft.mp3": "a3b4300f43ad",
    "audio/nv-amb-drip.mp3": "d8671e933514",
    "audio/nv-amb-dungeon.mp3": "68c80827c157",
    "audio/nv-amb-fire.mp3": "ad05c212e8ac",
    "audio/nv-amb-hollow.mp3": "6b9260c705a8",
    "audio/nv-amb-wall-wind.mp3": "9b51d236e3b2",
    "audio/nv-amb-wind-soft.mp3": "9a3dd5b5665d",
    "audio/nv-amb-wind.mp3": "765781f9e9d8",
    "audio/se-awakened-moo-apocalypse.mp3": "3ed18e30e8e7",
    "audio/se-bt-blade-1.mp3": "97cf36993d66",
    "audio/se-bt-blade-2.mp3": "e8e24a090a2a",
    "audio/se-bt-blade-3.mp3": "391510f19a72",
    "audio/se-bt-card-pick.mp3": "0430ecc6a8e0",
    "audio/se-bt-card-play.mp3": "048c7759e14c",
    "audio/se-bt-dark-hit.mp3": "e178e64e7628",
    "audio/se-bt-elec-charge.mp3": "6fa9e08ca759",
    "audio/se-bt-fire-big.mp3": "e9bc313fea2d",
    "audio/se-bt-fire-cast.mp3": "cd93a7217155",
    "audio/se-bt-fire-hit.mp3": "6d3207260486",
    "audio/se-bt-floriel-skill-n0.mp3": "faf87312ddf1",
    "audio/se-bt-floriel-skill-n1.mp3": "c1e910724b42",
    "audio/se-bt-floriel-skill-n2.mp3": "5f5873581700",
    "audio/se-bt-floriel-skill-n3.mp3": "d23842f102eb",
    "audio/se-bt-floriel-skill-n4.mp3": "92908f134ee8",
    "audio/se-bt-floriel-skill-n5.mp3": "8a5200f3ccc6",
    "audio/se-bt-floriel-skill-n6.mp3": "45ca28dde4c0",
    "audio/se-bt-floriel-skill-n7.mp3": "9b9a8a56331b",
    "audio/se-bt-floriel-skill-n8.mp3": "921ad701f1d2",
    "audio/se-bt-floriel-skill-u0.mp3": "2243e76d1f82",
    "audio/se-bt-floriel-skill-u1.mp3": "0646040864f1",
    "audio/se-bt-floriel-skill-u2.mp3": "3c8cfdf87e61",
    "audio/se-bt-floriel-skill-u3.mp3": "05ea221c73ee",
    "audio/se-bt-floriel-skill-u4.mp3": "da91c132db9b",
    "audio/se-bt-floriel-skill-u6.mp3": "44af9ca991f0",
    "audio/se-bt-floriel-skill-u7.mp3": "52cc0c647c13",
    "audio/se-bt-floriel-skill-u8.mp3": "a8241b8a3400",
    "audio/se-bt-floriel-u6.mp3": "b17ace1b416a",
    "audio/se-bt-guard.mp3": "4974ffcaffb4",
    "audio/se-bt-holy-hit.mp3": "116d7a9da6ac",
    "audio/se-bt-ice-hit.mp3": "9632f3afc64e",
    "audio/se-bt-jab.mp3": "9fcad22b6e85",
    "audio/se-bt-ko.mp3": "6ced2b52421f",
    "audio/se-bt-lose.mp3": "6dc96144e777",
    "audio/se-bt-magic-cast.mp3": "0d6f9290459c",
    "audio/se-bt-magic-hit.mp3": "723033baf76a",
    "audio/se-bt-plant-hit.mp3": "58ecbb318b0d",
    "audio/se-bt-punch.mp3": "1665e058142a",
    "audio/se-bt-swing.mp3": "02acee26e429",
    "audio/se-bt-thunder.mp3": "7c223cf459bd",
    "audio/se-bt-water-hit.mp3": "93c70c5f077d",
    "audio/se-bt2-b-bolt.mp3": "db18b8b22e95",
    "audio/se-bt2-b-fire.mp3": "960420d5893b",
    "audio/se-bt2-b-ice.mp3": "3c54fd9dde1d",
    "audio/se-bt2-crit.mp3": "9b8403e630a5",
    "audio/se-bt2-guard.mp3": "48388946c925",
    "audio/se-bt2-h-fire.mp3": "b0c24be186df",
    "audio/se-bt2-h-ice.mp3": "1e261cb795f3",
    "audio/se-bt2-p-lick.mp3": "573a71c2c804",
    "audio/se-bt2-p-punch.mp3": "ddcbb5f1c31b",
    "audio/se-bt2-p-tackle.mp3": "951dc7541b33",
    "audio/se-cb-cutin.mp3": "b82e217fdc53",
    "audio/se-flower-story-applause.mp3": "8cbd612de01b",
    "audio/se-flower-story-cheer-claps.mp3": "a1e4b639e7d0",
    "audio/se-flower-story-lab-blast.mp3": "5e1bbc9652a4",
    "audio/se-flower-story-laugh-claps.mp3": "25d4beb517d5",
    "audio/se-flower-story-mic-check.mp3": "fb37ba1ae058",
    "audio/se-flower-story-shutter.mp3": "38601aa36007",
    "audio/se-flower-story-toy-santa.mp3": "bca1505486be",
    "audio/se-ho-reset.mp3": "b98d5e310b4b",
    "audio/se-lf-bond.mp3": "6a83f7b27050",
    "audio/se-lf-door-s.mp3": "d1c9e1ec1195",
    "audio/se-lf-door.mp3": "8d8eaacbece7",
    "audio/se-lf-dress.mp3": "0c6548c8863a",
    "audio/se-lf-gift.mp3": "0c32a1b0b862",
    "audio/se-lf-grab.mp3": "6a471569e670",
    "audio/se-lf-hush.mp3": "1dd127386da1",
    "audio/se-lf-like.mp3": "fa1d3fc9d656",
    "audio/se-lf-love.mp3": "2c786c9f69de",
    "audio/se-lf-makeup.mp3": "739885020810",
    "audio/se-lf-poke.mp3": "2dfa19ceda5c",
    "audio/se-lf-put.mp3": "6e0d112c1dff",
    "audio/se-lf-soso.mp3": "25acb94daea1",
    "audio/se-mb-band-cloth.mp3": "589f6a983e02",
    "audio/se-mb-bit-leaf.mp3": "379a4f3a79a6",
    "audio/se-mb-bit-rock.mp3": "6d6316496cf6",
    "audio/se-mb-blow-spin.mp3": "1cc00f89ce0f",
    "audio/se-mb-blow-swing.mp3": "3e2df67772e0",
    "audio/se-mb-cannon-charge-big.mp3": "201631e45429",
    "audio/se-mb-cannon-charge-m1.mp3": "211cf7e43213",
    "audio/se-mb-cannon-charge-m2.mp3": "8f592ec089c4",
    "audio/se-mb-cannon-charge-m3.mp3": "a2e31832f58b",
    "audio/se-mb-cannon-charge-mid.mp3": "b5977c868484",
    "audio/se-mb-cannon-fire-big.mp3": "7da3d9de4440",
    "audio/se-mb-cannon-fire-m1.mp3": "c3f2c7ac62dc",
    "audio/se-mb-cannon-fire-m2.mp3": "686912349db4",
    "audio/se-mb-cannon-fire-m3.mp3": "0a1a4c7006a7",
    "audio/se-mb-cannon-fire-mid.mp3": "4c449f1a6a69",
    "audio/se-mb-crit-boom.mp3": "849ed6ae46c8",
    "audio/se-mb-crowd-bed.mp3": "23c70f0b79f6",
    "audio/se-mb-crowd-cheer.mp3": "440e52b93e8e",
    "audio/se-mb-crowd-ooh.mp3": "c278a7aa6f45",
    "audio/se-mb-crowd-roar.mp3": "0da6a7d40495",
    "audio/se-mb-fall-mochi.mp3": "6366682498ca",
    "audio/se-mb-fight-hit.mp3": "0c97ad97614d",
    "audio/se-mb-flick-gather.mp3": "9b2b666864c9",
    "audio/se-mb-flick-hit-1.mp3": "4bd9f6bc3b90",
    "audio/se-mb-flick-hit-2.mp3": "487bfb31ab55",
    "audio/se-mb-flick-snap.mp3": "7a08d915aab8",
    "audio/se-mb-flick-wind.mp3": "80fb9d4d2126",
    "audio/se-mb-g2-baton.mp3": "e0cd6f26b4af",
    "audio/se-mb-g2-flip.mp3": "9ebbdf354b7f",
    "audio/se-mb-g2-gift.mp3": "789b484e4680",
    "audio/se-mb-g2-kiss-big.mp3": "ff01fa422fac",
    "audio/se-mb-g2-kiss-dual.mp3": "21a3d213e90e",
    "audio/se-mb-g2-kiss-low.mp3": "9a1c66f3648d",
    "audio/se-mb-g2-kiss-water.mp3": "6e29e63734dc",
    "audio/se-mb-g2-ray-holy.mp3": "f327589cee40",
    "audio/se-mb-g2-ray-leaf.mp3": "c6f3c836cfee",
    "audio/se-mb-g2-ray-soul.mp3": "3a62a0ac671f",
    "audio/se-mb-g2-ray-wide.mp3": "8b2446600ac3",
    "audio/se-mb-g2-trio-inf.mp3": "70336625f792",
    "audio/se-mb-g2-trio-x.mp3": "f6f071b0e4d4",
    "audio/se-mb-g2-trio-y.mp3": "1495577f89a6",
    "audio/se-mb-g2-trio-z.mp3": "bcb58441af2b",
    "audio/se-mb-g2-wand.mp3": "6524caff4c3c",
    "audio/se-mb-ga-baton.mp3": "af1ceedff3d7",
    "audio/se-mb-ga-big.mp3": "fc2766ba84c5",
    "audio/se-mb-ga-body.mp3": "0d2ef6750a37",
    "audio/se-mb-ga-book.mp3": "2398ebe7b33f",
    "audio/se-mb-ga-cloud.mp3": "58683585b164",
    "audio/se-mb-ga-dream.mp3": "7c70e691456c",
    "audio/se-mb-ga-ember.mp3": "bfa5cddd2f85",
    "audio/se-mb-ga-eye.mp3": "549114f1b508",
    "audio/se-mb-ga-fairy.mp3": "d58e251d4a6c",
    "audio/se-mb-ga-ghost.mp3": "2cced23b56e3",
    "audio/se-mb-ga-heart.mp3": "86abdc03a400",
    "audio/se-mb-ga-leaf.mp3": "afd923eb9280",
    "audio/se-mb-ga-march-d.mp3": "1e721c583368",
    "audio/se-mb-ga-march.mp3": "f30707305cd0",
    "audio/se-mb-ga-slab.mp3": "c9c763e4ed9d",
    "audio/se-mb-ga-static.mp3": "8ec0b3b1ec90",
    "audio/se-mb-ga-stone.mp3": "4c8eea5312c8",
    "audio/se-mb-ga-tails.mp3": "80c54287dbf3",
    "audio/se-mb-ga-wing.mp3": "ff97d8723ae0",
    "audio/se-mb-go-beam.mp3": "36250106c5b7",
    "audio/se-mb-go-bow.mp3": "895f4fe65491",
    "audio/se-mb-go-breath.mp3": "72e1d59e065f",
    "audio/se-mb-go-card.mp3": "941c7232449f",
    "audio/se-mb-go-dig.mp3": "a53d8faea352",
    "audio/se-mb-go-draw.mp3": "34198f354d8c",
    "audio/se-mb-go-fall.mp3": "b55f5ff4fe4b",
    "audio/se-mb-go-gun.mp3": "2e551ed122c4",
    "audio/se-mb-go-knead.mp3": "fdf7ed696f83",
    "audio/se-mb-go-leap.mp3": "3e6a42c2dc36",
    "audio/se-mb-go-parade.mp3": "3592f5fdea5a",
    "audio/se-mb-go-pop.mp3": "dea0ace4600b",
    "audio/se-mb-go-roll.mp3": "955579723b5a",
    "audio/se-mb-go-spin.mp3": "31c02189cf2e",
    "audio/se-mb-go-swell.mp3": "a9ebb3624119",
    "audio/se-mb-go-swing.mp3": "b012ec8949dd",
    "audio/se-mb-go-thinbeam.mp3": "521ca4ed8f24",
    "audio/se-mb-go-toss.mp3": "654564f6a25e",
    "audio/se-mb-go-warp.mp3": "33c1505f05ad",
    "audio/se-mb-go-wave.mp3": "1b1c197849f4",
    "audio/se-mb-golem-fall.mp3": "8bd3954b2c71",
    "audio/se-mb-guard-hit.mp3": "317cce6f7920",
    "audio/se-mb-guard-set.mp3": "c9a4a94fad52",
    "audio/se-mb-h2-bless-1.mp3": "ad8140761027",
    "audio/se-mb-h2-bless-2.mp3": "db86b7bb2ad0",
    "audio/se-mb-h2-lift-1.mp3": "b5d39e7d808e",
    "audio/se-mb-h2-lift-2.mp3": "48aae4d011b3",
    "audio/se-mb-h2-veil-1.mp3": "087615a90f21",
    "audio/se-mb-h2-veil-2.mp3": "da16543dcdbe",
    "audio/se-mb-h2-wand-1.mp3": "2d2cab3342d8",
    "audio/se-mb-h2-wand-2.mp3": "5d4f2fb7a3ce",
    "audio/se-mb-hit-bells.mp3": "cba97f5d1897",
    "audio/se-mb-hit-bigbang.mp3": "4009aef5b975",
    "audio/se-mb-hit-bloom.mp3": "718f0ff2a2a2",
    "audio/se-mb-hit-body-1.mp3": "9706be4a0a55",
    "audio/se-mb-hit-body-2.mp3": "92fccd78bab0",
    "audio/se-mb-hit-bubble.mp3": "952cfd9d1d09",
    "audio/se-mb-hit-clap.mp3": "5bcacd045dcb",
    "audio/se-mb-hit-coin.mp3": "10249eb0206a",
    "audio/se-mb-hit-crystal.mp3": "6def5bfc93ec",
    "audio/se-mb-hit-greatsword.mp3": "e4e6ebe5fea1",
    "audio/se-mb-hit-iron.mp3": "ae8410692489",
    "audio/se-mb-hit-lantern.mp3": "794075ac26fd",
    "audio/se-mb-hit-mist.mp3": "de8b5b72e7ff",
    "audio/se-mb-hit-party.mp3": "87e299dd9ea4",
    "audio/se-mb-hit-press-1.mp3": "c8e560ca29d3",
    "audio/se-mb-hit-press-2.mp3": "3e1b8eb51493",
    "audio/se-mb-hit-press-air.mp3": "b566688abd36",
    "audio/se-mb-hit-rain.mp3": "4c8806fcb387",
    "audio/se-mb-hit-rock-1.mp3": "063fdfeb8c5d",
    "audio/se-mb-hit-rock-2.mp3": "f1a1a7346d71",
    "audio/se-mb-hit-root.mp3": "8bb47d4578d7",
    "audio/se-mb-hit-shadow.mp3": "b5d1ba7c3a4e",
    "audio/se-mb-hit-snow.mp3": "d0a6f09dc543",
    "audio/se-mb-hit-splash.mp3": "a0acbbcbc3bd",
    "audio/se-mb-hit-squeak.mp3": "36357e1b2722",
    "audio/se-mb-hit-star.mp3": "1c0c83193738",
    "audio/se-mb-hit-swarm.mp3": "19d93c2e9e96",
    "audio/se-mb-hit-throwdown.mp3": "f37b95f1e4ba",
    "audio/se-mb-hit-tick-1.mp3": "25050d43a743",
    "audio/se-mb-hit-tick-2.mp3": "0991a52e59db",
    "audio/se-mb-hop.mp3": "7ee386841bdc",
    "audio/se-mb-k-bang-1.mp3": "b0ab2c05950c",
    "audio/se-mb-k-bang-2.mp3": "b0b75c75644e",
    "audio/se-mb-k-beam-1.mp3": "0dff45ba9040",
    "audio/se-mb-k-beam-2.mp3": "182858f9183e",
    "audio/se-mb-k-blast-1.mp3": "1260a0dab338",
    "audio/se-mb-k-blast-2.mp3": "def75c2bafd4",
    "audio/se-mb-k-body-1.mp3": "3ba1dc67e136",
    "audio/se-mb-k-body-2.mp3": "bb679c8a4b16",
    "audio/se-mb-k-bolt-1.mp3": "fa94f463cadc",
    "audio/se-mb-k-bolt-2.mp3": "a3133cae8124",
    "audio/se-mb-k-bomb-1.mp3": "05cd2d44be32",
    "audio/se-mb-k-bomb-2.mp3": "69061ccf4a5a",
    "audio/se-mb-k-claw-1.mp3": "84301b4e76b0",
    "audio/se-mb-k-claw-2.mp3": "3456c30d4d68",
    "audio/se-mb-k-cut-1.mp3": "a24eff5bb4ae",
    "audio/se-mb-k-cut-2.mp3": "d59b8a483a36",
    "audio/se-mb-k-fist-1.mp3": "a7152e6c7c6b",
    "audio/se-mb-k-fist-2.mp3": "04ef897a38a6",
    "audio/se-mb-k-foot-1.mp3": "0346211ec465",
    "audio/se-mb-k-foot-2.mp3": "acc85927c1e2",
    "audio/se-mb-k-gas-1.mp3": "c1f72e52e211",
    "audio/se-mb-k-gas-2.mp3": "67c3dc21b6d3",
    "audio/se-mb-k-gust-1.mp3": "a4166ba25eb5",
    "audio/se-mb-k-gust-2.mp3": "bfafba79766d",
    "audio/se-mb-k-heart-1.mp3": "c5ae9e1dd483",
    "audio/se-mb-k-heart-2.mp3": "337458df7cc8",
    "audio/se-mb-k-palm-1.mp3": "8efc0f6704fb",
    "audio/se-mb-k-palm-2.mp3": "42a45c5e0782",
    "audio/se-mb-k-quake-1.mp3": "481aaf123b01",
    "audio/se-mb-k-quake-2.mp3": "177274ec9099",
    "audio/se-mb-k-sound-1.mp3": "149d1eb63a28",
    "audio/se-mb-k-sound-2.mp3": "ad8a3434dbc7",
    "audio/se-mb-k-spit-1.mp3": "4f3e80215b0b",
    "audio/se-mb-k-spit-2.mp3": "bd7a9daef60d",
    "audio/se-mb-k-splat-1.mp3": "986176e586c2",
    "audio/se-mb-k-splat-2.mp3": "68aa8c8da82c",
    "audio/se-mb-k-strike-1.mp3": "5631573f2541",
    "audio/se-mb-k-strike-2.mp3": "649ede93e0c4",
    "audio/se-mb-k-teeth-1.mp3": "d1a513e9349a",
    "audio/se-mb-k-teeth-2.mp3": "1a447fdebd74",
    "audio/se-mb-k-thrust-1.mp3": "9e0b0acef436",
    "audio/se-mb-k-thrust-2.mp3": "6cdf8f0dcdb0",
    "audio/se-mb-k-whip-1.mp3": "15cf24062678",
    "audio/se-mb-k-whip-2.mp3": "f03c79d0a4ac",
    "audio/se-mb-ko-stamp.mp3": "f4ef4c50c56e",
    "audio/se-mb-land-mochi.mp3": "367c7b12e525",
    "audio/se-mb-lick-out.mp3": "3a219c875b12",
    "audio/se-mb-miss-by.mp3": "ff8cf12af5b0",
    "audio/se-mb-petal-cut-1.mp3": "a1eb19ab6d34",
    "audio/se-mb-petal-cut-2.mp3": "92007389bd26",
    "audio/se-mb-petal-cut-3.mp3": "85af44527e95",
    "audio/se-mb-petal-fall.mp3": "1c080ebc5c69",
    "audio/se-mb-petal-gust.mp3": "c1894fb67e2c",
    "audio/se-mb-petal-swirl.mp3": "9cc094db56e9",
    "audio/se-mb-ray-burst.mp3": "9338f6c569f6",
    "audio/se-mb-ray-fade.mp3": "cef43a61139c",
    "audio/se-mb-ray-hit-m1.mp3": "55daa06c440c",
    "audio/se-mb-ray-hit-m2.mp3": "16f7d2a42abd",
    "audio/se-mb-ray-hit-m3.mp3": "2ebd5263f896",
    "audio/se-mb-ray-tick-1.mp3": "d648a8a71cd8",
    "audio/se-mb-ray-tick-2.mp3": "2ebe9567d194",
    "audio/se-mb-ray-tick-3.mp3": "34a34231ba35",
    "audio/se-mb-rock-return.mp3": "a553043adeb9",
    "audio/se-mb-rock-stretch.mp3": "0ff1b14378a1",
    "audio/se-mb-smash-dash.mp3": "0125f36f916d",
    "audio/se-mb-smash-gather.mp3": "8e9cf0e9a12e",
    "audio/se-mb-step-mochi.mp3": "78740187a74c",
    "audio/se-mb-step-rock-1.mp3": "554f0472ede2",
    "audio/se-mb-step-rock-2.mp3": "1889f08ceb0a",
    "audio/se-mb-t2-baton-d.mp3": "01fb1605a5ab",
    "audio/se-mb-t2-baton-l.mp3": "b10f06657670",
    "audio/se-mb-t2-baton.mp3": "f6e290057302",
    "audio/se-mb-t2-chikai.mp3": "ef8de7982e7b",
    "audio/se-mb-t2-coin.mp3": "709eededefff",
    "audio/se-mb-t2-dream-d.mp3": "cab73777fcfc",
    "audio/se-mb-t2-dream.mp3": "ce63b7fd0c9a",
    "audio/se-mb-t2-gaze.mp3": "3af30c897c50",
    "audio/se-mb-t2-gift.mp3": "6cc03358ade0",
    "audio/se-mb-t2-harai.mp3": "954bfd3cd6b1",
    "audio/se-mb-t2-jihi.mp3": "d97eb56ae230",
    "audio/se-mb-t2-kiss-aqua.mp3": "f600b51ffed2",
    "audio/se-mb-t2-kiss-big.mp3": "1c26fa0f1bb1",
    "audio/se-mb-t2-kiss-dual.mp3": "d7cb07a5bbcb",
    "audio/se-mb-t2-kiss-ecl.mp3": "ee585e08fc2d",
    "audio/se-mb-t2-love-hit.mp3": "54501f9381a7",
    "audio/se-mb-t2-love-melo.mp3": "4d7fbbee53ca",
    "audio/se-mb-t2-love-silk.mp3": "2b7e0b1473f8",
    "audio/se-mb-t2-love-tail.mp3": "0f5fb3fc142a",
    "audio/se-mb-t2-mezame.mp3": "a73fdb6e4d17",
    "audio/se-mb-t2-michi.mp3": "859b07dedee9",
    "audio/se-mb-t2-nine.mp3": "e889ad1fe2e0",
    "audio/se-mb-t2-parade-arch.mp3": "ced7a2c44043",
    "audio/se-mb-t2-parade-dark.mp3": "3774db609f59",
    "audio/se-mb-t2-parade-sweet.mp3": "b49ae6653e91",
    "audio/se-mb-t2-pink.mp3": "789951153866",
    "audio/se-mb-t2-ray-holy.mp3": "b1539ec1a439",
    "audio/se-mb-t2-ray-leaf.mp3": "2dd88e5c99e1",
    "audio/se-mb-t2-ray-soul.mp3": "4b0b368c4245",
    "audio/se-mb-t2-ray-wide.mp3": "e308b639dd6a",
    "audio/se-mb-t2-sukui.mp3": "46b0699b400e",
    "audio/se-mb-t2-telepathy.mp3": "59e80f2f55bc",
    "audio/se-mb-t2-trio-inf.mp3": "7de9ff4a8405",
    "audio/se-mb-t2-trio-x.mp3": "f897ca47e8ee",
    "audio/se-mb-t2-trio-y.mp3": "8b789403add6",
    "audio/se-mb-t2-trio-z.mp3": "7bfd1e6cd33e",
    "audio/se-mb-t2-veil-dark.mp3": "eab52904692f",
    "audio/se-mb-t2-veil-leaf.mp3": "35d33f7f4420",
    "audio/se-mb-t2-wa.mp3": "e62dac9a8ba8",
    "audio/se-mb-upper-rise.mp3": "1eb9d544b741",
    "audio/se-mb-v-aerial-flip-1.mp3": "be27a8b8aa29",
    "audio/se-mb-v-aerial-flip-2.mp3": "3dedd20ef713",
    "audio/se-mb-v-aerial-hit.mp3": "8f3e8ac23423",
    "audio/se-mb-v-aerial-jump.mp3": "40e9b371ee4d",
    "audio/se-mb-v-assault-brake.mp3": "912d46b7f8b8",
    "audio/se-mb-v-assault-cut-1.mp3": "ce4ee7f39095",
    "audio/se-mb-v-assault-cut-2.mp3": "bb9a75829045",
    "audio/se-mb-v-assault-cut-3.mp3": "967bcde7480e",
    "audio/se-mb-v-assault-dash.mp3": "1becf1536ab8",
    "audio/se-mb-v-assault-flick.mp3": "ec66bfaf70e7",
    "audio/se-mb-v-assault-hit-1.mp3": "383be16de14e",
    "audio/se-mb-v-assault-hit-5.mp3": "b1c41a99439e",
    "audio/se-mb-v-assault-ready.mp3": "97db6146dddd",
    "audio/se-mb-v-astral-fire.mp3": "9f84c05c4042",
    "audio/se-mb-v-astral-hit-1.mp3": "013b804a6fc0",
    "audio/se-mb-v-astral-hit-2.mp3": "1d6b247da62a",
    "audio/se-mb-v-astral-hit-3.mp3": "858f96140b9f",
    "audio/se-mb-v-astral-hit-5.mp3": "2912be1ff657",
    "audio/se-mb-v-astral-link.mp3": "300b4b8ca79e",
    "audio/se-mb-v-astral-ride.mp3": "493e5e9c9d45",
    "audio/se-mb-v-astral-star-1.mp3": "511d1715b51b",
    "audio/se-mb-v-astral-star-2.mp3": "cada866aec3f",
    "audio/se-mb-v-astral-star-3.mp3": "968ae75dc3e3",
    "audio/se-mb-v-axis-aim.mp3": "a23195cc101b",
    "audio/se-mb-v-axis-final.mp3": "a69a502d16ac",
    "audio/se-mb-v-axis-hit-1.mp3": "155094296a92",
    "audio/se-mb-v-axis-hit-2.mp3": "2ab018770e8d",
    "audio/se-mb-v-axis-hit-3.mp3": "ccd8f8609ea7",
    "audio/se-mb-v-axis-hit-6.mp3": "5f6ac04f45e6",
    "audio/se-mb-v-axis-ring.mp3": "185f62276ddb",
    "audio/se-mb-v-axis-rush.mp3": "fa44b78bb7ee",
    "audio/se-mb-v-axis-shot-1.mp3": "f8ebe7c30edd",
    "audio/se-mb-v-axis-shot-2.mp3": "07f55b9f9b4e",
    "audio/se-mb-v-axis-shot-3.mp3": "f5becc972014",
    "audio/se-mb-v-back-dizzy.mp3": "c242fc48846d",
    "audio/se-mb-v-back-hit.mp3": "3c46417ddd80",
    "audio/se-mb-v-back-spin.mp3": "8b5b7b23297f",
    "audio/se-mb-v-back-swing.mp3": "165f1016d39e",
    "audio/se-mb-v-ban-aim.mp3": "5f604bc4e723",
    "audio/se-mb-v-ban-blow.mp3": "08c3c0529a5b",
    "audio/se-mb-v-ban-hit.mp3": "b04140e4794e",
    "audio/se-mb-v-ban-shot.mp3": "b3d786ca1d12",
    "audio/se-mb-v-bigbang-born.mp3": "0947f540ddc0",
    "audio/se-mb-v-bigbang-hit.mp3": "1583e28d8a0b",
    "audio/se-mb-v-bigbang-push.mp3": "56b56fc2e0a6",
    "audio/se-mb-v-bigbang-shrink.mp3": "c4b98fa327e1",
    "audio/se-mb-v-blizzard-bury.mp3": "ef0fe20f7259",
    "audio/se-mb-v-blizzard-hit-1.mp3": "ed83bd63939e",
    "audio/se-mb-v-blizzard-hit-2.mp3": "365480eb67b4",
    "audio/se-mb-v-blizzard-hit-3.mp3": "221566012ab2",
    "audio/se-mb-v-blizzard-hit-4.mp3": "fd75dc558a53",
    "audio/se-mb-v-blizzard-howl.mp3": "4439a8374056",
    "audio/se-mb-v-blizzard-wind.mp3": "eb96523e5f41",
    "audio/se-mb-v-burstmo-hit.mp3": "5c4788b126a3",
    "audio/se-mb-v-burstmo-pick.mp3": "86daf16a8703",
    "audio/se-mb-v-burstmo-plant.mp3": "724a7d6ef7b2",
    "audio/se-mb-v-burstmo-swell.mp3": "4a296e3e4585",
    "audio/se-mb-v-c-fall-1.mp3": "e32c27e45a31",
    "audio/se-mb-v-c-fall-2.mp3": "f263df5c62cd",
    "audio/se-mb-v-c-fall-3.mp3": "8847aa07fe46",
    "audio/se-mb-v-c-fall-4.mp3": "b791d795755d",
    "audio/se-mb-v-c-paws.mp3": "a583087db48d",
    "audio/se-mb-v-chain-hit-1.mp3": "e21fd80a72bb",
    "audio/se-mb-v-chain-hit-2.mp3": "ace67ab577b5",
    "audio/se-mb-v-chain-hit-3.mp3": "5b8e8fbbb9a1",
    "audio/se-mb-v-chain-out.mp3": "0d30116bfdc1",
    "audio/se-mb-v-chain-scatter.mp3": "aa3dac823900",
    "audio/se-mb-v-chain-wrap.mp3": "629226ea7e14",
    "audio/se-mb-v-chogaccho-boing-1.mp3": "17000ae25e53",
    "audio/se-mb-v-chogaccho-boing-2.mp3": "5d843055bfa3",
    "audio/se-mb-v-chogaccho-boing-3.mp3": "3d3dc9b76558",
    "audio/se-mb-v-chogaccho-hit.mp3": "5358250c881b",
    "audio/se-mb-v-chogaccho-strain.mp3": "71c2613140fa",
    "audio/se-mb-v-chogaccho-stretch.mp3": "4d66fc735f7e",
    "audio/se-mb-v-chorai-catch.mp3": "95ece870cc87",
    "audio/se-mb-v-chorai-hit-1.mp3": "d358470be279",
    "audio/se-mb-v-chorai-hit-2.mp3": "cc57bb01efca",
    "audio/se-mb-v-chorai-leap.mp3": "73e0b9ef830d",
    "audio/se-mb-v-chorai-pillar.mp3": "58d13bd44078",
    "audio/se-mb-v-chorai-stamp.mp3": "80b10f13e18c",
    "audio/se-mb-v-chororin-dash.mp3": "f0a176e77f5f",
    "audio/se-mb-v-chororin-hit-1.mp3": "86072360de6d",
    "audio/se-mb-v-chororin-hit-2.mp3": "56305bd1e7e6",
    "audio/se-mb-v-chororin-hit-3.mp3": "e433f85e7cab",
    "audio/se-mb-v-chororin-hit-4.mp3": "d1e8ab0aa11e",
    "audio/se-mb-v-chororin-pop.mp3": "c11f1fe63d0e",
    "audio/se-mb-v-chororin-rev.mp3": "ba6a5bc9148f",
    "audio/se-mb-v-chrono-fall.mp3": "af3d0be2460d",
    "audio/se-mb-v-chrono-hit-1.mp3": "b0bb4a947649",
    "audio/se-mb-v-chrono-hit-2.mp3": "25651aafadc9",
    "audio/se-mb-v-chrono-hit-3.mp3": "b7a796cb1dcd",
    "audio/se-mb-v-chrono-mark-1.mp3": "6b1c97a63131",
    "audio/se-mb-v-chrono-mark-2.mp3": "3c5600406fc2",
    "audio/se-mb-v-chrono-mark-3.mp3": "3e1adb5aba94",
    "audio/se-mb-v-chrono-shatter.mp3": "079ff63a2343",
    "audio/se-mb-v-chrono-stop.mp3": "5d2f7314e694",
    "audio/se-mb-v-chrono-tick.mp3": "cbb214df0397",
    "audio/se-mb-v-combi-flip.mp3": "d9108c413aef",
    "audio/se-mb-v-combi-hit-1.mp3": "2def1fa82ce4",
    "audio/se-mb-v-combi-hit-2.mp3": "7bfe1dd7accd",
    "audio/se-mb-v-combi-hit-3.mp3": "7ff3bfd3841f",
    "audio/se-mb-v-combi-hit-4.mp3": "821ed9745f35",
    "audio/se-mb-v-combi-run.mp3": "b0c914d9526f",
    "audio/se-mb-v-cosmic-dive.mp3": "7ec09c89fd85",
    "audio/se-mb-v-cosmic-hit-1.mp3": "0629fe5ee2c5",
    "audio/se-mb-v-cosmic-hit-2.mp3": "141d46930c42",
    "audio/se-mb-v-cosmic-hit-3.mp3": "1463f9d41261",
    "audio/se-mb-v-cosmic-hit-5.mp3": "e0e7789889aa",
    "audio/se-mb-v-cosmic-open.mp3": "a93be2762a2a",
    "audio/se-mb-v-cosmic-stars.mp3": "d8fc06b37999",
    "audio/se-mb-v-cross-clash.mp3": "fd0aa0c8ff40",
    "audio/se-mb-v-cross-crack.mp3": "6494d6ab4af7",
    "audio/se-mb-v-cross-draw.mp3": "712a17f91369",
    "audio/se-mb-v-cross-hit.mp3": "e598805451c9",
    "audio/se-mb-v-daipunch-deflate.mp3": "fade6f6f274b",
    "audio/se-mb-v-daipunch-hit.mp3": "4f416dfa74ec",
    "audio/se-mb-v-daipunch-roll-1.mp3": "ca48bf07982a",
    "audio/se-mb-v-daipunch-roll-2.mp3": "36bac0d2d52b",
    "audio/se-mb-v-daipunch-roll-3.mp3": "c4f6116354d1",
    "audio/se-mb-v-daipunch-swell.mp3": "a60d72073b0f",
    "audio/se-mb-v-dark-hit-1.mp3": "d93e3afcaf4a",
    "audio/se-mb-v-dark-hit-2.mp3": "123633b8801f",
    "audio/se-mb-v-dark-leap.mp3": "fa1ed007ec82",
    "audio/se-mb-v-dark-petal-1.mp3": "3d5d281cc5bc",
    "audio/se-mb-v-dark-petal-2.mp3": "cc34e3d35c9a",
    "audio/se-mb-v-dark-petal-3.mp3": "0c2daa9d6137",
    "audio/se-mb-v-dark-stab.mp3": "e19a25570901",
    "audio/se-mb-v-dualcir-hit-1.mp3": "0eeb314dd245",
    "audio/se-mb-v-dualcir-hit-2.mp3": "264bbb916404",
    "audio/se-mb-v-dualcir-ring-1.mp3": "7b9c1e9d450f",
    "audio/se-mb-v-dualcir-ring-2.mp3": "27eafdc8d832",
    "audio/se-mb-v-eclipse-cover.mp3": "d0d55abe08c9",
    "audio/se-mb-v-eclipse-hit-1.mp3": "b7fdb908f22f",
    "audio/se-mb-v-eclipse-hit-2.mp3": "ec90fce4661c",
    "audio/se-mb-v-eclipse-hit-3.mp3": "61ca7b4a3175",
    "audio/se-mb-v-eclipse-hit-7.mp3": "7fa2910970cb",
    "audio/se-mb-v-eclipse-ring.mp3": "6ee42d4c1720",
    "audio/se-mb-v-eclipse-sun.mp3": "22702ab08a15",
    "audio/se-mb-v-edge-draw.mp3": "8d8c64512927",
    "audio/se-mb-v-edge-flick.mp3": "f28690ae4001",
    "audio/se-mb-v-edge-hit.mp3": "c1888c81867b",
    "audio/se-mb-v-edge-scrape.mp3": "bf276f14abbe",
    "audio/se-mb-v-fight-brawl.mp3": "9c6620587fc2",
    "audio/se-mb-v-fight-clear.mp3": "7c1e67210924",
    "audio/se-mb-v-fight-dust-1.mp3": "32f033f95e47",
    "audio/se-mb-v-fight-dust-2.mp3": "0b3b97b24330",
    "audio/se-mb-v-fight-hit-1.mp3": "7f55d02bcd31",
    "audio/se-mb-v-fight-hit-2.mp3": "a25f2da347c7",
    "audio/se-mb-v-fight-hit-3.mp3": "a5bab848a42d",
    "audio/se-mb-v-fight-hit-6.mp3": "11d0c74f0649",
    "audio/se-mb-v-fight-jump.mp3": "e6c89f79f129",
    "audio/se-mb-v-folter-drop.mp3": "e5819586c8a5",
    "audio/se-mb-v-folter-hit-1.mp3": "d0f555975b0f",
    "audio/se-mb-v-folter-lift.mp3": "6d5b45565820",
    "audio/se-mb-v-folter-shock-1.mp3": "ed4327381c43",
    "audio/se-mb-v-folter-shock-2.mp3": "5e4306227639",
    "audio/se-mb-v-folter-shock-3.mp3": "1b36cf9e67eb",
    "audio/se-mb-v-fubuki-flow.mp3": "a5e0bf21ff4f",
    "audio/se-mb-v-fubuki-hit-1.mp3": "3847720ff306",
    "audio/se-mb-v-fubuki-hit-2.mp3": "fafd629c73f3",
    "audio/se-mb-v-fubuki-hit-3.mp3": "8131e044ad1b",
    "audio/se-mb-v-fubuki-scatter.mp3": "4f29af6d890b",
    "audio/se-mb-v-fubuki-spin.mp3": "3ed7a57f26a6",
    "audio/se-mb-v-gaccha-flat.mp3": "1ad86745d247",
    "audio/se-mb-v-gaccha-hit.mp3": "ac9d6adbeee4",
    "audio/se-mb-v-gaccha-spring.mp3": "7dcadbc6aeec",
    "audio/se-mb-v-gaccho-bend.mp3": "79cd0cfc2270",
    "audio/se-mb-v-gaccho-boing.mp3": "f0fb203b7b83",
    "audio/se-mb-v-gaccho-bump.mp3": "eb8965e7fc10",
    "audio/se-mb-v-gaccho-hit.mp3": "1d713200d0f1",
    "audio/se-mb-v-gekka-dive.mp3": "36782fd8285a",
    "audio/se-mb-v-gekka-flower.mp3": "c30f85993c5c",
    "audio/se-mb-v-gekka-hit.mp3": "c07fa8129ed4",
    "audio/se-mb-v-gekka-jump.mp3": "985dd09bbabd",
    "audio/se-mb-v-gekka-moon.mp3": "18806e637996",
    "audio/se-mb-v-getsurin-burst.mp3": "5716caeca073",
    "audio/se-mb-v-getsurin-draw.mp3": "9586d1037243",
    "audio/se-mb-v-getsurin-full.mp3": "59ea30323533",
    "audio/se-mb-v-getsurin-hit.mp3": "6db72d027e2d",
    "audio/se-mb-v-giga-charge.mp3": "4432a3ce385a",
    "audio/se-mb-v-giga-erupt-1.mp3": "d202e9b2dff6",
    "audio/se-mb-v-giga-erupt-2.mp3": "5b44423cdc1b",
    "audio/se-mb-v-giga-fire.mp3": "c4c72e696e47",
    "audio/se-mb-v-giga-hit-1.mp3": "7870bf066770",
    "audio/se-mb-v-giga-hit-2.mp3": "bb6e16b325fc",
    "audio/se-mb-v-giga-hit-3.mp3": "ff3685d22d4d",
    "audio/se-mb-v-gigalight-fly.mp3": "3002d0e4afa8",
    "audio/se-mb-v-gigalight-hit-1.mp3": "c08e6e150af6",
    "audio/se-mb-v-gigalight-hit-2.mp3": "832343cd3162",
    "audio/se-mb-v-gigalight-hit-3.mp3": "b46ffc9df4e3",
    "audio/se-mb-v-gigalight-hit-4.mp3": "481ef8a862ac",
    "audio/se-mb-v-gigalight-spear.mp3": "0321219abb9b",
    "audio/se-mb-v-gigalight-swoop.mp3": "f373e0d081ec",
    "audio/se-mb-v-gigalight-throw.mp3": "1eb7fd5f0e24",
    "audio/se-mb-v-gigathunder-clouds.mp3": "bf8b3693d3a7",
    "audio/se-mb-v-gigathunder-hit-1.mp3": "d1c6e3f9e565",
    "audio/se-mb-v-gigathunder-hit-2.mp3": "42bac5bd3dd5",
    "audio/se-mb-v-gigathunder-pillar.mp3": "910aec2e121f",
    "audio/se-mb-v-gigathunder-step-1.mp3": "6a3a9be2ba5d",
    "audio/se-mb-v-gigathunder-step-2.mp3": "e526299a21a0",
    "audio/se-mb-v-gigathunder-step-3.mp3": "4209cbd677fb",
    "audio/se-mb-v-hanasaki-bloom.mp3": "7e8d135a0a88",
    "audio/se-mb-v-hanasaki-hit.mp3": "26deb87c1f90",
    "audio/se-mb-v-hanasaki-slide.mp3": "42bf6518c7ac",
    "audio/se-mb-v-hanasaki-split.mp3": "1cac7c256e21",
    "audio/se-mb-v-harite-hit.mp3": "ecec7502861b",
    "audio/se-mb-v-harite-swing.mp3": "53ece2be9ebc",
    "audio/se-mb-v-heel-drop.mp3": "e186d5a8ae36",
    "audio/se-mb-v-heel-fly.mp3": "fd586d67c89d",
    "audio/se-mb-v-heel-hit.mp3": "72495eab6293",
    "audio/se-mb-v-heel-raise.mp3": "2823017fad90",
    "audio/se-mb-v-highkick-hit.mp3": "99618abb19b3",
    "audio/se-mb-v-highkick-hop-1.mp3": "4bc1edb7b41f",
    "audio/se-mb-v-highkick-hop-2.mp3": "2ce610c00a29",
    "audio/se-mb-v-highkick-hop-3.mp3": "d4c4674989d8",
    "audio/se-mb-v-highkick-step.mp3": "5e3e845cbca6",
    "audio/se-mb-v-highkick-whip.mp3": "eaa5c6b56ba4",
    "audio/se-mb-v-hikka-hit.mp3": "89b60f13e370",
    "audio/se-mb-v-hikka-hop.mp3": "399a91435c97",
    "audio/se-mb-v-hikka-rise.mp3": "1c900b9879fa",
    "audio/se-mb-v-hikka-tear.mp3": "875f1a214bf1",
    "audio/se-mb-v-hisetsu-hit-1.mp3": "bb361deae90a",
    "audio/se-mb-v-hisetsu-hit-2.mp3": "17a0518db4db",
    "audio/se-mb-v-hisetsu-hit-3.mp3": "17bafb91d331",
    "audio/se-mb-v-hisetsu-hit-5.mp3": "30eaf9e11819",
    "audio/se-mb-v-hisetsu-hold.mp3": "dc123efdcf40",
    "audio/se-mb-v-hisetsu-snow.mp3": "abd9d956f0a5",
    "audio/se-mb-v-hyouka-crack-1.mp3": "7d5d264d0632",
    "audio/se-mb-v-hyouka-crack-2.mp3": "f0f2f49dedae",
    "audio/se-mb-v-hyouka-freeze.mp3": "8f1deed57200",
    "audio/se-mb-v-hyouka-hit-1.mp3": "461477659703",
    "audio/se-mb-v-hyouka-hit-2.mp3": "14b3ab8f7837",
    "audio/se-mb-v-hyouka-ice.mp3": "f0d26290b46a",
    "audio/se-mb-v-kaei-hit.mp3": "42337cb8699d",
    "audio/se-mb-v-kaei-real.mp3": "1dfe957e0d25",
    "audio/se-mb-v-kaei-shade-1.mp3": "92adac50d42e",
    "audio/se-mb-v-kaei-shade-2.mp3": "d3ac2ae71501",
    "audio/se-mb-v-kaei-shade-3.mp3": "98cd1f0a7328",
    "audio/se-mb-v-kage-burst.mp3": "970065487384",
    "audio/se-mb-v-kage-hit.mp3": "c02318aaac8f",
    "audio/se-mb-v-kage-run.mp3": "484724263018",
    "audio/se-mb-v-kage-sink.mp3": "a65e6806b060",
    "audio/se-mb-v-kahyou-fangs.mp3": "8e3432aed41e",
    "audio/se-mb-v-kahyou-grind.mp3": "8b01d6cc8654",
    "audio/se-mb-v-kahyou-hit-1.mp3": "9ce52491575b",
    "audio/se-mb-v-kahyou-hit-3.mp3": "636390d7a476",
    "audio/se-mb-v-kahyou-run.mp3": "9a5d264c50cd",
    "audio/se-mb-v-kahyou-stab.mp3": "e220fcebe4f7",
    "audio/se-mb-v-kaiten-grind.mp3": "7a5645a2702f",
    "audio/se-mb-v-kaiten-hit-1.mp3": "ef16be956433",
    "audio/se-mb-v-kaiten-hit-2.mp3": "9ae256d281d0",
    "audio/se-mb-v-kaiten-hit-3.mp3": "9e1ea2e9e108",
    "audio/se-mb-v-kaiten-hit-4.mp3": "95e2e7314839",
    "audio/se-mb-v-kaiten-jump.mp3": "73de603b6d35",
    "audio/se-mb-v-kaiten-spin-1.mp3": "3bef936264d4",
    "audio/se-mb-v-kaiten-spin-2.mp3": "3b4193dcfde6",
    "audio/se-mb-v-kaiten-spin-3.mp3": "7cc3bda49484",
    "audio/se-mb-v-kami-growl.mp3": "5312cc6a8f7f",
    "audio/se-mb-v-kami-hit.mp3": "95f958ea340b",
    "audio/se-mb-v-kami-jump.mp3": "a54b9c89b98d",
    "audio/se-mb-v-kami-letgo.mp3": "bd78063b3cc8",
    "audio/se-mb-v-kami-shake-1.mp3": "2cf17658ebdb",
    "audio/se-mb-v-kami-shake-2.mp3": "32529f3e78cf",
    "audio/se-mb-v-kami-shake-3.mp3": "9c8e42eaa60d",
    "audio/se-mb-v-kasumi-appear.mp3": "245254df9f5b",
    "audio/se-mb-v-kasumi-drift.mp3": "c944a74d6f27",
    "audio/se-mb-v-kasumi-hit.mp3": "be5487fa84b4",
    "audio/se-mb-v-kasumi-late.mp3": "8900248700e3",
    "audio/se-mb-v-kasumi-melt.mp3": "727c8c7db5d6",
    "audio/se-mb-v-knife-draw.mp3": "7e639b8216dd",
    "audio/se-mb-v-knife-hit-1.mp3": "a88f2e225bfe",
    "audio/se-mb-v-knife-hit-2.mp3": "07e4b454bf5f",
    "audio/se-mb-v-knife-swing.mp3": "f3109ee5f24b",
    "audio/se-mb-v-kurozakura-close.mp3": "262566f8b228",
    "audio/se-mb-v-kurozakura-hit-1.mp3": "53ded3ab3ecf",
    "audio/se-mb-v-kurozakura-hit-2.mp3": "d7d1690e3b84",
    "audio/se-mb-v-kurozakura-sheath.mp3": "b4971ad9fc0f",
    "audio/se-mb-v-kurozakura-swing.mp3": "5bf940890952",
    "audio/se-mb-v-kurozakura-tide.mp3": "71d5af97ee79",
    "audio/se-mb-v-kyomei-hit-1.mp3": "109a7baebdc6",
    "audio/se-mb-v-kyomei-hit-2.mp3": "523017961486",
    "audio/se-mb-v-kyomei-hit-3.mp3": "fa812edbbe7b",
    "audio/se-mb-v-kyomei-hit-4.mp3": "57b10c5c2b01",
    "audio/se-mb-v-kyomei-rear.mp3": "fec81b2ab6be",
    "audio/se-mb-v-kyomei-stomp-1.mp3": "5906f5e8af23",
    "audio/se-mb-v-kyomei-stomp-2.mp3": "b511fcd38cd7",
    "audio/se-mb-v-kyomei-stomp-3.mp3": "d4d50c10e6ce",
    "audio/se-mb-v-leap-dash.mp3": "6b288c8648e3",
    "audio/se-mb-v-leap-hit.mp3": "e48e6c6d7b54",
    "audio/se-mb-v-leap-spin.mp3": "d6ea8f980f4e",
    "audio/se-mb-v-legarc-crouch.mp3": "ce6fea28d8e1",
    "audio/se-mb-v-legarc-hit.mp3": "0778052c3814",
    "audio/se-mb-v-legarc-sweep.mp3": "dbfde3470f51",
    "audio/se-mb-v-light-gather.mp3": "e0b71a1aebc3",
    "audio/se-mb-v-light-ground.mp3": "6600894b4085",
    "audio/se-mb-v-light-hit.mp3": "a3e175bcdc07",
    "audio/se-mb-v-light-sweep.mp3": "e438c10b5c79",
    "audio/se-mb-v-mega-charge.mp3": "3e8a59deac4c",
    "audio/se-mb-v-mega-fire.mp3": "36aa66b9bb2a",
    "audio/se-mb-v-mega-hit.mp3": "ceb8ba280267",
    "audio/se-mb-v-mega-puff.mp3": "4b172ec793cd",
    "audio/se-mb-v-meteor-dive.mp3": "12d6ae7e6dd4",
    "audio/se-mb-v-meteor-gleam.mp3": "f7639933b129",
    "audio/se-mb-v-meteor-hit.mp3": "2b9a0203000f",
    "audio/se-mb-v-meteor-jump.mp3": "bb2acfd48f80",
    "audio/se-mb-v-meteor-skid.mp3": "5a314d6bb4de",
    "audio/se-mb-v-mirage-appear.mp3": "c15cd3efa6e7",
    "audio/se-mb-v-mirage-back.mp3": "45acdc8ed66d",
    "audio/se-mb-v-mirage-fade-1.mp3": "9e423f1d97dc",
    "audio/se-mb-v-mirage-fade-2.mp3": "28a8884810d4",
    "audio/se-mb-v-mirage-fade-3.mp3": "49f5fa165548",
    "audio/se-mb-v-mirage-hit.mp3": "de2cf18ac19e",
    "audio/se-mb-v-mirage-split.mp3": "28a9f347ab67",
    "audio/se-mb-v-mocchan-hit.mp3": "198640009190",
    "audio/se-mb-v-mocchan-hop-1.mp3": "6b4b6a969340",
    "audio/se-mb-v-mocchan-hop-2.mp3": "6bd36c9c4f42",
    "audio/se-mb-v-mocchan-shrink.mp3": "246592884bb5",
    "audio/se-mb-v-mochiki-hit.mp3": "da9602db6ac9",
    "audio/se-mb-v-mochiki-jump.mp3": "e38a994133ff",
    "audio/se-mb-v-mochiki-peel.mp3": "46ce2c5ffec4",
    "audio/se-mb-v-mochiki-snap.mp3": "1a3aa4408922",
    "audio/se-mb-v-monta-bounce-1.mp3": "33ffcd7fa9e0",
    "audio/se-mb-v-monta-bounce-2.mp3": "0584788ac49e",
    "audio/se-mb-v-monta-hit.mp3": "c9e3326a6b69",
    "audio/se-mb-v-monta-inhale.mp3": "1b2e4ff383d7",
    "audio/se-mb-v-mossama-hit.mp3": "b571399d6663",
    "audio/se-mb-v-mossama-push.mp3": "d9cf718ecee7",
    "audio/se-mb-v-mossama-stomp-1.mp3": "28cbf545bfd4",
    "audio/se-mb-v-mossama-stomp-2.mp3": "9751f100bf11",
    "audio/se-mb-v-mossaman-dive.mp3": "654c762e7042",
    "audio/se-mb-v-mossaman-hit.mp3": "d6ffb0af238b",
    "audio/se-mb-v-mossaman-lift.mp3": "8dc613f58a01",
    "audio/se-mb-v-mossaman-pop.mp3": "e9ca58adb5d0",
    "audio/se-mb-v-mossaman-pose.mp3": "8a2828a91513",
    "audio/se-mb-v-mossaman-stick.mp3": "7ee2c12cdb1c",
    "audio/se-mb-v-mossaman-takeoff.mp3": "b9655363a277",
    "audio/se-mb-v-nage-crash.mp3": "10d7e04e2194",
    "audio/se-mb-v-nage-grab.mp3": "a2dfe9d3ce21",
    "audio/se-mb-v-nage-release.mp3": "71030a9362ec",
    "audio/se-mb-v-nage-swing-1.mp3": "43feffe53388",
    "audio/se-mb-v-nage-swing-2.mp3": "077332b44c01",
    "audio/se-mb-v-nagekiss-hit.mp3": "1f52765b7cf0",
    "audio/se-mb-v-nagekiss-kiss.mp3": "c305ee010c14",
    "audio/se-mb-v-nagekiss-melt.mp3": "3e5b26d3b403",
    "audio/se-mb-v-nagekiss-throw.mp3": "032545a8380d",
    "audio/se-mb-v-nightraid-creep.mp3": "5a3720fbd2cf",
    "audio/se-mb-v-nightraid-hit-1.mp3": "378d21a6201d",
    "audio/se-mb-v-nightraid-hit-2.mp3": "d44d4ea6099f",
    "audio/se-mb-v-nightraid-hit-3.mp3": "7bde76cbb08d",
    "audio/se-mb-v-nightraid-hit-4.mp3": "257ece7c8693",
    "audio/se-mb-v-nightraid-rise-1.mp3": "644094eef436",
    "audio/se-mb-v-nightraid-rise-2.mp3": "db7ca0997892",
    "audio/se-mb-v-nightraid-rise-3.mp3": "ec4135ba7629",
    "audio/se-mb-v-nightraid-sink.mp3": "7e95b7ccd13e",
    "audio/se-mb-v-oufuu-back.mp3": "646055c3c986",
    "audio/se-mb-v-oufuu-hit-1.mp3": "15c74a75bd1f",
    "audio/se-mb-v-oufuu-hit-2.mp3": "9163e8f06a95",
    "audio/se-mb-v-oufuu-swing.mp3": "36d26f9e2e4f",
    "audio/se-mb-v-oufuu-turn.mp3": "c4f0035e4a9e",
    "audio/se-mb-v-ouga-chew.mp3": "74429e48f942",
    "audio/se-mb-v-ouga-hit.mp3": "5487f21bcb0b",
    "audio/se-mb-v-ouga-melt.mp3": "fd7be0563e91",
    "audio/se-mb-v-ouga-open.mp3": "366f60ec2912",
    "audio/se-mb-v-ouran-fire.mp3": "ec7ef838167e",
    "audio/se-mb-v-ouran-float.mp3": "a5a1240e36f1",
    "audio/se-mb-v-ouran-hit-1.mp3": "13df1c2de1df",
    "audio/se-mb-v-ouran-hit-2.mp3": "2f9969e51ae7",
    "audio/se-mb-v-ouran-hit-3.mp3": "774ad3aceb4c",
    "audio/se-mb-v-ouran-hit-4.mp3": "5e5fd5de83a3",
    "audio/se-mb-v-ouran-snap.mp3": "1777882062c2",
    "audio/se-mb-v-perorin-hit.mp3": "6c0b02766bb6",
    "audio/se-mb-v-perorin-lick.mp3": "8b676ea209a4",
    "audio/se-mb-v-perorin-shiver.mp3": "81452c4eaa9a",
    "audio/se-mb-v-perorin-snap.mp3": "ef6dc74cbcef",
    "audio/se-mb-v-rai-charge.mp3": "c0a8f83a0e43",
    "audio/se-mb-v-rai-hit.mp3": "379d159a30ca",
    "audio/se-mb-v-rai-shock.mp3": "88497c0b0323",
    "audio/se-mb-v-rai-slump.mp3": "fe7940271392",
    "audio/se-mb-v-raicombo-charge.mp3": "3445acb61dfd",
    "audio/se-mb-v-raicombo-hit-1.mp3": "12b8547ae315",
    "audio/se-mb-v-raicombo-hit-2.mp3": "19d8571472ce",
    "audio/se-mb-v-raicombo-hit-3.mp3": "7f6469c4d955",
    "audio/se-mb-v-raicombo-hit-4.mp3": "0bbd9f197d6f",
    "audio/se-mb-v-raicombo-push.mp3": "41638bdec450",
    "audio/se-mb-v-rave-crash.mp3": "8ddff01b246b",
    "audio/se-mb-v-rave-dash-1.mp3": "2b2e0cfc2a46",
    "audio/se-mb-v-rave-dash-2.mp3": "63b9f587fdd8",
    "audio/se-mb-v-rave-dash-3.mp3": "c489c79c5eff",
    "audio/se-mb-v-rave-hit-1.mp3": "7a60e1053d29",
    "audio/se-mb-v-rave-hit-6.mp3": "88c008b84532",
    "audio/se-mb-v-ray1-charge.mp3": "5de0342b7837",
    "audio/se-mb-v-ray1-hit.mp3": "6c3ce72bfc62",
    "audio/se-mb-v-reiki-blow.mp3": "aa56bc8c537d",
    "audio/se-mb-v-reiki-breathe.mp3": "9d112f1ad5c1",
    "audio/se-mb-v-reiki-crack.mp3": "a71d7ca40286",
    "audio/se-mb-v-reiki-freeze.mp3": "4d826d03c26d",
    "audio/se-mb-v-reiki-hit.mp3": "d50524a0fa79",
    "audio/se-mb-v-reiou-fade.mp3": "0470cadd2ab4",
    "audio/se-mb-v-reiou-hit-1.mp3": "860881670727",
    "audio/se-mb-v-reiou-hit-2.mp3": "9c883e8e566b",
    "audio/se-mb-v-reiou-petal.mp3": "c85eca910050",
    "audio/se-mb-v-reiou-suck.mp3": "4d97df1edd55",
    "audio/se-mb-v-rikka-hit-1.mp3": "46b5b0b2b24a",
    "audio/se-mb-v-rikka-hit-2.mp3": "1bf1b0713957",
    "audio/se-mb-v-rikka-hit-3.mp3": "88971ada551a",
    "audio/se-mb-v-rikka-hit-7.mp3": "5ab66de4f2b6",
    "audio/se-mb-v-rikka-petal-1.mp3": "e8250d67765b",
    "audio/se-mb-v-rikka-petal-2.mp3": "b5e84f83cc11",
    "audio/se-mb-v-rikka-petal-3.mp3": "624e2825b4ee",
    "audio/se-mb-v-rikka-vanish.mp3": "914ae310602e",
    "audio/se-mb-v-rising-charge.mp3": "d39a2761f274",
    "audio/se-mb-v-rising-dash.mp3": "3dfac2f0078c",
    "audio/se-mb-v-rising-hit-1.mp3": "55b17086f72e",
    "audio/se-mb-v-rising-hit-2.mp3": "19f356fb069b",
    "audio/se-mb-v-rising-hit-3.mp3": "fc5d481f96a2",
    "audio/se-mb-v-rising-rise.mp3": "f96e20872c79",
    "audio/se-mb-v-rolling-curl.mp3": "b89a83d8602d",
    "audio/se-mb-v-rolling-hit.mp3": "0a4babe3c06f",
    "audio/se-mb-v-rolling-roll.mp3": "c4d0dcab00b0",
    "audio/se-mb-v-rolling-uncurl.mp3": "95f2045cffb3",
    "audio/se-mb-v-seiken-gust.mp3": "532507924127",
    "audio/se-mb-v-seiken-hit.mp3": "c1b3313cad33",
    "audio/se-mb-v-seiken-skid.mp3": "9ae7db3aa732",
    "audio/se-mb-v-seiken-stance.mp3": "631d0c889c8b",
    "audio/se-mb-v-senka-drop.mp3": "b99054a96f7f",
    "audio/se-mb-v-senka-flick.mp3": "e26d1a41cad6",
    "audio/se-mb-v-senka-hit-1.mp3": "6fc3b3ea34d2",
    "audio/se-mb-v-senka-hit-2.mp3": "dffc423655ae",
    "audio/se-mb-v-senka-hit-3.mp3": "5fbe4b64afd5",
    "audio/se-mb-v-senka-hit-7.mp3": "8cf21f7fc88b",
    "audio/se-mb-v-senkahyou-hit-1.mp3": "4204d880598f",
    "audio/se-mb-v-senkahyou-hit-2.mp3": "66c61325e53c",
    "audio/se-mb-v-senkahyou-hit-3.mp3": "15ca337f7442",
    "audio/se-mb-v-senkahyou-hit-4.mp3": "ec22f1dbb7dd",
    "audio/se-mb-v-senkahyou-storm.mp3": "a4ce90e69455",
    "audio/se-mb-v-senkahyou-sweep.mp3": "2693a7ad4327",
    "audio/se-mb-v-sensou-claws.mp3": "2dc7ff965129",
    "audio/se-mb-v-sensou-hit-1.mp3": "51c2de258cd6",
    "audio/se-mb-v-sensou-hit-2.mp3": "24b47ecdaf79",
    "audio/se-mb-v-sensou-petals.mp3": "9c6053bafcea",
    "audio/se-mb-v-shidare-bind.mp3": "454624eca4e9",
    "audio/se-mb-v-shidare-droop.mp3": "0a86d1a90d1b",
    "audio/se-mb-v-shidare-hit-1.mp3": "fd84a5ca6926",
    "audio/se-mb-v-shidare-hit-2.mp3": "36af2647bc0c",
    "audio/se-mb-v-shidare-hit-3.mp3": "ad68f019b92e",
    "audio/se-mb-v-shidare-release.mp3": "de5fe8f6c1d5",
    "audio/se-mb-v-shidare-sprout.mp3": "be6bbd85b033",
    "audio/se-mb-v-shuro-hit-1.mp3": "f8e607492b4d",
    "audio/se-mb-v-shuro-hit-2.mp3": "1864f9ec2c34",
    "audio/se-mb-v-shuro-hit-3.mp3": "c176dc66904f",
    "audio/se-mb-v-shuro-inhale.mp3": "727500e299fa",
    "audio/se-mb-v-shuro-shadow.mp3": "4c05a954e28a",
    "audio/se-mb-v-sidare-droop.mp3": "a6c86d2614b3",
    "audio/se-mb-v-sidare-hit.mp3": "5dffa23e6ddc",
    "audio/se-mb-v-sidare-swing-1.mp3": "168127cb638d",
    "audio/se-mb-v-sidare-swing-2.mp3": "d5fe2a1925f0",
    "audio/se-mb-v-single-aim.mp3": "a72e5ed8e3da",
    "audio/se-mb-v-single-clink.mp3": "652477644712",
    "audio/se-mb-v-single-hit.mp3": "de08d3fcd049",
    "audio/se-mb-v-single-shot.mp3": "915d5b5fe720",
    "audio/se-mb-v-slant-hit-1.mp3": "c41ed4219656",
    "audio/se-mb-v-slant-hit-2.mp3": "b71f2cee8742",
    "audio/se-mb-v-slant-slide.mp3": "e4350df3deab",
    "audio/se-mb-v-slant-snap.mp3": "3a19d0ac4cf4",
    "audio/se-mb-v-sonic-hit-1.mp3": "0c107acfded3",
    "audio/se-mb-v-sonic-hit-2.mp3": "044ec8adceee",
    "audio/se-mb-v-sonic-leap.mp3": "60b942b60f36",
    "audio/se-mb-v-spin-hit-1.mp3": "ac0f43a971b2",
    "audio/se-mb-v-spin-hit-2.mp3": "9277d459cd9a",
    "audio/se-mb-v-spin-hit-3.mp3": "e212a588afbe",
    "audio/se-mb-v-spin-hit-4.mp3": "1f90fe085bc5",
    "audio/se-mb-v-spin-loop.mp3": "230420ad461b",
    "audio/se-mb-v-square-close.mp3": "cd3170854650",
    "audio/se-mb-v-square-hit-1.mp3": "d375118b228c",
    "audio/se-mb-v-square-hit-2.mp3": "928041fa6161",
    "audio/se-mb-v-square-hit-3.mp3": "a31adcb47fca",
    "audio/se-mb-v-square-hit-4.mp3": "c5e609e67d6c",
    "audio/se-mb-v-starburst-dash.mp3": "d1cea79ed152",
    "audio/se-mb-v-starburst-freeze.mp3": "7e75cc4322ec",
    "audio/se-mb-v-starburst-hit-1.mp3": "b7c31a59e52a",
    "audio/se-mb-v-starburst-hit-10.mp3": "195c1a16b691",
    "audio/se-mb-v-starburst-hit-2.mp3": "5fdc7606c57f",
    "audio/se-mb-v-starburst-hit-3.mp3": "6f3f7b58fe87",
    "audio/se-mb-v-starburst-pop.mp3": "3dbc95333c0b",
    "audio/se-mb-v-starburst-sheath.mp3": "7e7ca3dc3a6e",
    "audio/se-mb-v-starburst-stance.mp3": "48a76179b9d6",
    "audio/se-mb-v-starburst-stream.mp3": "5e46269cae93",
    "audio/se-mb-v-starburst-thrust.mp3": "ff47298b16ab",
    "audio/se-mb-v-straight-hit.mp3": "4ce8e5cc3562",
    "audio/se-mb-v-straight-knee.mp3": "1a61209cf4db",
    "audio/se-mb-v-straight-step.mp3": "590b8867331c",
    "audio/se-mb-v-stunner-bind.mp3": "d036fa907a30",
    "audio/se-mb-v-stunner-charge.mp3": "abb80ed303ce",
    "audio/se-mb-v-stunner-hit.mp3": "8d4fdf045c95",
    "audio/se-mb-v-stunner-throw.mp3": "574be2d9c939",
    "audio/se-mb-v-summer-crouch.mp3": "107d0614543f",
    "audio/se-mb-v-summer-flip-1.mp3": "d89cabe29992",
    "audio/se-mb-v-summer-flip-2.mp3": "ef49059ca056",
    "audio/se-mb-v-summer-hit-1.mp3": "cba3cf0cfd44",
    "audio/se-mb-v-summer-hit-2.mp3": "89525b2a1c1b",
    "audio/se-mb-v-superback-bound.mp3": "192a8f01b126",
    "audio/se-mb-v-superback-hit-1.mp3": "e0441d1fb4cf",
    "audio/se-mb-v-superback-hit-2.mp3": "10ab4ed56065",
    "audio/se-mb-v-superback-slam.mp3": "de3fe0978cbd",
    "audio/se-mb-v-superback-whirl.mp3": "ad28b50cea34",
    "audio/se-mb-v-taiatari-hit.mp3": "38e028d09db9",
    "audio/se-mb-v-taiatari-run-1.mp3": "880be5caf4bd",
    "audio/se-mb-v-taiatari-run-2.mp3": "16dc23721721",
    "audio/se-mb-v-taiatari-skid.mp3": "6dcbe690fe18",
    "audio/se-mb-v-tempest-hit-1.mp3": "ee15622516e8",
    "audio/se-mb-v-tempest-hit-2.mp3": "72f32110894d",
    "audio/se-mb-v-tempest-hit-3.mp3": "c70969e385a6",
    "audio/se-mb-v-tempest-hit-4.mp3": "bef6ec3f4741",
    "audio/se-mb-v-tempest-whirl.mp3": "d7a401069a01",
    "audio/se-mb-v-tempest-wind.mp3": "554d7a143b55",
    "audio/se-mb-v-thunder-cloud.mp3": "43030006ed06",
    "audio/se-mb-v-thunder-hit.mp3": "743558f3ae92",
    "audio/se-mb-v-thunder-spark.mp3": "ae97e263b2c2",
    "audio/se-mb-v-tsuki-dash.mp3": "58787c542108",
    "audio/se-mb-v-tsuki-hit.mp3": "bb55ca80b6e8",
    "audio/se-mb-v-tsuki-lift.mp3": "e07b3b6b9a35",
    "audio/se-mb-v-tsuki-scrape-1.mp3": "1aa906095cb9",
    "audio/se-mb-v-tsuki-scrape-2.mp3": "08401943ffa5",
    "audio/se-mb-v-tsuki-toss.mp3": "1c84b7bef9b7",
    "audio/se-mb-v-urami-drop.mp3": "ac0e7516593e",
    "audio/se-mb-v-urami-hit.mp3": "8c09fba46f57",
    "audio/se-mb-v-urami-open.mp3": "66098e7a5369",
    "audio/se-mb-v-urami-paper.mp3": "3b831b960cf5",
    "audio/se-mb-v-urami-pop.mp3": "450784f2e37c",
    "audio/se-mb-v-urami-shut.mp3": "b77ec3d0ed2a",
    "audio/se-mb-v-urami-throw.mp3": "26adbbdeae04",
    "audio/se-mb-v-urami-write.mp3": "53dd873b5e23",
    "audio/se-mb-v-vorpal-charge.mp3": "c3c11f93ae8e",
    "audio/se-mb-v-vorpal-hit.mp3": "9c2dd9de5631",
    "audio/se-mb-v-vorpal-pierce.mp3": "dcf716075e2a",
    "audio/se-mb-v-vorpal-thrust.mp3": "87773e87b725",
    "audio/se-mb-v-wantsu-hit-1.mp3": "d0ab644493f5",
    "audio/se-mb-v-wantsu-hit-2.mp3": "2e7cc2585424",
    "audio/se-mb-v-wantsu-slide.mp3": "b758b6834b28",
    "audio/se-mb-v-wantsu-stand.mp3": "fce729435564",
    "audio/se-mb-v-yoiyami-hit-1.mp3": "b66101f3eeb2",
    "audio/se-mb-v-yoiyami-hit-2.mp3": "6a615f30eeae",
    "audio/se-mb-v-yoiyami-moon.mp3": "4cc5807bd837",
    "audio/se-mb-v-yoiyami-night.mp3": "4f98a04a31ae",
    "audio/se-mb-v-yoiyami-vanish.mp3": "bbe4b93b945e",
    "audio/se-mb-v-zessen-drag.mp3": "e97899b53bff",
    "audio/se-mb-v-zessen-gather.mp3": "861657ce3531",
    "audio/se-mb-v-zessen-hit-2.mp3": "6109b48a2bcf",
    "audio/se-mb-v-zessen-hit.mp3": "c28b2697303f",
    "audio/se-mb-v-zessen-raise.mp3": "9eb010d27d67",
    "audio/se-mb-v-zetsuei-appear.mp3": "8468850668dd",
    "audio/se-mb-v-zetsuei-dance.mp3": "0f9f1b0d9ecd",
    "audio/se-mb-v-zetsuei-hit-1.mp3": "f560414881d0",
    "audio/se-mb-v-zetsuei-hit-2.mp3": "76f8380b1841",
    "audio/se-mb-v-zetsuei-hit-3.mp3": "9e8b7090a3b7",
    "audio/se-mb-v-zetsuei-hit-9.mp3": "6404628509e0",
    "audio/se-mb-v-zetsuei-vanish.mp3": "f236585abdd9",
    "audio/se-mb-w-2.mp3": "adaee91ee162",
    "audio/se-mb-w-3.mp3": "b78e69aed046",
    "audio/se-ms-big-boom.mp3": "b212bf5b3a7e",
    "audio/se-ms-big-rise.mp3": "4d1f4de5bc34",
    "audio/se-ms-cheer.mp3": "674795f6861d",
    "audio/se-ms-cut-rise.mp3": "3c1b180bb900",
    "audio/se-ms-dark.mp3": "9c1bd2496818",
    "audio/se-ms-fanfare.mp3": "87e2fa7811eb",
    "audio/se-ms-fire.mp3": "aa27d8c3a136",
    "audio/se-ms-kiki-charge.mp3": "efbad691f5f6",
    "audio/se-ms-kiki-hit.mp3": "e7d872622471",
    "audio/se-ms-ko.mp3": "e55d203c0d7e",
    "audio/se-ms-magic-l.mp3": "30681b04401a",
    "audio/se-ms-magic-s.mp3": "4a377f945170",
    "audio/se-ms-miss.mp3": "fd4abffe2d6e",
    "audio/se-ms-slash-l.mp3": "6f7ea094393b",
    "audio/se-ms-slash-s.mp3": "187b66145cc3",
    "audio/se-ms-strike-l.mp3": "2b35673e98e5",
    "audio/se-ms-strike-s.mp3": "5323808ea091",
    "audio/se-ms-thunder.mp3": "89d64f5e9f81",
    "audio/se-ms-water.mp3": "4370afbb690f",
    "audio/se-pk-alt-charge.mp3": "99300655d4fa",
    "audio/se-pk-alt-open.mp3": "c12e194a667f",
    "audio/se-pk-cut.mp3": "2efca501a214",
    "audio/se-pk-deal.mp3": "eea36efb3535",
    "audio/se-pk-flip.mp3": "3654bb00b253",
    "audio/se-pk-hold.mp3": "74eabf78a58b",
    "audio/se-pk-kira-charge.mp3": "71d6ebfedf66",
    "audio/se-pk-kira-open.mp3": "048a991ffb3b",
    "audio/se-pk-open.mp3": "f86f48d8821e",
    "audio/se-pk-result.mp3": "96247c67b2b4",
    "audio/se-pk-rustle.mp3": "71a866372e8d",
    "audio/se-pk-shine.mp3": "8adf9048d7b9",
    "audio/se-raid-bell.mp3": "e8fef734cfde",
    "audio/se-raid-boom-big.mp3": "d5a65b75c30e",
    "audio/se-raid-boom.mp3": "a3fa2d5cfa16",
    "audio/se-raid-charge.mp3": "c4e9c04bd61e",
    "audio/se-raid-dark.mp3": "9af270e5019d",
    "audio/se-raid-gas.mp3": "62a48f18699f",
    "audio/se-raid-gong.mp3": "ec0975c76970",
    "audio/se-raid-ice.mp3": "1e2f2ab3c0ab",
    "audio/se-raid-punch.mp3": "8b1e7fc8c8aa",
    "audio/se-raid-slash.mp3": "5c7a5a1dc9b3",
    "audio/se-raid-whoosh.mp3": "d741752e2574",
    "audio/se-rt-disc-rare.mp3": "a88f441f3363",
    "audio/se-rt-disc.mp3": "4b7cb07a30d5",
    "audio/se-rt-donation.mp3": "ec5ead0919e0",
    "audio/se-rt-enh-line.mp3": "2c29d77d9e1b",
    "audio/se-rt-enh.mp3": "0ff488a5dedb",
    "audio/se-rt-fusion.mp3": "228abb6d38c8",
    "audio/se-rt-limit.mp3": "44d04d2c3883",
    "audio/se-rt-offering.mp3": "d57b568165c7",
    "audio/se-rt-reincarnate.mp3": "562773ba7dcb",
    "audio/se-rt-soul1.mp3": "3db45d20b99e",
    "audio/se-rt-soul2.mp3": "048c15f16984",
    "audio/se-rt-soul3.mp3": "8c866f9efa33",
    "audio/se-rt-soul4.mp3": "c32ba552e1eb",
    "audio/se-rt-soul5.mp3": "af0809e7b949",
    "audio/se-rt-transcend.mp3": "0cc2e5d73e51",
    "audio/se-rw-buy.mp3": "437dfd76a1ca",
    "audio/se-rw-gift.mp3": "3fc6bef555db",
    "audio/se-rw-happy.mp3": "ea1916fcb6a4",
    "audio/se-rw-regist.mp3": "596f0c5e9962",
    "audio/se-rw-small.mp3": "0c090a808e81",
    "audio/se-rw-special.mp3": "7b1071227781",
    "audio/se-su-appear.mp3": "7dde896ebd7f",
    "audio/se-su-bad.mp3": "566561230028",
    "audio/se-su-drum.mp3": "65c09bd9b3fa",
    "audio/se-su-fail.mp3": "b233e6edec4a",
    "audio/se-su-flash.mp3": "1dde14172fd0",
    "audio/se-su-fuse-light.mp3": "1cd3ef69adfe",
    "audio/se-su-fuse-spin.mp3": "44746ccf6171",
    "audio/se-su-gather.mp3": "575e3a51b7e0",
    "audio/se-su-go.mp3": "388f3803b82d",
    "audio/se-su-grand.mp3": "62c82143d930",
    "audio/se-su-great.mp3": "c9589fbd7f19",
    "audio/se-su-impact.mp3": "c860f99fe23d",
    "audio/se-su-levelup-s.mp3": "80fd4a572ae9",
    "audio/se-su-levelup.mp3": "bd831bd481f8",
    "audio/se-su-lose.mp3": "39a998d6a9e8",
    "audio/se-su-period.mp3": "df76a3e32b7b",
    "audio/se-su-place.mp3": "b98f807588cf",
    "audio/se-su-praise.mp3": "2601336b112f",
    "audio/se-su-qi.mp3": "394f4459cd1d",
    "audio/se-su-sparkle.mp3": "0b49d33d57f6",
    "audio/se-su-step.mp3": "46a1734bf938",
    "audio/se-su-success.mp3": "a499f1d0acd6",
    "audio/se-su-throw.mp3": "fa662f9c1f9d",
    "audio/se-su-use.mp3": "36977501f801",
    "audio/se-su-whoosh.mp3": "395bfd53fae3",
    "audio/se-su-win.mp3": "87c546b283d6",
    "audio/se-xmas-bell-toll-omen-x3.mp3": "999880760e7e",
    "audio/se-xmas-bell-toll-omen.mp3": "439abbb3dcc2",
    "audio/se-xmas-clock-strike.mp3": "b855d1fe53e0",
    "audio/se-xmas-clock-tick.mp3": "e4c2aa8548b3",
    "audio/se-xmas-clock-tock.mp3": "f7ad3a7a9784",
    "audio/se-xmas-door-close-2.mp3": "2620f6e46aa5",
    "audio/se-xmas-door-close.mp3": "e3394a973445",
    "audio/se-xmas-door-creak.mp3": "769ffe0086a9",
    "audio/se-xmas-door-slam-far.mp3": "8fa2274b94ed",
    "audio/se-xmas-fall-heavy.mp3": "12b9e9b365ad",
    "audio/se-xmas-glass-break.mp3": "0ed694ed6846",
    "audio/se-xmas-glass-shatter.mp3": "d134f2d454c6",
    "audio/se-xmas-gust.mp3": "35524a0cb585",
    "audio/se-xmas-heartbeat-slow.mp3": "3c94c9fc8353",
    "audio/se-xmas-knock-heavy-1.mp3": "a1a1915c80f5",
    "audio/se-xmas-knock-heavy-2.mp3": "e03178e21240",
    "audio/se-xmas-knock-wood-1.mp3": "44a832b34110",
    "audio/se-xmas-knock-wood-2.mp3": "e8383d6ed10e",
    "audio/se-xmas-knock-wood-3.mp3": "430c531b334a",
    "audio/se-xmas-love-afterglow.mp3": "2f18719cf4d0",
    "audio/se-xmas-love-shimmer.mp3": "3057940969cf",
    "audio/se-xmas-memory-in.mp3": "cafd52ea05fc",
    "audio/se-xmas-novel-laugh.mp3": "3d471d7fc744",
    "audio/se-xmas-scream-distant.mp3": "bd1155aab31e",
    "audio/se-xmas-steps-snow.mp3": "cecfda1716f1",
    "audio/se-xmas-steps-wood-stairs.mp3": "ad14d2ba34a5",
    "audio/se-xmas-steps-wood.mp3": "7fcd2506a2c5",
    "audio/se-xmas-swell-reverse.mp3": "cbe822989d65",
    "audio/se-xmas-wail-ghost.mp3": "a4ea5ff89e91",
    "audio/se-xmas-wind-gust-long.mp3": "616de60bc1ab",
    "audio/se-xmas-wind-whistle.mp3": "9866200bea3e",
    "audio/voice-fx-ae.mp3": "e62edcf8702a",
    "audio/voice-fx-am.mp3": "f202faa9a0f7",
    "audio/voice-result2-atsu_ae_1.mp3": "4efb9cd0dff0",
    "audio/voice-result2-atsu_ae_2.mp3": "9886ba014ef5",
    "audio/voice-result2-atsu_am_1.mp3": "22db046521d9",
    "audio/voice-result2-atsu_am_2.mp3": "d6bd58ac538d",
    "audio/voice-result2-atsu_fc_1.mp3": "32864575ca6f",
    "audio/voice-result2-atsu_fc_2.mp3": "b5f354426ccc",
    "audio/voice-result2-dra_ae_1.mp3": "1c5b00370652",
    "audio/voice-result2-dra_ae_2.mp3": "547e22995f5c",
    "audio/voice-result2-dra_am_1.mp3": "e1f12cf1a59a",
    "audio/voice-result2-dra_am_2.mp3": "f88b6026694a",
    "audio/voice-result2-dra_fc_1.mp3": "292850542606",
    "audio/voice-result2-dra_fc_2.mp3": "dd23b4538967",
    "audio/voice-result2-erubin_ae_1.mp3": "8924bcaaa895",
    "audio/voice-result2-erubin_ae_2.mp3": "74c335c0107f",
    "audio/voice-result2-erubin_am_1.mp3": "c8f8e6f84e30",
    "audio/voice-result2-erubin_am_2.mp3": "67c8210833f6",
    "audio/voice-result2-erubin_fc_1.mp3": "f2805ff4d565",
    "audio/voice-result2-erubin_fc_2.mp3": "3833b9ee3203",
    "audio/voice-result2-kiki_ae_1.mp3": "caead30651c7",
    "audio/voice-result2-kiki_ae_2.mp3": "2ca7cff209f7",
    "audio/voice-result2-kiki_am_1.mp3": "31952d2ce09b",
    "audio/voice-result2-kiki_am_2.mp3": "02e96d41e4eb",
    "audio/voice-result2-kiki_fc_1.mp3": "29d1ebbc0b9a",
    "audio/voice-result2-kiki_fc_2.mp3": "29b2ba0ed7e0",
    "audio/voice-result2-kyuko_ae_1.mp3": "2f9577a25090",
    "audio/voice-result2-kyuko_ae_2.mp3": "f797d300e05c",
    "audio/voice-result2-kyuko_am_1.mp3": "7a0c27c0ddf3",
    "audio/voice-result2-kyuko_am_2.mp3": "6512f277f08b",
    "audio/voice-result2-kyuko_fc_1.mp3": "0875f4fc7382",
    "audio/voice-result2-kyuko_fc_2.mp3": "fc4b920a4ae2",
    "audio/voice-result2-momosuke_ae_1.mp3": "b95a96d1db74",
    "audio/voice-result2-momosuke_ae_2.mp3": "4512cac41630",
    "audio/voice-result2-momosuke_am_1.mp3": "35a195aeddac",
    "audio/voice-result2-momosuke_am_2.mp3": "7b2908091f91",
    "audio/voice-result2-momosuke_fc_1.mp3": "2c1aa161ccf9",
    "audio/voice-result2-momosuke_fc_2.mp3": "91ddd2f658f5",
    "audio/voice-result2-mua_ae_1.mp3": "2d2e4ae4f76a",
    "audio/voice-result2-mua_ae_2.mp3": "2cc3b1c4235e",
    "audio/voice-result2-mua_am_1.mp3": "9ece7aea00f9",
    "audio/voice-result2-mua_am_2.mp3": "5eaa37cfe4c8",
    "audio/voice-result2-mua_fc_1.mp3": "17cb87627ad9",
    "audio/voice-result2-mua_fc_2.mp3": "8adef0b89534",
    "audio/voice-result2-sorashido_ae_1.mp3": "9cef4946ea61",
    "audio/voice-result2-sorashido_ae_2.mp3": "26593f1b8db1",
    "audio/voice-result2-sorashido_am_1.mp3": "391140fb8c0b",
    "audio/voice-result2-sorashido_am_2.mp3": "3e772f35f41e",
    "audio/voice-result2-sorashido_fc_1.mp3": "1a87df507330",
    "audio/voice-result2-sorashido_fc_2.mp3": "e8ea0759bd57",
    "audio/綺季一閃_～花雪に舞う詠姫～.mp3": "099d201c53b1",
// </audio-cache-keys>
  };
  // 表に無い音源はキーを付けない(取り違えて404にするより、キャッシュが残るほうがまだ軽い)
  const audioUrlWithKey = (url) => {
    const key = AUDIO_CACHE_KEYS[url];
    return key ? `${url}?v=${key}` : url;
  };
  // 本編の音量の目盛り(0〜100 の1刻み)→ 口の大きさ。事件簿の音量と同じ聞こえ方の曲線(2026-11-30 社長「音量システムベースは本編採用して」・台帳 r1130)。
  //   大きさ = (目盛り/100) の k 乗。効果音・ボタンの音・お知らせの動画は 3乗、曲(ジングルも)は 4乗。小さい側が細かく効き、1 はほぼ無音。
  //   100 は前と同じ大きさ(効果音 1・曲 0.55)、50 も前とほぼ同じ(効果音 -18dB・曲 -24dB)。保存の値(mh_se_volume・mh_bgm_volume の 0〜100)はそのまま読む
  //   前は dB で直線(効果音 -40〜0dB・曲 -55〜0dB)で、1 でも聞こえる大きさが残っていた。見張り tools/audio/main-sound-map-check.js
  const MH_VOLUME_CURVE_K = { se: 3, bgm: 4 };
  const mhVolumeCurve = (pct, k) => { const n = Number(pct); return !Number.isFinite(n) || n <= 0 ? 0 : Math.pow(Math.min(100, n) / 100, k); };
  const _gainFromPct = (pct) => mhVolumeCurve(pct, MH_VOLUME_CURVE_K.se);
  const _bgmGain = (pct) => mhVolumeCurve(pct, MH_VOLUME_CURVE_K.bgm) * 0.55;
  // 曲・効果音の口の土台の大きさ。事件簿が開いているあいだ(nvVol がある)は、ゲーム全体の音量を掛けない別枠にする
  //   (2026-11-29 社長「ゲーム内音量が小さいとここが100でもちいさい」→「別枠にする」・台帳 r1126-116 追記1)。
  //   事件簿の 100 = ゲームの音量 100 と同じ大きさ。ただしゲーム全体の音量が 0(=消音・超省エネなどで 0 にしている画面も含む)のときは鳴らさない
  const nvBgmBase = () => (nvVol ? (bgmVolumePct > 0 ? _bgmGain(100) : 0) : _bgmGain(bgmVolumePct));
  const nvSeBase = () => (nvVol ? (seVolumePct > 0 ? _gainFromPct(100) : 0) : _gainFromPct(seVolumePct));

  // HTMLAudioElementはiOSの消音スイッチを無視するため使用しない。mp3を取得・デコードし、
  // BGMもジングルもAudioBufferSourceNodeだけで出力する。
  //
  // 出口(destination)の手前に、素通しのgainと音量計(analyser)を1つだけ挟む。
  // 音は変えない。「コードの上では鳴らしているのに端末から聞こえない」を切り分けるため、
  // 実際に流れている波形の大きさを設定画面から見られるようにする
  const buildAudioGraph = (ctx) => {
    masterOut = ctx.createGain();
    masterOut.gain.value = videoHold ? 0 : 1;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;
    try { analyserData = new Float32Array(analyser.fftSize); } catch (e) { analyserData = null; }
    masterOut.connect(analyser);
    analyser.connect(ctx.destination);
    bgmGain = ctx.createGain();
    bgmGain.gain.value = nvBgmBase() * nvScale('bgm');
    bgmGain.connect(masterOut);
  };
  const getAudioCtx = () => {
    if (audioCtx) return audioCtx;
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      audioCtx = new AC();
      buildAudioGraph(audioCtx);
      ctxTimeMark = null;
      bindResumeOnGesture();
    } catch (e) { audioCtx = null; bgmGain = null; masterOut = null; analyser = null; analyserData = null; }
    return audioCtx;
  };
  // AudioContextは端末側の自動再生制限・省電力・他アプリの音声フォーカスで止められる。
  // 止まったまま start() しても無音になるだけなので、次のタップで必ず復帰させる。
  // タップはuser activationが有効な唯一の機会なので、ここでresume()を呼ぶ意味がある。
  //
  // ここから下は、AudioContext.currentTime が実時間どおりに進んでいるかを見る仕掛け。
  // Androidでは、出力先の切り替え(Bluetooth・イヤホン)・他アプリとの音の取り合い・省電力のあとに、
  // state は running のままなのに時計だけ止まり、何を鳴らしても無音になることがある。
  // この状態は resume() では戻らないので、state を見るだけでは永久に気づけない
  const ctxClockStalled = () => {
    const ctx = audioCtx;
    if (!ctx || ctx.state !== 'running') return false;
    const now = Date.now(), time = ctx.currentTime;
    if (!ctxTimeMark) { ctxTimeMark = { at: now, time }; return false; }
    const elapsed = now - ctxTimeMark.at;
    if (elapsed < 500) return false;
    const advanced = time - ctxTimeMark.time;
    ctxTimeMark = { at: now, time };
    return advanced < (elapsed / 1000) * 0.2;
  };
  let resumeOnGestureBound = false;
  let questAudioEpoch = 0, questAudioNeedsClock = false, questAudioWait = null;
  let healOnGesture = false;   // 表へ戻ったあとの確かめで、出口が直らなかった印。次のタップで作り直す(r1115-205)
  const bindResumeOnGesture = () => {
    if (resumeOnGestureBound || typeof document === 'undefined') return;
    resumeOnGestureBound = true;
    const onGesture = () => {
      const ctx = audioCtx;
      if (!ctx) return;
      // 表へ戻ったあと、時計が止まっていた/起こせなかった出口は、このタップで作り直す(2026-11-15 r1115-205 社長「ゲームからタスク変えて戻ったら音が消えた」)。
      //   iOS は裏から戻ると出口が interrupted のまま、または running なのに時計が止まって無音になり、resume() では戻らないことがある
      if (questAudioWait?.current()) { resumeAudioCtxNoWait(); return; }
      if (healOnGesture && !activeRhythmGains.size && enabled && !pageHidden) { healOnGesture = false; rebuildAudioCtx(); return; }
      if (ctx.state === 'running') return;
      let done = null;
      try { done = ctx.resume(); } catch (e) {}
      let once = false;
      const after = () => {
        if (once) return; once = true;
        ctxTimeMark = null;
        // タップで起こしても動かない(iOS の interrupted のまま・resume が返ってこない)ときは、作り直す。演奏中の曲があるときは作り直さない(譜面とずれる)
        if (!questAudioWait?.current() && audioCtx === ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !activeRhythmGains.size && enabled && !pageHidden) { rebuildAudioCtx(); return; }
        if (audioCtx && audioCtx.state === 'running' && enabled && !pageHidden && currentKey && !bgmSource && !jingleSource && !previewSource) playBGM(currentKey);
      };
      if (done && done.then) { done.then(after, after); setTimeout(after, 800); } else setTimeout(after, 0);
    };
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(type => {
      try { document.addEventListener(type, onGesture, { capture: true, passive: true }); } catch (e) { document.addEventListener(type, onGesture, true); }
    });
  };
  const resumeAudioCtxNoWait = () => {
    const ctx = getAudioCtx();
    if (ctx && ctx.state !== 'running') { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    return ctx;
  };
  const ensureAudioCtxRunning = async () => {
    const ctx = getAudioCtx();
    if (ctx && ctx.state !== 'running') { try { await ctx.resume(); } catch (e) {} }
    return ctx;
  };
  const decode = (ctx, data) => new Promise((resolve, reject) => {
    let settled = false;
    const ok = (value) => { if (!settled) { settled = true; resolve(value); } };
    const ng = (error) => { if (!settled) { settled = true; reject(error); } };
    try { const p = ctx.decodeAudioData(data, ok, ng); if (p && p.then) p.then(ok, ng); } catch (e) { ng(e); }
  });
  // いま鳴らしている音(BGM・試聴・演奏)と、いまの場面のBGMは捨てない
  const bufferInUse = (url) => {
    const buffer = buffers.get(url);
    if (!buffer) return false;
    if (bgmSource && bgmSource.buffer === buffer) return true;
    if (previewSource && previewSource.buffer === buffer) return true;
    if (rhythmBuffersInUse.has(buffer)) return true;
    const scene = currentKey ? resolveTrack(currentKey) : null;
    return !!(scene && (scene.src === url || scene.src + BGM_LIGHT_SUFFIX === url));
  };
  const rememberSongBuffer = (url) => {
    // 軽く持つ場面のBGMは別の列で数え、BGM_LIGHT_KEEP 本まで(案2)
    if (String(url).endsWith(BGM_LIGHT_SUFFIX)) {
      const li = lightOrder.indexOf(url);
      if (li >= 0) lightOrder.splice(li, 1);
      lightOrder.push(url);
      for (let i = 0; lightOrder.length > BGM_LIGHT_KEEP && i < lightOrder.length - 1;) {
        const old = lightOrder[i];
        if (bufferInUse(old)) { i++; continue; }
        lightOrder.splice(i, 1);
        buffers.delete(old);
      }
      return;
    }
    const at = songBufferOrder.indexOf(url);
    if (at >= 0) songBufferOrder.splice(at, 1);
    songBufferOrder.push(url);
    for (let i = 0; songBufferOrder.length > SONG_BUFFER_KEEP && i < songBufferOrder.length - 1;) {
      const old = songBufferOrder[i];
      if (bufferInUse(old)) { i++; continue; }
      songBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
    // 大きさの合計の上限(SONG_BUFFER_MAX_BYTES)。古い順に、使っていない曲から手放す。いちばん新しい曲は残す
    const keptBytes = () => songBufferOrder.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0);
    for (let i = 0; i < songBufferOrder.length - 1 && keptBytes() > SONG_BUFFER_MAX_BYTES;) {
      const old = songBufferOrder[i];
      if (bufferInUse(old)) { i++; continue; }
      songBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
  };
  // 解けなかったとき(スマホのメモリ不足など)に、いま使っていない曲の音をぜんぶ手放す(読み直す前に空きを作る)
  const releaseIdleSongBuffers = () => {
    for (let i = 0; i < songBufferOrder.length;) {
      const old = songBufferOrder[i];
      if (bufferInUse(old)) { i++; continue; }
      songBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
    for (let i = 0; i < lightOrder.length;) {
      const old = lightOrder[i];
      if (bufferInUse(old)) { i++; continue; }
      lightOrder.splice(i, 1);
      buffers.delete(old);
    }
  };
  // key … 覚えておく鍵。ふつうは素のパス、場面のBGMを軽く持つときは末尾に '#light'(BGM_LIGHT_SUFFIX)
  // data … 取ってきた中身(ArrayBuffer)が手元にあれば渡す(長い曲かどうかを先に見るため、モンヒロビートが先に取る)。無ければ取りに行く
  // sceneBgm … 場面の曲として読む(BGM_LONG_SEC より長ければ丸ごと広げず、区切って鳴らす側へ回す)
  // rhythm … モンヒロビートの試聴として読む(メモリの少ない端末では短めの曲も区切る・rhythmLongSec)
  // 音の中身を取りに行く(2026-12-22 総点検 5番)。返事が来ないまま待ち続けると、同じ音の次の取り寄せもそれに相乗りして永久に止まるので、
  // 「何も届かないまま20秒」で打ち切って失敗にする。少しずつでも届いている間は、遅い電波でも切らない(全体の時間では切らない・ミハリ2の指摘)
  const AUDIO_STALL_MS = 20000;
  // 音源の中身を取る口はここだけ。先に Supabase の置き場(13-asset-source.jsx)、だめなら今までどおり GitHub Pages の同じファイル
  // signal … 呼ぶ側の取りやめ(場面の曲を替えた時など)
  const fetchAudioBytes = async (url, signal) => {
    const far = typeof MH_ASSET_NET !== 'undefined' ? await MH_ASSET_NET.fetchBytes(url, AUDIO_CACHE_KEYS[url]) : null;
    if (far) return far;
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    let timer = 0;
    const quit = () => { if (ac) ac.abort(); };
    if (signal) { if (signal.aborted) quit(); else signal.addEventListener('abort', quit, { once: true }); }
    const alive = () => { clearTimeout(timer); if (ac) timer = setTimeout(() => ac.abort(), AUDIO_STALL_MS); };
    alive();
    try {
      const res = await fetch(audioUrlWithKey(url), ac ? { cache: 'force-cache', signal: ac.signal } : { cache: 'force-cache' });
      if (!res.ok) throw new Error(`audio fetch failed: ${res.status}`);
      const reader = ac && res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
      // 届き方を見られない端末では、中身が届き終わるまで切らずに待つ(8秒の窓から戻れる)
      if (!reader) { clearTimeout(timer); return await res.arrayBuffer(); }
      // 置き場は1つだけ作り、届いた分を書き足す(細切れをためてからつなぐと、終わりに2曲ぶんのメモリが要る)
      const size = Number(res.headers && res.headers.get && res.headers.get('content-length'));
      let buf = new Uint8Array(size > 0 ? size : 1048576), n = 0;
      for (;;) {
        alive();
        const { done, value } = await reader.read();
        if (done) break;
        if (n + value.length > buf.length) { const more = new Uint8Array(Math.max(buf.length * 2, n + value.length)); more.set(buf.subarray(0, n)); buf = more; }
        buf.set(value, n); n += value.length;
      }
      return n === buf.length ? buf.buffer : buf.slice(0, n).buffer;
    } finally { clearTimeout(timer); if (signal) signal.removeEventListener('abort', quit); }
  };
  const loadBuffer = (key, data = null, sceneBgm = false, rhythm = false) => {
    if (buffers.has(key)) return Promise.resolve(buffers.get(key));
    if (loadingBuffers.has(key)) return loadingBuffers.get(key);
    const ctx = getAudioCtx();
    if (!ctx || (!data && typeof fetch !== 'function')) return Promise.reject(new Error('Web Audio unavailable'));
    const light = String(key).endsWith(BGM_LIGHT_SUFFIX);
    const url = light ? String(key).slice(0, -BGM_LIGHT_SUFFIX.length) : key;
    // 覚えておく鍵は素のパス(url)のまま。取りに行くときだけキーを足す。
    // こうすると、キーが変わっても同じ曲を二重に持たない。
    // 長い曲(LONG_SONG_SEC より長い mp3)は丸ごと広げない(スマホのメモリで広げ切れない)。
    // 中身を取ってきた時点で見分けて断り、区切って鳴らす側(演奏は startRhythmTrack、BGM は startBgmLong)へ回す。
    // 先読み(preloadBGM・prepareBGM)が長い曲を丸ごと広げてしまうこともこれで無くなる(2026-11-23 r1119-134)
    const request = (data ? Promise.resolve(data) : ((longSongBytes.has(url) || (sceneBgm && bgmLongBytes.has(url))) ? Promise.resolve(null) : fetchAudioBytes(url))).then((bytes) => {
      const known = longSongBytes.get(url) || (sceneBgm ? bgmLongBytes.get(url) : null);
      if (known) throw longSongError(known);
      // MP3 の最小ビットレートは 8 kbps。フレームごとの切り捨てを含めても秒に 900 バイト以上。
      // 長い曲になり得ない短い効果音などはフレームを数えず、同じ中身をそのまま解く(軽量化・コーデックス2の差分)。
      // 下の2つの区切り(演奏・場面の曲)のうち短い方の秒数で見るので、長い曲を見逃さない。
      const minSec = Math.min(rhythm ? rhythmLongSec() : LONG_SONG_SEC, sceneBgm ? BGM_LONG_SEC : Infinity);
      if (!data && bytes.byteLength >= minSec * 900) {
        const entry = longEntryOf(url, new Uint8Array(bytes), rhythm ? rhythmLongSec() : LONG_SONG_SEC);
        if (entry.long) throw longSongError(entry);
        if (sceneBgm && entry.sec > BGM_LONG_SEC) { rememberBgmLong(entry); throw longSongError(entry); }
      }
      return decode(ctx, bytes);
    }).then((decoded) => { decodedBytes += bufferBytes(decoded); decodedCount += 1; return light ? lightenBuffer(decoded) : decoded; })
      .then((buffer) => { buffers.set(key, buffer); return buffer; })
      .finally(() => loadingBuffers.delete(key));
    loadingBuffers.set(key, request);
    return request;
  };
  const stopSource = (source) => { if (source) { try { source.onended = null; source.stop(); } catch (e) {} try { source.disconnect(); } catch (e) {} } };
  const stopJingles = () => { if (jingleTimer) clearTimeout(jingleTimer); jingleTimer = null; stopSource(jingleSource); jingleSource = null; };
  const stopOthers = () => { stopSource(bgmSource); bgmSource = null; bgmSourceKey = null; };
  const resolveTrack = key => BGM_TRACK_BY_ID[key] || BGM_TRACK_BY_KEY[key] || null;
  const safeTrackGain = track => Math.max(0, Math.min(1.25, Number.isFinite(track?.gain) ? track.gain : 1));
  // ★fadeToBGM で下げている途中でも、次の曲を鳴らすときは予定を消してから音量を戻す(0のまま止まらないように)
  const applyTrackGain = track => { if (bgmGain) { try { bgmGain.gain.cancelScheduledValues(0); } catch (e) {} bgmGain.gain.value = Math.min(1, nvBgmBase() * safeTrackGain(track) * nvScale('bgm')); } };

  const startBgmBuffer = (key, track, buffer, request) => {
    const ctx = getAudioCtx();
    if (!ctx || request !== bgmRequest || key !== currentKey || !enabled || bgmVolumePct <= 0 || pageHidden || jingleSource || previewSource) return;
    if (bgmSource && bgmSourceKey === key) return;
    stopOthers();
    const source = ctx.createBufferSource();
    applyTrackGain(track);
    const once = !!(bgmOnce && bgmOnce.key === key);
    source.buffer = buffer; source.loop = once ? false : track.loop !== false; source.connect(bgmGain);
    bgmSource = source; bgmSourceKey = key;
    // 止めるとき(stopSource)は onended を外してから止めるので、ここへ来るのは最後まで流れたときだけ
    source.onended = () => {
      if (bgmSource !== source) return;
      bgmSource = null; bgmSourceKey = null;
      const o = bgmOnce;
      if (once && o && o.key === key && currentKey === key) { bgmOnce = null; try { o.onEnd && o.onEnd(); } catch (e) {} }
    };
    try { source.start(0); } catch (e) { stopOthers(); return; }
    // 止まったままのAudioContextで鳴らしても無音のままになる。すぐに復帰を試す
    // (失敗しても、次のタップで bindResumeOnGesture が鳴らし直す)
    if (ctx.state !== 'running') resumeAudioCtxNoWait();
  };
  // 長い曲を BGM として流す(2026-11-23 r1119-134 社長「BGMも直す」)。演奏と同じく区切って広げて鳴らす。
  // bgmSource には、止め方(stopSource)が同じになる入れ物を入れる。音量・フェードはこれまでどおり bgmGain で掛かる。
  // 輪にする曲は、終わりの時刻ちょうどに頭の区切りを予約して、すき間なく頭へ戻る
  const startBgmLong = async (key, track, entry, request) => {
    const ctx = getAudioCtx();
    const stale = () => !ctx || ctx !== getAudioCtx() || request !== bgmRequest || key !== currentKey || !enabled || bgmVolumePct <= 0 || pageHidden || jingleSource || previewSource;
    if (stale() || (bgmSource && bgmSourceKey === key)) return;
    let long = null;
    try { long = await openLongSong(ctx, entry); } catch (e) { return; }
    if (stale() || (bgmSource && bgmSourceKey === key) || !bgmGain) { long.release(); return; }
    stopOthers();
    applyTrackGain(track);
    const once = !!(bgmOnce && bgmOnce.key === key);
    const holder = { buffer: null, longSong: long, onended: null, stop: () => long.release(), disconnect: () => {} };
    bgmSource = holder; bgmSourceKey = key;
    holder.onended = () => {
      if (bgmSource !== holder) return;
      bgmSource = null; bgmSourceKey = null;
      const o = bgmOnce;
      if (once && o && o.key === key && currentKey === key) { bgmOnce = null; try { o.onEnd && o.onEnd(); } catch (e) {} }
    };
    // __mhTestLongBgmFromSec … 検査(tools/audio/long-bgm-chunk-check.js)だけが置く。曲の途中から流して、輪の継ぎ目を待たずに測る
    const fromSec = typeof window !== 'undefined' && Number.isFinite(Number(window.__mhTestLongBgmFromSec)) ? Math.max(0, Math.min(long.duration - 0.5, Number(window.__mhTestLongBgmFromSec))) : 0;
    if (fromSec > 0) { try { await long.ready(fromSec); } catch (e) {} if (stale() || bgmSource !== holder) { if (bgmSource !== holder) long.release(); return; } }
    const t0 = long.playFrom(fromSec, bgmGain, () => { const f = holder.onended; if (f) f(); }, { loop: once ? false : track.loop !== false });
    if (t0 === false) { stopOthers(); return; }
    if (ctx.state !== 'running') resumeAudioCtxNoWait();
  };
  const playBGM = (key) => {
    // 場面の曲へ移ったら、区切って鳴らしたビートクエストの曲の中身(mp3・数MB)を手放す(戦いの間は演奏画面から曲を預かるので、ここへは来ない・2026-12-13)
    forcedSongBytes.clear();
    const track = resolveTrack(key);
    if (!track) { const o = bgmOnce; if (o && o.key === key) { bgmOnce = null; try { o.onFail && o.onFail(); } catch (e) {} } return Promise.resolve(); }
    if (bgmOnce && bgmOnce.key !== track.id) bgmOnce = null;
    currentKey = track.id;
    const request = ++bgmRequest;
    if (bgmSourceKey && bgmSourceKey !== track.id) stopOthers();
    if (!enabled || bgmVolumePct <= 0 || pageHidden) { stopOthers(); stopJingles(); return Promise.resolve(); }
    resumeAudioCtxNoWait();
    // 起動タップ前にdecode済みなら、user activation中に同期的に再生開始する。
    const bufKey = sceneBufferKey(track.src);
    if (buffers.has(bufKey)) {
      startBgmBuffer(track.id, track, buffers.get(bufKey), request);
      rememberSongBuffer(bufKey);
      return Promise.resolve();
    }
    if (bgmLongEntry(track.src)) return startBgmLong(track.id, track, bgmLongEntry(track.src), request);
    const started = (buffer) => { rememberSongBuffer(bufKey); startBgmBuffer(track.id, track, buffer, request); };
    const stillWanted = () => request === bgmRequest && currentKey === track.id;
    return loadBuffer(bufKey, null, true).then(started).catch((e) => {
      if (e && e.longEntry) return startBgmLong(track.id, track, e.longEntry, request);
      // 解けなかった・取れなかった(スマホのメモリ不足など。2026-11-29 モンサクの BGM が鳴らない): 使っていない曲を手放して1回だけ読み直す
      if (stillWanted()) { releaseIdleSongBuffers(); return loadBuffer(bufKey, null, true).then(started); }
      throw e;
    }).catch((e) => {
      if (e && e.longEntry) return startBgmLong(track.id, track, e.longEntry, request);
      // 1回だけ流す曲が読み込めなかったら、並びの次へ進めてもらう(この呼び出しが今も最新のときだけ。止めた後には呼ばない)
      const o = bgmOnce;
      if (o && o.key === track.id && request === bgmRequest && currentKey === track.id) { bgmOnce = null; try { o.onFail && o.onFail(); } catch (e) {} }
    });
  };
  // key を1回だけ流す曲にする(鳴らすのは playBGM)。null で外す。handlers … { onEnd(), onFail() }
  const setBgmOnce = (key, handlers = {}) => {
    const track = key ? resolveTrack(key) : null;
    bgmOnce = key ? { key: track ? track.id : key, onEnd: handlers.onEnd || null, onFail: handlers.onFail || null } : null;
  };
  // 今の曲を ms かけて小さくしてから、次の曲へ移す(2026-10-17 会話イベントの途中で曲を替える。社長「途中で変わるのいいね」)。
  // 鳴っていない・同じ曲のときは playBGM と同じ。下げているあいだに別の曲が決まったら、そちらを優先する
  let fadeRequest = 0;
  const fadeToBGM = (key, ms = 800) => {
    const track = resolveTrack(key); if (!track) return Promise.resolve();
    const ctx = getAudioCtx();
    if (!ctx || !bgmGain || !bgmSource || bgmSourceKey === track.id || !enabled || pageHidden) return playBGM(key);
    const req = ++fadeRequest;
    const seconds = Math.max(0.05, (Number(ms) || 0) / 1000);
    try {
      const at = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(at);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, at);
      bgmGain.gain.linearRampToValueAtTime(0, at + seconds);
    } catch (e) { return playBGM(key); }
    currentKey = track.id;
    return new Promise((resolve) => setTimeout(() => {
      if (req !== fadeRequest || currentKey !== track.id) { resolve(); return; }
      resolve(playBGM(key));
    }, seconds * 1000));
  };
  // 曲を ms かけて小さくしてから止める(事件簿で曲から環境音だけへ移る所・2026-11-29 社長「BGMを多く使いすぎてる」で止める所が増えたので、ぶつ切りにしない)。
  //   小さくしている間にほかの曲が頼まれたら、止めない(次の曲の音量は playBGM が戻す)
  const fadeOutBGM = (ms = 1200) => {
    const ctx = getAudioCtx();
    if (!ctx || !bgmGain || !bgmSource || !enabled || pageHidden) { stopBGM(); return Promise.resolve(); }
    const req = ++fadeRequest; currentKey = null; ++bgmRequest;
    const seconds = Math.max(0.05, (Number(ms) || 0) / 1000);
    try { const at = ctx.currentTime; bgmGain.gain.cancelScheduledValues(at); bgmGain.gain.setValueAtTime(bgmGain.gain.value, at); bgmGain.gain.linearRampToValueAtTime(0, at + seconds); } catch (e) { stopBGM(); return Promise.resolve(); }
    return new Promise((resolve) => setTimeout(() => { if (req === fadeRequest && !currentKey) stopBGM(); resolve(); }, seconds * 1000));
  };
  // 番号を進めることで、読み込み待ちの古い試聴を無効にする(あとから鳴り出さない)
  const stopPreview = (resume = true) => { ++previewRequest; stopSource(previewSource); previewSource = null; previewKey = null; if (resume && currentKey) playBGM(currentKey); };
  const previewBGM = async key => {
    const track = resolveTrack(key); if (!track) return false;
    if (previewKey === track.id) { stopPreview(true); return false; }
    stopPreview(false); stopJingles(); stopOthers();
    // stopPreview が番号を進めたあとに受け取るので、この値はこの呼び出し専用。
    // 曲名だけで見張っていると、同じ曲を素早く押し直したときに古い呼び出しも
    // 条件を通ってしまい、音源が2つ鳴って片方が参照から外れる(誰も止められなくなる)。
    // 実際に「止めても鳴り続ける・アレンジを閉じても鳴り続ける」不具合になっていた
    const request = previewRequest;
    previewKey = track.id;
    // 通常BGM(playBGM)と同じく、タップが効いているうちに同期でresumeを始める。
    // 読み込みを待ってから初めてresumeすると、user activationが切れていて復帰できない端末がある
    resumeAudioCtxNoWait();
    try {
      // 長い曲は丸ごと広げず、区切って広げて輪にして流す(startBgmLong と同じ。2026-11-23 r1119-134)
      let buffer = null, longEntry = longSongBytes.get(track.src) || null;
      // 手元に無い曲を広げる前に、使っていない曲の音を手放す(startRhythmTrack と同じ・2026-12-08 r1207-008)。曲えらびで次々に試聴しても音の記憶がふくらまない
      if (!longEntry && !buffers.has(track.src) && !loadingBuffers.has(track.src)) {
        releaseIdleSongBuffers();
        longEntry = reuseSceneLong(track.src, rhythmLongSec());
      }
      if (!longEntry) { try { buffer = await loadBuffer(track.src, null, false, true); rememberSongBuffer(track.src); } catch (e) { if (!e || !e.longEntry) throw e; longEntry = e.longEntry; } }
      if (request !== previewRequest || previewKey !== track.id || !enabled || pageHidden || bgmVolumePct <= 0) return false;
      const ctx = await ensureAudioCtxRunning(); if (!ctx) return false;
      // ensureAudioCtxRunning も待つので、そのあいだに止められていないかもう一度見る
      if (request !== previewRequest) return false;
      let long = null;
      if (longEntry) { long = await openLongSong(ctx, longEntry); if (request !== previewRequest || ctx !== getAudioCtx() || !bgmGain) { long.release(); return false; } }
      applyTrackGain(track);
      let source;
      if (long) {
        source = { buffer: null, longSong: long, onended: null, stop: () => long.release(), disconnect: () => {} };
        previewSource = source;
        source.onended = () => { if (previewSource === source) stopPreview(true); };
        if (long.playFrom(0, bgmGain, () => { const f = source.onended; if (f) f(); }, { loop: track.loop !== false }) === false) { if (previewSource === source) { previewSource = null; previewKey = null; } return false; }
      } else {
        source = ctx.createBufferSource(); source.buffer = buffer; source.loop = track.loop !== false; source.connect(bgmGain); previewSource = source;
        source.onended = () => { if (previewSource === source) stopPreview(true); }; source.start(0);
      }
      // 止まったままのAudioContextで鳴らしても無音。もう一度だけ復帰を試し、
      // それでも動かなければ「鳴っている」と嘘をつかずに戻す(次のタップでやり直せる)
      if (ctx.state !== 'running') { await ensureAudioCtxRunning(); }
      // 復帰待ちのあいだに止められていたら、いま鳴らし始めたぶんを取り逃さず止める
      if (request !== previewRequest) { stopSource(source); if (previewSource === source) { previewSource = null; previewKey = null; } return false; }
      if (ctx.state !== 'running') { if (previewKey === track.id) stopPreview(false); return false; }
      return true;
    } catch (e) { if (request === previewRequest && previewKey === track.id) stopPreview(true); return false; }
  };
  const stopBGM = () => { currentKey = null; ++bgmRequest; stopPreview(false); stopJingles(); stopOthers(); };

  // BGMの出口を丸ごと作り直す。設定画面の「音を鳴らし直す」から呼ぶ。
  // 「running なのに時計が止まっている」「resume しても戻らない」状態は、
  // いまのAudioContextを捨てて新しく作る以外に戻す手がない(Androidで実際に起きる)。
  // 音ゲーの演奏中だけは作り直さない(鳴っている曲のハンドルが死に、譜面とずれるため)。
  const rebuildAudioCtx = async (quest = null) => {
    if (activeRhythmGains.size) return false;
    const old = audioCtx, resumeKey = currentKey;
    ++bgmRequest; ++previewRequest;
    const restoreRequest = bgmRequest, restorePreview = previewRequest;
    if (quest) { quest.bgm = bgmRequest; quest.preview = previewRequest; }
    stopSource(bgmSource); bgmSource = null; bgmSourceKey = null;
    stopSource(previewSource); previewSource = null; previewKey = null;
    stopJingles();
    audioCtx = null; bgmGain = null; masterOut = null; analyser = null; analyserData = null; ctxTimeMark = null;
    // 音源(AudioBuffer)は作り直したcontextのサンプリングレートが違うと速さが変わってしまう。
    // 取り直しても通信キャッシュから読めるので、ここは安全側に倒して捨てる
    buffers.clear(); loadingBuffers.clear(); songBufferOrder.length = 0; rhythmBuffersInUse.clear();
    if (quest) {
      // 旧出力は止めて閉じ始めるが、OSが返事をしなくても技の用意を待たせない。
      try { if (old && old.state !== 'closed') void old.close().catch(() => {}); } catch (e) {}
      const ctx = resumeAudioCtxNoWait();
      if (ctx) ctxRebuildCount++;
      return !!ctx; // この後、実際に時計が進むことを確かめる。
    }
    try { if (old && old.state !== 'closed') await old.close(); } catch (e) {}
    const ctx = getAudioCtx();
    if (!ctx) return false;
    ctxRebuildCount++;
    // 効果音(Tone)はTone自身のAudioContextで鳴っているので、ここでは触らない。
    // 止まっていることがあるので、起こすところだけやる
    if (Tone) { try { await Tone.start(); started = true; } catch (e) {} }
    try { await ctx.resume(); } catch (e) {}
    // 復旧中に画面が変わった場合、古い場面の曲を戻さない。
    if (audioCtx === ctx && bgmRequest === restoreRequest && previewRequest === restorePreview && enabled && resumeKey && !pageHidden) playBGM(resumeKey);
    return ctx.state === 'running';
  };
  // いま出口へ実際に流れている波形の大きさ(0〜1)。鳴っていなければ0。
  // 「アプリは鳴らしているのに端末から聞こえない」のか「そもそも鳴っていない」のかを分ける
  const outputLevel = () => {
    if (!analyser || !analyserData) return null;
    try {
      analyser.getFloatTimeDomainData(analyserData);
      let peak = 0;
      for (let i = 0; i < analyserData.length; i++) { const v = Math.abs(analyserData[i]); if (v > peak) peak = v; }
      return peak;
    } catch (e) { return null; }
  };
  // 効果音エンジン(Tone)を通さず、素のWeb Audioだけで短い音を鳴らす。
  // 「Toneが読めていないだけ」なのか「出口そのものが死んでいる」のかを分けるため
  const playTestTone = async () => {
    const ctx = await ensureAudioCtxRunning();
    if (!ctx || !masterOut) return false;
    try {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), at = ctx.currentTime;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, at);
      osc.frequency.setValueAtTime(1320, at + 0.16);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.3, at + 0.02);
      gain.gain.linearRampToValueAtTime(0, at + 0.42);
      osc.connect(gain); gain.connect(masterOut);
      osc.start(at); osc.stop(at + 0.45);
      setTimeout(() => { try { osc.disconnect(); gain.disconnect(); } catch (e) {} }, 900);
      return true;
    } catch (e) { return false; }
  };
  // ★長い曲は、音源を区切って順に広げて鳴らす(2026-11-23 r1119-125 社長「長い曲も鳴るように直す」)。
  //   きっかけ: ワルキューレの原曲(約11分32秒)をスマホで始めると「音源を再生できません」で0:00のまま。
  //   演奏の前に音源を丸ごと decodeAudioData で広げると、48kHz・2ch で約250MBになり、スマホのメモリで
  //   広げ切れずに失敗していた(Playwright でブラウザのメモリを 1.5〜1.8GB に絞ると、この曲だけ EncodingError。
  //   6分半の曲・ショート版は同じ条件で通る)。
  //   直し方: LONG_SONG_SEC より長い mp3 だけ、フレームの切れ目で約 LONG_CHUNK_SEC 秒ずつに区切り、
  //   鳴る少し前に広げて Web Audio の時刻どおりにつなげる。鳴り終えた区切りは捨てる(持つのは2〜3区切りぶん)。
  //   ・区切りは前後に LONG_PRE/POST_FRAMES フレーム余分に広げる(頭の数フレームは前のフレームの情報が無く崩れるため)
  //   ・区切りの頭が曲のどこに当たるかは、広げ方(ブラウザ)ごとにずれ方が決まっているので、最初に1回、
  //     曲の頭の区切りと短い試しの区切りの波形を突き合わせて測る(longAlignLag)。続く区切りも前の区切りと突き合わせて置く
  //   ・つなぎ目は LONG_FADE_SEC だけ重ねて入れ替える(同じ波形どうしなので音量は変わらない。音切れ・二重鳴りを出さない)
  //   ・曲の時刻(判定・譜面の進み)は丸ごとのときと同じ式(再生を始めた ctx の時刻と offset)で、区切りに関係なく進む
  //   これより短い曲は、これまでどおり丸ごと広げる(長さは mp3 のフレームの数から先に分かる)
  const LONG_SONG_SEC = 480, LONG_START_LEAD_SEC = 0.03, LONG_CHUNK_SEC = 20, LONG_PRE_FRAMES = 16, LONG_POST_FRAMES = 16, LONG_FADE_SEC = 0.02;
  // 長い曲の mp3 の中身(圧縮したまま。1曲で十数MB)。いちばん新しい1曲だけ持つ
  const longSongBytes = new Map();
  // ★場面の曲(playBGM・先読み)は、BGM_LONG_SEC より長ければ丸ごと広げず区切って鳴らす(2026-12-03 プレイヤー報告
  //   「最近レイドとグラスラでよく落ちる・ブラウザの『問題が発生しました』になる」iPhone)。
  //   クリスマスの期間は HOME「Dear Santa」3分39秒・イベントページ「Kissからはじまるミステリー」5分6秒・レイド戦「winter fall」4分52秒で、
  //   丸ごと広げると1曲 80〜117MB。持つ上限(SONG_BUFFER_MAX_BYTES 120MB)に2曲入らないので、イベントページ⇄レイド戦を
  //   行き来するたびに捨てては解き直していた(Playwright で1往復あたり約227MB・2.3回)。iPhone ではこの解き直しのたびに
  //   百MB単位の山ができ、ページごと落とされていた。区切って鳴らせば持つのは20秒の区切り2〜3個(十数MB)だけ。
  //   モンヒロビートの演奏の判定(LONG_SONG_SEC)は変えない。中身は演奏の長い曲とは別に、新しい2曲まで持つ
  // ★2026-12-06 r1206-023 追記1(社長「絵は触らずに減らす」): 200秒 → 50秒。場面の曲のほとんど(60〜150秒・解くと1曲 20〜60MB)を
  //   丸ごと広げず区切って鳴らす(持つのは20秒の区切り2〜3個)。50秒以下の短い曲(タイトル・勝ち負け・結果・トレーニング)は今までどおり丸ごと。
  //   モンヒロビートの演奏・試聴は通らない道なので変わらない(判定のずれを出さない)
  const BGM_LONG_SEC = 50, BGM_LONG_KEEP = 2;
  const bgmLongBytes = new Map();
  const rememberBgmLong = (entry) => {
    bgmLongBytes.delete(entry.url); bgmLongBytes.set(entry.url, entry);
    while (bgmLongBytes.size > BGM_LONG_KEEP) bgmLongBytes.delete(bgmLongBytes.keys().next().value);
  };
  const bgmLongEntry = (src) => longSongBytes.get(src) || bgmLongBytes.get(src) || null;
  const MP3_BITRATE = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
  const MP3_RATE = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  const mp3FrameAt = (u8, i) => {
    if (i + 4 > u8.length || u8[i] !== 0xFF || (u8[i + 1] & 0xE0) !== 0xE0) return null;
    const ver = (u8[i + 1] >> 3) & 3, layer = (u8[i + 1] >> 1) & 3;
    if (ver === 1 || layer !== 1) return null;
    const bri = u8[i + 2] >> 4, sri = (u8[i + 2] >> 2) & 3, pad = (u8[i + 2] >> 1) & 1;
    if (bri === 0 || bri === 15 || sri === 3) return null;
    const sr = MP3_RATE[ver][sri], spf = ver === 3 ? 1152 : 576;
    return { len: Math.floor((spf / 8) * MP3_BITRATE[ver === 3 ? 1 : 2][bri] * 1000 / sr) + pad, sr, spf };
  };
  // mp3 のフレームの位置の一覧。mp3 でなければ null
  const parseMp3Frames = (u8) => {
    let i = 0;
    if (u8.length > 10 && u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33) i = 10 + (((u8[6] & 127) << 21) | ((u8[7] & 127) << 14) | ((u8[8] & 127) << 7) | (u8[9] & 127)) + ((u8[5] & 0x10) ? 10 : 0);
    const offs = []; let sr = 0, spf = 0, end = i;
    while (i + 4 <= u8.length) {
      const f = mp3FrameAt(u8, i);
      if (f && f.len > 4 && (!sr || (f.sr === sr && f.spf === spf))) {
        const next = i + f.len;
        // 偽の同期を拾わない: 次のフレームの頭もそろっているか(最後は末尾・ID3v1 の 128 バイト)
        if (next <= u8.length && (next === u8.length || u8.length - next <= 128 || mp3FrameAt(u8, next))) { offs.push(i); sr = f.sr; spf = f.spf; end = next; i = next; continue; }
      }
      i++;
    }
    return offs.length ? { offsets: Uint32Array.from(offs), end, sr, spf } : null;
  };
  // ★メモリの少ない端末では、モンヒロビートの演奏・試聴の曲も区切って鳴らす(2026-12-10 r1210-002 テスターさんの Android 10 の Chrome で、
  //   ビートを20分ほど遊ぶと・レイドやグランドスラムで落ちる)。丸ごと広げると 4分の曲で約90MB(48kHz・2ch)、広げる途中はもう1曲ぶん近く
  //   ふくらむ。区切れば持つのは20秒の区切り2〜3個(十数MB)。曲の時刻(判定・譜面の進み)の式は丸ごとのときと同じ(8分を超える曲で使ってきた道)。
  //   メモリの量はブラウザが教える navigator.deviceMemory(GB・Android の Chrome など)で見る。
  //   効果音・ジングル・場面の曲の分け方は変えない(場面の曲は BGM_LONG_SEC で全部の端末が区切っている)
  // ★Android は deviceMemory に関係なく区切る(2026-12-10 r1210-027 #9440 のあとも Android 10・Chrome 158 だけで落ちる)。
  //   Android の Chrome は、メモリ 8GB 未満の端末では 32bit 版が入る(ページ1つが使える番地が約4GB・長く遊ぶと飛び飛びになり、
  //   曲を丸ごと広げる数十MB のひと続きの置き場が取れずに落ちる)。6GB の端末は deviceMemory が 8 に丸められ、上の見分けに入らない。
  // ★iPhone・iPad も区切る(2026-12-13 r1210-002 追記・社長の選択「第1段→第2段」。iPhone で曲えらびの試聴を何曲か聞いてから始めた直後に落ちる)。
  //   iPhone は deviceMemory を教えないので丸ごと広げていた: 曲えらびの間、試聴の曲を1曲丸ごと持ち(Chromium の iPhone のまねで平均44・最大119MB。
  //   区切る Android は15MB 前後)、試聴が解き終わる前に始めると、曲の丸ごとの展開 30〜48MB が演奏の準備(canvas 約146枚・+70〜130MB)と同じ1秒に重なる
  //   (docs/progress/crash-routes-2026-12-13/beat.md)。区切って鳴らす道は 8分を超える曲で iPhone でも使ってきた道で、曲の時刻の式は丸ごとと同じ
  const androidDevice = () => { try { return typeof navigator !== 'undefined' && /Android/i.test(String(navigator.userAgent || '')); } catch (e) { return false; } };
  // iPadOS の Safari は Mac と名乗るので、さわれる画面かどうかで見分ける
  const iosDevice = () => { try { if (typeof navigator === 'undefined') return false; const ua = String(navigator.userAgent || ''); return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1); } catch (e) { return false; } };
  const RHYTHM_LOWMEM_LONG_SEC = 50, RHYTHM_LOWMEM_GB = 4;
  const lowMemoryDevice = () => {
    try {
      if (typeof window !== 'undefined' && window.__mhForceLowMemAudio === true) return true; // 検査で弱い端末のまねをする口
      if (androidDevice() || iosDevice()) return true;
      const gb = Number(typeof navigator !== 'undefined' && navigator.deviceMemory);
      return Number.isFinite(gb) && gb > 0 && gb <= RHYTHM_LOWMEM_GB;
    } catch (e) { return false; }
  };
  const rhythmLongSec = () => (lowMemoryDevice() ? RHYTHM_LOWMEM_LONG_SEC : LONG_SONG_SEC);

  // 第0章の広場の歌。既存曲「『またね』のあとで」の一節（歌詞時刻 17.950～21.860秒）。
  // 元の曲・譜面は変えない。MP3を全部PCMにせず、この範囲と解凍のための手前だけ切る。
  const playBeatQuestPrologueVocal = (wanted) => {
    const track = resolveTrack('melo_matane_no_atode');
    const ctx = resumeAudioCtxNoWait();
    let stopped = false, source = null, gain = null;
    const active = () => !stopped && wanted() && enabled && !pageHidden && bgmVolumePct > 0 && ctx === audioCtx;
    const cancel = new AbortController();
    const stop = () => { stopped = true; cancel.abort(); stopSource(source); source = null; try { gain?.disconnect(); } catch (e) {} gain = null; };
    const play = async () => {
      if (!ctx || !track || !bgmGain || !active()) return;
      try {
        const bytes = new Uint8Array(await fetchAudioBytes(track.src, cancel.signal));
        if (!active()) return;
        const map = parseMp3Frames(bytes); if (!map) return;
        const from = 17.90, to = 21.73, frameSec = map.spf / map.sr;
        const first = Math.max(0, Math.floor(from / frameSec) - 12), end = Math.ceil(to / frameSec) + 2;
        if (end >= map.offsets.length) return;
        const buffer = await decode(ctx, bytes.slice(map.offsets[first], map.offsets[end]).buffer);
        if (!active()) return;
        const offset = from - first * frameSec, dur = Math.min(to - from, buffer.duration - offset);
        if (!(dur > 0)) return;
        const at = ctx.currentTime;
        gain = ctx.createGain(); source = ctx.createBufferSource(); source.buffer = buffer;
        source.connect(gain); gain.connect(bgmGain);
        // 別の場面のフェードが残っていても、音量はユーザーの通常のBGM設定に戻す。
        applyTrackGain(track);
        gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(0.74, at + 0.04);
        gain.gain.setValueAtTime(0.74, at + Math.max(0.05, dur - 0.16));
        gain.gain.linearRampToValueAtTime(0, at + dur);
        source.onended = stop;
        source.start(at, offset, dur);
      } catch (e) { if (!stopped) stop(); } // 読めなくてもお話は進む
    };
    void play();
    return stop;
  };

  // 取ってきた中身が長い曲かを見分ける。長い曲なら中身を持っておく(いちばん新しい1曲だけ)。longSec … これより長ければ区切る
  const longEntryOf = (url, bytes, longSec = LONG_SONG_SEC) => {
    let map = null; try { map = parseMp3Frames(bytes); } catch (e) { map = null; }
    const sec = map ? map.offsets.length * map.spf / map.sr : 0;
    const long = !!(map && sec > longSec);
    return rememberLongEntry({ url, bytes, map, long, sec });
  };
  // 場面の先読みが持つ同じ曲を、試聴・演奏でも区切る場合に限って使う。
  // 2つの置き場は独立のまま、読み取り専用の mp3 とフレーム表を共有する。
  const reuseSceneLong = (url, longSec) => {
    const entry = bgmLongBytes.get(url);
    return entry && entry.sec > longSec ? rememberLongEntry({ url, bytes: entry.bytes, map: entry.map, long: true, sec: entry.sec }) : null;
  };
  const rememberLongEntry = (entry) => {
    const { url, long, sec } = entry;
    // 端末の決まり(rhythmLongSec)では区切らない長さなのに区切った曲(ビートクエストの chunked)は、別の置き場に1曲だけ持つ。
    //   longSongBytes に入れると、同じ曲をふつうに遊ぶ・BGM で鳴らすときまで区切って鳴らしてしまうため
    if (long && sec <= rhythmLongSec()) { forcedSongBytes.clear(); forcedSongBytes.set(url, entry); }
    else if (long) { longSongBytes.clear(); longSongBytes.set(url, entry); }
    return entry;
  };
  // loadBuffer が長い曲を断るときの印(e.longEntry に中身)
  const longSongError = (entry) => { const e = new Error('long song: play in chunks'); e.longEntry = entry; return e; };
  // longSec … これより長ければ区切る(既定は端末で決まる rhythmLongSec。0 なら長さによらず区切る)
  const fetchSongBytes = async (url, longSec = rhythmLongSec()) => {
    const hit = longSongBytes.get(url) || (longSec < rhythmLongSec() ? forcedSongBytes.get(url) : null); if (hit) return hit;
    const scene = reuseSceneLong(url, longSec); if (scene) return scene;
    return longEntryOf(url, new Uint8Array(await fetchAudioBytes(url)), longSec);
  };
  // 2つの音の波形を突き合わせ、b[j] が a[j+L] に当たる L(サンプル・小数)を探す。L0 の前後 R だけ見る
  // 作業用の配列は使い回す(2026-11-28 r1126-100「ワルキューレの原曲がかくつく」)。演奏中も約20秒ごとにつなぎ目を合わせるので、
  // そのたびに数百KBの配列を作って捨てると、ごみ集め(GC)を呼ぶ。中身は毎回すべて書き直すので、結果は前と同じ
  const longScratch = [];
  const scratchOf = (slot, len) => { let a = longScratch[slot]; if (!a || a.length < len) a = longScratch[slot] = new Float32Array(Math.max(len, a ? a.length : 0)); return a.length === len ? a : a.subarray(0, len); };
  const monoRange = (buf, from, len, slot = -1) => {
    const out = slot >= 0 ? scratchOf(slot, len) : new Float32Array(len), c0 = buf.getChannelData(0), c1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : null;
    for (let i = 0; i < len; i++) { const k = from + i; out[i] = k >= 0 && k < buf.length ? (c1 ? (c0[k] + c1[k]) * 0.5 : c0[k]) : 0; }
    return out;
  };
  const longAlignLag = (aBuf, bBuf, j0, len, L0, R = 3200) => {
    const D = 8; len -= len % D;
    const A = monoRange(aBuf, j0 + L0 - R - D, len + 2 * R + 2 * D, 0), B = monoRange(bBuf, j0, len, 1);
    const dec = (x, slot) => { const m = Math.floor(x.length / D), o = scratchOf(slot, m); for (let i = 0; i < m; i++) { let t = 0; for (let k = 0; k < D; k++) t += x[i * D + k]; o[i] = t; } return o; };
    const Ad = dec(A, 2), Bd = dec(B, 3), RD = R / D;
    let best = -Infinity, bestD = 0;
    for (let d = -RD; d <= RD; d++) { let t = 0; const o = d + RD + 1; for (let i = 0; i < Bd.length; i++) t += Ad[i + o] * Bd[i]; if (t > best) { best = t; bestD = d; } }
    const Lc = L0 + bestD * D, W = 12, len2 = Math.min(len, 8192), j1 = j0 + Math.floor((len - len2) / 2);
    const A2 = monoRange(aBuf, j1 + Lc - W, len2 + 2 * W, 4), B2 = monoRange(bBuf, j1, len2, 5);
    const sc = []; for (let L = -W; L <= W; L++) { let t = 0; for (let i = 0; i < len2; i++) t += A2[i + L + W] * B2[i]; sc.push(t); }
    let bi = 0; for (let i = 1; i < sc.length; i++) if (sc[i] > sc[bi]) bi = i;
    let frac = 0; if (bi > 0 && bi < sc.length - 1) { const den = sc[bi - 1] - 2 * sc[bi] + sc[bi + 1]; if (den < 0) frac = 0.5 * (sc[bi - 1] - sc[bi + 1]) / den; }
    let ea = 0, eb = 0; for (let i = 0; i < len2; i++) { const x = A2[i + bi]; ea += x * x; eb += B2[i] * B2[i]; }
    return { lag: Lc + (bi - W) + frac, corr: ea > 0 && eb > 0 ? sc[bi] / Math.sqrt(ea * eb) : 0, rms: Math.sqrt(eb / len2) };
  };
  const longAligned = (r) => r && r.corr >= 0.97 && r.rms > 1e-3;
  // 長い曲を区切って鳴らす仕組みを用意する。曲の頭の区切りと最後の区切りを広げて、長さと区切りの置き場所を決める
  const openLongSong = async (ctx, entry) => {
    const { bytes, map } = entry, n = map.offsets.length, fsec = map.spf / map.sr;
    const per = Math.max(64, Math.round(LONG_CHUNK_SEC / fsec));
    const bounds = [0]; for (let b = per; b < n - per / 4; b += per) bounds.push(b);
    const count = bounds.length;
    const byteRange = (k) => {
      const a = k === 0 ? 0 : map.offsets[Math.max(0, bounds[k] - LONG_PRE_FRAMES)];
      const e = k + 1 >= count ? bytes.length : (bounds[k + 1] + LONG_POST_FRAMES < n ? map.offsets[bounds[k + 1] + LONG_POST_FRAMES] : bytes.length);
      return [a, e];
    };
    let C = 0, aligned = false;
    const stats = { log: [], chunks: count, chunkSec: per * fsec, decoded: 0, seams: 0, seamMaxDevMs: 0, late: 0, failed: 0, probeCorr: 0 };
    const theoryStart = (k) => (k === 0 ? 0 : (bounds[k] - LONG_PRE_FRAMES) * fsec + C);
    const seamSec = (k) => bounds[k] * fsec + C;
    const chunks = new Map(), pending = new Map();
    liveLongChunks.add(chunks); // 落ちたときの足あとで、持っている音の量を数える(heldAudioMB)
    const getChunk = (k) => {
      if (chunks.has(k)) return Promise.resolve(chunks.get(k));
      if (pending.has(k)) return pending.get(k);
      const [a, e] = byteRange(k);
      // 解けなかったら(スマホのメモリ不足など)、使っていない曲を手放して1回だけ解き直す。丸ごと解く曲と同じ扱い(2026-12-06 r1206-023 追記1)。
      //   解くと中身の ArrayBuffer は使えなくなるので、解き直すときは切り出し直す
      const p = decode(ctx, bytes.slice(a, e).buffer).catch(() => { releaseIdleSongBuffers(); return decode(ctx, bytes.slice(a, e).buffer); }).then((buffer) => {
        stats.decoded++; decodedBytes += bufferBytes(buffer); decodedCount += 1;
        let startSec = theoryStart(k);
        // 前の区切りが手元にあれば、つなぎ目のまわりの波形を突き合わせて置き場所を確かめる
        const prev = chunks.get(k - 1);
        if (k > 0 && prev && aligned) {
          const r = buffer.sampleRate, s = seamSec(k);
          const m = longAlignLag(prev.buffer, buffer, Math.round((s - 0.2 - startSec) * r), Math.round(0.4 * r), Math.round((startSec - prev.startSec) * r), 960);
          if (longAligned(m)) { const got = prev.startSec + m.lag / r, dev = Math.abs(got - startSec); stats.seams++; stats.seamMaxDevMs = Math.max(stats.seamMaxDevMs, dev * 1000); if (dev < 0.02 && dev * r >= 0.5) startSec = got; }
        }
        const c = { buffer, startSec }; chunks.set(k, c); return c;
      }).finally(() => pending.delete(k));
      pending.set(k, p);
      return p;
    };
    const head = (await getChunk(0)).buffer, rate = head.sampleRate;
    // 2回目からは、前に測った値(同じサンプルレートのとき)を使う。BGM として何度も流し直すので
    const meta = entry.longMeta && entry.longMeta.rate === rate ? entry.longMeta : null;
    if (meta) { C = meta.C; aligned = meta.aligned; stats.probeCorr = meta.probeCorr; }
    // 区切りの頭のずれ方(C)を測る: 曲の頭の区切りの中で音のいちばん大きい所から短く広げ、頭の区切りと突き合わせる
    {
      const probeLen = 48, lo = LONG_PRE_FRAMES + 8, hi = Math.min(bounds[1] || n, n) - probeLen - 8;
      let bestP = -1, bestE = 0;
      for (let p = lo; p <= hi; p += Math.max(1, Math.round(1 / fsec))) {
        const from = Math.round(p * fsec * rate), seg = monoRange(head, from, Math.round(0.5 * rate), 6); let e = 0;
        for (let i = 0; i < seg.length; i += 4) e += seg[i] * seg[i];
        if (e > bestE) { bestE = e; bestP = p; }
      }
      if (bestP >= 0 && !meta) {
        try {
          const probe = await decode(ctx, bytes.slice(map.offsets[bestP], map.offsets[bestP + probeLen]).buffer);
          const m = longAlignLag(head, probe, Math.round(8 * fsec * rate), Math.round(Math.min(0.5, 30 * fsec) * rate), Math.round(bestP * fsec * rate));
          stats.probeCorr = Math.round(m.corr * 1000) / 1000;
          if (longAligned(m)) { const lag = Math.abs(m.lag - Math.round(m.lag)) < 0.25 ? Math.round(m.lag) : m.lag; C = lag / rate - bestP * fsec; aligned = true; }
        } catch (e) {}
      }
    }
    stats.offsetMs = Math.round(C * 10000) / 10;
    // 曲の長さ: 最後の区切りを広げて測る(持ち続けない)
    let duration = meta ? meta.duration : head.duration;
    if (!meta && count > 1) { const lastRange = byteRange(count - 1); const last = await decode(ctx, bytes.slice(...lastRange).buffer).catch(() => { releaseIdleSongBuffers(); return decode(ctx, bytes.slice(...lastRange).buffer); }); stats.decoded++; duration = theoryStart(count - 1) + last.duration; }
    if (!meta) entry.longMeta = { rate, C, aligned, probeCorr: stats.probeCorr, duration };
    let session = 0, live = [], timer = null, play = null;
    const chunkIndexAt = (s) => { let k = 0; while (k + 1 < count && s >= seamSec(k + 1)) k++; return k; };
    const dropLive = (x) => { stopSource(x.src); try { x.gain.disconnect(); } catch (e) {} };
    const halt = () => { session++; if (timer) clearInterval(timer); timer = null; live.forEach(dropLive); live = []; play = null; };
    const scheduleChunk = (k, first) => {
      const c = chunks.get(k); if (!c || !play) return false;
      const g = ctx.createGain(), src = ctx.createBufferSource(), my = session;
      src.buffer = c.buffer; src.connect(g); g.connect(play.out);
      let fromSong = first ? play.o : seamSec(k) - LONG_FADE_SEC / 2;
      let when = play.t0 + (fromSong - play.o);
      // 広げるのが間に合わなかったとき(本来は起きない)は、いまの位置から入れる
      if (!first && when < ctx.currentTime) { stats.late++; fromSong += ctx.currentTime - when; when = ctx.currentTime; }
      // 入れる時刻は出口のサンプルの切れ目にそろえる(端数の時刻で入れると、区切りの音が 1 サンプル未満ずれて補間される)
      if (!first) { const wr = Math.round(when * ctx.sampleRate) / ctx.sampleRate; fromSong += wr - when; when = wr; }
      if (first) g.gain.value = 1;
      else {
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(1, when + LONG_FADE_SEC);
        const prev = live.find((x) => x.k === k - 1);
        if (prev) { prev.gain.gain.setValueAtTime(1, when); prev.gain.gain.linearRampToValueAtTime(0, when + LONG_FADE_SEC); try { prev.src.stop(when + LONG_FADE_SEC + 0.01); } catch (e) {} }
      }
      if (k === count - 1) src.onended = () => { if (my === session && play && !play.loopAt) { const done = play.onEnd; halt(); done(); } };
      src.start(when, Math.max(0, fromSong - c.startSec));
      stats.log.push({ k, first, marginMs: Math.round((when - ctx.currentTime) * 10000) / 10, devMs: Math.round((c.startSec - theoryStart(k)) * 1e5) / 100 }); if (stats.log.length > 8) stats.log.shift();
      live.push({ k, src, gain: g });
      return true;
    };
    const tick = () => {
      if (!play) return;
      const my = session, s = play.o + (ctx.currentTime - play.t0), cur = Math.max(chunkIndexAt(Math.max(s, play.o)), live.length ? live[0].k : 0), next = cur + 1;
      if (next < count && !live.some((x) => x.k === next)) {
        getChunk(next).then(() => { if (my === session && play && !live.some((x) => x.k === next) && live.some((x) => x.k === next - 1)) scheduleChunk(next, false); }).catch(() => { stats.failed++; });
      }
      // 輪にする(BGM): 最後の区切りが入ったら、曲の終わりの時刻ちょうどに頭の区切りを予約する(丸ごとの loop と同じく、終わりから頭へそのまま続ける)
      if (play.loop && !play.loopAt && cur === count - 1 && count > 1 && chunks.has(0)) {
        const lastLive = live.find((x) => x.k === count - 1);
        if (lastLive) {
          const endAt = Math.round((play.t0 + (duration - play.o)) * ctx.sampleRate) / ctx.sampleRate;
          if (endAt > ctx.currentTime) {
            const g = ctx.createGain(), src = ctx.createBufferSource();
            src.buffer = chunks.get(0).buffer; src.connect(g); g.connect(play.out); g.gain.value = 1;
            play.loopAt = endAt; lastLive.src.onended = null;
            try { lastLive.src.stop(endAt); } catch (e) {}
            src.start(endAt, 0); live.push({ k: 0, src, gain: g, loopNew: true });
            stats.loops = (stats.loops || 0) + 1;
          }
        }
      }
      // 頭へ戻った: 時刻の起点を頭に置き直し、前の周の区切りを捨てる
      if (play.loopAt && ctx.currentTime >= play.loopAt) {
        play.t0 = play.loopAt; play.o = 0; play.loopAt = null;
        live = live.filter((x) => { if (x.loopNew) { x.loopNew = false; return true; } dropLive(x); return false; });
        return;
      }
      live = live.filter((x) => { if (x.loopNew) return true; if (x.k < cur && s > seamSec(x.k + 1) + LONG_FADE_SEC + 0.2) { dropLive(x); return false; } return true; });
      for (const k of Array.from(chunks.keys())) if ((k !== 0 || play.freeHead) && (k < cur || k > next) && !live.some((x) => x.k === k)) chunks.delete(k);
    };
    return {
      // 診断用の頭を別の参照で保持しない。再生済みなら解放できるようにする。
      duration, get head() { return chunks.get(0)?.buffer; }, stats: () => ({ ...stats, held: chunks.size }),
      ready: (o) => getChunk(chunkIndexAt(o)),
      // o 秒の位置から鳴らし始め、鳴り始める ctx の時刻を返す(曲の時刻の起点にする)。区切りがまだ広がっていなければ false。
      // 「いまの時刻」で入れると、ブラウザがその時刻をもう過ぎていて数ms〜十数ms遅れて鳴り始めることがある
      // (Chromium で seek のあとにたまに 512 サンプル遅れた)。続く区切りはこの起点から時刻を決めるので、
      // 少し先(LONG_START_LEAD_SEC)のサンプルの切れ目に予約して、起点と鳴り始めを必ず一致させる
      // opts.loop … 終わりまで鳴ったら、すき間なく頭へ戻って鳴り続ける(BGM)
      playFrom: (o, out, onEnd, opts = null) => {
        halt(); const k = chunkIndexAt(o); if (!chunks.has(k)) return false;
        const t0 = Math.ceil((ctx.currentTime + LONG_START_LEAD_SEC) * ctx.sampleRate) / ctx.sampleRate;
        play = { t0, o, out, onEnd, freeHead: !!opts?.freeHead && !opts.loop, loop: !!(opts && opts.loop), loopAt: null }; scheduleChunk(k, true);
        timer = setInterval(tick, 250); tick(); return t0;
      },
      halt,
      release: () => { halt(); chunks.clear(); liveLongChunks.delete(chunks); },
    };
  };
  // 音ゲーの時刻は AudioContext.currentTime と再生offsetだけを正本にする。
  // BufferSourceNodeは一度stopしたら再利用せず、再開のたびにoffsetから作り直す。
  // options.autoStart:false を渡すと「音源の用意だけして、まだ鳴らさない」。
  // 音ゲー本体は、画面が組み上がるのを待ってから start() で鳴らし始める
  // (先に鳴らすと、まだノーツを置けていない間に曲だけ進んでMISSが積み上がる)。
  // 技の出力を始める前だけ、running の申告ではなく実際の時計を見る。
  // 隠れたまま・別の番・別画面なら中止。古い再開や閉じる操作は待たない。
  const questClockMoves = async (quest, limit) => {
    const end = performance.now() + limit;
    let ctx = audioCtx, mark = ctx?.currentTime;
    while (quest.current() && performance.now() < end) {
      await new Promise(resolve => setTimeout(resolve, 40));
      if (!quest.current() || performance.now() >= end) return false;
      if (ctx !== audioCtx) { ctx = audioCtx; mark = ctx?.currentTime; }
      if (ctx?.state === 'running' && ctx.currentTime - mark >= .012) return true;
    }
    return false;
  };
  const prepareQuestOutput = async (quest, stopCarry) => {
    questAudioWait = quest;
    try {
      if (await questClockMoves(quest, 850)) { healOnGesture = false; return audioCtx; }
      if (!quest.current()) return null;
      // 裏へ行く前の曲を預かっていた場合だけ解放。再生中の別の曲は壊さない。
      if (typeof stopCarry === 'function') stopCarry();
      if (activeRhythmGains.size || !await rebuildAudioCtx(quest) || !await questClockMoves(quest, 850)) return null;
      healOnGesture = false;
      return audioCtx;
    } finally { if (questAudioWait === quest) questAudioWait = null; }
  };
  const startRhythmTrack = async (key,rhythmVolumePct=100,options=null) => {
    const questCurrent = typeof options?.questCurrent === 'function' ? options.questCurrent : null;
    if (questCurrent && (pageHidden || !questCurrent())) return null;
    const autoStart=options?.autoStart!==false;
    // 落ちたときの記録に、最後に鳴らした曲を残す(24-crash-watch.jsx・2026-12-10 r1210-027)
    try { if (options?.skipCrashSong!==true && typeof CRASH_WATCH !== 'undefined' && CRASH_WATCH && typeof CRASH_WATCH.song === 'function') CRASH_WATCH.song(key); } catch (e) {}
    // 曲えらびの試聴だけ輪にする。演奏本体は1回で終わるのが正しいので既定は false のまま
    // (2026-09-07・ユーザー指示「曲選択時、曲が流れるが最後まで行くと
    //  そのまま終わって無音になる。ループするようにして」)。
    const loop=options?.loop===true;
    // options.chunked … 長さ・端末によらず区切って鳴らす(ビートクエストの技の演奏。曲の短い区間しか使わない・2026-12-13)。
    //   すでに丸ごと広げてある曲はそれを使う(新しく広げないので増えない)
    const chunked=options?.chunked===true;
    if(!chunked)forcedSongBytes.clear(); // ふつうの演奏・試聴へ移ったら、区切って鳴らした曲の中身を手放す
    const track=resolveTrack(key); if(!track) return null;
    currentKey=null; ++bgmRequest; stopPreview(false); stopJingles(); stopOthers();
    const quest = questCurrent ? { bgm: bgmRequest, preview: previewRequest, epoch: questAudioEpoch,
      current: () => !pageHidden && quest.epoch === questAudioEpoch && quest.bgm === bgmRequest && quest.preview === previewRequest && questCurrent() } : null;
    const returning = !!quest && questAudioNeedsClock;
    const live = resumeAudioCtxNoWait();
    try {
      const questCtx = returning ? await prepareQuestOutput(quest, options.questStopCarry) : live;
      if (quest && (!quest.current() || !questCtx)) return null;
      // 長い曲(LONG_SONG_SEC より長い mp3)は丸ごと広げず、区切って鳴らす(openLongSong)。
      // すでに丸ごと広げてある曲(BGMで鳴らした等)はそれを使う。丸ごと広げるのに失敗した mp3 も、区切って鳴らしに回す
      let buffer=null,long=null,dctx=null;
      if(buffers.has(track.src)||loadingBuffers.has(track.src)||typeof fetch!=='function'){
        try{buffer=await loadBuffer(track.src);}
        catch(e){if(!e||!e.longEntry)throw e;dctx=getAudioCtx();if(!dctx)return null;long=await openLongSong(dctx,e.longEntry);}
      }
      else{
        // ★新しい曲を広げる前に、いま使っていない曲の音を手放す(2026-12-08 r1207-008 ビート部)。
        //   前に遊んだ曲の音を上限(SONG_BUFFER_MAX_BYTES 120MB)まで持ったまま次の曲を広げると、演奏中の音の記憶が
        //   1曲ぶん以上ふくらむ(曲を続けて遊んだあと HOME でも 190→300MB)。Android の弱い端末で曲を続けて遊ぶとタブが落ちた。
        //   同じ曲をもう一度・試聴した曲をそのまま遊ぶときは上の道(手元の音を使う)を通るので、ここへは来ない。いまの場面の曲・鳴っている音は残す
        releaseIdleSongBuffers();
        const entry=await fetchSongBytes(track.src,chunked?0:rhythmLongSec());if(quest&&!quest.current())return null;dctx=getAudioCtx();
        if(!dctx)return null;
        if(entry.long)long=await openLongSong(dctx,entry);
        else{
          try{buffer=await loadBuffer(track.src,entry.map?entry.bytes.buffer.slice(0):entry.bytes.buffer);}
          catch(e){if(!entry.map)throw e;long=await openLongSong(dctx,entry);}
        }
      }
      const ctx=returning ? audioCtx : await ensureAudioCtxRunning();
      if(!ctx||(long&&ctx!==dctx)||(quest&&(!quest.current()||ctx!==questCtx||ctx.state!=='running'))){if(long)long.release();return null;}
      if(buffer)rememberSongBuffer(track.src);
      if(buffer)rhythmBuffersInUse.add(buffer);
      const duration=buffer?buffer.duration:long.duration;
      // outputLatencySeconds … 音が耳へ届くまでの遅れ。曲を鳴らしはじめるたびに1回だけ測って固定する
      // (data/rhythm-mode.js の rhythmAudioOutputLatencyMs。鳴っている最中に読み直すと曲の時刻が飛ぶ)
      let source=null,startedAt=ctx.currentTime,offsetSeconds=0,playing=false,stopped=false,naturallyEnded=false,gainEntry=null,outputLatencySeconds=0;
      const dropGainEntry=()=>{if(gainEntry){activeRhythmGains.delete(gainEntry);try{gainEntry.node.disconnect();}catch{}gainEntry=null;}};
      // いま鳴らしている音を止める(区切って鳴らす曲は、区切りの音をまとめて止める)
      const haltSource=()=>{const old=source;source=null;stopSource(old);if(long)long.halt();};
      // 区切って鳴らす曲は、鳴らし始める位置の区切りを先に広げておく(丸ごとの曲は何もしない)
      const prepareAt=async(offset)=>{if(long){try{await long.ready(offset);}catch{}}};
      const startSource=offset=>{
        if(stopped||offset>=duration){naturallyEnded=true;return false;}
        const rhythmGain=ctx.createGain();
        // 上限は RHYTHM_VOLUME_MAX(=200)ぶん。100までは今までとまったく同じ値。
        // ★100より上は曲の波形をそのまま持ち上げるので、音源のピーク(-1 dBTP)を
        //   超えるところから割れる。承知のうえで使う範囲として開けてある(2026-09-12)。
        const raw=Math.max(0,Math.min(RHYTHM_VOLUME_MAX/100,Number(rhythmVolumePct)/100))*safeTrackGain(track);
        dropGainEntry(); gainEntry={node:rhythmGain,raw}; activeRhythmGains.add(gainEntry);
        rhythmGain.gain.value=enabled?raw:0;
        // 音ゲー専用の音量なので、メインのBGM音量(bgmGain)は経由しない。
        // 全体ミュート(enabled)だけはactiveRhythmGains経由で共通に反映する。
        // 出口の手前(masterOut)だけは通す。音は変わらず、音量計で鳴っているか見られるようになる
        outputLatencySeconds=rhythmAudioOutputLatencyMs(ctx)/1000;
        if(long){
          rhythmGain.connect(masterOut||ctx.destination);
          // 曲の終わりまで鳴ったら、輪にする試聴は頭から鳴らし直す。演奏は終わりにする
          // 単発の Android と、通常演奏の iPhone・iPad では先頭を解放。試聴・BGM の周回は頭が必要。
          // 巻き戻しは seek / restart / resume の prepareAt が再度用意する。
          const t0=long.playFrom(offset,rhythmGain,()=>{if(!playing||stopped)return;if(loop){startSource(0);return;}playing=false;naturallyEnded=true;},{freeHead:!loop&&(androidDevice()||(!autoStart&&!quest&&!chunked&&options?.atMs==null&&iosDevice()))});
          if(t0===false){dropGainEntry();return false;}
          offsetSeconds=offset; startedAt=t0; playing=true;
          return true;
        }
        const nextSource=ctx.createBufferSource();
        nextSource.buffer=buffer; nextSource.loop=loop; nextSource.connect(rhythmGain);rhythmGain.connect(masterOut||ctx.destination);
        source=nextSource; offsetSeconds=offset; startedAt=ctx.currentTime; playing=true;
        nextSource.onended=()=>{if(source===nextSource&&playing){playing=false;naturallyEnded=true;source=null;}};
        nextSource.start(0,offset); return true;
      };
      // 耳に届いている位置を返す。ctx.currentTime は「送り出した」時刻なので、出力遅延ぶん引く。
      // 引かないと、音に合わせて叩く人が必ずその分だけ遅れて判定される(MARVELOUSは±55ms)。
      // 見た目も判定も同じこの値から出ているので、ここ1か所でそろう。
      // 鳴らしはじめの遅延ぶんは Math.max(0,…) が 0 に留める(音が出る前にノーツが動き出さない)
      // 曲の頭の無音の長さ(ms)。mp3 の先頭の遅れがブラウザで違わないかを、診断で比べるために1回だけ測る
      const headMs=(()=>{try{const hb=buffer||long.head;const d=hb.getChannelData(0);const n=Math.min(d.length,Math.floor(hb.sampleRate*1.5));for(let i=0;i<n;i++){if(Math.abs(d[i])>.01)return Math.round(i/hb.sampleRate*1000);}return -1;}catch{return null;}})();
      const rawSongTimeSeconds=()=>Math.min(duration,Math.max(0,offsetSeconds+(playing?ctx.currentTime-startedAt-outputLatencySeconds:0)));
      // 曲の時計の元になる ctx.currentTime は、128サンプルごとの階段状に進む(約3〜20msの段)。同じ値が続くコマは、曲が止まって見える。
      // 直し方 smoothSongClock を入れた端末では、段の間を performance.now() でなめらかに埋める
      // (段の値へゆっくり寄せ、離れすぎたら段の値に戻す。入れていない端末では、これまでどおり段の値そのまま)。2026-10-07
      let smoothSong=0,smoothPerf=0;
      // 端末が申告する「いま耳に届いている位置」(getOutputTimestamp)と ctx.currentTime の差。0.5秒おきに測って中央値を診断へ残す。
      // 出力遅延の申告(outputLatency)が無い端末(Safari)で、補正が足りているかを見る手がかり。判定には使わない(2026-10-07)
      const tsLatSamples=[];let tsLatAt=0;
      const sampleTsLatency=()=>{
        if(typeof ctx.getOutputTimestamp!=='function'||typeof performance==='undefined')return;
        const p=performance.now();if(p-tsLatAt<500||tsLatSamples.length>=20)return;tsLatAt=p;
        try{const ts=ctx.getOutputTimestamp();const d=(ctx.currentTime-Number(ts&&ts.contextTime))*1000;if(Number.isFinite(d)&&d>=0&&d<=1000&&Number(ts.contextTime)>0)tsLatSamples.push(d);}catch{}
      };
      const tsLatMs=()=>{if(tsLatSamples.length<3)return null;const s=tsLatSamples.slice().sort((a,b)=>a-b);return Math.round(s[s.length>>1]);};
      const songTimeSeconds=()=>{
        const raw=rawSongTimeSeconds();
        if(playing)sampleTsLatency();
        if(!playing||!rhythmTouchFixOn('smoothSongClock')||typeof performance==='undefined'){smoothPerf=0;return raw;}
        const p=performance.now();
        if(!(smoothPerf>0)){smoothSong=raw;smoothPerf=p;return raw;}
        let next=smoothSong+(p-smoothPerf)/1000;
        if(Math.abs(raw-next)>.05)next=raw;else next+=(raw-next)*.15;
        smoothSong=Math.min(duration,Math.max(smoothSong,next));smoothPerf=p;
        return smoothSong;
      };
      // atMs … 曲の途中から鳴らす(観戦で、見ている画面の位置から流す。2026-11-15 r1115-190)。既定は頭から
      const atSeconds=Math.max(0,(Number(options?.atMs)||0)/1000);
      if(autoStart){const at=atSeconds<duration?atSeconds:0;await prepareAt(at);startSource(at);}
      // autoStart:false で atMs があるときは、その位置の区切りを先に広げておき、start() でそこから鳴らす
      // (ビートクエストの技の区間。頭から鳴らしてから seek すると、曲の頭が一瞬鳴り、区切りを広げるあいだ無音になって「飛んだ」ように聞こえた・2026-12-13)
      const startAt=!autoStart&&atSeconds>0&&atSeconds<duration?atSeconds:0;
      if(quest&&long){try{await long.ready(startAt);}catch{long.release();return null;}}
      else if(startAt>0)await prepareAt(startAt);
      const canStartQuest = () => !quest || (quest.current() && ctx===audioCtx && ctx.state==='running');
      if (!canStartQuest()) { if(long)long.release();if(buffer)rhythmBuffersInUse.delete(buffer);return null; }
      return {
        // autoStart:false で用意したぶんを鳴らし始める(atMs があればその位置から・無ければ頭から)。
        // すでに鳴っている・止めたあとなら何もしない(二重に鳴らさない)
        start:()=>{if(playing||stopped||naturallyEnded)return playing;return startSource(startAt);},
        questValid: quest ? canStartQuest : null,
        // 用意に成功しても、最後の確認や実際の発音までに止まることがある。
        // この番だけが発音を始められたときに限り、復帰後の確認を済んだ扱いにする。
        questDidStart: returning ? () => { if (playing && canStartQuest()) questAudioNeedsClock = false; } : null,
        canStartQuest: returning ? async () => !stopped && canStartQuest() && await questClockMoves(quest, 200) && !stopped && canStartQuest() : null,
        started:()=>playing,
        songTimeMs:()=>songTimeSeconds()*1000,
        // 元の時計(なめらかにする前)。診断で「止まったコマ」を数えるためだけに使う(2026-11-11。画面・判定は songTimeMs のまま)
        rawSongTimeMs:()=>rawSongTimeSeconds()*1000,
        // 端末の音の事情(診断用)。出力遅延・基準遅延・getOutputTimestamp の有無・サンプルレート・曲の頭の無音
        info:()=>({outLatMs:Math.round(outputLatencySeconds*1000),baseLatMs:Math.round((Number(ctx.baseLatency)||0)*1000),hasTs:typeof ctx.getOutputTimestamp==='function',tsLatMs:tsLatMs(),rate:Math.round(Number(ctx.sampleRate)||0),headMs,...(long?{chunked:long.stats()}:{})}),
        durationMs:duration*1000,
        ended:()=>naturallyEnded||songTimeSeconds()>=duration,
        paused:()=>!playing&&!stopped&&!naturallyEnded,
        pause:()=>{if(!playing||stopped)return;offsetSeconds=songTimeSeconds();playing=false;haltSource();},
        resume:async(questResumeCurrent=null)=>{
          if(playing||stopped||naturallyEnded)return playing;
          if(quest && typeof questResumeCurrent==='function'){
            // 技の途中へ戻るときは、元の出力の時計が動く場合だけ同じ位置を使う。
            // OSの再開が返事をしない場合も待ち続けない。古い番や別画面を起動しない。
            const epoch=questAudioEpoch, current=()=>!pageHidden&&epoch===questAudioEpoch&&ctx===audioCtx&&!playing&&!stopped&&!naturallyEnded&&questResumeCurrent();
            if(!current())return false;
            resumeAudioCtxNoWait();
            if(!await questClockMoves({current},850))return false;
            if(long){
              let timer;
              try {
                const ok=await Promise.race([long.ready(offsetSeconds).then(()=>true),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),1200);})]);
                if(!ok)return false;
              } catch { return false; } finally { clearTimeout(timer); }
            }
            if(!current()||!await questClockMoves({current},200)||!current()||ctx.state!=='running')return false;
            const started=startSource(offsetSeconds);
            if(started){questAudioNeedsClock=false;healOnGesture=false;}
            return started;
          }
          await ensureAudioCtxRunning();await prepareAt(offsetSeconds);
          if(playing||stopped||naturallyEnded)return playing;
          return startSource(offsetSeconds);
        },
        // 位置を ms へ移して鳴らし直す(観戦で画面とずれたときに合わせ直す。止めたあと・終わったあとは何もしない)
        seek:async(ms)=>{if(stopped)return false;const at=Math.max(0,(Number(ms)||0)/1000);if(at>=duration)return false;playing=false;naturallyEnded=false;haltSource();offsetSeconds=at;smoothPerf=0;await ensureAudioCtxRunning();await prepareAt(at);if(stopped||playing||offsetSeconds!==at)return playing;return startSource(at);},
        restart:async()=>{if(stopped)return false;playing=false;naturallyEnded=false;haltSource();offsetSeconds=0;await ensureAudioCtxRunning();await prepareAt(0);if(stopped||playing)return playing;return startSource(0);},
        // 譜面より音源のほうが長い曲を途中で終わらせるとき、最後の少しだけ音量を落とす。
        // (2026-09-06) デュラハンの2曲は音源がバトルのBGMと同じファイルなので切れない。
        // 何もしないと曲の途中でぶつっと止まるため、終わりの手前からなめらかに消す。
        // 全体ミュートの控え(raw)も0にしておく。ミュートを切り替えても音が戻らないようにするため。
        fadeOut:(ms)=>{
          if(stopped||!playing||!gainEntry)return false;
          const seconds=Math.max(.05,(Number(ms)||0)/1000);
          try{
            const node=gainEntry.node,at=ctx.currentTime;
            node.gain.cancelScheduledValues(at);
            node.gain.setValueAtTime(node.gain.value,at);
            node.gain.linearRampToValueAtTime(0,at+seconds);
            gainEntry.raw=0;
          }catch{return false;}
          return true;
        },
        stop:()=>{if(stopped)return;stopped=true;playing=false;const old=source;source=null;stopSource(old);dropGainEntry();if(long)long.release();if(buffer)rhythmBuffersInUse.delete(buffer);},
      };
    } catch(e){ return null; }
  };
  const preloadBGM = (key) => { const track = resolveTrack(key); if (!track) return; const bufKey = sceneBufferKey(track.src); loadBuffer(bufKey, null, true).then(() => rememberSongBuffer(bufKey)).catch(() => {}); };
  // 長い曲は丸ごと広げない(中身を取ってきたら用意できた扱い。鳴らすときに頭の区切りから広げる)
  const prepareBGM = (key, timeoutMs = 2000) => {
    const track = resolveTrack(key); if (!track) return Promise.resolve(false);
    const bufKey = sceneBufferKey(track.src);
    return Promise.race([loadBuffer(bufKey, null, true).then(() => { rememberSongBuffer(bufKey); return true; }).catch((e) => !!(e && e.longEntry)), new Promise((r) => setTimeout(() => r(false), timeoutMs))]);
  };
  const prepareSE = (timeoutMs = 5000) => Promise.race([
    load().then(() => true).catch(() => false),
    new Promise((r) => setTimeout(() => r(false), timeoutMs)),
  ]);
  const playJingle = async (key) => {
    if (!enabled || bgmVolumePct <= 0 || pageHidden || !JINGLE_FILES[key]) return;
    const request = ++bgmRequest;
    try {
      const buffer = await loadBuffer(JINGLE_FILES[key]);
      if (request !== bgmRequest || !enabled || pageHidden) return;
      stopJingles(); stopOthers();
      const ctx = await ensureAudioCtxRunning(); if (!ctx) return;
      const source = ctx.createBufferSource(); source.buffer = buffer; source.connect(bgmGain); jingleSource = source;
      const backToBGM = () => { if (jingleSource !== source) return; stopJingles(); if (currentKey) playBGM(currentKey); };
      source.onended = backToBGM;
      source.start(0);
      jingleTimer = setTimeout(backToBGM, Math.ceil(buffer.duration * 1000) + 250);
    } catch (e) { if (currentKey) playBGM(currentKey); }
  };
  // 音源ファイルの効果音(ボスの必殺技ムービーの音など。2026-09-25)。
  // ★効果音の音量(seBus)を通すので、効果音の音量設定・オンオフがそのまま効く。
  //   読み込みは BGM と同じ loadBuffer(キャッシュキー付き・一度読めば持っておく)。
  //   Tone の再生器で鳴らす(BGM の出口とは別の音の世界なので、そのままつなげない)。
  //   止められるように { stop(秒) } を返す。鳴らせなかったら null
  // ★効果音の解いた音にも大きさの合計の上限を置く(2026-12-13 ビートクエストの道のりの測り)。
  //   いままで効果音は一度解いたら手放さず、ビートクエストを何度も遠征すると約40MB 持ったままだった。
  //   古く使った順に手放す(いちばん新しい1本は残す)。鳴っている途中の音は再生器が握っているので途切れない。
  //   曲・場面のBGMとしても持っている音は、そちらの上限に任せる
  const SE_BUFFER_MAX_BYTES = 16 * 1048576;
  const seBufferOrder = [];
  const rememberSeBuffer = (src) => {
    if (!buffers.has(src) || songBufferOrder.includes(src)) return;
    const at = seBufferOrder.indexOf(src);
    if (at >= 0) seBufferOrder.splice(at, 1);
    seBufferOrder.push(src);
    const keptBytes = () => seBufferOrder.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0);
    for (let i = 0; i < seBufferOrder.length - 1 && keptBytes() > SE_BUFFER_MAX_BYTES;) {
      const old = seBufferOrder[i];
      if (bufferInUse(old) || songBufferOrder.includes(old)) { i++; continue; }
      seBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
  };
  const preloadSE = (src) => { if (enabled && src) loadBuffer(src).then(() => rememberSeBuffer(src)).catch(() => {}); };
  // fg … 表の画面の音(事件簿の笑い声など)。裏の周回の効果音を止める印(backgroundSeQuiet)を見ない(fgSe と同じ考え・2026-11-27 r1126-072)
  // opts.db … その音だけの大きさの上げ下げ(dB・事件簿の素材ごとの基準そろえ。無ければ 0 = 今までどおり)
  // opts.at … 何秒目から鳴らすか(鳴り始める直前に呼ぶ関数)。もらう演出で、読み込みが遅れた分と、とばした先に音を合わせる
  const playSeFileOn = async (src, fg, opts) => {
    // ボスの登場の音(バトルだけが使う)。MFバトルカードにいるあいだは裏の周回のものなので鳴らさない(下の setBackgroundSeQuiet)
    if (!enabled || !src || (backgroundSeQuiet && !fg)) return null;
    await ensure(); if (!Tone || !seBus) return null;
    let buffer = null;
    try { buffer = await loadBuffer(src); } catch (e) { return null; }
    rememberSeBuffer(src);
    if (!enabled || pageHidden || (opts?.wanted && !opts.wanted())) return null;
    const from = typeof opts?.at === 'function' ? Math.max(0, Number(opts.at()) || 0) : 0;
    if (from > 0 && from >= buffer.duration) return null;
    try {
      const player = new Tone.Player(buffer).connect(seBus);
      const trimDb = opts && Number.isFinite(opts.db) ? Math.max(-24, Math.min(6, opts.db)) : 0;
      if (trimDb) { try { player.volume.value = trimDb; } catch (e) {} }
      let done = false;
      const dispose = () => { if (done) return; done = true; try { player.dispose(); } catch (e) {} };
      player.onstop = dispose;
      // now … 今すぐ鳴らす(2026-12-22)。何も渡さないと Tone の先読みのぶん 0.1秒あとに鳴り、絵に時刻を合わせても音だけ遅れる。前からの音は、その遅れのまま
      const when = opts && opts.now && typeof Tone.immediate === 'function' ? Tone.immediate() : undefined;
      if (from > 0) player.start(when, from); else if (when !== undefined) player.start(when); else player.start();
      const stop = (fadeSec = 0.25) => {
        if (done) return;
        if (fadeSec === 0) { try { player.stop(); } catch (e) {} dispose(); return; }
        try { player.volume.rampTo(-60, fadeSec); } catch (e) {}
        setTimeout(() => { try { player.stop(); } catch (e) {} dispose(); }, Math.round(fadeSec * 1000) + 60);
      };
      return { stop };
    } catch (e) { return null; }
  };
  const playSeFile = (src) => playSeFileOn(src, false);
  const fgPlaySeFile = (src, opts) => playSeFileOn(src, true, opts);
  // 表へ戻ったら、出口の時計が実時間どおり進んでいるかを確かめる(2026-11-15 r1115-205)。0.4秒後に印を付け、さらに0.9秒後に比べる。
  //   止まっていたら作り直して鳴らし直す(演奏中の曲があるときは作り直さず、次のタップまで待つ)。起こせていなければ、次のタップで作り直す
  let returnHealTimer = null;
  const healAfterReturn = () => {
    if (returnHealTimer) clearTimeout(returnHealTimer);
    const step = (marked) => {
      returnHealTimer = setTimeout(() => {
        returnHealTimer = null;
        const ctx = audioCtx;
        if (pageHidden || !enabled || !ctx || questAudioWait?.current()) return;
        if (ctx.state !== 'running') { healOnGesture = true; return; }
        if (!marked) { ctxTimeMark = null; ctxClockStalled(); step(true); return; }
        if (!ctxClockStalled()) return;
        if (activeRhythmGains.size) { healOnGesture = true; return; }
        rebuildAudioCtx();
      }, marked ? 900 : 400);
    };
    step(false);
  };
  const setPageHidden = (hidden) => { pageHidden = !!hidden; ctxTimeMark = null; if (pageHidden) { ++questAudioEpoch; questAudioNeedsClock = true; if (returnHealTimer) clearTimeout(returnHealTimer); returnHealTimer = null; ++bgmRequest; stopPreview(false); stopOthers(); stopJingles(); } else { if (currentKey) playBGM(currentKey); healAfterReturn(); } };
  const setEnabled = async (on) => { enabled = !!on; if (typeof window !== 'undefined') window.__mhAudioEnabled = enabled; applyRhythmMute(); if (!enabled) { ++bgmRequest; stopPreview(false); stopOthers(); stopJingles(); { const want = nvAmbWant; void nvAmbient('none'); nvAmbWant = want; } } else if (currentKey) playBGM(currentKey); await ensure(); if (enabled) nvAmbientResume(); };
  const isEnabled = () => enabled;
  // いま実際に鳴っている曲を、外(検査)から見るための口。
  // BGMは <audio> ではなく Web Audio (AudioBufferSourceNode) で鳴らしているので、
  // document.querySelectorAll('audio') では1つも見えない。
  // そのため起動まわりの検査(tools/boot/boot-check.js)が「鳴っていない」と誤判定していた
  // (2026-09-05)。プレイヤーの画面には何も出ないし、ゲームの動きも変えない。
  const debugPlayingTracks = () => {
    // 曲キーだけでなく、実際に鳴っている音のファイル名も返す。
    // 検査は「bgm-title で始まる」のようにファイル名で見たいため。
    const entry = (kind, key) => {
      const track = resolveTrack(key);
      const url = String(track?.url || track?.src || '');
      // name … 曲の名前(音量設定の「音が出ないとき」に出す。ファイル名ではプレイヤーに分からないため。2026-10-26)
      return { kind, key: String(key || ''), src: url.split('/').pop().split('?')[0], name: String(track?.name || '') };
    };
    const list = [];
    // 鳴らしているのは同時に1つ(BGM / 試聴 / ジングル のどれか)
    if (jingleSource) list.push(entry('jingle', currentKey));
    else if (previewSource) list.push(entry('preview', previewKey));
    else if (bgmSource) list.push(entry('bgm', bgmSourceKey));
    return { enabled, ctxState: (() => { try { return getAudioCtx()?.state || 'none'; } catch (e) { return 'none'; } })(), playing: list };
  };
  // 「その場面で本来どの曲が鳴るはずか」も外から引けるようにする。
  // 検査がファイル名を書き写すと、既定を変えたときに黙って落ちるため。
  const debugExpectedSrc = (scene) => {
    const track = resolveTrack(DEFAULT_BGM_ARRANGEMENT[scene]);
    const url = String(track?.url || track?.src || '');
    return url ? url.split('/').pop().split('?')[0] : null;
  };
  if (typeof window !== 'undefined') {
    try { window.__mhAudioDebug = debugPlayingTracks; window.__mhAudioExpectedSrc = debugExpectedSrc; } catch (e) {}
  }
  // 「音が出ない」を端末の上で切り分けるための一式(音量設定の「音が出ないとき」から見る)。
  // 画面から呼ぶだけの読み取りなので、ゲームの動きは変えない
  // 落ちたときの足あと用(24-crash-watch.jsx・r1210-002 追記7): いま持っている解いた音の合計(MB)。
  //   覚えている音(buffers)・演奏で使っている曲(rhythmBuffersInUse)・区切って鳴らす曲の区切り(liveLongChunks)を、同じ物を二重に数えずに足す。読むだけで何も変えない
  const heldAudioMB = () => {
    try {
      const seen = new Set(); let b = 0;
      const add = (x) => { if (x && !seen.has(x)) { seen.add(x); b += bufferBytes(x); } };
      buffers.forEach(add); rhythmBuffersInUse.forEach(add);
      liveLongChunks.forEach((m) => m.forEach((c) => add(c && c.buffer)));
      return Math.round(b / 1048576);
    } catch (e) { return null; }
  };
  // 手放せる持ち物の数え(10-core.jsx の MEM_HELD・数えるだけ)。曲・効果音・そのほかの解いた音と、区切って鳴らす曲の mp3 の中身
  try {
    const sumOf = (keys) => keys.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0);
    MEM_HELD.add('音・曲', () => sumOf(songBufferOrder) + sumOf(lightOrder));
    MEM_HELD.add('音・効果音', () => sumOf(seBufferOrder));
    MEM_HELD.add('音・そのほか', () => { let all = 0; for (const b of buffers.values()) all += bufferBytes(b); return Math.max(0, all - sumOf(songBufferOrder) - sumOf(lightOrder) - sumOf(seBufferOrder)); });
    MEM_HELD.add('音・区切りの音', () => { let n = 0; for (const m of liveLongChunks) for (const c of m.values()) n += bufferBytes(c && c.buffer); return n; });
    MEM_HELD.add('音・区切る曲の中身', () => {
      let n = 0;
      const seen = new Set();
      for (const m of [longSongBytes, forcedSongBytes, bgmLongBytes]) for (const e of m.values()) {
        if (e && e.bytes && !seen.has(e.bytes)) { seen.add(e.bytes); n += e.bytes.byteLength; }
      }
      return n;
    });
  } catch (e) {}
  const diagnose = () => {
    const ctx = audioCtx;
    let toneState = 'none';
    if (Tone) { try { toneState = (Tone.getContext && Tone.getContext().state) || 'none'; } catch (e) { toneState = 'none'; } }
    return {
      enabled, pageHidden,
      bgmVolumePct, seVolumePct,
      // 持っている解いた音の数と、そのうち試聴・演奏で読んだ曲の数(直近 SONG_BUFFER_KEEP 曲まで)
      bufferCount: buffers.size, songBufferCount: songBufferOrder.length,
      // 場面のBGMを軽く持っているか(デバッグ設定)と、軽く持っている本数
      bgmLight: bgmLightOn(), lightBufferCount: lightOrder.length,
      lightRates: lightOrder.map(key => { const b = buffers.get(key); return b ? Math.round(b.sampleRate) : 0; }),
      // 持っている曲の名前(古い順)。同じ曲を手放しては読み直していないかを調べるための読み取り
      songBufferNames: songBufferOrder.map(url => String(url).split('/').pop()),
      // 効果音として持っている音の本数と大きさ(MB・上限 SE_BUFFER_MAX_BYTES)
      // 区切って鳴らしたビートクエストの曲の中身(mp3)を持っている大きさ(MB・小数1桁)
      forcedSongMB: Math.round([...forcedSongBytes.values()].reduce((sum, e) => sum + ((e && e.bytes && e.bytes.byteLength) || 0), 0) / 104857.6) / 10,
      seBufferCount: seBufferOrder.length, seBufferMB: Math.round(seBufferOrder.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0) / 1048576),
      // 持っている音の大きさ(MB)と、起動してから解いた合計(MB)・回数。同じ曲を手放しては読み直すと、後ろの2つだけが増え続ける
      keptAudioMB: Math.round([...buffers.values()].reduce((sum, b) => sum + bufferBytes(b), 0) / 1048576),
      decodedMB: Math.round(decodedBytes / 1048576), decodeCount: decodedCount,
      ctxState: ctx ? ctx.state : 'none',
      sampleRate: ctx ? Math.round(ctx.sampleRate) : 0,
      // getAudioCtx()を呼ばない(見ただけで出口を作らない)。作る前は判定しようがないので false。
      // 画面を隠しているあいだは時計も止まるので、そこは見ない(戻った直後の誤判定を防ぐ)
      stalled: ctx && !pageHidden ? ctxClockStalled() : false,
      rebuilds: ctxRebuildCount,
      toneLoaded: !!Tone, toneReady: ready, toneState, toneFailed: toneLoadFailed,
      level: outputLevel(),
      playing: debugPlayingTracks().playing,
    };
  };
  // 音が実際に出ているかを外(検査)から確かめるための口。
  // tools/audio/audio-output-check.js が、鳴らしてから音量計の値を読む。
  // プレイヤーの画面には何も出ないし、ゲームの動きも変えない
  if (typeof window !== 'undefined') {
    // __mhAudioMainCtx は検査用: 本体の音の出口(タップ音の出口など、ほかの出口と取り違えないため・audio-return-heal-check)。ここにブロックのコメントを書かない(audio-route-check がコメントを外して読むので、上の説明の字と組になって本文が消える)
    try { window.__mhAudioDiagnose = () => diagnose(); window.__mhAudioTestTone = () => playTestTone(); window.__mhAudioMainCtx = () => audioCtx; } catch (e) {}
  }
  // 設定画面の「音を鳴らし直す」。出口を作り直して、テスト音まで鳴らす
  const repair = async () => {
    if (!enabled) { enabled = true; if (typeof window !== 'undefined') window.__mhAudioEnabled = true; applyRhythmMute(); }
    const rebuilt = await rebuildAudioCtx();
    const ctx = await ensureAudioCtxRunning();
    const beeped = await playTestTone();
    return { rebuilt, beeped, running: !!ctx && ctx.state === 'running' };
  };
  const setUiSeVolume = (pct) => { uiSeVolumePct = pct; if (uiBus && Tone) { try { uiBus.gain.rampTo(_gainFromPct(pct), 0.05); } catch (e) {} } };
  const uiSeVolume = () => uiSeVolumePct; // 検査が「ボタンの音の口が0でないか」を見る口
  const setSeVolume = (pct) => { seVolumePct = pct; nvApplyBuses(); };
  // 効果音の口と、事件簿の環境音・時計の口の大きさを、土台(nvSeBase)× 事件簿の倍率にそろえる。
  //   事件簿の中はゲームの効果音の音量を掛けない(別枠)。ゲームの効果音の音量が 0(消音・0 にする画面など)のときだけ鳴らさない
  const nvApplyBuses = () => {
    if (!Tone) return;
    const base = nvSeBase();
    if (seBus) { try { seBus.gain.rampTo(base * nvScale('se'), 0.05); } catch (e) {} }
    if (nvAmbBus) { try { nvAmbBus.gain.rampTo(base * nvScale('amb'), 0.05); } catch (e) {} }
    if (nvClockBus) { try { nvClockBus.gain.rampTo(base * nvScale('clock'), 0.05); } catch (e) {} }
  };
  const nvBusOf = (k) => {
    if (!Tone) return null;
    const base = nvSeBase();
    if (k === 'amb') { if (!nvAmbBus) nvAmbBus = new Tone.Gain(base * nvScale('amb')).toDestination(); return nvAmbBus; }
    if (!nvClockBus) nvClockBus = new Tone.Gain(base * nvScale('clock')).toDestination(); return nvClockBus;
  };
  // 事件簿の効果音の素材庫(r1126-115 追記7③・79-xmas-novel-se.jsx)の合成の音の出口。WebAudio の部品で作る音を、Tone の音の世界の口へつなぐ。
  //   k: 'se'(効果音の口 seBus)/ 'clock'(時計の音の口)/ 'amb'(環境音の口)。どれも土台(事件簿の中はゲームの音量を掛けない)× 事件簿の倍率。鳴らせないときは null
  const nvSynthOut = async (k) => {
    if (!enabled) return null;
    await ensure();
    if (!Tone || !enabled || pageHidden) return null;
    const bus = k === 'clock' || k === 'amb' ? nvBusOf(k) : seBus;
    try { const ctx = Tone.getContext().rawContext; return ctx && bus && bus.input ? { ctx, out: bus.input } : null; } catch (e) { return null; }
  };
  // 事件簿が開いている間の音量の倍率を入れる(null で閉じた=1倍へ戻す)。鳴っている曲・環境音にもすぐ効く
  const setNovelVolume = (v) => {
    nvVol = v && typeof v === 'object' ? { bgm: Number(v.bgm), se: Number(v.se), amb: Number(v.amb), clock: Number(v.clock) } : null;
    nvApplyBuses();
    try { applyTrackGain(resolveTrack(previewKey || currentKey)); } catch (e) {}
  };
  const setBgmVolume = (pct) => { bgmVolumePct = pct; applyTrackGain(resolveTrack(previewKey || currentKey)); if (pct <= 0) { stopPreview(false); stopOthers(); } else if (enabled && currentKey && !previewKey) playBGM(currentKey); };
  const resumeIfNeeded = async () => { await ensureAudioCtxRunning(); if (Tone) { try { await Tone.start(); started = true; } catch (e) {} } if (enabled && currentKey && !bgmSource) playBGM(currentKey); if (enabled) nvAmbientResume(); };
  const unlock = async (playTestTone = false) => {
    if (!enabled) { enabled = true; if (typeof window !== 'undefined') window.__mhAudioEnabled = true; applyRhythmMute(); }
    // resume・決定SEはuser activationが残るイベント処理内で開始し、最初の再生前に待たない。
    const ctx = resumeAudioCtxNoWait();
    let toneStart = null;
    if (Tone) {
      try { toneStart = Tone.start(); if (toneStart?.catch) toneStart.catch(() => {}); } catch (e) {}
      if (playTestTone && ready && enabled && seVolumePct > 0) {
        try { const tb = new Tone.Synth({ oscillator:{type:'triangle'}, envelope:{attack:0.005,decay:0.15,sustain:0.1,release:0.2}, volume: -6 }).connect(seBus); const now = Tone.now(); tb.triggerAttackRelease('C5','8n', now); tb.triggerAttackRelease('G5','8n', now+0.12); setTimeout(()=>{ try{tb.dispose();}catch(e){} }, 800); } catch(e){}
      }
    }
    await Promise.all([ensureAudioCtxRunning(), toneStart || Promise.resolve(), load()]);
    started = !!Tone;
    if (currentKey) playBGM(currentKey);
    nvAmbientResume(); // 事件簿の環境音: 音が使えるようになる前に頼まれていた物を鳴らし始める(r1126-093 追記4)
    return !ctx || ctx.state === 'running';
  };
  const ensurePlaying = (key) => { if (enabled && key === currentKey && !bgmSource && !jingleSource) playBGM(key); };
  const isContextRunning = () => !!audioCtx && audioCtx.state === 'running';

  // 裏の周回の効果音を止める印(MFバトルカードの画面にいるあいだ。docs/spec/CARD_BATTLE.md 5-3「音」)。
  // カードもバトルも同じ se を使うので、音量(seBus)を0にするとカードの音まで消える。
  // そこで、se.* は印が立っているあいだ何もしない口にし、カードの画面は印を見ない fgSe.* から鳴らす。
  // 音量の保存値・seBus には触らない(手で変えた音量は上書きしない)。
  const setBackgroundSeQuiet = (on) => { backgroundSeQuiet = !!on; };
  const isBackgroundSeQuiet = () => backgroundSeQuiet; // 検査が「裏のバトルの音を止めているか」を見る口(ゲームの動きは変えない)
  // 事件簿の音の素材ごとの基準の大きさのそろえ(dB・2026-11-29 社長「音量が1でもでかすぎる」)。測り方と幅: tools/novel/xmas-novel-se-level-check.js
  //   大きすぎた不穏な一音は下げ、小さすぎたガラス・紙・息は上げる。口(効果音の口・響き)の手前に、名前ごとの小さな音量の節を1つずつ挟む
  const NV_SE_TRIM_DB = { nvDread: -6, nvGlass: 7, nvRustle: 4, nvGasp: 2 };
  const nvTrimNodes = new Map();
  const nvTrim = (name, dest) => {
    let byName = nvTrimNodes.get(dest); if (!byName) { byName = {}; nvTrimNodes.set(dest, byName); }
    if (!byName[name]) byName[name] = new Tone.Gain(Math.pow(10, (NV_SE_TRIM_DB[name] || 0) / 20)).connect(dest);
    return byName[name];
  };
  const fgSe = {
    trainingDice: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t=Tone.now(); const n=new Tone.NoiseSynth({noise:{type:'brown'},envelope:{attack:.001,decay:.22,sustain:0},volume:-15}).connect(seBus); n.triggerAttackRelease('8n',t); setTimeout(()=>{try{n.dispose();}catch(e){}},500); },
    trainingDecide: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.Synth({volume:-14}).connect(seBus); s.triggerAttackRelease('C6','16n'); setTimeout(()=>{try{s.dispose();}catch(e){}},300); },
    trainingGood: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.Synth({volume:-14}).connect(reverb); s.triggerAttackRelease('E6','8n'); setTimeout(()=>{try{s.dispose();}catch(e){}},400); },
    trainingMove: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.Synth({oscillator:{type:'sine'},envelope:{attack:.001,decay:.05,sustain:0},volume:-16}).connect(seBus); s.triggerAttackRelease('G5','32n'); setTimeout(()=>{try{s.dispose();}catch(e){}},250); },
    trainingReward: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.Synth({oscillator:{type:'triangle'},envelope:{attack:.003,decay:.15,sustain:0},volume:-12}).connect(reverb); const t=Tone.now(); s.triggerAttackRelease('C6','16n',t); s.triggerAttackRelease('E6','16n',t+.08); setTimeout(()=>{try{s.dispose();}catch(e){}},500); },
    trainingBad: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.Synth({oscillator:{type:'sawtooth'},envelope:{attack:.003,decay:.18,sustain:0},volume:-15}).connect(seBus); s.triggerAttackRelease('C3','8n'); setTimeout(()=>{try{s.dispose();}catch(e){}},500); },
    trainingTool: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.Synth({oscillator:{type:'sine'},envelope:{attack:.003,decay:.2,sustain:0},volume:-13}).connect(reverb); const t=Tone.now(); ['G5','B5','D6'].forEach((n,i)=>s.triggerAttackRelease(n,'16n',t+i*.07)); setTimeout(()=>{try{s.dispose();}catch(e){}},600); },
    trainingGoal: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.PolySynth(Tone.Synth,{volume:-15}).connect(reverb); s.triggerAttackRelease(['C5','E5','G5','C6'],'2n'); setTimeout(()=>{try{s.dispose();}catch(e){}},1200); },
    trainingFail: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const s=new Tone.Synth({oscillator:{type:'triangle'},envelope:{attack:.01,decay:.5,sustain:0},volume:-13}).connect(reverb); const t=Tone.now(); s.triggerAttackRelease('E4','4n',t); s.triggerAttackRelease('C4','2n',t+.25); setTimeout(()=>{try{s.dispose();}catch(e){}},1200); },
    attack: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 5, envelope: { attack: 0.001, decay: 0.18, sustain: 0 }, volume: -4 }).connect(seBus); s.triggerAttackRelease('C2', '8n', t); const n = new Tone.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.001, decay: 0.08, sustain: 0 }, volume: -16 }).connect(seBus); n.triggerAttackRelease('16n', t); setTimeout(() => { try { s.dispose(); n.dispose(); } catch (e) {} }, 500); },
    special: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const c = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.18, decay: 0.05, sustain: 0.3, release: 0.1 }, volume: -12 }).connect(reverb); c.triggerAttackRelease('C3', '8n.', t); try { c.frequency.rampTo('C4', 0.22, t); } catch (e) {} const bt = t + 0.26; const boom = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 6, envelope: { attack: 0.001, decay: 0.4, sustain: 0 }, volume: -2 }).connect(seBus); boom.triggerAttackRelease('C1', '4n', bt); const blast = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.25, sustain: 0 }, volume: -12 }).connect(seBus); blast.triggerAttackRelease('8n', bt); const sh = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.002, decay: 0.12, sustain: 0.1, release: 0.2 }, volume: -8 }).connect(reverb); ['C5','G5','C6','E6','G6'].forEach((nn, i) => sh.triggerAttackRelease(nn, '32n', bt + i * 0.05)); setTimeout(() => { try { c.dispose(); boom.dispose(); blast.dispose(); sh.dispose(); } catch (e) {} }, 1400); },
    guard: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MetalSynth({ frequency: 200, envelope: { attack: 0.001, decay: 0.18, release: 0.1 }, harmonicity: 5.1, modulationIndex: 16, resonance: 4000, octaves: 1.2, volume: -20 }).connect(seBus); s.triggerAttackRelease('16n', t); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 500); },
    card: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.002, decay: 0.06, sustain: 0, release: 0.03 }, volume: -12 }).connect(seBus); s.triggerAttackRelease('E6', '32n', t); s.triggerAttackRelease('A6', '32n', t + 0.04); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 300); },
    crit: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.002, decay: 0.1, sustain: 0.1, release: 0.15 }, volume: -8 }).connect(reverb); ['C5','E5','G5','C6','E6'].forEach((n, i) => s.triggerAttackRelease(n, '32n', t + i * 0.04)); const b = new Tone.MembraneSynth({ volume: -6 }).connect(seBus); b.triggerAttackRelease('C2', '8n', t); setTimeout(() => { try { s.dispose(); b.dispose(); } catch (e) {} }, 700); },
    zanSlash: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const swish = (st) => { const n = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.08, sustain: 0 }, volume: -18 }).connect(reverb); n.triggerAttackRelease('32n', st); const p = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.04 }, volume: -13 }).connect(reverb); p.triggerAttackRelease('C7', '32n', st); try { p.frequency.rampTo('G6', 0.1, st); } catch (e) {} setTimeout(() => { try { n.dispose(); p.dispose(); } catch (e) {} }, 350); }; swish(t); swish(t + 0.09); },
    heal: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.3 }, volume: -12 }).connect(reverb); ['G4','C5','E5','G5','C6'].forEach((n, i) => s.triggerAttackRelease(n, '16n', t + i * 0.07)); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 900); },
    // 経験値の数え上げの小さな音(2026-11-20 音の点検 F4)。ボタンの音(tap)と分けた、短く軽い粒。間を空けて鳴らすのは呼ぶ側(PlayerRankXpBar)
    xpTick: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 }, volume: -20 }).connect(seBus); s.triggerAttackRelease('A6', '128n', t); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 200); },
    tap: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.02 }, volume: -16 }).connect(seBus); s.triggerAttackRelease('C6', '64n', t); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 200); },
    enemyAttack: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 6, envelope: { attack: 0.001, decay: 0.3, sustain: 0 }, volume: -3 }).connect(seBus); s.triggerAttackRelease('A1', '4n', t); const g = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.001, decay: 0.18, sustain: 0 }, volume: -12 }).connect(seBus); g.triggerAttackRelease('8n', t); setTimeout(() => { try { s.dispose(); g.dispose(); } catch (e) {} }, 700); },
    enemySpecial: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now();
      // ① 溜め: 下降する不穏なうなり
      const charge = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.25, decay: 0.05, sustain: 0.4, release: 0.1 }, volume: -8 }).connect(seBus);
      charge.triggerAttackRelease('A2', '4n', t); try { charge.frequency.rampTo('A1', 0.4, t); } catch (e) {}
      // ② 大炸裂: 超低音ドゥーン + 金属的インパクト + ホワイトノイズ爆発
      const bt = t + 0.42;
      const boom = new Tone.MembraneSynth({ pitchDecay: 0.08, octaves: 8, envelope: { attack: 0.001, decay: 0.6, sustain: 0 }, volume: 2 }).connect(seBus);
      boom.triggerAttackRelease('C1', '2n', bt);
      const metal = new Tone.MetalSynth({ frequency: 120, envelope: { attack: 0.001, decay: 0.5, release: 0.2 }, harmonicity: 3.5, modulationIndex: 32, resonance: 3000, octaves: 1.5, volume: -10 }).connect(seBus);
      metal.triggerAttackRelease('16n', bt);
      const blast = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.4, sustain: 0 }, volume: -6 }).connect(seBus);
      blast.triggerAttackRelease('4n', bt);
      // ③ 不穏な残響: 不協和音(半音ぶつけ)
      const dread = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' }, envelope: { attack: 0.02, decay: 0.3, sustain: 0.2, release: 0.6 }, volume: -16 }).connect(reverb);
      ['C2','C#2','G2'].forEach(n => dread.triggerAttackRelease(n, '2n', bt + 0.05));
      setTimeout(() => { try { charge.dispose(); boom.dispose(); metal.dispose(); blast.dispose(); dread.dispose(); } catch (e) {} }, 2000); },
    // 必殺技の準備(ためる)の音。上へ登っていくうなりと、集まっていくきらめきだけで、
    // 炸裂音は鳴らさない。必殺技そのものの音(enemySpecial)を使うと
    // 「準備しただけなのに撃たれた」ように聞こえてしまうため分けている
    enemyCharge: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now();
      const hum = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.35, decay: 0.1, sustain: 0.5, release: 0.35 }, volume: -14 }).connect(seBus);
      hum.triggerAttackRelease('A1', '2n', t); try { hum.frequency.rampTo('A2', 0.85, t); } catch (e) {}
      const shimmer = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.16, sustain: 0, release: 0.1 }, volume: -18 }).connect(reverb);
      [[0.05,'E5'],[0.24,'G5'],[0.43,'B5'],[0.62,'E6'],[0.8,'B6']].forEach(([tt, n]) => shimmer.triggerAttackRelease(n, '16n', t + tt));
      setTimeout(() => { try { hum.dispose(); shimmer.dispose(); } catch (e) {} }, 1600); },
    enemyMove: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.05 }, volume: -14 }).connect(seBus); s.triggerAttackRelease('E4', '32n', t); s.triggerAttackRelease('B3', '16n', t + 0.06); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 400); },
    join: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const v = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.01, decay: 0.18, sustain: 0.3, release: 0.4 }, volume: -10 }).connect(reverb); const t = Tone.now(); const seq = [[0,'E5','8n'],[0.15,'G5','8n'],[0.3,'C6','8n'],[0.45,'E6','4n'],[0.45,'C6','4n'],[0.45,'G5','4n'],[0.8,'D6','8n'],[0.95,'E6','4n'],[0.95,'C6','4n'],[0.95,'G5','4n']]; seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt)); setTimeout(() => { try { v.dispose(); } catch (e) {} }, 1800); },
    victory: async () => { if (!enabled) return; await ensure(); if (!Tone) return; stopOthers(null); currentKey = null; const v = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.4 }, volume: -19 }).connect(reverb); const vb = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.02, decay: 0.2, sustain: 0.4, release: 0.3 }, volume: -19 }).connect(seBus); const t = Tone.now(); const seq = [[0,'C5','8n'],[0,'E5','8n'],[0,'G5','8n'],[0.18,'C5','8n'],[0.18,'E5','8n'],[0.18,'G5','8n'],[0.36,'C5','8n'],[0.36,'E5','8n'],[0.36,'G5','8n'],[0.54,'G5','4n'],[0.54,'C6','4n'],[0.54,'E6','4n'],[0.9,'F5','8n'],[0.9,'A5','8n'],[1.08,'G5','8n'],[1.08,'B5','8n'],[1.26,'C6','2n'],[1.26,'E6','2n'],[1.26,'G6','2n']]; seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt)); [[0,'C3'],[0.54,'C3'],[0.9,'F2'],[1.08,'G2'],[1.26,'C3']].forEach(([tt, n]) => vb.triggerAttackRelease(n, '4n', t + tt)); setTimeout(() => { try { v.dispose(); vb.dispose(); } catch (e) {} }, 2600); },
    levelUp: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const v = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.15, sustain: 0.2, release: 0.3 }, volume: -12 }).connect(reverb); const seq = [[0,'C5','16n'],[0.08,'E5','16n'],[0.16,'G5','16n'],[0.24,'C6','4n']]; seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt)); const sp = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.3, sustain: 0.1, release: 0.4 }, volume: -16 }).connect(reverb); sp.triggerAttackRelease('C6', '2n', t + 0.24); setTimeout(() => { try { v.dispose(); sp.dispose(); } catch (e) {} }, 1200); },
    // ランクが上がったときのファンファーレ(2026-10-29 社長「毎回ファンファーレを鳴らす」)。曲は止めない(victory のように stopOthers をしない)。
    // rankFanfare … ふつうのランクアップ(短い)/ rankFanfareGrand … 帯が変わるとき(10・20・30・50。長く豪華)
    rankFanfare: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const v = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' }, envelope: { attack: 0.01, decay: 0.15, sustain: 0.35, release: 0.35 }, volume: -18 }).connect(reverb); [[0,'G4','16n'],[0.1,'C5','16n'],[0.2,'E5','16n']].forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt)); v.triggerAttackRelease(['C5','E5','G5','C6'], '4n', t + 0.32); setTimeout(() => { try { v.dispose(); } catch (e) {} }, 1600); },
    rankFanfareGrand: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const v = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.6 }, volume: -18 }).connect(reverb); [[0,'C5','16n'],[0.09,'C5','16n'],[0.18,'C5','16n'],[0.3,'G4','8n'],[0.48,'A4','8n'],[0.66,'B4','8n']].forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt)); v.triggerAttackRelease(['C5','E5','G5','C6'], '2n', t + 0.84); const bell = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 0.4, sustain: 0.1, release: 0.8 }, volume: -14 }).connect(reverb); [[0.84,'C7'],[0.96,'G6'],[1.08,'E7']].forEach(([tt, n]) => bell.triggerAttackRelease(n, '8n', t + tt)); setTimeout(() => { try { v.dispose(); bell.dispose(); } catch (e) {} }, 3000); },
    // モンヒロサクセスの友情タッグのカットイン(2026-11-14 社長「友情タッグのときは、特別な演出や効果音を入れて」)。約1.2秒:
    // シュッと横切る風 → 2つの声が重なって上がる和音 → きらめくベルの「キラーン」
    // 2026-11-18 社長「友情タッグはSEも激しく」で、ベルの瞬間に低音の衝撃と砕ける音を重ね、ベルをもう1打(少し高く・小さく)足した
    friendTag: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now();
      const sw = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.04, decay: 0.22, sustain: 0 }, volume: -16 }).connect(seBus); sw.triggerAttackRelease('8n', t);
      const duo = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.12, sustain: 0.2, release: 0.2 }, volume: -13 }).connect(reverb);
      [[0.12, ['C5', 'E5']], [0.24, ['E5', 'G5']], [0.36, ['G5', 'C6']]].forEach(([tt, ns]) => duo.triggerAttackRelease(ns, '16n', t + tt));
      const riser = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.09, decay: 0.08, sustain: 0 }, volume: -19 }).connect(seBus); riser.triggerAttackRelease('16n', t + 0.38);
      const bell = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.3 }, volume: -11 }).connect(reverb);
      bell.triggerAttackRelease(['C6', 'E6', 'G6', 'C7'], '4n', t + 0.5);
      const boom = new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 6, envelope: { attack: 0.001, decay: 0.32, sustain: 0 }, volume: -7 }).connect(seBus); boom.triggerAttackRelease('C2', '8n', t + 0.5);
      const crash = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.26, sustain: 0 }, volume: -15 }).connect(reverb); crash.triggerAttackRelease('8n', t + 0.5);
      const bell2 = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.45, sustain: 0, release: 0.25 }, volume: -14 }).connect(reverb);
      bell2.triggerAttackRelease(['E6', 'G6', 'C7', 'E7'], '8n', t + 0.68);
      setTimeout(() => { try { sw.dispose(); duo.dispose(); riser.dispose(); bell.dispose(); boom.dispose(); crash.dispose(); bell2.dispose(); } catch (e) {} }, 2200); },
    // 合体演出用: 上昇アルペジオ→(両者が重なるタイミングで)ベルの一撃+きらめき和音の「ピカーン」
    fusion: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const v = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.25, release: 0.5 }, volume: -10 }).connect(reverb); const seq = [[0,'C5','8n'],[0.12,'E5','8n'],[0.24,'G5','8n'],[0.36,'C6','8n'],[0.48,'E6','4n']]; seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt)); const bt = t + 0.6; const bell = new Tone.MetalSynth({ frequency: 800, envelope: { attack: 0.001, decay: 0.6, release: 0.3 }, harmonicity: 8, modulationIndex: 20, resonance: 5000, octaves: 1.5, volume: -14 }).connect(reverb); bell.triggerAttackRelease('16n', bt); const sparkle = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 0.4, sustain: 0.1, release: 0.5 }, volume: -12 }).connect(reverb); ['C6','E6','G6','C7'].forEach((n, i) => sparkle.triggerAttackRelease(n, '8n', bt + i * 0.03)); setTimeout(() => { try { v.dispose(); bell.dispose(); sparkle.dispose(); } catch (e) {} }, 2200); },
    // ===== 事件簿(ミステリーノベル)の効果音(2026-11-28 社長「ところどころのSEをもっと雰囲気出して」・台帳 r1126-093 追記2) =====
    //   どれも小さく、低く暗い音。その場で合成する(音源ファイルなし・権利の心配なし)。効果音の音量(seBus)を通る
    //   nvTick … 小さく短い金属の「カチッ」(鍵がかかる音などの1回の効果音・効果音の口)。選択肢を待つ間の柱時計は nvClockTick(時計の口)
    nvTick: async (high) => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MetalSynth({ frequency: high ? 640 : 470, envelope: { attack: 0.001, decay: 0.035, release: 0.02 }, harmonicity: 3.1, modulationIndex: 10, resonance: high ? 3800 : 3000, octaves: 0.8, volume: -12 }).connect(seBus); s.triggerAttackRelease('64n', t); const k = new Tone.MembraneSynth({ pitchDecay: 0.008, octaves: 2, envelope: { attack: 0.001, decay: 0.05, sustain: 0 }, volume: -20 }).connect(seBus); k.triggerAttackRelease(high ? 'C4' : 'G3', '64n', t); setTimeout(() => { try { s.dispose(); k.dispose(); } catch (e) {} }, 300); },
    //   nvClockTick … 選択肢を待つ間のチク・タク(nvTick と同じ音で、事件簿の「時計の音」の音量の口を通る・r1126-116)
    nvClockTick: async (high) => { if (!enabled) return; await ensure(); if (!Tone) return; const bus = nvBusOf('clock') || seBus; const t = Tone.now(); const s = new Tone.MetalSynth({ frequency: high ? 640 : 470, envelope: { attack: 0.001, decay: 0.035, release: 0.02 }, harmonicity: 3.1, modulationIndex: 10, resonance: high ? 3800 : 3000, octaves: 0.8, volume: -12 }).connect(bus); s.triggerAttackRelease('64n', t); const k = new Tone.MembraneSynth({ pitchDecay: 0.008, octaves: 2, envelope: { attack: 0.001, decay: 0.05, sustain: 0 }, volume: -20 }).connect(bus); k.triggerAttackRelease(high ? 'C4' : 'G3', '64n', t); setTimeout(() => { try { s.dispose(); k.dispose(); } catch (e) {} }, 300); },
    //   nvCreak … 扉・床のきしみ「ギィ」(低いのこぎり波が、ゆっくり下がる)
    nvCreak: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const f = new Tone.Filter(1800, 'lowpass').connect(seBus); const s = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.08, decay: 0.7, sustain: 0, release: 0.2 }, volume: -8 }).connect(f); s.triggerAttackRelease('D4', '4n', t); try { s.frequency.rampTo('G3', 0.7, t); } catch (e) {} setTimeout(() => { try { s.dispose(); f.dispose(); } catch (e) {} }, 1400); },
    //   nvThud … 重い物の落ちる・ぶつかる「ゴッ」(遠くのこもった低音。enemyAttack より小さく遠い)
    nvThud: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 4, envelope: { attack: 0.002, decay: 0.35, sustain: 0 }, volume: -6 }).connect(seBus); s.triggerAttackRelease('E2', '8n', t); const n = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.002, decay: 0.15, sustain: 0 }, volume: -8 }).connect(seBus); n.triggerAttackRelease('16n', t); setTimeout(() => { try { s.dispose(); n.dispose(); } catch (e) {} }, 800); },
    //   nvWind … 吹雪の風「ゴォォ……」(こもった雑音がふくらんで消える・2.5秒)
    nvWind: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const f = new Tone.Filter({ frequency: 700, type: 'bandpass', Q: 0.7 }).connect(seBus); const n = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.9, decay: 0.4, sustain: 0.6, release: 1.2 }, volume: 0 }).connect(f); n.triggerAttackRelease(1.2, t); try { f.frequency.rampTo(1500, 0.9, t); f.frequency.rampTo(600, 1.4, t + 0.9); } catch (e) {} setTimeout(() => { try { n.dispose(); f.dispose(); } catch (e) {} }, 3200); },
    //   nvFire … 暖炉の薪がはぜる「パチ……パチ」(小さな粒がまばらに)
    nvFire: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const f = new Tone.Filter(1800, 'bandpass').connect(seBus); const n = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.025, sustain: 0 }, volume: -8 }).connect(f); [0, 0.21, 0.37, 0.8, 1.05, 1.5].forEach((d) => n.triggerAttackRelease('64n', t + d)); setTimeout(() => { try { n.dispose(); f.dispose(); } catch (e) {} }, 2100); },
    //   nvRustle … 紙・封・布のこすれる「カサ」
    nvRustle: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const f = new Tone.Filter(2600, 'highpass').connect(nvTrim('nvRustle', seBus)); const n = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.01, decay: 0.12, sustain: 0 }, volume: -14 }).connect(f); n.triggerAttackRelease('16n', t); n.triggerAttackRelease('32n', t + 0.14); setTimeout(() => { try { n.dispose(); f.dispose(); } catch (e) {} }, 600); },
    //   nvGlass … 窓ガラス・物の割れる「カシャ」(低めの金属の響き)
    nvGlass: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MetalSynth({ frequency: 260, envelope: { attack: 0.001, decay: 0.32, release: 0.1 }, harmonicity: 7.1, modulationIndex: 20, resonance: 3200, octaves: 1, volume: -12 }).connect(nvTrim('nvGlass', reverb)); s.triggerAttackRelease('16n', t); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 900); },
    //   nvDread … 不穏な一音(低い2音の半音のぶつかりが、ゆっくり消える)。声・悲鳴・倒れた人が見つかった所
    nvDread: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const v = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.35, decay: 0.6, sustain: 0.4, release: 1.6 }, volume: -10 }).connect(nvTrim('nvDread', reverb)); v.triggerAttackRelease(['C3', 'C#3', 'G3'], 1.1, t); setTimeout(() => { try { v.dispose(); } catch (e) {} }, 3600); },
    //   nvMusicBox … オルゴールの子守歌(高い音を、小さく、ゆっくり下がる短調の4音)
    nvMusicBox: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.002, decay: 0.9, sustain: 0, release: 0.6 }, volume: -14 }).connect(reverb); [[0, 'E5'], [0.42, 'D5'], [0.84, 'C5'], [1.4, 'A4']].forEach(([d, n]) => s.triggerAttackRelease(n, '4n', t + d)); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 3200); },
    //   r1126-093 追記3: 足音(nvStep)・駆ける足音(nvRun)・殴られる(nvHit)・倒れる(nvFall)・悲鳴の手前の息(nvGasp)・扉(nvDoor)・吹き込む風(nvGust)
    nvStep: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 2, envelope: { attack: 0.002, decay: 0.09, sustain: 0 }, volume: -6 }).connect(seBus); const sf = new Tone.Filter({ frequency: 1500, type: 'bandpass', Q: 1.2 }).connect(seBus); const sc = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.002, decay: 0.05, sustain: 0 }, volume: -4 }).connect(sf); [0, 0.55, 1.1].forEach((d, i) => { s.triggerAttackRelease(i % 2 ? 'A2' : 'G2', '32n', t + d); sc.triggerAttackRelease('64n', t + d); }); setTimeout(() => { try { s.dispose(); sc.dispose(); sf.dispose(); } catch (e) {} }, 1700); },
    nvRun: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 2, envelope: { attack: 0.002, decay: 0.07, sustain: 0 }, volume: -6 }).connect(seBus); const sf = new Tone.Filter({ frequency: 1500, type: 'bandpass', Q: 1.2 }).connect(seBus); const sc = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.002, decay: 0.05, sustain: 0 }, volume: -4 }).connect(sf); [0, 0.2, 0.4, 0.6, 0.8, 1.0].forEach((d, i) => { s.triggerAttackRelease(i % 2 ? 'A2' : 'G2', '32n', t + d); sc.triggerAttackRelease('64n', t + d); }); setTimeout(() => { try { s.dispose(); sc.dispose(); sf.dispose(); } catch (e) {} }, 1500); },
    nvHit: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MembraneSynth({ pitchDecay: 0.015, octaves: 3, envelope: { attack: 0.001, decay: 0.16, sustain: 0 }, volume: -2 }).connect(seBus); s.triggerAttackRelease('C3', '16n', t); const n = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.001, decay: 0.08, sustain: 0 }, volume: 2 }).connect(seBus); n.triggerAttackRelease('64n', t); setTimeout(() => { try { s.dispose(); n.dispose(); } catch (e) {} }, 600); },
    nvFall: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const s = new Tone.MembraneSynth({ pitchDecay: 0.06, octaves: 4, envelope: { attack: 0.003, decay: 0.5, sustain: 0 }, volume: -4 }).connect(seBus); s.triggerAttackRelease('D2', '4n', t); s.triggerAttackRelease('C2', '8n', t + 0.18); const n = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.01, decay: 0.4, sustain: 0 }, volume: -2 }).connect(seBus); n.triggerAttackRelease('8n', t + 0.05); setTimeout(() => { try { s.dispose(); n.dispose(); } catch (e) {} }, 1200); },
    nvGasp: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const f = new Tone.Filter(1400, 'bandpass').connect(nvTrim('nvGasp', seBus)); const n = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.12, decay: 0.18, sustain: 0, release: 0.08 }, volume: 4 }).connect(f); n.triggerAttackRelease(0.16, t); try { f.frequency.rampTo(2200, 0.25, t); } catch (e) {} setTimeout(() => { try { n.dispose(); f.dispose(); } catch (e) {} }, 800); },
    nvDoor: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const m = new Tone.MetalSynth({ frequency: 180, envelope: { attack: 0.001, decay: 0.05, release: 0.02 }, harmonicity: 3.1, modulationIndex: 8, resonance: 2500, octaves: 0.5, volume: -14 }).connect(seBus); m.triggerAttackRelease('64n', t); const f = new Tone.Filter(1800, 'lowpass').connect(seBus); const s = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.05, decay: 0.45, sustain: 0, release: 0.15 }, volume: -10 }).connect(f); s.triggerAttackRelease('A3', '8n', t + 0.08); try { s.frequency.rampTo('E3', 0.45, t + 0.08); } catch (e) {} setTimeout(() => { try { m.dispose(); s.dispose(); f.dispose(); } catch (e) {} }, 1200); },
    nvGust: async () => { if (!enabled) return; await ensure(); if (!Tone) return; const t = Tone.now(); const f = new Tone.Filter({ frequency: 800, type: 'bandpass', Q: 0.7 }).connect(seBus); const n = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.25, decay: 0.5, sustain: 0.2, release: 0.6 }, volume: 2 }).connect(f); n.triggerAttackRelease(0.6, t); try { f.frequency.rampTo(2000, 0.3, t); f.frequency.rampTo(700, 0.9, t + 0.3); } catch (e) {} setTimeout(() => { try { n.dispose(); f.dispose(); } catch (e) {} }, 2000); },
  };
  // ===== 事件簿の環境音(ずっと小さく鳴る・r1126-093 追記3「BGM は静かか音無しにして SE で表現」) =====
  //   kind: 'wind'(外の風)/ 'blizzard'(吹雪)/ 'fire'(暖炉)/ 'clock'(柱時計のチク・タク)/ 'room'(部屋のかすかなすきま風)/ 'none'
  //     重ねた物(r1126-115 追記11②): 'hall'(柱時計+小さな暖炉)/ 'hallNight'(柱時計+壁越しの吹雪)/ 'hearth'(暖炉+小さな柱時計)/ 'stormIn'(壁越しの吹雪)/
  //     'roomNight'(すきま風+壁越しの吹雪+床のきしみ)/ 'attic'(屋根の風+梁のきしみ)/ 'passage'(壁の中の唸り+水滴)/ 'kitchen'(すきま風+水滴)/ 'snowCalm'(静かな雪原の風)
//     'corridor' / 'corridorNight'(廊下・階段: すきま風+床鳴り。夜は壁越しの吹雪と屋根のきしみも・2026-11-29)
  //   替えるときは前の音を 1.2 秒で小さくしてから捨て、新しい音を 1.5 秒で大きくする(つなぎ目なく替わる)。効果音の音量(seBus)を通る。
  //   同じ kind なら何もしない。続けて呼ばれても、いちばんあとの kind だけが鳴る(待っている間に替わった物は作らない)
  let nvAmb = { kind: 'none', stop: null };
  let nvAmbWant = 'none'; // 頼まれている環境音(音がまだ使えず鳴らせなかった物も覚えておき、nvAmbientResume で鳴らし直す)
  // 場所の音の録音(ほどくと1本 20〜35MB)を、場所が変わったら・事件簿を閉じたら手放す(r1210-002 追記5・事件簿を読み進めると描画のメモリがたまって落ちていた)。
  //   はじめは Android だけだったが、iPhone でも一度鳴らした場所の音を全部持ち続け、20分で 176MB 残っていた(crash-routes-2026-12-13/jiken.md)ので全端末で手放す
  const dropNvAmbRecs = (old) => {
    if (!old || !Array.isArray(old.recSrcs)) return;
    const keep = (nvAmb && nvAmb.recSrcs) || [];
    old.recSrcs.forEach((src) => { if (!keep.includes(src) && !loadingBuffers.has(src)) buffers.delete(src); });
  };
  const nvAmbient = async (kindIn) => {
    const kind = kindIn || 'none';
    nvAmbWant = kind;
    if (kind === nvAmb.kind) return;
    const prev = nvAmb; const me = { kind, stop: null }; nvAmb = me;
    if (prev.stop) { try { prev.stop(); } catch (e) {} }
    if (kind === 'none') return;
    if (!enabled) { nvAmb = { kind: 'none', stop: null }; return; } // 音がまだ使えない: 鳴らせなかったので「鳴っていない」に戻す(あとで鳴らし直せるように)
    await ensure();
    if (nvAmb !== me) return;
    if (!Tone || !enabled) { nvAmb = { kind: 'none', stop: null }; return; }
    const nodes = []; const timers = [];
    try {
      const g = new Tone.Gain(0).connect(nvBusOf('amb') || seBus); nodes.push(g);
      // 場所ごとの基準の大きさ(dB)。環境音は背景なので効果音より小さく(-20dB より下)。大きすぎた吹雪・部屋・台所・風などを下げた(2026-11-29 社長「音量が1でもでかすぎる」)
      //   r1205-055 ステップ2: 層を録音へ替え、素材の側で大きさをそろえたので、場所ごとの上げ下げは要らなくなった(合成のときの値は git の履歴)
      //   corridor だけ +5dB(2026-12-09: すきま風を半分にしているので、床鳴りが窓に入らない回は下限 -42dB を割っていた。
      //   +3dB でも7回中1回 -42.7dB で割ったため、窓口の判断でさらに +2dB)
      const NV_AMB_TRIM_DB = { corridor: 5 };
      const gTop = Math.pow(10, (NV_AMB_TRIM_DB[kind] || 0) / 20);
      // 2026-11-28 r1126-093 追記4: 前の作りは -74〜-89dB と小さく、音の大半がスマホのスピーカーで出ない 300Hz より下だった(社長「無音になってる？」)。
      //   大きさを上げ、帯域を 400〜2000Hz 寄り(スピーカーで聞こえる高さ)へ移した。目安: 効果音の音量が初期値のとき、ボタンの音と同じくらいに聞こえる
      // 2026-11-29 r1126-115 追記11②(社長「無音場面を環境音でそれっぽくする場所も増やして。展開に水を刺さない違和感ない感じで」):
      //   1つの場所に1つの音だった物を、層を重ねる形にした。kind → 層の並び(名前の後ろの '-' はその層を半分の大きさで)。
      //   きしみ・水滴は 7〜20 秒・2.5〜8 秒にばらけて1回ずつ鳴る(台詞の邪魔をしないよう小さく・まれに)
      // 2026-11-29 社長「BGMを多く使いすぎてる。もっと環境音やSEで演出を」: 曲を「ここぞ」だけにした分、場所の音を厚くした。
      //   gale = 予告編の風(docs/progress/xmas-trailer/make/build9.sh: ピンクの雑音を 80〜500Hz に絞る)を、ゆっくり強まったり弱まったりさせた低い風の胴
      //   avalanche = 遠くの雪崩(45〜110 秒にまれに1回・低く長い地鳴り)/ roof = 屋根のきしみ(低く長い「ギ……」)/ floor = 廊下の床鳴り(短い「ギッ」が1〜2回)
      const NV_AMB_LAYERS = {
        // 2026-12-05 台帳 r1205-055 ステップ2(社長「A」= 全場面へ): 合成の雑音でずっと鳴らしていた層を、CC0 の録音を輪にした層(rec:)へ替えた。
        //   ずっと鳴る層は2つまで(曲・1回の効果音と合わせて同時に3つまでに収める)。ときどき1回鳴るきしみ・床鳴り・雪崩(合成)はそのまま残す。
        //   素材の作り方は tools/battle/xmas-novel-sound-make.js(録音はどれも -27〜-37 LUFS。効果音の録音より小さい)
        wind: ['rec:wind', 'avalanche-'], blizzard: ['rec:blizzard', 'rec:hollow-'], room: ['rec:draft'], fire: ['rec:fire'], clock: ['clock'],
        // r1129(社長「ずっと時計のカチカチ音なってるのが気になる。ストーリー上ひつようなとこだけにしたほうがいい」): 館の中の環境音からは時計の層を外し、
        //   時計に意味がある所だけ '…Clock' の物を使う(どこで使うかは 79-screen-xmas-novel.jsx の xmasNovelClockAt)
        hall: ['rec:fire'], hallNight: ['rec:wallWind', 'roof-'], hearth: ['rec:fire'], stormIn: ['rec:wallWind'],
        hallClock: ['clock', 'rec:fire-'], hallNightClock: ['clock', 'rec:wallWind'], hearthClock: ['rec:fire', 'clock-'],
        roomNight: ['rec:wallWind', 'creak'], attic: ['rec:hollow', 'creak'], passage: ['rec:dungeon', 'rec:drip'], kitchen: ['rec:draft-', 'rec:boil'], snowCalm: ['rec:windSoft', 'avalanche-'],
        corridor: ['rec:draft-', 'floor'], corridorNight: ['rec:wallWind', 'floor'],
        // ステップ1(3場面の試し)で使った名前。今は hall・snowCalm と同じ中身
        hallWarm: ['rec:fire'], hallWarmClock: ['clock', 'rec:fire-'], snowMorning: ['rec:windSoft'],
        bq0Out: ['rec:windSoft'], bq0Room: ['rec:draft'], // 部屋は館の room と同じすきま風(小さい層 draft- だと環境音の幅 -42dB を下回った・12/19)
      };
      //  録音の環境音(輪にした mp3)
      const NV_AMB_REC = {
        fire: 'audio/nv-amb-fire.mp3', windSoft: 'audio/nv-amb-wind-soft.mp3', wind: 'audio/nv-amb-wind.mp3', blizzard: 'audio/nv-amb-blizzard.mp3',
        wallWind: 'audio/nv-amb-wall-wind.mp3', draft: 'audio/nv-amb-draft.mp3', hollow: 'audio/nv-amb-hollow.mp3', dungeon: 'audio/nv-amb-dungeon.mp3',
        drip: 'audio/nv-amb-drip.mp3', boil: 'audio/nv-amb-boil.mp3',
      };
      const layers = NV_AMB_LAYERS[kind] || [];
      // 柱時計のチク・タク(clock の層)だけは「時計の音」の口へ通す(2026-11-29 社長「ここの、ちっちっちっていってる音の音量が変わらない」:
      //   表紙の柱時計が環境音の口を通っていて、事件簿の音量の「時計」を動かしても変わらなかった)。入り・抜けの大きさの動きは g と同じ
      let gc = null;
      const clockGain = () => { if (!gc) { gc = new Tone.Gain(0).connect(nvBusOf('clock') || seBus); nodes.push(gc); } return gc; };
      const layerOut = (name) => { const lg = new Tone.Gain(/-$/.test(name) ? 0.5 : 1).connect(name.replace(/-$/, '') === 'clock' ? clockGain() : g); nodes.push(lg); return lg; };
      const every = (fn, lo, hi) => { const go = () => { if (nvAmb !== me) return; if (enabled) { try { fn(); } catch (e) {} } timers.push(setTimeout(go, lo + Math.random() * (hi - lo))); }; timers.push(setTimeout(go, lo * 0.5 + Math.random() * lo)); };
      layers.forEach((nameIn) => {
        const name = nameIn.replace(/-$/, ''); const out = layerOut(nameIn);
        if (/^rec:/.test(name)) {
          // 録音の層: 読めたら、輪にして途中のどこかから鳴らす(毎回同じ所から始まらないように)。読めなければ黙る
          const src = NV_AMB_REC[name.slice(4)];
          if (src) loadBuffer(src).then((buf) => {
            // 読んでいる間に場所が変わった(閉じた)ときは、いまの場所で使わない録音ならここで手放す(手放す時に読み込み中だと残っていた)
            if (nvAmb !== me) { if (!((nvAmb && nvAmb.recSrcs) || []).includes(src) && !loadingBuffers.has(src)) buffers.delete(src); return; }
            if (!buf || !enabled) return;
            const p = new Tone.Player(buf); p.loop = true; p.connect(out); nodes.push(p);
            p.start(undefined, Math.random() * Math.max(0, (buf.duration || 0) - 1));
          }).catch(() => {});
          return;
        }
        if (name === 'wind' || name === 'blizzard' || name === 'room') {
          const n = new Tone.Noise(name === 'room' ? 'brown' : 'pink'); n.volume.value = name === 'blizzard' ? 4 : name === 'wind' ? 1 : 2;
          const f = new Tone.Filter({ frequency: name === 'blizzard' ? 900 : name === 'wind' ? 650 : 450, type: 'bandpass', Q: 0.7 });
          const lfo = new Tone.LFO(name === 'blizzard' ? 0.21 : name === 'wind' ? 0.09 : 0.05, name === 'blizzard' ? 450 : name === 'wind' ? 380 : 320, name === 'blizzard' ? 2000 : name === 'wind' ? 1300 : 650);
          n.connect(f); f.connect(out); lfo.connect(f.frequency); n.start(); lfo.start(); nodes.push(n, f, lfo);
        }
        if (name === 'storm') {
          // 壁の向こうの吹雪: こもった低めの風が、ゆっくり強まったり弱まったりする(窓の外で唸る)
          const n = new Tone.Noise('brown'); n.volume.value = -1;
          const f = new Tone.Filter({ frequency: 560, type: 'bandpass', Q: 1.1 });
          const gust = new Tone.Gain(0.6); const lfoF = new Tone.LFO(0.13, 380, 820); const lfoG = new Tone.LFO(0.07, 0.25, 1);
          n.connect(f); f.connect(gust); gust.connect(out); lfoF.connect(f.frequency); lfoG.connect(gust.gain); n.start(); lfoF.start(); lfoG.start(); nodes.push(n, f, gust, lfoF, lfoG);
        }
        if (name === 'hollow') {
          // 壁の中・隠し通路: 狭い所にこもる低い空気の唸り
          const n = new Tone.Noise('brown'); n.volume.value = 0;
          const f = new Tone.Filter({ frequency: 420, type: 'bandpass', Q: 2.4 }); const lfo = new Tone.LFO(0.04, 340, 560);
          n.connect(f); f.connect(out); lfo.connect(f.frequency); n.start(); lfo.start(); nodes.push(n, f, lfo);
        }
        if (name === 'fire') {
          const n = new Tone.Noise('brown'); n.volume.value = -2; const f = new Tone.Filter({ frequency: 420, type: 'bandpass', Q: 0.8 }); n.connect(f); f.connect(out); n.start(); nodes.push(n, f);
          const bp = new Tone.Filter(2400, 'bandpass').connect(out); const c = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.025, sustain: 0 }, volume: -6 }).connect(bp); nodes.push(bp, c);
          const pop = () => { if (nvAmb !== me) return; if (enabled) { try { c.triggerAttackRelease('64n'); } catch (e) {} } timers.push(setTimeout(pop, 140 + Math.random() * 620)); };
          timers.push(setTimeout(pop, 300));
        }
        if (name === 'creak') {
          // 古い木の床・梁のきしみ「ギ……ィ」: のこぎり波を細い帯に通し、音の高さを少し下げながら伸ばす
          const f = new Tone.Filter({ frequency: 1150, type: 'bandpass', Q: 6 }).connect(out);
          const sy = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.04, decay: 0.3, sustain: 0.25, release: 0.25 }, volume: -1 }).connect(f); nodes.push(f, sy);
          // r1130(社長「一番最初に気づいたのは、黒羽が寝てていびきがどうたら言うシーン」): 前は 150〜210Hz(人の声の高さ)ののこぎり波が
          //   ふくらんで下がる「グゥ……」で、夜の部屋(黒羽の部屋)・屋根裏で 7〜20 秒おきに鳴り、寝ている人のいびきに聞こえた。
          //   声より低い 36〜52Hz の引っかかり(木がこすれて「ギ、ギギ……ィ」)にし、速さを細かくゆらす。鳴る間も 12〜32 秒へ広げ、ばらす
          every(() => {
            const t = Tone.now(); const hz = 36 + Math.random() * 16; const len = 0.6 + Math.random() * 0.4;
            sy.triggerAttackRelease(hz, len, t); sy.frequency.setValueAtTime(hz, t);
            for (let k = 1; k <= 6; k += 1) sy.frequency.linearRampToValueAtTime(hz * (1 - 0.25 * k / 6) * (0.8 + Math.random() * 0.4), t + len * k / 6);
            f.frequency.setValueAtTime(1100 + Math.random() * 500, t);
          }, 12000, 32000);
        }
        if (name === 'drip') {
          // 水滴「ぴちょん」: 高い音がすっと下がる短い音を、狭い所の響き(短いこだま)に通す
          const dl = new Tone.FeedbackDelay({ delayTime: 0.11, feedback: 0.32, wet: 0.35 }).connect(out);
          const d = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 1.6, envelope: { attack: 0.001, decay: 0.09, sustain: 0 }, volume: -14 }).connect(dl); nodes.push(dl, d);
          every(() => { d.triggerAttackRelease(['E6', 'D6', 'F#6'][Math.floor(Math.random() * 3)], '64n'); }, 2500, 8000);
        }
        if (name === 'gale') {
          // 予告編と同じ作りの風: ピンクの雑音 → 80Hz より下と 500Hz より上を落とす。12〜20 秒くらいでうねる
          const n = new Tone.Noise('pink'); n.volume.value = -6;
          const hp = new Tone.Filter({ frequency: 80, type: 'highpass' }); const lp = new Tone.Filter({ frequency: 500, type: 'lowpass' });
          const sw = new Tone.Gain(0.7); const lfo = new Tone.LFO(0.06, 0.35, 1);
          n.connect(hp); hp.connect(lp); lp.connect(sw); sw.connect(out); lfo.connect(sw.gain); n.start(); lfo.start(); nodes.push(n, hp, lp, sw, lfo);
        }
        if (name === 'avalanche') {
          // 遠くの雪崩: 茶色の雑音を低く絞り、1.5 秒かけて立ち上がり 5 秒かけて消える地鳴り。台詞の邪魔をしないよう、ごくまれに
          const lp = new Tone.Filter({ frequency: 420, type: 'lowpass', Q: 0.5 }).connect(out);
          const ns = new Tone.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 1.5, decay: 5, sustain: 0, release: 1 }, volume: -2 }).connect(lp); nodes.push(lp, ns);
          every(() => { ns.triggerAttackRelease(4); }, 45000, 110000);
        }
        if (name === 'roof' || name === 'floor') {
          // roof = 屋根のきしみ(低い音がゆっくり下がる長い「ギ……」)/ floor = 廊下の床鳴り(短い「ギッ」・ときどき2回=誰かが歩いたような)
          const roof = name === 'roof';
          const f = new Tone.Filter({ frequency: roof ? 1100 : 1400, type: 'bandpass', Q: roof ? 6 : 5 }).connect(out);
          const sy = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: roof ? { attack: 0.06, decay: 0.4, sustain: 0.25, release: 0.3 } : { attack: 0.01, decay: 0.12, sustain: 0.1, release: 0.08 }, volume: roof ? -5 : 8 }).connect(f); nodes.push(f, sy);
          // r1130(社長「いびきみたいな音がいつまでもちょこちょこ鳴ってるとこがある」): 屋根のきしみが、人の声の高さ(85〜115Hz)ののこぎり波で、
          //   ゆっくりふくらんで下がる「グゥ……」= いびきに聞こえていた。声より低い 34〜48Hz の引っかかり(木がこすれる「ギ、ギギ……」)にし、
          //   速さを細かくゆらして、入りを速く・短く。帯は高め(1100Hz)の細い帯へ(下の roof 用の f・sy)
          const one = (t) => {
            //   floor(廊下の床鳴り)も r1130 に、200〜270Hz(声の高さ)の短い「グッ」= 寝ている場面(2階の廊下の夜・黒羽が寝ている所)でいびきに聞こえた →
            //   44〜60Hz の短い引っかかり「ギッ」(声に聞こえない)
            const hz = roof ? 34 + Math.random() * 14 : 44 + Math.random() * 16; const len = roof ? 0.8 + Math.random() * 0.5 : 0.16 + Math.random() * 0.1;
            sy.triggerAttackRelease(hz, len, t); sy.frequency.setValueAtTime(hz, t);
            if (roof) { for (let k = 1; k <= 6; k += 1) sy.frequency.linearRampToValueAtTime(hz * (1 - 0.3 * k / 6) * (0.8 + Math.random() * 0.4), t + len * k / 6); }
            else { sy.frequency.linearRampToValueAtTime(hz * (0.8 + Math.random() * 0.4), t + len * 0.5); sy.frequency.linearRampToValueAtTime(hz * 0.85, t + len); }
          };
          every(() => { const t = Tone.now(); one(t); if (!roof && Math.random() < 0.4) one(t + 0.55 + Math.random() * 0.25); }, roof ? 15000 : 12000, roof ? 35000 : 30000);
        }
        if (name === 'clock') {
          const m = new Tone.MetalSynth({ frequency: 600, envelope: { attack: 0.001, decay: 0.05, release: 0.03 }, harmonicity: 3.1, modulationIndex: 12, resonance: 3600, octaves: 0.8, volume: -12 }).connect(out);
          const k = new Tone.MembraneSynth({ pitchDecay: 0.008, octaves: 2, envelope: { attack: 0.001, decay: 0.05, sustain: 0 }, volume: -20 }).connect(out); nodes.push(m, k);
          let high = true;
          // r1129(社長「時計のかちかち音がやすっぽい」): 事件簿の振り子の録音(79-xmas-novel-se.jsx の xmasNovelClockPlay)を、この層の口へ流す。無い古い作りなら前の合成
          const rawOut = () => { try { return { ctx: Tone.getContext().rawContext, node: out.input }; } catch (e) { return null; } };
          // r1130: 選ぶのを待つ間の時計(79-xmas-novel-se.jsx の xmasNovelClockWaiting)が鳴っている間は打たない(拍子の違う2つの時計が重なっていた)
          const tick = () => { if (nvAmb !== me || !enabled) return; if (typeof xmasNovelClockWaiting !== 'undefined' && xmasNovelClockWaiting) return; const r = typeof xmasNovelClockPlay === 'function' ? rawOut() : null; if (r && r.node && xmasNovelClockPlay(r.ctx, r.node, !high, 0.8)) { high = !high; return; } try { m.frequency.value = high ? 640 : 470; m.triggerAttackRelease('64n'); k.triggerAttackRelease(high ? 'C4' : 'G3', '64n'); } catch (e) {} high = !high; };
          timers.push(setInterval(tick, 1000));
        }
      });
      [g, gc].forEach((x) => { if (x) { const top = x === g ? gTop : 1; try { x.gain.rampTo(top, 1.5); } catch (e) { x.gain.value = top; } } });
      me.clockOnClockBus = !!gc; // 検査が見る印(柱時計の層が「時計の音」の口を通っているか)
      // 録音の層の音。場所が変わったら手放す(dropNvAmbRecs)
      me.recSrcs = layers.map((n) => n.replace(/-$/, '')).filter((n) => /^rec:/.test(n)).map((n) => NV_AMB_REC[n.slice(4)]).filter(Boolean);
      me.stop = () => {
        timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
        const disposeNode = (x) => { try { if (x.stop) x.stop(); } catch (e) {} try { x.dispose(); } catch (e) {} };
        // 即座に消すのは第0章自身の音だけ。事件簿の環境音は今までどおり余韻を残す。
        if (kind === 'bq0Out' || kind === 'bq0Room') { nodes.forEach(disposeNode); dropNvAmbRecs(me); return; }
        [g, gc].forEach((x) => { if (x) { try { x.gain.rampTo(0, 1.2); } catch (e) { x.gain.value = 0; } } });
        setTimeout(() => { nodes.forEach(disposeNode); dropNvAmbRecs(me); }, 1400);
      };
    } catch (e) { nodes.forEach((x) => { try { x.dispose(); } catch (e2) {} }); if (nvAmb === me) nvAmb = { kind: 'none', stop: null }; }
  };
  const nvAmbientResume = () => { if (nvAmbWant !== 'none' && nvAmb.kind !== nvAmbWant) void nvAmbient(nvAmbWant); };
  // ボタンのタップ音(音は fgSe.tap と同じ。通る口だけが uiBus)。全体ミュート(enabled)には従う。裏のバトルの音を止める印は見ない
  const uiTap = async () => { if (!enabled || toolHold) return; await ensure(); if (!Tone || !uiBus) return; const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.02 }, volume: -16 }).connect(uiBus); s.triggerAttackRelease('C6', '64n', t); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 200); };
  const se = Object.fromEntries(Object.entries(fgSe).map(([name, play]) => [name, (...args) => (backgroundSeQuiet ? Promise.resolve() : play(...args))]));

  const setVideoHold = (on) => {
    videoHold = !!on;
    if (!masterOut || !audioCtx) return;
    try {
      const at = audioCtx.currentTime;
      masterOut.gain.cancelScheduledValues(at);
      masterOut.gain.setValueAtTime(masterOut.gain.value, at);
      masterOut.gain.linearRampToValueAtTime(videoHold ? 0 : 1, at + 0.25);
    } catch (e) { masterOut.gain.value = videoHold ? 0 : 1; }
  };
  const setToolHold = (on) => {
    const next = !!on;
    if (next === toolHold) return;
    toolHold = next;
    setVideoHold(next);
    try {
      const dest = Tone && Tone.Destination ? Tone.Destination : (Tone && Tone.getDestination ? Tone.getDestination() : null);
      if (dest) {
        if (next) { toolHoldPrevToneMute = !!dest.mute; dest.mute = true; }
        else { dest.mute = toolHoldPrevToneMute === true; toolHoldPrevToneMute = null; }
      }
    } catch (e) {}
  };
  const isToolHold = () => toolHold;
  // お話の締め(終わりの札)のあいだ、BGM も効果音もゆっくり小さくする(2026-11-03 社長「最後のページが終わるとあっけない」)。
  //   on で 2.5秒かけて 0 へ、off で 0.25秒で元へ。予告動画の setVideoHold と同じ出口(masterOut)を使う
  const setStoryEndFade = (on) => {
    if (!masterOut || !audioCtx) return;
    try {
      const at = audioCtx.currentTime;
      masterOut.gain.cancelScheduledValues(at);
      masterOut.gain.setValueAtTime(masterOut.gain.value, at);
      masterOut.gain.linearRampToValueAtTime(on || videoHold ? 0 : 1, at + (on ? 2.5 : 0.25));
    } catch (e) { masterOut.gain.value = on || videoHold ? 0 : 1; }
  };
  // お話の始まり(題字の幕開け)では、音を 0 から 2秒かけて上げる(2026-11-04)。終わりの札(setStoryEndFade)と対
  const setStoryOpenFade = () => {
    if (!masterOut || !audioCtx || videoHold) return;
    try {
      const at = audioCtx.currentTime;
      masterOut.gain.cancelScheduledValues(at);
      masterOut.gain.setValueAtTime(0, at);
      masterOut.gain.linearRampToValueAtTime(1, at + 2);
    } catch (e) { masterOut.gain.value = 1; }
  };
  // お知らせ・ヘルプの動画にかける音量(2026-11-14 社長「予告動画の音が設定の音量と関係なく鳴る」)。
  // 動画は曲と同じ扱いにして、BGM の音量のつまみに従う(曲線は効果音と同じ 3乗の _gainFromPct。上限 1)。音を切っている・BGM が 0 なら 0
  const videoGain = () => (enabled && bgmVolumePct > 0 ? _gainFromPct(bgmVolumePct) : 0);
  // novelVolume … 事件簿の音量の倍率をいま入れているか(検査が見る口。null = 事件簿の外 = 1倍)
  // novelOutLevels … 曲・効果音・環境音・時計の音の口に入れる大きさ(計算の値と、作ってある口の実際の値)と、ゲームの音量 100 のときの大きさ(検査が見る口。音は変えない)
  const nodeGain = (n) => { try { const g = n && n.gain; const v = g && (typeof g.value === 'number' ? g.value : null); return Number.isFinite(v) ? v : null; } catch (e) { return null; } };
  // nvMeter … 効果音・環境音・時計の口をいま流れている音の大きさ(RMS)。検査が素材ごとの大きさを測る口(初めて呼んだ口にだけ聞き耳を付ける。音は変えない)
  const nvMeters = {};
  const nvMeter = (k) => {
    try {
      if (!Tone) return null;
      const bus = k === 'se' ? seBus : (k === 'amb' || k === 'clock') ? nvBusOf(k) : null;
      if (!bus) return null;
      if (!nvMeters[k]) { nvMeters[k] = new Tone.Analyser('waveform', 2048); bus.connect(nvMeters[k]); }
      const v = nvMeters[k].getValue(); let e = 0; for (let i = 0; i < v.length; i += 1) e += v[i] * v[i];
      return Math.sqrt(e / v.length);
    } catch (e) { return null; }
  };
  const novelOutLevels = () => ({
    want: { bgm: nvBgmBase() * nvScale('bgm'), se: nvSeBase() * nvScale('se'), amb: nvSeBase() * nvScale('amb'), clock: nvSeBase() * nvScale('clock') },
    node: { bgm: nodeGain(bgmGain), se: nodeGain(seBus), amb: nodeGain(nvAmbBus), clock: nodeGain(nvClockBus) },
    game100: { bgm: _bgmGain(100), se: _gainFromPct(100) },
    gamePct: { bgm: bgmVolumePct, se: seVolumePct },
    enabled,
    ambient: { kind: nvAmb.kind, clockOnClockBus: !!nvAmb.clockOnClockBus },
  });
  return { nvAmbient, playBeatQuestPrologueVocal, nvSynthOut, setNovelVolume, novelOutLevels, nvMeter, novelVolume: () => (nvVol ? { ...nvVol } : null), currentBgmKey: () => currentKey, previewingKey: () => previewKey, audioUrl: audioUrlWithKey, isBackgroundSeQuiet, setVideoHold, setToolHold, isToolHold, videoGain, setStoryEndFade, setStoryOpenFade, playSeFile, fgPlaySeFile, preloadSE, playBGM, fadeToBGM, fadeOutBGM, stopBGM, setBgmOnce, startRhythmTrack, previewBGM, stopPreview, setEnabled, isEnabled, setSeVolume, setUiSeVolume, uiSeVolume, uiTap, setBgmVolume, unlock, resumeIfNeeded, setPageHidden, preloadBGM, prepareBGM, prepareSE, playJingle, ensurePlaying, isContextRunning, diagnose, heldAudioMB, playTestTone, repair, se, fgSe, setBackgroundSeQuiet };
})();
