const ASSISTANT_LIST = typeof ASSISTANTS !== 'undefined' && Array.isArray(ASSISTANTS) ? ASSISTANTS : [];
const ASSISTANT_SCENE_MAP = typeof ASSISTANT_SCENES !== 'undefined' && ASSISTANT_SCENES || {};
const ASSISTANT_FALLBACK = {
  id: '',
  name: '助手',
  image: null,
  emoji: '💬',
  accent: '#f472b6',
  greeting: ''
};
const STORY_GUEST_LIST = typeof STORY_GUEST_SPEAKERS !== 'undefined' && Array.isArray(STORY_GUEST_SPEAKERS) ? STORY_GUEST_SPEAKERS : [];
const STORY_VARIANT_CACHE = new Map();
const storyVariantWho = id => {
  if (typeof id !== 'string' || !id.includes('@')) return null;
  if (STORY_VARIANT_CACHE.has(id)) return STORY_VARIANT_CACHE.get(id);
  const [baseId, ...flags] = id.split('@');
  const base = ASSISTANT_LIST.find(a => a.id === baseId);
  if (!base) return null;
  const dirs = typeof STORY_OUTFIT_DIRS !== 'undefined' && STORY_OUTFIT_DIRS || {};
  const outfit = flags.find(f => dirs[f]);
  const secret = flags.includes('secret');
  const who = {
    ...base,
    id,
    baseId,
    ...(outfit ? {
      imageDir: dirs[outfit],
      tempImageDir: undefined
    } : {}),
    ...(secret ? {
      name: '？？？',
      secret: true,
      accent: '#8a7a5c',
      emoji: '❔'
    } : {})
  };
  STORY_VARIANT_CACHE.set(id, who);
  return who;
};
const assistantById = id => ASSISTANT_LIST.find(a => a.id === id) || storyVariantWho(id) || STORY_GUEST_LIST.find(a => a.id === id) || ASSISTANT_LIST.find(a => a.id === (typeof DEFAULT_ASSISTANT_ID !== 'undefined' ? DEFAULT_ASSISTANT_ID : '')) || ASSISTANT_LIST[0] || ASSISTANT_FALLBACK;
const storyBaseWho = id => typeof id === 'string' ? id.split('@')[0] : id;
const storyCastOf = script => [...ASSISTANT_LIST, ...STORY_GUEST_LIST].filter(who => (script || []).some(l => l && storyBaseWho(l.who) === who.id));
const storyAssistantArtOf = (id, outfit) => {
  const who = ASSISTANT_LIST.find(a => a && a.id === id);
  if (!who || !who.imageDir || !who.imagePrefix) return null;
  const dirs = typeof STORY_OUTFIT_DIRS !== 'undefined' && STORY_OUTFIT_DIRS || {};
  const dir = outfit ? dirs[outfit] : who.imageDir;
  const file = dir ? `${dir}/${who.imagePrefix}_normal.PNG` : null;
  return file && typeof assistantArtFile === 'function' ? assistantArtFile(file) : file;
};
const STORY_MONSTER_ART = Object.freeze({
  Kyubi: typeof KYUBI_IMG !== 'undefined' ? KYUBI_IMG : null,
  Orihime: typeof ORIHIME_IMG !== 'undefined' ? ORIHIME_IMG : null,
  Pandora: typeof PANDORA_IMG !== 'undefined' ? PANDORA_IMG : null,
  PandoraShadow: typeof PANDORA_SHADOW_IMG !== 'undefined' ? PANDORA_SHADOW_IMG : null,
  PandoraAngel: typeof PANDORA_ANGEL_IMG !== 'undefined' ? PANDORA_ANGEL_IMG : null,
  PandoraDevil: typeof PANDORA_DEVIL_IMG !== 'undefined' ? PANDORA_DEVIL_IMG : null,
  Pumpkin: typeof PUMPKIN_ICON_IMG !== 'undefined' ? PUMPKIN_ICON_IMG : null,
  Erubin: storyAssistantArtOf('erubin'),
  ErubinSekiyuou: storyAssistantArtOf('erubin', 'sekiyuou')
});
const STORY_BOTTOM_KEEP_ROW = true;
const STORY_ENDING_STYLE = 'pull';
const STORY_OPENING_STYLE = 'iris';
const storyEpisodeTitleParts = title => {
  const t = String(title || '').trim();
  const m = t.match(/^(.*?)\s*(第[\d.]+[話部][^～\s]*|終章|序章)\s*(～.*～)?\s*$/);
  if (m) return {
    series: m[1] || '',
    ep: m[2] || '',
    sub: m[3] || '',
    serial: true,
    final: /終章/.test(m[2] || '')
  };
  const s = t.match(/^(.*?)\s*(～.*～)\s*$/);
  return s ? {
    series: '',
    ep: s[1] || t,
    sub: s[2] || '',
    serial: false,
    final: false
  } : {
    series: '',
    ep: t,
    sub: '',
    serial: false,
    final: false
  };
};
const storyJstMs = text => Date.parse(`${String(text || '').trim().replace(' ', 'T')}:00+09:00`);
const storyTextUnits = s => [...String(s)].reduce((a, ch) => a + (/[\x20-\x7e｡-ﾟ]/.test(ch) ? 0.55 : 1), 0);
const storyTextLines = (s, cpl) => String(s).split('\n').reduce((a, seg) => a + Math.max(1, Math.ceil((storyTextUnits(seg) + 1.5) / Math.max(1, cpl))), 0);
const storySplitPages = (text, cpl, maxLines) => {
  const s = String(text ?? '');
  if (!s || storyTextLines(s, cpl) <= maxLines) return [s];
  const tidy = t => t.replace(/^[\s\n]+|[\s\n]+$/g, '');
  const pack = pieces => {
    const out = [];
    let cur = '';
    for (const piece of pieces) {
      const cand = cur + piece;
      if (tidy(cur) && storyTextLines(tidy(cand), cpl) > maxLines) {
        out.push(cur);
        cur = piece;
      } else cur = cand;
    }
    if (tidy(cur)) out.push(cur);
    return out;
  };
  const sentences = (s.match(/[^。！？!?\n]*(?:[。！？!?]+[」』）)♪♡〜～ｗw…]*|\n|$)/g) || [s]).filter(Boolean);
  const pages = pack(sentences).flatMap(page => storyTextLines(tidy(page), cpl) > maxLines ? pack((page.match(/[^、，\n]*(?:[、，]+|\n|$)/g) || [page]).filter(Boolean)) : [page]);
  const out = pages.map(tidy).filter(t => t.length);
  return out.length ? out : [s];
};
const STORY_EMOTICON_HEAD_RE = /^[(（][^ぁ-んァ-ヶ一-龠a-zA-Z0-9()（）]{1,10}[)）][0-9９ｂb]?/;
const STORY_NOBREAK_SPLIT_RE = /([(（][^ぁ-んァ-ヶ一-龠a-zA-Z0-9()（）]{1,10}[)）][0-9９ｂb]?|[0-9０-９][0-9０-９,.]*(?:ターン目?|段階|回目?|体|枚|位|曲|話|日|時|周|人|個|倍|秒|分|つ))/;
const storyEmoticonParts = text => String(text ?? '').split(STORY_NOBREAK_SPLIT_RE).filter(x => x !== '').map((x, i, all) => ({
  t: x,
  emo: STORY_NOBREAK_SPLIT_RE.test(x) && x.match(STORY_NOBREAK_SPLIT_RE)[0] === x
}));
const storyChunkLines = (text, cap, maxLines) => {
  const s = String(text ?? '');
  if (!s || s.includes('\n') || !(cap > 0) || storyTextUnits(s) <= cap) return null;
  const split = (src, soft) => {
    const chars = [...src],
      out = [];
    let cur = '',
      sp = false,
      depth = 0;
    const push = () => {
      if (cur) out.push({
        t: cur,
        sp
      });
      cur = '';
      sp = false;
    };
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i],
        nx = chars[i + 1] ?? '';
      if ((ch === ' ' || ch === '\u3000') && depth === 0 && (!cur || /[。！？!?…」』）)♪♡〜～ｗw\p{Extended_Pictographic}]$/u.test(cur))) {
        push();
        sp = true;
        continue;
      }
      const emo = depth === 0 && /[(（]/.test(ch) ? chars.slice(i).join('').match(STORY_EMOTICON_HEAD_RE) : null;
      if (emo) {
        cur += emo[0];
        i += [...emo[0]].length - 1;
        continue;
      }
      if ((ch === '「' || ch === '『') && depth === 0 && !soft && cur) push();
      cur += ch;
      if (ch === '「' || ch === '『') depth++;else if ((ch === '」' || ch === '』') && depth > 0) depth--;
      if (!nx || depth > 0) continue;
      if (/[。！？!?]/.test(ch) && !/[。！？!?」』）)♪♡〜～ｗw]/.test(nx)) push();else if (/[」』]/.test(ch) && /[「『]/.test(nx)) push();else if (soft && /[、，]/.test(ch) && !/[、，」』）)]/.test(nx)) push();
    }
    push();
    return out;
  };
  const chunks = split(s, false).flatMap(c => {
    if (storyTextUnits(c.t) <= cap) return [c];
    const sub = split(c.t, true);
    if (sub.length) sub[0] = {
      ...sub[0],
      sp: c.sp
    };
    return sub;
  });
  for (let i = chunks.length - 1; i > 0; i--) {
    const c = chunks[i];
    if (!/[ぁ-んァ-ヶ一-龠々a-zA-Z0-9０-９]/.test(c.t) || storyTextUnits(c.t) <= 2) {
      chunks[i - 1] = {
        ...chunks[i - 1],
        t: chunks[i - 1].t + (c.sp ? ' ' : '') + c.t
      };
      chunks.splice(i, 1);
    }
  }
  if (chunks.length > 1 && /[ぁ-んァ-ヶ一-龠々a-zA-Z0-9０-９]/.test(chunks[0].t) && storyTextUnits(chunks[0].t) <= 2) {
    chunks[1] = {
      ...chunks[1],
      t: chunks[0].t + (chunks[1].sp ? ' ' : '') + chunks[1].t,
      sp: chunks[0].sp
    };
    chunks.splice(0, 1);
  }
  if (chunks.length < 2) return null;
  const unitsOf = t => storyTextUnits(t) + (/[\x21-\x7e]/.test(t) ? 1 : 0) + 0.6 * (String(t).match(/\p{Extended_Pictographic}/gu) || []).length;
  let lines = 0,
    rem = 0;
  for (const c of chunks) {
    const own = unitsOf(c.t),
      u = own + (c.sp && rem > 0 ? 0.5 : 0);
    if (own > cap) {
      const fresh = lines + Math.ceil(own / (cap - 1));
      const left = lines > 0 ? u - Math.max(0, rem - 3) : u;
      const flowLines = lines + Math.ceil(left / (cap - 2));
      if (fresh <= flowLines) {
        lines = fresh;
        rem = 0;
      } else {
        c.flow = true;
        rem = Math.max(0, (flowLines - lines) * (cap - 2) - left - 2);
        lines = flowLines;
      }
    } else if (lines > 0 && u <= rem) rem -= u;else {
      lines += 1;
      rem = cap - own;
    }
  }
  return lines <= maxLines ? chunks : null;
};
const storyMeasureRef = (name, kind) => el => {
  if (!el) return;
  const root = el.closest('[data-event-story]');
  if (!root) return;
  const put = () => root.style.setProperty(name, `${Math.round(kind === 'bottom' ? el.offsetTop + el.offsetHeight : el.offsetHeight)}px`);
  put();
  if (!el.__mhStoryRo && typeof ResizeObserver === 'function') {
    el.__mhStoryRo = new ResizeObserver(put);
    el.__mhStoryRo.observe(el);
  }
};
const assistantSceneById = key => key && ASSISTANT_SCENE_MAP[key] || null;
const ASSISTANT_BOND_FALLBACK = {
  points: 0,
  level: 1,
  name: '',
  callStyle: null,
  onTalk: null
};
const AssistantBondContext = React.createContext(ASSISTANT_BOND_FALLBACK);
const useAssistantBond = () => useContext(AssistantBondContext) || ASSISTANT_BOND_FALLBACK;
const assistantSpeakText = (text, name, level, callStyleId, assistantId) => typeof assistantSpeak === 'function' ? assistantSpeak(text, name, level, callStyleId, assistantId) : String(text == null ? '' : text).replace(/\{name\}/g, String(name || 'キミ'));
const assistantFaceSrc = (who, expression) => typeof assistantFaceImage === 'function' ? assistantFaceImage(who, expression) || who.image || null : who.image || null;
const sharedAssistantFace = (who, src) => {
  if (who?.id !== 'atsu' || !src || typeof ASSISTANTS === 'undefined' || typeof preloadedAtsuFaces === 'undefined') return src;
  const base = ASSISTANTS.find(a => a.id === 'atsu');
  if (!base) return src;
  for (const [key, icon] of preloadedAtsuFaces) {
    if (src === `${base.imageDir}/face/${base.imagePrefix}_${key}.PNG`) return icon;
  }
  return src;
};
const AssistantFace = ({
  who,
  size = 88,
  accent,
  expression = null
}) => {
  const wanted = assistantFaceSrc(who, expression);
  const fallback = assistantFaceSrc(who, null);
  const [src, setSrc] = useState(wanted);
  useEffect(() => {
    setSrc(assistantFaceSrc(who, expression));
  }, [who.id, expression]);
  return React.createElement("div", {
    className: "relative shrink-0 rounded-2xl overflow-hidden border-2 flex items-center justify-center bg-black/50",
    style: {
      width: `${size}px`,
      height: `${size}px`,
      borderColor: accent,
      boxShadow: `0 0 12px ${accent}55`,
      ...(who.secret ? {
        background: 'linear-gradient(180deg, #9a5a4a 0%, #e7a25c 55%, #f4c784 100%)'
      } : {})
    }
  }, src ? React.createElement("img", {
    src: sharedAssistantFace(who, src),
    alt: who.name,
    className: `w-full h-full ${who.imageFit === 'contain' ? 'object-contain p-0.5' : 'object-cover'}`,
    "data-story-secret": who.secret ? '1' : undefined,
    style: who.secret ? {
      filter: 'brightness(0) invert(.12) sepia(1) saturate(1.2)'
    } : undefined,
    onError: () => setSrc(src === fallback ? null : fallback)
  }) : React.createElement("span", {
    style: {
      fontSize: `${Math.round(size * 0.5)}px`,
      lineHeight: 1
    }
  }, who.emoji));
};
const HELP_NOWRAP_RE = /((?:[A-Za-z0-9∞]+ → )+[A-Za-z0-9∞]+|∞周回)/;
const helpWrap = (x, max) => {
  if (typeof x !== 'string' || typeof jaWrap !== 'function') return x;
  const parts = x.split(HELP_NOWRAP_RE);
  const wrapOne = t => typeof XmasNovelWrap === 'function' ? React.createElement(XmasNovelWrap, {
    text: t,
    max: max
  }) : jaWrap(t);
  return React.createElement("span", {
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
  }, parts.length === 1 ? wrapOne(x) : parts.map((t, i) => i % 2 === 1 ? React.createElement("span", {
    key: i,
    "data-help-nowrap": true,
    style: {
      whiteSpace: 'nowrap'
    }
  }, t) : React.createElement(React.Fragment, {
    key: i
  }, t ? wrapOne(t) : null)));
};
const renderHelpBlocks = (blocks, accent) => (blocks || []).map((b, i) => {
  if (b && b.playerFlag && !(typeof helpPlayerFlagOn === 'function' && helpPlayerFlagOn(b.playerFlag))) return null;
  if (b.t === 'video') return React.createElement("div", {
    key: i,
    "data-help-video": true,
    className: "rounded-2xl p-3 border",
    style: {
      borderColor: `${accent}55`,
      backgroundColor: 'rgba(0,0,0,0.5)'
    }
  }, b.title && React.createElement("div", {
    className: "text-[13px] font-black text-white mb-2"
  }, b.title), typeof RhythmHellVideo === 'function' && React.createElement(RhythmHellVideo, {
    id: b.video
  }), b.text && React.createElement("div", {
    className: "text-[13px] text-slate-300 leading-relaxed mt-2"
  }, helpWrap(b.text)));
  if (b.t === 'image') return React.createElement("figure", {
    key: i,
    "data-help-image": true,
    className: "m-0"
  }, b.title && React.createElement("figcaption", {
    className: "text-[13px] font-black text-white mb-2"
  }, b.title), React.createElement("img", {
    src: b.src,
    alt: b.alt || b.title || '',
    loading: "lazy",
    className: "block w-full max-w-[360px] mx-auto rounded-2xl",
    onError: e => {
      e.currentTarget.style.display = 'none';
    }
  }));
  if (b.t === 'note') return React.createElement("div", {
    key: i,
    className: "rounded-2xl p-4 border",
    style: {
      borderColor: `${accent}55`,
      backgroundColor: 'rgba(0,0,0,0.5)'
    }
  }, b.title && React.createElement("div", {
    className: "text-[13px] font-black text-white mb-1"
  }, b.title), React.createElement("div", {
    className: "text-[13px] text-slate-300 leading-relaxed"
  }, helpWrap(b.text)));
  if (b.t === 'list') return React.createElement("ul", {
    key: i,
    className: "text-[13px] text-slate-300 leading-relaxed space-y-2 list-disc pl-5"
  }, b.items.map((x, j) => React.createElement("li", {
    key: j
  }, helpWrap(x))));
  if (b.t === 'steps') return React.createElement("div", {
    key: i,
    className: "space-y-2.5"
  }, b.items.map((x, j) => React.createElement("div", {
    key: j,
    className: "flex items-start gap-3"
  }, React.createElement("span", {
    className: "shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black text-black",
    style: {
      backgroundColor: accent
    }
  }, j + 1), React.createElement("span", {
    className: "text-[13px] text-slate-300 leading-relaxed pt-0.5"
  }, helpWrap(x)))));
  if (b.t === 'kv') return React.createElement("div", {
    key: i,
    className: "rounded-2xl bg-black/50 border border-white/5 overflow-hidden"
  }, b.rows.map((r, j) => React.createElement("div", {
    key: j,
    className: `flex gap-3 px-4 py-2.5 ${j > 0 ? 'border-t border-white/5' : ''}`
  }, React.createElement("span", {
    className: "shrink-0 w-24 text-[11px] font-black text-slate-400 leading-tight"
  }, Array.isArray(r[2]?.notes) && r[2].notes.length > 0 && React.createElement("span", {
    "data-help-note-swatches": true,
    className: "mb-1 flex gap-1"
  }, r[2].notes.map(k => React.createElement(RhythmNoteSwatch, {
    key: k,
    kind: k,
    width: r[2].notes.length > 1 ? 44 : 54,
    height: r[2].notes.length > 1 ? 34 : 42
  }))), helpWrap(r[0], 7)), React.createElement("span", {
    className: "flex-1 text-[11px] text-white leading-relaxed"
  }, helpWrap(r[1])))));
  if (b.t === 'data') {
    const rows = helpDataRows(b.id);
    if (rows.length === 0) return null;
    return React.createElement("div", {
      key: i
    }, React.createElement("div", {
      className: "text-[11px] font-black mb-1",
      style: {
        color: accent
      }
    }, HELP_DATA_TITLES[b.id] || ''), React.createElement("div", {
      className: "rounded-2xl bg-black/50 border border-white/5 overflow-hidden"
    }, rows.map((r, j) => React.createElement("div", {
      key: j,
      className: `flex gap-3 px-4 py-2.5 ${j > 0 ? 'border-t border-white/5' : ''}`
    }, React.createElement("span", {
      className: "shrink-0 w-24 text-[11px] font-black text-slate-400 leading-tight"
    }, helpWrap(r[0], 7)), React.createElement("span", {
      className: "flex-1 text-[11px] text-white leading-relaxed"
    }, helpWrap(r[1]))))));
  }
  return React.createElement("p", {
    key: i,
    className: "text-[13px] text-slate-200 leading-relaxed"
  }, helpWrap(b.text));
});
const ASSISTANT_BUBBLE_MODES = ['ALWAYS', 'DAILY', 'OFF'];
const normalizeAssistantBubbleMode = value => ASSISTANT_BUBBLE_MODES.includes(String(value)) ? String(value) : 'ALWAYS';
const ASSISTANT_BUBBLE_MODE_KEY = 'mh_assistant_bubble_mode_v1';
const ASSISTANT_BUBBLE_SEEN_KEY = 'mh_assistant_bubble_seen_v1';
const ASSISTANT_BUBBLE_MODE_LABELS = Object.freeze([{
  id: 'ALWAYS',
  label: 'いつも',
  note: 'これまでどおり'
}, {
  id: 'DAILY',
  label: '1日1回',
  note: '同じ画面は1日1回'
}, {
  id: 'OFF',
  label: '出さない',
  note: 'ひとことを隠す'
}]);
const ASSISTANT_BUBBLE_ALWAYS_SCENES = Object.freeze(['home', 'quickRhythmBackground', 'rhythmWeeklyEvent']);
const assistantBubbleAlwaysShown = scene => !scene || ASSISTANT_BUBBLE_ALWAYS_SCENES.includes(scene) || /Intro$/.test(String(scene));
const assistantBubbleDayKey = (now = Date.now()) => new Date(Number(now) + (9 - 4) * 3600000).toISOString().slice(0, 10);
const normalizeAssistantBubbleSeen = (raw, day) => raw && typeof raw === 'object' && raw.day === day && Array.isArray(raw.scenes) ? {
  day,
  scenes: raw.scenes.filter(x => typeof x === 'string').slice(0, 300)
} : {
  day,
  scenes: []
};
const ASSISTANT_BUBBLE_STORE = (() => {
  let state = {
    mode: 'ALWAYS',
    seen: null,
    loaded: false
  };
  let loading = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  return {
    get: () => state,
    load() {
      if (loading) return loading;
      loading = (async () => {
        let mode = 'ALWAYS',
          seen = null;
        try {
          mode = normalizeAssistantBubbleMode(await storeGet(ASSISTANT_BUBBLE_MODE_KEY, 'ALWAYS', false));
        } catch (_) {}
        try {
          seen = await storeGet(ASSISTANT_BUBBLE_SEEN_KEY, null, false);
        } catch (_) {}
        state = {
          mode,
          seen,
          loaded: true
        };
        emit();
      })();
      return loading;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setMode(next) {
      state = {
        ...state,
        mode: normalizeAssistantBubbleMode(next)
      };
      emit();
      void storeSet(ASSISTANT_BUBBLE_MODE_KEY, state.mode).catch(() => {});
    },
    markSeen(scene) {
      const day = assistantBubbleDayKey();
      const cur = normalizeAssistantBubbleSeen(state.seen, day);
      if (!scene || cur.scenes.includes(scene)) return;
      const next = {
        day,
        scenes: [...cur.scenes, scene]
      };
      state = {
        ...state,
        seen: next
      };
      void storeSet(ASSISTANT_BUBBLE_SEEN_KEY, next).catch(() => {});
    }
  };
})();
const useAssistantBubbleState = () => {
  const [state, setState] = useState(() => ASSISTANT_BUBBLE_STORE.get());
  useEffect(() => {
    const off = ASSISTANT_BUBBLE_STORE.subscribe(setState);
    setState(ASSISTANT_BUBBLE_STORE.get());
    void ASSISTANT_BUBBLE_STORE.load();
    return off;
  }, []);
  return state;
};
const HOME_V2_FROM = Date.parse('2026-11-28T10:00:00+09:00');
const homeV2At = (t = Date.now()) => t >= HOME_V2_FROM;
const useHomeV2 = () => {
  const [v2, setV2] = useState(() => homeV2At());
  useEffect(() => {
    if (v2) return undefined;
    const id = setInterval(() => {
      if (homeV2At()) setV2(true);
    }, 15000);
    return () => clearInterval(id);
  }, [v2]);
  return v2;
};
const HOME_ASSISTANT_COMMENT_KEY = 'mh_home_assistant_comment_v1';
const HOME_ASSISTANT_COMMENT_STORE = (() => {
  let state = {
    on: false,
    loaded: false
  };
  let loading = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  return {
    get: () => state,
    load() {
      if (loading) return loading;
      loading = (async () => {
        let on = false,
          explicit = false;
        try {
          const v = await storeGet(HOME_ASSISTANT_COMMENT_KEY, null, false);
          explicit = v === true || v === false;
          on = v === true;
        } catch (_) {}
        state = {
          on,
          explicit,
          loaded: true
        };
        emit();
      })();
      return loading;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setOn(next) {
      state = {
        ...state,
        on: next === true,
        explicit: true,
        loaded: true
      };
      emit();
      try {
        void Promise.resolve(storeSet(HOME_ASSISTANT_COMMENT_KEY, state.on)).catch(() => {});
      } catch (_) {}
    }
  };
})();
const useHomeAssistantComment = () => {
  const [state, setState] = useState(() => HOME_ASSISTANT_COMMENT_STORE.get());
  useEffect(() => {
    const off = HOME_ASSISTANT_COMMENT_STORE.subscribe(setState);
    setState(HOME_ASSISTANT_COMMENT_STORE.get());
    void HOME_ASSISTANT_COMMENT_STORE.load();
    return off;
  }, []);
  return state;
};
const ASSISTANT_BUBBLE_COLLAPSED_KEY = 'mh_bubble_collapsed_v1';
const normalizeBubbleCollapsed = raw => {
  const out = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) Object.keys(raw).slice(0, 200).forEach(k => {
    if (raw[k] === true) out[String(k).slice(0, 80)] = true;
  });
  return out;
};
const BUBBLE_COLLAPSE_STORE = (() => {
  let state = {
    map: {},
    loaded: false
  };
  let loading = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  return {
    get: () => state,
    load() {
      if (loading) return loading;
      loading = (async () => {
        let map = {};
        try {
          map = normalizeBubbleCollapsed(await storeGet(ASSISTANT_BUBBLE_COLLAPSED_KEY, {}, false));
        } catch (_) {}
        state = {
          map,
          loaded: true
        };
        emit();
      })();
      return loading;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    set(key, collapsed) {
      if (!key) return;
      const map = {
        ...state.map
      };
      if (collapsed) map[key] = true;else delete map[key];
      state = {
        ...state,
        map
      };
      emit();
      void storeSet(ASSISTANT_BUBBLE_COLLAPSED_KEY, map).catch(() => {});
    }
  };
})();
const useBubbleCollapse = collapseKey => {
  const [state, setState] = useState(() => BUBBLE_COLLAPSE_STORE.get());
  useEffect(() => {
    if (!collapseKey) return undefined;
    const off = BUBBLE_COLLAPSE_STORE.subscribe(setState);
    setState(BUBBLE_COLLAPSE_STORE.get());
    void BUBBLE_COLLAPSE_STORE.load();
    return off;
  }, [collapseKey]);
  const collapsed = !!collapseKey && state.map[collapseKey] === true;
  return [collapsed, next => BUBBLE_COLLAPSE_STORE.set(collapseKey, !!next)];
};
const ASSISTANT_BUBBLE_FOLD_SKIP_SCENES = Object.freeze(['home', 'rhythmHome']);
const ASSISTANT_BUBBLE_FOLD_GROUPS = Object.freeze([[/^missions/, 'missions'], [/^gift/, 'gift'], [/^result(Win|Lose|Retire)$/, 'result'], [/^pick(Hero|Ally)$/, 'pick'], [/^(battleQuick|battleChallenge|battlePro|extremeChallenge)$/, 'battleMode'], [/(Difficulty|^underworldTab)$/, 'battleDifficulty'], [/^(transcendence|masuEnhance)$/, 'masuEnhance']]);
const assistantBubbleFoldKey = scene => {
  const id = String(scene || '');
  if (!id || ASSISTANT_BUBBLE_FOLD_SKIP_SCENES.includes(id) || assistantBubbleAlwaysShown(id)) return null;
  const hit = ASSISTANT_BUBBLE_FOLD_GROUPS.find(([re]) => re.test(id));
  return `screen:${hit ? hit[1] : id}`;
};
const BubbleFoldButton = ({
  open,
  onToggle,
  size = 'md',
  className = '',
  who = null,
  ...attrs
}) => {
  const bond = useAssistantBond();
  const face = who || assistantById(bond.assistantId || null);
  const faceSrc = face && !face.secret ? assistantFaceSrc(face, null) : null;
  return React.createElement("button", _extends({
    type: "button",
    onClick: ev => {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      onToggle();
    },
    "aria-pressed": !!open,
    "aria-label": open ? 'ひとことをたたむ' : 'ひとことを開く',
    title: open ? '助手のひとことを畳む' : '助手のひとことを出す'
  }, attrs, {
    className: `mh-bubble-fold mhg-chip shrink-0 ${className}`,
    style: {
      flexDirection: 'column',
      justifyContent: 'center',
      gap: '2px',
      width: size === 'sm' ? '44px' : '52px',
      height: '44px',
      padding: '3px 0 2px',
      borderRadius: '12px',
      margin: '0 0 2px'
    }
  }), faceSrc && React.createElement("img", {
    src: faceSrc,
    alt: "",
    "aria-hidden": "true",
    draggable: false,
    className: "block shrink-0 rounded-full object-cover",
    style: {
      width: '20px',
      height: '20px',
      border: `1px solid ${face && face.accent || '#55618a'}`
    }
  }), React.createElement("span", {
    style: {
      fontSize: '11px',
      lineHeight: 1
    }
  }, open ? 'たたむ' : '開く'));
};
const bubbleWrap = text => typeof jaWrap === 'function' ? jaWrap(text) : text;
const bubbleWrapStyle = () => typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined;
const AssistantBubble = ({
  scene = null,
  assistantId = null,
  line = null,
  lineBy = null,
  detail = null,
  helpRef = null,
  condition = null,
  expression = null,
  accent = null,
  faceSize = null,
  compact = false,
  defaultOpen = false,
  footerSpace = 0,
  maxLines = 0,
  collapseKey = undefined,
  collapseHidden = false,
  oneLine = false,
  menu = null
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openTopic, setOpenTopic] = useState(null);
  const foldKey = collapseKey !== undefined ? collapseKey : line || defaultOpen ? null : assistantBubbleFoldKey(scene);
  const [collapsed, setCollapsed] = useBubbleCollapse(foldKey);
  const bubbleSetting = useAssistantBubbleState();
  const bubbleExempt = !!line || defaultOpen || assistantBubbleAlwaysShown(scene);
  const bubbleDecisionRef = useRef(null);
  if (!bubbleExempt && bubbleSetting.loaded && bubbleDecisionRef.current?.key !== `${scene}|${bubbleSetting.mode}`) {
    const mode = bubbleSetting.mode;
    const seen = normalizeAssistantBubbleSeen(ASSISTANT_BUBBLE_STORE.get().seen, assistantBubbleDayKey());
    bubbleDecisionRef.current = {
      key: `${scene}|${mode}`,
      hide: mode === 'OFF' || mode === 'DAILY' && seen.scenes.includes(scene)
    };
  }
  const bubbleHidden = !bubbleExempt && !!bubbleDecisionRef.current?.hide;
  useEffect(() => {
    if (!bubbleExempt && bubbleSetting.loaded && bubbleSetting.mode === 'DAILY' && !bubbleHidden) ASSISTANT_BUBBLE_STORE.markSeen(scene);
  }, [scene, bubbleSetting.loaded, bubbleSetting.mode, bubbleHidden, bubbleExempt]);
  const sceneDef = assistantSceneById(scene);
  const bond = useAssistantBond();
  const wantedId = assistantId || sceneDef?.assistantId || bond.assistantId || null;
  const lineByOwn = lineBy && line && wantedId && typeof lineBy[wantedId] === 'string' ? lineBy[wantedId] : null;
  const activeId = lineBy && line && !lineByOwn ? 'mua' : wantedId;
  const who = assistantById(activeId);
  const color = accent || who.accent || ASSISTANT_FALLBACK.accent;
  const pickedRef = useRef(null);
  const pickKey = `${who.id}|${scene || ''}|${condition || ''}|${bond.level}`;
  if (pickedRef.current?.key !== pickKey) {
    pickedRef.current = {
      key: pickKey,
      value: typeof pickAssistantLine === 'function' ? pickAssistantLine(scene, condition, bond.level, who.id) : null
    };
  }
  const [tapped, setTapped] = useState(null);
  const [spam, setSpam] = useState(null);
  const tapTimesRef = useRef([]);
  const spamTimerRef = useRef(null);
  useEffect(() => () => {
    if (spamTimerRef.current) clearTimeout(spamTimerRef.current);
  }, []);
  useEffect(() => {
    setTapped(null);
    setSpam(null);
    tapTimesRef.current = [];
  }, [pickKey]);
  const spamLines = (typeof assistantSpamLinesOf === 'function' ? assistantSpamLinesOf(who.id) : typeof ASSISTANT_SPAM_LINES !== 'undefined' && ASSISTANT_SPAM_LINES) || [];
  const spamRecover = (typeof assistantSpamRecoverOf === 'function' ? assistantSpamRecoverOf(who.id) : typeof ASSISTANT_SPAM_RECOVER !== 'undefined' && ASSISTANT_SPAM_RECOVER) || null;
  const onFaceTap = () => {
    if (typeof bond.onTalk === 'function') bond.onTalk();
    const now = Date.now();
    const windowMs = typeof ASSISTANT_SPAM_WINDOW_MS !== 'undefined' && ASSISTANT_SPAM_WINDOW_MS || 1200;
    const threshold = typeof ASSISTANT_SPAM_THRESHOLD !== 'undefined' && ASSISTANT_SPAM_THRESHOLD || 3;
    tapTimesRef.current = [...tapTimesRef.current, now].filter(t => now - t <= windowMs);
    if (spamTimerRef.current) {
      clearTimeout(spamTimerRef.current);
      spamTimerRef.current = null;
    }
    if (spam || spamLines.length > 0 && tapTimesRef.current.length >= threshold) {
      const step = spam ? Math.min(spam.step + 1, spamLines.length - 1) : 0;
      setSpam({
        step,
        recovering: false
      });
      if (spamLines[step]?.last) {
        const wait = typeof ASSISTANT_SPAM_RECOVER_MS !== 'undefined' && ASSISTANT_SPAM_RECOVER_MS || 2600;
        spamTimerRef.current = setTimeout(() => {
          setSpam({
            step,
            recovering: true
          });
          spamTimerRef.current = setTimeout(() => {
            setSpam(null);
            tapTimesRef.current = [];
          }, 2600);
        }, wait);
      }
      return;
    }
    if (typeof pickAssistantLine === 'function') setTapped(pickAssistantLine(scene, condition, bond.level, who.id));
  };
  const spamLine = spam ? spam.recovering ? spamRecover : spamLines[spam.step] : null;
  const shown = spamLine || tapped || pickedRef.current.value;
  const picked = pickedRef.current.value;
  const text = assistantSpeakText(lineByOwn || line || shown?.t || who.greeting || '', bond.name, bond.level, bond.callStyle, who.id);
  const face = expression || shown?.e || null;
  const paragraphs = detail || sceneDef?.detail || null;
  const ref = helpRef || sceneDef?.help || null;
  const topic = ref && ref.includes('/') ? helpTopicById(ref.split('/')[0], ref.split('/')[1]) : null;
  const hasDetail = !!(paragraphs && paragraphs.length || topic);
  const menuItems = Array.isArray(menu) ? menu.filter(m => m && typeof m.onClick === 'function') : [];
  const directItem = menuItems.length === 1 ? menuItems[0] : null;
  const useMenu = menuItems.length > 0 && !directItem;
  const directLabel = directItem ? String(directItem.label || '').replace(/^\S+\s+/, '').replace(/する$/, '') : '';
  const helpCategory = directItem && ref ? helpCategoryById(ref.split('/')[0]) : null;
  const Wrapper = hasDetail || useMenu || directItem ? 'button' : 'div';
  const tappable = Wrapper === 'button';
  const tapStyle = tappable ? {
    '--tap-mark': color,
    display: oneLine ? 'flex' : 'block',
    width: 'auto',
    margin: 0,
    overflow: 'visible',
    paddingRight: directItem && hasDetail ? '40px' : '20px'
  } : {};
  const size = faceSize != null ? faceSize : compact ? 48 : 88;
  if (bubbleHidden) return null;
  if (foldKey && collapsed) {
    if (collapseHidden) return null;
    return React.createElement("div", {
      "data-bubble-collapsed": true,
      className: "w-full flex items-center justify-end"
    }, React.createElement(BubbleFoldButton, {
      open: false,
      onToggle: () => setCollapsed(false),
      size: "sm",
      who: who
    }));
  }
  return React.createElement(React.Fragment, null, React.createElement("div", {
    "data-assistant-bubble": true,
    "data-bubble-one-line": oneLine ? '' : undefined,
    className: `w-full flex ${oneLine ? 'items-center' : 'items-end'} gap-2 ${foldKey || directItem ? 'relative' : ''}`
  }, React.createElement("button", {
    type: "button",
    onClick: onFaceTap,
    "aria-label": `${who.name}に話しかける`,
    className: "shrink-0 active:scale-90 transition-transform"
  }, React.createElement(AssistantFace, {
    who: who,
    size: size,
    accent: color,
    expression: face
  })), React.createElement(Wrapper, _extends({}, directItem ? {
    ...(directItem.attr || {}),
    onClick: directItem.onClick,
    'aria-label': `${who.name}と${directLabel}する`,
    'data-bubble-direct': ''
  } : useMenu ? {
    onClick: () => setMenuOpen(!menuOpen),
    'aria-label': `${who.name}のメニューを開く`,
    'aria-expanded': menuOpen,
    'data-bubble-menu-toggle': ''
  } : hasDetail ? {
    onClick: () => setOpen(true),
    'aria-label': `${who.name}の説明を開く`
  } : {}, {
    "data-bubble-tap": tappable ? '' : undefined,
    className: `relative flex-1 min-w-0 text-left rounded-2xl border-2 ${tappable ? 'mhg-tap ' : ''}${oneLine ? 'flex items-center gap-1.5 px-2.5 py-1 max-h-[36px]' : compact ? 'px-2.5 py-1.5' : 'px-3 py-2'}`,
    style: {
      borderColor: color,
      backgroundColor: 'var(--mh-bubble-bg, rgba(15,23,42,0.92))',
      ...tapStyle
    }
  }), oneLine ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "absolute",
    style: {
      left: '-9px',
      top: '50%',
      marginTop: '-7px',
      width: 0,
      height: 0,
      borderTop: '7px solid transparent',
      borderBottom: '7px solid transparent',
      borderRight: `9px solid ${color}`
    }
  }), React.createElement("span", {
    className: "absolute",
    style: {
      left: '-6px',
      top: '50%',
      marginTop: '-7px',
      width: 0,
      height: 0,
      borderTop: '7px solid transparent',
      borderBottom: '7px solid transparent',
      borderRight: '9px solid rgba(15,23,42,0.92)'
    }
  }), React.createElement("span", {
    className: "shrink-0 text-[11px] font-black tracking-widest",
    style: {
      color
    }
  }, who.name), React.createElement("span", {
    "data-bubble-text": true,
    "data-bubble-max-lines": 1,
    className: "min-w-0 flex-1 truncate text-[10px] leading-snug text-white",
    style: {
      whiteSpace: 'nowrap',
      textWrap: 'nowrap'
    }
  }, text)) : React.createElement(React.Fragment, null, React.createElement("span", {
    className: "absolute",
    style: {
      left: '-9px',
      bottom: '14px',
      width: 0,
      height: 0,
      borderTop: '7px solid transparent',
      borderBottom: '7px solid transparent',
      borderRight: `9px solid ${color}`
    }
  }), React.createElement("span", {
    className: "absolute",
    style: {
      left: '-6px',
      bottom: '14px',
      width: 0,
      height: 0,
      borderTop: '7px solid transparent',
      borderBottom: '7px solid transparent',
      borderRight: '9px solid rgba(15,23,42,0.92)'
    }
  }), React.createElement("span", {
    className: "block font-black tracking-widest text-[11px]",
    style: {
      color,
      lineHeight: compact ? '13px' : '15px'
    }
  }, who.name), React.createElement("span", {
    "data-bubble-text": true,
    "data-bubble-max-lines": maxLines > 0 ? maxLines : undefined,
    className: `block text-white leading-relaxed ${compact ? 'text-[10px]' : 'text-[12px]'}`,
    style: maxLines > 0 ? {
      ...bubbleWrapStyle(),
      display: '-webkit-box',
      WebkitBoxOrient: 'vertical',
      WebkitLineClamp: maxLines,
      overflow: 'hidden'
    } : bubbleWrapStyle()
  }, bubbleWrap(text)), footerSpace > 0 && React.createElement("span", {
    "aria-hidden": "true",
    className: "block",
    style: {
      minHeight: '18px',
      paddingLeft: `${footerSpace}px`
    }
  }))), directItem && hasDetail && React.createElement("button", {
    type: "button",
    onClick: () => {
      setOpenTopic(null);
      setOpen(true);
    },
    "aria-label": `${who.name}にこの画面の遊び方を聞く`,
    "data-bubble-help-q": true,
    className: "mh-hit-expand absolute top-1 flex h-8 w-8 items-center justify-center rounded-full border-2 text-[14px] font-black shadow active:scale-90",
    style: {
      right: foldKey && !collapseHidden ? '56px' : '4px',
      zIndex: 5,
      borderColor: color,
      color,
      backgroundColor: 'rgba(15,23,42,0.97)'
    }
  }, "?"), foldKey && !collapseHidden && React.createElement(BubbleFoldButton, {
    open: true,
    onToggle: () => setCollapsed(true),
    size: "sm",
    className: "self-center",
    who: who,
    "data-bubble-collapse": ""
  }), useMenu && menuOpen && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "fixed inset-0",
    style: {
      zIndex: 60
    },
    onClick: () => setMenuOpen(false),
    "data-bubble-menu-backdrop": true,
    "aria-hidden": "true"
  }), React.createElement("div", {
    role: "menu",
    "data-bubble-menu": true,
    className: "absolute left-[56px] top-full mt-1 flex flex-col gap-1 [@media(orientation:landscape)_and_(max-height:520px)]:flex-row rounded-2xl border-2 p-1.5 shadow-xl",
    style: {
      zIndex: 61,
      borderColor: color,
      backgroundColor: 'rgba(15,23,42,0.97)',
      minWidth: '168px'
    }
  }, menuItems.map(m => React.createElement("button", _extends({
    key: m.key || m.label,
    type: "button",
    role: "menuitem",
    "data-bubble-menu-item": m.key || ''
  }, m.attr || {}, {
    onClick: () => {
      setMenuOpen(false);
      m.onClick();
    },
    className: "min-h-[44px] rounded-xl px-3 text-left text-[12px] font-black text-white bg-white/10 active:scale-[.98]"
  }), m.label)), hasDetail && React.createElement("button", {
    type: "button",
    role: "menuitem",
    "data-bubble-menu-item": "detail",
    onClick: () => {
      setMenuOpen(false);
      setOpen(true);
    },
    className: "min-h-[44px] rounded-xl px-3 text-left text-[12px] font-black text-white bg-white/10 active:scale-[.98]"
  }, "📖 詳しく見る")))), open && (() => {
    const low = typeof window !== 'undefined' && window.innerHeight <= 500 && window.innerWidth > window.innerHeight;
    const sheet = React.createElement("div", {
      className: `fixed inset-0 flex ${low ? 'items-center p-2' : 'items-end'} justify-center`,
      style: {
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2,6,23,0.94)',
        zIndex: 70000,
        ...(low ? {
          paddingTop: 'max(8px, var(--mh-sa-top))',
          paddingBottom: 'max(8px, var(--mh-sa-bottom))'
        } : {})
      },
      role: "dialog",
      "aria-modal": "true",
      "aria-label": `${who.name}の説明`,
      "data-assistant-help-sheet": true
    }, React.createElement("div", {
      className: `w-full ${low ? 'max-w-2xl rounded-3xl border-2 max-h-full' : 'max-w-md rounded-t-3xl border-t-2 border-x-2 max-h-[88vh] [[data-mh-view-rotation=true]_&]:max-h-[88vw]'} bg-slate-950 flex flex-col`,
      style: {
        borderColor: color
      }
    }, React.createElement("div", {
      className: `shrink-0 flex items-center border-b border-white/10 ${low ? 'gap-2 px-3 py-1.5' : 'gap-3 p-4'}`
    }, React.createElement(AssistantFace, {
      who: who,
      size: low ? 32 : 68,
      accent: color,
      expression: face
    }), React.createElement("div", {
      className: `flex-1 min-w-0 ${low ? 'flex items-baseline gap-2' : ''}`
    }, React.createElement("div", {
      className: "shrink-0 text-[11px] font-black tracking-widest",
      style: {
        color
      }
    }, who.name), React.createElement("div", {
      className: `text-[12px] text-white leading-relaxed ${low ? 'min-w-0 truncate' : ''}`,
      style: low ? {
        whiteSpace: 'nowrap'
      } : bubbleWrapStyle()
    }, low ? text : bubbleWrap(text)))), React.createElement("div", {
      className: `flex-1 min-h-0 overflow-y-auto mh-scroll space-y-3.5 ${low ? 'px-4 py-3' : 'p-4'}`
    }, helpCategory && Array.isArray(helpCategory.topics) && helpCategory.topics.length ? React.createElement(React.Fragment, null, React.createElement("div", {
      "data-assistant-help-index": true
    }, React.createElement("div", {
      className: "text-[14px] font-black text-white"
    }, helpCategory.title), React.createElement("div", {
      className: "mt-0.5 text-[11px] font-bold text-slate-400"
    }, "知りたい項目を押すと開きます")), helpCategory.topics.map(t => {
      const on = openTopic === t.id;
      return React.createElement("div", {
        key: t.id,
        className: "rounded-2xl border",
        style: {
          borderColor: on ? color : 'rgba(255,255,255,0.12)'
        }
      }, React.createElement("button", {
        type: "button",
        onClick: () => setOpenTopic(on ? null : t.id),
        "aria-expanded": on,
        "data-assistant-help-topic": t.id,
        className: "flex min-h-[48px] w-full items-center gap-2 px-3.5 text-left"
      }, React.createElement("span", {
        "aria-hidden": "true",
        className: "shrink-0 text-[16px]"
      }, t.emoji || '📖'), React.createElement("span", {
        className: "min-w-0 flex-1 text-[13px] font-black text-white",
        style: bubbleWrapStyle()
      }, bubbleWrap(t.title)), React.createElement("span", {
        "aria-hidden": "true",
        className: "shrink-0 text-[12px] font-black",
        style: {
          color
        }
      }, on ? '▲' : '▼')), on && React.createElement("div", {
        className: "space-y-3 px-3.5 pb-3.5"
      }, renderHelpBlocks(t.blocks, color)));
    })) : topic ? renderHelpBlocks(topic.blocks, color) : (paragraphs || []).map((x, i) => React.createElement("p", {
      key: i,
      className: "text-[12px] text-slate-200 leading-relaxed"
    }, helpWrap(x)))), React.createElement("div", {
      className: `shrink-0 ${low ? 'px-3 py-2' : 'p-4 pt-2'}`,
      style: low ? undefined : {
        paddingBottom: 'calc(1rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("button", {
      onClick: () => setOpen(false),
      "data-assistant-help-close": true,
      className: `w-full ${low ? 'min-h-[44px]' : 'min-h-[48px]'} rounded-2xl font-black text-sm text-black active:scale-[.98]`,
      style: {
        backgroundColor: color
      }
    }, "閉じる"))));
    const host = typeof document !== 'undefined' ? document.querySelector('.mh-app') : null;
    return typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && host ? ReactDOM.createPortal(sheet, host) : sheet;
  })());
};
const QuickStepScreen = ({
  onDone,
  accent = '#2dd4bf',
  label = 'タップして次へ',
  children
}) => {
  const doneRef = useRef(false);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };
  return (React.createElement("div", {
      onClick: finish,
      role: "button",
      tabIndex: 0,
      "aria-label": label,
      className: "mh-ph-bg absolute inset-0 overflow-y-auto mh-scroll",
      style: {
        position: 'absolute',
        inset: 0,
        zIndex: 30000,
        '--ph': /^#[0-9a-f]{6}$/i.test(accent) ? [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16)).join(',') : '45,212,191'
      }
    }, React.createElement("div", {
      className: "min-h-full flex flex-col items-center justify-center p-6 text-center"
    }, React.createElement("div", {
      className: "mh-phase-enter w-full max-w-sm flex flex-col items-center"
    }, children), React.createElement("div", {
      className: "mt-5 text-[11px] font-black tracking-widest animate-pulse",
      style: {
        color: accent
      }
    }, label)))
  );
};
const difficultyStyle = (setting, selected) => selected ? {
  backgroundColor: setting.bg,
  color: setting.darkText ? '#0f172a' : '#ffffff'
} : {
  backgroundColor: 'rgba(15,23,42,0.9)',
  color: setting.text
};
const MOO_BOSS_IDS = ['Moo', 'AwakenedMoo', 'Jack'];
const isMooBoss = id => MOO_BOSS_IDS.includes(String(id || ''));
const EVENT_BOSS_IDS = Object.freeze(['Jack']);
const isEventBossId = id => EVENT_BOSS_IDS.includes(String(id || ''));
const ENEMY_ART_LAYOUT = {
  default: {
    scanScale: 1,
    waveDetailScale: 1,
    objectPosition: 'center'
  },
  Moo: {
    scanScale: 2.75,
    waveDetailScale: 2,
    objectPosition: 'center 48%'
  },
  AwakenedMoo: {
    scanScale: 2.75,
    waveDetailScale: 2,
    objectPosition: 'center 48%'
  },
  Jack: {
    scanScale: 2.2,
    waveDetailScale: 1.7,
    objectPosition: 'center 52%'
  }
};
const enemyArtStyle = (enemyId, context = 'scan') => {
  const layout = ENEMY_ART_LAYOUT[enemyId] || ENEMY_ART_LAYOUT.default;
  const scale = context === 'waveDetail' ? layout.waveDetailScale : layout.scanScale;
  return {
    transform: `scale(${scale})`,
    transformOrigin: layout.objectPosition,
    objectPosition: layout.objectPosition
  };
};
const ENEMY_ACTION_DEFINITIONS = [{
  id: 'normal',
  type: 'ATTACK',
  category: '通常攻撃',
  weight: 50,
  multiplier: 1,
  hits: 1,
  range: '全間合い',
  condition: '常時',
  cooldown: 0,
  useLimit: null
}, {
  id: 'charge',
  type: 'CHARGE',
  category: 'ためる',
  weight: 15,
  multiplier: 0,
  hits: 0,
  range: '全間合い',
  condition: '常時',
  cooldown: 0,
  useLimit: null
}, {
  id: 'special',
  type: 'SPECIAL',
  category: '必殺技',
  weight: 0,
  multiplier: 2.5,
  hits: 1,
  range: '全間合い',
  condition: 'ためた次のターンに必ず発動',
  cooldown: 0,
  useLimit: null
}, {
  id: 'wait',
  type: 'WAIT',
  category: '特殊行動',
  weight: 20,
  multiplier: 0,
  hits: 0,
  range: '全間合い',
  condition: '常時',
  cooldown: 0,
  useLimit: null
}, {
  id: 'move',
  type: 'MOVE',
  category: '移動',
  weight: 15,
  multiplier: 0,
  hits: 0,
  range: '現在以外の3間合い',
  condition: '移動先がある・移動した次のターンは選ばない',
  cooldown: 0,
  useLimit: null
}];
const TACTICS_SWEEP_MULT = 1.2;
const TACTICS_SWEEP_MISS_MULT = 0.4;
const TACTICS_DISCARD_GUTS_RATE = 0.05;
const TACTICS_RUSH_MULT = 1.2;
const TACTICS_RUSH_HITS = 3;
const TACTICS_PIERCE_MULT = 0.8;
const TACTICS_ROAR_ATK_RATE = 1.5;
const TACTICS_ROAR_MAX_STACKS = 2;
const TACTICS_REGEN_RATE = 0.3;
const TACTICS_REGEN_HP_THRESHOLD = 0.9;
const tacticsRegenHealAmount = maxHp => Math.max(1, Math.floor(Math.max(0, Number(maxHp) || 0) * TACTICS_REGEN_RATE));
const TACTICS_ALLOUT_MULT = 0.4;
const TACTICS_INTIMIDATE_RATE = 0.4;
const TACTICS_ACTION_DEFINITIONS = [{
  id: 'normal',
  type: 'ATTACK',
  category: '通常攻撃',
  noticeLabel: '通常攻撃',
  weight: 30,
  multiplier: 1,
  hits: 1,
  range: '全間合い',
  condition: '常時',
  cooldown: 0,
  useLimit: null
}, {
  id: 'charge',
  type: 'CHARGE',
  category: 'ためる',
  noticeLabel: '必殺技準備',
  weight: 12,
  multiplier: 0,
  hits: 0,
  range: '全間合い',
  condition: '常時',
  cooldown: 0,
  useLimit: null
}, {
  id: 'special',
  type: 'SPECIAL',
  category: '必殺技',
  noticeLabel: '必殺技',
  weight: 0,
  multiplier: 2.5,
  hits: 1,
  range: '全間合い',
  condition: 'ためた次のターンに必ず発動',
  cooldown: 0,
  useLimit: null
}, {
  id: 'wait',
  type: 'WAIT',
  category: '特殊行動',
  noticeLabel: '様子見',
  weight: 10,
  multiplier: 0,
  hits: 0,
  range: '全間合い',
  condition: '常時',
  cooldown: 0,
  useLimit: null
}, {
  id: 'move',
  type: 'MOVE',
  category: '移動',
  noticeLabel: '間合い移動',
  weight: 10,
  multiplier: 0,
  hits: 0,
  range: '現在以外の3間合い',
  condition: '移動先がある・移動した次のターンは選ばない',
  cooldown: 0,
  useLimit: null
}, {
  id: 'sweep',
  type: 'ATTACK',
  variant: 'sweep',
  category: '間合い攻撃',
  noticeLabel: '間合い攻撃',
  weight: 14,
  multiplier: TACTICS_SWEEP_MULT,
  missMultiplier: TACTICS_SWEEP_MISS_MULT,
  hits: 1,
  range: '予告した1間合い',
  condition: '予告した間合いに敵がいると大ダメージ。距離撃でずらせる',
  cooldown: 0,
  useLimit: null
}, {
  id: 'rush',
  type: 'ATTACK',
  variant: 'rush',
  category: '連撃',
  noticeLabel: `${TACTICS_RUSH_HITS}連撃`,
  weight: 14,
  multiplier: TACTICS_RUSH_MULT,
  hits: TACTICS_RUSH_HITS,
  range: '全間合い',
  condition: `${TACTICS_RUSH_HITS}ヒットに分かれる。ガードは1枚につき1ヒットを受け止める`,
  cooldown: 0,
  useLimit: null
}, {
  id: 'pierceCharge',
  type: 'PIERCE_CHARGE',
  category: '貫通技準備',
  noticeLabel: '貫通技準備',
  weight: 12,
  multiplier: 0,
  hits: 0,
  range: '全間合い',
  condition: '常時',
  effectText: '次のターンに貫通撃が確定で出る',
  cooldown: 0,
  useLimit: null
}, {
  id: 'pierce',
  type: 'ATTACK',
  variant: 'pierce',
  category: '貫通撃',
  noticeLabel: '貫通撃',
  weight: 0,
  multiplier: TACTICS_PIERCE_MULT,
  hits: 1,
  range: '全間合い',
  condition: '構えた次のターンに必ず発動。ガードが効かない',
  cooldown: 0,
  useLimit: null
}, {
  id: 'roar',
  type: 'ROAR',
  category: '攻撃力アップ',
  noticeLabel: '攻撃力アップ',
  weight: 10,
  multiplier: 0,
  hits: 0,
  range: '全間合い',
  condition: `重ねがけは${TACTICS_ROAR_MAX_STACKS}回まで`,
  effectText: `次のターンから敵の攻撃 ×${TACTICS_ROAR_ATK_RATE}（このWAVEのあいだ続く。${TACTICS_ROAR_MAX_STACKS}回重ねると最大 ×${(TACTICS_ROAR_ATK_RATE ** TACTICS_ROAR_MAX_STACKS).toFixed(2)}）`,
  cooldown: 0,
  useLimit: TACTICS_ROAR_MAX_STACKS
}, {
  id: 'regen',
  type: 'REGEN',
  category: '再生',
  noticeLabel: '回復',
  weight: 10,
  multiplier: 0,
  hits: 0,
  range: '全間合い',
  condition: 'ライフが減っているときだけ',
  effectText: `敵が自分の最大ライフの${Math.round(TACTICS_REGEN_RATE * 100)}%を回復する`,
  cooldown: 0,
  useLimit: null
}, {
  id: 'allout',
  type: 'ATTACK',
  variant: 'allout',
  targetsAll: true,
  category: '全体攻撃',
  noticeLabel: '全体攻撃',
  weight: 10,
  multiplier: TACTICS_ALLOUT_MULT,
  hits: 1,
  range: '全員',
  condition: '立っている全員へ同時に当たる。狙いをかわせない',
  cooldown: 0,
  useLimit: null
}];
const TACTICS_BASE_ACTION_IDS = Object.freeze(['normal', 'charge', 'special', 'wait', 'move']);
const TACTICS_ENEMY_ACTION_IDS = Object.freeze({
  Kawazumo: Object.freeze(['rush']),
  Metalner: Object.freeze(['sweep']),
  Inari: Object.freeze(['rush', 'roar']),
  Koinobori: Object.freeze(['sweep', 'regen']),
  Delpiero: Object.freeze(['pierce', 'sweep']),
  Dokudoku: Object.freeze(['roar', 'rush', 'allout']),
  Lamia: Object.freeze(['sweep', 'pierce']),
  Nyarlathotep: Object.freeze(['regen', 'pierce', 'allout']),
  Splatter: Object.freeze(['rush', 'roar', 'pierce', 'allout']),
  AwakenedMoo: Object.freeze(['sweep', 'rush', 'pierce', 'roar', 'regen', 'allout']),
  Jack: Object.freeze(['rush', 'sweep', 'roar', 'pierce', 'allout'])
});
const TACTICS_EXTRA_ACTION_ORDER = Object.freeze(['rush', 'sweep', 'roar', 'regen', 'pierce', 'allout']);
const TACTICS_DIFFICULTY_ACTION_DELTA = Object.freeze({
  Beginner: -2,
  Easy: -1,
  Normal: 0,
  Hard: 0,
  Expert: 1,
  Master: 1,
  GrandMaster: 2,
  Hell: 2,
  Legend: 3,
  EXTREME: 4,
  NIGHTMARE: 4,
  CHAOS: 5,
  ULTIMATE: 6,
  INFINITY: 6,
  GOD: 6
});
const TACTICS_SUPPORT_ACTION_IDS = Object.freeze(['roar', 'regen']);
const tacticsEnemyActionIds = (enemyId, difficulty, actionCount) => {
  const base = TACTICS_ENEMY_ACTION_IDS[enemyId] || [];
  const delta = Number.isFinite(TACTICS_DIFFICULTY_ACTION_DELTA[difficulty]) ? TACTICS_DIFFICULTY_ACTION_DELTA[difficulty] : 0;
  const fixed = Number.isFinite(actionCount) ? Math.floor(actionCount) : null;
  const want = fixed !== null ? Math.min(Math.max(1, fixed), base.length) : Math.max(1, base.length + delta);
  if (want === base.length) return base;
  if (want < base.length) {
    const drop = base.length - want,
      dropped = new Set();
    for (let i = base.length - 1; i >= 0 && dropped.size < drop; i -= 1) {
      if (TACTICS_SUPPORT_ACTION_IDS.includes(base[i])) dropped.add(i);
    }
    for (let i = base.length - 1; i >= 0 && dropped.size < drop; i -= 1) dropped.add(i);
    return base.filter((_, i) => !dropped.has(i));
  }
  const extra = TACTICS_EXTRA_ACTION_ORDER.filter(id => !base.includes(id));
  return [...base, ...extra.slice(0, want - base.length)];
};
const TACTICS_ALL_TARGET_SPECIAL_ENEMY_IDS = Object.freeze(['AwakenedMoo']);
const tacticsActionDefinitions = (enemyId, difficulty, actionCount) => {
  const own = tacticsEnemyActionIds(enemyId, difficulty, actionCount);
  const ids = [...TACTICS_BASE_ACTION_IDS, ...own, ...(own.includes('pierce') ? ['pierceCharge'] : [])];
  const allTargetSpecial = TACTICS_ALL_TARGET_SPECIAL_ENEMY_IDS.includes(enemyId);
  return TACTICS_ACTION_DEFINITIONS.filter(def => ids.includes(def.id)).map(def => allTargetSpecial && def.id === 'special' ? {
    ...def,
    targetsAll: true,
    noticeLabel: '全体必殺技',
    range: '全員',
    condition: 'ためた次のターンに必ず発動。立っている全員へ同時に当たる'
  } : def);
};
const enemyActionDefinitionsFor = (mode, enemyId, difficulty, actionCount) => typeof isTacticsMode === 'function' && isTacticsMode(mode) ? tacticsActionDefinitions(enemyId, difficulty, actionCount) : ENEMY_ACTION_DEFINITIONS;
const enemyActionStateFrom = lastIntent => ({
  charging: lastIntent?.type === 'CHARGE',
  piercing: lastIntent?.type === 'PIERCE_CHARGE',
  movedLast: lastIntent?.type === 'MOVE'
});
const evaluateEnemyActions = (ent, currentDist, state = {}) => {
  const charging = !!state.charging,
    piercing = !!state.piercing,
    movedLast = !!state.movedLast;
  const definitions = Array.isArray(state.definitions) && state.definitions.length ? state.definitions : ENEMY_ACTION_DEFINITIONS;
  return definitions.map(def => {
    let available = !!ent,
      reason = ent ? '' : '敵情報がありません';
    if (available) {
      if (charging) {
        available = def.type === 'SPECIAL';
        if (!available) reason = 'ためているため、次は必殺技で確定しています';
      } else if (piercing) {
        available = def.id === 'pierce';
        if (!available) reason = '構えているため、次は貫通撃で確定しています';
      } else if (def.type === 'SPECIAL') {
        available = false;
        reason = 'ためた次のターンにだけ発動します';
      } else if (def.id === 'pierce') {
        available = false;
        reason = '構えた次のターンにだけ発動します';
      } else if (def.type === 'REGEN') {
        const maxHp = Math.max(0, Number(ent.maxHp) || 0),
          hp = Math.max(0, Number(ent.hp) || 0);
        if (!(maxHp > 0 && hp < maxHp * TACTICS_REGEN_HP_THRESHOLD)) {
          available = false;
          reason = 'ライフが十分あるあいだは使いません';
        }
      } else if (def.type === 'ROAR') {
        if (Math.max(0, Number(state.roarStacks) || 0) >= TACTICS_ROAR_MAX_STACKS) {
          available = false;
          reason = `重ねがけは${TACTICS_ROAR_MAX_STACKS}回までです`;
        }
      } else if (def.type === 'MOVE') {
        if (state.unannounced) {
          available = false;
          reason = '移動は前のターンの吹き出しで予告してから行うため、予告を出していないこの場面では選ばれません';
        } else if (movedLast) {
          available = false;
          reason = '移動した次のターンは移動しません';
        } else if (!RANGE_LABELS.some((_, i) => i !== currentDist)) {
          available = false;
          reason = '移動先がありません';
        }
      }
    }
    const weight = charging ? def.type === 'SPECIAL' ? 1 : 0 : piercing ? def.id === 'pierce' ? 1 : 0 : def.weight;
    return {
      ...def,
      weight,
      available,
      unavailableReason: available ? '' : reason
    };
  });
};
const enemyActionProbabilities = (ent, currentDist, state = {}) => {
  const actions = evaluateEnemyActions(ent, currentDist, state),
    total = actions.reduce((sum, a) => sum + (a.available ? a.weight : 0), 0);
  return actions.map(a => ({
    ...a,
    probability: a.available && total > 0 ? a.weight / total : 0
  }));
};
const TACTICS_ENEMY_AI_LEVELS = Object.freeze([Object.freeze({
  id: 0,
  label: 'いまのまま',
  note: '決まった重みのくじ(本番と同じ)'
}), Object.freeze({
  id: 1,
  label: '間合いを読む',
  note: '移動先を「味方の攻めが1番弱まる間合い」に。いまが1番ましなら動かない'
}), Object.freeze({
  id: 2,
  label: '状況を読む',
  note: '様子見をしない・減ってから再生・削られてからの咆哮はしない・空振りの間合い攻撃はしない'
}), Object.freeze({
  id: 3,
  label: '技をつなぐ',
  note: '咆哮→ためる→必殺技・弱った味方がいれば必殺技・ガードの厚い相手に貫通の構え'
})]);
const tacticsEnemyAiBestDist = (currentDist, pressure) => {
  const others = [0, 1, 2, 3].filter(d => d !== currentDist);
  return others.reduce((a, b) => (pressure[b] || 0) < (pressure[a] || 0) ? b : a, others[0]);
};
const tacticsEnemyAiDefinitions = (ent, currentDist, state = {}, ai = {}) => {
  const level = Math.max(0, Math.min(3, Math.floor(Number(ai.level) || 0)));
  const defs = Array.isArray(state.definitions) ? state.definitions : [];
  if (level < 1 || state.charging || state.piercing || !ent) return defs;
  const pressure = Array.isArray(ai.pressure) && ai.pressure.length === 4 ? ai.pressure.map(v => Math.max(0, Number(v) || 0)) : [0, 0, 0, 0];
  const best = tacticsEnemyAiBestDist(currentDist, pressure);
  const ratio = pressure[best] > 0 ? pressure[currentDist] / pressure[best] : 1;
  const maxHp = Math.max(0, Number(ent.maxHp) || 0),
    hpR = maxHp > 0 ? Math.max(0, Number(ent.hp) || 0) / maxHp : 1;
  const alive = Array.isArray(ai.aliveSlots) ? ai.aliveSlots : [];
  const top = Math.max(0, ...pressure);
  return defs.map(def => {
    let w = def.weight;
    if (def.type === 'MOVE') w = ratio <= 1 ? 0 : ratio >= 1.15 ? w * 3 : w;
    if (level >= 2) {
      if (def.type === 'WAIT') w = 0;
      if (def.type === 'REGEN' && hpR < 0.5) w *= 3;
      if (def.type === 'ROAR') w = hpR < 0.35 ? 0 : hpR > 0.7 && !(Number(state.roarStacks) > 0) ? w * 2 : w;
      if (def.variant === 'allout') w = alive.length <= 1 ? w * 0.3 : w * (alive.length / 2);
      if (def.variant === 'sweep') w = alive.includes(currentDist) ? pressure[currentDist] >= top * 0.95 ? w * 2 : w : 0;
    }
    if (level >= 3) {
      if (def.type === 'CHARGE' && ai.lastType === 'ROAR') w *= 4;
      if (def.type === 'CHARGE' && (Number(ai.lowCount) || 0) >= 1) w *= 2;
      if (def.type === 'PIERCE_CHARGE' && (Number(ai.maxDef) || 0) >= 300) w *= 2;
    }
    return w === def.weight ? def : {
      ...def,
      weight: w
    };
  });
};
const chooseTacticsEnemyActionAi = (ent, currentDist, random = Math.random, state = {}, ai = {}) => {
  const level = Math.max(0, Math.min(3, Math.floor(Number(ai.level) || 0)));
  if (level < 1) return chooseEnemyAction(ent, currentDist, random, state);
  const intent = chooseEnemyAction(ent, currentDist, random, {
    ...state,
    definitions: tacticsEnemyAiDefinitions(ent, currentDist, state, ai)
  });
  if (intent && intent.type === 'MOVE' && Array.isArray(ai.pressure)) {
    const targetDist = tacticsEnemyAiBestDist(currentDist, ai.pressure);
    return {
      ...intent,
      targetDist,
      label: `移動: ${RANGE_LABELS[targetDist]}`
    };
  }
  return intent;
};
const enemyActionLabel = (ent, type) => type === 'ATTACK' ? ent?.normal || '通常攻撃' : type === 'CHARGE' ? '必殺技の準備をしている' : type === 'PIERCE_CHARGE' ? '貫通撃の構えをとっている' : type === 'SPECIAL' ? ent?.special || '必殺技！' : type === 'ROAR' ? '攻撃力を上げている' : type === 'REGEN' ? '傷を癒している' : '様子を見ている';
const enemyActionDisplayName = (ent, def) => {
  if (!def) return '';
  const named = ent && ent.actions && typeof ent.actions[def.id] === 'string' ? ent.actions[def.id].trim() : '';
  if (named) return named;
  if (def.id === 'pierceCharge') {
    const pierceName = ent && ent.actions && typeof ent.actions.pierce === 'string' ? ent.actions.pierce.trim() : '';
    if (pierceName) return `${pierceName}の構え`;
  }
  return def.type === 'MOVE' ? '間合い移動' : def.variant ? def.category : enemyActionLabel(ent, def.type);
};
const enemyActionNoticeLabel = def => def && (def.noticeLabel || def.category) || '';
const ENEMY_ACTION_ICONS = {
  ATTACK: '👊',
  CHARGE: '✨',
  SPECIAL: '🔥',
  WAIT: '⏳',
  MOVE: '🏃',
  ROAR: '📢',
  REGEN: '💚',
  PIERCE_CHARGE: '⚔️'
};
const TACTICS_VARIANT_ICONS = {
  sweep: '🌪️',
  rush: '💥',
  pierce: '🗡️',
  allout: '🌊'
};
const chooseEnemyAction = (ent, currentDist, random = Math.random, state = {}) => {
  const actions = enemyActionProbabilities(ent, currentDist, state),
    roll = random(),
    available = actions.filter(a => a.available);
  let cursor = roll;
  const selected = available.find(a => {
    cursor -= a.probability;
    return cursor < 0;
  }) || available[available.length - 1];
  if (!selected) return null;
  if (selected.type === 'MOVE') {
    const targets = RANGE_LABELS.map((_, i) => i).filter(i => i !== currentDist);
    const targetDist = targets[Math.min(targets.length - 1, Math.floor(random() * targets.length))];
    return {
      type: selected.type,
      value: 0,
      label: `移動: ${RANGE_LABELS[targetDist]}`,
      targetDist,
      icon: ENEMY_ACTION_ICONS.MOVE,
      notice: enemyActionNoticeLabel(selected),
      category: selected.category,
      actionId: selected.id
    };
  }
  if (selected.variant === 'sweep') {
    return {
      type: selected.type,
      variant: selected.variant,
      sweepDist: currentDist,
      value: Math.floor(ent.atk * selected.multiplier),
      missValue: Math.floor(ent.atk * (selected.missMultiplier ?? 1)),
      label: `${enemyActionDisplayName(ent, selected)}: ${RANGE_LABELS[currentDist]}`,
      icon: TACTICS_VARIANT_ICONS.sweep,
      notice: enemyActionNoticeLabel(selected),
      category: selected.category,
      actionId: selected.id
    };
  }
  if (selected.variant) {
    return {
      type: selected.type,
      variant: selected.variant,
      hits: Math.max(1, Math.floor(Number(selected.hits) || 1)),
      ...(selected.targetsAll ? {
        targetsAll: true
      } : {}),
      value: Math.floor(ent.atk * selected.multiplier),
      label: enemyActionDisplayName(ent, selected),
      icon: TACTICS_VARIANT_ICONS[selected.variant] || ENEMY_ACTION_ICONS[selected.type] || '⏳',
      notice: enemyActionNoticeLabel(selected),
      category: selected.category,
      actionId: selected.id
    };
  }
  return {
    type: selected.type,
    ...(selected.targetsAll ? {
      targetsAll: true
    } : {}),
    value: Math.floor(ent.atk * selected.multiplier),
    label: enemyActionDisplayName(ent, selected),
    icon: ENEMY_ACTION_ICONS[selected.type] || '⏳',
    notice: enemyActionNoticeLabel(selected),
    category: selected.category,
    actionId: selected.id
  };
};
const ICE_LOCK_MONSTER_IDS = Object.freeze(['Snegurochka', 'Undine', 'Yaobikuni']);
const isIceLockMonster = id => ICE_LOCK_MONSTER_IDS.includes(id);
const applyIceRulerAutoGutsRecovery = (currentRate, heroId, iceLockActive, heroDist, enemyDist) => isIceLockMonster(heroId) && iceLockActive && heroDist === enemyDist ? Math.min(1, currentRate + 0.5) : currentRate;
const LIFE_SOURCE_MONSTER_IDS = Object.freeze(['Yggdrasil', 'MelWhip']);
const LIFE_SOURCE_GUARD_TURNS = 5;
const LIFE_SOURCE_GUARD_MULT = 0.7;
const LIFE_SOURCE_GUTS_FROM_TURN = 6;
const LIFE_SOURCE_GUTS_EVERY = 3;
const LIFE_SOURCE_GUTS_RATE = 0.3;
const hasLifeSourceTrait = id => LIFE_SOURCE_MONSTER_IDS.includes(id);
const lifeSourceDamageMult = (heroId, turn) => hasLifeSourceTrait(heroId) && Number(turn) >= 1 && Number(turn) <= LIFE_SOURCE_GUARD_TURNS ? LIFE_SOURCE_GUARD_MULT : 1;
const lifeSourceGutsTurn = (heroId, turn) => hasLifeSourceTrait(heroId) && Number(turn) >= LIFE_SOURCE_GUTS_FROM_TURN && (Number(turn) - LIFE_SOURCE_GUTS_FROM_TURN) % LIFE_SOURCE_GUTS_EVERY === 0;
const LIFE_TREE_GUARD_REDUCTION = 0.3;
const LIFE_TREE_GUARD_EFFECTS = Object.freeze({
  Yggdrasil: Object.freeze({
    name: '大樹の加護',
    taken: 0.3,
    guts: 0.2,
    hp: 0,
    cookie: 0,
    atkStack: 0
  }),
  MelWhip: Object.freeze({
    name: '大樹の加護',
    taken: 0.3,
    guts: 0.2,
    hp: 0,
    cookie: 0,
    atkStack: 0
  }),
  Melody: Object.freeze({
    name: 'ピンク音符の加護',
    taken: 0.25,
    guts: 0.2,
    hp: 0.15,
    cookie: 1,
    atkStack: 0
  }),
  Kuromy: Object.freeze({
    name: 'メロディ・ボゥの旋律',
    taken: 0.15,
    guts: 0.2,
    hp: 0,
    cookie: 0,
    atkStack: 0.05
  })
});
const LIFE_TREE_GUARD_NAMES = Object.freeze(Object.fromEntries(Object.entries(LIFE_TREE_GUARD_EFFECTS).map(([id, e]) => [id, e.name])));
const isLifeTreeGuardCard = card => !!card && card.type === 'unique' && Object.prototype.hasOwnProperty.call(LIFE_TREE_GUARD_EFFECTS, card.monId);
const lifeTreeGuardNameOf = monId => LIFE_TREE_GUARD_NAMES[monId] || '大樹の加護';
const lifeTreeGuardEffectOf = monId => LIFE_TREE_GUARD_EFFECTS[monId] || LIFE_TREE_GUARD_EFFECTS.Yggdrasil;
const lifeTreeGuardMult = (effMul = 1, monId = 'Yggdrasil') => 1 - lifeTreeGuardEffectOf(monId).taken * (Number.isFinite(Number(effMul)) ? Number(effMul) : 1);
const bowAtkMultOf = n => 1 + LIFE_TREE_GUARD_EFFECTS.Kuromy.atkStack * Math.max(0, Math.floor(Number(n) || 0));
const TRICK_START_MONSTER_IDS = Object.freeze(['Ghost', 'Spooky']);
const TRICK_START_EVERY = 3;
const TRICK_START_CHANCE = 0.5;
const TRICK_START_ATK_RATE = 0.2;
const TRICK_START_DEF_RATE = 0.2;
const TRICK_START_REGEN_RATE = 0.05;
const TRICK_START_KEYS = Object.freeze(['atk', 'def', 'regen']);
const hasTrickStartTrait = id => TRICK_START_MONSTER_IDS.includes(id);
const trickStartRollTurn = turn => Number.isInteger(Number(turn)) && Number(turn) >= 1 && (Number(turn) - 1) % TRICK_START_EVERY === 0;
const trickStartStacksOf = stacks => ({
  atk: Math.max(0, Math.floor(Number(stacks?.atk) || 0)),
  def: Math.max(0, Math.floor(Number(stacks?.def) || 0)),
  regen: Math.max(0, Math.floor(Number(stacks?.regen) || 0))
});
const rollTrickStart = (stacks, rnd = Math.random) => {
  const before = trickStartStacksOf(stacks);
  const gained = {
    atk: 0,
    def: 0,
    regen: 0
  };
  TRICK_START_KEYS.forEach(key => {
    if (rnd() < TRICK_START_CHANCE) gained[key] = 1;
  });
  return {
    stacks: {
      atk: before.atk + gained.atk,
      def: before.def + gained.def,
      regen: before.regen + gained.regen
    },
    gained
  };
};
const trickStartAtkMult = stacks => 1 + TRICK_START_ATK_RATE * trickStartStacksOf(stacks).atk;
const trickStartDefMult = stacks => 1 + TRICK_START_DEF_RATE * trickStartStacksOf(stacks).def;
const trickStartRegenRate = stacks => TRICK_START_REGEN_RATE * trickStartStacksOf(stacks).regen;
const trickStartGutsRefund = paidCost => Math.floor(Math.max(0, Number(paidCost) || 0) / 2);
const trickStartGainText = gained => {
  const parts = [];
  if (gained?.atk) parts.push(`ちから+${Math.round(TRICK_START_ATK_RATE * 100)}%`);
  if (gained?.def) parts.push(`丈夫さ+${Math.round(TRICK_START_DEF_RATE * 100)}%`);
  if (gained?.regen) parts.push(`毎ターン回復+${Math.round(TRICK_START_REGEN_RATE * 100)}%`);
  return parts.join('・');
};
const SWEET_STACK_MAX = 10;
const SWEET_STACK_TRAITS = Object.freeze({
  Melody: Object.freeze({
    kind: 'cookie',
    icon: '🍪',
    label: 'クッキー',
    trait: 'メロディの手作りクッキー'
  }),
  Kuromy: Object.freeze({
    kind: 'note',
    icon: '🎵',
    label: '黒音符',
    trait: 'クロミノート'
  })
});
const COOKIE_HP_REGEN_FROM = 2,
  COOKIE_HP_REGEN = 0.05;
