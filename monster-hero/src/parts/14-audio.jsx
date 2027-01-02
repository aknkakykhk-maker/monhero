const Audio_ = (() => {
  let Tone = null, ready = false, loading = null, started = false;
  let reverb = null, seBus = null;
  let audioCtx = null, bgmGain = null, masterOut = null, analyser = null, analyserData = null;
  // 動画(お知らせの予告動画など)を再生しているあいだ、ゲームの音を出口(masterOut)で絞る(2026-11-02 社長「BGMを止めて公開」)。
  // 曲は止めずに音量だけ0にするので、再生を終える・一時停止する・枠を閉じると、いま鳴っている曲がそのまま戻る
  let videoHold = false;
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
  let bgmSource = null, bgmSourceKey = null, bgmSoundId = null /* 実際に鳴らしている曲(代わりの曲なら HOME の曲) */, bgmRequest = 0, previewSource = null, previewKey = null, previewRequest = 0;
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

  // 続けて鳴らす音(ファンファーレのベルなど)は、先にまとめて予約する。予約の途中で画面の処理が止まると(0.2秒からでも起きる)、時刻の過ぎた音が
  // 「いま」に集まり、1本の声の部品が「同じ時刻に2回は始められない」とエラーを出して、残りの音も後片付けも止まる(2026-12-23 カードの検査 card-battle)。
  // もう鳴らし始めた部品の、時刻の過ぎた次の音だけを飛ばす。1つ目の音と、時刻どおりの音は変えない。見張り: tools/audio/se-late-start-check.js
  const skipLateNotes = () => {
    const begun = new WeakSet();
    const guard = (proto, timeArg) => {
      const play = proto && proto.triggerAttackRelease;
      if (typeof play !== 'function' || play.skipsLate) return;
      proto.triggerAttackRelease = function (...args) {
        const at = args[timeArg], now = this.context.currentTime;
        if (typeof at === 'number') { if (at <= now && begun.has(this)) return this; begun.add(this); }
        return play.apply(this, args);
      };
      proto.triggerAttackRelease.skipsLate = true;
    };
    // Monophonic(Synth・MembraneSynth・MetalSynth ほかの元。(音, 長さ, 時刻))と NoiseSynth((長さ, 時刻))。和音の PolySynth は音ごとに別の声なので要らない
    guard(Object.getPrototypeOf(Tone.Synth.prototype), 2); guard(Tone.NoiseSynth.prototype, 1);
  };

  // 効果音の口をひとそろい作る。出口(Tone の音の世界)を作り直した時にも、同じ物を作る
  const buildToneBuses = () => {
    try { const toneCtx = Tone.getContext && Tone.getContext(); if (toneCtx && 'updateInterval' in toneCtx) toneCtx.updateInterval = 0.25; } catch (e) {}
    seBus = new Tone.Gain(nvSeBase() * nvScale('se')).toDestination();
    uiBus = new Tone.Gain(_gainFromPct(uiSeVolumePct)).toDestination();
    reverb = new Tone.Reverb({ decay: 2.4, wet: 0.22 }).connect(seBus);
  };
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
        try { skipLateNotes(); } catch (e) {}
        buildToneBuses();
        try { await reverb.ready; } catch (e) {}
        ready = true;
        setTimeout(() => { void prepareUiSe(); }, 0);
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
    "audio/amb-abyss.mp3": "69ece3c44a9d",
    "audio/amb-brook.mp3": "7b3afa4aa7ae",
    "audio/amb-canal.mp3": "94174474df83",
    "audio/amb-cape.mp3": "f91f68f1a66a",
    "audio/amb-cavern.mp3": "2b75e7cb29f6",
    "audio/amb-clock.mp3": "d110fc720ec6",
    "audio/amb-forest.mp3": "82f165e7ed1f",
    "audio/amb-hall.mp3": "37394503b761",
    "audio/amb-harbor.mp3": "3c7b5220fedd",
    "audio/amb-insects.mp3": "c4057be64cff",
    "audio/amb-island.mp3": "3276018ec695",
    "audio/amb-lighthouse.mp3": "797d8b893bb2",
    "audio/amb-square.mp3": "c085d5fcd647",
    "audio/amb-stars.mp3": "df143d470b93",
    "audio/bgm-4u-hitasura.mp3": "f4fb42472438",
    "audio/bgm-a-world-yet-to-sing.mp3": "0753971e73e9",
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
    "audio/bgm-fatebreaker.mp3": "aa901c6ddb7a",
    "audio/bgm-first-clash.mp3": "ab43de64f9d9",
    "audio/bgm-forgotten-resonance.mp3": "e059609318b7",
    "audio/bgm-freedom-dive.mp3": "34616b2fccd3",
    "audio/bgm-fusion.mp3": "6f0d4675789f",
    "audio/bgm-game-over.mp3": "d9fb75a7c827",
    "audio/bgm-glass-crown-short.mp3": "b413fcfdf853",
    "audio/bgm-glass-crown.mp3": "506aa4aa55d9",
    "audio/bgm-gourmet-race-64.mp3": "8d110d3430e4",
    "audio/bgm-gourmet-race-dx.mp3": "cb6d19e5ff52",
    "audio/bgm-grievous-lady.mp3": "28bfeda8d534",
    "audio/bgm-harmony-haven.mp3": "74ad9e8ef5af",
    "audio/bgm-haruka.mp3": "7a7164dbf152",
    "audio/bgm-heroes-horizon-title.mp3": "0ebf852d27dd",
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
    "audio/bgm-monsuc-halloween.mp3": "53824f2ce9fb",
    "audio/bgm-monsuc-lose.mp3": "eff2057aa49e",
    "audio/bgm-monsuc-menu.mp3": "7fdee580d090",
    "audio/bgm-monsuc-rest.mp3": "3bf37f96821c",
    "audio/bgm-monsuc-training.mp3": "9bfeb31fb38a",
    "audio/bgm-monsuc-win.mp3": "b708c1a263da",
    "audio/bgm-monsuc-xmas.mp3": "8a95ece42da3",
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
    "audio/bgm-the-first-echo.mp3": "9ff53863d8e7",
    "audio/bgm-the-kiosk-beat.mp3": "36f844c9cfab",
    "audio/bgm-three-y-three-s.mp3": "904d75645164",
    "audio/bgm-thunderbolt.mp3": "83edd9692808",
    "audio/bgm-titans-march.mp3": "c3580afa46b0",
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
    "audio/hyouka-story1.mp3": "2f38d2adffc6",
    "audio/hyouka-story2.mp3": "d84109bb7685",
    "audio/hyouka-story3.mp3": "6f78fc5fddb9",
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
    "audio/se-awakened-moo-apocalypse-2.mp3": "6c5f32a6a789",
    "audio/se-awakened-moo-apocalypse.mp3": "3ed18e30e8e7",
    "audio/se-bq-bit-candy.mp3": "7dfe8e529948",
    "audio/se-bq-bit-coin.mp3": "a769506b55fd",
    "audio/se-bq-bit-drop.mp3": "001aaa4a911a",
    "audio/se-bq-bit-flake.mp3": "e32fda94e946",
    "audio/se-bq-bit-leaf.mp3": "379a4f3a79a6",
    "audio/se-bq-bit-note.mp3": "515cad5c2bb4",
    "audio/se-bq-bit-puff.mp3": "6397e6c9eb7e",
    "audio/se-bq-bit-rock.mp3": "6d6316496cf6",
    "audio/se-bq-boss-rise.mp3": "6774bbc22131",
    "audio/se-bq-boss-slam.mp3": "e40b70c9ec29",
    "audio/se-bq-crit-ring.mp3": "4a9f5a1be11c",
    "audio/se-bq-foe-hit-1.mp3": "317c82a8fa8f",
    "audio/se-bq-foe-hit-2.mp3": "ea992a851923",
    "audio/se-bq-foe-hit-3.mp3": "73bb3fa9011e",
    "audio/se-bq-foe-wave.mp3": "800fdb0fbaba",
    "audio/se-bq-g-body.mp3": "5a991d71c104",
    "audio/se-bq-g-bolt.mp3": "cef73697f1fb",
    "audio/se-bq-g-cut.mp3": "bbeeefaa85a7",
    "audio/se-bq-g-fire.mp3": "d125b047c714",
    "audio/se-bq-g-rock.mp3": "e80451369ec5",
    "audio/se-bq-g-song.mp3": "770dbe0e866b",
    "audio/se-bq-h-bang-l.mp3": "ac6b8acfcc20",
    "audio/se-bq-h-bang-s.mp3": "59a2d094c5de",
    "audio/se-bq-h-beam-l.mp3": "8a41d9286a82",
    "audio/se-bq-h-beam-s.mp3": "4f3e7b734f46",
    "audio/se-bq-h-bite-l.mp3": "a91206713bdd",
    "audio/se-bq-h-bite-s.mp3": "eab6ffddd216",
    "audio/se-bq-h-body-l.mp3": "133fdb1e7241",
    "audio/se-bq-h-body-s.mp3": "e4eeebea9f39",
    "audio/se-bq-h-bolt-l.mp3": "667a16c4085b",
    "audio/se-bq-h-bolt-s.mp3": "bfc2a5b97c86",
    "audio/se-bq-h-coin-l.mp3": "dced70c6c5e0",
    "audio/se-bq-h-coin-s.mp3": "4439cd5f2f4b",
    "audio/se-bq-h-cut-l.mp3": "34b207d02a10",
    "audio/se-bq-h-cut-s.mp3": "d379dde8943e",
    "audio/se-bq-h-dark-l.mp3": "16d50bde48e3",
    "audio/se-bq-h-dark-s.mp3": "c8bf11977b78",
    "audio/se-bq-h-discord-l.mp3": "f372669bff88",
    "audio/se-bq-h-discord-s.mp3": "06da2963bbbf",
    "audio/se-bq-h-dosu-l.mp3": "e68b10d38390",
    "audio/se-bq-h-dosu-s.mp3": "03a6ff498fc6",
    "audio/se-bq-h-drum-l.mp3": "c9f61854327d",
    "audio/se-bq-h-drum-s.mp3": "41ce5a400ddd",
    "audio/se-bq-h-fire-l.mp3": "babd861a8895",
    "audio/se-bq-h-fire-s.mp3": "e960bbe45835",
    "audio/se-bq-h-fist-l.mp3": "5ebd541a99b4",
    "audio/se-bq-h-fist-s.mp3": "43c5012d2c3d",
    "audio/se-bq-h-gas-l.mp3": "8bfe867944b9",
    "audio/se-bq-h-gas-s.mp3": "7b3d3622973f",
    "audio/se-bq-h-goro-l.mp3": "cf8470585adf",
    "audio/se-bq-h-goro-s.mp3": "50f9671f28b4",
    "audio/se-bq-h-heart-l.mp3": "57e4294b313e",
    "audio/se-bq-h-heart-s.mp3": "6d8ce334aaea",
    "audio/se-bq-h-hou-in.mp3": "17570e662979",
    "audio/se-bq-h-hou-l.mp3": "8018e9ef99c3",
    "audio/se-bq-h-hou-s.mp3": "c7d12cd65f94",
    "audio/se-bq-h-houb-l.mp3": "08a650be3500",
    "audio/se-bq-h-ice-l.mp3": "f4cd252b9836",
    "audio/se-bq-h-ice-s.mp3": "6bda923072b2",
    "audio/se-bq-h-keri-l.mp3": "08d512dceed6",
    "audio/se-bq-h-keri-s.mp3": "fac7e1e1e522",
    "audio/se-bq-h-kick-l.mp3": "8b5a8bcaea6a",
    "audio/se-bq-h-kick-s.mp3": "cf001f0f7613",
    "audio/se-bq-h-kuru-l.mp3": "18f50ac8749d",
    "audio/se-bq-h-lick-l.mp3": "d0fbfa6a601b",
    "audio/se-bq-h-lick-s.mp3": "0ac77f488cd4",
    "audio/se-bq-h-mind-l.mp3": "4b63af850fce",
    "audio/se-bq-h-mind-s.mp3": "a40aa2f5d094",
    "audio/se-bq-h-mochi-l.mp3": "278e59a6de3b",
    "audio/se-bq-h-mochi-s.mp3": "bdbf58b05681",
    "audio/se-bq-h-oti-l.mp3": "6b109ad99937",
    "audio/se-bq-h-palm-in.mp3": "696f48ff6fe8",
    "audio/se-bq-h-palm-l.mp3": "9ca336346fa0",
    "audio/se-bq-h-petal-l.mp3": "202eafc0eca7",
    "audio/se-bq-h-petal-s.mp3": "b3c1a813230d",
    "audio/se-bq-h-piko-l.mp3": "20006dc29f68",
    "audio/se-bq-h-piko-s.mp3": "1e560cdc952f",
    "audio/se-bq-h-puni-l.mp3": "2b1cef09951d",
    "audio/se-bq-h-puni-s.mp3": "886239bd328d",
    "audio/se-bq-h-rai-in.mp3": "cf08e805f20c",
    "audio/se-bq-h-rai-l.mp3": "c7019a2d4cfa",
    "audio/se-bq-h-rai-s.mp3": "bf18ea700432",
    "audio/se-bq-h-rock-l.mp3": "d9379a5e085f",
    "audio/se-bq-h-rock-s.mp3": "0996a9e54a82",
    "audio/se-bq-h-root-l.mp3": "373f3d54de17",
    "audio/se-bq-h-root-s.mp3": "83bbff12b91f",
    "audio/se-bq-h-shiko-in.mp3": "2dc3025135bb",
    "audio/se-bq-h-slap-l.mp3": "1190daae9859",
    "audio/se-bq-h-slap-s.mp3": "32289b19112f",
    "audio/se-bq-h-soft-l.mp3": "ab0b93bccfd2",
    "audio/se-bq-h-soft-s.mp3": "f25dcb523379",
    "audio/se-bq-h-song-l.mp3": "683364c0b4c5",
    "audio/se-bq-h-song-s.mp3": "ec4cd8302e2d",
    "audio/se-bq-h-spit-l.mp3": "3b5a5a54916d",
    "audio/se-bq-h-spit-s.mp3": "5ef2496e9bcc",
    "audio/se-bq-h-stab-l.mp3": "6b1727cae851",
    "audio/se-bq-h-stab-s.mp3": "70f897f9847e",
    "audio/se-bq-h-tatsu-in.mp3": "09ca5407ff82",
    "audio/se-bq-h-tatsu-l.mp3": "e7c99c74ea86",
    "audio/se-bq-h-tatsu-s.mp3": "c1363596b541",
    "audio/se-bq-h-wind-l.mp3": "3a41b9ce8950",
    "audio/se-bq-h-wind-s.mp3": "45940f5c4e5e",
    "audio/se-bq-k-bang-1.mp3": "b0ab2c05950c",
    "audio/se-bq-k-bang-2.mp3": "b0b75c75644e",
    "audio/se-bq-k-beam-1.mp3": "0dff45ba9040",
    "audio/se-bq-k-beam-2.mp3": "182858f9183e",
    "audio/se-bq-k-blast-1.mp3": "1260a0dab338",
    "audio/se-bq-k-blast-2.mp3": "def75c2bafd4",
    "audio/se-bq-k-body-1.mp3": "3ba1dc67e136",
    "audio/se-bq-k-body-2.mp3": "bb679c8a4b16",
    "audio/se-bq-k-bolt-1.mp3": "fa94f463cadc",
    "audio/se-bq-k-bolt-2.mp3": "a3133cae8124",
    "audio/se-bq-k-bomb-1.mp3": "05cd2d44be32",
    "audio/se-bq-k-bomb-2.mp3": "69061ccf4a5a",
    "audio/se-bq-k-claw-1.mp3": "84301b4e76b0",
    "audio/se-bq-k-claw-2.mp3": "3456c30d4d68",
    "audio/se-bq-k-cut-1.mp3": "a24eff5bb4ae",
    "audio/se-bq-k-cut-2.mp3": "d59b8a483a36",
    "audio/se-bq-k-fist-1.mp3": "a7152e6c7c6b",
    "audio/se-bq-k-fist-2.mp3": "04ef897a38a6",
    "audio/se-bq-k-foot-1.mp3": "0346211ec465",
    "audio/se-bq-k-foot-2.mp3": "acc85927c1e2",
    "audio/se-bq-k-gas-1.mp3": "c1f72e52e211",
    "audio/se-bq-k-gas-2.mp3": "67c3dc21b6d3",
    "audio/se-bq-k-gust-1.mp3": "a4166ba25eb5",
    "audio/se-bq-k-gust-2.mp3": "bfafba79766d",
    "audio/se-bq-k-heart-1.mp3": "c5ae9e1dd483",
    "audio/se-bq-k-heart-2.mp3": "337458df7cc8",
    "audio/se-bq-k-mind-1.mp3": "0176c49303b1",
    "audio/se-bq-k-mind-2.mp3": "f5a1d957ac51",
    "audio/se-bq-k-palm-1.mp3": "8efc0f6704fb",
    "audio/se-bq-k-palm-2.mp3": "42a45c5e0782",
    "audio/se-bq-k-quake-1.mp3": "481aaf123b01",
    "audio/se-bq-k-quake-2.mp3": "177274ec9099",
    "audio/se-bq-k-sound-1.mp3": "149d1eb63a28",
    "audio/se-bq-k-sound-2.mp3": "ad8a3434dbc7",
    "audio/se-bq-k-spit-1.mp3": "4f3e80215b0b",
    "audio/se-bq-k-spit-2.mp3": "bd7a9daef60d",
    "audio/se-bq-k-splat-1.mp3": "986176e586c2",
    "audio/se-bq-k-splat-2.mp3": "68aa8c8da82c",
    "audio/se-bq-k-strike-1.mp3": "5631573f2541",
    "audio/se-bq-k-strike-2.mp3": "649ede93e0c4",
    "audio/se-bq-k-teeth-1.mp3": "d1a513e9349a",
    "audio/se-bq-k-teeth-2.mp3": "1a447fdebd74",
    "audio/se-bq-k-thrust-1.mp3": "9e0b0acef436",
    "audio/se-bq-k-thrust-2.mp3": "6cdf8f0dcdb0",
    "audio/se-bq-k-whip-1.mp3": "15cf24062678",
    "audio/se-bq-k-whip-2.mp3": "f03c79d0a4ac",
    "audio/se-bq-ko-shake.mp3": "247b693d02ac",
    "audio/se-bq-ko-shatter.mp3": "65aba0efe279",
    "audio/se-bq-low-1.mp3": "ce72ac652a0d",
    "audio/se-bq-low-2.mp3": "c4be4646868a",
    "audio/se-bq-low-3.mp3": "18559ac366ca",
    "audio/se-bq-rise.mp3": "edb8ae969e1b",
    "audio/se-bq-s-beat.mp3": "53222d7c0e31",
    "audio/se-bq-s-cart-run.mp3": "dcc8d4ac223e",
    "audio/se-bq-s-clap.mp3": "dd5c92182069",
    "audio/se-bq-s-grass.mp3": "a32c96abbf08",
    "audio/se-bq-s-mill.mp3": "7f46ed70c1ca",
    "audio/se-bq-s-pots.mp3": "8ed72f218eaf",
    "audio/se-bq-s-ship-dock.mp3": "56e00368d405",
    "audio/se-bq-s-stick.mp3": "e1eb290c2fd3",
    "audio/se-bq-s-taiko.mp3": "e2d01a583d20",
    "audio/se-bq-title.mp3": "eabeec58229b",
    "audio/se-bq-trip.mp3": "9ccadbdfc993",
    "audio/se-bq-w-2.mp3": "adaee91ee162",
    "audio/se-bq-w-3.mp3": "b78e69aed046",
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
    "audio/se-bt2-b-dark.mp3": "9e74a888cec9",
    "audio/se-bt2-b-fire.mp3": "960420d5893b",
    "audio/se-bt2-b-holy.mp3": "d91498bd0750",
    "audio/se-bt2-b-ice.mp3": "3c54fd9dde1d",
    "audio/se-bt2-b-magic.mp3": "cee90a17452a",
    "audio/se-bt2-b-plant.mp3": "8be70be30d70",
    "audio/se-bt2-b-slash.mp3": "9ec54337eb64",
    "audio/se-bt2-b-strike.mp3": "ae3e8f334c06",
    "audio/se-bt2-b-water.mp3": "cee6a4b94c6e",
    "audio/se-bt2-c-bolt.mp3": "d82a831653c0",
    "audio/se-bt2-c-dark.mp3": "cc4345296e7e",
    "audio/se-bt2-c-fire.mp3": "991e1a6ed263",
    "audio/se-bt2-c-holy.mp3": "08efd8e12e71",
    "audio/se-bt2-c-ice.mp3": "763c5a0027b5",
    "audio/se-bt2-c-magic.mp3": "79f23275080e",
    "audio/se-bt2-c-plant.mp3": "3f7000cbe90a",
    "audio/se-bt2-c-slash.mp3": "35ab246bfbe8",
    "audio/se-bt2-c-water.mp3": "f7c8f0830444",
    "audio/se-bt2-h-bolt.mp3": "aba5d1812f86",
    "audio/se-bt2-h-dark.mp3": "acb6b5a2ca7e",
    "audio/se-bt2-h-fire.mp3": "b0c24be186df",
    "audio/se-bt2-h-holy.mp3": "e90a9fd7275a",
    "audio/se-bt2-h-ice.mp3": "1e261cb795f3",
    "audio/se-bt2-h-magic.mp3": "69813875edd5",
    "audio/se-bt2-h-plant.mp3": "df4d167861da",
    "audio/se-bt2-h-slash.mp3": "6123d97b204f",
    "audio/se-bt2-h-water.mp3": "e3305fad94f3",
    "audio/se-cb-cant.mp3": "224e04763c12",
    "audio/se-cb-cutin.mp3": "b82e217fdc53",
    "audio/se-cb-deal.mp3": "fc3c329667a7",
    "audio/se-cb-defturn.mp3": "e65fa4dcf1f3",
    "audio/se-cb-dodge.mp3": "079b5794d0ba",
    "audio/se-cb-down.mp3": "87dfd9fa3960",
    "audio/se-cb-draw.mp3": "6e0482b3ad7e",
    "audio/se-cb-finish.mp3": "d16bbfcf706a",
    "audio/se-cb-foe.mp3": "d3f21f194993",
    "audio/se-cb-foeturn.mp3": "5653f5e8c835",
    "audio/se-cb-guard.mp3": "9d24fc5f728f",
    "audio/se-cb-guts.mp3": "545abd908f02",
    "audio/se-cb-heal.mp3": "e072ba761d7c",
    "audio/se-cb-hit1.mp3": "470d96a3ccbf",
    "audio/se-cb-hit2.mp3": "dc59311ffcbe",
    "audio/se-cb-hit3.mp3": "042d6490bb2e",
    "audio/se-cb-lose.mp3": "33876bd4d7c5",
    "audio/se-cb-pick.mp3": "a9b5b1bee08a",
    "audio/se-cb-play.mp3": "d557b6ee1826",
    "audio/se-cb-reflect.mp3": "7c556f44b651",
    "audio/se-cb-sw1.mp3": "52750a1661e1",
    "audio/se-cb-sw2.mp3": "8c9cf7b04c21",
    "audio/se-cb-sw3.mp3": "65cbd1facd46",
    "audio/se-cb-turn.mp3": "a226d8335db8",
    "audio/se-cb-vs-s.mp3": "0266325c00f3",
    "audio/se-cb-vs.mp3": "5679a0e12eee",
    "audio/se-cb-win.mp3": "fd97d364aaa7",
    "audio/se-cb-zero.mp3": "19ecc9a6cdff",
    "audio/se-flower-story-applause.mp3": "8cbd612de01b",
    "audio/se-flower-story-cheer-claps.mp3": "a1e4b639e7d0",
    "audio/se-flower-story-lab-blast.mp3": "5e1bbc9652a4",
    "audio/se-flower-story-laugh-claps.mp3": "25d4beb517d5",
    "audio/se-flower-story-mic-check.mp3": "fb37ba1ae058",
    "audio/se-flower-story-shutter.mp3": "38601aa36007",
    "audio/se-flower-story-toy-santa.mp3": "bca1505486be",
    "audio/se-ho-dice.mp3": "414b55bb8006",
    "audio/se-ho-reset.mp3": "b98d5e310b4b",
    "audio/se-hw-catch.mp3": "77fc68363c00",
    "audio/se-hw-cut.mp3": "ad52086ac9a1",
    "audio/se-hw-drop.mp3": "5e16c2959697",
    "audio/se-hw-good.mp3": "3827283e6b6e",
    "audio/se-hw-hit1.mp3": "b79641f807cb",
    "audio/se-hw-hit2.mp3": "3d655e9c12cc",
    "audio/se-hw-hit3.mp3": "e0dfdfc334f5",
    "audio/se-hw-in.mp3": "b4fd937a4eb4",
    "audio/se-hw-keep.mp3": "0812886ee0a9",
    "audio/se-hw-off.mp3": "87ea2af06c02",
    "audio/se-hw-open-s.mp3": "fe91ea85e4c2",
    "audio/se-hw-open.mp3": "dc07ca66153f",
    "audio/se-hw-pick.mp3": "fe2782f2c47f",
    "audio/se-hw-shake.mp3": "60717b8c1796",
    "audio/se-hw-stat1.mp3": "4713eccd97e5",
    "audio/se-hw-stat2.mp3": "9b5349ec1512",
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
    "audio/se-mb-blow-spin.mp3": "1cc00f89ce0f",
    "audio/se-mb-blow-swing.mp3": "3e2df67772e0",
    "audio/se-mb-bt2-crit.mp3": "9b8403e630a5",
    "audio/se-mb-bt2-guard.mp3": "48388946c925",
    "audio/se-mb-cannon-charge-m1.mp3": "211cf7e43213",
    "audio/se-mb-cannon-charge-m2.mp3": "8f592ec089c4",
    "audio/se-mb-cannon-charge-m3.mp3": "a2e31832f58b",
    "audio/se-mb-cannon-fire-m1.mp3": "c3f2c7ac62dc",
    "audio/se-mb-cannon-fire-m2.mp3": "686912349db4",
    "audio/se-mb-cannon-fire-m3.mp3": "0a1a4c7006a7",
    "audio/se-mb-crit-boom.mp3": "849ed6ae46c8",
    "audio/se-mb-crowd-bed.mp3": "23c70f0b79f6",
    "audio/se-mb-crowd-cheer.mp3": "440e52b93e8e",
    "audio/se-mb-crowd-ooh.mp3": "c278a7aa6f45",
    "audio/se-mb-crowd-roar.mp3": "0da6a7d40495",
    "audio/se-mb-fall-mochi.mp3": "6366682498ca",
    "audio/se-mb-fight-hit.mp3": "0c97ad97614d",
    "audio/se-mb-go-swing.mp3": "b012ec8949dd",
    "audio/se-mb-golem-fall.mp3": "8bd3954b2c71",
    "audio/se-mb-guard-hit.mp3": "317cce6f7920",
    "audio/se-mb-guard-set.mp3": "c9a4a94fad52",
    "audio/se-mb-hit-bigbang.mp3": "4009aef5b975",
    "audio/se-mb-hit-body-1.mp3": "9706be4a0a55",
    "audio/se-mb-hit-body-2.mp3": "92fccd78bab0",
    "audio/se-mb-hit-throwdown.mp3": "f37b95f1e4ba",
    "audio/se-mb-hit-tick-1.mp3": "25050d43a743",
    "audio/se-mb-hit-tick-2.mp3": "0991a52e59db",
    "audio/se-mb-hop.mp3": "7ee386841bdc",
    "audio/se-mb-k-body-1.mp3": "3ba1dc67e136",
    "audio/se-mb-k-body-2.mp3": "bb679c8a4b16",
    "audio/se-mb-k-claw-1.mp3": "84301b4e76b0",
    "audio/se-mb-k-claw-2.mp3": "3456c30d4d68",
    "audio/se-mb-k-fist-1.mp3": "a7152e6c7c6b",
    "audio/se-mb-k-fist-2.mp3": "04ef897a38a6",
    "audio/se-mb-k-teeth-1.mp3": "d1a513e9349a",
    "audio/se-mb-k-teeth-2.mp3": "1a447fdebd74",
    "audio/se-mb-ko-stamp.mp3": "f4ef4c50c56e",
    "audio/se-mb-land-mochi.mp3": "367c7b12e525",
    "audio/se-mb-miss-by.mp3": "ff8cf12af5b0",
    "audio/se-mb-p-appear.mp3": "318669a9c46b",
    "audio/se-mb-p-ball-roll.mp3": "19429ab3c772",
    "audio/se-mb-p-beam-hit.mp3": "0c898c3ff5ca",
    "audio/se-mb-p-beam-l.mp3": "aa5501aecbb2",
    "audio/se-mb-p-beam.mp3": "7efea9f52db1",
    "audio/se-mb-p-bell-low.mp3": "d75b055b7df4",
    "audio/se-mb-p-bell.mp3": "163b7a06cbc0",
    "audio/se-mb-p-birds.mp3": "871d10255115",
    "audio/se-mb-p-bite-l.mp3": "afd861f5c27e",
    "audio/se-mb-p-bite.mp3": "576d238929ba",
    "audio/se-mb-p-blink.mp3": "9c89d5561b80",
    "audio/se-mb-p-bloom-l.mp3": "e796112353cd",
    "audio/se-mb-p-bloom-s.mp3": "cf95301d5319",
    "audio/se-mb-p-bloom.mp3": "5e78551e1604",
    "audio/se-mb-p-boing.mp3": "28d3d9c3c7b3",
    "audio/se-mb-p-bolt-l.mp3": "cafd01a31f78",
    "audio/se-mb-p-bolt.mp3": "07f9ec83121b",
    "audio/se-mb-p-bonk.mp3": "87650096ec48",
    "audio/se-mb-p-boo.mp3": "916208626dfc",
    "audio/se-mb-p-boom.mp3": "5a3a2fce492b",
    "audio/se-mb-p-bow-draw.mp3": "73e27fb6f3e4",
    "audio/se-mb-p-bow-shot.mp3": "ad3a2cad974d",
    "audio/se-mb-p-box-put.mp3": "2076b097c8c8",
    "audio/se-mb-p-breath-in-l.mp3": "2d6192283ad5",
    "audio/se-mb-p-breath-in.mp3": "6659afab854d",
    "audio/se-mb-p-bubble-pop.mp3": "65c39bed1bde",
    "audio/se-mb-p-bubble.mp3": "01fefa4c9b5e",
    "audio/se-mb-p-burst-l.mp3": "d170e6ed2e52",
    "audio/se-mb-p-burst.mp3": "9d9c9efe3b4d",
    "audio/se-mb-p-card-fan.mp3": "5c6866f60b6a",
    "audio/se-mb-p-card-flip.mp3": "f0540e7b6841",
    "audio/se-mb-p-card-stick.mp3": "1f3dc9f016db",
    "audio/se-mb-p-card.mp3": "5aa4ecb31a29",
    "audio/se-mb-p-chain.mp3": "539109dba753",
    "audio/se-mb-p-charge-e.mp3": "8138325608c9",
    "audio/se-mb-p-clang.mp3": "f475ea34d65b",
    "audio/se-mb-p-clash.mp3": "96d749700e0d",
    "audio/se-mb-p-claw-l.mp3": "7016b277fc7d",
    "audio/se-mb-p-claw.mp3": "291b903039db",
    "audio/se-mb-p-clock.mp3": "5b39a81ab9ca",
    "audio/se-mb-p-cloth.mp3": "a491b31815be",
    "audio/se-mb-p-coin-flip.mp3": "2a99cdf38d3b",
    "audio/se-mb-p-coin-s.mp3": "7835b586953d",
    "audio/se-mb-p-coin-spin.mp3": "b02cb7b0a8d2",
    "audio/se-mb-p-coins.mp3": "d47c3e7d3807",
    "audio/se-mb-p-crack.mp3": "857c3af3cb4d",
    "audio/se-mb-p-crash.mp3": "930da71a84b5",
    "audio/se-mb-p-crater.mp3": "38437e09dfb6",
    "audio/se-mb-p-crumble.mp3": "bf746f193c0b",
    "audio/se-mb-p-cut-l.mp3": "dbdfc3cd2a3e",
    "audio/se-mb-p-cut-m.mp3": "a2f6dad00f9d",
    "audio/se-mb-p-cut-open.mp3": "411dfc82e3f3",
    "audio/se-mb-p-cut-s.mp3": "6e507e7b35eb",
    "audio/se-mb-p-cut-thin.mp3": "07ae9328f0f2",
    "audio/se-mb-p-dark-hit.mp3": "16423c3d614f",
    "audio/se-mb-p-dark-in.mp3": "9751191e8d12",
    "audio/se-mb-p-dash-l.mp3": "3f3e6af8e767",
    "audio/se-mb-p-dash.mp3": "99cfef1ce2cc",
    "audio/se-mb-p-dig.mp3": "bed85503a171",
    "audio/se-mb-p-draw.mp3": "98384398c64f",
    "audio/se-mb-p-drip.mp3": "05a7d21ff353",
    "audio/se-mb-p-drop-in.mp3": "e1e32a28f6c5",
    "audio/se-mb-p-eye.mp3": "931c05c4309a",
    "audio/se-mb-p-feather.mp3": "77c31e3b106f",
    "audio/se-mb-p-fire-in.mp3": "8f436126ae18",
    "audio/se-mb-p-fire-l.mp3": "ed592f6ce0b6",
    "audio/se-mb-p-fire-s.mp3": "838a5913db1b",
    "audio/se-mb-p-fire.mp3": "bca13a074095",
    "audio/se-mb-p-firework.mp3": "02bd114e1d85",
    "audio/se-mb-p-flick.mp3": "fad6c6fa3051",
    "audio/se-mb-p-flip.mp3": "c9e7394eb781",
    "audio/se-mb-p-frost-wind.mp3": "f37f2beb6a15",
    "audio/se-mb-p-fuse.mp3": "9a73313f42c0",
    "audio/se-mb-p-gather-l.mp3": "220df52595b6",
    "audio/se-mb-p-gather.mp3": "a294bda6062d",
    "audio/se-mb-p-ghost.mp3": "1162d8e7c67c",
    "audio/se-mb-p-giggle.mp3": "135d6a6f3ed1",
    "audio/se-mb-p-glass-break.mp3": "a48ca15733a9",
    "audio/se-mb-p-glint.mp3": "5f118896e00d",
    "audio/se-mb-p-gong.mp3": "44aae4a66b5e",
    "audio/se-mb-p-grab.mp3": "a610aef8ac8a",
    "audio/se-mb-p-grind.mp3": "95fbd39487db",
    "audio/se-mb-p-growl.mp3": "8b4c76a3b00d",
    "audio/se-mb-p-gulp.mp3": "7b327fb2839c",
    "audio/se-mb-p-gun.mp3": "c6f3b2da12e8",
    "audio/se-mb-p-gust-l.mp3": "821301aea046",
    "audio/se-mb-p-gust.mp3": "a79a353d7eef",
    "audio/se-mb-p-heart-pop.mp3": "6468e493c3ce",
    "audio/se-mb-p-heart.mp3": "f66c557fd277",
    "audio/se-mb-p-hit-l.mp3": "5a686003a9bb",
    "audio/se-mb-p-hit-m.mp3": "58125d4177c4",
    "audio/se-mb-p-hit-rock.mp3": "752c76375271",
    "audio/se-mb-p-hit-s.mp3": "aefe66c0dbe9",
    "audio/se-mb-p-hit-xl.mp3": "7169b87f4825",
    "audio/se-mb-p-hover.mp3": "a5bb61d0f4dc",
    "audio/se-mb-p-howl.mp3": "b3e53c5a4daa",
    "audio/se-mb-p-hum-quake.mp3": "d7c0222ea45d",
    "audio/se-mb-p-ice-break.mp3": "7106b920d038",
    "audio/se-mb-p-ice-hit.mp3": "a0eaf97408e5",
    "audio/se-mb-p-ice-in.mp3": "8849c4eefa8e",
    "audio/se-mb-p-ice-late.mp3": "6e3dd2b3b7c1",
    "audio/se-mb-p-ice-spike.mp3": "832a15b30c1a",
    "audio/se-mb-p-jingle.mp3": "435fae978eff",
    "audio/se-mb-p-key.mp3": "3e63eefe3b0f",
    "audio/se-mb-p-kick.mp3": "a57d9bbfe2f3",
    "audio/se-mb-p-kiss-l.mp3": "28005ad79601",
    "audio/se-mb-p-kiss.mp3": "f2c9aa2c6b8c",
    "audio/se-mb-p-leaf.mp3": "c4bf676fd84d",
    "audio/se-mb-p-leap-l.mp3": "998eab29d8cd",
    "audio/se-mb-p-leap.mp3": "3fca718e2baf",
    "audio/se-mb-p-lick.mp3": "8815bfb6a4bd",
    "audio/se-mb-p-lid.mp3": "84b31821845a",
    "audio/se-mb-p-light-on.mp3": "acf140a54fb8",
    "audio/se-mb-p-munch.mp3": "abce207240e7",
    "audio/se-mb-p-needle.mp3": "70c39cb9f68b",
    "audio/se-mb-p-onara-l.mp3": "f38b96f38277",
    "audio/se-mb-p-onara-s.mp3": "66afa0d81381",
    "audio/se-mb-p-palm.mp3": "62c80c452824",
    "audio/se-mb-p-paper.mp3": "ad05dc4da38d",
    "audio/se-mb-p-petals.mp3": "5c0f170a6436",
    "audio/se-mb-p-piko.mp3": "e58d6dabd97f",
    "audio/se-mb-p-pillar.mp3": "cb2dc36f2d5d",
    "audio/se-mb-p-pluck.mp3": "71520302144d",
    "audio/se-mb-p-poke.mp3": "7d5ede418d2c",
    "audio/se-mb-p-pop-s.mp3": "215c6e1a65b9",
    "audio/se-mb-p-pop.mp3": "529085592ea9",
    "audio/se-mb-p-pour.mp3": "f795a94d68f4",
    "audio/se-mb-p-push.mp3": "bfb58fdabe95",
    "audio/se-mb-p-quake.mp3": "5cc3553d6b86",
    "audio/se-mb-p-rattle.mp3": "f7763ec36a54",
    "audio/se-mb-p-ray-thin.mp3": "61d8fa6a95c6",
    "audio/se-mb-p-reel-stop.mp3": "d0c0729b74e4",
    "audio/se-mb-p-reel.mp3": "b7ae77661b07",
    "audio/se-mb-p-ring-metal.mp3": "a08e95aa0c03",
    "audio/se-mb-p-ripple.mp3": "f014c57db13b",
    "audio/se-mb-p-roar.mp3": "7a2808b23a81",
    "audio/se-mb-p-roll.mp3": "16ff93fe09a1",
    "audio/se-mb-p-root.mp3": "b62e1adc5d00",
    "audio/se-mb-p-seed.mp3": "810e0f0a5c0c",
    "audio/se-mb-p-shadow.mp3": "c282a2965f63",
    "audio/se-mb-p-sheath.mp3": "30c3a63b1264",
    "audio/se-mb-p-shrink.mp3": "15e655f9118e",
    "audio/se-mb-p-skid-l.mp3": "df7711b67d7c",
    "audio/se-mb-p-skid.mp3": "ac27223c0a93",
    "audio/se-mb-p-slap.mp3": "35417bd16ec6",
    "audio/se-mb-p-snapf.mp3": "dd5edd0f0d12",
    "audio/se-mb-p-snow.mp3": "b513ffd0b167",
    "audio/se-mb-p-soar.mp3": "cecc222c85d6",
    "audio/se-mb-p-spark.mp3": "627a5b109863",
    "audio/se-mb-p-sparkle.mp3": "3b5f9b03f08d",
    "audio/se-mb-p-spin.mp3": "742cab6e1a2b",
    "audio/se-mb-p-spit.mp3": "3d00c908c7ae",
    "audio/se-mb-p-sprout.mp3": "13dfc5d7a9d9",
    "audio/se-mb-p-squash.mp3": "997dae230b33",
    "audio/se-mb-p-squeak.mp3": "26a04639f5ee",
    "audio/se-mb-p-squeeze.mp3": "ac75ecf322e6",
    "audio/se-mb-p-stance.mp3": "8cb883de708b",
    "audio/se-mb-p-steam.mp3": "58d1971b11e6",
    "audio/se-mb-p-step.mp3": "e4e40632fb47",
    "audio/se-mb-p-sticky.mp3": "91c2f85e8445",
    "audio/se-mb-p-stomp.mp3": "225f7edece6f",
    "audio/se-mb-p-storm.mp3": "a505e81f70bc",
    "audio/se-mb-p-stream.mp3": "2d8ea180c203",
    "audio/se-mb-p-stretch.mp3": "c15561e6f491",
    "audio/se-mb-p-string-cut.mp3": "ce46b5079f25",
    "audio/se-mb-p-suck.mp3": "c41e4031e638",
    "audio/se-mb-p-swing-l.mp3": "a7032064d591",
    "audio/se-mb-p-swing-m.mp3": "f5b4d65a9466",
    "audio/se-mb-p-swing-s.mp3": "9c2a97b8628d",
    "audio/se-mb-p-swing-xl.mp3": "db77b7a2449b",
    "audio/se-mb-p-tap.mp3": "098b4250c4d9",
    "audio/se-mb-p-teeth.mp3": "775eaca25158",
    "audio/se-mb-p-tense.mp3": "17c53bcdbf92",
    "audio/se-mb-p-through.mp3": "e655dfa0cb57",
    "audio/se-mb-p-throw.mp3": "6fb061adefea",
    "audio/se-mb-p-thud-l.mp3": "d4f30550e518",
    "audio/se-mb-p-thud.mp3": "7c8b5c4acb8f",
    "audio/se-mb-p-thunder-far.mp3": "136c634d3682",
    "audio/se-mb-p-tick.mp3": "9ce7eadc73c9",
    "audio/se-mb-p-vanish.mp3": "46453a977b3a",
    "audio/se-mb-p-vine.mp3": "bbccd5c1cc3b",
    "audio/se-mb-p-voice-big.mp3": "45928e4035ba",
    "audio/se-mb-p-warp.mp3": "2bac3decf1d4",
    "audio/se-mb-p-water-in.mp3": "6e95ad1454b3",
    "audio/se-mb-p-water-l.mp3": "227e85522660",
    "audio/se-mb-p-water-s.mp3": "455818a75b71",
    "audio/se-mb-p-water.mp3": "277c1c219c9e",
    "audio/se-mb-p-wave.mp3": "ae63ddd0c9aa",
    "audio/se-mb-p-whip.mp3": "83ba39a71f16",
    "audio/se-mb-p-whirl.mp3": "50e1b26c2b08",
    "audio/se-mb-p-windup.mp3": "39c151ef4c89",
    "audio/se-mb-p-wing.mp3": "aa4c2e606e8a",
    "audio/se-mb-p-write.mp3": "7a3e70caf180",
    "audio/se-mb-p-zap-run.mp3": "e65a108051b1",
    "audio/se-mb-p-zap.mp3": "64434bd1044a",
    "audio/se-mb-ray-burst.mp3": "9338f6c569f6",
    "audio/se-mb-ray-fade.mp3": "cef43a61139c",
    "audio/se-mb-ray-hit-m1.mp3": "55daa06c440c",
    "audio/se-mb-ray-hit-m2.mp3": "16f7d2a42abd",
    "audio/se-mb-ray-hit-m3.mp3": "2ebd5263f896",
    "audio/se-mb-ray-tick-1.mp3": "d648a8a71cd8",
    "audio/se-mb-ray-tick-2.mp3": "2ebe9567d194",
    "audio/se-mb-ray-tick-3.mp3": "34a34231ba35",
    "audio/se-mb-smash-dash.mp3": "0125f36f916d",
    "audio/se-mb-smash-gather.mp3": "8e9cf0e9a12e",
    "audio/se-mb-step-mochi.mp3": "78740187a74c",
    "audio/se-mb-step-rock-1.mp3": "554f0472ede2",
    "audio/se-mb-step-rock-2.mp3": "1889f08ceb0a",
    "audio/se-mb-v-c-paws.mp3": "a583087db48d",
    "audio/se-mb-w-3.mp3": "b78e69aed046",
    "audio/se-mb-x-ark-cross.mp3": "8862dd6558f9",
    "audio/se-mb-x-ark-dawn.mp3": "afb8c278c5ad",
    "audio/se-mb-x-ark-reborn.mp3": "bb0fd30eda89",
    "audio/se-mb-x-ark-spear.mp3": "d9f6a3fc47f7",
    "audio/se-mb-x-eik-ice.mp3": "44f183e4bdba",
    "audio/se-mb-x-eik-mankai.mp3": "ed1b4777f0ad",
    "audio/se-mb-x-eik-split.mp3": "954164dfba12",
    "audio/se-mb-x-eik-storm.mp3": "d07a086bbec0",
    "audio/se-mb-x-gho-gulp.mp3": "1755ddc6165e",
    "audio/se-mb-x-gho-jackpot.mp3": "b9456d1d97f3",
    "audio/se-mb-x-gho-rainbow.mp3": "7ac3ac48762a",
    "audio/se-mb-x-gho-shadowbird.mp3": "680d9ca5d17d",
    "audio/se-mb-x-gho-skullbite.mp3": "2d736cd5e982",
    "audio/se-mb-x-gho-star.mp3": "c6e3087ba75a",
    "audio/se-mb-x-gho-wheel.mp3": "b2630710b794",
    "audio/se-mb-x-gol-hand.mp3": "08c887366cce",
    "audio/se-mb-x-gol-quake.mp3": "05c8249ed63a",
    "audio/se-mb-x-gol-twister.mp3": "68f2695848ab",
    "audio/se-mb-x-ham-ankei.mp3": "b28a4ea61eee",
    "audio/se-mb-x-ham-ryu-down.mp3": "d4ce6e17e18a",
    "audio/se-mb-x-ham-ryu-up.mp3": "950ac2c90428",
    "audio/se-mb-x-ham-shun.mp3": "c42199a582f6",
    "audio/se-mb-x-ham-star.mp3": "fd986dee1ddb",
    "audio/se-mb-x-ham-taihou.mp3": "a02dd8cb1b86",
    "audio/se-mb-x-ill-arrow.mp3": "27569f7f3264",
    "audio/se-mb-x-ill-claw.mp3": "34fb91acd55c",
    "audio/se-mb-x-ill-end.mp3": "487f2a507250",
    "audio/se-mb-x-ill-gold.mp3": "102efdcf8e4f",
    "audio/se-mb-x-ill-great.mp3": "0368a49e697f",
    "audio/se-mb-x-ill-moon.mp3": "d5bb0962c5b3",
    "audio/se-mb-x-ill-nova.mp3": "a4eb68ecc933",
    "audio/se-mb-x-ill-swords.mp3": "a29a1023a6bc",
    "audio/se-mb-x-ken-pop.mp3": "e52410067ff9",
    "audio/se-mb-x-ken-ring.mp3": "b28a07bb26cd",
    "audio/se-mb-x-ken-star.mp3": "4d20ae20c4ea",
    "audio/se-mb-x-kur-book.mp3": "e5f3eed2d0a6",
    "audio/se-mb-x-kur-gate.mp3": "7df78535150b",
    "audio/se-mb-x-kur-kuroon.mp3": "9aa1a5a8aecf",
    "audio/se-mb-x-kur-nightmare.mp3": "337dc0414a63",
    "audio/se-mb-x-kur-pages.mp3": "bc026a2f0705",
    "audio/se-mb-x-kur-yuki.mp3": "02131909b887",
    "audio/se-mb-x-kyu-eye.mp3": "06263ec0e9a9",
    "audio/se-mb-x-kyu-fox.mp3": "e4ceb99b0d0a",
    "audio/se-mb-x-kyu-inferno.mp3": "a25a6590cdb6",
    "audio/se-mb-x-kyu-soap.mp3": "87da6942c6c5",
    "audio/se-mb-x-kyu-tornado.mp3": "2dbabb797204",
    "audio/se-mb-x-mel-cake.mp3": "b11dfdf2bb23",
    "audio/se-mb-x-mel-chord.mp3": "68fff8e5bbd5",
    "audio/se-mb-x-mel-hanabi.mp3": "b18f81e1ba38",
    "audio/se-mb-x-mel-pink.mp3": "5bbeb076cff0",
    "audio/se-mb-x-moc-giant.mp3": "9ac3b7c9f2c6",
    "audio/se-mb-x-moc-palm.mp3": "47f419783102",
    "audio/se-mb-x-moc-yozakura.mp3": "b286060535b8",
    "audio/se-mb-x-mon-break.mp3": "e75a828ca6be",
    "audio/se-mb-x-mon-gate.mp3": "11643fb0ced7",
    "audio/se-mb-x-mon-inf.mp3": "8de5e5a53a13",
    "audio/se-mb-x-mon-sky.mp3": "16015aa25181",
    "audio/se-mb-x-mon-slab.mp3": "066f736386b6",
    "audio/se-mb-x-mon-voice.mp3": "c4ec16302790",
    "audio/se-mb-x-pan-cross.mp3": "ee56fd03a04a",
    "audio/se-mb-x-pan-dome.mp3": "60962f76ddcc",
    "audio/se-mb-x-pan-ito.mp3": "9fa1eb642717",
    "audio/se-mb-x-pan-kuroi.mp3": "2f274657fa7c",
    "audio/se-mb-x-pan-nova.mp3": "6891d7ca7f5c",
    "audio/se-mb-x-pan-pillar.mp3": "54f80ca8c1f2",
    "audio/se-mb-x-pan-split.mp3": "eb8ada415ff7",
    "audio/se-mb-x-pan-thunder.mp3": "dd0268e7af94",
    "audio/se-mb-x-pix-astral.mp3": "549c795fa33a",
    "audio/se-mb-x-pix-bang.mp3": "3e1a34a14922",
    "audio/se-mb-x-pix-beam.mp3": "d384837f7970",
    "audio/se-mb-x-pix-pillars.mp3": "ff69a6303f8f",
    "audio/se-mb-x-pla-blue.mp3": "e438cf03f1cf",
    "audio/se-mb-x-pla-death.mp3": "fe8e7913dbdf",
    "audio/se-mb-x-pla-tornado.mp3": "2377d54540f8",
    "audio/se-mb-x-sue-erupt.mp3": "798bcf775b63",
    "audio/se-mb-x-sue-love.mp3": "0f4b38714eb0",
    "audio/se-mb-x-sue-rewind.mp3": "f2df49f3db4c",
    "audio/se-mb-x-sue-slam.mp3": "a61beb36a9b9",
    "audio/se-mb-x-sue-song.mp3": "a6b227195502",
    "audio/se-mb-x-tig-3bolt.mp3": "564d1f5d10f2",
    "audio/se-mb-x-tig-boost.mp3": "5f8d0460ed5b",
    "audio/se-mb-x-tig-iceking.mp3": "41eb34e3552a",
    "audio/se-mb-x-tig-sky.mp3": "daf8fdd72a76",
    "audio/se-mb-x-tig-struck.mp3": "0e34f9e86487",
    "audio/se-mb-x-tig-wolf-rise.mp3": "bf2d197b43a2",
    "audio/se-mb-x-tig-wolf-roar.mp3": "ec65097d2156",
    "audio/se-mb-x-tig-wolf-tear.mp3": "4371eb6b384a",
    "audio/se-mb-x-und-dome.mp3": "abacb4ec38bd",
    "audio/se-mb-x-und-wall.mp3": "940a4c3f0988",
    "audio/se-mb-x-und-white.mp3": "cd6cb326dcee",
    "audio/se-mb-x-ygg-comet.mp3": "ebee52341163",
    "audio/se-mb-x-ygg-fruit.mp3": "fbde0b7f1041",
    "audio/se-mb-x-ygg-rice.mp3": "a89429f21107",
    "audio/se-mb-x-ygg-tree.mp3": "b8e415d0c8aa",
    "audio/se-mb-x-ygg-wings.mp3": "aee8feed7cc0",
    "audio/se-mb-x-zan-boom.mp3": "c442ff9f1975",
    "audio/se-mb-x-zan-gold.mp3": "5c603ee03a32",
    "audio/se-mb-x-zan-meteor.mp3": "69f4400b6757",
    "audio/se-mb-x-zan-slam.mp3": "27f6ac4a9bd2",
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
    "audio/se-rt-dye.mp3": "c35a3855d2e2",
    "audio/se-rt-enh-line-2.mp3": "3be1f7b2ead9",
    "audio/se-rt-enh-line-3.mp3": "91c5c7f70850",
    "audio/se-rt-enh-line-4.mp3": "5cc172c3e374",
    "audio/se-rt-enh-line.mp3": "2c29d77d9e1b",
    "audio/se-rt-enh.mp3": "0ff488a5dedb",
    "audio/se-rt-fusion.mp3": "228abb6d38c8",
    "audio/se-rt-limit.mp3": "44d04d2c3883",
    "audio/se-rt-limit2.mp3": "b360992c5d78",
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
    "audio/se-sea-heal.mp3": "692f023c8eac",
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
    "audio/se-su-levelup-s-2.mp3": "564f3185f09b",
    "audio/se-su-levelup-s-3.mp3": "cd38389cc437",
    "audio/se-su-levelup-s-4.mp3": "d6fb8c35e616",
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
    "audio/se-ui-back.mp3": "64c38d205385",
    "audio/se-ui-buy.mp3": "1fc5662c8d67",
    "audio/se-ui-close.mp3": "bd9ef16a6995",
    "audio/se-ui-decide.mp3": "269a24374c67",
    "audio/se-ui-error.mp3": "c512367e20f6",
    "audio/se-ui-go.mp3": "30edc6e33a79",
    "audio/se-ui-off.mp3": "9b23c7ad0a7e",
    "audio/se-ui-on.mp3": "f7670f749449",
    "audio/se-ui-open.mp3": "199f4bed3214",
    "audio/se-ui-tab.mp3": "3b5f69790134",
    "audio/se-ui-tap.mp3": "33909f971cc0",
    "audio/se-x-beat-boss.mp3": "d3882bba73b9",
    "audio/se-x-beat-chest.mp3": "4551adb01f5a",
    "audio/se-x-beat-copper.mp3": "2a749d32dcd9",
    "audio/se-x-beat-count.mp3": "61320ffc0ff9",
    "audio/se-x-beat-gold.mp3": "7c89233cfb56",
    "audio/se-x-beat-rainbow.mp3": "870e80f0a478",
    "audio/se-x-beat-silver.mp3": "1c644b6568a5",
    "audio/se-x-beat-stop.mp3": "46e685748448",
    "audio/se-x-beat-wood.mp3": "452e4ee177c9",
    "audio/se-x-festival-learn.mp3": "50fb3da10352",
    "audio/se-x-festival-scroll.mp3": "70dd688fe5fc",
    "audio/se-x-forge-done.mp3": "039da0bd8919",
    "audio/se-x-forge-engrave.mp3": "3e229f53e7c1",
    "audio/se-x-forge-heat.mp3": "ab6a1b195a43",
    "audio/se-x-forge-heavy.mp3": "b4073d261d35",
    "audio/se-x-forge-light.mp3": "5bd8d509f674",
    "audio/se-x-forge-medium.mp3": "316b2769a88e",
    "audio/se-x-forge-quench.mp3": "62971bf81930",
    "audio/se-x-forge-special.mp3": "d6c56281622f",
    "audio/se-x-maze-bag.mp3": "95eebddf4aa4",
    "audio/se-x-maze-black.mp3": "3320ae817ecd",
    "audio/se-x-maze-crystal.mp3": "f79fd77cfbe3",
    "audio/se-x-maze-gate.mp3": "2af036e342ae",
    "audio/se-x-maze-iron.mp3": "19b5b63e4d72",
    "audio/se-x-maze-keeper.mp3": "1acca71cb99f",
    "audio/se-x-maze-leaves.mp3": "4d683959ec5f",
    "audio/se-x-maze-shop.mp3": "bb6df7ccb7f2",
    "audio/se-x-maze-stairs.mp3": "9769fa6f7795",
    "audio/se-x-weapon-bow.mp3": "ec003b24d0b9",
    "audio/se-x-weapon-cannon.mp3": "c3dea90f207b",
    "audio/se-x-weapon-combo.mp3": "37290dd2472f",
    "audio/se-x-weapon-fan.mp3": "d8a06865cfcd",
    "audio/se-x-weapon-flag.mp3": "09986b93c7be",
    "audio/se-x-weapon-mirror.mp3": "838acc54e833",
    "audio/se-x-weapon-tome.mp3": "74b9be85356d",
    "audio/se-x-weapon-whip.mp3": "eec13ce2ef34",
    "audio/se-xm-drop.mp3": "e5fd51ad53ce",
    "audio/se-xm-good.mp3": "8d605df59f93",
    "audio/se-xm-hit1.mp3": "e4d3cb888f76",
    "audio/se-xm-hit2.mp3": "4a5b96312063",
    "audio/se-xm-hit3.mp3": "fd32f1c1db61",
    "audio/se-xm-in.mp3": "8bccbe2252cd",
    "audio/se-xm-keep.mp3": "c18931cc89e9",
    "audio/se-xm-off.mp3": "b101a0efc238",
    "audio/se-xm-open-s.mp3": "0b68ceac19a6",
    "audio/se-xm-open.mp3": "6a239aaa7968",
    "audio/se-xm-pick.mp3": "82605ab4ca29",
    "audio/se-xm-shake.mp3": "af4a23f95cd8",
    "audio/se-xm-stat1.mp3": "789e01d46658",
    "audio/se-xm-stat2.mp3": "b9832340b344",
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
  // ビートクエスト専用の音量(2026-12-29 社長 r1226-414「ビークエ独自の設定をいじったら変えられるように」)。{ own:{ bgm, amb }, songs:{ 戦いの曲のid: そろえる dB }, rise }。null(ゲームに合わせる・ビートクエストの外)なら、ほかの画面と同じ大きさ。
  //   100 までは、ゲームの設定とまったく同じ式(専用にした瞬間に大きさが変わらない)。曲だけは QUEST_BGM_MAX まで上げられ、100 より上はなめらかに伸びて、いちばん上で 0.65(技を選ぶ間の戦いの曲は 1.0 × そろえる分)になる。
  //   技が当たる間(戦いの曲が鳴っていて、技を選ぶ画面ではない時)は、音割れしないよう、効果音と曲を足して 1 を超える時だけ、曲を 0.65×-8dB・効果音を 0.75 まで下げる。見張り: tools/mode/beat-quest-battle-loud-check.js
  const QUEST_BGM_MAX = 120;
  let questMix = null, questChoosing = false;
  const questEven = (track) => { const db = questMix && !nvVol && track ? questMix.songs[track.id] : null; return Number.isFinite(db) ? Math.pow(10, db / 20) : null; };
  const questLift = (track) => {
    if (!questMix || nvVol || bgmVolumePct <= 100) return 1;
    const even = questEven(track), top = even !== null && questChoosing ? even : 0.65;
    return Math.pow(top / _bgmGain(100), Math.min(1, (bgmVolumePct - 100) / (QUEST_BGM_MAX - 100)));
  };
  const questSong = (track) => _bgmGain(bgmVolumePct) * questLift(track);
  const questHit = (track) => (questEven(track) !== null && !questChoosing);
  const questSongCut = (track) => { if (!questHit(track)) return 1; const song = questSong(track), room = Math.max(0.65 * Math.pow(10, -8 / 20) * questEven(track), 1 - _gainFromPct(seVolumePct)); return song > room ? room / song : 1; };
  const questSe = () => { const se = _gainFromPct(seVolumePct), track = questMix ? resolveTrack(currentKey) : null; return questHit(track) ? Math.min(se, Math.max(0.75, 1 - questSong(track))) : se; };
  const nvBgmBase = () => (nvVol ? (bgmVolumePct > 0 ? _bgmGain(100) : 0) : _bgmGain(bgmVolumePct));
  const nvSeBase = () => (nvVol ? (seVolumePct > 0 ? _gainFromPct(100) : 0) : questMix ? questSe() : _gainFromPct(seVolumePct));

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
      // 取り上げられていた音が返って、出口がひとりでに動き出した時は、鳴らし損ねた曲を頼み直す
      const made = audioCtx;
      try { made.addEventListener('statechange', () => { if (made === audioCtx && made.state === 'running') retryMissedBgm(); }); } catch (e) {}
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
  // 触った時の作り直しは、1回のタップで1回まで(1回のタップで pointerup・touchend・click の3つが来る。2026-12-26 ミハリ36)
  let tapRebuildAt = 0;
  const rebuildOnTap = () => { if (Date.now() - tapRebuildAt < 1500) return false; tapRebuildAt = Date.now(); rebuildAudioCtx(); return true; };
  let tapClockAt = 0; // 触った時に、出口の時計を最後に確かめた時刻
  let questAudioEpoch = 0, questAudioNeedsClock = false, questAudioWait = null;
  let healOnGesture = false;   // 表へ戻ったあとの確かめで、出口が直らなかった印。次のタップで作り直す(r1115-205)
  // ★指を離した処理の中で、曲と効果音の出口の時計が、前に離した時から本当に進んだかを見る。進んでいなければ、その場で作り直す(2026-12-27 社長の iPhone「開いてから音がずっと出ない」)。
  //   前は、触ってから1秒ほどあとのタイマーの中で作り直していた。iPhone は、押した処理の外で作った出口を鳴らさないので、何度押しても戻らないことがあった。
  //   効果音の出口は、死んでいても作り直していなかった。
  //   作り直しても戻らない端末で、押すたびに作り直して重くならないよう、4回続けてだめなら20秒に1回にする
  const OUTLET_MIN_MS = 500, OUTLET_TRIES = 4, OUTLET_REST_MS = 20000;
  const outletWatch = () => ({ raw: null, at: 0, time: 0, seen: false, bad: 0, triedAt: 0 });
  const mainWatch = outletWatch(), toneWatch = outletWatch();
  // 作り直してよい回か。よければ1回と数える。曲の出口を作り直す道は、どれもここを通す(どれか1つでも通さないと、押すたびに作り直して重くなる・2026-12-27 ミハリの指摘)
  const outletMayRebuild = (w) => {
    const now = Date.now();
    if (w.bad >= OUTLET_TRIES && now - w.triedAt < OUTLET_REST_MS) return false;
    w.bad++; w.triedAt = now; return true;
  };
  // 画面を隠した・戻った時。隠れていた時間は「時計が進んでいるはずの時間」に数えない(元気な出口を作り直してしまう)。戻ったあとの1回目は、休みの間でも作り直してよい
  const outletForget = () => { for (const w of [mainWatch, toneWatch]) { w.raw = null; w.triedAt = 0; } };
  // 出口が死んでいて、いま作り直してよいなら true。raw が替わっていれば、印を付け直すだけ
  const outletDead = (w, raw) => {
    const now = Date.now();
    // 印を付けてから、ほかの処理が1度は回った事(seen)も見る。画面の組み立てで止まっていただけの端末では、時計もまだ動き出していないので、死んでいるとみなさない
    const mark = () => { w.raw = raw; w.at = now; w.time = raw.currentTime; w.seen = false; setTimeout(() => { if (w.raw === raw && w.at === now) w.seen = true; }, OUTLET_MIN_MS); };
    if (w.raw !== raw) { mark(); return false; }
    const elapsed = now - w.at;
    if (elapsed < OUTLET_MIN_MS || !w.seen) return false;
    if (raw.currentTime - w.time >= (Math.min(elapsed, 3000) / 1000) * 0.2) { w.bad = 0; mark(); return false; }
    return outletMayRebuild(w);
  };
  // 出口が死んでいた時だけ残す足あと(端末の中だけ・新しい8件)。次に同じ事が起きた時に、どの出口が・どんな状態で・作り直して戻ったかを見分ける。
  // 中身は、時刻・ゲームの版・出口の状態と時計・作り直した回数・端末の名乗り(ブラウザの版)。名前や ID は入れない
  const OUTLET_LOG_KEY = 'mh_audio_outlet_log_v1', OUTLET_LOG_MAX = 8;
  const outletSnap = () => { const one = (c) => (c ? `${c.state}/${Math.round(c.currentTime * 100) / 100}/${Math.round(Number(c.sampleRate) || 0)}` : 'none'); return { bgm: one(audioCtx), se: one(toneRaw()) }; };
  const readOutletLog = () => { try { const v = JSON.parse(localStorage.getItem(OUTLET_LOG_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && Number.isFinite(x.at)).slice(-OUTLET_LOG_MAX) : []; } catch (e) { return []; } };
  const noteOutlet = (which) => {
    try {
      const app = (typeof navigator !== 'undefined' && navigator.standalone === true) || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
      const entry = { at: Date.now(), which, up: Math.round(performance.now() / 1000), app: !!app, build: typeof BUILD_DATE !== 'undefined' ? String(BUILD_DATE) : '', before: outletSnap(), tries: (which === 'se' ? toneWatch : mainWatch).bad, ua: String(navigator.userAgent || '').slice(0, 200) };
      const save = () => { try { localStorage.setItem(OUTLET_LOG_KEY, JSON.stringify([...readOutletLog().filter((x) => !(x.at === entry.at && x.which === which)), entry].slice(-OUTLET_LOG_MAX))); } catch (e) {} };
      save(); setTimeout(() => { entry.after = outletSnap(); save(); }, 1500); // 作り直して時計が進んだか
    } catch (e) {}
  };
  const toneRaw = () => { try { return Tone && Tone.getContext ? Tone.getContext().rawContext : null; } catch (e) { return null; } };
  let toneRebuildCount = 0;
  // 効果音の出口(Tone の音の世界)を新しくする。効果音はその都度いまの出口で作るので、口さえ替えれば次の音から鳴る。押した処理の中から、待たずに呼ぶ
  const rebuildTone = () => {
    if (!Tone || !ready || !Tone.Context || !Tone.setContext) return false;
    const old = toneRaw();
    try {
      if (uiSeLast) uiSeLast = null;
      if (nvAmb.stop) { try { nvAmb.stop(); } catch (e) {} } nvAmb = { kind: 'none', stop: null };
      Tone.setContext(new Tone.Context({ latencyHint: 'interactive' }));
      nvAmbBus = null; nvClockBus = null; nvTrimNodes.clear(); Object.keys(nvMeters).forEach((k) => { delete nvMeters[k]; });
      buildToneBuses(); toneRebuildCount++;
      started = false;
      Promise.resolve(Tone.start()).then(() => { started = true; nvAmbientResume(); }, () => {}); // 環境音は、いま頼まれている物を鳴らし直す(待つ間に止められていたら、鳴らさない)
    } catch (e) { return false; }
    try { if (old && old.state !== 'closed') { const p = old.close(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
    return true;
  };
  // 指を離した時に呼ぶ。演奏・試聴の間は触らない(譜面とずれる)。true なら曲の出口を作り直した
  const checkOutlets = () => {
    if (!enabled || pageHidden || activeRhythmGains.size || questAudioWait?.current()) { mainWatch.raw = toneWatch.raw = null; return false; }
    const tone = ready ? toneRaw() : null;
    if (tone) { if (outletDead(toneWatch, tone)) { if (rebuildTone()) { noteOutlet('se'); toneWatch.raw = null; } } else if (tone.state !== 'running') { try { const p = Tone.start(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } }
    const main = audioCtx; let rebuilt = false;
    if (main && outletDead(mainWatch, main)) { noteOutlet('bgm'); healOnGesture = false; tapRebuildAt = 0; rebuilt = rebuildOnTap(); }
    // 作り直した出口も、次に離した時に確かめる
    const next = ready ? toneRaw() : null; if (next && toneWatch.raw !== next) outletDead(toneWatch, next);
    if (audioCtx && mainWatch.raw !== audioCtx) outletDead(mainWatch, audioCtx);
    return rebuilt;
  };
  const bindResumeOnGesture = () => {
    if (resumeOnGestureBound || typeof document === 'undefined') return;
    resumeOnGestureBound = true;
    const onGesture = (e) => {
      if (e && ['pointerup', 'touchend', 'click', 'keydown'].includes(e.type)) { try { if (checkOutlets()) return; } catch (err) {} }
      const ctx = audioCtx;
      if (!ctx) return;
      // 表へ戻ったあと、時計が止まっていた/起こせなかった出口は、このタップで作り直す(2026-11-15 r1115-205 社長「ゲームからタスク変えて戻ったら音が消えた」)。
      //   iOS は裏から戻ると出口が interrupted のまま、または running なのに時計が止まって無音になり、resume() では戻らないことがある
      if (questAudioWait?.current()) { resumeAudioCtxNoWait(); return; }
      // 指を置いただけの合図では作り直さない。iPhone は指を離すまで音を許さないことがある(2026-12-27)
      const pressing = !!e && (e.type === 'pointerdown' || e.type === 'touchstart');
      if (healOnGesture && !(pressing && iosDevice()) && !activeRhythmGains.size && enabled && !pageHidden && outletMayRebuild(mainWatch)) { healOnGesture = false; tapRebuildAt = 0; rebuildOnTap(); return; }
      if (ctx.state === 'running') {
        if (missedKey && !activeRhythmGains.size) retryMissedBgm(true); // 取れなかった曲は、触った時に頼み直す
        // 画面を出したままでも、ほかのアプリがマイクを使い始めた時などに、running のまま時計だけ止まることがある。
        // 触った時に(3秒に1回まで)時計が進んでいるかを確かめ、止まっていたら作り直す。演奏中は確かめない(2026-12-26)
        if (pressing && !activeRhythmGains.size && enabled && !pageHidden && !returnHealTimer && Date.now() - tapClockAt > 3000) { tapClockAt = Date.now(); healAfterReturn(); }
        return;
      }
      // iOS が音を取り上げたまま(interrupted)で、指を置いた時の resume でも戻らなければ、指を離した合図の中で作り直す。次のタップまで待たせない(2026-12-26)
      if (!pressing && ctx.state === 'interrupted' && !activeRhythmGains.size && enabled && !pageHidden && Date.now() - tapRebuildAt >= 1500 && outletMayRebuild(mainWatch) && rebuildOnTap()) return;
      let done = null;
      try { done = ctx.resume(); } catch (e) {}
      let once = false;
      const after = () => {
        if (once) return; once = true;
        ctxTimeMark = null;
        // タップで起こしても動かない(iOS の interrupted のまま・resume が返ってこない)ときは、作り直す。演奏中の曲があるときは作り直さない(譜面とずれる)。
        // 指を置いただけの合図では作り直さない(iPhone は指を離すまで音を許さないことがある。押している間に作り直すと、出口がまた閉じた所からになる)
        if (!pressing && !questAudioWait?.current() && audioCtx === ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !activeRhythmGains.size && enabled && !pageHidden) {
          // ここは押した処理の外。iPhone は、ここで作った出口を鳴らさないので、次に指を離した時に作り直す(2026-12-27)
          if (iosDevice()) healOnGesture = true; else if (Date.now() - tapRebuildAt >= 1500 && outletMayRebuild(mainWatch)) rebuildOnTap();
          return;
        }
        if (audioCtx && audioCtx.state === 'running' && enabled && !pageHidden && currentKey && !bgmSource && !jingleSource && !previewSource) playBGM(currentKey);
      };
      if (done && done.then) { done.then(after, after); setTimeout(after, 800); } else setTimeout(after, 0);
    };
    // 指を離した合図(pointerup・touchend)でも起こす。ボタンでない所(扉の絵の上など)を押した時、iPhone では click が来ないことがある(2026-12-26)
    ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'click', 'keydown'].forEach(type => {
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
  // 届いた中身を読む。少しでも届くたびに alive を呼ぶ(呼ぶ側の「何も届かない時間」の数え直し)
  // note … どこまで届いたかの控え(MH_LOAD_PROGRESS)へ書く。曲の一部だけを読む時は渡さない
  const readAudioBody = async (res, ac, alive, rest, note = () => {}) => {
    const reader = ac && res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
    // 届き方を見られない端末では、中身が届き終わるまで切らずに待つ(8秒の窓から戻れる)
    if (!reader) { rest(); return await res.arrayBuffer(); }
    // 置き場は1つだけ作り、届いた分を書き足す(細切れをためてからつなぐと、終わりに2曲ぶんのメモリが要る)
    const size = Number(res.headers && res.headers.get && res.headers.get('content-length'));
    let buf = new Uint8Array(size > 0 ? size : 1048576), n = 0;
    note(0, size);
    for (;;) {
      alive();
      const { done, value } = await reader.read();
      if (done) break;
      if (n + value.length > buf.length) { const more = new Uint8Array(Math.max(buf.length * 2, n + value.length)); more.set(buf.subarray(0, n)); buf = more; }
      buf.set(value, n); n += value.length;
      note(n, size);
    }
    return n === buf.length ? buf.buffer : buf.slice(0, n).buffer;
  };
  // 音源の中身を取る口はここだけ。先に Supabase の置き場(13-asset-source.jsx)、だめなら今までどおり GitHub Pages の同じファイル
  // signal … 呼ぶ側の取りやめ(場面の曲を替えた時など)
  const fetchAudioBytes = async (url, signal) => {
    const far = typeof MH_ASSET_NET !== 'undefined' ? await MH_ASSET_NET.fetchBytes(url, AUDIO_CACHE_KEYS[url]) : null;
    if (far) return far;
    if (typeof MH_LOAD_PROGRESS !== 'undefined') MH_LOAD_PROGRESS.drop(url); // 前に読み終えた時の数字を、返事が来るまで見せない
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    let timer = 0;
    const quit = () => { if (ac) ac.abort(); };
    if (signal) { if (signal.aborted) quit(); else signal.addEventListener('abort', quit, { once: true }); }
    const alive = () => { clearTimeout(timer); if (ac) timer = setTimeout(() => ac.abort(), AUDIO_STALL_MS); };
    alive();
    try {
      const get = (cache) => fetch(audioUrlWithKey(url), ac ? { cache, signal: ac.signal } : { cache });
      let res = await get('force-cache');
      if (res.status === 404) res = await get('reload'); // 前に受けた 404 を、ブラウザが覚えていることがある(公開物から外した曲を戻した時に鳴るように)
      if (!res.ok) throw new Error(`audio fetch failed: ${res.status}`);
      return await readAudioBody(res, ac, alive, () => clearTimeout(timer), (got, size) => { if (typeof MH_LOAD_PROGRESS !== 'undefined') MH_LOAD_PROGRESS.set(url, got, size); });
    } catch (e) { if (typeof MH_LOAD_PROGRESS !== 'undefined') MH_LOAD_PROGRESS.drop(url); throw e; } finally { clearTimeout(timer); if (signal) signal.removeEventListener('abort', quit); }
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
      if ((!data || sceneBgm) && bytes.byteLength >= minSec * 900) {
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
  // 挿入歌は前の音だけを別の音量で下げる。早送り・非表示・退出では余韻も止める。
  let insertTail = null;
  const stopInsertTail = () => {
    if (!insertTail) return;
    clearTimeout(insertTail.timer);
    stopSource(insertTail.source);
    insertTail.out.disconnect();
    insertTail = null;
  };
  const insertOutput = (ctx,track,source) => {
    if (!track.insertSong) return bgmGain;
    const out = ctx.createGain();
    out.connect(bgmGain);
    source.insertOut = out;
    return out;
  };
  const stopOthers = () => { stopInsertTail(); stopSource(bgmSource); bgmSource = null; bgmSourceKey = null; };
  // 次の歌を鳴らせる所まで前の歌を残し、切り替えの瞬間から重ねる。
  const replaceBgmSource = (ctx, track) => {
    if (!bgmSource?.insertOut || !track.insertSong) return stopOthers();
    stopInsertTail();
    const source = bgmSource, out = source.insertOut, at = ctx.currentTime;
    out.gain.cancelScheduledValues(at);
    out.gain.setValueAtTime(out.gain.value,at);
    out.gain.linearRampToValueAtTime(0,at+.4);
    insertTail = {source,out,timer:setTimeout(stopInsertTail,420)};
    bgmSource = null; bgmSourceKey = null;
  };
  const resolveTrack = key => BGM_TRACK_BY_ID[key] || BGM_TRACK_BY_KEY[key] || null;
  const safeTrackGain = track => Math.max(0, Math.min(1.25, Number.isFinite(track?.gain) ? track.gain : 1));
  // ★fadeToBGM で下げている途中でも、次の曲を鳴らすときは予定を消してから音量を戻す(0のまま止まらないように)
  // 特別編(79-xmas-special.jsx)を開いている間だけ渡される、曲ごとの決め { 曲のid: [大きさの上げ下げ dB, 飛ばす頭の無音 秒(無ければ共通の BGM_HEAD_SKIP_SEC)] }。null なら今までどおり
  let bgmScene = null;
  const sceneTune = track => (bgmScene && track && bgmScene[track.id]) || null;
  const sceneGain = track => { const tune = sceneTune(track); return tune ? Math.pow(10, tune[0] / 20) : questLift(track) * questSongCut(track); };
  const headSkipOf = track => sceneTune(track)?.[1] ?? BGM_HEAD_SKIP_SEC[track.id] ?? 0;
  // 場面の決めの3つ目 { end:終わりの秒, fade:終わりを小さくする秒, out:早く読み終えた時に小さくする秒, under:下に敷く場所の音との差 dB, lift:[出だしを上げる dB, ここまで, ここで元の大きさ] } がある曲は、
  // 輪にせず1回だけ流す(歌の途中から頭へ戻らない。2026-12-25 r1223-696)。終わったら、同じ曲を頼まれている間は鳴らし直さない。
  // 画面を隠す・音を切るで止めた時は、止めた所から続ける。ほかの曲へ移ったら忘れる。大きさの動きは曲専用の口で付け、bgmGain(音量の設定・場面の決め)とは混ぜない
  const onceOf = track => sceneTune(track)?.[2] || null;
  let onceRun = null; // { id, pos:次に鳴らす秒, done:終わりまで流した }
  const onceFor = track => { const plan = onceOf(track); if (!plan) return null; if (!onceRun || onceRun.id !== track.id) onceRun = { id: track.id, pos: headSkipOf(track), done: false }; return { plan, run: onceRun }; };
  // start(口) … 曲を口へつないで鳴らし始め、鳴り始める ctx の時刻を返す。halt … 曲を止める
  const playSceneOnce = (ctx, track, { plan, run }, start, halt) => {
    const from = run.pos, out = ctx.createGain(); out.connect(bgmGain);
    let timer = null, t0 = null;
    const holder = { buffer: null, onended: null, disconnect: () => { try { out.disconnect(); } catch (e) {} },
      stop: () => { clearTimeout(timer); if (t0 !== null && !run.done) run.pos = Math.max(from, Math.min(plan.end, from + ctx.currentTime - t0)); halt(); } };
    if (track.insertSong) holder.insertOut = out;
    bgmSource = holder; bgmSourceKey = bgmSoundId = track.id;
    t0 = start(out);
    if (t0 === false || t0 === null) { t0 = null; stopOthers(); return; }
    const [liftDb, liftTo, liftOff] = plan.lift || [0, 0, 0], up = Math.pow(10, liftDb / 20), at = sec => t0 + sec - from;
    const level = sec => (sec < liftTo ? up : sec < liftOff ? up + (1 - up) * (sec - liftTo) / (liftOff - liftTo) : 1) * Math.max(0, Math.min(1, (plan.end - sec) / plan.fade));
    out.gain.setValueAtTime(level(from), t0);
    [liftTo, liftOff, plan.end - plan.fade, plan.end].forEach(sec => { if (sec > from) out.gain.linearRampToValueAtTime(level(sec), at(sec)); });
    // 終わりは音の時計で見る(時計が止まっている間は待つ)
    const finish = () => {
      if (bgmSource !== holder) return;
      const left = at(plan.end) - ctx.currentTime;
      if (left > 0.02) { timer = setTimeout(finish, Math.max(50, left * 1000)); return; }
      run.done = true; stopOthers(); setAmbientUnder(null);
    };
    finish();
  };
  let bgmLowering = false; // fadeToBGM・fadeOutBGM で、いまの曲を下げている途中か
  const applyTrackGain = track => { if (bgmGain) { try { bgmGain.gain.cancelScheduledValues(0); } catch (e) {}
    const even = questEven(track); // 専用の音量で、戦いの曲をそろえて上げる時だけ、上限がその曲のそろえる分になる
    bgmGain.gain.value = even > 1 ? Math.min(even, nvBgmBase() * safeTrackGain(track) * sceneGain(track)) : Math.min(1, nvBgmBase() * safeTrackGain(track) * nvScale('bgm') * sceneGain(track)); } bgmLowering = false; if (questMix) nvApplyBuses(); };
  // 鳴っている曲の大きさを、なめらかに決めの大きさへ戻す
  const easeTrackGain = (track, seconds = 0.4) => {
    if (!bgmGain || !audioCtx) return;
    const from = bgmGain.gain.value;
    applyTrackGain(track);
    const to = bgmGain.gain.value;
    try { const at = audioCtx.currentTime; bgmGain.gain.cancelScheduledValues(at); bgmGain.gain.setValueAtTime(from, at); bgmGain.gain.linearRampToValueAtTime(to, at + seconds); } catch (e) { applyTrackGain(track); }
  };
  // ビートクエスト専用の音量(questMix)を入れる・外す。曲は、ここでは動かさない。場面の曲を決めた後に settleQuestMix を呼び、同じ曲がそのまま続く時だけ、なめらかに合わせる。替わる曲は、鳴り始めから新しい大きさ
  //   専用の音量で入った後の1曲目は、mix.rise 秒(無ければ 0.8秒)かけて 0 から大きくする(ゲームより大きくしている人に、いきなり大きく鳴らさない・r1226-351)
  //   mix.own { bgm, amb } … 曲と環境音の目盛りをこちらに替え、ゲームの目盛りは預かっておいて、外す時に戻す。
  //   効果音の目盛りは、消す決まり(超省エネなど)と一緒に 60-app.jsx が setSeVolume で渡す。つまみを動かした時(songs が同じまま own だけ替わる)は、鳴っている曲にすぐ効かせる
  let questRise = 0, riseEnd = 0, questHeldPct = null;
  const setQuestMix = (mix) => {
    if (questMix === (mix || null)) return;
    const was = questMix, before = bgmVolumePct; questMix = mix || null;
    const same = !!was && !!questMix && was.songs === questMix.songs, own = questMix && questMix.own ? questMix.own : null;
    if (!same) questRise = questMix ? questMix.rise || 0.8 : 0;
    if (own) { if (questHeldPct === null) questHeldPct = bgmVolumePct; bgmVolumePct = own.bgm; } else if (questHeldPct !== null) { bgmVolumePct = questHeldPct; questHeldPct = null; }
    questAmbPct = own ? own.amb : null; nvApplyBuses();
    if (before === bgmVolumePct) return;
    if (bgmVolumePct <= 0) { stopPreview(false); stopOthers(); } else if (before <= 0) { if (enabled && currentKey && !previewKey) playBGM(currentKey); } else if (same && bgmSource && !bgmLowering && !standInLive()) { riseEnd = 0; easeTrackGain(resolveTrack(bgmSoundId), 0.08); }
  };
  const riseTrackGain = (track) => { const sec = questRise; questRise = 0; if (!sec || !bgmGain || !audioCtx) return;
    applyTrackGain(track); const to = bgmGain.gain.value; try { const at = audioCtx.currentTime; bgmGain.gain.cancelScheduledValues(at); bgmGain.gain.value = 0; bgmGain.gain.setValueAtTime(0, at); bgmGain.gain.linearRampToValueAtTime(to, at + sec); riseEnd = at + sec; } catch (e) { bgmGain.gain.value = to; } };
  const settleQuestMix = (seconds = 1.5) => { if (bgmSource && bgmSourceKey && bgmSourceKey === currentKey && !previewSource && !bgmLowering && !standInLive() && !(audioCtx && audioCtx.currentTime < riseEnd)) easeTrackGain(resolveTrack(bgmSourceKey), seconds); };
  // 技を選ぶ画面か(39-beat-quest-battle.jsx)。専用の音量の時だけ、戦いの曲の上限と、音割れを防ぐ下げ方が替わる
  const setQuestChoosing = (on) => { if (questChoosing === !!on) return; questChoosing = !!on; if (!questMix) return; nvApplyBuses(); riseEnd = 0; settleQuestMix(on ? 0.8 : 0.4); }; // riseEnd … だんだん大きくしている途中でも、そこから新しい大きさへ
  const setBgmScene = (scene) => {
    if (bgmScene === (scene || null)) return;
    bgmScene = scene || null;
    if (!scene) {
      stopInsertTail();
      if (resolveTrack(currentKey)?.insertSong) stopBGM();
    }
    // 特別編を閉じたあと、同じ曲がその画面の曲だった時は、いつもの輪で鳴らし直せるようにする
    if (onceRun && !onceOf(resolveTrack(onceRun.id))) { if (bgmSourceKey === onceRun.id) stopOthers(); onceRun = null; }
    if (bgmSource && bgmSourceKey && !previewSource && !bgmLowering) easeTrackGain(resolveTrack(bgmSourceKey));
  };

  const startBgmBuffer = (key, track, buffer, request) => {
    const ctx = getAudioCtx();
    if (!ctx || request !== bgmRequest || key !== currentKey || !enabled || bgmVolumePct <= 0 || pageHidden || jingleSource || previewSource) return;
    if (bgmSource && bgmSourceKey === key) return;
    replaceBgmSource(ctx, track);
    const source = ctx.createBufferSource();
    applyTrackGain(track); riseTrackGain(track);
    const once = !!(bgmOnce && bgmOnce.key === key), scene = once ? null : onceFor(track);
    if (scene) {
      source.buffer = buffer;
      playSceneOnce(ctx, track, scene, (out) => { source.connect(out); const at = ctx.currentTime + 0.02; source.start(at, scene.run.pos); return at; }, () => stopSource(source));
      if (ctx.state !== 'running') resumeAudioCtxNoWait();
      return;
    }
    source.buffer = buffer; source.loop = once ? false : track.loop !== false; source.connect(insertOutput(ctx,track,source));
    // 頭の無音を飛ばす曲(裏で流す時だけ)。試聴のあとは丸ごと解いた音が残っていて、区切らずにここから鳴らす
    const headSkip = once ? 0 : headSkipOf(track);
    if (headSkip) { source.loopStart = headSkip; source.loopEnd = buffer.duration; }
    if (source.loop && track.loopTo > track.loopFrom && track.loopTo < buffer.duration) { source.loopStart = track.loopFrom; source.loopEnd = track.loopTo; } // 途中から途中へ戻る曲
    bgmSource = source; bgmSourceKey = key; bgmSoundId = track.id;
    if (track.id !== key) watchStandIn(key);
    // 止めるとき(stopSource)は onended を外してから止めるので、ここへ来るのは最後まで流れたときだけ
    source.onended = () => {
      if (bgmSource !== source) return;
      bgmSource = null; bgmSourceKey = null;
      const o = bgmOnce;
      if (once && o && o.key === key && currentKey === key) { bgmOnce = null; try { o.onEnd && o.onEnd(); } catch (e) {} }
    };
    try { source.start(0, headSkip); } catch (e) { stopOthers(); return; }
    // 止まったままのAudioContextで鳴らしても無音のままになる。すぐに復帰を試す
    // (失敗しても、次のタップで bindResumeOnGesture が鳴らし直す)
    if (ctx.state !== 'running') resumeAudioCtxNoWait();
  };
  // 長い曲を BGM として流す(2026-11-23 r1119-134 社長「BGMも直す」)。演奏と同じく区切って広げて鳴らす。
  // bgmSource には、止め方(stopSource)が同じになる入れ物を入れる。音量・フェードはこれまでどおり bgmGain で掛かる。
  // 輪にする曲は、終わりの時刻ちょうどに頭の区切りを予約して、すき間なく頭へ戻る
  // 押したらすぐ鳴らしたい曲(起動の扉のタイトルの曲と、入った先の曲)は、待っている間に頭の区切りを解いておく(持つのは1曲・約20秒ぶん)。
  // 押してから解くと、鳴り出しが1秒ほど遅れる(2026-12-24)
  let primedLong = null; // { entry, ctx, wait: 解き終わりを待つ約束, long: 解けた物 }
  const dropPrimedLong = () => { const p = primedLong; primedLong = null; if (p) p.wait.then((long) => { if (long) long.release(); }); };
  const primeBGM = async (key) => {
    const track = resolveTrack(key); if (!track || !await prepareBGM(key, 20000)) return;
    if (primedLong && !primedLong.long) await primedLong.wait; // 先の曲を解いている途中なら、それを使う側を先に通す
    const entry = bgmLongEntry(track.src), ctx = getAudioCtx();
    if (!entry || !ctx || bgmSourceKey === track.id || (primedLong && primedLong.entry === entry && primedLong.ctx === ctx)) return;
    dropPrimedLong();
    const p = primedLong = { entry, ctx, long: null, wait: null };
    p.wait = openLongSong(ctx, entry).then((long) => { p.long = long; return long; }, () => { if (primedLong === p) primedLong = null; return null; });
  };
  const startBgmLong = async (key, track, entry, request) => {
    const ctx = getAudioCtx();
    const unwanted = () => !ctx || ctx !== getAudioCtx() || key !== currentKey || !enabled || bgmVolumePct <= 0 || pageHidden || jingleSource || previewSource;
    const stale = () => request !== bgmRequest || unwanted();
    if (stale() || (bgmSource && bgmSourceKey === key)) return;
    let long = null;
    const primed = primedLong && primedLong.entry === entry && primedLong.ctx === ctx ? primedLong : null;
    if (primed) {
      // 解けていれば待たずに(押した処理の中で)鳴らす。途中なら終わりを待つ。待つ間に頼みが替わったら、解いた物は残しておく
      long = primed.long || await primed.wait;
      if (primedLong === primed) { if (stale() || (bgmSource && bgmSourceKey === key)) return; primedLong = null; } else long = null;
    }
    if (!long) { dropPrimedLong(); try { long = await openLongSong(ctx, entry); } catch (e) { if (!stale() && !(bgmOnce && bgmOnce.key === key)) noteBgmMiss(key); return; } }
    if (stale() || (bgmSource && bgmSourceKey === key) || !bgmGain) { long.release(); return; }
    const once = !!(bgmOnce && bgmOnce.key === key), scene = once ? null : onceFor(track);
    if (scene) {
      try { await long.ready(scene.run.pos); } catch (e) {}
      if (stale() || (bgmSource && bgmSourceKey === key) || !bgmGain || scene.run !== onceRun) { long.release(); return; }
    }
    replaceBgmSource(ctx, track);
    applyTrackGain(track); if (questRise) bgmGain.gain.value = 0;
    if (scene) {
      playSceneOnce(ctx, track, scene, (out) => long.playFrom(scene.run.pos, out, () => {}, { loop: false }), () => long.release());
      if (ctx.state !== 'running') resumeAudioCtxNoWait();
      return;
    }
    const holder = { buffer: null, longSong: long, onended: null, stop: () => long.release(), disconnect: () => {} };
    bgmSource = holder; bgmSourceKey = key; bgmSoundId = track.id;
    if (track.id !== key) watchStandIn(key);
    holder.onended = () => {
      if (bgmSource !== holder) return;
      bgmSource = null; bgmSourceKey = null;
      const o = bgmOnce;
      if (once && o && o.key === key && currentKey === key) { bgmOnce = null; try { o.onEnd && o.onEnd(); } catch (e) {} }
    };
    const headSkip = once ? 0 : headSkipOf(track); // 頭の無音を飛ばす曲(裏で流す時だけ)
    // __mhTestLongBgmFromSec … 検査(tools/audio/long-bgm-chunk-check.js)だけが置く。曲の途中から流して、輪の継ぎ目を待たずに測る
    const fromSec = typeof window !== 'undefined' && Number.isFinite(Number(window.__mhTestLongBgmFromSec)) ? Math.max(0, Math.min(long.duration - 0.5, Number(window.__mhTestLongBgmFromSec))) : headSkip;
    if (fromSec > 0) {
      try { await long.ready(fromSec); } catch (e) {}
      // ここでは頼みの番号(request)を見ない。待つ間に同じ曲をもう1度頼まれると、そちらは「もう鳴っている」と見て降りるので、
      // こちらも番号で降りると、鳴っていないのに bgmSource だけが残り、同じ曲を何度頼んでも無音になる(2026-12-26 社長「タイトルの音が最初は出なくて」)。
      // 止められた・別の曲へ替わった時は bgmSource が替わっている。鳴らさずに終わる時は、必ず bgmSource を空ける
      if (bgmSource !== holder) { long.release(); return; }
      if (unwanted()) { stopOthers(); return; }
    }
    riseTrackGain(track);
    const t0 = long.playFrom(fromSec, insertOutput(ctx,track,holder), () => { const f = holder.onended; if (f) f(); }, { loop: once ? false : track.loop !== false, loopFrom: track.loopTo ? track.loopFrom : headSkip, loopTo: track.loopTo });
    if (t0 === false) { stopOthers(); return; }
    if (ctx.state !== 'running') resumeAudioCtxNoWait();
  };
  // 曲が取れなかった・解けなかった時の取り直し(2026-12-26)。前はそこであきらめ、通信が戻っても、次の場面へ移るまで無音のままだった。
  // 間をあけて BGM_MISS_WAITS_MS の回数まで。使い切ったあとも、画面を触った時と通信が戻った時に頼み直す
  const BGM_MISS_WAITS_MS = [2000, 2000, 3000, 3000, 5000, 5000, 8000, 10000, 15000, 30000];
  let jingleWaiting = 0;
  let missedKey = null, missTimer = null, missFor = null, missCount = 0;
  const retryMissedBgm = (fresh = false) => {
    const key = missedKey;
    if (!key) return;
    if (key !== currentKey) { missedKey = null; clearTimeout(missTimer); return; }
    // 試聴・ジングルの読み込み中(previewKey・jingleWaiting)も割り込まない。どちらも、終わると場面の曲を頼み直す
    // 挿入歌の切り替え待ちだけは、前の歌を鳴らしたまま次の歌を取り直す。
    const waitingInsert = bgmSource?.insertOut && bgmSourceKey !== key && resolveTrack(key)?.insertSong;
    if ((bgmSource && !bgmHolding() && !waitingInsert) || jingleSource || jingleWaiting || previewKey || !enabled || pageHidden || bgmVolumePct <= 0) return;
    missedKey = null; clearTimeout(missTimer);
    if (fresh) missCount = 0;
    playBGM(key);
  };
  const noteBgmMiss = (key) => {
    if (missFor !== key) { missFor = key; missCount = 0; }
    missedKey = key; clearTimeout(missTimer);
    if (missCount < BGM_MISS_WAITS_MS.length) missTimer = setTimeout(() => { missCount++; retryMissedBgm(); }, BGM_MISS_WAITS_MS[missCount]);
  };
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => retryMissedBgm(true));
  // 代わりの曲(HOME の曲)を鳴らしている間、裏で頼まれた曲を取り直し、読めたら替える(2026-12-27)。
  // 前は、つながるようになっても、画面を替えるまで代わりの曲のままだった。
  // 間は長めにあけ、回数にも限りを付ける(通信量とサーバーの負担)。使い切ったあとは、通信が戻った時だけ。
  // 代わりの曲が止まった時(画面を替えた・演奏・試聴・裏へ回った)は、そこで終わり。戻った時は playBGM が初めから頼む
  const STAND_IN_WAITS_MS = [30000, 60000, 120000, 240000, 300000, 300000];
  const STAND_IN_FADE_MS = 800;
  // 検査(tools/boot/asset-storage-check.js)だけが、待つ長さを縮める
  const standInWaits = () => (typeof window !== 'undefined' && window.__mhTestStandInWaits) || STAND_IN_WAITS_MS;
  let standIn = null; // { key, source, timer, count: 取り直した回数, busy: 取り直している・替えている途中, swapping: 下げて替えている途中, at: 最後に試した時刻 }
  const standInLive = (s = standIn) => !!s && s === standIn && bgmSource === s.source && currentKey === s.key;
  // 頼まれた曲がもう手元にあり、代わりの曲を下げている途中か。この間に音量を変えても・同じ曲を頼まれても、切り替えを途中で終わらせない
  const standInSwapping = (key) => standInLive() && standIn.swapping && standIn.key === key;
  const armStandIn = (s, ms = standInWaits()[s.count]) => {
    clearTimeout(s.timer); s.timer = 0;
    if (ms !== undefined) s.timer = setTimeout(() => { s.timer = 0; refetchStandIn(s); }, ms);
  };
  const watchStandIn = (key) => {
    if (standIn) clearTimeout(standIn.timer);
    standIn = { key, source: bgmSource, timer: 0, count: 0, busy: false, at: Date.now() };
    armStandIn(standIn);
  };
  const refetchStandIn = async (s) => {
    if (!standInLive(s) || s.busy) return;
    // つながっていない・ジングルや演奏の途中なら、回数に数えずに次を待つ
    if (jingleWaiting || activeRhythmGains.size || (typeof navigator !== 'undefined' && navigator.onLine === false)) { armStandIn(s, standInWaits()[0]); return; }
    const track = resolveTrack(s.key), bufKey = sceneBufferKey(track.src);
    s.busy = true; s.count++; s.at = Date.now();
    let ready = false;
    try {
      const bytes = await fetchAudioBytes(track.src);
      if (!standInLive(s)) return; // もう要らないので、広げない(中身は端末にためてある)
      await loadBuffer(bufKey, bytes, true).then(() => rememberSongBuffer(bufKey));
      ready = true;
    } catch (e) { ready = !!(e && e.longEntry); } finally { s.busy = false; }
    if (!standInLive(s)) return;
    if (!ready) { armStandIn(s); return; }
    swapStandIn(s);
  };
  // 代わりの曲を下げてから、頼まれた曲へ替える。下げている間に止まったり別の曲になったりしたら、何もしない
  const swapStandIn = (s) => {
    clearTimeout(s.timer);
    s.busy = s.swapping = true;
    try {
      const at = getAudioCtx().currentTime;
      bgmGain.gain.cancelScheduledValues(at); bgmGain.gain.setValueAtTime(bgmGain.gain.value, at); bgmGain.gain.linearRampToValueAtTime(0, at + STAND_IN_FADE_MS / 1000);
      bgmLowering = true;
    } catch (e) {}
    s.timer = setTimeout(() => { s.timer = 0; s.busy = s.swapping = false; if (standInLive(s) && !jingleWaiting) playBGM(s.key); }, STAND_IN_FADE_MS);
  };
  // 通信が戻った時は、次の順番を待たずに試す。つながったり切れたりをくり返しても、続けては試さない
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => {
    const s = standIn;
    if (!standInLive(s) || s.busy) return;
    const waits = standInWaits(), gap = s.count < waits.length ? waits[0] / 3 : waits[waits.length - 1];
    armStandIn(s, Math.max(waits[0] / 15, s.at + gap - Date.now()));
  });
  let fadingKey = null; // fadeToBGM が、前の曲を下げている間だけ、次の曲
  // 次の曲が届くまで、前の曲を流したまま待つ(2026-12-27 r1226-168 社長「前の曲を流して待つ」)。前は、頼んだ時に前の曲を止め、届くまで無音だった。
  // BGM_HOLD_MS 待っても届かなければ HOME の曲を代わりに流し、そのあと届いたら頼まれた曲へ替える(代わりの曲と同じ替え方)。
  // 待っている間も currentKey は次の曲。鳴っている方は bgmSourceKey・bgmSoundId で見る
  const BGM_HOLD_MS = 12000;
  let bgmWait = null; // { key, source: 流したままの前の曲(無音で待っているなら null), fade: 届いたら前の曲を下げる長さ, timer, late: 待ち切れて HOME の曲を用意している頼みの番号 }
  const bgmHolding = () => !!bgmWait && !!bgmSource && bgmWait.source === bgmSource && bgmWait.key === currentKey && bgmSourceKey !== currentKey;
  // 音量の設定を、いま鳴っている曲の大きさで入れ直す(待っている間は、流したままの前の曲)
  const applyNowGain = () => (bgmHolding() ? applyTrackGain(resolveTrack(bgmSoundId)) : applyTrackGain(resolveTrack(previewKey || currentKey)));
  // 前の曲を残してよいか。わざと消している途中(fadeOutBGM は currentKey を空にする)・1回だけ流す曲・特別編の曲は残さない。
  // 勝ち負けの短い曲(loop:false)も残さない。勝ち負けのあとに、前の戦いの曲が流れ続けるのは変なので(2026-12-27 r1226-168)
  const canHoldBgm = (track, before = currentKey) => !!bgmSource && !!before && bgmSourceKey !== track.id && track.loop !== false && !bgmOnce && !onceOf(track) && !onceOf(resolveTrack(bgmSoundId));
  const endBgmWait = () => { if (bgmWait) clearTimeout(bgmWait.timer); bgmWait = null; };
  const waitForBgm = (track, fade) => {
    const source = bgmSource && bgmSourceKey !== track.id ? bgmSource : null;
    // 同じ曲の頼み直し(画面の描き直し・音量)では、待つ長さを延ばさない
    if (bgmWait && bgmWait.key === track.id && !bgmWait.late) { bgmWait.source = source; return; }
    endBgmWait();
    const w = bgmWait = { key: track.id, source, fade: fade || 0, timer: 0 };
    // 検査だけが window.__mhTestBgmHoldMs で待つ長さを縮める
    w.timer = setTimeout(() => {
      if (bgmWait !== w) return;
      if (currentKey !== w.key || standInLive() || (bgmSource && bgmSourceKey === w.key) || !enabled || bgmVolumePct <= 0 || pageHidden || jingleSource || jingleWaiting || previewKey) { bgmWait = null; return; } // ジングル・試聴は、終わると頼み直す
      w.late = bgmRequest;
      playStandIn(track, () => currentKey === track.id && w.late === bgmRequest && (!bgmSource || bgmSourceKey !== track.id)).finally(() => { if (bgmWait === w) endBgmWait(); });
    }, (typeof window !== 'undefined' && window.__mhTestBgmHoldMs) || BGM_HOLD_MS);
  };
  // 頼まれた曲の代わりに HOME の曲を流す。頼まれた曲の名前のまま鳴らすので、場面が替わればいつもどおり替わる
  const playStandIn = (track, wanted) => {
    const other = resolveTrack('original_home'), miss = () => { if (!wanted()) return; endBgmWait(); if (bgmSource) stopOthers(); noteBgmMiss(track.id); };
    if (other.id === track.id) { miss(); return Promise.resolve(); }
    // もう HOME の曲が鳴っているなら、頭へ戻さず、そのまま代わりにする
    if (bgmSource && bgmSoundId === other.id && !bgmLowering) { endBgmWait(); bgmSourceKey = track.id; watchStandIn(track.id); return Promise.resolve(); }
    const key2 = sceneBufferKey(other.src);
    return loadBuffer(key2, null, true).then((buffer) => { if (!wanted()) return; rememberSongBuffer(key2); startBgmBuffer(track.id, other, buffer, bgmRequest); })
      .catch((e) => (e && e.longEntry ? (wanted() ? startBgmLong(track.id, other, e.longEntry, bgmRequest) : null) : miss())); // これも読めなければ、頼まれた曲から頼み直す
  };
  // fade … 前の曲を流したまま待った時だけ使う。届いたら、この長さで前の曲を下げてから替える(fadeToBGM が渡す)
  // hold:false … 前の曲を残さず、止めて待つ(戦いの勝ち負け・結果の画面。60-app.jsx が渡す)
  const playBGM = (key, { fade = 0, hold = true } = {}) => {
    // 場面の曲へ移ったら、区切って鳴らしたビートクエストの曲の中身(mp3・数MB)を手放す(戦いの間は演奏画面から曲を預かるので、ここへは来ない・2026-12-13)
    forcedSongBytes.clear();
    const track = resolveTrack(key);
    if (!track) { const o = bgmOnce; if (o && o.key === key) { bgmOnce = null; try { o.onFail && o.onFail(); } catch (e) {} } return Promise.resolve(); }
    // 下げている途中に同じ曲を頼まれても、前の曲をぶつ切りにしない(下げ終わったら fadeToBGM が鳴らす)
    if (fadingKey === track.id && currentKey === track.id && enabled && bgmVolumePct > 0 && !pageHidden && bgmSource) return Promise.resolve();
    if (standInSwapping(track.id) && enabled && bgmVolumePct > 0 && !pageHidden && !bgmOnce && !onceOf(track)) return Promise.resolve();
    // 待ち切れて HOME の曲を用意している途中に、同じ曲をまた頼まれた(画面の描き直し)。やり直すと HOME の曲がいつまでも始まらない
    if (bgmWait && bgmWait.late === bgmRequest && bgmWait.key === track.id && currentKey === track.id && enabled && bgmVolumePct > 0 && !pageHidden && !bgmOnce && !onceOf(track) && !buffers.has(sceneBufferKey(track.src)) && !bgmLongEntry(track.src)) return Promise.resolve();
    fadingKey = null;
    if (bgmOnce && bgmOnce.key !== track.id) bgmOnce = null;
    if (onceRun && onceRun.id !== track.id) onceRun = null;
    if (!track.insertSong) stopInsertTail();
    const before = currentKey;
    // 代わりの曲を流したまま、別の曲を頼まれた。鳴っている音を本当の名前(HOME の曲)へ戻し、取り直しの数え方もここで終わりにする。
    // 残しておくと、同じ画面へまた来た時に、すぐ取りに行かず、前の間あけの続きを待ってしまう(2026-12-27 ミハリの指摘)
    if (standIn && before !== track.id) {
      clearTimeout(standIn.timer);
      const mine = !!bgmSource && bgmSource === standIn.source && bgmSourceKey === standIn.key, back = bgmSoundId === track.id;
      standIn = null;
      // 頼まれたのが HOME の曲なら、頭へ戻さず、そのまま流す
      if (mine && !(back && (bgmOnce || onceOf(track)))) { bgmSourceKey = bgmSoundId; if (back && enabled && bgmVolumePct > 0 && !pageHidden) easeTrackGain(track); }
    }
    currentKey = track.id;
    if (bgmWait && bgmWait.key !== track.id) endBgmWait();
    missedKey = null; clearTimeout(missTimer); // いまから頼むので、前の取り直しの予約は消す
    const request = ++bgmRequest;
    if (bgmSourceKey && bgmSourceKey !== track.id && !(track.insertSong && bgmSource?.insertOut)) {
      if (!enabled || bgmVolumePct <= 0 || pageHidden || buffers.has(sceneBufferKey(track.src)) || !hold || !canHoldBgm(track, before)) stopOthers();
      else if (bgmLowering) easeTrackGain(resolveTrack(bgmSoundId)); // 別の曲へ替えようと下げていた途中。残す曲を元の大きさへ
    }
    else if (bgmSource && bgmLowering) easeTrackGain(track); // 下げている途中の曲へ戻った。止めずに元の大きさへ(戻さないと、無音のまま流れ続ける)
    if (!enabled || bgmVolumePct <= 0 || pageHidden) { stopOthers(); stopJingles(); return Promise.resolve(); }
    if (onceRun?.done) return Promise.resolve();
    resumeAudioCtxNoWait();
    // 代わりの曲が鳴っている時に同じ曲を頼まれた(音量を変えた時など)。頼まれた曲が手元にそろったか、1回だけ流す番なら、代わりを止めて鳴らす
    if (standInLive() && (bgmOnce || onceOf(track) || buffers.has(sceneBufferKey(track.src)) || bgmLongEntry(track.src))) stopOthers();
    // 起動タップ前にdecode済みなら、user activation中に同期的に再生開始する。
    const bufKey = sceneBufferKey(track.src);
    if (buffers.has(bufKey)) {
      endBgmWait();
      startBgmBuffer(track.id, track, buffers.get(bufKey), request);
      rememberSongBuffer(bufKey);
      return Promise.resolve();
    }
    if (bgmSource && bgmSourceKey !== track.id && !track.insertSong) waitForBgm(track, fade);
    if (bgmLongEntry(track.src)) return startBgmLong(track.id, track, bgmLongEntry(track.src), request);
    if (standInLive()) { if (!standIn.timer && !standIn.busy) armStandIn(standIn); return Promise.resolve(); } // 取り直しは refetchStandIn が間をあけてする
    // 無音で待っている時(ジングルのあと・勝ち負けの画面など)も、置き場だけにある曲は、同じ長さで HOME の曲へ替える
    if (!bgmSource && !bgmOnce && !onceOf(track) && (!hold || (typeof MH_ASSET_NET !== 'undefined' && MH_ASSET_NET.alone(track.src)))) waitForBgm(track, 0);
    // 届いた。もう代わりの曲に替わっていたら、下げてから替える。前の曲を流して待っていて、なめらかに替える頼みなら、ここで下げ始める
    const arrive = (start) => {
      if (standInLive() && standIn.key === track.id) { if (!standIn.busy && !jingleWaiting && !activeRhythmGains.size) swapStandIn(standIn); return undefined; }
      if (request === bgmRequest && bgmHolding() && bgmWait.fade) { const ms = bgmWait.fade; endBgmWait(); return fadeToBGM(track.id, ms); }
      return start();
    };
    const started = (buffer) => { rememberSongBuffer(bufKey); return arrive(() => startBgmBuffer(track.id, track, buffer, request)); };
    const startedLong = (entry) => arrive(() => startBgmLong(track.id, track, entry, request));
    const stillWanted = () => request === bgmRequest && currentKey === track.id;
    return loadBuffer(bufKey, null, true).then(started).catch((e) => {
      if (e && e.longEntry) return startedLong(e.longEntry);
      // 解けなかった・取れなかった(スマホのメモリ不足など。2026-11-29 モンサクの BGM が鳴らない): 使っていない曲を手放して1回だけ読み直す
      if (stillWanted()) { releaseIdleSongBuffers(); return loadBuffer(bufKey, null, true).then(started); }
      throw e;
    }).catch((e) => {
      if (e && e.longEntry) return startedLong(e.longEntry);
      // 1回だけ流す曲が読み込めなかったら、並びの次へ進めてもらう(この呼び出しが今も最新のときだけ。止めた後には呼ばない)
      const o = bgmOnce;
      if (o && o.key === track.id && request === bgmRequest && currentKey === track.id) { bgmOnce = null; try { o.onFail && o.onFail(); } catch (e) {} return; }
      // 公開物に残していない曲を置き場から読めなかった(止まっている・つながらない): 無音にせず、必ず残してある HOME の曲を代わりに流す(2026-12-26)。
      // 頼まれた曲の名前のまま鳴らすので、場面が替わればいつもどおり替わる。1回だけ流す場面の曲(特別編)には使わない
      if (!stillWanted() || (standInLive() && standIn.key === track.id)) return; // 待ち切れずに、もう代わりの曲へ替えてある
      if (typeof MH_ASSET_NET === 'undefined' || !MH_ASSET_NET.alone(track.src) || onceOf(track)) { noteBgmMiss(track.id); return; } // 残してある曲を取り損ねただけなら、間をあけて頼み直す
      return playStandIn(track, stillWanted);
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
    if (bgmSource.insertOut && track.insertSong) return playBGM(key);
    if (bgmSourceKey === 'hyouka_story3' && track.id === 'original_home') ms = 1500;
    // まだ届いていない曲なら、前の曲を下げずに流したまま待つ。届いてから下げて替える
    if (!buffers.has(sceneBufferKey(track.src)) && !bgmLongEntry(track.src) && canHoldBgm(track)) return playBGM(key, { fade: Math.max(50, Number(ms) || 0) });
    const req = ++fadeRequest;
    const seconds = Math.max(0.05, (Number(ms) || 0) / 1000);
    try {
      const at = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(at);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, at);
      bgmGain.gain.linearRampToValueAtTime(0, at + seconds);
    } catch (e) { return playBGM(key); }
    currentKey = track.id; fadingKey = track.id; bgmLowering = true;
    return new Promise((resolve) => setTimeout(() => {
      if (req !== fadeRequest || currentKey !== track.id) { resolve(); return; }
      fadingKey = null;
      if (bgmSourceKey !== track.id) stopOthers(); // 下げ終わった前の曲は残さない
      resolve(playBGM(key));
    }, seconds * 1000));
  };
  // 曲を ms かけて小さくしてから止める(事件簿で曲から環境音だけへ移る所・2026-11-29 社長「BGMを多く使いすぎてる」で止める所が増えたので、ぶつ切りにしない)。
  //   小さくしている間にほかの曲が頼まれたら、止めない(次の曲の音量は playBGM が戻す)
  const fadeOutBGM = (ms = 1200) => {
    const ctx = getAudioCtx();
    if (!ctx || !bgmGain || !bgmSource || !enabled || pageHidden) { stopBGM(); return Promise.resolve(); }
    const req = ++fadeRequest; currentKey = null; ++bgmRequest; bgmLowering = true;
    const seconds = Math.max(0.05, (Number(ms) || 0) / 1000, onceOf(resolveTrack(bgmSourceKey))?.out || 0);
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
    // 鳴らさずに抜ける時は、自分がまだ最新なら「試聴中」の印を下ろし、場面の曲へ戻す。印が残ると、場面の曲を頼み直す所(音量を戻した時・取り直し)が止まり続ける(2026-12-26 ミハリ37)
    const giveUp = () => { if (request === previewRequest && previewKey === track.id) stopPreview(true); return false; };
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
      if (request !== previewRequest || previewKey !== track.id || !enabled || pageHidden || bgmVolumePct <= 0) return giveUp();
      const ctx = await ensureAudioCtxRunning(); if (!ctx) return giveUp();
      // ensureAudioCtxRunning も待つので、そのあいだに止められていないかもう一度見る
      if (request !== previewRequest) return false;
      let long = null;
      if (longEntry) { long = await openLongSong(ctx, longEntry); if (request !== previewRequest || ctx !== getAudioCtx() || !bgmGain) { long.release(); return giveUp(); } }
      stopOthers(); // 試聴を読み込んでいる間に、場面の曲が鳴り始めている事がある。2つ重ねない(2026-12-26 ミハリ37)
      applyTrackGain(track);
      let source;
      if (long) {
        source = { buffer: null, longSong: long, onended: null, stop: () => long.release(), disconnect: () => {} };
        previewSource = source;
        source.onended = () => { if (previewSource === source) stopPreview(true); };
        if (long.playFrom(0, bgmGain, () => { const f = source.onended; if (f) f(); }, { loop: track.loop !== false }) === false) { if (previewSource === source) previewSource = null; return giveUp(); }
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
  const stopBGM = () => { stopInsertTail(); currentKey = null; if (questMix) nvApplyBuses(); onceRun = null; ++bgmRequest; stopPreview(false); stopJingles(); stopOthers(); };

  // BGMの出口を丸ごと作り直す。設定画面の「音を鳴らし直す」から呼ぶ。
  // 「running なのに時計が止まっている」「resume しても戻らない」状態は、
  // いまのAudioContextを捨てて新しく作る以外に戻す手がない(Androidで実際に起きる)。
  // 音ゲーの演奏中だけは作り直さない(鳴っている曲のハンドルが死に、譜面とずれるため)。
  // 演奏の前に出口が死んでいた時の直し。止まったまま(時計だけ動かない)なら作り直す。眠っている・取り上げられている出口は、押した処理の外で作り直しても
  // iPhone では鳴らないので、次のタップで作り直す印だけ付ける。演奏・試聴が鳴っている間は何もしない(2026-12-27)
  const healBeforeRhythm = async () => {
    if (activeRhythmGains.size || pageHidden || !audioCtx) return false;
    if (audioCtx.state === 'running') { await rebuildAudioCtx(); if (audioCtx && audioCtx.state === 'running') return true; }
    healOnGesture = true; return false;
  };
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
    // 新しい出口は、待たずに押した処理の中で作って起こす(iPhone は、押した処理の外で作った出口を鳴らさない)。古い出口が閉じるのも待たない
    try { if (old && old.state !== 'closed') void old.close().catch(() => {}); } catch (e) {}
    const ctx = resumeAudioCtxNoWait();
    if (!ctx) return false;
    ctxRebuildCount++;
    // 効果音(Tone)はTone自身のAudioContextで鳴っているので、ここでは触らない。
    // 止まっていることがあるので、起こすところだけやる
    // 返事は待たない(音を止められた iPhone では返事が来ないことがあり、待つと曲が戻らない)
    if (Tone) { try { Promise.resolve(Tone.start()).then(() => { started = true; }, () => {}); } catch (e) {} }
    // 起きるのを待つ間、鳴らし損ねた曲として覚えておく。resume の返事が来ないまま出口が動き出しても、頼み直せる
    if (enabled && resumeKey && currentKey === resumeKey && !pageHidden) missedKey = resumeKey;
    // 作り直した出口も動かなければ、次に指を離した時に、その処理の中で作り直す(押した処理の外で作った出口は、iPhone では鳴らない)
    const since = ctx.currentTime;
    setTimeout(() => { if (audioCtx === ctx && enabled && !pageHidden && !activeRhythmGains.size && ctx.state !== 'closed' && !(ctx.currentTime - since > 0.1)) healOnGesture = true; }, 900);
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
  const LONG_SONG_SEC = 480, LONG_START_LEAD_SEC = 0.03, LONG_CHUNK_SEC = 20, LONG_PRE_FRAMES = 16, LONG_POST_FRAMES = 16, LONG_FADE_SEC = 0.02, LONG_LOOP_FADE_SEC = 0.012;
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
      if (next < count && !(play.loop && next > play.kEnd) && !live.some((x) => x.k === next)) {
        getChunk(next).then(() => { if (my === session && play && !live.some((x) => x.k === next) && live.some((x) => x.k === next - 1)) scheduleChunk(next, false); }).catch(() => { stats.failed++; });
      }
      // 輪にする(BGM): 最後の区切りが入ったら、曲の終わりの時刻ちょうどに頭の区切りを予約する(丸ごとの loop と同じく、終わりから頭へそのまま続ける)
      // loopTo のある曲(BGM_TRACKS の loopFrom・loopTo)は、曲の終わりではなく loopTo の時刻に、loopFrom へ戻る。違う場所の音へ移るので LONG_LOOP_FADE_SEC だけ重ねて入れ替える
      if (play.loop && !play.loopAt && cur >= play.kEnd && !chunks.has(play.kBack)) getChunk(play.kBack).catch(() => { stats.failed++; });
      if (play.loop && !play.loopAt && cur >= play.kEnd && count > 1 && chunks.has(play.kBack)) {
        const lastLive = live.find((x) => x.k === cur), back = chunks.get(play.kBack);
        if (lastLive) {
          const inner = play.loopTo < duration, fade = inner ? LONG_LOOP_FADE_SEC : 0;
          const wantAt = Math.round((play.t0 + (play.loopTo - play.o)) * ctx.sampleRate) / ctx.sampleRate;
          // 途中へ戻る曲で予約が間に合わなかったとき(本来は起きない)は、拍を保ったまま、遅れた分だけ先の所へ戻る
          const lateBy = inner ? Math.ceil(Math.max(0, ctx.currentTime + fade + 0.03 - wantAt) * ctx.sampleRate) / ctx.sampleRate : 0, endAt = wantAt + lateBy;
          if (endAt > ctx.currentTime) {
            const g = ctx.createGain(), src = ctx.createBufferSource();
            src.buffer = back.buffer; src.connect(g); g.connect(play.out); g.gain.value = 1;
            play.loopAt = endAt; play.backTo = play.loopFrom + lateBy; lastLive.src.onended = null;
            if (fade) {
              g.gain.setValueAtTime(0, endAt - fade); g.gain.linearRampToValueAtTime(1, endAt);
              lastLive.gain.gain.setValueAtTime(1, endAt - fade); lastLive.gain.gain.linearRampToValueAtTime(0, endAt);
            }
            try { lastLive.src.stop(endAt); } catch (e) {}
            src.start(endAt - fade, Math.max(0, play.backTo - fade - back.startSec)); live.push({ k: play.kBack, src, gain: g, loopNew: true });
            stats.loops = (stats.loops || 0) + 1;
          }
        }
      }
      // 頭へ戻った: 時刻の起点を頭に置き直し、前の周の区切りを捨てる
      if (play.loopAt && ctx.currentTime >= play.loopAt) {
        play.t0 = play.loopAt; play.o = play.backTo; play.loopAt = null;
        live = live.filter((x) => { if (x.loopNew) { x.loopNew = false; return true; } dropLive(x); return false; });
        return;
      }
      live = live.filter((x) => { if (x.loopNew) return true; if (x.k < cur && s > seamSec(x.k + 1) + LONG_FADE_SEC + 0.2) { dropLive(x); return false; } return true; });
      for (const k of Array.from(chunks.keys())) if ((k !== (play.loop ? play.kBack : 0) || play.freeHead) && (k < cur || k > next) && !live.some((x) => x.k === k)) chunks.delete(k);
    };
    return {
      // 診断用の頭を別の参照で保持しない。再生済みなら解放できるようにする。
      duration, get head() { return chunks.get(0)?.buffer; }, stats: () => ({ ...stats, held: chunks.size }),
      ready: (o) => getChunk(chunkIndexAt(o)),
      // o 秒の位置から鳴らし始め、鳴り始める ctx の時刻を返す(曲の時刻の起点にする)。区切りがまだ広がっていなければ false。
      // 「いまの時刻」で入れると、ブラウザがその時刻をもう過ぎていて数ms〜十数ms遅れて鳴り始めることがある
      // (Chromium で seek のあとにたまに 512 サンプル遅れた)。続く区切りはこの起点から時刻を決めるので、
      // 少し先(LONG_START_LEAD_SEC)のサンプルの切れ目に予約して、起点と鳴り始めを必ず一致させる
      // opts.loop … 終わりまで鳴ったら、すき間なく頭へ戻って鳴り続ける(BGM)。opts.loopFrom … 戻る先の秒(頭の無音を飛ばす曲)。opts.loopTo … 終わりより手前で戻る曲の、戻る時刻(秒)
      playFrom: (o, out, onEnd, opts = null) => {
        halt(); const k = chunkIndexAt(o); if (!chunks.has(k)) return false;
        const t0 = Math.ceil((ctx.currentTime + LONG_START_LEAD_SEC) * ctx.sampleRate) / ctx.sampleRate;
        play = { t0, o, out, onEnd, freeHead: !!opts?.freeHead && !opts.loop, loop: !!(opts && opts.loop), loopFrom: Math.max(0, Number(opts?.loopFrom) || 0), loopTo: duration, kBack: 0, kEnd: count - 1, loopAt: null };
        if (play.loop) {
          const to = Number(opts.loopTo);
          if (to > play.loopFrom && to < duration) { play.loopTo = to; play.kEnd = chunkIndexAt(to); }
          play.kBack = chunkIndexAt(play.loopFrom);
        }
        scheduleChunk(k, true);
        timer = setInterval(tick, 250); tick(); return t0;
      },
      halt,
      release: () => { halt(); chunks.clear(); liveLongChunks.delete(chunks); },
    };
  };
  // ── 事件簿のEDの曲(2026-12-28・79-xmas-novel-ed.jsx) ──
  // 絵の側(novel-ed/player.js)は <audio> の時刻に合わせて動く。iPhone は <audio> の音量を変えられないので、<audio> と同じ名前の口(play・pause・currentTime・知らせ)だけを持つ物を渡し、
  // 音は曲と同じ道(置き場 → 控えで読む・区切って広げる・WebAudio の出口)で鳴らす。大きさは事件簿の「曲」の音量に従う。音が切・音量0 でも、絵のために時計だけは進める
  // head … 曲の中で、絵の 0 秒に当たる秒 / end … 絵の長さ(秒)。ここで終わりを知らせる
  const FILM_START_MS = 1500, FILM_TICK_MS = 250, FILM_STALL_MS = 1500;
  let filmSong = null, filmBytes = null; // filmBytes … { url, job } 前もって読んだ中身
  const applyFilmGain = () => { if (filmSong) filmSong.applyGain(); };
  const prepareFilmSong = (url) => {
    if (filmBytes && filmBytes.url === url) return filmBytes.job;
    const mine = filmBytes = { url, job: fetchSongBytes(url, 0) };
    mine.job.catch(() => { if (filmBytes === mine) filmBytes = null; });
    return mine.job;
  };
  const dropFilmBytes = (url) => { if (filmBytes && (!url || filmBytes.url === url)) { longSongBytes.delete(filmBytes.url); forcedSongBytes.delete(filmBytes.url); filmBytes = null; } };
  const openFilmSong = (url, { head = 0, end = 0, gain = 1 } = {}) => {
    if (filmSong) filmSong.release();
    const media = document.createElement('i'); // 知らせ(addEventListener)の口を借りるだけ。画面には出さない
    let pos = 0, want = false, turn = 0, live = null, timer = 0, gone = false, ended = false, error = null, mark = null; // live … { ctx, long, out, t0, from, late }
    const tell = (type) => setTimeout(() => { if (!gone) media.dispatchEvent(new Event(type)); }, 0);
    const reason = (name) => { const e = new Error(`film song: ${name}`); e.name = name; return e; };
    const now = () => (want && live && live.t0 !== null ? Math.min(end, Math.max(live.from, live.from + live.ctx.currentTime - live.t0 - live.late)) : pos);
    const level = () => (enabled ? Math.min(1, nvBgmBase() * nvScale('bgm') * gain) : 0);
    const close = () => { if (!live) return; live.long.release(); try { live.out.disconnect(); } catch (e) {} live = null; };
    const rest = () => { pos = now(); want = false; ++turn; clearInterval(timer); timer = 0; if (live) { live.t0 = null; live.long.halt(); } };
    const halt = () => { if (!want) return; rest(); tell('pause'); };
    const tick = () => {
      if (!want || !live || live.t0 === null) return;
      if (now() >= end) { rest(); pos = end; ended = true; tell('ended'); return; }
      // 出口が替わった・取り上げられた・動いているのに時計だけ止まった時は止める(絵の側が「続きから再生」を出す)。止まった出口は、次に触った時に作り直す
      const at = Date.now(), t = live.ctx.currentTime;
      if (!mark || mark.t !== t) mark = { t, at };
      const stuck = at - mark.at > FILM_STALL_MS;
      if (stuck) healOnGesture = true;
      if (stuck || live.ctx !== audioCtx || live.ctx.state !== 'running') { halt(); return; }
      tell('timeupdate');
    };
    const begin = async (my) => {
      const stale = () => gone || my !== turn;
      for (let tries = 0; tries < 3; tries += 1) {
        const ctx = resumeAudioCtxNoWait(); // 押した処理の中で起こす。返事(resume)は来ないことがあるので、動き出したかを見て待つ
        if (!ctx) throw reason('NotSupportedError');
        for (let ms = 0; ctx.state !== 'running' && ms < FILM_START_MS && !stale(); ms += 50) await new Promise((r) => setTimeout(r, 50));
        if (stale()) throw reason('AbortError');
        if (ctx !== audioCtx) continue;
        if (ctx.state !== 'running') throw reason('NotAllowedError');
        if (live && live.ctx !== ctx) close();
        if (!live) {
          const entry = await prepareFilmSong(url);
          if (stale()) throw reason('AbortError');
          releaseIdleSongBuffers();
          const long = await openLongSong(ctx, entry);
          if (stale() || ctx !== audioCtx || !masterOut) { long.release(); if (stale()) throw reason('AbortError'); continue; }
          const filmGain = ctx.createGain(); filmGain.gain.value = level(); filmGain.connect(masterOut);
          live = { ctx, long, out: filmGain, t0: null, from: 0, late: 0 };
        }
        const mine = live;
        await mine.long.ready(head + pos);
        if (stale()) throw reason('AbortError');
        if (mine !== live || ctx !== audioCtx) continue;
        const t0 = mine.long.playFrom(head + pos, mine.out, () => {});
        if (t0 === false) continue;
        // 出口から耳に届くまでの遅れの分だけ、絵を待たせる
        mine.late = Math.max(0, Math.min(0.25, Number(ctx.outputLatency) || Number(ctx.baseLatency) || 0)); mine.from = pos; mine.t0 = t0; mark = null;
        applyFilmGain();
        timer = setInterval(tick, FILM_TICK_MS);
        return;
      }
      throw reason('NotAllowedError');
    };
    const props = {
      paused: { get: () => !want }, ended: { get: () => ended }, error: { get: () => error }, seeking: { get: () => false },
      readyState: { get: () => (live ? 4 : 0) }, duration: { get: () => end },
      currentTime: { get: now, set: (v) => { const on = want; if (on) rest(); pos = Math.max(0, Math.min(end, Number(v) || 0)); ended = false; tell('seeked'); if (on) start().catch(() => {}); } },
    };
    Object.keys(props).forEach((k) => Object.defineProperty(media, k, { configurable: true, ...props[k] }));
    const start = async () => {
      if (gone) throw reason('AbortError');
      if (want) return;
      if (ended) { ended = false; pos = 0; }
      want = true; const my = ++turn;
      try { await begin(my); } catch (e) {
        if (my === turn) { want = false; if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') { error = e; close(); tell('error'); } }
        throw e;
      }
      tell('playing');
    };
    media.play = start; media.pause = halt;
    media.load = () => { error = null; };
    media.applyGain = () => { if (live) { try { live.out.gain.setTargetAtTime(level(), live.ctx.currentTime, 0.03); } catch (e) {} } };
    media.release = () => { if (gone) return; rest(); gone = true; close(); dropFilmBytes(url); if (filmSong === media) filmSong = null; };
    return (filmSong = media);
  };
  // ── 曲の「使う所」だけを取り寄せて鳴らす(ビートクエストの技の演奏・r1223-853) ──
  // 演奏のたびに曲が替わるので、曲を丸ごと(平均3.4MB)取って約20秒ずつ広げると、待ち時間も通信も持つ音も増える。mp3 の要るフレームだけ(約9秒・0.1〜0.4MB)を取って1つだけ広げる。
  // spec … { id, url, from, to: 取るバイト, frame: 最初のフレームの番号, frameSec: 1フレームの秒, dur: 曲の秒, head }(39-beat-quest-song-pick.jsx の beatQuestClipOf)
  const questClips = new Map(); // id → { spec, bytes?, buffer?, startSec }。持つのは多くて2つ(keepQuestClips で捨てる)
  const questHeads = new Map(); // 頭に印のある mp3 の、端末ごとの頭のずれ(url → 秒)。曲ごとに1回だけ測る
  let questWhole = null; // 途中だけを返さない所から丸ごと届いた曲 { url, bytes }。1曲だけ持ち、しばらくはこの曲の中で鳴らす
  // 取り寄せた所は、縮めたままの形(1つ0.1〜0.4MB)で覚えておき、同じ所は取り直さない。周回・連戦でも使い回す。合わせて6MBまで(古い物から捨てる)
  // questNet … この遠征で新しく取り寄せた量。上限をこえたら、くじは覚えている所からだけ引く(39-beat-quest-song-pick.jsx)。くじの30曲をひと回りする分(平均5.49MB)
  const questKept = new Map(), QUEST_KEPT_MAX = 6 * 1048576, QUEST_NET_MAX = 5.55e6; let questNet = 0;
  const questPartKey = (url, from) => `${url}|${from}`;
  const keepQuestPart = (url, from, bytes) => {
    questNet += bytes.byteLength; questKept.set(questPartKey(url, from), bytes);
    let sum = 0; for (const b of questKept.values()) sum += b.byteLength;
    for (const [k, b] of Array.from(questKept)) { if (sum <= QUEST_KEPT_MAX) break; sum -= b.byteLength; questKept.delete(k); }
  };
  const isQuestPartKept = (spec) => !!(spec && questKept.has(questPartKey(spec.url, spec.from)));
  const fetchAudioPart = async (url, from, to) => {
    if (questWhole && questWhole.url === url) return questWhole.bytes.slice(from, to);
    const had = questKept.get(questPartKey(url, from)); if (had && had.byteLength === to - from) return had;
    // 事前ダウンロード済みなら、端末の中の物から切り出す(通信しない)
    try {
      if (typeof ASSET_CACHE !== 'undefined' && ASSET_CACHE.enabled && ASSET_CACHE.supported && AUDIO_CACHE_KEYS[url]) {
        const kept = await Promise.race([(async () => { const hit = await (await window.caches.open(ASSET_CACHE_NAME)).match(new URL(audioUrlWithKey(encodeURI(url)), window.location.href).href); return hit ? (await hit.blob()).slice(from, to).arrayBuffer() : null; })().catch(() => null), new Promise((r) => setTimeout(() => r(null), 2000))]);
        if (kept && kept.byteLength === to - from) return kept;
      }
    } catch (e) {} // 端末の置き場が使えなければ、取りに行く
    // 先に Supabase の置き場(13-asset-source.jsx)。だめなら null が返り、今までどおり GitHub Pages の同じファイルから取る
    const far = typeof MH_ASSET_NET !== 'undefined' ? await MH_ASSET_NET.fetchPart(url, AUDIO_CACHE_KEYS[url], from, to) : null;
    if (far && far.whole) { questWhole = { url, bytes: far.bytes }; return far.bytes.slice(from, to); }
    if (far) { keepQuestPart(url, from, far.bytes); return far.bytes; }
    // 何も届かないまま8秒で打ち切る(少しずつでも届いている間は切らない)。戦いの BGM(数MB)と重なるので、短いこちらを先に送ってもらう
    const ac = typeof AbortController === 'function' ? new AbortController() : null; let timer = 0;
    const alive = () => { clearTimeout(timer); if (ac) timer = setTimeout(() => ac.abort(), 8000); };
    alive();
    try {
      const res = await fetch(audioUrlWithKey(url), { cache: 'force-cache', priority: 'high', headers: { Range: `bytes=${from}-${to - 1}` }, ...(ac ? { signal: ac.signal } : {}) });
      if (!res.ok) throw new Error(`audio part failed: ${res.status}`);
      const bytes = await readAudioBody(res, ac, alive, () => clearTimeout(timer));
      if (res.status !== 206) { questWhole = { url, bytes }; return bytes.slice(from, to); }
      if (bytes.byteLength !== to - from) throw new Error('audio part: wrong size');
      keepQuestPart(url, from, bytes); return bytes;
    } finally { clearTimeout(timer); }
  };
  // 切り出した音の頭が、曲の何秒にあたるか。頭に印の無い mp3 は、どこから切り出しても同じ扱いなのでフレームの番号のまま。
  // 印(Info)のある mp3 は、端末が曲の頭だけを数十ms 切り詰めるので、openLongSong と同じやり方(頭と、頭の途中からの突き合わせ)で測る
  const questHeadShift = async (ctx, spec) => {
    if (!spec.head) return 0;
    if (questHeads.has(spec.url)) return questHeads.get(spec.url);
    const [a, e, frame, at] = spec.head, bytes = await fetchAudioPart(spec.url, a, e);
    const [head, probe] = await Promise.all([decode(ctx, bytes.slice(0)), decode(ctx, bytes.slice(at - a))]), rate = head.sampleRate, fs = spec.frameSec;
    const m = longAlignLag(head, probe, Math.round(8 * fs * rate), Math.round(Math.min(0.5, 16 * fs) * rate), Math.round(frame * fs * rate));
    if (!longAligned(m)) throw new Error('audio part: head not aligned');
    const shift = m.lag / rate - frame * fs; questHeads.set(spec.url, shift); return shift;
  };
  // 使う所を用意する。fetchOnly … 取り寄せだけ(広げるのは次に呼んだ時)。用意できたら、その1つ(中身)・だめなら false(投げない)。
  // 呼んだ側は返ってきた物を使う: 待つ間に keepQuestClips で questClips から外れる事がある(引き直すと、曲を丸ごと取る道へ落ちる)
  const prepareQuestClip = async (spec, { fetchOnly = false } = {}) => {
    if (!spec || typeof fetch !== 'function') return false;
    let c = questClips.get(spec.id); if (!c) { c = { spec, startSec: 0 }; questClips.set(spec.id, c); }
    try {
      if (!c.buffer && !c.bytes) { c.loading = c.loading || fetchAudioPart(spec.url, spec.from, spec.to).finally(() => { c.loading = null; }); const got = await c.loading; if (!c.buffer) c.bytes = got; }
      if (fetchOnly || c.buffer) return c;
      const ctx = getAudioCtx(); if (!ctx) return false;
      c.opening = c.opening || (async () => { const shift = await questHeadShift(ctx, spec), buffer = await decode(ctx, c.bytes.slice(0)); decodedBytes += bufferBytes(buffer); decodedCount += 1; c.startSec = spec.frame * spec.frameSec + shift; c.buffer = buffer; c.bytes = null; })().finally(() => { c.opening = null; });
      await c.opening; return c.buffer ? c : false;
    } catch (e) { if (questClips.get(spec.id) === c && !c.buffer) questClips.delete(spec.id); return false; }
  };
  const keepQuestClips = (ids) => { for (const id of Array.from(questClips.keys())) if (!ids.includes(id)) questClips.delete(id); if (!ids.length) { questWhole = null; questNet = 0; } };
  const dropQuestParts = () => { keepQuestClips([]); questKept.clear(); }; // クエストを出た・ふつうの演奏を始めた
  const hasQuestClip = (id) => !!(questClips.get(id) && questClips.get(id).buffer);
  // 用意した所を鳴らす。openLongSong と同じ形で返す(演奏の時計・止める・続けるは同じ道を通る)。所の終わりは、なめらかに小さくする
  const QUEST_CLIP_FADE_SEC = 1.4;
  const openQuestClip = (ctx, c) => {
    const { buffer, startSec, spec } = c, endSec = startSec + buffer.duration; let live = null;
    const halt = () => { const x = live; live = null; if (x) { stopSource(x.src); try { x.gain.disconnect(); } catch (e) {} } };
    return {
      duration: Math.min(spec.dur, endSec), get head() { return buffer; }, stats: () => ({ clip: spec.id, sec: Math.round(buffer.duration * 10) / 10 }),
      ready: () => Promise.resolve(c),
      playFrom: (o, out, onEnd) => {
        halt(); if (o < startSec - 0.05 || o >= endSec) return false;
        const src = ctx.createBufferSource(), gain = ctx.createGain(), t0 = Math.ceil((ctx.currentTime + LONG_START_LEAD_SEC) * ctx.sampleRate) / ctx.sampleRate, end = t0 + endSec - o;
        src.buffer = buffer; src.connect(gain); gain.connect(out); gain.gain.setValueAtTime(1, Math.max(t0, end - QUEST_CLIP_FADE_SEC)); gain.gain.linearRampToValueAtTime(0, end - 0.02);
        const mine = { src, gain }; live = mine; src.onended = () => { if (live !== mine) return; halt(); onEnd(); };
        src.start(t0, Math.max(0, o - startSec)); return t0;
      },
      halt, release: halt,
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
      if (!quest.current()) return false; // 台がつまって見に行くのが limit より遅れても、時計が動いていれば音は生きている。時間だけで断ると、遅い端末で一時停止から戻れない
      if (ctx !== audioCtx) { ctx = audioCtx; mark = ctx?.currentTime; }
      if (ctx?.state === 'running' && ctx.currentTime - mark >= .012) return true;
    }
    return false;
  };
  const prepareQuestOutput = async (quest, stopCarry) => {
    questAudioWait = quest;
    try {
      const fine = () => { healOnGesture = false; mainWatch.bad = 0; return audioCtx; };
      if (await questClockMoves(quest, 850)) return fine();
      if (!quest.current()) return null;
      // ここは押した処理の外。iPhone は、ここで作った出口を鳴らさない事がある。だめだった時は印を付け、次に指を離した時(「この番をやり直す」)に、その処理の中で作り直す(2026-12-27 ミハリの気づき)
      const later = () => { if (quest.current()) healOnGesture = true; return null; };
      // いま押した処理の中で作り直したばかりなら、起きるのを少し長く待つだけにする(作り直すと、鳴る見込みのある出口を捨ててしまう)
      if (Date.now() - tapRebuildAt < 3000) return await questClockMoves(quest, 850) ? fine() : later();
      // 裏へ行く前の曲を預かっていた場合だけ解放。再生中の別の曲は壊さない。
      if (typeof stopCarry === 'function') stopCarry();
      if (activeRhythmGains.size || !outletMayRebuild(mainWatch) || !await rebuildAudioCtx(quest) || !await questClockMoves(quest, 850)) return later();
      return fine();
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
    if(!options?.clip)dropQuestParts();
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
      // 使う所だけの音(ビートクエスト)。先に読めていればすぐ、まだなら読み終わるまで待つ。だめなら下の、曲を丸ごと取る道へ
      const clipNow=options?.clip&&options.clip.url===track.src?await prepareQuestClip(options.clip):false;
      if(clipNow){if(quest&&!quest.current())return null;dctx=getAudioCtx();if(!dctx)return null;releaseIdleSongBuffers();long=openQuestClip(dctx,clipNow);}
      else if(buffers.has(track.src)||loadingBuffers.has(track.src)||typeof fetch!=='function'){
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
        // 用意した曲を、いまの出口で鳴らせるか。用意してから鳴らすまでの数秒(幕と 3・2・1)の間に、触った時・表へ戻った時の直しが出口を作り直すと、
        // この曲は閉じた古い出口に残る。そのまま鳴らすと、つなぐ所で失敗し、曲も譜面も 0:00 のまま止まる(2026-12-27)
        usable:()=>!stopped&&ctx===audioCtx&&ctx.state!=='closed',
        // 上に加えて、出口の時計が本当に進んでいるか。画面を隠している間は時計を見ない
        clockMoves:async(limitMs=850)=>{
          const mine=()=>!stopped&&ctx===audioCtx&&ctx.state!=='closed';
          if(!mine())return false; if(pageHidden)return true;
          if(ctx.state!=='running')resumeAudioCtxNoWait();
          return await questClockMoves({current:()=>mine()&&!pageHidden},limitMs)||(pageHidden&&mine());
        },
        questValid: quest ? canStartQuest : null,
        // 用意に成功しても、最後の確認や実際の発音までに止まることがある。
        // この番だけが発音を始められたときに限り、復帰後の確認を済んだ扱いにする。
        questDidStart: quest ? () => { if (playing && canStartQuest()) questAudioNeedsClock = false; } : null,
        // 鳴らす直前に、時計が進んでいるかを毎回見る。画面を出したままでも、running のまま時計だけ止まる事があり、見ずに鳴らすと 0:00 のまま止まる(2026-12-27)。
        // 止まっていたら印を立てる。次の用意(30-rhythm-play.jsx が1回だけ自動で頼む・「この番をやり直す」)が、出口を作り直してから始める
        canStartQuest: quest ? async () => {
          if (stopped || !canStartQuest()) return false;
          if (!await questClockMoves(quest, 200)) { if (quest.current() && ctx === audioCtx) questAudioNeedsClock = true; return false; }
          return !stopped && canStartQuest();
        } : null,
        started:()=>playing,
        songTimeMs:()=>songTimeSeconds()*1000,
        // 元の時計(なめらかにする前)。診断で「止まったコマ」を数えるためだけに使う(2026-11-11。画面・判定は songTimeMs のまま)
        rawSongTimeMs:()=>rawSongTimeSeconds()*1000,
        // 端末の音の事情(診断用)。出力遅延・基準遅延・getOutputTimestamp の有無・サンプルレート・曲の頭の無音
        info:()=>({outLatMs:Math.round(outputLatencySeconds*1000),baseLatMs:Math.round((Number(ctx.baseLatency)||0)*1000),hasTs:typeof ctx.getOutputTimestamp==='function',tsLatMs:tsLatMs(),rate:Math.round(Number(ctx.sampleRate)||0),headMs,...(long?{chunked:long.stats()}:{})}),
        durationMs:duration*1000,
        ended:()=>naturallyEnded||songTimeSeconds()>=duration,
        paused:()=>!playing&&!stopped&&!naturallyEnded,
        // ビートクエストの番は、覚える位置を、鳴らし始めた位置(startAt)より前にしない。鳴り出した直後の時計は音の遅れの分だけ前を指すので、
        // 鳴った瞬間に止めるのをくり返すと位置が下がり続け、用意した音の頭より前になって鳴らせなくなる(2027-01-03)。ふつうの演奏は今までどおり
        pause:()=>{if(!playing||stopped)return;offsetSeconds=songTimeSeconds();if(quest)offsetSeconds=Math.max(startAt,offsetSeconds);playing=false;haltSource();},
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
        // 止めている曲の続きを、ms の位置まで戻す(次の resume がそこから鳴らす)。先へは進めない・鳴らし始めた位置(startAt)より前へは戻さない・鳴っている間は何もしない。
        // smoothPerf を 0 に戻すのは、なめらかにした時計が前の位置を覚えていて、戻した分だけ止まって見えるため(2027-01-02)
        backTo:(ms)=>{const at=Math.max(startAt,Number(ms)/1000);if(playing||stopped||naturallyEnded||!(at<offsetSeconds))return false;offsetSeconds=at;smoothPerf=0;return true;},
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
  // 先読み。バトル中はライフが変わるたびに呼ばれるので、読めなかった曲は PRELOAD_MISS_MS のあいだ取りに行かない。
  // 代わりの曲を鳴らしている間の、頼まれた曲も取りに行かない(refetchStandIn が間をあけて取り直す)(2026-12-27)
  const PRELOAD_MISS_MS = 30000, preloadMissAt = new Map();
  const preloadBGM = (key) => {
    const track = resolveTrack(key); if (!track) return;
    const bufKey = sceneBufferKey(track.src);
    if ((standInLive() && standIn.key === track.id) || Date.now() - (preloadMissAt.get(bufKey) || 0) < PRELOAD_MISS_MS) return;
    loadBuffer(bufKey, null, true).then(() => rememberSongBuffer(bufKey)).catch((e) => { if (!(e && e.longEntry)) preloadMissAt.set(bufKey, Date.now()); });
  };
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
      jingleWaiting++;
      let buffer = null;
      try { buffer = await loadBuffer(JINGLE_FILES[key]); } finally { jingleWaiting--; }
      if (request !== bgmRequest || !enabled || pageHidden) return;
      stopJingles(); stopOthers();
      if (bgmLowering) applyTrackGain(resolveTrack(currentKey)); // 曲を下げている途中なら、音量を元へ。ジングルも同じつまみを通るので、下がったままだと無音になる(2026-12-27 ミハリの指摘)
      const ctx = await ensureAudioCtxRunning(); if (!ctx) return;
      if (request !== bgmRequest || !enabled || pageHidden) return; // 出口を待つ間に別の曲が頼まれたら、重ねない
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
  // もう鳴らさない場面の効果音を、まとめて手放す(rx に合う物だけ)。次に鳴らす時は、また読んで広げる。鳴っている途中の音は再生器が握っているので途切れない
  const releaseSE = (rx) => {
    for (let i = seBufferOrder.length - 1; i >= 0; i--) {
      const u = seBufferOrder[i]; if (!rx.test(u) || bufferInUse(u) || songBufferOrder.includes(u)) continue;
      seBufferOrder.splice(i, 1); buffers.delete(u);
    }
  };
  const preloadSE = (src) => (enabled && src ? loadBuffer(src).then(() => rememberSeBuffer(src)).catch(() => {}) : null); // 返すのは、読み終わりを待つための物(39-beat-quest-fx-se.jsx の順番待ち)
  // fg … 表の画面の音(事件簿の笑い声など)。裏の周回の効果音を止める印(backgroundSeQuiet)を見ない(fgSe と同じ考え・2026-11-27 r1126-072)
  // opts.db … その音だけの大きさの上げ下げ(dB・事件簿の素材ごとの基準そろえ。無ければ 0 = 今までどおり)
  // opts.rate … 鳴らす高さ(速さ)の倍率。同じ録音を、技ごとに高さを変えて使い回す時(モンサクの試合の音)。無ければ 1 = 今までどおり
  // opts.at … 何秒目から鳴らすか(鳴り始める直前に呼ぶ関数)。もらう演出で、読み込みが遅れた分と、とばした先に音を合わせる
  const playSeFileOn = async (src, fg, opts) => {
    // お知らせの音か。神殿の儀式(43-rite-fx.jsx)は fg を付けずに鳴らすので、裏の周回で鳴らさない時だけ除く
    const notice = UI_NOTICE_RE.test(String(src)) && (fg || !backgroundSeQuiet);
    if (notice && enabled) uiNotice();
    // ボスの登場の音(バトルだけが使う)。MFバトルカードにいるあいだは裏の周回のものなので鳴らさない(下の setBackgroundSeQuiet)
    if (!enabled || !src || (backgroundSeQuiet && !fg)) return null;
    await ensure(); if (!Tone || !seBus) return null;
    let buffer = null;
    try { buffer = await loadBuffer(src); } catch (e) { return null; }
    rememberSeBuffer(src);
    if (!enabled || pageHidden || (opts?.wanted && !opts.wanted())) return null;
    const ui = uiBusSe(src, fg, opts), front = ui && !questMix; // ビートクエスト専用の音量の間は、お知らせの音も同じ口から(1つだけ小さいままにしない)
    if (ui && rhythmPlayingNow()) return null;
    const from = Math.max(0, Number(typeof opts?.at === 'function' ? opts.at() : opts?.from) || 0); // 途中の秒から鳴らす。at = 鳴らす時に決める / from = 決まった秒
    if (from > 0 && from >= buffer.duration) return null;
    try {
      const player = new Tone.Player(buffer).connect(front ? uiBus : seBus);
      const trimDb = opts && Number.isFinite(opts.db) ? Math.max(-24, Math.min(6, opts.db)) : 0;
      // 大きさは時刻 0 から効かせる。.value に入れると Tone の先読みのぶん 0.1秒あとからになり、now で鳴らす音は、頭の 0.1秒だけ元の大きさのまま出て割れる(2026-12-24)
      if (trimDb) { try { player.volume.setValueAtTime(trimDb, 0); } catch (e) {} }
      if (Number.isFinite(opts?.rate) && opts.rate !== 1) { try { player.playbackRate = Math.max(0.4, Math.min(2.5, opts.rate)); } catch (e) {} }   // 高さ(速さ)を変えて鳴らす。渡した時だけ
      let done = false;
      const dispose = () => { if (done) return; done = true; try { player.dispose(); } catch (e) {} };
      player.onstop = dispose;
      if (notice) uiNotice();   // 読み込みに時間がかかった時のために、鳴る瞬間にももう1度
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
  const playSeFileAt = (src, opts) => playSeFileOn(src, false, opts); // 大きさ(db)と、鳴らし始める秒(from)を選べる口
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
        if (outletMayRebuild(mainWatch)) rebuildAudioCtx();
      }, marked ? 900 : 400);
    };
    step(false);
  };
  const setPageHidden = (hidden) => { pageHidden = !!hidden; ctxTimeMark = null; outletForget(); if (pageHidden) { stopInsertTail(); ++questAudioEpoch; questAudioNeedsClock = true; if (returnHealTimer) clearTimeout(returnHealTimer); returnHealTimer = null; ++bgmRequest; stopPreview(false); stopOthers(); stopJingles(); } else { if (currentKey) playBGM(currentKey); healAfterReturn(); } };
  const setEnabled = async (on) => { enabled = !!on; if (typeof window !== 'undefined') window.__mhAudioEnabled = enabled; applyRhythmMute(); applyFilmGain(); if (!enabled) { ++bgmRequest; stopPreview(false); stopOthers(); stopJingles(); { const want = nvAmbWant; void nvAmbient('none'); nvAmbWant = want; } } else if (currentKey) playBGM(currentKey); await ensure(); if (enabled) nvAmbientResume(); };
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
    else if (bgmSource) list.push({ ...entry('bgm', bgmSourceKey), standIn: standInLive(), holding: bgmHolding() }); // standIn … 頼まれた曲が読めず、代わりの曲を鳴らしている / holding … 次の曲が届くまで、前の曲を流したまま待っている
    return { enabled, ctxState: (() => { try { return getAudioCtx()?.state || 'none'; } catch (e) { return 'none'; } })(), playing: list };
  };
  // 「その場面で本来どの曲が鳴るはずか」も外から引けるようにする。
  // 検査がファイル名を書き写すと、既定を変えたときに黙って落ちるため。
  const debugExpectedSrc = (scene) => {
    const track = resolveTrack(scene === 'title' ? titleBgmKeyOf(DEFAULT_BGM_ARRANGEMENT) : DEFAULT_BGM_ARRANGEMENT[scene]);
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
      questClips.forEach((c) => add(c.buffer));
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
    MEM_HELD.add('音・ビートクエストの使う所', () => { let n = questWhole ? questWhole.bytes.byteLength : 0; for (const c of questClips.values()) n += bufferBytes(c.buffer) + (c.bytes ? c.bytes.byteLength : 0); for (const b of questKept.values()) n += b.byteLength; return n; });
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
      seBufferCount: seBufferOrder.length, seBufferNames: seBufferOrder.map((u) => String(u).split('/').pop()), seBufferMB: Math.round(seBufferOrder.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0) / 1048576),
      // 持っている音の大きさ(MB)と、起動してから解いた合計(MB)・回数。同じ曲を手放しては読み直すと、後ろの2つだけが増え続ける
      keptAudioMB: Math.round([...buffers.values()].reduce((sum, b) => sum + bufferBytes(b), 0) / 1048576),
      decodedMB: Math.round(decodedBytes / 1048576), decodeCount: decodedCount,
      ctxState: ctx ? ctx.state : 'none',
      sampleRate: ctx ? Math.round(ctx.sampleRate) : 0,
      // getAudioCtx()を呼ばない(見ただけで出口を作らない)。作る前は判定しようがないので false。
      // 画面を隠しているあいだは時計も止まるので、そこは見ない(戻った直後の誤判定を防ぐ)
      stalled: ctx && !pageHidden ? ctxClockStalled() : false,
      rebuilds: ctxRebuildCount,
      toneRebuilds: toneRebuildCount,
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
  let questAmbPct = null; // ビートクエスト専用の環境音の目盛り(無ければ効果音の目盛り)。式は効果音と同じ3乗(2026-12-29 r1226-414。前の、環境音だけのゆるい曲線はやめた)
  const ambBase = () => (questAmbPct !== null && !nvVol ? _gainFromPct(questAmbPct) : nvSeBase());
  const nvApplyBuses = () => {
    if (!Tone) return;
    const base = nvSeBase();
    if (seBus) { try { seBus.gain.rampTo(base * nvScale('se'), 0.05); } catch (e) {} }
    if (nvAmbBus) { try { nvAmbBus.gain.rampTo(ambBase() * nvScale('amb') * ambUnder(), 0.05); } catch (e) {} }
    if (nvClockBus) { try { nvClockBus.gain.rampTo(base * nvScale('clock'), 0.05); } catch (e) {} }
  };
  // 曲の下に敷く環境音の大きさ(特別編だけが渡す dB。null なら今までどおり)。-20 LUFS にそろえた曲と、録音の環境音(いちばん大きい暖炉で -30 LUFS)の間を、
  //   音量の設定がどこでもこの dB 以上あける。曲と効果音は音量のカーブが違い、初期値の 30 では、そのまま敷くと環境音のほうが曲より大きくなる
  let nvAmbUnderDb = null;
  const ambUnder = () => {
    const song = nvBgmBase() * nvScale('bgm'), amb = nvSeBase() * nvScale('amb');
    return nvAmbUnderDb === null || !(song > 0) || !(amb > 0) ? 1 : Math.min(1, song * Math.pow(10, (10 - nvAmbUnderDb) / 20) / amb);
  };
  const setAmbientUnder = (db) => {
    const next = Number.isFinite(db) ? db : null;
    if (nvAmbUnderDb === next) return;
    nvAmbUnderDb = next;
    if (nvAmbBus) { try { nvAmbBus.gain.rampTo(ambBase() * nvScale('amb') * ambUnder(), 1.2); } catch (e) {} }
  };
  const nvBusOf = (k) => {
    if (!Tone) return null;
    const base = nvSeBase();
    if (k === 'amb') { if (!nvAmbBus) { nvAmbBus = new Tone.Gain(ambBase() * nvScale('amb')).toDestination(); nvAmbBus.gain.value = ambBase() * nvScale('amb') * ambUnder(); } return nvAmbBus; }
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
    nvApplyBuses(); applyFilmGain();
    if (bgmLowering && bgmSource) return; // 前の曲を小さくしている途中。大きさは次の曲から効く(ここで入れると、前の曲がいきなり大きく戻る)
    try { applyNowGain(); } catch (e) {}
  };
  // 代わりの曲を下げている途中は、音量をここで入れない(下げるのが止まり、大きく戻る)。新しい音量は、替わった曲から効く。0 はすぐ止める
  const setBgmVolume = (pct) => { if (questHeldPct !== null) { questHeldPct = pct; return; } bgmVolumePct = pct; applyFilmGain(); if (!(pct > 0 && standInSwapping(currentKey))) applyNowGain(); if (nvAmbUnderDb !== null) nvApplyBuses(); if (pct <= 0) { stopPreview(false); stopOthers(); } else if (enabled && currentKey && !previewKey) playBGM(currentKey); };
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
      //   ドゥーンは -2dB(2026-12-24)。2dB だと効果音の音量100で波の山が 1.6 になり、上限の 1.0 で切れて割れていた。500Hz から上の大きさは変わらない
      const bt = t + 0.42;
      const boom = new Tone.MembraneSynth({ pitchDecay: 0.08, octaves: 8, envelope: { attack: 0.001, decay: 0.6, sustain: 0 }, volume: -2 }).connect(seBus);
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
        // ビートクエスト第1章の場所(39-beat-quest-story-sound.jsx)。bqAir は「音が無い」場面の、ごく小さい空気の音
        bqAir: ['rec:draft-'], bqRoom: ['rec:draft'], bqCellar: ['rec:hollow-', 'rec:drip-'], bqInn: ['rec:fire-'], bqWind: ['rec:windSoft-'], bqGale: ['rec:wind-'], bqCave: ['rec:dungeon-', 'rec:drip'], bqNight: ['rec:windSoft-', 'rec:fire-'], bqLow: ['rec:hollow-'], // 音量の初めの設定(30)では環境音が曲より大きくなりやすいので、曲より下に来るよう半分の層を使う
        // 第2章から先の場所(番号21・r1226-729・745)。名前の付け方は 39-beat-quest-story-sound.jsx の BEAT_QUEST_FAR_AMB
        bqHarbor: ['rec:harbor'], bqHarborIn: ['rec:harbor-'], bqLight: ['rec:lighthouse'], bqAbyss: ['rec:abyss'], bqIsland: ['rec:island'], bqCape: ['rec:cape'], bqForest: ['rec:forest'], bqInsects: ['rec:insects'], bqBrook: ['rec:brook', 'rec:forest-'],
        bqSquare: ['rec:square'], bqCanal: ['rec:canal'], bqCavern: ['rec:cavern', 'rec:drip-'], bqClock: ['rec:clockHall'], bqStars: ['rec:stars'], bqHall: ['rec:hall'],
        bq0Out: ['rec:windSoft'], bq0Room: ['rec:draft'], // 部屋は館の room と同じすきま風(小さい層 draft- だと環境音の幅 -42dB を下回った・12/19)
      };
      //  録音の環境音(輪にした mp3)
      const NV_AMB_REC = {
        fire: 'audio/nv-amb-fire.mp3', windSoft: 'audio/nv-amb-wind-soft.mp3', wind: 'audio/nv-amb-wind.mp3', blizzard: 'audio/nv-amb-blizzard.mp3',
        wallWind: 'audio/nv-amb-wall-wind.mp3', draft: 'audio/nv-amb-draft.mp3', hollow: 'audio/nv-amb-hollow.mp3', dungeon: 'audio/nv-amb-dungeon.mp3',
        drip: 'audio/nv-amb-drip.mp3', boil: 'audio/nv-amb-boil.mp3',
        harbor: 'audio/amb-harbor.mp3', lighthouse: 'audio/amb-lighthouse.mp3', abyss: 'audio/amb-abyss.mp3', island: 'audio/amb-island.mp3', cape: 'audio/amb-cape.mp3', forest: 'audio/amb-forest.mp3', insects: 'audio/amb-insects.mp3', brook: 'audio/amb-brook.mp3',
        square: 'audio/amb-square.mp3', canal: 'audio/amb-canal.mp3', cavern: 'audio/amb-cavern.mp3', clockHall: 'audio/amb-clock.mp3', stars: 'audio/amb-stars.mp3', hall: 'audio/amb-hall.mp3',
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
  // ボタンと画面の音(2026-12-22 社長「11種類で入れる」)。出口は uiBus(効果音の音量に従う・全体ミュートにも従う)。裏のバトルの音を止める印は見ない
  //   1日に何百回も鳴るので、①起動のあとで11本を先に広げて持っておく(合わせて約1MB。ほかの音の入れ替えに巻きこまれないよう別に持つ)
  //   ②前の音が残っていれば、すぐ小さくして止めてから鳴らす(速く続けて押しても重ならない)③予約の 0.1秒(Tone の先読み)を待たずに、その場で鳴らす
  //   まだ読めていない・読めなかった時は、今までの「ピッ」を鳴らす
  const UI_SE = Object.freeze({
    tap: 'audio/se-ui-tap.mp3', tab: 'audio/se-ui-tab.mp3', back: 'audio/se-ui-back.mp3', on: 'audio/se-ui-on.mp3', off: 'audio/se-ui-off.mp3',
    open: 'audio/se-ui-open.mp3', close: 'audio/se-ui-close.mp3', decide: 'audio/se-ui-decide.mp3', go: 'audio/se-ui-go.mp3', buy: 'audio/se-ui-buy.mp3', error: 'audio/se-ui-error.mp3',
  });
  // 1つの操作で鳴る「お知らせの音」は1つだけ(2026-12-22 窓口の決め)。買えた・もらった・上がった・強化した音が鳴る時は、押したボタンの音を出さない。
  //   効かせる所はここだけ(ファイルの音は、どの画面からも playSeFileOn を通る)
  //   ①鳴っているボタンの音をすぐ止める ②直後の「窓が開く」などの音も出さない ③「買う」「決定」は UI_HOLD_MS だけ待ち、その間にお知らせの音が来たら鳴らさない(買えなかった時は、ボタンの音が鳴る)
  const UI_NOTICE_RE = /\/se-(rw-|rt-|ho-reset|lf-(gift|love|like|soso|bond|makeup)|su-(levelup|gather|win|lose|success))/;
  const UI_HOLD = new Set(['buy', 'decide']), UI_HOLD_MS = 120, UI_QUIET_MS = 250;
  let uiQuietUntil = 0, uiHoldTimer = null;
  const uiNotice = () => { uiQuietUntil = uiNow() + UI_QUIET_MS; if (uiHoldTimer) { clearTimeout(uiHoldTimer); uiHoldTimer = null; } if (uiSeLast) uiSeLast.stop(); };
  // ボタンと同じ口(uiBus)から鳴らしてよい、音のファイルの一覧(2026-12-22 社長「お知らせの音だけ鳴らす」)。
  //   モンヒロビートの画面と、裏で周回したままの助手ライフでは、裏のバトルの音を消すために効果音の口(seBus)を 0 にしている。
  //   そこで鳴らしたい音だけを、名前を1つずつ書いて許す。ここに無い音は、今までどおり seBus だけ。戦いの音は入れない(裏のバトルの音が漏れる)
  //   どちらの口も効果音の音量と消音に従う。演奏の最中は鳴らさない。HOME まわりの homeSe(裏の周回でも呼ばれる)は back の印で seBus のまま
  const UI_BUS_SE = new Set([
    'lf-bond', 'lf-door', 'lf-door-s', 'lf-dress', 'lf-gift', 'lf-grab', 'lf-hush', 'lf-like', 'lf-love', 'lf-makeup', 'lf-poke', 'lf-put', 'lf-soso',
    'rw-buy', 'rw-gift', 'rw-happy', 'rw-regist', 'rw-small', 'rw-special',
    'su-step', 'su-appear', 'su-drum', 'su-great', 'su-success',
    'su-use', 'su-win', 'su-lose',
  ].map((name) => `audio/se-${name}.mp3`));
  const uiBusSe = (src, fg, opts) => !!(fg && uiBus && UI_BUS_SE.has(String(src)) && !(opts && opts.back));
  const rhythmPlayingNow = () => typeof document !== 'undefined' && !!document.querySelector('[data-rhythm-play-area]');
  const uiSeBuffers = new Map();
  let uiSeLast = null, uiSeLastAt = 0;
  const prepareUiSe = () => Promise.all(Object.entries(UI_SE).map(([kind, src]) => (uiSeBuffers.has(kind) ? null
    : loadBuffer(src).then((b) => { uiSeBuffers.set(kind, b); buffers.delete(src); }).catch(() => {}))));
  const uiNow = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  // ビートクエストのお話で環境音だけの場面の「次へ」(2026-12-28)。静かな場面でいちばん目立つ音になるので、環境音より小さくなる所まで、多くて 8dB 下げる。
  //   専用の音量で環境音だけを上げている時は、押す音の方がもう小さいので、その分は下げない(-33・-41 = 目盛り100でそのまま鳴らした時の大きさ dB)
  const quietTapDb = () => { const dB = (g) => 20 * Math.log10(Math.max(1e-6, g)), over = -33 + dB(_gainFromPct(uiSeVolumePct)) - (-41 + dB(_gainFromPct(questAmbPct ?? seVolumePct))); return -Math.min(8, Math.max(0, over + 3.5)); };
  const uiTap = async (kind = 'tap', held = false, db = 0) => {
    if (!enabled) return;
    await ensure();
    if (!Tone || !uiBus) return;
    const now = uiNow();
    if (now < uiQuietUntil && !held) return;   // お知らせの音が鳴り始めたところ
    if (!held) {
      if (now - uiSeLastAt < 30) return;   // 1回押したのに2つ届いた時
      uiSeLastAt = now;
      if (uiHoldTimer) { clearTimeout(uiHoldTimer); uiHoldTimer = null; }
      if (UI_HOLD.has(kind)) { uiHoldTimer = setTimeout(() => { uiHoldTimer = null; void uiTap(kind, true, db); }, UI_HOLD_MS); return; }
    }
    const buffer = uiSeBuffers.get(UI_SE[kind] ? kind : 'tap');
    if (buffer) {
      try {
        const at = typeof Tone.immediate === 'function' ? Tone.immediate() : Tone.now();
        if (uiSeLast) uiSeLast.stop();
        const player = new Tone.Player(buffer).connect(uiBus); if (db) { try { player.volume.setValueAtTime(db, 0); } catch (e) {} }
        let done = false;
        const me = { kind, dispose: () => { if (done) return; done = true; if (uiSeLast === me) uiSeLast = null; try { player.dispose(); } catch (e) {} },
          // 小さくするのも止めるのも、音の時計で今すぐ予約する(時刻を渡さないと先読みの 0.1秒あとから小さくなり、その前にぷつっと切れる。タイマーだけだと、重い時に前の音が残る)。続けて押せる間隔(30ms)より短く消し切る
          stop: () => { if (done) return; try { const t = typeof Tone.immediate === 'function' ? Tone.immediate() : Tone.now(); player.volume.rampTo(-60, 0.016, t); player.stop(t + 0.02); } catch (e) {} setTimeout(me.dispose, 80); } };
        player.onstop = me.dispose;
        uiSeLast = me;
        player.start(at);
        return;
      } catch (e) {}
    } else if (!uiSeBuffers.size) void prepareUiSe();
    const t = Tone.now(); const s = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.02 }, volume: -16 }).connect(uiBus); s.triggerAttackRelease('C6', '64n', t); setTimeout(() => { try { s.dispose(); } catch (e) {} }, 200);
  };
  const uiSeState = () => ({ ready: uiSeBuffers.size, last: uiSeLast ? uiSeLast.kind : null }); // 検査が見る口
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
  return { readOutletLog, outletSnap, healBeforeRhythm, outletMade: () => ctxRebuildCount, prepareQuestClip, keepQuestClips, dropQuestParts, hasQuestClip, isQuestPartKept, isQuestNetFull: () => questNet >= QUEST_NET_MAX, questClipStart: (id) => { const c = questClips.get(id); return c && c.buffer ? c.startSec : null; }, questWholeSong: () => (questWhole ? questWhole.url : null), setBgmScene, setQuestChoosing, setQuestMix, settleQuestMix, quietTapDb, setAmbientUnder, primeBGM, releaseSE, playSeFileAt, nvAmbient, playBeatQuestPrologueVocal, nvSynthOut, openFilmSong, prepareFilmSong, dropFilmBytes, setNovelVolume, novelOutLevels, nvMeter, novelVolume: () => (nvVol ? { ...nvVol } : null), currentBgmKey: () => currentKey, soundingBgmKey: () => (bgmSource ? bgmSoundId : null), previewingKey: () => previewKey, audioUrl: audioUrlWithKey, isBackgroundSeQuiet, uiBusSeList: () => [...UI_BUS_SE], setVideoHold, videoGain, setStoryEndFade, setStoryOpenFade, playSeFile, fgPlaySeFile, preloadSE, playBGM, fadeToBGM, fadeOutBGM, stopBGM, setBgmOnce, startRhythmTrack, previewBGM, stopPreview, setEnabled, isEnabled, setSeVolume, setUiSeVolume, uiSeVolume, uiTap, uiSeState, setBgmVolume, unlock, resumeIfNeeded, setPageHidden, preloadBGM, prepareBGM, prepareSE, playJingle, ensurePlaying, isContextRunning, diagnose, heldAudioMB, playTestTone, repair, se, fgSe, setBackgroundSeQuiet };
})();

// 押したボタンの種類(Audio_.uiTap に渡す名前)。画面ごとに書かず、ここ1か所で見分ける。
//   決め打ちしたいボタンには data-ui-se="decide" のように付ける(いちばん先に見る)
//   画面が自分で専用の音(SeKit)を鳴らすボタンには data-ui-se="none" を付ける(共通の音は鳴らない)
const UI_SE_WINDOW = '[role="dialog"],[aria-modal="true"]';
const uiSeKindOf = (btn) => {
  if (!btn || !btn.getAttribute) return 'tap';
  const own = btn.getAttribute('data-ui-se');
  if (own) return own;
  if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return 'error';
  const role = btn.getAttribute('role'), checked = btn.getAttribute('aria-checked'), pressed = btn.getAttribute('aria-pressed');
  if (role === 'switch' || role === 'checkbox') return (checked ?? pressed) === 'true' ? 'off' : 'on';
  const text = String(btn.textContent || '').replace(/\s+/g, ''), label = text || String(btn.getAttribute('aria-label') || '').replace(/\s+/g, '');
  if (pressed !== null && /(ON|OFF|オン|オフ)$/i.test(text)) return pressed === 'true' ? 'off' : 'on';
  if (role === 'tab' || role === 'radio' || btn.hasAttribute('aria-selected') || pressed !== null) return 'tab';
  if (/^(←.*|[‹＜<×✕✖]|閉じる|とじる|戻る|もどる|キャンセル|やめる|中断|.{1,10}(に|へ)戻る|.{0,8}を?閉じる)$/.test(label)) return btn.closest(UI_SE_WINDOW) ? 'close' : 'back';
  if (label.length <= 14) {
    if (/(買う|購入する|交換する)$/.test(label)) return 'buy';
    if (/(出撃|はじめる|始める|スタート|開始|挑戦する|リトライ)$/.test(label)) return 'go';
    if (/^(決定|OK|ＯＫ|はい|.{0,6}確認|.{0,6}使う|.{0,6}受け取る|.{1,8}する)$/i.test(label)) return 'decide';
  }
  return 'tap';
};
