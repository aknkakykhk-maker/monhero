// ============================================================
// このファイルは tools/build.js が game-system.jsx から自動生成したものです。
// 直接編集しないでください。変更は game-system.jsx に対して行い、
// リポジトリのルートで `cd tools && node build.js` を実行して作り直します。
// source-sha256: e6dba14787dd0caf
// ============================================================
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useContext
} = React;
const MH_SMALL_ART = Object.freeze({
  'images/enemies/santa-black.png': 'images/small-art/enemies/santa-black.png',
  'images/enemies/santa-red.png': 'images/small-art/enemies/santa-red.png',
  'images/story-bg/monhero_plaza.jpg': 'images/small-art/story-bg/monhero_plaza.jpg',
  'images/story-bg/monhero_plaza_evening.jpg': 'images/small-art/story-bg/monhero_plaza_evening.jpg',
  'images/story-bg/monhero_night.jpg': 'images/small-art/story-bg/monhero_night.jpg',
  'images/story-bg/forest_morning.jpg': 'images/small-art/story-bg/forest_morning.jpg',
  'images/story-bg/forest_deep.jpg': 'images/small-art/story-bg/forest_deep.jpg',
  'images/story-bg/forest_evening.jpg': 'images/small-art/story-bg/forest_evening.jpg',
  'images/story-bg/forest_night.jpg': 'images/small-art/story-bg/forest_night.jpg',
  'images/home/market-scene.webp': 'images/small-art/home/market-scene.webp',
  'images/home/temple-scene.webp': 'images/small-art/home/temple-scene.webp',
  'images/home/management-scene.webp': 'images/small-art/home/management-scene.webp',
  'images/home/temple-altar.webp': 'images/small-art/home/temple-altar.webp',
  'images/assistant/stand-santa/atsu_angry.webp': 'images/small-art/assistant/stand-santa/atsu_angry.webp',
  'images/assistant/stand-santa/atsu_crying.webp': 'images/small-art/assistant/stand-santa/atsu_crying.webp',
  'images/assistant/stand-santa/atsu_excited.webp': 'images/small-art/assistant/stand-santa/atsu_excited.webp',
  'images/assistant/stand-santa/atsu_happy.webp': 'images/small-art/assistant/stand-santa/atsu_happy.webp',
  'images/assistant/stand-santa/atsu_normal.webp': 'images/small-art/assistant/stand-santa/atsu_normal.webp',
  'images/assistant/stand-santa/atsu_surprise.webp': 'images/small-art/assistant/stand-santa/atsu_surprise.webp',
  'images/assistant/stand-santa/atsu_troubled.webp': 'images/small-art/assistant/stand-santa/atsu_troubled.webp',
  'images/assistant/stand-santa/atsu_wink.webp': 'images/small-art/assistant/stand-santa/atsu_wink.webp',
  'images/assistant/stand-santa/erubin_angry.webp': 'images/small-art/assistant/stand-santa/erubin_angry.webp',
  'images/assistant/stand-santa/erubin_crying.webp': 'images/small-art/assistant/stand-santa/erubin_crying.webp',
  'images/assistant/stand-santa/erubin_excited.webp': 'images/small-art/assistant/stand-santa/erubin_excited.webp',
  'images/assistant/stand-santa/erubin_happy.webp': 'images/small-art/assistant/stand-santa/erubin_happy.webp',
  'images/assistant/stand-santa/erubin_normal.webp': 'images/small-art/assistant/stand-santa/erubin_normal.webp',
  'images/assistant/stand-santa/erubin_surprise.webp': 'images/small-art/assistant/stand-santa/erubin_surprise.webp',
  'images/assistant/stand-santa/erubin_troubled.webp': 'images/small-art/assistant/stand-santa/erubin_troubled.webp',
  'images/assistant/stand-santa/erubin_wink.webp': 'images/small-art/assistant/stand-santa/erubin_wink.webp',
  'images/assistant/stand-santa/kiki_angry.webp': 'images/small-art/assistant/stand-santa/kiki_angry.webp',
  'images/assistant/stand-santa/kiki_crying.webp': 'images/small-art/assistant/stand-santa/kiki_crying.webp',
  'images/assistant/stand-santa/kiki_excited.webp': 'images/small-art/assistant/stand-santa/kiki_excited.webp',
  'images/assistant/stand-santa/kiki_happy.webp': 'images/small-art/assistant/stand-santa/kiki_happy.webp',
  'images/assistant/stand-santa/kiki_normal.webp': 'images/small-art/assistant/stand-santa/kiki_normal.webp',
  'images/assistant/stand-santa/kiki_surprise.webp': 'images/small-art/assistant/stand-santa/kiki_surprise.webp',
  'images/assistant/stand-santa/kiki_troubled.webp': 'images/small-art/assistant/stand-santa/kiki_troubled.webp',
  'images/assistant/stand-santa/kiki_wink.webp': 'images/small-art/assistant/stand-santa/kiki_wink.webp',
  'images/assistant/stand-santa/kyuko_angry.webp': 'images/small-art/assistant/stand-santa/kyuko_angry.webp',
  'images/assistant/stand-santa/kyuko_crying.webp': 'images/small-art/assistant/stand-santa/kyuko_crying.webp',
  'images/assistant/stand-santa/kyuko_excited.webp': 'images/small-art/assistant/stand-santa/kyuko_excited.webp',
  'images/assistant/stand-santa/kyuko_happy.webp': 'images/small-art/assistant/stand-santa/kyuko_happy.webp',
  'images/assistant/stand-santa/kyuko_normal.webp': 'images/small-art/assistant/stand-santa/kyuko_normal.webp',
  'images/assistant/stand-santa/kyuko_surprise.webp': 'images/small-art/assistant/stand-santa/kyuko_surprise.webp',
  'images/assistant/stand-santa/kyuko_troubled.webp': 'images/small-art/assistant/stand-santa/kyuko_troubled.webp',
  'images/assistant/stand-santa/kyuko_wink.webp': 'images/small-art/assistant/stand-santa/kyuko_wink.webp',
  'images/assistant/stand-santa/momosuke_angry.webp': 'images/small-art/assistant/stand-santa/momosuke_angry.webp',
  'images/assistant/stand-santa/momosuke_crying.webp': 'images/small-art/assistant/stand-santa/momosuke_crying.webp',
  'images/assistant/stand-santa/momosuke_excited.webp': 'images/small-art/assistant/stand-santa/momosuke_excited.webp',
  'images/assistant/stand-santa/momosuke_happy.webp': 'images/small-art/assistant/stand-santa/momosuke_happy.webp',
  'images/assistant/stand-santa/momosuke_normal.webp': 'images/small-art/assistant/stand-santa/momosuke_normal.webp',
  'images/assistant/stand-santa/momosuke_surprise.webp': 'images/small-art/assistant/stand-santa/momosuke_surprise.webp',
  'images/assistant/stand-santa/momosuke_troubled.webp': 'images/small-art/assistant/stand-santa/momosuke_troubled.webp',
  'images/assistant/stand-santa/momosuke_wink.webp': 'images/small-art/assistant/stand-santa/momosuke_wink.webp',
  'images/assistant/stand-santa/myua_angry.webp': 'images/small-art/assistant/stand-santa/myua_angry.webp',
  'images/assistant/stand-santa/myua_crying.webp': 'images/small-art/assistant/stand-santa/myua_crying.webp',
  'images/assistant/stand-santa/myua_excited.webp': 'images/small-art/assistant/stand-santa/myua_excited.webp',
  'images/assistant/stand-santa/myua_happy.webp': 'images/small-art/assistant/stand-santa/myua_happy.webp',
  'images/assistant/stand-santa/myua_normal.webp': 'images/small-art/assistant/stand-santa/myua_normal.webp',
  'images/assistant/stand-santa/myua_surprise.webp': 'images/small-art/assistant/stand-santa/myua_surprise.webp',
  'images/assistant/stand-santa/myua_troubled.webp': 'images/small-art/assistant/stand-santa/myua_troubled.webp',
  'images/assistant/stand-santa/myua_wink.webp': 'images/small-art/assistant/stand-santa/myua_wink.webp',
  'images/assistant/stand-santa/sorashido_angry.webp': 'images/small-art/assistant/stand-santa/sorashido_angry.webp',
  'images/assistant/stand-santa/sorashido_crying.webp': 'images/small-art/assistant/stand-santa/sorashido_crying.webp',
  'images/assistant/stand-santa/sorashido_excited.webp': 'images/small-art/assistant/stand-santa/sorashido_excited.webp',
  'images/assistant/stand-santa/sorashido_happy.webp': 'images/small-art/assistant/stand-santa/sorashido_happy.webp',
  'images/assistant/stand-santa/sorashido_normal.webp': 'images/small-art/assistant/stand-santa/sorashido_normal.webp',
  'images/assistant/stand-santa/sorashido_surprise.webp': 'images/small-art/assistant/stand-santa/sorashido_surprise.webp',
  'images/assistant/stand-santa/sorashido_troubled.webp': 'images/small-art/assistant/stand-santa/sorashido_troubled.webp',
  'images/assistant/stand-santa/sorashido_wink.webp': 'images/small-art/assistant/stand-santa/sorashido_wink.webp',
  'images/assistant/santa/dra_angry.webp': 'images/small-art/assistant/santa/dra_angry.webp',
  'images/assistant/santa/dra_crying.webp': 'images/small-art/assistant/santa/dra_crying.webp',
  'images/assistant/santa/dra_excited.webp': 'images/small-art/assistant/santa/dra_excited.webp',
  'images/assistant/santa/dra_happy.webp': 'images/small-art/assistant/santa/dra_happy.webp',
  'images/assistant/santa/dra_normal.webp': 'images/small-art/assistant/santa/dra_normal.webp',
  'images/assistant/santa/dra_sleep.webp': 'images/small-art/assistant/santa/dra_sleep.webp',
  'images/assistant/santa/dra_surprise.webp': 'images/small-art/assistant/santa/dra_surprise.webp',
  'images/assistant/santa/dra_troubled.webp': 'images/small-art/assistant/santa/dra_troubled.webp',
  'images/assistant/santa/dra_wink.webp': 'images/small-art/assistant/santa/dra_wink.webp',
  'images/small-art/': 'images/small-art/small-art/'
});
const mhSmallArt = src => {
  if (typeof src !== 'string' || !src) return src;
  const key = src.split('?')[0].replace(/^\.?\//, '');
  return MH_SMALL_ART[key] || src;
};
const MH_SCREEN_TRAIL_KEY = 'mh_screen_trail_v1';
const MH_SCREEN_TRAIL = (() => {
  const MAX = 30;
  let list = [];
  let saveTimer = 0;
  try {
    const raw = JSON.parse(typeof localStorage !== 'undefined' && localStorage.getItem(MH_SCREEN_TRAIL_KEY) || '[]');
    if (Array.isArray(raw)) list = raw.filter(x => x && typeof x === 'object' && Number.isFinite(x.t) && typeof x.k === 'string').slice(-MAX);
  } catch (_) {
    list = [];
  }
  const save = () => {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = 0;
      try {
        localStorage.setItem(MH_SCREEN_TRAIL_KEY, JSON.stringify(list));
      } catch (_) {}
    }, 1500);
  };
  const push = (k, d = '') => {
    try {
      list.push({
        t: Date.now(),
        k: String(k).slice(0, 8),
        d: String(d == null ? '' : d).slice(0, 80)
      });
      if (list.length > MAX) list = list.slice(-MAX);
      save();
    } catch (_) {}
  };
  const sinceLast = (k, prefix = '') => {
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].k === k && String(list[i].d).startsWith(prefix)) return list.slice(i);
    }
    return [];
  };
  const compact = items => {
    if (!items.length) return [];
    const t0 = items[0].t;
    const out = [];
    let size = 0;
    for (const x of items) {
      const s = `${Math.round((x.t - t0) / 100) / 10}:${x.k}:${x.d}`.slice(0, 60);
      if (out.length >= 10 || size + s.length > 400) break;
      out.push(s);
      size += s.length;
    }
    return out;
  };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try {
      document.addEventListener('visibilitychange', () => push('vis', document.visibilityState));
      window.addEventListener('pagehide', e => push('page', 'hide' + (e && e.persisted ? '*' : '')));
      window.addEventListener('pageshow', e => push('page', 'show' + (e && e.persisted ? '*' : '')));
      document.addEventListener('webglcontextlost', () => push('gl', 'lost'), true);
      document.addEventListener('webglcontextrestored', () => push('gl', 'restored'), true);
      let last = 0;
      document.addEventListener('visibilitychange', () => {
        last = 0;
      });
      const gapWatch = setInterval(() => {
        const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        if (document.visibilityState !== 'visible') {
          last = 0;
          return;
        }
        if (last > 0 && now - last > 1000) push('gap', Math.round(now - last));
        last = now;
      }, 500);
      if (gapWatch && typeof gapWatch.unref === 'function') gapWatch.unref();
    } catch (_) {}
  }
  return {
    push,
    list: () => list.slice(),
    sinceLast,
    compact
  };
})();
const MH_MULTI_PLAY_GUARD = (() => {
  const GRACE_MS = 1500;
  let lastClick = 0;
  if (typeof document !== 'undefined' && document.addEventListener) {
    try {
      document.addEventListener('click', e => {
        if (!e || e.isTrusted !== false) lastClick = Date.now();
      }, true);
    } catch (_) {}
  }
  const shouldBlock = (current, next, playFrom, now = Date.now()) => current === 'RHYTHM_PLAY' && playFrom === 'multi' && typeof next === 'string' && !next.startsWith('RHYTHM_') && now - lastClick > GRACE_MS;
  return {
    shouldBlock,
    touch: () => {
      lastClick = Date.now();
    },
    lastClickAt: () => lastClick
  };
})();
const MH_PAGE_OFFSET_GUARD = (() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return {
    state: () => null,
    check: () => {}
  };
  const NO_KEYBOARD = new Set(['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'color', 'file', 'image', 'hidden']);
  const editing = () => {
    const el = document.activeElement;
    if (!el) return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT') return !NO_KEYBOARD.has(String(el.type || 'text').toLowerCase());
    return tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
  };
  const num = v => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const state = () => {
    const vv = window.visualViewport || null;
    const se = document.scrollingElement || document.documentElement;
    return {
      sx: num(window.scrollX) || num(se && se.scrollLeft) || num(document.body && document.body.scrollLeft),
      sy: num(window.scrollY) || num(se && se.scrollTop) || num(document.body && document.body.scrollTop),
      ox: vv ? num(vv.offsetLeft) : 0,
      oy: vv ? num(vv.offsetTop) : 0,
      scale: vv && Number.isFinite(Number(vv.scale)) && Number(vv.scale) > 0 ? Number(vv.scale) : 1
    };
  };
  const zoomed = st => Math.abs(st.scale - 1) > 0.01;
  const moved = st => Math.abs(st.sx) >= 1 || Math.abs(st.sy) >= 1 || Math.abs(st.ox) >= 1 || Math.abs(st.oy) >= 1;
  let lastTrailAt = 0,
    zoomFixes = 0,
    zoomFixAt = 0,
    wasBig = false;
  const remeasure = () => setTimeout(() => {
    try {
      window.dispatchEvent(new Event('resize'));
    } catch (_) {}
  }, 0);
  const unzoom = () => {
    const now = Date.now();
    if (zoomFixes >= 3 || now - zoomFixAt < 3000) return;
    const meta = document.querySelector('meta[name="viewport"]');
    const content = meta && meta.getAttribute('content');
    if (!content) return;
    zoomFixes++;
    zoomFixAt = now;
    meta.setAttribute('content', content + ', minimum-scale=1.0');
    setTimeout(() => {
      try {
        meta.setAttribute('content', content);
      } catch (_) {}
    }, 50);
  };
  const reset = () => {
    if (editing()) return;
    try {
      const st = state();
      const bad = moved(st),
        big = zoomed(st);
      if (big) wasBig = true;else {
        zoomFixes = 0;
        if (wasBig) {
          wasBig = false;
          remeasure();
        }
      }
      if (!bad && !big) return;
      const now = Date.now();
      if (now - lastTrailAt > 5000 && typeof MH_SCREEN_TRAIL !== 'undefined') {
        lastTrailAt = now;
        MH_SCREEN_TRAIL.push('vv', `s${Math.round(st.scale * 100) / 100} y${Math.round(st.sy)} o${Math.round(st.ox)},${Math.round(st.oy)}`);
      }
      if (bad) {
        window.scrollTo(0, 0);
        for (const el of [document.scrollingElement, document.documentElement, document.body]) {
          if (el && (el.scrollTop || el.scrollLeft)) {
            el.scrollTop = 0;
            el.scrollLeft = 0;
          }
        }
      }
      if (big) unzoom();
    } catch (_) {}
  };
  let timers = [];
  const soon = () => {
    timers.forEach(clearTimeout);
    timers = [0, 150, 500].map(ms => setTimeout(reset, ms));
  };
  const passive = {
    passive: true
  };
  window.addEventListener('resize', soon, passive);
  window.addEventListener('orientationchange', soon, passive);
  if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
    window.visualViewport.addEventListener('resize', soon, passive);
    window.visualViewport.addEventListener('scroll', soon, passive);
  }
  document.addEventListener('focusout', () => setTimeout(() => {
    if (!editing()) soon();
  }, 60), true);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(type => document.addEventListener(type, soon));
  document.addEventListener('webkitendfullscreen', soon, true);
  window.addEventListener('load', soon, passive);
  window.addEventListener('pageshow', soon, passive);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') soon();
  });
  soon();
  document.addEventListener('click', reset, {
    capture: true,
    passive: true
  });
  ['gesturestart', 'gesturechange'].forEach(type => document.addEventListener(type, e => {
    if (e.cancelable) e.preventDefault();
  }, {
    passive: false
  }));
  return {
    state,
    check: soon
  };
})();
function mhIsIosHomeScreenApp() {
  try {
    return typeof window !== 'undefined' && !!window.navigator && window.navigator.standalone === true;
  } catch (_) {
    return false;
  }
}
const MH_TOUCH_MENU_GUARD = (() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  let lastTouch = false;
  document.addEventListener('pointerdown', e => {
    lastTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
  }, {
    capture: true,
    passive: true
  });
  document.addEventListener('contextmenu', e => {
    const t = e.target;
    if (t && typeof t.closest === 'function' && t.closest('input,textarea,[contenteditable]:not([contenteditable="false"]),.select-text')) return;
    const byFinger = e.pointerType === 'touch' || e.pointerType === 'pen' || !e.pointerType && lastTouch;
    if (byFinger && e.cancelable) e.preventDefault();
  }, {
    capture: true
  });
  return {
    byFinger: () => lastTouch
  };
})();
const _LI = {};
const _ICON_PATHS = {
  Heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.5 4.04 3 5.5l7 7Z"/>',
  Zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  Sword: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/>',
  Shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  ShieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
  X: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  Check: '<polyline points="20 6 9 17 4 12"/>',
  Award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  Skull: '<circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M8 20v2h8v-2"/><path d="M12.5 17l-.5-1-.5 1z"/><path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>',
  PlusCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>',
  MinusCircle: '<circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/>',
  Target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  Trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  Timer: '<line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="14" x2="15" y2="11"/><circle cx="12" cy="14" r="8"/>',
  Play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  Sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  Activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  ChevronLeft: '<polyline points="15 18 9 12 15 6"/>',
  ChevronRight: '<polyline points="9 18 15 12 9 6"/>',
  Crown: '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7z"/><path d="M5 20h14"/>',
  Edit3: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  ArrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  ArrowDownCircle: '<circle cx="12" cy="12" r="10"/><polyline points="8 12 12 16 16 12"/><line x1="12" y1="8" x2="12" y2="16"/>',
  ArrowUpCircle: '<circle cx="12" cy="12" r="10"/><polyline points="16 12 12 8 8 12"/><line x1="12" y1="16" x2="12" y2="8"/>',
  Search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  Layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  AlertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  Flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
  RotateCcw: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  Star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  Users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  User: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  HelpCircle: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  BookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  Info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  RefreshCcw: '<polyline points="1 4 1 10 7 10"/><polyline points="23 20 23 14 17 14"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15"/>',
  Coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
  ShoppingBag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  Lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  Gem: '<path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M11 3 8 9l4 12 4-12-3-6"/><path d="M2 9h20"/>',
  Package: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="M3.3 7 12 12l8.7-5"/><path d="M12 22V12"/>',
  Settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.1A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.1A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.1A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.37.35.7.6 1 .3.28.68.42 1.1.4h.1v4h-.1A1.7 1.7 0 0 0 19.4 15Z"/>',
  List: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'
};
const _icon = name => props => {
  props = props || {};
  const size = props.size || 20;
  const inner = _ICON_PATHS[name] || '<circle cx="12" cy="12" r="4"/>';
  return React.createElement('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: name === 'Heart' || name === 'Zap' || name === 'Star' || name === 'Crown' || name === 'Play' || name === 'Sparkles' ? 'currentColor' : 'none',
    stroke: 'currentColor',
    strokeWidth: props.strokeWidth || 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: props.className || '',
    style: props.style || {},
    dangerouslySetInnerHTML: {
      __html: inner
    }
  });
};
const Heart = _icon('Heart'),
  Zap = _icon('Zap'),
  Sword = _icon('Sword'),
  Shield = _icon('Shield'),
  X = _icon('X'),
  Award = _icon('Award'),
  Skull = _icon('Skull'),
  PlusCircle = _icon('PlusCircle'),
  Target = _icon('Target'),
  ShieldCheck = _icon('ShieldCheck'),
  Trophy = _icon('Trophy'),
  Timer = _icon('Timer'),
  Play = _icon('Play'),
  Sparkles = _icon('Sparkles'),
  Activity = _icon('Activity'),
  ChevronLeft = _icon('ChevronLeft'),
  ChevronRight = _icon('ChevronRight'),
  Crown = _icon('Crown'),
  Edit3 = _icon('Edit3'),
  ArrowLeft = _icon('ArrowLeft'),
  Search = _icon('Search'),
  Layers = _icon('Layers'),
  AlertCircle = _icon('AlertCircle'),
  Flag = _icon('Flag'),
  RotateCcw = _icon('RotateCcw'),
  MinusCircle = _icon('MinusCircle'),
  Star = _icon('Star'),
  Users = _icon('Users'),
  User = _icon('User'),
  Check = _icon('Check'),
  HelpCircle = _icon('HelpCircle'),
  BookOpen = _icon('BookOpen'),
  Info = _icon('Info'),
  RefreshCcw = _icon('RefreshCcw'),
  ArrowDownCircle = _icon('ArrowDownCircle'),
  ArrowUpCircle = _icon('ArrowUpCircle'),
  Coins = _icon('Coins'),
  ShoppingBag = _icon('ShoppingBag'),
  Gem = _icon('Gem'),
  Package = _icon('Package'),
  Settings = _icon('Settings'),
  List = _icon('List'),
  Lock = _icon('Lock');