const COOKIE_GUTS_REGEN_FROM = 4,
  COOKIE_GUTS_REGEN = 0.05;
const COOKIE_TAKEN_FROM = 7,
  COOKIE_TAKEN_CUT = 0.15;
const COOKIE_DMG_FROM = 10,
  COOKIE_DMG_UP = 0.15;
const BLACK_NOTE_DMG_PER = 0.03;
const BLACK_NOTE_CRIT_FROM = 5,
  BLACK_NOTE_CRIT_ADD = 0.1;
const BLACK_NOTE_COMBO_FROM = 10,
  BLACK_NOTE_COMBO_RATE = 0.15;
const BATTLE_STACK_MARKS = Object.freeze({
  cookie: Object.freeze({
    mark: '🍪',
    img: '',
    label: 'クッキー',
    showZero: true
  }),
  note: Object.freeze({
    mark: '🎵',
    img: '',
    label: '黒音符',
    showZero: true
  }),
  bow: Object.freeze({
    mark: '🎀',
    img: '',
    label: '旋律'
  }),
  kenshi: Object.freeze({
    mark: '💥',
    img: '',
    label: '連撃パワー'
  }),
  trickAtk: Object.freeze({
    mark: '💪',
    img: '',
    label: 'トリック(ちから)'
  }),
  trickDef: Object.freeze({
    mark: '🛡️',
    img: '',
    label: 'トリック(丈夫さ)'
  }),
  trickRegen: Object.freeze({
    mark: '💚',
    img: '',
    label: 'トリック(回復)'
  }),
  fateCombo: Object.freeze({
    mark: '🎲',
    img: '',
    label: '運命(連撃)'
  }),
  fateAtk: Object.freeze({
    mark: '🪙',
    img: '',
    label: '運命(ちから)'
  }),
  exTurns: Object.freeze({
    mark: '⏳',
    img: '',
    label: 'EXの残りターン',
    unit: 'T'
  }),
  avoid: Object.freeze({
    mark: '👻',
    img: '',
    label: '完全回避の残り'
  }),
  konjo: Object.freeze({
    mark: '🔥',
    img: '',
    label: '根性の残り'
  }),
  aquaPrison: Object.freeze({
    mark: '💧',
    img: '',
    label: '水牢'
  }),
  aquaFreeze: Object.freeze({
    mark: '❄️',
    img: '',
    label: '氷結'
  }),
  roar: Object.freeze({
    mark: '📢',
    img: '',
    label: '咆哮'
  }),
  kusabi: Object.freeze({
    mark: '🔻',
    img: '',
    label: '楔'
  }),
  dreamPain: Object.freeze({
    mark: '💤',
    img: '',
    label: 'ドリームペイン',
    unit: 'T'
  }),
  rengoku: Object.freeze({
    mark: '♨️',
    img: '',
    label: '煉獄'
  }),
  kagero: Object.freeze({
    mark: '🌫️',
    img: '',
    label: '陽炎の完全回避'
  }),
  kitsunebi: Object.freeze({
    mark: '🦊',
    img: '',
    label: '狐火'
  }),
  ouse: Object.freeze({
    mark: '🎐',
    img: '',
    label: '逢瀬'
  }),
  hoshiai: Object.freeze({
    mark: '🌌',
    img: '',
    label: '星合の刻',
    unit: 'T'
  }),
  reikon: Object.freeze({
    mark: '🕯️',
    img: '',
    label: '霊魂',
    unit: 'T'
  })
});
const BATTLE_MONSTER_FX = Object.freeze({
  avoidClone: Object.freeze({
    max: 2,
    opacity: 0.5
  }),
  present: Object.freeze({
    mark: '🎁',
    img: '',
    jackpotMark: '✨',
    inner: Object.freeze({
      dmg: '⚔️',
      taken: '🛡️',
      combo: '💫',
      heal: '💖',
      guts: '⚡',
      crit: '🎯'
    })
  }),
  swordStyle: Object.freeze({
    sword: '🗡️',
    shield: '🗡️🛡️',
    dual: '⚔️'
  }),
  aura: Object.freeze({
    Mocchi: Object.freeze({
      mark: '🔥',
      color: '#facc15'
    }),
    Mitarashi: Object.freeze({
      mark: '🐉',
      color: '#22d3ee'
    })
  }),
  glove: Object.freeze({
    mark: '🥊',
    max: 3
  }),
  spotlight: Object.freeze({
    color: '#fde68a',
    minOpacity: 0.2,
    maxOpacity: 0.85
  }),
  afterimage: Object.freeze({
    max: 3,
    color: '#ef4444'
  }),
  thunder: Object.freeze({
    mark: '⚡',
    max: 5,
    color: '#facc15'
  }),
  scatter: Object.freeze({
    Eiki: Object.freeze({
      kind: 'petals',
      marks: Object.freeze(['🌸', '🌸', '🌸'])
    }),
    Pixie: Object.freeze({
      kind: 'orbit',
      marks: Object.freeze(['✨', '⭐', '✨'])
    }),
    Iblis: Object.freeze({
      kind: 'feathers',
      marks: Object.freeze(['🪶', '🪶', '🪶'])
    }),
    Ark: Object.freeze({
      kind: 'ring',
      marks: Object.freeze([]),
      color: '#fbbf24'
    }),
    MelWhip: Object.freeze({
      kind: 'sweets',
      marks: Object.freeze(['🍬', '🍰', '🍭'])
    })
  }),
  leafShield: Object.freeze({
    mark: '🍃',
    max: 3
  }),
  overlay: Object.freeze({
    Suezo: Object.freeze({
      kind: 'beam',
      mark: '👁️',
      color: '#38bdf8'
    }),
    Golem: Object.freeze({
      kind: 'crack',
      mark: '👊',
      color: '#ef4444'
    }),
    Oboro: Object.freeze({
      kind: 'mist',
      mark: '',
      color: '#e2e8f0'
    }),
    Yaobikuni: Object.freeze({
      kind: 'clock',
      mark: '⏱️',
      color: '#93c5fd'
    })
  }),
  coverFilm: Object.freeze({
    mark: '🛡️',
    color: '#a5b4fc'
  }),
  sprout: Object.freeze({
    mark: '🌱',
    n: 3
  }),
  pandoraBox: Object.freeze({
    mark: '📦',
    lid: '🟪',
    angles: Object.freeze({
      3: 0,
      2: -25,
      1: -60
    })
  }),
  springRing: Object.freeze({
    color: '#38bdf8'
  }),
  cookiePile: Object.freeze({
    mark: '🍪',
    perMark: 4,
    max: 3
  }),
  noteStaff: Object.freeze({
    mark: '🎵',
    perMark: 2,
    max: 5
  }),
  coinSpin: Object.freeze({
    mark: '🪙',
    max: 3
  })
});
const BATTLE_STACK_MARK_ORDER = Object.freeze(Object.keys(BATTLE_STACK_MARKS));
const battleStackMarkItems = counts => BATTLE_STACK_MARK_ORDER.filter(kind => counts && Object.prototype.hasOwnProperty.call(counts, kind)).map(kind => ({
  kind,
  count: Math.max(0, Math.floor(Number(counts[kind]) || 0)),
  ...BATTLE_STACK_MARKS[kind]
})).filter(it => it.count > 0);
const sweetStackTraitOf = id => id && Object.prototype.hasOwnProperty.call(SWEET_STACK_TRAITS, id) ? SWEET_STACK_TRAITS[id] : null;
const sweetStackCountOf = n => Math.min(SWEET_STACK_MAX, Math.max(0, Math.floor(Number(n) || 0)));
const sweetStackGainOf = (ownerId, actorId, card, hit = false) => {
  const trait = sweetStackTraitOf(ownerId);
  if (!trait || !card || ownerId !== actorId) return 0;
  if (trait.kind === 'cookie') return 1;
  if (trait.kind === 'note') return hit ? card.type === 'unique' ? 2 : 1 : 0;
  return 0;
};
const collabOfMonster = monId => monId && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[monId] ? ALL_PLAYER_MONSTERS[monId].collab || null : null;
const isSanrioCollabSkill = card => !!card && collabOfMonster(card.originMonId || card.monId) === 'sanrio';
const addSweetStack = (n, gain) => sweetStackCountOf(sweetStackCountOf(n) + Math.max(0, Math.floor(Number(gain) || 0)));
const cookieEffectOf = n => {
  const c = sweetStackCountOf(n);
  return {
    hpRegen: c >= COOKIE_HP_REGEN_FROM ? COOKIE_HP_REGEN : 0,
    gutsRegen: c >= COOKIE_GUTS_REGEN_FROM ? COOKIE_GUTS_REGEN : 0,
    takenMult: c >= COOKIE_TAKEN_FROM ? 1 - COOKIE_TAKEN_CUT : 1,
    dmgMult: c >= COOKIE_DMG_FROM ? 1 + COOKIE_DMG_UP : 1
  };
};
const blackNoteEffectOf = n => {
  const c = sweetStackCountOf(n);
  return {
    dmgMult: 1 + BLACK_NOTE_DMG_PER * c,
    critAdd: c >= BLACK_NOTE_CRIT_FROM ? BLACK_NOTE_CRIT_ADD : 0,
    combo: c >= BLACK_NOTE_COMBO_FROM ? {
      count: 1,
      rate: BLACK_NOTE_COMBO_RATE,
      label: '黒音符の連撃'
    } : null
  };
};
const withBlackNoteCombo = (exCombos, combo, extra = null) => {
  const add = [combo, ...(Array.isArray(extra) ? extra : [extra])].filter(Boolean);
  if (!add.length) return exCombos;
  return [...(Array.isArray(exCombos) ? exCombos : [exCombos]).filter(Boolean), ...add];
};
const KUSABI_TRAIT_MONSTER_IDS = Object.freeze(['Illumine', 'Dreamy']);
const KUSABI_MAX = 6;
const KUSABI_MAX_EX = 12;
const KUSABI_COMBO_RATE = 0.15;
const KUSABI_EVASION_PER = 15;
const SELENE_CHASER_MONSTER_ID = 'Illumine';
const SELENE_CHASER_COMBO_RATE = 0.05;
const SELENE_CHASER_COMBO_DMG = 0.01;
const DREAM_PAIN_MONSTER_ID = 'Dreamy';
const DREAM_PAIN_TURNS = 3;
const DREAM_PAIN_BASE = 0.4,
  DREAM_PAIN_PER = 0.4;
