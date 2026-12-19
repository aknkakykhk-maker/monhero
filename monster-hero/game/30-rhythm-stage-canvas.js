const RHYTHM_STAGE_CANVAS_KEY = 'mh_rhythm_stage_canvas_v1';
const rhythmStageCanvasPreference = () => {
  try {
    if (typeof localStorage === 'undefined') return '';
    const v = localStorage.getItem(RHYTHM_STAGE_CANVAS_KEY);
    return v === 'on' || v === 'off' ? v : '';
  } catch {
    return '';
  }
};
const rhythmStageCanvasSetPreference = value => {
  const next = value === 'on' || value === 'off' ? value : '';
  try {
    if (typeof localStorage !== 'undefined') {
      if (next) localStorage.setItem(RHYTHM_STAGE_CANVAS_KEY, next);else localStorage.removeItem(RHYTHM_STAGE_CANVAS_KEY);
    }
  } catch {}
  return next;
};
const rhythmStageCanvasWanted = () => rhythmStageCanvasPreference() !== 'off';
const rhythmStageParseGradient = (text, vars = {}) => {
  const m = /^linear-gradient\(\s*to bottom\s*,(.*)\)\s*$/.exec(String(text || ''));
  if (!m) return null;
  const parts = [];
  let depth = 0,
    cur = '';
  for (const ch of m[1]) {
    if (ch === '(') depth++;else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  const stops = [];
  for (const raw of parts) {
    const c = /^\s*rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)\s*(.+?)\s*$/.exec(raw);
    if (!c) return null;
    let pos = c[5].replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g, (_, name, fallback) => {
      const v = String(vars[name] || '').trim();
      return v || String(fallback || '').trim();
    });
    const inner = /^calc\((.*)\)$/.exec(pos);
    if (inner) pos = inner[1];
    let sum = 0,
      rest = pos.replace(/\s+/g, '');
    if (!/^[+-]?[\d.]+%([+-][\d.]+%)*$/.test(rest)) return null;
    rest.replace(/([+-]?)([\d.]+)%/g, (_, sign, num) => {
      sum += (sign === '-' ? -1 : 1) * Number(num);
      return '';
    });
    stops.push({
      t: sum / 100,
      r: Number(c[1]),
      g: Number(c[2]),
      b: Number(c[3]),
      a: Number(c[4])
    });
  }
  if (stops.length < 2 || stops.some(s => ![s.t, s.r, s.g, s.b, s.a].every(Number.isFinite))) return null;
  for (let i = 0; i < stops.length; i++) stops[i].t = Math.max(i ? stops[i - 1].t : 0, Math.min(1, stops[i].t));
  if (stops[0].t > 0) stops.unshift({
    ...stops[0],
    t: 0
  });
  if (stops[stops.length - 1].t < 1) stops.push({
    ...stops[stops.length - 1],
    t: 1
  });
  const mixCss = (p, q, k) => {
    const a = p.a + (q.a - p.a) * k,
      f = c => a > 0 ? (p[c] * p.a * (1 - k) + q[c] * q.a * k) / a : p[c] + (q[c] - p[c]) * k;
    return {
      t: p.t + (q.t - p.t) * k,
      r: f('r'),
      g: f('g'),
      b: f('b'),
      a
    };
  };
  const out = [stops[0]];
  for (let i = 1; i < stops.length; i++) {
    const p = stops[i - 1],
      q = stops[i],
      mid = mixCss(p, q, .5);
    const err = Math.max(Math.abs(mid.r - (p.r + q.r) / 2), Math.abs(mid.g - (p.g + q.g) / 2), Math.abs(mid.b - (p.b + q.b) / 2)) * mid.a;
    const parts = q.t > p.t ? Math.max(1, Math.min(4, Math.ceil(Math.sqrt(err / 2)))) : 1;
    for (let k = 1; k < parts; k++) out.push(mixCss(p, q, k / parts));
    out.push(q);
  }
  return out;
};
const RHYTHM_STAGE_CANVAS = (() => {
  const TAP_MS = 460,
    TAP_HOLD = .3,
    TAP_LOW = .3,
    FADE_MS = 0,
    TRACE_MS = 0,
    GL_STOPS = 6;
  const nowMs = () => typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
  let on = false,
    failed = false,
    subs = [],
    traceMask = 0,
    light = false,
    stops = null,
    chunks = null,
    geoKey = '',
    geo = null,
    idle = null,
    idleQueued = false,
    drawn = 0,
    gradientText = '';
  const blank = () => ({
    lit: false,
    off: false,
    litAt: 0,
    fadeFrom: 0,
    fadeAt: 0,
    fadeMs: 0,
    fadeLinear: false
  });
  const count = () => typeof RHYTHM_SUB_LANE_COUNT === 'number' ? RHYTHM_SUB_LANE_COUNT : 12;
  const reset = () => {
    subs = Array.from({
      length: count()
    }, blank);
    traceMask = 0;
    stops = null;
    chunks = null;
    geoKey = '';
    geo = null;
    idleQueued = false;
    drawn = 0;
    failed = false;
  };
  const tapLevel = e => {
    if (e <= TAP_MS * TAP_HOLD) return 1;
    if (e >= TAP_MS) return TAP_LOW;
    return 1 - (1 - TAP_LOW) * rhythmStageEaseOut((e - TAP_MS * TAP_HOLD) / (TAP_MS * (1 - TAP_HOLD)));
  };
  const fadeLevel = (from, e, ms, linear) => {
    if (!(from > 0) || !(ms > 0)) return 0;
    const k = e / ms;
    if (k >= 1) return 0;
    if (!(k > 0)) return from;
    return from * (1 - (linear ? k : rhythmStageEaseOut(k)));
  };
  const levelOf = (s, t) => {
    if (s.lit && !s.off) return light ? 1 : tapLevel(Math.max(0, t - s.litAt));
    return light ? 0 : fadeLevel(s.fadeFrom, t - s.fadeAt, s.fadeMs, s.fadeLinear);
  };
  const fade = (s, t, ms, linear) => {
    s.fadeFrom = levelOf(s, t);
    s.fadeAt = t;
    s.fadeMs = ms;
    s.fadeLinear = linear;
  };
  const queueIdle = () => {
    if (idleQueued || !idle || typeof requestAnimationFrame !== 'function') return;
    idleQueued = true;
    requestAnimationFrame(() => {
      idleQueued = false;
      if (on && idle) try {
        idle();
      } catch (e) {}
    });
  };
  const setLit = (index, want) => {
    const s = subs[index];
    if (!s || s.lit === want) return;
    const t = nowMs();
    if (want) {
      s.lit = true;
      s.litAt = t;
    } else {
      if (!s.off) fade(s, t, FADE_MS, false);
      s.lit = false;
    }
    queueIdle();
  };
  const setTrace = mask => {
    const next = Number(mask) || 0;
    if (next === traceMask) return;
    const t = nowMs();
    for (let i = 0; i < subs.length; i++) {
      const off = !!(next >> i & 1),
        s = subs[i];
      if (off === s.off) continue;
      if (off) {
        if (s.lit) fade(s, t, TRACE_MS, true);
        s.off = true;
      } else {
        s.off = false;
        if (s.lit) s.litAt = t;
      }
    }
    traceMask = next;
  };
  const geometry = (w, h) => {
    const steps = typeof RHYTHM_PROJECTION_EDGE_STEPS === 'number' ? RHYTHM_PROJECTION_EDGE_STEPS : 16,
      n = count();
    const key = `${w}x${h}|${n}|${rhythmProjectBoundary(0, 1)}|${rhythmProjectBoundary(n / 2, 0)}|${rhythmProjectBoundary(n / 2, 1)}`;
    if (geo && geoKey === key) return geo;
    const edges = [];
    for (let b = 0; b <= n; b++) {
      const xs = new Float32Array(steps + 1);
      for (let i = 0; i <= steps; i++) xs[i] = rhythmProjectBoundary(b / 2, i / steps);
      edges.push(xs);
    }
    geoKey = key;
    geo = {
      steps,
      edges
    };
    return geo;
  };
  const edgeX = (xs, steps, y) => {
    const f = Math.max(0, Math.min(steps, y * steps)),
      i = Math.min(steps - 1, Math.floor(f)),
      k = f - i;
    return xs[i] + (xs[i + 1] - xs[i]) * k;
  };
  const chunksOf = (list, limit) => {
    const out = [];
    for (let i = 0; i < list.length - 1; i += limit - 1) out.push(list.slice(i, Math.min(list.length, i + limit)));
    return out.filter(c => c.length >= 2 && c[c.length - 1].t > c[0].t);
  };
  const css = s => `rgba(${Math.round(s.r * 100) / 100},${Math.round(s.g * 100) / 100},${Math.round(s.b * 100) / 100},${Math.round(s.a * 10000) / 10000})`;
  const ready = ctx => {
    if (stops) return true;
    try {
      const el = typeof document !== 'undefined' ? document.querySelector('[data-rhythm-sublane-feedback]') : null;
      if (!el || !gradientText) return false;
      const name = '--mh-judgment-line-bottom',
        parsed = rhythmStageParseGradient(gradientText, {
          [name]: getComputedStyle(el).getPropertyValue(name)
        });
      if (!parsed) return false;
      const C2D = typeof window !== 'undefined' ? window.CanvasRenderingContext2D : null,
        gl = !(C2D && ctx instanceof C2D);
      const list = chunksOf(parsed, gl ? GL_STOPS : parsed.length + 1);
      if (!list.length) return false;
      stops = parsed;
      chunks = list;
      return true;
    } catch (e) {
      return false;
    }
  };
  return {
    get on() {
      return on;
    },
    get drawn() {
      return drawn;
    },
    tapLevel,
    fadeLevel,
    start(active, idlePaint, gradient) {
      reset();
      gradientText = String(gradient || '');
      on = !!active && !!gradientText;
      idle = on && typeof idlePaint === 'function' ? idlePaint : null;
    },
    stop() {
      on = false;
      idle = null;
      gradientText = '';
      reset();
    },
    glow(el) {
      if (!el) return;
      let index = el._mhStageIndex;
      if (index === undefined) {
        index = Number(el.getAttribute('data-rhythm-sublane-feedback'));
        el._mhStageIndex = Number.isFinite(index) ? index : -1;
        index = el._mhStageIndex;
      }
      if (index < 0) return;
      setLit(index, el._mhGlowWantPressed === true || el._mhGlowWantTouch === true);
    },
    draw(frameNowMs, options = {}) {
      if (!on || failed) return false;
      const glow = Number(options.glow);
      if (!(glow > 0)) {
        setTrace(options.traceMask);
        return false;
      }
      light = options.lightweight === true;
      setTrace(options.traceMask);
      const t = Math.max(Number(frameNowMs) || 0, 0);
      let any = false,
        moving = false;
      for (let i = 0; i < subs.length; i++) {
        const s = subs[i],
          v = levelOf(s, t);
        s._v = v;
        if (v > .002) {
          any = true;
          if (!(s.lit && !s.off) || !light && t - s.litAt < TAP_MS) moving = true;
        }
      }
      if (!any) return false;
      const renderer = typeof RHYTHM_CANVAS_RENDERER !== 'undefined' ? RHYTHM_CANVAS_RENDERER : null;
      const stage = renderer && typeof renderer.stageCtx === 'function' ? renderer.stageCtx() : null;
      if (!stage || !stage.ctx || !(stage.w > 0) || !(stage.h > 0)) return false;
      const ctx = stage.ctx,
        w = stage.w,
        h = stage.h;
      if (!ready(ctx)) {
        failed = true;
        on = false;
        try {
          document.querySelectorAll('[data-rhythm-sublane-feedback]').forEach(el => rhythmLaneGlowApply(el));
        } catch (e) {}
        return false;
      }
      const g = geometry(w, h),
        steps = g.steps;
      ctx.save();
      ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
      for (let i = 0; i < subs.length; i++) {
        const v = subs[i]._v;
        if (!(v > .002)) continue;
        let j = i;
        while (j + 1 < subs.length && Math.abs(subs[j + 1]._v - v) < .004) j++;
        const left = g.edges[i],
          right = g.edges[j + 1];
        ctx.globalAlpha = Math.min(1, v * glow);
        for (const chunk of chunks) {
          const y0 = chunk[0].t,
            y1 = chunk[chunk.length - 1].t;
          let grad = chunk._grad;
          if (!grad || chunk._ctx !== ctx || chunk._h !== h) {
            grad = ctx.createLinearGradient(0, y0 * h, 0, y1 * h);
            for (const s of chunk) grad.addColorStop((s.t - y0) / (y1 - y0), css(s));
            chunk._grad = grad;
            chunk._ctx = ctx;
            chunk._h = h;
          }
          const ys = [y0];
          for (let k = Math.floor(y0 * steps + 1e-9) + 1; k / steps < y1 - 1e-9; k++) ys.push(k / steps);
          ys.push(y1);
          ctx.beginPath();
          for (let k = 0; k < ys.length; k++) {
            const x = edgeX(left, steps, ys[k]) * w,
              y = ys[k] * h;
            if (k === 0) ctx.moveTo(x, y);else ctx.lineTo(x, y);
          }
          for (let k = ys.length - 1; k >= 0; k--) ctx.lineTo(edgeX(right, steps, ys[k]) * w, ys[k] * h);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();
        }
        drawn += j - i + 1;
        i = j;
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (moving && options.idle === true) queueIdle();
      return moving;
    }
  };
})();
const rhythmStageCssEase = text => {
  const t = String(String(text || '').split(/,(?![^(]*\))/)[0] || '').trim();
  if (t === 'linear') return k => k;
  const named = {
    ease: [.25, .1, .25, 1],
    'ease-in': [.42, 0, 1, 1],
    'ease-out': [0, 0, .58, 1],
    'ease-in-out': [.42, 0, .58, 1]
  };
  if (named[t]) return rhythmCubicBezier(...named[t]);
  const m = /^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(t);
  return m ? rhythmCubicBezier(+m[1], +m[2], +m[3], +m[4]) : rhythmCubicBezier(.25, .1, .25, 1);
};
const rhythmStageCssMs = (list, index = 0) => {
  const parts = String(list || '').split(',');
  const v = String(parts[Math.min(index, parts.length - 1)] || '').trim();
  const n = parseFloat(v);
  return Number.isFinite(n) ? /ms$/.test(v) ? n : n * 1000 : 0;
};
const rhythmStageTransitionOf = (cs, prop) => {
  const props = String(cs.transitionProperty || '').split(',').map(s => s.trim());
  let i = props.indexOf(prop);
  if (i < 0) i = props.indexOf('all');
  if (i < 0) return null;
  const ms = rhythmStageCssMs(cs.transitionDuration, i);
  if (!(ms > 0)) return null;
  return {
    ms,
    ease: rhythmStageCssEase(String(cs.transitionTimingFunction || '').split(/,(?![^(]*\))/)[i] || 'ease')
  };
};
const rhythmStageParseLinear = text => {
  const m = /^linear-gradient\((.*)\)$/.exec(String(text || '').trim());
  if (!m) return null;
  const parts = [];
  let depth = 0,
    cur = '';
  for (const ch of m[1]) {
    if (ch === '(') depth++;else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  parts.push(cur.trim());
  let angle = 180;
  const head = parts[0];
  if (/^-?[\d.]+deg$/.test(head)) {
    angle = parseFloat(head);
    parts.shift();
  } else if (/^to /.test(head)) {
    const map = {
      'to top': 0,
      'to right': 90,
      'to bottom': 180,
      'to left': 270
    };
    if (!(head in map)) return null;
    angle = map[head];
    parts.shift();
  }
  const stops = [];
  for (const raw of parts) {
    const c = /^(rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}|transparent)\s*(-?[\d.]+%)?$/.exec(raw);
    if (!c) return null;
    stops.push({
      color: c[1],
      pos: c[2] ? parseFloat(c[2]) / 100 : null
    });
  }
  if (stops.length < 2) return null;
  if (stops[0].pos === null) stops[0].pos = 0;
  if (stops[stops.length - 1].pos === null) stops[stops.length - 1].pos = 1;
  for (let i = 1; i < stops.length; i++) {
    if (stops[i].pos !== null) {
      stops[i].pos = Math.max(stops[i].pos, stops[i - 1].pos);
      continue;
    }
    let j = i;
    while (stops[j].pos === null) j++;
    const a = stops[i - 1].pos,
      b = stops[j].pos;
    for (let k = i; k < j; k++) stops[k].pos = a + (b - a) * (k - i + 1) / (j - i + 1);
  }
  return {
    angle,
    stops
  };
};
const rhythmStageParseTextShadows = text => {
  const t = String(text || '').trim();
  if (!t || t === 'none') return [];
  const out = [];
  for (const part of t.split(/,(?![^(]*\))/)) {
    const color = (part.match(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/) || ['rgb(0, 0, 0)'])[0];
    const nums = part.replace(color, '').match(/-?[\d.]+px/g) || [];
    out.push({
      color,
      x: parseFloat(nums[0]) || 0,
      y: parseFloat(nums[1]) || 0,
      blur: parseFloat(nums[2]) || 0
    });
  }
  return out;
};
const RHYTHM_STAGE_POP_KEYS = Object.freeze({
  mhRhythmJudgmentPop: [[0, .72, 0], [.45, 1.16, 0], [1, 1, 0]],
  mhRhythmJudgmentPopVivid: [[0, .6, 6], [.45, 1.28, -2], [1, 1, 0]],
  mhRhythmComboPop: [[0, 1.34, 0], [.55, .97, 0], [1, 1, 0]]
});
const rhythmStagePopAt = (spec, e) => {
  if (!spec || !Number.isFinite(e) || e >= spec.ms) return null;
  const p = Math.max(0, e) / spec.ms,
    k = spec.keys;
  let i = 0;
  while (i < k.length - 2 && p > k[i + 1][0]) i++;
  const a = k[i],
    b = k[i + 1],
    local = b[0] > a[0] ? spec.ease((p - a[0]) / (b[0] - a[0])) : 1;
  return {
    s: a[1] + (b[1] - a[1]) * local,
    y: a[2] + (b[2] - a[2]) * local
  };
};
const RHYTHM_STAGE_HUD = (() => {
  const nowMs = () => typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
  const SWEEPS = {
      mhRhythmJudgmentSweep: [1, 0],
      mhRhythmJudgmentRainbow: [0, 2]
    },
    PULSE = {
      mhRhythmComboGlow: .94,
      mhRhythmComboGlowHot: .96
    },
    FRAMES = 16;
  let active = false,
    gen = 0,
    sp = null,
    onLost = null,
    dirty = true,
    lastRect = null,
    drawn = 0,
    why = '';
  const lane = () => ({
    el: null,
    key: '',
    fs: 0,
    fsFrom: 0,
    fsAt: -1e9,
    popAt: -1e9,
    small: '',
    smallKind: '',
    anchor: null
  });
  const st = {
    ground: lane(),
    sky: lane(),
    combo: {
      el: null,
      value: 0,
      tier: 0,
      prevTier: 0,
      tierAt: -1e9,
      popAt: -1e9,
      tickAt: -1e9,
      tickWeak: false,
      anchor: null,
      digits: 0
    }
  };
  const canvasOf = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };
  const strip = name => String(name || '').split(',')[0].trim().replace(/--b$/, '');
  const fontOf = cs => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const BAKE_KEEP_MAX = 96,
    BAKE_IDLE_MS = 90000;
  const bakeCache = new Map();
  let bakeIdleTimer = 0;
  const oldTextKeys = new Set();
  let lastWide = null,
    trimTimer = 0;
  const cancelTrim = () => {
    if (trimTimer) clearTimeout(trimTimer);
    trimTimer = 0;
    oldTextKeys.clear();
  };
  const trimOldText = () => {
    trimTimer = 0;
    for (const key of oldTextKeys) bakeCache.delete(key);
    oldTextKeys.clear();
  };
  const trackLayout = (wide, made) => {
    const changed = lastWide !== null && wide !== lastWide;
    lastWide = wide;
    if (!changed) return;
    cancelTrim();
    const keep = new Set();
    for (const s of Object.values(made.judge)) keep.add(s.halo);
    for (const s of Object.values(made.combo)) if (s.atlas) keep.add(s.atlas.canvas);
    for (const [key, v] of bakeCache) if (!keep.has(v.halo || v.canvas)) oldTextKeys.add(key);
    if (oldTextKeys.size) trimTimer = setTimeout(trimOldText, 3000);
  };
  try {
    MEM_HELD.add('演奏の字の取り置き', () => {
      let n = 0;
      for (const v of bakeCache.values()) n += MEM_HELD.canvasBytes(v);
      return n;
    }, {
      on: 'HOME',
      release: () => {
        bakeHold();
        cancelTrim();
        lastWide = null;
        bakeCache.clear();
      }
    });
  } catch (e) {}
  const bakeGet = key => {
    const v = bakeCache.get(key);
    if (!v) return null;
    oldTextKeys.delete(key);
    bakeCache.delete(key);
    bakeCache.set(key, v);
    return v;
  };
  const bakePut = (key, v) => {
    oldTextKeys.delete(key);
    bakeCache.set(key, v);
    while (bakeCache.size > BAKE_KEEP_MAX) bakeCache.delete(bakeCache.keys().next().value);
    return v;
  };
  const bakeHold = () => {
    if (bakeIdleTimer) {
      clearTimeout(bakeIdleTimer);
      bakeIdleTimer = 0;
    }
  };
  const bakeIdle = () => {
    bakeHold();
    if (bakeCache.size) bakeIdleTimer = setTimeout(() => {
      bakeIdleTimer = 0;
      cancelTrim();
      lastWide = null;
      bakeCache.clear();
    }, BAKE_IDLE_MS);
  };
  let measureG = null;
  const measureCtx = () => measureG || (measureG = canvasOf(1, 1).getContext('2d'));
  const preload = c => {
    try {
      if (typeof RHYTHM_CANVAS_RENDERER !== 'undefined' && RHYTHM_CANVAS_RENDERER.preloadImage) RHYTHM_CANVAS_RENDERER.preloadImage(c);
    } catch (e) {}
  };
  const runText = (g, text, x, y, ls) => {
    for (let i = 0; i < text.length; i++) g.fillText(text[i], x + g.measureText(text.slice(0, i)).width + ls * i, y);
  };
  const runWidth = (g, text, ls) => g.measureText(text).width + ls * text.length;
  const metricsOf = (g, text) => {
    const m = g.measureText(text);
    const a = Number.isFinite(m.fontBoundingBoxAscent) ? m.fontBoundingBoxAscent : m.actualBoundingBoxAscent,
      d = Number.isFinite(m.fontBoundingBoxDescent) ? m.fontBoundingBoxDescent : m.actualBoundingBoxDescent;
    return Number.isFinite(a) && Number.isFinite(d) ? {
      a,
      d
    } : null;
  };
  const dropShadows = (target, source, shadows, dpr) => {
    if (!shadows.length) return;
    const W = target.width,
      H = target.height,
      acc = canvasOf(W, H),
      ag = acc.getContext('2d'),
      sh = canvasOf(W, H),
      sg = sh.getContext('2d'),
      far = W + H + 1000;
    ag.drawImage(source, 0, 0);
    const halo = canvasOf(W, H),
      hg = halo.getContext('2d');
    for (const s of shadows) {
      sg.clearRect(0, 0, W, H);
      sg.shadowColor = s.color;
      sg.shadowBlur = s.blur * 2 * dpr;
      sg.shadowOffsetX = s.x * dpr + far;
      sg.shadowOffsetY = s.y * dpr;
      sg.drawImage(acc, -far, 0);
      hg.globalCompositeOperation = 'destination-over';
      hg.drawImage(sh, 0, 0);
      ag.globalCompositeOperation = 'destination-over';
      ag.drawImage(sh, 0, 0);
    }
    target.getContext('2d').drawImage(halo, 0, 0);
  };
  const bakeJudgment = (probe, text, dpr, judgePops) => {
    const cs = getComputedStyle(probe);
    const anim = strip(cs.animationName),
      animMs = rhythmStageCssMs(cs.animationDuration);
    probe.style.animation = 'none';
    const cs2 = getComputedStyle(probe);
    const fs = parseFloat(cs2.fontSize) || 26,
      ls = parseFloat(cs2.letterSpacing) || 0,
      font = fontOf(cs2),
      shadows = rhythmParseDropShadows(cs2.filter);
    if (!shadows) return null;
    const range = document.createRange();
    range.selectNodeContents(probe);
    const domW = range.getBoundingClientRect().width / (probe.getBoundingClientRect().width / Math.max(1, probe.offsetWidth) || 1);
    const g0 = measureCtx();
    g0.font = font;
    const mt = metricsOf(g0, text);
    const runW = runWidth(g0, text, ls);
    if (!mt || !(Math.abs(runW - domW) <= 2)) return null;
    const key = ['J', text, dpr, judgePops ? 1 : 0, anim, animMs, font, fs, ls, cs2.filter, cs2.backgroundImage, cs2.backgroundSize, cs2.backgroundPositionX, cs2.color, probe.offsetWidth, probe.offsetHeight, runW, mt.a, mt.d].join('\u0001');
    const hit = bakeGet(key);
    if (hit) {
      probe.style.animation = '';
      return {
        ...hit
      };
    }
    const sigma = Math.sqrt(shadows.reduce((s, x) => s + x.blur * x.blur, 0)),
      off = shadows.reduce((m, x) => Math.max(m, Math.abs(x.x), Math.abs(x.y)), 0),
      margin = Math.ceil(2.5 * sigma + off + 2);
    const cssW = runW + margin * 2,
      cssH = fs + margin * 2,
      W = Math.ceil(cssW * dpr),
      H = Math.ceil(cssH * dpr),
      base = margin + (fs - (mt.a + mt.d)) / 2 + mt.a;
    const glyph = canvasOf(W, H),
      gg = glyph.getContext('2d');
    gg.setTransform(dpr, 0, 0, dpr, 0, 0);
    gg.font = font;
    gg.fillStyle = '#000';
    runText(gg, text, margin, base, ls);
    const halo = canvasOf(W, H);
    dropShadows(halo, glyph, shadows, dpr);
    const lin = rhythmStageParseLinear(cs2.backgroundImage),
      bw = probe.offsetWidth || runW,
      bh = probe.offsetHeight || fs;
    const size = String(cs2.backgroundSize || '').split(/\s+/),
      sizeX = /%$/.test(size[0]) ? parseFloat(size[0]) / 100 * bw : /px$/.test(size[0]) ? parseFloat(size[0]) : bw,
      sizeY = /%$/.test(size[1] || '') ? parseFloat(size[1]) / 100 * bh : bh;
    const posX = String(cs2.backgroundPositionX || '0%').split(',')[0].trim(),
      pos0 = /%$/.test(posX) ? parseFloat(posX) / 100 : 0;
    const sweep = judgePops ? null : SWEEPS[anim] && animMs > 0 ? SWEEPS[anim] : null;
    const textLeft = (bw - runW) / 2;
    const frames = [];
    const count = sweep ? FRAMES : 1;
    for (let f = 0; f < count; f++) {
      const c = canvasOf(W, H),
        g = c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.font = font;
      if (lin) {
        const p = sweep ? sweep[0] + (sweep[1] - sweep[0]) * f / count : pos0,
          ox = (bw - sizeX) * p,
          a = lin.angle * Math.PI / 180,
          dx = Math.sin(a),
          dy = -Math.cos(a),
          L = Math.abs(sizeX * dx) + Math.abs(sizeY * dy);
        const cx = ox + sizeX / 2 - textLeft + margin,
          cy = sizeY / 2 + margin;
        const grad = g.createLinearGradient(cx - dx * L / 2, cy - dy * L / 2, cx + dx * L / 2, cy + dy * L / 2);
        for (const s of lin.stops) grad.addColorStop(Math.max(0, Math.min(1, s.pos)), s.color);
        g.save();
        g.beginPath();
        g.rect(ox - textLeft + margin, margin, sizeX, sizeY);
        g.clip();
        g.fillStyle = grad;
        runText(g, text, margin, base, ls);
        g.restore();
      } else {
        g.fillStyle = cs2.color;
        runText(g, text, margin, base, ls);
      }
      frames.push(c);
    }
    probe.style.animation = '';
    return {
      ...bakePut(key, {
        halo,
        frames,
        period: sweep ? animMs : 0,
        w: cssW,
        h: cssH,
        cx: margin + runW / 2,
        cy: margin + fs / 2,
        fs
      })
    };
  };
  const bakeDigits = (spec, dpr, slotXs) => {
    const {
      font,
      fs,
      adv,
      margin,
      fill,
      lin,
      bw,
      sizeX,
      pos0,
      stroke,
      strokeColor,
      shadows,
      drops,
      mt
    } = spec;
    const key = 'D\u0001' + JSON.stringify([font, fs, adv, margin, fill, lin, bw, sizeX, pos0, stroke, strokeColor, shadows, drops, mt, dpr, slotXs || null]);
    const hit = bakeGet(key);
    if (hit) return {
      ...hit
    };
    const rows = slotXs ? slotXs.length : 1,
      cw = adv + margin * 2,
      ch = fs + margin * 2,
      W = Math.ceil(cw * 10 * dpr),
      H = Math.ceil(ch * rows * dpr),
      base = margin + (fs - (mt.a + mt.d)) / 2 + mt.a;
    const out = canvasOf(W, H),
      og = out.getContext('2d');
    const one = canvasOf(Math.ceil(cw * dpr), Math.ceil(ch * dpr)),
      g = one.getContext('2d'),
      tmp = canvasOf(one.width, one.height),
      tg = tmp.getContext('2d');
    for (let r = 0; r < rows; r++) for (let d = 0; d < 10; d++) {
      const ch_ = String(d);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, one.width, one.height);
      tg.setTransform(1, 0, 0, 1, 0, 0);
      tg.clearRect(0, 0, tmp.width, tmp.height);
      tg.setTransform(dpr, 0, 0, dpr, 0, 0);
      tg.font = font;
      tg.textBaseline = 'alphabetic';
      const x = margin + (adv - tg.measureText(ch_).width) / 2;
      const strokeNow = () => {
        if (stroke > 0) {
          tg.lineWidth = stroke;
          tg.lineJoin = 'round';
          tg.strokeStyle = strokeColor;
          tg.strokeText(ch_, x, base);
        }
      };
      if (!lin) strokeNow();
      if (lin) {
        const sx = slotXs ? slotXs[r] : 0,
          ox = (bw - sizeX) * pos0,
          a = lin.angle * Math.PI / 180,
          dx = Math.sin(a),
          L = Math.abs(sizeX * dx) + Math.abs(fs * Math.cos(a)),
          cx = ox + sizeX / 2 - sx + margin,
          cy = fs / 2 + margin;
        const grad = tg.createLinearGradient(cx - dx * L / 2, cy + Math.cos(a) * L / 2, cx + dx * L / 2, cy - Math.cos(a) * L / 2);
        for (const s of lin.stops) grad.addColorStop(Math.max(0, Math.min(1, s.pos)), s.color);
        tg.fillStyle = grad;
      } else tg.fillStyle = fill;
      if (lin && stroke > 0) {
        tg.lineWidth = stroke;
        tg.lineJoin = 'round';
        tg.strokeStyle = tg.fillStyle;
        tg.strokeText(ch_, x, base);
      }
      tg.fillText(ch_, x, base);
      if (lin) strokeNow();
      for (let i = shadows.length - 1; i >= 0; i--) {
        const s = shadows[i];
        g.save();
        g.shadowColor = s.color;
        g.shadowBlur = s.blur * dpr;
        g.shadowOffsetX = s.x * dpr + 10000;
        g.shadowOffsetY = s.y * dpr;
        g.drawImage(tmp, -10000, 0);
        g.restore();
      }
      g.drawImage(tmp, 0, 0);
      if (drops && drops.length) {
        const keep = canvasOf(one.width, one.height);
        keep.getContext('2d').drawImage(one, 0, 0);
        g.clearRect(0, 0, one.width, one.height);
        dropShadows(one, keep, drops, dpr);
        g.drawImage(keep, 0, 0);
      }
      og.drawImage(one, Math.round(d * cw * dpr), Math.round(r * ch * dpr));
    }
    return {
      ...bakePut(key, {
        canvas: out,
        cw,
        ch,
        rows,
        dpr
      })
    };
  };
  const comboSpecOf = (box, num, dpr) => {
    const bcs = getComputedStyle(box);
    const pulseName = strip(bcs.animationName),
      pulseMs = rhythmStageCssMs(bcs.animationDuration),
      pulseEase = rhythmStageCssEase(bcs.animationTimingFunction);
    const cs = getComputedStyle(num);
    const popName = strip(cs.animationName),
      popMs = rhythmStageCssMs(cs.animationDuration),
      popEase = rhythmStageCssEase(cs.animationTimingFunction);
    box.style.animation = 'none';
    num.style.animation = 'none';
    num.style.transition = 'none';
    const b2 = getComputedStyle(box),
      c2 = getComputedStyle(num);
    const fs = parseFloat(c2.fontSize) || 40,
      font = fontOf(c2),
      g0 = measureCtx();
    g0.font = font;
    const mt = metricsOf(g0, '0123456789');
    if (!mt) return null;
    const range = document.createRange();
    range.selectNodeContents(num);
    const k = num.getBoundingClientRect().width / Math.max(1, num.offsetWidth) || 1,
      adv = range.getBoundingClientRect().width / k / 10;
    const tr = String(c2.transform || 'none'),
      mm = /matrix\(\s*([-\d.e]+)/.exec(tr),
      scale = mm ? parseFloat(mm[1]) : 1;
    const org = String(c2.transformOrigin || '').split(/\s+/).map(parseFloat),
      bw0 = num.offsetWidth || 1,
      bh0 = num.offsetHeight || fs;
    const stroke = parseFloat(c2.webkitTextStrokeWidth || c2.getPropertyValue('-webkit-text-stroke-width')) || 0,
      strokeColor = c2.webkitTextStrokeColor || c2.getPropertyValue('-webkit-text-stroke-color') || 'rgba(0,0,0,0)';
    const shadows = rhythmStageParseTextShadows(c2.textShadow),
      drops = rhythmParseDropShadows(c2.filter);
    if (!drops) return null;
    const lin = rhythmStageParseLinear(c2.backgroundImage);
    const size = String(c2.backgroundSize || '').split(/\s+/);
    const posX = String(c2.backgroundPositionX || '0%').split(',')[0].trim();
    const fill = lin ? null : c2.color;
    const off = Math.max(0, ...shadows.map(s => Math.abs(s.x) + Math.abs(s.y) + s.blur), ...drops.map(s => Math.abs(s.x) + Math.abs(s.y) + 2.5 * s.blur));
    const spec = {
      font,
      fs,
      adv,
      mt,
      margin: Math.ceil(off + stroke + 2),
      fill,
      lin,
      sizePct: /%$/.test(size[0]) ? parseFloat(size[0]) / 100 : 1,
      pos0: /%$/.test(posX) ? parseFloat(posX) / 100 : 0,
      stroke,
      strokeColor,
      shadows,
      drops,
      scale,
      raw: parseFloat(c2.getPropertyValue('--mh-combo-scale')) || 1,
      ox: Number.isFinite(org[0]) ? org[0] / bw0 : .5,
      oy: Number.isFinite(org[1]) ? org[1] / bh0 : .5,
      base: parseFloat(b2.opacity),
      pulse: PULSE[pulseName] && pulseMs > 0 ? {
        low: PULSE[pulseName],
        ms: pulseMs,
        ease: pulseEase
      } : null,
      pop: RHYTHM_STAGE_POP_KEYS[popName] && popMs > 0 ? {
        keys: RHYTHM_STAGE_POP_KEYS[popName],
        ms: popMs,
        ease: popEase
      } : null,
      tScale: rhythmStageTransitionOf(c2, 'transform'),
      tColor: rhythmStageTransitionOf(c2, 'color')
    };
    if (!Number.isFinite(spec.base)) spec.base = 1;
    box.style.animation = '';
    num.style.animation = '';
    num.style.transition = '';
    return spec;
  };
  const prepare = async opts => {
    const my = ++gen;
    deactivate();
    bakeHold();
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch (e) {}
    if (my !== gen) return false;
    const {
      area,
      display
    } = opts;
    if (!area || !display || !area.isConnected) {
      why = 'no-area';
      return false;
    }
    const dpr = Math.max(1, Math.min(Number(opts.dpr) || 2, Number(window.devicePixelRatio) || 1));
    const made = {
      judge: {},
      small: null,
      smallCache: new Map(),
      combo: {},
      dpr,
      judgePops: !!opts.judgePops
    };
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:absolute;left:0;right:0;bottom:0;visibility:hidden;pointer-events:none';
    display.appendChild(host);
    try {
      const mk = (judgment, precise, pop) => {
        const b = document.createElement('b');
        b.className = opts.judgmentClass;
        b.setAttribute('data-rhythm-judgment-text', '');
        b.dataset.judgment = judgment;
        b.dataset.judgmentPrecise = precise;
        if (pop) b.dataset.rhythmJudgmentPop = '1';
        b.textContent = judgment;
        b.style.cssText = 'position:absolute;left:0;right:0;top:0;transition:none';
        host.appendChild(b);
        return b;
      };
      const empty = mk('', '', false);
      made.baseFs = parseFloat(getComputedStyle(empty).fontSize) || 26;
      empty.remove();
      for (const [judgment, precise] of RHYTHM_HALO_KEYS) {
        const probe = mk(judgment, precise, opts.judgePops);
        const cs = getComputedStyle(probe);
        const popName = strip(cs.animationName),
          popMs = rhythmStageCssMs(cs.animationDuration),
          popEase = rhythmStageCssEase(cs.animationTimingFunction);
        probe.style.transition = '';
        const sizeT = rhythmStageTransitionOf(getComputedStyle(probe), 'font-size');
        probe.style.transition = 'none';
        const sprite = bakeJudgment(probe, judgment, dpr, opts.judgePops);
        probe.remove();
        if (!sprite) {
          why = `judge:${judgment}${precise}`;
          return false;
        }
        sprite.pop = opts.judgePops && RHYTHM_STAGE_POP_KEYS[popName] && popMs > 0 ? {
          keys: RHYTHM_STAGE_POP_KEYS[popName],
          ms: popMs,
          ease: popEase
        } : null;
        sprite.sizeT = sizeT;
        made.judge[`${judgment}|${precise}`] = sprite;
      }
      const sm = document.createElement('small');
      sm.className = opts.smallClassFast;
      sm.textContent = 'FAST';
      sm.style.cssText = 'position:absolute;left:0;right:0;top:0';
      host.appendChild(sm);
      const scs = getComputedStyle(sm);
      made.small = {
        font: fontOf(scs),
        fs: parseFloat(scs.fontSize) || 12,
        ls: parseFloat(scs.letterSpacing) || 0,
        lh: parseFloat(scs.lineHeight) || 16,
        FAST: scs.color
      };
      sm.className = opts.smallClassSlow;
      made.small.SLOW = getComputedStyle(sm).color;
      sm.remove();
      if (opts.combo) {
        const c = opts.combo;
        for (let tier = 0; tier <= 7; tier++) {
          const box = document.createElement('div');
          box.setAttribute('data-rhythm-combo-box', '');
          box.dataset.comboTier = String(tier);
          box.dataset.comboPos = c.pos;
          box.dataset.comboWide = c.wide ? '1' : '';
          box.className = 'pointer-events-none absolute z-[2] text-center';
          box.style.setProperty('--mh-combo-opacity', String(c.opacity));
          box.style.visibility = 'hidden';
          const num = document.createElement('b');
          num.setAttribute('data-rhythm-combo', '');
          num.dataset.comboTier = String(tier);
          if (opts.comboPops) num.dataset.rhythmComboPop = '1';
          num.className = 'block font-black leading-none tabular-nums text-white';
          num.style.setProperty('--mh-combo-scale', String(c.scaleOf(tier)));
          num.style.setProperty('--mh-combo-size', String(c.size));
          num.textContent = '0123456789';
          box.appendChild(num);
          area.appendChild(box);
          let spec = null;
          try {
            spec = comboSpecOf(box, num, dpr);
          } finally {
            box.remove();
          }
          if (!spec) {
            why = `combo:${tier}`;
            return false;
          }
          spec.atlas = spec.lin ? null : bakeDigits(spec, dpr, null);
          spec.slotAtlas = null;
          made.combo[tier] = spec;
        }
      }
    } catch (e) {
      why = `error:${e && e.message}`;
      return false;
    } finally {
      host.remove();
    }
    if (my !== gen) return false;
    for (const s of Object.values(made.judge)) {
      preload(s.halo);
      s.frames.forEach(preload);
    }
    for (const s of Object.values(made.combo)) if (s.atlas) preload(s.atlas.canvas);
    if (opts.combo) trackLayout(!!opts.combo.wide, made);
    sp = made;
    onLost = typeof opts.lost === 'function' ? opts.lost : null;
    active = true;
    dirty = true;
    lastRect = null;
    drawn = 0;
    return true;
  };
  const deactivate = () => {
    active = false;
    sp = null;
    st.ground = lane();
    st.sky = lane();
    const el = st.combo.el;
    st.combo = {
      el,
      value: 0,
      tier: 0,
      prevTier: 0,
      tierAt: -1e9,
      popAt: -1e9,
      tickAt: -1e9,
      tickWeak: false,
      anchor: null,
      digits: 0
    };
  };
  const smallSprite = (text, kind) => {
    if (!sp || !sp.small || !text) return null;
    const key = `${kind}|${text}`;
    let s = sp.smallCache.get(key);
    if (s) return s;
    const m = sp.small,
      g0 = measureCtx();
    g0.font = m.font;
    const mt = metricsOf(g0, text);
    if (!mt) return null;
    const runW = runWidth(g0, text, m.ls),
      margin = 2,
      W = Math.ceil((runW + margin * 2) * sp.dpr),
      H = Math.ceil((m.lh + margin * 2) * sp.dpr),
      c = canvasOf(W, H),
      g = c.getContext('2d');
    g.setTransform(sp.dpr, 0, 0, sp.dpr, 0, 0);
    g.font = m.font;
    g.fillStyle = m[kind] || '#fff';
    runText(g, text, margin, margin + (m.lh - (mt.a + mt.d)) / 2 + mt.a, m.ls);
    s = {
      canvas: c,
      w: runW + margin * 2,
      h: m.lh + margin * 2,
      cx: margin + runW / 2,
      cy: margin + m.lh / 2
    };
    if (sp.smallCache.size > 48) sp.smallCache.clear();
    sp.smallCache.set(key, s);
    preload(c);
    return s;
  };
  const measure = rect => {
    const R = el => RHYTHM_VIEW_ROTATION.rectOf(el);
    for (const name of ['ground', 'sky']) {
      const L = st[name];
      L.anchor = null;
      const el = L.el;
      if (!el || !el.isConnected) continue;
      const display = el.parentElement,
        small = el.nextElementSibling;
      if (!display || !small) continue;
      const d = R(display),
        t = R(el),
        s = R(small),
        k = display.offsetHeight > 0 ? d.height / display.offsetHeight : 1;
      L.anchor = {
        cx: d.left + d.width / 2 - rect.left,
        bottom: t.bottom - rect.top,
        k,
        sx: s.left + s.width / 2 - rect.left,
        sy: s.top + s.height / 2 - rect.top,
        alpha: Number(getComputedStyle(display).opacity)
      };
      if (!Number.isFinite(L.anchor.alpha)) L.anchor.alpha = 1;
    }
    const C = st.combo;
    C.anchor = null;
    if (C.el && C.el.isConnected && C.value > 0 && sp && sp.combo[C.tier]) {
      const r = R(C.el);
      C.anchor = {
        left: r.left - rect.left,
        top: r.top - rect.top,
        w: r.width,
        h: r.height,
        center: C.el.closest('[data-rhythm-combo-box]')?.dataset.comboPos === 'CENTER'
      };
    }
    dirty = false;
    lastRect = rect;
  };
  const slotAtlas = (spec, digits, w) => {
    const key = `${digits}|${Math.round(w)}`;
    if (spec.slotAtlas && spec.slotAtlas.key === key) return spec.slotAtlas;
    const bw = w,
      sizeX = bw * spec.sizePct,
      left = (bw - digits * spec.adv) / 2,
      slots = Array.from({
        length: digits
      }, (_, i) => left + i * spec.adv);
    const a = bakeDigits({
      ...spec,
      bw,
      sizeX
    }, sp.dpr, slots);
    a.key = key;
    spec.slotAtlas = a;
    preload(a.canvas);
    return a;
  };
  const drawJudgment = (ctx, dpr, L, t) => {
    const A = L.anchor;
    if (!A || !L.key || !L.el || !L.el.isConnected) return;
    const s = sp.judge[L.key];
    if (!s) return;
    let fs = s.fs;
    if (s.sizeT && t - L.fsAt < s.sizeT.ms) fs = L.fsFrom + (s.fs - L.fsFrom) * s.sizeT.ease(Math.max(0, (t - L.fsAt) / s.sizeT.ms));
    const pop = rhythmStagePopAt(s.pop, t - L.popAt) || {
      s: 1,
      y: 0
    };
    const k = A.k,
      scale = k * (fs / s.fs) * pop.s,
      cx = A.cx,
      cy = A.bottom - k * fs / 2 + k * pop.y * pop.s;
    ctx.globalAlpha = A.alpha;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * cx, dpr * cy);
    ctx.drawImage(s.halo, -s.cx, -s.cy, s.w, s.h);
    const frame = s.period > 0 ? s.frames[Math.floor((t % s.period + s.period) % s.period / s.period * s.frames.length) % s.frames.length] : s.frames[0];
    ctx.drawImage(frame, -s.cx, -s.cy, s.w, s.h);
    drawn++;
    if (L.small) {
      const m = smallSprite(L.small, L.smallKind);
      if (m) {
        ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * A.sx, dpr * A.sy);
        ctx.drawImage(m.canvas, -m.cx, -m.cy, m.w, m.h);
      }
    }
  };
  const drawCombo = (ctx, dpr, t) => {
    const C = st.combo,
      A = C.anchor;
    if (!A || !C.value) return;
    const spec = sp.combo[C.tier];
    if (!spec) return;
    const text = String(C.value),
      n = text.length;
    let alpha = spec.base;
    if (spec.pulse) {
      const p = ((t - C.tierAt) % spec.pulse.ms + spec.pulse.ms) % spec.pulse.ms / spec.pulse.ms,
        local = p < .5 ? p / .5 : (1 - p) / .5;
      alpha = spec.base * (spec.pulse.low + (1 - spec.pulse.low) * spec.pulse.ease(local));
    }
    let scale = spec.scale;
    const prev = sp.combo[C.prevTier];
    const tw = spec.tScale && prev && t - C.tierAt < spec.tScale.ms ? spec.tScale : null;
    let bright = 0;
    if (tw) scale = prev.scale + (spec.scale - prev.scale) * tw.ease(Math.max(0, (t - C.tierAt) / tw.ms));else {
      const te = t - C.tickAt,
        tms = C.tickWeak ? 160 : 240;
      if (te > -50 && te < tms) {
        const p = rhythmStageEaseOut(Math.max(0, te) / tms),
          o = C.tickWeak ? .25 : .22,
          peak = C.tickWeak ? 1.12 : 1.28,
          u = p < o ? p / o : (1 - p) / (1 - o);
        scale = 1 + (peak - 1) * u;
        if (!C.tickWeak) bright = .9 * u;
      } else {
        const pop = rhythmStagePopAt(spec.pop, t - C.popAt);
        if (pop) scale = spec.raw * pop.s;
      }
    }
    const ox = A.left + A.w * spec.ox,
      oy = A.top + A.h * spec.oy,
      cx = A.left + A.w / 2,
      cy = A.top + A.h / 2,
      runLeft = cx - n * spec.adv / 2;
    const paint = (sp2, a) => {
      const atlas = sp2.lin ? slotAtlas(sp2, n, A.w) : sp2.atlas;
      if (!atlas) return;
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (ox - (ox - runLeft) * scale), dpr * (oy - (oy - cy) * scale));
      for (let i = 0; i < n; i++) {
        const d = text.charCodeAt(i) - 48;
        if (d < 0 || d > 9) continue;
        const row = sp2.lin ? i : 0;
        ctx.drawImage(atlas.canvas, Math.round(d * atlas.cw * atlas.dpr), Math.round(row * atlas.ch * atlas.dpr), Math.round(atlas.cw * atlas.dpr), Math.round(atlas.ch * atlas.dpr), i * sp2.adv - sp2.margin, -sp2.fs / 2 - sp2.margin, atlas.cw, atlas.ch);
      }
    };
    const cw = spec.tColor && prev && prev !== spec && t - C.tierAt < spec.tColor.ms ? spec.tColor.ease(Math.max(0, (t - C.tierAt) / spec.tColor.ms)) : 1;
    if (cw < 1) paint(prev, alpha * (1 - cw));
    paint(spec, alpha * cw);
    if (bright > 0) {
      const keep = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'lighter';
      paint(spec, alpha * bright);
      ctx.globalCompositeOperation = keep;
    }
    drawn++;
  };
  return {
    get active() {
      return active;
    },
    get drawn() {
      return drawn;
    },
    prepare,
    stop() {
      gen++;
      deactivate();
      onLost = null;
      bakeIdle();
    },
    dirty() {
      dirty = true;
    },
    judgment(el, sky, judgment, precise, small, kind) {
      const L = sky ? st.sky : st.ground;
      if (L.el !== el) {
        L.el = el;
        dirty = true;
      }
      const key = judgment ? `${judgment}|${precise ? '1' : ''}` : '';
      if (key !== L.key) {
        const t = nowMs(),
          prev = L.key && sp ? sp.judge[L.key] : null,
          next = key && sp ? sp.judge[key] : null;
        let cur = sp ? sp.baseFs : 26;
        if (prev) {
          cur = prev.fs;
          if (prev.sizeT && t - L.fsAt < prev.sizeT.ms) cur = L.fsFrom + (prev.fs - L.fsFrom) * prev.sizeT.ease(Math.max(0, (t - L.fsAt) / prev.sizeT.ms));
        }
        if (next) {
          L.fsFrom = cur;
          L.fsAt = t;
        }
        L.key = key;
      }
      L.small = small || '';
      L.smallKind = kind || '';
    },
    pop(sky) {
      (sky ? st.sky : st.ground).popAt = nowMs();
    },
    combo(el, value, tier) {
      const C = st.combo;
      if (C.el !== el) {
        C.el = el;
        dirty = true;
      }
      const v = Number(value) || 0,
        n = v ? String(v).length : 0;
      if (n !== C.digits) {
        C.digits = n;
        dirty = true;
      }
      C.value = v;
      const tr = Number(tier) || 0;
      if (tr !== C.tier) {
        C.prevTier = C.tier;
        C.tier = tr;
        C.tierAt = nowMs();
        dirty = true;
      }
    },
    comboPop() {
      st.combo.popAt = nowMs();
    },
    tick(weak) {
      const C = st.combo;
      C.tickAt = nowMs();
      C.tickWeak = !!weak;
    },
    draw(frameNowMs, layer, rect) {
      if (!active || !sp || !rect) return;
      if (typeof RHYTHM_STAGE_CANVAS !== 'undefined' && !RHYTHM_STAGE_CANVAS.on) {
        const lost = onLost;
        deactivate();
        if (lost) try {
          lost();
        } catch (e) {}
        return;
      }
      const renderer = typeof RHYTHM_CANVAS_RENDERER !== 'undefined' ? RHYTHM_CANVAS_RENDERER : null,
        stage = renderer && typeof renderer.stageCtx === 'function' ? renderer.stageCtx() : null;
      if (!stage || !stage.ctx) return;
      if (dirty || rect !== lastRect) measure(rect);
      const ctx = stage.ctx,
        dpr = stage.dpr,
        t = Math.max(Number(frameNowMs) || 0, 0);
      ctx.save();
      try {
        const C = st.combo;
        if (layer === 'under') {
          if (C.anchor && C.anchor.center) drawCombo(ctx, dpr, t);
        } else {
          if (C.anchor && !C.anchor.center) drawCombo(ctx, dpr, t);
          drawJudgment(ctx, dpr, st.ground, t);
          drawJudgment(ctx, dpr, st.sky, t);
        }
      } finally {
        ctx.globalAlpha = 1;
        ctx.restore();
      }
    },
    debug() {
      const cs = sp && sp.combo[st.combo.tier];
      return {
        spec: cs ? {
          stroke: cs.stroke,
          strokeColor: cs.strokeColor,
          lin: !!cs.lin,
          adv: cs.adv,
          scale: cs.scale,
          raw: cs.raw,
          ox: cs.ox,
          oy: cs.oy,
          margin: cs.margin,
          fs: cs.fs,
          base: cs.base,
          pop: !!cs.pop,
          pulse: !!cs.pulse
        } : null,
        active,
        why,
        drawn,
        ground: st.ground.key.split('|')[0],
        sky: st.sky.key.split('|')[0],
        combo: st.combo.value,
        tier: st.combo.tier,
        anchors: {
          ground: st.ground.anchor,
          sky: st.sky.anchor,
          combo: st.combo.anchor
        }
      };
    }
  };
})();
if (typeof window !== 'undefined') window.RHYTHM_STAGE_HUD_DEBUG = () => RHYTHM_STAGE_HUD.debug();
