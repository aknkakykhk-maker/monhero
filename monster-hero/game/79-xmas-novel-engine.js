const XMAS_NOVEL_STORAGE_KEY = 'mh_xmas_novel_v1';
const XMAS_NOVEL_READ_MAX = 15000;
const XMAS_NOVEL_GAME = Object.freeze({
  series: 'モンヒロ事件簿',
  title: '呪いのセーブデータ',
  sub: '十三番目の鐘'
});
const XMAS_NOVEL_OPEN_AT = '2026-11-28T10:00:00+09:00';
const XMAS_NOVEL_CLOSE_AT = '2026-12-31T04:00:00+09:00';
const xmasNovelPlayableAt = nowMs => {
  const a = Date.parse(XMAS_NOVEL_OPEN_AT);
  const b = Date.parse(XMAS_NOVEL_CLOSE_AT);
  return Number.isFinite(nowMs) && nowMs >= a && nowMs < b;
};
const XMAS_NOVEL_CAST = Object.freeze([{
  id: 'atsu',
  name: 'あつ',
  kind: 'assistant'
}, {
  id: 'myua',
  name: 'みゅあ',
  kind: 'assistant'
}, {
  id: 'sorashido',
  name: 'ソラシド',
  kind: 'assistant'
}, {
  id: 'kiki',
  name: 'きき',
  kind: 'assistant'
}, {
  id: 'momosuke',
  name: 'ももすけ',
  kind: 'assistant'
}, {
  id: 'dra',
  name: 'ドラ',
  kind: 'assistant'
}, {
  id: 'kyuko',
  name: 'きゅうこ',
  kind: 'assistant'
}, {
  id: 'erubin',
  name: 'えるびん',
  kind: 'assistant'
}, {
  id: 'ichika',
  name: 'イチーカ',
  kind: 'monster',
  art: 'images/monsters/snegurochka.png',
  face: 'images/monster-icons/face/snegurochka.png'
}, {
  id: 'mochimaru',
  name: 'もちまる',
  kind: 'monster',
  art: 'images/monsters/mocchi.png',
  face: 'images/monster-icons/face/mocchi.png'
}, {
  id: 'kuroba',
  name: '黒羽',
  full: '黒羽 宗一郎',
  kind: 'guest',
  art: 'images/story-guests/kuroba_full.png',
  face: 'images/story-guests/kuroba_face.png',
  tone: '#3b3f4a'
}, {
  id: 'shirase',
  name: '白瀬',
  full: '白瀬 雪絵',
  kind: 'guest',
  art: 'images/story-guests/shirase_full.png',
  face: 'images/story-guests/shirase_face.png',
  tone: '#5a6a86'
}]);
const XMAS_NOVEL_SPEAKERS_EXTRA = Object.freeze([{
  id: 'watson',
  name: 'ワトソンくん',
  kind: 'laptop',
  faceArt: Object.freeze({
    normal: 'images/story-guests/watson_normal.png',
    recording: 'images/story-guests/watson_recording.png',
    alert: 'images/story-guests/watson_alert.png',
    thinking: 'images/story-guests/watson_thinking.png',
    idea: 'images/story-guests/watson_idea.png',
    glitch: 'images/story-guests/watson_glitch.png'
  })
}, {
  id: 'haitani',
  name: '灰谷',
  kind: 'shadow',
  tone: '#4a4038'
}, {
  id: 'issa',
  name: '白衣の影',
  kind: 'monster',
  art: 'images/success/issa-hakase.png',
  sil: true
}, {
  id: 'kanon',
  name: 'カノン',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/kanon_full.png',
  face: 'images/story-guests/kanon_face.png',
  tone: '#7a4a52'
}, {
  id: 'kyuko_child',
  name: '幼いきゅうこ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/kyuko_child_full.png',
  face: 'images/story-guests/kyuko_child_face.png',
  tone: '#7a4a52'
}, {
  id: 'grandfather',
  name: '祖父',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/grandfather_full.png',
  face: 'images/story-guests/grandfather_face.png',
  tone: '#5a6a86'
}, {
  id: 'momosuke_child',
  name: '幼いももすけ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/momosuke_child_full.png',
  face: 'images/story-guests/momosuke_child_face.png',
  tone: '#7a3a3a'
}, {
  id: 'ichika_child',
  name: '幼いイチーカ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/ichika_child_full.png',
  face: 'images/story-guests/ichika_child_face.png',
  tone: '#3f8f8a'
}, {
  id: 'ichika_child_cry',
  name: '幼いイチーカ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/ichika_child_face_crying.png',
  face: 'images/story-guests/ichika_child_face_crying.png',
  tone: '#3f8f8a'
}, {
  id: 'momosuke_mother',
  name: 'ももすけの母',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/momosuke_mother_full.png',
  face: 'images/story-guests/momosuke_mother_face.png',
  tone: '#6a5038'
}]);
const XMAS_NOVEL_PAST_FIGURES = Object.freeze({
  カノン: 'kanon',
  幼いきゅうこ: 'kyuko_child',
  祖父: 'grandfather',
  幼いももすけ: 'momosuke_child',
  ももすけの母: 'momosuke_mother',
  幼いイチーカ: 'ichika_child'
});
const XMAS_NOVEL_PAST_FACE_ALT = Object.freeze({
  ichika_child: {
    crying: 'ichika_child_cry'
  }
});
const xmasNovelCastOf = id => XMAS_NOVEL_CAST.find(c => c.id === id) || XMAS_NOVEL_SPEAKERS_EXTRA.find(c => c.id === id) || null;
const XMAS_NOVEL_BOOKMARK_ACCUSE = ['END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-M6', 'END-M7', 'END-M8', 'END-M9', 'END-K1'];
const XMAS_NOVEL_BOOKMARKS = Object.freeze([{
  id: 'red',
  name: '紅の栞',
  color: '紅い',
  tone: '#9b1c28',
  need: {
    all: ['END-G'],
    some: {
      of: XMAS_NOVEL_BOOKMARK_ACCUSE,
      n: 5
    }
  }
}, {
  id: 'ash',
  name: '灰の栞',
  color: '灰色の',
  tone: '#8a8580',
  need: {
    all: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8']
  }
}, {
  id: 'green',
  name: '緑の栞',
  color: '緑の',
  tone: '#3f7a52',
  need: {
    all: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4']
  }
}, {
  id: 'silver',
  name: '銀の栞',
  color: '銀色の',
  tone: '#c8ccd4',
  need: {
    all: ['END-G', 'END-G2', 'END-L1', 'END-L2']
  }
}, {
  id: 'white',
  name: '白紙の栞',
  color: '白い',
  tone: '#eeeae0',
  need: {
    marks: ['red', 'ash', 'green', 'silver']
  }
}, {
  id: 'pink',
  name: 'ピンクの栞',
  color: 'ピンクの',
  tone: '#e48fb0',
  need: {
    all: ['END-G', 'END-R1', 'END-R2', 'END-R3']
  }
}, {
  id: 'snow',
  name: '雪の栞',
  color: '雪色の',
  tone: '#b9cfe0',
  need: {
    all: ['END-G']
  },
  got: '疑心暗鬼の夜に、新しい選択肢が開いた'
}]);
const xmasNovelBookmarkMet = (b, list, owned) => {
  const n = b.need || {};
  if (Array.isArray(n.all) && !n.all.every(e => list.includes(e))) return false;
  if (n.some && n.some.of.filter(e => list.includes(e)).length < n.some.n) return false;
  if (Array.isArray(n.marks) && !n.marks.every(m => owned.includes(m))) return false;
  return true;
};
const xmasNovelBookmarks = endings => {
  const list = Array.isArray(endings) ? endings : [];
  const owned = [];
  XMAS_NOVEL_BOOKMARKS.forEach(b => {
    if (xmasNovelBookmarkMet(b, list, owned)) owned.push(b.id);
  });
  return owned;
};
const xmasNovelBookmarkOf = id => XMAS_NOVEL_BOOKMARKS.find(b => b.id === id) || null;
const xmasNovelValueOf = (k, ctx) => {
  if (k === 'score') return Number(ctx.score) || 0;
  if (k === 'clues') return Array.isArray(ctx.clues) ? ctx.clues.length : 0;
  if (/^end_[A-Z]+\d*$/.test(k)) return Array.isArray(ctx.endings) && ctx.endings.includes(`END-${k.slice(4)}`) ? 1 : 0;
  if (/^bm_[a-z]+$/.test(k)) return xmasNovelBookmarks(ctx.endings).includes(k.slice(3)) ? 1 : 0;
  if (/^rd_[A-Za-z0-9_]+$/.test(k)) {
    const sc = `${k.slice(3).replace(/_/g, '-')}:`;
    return Array.isArray(ctx.read) && ctx.read.some(m => typeof m === 'string' && m.startsWith(sc)) ? 1 : 0;
  }
  if (/^acc_[a-z]+$/.test(k)) return ctx.acc === k.slice(4) ? 1 : 0;
  if (/^cl_./.test(k)) return Array.isArray(ctx.clues) && ctx.clues.some(c => c && c.n === k.slice(3)) ? 1 : 0;
  const v = ctx.flags ? ctx.flags[k] : undefined;
  return Number.isFinite(v) ? v : 0;
};
const xmasNovelTest = (atom, ctx) => {
  if (!atom || typeof atom.k !== 'string') return true;
  const a = xmasNovelValueOf(atom.k, ctx);
  const b = Number(atom.v) || 0;
  switch (atom.op) {
    case '>=':
      return a >= b;
    case '<=':
      return a <= b;
    case '>':
      return a > b;
    case '<':
      return a < b;
    case '!=':
      return a !== b;
    default:
      return a === b;
  }
};
const xmasNovelCondOk = (cond, ctx) => {
  if (!cond || !Array.isArray(cond.any) || !cond.any.length) return true;
  return cond.any.some(g => !g || !Array.isArray(g.all) || g.all.every(atom => xmasNovelTest(atom, ctx)));
};
const xmasNovelScenes = script => script && Array.isArray(script.scenes) ? script.scenes : [];
const xmasNovelSceneById = (script, id) => xmasNovelScenes(script).find(s => s.id === id) || null;
const xmasNovelIsEnding = scene => !!(scene && scene.ending);
const xmasNovelSceneBase = id => String(id || '').replace(/^(C\d+-(?:\d+|[A-Z]+\d*))[a-z]$/, '$1');
const xmasNovelScoreGroups = script => {
  const groups = [];
  xmasNovelScenes(script).forEach(s => (s.rows || []).forEach(r => {
    if (r && r.t === 'q' && r.score) {
      const g = r.group || r.id;
      let hit = groups.find(x => x.id === g);
      if (!hit) {
        hit = {
          id: g,
          qs: []
        };
        groups.push(hit);
      }
      hit.qs.push(r.id);
    }
  }));
  return groups;
};
const xmasNovelScoreOf = (script, ans) => {
  const a = ans && typeof ans === 'object' ? ans : {};
  return xmasNovelScoreGroups(script).filter(g => g.qs.every(q => a[q] && a[q].f === true)).length;
};
const xmasNovelCtx = (script, cur, endings, read) => ({
  read: Array.isArray(read) ? read : [],
  flags: cur && cur.flags || {},
  clues: cur && cur.clues || [],
  score: xmasNovelScoreOf(script, cur && cur.ans),
  endings: Array.isArray(endings) ? endings : [],
  get acc() {
    return xmasNovelAccusedOf(script, cur);
  }
});
const xmasNovelResolveScene = (script, id, ctx) => {
  const scenes = xmasNovelScenes(script);
  const first = scenes.find(s => s.id === id);
  if (first && first.jumpOnly) {
    const det = scenes.find(s => s.id !== id && xmasNovelSceneBase(s.id) === xmasNovelSceneBase(id) && xmasNovelCondUses(s.cond, 'f_DET') && xmasNovelCondOk(s.cond, ctx));
    if (det) return det;
  }
  if (first && (first.jumpOnly || xmasNovelCondOk(first.cond, ctx))) return first;
  const base = xmasNovelSceneBase(id);
  if (first && !scenes.some(s => s.id !== id && xmasNovelSceneBase(s.id) === base)) return first;
  const sib = scenes.find(s => xmasNovelSceneBase(s.id) === base && s.id !== id && xmasNovelCondOk(s.cond, ctx));
  if (sib) return sib;
  if (first && xmasNovelDetFallback(first, ctx)) return first;
  return null;
};
const XMAS_NOVEL_DETECTIVES = Object.freeze([{
  v: 1,
  w: 'myua',
  name: 'みゅあ',
  letter: 'm'
}, {
  v: 2,
  w: 'kiki',
  name: 'きき',
  letter: 'k'
}, {
  v: 3,
  w: 'erubin',
  name: 'えるびん',
  letter: 'e'
}]);
const xmasNovelDetectiveOf = cur => {
  const v = cur && cur.flags && Number.isFinite(cur.flags.f_DET) ? cur.flags.f_DET : 0;
  return XMAS_NOVEL_DETECTIVES.find(d => d.v === v) || null;
};
const xmasNovelCondUses = (cond, k) => !!(cond && Array.isArray(cond.any) && cond.any.some(g => g && Array.isArray(g.all) && g.all.some(a => a && a.k === k)));
const xmasNovelDetFallback = (scene, ctx) => {
  if (!scene || !xmasNovelCondUses(scene.cond, 'f_DET') || !ctx || !ctx.flags || !ctx.flags.f_DET) return false;
  return xmasNovelCondOk(scene.cond, {
    ...ctx,
    flags: {
      ...ctx.flags,
      f_DET: 0
    }
  });
};
const xmasNovelNextScene = (script, scene, ctx) => {
  const scenes = xmasNovelScenes(script);
  if (!scene) return null;
  if (xmasNovelIsEnding(scene)) return null;
  const toEnding = () => scenes.find(s => xmasNovelIsEnding(s) && s.cond && xmasNovelCondOk(s.cond, ctx)) || scenes.find(s => xmasNovelIsEnding(s) && !s.cond) || null;
  if (scene.next === 'END') return toEnding();
  if (scene.next) {
    const byScene = xmasNovelResolveScene(script, scene.next, ctx);
    if (byScene) return byScene;
  }
  if (scene.past) return null;
  const i = scenes.findIndex(s => s.id === scene.id);
  const base = xmasNovelSceneBase(scene.id);
  for (let j = i + 1; j < scenes.length; j += 1) {
    const s = scenes[j];
    if (xmasNovelIsEnding(s)) break;
    if (s.jumpOnly) continue;
    if (xmasNovelSceneBase(s.id) === base && s.id !== scene.id) continue;
    if (xmasNovelCondOk(s.cond, ctx)) return s;
    if (xmasNovelCondUses(s.cond, 'f_DET')) {
      const v = xmasNovelResolveScene(script, s.id, ctx);
      if (v) return v;
    }
  }
  return toEnding();
};
const xmasNovelFindRow = (script, rowId) => {
  for (const s of xmasNovelScenes(script)) {
    const idx = (s.rows || []).findIndex(r => r && r.id === rowId);
    if (idx >= 0) return {
      scene: s,
      idx
    };
  }
  return null;
};
const xmasNovelFreshCur = script => {
  const ctx = {
    flags: {},
    clues: [],
    score: 0
  };
  const first = xmasNovelScenes(script).find(s => !xmasNovelIsEnding(s) && xmasNovelCondOk(s.cond, ctx));
  return {
    scene: first ? first.id : null,
    idx: 0,
    flags: {},
    clues: [],
    ans: {},
    panel: {}
  };
};
const xmasNovelJump = (script, cur, to, seen) => {
  const ctx = xmasNovelCtx(script, cur, seen && seen.endings, seen && seen.read);
  if (to === 'END') {
    const s = xmasNovelNextScene(script, {
      id: '__',
      next: 'END'
    }, ctx);
    return s ? {
      ...cur,
      scene: s.id,
      idx: 0
    } : cur;
  }
  const s = xmasNovelResolveScene(script, to, ctx);
  if (s) return {
    ...cur,
    scene: s.id,
    idx: 0
  };
  const row = xmasNovelFindRow(script, to);
  if (row) return {
    ...cur,
    scene: row.scene.id,
    idx: row.idx
  };
  return cur;
};
const XMAS_NOVEL_POV_IDS = Object.freeze(['', 'kyuko']);
const xmasNovelLeadOf = flags => flags && flags.f_A1 === 2 ? 'sorashido' : 'atsu';
const xmasNovelPovOf = flags => {
  const v = flags && Number.isFinite(flags.f_pov) ? flags.f_pov : 0;
  return XMAS_NOVEL_POV_IDS[v] || '';
};
const xmasNovelPovWho = flags => xmasNovelPovOf(flags) || xmasNovelLeadOf(flags);
const xmasNovelApplyRow = (curIn, row) => {
  if (!row) return curIn;
  let cur = curIn;
  if (typeof row.pov === 'string' && (row.t === 'line' || row.t === 'band')) {
    const i = XMAS_NOVEL_POV_IDS.indexOf(row.pov);
    if (i >= 0) cur = {
      ...cur,
      flags: {
        ...(cur.flags || {}),
        f_pov: i
      }
    };
  }
  if (row.t === 'clue' && row.clue) {
    const list = Array.isArray(cur.clues) ? cur.clues : [];
    const at = list.findIndex(c => c.n === row.clue);
    if (at < 0) return {
      ...cur,
      clues: [...list, {
        n: row.clue,
        d: row.x || ''
      }]
    };
    if (!row.add) return cur;
    const d = list[at].d && row.x && !list[at].d.includes(row.x) ? `${list[at].d}\n${row.x}` : list[at].d || row.x || '';
    return {
      ...cur,
      clues: list.map((c, i) => i === at ? {
        ...c,
        d
      } : c)
    };
  }
  if (row.t === 'flag' && Array.isArray(row.set)) return {
    ...cur,
    flags: xmasNovelSetFlags(cur.flags, row.set)
  };
  if (row.t === 'panel') return {
    ...cur,
    panel: xmasNovelPanelApply(cur.panel, row)
  };
  return cur;
};
const XMAS_NOVEL_PANEL_STATES = Object.freeze(['missing', 'hurt', 'dead', 'santa']);
const xmasNovelPanelApply = (panel, row) => {
  const next = {
    ...(panel || {})
  };
  (row.ops || []).forEach(o => {
    if (!o || !xmasNovelCastOf(o.id)) return;
    if (o.st === 'normal') delete next[o.id];else if (XMAS_NOVEL_PANEL_STATES.includes(o.st)) next[o.id] = o.st;
  });
  const alive = () => XMAS_NOVEL_CAST.filter(c => next[c.id] !== 'dead' && next[c.id] !== 'santa');
  if (row.stamp === 'all') alive().forEach(c => {
    next[c.id] = 'santa';
  });else if (row.stamp === 1) {
    const c = alive()[0];
    if (c) next[c.id] = 'santa';
  }
  return next;
};
const xmasNovelPanelChanged = (before, after) => XMAS_NOVEL_CAST.map(c => c.id).filter(id => (before || {})[id] !== (after || {})[id]);
const xmasNovelCastCache = new WeakMap();
const xmasNovelCastKeys = script => {
  const vals = {};
  xmasNovelScenes(script).forEach(s => (s.rows || []).forEach(r => {
    if (!r || r.t !== 'panel' || !r.c || !Array.isArray(r.c.any)) return;
    r.c.any.forEach(g => (g && Array.isArray(g.all) ? g.all : []).forEach(a => {
      if (a && /^f_\w+$/.test(a.k) && Number.isFinite(a.v)) (vals[a.k] = vals[a.k] || new Set()).add(a.v);
    }));
  }));
  const keys = Object.keys(vals).sort();
  let combos = [{}];
  keys.forEach(k => {
    combos = combos.flatMap(c => [...vals[k]].sort((x, y) => x - y).map(v => ({
      ...c,
      [k]: v
    })));
  });
  return {
    keys,
    combos
  };
};
const xmasNovelCastVariant = (keys, flags) => keys.map(k => `${k}=${flags && Number.isFinite(flags[k]) ? flags[k] : 0}`).join('&');
const xmasNovelCastStateKey = st => XMAS_NOVEL_CAST.map(c => st && st[c.id] || '').join(',');
const xmasNovelCastOps = (st, row) => {
  const old = [['missing', row.missing], ['hurt', row.hurt], ['dead', row.dead]].flatMap(([k, ids]) => Array.isArray(ids) ? ids.map(id => ({
    id,
    st: k
  })) : []);
  return xmasNovelPanelApply(st, {
    ops: [...(row.ops || []), ...old]
  });
};
const xmasNovelCastTargets = (script, to) => {
  if (!to || to === 'END') return [];
  const scenes = xmasNovelScenes(script);
  if (scenes.some(s => s.id === to)) {
    const b = xmasNovelSceneBase(to);
    return scenes.filter(s => s.id === to || xmasNovelSceneBase(s.id) === b).map(s => ({
      scene: s.id,
      idx: 0
    }));
  }
  const r = xmasNovelFindRow(script, to);
  return r ? [{
    scene: r.scene.id,
    idx: r.idx
  }] : [];
};
const xmasNovelCastNext = (script, scene) => {
  if (!scene || xmasNovelIsEnding(scene) || scene.past) return [];
  if (scene.next && scene.next !== 'END') {
    const t = xmasNovelCastTargets(script, scene.next);
    if (t.length) return t;
  }
  const scenes = xmasNovelScenes(script);
  const i = scenes.findIndex(s => s.id === scene.id);
  const base = xmasNovelSceneBase(scene.id);
  const out = [];
  for (let j = i + 1; j < scenes.length; j += 1) {
    const s = scenes[j];
    if (xmasNovelIsEnding(s)) break;
    if (s.jumpOnly || xmasNovelSceneBase(s.id) === base) continue;
    out.push({
      scene: s.id,
      idx: 0
    });
    if (!s.cond) break;
  }
  return out;
};
const xmasNovelCastTable = script => {
  if (!script || typeof script !== 'object') return {
    keys: [],
    at: {},
    rows: {}
  };
  if (xmasNovelCastCache.has(script)) return xmasNovelCastCache.get(script);
  const scenes = xmasNovelScenes(script);
  const byId = new Map(scenes.map(s => [s.id, s]));
  const {
    keys,
    combos
  } = xmasNovelCastKeys(script);
  const at = {};
  const rows = {};
  const seen = new Set();
  const work = [];
  const push = (scene, idx, st, flags, v) => {
    const k = `${scene}#${idx}#${v}#${xmasNovelCastStateKey(st)}`;
    if (seen.has(k)) return;
    seen.add(k);
    work.push({
      scene,
      idx,
      st,
      flags,
      v
    });
  };
  const first = scenes.find(s => !xmasNovelIsEnding(s) && !s.cond);
  if (first) combos.forEach(f => push(first.id, 0, {}, f, xmasNovelCastVariant(keys, f)));
  for (let guard = 0; work.length && guard < 200000; guard += 1) {
    const {
      scene: sid,
      idx,
      st: st0,
      flags,
      v
    } = work.pop();
    const sc = byId.get(sid);
    if (!sc) continue;
    const slot = idx === 0 ? at[sid] = at[sid] || {} : rows[`${sid}#${idx}`] = rows[`${sid}#${idx}`] || {};
    if (idx === 0) {
      const was = slot[v];
      slot[v] = was === undefined ? st0 : was && xmasNovelCastStateKey(was) === xmasNovelCastStateKey(st0) ? was : null;
    } else (slot[v] = slot[v] || []).push(st0);
    const ending = xmasNovelIsEnding(sc);
    let st = st0;
    let through = true;
    const list = sc.rows || [];
    for (let i = idx; i < list.length; i += 1) {
      const r = list[i];
      if (!r) continue;
      if (r.t === 'panel' && xmasNovelCondOk(r.c, {
        flags
      })) st = xmasNovelCastOps(st, r);
      if (ending) continue;
      const tos = [];
      if (r.to) tos.push(r.to);
      if (r.t === 'q') {
        (r.options || []).forEach(o => {
          if (o && o.to) tos.push(o.to);
        });
        Object.keys(r.replies || {}).forEach(k => (r.replies[k] || []).forEach(x => {
          if (x && x.to) tos.push(x.to);
        }));
        Object.keys(r.route || {}).forEach(k => tos.push(r.route[k]));
      }
      tos.forEach(t => xmasNovelCastTargets(script, t).forEach(p => push(p.scene, p.idx, st, flags, v)));
      if (r.to && r.t !== 'q') {
        through = false;
        break;
      }
    }
    if (through && !ending) xmasNovelCastNext(script, sc).forEach(p => push(p.scene, p.idx, st, flags, v));
  }
  const out = {
    keys,
    at,
    rows
  };
  xmasNovelCastCache.set(script, out);
  return out;
};
const XMAS_NOVEL_STAMP_WHO = Object.freeze({
  'B-6': 'acc',
  'B-8': 'kiki',
  'B-10': 'dra',
  'B-11e': 'ichika',
  'B-11g': null
});
const xmasNovelStampWho = (script, cur, row) => {
  if (!row || !row.stamp || row.stamp === 'all') return null;
  const who = Object.prototype.hasOwnProperty.call(XMAS_NOVEL_STAMP_WHO, row.id) ? XMAS_NOVEL_STAMP_WHO[row.id] : null;
  if (who === 'acc') return xmasNovelAccusedOf(script, cur);
  if (!who) return null;
  if (who === xmasNovelAccusedOf(script, cur)) return null;
  return who;
};
const xmasNovelCastStamp = (script, cur, st, row) => {
  if (!row || !row.stamp) return st;
  const dark = id => st[id] === 'dead' || st[id] === 'santa';
  if (row.stamp === 'all') {
    const next = {
      ...st
    };
    XMAS_NOVEL_CAST.forEach(c => {
      if (!dark(c.id)) next[c.id] = 'santa';
    });
    return next;
  }
  const who = xmasNovelStampWho(script, cur, row);
  return who && xmasNovelCastOf(who) && XMAS_NOVEL_CAST.some(c => c.id === who) && !dark(who) ? {
    ...st,
    [who]: 'santa'
  } : st;
};
const xmasNovelCastAt = (script, cur, opts = {}) => {
  const sc = cur ? xmasNovelSceneById(script, cur.scene) : null;
  if (!sc) return {};
  const t = xmasNovelCastTable(script);
  const flags = cur && cur.flags || {};
  const slot = t.at[sc.id] || {};
  let st = slot[xmasNovelCastVariant(t.keys, flags)];
  if (st === undefined) {
    const vs = Object.values(slot);
    st = vs.length && vs.every(x => x && xmasNovelCastStateKey(x) === xmasNovelCastStateKey(vs[0])) ? vs[0] : {};
  }
  st = {
    ...(st || {})
  };
  const idx = Math.max(0, Number(cur.idx) || 0);
  const list = sc.rows || [];
  const end = Math.min(list.length - 1, opts.before ? idx - 1 : idx);
  const ctx = {
    flags
  };
  for (let i = 0; i <= end; i += 1) {
    const r = list[i];
    if (!r || r.t !== 'panel' || !xmasNovelCondOk(r.c, ctx)) continue;
    st = xmasNovelCastStamp(script, cur, xmasNovelCastOps(st, r), r);
  }
  return st;
};
const xmasNovelSetFlags = (flags, sets) => {
  const next = {
    ...(flags || {})
  };
  (sets || []).forEach(s => {
    if (!s || typeof s.k !== 'string') return;
    const v = Number(s.v) || 0;
    const was = Number.isFinite(next[s.k]) ? next[s.k] : 0;
    next[s.k] = s.op === '+=' ? was + v : s.op === '-=' ? was - v : v;
  });
  return next;
};
const xmasNovelSeenOf = save => ({
  endings: save && Array.isArray(save.endings) ? save.endings : [],
  read: save && Array.isArray(save.read) ? save.read : []
});
const XMAS_NOVEL_END_TITLE_RE = /エンディング「/;
const xmasNovelEndTitleRow = scene => {
  const r = scene && xmasNovelIsEnding(scene) && Array.isArray(scene.rows) ? scene.rows[0] : null;
  return r && r.t === 'band' && XMAS_NOVEL_END_TITLE_RE.test(String(r.x || '')) ? r : null;
};
const xmasNovelIsEndCloseRow = (scene, row) => {
  if (!row || row.t !== 'band' || !/おしまい/.test(String(row.x || '')) || !xmasNovelEndTitleRow(scene)) return false;
  const rows = scene.rows || [];
  return rows[rows.length - 1] === row;
};
const xmasNovelSettle = (script, cur, seen) => {
  let c = cur;
  for (let guard = 0; guard < 4000; guard += 1) {
    const scene = xmasNovelSceneById(script, c.scene);
    if (!scene) return {
      cur: c,
      row: null,
      scene: null,
      ending: null
    };
    const rows = scene.rows || [];
    const ctx = xmasNovelCtx(script, c, seen && seen.endings, seen && seen.read);
    let i = Math.max(0, Number(c.idx) || 0);
    const endTitle = xmasNovelEndTitleRow(scene);
    while (i < rows.length && (!xmasNovelCondOk(rows[i] && rows[i].c, ctx) || endTitle && rows[i] === endTitle)) i += 1;
    if (i < rows.length) return {
      cur: {
        ...c,
        idx: i
      },
      row: rows[i],
      scene,
      ending: null
    };
    if (xmasNovelIsEnding(scene) || c.end) {
      const endScene = xmasNovelIsEnding(scene) ? scene : xmasNovelSceneById(script, c.end);
      const follow = scene.next && scene.next !== 'END' ? xmasNovelResolveScene(script, scene.next, ctx) : null;
      if (follow && follow.id !== scene.id && !xmasNovelIsEnding(follow)) {
        c = {
          ...c,
          scene: follow.id,
          idx: 0,
          end: endScene ? endScene.id : c.end
        };
        continue;
      }
      const {
        end,
        ...rest
      } = c;
      return {
        cur: {
          ...rest,
          idx: rows.length
        },
        row: null,
        scene: endScene || scene,
        ending: endScene ? endScene.ending : null
      };
    }
    const next = xmasNovelNextScene(script, scene, ctx);
    if (!next) return {
      cur: {
        ...c,
        idx: rows.length
      },
      row: null,
      scene,
      ending: null
    };
    c = {
      ...c,
      scene: next.id,
      idx: 0
    };
  }
  return {
    cur: c,
    row: null,
    scene: null,
    ending: null
  };
};
const xmasNovelStep = (script, cur, seen) => xmasNovelSettle(script, {
  ...cur,
  idx: (Number(cur.idx) || 0) + 1
}, seen);
const xmasNovelPickReplies = (q, key, ctx) => {
  const list = q.replies && Array.isArray(q.replies[key]) ? q.replies[key] : [];
  if (!list.some(r => r && r.c)) return list;
  const alt = ctx ? list.filter(r => r && r.c && xmasNovelCondOk(r.c, ctx)) : [];
  return alt.length ? alt : list.filter(r => !(r && r.c));
};
const xmasNovelAnswer = (script, cur, q, pick, endings, read) => {
  if (!q || q.t !== 'q') return {
    cur,
    ok: false,
    replies: [],
    then: 'next'
  };
  const rc = xmasNovelCtx(script, cur, endings, read);
  const was = cur.ans && cur.ans[q.id] || null;
  const tries = (was ? was.t : 0) + 1;
  if (q.once) {
    const key = q.kind === 'action' ? `o${pick}` : String(pick);
    const ok = Array.isArray(q.answer) && q.answer.includes(pick);
    const route = q.route || {};
    const to = route[key] || route['*'] || null;
    const next = {
      ...cur,
      ans: {
        ...(cur.ans || {}),
        [q.id]: {
          t: tries,
          f: was ? was.f === true : ok,
          w: (was && was.w ? was.w : 0) + (ok ? 0 : 1),
          done: true,
          pick
        }
      }
    };
    if (q.kind === 'action') next.flags = {
      ...(cur.flags || {}),
      [`f_${q.id}`]: pick + 1
    };
    const replies = ok && xmasNovelPickReplies(q, 'ok', rc).length ? xmasNovelPickReplies(q, 'ok', rc) : xmasNovelPickReplies(q, q.kind === 'action' ? String(pick + 1) : String(pick), rc);
    const rto = xmasNovelRepliesTo(replies);
    return {
      cur: next,
      ok,
      replies,
      then: rto ? {
        to: rto
      } : to ? {
        to
      } : 'next'
    };
  }
  if (q.kind === 'action') {
    const ctx = xmasNovelCtx(script, cur, endings, read);
    const opts = xmasNovelOptionsOf(q, ctx);
    const opt = opts.find(o => o.i === pick) || null;
    if (!opt) return {
      cur,
      ok: false,
      replies: [],
      then: 'retry'
    };
    const next = {
      ...cur,
      flags: {
        ...xmasNovelSetFlags(cur.flags, opt.set),
        [`f_${q.id}`]: opt.i + 1
      },
      ans: {
        ...(cur.ans || {}),
        [q.id]: {
          t: tries,
          f: true,
          pick: opt.i
        }
      }
    };
    const replies = xmasNovelPickReplies(q, String(opt.i + 1), xmasNovelCtx(script, next, endings, read));
    const lastTo = xmasNovelRepliesTo(replies);
    return {
      cur: next,
      ok: true,
      replies,
      then: opt.to ? {
        to: opt.to
      } : lastTo ? {
        to: lastTo
      } : 'next'
    };
  }
  const answers = Array.isArray(q.answer) ? q.answer : [];
  const ok = answers.includes(pick);
  const firstOk = was ? was.f === true : ok;
  let flags = cur.flags;
  if (!was && q.first) flags = {
    ...(flags || {}),
    [q.first]: ok ? 1 : 0
  };
  const done = ok || !!(was && was.done);
  const wrongs = (was && Number.isFinite(was.w) ? was.w : 0) + (ok ? 0 : 1);
  const next = {
    ...cur,
    flags,
    ans: {
      ...(cur.ans || {}),
      [q.id]: {
        t: tries,
        f: firstOk,
        w: wrongs,
        ...(done ? {
          done: true
        } : {})
      }
    }
  };
  if (ok) {
    const replies = xmasNovelPickReplies(q, 'ok', rc).length ? xmasNovelPickReplies(q, 'ok', rc) : xmasNovelPickReplies(q, String(pick), rc);
    const to = xmasNovelRepliesTo(replies);
    return {
      cur: next,
      ok: true,
      replies,
      then: to ? {
        to
      } : 'next'
    };
  }
  if (q.pass && q.kind === 'present') {
    const okRows = xmasNovelPickReplies(q, 'ok', rc);
    const why = Array.isArray(q.near) && q.near.includes(pick) && xmasNovelPickReplies(q, 'near', rc).length ? xmasNovelPickReplies(q, 'near', rc) : xmasNovelPickReplies(q, 'x1', rc);
    const by = okRows[0] && okRows[0].w ? xmasNovelCastOf(okRows[0].w) : null;
    const clue = answers[0] || '';
    const band = clue ? [{
      id: `${q.id}-pass`,
      t: 'band',
      x: `${by && by.name ? by.name : '探偵'}が、手がかり帳から【${clue}】を突きつけた`
    }] : [];
    const okSelf = okRows.map((r, i) => i === 0 && r && typeof r.x === 'string' && /^はい。\s*/.test(r.x) ? {
      ...r,
      x: r.x.replace(/^はい。\s*/, '')
    } : r);
    const replies = [...why, ...band, ...okSelf];
    const passed = {
      ...next,
      ans: {
        ...next.ans,
        [q.id]: {
          ...next.ans[q.id],
          done: true
        }
      }
    };
    const to = xmasNovelRepliesTo(replies);
    return {
      cur: passed,
      ok: false,
      replies,
      then: to ? {
        to
      } : 'next'
    };
  }
  const personal = q.kind === 'person' ? xmasNovelPickReplies(q, String(pick), rc) : [];
  const near = q.kind === 'present' && Array.isArray(q.near) && q.near.includes(pick) ? xmasNovelPickReplies(q, 'near', rc) : [];
  const n = Math.min(3, Math.max(1, wrongs));
  let counted = [];
  for (let k = n; k >= 1 && !counted.length; k -= 1) counted = xmasNovelPickReplies(q, `x${k}`, rc);
  const replies = personal.length ? personal : near.length ? near : counted;
  const to = xmasNovelRepliesTo(replies);
  return {
    cur: next,
    ok: false,
    replies,
    then: to ? {
      to
    } : 'retry'
  };
};
const xmasNovelRepliesTo = replies => {
  for (let i = (replies || []).length - 1; i >= 0; i -= 1) if (replies[i] && replies[i].to) return replies[i].to;
  return null;
};
const xmasNovelEndingAhead = (script, to) => {
  let s = to ? xmasNovelSceneById(script, to) : null;
  for (let k = 0; s && k < 12; k += 1) {
    if (s.ending && s.ending.id) return s.ending.id;
    if ((s.rows || []).some(r => r && r.t === 'q')) return null;
    s = typeof s.next === 'string' ? xmasNovelSceneById(script, s.next) : null;
  }
  return null;
};
const xmasNovelQPassable = r => !!(r && r.t === 'q' && r.kind === 'present' && !r.route && !(Array.isArray(r.options) && r.options.length) && !Object.values(r.replies || {}).some(l => Array.isArray(l) && l.some(x => x && x.to)));
const xmasNovelEndingAheadPass = (script, to) => {
  let s = to ? xmasNovelSceneById(script, to) : null;
  let from = 0;
  if (!s && to) {
    const hit = xmasNovelFindRow(script, to);
    if (hit) {
      s = hit.scene;
      from = hit.idx;
    }
  }
  for (let k = 0; s && k < 12; k += 1) {
    if (s.ending && s.ending.id) return s.ending.id;
    if ((s.rows || []).some((r, i) => i >= from && r && r.t === 'q' && !xmasNovelQPassable(r))) return null;
    from = 0;
    s = typeof s.next === 'string' ? xmasNovelSceneById(script, s.next) : null;
  }
  return null;
};
const xmasNovelLeadNameOf = cur => {
  const d = xmasNovelDetectiveOf(cur);
  if (d) return d.name;
  const v = cur && cur.flags && Number.isFinite(cur.flags.f_A1) ? cur.flags.f_A1 : 0;
  return v === 2 ? 'ソラシド' : v === 1 ? 'あつ' : '';
};
const xmasNovelPresentable = (q, clues) => {
  const list = Array.isArray(clues) ? clues : [];
  if (!q || !Array.isArray(q.narrow) || !q.narrow.length) return list;
  const picked = list.filter(c => q.narrow.includes(c.n));
  const ans = Array.isArray(q.answer) ? q.answer : [];
  return picked.some(c => ans.includes(c.n)) ? picked : list;
};
const xmasNovelOptionsOf = (q, ctx) => (Array.isArray(q && q.options) ? q.options : []).map((o, i) => ({
  ...o,
  i
})).filter(o => xmasNovelCondOk(o.c, ctx));
const xmasNovelMergeCache = new WeakMap();
const xmasNovelMergeScenes = script => {
  if (!script || typeof script !== 'object') return new Set();
  if (xmasNovelMergeCache.has(script)) return xmasNovelMergeCache.get(script);
  const scenes = xmasNovelScenes(script);
  const out = new Set();
  const byQ = {};
  const add = id => {
    if (id) {
      out.add(id);
      out.add(xmasNovelSceneBase(id));
    }
  };
  scenes.forEach((s, i) => {
    if (s.next && s.next !== 'END') add(s.next);else if (!s.next && !s.past && !xmasNovelIsEnding(s)) {
      const base = xmasNovelSceneBase(s.id);
      for (let j = i + 1; j < scenes.length; j += 1) {
        const t = scenes[j];
        if (xmasNovelIsEnding(t)) break;
        if (t.jumpOnly || xmasNovelSceneBase(t.id) === base && t.id !== s.id) continue;
        add(t.id);
        if (!t.cond) break;
      }
    }
    (s.rows || []).forEach(r => {
      if (r && r.t === 'q') (r.options || []).forEach(o => {
        if (o && o.to) (byQ[o.to] = byQ[o.to] || new Set()).add(String(r.id).replace(/\[.*$/, ''));
      });
    });
  });
  Object.keys(byQ).forEach(to => {
    if (byQ[to].size > 1) add(to);
  });
  xmasNovelMergeCache.set(script, out);
  return out;
};
const xmasNovelReadScenes = read => new Set((Array.isArray(read) ? read : []).filter(k => typeof k === 'string').map(k => k.slice(0, k.indexOf(':') < 0 ? k.length : k.indexOf(':'))));
const xmasNovelOptionSeen = (script, cur, o, seen, readScenes) => {
  if (!o || typeof o.to !== 'string' || !o.to || o.to === 'END') return '';
  const jumped = xmasNovelJump(script, cur, o.to, seen);
  if (!jumped || jumped === cur || jumped.idx !== 0) return '';
  const sc = xmasNovelSceneById(script, jumped.scene);
  if (!sc) return '';
  const merge = xmasNovelMergeScenes(script);
  if (merge.has(sc.id) || merge.has(xmasNovelSceneBase(sc.id))) return '';
  const rs = readScenes || xmasNovelReadScenes(seen && seen.read);
  return rs.has(sc.id) ? 'read' : 'new';
};
const xmasNovelPersonQCache = new WeakMap();
const xmasNovelPersonQs = script => {
  if (!script || typeof script !== 'object') return [];
  if (!xmasNovelPersonQCache.has(script)) {
    const ids = [];
    xmasNovelScenes(script).forEach(s => (s.rows || []).forEach(r => {
      if (r && r.t === 'q' && r.kind === 'person') ids.push(r.id);
    }));
    xmasNovelPersonQCache.set(script, ids);
  }
  return xmasNovelPersonQCache.get(script);
};
const xmasNovelAccusedOf = (script, cur) => {
  let found = null;
  if (!cur || !cur.ans) return null;
  xmasNovelPersonQs(script).forEach(id => {
    const a = cur.ans[id];
    if (a && typeof a.pick === 'string' && xmasNovelCastOf(a.pick)) found = a.pick;
  });
  return found;
};
const xmasNovelPersonChoices = () => XMAS_NOVEL_CAST.map(c => ({
  id: c.id,
  name: c.name
}));
const xmasNovelChapters = script => script && Array.isArray(script.chapters) ? script.chapters : [];
const xmasNovelChapterOfScene = (script, sceneId) => {
  const s = xmasNovelSceneById(script, sceneId);
  return s ? s.chapter : null;
};
const xmasNovelChapterHead = (script, ch) => {
  if (!ch) return null;
  const ss = xmasNovelScenes(script).filter(s => s && s.chapter === ch && !xmasNovelIsEnding(s));
  return ss.find(s => !s.jumpOnly) || ss[0] || null;
};
const xmasNovelGuessChapter = (script, sceneId) => {
  const parts = String(sceneId || '').split('-');
  for (let n = parts.length - 1; n >= 1; n -= 1) {
    const pre = `${parts.slice(0, n).join('-')}-`;
    if (pre === 'END-') break;
    const hit = xmasNovelScenes(script).find(s => s && typeof s.id === 'string' && s.id.startsWith(pre) && !xmasNovelIsEnding(s));
    if (hit) return hit.chapter;
  }
  return null;
};
const xmasNovelRescueScene = (script, sceneId, rescue) => {
  if (!script || !rescue) return null;
  const snapOf = ch => {
    const s = rescue.snaps && rescue.snaps[ch];
    return s && xmasNovelSceneById(script, s.scene) ? s : null;
  };
  const tryCh = ch => {
    const head = xmasNovelChapterHead(script, ch);
    return head ? {
      scene: head,
      snap: snapOf(ch)
    } : null;
  };
  const own = tryCh(xmasNovelGuessChapter(script, sceneId));
  if (own) return own;
  const read = Array.isArray(rescue.read) ? rescue.read : [];
  for (let i = read.length - 1; i >= 0; i -= 1) {
    const k = read[i];
    if (typeof k !== 'string') continue;
    const s = xmasNovelSceneById(script, k.slice(0, k.indexOf(':') < 0 ? k.length : k.indexOf(':')));
    if (!s || xmasNovelIsEnding(s)) continue;
    const r = tryCh(s.chapter);
    if (r) return r;
  }
  return null;
};
const xmasNovelNormalizeCur = (raw, script, rescue = null) => {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.scene !== 'string') return null;
  if (script && !xmasNovelSceneById(script, raw.scene)) {
    const r = xmasNovelRescueScene(script, raw.scene, rescue);
    if (!r) return null;
    if (r.snap && r.snap.scene === r.scene.id) return xmasNovelNormalizeCur({
      ...r.snap,
      idx: 0
    }, script);
    return xmasNovelNormalizeCur({
      ...raw,
      scene: r.scene.id,
      idx: 0,
      end: undefined
    }, script);
  }
  const flags = {};
  if (raw.flags && typeof raw.flags === 'object') Object.keys(raw.flags).forEach(k => {
    const v = raw.flags[k];
    if (/^f_\w+$/.test(k) && Number.isFinite(v)) flags[k] = v;
  });
  const clues = Array.isArray(raw.clues) ? raw.clues.filter(c => c && typeof c.n === 'string').map(c => ({
    n: c.n,
    d: typeof c.d === 'string' ? c.d : ''
  })) : [];
  const ans = {};
  if (raw.ans && typeof raw.ans === 'object') Object.keys(raw.ans).forEach(k => {
    const a = raw.ans[k];
    if (a && typeof a === 'object' && Number.isFinite(a.t)) ans[k] = {
      t: Math.max(1, Math.floor(a.t)),
      f: a.f === true,
      ...(Number.isFinite(a.w) && a.w >= 0 ? {
        w: Math.floor(a.w)
      } : {}),
      ...(a.done ? {
        done: true
      } : {}),
      ...(Number.isInteger(a.pick) || typeof a.pick === 'string' && a.pick.length < 40 ? {
        pick: a.pick
      } : {})
    };
  });
  let idx = Number.isInteger(raw.idx) && raw.idx >= 0 ? raw.idx : 0;
  if (script) {
    const sc = xmasNovelSceneById(script, raw.scene);
    if (sc && Array.isArray(sc.rows) && idx >= sc.rows.length) idx = 0;
  }
  const panel = {};
  if (raw.panel && typeof raw.panel === 'object') Object.keys(raw.panel).forEach(k => {
    if (xmasNovelCastOf(k) && XMAS_NOVEL_PANEL_STATES.includes(raw.panel[k])) panel[k] = raw.panel[k];
  });
  const end = typeof raw.end === 'string' && (!script || xmasNovelSceneById(script, raw.end)) ? raw.end : null;
  return {
    scene: raw.scene,
    idx,
    flags,
    clues,
    ans,
    panel,
    ...(end ? {
      end
    } : {})
  };
};
const xmasNovelNormalize = (raw, script = null) => {
  const r = raw && typeof raw === 'object' ? raw : {};
  const strs = (v, max) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x))].slice(-max) : [];
  const first = {};
  if (r.first && typeof r.first === 'object') Object.keys(r.first).forEach(k => {
    const a = r.first[k];
    if (a && typeof a === 'object' && typeof a.f === 'boolean') first[k] = {
      f: a.f
    };
  });
  const snaps = {};
  if (r.snaps && typeof r.snaps === 'object') Object.keys(r.snaps).forEach(k => {
    const s = r.snaps[k];
    if (!/^C\d+$|^END$/.test(k) || !s || typeof s !== 'object') return;
    const c = xmasNovelNormalizeCur({
      ...s,
      scene: typeof s.scene === 'string' ? s.scene : ''
    }, script);
    if (c) snaps[k] = c;
  });
  const endAt = {};
  if (r.endAt && typeof r.endAt === 'object') Object.keys(r.endAt).forEach(k => {
    const t = r.endAt[k];
    if (/^END-[A-Z]+\d*$/.test(k) && typeof t === 'string' && Number.isFinite(Date.parse(t))) endAt[k] = t;
  });
  return {
    v: 1,
    cur: xmasNovelNormalizeCur(r.cur, script, {
      read: strs(r.read, XMAS_NOVEL_READ_MAX),
      snaps
    }),
    read: strs(r.read, XMAS_NOVEL_READ_MAX),
    endings: [...new Set([...strs(r.endings, 1000), ...Object.keys(endAt)])],
    first,
    snaps,
    endAt,
    auto: [0, 1, 2].includes(r.auto) ? r.auto : 0
  };
};
const xmasNovelRecordFirst = (save, qid, ok) => {
  if (!save || !qid || save.first && save.first[qid]) return save;
  return {
    ...save,
    first: {
      ...(save.first || {}),
      [qid]: {
        f: !!ok
      }
    }
  };
};
const xmasNovelPerfectCount = (script, save) => xmasNovelScoreOf(script, save && save.first);
const XMAS_NOVEL_RUNS_KEY = 'mh_xmas_novel_runs_v1';
const XMAS_NOVEL_RUN_MAX = 999;
const xmasNovelRunsNormalize = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const run = Number.isInteger(r.run) && r.run >= 1 ? Math.min(r.run, XMAS_NOVEL_RUN_MAX) : 1;
  const ans = {};
  if (r.ans && typeof r.ans === 'object' && !Array.isArray(r.ans)) Object.keys(r.ans).forEach(k => {
    const a = r.ans[k];
    if (/^[A-Za-z0-9_-]{1,24}$/.test(k) && a && typeof a === 'object' && typeof a.f === 'boolean') ans[k] = {
      f: a.f
    };
  });
  const b = r.best && typeof r.best === 'object' ? r.best : {};
  const best = Number.isInteger(b.n) && b.n >= 0 && Number.isInteger(b.run) && b.run >= 1 ? {
    n: b.n,
    run: Math.min(b.run, XMAS_NOVEL_RUN_MAX)
  } : {
    n: 0,
    run: 1
  };
  return {
    v: 1,
    run,
    ans,
    best
  };
};
const xmasNovelRunAns = (save, runs) => !runs || runs.run <= 1 ? save && save.first || {} : runs.ans;
const xmasNovelRunNow = (script, save, runs) => {
  const a = xmasNovelRunAns(save, runs);
  return {
    got: xmasNovelScoreOf(script, a),
    done: xmasNovelScoreGroups(script).filter(g => g.qs.every(q => a[q])).length
  };
};
const xmasNovelRunBest = (script, save, runs) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const now = xmasNovelRunNow(script, save, r).got;
  return now > r.best.n ? {
    n: now,
    run: r.run
  } : r.best;
};
const xmasNovelRunRecord = (script, save, runs, qid, ok) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const next = r.run > 1 && qid && !r.ans[qid] ? {
    ...r,
    ans: {
      ...r.ans,
      [qid]: {
        f: !!ok
      }
    }
  } : r;
  return {
    ...next,
    best: xmasNovelRunBest(script, save, next)
  };
};
const xmasNovelRunNext = (script, save, runs) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const best = xmasNovelRunBest(script, save, r);
  if (!Object.keys(xmasNovelRunAns(save, r)).length) return {
    ...r,
    best
  };
  return {
    v: 1,
    run: Math.min(r.run + 1, XMAS_NOVEL_RUN_MAX),
    ans: {},
    best
  };
};
const xmasNovelRecordEnding = (save, endingId, iso) => {
  const endings = save.endings.includes(endingId) ? save.endings : [...save.endings, endingId];
  const endAt = save.endAt && save.endAt[endingId] ? save.endAt : {
    ...(save.endAt || {}),
    [endingId]: iso
  };
  return {
    ...save,
    endings,
    endAt
  };
};
const XMAS_NOVEL_ENDING_KINDS = Object.freeze({
  good: {
    label: '真グッド',
    tone: '#f5d27a'
  },
  normal: {
    label: 'ノーマルグッド',
    tone: '#b9c7e6'
  },
  bad: {
    label: 'バッドエンド',
    tone: '#e07a7a'
  },
  another: {
    label: '偽りエンド',
    tone: '#e8a95b'
  },
  forced: {
    label: '強制バッド',
    tone: '#b0303a'
  },
  accuse: {
    label: '名指しエンド',
    tone: '#a78bd8'
  },
  omake: {
    label: 'おまけ',
    tone: '#7fd6a8'
  },
  unsolved: {
    label: '迷宮入り',
    tone: '#8fa3c8'
  },
  truebad: {
    label: '真相のその先',
    tone: '#8fd0e6'
  },
  ifroute: {
    label: 'もしも',
    tone: '#d9a7c7'
  },
  pov: {
    label: '視点の編',
    tone: '#b6c98f'
  },
  detective: {
    label: '助手の解決',
    tone: '#f0c4a0'
  }
});
const XMAS_NOVEL_ROUTE_KEY = 'mh_xmas_novel_route_v1';
const XMAS_NOVEL_ROUTE_KEY_RE = /^([A-Za-z][A-Za-z0-9_]*)\|([0-2])$/;
const XMAS_NOVEL_ROUTE_MAX = 480;
const xmasNovelRouteKeyOf = (qid, cur) => {
  const side = cur && cur.flags && Number.isFinite(cur.flags.f_A1) ? Math.max(0, Math.min(2, Math.floor(cur.flags.f_A1))) : 0;
  return `${qid}|${side}`;
};
const xmasNovelRowAt = (script, cur) => {
  const scene = cur ? xmasNovelSceneById(script, cur.scene) : null;
  const row = scene && Array.isArray(scene.rows) ? scene.rows[Number(cur.idx) || 0] : null;
  return row || null;
};
const xmasNovelRoutePack = route => {
  const cl = [];
  const clIx = new Map();
  const an = [];
  const anIx = new Map();
  const ci = c => {
    const k = `${c.n}\u0000${c.d}`;
    if (!clIx.has(k)) {
      clIx.set(k, cl.length);
      cl.push([c.n, c.d]);
    }
    return clIx.get(k);
  };
  const ai = (q, a) => {
    const k = JSON.stringify([q, a]);
    if (!anIx.has(k)) {
      anIx.set(k, an.length);
      an.push([q, a]);
    }
    return anIx.get(k);
  };
  const one = c => {
    if (!c) return null;
    const {
      clues,
      ans,
      ...rest
    } = c;
    return {
      ...rest,
      c: (clues || []).map(ci),
      a: Object.keys(ans || {}).map(q => ai(q, ans[q]))
    };
  };
  const r = route && typeof route === 'object' ? route : {};
  const at = {};
  Object.keys(r.at || {}).forEach(k => {
    at[k] = one(r.at[k]);
  });
  return {
    v: 2,
    cl,
    an,
    at,
    back: one(r.back),
    seeded: r.seeded === 1 ? 1 : 0
  };
};
const xmasNovelRouteUnpackCur = (p, cl, an) => {
  if (!p || typeof p !== 'object' || !Array.isArray(p.c) && !Array.isArray(p.a)) return p;
  const {
    c,
    a,
    ...rest
  } = p;
  const clues = (Array.isArray(c) ? c : []).map(i => Number.isInteger(i) ? cl[i] : null).filter(x => Array.isArray(x) && typeof x[0] === 'string').map(x => ({
    n: x[0],
    d: typeof x[1] === 'string' ? x[1] : ''
  }));
  const ans = {};
  (Array.isArray(a) ? a : []).forEach(i => {
    const v = Number.isInteger(i) ? an[i] : null;
    if (Array.isArray(v) && typeof v[0] === 'string' && v[1] && typeof v[1] === 'object') ans[v[0]] = v[1];
  });
  return {
    ...rest,
    clues,
    ans
  };
};
const xmasNovelRouteNormalize = (raw, script = null) => {
  let r = raw && typeof raw === 'object' ? raw : {};
  if (r.v === 2) {
    const cl = Array.isArray(r.cl) ? r.cl : [];
    const an = Array.isArray(r.an) ? r.an : [];
    const at = {};
    if (r.at && typeof r.at === 'object') Object.keys(r.at).forEach(k => {
      at[k] = xmasNovelRouteUnpackCur(r.at[k], cl, an);
    });
    r = {
      at,
      back: xmasNovelRouteUnpackCur(r.back, cl, an),
      seeded: r.seeded
    };
  }
  const at = {};
  if (r.at && typeof r.at === 'object') Object.keys(r.at).forEach(k => {
    if (Object.keys(at).length >= XMAS_NOVEL_ROUTE_MAX) return;
    const m = XMAS_NOVEL_ROUTE_KEY_RE.exec(k);
    if (!m) return;
    let c = xmasNovelNormalizeCur(r.at[k], script);
    if (script && r.at[k] && typeof r.at[k] === 'object') {
      const now = c ? xmasNovelRowAt(script, c) : null;
      if (!now || now.t !== 'q') {
        const sc = c ? xmasNovelSceneById(script, c.scene) : null;
        const inScene = sc && Array.isArray(sc.rows) ? sc.rows.findIndex(x => x && x.t === 'q' && x.id === m[1]) : -1;
        const found = inScene >= 0 ? {
          scene: sc,
          idx: inScene
        } : xmasNovelFindRow(script, m[1]);
        c = found && found.scene.rows[found.idx].t === 'q' ? xmasNovelNormalizeCur({
          ...r.at[k],
          scene: found.scene.id,
          idx: found.idx
        }, script) : null;
      }
    }
    if (!c) return;
    if (script) {
      const row = xmasNovelRowAt(script, c);
      if (!row || row.t !== 'q' || row.id !== m[1]) return;
    }
    at[k] = c;
  });
  return {
    v: 1,
    at,
    back: xmasNovelNormalizeCur(r.back, script),
    seeded: r.seeded === 1 ? 1 : 0
  };
};
const xmasNovelRouteRecord = (route, script, cur) => {
  const row = xmasNovelRowAt(script, cur);
  if (!route || !row || row.t !== 'q') return route;
  const c = xmasNovelNormalizeCur(cur, script);
  if (!c) return route;
  return {
    ...route,
    at: {
      ...route.at,
      [xmasNovelRouteKeyOf(row.id, c)]: c
    }
  };
};
const xmasNovelRetryCur = (script, cur, to, seen, route) => {
  const jumped = xmasNovelJump(script, cur, to, seen);
  const row = xmasNovelRowAt(script, jumped);
  if (!row || row.t !== 'q' || !route || !route.at || typeof route.at !== 'object') return jumped;
  for (const k of [xmasNovelRouteKeyOf(row.id, jumped), `${row.id}|0`]) {
    const snap = route.at[k];
    if (snap && typeof snap === 'object' && xmasNovelRowAt(script, snap) === row) return {
      ...snap
    };
  }
  return jumped;
};
const xmasNovelRouteSeed = (script, save, route) => {
  const base = route || xmasNovelRouteNormalize(null, script);
  if (base.seeded === 1) return base;
  const read = new Set(save && Array.isArray(save.read) ? save.read : []);
  let at = {
    ...base.at
  };
  const keep = (cur, row) => {
    const k = xmasNovelRouteKeyOf(row.id, cur);
    if (!at[k] && read.has(row.k)) {
      const c = xmasNovelNormalizeCur(cur, script);
      if (c) at = {
        ...at,
        [k]: c
      };
    }
  };
  const snaps = save && save.snaps && typeof save.snaps === 'object' ? save.snaps : {};
  const sideOf = c => c && c.flags && Number.isFinite(c.flags.f_A1) && c.flags.f_A1 > 0 ? c.flags.f_A1 : 0;
  const sideOfSave = sideOf(save && save.cur) || Object.keys(snaps).map(k => sideOf(snaps[k])).find(v => v > 0) || 0;
  Object.keys(snaps).filter(k => /^C\d+$/.test(k)).forEach(chId => {
    let st = xmasNovelSettle(script, snaps[chId]);
    for (let guard = 0; st && st.row && guard < 3000; guard += 1) {
      if (!st.scene || st.scene.chapter !== chId) break;
      const r = st.row;
      if (r.t !== 'q') {
        st = xmasNovelStep(script, xmasNovelApplyRow(st.cur, r));
        continue;
      }
      keep(st.cur, r);
      if (r.once) break;
      let pick = null;
      if (r.kind === 'present') pick = (r.answer || [])[0];else if (r.kind === 'action') {
        const opts = xmasNovelOptionsOf(r, xmasNovelCtx(script, st.cur, save && save.endings || []));
        if (r.id === 'A1') {
          const o = opts.find(x => x.i === sideOfSave - 1);
          if (!o) break;
          pick = o.i;
        } else {
          const late = o => (o.set || []).some(x => /^f_late_/.test(x.k) && x.v === 1);
          const safe = opts.find(o => !(o.to && xmasNovelEndingAhead(script, o.to)) && !late(o));
          if (!safe) break;
          pick = safe.i;
        }
      }
      if (pick === null || pick === undefined) break;
      const a = xmasNovelAnswer(script, st.cur, r, pick, save && save.endings || []);
      let c = a.cur;
      (a.replies || []).forEach(x => {
        c = xmasNovelApplyRow(c, x);
      });
      st = a.then === 'next' ? xmasNovelStep(script, c) : a.then === 'retry' ? null : xmasNovelSettle(script, xmasNovelJump(script, c, a.then.to));
    }
  });
  if (save && save.cur) {
    const row = xmasNovelRowAt(script, save.cur);
    if (row && row.t === 'q') keep(save.cur, row);
  }
  return {
    ...base,
    at,
    seeded: 1
  };
};