const hasKusabiTrait = id => !!id && KUSABI_TRAIT_MONSTER_IDS.includes(id);
const kusabiCountOf = (n, max = KUSABI_MAX) => Math.min(max, Math.max(0, Math.floor(Number(n) || 0)));
const kusabiComboOf = n => {
  const c = kusabiCountOf(n, KUSABI_MAX_EX);
  return c > 0 ? {
    count: c,
    rate: KUSABI_COMBO_RATE,
    label: '楔の連撃'
  } : null;
};
const kusabiEvasionOf = n => KUSABI_EVASION_PER * kusabiCountOf(n, KUSABI_MAX_EX);
const seleneChaserOf = n => {
  const k = kusabiCountOf(n, KUSABI_MAX_EX) + 1;
  return {
    combo: {
      count: k,
      rate: SELENE_CHASER_COMBO_RATE,
      label: 'セレーネチェイサー'
    },
    comboDmgAdd: SELENE_CHASER_COMBO_DMG * k
  };
};
const dreamPainTakenOf = n => DREAM_PAIN_BASE + DREAM_PAIN_PER * kusabiCountOf(n, KUSABI_MAX_EX);
const dreamPainOf = v => ({
  wait: Math.max(0, Math.floor(Number(v?.wait) || 0)),
  turns: Math.max(0, Math.floor(Number(v?.turns) || 0)),
  bonus: Math.max(0, Number(v?.bonus) || 0)
});
const startDreamPain = n => ({
  wait: 1,
  turns: DREAM_PAIN_TURNS,
  bonus: dreamPainTakenOf(n)
});
const tickDreamPain = v => {
  const d = dreamPainOf(v);
  if (d.wait > 0) return {
    ...d,
    wait: d.wait - 1
  };
  return d.turns > 1 ? {
    ...d,
    turns: d.turns - 1
  } : {
    wait: 0,
    turns: 0,
    bonus: 0
  };
};
const dreamPainTakenBonus = v => {
  const d = dreamPainOf(v);
  return d.wait === 0 && d.turns > 0 ? d.bonus : 0;
};
const kusabiEffectText = (n, max = KUSABI_MAX) => {
  const c = kusabiCountOf(n, max);
  return c > 0 ? `楔${c}/${max} 連撃15%×${c}・回避+${kusabiEvasionOf(c)}%` : '';
};
const KYUBI_MONSTER_ID = 'Kyubi',
  ORIHIME_MONSTER_ID = 'Orihime';
