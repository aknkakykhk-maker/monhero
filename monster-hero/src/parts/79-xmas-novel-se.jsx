// ===== 事件簿の効果音の素材庫(台帳 r1126-115 追記7③・素材庫は r1126-121 の docs/progress/SE_LIBRARY.md) =====
//  台本の〔音:名前〕から、素材庫の34の音(その場で合成する19・曲から作ったファイル15)を鳴らす。
//  名前 → 音の表は tools/novel/xmas-novel-build.js の SOUND_MARKS。台本データの行の se は 'L.呼び名'(合成)か 'F.ファイル名'(ファイル)
//  音量: 合成の音は Audio_.nvSynthOut の口(効果音の口 seBus・振り子だけ「時計の音」の口)、ファイルは Audio_.fgPlaySeFile(seBus)を通る。
//    どれもゲームの効果音の音量 × 事件簿の音量設定(r1126-116 の「効果音」「時計の音」)で鳴る。BGM は止めない
//  ファイルは使う物だけ monster-hero/audio/se-xmas-<名前>.mp3 に置く(素材庫の tools/art-sources/se-library/ から写す。音は作り直さない)。
//    台本で使っているのに置いていない物は tools/novel/xmas-novel-se-check.js が止める
//  下の「写しここから」〜「写しここまで」は tools/art-sources/se-library/se-synth.js のそのままの写し(直すのは素材庫の方。
//    写し直し: node tools/novel/xmas-novel-se-check.js --write。同じかを検査が見張る)
// ---- 写しここから ----
// 効果音の素材庫: その場で合成して鳴らす部品(台帳 r1126-121・資料 docs/progress/SE_LIBRARY.md)
//
// 使い方(ブラウザ):
//   const ctx = new AudioContext();
//   const h = MH_SE_SYNTH.play('knock', ctx, ctx.destination, { count: 3 });   // h.dur = 長さ(秒)
//   const loop = MH_SE_SYNTH.play('pendulum', ctx, ctx.destination);           // 続く音は h.stop() で止める
//
// 決まり:
//   ・WebAudio の標準の部品(OscillatorNode・BiquadFilterNode・ConvolverNode など)だけで作る。Tone.js も音源ファイルも使わない
//     (ゲームの 14-audio.jsx へ移すときは、out にゲームの効果音の出口 seBus を渡せばよい)
//   ・どの音も最大で -1dBFS を超えないくらいの大きさにしてある。場面の音量は out の手前の GainNode で決める
//   ・雑音は種を決めた乱数で作るので、毎回同じ音色になる
//   ・まだゲームのどこにも差し込んでいない(2026-11-28 時点)
(function (root) {
  'use strict';

  // ---- 下ごしらえ --------------------------------------------------------
  const cache = new WeakMap();
  const store = (ctx) => { let c = cache.get(ctx); if (!c) { c = {}; cache.set(ctx, c); } return c; };
  const rand = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // 白い雑音(2秒・決まった種)
  const noiseBuf = (ctx) => {
    const c = store(ctx); if (c.noise) return c.noise;
    const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = rand(12345);
    for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
    return (c.noise = b);
  };
  // 桃色の雑音(低い所が多い。風・息に)
  const pinkBuf = (ctx) => {
    const c = store(ctx); if (c.pink) return c.pink;
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = rand(777);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    return (c.pink = b);
  };
  // 残響(減っていく雑音を響きにする。sec ごとに1つだけ作って使い回す)
  const reverbOf = (ctx, sec) => {
    const c = store(ctx), k = 'rv' + sec; if (c[k]) return c[k];
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch), r = rand(99 + ch);
      for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.exp(-6.9 * i / n);
    }
    const cv = ctx.createConvolver(); cv.buffer = b;
    return (c[k] = cv);
  };
  // out の前に「そのまま + 残響」を作る。戻り値へつなぐ
  const withReverb = (ctx, out, sec, wet) => {
    const inp = ctx.createGain(), dry = ctx.createGain(), w = ctx.createGain(), cv = ctx.createConvolver();
    cv.buffer = reverbOf(ctx, sec).buffer;
    dry.gain.value = 1 - wet * 0.5; w.gain.value = wet;
    inp.connect(dry).connect(out); inp.connect(cv).connect(w).connect(out);
    return inp;
  };
  const gainNode = (ctx, out, v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(out); return g; };
  const filter = (ctx, out, type, f, q) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q != null) x.Q.value = q; x.connect(out); return x; };
  // 雑音の一粒: t 秒から dur 秒、type/f/q のフィルタを通し、peak の大きさで、attack のあと減る
  const noiseHit = (ctx, out, t, o) => {
    const s = ctx.createBufferSource(); s.buffer = o.pink ? pinkBuf(ctx) : noiseBuf(ctx);
    const g = ctx.createGain(), f = filter(ctx, g, o.type || 'bandpass', o.f || 1000, o.q == null ? 1 : o.q);
    g.connect(out);
    const a = o.attack || 0.002, d = o.dur || 0.05;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.peak || 0.5, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    if (o.sweep) { f.frequency.setValueAtTime(o.f, t); f.frequency.exponentialRampToValueAtTime(o.sweep, t + a + d); }
    s.connect(f); s.start(t, (o.offset || 0) % 1.5); s.stop(t + a + d + 0.05);
    return t + a + d;
  };
  // 音の高さのある一粒(sine/triangle など)。to があれば高さが to へ動く
  const tone = (ctx, out, t, o) => {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.dur || 0.1));
    if (o.detune) osc.detune.value = o.detune;
    const a = o.attack || 0.003, d = o.dur || 0.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.peak || 0.3, t + a);
    if (o.hold) g.gain.setValueAtTime(o.peak || 0.3, t + a + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + (o.hold || 0) + d);
    osc.connect(g).connect(out); osc.start(t); osc.stop(t + a + (o.hold || 0) + d + 0.05);
    return t + a + (o.hold || 0) + d;
  };
  // 続く音の止め方: master を 0.4 秒で小さくしてから、残りの音を止める
  const looper = (ctx, master, stoppers) => {
    let stopped = false;
    return {
      dur: Infinity,
      stop: (fade = 0.4) => {
        if (stopped) return; stopped = true;
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
        master.gain.linearRampToValueAtTime(0, t + fade);
        setTimeout(() => stoppers.forEach((f) => { try { f(); } catch (e) {} }), (fade + 0.1) * 1000);
      },
    };
  };

  // ---- 音 ----------------------------------------------------------------
  const S = {};

  // ノック(r1126-115 追記13・r1129 社長「ドアだか窓だかを叩く音もしょぼい」)。叩く物ごとに別の音にした。
  //   kind: 'fist'(既定・木の扉を拳で「ドン、ドン！」)/ 'heavy'(玄関・古い戸など重く厚い扉。低く長く、金具がかすかに鳴る)/
  //         'glass'(窓ガラスを指で「コン……コン」。ガラスの高い響きと、窓枠のかすかなびびり)/ 'soft'(壁・天井・板の向こうの小さな「コン」)
  //   どれも 低い胴鳴り(叩いた物の大きさ)+材質の響き(木は 4 つ・ガラスは 3 つの固有の高さ)+当たった音+部屋の残り。
  //   1打ごとに高さ・強さ・響きの混ざり方・間が少しずつ変わる(同じ ctx で鳴らすたびに数が進むので、1打ずつ呼んでも同じ音の繰り返しにならない)。
  //   count 回数 / every 間 / hard いっそう強く / light は前の名前のまま 'soft' と同じ / pound・poundHeavy 荒々しく叩く(r1130)
  const KNOCK = {
    fist: { every: 0.62, room: [1.4, 0.34], out: 1.8, body: [105, 50, 0.12, 0.34, 0.42], modes: [[180, 0.22, 0.16], [310, 0.16, 0.11], [520, 0.1, 0.07], [880, 0.05, 0.05]], hit: [720, 0.12, 0.36], click: [2100, 0.09], rattle: [3300, 0.035] },
    heavy: { every: 0.78, room: [2.1, 0.4], out: 1.7, body: [74, 36, 0.18, 0.5, 0.46], modes: [[132, 0.26, 0.26], [228, 0.18, 0.18], [395, 0.1, 0.11], [650, 0.05, 0.07]], hit: [520, 0.16, 0.4], click: [1500, 0.07], rattle: [2600, 0.05], metal: [1870, 2950] },
    // r1130(社長「ドアを叩くおとももっと荒々しくどん！どん！みたいなかんじがいいね」): 拳で重い木の扉を荒々しく叩く「ドン！……ドン！」。
    //   低く重い打撃+扉板が鳴る低い「ボン」(boom)+枠と金具が震える小さな「カタカタ」(frame 回)+広間の長い残響。叩く間は人らしく不揃い(jitter)
    pound: { every: 0.8, jitter: 0.34, room: [2.3, 0.42], out: 1.7, body: [96, 40, 0.15, 0.4, 0.55], boom: [60, 0.55, 0.24], modes: [[150, 0.24, 0.22], [258, 0.16, 0.15], [436, 0.09, 0.1], [730, 0.04, 0.06]], hit: [560, 0.17, 0.52], click: [1250, 0.06], rattle: [2900, 0.05], frame: 3, metal: [1720, 2640] },
    poundHeavy: { every: 0.95, jitter: 0.3, room: [2.8, 0.46], out: 1.65, body: [78, 33, 0.2, 0.55, 0.6], boom: [48, 0.75, 0.28], modes: [[122, 0.26, 0.3], [212, 0.18, 0.2], [370, 0.1, 0.12], [610, 0.05, 0.07]], hit: [460, 0.2, 0.55], click: [1000, 0.05], rattle: [2400, 0.06], frame: 4, metal: [1520, 2380] },
    soft: { every: 0.36, room: [1.0, 0.3], out: 1.6, body: [150, 95, 0.06, 0.1, 0.4], modes: [[340, 0.16, 0.06], [610, 0.1, 0.04], [1020, 0.05, 0.03]], hit: [1300, 0.04, 0.3], click: [2600, 0.08], rattle: null },
  };
  S.knock = (ctx, out, o = {}) => {
    const kind = o.light ? 'soft' : (o.kind || 'fist');
    if (kind === 'glass') return S.knockGlass(ctx, out, o);
    const K = KNOCK[kind] || KNOCK.fist, n = o.count || 3, t0 = ctx.currentTime + 0.02;
    const c = store(ctx); c.knockN = (c.knockN || 0) + 1; const r = rand(31 + c.knockN * 977);
    const room = withReverb(ctx, gainNode(ctx, out, K.out), K.room[0], K.room[1]), every = o.every || K.every;
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = (o.hard ? 1 : 0.85) * (0.86 + r() * 0.14) * (i === n - 1 ? 1 : 0.94);
      const k = 0.95 + r() * 0.1; // 叩く所が少しずつずれて、高さが変わる
      const [f0, f1, gl, du, pk] = K.body;
      tone(ctx, room, t, { f: f0 * k, to: f1 * k, glide: gl, dur: du, peak: pk * v });
      K.modes.forEach(([f, p, d], j) => tone(ctx, room, t + 0.001 * j, { f: f * k * (0.98 + r() * 0.04), dur: d, peak: p * v * (0.7 + r() * 0.6), type: j ? 'sine' : 'triangle' }));
      noiseHit(ctx, room, t, { pink: true, type: 'lowpass', f: K.hit[0] * (0.85 + r() * 0.3), dur: K.hit[1], peak: K.hit[2] * v, offset: r() * 1.4 });
      noiseHit(ctx, room, t + 0.003, { f: K.click[0] * k, q: 3, dur: 0.022, peak: K.click[1] * v, offset: r() * 1.4 });
      if (K.rattle) noiseHit(ctx, room, t + 0.04 + r() * 0.02, { f: K.rattle[0], q: 7, dur: 0.06 + r() * 0.04, peak: K.rattle[1] * v, offset: r() * 1.4 });
      if (K.metal) K.metal.forEach((f) => tone(ctx, room, t + 0.03 + r() * 0.03, { f: f * (0.99 + r() * 0.02), dur: 0.22, peak: 0.018 * v, type: 'sine' }));
      if (K.boom) tone(ctx, room, t + 0.004, { f: K.boom[0] * k, to: K.boom[0] * k * 0.8, glide: K.boom[1], attack: 0.01, dur: K.boom[1], peak: K.boom[2] * v });
      if (K.frame) for (let q = 0; q < K.frame; q++) noiseHit(ctx, room, t + 0.03 + q * (0.022 + r() * 0.018), { f: 2200 + r() * 1600, q: 8, dur: 0.02 + r() * 0.02, peak: 0.05 * v * (1 - q / (K.frame + 1)), offset: r() * 1.4 });
      t += every + (r() - 0.5) * every * (K.jitter || 0.12);
    }
    return { dur: t - t0 + K.room[0] };
  };
  // 拳で重い木の扉を荒々しく叩く「ドン！……ドン！」(r1130)。heavy:true で玄関などいっそう重い扉。count 回数 / hard いっそう強く
  S.knockPound = (ctx, out, o = {}) => S.knock(ctx, out, { count: 2, ...o, kind: o.heavy ? 'poundHeavy' : 'pound' });
  // 窓ガラスを指で叩く「コン……コン」(r1129)。指の先のやわらかい当たり+ガラスの3つの高い響き(すぐ消える)+窓枠のびびり+冷えた部屋の残り
  S.knockGlass = (ctx, out, o = {}) => {
    const n = o.count || 2, every = o.every || 0.55, t0 = ctx.currentTime + 0.02;
    const c = store(ctx); c.knockN = (c.knockN || 0) + 1; const r = rand(53 + c.knockN * 613);
    const room = withReverb(ctx, gainNode(ctx, out, 1.4), 1.2, 0.3);
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = (o.hard ? 1 : 0.8) * (0.85 + r() * 0.15), k = 0.97 + r() * 0.06;
      tone(ctx, room, t, { f: 260 * k, to: 190 * k, glide: 0.03, dur: 0.05, peak: 0.22 * v });
      [[1870, 0.2, 0.16], [3140, 0.13, 0.1], [4710, 0.07, 0.06]].forEach(([f, p, d]) => tone(ctx, room, t, { f: f * k, dur: d * (0.8 + r() * 0.4), peak: p * v }));
      noiseHit(ctx, room, t, { f: 5200, q: 2, dur: 0.012, peak: 0.12 * v, offset: r() * 1.4 });
      noiseHit(ctx, room, t + 0.02, { f: 2400 * k, q: 9, dur: 0.05 + r() * 0.03, peak: 0.03 * v, offset: r() * 1.4 });
      t += every + (r() - 0.5) * every * 0.2;
    }
    return { dur: t - t0 + 1.2 };
  };

  // 重い物がぶつかる・殴る「ゴッ」(r1126-115 追記13)。低い胴鳴りとこもった衝撃と、部屋の残り。hard 硬い物(骨に響く芯を足す)
  S.thudHeavy = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02, room = withReverb(ctx, gainNode(ctx, out, 1.8), 1.5, 0.3);
    tone(ctx, room, t, { f: 88, to: 40, glide: 0.16, dur: 0.45, peak: 0.45 });
    tone(ctx, room, t, { f: 165, to: 90, glide: 0.07, dur: 0.2, peak: 0.26, type: 'triangle' });
    noiseHit(ctx, room, t, { pink: true, type: 'lowpass', f: 520, dur: 0.2, peak: 0.42, offset: 0.61 });
    if (o.hard) noiseHit(ctx, room, t + 0.002, { f: 1300, q: 2, dur: 0.035, peak: 0.16, offset: 0.27 });
    return { dur: 1.6 };
  };

  // 重く閉まる扉「バタン……ガチャ」(r1126-115 追記13)。扉の板がぶつかる低い音のあとに、留め金が落ちる金具の音
  S.slamHeavy = (ctx, out) => {
    const t = ctx.currentTime + 0.02, room = withReverb(ctx, gainNode(ctx, out, 1.7), 1.6, 0.34);
    tone(ctx, room, t, { f: 95, to: 45, glide: 0.14, dur: 0.42, peak: 0.44 });
    tone(ctx, room, t, { f: 230, to: 130, glide: 0.05, dur: 0.16, peak: 0.24, type: 'triangle' });
    noiseHit(ctx, room, t, { pink: true, type: 'lowpass', f: 900, dur: 0.16, peak: 0.4, offset: 0.33 });
    noiseHit(ctx, room, t + 0.03, { f: 2600, q: 5, dur: 0.1, peak: 0.05, offset: 0.71 });
    tone(ctx, room, t + 0.14, { f: 1650, dur: 0.05, peak: 0.07, type: 'triangle' });
    noiseHit(ctx, room, t + 0.14, { f: 4200, q: 8, dur: 0.03, peak: 0.08, offset: 0.12 });
    return { dur: 1.8 };
  };

  // 木の床の足音(ゆっくり歩く)。count 歩 / every 間隔 / creak ときどき床がきしむ
  S.stepWood = (ctx, out, o = {}) => {
    const n = o.count || 4, every = o.every || 0.55, t0 = ctx.currentTime + 0.02, r = rand(52);
    const bus = withReverb(ctx, out, 0.9, 0.2);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every + r() * 0.04, v = i % 2 ? 0.8 : 1;
      tone(ctx, bus, t, { f: 110, to: 70, glide: 0.05, dur: 0.08, peak: 0.5 * v });
      noiseHit(ctx, bus, t + 0.005, { f: 650, q: 0.9, dur: 0.05, peak: 0.25 * v, offset: i * 0.21 });
      noiseHit(ctx, bus, t + 0.06, { f: 1800, q: 1.5, dur: 0.03, peak: 0.08 * v, offset: i * 0.37 });
      if (o.creak !== false && i === 1) creak(ctx, bus, t + 0.04, { len: 0.28, from: 38, to: 24, peak: 0.08, body: 900 });
    }
    return { dur: n * every + 0.6 };
  };

  // 雪を踏む「ギュッ、ギュッ」。count 歩 / every 間隔
  S.stepSnow = (ctx, out, o = {}) => {
    const n = o.count || 4, every = o.every || 0.6, t0 = ctx.currentTime + 0.02, r = rand(77);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every + r() * 0.05;
      // 小さな粒がつぶれる音をたくさん(押しつぶす 0.15 秒)
      for (let k = 0; k < 26; k++) {
        const tk = t + Math.pow(r(), 0.8) * 0.16;
        noiseHit(ctx, out, tk, { f: 1500 + r() * 3500, q: 3 + r() * 4, dur: 0.008 + r() * 0.012, peak: 0.35 + r() * 0.45, offset: r() });
      }
      noiseHit(ctx, out, t, { f: 300, q: 0.7, dur: 0.12, peak: 0.8, pink: true, attack: 0.02 });
    }
    return { dur: n * every + 0.3 };
  };

  // 心臓の音「ドクン、ドクン」。bpm 速さ / beats 回数(0 で止めるまで続く)
  //   r1130(社長「死ぬまでの描写があっさり」): 胸の奥の低い押し(48Hz)と、胸の皮ごしのこもった当たりを足して重く。
  //   race 速く強く打つ(襲われる・逃げる)/ fade 1打ごとに間が広がり、弱く、こもっていく(意識が遠のく・死に近づく)
  S.heartbeat = (ctx, out, o = {}) => {
    const race = !!o.race, fade = !!o.fade;
    const bpm = o.bpm || (race ? 118 : fade ? 64 : 66), gap0 = 60 / bpm, master = gainNode(ctx, out, 1);
    const lp = filter(ctx, master, 'lowpass', race ? 340 : 280, 0.7);
    const beat = (t, v, k, gap) => {
      const dub = Math.min(0.29, gap * 0.36), soft = fade ? Math.pow(0.82, k) : 1;
      tone(ctx, lp, t, { f: 48, to: 33, glide: 0.17, dur: 0.22, peak: 0.5 * v, attack: 0.012 });
      tone(ctx, lp, t, { f: 64, to: 40, glide: 0.1, dur: 0.15, peak: 0.62 * v, attack: 0.008 });
      noiseHit(ctx, lp, t, { pink: true, type: 'lowpass', f: 190, dur: 0.09, peak: 0.42 * v, offset: 0.13 + (k % 9) * 0.07 });
      tone(ctx, lp, t + dub, { f: 72, to: 46, glide: 0.08, dur: 0.11, peak: 0.44 * v * soft, attack: 0.006 });
      noiseHit(ctx, lp, t + dub, { pink: true, type: 'lowpass', f: 210, dur: 0.06, peak: 0.26 * v * soft, offset: 0.41 + (k % 7) * 0.05 });
    };
    if (o.beats !== 0) {
      const n = o.beats || 6;
      let t = ctx.currentTime + 0.02, gap = gap0;
      for (let i = 0; i < n; i++) {
        const v = fade ? Math.pow(0.8, i) : race ? Math.min(1.15, 0.9 + i * 0.04) : 1;
        if (fade) lp.frequency.setValueAtTime(Math.max(120, 280 * Math.pow(0.88, i)), t);
        beat(t, v, i, gap);
        t += gap; if (fade) gap *= 1.22;
      }
      return { dur: t - ctx.currentTime + 0.4 };
    }
    let next = ctx.currentTime + 0.05, k = 0;
    const timer = setInterval(() => { while (next < ctx.currentTime + 0.3) { beat(next, 1, k++, gap0); next += gap0; } }, 100);
    return looper(ctx, master, [() => clearInterval(timer)]);
  };
  S.heartbeatRace = (ctx, out, o = {}) => S.heartbeat(ctx, out, { beats: 8, ...o, race: true });
  S.heartbeatFade = (ctx, out, o = {}) => S.heartbeat(ctx, out, { beats: 6, ...o, fade: true });

  // 息づかい(吸って吐く)。count 回 / fast 早い息(おびえ)
  S.breath = (ctx, out, o = {}) => {
    const n = o.count || 2, inS = o.fast ? 0.35 : 0.9, exS = o.fast ? 0.45 : 1.3, t0 = ctx.currentTime + 0.02;
    let t = t0;
    for (let i = 0; i < n; i++) {
      noiseHit(ctx, out, t, { pink: true, f: 1100, sweep: 1600, q: 0.9, attack: inS * 0.7, dur: inS * 0.4, peak: 1.4 });
      t += inS + 0.08;
      noiseHit(ctx, out, t, { pink: true, f: 800, sweep: 450, q: 0.8, attack: exS * 0.25, dur: exS * 0.8, peak: 1.6 });
      t += exS + (o.fast ? 0.05 : 0.35);
    }
    return { dur: t - t0 };
  };

  // 低いうなり(暗い場面の下敷き)。sec 長さ(0 で止めるまで続く)/ f 高さ(既定 55Hz)
  S.drone = (ctx, out, o = {}) => {
    const f0 = o.f || 55, t = ctx.currentTime + 0.02, master = gainNode(ctx, out, 0);
    const lp = filter(ctx, master, 'lowpass', 320, 2);
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.13; lfoG.gain.value = 140;
    lfo.connect(lfoG).connect(lp.frequency); lfo.start(t);
    const oscs = [[f0, 0], [f0, 9], [f0 * 1.5, -6], [f0 * 0.5, 0]].map(([f, d], i) => {
      const x = ctx.createOscillator(), g = ctx.createGain(); x.type = i === 3 ? 'sine' : 'sawtooth';
      x.frequency.value = f; x.detune.value = d; g.gain.value = i === 3 ? 0.35 : 0.12; x.connect(g).connect(lp); x.start(t); return x;
    });
    const stopAll = [() => { oscs.forEach((x) => x.stop()); lfo.stop(); }];
    master.gain.setValueAtTime(0, t); master.gain.linearRampToValueAtTime(0.7, t + 2.0);
    if (o.sec !== 0) {
      const sec = o.sec || 8;
      master.gain.setValueAtTime(0.7, t + sec - 2.5); master.gain.linearRampToValueAtTime(0, t + sec);
      oscs.forEach((x) => x.stop(t + sec + 0.1)); lfo.stop(t + sec + 0.1);
      return { dur: sec };
    }
    return looper(ctx, master, stopAll);
  };

  // 振り子時計「チク・タク」(柱時計)。止めるまで続く。every 1打の間隔(既定 0.5 秒 = 1秒でチク・タク)/ beats 回数を決めると止まる
  S.pendulum = (ctx, out, o = {}) => {
    const every = o.every || 0.5, master = gainNode(ctx, out, 1), bus = withReverb(ctx, master, 1.2, 0.35);
    let i = 0;
    const tick = (t, hi) => {
      noiseHit(ctx, bus, t, { f: hi ? 3400 : 2700, q: 6, dur: 0.018, peak: 1.2 });
      tone(ctx, bus, t, { f: hi ? 1250 : 940, dur: 0.05, peak: 0.25, type: 'triangle' });
      tone(ctx, bus, t, { f: hi ? 210 : 180, dur: 0.06, peak: 0.25 });
    };
    if (o.beats) {
      const t0 = ctx.currentTime + 0.02;
      for (let k = 0; k < o.beats; k++) tick(t0 + k * every, k % 2 === 0);
      return { dur: o.beats * every + 1.2 };
    }
    let next = ctx.currentTime + 0.05;
    const timer = setInterval(() => { while (next < ctx.currentTime + 0.3) { tick(next, (i++) % 2 === 0); next += every; } }, 100);
    return looper(ctx, master, [() => clearInterval(timer)]);
  };

  // 風「ヒュウゥ……」(すきま風から吹雪まで)。strong 強い風 / sec 長さ(0 で止めるまで続く)
  S.wind = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02, master = gainNode(ctx, out, 0), r = rand(5);
    const mk = (f, q, v) => {
      const s = ctx.createBufferSource(); s.buffer = pinkBuf(ctx); s.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const g = ctx.createGain(); g.gain.value = v; s.connect(bp).connect(g).connect(master); s.start(t, r() * 3);
      return { s, bp, g, f };
    };
    const layers = [mk(o.strong ? 500 : 380, 0.8, 0.9), mk(o.strong ? 1300 : 900, 6, 0.35), mk(2200, 10, o.strong ? 0.18 : 0.08)];
    // 強さと高さを 0.4 秒ごとにゆっくり揺らす(ふきつけ・ゆるむ)
    let wob = t;
    const sched = () => {
      while (wob < ctx.currentTime + 1.2) {
        const k = 0.35 + r() * 0.65;
        layers.forEach((L, j) => {
          L.bp.frequency.linearRampToValueAtTime(L.f * (0.7 + k * 0.7 + j * 0.05 * r()), wob + 0.8);
          L.g.gain.linearRampToValueAtTime((j === 0 ? 0.9 : j === 1 ? 0.35 : 0.12) * k, wob + 0.8);
        });
        wob += 0.8;
      }
    };
    sched();
    const timer = setInterval(sched, 300);
    const level = o.strong ? 2.6 : 1.8;
    master.gain.setValueAtTime(0, t); master.gain.linearRampToValueAtTime(level, t + 1.5);
    const stops = [() => clearInterval(timer), () => layers.forEach((L) => L.s.stop())];
    if (o.sec !== 0) {
      const sec = o.sec || 6;
      master.gain.setValueAtTime(level, t + sec - 1.5); master.gain.linearRampToValueAtTime(0, t + sec);
      setTimeout(() => stops.forEach((f) => f()), (sec + 0.2) * 1000);
      return { dur: sec };
    }
    return looper(ctx, master, stops);
  };

  // 鍵束「チャリ」。shake 振る回数
  S.keys = (ctx, out, o = {}) => {
    const t0 = ctx.currentTime + 0.02, r = rand(404), n = (o.shake || 1) * 7;
    const bus = withReverb(ctx, out, 0.5, 0.2);
    for (let i = 0; i < n; i++) {
      const t = t0 + Math.floor(i / 7) * 0.35 + r() * 0.3, f = 2300 + r() * 1800;
      [1, 1.62, 2.41].forEach((m, j) => tone(ctx, bus, t, { f: f * m, dur: 0.08 + r() * 0.12, peak: (0.07 + r() * 0.05) / (j + 1) }));
      noiseHit(ctx, bus, t, { type: 'highpass', f: 5000, dur: 0.01, peak: 0.12, offset: r() });
    }
    return { dur: (o.shake || 1) * 0.35 + 0.6 };
  };

  // 鍵を回す「カチャ……ガチャン」(鍵を開ける・閉める)
  S.lockTurn = (ctx, out) => {
    const t = ctx.currentTime + 0.02, bus = withReverb(ctx, out, 0.5, 0.2);
    const click = (tt, f, v) => {
      noiseHit(ctx, bus, tt, { type: 'highpass', f: 2500, dur: 0.006, peak: 0.5 * v });
      tone(ctx, bus, tt, { f, dur: 0.05, peak: 0.12 * v, type: 'triangle' });
    };
    click(t, 2100, 0.6); click(t + 0.09, 1900, 0.5);
    noiseHit(ctx, bus, t + 0.1, { f: 3000, q: 2, dur: 0.18, peak: 0.08, attack: 0.05 }); // こすれ
    click(t + 0.34, 1300, 1);
    tone(ctx, bus, t + 0.34, { f: 160, to: 110, dur: 0.1, peak: 0.4 });
    return { dur: 1.0 };
  };

  // タイプライター「カタカタ……チーン」。chars 打つ文字数 / bell 最後に「チーン」と行を戻す
  S.typewriter = (ctx, out, o = {}) => {
    const n = o.chars || 14, t0 = ctx.currentTime + 0.02, r = rand(88), bus = withReverb(ctx, out, 0.4, 0.15);
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = 0.7 + r() * 0.3;
      noiseHit(ctx, bus, t, { type: 'highpass', f: 1800, dur: 0.012, peak: 0.45 * v, offset: r() });
      tone(ctx, bus, t, { f: 380 + r() * 60, to: 250, dur: 0.035, peak: 0.25 * v, type: 'square' });
      tone(ctx, bus, t + 0.012, { f: 140, dur: 0.04, peak: 0.25 * v });
      t += 0.075 + r() * 0.09 + (r() < 0.15 ? 0.15 : 0);
    }
    if (o.bell !== false) {
      t += 0.12;
      tone(ctx, bus, t, { f: 2093, dur: 1.2, peak: 0.22 }); tone(ctx, bus, t, { f: 5274, dur: 0.5, peak: 0.05 });
      noiseHit(ctx, bus, t + 0.25, { f: 900, sweep: 2600, q: 2, attack: 0.03, dur: 0.38, peak: 0.12 }); // 行を戻す「ザッ」
      t += 0.8;
    }
    return { dur: t - t0 + 0.4 };
  };

  // 判子を押す「ポン」(紙に朱肉で)
  S.stamp = (ctx, out) => {
    const t = ctx.currentTime + 0.02, bus = withReverb(ctx, out, 0.5, 0.15);
    tone(ctx, bus, t, { f: 120, to: 60, glide: 0.08, dur: 0.12, peak: 0.8 });
    noiseHit(ctx, bus, t, { f: 1100, q: 0.8, dur: 0.05, peak: 0.4 });
    noiseHit(ctx, bus, t + 0.22, { f: 2400, q: 2, dur: 0.02, peak: 0.08 }); // 離すときの小さな「ペタ」
    return { dur: 0.8 };
  };

  // ページをめくる「サッ」(台詞送りの音・手帳・手紙)。
  //   r1130(社長「いびき音みたいのがところどころにはいってる」): 前は紙のばらつきを出すのに大きさを 35ms おきに9回上げ下げしていて、
  //   1秒に約28回の規則的な震え(いびき・のどが震える音と同じ形)になっていた。台詞を送るたびに鳴るので、どの場面でも「ところどころ」聞こえた。
  //   規則的な上げ下げはやめ、高い帯の雑音が一息にふくらんで消える「サッ」と、間がばらばらの細かいカサつき、置く「パサ」にした
  S.pageTurn = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02, r = rand(o.seed || 9);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx);
    const hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 1800; bp.type = 'bandpass'; bp.Q.value = 0.7;
    s.connect(hp).connect(bp).connect(g).connect(out);
    bp.frequency.setValueAtTime(2800, t); bp.frequency.exponentialRampToValueAtTime(6200, t + 0.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.85, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    s.start(t, r()); s.stop(t + 0.26);
    for (let k = 0; k < 3; k++) noiseHit(ctx, out, t + 0.02 + r() * 0.15, { f: 4200 + r() * 2600, q: 2.5, dur: 0.005 + r() * 0.006, peak: 0.2 + r() * 0.15, offset: r() });
    noiseHit(ctx, out, t + 0.21, { f: 1700, q: 0.8, dur: 0.04, peak: 0.2, pink: true }); // 置く「パサ」
    return { dur: 0.35 };
  };

  // 決定「ピコン」(やわらかく明るい2音)
  S.decide = (ctx, out) => {
    const t = ctx.currentTime + 0.02, bus = withReverb(ctx, out, 0.8, 0.2);
    tone(ctx, bus, t, { f: 988, dur: 0.12, peak: 0.25, type: 'triangle' });
    tone(ctx, bus, t + 0.07, { f: 1480, dur: 0.25, peak: 0.25, type: 'triangle' });
    tone(ctx, bus, t + 0.07, { f: 2960, dur: 0.15, peak: 0.04 });
    return { dur: 0.8 };
  };

  // 取り消し「ポゥ」(下がる2音・小さめ)
  S.cancel = (ctx, out) => {
    const t = ctx.currentTime + 0.02, lp = filter(ctx, out, 'lowpass', 2200, 0.7);
    tone(ctx, lp, t, { f: 740, dur: 0.09, peak: 0.22, type: 'triangle' });
    tone(ctx, lp, t + 0.08, { f: 494, to: 440, dur: 0.18, peak: 0.2, type: 'triangle' });
    return { dur: 0.4 };
  };

  // 解放「キラララン」(新しい物が使えるようになった・ひらく)
  S.unlock = (ctx, out) => {
    const t = ctx.currentTime + 0.02, bus = withReverb(ctx, out, 2.2, 0.4);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone(ctx, bus, t + i * 0.07, { f, dur: 0.6, peak: 0.16, type: 'triangle' });
      tone(ctx, bus, t + i * 0.07, { f: f * 2, dur: 0.3, peak: 0.04 });
    });
    tone(ctx, bus, t + 0.38, { f: 2093, dur: 1.3, peak: 0.12 });
    noiseHit(ctx, bus, t + 0.3, { type: 'highpass', f: 7000, attack: 0.1, dur: 0.6, peak: 0.06 }); // きらめき
    return { dur: 2.6 };
  };

  // 恋の場面のやわらかな音(ふわっと広がるベルの和音)
  S.loveSoft = (ctx, out) => {
    const t = ctx.currentTime + 0.02, bus = withReverb(ctx, out, 3, 0.55);
    [349.23, 440, 523.25, 659.25, 880].forEach((f, i) => {
      const tt = t + i * 0.12;
      tone(ctx, bus, tt, { f, dur: 1.8, peak: 0.13, attack: 0.02 });
      tone(ctx, bus, tt, { f: f * 3, dur: 0.6, peak: 0.02 });
    });
    return { dur: 4.2 };
  };

  // 鐘(合成版)「ゴォーン」。f 高さ(既定 98Hz。低いほど不吉)
  S.bellToll = (ctx, out, o = {}) => {
    const f0 = o.f || 98, t = ctx.currentTime + 0.02, master = gainNode(ctx, out, 1), bus = withReverb(ctx, master, 4, 0.45);
    const lp = filter(ctx, bus, 'lowpass', 3000, 0.7);
    // 鐘の倍音(ハム音・基音・短三度・五度・オクターブ…)。高い音ほど早く消える
    [[0.5, 0.35, 7], [1, 0.3, 5], [1.19, 0.18, 3.5], [1.5, 0.12, 3], [2, 0.12, 2.6], [2.52, 0.06, 1.8], [3.01, 0.05, 1.4], [4.1, 0.03, 1]]
      .forEach(([m, v, d]) => tone(ctx, lp, t, { f: f0 * m, dur: d, peak: v, attack: 0.004, detune: (m * 7) % 5 - 2 }));
    noiseHit(ctx, lp, t, { f: 1800, q: 1, dur: 0.05, peak: 0.25 }); // 撞木が当たる
    const h = looper(ctx, master, []); h.dur = 7.5; return h; // r1130: 止める口(場面が変わったら静かに抜く)
  };

  // 扉のきしみ「ギィィ……」(こすれて引っかかる音を、木の箱の響きに通す)。len 長さ / high 高めのきしみ
  const creak = (ctx, out, t, o) => {
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    const f = o.from, to = o.to, len = o.len, r = rand(17);
    osc.frequency.setValueAtTime(f, t);
    // 引っかかり: 速さが細かくゆらぐ
    for (let k = 1; k <= 12; k++) osc.frequency.linearRampToValueAtTime((f + (to - f) * (k / 12)) * (0.85 + r() * 0.3), t + len * k / 12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.peak, t + 0.05);
    g.gain.setValueAtTime(o.peak, t + len * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const b1 = filter(ctx, out, 'bandpass', o.body || 700, 7), b2 = filter(ctx, out, 'bandpass', (o.body || 700) * 2.3, 9);
    osc.connect(g); g.connect(b1); g.connect(b2); osc.start(t); osc.stop(t + len + 0.05);
  };
  S.doorCreak = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02, len = o.len || 1.6, bus = withReverb(ctx, out, 1.4, 0.3);
    creak(ctx, bus, t, { len, from: o.high ? 70 : 45, to: o.high ? 120 : 75, peak: 0.55, body: o.high ? 1100 : 650 });
    creak(ctx, bus, t + len * 0.35, { len: len * 0.5, from: 90, to: 60, peak: 0.25, body: 1500 });
    return { dur: len + 1.4 };
  };

  // 重い振り子の柱時計「コッ……コッ……」(r1126-115 追記13・r1129 社長「とけいの音も全然怖い感じの音じゃないね」)。
  //   静かな広間に響く、乾いた重い一打: 低い木の箱の胴鳴り+脱進機(歯止め)の小さく硬い芯+こもった木の音+暗く長い広間の残り。
  //   箱の響きは鐘(clockChime)と同じ 131Hz の家族(同じ柱時計の部品に聞こえる)。tock:true で低い方。count 打 / every 間隔(既定 1 秒)
  //   at … 打ち始めの時刻(ctx の時計の秒)。録音の振り子の下に重ねるとき、録音と同じ瞬間に打つ(r1130 社長「時計音が二重に聞こえる」: ずれて2打に割れていた)
  S.clockHeavy = (ctx, out, o = {}) => {
    const n = o.count || 1, every = o.every || 1.0, t0 = Number.isFinite(o.at) && o.at > ctx.currentTime ? o.at : ctx.currentTime + 0.02;
    const room = withReverb(ctx, gainNode(ctx, out, 1.25), 2.4, 0.3);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every, low = (o.tock ? 1 : 0) ^ (i % 2);
      const k = low ? 0.88 : 1;
      tone(ctx, room, t, { f: 150 * k, to: 104 * k, glide: 0.05, dur: 0.2, peak: 0.42 });
      tone(ctx, room, t, { f: 70 * k, to: 48 * k, glide: 0.08, dur: 0.3, peak: 0.34 });
      noiseHit(ctx, room, t, { f: 1600 * k, q: 3, dur: 0.014, peak: 0.16, offset: 0.17 * i });
      noiseHit(ctx, room, t + 0.003, { pink: true, type: 'lowpass', f: 450 * k, dur: 0.07, peak: 0.34, offset: 0.41 * i });
      tone(ctx, room, t + 0.006, { f: 131 * k, dur: 0.55, peak: 0.05 });
      tone(ctx, room, t + 0.006, { f: 262.4 * k, dur: 0.35, peak: 0.03 });
    }
    return { dur: n * every + 2.4 };
  };

  // 柱時計の鐘「ゴォーン……」。r1129 社長「とけいの音も全然怖い感じの音じゃないね」で、予告編(build9.sh の 196Hz の鐘)より低く・長く・不気味にした:
  //   131Hz を土台に、半分の高さのうなり(65.5Hz)、すぐ隣の高さ(131.4Hz・263.1Hz)を重ねてゆっくりした「わんわん」といううねり、
  //   短調の響き(1.19 倍)、少しずれた高い倍音。低い物ほどゆっくり消える(6 秒)。打った瞬間の鈍い「ゴッ」と、暗く長い広間の残響。
  //   style:'trailer' で予告編と同じ音(196・392.5・588・1034Hz・exp(-1.4t)・3.2 秒)。count 打 / every 間隔(既定 1.6 秒・ゆっくり)
  const CHIME_DARK = [[65.5, 0.45, 0.5], [131, 1, 0.85], [131.4, 0.55, 0.85], [155.8, 0.28, 1.15], [262, 0.45, 1.3], [263.1, 0.3, 1.3], [392.4, 0.26, 1.8], [707, 0.14, 2.6], [1131, 0.06, 3.4]];
  const CHIME_TRAILER = [[196, 1, 1.4], [392.5, 0.6, 1.4], [588, 0.35, 1.4], [1034, 0.2, 1.4]];
  S.clockChime = (ctx, out, o = {}) => {
    const trailer = o.style === 'trailer';
    //   r1130(社長「柱時計が1回なるとかなのになり続けてる」): 前は低い倍音の減り方が遅く(時定数 2 秒)、1打が 6 秒+残響 2.8 秒ずっと鳴っていた。
    //   減り方の時定数を 0.75 秒までにして、1打は約 4 秒で消える。止める口(h.stop)も付けた(場面が変わったら残響ごと静かに抜く)
    const n = o.count || 1, every = o.every || (trailer ? 0.7 : 1.6), t0 = ctx.currentTime + 0.02, len = trailer ? 3.2 : 4;
    const master = gainNode(ctx, out, 1);
    const g = gainNode(ctx, master, trailer ? 0.34 : 0.3); // 打が重なっても -1dBFS を超えない大きさ
    const bus = trailer ? g : withReverb(ctx, g, 2, 0.34);
    const stops = [];
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every;
      (trailer ? CHIME_TRAILER : CHIME_DARK).forEach(([f, a, d]) => {
        const osc = ctx.createOscillator(), e = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = f;
        e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(a, t + 0.004);
        e.gain.setTargetAtTime(0.0001, t + 0.004, Math.min(1 / d, 0.75));
        osc.connect(e).connect(bus); osc.start(t); osc.stop(t + len + 0.05); stops.push(() => osc.stop());
      });
      if (!trailer) {
        tone(ctx, bus, t, { f: 92, to: 52, glide: 0.1, dur: 0.25, peak: 0.6 });
        noiseHit(ctx, bus, t, { pink: true, type: 'lowpass', f: 320, dur: 0.08, peak: 0.5, offset: 0.37 * i });
      }
    }
    const h = looper(ctx, master, stops);
    h.dur = (n - 1) * every + len + (trailer ? 0 : 2);
    return h;
  };

  // 柱時計のねじを巻く「ジリ……ジリ……」(r1129)。歯止めが1歯ずつ落ちる硬い音と、ばねが締まる低い唸り。count 歯 / every 間(既定 0.13 秒)
  S.clockWind = (ctx, out, o = {}) => {
    const n = o.count || 7, every = o.every || 0.13, t0 = Number.isFinite(o.at) && o.at > ctx.currentTime ? o.at : ctx.currentTime + 0.02, r = rand(71);
    const room = withReverb(ctx, gainNode(ctx, out, 3.2), 1.4, 0.26);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every + (r() - 0.5) * 0.02, v = 0.8 + r() * 0.2;
      noiseHit(ctx, room, t, { f: 2300 + r() * 500, q: 5, dur: 0.012, peak: 0.22 * v, offset: r() * 1.4 });
      tone(ctx, room, t, { f: 360 - i * 6, to: 290 - i * 6, glide: 0.02, dur: 0.035, peak: 0.12 * v, type: 'triangle' });
      noiseHit(ctx, room, t + 0.004, { pink: true, type: 'lowpass', f: 500, dur: 0.03, peak: 0.16 * v, offset: r() * 1.4 });
    }
    tone(ctx, room, t0, { f: 62, to: 70, glide: n * every, hold: n * every, dur: 0.3, peak: 0.08 });
    return { dur: n * every + 1.4 };
  };

  // ---- 襲われる・死に近づく場面の音(r1130 社長「死ぬまでの描写があっさり。襲われるところ・襲われ方の衝撃演出や音がほしい」) ----
  //   台本の〔音:襲撃〕〔音:もみ合い〕〔音:耳鳴り〕〔音:遠のく〕〔音:最後の息〕(予約の名前 Q.*)がこの名前で鳴る。
  //   全年齢の縛りは外した(r1130 追記1): 殴られた体の湿ったつぶれ・喉の奥のごろつきも入れた。ただ残酷なだけの音は重ねない
  //   一覧と前後の数字: docs/progress/event-xmas-2026/assault-se/README.md

  // 襲う・殴る瞬間の重い一打「ガッ……ゴッ」。振りかぶる風切り → 骨に響く硬い芯 → 体の重い胴鳴り → 肉のつぶれる湿った音 → 頭の奥のこもった残り
  //   count 打つ回数(3まで・2打目からいっそう重く)/ swing:false 風切りなし / wet:false 湿った音なし
  S.assault = (ctx, out, o = {}) => {
    const c = store(ctx); c.assaultN = (c.assaultN || 0) + 1;
    const n = Math.max(1, Math.min(3, o.count || 1)), r = rand(313 + c.assaultN * 17);
    const t0 = ctx.currentTime + 0.02 + (o.swing === false ? 0 : 0.17);
    const room = withReverb(ctx, gainNode(ctx, out, 1.1), 1.3, 0.26);
    if (o.swing !== false) noiseHit(ctx, room, t0 - 0.17, { f: 600, sweep: 2400, q: 1.1, attack: 0.13, dur: 0.03, peak: 0.13, offset: r() });
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = Math.min(1.2, 1 + i * 0.1);
      noiseHit(ctx, room, t, { f: 1700 + r() * 500, q: 1.6, dur: 0.028, peak: 0.4 * v, offset: r() });
      tone(ctx, room, t, { f: 430 + r() * 40, to: 170, glide: 0.04, dur: 0.06, peak: 0.22 * v, type: 'triangle' });
      tone(ctx, room, t, { f: 94 - i * 4, to: 34, glide: 0.18, dur: 0.5, peak: 0.6 * v });
      noiseHit(ctx, room, t, { pink: true, type: 'lowpass', f: 430, dur: 0.22, peak: 0.55 * v, offset: r() });
      if (o.wet !== false) noiseHit(ctx, room, t + 0.012, { f: 950, sweep: 240, q: 4, attack: 0.004, dur: 0.12, peak: 0.17 * v, offset: r() });
      if (i < n - 1) t += 0.58 + r() * 0.12;
    }
    tone(ctx, room, t + 0.06, { f: 56, to: 47, glide: 1, attack: 0.06, dur: 1.1, peak: 0.12 });
    return { dur: t - ctx.currentTime + 1.6 };
  };

  // つかみ合う・振りほどこうとする「ザッ、ドン、ハッ……」。服のこすれ・靴が床をこする・体が壁や床にぶつかる・食いしばった息
  //   sec 長さ(既定 2.4 秒)
  S.struggle = (ctx, out, o = {}) => {
    const sec = Math.max(1, Math.min(5, o.sec || 2.4)), t0 = ctx.currentTime + 0.02, r = rand(919);
    const bus = withReverb(ctx, gainNode(ctx, out, 1.5), 0.9, 0.22);
    for (let t = t0; t < t0 + sec; t += 0.08 + r() * 0.2) {
      noiseHit(ctx, bus, t, { f: 1500 + r() * 2400, q: 0.8 + r(), attack: 0.015 + r() * 0.05, dur: 0.05 + r() * 0.12, peak: 0.16 + r() * 0.2, offset: r() });
    }
    for (let k = 0; k < Math.round(sec * 2); k++) {
      noiseHit(ctx, bus, t0 + r() * sec, { f: 650 + r() * 600, sweep: 330, q: 2.2, attack: 0.03, dur: 0.13, peak: 0.2, offset: r() });
    }
    [0.15, 0.47, 0.76].forEach((p, k) => {
      const t = t0 + p * sec + r() * 0.08;
      tone(ctx, bus, t, { f: 118 - k * 10, to: 52, glide: 0.1, dur: 0.2, peak: 0.42 });
      noiseHit(ctx, bus, t, { pink: true, type: 'lowpass', f: 620, dur: 0.11, peak: 0.36, offset: r() });
    });
    for (let k = 0; k < Math.round(sec * 1.7); k++) {
      noiseHit(ctx, bus, t0 + 0.18 + k * 0.58 + r() * 0.12, { pink: true, f: 1250, q: 1.2, attack: 0.01, dur: 0.12, peak: 0.55, offset: r() });
    }
    return { dur: sec + 0.6 };
  };

  // 衝撃のあとの高い耳鳴り「キーーン」。小さく、ゆっくり入って長く残り、消える。下に、耳が詰まったような低いこもり
  //   sec 長さ(既定 3.2 秒)
  S.ringing = (ctx, out, o = {}) => {
    const sec = Math.max(1, Math.min(8, o.sec || 3.2)), t = ctx.currentTime + 0.02;
    tone(ctx, out, t, { f: 6050, attack: 0.35, hold: sec - 0.35, dur: 1.7, peak: 0.05 });
    tone(ctx, out, t + 0.1, { f: 6135, attack: 0.5, hold: sec - 0.6, dur: 1.4, peak: 0.028 });
    tone(ctx, out, t, { f: 3020, attack: 0.6, hold: sec * 0.5, dur: 1.2, peak: 0.012 });
    noiseHit(ctx, out, t, { pink: true, type: 'lowpass', f: 210, attack: 0.25, dur: sec * 0.8, peak: 0.22 });
    return { dur: sec + 1.8 };
  };

  // 意識が遠のく「……ゥゥゥ」。部屋の空気がこもりながら遠ざかり、水の底のような低いうねりと、遠い心臓が2〜3つ。最後は無音へ
  //   sec 長さ(既定 4.5 秒)
  S.fadeAway = (ctx, out, o = {}) => {
    const sec = Math.max(2, Math.min(9, o.sec || 4.5)), t = ctx.currentTime + 0.02, master = gainNode(ctx, out, 1);
    const s = ctx.createBufferSource(); s.buffer = pinkBuf(ctx); s.loop = true;
    const lp = filter(ctx, master, 'lowpass', 2600, 0.9), g = ctx.createGain();
    lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(110, t + sec);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.75, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    s.connect(g).connect(lp); s.start(t, 0.7); s.stop(t + sec + 0.1);
    const osc = ctx.createOscillator(), og = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    osc.frequency.value = 42; lfo.frequency.value = 0.6; lg.gain.value = 0.05;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.14, t + sec * 0.4); og.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    lfo.connect(lg).connect(og.gain); osc.connect(og).connect(master);
    osc.start(t); lfo.start(t); osc.stop(t + sec + 0.1); lfo.stop(t + sec + 0.1);
    const lpH = filter(ctx, master, 'lowpass', 160, 0.7);
    [[0.7, 0.5], [0.7 + sec * 0.3, 0.32], [0.7 + sec * 0.68, 0.18]].forEach(([d, v]) => {
      tone(ctx, lpH, t + d, { f: 56, to: 36, glide: 0.12, dur: 0.18, peak: v, attack: 0.012 });
      tone(ctx, lpH, t + d + 0.3, { f: 62, to: 40, glide: 0.08, dur: 0.12, peak: v * 0.55, attack: 0.008 });
    });
    return { dur: sec + 0.2 };
  };

  // 最後の弱い息「……は……ぁ」。浅く震える吸う息のあと、長く漏れていく吐く息。喉の奥でかすかにごろつく
  //   rattle:false ごろつきなし
  S.lastBreath = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02;
    noiseHit(ctx, out, t, { pink: true, f: 1300, sweep: 1750, q: 1, attack: 0.32, dur: 0.14, peak: 0.55, offset: 0.2 });
    noiseHit(ctx, out, t + 0.12, { pink: true, f: 1500, q: 1.4, attack: 0.05, dur: 0.06, peak: 0.25, offset: 0.9 });
    const te = t + 0.7, len = 2.1;
    const s = ctx.createBufferSource(); s.buffer = pinkBuf(ctx);
    const bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.setValueAtTime(820, te); bp.frequency.exponentialRampToValueAtTime(300, te + len);
    g.gain.setValueAtTime(0.0001, te); g.gain.exponentialRampToValueAtTime(1.3, te + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, te + len);
    s.connect(bp).connect(g).connect(out); s.start(te, 1.3); s.stop(te + len + 0.1);
    if (o.rattle !== false) {
      const s2 = ctx.createBufferSource(); s2.buffer = pinkBuf(ctx);
      const lp = ctx.createBiquadFilter(), am = ctx.createGain(), env = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 480; am.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.setValueAtTime(26, te); lfo.frequency.linearRampToValueAtTime(17, te + len); lg.gain.value = 0.5;
      env.gain.setValueAtTime(0.0001, te + 0.1); env.gain.exponentialRampToValueAtTime(0.5, te + 0.4); env.gain.exponentialRampToValueAtTime(0.0001, te + len * 0.8);
      lfo.connect(lg).connect(am.gain); s2.connect(lp).connect(am).connect(env).connect(out);
      s2.start(te + 0.1, 2.2); lfo.start(te + 0.1); s2.stop(te + len); lfo.stop(te + len);
    }
    return { dur: 0.7 + len + 0.2 };
  };

  // 倒れる。kind ごとに床が違う(〔音:倒れる〕は文の「雪」「階段」で選び分ける・79-screen-xmas-novel.jsx)
  //   fallFloor 木の床へ: 膝が落ち → 体が重く → 腕か頭が床を打ち → 服がこすれて止まる
  //   fallSnow 雪へ: 雪がつぶれる「ザフッ」とこもった低い胴鳴り。雪が音を吸うので響かない。粉雪がさらさら落ちる
  //   fallStairs 階段を落ちる: 段の角に体が当たる「ドッ、ゴッ、ドドッ」がだんだん速く → 下の床で重く止まる
  S.fallFloor = (ctx, out) => {
    const t = ctx.currentTime + 0.02, room = withReverb(ctx, gainNode(ctx, out, 1.2), 1.2, 0.26), r = rand(4401);
    tone(ctx, room, t, { f: 140, to: 80, glide: 0.06, dur: 0.12, peak: 0.3 });
    noiseHit(ctx, room, t, { f: 700, q: 1, dur: 0.06, peak: 0.2, offset: r() });
    const tb = t + 0.24;
    tone(ctx, room, tb, { f: 82, to: 34, glide: 0.2, dur: 0.55, peak: 0.62 });
    noiseHit(ctx, room, tb, { pink: true, type: 'lowpass', f: 380, dur: 0.24, peak: 0.6, offset: r() });
    noiseHit(ctx, room, tb + 0.01, { f: 520, q: 1.3, dur: 0.08, peak: 0.24, offset: r() });
    tone(ctx, room, tb + 0.19, { f: 300, to: 190, glide: 0.04, dur: 0.07, peak: 0.16, type: 'triangle' });
    noiseHit(ctx, room, tb + 0.19, { f: 1100, q: 2, dur: 0.03, peak: 0.14, offset: r() });
    noiseHit(ctx, room, tb + 0.3, { f: 2400, q: 0.8, attack: 0.08, dur: 0.35, peak: 0.08, offset: r() });
    return { dur: 1.9 };
  };
  S.fallSnow = (ctx, out) => {
    const t = ctx.currentTime + 0.02, r = rand(5502), bus = gainNode(ctx, out, 1.3);
    for (let k = 0; k < 60; k++) {
      noiseHit(ctx, bus, t + Math.pow(r(), 0.7) * 0.28, { f: 800 + r() * 2200, q: 2 + r() * 3, dur: 0.01 + r() * 0.02, peak: 0.25 + r() * 0.35, offset: r() });
    }
    tone(ctx, bus, t + 0.03, { f: 66, to: 34, glide: 0.2, dur: 0.4, peak: 0.55 });
    noiseHit(ctx, bus, t, { pink: true, type: 'lowpass', f: 260, attack: 0.03, dur: 0.3, peak: 0.75, offset: r() });
    noiseHit(ctx, bus, t + 0.25, { f: 5200, q: 0.5, attack: 0.08, dur: 0.9, peak: 0.05, offset: r() });
    return { dur: 1.5 };
  };
  S.fallStairs = (ctx, out) => {
    const t0 = ctx.currentTime + 0.02, room = withReverb(ctx, gainNode(ctx, out, 1.2), 1.5, 0.3), r = rand(6603);
    const at = [0, 0.34, 0.6, 0.8, 0.97, 1.12, 1.3];
    at.forEach((d, i) => {
      const t = t0 + d + r() * 0.03, v = 0.65 + r() * 0.35;
      tone(ctx, room, t, { f: 120 - r() * 30, to: 55, glide: 0.08, dur: 0.2, peak: 0.42 * v });
      noiseHit(ctx, room, t, { pink: true, type: 'lowpass', f: 520, dur: 0.1, peak: 0.36 * v, offset: r() });
      tone(ctx, room, t + 0.004, { f: 330 + r() * 90, to: 210, glide: 0.03, dur: 0.05, peak: 0.13 * v, type: 'triangle' });
      if (i === 2 || i === 5) creak(ctx, room, t + 0.03, { len: 0.2, from: 40, to: 26, peak: 0.06, body: 820 });
    });
    const te = t0 + 1.62;
    tone(ctx, room, te, { f: 80, to: 32, glide: 0.22, dur: 0.6, peak: 0.62 });
    noiseHit(ctx, room, te, { pink: true, type: 'lowpass', f: 360, dur: 0.26, peak: 0.6, offset: r() });
    noiseHit(ctx, room, te + 0.35, { f: 2200, q: 0.8, attack: 0.08, dur: 0.3, peak: 0.06, offset: r() });
    return { dur: 3.1 };
  };

  // オルゴールの子守歌(r1130 ミハリの音量の点検 #8426: 前の音 fgSe.nvMusicBox は -26.9dB で、重なる吹雪 -21.7dB に埋もれた)。
  //   節は前と同じ(E5・D5・C5・A4 を 0・0.42・0.84・1.4 秒)。櫛の歯の音: 高さの芯(sine)+すぐ消える高い倍音(5.4倍・金属の響き)+はじく音。
  //   小さな箱の中の響きを少し。決め手の手がかりなので、吹雪の環境音より数 dB 上で聞こえる大きさにした
  S.musicBox = (ctx, out) => {
    const t0 = ctx.currentTime + 0.02, room = withReverb(ctx, gainNode(ctx, out, 0.9), 1.6, 0.32);
    const hz = { E5: 659.25, D5: 587.33, C5: 523.25, A4: 440 };
    [[0, 'E5'], [0.42, 'D5'], [0.84, 'C5'], [1.4, 'A4']].forEach(([d, n], i) => {
      const t = t0 + d, f = hz[n], v = i === 3 ? 0.9 : 1;
      tone(ctx, room, t, { f, attack: 0.002, dur: 1.5, peak: 0.34 * v });
      tone(ctx, room, t, { f: f * 2, attack: 0.002, dur: 0.6, peak: 0.07 * v });
      tone(ctx, room, t, { f: f * 5.4, attack: 0.001, dur: 0.12, peak: 0.05 * v });
      noiseHit(ctx, room, t, { f: 5200, q: 3, dur: 0.008, peak: 0.05 * v, offset: 0.17 * i });
    });
    return { dur: 3.2 };
  };

  // ---- 一覧(試し聴きのページと資料が読む)------------------------------------
  const LIST = [
    ['knock', 'ノック「ドン、ドン！」(木の扉を拳で)', '事件簿: 扉を叩く(kind: heavy 重い扉 / glass 窓ガラス / soft 小さな「コン」)。1打ごとに少しずつ違う', { count: 3 }],
    ['knockGlass', '窓ガラスを指で叩く「コン……コン」', '事件簿: 窓・鏡を叩く', { count: 2 }],
    ['knockPound', '扉を荒々しく叩く「ドン！……ドン！」', '事件簿: 拳で重い扉を叩く・叩き続ける(heavy:true で玄関などの重い扉)。叩く間は不揃い', { count: 2 }],
    ['thudHeavy', '重い物がぶつかる「ゴッ」', '事件簿: 殴る・重い物が落ちる・ぶつかる(hard:true で硬い物)', {}],
    ['slamHeavy', '重く閉まる扉「バタン……ガチャ」', '事件簿: 扉が閉まる・閉じこめられる', {}],
    ['stepWood', '木の床の足音', '事件簿: 廊下を歩く・誰かが近づく', { count: 4 }],
    ['stepSnow', '雪を踏む足音', '事件簿: 雪の庭・足跡を調べる', { count: 4 }],
    ['heartbeat', '心臓の音「ドクン」', '事件簿: 緊張・推理の問いの直前(beats:0 で止めるまで続く)', { beats: 6 }],
    ['breath', '息づかい', '事件簿: 隠れている・おびえる(fast:true で早い息)', { count: 2 }],
    ['drone', '低いうなり', '事件簿: 不穏な場面の下敷き(sec:0 で止めるまで続く)', { sec: 8 }],
    ['pendulum', '振り子時計「チク・タク」', '事件簿: 選択肢を待つ間・広間(止めるまで続く)', { beats: 8 }],
    ['wind', '風「ヒュウゥ」', '事件簿: 外の風・吹雪(strong:true)。止めるまで続けるには sec:0', { sec: 6 }],
    ['keys', '鍵束「チャリ」', '事件簿: 鍵を見つける・管理人が来る', {}],
    ['lockTurn', '鍵を回す「カチャ……ガチャン」', '事件簿: 扉を開ける・閉じこめられる', {}],
    ['typewriter', 'タイプライター「カタカタ……チーン」', '事件簿: 調書・手紙を打つ・章の題名', { chars: 14 }],
    ['stamp', '判子を押す「ポン」', '事件簿: 証拠を確定・解決の印。ほかのモード: ミッション達成の判', {}],
    ['pageTurn', 'ページをめくる「パラッ」', '事件簿: 手帳・日記を読む。ほかのモード: ヘルプ・図鑑', {}],
    ['decide', '決定「ピコン」', 'どのモードでも: 決める・選ぶ', {}],
    ['cancel', '取り消し「ポゥ」', 'どのモードでも: やめる・戻る', {}],
    ['unlock', '解放「キラララン」', 'どのモードでも: 新しい章・物・機能が開く', {}],
    ['loveSoft', '恋の場面のやわらかな和音', '事件簿: 心が動く一言。ほかのモード: 好感度が上がる', {}],
    ['bellToll', '鐘「ゴォーン」(合成版)', '事件簿: 時を告げる・死の知らせ(f で高さ)', {}],
    ['doorCreak', '扉のきしみ「ギィィ」', '事件簿: 古い扉が開く・地下室への扉(high:true で高め)', {}],
    ['clockChime', '柱時計の鐘「ゴォーン……」(低く長く不気味に)', '事件簿: 柱時計が鳴る・十二の鐘(count 打・1.6 秒おき。style:trailer で予告編と同じ音)', { count: 3 }],
    ['clockWind', '柱時計のねじを巻く「ジリ……ジリ……」', '事件簿: ねじを巻く・時計を止める', { count: 7 }],
    ['clockHeavy', '重い振り子の柱時計「コッ……コッ……」', '事件簿: 選択肢を待つ間・広間(1秒に1打。tock:true で低い方)', { count: 4 }],
    ['heartbeatRace', '速く強く打つ心臓「ドクドクドク」', '事件簿: 襲われる・逃げる・追いつめられる', { beats: 8 }],
    ['heartbeatFade', '弱まっていく心臓「ドクン……ドクン…………」', '事件簿: 意識が遠のく・死に近づく(1打ごとに間が広がり、弱く、こもる)', { beats: 6 }],
    ['assault', '襲う一打「ガッ……ゴッ」', '事件簿: 殴られる・後ろから襲われる瞬間(count で2〜3打)', {}],
    ['struggle', 'もみ合い「ザッ、ドン、ハッ……」', '事件簿: つかみ合う・振りほどこうとする', {}],
    ['ringing', '耳鳴り「キーーン」(小さく)', '事件簿: 衝撃のあと・頭を打ったあと', {}],
    ['fadeAway', '意識が遠のく「……ゥゥゥ」', '事件簿: まわりの音がこもって遠ざかる・意識が切れる', {}],
    ['lastBreath', '最後の弱い息「……は……ぁ」', '事件簿: 息を引き取る', {}],
    ['fallFloor', '木の床に倒れる「ドサッ……ゴトッ」', '事件簿: 人が床に崩れ落ちる', {}],
    ['fallSnow', '雪に倒れる「ザフッ」', '事件簿: 雪の庭・山道で倒れる', {}],
    ['fallStairs', '階段を落ちる「ドッ、ゴッ、ドドッ……ドサッ」', '事件簿: 階段から突き落とされる・転げ落ちる', {}],
    ['musicBox', 'オルゴールの子守歌「ポロン……」', '事件簿: オルゴールが鳴る(決め手の子守歌)', {}],
  ];

  root.MH_SE_SYNTH = {
    list: LIST.map(([id, name, scene, demo]) => ({ id, name, scene, demo })),
    play: (id, ctx, out, opts) => {
      const f = S[id]; if (!f) throw new Error('MH_SE_SYNTH: 知らない音 ' + id);
      return f(ctx, out || ctx.destination, opts || {}) || { dur: 0 };
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ---- 写しここまで ----

//  合成の音の、台本の回数(〔音:ノック×3〕の 3)の渡し方。書いていない物は素材庫の試し聴きと同じ設定
const XMAS_NOVEL_LIB_SYNTH = Object.freeze({
  knock: (n) => ({ count: n || 3 }), knockGlass: (n) => ({ count: n || 2 }), stepWood: (n) => ({ count: n > 1 ? n * 2 : 4 }), stepSnow: (n) => ({ count: n > 1 ? n * 2 : 4 }),
  heartbeat: (n) => ({ beats: n > 1 ? n * 2 : 4 }), breath: (n) => ({ count: n || 1 }), drone: () => ({ sec: 6 }), pendulum: (n) => ({ beats: n > 1 ? n * 4 : 6 }),
  wind: (n) => ({ sec: 5, strong: n >= 2 }), typewriter: () => ({ chars: 14 }),
  // 襲われる・死に近づく場面の音(r1130)。〔音:襲撃×2〕で2打・〔音:鼓動×3〕で6打
  heartbeatRace: (n) => ({ beats: n > 1 ? n * 2 : 8 }), heartbeatFade: (n) => ({ beats: n > 1 ? n * 2 : 6 }), assault: (n) => ({ count: n || 1 }),
});
//  ファイルの音。回数を書けるのは柱時計(n 回打つ)と不吉な鐘(3 で三打のファイル)だけ
const XMAS_NOVEL_LIB_FILE_GAP = 1700;
const xmasNovelLibFile = (id) => `audio/se-xmas-${id}.mp3`;
let xmasNovelLibTimers = [];
let xmasNovelLibHandles = [];
//  次の行へ進んだら、まだ鳴らしていない回数だけ取りやめる(鳴っている音はそのまま・帯の音と同じ)
const xmasNovelLibCancel = () => { xmasNovelLibTimers.forEach((t) => clearTimeout(t)); xmasNovelLibTimers = []; };
//  事件簿を閉じる・既読飛ばし: 鳴っている音も小さくして止める
//    fade … 小さくする秒(既定 0.25。場面が変わったときは 0.8 秒で残響ごと静かに抜く・r1130)
const xmasNovelLibStopAll = (fade) => {
  xmasNovelLibCancel();
  const hs = xmasNovelLibHandles; xmasNovelLibHandles = [];
  const f = Number.isFinite(fade) && fade > 0 ? fade : 0.25;
  hs.forEach((h) => { try { if (h && typeof h.stop === 'function') h.stop(f); } catch (e) { /* 止められなくても進める */ } });
};
const xmasNovelLibKeep = (h) => { if (h) { xmasNovelLibHandles = [...xmasNovelLibHandles.slice(-15), h]; } }; // 12打の鐘も全部止められるよう 16 まで(r1130)
//  kind = 'L.knock' / 'F.clock-strike' など、n = 台本の回数(0 は書いていない)
//  vol … 0〜2 の倍率(台詞送りの音などは小さく・帯の足音や扉は大きく。書かなければ素材庫の大きさのまま)
//  more … 合成の音へ足す設定(帯の音の表 XMAS_NOVEL_SE_SEQ から { hard: true } などを渡す・r1126-115 追記13)
// 素材庫の合成の音がどのつまみ(事件簿の音量)に属するか(2026-11-29 社長「どの音がどれに対応してるかちゃんとしっかりやって」)。
//   柱時計のチクタク・振り子(時計が刻む音)は「時計」、それ以外(扉・足音・鐘・判・ページ送りなど1回の音)は「効果音」。
//   対応表: docs/progress/xmas-novel-sound-map.md(tools/novel/xmas-novel-sound-map-check.js が作り、見張る)
// 素材ごとの基準の大きさのそろえ(dB)。2026-11-29 社長「音量が1でもでかすぎる」(鐘などの素材そのものが大きい)。
//   400ms ごとの大きさの最大を測り(tools/novel/xmas-novel-se-level-check.js)、-26〜-16dB の幅から外れる物だけ上げ下げした。
//   上げるのは +6dB まで・割れない範囲。書いていない物は 0(そのまま)。新しい音を足したら、見張りが幅の外を知らせる
const XMAS_NOVEL_SE_TRIM_DB = Object.freeze({
  'L.knockGlass': 4.5, 'L.stepWood': 2.5, 'L.stepSnow': 6, 'L.drone': -2, 'L.pendulum': 6, 'L.keys': 3.5, 'L.lockTurn': 2, 'L.decide': 4, 'L.cancel': 5.5,
  'L.bellToll': -3, 'L.doorCreak': 4, 'L.clockChime': -4,
  'F.clock-strike': -2.5, 'F.door-slam-far': -2, 'F.fall-heavy': -3.5,
  // r1130: 扉を叩く録音は、荒々しく叩く合成の下に小さく重ねる(生々しさだけ足す)
  'F.knock-wood-1': -7, 'F.knock-wood-2': -7, 'F.knock-wood-3': -7, 'F.knock-heavy-1': -6, 'F.knock-heavy-2': -6,
});
const xmasNovelSeTrimGain = (kind) => { const db = XMAS_NOVEL_SE_TRIM_DB[kind]; return Number.isFinite(db) ? Math.pow(10, db / 20) : 1; };
const XMAS_NOVEL_LIB_CLOCK_IDS = Object.freeze(['pendulum', 'clockHeavy']);
const xmasNovelLibBusOf = (id) => (XMAS_NOVEL_LIB_CLOCK_IDS.includes(id) ? 'clock' : 'se');
const xmasNovelLibPlay = (kind, n, vol, more) => {
  try {
    if (typeof Audio_ === 'undefined' || !Audio_) return;
    const id = String(kind || '').slice(2);
    if (/^F\./.test(kind)) {
      const play = typeof Audio_.fgPlaySeFile === 'function' ? Audio_.fgPlaySeFile : Audio_.playSeFile;
      if (typeof play !== 'function') return;
      const file = id === 'bell-toll-omen' && n >= 3 ? 'bell-toll-omen-x3' : id;
      const times = id === 'clock-strike' ? Math.max(1, Math.min(13, n || 1)) : 1; // r1130: 本文の回数(12回など)だけ打つ。13打まで
      for (let i = 0; i < times; i += 1) {
        const trim = XMAS_NOVEL_SE_TRIM_DB[`F.${file}`] ?? XMAS_NOVEL_SE_TRIM_DB[kind];
        const go = () => { Promise.resolve(play(xmasNovelLibFile(file), Number.isFinite(trim) ? { db: trim } : undefined)).then(xmasNovelLibKeep).catch(() => {}); };
        if (i === 0) go(); else xmasNovelLibTimers.push(setTimeout(go, i * XMAS_NOVEL_LIB_FILE_GAP));
      }
      return;
    }
    if (/^L\./.test(kind) && typeof Audio_.nvSynthOut === 'function' && typeof window !== 'undefined' && window.MH_SE_SYNTH) {
      const opts = { ...(XMAS_NOVEL_LIB_SYNTH[id] ? XMAS_NOVEL_LIB_SYNTH[id](n) : {}), ...(more && typeof more === 'object' ? more : {}) };
      Promise.resolve(Audio_.nvSynthOut(xmasNovelLibBusOf(id))).then((o) => {
        if (!o || !o.ctx || !o.out) return;
        // 音ごとに口(g)を1つ作り、その口を小さくすれば止まる止める口を必ず付ける(r1130 社長「いびきみたいな音がいつまでも」「時計音が二重」:
        //   止める口の無い合成の音は、場面が変わっても鳴り終わるまで残っていた)
        const gv = (Number.isFinite(vol) && vol >= 0 && vol <= 2 ? vol : 1) * xmasNovelSeTrimGain(kind);
        const g = o.ctx.createGain(); g.gain.value = gv; g.connect(o.out);
        const h = window.MH_SE_SYNTH.play(id, o.ctx, g, opts);
        let done = false;
        xmasNovelLibKeep({
          dur: h && h.dur,
          stop: (fade = 0.25) => {
            if (done) return; done = true;
            try { const t = o.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); } catch (e) { /* 止められなくても進める */ }
            setTimeout(() => { try { if (h && typeof h.stop === 'function') h.stop(0.05); } catch (e) { /* 同上 */ } try { g.disconnect(); } catch (e) { /* 同上 */ } }, Math.round(fade * 1000) + 80);
          },
        });
      }).catch(() => {});
    }
  } catch (e) { /* 音が出せなくても読み進める */ }
};
//  台詞送りの音(r1126-115 追記10①・社長「コメントすすめるときにページ送り音がほしい」)。紙をめくる「パラッ」を小さめに。
//    タップで次の行へ進んだ時だけ鳴らす(文字を出し切るだけのタップ・オート・既読飛ばしでは鳴らさない)。続けて叩いても 0.12 秒に1回まで
let xmasNovelPageAt = 0;
const xmasNovelPageSe = () => {
  const now = Date.now();
  if (now - xmasNovelPageAt < 120) return;
  xmasNovelPageAt = now;
  xmasNovelLibPlay('L.pageTurn', 0, 0.35);
};
//  選ぶのを待つ間の時計の音(r1126-115 追記13・社長「時計の音もしょぼい。ちくちく鳴るのがテンポがはやい」)。
//    重い振り子の柱時計の低い木の「コッ……コッ……」(素材庫の clockHeavy)を、時計の音の口(事件簿の「時計の音」の音量)から1打ずつ。
//    合成の口が無い古い作りなら、今までのチクタク(nvClockTick)で
const XMAS_NOVEL_CLOCK_EVERY = 1000; // 1秒に1打(柱時計の振り子の速さ。前は 0.64 秒)
//  r1129 追記(社長「相変わらず時計のかちかち音がやすっぽい。もっと雰囲気ある音にしたほうがいい」): 振り子は CC0 の録音(bart「Ticking Clock」)から
//    「コッ」「タッ」の2つを、高さを下げて高い「カチッ」を削り、広間の響きを付けて作った(素材庫 clock-tick・clock-tock)。
//    録音を、渡された口(時計の音の口・起動画面は環境音の口)へそのまま流す(音量の経路は変えない)。下に合成の胴鳴りを薄く重ね、
//    1打ごとに高さ・強さ・間をわずかに揺らし、ときどき歯車がかすかにきしむ。録音がまだ読めていないときは合成だけで鳴らす
//  r1201(社長「時計のカチカチ音量のが全然時計感ない」): 録音を 2.6kHz で削っていて金属の「カチッ」が無く、木魚のような「コッ」と低い「ドッ」に広間の響きが
//    次の打まで残っていた。clock-tick・clock-tock を合成で作り直した(脱進機が外れる小さなカチ→落ちる真鍮のカチッ+木の箱のコッ+低い胴鳴り+1.1秒の部屋。
//    タクはチクより 7% 低く、カチの間も長い)。作り方 docs/progress/event-xmas-2026/se-quality/clock-tick-make.py
const XMAS_NOVEL_CLOCK_FILES = Object.freeze({ tick: 'F.clock-tick', tock: 'F.clock-tock' });
let xmasNovelClockBufs = new WeakMap();
const xmasNovelClockStops = new Set();
const xmasNovelClockRelease = () => {
  for (const stop of xmasNovelClockStops) stop();
  xmasNovelClockBufs = new WeakMap();
};
const xmasNovelClockLoad = (ctx) => {
  let c = xmasNovelClockBufs.get(ctx);
  if (c) return c;
  c = {}; xmasNovelClockBufs.set(ctx, c);
  Object.keys(XMAS_NOVEL_CLOCK_FILES).forEach((k) => {
    const url = xmasNovelLibFile(XMAS_NOVEL_CLOCK_FILES[k].slice(2));
    fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))).then((buf) => { c[k] = buf; }).catch(() => {});
  });
  return c;
};
let xmasNovelClockN = 0;
const xmasNovelClockPlay = (ctx, out, tock, vol) => {
  try {
    if (!ctx || !out) return false;
    const bufs = xmasNovelClockLoad(ctx);
    xmasNovelClockN += 1;
    // r1201(社長「時計のカチカチ音量のが全然時計感ない」): 本物の振り子は正確に刻むので、揺らぎは 0〜6ms・高さ ±0.6% だけ(前は 0〜45ms・±3% でよろけて聞こえた)
    const t = ctx.currentTime + 0.01 + Math.random() * 0.006; // 間をごくわずかに揺らす
    const v = (Number.isFinite(vol) ? vol : 1) * (0.88 + Math.random() * 0.12);
    const buf = bufs[tock ? 'tock' : 'tick'];
    if (buf) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf; src.playbackRate.value = 0.994 + Math.random() * 0.012; g.gain.value = v;
      if (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)) {
        const done = () => {
          xmasNovelClockStops.delete(stop);
          src.onended = null;
          src.disconnect(); g.disconnect();
        };
        const stop = () => { try { src.stop(); } catch (e) {} done(); };
        xmasNovelClockStops.add(stop);
        src.onended = done;
      }
      src.connect(g).connect(out); src.start(t);
    }
    // r1130(社長「事件簿のカチカチ音って変えてないんだっけ？あと二重で鳴るの直ってない気がする」): 録音の「カチ」の下に合成の「コッ」(前の選ぶ間の時計の音)を
    //   重ねていて、音色の違う2つが1打ごとに同時に鳴り、二重・前のままに聞こえた。録音が読めているときは録音だけ。合成は録音がまだ読めていないときの代わりだけ
    if (!buf && typeof window !== 'undefined' && window.MH_SE_SYNTH) {
      const g2 = ctx.createGain(); g2.gain.value = v; g2.connect(out);
      // 録音と同じ瞬間 t に打つ(r1130 社長「時計音が二重に聞こえる」: 録音だけ 0〜45ms ずらしていて、下の胴鳴りと2打に割れていた)
      window.MH_SE_SYNTH.play('clockHeavy', ctx, g2, { count: 1, tock: !!tock, at: t });
    }
    return true;
  } catch (e) { return false; }
};
//  選ぶのを待つ間の時計が鳴っている印。環境音の柱時計の層(14-audio.jsx の nvAmbient の clock)は、この間は打たない(2つの拍子が重ならない・r1130)
let xmasNovelClockWaiting = false;
const xmasNovelClockTick = (tock) => {
  try {
    if (typeof Audio_ === 'undefined' || !Audio_) return;
    if (typeof Audio_.nvSynthOut === 'function') {
      Promise.resolve(Audio_.nvSynthOut('clock')).then((o) => { if (o && o.ctx && o.out) xmasNovelClockPlay(o.ctx, o.out, !!tock, 1); }).catch(() => {});
      return;
    }
    // 素材庫が無いときも時計の口(nvClockTick)だけで鳴らす。効果音の口の nvTick へは逃げない(時計の音が2つのつまみに割れるため・対応表)
    const fn = (Audio_.fgSe || Audio_.se || {}).nvClockTick;
    if (typeof fn === 'function') fn(!tock);
  } catch (e) { /* 鳴らせなくても選べる */ }
};
