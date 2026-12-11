const MSXFX_MOODS = Object.freeze(['joy', 'hype', 'calm', 'tired', 'sulky', 'sad', 'surprise', 'clingy']);
const MSXFX_MOOD_ALIAS = Object.freeze({
  great: 'hype',
  good: 'joy',
  normal: 'calm',
  tired: 'tired',
  worn: 'tired',
  stress: 'sulky',
  utsu: 'sad',
  sabori: 'sulky',
  ごきげん: 'joy',
  ふつう: 'calm',
  疲れ: 'tired',
  ふてくされ: 'sulky',
  うつ: 'sad'
});
const msxFxMoodOf = m => MSXFX_MOODS.includes(m) ? m : MSXFX_MOOD_ALIAS[m] || 'calm';
const MSXFX_REACT = Object.freeze({
  great: {
    cls: 'jump',
    mood: 'hype',
    fx: 'spark',
    skill: 'normal'
  },
  ok: {
    cls: 'nod',
    mood: 'joy',
    fx: 'note'
  },
  fail: {
    cls: 'droop',
    mood: 'sad',
    fx: 'drop'
  },
  sab: {
    cls: 'away',
    mood: 'calm',
    fx: 'zzz'
  },
  scold: {
    cls: 'shrink',
    mood: 'sad',
    fx: 'sweat'
  },
  scoldBad: {
    cls: 'away',
    mood: 'sulky',
    fx: 'puff'
  },
  praise: {
    cls: 'snuggle',
    mood: 'clingy',
    fx: 'heart'
  },
  peak: {
    cls: 'jump',
    mood: 'surprise',
    fx: 'spark'
  },
  skill: {
    cls: 'jump',
    mood: 'hype',
    fx: 'spark',
    skill: 'normal'
  },
  win: {
    cls: 'jump',
    mood: 'hype',
    fx: 'spark',
    skill: 'unique'
  }
});
const MSXFX_GESTURE = Object.freeze({
  joy: {
    cls: 'hop',
    fx: 'note'
  },
  hype: {
    cls: 'hop2',
    fx: 'spark'
  },
  calm: {
    cls: 'look',
    fx: ''
  },
  tired: {
    cls: 'yawn',
    fx: 'zzz'
  },
  sulky: {
    cls: 'huff',
    fx: 'puff'
  },
  sad: {
    cls: 'shiver',
    fx: 'drop'
  },
  surprise: {
    cls: 'jolt',
    fx: 'bang'
  },
  clingy: {
    cls: 'lean',
    fx: 'heart'
  }
});
const MSXFX_PYOKO_SLOW = Object.freeze(['tired', 'sad', 'sulky']);
const MSXFX_FX_CHAR = Object.freeze({
  spark: '✦',
  note: '♪',
  drop: '💧',
  zzz: 'z',
  sweat: '💦',
  puff: '💢',
  heart: '♡',
  bang: '！'
});
const msxFxCalm = () => {
  try {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (_) {
    return false;
  }
};
const msxFxHash = s => {
  let h = 2166136261;
  const t = String(s);
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const msxFxTimeNow = () => {
  let h = 12;
  try {
    h = new Date().getHours();
  } catch (_) {}
  return h >= 5 && h < 9 ? '朝' : h >= 9 && h < 16 ? '昼' : h >= 16 && h < 19 ? '夕方' : '夜';
};
const MSXFX_TIME_LIGHT = Object.freeze({
  朝: {
    sky: 'linear-gradient(180deg,#fff7d633 0,#ffe4b522 50%,#0000 100%)',
    mon: 'brightness(1.04) saturate(1.02)',
    rim: '#fff3c4'
  },
  昼: {
    sky: 'linear-gradient(180deg,#ffffff1a 0,#0000 60%)',
    mon: 'none',
    rim: '#ffffff'
  },
  夕方: {
    sky: 'linear-gradient(180deg,#ff9f4338 0,#f9731626 55%,#7c2d1222 100%)',
    mon: 'sepia(.18) saturate(1.1) brightness(.98) hue-rotate(-6deg)',
    rim: '#fdba74'
  },
  夜: {
    sky: 'linear-gradient(180deg,#1e1b4b66 0,#312e8144 55%,#0f0d2455 100%)',
    mon: 'brightness(.82) saturate(.85) hue-rotate(8deg)',
    rim: '#a5b4fc'
  }
});
const MSXFX_SEASON_LIGHT = Object.freeze({
  spring: 'radial-gradient(120% 70% at 20% 0,#f9a8d42e 0,#0000 60%)',
  summer: 'radial-gradient(120% 70% at 80% 0,#fde0473a 0,#0000 60%)',
  autumn: 'radial-gradient(120% 70% at 50% 0,#fb923c33 0,#0000 60%)',
  winter: 'radial-gradient(120% 70% at 50% 0,#bae6fd38 0,#0000 60%)'
});
const MSXFX_TIME_ALIAS = Object.freeze({
  morning: '朝',
  day: '昼',
  evening: '夕方',
  night: '夜'
});
const msxFxLight = (season, time) => {
  const t = MSXFX_TIME_LIGHT[time] || MSXFX_TIME_LIGHT[MSXFX_TIME_ALIAS[time]] || MSXFX_TIME_LIGHT[msxFxTimeNow()];
  const s = MSXFX_SEASON_LIGHT[season] || '';
  return {
    overlay: [s, t.sky].filter(Boolean).join(','),
    mon: t.mon,
    rim: t.rim
  };
};
function MsxSceneLight({
  season,
  time
}) {
  msxFxEnsureCss();
  return React.createElement("div", {
    className: "msxfx-light",
    "aria-hidden": "true",
    style: {
      background: msxFxLight(season, time).overlay
    }
  });
}
const MSXFX_VOICE_FALLBACK = Object.freeze({
  joy: ['{cry}♪', '{cry}〜♪'],
  hype: ['{cry}ーーっ！！', '{cry}！{cry}！{cry}！'],
  calm: ['{cry}', '{cry}？'],
  tired: ['ぜぇ…ぜぇ…', '{cry}…'],
  sulky: ['むぅ…', '{cry}っ！ ぷいっ'],
  sad: ['{cry}…', 'しょぼ…'],
  surprise: ['{cry}！？', '！？'],
  clingy: ['{cry}〜', '{cry}…♡']
});
let msxFxScript = null;
const msxFxUseScript = rows => {
  if (Array.isArray(rows)) msxFxScript = rows;
};
const msxFxScriptRows = () => msxFxScript;
const msxFxCry = species => {
  const rows = msxFxScriptRows();
  const id = `mon.cry.${String(species || '').toLowerCase()}`;
  const r = rows && rows.find(x => x && x.id === id);
  return r && typeof r.t === 'string' ? r.t : 'きゅ';
};
const msxFxVoice = (species, mood, seed = '') => {
  const m = msxFxMoodOf(mood);
  try {
    if (typeof monsucMonLine === 'function') {
      const r = monsucMonLine({
        species,
        mood: m,
        seed
      });
      if (r && typeof r === 'string') return r;
      if (r && typeof r.t === 'string') return r.t;
    }
  } catch (_) {}
  const rows = msxFxScriptRows();
  const pool = rows ? rows.filter(x => x && typeof x.id === 'string' && x.id.startsWith(`mon.mood.${m}.`)).map(x => x.t) : [];
  const list = pool.length ? pool : MSXFX_VOICE_FALLBACK[m];
  const t = list[msxFxHash(`${seed}|${m}`) % list.length];
  const cry = msxFxCry(species);
  return String(t).replace(/\{cry\}/g, cry);
};
const msxFxSkillSeq = (species, kind = 'normal', name = null) => {
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[species] : null;
  if (!mon) return [];
  const atk = mon.atkMotion || 'default';
  try {
    if (kind === 'unique' && typeof attackMotionUniquePreviewSequence === 'function') return attackMotionUniquePreviewSequence(atk, species, name) || [];
    if (typeof attackMotionPreviewSequence === 'function') return attackMotionPreviewSequence(atk, species, name) || [];
  } catch (_) {}
  return [];
};
const msxFxSeqMs = seq => seq.reduce((a, st) => a + (Number.isFinite(st.ms) ? st.ms : 0), 0);
const msxFxSkillName = (species, kind = 'normal', lv = 0) => {
  try {
    const mon = ALL_PLAYER_MONSTERS[species];
    const list = kind === 'unique' ? mon && mon.unique && mon.unique.names : typeof HERO_ATK_NAMES !== 'undefined' ? HERO_ATK_NAMES[species] : null;
    return Array.isArray(list) && list.length ? list[Math.max(0, Math.min(list.length - 1, lv | 0))] : null;
  } catch (_) {
    return null;
  }
};
function MsxLiveMon({
  species,
  colors,
  mood = 'calm',
  season,
  time,
  react,
  onReactEnd,
  seed = '',
  voice = true,
  calm,
  pose = false,
  pyoko = false,
  className = '',
  style,
  alt = ''
}) {
  msxFxEnsureCss();
  const still = calm === true || msxFxCalm();
  const m = msxFxMoodOf(mood);
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[species] : null;
  const [act, setAct] = React.useState(() => pose ? {
    cls: MSXFX_GESTURE[m].cls,
    fx: MSXFX_GESTURE[m].fx,
    say: voice ? msxFxVoice(species, m, `${seed}|pose`) : '',
    n: 'pose'
  } : null);
  const timers = React.useRef([]);
  const actRef = React.useRef(null);
  actRef.current = act;
  const endRef = React.useRef(onReactEnd);
  endRef.current = onReactEnd;
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const later = (f, ms) => {
    timers.current.push(setTimeout(f, ms));
  };
  const [atk, setAtk] = React.useState(null);
  const atkRun = React.useRef(0);
  const stopAtk = () => {
    atkRun.current++;
    setAtk(null);
  };
  const playSkill = (kind, name) => {
    const seq = msxFxSkillSeq(species, kind, name);
    if (!seq.length || typeof BattleAttackMotionPreview !== 'function') return 0;
    const run = ++atkRun.current;
    let t = 0;
    seq.forEach(st => {
      later(() => {
        if (run === atkRun.current) setAtk({
          anim: st.anim,
          kind,
          name
        });
      }, t);
      t += st.ms;
    });
    later(() => {
      if (run === atkRun.current) setAtk(null);
    }, t);
    return t;
  };
  React.useEffect(() => () => {
    clear();
    atkRun.current++;
  }, []);
  const reactKey = react && react.kind ? `${react.kind}:${react.id != null ? react.id : ''}` : '';
  React.useEffect(() => {
    if (!reactKey) return;
    const R = MSXFX_REACT[react.kind];
    if (!R) return;
    clear();
    stopAtk();
    const say = voice ? msxFxVoice(species, R.mood, `${seed}|${reactKey}`) : '';
    const sk = react.skill || {};
    const skKind = sk.kind || R.skill;
    const ms = !still && skKind ? playSkill(skKind, sk.name || null) : 0;
    setAct({
      cls: ms ? 'skill' : R.cls,
      fx: R.fx,
      say,
      n: reactKey,
      react: true
    });
    later(() => {
      stopAtk();
      setAct(null);
      if (endRef.current) endRef.current();
    }, still ? 700 : Math.max(1200, ms + 120));
  }, [reactKey]);
  React.useEffect(() => {
    if (still || pose) return undefined;
    let n = 0;
    const base = 6200 + msxFxHash(`${seed}|${species}`) % 2400;
    const iv = setInterval(() => {
      n++;
      if (actRef.current && actRef.current.react) return;
      const G = MSXFX_GESTURE[m];
      const key = `g${n}`;
      const say = voice && n % 2 === 1 ? msxFxVoice(species, m, `${seed}|${key}`) : '';
      setAct({
        cls: G.cls,
        fx: G.fx,
        say,
        n: key
      });
      later(() => setAct(c => c && c.n === key ? null : c), 1200);
    }, base);
    return () => clearInterval(iv);
  }, [m, still, pose, species, seed, voice]);
  const skip = () => {
    if (!act) return;
    const wasReact = act.react;
    clear();
    stopAtk();
    setAct(null);
    if (wasReact && endRef.current) endRef.current();
  };
  const L = msxFxLight(season, time);
  const img = mon && mon.imgUrl ? typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
    baseId: species,
    src: mon.imgUrl,
    alt: alt,
    masuColors: Array.isArray(colors) ? colors : [],
    draggable: false,
    className: "w-full h-full object-contain",
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  }) : React.createElement("img", {
    src: mon.imgUrl,
    alt: alt,
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  }) : React.createElement("span", {
    className: "msxfx-emoji"
  }, mon && mon.emoji || '❔');
  const idleOk = !still && typeof withMonsterIdleArt === 'function' && (!atk || typeof monsterIdleAllowedDuring !== 'function' || monsterIdleAllowedDuring(atk.anim));
  const idleArt = idleOk ? withMonsterIdleArt(species, img, {
    fill: true,
    own: true
  }) : img;
  const art = atk ? React.createElement(BattleAttackMotionPreview, {
    image: idleArt,
    anim: atk.anim,
    compact: true,
    baseId: species
  }) : idleArt;
  const fxCh = act && act.fx ? MSXFX_FX_CHAR[act.fx] : '';
  return React.createElement("div", {
    className: `msxfx-live${still ? ' msxfx-calm' : ''}${pyoko ? ` msxfx-pyoko msxfx-py-${MSXFX_PYOKO_SLOW.includes(m) ? 'slow' : m === 'hype' ? 'fast' : 'mid'}${act && act.react ? ' msxfx-py-hold' : ''}` : ''} ${className}`,
    style: style,
    "data-msxfx-mood": m,
    "data-msxfx-act": act ? act.cls : '',
    onClick: act ? skip : undefined
  }, React.createElement("div", {
    className: "msxfx-shadow",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "msxfx-hop"
  }, React.createElement("div", {
    className: `msxfx-pose msxfx-m-${m}`
  }, React.createElement("div", {
    key: act ? act.n : 'idle',
    className: `msxfx-act${act ? ` msxfx-a-${act.cls}` : ''}`
  }, React.createElement("div", {
    className: "msxfx-tint",
    style: {
      filter: `${L.mon === 'none' ? '' : L.mon} drop-shadow(0 6px 5px #0008)`.trim(),
      '--msxfx-rim': L.rim
    }
  }, art)))), atk && atk.kind === 'unique' && atk.anim && typeof SpecialMoveFx === 'function' ? React.createElement("div", {
    className: "msxfx-special",
    "aria-hidden": "true"
  }, React.createElement(SpecialMoveFx, {
    compact: true,
    slotSkill: {
      slotIndex: -1,
      name: atk.name || msxFxSkillName(species, 'unique') || '必殺技',
      type: 'unique',
      sig: !atk.name
    },
    attackAnim: atk.anim,
    mon: mon,
    ownerId: species
  })) : null, fxCh ? React.createElement("div", {
    key: `fx-${act.n}`,
    className: `msxfx-fx msxfx-fx-${act.fx}`,
    "aria-hidden": "true"
  }, [0, 1, 2].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }, fxCh))) : null, act && act.say ? React.createElement("div", {
    key: `b-${act.n}`,
    className: "msxfx-bub"
  }, act.say) : null);
}
const MSXFX_MOMENT = Object.freeze({
  lvup: {
    icon: '⬆️',
    head: 'トレーニングLvアップ！',
    tone: 'gold'
  },
  tech: {
    icon: '📜',
    head: '技を覚えた！',
    tone: 'sky'
  },
  win: {
    icon: '🏆',
    head: '優勝！',
    tone: 'gold'
  },
  lose: {
    icon: '…',
    head: '負けてしまった',
    tone: 'gray'
  },
  over: {
    icon: '🌧️',
    head: 'ゲームオーバー',
    tone: 'gray'
  },
  retire: {
    icon: '🌸',
    head: '引退',
    tone: 'pink'
  }
});
function MsxFxMoment({
  kind,
  title,
  sub,
  species,
  colors,
  skill,
  onDone,
  calm
}) {
  msxFxEnsureCss();
  const still = calm === true || msxFxCalm();
  const K = MSXFX_MOMENT[kind] || MSXFX_MOMENT.lvup;
  const doneRef = React.useRef(onDone);
  doneRef.current = onDone;
  const fired = React.useRef(false);
  const finish = () => {
    if (fired.current) return;
    fired.current = true;
    if (doneRef.current) doneRef.current();
  };
  const react = kind === 'win' ? {
    kind: 'win',
    id: kind
  } : kind === 'tech' ? {
    kind: 'skill',
    id: kind,
    skill: skill || {
      kind: 'normal'
    }
  } : kind === 'lvup' ? {
    kind: 'great',
    id: kind
  } : {
    kind: kind === 'retire' ? 'praise' : 'fail',
    id: kind
  };
  const len = still || !species ? 1200 : Math.max(1200, Math.min(1700, msxFxSeqMs(react.kind === 'win' ? msxFxSkillSeq(species, 'unique') : react.skill ? msxFxSkillSeq(species, react.skill.kind, react.skill.name) : react.kind === 'great' ? msxFxSkillSeq(species, 'normal') : []) + 150));
  React.useEffect(() => {
    const t = setTimeout(finish, len);
    return () => clearTimeout(t);
  }, []);
  return React.createElement("div", {
    className: `msxfx-moment msxfx-t-${K.tone} msxfx-k-${kind}${still ? ' msxfx-calm' : ''}`,
    onClick: finish,
    role: "button",
    "aria-label": "とばす",
    "data-msxfx-moment": kind
  }, React.createElement("div", {
    className: "msxfx-rays",
    "aria-hidden": "true"
  }), kind === 'win' || kind === 'lvup' || kind === 'tech' ? React.createElement("div", {
    className: "msxfx-confetti",
    "aria-hidden": "true"
  }, Array.from({
    length: 12
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))) : null, kind === 'lose' || kind === 'over' ? React.createElement("div", {
    className: "msxfx-rain",
    "aria-hidden": "true"
  }, Array.from({
    length: 10
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))) : null, species ? React.createElement("div", {
    className: "msxfx-mmon"
  }, React.createElement(MsxLiveMon, {
    species: species,
    colors: colors,
    mood: MSXFX_REACT[react.kind].mood,
    react: react,
    voice: false,
    calm: still
  })) : null, React.createElement("div", {
    className: "msxfx-plate"
  }, React.createElement("div", {
    className: "msxfx-icon"
  }, cardIconNode(K.icon, 28)), React.createElement("div", {
    className: "msxfx-head"
  }, K.head), title ? React.createElement("div", {
    className: "msxfx-title"
  }, title) : null, sub ? React.createElement("div", {
    className: "msxfx-sub"
  }, sub) : null), React.createElement("div", {
    className: "msxfx-skip"
  }, "タップで飛ばす"));
}
const MSXFX_CSS = `
.msxfx-light{position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;z-index:1}
.msxfx-live{position:relative;height:100%;aspect-ratio:1/1;max-width:100%;margin:0 auto;-webkit-tap-highlight-color:transparent}
.msxfx-shadow{position:absolute;left:22%;right:22%;bottom:3%;height:7%;border-radius:50%;background:radial-gradient(closest-side,#0008,#0000)}
.msxfx-hop,.msxfx-pose,.msxfx-act,.msxfx-tint{position:absolute;inset:0;transform-origin:50% 92%}
.msxfx-tint>*{display:block;width:100%;height:100%}
.msxfx-emoji{display:flex!important;align-items:center;justify-content:center;font-size:64px}
.msxfx-hop{position:absolute;inset:0;transform-origin:50% 96%}
.msxfx-special{position:absolute;inset:-20% -30%;pointer-events:none;z-index:2}
/* ぴょこぴょこ: 小さく4回弾んで、5回目に大きく跳ねる(1周 = 5拍) */
.msxfx-pyoko{--py-beat:.62s;--py-h:-7%;--py-big:-20%}
.msxfx-py-fast{--py-beat:.46s;--py-h:-9%;--py-big:-24%}
.msxfx-py-slow{--py-beat:1s;--py-h:-3%;--py-big:-7%}
.msxfx-pyoko .msxfx-hop{animation:msxfx-pyoko calc(var(--py-beat)*5) linear infinite}
.msxfx-pyoko .msxfx-shadow{animation:msxfx-pyshadow calc(var(--py-beat)*5) linear infinite}
.msxfx-py-hold .msxfx-hop,.msxfx-py-hold .msxfx-shadow{animation:none}
@keyframes msxfx-pyoko{
  0%,20%,40%,60%{transform:translateY(0) scale(1.06,.93);animation-timing-function:ease-out}
  3%,23%,43%,63%{transform:translateY(0) scale(1);animation-timing-function:ease-out}
  10%,30%,50%,70%{transform:translateY(var(--py-h)) scale(.97,1.04);animation-timing-function:ease-in}
  17%,37%,57%{transform:translateY(0) scale(1.04,.95);animation-timing-function:ease-out}
  77%{transform:translateY(0) scale(1.1,.88);animation-timing-function:ease-out}
  89%{transform:translateY(var(--py-big)) scale(.93,1.08) rotate(-3deg);animation-timing-function:ease-in}
  98%{transform:translateY(0) scale(1.08,.9)}
  100%{transform:translateY(0) scale(1.06,.93)}}
@keyframes msxfx-pyshadow{0%,3%,17%,20%,23%,37%,40%,43%,57%,60%,63%,77%,98%,100%{transform:scale(1);opacity:1}
  10%,30%,50%,70%{transform:scale(.85);opacity:.8}89%{transform:scale(.6);opacity:.5}}
/* 気分の姿勢(ずっと) */
.msxfx-m-joy{animation:msxfx-bob 1.6s ease-in-out infinite}
.msxfx-m-hype{animation:msxfx-bob .8s ease-in-out infinite}
.msxfx-m-tired{transform:translateY(4%) scaleY(.95);filter:saturate(.85)}
.msxfx-m-sulky{transform:scaleX(-1) rotate(-3deg)}
.msxfx-m-sad{transform:translateY(5%) scale(.95) rotate(-2deg);filter:saturate(.7) brightness(.92)}
.msxfx-m-surprise{transform:translateY(-2%) scale(1.02)}
.msxfx-m-clingy{transform:rotate(4deg) translateX(-3%)}
/* しぐさと反応(1.2秒まで) */
.msxfx-a-hop{animation:msxfx-hop .6s ease-out 1}
.msxfx-a-hop2{animation:msxfx-hop .45s ease-out 2}
.msxfx-a-look{animation:msxfx-look 1.1s ease-in-out 1}
.msxfx-a-yawn{animation:msxfx-yawn 1.1s ease-in-out 1}
.msxfx-a-huff{animation:msxfx-huff .5s ease-in-out 2}
.msxfx-a-shiver{animation:msxfx-shiver .12s linear 6}
.msxfx-a-jolt{animation:msxfx-jolt .5s cubic-bezier(.2,1.6,.4,1) 1}
.msxfx-a-lean{animation:msxfx-lean 1.1s ease-in-out 1}
.msxfx-a-jump{animation:msxfx-jump 1s cubic-bezier(.3,1.4,.5,1) 1}
.msxfx-a-nod{animation:msxfx-nod .5s ease-in-out 2}
.msxfx-a-droop{animation:msxfx-droop 1.1s ease-out 1 forwards}
.msxfx-a-away{animation:msxfx-away 1.1s ease-in-out 1 forwards}
.msxfx-a-shrink{animation:msxfx-shrink 1.1s ease-out 1 forwards}
.msxfx-a-snuggle{animation:msxfx-snuggle 1.1s ease-in-out 1}
@keyframes msxfx-bob{0%,100%{translate:0 0}50%{translate:0 -2.5%}}
@keyframes msxfx-hop{0%,100%{transform:translateY(0) scale(1)}15%{transform:translateY(0) scale(1.06,.92)}50%{transform:translateY(-14%) scale(.96,1.05)}85%{transform:translateY(0) scale(1.05,.95)}}
@keyframes msxfx-look{0%,100%{transform:none}25%,45%{transform:scaleX(-1)}70%{transform:rotate(-6deg)}}
@keyframes msxfx-yawn{0%,100%{transform:none}40%,60%{transform:scale(1.03,1.06) rotate(-3deg)}80%{transform:translateY(3%) scaleY(.96)}}
@keyframes msxfx-huff{0%,100%{transform:none}50%{transform:scale(1.06,.96) translateX(3%)}}
@keyframes msxfx-shiver{0%,100%{transform:translateX(0)}50%{transform:translateX(-1.5%)}}
@keyframes msxfx-jolt{0%{transform:none}40%{transform:translateY(-12%) scale(1.08)}100%{transform:none}}
@keyframes msxfx-lean{0%,100%{transform:none}40%,70%{transform:rotate(-9deg) translateX(-6%)}}
@keyframes msxfx-jump{0%{transform:none}12%{transform:scale(1.12,.86)}40%{transform:translateY(-26%) scale(.92,1.1) rotate(-6deg)}62%{transform:translateY(0) scale(1.1,.9)}78%{transform:translateY(-6%)}100%{transform:none}}
@keyframes msxfx-nod{0%,100%{transform:none}45%{transform:rotate(8deg) scaleY(.95)}}
@keyframes msxfx-droop{0%{transform:none;filter:none}35%{transform:translateY(6%) scale(.96) rotate(-5deg)}100%{transform:translateY(8%) scale(.94) rotate(-7deg);filter:saturate(.55) brightness(.85)}}
@keyframes msxfx-away{0%{transform:none}30%{transform:scaleX(.05)}55%,100%{transform:scaleX(-1) rotate(-4deg) translateY(2%)}}
@keyframes msxfx-shrink{0%{transform:none}20%{transform:translateY(-4%) scale(1.04)}45%,100%{transform:translateY(6%) scale(.88,.86)}}
@keyframes msxfx-snuggle{0%,100%{transform:none}25%{transform:rotate(-8deg) translateX(-4%)}50%{transform:rotate(6deg) translateX(3%) translateY(-6%)}75%{transform:rotate(-5deg)}}
/* 飛ぶ印 */
.msxfx-fx{position:absolute;left:50%;top:14%;width:0;height:0;pointer-events:none;z-index:2}
.msxfx-fx i{position:absolute;font-style:normal;font-weight:900;font-size:22px;color:#fde047;text-shadow:0 1px 3px #0009;opacity:0;animation:msxfx-float 1.1s ease-out forwards;animation-delay:calc(var(--i)*.12s);left:calc((var(--i) - 1)*34px)}
.msxfx-fx-heart i{color:#f472b6}.msxfx-fx-note i{color:#7dd3fc}.msxfx-fx-zzz i{color:#c7d2fe;font-size:18px}.msxfx-fx-puff i,.msxfx-fx-bang i{color:#fb7185}
@keyframes msxfx-float{0%{opacity:0;transform:translateY(10px) scale(.6)}25%{opacity:1;transform:translateY(-4px) scale(1.1)}100%{opacity:0;transform:translateY(-34px) scale(1)}}
/* ふきだし */
/* 顔に重ならないよう、箱の上の外に出す(ミハリ5の気づき) */
.msxfx-bub{position:absolute;left:50%;bottom:100%;margin-bottom:2px;transform:translateX(-50%);z-index:3;background:#fff;color:#1e1b4b;font-weight:900;font-size:13px;line-height:1.3;
  padding:5px 11px;border-radius:14px;white-space:nowrap;max-width:180%;overflow:hidden;text-overflow:ellipsis;box-shadow:0 3px 8px #0006;
  animation:msxfx-bub 1.7s ease-out forwards;pointer-events:none}
.msxfx-bub:after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#fff}
@keyframes msxfx-bub{0%{opacity:0;transform:translateX(-50%) translateY(6px) scale(.8)}12%{opacity:1;transform:translateX(-50%) scale(1.05)}20%{transform:translateX(-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
/* 節目 */
.msxfx-moment{position:absolute;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;overflow:hidden;
  background:radial-gradient(circle at 50% 45%,#2b2457ee 0,#0f0d24f2 70%);animation:msxfx-in .18s ease-out;cursor:pointer}
.msxfx-t-gray{background:radial-gradient(circle at 50% 45%,#2a2f3df0 0,#0b0d14f5 70%)}
.msxfx-t-pink{background:radial-gradient(circle at 50% 40%,#5b2a4bee 0,#130d24f4 72%)}
.msxfx-rays{position:absolute;left:50%;top:42%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;opacity:.35;
  background:repeating-conic-gradient(#fde04755 0 8deg,#0000 8deg 22deg);animation:msxfx-spin 6s linear infinite;pointer-events:none}
.msxfx-t-sky .msxfx-rays{background:repeating-conic-gradient(#7dd3fc55 0 8deg,#0000 8deg 22deg)}
.msxfx-t-pink .msxfx-rays{background:repeating-conic-gradient(#f9a8d444 0 10deg,#0000 10deg 26deg)}
.msxfx-t-gray .msxfx-rays{display:none}
.msxfx-mmon{position:relative;height:min(34vh,190px);aspect-ratio:1/1}
.msxfx-k-over .msxfx-mmon,.msxfx-k-lose .msxfx-mmon{filter:grayscale(.6) brightness(.8)}
.msxfx-k-retire .msxfx-mmon{animation:msxfx-rise 1.2s ease-out forwards}
.msxfx-plate{position:relative;text-align:center;color:#fff;animation:msxfx-pop .35s cubic-bezier(.2,1.5,.4,1)}
.msxfx-icon{font-size:30px;line-height:1}
.msxfx-head{font-size:22px;font-weight:900;letter-spacing:.04em;text-shadow:0 2px 0 #0008}
.msxfx-t-gold .msxfx-head{color:#fde047}.msxfx-t-sky .msxfx-head{color:#7dd3fc}.msxfx-t-pink .msxfx-head{color:#f9a8d4}.msxfx-t-gray .msxfx-head{color:#cbd5e1}
.msxfx-title{margin-top:4px;font-size:16px;font-weight:900;padding:4px 14px;border-radius:99px;background:#ffffff1f;display:inline-block;max-width:86vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msxfx-sub{margin-top:4px;font-size:12px;color:#cbd5e1;font-weight:700;max-width:86vw}
.msxfx-skip{position:absolute;bottom:14px;right:14px;font-size:11px;color:#94a3b8;font-weight:700}
.msxfx-confetti i{position:absolute;left:50%;top:44%;width:7px;height:11px;border-radius:2px;background:#fde047;opacity:0;
  animation:msxfx-conf 1.1s ease-out forwards;animation-delay:calc(var(--i)*.02s);--a:calc(var(--i)*30deg)}
.msxfx-confetti i:nth-child(3n){background:#f472b6}.msxfx-confetti i:nth-child(3n+1){background:#7dd3fc}
@keyframes msxfx-conf{0%{opacity:1;transform:rotate(var(--a)) translateY(0)}100%{opacity:0;transform:rotate(var(--a)) translateY(-150px) rotate(220deg)}}
.msxfx-rain i{position:absolute;top:-20%;left:calc(var(--i)*10% + 4%);width:2px;height:40px;background:linear-gradient(#94a3b800,#94a3b8aa);
  animation:msxfx-rain .7s linear infinite;animation-delay:calc(var(--i)*-.07s)}
@keyframes msxfx-rain{to{transform:translateY(140vh)}}
@keyframes msxfx-spin{to{transform:rotate(360deg)}}
@keyframes msxfx-in{from{opacity:0}to{opacity:1}}
@keyframes msxfx-pop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes msxfx-rise{0%{transform:none;opacity:1}100%{transform:translateY(-8%);opacity:.85;filter:brightness(1.25) drop-shadow(0 0 14px #fbcfe8)}}
/* 動きを減らす: 止まった姿で出す(印とふきだしは出たまま) */
.msxfx-calm,.msxfx-calm *{animation:none!important;transition:none!important}
.msxfx-calm .msxfx-fx i{opacity:1;transform:translateY(-14px)}
.msxfx-calm .msxfx-confetti,.msxfx-calm .msxfx-rain{display:none}
@media (prefers-reduced-motion:reduce){.msxfx-live *,.msxfx-moment *{animation:none!important}.msxfx-fx i{opacity:1}}
`;
let msxFxCssDone = false;
function msxFxEnsureCss() {
  if (msxFxCssDone || typeof document === 'undefined') return;
  try {
    if (!document.getElementById('msxfx-css')) {
      const el = document.createElement('style');
      el.id = 'msxfx-css';
      el.textContent = MSXFX_CSS;
      document.head.appendChild(el);
    }
    msxFxCssDone = true;
  } catch (_) {}
}
const ASSISTANT_LIFE_STORE_KEY = 'mh_assistant_life_v1';
const ASSISTANT_LIFE_PLAY_KEY = 'mh_assistant_life_play_v1';
const ASSISTANT_LIFE_SLOTS = Object.freeze([{
  id: 'late',
  from: 0,
  to: 5,
  label: '深夜'
}, {
  id: 'morning',
  from: 5,
  to: 10,
  label: '朝'
}, {
  id: 'noon',
  from: 10,
  to: 14,
  label: '昼'
}, {
  id: 'afternoon',
  from: 14,
  to: 18,
  label: '午後'
}, {
  id: 'evening',
  from: 18,
  to: 21,
  label: '夕方'
}, {
  id: 'night',
  from: 21,
  to: 24,
  label: '夜'
}]);
const ASSISTANT_LIFE_MOODS = Object.freeze({
  happy: 'ご機嫌',
  lonely: 'さみしい',
  restless: 'そわそわ',
  sulky: 'すねてる',
  sleepy: 'ねむい',
  eager: 'やる気'
});
const ASSISTANT_LIFE_DOINGS = Object.freeze({
  snack: {
    label: 'おやつ',
    te: 'おやつを食べて',
    group: true,
    places: ['cafe', 'home']
  },
  practice: {
    label: '練習',
    te: '練習して',
    group: true,
    places: ['studio']
  },
  training: {
    label: '育成',
    te: '育成して',
    group: true,
    places: ['ranch']
  },
  cards: {
    label: 'カード研究',
    te: 'カードを研究して',
    group: true,
    places: ['cardroom', 'library']
  },
  walk: {
    label: '散歩',
    te: '散歩して',
    group: true,
    places: ['plaza', 'garden', 'hill']
  },
  idle: {
    label: 'ぼーっと',
    te: 'ぼーっとして',
    group: false,
    places: ['home', 'hill', 'garden']
  },
  sleep: {
    label: 'おやすみ',
    te: '寝て',
    group: false,
    places: ['home']
  },
  read: {
    label: '読書',
    te: '本を読んで',
    group: false,
    places: ['library']
  },
  battle: {
    label: 'バトル',
    te: 'バトルして',
    group: true,
    places: ['battle']
  },
  checkup: {
    label: '診察',
    te: '診てもらって',
    group: false,
    places: ['clinic']
  }
});
const ASSISTANT_LIFE_PLACES = Object.freeze({
  home: '家',
  plaza: '広場',
  cafe: 'おやつ屋さん',
  studio: '練習スタジオ',
  ranch: '育成場',
  cardroom: 'カード部屋',
  library: '図書室',
  market: 'マーケット',
  hill: 'ひなたの丘',
  garden: '中庭',
  battle: 'モンヒロバトル',
  clinic: '病院'
});
const ASSISTANT_LIFE_PREFS = Object.freeze({
  mua: {
    social: 0.85,
    fav: 'plaza',
    w: {
      snack: 4,
      practice: 2,
      training: 2,
      cards: 1,
      walk: 3,
      idle: 1,
      sleep: 1,
      read: 0,
      battle: 3,
      checkup: 0
    },
    slot: {
      noon: {
        snack: 1.5
      },
      evening: {
        walk: 1.5
      }
    },
    note: 'にぎやかなのが好き。人が集まる広場。おやつと散歩、マーケットをのぞくのも好き'
  },
  kiki: {
    social: 0.65,
    fav: 'library',
    w: {
      snack: 3,
      practice: 1,
      training: 3,
      cards: 1,
      walk: 2,
      idle: 2,
      sleep: 1,
      read: 1,
      battle: 4.5,
      checkup: 0
    },
    slot: {
      morning: {
        walk: 1.5
      },
      afternoon: {
        snack: 1.5
      }
    },
    note: '静かな図書室が好き。朝の散歩とおやつ。ゴーレムの育成はしっかり'
  },
  momosuke: {
    social: 0.8,
    fav: 'studio',
    w: {
      snack: 2,
      practice: 4,
      training: 2,
      cards: 1,
      walk: 2,
      idle: 1,
      sleep: 1,
      read: 0,
      battle: 4.5,
      checkup: 0
    },
    slot: {
      evening: {
        practice: 2
      },
      night: {
        practice: 1.3
      }
    },
    note: '夕方から夜はモンヒロビートでレッスン。見てほしいのでだれかと'
  },
  dra: {
    social: 0.6,
    fav: 'home',
    w: {
      snack: 3,
      practice: 1,
      training: 1,
      cards: 1,
      walk: 1,
      idle: 2,
      sleep: 4,
      read: 0,
      battle: 1.5,
      checkup: 0
    },
    slot: {
      noon: {
        sleep: 2
      },
      afternoon: {
        sleep: 2
      }
    },
    clingy: true,
    note: '昼寝が好き。だれか来てほしいのに家でごろごろしがち(さみしくなりやすい)'
  },
  atsu: {
    social: 0.6,
    fav: 'studio',
    w: {
      snack: 1,
      practice: 3,
      training: 4,
      cards: 2,
      walk: 1,
      idle: 1,
      sleep: 1,
      read: 0,
      battle: 9,
      checkup: 0
    },
    slot: {
      morning: {
        training: 1.5
      },
      afternoon: {
        practice: 1.3
      }
    },
    note: 'ビートの練習(HELL)とドラゴンの育成。カードも強い'
  },
  kyuko: {
    social: 0.5,
    fav: 'library',
    w: {
      snack: 2,
      practice: 1,
      training: 2,
      cards: 3,
      walk: 1,
      idle: 1,
      sleep: 1,
      read: 3,
      battle: 3,
      checkup: 0
    },
    slot: {
      afternoon: {
        read: 3,
        cards: 1.5
      }
    },
    solo: ['afternoon'],
    note: '午後は図書室でひとりの時間。カードの研究も好き'
  },
  sorashido: {
    social: 0.8,
    fav: 'cardroom',
    w: {
      snack: 1,
      practice: 3,
      training: 1,
      cards: 4,
      walk: 1,
      idle: 1,
      sleep: 1,
      read: 1,
      battle: 6,
      checkup: 0
    },
    slot: {
      night: {
        cards: 2,
        battle: 0.5
      },
      evening: {
        cards: 1.3
      }
    },
    note: '夜はMFバトルカードで研究と計算。だれかを巻きこみたい'
  },
  erubin: {
    social: 0.7,
    fav: 'cardroom',
    w: {
      snack: 2,
      practice: 1,
      training: 2,
      cards: 3,
      walk: 3,
      idle: 1,
      sleep: 1,
      read: 1,
      battle: 9,
      checkup: 0
    },
    slot: {
      morning: {
        walk: 1.3
      },
      evening: {
        cards: 1.3
      }
    },
    caring: true,
    note: 'MFバトルカード(デュラハン)と広場の散歩。さみしそうな助手のそばへ行く'
  }
});
const ASSISTANT_LIFE_RHYTHM = Object.freeze({
  mua: {
    label: '夜ふかし気味',
    bed: 1,
    wake: 9,
    slot: {
      late: {
        sleep: 2
      },
      morning: {
        sleep: 4,
        idle: 2,
        walk: 0.4
      },
      night: {
        sleep: 0.4,
        snack: 1.5,
        walk: 1.5
      }
    }
  },
  kiki: {
    label: '早寝早起き',
    bed: 22,
    wake: 5,
    slot: {
      night: {
        sleep: 6,
        idle: 2,
        walk: 0.2,
        snack: 0.3,
        practice: 0.2,
        training: 0.2,
        cards: 0.3
      },
      morning: {
        walk: 2,
        sleep: 0.2
      }
    }
  },
  momosuke: {
    label: '夜ふかし(夜の練習)',
    bed: 3,
    wake: 10,
    slot: {
      late: {
        practice: 10,
        sleep: 0.4
      },
      morning: {
        sleep: 5
      }
    }
  },
  dra: {
    label: 'よく寝る・昼寝',
    bed: 21,
    wake: 10,
    slot: {
      night: {
        sleep: 3
      },
      morning: {
        sleep: 5
      }
    }
  },
  atsu: {
    label: '朝型(朝の育成)',
    bed: 23,
    wake: 6,
    slot: {
      night: {
        sleep: 3,
        idle: 2,
        practice: 0.5
      },
      morning: {
        training: 2,
        sleep: 0.2
      }
    }
  },
  kyuko: {
    label: '夜ふかし(夜の読書)',
    bed: 2,
    wake: 9,
    slot: {
      late: {
        idle: 4,
        sleep: 0.5
      },
      night: {
        idle: 2
      },
      morning: {
        sleep: 4
      }
    }
  },
  sorashido: {
    label: '夜ふかし(夜のカード研究)',
    bed: 3,
    wake: 10,
    slot: {
      late: {
        cards: 10,
        sleep: 0.4
      },
      morning: {
        sleep: 4
      }
    }
  },
  erubin: {
    label: '規則正しい',
    bed: 23,
    wake: 6,
    slot: {
      night: {
        sleep: 3,
        idle: 2
      }
    }
  }
});
const ASSISTANT_LIFE_RHYTHM_KEY = 'mh_assistant_life_rhythm_v1';
const ASSISTANT_LIFE_RHYTHM_STEP = 0.08,
  ASSISTANT_LIFE_RHYTHM_DAY_MAX = 0.2,
  ASSISTANT_LIFE_RHYTHM_DECAY = 0.85;