const KYUBI_PHASES = Object.freeze([Object.freeze({
  id: 'rengoku',
  slot: 0,
  name: '煉獄ノ相'
}), Object.freeze({
  id: 'tensho',
  slot: 1,
  name: '天翔ノ相'
}), Object.freeze({
  id: 'kagero',
  slot: 2,
  name: '陽炎ノ相'
}), Object.freeze({
  id: 'sakuretsu',
  slot: 3,
  name: '炸裂ノ相'
})]);
const KYUBI_SAKURETSU_COMBO = 0.4;
const KYUBI_KAGERO_WAIT = 3;
const KYUBI_TENSHO = Object.freeze({
  combo: 0.2,
  dmg: 0.15,
  crit: 0.2
});
const KYUBI_RENGOKU_MAX = 10,
  KYUBI_RENGOKU_PER = 0.05;
const KYUBI_RENGOKU_GUTS_PER = 0.003,
  KYUBI_RENGOKU_GUTS_CAP = 0.2;
const kyubiPhaseOfSlot = slot => KYUBI_PHASES.find(p => p.slot === Math.floor(Number(slot))) || null;
const kyubiRengokuOf = n => Math.min(KYUBI_RENGOKU_MAX, Math.max(0, Math.floor(Number(n) || 0)));
const kyubiPhaseEffectOf = (phaseId, opts = {}) => {
  const none = {
    dmgMult: 1,
    critAdd: 0,
    combo: null,
    evadeAfterAttack: false
  };
  if (phaseId === 'sakuretsu') return {
    ...none,
    combo: {
      count: 1,
      rate: KYUBI_SAKURETSU_COMBO,
      label: '炸裂ノ相'
    }
  };
  if (phaseId === 'kagero') return {
    ...none,
    evadeAfterAttack: true
  };
  if (phaseId === 'tensho') return {
    ...none,
    dmgMult: 1 + KYUBI_TENSHO.dmg,
    critAdd: KYUBI_TENSHO.crit,
    combo: {
      count: 1,
      rate: KYUBI_TENSHO.combo,
      label: '天翔ノ相'
    }
  };
  if (phaseId === 'rengoku') {
    const r = kyubiRengokuOf(opts.rengoku),
      guts = Math.max(0, Number(opts.skillGuts) || 0);
    return {
      ...none,
      dmgMult: 1 + Math.min(KYUBI_RENGOKU_GUTS_CAP, KYUBI_RENGOKU_GUTS_PER * guts),
      combo: r > 0 ? {
        count: 1,
        rate: KYUBI_RENGOKU_PER * r,
        label: '煉獄ノ相'
      } : null
    };
  }
  return none;
};
const kageroOf = v => ({
  ready: !!v?.ready,
  wait: Math.max(0, Math.floor(Number(v?.wait) || 0))
});
const kageroAfterAttack = v => {
  const k = kageroOf(v);
  return k.wait === 0 ? {
    ...k,
    ready: true
  } : k;
};
const kageroUseEvade = v => {
  const k = kageroOf(v);
  return k.ready ? {
    ready: false,
    wait: KYUBI_KAGERO_WAIT
  } : k;
};
const tickKagero = v => {
  const k = kageroOf(v);
  return {
    ...k,
    wait: Math.max(0, k.wait - 1)
  };
};
const KITSUNEBI_MAX = 5,
  KITSUNEBI_REGEN_TURNS = 3,
  KITSUNEBI_BUFF_TURNS = 3;
