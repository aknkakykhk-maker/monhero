const Audio_ = (() => {
  let Tone = null,
    ready = false,
    loading = null,
    started = false;
  let reverb = null,
    seBus = null;
  let audioCtx = null,
    bgmGain = null,
    masterOut = null,
    analyser = null,
    analyserData = null;
  let videoHold = false;
  let toolHold = false,
    toolHoldPrevToneMute = null;
  let ctxTimeMark = null,
    ctxRebuildCount = 0,
    toneLoadFailed = false;
  const buffers = new Map();
  const loadingBuffers = new Map();
  let decodedBytes = 0,
    decodedCount = 0;
  const liveLongChunks = new Set();
  const bufferBytes = buffer => {
    try {
      return Math.max(0, Math.floor(buffer.length * buffer.numberOfChannels * 4));
    } catch (e) {
      return 0;
    }
  };
  const SONG_BUFFER_KEEP = 4;
  const SONG_BUFFER_MAX_BYTES = 120 * 1048576;
  const songBufferOrder = [];
  const forcedSongBytes = new Map();
  const BGM_LIGHT_KEY = 'mh_bgm_light_v1';
  const BGM_LIGHT_RATE = 24000,
    BGM_LIGHT_KEEP = 2,
    BGM_LIGHT_SUFFIX = '#light';
  const bgmLightOn = () => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(BGM_LIGHT_KEY) === 'on';
    } catch (e) {
      return false;
    }
  };
  const sceneBufferKey = src => bgmLightOn() ? src + BGM_LIGHT_SUFFIX : src;
  const lightOrder = [];
  const lightenBuffer = buffer => new Promise(resolve => {
    let settled = false;
    const finish = b => {
      if (settled) return;
      settled = true;
      resolve(b && b.length ? b : buffer);
    };
    try {
      const OAC = typeof window !== 'undefined' ? window.OfflineAudioContext || window.webkitOfflineAudioContext : null;
      if (!OAC || !buffer || buffer.sampleRate <= BGM_LIGHT_RATE) {
        finish(buffer);
        return;
      }
      const length = Math.max(1, Math.round(buffer.duration * BGM_LIGHT_RATE));
      const off = new OAC(buffer.numberOfChannels, length, BGM_LIGHT_RATE);
      const src = off.createBufferSource();
      src.buffer = buffer;
      src.connect(off.destination);
      src.start(0);
      off.oncomplete = e => finish(e && e.renderedBuffer);
      const p = off.startRendering();
      if (p && p.then) p.then(finish, () => finish(buffer));
    } catch (e) {
      finish(buffer);
    }
  });
  let bgmSource = null,
    bgmSourceKey = null,
    bgmRequest = 0,
    previewSource = null,
    previewKey = null,
    previewRequest = 0;
  let jingleSource = null,
    jingleTimer = null;
  let bgmOnce = null;
  let currentKey = null,
    bgmVolumePct = 0,
    seVolumePct = 0,
    pageHidden = false;
  let uiBus = null,
    uiSeVolumePct = 0;
  let nvVol = null;
  const nvScale = k => nvVol && Number.isFinite(nvVol[k]) ? Math.max(0, Math.min(1, nvVol[k])) : 1;
  let nvAmbBus = null,
    nvClockBus = null;
  let backgroundSeQuiet = false;
  let enabled = false;
  const activeRhythmGains = new Set();
  const rhythmBuffersInUse = new Set();
  const applyRhythmMute = () => {
    activeRhythmGains.forEach(entry => {
      entry.node.gain.value = enabled ? entry.raw : 0;
    });
  };
  const load = () => {
    if (ready) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(res => {
      if (typeof window !== 'undefined' && window.Tone) {
        Tone = window.Tone;
        res();
        return;
      }
      if (typeof document === 'undefined') {
        res();
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js';
      s.integrity = 'sha384-c6Uo4N9c3SOEigMVzP6IshUG1wQ5uMp3xeoQFiHWAQ86joWdgyajkvopySyKy/Z6';
      s.crossOrigin = 'anonymous';
      s.onload = () => {
        Tone = window.Tone;
        res();
      };
      s.onerror = () => {
        toneLoadFailed = true;
        res();
      };
      document.head.appendChild(s);
    }).then(async () => {
      if (!Tone) {
        toneLoadFailed = true;
        return;
      }
      try {
        try {
          const toneCtx = Tone.getContext && Tone.getContext();
          if (toneCtx && 'updateInterval' in toneCtx) toneCtx.updateInterval = 0.25;
        } catch (e) {}
        seBus = new Tone.Gain(nvSeBase() * nvScale('se')).toDestination();
        uiBus = new Tone.Gain(_gainFromPct(uiSeVolumePct)).toDestination();
        reverb = new Tone.Reverb({
          decay: 2.4,
          wet: 0.22
        }).connect(seBus);
        try {
          await reverb.ready;
        } catch (e) {}
        ready = true;
      } catch (e) {}
    });
    return loading;
  };
  const ensure = async () => {
    await load();
    if (Tone && !started) {
      try {
        await Tone.start();
        started = true;
      } catch (e) {}
    }
  };
  const JINGLE_FILES = {
    victory: 'audio/jingle-victory.mp3'
  };
  const AUDIO_CACHE_KEYS = {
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
    "audio/bgm-beyond-the-falling-sky.mp3": "91e048c11230",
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
    "audio/se-flower-story-applause.mp3": "8cbd612de01b",
    "audio/se-flower-story-cheer-claps.mp3": "a1e4b639e7d0",
    "audio/se-flower-story-lab-blast.mp3": "5e1bbc9652a4",
    "audio/se-flower-story-laugh-claps.mp3": "25d4beb517d5",
    "audio/se-flower-story-mic-check.mp3": "fb37ba1ae058",
    "audio/se-flower-story-shutter.mp3": "38601aa36007",
    "audio/se-flower-story-toy-santa.mp3": "bca1505486be",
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
    "audio/綺季一閃_～花雪に舞う詠姫～.mp3": "099d201c53b1"
  };
  const audioUrlWithKey = url => {
    const key = AUDIO_CACHE_KEYS[url];
    return key ? `${url}?v=${key}` : url;
  };
  const MH_VOLUME_CURVE_K = {
    se: 3,
    bgm: 4
  };
  const mhVolumeCurve = (pct, k) => {
    const n = Number(pct);
    return !Number.isFinite(n) || n <= 0 ? 0 : Math.pow(Math.min(100, n) / 100, k);
  };
  const _gainFromPct = pct => mhVolumeCurve(pct, MH_VOLUME_CURVE_K.se);
  const _bgmGain = pct => mhVolumeCurve(pct, MH_VOLUME_CURVE_K.bgm) * 0.55;
  const nvBgmBase = () => nvVol ? bgmVolumePct > 0 ? _bgmGain(100) : 0 : _bgmGain(bgmVolumePct);
  const nvSeBase = () => nvVol ? seVolumePct > 0 ? _gainFromPct(100) : 0 : _gainFromPct(seVolumePct);
  const buildAudioGraph = ctx => {
    masterOut = ctx.createGain();
    masterOut.gain.value = videoHold ? 0 : 1;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;
    try {
      analyserData = new Float32Array(analyser.fftSize);
    } catch (e) {
      analyserData = null;
    }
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
    } catch (e) {
      audioCtx = null;
      bgmGain = null;
      masterOut = null;
      analyser = null;
      analyserData = null;
    }
    return audioCtx;
  };
  const ctxClockStalled = () => {
    const ctx = audioCtx;
    if (!ctx || ctx.state !== 'running') return false;
    const now = Date.now(),
      time = ctx.currentTime;
    if (!ctxTimeMark) {
      ctxTimeMark = {
        at: now,
        time
      };
      return false;
    }
    const elapsed = now - ctxTimeMark.at;
    if (elapsed < 500) return false;
    const advanced = time - ctxTimeMark.time;
    ctxTimeMark = {
      at: now,
      time
    };
    return advanced < elapsed / 1000 * 0.2;
  };
  let resumeOnGestureBound = false;
  let questAudioEpoch = 0,
    questAudioNeedsClock = false,
    questAudioWait = null;
  let healOnGesture = false;
  const bindResumeOnGesture = () => {
    if (resumeOnGestureBound || typeof document === 'undefined') return;
    resumeOnGestureBound = true;
    const onGesture = () => {
      const ctx = audioCtx;
      if (!ctx) return;
      if (questAudioWait?.current()) {
        resumeAudioCtxNoWait();
        return;
      }
      if (healOnGesture && !activeRhythmGains.size && enabled && !pageHidden) {
        healOnGesture = false;
        rebuildAudioCtx();
        return;
      }
      if (ctx.state === 'running') return;
      let done = null;
      try {
        done = ctx.resume();
      } catch (e) {}
      let once = false;
      const after = () => {
        if (once) return;
        once = true;
        ctxTimeMark = null;
        if (!questAudioWait?.current() && audioCtx === ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !activeRhythmGains.size && enabled && !pageHidden) {
          rebuildAudioCtx();
          return;
        }
        if (audioCtx && audioCtx.state === 'running' && enabled && !pageHidden && currentKey && !bgmSource && !jingleSource && !previewSource) playBGM(currentKey);
      };
      if (done && done.then) {
        done.then(after, after);
        setTimeout(after, 800);
      } else setTimeout(after, 0);
    };
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(type => {
      try {
        document.addEventListener(type, onGesture, {
          capture: true,
          passive: true
        });
      } catch (e) {
        document.addEventListener(type, onGesture, true);
      }
    });
  };
  const resumeAudioCtxNoWait = () => {
    const ctx = getAudioCtx();
    if (ctx && ctx.state !== 'running') {
      try {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
    }
    return ctx;
  };
  const ensureAudioCtxRunning = async () => {
    const ctx = getAudioCtx();
    if (ctx && ctx.state !== 'running') {
      try {
        await ctx.resume();
      } catch (e) {}
    }
    return ctx;
  };
  const decode = (ctx, data) => new Promise((resolve, reject) => {
    let settled = false;
    const ok = value => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };
    const ng = error => {
      if (!settled) {
        settled = true;
        reject(error);
      }
    };
    try {
      const p = ctx.decodeAudioData(data, ok, ng);
      if (p && p.then) p.then(ok, ng);
    } catch (e) {
      ng(e);
    }
  });
  const bufferInUse = url => {
    const buffer = buffers.get(url);
    if (!buffer) return false;
    if (bgmSource && bgmSource.buffer === buffer) return true;
    if (previewSource && previewSource.buffer === buffer) return true;
    if (rhythmBuffersInUse.has(buffer)) return true;
    const scene = currentKey ? resolveTrack(currentKey) : null;
    return !!(scene && (scene.src === url || scene.src + BGM_LIGHT_SUFFIX === url));
  };
  const rememberSongBuffer = url => {
    if (String(url).endsWith(BGM_LIGHT_SUFFIX)) {
      const li = lightOrder.indexOf(url);
      if (li >= 0) lightOrder.splice(li, 1);
      lightOrder.push(url);
      for (let i = 0; lightOrder.length > BGM_LIGHT_KEEP && i < lightOrder.length - 1;) {
        const old = lightOrder[i];
        if (bufferInUse(old)) {
          i++;
          continue;
        }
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
      if (bufferInUse(old)) {
        i++;
        continue;
      }
      songBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
    const keptBytes = () => songBufferOrder.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0);
    for (let i = 0; i < songBufferOrder.length - 1 && keptBytes() > SONG_BUFFER_MAX_BYTES;) {
      const old = songBufferOrder[i];
      if (bufferInUse(old)) {
        i++;
        continue;
      }
      songBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
  };
  const releaseIdleSongBuffers = () => {
    for (let i = 0; i < songBufferOrder.length;) {
      const old = songBufferOrder[i];
      if (bufferInUse(old)) {
        i++;
        continue;
      }
      songBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
    for (let i = 0; i < lightOrder.length;) {
      const old = lightOrder[i];
      if (bufferInUse(old)) {
        i++;
        continue;
      }
      lightOrder.splice(i, 1);
      buffers.delete(old);
    }
  };
  const loadBuffer = (key, data = null, sceneBgm = false, rhythm = false) => {
    if (buffers.has(key)) return Promise.resolve(buffers.get(key));
    if (loadingBuffers.has(key)) return loadingBuffers.get(key);
    const ctx = getAudioCtx();
    if (!ctx || !data && typeof fetch !== 'function') return Promise.reject(new Error('Web Audio unavailable'));
    const light = String(key).endsWith(BGM_LIGHT_SUFFIX);
    const url = light ? String(key).slice(0, -BGM_LIGHT_SUFFIX.length) : key;
    const request = (data ? Promise.resolve(data) : longSongBytes.has(url) || sceneBgm && bgmLongBytes.has(url) ? Promise.resolve(null) : fetch(audioUrlWithKey(url), {
      cache: 'force-cache'
    }).then(res => {
      if (!res.ok) throw new Error(`audio fetch failed: ${res.status}`);
      return res.arrayBuffer();
    })).then(bytes => {
      const known = longSongBytes.get(url) || (sceneBgm ? bgmLongBytes.get(url) : null);
      if (known) throw longSongError(known);
      const minSec = Math.min(rhythm ? rhythmLongSec() : LONG_SONG_SEC, sceneBgm ? BGM_LONG_SEC : Infinity);
      if (!data && bytes.byteLength >= minSec * 900) {
        const entry = longEntryOf(url, new Uint8Array(bytes), rhythm ? rhythmLongSec() : LONG_SONG_SEC);
        if (entry.long) throw longSongError(entry);
        if (sceneBgm && entry.sec > BGM_LONG_SEC) {
          rememberBgmLong(entry);
          throw longSongError(entry);
        }
      }
      return decode(ctx, bytes);
    }).then(decoded => {
      decodedBytes += bufferBytes(decoded);
      decodedCount += 1;
      return light ? lightenBuffer(decoded) : decoded;
    }).then(buffer => {
      buffers.set(key, buffer);
      return buffer;
    }).finally(() => loadingBuffers.delete(key));
    loadingBuffers.set(key, request);
    return request;
  };
  const stopSource = source => {
    if (source) {
      try {
        source.onended = null;
        source.stop();
      } catch (e) {}
      try {
        source.disconnect();
      } catch (e) {}
    }
  };
  const stopJingles = () => {
    if (jingleTimer) clearTimeout(jingleTimer);
    jingleTimer = null;
    stopSource(jingleSource);
    jingleSource = null;
  };
  const stopOthers = () => {
    stopSource(bgmSource);
    bgmSource = null;
    bgmSourceKey = null;
  };
  const resolveTrack = key => BGM_TRACK_BY_ID[key] || BGM_TRACK_BY_KEY[key] || null;
  const safeTrackGain = track => Math.max(0, Math.min(1.25, Number.isFinite(track?.gain) ? track.gain : 1));
  const applyTrackGain = track => {
    if (bgmGain) {
      try {
        bgmGain.gain.cancelScheduledValues(0);
      } catch (e) {}
      bgmGain.gain.value = Math.min(1, nvBgmBase() * safeTrackGain(track) * nvScale('bgm'));
    }
  };
  const startBgmBuffer = (key, track, buffer, request) => {
    const ctx = getAudioCtx();
    if (!ctx || request !== bgmRequest || key !== currentKey || !enabled || bgmVolumePct <= 0 || pageHidden || jingleSource || previewSource) return;
    if (bgmSource && bgmSourceKey === key) return;
    stopOthers();
    const source = ctx.createBufferSource();
    applyTrackGain(track);
    const once = !!(bgmOnce && bgmOnce.key === key);
    source.buffer = buffer;
    source.loop = once ? false : track.loop !== false;
    source.connect(bgmGain);
    bgmSource = source;
    bgmSourceKey = key;
    source.onended = () => {
      if (bgmSource !== source) return;
      bgmSource = null;
      bgmSourceKey = null;
      const o = bgmOnce;
      if (once && o && o.key === key && currentKey === key) {
        bgmOnce = null;
        try {
          o.onEnd && o.onEnd();
        } catch (e) {}
      }
    };
    try {
      source.start(0);
    } catch (e) {
      stopOthers();
      return;
    }
    if (ctx.state !== 'running') resumeAudioCtxNoWait();
  };
  const startBgmLong = async (key, track, entry, request) => {
    const ctx = getAudioCtx();
    const stale = () => !ctx || ctx !== getAudioCtx() || request !== bgmRequest || key !== currentKey || !enabled || bgmVolumePct <= 0 || pageHidden || jingleSource || previewSource;
    if (stale() || bgmSource && bgmSourceKey === key) return;
    let long = null;
    try {
      long = await openLongSong(ctx, entry);
    } catch (e) {
      return;
    }
    if (stale() || bgmSource && bgmSourceKey === key || !bgmGain) {
      long.release();
      return;
    }
    stopOthers();
    applyTrackGain(track);
    const once = !!(bgmOnce && bgmOnce.key === key);
    const holder = {
      buffer: null,
      longSong: long,
      onended: null,
      stop: () => long.release(),
      disconnect: () => {}
    };
    bgmSource = holder;
    bgmSourceKey = key;
    holder.onended = () => {
      if (bgmSource !== holder) return;
      bgmSource = null;
      bgmSourceKey = null;
      const o = bgmOnce;
      if (once && o && o.key === key && currentKey === key) {
        bgmOnce = null;
        try {
          o.onEnd && o.onEnd();
        } catch (e) {}
      }
    };
    const fromSec = typeof window !== 'undefined' && Number.isFinite(Number(window.__mhTestLongBgmFromSec)) ? Math.max(0, Math.min(long.duration - 0.5, Number(window.__mhTestLongBgmFromSec))) : 0;
    if (fromSec > 0) {
      try {
        await long.ready(fromSec);
      } catch (e) {}
      if (stale() || bgmSource !== holder) {
        if (bgmSource !== holder) long.release();
        return;
      }
    }
    const t0 = long.playFrom(fromSec, bgmGain, () => {
      const f = holder.onended;
      if (f) f();
    }, {
      loop: once ? false : track.loop !== false
    });
    if (t0 === false) {
      stopOthers();
      return;
    }
    if (ctx.state !== 'running') resumeAudioCtxNoWait();
  };
  const playBGM = key => {
    forcedSongBytes.clear();
    const track = resolveTrack(key);
    if (!track) {
      const o = bgmOnce;
      if (o && o.key === key) {
        bgmOnce = null;
        try {
          o.onFail && o.onFail();
        } catch (e) {}
      }
      return Promise.resolve();
    }
    if (bgmOnce && bgmOnce.key !== track.id) bgmOnce = null;
    currentKey = track.id;
    const request = ++bgmRequest;
    if (bgmSourceKey && bgmSourceKey !== track.id) stopOthers();
    if (!enabled || bgmVolumePct <= 0 || pageHidden) {
      stopOthers();
      stopJingles();
      return Promise.resolve();
    }
    resumeAudioCtxNoWait();
    const bufKey = sceneBufferKey(track.src);
    if (buffers.has(bufKey)) {
      startBgmBuffer(track.id, track, buffers.get(bufKey), request);
      rememberSongBuffer(bufKey);
      return Promise.resolve();
    }
    if (bgmLongEntry(track.src)) return startBgmLong(track.id, track, bgmLongEntry(track.src), request);
    const started = buffer => {
      rememberSongBuffer(bufKey);
      startBgmBuffer(track.id, track, buffer, request);
    };
    const stillWanted = () => request === bgmRequest && currentKey === track.id;
    return loadBuffer(bufKey, null, true).then(started).catch(e => {
      if (e && e.longEntry) return startBgmLong(track.id, track, e.longEntry, request);
      if (stillWanted()) {
        releaseIdleSongBuffers();
        return loadBuffer(bufKey, null, true).then(started);
      }
      throw e;
    }).catch(e => {
      if (e && e.longEntry) return startBgmLong(track.id, track, e.longEntry, request);
      const o = bgmOnce;
      if (o && o.key === track.id && request === bgmRequest && currentKey === track.id) {
        bgmOnce = null;
        try {
          o.onFail && o.onFail();
        } catch (e) {}
      }
    });
  };
  const setBgmOnce = (key, handlers = {}) => {
    const track = key ? resolveTrack(key) : null;
    bgmOnce = key ? {
      key: track ? track.id : key,
      onEnd: handlers.onEnd || null,
      onFail: handlers.onFail || null
    } : null;
  };
  let fadeRequest = 0;
  const fadeToBGM = (key, ms = 800) => {
    const track = resolveTrack(key);
    if (!track) return Promise.resolve();
    const ctx = getAudioCtx();
    if (!ctx || !bgmGain || !bgmSource || bgmSourceKey === track.id || !enabled || pageHidden) return playBGM(key);
    const req = ++fadeRequest;
    const seconds = Math.max(0.05, (Number(ms) || 0) / 1000);
    try {
      const at = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(at);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, at);
      bgmGain.gain.linearRampToValueAtTime(0, at + seconds);
    } catch (e) {
      return playBGM(key);
    }
    currentKey = track.id;
    return new Promise(resolve => setTimeout(() => {
      if (req !== fadeRequest || currentKey !== track.id) {
        resolve();
        return;
      }
      resolve(playBGM(key));
    }, seconds * 1000));
  };
  const fadeOutBGM = (ms = 1200) => {
    const ctx = getAudioCtx();
    if (!ctx || !bgmGain || !bgmSource || !enabled || pageHidden) {
      stopBGM();
      return Promise.resolve();
    }
    const req = ++fadeRequest;
    currentKey = null;
    ++bgmRequest;
    const seconds = Math.max(0.05, (Number(ms) || 0) / 1000);
    try {
      const at = ctx.currentTime;
      bgmGain.gain.cancelScheduledValues(at);
      bgmGain.gain.setValueAtTime(bgmGain.gain.value, at);
      bgmGain.gain.linearRampToValueAtTime(0, at + seconds);
    } catch (e) {
      stopBGM();
      return Promise.resolve();
    }
    return new Promise(resolve => setTimeout(() => {
      if (req === fadeRequest && !currentKey) stopBGM();
      resolve();
    }, seconds * 1000));
  };
  const stopPreview = (resume = true) => {
    ++previewRequest;
    stopSource(previewSource);
    previewSource = null;
    previewKey = null;
    if (resume && currentKey) playBGM(currentKey);
  };
  const previewBGM = async key => {
    const track = resolveTrack(key);
    if (!track) return false;
    if (previewKey === track.id) {
      stopPreview(true);
      return false;
    }
    stopPreview(false);
    stopJingles();
    stopOthers();
    const request = previewRequest;
    previewKey = track.id;
    resumeAudioCtxNoWait();
    try {
      let buffer = null,
        longEntry = longSongBytes.get(track.src) || null;
      if (!longEntry && !buffers.has(track.src) && !loadingBuffers.has(track.src)) {
        releaseIdleSongBuffers();
        longEntry = reuseSceneLong(track.src, rhythmLongSec());
      }
      if (!longEntry) {
        try {
          buffer = await loadBuffer(track.src, null, false, true);
          rememberSongBuffer(track.src);
        } catch (e) {
          if (!e || !e.longEntry) throw e;
          longEntry = e.longEntry;
        }
      }
      if (request !== previewRequest || previewKey !== track.id || !enabled || pageHidden || bgmVolumePct <= 0) return false;
      const ctx = await ensureAudioCtxRunning();
      if (!ctx) return false;
      if (request !== previewRequest) return false;
      let long = null;
      if (longEntry) {
        long = await openLongSong(ctx, longEntry);
        if (request !== previewRequest || ctx !== getAudioCtx() || !bgmGain) {
          long.release();
          return false;
        }
      }
      applyTrackGain(track);
      let source;
      if (long) {
        source = {
          buffer: null,
          longSong: long,
          onended: null,
          stop: () => long.release(),
          disconnect: () => {}
        };
        previewSource = source;
        source.onended = () => {
          if (previewSource === source) stopPreview(true);
        };
        if (long.playFrom(0, bgmGain, () => {
          const f = source.onended;
          if (f) f();
        }, {
          loop: track.loop !== false
        }) === false) {
          if (previewSource === source) {
            previewSource = null;
            previewKey = null;
          }
          return false;
        }
      } else {
        source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = track.loop !== false;
        source.connect(bgmGain);
        previewSource = source;
        source.onended = () => {
          if (previewSource === source) stopPreview(true);
        };
        source.start(0);
      }
      if (ctx.state !== 'running') {
        await ensureAudioCtxRunning();
      }
      if (request !== previewRequest) {
        stopSource(source);
        if (previewSource === source) {
          previewSource = null;
          previewKey = null;
        }
        return false;
      }
      if (ctx.state !== 'running') {
        if (previewKey === track.id) stopPreview(false);
        return false;
      }
      return true;
    } catch (e) {
      if (request === previewRequest && previewKey === track.id) stopPreview(true);
      return false;
    }
  };
  const stopBGM = () => {
    currentKey = null;
    ++bgmRequest;
    stopPreview(false);
    stopJingles();
    stopOthers();
  };
  const rebuildAudioCtx = async (quest = null) => {
    if (activeRhythmGains.size) return false;
    const old = audioCtx,
      resumeKey = currentKey;
    ++bgmRequest;
    ++previewRequest;
    const restoreRequest = bgmRequest,
      restorePreview = previewRequest;
    if (quest) {
      quest.bgm = bgmRequest;
      quest.preview = previewRequest;
    }
    stopSource(bgmSource);
    bgmSource = null;
    bgmSourceKey = null;
    stopSource(previewSource);
    previewSource = null;
    previewKey = null;
    stopJingles();
    audioCtx = null;
    bgmGain = null;
    masterOut = null;
    analyser = null;
    analyserData = null;
    ctxTimeMark = null;
    buffers.clear();
    loadingBuffers.clear();
    songBufferOrder.length = 0;
    rhythmBuffersInUse.clear();
    if (quest) {
      try {
        if (old && old.state !== 'closed') void old.close().catch(() => {});
      } catch (e) {}
      const ctx = resumeAudioCtxNoWait();
      if (ctx) ctxRebuildCount++;
      return !!ctx;
    }
    try {
      if (old && old.state !== 'closed') await old.close();
    } catch (e) {}
    const ctx = getAudioCtx();
    if (!ctx) return false;
    ctxRebuildCount++;
    if (Tone) {
      try {
        await Tone.start();
        started = true;
      } catch (e) {}
    }
    try {
      await ctx.resume();
    } catch (e) {}
    if (audioCtx === ctx && bgmRequest === restoreRequest && previewRequest === restorePreview && enabled && resumeKey && !pageHidden) playBGM(resumeKey);
    return ctx.state === 'running';
  };
  const outputLevel = () => {
    if (!analyser || !analyserData) return null;
    try {
      analyser.getFloatTimeDomainData(analyserData);
      let peak = 0;
      for (let i = 0; i < analyserData.length; i++) {
        const v = Math.abs(analyserData[i]);
        if (v > peak) peak = v;
      }
      return peak;
    } catch (e) {
      return null;
    }
  };
  const playTestTone = async () => {
    const ctx = await ensureAudioCtxRunning();
    if (!ctx || !masterOut) return false;
    try {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        at = ctx.currentTime;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, at);
      osc.frequency.setValueAtTime(1320, at + 0.16);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.3, at + 0.02);
      gain.gain.linearRampToValueAtTime(0, at + 0.42);
      osc.connect(gain);
      gain.connect(masterOut);
      osc.start(at);
      osc.stop(at + 0.45);
      setTimeout(() => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (e) {}
      }, 900);
      return true;
    } catch (e) {
      return false;
    }
  };
  const LONG_SONG_SEC = 480,
    LONG_START_LEAD_SEC = 0.03,
    LONG_CHUNK_SEC = 20,
    LONG_PRE_FRAMES = 16,
    LONG_POST_FRAMES = 16,
    LONG_FADE_SEC = 0.02;
  const longSongBytes = new Map();
  const BGM_LONG_SEC = 50,
    BGM_LONG_KEEP = 2;
  const bgmLongBytes = new Map();
  const rememberBgmLong = entry => {
    bgmLongBytes.delete(entry.url);
    bgmLongBytes.set(entry.url, entry);
    while (bgmLongBytes.size > BGM_LONG_KEEP) bgmLongBytes.delete(bgmLongBytes.keys().next().value);
  };
  const bgmLongEntry = src => longSongBytes.get(src) || bgmLongBytes.get(src) || null;
  const MP3_BITRATE = {
    1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
    2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
  };
  const MP3_RATE = {
    3: [44100, 48000, 32000],
    2: [22050, 24000, 16000],
    0: [11025, 12000, 8000]
  };
  const mp3FrameAt = (u8, i) => {
    if (i + 4 > u8.length || u8[i] !== 0xFF || (u8[i + 1] & 0xE0) !== 0xE0) return null;
    const ver = u8[i + 1] >> 3 & 3,
      layer = u8[i + 1] >> 1 & 3;
    if (ver === 1 || layer !== 1) return null;
    const bri = u8[i + 2] >> 4,
      sri = u8[i + 2] >> 2 & 3,
      pad = u8[i + 2] >> 1 & 1;
    if (bri === 0 || bri === 15 || sri === 3) return null;
    const sr = MP3_RATE[ver][sri],
      spf = ver === 3 ? 1152 : 576;
    return {
      len: Math.floor(spf / 8 * MP3_BITRATE[ver === 3 ? 1 : 2][bri] * 1000 / sr) + pad,
      sr,
      spf
    };
  };
  const parseMp3Frames = u8 => {
    let i = 0;
    if (u8.length > 10 && u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33) i = 10 + ((u8[6] & 127) << 21 | (u8[7] & 127) << 14 | (u8[8] & 127) << 7 | u8[9] & 127) + (u8[5] & 0x10 ? 10 : 0);
    const offs = [];
    let sr = 0,
      spf = 0,
      end = i;
    while (i + 4 <= u8.length) {
      const f = mp3FrameAt(u8, i);
      if (f && f.len > 4 && (!sr || f.sr === sr && f.spf === spf)) {
        const next = i + f.len;
        if (next <= u8.length && (next === u8.length || u8.length - next <= 128 || mp3FrameAt(u8, next))) {
          offs.push(i);
          sr = f.sr;
          spf = f.spf;
          end = next;
          i = next;
          continue;
        }
      }
      i++;
    }
    return offs.length ? {
      offsets: Uint32Array.from(offs),
      end,
      sr,
      spf
    } : null;
  };
  const androidDevice = () => {
    try {
      return typeof navigator !== 'undefined' && /Android/i.test(String(navigator.userAgent || ''));
    } catch (e) {
      return false;
    }
  };
  const iosDevice = () => {
    try {
      if (typeof navigator === 'undefined') return false;
      const ua = String(navigator.userAgent || '');
      return /iPhone|iPad|iPod/i.test(ua) || /Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1;
    } catch (e) {
      return false;
    }
  };
  const RHYTHM_LOWMEM_LONG_SEC = 50,
    RHYTHM_LOWMEM_GB = 4;
  const lowMemoryDevice = () => {
    try {
      if (typeof window !== 'undefined' && window.__mhForceLowMemAudio === true) return true;
      if (androidDevice() || iosDevice()) return true;
      const gb = Number(typeof navigator !== 'undefined' && navigator.deviceMemory);
      return Number.isFinite(gb) && gb > 0 && gb <= RHYTHM_LOWMEM_GB;
    } catch (e) {
      return false;
    }
  };
  const rhythmLongSec = () => lowMemoryDevice() ? RHYTHM_LOWMEM_LONG_SEC : LONG_SONG_SEC;
  const playBeatQuestPrologueVocal = wanted => {
    const track = resolveTrack('melo_matane_no_atode');
    const ctx = resumeAudioCtxNoWait();
    let stopped = false,
      source = null,
      gain = null;
    const active = () => !stopped && wanted() && enabled && !pageHidden && bgmVolumePct > 0 && ctx === audioCtx;
    const cancel = new AbortController();
    const stop = () => {
      stopped = true;
      cancel.abort();
      stopSource(source);
      source = null;
      try {
        gain?.disconnect();
      } catch (e) {}
      gain = null;
    };
    const play = async () => {
      if (!ctx || !track || !bgmGain || !active()) return;
      try {
        const res = await fetch(audioUrlWithKey(track.src), {
          cache: 'force-cache',
          signal: cancel.signal
        });
        if (!res.ok || !active()) return;
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (!active()) return;
        const map = parseMp3Frames(bytes);
        if (!map) return;
        const from = 17.90,
          to = 21.73,
          frameSec = map.spf / map.sr;
        const first = Math.max(0, Math.floor(from / frameSec) - 12),
          end = Math.ceil(to / frameSec) + 2;
        if (end >= map.offsets.length) return;
        const buffer = await decode(ctx, bytes.slice(map.offsets[first], map.offsets[end]).buffer);
        if (!active()) return;
        const offset = from - first * frameSec,
          dur = Math.min(to - from, buffer.duration - offset);
        if (!(dur > 0)) return;
        const at = ctx.currentTime;
        gain = ctx.createGain();
        source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);
        gain.connect(bgmGain);
        applyTrackGain(track);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(0.74, at + 0.04);
        gain.gain.setValueAtTime(0.74, at + Math.max(0.05, dur - 0.16));
        gain.gain.linearRampToValueAtTime(0, at + dur);
        source.onended = stop;
        source.start(at, offset, dur);
      } catch (e) {
        if (!stopped) stop();
      }
    };
    void play();
    return stop;
  };
  const longEntryOf = (url, bytes, longSec = LONG_SONG_SEC) => {
    let map = null;
    try {
      map = parseMp3Frames(bytes);
    } catch (e) {
      map = null;
    }
    const sec = map ? map.offsets.length * map.spf / map.sr : 0;
    const long = !!(map && sec > longSec);
    return rememberLongEntry({
      url,
      bytes,
      map,
      long,
      sec
    });
  };
  const reuseSceneLong = (url, longSec) => {
    const entry = bgmLongBytes.get(url);
    return entry && entry.sec > longSec ? rememberLongEntry({
      url,
      bytes: entry.bytes,
      map: entry.map,
      long: true,
      sec: entry.sec
    }) : null;
  };
  const rememberLongEntry = entry => {
    const {
      url,
      long,
      sec
    } = entry;
    if (long && sec <= rhythmLongSec()) {
      forcedSongBytes.clear();
      forcedSongBytes.set(url, entry);
    } else if (long) {
      longSongBytes.clear();
      longSongBytes.set(url, entry);
    }
    return entry;
  };
  const longSongError = entry => {
    const e = new Error('long song: play in chunks');
    e.longEntry = entry;
    return e;
  };
  const fetchSongBytes = async (url, longSec = rhythmLongSec()) => {
    const hit = longSongBytes.get(url) || (longSec < rhythmLongSec() ? forcedSongBytes.get(url) : null);
    if (hit) return hit;
    const scene = reuseSceneLong(url, longSec);
    if (scene) return scene;
    const res = await fetch(audioUrlWithKey(url), {
      cache: 'force-cache'
    });
    if (!res.ok) throw new Error(`audio fetch failed: ${res.status}`);
    return longEntryOf(url, new Uint8Array(await res.arrayBuffer()), longSec);
  };
  const longScratch = [];
  const scratchOf = (slot, len) => {
    let a = longScratch[slot];
    if (!a || a.length < len) a = longScratch[slot] = new Float32Array(Math.max(len, a ? a.length : 0));
    return a.length === len ? a : a.subarray(0, len);
  };
  const monoRange = (buf, from, len, slot = -1) => {
    const out = slot >= 0 ? scratchOf(slot, len) : new Float32Array(len),
      c0 = buf.getChannelData(0),
      c1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : null;
    for (let i = 0; i < len; i++) {
      const k = from + i;
      out[i] = k >= 0 && k < buf.length ? c1 ? (c0[k] + c1[k]) * 0.5 : c0[k] : 0;
    }
    return out;
  };
  const longAlignLag = (aBuf, bBuf, j0, len, L0, R = 3200) => {
    const D = 8;
    len -= len % D;
    const A = monoRange(aBuf, j0 + L0 - R - D, len + 2 * R + 2 * D, 0),
      B = monoRange(bBuf, j0, len, 1);
    const dec = (x, slot) => {
      const m = Math.floor(x.length / D),
        o = scratchOf(slot, m);
      for (let i = 0; i < m; i++) {
        let t = 0;
        for (let k = 0; k < D; k++) t += x[i * D + k];
        o[i] = t;
      }
      return o;
    };
    const Ad = dec(A, 2),
      Bd = dec(B, 3),
      RD = R / D;
    let best = -Infinity,
      bestD = 0;
    for (let d = -RD; d <= RD; d++) {
      let t = 0;
      const o = d + RD + 1;
      for (let i = 0; i < Bd.length; i++) t += Ad[i + o] * Bd[i];
      if (t > best) {
        best = t;
        bestD = d;
      }
    }
    const Lc = L0 + bestD * D,
      W = 12,
      len2 = Math.min(len, 8192),
      j1 = j0 + Math.floor((len - len2) / 2);
    const A2 = monoRange(aBuf, j1 + Lc - W, len2 + 2 * W, 4),
      B2 = monoRange(bBuf, j1, len2, 5);
    const sc = [];
    for (let L = -W; L <= W; L++) {
      let t = 0;
      for (let i = 0; i < len2; i++) t += A2[i + L + W] * B2[i];
      sc.push(t);
    }
    let bi = 0;
    for (let i = 1; i < sc.length; i++) if (sc[i] > sc[bi]) bi = i;
    let frac = 0;
    if (bi > 0 && bi < sc.length - 1) {
      const den = sc[bi - 1] - 2 * sc[bi] + sc[bi + 1];
      if (den < 0) frac = 0.5 * (sc[bi - 1] - sc[bi + 1]) / den;
    }
    let ea = 0,
      eb = 0;
    for (let i = 0; i < len2; i++) {
      const x = A2[i + bi];
      ea += x * x;
      eb += B2[i] * B2[i];
    }
    return {
      lag: Lc + (bi - W) + frac,
      corr: ea > 0 && eb > 0 ? sc[bi] / Math.sqrt(ea * eb) : 0,
      rms: Math.sqrt(eb / len2)
    };
  };
  const longAligned = r => r && r.corr >= 0.97 && r.rms > 1e-3;
  const openLongSong = async (ctx, entry) => {
    const {
        bytes,
        map
      } = entry,
      n = map.offsets.length,
      fsec = map.spf / map.sr;
    const per = Math.max(64, Math.round(LONG_CHUNK_SEC / fsec));
    const bounds = [0];
    for (let b = per; b < n - per / 4; b += per) bounds.push(b);
    const count = bounds.length;
    const byteRange = k => {
      const a = k === 0 ? 0 : map.offsets[Math.max(0, bounds[k] - LONG_PRE_FRAMES)];
      const e = k + 1 >= count ? bytes.length : bounds[k + 1] + LONG_POST_FRAMES < n ? map.offsets[bounds[k + 1] + LONG_POST_FRAMES] : bytes.length;
      return [a, e];
    };
    let C = 0,
      aligned = false;
    const stats = {
      log: [],
      chunks: count,
      chunkSec: per * fsec,
      decoded: 0,
      seams: 0,
      seamMaxDevMs: 0,
      late: 0,
      failed: 0,
      probeCorr: 0
    };
    const theoryStart = k => k === 0 ? 0 : (bounds[k] - LONG_PRE_FRAMES) * fsec + C;
    const seamSec = k => bounds[k] * fsec + C;
    const chunks = new Map(),
      pending = new Map();
    liveLongChunks.add(chunks);
    const getChunk = k => {
      if (chunks.has(k)) return Promise.resolve(chunks.get(k));
      if (pending.has(k)) return pending.get(k);
      const [a, e] = byteRange(k);
      const p = decode(ctx, bytes.slice(a, e).buffer).catch(() => {
        releaseIdleSongBuffers();
        return decode(ctx, bytes.slice(a, e).buffer);
      }).then(buffer => {
        stats.decoded++;
        decodedBytes += bufferBytes(buffer);
        decodedCount += 1;
        let startSec = theoryStart(k);
        const prev = chunks.get(k - 1);
        if (k > 0 && prev && aligned) {
          const r = buffer.sampleRate,
            s = seamSec(k);
          const m = longAlignLag(prev.buffer, buffer, Math.round((s - 0.2 - startSec) * r), Math.round(0.4 * r), Math.round((startSec - prev.startSec) * r), 960);
          if (longAligned(m)) {
            const got = prev.startSec + m.lag / r,
              dev = Math.abs(got - startSec);
            stats.seams++;
            stats.seamMaxDevMs = Math.max(stats.seamMaxDevMs, dev * 1000);
            if (dev < 0.02 && dev * r >= 0.5) startSec = got;
          }
        }
        const c = {
          buffer,
          startSec
        };
        chunks.set(k, c);
        return c;
      }).finally(() => pending.delete(k));
      pending.set(k, p);
      return p;
    };
    const head = (await getChunk(0)).buffer,
      rate = head.sampleRate;
    const meta = entry.longMeta && entry.longMeta.rate === rate ? entry.longMeta : null;
    if (meta) {
      C = meta.C;
      aligned = meta.aligned;
      stats.probeCorr = meta.probeCorr;
    }
    {
      const probeLen = 48,
        lo = LONG_PRE_FRAMES + 8,
        hi = Math.min(bounds[1] || n, n) - probeLen - 8;
      let bestP = -1,
        bestE = 0;
      for (let p = lo; p <= hi; p += Math.max(1, Math.round(1 / fsec))) {
        const from = Math.round(p * fsec * rate),
          seg = monoRange(head, from, Math.round(0.5 * rate), 6);
        let e = 0;
        for (let i = 0; i < seg.length; i += 4) e += seg[i] * seg[i];
        if (e > bestE) {
          bestE = e;
          bestP = p;
        }
      }
      if (bestP >= 0 && !meta) {
        try {
          const probe = await decode(ctx, bytes.slice(map.offsets[bestP], map.offsets[bestP + probeLen]).buffer);
          const m = longAlignLag(head, probe, Math.round(8 * fsec * rate), Math.round(Math.min(0.5, 30 * fsec) * rate), Math.round(bestP * fsec * rate));
          stats.probeCorr = Math.round(m.corr * 1000) / 1000;
          if (longAligned(m)) {
            const lag = Math.abs(m.lag - Math.round(m.lag)) < 0.25 ? Math.round(m.lag) : m.lag;
            C = lag / rate - bestP * fsec;
            aligned = true;
          }
        } catch (e) {}
      }
    }
    stats.offsetMs = Math.round(C * 10000) / 10;
    let duration = meta ? meta.duration : head.duration;
    if (!meta && count > 1) {
      const lastRange = byteRange(count - 1);
      const last = await decode(ctx, bytes.slice(...lastRange).buffer).catch(() => {
        releaseIdleSongBuffers();
        return decode(ctx, bytes.slice(...lastRange).buffer);
      });
      stats.decoded++;
      duration = theoryStart(count - 1) + last.duration;
    }
    if (!meta) entry.longMeta = {
      rate,
      C,
      aligned,
      probeCorr: stats.probeCorr,
      duration
    };
    let session = 0,
      live = [],
      timer = null,
      play = null;
    const chunkIndexAt = s => {
      let k = 0;
      while (k + 1 < count && s >= seamSec(k + 1)) k++;
      return k;
    };
    const dropLive = x => {
      stopSource(x.src);
      try {
        x.gain.disconnect();
      } catch (e) {}
    };
    const halt = () => {
      session++;
      if (timer) clearInterval(timer);
      timer = null;
      live.forEach(dropLive);
      live = [];
      play = null;
    };
    const scheduleChunk = (k, first) => {
      const c = chunks.get(k);
      if (!c || !play) return false;
      const g = ctx.createGain(),
        src = ctx.createBufferSource(),
        my = session;
      src.buffer = c.buffer;
      src.connect(g);
      g.connect(play.out);
      let fromSong = first ? play.o : seamSec(k) - LONG_FADE_SEC / 2;
      let when = play.t0 + (fromSong - play.o);
      if (!first && when < ctx.currentTime) {
        stats.late++;
        fromSong += ctx.currentTime - when;
        when = ctx.currentTime;
      }
      if (!first) {
        const wr = Math.round(when * ctx.sampleRate) / ctx.sampleRate;
        fromSong += wr - when;
        when = wr;
      }
      if (first) g.gain.value = 1;else {
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(1, when + LONG_FADE_SEC);
        const prev = live.find(x => x.k === k - 1);
        if (prev) {
          prev.gain.gain.setValueAtTime(1, when);
          prev.gain.gain.linearRampToValueAtTime(0, when + LONG_FADE_SEC);
          try {
            prev.src.stop(when + LONG_FADE_SEC + 0.01);
          } catch (e) {}
        }
      }
      if (k === count - 1) src.onended = () => {
        if (my === session && play && !play.loopAt) {
          const done = play.onEnd;
          halt();
          done();
        }
      };
      src.start(when, Math.max(0, fromSong - c.startSec));
      stats.log.push({
        k,
        first,
        marginMs: Math.round((when - ctx.currentTime) * 10000) / 10,
        devMs: Math.round((c.startSec - theoryStart(k)) * 1e5) / 100
      });
      if (stats.log.length > 8) stats.log.shift();
      live.push({
        k,
        src,
        gain: g
      });
      return true;
    };
    const tick = () => {
      if (!play) return;
      const my = session,
        s = play.o + (ctx.currentTime - play.t0),
        cur = Math.max(chunkIndexAt(Math.max(s, play.o)), live.length ? live[0].k : 0),
        next = cur + 1;
      if (next < count && !live.some(x => x.k === next)) {
        getChunk(next).then(() => {
          if (my === session && play && !live.some(x => x.k === next) && live.some(x => x.k === next - 1)) scheduleChunk(next, false);
        }).catch(() => {
          stats.failed++;
        });
      }
      if (play.loop && !play.loopAt && cur === count - 1 && count > 1 && chunks.has(0)) {
        const lastLive = live.find(x => x.k === count - 1);
        if (lastLive) {
          const endAt = Math.round((play.t0 + (duration - play.o)) * ctx.sampleRate) / ctx.sampleRate;
          if (endAt > ctx.currentTime) {
            const g = ctx.createGain(),
              src = ctx.createBufferSource();
            src.buffer = chunks.get(0).buffer;
            src.connect(g);
            g.connect(play.out);
            g.gain.value = 1;
            play.loopAt = endAt;
            lastLive.src.onended = null;
            try {
              lastLive.src.stop(endAt);
            } catch (e) {}
            src.start(endAt, 0);
            live.push({
              k: 0,
              src,
              gain: g,
              loopNew: true
            });
            stats.loops = (stats.loops || 0) + 1;
          }
        }
      }
      if (play.loopAt && ctx.currentTime >= play.loopAt) {
        play.t0 = play.loopAt;
        play.o = 0;
        play.loopAt = null;
        live = live.filter(x => {
          if (x.loopNew) {
            x.loopNew = false;
            return true;
          }
          dropLive(x);
          return false;
        });
        return;
      }
      live = live.filter(x => {
        if (x.loopNew) return true;
        if (x.k < cur && s > seamSec(x.k + 1) + LONG_FADE_SEC + 0.2) {
          dropLive(x);
          return false;
        }
        return true;
      });
      for (const k of Array.from(chunks.keys())) if ((k !== 0 || play.freeHead) && (k < cur || k > next) && !live.some(x => x.k === k)) chunks.delete(k);
    };
    return {
      duration,
      get head() {
        return chunks.get(0)?.buffer;
      },
      stats: () => ({
        ...stats,
        held: chunks.size
      }),
      ready: o => getChunk(chunkIndexAt(o)),
      playFrom: (o, out, onEnd, opts = null) => {
        halt();
        const k = chunkIndexAt(o);
        if (!chunks.has(k)) return false;
        const t0 = Math.ceil((ctx.currentTime + LONG_START_LEAD_SEC) * ctx.sampleRate) / ctx.sampleRate;
        play = {
          t0,
          o,
          out,
          onEnd,
          freeHead: !!opts?.freeHead && !opts.loop,
          loop: !!(opts && opts.loop),
          loopAt: null
        };
        scheduleChunk(k, true);
        timer = setInterval(tick, 250);
        tick();
        return t0;
      },
      halt,
      release: () => {
        halt();
        chunks.clear();
        liveLongChunks.delete(chunks);
      }
    };
  };
  const questClockMoves = async (quest, limit) => {
    const end = performance.now() + limit;
    let ctx = audioCtx,
      mark = ctx?.currentTime;
    while (quest.current() && performance.now() < end) {
      await new Promise(resolve => setTimeout(resolve, 40));
      if (!quest.current() || performance.now() >= end) return false;
      if (ctx !== audioCtx) {
        ctx = audioCtx;
        mark = ctx?.currentTime;
      }
      if (ctx?.state === 'running' && ctx.currentTime - mark >= .012) return true;
    }
    return false;
  };
  const prepareQuestOutput = async (quest, stopCarry) => {
    questAudioWait = quest;
    try {
      if (await questClockMoves(quest, 850)) {
        healOnGesture = false;
        return audioCtx;
      }
      if (!quest.current()) return null;
      if (typeof stopCarry === 'function') stopCarry();
      if (activeRhythmGains.size || !(await rebuildAudioCtx(quest)) || !(await questClockMoves(quest, 850))) return null;
      healOnGesture = false;
      return audioCtx;
    } finally {
      if (questAudioWait === quest) questAudioWait = null;
    }
  };
  const startRhythmTrack = async (key, rhythmVolumePct = 100, options = null) => {
    const questCurrent = typeof options?.questCurrent === 'function' ? options.questCurrent : null;
    if (questCurrent && (pageHidden || !questCurrent())) return null;
    const autoStart = options?.autoStart !== false;
    try {
      if (options?.skipCrashSong !== true && typeof CRASH_WATCH !== 'undefined' && CRASH_WATCH && typeof CRASH_WATCH.song === 'function') CRASH_WATCH.song(key);
    } catch (e) {}
    const loop = options?.loop === true;
    const chunked = options?.chunked === true;
    if (!chunked) forcedSongBytes.clear();
    const track = resolveTrack(key);
    if (!track) return null;
    currentKey = null;
    ++bgmRequest;
    stopPreview(false);
    stopJingles();
    stopOthers();
    const quest = questCurrent ? {
      bgm: bgmRequest,
      preview: previewRequest,
      epoch: questAudioEpoch,
      current: () => !pageHidden && quest.epoch === questAudioEpoch && quest.bgm === bgmRequest && quest.preview === previewRequest && questCurrent()
    } : null;
    const returning = !!quest && questAudioNeedsClock;
    const live = resumeAudioCtxNoWait();
    try {
      const questCtx = returning ? await prepareQuestOutput(quest, options.questStopCarry) : live;
      if (quest && (!quest.current() || !questCtx)) return null;
      let buffer = null,
        long = null,
        dctx = null;
      if (buffers.has(track.src) || loadingBuffers.has(track.src) || typeof fetch !== 'function') {
        try {
          buffer = await loadBuffer(track.src);
        } catch (e) {
          if (!e || !e.longEntry) throw e;
          dctx = getAudioCtx();
          if (!dctx) return null;
          long = await openLongSong(dctx, e.longEntry);
        }
      } else {
        releaseIdleSongBuffers();
        const entry = await fetchSongBytes(track.src, chunked ? 0 : rhythmLongSec());
        if (quest && !quest.current()) return null;
        dctx = getAudioCtx();
        if (!dctx) return null;
        if (entry.long) long = await openLongSong(dctx, entry);else {
          try {
            buffer = await loadBuffer(track.src, entry.map ? entry.bytes.buffer.slice(0) : entry.bytes.buffer);
          } catch (e) {
            if (!entry.map) throw e;
            long = await openLongSong(dctx, entry);
          }
        }
      }
      const ctx = returning ? audioCtx : await ensureAudioCtxRunning();
      if (!ctx || long && ctx !== dctx || quest && (!quest.current() || ctx !== questCtx || ctx.state !== 'running')) {
        if (long) long.release();
        return null;
      }
      if (buffer) rememberSongBuffer(track.src);
      if (buffer) rhythmBuffersInUse.add(buffer);
      const duration = buffer ? buffer.duration : long.duration;
      let source = null,
        startedAt = ctx.currentTime,
        offsetSeconds = 0,
        playing = false,
        stopped = false,
        naturallyEnded = false,
        gainEntry = null,
        outputLatencySeconds = 0;
      const dropGainEntry = () => {
        if (gainEntry) {
          activeRhythmGains.delete(gainEntry);
          try {
            gainEntry.node.disconnect();
          } catch {}
          gainEntry = null;
        }
      };
      const haltSource = () => {
        const old = source;
        source = null;
        stopSource(old);
        if (long) long.halt();
      };
      const prepareAt = async offset => {
        if (long) {
          try {
            await long.ready(offset);
          } catch {}
        }
      };
      const startSource = offset => {
        if (stopped || offset >= duration) {
          naturallyEnded = true;
          return false;
        }
        const rhythmGain = ctx.createGain();
        const raw = Math.max(0, Math.min(RHYTHM_VOLUME_MAX / 100, Number(rhythmVolumePct) / 100)) * safeTrackGain(track);
        dropGainEntry();
        gainEntry = {
          node: rhythmGain,
          raw
        };
        activeRhythmGains.add(gainEntry);
        rhythmGain.gain.value = enabled ? raw : 0;
        outputLatencySeconds = rhythmAudioOutputLatencyMs(ctx) / 1000;
        if (long) {
          rhythmGain.connect(masterOut || ctx.destination);
          const t0 = long.playFrom(offset, rhythmGain, () => {
            if (!playing || stopped) return;
            if (loop) {
              startSource(0);
              return;
            }
            playing = false;
            naturallyEnded = true;
          }, {
            freeHead: !loop && (androidDevice() || !autoStart && !quest && !chunked && options?.atMs == null && iosDevice())
          });
          if (t0 === false) {
            dropGainEntry();
            return false;
          }
          offsetSeconds = offset;
          startedAt = t0;
          playing = true;
          return true;
        }
        const nextSource = ctx.createBufferSource();
        nextSource.buffer = buffer;
        nextSource.loop = loop;
        nextSource.connect(rhythmGain);
        rhythmGain.connect(masterOut || ctx.destination);
        source = nextSource;
        offsetSeconds = offset;
        startedAt = ctx.currentTime;
        playing = true;
        nextSource.onended = () => {
          if (source === nextSource && playing) {
            playing = false;
            naturallyEnded = true;
            source = null;
          }
        };
        nextSource.start(0, offset);
        return true;
      };
      const headMs = (() => {
        try {
          const hb = buffer || long.head;
          const d = hb.getChannelData(0);
          const n = Math.min(d.length, Math.floor(hb.sampleRate * 1.5));
          for (let i = 0; i < n; i++) {
            if (Math.abs(d[i]) > .01) return Math.round(i / hb.sampleRate * 1000);
          }
          return -1;
        } catch {
          return null;
        }
      })();
      const rawSongTimeSeconds = () => Math.min(duration, Math.max(0, offsetSeconds + (playing ? ctx.currentTime - startedAt - outputLatencySeconds : 0)));
      let smoothSong = 0,
        smoothPerf = 0;
      const tsLatSamples = [];
      let tsLatAt = 0;
      const sampleTsLatency = () => {
        if (typeof ctx.getOutputTimestamp !== 'function' || typeof performance === 'undefined') return;
        const p = performance.now();
        if (p - tsLatAt < 500 || tsLatSamples.length >= 20) return;
        tsLatAt = p;
        try {
          const ts = ctx.getOutputTimestamp();
          const d = (ctx.currentTime - Number(ts && ts.contextTime)) * 1000;
          if (Number.isFinite(d) && d >= 0 && d <= 1000 && Number(ts.contextTime) > 0) tsLatSamples.push(d);
        } catch {}
      };
      const tsLatMs = () => {
        if (tsLatSamples.length < 3) return null;
        const s = tsLatSamples.slice().sort((a, b) => a - b);
        return Math.round(s[s.length >> 1]);
      };
      const songTimeSeconds = () => {
        const raw = rawSongTimeSeconds();
        if (playing) sampleTsLatency();
        if (!playing || !rhythmTouchFixOn('smoothSongClock') || typeof performance === 'undefined') {
          smoothPerf = 0;
          return raw;
        }
        const p = performance.now();
        if (!(smoothPerf > 0)) {
          smoothSong = raw;
          smoothPerf = p;
          return raw;
        }
        let next = smoothSong + (p - smoothPerf) / 1000;
        if (Math.abs(raw - next) > .05) next = raw;else next += (raw - next) * .15;
        smoothSong = Math.min(duration, Math.max(smoothSong, next));
        smoothPerf = p;
        return smoothSong;
      };
      const atSeconds = Math.max(0, (Number(options?.atMs) || 0) / 1000);
      if (autoStart) {
        const at = atSeconds < duration ? atSeconds : 0;
        await prepareAt(at);
        startSource(at);
      }
      const startAt = !autoStart && atSeconds > 0 && atSeconds < duration ? atSeconds : 0;
      if (quest && long) {
        try {
          await long.ready(startAt);
        } catch {
          long.release();
          return null;
        }
      } else if (startAt > 0) await prepareAt(startAt);
      const canStartQuest = () => !quest || quest.current() && ctx === audioCtx && ctx.state === 'running';
      if (!canStartQuest()) {
        if (long) long.release();
        if (buffer) rhythmBuffersInUse.delete(buffer);
        return null;
      }
      return {
        start: () => {
          if (playing || stopped || naturallyEnded) return playing;
          return startSource(startAt);
        },
        questValid: quest ? canStartQuest : null,
        questDidStart: returning ? () => {
          if (playing && canStartQuest()) questAudioNeedsClock = false;
        } : null,
        canStartQuest: returning ? async () => !stopped && canStartQuest() && (await questClockMoves(quest, 200)) && !stopped && canStartQuest() : null,
        started: () => playing,
        songTimeMs: () => songTimeSeconds() * 1000,
        rawSongTimeMs: () => rawSongTimeSeconds() * 1000,
        info: () => ({
          outLatMs: Math.round(outputLatencySeconds * 1000),
          baseLatMs: Math.round((Number(ctx.baseLatency) || 0) * 1000),
          hasTs: typeof ctx.getOutputTimestamp === 'function',
          tsLatMs: tsLatMs(),
          rate: Math.round(Number(ctx.sampleRate) || 0),
          headMs,
          ...(long ? {
            chunked: long.stats()
          } : {})
        }),
        durationMs: duration * 1000,
        ended: () => naturallyEnded || songTimeSeconds() >= duration,
        paused: () => !playing && !stopped && !naturallyEnded,
        pause: () => {
          if (!playing || stopped) return;
          offsetSeconds = songTimeSeconds();
          playing = false;
          haltSource();
        },
        resume: async (questResumeCurrent = null) => {
          if (playing || stopped || naturallyEnded) return playing;
          if (quest && typeof questResumeCurrent === 'function') {
            const epoch = questAudioEpoch,
              current = () => !pageHidden && epoch === questAudioEpoch && ctx === audioCtx && !playing && !stopped && !naturallyEnded && questResumeCurrent();
            if (!current()) return false;
            resumeAudioCtxNoWait();
            if (!(await questClockMoves({
              current
            }, 850))) return false;
            if (long) {
              let timer;
              try {
                const ok = await Promise.race([long.ready(offsetSeconds).then(() => true), new Promise(resolve => {
                  timer = setTimeout(() => resolve(false), 1200);
                })]);
                if (!ok) return false;
              } catch {
                return false;
              } finally {
                clearTimeout(timer);
              }
            }
            if (!current() || !(await questClockMoves({
              current
            }, 200)) || !current() || ctx.state !== 'running') return false;
            const started = startSource(offsetSeconds);
            if (started) {
              questAudioNeedsClock = false;
              healOnGesture = false;
            }
            return started;
          }
          await ensureAudioCtxRunning();
          await prepareAt(offsetSeconds);
          if (playing || stopped || naturallyEnded) return playing;
          return startSource(offsetSeconds);
        },
        seek: async ms => {
          if (stopped) return false;
          const at = Math.max(0, (Number(ms) || 0) / 1000);
          if (at >= duration) return false;
          playing = false;
          naturallyEnded = false;
          haltSource();
          offsetSeconds = at;
          smoothPerf = 0;
          await ensureAudioCtxRunning();
          await prepareAt(at);
          if (stopped || playing || offsetSeconds !== at) return playing;
          return startSource(at);
        },
        restart: async () => {
          if (stopped) return false;
          playing = false;
          naturallyEnded = false;
          haltSource();
          offsetSeconds = 0;
          await ensureAudioCtxRunning();
          await prepareAt(0);
          if (stopped || playing) return playing;
          return startSource(0);
        },
        fadeOut: ms => {
          if (stopped || !playing || !gainEntry) return false;
          const seconds = Math.max(.05, (Number(ms) || 0) / 1000);
          try {
            const node = gainEntry.node,
              at = ctx.currentTime;
            node.gain.cancelScheduledValues(at);
            node.gain.setValueAtTime(node.gain.value, at);
            node.gain.linearRampToValueAtTime(0, at + seconds);
            gainEntry.raw = 0;
          } catch {
            return false;
          }
          return true;
        },
        stop: () => {
          if (stopped) return;
          stopped = true;
          playing = false;
          const old = source;
          source = null;
          stopSource(old);
          dropGainEntry();
          if (long) long.release();
          if (buffer) rhythmBuffersInUse.delete(buffer);
        }
      };
    } catch (e) {
      return null;
    }
  };
  const preloadBGM = key => {
    const track = resolveTrack(key);
    if (!track) return;
    const bufKey = sceneBufferKey(track.src);
    loadBuffer(bufKey, null, true).then(() => rememberSongBuffer(bufKey)).catch(() => {});
  };
  const prepareBGM = (key, timeoutMs = 2000) => {
    const track = resolveTrack(key);
    if (!track) return Promise.resolve(false);
    const bufKey = sceneBufferKey(track.src);
    return Promise.race([loadBuffer(bufKey, null, true).then(() => {
      rememberSongBuffer(bufKey);
      return true;
    }).catch(e => !!(e && e.longEntry)), new Promise(r => setTimeout(() => r(false), timeoutMs))]);
  };
  const prepareSE = (timeoutMs = 5000) => Promise.race([load().then(() => true).catch(() => false), new Promise(r => setTimeout(() => r(false), timeoutMs))]);
  const playJingle = async key => {
    if (!enabled || bgmVolumePct <= 0 || pageHidden || !JINGLE_FILES[key]) return;
    const request = ++bgmRequest;
    try {
      const buffer = await loadBuffer(JINGLE_FILES[key]);
      if (request !== bgmRequest || !enabled || pageHidden) return;
      stopJingles();
      stopOthers();
      const ctx = await ensureAudioCtxRunning();
      if (!ctx) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(bgmGain);
      jingleSource = source;
      const backToBGM = () => {
        if (jingleSource !== source) return;
        stopJingles();
        if (currentKey) playBGM(currentKey);
      };
      source.onended = backToBGM;
      source.start(0);
      jingleTimer = setTimeout(backToBGM, Math.ceil(buffer.duration * 1000) + 250);
    } catch (e) {
      if (currentKey) playBGM(currentKey);
    }
  };
  const SE_BUFFER_MAX_BYTES = 16 * 1048576;
  const seBufferOrder = [];
  const rememberSeBuffer = src => {
    if (!buffers.has(src) || songBufferOrder.includes(src)) return;
    const at = seBufferOrder.indexOf(src);
    if (at >= 0) seBufferOrder.splice(at, 1);
    seBufferOrder.push(src);
    const keptBytes = () => seBufferOrder.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0);
    for (let i = 0; i < seBufferOrder.length - 1 && keptBytes() > SE_BUFFER_MAX_BYTES;) {
      const old = seBufferOrder[i];
      if (bufferInUse(old) || songBufferOrder.includes(old)) {
        i++;
        continue;
      }
      seBufferOrder.splice(i, 1);
      buffers.delete(old);
    }
  };
  const preloadSE = src => {
    if (enabled && src) loadBuffer(src).then(() => rememberSeBuffer(src)).catch(() => {});
  };
  const playSeFileOn = async (src, fg, opts) => {
    if (!enabled || !src || backgroundSeQuiet && !fg) return null;
    await ensure();
    if (!Tone || !seBus) return null;
    let buffer = null;
    try {
      buffer = await loadBuffer(src);
    } catch (e) {
      return null;
    }
    rememberSeBuffer(src);
    if (!enabled || pageHidden || opts?.wanted && !opts.wanted()) return null;
    try {
      const player = new Tone.Player(buffer).connect(seBus);
      const trimDb = opts && Number.isFinite(opts.db) ? Math.max(-24, Math.min(6, opts.db)) : 0;
      if (trimDb) {
        try {
          player.volume.value = trimDb;
        } catch (e) {}
      }
      let done = false;
      const dispose = () => {
        if (done) return;
        done = true;
        try {
          player.dispose();
        } catch (e) {}
      };
      player.onstop = dispose;
      player.start();
      const stop = (fadeSec = 0.25) => {
        if (done) return;
        if (fadeSec === 0) {
          try {
            player.stop();
          } catch (e) {}
          dispose();
          return;
        }
        try {
          player.volume.rampTo(-60, fadeSec);
        } catch (e) {}
        setTimeout(() => {
          try {
            player.stop();
          } catch (e) {}
          dispose();
        }, Math.round(fadeSec * 1000) + 60);
      };
      return {
        stop
      };
    } catch (e) {
      return null;
    }
  };
  const playSeFile = src => playSeFileOn(src, false);
  const fgPlaySeFile = (src, opts) => playSeFileOn(src, true, opts);
  let returnHealTimer = null;
  const healAfterReturn = () => {
    if (returnHealTimer) clearTimeout(returnHealTimer);
    const step = marked => {
      returnHealTimer = setTimeout(() => {
        returnHealTimer = null;
        const ctx = audioCtx;
        if (pageHidden || !enabled || !ctx || questAudioWait?.current()) return;
        if (ctx.state !== 'running') {
          healOnGesture = true;
          return;
        }
        if (!marked) {
          ctxTimeMark = null;
          ctxClockStalled();
          step(true);
          return;
        }
        if (!ctxClockStalled()) return;
        if (activeRhythmGains.size) {
          healOnGesture = true;
          return;
        }
        rebuildAudioCtx();
      }, marked ? 900 : 400);
    };
    step(false);
  };
  const setPageHidden = hidden => {
    pageHidden = !!hidden;
    ctxTimeMark = null;
    if (pageHidden) {
      ++questAudioEpoch;
      questAudioNeedsClock = true;
      if (returnHealTimer) clearTimeout(returnHealTimer);
      returnHealTimer = null;
      ++bgmRequest;
      stopPreview(false);
      stopOthers();
      stopJingles();
    } else {
      if (currentKey) playBGM(currentKey);
      healAfterReturn();
    }
  };
  const setEnabled = async on => {
    enabled = !!on;
    if (typeof window !== 'undefined') window.__mhAudioEnabled = enabled;
    applyRhythmMute();
    if (!enabled) {
      ++bgmRequest;
      stopPreview(false);
      stopOthers();
      stopJingles();
      {
        const want = nvAmbWant;
        void nvAmbient('none');
        nvAmbWant = want;
      }
    } else if (currentKey) playBGM(currentKey);
    await ensure();
    if (enabled) nvAmbientResume();
  };
  const isEnabled = () => enabled;
  const debugPlayingTracks = () => {
    const entry = (kind, key) => {
      const track = resolveTrack(key);
      const url = String(track?.url || track?.src || '');
      return {
        kind,
        key: String(key || ''),
        src: url.split('/').pop().split('?')[0],
        name: String(track?.name || '')
      };
    };
    const list = [];
    if (jingleSource) list.push(entry('jingle', currentKey));else if (previewSource) list.push(entry('preview', previewKey));else if (bgmSource) list.push(entry('bgm', bgmSourceKey));
    return {
      enabled,
      ctxState: (() => {
        try {
          return getAudioCtx()?.state || 'none';
        } catch (e) {
          return 'none';
        }
      })(),
      playing: list
    };
  };
  const debugExpectedSrc = scene => {
    const track = resolveTrack(DEFAULT_BGM_ARRANGEMENT[scene]);
    const url = String(track?.url || track?.src || '');
    return url ? url.split('/').pop().split('?')[0] : null;
  };
  if (typeof window !== 'undefined') {
    try {
      window.__mhAudioDebug = debugPlayingTracks;
      window.__mhAudioExpectedSrc = debugExpectedSrc;
    } catch (e) {}
  }
  const heldAudioMB = () => {
    try {
      const seen = new Set();
      let b = 0;
      const add = x => {
        if (x && !seen.has(x)) {
          seen.add(x);
          b += bufferBytes(x);
        }
      };
      buffers.forEach(add);
      rhythmBuffersInUse.forEach(add);
      liveLongChunks.forEach(m => m.forEach(c => add(c && c.buffer)));
      return Math.round(b / 1048576);
    } catch (e) {
      return null;
    }
  };
  try {
    const sumOf = keys => keys.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0);
    MEM_HELD.add('音・曲', () => sumOf(songBufferOrder) + sumOf(lightOrder));
    MEM_HELD.add('音・効果音', () => sumOf(seBufferOrder));
    MEM_HELD.add('音・そのほか', () => {
      let all = 0;
      for (const b of buffers.values()) all += bufferBytes(b);
      return Math.max(0, all - sumOf(songBufferOrder) - sumOf(lightOrder) - sumOf(seBufferOrder));
    });
    MEM_HELD.add('音・区切りの音', () => {
      let n = 0;
      for (const m of liveLongChunks) for (const c of m.values()) n += bufferBytes(c && c.buffer);
      return n;
    });
    MEM_HELD.add('音・区切る曲の中身', () => {
      let n = 0;
      const seen = new Set();
      for (const m of [longSongBytes, forcedSongBytes, bgmLongBytes]) for (const e of m.values()) {
        if (e && e.bytes && !seen.has(e.bytes)) {
          seen.add(e.bytes);
          n += e.bytes.byteLength;
        }
      }
      return n;
    });
  } catch (e) {}
  const diagnose = () => {
    const ctx = audioCtx;
    let toneState = 'none';
    if (Tone) {
      try {
        toneState = Tone.getContext && Tone.getContext().state || 'none';
      } catch (e) {
        toneState = 'none';
      }
    }
    return {
      enabled,
      pageHidden,
      bgmVolumePct,
      seVolumePct,
      bufferCount: buffers.size,
      songBufferCount: songBufferOrder.length,
      bgmLight: bgmLightOn(),
      lightBufferCount: lightOrder.length,
      lightRates: lightOrder.map(key => {
        const b = buffers.get(key);
        return b ? Math.round(b.sampleRate) : 0;
      }),
      songBufferNames: songBufferOrder.map(url => String(url).split('/').pop()),
      forcedSongMB: Math.round([...forcedSongBytes.values()].reduce((sum, e) => sum + (e && e.bytes && e.bytes.byteLength || 0), 0) / 104857.6) / 10,
      seBufferCount: seBufferOrder.length,
      seBufferMB: Math.round(seBufferOrder.reduce((sum, u) => sum + bufferBytes(buffers.get(u)), 0) / 1048576),
      keptAudioMB: Math.round([...buffers.values()].reduce((sum, b) => sum + bufferBytes(b), 0) / 1048576),
      decodedMB: Math.round(decodedBytes / 1048576),
      decodeCount: decodedCount,
      ctxState: ctx ? ctx.state : 'none',
      sampleRate: ctx ? Math.round(ctx.sampleRate) : 0,
      stalled: ctx && !pageHidden ? ctxClockStalled() : false,
      rebuilds: ctxRebuildCount,
      toneLoaded: !!Tone,
      toneReady: ready,
      toneState,
      toneFailed: toneLoadFailed,
      level: outputLevel(),
      playing: debugPlayingTracks().playing
    };
  };
  if (typeof window !== 'undefined') {
    try {
      window.__mhAudioDiagnose = () => diagnose();
      window.__mhAudioTestTone = () => playTestTone();
      window.__mhAudioMainCtx = () => audioCtx;
    } catch (e) {}
  }
  const repair = async () => {
    if (!enabled) {
      enabled = true;
      if (typeof window !== 'undefined') window.__mhAudioEnabled = true;
      applyRhythmMute();
    }
    const rebuilt = await rebuildAudioCtx();
    const ctx = await ensureAudioCtxRunning();
    const beeped = await playTestTone();
    return {
      rebuilt,
      beeped,
      running: !!ctx && ctx.state === 'running'
    };
  };
  const setUiSeVolume = pct => {
    uiSeVolumePct = pct;
    if (uiBus && Tone) {
      try {
        uiBus.gain.rampTo(_gainFromPct(pct), 0.05);
      } catch (e) {}
    }
  };
  const uiSeVolume = () => uiSeVolumePct;
  const setSeVolume = pct => {
    seVolumePct = pct;
    nvApplyBuses();
  };
  const nvApplyBuses = () => {
    if (!Tone) return;
    const base = nvSeBase();
    if (seBus) {
      try {
        seBus.gain.rampTo(base * nvScale('se'), 0.05);
      } catch (e) {}
    }
    if (nvAmbBus) {
      try {
        nvAmbBus.gain.rampTo(base * nvScale('amb'), 0.05);
      } catch (e) {}
    }
    if (nvClockBus) {
      try {
        nvClockBus.gain.rampTo(base * nvScale('clock'), 0.05);
      } catch (e) {}
    }
  };
  const nvBusOf = k => {
    if (!Tone) return null;
    const base = nvSeBase();
    if (k === 'amb') {
      if (!nvAmbBus) nvAmbBus = new Tone.Gain(base * nvScale('amb')).toDestination();
      return nvAmbBus;
    }
    if (!nvClockBus) nvClockBus = new Tone.Gain(base * nvScale('clock')).toDestination();
    return nvClockBus;
  };
  const nvSynthOut = async k => {
    if (!enabled) return null;
    await ensure();
    if (!Tone || !enabled || pageHidden) return null;
    const bus = k === 'clock' || k === 'amb' ? nvBusOf(k) : seBus;
    try {
      const ctx = Tone.getContext().rawContext;
      return ctx && bus && bus.input ? {
        ctx,
        out: bus.input
      } : null;
    } catch (e) {
      return null;
    }
  };
  const setNovelVolume = v => {
    nvVol = v && typeof v === 'object' ? {
      bgm: Number(v.bgm),
      se: Number(v.se),
      amb: Number(v.amb),
      clock: Number(v.clock)
    } : null;
    nvApplyBuses();
    try {
      applyTrackGain(resolveTrack(previewKey || currentKey));
    } catch (e) {}
  };
  const setBgmVolume = pct => {
    bgmVolumePct = pct;
    applyTrackGain(resolveTrack(previewKey || currentKey));
    if (pct <= 0) {
      stopPreview(false);
      stopOthers();
    } else if (enabled && currentKey && !previewKey) playBGM(currentKey);
  };
  const resumeIfNeeded = async () => {
    await ensureAudioCtxRunning();
    if (Tone) {
      try {
        await Tone.start();
        started = true;
      } catch (e) {}
    }
    if (enabled && currentKey && !bgmSource) playBGM(currentKey);
    if (enabled) nvAmbientResume();
  };
  const unlock = async (playTestTone = false) => {
    if (!enabled) {
      enabled = true;
      if (typeof window !== 'undefined') window.__mhAudioEnabled = true;
      applyRhythmMute();
    }
    const ctx = resumeAudioCtxNoWait();
    let toneStart = null;
    if (Tone) {
      try {
        toneStart = Tone.start();
        if (toneStart?.catch) toneStart.catch(() => {});
      } catch (e) {}
      if (playTestTone && ready && enabled && seVolumePct > 0) {
        try {
          const tb = new Tone.Synth({
            oscillator: {
              type: 'triangle'
            },
            envelope: {
              attack: 0.005,
              decay: 0.15,
              sustain: 0.1,
              release: 0.2
            },
            volume: -6
          }).connect(seBus);
          const now = Tone.now();
          tb.triggerAttackRelease('C5', '8n', now);
          tb.triggerAttackRelease('G5', '8n', now + 0.12);
          setTimeout(() => {
            try {
              tb.dispose();
            } catch (e) {}
          }, 800);
        } catch (e) {}
      }
    }
    await Promise.all([ensureAudioCtxRunning(), toneStart || Promise.resolve(), load()]);
    started = !!Tone;
    if (currentKey) playBGM(currentKey);
    nvAmbientResume();
    return !ctx || ctx.state === 'running';
  };
  const ensurePlaying = key => {
    if (enabled && key === currentKey && !bgmSource && !jingleSource) playBGM(key);
  };
  const isContextRunning = () => !!audioCtx && audioCtx.state === 'running';
  const setBackgroundSeQuiet = on => {
    backgroundSeQuiet = !!on;
  };
  const isBackgroundSeQuiet = () => backgroundSeQuiet;
  const NV_SE_TRIM_DB = {
    nvDread: -6,
    nvGlass: 7,
    nvRustle: 4,
    nvGasp: 2
  };
  const nvTrimNodes = new Map();
  const nvTrim = (name, dest) => {
    let byName = nvTrimNodes.get(dest);
    if (!byName) {
      byName = {};
      nvTrimNodes.set(dest, byName);
    }
    if (!byName[name]) byName[name] = new Tone.Gain(Math.pow(10, (NV_SE_TRIM_DB[name] || 0) / 20)).connect(dest);
    return byName[name];
  };
  const fgSe = {
    trainingDice: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'brown'
        },
        envelope: {
          attack: .001,
          decay: .22,
          sustain: 0
        },
        volume: -15
      }).connect(seBus);
      n.triggerAttackRelease('8n', t);
      setTimeout(() => {
        try {
          n.dispose();
        } catch (e) {}
      }, 500);
    },
    trainingDecide: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.Synth({
        volume: -14
      }).connect(seBus);
      s.triggerAttackRelease('C6', '16n');
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 300);
    },
    trainingGood: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.Synth({
        volume: -14
      }).connect(reverb);
      s.triggerAttackRelease('E6', '8n');
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 400);
    },
    trainingMove: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: .001,
          decay: .05,
          sustain: 0
        },
        volume: -16
      }).connect(seBus);
      s.triggerAttackRelease('G5', '32n');
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 250);
    },
    trainingReward: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.Synth({
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: .003,
          decay: .15,
          sustain: 0
        },
        volume: -12
      }).connect(reverb);
      const t = Tone.now();
      s.triggerAttackRelease('C6', '16n', t);
      s.triggerAttackRelease('E6', '16n', t + .08);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 500);
    },
    trainingBad: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.Synth({
        oscillator: {
          type: 'sawtooth'
        },
        envelope: {
          attack: .003,
          decay: .18,
          sustain: 0
        },
        volume: -15
      }).connect(seBus);
      s.triggerAttackRelease('C3', '8n');
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 500);
    },
    trainingTool: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: .003,
          decay: .2,
          sustain: 0
        },
        volume: -13
      }).connect(reverb);
      const t = Tone.now();
      ['G5', 'B5', 'D6'].forEach((n, i) => s.triggerAttackRelease(n, '16n', t + i * .07));
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 600);
    },
    trainingGoal: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.PolySynth(Tone.Synth, {
        volume: -15
      }).connect(reverb);
      s.triggerAttackRelease(['C5', 'E5', 'G5', 'C6'], '2n');
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 1200);
    },
    trainingFail: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const s = new Tone.Synth({
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: .01,
          decay: .5,
          sustain: 0
        },
        volume: -13
      }).connect(reverb);
      const t = Tone.now();
      s.triggerAttackRelease('E4', '4n', t);
      s.triggerAttackRelease('C4', '2n', t + .25);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 1200);
    },
    attack: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.03,
        octaves: 5,
        envelope: {
          attack: 0.001,
          decay: 0.18,
          sustain: 0
        },
        volume: -4
      }).connect(seBus);
      s.triggerAttackRelease('C2', '8n', t);
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'brown'
        },
        envelope: {
          attack: 0.001,
          decay: 0.08,
          sustain: 0
        },
        volume: -16
      }).connect(seBus);
      n.triggerAttackRelease('16n', t);
      setTimeout(() => {
        try {
          s.dispose();
          n.dispose();
        } catch (e) {}
      }, 500);
    },
    special: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const c = new Tone.Synth({
        oscillator: {
          type: 'sawtooth'
        },
        envelope: {
          attack: 0.18,
          decay: 0.05,
          sustain: 0.3,
          release: 0.1
        },
        volume: -12
      }).connect(reverb);
      c.triggerAttackRelease('C3', '8n.', t);
      try {
        c.frequency.rampTo('C4', 0.22, t);
      } catch (e) {}
      const bt = t + 0.26;
      const boom = new Tone.MembraneSynth({
        pitchDecay: 0.05,
        octaves: 6,
        envelope: {
          attack: 0.001,
          decay: 0.4,
          sustain: 0
        },
        volume: -2
      }).connect(seBus);
      boom.triggerAttackRelease('C1', '4n', bt);
      const blast = new Tone.NoiseSynth({
        noise: {
          type: 'white'
        },
        envelope: {
          attack: 0.001,
          decay: 0.25,
          sustain: 0
        },
        volume: -12
      }).connect(seBus);
      blast.triggerAttackRelease('8n', bt);
      const sh = new Tone.Synth({
        oscillator: {
          type: 'square'
        },
        envelope: {
          attack: 0.002,
          decay: 0.12,
          sustain: 0.1,
          release: 0.2
        },
        volume: -8
      }).connect(reverb);
      ['C5', 'G5', 'C6', 'E6', 'G6'].forEach((nn, i) => sh.triggerAttackRelease(nn, '32n', bt + i * 0.05));
      setTimeout(() => {
        try {
          c.dispose();
          boom.dispose();
          blast.dispose();
          sh.dispose();
        } catch (e) {}
      }, 1400);
    },
    guard: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MetalSynth({
        frequency: 200,
        envelope: {
          attack: 0.001,
          decay: 0.18,
          release: 0.1
        },
        harmonicity: 5.1,
        modulationIndex: 16,
        resonance: 4000,
        octaves: 1.2,
        volume: -20
      }).connect(seBus);
      s.triggerAttackRelease('16n', t);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 500);
    },
    card: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.Synth({
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.002,
          decay: 0.06,
          sustain: 0,
          release: 0.03
        },
        volume: -12
      }).connect(seBus);
      s.triggerAttackRelease('E6', '32n', t);
      s.triggerAttackRelease('A6', '32n', t + 0.04);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 300);
    },
    crit: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.Synth({
        oscillator: {
          type: 'square'
        },
        envelope: {
          attack: 0.002,
          decay: 0.1,
          sustain: 0.1,
          release: 0.15
        },
        volume: -8
      }).connect(reverb);
      ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => s.triggerAttackRelease(n, '32n', t + i * 0.04));
      const b = new Tone.MembraneSynth({
        volume: -6
      }).connect(seBus);
      b.triggerAttackRelease('C2', '8n', t);
      setTimeout(() => {
        try {
          s.dispose();
          b.dispose();
        } catch (e) {}
      }, 700);
    },
    zanSlash: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const swish = st => {
        const n = new Tone.NoiseSynth({
          noise: {
            type: 'white'
          },
          envelope: {
            attack: 0.001,
            decay: 0.08,
            sustain: 0
          },
          volume: -18
        }).connect(reverb);
        n.triggerAttackRelease('32n', st);
        const p = new Tone.Synth({
          oscillator: {
            type: 'sine'
          },
          envelope: {
            attack: 0.001,
            decay: 0.11,
            sustain: 0,
            release: 0.04
          },
          volume: -13
        }).connect(reverb);
        p.triggerAttackRelease('C7', '32n', st);
        try {
          p.frequency.rampTo('G6', 0.1, st);
        } catch (e) {}
        setTimeout(() => {
          try {
            n.dispose();
            p.dispose();
          } catch (e) {}
        }, 350);
      };
      swish(t);
      swish(t + 0.09);
    },
    heal: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.01,
          decay: 0.2,
          sustain: 0.1,
          release: 0.3
        },
        volume: -12
      }).connect(reverb);
      ['G4', 'C5', 'E5', 'G5', 'C6'].forEach((n, i) => s.triggerAttackRelease(n, '16n', t + i * 0.07));
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 900);
    },
    xpTick: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.Synth({
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.001,
          decay: 0.03,
          sustain: 0,
          release: 0.02
        },
        volume: -20
      }).connect(seBus);
      s.triggerAttackRelease('A6', '128n', t);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 200);
    },
    tap: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.001,
          decay: 0.04,
          sustain: 0,
          release: 0.02
        },
        volume: -16
      }).connect(seBus);
      s.triggerAttackRelease('C6', '64n', t);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 200);
    },
    enemyAttack: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.04,
        octaves: 6,
        envelope: {
          attack: 0.001,
          decay: 0.3,
          sustain: 0
        },
        volume: -3
      }).connect(seBus);
      s.triggerAttackRelease('A1', '4n', t);
      const g = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.001,
          decay: 0.18,
          sustain: 0
        },
        volume: -12
      }).connect(seBus);
      g.triggerAttackRelease('8n', t);
      setTimeout(() => {
        try {
          s.dispose();
          g.dispose();
        } catch (e) {}
      }, 700);
    },
    enemySpecial: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const charge = new Tone.Synth({
        oscillator: {
          type: 'sawtooth'
        },
        envelope: {
          attack: 0.25,
          decay: 0.05,
          sustain: 0.4,
          release: 0.1
        },
        volume: -8
      }).connect(seBus);
      charge.triggerAttackRelease('A2', '4n', t);
      try {
        charge.frequency.rampTo('A1', 0.4, t);
      } catch (e) {}
      const bt = t + 0.42;
      const boom = new Tone.MembraneSynth({
        pitchDecay: 0.08,
        octaves: 8,
        envelope: {
          attack: 0.001,
          decay: 0.6,
          sustain: 0
        },
        volume: 2
      }).connect(seBus);
      boom.triggerAttackRelease('C1', '2n', bt);
      const metal = new Tone.MetalSynth({
        frequency: 120,
        envelope: {
          attack: 0.001,
          decay: 0.5,
          release: 0.2
        },
        harmonicity: 3.5,
        modulationIndex: 32,
        resonance: 3000,
        octaves: 1.5,
        volume: -10
      }).connect(seBus);
      metal.triggerAttackRelease('16n', bt);
      const blast = new Tone.NoiseSynth({
        noise: {
          type: 'white'
        },
        envelope: {
          attack: 0.001,
          decay: 0.4,
          sustain: 0
        },
        volume: -6
      }).connect(seBus);
      blast.triggerAttackRelease('4n', bt);
      const dread = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'square'
        },
        envelope: {
          attack: 0.02,
          decay: 0.3,
          sustain: 0.2,
          release: 0.6
        },
        volume: -16
      }).connect(reverb);
      ['C2', 'C#2', 'G2'].forEach(n => dread.triggerAttackRelease(n, '2n', bt + 0.05));
      setTimeout(() => {
        try {
          charge.dispose();
          boom.dispose();
          metal.dispose();
          blast.dispose();
          dread.dispose();
        } catch (e) {}
      }, 2000);
    },
    enemyCharge: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const hum = new Tone.Synth({
        oscillator: {
          type: 'sawtooth'
        },
        envelope: {
          attack: 0.35,
          decay: 0.1,
          sustain: 0.5,
          release: 0.35
        },
        volume: -14
      }).connect(seBus);
      hum.triggerAttackRelease('A1', '2n', t);
      try {
        hum.frequency.rampTo('A2', 0.85, t);
      } catch (e) {}
      const shimmer = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.005,
          decay: 0.16,
          sustain: 0,
          release: 0.1
        },
        volume: -18
      }).connect(reverb);
      [[0.05, 'E5'], [0.24, 'G5'], [0.43, 'B5'], [0.62, 'E6'], [0.8, 'B6']].forEach(([tt, n]) => shimmer.triggerAttackRelease(n, '16n', t + tt));
      setTimeout(() => {
        try {
          hum.dispose();
          shimmer.dispose();
        } catch (e) {}
      }, 1600);
    },
    enemyMove: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.Synth({
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.005,
          decay: 0.1,
          sustain: 0,
          release: 0.05
        },
        volume: -14
      }).connect(seBus);
      s.triggerAttackRelease('E4', '32n', t);
      s.triggerAttackRelease('B3', '16n', t + 0.06);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 400);
    },
    join: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const v = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.01,
          decay: 0.18,
          sustain: 0.3,
          release: 0.4
        },
        volume: -10
      }).connect(reverb);
      const t = Tone.now();
      const seq = [[0, 'E5', '8n'], [0.15, 'G5', '8n'], [0.3, 'C6', '8n'], [0.45, 'E6', '4n'], [0.45, 'C6', '4n'], [0.45, 'G5', '4n'], [0.8, 'D6', '8n'], [0.95, 'E6', '4n'], [0.95, 'C6', '4n'], [0.95, 'G5', '4n']];
      seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt));
      setTimeout(() => {
        try {
          v.dispose();
        } catch (e) {}
      }, 1800);
    },
    victory: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      stopOthers(null);
      currentKey = null;
      const v = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'square'
        },
        envelope: {
          attack: 0.01,
          decay: 0.2,
          sustain: 0.3,
          release: 0.4
        },
        volume: -19
      }).connect(reverb);
      const vb = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.02,
          decay: 0.2,
          sustain: 0.4,
          release: 0.3
        },
        volume: -19
      }).connect(seBus);
      const t = Tone.now();
      const seq = [[0, 'C5', '8n'], [0, 'E5', '8n'], [0, 'G5', '8n'], [0.18, 'C5', '8n'], [0.18, 'E5', '8n'], [0.18, 'G5', '8n'], [0.36, 'C5', '8n'], [0.36, 'E5', '8n'], [0.36, 'G5', '8n'], [0.54, 'G5', '4n'], [0.54, 'C6', '4n'], [0.54, 'E6', '4n'], [0.9, 'F5', '8n'], [0.9, 'A5', '8n'], [1.08, 'G5', '8n'], [1.08, 'B5', '8n'], [1.26, 'C6', '2n'], [1.26, 'E6', '2n'], [1.26, 'G6', '2n']];
      seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt));
      [[0, 'C3'], [0.54, 'C3'], [0.9, 'F2'], [1.08, 'G2'], [1.26, 'C3']].forEach(([tt, n]) => vb.triggerAttackRelease(n, '4n', t + tt));
      setTimeout(() => {
        try {
          v.dispose();
          vb.dispose();
        } catch (e) {}
      }, 2600);
    },
    levelUp: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const v = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.005,
          decay: 0.15,
          sustain: 0.2,
          release: 0.3
        },
        volume: -12
      }).connect(reverb);
      const seq = [[0, 'C5', '16n'], [0.08, 'E5', '16n'], [0.16, 'G5', '16n'], [0.24, 'C6', '4n']];
      seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt));
      const sp = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.01,
          decay: 0.3,
          sustain: 0.1,
          release: 0.4
        },
        volume: -16
      }).connect(reverb);
      sp.triggerAttackRelease('C6', '2n', t + 0.24);
      setTimeout(() => {
        try {
          v.dispose();
          sp.dispose();
        } catch (e) {}
      }, 1200);
    },
    rankFanfare: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const v = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'square'
        },
        envelope: {
          attack: 0.01,
          decay: 0.15,
          sustain: 0.35,
          release: 0.35
        },
        volume: -18
      }).connect(reverb);
      [[0, 'G4', '16n'], [0.1, 'C5', '16n'], [0.2, 'E5', '16n']].forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt));
      v.triggerAttackRelease(['C5', 'E5', 'G5', 'C6'], '4n', t + 0.32);
      setTimeout(() => {
        try {
          v.dispose();
        } catch (e) {}
      }, 1600);
    },
    rankFanfareGrand: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const v = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'square'
        },
        envelope: {
          attack: 0.01,
          decay: 0.2,
          sustain: 0.4,
          release: 0.6
        },
        volume: -18
      }).connect(reverb);
      [[0, 'C5', '16n'], [0.09, 'C5', '16n'], [0.18, 'C5', '16n'], [0.3, 'G4', '8n'], [0.48, 'A4', '8n'], [0.66, 'B4', '8n']].forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt));
      v.triggerAttackRelease(['C5', 'E5', 'G5', 'C6'], '2n', t + 0.84);
      const bell = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.005,
          decay: 0.4,
          sustain: 0.1,
          release: 0.8
        },
        volume: -14
      }).connect(reverb);
      [[0.84, 'C7'], [0.96, 'G6'], [1.08, 'E7']].forEach(([tt, n]) => bell.triggerAttackRelease(n, '8n', t + tt));
      setTimeout(() => {
        try {
          v.dispose();
          bell.dispose();
        } catch (e) {}
      }, 3000);
    },
    friendTag: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const sw = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.04,
          decay: 0.22,
          sustain: 0
        },
        volume: -16
      }).connect(seBus);
      sw.triggerAttackRelease('8n', t);
      const duo = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.005,
          decay: 0.12,
          sustain: 0.2,
          release: 0.2
        },
        volume: -13
      }).connect(reverb);
      [[0.12, ['C5', 'E5']], [0.24, ['E5', 'G5']], [0.36, ['G5', 'C6']]].forEach(([tt, ns]) => duo.triggerAttackRelease(ns, '16n', t + tt));
      const riser = new Tone.NoiseSynth({
        noise: {
          type: 'white'
        },
        envelope: {
          attack: 0.09,
          decay: 0.08,
          sustain: 0
        },
        volume: -19
      }).connect(seBus);
      riser.triggerAttackRelease('16n', t + 0.38);
      const bell = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.002,
          decay: 0.7,
          sustain: 0,
          release: 0.3
        },
        volume: -11
      }).connect(reverb);
      bell.triggerAttackRelease(['C6', 'E6', 'G6', 'C7'], '4n', t + 0.5);
      const boom = new Tone.MembraneSynth({
        pitchDecay: 0.04,
        octaves: 6,
        envelope: {
          attack: 0.001,
          decay: 0.32,
          sustain: 0
        },
        volume: -7
      }).connect(seBus);
      boom.triggerAttackRelease('C2', '8n', t + 0.5);
      const crash = new Tone.NoiseSynth({
        noise: {
          type: 'white'
        },
        envelope: {
          attack: 0.001,
          decay: 0.26,
          sustain: 0
        },
        volume: -15
      }).connect(reverb);
      crash.triggerAttackRelease('8n', t + 0.5);
      const bell2 = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.002,
          decay: 0.45,
          sustain: 0,
          release: 0.25
        },
        volume: -14
      }).connect(reverb);
      bell2.triggerAttackRelease(['E6', 'G6', 'C7', 'E7'], '8n', t + 0.68);
      setTimeout(() => {
        try {
          sw.dispose();
          duo.dispose();
          riser.dispose();
          bell.dispose();
          boom.dispose();
          crash.dispose();
          bell2.dispose();
        } catch (e) {}
      }, 2200);
    },
    fusion: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const v = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.01,
          decay: 0.2,
          sustain: 0.25,
          release: 0.5
        },
        volume: -10
      }).connect(reverb);
      const seq = [[0, 'C5', '8n'], [0.12, 'E5', '8n'], [0.24, 'G5', '8n'], [0.36, 'C6', '8n'], [0.48, 'E6', '4n']];
      seq.forEach(([tt, n, d]) => v.triggerAttackRelease(n, d, t + tt));
      const bt = t + 0.6;
      const bell = new Tone.MetalSynth({
        frequency: 800,
        envelope: {
          attack: 0.001,
          decay: 0.6,
          release: 0.3
        },
        harmonicity: 8,
        modulationIndex: 20,
        resonance: 5000,
        octaves: 1.5,
        volume: -14
      }).connect(reverb);
      bell.triggerAttackRelease('16n', bt);
      const sparkle = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.005,
          decay: 0.4,
          sustain: 0.1,
          release: 0.5
        },
        volume: -12
      }).connect(reverb);
      ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => sparkle.triggerAttackRelease(n, '8n', bt + i * 0.03));
      setTimeout(() => {
        try {
          v.dispose();
          bell.dispose();
          sparkle.dispose();
        } catch (e) {}
      }, 2200);
    },
    nvTick: async high => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MetalSynth({
        frequency: high ? 640 : 470,
        envelope: {
          attack: 0.001,
          decay: 0.035,
          release: 0.02
        },
        harmonicity: 3.1,
        modulationIndex: 10,
        resonance: high ? 3800 : 3000,
        octaves: 0.8,
        volume: -12
      }).connect(seBus);
      s.triggerAttackRelease('64n', t);
      const k = new Tone.MembraneSynth({
        pitchDecay: 0.008,
        octaves: 2,
        envelope: {
          attack: 0.001,
          decay: 0.05,
          sustain: 0
        },
        volume: -20
      }).connect(seBus);
      k.triggerAttackRelease(high ? 'C4' : 'G3', '64n', t);
      setTimeout(() => {
        try {
          s.dispose();
          k.dispose();
        } catch (e) {}
      }, 300);
    },
    nvClockTick: async high => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const bus = nvBusOf('clock') || seBus;
      const t = Tone.now();
      const s = new Tone.MetalSynth({
        frequency: high ? 640 : 470,
        envelope: {
          attack: 0.001,
          decay: 0.035,
          release: 0.02
        },
        harmonicity: 3.1,
        modulationIndex: 10,
        resonance: high ? 3800 : 3000,
        octaves: 0.8,
        volume: -12
      }).connect(bus);
      s.triggerAttackRelease('64n', t);
      const k = new Tone.MembraneSynth({
        pitchDecay: 0.008,
        octaves: 2,
        envelope: {
          attack: 0.001,
          decay: 0.05,
          sustain: 0
        },
        volume: -20
      }).connect(bus);
      k.triggerAttackRelease(high ? 'C4' : 'G3', '64n', t);
      setTimeout(() => {
        try {
          s.dispose();
          k.dispose();
        } catch (e) {}
      }, 300);
    },
    nvCreak: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const f = new Tone.Filter(1800, 'lowpass').connect(seBus);
      const s = new Tone.Synth({
        oscillator: {
          type: 'sawtooth'
        },
        envelope: {
          attack: 0.08,
          decay: 0.7,
          sustain: 0,
          release: 0.2
        },
        volume: -8
      }).connect(f);
      s.triggerAttackRelease('D4', '4n', t);
      try {
        s.frequency.rampTo('G3', 0.7, t);
      } catch (e) {}
      setTimeout(() => {
        try {
          s.dispose();
          f.dispose();
        } catch (e) {}
      }, 1400);
    },
    nvThud: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.05,
        octaves: 4,
        envelope: {
          attack: 0.002,
          decay: 0.35,
          sustain: 0
        },
        volume: -6
      }).connect(seBus);
      s.triggerAttackRelease('E2', '8n', t);
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.002,
          decay: 0.15,
          sustain: 0
        },
        volume: -8
      }).connect(seBus);
      n.triggerAttackRelease('16n', t);
      setTimeout(() => {
        try {
          s.dispose();
          n.dispose();
        } catch (e) {}
      }, 800);
    },
    nvWind: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const f = new Tone.Filter({
        frequency: 700,
        type: 'bandpass',
        Q: 0.7
      }).connect(seBus);
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.9,
          decay: 0.4,
          sustain: 0.6,
          release: 1.2
        },
        volume: 0
      }).connect(f);
      n.triggerAttackRelease(1.2, t);
      try {
        f.frequency.rampTo(1500, 0.9, t);
        f.frequency.rampTo(600, 1.4, t + 0.9);
      } catch (e) {}
      setTimeout(() => {
        try {
          n.dispose();
          f.dispose();
        } catch (e) {}
      }, 3200);
    },
    nvFire: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const f = new Tone.Filter(1800, 'bandpass').connect(seBus);
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'white'
        },
        envelope: {
          attack: 0.001,
          decay: 0.025,
          sustain: 0
        },
        volume: -8
      }).connect(f);
      [0, 0.21, 0.37, 0.8, 1.05, 1.5].forEach(d => n.triggerAttackRelease('64n', t + d));
      setTimeout(() => {
        try {
          n.dispose();
          f.dispose();
        } catch (e) {}
      }, 2100);
    },
    nvRustle: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const f = new Tone.Filter(2600, 'highpass').connect(nvTrim('nvRustle', seBus));
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'white'
        },
        envelope: {
          attack: 0.01,
          decay: 0.12,
          sustain: 0
        },
        volume: -14
      }).connect(f);
      n.triggerAttackRelease('16n', t);
      n.triggerAttackRelease('32n', t + 0.14);
      setTimeout(() => {
        try {
          n.dispose();
          f.dispose();
        } catch (e) {}
      }, 600);
    },
    nvGlass: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MetalSynth({
        frequency: 260,
        envelope: {
          attack: 0.001,
          decay: 0.32,
          release: 0.1
        },
        harmonicity: 7.1,
        modulationIndex: 20,
        resonance: 3200,
        octaves: 1,
        volume: -12
      }).connect(nvTrim('nvGlass', reverb));
      s.triggerAttackRelease('16n', t);
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 900);
    },
    nvDread: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const v = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.35,
          decay: 0.6,
          sustain: 0.4,
          release: 1.6
        },
        volume: -10
      }).connect(nvTrim('nvDread', reverb));
      v.triggerAttackRelease(['C3', 'C#3', 'G3'], 1.1, t);
      setTimeout(() => {
        try {
          v.dispose();
        } catch (e) {}
      }, 3600);
    },
    nvMusicBox: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: 'triangle'
        },
        envelope: {
          attack: 0.002,
          decay: 0.9,
          sustain: 0,
          release: 0.6
        },
        volume: -14
      }).connect(reverb);
      [[0, 'E5'], [0.42, 'D5'], [0.84, 'C5'], [1.4, 'A4']].forEach(([d, n]) => s.triggerAttackRelease(n, '4n', t + d));
      setTimeout(() => {
        try {
          s.dispose();
        } catch (e) {}
      }, 3200);
    },
    nvStep: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.02,
        octaves: 2,
        envelope: {
          attack: 0.002,
          decay: 0.09,
          sustain: 0
        },
        volume: -6
      }).connect(seBus);
      const sf = new Tone.Filter({
        frequency: 1500,
        type: 'bandpass',
        Q: 1.2
      }).connect(seBus);
      const sc = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.002,
          decay: 0.05,
          sustain: 0
        },
        volume: -4
      }).connect(sf);
      [0, 0.55, 1.1].forEach((d, i) => {
        s.triggerAttackRelease(i % 2 ? 'A2' : 'G2', '32n', t + d);
        sc.triggerAttackRelease('64n', t + d);
      });
      setTimeout(() => {
        try {
          s.dispose();
          sc.dispose();
          sf.dispose();
        } catch (e) {}
      }, 1700);
    },
    nvRun: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.02,
        octaves: 2,
        envelope: {
          attack: 0.002,
          decay: 0.07,
          sustain: 0
        },
        volume: -6
      }).connect(seBus);
      const sf = new Tone.Filter({
        frequency: 1500,
        type: 'bandpass',
        Q: 1.2
      }).connect(seBus);
      const sc = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.002,
          decay: 0.05,
          sustain: 0
        },
        volume: -4
      }).connect(sf);
      [0, 0.2, 0.4, 0.6, 0.8, 1.0].forEach((d, i) => {
        s.triggerAttackRelease(i % 2 ? 'A2' : 'G2', '32n', t + d);
        sc.triggerAttackRelease('64n', t + d);
      });
      setTimeout(() => {
        try {
          s.dispose();
          sc.dispose();
          sf.dispose();
        } catch (e) {}
      }, 1500);
    },
    nvHit: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.015,
        octaves: 3,
        envelope: {
          attack: 0.001,
          decay: 0.16,
          sustain: 0
        },
        volume: -2
      }).connect(seBus);
      s.triggerAttackRelease('C3', '16n', t);
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.001,
          decay: 0.08,
          sustain: 0
        },
        volume: 2
      }).connect(seBus);
      n.triggerAttackRelease('64n', t);
      setTimeout(() => {
        try {
          s.dispose();
          n.dispose();
        } catch (e) {}
      }, 600);
    },
    nvFall: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.06,
        octaves: 4,
        envelope: {
          attack: 0.003,
          decay: 0.5,
          sustain: 0
        },
        volume: -4
      }).connect(seBus);
      s.triggerAttackRelease('D2', '4n', t);
      s.triggerAttackRelease('C2', '8n', t + 0.18);
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.01,
          decay: 0.4,
          sustain: 0
        },
        volume: -2
      }).connect(seBus);
      n.triggerAttackRelease('8n', t + 0.05);
      setTimeout(() => {
        try {
          s.dispose();
          n.dispose();
        } catch (e) {}
      }, 1200);
    },
    nvGasp: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const f = new Tone.Filter(1400, 'bandpass').connect(nvTrim('nvGasp', seBus));
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.12,
          decay: 0.18,
          sustain: 0,
          release: 0.08
        },
        volume: 4
      }).connect(f);
      n.triggerAttackRelease(0.16, t);
      try {
        f.frequency.rampTo(2200, 0.25, t);
      } catch (e) {}
      setTimeout(() => {
        try {
          n.dispose();
          f.dispose();
        } catch (e) {}
      }, 800);
    },
    nvDoor: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const m = new Tone.MetalSynth({
        frequency: 180,
        envelope: {
          attack: 0.001,
          decay: 0.05,
          release: 0.02
        },
        harmonicity: 3.1,
        modulationIndex: 8,
        resonance: 2500,
        octaves: 0.5,
        volume: -14
      }).connect(seBus);
      m.triggerAttackRelease('64n', t);
      const f = new Tone.Filter(1800, 'lowpass').connect(seBus);
      const s = new Tone.Synth({
        oscillator: {
          type: 'sawtooth'
        },
        envelope: {
          attack: 0.05,
          decay: 0.45,
          sustain: 0,
          release: 0.15
        },
        volume: -10
      }).connect(f);
      s.triggerAttackRelease('A3', '8n', t + 0.08);
      try {
        s.frequency.rampTo('E3', 0.45, t + 0.08);
      } catch (e) {}
      setTimeout(() => {
        try {
          m.dispose();
          s.dispose();
          f.dispose();
        } catch (e) {}
      }, 1200);
    },
    nvGust: async () => {
      if (!enabled) return;
      await ensure();
      if (!Tone) return;
      const t = Tone.now();
      const f = new Tone.Filter({
        frequency: 800,
        type: 'bandpass',
        Q: 0.7
      }).connect(seBus);
      const n = new Tone.NoiseSynth({
        noise: {
          type: 'pink'
        },
        envelope: {
          attack: 0.25,
          decay: 0.5,
          sustain: 0.2,
          release: 0.6
        },
        volume: 2
      }).connect(f);
      n.triggerAttackRelease(0.6, t);
      try {
        f.frequency.rampTo(2000, 0.3, t);
        f.frequency.rampTo(700, 0.9, t + 0.3);
      } catch (e) {}
      setTimeout(() => {
        try {
          n.dispose();
          f.dispose();
        } catch (e) {}
      }, 2000);
    }
  };
  let nvAmb = {
    kind: 'none',
    stop: null
  };
  let nvAmbWant = 'none';
  const dropNvAmbRecs = old => {
    if (!old || !Array.isArray(old.recSrcs)) return;
    const keep = nvAmb && nvAmb.recSrcs || [];
    old.recSrcs.forEach(src => {
      if (!keep.includes(src) && !loadingBuffers.has(src)) buffers.delete(src);
    });
  };
  const nvAmbient = async kindIn => {
    const kind = kindIn || 'none';
    nvAmbWant = kind;
    if (kind === nvAmb.kind) return;
    const prev = nvAmb;
    const me = {
      kind,
      stop: null
    };
    nvAmb = me;
    if (prev.stop) {
      try {
        prev.stop();
      } catch (e) {}
    }
    if (kind === 'none') return;
    if (!enabled) {
      nvAmb = {
        kind: 'none',
        stop: null
      };
      return;
    }
    await ensure();
    if (nvAmb !== me) return;
    if (!Tone || !enabled) {
      nvAmb = {
        kind: 'none',
        stop: null
      };
      return;
    }
    const nodes = [];
    const timers = [];
    try {
      const g = new Tone.Gain(0).connect(nvBusOf('amb') || seBus);
      nodes.push(g);
      const NV_AMB_TRIM_DB = {
        corridor: 5
      };
      const gTop = Math.pow(10, (NV_AMB_TRIM_DB[kind] || 0) / 20);
      const NV_AMB_LAYERS = {
        wind: ['rec:wind', 'avalanche-'],
        blizzard: ['rec:blizzard', 'rec:hollow-'],
        room: ['rec:draft'],
        fire: ['rec:fire'],
        clock: ['clock'],
        hall: ['rec:fire'],
        hallNight: ['rec:wallWind', 'roof-'],
        hearth: ['rec:fire'],
        stormIn: ['rec:wallWind'],
        hallClock: ['clock', 'rec:fire-'],
        hallNightClock: ['clock', 'rec:wallWind'],
        hearthClock: ['rec:fire', 'clock-'],
        roomNight: ['rec:wallWind', 'creak'],
        attic: ['rec:hollow', 'creak'],
        passage: ['rec:dungeon', 'rec:drip'],
        kitchen: ['rec:draft-', 'rec:boil'],
        snowCalm: ['rec:windSoft', 'avalanche-'],
        corridor: ['rec:draft-', 'floor'],
        corridorNight: ['rec:wallWind', 'floor'],
        hallWarm: ['rec:fire'],
        hallWarmClock: ['clock', 'rec:fire-'],
        snowMorning: ['rec:windSoft'],
        bq0Out: ['rec:windSoft'],
        bq0Room: ['rec:draft']
      };
      const NV_AMB_REC = {
        fire: 'audio/nv-amb-fire.mp3',
        windSoft: 'audio/nv-amb-wind-soft.mp3',
        wind: 'audio/nv-amb-wind.mp3',
        blizzard: 'audio/nv-amb-blizzard.mp3',
        wallWind: 'audio/nv-amb-wall-wind.mp3',
        draft: 'audio/nv-amb-draft.mp3',
        hollow: 'audio/nv-amb-hollow.mp3',
        dungeon: 'audio/nv-amb-dungeon.mp3',
        drip: 'audio/nv-amb-drip.mp3',
        boil: 'audio/nv-amb-boil.mp3'
      };
      const layers = NV_AMB_LAYERS[kind] || [];
      let gc = null;
      const clockGain = () => {
        if (!gc) {
          gc = new Tone.Gain(0).connect(nvBusOf('clock') || seBus);
          nodes.push(gc);
        }
        return gc;
      };
      const layerOut = name => {
        const lg = new Tone.Gain(/-$/.test(name) ? 0.5 : 1).connect(name.replace(/-$/, '') === 'clock' ? clockGain() : g);
        nodes.push(lg);
        return lg;
      };
      const every = (fn, lo, hi) => {
        const go = () => {
          if (nvAmb !== me) return;
          if (enabled) {
            try {
              fn();
            } catch (e) {}
          }
          timers.push(setTimeout(go, lo + Math.random() * (hi - lo)));
        };
        timers.push(setTimeout(go, lo * 0.5 + Math.random() * lo));
      };
      layers.forEach(nameIn => {
        const name = nameIn.replace(/-$/, '');
        const out = layerOut(nameIn);
        if (/^rec:/.test(name)) {
          const src = NV_AMB_REC[name.slice(4)];
          if (src) loadBuffer(src).then(buf => {
            if (nvAmb !== me) {
              if (!(nvAmb && nvAmb.recSrcs || []).includes(src) && !loadingBuffers.has(src)) buffers.delete(src);
              return;
            }
            if (!buf || !enabled) return;
            const p = new Tone.Player(buf);
            p.loop = true;
            p.connect(out);
            nodes.push(p);
            p.start(undefined, Math.random() * Math.max(0, (buf.duration || 0) - 1));
          }).catch(() => {});
          return;
        }
        if (name === 'wind' || name === 'blizzard' || name === 'room') {
          const n = new Tone.Noise(name === 'room' ? 'brown' : 'pink');
          n.volume.value = name === 'blizzard' ? 4 : name === 'wind' ? 1 : 2;
          const f = new Tone.Filter({
            frequency: name === 'blizzard' ? 900 : name === 'wind' ? 650 : 450,
            type: 'bandpass',
            Q: 0.7
          });
          const lfo = new Tone.LFO(name === 'blizzard' ? 0.21 : name === 'wind' ? 0.09 : 0.05, name === 'blizzard' ? 450 : name === 'wind' ? 380 : 320, name === 'blizzard' ? 2000 : name === 'wind' ? 1300 : 650);
          n.connect(f);
          f.connect(out);
          lfo.connect(f.frequency);
          n.start();
          lfo.start();
          nodes.push(n, f, lfo);
        }
        if (name === 'storm') {
          const n = new Tone.Noise('brown');
          n.volume.value = -1;
          const f = new Tone.Filter({
            frequency: 560,
            type: 'bandpass',
            Q: 1.1
          });
          const gust = new Tone.Gain(0.6);
          const lfoF = new Tone.LFO(0.13, 380, 820);
          const lfoG = new Tone.LFO(0.07, 0.25, 1);
          n.connect(f);
          f.connect(gust);
          gust.connect(out);
          lfoF.connect(f.frequency);
          lfoG.connect(gust.gain);
          n.start();
          lfoF.start();
          lfoG.start();
          nodes.push(n, f, gust, lfoF, lfoG);
        }
        if (name === 'hollow') {
          const n = new Tone.Noise('brown');
          n.volume.value = 0;
          const f = new Tone.Filter({
            frequency: 420,
            type: 'bandpass',
            Q: 2.4
          });
          const lfo = new Tone.LFO(0.04, 340, 560);
          n.connect(f);
          f.connect(out);
          lfo.connect(f.frequency);
          n.start();
          lfo.start();
          nodes.push(n, f, lfo);
        }
        if (name === 'fire') {
          const n = new Tone.Noise('brown');
          n.volume.value = -2;
          const f = new Tone.Filter({
            frequency: 420,
            type: 'bandpass',
            Q: 0.8
          });
          n.connect(f);
          f.connect(out);
          n.start();
          nodes.push(n, f);
          const bp = new Tone.Filter(2400, 'bandpass').connect(out);
          const c = new Tone.NoiseSynth({
            noise: {
              type: 'white'
            },
            envelope: {
              attack: 0.001,
              decay: 0.025,
              sustain: 0
            },
            volume: -6
          }).connect(bp);
          nodes.push(bp, c);
          const pop = () => {
            if (nvAmb !== me) return;
            if (enabled) {
              try {
                c.triggerAttackRelease('64n');
              } catch (e) {}
            }
            timers.push(setTimeout(pop, 140 + Math.random() * 620));
          };
          timers.push(setTimeout(pop, 300));
        }
        if (name === 'creak') {
          const f = new Tone.Filter({
            frequency: 1150,
            type: 'bandpass',
            Q: 6
          }).connect(out);
          const sy = new Tone.Synth({
            oscillator: {
              type: 'sawtooth'
            },
            envelope: {
              attack: 0.04,
              decay: 0.3,
              sustain: 0.25,
              release: 0.25
            },
            volume: -1
          }).connect(f);
          nodes.push(f, sy);
          every(() => {
            const t = Tone.now();
            const hz = 36 + Math.random() * 16;
            const len = 0.6 + Math.random() * 0.4;
            sy.triggerAttackRelease(hz, len, t);
            sy.frequency.setValueAtTime(hz, t);
            for (let k = 1; k <= 6; k += 1) sy.frequency.linearRampToValueAtTime(hz * (1 - 0.25 * k / 6) * (0.8 + Math.random() * 0.4), t + len * k / 6);
            f.frequency.setValueAtTime(1100 + Math.random() * 500, t);
          }, 12000, 32000);
        }
        if (name === 'drip') {
          const dl = new Tone.FeedbackDelay({
            delayTime: 0.11,
            feedback: 0.32,
            wet: 0.35
          }).connect(out);
          const d = new Tone.MembraneSynth({
            pitchDecay: 0.03,
            octaves: 1.6,
            envelope: {
              attack: 0.001,
              decay: 0.09,
              sustain: 0
            },
            volume: -14
          }).connect(dl);
          nodes.push(dl, d);
          every(() => {
            d.triggerAttackRelease(['E6', 'D6', 'F#6'][Math.floor(Math.random() * 3)], '64n');
          }, 2500, 8000);
        }
        if (name === 'gale') {
          const n = new Tone.Noise('pink');
          n.volume.value = -6;
          const hp = new Tone.Filter({
            frequency: 80,
            type: 'highpass'
          });
          const lp = new Tone.Filter({
            frequency: 500,
            type: 'lowpass'
          });
          const sw = new Tone.Gain(0.7);
          const lfo = new Tone.LFO(0.06, 0.35, 1);
          n.connect(hp);
          hp.connect(lp);
          lp.connect(sw);
          sw.connect(out);
          lfo.connect(sw.gain);
          n.start();
          lfo.start();
          nodes.push(n, hp, lp, sw, lfo);
        }
        if (name === 'avalanche') {
          const lp = new Tone.Filter({
            frequency: 420,
            type: 'lowpass',
            Q: 0.5
          }).connect(out);
          const ns = new Tone.NoiseSynth({
            noise: {
              type: 'brown'
            },
            envelope: {
              attack: 1.5,
              decay: 5,
              sustain: 0,
              release: 1
            },
            volume: -2
          }).connect(lp);
          nodes.push(lp, ns);
          every(() => {
            ns.triggerAttackRelease(4);
          }, 45000, 110000);
        }
        if (name === 'roof' || name === 'floor') {
          const roof = name === 'roof';
          const f = new Tone.Filter({
            frequency: roof ? 1100 : 1400,
            type: 'bandpass',
            Q: roof ? 6 : 5
          }).connect(out);
          const sy = new Tone.Synth({
            oscillator: {
              type: 'sawtooth'
            },
            envelope: roof ? {
              attack: 0.06,
              decay: 0.4,
              sustain: 0.25,
              release: 0.3
            } : {
              attack: 0.01,
              decay: 0.12,
              sustain: 0.1,
              release: 0.08
            },
            volume: roof ? -5 : 8
          }).connect(f);
          nodes.push(f, sy);
          const one = t => {
            const hz = roof ? 34 + Math.random() * 14 : 44 + Math.random() * 16;
            const len = roof ? 0.8 + Math.random() * 0.5 : 0.16 + Math.random() * 0.1;
            sy.triggerAttackRelease(hz, len, t);
            sy.frequency.setValueAtTime(hz, t);
            if (roof) {
              for (let k = 1; k <= 6; k += 1) sy.frequency.linearRampToValueAtTime(hz * (1 - 0.3 * k / 6) * (0.8 + Math.random() * 0.4), t + len * k / 6);
            } else {
              sy.frequency.linearRampToValueAtTime(hz * (0.8 + Math.random() * 0.4), t + len * 0.5);
              sy.frequency.linearRampToValueAtTime(hz * 0.85, t + len);
            }
          };
          every(() => {
            const t = Tone.now();
            one(t);
            if (!roof && Math.random() < 0.4) one(t + 0.55 + Math.random() * 0.25);
          }, roof ? 15000 : 12000, roof ? 35000 : 30000);
        }
        if (name === 'clock') {
          const m = new Tone.MetalSynth({
            frequency: 600,
            envelope: {
              attack: 0.001,
              decay: 0.05,
              release: 0.03
            },
            harmonicity: 3.1,
            modulationIndex: 12,
            resonance: 3600,
            octaves: 0.8,
            volume: -12
          }).connect(out);
          const k = new Tone.MembraneSynth({
            pitchDecay: 0.008,
            octaves: 2,
            envelope: {
              attack: 0.001,
              decay: 0.05,
              sustain: 0
            },
            volume: -20
          }).connect(out);
          nodes.push(m, k);
          let high = true;
          const rawOut = () => {
            try {
              return {
                ctx: Tone.getContext().rawContext,
                node: out.input
              };
            } catch (e) {
              return null;
            }
          };
          const tick = () => {
            if (nvAmb !== me || !enabled) return;
            if (typeof xmasNovelClockWaiting !== 'undefined' && xmasNovelClockWaiting) return;
            const r = typeof xmasNovelClockPlay === 'function' ? rawOut() : null;
            if (r && r.node && xmasNovelClockPlay(r.ctx, r.node, !high, 0.8)) {
              high = !high;
              return;
            }
            try {
              m.frequency.value = high ? 640 : 470;
              m.triggerAttackRelease('64n');
              k.triggerAttackRelease(high ? 'C4' : 'G3', '64n');
            } catch (e) {}
            high = !high;
          };
          timers.push(setInterval(tick, 1000));
        }
      });
      [g, gc].forEach(x => {
        if (x) {
          const top = x === g ? gTop : 1;
          try {
            x.gain.rampTo(top, 1.5);
          } catch (e) {
            x.gain.value = top;
          }
        }
      });
      me.clockOnClockBus = !!gc;
      me.recSrcs = layers.map(n => n.replace(/-$/, '')).filter(n => /^rec:/.test(n)).map(n => NV_AMB_REC[n.slice(4)]).filter(Boolean);
      me.stop = () => {
        timers.forEach(id => {
          clearTimeout(id);
          clearInterval(id);
        });
        const disposeNode = x => {
          try {
            if (x.stop) x.stop();
          } catch (e) {}
          try {
            x.dispose();
          } catch (e) {}
        };
        if (kind === 'bq0Out' || kind === 'bq0Room') {
          nodes.forEach(disposeNode);
          dropNvAmbRecs(me);
          return;
        }
        [g, gc].forEach(x => {
          if (x) {
            try {
              x.gain.rampTo(0, 1.2);
            } catch (e) {
              x.gain.value = 0;
            }
          }
        });
        setTimeout(() => {
          nodes.forEach(disposeNode);
          dropNvAmbRecs(me);
        }, 1400);
      };
    } catch (e) {
      nodes.forEach(x => {
        try {
          x.dispose();
        } catch (e2) {}
      });
      if (nvAmb === me) nvAmb = {
        kind: 'none',
        stop: null
      };
    }
  };
  const nvAmbientResume = () => {
    if (nvAmbWant !== 'none' && nvAmb.kind !== nvAmbWant) void nvAmbient(nvAmbWant);
  };
  const uiTap = async () => {
    if (!enabled || toolHold) return;
    await ensure();
    if (!Tone || !uiBus) return;
    const t = Tone.now();
    const s = new Tone.Synth({
      oscillator: {
        type: 'sine'
      },
      envelope: {
        attack: 0.001,
        decay: 0.04,
        sustain: 0,
        release: 0.02
      },
      volume: -16
    }).connect(uiBus);
    s.triggerAttackRelease('C6', '64n', t);
    setTimeout(() => {
      try {
        s.dispose();
      } catch (e) {}
    }, 200);
  };
  const se = Object.fromEntries(Object.entries(fgSe).map(([name, play]) => [name, (...args) => backgroundSeQuiet ? Promise.resolve() : play(...args)]));
  const setVideoHold = on => {
    videoHold = !!on;
    if (!masterOut || !audioCtx) return;
    try {
      const at = audioCtx.currentTime;
      masterOut.gain.cancelScheduledValues(at);
      masterOut.gain.setValueAtTime(masterOut.gain.value, at);
      masterOut.gain.linearRampToValueAtTime(videoHold ? 0 : 1, at + 0.25);
    } catch (e) {
      masterOut.gain.value = videoHold ? 0 : 1;
    }
  };
  const setToolHold = on => {
    const next = !!on;
    if (next === toolHold) return;
    toolHold = next;
    setVideoHold(next);
    try {
      const dest = Tone && Tone.Destination ? Tone.Destination : Tone && Tone.getDestination ? Tone.getDestination() : null;
      if (dest) {
        if (next) {
          toolHoldPrevToneMute = !!dest.mute;
          dest.mute = true;
        } else {
          dest.mute = toolHoldPrevToneMute === true;
          toolHoldPrevToneMute = null;
        }
      }
    } catch (e) {}
  };
  const isToolHold = () => toolHold;
  const setStoryEndFade = on => {
    if (!masterOut || !audioCtx) return;
    try {
      const at = audioCtx.currentTime;
      masterOut.gain.cancelScheduledValues(at);
      masterOut.gain.setValueAtTime(masterOut.gain.value, at);
      masterOut.gain.linearRampToValueAtTime(on || videoHold ? 0 : 1, at + (on ? 2.5 : 0.25));
    } catch (e) {
      masterOut.gain.value = on || videoHold ? 0 : 1;
    }
  };
  const setStoryOpenFade = () => {
    if (!masterOut || !audioCtx || videoHold) return;
    try {
      const at = audioCtx.currentTime;
      masterOut.gain.cancelScheduledValues(at);
      masterOut.gain.setValueAtTime(0, at);
      masterOut.gain.linearRampToValueAtTime(1, at + 2);
    } catch (e) {
      masterOut.gain.value = 1;
    }
  };
  const videoGain = () => enabled && bgmVolumePct > 0 ? _gainFromPct(bgmVolumePct) : 0;
  const nodeGain = n => {
    try {
      const g = n && n.gain;
      const v = g && (typeof g.value === 'number' ? g.value : null);
      return Number.isFinite(v) ? v : null;
    } catch (e) {
      return null;
    }
  };
  const nvMeters = {};
  const nvMeter = k => {
    try {
      if (!Tone) return null;
      const bus = k === 'se' ? seBus : k === 'amb' || k === 'clock' ? nvBusOf(k) : null;
      if (!bus) return null;
      if (!nvMeters[k]) {
        nvMeters[k] = new Tone.Analyser('waveform', 2048);
        bus.connect(nvMeters[k]);
      }
      const v = nvMeters[k].getValue();
      let e = 0;
      for (let i = 0; i < v.length; i += 1) e += v[i] * v[i];
      return Math.sqrt(e / v.length);
    } catch (e) {
      return null;
    }
  };
  const novelOutLevels = () => ({
    want: {
      bgm: nvBgmBase() * nvScale('bgm'),
      se: nvSeBase() * nvScale('se'),
      amb: nvSeBase() * nvScale('amb'),
      clock: nvSeBase() * nvScale('clock')
    },
    node: {
      bgm: nodeGain(bgmGain),
      se: nodeGain(seBus),
      amb: nodeGain(nvAmbBus),
      clock: nodeGain(nvClockBus)
    },
    game100: {
      bgm: _bgmGain(100),
      se: _gainFromPct(100)
    },
    gamePct: {
      bgm: bgmVolumePct,
      se: seVolumePct
    },
    enabled,
    ambient: {
      kind: nvAmb.kind,
      clockOnClockBus: !!nvAmb.clockOnClockBus
    }
  });
  return {
    nvAmbient,
    playBeatQuestPrologueVocal,
    nvSynthOut,
    setNovelVolume,
    novelOutLevels,
    nvMeter,
    novelVolume: () => nvVol ? {
      ...nvVol
    } : null,
    currentBgmKey: () => currentKey,
    isBackgroundSeQuiet,
    setVideoHold,
    setToolHold,
    isToolHold,
    videoGain,
    setStoryEndFade,
    setStoryOpenFade,
    playSeFile,
    fgPlaySeFile,
    preloadSE,
    playBGM,
    fadeToBGM,
    fadeOutBGM,
    stopBGM,
    setBgmOnce,
    startRhythmTrack,
    previewBGM,
    stopPreview,
    setEnabled,
    isEnabled,
    setSeVolume,
    setUiSeVolume,
    uiSeVolume,
    uiTap,
    setBgmVolume,
    unlock,
    resumeIfNeeded,
    setPageHidden,
    preloadBGM,
    prepareBGM,
    prepareSE,
    playJingle,
    ensurePlaying,
    isContextRunning,
    diagnose,
    heldAudioMB,
    playTestTone,
    repair,
    se,
    fgSe,
    setBackgroundSeQuiet
  };
})();