const wait = ms => new Promise(r => setTimeout(r, ms));
const BATTLE_SPEEDS = [1, 1.5, 2, 3, 4];
const normalizeBattleSpeed = value => BATTLE_SPEEDS.includes(Number(value)) ? Number(value) : 1;
const BATTLE_SPEED_KEY = 'mh_battle_speed_v1';
const UPDATE_NOTICE_STYLES = ['FULL', 'MINI', 'OFF'];
const normalizeUpdateNoticeStyle = value => UPDATE_NOTICE_STYLES.includes(String(value)) ? String(value) : 'FULL';
const UPDATE_NOTICE_STYLE_KEY = 'mh_update_notice_style_v1';
const CARD_DOUBLE_TAP_MS = 350;
const BATTLE_SCREEN_STYLES = ['TACTICS_OLD', 'TACTICS_NEW'];
const normalizeBattleScreenStyle = value => BATTLE_SCREEN_STYLES.includes(String(value)) ? String(value) : 'TACTICS_NEW';
const BATTLE_SCREEN_STYLE_KEY = 'mh_battle_screen_style_v1';
const BATTLE_SCREEN_STYLE_LABELS = Object.freeze([{
  id: 'TACTICS_OLD',
  label: 'タクティクス旧',
  note: '従来のタクティクス表示'
}, {
  id: 'TACTICS_NEW',
  label: 'タクティクス新',
  note: '2×2の新しい表示'
}]);
const BATTLE_FX_SETTINGS_KEY = 'mh_battle_fx_v1';
const BATTLE_FX_LOADS = Object.freeze(['RICH', 'STANDARD', 'LIGHT', 'MINIMAL']);
const normalizeBattleFxSettings = value => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    idleMotion: v.idleMotion === 'OFF' ? 'OFF' : 'ON',
    shake: v.shake === 'OFF' ? 'OFF' : 'ON',
    load: BATTLE_FX_LOADS.includes(v.load) ? v.load : 'RICH',
    restPause: v.restPause === 'ON' ? 'ON' : 'OFF',
    autoLoad: v.autoLoad === 'ON' ? 'ON' : 'OFF',
    specialMovie: v.specialMovie === 'OFF' ? 'OFF' : 'ON',
    phaseBanner: v.phaseBanner === 'OFF' ? 'OFF' : 'ON',
    waveIntro: ['ON', 'BOSS', 'OFF'].includes(v.waveIntro) ? v.waveIntro : 'ON',
    defeatFx: v.defeatFx === 'OFF' ? 'OFF' : 'ON',
    resultFx: ['FULL', 'SHORT', 'OFF'].includes(v.resultFx) ? v.resultFx : 'FULL',
    countUp: v.countUp === 'OFF' ? 'OFF' : 'ON',
    endFx: v.endFx === 'OFF' ? 'OFF' : 'ON',
    hitStop: v.hitStop === 'OFF' ? 'OFF' : 'ON'
  };
};
const BATTLE_FX_SETTING_ITEMS = Object.freeze([{
  key: 'load',
  title: '画面の軽さ',
  desc: 'バトル画面の飾りと演出の量です。スマホが熱くなる・動きがかくつくときは、軽いほうを選んでください。仲良し度などが上がったときの演出も、軽いほど控えめになります。ダメージや進行は変わりません。',
  options: [{
    id: 'RICH',
    label: '豪華',
    note: '全ての飾りと演出'
  }, {
    id: 'STANDARD',
    label: '標準',
    note: '飾りの動きを止める'
  }, {
    id: 'LIGHT',
    label: '軽め',
    note: '待機の動きも止める'
  }, {
    id: 'MINIMAL',
    label: '最軽量',
    note: '1番軽い表示'
  }]
}, {
  key: 'autoLoad',
  title: '重いときは自動で軽く',
  desc: 'タクティクス新画面で動きのかくつきが続いたとき、画面の軽さを一段ずつ自動で下げます（「軽め」まで）。下げたぶんは、アプリを開き直すか画面の軽さを選び直すと元に戻ります。ダメージや進行は変わりません。',
  options: [{
    id: 'ON',
    label: '自動で下げる',
    note: 'かくつきを防ぐ'
  }, {
    id: 'OFF',
    label: '下げない',
    note: '選んだ軽さのまま'
  }]
}, {
  key: 'restPause',
  title: '操作がないときの一時停止',
  desc: 'タクティクス新画面で、5秒ほど何も操作せず戦闘も進んでいないあいだ、飾りやモンスターの動きを一時停止してスマホを休ませます。画面に触れるか戦闘が進むと、止まったところからすぐに動き出します。',
  options: [{
    id: 'OFF',
    label: '止めない',
    note: 'いつも動かす'
  }, {
    id: 'ON',
    label: '5秒で止める',
    note: 'スマホが熱くなりにくい'
  }]
}, {
  key: 'idleMotion',
  title: '待機中の動き',
  desc: '待っているあいだのモンスターの動き（翼の羽ばたき・しっぽや花の揺れなど）と、タクティクス新画面の枠の飾り・敵の待機の動き、WAVEのあとの画面の飾りの動きです。攻撃の演出はどちらでも出ます。',
  options: [{
    id: 'ON',
    label: '動かす',
    note: 'いつもの見た目'
  }, {
    id: 'OFF',
    label: '止める',
    note: '画面が軽くなる'
  }]
}, {
  key: 'shake',
  title: '画面の揺れ',
  desc: '会心の一撃・大技・ボスの攻撃などで画面が揺れる演出と、攻撃を受けた枠の揺れです。止めても光や数字は出ます。',
  options: [{
    id: 'ON',
    label: '揺らす',
    note: 'いつもの見た目'
  }, {
    id: 'OFF',
    label: '揺らさない',
    note: '酔いやすい人向け'
  }]
}, {
  key: 'hitStop',
  title: '当たりの間',
  desc: '攻撃が当たった瞬間に、画面の動きをほんの一瞬だけ止めて、当たった手ごたえを出します。会心の一撃と、敵を倒したときは少し長く止まります。バトルの速さを上げているときは、そのぶん短くなります。ダメージや進行は変わりません。',
  options: [{
    id: 'ON',
    label: '入れる',
    note: '当たった手ごたえが出る'
  }, {
    id: 'OFF',
    label: '入れない',
    note: '止めずに流す'
  }]
}, {
  key: 'specialMovie',
  title: '必殺技ムービー',
  desc: 'タクティクスバトルの覚醒ムーが必殺技「アポカリプス」を使うとき、画面を切り替えてムービーを流します。流さないときは、いつもの演出で短く進みます。ダメージや進行は変わりません。',
  options: [{
    id: 'ON',
    label: '流す',
    note: '画面いっぱいで見せる'
  }, {
    id: 'OFF',
    label: '流さない',
    note: 'いつもの演出で短く'
  }]
}, {
  key: 'phaseBanner',
  title: '場面切り替えの帯',
  desc: 'WAVEのあとの強化の画面や、ラン開始時の勇者モン選び・配置・アシストカードへ切り替わるとき、画面の真ん中を横切る帯を出します。操作は止まりません。',
  options: [{
    id: 'ON',
    label: '出す',
    note: '何の画面か知らせる'
  }, {
    id: 'OFF',
    label: '出さない',
    note: 'すぐ画面だけ出す'
  }]
}, {
  key: 'waveIntro',
  title: 'WAVEのはじまりの演出',
  desc: 'バトルが始まるたびに、画面の真ん中へ「WAVE ○」と相手の名前を出します。最後のWAVEは「FINAL BOSS」です。「ボスだけ」にすると最後のWAVEだけ出します。操作は止まりません。',
  options: [{
    id: 'ON',
    label: '出す',
    note: 'WAVEと相手を見せる'
  }, {
    id: 'BOSS',
    label: 'ボスだけ',
    note: '最後のWAVEだけ'
  }, {
    id: 'OFF',
    label: '出さない',
    note: 'すぐバトルへ'
  }]
}, {
  key: 'defeatFx',
  title: '敵を倒したときの演出',
  desc: '敵を倒した瞬間に、白い閃光とともに敵が消え、そのあとに「VICTORY!」を出してからWAVEリザルトへ進みます。出さないときは、すぐリザルトへ進みます。',
  options: [{
    id: 'ON',
    label: '出す',
    note: 'VICTORY!を見せる'
  }, {
    id: 'OFF',
    label: '出さない',
    note: 'すぐリザルトへ'
  }]
}, {
  key: 'resultFx',
  title: '成長・合流・アシストカードの結果',
  desc: 'トレーニング・供モンの合流・アシストカードのあとに出る、結果の画面の長さです。「短め」は半分の長さ、「出さない」は結果の画面を飛ばして先へ進みます。結果は強化の画面やステータスで確認できます。',
  options: [{
    id: 'FULL',
    label: 'ふつう',
    note: 'じっくり見せる'
  }, {
    id: 'SHORT',
    label: '短め',
    note: '半分の長さ'
  }, {
    id: 'OFF',
    label: '出さない',
    note: 'すぐ先へ進む'
  }]
}, {
  key: 'countUp',
  title: '数字が増える動き',
  desc: 'トレーニングの結果・WAVEリザルト・勝敗の画面などで、数字が元の値から新しい値へ増えていく動きです。消すと、最初から新しい値を出します。',
  options: [{
    id: 'ON',
    label: '増える',
    note: '駆け上がる'
  }, {
    id: 'OFF',
    label: 'すぐ出す',
    note: '最初から最後の値'
  }]
}, {
  key: 'endFx',
  title: 'ラン終了の飾り',
  desc: 'CHAMPIONの紙ふぶきや王冠、敗北・リタイアの演出などの飾りです。スコアなどの内容はそのまま出ます。',
  options: [{
    id: 'ON',
    label: '出す',
    note: '紙ふぶきなど'
  }, {
    id: 'OFF',
    label: '出さない',
    note: '内容だけ出す'
  }]
}]);
const UPDATE_NOTICE_STYLE_LABELS = Object.freeze([{
  id: 'FULL',
  label: 'ふつう',
  note: '横いっぱいに出す'
}, {
  id: 'MINI',
  label: '小さく',
  note: '端に小さく出す'
}, {
  id: 'OFF',
  label: '出さない',
  note: '設定から更新する'
}]);
const BUILD_DATE = typeof window !== 'undefined' && typeof window.__mhBuildDate === 'string' ? window.__mhBuildDate : '';
const WAVE_XP_TABLE = [4, 5, 6, 7, 8, 10, 12, 14, 16, 18];
const waveXpGain = (waveNum, mult) => Math.round((WAVE_XP_TABLE[waveNum - 1] || 0) * mult);
const xpForWavesCleared = (wavesCleared, mult) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveXpGain(w, mult);
  return sum;
};
const WAVE_GOLD_TABLE = WAVE_XP_TABLE.map(v => v * 10);
const waveGoldGain = (waveNum, mult) => Math.round((WAVE_GOLD_TABLE[waveNum - 1] || 0) * mult);
const goldForWavesCleared = (wavesCleared, mult) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveGoldGain(w, mult);
  return sum;
};
const BATTLE_MODE_CHALLENGE = 'challenge';
const BATTLE_MODE_QUICK = 'quick';
const BATTLE_MODE_SPECIES_CHALLENGE = 'speciesChallenge';
const BATTLE_MODE_TACTICS = 'tactics';
const BATTLE_MODE_TACTICS_SPECIES = 'tacticsSpecies';
const BATTLE_MODE_TACTICS_PRO = 'tacticsPro';
const TACTICS_BATTLE_MODES = Object.freeze([BATTLE_MODE_TACTICS, BATTLE_MODE_TACTICS_SPECIES, BATTLE_MODE_TACTICS_PRO]);
const TACTICS_SCORE_MODES = Object.freeze([BATTLE_MODE_TACTICS, BATTLE_MODE_TACTICS_PRO]);
const BATTLE_MODE_RAID_JACK_A = 'raidJackA';
const BATTLE_MODE_RAID_JACK_B = 'raidJackB';
const RAID_JACK_BATTLE_MODES = Object.freeze([BATTLE_MODE_RAID_JACK_A, BATTLE_MODE_RAID_JACK_B]);
const isRaidJackMode = mode => RAID_JACK_BATTLE_MODES.includes(mode);
const EMPTY_TACTICS_RECORD = Object.freeze({
  hs: Object.freeze({}),
  clears: Object.freeze({}),
  waves: Object.freeze({})
});
const SPECIES_CHALLENGE_PUBLIC_RELEASE = true;
const TACTICS_MODE_PUBLIC_RELEASE = false;
const CLOUD_BACKUP_PUBLIC_RELEASE = true;
const CLOUD_BACKUP_NOTICE_RELEASE = true;
const TACTICS_BETA_PRO_RELEASE = true;
const EVENT_REPLAY_RELEASE_FLAGS = Object.freeze({
  tacticsBattle: TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE,
  get raidJack() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.raidJack === true;
  },
  get raidJackRhythm() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.raidJackRhythm === true;
  },
  get rhythmMulti() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmMulti === true;
  },
  get rhythmHell() {
    return typeof rhythmHellOpen === 'function' ? rhythmHellOpen() : typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmHell === true;
  },
  get assistantChat() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantChat === true;
  },
  get tacticsTypes() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.tacticsHate === true;
  },
  get assistantAtsu() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantAtsu === true;
  },
  get assistantKyuko() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantKyuko === true;
  },
  get assistantSorashido() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantSorashido === true;
  },
  get assistantErubin() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantErubin === true;
  },
  get cardBattle() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.cardBattle === true;
  },
  get rhythmGrandOpen() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmGrandOpen === true;
  },
  get rhythmGrandOpenTeaser() {
    return typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.rhythmGrandOpenTeaser === true || RELEASE_FLAGS.rhythmGrandOpen === true);
  },
  get monsucStoryEp1() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucStoryEp1 === true;
  },
  get monsucStoryEp2() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monheroSuccess === true;
  },
  get cardCup() {
    return typeof cardCupOpen === 'function' && cardCupOpen() === true;
  },
  get xmasStoryPrologue() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.xmasStoryPrologue === true;
  },
  get rhythmDungeonStory() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmDungeonStory === true;
  },
  get beatQuestStory() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.beatQuestStory === true;
  },
  get raidXmas() {
    return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.raidXmas === true;
  }
});
const eventReplayReleased = event => !event?.releaseFlag || EVENT_REPLAY_RELEASE_FLAGS[event.releaseFlag] === true;
const EVENT_STORY_CLOSING_GRACE_MS = 14 * 24 * 60 * 60 * 1000;
const EVENT_STORY_PERIODS = Object.freeze([Object.freeze({
  id: 'halloween_night_2026',
  name: 'ハロウィン・ナイト／カボチャの大王ジャック',
  story: /^(halloween_night_2026_|raid_jack_)/,
  endAt: '2026-11-01T04:00:00+09:00',
  closing: Object.freeze(['raid_jack_ending_cleared', 'raid_jack_ending_notcleared']),
  replayAll: true
}), Object.freeze({
  id: 'xmas_2026',
  name: '聖夜の名探偵',
  story: /^(xmas_story_|raid_xmas_)/,
  endAt: '2026-12-31T04:00:00+09:00',
  closing: Object.freeze(['raid_xmas_ending_cleared', 'raid_xmas_ending_notcleared']),
  replayAll: true
}), Object.freeze({
  id: 'symphony_2026_09_17',
  name: '異世界交響祭',
  story: /^symphony_2026_09_17/,
  endAt: '2026-09-21T04:00:00+09:00',
  closing: Object.freeze(['symphony_2026_09_17_thanks']),
  replayAll: true
}), Object.freeze({
  id: 'weekend_2026_09_11',
  name: 'モンヒロビート杯',
  story: /^monbeat_cup_2026_09/,
  endAt: '2026-09-14T05:00:00+09:00',
  closing: Object.freeze(['monbeat_cup_2026_09_thanks']),
  replayAll: true
}), Object.freeze({
  id: 'pandora_wings_2026_11_02',
  name: '鍵の向こう側へ',
  story: /^pandora_wings_2026_/,
  endAt: '2026-11-09T04:00:00+09:00',
  closing: Object.freeze(['pandora_wings_2026_ep8'])
}), Object.freeze({
  id: 'flower3_2026_11_23',
  name: '咲かせて！ハナウタ・ノート',
  story: /^flower3_2026_/,
  endAt: '2026-11-30T00:00:00+09:00',
  closing: Object.freeze(['flower3_2026_ep8'])
})]);
const eventStoryPeriodOf = id => {
  const s = String(id || '');
  return EVENT_STORY_PERIODS.find(p => p.story.test(s)) || null;
};
const eventStoryAutoPlayOpen = (id, now = Date.now()) => {
  try {
    const period = eventStoryPeriodOf(id);
    if (!period) return true;
    const end = Date.parse(period.endAt);
    if (!Number.isFinite(end) || !Number.isFinite(now)) return false;
    if (now < end) return true;
    return period.closing.includes(String(id)) && now < end + EVENT_STORY_CLOSING_GRACE_MS;
  } catch (e) {
    return false;
  }
};
const EVENT_REPLAY_END_AT = EVENT_STORY_PERIODS.filter(p => p.replayAll).map(p => [p.story, p.endAt]);
const eventReplayEnded = (event, now = Date.now()) => {
  try {
    const id = String(event?.id || '');
    const hit = EVENT_REPLAY_END_AT.find(([re]) => re.test(id));
    return !!hit && now >= Date.parse(hit[1]);
  } catch (e) {
    return false;
  }
};
const eventReplayDateMs = event => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/.exec(typeof event?.date === 'string' ? event.date : '');
  if (!m) return null;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0) - 9, +(m[5] || 0));
  return Number.isFinite(ms) ? ms : null;
};
const eventReplayDateText = event => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(typeof event?.date === 'string' ? event.date : '');
  return m ? `${m[1]}/${m[2]}/${m[3]}` : '';
};
const eventReplaySorted = keep => (typeof EVENT_REPLAYS !== 'undefined' && EVENT_REPLAYS || []).filter(keep).map((event, index) => ({
  event,
  index,
  ms: eventReplayDateMs(event)
})).sort((a, b) => (a.ms == null ? 1 : 0) - (b.ms == null ? 1 : 0) || (b.ms || 0) - (a.ms || 0) || a.index - b.index).map(row => row.event);
const eventReplayList = () => eventReplaySorted(eventReplayReleased);
const eventReplayAllList = () => eventReplaySorted(() => true);
const EVENT_REPLAY_GROUPS = Object.freeze([{
  id: 'flower3',
  genre: 'event',
  emoji: '🌸',
  label: '花の女3人の新曲',
  note: 'みゅあ・きき・ももの曲作りのお話',
  color: '#f9a8d4'
}, {
  id: 'pandora_wings',
  genre: 'event',
  emoji: '🗝️',
  label: '鍵の向こう側へ',
  note: 'パンドラとふたつの翼のお話',
  color: '#c084fc'
}, {
  id: 'monsuc',
  genre: 'play',
  emoji: '🌱',
  label: 'モンヒロサクセス',
  note: '新しい育成場のお話',
  color: '#4ade80'
}, {
  id: 'beat_dungeon',
  genre: 'play',
  label: 'ビートダンジョン',
  note: '穴の底の曲のお話',
  color: '#c084fc'
}, {
  id: 'beat_quest',
  genre: 'play',
  label: 'ビートクエスト',
  note: '消えた歌を探す旅のお話',
  color: '#f5c542'
}, {
  id: 'issa_song',
  genre: 'song',
  label: 'イッサ博士の歌',
  note: '時計塔の自動アンコール発表会のお話',
  color: '#e2e8f0'
}, {
  id: 'wof_song',
  genre: 'song',
  emoji: '🌌',
  label: 'あつとみゅあの歌',
  note: 'W.o.F のころの思い出の歌のお話',
  color: '#a78bfa'
}, {
  id: 'erubin_song',
  genre: 'song',
  emoji: '🏜️',
  label: 'えるびんの歌',
  note: 'えるびんが初めて作った曲のお話',
  color: '#d6b47a'
}, {
  id: 'kiki_song',
  genre: 'song',
  emoji: '🎹',
  label: 'ききの初めての曲',
  note: 'ききが初めて作った曲のお話',
  color: '#f9a8d4'
}, {
  id: 'xmas',
  genre: 'event',
  emoji: '🎄',
  label: '聖夜の名探偵',
  note: '雪山のペンションのお話',
  color: '#f0c96c'
}, {
  id: 'halloween',
  genre: 'event',
  emoji: '🎃',
  label: 'ハロウィン・ナイト',
  note: 'レイドバトルとジャックのお話',
  color: '#fb923c'
}, {
  id: 'update',
  genre: 'play',
  emoji: '✨',
  label: '新しい遊びのお話',
  note: '新しい遊びができたときの案内',
  color: '#e879f9'
}, {
  id: 'beat_point',
  genre: 'event',
  emoji: '🎵',
  label: 'ビートP',
  note: 'ビートPと交換所のお話',
  color: '#34d399'
}, {
  id: 'symphony',
  genre: 'event',
  emoji: '🎼',
  label: '異世界交響祭',
  note: 'モンヒロビートの大会',
  color: '#38bdf8'
}, {
  id: 'cup',
  genre: 'event',
  emoji: '🏆',
  label: '週末ゲリラ杯',
  note: 'モンヒロビートの大会',
  color: '#fbbf24'
}, {
  id: 'assistant',
  genre: 'assistant',
  emoji: '💬',
  label: '助手のお話',
  note: 'きき・ももすけ・あつ・きゅうことの出会い',
  color: '#f472b6'
}]);
const EVENT_REPLAY_GROUP_FALLBACK = 'update';
const eventReplayGroups = (keep = eventReplayReleased) => {
  const known = new Set(EVENT_REPLAY_GROUPS.map(group => group.id));
  const asc = eventReplaySorted(keep).map((event, index) => ({
    event,
    index,
    ms: eventReplayDateMs(event)
  })).sort((a, b) => (a.ms == null ? 1 : 0) - (b.ms == null ? 1 : 0) || (a.ms || 0) - (b.ms || 0) || a.index - b.index).map(row => row.event);
  const groupOf = event => known.has(event && event.group) ? event.group : EVENT_REPLAY_GROUP_FALLBACK;
  return EVENT_REPLAY_GROUPS.map(group => ({
    ...group,
    events: asc.filter(event => groupOf(event) === group.id)
  })).filter(group => group.events.length > 0);
};
const EVENT_REPLAY_GENRES = Object.freeze([{
  id: 'event',
  emoji: '📅',
  label: '期間イベント',
  note: '開催したイベントのお話',
  color: '#fb923c'
}, {
  id: 'assistant',
  emoji: '💬',
  label: '助手のお話',
  note: '出会いと季節の小話',
  color: '#f472b6'
}, {
  id: 'song',
  emoji: '🎵',
  label: '曲のお話',
  note: '新しい曲ができるまで',
  color: '#a78bfa'
}, {
  id: 'play',
  emoji: '🆕',
  label: '遊びの案内',
  note: '新しい遊びができた日',
  color: '#38bdf8'
}]);
const EVENT_REPLAY_GENRE_OF_EVENT = Object.freeze({
  kyuko_winter_2026_11: 'assistant',
  kiki_twintail_2026_11: 'assistant',
  beat_point_always_2026_09_24: 'play'
});
const EVENT_REPLAY_SONG_STORIES = Object.freeze({
  sparkling_pink_kiki_story: {
    songId: 'sparkling_pink_overture',
    who: ['kiki']
  },
  desert_crown_story: {
    songId: 'desert_crown',
    who: ['erubin']
  },
  beyond_same_sky_story: {
    songId: 'beyond_the_same_sky',
    who: ['atsu', 'mua']
  },
  neji_wa_ippon_story: {
    songId: 'neji_wa_ippon',
    who: ['dra']
  }
});
const EVENT_REPLAY_PLAY_AREAS = Object.freeze([{
  id: 'beat',
  test: /^(rhythm_|beat_point_)/,
  label: '🎵 モンヒロビート'
}, {
  id: 'tactics',
  test: /^tactics_/,
  label: '⚔️ タクティクスバトル'
}, {
  id: 'card',
  test: /^card_/,
  label: '🃏 MFバトルカード'
}, {
  id: 'monsuc',
  test: /^monsuc_/,
  label: '🌱 モンヒロサクセス'
}, {
  id: 'assistant',
  test: /^assistant_/,
  label: '🤝 助手と遊ぶ'
}, {
  id: 'other',
  test: /.*/,
  label: '✨ そのほか'
}]);
const eventReplayGenreOf = event => {
  if (!event) return 'event';
  if (EVENT_REPLAY_GENRE_OF_EVENT[event.id]) return EVENT_REPLAY_GENRE_OF_EVENT[event.id];
  const group = EVENT_REPLAY_GROUPS.find(g => g.id === event.group) || EVENT_REPLAY_GROUPS.find(g => g.id === EVENT_REPLAY_GROUP_FALLBACK);
  return group && group.genre || 'event';
};
const eventReplayPlayAreaOf = event => EVENT_REPLAY_PLAY_AREAS.find(a => a.test.test(String(event && event.id || ''))) || EVENT_REPLAY_PLAY_AREAS[EVENT_REPLAY_PLAY_AREAS.length - 1];
const eventReplayWhoOf = event => {
  const song = event && EVENT_REPLAY_SONG_STORIES[event.id];
  const ids = song ? song.who : [String(event && event.id || '').split('_')[0]];
  const list = typeof ASSISTANT_LIST !== 'undefined' && Array.isArray(ASSISTANT_LIST) ? ASSISTANT_LIST.filter(a => typeof assistantReleased !== 'function' || assistantReleased(a.id)) : [];
  return ids.map(id => list.find(a => a.id === id)).filter(Boolean);
};
const eventReplayGenreList = (keep = eventReplayReleased) => {
  const groups = eventReplayGroups(keep);
  return EVENT_REPLAY_GENRES.map(genre => {
    const events = [];
    const series = [];
    groups.forEach(group => {
      const mine = group.events.filter(event => eventReplayGenreOf(event) === genre.id);
      if (!mine.length) return;
      events.push(...mine);
      series.push({
        ...group,
        events: mine
      });
    });
    const ms = event => eventReplayDateMs(event) || 0;
    events.sort((a, b) => ms(a) - ms(b));
    return {
      ...genre,
      series,
      events
    };
  }).filter(genre => genre.events.length > 0);
};
const SPECIES_CHALLENGE_UNLOCK_DIFFICULTIES = Object.freeze(['Master', 'GrandMaster', 'Hell', 'Legend']);
const SPECIES_CHALLENGE_UNLOCK_TEXT = 'チャレンジ Master以上クリアで解放';
const isSpeciesChallengeUnlocked = clearCounts => SPECIES_CHALLENGE_UNLOCK_DIFFICULTIES.some(key => (Number(clearCounts?.[key]) || 0) > 0);
const SPECIES_CHALLENGE_MODE = Object.freeze({
  id: BATTLE_MODE_SPECIES_CHALLENGE,
  label: '種族チャレンジ',
  short: '種族',
  emoji: '🧬',
  color: '#67e8f9',
  tagline: '1つの種族だけで挑む、しばりプレイのモード',
  highlights: [['🧬', 'ひとつの種族だけでWAVE1〜10'], ['🔓', '種族別に難易度を解放していく'], ['🏅', '記録は種族別に残る']],
  points: [['🧬', 'どんなモード', '挑む前に種族(モッチー種・ピクシー種など)をひとつ選び、その種族だけでWAVE1〜10を戦い抜くモードです。使えるモンスターが限られるぶん、その種族をどこまで育てているかがそのまま結果に出ます。'], ['⚔️', '編成', '勇者モン1体と供モン最大3体で挑みます。選べるのは、その種族の解放済みベースモンと所持マスモンだけです。ふだんの編成と同じで同じモンスターは勇者・供モンを通して1体まで(重複不可)ですが、同じ種族の別のモンスターなら一緒に連れていけます(モッチー種ならモッチーとミタラシなど)。そのため実際に選べる供モンの数は、その種族のモンスターの種類によって0〜3体で変わります。供モン0体のまま挑むこともできます。'], ['🤝', '供モンの加入', '事前に選んだ供モンは、最初から全員いるわけではありません。WAVE2・4・6をクリアしたとき、まだ加入していない供モンから1体を選んで加えます。誰をいつ加えるかは、その場で決められます。'], ['👹', '難しさ', '難易度は14段階です。Beginner〜Expertは最初から挑めます。Master以降は、同じ種族で1つ前の難易度をクリアすると順に解放されます。ある種族で進めても、ほかの種族の解放には影響しません。'], ['🔥', '上位の難易度', 'EXTREME以上では、極限チャレンジと同じ特殊ルールがそのまま適用されます。敵の強さや報酬の倍率も極限チャレンジと同じ設定です。'], ['💎', 'もらえるもの', '経験値・ダイヤは難易度の設定どおりです。加えて、種族と難易度の組み合わせごとに初回クリア報酬があります。'], ['🏅', '記録', '自己ベストスコア・最短クリアターン・クリア回数は、種族と難易度の組み合わせごとに別々に残ります。同じ難易度でも種族が違えば別の記録です。チャレンジモードの自己ベストや最高到達WAVEは書き換わりません。'], ['⭐', 'マスモン登録', '勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。チャレンジモードと同じです。'], ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'], ['🔁', 'AUTO', 'AUTOでの自動戦闘は使えます。ただしクリア後にそのまま次の周へ入る「AUTO∞」は使えません。挑むたびに種族・難易度・編成を選び直すモードのためです。'], ['🎯', 'こんな人におすすめ', '特定の種族を集中して育てている人、いつもの編成とは違う制限つきの戦いを試したい人、種族ごとにやり込みたい人向けです。']]
});
const TACTICS_MODE = Object.freeze({
  id: BATTLE_MODE_TACTICS,
  label: 'タクティクスチャレンジ',
  cardLabel: 'チャレンジモード',
  short: 'タクティクス',
  emoji: '🎯',
  color: '#fb923c',
  tagline: '強化を選んでじっくり攻略する、基本のモード',
  highlights: [['🏆', '技を見てから強化を選ぶ王道'], ['💎', '経験値・ダイヤは難易度どおり'], ['📊', 'このモード専用のスコアランキング']],
  points: [['⚔️', '編成', 'ベースモンもマスモンも自由に連れていけます。勇者モン1体と供モンで挑みます。'], ['❤️', 'ステータスの持ち方', 'ライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます(クラシックバトルはパーティ全員ぶんの合計)。倒れたモンスターはその場では戦えなくなり、ライフが満タンまで戻ると立ち上がります。全員が倒れたときだけ負けです。'], ['📈', 'WAVEのあいだの強化', 'クラシックバトルのチャレンジモードと同じで、WAVEをクリアするたびに強化フェーズがあります。敵がどんな技を使ってくるかを見てから、どこを伸ばすかを決められます。'], ['👹', '難しさ', '難易度は通常9段階と極限5段階です。敵は通常攻撃と必殺技だけでなく、間合い攻撃・連撃・貫通撃・攻撃力アップなど、それぞれ違う技を使ってきます。どの技が来るかは1ターン前に予告されるので、ガードで受けるか、間合いを変えるか、動きを止めるかをその場で選びます。'], ['💎', 'もらえる経験値とダイヤ', 'ブリーダー経験値・絆経験値・ダイヤは、どれも難易度の設定どおりの倍率です。モードによる上乗せはありません。'], ['🏆', 'スコアと記録', 'スコアはこのモード専用の全国ランキングに反映されます。自己ベストスコア・最高到達WAVE・クリア回数も専用の場所に残り、ほかのモードの記録は書き換わりません。'], ['🤝', '供モンの加入', '決まったWAVEで供モンが加わります。ただしタクティクスバトルでは、供モンが加わるとそのぶん敵も強くなります。強く育てたモンスターを連れていくほど敵も手ごわくなるので、少ない人数のまま進むという選び方もできます。'], ['⭐', 'マスモン登録', '勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'], ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'], ['🎯', 'こんな人におすすめ', '育成の数字だけでなく、その場の判断で勝ちたい人、いつもの押し切りが通じない戦いを試したい人向けです。']]
});
const TACTICS_SPECIES_MODE = Object.freeze({
  id: BATTLE_MODE_TACTICS_SPECIES,
  label: 'タクティクス種族チャレンジ',
  cardLabel: '種族チャレンジ',
  short: '種族',
  emoji: '🧬',
  color: '#67e8f9',
  tagline: '1つの種族だけで挑む、しばりプレイのモード',
  highlights: [['🧬', 'ひとつの種族だけでWAVE1〜10'], ['🔓', '種族別に難易度を解放していく'], ['🏅', '記録は種族別に残る']],
  points: [['🧬', 'どんなモード', '挑む前に種族をひとつ選び、その種族だけでWAVE1〜10を戦い抜くモードです。クラシックバトルの種族チャレンジと同じしばりで、戦い方だけがタクティクスバトルになります。'], ['⚔️', '編成', '勇者モン1体と供モン最大3体で挑みます。選べるのは、その種族の解放済みベースモンと所持マスモンだけです。同じモンスターは1体までですが、同じ種族の別のモンスターなら一緒に連れていけます。'], ['❤️', 'ステータスの持ち方', 'ライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます(クラシックバトルはパーティ全員ぶんの合計)。倒れたモンスターはその場では戦えなくなり、ライフが満タンまで戻ると立ち上がります。全員が倒れたときだけ負けです。'], ['🤝', '供モンの加入', '事前に選んだ供モンは、WAVE2・4・6をクリアしたときに1体ずつ加わります。加わるとそのぶん敵も強くなります。'], ['👹', '難しさ', '難易度は14段階です。最初の5段階は最初から挑めます。その先は、同じ種族で1つ前の難易度をクリアすると順に解放されます。'], ['💎', 'もらえるもの', '経験値・ダイヤは難易度の設定どおりです。加えて、種族と難易度の組み合わせごとに初回クリア報酬があります。'], ['🏅', '記録', '自己ベストスコア・最短クリアターン・クリア回数は、種族と難易度の組み合わせごとに別々に残ります。クラシックバトルの種族チャレンジの記録は書き換わりません。'], ['⭐', 'マスモン登録', '勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'], ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'], ['🎯', 'こんな人におすすめ', '特定の種族を育てている人で、押し切りではなく読み合いで勝ちたい人向けです。']]
});
const TACTICS_PRO_MODE = Object.freeze({
  id: BATTLE_MODE_TACTICS_PRO,
  label: 'タクティクスプロ',
  cardLabel: 'プロモード',
  short: 'プロ',
  emoji: '🎓',
  color: '#f472b6',
  tagline: 'ベースモンだけで挑む、育成に頼れない特殊モード',
  highlights: [['🔥', '育てたマスモンなしで挑む実力勝負'], ['💎', '絆経験値3倍・ブリーダー経験値1.5倍'], ['📊', 'このモード専用のスコアランキング']],
  points: [['⚔️', '編成', '育てたマスモンは1体も連れていけません。全員が素のベースモンです。積み上げたステータス・強化ポイント・固有技レベル・限界突破は、このモードでは一切使えません。'], ['❤️', 'ステータスの持ち方', 'ライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます(クラシックバトルはパーティ全員ぶんの合計)。倒れたモンスターはその場では戦えなくなり、ライフが満タンまで戻ると立ち上がります。全員が倒れたときだけ負けです。'], ['📈', 'WAVEのあいだの強化', 'WAVEをクリアするたびに強化フェーズがあります。素の状態から始まるぶん、誰をどこまで伸ばすかの判断がそのまま結果に出ます。'], ['👹', '難しさ', '難易度は通常9段階と極限5段階です。敵は間合い攻撃・連撃・貫通撃・攻撃力アップなどを使い分け、どの技が来るかは1ターン前に予告されます。育てた個体に頼れないぶん、読み合いの比重が1番大きいモードです。'], ['💎', 'もらえる経験値とダイヤ', '絆経験値が3倍、ブリーダー経験値が1.5倍になります（難易度の倍率にさらにかかります）。ダイヤとスコアの倍率は難易度の設定どおりです。'], ['🏆', 'スコアと記録', 'スコアはこのモード専用の全国ランキングに反映されます。自己ベスト・最高到達WAVE・クリア回数も専用の場所に残り、ほかのモードの記録は書き換わりません。'], ['🤝', '供モンの加入', '始める前に供モンの候補を5体選びます。実際に加入候補として出るのは、その5体からランダムに選ばれた3体です。加わるとそのぶん敵も強くなります。'], ['⭐', 'マスモン登録', '勇者モンにしたベースモンは、プレイが終わったあとマスモンとして登録できます。'], ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'], ['🎯', 'こんな人におすすめ', '育成の力を借りずに、その場の判断だけで勝ちたい人向けです。']]
});
const BATTLE_MODE_PRO = 'pro';
const normalizeBattleMode = value => value === BATTLE_MODE_QUICK || value === BATTLE_MODE_PRO ? value : BATTLE_MODE_CHALLENGE;
const QUICK_REWARD_MULT = 1.5;
const PRO_BOND_XP_MULT = 3;
const PRO_BREEDER_XP_MULT = 1.5;
const PRO_ALLY_POOL_SIZE = 5;
const PRO_ALLY_OFFER_SIZE = 3;
const PRO_LAST_PARTY_KEY = 'mh_pro_last_party';
const EMPTY_PRO_LAST_PARTY = Object.freeze({
  heroBaseId: null,
  heroDistance: null,
  allyBaseIds: Object.freeze(Array(PRO_ALLY_POOL_SIZE).fill(null))
});
const normalizeProLastParty = (value, unlockedBaseIds = []) => {
  const unlocked = new Set(Array.isArray(unlockedBaseIds) ? unlockedBaseIds.filter(id => typeof id === 'string') : []);
  const validId = id => typeof id === 'string' && unlocked.has(id) ? id : null;
  const heroBaseId = validId(value?.heroBaseId);
  const heroDistance = heroBaseId && Number.isInteger(value?.heroDistance) && value.heroDistance >= 0 && value.heroDistance < 4 ? value.heroDistance : null;
  const savedAllies = Array.isArray(value?.allyBaseIds) ? value.allyBaseIds : [];
  return {
    heroBaseId,
    heroDistance,
    allyBaseIds: Array.from({
      length: PRO_ALLY_POOL_SIZE
    }, (_, index) => validId(savedAllies[index]))
  };
};
const QUICK_GROWTH_MULT = 1.10;
const calculateRemainingHp = (currentHp, finalDamage) => Math.max(0, (Number(currentHp) || 0) - (Number(finalDamage) || 0));
const resolveEffectiveMaxStat = (baseMax, buffPct) => Math.floor((Number(baseMax) || 0) * (1 + (Number(buffPct) || 0)));
const quickGrowStat = value => Math.floor((Number(value) || 0) * QUICK_GROWTH_MULT);
const resolveQuickGrowthStats = ({
  hp,
  atk,
  def,
  guts
}, growthRate = QUICK_GROWTH_MULT - 1) => ({
  hp: Math.floor((Number(hp) || 0) * (1 + growthRate)),
  atk: Math.floor((Number(atk) || 0) * (1 + growthRate)),
  def: Math.floor((Number(def) || 0) * (1 + growthRate)),
  guts: Math.floor((Number(guts) || 0) * (1 + growthRate))
});
const isQuickMode = mode => normalizeBattleMode(mode) === BATTLE_MODE_QUICK;
const isProMode = mode => mode === BATTLE_MODE_TACTICS_PRO || normalizeBattleMode(mode) === BATTLE_MODE_PRO;
const isSpeciesChallengeMode = mode => mode === BATTLE_MODE_SPECIES_CHALLENGE || mode === BATTLE_MODE_TACTICS_SPECIES;
const isTacticsMode = mode => TACTICS_BATTLE_MODES.includes(mode) || isRaidJackMode(mode);
const QUICK_REWARD_POLICY_GROWTH = 'growth';
const QUICK_REWARD_POLICY_PSYCHE = 'psyche';
const QUICK_REWARD_POLICY_DIAMOND = 'diamond';
const normalizeQuickRewardPolicy = value => value === QUICK_REWARD_POLICY_PSYCHE || value === QUICK_REWARD_POLICY_DIAMOND ? value : QUICK_REWARD_POLICY_GROWTH;
const applyQuickXpPolicy = (value, mode, policy) => isQuickMode(mode) && normalizeQuickRewardPolicy(policy) !== QUICK_REWARD_POLICY_GROWTH ? 0 : value;
const applyQuickPsychePolicy = (value, mode, policy) => isQuickMode(mode) && normalizeQuickRewardPolicy(policy) === QUICK_REWARD_POLICY_PSYCHE ? value * 2 : value;
const applyQuickDiamondPolicy = (value, mode, policy) => isQuickMode(mode) && normalizeQuickRewardPolicy(policy) === QUICK_REWARD_POLICY_DIAMOND ? value * 2 : value;
const modeBreederXpMult = mode => isQuickMode(mode) ? QUICK_REWARD_MULT : isProMode(mode) ? PRO_BREEDER_XP_MULT : 1;
const modeBondXpMult = mode => isQuickMode(mode) ? QUICK_REWARD_MULT : isProMode(mode) ? PRO_BOND_XP_MULT : 1;
const modeGoldMult = mode => isQuickMode(mode) ? QUICK_REWARD_MULT : 1;
const applyModeReward = (value, mult) => mult === 1 ? value : Math.floor(value * mult);
const waveXpGainInMode = (waveNum, mult, mode) => applyModeReward(waveXpGain(waveNum, mult), modeBreederXpMult(mode));
const waveGoldGainInMode = (waveNum, mult, mode) => applyModeReward(waveGoldGain(waveNum, mult), modeGoldMult(mode));
const waveBondXpGainInMode = (waveNum, mult, mode) => applyModeReward(waveXpGain(waveNum, mult), modeBondXpMult(mode));
const xpForWavesClearedInMode = (wavesCleared, mult, mode) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveXpGainInMode(w, mult, mode);
  return sum;
};
const goldForWavesClearedInMode = (wavesCleared, mult, mode) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveGoldGainInMode(w, mult, mode);
  return sum;
};
const bondXpForWavesClearedInMode = (wavesCleared, mult, mode) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveBondXpGainInMode(w, mult, mode);
  return sum;
};
const modeKeyPrefix = mode => isRaidJackMode(mode) ? 'mh_raid_jack_unused_' : mode === BATTLE_MODE_TACTICS_PRO ? 'mh_tactics_pro_' : isTacticsMode(mode) ? 'mh_tactics_' : isQuickMode(mode) ? 'mh_quick_' : isProMode(mode) ? 'mh_pro_' : 'mh_';
const bestScoreKey = (mode, diff) => `${modeKeyPrefix(mode)}hs_${diff}`;
const bestWaveKey = (mode, diff) => `${modeKeyPrefix(mode)}highest_wave_${diff}`;
const clearCountKey = (mode, diff) => `${modeKeyPrefix(mode)}clears_${diff}`;
const isQuickDifficultyCleared = (difficulty, challengeClears, proClears, extremeClears) => [challengeClears, proClears, extremeClears].some(clears => (Number(clears?.[difficulty]) || 0) > 0);
const quickDifficultiesAtOrAbove = difficulty => {
  const order = Object.keys(QUICK_DIFFICULTY_SETTINGS);
  const index = order.indexOf(difficulty);
  return index < 0 ? [difficulty] : order.slice(index);
};
const isQuickDifficultyUnlocked = (difficulty, challengeClears, proClears, extremeClears) => quickDifficultiesAtOrAbove(difficulty).some(id => isQuickDifficultyCleared(id, challengeClears, proClears, extremeClears));
const RHYTHM_PLAY_RUN_LOOP_MIN = 2;
const RHYTHM_PLAY_RUN_LOOP_SCALE = 2;
const RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE = 3;
const rhythmPlayRunLoops = (durationMs, scale = RHYTHM_PLAY_RUN_LOOP_SCALE) => {
  const ms = Number(durationMs);
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  const mult = Number(scale);
  const safeMult = Number.isFinite(mult) && mult > 0 ? mult : RHYTHM_PLAY_RUN_LOOP_SCALE;
  const base = Math.max(RHYTHM_PLAY_RUN_LOOP_MIN, Math.floor(ms / 60000));
  return Math.floor(base * safeMult);
};
const rhythmPlayRunLoopScale = (songId, event, campaign) => {
  const campaignScale = campaign ? Number(campaign.loopScale) : NaN;
  if (Number.isFinite(campaignScale) && campaignScale > 0) return campaignScale;
  const ids = event && Array.isArray(event.songIds) ? typeof rhythmEventPlaySongIds === 'function' ? rhythmEventPlaySongIds(event) : event.songIds : null;
  const id = songId === null || songId === undefined ? '' : String(songId);
  return id && ids && ids.includes(id) ? RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE : RHYTHM_PLAY_RUN_LOOP_SCALE;
};
const rhythmLoopCampaignAt = nowMs => {
  const c = typeof rhythmEventPointCampaignAt === 'function' ? rhythmEventPointCampaignAt(nowMs) : null;
  return c && Number(c.loopScale) > 0 && Number(c.loopBoost) > 0 ? c : null;
};
const isQuickModeClearedAtOrAbove = (difficulty, quickClears) => quickDifficultiesAtOrAbove(difficulty).some(id => (Number(quickClears?.[id]) || 0) > 0);
const rhythmPlayRunLoopsAllowed = (difficulty, quickClears) => isQuickModeClearedAtOrAbove(difficulty, quickClears);
const isAutoQuickRunDifficultyAllowed = (difficulty, quickClears) => isQuickModeClearedAtOrAbove(difficulty, quickClears);
const PRO_RUN_QUICK_LOOP_SCALE = 5;
const PRO_RUN_QUICK_LOOP_MIN = 1;
const proRunQuickLoops = (wavesCleared, difficultyPower, scale = PRO_RUN_QUICK_LOOP_SCALE) => {
  const waves = Math.max(0, Math.trunc(Number(wavesCleared) || 0));
  if (waves <= 0) return 0;
  const power = Number(difficultyPower);
  if (!Number.isFinite(power) || power <= 0) return 0;
  const mult = Number(scale);
  const safeScale = Number.isFinite(mult) && mult > 0 ? mult : PRO_RUN_QUICK_LOOP_SCALE;
  return Math.max(PRO_RUN_QUICK_LOOP_MIN, Math.floor(waves / 10 * power * safeScale));
};
const rhythmPlayRunLoopsForResult = (loops, cleared) => {
  const base = Math.max(0, Math.trunc(Number(loops) || 0));
  if (base <= 0) return 0;
  return cleared === false ? 0 : base;
};
const highestModeScore = (scores, difficultyIds) => Math.max(0, ...difficultyIds.map(diff => {
  const value = Number(scores?.[diff]);
  return Number.isFinite(value) && value > 0 ? value : 0;
}));
const highestModeWave = (waves, difficultyIds) => Math.max(0, ...difficultyIds.map(diff => {
  const value = Number(waves?.[diff]);
  return Number.isFinite(value) && value > 0 ? value : 0;
}));
const BATTLE_MODES = [{
  id: BATTLE_MODE_CHALLENGE,
  label: 'チャレンジモード',
  short: 'チャレンジ',
  emoji: '🏆',
  color: '#818cf8',
  tagline: '強化を選んでじっくり攻略する、基本のモード',
  highlights: [['🏆', '伸ばす強化を自分で決める王道'], ['💎', '経験値・ダイヤは難易度どおり'], ['📊', 'スコアランキングに反映される']],
  points: [['⚔️', '編成', 'ベースモンもマスモンも自由に連れていけます。勇者モン1体と供モンで挑みます。'], ['📈', 'WAVEのあいだの強化', 'WAVEをクリアするたびに強化フェーズがあります。ちから・丈夫さ・ライフ・ガッツのどれを伸ばすかを自分で選べるので、編成のかみ合わせを考えながら組み立てられます。ブリーダーの教えもここで選びます。'], ['👹', '難しさ', '9段階の難易度から選べます。強化を自分で選べるぶん、うまく組み立てれば高い難易度でも十分に戦えます。育てたマスモンをそのまま活かせる、1番素直な難しさです。'], ['💎', 'もらえる経験値とダイヤ', 'ブリーダー経験値・絆経験値・ダイヤは、どれも難易度の設定どおりの倍率です。モードによる上乗せはありません。'], ['🏆', 'スコアと記録', 'スコアは難易度ごとの全国ランキングに反映されます。自己ベストスコア・最高到達WAVE・クリア回数も難易度ごとに残ります。'], ['🤝', '供モンの加入', '決まったWAVEで供モンが加わります。加わるモンスターは所持しているモンスターから選べます。'], ['⭐', 'マスモン登録', '勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'], ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'], ['🎯', 'こんな人におすすめ', 'じっくり考えて攻略したい人、ランキング上位や自己ベスト更新を狙いたい人向けです。']]
}, {
  id: BATTLE_MODE_QUICK,
  label: 'クイックモード',
  short: 'クイック',
  emoji: '⚡',
  color: '#2dd4bf',
  tagline: '短い時間でモンスターを育てるためのモード',
  highlights: [['⚡', '育成向き。短い時間で何周でも回せる'], ['💎', '経験値・ダイヤが1.5倍'], ['🚫', 'スコアランキングは無し']],
  points: [['⚔️', '編成', 'ベースモンもマスモンも自由に連れていけます。育てたいモンスターを勇者モンにすると、そのモンスターの絆経験値が1番多く貯まります。'], ['📈', 'WAVEのあいだの強化', '強化を選ぶ画面は出ません。かわりにWAVEをクリアするたび、味方全員の全ステータス（ライフ・ちから・丈夫さ・ガッツ）がそのときの値から10%上がり、ライフとガッツが満タンまで回復します。'], ['👹', '難しさ', '9段階の難易度から選べます。強化を選べないぶん苦手をふさぎにくく、チャレンジモードとは違う難しさがあります。育成が目的なので、無理のない難易度で回すのが向いています。'], ['💎', 'もらえる経験値とダイヤ', 'ブリーダー経験値・絆経験値・ダイヤが、難易度の倍率にさらに1.5倍かかります。同じ時間で1番多く育つのがこのモードです。'], ['🏆', 'スコアと記録', 'スコアは競いません。ランキングには載らず、チャレンジモードの自己ベストも書き換わりません。記録はクイック専用の場所に、最高到達WAVEとクリア回数として残ります。'], ['🤝', '供モンの加入', '決まったWAVEで供モンが加わります。加わったあと、味方の誰か1体の固有技がランダムで1レベル上がります（上限Lv.8）。技を選ぶ画面は出ません。'], ['⭐', 'マスモン登録', '勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'], ['⏩', 'スキップチケット', 'このモードでだけ使えます。チケットのある難易度は、戦わずに一気にクリアぶんの報酬を受け取れます。'], ['🎯', 'こんな人におすすめ', '新しいモンスターを早く育てたい人、絆レベルや強化ポイントをまとめて稼ぎたい人向けです。']]
}, {
  id: BATTLE_MODE_PRO,
  label: 'プロモード',
  short: 'プロ',
  emoji: '🎓',
  color: '#f472b6',
  tagline: 'ベースモンだけで挑む、育成に頼れない特殊モード',
  highlights: [['🔥', '育てたマスモンなしで挑む実力勝負'], ['💎', '絆経験値3倍・ブリーダー経験値1.5倍'], ['📊', 'プロ専用のスコアランキング']],
  points: [['⚔️', '編成', '育てたマスモンは1体も連れていけません。全員が素のベースモンです。これまで積み上げたステータス・強化ポイント・固有技レベル・限界突破は、このモードでは一切使えません。'], ['📈', 'WAVEのあいだの強化', 'チャレンジモードと同じで、WAVEをクリアするたびに強化フェーズがあります。素の状態から始まるぶん、どこを伸ばすかの判断がそのまま結果に出ます。'], ['👹', '難しさ', '育成済みの個体を使わない特殊な制約があります。同じ難易度でも、育てた個体を使えるチャレンジモードとは違う手ごたえです。敵の強さは難易度どおりなので、上の難易度へ行くほど制約の重みが増します。'], ['💎', 'もらえる経験値とダイヤ', '絆経験値が3倍、ブリーダー経験値が1.5倍になります（難易度の倍率にさらにかかります）。ダイヤとスコアの倍率は難易度の設定どおりで、上乗せはありません。'], ['🏆', 'スコアと記録', 'スコアはチャレンジモードとは別の「プロランキング」に反映されます。同じ条件で挑んだ人どうしで競う場所です。自己ベスト・最高到達WAVE・クリア回数もプロ専用の場所に残り、チャレンジモードの記録は書き換わりません。'], ['🤝', '供モンの加入', '始める前に供モンの候補を5体選びます。実際に加入候補として出るのは、その5体からランダムに選ばれた3体です。誰が来てもいいように候補を組むところまでが編成です。'], ['⭐', 'マスモン登録', '勇者モンにしたベースモンは、プレイが終わったあとマスモンとして登録できます。厳しい条件で戦ったぶん、絆経験値は3倍ぶん貯まっています。'], ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'], ['🎯', 'こんな人におすすめ', '育成の力を借りずに腕だけで勝ちたい人、チャレンジモードが物足りなくなった人向けです。']]
}];
const BATTLE_SYSTEM_CLASSIC = 'systemClassic';
const BATTLE_SYSTEM_TACTICS = 'systemTactics';
const BATTLE_SYSTEM_QUICK = 'systemQuick';
const BATTLE_SELECT_ASSIST_KEY = 'mh_battle_select_assist_v1';
const TACTICS_DIFFICULTY_BIG_CSS = `
[data-tactics-big] .mhbt-name{font-size:30px!important}
[data-tactics-big] .mhbt-name.text-\\[19px\\]{font-size:22px!important}
[data-tactics-big] .mhbt-cells b{font-size:20px}
[data-tactics-big] .mhbt-score:has([data-tactics-untried]){margin-top:6px}
[data-tactics-big] .mhbt-score:has([data-tactics-untried]) small{display:none}
@media (orientation:portrait){
  [data-tactics-big] .mhbt-tile{padding-top:22px!important;padding-bottom:22px!important;gap:8px}
  [data-tactics-big] .mhbt-name{font-size:36px!important}
  [data-tactics-big] .mhbt-name.text-\\[19px\\]{font-size:24px!important}
  [data-tactics-big] .mhbt-cells b{font-size:24px}
  [data-tactics-big] .mhbt-cells>div{padding:6px 0}
  [data-tactics-big] .mhbt-reward{min-height:84px!important}
  [data-tactics-big] .mhbt-reward b{font-size:11px!important}
  [data-tactics-big] .mhbt-pb{min-height:46px;font-size:13px}
  [data-tactics-big] .mhbt-go{min-height:64px;font-size:18px}
  [data-tactics-big] .mhbs-hint{margin-top:6px!important}
  [data-tactics-big] [data-difficulty-assistant]{margin-top:auto!important;margin-bottom:0!important}
}
`;
const BATTLE_DIFFICULTY_DARK_LOOKS = new Set(['Expert', 'Master', 'GrandMaster', 'Hell', 'EXTREME', 'NIGHTMARE', 'CHAOS', 'ULTIMATE', 'INFINITY', 'GOD', 'RAGNAROK', 'HELHEIM', 'ETERNAL', 'INFERNO', 'EREBUS', 'ACHERON', 'COCYTUS']);
const BATTLE_SYSTEMS = Object.freeze([Object.freeze({
  id: BATTLE_SYSTEM_CLASSIC,
  label: 'クラシックバトル',
  short: 'クラシック',
  emoji: '⚔️',
  color: '#818cf8',
  tagline: 'モンヒロバトルの基本。育てたモンスターで10WAVEに挑む',
  highlights: Object.freeze([Object.freeze(['🛡️', 'ステータスは全員ぶんの合計']), Object.freeze(['🃏', 'カードと間合いを選んで戦う']), Object.freeze(['📈', 'WAVEのたびに強化を選んで積み上げる'])]),
  note: 'チャレンジ／種族チャレンジ／プロ。難易度は通常と極限から選べます',
  points: Object.freeze([Object.freeze(['🛡️', 'ステータスの持ち方', 'ライフ・ちから・丈夫さ・ガッツは、パーティ全員ぶんを合わせた1組です。供モンが加わるとそのモンスターのぶんが足されて、パーティがまとめて強くなります。ライフも1本なので、誰が狙われても同じライフが減り、0になったら負けです。']), Object.freeze(['🃏', 'カードと間合い', '手札のカードをガッツで払って使います。攻撃・ガード・回復・間合いの移動などがあり、モンスターには間合いごとの得意・不得意（間合い適性）があります。']), Object.freeze(['🔮', '敵の予告', '敵が次のターンに何をするかは、そのターンのうちに予告されます。「解析」を押すと、それぞれの行動が選ばれる確率と威力まで確かめられます。受けるか、攻めるか、間合いを変えるかをここで決めます。']), Object.freeze(['✨', '勇者特性', '勇者モンにしたモンスターの特性だけが、パーティ全体へ効きます。供モンが同じ特性を持っていても効かないので、誰を勇者モンにするかが編成の要になります。']), Object.freeze(['📈', 'WAVEのあいだの強化', 'WAVEをクリアするたびに強化フェーズがあります。ちから・丈夫さ・ライフ・ガッツのどれを伸ばすかを自分で選び、ブリーダーの教えもここで選びます。編成のかみ合わせを考えながら組み立てられます。']), Object.freeze(['👹', '難しさ', '通常の9段階に加えて、その上に極限の段があります。難易度選びの「極限」タブから挑め、段ごとに特殊ルールが付きます。']), Object.freeze(['🎮', '中にあるモード', 'チャレンジモード（基本）、種族チャレンジ（1つの種族だけで挑む）、プロモード（ベースモンだけで挑む）の3つです。']), Object.freeze(['🏆', 'スコアと記録', 'スコアは難易度ごとの全国ランキングに反映されます。自己ベスト・最高到達WAVE・クリア回数はモードごとに別々に残ります。']), Object.freeze(['🎯', 'こんな人におすすめ', 'じっくり考えて攻略したい人、ランキング上位や自己ベスト更新を狙いたい人向けです。'])]),
  modes: Object.freeze([BATTLE_MODE_CHALLENGE, BATTLE_MODE_SPECIES_CHALLENGE, BATTLE_MODE_PRO])
}), Object.freeze({
  id: BATTLE_SYSTEM_TACTICS,
  label: 'タクティクスバトル',
  short: 'タクティクス',
  emoji: '🎯',
  color: '#fb923c',
  tagline: '基本のルールに、誰を守るかの読み合いを足したバトル',
  highlights: Object.freeze([Object.freeze(['❤️', 'ステータスは1体ずつ別々']), Object.freeze(['🎯', '敵の予告に「誰を狙うか」まで出る']), Object.freeze(['✨', '連れてきた全員の勇者特性が効く'])]),
  note: 'タクティクスチャレンジ／種族チャレンジ／プロ。難易度は通常と極限から選べます',
  points: Object.freeze([Object.freeze(['❤️', 'ステータスの持ち方', '基本のバトルは全員ぶんを合わせた1組ですが、こちらはライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます。供モンが加わっても合算されず、自分の値のまま並びます。攻撃はそのモンスターのちから、受けるダメージはそのモンスターの丈夫さで決まり、狙われたモンスターだけが減ります。倒れたモンスターはその場では戦えなくなり、全員が倒れたときだけ負けです。']), Object.freeze(['🎯', '敵の狙い', '敵の予告に「誰を狙うか」まで出ます。基本のバトルはライフが1本なので狙いという考え方がありませんが、こちらは1体ずつ持つので、誰が受けるかで結果が変わります。']), Object.freeze(['🌀', '敵の技が増える', '間合い攻撃・連撃・貫通撃・攻撃力アップなど、基本のバトルには無い技を使い分けます。ガードが効かない技もあるので、予告を見てから受け方を決めます。']), Object.freeze(['✨', '勇者特性は持っているモンスターのもの', '基本のバトルは勇者モンの特性だけが効きますが、こちらは連れてきた供モンの勇者特性も、それぞれのモンスターに効きます（効き目は勇者モンと同じ）。ライガーの「俊足」ならライガーが狙われたときに避け、ゴーレムの「怪力」ならゴーレムが攻撃したときに乗ります。供モンを選ぶ意味が「ステータスの足し算」から「どの特性を連れていくか」に変わります。']), Object.freeze(['🃏', 'カードを使うモンスターを選ぶ', 'カードは「誰が使うか」を選んでから出します。ガッツもそのモンスターのぶんから払うので、1体に任せきりにはできません。']), Object.freeze(['🤝', '供モンの加入', '供モンが加わると、そのぶん敵も強くなります。強く育てたモンスターを連れていくほど手ごわくなるので、少ない人数のまま進むという選び方もできます。']), Object.freeze(['🎮', '中にあるモード', 'タクティクスチャレンジ（基本）、種族チャレンジ、プロの3つです。難易度は通常と極限から選べます。']), Object.freeze(['🏆', 'スコアと記録', 'クラシックバトルとは別の全国ランキングに載ります。クラシックバトルの記録は書き換わりません。']), Object.freeze(['💪', '育成はここでも効く', '編成・カード・間合い・強化フェーズは基本のバトルと同じで、育てた強さはそのまま効きます。そのうえに「誰が受けるか」の判断が足される、という関係です。']), Object.freeze(['🎯', 'こんな人におすすめ', '基本のバトルに慣れて、もう一段の読み合いがほしい人向けです。同じ編成でも、受け方の判断で結果が変わります。'])]),
  modes: Object.freeze([BATTLE_MODE_TACTICS, BATTLE_MODE_TACTICS_SPECIES, BATTLE_MODE_TACTICS_PRO])
}), Object.freeze({
  id: BATTLE_SYSTEM_QUICK,
  label: 'クイックモード',
  short: 'クイック',
  emoji: '⚡',
  color: '#fbbf24',
  tagline: '短い時間でモンスターを育てる、周回向けのバトル',
  highlights: Object.freeze([Object.freeze(['💎', '経験値・ダイヤが1.5倍もらえる']), Object.freeze(['⚡', '強化を選ばないから1周が速い']), Object.freeze(['🔁', 'AUTO∞で放置したまま何周でも'])]),
  note: '中のモードは1つだけなので、選ぶとそのまま難易度選びへ進みます',
  points: Object.freeze([Object.freeze(['💎', 'もらえるもの', 'ブリーダー経験値・絆経験値・ダイヤが、難易度の倍率にさらに1.5倍かかります。同じ時間で1番多く育つのがこのモードです。']), Object.freeze(['📈', '強化のかわり', '強化を選ぶ画面は出ません。かわりにWAVEをクリアするたび、味方全員のライフ・ちから・丈夫さ・ガッツがそのときの値から10%上がり、ライフとガッツが満タンまで回復します。']), Object.freeze(['🔁', '放置で周回する', 'AUTO∞を使うと、10WAVEをクリアしたあとそのまま次の周へ入ります。置いておくだけで育つので、育成の周回と相性がいい遊び方です。']), Object.freeze(['⏩', 'スキップチケット', 'このモードでだけ使えます。チケットのある難易度は、戦わずに一気にクリアぶんの報酬を受け取れます。']), Object.freeze(['🎁', '報酬の方針を選べる', '難易度選びで「育成／プシュケー優先／ダイヤ優先」を選べます。いま欲しいものに合わせて、もらえるものの内訳を変えられます。']), Object.freeze(['🏆', 'スコアと記録', 'スコアは競いません。ランキングには載らず、ほかのモードの自己ベストも書き換わりません。記録はクイック専用の場所に、最高到達WAVEとクリア回数として残ります。']), Object.freeze(['🎯', 'こんな人におすすめ', '新しいモンスターを早く育てたい人、絆レベルや強化ポイントをまとめて稼ぎたい人向けです。'])]),
  modes: Object.freeze([BATTLE_MODE_QUICK]),
  direct: true
})]);
const battleSystemOf = modeId => BATTLE_SYSTEMS.find(s => s.modes.includes(modeId)) || BATTLE_SYSTEMS[0];
const battleModePlayable = (id, {
  debugBattle = false
} = {}) => {
  if (debugBattle) return true;
  if (id === BATTLE_MODE_SPECIES_CHALLENGE) return SPECIES_CHALLENGE_PUBLIC_RELEASE;
  if (id === BATTLE_MODE_TACTICS_PRO) return TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE;
  if (isRaidJackMode(id)) return typeof RAID_JACK_PUBLIC_RELEASE !== 'undefined' && RAID_JACK_PUBLIC_RELEASE === true;
  if (isTacticsMode(id)) return TACTICS_MODE_PUBLIC_RELEASE;
  return true;
};
const battleModeComingSoon = (id, {
  debugBattle = false
} = {}) => !debugBattle && TACTICS_BETA_PRO_RELEASE && !TACTICS_MODE_PUBLIC_RELEASE && isTacticsMode(id) && !isRaidJackMode(id) && !battleModePlayable(id, {
  debugBattle
});
const battleSystemModes = (systemId, {
  debugBattle = false
} = {}) => {
  const system = BATTLE_SYSTEMS.find(s => s.id === systemId) || BATTLE_SYSTEMS[0];
  return system.modes.filter(id => battleModePlayable(id, {
    debugBattle
  }) || battleModeComingSoon(id, {
    debugBattle
  }));
};
const battleSystemComingSoon = (systemId, {
  debugBattle = false
} = {}) => systemId === BATTLE_SYSTEM_TACTICS && !TACTICS_MODE_PUBLIC_RELEASE && !TACTICS_BETA_PRO_RELEASE && !debugBattle;
const battleSystemBeta = (systemId, {
  debugBattle = false
} = {}) => !debugBattle && systemId === BATTLE_SYSTEM_TACTICS && TACTICS_BETA_PRO_RELEASE && !TACTICS_MODE_PUBLIC_RELEASE;
const TACTICS_EX_SKILLS_RELEASE = true;
const tacticsExSkillsEnabled = (mode, {
  debugBattle = false,
  tutorial = false
} = {}) => isTacticsMode(mode) && !tutorial && (TACTICS_EX_SKILLS_RELEASE || debugBattle === true);
const visibleBattleSystems = ({
  debugBattle = false
} = {}) => BATTLE_SYSTEMS.filter(s => battleSystemModes(s.id, {
  debugBattle
}).length > 0 || battleSystemComingSoon(s.id, {
  debugBattle
}));
const battleInfoById = id => BATTLE_SYSTEMS.find(s => s.id === id) || battleModeInfo(id);
const battleModeInfo = mode => {
  if (typeof EXTREME_MODE !== 'undefined' && EXTREME_MODE && mode === EXTREME_MODE.id) return EXTREME_MODE;
  if (mode === BATTLE_MODE_SPECIES_CHALLENGE) return SPECIES_CHALLENGE_MODE;
  if (mode === BATTLE_MODE_TACTICS) return TACTICS_MODE;
  if (mode === BATTLE_MODE_TACTICS_SPECIES) return TACTICS_SPECIES_MODE;
  if (mode === BATTLE_MODE_TACTICS_PRO) return TACTICS_PRO_MODE;
  if (mode === BATTLE_MODE_RAID_JACK_A) return {
    id: mode,
    short: 'レイドバトル',
    label: 'レイドバトル',
    color: '#fb923c'
  };
  if (mode === BATTLE_MODE_RAID_JACK_B) return {
    id: mode,
    short: 'グランドスラム',
    label: 'グランドスラム',
    color: '#fbbf24'
  };
  return BATTLE_MODES.find(m => m.id === normalizeBattleMode(mode)) || BATTLE_MODES[0];
};
const PUBLIC_BATTLE_MODES = BATTLE_MODES;
const modeHasRanking = mode => !isQuickMode(mode) && (mode !== BATTLE_MODE_SPECIES_CHALLENGE || SPECIES_CHALLENGE_PUBLIC_RELEASE) && !isRaidJackMode(mode) && (!isTacticsMode(mode) || battleModePlayable(mode));
const modeBondAction = mode => isQuickMode(mode) ? 'quick' : isProMode(mode) ? 'pro' : 'challenge';
const battleModeAssistantScene = mode => mode === EXTREME_MODE.id ? 'extremeChallenge' : isQuickMode(mode) ? 'battleQuick' : isProMode(mode) ? 'battlePro' : 'battleChallenge';
const isClassicSpeciesChallengeMode = mode => mode === BATTLE_MODE_SPECIES_CHALLENGE;
const joinRosterEntry = mon => mon?.masuId != null ? `masu:${mon.masuId}` : mon?.id || null;
const pickJoinCandidates = (pool, activeIds, heroId, offerSize) => {
  const used = new Set([...(Array.isArray(activeIds) ? activeIds : []), heroId].filter(Boolean));
  const list = (Array.isArray(pool) ? pool : []).filter(m => m && m.id && m.id !== heroId && !used.has(joinRosterEntry(m)));
  const shuffled = [...list].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.max(0, Number(offerSize) || 0));
};
const chooseAutoAllyJoin = ({
  pool,
  activeMons,
  heroId,
  setting,
  slots
}, rng = Math.random) => {
  const activeEntries = (Array.isArray(activeMons) ? activeMons : []).map(joinRosterEntry).filter(Boolean);
  const legal = pickJoinCandidates(pool, activeEntries, heroId, Array.isArray(pool) ? pool.length : 0);
  const desired = setting?.rosterEntry;
  const mon = (desired ? legal.find(candidate => joinRosterEntry(candidate) === desired) : null) || legal[Math.floor(rng() * legal.length)];
  const emptySlots = (Array.isArray(slots) ? slots : []).map((value, index) => value == null ? index : null).filter(index => index != null);
  if (!mon || emptySlots.length === 0) return null;
  const preferred = Number.isInteger(setting?.slot) && emptySlots.includes(setting.slot) ? setting.slot : null;
  const slotIdx = preferred ?? emptySlots[Math.floor(rng() * emptySlots.length)];
  return {
    mon,
    slotIdx
  };
};