const KITSUNEBI_ATTACK_EXTRA = 0.1,
  KITSUNEBI_GUARD_CUT = 0.2,
  KITSUNEBI_ASSIST_GUTS = 0.05,
  KITSUNEBI_SHIELD_CUT = 0.5;
const KITSUNEBI_BUFF_DMG_PER = 0.04,
  KITSUNEBI_BUFF_TAKEN_PER = 0.03;
const kitsunebiOf = v => ({
  active: !!v?.active,
  fires: Math.min(KITSUNEBI_MAX, Math.max(0, Math.floor(Number(v?.fires) || 0))),
  regen: Math.max(0, Math.floor(Number(v?.regen) || 0)),
  buffTurns: Math.max(0, Math.floor(Number(v?.buffTurns) || 0))
});
const useKitsunebi = v => ({
  ...kitsunebiOf(v),
  active: true,
  fires: KITSUNEBI_MAX,
  regen: 0,
  buffTurns: KITSUNEBI_BUFF_TURNS
});
const tickKitsunebi = v => {
  const k = kitsunebiOf(v);
  if (!k.active) return k;
  const regen = k.fires < KITSUNEBI_MAX ? k.regen + 1 : 0,
    back = regen >= KITSUNEBI_REGEN_TURNS;
  return {
    ...k,
    fires: back ? k.fires + 1 : k.fires,
    regen: back ? 0 : regen,
    buffTurns: Math.max(0, k.buffTurns - 1)
  };
};
const kitsunebiOnHit = v => {
  const k = kitsunebiOf(v);
  return k.active && k.fires > 0 ? {
    next: {
      ...k,
      fires: k.fires - 1
    },
    takenMult: 1 - KITSUNEBI_SHIELD_CUT
  } : {
    next: k,
    takenMult: 1
  };
};
const kitsunebiEffectOf = (v, kind = 'attack') => {
  const k = kitsunebiOf(v),
    on = k.active && k.fires > 0,
    buff = k.active && k.buffTurns > 0;
  return {
    extraHit: on && kind === 'attack' ? KITSUNEBI_ATTACK_EXTRA : 0,
    guardCut: on && kind === 'guard' ? KITSUNEBI_GUARD_CUT : 0,
    assistGuts: on && kind === 'assist' ? KITSUNEBI_ASSIST_GUTS : 0,
    buffDmg: buff ? KITSUNEBI_BUFF_DMG_PER * k.fires : 0,
    buffTaken: buff ? KITSUNEBI_BUFF_TAKEN_PER * k.fires : 0
  };
};
const ORIHIME_BOND_TIERS = Object.freeze({
  1: Object.freeze({
    max: 5
  }),
  2: Object.freeze({
    max: 8
  }),
  3: Object.freeze({
    max: 12
  })
});
const orihimeDiffOf = (a, b) => {
  const d = Math.abs(Math.floor(Number(a)) - Math.floor(Number(b)));
  return d >= 1 && d <= 3 ? d : 0;
};
const orihimeAutoPartnerSlot = (slots, selfSlot) => {
  const self = Math.floor(Number(selfSlot));
  if (!Array.isArray(slots) || !Number.isInteger(self)) return null;
  const cands = [0, 1, 2, 3].filter(r => r !== self && slots[r]);
  cands.sort((x, y) => Math.abs(x - self) - Math.abs(y - self) || x - y);
  return cands.length ? cands[0] : null;
};
const ouseOf = (n, diff) => {
  const t = ORIHIME_BOND_TIERS[diff];
  return t ? Math.min(t.max, Math.max(0, Math.floor(Number(n) || 0))) : Math.max(0, Math.floor(Number(n) || 0));
};
const addOuse = (n, diff, sameKind, partnerUp = true) => sameKind && partnerUp && ORIHIME_BOND_TIERS[diff] ? ouseOf(Number(n) + 1, diff) : ouseOf(n, diff);
const orihimeBondEffectOf = (diff, n, partnerUp = true) => {
  const none = {
    dmgAdd: 0,
    takenCut: 0,
    share: false
  };
  if (!partnerUp || !ORIHIME_BOND_TIERS[diff]) return none;
  const c = ouseOf(n, diff);
  if (diff === 1) return {
    ...none,
    dmgAdd: 0.10 + 0.02 * c
  };
  if (diff === 2) return {
    ...none,
    takenCut: 0.10,
    dmgAdd: c >= 4 ? 0.02 * c : 0
  };
  return {
    dmgAdd: c >= 12 ? 0.40 : 0,
    takenCut: c >= 6 ? 0.15 : 0,
    share: true
  };
};
const shareOrihimeDamage = dmg => {
  const d = Math.max(0, Math.floor(Number(dmg) || 0));
  return [Math.ceil(d / 2), Math.floor(d / 2)];
};
const HOSHIAI_PER_TURN = 2;
const startHoshiai = (n, diff) => {
  const c = ouseOf(n, diff);
  return {
    turns: Math.min(5, 2 + Math.floor(c / 4)),
    rate: Math.min(0.5, 0.30 + 0.015 * c + (diff === 2 ? 0.05 : diff === 3 ? 0.10 : 0)),
    perTurn: HOSHIAI_PER_TURN
  };
};
const KOGARE_TURNS = 3,
  KOGARE_CHANCE = 0.25,
  KOGARE_ROLLS_PER_TURN = 2;
