(function (root) {
  'use strict';
  const cache = new WeakMap();
  const store = ctx => {
    let c = cache.get(ctx);
    if (!c) {
      c = {};
      cache.set(ctx, c);
    }
    return c;
  };
  const rand = seed => () => {
    seed = seed * 1664525 + 1013904223 >>> 0;
    return seed / 4294967296;
  };
  const noiseBuf = ctx => {
    const c = store(ctx);
    if (c.noise) return c.noise;
    const n = ctx.sampleRate * 2,
      b = ctx.createBuffer(1, n, ctx.sampleRate),
      d = b.getChannelData(0),
      r = rand(12345);
    for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
    return c.noise = b;
  };
  const pinkBuf = ctx => {
    const c = store(ctx);
    if (c.pink) return c.pink;
    const n = ctx.sampleRate * 4,
      b = ctx.createBuffer(1, n, ctx.sampleRate),
      d = b.getChannelData(0),
      r = rand(777);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return c.pink = b;
  };
  const reverbOf = (ctx, sec) => {
    const c = store(ctx),
      k = 'rv' + sec;
    if (c[k]) return c[k];
    const n = Math.floor(ctx.sampleRate * sec),
      b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch),
        r = rand(99 + ch);
      for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.exp(-6.9 * i / n);
    }
    const cv = ctx.createConvolver();
    cv.buffer = b;
    return c[k] = cv;
  };
  const withReverb = (ctx, out, sec, wet) => {
    const inp = ctx.createGain(),
      dry = ctx.createGain(),
      w = ctx.createGain(),
      cv = ctx.createConvolver();
    cv.buffer = reverbOf(ctx, sec).buffer;
    dry.gain.value = 1 - wet * 0.5;
    w.gain.value = wet;
    inp.connect(dry).connect(out);
    inp.connect(cv).connect(w).connect(out);
    return inp;
  };
  const gainNode = (ctx, out, v) => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(out);
    return g;
  };
  const filter = (ctx, out, type, f, q) => {
    const x = ctx.createBiquadFilter();
    x.type = type;
    x.frequency.value = f;
    if (q != null) x.Q.value = q;
    x.connect(out);
    return x;
  };
  const noiseHit = (ctx, out, t, o) => {
    const s = ctx.createBufferSource();
    s.buffer = o.pink ? pinkBuf(ctx) : noiseBuf(ctx);
    const g = ctx.createGain(),
      f = filter(ctx, g, o.type || 'bandpass', o.f || 1000, o.q == null ? 1 : o.q);
    g.connect(out);
    const a = o.attack || 0.002,
      d = o.dur || 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.peak || 0.5, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    if (o.sweep) {
      f.frequency.setValueAtTime(o.f, t);
      f.frequency.exponentialRampToValueAtTime(o.sweep, t + a + d);
    }
    s.connect(f);
    s.start(t, (o.offset || 0) % 1.5);
    s.stop(t + a + d + 0.05);
    return t + a + d;
  };
  const tone = (ctx, out, t, o) => {
    const osc = ctx.createOscillator(),
      g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.dur || 0.1));
    if (o.detune) osc.detune.value = o.detune;
    const a = o.attack || 0.003,
      d = o.dur || 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.peak || 0.3, t + a);
    if (o.hold) g.gain.setValueAtTime(o.peak || 0.3, t + a + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + (o.hold || 0) + d);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + a + (o.hold || 0) + d + 0.05);
    return t + a + (o.hold || 0) + d;
  };
  const looper = (ctx, master, stoppers) => {
    let stopped = false;
    return {
      dur: Infinity,
      stop: (fade = 0.4) => {
        if (stopped) return;
        stopped = true;
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(master.gain.value, t);
        master.gain.linearRampToValueAtTime(0, t + fade);
        setTimeout(() => stoppers.forEach(f => {
          try {
            f();
          } catch (e) {}
        }), (fade + 0.1) * 1000);
      }
    };
  };
  const S = {};
  const KNOCK = {
    fist: {
      every: 0.62,
      room: [1.4, 0.34],
      out: 1.8,
      body: [105, 50, 0.12, 0.34, 0.42],
      modes: [[180, 0.22, 0.16], [310, 0.16, 0.11], [520, 0.1, 0.07], [880, 0.05, 0.05]],
      hit: [720, 0.12, 0.36],
      click: [2100, 0.09],
      rattle: [3300, 0.035]
    },
    heavy: {
      every: 0.78,
      room: [2.1, 0.4],
      out: 1.7,
      body: [74, 36, 0.18, 0.5, 0.46],
      modes: [[132, 0.26, 0.26], [228, 0.18, 0.18], [395, 0.1, 0.11], [650, 0.05, 0.07]],
      hit: [520, 0.16, 0.4],
      click: [1500, 0.07],
      rattle: [2600, 0.05],
      metal: [1870, 2950]
    },
    pound: {
      every: 0.8,
      jitter: 0.34,
      room: [2.3, 0.42],
      out: 1.7,
      body: [96, 40, 0.15, 0.4, 0.55],
      boom: [60, 0.55, 0.24],
      modes: [[150, 0.24, 0.22], [258, 0.16, 0.15], [436, 0.09, 0.1], [730, 0.04, 0.06]],
      hit: [560, 0.17, 0.52],
      click: [1250, 0.06],
      rattle: [2900, 0.05],
      frame: 3,
      metal: [1720, 2640]
    },
    poundHeavy: {
      every: 0.95,
      jitter: 0.3,
      room: [2.8, 0.46],
      out: 1.65,
      body: [78, 33, 0.2, 0.55, 0.6],
      boom: [48, 0.75, 0.28],
      modes: [[122, 0.26, 0.3], [212, 0.18, 0.2], [370, 0.1, 0.12], [610, 0.05, 0.07]],
      hit: [460, 0.2, 0.55],
      click: [1000, 0.05],
      rattle: [2400, 0.06],
      frame: 4,
      metal: [1520, 2380]
    },
    soft: {
      every: 0.36,
      room: [1.0, 0.3],
      out: 1.6,
      body: [150, 95, 0.06, 0.1, 0.4],
      modes: [[340, 0.16, 0.06], [610, 0.1, 0.04], [1020, 0.05, 0.03]],
      hit: [1300, 0.04, 0.3],
      click: [2600, 0.08],
      rattle: null
    }
  };
  S.knock = (ctx, out, o = {}) => {
    const kind = o.light ? 'soft' : o.kind || 'fist';
    if (kind === 'glass') return S.knockGlass(ctx, out, o);
    const K = KNOCK[kind] || KNOCK.fist,
      n = o.count || 3,
      t0 = ctx.currentTime + 0.02;
    const c = store(ctx);
    c.knockN = (c.knockN || 0) + 1;
    const r = rand(31 + c.knockN * 977);
    const room = withReverb(ctx, gainNode(ctx, out, K.out), K.room[0], K.room[1]),
      every = o.every || K.every;
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = (o.hard ? 1 : 0.85) * (0.86 + r() * 0.14) * (i === n - 1 ? 1 : 0.94);
      const k = 0.95 + r() * 0.1;
      const [f0, f1, gl, du, pk] = K.body;
      tone(ctx, room, t, {
        f: f0 * k,
        to: f1 * k,
        glide: gl,
        dur: du,
        peak: pk * v
      });
      K.modes.forEach(([f, p, d], j) => tone(ctx, room, t + 0.001 * j, {
        f: f * k * (0.98 + r() * 0.04),
        dur: d,
        peak: p * v * (0.7 + r() * 0.6),
        type: j ? 'sine' : 'triangle'
      }));
      noiseHit(ctx, room, t, {
        pink: true,
        type: 'lowpass',
        f: K.hit[0] * (0.85 + r() * 0.3),
        dur: K.hit[1],
        peak: K.hit[2] * v,
        offset: r() * 1.4
      });
      noiseHit(ctx, room, t + 0.003, {
        f: K.click[0] * k,
        q: 3,
        dur: 0.022,
        peak: K.click[1] * v,
        offset: r() * 1.4
      });
      if (K.rattle) noiseHit(ctx, room, t + 0.04 + r() * 0.02, {
        f: K.rattle[0],
        q: 7,
        dur: 0.06 + r() * 0.04,
        peak: K.rattle[1] * v,
        offset: r() * 1.4
      });
      if (K.metal) K.metal.forEach(f => tone(ctx, room, t + 0.03 + r() * 0.03, {
        f: f * (0.99 + r() * 0.02),
        dur: 0.22,
        peak: 0.018 * v,
        type: 'sine'
      }));
      if (K.boom) tone(ctx, room, t + 0.004, {
        f: K.boom[0] * k,
        to: K.boom[0] * k * 0.8,
        glide: K.boom[1],
        attack: 0.01,
        dur: K.boom[1],
        peak: K.boom[2] * v
      });
      if (K.frame) for (let q = 0; q < K.frame; q++) noiseHit(ctx, room, t + 0.03 + q * (0.022 + r() * 0.018), {
        f: 2200 + r() * 1600,
        q: 8,
        dur: 0.02 + r() * 0.02,
        peak: 0.05 * v * (1 - q / (K.frame + 1)),
        offset: r() * 1.4
      });
      t += every + (r() - 0.5) * every * (K.jitter || 0.12);
    }
    return {
      dur: t - t0 + K.room[0]
    };
  };
  S.knockPound = (ctx, out, o = {}) => S.knock(ctx, out, {
    count: 2,
    ...o,
    kind: o.heavy ? 'poundHeavy' : 'pound'
  });
  S.knockGlass = (ctx, out, o = {}) => {
    const n = o.count || 2,
      every = o.every || 0.55,
      t0 = ctx.currentTime + 0.02;
    const c = store(ctx);
    c.knockN = (c.knockN || 0) + 1;
    const r = rand(53 + c.knockN * 613);
    const room = withReverb(ctx, gainNode(ctx, out, 1.4), 1.2, 0.3);
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = (o.hard ? 1 : 0.8) * (0.85 + r() * 0.15),
        k = 0.97 + r() * 0.06;
      tone(ctx, room, t, {
        f: 260 * k,
        to: 190 * k,
        glide: 0.03,
        dur: 0.05,
        peak: 0.22 * v
      });
      [[1870, 0.2, 0.16], [3140, 0.13, 0.1], [4710, 0.07, 0.06]].forEach(([f, p, d]) => tone(ctx, room, t, {
        f: f * k,
        dur: d * (0.8 + r() * 0.4),
        peak: p * v
      }));
      noiseHit(ctx, room, t, {
        f: 5200,
        q: 2,
        dur: 0.012,
        peak: 0.12 * v,
        offset: r() * 1.4
      });
      noiseHit(ctx, room, t + 0.02, {
        f: 2400 * k,
        q: 9,
        dur: 0.05 + r() * 0.03,
        peak: 0.03 * v,
        offset: r() * 1.4
      });
      t += every + (r() - 0.5) * every * 0.2;
    }
    return {
      dur: t - t0 + 1.2
    };
  };
  S.thudHeavy = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02,
      room = withReverb(ctx, gainNode(ctx, out, 1.8), 1.5, 0.3);
    tone(ctx, room, t, {
      f: 88,
      to: 40,
      glide: 0.16,
      dur: 0.45,
      peak: 0.45
    });
    tone(ctx, room, t, {
      f: 165,
      to: 90,
      glide: 0.07,
      dur: 0.2,
      peak: 0.26,
      type: 'triangle'
    });
    noiseHit(ctx, room, t, {
      pink: true,
      type: 'lowpass',
      f: 520,
      dur: 0.2,
      peak: 0.42,
      offset: 0.61
    });
    if (o.hard) noiseHit(ctx, room, t + 0.002, {
      f: 1300,
      q: 2,
      dur: 0.035,
      peak: 0.16,
      offset: 0.27
    });
    return {
      dur: 1.6
    };
  };
  S.slamHeavy = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      room = withReverb(ctx, gainNode(ctx, out, 1.7), 1.6, 0.34);
    tone(ctx, room, t, {
      f: 95,
      to: 45,
      glide: 0.14,
      dur: 0.42,
      peak: 0.44
    });
    tone(ctx, room, t, {
      f: 230,
      to: 130,
      glide: 0.05,
      dur: 0.16,
      peak: 0.24,
      type: 'triangle'
    });
    noiseHit(ctx, room, t, {
      pink: true,
      type: 'lowpass',
      f: 900,
      dur: 0.16,
      peak: 0.4,
      offset: 0.33
    });
    noiseHit(ctx, room, t + 0.03, {
      f: 2600,
      q: 5,
      dur: 0.1,
      peak: 0.05,
      offset: 0.71
    });
    tone(ctx, room, t + 0.14, {
      f: 1650,
      dur: 0.05,
      peak: 0.07,
      type: 'triangle'
    });
    noiseHit(ctx, room, t + 0.14, {
      f: 4200,
      q: 8,
      dur: 0.03,
      peak: 0.08,
      offset: 0.12
    });
    return {
      dur: 1.8
    };
  };
  S.stepWood = (ctx, out, o = {}) => {
    const n = o.count || 4,
      every = o.every || 0.55,
      t0 = ctx.currentTime + 0.02,
      r = rand(52);
    const bus = withReverb(ctx, out, 0.9, 0.2);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every + r() * 0.04,
        v = i % 2 ? 0.8 : 1;
      tone(ctx, bus, t, {
        f: 110,
        to: 70,
        glide: 0.05,
        dur: 0.08,
        peak: 0.5 * v
      });
      noiseHit(ctx, bus, t + 0.005, {
        f: 650,
        q: 0.9,
        dur: 0.05,
        peak: 0.25 * v,
        offset: i * 0.21
      });
      noiseHit(ctx, bus, t + 0.06, {
        f: 1800,
        q: 1.5,
        dur: 0.03,
        peak: 0.08 * v,
        offset: i * 0.37
      });
      if (o.creak !== false && i === 1) creak(ctx, bus, t + 0.04, {
        len: 0.28,
        from: 38,
        to: 24,
        peak: 0.08,
        body: 900
      });
    }
    return {
      dur: n * every + 0.6
    };
  };
  S.stepSnow = (ctx, out, o = {}) => {
    const n = o.count || 4,
      every = o.every || 0.6,
      t0 = ctx.currentTime + 0.02,
      r = rand(77);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every + r() * 0.05;
      for (let k = 0; k < 26; k++) {
        const tk = t + Math.pow(r(), 0.8) * 0.16;
        noiseHit(ctx, out, tk, {
          f: 1500 + r() * 3500,
          q: 3 + r() * 4,
          dur: 0.008 + r() * 0.012,
          peak: 0.35 + r() * 0.45,
          offset: r()
        });
      }
      noiseHit(ctx, out, t, {
        f: 300,
        q: 0.7,
        dur: 0.12,
        peak: 0.8,
        pink: true,
        attack: 0.02
      });
    }
    return {
      dur: n * every + 0.3
    };
  };
  S.heartbeat = (ctx, out, o = {}) => {
    const race = !!o.race,
      fade = !!o.fade;
    const bpm = o.bpm || (race ? 118 : fade ? 64 : 66),
      gap0 = 60 / bpm,
      master = gainNode(ctx, out, 1);
    const lp = filter(ctx, master, 'lowpass', race ? 340 : 280, 0.7);
    const beat = (t, v, k, gap) => {
      const dub = Math.min(0.29, gap * 0.36),
        soft = fade ? Math.pow(0.82, k) : 1;
      tone(ctx, lp, t, {
        f: 48,
        to: 33,
        glide: 0.17,
        dur: 0.22,
        peak: 0.5 * v,
        attack: 0.012
      });
      tone(ctx, lp, t, {
        f: 64,
        to: 40,
        glide: 0.1,
        dur: 0.15,
        peak: 0.62 * v,
        attack: 0.008
      });
      noiseHit(ctx, lp, t, {
        pink: true,
        type: 'lowpass',
        f: 190,
        dur: 0.09,
        peak: 0.42 * v,
        offset: 0.13 + k % 9 * 0.07
      });
      tone(ctx, lp, t + dub, {
        f: 72,
        to: 46,
        glide: 0.08,
        dur: 0.11,
        peak: 0.44 * v * soft,
        attack: 0.006
      });
      noiseHit(ctx, lp, t + dub, {
        pink: true,
        type: 'lowpass',
        f: 210,
        dur: 0.06,
        peak: 0.26 * v * soft,
        offset: 0.41 + k % 7 * 0.05
      });
    };
    if (o.beats !== 0) {
      const n = o.beats || 6;
      let t = ctx.currentTime + 0.02,
        gap = gap0;
      for (let i = 0; i < n; i++) {
        const v = fade ? Math.pow(0.8, i) : race ? Math.min(1.15, 0.9 + i * 0.04) : 1;
        if (fade) lp.frequency.setValueAtTime(Math.max(120, 280 * Math.pow(0.88, i)), t);
        beat(t, v, i, gap);
        t += gap;
        if (fade) gap *= 1.22;
      }
      return {
        dur: t - ctx.currentTime + 0.4
      };
    }
    let next = ctx.currentTime + 0.05,
      k = 0;
    const timer = setInterval(() => {
      while (next < ctx.currentTime + 0.3) {
        beat(next, 1, k++, gap0);
        next += gap0;
      }
    }, 100);
    return looper(ctx, master, [() => clearInterval(timer)]);
  };
  S.heartbeatRace = (ctx, out, o = {}) => S.heartbeat(ctx, out, {
    beats: 8,
    ...o,
    race: true
  });
  S.heartbeatFade = (ctx, out, o = {}) => S.heartbeat(ctx, out, {
    beats: 6,
    ...o,
    fade: true
  });
  S.breath = (ctx, out, o = {}) => {
    const n = o.count || 2,
      inS = o.fast ? 0.35 : 0.9,
      exS = o.fast ? 0.45 : 1.3,
      t0 = ctx.currentTime + 0.02;
    let t = t0;
    for (let i = 0; i < n; i++) {
      noiseHit(ctx, out, t, {
        pink: true,
        f: 1100,
        sweep: 1600,
        q: 0.9,
        attack: inS * 0.7,
        dur: inS * 0.4,
        peak: 1.4
      });
      t += inS + 0.08;
      noiseHit(ctx, out, t, {
        pink: true,
        f: 800,
        sweep: 450,
        q: 0.8,
        attack: exS * 0.25,
        dur: exS * 0.8,
        peak: 1.6
      });
      t += exS + (o.fast ? 0.05 : 0.35);
    }
    return {
      dur: t - t0
    };
  };
  S.drone = (ctx, out, o = {}) => {
    const f0 = o.f || 55,
      t = ctx.currentTime + 0.02,
      master = gainNode(ctx, out, 0);
    const lp = filter(ctx, master, 'lowpass', 320, 2);
    const lfo = ctx.createOscillator(),
      lfoG = ctx.createGain();
    lfo.frequency.value = 0.13;
    lfoG.gain.value = 140;
    lfo.connect(lfoG).connect(lp.frequency);
    lfo.start(t);
    const oscs = [[f0, 0], [f0, 9], [f0 * 1.5, -6], [f0 * 0.5, 0]].map(([f, d], i) => {
      const x = ctx.createOscillator(),
        g = ctx.createGain();
      x.type = i === 3 ? 'sine' : 'sawtooth';
      x.frequency.value = f;
      x.detune.value = d;
      g.gain.value = i === 3 ? 0.35 : 0.12;
      x.connect(g).connect(lp);
      x.start(t);
      return x;
    });
    const stopAll = [() => {
      oscs.forEach(x => x.stop());
      lfo.stop();
    }];
    master.gain.setValueAtTime(0, t);
    master.gain.linearRampToValueAtTime(0.7, t + 2.0);
    if (o.sec !== 0) {
      const sec = o.sec || 8;
      master.gain.setValueAtTime(0.7, t + sec - 2.5);
      master.gain.linearRampToValueAtTime(0, t + sec);
      oscs.forEach(x => x.stop(t + sec + 0.1));
      lfo.stop(t + sec + 0.1);
      return {
        dur: sec
      };
    }
    return looper(ctx, master, stopAll);
  };
  S.pendulum = (ctx, out, o = {}) => {
    const every = o.every || 0.5,
      master = gainNode(ctx, out, 1),
      bus = withReverb(ctx, master, 1.2, 0.35);
    let i = 0;
    const tick = (t, hi) => {
      noiseHit(ctx, bus, t, {
        f: hi ? 3400 : 2700,
        q: 6,
        dur: 0.018,
        peak: 1.2
      });
      tone(ctx, bus, t, {
        f: hi ? 1250 : 940,
        dur: 0.05,
        peak: 0.25,
        type: 'triangle'
      });
      tone(ctx, bus, t, {
        f: hi ? 210 : 180,
        dur: 0.06,
        peak: 0.25
      });
    };
    if (o.beats) {
      const t0 = ctx.currentTime + 0.02;
      for (let k = 0; k < o.beats; k++) tick(t0 + k * every, k % 2 === 0);
      return {
        dur: o.beats * every + 1.2
      };
    }
    let next = ctx.currentTime + 0.05;
    const timer = setInterval(() => {
      while (next < ctx.currentTime + 0.3) {
        tick(next, i++ % 2 === 0);
        next += every;
      }
    }, 100);
    return looper(ctx, master, [() => clearInterval(timer)]);
  };
  S.wind = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02,
      master = gainNode(ctx, out, 0),
      r = rand(5);
    const mk = (f, q, v) => {
      const s = ctx.createBufferSource();
      s.buffer = pinkBuf(ctx);
      s.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = v;
      s.connect(bp).connect(g).connect(master);
      s.start(t, r() * 3);
      return {
        s,
        bp,
        g,
        f
      };
    };
    const layers = [mk(o.strong ? 500 : 380, 0.8, 0.9), mk(o.strong ? 1300 : 900, 6, 0.35), mk(2200, 10, o.strong ? 0.18 : 0.08)];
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
    master.gain.setValueAtTime(0, t);
    master.gain.linearRampToValueAtTime(level, t + 1.5);
    const stops = [() => clearInterval(timer), () => layers.forEach(L => L.s.stop())];
    if (o.sec !== 0) {
      const sec = o.sec || 6;
      master.gain.setValueAtTime(level, t + sec - 1.5);
      master.gain.linearRampToValueAtTime(0, t + sec);
      setTimeout(() => stops.forEach(f => f()), (sec + 0.2) * 1000);
      return {
        dur: sec
      };
    }
    return looper(ctx, master, stops);
  };
  S.keys = (ctx, out, o = {}) => {
    const t0 = ctx.currentTime + 0.02,
      r = rand(404),
      n = (o.shake || 1) * 7;
    const bus = withReverb(ctx, out, 0.5, 0.2);
    for (let i = 0; i < n; i++) {
      const t = t0 + Math.floor(i / 7) * 0.35 + r() * 0.3,
        f = 2300 + r() * 1800;
      [1, 1.62, 2.41].forEach((m, j) => tone(ctx, bus, t, {
        f: f * m,
        dur: 0.08 + r() * 0.12,
        peak: (0.07 + r() * 0.05) / (j + 1)
      }));
      noiseHit(ctx, bus, t, {
        type: 'highpass',
        f: 5000,
        dur: 0.01,
        peak: 0.12,
        offset: r()
      });
    }
    return {
      dur: (o.shake || 1) * 0.35 + 0.6
    };
  };
  S.lockTurn = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      bus = withReverb(ctx, out, 0.5, 0.2);
    const click = (tt, f, v) => {
      noiseHit(ctx, bus, tt, {
        type: 'highpass',
        f: 2500,
        dur: 0.006,
        peak: 0.5 * v
      });
      tone(ctx, bus, tt, {
        f,
        dur: 0.05,
        peak: 0.12 * v,
        type: 'triangle'
      });
    };
    click(t, 2100, 0.6);
    click(t + 0.09, 1900, 0.5);
    noiseHit(ctx, bus, t + 0.1, {
      f: 3000,
      q: 2,
      dur: 0.18,
      peak: 0.08,
      attack: 0.05
    });
    click(t + 0.34, 1300, 1);
    tone(ctx, bus, t + 0.34, {
      f: 160,
      to: 110,
      dur: 0.1,
      peak: 0.4
    });
    return {
      dur: 1.0
    };
  };
  S.typewriter = (ctx, out, o = {}) => {
    const n = o.chars || 14,
      t0 = ctx.currentTime + 0.02,
      r = rand(88),
      bus = withReverb(ctx, out, 0.4, 0.15);
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = 0.7 + r() * 0.3;
      noiseHit(ctx, bus, t, {
        type: 'highpass',
        f: 1800,
        dur: 0.012,
        peak: 0.45 * v,
        offset: r()
      });
      tone(ctx, bus, t, {
        f: 380 + r() * 60,
        to: 250,
        dur: 0.035,
        peak: 0.25 * v,
        type: 'square'
      });
      tone(ctx, bus, t + 0.012, {
        f: 140,
        dur: 0.04,
        peak: 0.25 * v
      });
      t += 0.075 + r() * 0.09 + (r() < 0.15 ? 0.15 : 0);
    }
    if (o.bell !== false) {
      t += 0.12;
      tone(ctx, bus, t, {
        f: 2093,
        dur: 1.2,
        peak: 0.22
      });
      tone(ctx, bus, t, {
        f: 5274,
        dur: 0.5,
        peak: 0.05
      });
      noiseHit(ctx, bus, t + 0.25, {
        f: 900,
        sweep: 2600,
        q: 2,
        attack: 0.03,
        dur: 0.38,
        peak: 0.12
      });
      t += 0.8;
    }
    return {
      dur: t - t0 + 0.4
    };
  };
  S.stamp = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      bus = withReverb(ctx, out, 0.5, 0.15);
    tone(ctx, bus, t, {
      f: 120,
      to: 60,
      glide: 0.08,
      dur: 0.12,
      peak: 0.8
    });
    noiseHit(ctx, bus, t, {
      f: 1100,
      q: 0.8,
      dur: 0.05,
      peak: 0.4
    });
    noiseHit(ctx, bus, t + 0.22, {
      f: 2400,
      q: 2,
      dur: 0.02,
      peak: 0.08
    });
    return {
      dur: 0.8
    };
  };
  S.pageTurn = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02,
      r = rand(o.seed || 9);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf(ctx);
    const hp = ctx.createBiquadFilter(),
      bp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    bp.type = 'bandpass';
    bp.Q.value = 0.7;
    s.connect(hp).connect(bp).connect(g).connect(out);
    bp.frequency.setValueAtTime(2800, t);
    bp.frequency.exponentialRampToValueAtTime(6200, t + 0.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.85, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    s.start(t, r());
    s.stop(t + 0.26);
    for (let k = 0; k < 3; k++) noiseHit(ctx, out, t + 0.02 + r() * 0.15, {
      f: 4200 + r() * 2600,
      q: 2.5,
      dur: 0.005 + r() * 0.006,
      peak: 0.2 + r() * 0.15,
      offset: r()
    });
    noiseHit(ctx, out, t + 0.21, {
      f: 1700,
      q: 0.8,
      dur: 0.04,
      peak: 0.2,
      pink: true
    });
    return {
      dur: 0.35
    };
  };
  S.decide = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      bus = withReverb(ctx, out, 0.8, 0.2);
    tone(ctx, bus, t, {
      f: 988,
      dur: 0.12,
      peak: 0.25,
      type: 'triangle'
    });
    tone(ctx, bus, t + 0.07, {
      f: 1480,
      dur: 0.25,
      peak: 0.25,
      type: 'triangle'
    });
    tone(ctx, bus, t + 0.07, {
      f: 2960,
      dur: 0.15,
      peak: 0.04
    });
    return {
      dur: 0.8
    };
  };
  S.cancel = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      lp = filter(ctx, out, 'lowpass', 2200, 0.7);
    tone(ctx, lp, t, {
      f: 740,
      dur: 0.09,
      peak: 0.22,
      type: 'triangle'
    });
    tone(ctx, lp, t + 0.08, {
      f: 494,
      to: 440,
      dur: 0.18,
      peak: 0.2,
      type: 'triangle'
    });
    return {
      dur: 0.4
    };
  };
  S.unlock = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      bus = withReverb(ctx, out, 2.2, 0.4);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone(ctx, bus, t + i * 0.07, {
        f,
        dur: 0.6,
        peak: 0.16,
        type: 'triangle'
      });
      tone(ctx, bus, t + i * 0.07, {
        f: f * 2,
        dur: 0.3,
        peak: 0.04
      });
    });
    tone(ctx, bus, t + 0.38, {
      f: 2093,
      dur: 1.3,
      peak: 0.12
    });
    noiseHit(ctx, bus, t + 0.3, {
      type: 'highpass',
      f: 7000,
      attack: 0.1,
      dur: 0.6,
      peak: 0.06
    });
    return {
      dur: 2.6
    };
  };
  S.loveSoft = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      bus = withReverb(ctx, out, 3, 0.55);
    [349.23, 440, 523.25, 659.25, 880].forEach((f, i) => {
      const tt = t + i * 0.12;
      tone(ctx, bus, tt, {
        f,
        dur: 1.8,
        peak: 0.13,
        attack: 0.02
      });
      tone(ctx, bus, tt, {
        f: f * 3,
        dur: 0.6,
        peak: 0.02
      });
    });
    return {
      dur: 4.2
    };
  };
  S.bellToll = (ctx, out, o = {}) => {
    const f0 = o.f || 98,
      t = ctx.currentTime + 0.02,
      master = gainNode(ctx, out, 1),
      bus = withReverb(ctx, master, 4, 0.45);
    const lp = filter(ctx, bus, 'lowpass', 3000, 0.7);
    [[0.5, 0.35, 7], [1, 0.3, 5], [1.19, 0.18, 3.5], [1.5, 0.12, 3], [2, 0.12, 2.6], [2.52, 0.06, 1.8], [3.01, 0.05, 1.4], [4.1, 0.03, 1]].forEach(([m, v, d]) => tone(ctx, lp, t, {
      f: f0 * m,
      dur: d,
      peak: v,
      attack: 0.004,
      detune: m * 7 % 5 - 2
    }));
    noiseHit(ctx, lp, t, {
      f: 1800,
      q: 1,
      dur: 0.05,
      peak: 0.25
    });
    const h = looper(ctx, master, []);
    h.dur = 7.5;
    return h;
  };
  const creak = (ctx, out, t, o) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const f = o.from,
      to = o.to,
      len = o.len,
      r = rand(17);
    osc.frequency.setValueAtTime(f, t);
    for (let k = 1; k <= 12; k++) osc.frequency.linearRampToValueAtTime((f + (to - f) * (k / 12)) * (0.85 + r() * 0.3), t + len * k / 12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.peak, t + 0.05);
    g.gain.setValueAtTime(o.peak, t + len * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const b1 = filter(ctx, out, 'bandpass', o.body || 700, 7),
      b2 = filter(ctx, out, 'bandpass', (o.body || 700) * 2.3, 9);
    osc.connect(g);
    g.connect(b1);
    g.connect(b2);
    osc.start(t);
    osc.stop(t + len + 0.05);
  };
  S.doorCreak = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02,
      len = o.len || 1.6,
      bus = withReverb(ctx, out, 1.4, 0.3);
    creak(ctx, bus, t, {
      len,
      from: o.high ? 70 : 45,
      to: o.high ? 120 : 75,
      peak: 0.55,
      body: o.high ? 1100 : 650
    });
    creak(ctx, bus, t + len * 0.35, {
      len: len * 0.5,
      from: 90,
      to: 60,
      peak: 0.25,
      body: 1500
    });
    return {
      dur: len + 1.4
    };
  };
  S.clockHeavy = (ctx, out, o = {}) => {
    const n = o.count || 1,
      every = o.every || 1.0,
      t0 = Number.isFinite(o.at) && o.at > ctx.currentTime ? o.at : ctx.currentTime + 0.02;
    const room = withReverb(ctx, gainNode(ctx, out, 1.25), 2.4, 0.3);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every,
        low = (o.tock ? 1 : 0) ^ i % 2;
      const k = low ? 0.88 : 1;
      tone(ctx, room, t, {
        f: 150 * k,
        to: 104 * k,
        glide: 0.05,
        dur: 0.2,
        peak: 0.42
      });
      tone(ctx, room, t, {
        f: 70 * k,
        to: 48 * k,
        glide: 0.08,
        dur: 0.3,
        peak: 0.34
      });
      noiseHit(ctx, room, t, {
        f: 1600 * k,
        q: 3,
        dur: 0.014,
        peak: 0.16,
        offset: 0.17 * i
      });
      noiseHit(ctx, room, t + 0.003, {
        pink: true,
        type: 'lowpass',
        f: 450 * k,
        dur: 0.07,
        peak: 0.34,
        offset: 0.41 * i
      });
      tone(ctx, room, t + 0.006, {
        f: 131 * k,
        dur: 0.55,
        peak: 0.05
      });
      tone(ctx, room, t + 0.006, {
        f: 262.4 * k,
        dur: 0.35,
        peak: 0.03
      });
    }
    return {
      dur: n * every + 2.4
    };
  };
  const CHIME_DARK = [[65.5, 0.45, 0.5], [131, 1, 0.85], [131.4, 0.55, 0.85], [155.8, 0.28, 1.15], [262, 0.45, 1.3], [263.1, 0.3, 1.3], [392.4, 0.26, 1.8], [707, 0.14, 2.6], [1131, 0.06, 3.4]];
  const CHIME_TRAILER = [[196, 1, 1.4], [392.5, 0.6, 1.4], [588, 0.35, 1.4], [1034, 0.2, 1.4]];
  S.clockChime = (ctx, out, o = {}) => {
    const trailer = o.style === 'trailer';
    const n = o.count || 1,
      every = o.every || (trailer ? 0.7 : 1.6),
      t0 = ctx.currentTime + 0.02,
      len = trailer ? 3.2 : 4;
    const master = gainNode(ctx, out, 1);
    const g = gainNode(ctx, master, trailer ? 0.34 : 0.3);
    const bus = trailer ? g : withReverb(ctx, g, 2, 0.34);
    const stops = [];
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every;
      (trailer ? CHIME_TRAILER : CHIME_DARK).forEach(([f, a, d]) => {
        const osc = ctx.createOscillator(),
          e = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        e.gain.setValueAtTime(0.0001, t);
        e.gain.linearRampToValueAtTime(a, t + 0.004);
        e.gain.setTargetAtTime(0.0001, t + 0.004, Math.min(1 / d, 0.75));
        osc.connect(e).connect(bus);
        osc.start(t);
        osc.stop(t + len + 0.05);
        stops.push(() => osc.stop());
      });
      if (!trailer) {
        tone(ctx, bus, t, {
          f: 92,
          to: 52,
          glide: 0.1,
          dur: 0.25,
          peak: 0.6
        });
        noiseHit(ctx, bus, t, {
          pink: true,
          type: 'lowpass',
          f: 320,
          dur: 0.08,
          peak: 0.5,
          offset: 0.37 * i
        });
      }
    }
    const h = looper(ctx, master, stops);
    h.dur = (n - 1) * every + len + (trailer ? 0 : 2);
    return h;
  };
  S.clockWind = (ctx, out, o = {}) => {
    const n = o.count || 7,
      every = o.every || 0.13,
      t0 = Number.isFinite(o.at) && o.at > ctx.currentTime ? o.at : ctx.currentTime + 0.02,
      r = rand(71);
    const room = withReverb(ctx, gainNode(ctx, out, 3.2), 1.4, 0.26);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * every + (r() - 0.5) * 0.02,
        v = 0.8 + r() * 0.2;
      noiseHit(ctx, room, t, {
        f: 2300 + r() * 500,
        q: 5,
        dur: 0.012,
        peak: 0.22 * v,
        offset: r() * 1.4
      });
      tone(ctx, room, t, {
        f: 360 - i * 6,
        to: 290 - i * 6,
        glide: 0.02,
        dur: 0.035,
        peak: 0.12 * v,
        type: 'triangle'
      });
      noiseHit(ctx, room, t + 0.004, {
        pink: true,
        type: 'lowpass',
        f: 500,
        dur: 0.03,
        peak: 0.16 * v,
        offset: r() * 1.4
      });
    }
    tone(ctx, room, t0, {
      f: 62,
      to: 70,
      glide: n * every,
      hold: n * every,
      dur: 0.3,
      peak: 0.08
    });
    return {
      dur: n * every + 1.4
    };
  };
  S.assault = (ctx, out, o = {}) => {
    const c = store(ctx);
    c.assaultN = (c.assaultN || 0) + 1;
    const n = Math.max(1, Math.min(3, o.count || 1)),
      r = rand(313 + c.assaultN * 17);
    const t0 = ctx.currentTime + 0.02 + (o.swing === false ? 0 : 0.17);
    const room = withReverb(ctx, gainNode(ctx, out, 1.1), 1.3, 0.26);
    if (o.swing !== false) noiseHit(ctx, room, t0 - 0.17, {
      f: 600,
      sweep: 2400,
      q: 1.1,
      attack: 0.13,
      dur: 0.03,
      peak: 0.13,
      offset: r()
    });
    let t = t0;
    for (let i = 0; i < n; i++) {
      const v = Math.min(1.2, 1 + i * 0.1);
      noiseHit(ctx, room, t, {
        f: 1700 + r() * 500,
        q: 1.6,
        dur: 0.028,
        peak: 0.4 * v,
        offset: r()
      });
      tone(ctx, room, t, {
        f: 430 + r() * 40,
        to: 170,
        glide: 0.04,
        dur: 0.06,
        peak: 0.22 * v,
        type: 'triangle'
      });
      tone(ctx, room, t, {
        f: 94 - i * 4,
        to: 34,
        glide: 0.18,
        dur: 0.5,
        peak: 0.6 * v
      });
      noiseHit(ctx, room, t, {
        pink: true,
        type: 'lowpass',
        f: 430,
        dur: 0.22,
        peak: 0.55 * v,
        offset: r()
      });
      if (o.wet !== false) noiseHit(ctx, room, t + 0.012, {
        f: 950,
        sweep: 240,
        q: 4,
        attack: 0.004,
        dur: 0.12,
        peak: 0.17 * v,
        offset: r()
      });
      if (i < n - 1) t += 0.58 + r() * 0.12;
    }
    tone(ctx, room, t + 0.06, {
      f: 56,
      to: 47,
      glide: 1,
      attack: 0.06,
      dur: 1.1,
      peak: 0.12
    });
    return {
      dur: t - ctx.currentTime + 1.6
    };
  };
  S.struggle = (ctx, out, o = {}) => {
    const sec = Math.max(1, Math.min(5, o.sec || 2.4)),
      t0 = ctx.currentTime + 0.02,
      r = rand(919);
    const bus = withReverb(ctx, gainNode(ctx, out, 1.5), 0.9, 0.22);
    for (let t = t0; t < t0 + sec; t += 0.08 + r() * 0.2) {
      noiseHit(ctx, bus, t, {
        f: 1500 + r() * 2400,
        q: 0.8 + r(),
        attack: 0.015 + r() * 0.05,
        dur: 0.05 + r() * 0.12,
        peak: 0.16 + r() * 0.2,
        offset: r()
      });
    }
    for (let k = 0; k < Math.round(sec * 2); k++) {
      noiseHit(ctx, bus, t0 + r() * sec, {
        f: 650 + r() * 600,
        sweep: 330,
        q: 2.2,
        attack: 0.03,
        dur: 0.13,
        peak: 0.2,
        offset: r()
      });
    }
    [0.15, 0.47, 0.76].forEach((p, k) => {
      const t = t0 + p * sec + r() * 0.08;
      tone(ctx, bus, t, {
        f: 118 - k * 10,
        to: 52,
        glide: 0.1,
        dur: 0.2,
        peak: 0.42
      });
      noiseHit(ctx, bus, t, {
        pink: true,
        type: 'lowpass',
        f: 620,
        dur: 0.11,
        peak: 0.36,
        offset: r()
      });
    });
    for (let k = 0; k < Math.round(sec * 1.7); k++) {
      noiseHit(ctx, bus, t0 + 0.18 + k * 0.58 + r() * 0.12, {
        pink: true,
        f: 1250,
        q: 1.2,
        attack: 0.01,
        dur: 0.12,
        peak: 0.55,
        offset: r()
      });
    }
    return {
      dur: sec + 0.6
    };
  };
  S.ringing = (ctx, out, o = {}) => {
    const sec = Math.max(1, Math.min(8, o.sec || 3.2)),
      t = ctx.currentTime + 0.02;
    tone(ctx, out, t, {
      f: 6050,
      attack: 0.35,
      hold: sec - 0.35,
      dur: 1.7,
      peak: 0.05
    });
    tone(ctx, out, t + 0.1, {
      f: 6135,
      attack: 0.5,
      hold: sec - 0.6,
      dur: 1.4,
      peak: 0.028
    });
    tone(ctx, out, t, {
      f: 3020,
      attack: 0.6,
      hold: sec * 0.5,
      dur: 1.2,
      peak: 0.012
    });
    noiseHit(ctx, out, t, {
      pink: true,
      type: 'lowpass',
      f: 210,
      attack: 0.25,
      dur: sec * 0.8,
      peak: 0.22
    });
    return {
      dur: sec + 1.8
    };
  };
  S.fadeAway = (ctx, out, o = {}) => {
    const sec = Math.max(2, Math.min(9, o.sec || 4.5)),
      t = ctx.currentTime + 0.02,
      master = gainNode(ctx, out, 1);
    const s = ctx.createBufferSource();
    s.buffer = pinkBuf(ctx);
    s.loop = true;
    const lp = filter(ctx, master, 'lowpass', 2600, 0.9),
      g = ctx.createGain();
    lp.frequency.setValueAtTime(2600, t);
    lp.frequency.exponentialRampToValueAtTime(110, t + sec);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.75, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    s.connect(g).connect(lp);
    s.start(t, 0.7);
    s.stop(t + sec + 0.1);
    const osc = ctx.createOscillator(),
      og = ctx.createGain(),
      lfo = ctx.createOscillator(),
      lg = ctx.createGain();
    osc.frequency.value = 42;
    lfo.frequency.value = 0.6;
    lg.gain.value = 0.05;
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.14, t + sec * 0.4);
    og.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    lfo.connect(lg).connect(og.gain);
    osc.connect(og).connect(master);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + sec + 0.1);
    lfo.stop(t + sec + 0.1);
    const lpH = filter(ctx, master, 'lowpass', 160, 0.7);
    [[0.7, 0.5], [0.7 + sec * 0.3, 0.32], [0.7 + sec * 0.68, 0.18]].forEach(([d, v]) => {
      tone(ctx, lpH, t + d, {
        f: 56,
        to: 36,
        glide: 0.12,
        dur: 0.18,
        peak: v,
        attack: 0.012
      });
      tone(ctx, lpH, t + d + 0.3, {
        f: 62,
        to: 40,
        glide: 0.08,
        dur: 0.12,
        peak: v * 0.55,
        attack: 0.008
      });
    });
    return {
      dur: sec + 0.2
    };
  };
  S.lastBreath = (ctx, out, o = {}) => {
    const t = ctx.currentTime + 0.02;
    noiseHit(ctx, out, t, {
      pink: true,
      f: 1300,
      sweep: 1750,
      q: 1,
      attack: 0.32,
      dur: 0.14,
      peak: 0.55,
      offset: 0.2
    });
    noiseHit(ctx, out, t + 0.12, {
      pink: true,
      f: 1500,
      q: 1.4,
      attack: 0.05,
      dur: 0.06,
      peak: 0.25,
      offset: 0.9
    });
    const te = t + 0.7,
      len = 2.1;
    const s = ctx.createBufferSource();
    s.buffer = pinkBuf(ctx);
    const bp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(820, te);
    bp.frequency.exponentialRampToValueAtTime(300, te + len);
    g.gain.setValueAtTime(0.0001, te);
    g.gain.exponentialRampToValueAtTime(1.3, te + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, te + len);
    s.connect(bp).connect(g).connect(out);
    s.start(te, 1.3);
    s.stop(te + len + 0.1);
    if (o.rattle !== false) {
      const s2 = ctx.createBufferSource();
      s2.buffer = pinkBuf(ctx);
      const lp = ctx.createBiquadFilter(),
        am = ctx.createGain(),
        env = ctx.createGain(),
        lfo = ctx.createOscillator(),
        lg = ctx.createGain();
      lp.type = 'lowpass';
      lp.frequency.value = 480;
      am.gain.value = 0.5;
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(26, te);
      lfo.frequency.linearRampToValueAtTime(17, te + len);
      lg.gain.value = 0.5;
      env.gain.setValueAtTime(0.0001, te + 0.1);
      env.gain.exponentialRampToValueAtTime(0.5, te + 0.4);
      env.gain.exponentialRampToValueAtTime(0.0001, te + len * 0.8);
      lfo.connect(lg).connect(am.gain);
      s2.connect(lp).connect(am).connect(env).connect(out);
      s2.start(te + 0.1, 2.2);
      lfo.start(te + 0.1);
      s2.stop(te + len);
      lfo.stop(te + len);
    }
    return {
      dur: 0.7 + len + 0.2
    };
  };
  S.fallFloor = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      room = withReverb(ctx, gainNode(ctx, out, 1.2), 1.2, 0.26),
      r = rand(4401);
    tone(ctx, room, t, {
      f: 140,
      to: 80,
      glide: 0.06,
      dur: 0.12,
      peak: 0.3
    });
    noiseHit(ctx, room, t, {
      f: 700,
      q: 1,
      dur: 0.06,
      peak: 0.2,
      offset: r()
    });
    const tb = t + 0.24;
    tone(ctx, room, tb, {
      f: 82,
      to: 34,
      glide: 0.2,
      dur: 0.55,
      peak: 0.62
    });
    noiseHit(ctx, room, tb, {
      pink: true,
      type: 'lowpass',
      f: 380,
      dur: 0.24,
      peak: 0.6,
      offset: r()
    });
    noiseHit(ctx, room, tb + 0.01, {
      f: 520,
      q: 1.3,
      dur: 0.08,
      peak: 0.24,
      offset: r()
    });
    tone(ctx, room, tb + 0.19, {
      f: 300,
      to: 190,
      glide: 0.04,
      dur: 0.07,
      peak: 0.16,
      type: 'triangle'
    });
    noiseHit(ctx, room, tb + 0.19, {
      f: 1100,
      q: 2,
      dur: 0.03,
      peak: 0.14,
      offset: r()
    });
    noiseHit(ctx, room, tb + 0.3, {
      f: 2400,
      q: 0.8,
      attack: 0.08,
      dur: 0.35,
      peak: 0.08,
      offset: r()
    });
    return {
      dur: 1.9
    };
  };
  S.fallSnow = (ctx, out) => {
    const t = ctx.currentTime + 0.02,
      r = rand(5502),
      bus = gainNode(ctx, out, 1.3);
    for (let k = 0; k < 60; k++) {
      noiseHit(ctx, bus, t + Math.pow(r(), 0.7) * 0.28, {
        f: 800 + r() * 2200,
        q: 2 + r() * 3,
        dur: 0.01 + r() * 0.02,
        peak: 0.25 + r() * 0.35,
        offset: r()
      });
    }
    tone(ctx, bus, t + 0.03, {
      f: 66,
      to: 34,
      glide: 0.2,
      dur: 0.4,
      peak: 0.55
    });
    noiseHit(ctx, bus, t, {
      pink: true,
      type: 'lowpass',
      f: 260,
      attack: 0.03,
      dur: 0.3,
      peak: 0.75,
      offset: r()
    });
    noiseHit(ctx, bus, t + 0.25, {
      f: 5200,
      q: 0.5,
      attack: 0.08,
      dur: 0.9,
      peak: 0.05,
      offset: r()
    });
    return {
      dur: 1.5
    };
  };
  S.fallStairs = (ctx, out) => {
    const t0 = ctx.currentTime + 0.02,
      room = withReverb(ctx, gainNode(ctx, out, 1.2), 1.5, 0.3),
      r = rand(6603);
    const at = [0, 0.34, 0.6, 0.8, 0.97, 1.12, 1.3];
    at.forEach((d, i) => {
      const t = t0 + d + r() * 0.03,
        v = 0.65 + r() * 0.35;
      tone(ctx, room, t, {
        f: 120 - r() * 30,
        to: 55,
        glide: 0.08,
        dur: 0.2,
        peak: 0.42 * v
      });
      noiseHit(ctx, room, t, {
        pink: true,
        type: 'lowpass',
        f: 520,
        dur: 0.1,
        peak: 0.36 * v,
        offset: r()
      });
      tone(ctx, room, t + 0.004, {
        f: 330 + r() * 90,
        to: 210,
        glide: 0.03,
        dur: 0.05,
        peak: 0.13 * v,
        type: 'triangle'
      });
      if (i === 2 || i === 5) creak(ctx, room, t + 0.03, {
        len: 0.2,
        from: 40,
        to: 26,
        peak: 0.06,
        body: 820
      });
    });
    const te = t0 + 1.62;
    tone(ctx, room, te, {
      f: 80,
      to: 32,
      glide: 0.22,
      dur: 0.6,
      peak: 0.62
    });
    noiseHit(ctx, room, te, {
      pink: true,
      type: 'lowpass',
      f: 360,
      dur: 0.26,
      peak: 0.6,
      offset: r()
    });
    noiseHit(ctx, room, te + 0.35, {
      f: 2200,
      q: 0.8,
      attack: 0.08,
      dur: 0.3,
      peak: 0.06,
      offset: r()
    });
    return {
      dur: 3.1
    };
  };
  S.musicBox = (ctx, out) => {
    const t0 = ctx.currentTime + 0.02,
      room = withReverb(ctx, gainNode(ctx, out, 0.9), 1.6, 0.32);
    const hz = {
      E5: 659.25,
      D5: 587.33,
      C5: 523.25,
      A4: 440
    };
    [[0, 'E5'], [0.42, 'D5'], [0.84, 'C5'], [1.4, 'A4']].forEach(([d, n], i) => {
      const t = t0 + d,
        f = hz[n],
        v = i === 3 ? 0.9 : 1;
      tone(ctx, room, t, {
        f,
        attack: 0.002,
        dur: 1.5,
        peak: 0.34 * v
      });
      tone(ctx, room, t, {
        f: f * 2,
        attack: 0.002,
        dur: 0.6,
        peak: 0.07 * v
      });
      tone(ctx, room, t, {
        f: f * 5.4,
        attack: 0.001,
        dur: 0.12,
        peak: 0.05 * v
      });
      noiseHit(ctx, room, t, {
        f: 5200,
        q: 3,
        dur: 0.008,
        peak: 0.05 * v,
        offset: 0.17 * i
      });
    });
    return {
      dur: 3.2
    };
  };
  const LIST = [['knock', 'ノック「ドン、ドン！」(木の扉を拳で)', '事件簿: 扉を叩く(kind: heavy 重い扉 / glass 窓ガラス / soft 小さな「コン」)。1打ごとに少しずつ違う', {
    count: 3
  }], ['knockGlass', '窓ガラスを指で叩く「コン……コン」', '事件簿: 窓・鏡を叩く', {
    count: 2
  }], ['knockPound', '扉を荒々しく叩く「ドン！……ドン！」', '事件簿: 拳で重い扉を叩く・叩き続ける(heavy:true で玄関などの重い扉)。叩く間は不揃い', {
    count: 2
  }], ['thudHeavy', '重い物がぶつかる「ゴッ」', '事件簿: 殴る・重い物が落ちる・ぶつかる(hard:true で硬い物)', {}], ['slamHeavy', '重く閉まる扉「バタン……ガチャ」', '事件簿: 扉が閉まる・閉じこめられる', {}], ['stepWood', '木の床の足音', '事件簿: 廊下を歩く・誰かが近づく', {
    count: 4
  }], ['stepSnow', '雪を踏む足音', '事件簿: 雪の庭・足跡を調べる', {
    count: 4
  }], ['heartbeat', '心臓の音「ドクン」', '事件簿: 緊張・推理の問いの直前(beats:0 で止めるまで続く)', {
    beats: 6
  }], ['breath', '息づかい', '事件簿: 隠れている・おびえる(fast:true で早い息)', {
    count: 2
  }], ['drone', '低いうなり', '事件簿: 不穏な場面の下敷き(sec:0 で止めるまで続く)', {
    sec: 8
  }], ['pendulum', '振り子時計「チク・タク」', '事件簿: 選択肢を待つ間・広間(止めるまで続く)', {
    beats: 8
  }], ['wind', '風「ヒュウゥ」', '事件簿: 外の風・吹雪(strong:true)。止めるまで続けるには sec:0', {
    sec: 6
  }], ['keys', '鍵束「チャリ」', '事件簿: 鍵を見つける・管理人が来る', {}], ['lockTurn', '鍵を回す「カチャ……ガチャン」', '事件簿: 扉を開ける・閉じこめられる', {}], ['typewriter', 'タイプライター「カタカタ……チーン」', '事件簿: 調書・手紙を打つ・章の題名', {
    chars: 14
  }], ['stamp', '判子を押す「ポン」', '事件簿: 証拠を確定・解決の印。ほかのモード: ミッション達成の判', {}], ['pageTurn', 'ページをめくる「パラッ」', '事件簿: 手帳・日記を読む。ほかのモード: ヘルプ・図鑑', {}], ['decide', '決定「ピコン」', 'どのモードでも: 決める・選ぶ', {}], ['cancel', '取り消し「ポゥ」', 'どのモードでも: やめる・戻る', {}], ['unlock', '解放「キラララン」', 'どのモードでも: 新しい章・物・機能が開く', {}], ['loveSoft', '恋の場面のやわらかな和音', '事件簿: 心が動く一言。ほかのモード: 好感度が上がる', {}], ['bellToll', '鐘「ゴォーン」(合成版)', '事件簿: 時を告げる・死の知らせ(f で高さ)', {}], ['doorCreak', '扉のきしみ「ギィィ」', '事件簿: 古い扉が開く・地下室への扉(high:true で高め)', {}], ['clockChime', '柱時計の鐘「ゴォーン……」(低く長く不気味に)', '事件簿: 柱時計が鳴る・十二の鐘(count 打・1.6 秒おき。style:trailer で予告編と同じ音)', {
    count: 3
  }], ['clockWind', '柱時計のねじを巻く「ジリ……ジリ……」', '事件簿: ねじを巻く・時計を止める', {
    count: 7
  }], ['clockHeavy', '重い振り子の柱時計「コッ……コッ……」', '事件簿: 選択肢を待つ間・広間(1秒に1打。tock:true で低い方)', {
    count: 4
  }], ['heartbeatRace', '速く強く打つ心臓「ドクドクドク」', '事件簿: 襲われる・逃げる・追いつめられる', {
    beats: 8
  }], ['heartbeatFade', '弱まっていく心臓「ドクン……ドクン…………」', '事件簿: 意識が遠のく・死に近づく(1打ごとに間が広がり、弱く、こもる)', {
    beats: 6
  }], ['assault', '襲う一打「ガッ……ゴッ」', '事件簿: 殴られる・後ろから襲われる瞬間(count で2〜3打)', {}], ['struggle', 'もみ合い「ザッ、ドン、ハッ……」', '事件簿: つかみ合う・振りほどこうとする', {}], ['ringing', '耳鳴り「キーーン」(小さく)', '事件簿: 衝撃のあと・頭を打ったあと', {}], ['fadeAway', '意識が遠のく「……ゥゥゥ」', '事件簿: まわりの音がこもって遠ざかる・意識が切れる', {}], ['lastBreath', '最後の弱い息「……は……ぁ」', '事件簿: 息を引き取る', {}], ['fallFloor', '木の床に倒れる「ドサッ……ゴトッ」', '事件簿: 人が床に崩れ落ちる', {}], ['fallSnow', '雪に倒れる「ザフッ」', '事件簿: 雪の庭・山道で倒れる', {}], ['fallStairs', '階段を落ちる「ドッ、ゴッ、ドドッ……ドサッ」', '事件簿: 階段から突き落とされる・転げ落ちる', {}], ['musicBox', 'オルゴールの子守歌「ポロン……」', '事件簿: オルゴールが鳴る(決め手の子守歌)', {}]];
  root.MH_SE_SYNTH = {
    list: LIST.map(([id, name, scene, demo]) => ({
      id,
      name,
      scene,
      demo
    })),
    play: (id, ctx, out, opts) => {
      const f = S[id];
      if (!f) throw new Error('MH_SE_SYNTH: 知らない音 ' + id);
      return f(ctx, out || ctx.destination, opts || {}) || {
        dur: 0
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
const XMAS_NOVEL_LIB_SYNTH = Object.freeze({
  knock: n => ({
    count: n || 3
  }),
  knockGlass: n => ({
    count: n || 2
  }),
  stepWood: n => ({
    count: n > 1 ? n * 2 : 4
  }),
  stepSnow: n => ({
    count: n > 1 ? n * 2 : 4
  }),
  heartbeat: n => ({
    beats: n > 1 ? n * 2 : 4
  }),
  breath: n => ({
    count: n || 1
  }),
  drone: () => ({
    sec: 6
  }),
  pendulum: n => ({
    beats: n > 1 ? n * 4 : 6
  }),
  wind: n => ({
    sec: 5,
    strong: n >= 2
  }),
  typewriter: () => ({
    chars: 14
  }),
  heartbeatRace: n => ({
    beats: n > 1 ? n * 2 : 8
  }),
  heartbeatFade: n => ({
    beats: n > 1 ? n * 2 : 6
  }),
  assault: n => ({
    count: n || 1
  })
});
const XMAS_NOVEL_LIB_FILE_GAP = 1700;
const xmasNovelLibFile = id => `audio/se-xmas-${id}.mp3`;
let xmasNovelLibTimers = [];
let xmasNovelLibHandles = [];
const xmasNovelLibCancel = () => {
  xmasNovelLibTimers.forEach(t => clearTimeout(t));
  xmasNovelLibTimers = [];
};
const xmasNovelLibStopAll = fade => {
  xmasNovelLibCancel();
  const hs = xmasNovelLibHandles;
  xmasNovelLibHandles = [];
  const f = Number.isFinite(fade) && fade > 0 ? fade : 0.25;
  hs.forEach(h => {
    try {
      if (h && typeof h.stop === 'function') h.stop(f);
    } catch (e) {}
  });
};
const xmasNovelLibKeep = h => {
  if (h) {
    xmasNovelLibHandles = [...xmasNovelLibHandles.slice(-15), h];
  }
};
const XMAS_NOVEL_SE_TRIM_DB = Object.freeze({
  'L.knockGlass': 4.5,
  'L.stepWood': 2.5,
  'L.stepSnow': 6,
  'L.drone': -2,
  'L.pendulum': 6,
  'L.keys': 3.5,
  'L.lockTurn': 2,
  'L.decide': 4,
  'L.cancel': 5.5,
  'L.bellToll': -3,
  'L.doorCreak': 4,
  'L.clockChime': -4,
  'F.clock-strike': -2.5,
  'F.door-slam-far': -2,
  'F.fall-heavy': -3.5,
  'F.knock-wood-1': -7,
  'F.knock-wood-2': -7,
  'F.knock-wood-3': -7,
  'F.knock-heavy-1': -6,
  'F.knock-heavy-2': -6
});
const xmasNovelSeTrimGain = kind => {
  const db = XMAS_NOVEL_SE_TRIM_DB[kind];
  return Number.isFinite(db) ? Math.pow(10, db / 20) : 1;
};
const XMAS_NOVEL_LIB_CLOCK_IDS = Object.freeze(['pendulum', 'clockHeavy']);
const xmasNovelLibBusOf = id => XMAS_NOVEL_LIB_CLOCK_IDS.includes(id) ? 'clock' : 'se';
const xmasNovelLibPlay = (kind, n, vol, more) => {
  try {
    if (typeof Audio_ === 'undefined' || !Audio_) return;
    const id = String(kind || '').slice(2);
    if (/^F\./.test(kind)) {
      const play = typeof Audio_.fgPlaySeFile === 'function' ? Audio_.fgPlaySeFile : Audio_.playSeFile;
      if (typeof play !== 'function') return;
      const file = id === 'bell-toll-omen' && n >= 3 ? 'bell-toll-omen-x3' : id;
      const times = id === 'clock-strike' ? Math.max(1, Math.min(13, n || 1)) : 1;
      for (let i = 0; i < times; i += 1) {
        const trim = XMAS_NOVEL_SE_TRIM_DB[`F.${file}`] ?? XMAS_NOVEL_SE_TRIM_DB[kind];
        const go = () => {
          Promise.resolve(play(xmasNovelLibFile(file), Number.isFinite(trim) ? {
            db: trim
          } : undefined)).then(xmasNovelLibKeep).catch(() => {});
        };
        if (i === 0) go();else xmasNovelLibTimers.push(setTimeout(go, i * XMAS_NOVEL_LIB_FILE_GAP));
      }
      return;
    }
    if (/^L\./.test(kind) && typeof Audio_.nvSynthOut === 'function' && typeof window !== 'undefined' && window.MH_SE_SYNTH) {
      const opts = {
        ...(XMAS_NOVEL_LIB_SYNTH[id] ? XMAS_NOVEL_LIB_SYNTH[id](n) : {}),
        ...(more && typeof more === 'object' ? more : {})
      };
      Promise.resolve(Audio_.nvSynthOut(xmasNovelLibBusOf(id))).then(o => {
        if (!o || !o.ctx || !o.out) return;
        const gv = (Number.isFinite(vol) && vol >= 0 && vol <= 2 ? vol : 1) * xmasNovelSeTrimGain(kind);
        const g = o.ctx.createGain();
        g.gain.value = gv;
        g.connect(o.out);
        const h = window.MH_SE_SYNTH.play(id, o.ctx, g, opts);
        let done = false;
        xmasNovelLibKeep({
          dur: h && h.dur,
          stop: (fade = 0.25) => {
            if (done) return;
            done = true;
            try {
              const t = o.ctx.currentTime;
              g.gain.cancelScheduledValues(t);
              g.gain.setValueAtTime(g.gain.value, t);
              g.gain.linearRampToValueAtTime(0, t + fade);
            } catch (e) {}
            setTimeout(() => {
              try {
                if (h && typeof h.stop === 'function') h.stop(0.05);
              } catch (e) {}
              try {
                g.disconnect();
              } catch (e) {}
            }, Math.round(fade * 1000) + 80);
          }
        });
      }).catch(() => {});
    }
  } catch (e) {}
};
let xmasNovelPageAt = 0;
const xmasNovelPageSe = () => {
  const now = Date.now();
  if (now - xmasNovelPageAt < 120) return;
  xmasNovelPageAt = now;
  xmasNovelLibPlay('L.pageTurn', 0, 0.35);
};
const XMAS_NOVEL_CLOCK_EVERY = 1000;
const XMAS_NOVEL_CLOCK_FILES = Object.freeze({
  tick: 'F.clock-tick',
  tock: 'F.clock-tock'
});
const xmasNovelClockBufs = new WeakMap();
const xmasNovelClockLoad = ctx => {
  let c = xmasNovelClockBufs.get(ctx);
  if (c) return c;
  c = {};
  xmasNovelClockBufs.set(ctx, c);
  Object.keys(XMAS_NOVEL_CLOCK_FILES).forEach(k => {
    const url = xmasNovelLibFile(XMAS_NOVEL_CLOCK_FILES[k].slice(2));
    fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))).then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))).then(buf => {
      c[k] = buf;
    }).catch(() => {});
  });
  return c;
};
let xmasNovelClockN = 0;
const xmasNovelClockPlay = (ctx, out, tock, vol) => {
  try {
    if (!ctx || !out) return false;
    const bufs = xmasNovelClockLoad(ctx);
    xmasNovelClockN += 1;
    const t = ctx.currentTime + 0.01 + Math.random() * 0.006;
    const v = (Number.isFinite(vol) ? vol : 1) * (0.88 + Math.random() * 0.12);
    const buf = bufs[tock ? 'tock' : 'tick'];
    if (buf) {
      const src = ctx.createBufferSource(),
        g = ctx.createGain();
      src.buffer = buf;
      src.playbackRate.value = 0.994 + Math.random() * 0.012;
      g.gain.value = v;
      src.connect(g).connect(out);
      src.start(t);
    }
    if (!buf && typeof window !== 'undefined' && window.MH_SE_SYNTH) {
      const g2 = ctx.createGain();
      g2.gain.value = v;
      g2.connect(out);
      window.MH_SE_SYNTH.play('clockHeavy', ctx, g2, {
        count: 1,
        tock: !!tock,
        at: t
      });
    }
    return true;
  } catch (e) {
    return false;
  }
};
let xmasNovelClockWaiting = false;
const xmasNovelClockTick = tock => {
  try {
    if (typeof Audio_ === 'undefined' || !Audio_) return;
    if (typeof Audio_.nvSynthOut === 'function') {
      Promise.resolve(Audio_.nvSynthOut('clock')).then(o => {
        if (o && o.ctx && o.out) xmasNovelClockPlay(o.ctx, o.out, !!tock, 1);
      }).catch(() => {});
      return;
    }
    const fn = (Audio_.fgSe || Audio_.se || {}).nvClockTick;
    if (typeof fn === 'function') fn(!tock);
  } catch (e) {}
};
const XMAS_NOVEL_PINK_ART = Object.freeze({
  mask: {
    src: 'images/story-sil/pink_01_erubin_shirase_mask.png',
    who: ['erubin', 'shirase'],
    tone: true
  },
  kiss: {
    src: 'images/story-sil/pink_02_erubin_shirase_kiss.png',
    who: ['erubin', 'shirase'],
    tone: true
  },
  lean: {
    src: 'images/story-sil/pink_03_erubin_shirase_lean.png',
    who: ['erubin', 'shirase'],
    tone: true
  },
  shoulder: {
    src: 'images/story-sil/pink_04_dra_kuroba_shoulder.png',
    who: ['dra', 'kuroba'],
    tone: true
  },
  cheek: {
    src: 'images/story-sil/pink_05_dra_kuroba_cheek.png',
    who: ['dra', 'kuroba'],
    tone: true
  },
  topple: {
    src: 'images/story-sil/pink_06_dra_kuroba_topple.png',
    who: ['dra', 'kuroba'],
    tone: true
  },
  candle: {
    src: 'images/story-sil/pink_07_haitani_ichika_candle.png',
    who: ['haitani', 'ichika'],
    tone: true
  },
  hand: {
    src: 'images/story-sil/pink_08_haitani_ichika_hand.png',
    who: ['haitani', 'ichika'],
    tone: true
  },
  tiptoe: {
    src: 'images/story-sil/pink_09_haitani_ichika_cheek.png',
    who: ['haitani', 'ichika'],
    tone: true
  },
  hug: {
    src: 'images/story-sil/pink_10_momosuke_mochimaru_hug_v2.png',
    who: ['momosuke', 'mochimaru'],
    tone: true
  },
  pile: {
    src: 'images/story-sil/pink_11_momosuke_mochimaru_pile_v2.png',
    who: ['momosuke', 'mochimaru', 'kiki', 'atsu', 'myua'],
    tone: true
  },
  kagami: {
    src: 'images/story-sil/pink_12_mochimaru_kagami_v2.png',
    who: ['mochimaru']
  }
});
const XMAS_NOVEL_PINK_CUES = Object.freeze({
  'SK-E1': [[/窓辺の影は、えるびんと白瀬/, 'mask'], [/仮面を顔の前に上げた/, 'mask'], [/カーテンのこちら側/, 'mask']],
  'END-S1': [[/カメラを下ろした/, 'mask'], [/影が、ゆっくり重なった/, 'kiss', 'close'], [/額だけを残して/, 'lean'], [/カーテンのこちら側/, 'lean'], [/明け方|灯りが戻|写真は1枚も/, null]],
  'END-S2': [[/ばっと離れた/, 'mask'], [/仮面は、白瀬の手/, 'mask'], [/集合写真|焼き増し/, null]],
  'SK-D1': [[/暖炉の前の影は、ドラと黒羽/, 'shoulder'], [/肩と肩が、くっついた/, 'shoulder']],
  'END-S3': [[/2つの影を壁に映して/, 'shoulder'], [/ドラの影のほうへ、かがんだ/, 'cheek'], [/毛布の半分/, 'shoulder'], [/次の朝/, null]],
  'END-S4': [[/横に倒れた/, 'topple'], [/灯りが戻った/, null]],
  'SK-H1': [[/ピアノのそばの影は、灰谷とイチーカ/, 'candle']],
  'END-S5': [[/ピアノが鳴った/, 'candle'], [/手袋を片方ずつ外した/, 'hand'], [/頬に/, 'tiptoe', 'close'], [/背中を向けて立って/, 'tiptoe'], [/次の朝|その日いちにち/, null]],
  'END-S6': [[/手袋を片方だけ持ったまま/, 'hand'], [/ただ並んでいるだけ/, 'candle'], [/次の朝/, null]],
  'SK-M1': [[/ふわふわの耳の影と/, 'hug']],
  'END-S7': [[/両腕でぎゅっと抱えて/, 'hug'], [/毛布のかたまり/, 'pile'], [/毛布の反対側/, 'hug']],
  'END-S8': [[/白っぽい何か|鏡もち/, 'kagami'], [/もちまるのおやつ/, null]]
});
const XMAS_NOVEL_PINK_OLD_SCENES = Object.freeze([]);
const xmasNovelPinkTabOf = (scene, row) => {
  const cues = scene && scene.pink && XMAS_NOVEL_PINK_CUES[scene.id];
  if (!cues || !row || !Array.isArray(scene.rows)) return null;
  let cur = null;
  let close = false;
  for (const r of scene.rows) {
    if (r && r.t === 'band') {
      const hit = cues.find(([re]) => re.test(String(r.x || '')));
      if (hit) {
        cur = hit[1];
        close = hit[2] === 'close';
      }
    }
    if (r === row) break;
  }
  const a = cur ? XMAS_NOVEL_PINK_ART[cur] : null;
  return a ? {
    key: cur,
    src: a.src,
    who: a.who,
    tone: !!a.tone,
    close
  } : null;
};
const xmasNovelPinkTabFor = (scene, row) => {
  const t = xmasNovelPinkTabOf(scene, row);
  if (!t) return null;
  if (row.t === 'band') return t;
  if (row.t === 'line' && row.w && t.who.includes(row.w)) return t;
  return null;
};
const XMAS_NOVEL_PINK_LOOK = 'rose';
const XMAS_NOVEL_PINK_LOOKS = Object.freeze({
  teal: {
    flood: '#4cc3cf',
    op: 0.78,
    tone: '-0.457 -0.457 -0.457 0 1.39  -0.19 -0.19 -0.19 0 1.246  -0.152 -0.152 -0.152 0 1.197  0 0 0 0.8 0'
  },
  glow: {
    flood: '#ffd0e6',
    op: 0.74,
    tone: '0 0 0 0 1  -0.198 -0.198 -0.198 0 1.256  -0.09 -0.09 -0.09 0 1.116  0 0 0 0.76 0'
  },
  rose: {
    flood: '#f07fb5',
    op: 0.8,
    tone: '-0.045 -0.045 -0.045 0 1.058  -0.315 -0.315 -0.315 0 1.257  -0.189 -0.189 -0.189 0 1.174  0 0 0 0.82 0'
  }
});
const XmasNovelSilDefs = () => {
  const lk = XMAS_NOVEL_PINK_LOOKS[XMAS_NOVEL_PINK_LOOK] || XMAS_NOVEL_PINK_LOOKS.teal;
  return React.createElement("svg", {
    width: "0",
    height: "0",
    style: {
      position: 'absolute',
      width: 0,
      height: 0
    },
    "aria-hidden": "true",
    "data-xmas-novel-sil-defs": true
  }, React.createElement("filter", {
    id: "mh-nv-sil-pink",
    colorInterpolationFilters: "sRGB"
  }, React.createElement("feFlood", {
    floodColor: lk.flood,
    floodOpacity: lk.op
  }), React.createElement("feComposite", {
    in2: "SourceAlpha",
    operator: "in"
  })), React.createElement("filter", {
    id: "mh-nv-sil-pinktone",
    colorInterpolationFilters: "sRGB"
  }, React.createElement("feColorMatrix", {
    type: "matrix",
    values: lk.tone
  })), React.createElement("filter", {
    id: "mh-nv-sil-black",
    colorInterpolationFilters: "sRGB"
  }, React.createElement("feFlood", {
    floodColor: "#030204"
  }), React.createElement("feComposite", {
    in2: "SourceAlpha",
    operator: "in"
  })), React.createElement("filter", {
    id: "mh-nv-sil-ghost",
    colorInterpolationFilters: "sRGB"
  }, React.createElement("feFlood", {
    floodColor: "#eef5ff",
    floodOpacity: "0.92"
  }), React.createElement("feComposite", {
    in2: "SourceAlpha",
    operator: "in"
  })));
};
const XMAS_NOVEL_PINK_BOKEH = Object.freeze([{
  x: 12,
  y: 24,
  s: 46,
  d: 0,
  t: 17
}, {
  x: 78,
  y: 18,
  s: 30,
  d: -6,
  t: 21
}, {
  x: 64,
  y: 52,
  s: 58,
  d: -11,
  t: 24
}, {
  x: 28,
  y: 64,
  s: 26,
  d: -3,
  t: 19
}, {
  x: 88,
  y: 70,
  s: 40,
  d: -14,
  t: 23
}, {
  x: 46,
  y: 34,
  s: 20,
  d: -8,
  t: 16
}]);
const XmasNovelPinkBokeh = () => React.createElement("div", {
  className: "mh-nv-bokeh",
  "aria-hidden": "true",
  "data-xmas-novel-pink-bokeh": true
}, XMAS_NOVEL_PINK_BOKEH.map((b, i) => React.createElement("i", {
  key: i,
  style: {
    left: `${b.x}%`,
    top: `${b.y}%`,
    width: b.s,
    height: b.s,
    animationDelay: `${b.d}s`,
    animationDuration: `${b.t}s`
  }
})));
const XMAS_NOVEL_PINK_TITLE_ROW = 'SK-1-1';
const XMAS_NOVEL_PINK_HEARTS = Object.freeze([{
  x: 14,
  y: 30,
  s: 22,
  d: 0.9
}, {
  x: 82,
  y: 22,
  s: 16,
  d: 1.3
}, {
  x: 74,
  y: 64,
  s: 26,
  d: 1.1
}, {
  x: 22,
  y: 70,
  s: 14,
  d: 1.6
}, {
  x: 54,
  y: 12,
  s: 12,
  d: 1.9
}]);
const XmasNovelPinkTitle = () => React.createElement("div", {
  className: "mh-nv-pinktitle",
  "aria-hidden": "true",
  "data-xmas-novel-pink-title": true
}, XMAS_NOVEL_PINK_HEARTS.map((h, i) => React.createElement("svg", {
  key: i,
  className: "heart",
  viewBox: "0 0 32 30",
  style: {
    left: `${h.x}%`,
    top: `${h.y}%`,
    width: h.s,
    height: h.s,
    animationDelay: `${h.d}s`
  }
}, React.createElement("path", {
  d: "M16 29 C6 21 1 15 1 9 C1 4 5 1 9 1 C12 1 14.5 3 16 5.5 C17.5 3 20 1 23 1 C27 1 31 4 31 9 C31 15 26 21 16 29 Z"
}))), React.createElement("div", {
  className: "ttl"
}, "影だけの夜"), React.createElement("div", {
  className: "sub"
}, "― もしもの話 ―"));
const XMAS_NOVEL_DEATH_ART = Object.freeze({
  atsu_reach: {
    src: 'images/story-sil/deaths_01_atsu_reach.png',
    w: 1988,
    h: 561,
    flip: true
  },
  sorashido_reach: {
    src: 'images/story-sil/deaths_02_sorashido_reach.png',
    w: 1829,
    h: 896
  },
  atsu_sit: {
    src: 'images/story-sil/deaths_03_atsu_sit.png',
    w: 1548,
    h: 1040,
    up: true
  },
  sorashido_sit: {
    src: 'images/story-sil/deaths_04_sorashido_sit.png',
    w: 1357,
    h: 921,
    up: true
  },
  atsu_desk: {
    src: 'images/story-sil/deaths_05_atsu_desk.png',
    w: 1202,
    h: 1045,
    up: true
  },
  sorashido_desk: {
    src: 'images/story-sil/deaths_06_sorashido_desk.png',
    w: 1264,
    h: 985,
    up: true
  },
  kuroba: {
    src: 'images/story-sil/deaths_07_kuroba_prone.png',
    w: 1546,
    h: 1041,
    flip: true
  },
  shirase: {
    src: 'images/story-sil/deaths_08_shirase_sit.png',
    w: 1147,
    h: 1027,
    up: true
  },
  erubin: {
    src: 'images/story-sil/deaths_09_erubin_reach.png',
    w: 1553,
    h: 963
  },
  momosuke: {
    src: 'images/story-sil/deaths_10_momosuke_supine.png',
    w: 1714,
    h: 932,
    flip: true
  },
  mochimaru: {
    src: 'images/story-sil/deaths_11_mochimaru_reach_v2.png',
    w: 1751,
    h: 650
  },
  kiki: {
    src: 'images/story-sil/deaths_12_kiki_supine.png',
    w: 1693,
    h: 984,
    flip: true
  },
  kyuko: {
    src: 'images/story-sil/deaths_13_kyuko_side.png',
    w: 1408,
    h: 1017
  },
  myua: {
    src: 'images/story-sil/deaths_14_myua_curl.png',
    w: 1486,
    h: 1048,
    up: true
  },
  kanon: {
    src: 'images/story-sil/deaths_15_kanon_prone.png',
    w: 1700,
    h: 721
  },
  atsu_kyuko: {
    src: 'images/story-sil/deaths_16_atsu_kyuko_pile.png',
    w: 1588,
    h: 849,
    pair: ['atsu', 'kyuko']
  },
  atsu_supine: {
    src: 'images/story-sil/deaths_17_atsu_supine.png',
    w: 1717,
    h: 695
  },
  sorashido_supine: {
    src: 'images/story-sil/deaths_18_sorashido_supine.png',
    w: 1718,
    h: 891,
    flip: true
  },
  ichika: {
    src: 'images/story-sil/deaths_19_ichika_prone.png',
    w: 1503,
    h: 875
  },
  dra: {
    src: 'images/story-sil/deaths_20_dra_slump.png',
    w: 1056,
    h: 858,
    up: true
  },
  issa: {
    src: 'images/story-sil/deaths_21_issa_supine.png',
    w: 1682,
    h: 798,
    flip: true
  },
  atsu_twisted: {
    src: 'images/story-sil/deaths_22_atsu_twisted_alt_high_angle.png',
    w: 1713,
    h: 939
  },
  sorashido_twisted: {
    src: 'images/story-sil/deaths_23_sorashido_twisted_alt_high_angle.png',
    w: 1681,
    h: 946
  },
  atsu_side: {
    src: 'images/story-sil/deaths_24_atsu_side.png',
    w: 1670,
    h: 556
  },
  sorashido_side: {
    src: 'images/story-sil/deaths_25_sorashido_side.png',
    w: 1667,
    h: 516
  },
  atsu_crouch: {
    src: 'images/story-sil/deaths_26_atsu_crouch.png',
    w: 1547,
    h: 1055,
    up: true
  },
  sorashido_crouch: {
    src: 'images/story-sil/deaths_27_sorashido_crouch.png',
    w: 1204,
    h: 1234,
    up: true
  }
});
const XMAS_NOVEL_DEATH_POSE_WORDS = Object.freeze([['desk', /突っ伏/], ['crouch', /うずくま/], ['sit', /椅子|座りこ|座った|もたれ/], ['supine', /仰向け|あおむけ|見上げ/], ['twisted', /ねじれ/], ['side', /横向き/]]);
const xmasNovelDeathTexts = (rows, who, flags) => {
  const lead = flags && flags.f_A1 === 2 ? 'sorashido' : 'atsu';
  const res = b => b === 'lead' ? lead : b === 'partner' ? lead === 'atsu' ? 'sorashido' : 'atsu' : b;
  const list = Array.isArray(rows) ? rows.filter(r => r && r.body) : [];
  const own = list.filter(r => r.body === who || Array.isArray(r.bodyWith) && r.bodyWith.includes(who));
  const role = list.filter(r => /^(lead|partner)$/.test(r.body) && res(r.body) === who);
  const rec = Array.isArray(rows) ? rows.filter(r => r && !r.body && r.death && res(r.death.w) === who) : [];
  return [...own, ...role, ...rec].map(r => String(r.x || ''));
};
const xmasNovelDeathArtFor = (who, rows, flags, others = []) => {
  if (!who) return null;
  if ((who === 'atsu' || who === 'kyuko') && others.includes(who === 'atsu' ? 'kyuko' : 'atsu')) return {
    key: 'atsu_kyuko',
    ...XMAS_NOVEL_DEATH_ART.atsu_kyuko
  };
  let pose = '';
  for (const t of xmasNovelDeathTexts(rows, who, flags)) {
    const hit = XMAS_NOVEL_DEATH_POSE_WORDS.find(([, re]) => re.test(t));
    if (hit) {
      pose = hit[0];
      break;
    }
  }
  const key = who === 'atsu' || who === 'sorashido' ? `${who}_${pose || 'reach'}` : who;
  const a = XMAS_NOVEL_DEATH_ART[key];
  return a ? {
    key,
    ...a
  } : null;
};
const XMAS_NOVEL_GHOST_ART = Object.freeze({
  window: {
    src: 'images/story-sil/ghost_01_kanon_window.png',
    mark: 'ghostwin',
    frame: 'far'
  },
  kneel: {
    src: 'images/story-sil/ghost_02_kanon_kneel.png',
    mark: 'ghostkneel',
    frame: 'pair'
  }
});
const XMAS_NOVEL_GHOST_ROWS = Object.freeze({
  'KG-1-15': 'window',
  'KG-1-16a': 'window',
  'KG-1-16s': 'window',
  'KG-1-17': 'window',
  'KG-4-6': 'kneel',
  'KG-4-7': 'kneel',
  'KG-4-8': 'kneel',
  'KG-4-9': 'kneel',
  'KG-4-10': 'kneel',
  'KG-12-5': 'window',
  'KG-12-6': 'window',
  'KG-12-7': 'window',
  'KG-12-8': 'window',
  'KG-12-9': 'window',
  'KG-12-10': 'window',
  'KG-12-11': 'window',
  'KG-13-1': 'window',
  'KG-13-2': 'window',
  'KG-13-3': 'window',
  'KG-13-15': 'window',
  'KG-13-16': 'window',
  'KG3-1': 'window',
  'KG3-2': 'window',
  'KG3-3': 'window',
  'KG4-1': 'window',
  'KG4-2': 'window',
  'KG4-3': 'window',
  'KG4-4': 'window'
});
const xmasNovelGhostFor = (scene, row) => {
  if (!row || !row.id || !Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GHOST_ROWS, row.id)) return null;
  const a = XMAS_NOVEL_GHOST_ART[XMAS_NOVEL_GHOST_ROWS[row.id]];
  return a ? {
    key: XMAS_NOVEL_GHOST_ROWS[row.id],
    src: a.src,
    mark: a.mark,
    frame: a.frame
  } : null;
};