const ASSISTANT_LIFE_RHYTHM_RANGE = Object.freeze({
  mua: [-0.5, 1],
  kiki: [-1, 0.5],
  momosuke: [-0.5, 1],
  dra: [-1, 0.5],
  atsu: [-1, 0.5],
  kyuko: [-0.5, 1],
  sorashido: [-0.5, 1],
  erubin: [-1, 0.5]
});
const normalizeAssistantLifeRhythm = v => {
  const o = {};
  if (v && typeof v === 'object') for (const [id, x] of Object.entries(v)) {
    if (!ASSISTANT_LIFE_RHYTHM_RANGE[id] || !x || typeof x !== 'object') continue;
    const sh = Number(x.shift);
    o[id] = {
      shift: Number.isFinite(sh) ? Math.max(-1, Math.min(1, sh)) : 0,
      day: typeof x.day === 'string' ? x.day : null,
      dayGain: Number.isFinite(Number(x.dayGain)) ? Number(x.dayGain) : 0
    };
  }
  return o;
};
const assistantLifeRhythmDayDiff = (a, b) => a && b ? Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000) : 0;
const assistantLifeRhythmShiftOn = (rec, day) => {
  if (!rec) return 0;
  const gap = Math.max(0, assistantLifeRhythmDayDiff(rec.day, day) - 0);
  return rec.shift * Math.pow(ASSISTANT_LIFE_RHYTHM_DECAY, gap);
};
const assistantLifeRhythmPlayState = (state, id, hour, day) => {
  const rng = ASSISTANT_LIFE_RHYTHM_RANGE[id];
  if (!rng) return state;
  const dir = hour >= 19 || hour < 5 ? 1 : hour >= 5 && hour < 10 ? -1 : 0;
  if (!dir) return state;
  const rec = state[id] || {
    shift: 0,
    day,
    dayGain: 0
  };
  const base = assistantLifeRhythmShiftOn(rec, day);
  const dayGain = rec.day === day ? rec.dayGain : 0;
  const step = Math.max(0, Math.min(ASSISTANT_LIFE_RHYTHM_STEP, ASSISTANT_LIFE_RHYTHM_DAY_MAX - Math.abs(dayGain)));
  if (step <= 0) return state;
  const shift = Math.max(rng[0], Math.min(rng[1], base + dir * step));
  return {
    ...state,
    [id]: {
      shift: Math.round(shift * 1000) / 1000,
      day,
      dayGain: dayGain + dir * step
    }
  };
};
const assistantLifeRhythmLabel = shift => shift >= 0.3 ? '🌙 夜型ぎみ' : shift <= -0.3 ? '☀ 朝型ぎみ' : 'いつもどおり';
const assistantLifeRhythmMod = (shift, slotId, d) => {
  if (!shift) return 1;
  const s = Math.abs(shift);
  if (shift > 0) {
    if ((slotId === 'night' || slotId === 'late') && d === 'sleep') return 1 - 0.5 * s;
    if ((slotId === 'night' || slotId === 'late') && (d === 'idle' || d === 'practice' || d === 'cards' || d === 'snack')) return 1 + 0.6 * s;
    if (slotId === 'morning' && d === 'sleep') return 1 + s;
  } else {
    if (slotId === 'night' && d === 'sleep') return 1 + 0.8 * s;
    if (slotId === 'morning' && d === 'sleep') return 1 - 0.5 * s;
    if (slotId === 'morning' && (d === 'walk' || d === 'training')) return 1 + 0.5 * s;
  }
  return 1;
};
const ASSISTANT_LIFE_SLOT_MOD = Object.freeze({
  late: {
    sleep: 8,
    idle: 1.5,
    snack: 0.3,
    practice: 0.2,
    training: 0.2,
    walk: 0.2
  },
  morning: {
    walk: 2,
    sleep: 1.2,
    snack: 0.8
  },
  noon: {
    snack: 2
  },
  afternoon: {
    practice: 1.5,
    training: 1.5
  },
  evening: {
    snack: 1.3,
    cards: 1.3
  },
  night: {
    cards: 1.5,
    idle: 1.5,
    sleep: 2,
    walk: 0.5,
    practice: 0.6,
    training: 0.5,
    snack: 0.7
  }
});
const ASSISTANT_LIFE_MOOD_MOD = Object.freeze({
  happy: {
    social: 1.1,
    w: {}
  },
  lonely: {
    social: 1.5,
    w: {
      snack: 1.5,
      walk: 1.5,
      idle: 1.3
    }
  },
  restless: {
    social: 1.0,
    w: {
      walk: 2,
      practice: 1.3
    }
  },
  sulky: {
    social: 0.4,
    w: {
      idle: 2
    }
  },
  sleepy: {
    social: 0.5,
    w: {
      sleep: 3,
      idle: 2
    }
  },
  eager: {
    social: 1.0,
    w: {
      practice: 2,
      training: 2,
      cards: 1.3,
      battle: 1.5
    }
  }
});
const ASSISTANT_LIFE_TIERS = Object.freeze([{
  id: 'quiet',
  label: '静か',
  min: 0,
  mult: 1,
  cap: 20,
  moves: 6
}, {
  id: 'normal',
  label: 'ふつう',
  min: 20,
  mult: 1.25,
  cap: 30,
  moves: 10
}, {
  id: 'lively',
  label: 'にぎやか',
  min: 60,
  mult: 1.5,
  cap: 45,
  moves: 16
}, {
  id: 'festival',
  label: 'お祭り',
  min: 120,
  mult: 2,
  cap: 60,
  moves: 24
}]);
const ASSISTANT_LIFE_PLAY_POINTS = Object.freeze({
  rhythm: {
    amount: 2,
    dailyMax: null,
    label: 'モンヒロビートを1曲'
  },
  battle: {
    amount: 2,
    dailyMax: null,
    label: 'バトルを1回'
  },
  card: {
    amount: 3,
    dailyMax: null,
    label: 'MFバトルカードを1戦'
  },
  chat: {
    amount: 1,
    dailyMax: 20,
    label: '助手とおしゃべり1往復'
  },
  peer: {
    amount: 2,
    dailyMax: 30,
    label: '助手どうしを見守る・誘う・道具を贈る'
  }
});
const ASSISTANT_LIFE_STREAK_BONUS = Object.freeze([{
  days: 7,
  points: 10
}, {
  days: 3,
  points: 5
}]);
const ASSISTANT_LIFE_RECENT_SLOTS = 24;
const ASSISTANT_LIFE_SLOT_GAIN_RATE = 0.75;
const assistantLifeSlotGainOf = amount => Number.isFinite(amount) && amount > 0 ? Math.max(1, Math.round(amount * ASSISTANT_LIFE_SLOT_GAIN_RATE)) : null;
const assistantLifeEnabled = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLife === true;
const assistantLifePairKey = (a, b) => [String(a), String(b)].sort().join('-');
const assistantLifeDayKey = (now = Date.now()) => typeof jstDayKey4 === 'function' ? jstDayKey4(now) : new Date(Number(now) + 5 * 3600000).toISOString().slice(0, 10);
const ASSISTANT_LIFE_TIME_NAMES_FALLBACK = Object.freeze([[0, '深夜'], [6, '朝'], [10, '昼'], [16, '夕方'], [18, '夜']]);
const assistantLifeTimeNameOf = hour => {
  const h = (Math.floor(Number(hour)) % 24 + 24) % 24;
  const list = typeof TIME_OF_DAY_SLOTS !== 'undefined' && Array.isArray(TIME_OF_DAY_SLOTS) && TIME_OF_DAY_SLOTS.length ? TIME_OF_DAY_SLOTS.map(s => [s.from, s.label]) : ASSISTANT_LIFE_TIME_NAMES_FALLBACK;
  let name = list[0][1];
  for (const [from, label] of list) if (Number.isFinite(h) && h >= from) name = label;
  return name;
};
const ASSISTANT_LIFE_PER_DAY = 12;
const assistantLifeSixIndexOfHour = h => Math.max(0, ASSISTANT_LIFE_SLOTS.findIndex(s => h >= s.from && h < s.to));
const assistantLifeSlotBuild = (day, j, hourForV1) => {
  const i = assistantLifeSixIndexOfHour(j * 2 + 1);
  const six = ASSISTANT_LIFE_SLOTS[i];
  return {
    abs: day * ASSISTANT_LIFE_PER_DAY + j,
    j,
    i,
    id: six.id,
    label: typeof assistantLifeTimeNameOf === 'function' ? assistantLifeTimeNameOf(j * 2) : six.label,
    from: j * 2,
    to: j * 2 + 2,
    absV1: day * 6 + assistantLifeSixIndexOfHour(hourForV1)
  };
};
const assistantLifeSlotAt = (now = Date.now()) => {
  const t = Number(now) + 9 * 3600000;
  const day = Math.floor(t / 86400000);
  const h = new Date(t).getUTCHours();
  return assistantLifeSlotBuild(day, Math.floor(h / 2), h);
};
const assistantLifeSlotOfAbs = abs => {
  const a = Math.floor(Number(abs) || 0);
  const j = (a % ASSISTANT_LIFE_PER_DAY + ASSISTANT_LIFE_PER_DAY) % ASSISTANT_LIFE_PER_DAY;
  return assistantLifeSlotBuild(Math.floor((a - j) / ASSISTANT_LIFE_PER_DAY), j, j * 2);
};
const assistantLifeAbsV1ToV2 = abs => {
  const a = Math.floor(Number(abs));
  if (!Number.isFinite(a)) return null;
  const i = (a % 6 + 6) % 6;
  return Math.floor((a - i) / 6) * ASSISTANT_LIFE_PER_DAY + Math.floor(ASSISTANT_LIFE_SLOTS[i].from / 2);
};
const assistantLifeHash = str => {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = h << 13 | h >>> 19;
  }
  h = Math.imul(h ^ h >>> 16, 2246822507);
  h = Math.imul(h ^ h >>> 13, 3266489909);
  return (h ^= h >>> 16) >>> 0;
};
const assistantLifeRng = seed => {
  let a = assistantLifeHash(String(seed));
  return () => {
    a = a + 0x6D2B79F5 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
const assistantLifePickWeighted = (weights, rand) => {
  const entries = Object.entries(weights).filter(([, v]) => Number.isFinite(v) && v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (!entries.length || total <= 0) return null;
  let r = rand() * total;
  for (const [k, v] of entries) {
    r -= v;
    if (r < 0) return k;
  }
  return entries[entries.length - 1][0];
};
const assistantLifeTierOf = points => {
  const p = Math.max(0, Number(points) || 0);
  let tier = ASSISTANT_LIFE_TIERS[0];
  for (const t of ASSISTANT_LIFE_TIERS) if (p >= t.min) tier = t;
  return tier;
};
const assistantLifeTierIndex = tier => Math.max(0, ASSISTANT_LIFE_TIERS.findIndex(t => t.id === (tier && tier.id)));
const assistantLifeDecide = ({
  abs,
  members,
  bond = {},
  prev = null,
  recent = [],
  nudges = {},
  tier = ASSISTANT_LIFE_TIERS[0],
  salt = '',
  rhythmShift = {}
}) => {
  const slot = assistantLifeSlotOfAbs(abs);
  const ids = [...new Set((members || []).filter(id => ASSISTANT_LIFE_PREFS[id]))].sort();
  const rand = assistantLifeRng(`${salt}|${slot.abs}|${ids.join(',')}`);
  const gap = prev && Number.isFinite(prev.abs) ? slot.abs - prev.abs : Infinity;
  const inertia = gap === 1 ? 3 : gap >= 2 && gap <= 12 ? 1.5 : 0;
  const tierI = assistantLifeTierIndex(tier);
  const near = (r, n) => Number.isFinite(r.abs) && slot.abs - r.abs >= 0 && slot.abs - r.abs <= n;
  const recentOf = (kind, pred, n = ASSISTANT_LIFE_RECENT_SLOTS) => (recent || []).some(r => r && r.kind === kind && near(r, n) && pred(r));
  const hasPair = (r, a, b) => r.pair === assistantLifePairKey(a, b);
  const quarrelNow = (a, b) => {
    const qs = (recent || []).filter(r => r && r.kind === 'quarrel' && hasPair(r, a, b) && near(r, 6));
    if (!qs.length) return false;
    const last = Math.max(...qs.map(r => r.abs));
    return !(recent || []).some(r => r && r.kind === 'makeup' && hasPair(r, a, b) && r.abs >= last);
  };
  const invited = new Set((nudges.invite || []).filter(n => n && n.abs === slot.abs).map(n => n.id));
  const introduced = (nudges.introduce || []).filter(n => n && n.abs === slot.abs).map(n => n.pair);
  const prevPairs = new Set(gap === 1 && prev && Array.isArray(prev.groups) ? prev.groups.flatMap(g => {
    const o = [];
    for (let i = 0; i < g.ids.length; i++) for (let j = i + 1; j < g.ids.length; j++) o.push(assistantLifePairKey(g.ids[i], g.ids[j]));
    return o;
  }) : []);
  const wasLonely = new Set(prev && Array.isArray(prev.lonely) && gap >= 1 && gap <= 4 ? prev.lonely : []);
  const moods = {};
  for (const id of ids) {
    const w = {
      happy: 3,
      lonely: 1,
      restless: 1,
      sulky: 0.2,
      sleepy: 1,
      eager: 2
    };
    if (slot.id === 'late' || slot.id === 'night') w.sleepy *= 4;
    if (slot.id === 'morning') w.sleepy *= 2;
    const pm = prev && prev.moods && prev.moods[id];
    if (pm && w[pm] != null && inertia > 0) w[pm] *= inertia;
    if (wasLonely.has(id)) w.lonely *= 4;
    if (ids.some(o => o !== id && quarrelNow(id, o) && !introduced.includes(assistantLifePairKey(id, o)))) w.sulky *= 12;
    if (recentOf('gift', r => (r.ids || []).includes(id), 4) || recentOf('play', r => (r.ids || []).includes(id), 4)) w.happy *= 3;
    if (invited.has(id)) {
      w.happy *= 4;
      w.lonely *= 0.2;
    }
    w.eager *= 1 + 0.3 * tierI;
    w.happy *= 1 + 0.2 * tierI;
    moods[id] = assistantLifePickWeighted(w, rand) || 'happy';
  }
  const wantW = {};
  const doing = {};
  for (const id of ids) {
    const p = ASSISTANT_LIFE_PREFS[id];
    const w = {};
    for (const [d, v] of Object.entries(p.w)) {
      let x = v * ((ASSISTANT_LIFE_SLOT_MOD[slot.id] || {})[d] || 1) * (((p.slot || {})[slot.id] || {})[d] || 1);
      const rh = ASSISTANT_LIFE_RHYTHM[id];
      x *= (rh && rh.slot[slot.id] || {})[d] || 1;
      x *= assistantLifeRhythmMod(Number(rhythmShift[id]) || 0, slot.id, d);
      x *= ASSISTANT_LIFE_MOOD_MOD[moods[id]].w[d] || 1;
      w[d] = x;
    }
    wantW[id] = w;
    doing[id] = assistantLifePickWeighted(w, rand) || 'idle';
  }
  const wants = {};
  for (const id of ids) {
    const p = ASSISTANT_LIFE_PREFS[id];
    let x = p.social * ASSISTANT_LIFE_MOOD_MOD[moods[id]].social;
    if ((p.solo || []).includes(slot.id)) x *= 0.3;
    if (slot.id === 'late') x *= 0.3;
    if (!ASSISTANT_LIFE_DOINGS[doing[id]].group && !p.clingy) x *= 0.4;
    x *= 1 + 0.08 * tierI;
    wants[id] = invited.has(id) || introduced.some(k => k.split('-').includes(id)) || rand() < Math.min(0.95, x);
  }
  const lvOf = (a, b) => typeof assistantPeerBondLevel === 'function' ? assistantPeerBondLevel(bond[assistantLifePairKey(a, b)] || 0) : 1;
  const score = (a, b) => {
    if (quarrelNow(a, b) && !introduced.includes(assistantLifePairKey(a, b))) return -10;
    let s = 1 + lvOf(a, b) * 0.25;
    if (prevPairs.has(assistantLifePairKey(a, b))) s -= 1;
    if (doing[a] === doing[b] && ASSISTANT_LIFE_DOINGS[doing[a]].group) s += 1.5;
    if (recentOf('gift', r => hasPair(r, a, b), 6) || recentOf('play', r => hasPair(r, a, b), 6) || recentOf('makeup', r => hasPair(r, a, b), 6)) s += 1.5;
    if (introduced.includes(assistantLifePairKey(a, b))) s += 6;
    if (invited.has(a) || invited.has(b)) s += 3;
    if (ASSISTANT_LIFE_PREFS[a].caring && (wasLonely.has(b) || moods[b] === 'lonely')) s += 2;
    if (!ASSISTANT_LIFE_DOINGS[doing[b]].group && !ASSISTANT_LIFE_PREFS[a].caring) s -= 1.5;
    return s + rand() * 1.5;
  };
  const mutual = {};
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) mutual[assistantLifePairKey(ids[i], ids[j])] = score(ids[i], ids[j]) + score(ids[j], ids[i]);
  const mu = (a, b) => mutual[assistantLifePairKey(a, b)] ?? -Infinity;
  const free = new Set(ids.filter(id => wants[id]));
  const groups = [];
  const cand = Object.entries(mutual).filter(([k]) => {
    const [a, b] = k.split('-');
    return free.has(a) && free.has(b);
  }).sort((x, y) => y[1] - x[1]);
  for (const [k, v] of cand) {
    if (v <= 2) break;
    const [a, b] = k.split('-');
    if (!free.has(a) || !free.has(b)) continue;
    free.delete(a);
    free.delete(b);
    groups.push([a, b]);
  }
  const rest = [...free].sort();
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  for (const id of rest) {
    let best = null;
    let bestS = 2.5;
    for (const g of groups) {
      if (g.length >= 4) continue;
      const avg = g.reduce((s, m) => s + mu(id, m), 0) / g.length;
      if (g.some(m => mu(id, m) < 0)) continue;
      if (avg > bestS) {
        best = g;
        bestS = avg;
      }
    }
    if (best && rand() < (best.length === 2 ? 0.55 : 0.3)) {
      best.push(id);
      free.delete(id);
    }
  }
  const outGroups = groups.map(g => {
    const sum = {};
    for (const d of Object.keys(ASSISTANT_LIFE_DOINGS)) if (ASSISTANT_LIFE_DOINGS[d].group) sum[d] = g.reduce((s, m) => s + (wantW[m][d] || 0), 0);
    for (const m of g) if (ASSISTANT_LIFE_DOINGS[doing[m]].group) sum[doing[m]] = (sum[doing[m]] || 0) * 1.6;
    const d = assistantLifePickWeighted(sum, rand) || 'walk';
    const places = ASSISTANT_LIFE_DOINGS[d].places.filter(pl => pl !== 'home' || g.length >= 3);
    const place = places[Math.floor(rand() * places.length)] || 'plaza';
    return {
      ids: [...g].sort(),
      doing: d,
      place
    };
  });
  const solo = {};
  const lonely = [];
  const inGroup = new Set(outGroups.flatMap(g => g.ids));
  for (const id of ids) {
    if (inGroup.has(id)) {
      if (moods[id] === 'lonely') moods[id] = 'happy';
      continue;
    }
    const p = ASSISTANT_LIFE_PREFS[id];
    const quarrel = ids.some(o => o !== id && quarrelNow(id, o) && !introduced.includes(assistantLifePairKey(id, o)));
    const d = doing[id] === 'sleep' && wants[id] && !quarrel ? 'idle' : doing[id];
    const reason = quarrel ? 'distance' : wants[id] && d !== 'sleep' ? 'lonely' : 'mypace';
    if (reason === 'lonely') {
      moods[id] = 'lonely';
      lonely.push(id);
    }
    if (d === 'sleep') moods[id] = 'sleepy';
    const places = ASSISTANT_LIFE_DOINGS[d].places;
    const favOk = places.includes(p.fav);
    let place = favOk ? p.fav : places[Math.floor(rand() * places.length)];
    if (reason === 'lonely' && (d === 'idle' || d === 'sleep')) place = 'home';
    solo[id] = {
      doing: d,
      place,
      reason
    };
  }
  return {
    abs: slot.abs,
    slot: slot.id,
    moods,
    groups: outGroups,
    solo,
    lonely
  };
};
const assistantLifeDescribe = (life, nameOf = id => id) => {
  const out = [];
  for (const g of life && life.groups || []) out.push(`${g.ids.map(nameOf).join('・')}が${ASSISTANT_LIFE_PLACES[g.place]}で${ASSISTANT_LIFE_DOINGS[g.doing].label}`);
  for (const [id, s] of Object.entries(life && life.solo || {})) {
    const tail = s.reason === 'lonely' ? '(さみしそう)' : s.reason === 'distance' ? '(距離をおいている)' : '';
    out.push(`${nameOf(id)}は${ASSISTANT_LIFE_PLACES[s.place]}で${ASSISTANT_LIFE_DOINGS[s.doing].label}${tail}`);
  }
  return out;
};
const assistantLifeDayBefore = day => new Date(Date.parse(`${day}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
const assistantLifeStreakBonus = streak => {
  for (const b of ASSISTANT_LIFE_STREAK_BONUS) if (streak >= b.days) return b.points;
  return 0;
};
const assistantLifePlayForDay = (play, day) => {
  const p = play && typeof play === 'object' ? play : {};
  if (p.day === day) return p;
  const streak = p.day && p.day === assistantLifeDayBefore(day) ? (Number(p.streak) || 1) + 1 : 1;
  return {
    day,
    points: assistantLifeStreakBonus(streak),
    counts: {},
    lastDay: p.day || null,
    streak
  };
};
const assistantLifeAddPlayState = (play, kind, day) => {
  const def = ASSISTANT_LIFE_PLAY_POINTS[kind];
  const p = assistantLifePlayForDay(play, day);
  if (!def) return {
    play: p,
    gained: 0
  };
  const used = p.counts && p.counts[kind] || 0;
  const gain = def.dailyMax == null ? def.amount : Math.max(0, Math.min(def.amount, def.dailyMax - used));
  if (gain <= 0) return {
    play: p,
    gained: 0
  };
  const before = assistantLifeTierOf(p.points);
  const next = {
    ...p,
    points: (p.points || 0) + gain,
    counts: {
      ...(p.counts || {}),
      [kind]: used + gain
    }
  };
  const after = assistantLifeTierOf(next.points);
  return {
    play: next,
    gained: gain,
    tierUp: after.id !== before.id ? after : null
  };
};
const assistantLifeGainOpts = (play, day) => {
  const tier = assistantLifeTierOf(assistantLifePlayForDay(play, day).points);
  return {
    mult: tier.mult,
    cap: tier.cap,
    tier: tier.id
  };
};
const normalizeAssistantLifePlay = v => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || typeof v.day !== 'string') return {
    day: null,
    points: 0,
    counts: {},
    lastDay: null,
    streak: 0
  };
  const counts = {};
  if (v.counts && typeof v.counts === 'object' && !Array.isArray(v.counts)) for (const [k, n] of Object.entries(v.counts)) if ((ASSISTANT_LIFE_PLAY_POINTS[k] || k === 'watch') && Number.isFinite(n) && n >= 0) counts[k] = Math.floor(n);
  return {
    day: v.day,
    points: Number.isFinite(v.points) && v.points >= 0 ? Math.floor(v.points) : 0,
    counts,
    lastDay: typeof v.lastDay === 'string' ? v.lastDay : null,
    streak: Number.isFinite(v.streak) && v.streak >= 0 ? Math.floor(v.streak) : 0
  };
};
const normalizeAssistantLife = v => {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const ok = id => typeof id === 'string' && !!ASSISTANT_LIFE_PREFS[id];
  const moods = {};
  if (o.moods && typeof o.moods === 'object') for (const [id, m] of Object.entries(o.moods)) if (ok(id) && ASSISTANT_LIFE_MOODS[m]) moods[id] = m;
  const groups = Array.isArray(o.groups) ? o.groups.filter(g => g && Array.isArray(g.ids) && g.ids.length >= 2 && g.ids.every(ok) && ASSISTANT_LIFE_DOINGS[g.doing] && ASSISTANT_LIFE_PLACES[g.place]).map(g => ({
    ids: [...g.ids],
    doing: g.doing,
    place: g.place
  })) : [];
  const solo = {};
  if (o.solo && typeof o.solo === 'object') for (const [id, s] of Object.entries(o.solo)) if (ok(id) && s && ASSISTANT_LIFE_DOINGS[s.doing] && ASSISTANT_LIFE_PLACES[s.place]) solo[id] = {
    doing: s.doing,
    place: s.place,
    reason: ['lonely', 'mypace', 'distance'].includes(s.reason) ? s.reason : 'mypace'
  };
  for (const [id, s] of Object.entries(solo)) {
    if (s.doing === 'sleep') {
      if (s.reason === 'lonely') s.reason = 'mypace';
      moods[id] = 'sleepy';
    }
    if (!ASSISTANT_LIFE_DOINGS[s.doing].places.includes(s.place)) s.place = ASSISTANT_LIFE_DOINGS[s.doing].places[0];
  }
  const old = o.v !== 2;
  const absOf = x => old ? assistantLifeAbsV1ToV2(x) : Math.floor(x);
  const recent = Array.isArray(o.recent) ? o.recent.filter(r => r && typeof r.kind === 'string' && Number.isFinite(r.abs)).map(r => ({
    ...r,
    abs: absOf(r.abs)
  })).slice(-80) : [];
  const nudgeList = x => old ? [] : Array.isArray(x) ? x.filter(n => n && Number.isFinite(n.abs)).slice(-20) : [];
  const nudges = {
    invite: nudgeList(o.nudges && o.nudges.invite).filter(n => ok(n.id)),
    introduce: nudgeList(o.nudges && o.nudges.introduce).filter(n => typeof n.pair === 'string')
  };
  return {
    v: 2,
    salt: typeof o.salt === 'string' && o.salt ? o.salt : '',
    abs: Number.isFinite(o.abs) ? absOf(o.abs) : null,
    slot: typeof o.slot === 'string' ? o.slot : null,
    moods,
    groups,
    solo,
    lonely: Array.isArray(o.lonely) ? o.lonely.filter(id => ok(id) && !(solo[id] && solo[id].doing === 'sleep')) : [],
    recent,
    nudges,
    watched: Array.isArray(o.watched) ? o.watched.filter(k => typeof k === 'string').slice(-30) : []
  };
};
const ASSISTANT_LIFE_STORE = {
  state: {
    loaded: false,
    open: false,
    life: normalizeAssistantLife(null),
    play: normalizeAssistantLifePlay(null),
    seen: {},
    rhythm: {}
  },
  loading: null,
  listeners: new Set(),
  emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch {}
    }
  },
  set(patch) {
    this.state = {
      ...this.state,
      ...patch
    };
    this.emit();
  },
  load() {
    if (this.state.loaded) return Promise.resolve(this.state);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const [life, play, seen, rhythm] = await Promise.all([storeGet(ASSISTANT_LIFE_STORE_KEY, null, false), storeGet(ASSISTANT_LIFE_PLAY_KEY, null, false), storeGet('mh_assistant_peer_seen14_v1', null, false), storeGet(ASSISTANT_LIFE_RHYTHM_KEY, null, false)].map(p => Promise.resolve(p).catch(() => null)));
      const l = normalizeAssistantLife(life);
      if (!l.salt) l.salt = Math.random().toString(36).slice(2, 10);
      this.set({
        loaded: true,
        life: l,
        play: normalizeAssistantLifePlay(play),
        seen: normalizeAssistantLifeSeen(seen),
        rhythm: normalizeAssistantLifeRhythm(rhythm)
      });
      return this.state;
    })();
    return this.loading;
  }
};
const assistantLifeSaveLife = () => {
  try {
    storeSet(ASSISTANT_LIFE_STORE_KEY, ASSISTANT_LIFE_STORE.state.life, false);
  } catch {}
};
const assistantLifeSavePlay = () => {
  try {
    storeSet(ASSISTANT_LIFE_PLAY_KEY, ASSISTANT_LIFE_STORE.state.play, false);
  } catch {}
};
const assistantLifeNow = async ({
  members,
  now = Date.now()
} = {}) => {
  if (!assistantLifeEnabled()) return null;
  await ASSISTANT_LIFE_STORE.load();
  const slot = assistantLifeSlotAt(now);
  const cur = ASSISTANT_LIFE_STORE.state.life;
  const ids = [...new Set((members || []).filter(id => ASSISTANT_LIFE_PREFS[id]))].sort();
  const sameMembers = ids.join(',') === [...new Set([...cur.groups.flatMap(g => g.ids), ...Object.keys(cur.solo)])].sort().join(',');
  if (cur.abs === slot.abs && sameMembers) return cur;
  if (typeof ASSISTANT_PEER_STORE !== 'undefined') {
    try {
      await ASSISTANT_PEER_STORE.load();
    } catch {}
  }
  const bond = typeof ASSISTANT_PEER_STORE !== 'undefined' && ASSISTANT_PEER_STORE.state && ASSISTANT_PEER_STORE.state.bond || {};
  const day = assistantLifeDayKey(now);
  const tier = assistantLifeTierOf(assistantLifePlayForDay(ASSISTANT_LIFE_STORE.state.play, day).points);
  const prev = cur.abs != null && cur.abs < slot.abs ? cur : null;
  const rhythmShift = {};
  for (const id of ids) rhythmShift[id] = assistantLifeRhythmShiftOn((ASSISTANT_LIFE_STORE.state.rhythm || {})[id], day);
  const decided0 = assistantLifeDecide({
    abs: slot.abs,
    members: ids,
    bond,
    prev,
    recent: cur.recent,
    nudges: cur.nudges,
    tier,
    salt: cur.salt,
    rhythmShift
  });
  if (typeof ASSISTANT_LIFE_PLAN_STORE !== 'undefined' && typeof assistantLifePlanOn === 'function' && assistantLifePlanOn()) {
    try {
      await ASSISTANT_LIFE_PLAN_STORE.load();
    } catch {}
  }
  const decided1 = typeof assistantLifePlanOnDecide === 'function' ? assistantLifePlanOnDecide(decided0, cur.salt) : decided0;
  if (typeof ASSISTANT_LIFE_BODY_STORE !== 'undefined' && typeof assistantLifeBodyOn === 'function' && assistantLifeBodyOn()) {
    try {
      await ASSISTANT_LIFE_BODY_STORE.load();
    } catch {}
  }
  const decided = typeof assistantLifeBodyOnDecide === 'function' ? assistantLifeBodyOnDecide(decided1, cur.salt) : decided1;
  const keep = n => n.abs >= slot.abs;
  const life = {
    ...cur,
    ...decided,
    watched: [],
    recent: cur.recent.filter(r => slot.abs - r.abs <= ASSISTANT_LIFE_RECENT_SLOTS),
    nudges: {
      invite: cur.nudges.invite.filter(keep),
      introduce: cur.nudges.introduce.filter(keep)
    }
  };
  ASSISTANT_LIFE_STORE.set({
    life
  });
  assistantLifeSaveLife();
  if (typeof assistantLifeDiaryOnSlot === 'function') {
    try {
      assistantLifeDiaryOnSlot(life, slot, now);
    } catch {}
  }
  if (typeof assistantLifeBodyOnSlot === 'function') {
    try {
      assistantLifeBodyOnSlot(life, slot);
    } catch {}
  }
  if (typeof amgtOnLifeSlot === 'function') {
    try {
      amgtOnLifeSlot(life, slot, now);
    } catch {}
  }
  if (typeof assistantLifeFriendOnSlot === 'function') {
    try {
      void assistantLifeFriendOnSlot(life, slot, now);
    } catch {}
  }
  if (typeof assistantLifeFindOnSlot === 'function') {
    try {
      void assistantLifeFindOnSlot(life, slot, now);
    } catch {}
  }
  if (typeof assistantLifeRelTick === 'function') {
    try {
      void assistantLifeRelTick(now);
    } catch {}
  }
  return life;
};
const assistantLifeNote = async (kind, {
  pair = null,
  ids = null,
  now = Date.now()
} = {}) => {
  if (!assistantLifeEnabled()) return;
  await ASSISTANT_LIFE_STORE.load();
  const life = ASSISTANT_LIFE_STORE.state.life;
  const abs = assistantLifeSlotAt(now).abs;
  const ids2 = ids || (pair ? String(pair).split('-') : []);
  const rec = {
    kind,
    abs,
    pair: pair || (ids2.length === 2 ? assistantLifePairKey(ids2[0], ids2[1]) : null),
    ids: ids2
  };
  ASSISTANT_LIFE_STORE.set({
    life: {
      ...life,
      recent: [...life.recent, rec].slice(-80)
    }
  });
  assistantLifeSaveLife();
};
const assistantLifeRhythmPlay = (id, now = Date.now()) => {
  if (!assistantLifeEnabled() || !ASSISTANT_LIFE_STORE.state.loaded) return;
  const hour = new Date(Number(now) + 9 * 3600000).getUTCHours();
  const next = assistantLifeRhythmPlayState(ASSISTANT_LIFE_STORE.state.rhythm || {}, id, hour, assistantLifeDayKey(now));
  if (next === ASSISTANT_LIFE_STORE.state.rhythm) return;
  ASSISTANT_LIFE_STORE.set({
    rhythm: next
  });
  try {
    storeSet(ASSISTANT_LIFE_RHYTHM_KEY, next, false);
  } catch {}
};
const assistantLifeNudge = async (kind, value, now = Date.now()) => {
  if (!assistantLifeEnabled()) return false;
  await ASSISTANT_LIFE_STORE.load();
  const life = ASSISTANT_LIFE_STORE.state.life;
  const abs = assistantLifeSlotAt(now).abs + 1;
  const nudges = {
    ...life.nudges
  };
  if (kind === 'invite' && ASSISTANT_LIFE_PREFS[value]) nudges.invite = [...nudges.invite.filter(n => !(n.id === value && n.abs === abs)), {
    id: value,
    abs
  }];
  if (kind === 'invite' && ASSISTANT_LIFE_PREFS[value]) assistantLifeRhythmPlay(value, now);else if (kind === 'introduce' && Array.isArray(value) && value.length === 2) {
    const pair = assistantLifePairKey(value[0], value[1]);
    nudges.introduce = [...nudges.introduce.filter(n => !(n.pair === pair && n.abs === abs)), {
      pair,
      abs
    }];
  } else return false;
  ASSISTANT_LIFE_STORE.set({
    life: {
      ...life,
      nudges
    }
  });
  assistantLifeSaveLife();
  void assistantLifeAddPlay('peer');
  return true;
};
const assistantLifeAddPlay = async (kind, now = Date.now()) => {
  if ((kind === 'chat' || kind === 'peer') && typeof missionNotify === 'function') missionNotify('assistantTouch');
  if (!assistantLifeEnabled()) return {
    gained: 0
  };
  await ASSISTANT_LIFE_STORE.load();
  const r = assistantLifeAddPlayState(ASSISTANT_LIFE_STORE.state.play, kind, assistantLifeDayKey(now));
  if (r.gained > 0) {
    ASSISTANT_LIFE_STORE.set({
      play: r.play
    });
    assistantLifeSavePlay();
  }
  return r;
};
const assistantLifeGainOptsNow = (now = Date.now()) => {
  if (!assistantLifeEnabled() || !ASSISTANT_LIFE_STORE.state.loaded) return null;
  return assistantLifeGainOpts(ASSISTANT_LIFE_STORE.state.play, assistantLifeDayKey(now));
};
const useAssistantLifeState = () => {
  const [st, setSt] = React.useState(ASSISTANT_LIFE_STORE.state);
  React.useEffect(() => {
    ASSISTANT_LIFE_STORE.listeners.add(setSt);
    ASSISTANT_LIFE_STORE.load().then(s => setSt(s)).catch(() => {});
    return () => {
      ASSISTANT_LIFE_STORE.listeners.delete(setSt);
    };
  }, []);
  return st;
};
const ASSISTANT_LIFE_SEEN_KEY = 'mh_assistant_peer_seen14_v1';
const ASSISTANT_LIFE_SEEN_DAYS = 14;
const ASSISTANT_LIFE_SEEN_MAX = 4000;
const assistantLifeLvBand = lv => lv >= 7 ? '7-10' : lv >= 4 ? '4-6' : '1-3';
const ASSISTANT_LIFE_BAND_RANK = Object.freeze({
  '1-3': 0,
  '4-6': 1,
  '7-10': 2
});
const assistantLifePlaceType = (who, place) => place === 'home' ? 'home' : ASSISTANT_LIFE_PREFS[who] && ASSISTANT_LIFE_PREFS[who].fav === place ? 'fav' : 'other';
const normalizeAssistantLifeSeen = (v, today = assistantLifeDayKey()) => {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  const limit = Date.parse(`${today}T00:00:00Z`) - ASSISTANT_LIFE_SEEN_DAYS * 86400000;
  const rows = Object.entries(v).filter(([id, d]) => typeof id === 'string' && typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Date.parse(`${d}T00:00:00Z`) > limit);
  rows.sort((x, y) => x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0);
  for (const [id, d] of rows.slice(-ASSISTANT_LIFE_SEEN_MAX)) out[id] = d;
  return out;
};
const assistantLifeMarkSeen = (talk, now = Date.now()) => {
  if (!assistantLifeEnabled() || !talk || !talk.id || talk.gen) return;
  const day = assistantLifeDayKey(now);
  const seen = {
    ...(ASSISTANT_LIFE_STORE.state.seen || {})
  };
  for (const id of Array.isArray(talk.parts) && talk.parts.length ? talk.parts : [talk.id]) seen[id] = day;
  const next = normalizeAssistantLifeSeen(seen, day);
  ASSISTANT_LIFE_STORE.set({
    seen: next
  });
  try {
    storeSet(ASSISTANT_LIFE_SEEN_KEY, next, false);
  } catch {}
};
let assistantLifeTalkCache = null;
const ASSISTANT_LIFE_TALK_PLACE_WORDS = Object.freeze([['練習スタジオ', 'studio'], ['おやつ屋', 'cafe'], ['カード部屋', 'cardroom'], ['育成場', 'ranch'], ['図書室', 'library'], ['マーケット', 'market'], ['ひなたの丘', 'hill'], ['中庭', 'garden'], ['広場', 'plaza']]);
const assistantLifeTalkAt = (t, keys = t && t.keys || {}) => {
  if (keys.place && ASSISTANT_LIFE_PLACES[keys.place]) return keys.place;
  const txt = (t && t.lines || []).map(l => l && l.t || '').join('\n');
  for (const [w, place] of ASSISTANT_LIFE_TALK_PLACE_WORDS) if (txt.includes(w)) return place;
  return null;
};
const ASSISTANT_LIFE_TALK_TOD_RULES = Object.freeze([[/朝の/, ['morning']], [/寝る前/, ['night']], [/夕方にな/, ['morning', 'noon']], [/昼寝/, ['morning', 'noon', 'evening']]]);
const assistantLifeTalkTods = t => {
  const txt = (t && t.lines || []).map(l => l && l.t || '').join('\n');
  let ok = null;
  for (const [re, tods] of ASSISTANT_LIFE_TALK_TOD_RULES) if (re.test(txt)) ok = ok ? ok.filter(x => tods.includes(x)) : [...tods];
  return ok;
};
const assistantLifeLookNow = () => {
  try {
    return typeof assistantLifeTimeLook === 'function' ? assistantLifeTimeLook() : null;
  } catch (_) {
    return null;
  }
};
const assistantLifePlaceLabel = p => typeof assistantLifePlaceShow === 'function' ? assistantLifePlaceShow(p) : ASSISTANT_LIFE_PLACES[p];
const assistantLifeTalkSet = () => {
  if (assistantLifeTalkCache) return assistantLifeTalkCache;
  const raw = typeof ASSISTANT_LIFE_TALKS !== 'undefined' && Array.isArray(ASSISTANT_LIFE_TALKS) ? ASSISTANT_LIFE_TALKS : [];
  const out = {
    solo: [],
    breeder: [],
    invite: [],
    pair: [],
    trio: [],
    anyTrio: []
  };
  const okLines = a => Array.isArray(a) && a.length > 0 && a.every(l => l && typeof l.who === 'string' && typeof l.t === 'string');
  for (const t of raw) {
    if (!t || typeof t.id !== 'string' || !okLines(t.lines)) continue;
    const keys = t.keys && typeof t.keys === 'object' ? t.keys : {};
    const base = {
      id: t.id,
      keys,
      lines: t.lines,
      lv: 1,
      scene: 'any',
      life: true,
      at: assistantLifeTalkAt(t, keys),
      tods: assistantLifeTalkTods(t)
    };
    if (t.kind === 'solo') out.solo.push({
      ...base,
      kind: 'life-solo',
      who: t.who,
      pair: [t.who],
      line: t.line === 'feel' ? 'feel' : 'scene'
    });else if (t.kind === 'breeder') out.breeder.push({
      ...base,
      kind: 'life-breeder',
      who: t.who,
      pair: [t.who]
    });else if (t.kind === 'invite' && t.from) out.invite.push({
      ...base,
      kind: 'life-invite',
      who: t.who,
      from: t.from,
      pair: [t.from, t.who]
    });else if (t.kind === 'pair' && Array.isArray(t.pair)) out.pair.push({
      ...base,
      pair: [...t.pair].sort()
    });else if (t.kind === 'trio' && t.any && Array.isArray(t.pair)) out.anyTrio.push({
      ...base,
      pair: [...t.pair].sort(),
      anyTrio: true
    });else if (t.kind === 'trio' && Array.isArray(t.trio)) out.trio.push({
      ...base,
      kind: 'trio',
      trio: [...t.trio].sort()
    });
  }
  assistantLifeTalkCache = out;
  return out;
};
const assistantLifeAlbumTalks = () => {
  const x = assistantLifeTalkSet();
  return [...x.pair, ...x.anyTrio, ...x.trio, ...(typeof assistantLifeDailyAlbumTalks === 'function' ? assistantLifeDailyAlbumTalks() : []), ...(typeof assistantLifeFurnAlbumTalks === 'function' ? assistantLifeFurnAlbumTalks() : []), ...(typeof assistantLifeRelAlbumTalks === 'function' ? assistantLifeRelAlbumTalks() : [])];
};
const assistantLifeFillHoles = (text, talk) => {
  const c = talk && talk.ctx || {};
  const k = talk && talk.keys || {};
  const doing = ASSISTANT_LIFE_DOINGS[c.doing] ? c.doing : ASSISTANT_LIFE_DOINGS[k.doing] ? k.doing : ASSISTANT_LIFE_DOINGS[talk && talk.lifeDoing] ? talk.lifeDoing : 'walk';
  const place = ASSISTANT_LIFE_PLACES[c.place] ? c.place : ASSISTANT_LIFE_PLACES[k.place] ? k.place : ASSISTANT_LIFE_DOINGS[doing].places[0];
  return String(text).replace(/\{place\}/g, ASSISTANT_LIFE_PLACES[place]).replace(/\{doing_te\}/g, ASSISTANT_LIFE_DOINGS[doing].te).replace(/\{doing\}/g, ASSISTANT_LIFE_DOINGS[doing].label);
};
const assistantLifeChoose = (cands, want, relax, seen, rand = Math.random) => {
  const fit = (keys, skip) => Object.entries(want).every(([k, v]) => skip.has(k) || v == null || keys[k] == null || keys[k] === v);
  const weight = keys => Object.entries(want).reduce((w, [k, v]) => v != null && keys[k] === v ? w * (k === 'air' ? 4 : 2) : w, 1);
  let firstPool = null;
  for (let n = 0; n <= relax.length; n++) {
    const skip = new Set(relax.slice(0, n));
    const pool = cands.filter(c => fit(c.keys || {}, skip));
    if (!pool.length) continue;
    if (!firstPool) firstPool = pool;
    const fresh = pool.filter(c => !(seen && seen[c.talk.id]));
    if (!fresh.length) continue;
    const sum = fresh.reduce((x, c) => x + weight(c.keys || {}), 0);
    let r = rand() * sum;
    for (const c of fresh) {
      r -= weight(c.keys || {});
      if (r <= 0) return c.talk;
    }
    return fresh[fresh.length - 1].talk;
  }
  if (!firstPool) return null;
  return [...firstPool].sort((x, y) => String((seen || {})[x.talk.id] || '').localeCompare(String((seen || {})[y.talk.id] || '')))[0].talk;
};
const assistantLifeWithCtx = (talk, ctx) => talk ? {
  ...talk,
  ctx: {
    ...(talk.ctx || {}),
    ...ctx
  }
} : null;
const assistantLifeAirOf = (life, a, b) => {
  const key = assistantLifePairKey(a, b);
  const now = life && Number.isFinite(life.abs) ? life.abs : 0;
  const rs = (life && life.recent || []).filter(r => r && r.pair === key && Number.isFinite(r.abs) && now - r.abs >= 0 && now - r.abs <= ASSISTANT_LIFE_RECENT_SLOTS);
  const lastQ = Math.max(-Infinity, ...rs.filter(r => r.kind === 'quarrel').map(r => r.abs));
  const lastM = Math.max(-Infinity, ...rs.filter(r => r.kind === 'makeup').map(r => r.abs));
  if (lastM >= lastQ && lastM > -Infinity && now - lastM <= 12) return 'makeup';
  if (lastQ > -Infinity && lastQ > lastM) return 'after';
  return 'normal';
};
const assistantLifeLevelOf = (peerSt, a, b) => typeof assistantPeerLevel === 'function' ? assistantPeerLevel(peerSt, a, b) : 1;
const assistantLifeOldPairCands = (pair, lv) => {
  if (typeof assistantPeerTalkList !== 'function') return [];
  const ev = typeof assistantPeerExtraTalks === 'function' ? assistantPeerExtraTalks().events : [];
  return [...assistantPeerTalkList(), ...ev].filter(t => t && Array.isArray(t.pair) && !t.special && !t.when && !t.gen && !t.similar && t.kind !== 'quarrel' && t.kind !== 'makeup' && assistantLifePairKey(t.pair[0], t.pair[1]) === assistantLifePairKey(pair[0], pair[1]) && lv >= (t.lv || 1)).map(t => ({
    talk: t,
    keys: {
      doing: t.lifeDoing || null,
      lv: t.lifeLv || null
    }
  }));
};
const assistantLifePickPairTalk = (pair, group, peerSt, life, seen, rand = Math.random) => {
  const [a, b] = [...pair].sort();
  const key = assistantLifePairKey(a, b);
  const lv = assistantLifeLevelOf(peerSt, a, b);
  const ctx = {
    place: group.place,
    doing: group.doing
  };
  const quarrels = typeof assistantPeerExtraTalks === 'function' ? assistantPeerExtraTalks().quarrels : typeof assistantLifeRelQuarrels === 'function' ? assistantLifeRelQuarrels(true) : [];
  const q = peerSt && peerSt.quarrel || {
    pending: null,
    done: []
  };
  if (q.pending && q.pending.pair === key) {
    const rm = typeof assistantLifeRelPickMend === 'function' ? assistantLifeRelPickMend({
      ...q.pending,
      ids: [a, b]
    }, group, peerSt, seen, rand) : null;
    if (rm) return assistantLifeWithCtx(rm, ctx);
    const mk = quarrels.find(t => t.kind === 'makeup' && t.quarrelId === q.pending.id);
    if (mk) return assistantLifeWithCtx(mk, ctx);
  }
  const moods = life && life.moods || {};
  const grumpy = [a, b].some(id => moods[id] === 'sulky' || moods[id] === 'restless');
  const cooling = typeof assistantLifeRelCooling === 'function' && assistantLifeRelCooling(key);
  if (!q.pending && !cooling && lv >= 2 && rand() < (grumpy ? 0.3 : 0.05)) {
    const qs = quarrels.filter(t => t.kind === 'quarrel' && assistantLifePairKey(t.pair[0], t.pair[1]) === key && !(seen && seen[t.id]));
    if (qs.length) return assistantLifeWithCtx(qs[Math.floor(rand() * qs.length)], ctx);
  }
  const rp = typeof assistantLifeRelPickPair === 'function' ? assistantLifeRelPickPair([a, b], group, peerSt, life, seen, rand) : null;
  if (rp) return assistantLifeWithCtx(rp, ctx);
  const band = assistantLifeLvBand(lv);
  const air = assistantLifeAirOf(life, a, b);
  const okBand = x => x == null || (ASSISTANT_LIFE_BAND_RANK[x] ?? 0) <= ASSISTANT_LIFE_BAND_RANK[band];
  const okAir = x => x == null || x === 'normal' || x === air;
  const cands = [...assistantLifeTalkSet().pair.filter(t => assistantLifePairKey(t.pair[0], t.pair[1]) === key).map(t => ({
    talk: t,
    keys: {
      doing: t.keys.doing || null,
      lv: t.keys.lv || null,
      air: t.keys.air || null
    }
  })), ...assistantLifeOldPairCands([a, b], lv)].filter(c => okBand(c.keys.lv) && okAir(c.keys.air));
  return assistantLifeWithCtx(assistantLifeChoose(cands, {
    air: air === 'normal' ? null : air,
    doing: group.doing,
    lv: band
  }, ['doing', 'lv'], seen, rand), ctx);
};
const assistantLifePickGroupTalk = (group, peerSt, life = ASSISTANT_LIFE_STORE.state.life, rand = Math.random) => {
  if (!group || !Array.isArray(group.ids) || group.ids.length < 2) return null;
  const seen = ASSISTANT_LIFE_STORE.state.seen || {};
  const ids = group.ids;
  const ctx = {
    place: group.place,
    doing: group.doing
  };
  if (ids.length === 2) return assistantLifePickPairTalk(ids, group, peerSt, life, seen, rand);
  const rg = typeof assistantLifeRelPickGroup === 'function' ? assistantLifeRelPickGroup(group, peerSt, life, seen, rand) : null;
  if (rg) return assistantLifeWithCtx(rg.trio ? rg : {
    ...rg,
    trio: [...ids]
  }, ctx);
  const trioLv = typeof ASSISTANT_PEER_TRIO_LV !== 'undefined' ? ASSISTANT_PEER_TRIO_LV : 2;
  const pairsOk = m => {
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (assistantLifeLevelOf(peerSt, m[i], m[j]) < trioLv) return false;
    return true;
  };
  const oldTrios = typeof assistantPeerExtraTalks === 'function' ? assistantPeerExtraTalks().trios : [];
  const fitsSize = t => ids.length <= 3 || !(t.lines || []).some(l => /3人|三人/.test(l.t || ''));
  const fixed = [...assistantLifeTalkSet().trio, ...oldTrios.filter(t => !t.similar)].filter(t => Array.isArray(t.trio) && t.trio.every(id => ids.includes(id)) && pairsOk(t.trio) && fitsSize(t)).map(t => ({
    talk: t,
    keys: {
      doing: t.keys && t.keys.doing || t.lifeDoing || null
    }
  }));
  const freshFixed = fixed.filter(c => !seen[c.talk.id]);
  if (freshFixed.length) return assistantLifeWithCtx(assistantLifeChoose(freshFixed, {
    doing: group.doing
  }, ['doing'], seen, rand), ctx);
  const any = assistantLifeTalkSet().anyTrio.filter(t => t.pair.every(id => ids.includes(id)) && fitsSize(t)).map(t => ({
    talk: t,
    keys: {
      doing: t.keys.doing || null
    }
  }));
  const freshAny = any.filter(c => !seen[c.talk.id]);
  if (freshAny.length) return assistantLifeWithCtx({
    ...assistantLifeChoose(freshAny, {
      doing: group.doing
    }, ['doing'], seen, rand),
    kind: 'trio',
    trio: [...ids]
  }, ctx);
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i], ids[j]]);
  const w = pairs.map(p => 1 + assistantLifeLevelOf(peerSt, p[0], p[1]));
  let r = rand() * w.reduce((x, y) => x + y, 0);
  let pick = pairs[pairs.length - 1];
  for (let i = 0; i < pairs.length; i++) {
    r -= w[i];
    if (r <= 0) {
      pick = pairs[i];
      break;
    }
  }
  return assistantLifePickPairTalk(pick, group, peerSt, life, seen, rand) || (fixed.length ? assistantLifeWithCtx(assistantLifeChoose(fixed, {
    doing: group.doing
  }, ['doing'], seen, rand), ctx) : null);
};
const assistantLifePickHomeTalk = (peerSt, {
  selectedId,
  metIds,
  rand = Math.random
} = {}) => {
  if (!assistantLifeEnabled() || !ASSISTANT_LIFE_STORE.state.loaded) return null;
  const met = new Set(metIds || []);
  const groups = (ASSISTANT_LIFE_STORE.state.life && ASSISTANT_LIFE_STORE.state.life.groups || []).filter(g => g.ids.every(id => met.has(id)));
  if (!groups.length) return null;
  const w = groups.map(g => g.ids.includes(selectedId) ? 3 : 1);
  let r = rand() * w.reduce((x, y) => x + y, 0);
  let g = groups[groups.length - 1];
  for (let i = 0; i < groups.length; i++) {
    r -= w[i];
    if (r <= 0) {
      g = groups[i];
      break;
    }
  }
  return assistantLifePickGroupTalk(g, peerSt, ASSISTANT_LIFE_STORE.state.life, rand);
};
const assistantLifePickSoloTalk = (id, life = ASSISTANT_LIFE_STORE.state.life, peerSt = typeof ASSISTANT_PEER_STORE !== 'undefined' ? ASSISTANT_PEER_STORE.state : null, rand = Math.random) => {
  const s = life && life.solo && life.solo[id];
  if (!s) return null;
  const seen = ASSISTANT_LIFE_STORE.state.seen || {};
  const ctx = {
    place: s.place,
    doing: s.doing
  };
  const mood = (life.moods || {})[id] || null;
  const q = peerSt && peerSt.quarrel || {};
  if (s.reason === 'distance' && q.pending && String(q.pending.pair).split('-').includes(id) && typeof assistantPeerExtraTalks === 'function') {
    const qt = assistantPeerExtraTalks().quarrels.find(t => t.id === q.pending.id && t.kind === 'quarrel');
    if (qt && Array.isArray(qt.distance) && qt.distance.length) return assistantLifeWithCtx({
      id: `${qt.id}-distance`,
      kind: 'life-distance',
      pair: qt.pair,
      lines: qt.distance,
      lv: 1,
      scene: 'any'
    }, ctx);
  }
  const keysOf = t => ({
    pt: t.keys.place ? assistantLifePlaceType(id, t.keys.place) : null,
    mood: t.keys.mood || null,
    why: t.keys.why || null,
    doing: t.keys.doing || null
  });
  const want = {
    pt: assistantLifePlaceType(id, s.place),
    mood,
    why: s.reason === 'distance' ? null : s.reason,
    doing: s.doing
  };
  const T = assistantLifeTalkSet();
  const look = assistantLifeLookNow();
  const here = t => (t.at == null || t.at === s.place) && (!t.tods || !look || t.tods.includes(look));
  const br = T.breeder.filter(t => t.who === id && here(t)).map(t => ({
    talk: t,
    keys: keysOf(t)
  }));
  if (br.length && rand() < 0.3) {
    const t = assistantLifeChoose(br, want, ['doing', 'why', 'mood', 'pt'], seen, rand);
    if (t && !seen[t.id]) return assistantLifeWithCtx(t, ctx);
  }
  const mine = T.solo.filter(t => t.who === id && here(t));
  const ok = c => c.keys.pt == null || c.keys.pt === want.pt;
  const scene = assistantLifeChoose(mine.filter(t => t.line === 'scene').map(t => ({
    talk: t,
    keys: keysOf(t)
  })).filter(ok), want, ['doing', 'why', 'mood'], seen, rand);
  const feel = assistantLifeChoose(mine.filter(t => t.line === 'feel').map(t => ({
    talk: t,
    keys: keysOf(t)
  })).filter(ok), want, ['doing', 'why', 'mood'], seen, rand);
  const parts = [scene, feel].filter(Boolean);
  if (!parts.length) return null;
  return assistantLifeWithCtx({
    id: parts.map(t => t.id).join('+'),
    kind: 'life-solo',
    pair: [id],
    parts: parts.map(t => t.id),
    lines: parts.flatMap(t => t.lines),
    keys: parts[0].keys,
    lv: 1,
    scene: 'any'
  }, ctx);
};
const assistantLifePickCallTalk = (id, life = ASSISTANT_LIFE_STORE.state.life, rand = Math.random) => {
  const seen = ASSISTANT_LIFE_STORE.state.seen || {};
  const g = life && (life.groups || []).find(x => x.ids.includes(id));
  const s = life && life.solo && life.solo[id] || (g ? {
    place: g.place,
    doing: g.doing
  } : {
    place: 'home',
    doing: 'idle'
  });
  const ctx = {
    place: s.place,
    doing: s.doing
  };
  const keysOf = t => ({
    pt: t.keys && t.keys.place ? assistantLifePlaceType(id, t.keys.place) : null,
    mood: t.keys && t.keys.mood || null,
    why: t.keys && t.keys.why || null,
    doing: t.keys && t.keys.doing || null
  });
  const want = {
    pt: assistantLifePlaceType(id, s.place),
    mood: (life && life.moods || {})[id] || null,
    why: s.reason && s.reason !== 'distance' ? s.reason : null,
    doing: s.doing
  };
  const look = assistantLifeLookNow();
  const cands = assistantLifeTalkSet().breeder.filter(t => t.who === id && (t.at == null || t.at === s.place) && (!t.tods || !look || t.tods.includes(look)) && (t.lines || []).every(l => l.who === id)).map(t => ({
    talk: t,
    keys: keysOf(t)
  }));
  if (!cands.length) return null;
  const t = assistantLifeChoose(cands, want, ['doing', 'why', 'mood', 'pt'], seen, rand);
  return t ? assistantLifeWithCtx({
    ...t,
    pair: Array.isArray(t.pair) && t.pair.length ? t.pair : [id]
  }, ctx) : null;
};
const assistantLifePickInviteTalk = (id, life = ASSISTANT_LIFE_STORE.state.life, peerSt = typeof ASSISTANT_PEER_STORE !== 'undefined' ? ASSISTANT_PEER_STORE.state : null, rand = Math.random) => {
  const s = life && life.solo && life.solo[id];
  if (!s) return null;
  const seen = ASSISTANT_LIFE_STORE.state.seen || {};
  const mood = (life.moods || {})[id];
  const answer = mood === 'sulky' ? 'shy' : s.reason === 'mypace' ? rand() < 0.6 ? 'decline' : 'glad' : rand() < 0.8 ? 'glad' : 'shy';
  const others = [...(life.groups || []).flatMap(g => g.ids), ...Object.keys(life.solo || {})].filter(x => x !== id);
  const cands = assistantLifeTalkSet().invite.filter(t => t.who === id && others.includes(t.from)).map(t => ({
    talk: t,
    keys: {
      answer: t.keys.answer || null,
      from: t.from
    }
  }));
  const best = [...new Set(cands.map(c => c.talk.from))].sort((x, y) => assistantLifeLevelOf(peerSt, y, id) - assistantLifeLevelOf(peerSt, x, id))[0] || null;
  const t = assistantLifeChoose(cands, {
    answer,
    from: best
  }, ['from', 'answer'], seen, rand);
  if (!t) return null;
  const g = (life.groups || []).find(x => x.ids.includes(t.from));
  return assistantLifeWithCtx(t, g ? {
    place: g.place,
    doing: g.doing
  } : {
    place: s.place,
    doing: s.doing
  });
};
const ASSISTANT_LIFE_ITEM_KINDS = Object.freeze((typeof ASSISTANT_LIFE_GIFTS !== 'undefined' && Array.isArray(ASSISTANT_LIFE_GIFTS) ? ASSISTANT_LIFE_GIFTS : []).map(g => Object.freeze({
  kind: g.kind,
  itemId: g.itemId,
  what: g.what
})));
const ASSISTANT_LIFE_ITEM_INTRO_KEY = 'mh_assistant_life_item_intro_v1';
const assistantLifeItemInfo = kind => {
  const g = typeof assistantLifeGiftOf === 'function' ? assistantLifeGiftOf(kind) : null;
  if (!g) return null;
  return {
    kind: g.kind,
    itemId: g.itemId,
    what: g.what,
    name: g.name,
    emoji: g.emoji,
    cost: g.cost,
    peerAmt: g.peer,
    playerAmt: g.player
  };
};
const assistantLifeItemInfos = () => (typeof assistantLifeGiftKinds === 'function' ? assistantLifeGiftKinds() : []).map(g => assistantLifeItemInfo(g.kind)).filter(Boolean);
const assistantLifeItemDesc = item => {
  if (!item) return '';
  if (!assistantLifeEnabled()) return item.desc || '';
  const k = ASSISTANT_LIFE_ITEM_KINDS.find(x => x.itemId === item.id);
  if (!k) return item.desc || '';
  const info = assistantLifeItemInfo(k.kind);
  return `${k.what}。助手2人に贈ると、2人の友情Lv +${info.peerAmt}・2人それぞれとあなたの仲良し度 +${info.playerAmt}(好きな物なら多め・苦手な物なら少なめ)・2人のひとこと。HOME の「🏡 助手ライフ」で、一緒にいる2人に贈る。同じ道具は1日1回・合わせて1日3回まで(朝4時に戻る)。ビートP交換所で手に入る。`;
};
const assistantLifePairHint = (peerSt, life, a, b) => {
  const pts = peerSt && peerSt.bond && peerSt.bond[assistantLifePairKey(a, b)] || 0;
  const levels = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : [];
  const lv = typeof assistantPeerBondLevel === 'function' ? assistantPeerBondLevel(pts) : 1;
  const cur = levels.find(x => x.level === lv);
  const next = levels.find(x => x.level === lv + 1);
  const q = peerSt && peerSt.quarrel && peerSt.quarrel.pending;
  const after = q && q.pair === assistantLifePairKey(a, b) || assistantLifeAirOf(life, a, b) === 'after';
  const near = next && next.min - pts <= 30 ? {
    level: next.level,
    left: next.min - pts,
    ratio: cur ? (pts - cur.min) / (next.min - cur.min) : 0
  } : null;
  return {
    lv,
    pts,
    near,
    after,
    next
  };
};
const assistantLifeWatchLeft = () => Infinity;
const assistantLifeWatchableNow = life => (life && life.groups || []).filter(g => !(life && life.watched || []).includes(assistantLifeGroupKey(g))).length;
const assistantLifePickWatchTalk = (group, peerSt) => {
  if (!group || typeof assistantPeerAllTalks !== 'function') return null;
  const ids = group.ids;
  const lvOf = (a, b) => typeof assistantPeerLevel === 'function' ? assistantPeerLevel(peerSt, a, b) : 1;
  const pool = assistantPeerAllTalks().filter(t => {
    if (t.special || t.kind === 'quarrel' || t.kind === 'makeup' || t.when || t.gen) return false;
    const m = assistantPeerMembers(t);
    if (!m.length || !m.every(id => ids.includes(id))) return false;
    if (t.scene && t.scene !== 'any' && t.scene !== 'home') return false;
    const pairs = assistantPeerPairsOf(t);
    return pairs.every(([a, b]) => lvOf(a, b) >= (t.lv || 1));
  });
  if (!pool.length) return null;
  const recent = (peerSt && peerSt.log || []).map(x => x.id);
  const fresh = pool.filter(t => !recent.includes(t.id));
  const list = fresh.length ? fresh : pool;
  return list[Math.floor(Math.random() * list.length)];
};
const assistantLifeGroupKey = g => g && g.ids ? g.ids.join('+') : '';
const assistantLifeWatch = async (group, now = Date.now()) => {
  if (!assistantLifeEnabled() || !group) return null;
  await ASSISTANT_LIFE_STORE.load();
  if (typeof ASSISTANT_PEER_STORE !== 'undefined') await ASSISTANT_PEER_STORE.load();
  const day = assistantLifeDayKey(now);
  const life = ASSISTANT_LIFE_STORE.state.life;
  const key = assistantLifeGroupKey(group);
  if ((life.watched || []).includes(key) || assistantLifeWatchLeft(ASSISTANT_LIFE_STORE.state.play, day) <= 0) return null;
  const furnVisit = group.place === 'home' && typeof assistantLifeFurnVisitOf === 'function' && typeof assistantLifeHostOf === 'function' ? assistantLifeFurnVisitOf(assistantLifeHostOf(group.ids), group.ids) : null;
  const talk = furnVisit || assistantLifePickGroupTalk(group, ASSISTANT_PEER_STORE.state, life) || assistantLifePickWatchTalk(group, ASSISTANT_PEER_STORE.state);
  if (!talk) return null;
  const p = assistantLifePlayForDay(ASSISTANT_LIFE_STORE.state.play, day);
  ASSISTANT_LIFE_STORE.set({
    life: {
      ...life,
      watched: [...(life.watched || []), key]
    },
    play: {
      ...p,
      counts: {
        ...(p.counts || {}),
        watch: (p.counts && p.counts.watch || 0) + 1
      }
    }
  });
  assistantLifeSaveLife();
  assistantLifeSavePlay();
  try {
    assistantPeerMarkShown(talk, {
      scene: 'life',
      special: false,
      now
    });
  } catch {}
  if (talk.kind === 'quarrel') return talk;
  const pg = act => assistantLifeSlotGainOf(typeof ASSISTANT_PEER_BOND_ACTIONS !== 'undefined' && ASSISTANT_PEER_BOND_ACTIONS[act] ? ASSISTANT_PEER_BOND_ACTIONS[act].amount : null);
  const bg = act => assistantLifeSlotGainOf(typeof ASSISTANT_BOND_ACTIONS !== 'undefined' && ASSISTANT_BOND_ACTIONS[act] ? ASSISTANT_BOND_ACTIONS[act].amount : null);
  if (talk.kind === 'makeup') {
    if (assistantPeerMakeupDone(talk)) {
      await assistantPeerGain(talk.pair[0], talk.pair[1], 'makeup', pg('makeup'));
      assistantPeerAddPlayerBond(talk.pair, 'peerMakeup', bg('peerMakeup'));
    }
    try {
      assistantPeerAlbumAdd(talk);
    } catch {}
    return talk;
  }
  try {
    assistantPeerAlbumAdd(talk);
  } catch {}
  if (talk.kind === 'event') {
    await assistantPeerGain(talk.pair[0], talk.pair[1], 'event', pg('event'));
    assistantPeerAddPlayerBond(talk.pair, 'peerEvent', bg('peerEvent'));
    return talk;
  }
  for (const [a, b] of assistantPeerPairsOf(talk)) await assistantPeerGain(a, b, 'talk', pg('talk'));
  const bk = talk.kind === 'trio' ? 'peerTrio' : 'peerTalk';
  assistantPeerAddPlayerBond(assistantPeerMembers(talk), bk, bg(bk));
  return talk;
};
const assistantLifeOpenScreen = () => {
  if (assistantLifeEnabled()) ASSISTANT_LIFE_STORE.set({
    open: true
  });
};
const assistantLifeCloseScreen = () => ASSISTANT_LIFE_STORE.set({
  open: false
});
const assistantLifeOpenMapAt = (place, id = null) => {
  if (assistantLifeEnabled()) ASSISTANT_LIFE_STORE.set({
    open: true,
    mapFocus: {
      place,
      id: id || null,
      n: Date.now()
    }
  });
};
const ASSISTANT_LIFE_TIER_NOTES = Object.freeze({
  quiet: 'のんびりした1日。遊ぶほど、友情Lv が上がりやすくなります',
  normal: 'いつもどおりの1日。みんな、それぞれ過ごしています',
  lively: 'よく遊んでくれたから、みんな元気！',
  festival: 'お祭りみたいににぎやか！ 友情Lv がぐんぐん上がります'
});
const ASSISTANT_LIFE_REASON_LABEL = Object.freeze({
  lonely: 'さみしそう',
  mypace: 'マイペース',
  distance: '距離をおいている'
});
const assistantLifeNextSlotText = (now = Date.now()) => {
  const cur = assistantLifeSlotAt(now);
  const h = new Date(Number(now) + 9 * 3600000);
  const slot = cur;
  const mins = Math.max(1, slot.to * 60 - (h.getUTCHours() * 60 + h.getUTCMinutes()));
  const t = mins >= 60 ? `${Math.floor(mins / 60)}時間${mins % 60 ? `${mins % 60}分` : ''}` : `${mins}分`;
  return `あと${t}でみんなが動きます`;
};
const assistantLifeSlotRange = id => {
  const s = id && typeof id === 'object' ? id : ASSISTANT_LIFE_SLOTS.find(x => x.id === id);
  return s ? `${s.from}〜${s.to % 24}時` : '';
};
const useAssistantLifeNow = metIds => {
  const st = useAssistantLifeState();
  const key = (metIds || []).join(',');
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    if (!assistantLifeEnabled()) return;
    void assistantLifeNow({
      members: metIds
    });
    const t = setInterval(() => {
      setTick(n => n + 1);
      void assistantLifeNow({
        members: metIds
      });
    }, 60000);
    return () => clearInterval(t);
  }, [key]);
  React.useEffect(() => {
    if (assistantLifeEnabled() && typeof assistantLifePreloadFullBodies === 'function') assistantLifePreloadFullBodies(metIds);
  }, [key]);
  return st;
};
function AssistantLifeFaces({
  ids,
  size = 32
}) {
  return React.createElement("span", {
    className: "flex shrink-0 -space-x-2"
  }, ids.map(id => {
    const who = assistantById(id);
    return who ? React.createElement("span", {
      key: id,
      className: "rounded-full ring-2 ring-slate-950"
    }, React.createElement(AssistantFace, {
      who: who,
      size: size,
      accent: who.accent
    })) : null;
  }));
}
function AssistantLifeBand({
  metIds
}) {
  const st = useAssistantLifeNow(metIds);
  const peer = typeof useAssistantPeerState === 'function' ? useAssistantPeerState() : null;
  const [hidden, setHidden] = React.useState(false);
  if (!assistantLifeEnabled() || !st.loaded || hidden || st.open || peer && peer.talking) return null;
  const life = st.life;
  if (!life || !life.groups.length && !Object.keys(life.solo).length) return null;
  const nameOf = id => (assistantById(id) || {}).name || id;
  const g = life.groups[0];
  const lonely = Object.entries(life.solo).find(([, s]) => s.reason === 'lonely');
  const text = g ? `${g.ids.map(nameOf).join('・')}が${assistantLifePlaceLabel(g.place)}で${ASSISTANT_LIFE_DOINGS[g.doing].label}` : '';
  const sub = lonely ? `${nameOf(lonely[0])}は${assistantLifePlaceLabel(lonely[1].place)}でさみしそう` : life.groups.length > 1 ? `ほかに${life.groups.length - 1}組` : '';
  const tier = assistantLifeTierOf(assistantLifePlayForDay(st.play, assistantLifeDayKey()).points);
  return React.createElement("div", {
    "data-assistant-life-band": true,
    className: "fixed inset-x-0 flex justify-center px-2 pointer-events-none",
    style: {
      zIndex: 8400,
      bottom: 'calc(5.5rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-pink-300/40 bg-slate-950/90 px-2 py-1.5 shadow-xl"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-open": true,
    onClick: assistantLifeOpenScreen,
    className: "flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left active:scale-[.98]"
  }, g ? React.createElement(AssistantLifeFaces, {
    ids: g.ids,
    size: 28
  }) : lonely ? React.createElement(AssistantLifeFaces, {
    ids: [lonely[0]],
    size: 28
  }) : null, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: "block text-[11px] font-black leading-tight text-white"
  }, text || sub), text && sub ? React.createElement("span", {
    className: "block text-[10px] font-bold leading-tight text-slate-300"
  }, sub) : null, React.createElement("span", {
    className: "block text-[10px] font-bold leading-tight text-pink-200"
  }, "にぎわい「", tier.label, "」・みんなの様子 ▸"))), React.createElement("button", {
    type: "button",
    "data-assistant-life-band-close": true,
    onClick: () => setHidden(true),
    "aria-label": "閉じる",
    className: "h-8 w-8 shrink-0 rounded-full border border-slate-600 text-[13px] font-black text-slate-300 active:scale-95"
  }, "×")));
}
function AssistantLifeScreen(props) {
  const st = useAssistantLifeState();
  if (!assistantLifeEnabled() || !st.open) return null;
  if (typeof AssistantLifeHouse === 'function') return React.createElement(AssistantLifeHouse, props);
  return React.createElement(AssistantLifeScreenBody, props);
}
function AssistantLifeScreenBody({
  metIds,
  onReplay,
  peerItems = null,
  onUseItem = null,
  embedded = false
}) {
  const st = useAssistantLifeNow(metIds);
  const [tab, setTab] = React.useState('now');
  const [pick, setPick] = React.useState([]);
  const [note, setNote] = React.useState('');
  const [give, setGive] = React.useState(null);
  const peerSt = typeof useAssistantPeerState === 'function' ? useAssistantPeerState() : null;
  if (!assistantLifeEnabled() || !st.loaded || !st.open) return null;
  const life = st.life || {};
  const day = assistantLifeDayKey();
  const play = assistantLifePlayForDay(st.play, day);
  const tier = assistantLifeTierOf(play.points);
  const next = ASSISTANT_LIFE_TIERS[assistantLifeTierIndex(tier) + 1] || null;
  const watchLeft = assistantLifeWatchLeft(st.play, day);
  const slot = assistantLifeSlotAt();
  const nameOf = id => (assistantById(id) || {}).name || id;
  const invitedNext = new Set((life.nudges && life.nudges.invite || []).filter(n => n.abs === slot.abs + 1).map(n => n.id));
  const introNext = (life.nudges && life.nudges.introduce || []).find(n => n.abs === slot.abs + 1);
  const ids = (metIds || []).filter(id => ASSISTANT_LIFE_PREFS[id]);
  const playTalk = (talk, ctx) => {
    if (!embedded) assistantLifeCloseScreen();
    if (onReplay) onReplay(talk, ctx);
  };
  const watch = async g => {
    const talk = await assistantLifeWatch(g);
    if (!talk) {
      setNote('この組の掛け合いは、いまは見られません');
      return;
    }
    playTalk(talk, {
      ids: g.ids,
      place: g.place
    });
  };
  const sleepingOf = id => {
    const x = (life.solo || {})[id];
    return !!(x && x.doing === 'sleep');
  };
  const invite = async id => {
    const talk = sleepingOf(id) && typeof assistantLifePickSleepTalk === 'function' ? assistantLifePickSleepTalk(id, {
      wake: true,
      place: 'home'
    }) : assistantLifePickCallTalk(id, life);
    if (!(await assistantLifeNudge('invite', id))) return;
    setNote(`${nameOf(id)}に声をかけました。次の時間に、だれかのところへ行きます`);
    if (talk) {
      if (!sleepingOf(id)) assistantLifeMarkSeen(talk);
      playTalk(talk, {
        ids: [id],
        place: ((life.solo || {})[id] || {}).place,
        sleep: sleepingOf(id)
      });
    }
  };
  const peek = id => {
    const key = `solo:${id}`;
    if ((life.watched || []).includes(key)) return;
    const talk = sleepingOf(id) && typeof assistantLifePickSleepTalk === 'function' ? assistantLifePickSleepTalk(id, {
      wake: false,
      place: 'home'
    }) : typeof assistantLifeOnlyPresent === 'function' ? assistantLifeOnlyPresent(assistantLifePickSoloTalk(id, life), [id]) : assistantLifePickSoloTalk(id, life);
    if (!talk) {
      setNote(`${nameOf(id)}は、いまは静かに過ごしています`);
      return;
    }
    ASSISTANT_LIFE_STORE.set({
      life: {
        ...life,
        watched: [...(life.watched || []), key]
      }
    });
    assistantLifeSaveLife();
    if (!sleepingOf(id)) assistantLifeMarkSeen(talk);
    playTalk(talk, {
      ids: [id],
      place: ((life.solo || {})[id] || {}).place,
      sleep: sleepingOf(id)
    });
  };
  const introduce = async () => {
    if (pick.length === 2 && (await assistantLifeNudge('introduce', pick))) {
      setNote(`${nameOf(pick[0])}と${nameOf(pick[1])}が、次の時間に一緒に過ごしやすくなりました`);
      setPick([]);
    }
  };
  const mood = id => ASSISTANT_LIFE_MOODS[(life.moods || {})[id]] || '';
  const canGive = !!(peerItems && onUseItem);
  const itemInfos = assistantLifeItemInfos();
  const haveOf = kind => peerItems && Number(peerItems[kind]) || 0;
  const usedOf = kind => !!(typeof assistantLifeGiftReason === 'function' && assistantLifeGiftReason(kind, peerSt, 1));
  const pairsOf = gids => {
    const o = [];
    for (let i = 0; i < gids.length; i++) for (let j = i + 1; j < gids.length; j++) o.push([gids[i], gids[j]]);
    return o;
  };
  const openGive = g => {
    const kind = itemInfos.find(x => haveOf(x.kind) > 0 && !usedOf(x.kind))?.kind || 'gift';
    const ps = pairsOf(g.ids);
    const best = ps.find(([a, b]) => assistantLifePairHint(peerSt, life, a, b).near) || ps.find(([a, b]) => assistantLifePairHint(peerSt, life, a, b).after) || ps[0];
    setGive({
      ids: g.ids,
      pair: g.ids.length === 2 ? [...g.ids] : best,
      kind
    });
  };
  const doGive = async (opts = null) => {
    if (!give || !give.pair) return;
    const talk = await onUseItem(give.kind, give.pair);
    const info = assistantLifeItemInfo(give.kind);
    if (!talk) {
      setNote(`${info.name}は、いまは贈れません(同じ道具は1日1回・合わせて1日3回・持っている数を見てください)${opts && opts.bought ? `。買った${info.name}は持ち物に残っています` : ''}`);
      setGive(null);
      return;
    }
    const g = (life.groups || []).find(x => give.pair.every(id => x.ids.includes(id)));
    setGive(null);
    playTalk(talk, {
      ids: give.pair,
      place: g ? g.place : null
    });
  };
  return React.createElement("div", _extends({}, embedded ? {
    'data-assistant-life-list': ''
  } : {
    'data-assistant-life-screen': ''
  }, {
    className: embedded ? 'relative' : 'fixed inset-0 flex justify-center bg-black/80',
    style: embedded ? undefined : {
      zIndex: 9000
    }
  }), React.createElement("div", {
    className: embedded ? 'w-full' : 'flex h-full w-full max-w-md flex-col bg-slate-950',
    style: embedded ? undefined : {
      paddingTop: 'env(safe-area-inset-top)',
      paddingBottom: 'env(safe-area-inset-bottom)'
    }
  }, !embedded && React.createElement("div", {
    className: "flex items-center gap-2 border-b border-white/10 px-3 py-2"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-close": true,
    onClick: assistantLifeCloseScreen,
    className: "min-h-[44px] shrink-0 rounded-full border border-slate-600 px-3 text-[12px] font-black text-slate-300 active:scale-95"
  }, "← 閉じる"), React.createElement("p", {
    className: "min-w-0 flex-1 text-[15px] font-black text-pink-200"
  }, "助手ライフ"), React.createElement("span", {
    className: "text-right text-[10px] font-bold leading-tight text-slate-400"
  }, "いまは", assistantLifeSlotRange(slot), "の過ごし方", React.createElement("br", null), React.createElement("span", {
    "data-assistant-life-next-slot": true,
    className: "text-slate-300"
  }, assistantLifeNextSlotText()))), React.createElement("div", {
    className: embedded ? 'pb-2' : 'min-h-0 flex-1 overflow-y-auto mh-scroll px-3 pb-6 pt-2'
  }, !embedded && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-assistant-life-tier": tier.id,
    className: "rounded-2xl border border-pink-300/40 bg-pink-400/10 p-2.5"
  }, React.createElement("div", {
    className: "flex items-baseline gap-2"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-pink-100"
  }, "今日のにぎわい「", tier.label, "」"), React.createElement("p", {
    className: "ml-auto whitespace-nowrap text-[10px] font-bold text-pink-200"
  }, next ? `あと${next.min - play.points}で「${next.label}」` : '1番上の段')), React.createElement("div", {
    className: "mt-1 h-2 overflow-hidden rounded-full bg-slate-800",
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "h-full bg-pink-400",
    style: {
      width: `${next ? Math.min(100, Math.round(100 * (play.points - tier.min) / (next.min - tier.min))) : 100}%`
    }
  })), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-white"
  }, ASSISTANT_LIFE_TIER_NOTES[tier.id]), React.createElement("p", {
    className: "mt-0.5 text-[11px] text-slate-200"
  }, React.createElement("span", {
    className: "text-orange-300"
  }, "🤝 友情Lv の上がり方 ×", tier.mult), "(1組1日 ", tier.cap, " まで)・👀 いま見守れる組 ", React.createElement("b", {
    className: "text-white"
  }, assistantLifeWatchableNow(life)), "(同じ組は時間帯ごとに1回)"), React.createElement("p", {
    className: "text-[10px] text-slate-400"
  }, "モンヒロビート・バトル・MFバトルカード・おしゃべりで遊ぶと、にぎわいがたまります(朝4時に新しくなります)")), React.createElement("div", {
    className: "mt-2 flex gap-1",
    role: "tablist"
  }, [['now', 'いまの様子'], ['map', '関係とアルバム']].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": tab === k,
    "data-assistant-life-tab": k,
    onClick: () => setTab(k),
    className: `min-h-[40px] flex-1 rounded-xl border text-[12px] font-black active:scale-[.98] ${tab === k ? 'border-pink-300 bg-pink-400/20 text-pink-100' : 'border-white/10 text-slate-400'}`
  }, label)))), note && React.createElement("p", {
    "data-assistant-life-note": true,
    className: "mt-2 rounded-xl border border-sky-300/40 bg-slate-950/90 px-2 py-1.5 text-[11px] font-bold text-sky-100"
  }, note), tab === 'now' && React.createElement(React.Fragment, null, canGive && !embedded && React.createElement("div", {
    "data-assistant-life-items": true,
    className: "mt-2 rounded-2xl border border-amber-300/40 bg-slate-950/90 p-2"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-amber-200"
  }, "🎁 2人に贈る道具(今日あと ", typeof assistantLifeGiftLeft === 'function' ? assistantLifeGiftLeft(peerSt) : 0, "回・同じ道具は1日1回)"), typeof AssistantLifeGiftExplain === 'function' && React.createElement("div", {
    className: "mt-1"
  }, React.createElement(AssistantLifeGiftExplain, {
    compact: true
  })), itemInfos.map(x => React.createElement("div", {
    key: x.kind,
    "data-assistant-life-item": x.kind,
    className: "mt-1.5 flex items-center gap-2"
  }, React.createElement("span", {
    className: "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-[24px]",
    "aria-hidden": "true"
  }, x.emoji), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-white"
  }, x.name, " ", React.createElement("span", {
    className: "text-[10px] text-slate-400"
  }, "持っている ", haveOf(x.kind), "個", usedOf(x.kind) && haveOf(x.kind) > 0 ? ' ・ 今日は贈れない' : '')), React.createElement("p", {
    className: "text-[10px] leading-snug text-slate-300"
  }, x.what.split('。')[0], "。", React.createElement("span", {
    className: "whitespace-nowrap text-orange-300"
  }, "🤝 友情Lv ", assistantLifeItemRange(x).peer), "・", React.createElement("span", {
    className: "whitespace-nowrap text-pink-200"
  }, "💗 仲良し度 ", assistantLifeItemRange(x).player), "(好みで変わる)・2人のひとこと")))), React.createElement("p", {
    className: "mt-1.5 text-[10px] leading-snug text-slate-400"
  }, "手に入れる:モンヒロビートの「ビートP交換所」(", itemInfos.map(x => `${x.emoji}${x.cost != null ? `${x.cost}P` : ''}`).join('・'), ")/贈る:下の組の「🎁 贈る」。誘う・引き合わせるは無料で、次の時間の過ごし方が変わります"), typeof AssistantLifeShopButton === 'function' && React.createElement("div", {
    className: "mt-1.5"
  }, React.createElement(AssistantLifeShopButton, {
    tab: "item"
  }))), React.createElement("div", {
    className: "mt-2 space-y-2"
  }, (life.groups || []).map(g => {
    const key = assistantLifeGroupKey(g);
    const done = (life.watched || []).includes(key);
    return React.createElement("div", {
      key: key,
      "data-assistant-life-group": key,
      className: "rounded-2xl border border-white/15 bg-slate-950/90 p-2"
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement(AssistantLifeFaces, {
      ids: g.ids,
      size: 36
    }), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("p", {
      className: "text-[12px] font-black leading-tight text-white"
    }, g.ids.map(nameOf).join('・')), React.createElement("p", {
      className: "text-[11px] font-bold leading-tight text-pink-200"
    }, assistantLifePlaceLabel(g.place), "で", ASSISTANT_LIFE_DOINGS[g.doing].label))), g.ids.some(id => mood(id)) && React.createElement("p", {
      className: "mt-1 text-[11px] text-slate-300"
    }, g.ids.filter(id => mood(id)).map(id => `${nameOf(id)}: ${mood(id)}`).join(' / ')), (() => {
      const hints = pairsOf(g.ids).map(([a, b]) => ({
        a,
        b,
        ...assistantLifePairHint(peerSt, life, a, b)
      }));
      const near = hints.filter(h => h.near).sort((x, y) => x.near.left - y.near.left)[0];
      const after = hints.find(h => h.after);
      const who2 = h => g.ids.length > 2 ? `${nameOf(h.a)}と${nameOf(h.b)}、` : '';
      return React.createElement(React.Fragment, null, near && React.createElement("p", {
        "data-assistant-life-hint": "near",
        className: "mt-1 w-fit rounded-full bg-orange-400/20 px-2 py-0.5 text-[10px] font-black text-orange-200"
      }, "🤝 ", who2(near), "もうすぐ友情Lv", near.near.level, "(あと", near.near.left, ")"), near && g.ids.length === 2 && React.createElement("div", {
        className: "mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-800",
        "aria-hidden": "true"
      }, React.createElement("div", {
        className: "h-full bg-orange-400",
        style: {
          width: `${Math.round(100 * Math.min(1, Math.max(0, near.near.ratio)))}%`
        }
      })), after && React.createElement("p", {
        "data-assistant-life-hint": "after",
        className: "mt-1 w-fit rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-black text-sky-200"
      }, "💦 ", who2(after), "言い合いのあと(渡すと仲直りのきっかけに)"));
    })(), React.createElement("div", {
      className: "mt-1.5 flex gap-1.5"
    }, React.createElement("button", {
      type: "button",
      "data-assistant-life-watch": key,
      disabled: done || watchLeft <= 0,
      onClick: () => watch(g),
      className: "min-h-[44px] flex-1 rounded-xl border border-pink-300/60 bg-pink-500/25 px-2 text-[12px] font-black text-pink-50 active:scale-[.98] disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400"
    }, done ? '✓ 見守りました' : '👀 見守る'), canGive && React.createElement("button", {
      type: "button",
      "data-assistant-life-give": key,
      onClick: () => openGive(g),
      className: "min-h-[44px] flex-1 rounded-xl border border-amber-300/70 bg-amber-500/25 px-2 text-[12px] font-black text-amber-50 active:scale-[.98]"
    }, "🎁 ", g.ids.length === 2 ? '贈る' : 'だれに贈る？')));
  }), Object.entries(life.solo || {}).map(([id, s]) => React.createElement("div", {
    key: id,
    "data-assistant-life-solo": id,
    "data-assistant-life-reason": s.reason,
    className: "flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/90 p-2"
  }, React.createElement(AssistantLifeFaces, {
    ids: [id],
    size: 36
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[12px] font-black leading-tight text-white"
  }, nameOf(id), React.createElement("span", {
    className: `ml-1 text-[10px] ${s.reason === 'lonely' ? 'text-amber-200' : 'text-slate-400'}`
  }, ASSISTANT_LIFE_REASON_LABEL[s.reason])), React.createElement("p", {
    className: "text-[11px] font-bold leading-tight text-slate-300"
  }, assistantLifePlaceLabel(s.place), "で", ASSISTANT_LIFE_DOINGS[s.doing].label, "・", mood(id))), React.createElement("button", {
    type: "button",
    "data-assistant-life-peek": id,
    disabled: (life.watched || []).includes(`solo:${id}`),
    onClick: () => peek(id),
    className: "min-h-[44px] shrink-0 rounded-xl border border-pink-300/60 bg-pink-500/25 px-2 text-[11px] font-black text-pink-50 active:scale-[.98] disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400"
  }, (life.watched || []).includes(`solo:${id}`) ? '✓ 見た' : 'ようすを見る'), s.reason !== 'distance' && React.createElement("button", {
    type: "button",
    "data-assistant-life-invite": id,
    disabled: invitedNext.has(id),
    onClick: () => invite(id),
    className: "min-h-[44px] shrink-0 rounded-xl border border-amber-300/70 bg-amber-500/25 px-2 text-[11px] font-black text-amber-50 active:scale-[.98] disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400"
  }, invitedNext.has(id) ? '✓ 誘った' : '誘う')))), ids.length >= 2 && React.createElement("div", {
    "data-assistant-life-introduce": true,
    className: "mt-3 rounded-2xl border border-sky-300/50 bg-slate-950/90 p-2"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-sky-100"
  }, "引き合わせる"), React.createElement("p", {
    className: "mb-1.5 text-[10px] text-slate-300"
  }, "2人を選ぶと、次の時間に一緒に過ごしやすくなります。言い合いのあとなら、仲直りのきっかけに。"), React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, ids.map(id => {
    const on = pick.includes(id);
    return React.createElement("button", {
      key: id,
      type: "button",
      "data-assistant-life-pick": id,
      "aria-pressed": on,
      onClick: () => setPick(p => on ? p.filter(x => x !== id) : [...p, id].slice(-2)),
      className: `min-h-[40px] rounded-full border px-2.5 text-[11px] font-black active:scale-95 ${on ? 'border-sky-300 bg-sky-500/40 text-white' : 'border-white/25 bg-slate-800 text-slate-100'}`
    }, nameOf(id));
  })), React.createElement("button", {
    type: "button",
    "data-assistant-life-introduce-go": true,
    disabled: pick.length !== 2 || !!introNext,
    onClick: introduce,
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-sky-300/60 bg-sky-500/25 text-[12px] font-black text-sky-50 active:scale-[.98] disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400"
  }, introNext ? `次の時間は ${introNext.pair.split('-').map(nameOf).join('と')} を引き合わせます` : '次の時間に一緒に過ごしてもらう')), React.createElement("p", {
    "data-assistant-life-foot": true,
    className: "mt-3 rounded-xl bg-slate-950/85 px-2 py-1.5 text-[10.5px] leading-snug text-slate-300"
  }, "みんな、5時・10時・14時・18時・21時・0時に、自分で過ごし方を決め直します。")), tab === 'map' && typeof AssistantPeerMap === 'function' && React.createElement("div", {
    className: "mt-2"
  }, React.createElement(AssistantPeerMap, {
    metIds: metIds,
    onReplay: t => {
      assistantLifeCloseScreen();
      if (onReplay) onReplay(t);
    },
    peerItems: peerItems,
    onUseItem: onUseItem
  })))), give && React.createElement(AssistantLifeGiftSheet, {
    give: give,
    setGive: setGive,
    life: life,
    peerSt: peerSt,
    haveOf: haveOf,
    nameOf: nameOf,
    onGive: doGive
  }));
}
const ASSISTANT_LIFE_ITEM_INTRO_ARM = {
  on: false,
  subs: new Set()
};
const assistantLifeItemIntroArm = () => {
  if (ASSISTANT_LIFE_ITEM_INTRO_ARM.on) return;
  ASSISTANT_LIFE_ITEM_INTRO_ARM.on = true;
  ASSISTANT_LIFE_ITEM_INTRO_ARM.subs.forEach(f => {
    try {
      f();
    } catch (_) {}
  });
};
function AssistantLifeItemIntro({
  peerItems
}) {
  const [state, setState] = React.useState('loading');
  const [armed, setArmed] = React.useState(ASSISTANT_LIFE_ITEM_INTRO_ARM.on);
  React.useEffect(() => {
    const f = () => setArmed(true);
    ASSISTANT_LIFE_ITEM_INTRO_ARM.subs.add(f);
    return () => {
      ASSISTANT_LIFE_ITEM_INTRO_ARM.subs.delete(f);
    };
  }, []);
  const have = ASSISTANT_LIFE_ITEM_KINDS.find(k => peerItems && Number(peerItems[k.kind]) > 0);
  const peer = typeof useAssistantPeerState === 'function' ? useAssistantPeerState() : null;
  React.useEffect(() => {
    if (!assistantLifeEnabled() || !have || state !== 'loading') return;
    let alive = true;
    Promise.resolve(storeGet(ASSISTANT_LIFE_ITEM_INTRO_KEY, false, false)).catch(() => false).then(v => {
      if (alive) setState(v === true ? 'done' : 'show');
    });
    return () => {
      alive = false;
    };
  }, [!!have]);
  if (!assistantLifeEnabled() || !have || !armed || state !== 'show' || peer && peer.talking) return null;
  const info = assistantLifeItemInfo(have.kind);
  const close = () => {
    setState('done');
    try {
      storeSet(ASSISTANT_LIFE_ITEM_INTRO_KEY, true, false);
    } catch {}
  };
  const guide = typeof assistantById === 'function' ? assistantById('mua') : null;
  return React.createElement("div", {
    "data-assistant-life-item-intro": true,
    className: "fixed inset-0 flex items-center justify-center bg-black/60 px-4",
    style: {
      zIndex: 9400
    }
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-2xl border-2 border-amber-300 bg-[#1c1405] p-3 shadow-2xl"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, guide && React.createElement(AssistantFace, {
    who: guide,
    size: 44,
    accent: guide.accent,
    expression: "wink"
  }), React.createElement("p", {
    className: "text-[14px] font-black text-amber-200"
  }, "初めての ", info.emoji, " ", info.name, "！")), React.createElement("p", {
    className: "mt-2 text-[12px] leading-relaxed text-white",
    style: {
      textAlign: 'left'
    }
  }, "① 贈ると、あなたとの", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "💗 仲良し度"), "が上がるよ", React.createElement("br", null), "② 好きな物だと多めに上がる。好みは", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "贈ると分かる！"), React.createElement("br", null), "③ 1日に、", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "2人に3回・1人に3回"), "まで"), React.createElement("button", {
    type: "button",
    "data-assistant-life-item-intro-close": true,
    "data-assistant-life-item-intro-open": true,
    onClick: close,
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-amber-300/70 bg-amber-400/20 text-[13px] font-black text-amber-100 active:scale-[.98]"
  }, "分かった")));
}