const rollKogare = (rollsLeft, rand) => {
  const left = Math.max(0, Math.floor(Number(rollsLeft) || 0));
  if (left <= 0) return {
    confused: false,
    rollsLeft: 0
  };
  const r = Number.isFinite(rand) ? rand : Math.random();
  return {
    confused: r < KOGARE_CHANCE,
    rollsLeft: left - 1
  };
};
const REIKON_MONSTER_IDS = Object.freeze([KYUBI_MONSTER_ID, ORIHIME_MONSTER_ID]);
const REIKON_TURNS = 3,
  REIKON_GUTS_MULT = 0.7,
  REIKON_EVASION_UP = 10;
const hasReikon = id => !!id && REIKON_MONSTER_IDS.includes(id);
const reikonOf = v => ({
  wait: Math.max(0, Math.floor(Number(v?.wait) || 0)),
  turns: Math.max(0, Math.floor(Number(v?.turns) || 0))
});
const startReikon = () => ({
  wait: 1,
  turns: REIKON_TURNS
});
const tickReikon = v => {
  const r = reikonOf(v);
  if (r.wait > 0) return {
    ...r,
    wait: r.wait - 1
  };
  return r.turns > 1 ? {
    ...r,
    turns: r.turns - 1
  } : {
    wait: 0,
    turns: 0
  };
};
const reikonActive = v => {
  const r = reikonOf(v);
  return r.wait === 0 && r.turns > 0;
};
const reikonGutsMult = v => reikonActive(v) ? REIKON_GUTS_MULT : 1;
const reikonEvasionUp = v => reikonActive(v) ? REIKON_EVASION_UP : 0;
const sweetStackEffectText = (id, n) => {
  const trait = sweetStackTraitOf(id);
  if (!trait) return '';
  const pct = v => Math.round(v * 100);
  if (trait.kind === 'cookie') {
    const e = cookieEffectOf(n),
      parts = [];
    if (e.hpRegen > 0) parts.push(`毎ターン ライフ回復+${pct(e.hpRegen)}%`);
    if (e.gutsRegen > 0) parts.push(`ガッツ回復+${pct(e.gutsRegen)}%`);
    if (e.takenMult < 1) parts.push(`被ダメージ-${pct(1 - e.takenMult)}%`);
    if (e.dmgMult > 1) parts.push(`与ダメージ+${pct(e.dmgMult - 1)}%`);
    return parts.length ? `味方全体: ${parts.join('・')}` : `${COOKIE_HP_REGEN_FROM}個から効きはじめる`;
  }
  const e = blackNoteEffectOf(n),
    parts = [];
  if (e.dmgMult > 1) parts.push(`与ダメージ+${pct(e.dmgMult - 1)}%`);
  if (e.critAdd > 0) parts.push(`会心率+${pct(e.critAdd)}%`);
  if (e.combo) parts.push(`${pct(e.combo.rate)}%の連撃`);
  return parts.length ? `クロミーの攻撃: ${parts.join('・')}` : '攻撃を当てると貯まる';
};
const FATE_COIN_MONSTER_ID = 'Ghost';
const FATE_WHEEL_MONSTER_ID = 'Spooky';
const FATE_COIN_HEADS_MULT = 4;
const FATE_COIN_TAILS_MULT = 0.5;
const FATE_COMBO_RATE = 0.1;
const FATE_COIN_GUTS_RATE = 0.2;
const FATE_WHEEL_ATK_RATE = 0.15;
const FATE_WHEEL_DEBUFF_RATE = 0.3;
const FATE_WHEEL_DEBUFF_TURNS = 2;
const FATE_WHEEL_OUTCOMES = Object.freeze([Object.freeze({
  id: 'enemyAtkDown',
  label: '敵の与ダメ−30%(2ターン)'
}), Object.freeze({
  id: 'enemyTakenUp',
  label: '敵の被ダメ+30%(2ターン)'
}), Object.freeze({
  id: 'dmg3',
  label: 'ダメージ3倍',
  dmgMult: 3
}), Object.freeze({
  id: 'dmg2',
  label: 'ダメージ2倍',
  dmgMult: 2
}), Object.freeze({
  id: 'combo',
  label: '連撃+10%'
}), Object.freeze({
  id: 'atk',
  label: 'ちから+15%'
})]);
const rollFateCoin = (rnd = Math.random, bonusPoints = 0) => rnd() < 0.5 + Math.max(0, Math.min(25, Number(bonusPoints) || 0)) / 100 ? 'heads' : 'tails';
const fateCoinDmgMult = side => side === 'heads' ? FATE_COIN_HEADS_MULT : FATE_COIN_TAILS_MULT;
const rollFateWheel = (rnd = Math.random, bonusPoints = 0) => {
  const bonus = Math.max(0, Math.min(25, Number(bonusPoints) || 0)) / 100;
  if (bonus > 0 && rnd() < bonus) return FATE_WHEEL_OUTCOMES.find(o => o.id === 'dmg3');
  return FATE_WHEEL_OUTCOMES[Math.min(FATE_WHEEL_OUTCOMES.length - 1, Math.max(0, Math.floor(rnd() * FATE_WHEEL_OUTCOMES.length)))];
};
const fateCount = v => Math.max(0, Math.floor(Number(v) || 0));
const fateSlotStacksOf = (fateStacks, slotIdx) => {
  const raw = fateStacks && typeof fateStacks === 'object' && fateStacks.bySlot && typeof fateStacks.bySlot === 'object' ? fateStacks.bySlot[String(slotIdx)] : null;
  return {
    combo: fateCount(raw?.combo),
    atk: fateCount(raw?.atk)
  };
};
const withFateSlotStack = (fateStacks, slotIdx, key) => {
  const base = fateStacks && typeof fateStacks === 'object' ? fateStacks : {};
  const bySlot = base.bySlot && typeof base.bySlot === 'object' ? base.bySlot : {};
  const cur = fateSlotStacksOf(base, slotIdx);
  return {
    ...base,
    bySlot: {
      ...bySlot,
      [String(slotIdx)]: {
        ...cur,
        [key]: cur[key] + 1
      }
    }
  };
};
const withFateCoinGuts = fateStacks => {
  const base = fateStacks && typeof fateStacks === 'object' ? fateStacks : {};
  return {
    ...base,
    coinGuts: fateCount(base.coinGuts) + 1
  };
};
const fateComboOf = (fateStacks, slotIdx) => {
  const n = Number.isInteger(slotIdx) ? fateSlotStacksOf(fateStacks, slotIdx).combo : 0;
  return n > 0 ? {
    count: 1,
    rate: FATE_COMBO_RATE * n,
    label: '運命の連撃'
  } : null;
};
const withFateCombo = (exCombos, fateStacks, slotIdx) => {
  const fate = fateComboOf(fateStacks, slotIdx);
  if (!fate) return exCombos;
  const list = (Array.isArray(exCombos) ? exCombos : [exCombos]).filter(Boolean);
  return [...list, fate];
};
const fateAtkMult = (fateStacks, slotIdx) => 1 + FATE_WHEEL_ATK_RATE * (Number.isInteger(slotIdx) ? fateSlotStacksOf(fateStacks, slotIdx).atk : 0);
const fateCoinGutsMult = fateStacks => 1 + FATE_COIN_GUTS_RATE * fateCount(fateStacks?.coinGuts);
const fateWheelDebuffOf = debuff => ({
  atkDown: fateCount(debuff?.atkDown),
  takenUp: fateCount(debuff?.takenUp)
});
const fateWheelEnemyAtkMult = debuff => fateWheelDebuffOf(debuff).atkDown > 0 ? 1 - FATE_WHEEL_DEBUFF_RATE : 1;
const fateWheelEnemyTakenBonus = debuff => fateWheelDebuffOf(debuff).takenUp > 0 ? FATE_WHEEL_DEBUFF_RATE : 0;
const tickFateWheelDebuff = debuff => {
  const d = fateWheelDebuffOf(debuff);
  return {
    atkDown: Math.max(0, d.atkDown - 1),
    takenUp: Math.max(0, d.takenUp - 1)
  };
};
const createBattleEnemy = (wave, difficulty, forcedEnemyKey = null, powerOverride = null, enemyTurnMultiplier = 1, options = {}) => {
  const tacticsEnemies = typeof isTacticsMode === 'function' && isTacticsMode(options && options.mode) && typeof TACTICS_ENEMY_SEQUENCE !== 'undefined';
  const sequence = tacticsEnemies ? TACTICS_ENEMY_SEQUENCE : ENEMY_SEQUENCE;
  const enemyKey = forcedEnemyKey || sequence[wave - 1];
  const base = (tacticsEnemies ? TACTICS_ENEMY_DATA[enemyKey] : null) || ENEMY_DATA[enemyKey] || (typeof TACTICS_ENEMY_DATA !== 'undefined' ? TACTICS_ENEMY_DATA[enemyKey] : null);
  const safeDifficulty = normalizeBattleDifficulty(difficulty);
  const hasPowerOverride = powerOverride !== null && powerOverride !== undefined && Number.isFinite(Number(powerOverride));
  const mod = hasPowerOverride ? Number(powerOverride) : QUICK_DIFFICULTY_SETTINGS[safeDifficulty].power;
  const baseHp = Number.isFinite(Number(base?.baseHp)) ? Math.max(1, Number(base.baseHp)) : 1;
  const baseAtk = Number.isFinite(Number(base?.baseAtk)) ? Math.max(0, Number(base.baseAtk)) : 0;
  return {
    ...(base || {}),
    id: enemyKey || `missing-wave-${wave}`,
    difficulty: safeDifficulty,
    name: base?.name || '敵データ未設定',
    imgUrl: base?.imgUrl || '',
    emoji: base?.emoji || '❓',
    hp: Math.floor(baseHp * mod * enemyTurnMultiplier),
    maxHp: Math.floor(baseHp * mod * enemyTurnMultiplier),
    atk: Math.floor(baseAtk * mod * enemyTurnMultiplier),
    ...(options && Number.isFinite(options.actionCount) ? {
      actionCount: Math.floor(options.actionCount)
    } : {})
  };
};
const collectBondRankingEntries = rankingPool => {
  const byIndividual = new Map();
  Object.values(rankingPool || {}).forEach(rows => (rows || []).forEach(record => {
    const userName = record?.userName || '名無しのブリーダー';
    (Array.isArray(record?.party) ? record.party : []).forEach(member => {
      const bondLevel = Number(member?.bondLevel);
      if (!member || !Number.isFinite(bondLevel) || bondLevel <= 0) return;
      const recordedMonsterId = member.baseId || member.monsterId || member.id || null;
      const monsterId = recordedMonsterId || Object.keys(ALL_PLAYER_MONSTERS).find(id => ALL_PLAYER_MONSTERS[id]?.name === member.name) || null;
      const monName = ALL_PLAYER_MONSTERS[monsterId]?.name || member.name || null;
      if (!monName) return;
      const individualId = member.masuId != null && String(member.masuId) !== '' ? `masu:${String(member.masuId)}` : `legacy:${monsterId || monName}`;
      const key = `${userName}\u0000${individualId}`;
      const entry = {
        userName,
        breederId: record.breederId ?? null,
        icon: record.icon,
        profileFrame: record.profileFrame ?? null,
        monName,
        bondLevel,
        imgUrl: ALL_PLAYER_MONSTERS[monsterId]?.iconUrl || member.imgUrl || null,
        emoji: member.emoji || ALL_PLAYER_MONSTERS[monsterId]?.emoji || null,
        masuId: member.masuId ?? null,
        monsterId,
        detail: member.detail ?? null,
        colors: Array.isArray(member.colors) ? member.colors : []
      };
      const current = byIndividual.get(key);
      if (!current) byIndividual.set(key, entry);else byIndividual.set(key, {
        ...(bondLevel > current.bondLevel ? entry : current),
        bondLevel: Math.max(current.bondLevel, bondLevel)
      });
    });
  }));
  const entries = [...byIndividual.values()];
  const speciesKey = e => `${e.userName}\u0000${e.monsterId || e.monName}`;
  const bestMasuOfSpecies = new Map();
  entries.forEach(e => {
    if (e.masuId == null || String(e.masuId) === '') return;
    const key = speciesKey(e);
    const current = bestMasuOfSpecies.get(key);
    if (!current || e.bondLevel > current.bondLevel) bestMasuOfSpecies.set(key, e);
  });
  const deduped = entries.filter(e => {
    if (e.masuId != null && String(e.masuId) !== '') return true;
    const owner = bestMasuOfSpecies.get(speciesKey(e));
    if (!owner) return true;
    if (e.bondLevel > owner.bondLevel) owner.bondLevel = e.bondLevel;
    return false;
  });
  return deduped.sort((a, b) => b.bondLevel - a.bondLevel || a.userName.localeCompare(b.userName, 'ja'));
};
const collectPowerRankingEntries = bondEntries => (Array.isArray(bondEntries) ? bondEntries : []).map(entry => {
  const power = Number(entry?.detail?.power);
  return entry && Number.isFinite(power) && power > 0 ? {
    ...entry,
    power: Math.round(power)
  } : null;
}).filter(Boolean).sort((a, b) => b.power - a.power || String(a.userName || '').localeCompare(String(b.userName || ''), 'ja'));
const rankingMonsterIdOf = member => {
  if (!member) return null;
  const recorded = member.baseId || member.monsterId || member.id;
  if (recorded && ALL_PLAYER_MONSTERS[recorded]) return recorded;
  return Object.keys(ALL_PLAYER_MONSTERS).find(id => ALL_PLAYER_MONSTERS[id]?.name === member.name) || null;
};
const rankingMemberLevel = member => {
  const level = Number(member?.bondLevel);
  return Number.isFinite(level) && level > 0 ? level : null;
};
const rankingMemberImage = member => {
  if (!member) return null;
  const base = ALL_PLAYER_MONSTERS[rankingMonsterIdOf(member)];
  return base?.iconUrl || member.imgUrl || null;
};
const splitRankingParty = entry => {
  if (!Array.isArray(entry?.party)) return {
    hero: null,
    allies: null
  };
  const members = entry.party.filter(Boolean);
  const roleHeroIndex = members.findIndex(member => member?.role === 'hero');
  if (roleHeroIndex >= 0) return {
    hero: members[roleHeroIndex],
    allies: members.filter((_, i) => i !== roleHeroIndex && members[i]?.role !== 'hero')
  };
  let heroIndex = entry?.heroMasuId != null ? members.findIndex(m => m?.masuId != null && String(m.masuId) === String(entry.heroMasuId)) : -1;
  if (heroIndex < 0) heroIndex = members.findIndex(member => member?.name === entry?.hero);
  if (heroIndex < 0) return {
    hero: null,
    allies: null
  };
  return {
    hero: members[heroIndex],
    allies: members.filter((_, i) => i !== heroIndex)
  };
};
const HERO_CARD_BONUS_MONSTER_IDS = Object.freeze(['Ham', 'KenshiMocchi']);
const heroCardBonusOf = heroId => HERO_CARD_BONUS_MONSTER_IDS.includes(heroId) ? 1 : 0;
const ATTACK_COMBO_RULES = Object.freeze({
  zanHero: 0.3,
  zanUnique: 0.2,
  eikiHero: Object.freeze([0.1, 0.1]),
  eikiHeroUnique: 0.3,
  eikiUnique: Object.freeze([0.15, 0.15]),
  pandoraSplitNormal: 0.5,
  pandoraUnique: 1.0,
  kenshiSplitNormal: 0.5,
  kenshiHeroUnique: Object.freeze([0.1, 0.1, 0.1]),
  kenshiUnique: Object.freeze([0.2, 0.2]),
  kenshiExtraCombo: 0.1,
  atonement: 0.2
});
const KENSHI_COMBO_POWER_MAX = 3;
const UNIQUE_BOOST_EXTRA_COMBO_RATE = 0.1;
const buildAttackHits = ({
  d,
  card,
  attackerId,
  heroId,
  traitOwnerId = heroId,
  comboDmgBonus = 0,
  critDmgBonus = 0,
  guaranteedCrit = false,
  rollCrit = () => false,
  globalComboRate = 0,
  mainCanCrit = true,
  kenshiExtraCombos = 0,
  comboFinalMultiplier = 1,
  swordSkill = true,
  hitRepeat = 1,
  exCombos = null,
  critDmgMult = 1,
  boostExtraCombos = 0
}) => {
  const hits = [];
  const critMult = 1.5 + critDmgBonus;
  const critMultFinal = critMult * (critDmgMult > 0 ? critDmgMult : 1);
  const isUniqueOf = id => card.type === 'unique' && card.monId === id;
  const pandoraSplitNormal = heroId === 'Pandora' && attackerId === 'Pandora' && ['atk', 'range_atk'].includes(card.type);
  const kenshiHero = heroId === 'KenshiMocchi' && attackerId === 'KenshiMocchi';
  const kenshiSplitNormal = kenshiHero && ['atk', 'range_atk'].includes(card.type);
  const mainBase = pandoraSplitNormal ? Math.floor(d * 0.5) : kenshiSplitNormal ? d - Math.floor(d * 0.5) : d;
  const mainCrit = mainCanCrit && (guaranteedCrit || rollCrit());
  hits.push({
    kind: 'main',
    crit: mainCrit,
    dmg: mainCrit ? Math.floor(mainBase * critMultFinal) : mainBase,
    skillName: null,
    noAnim: false
  });
  const combo = (rate, skillName = '連撃', noAnim = false) => {
    const base = Math.floor(d * rate);
    if (base <= 0) return;
    const crit = guaranteedCrit || rollCrit();
    const beforeSoulFinal = crit ? Math.floor(base * critMultFinal) : base;
    const safeComboFinalMultiplier = Math.max(0, Number(comboFinalMultiplier) || 0);
    hits.push({
      kind: 'combo',
      crit,
      dmg: Math.floor(beforeSoulFinal * safeComboFinalMultiplier),
      skillName,
      noAnim
    });
  };
  if (traitOwnerId === 'Zan' && attackerId === 'Zan') combo(ATTACK_COMBO_RULES.zanHero + comboDmgBonus);
  if (isUniqueOf('Zan')) combo(ATTACK_COMBO_RULES.zanUnique + comboDmgBonus);
  if (heroId === 'Eiki' && attackerId === 'Eiki') {
    for (const rate of ATTACK_COMBO_RULES.eikiHero) combo(rate + comboDmgBonus);
    if (isUniqueOf('Eiki')) combo(ATTACK_COMBO_RULES.eikiHeroUnique + comboDmgBonus);
  }
  if (isUniqueOf('Eiki')) for (const rate of ATTACK_COMBO_RULES.eikiUnique) combo(rate + comboDmgBonus);
  if (pandoraSplitNormal) combo(ATTACK_COMBO_RULES.pandoraSplitNormal + comboDmgBonus, '連撃', true);
  if (heroId === 'Pandora' && attackerId === 'Pandora' && isUniqueOf('Pandora')) combo(ATTACK_COMBO_RULES.pandoraUnique + comboDmgBonus, '連撃', true);
  if (kenshiSplitNormal) combo(ATTACK_COMBO_RULES.kenshiSplitNormal + comboDmgBonus);
  if (kenshiHero && isUniqueOf('KenshiMocchi')) for (const rate of ATTACK_COMBO_RULES.kenshiHeroUnique) combo(rate + comboDmgBonus);
  if (swordSkill && isUniqueOf('KenshiMocchi')) for (const rate of ATTACK_COMBO_RULES.kenshiUnique) combo(rate + comboDmgBonus);
  if (attackerId === 'KenshiMocchi') {
    for (let i = 0; i < kenshiExtraCombos; i++) combo(ATTACK_COMBO_RULES.kenshiExtraCombo + comboDmgBonus);
  }
  if (card.type === 'unique') {
    const n = Math.max(0, Math.min(10, Math.floor(Number(boostExtraCombos) || 0)));
    for (let i = 0; i < n; i++) combo(UNIQUE_BOOST_EXTRA_COMBO_RATE);
  }
  for (const ec of Array.isArray(exCombos) ? exCombos : [exCombos]) {
    if (ec && ec.count > 0 && ec.rate > 0) {
      for (let i = 0; i < ec.count; i++) combo(ec.rate + comboDmgBonus, ec.label || 'スイーツパラダイス', true);
    }
  }
  if (globalComboRate > 0) combo(globalComboRate, '全体連撃', true);
  const repeat = Math.max(1, Math.floor(Number(hitRepeat) || 1));
  if (repeat > 1) {
    const combos = hits.filter(h => h.kind === 'combo');
    for (let r = 1; r < repeat; r += 1) {
      combos.forEach(h => hits.push({
        kind: 'combo',
        crit: h.crit,
        dmg: h.dmg,
        skillName: '二刀流',
        noAnim: true
      }));
    }
  }
  return hits;
};
const attackDistanceAfterCard = (card, dist) => card && card.type === 'range_atk' && card.rangeIdx != null ? card.rangeIdx : dist;
const shuffledCopy = (list, random = Math.random) => {
  const out = Array.isArray(list) ? [...list] : [];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const waveDamageAtDefeat = (live, stale, lastBlow) => {
  const legacy = (Number(stale) || 0) + (Number(lastBlow) || 0);
  const now = Number(live);
  return Number.isFinite(now) ? Math.max(now, legacy) : legacy;
};
const waveDistDamageAtDefeat = (live, stale, lastBlow) => [0, 1, 2, 3].map(i => {
  const legacy = (Number(stale?.[i]) || 0) + (Number(lastBlow?.[i]) || 0);
  const now = Number(live?.[i]);
  return Number.isFinite(now) ? Math.max(now, legacy) : legacy;
});
const attackAtonementDmg = (card, mainDmg, comboFinalMultiplier = 1) => {
  if (!(card.type === 'unique' && (card.monId === 'Ark' || card.monId === 'Iblis' || card.monId === 'Floriel'))) return 0;
  const base = Math.floor(mainDmg * ATTACK_COMBO_RULES.atonement);
  return Math.floor(base * Math.max(0, Number(comboFinalMultiplier) || 0));
};
const TEACHING_FX_STYLE = {
  oryo: {
    icon: "🌸",
    label: "闘気上昇!",
    text: "text-red-300",
    ring: "border-red-300",
    rgb: "239,68,68",
    c1: '#fecaca',
    c2: '#ef4444',
    motif: 'flame'
  },
  dra: {
    icon: "🐉",
    label: "鉄壁化!",
    text: "text-emerald-300",
    ring: "border-emerald-300",
    rgb: "16,185,129",
    c1: '#a7f3d0',
    c2: '#10b981',
    motif: 'shield'
  },
  cadmium: {
    icon: "🧪",
    label: "計算完了!",
    text: "text-cyan-300",
    ring: "border-cyan-300",
    rgb: "6,182,212",
    c1: '#a5f3fc',
    c2: '#06b6d4',
    motif: 'rise'
  },
  mua: {
    icon: "💖",
    label: "祝福!",
    text: "text-pink-300",
    ring: "border-pink-300",
    rgb: "236,72,153",
    c1: '#fbcfe8',
    c2: '#ec4899',
    motif: 'rise'
  },
  atsu: {
    icon: "🔥",
    label: "挑発!",
    text: "text-orange-300",
    ring: "border-orange-300",
    rgb: "234,88,12",
    c1: '#fed7aa',
    c2: '#ea580c',
    motif: 'flame'
  },
  myaru: {
    icon: "🐈",
    label: "怪薬投与!",
    text: "text-purple-300",
    ring: "border-purple-300",
    rgb: "168,85,247",
    c1: '#e9d5ff',
    c2: '#a855f7',
    motif: 'rise'
  },
  kiki: {
    icon: "📣",
    label: "全力応援!",
    text: "text-sky-300",
    ring: "border-sky-300",
    rgb: "56,189,248",
    c1: '#bae6fd',
    c2: '#38bdf8',
    motif: 'blade'
  },
  momosuke: {
    icon: "🍑",
    label: "ひとりじめ!",
    text: "text-pink-300",
    ring: "border-pink-300",
    rgb: "244,114,182",
    c1: '#fbcfe8',
    c2: '#f472b6',
    motif: 'rise'
  },
  kyuko: {
    icon: "🎼",
    label: "譜面どおり!",
    text: "text-pink-300",
    ring: "border-pink-300",
    rgb: "244,114,182",
    c1: '#fbcfe8',
    c2: '#f472b6',
    motif: 'shield'
  },
  poltz: {
    icon: "🍱",
    label: "弁当を構える!",
    text: "text-lime-300",
    ring: "border-lime-300",
    rgb: "163,230,53",
    c1: '#d9f99d',
    c2: '#84cc16',
    motif: 'rise'
  },
  meloso: {
    icon: "🔍",
    label: "解析完了!",
    text: "text-teal-300",
    ring: "border-teal-300",
    rgb: "20,184,166",
    c1: '#99f6e4',
    c2: '#14b8a6',
    motif: 'shield'
  },
  sorashido: {
    icon: "🤖",
    label: "自動化!",
    text: "text-emerald-300",
    ring: "border-emerald-300",
    rgb: "52,211,153",
    c1: '#a7f3d0',
    c2: '#34d399',
    motif: 'rise'
  }
};
const RPG_MAX_LEVEL = 50;
const RPG_MAX_PARTY = 4;
const RPG_MAX_ENEMIES = 4;
const RPG_STAT_DIVISOR = 10;
const RPG_POINTS_PER_LEVEL = 1;
const RPG_GAIN_PER_POINT = Object.freeze({
  hp: 6,
  atk: 2,
  def: 2,
  guts: 2,
  speed: 2,
  luck: 2
});
const RPG_STAT_KEYS = Object.freeze(['hp', 'atk', 'def', 'guts', 'speed', 'luck']);
const RPG_STAT_LABELS = Object.freeze({
  hp: 'ライフ',
  atk: 'ちから',
  def: '丈夫さ',
  guts: 'ガッツ',
  speed: '素早さ',
  luck: '運'
});
const RPG_BASE_SPEED = 10;
const RPG_BASE_LUCK = 10;
const RPG_NORMAL_ATTACK_MULT = 1.0;
const RPG_DEF_COEFF = 4;
const RPG_GUARD_MULT = 0.5;
const RPG_START_GUTS_RATE = 0.5;
const RPG_TURN_GUTS_RATE = 0.2;
const RPG_SKILL_GUTS_DIVISOR = 10;
const RPG_ENEMY_SKILL_CHANCE = 0.35;
const RPG_DAMAGE_VARIANCE = 0.05;
const RPG_ACTION_VARIANCE = 0.1;
const RPG_EVADE_BASE = 3;
const RPG_EVADE_PER_SPEED = 0.3;
const RPG_EVADE_MIN = 1;
const RPG_EVADE_MAX = 20;
const RPG_CRIT_BASE = 3;
const RPG_CRIT_PER_LUCK = 0.2;
const RPG_CRIT_MIN = 1;
const RPG_CRIT_MAX = 15;
const RPG_CRIT_MULT = 1.5;
const RPG_ENEMY_TYPES = Object.freeze([{
  id: 'normal',
  label: '通常種',
  short: '通常',
  accent: '#94a3b8',
  filter: 'none',
  cycle: Object.freeze(['hp', 'atk', 'def', 'guts', 'speed', 'luck']),
  mult: Object.freeze({
    hp: 1,
    atk: 1,
    def: 1,
    guts: 1,
    speed: 1,
    luck: 1
  })
}, {
  id: 'red',
  label: '赤（攻撃型）',
  short: '赤',
  accent: '#f87171',
  filter: 'sepia(1) saturate(6) hue-rotate(-25deg) brightness(0.95)',
  cycle: Object.freeze(['atk', 'atk', 'hp', 'guts', 'speed', 'def', 'luck']),
  mult: Object.freeze({
    hp: 0.95,
    atk: 1.15,
    def: 0.90,
    guts: 1,
    speed: 1,
    luck: 1
  })
}, {
  id: 'blue',
  label: '青（耐久型）',
  short: '青',
  accent: '#60a5fa',
  filter: 'sepia(1) saturate(5) hue-rotate(175deg) brightness(1.02)',
  cycle: Object.freeze(['def', 'hp', 'def', 'hp', 'atk', 'speed', 'guts', 'luck']),
  mult: Object.freeze({
    hp: 1.15,
    atk: 0.90,
    def: 1.15,
    guts: 1,
    speed: 1,
    luck: 1
  })
}]);
const rpgEnemyType = id => RPG_ENEMY_TYPES.find(t => t.id === id) || RPG_ENEMY_TYPES[0];
const rpgClampLevel = level => {
  const n = Math.floor(Number(level));
  return Number.isFinite(n) ? Math.max(1, Math.min(RPG_MAX_LEVEL, n)) : 1;
};
const rpgScaleStat = value => Math.max(1, Math.round((Number(value) || 0) / RPG_STAT_DIVISOR));
const rpgBaseStatsOf = mon => ({
  hp: rpgScaleStat(mon?.baseHp),
  atk: rpgScaleStat(mon?.baseAtk),
  def: rpgScaleStat(mon?.baseDef),
  guts: rpgScaleStat(mon?.baseGuts),
  speed: RPG_BASE_SPEED,
  luck: RPG_BASE_LUCK
});
const rpgPointsForLevel = level => Math.max(0, rpgClampLevel(level) - 1) * RPG_POINTS_PER_LEVEL;
const rpgEmptyAlloc = () => RPG_STAT_KEYS.reduce((out, key) => {
  out[key] = 0;
  return out;
}, {});
const rpgAllocTotal = alloc => RPG_STAT_KEYS.reduce((sum, key) => sum + Math.max(0, Math.floor(Number(alloc?.[key]) || 0)), 0);
const rpgNormalizeAlloc = (alloc, level) => {
  const limit = rpgPointsForLevel(level);
  const next = rpgEmptyAlloc();
  let used = 0;
  for (const key of RPG_STAT_KEYS) {
    const want = Math.max(0, Math.floor(Number(alloc?.[key]) || 0));
    const give = Math.max(0, Math.min(want, limit - used));
    next[key] = give;
    used += give;
  }
  return next;
};
const rpgApplyAlloc = (base, alloc) => RPG_STAT_KEYS.reduce((out, key) => {
  out[key] = Math.max(1, Math.round((base?.[key] || 0) + Math.max(0, Math.floor(Number(alloc?.[key]) || 0)) * RPG_GAIN_PER_POINT[key]));
  return out;
}, {});
const rpgEnemyAlloc = (typeId, level) => {
  const cycle = rpgEnemyType(typeId).cycle;
  const alloc = rpgEmptyAlloc();
  const points = rpgPointsForLevel(level);
  for (let i = 0; i < points; i++) alloc[cycle[i % cycle.length]] += 1;
  return alloc;
};
const rpgEnemyStats = (mon, typeId, level) => {
  const type = rpgEnemyType(typeId);
  const grown = rpgApplyAlloc(rpgBaseStatsOf(mon), rpgEnemyAlloc(typeId, level));
  return RPG_STAT_KEYS.reduce((out, key) => {
    out[key] = Math.max(1, Math.round(grown[key] * type.mult[key]));
    return out;
  }, {});
};
const rpgSkillCost = unique => Math.max(1, Math.round((Number(unique?.baseGuts) || 0) / RPG_SKILL_GUTS_DIVISOR));
const rpgSkillOf = mon => {
  const unique = mon?.unique;
  if (!unique || !Number.isFinite(Number(unique.baseMult))) return null;
  return {
    name: unique.name,
    mult: Number(unique.baseMult),
    cost: rpgSkillCost(unique)
  };
};
const rpgDamage = ({
  atk,
  mult = RPG_NORMAL_ATTACK_MULT,
  def,
  guarding = false,
  variance = 1,
  critical = false
}) => {
  const power = Math.max(0, Number(atk) || 0) * (Number(mult) || 0);
  const resist = 100 + Math.max(0, Number(def) || 0) * RPG_DEF_COEFF;
  let raw = power * 100 / resist;
  raw *= Number.isFinite(variance) && variance > 0 ? variance : 1;
  if (guarding) raw *= RPG_GUARD_MULT;
  if (critical) raw *= RPG_CRIT_MULT;
  return Math.max(1, Math.round(raw));
};
const rpgDefaultRng = () => Math.random();
const rpgVarianceRoll = (enabled, rng = rpgDefaultRng) => enabled ? 1 - RPG_DAMAGE_VARIANCE + rng() * RPG_DAMAGE_VARIANCE * 2 : 1;
const rpgStartGuts = maxGuts => Math.min(maxGuts, Math.ceil(Math.max(0, maxGuts) * RPG_START_GUTS_RATE));
const rpgTurnGutsRegen = maxGuts => Math.max(1, Math.round(Math.max(0, maxGuts) * RPG_TURN_GUTS_RATE));
const rpgClamp = (value, min, max) => Math.min(max, Math.max(min, value));
const rpgActionValue = (speed, roll = rpgDefaultRng()) => Math.max(0, Number(speed) || 0) * (1 - RPG_ACTION_VARIANCE + rpgClamp(Number(roll) || 0, 0, 1) * RPG_ACTION_VARIANCE * 2);
const rpgEvadeRate = (attacker, defender) => rpgClamp(RPG_EVADE_BASE + ((Number(defender?.speed) || 0) - (Number(attacker?.speed) || 0)) * RPG_EVADE_PER_SPEED, RPG_EVADE_MIN, RPG_EVADE_MAX);
const rpgCritRate = (attacker, defender) => rpgClamp(RPG_CRIT_BASE + ((Number(attacker?.luck) || 0) - (Number(defender?.luck) || 0)) * RPG_CRIT_PER_LUCK, RPG_CRIT_MIN, RPG_CRIT_MAX);
const rpgRollPercent = (ratePercent, roll) => (Number(roll) || 0) * 100 < (Number(ratePercent) || 0);
const rpgMonsterList = () => Object.values(ALL_PLAYER_MONSTERS).filter(mon => mon && mon.id && !mon.debugOnly);
const rpgMonsterById = id => rpgMonsterList().find(mon => mon.id === id) || rpgMonsterList()[0] || null;
const rpgEmptyRecord = () => ({
  dealt: 0,
  taken: 0,
  attacks: 0,
  skills: 0,
  gutsSpent: 0,
  crits: 0,
  evaded: 0
});
const rpgMakeUnit = (mon, level, stats, extra = {}) => ({
  monId: mon.id,
  name: mon.name,
  emoji: mon.emoji,
  imgUrl: mon.imgUrl,
  iconUrl: mon.iconUrl,
  level: rpgClampLevel(level),
  maxHp: stats.hp,
  maxGuts: stats.guts,
  atk: stats.atk,
  def: stats.def,
  speed: stats.speed,
  luck: stats.luck,
  hp: stats.hp,
  guts: rpgStartGuts(stats.guts),
  guarding: false,
  alive: true,
  skill: rpgSkillOf(mon),
  record: rpgEmptyRecord(),
  ...extra
});
const rpgBuildAlly = slot => {
  const mon = rpgMonsterById(slot?.monId);
  if (!mon) return null;
  const level = rpgClampLevel(slot?.level);
  const stats = rpgApplyAlloc(rpgBaseStatsOf(mon), rpgNormalizeAlloc(slot?.alloc, level));
  return rpgMakeUnit(mon, level, stats, {
    side: 'ally'
  });
};
const rpgBuildEnemy = slot => {
  const mon = rpgMonsterById(slot?.monId);
  if (!mon) return null;
  const type = rpgEnemyType(slot?.typeId);
  const level = rpgClampLevel(slot?.level);
  return rpgMakeUnit(mon, level, rpgEnemyStats(mon, type.id, level), {
    side: 'enemy',
    typeId: type.id,
    name: type.id === 'normal' ? mon.name : `${type.short}${mon.name}`
  });
};
const rpgPushLog = (battle, text) => {
  battle.log = [text, ...battle.log].slice(0, 40);
};
const rpgAliveIndexes = units => units.map((u, i) => u.alive ? i : -1).filter(i => i >= 0);
const rpgSideUnits = (battle, side) => side === 'ally' ? battle.allies : battle.enemies;
const rpgLowestHpEnemy = battle => {
  let pick = -1;
  (battle.enemies || []).forEach((unit, index) => {
    if (!unit || !unit.alive) return;
    if (pick < 0 || unit.hp < battle.enemies[pick].hp) pick = index;
  });
  return pick;
};
const rpgUnitAt = (battle, side, index) => rpgSideUnits(battle, side)[index];
const rpgOrderTieBreak = (battle, a, b) => (rpgUnitAt(battle, b.side, b.index)?.speed || 0) - (rpgUnitAt(battle, a.side, a.index)?.speed || 0) || (a.side === b.side ? a.index - b.index : a.side === 'ally' ? -1 : 1);
const rpgSpeedOrder = battle => {
  const entries = [];
  battle.allies.forEach((u, index) => {
    if (u.alive) entries.push({
      side: 'ally',
      index
    });
  });
  battle.enemies.forEach((u, index) => {
    if (u.alive) entries.push({
      side: 'enemy',
      index
    });
  });
  return entries.sort((a, b) => rpgOrderTieBreak(battle, a, b));
};
const rpgCheckOutcome = battle => {
  if (!battle.enemies.some(u => u.alive)) {
    battle.outcome = 'win';
    battle.phase = 'result';
    rpgPushLog(battle, '敵を全滅させた！');
    return true;
  }
  if (!battle.allies.some(u => u.alive)) {
    battle.outcome = 'lose';
    battle.phase = 'result';
    rpgPushLog(battle, 'パーティは全滅した…');
    return true;
  }
  return false;
};
const rpgBeginInput = battle => {
  battle.inputs = {};
  battle.plan = [];
  battle.planStep = 0;
  battle.pendingCommand = null;
  const alive = rpgAliveIndexes(battle.allies);
  battle.inputIndex = alive.length ? alive[0] : -1;
  battle.phase = alive.length ? 'command' : 'result';
};
const rpgUndoCommand = (battle, index) => {
  const next = JSON.parse(JSON.stringify(battle));
  if (next.phase !== 'command') return next;
  const unit = next.allies[index];
  if (!unit || !unit.alive) return next;
  if (!next.inputs || !next.inputs[index]) return next;
  delete next.inputs[index];
  next.inputIndex = index;
  next.pendingCommand = null;
  return next;
};
const rpgCanUndo = (battle, index) => !!(battle && battle.phase === 'command' && battle.allies[index] && battle.allies[index].alive && battle.inputs && battle.inputs[index]);
const RPG_COMMAND_LABELS = Object.freeze({
  attack: 'こうげき',
  skill: '技',
  guard: '防御'
});
const rpgCreateBattle = (partySlots, enemySlots) => {
  const allies = (partySlots || []).map(rpgBuildAlly).filter(Boolean);
  const enemies = (enemySlots || []).map(rpgBuildEnemy).filter(Boolean);
  const battle = {
    turn: 1,
    phase: 'command',
    inputIndex: 0,
    pendingCommand: null,
    inputs: {},
    plan: [],
    planStep: 0,
    allies,
    enemies,
    log: ['戦闘開始！'],
    outcome: null
  };
  if (!allies.length || !enemies.length) {
    battle.phase = 'result';
    battle.outcome = 'lose';
    return battle;
  }
  rpgBeginInput(battle);
  return battle;
};
const rpgResolveAttack = (battle, attacker, defender, mult, label, varianceOn, rng) => {
  rpgPushLog(battle, `${attacker.name}の${label}！`);
  if (rpgRollPercent(rpgEvadeRate(attacker, defender), rng())) {
    defender.record.evaded += 1;
    rpgPushLog(battle, `${defender.name}は攻撃をかわした！`);
    return 0;
  }
  const critical = rpgRollPercent(rpgCritRate(attacker, defender), rng());
  const damage = rpgDamage({
    atk: attacker.atk,
    mult,
    def: defender.def,
    guarding: defender.guarding,
    variance: rpgVarianceRoll(varianceOn, rng),
    critical
  });
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.record.dealt += damage;
  defender.record.taken += damage;
  if (critical) {
    attacker.record.crits += 1;
    rpgPushLog(battle, '会心の一撃！');
  }
  rpgPushLog(battle, `${defender.name}に${damage}ダメージ`);
  if (defender.hp <= 0 && defender.alive) {
    defender.alive = false;
    rpgPushLog(battle, `${defender.name}は戦闘不能！`);
  }
  return damage;
};
const rpgDecideEnemyAction = (battle, enemy, rng) => {
  const targets = rpgAliveIndexes(battle.allies);
  if (!targets.length) return null;
  const targetRoll = rng();
  const skillRoll = rng();
  const targetIndex = targets[Math.min(targets.length - 1, Math.floor(targetRoll * targets.length))];
  const canSkill = !!enemy.skill && enemy.guts >= enemy.skill.cost;
  return {
    command: canSkill && skillRoll < RPG_ENEMY_SKILL_CHANCE ? 'skill' : 'attack',
    targetSide: 'ally',
    targetIndex
  };
};
const rpgBuildTurn = (battle, rng) => {
  const entries = [];
  battle.allies.forEach((unit, index) => {
    if (!unit.alive) return;
    const input = battle.inputs[index];
    if (input) entries.push({
      side: 'ally',
      index,
      ...input
    });
  });
  battle.enemies.forEach((unit, index) => {
    if (!unit.alive) return;
    const decided = rpgDecideEnemyAction(battle, unit, rng);
    if (decided) entries.push({
      side: 'enemy',
      index,
      ...decided
    });
  });
  entries.forEach(entry => {
    entry.value = rpgActionValue(rpgUnitAt(battle, entry.side, entry.index)?.speed, rng());
  });
  entries.sort((a, b) => b.value - a.value || rpgOrderTieBreak(battle, a, b));
  battle.plan = entries;
  battle.planStep = 0;
  battle.phase = 'resolve';
};
const rpgSetCommand = (battle, command, targetIndex, rng = rpgDefaultRng) => {
  const next = JSON.parse(JSON.stringify(battle));
  if (next.phase !== 'command' && next.phase !== 'target') return next;
  const index = next.inputIndex;
  const actor = next.allies[index];
  if (!actor || !actor.alive) return next;
  if (command === 'skill' && (!actor.skill || actor.guts < actor.skill.cost)) return next;
  if (command === 'guard') next.inputs[index] = {
    command: 'guard',
    targetSide: null,
    targetIndex: -1
  };else {
    const target = next.enemies[targetIndex];
    if (!target || !target.alive) return next;
    next.inputs[index] = {
      command,
      targetSide: 'enemy',
      targetIndex
    };
  }
  next.pendingCommand = null;
  const remaining = next.allies.findIndex((unit, i) => unit.alive && i > index && !next.inputs[i]);
  if (remaining >= 0) {
    next.inputIndex = remaining;
    next.phase = 'command';
    return next;
  }
  rpgBuildTurn(next, rng);
  return next;
};
const rpgEndTurn = battle => {
  battle.allies.forEach(u => {
    u.guarding = false;
  });
  battle.enemies.forEach(u => {
    u.guarding = false;
  });
  battle.turn += 1;
  [...battle.allies, ...battle.enemies].forEach(u => {
    if (u.alive) u.guts = Math.min(u.maxGuts, u.guts + rpgTurnGutsRegen(u.maxGuts));
  });
  rpgPushLog(battle, `--- TURN ${battle.turn} ---`);
  rpgBeginInput(battle);
};
const rpgResolveStep = (battle, varianceOn, rng = rpgDefaultRng) => {
  const next = JSON.parse(JSON.stringify(battle));
  if (next.phase !== 'resolve') return next;
  const entry = next.plan[next.planStep];
  next.planStep += 1;
  const actor = entry ? rpgUnitAt(next, entry.side, entry.index) : null;
  if (entry && actor && actor.alive) {
    if (entry.command === 'guard') {
      actor.guarding = true;
      rpgPushLog(next, `${actor.name}は身を守っている`);
    } else {
      const targets = rpgSideUnits(next, entry.targetSide);
      let targetIndex = entry.targetIndex;
      if (!targets[targetIndex] || !targets[targetIndex].alive) {
        const alive = rpgAliveIndexes(targets);
        targetIndex = alive.length ? alive[0] : -1;
        if (targetIndex >= 0) rpgPushLog(next, `${actor.name}は${targets[targetIndex].name}へ狙いを変えた`);
      }
      if (targetIndex >= 0) {
        const target = targets[targetIndex];
        const useSkill = entry.command === 'skill' && actor.skill && actor.guts >= actor.skill.cost;
        if (useSkill) {
          actor.guts -= actor.skill.cost;
          actor.record.gutsSpent += actor.skill.cost;
          actor.record.skills += 1;
          rpgResolveAttack(next, actor, target, actor.skill.mult, actor.skill.name, varianceOn, rng);
        } else {
          actor.record.attacks += 1;
          rpgResolveAttack(next, actor, target, RPG_NORMAL_ATTACK_MULT, 'こうげき', varianceOn, rng);
        }
      }
    }
  }
  if (rpgCheckOutcome(next)) return next;
  if (next.planStep >= next.plan.length) rpgEndTurn(next);
  return next;
};
const RPG_MOTION_BY_ATK = Object.freeze({
  default: 'Attack',
  floatStab: 'Float',
  arkHolyRain: 'Float',
  waterBurst: 'Water',
  miaSongNotes: 'Water',
  zanCombo: 'Dash',
  eikiSakuraCombo: 'Dash',
  kenshiTwinBlade: 'Dash',
  pandoraDualThunder: 'Thunder'
});
const WATER_BURST_MOTION_MS = 680;
const MIA_SONG_NOTES_MOTION_MS = 760;
const ARK_HOLY_RAIN_MOTION_MS = 900;
const DEFAULT_ATTACK_THEMES = Object.freeze({
  Mocchi: 'stomp',
  Suezo: 'beam',
  Golem: 'rocks',
  Tiger: 'claw',
  Ham: 'punch',
  Pixie: 'magic',
  Monol: 'crush',
  Oboro: 'petals',
  Plant: 'vine',
  Mitarashi: 'fire'
});
const SKILL_ATTACK_THEME_MONSTERS = Object.freeze(['Yggdrasil', 'MelWhip']);
const SKILL_ATTACK_THEMES = Object.freeze({
  '頭突き': 'ygHeadbutt',
  '空中脳天撃': 'ygAirDive',
  'グリーンライト': 'ygGreenLight',
  'ぴろぴろ舌': 'ygTongue',
  '大玉転がし': 'ygRoll',
  '月面水爆': 'ygMoonDrop',
  'キャンディボム': 'ygCandy',
  '苺大噴': 'ygStrawberry',
  'ケーキ入刀': 'ygCakeCut',
  'シャドウレギオン': 'ygShadow',
  'スターボム': 'ygStarBomb',
  'ワンダーブレイズ': 'ygWonderBlaze',
  'メニーウィング': 'ygManyWing',
  'ライスシャワー': 'ygRiceShower',
  'メテオストーム': 'ygMeteor',
  'パピヨンバースト': 'ygPapillon',
  'ヘビーレイン': 'ygHeavyRain',
  'エターナルアーク': 'ygEternalArc',
  'オーロラハック': 'ygAurora',
  'コスモフルーツ': 'ygCosmo'
});
const SKILL_ATTACK_FALLBACK = Object.freeze({
  normal: 'ygHeadbutt',
  unique: 'ygStarBomb'
});
const skillMotionSlotOf = (monId, skillName, isUnique) => {
  if (!skillName || typeof SKILL_MOTION_SETS === 'undefined') return null;
  const lookup = id => {
    const set = SKILL_MOTION_SETS[id];
    const mon = typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[id] || typeof UPCOMING_MONSTER_DRAFTS !== 'undefined' && UPCOMING_MONSTER_DRAFTS[id] || null;
    if (!set || !mon) return null;
    const lists = isUnique === true ? [['unique', mon.unique?.names]] : isUnique === false ? [['normal', HERO_ATK_NAMES[id]]] : [['normal', HERO_ATK_NAMES[id]], ['unique', mon.unique?.names]];
    for (const [kind, names] of lists) {
      const i = Array.isArray(names) ? names.indexOf(skillName) : -1;
      if (i >= 0 && set[kind] && set[kind][i] != null) return {
        monId: id,
        kind,
        index: i,
        spec: set[kind][i]
      };
    }
    return null;
  };
  return lookup(monId) || Object.keys(SKILL_MOTION_SETS).reduce((hit, id) => hit || (id !== monId ? lookup(id) : null), null);
};
const skillAttackThemeOf = (monId, skillName, isUnique) => {
  if (SKILL_ATTACK_THEMES[skillName] && (SKILL_ATTACK_THEME_MONSTERS.includes(monId) || !skillMotionSlotOf(monId, skillName, isUnique))) return SKILL_ATTACK_THEMES[skillName];
  const slot = skillMotionSlotOf(monId, skillName, isUnique);
  if (slot) return slot.spec === 'sig' ? null : `${slot.monId}-${slot.kind === 'unique' ? 'u' : 'n'}${slot.index}`;
  if (!SKILL_ATTACK_THEME_MONSTERS.includes(monId)) return null;
  return SKILL_ATTACK_FALLBACK[isUnique ? 'unique' : 'normal'];
};
const skillAttackMotionOf = (monId, atkMotion, skillName, isUnique) => skillAttackThemeOf(monId, skillName, isUnique) ? 'default' : atkMotion || 'default';
const THEMED_ATTACK_MS = Object.freeze({
  stomp: 900,
  rocks: 520,
  claw: 900,
  punch: 580,
  fire: 560,
  ygHeadbutt: 520,
  ygAirDive: 760,
  ygGreenLight: 560,
  ygTongue: 640,
  ygRoll: 780,
  ygMoonDrop: 840,
  ygCandy: 760,
  ygStrawberry: 820,
  ygCakeCut: 720,
  ygShadow: 860,
  ygStarBomb: 760,
  ygWonderBlaze: 760,
  ygManyWing: 880,
  ygRiceShower: 880,
  ygMeteor: 1000,
  ygPapillon: 980,
  ygHeavyRain: 980,
  ygEternalArc: 900,
  ygAurora: 1020,
  ygCosmo: 1080
});
const themedAttackMotionMs = (monId, motion, skillName = null, isUnique = false) => {
  if (motion && motion !== 'default') return null;
  const skillKind = skillAttackThemeOf(monId, skillName, isUnique);
  if (skillKind) return THEMED_ATTACK_MS[skillKind] || (typeof skillFxSpecOf === 'function' ? skillFxSpecOf(skillKind)?.ms : null) || null;
  return THEMED_ATTACK_MS[DEFAULT_ATTACK_THEMES[monId]] || null;
};
const attackMotionAnimation = anim => {
  if (!anim) return undefined;
  if (anim.motion === 'pandoraDualThunder') return undefined;
  if (anim.motion === 'waterBurst') return undefined;
  if (anim.motion === 'arkHolyRain') return undefined;
  if (anim.motion === 'miaSongNotes') return undefined;
  if (anim.twinBlade || anim.motion === 'kenshiTwinBlade') return 'kenshiTwinBladeSlash 560ms cubic-bezier(.18,.76,.2,1) forwards';
  if (anim.zanCombo && anim.sakura) return 'eikiSakuraDash 480ms cubic-bezier(.2,.7,.25,1) forwards';
  if (anim.zanCombo) return 'zanComboDash 320ms ease-out forwards';
  if (anim.charge) return 'specialCharge 650ms ease-out forwards';
  if (anim.charge === false) return anim.motion === 'floatStab' ? 'floatStabLunge 700ms ease-in forwards' : 'specialLunge 500ms ease-in forwards';
  return anim.motion === 'floatStab' ? 'floatStabAttack 650ms ease-in forwards' : 'attackFly 450ms ease-in forwards';
};
const attackMotionPreviewSequence = (atkMotion = 'default', baseId = null, skillName = null) => {
  const motion = skillAttackMotionOf(baseId, atkMotion, skillName, false);
  const isTwin = motion === 'kenshiTwinBlade';
  const isComboDash = motion === 'zanCombo' || motion === 'eikiSakuraCombo' || isTwin;
  if (isComboDash) return [{
    anim: {
      zanCombo: !isTwin,
      twinBlade: isTwin,
      sakura: motion === 'eikiSakuraCombo'
    },
    ms: motion === 'eikiSakuraCombo' ? 500 : isTwin ? 560 : 320
  }];
  return [{
    anim: {
      motion,
      twinBlade: isTwin,
      sakura: motion === 'eikiSakuraCombo',
      ...(skillName ? {
        skillName
      } : {})
    },
    ms: themedAttackMotionMs(baseId, motion, skillName, false) ?? (motion === 'pandoraDualThunder' ? 900 : motion === 'arkHolyRain' ? ARK_HOLY_RAIN_MOTION_MS : motion === 'miaSongNotes' ? MIA_SONG_NOTES_MOTION_MS : motion === 'floatStab' ? 650 : motion === 'waterBurst' ? WATER_BURST_MOTION_MS : 450)
  }];
};
const attackMotionUniquePreviewSequence = (atkMotion = 'default', baseId = null, skillName = null) => {
  const motion = skillAttackMotionOf(baseId, atkMotion, skillName, true);
  const isTwin = motion === 'kenshiTwinBlade';
  const isComboDash = motion === 'zanCombo' || motion === 'eikiSakuraCombo' || isTwin;
  if (isComboDash) return [{
    anim: {
      charge: true
    },
    ms: 650
  }, {
    anim: {
      zanCombo: !isTwin,
      twinBlade: isTwin,
      sakura: motion === 'eikiSakuraCombo'
    },
    ms: motion === 'eikiSakuraCombo' ? 500 : isTwin ? 560 : 320
  }];
  return [{
    anim: {
      charge: true
    },
    ms: 650
  }, {
    anim: {
      charge: false,
      motion,
      twinBlade: false,
      sakura: false,
      ...(skillName ? {
        skillName
      } : {})
    },
    ms: themedAttackMotionMs(baseId, motion, skillName, true) ?? (motion === 'pandoraDualThunder' ? 900 : motion === 'arkHolyRain' ? ARK_HOLY_RAIN_MOTION_MS : motion === 'miaSongNotes' ? MIA_SONG_NOTES_MOTION_MS : motion === 'floatStab' ? 700 : motion === 'waterBurst' ? WATER_BURST_MOTION_MS : 500)
  }];
};
const rpgMotionName = (side, monId, isSkill) => {
  const prefix = side === 'ally' ? 'rpgAlly' : 'rpgFoe';
  if (isSkill) return `${prefix}Special`;
  const kind = RPG_MOTION_BY_ATK[ALL_PLAYER_MONSTERS[monId]?.atkMotion] || 'Attack';
  return `${prefix}${kind}`;
};
const rpgMotionMs = name => name.endsWith('Special') ? 460 : name.endsWith('Dash') ? 360 : 420;
const rpgSteppedOnce = (prev, next) => {
  if (!prev || !next || prev.phase !== 'resolve') return false;
  if (next.phase === 'resolve') return next.planStep === prev.planStep + 1;
  if (next.phase === 'result') return next.turn === prev.turn;
  if (next.phase === 'command') return next.turn === prev.turn + 1;
  return false;
};
const RPG_SPECIAL_MS = 940;
const RPG_STEP_MS = 620;
const RPG_SPECIAL_STEP_MS = 1000;
const RPG_FINISH_MS = 1100;
const rpgStepDelay = battle => {
  const last = battle && Array.isArray(battle.plan) ? battle.plan[battle.planStep - 1] : null;
  return last && last.command === 'skill' ? RPG_SPECIAL_STEP_MS : RPG_STEP_MS;
};
