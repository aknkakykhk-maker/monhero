const MSX_POL_SEEN = {};
const MSX_POLICY_SCALE = Object.freeze(['超溺愛', '溺愛', '甘い', '普通', '厳しい', 'スパルタ', '超スパルタ']);
const MSX_RES = Object.freeze({
  great: {
    word: '大成功',
    cls: '',
    bg: 'forest_morning',
    icon: '🌟'
  },
  ok: {
    word: '成功',
    cls: 'ok',
    bg: 'forest_morning',
    icon: '⭕'
  },
  fail: {
    word: '失敗…',
    cls: 'ng',
    bg: 'forest_evening',
    icon: '❌'
  },
  sab: {
    word: 'サボった',
    cls: 'zz',
    bg: 'monhero_plaza',
    icon: '💤'
  }
});
const MSX_REACT = Object.freeze({
  great: {
    ask: '大成功! {mon}に、どう声をかける?',
    order: ['praise', 'scold'],
    praise: {
      t: '🎉 思いきりほめる',
      after: '{mon}は、うれしそうに胸を張った!'
    },
    scold: {
      t: '🫡 気を引きしめさせる',
      after: '{mon}は、きりっと表情を引きしめた。'
    }
  },
  fail: {
    ask: 'うまくいかなかった…。{mon}に、どう声をかける?',
    order: ['praise', 'scold'],
    praise: {
      t: '🤗 なぐさめる',
      after: '{mon}は、少し元気を取り戻したようだ。'
    },
    scold: {
      t: '🔥 しかって奮い立たせる',
      after: '{mon}の目に、くやしさの火がともった。'
    }
  },
  sab: {
    ask: '{mon}がサボってしまった。どうする?',
    order: ['scold', 'praise'],
    scold: {
      t: '📣 しかる',
      after: '{mon}は、しゅんとして反省している。'
    },
    praise: {
      t: '👀 見のがす',
      after: '{mon}は、ほっとしたように甘えてきた。'
    }
  },
  shugyo: {
    ask: '修行から帰ってきた{mon}に、どう声をかける?',
    order: ['praise', 'scold'],
    praise: {
      t: '🍵 ねぎらう',
      after: '{mon}は、満足そうにひと息ついた。'
    },
    scold: {
      t: '💪 気合いを入れる',
      after: '{mon}は、もう次の修行を見すえている。'
    }
  }
});
const msxReactChips = (d, polFrom, polTo) => {
  if (!d || typeof d !== 'object') return [];
  const out = [];
  const sg = n => n > 0 ? `+${n}` : `−${Math.abs(n)}`;
  [['ama', '🥰 甘え度'], ['fear', '😨 恐れ度'], ['loy', '忠誠度']].forEach(([k, name]) => {
    const n = Math.round(Number(d[k]));
    if (Number.isFinite(n) && n) out.push({
      k,
      name,
      val: sg(n),
      good: n > 0
    });
  });
  const a = Math.max(-3, Math.min(3, Number(polFrom) || 0));
  const b = Math.max(-3, Math.min(3, Number(polTo) || 0));
  if (a !== b && typeof MSX_POLICY_SCALE !== 'undefined') out.push({
    k: 'pol',
    name: `方針 ${MSX_POLICY_SCALE[a + 3]} → ${MSX_POLICY_SCALE[b + 3]}`,
    val: '',
    good: true
  });
  return out;
};
const msxReactPreview = (s, how) => {
  try {
    const r = msxSuc.SUC.react(s, how);
    if (!r || !r.out || !r.out.ok) return null;
    const d = r.out.d || {};
    const parts = [];
    if (Math.round(d.ama)) parts.push(`甘え度 +${Math.round(d.ama)}`);
    if (Math.round(d.fear)) parts.push(`恐れ度 +${Math.round(d.fear)}`);
    const st = 10;
    const pp = r.state.pp || 0;
    const lim = Math.abs(r.state.pol) === 3 && Math.abs(pp) >= st - 1;
    const side = how === 'praise' ? '甘い' : '厳しい';
    const moved = r.state.pol !== s.pol;
    const nextName = MSX_POLICY_SCALE[Math.max(0, Math.min(6, (r.state.pol || 0) + 3 + (how === 'praise' ? -1 : 1)))];
    const per = Math.max(1, Math.abs((r.state.pp || 0) - (s.pp || 0)) || 1);
    const times = Math.max(1, Math.ceil((st - Math.abs(pp)) / per));
    parts.push(lim ? `方針はこれ以上 ${side}側へ動かない` : moved ? `方針が「${MSX_POLICY_SCALE[(r.state.pol || 0) + 3]}」に変わる` : `あと${times}回で 方針「${nextName}」`);
    return parts.join('・');
  } catch (e) {
    return null;
  }
};
const MSX_REACT_BUB = Object.freeze({
  praise: ['やったー!', 'えへへ…', 'もっとほめて!'],
  scold: ['…ごめんなさい', '分かった…!', '次は がんばる!']
});
const MsxReactGauges = ({
  from,
  to
}) => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 450);
    return () => clearTimeout(t);
  }, []);
  const rows = [{
    k: 'ama',
    name: '🥰 甘え度',
    a: from.ama,
    b: to.ama,
    w: 2,
    bg: 'linear-gradient(180deg,#f9a8d4,#f472b6)'
  }, {
    k: 'fear',
    name: '😨 恐れ度',
    a: from.fear,
    b: to.fear,
    w: 2,
    bg: 'linear-gradient(180deg,#7dd3fc,#3b82f6)'
  }, {
    k: 'loy',
    name: '💖 忠誠度',
    a: from.loy,
    b: to.loy,
    w: 1,
    bg: 'linear-gradient(180deg,#fde68a,#f59e0b)'
  }];
  return React.createElement(React.Fragment, null, rows.map(r => {
    const dd = r.b - r.a;
    return React.createElement("div", {
      key: r.k,
      className: "v-ga",
      "data-msx-react-gauge": r.k
    }, React.createElement("span", null, r.name), React.createElement("div", {
      className: "tr"
    }, React.createElement("i", {
      style: {
        width: `${(on ? r.b : r.a) * r.w}%`,
        background: r.bg,
        transition: 'width .9s ease-out'
      }
    })), React.createElement("b", null, on ? r.b : r.a, dd ? React.createElement("small", null, " (", dd > 0 ? `+${dd}` : dd, ")") : null));
  }));
};
const MSX_COND = Object.freeze({
  injury: 'けが',
  ill: '病気',
  away: '家出'
});
const MSX_ISSA_KEYS = Object.freeze([{
  key: 'stat',
  icon: '💪',
  name: 'ステータスアップ',
  ok: '全能力 +50',
  ng: '全能力 −10・サボりグセ',
  line: 'stat'
}, {
  key: 'hpmax',
  icon: '🔋',
  name: '体力上限アップ',
  ok: '体力の上限 +20',
  ng: '体力 −20',
  line: 'cap'
}, {
  key: 'hp',
  icon: '❤️',
  name: '体力回復',
  ok: '体力を8割回復',
  ng: '体力 −30・どんより',
  line: 'heal'
}, {
  key: 'loyal',
  icon: '🤝',
  name: '忠誠度アップ',
  ok: '忠誠度 +15',
  ng: '変化なし',
  line: 'loy'
}, {
  key: 'pop',
  icon: '⭐',
  name: '人気アップ',
  ok: '人気 +15',
  ng: '人気 −5',
  line: 'pop'
}]);
const MSX_LOT = Object.freeze({
  self: 'drill',
  rest: 'rest',
  talk: 'chat',
  tip: 'tip',
  friend: 'friend'
});
const msxUseSound = typeof useSuccessSound === 'function' ? useSuccessSound : () => {};
const msxUseScene = typeof useSuccessScene === 'function' ? useSuccessScene : () => {};
const MSX_REST_SOUND = Object.freeze({
  rest: 'rest',
  play: 'play',
  clinic: 'hospital'
});
const MSX_RES_SOUND = Object.freeze({
  great: 'trainGreat',
  ok: 'trainOk',
  fail: 'trainFail',
  sab: 'trainSkip'
});
const msxLayout = () => {
  if (typeof window === 'undefined') return '';
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w > h && h < 520) return 'land';
  return w <= 340 ? 's320' : '';
};
const msxPlayMergeOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucPlayMerge === true || typeof msxDebugOpened !== 'undefined' && msxDebugOpened === true;
const msxCardOf = (v, stat) => v && v.cards ? v.cards[`train:${stat}`] || v.cards[`light:${stat}`] || null : null;
const msxMemberName = m => !m ? '' : m.kind === 'base' || !m.name || m.name === m.species ? msxMonName(m.species) : m.name;
const msxLoyalOf = s => {
  const S = msxSuc && msxSuc.SUC;
  return S && typeof S.loyalOf === 'function' ? Math.round(Number(S.loyalOf(s)) || 0) : 0;
};
const gfxSnap = s => ({
  pop0: Math.round(Number(s.pop) || 0),
  loy0: msxLoyalOf(s),
  ama0: Math.round(Number(s.ama) || 0),
  fear0: Math.round(Number(s.fear) || 0)
});
const msxGfxItemsOf = (p, s) => {
  if (!p) return [];
  const o = [];
  const add = (k, e, name, from, to, max, extra = {}) => {
    if (Number.isFinite(from) && Number.isFinite(to)) o.push({
      k,
      e,
      name,
      from,
      to,
      max,
      ...extra
    });
  };
  add('hp', '❤️', '体力', p.hp0, s.hp, Math.max(1, s.hpMax), {
    cls: 'hp'
  });
  add('stress', '💢', 'ストレス', p.st0, s.stress, 100, {
    cls: 'st',
    good: Number.isFinite(p.st0) ? s.stress < p.st0 : true
  });
  add('loyal', '🤝', '忠誠度', p.loy0, msxLoyalOf(s), 100);
  add('ama', '🍬', '甘え度', p.ama0, Math.round(Number(s.ama) || 0), 50);
  add('fear', '⚡', '恐れ度', p.fear0, Math.round(Number(s.fear) || 0), 50);
  add('pop', '⭐', '人気', p.pop0, Math.round(Number(s.pop) || 0), 100);
  return o;
};
function MsxCmTap({
  m,
  className,
  attrs,
  children
}) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef(null);
  const root = open && ref.current ? ref.current.closest('.msx') : null;
  return React.createElement(React.Fragment, null, React.createElement("button", _extends({
    type: "button",
    ref: ref,
    className: `${className} msx-cm-tap`,
    onClick: () => setOpen(true),
    "aria-label": `${msxMemberName(m)}のアシスト効果を見る`
  }, attrs || {}), children), open && root && typeof MsxAssistDetail === 'function' && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(React.createElement(MsxAssistDetail, {
    mem: m,
    kind: m.kind === 'base' ? 'base' : 'team',
    name: msxMemberName(m),
    sub: m.kind === 'base' ? 'ベースモン' : `Lv.${m.lv || 1}・${msxMonName(m.species)}`,
    onClose: () => setOpen(false)
  }), root) : null);
}
const MSX_LW_WHY = Object.freeze({
  turnHp: ['体力の余裕', '体力を7割以上残してターンを終えた'],
  turnLow: ['体力不足', '体力が7割より少ないままターンを終えた'],
  praise: ['ほめたこと', 'ほめた'],
  scold: ['叱ったこと', '叱った'],
  idle: ['放っておいたこと', 'しばらく、ほめも叱りもしなかった'],
  play: ['遊び', 'いっしょに遊んだ'],
  meal: ['ごはん', 'ごはんを食べた'],
  mealSkip: ['ごはん抜き', 'ごはんを抜いた'],
  story: ['お話', 'お話の出来事'],
  item: ['アイテム', 'アイテムを使った'],
  win: ['勝利', '試合に勝った'],
  away: ['家出', '家出から戻った'],
  event: ['出来事', '出来事があった']
});
const msxLwWhy = (w, long) => {
  const r = MSX_LW_WHY[w];
  return r ? r[long ? 1 : 0] : '出来事';
};
const msxLwAmt = x => [x.a ? `🍬甘え+${x.a}` : '', x.f ? `⚡恐れ+${x.f}` : ''].filter(Boolean).join(' ');
const msxLwList = s => s && Array.isArray(s.lw) ? s.lw.filter(x => x && typeof x === 'object' && (Number(x.a) > 0 || Number(x.f) > 0)) : [];
const msxLwNow = s => {
  const l = msxLwList(s);
  const t = Number(s && s.turn) || 0;
  return l.filter(x => Number(x.t) >= t - 1);
};
const msxBandMem = {
  id: null,
  loy: 0,
  pop: 0,
  dl: 0,
  dp: 0,
  tl: 0,
  tp: 0
};
const MSX_BAND_DELTA_MS = 2600;
function MsxRoad({
  period,
  turn,
  today
}) {
  const left = today ? 0 : period.key === 'final' ? Math.max(1, 4 - period.at) : period.left;
  const month = msxCalendar(turn + Math.max(0, left - 1)).month;
  const names = ['デビュー', 'ジュニア', 'ミドル', 'プロ', '最後'];
  return React.createElement("div", {
    className: "msx-road",
    "data-msx-road": left
  }, React.createElement("div", {
    className: "rd-goal"
  }, left ? `${month}月の本番まで` : '今日は本番', " ", left ? React.createElement("b", null, "あと", left, "回") : null), React.createElement("div", {
    className: "rd-track"
  }, names.map((name, i) => React.createElement("span", {
    key: name,
    className: i <= period.index ? 'passed' : '',
    "aria-current": i === period.index ? 'step' : undefined
  }, name))));
}
function MsxBand({
  s,
  v,
  ev,
  road = false,
  today = false,
  use = 0,
  stAdd = 0,
  hpFrom = null,
  stFrom = null,
  gainTag = true
}) {
  const [stOpen, setStOpen] = useState(false);
  const cal = msxCalendar(s.turn);
  const max = Math.max(1, s.hpMax);
  const hp = Math.max(0, Math.min(max, s.hp));
  const after = Math.min(max, Math.max(0, hp - use));
  const SUCb = msxSuc && msxSuc.SUC;
  const loy = SUCb && typeof SUCb.loyalOf === 'function' ? Math.round(Number(SUCb.loyalOf(s)) || 0) : 0;
  const pop = Math.round(Number(s.pop) || 0);
  const M = msxBandMem;
  const now = Date.now();
  if (M.id !== s.id) Object.assign(M, {
    id: s.id,
    loy,
    pop,
    dl: 0,
    dp: 0,
    tl: 0,
    tp: 0
  });else {
    if (loy !== M.loy) {
      M.dl = loy - M.loy;
      M.tl = now;
      M.loy = loy;
    }
    if (pop !== M.pop) {
      M.dp = pop - M.pop;
      M.tp = now;
      M.pop = pop;
    }
  }
  const dTag = (d, t) => d && now - t < MSX_BAND_DELTA_MS ? React.createElement("em", {
    key: t,
    className: `v-dl ${d > 0 ? 'up' : 'dn'}`
  }, d > 0 ? `+${d}` : d) : null;
  const hpGain = Number.isFinite(hpFrom) ? Math.round(hp - Math.max(0, Math.min(max, hpFrom))) : 0;
  const stGain = Number.isFinite(stFrom) ? Math.round(s.stress - stFrom) : 0;
  const grow = (from, to) => Number.isFinite(from) && from !== to ? {
    '--w0': `${Math.max(0, Math.min(100, from))}%`,
    animation: 'msxBarGrow .9s ease-out both'
  } : null;
  return React.createElement("div", {
    className: "v-band",
    "data-msx-turn": s.turn
  }, React.createElement("div", {
    className: "v-b1"
  }, road ? React.createElement(MsxRoad, {
    period: v.period,
    turn: s.turn,
    today: today
  }) : v.period.key === 'final' ? React.createElement("div", {
    className: "v-turn hf",
    "data-msx-hfband": v.period.at >= 3 ? 'day' : 3 - v.period.at
  }, React.createElement("span", {
    className: "ph hf"
  }, "HF進出", React.createElement("small", null, cal.year, "年目 ", cal.month, "月")), React.createElement("div", {
    className: "n"
  }, v.period.at >= 3 && s.over ? React.createElement("b", {
    className: "hfday"
  }, "終了") : v.period.at >= 3 ? React.createElement("b", {
    className: "hfday",
    "data-msx-hfround": true
  }, "大会の日") : React.createElement(React.Fragment, null, "あと", React.createElement("b", null, 3 - v.period.at), "ターン"))) : React.createElement("div", {
    className: "v-turn"
  }, React.createElement("span", {
    className: "ph"
  }, v.period.name, React.createElement("small", null, cal.year, "年目 ", cal.month, "月")), React.createElement("div", {
    className: "n"
  }, "残り", React.createElement("b", null, v.period.left), "ターン")), React.createElement("button", {
    type: "button",
    className: "v-pow",
    onClick: () => setStOpen(true),
    "aria-label": "6つの能力を見る",
    "data-msx-band-pow": true
  }, React.createElement("div", null, React.createElement("small", null, "総合力 ▸"), React.createElement("b", null, msxFmt(ev.power))), React.createElement("i", {
    className: `${msxRankCls(ev.rank)} big`
  }, ev.rank))), React.createElement("div", {
    className: "v-b2"
  }, React.createElement("div", {
    className: `v-ga hp${after < max * 0.3 ? ' low' : ''}`
  }, React.createElement("span", null, "❤️ 体力"), React.createElement("div", {
    className: "tr"
  }, React.createElement("i", {
    style: {
      width: `${after / max * 100}%`,
      ...(grow(Number.isFinite(hpFrom) ? hpFrom / max * 100 : NaN, after / max * 100) || {})
    }
  }), use > 0 ? React.createElement("u", {
    style: {
      left: `${after / max * 100}%`,
      width: `${Math.min(hp, use) / max * 100}%`
    }
  }) : null, max > 100 ? React.createElement("s", {
    style: {
      left: `${100 / max * 100}%`
    }
  }) : null), use > 0 ? React.createElement("em", null, "−", use) : use < 0 ? React.createElement("em", {
    className: "hl",
    "data-msx-band-hp-gain": true
  }, "+", -use) : hpGain && gainTag ? React.createElement("em", {
    className: hpGain > 0 ? 'hl' : '',
    "data-msx-band-hp-gain": true
  }, hpGain > 0 ? `+${hpGain}` : hpGain) : null, React.createElement("b", null, hp, React.createElement("small", {
    className: max > 100 ? 'cap' : ''
  }, "/", max, max > 100 ? '▲' : ''))), React.createElement("div", {
    className: "v-ga st"
  }, React.createElement("span", null, "💢 ストレス"), React.createElement("div", {
    className: "tr"
  }, React.createElement("i", {
    style: {
      width: `${s.stress}%`,
      ...(grow(stFrom, s.stress) || {})
    }
  }), stAdd ? React.createElement("u", {
    className: "add",
    style: {
      left: `${s.stress}%`,
      width: `${Math.min(100 - s.stress, stAdd)}%`
    }
  }) : null), stAdd ? React.createElement("em", {
    className: "pl"
  }, "+", stAdd) : stGain && gainTag ? React.createElement("em", {
    className: stGain < 0 ? 'hl' : 'pl'
  }, stGain > 0 ? `+${stGain}` : stGain) : null, React.createElement("b", null, s.stress, React.createElement("small", null, "/100")))), React.createElement("div", {
    className: "v-b3",
    "data-msx-band-loy": true
  }, typeof MsxAidMini === 'function' ? React.createElement(MsxAidMini, {
    s: s
  }) : null, React.createElement("span", null, "🤝 忠誠 ", React.createElement("b", null, loy), React.createElement("small", null, "/100"), dTag(M.dl, M.tl)), React.createElement("span", null, "⭐ 人気 ", React.createElement("b", null, pop), dTag(M.dp, M.tp)), React.createElement("span", null, "方針 ", React.createElement("b", null, MSX_POLICY_SCALE[Math.max(-3, Math.min(3, s.pol || 0)) + 3])), (() => {
    const l = msxLwNow(s);
    if (!l.length) return null;
    const x = l[l.length - 1];
    return React.createElement("span", {
      className: "v-lw",
      "data-msx-band-lw": true,
      title: l.map(y => `${msxLwWhy(y.w, true)}: ${msxLwAmt(y)}`).join(' / ')
    }, React.createElement("small", null, (Number(x.t) || 0) < (Number(s.turn) || 0) && (x.w === 'turnHp' || x.w === 'turnLow') ? '前のターン ' : '', msxLwWhy(x.w), "で "), msxLwAmt(x), l.length > 1 ? React.createElement("small", null, ` ほか${l.length - 1}`) : null);
  })()), stOpen ? React.createElement(MsxStatSheet, {
    s: s,
    ev: ev,
    onClose: () => setStOpen(false)
  }) : null);
}
const MSX_YOSU_NAME = {
  sabori: 'サボりグセ',
  utsu: 'どんより'
};
function msxClinicText(cured, yosu) {
  const nm = ks => ks.map(k => `「${MSX_YOSU_NAME[k] || k}」`).join('と');
  const c = (Array.isArray(cured) ? cured : []).filter(k => MSX_YOSU_NAME[k]);
  const left = Object.keys(yosu || {}).filter(k => MSX_YOSU_NAME[k] && yosu[k]);
  const parts = [];
  if (c.length) parts.push(`${nm(c)}が治った!`);
  if (left.length) parts.push(`${nm(left)}は今回は治らなかった。もう1回来れば必ず治る。`);
  return parts.join(' ');
}
let msxStAptView = {
  id: null,
  on: false
};
const msxStAptSubs = new Set();
const msxStAptFlip = id => {
  msxStAptView = {
    id,
    on: !(msxStAptView.on && msxStAptView.id === id)
  };
  msxStAptSubs.forEach(f => {
    try {
      f(n => n + 1);
    } catch (e) {}
  });
};
const msxChNeedText = need => Object.entries(need || {}).map(([k, n]) => k === 'fame' ? `賞金 ${msxFmt(n)}G が要る` : `${k} ${n} が要る`).join('・');
function MsxStRow({
  stats,
  ups,
  main,
  preview = false,
  who = null
}) {
  const grow = Boolean(ups) && !preview && MSX_STATS.some(k => ups[k]);
  const calm = typeof msxFxCalm === 'function' && msxFxCalm();
  const sig = grow ? MSX_STATS.map(k => `${stats[k]}:${ups[k] || 0}`).join('|') : '';
  const [on, setOn] = useState(!grow || calm);
  const [zout, setZout] = useState(!grow || calm);
  useEffect(() => {
    if (!grow || calm) {
      setOn(true);
      setZout(true);
      return undefined;
    }
    setOn(false);
    setZout(false);
    let a = 0;
    let b = 0;
    a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setOn(true));
    });
    const z = setTimeout(() => setZout(true), 2600);
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
      clearTimeout(z);
    };
  }, [sig]);
  const [t, setT] = useState(grow && !calm ? 0 : 1);
  useEffect(() => {
    if (!grow || calm) {
      setT(1);
      return undefined;
    }
    setT(0);
    let id = 0;
    const t0 = performance.now() + 250;
    const step = now => {
      const x = Math.max(0, Math.min(1, (now - t0) / 900));
      setT(x);
      if (x < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [sig]);
  const ease = x => 1 - Math.pow(1 - x, 3);
  const pct = n => `${Math.max(0, Math.min(100, n / 9.99))}%`;
  const zoomA = grow && !calm && !zout;
  const zoomS = grow && !calm;
  const [, setAptTick] = useState(0);
  useEffect(() => {
    msxStAptSubs.add(setAptTick);
    return () => {
      msxStAptSubs.delete(setAptTick);
    };
  }, []);
  const tgId = who && who.species && who.id ? who.id : null;
  const aptOn = !!(tgId && msxStAptView.on && msxStAptView.id === tgId);
  const aptL = tgId && typeof msxAptOf === 'function' ? msxAptOf(who.species) : null;
  const tgProps = tgId ? {
    role: 'button',
    tabIndex: 0,
    'aria-label': aptOn ? '能力の数の表示に戻す' : '能力の素質を見る',
    'data-msx-st-toggle': aptOn ? 'apt' : 'num',
    onClick: () => msxStAptFlip(tgId),
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        msxStAptFlip(tgId);
      }
    }
  } : {};
  return React.createElement("div", _extends({}, tgProps, {
    className: `v-st${tgId ? ' tg' : ''}${aptOn ? ' apton' : ''}${grow ? ' grow' : ''}${grow && on ? ' on' : ''}${grow && !calm ? ' gs-a' : ''}${zoomA ? ' zin' : ''}${zoomS ? ' zs' : ''}${zoomA && MSX_STATS.filter(k => ups[k]).length > 3 ? ' many' : ''}`,
    "data-msx-st-grow": grow ? on ? 'on' : 'pre' : undefined
  }), tgId ? React.createElement("p", {
    className: "v-sthd",
    "aria-hidden": "true"
  }, aptOn ? React.createElement("span", {
    className: "lg"
  }, "素質は能力の伸びやすさ(A が1番)") : React.createElement("span", {
    className: "lg"
  }, "能力 ", React.createElement("i", {
    className: "msx-srk rF"
  }, "F"), "〜", React.createElement("i", {
    className: "msx-srk rS"
  }, "S"), " はランク"), React.createElement("span", {
    className: "v-sttg"
  }, "⇄ ", aptOn ? '数に戻す' : '素質を見る')) : null, MSX_STATS.map(k => {
    const u = ups ? ups[k] || 0 : 0;
    const after = stats[k];
    const before = Math.max(0, after - (grow ? u : 0));
    const span = Math.max(60, Math.ceil(Math.abs(u) * 2.6 / 10) * 10);
    const top = Math.max(999, Math.ceil(Math.max(after, before) / 10) * 10 + 10);
    const lo = Math.max(0, Math.min(top - span, Math.floor((Math.max(after, before) - span * 0.82) / 10) * 10));
    const zp = n => zoomS && u ? `${Math.max(0, Math.min(100, (n - lo) / span * 100))}%` : pct(n);
    const tick = zoomS && u ? {
      backgroundSize: `${1000 / span}% 100%`
    } : undefined;
    const cur = grow && u ? before + (after - before) * ease(t) : after;
    const capEff = typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.statCapOf === 'function' ? msxSuc.SUC.statCapOf(who, k) : who && who.cap && Number.isFinite(who.cap[k]) ? Math.max(999, who.cap[k]) : 999;
    const cap = Math.max(capEff, after);
    return React.createElement("div", {
      key: k,
      className: `${u > 0 ? 'up' : u < 0 ? 'dn' : ''}${k === main ? ' main' : ''}`
    }, React.createElement("small", null, MSX_STAT_ICON[k], MSX_STAT_NAME[k]), React.createElement("span", {
      className: "vl"
    }, typeof msxStatRankOf === 'function' ? React.createElement("i", {
      className: msxStatRankCls(after),
      "data-msx-stat-rank": k
    }, msxStatRankOf(after)) : null, React.createElement("b", null, grow && u ? Math.round(before + (after - before) * ease(t)) : stats[k])), React.createElement("span", {
      className: "br"
    }, aptOn && aptL ? React.createElement("span", {
      className: `ap a${aptL[MSX_STATS.indexOf(k)]}`
    }, "素質 ", aptL[MSX_STATS.indexOf(k)]) : grow && u ? React.createElement("u", {
      className: "g",
      style: tick
    }, React.createElement("i", {
      style: {
        width: zp(u > 0 ? cur : after)
      }
    }), u > 0 ? React.createElement("s", {
      className: "gu",
      style: {
        left: zp(before),
        width: `calc(${zp(cur)} - ${zp(before)})`
      }
    }) : React.createElement("s", {
      className: "gd",
      style: {
        left: zp(after),
        width: `calc(${zp(before)} - ${zp(after)})`
      }
    })) : React.createElement("u", {
      className: after > 999 ? 'ov' : undefined
    }, React.createElement("i", {
      style: {
        width: pct(after)
      }
    }), after > 999 ? React.createElement("b", {
      className: "ov",
      "data-msx-stat-over": after - 999,
      style: {
        width: pct(after - 999)
      }
    }) : null), aptOn ? null : React.createElement("small", {
      className: "cap"
    }, "/", cap)), ups ? React.createElement("em", null, u > 0 ? `+${u}` : u < 0 ? `−${-u}` : '') : null);
  }));
}
function MsxPartySheet({
  s,
  tagAt,
  onClose,
  withStats = false
}) {
  const bar = b => React.createElement("span", {
    className: "pbar"
  }, React.createElement("i", {
    style: {
      width: `${Math.max(0, Math.min(100, b))}%`
    }
  }), React.createElement("em", {
    style: {
      left: `${Math.max(0, Math.min(100, tagAt))}%`
    }
  }));
  const row = (key, face, name, subTx, b) => React.createElement("div", {
    key: key,
    className: `msx-pty-r${b >= tagAt ? ' tag' : ''}`,
    "data-msx-party-row": true
  }, React.createElement("span", {
    className: "fc"
  }, face), React.createElement("span", {
    className: "tx"
  }, React.createElement("b", {
    className: "nm"
  }, name), React.createElement("small", null, subTx), React.createElement("span", {
    className: "bd"
  }, "親密度", bar(b), React.createElement("b", null, b), b >= tagAt ? React.createElement("span", {
    className: "msx-pty-tg"
  }, "🤝 タッグ") : null)));
  return React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-party": true,
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-dt msx-pty",
    onClick: e => e.stopPropagation(),
    role: "dialog",
    "aria-modal": "true"
  }, React.createElement("h3", null, withStats ? '能力・素質と編成' : '編成の7体'), withStats ? React.createElement(MsxStRow, {
    who: s,
    stats: s.stats
  }) : null, React.createElement("div", {
    className: "msx-note"
  }, "親密度が", tagAt, "以上になると、いっしょにトレーニングしたときに友情タッグが起きる(棒の白い線)"), React.createElement("div", {
    className: "msx-dt-body"
  }, s.team.map((m, i) => row(i, React.createElement(MsxMonFace, {
    species: m.species,
    colors: m.colors
  }), msxMemberName(m), `${m.kind === 'base' ? 'ベースモン' : `ランク ${m.rank}`}${Array.isArray(m.top) && m.top.length ? `・得意 ${m.top.map(k => MSX_STAT_NAME[k]).join('・')}` : ''}`, Number(s.bond[i]) || 0)), row('aid', React.createElement("img", {
    src: msxFace(s.aid, 'happy'),
    alt: ""
  }), msxAidName(s.aid), '助手', Number(s.aidBond) || 0)), React.createElement("button", {
    type: "button",
    className: "msx-dt-close",
    "data-msx-party-close": true,
    onClick: onClose
  }, "閉じる")));
}
function MsxStatSheet({
  s,
  ev,
  onClose
}) {
  return React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-stat-sheet": true,
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-dt msx-stsh",
    onClick: e => e.stopPropagation(),
    role: "dialog",
    "aria-modal": "true"
  }, React.createElement("h3", null, "いまの能力"), React.createElement("div", {
    className: "msx-stsh-pow"
  }, "総合力 ", React.createElement("b", null, msxFmt(ev.power)), React.createElement("i", {
    className: `${msxRankCls(ev.rank)} big`
  }, ev.rank)), React.createElement(MsxStRow, {
    who: s,
    stats: s.stats
  }), React.createElement("button", {
    type: "button",
    className: "msx-dt-close",
    "data-msx-stat-close": true,
    onClick: onClose
  }, "閉じる")));
}
function MsxPf({
  m,
  bond,
  tagAt,
  cls = '',
  aid
}) {
  const tag = bond >= tagAt;
  if (aid) return React.createElement("span", {
    className: `v-pf as${tag ? ' tag' : ''} ${cls}`
  }, React.createElement("img", {
    src: msxFace(aid, 'happy'),
    alt: ""
  }), React.createElement("i", {
    className: "af"
  }, React.createElement("b", {
    style: {
      width: `${bond}%`
    }
  })));
  const r = m.kind === 'base' ? 'G' : m.rank;
  return React.createElement("span", {
    className: `v-pf r${r}${m.kind === 'base' ? ' base' : ''}${tag ? ' tag' : ''} ${cls}`
  }, React.createElement(MsxMonFace, {
    species: m.species,
    colors: m.colors
  }), React.createElement("i", {
    className: "af"
  }, React.createElement("b", {
    style: {
      width: `${bond}%`
    }
  })));
}
const msxMoodOf = s => {
  if (!s) return 'calm';
  if (typeof msxFxMoodOf === 'function') {
    try {
      const m = msxFxMoodOf(s);
      if (m) return m;
    } catch (e) {}
  }
  const r = s.hpMax > 0 ? s.hp / s.hpMax : 1;
  if (s.yosu && s.yosu.utsu) return 'sad';
  if (r < 0.3) return 'tired';
  if (s.stress >= 60) return 'sulky';
  if (r >= 0.85 && s.stress < 20) return 'joy';
  return 'calm';
};
function MsxMonArt({
  run,
  className,
  style,
  live = false,
  react = null,
  noPeak = false
}) {
  const sp = run.s.species;
  const kira = typeof msxKiraOf === 'function' ? msxKiraOf(run.s.awake) : null;
  const omen = run.s.omen && typeof MsxOmenFx === 'function' ? run.s.omen.k : 0;
  const peak = !noPeak && typeof MsxPeakFx === 'function' && msxSuc && typeof msxSuc.SUC.peakInfo === 'function' && !run.s.over && msxSuc.SUC.peakInfo(run.s).state === 'in';
  if ((kira || omen || peak) && typeof MsxKira === 'function') {
    const scn = msxSceneBg(run.s.turn);
    const inner = live && typeof MsxLiveMon === 'function' ? React.createElement(MsxLiveMon, {
      species: sp,
      colors: run.colors,
      mood: msxMoodOf(run.s),
      season: scn.season,
      time: scn.time === '昼' ? 'day' : scn.time === '夕方' ? 'evening' : 'night',
      react: react,
      seed: run.id,
      pyoko: true
    }) : run.colors && run.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
      baseId: sp,
      src: msxMonImg(sp),
      masuColors: run.colors,
      alt: "",
      draggable: false,
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'contain'
      }
    }) : React.createElement("img", {
      src: msxMonImg(sp),
      alt: "",
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'contain'
      }
    });
    return React.createElement("span", {
      className: `${className || ''}${live ? ' msx-live' : ''}${omen ? ` msx-omen-on k${omen}` : ''}${peak ? ' msx-peakon' : ''}`,
      style: style,
      "data-msx-mon-kira": kira || ''
    }, peak ? React.createElement(MsxPeakFx, {
      layer: "back"
    }) : null, React.createElement(MsxKira, {
      kind: kira,
      src: msxMonImg(sp),
      fill: true
    }, inner), React.createElement(MsxOmenFx, {
      k: omen
    }), peak ? React.createElement(MsxPeakFx, {
      layer: "front"
    }) : null);
  }
  if (live && typeof MsxLiveMon === 'function') {
    const scn = msxSceneBg(run.s.turn);
    return React.createElement("span", {
      className: `${className || ''} msx-live`,
      style: style
    }, React.createElement(MsxLiveMon, {
      species: sp,
      colors: run.colors,
      mood: msxMoodOf(run.s),
      season: scn.season,
      time: scn.time === '昼' ? 'day' : scn.time === '夕方' ? 'evening' : 'night',
      react: react,
      seed: run.id,
      pyoko: true
    }));
  }
  const cls = `${className || ''}${live ? ' msx-hop' : ''}`;
  if (run.colors && run.colors.some(Boolean) && typeof DyedMonsterImage === 'function') {
    return React.createElement("span", {
      className: cls,
      style: style
    }, React.createElement(DyedMonsterImage, {
      baseId: sp,
      src: msxMonImg(sp),
      masuColors: run.colors,
      alt: "",
      draggable: false,
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'contain'
      }
    }));
  }
  return React.createElement("img", {
    className: cls,
    style: style,
    src: msxMonImg(sp),
    alt: ""
  });
}
function MsxSay({
  aid,
  ex = 'happy',
  text
}) {
  return React.createElement("div", {
    className: "v-sayrow"
  }, React.createElement("img", {
    className: "fc",
    src: msxFace(aid, ex),
    alt: ""
  }), React.createElement("div", {
    className: "bub"
  }, text));
}
const MSX_DBG_FIT_KEY = 'mh_monsuc_dbg_fit_v1';
const msxDbgFitRead = () => {
  try {
    return localStorage.getItem(MSX_DBG_FIT_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const msxDbgFitWrite = on => {
  try {
    if (on) localStorage.setItem(MSX_DBG_FIT_KEY, '1');else localStorage.removeItem(MSX_DBG_FIT_KEY);
  } catch (_) {}
};
const MSX_DBG_MUA05_KEY = 'mh_monsuc_dbg_mua05_v1';
const msxDbgMua05Read = () => {
  try {
    return localStorage.getItem(MSX_DBG_MUA05_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const msxDbgMua05Write = on => {
  try {
    if (on) localStorage.setItem(MSX_DBG_MUA05_KEY, '1');else localStorage.removeItem(MSX_DBG_MUA05_KEY);
  } catch (_) {}
};
const MSX_DBG_UK3_KEY = 'mh_monsuc_dbg_uk3_v1';
const MSX_DBG_HP3_KEY = 'mh_monsuc_dbg_hp3_v1';
const msxDbgHp3Read = () => {
  try {
    return localStorage.getItem(MSX_DBG_HP3_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const msxDbgHp3Write = on => {
  try {
    if (on) localStorage.setItem(MSX_DBG_HP3_KEY, '1');else localStorage.removeItem(MSX_DBG_HP3_KEY);
  } catch (_) {}
};
const msxDbgUk3Read = () => {
  try {
    return localStorage.getItem(MSX_DBG_UK3_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const msxDbgUk3Write = on => {
  try {
    if (on) localStorage.setItem(MSX_DBG_UK3_KEY, '1');else localStorage.removeItem(MSX_DBG_UK3_KEY);
  } catch (_) {}
};
function MonheroSuccessScreen({
  onClose,
  callNameOf,
  bondLvOf,
  debug = false,
  startView = null
}) {
  const [view, setView] = useState('loading');
  const [data, setData] = useState(null);
  const [run, setRunState] = useState(null);
  const [layout, setLayout] = useState(msxLayout);
  const [ask, setAsk] = useState(null);
  const [carryShop, setCarryShop] = useState(false);
  const lendRef = useRef({});
  const [playSub, setPlaySub] = useState('main');
  msxUseSound(view === 'play' || view === 'loading' || view === 'fail' ? null : 'menu');
  const wearOn = typeof msxBeta3On === 'function' ? msxBeta3On(!!debug) : !!debug && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead();
  const wearDbg = !!debug && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead();
  if (typeof msxWearSet === 'function') msxWearSet(view === 'start' ? wearOn ? {
    live: true
  } : null : run && run.wear ? run.wear : wearDbg && run && run.s ? {
    aid: run.s.aid,
    c: ''
  } : null);
  useEffect(() => () => {
    if (typeof msxWearSet === 'function') msxWearSet(null);
  }, []);
  const lookAid = typeof msxAidLookAid === 'function' ? msxAidLookAid(run, debug) : null;
  if (typeof msxAidLookCur !== 'undefined') msxAidLookCur = lookAid;
  useEffect(() => () => {
    if (typeof msxAidLookCur !== 'undefined') msxAidLookCur = null;
  }, []);
  const [tutTurn, setTutTurn] = useState(null);
  useEffect(() => {
    const on = () => setLayout(msxLayout());
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('orientationchange', on);
    };
  }, []);
  useEffect(() => {
    if (typeof monsucRankFlush === 'function') {
      try {
        monsucRankFlush();
      } catch (_) {}
    }
  }, []);
  const [loadTry, setLoadTry] = useState(0);
  useEffect(() => {
    let alive = true;
    msxLoad().then(async L => {
      if (!alive) return;
      if (!L) {
        setView('fail');
        return;
      }
      const d = await msxReadAll(L.SUC);
      if (!alive) return;
      setData(d);
      setRunLoaded(d.run);
      setView(startView === 'box' ? 'box' : 'home');
    });
    return () => {
      alive = false;
    };
  }, [loadTry]);
  const revRef = useRef(0);
  const setRunLoaded = r => {
    revRef.current = r && Number.isFinite(Number(r.rev)) ? Number(r.rev) : 0;
    setRunState(r);
  };
  const setRun = r0 => {
    let r = r0 && typeof msxBeatMark === 'function' ? msxBeatMark(r0) : r0;
    if (r) {
      revRef.current += 1;
      r = {
        ...r,
        rev: revRef.current
      };
    }
    setRunState(r);
    if (!r) return Promise.resolve(true);
    const p = msxSaveRun(r, !!debug);
    Promise.resolve(p).then(res => {
      if (res === 'stale') setAsk({
        text: 'ほかの画面で、この育成が先に進んでいます。保存されている続きを読み直します',
        yes: '読み直す',
        onYes: toHome
      });
    }).catch(() => {});
    return p;
  };
  const setMeta = meta => {
    setData(d => ({
      ...d,
      meta
    }));
    msxSaveMeta(meta);
  };
  const refreshMeta = async () => {
    try {
      const raw = await storeGet(MSX_KEYS.meta, null);
      const m = msxNormMeta(raw);
      setData(d => d ? {
        ...d,
        meta: m
      } : d);
    } catch (e) {}
  };
  const toHome = () => {
    (typeof msxSaveWait === 'function' ? msxSaveWait() : Promise.resolve()).then(() => msxReadAll(msxSuc.SUC)).then(d => {
      setData(d);
      setRunLoaded(d.run);
    }).catch(() => {});
    setView('home');
  };
  const startingRef = useRef(false);
  const [omaBusy, setOmaBusy] = useState(false);
  const startRun = async cfg => {
    if (startingRef.current) return false;
    startingRef.current = true;
    try {
      return await startRunNow(cfg);
    } finally {
      startingRef.current = false;
    }
  };
  const startRunNow = async cfg => {
    const {
      SUC
    } = msxSuc;
    if (cfg.friendId && typeof monsucLendUse === 'function') {
      let r = lendRef.current[cfg.friendId] || null;
      if (!r) {
        try {
          r = await monsucLendUse(cfg.friendId);
        } catch (e) {
          r = {
            ok: false,
            reason: 'network'
          };
        }
        if (r && r.ok) lendRef.current[cfg.friendId] = r;
      }
      if (!r || !r.ok) cfg = {
        ...cfg,
        team: cfg.team.map(m => m && m.friend ? {
          kind: 'base',
          species: cfg.baseFill || cfg.species
        } : m)
      };
    }
    const id = `r${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    const known = k => !!(SUC.ITEMS && SUC.ITEMS[k]);
    const carry = cfg.items.filter(k => MSX_ITEM_BY_ID[k] && MSX_ITEM_BY_ID[k].when === 'before');
    const bag = {};
    cfg.items.filter(k => MSX_ITEM_BY_ID[k] && MSX_ITEM_BY_ID[k].when === 'both').forEach(k => {
      bag[k] = 1;
    });
    const fromMon = cfg.from && typeof cfg.from.box === 'string' ? data.box.mons.find(m => m.id === cfg.from.box && !m.raised) || null : null;
    let rivals = [];
    try {
      rivals = typeof msxRivalsBuild === 'function' ? await msxRivalsBuild(SUC, cfg.aid) : [];
    } catch (_) {
      rivals = [];
    }
    const b3 = typeof msxBeta3Rel === 'function' && msxBeta3Rel();
    const b4 = b3 && typeof msxBeta4Rel === 'function' && msxBeta4Rel();
    const fitOn = b3 || !!debug && msxDbgFitRead();
    const uk3On = b3 || !!debug && msxDbgUk3Read();
    const mua05On = b3 && cfg.aid === 'mua' || !!debug && msxDbgMua05Read();
    const hp3On = b3 || !!debug && msxDbgHp3Read();
    const arr3On = cfg.aid === 'atsu' && (b3 || !!debug && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead());
    const ax3On = b3 || !!debug && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead();
    const s = SUC.newRun({
      id,
      rivals,
      species: cfg.species,
      ...(cfg.techPick && typeof cfg.techPick === 'object' ? {
        techPick: cfg.techPick
      } : {}),
      aid: cfg.aid,
      team: cfg.team,
      aidBondLv: cfg.aidBondLv,
      carry,
      bag,
      ...(fromMon && Array.isArray(fromMon.aptBase) ? {
        aptBase: fromMon.aptBase
      } : {}),
      ...(fromMon && Number.isInteger(fromMon.gt) ? {
        type: fromMon.gt
      } : {}),
      ...(fromMon && fromMon.st && typeof fromMon.st === 'object' ? {
        startSt: fromMon.st
      } : {}),
      wonBefore: Array.isArray(data.meta.wonCups) ? data.meta.wonCups : [],
      ...(fitOn ? {
        assistFit: true
      } : {}),
      ...(hp3On ? {
        hpAssist3: true
      } : {}),
      ...(arr3On ? {
        atsuArrange3: true,
        ...(Number.isInteger(cfg.disciple) ? {
          disciple: cfg.disciple
        } : {})
      } : {}),
      ...(uk3On ? {
        uketsugu3: true
      } : {}),
      ...(mua05On ? {
        muaHalf: true
      } : {}),
      ...(ax3On ? {
        aidSkill3: true
      } : {}),
      ...(b4 ? {
        rankBeta4: true
      } : b3 ? {
        rankBeta3: true
      } : {})
    });
    const wear = (b3 || !!debug && msxDbgKikiRead()) && typeof msxWearAtStart === 'function' ? msxWearAtStart(cfg.aid) : null;
    let r = {
      v: 1,
      id,
      s,
      ...(wear ? {
        wear
      } : {}),
      scn: typeof msxScenarioId === 'function' ? msxScenarioId(cfg.scn) : 'hero',
      nick: cfg.nick,
      colors: cfg.colors,
      from: cfg.from,
      items: cfg.items,
      used: 0,
      phase: typeof MsxBirth === 'function' ? 'birth' : 'begin',
      out: null,
      log: [],
      startAt: Date.now()
    };
    const meta = {
      ...data.meta,
      team: cfg.teamSlots.map(t => t.box ? {
        box: t.box
      } : t.assist ? {
        assist: t.assist
      } : {
        base: t.base
      }),
      runs: (data.meta.runs || 0) + 1,
      picked: {
        ...(data.meta.picked || {}),
        [cfg.species]: ((data.meta.picked || {})[cfg.species] || 0) + 1
      }
    };
    let omaUse = null;
    if (cfg.omakase && typeof msxOmaUse === 'function' && typeof msxOmaRunAll === 'function') {
      setOmaBusy(true);
      try {
        omaUse = await msxOmaUse(cfg.omakase, id);
        if (!omaUse.ok) {
          setAsk({
            text: omaUse.reason === 'none' ? '今日のおまかせ育成は使いました。朝4時に戻ります(おまかせ育成券があれば使えます)' : '保存できませんでした。もう1度押してください',
            yes: 'OK',
            onYes: () => {}
          });
          return false;
        }
        let done = null;
        try {
          done = await msxOmaRunAll(SUC, s, cfg.omakase, cfg.nick);
        } catch (e) {
          done = null;
        }
        if (!done) {
          await msxOmaUndo(omaUse);
          setAsk({
            text: '試合の準備を読み込めませんでした。おまかせ育成の回数はそのままです。通信のよいところで、もう1度押してください',
            yes: 'OK',
            onYes: () => {}
          });
          return false;
        }
        r = {
          ...r,
          s: done.s,
          phase: 'over',
          out: null,
          omakase: {
            policy: cfg.omakase.policy,
            scenes: done.scenes,
            seen: false
          }
        };
      } finally {
        setOmaBusy(false);
      }
    }
    if (cfg.items.some(known)) {
      const it = {
        ...meta.items
      };
      cfg.items.filter(known).forEach(k => {
        it[k] = Math.max(0, (it[k] || 0) - 1);
        if (!it[k]) delete it[k];
      });
      meta.items = it;
    }
    const r1 = typeof msxBeatMark === 'function' && !r.omakase ? {
      ...msxBeatMark(r),
      rev: 1
    } : {
      ...r,
      rev: 1
    };
    let saved = false;
    try {
      saved = await (typeof msxStartRunSave === 'function' ? msxStartRunSave(r1, meta) : Promise.all([msxSaveMeta(meta), msxSaveRun(r1, !!debug)]).then(a => a.every(x => x === true)));
    } catch (e) {
      saved = false;
    }
    if (saved !== true) {
      if (omaUse && typeof msxOmaUndo === 'function') await msxOmaUndo(omaUse);
      setAsk({
        text: '保存できませんでした。アイテムと前の育成はそのままです。もう1度「育成を始める」を押してください',
        yes: 'OK',
        onYes: () => {}
      });
      return false;
    }
    lendRef.current = {};
    if (omaUse && typeof msxOmaDone === 'function') msxOmaDone(id);
    setData(d => ({
      ...d,
      meta
    }));
    revRef.current = 1;
    setRunState(r1);
    setView('play');
    return true;
  };
  const quit = () => setAsk({
    text: 'この育成をやめますか? 育てた中身はなくなります(マスモンボックスには入りません)',
    yes: '育成をやめる',
    onYes: async () => {
      let res = false;
      try {
        res = await (typeof msxClearRun === 'function' ? msxClearRun(run && run.id) : storeSet(MSX_KEYS.run, null));
      } catch (e) {
        res = false;
      }
      if (res === false) {
        setAsk({
          text: '保存できませんでした。育成は消えていません。もう1度「育成をやめる」を押してください',
          yes: 'OK',
          onYes: () => {}
        });
        return;
      }
      if (res === 'other') {
        toHome();
        return;
      }
      setRunLoaded(null);
      setView('home');
    }
  });
  const betaCtx = {
    callName: callNameOf ? callNameOf('mua') : '',
    bond: Math.max(1, Number(bondLvOf && bondLvOf('mua')) || 1)
  };
  let content = null;
  if (view === 'loading' || view === 'fail') content = React.createElement(React.Fragment, null, React.createElement(MsxHd, {
    back: "HOMEへ戻る",
    onBack: onClose
  }), React.createElement("div", {
    className: "v-body v-hm"
  }, React.createElement("div", {
    className: "v-scene hm"
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(1).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "v-hm-logo"
  }, React.createElement("img", {
    src: MSX_LOGO_ART,
    alt: "モンヒロサクセス"
  }), typeof MsxBetaMark === 'function' ? React.createElement(MsxBetaMark, null) : null)), view === 'loading' ? React.createElement("div", {
    className: "msx-note",
    style: {
      textAlign: 'center'
    }
  }, "読み込んでいます…") : React.createElement("div", {
    className: "v-card",
    style: {
      textAlign: 'center'
    }
  }, "読み込めませんでした。通信のよいところで、もう1度読み込んでください", React.createElement("button", {
    type: "button",
    className: "msx-btn go",
    style: {
      marginTop: 10
    },
    onClick: () => {
      setView('loading');
      setLoadTry(t => t + 1);
    }
  }, "もう1度読み込む"))));else if (view === 'home') content = React.createElement(MsxHome, {
    guideCtx: betaCtx,
    data: data,
    run: run,
    debug: debug,
    onClose: onClose,
    onBase: typeof MsxBaseMons === 'function' ? () => setView('basemon') : null,
    onBox: typeof MsxR3Box === 'function' ? () => setView('box') : null,
    onContinue: () => setView('play'),
    onNew: () => run && !run.s.over ? setAsk({
      text: '途中の育成があります。新しく始めると、いまの育成はなくなります',
      yes: '新しく始める',
      onYes: () => setView('start')
    }) : setView('start'),
    setMeta: setMeta,
    onWipe: quit,
    onRank: () => setView('rank')
  });else if (view === 'start') content = React.createElement(MsxStart, {
    data: data,
    SUC: msxSuc.SUC,
    onCancel: () => setView('home'),
    onStart: startRun,
    bondLvOf: bondLvOf,
    callNameOf: callNameOf,
    onOpenShop: () => setCarryShop(true),
    debug: !!debug
  });else if (view === 'basemon' && typeof MsxBaseMons === 'function') content = React.createElement(MsxBaseMons, {
    data: data,
    onClose: () => setView('home')
  });else if (view === 'box' && typeof MsxR3Box === 'function') content = React.createElement(MsxR3Box, {
    onClose: startView === 'box' ? onClose : toHome,
    fromMb: startView === 'box'
  });else if (view === 'play' && run && run.omakase && !run.omakase.seen && typeof MsxOmaDigest === 'function') content = React.createElement(MsxOmaDigest, {
    run: run,
    onDone: () => setRun({
      ...run,
      omakase: {
        ...run.omakase,
        seen: true
      }
    })
  });else if (view === 'play' && run) content = React.createElement(MsxPlay, {
    run: run,
    setRun: setRun,
    onPause: toHome,
    onQuit: quit,
    callNameOf: callNameOf,
    bondLvOf: bondLvOf,
    debug: debug,
    onSub: setPlaySub
  });
  let betaKeys = null;
  if (view === 'home' && data) {
    const raisedMons = data.box.mons.filter(m => m && m.raised);
    const lastRaised = raisedMons[raisedMons.length - 1];
    betaKeys = {
      keys: ['open', raisedMons.length > 0 && !(run && run.s && !run.s.over) && 'firstend'],
      ctx: {
        ...betaCtx,
        mon: lastRaised ? lastRaised.nick || msxMonName(lastRaised.species) : undefined
      }
    };
  } else if (view === 'play' && run && run.s && !(run.omakase && !run.omakase.seen)) {
    const s = run.s;
    const ph = run.phase;
    const overReady = s.over !== 'gameover' && !run.arcAfter && !(s.ending && !s.ending.seen);
    const keys = playSub === 'fx' ? null : ph === 'battle' ? [run.out && run.out.r3 ? run.out.r3.stage === 'rank' ? 'rank' : run.out.r3.stage === 'meal' ? 'meal' : null : 'match'] : s.over || ph === 'over' ? overReady ? ['retire'] : null : playSub === 'cup' ? ['cup'] : playSub === 'shugyo' ? ['shugyo'] : playSub === 'train' ? ['train'] : ph === 'event' || ph === 'story' ? ['event'] : ph === 'awake' ? ['awake'] : ph === 'result' && run.out && run.out.result ? ['result'] : ph === 'main' && playSub === 'main' && tutTurn !== s.turn ? ['turn', s.hpMax > 0 && s.hp < s.hpMax * 0.5 && 'rest'] : null;
    if (keys) betaKeys = {
      keys,
      ctx: {
        ...betaCtx,
        mon: run.nick
      },
      onDone: ph === 'main' ? () => setTutTurn(s.turn) : undefined
    };
  }
  const node = React.createElement("div", {
    className: "msx-wrap",
    "data-monhero-success": true,
    role: "dialog",
    "aria-label": "モンヒロサクセス"
  }, React.createElement("style", null, MSX_CSS), typeof MSX_BETA_CSS === 'string' ? React.createElement("style", null, MSX_BETA_CSS) : null, view === 'rank' && typeof MonsucRankScreen === 'function' ? React.createElement(MonsucRankScreen, {
    onBack: () => setView('home')
  }) : null, carryShop && typeof MonsucCarryShop === 'function' ? React.createElement(MonsucCarryShop, {
    onClose: bought => {
      setCarryShop(false);
      if (bought) refreshMeta();
    }
  }) : null, React.createElement("div", {
    className: `msx v3 ${layout}${lookAid ? ' lk' : ''}`,
    "data-msx-view": view,
    "data-msx-aidlook": lookAid || undefined
  }, content, omaBusy ? React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-oma-busy": true
  }, React.createElement("div", {
    className: "msx-sheet",
    style: {
      textAlign: 'center',
      fontSize: 13,
      fontWeight: 900
    }
  }, "🤖 助手が育てています…")) : null, betaKeys && !ask && typeof MsxBetaTalk === 'function' ? React.createElement(MsxBetaTalk, {
    keys: betaKeys.keys,
    ctx: betaKeys.ctx,
    onDone: betaKeys.onDone
  }) : null, ask && React.createElement("div", {
    className: "msx-ov msx-fade"
  }, React.createElement("div", {
    className: "msx-sheet"
  }, React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 900,
      lineHeight: 1.6
    }
  }, ask.text), React.createElement("button", {
    type: "button",
    className: "msx-btn go",
    onClick: () => {
      const f = ask.onYes;
      setAsk(null);
      f();
    }
  }, ask.yes), React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => setAsk(null)
  }, "キャンセル")))), React.createElement("div", {
    className: "msx-portrait-only",
    "data-msx-portrait-only": true,
    role: "alert",
    "aria-live": "polite"
  }, React.createElement("div", {
    className: "in"
  }, React.createElement("div", {
    className: "ph",
    "aria-hidden": "true"
  }, React.createElement("span", null, "📱")), React.createElement("b", null, "スマホを縦向きにしてね"), React.createElement("p", null, "モンヒロサクセスは縦向きで遊べます。", React.createElement("br", null), "縦に戻すと、そのまま続きから遊べます。"))));
  return typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof document !== 'undefined' ? ReactDOM.createPortal(node, document.body) : node;
}
function MsxHomeDeco({
  data
}) {
  const box = (data && data.box && Array.isArray(data.box.mons) ? data.box.mons : []).filter(m => m && m.species && msxMon(m.species));
  const own = [...box.filter(m => m.raised), ...box.filter(m => !m.raised)].slice(0, 2);
  const mons = own.length ? own.map(m => ({
    sp: m.species,
    colors: m.colors
  })) : [{
    sp: 'Mocchi'
  }, {
    sp: 'Suezo'
  }];
  const spots = [{
    left: '57%',
    bottom: '11%',
    height: '28%'
  }, {
    left: '82%',
    bottom: '10%',
    height: '21%'
  }];
  const muaWho = typeof msxWho === 'function' ? msxWho('mua') : null;
  const muaFull = muaWho && typeof assistantFullBodyImage === 'function' ? assistantFullBodyImage(muaWho, 'happy') : null;
  const muaSpot = muaFull ? {
    left: '23%',
    bottom: '11%',
    height: '34%'
  } : {
    left: '25%',
    bottom: '12%',
    height: '30%'
  };
  return React.createElement("div", {
    className: "v-hm-deco",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "v-hm-deco-a",
    style: muaSpot
  }, React.createElement("i", {
    className: "gs"
  }), React.createElement("img", {
    src: muaFull || msxBody('mua', 'happy'),
    alt: "",
    draggable: false
  })), mons.map((m, i) => React.createElement("span", {
    key: `${m.sp}-${i}`,
    className: "v-hm-deco-m",
    style: {
      ...spots[i],
      animationDelay: `${i * 0.7}s`
    }
  }, React.createElement("i", {
    className: "gs"
  }), m.colors && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
    baseId: m.sp,
    src: msxMonImg(m.sp),
    masuColors: m.colors,
    alt: "",
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  }) : React.createElement("img", {
    src: msxMonImg(m.sp),
    alt: "",
    draggable: false
  }))));
}
function MsxHome({
  guideCtx,
  data,
  run,
  debug,
  onClose,
  onContinue,
  onNew,
  setMeta,
  onWipe,
  onRank,
  onBox,
  onBase
}) {
  const SUC = msxSuc.SUC;
  const s = run && run.s;
  const v = s && !s.over ? SUC.peek(s) : null;
  const [dex, setDex] = useState(false);
  const [guide, setGuide] = useState(false);
  const tiles = [onBase ? {
    key: 'bm',
    name: 'ベースモン',
    sub: `${(data.unlocked || []).length}体`,
    on: onBase,
    attr: {
      'data-msx-home-basemon': true
    }
  } : null, onBox ? {
    key: 'box',
    name: 'マスモンボックス',
    sub: `${data.box.mons.length}/${data.box.cap}`,
    on: onBox,
    attr: {
      'data-msx-r3-openbox': true
    }
  } : null, typeof MonsucRankScreen === 'function' ? {
    key: 'rank',
    name: 'ランキング',
    on: onRank,
    attr: {}
  } : null, typeof MsxDex === 'function' ? {
    key: 'dex',
    name: 'イベント図鑑',
    on: () => setDex(true),
    attr: {
      'data-msx-dex-home': true
    }
  } : null].filter(Boolean);
  return React.createElement(React.Fragment, null, dex && typeof MsxDex === 'function' ? React.createElement(MsxDex, {
    aid: s ? s.aid : 'mua',
    nick: run ? run.nick : '',
    onClose: () => setDex(false)
  }) : null, React.createElement(MsxHd, {
    back: "HOMEへ戻る",
    onBack: onClose,
    sub: "モンサクルーム",
    right: typeof MsxBetaTalk === 'function' ? React.createElement(PlateButton, {
      thin: true,
      onClick: () => setGuide(true),
      "data-msx-home-guide": true
    }, "初回案内") : null
  }), guide && typeof MsxBetaTalk === 'function' ? React.createElement(MsxBetaTalk, {
    keys: ['open'],
    ctx: guideCtx,
    always: true,
    onDone: () => setGuide(false)
  }) : null, React.createElement("div", {
    className: "v-body v-hm"
  }, React.createElement("div", {
    className: "v-scene hm"
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s ? s.turn : 1).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), s ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "gr"
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon"
  }), React.createElement("span", {
    className: "v-nm"
  }, run.nick, React.createElement("small", null, msxMonName(s.species)))) : React.createElement(MsxHomeDeco, {
    data: data
  }), React.createElement("div", {
    className: "v-hm-logo"
  }, React.createElement("img", {
    src: MSX_LOGO_ART,
    alt: "モンヒロサクセス"
  }), typeof MsxBetaMark === 'function' ? React.createElement(MsxBetaMark, null) : null)), s ? React.createElement("button", {
    type: "button",
    className: "v-hm-cont",
    onClick: onContinue,
    "data-msx-home-cont": true
  }, React.createElement("span", {
    className: "t"
  }, s.over ? '▶ 結果を見る' : '▶ 続きから', typeof msxBeta4Rel === 'function' && msxBeta4Rel() ? React.createElement("small", {
    "data-msx-run-beta": true
  }, "\u3000β", s.rankBeta || 1) : null), React.createElement("span", {
    className: "d"
  }, run.nick, "(", msxMonName(s.species), ")・", msxAidName(s.aid), "編"), React.createElement("span", {
    className: "d2"
  }, s.over ? 'この育成は終わりました(引退の続きから)' : `${v.period.name}・残り${v.period.left}ターン`)) : React.createElement("div", {
    className: "v-hm-lead",
    "data-msx-home-goal": true
  }, React.createElement("div", null, React.createElement("b", null, "まずは12月のデビュー戦へ"), "体力に気をつけて、得意な力を伸ばそう。"), "全46ターン\u3000約8〜15分\u3000途中で中断できます"), React.createElement(PlateButton, {
    tone: "orange",
    wide: true,
    thin: !!s,
    className: "v-hm-start",
    onClick: onNew,
    "data-msx-home-new": true
  }, "新しく育成を始める ▶"), tiles.length ? React.createElement("div", {
    className: "v-hm-tiles t4"
  }, tiles.map(t => React.createElement(PlateButton, _extends({
    thin: true,
    key: t.key,
    onClick: t.on
  }, t.attr, {
    "aria-label": t.name,
    gain: t.sub
  }), t.key === 'box' ? 'ボックス' : t.name))) : null, debug && React.createElement("div", {
    className: "v-card",
    style: {
      borderColor: '#a3e63566'
    }
  }, React.createElement("div", {
    className: "msx-dbg"
  }, "デバッグ(公開の印が偽のあいだだけ・通常のプレイには出ない)"), React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => {
      const it = {
        ...data.meta.items
      };
      MSX_ITEMS.forEach(t => {
        it[t.id] = Math.min(999, (it[t.id] || 0) + 3);
      });
      setMeta({
        ...data.meta,
        items: it
      });
    }
  }, "持ちこみの物を3つずつ足す"), s && React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: onWipe
  }, "途中の育成を消す"), React.createElement(MsxDbgFitToggle, null), React.createElement(MsxDbgUk3Toggle, null), React.createElement(MsxDbgMua05Toggle, null), React.createElement(MsxDbgKikiToggle, null), React.createElement(MsxDbgHp3Toggle, null), typeof MsxDbgAidLookToggle === 'function' ? React.createElement(MsxDbgAidLookToggle, null) : null)));
}
function MsxDbgMua05Toggle() {
  const [on, setOn] = useState(msxDbgMua05Read);
  return React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    "data-msx-dbg-mua05": on ? 'on' : 'off',
    onClick: () => {
      msxDbgMua05Write(!on);
      setOn(!on);
    }
  }, on ? '✅' : '⬜', " みゅあの褒め: 甘え度と恐れ度が0.5ずつ(β3の試し・次の育成から・ランキングへ送らない)");
}
function MsxDbgHp3Toggle() {
  const [on, setOn] = useState(msxDbgHp3Read);
  return React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    "data-msx-dbg-hp3": on ? 'on' : 'off',
    onClick: () => {
      msxDbgHp3Write(!on);
      setOn(!on);
    }
  }, on ? '✅' : '⬜', " 体力のアシスト: β3の形(トレ後回復・消費ダウンの効き目 ×0.28・次の育成から・ランキングへ送らない)");
}
function MsxDbgUk3Toggle() {
  const [on, setOn] = useState(msxDbgUk3Read);
  return React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    "data-msx-dbg-uk3": on ? 'on' : 'off',
    onClick: () => {
      msxDbgUk3Write(!on);
      setOn(!on);
    }
  }, on ? '✅' : '⬜', " 受け継ぐもの: β3の形(親密度100・助手80・友情タッグで50%・技そのもの・次の育成から・ランキングへ送らない)");
}
function MsxDbgKikiToggle() {
  const [on, setOn] = useState(msxDbgKikiRead);
  return React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    "data-msx-dbg-kiki": on ? 'on' : 'off',
    onClick: () => {
      msxDbgKikiWrite(!on);
      setOn(!on);
    }
  }, on ? '✅' : '⬜', " 助手で「あつ」「きき」も選べる・助手の絵を着替えに合わせる・あつ流アレンジ(β3の試し・次の育成から・ランキングへ送らない)");
}
function MsxDbgFitToggle() {
  const [on, setOn] = useState(msxDbgFitRead);
  return React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    "data-msx-dbg-fit": on ? 'on' : 'off',
    onClick: () => {
      msxDbgFitWrite(!on);
      setOn(!on);
    }
  }, on ? '✅' : '⬜', " アシモンの効き方: 相性(厳しめ)×0.75(β3の試し・次の育成から・ランキングへ送らない)");
}
function MsxPlay({
  run,
  setRun,
  onPause,
  onQuit,
  callNameOf,
  bondLvOf,
  debug,
  onSub
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const lookAid = typeof msxAidLookAid === 'function' ? msxAidLookAid(run, debug) : null;
  const v = useMemo(() => SUC.peek(s), [s]);
  const ev = useMemo(() => SUC.evaluate(s), [s]);
  const [panel, setSub] = useState('main');
  const sub = panel === 'cupStats' ? 'stats' : panel;
  const [partyOpen, setPartyOpen] = useState(false);
  const [tevAt, setTevAt] = useState({
    k: '',
    i: 0
  });
  const [askLeave, setAskLeave] = useState(false);
  const [sel, setSel] = useState(null);
  const [arrPick, setArrPick] = useState(null);
  const [arrOpen, setArrOpen] = useState(false);
  const [arrCut, setArrCut] = useState(null);
  const swipeRef = useRef(null);
  const [swipe, setSwipe] = useState({
    n: 0,
    dir: 0
  });
  const scrubRef = useRef(null);
  const [trail, setTrail] = useState(null);
  useEffect(() => () => {
    if (onSub) onSub('main');
  }, []);
  const [kiAt, setKiAt] = useState(null);
  const [actAt, setActAt] = useState(null);
  const [actFrom, setActFrom] = useState(null);
  const [axSel, setAxSel] = useState(false);
  const [axCut, setAxCut] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [detail, setDetail] = useState(false);
  const [detailTech, setDetailTech] = useState(null);
  const [careSel, setCareSel] = useState('rest');
  const [preAt, setPreAt] = useState(null);
  const [preDesk, setPreDesk] = useState(false);
  const preB = run.phase === 'battle' && s.battle && s.battle.kind !== 'cup' ? s.battle : null;
  const preKey = preB ? `${s.turn}|${preB.kind}|${preB.round || 0}` : null;
  const preOn = !!(preB && typeof MsxR3PreDesk === 'function' && !preB.retry && !preB.again && !(run.out && run.out.r3) && !run.showPend && !run.r3skip && preAt !== preKey);
  const [, setScriptTick] = useState(0);
  useEffect(() => {
    let alive = true;
    msxScriptLoad(s.aid).then(() => {
      if (alive) setScriptTick(n => n + 1);
    });
    return () => {
      alive = false;
    };
  }, [s.aid]);
  const actOn = run.phase === 'result' && actAt === s.turn && typeof MsxTrainAct === 'function';
  const kiOn = run.phase === 'turn' && typeof MsxKiShow === 'function' && v.period && v.period.at === 1 && v.period.index > 0 && kiAt !== s.turn;
  const childSound = typeof MsxR3 === 'function' && (run.phase === 'battle' && !preOn || run.phase === 'over' || !!s.over || sub === 'cup' || sub === 'shugyo');
  const soundId = run.phase === 'story' || childSound ? null : actOn ? 'training' : kiOn ? 'kiShow' : run.phase === 'awake' && run.out && run.out.fire && typeof MsxAwakeShow === 'function' ? 'awakeShow' : run.phase === 'awake' && run.out && run.out.fire ? run.out.fire.kind === 2 ? 'trainGreat' : 'trainLvUp' : run.phase === 'result' && run.out && MSX_REST_SOUND[run.out.kind] ? MSX_REST_SOUND[run.out.kind] : run.phase === 'result' && run.out && run.out.result ? typeof msxTfxResSound === 'function' && msxTfxResSound(run.out) || MSX_RES_SOUND[run.out.result] : run.phase === 'issa' ? 'issa' : s.over === 'gameover' ? 'gameOver' : 'main';
  msxUseScene(soundId, {
    season: msxCalendar(s.turn).season
  });
  useEffect(() => {
    if (onSub) onSub(actOn || kiOn ? 'fx' : sub);
  }, [sub, actOn, kiOn]);
  const lvUpSe = run.phase === 'result' && !actOn && run.out && run.out.result && run.out.lvUp;
  useEffect(() => {
    if (!lvUpSe || typeof SuccessSound === 'undefined') return undefined;
    const id = setTimeout(() => {
      try {
        SuccessSound.se('trainLvUp');
      } catch (e) {}
    }, 650);
    return () => clearTimeout(id);
  }, [lvUpSe, s.turn]);
  const tagAt = SUC.BOND && SUC.BOND.tag || 80;
  const bondLv = bondLvOf ? Number(bondLvOf(s.aid)) || 1 : 1;
  if (typeof msxCurBondLv !== 'undefined') msxCurBondLv = bondLv;
  const ctx = {
    id: s.id,
    turn: s.turn,
    aid: s.aid,
    mon: run.nick,
    species: s.species,
    callName: callNameOf ? callNameOf(s.aid) : '',
    bond: bondLv
  };
  const line = (scene, fallback, extra = {}) => {
    const l = msxPickLine({
      ...ctx,
      ...extra
    }, scene, {
      bondLv
    });
    return l || {
      t: fallback,
      e: 'normal'
    };
  };
  const polNow = Math.max(-3, Math.min(3, Number(s.pol) || 0));
  const polRec = MSX_POL_SEEN[run.id] = MSX_POL_SEEN[run.id] || {
    pol: polNow,
    note: null
  };
  if (polRec.pol !== polNow) {
    polRec.note = {
      turn: s.turn,
      from: polRec.pol,
      to: polNow
    };
    polRec.pol = polNow;
  }
  const polSay = polRec.note && polRec.note.turn === s.turn ? polRec.note : null;
  const pushLog = (r, text) => ({
    ...r,
    log: [...(r.log || []), {
      turn: s.turn,
      t: text
    }].slice(-20)
  });
  const endTurnFlow = r0 => {
    if (typeof SUC.awakeOpen === 'function') {
      const a = SUC.awakeOpen(r0.s, 'end');
      if (a.out.fire) {
        setRun({
          ...r0,
          s: a.state,
          phase: 'awake',
          out: {
            fire: a.out.fire,
            then: 'end'
          }
        });
        return;
      }
    }
    const r = SUC.endTurn(r0.s);
    if (!r.out.ok) {
      setRun({
        ...r0,
        phase: 'main',
        out: null
      });
      return;
    }
    const st = r.state;
    if (st.battle) setRun({
      ...r0,
      s: st,
      phase: 'battle',
      out: null
    });else if (st.over) setRun({
      ...r0,
      s: st,
      phase: 'over',
      out: null
    });else setRun({
      ...r0,
      s: st,
      phase: 'turn',
      out: {
        from: r0.s.turn
      }
    });
  };
  const afterIssa = r0 => {
    const p = SUC.peek(r0.s);
    if (p.issa) setRun({
      ...r0,
      phase: 'issa',
      out: null
    });else endTurnFlow(r0);
  };
  const toReact = r => {
    if (typeof SUC.reactOf === 'function' && !SUC.reactOf(r.s)) {
      const x = SUC.react(r.s, null);
      afterAct({
        ...r,
        s: x.out && x.out.ok ? x.state : r.s,
        phase: 'main'
      });
      return;
    }
    setRun({
      ...r,
      phase: 'react'
    });
  };
  const afterAct = r0 => {
    if (r0.s && r0.s.dsEv && typeof MsxDscEvent === 'function' && typeof SUC.dscChoose === 'function') {
      setRun({
        ...r0,
        phase: 'dsev'
      });
      return;
    }
    if (SUC.events && r0.s.last && (r0.s.last.kind === 'train' || r0.s.last.kind === 'play')) {
      const o = SUC.events.open(r0.s, 'after');
      const pp = r0.out && r0.out.playPre ? r0.out.playPre : null;
      if (o.out && o.out.ev) {
        setRun({
          ...r0,
          s: o.state,
          phase: 'event',
          out: {
            ev: o.out.ev,
            slot: 'after',
            ...(pp ? {
              playPre: pp
            } : {})
          }
        });
        return;
      }
      r0 = {
        ...r0,
        s: o.state
      };
    }
    afterIssa(r0);
  };
  const toMain = (r0, skipStory = false) => {
    if (typeof SUC.awakeOpen === 'function' && !r0.s.over) {
      const a = SUC.awakeOpen(r0.s, 'start');
      if (a.out.fire) {
        setRun({
          ...r0,
          s: a.state,
          phase: 'awake',
          out: {
            fire: a.out.fire,
            then: 'main'
          }
        });
        return;
      }
      r0 = {
        ...r0,
        s: a.state
      };
    }
    const p = SUC.peek(r0.s);
    if (!skipStory && p.story != null && typeof SUC.storyStep === 'function') {
      setRun({
        ...r0,
        phase: 'story',
        out: {
          ep: p.story
        }
      });
      return;
    }
    if (SUC.events && !r0.s.over) {
      const o = SUC.events.open(r0.s, 'start');
      if (o.out && o.out.ev) {
        setRun({
          ...r0,
          s: o.state,
          phase: 'event',
          out: {
            ev: o.out.ev,
            slot: 'start'
          }
        });
        return;
      }
      r0 = {
        ...r0,
        s: o.state
      };
    }
    setRun({
      ...r0,
      phase: 'main',
      out: null
    });
  };
  const doAct = a => {
    const r = SUC.act(s, a);
    if (!r.out.ok) return;
    setSub('main');
    setSel(null);
    setAxSel(false);
    let next = {
      ...run,
      s: r.state,
      out: {
        ...r.out,
        kind: a.kind,
        hpFrom: Number.isFinite(s.hp) ? s.hp : null,
        stFrom: Number.isFinite(s.stress) ? s.stress : null
      }
    };
    if (a.kind === 'retry') {
      endTurnFlow(next);
      return;
    }
    const text = r.out.result ? `${MSX_STAT_NAME[a.stat] || ''}のトレーニング: ${MSX_RES[r.out.result].word}` : a.kind === 'rest' ? '休んだ' : a.kind === 'play' ? '遊んだ' : a.kind === 'clinic' ? '通院した' : '休み';
    next = pushLog(next, text);
    if (a.kind === 'play' && msxPlayMergeOn() && SUC.events && typeof SUC.events.due === 'function' && SUC.events.due(r.state, 'after')) {
      afterAct({
        ...next,
        out: {
          ...next.out,
          playPre: {
            hp0: s.hp,
            st0: s.stress,
            ama0: Math.round(Number(s.ama) || 0),
            loy0: msxLoyalOf(s)
          }
        }
      });
      return;
    }
    if (r.out.result && typeof MsxTrainAct === 'function') {
      setActAt(r.state.turn);
      setActFrom(s);
    }
    if ((r.out.ax || r.out.arrange) && typeof MsxAxCutin === 'function') {
      setAxCut(r.state.turn);
      if (!(r.out.result && typeof MsxTrainAct === 'function')) setActFrom(s);
    }
    setRun({
      ...next,
      phase: 'result'
    });
  };
  const phase = run.phase;
  let field = false;
  let body = null;
  let foot = null;
  let subPanel = false;
  useEffect(() => {
    if (run.phase === 'begin') {
      const r0 = {
        ...run,
        out: null,
        ki: run.ki || {
          p: 0,
          fame: Number.isFinite(run.s.fameTotal) ? run.s.fameTotal : 0,
          power: SUC.evaluate(run.s).power
        }
      };
      if (typeof MsxRunIntro === 'function') setRun({
        ...r0,
        phase: 'intro'
      });else toMain(r0);
    }
  }, [run.phase]);
  if (phase === 'begin') return React.createElement(React.Fragment, null, React.createElement(MsxHd, {
    back: "中断",
    onBack: onPause
  }), React.createElement("div", {
    className: "v-body"
  }));
  if (phase === 'birth' && typeof MsxBirth === 'function') return React.createElement(MsxBirth, {
    run: run,
    v: v,
    ev: ev,
    onDone: () => setRun({
      ...run,
      phase: 'begin'
    })
  });
  if (phase === 'intro' && typeof MsxRunIntro === 'function') return React.createElement(React.Fragment, null, React.createElement(MsxHd, {
    back: "中断",
    onBack: onPause,
    sub: `${msxAidName(s.aid)}編`
  }), React.createElement("span", {
    hidden: true,
    "data-msx-turn": s.turn
  }), React.createElement(MsxRunIntro, {
    key: `intro-${s.id}`,
    run: run,
    ctx: ctx,
    onDone: () => toMain({
      ...run,
      out: null
    })
  }));
  const r3 = typeof MsxR3 === 'function' ? phase === 'battle' && !preOn ? 'battle' : phase === 'battle' ? null : phase === 'over' || s.over ? 'over' : sub === 'cup' ? 'cup' : sub === 'shugyo' ? 'shugyo' : null : null;
  if (preOn && preDesk) return React.createElement(MsxR3PreDesk, {
    run: run,
    v: v,
    ev: ev,
    onBack: () => setPreDesk(false),
    onGo: () => {
      setPreDesk(false);
      setPreAt(preKey);
    }
  });
  if (r3) return React.createElement(MsxR3, {
    kind: r3,
    run: run,
    setRun: setRun,
    v: v,
    ev: ev,
    ctx: ctx,
    bondLv: bondLv,
    debug: debug,
    onBack: () => setSub('main'),
    onPause: onPause,
    onQuit: onQuit,
    onActed: next => {
      setSub('main');
      afterAct(next);
    }
  });
  const bandProps = {};
  if (phase === 'result' && run.out) {
    const o = run.out;
    const isTrain = !!o.result;
    const R = isTrain ? MSX_RES[o.result] : null;
    const axCutOn = isTrain && !!(o.ax || o.arrange) && axCut === s.turn && typeof MsxAxCutin === 'function';
    const acting = isTrain && actAt === s.turn && typeof MsxTrainAct === 'function' || axCutOn;
    const hpLost = isTrain && Number.isFinite(o.hpFrom) && Number.isFinite(s.hp) ? Math.max(0, Math.round(o.hpFrom - s.hp)) : 0;
    const tlv = isTrain && Number.isFinite(o.trainLv) ? o.trainLv - (o.lvUp ? 1 : 0) : 1;
    const gains = o.gain || {};
    const members = o.card && Array.isArray(o.card.members) ? o.card.members.map(i => s.team[i]).filter(Boolean) : [];
    const restName = o.rest && SUC.REST ? (SUC.REST.find(x => x.key === o.rest) || {}).name : null;
    const axCare = !isTrain && typeof msxAxCareSay === 'function' ? msxAxCareSay(ctx, s, o) : null;
    const axAfter = isTrain && typeof msxAxAfterSay === 'function' ? msxAxAfterSay(ctx, s, o) : null;
    const say = axCare && axCare.say && axCare.say.t ? axCare.say : axAfter ? axAfter : isTrain ? line(o.result === 'sab' ? 'turn.result.slack' : `turn.result.${o.result}`, '') : o.kind === 'rest' ? line(`turn.rest.${o.rest === 'poor' ? 'little' : o.rest === 'great' ? 'deep' : 'normal'}`, '') : o.kind === 'play' ? line('turn.play', '') : o.kind === 'clinic' ? line((o.cured || []).length ? 'turn.clinic.cured' : 'turn.clinic.again', '') : {
      t: ''
    };
    const evMember = o.event && Number.isInteger(o.event.who) ? s.team[o.event.who] : null;
    const evLine = o.event ? o.event.story ? typeof msxCheerType === 'function' && msxPickLine({
      ...ctx,
      cheer: msxMemberName(evMember)
    }, `cheer.${msxCheerType(evMember)}.ep${o.event.story}`, {
      who: 'narr'
    }) || msxPickLine({
      ...ctx,
      cheer: msxMemberName(evMember)
    }, `cheer.base.ep${o.event.story}`, {
      who: 'narr'
    }) : msxPickLine({
      ...ctx,
      cheer: msxMemberName(evMember)
    }, `cheer.lot.${MSX_LOT[o.event.lottery] || 'friend'}`, {
      who: '*'
    }) : null;
    const bandS = acting && actFrom ? actFrom : null;
    const hpUp = !isTrain && Number.isFinite(o.hpFrom) && Number.isFinite(s.hp) ? Math.round(s.hp - o.hpFrom) : 0;
    const stDown = !isTrain && Number.isFinite(o.stFrom) ? Math.round(o.stFrom - s.stress) : 0;
    body = React.createElement(React.Fragment, null, bandS ? React.createElement(MsxBand, _extends({
      s: bandS,
      v: SUC.peek(bandS),
      ev: SUC.evaluate(bandS)
    }, isTrain ? {} : {
      hpFrom: o.hpFrom,
      stFrom: o.stFrom,
      gainTag: typeof MsxGaugeFx !== 'function'
    })) : React.createElement(MsxBand, _extends({
      s: s,
      v: v,
      ev: ev
    }, isTrain ? {} : {
      hpFrom: o.hpFrom,
      stFrom: o.stFrom,
      gainTag: typeof MsxGaugeFx !== 'function'
    })), React.createElement("div", {
      className: "v-scene",
      style: {
        flex: '1 1 0'
      }
    }, React.createElement("img", {
      className: "bg",
      src: `images/story-bg/${isTrain ? R.bg : 'monhero_plaza'}.jpg`,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), axCutOn ? React.createElement(MsxAxCutin, {
      key: `ax-${s.turn}`,
      run: run,
      o: o,
      ctx: ctx,
      onDone: () => {
        setAxCut(null);
        if (actAt !== s.turn) setActFrom(null);
      }
    }) : null, acting && !axCutOn && actAt === s.turn ? React.createElement(MsxTrainAct, {
      key: `act-${s.turn}`,
      run: run,
      o: o,
      onDone: () => {
        setActAt(null);
        setActFrom(null);
      }
    }) : null, !acting && isTrain && o.ax && typeof MsxAxResTag === 'function' ? React.createElement(MsxAxResTag, {
      o: o
    }) : null, acting ? null : isTrain && o.result === 'great' ? React.createElement("div", {
      className: "v-burst"
    }) : isTrain && o.result === 'ok' ? React.createElement("div", {
      className: "v-burst b2"
    }) : null, !acting && isTrain && typeof MsxTrainResFx === 'function' ? React.createElement(MsxTrainResFx, {
      run: run,
      o: o,
      layer: "back"
    }) : null, React.createElement("div", {
      className: "gr",
      style: {
        left: '62%',
        bottom: 'calc(14% - 5px)'
      }
    }), acting ? null : React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      live: typeof MsxLiveMon === 'function',
      react: isTrain ? {
        kind: o.result,
        id: s.turn
      } : null,
      style: {
        left: '62%',
        bottom: '14%',
        height: '46%',
        transform: o.result === 'sab' ? 'translateX(-50%) rotate(84deg)' : o.result === 'fail' ? 'translateX(-50%) rotate(-12deg)' : 'translateX(-50%) rotate(6deg)',
        filter: o.result === 'fail' ? 'grayscale(.5) drop-shadow(0 8px 5px #0009)' : undefined
      }
    }), acting ? null : React.createElement("div", {
      className: `v-stamp msx-pop ${isTrain ? R.cls : 'ok'}${isTrain && typeof msxTfxKind === 'function' && (msxTfxKind(o) === 'great' || msxTfxKind(o) === 'both') ? ` tfx-gold${msxTfxKind(o) === 'both' ? ' tfx-both' : ''}${typeof msxTfxOpt === 'function' && msxTfxOpt().calm ? ' calm' : ''}` : ''}`,
      style: (() => {
        const w = isTrain ? R.word : o.kind === 'rest' ? restName || '休んだ' : '';
        return w && w.length > 6 ? {
          fontSize: Math.max(24, Math.floor(330 / (w.length * 1.08)))
        } : undefined;
      })()
    }, isTrain ? R.word : o.kind === 'rest' ? restName || '休んだ' : o.kind === 'play' ? '遊んだ!' : o.kind === 'clinic' ? '通院' : '休み', isTrain && o.card && o.card.tags && o.card.tags.length && typeof MsxTrainResFx !== 'function' ? React.createElement("small", null, "🤝 友情タッグ ×", o.card.tags.length, o.result === 'great' ? '・伸び ×1.5' : '') : null), !acting && isTrain && typeof MsxTrainResFx === 'function' ? React.createElement(MsxTrainResFx, {
      run: run,
      o: o,
      layer: "top"
    }) : null, !acting && typeof MsxBondChips === 'function' ? React.createElement(MsxBondChips, {
      s: s,
      card: o.card,
      add: SUC.BOND && SUC.BOND.train || 8
    }) : !acting && members.length ? React.createElement("div", {
      className: "v-chips",
      style: {
        top: 'auto',
        bottom: 8
      }
    }, members.map((m, i) => React.createElement("span", {
      key: i,
      className: "v-chip"
    }, msxMemberName(m), " 親密度 +", SUC.BOND && SUC.BOND.train || 8))) : null), isTrain ? React.createElement(MsxStRow, {
      who: s,
      stats: !acting && typeof MsxTrainEvent === 'function' && o.event && o.event.d && o.event.d.stat && Number.isFinite(o.event.d.up) && o.event.d.up > 0 ? {
        ...s.stats,
        [o.event.d.stat]: s.stats[o.event.d.stat] - o.event.d.up
      } : s.stats,
      ups: acting ? null : gains,
      main: o.card && o.card.stat
    }) : null, acting ? React.createElement("div", {
      className: "v-log",
      style: {
        visibility: 'hidden'
      },
      "aria-hidden": "true",
      "data-msx-acting-log": true
    }, React.createElement("span", {
      className: "hd2"
    }, msxTrainIcon(o.card.stat, tlv), " ", msxTrainName(o.card.stat, tlv), "をしている…")) : React.createElement("div", {
      className: "v-log"
    }, isTrain && o.dsc && typeof MsxDscUp === 'function' ? React.createElement(MsxDscUp, {
      s: s,
      o: o
    }) : null, isTrain && o.lvUp ? React.createElement("div", {
      className: "v-lvup"
    }, "⬆ トレーニングLvアップ! ", MSX_STAT_ICON[o.card.stat], " ", MSX_STAT_NAME[o.card.stat], " ", React.createElement("b", null, "Lv.", o.trainLv - 1, " → Lv.", o.trainLv), React.createElement("small", null, "次から、", MSX_STAT_NAME[o.card.stat], "のトレーニングの基本の伸びが上がる")) : null, isTrain ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "hd2"
    }, msxTrainIcon(o.card.stat, tlv), " ", msxTrainName(o.card.stat, tlv), "(", MSX_STAT_NAME[o.card.stat], "のトレーニング)", o.arrange ? React.createElement("span", {
      className: "msx-arr-mark",
      "data-msx-arr-mark": true
    }, "🔀アレンジ") : null), React.createElement("br", null), Object.keys(gains).length ? React.createElement(React.Fragment, null, Object.entries(gains).map(([k, g], i) => React.createElement("span", {
      key: k
    }, i ? '・' : '', MSX_STAT_NAME[k], " ", React.createElement("b", {
      className: `gu${o.ax && (o.ax.kind === 'yell' || k === o.card.stat) ? ' ax' : ''}`
    }, g > 0 ? `+${g}` : g))), o.ax ? React.createElement("span", {
      className: "msx-axmul",
      "data-msx-ax-mul": true
    }, "×", o.ax.mul) : null) : '能力は上がらなかった', hpLost ? React.createElement(React.Fragment, null, React.createElement("br", null), React.createElement("span", {
      "data-msx-hp-lost": true
    }, "体力が ", React.createElement("b", {
      style: {
        color: '#dc2626'
      }
    }, hpLost), " 下がった")) : null) : o.kind === 'rest' || o.kind === 'play' ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "hd2"
    }, o.kind === 'rest' ? '🛌 休む' : '🎈 遊ぶ'), React.createElement("br", null), typeof MsxGaugeFx === 'function' ? hpUp > 0 || stDown > 0 ? '体力とストレスが動いた' : '体力が回復した' : React.createElement(React.Fragment, null, hpUp > 0 ? React.createElement(React.Fragment, null, "体力 ", React.createElement("b", {
      className: "gu",
      "data-msx-rest-hp": true
    }, "+", hpUp)) : '体力が回復した', stDown > 0 ? React.createElement(React.Fragment, null, "・ストレス ", React.createElement("b", {
      className: "gu"
    }, "−", stDown)) : null), (o.cured || []).includes('utsu') ? '。「どんより」が治った' : '') : o.kind === 'clinic' ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "hd2"
    }, "🏥 通院"), React.createElement("br", null), msxClinicText(o.cured, s.yosu), typeof MsxGaugeFx === 'function' ? null : React.createElement(React.Fragment, null, React.createElement("br", null), hpUp > 0 ? React.createElement(React.Fragment, null, "体力 ", React.createElement("b", {
      className: "gu"
    }, "+", hpUp)) : '体力も少し回復した', stDown > 0 ? React.createElement(React.Fragment, null, "・ストレス ", React.createElement("b", {
      className: "gu"
    }, "−", stDown)) : null)) : React.createElement(React.Fragment, null, React.createElement("span", {
      className: "hd2"
    }, "🛌 休み"), React.createElement("br", null), MSX_COND[o.cond] || '体調', "のため、このターンは休んだ"), axCare && axCare.note ? React.createElement(React.Fragment, null, React.createElement("br", null), React.createElement("span", {
      "data-msx-ax-earn": true
    }, axCare.note)) : null, o.event && typeof MsxTrainEvent !== 'function' ? React.createElement(React.Fragment, null, React.createElement("br", null), React.createElement("b", {
      className: "ga"
    }, msxMemberName(evMember)), o.event.story ? `との出来事 第${o.event.story}話` : 'との小さな出来事', evLine ? `: ${evLine.t}` : '') : null, o.cond && isTrain ? React.createElement(React.Fragment, null, React.createElement("br", null), React.createElement("b", {
      style: {
        color: '#fca5a5'
      }
    }, MSX_COND[o.cond]), "をしてしまった…しばらく休み") : null), !acting && !isTrain && (o.kind === 'rest' || o.kind === 'play' || o.kind === 'clinic') && typeof MsxGaugeFx === 'function' && (hpUp > 0 || stDown > 0) ? React.createElement(MsxGaugeFx, {
      key: `gfx-act-${s.turn}-${o.kind}`,
      items: msxGfxItemsOf({
        hp0: s.hp - hpUp,
        st0: s.stress + stDown
      }, s)
    }) : null, !acting && say && say.t ? React.createElement(MsxSay, {
      aid: s.aid,
      ex: say.e || 'normal',
      text: say.t
    }) : null);
    const tev = isTrain && o.event && typeof MsxTrainEvent === 'function';
    foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      onClick: () => isTrain ? afterAct({
        ...run,
        phase: 'main'
      }) : afterAct(run)
    }, "スキップ ⏭"), React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => tev ? setRun({
        ...run,
        phase: 'tevent'
      }) : isTrain ? toReact(run) : afterAct(run)
    }, "次へ ▶"));
  } else if (phase === 'tevent' && run.out && run.out.event && typeof MsxTrainEvent === 'function') {
    const tk = `${s.turn}-${run.out.event.who}`;
    const tAt = tevAt.k === tk ? tevAt.i : 0;
    const tGo = n => setTevAt({
      k: tk,
      i: n
    });
    const tSteps = typeof msxTevSteps === 'function' ? msxTevSteps(run, run.out, ctx) : [];
    const tLast = tAt < 0 || tAt >= tSteps.length - 1;
    body = React.createElement(React.Fragment, null, typeof MsxTevMini === 'function' ? React.createElement(MsxTevMini, {
      s: s,
      v: v
    }) : React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement(MsxTrainEvent, {
      key: `${s.turn}-tev`,
      run: run,
      o: run.out,
      ctx: ctx,
      at: tAt,
      go: tGo,
      onNext: () => toReact(run)
    }));
    foot = tAt < 0 ? React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      onClick: () => tGo(0),
      "data-msx-tev-replay": true
    }, "もう1度見る"), React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => afterAct({
        ...run,
        phase: 'main'
      }),
      "data-msx-tev-next": true
    }, "次へ ▶")) : React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      onClick: () => tGo(-1),
      "data-msx-tev-skip": true
    }, "スキップ ⏭"), React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => tLast ? toReact(run) : tGo(tAt + 1),
      "data-msx-tev-next": true
    }, "次へ ▶"));
  } else if (phase === 'awake' && run.out && run.out.fire && typeof MsxAwakeShow === 'function') {
    const f = run.out.fire;
    const then = run.out.then;
    const done = () => {
      if (typeof msxSeenMark === 'function') msxSeenMark(f.kind === 2 ? 'aw.super' : 'aw.awake');
      const next = pushLog({
        ...run,
        out: null
      }, f.kind === 2 ? '超覚醒した!' : '覚醒した!');
      const rest = Array.isArray(run.out.rest) ? run.out.rest : [];
      if (rest.length) setRun({
        ...next,
        phase: 'awake',
        out: {
          fire: rest[0],
          rest: rest.slice(1),
          then
        }
      });else if (then === 'item') setRun({
        ...next,
        phase: 'main'
      });else if (then === 'end') endTurnFlow({
        ...next,
        phase: 'main'
      });else toMain(next);
    };
    const later = Array.isArray(run.out.rest) ? run.out.rest : [];
    const showRun = later.length ? {
      ...run,
      s: {
        ...s,
        stats: Object.fromEntries(Object.entries(s.stats).map(([k, x]) => [k, x - later.reduce((a, r) => a + (r.ups && r.ups[k] || 0), 0)]))
      }
    } : run;
    body = React.createElement(MsxAwakeShow, {
      key: `${s.turn}-${f.kind}`,
      run: showRun,
      fire: f,
      v: v,
      ev: ev,
      line: line
    });
    foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      onClick: done,
      "data-msx-awake-next": true
    }, "次へ ▶"));
  } else if (phase === 'dsev' && typeof MsxDscEvent === 'function') {
    body = React.createElement(MsxDscEvent, {
      key: `dsev-${s.turn}`,
      run: run,
      setRun: setRun,
      v: v,
      ev: ev,
      ctx: ctx,
      onDone: r => afterAct({
        ...r,
        phase: 'main'
      })
    });
  } else if (phase === 'event' && run.out && run.out.ev || phase === 'story' && run.out && run.out.ep != null) {
    body = React.createElement(MsxEvent, {
      run: run,
      onPause: onPause,
      setRun: setRun,
      v: v,
      ev: ev,
      ctx: ctx,
      bondLv: bondLv,
      onDone: r => {
        const slot = run.phase === 'event' ? run.out.slot : 'story';
        const next = {
          ...r,
          out: null
        };
        if (slot === 'after') afterIssa(next);else if (slot === 'story') toMain(next, true);else setRun({
          ...next,
          phase: 'main'
        });
      }
    });
  } else if (phase === 'react') {
    const sc = typeof SUC.reactOf === 'function' ? SUC.reactOf(s) : s.last && s.last.kind === 'shugyo' ? 'shugyo' : s.last && s.last.res;
    const RC = MSX_REACT[sc] || null;
    const done = run.out && run.out.reacted;
    const loy = SUC.loyalOf(s);
    const pol = Math.max(-3, Math.min(3, s.pol || 0));
    const choose = how => {
      const r = SUC.react(s, how);
      if (!how || !r.out || !r.out.ok) {
        afterAct({
          ...run,
          s: r.out && r.out.ok ? r.state : s,
          phase: 'main'
        });
        return;
      }
      setRun({
        ...run,
        s: r.state,
        out: {
          ...(run.out || {}),
          reacted: {
            how,
            d: r.out.d,
            polFrom: r.out.polFrom,
            scene: r.out.scene,
            from: {
              ama: s.ama,
              fear: s.fear,
              loy: loy
            }
          }
        }
      });
    };
    const resIcon = sc === 'shugyo' ? '⛰️' : (MSX_RES[sc] || MSX_RES.ok).icon;
    const resWord = sc === 'shugyo' ? '修行' : (MSX_RES[sc] || MSX_RES.ok).word;
    const chips = done ? msxReactChips(done.d, done.polFrom, s.pol) : [];
    body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement("div", {
      className: "v-scene dk",
      style: {
        flex: '1 1 0'
      }
    }, React.createElement("img", {
      className: "bg",
      src: `images/story-bg/${sc === 'shugyo' ? 'forest_evening' : (MSX_RES[sc] || MSX_RES.ok).bg}.jpg`,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "v-strip"
    }), React.createElement("img", {
      className: `v-body2${done ? done.how === 'praise' ? ' rx-hop' : ' rx-sag' : ''}`,
      src: msxBody(s.aid, done ? done.how === 'praise' ? 'happy' : 'normal' : sc === 'great' || sc === 'shugyo' ? 'happy' : 'troubled'),
      alt: ""
    }), done && MSX_REACT_BUB[done.how] ? React.createElement("div", {
      className: "rx-bub",
      "data-msx-react-bub": true
    }, MSX_REACT_BUB[done.how][s.turn % 3]) : null, React.createElement("div", {
      className: "v-chips"
    }, React.createElement("span", {
      className: "v-chip ylw"
    }, resIcon, " ", resWord, "のあと")), React.createElement("div", {
      className: "v-q",
      "data-msx-react": sc || 'none'
    }, done ? React.createElement("div", {
      className: "ask",
      "data-msx-react-done": done.how
    }, (RC && RC[done.how] ? RC[done.how].after : '').replace('{mon}', run.nick)) : React.createElement("div", {
      className: "ask"
    }, RC ? RC.ask.replace('{mon}', run.nick) : `${run.nick}のようすを見守った。`), !done && RC ? React.createElement("div", {
      className: "bt"
    }, RC.order.map(how => React.createElement("button", {
      key: how,
      type: "button",
      className: `v-ch${how === 'scold' ? ' b' : ''}`,
      onClick: () => choose(how),
      "data-msx-react-how": how
    }, React.createElement("span", {
      style: JA_LABEL_STYLE
    }, jaWrap(RC[how].t)), React.createElement("small", {
      style: JA_LABEL_STYLE,
      "data-msx-react-pv": how
    }, jaWrap(msxReactPreview(s, how) || (how === 'praise' ? '方針が甘い側へ' : '方針が厳しい側へ'))))), React.createElement("button", {
      type: "button",
      className: "v-ch n",
      onClick: () => choose(null)
    }, "なにもしない(方針はそのまま)")) : null)), done && !chips.length ? React.createElement("div", {
      className: "v-log",
      "data-msx-react-res": 0
    }, React.createElement("span", {
      className: "hd2"
    }, "📋 結果"), React.createElement("br", null), "変わったことはなかった") : React.createElement("span", {
      hidden: true,
      "data-msx-react-res": done ? chips.length : undefined
    }), React.createElement("div", {
      className: "v-pol"
    }, React.createElement("div", {
      className: "l7"
    }, MSX_POLICY_SCALE.map((n, i) => React.createElement("span", {
      key: n,
      className: i === pol + 3 ? 'on' : ''
    }, i === pol + 3 || i === 0 || i === 3 || i === 6 ? n : ''))), React.createElement("div", {
      className: "m"
    }, MSX_POLICY_SCALE.map((n, i) => React.createElement("i", {
      key: n,
      className: i === pol + 3 ? 'on' : ''
    }))), React.createElement("div", {
      className: "two"
    }, done && done.from ? React.createElement(MsxReactGauges, {
      from: done.from,
      to: {
        ama: s.ama,
        fear: s.fear,
        loy
      }
    }) : React.createElement(MsxReactGauges, {
      from: {
        ama: s.ama,
        fear: s.fear,
        loy
      },
      to: {
        ama: s.ama,
        fear: s.fear,
        loy
      }
    })), React.createElement("div", {
      style: {
        fontSize: 10.5,
        color: '#cbd5e1',
        fontWeight: 700,
        marginTop: 4,
        ...JA_LABEL_STYLE
      }
    }, jaWrap(`忠誠度は 甘え度と恐れ度の合計。甘すぎるとサボりやすく、厳しすぎるとストレスがたまりやすい`))));
    foot = done || !RC || s.reacted ? React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => afterAct({
        ...run,
        out: run.out ? {
          ...run.out,
          reacted: undefined
        } : run.out,
        phase: 'main'
      }),
      "data-msx-react-next": true
    }, "次へ ▶")) : null;
  } else if (phase === 'issa') {
    body = React.createElement(MsxIssa, {
      run: run,
      setRun: setRun,
      v: v,
      ev: ev,
      ctx: ctx,
      bondLv: bondLv,
      onDone: r => endTurnFlow({
        ...r,
        phase: 'main',
        out: null
      })
    });
  } else if (phase === 'turn' && typeof MsxKiShow === 'function' && v.period.at === 1 && v.period.index > 0 && kiAt !== s.turn) {
    const doneKi = () => {
      setKiAt(s.turn);
      setRun({
        ...run,
        ki: {
          p: v.period.index,
          fame: Number.isFinite(s.fameTotal) ? s.fameTotal : 0,
          power: ev.power
        }
      });
    };
    body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement(MsxKiShow, {
      key: `ki-${s.turn}`,
      run: run,
      v: v,
      ev: ev,
      ki: run.ki,
      onDone: doneKi
    }));
    foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      onClick: doneKi,
      "data-msx-ki-skip": true
    }, "スキップ ⏭"));
  } else if (phase === 'turn') {
    const cal = msxCalendar(s.turn);
    const prev = msxCalendar(Math.max(1, s.turn - 1));
    const P = msxSuc.core.PERIODS;
    const seasonChanged = cal.season !== prev.season;
    body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement("div", {
      className: "v-scene msx-fade",
      style: {
        flex: '1 1 0'
      },
      "data-msx-turn-scene": true
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(s.turn).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "gr",
      style: {
        bottom: 'calc(8% - 5px)'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        bottom: '8%',
        height: '34%'
      },
      noPeak: true
    }), React.createElement("div", {
      className: "v-clock"
    }, React.createElement("div", {
      className: "v-cal msx-pop"
    }, React.createElement("div", {
      className: "mth"
    }, cal.month, React.createElement("small", null, "月")), React.createElement("div", {
      className: "old"
    }, prev.month, "月 おつかれさま")), v.period.key === 'final' ? React.createElement("div", {
      className: "v-chip hot",
      style: {
        position: 'static'
      }
    }, "🏆 ヒーローズファイナル") : v.period.left <= 1 ? React.createElement("div", {
      className: "v-chip hot",
      style: {
        position: 'static'
      }
    }, "🏆 このあと期末の大会") : null, (() => {
      const e = (Array.isArray(run.log) ? run.log : []).filter(x => x && Number(x.turn) === s.turn - 1 && /: (優勝|負け)$/.test(String(x.t || ''))).pop();
      if (!e) return null;
      const [nm, rs] = String(e.t).split(': ');
      return React.createElement("div", {
        className: `v-chip${rs === '優勝' ? ' hot' : ''}`,
        style: {
          position: 'static',
          fontSize: 16,
          padding: '6px 16px',
          ...(rs === '優勝' ? {
            background: 'linear-gradient(90deg,#b45309,#f59e0b)',
            color: '#fff',
            border: '2px solid #fde047',
            boxShadow: '0 0 14px #fde04788'
          } : {})
        },
        "data-msx-turn-cup": rs === '優勝' ? 'win' : 'lose'
      }, rs === '優勝' ? `🏆 ${nm} 優勝!` : `${nm} は 負け…`);
    })(), seasonChanged ? React.createElement("div", {
      className: "v-chip",
      style: {
        position: 'static'
      }
    }, MSX_SEASON[cal.season], "になった") : null, React.createElement("div", {
      className: "v-phs"
    }, P.map((p, i) => React.createElement("span", {
      key: p.key,
      style: {
        flex: p.len
      },
      className: i === v.period.index ? 'now' : ''
    }, React.createElement("i", {
      style: {
        width: `${i < v.period.index ? 100 : i === v.period.index ? (v.period.at - 1) / p.len * 100 : 0}%`
      }
    }), React.createElement("b", null, p.name.replace('期', '').replace('最後の', '最後'))))))));
    foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement(MsxAutoNext, {
      key: `an-${s.turn}`,
      ms: 1500,
      onGo: () => toMain({
        ...run,
        out: null
      })
    }), React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => toMain({
        ...run,
        out: null
      })
    }, "次へ ▶"));
  } else if (sub === 'train') {
    const pull = k => {
      const c = msxCardOf(v, k);
      return c ? c.tags.length * 10 + c.members.length + (c.aid ? 1 : 0) : 0;
    };
    const stat = sel || MSX_STATS.slice().sort((a, b) => pull(b) - pull(a))[0];
    const card = msxCardOf(v, stat);
    const arrUse = card && arrPick && arrPick.stat === stat && typeof msxArrOn === 'function' && msxArrOn(s) && SUC.arrLeft(s) > 0 ? arrPick : null;
    const arrArgs = arrUse ? {
      arr: arrUse.arr,
      ...(Number.isInteger(arrUse.call) ? {
        call: arrUse.call
      } : {})
    } : {};
    const pv = card && typeof SUC.preview === 'function' ? SUC.preview(s, {
      kind: card.kind,
      stat,
      ...arrArgs,
      ...(axSel ? {
        ax: true
      } : {})
    }) : null;
    const axGo = !!(axSel && pv && pv.ax && pv.ax.on);
    const lvOf = c => !c ? null : Number.isFinite(c.lv) ? c.lv : typeof SUC.trainLvOf === 'function' && s.trainXp ? SUC.trainLvOf(s.trainXp[`${c.kind}:${c.stat}`]) : null;
    const tags = card ? card.tags : [];
    const members = card ? card.members : [];
    const trainLv = lvOf(card);
    if (pv) {
      bandProps.use = Math.round(pv.hp || 0);
      bandProps.stAdd = Math.round(pv.stress || 0);
    }
    const swipeOn = {
      style: {
        touchAction: 'pan-y'
      },
      onPointerDown: e => {
        swipeRef.current = {
          x: e.clientX,
          y: e.clientY,
          moved: false
        };
      },
      onPointerUp: e => {
        const st = swipeRef.current;
        if (!st) return;
        const dx = e.clientX - st.x;
        const dy = e.clientY - st.y;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) {
          swipeRef.current = null;
          return;
        }
        st.moved = true;
        const i = MSX_STATS.indexOf(stat);
        const j = i + (dx < 0 ? 1 : -1);
        if (j < 0 || j >= MSX_STATS.length) return;
        setSel(MSX_STATS[j]);
        setSwipe(w => ({
          n: w.n + 1,
          dir: dx < 0 ? 1 : -1
        }));
      },
      onPointerCancel: () => {
        swipeRef.current = null;
      },
      onClickCapture: e => {
        if (swipeRef.current && swipeRef.current.moved) {
          e.stopPropagation();
          e.preventDefault();
        }
        swipeRef.current = null;
      }
    };
    const scrubIdx = e => {
      const r = e.currentTarget.getBoundingClientRect();
      return Math.max(0, Math.min(MSX_STATS.length - 1, Math.floor((e.clientX - r.left) / Math.max(1, r.width) * MSX_STATS.length)));
    };
    const scrubPt = e => {
      const r = e.currentTarget.getBoundingClientRect();
      return {
        x: e.clientX - r.left,
        y: e.clientY - r.top,
        w: r.width,
        h: r.height
      };
    };
    const scrubOn = {
      style: {
        touchAction: 'pan-y',
        userSelect: 'none',
        WebkitUserSelect: 'none'
      },
      onPointerDown: e => {
        scrubRef.current = {
          x: e.clientX,
          moved: false,
          last: MSX_STATS.indexOf(stat),
          id: e.pointerId
        };
      },
      onPointerMove: e => {
        const st = scrubRef.current;
        if (!st) return;
        if (!st.moved) {
          if (Math.abs(e.clientX - st.x) < 6) return;
          st.moved = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        const i = scrubIdx(e);
        const p = scrubPt(e);
        setTrail(t => ({
          pts: [...(t && t.live ? t.pts : []), {
            x: p.x,
            y: p.y
          }].slice(-28),
          live: true,
          w: p.w,
          h: p.h
        }));
        if (i !== st.last) {
          st.last = i;
          setSel(MSX_STATS[i]);
          if (typeof SuccessSound !== 'undefined') SuccessSound.sfx('select');
        }
      },
      onPointerUp: () => {
        const st = scrubRef.current;
        if (st && st.moved) {
          setTrail(t => t ? {
            ...t,
            live: false
          } : t);
          setTimeout(() => setTrail(null), 600);
        } else {
          scrubRef.current = null;
        }
      },
      onPointerCancel: () => {
        scrubRef.current = null;
        setTrail(null);
      },
      onClickCapture: e => {
        const st = scrubRef.current;
        scrubRef.current = null;
        if (st && st.moved) {
          e.stopPropagation();
          e.preventDefault();
        }
      }
    };
    body = React.createElement(React.Fragment, null, React.createElement(MsxBand, _extends({
      s: s,
      v: v,
      ev: ev
    }, bandProps)), typeof MsxAidStrip === 'function' ? React.createElement(MsxAidStrip, {
      s: s,
      v: v
    }) : null, React.createElement("div", _extends({
      className: `v-scene${swipe.n ? swipe.dir > 0 ? ' msx-swl' : ' msx-swr' : ''}${lookAid ? ' lk-sc' : ''}`,
      key: `trsw${swipe.n}`,
      "data-msx-train-swipe": true
    }, swipeOn, {
      style: {
        ...swipeOn.style,
        flex: '1 1 0'
      }
    }), typeof MsxAidName === 'function' ? React.createElement(MsxAidName, {
      s: s
    }) : null, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(s.turn).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "gr",
      style: {
        left: '30%',
        bottom: 'calc(30% - 5px)',
        width: '22%'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        left: '30%',
        bottom: '30%',
        height: '30%'
      },
      live: true
    }), React.createElement("div", {
      className: "v-chips",
      style: {
        right: 'auto',
        left: 7,
        alignItems: 'flex-start'
      }
    }, typeof MsxBuffChips === 'function' ? React.createElement(MsxBuffChips, {
      s: s
    }) : null), React.createElement("div", {
      className: "v-trov"
    }, React.createElement("div", {
      className: "v-come"
    }, React.createElement("div", {
      className: `v-cmi n${Math.min(8, members.length + (card && card.aid ? 1 : 0))}`
    }, members.map(i => {
      const m = s.team[i];
      const dsc = typeof SUC.dscOf === 'function' ? SUC.dscOf(s) : null;
      const isD = !!(dsc && (dsc.i === i || dsc.d2 && dsc.d2.i === i));
      const tag = s.bond[i] >= tagAt || dsc && dsc.i === i && dsc.tag;
      const eff = SUC.memberEffect(m, stat, SUC.loyalOf(s)) + (isD ? dsc.add : 0);
      return (React.createElement(MsxCmTap, {
          key: i,
          m: m,
          className: `v-cm${tag ? ' tag' : ''}${isD ? ' msx-dsc' : ''}`,
          attrs: {
            'data-msx-cm': i
          }
        }, React.createElement(MsxPf, {
          m: m,
          bond: s.bond[i],
          tagAt: 999
        }), React.createElement("div", {
          className: "tx"
        }, React.createElement("div", {
          className: "r1"
        }, React.createElement("b", null, msxMemberName(m)), isD && typeof MsxDscBadge === 'function' ? React.createElement(MsxDscBadge, {
          s: s,
          i: i
        }) : null), React.createElement("div", {
          className: "afl"
        }, React.createElement("small", null, tag ? React.createElement(React.Fragment, null, "🤝", React.createElement("span", {
          className: "w"
        }, " タッグ"), " +", m.tag, "%") : React.createElement(React.Fragment, null, React.createElement("span", {
          className: "w"
        }, "上がる量 "), "+", Math.round(eff), "%")), React.createElement("span", {
          className: "bd"
        }, "親密度", React.createElement("i", null, React.createElement("b", {
          style: {
            width: `${s.bond[i]}%`
          }
        })), s.bond[i]))))
      );
    }), card && card.aid ? React.createElement("div", {
      className: `v-cm${s.aidBond >= tagAt ? ' tag' : ''}`
    }, React.createElement(MsxPf, {
      aid: s.aid,
      bond: s.aidBond,
      tagAt: 999
    }), React.createElement("div", {
      className: "tx"
    }, React.createElement("div", {
      className: "r1"
    }, React.createElement("b", null, msxAidName(s.aid))), React.createElement("div", {
      className: "afl"
    }, React.createElement("small", null, s.aidBond >= tagAt ? '🤝 タッグ' : '助手'), React.createElement("span", {
      className: "bd"
    }, "親密度", React.createElement("i", null, React.createElement("b", {
      style: {
        width: `${s.aidBond}%`
      }
    })), s.aidBond)))) : null)), card && React.createElement("div", {
      className: `v-fx${tags.length ? '' : ' plain'}`
    }, React.createElement("div", {
      className: "t"
    }, tags.length ? React.createElement("span", {
      className: "big"
    }, "🤝 友情タッグ ×", tags.length) : React.createElement("span", null, "タッグなし"), React.createElement("span", {
      "data-msx-train-mult": true
    }, "上がる量 ", React.createElement("b", {
      className: "mx"
    }, "×", card.mult))), trainLv ? React.createElement("div", {
      className: "v-lvx"
    }, React.createElement("b", null, trainLv >= 5 ? 'トレーニングLv が 1番上' : card.next ? `あと${card.next}回で Lv.${trainLv + 1}` : ''), React.createElement("i", null, React.createElement("u", {
      style: {
        width: `${card.next ? Math.max(0, 100 - card.next * 20) : 100}%`
      }
    }))) : null))), React.createElement(MsxStRow, {
      who: s,
      stats: s.stats,
      ups: pv ? pv.gain : null,
      main: stat,
      preview: true
    }), React.createElement("div", _extends({
      className: "v-trs",
      "data-msx-train-swipe-row": true,
      "data-msx-train-scrub": true
    }, scrubOn), trail && trail.pts.length > 1 ? React.createElement("svg", {
      className: `v-trail${trail.live ? '' : ' out'}`,
      width: trail.w,
      height: trail.h,
      viewBox: `0 0 ${trail.w} ${trail.h}`,
      "aria-hidden": "true"
    }, React.createElement("polyline", {
      points: trail.pts.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '),
      fill: "none",
      stroke: "#fff",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })) : null, MSX_STATS.map(k => {
      const c = msxCardOf(v, k);
      const lv = lvOf(c);
      return React.createElement("button", {
        type: "button",
        key: k,
        className: `v-tr${c && c.tags.length ? ' tag' : ''}${k === stat ? ' sel' : ''}`,
        onClick: () => setSel(k)
      }, k === stat && c ? React.createElement("span", {
        className: "fb",
        "data-msx-train-fail": true
      }, "失敗率 ", Math.round((axGo && pv && Number.isFinite(pv.fail) ? pv.fail : c.fail) * 100), "%") : null, React.createElement("div", {
        className: "o"
      }, MSX_STAT_ICON[k], lv ? React.createElement("i", {
        className: "lv"
      }, "Lv.", lv) : null, c && c.tags.length ? React.createElement("i", {
        className: "tgm",
        "data-msx-train-tagmark": true,
        title: "友情タッグが起きる"
      }, "🤝") : null), React.createElement("b", {
        className: "nm"
      }, MSX_STAT_NAME[k]), React.createElement("small", {
        className: "tn one"
      }, msxTrainName(k, lv)));
    })), typeof MsxArrBar === 'function' && typeof msxArrOn === 'function' && msxArrOn(s) ? React.createElement(MsxArrBar, {
      SUC: SUC,
      s: s,
      pick: arrUse,
      onOpen: () => setArrOpen(true),
      onClear: () => setArrPick(null)
    }) : null, arrOpen && card && typeof MsxArrSheet === 'function' ? React.createElement(MsxArrSheet, {
      SUC: SUC,
      s: s,
      stat: stat,
      card: card,
      ctx: ctx,
      init: arrUse,
      onOk: p => {
        setArrPick({
          stat,
          ...p
        });
        setArrOpen(false);
      },
      onClose: () => setArrOpen(false),
      onClear: () => {
        setArrPick(null);
        setArrOpen(false);
      }
    }) : null, arrCut && typeof MsxArrCutin === 'function' ? React.createElement(MsxArrCutin, {
      s: s,
      n: arrCut.n,
      call: arrCut.call,
      ctx: ctx,
      onDone: () => {
        const a = arrCut.a;
        setArrCut(null);
        setArrPick(null);
        doAct(a);
      }
    }) : null);
    foot = React.createElement("div", {
      className: "v-ft"
    }, typeof MsxAidSpBtn === 'function' ? React.createElement(MsxAidSpBtn, {
      s: s,
      v: v,
      ctx: {
        run,
        setRun,
        stat,
        card,
        doAct,
        setArrOpen,
        arrOn: !!arrUse
      }
    }) : null, typeof MsxAxToggle === 'function' ? React.createElement(MsxAxToggle, {
      s: s,
      pv: pv,
      on: axSel,
      set: setAxSel
    }) : null, (() => {
      const goTrain = () => {
        const a = {
          kind: card.kind,
          stat,
          ...arrArgs,
          ...(axGo ? {
            ax: true
          } : {})
        };
        if (arrUse && typeof MsxArrCutin === 'function' && typeof MsxAxCutin !== 'function') setArrCut({
          a,
          n: card.members.length + (Number.isInteger(arrUse.call) ? 1 : 0),
          call: Number.isInteger(arrUse.call)
        });else {
          if (arrUse) setArrPick(null);
          doAct(a);
        }
      };
      return typeof PlateButton === 'function' ? React.createElement(PlateButton, {
        tone: "orange",
        className: "go msx-go-plate",
        disabled: !card || !!arrCut,
        onClick: goTrain
      }, msxTrainName(stat, trainLv), " ▶") : React.createElement("button", {
        type: "button",
        className: "go",
        disabled: !card || !!arrCut,
        onClick: goTrain
      }, msxTrainName(stat, trainLv), " ▶");
    })());
  } else if (sub === 'care') {
    const canC = v.can || [];
    const careKinds = [{
      kind: 'rest',
      e: '🛌',
      nm: '休む',
      tn: '体力を回復',
      ok: true
    }, {
      kind: 'play',
      e: '🎈',
      nm: '遊ぶ',
      tn: '体力+・甘え+',
      ok: true
    }, {
      kind: 'clinic',
      e: '🏥',
      nm: '通院',
      tn: 'ようすを治す',
      ok: canC.includes('clinic')
    }];
    const selCare = careKinds.find(c => c.kind === careSel && c.ok) || careKinds[0];
    const cp = typeof SUC.carePreview === 'function' ? SUC.carePreview(s, selCare.kind) : null;
    const sgn = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0';
    const yosuName = {
      sabori: 'サボりグセ',
      utsu: 'どんより'
    };
    body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement("div", {
      className: "v-scene",
      style: {
        flex: '1 1 0'
      }
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(s.turn).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "gr",
      style: {
        bottom: 'calc(8% - 5px)'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        bottom: '8%',
        height: '34%',
        opacity: .9
      },
      live: true
    })), React.createElement("div", {
      className: "v-trs",
      "data-msx-care-row": true,
      style: {
        display: 'flex',
        gap: 6
      }
    }, careKinds.map(c => React.createElement("button", {
      type: "button",
      key: c.kind,
      className: `v-tr${c.kind === selCare.kind ? ' sel' : ''}`,
      style: {
        flex: 1
      },
      disabled: !c.ok,
      onClick: () => setCareSel(c.kind),
      "data-msx-care": c.kind
    }, React.createElement("div", {
      className: "o"
    }, c.e), React.createElement("b", {
      className: "nm"
    }, c.nm), React.createElement("small", {
      className: "tn one"
    }, c.tn), c.kind === selCare.kind ? React.createElement("span", {
      className: "ke",
      "data-msx-care-ok": true
    }, "選択中") : null))), React.createElement("div", {
      className: "v-trsum",
      "data-msx-care-sum": true,
      style: {
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 3
      }
    }, selCare.kind === 'rest' && cp ? React.createElement(React.Fragment, null, React.createElement("span", null, "体力の回復は抽選です"), cp.list.map(r => React.createElement("span", {
      key: r.key
    }, r.name, ": 体力 ", React.createElement("b", null, "+", r.hp), "(", React.createElement("b", null, Math.round(r.p * 100), "%"), ")")), React.createElement("span", null, "ストレス ", React.createElement("b", null, sgn(cp.stress)))) : selCare.kind === 'play' && cp ? React.createElement(React.Fragment, null, React.createElement("span", null, "体力 ", React.createElement("b", null, "+", cp.hp), "・ストレス ", React.createElement("b", null, sgn(cp.stress)), "・甘え度 ", React.createElement("b", null, sgn(cp.ama))), cp.curesUtsu ? React.createElement("span", null, "どんよりが治ります") : null) : selCare.kind === 'clinic' && cp ? React.createElement(React.Fragment, null, cp.list.map(r => React.createElement("span", {
      key: r.key
    }, yosuName[r.key], "が治る見込み ", React.createElement("b", null, Math.round(r.p * 100), "%"), r.again ? '(前回治らなかったので、今回は必ず治ります)' : '(治らなくても、次は必ず治ります)')), React.createElement("span", null, "体力 ", React.createElement("b", null, "+", cp.hp))) : React.createElement("span", null, selCare.nm, "の見込みは出せません")));
    foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      disabled: !selCare.ok || selCare.kind === 'clinic' && !cp,
      onClick: () => doAct({
        kind: selCare.kind
      }),
      "data-msx-care-go": true
    }, selCare.e, " ", selCare.nm, selCare.kind === 'clinic' ? 'する' : ''));
  } else {
    const can = v.can || [];
    const anyTag = MSX_STATS.some(k => {
      const c = msxCardOf(v, k);
      return c && c.tags.length;
    });
    const worn = s.hpMax > 0 && s.hp / s.hpMax < 0.25;
    const yosu = s.yosu && (s.yosu.sabori || s.yosu.utsu);
    const omenK = s.omen && (s.omen.k === 1 || s.omen.k === 2) ? s.omen.k : 0;
    const pkI = typeof SUC.peakInfo === 'function' ? SUC.peakInfo(s) : {
      state: null
    };
    const preName = preOn && typeof msxR3BattleName === 'function' ? msxR3BattleName(SUC, preB) : '';
    const polTxt = polSay ? `育成方針が「${MSX_POLICY_SCALE[polSay.to + 3]}」に変わったよ` + (polSay.to === 0 ? '' : polSay.to < 0 ? '(甘え度が恐れ度より多いと甘くなる)' : '(恐れ度が甘え度より多いと厳しくなる)') : '';
    const sayL = polTxt ? {
      t: polTxt,
      e: 'normal'
    } : preOn ? line('turn.cup.before', `ついに今日は ${preName}だね! 準備ができたら「大会」へ行こう`, {
      cup: preName
    }) : omenK ? line(omenK === 2 ? 'turn.awake.omen2' : 'turn.awake.omen', omenK === 2 ? 'あれ…また体が光ってる？ 虹色だ…' : 'あれ？ 体がうっすら光ってない…？') : pkI.state === 'soon' && pkI.in >= 2 && !yosu && !s.cond ? line('turn.peak.soon', 'もうすぐ伸びどきが来そうだよ！') : yosu ? line(s.yosu.sabori ? 'turn.mood.sabori' : 'turn.mood.utsu', 'ようすが気になるね…') : s.cond ? line(`turn.cond.${s.cond.kind === 'away' ? 'runaway' : s.cond.kind === 'ill' ? 'sick' : 'injury'}.in`, '今日は休ませてあげよ') : line(msxStartScene(s), '今月はどうする?');
    const cal = msxCalendar(s.turn);
    const scn = msxSceneBg(s.turn);
    field = true;
    const low = s.hp < s.hpMax * 0.3;
    const bag = Object.keys(s.bag || {}).filter(k => s.bag[k] > 0);
    body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev,
      road: true,
      today: preOn || can.includes('retry')
    }), typeof MsxAidStrip === 'function' ? React.createElement(MsxAidStrip, {
      s: s,
      v: v
    }) : null, React.createElement(MsxSay, {
      aid: s.aid,
      ex: omenK ? sayL.e || 'surprise' : yosu || low ? 'troubled' : sayL.e || 'happy',
      text: sayL.t
    }), React.createElement("div", {
      className: `v-scene home${lookAid ? ' lk-sc' : ''}`
    }, typeof MsxAidName === 'function' ? React.createElement(MsxAidName, {
      s: s
    }) : null, React.createElement("img", {
      className: "bg",
      src: scn.bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("img", {
      className: "rd-aid",
      alt: msxAidName(s.aid),
      src: msxArcFullBody(s.aid, yosu || low ? 'troubled' : sayL.e || 'happy')
    }), React.createElement("div", {
      className: "msx-roam",
      "data-msx-roam": true
    }, React.createElement("div", {
      className: "msx-roam-h"
    }, React.createElement("div", {
      className: "msx-roam-f"
    }, React.createElement("div", {
      className: "gr"
    }), React.createElement(MsxMonArt, {
      run: run,
      className: `mon${low ? ' low' : ''}`,
      live: true
    }))), React.createElement("span", {
      className: "v-nm"
    }, run.nick)), React.createElement("div", {
      className: "v-chips"
    }, React.createElement("span", {
      className: "v-chip"
    }, MSX_SEASON[cal.season], "・", scn.time), v.period.key === 'final' || preOn ? null : v.period.left <= 1 ? React.createElement("span", {
      className: "v-chip hot",
      "data-msx-cup-soon": true
    }, "🏆 このあと期末の大会") : null, pkI.state === 'in' ? React.createElement("span", {
      className: "v-chip hot",
      "data-msx-peak-chip": true
    }, "🔥 ピーク中 あと", pkI.left, "ターン", React.createElement("small", {
      className: "v-chip-sub"
    }, "トレーニングの伸びが1番大きい")) : pkI.state === 'soon' ? React.createElement("span", {
      className: "v-chip ylw",
      "data-msx-peak-chip": true
    }, "🔥 もうすぐ伸びどき", React.createElement("small", {
      className: "v-chip-sub"
    }, "あと", pkI.in, "ターンで ピーク")) : null, React.createElement(MsxYosuChips, {
      s: s
    }), s.cond ? React.createElement("span", {
      className: "v-chip bad"
    }, "🤕 ", MSX_COND[s.cond.kind], "(あと", s.cond.left, ")") : null, typeof MsxAxChip === 'function' ? React.createElement(MsxAxChip, {
      s: s
    }) : null, typeof MsxArrChip === 'function' ? React.createElement(MsxArrChip, {
      s: s
    }) : null, typeof MsxBuffChips === 'function' ? React.createElement(MsxBuffChips, {
      s: s
    }) : null)), React.createElement("div", {
      className: "v-under"
    }, React.createElement("button", {
      type: "button",
      className: "v-party row v-party-btn",
      onClick: () => setPartyOpen(true),
      "aria-label": "能力・素質と編成の7体を見る",
      "data-msx-party-open": true
    }, React.createElement("small", null, React.createElement("span", {
      style: {
        display: 'block'
      }
    }, "能力・素質"), React.createElement("span", {
      style: {
        display: 'block'
      }
    }, "編成")), s.team.map((m, i) => React.createElement(MsxPf, {
      key: i,
      m: m,
      bond: s.bond[i],
      tagAt: tagAt
    })), React.createElement(MsxPf, {
      aid: s.aid,
      bond: s.aidBond,
      tagAt: tagAt
    }), React.createElement("i", {
      className: "go",
      "aria-hidden": "true"
    }, "▸")), React.createElement("button", {
      type: "button",
      className: "v-bagb st",
      onClick: () => setSub('bag')
    }, "🎒", React.createElement("small", null, "持ち物"), bag.length ? React.createElement("i", null, bag.length) : null), React.createElement("button", {
      type: "button",
      className: "v-bagb st",
      "data-msx-detail-open": true,
      onClick: () => {
        setDetailTech(null);
        setDetail(true);
      }
    }, "🔍", React.createElement("small", null, "詳しく"))), partyOpen ? React.createElement(MsxPartySheet, {
      s: s,
      tagAt: tagAt,
      withStats: true,
      onClose: () => setPartyOpen(false)
    }) : null, preOn ? React.createElement("div", {
      className: "v-act v-act-pre",
      style: {
        gridTemplateColumns: '1fr 1.5fr'
      },
      "data-msx-pre-main": true
    }, React.createElement("button", {
      type: "button",
      className: "v-p",
      onClick: () => setSub('stats')
    }, React.createElement("div", {
      className: "e"
    }, "📊"), "能力", s.pts ? React.createElement("small", {
      className: "pt",
      "data-msx-pts": true
    }, "能力P ", React.createElement("b", null, s.pts)) : React.createElement("small", null, "技・型・編成")), React.createElement("button", {
      type: "button",
      className: "v-p main hb",
      onClick: () => setPreDesk(true),
      "data-msx-r3-precup": true
    }, React.createElement("span", {
      className: "hbt"
    }, "本番"), "🏆 大会", React.createElement("small", null, preName))) : can.includes('retry') ? React.createElement("div", {
      className: "v-act",
      style: {
        gridTemplateColumns: '1fr'
      }
    }, React.createElement("button", {
      type: "button",
      className: "v-p main",
      onClick: () => doAct({
        kind: 'retry'
      })
    }, "🏆 デビュー戦に再挑戦", React.createElement("small", null, "勝つまでトレーニングはできない(負けるたび相手が少し弱くなる)"))) : can.includes('cond') ? React.createElement("div", {
      className: "v-act",
      style: {
        gridTemplateColumns: '1fr'
      }
    }, React.createElement("button", {
      type: "button",
      className: "v-p main",
      onClick: () => doAct({
        kind: 'cond'
      })
    }, "🛌 休む", React.createElement("small", null, MSX_COND[s.cond && s.cond.kind] || '体調', "のため、このターンは休み"))) : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-act",
      style: {
        gridTemplateColumns: '1fr 2fr 1fr'
      }
    }, React.createElement("button", {
      type: "button",
      className: `v-p${worn ? ' rest-hot' : ''}`,
      onClick: () => {
        setCareSel('rest');
        setSub('care');
      },
      "data-msx-rest-hot": worn ? 1 : undefined
    }, React.createElement("div", {
      className: "e"
    }, "🛌"), "休む", React.createElement("small", null, worn ? 'おすすめ' : '体力を回復')), React.createElement("button", {
      type: "button",
      className: `v-p main${worn ? ' worn' : ''}`,
      onClick: () => setSub('train')
    }, "💪 トレーニング", React.createElement("small", null, worn ? '⚠ 体力が少ない・失敗しやすい' : anyTag ? '🤝 友情タッグのチャンスあり' : '6つのトレーニングから選ぶ')), React.createElement("button", {
      type: "button",
      className: "v-p",
      onClick: () => setSub('stats')
    }, React.createElement("div", {
      className: "e"
    }, "📊"), "能力", s.pts ? React.createElement("small", {
      className: "pt",
      "data-msx-pts": true
    }, "能力P ", React.createElement("b", null, s.pts)) : React.createElement("small", null, "技・型・編成"))), React.createElement("div", {
      className: "v-act",
      style: {
        gridTemplateColumns: 'repeat(4,1fr)'
      }
    }, React.createElement("button", {
      type: "button",
      className: `v-p ${yosu ? 'hosp' : 'off'}`,
      disabled: !can.includes('clinic'),
      onClick: () => {
        setCareSel('clinic');
        setSub('care');
      }
    }, React.createElement("div", {
      className: "e"
    }, "🏥"), "通院", React.createElement("small", null, yosu ? 'ようすを治す' : 'いまは不要'), yosu ? React.createElement("span", {
      className: "bd r"
    }, "!") : null), React.createElement("button", {
      type: "button",
      className: "v-p",
      onClick: () => {
        setCareSel('play');
        setSub('care');
      }
    }, React.createElement("div", {
      className: "e"
    }, "🎈"), "遊ぶ", React.createElement("small", null, "体力+・甘え+")), (() => {
      const sh = v.shugyo && v.shugyo.short || 0;
      const nt = !!(v.shugyo && Array.isArray(v.shugyo.techs) && !v.shugyo.techs.length);
      return React.createElement("button", {
        type: "button",
        className: `v-p${sh || nt ? ' off' : ''}`,
        disabled: sh > 0 || nt,
        onClick: () => setSub('shugyo'),
        "data-msx-shugyo-hp": sh || undefined,
        "data-msx-shugyo-notech": nt || undefined
      }, React.createElement("div", {
        className: "e"
      }, "⚔"), "修行", nt ? React.createElement("small", {
        className: "hpng"
      }, "覚えられる", React.createElement("br", null), "技がない") : sh ? React.createElement("small", {
        className: "hpng"
      }, "体力があと", React.createElement("b", null, sh), React.createElement("br", null), "足りない") : React.createElement("small", null, "技を覚える"));
    })(), React.createElement("button", {
      type: "button",
      className: `v-p${Array.isArray(v.cups) && !v.cups.length ? ' off' : ''}`,
      disabled: Array.isArray(v.cups) && !v.cups.length,
      onClick: () => setSub('cup')
    }, React.createElement("div", {
      className: "e"
    }, "🏆"), "大会", React.createElement("small", null, Array.isArray(v.cups) && !v.cups.length ? v.period.key === 'final' && v.period.at >= 3 ? 'HFは このあと' : '今月はなし' : '今月の大会')))));
    foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      onClick: () => setSheet('log')
    }, "📖 記録"), React.createElement(MsxCupCheck, {
      SUC: SUC,
      s: s,
      preOn: preOn,
      onPoints: () => setSub('cupStats')
    }), React.createElement("button", {
      type: "button",
      onClick: () => setSheet('menu')
    }, "☰ メニュー"));
    if (sub === 'bag') body = React.createElement(MsxBag, {
      run: run,
      setRun: setRun,
      v: v,
      ev: ev,
      onClose: () => setSub('main')
    });
    if (sub === 'stats') body = React.createElement(MsxStats, {
      returnOnCommit: panel === 'cupStats',
      run: run,
      setRun: setRun,
      v: v,
      ev: ev,
      onClose: () => setSub('main'),
      onOpenTech: id => {
        setDetailTech(id);
        setDetail(true);
      }
    });
    if (sub === 'bag' || sub === 'stats') {
      foot = null;
      subPanel = true;
    }
  }
  return React.createElement(React.Fragment, null, (detail || sheet) && !subPanel ? React.createElement(MsxHd, {
    back: "戻る",
    onBack: () => detail ? setDetail(false) : setSheet(null),
    sub: `${msxAidName(s.aid)}編`
  }) : (sub === 'train' || sub === 'care') && phase === 'main' && !run.out ? React.createElement(MsxHd, {
    back: "戻る",
    onBack: () => {
      setSub('main');
      setSel(null);
    },
    sub: sub === 'train' ? 'トレーニング' : '休む・遊ぶ'
  }) : subPanel ? React.createElement(MsxHd, {
    back: "戻る",
    onBack: () => sub === 'stats' && msxPtDraftN > 0 ? setAskLeave(true) : setSub('main'),
    sub: sub === 'bag' ? '持ち物' : '能力'
  }) : phase === 'story' ? null : React.createElement(MsxHd, {
    back: "中断",
    onBack: onPause,
    sub: `${msxAidName(s.aid)}編`,
    right: field ? `${msxCalendar(s.turn).year}年目 ${msxCalendar(s.turn).month}月` : null
  }), React.createElement("div", {
    className: field && !subPanel ? 'v-body rd-field' : phase === 'story' ? 'v-body one' : 'v-body'
  }, body), foot, askLeave ? React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-leave-ask": true
  }, React.createElement("div", {
    className: "msx-sheet"
  }, React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 900,
      lineHeight: 1.6
    }
  }, "決定していない振り分けがあります。戻ると、その分は消えます(能力ポイントは減りません)"), React.createElement("button", {
    type: "button",
    className: "msx-btn go",
    onClick: () => {
      setAskLeave(false);
      msxPtDraftN = 0;
      setSub('main');
    },
    "data-msx-leave-yes": true
  }, "戻る(振り分けを消す)"), React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => setAskLeave(false)
  }, "続けて振る"))) : null, detail && typeof MsxMonDetail === 'function' ? (() => {
    const pk = typeof SUC.peakInfo === 'function' ? SUC.peakInfo(s) : null;
    const peak = pk && Number.isInteger(pk.from) ? (() => {
      const a = SUC.periodOf(pk.from).name;
      const b = SUC.periodOf(pk.to).name;
      return a === b ? a : `${a}〜${b}`;
    })() : '';
    return React.createElement(MsxMonDetail, {
      species: s.species,
      name: run.nick,
      sub: msxMonName(s.species),
      art: React.createElement(MsxMonArt, {
        run: run,
        noPeak: true
      }),
      st: s.stats,
      cap: s.cap,
      apt: msxAptOf(s.species),
      type: s.type,
      peak: peak,
      grades: typeof SUC.aptGradesOf === 'function' ? SUC.aptGradesOf(s) : null,
      known: Array.isArray(s.techs) ? s.techs : [],
      mastery: s.mastery && typeof s.mastery === 'object' ? s.mastery : {},
      power: ev.power,
      rank: ev.rank,
      SUC: SUC,
      initialTech: detailTech,
      pick: typeof SUC.setTechPick === 'function' && s.techPick ? {
        sel: s.techPick,
        locked: c => SUC.techPickLocked(s, c),
        onPick: (c, id) => {
          const n = JSON.parse(JSON.stringify(s));
          if (SUC.setTechPick(n, c, id)) setRun({
            ...run,
            s: n
          });
        }
      } : null,
      onClose: () => {
        setDetail(false);
        setDetailTech(null);
      }
    });
  })() : null, sheet === 'dex' && typeof MsxDex === 'function' ? React.createElement(MsxDex, {
    aid: s.aid,
    nick: run.nick,
    onClose: () => setSheet(null)
  }) : null, sheet && sheet !== 'dex' && React.createElement("div", {
    className: "msx-ov msx-fade",
    onClick: () => setSheet(null)
  }, React.createElement("div", {
    className: "msx-sheet",
    onClick: e => e.stopPropagation()
  }, sheet === 'log' ? React.createElement(React.Fragment, null, React.createElement("h3", null, "📖 記録"), (run.log || []).length ? run.log.slice().reverse().map((l, i) => React.createElement("div", {
    key: i,
    className: "msx-note"
  }, l.turn, "ターン目: ", l.t)) : React.createElement("div", {
    className: "msx-note"
  }, "まだありません")) : sheet === 'menu' ? React.createElement(React.Fragment, null, React.createElement("h3", null, "☰ メニュー"), React.createElement("div", {
    className: "msx-note"
  }, "育成方針: ", MSX_POLICY_SCALE[Math.max(-3, Math.min(3, s.pol || 0)) + 3], "(甘え度と恐れ度の差で決まる。甘え度が多いと甘く・恐れ度が多いと厳しくなる)"), React.createElement("div", {
    className: "msx-note"
  }, "成長の型: ", typeof MASMON_CALC !== 'undefined' ? MASMON_CALC.typeOf(s.type).name : '—'), typeof MsxDex === 'function' ? React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => setSheet('dex'),
    "data-msx-dex-open": true
  }, "📖 イベント図鑑") : null, React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => {
      setSheet(null);
      onPause();
    }
  }, "中断する(続きから遊べる)"), React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => {
      setSheet(null);
      onQuit();
    }
  }, "この育成をやめる")) : null, React.createElement("button", {
    type: "button",
    className: "msx-btn",
    onClick: () => setSheet(null)
  }, "閉じる"))));
}
const MSX_EXTRA_ITEM = Object.freeze({
  oil: {
    e: '🫙',
    desc: '体力を上限の20%回復'
  },
  oilyoil: {
    e: '🛢️',
    desc: '体力を上限の40%回復'
  },
  herb: {
    e: '🌱',
    desc: 'ストレスを20下げる'
  },
  elixir0: {
    e: '🧪',
    desc: '使ったターンの修行で、零の間合いの技を覚える率 +20'
  },
  elixir1: {
    e: '🧪',
    desc: '使ったターンの修行で、近の間合いの技を覚える率 +20'
  },
  elixir2: {
    e: '🧪',
    desc: '使ったターンの修行で、中の間合いの技を覚える率 +20'
  },
  elixir3: {
    e: '🧪',
    desc: '使ったターンの修行で、遠の間合いの技を覚える率 +20'
  },
  fruit_life: {
    e: '🍎',
    desc: '使ったターンのトレーニングで、ライフの伸び ×1.5'
  },
  fruit_pow: {
    e: '🍖',
    desc: '使ったターンのトレーニングで、ちからの伸び ×1.5'
  },
  fruit_wise: {
    e: '🫐',
    desc: '使ったターンのトレーニングで、かしこさの伸び ×1.5'
  },
  fruit_hit: {
    e: '🍊',
    desc: '使ったターンのトレーニングで、命中の伸び ×1.5'
  },
  fruit_eva: {
    e: '🍇',
    desc: '使ったターンのトレーニングで、回避の伸び ×1.5'
  },
  fruit_tough: {
    e: '🥥',
    desc: '使ったターンのトレーニングで、丈夫さの伸び ×1.5'
  },
  stamina: {
    e: '🍑',
    desc: '体力の最大値 +15(体力も15回復)'
  },
  prune: {
    e: '⭐',
    desc: '使ったターンだけ、人気の上がり ×1.5'
  }
});
const MSX_ITEM_IMG = Object.freeze({
  elixir0: 'images/success/items/elixir-red.png',
  elixir1: 'images/success/items/elixir-orange.png',
  elixir2: 'images/success/items/elixir-green.png',
  elixir3: 'images/success/items/elixir-blue.png'
});
const msxItemIco = (x, size = '1.45em') => x && x.img ? React.createElement("img", {
  src: x.img,
  alt: "",
  draggable: false,
  "data-msx-item-img": true,
  style: {
    width: size,
    height: size,
    objectFit: 'contain',
    verticalAlign: 'middle',
    display: 'inline-block'
  }
}) : x && x.e || '🎁';
const msxItemView = k => {
  const base = MSX_ITEM_BY_ID[k];
  const core = msxSuc && msxSuc.SUC.ITEMS ? msxSuc.SUC.ITEMS[k] : null;
  const ex = MSX_EXTRA_ITEM[k];
  return {
    id: k,
    name: base && base.name || core && core.name || k,
    desc: typeof msxItemFx === 'function' && msxItemFx(k) ? base && typeof msxItemDesc === 'function' ? msxItemDesc(k) : msxItemFx(k) : base && base.desc || ex && ex.desc || '',
    e: base && base.e || ex && ex.e || '🎁',
    img: MSX_ITEM_IMG[k] || null,
    during: core ? core.use === 'during' : !!(base && base.when === 'both')
  };
};
function MsxBag({
  run,
  setRun,
  v,
  ev,
  onClose
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const bagList = Object.keys(s.bag || {}).filter(k => s.bag[k] > 0).map(k => ({
    ...msxItemView(k),
    n: s.bag[k]
  }));
  const carryList = (Array.isArray(s.carry) ? s.carry : []).map(k => ({
    ...msxItemView(k),
    n: 0,
    carry: true
  }));
  const sand = s.items ? s.items.sand || 0 : 0;
  const rainbow = s.items ? s.items.rainbow || 0 : 0;
  const [pick, setPick] = useState(bagList.length ? bagList[0].id : null);
  const usedNow = s.itemTurn === s.turn;
  const [ifx, setIfx] = useState(null);
  const t = pick ? bagList.find(x => x.id === pick) || carryList.find(x => x.id === pick) : null;
  const use = () => {
    if (!t || t.carry || usedNow || typeof SUC.useItem !== 'function') return;
    const r = SUC.useItem(s, t.id);
    if (!r || !r.out || !r.out.ok) return;
    const log = [...(run.log || []), {
      turn: s.turn,
      t: `${t.name}を使った`
    }].slice(-20);
    if (Array.isArray(r.out.fires) && r.out.fires.length && typeof MsxAwakeShow === 'function') {
      setRun({
        ...run,
        s: r.state,
        log,
        phase: 'awake',
        out: {
          fire: r.out.fires[0],
          rest: r.out.fires.slice(1),
          then: 'item'
        }
      });
      onClose();
      return;
    }
    if (typeof MsxItemUseFx === 'function') setIfx({
      key: t.id,
      e: t.e,
      img: t.img,
      name: t.name,
      s0: s,
      s1: r.state,
      id: `${s.turn}-${t.id}`
    });
    setRun({
      ...run,
      s: r.state,
      log
    });
  };
  const blocked = t && !t.carry && typeof SUC.itemUsable === 'function' && !SUC.itemUsable(s, t.id);
  const ifxOn = ifx && typeof MsxItemUseFx === 'function';
  return React.createElement(React.Fragment, null, ifxOn ? React.createElement(MsxBand, {
    key: `ifx-${ifx.id}`,
    s: s,
    v: v,
    ev: ev,
    hpFrom: ifx.s0.hp,
    stFrom: ifx.s0.stress
  }) : React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: "v-scene home dk",
    style: {
      flex: '1 1 0'
    }
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), ifxOn ? React.createElement(MsxItemUseFx, {
    key: ifx.id,
    run: run,
    fx: ifx,
    onDone: () => setIfx(null)
  }) : null, React.createElement("div", {
    className: "v-bagw"
  }, React.createElement("div", {
    className: "t"
  }, React.createElement("small", null, "使えるのは 1ターンに1個まで・使ってもターンは進まない")), React.createElement("div", {
    className: "v-bgrid"
  }, bagList.map(x => React.createElement("button", {
    type: "button",
    key: x.id,
    className: pick === x.id ? 'sel' : '',
    onClick: () => setPick(x.id)
  }, React.createElement("span", {
    className: "e",
    style: {
      fontSize: 22
    }
  }, msxItemIco(x)), React.createElement("i", null, "×", x.n), React.createElement("small", {
    style: JA_LABEL_STYLE
  }, msxItemNameNode(x.name.replace('ガロエ印の', ''))))), carryList.map(x => React.createElement("button", {
    type: "button",
    key: `c-${x.id}`,
    className: `no${pick === x.id ? ' sel' : ''}`,
    onClick: () => setPick(x.id)
  }, React.createElement("span", {
    className: "e",
    style: {
      fontSize: 22
    }
  }, msxItemIco(x)), React.createElement("small", {
    style: JA_LABEL_STYLE
  }, msxItemNameNode(x.name.replace('ガロエ印の', ''))))), React.createElement("div", {
    className: "no"
  }, React.createElement("span", {
    className: "e"
  }, "⏳"), React.createElement("i", null, "×", sand), React.createElement("small", {
    style: JA_LABEL_STYLE
  }, msxItemNameNode('時渡りの砂時計'))), React.createElement("div", {
    className: "no"
  }, React.createElement("span", {
    className: "e"
  }, "🌈"), React.createElement("i", null, "×", rainbow), React.createElement("small", {
    style: JA_LABEL_STYLE
  }, msxItemNameNode('虹の時渡りの砂時計')))), !bagList.length && !carryList.length ? React.createElement("div", {
    className: "msx-note"
  }, "持ちこんだ物はありません") : null, t ? React.createElement("div", {
    className: "v-bsel"
  }, React.createElement("span", {
    className: "e",
    style: {
      fontSize: 26
    }
  }, msxItemIco(t)), React.createElement("div", null, React.createElement("b", null, t.name), React.createElement("small", null, t.desc), React.createElement("small", {
    className: "lim"
  }, t.carry ? '始める前から効いている' : '育成中、いつでも使える'))) : null, React.createElement("div", {
    className: "v-bnote"
  }, "⏳ 時渡りの砂時計: バトルに敗北したときにやり直せる", React.createElement("br", null), "🌈 虹の時渡りの砂時計: 敗北したとき相手を変えてやり直せる", React.createElement("br", null), React.createElement("span", {
    className: "dim2",
    style: JA_WRAP_STYLE
  }, jaWrap('色のうすい物は、ここでは使えません(始める前から効く物・大会で負けたときの砂時計)'))), React.createElement("button", {
    type: "button",
    className: "v-big",
    style: {
      fontSize: 14,
      padding: 9,
      marginTop: 0,
      color: '#fff'
    },
    disabled: !t || t.carry || usedNow || blocked,
    onClick: use
  }, usedNow ? 'このターンはもう使った' : blocked ? SUC.ITEMS && SUC.ITEMS[t.id] && SUC.ITEMS[t.id].fruit ? 'この日はトレーニングできないので使えない' : 'いまは使えない' : t && !t.carry ? React.createElement(React.Fragment, null, msxItemIco(t), " ", t.name, "を使う") : '使う'))), React.createElement(MsxStRow, {
    who: s,
    stats: s.stats
  }));
}
const MSX_PT_UNITS = Object.freeze([1, 5, 10, 100, 'MAX']);
const MSX_PT_UNITS_M = Object.freeze([10, 50, 100, 500, 'MAX']);
let msxPtUnitMem = 1;
let msxPtUnitMemM = 10;
const msxPtLimit = u => u === 'MAX' ? Infinity : Math.max(1, Number(u) || 1);
const msxPtLimitM = (u, cost) => u === 'MAX' ? Infinity : Math.max(1, Math.floor((Number(u) || 0) / (cost || 10)));
function useMsxPtUnit(mastery = false) {
  const list = mastery ? MSX_PT_UNITS_M : MSX_PT_UNITS;
  const [u, setU] = useState(() => {
    const m = mastery ? msxPtUnitMemM : msxPtUnitMem;
    return list.includes(m) ? m : list[0];
  });
  return [u, x => {
    if (mastery) msxPtUnitMemM = x;else msxPtUnitMem = x;
    setU(x);
  }];
}
function MsxPtUnits({
  unit,
  setUnit,
  mastery = false
}) {
  return React.createElement("div", {
    className: "msx-ptunit",
    role: "group",
    "aria-label": "振り分けの単位",
    "data-msx-pt-units": true
  }, React.createElement("span", {
    className: "msx-ptunit-k",
    "aria-hidden": "true"
  }, "1回に"), React.createElement("span", {
    className: "msx-ptseg"
  }, (mastery ? MSX_PT_UNITS_M : MSX_PT_UNITS).map(x => React.createElement("button", {
    type: "button",
    key: x,
    "aria-pressed": unit === x,
    className: `chip${unit === x ? ' on' : ''}`,
    onClick: () => setUnit(x),
    "data-msx-pt-unit": x
  }, x === 'MAX' ? 'MAX' : `${x}P`))));
}
function MsxPtBtn({
  onPress,
  ...rest
}) {
  const ref = useRef(onPress);
  ref.current = onPress;
  const fire = useCallback(() => ref.current(), []);
  return React.createElement(PressRepeatButton, _extends({
    onPress: fire
  }, rest));
}
function MsxPtTabs({
  tab,
  setTab
}) {
  return React.createElement("div", {
    className: "msx-pttabs",
    role: "tablist",
    "aria-label": "振り分け先",
    "data-msx-pt-tabs": true
  }, [['stat', '能力'], ['mastery', '技の熟練']].map(([k, nm]) => React.createElement("button", {
    type: "button",
    role: "tab",
    key: k,
    "aria-selected": tab === k,
    className: `chip${tab === k ? ' on' : ''}`,
    onClick: () => setTab(k),
    "data-msx-pt-tab": k
  }, nm)));
}
function MsxMasteryRows({
  SUC,
  s,
  ws,
  techs,
  addOf,
  plus,
  minus
}) {
  const M = SUC.MASTERY || {
    max: 100,
    boost: {
      pow: 0.10,
      hit: 0.05
    }
  };
  const cost = SUC.PTS && SUC.PTS.mastery || 10;
  const pc = (m, k) => `${(m / M.max * M.boost[k] * 100).toFixed(1)}%`;
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-note"
  }, cost, "点で熟練 +1(0〜", M.max, ")。熟練が ", M.max, " で、技の威力 +", M.boost.pow * 100, "%・命中 +", M.boost.hit * 100, "%。仮に振って「決定」で確定する"), techs.length ? techs.map(t => {
    const k = `m:${t.id}`;
    const n = addOf(k);
    const m0 = Math.round(Number((s.mastery || {})[t.id]) || 0);
    const m1 = Math.round(Number((ws.mastery || {})[t.id]) || 0);
    return React.createElement("div", {
      key: t.id,
      className: "msx-ab-row",
      "data-msx-pts-mrow": t.id
    }, React.createElement("span", {
      className: "n"
    }, t.kind === 'wise' ? '📖' : '🏋️', " ", t.name, React.createElement("small", {
      className: "sub",
      style: {
        display: 'block',
        fontSize: 10,
        color: '#94a3b8'
      }
    }, "威力 +", pc(m1, 'pow'), "・命中 +", pc(m1, 'hit'), n ? `(いまは +${pc(m0, 'pow')}・+${pc(m0, 'hit')})` : '')), React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 900,
        whiteSpace: 'nowrap'
      }
    }, n ? React.createElement(React.Fragment, null, m0, " → ", React.createElement("b", {
      style: {
        width: 'auto',
        color: '#fde047'
      }
    }, m1), " ", React.createElement("small", {
      style: {
        color: '#fde047',
        fontSize: 11
      }
    }, "(+", n, ")")) : React.createElement("b", {
      style: {
        width: 'auto'
      }
    }, m0)), React.createElement(MsxPtBtn, {
      className: "chip sym minus pt44",
      disabled: !n,
      onPress: () => minus(k),
      "aria-label": `${t.name}の熟練を戻す`
    }), React.createElement(MsxPtBtn, {
      className: "chip on sym plus pt44",
      disabled: ws.pts < cost || m1 >= M.max,
      onPress: () => plus(k),
      "aria-label": `${t.name}の熟練を上げる`
    }));
  }) : React.createElement("div", {
    className: "sub"
  }, "まだ覚えている技がない"));
}
let msxPtDraftN = 0;
const msxCupCheckOf = (SUC, s, preOn) => {
  if (s.over || s.debutLoss && !s.debutWon) return null;
  if (s.battle) return preOn ? s : null;
  const p = SUC.periodOf(s.turn);
  const final = p.key === 'final';
  const left = final ? Math.max(0, 3 - p.at) : p.left - 1;
  if (left > 1 || !final && !SUC.FORCED[p.key]) return null;
  const battle = final ? {
    kind: 'summit',
    round: Math.max(0, p.at - 3)
  } : {
    kind: p.key,
    round: 0
  };
  return {
    ...s,
    turn: s.turn + left,
    battle
  };
};
const msxCupPreview = (SUC, at) => {
  const foe = SUC.opponents(at)[0];
  if (!foe) return null;
  const all = SUC.techsOf(foe.species);
  const picked = (foe.techIds || []).map(id => all.find(t => t.id === id)).filter(Boolean);
  const techs = picked.length ? picked : all.slice(0, Math.max(1, foe.techs || 2));
  const reach = [0, 1, 2, 3].map(d => techs.filter(t => (t.dist || []).includes(d)).length);
  const rows = [true, false].map(won => {
    const {
      state,
      out
    } = SUC.settle(at, won);
    return {
      won,
      prize: out.prize,
      pts: state.pts - at.pts,
      beat: out.beat || 0
    };
  });
  return {
    foe,
    reach,
    rows
  };
};
function MsxCupCheck({
  SUC,
  s,
  preOn,
  onPoints
}) {
  const [open, setOpen] = useState(false);
  const at = msxCupCheckOf(SUC, s, preOn);
  if (!at) return null;
  const data = open ? msxCupPreview(SUC, at) : null;
  const close = () => setOpen(false);
  const when = msxCalendar(at.turn).month + '月';
  const title = msxR3BattleName(SUC, at.battle);
  return React.createElement(React.Fragment, null, React.createElement(PlateButton, {
    thin: true,
    className: "msx-cupcheck",
    "data-msx-cupcheck": at.turn,
    onClick: () => setOpen(true),
    "aria-haspopup": "dialog"
  }, when, "の本番", s.pts ? React.createElement("b", null, "未使用 ", msxFmt(s.pts), "P") : null), data ? React.createElement(ModalSheet, {
    title: title,
    onClose: close,
    dataProps: {
      'data-msx-cup-plan': at.battle.kind
    },
    bodyClassName: "msx-cup-plan",
    footer: React.createElement(React.Fragment, null, React.createElement(PlateButton, {
      thin: true,
      "data-mh-back": true,
      onClick: close
    }, "閉じる"), React.createElement(PlateButton, {
      tone: "orange",
      "data-msx-cup-points": true,
      onClick: () => {
        close();
        onPoints();
      }
    }, s.pts ? '振り分ける' : '能力を見る', " ▶"))
  }, React.createElement("div", {
    className: "opponent"
  }, React.createElement("img", {
    src: msxMonImg(data.foe.species),
    alt: msxMonName(data.foe.species)
  }), React.createElement("div", null, React.createElement("small", null, when, "の対戦相手"), React.createElement("b", {
    className: "name"
  }, data.foe.name || msxMonName(data.foe.species)), React.createElement("small", null, "間合いごとの技の数"), React.createElement("div", {
    className: "reach"
  }, ['零', '近', '中', '遠'].map((d, i) => React.createElement("div", {
    key: d,
    className: data.reach[i] && data.reach[i] === Math.max(...data.reach) ? 'most' : ''
  }, d, React.createElement("b", null, data.reach[i])))))), React.createElement("table", {
    "aria-label": "今の状態での報酬の見込み"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "見込み"), React.createElement("th", null, "賞金"), React.createElement("th", null, "能力P"), React.createElement("th", null, "ビートP"))), React.createElement("tbody", null, data.rows.map(r => React.createElement("tr", {
    key: String(r.won)
  }, React.createElement("th", null, r.won ? '勝利' : '敗退'), React.createElement("td", null, msxFmt(r.prize), "G"), React.createElement("td", null, msxFmt(r.pts)), React.createElement("td", null, msxFmt(r.beat)))))), React.createElement("div", {
    className: "saved"
  }, "未使用の能力ポイント", React.createElement("b", null, msxFmt(s.pts), "P"))) : null);
}
function MsxStats({
  returnOnCommit = false,
  run,
  setRun,
  v,
  ev,
  onClose,
  onOpenTech = null
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const tagAt = SUC.BOND && SUC.BOND.tag || 80;
  const [draft, setDraft] = useState([]);
  const replay = list => {
    let w = s;
    for (const k of list) {
      const r = SUC.spendPts(w, k, 1);
      if (!r.out.ok) break;
      w = r.state;
    }
    return w;
  };
  const ws = replay(draft);
  const addOf = k => draft.filter(x => x === k).length;
  const capK = k => typeof SUC.statCapOf === 'function' ? SUC.statCapOf(s, k) : 999;
  const [unit, setUnit] = useMsxPtUnit();
  const [unitM, setUnitM] = useMsxPtUnit(true);
  const mCost = SUC.PTS && SUC.PTS.mastery || 10;
  const [ptTab, setPtTab] = useState('stat');
  const draftRef = useRef(draft);
  draftRef.current = draft;
  msxPtDraftN = draft.length;
  useEffect(() => () => {
    msxPtDraftN = 0;
  }, []);
  const setDraftNow = list => {
    draftRef.current = list;
    setDraft(list);
  };
  const [ptWarn, setPtWarn] = useState('');
  const plus = k => {
    const list = draftRef.current.slice();
    let w = replay(list);
    if (String(k).startsWith('m:')) {
      const lim = msxPtLimitM(unitM, mCost);
      let n = 0;
      while (n < lim) {
        const r = SUC.spendPts(w, k, 1);
        if (!r.out.ok) break;
        w = r.state;
        list.push(k);
        n += 1;
      }
      if (n) {
        setPtWarn('');
        setDraftNow(list);
      }
      return;
    }
    const budget = msxPtLimit(unit);
    let n = 0;
    let spent = 0;
    while (true) {
      if (w.stats[k] >= capK(k)) break;
      const c = SUC.ptsCost(w, k);
      if (spent + c > budget) break;
      const r = SUC.spendPts(w, k, 1);
      if (!r.out.ok) break;
      w = r.state;
      list.push(k);
      spent += c;
      n += 1;
    }
    if (n) {
      setPtWarn('');
      setDraftNow(list);
    } else if (budget !== Infinity && w.pts >= SUC.ptsCost(w, k) && w.stats[k] < capK(k)) setPtWarn(`「${unit}P」では足りないよ(この能力はいま ${SUC.ptsCost(w, k)}点で +1)`);
  };
  const minus = k => {
    const list = draftRef.current.slice();
    if (String(k).startsWith('m:')) {
      const lim = msxPtLimitM(unitM, mCost);
      let n = 0;
      while (n < lim) {
        const i = list.lastIndexOf(k);
        if (i < 0) break;
        list.splice(i, 1);
        n += 1;
      }
      if (n) {
        setPtWarn('');
        setDraftNow(list);
      }
      return;
    }
    const budget = msxPtLimit(unit);
    const costs = [];
    let val = s.stats[k];
    for (const x of list) {
      if (x !== k) continue;
      costs.push(SUC.ptsCost({
        ...s,
        stats: {
          ...s.stats,
          [k]: val
        }
      }, k));
      val += 1;
    }
    let n = 0;
    let back = 0;
    while (costs.length) {
      const c = costs[costs.length - 1];
      if (back + c > budget) break;
      const i = list.lastIndexOf(k);
      if (i < 0) break;
      list.splice(i, 1);
      costs.pop();
      back += c;
      n += 1;
    }
    if (n) {
      setPtWarn('');
      setDraftNow(list);
    } else if (budget !== Infinity && costs.length) setPtWarn(`「${unit}P」では戻せないよ(最後の +1 は ${costs[costs.length - 1]}点ぶん)`);
  };
  const auto = () => {
    let w = replay(draft);
    const list = draft.slice();
    while (w.pts > 0) {
      const k = MSX_STATS.slice().sort((x, y) => w.stats[x] - w.stats[y])[0];
      const r = SUC.spendPts(w, k, 1);
      if (!r.out.ok) break;
      w = r.state;
      list.push(k);
    }
    setDraft(list);
  };
  const autoTop = () => {
    const k0 = ev.top && ev.top[0] || 'pow';
    let w = replay(draft);
    const list = draft.slice();
    while (w.pts > 0) {
      const r = SUC.spendPts(w, k0, 1);
      if (!r.out.ok) break;
      w = r.state;
      list.push(k0);
    }
    setDraft(list);
  };
  const autoBal = () => {
    let w = replay(draft);
    const list = draft.slice();
    let moved = true;
    while (moved && w.pts > 0) {
      moved = false;
      for (const k of MSX_STATS) {
        const r = SUC.spendPts(w, k, 1);
        if (r.out.ok) {
          w = r.state;
          list.push(k);
          moved = true;
        }
      }
    }
    setDraft(list);
  };
  const commit = () => {
    if (!draft.length) return;
    setRun({
      ...run,
      s: ws
    });
    setDraft([]);
    if (returnOnCommit) onClose();
  };
  const used = s.pts - ws.pts;
  const lineOf = SUC.PTS && SUC.PTS.line ? SUC.PTS.line[SUC.periodOf(s.turn).key] : null;
  const own = typeof SUC.techsOf === 'function' ? SUC.techsOf(s.species) : [];
  const techs = typeof SUC.techsOfRun === 'function' ? SUC.techsOfRun(s) : (Array.isArray(s.techs) ? s.techs : []).map(id => own.find(t => t && t.id === id)).filter(Boolean);
  const pk = typeof SUC.peakInfo === 'function' ? SUC.peakInfo(s) : {
    state: null
  };
  const peakSpan = Number.isInteger(pk.from) ? (() => {
    const a = SUC.periodOf(pk.from).name;
    const b = SUC.periodOf(pk.to).name;
    return a === b ? a : `${a}〜${b}`;
  })() : '';
  return React.createElement(React.Fragment, null, React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: "msx-scroll",
    "data-msx-ability": true
  }, React.createElement("div", {
    className: "v-card pk",
    "data-msx-pts": true
  }, React.createElement("div", {
    className: "msx-row",
    style: {
      justifyContent: 'space-between'
    }
  }, React.createElement("b", {
    className: "h2"
  }, "📊 能力ポイント")), React.createElement("div", {
    className: "msx-row",
    style: {
      justifyContent: 'space-around',
      margin: '6px 0'
    }
  }, React.createElement("div", {
    className: "v-num"
  }, React.createElement("small", null, "使う点"), React.createElement("b", {
    style: {
      color: used ? '#fde047' : undefined
    }
  }, used)), React.createElement("div", {
    className: "v-num"
  }, React.createElement("small", null, "残りの点"), React.createElement("b", null, ws.pts))), React.createElement(MsxPtTabs, {
    tab: ptTab,
    setTab: setPtTab
  }), React.createElement(MsxPtUnits, {
    unit: ptTab === 'mastery' ? unitM : unit,
    setUnit: x => {
      if (ptTab === 'mastery') setUnitM(x);else setUnit(x);
      setPtWarn('');
    },
    mastery: ptTab === 'mastery'
  }), ptWarn ? React.createElement("div", {
    className: "msx-note",
    style: {
      color: '#fbbf24'
    },
    "data-msx-pt-warn": true
  }, ptWarn) : null, ptTab === 'mastery' ? React.createElement(MsxMasteryRows, {
    SUC: SUC,
    s: s,
    ws: ws,
    techs: techs,
    addOf: addOf,
    plus: plus,
    minus: minus
  }) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-row msx-pt-bulk",
    style: {
      gap: 6,
      marginBottom: 6
    }
  }, React.createElement("span", {
    style: {
      fontSize: 10,
      color: '#cbd5e1',
      alignSelf: 'center'
    }
  }, "まとめて"), React.createElement("button", {
    type: "button",
    className: "chip msx-ptact",
    disabled: !ws.pts,
    onClick: autoTop
  }, "全部 ", MSX_STAT_NAME[(ev.top || [])[0]] || 'ちから'), React.createElement("button", {
    type: "button",
    className: "chip msx-ptact",
    disabled: !ws.pts,
    onClick: auto
  }, "おまかせで振る"), React.createElement("button", {
    type: "button",
    className: "chip msx-ptact",
    disabled: !ws.pts,
    onClick: autoBal
  }, "バランス")), React.createElement("div", {
    className: "msx-note msx-kp"
  }, "1点で能力 +1", lineOf ? `(${lineOf}を超えた能力は 2点で +1)` : '', "。＋で仮に振って、「決定」で確定する"), MSX_STATS.map(k => {
    const n = addOf(k);
    const cost = SUC.ptsCost(ws, k);
    const over = lineOf != null && ws.stats[k] >= lineOf;
    return React.createElement("div", {
      key: k,
      className: "msx-ab-row",
      "data-msx-pts-row": k
    }, React.createElement("span", {
      className: "n"
    }, MSX_STAT_ICON[k], " ", MSX_STAT_NAME[k], over ? React.createElement("small", {
      className: "sub",
      style: {
        display: 'block',
        fontSize: 10,
        color: '#fbbf24'
      }
    }, "2点で +1") : null), React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 900,
        whiteSpace: 'nowrap'
      }
    }, n ? React.createElement(React.Fragment, null, s.stats[k], " → ", React.createElement("b", {
      style: {
        width: 'auto',
        color: '#fde047'
      }
    }, ws.stats[k]), " ", React.createElement("small", {
      style: {
        color: '#fde047',
        fontSize: 11
      }
    }, "(+", n, ")")) : React.createElement("b", {
      style: {
        width: 'auto'
      }
    }, s.stats[k]), React.createElement("small", {
      "data-msx-cap": k,
      style: {
        fontSize: 10,
        color: capK(k) > 999 ? '#f0abfc' : '#94a3b8',
        marginLeft: 1
      }
    }, "/", capK(k).toLocaleString())), React.createElement(MsxPtBtn, {
      className: "chip sym minus pt44",
      disabled: !n,
      onPress: () => minus(k),
      "aria-label": `${MSX_STAT_NAME[k]}を戻す`
    }), React.createElement(MsxPtBtn, {
      className: "chip on sym plus pt44",
      disabled: ws.pts < cost,
      onPress: () => plus(k),
      "aria-label": `${MSX_STAT_NAME[k]}を上げる`
    }));
  })), React.createElement("div", {
    className: "msx-row",
    style: {
      marginTop: 8,
      gap: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: "chip",
    style: {
      flex: 1,
      minHeight: 44
    },
    disabled: !draft.length,
    onClick: () => setDraft([])
  }, "元に戻す"), React.createElement("button", {
    type: "button",
    className: "chip on",
    style: {
      flex: 2,
      minHeight: 44
    },
    disabled: !draft.length,
    onClick: commit
  }, "決定"))), React.createElement("div", {
    className: "v-card",
    "data-msx-ability-techs": true
  }, React.createElement("div", {
    className: "h2"
  }, "⚔ 覚えている技 ", techs.length), techs.length ? React.createElement("div", null, techs.map(t => onOpenTech ? React.createElement("button", {
    type: "button",
    key: t.id,
    className: "msx-ab-tech",
    style: {
      font: 'inherit',
      color: 'inherit',
      cursor: 'pointer'
    },
    onClick: () => onOpenTech(t.id),
    "data-msx-ab-tech": t.id
  }, t.kind === 'wise' ? '📖' : '🏋️', t.name) : React.createElement("span", {
    key: t.id,
    className: "msx-ab-tech"
  }, t.kind === 'wise' ? '📖' : '🏋️', t.name))) : React.createElement("div", {
    className: "sub"
  }, "まだない"), React.createElement("div", {
    className: "sub",
    style: {
      marginTop: 4
    }
  }, "新しい技は修行で覚える。技の名前を押すと、その技の性能が見られる")), React.createElement("div", {
    className: "v-card"
  }, React.createElement("div", {
    className: "h2"
  }, "🌱 成長の型 ", typeof MASMON_CALC !== 'undefined' ? MASMON_CALC.typeOf(s.type).name : '—'), React.createElement("div", {
    className: "sub"
  }, pk.state === 'in' ? `ピーク中(あと${pk.left}ターン)。トレーニングがよく伸びる` : pk.state === 'soon' ? `あと${pk.in}ターンでピーク(伸びどき)が始まる` : peakSpan ? `伸びどき: ${peakSpan}` : '')), React.createElement("div", {
    className: "v-card"
  }, React.createElement("div", {
    className: "h2"
  }, "🤝 忠誠度 ", SUC.loyalOf(s), React.createElement("span", {
    className: "sub"
  }, "(甘え度 ", s.ama, "+恐れ度 ", s.fear, ")")), React.createElement("div", {
    className: "sub"
  }, "方針: ", MSX_POLICY_SCALE[Math.max(-3, Math.min(3, s.pol || 0)) + 3], "・人気 ", s.pop, "・Lv ", s.lv), msxLwList(s).length ? React.createElement("div", {
    className: "v-lwl",
    "data-msx-ability-lw": true
  }, React.createElement("div", {
    className: "sub",
    style: {
      marginTop: 4
    }
  }, "最近 甘え度・恐れ度が上がったわけ"), msxLwList(s).slice().reverse().map((x, i) => React.createElement("div", {
    key: i,
    className: "r"
  }, React.createElement("i", null, x.t, "ターン"), React.createElement("span", null, msxLwWhy(x.w, true)), React.createElement("b", null, msxLwAmt(x))))) : null), s.omen || s.awake ? React.createElement("div", {
    className: "v-card",
    "data-msx-yosu": true
  }, React.createElement("div", {
    className: "h2"
  }, "🔎 様子"), s.omen ? React.createElement("div", {
    className: "sub"
  }, "様子: ", React.createElement("b", {
    style: {
      color: '#fde047'
    }
  }, "なにか起きそう"), "(体がうっすら", s.omen.k === 2 ? '虹色に' : '', "光っている)") : null, s.awake ? React.createElement("div", {
    className: "sub"
  }, s.awake >= 2 ? '🌈 超覚醒している(全能力 +70・レアキラ)' : '✨ 覚醒している(全能力 +30・キラ)') : null) : null, React.createElement("div", {
    className: "v-card",
    "data-msx-ability-bond": true
  }, React.createElement("div", {
    className: "h2"
  }, "編成の親密度", React.createElement("span", {
    className: "sub"
  }, "(80で友情タッグ)")), s.team.map((m, i) => React.createElement("div", {
    key: i,
    className: "msx-row",
    style: {
      marginTop: 4
    }
  }, React.createElement(MsxPf, {
    m: m,
    bond: s.bond[i],
    tagAt: tagAt,
    cls: "sm"
  }), React.createElement("span", {
    style: {
      flex: 1,
      fontSize: 11,
      fontWeight: 900
    }
  }, msxMemberName(m), React.createElement("small", {
    className: "sub"
  }, m.kind === 'base' ? ' ベースモン' : ` ${m.rank}`, "・得意 ", m.top.map(k => MSX_STAT_NAME[k]).join('・'))), React.createElement("b", null, s.bond[i]))), React.createElement("div", {
    className: "msx-row",
    style: {
      marginTop: 4
    }
  }, React.createElement(MsxPf, {
    aid: s.aid,
    bond: s.aidBond,
    tagAt: tagAt,
    cls: "sm"
  }), React.createElement("span", {
    style: {
      flex: 1,
      fontSize: 11,
      fontWeight: 900
    }
  }, msxAidName(s.aid), React.createElement("small", {
    className: "sub"
  }, " 助手")), React.createElement("b", null, s.aidBond)))));
}
const MSX_LOOK = Object.freeze({
  safe: '',
  good: '🙂 いけそう',
  even: '🤔 五分五分',
  risky: '😰 ちょっとあぶない'
});
const msxEvGuests = (s, evId, met) => {
  const calls = typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS ? ASSISTANT_PEER_CALLS : {};
  const h = t => {
    let x = 2166136261;
    for (let i = 0; i < t.length; i++) {
      x ^= t.charCodeAt(i);
      x = Math.imul(x, 16777619);
    }
    return x >>> 0;
  };
  return (Array.isArray(met) ? met : []).filter((id, i, a) => typeof id === 'string' && id !== s.aid && a.indexOf(id) === i && calls[id] && calls[id][s.aid]).map(id => ({
    id,
    k: h(`${s.id}|${evId}|${id}`)
  })).sort((a, b) => a.k - b.k || (a.id < b.id ? -1 : 1)).slice(0, 2).map(x => x.id);
};
const msxPeerCall = (from, to) => {
  const t = typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS && ASSISTANT_PEER_CALLS[from] ? ASSISTANT_PEER_CALLS[from][to] : '';
  return typeof t === 'string' ? t.replace(/[(（].*$/, '').trim() : '';
};
function MsxPlayMergeRow({
  pp,
  s
}) {
  const sg = n => n > 0 ? `+${n}` : `−${Math.abs(n)}`;
  const hp = Math.round(s.hp - pp.hp0);
  const st = Math.round(s.stress - pp.st0);
  const am = Number.isFinite(pp.ama0) ? Math.round((Number(s.ama) || 0) - pp.ama0) : 0;
  const ly = Number.isFinite(pp.loy0) ? Math.round(msxLoyalOf(s) - pp.loy0) : 0;
  return React.createElement("div", {
    className: "msx-pm1",
    "data-msx-play-merge": true
  }, React.createElement("span", null, "🎈 遊び"), hp ? React.createElement("span", null, "❤️ 体力 ", React.createElement("b", {
    className: hp > 0 ? 'pu' : 'pn'
  }, sg(hp))) : null, st ? React.createElement("span", null, "💢 ストレス ", React.createElement("b", {
    className: st < 0 ? 'pg' : 'pn'
  }, sg(st))) : null, am ? React.createElement("span", null, "🍬 甘え ", React.createElement("b", {
    className: "pu"
  }, sg(am))) : null, ly ? React.createElement("span", null, "🤝 忠誠 ", React.createElement("b", {
    className: ly > 0 ? 'pu' : 'pn'
  }, sg(ly))) : null);
}
function MsxStoryReader({
  run,
  head,
  who,
  lines,
  start,
  actions,
  onNext,
  onPause
}) {
  const {
    aid,
    turn
  } = run.s;
  const {
    ep,
    picked
  } = run.out;
  const [index, setIndex] = useState(start);
  const [art, setArt] = useState(false);
  const line = lines[index];
  const last = index >= lines.length - 1;
  const asking = !picked && ep !== 4 && ep !== 'special';
  const speaker = who(line);
  const expr = lines.slice(0, index + 1).reverse().find(l => l.e && l.who === aid);
  const ex = expr ? expr.e : 'normal';
  const figure = typeof msxArcFullBody === 'function' ? msxArcFullBody(aid, ex) : msxBody(aid, ex);
  const [place, bg, light] = msxStoryPlace(aid, ep, index, turn);
  msxUseScene(msxStoryMusic(aid, ep, index));
  const move = to => {
    if (to > index && typeof SuccessSound !== 'undefined') {
      if (aid === 'mua' && ep === 3 && to === 1) SuccessSound.sfx('sparkle');
      if (aid === 'atsu' && ep === 1 && to === 2) SuccessSound.sfx('step');
    }
    setIndex(to);
  };
  return React.createElement("div", {
    className: `msx-reader${art ? ' art' : ''}`,
    "data-msx-reader": true
  }, React.createElement(MsxHd, {
    back: "中断",
    onBack: onPause,
    title: React.createElement("span", {
      "data-msx-ev-title": true
    }, head),
    right: React.createElement("button", {
      type: "button",
      "data-msx-art": true,
      "aria-pressed": art,
      onClick: () => setArt(!art)
    }, art ? '文を戻す' : '絵だけ')
  }), React.createElement("div", {
    className: "mr-stage"
  }, React.createElement("div", {
    className: "mr-art"
  }, React.createElement("img", {
    className: "mr-back",
    src: bg,
    alt: ""
  }), light ? React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      background: light
    }
  }) : null, React.createElement(MsxMonArt, {
    run: run,
    className: "mr-mon",
    noPeak: true
  }), React.createElement("img", {
    className: "mr-aid",
    src: figure,
    alt: msxAidName(aid),
    "data-msx-expression": ex
  }), !art && place ? React.createElement("b", {
    className: "mr-place"
  }, place) : null), !art ? React.createElement("div", {
    className: "mr-page"
  }, React.createElement("div", {
    className: "mr-scroll",
    key: index
  }, React.createElement("div", {
    className: "mr-talk",
    "aria-live": "polite",
    "aria-atomic": "true"
  }, React.createElement("div", {
    className: "mr-name"
  }, speaker || place || head, React.createElement("small", null, index + 1, " / ", Math.max(1, lines.length))), React.createElement("div", {
    "data-msx-line": true
  }, line.t)), last && picked ? actions : null, last && asking ? React.createElement(React.Fragment, null, ep === 3 ? React.createElement("div", {
    className: "mr-warn",
    "data-msx-story-choice": true
  }, "この選択で第4話の結末が変わります") : null, actions) : null), React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    "data-msx-prev": true,
    disabled: !index,
    onClick: () => move(index - 1)
  }, "← 前へ"), last && asking ? React.createElement("b", null, "返事を選んでね") : React.createElement("button", {
    type: "button",
    "data-msx-next": true,
    className: "go",
    onClick: () => last ? onNext() : move(index + 1)
  }, last ? picked || ep === 'special' ? '育成へ' : '続きを見る' : '次へ ▶'))) : null));
}
function msxStoryPlace(aid, ep, index, turn) {
  const home = 'images/success/scenes/home-';
  if (ep === 4) return ['プロ期の大会', 'images/success/arena/arena-hero.png'];
  if (aid === 'mua') {
    if (ep === 1) return ['朝の町', 'images/story-bg/bq0_town_morning.jpg'];
    if (ep === 2) return index === 0 ? ['朝の広場', home + 'summer-day.png'] : ['夕方の芝生', home + 'summer-evening.png'];
    if (ep === 'special') return ['思い出の丘', 'images/story-bg/bq_windmill_hill.jpg', 'linear-gradient(#8b447990,#ff932545,#502c5540)'];
  }
  if (aid === 'kiki' && ep === 1) return ['夜明け前の岩場', 'images/story-bg/bq_great_rock.jpg', 'linear-gradient(#11163bce,#50205473,#1b193992)'];
  if (aid === 'atsu' && ep === 1) return ['誰もいない会場', 'images/success/arena/arena-hero.png'];
  if (aid === 'atsu' && ep === 2 && index > 0 || ep === 'special') return ['夜のひととき', 'images/story-bg/bq2_bg_inn_room_night.jpg'];
  return [null, msxSceneBg(turn).bg];
}
function MsxEvent({
  onPause,
  run,
  setRun,
  v,
  ev,
  ctx,
  bondLv,
  onDone
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const se = msxSuc.script;
  const isStory = run.phase === 'story';
  const o = run.out || {};
  const view = o.ev || null;
  const pp = !isStory && o.playPre && Number.isFinite(o.playPre.hp0) ? o.playPre : null;
  const ppLand = !!pp && (msxLayout() === 'land' || typeof window !== 'undefined' && window.innerHeight < 640);
  const seenId = isStory ? `story.${s.aid}.${o.ep === 'special' ? 'special' : `ep${o.ep}`}` : view ? view.id : null;
  const [info, setInfo] = useState(null);
  const locked = React.useRef(false);
  const [retry, setRetry] = useState(0);
  const [waiting, setWaiting] = useState(isStory);
  const storyEnd = isStory && o.ep === 4 && o.picked ? s.storyEnd : null;
  const ready = !isStory || !!(se && se.ready(s.aid));
  useEffect(() => {
    if (!ready) {
      let alive = true;
      msxScriptLoad(s.aid).then(() => {
        if (alive) setWaiting(false);
      });
      return () => {
        alive = false;
      };
    }
    if (seenId && typeof msxSeenMark === 'function') msxSeenMark(seenId, null, storyEnd);
  }, [ready, s.aid, seenId, storyEnd, retry]);
  const isUniq = !isStory && !!view && view.kind === 'uniq';
  const scene = isStory ? se && se.SCENE ? se.SCENE.story(s.aid, o.ep) : `scn.${s.aid}.ep${o.ep}` : view && view.lines;
  const giftItem = view && view.item ? msxItemView(view.item) : null;
  const gotGift = giftItem && s.ev && s.ev.flags && s.ev.flags[`gift_${view.id === 'ev.team.kin' ? 'kin' : 'find'}`] === s.turn;
  const c2 = {
    ...ctx,
    bond: bondLv,
    cheer: view && view.cheerName,
    cheer2: view && view.cheer2Name,
    train: view && view.train ? MSX_STAT_NAME[view.train] : undefined,
    item: giftItem ? giftItem.name : undefined
  };
  const evOf = sc => {
    try {
      return se && typeof se.event === 'function' && sc ? se.event(sc, c2) : null;
    } catch (e) {
      return null;
    }
  };
  const main0 = evOf(scene) || {
    lines: [],
    choices: [],
    after: [],
    head: null,
    label: ''
  };
  const picked = o.picked || null;
  const guests = !isStory && view && view.party ? msxEvGuests(s, view.id, typeof msxMetAidsNow !== 'undefined' ? msxMetAidsNow : []) : [];
  const guestLines = guests.map(g => {
    try {
      return se && typeof se.say === 'function' ? se.say(`${view.id}.guest`, {
        ...c2,
        bond: undefined,
        peer: msxPeerCall(g, s.aid)
      }, {
        who: g
      }) : null;
    } catch (e) {
      return null;
    }
  }).filter(Boolean);
  const partyNarr = guestLines.length ? (evOf(`${view.id}.party`) || {
    lines: []
  }).lines.filter(l => l.who === 'narr') : [];
  const main = guestLines.length && partyNarr.length ? {
    ...main0,
    lines: [...partyNarr, ...guestLines, ...main0.lines.filter(l => l.who !== 'narr')]
  } : main0;
  const santa = !isStory && !!view && /^ev\.season\.xmas[123]$/.test(view.id);
  const choices = isStory ? main.choices : view && view.choices ? view.choices.map(ch => ({
    ...ch,
    t: (main.choices.find(x => x.c === ch.c) || {}).t || ch.c
  })) : [];
  const choose = c => {
    if (isStory) {
      if (locked.current || picked) return;
      locked.current = true;
      const r = SUC.storyStep(s, c);
      if (!r.out || !r.out.ok) {
        onDone(run);
        return;
      }
      if (choices.length && typeof msxSeenMark === 'function') msxSeenMark(seenId, c);
      if (s.aid === 'kiki' && r.out.ep === 1 && typeof SuccessSound !== 'undefined') SuccessSound.sfx('hit');
      if (r.out.ep === 'special') {
        onDone({
          ...run,
          s: r.state
        });
        return;
      }
      const tail = r.out.ep === 4 && r.out.end ? `${scene}.${r.out.end}` : `${scene}.${c}`;
      setRun({
        ...run,
        s: r.state,
        out: {
          ...o,
          picked: {
            scenes: [tail],
            before: s.stats,
            delta: r.out.delta || null,
            branch: !!r.out.branch,
            ...(r.out.ax3 || r.out.ax3End ? {
              ax3: 1,
              axc: c,
              ...(r.out.ax3End ? {
                ax3End: r.out.ax3End
              } : {})
            } : {}),
            ...(s.ar3 === 1 ? {
              arc: c
            } : {}),
            hp0: s.hp,
            st0: s.stress,
            ...gfxSnap(s)
          }
        }
      });
      return;
    }
    if (seenId && c && typeof msxSeenMark === 'function') msxSeenMark(seenId, c);
    const r = SUC.events.pick(s, c);
    if (!r.out || !r.out.ok) return;
    setRun({
      ...run,
      s: r.state,
      out: {
        ...o,
        picked: {
          scenes: [r.out.next || (view && view.id ? `${view.id}.res` : null), r.out.scene].filter(Boolean),
          before: s.stats,
          hp0: pp ? pp.hp0 : s.hp,
          st0: pp ? pp.st0 : s.stress,
          ...gfxSnap(s),
          ...(pp && Number.isFinite(pp.ama0) ? {
            ama0: pp.ama0,
            ...(Number.isFinite(pp.loy0) ? {
              loy0: pp.loy0
            } : {})
          } : {}),
          res: r.out.res,
          delta: r.out.delta || null,
          apt: r.out.delta && r.out.delta.apt ? r.out.delta.apt : null
        }
      }
    });
  };
  const ups = {};
  if (picked && picked.before) MSX_STATS.forEach(k => {
    const d = s.stats[k] - picked.before[k];
    if (d) ups[k] = d;
  });
  const afterScenes = picked ? guestLines.length && view && view.id === 'ev.season.xmas3' ? [`${view.id}.partyres`, ...picked.scenes] : picked.scenes : [];
  const afterLines = picked ? afterScenes.flatMap(sc => (evOf(sc) || {
    lines: []
  }).lines.concat((evOf(sc) || {
    after: []
  }).after)) : [];
  const shown = (picked && (afterLines.length || !(view && view.watch)) ? afterLines : main.lines).slice(0, 4);
  const head = isStory ? `${msxAidName(s.aid)}のお話 ${o.ep === 'special' ? '特別な1話' : `第${o.ep}話`}` : isUniq ? `${msxAidName(s.aid)}の${view.title ? `「${view.title}」` : 'お話'}` : view && view.id === 'ev.self.anniv' ? '初めての育成記念日' : pp ? '🎈 遊びのイベント' : view && view.head || main.label || '育成イベント';
  const cheerIdx = view && Number.isInteger(view.cheer) ? view.cheer : null;
  const who = l => l.who === 'narr' ? null : l.who === 'issa' ? 'イッサ博士' : l.who === 'mon' ? run.nick : msxAidName(l.who);
  const actions = picked ? React.createElement(React.Fragment, null, ppLand ? React.createElement(MsxPlayMergeRow, {
    pp: pp,
    s: s
  }) : null, pp && !ppLand && typeof MsxGaugeFx === 'function' ? React.createElement(MsxGaugeFx, {
    key: `gfx-${s.turn}-${picked.scenes.join('|')}`,
    items: msxGfxItemsOf(picked, s)
  }) : null, Object.keys(ups).length ? React.createElement(MsxStRow, {
    who: s,
    stats: s.stats,
    ups: ups
  }) : null, (!pp || ppLand) && typeof MsxGaugeFx === 'function' ? React.createElement(MsxGaugeFx, {
    key: `gfx-${s.turn}-${picked.scenes.join('|')}`,
    items: msxGfxItemsOf(picked, s).filter(x => !ppLand || x.k !== 'hp' && x.k !== 'stress' && x.k !== 'ama' && x.k !== 'loyal')
  }) : null, typeof MsxEvResult === 'function' && (!isStory || picked.delta) ? React.createElement(MsxEvResult, {
    delta: picked.delta,
    hasStats: Object.keys(ups).length > 0,
    skip: typeof MsxGaugeFx === 'function' ? msxGfxItemsOf(picked, s).filter(x => Math.round(x.from) !== Math.round(x.to)).map(x => x.k) : null
  }) : null, isStory && Number.isInteger(o.ep) && o.ep < 4 && SUC.ASTORY && SUC.ASTORY.eps[o.ep] ? React.createElement(MsxEvNext, {
    text: `第${o.ep + 1}話は ${Math.max(SUC.ASTORY.eps[o.ep].turn, s.turn + 1)}ターン目`
  }) : null, isStory && picked.ax3 && typeof MsxAxStory === 'function' ? React.createElement(MsxAxStory, {
    s: s,
    picked: picked,
    ep: o.ep,
    ctx: ctx
  }) : null, isStory && s.ar3 === 1 && typeof MsxArrStory === 'function' ? React.createElement(MsxArrStory, {
    s: s,
    picked: picked,
    ep: o.ep,
    ctx: ctx
  }) : null, isStory && picked.branch ? React.createElement("div", {
    className: "v-log",
    "data-msx-story-branch": true
  }, "🔀 この選び方で、", React.createElement("b", {
    className: "ga"
  }, "最後のお話(第4話)の結末"), "が変わる") : null, gotGift ? React.createElement("div", {
    className: "v-log",
    "data-msx-ev-gift": true
  }, msxItemIco(giftItem), " ", React.createElement("b", {
    className: "gu"
  }, giftItem.name), " を手に入れた!(🎒持ち物に入った)", React.createElement("br", null), React.createElement("small", null, giftItem.desc)) : null, picked.apt ? React.createElement("div", {
    className: "v-log",
    "data-msx-ev-apt": true
  }, "📏 「", ['零', '近', '中', '遠'][picked.apt.dist], "」の間合い適性が ", React.createElement("b", {
    className: "ga"
  }, picked.apt.from, " → ", picked.apt.grade), " に上がった!") : null) : choices.length ? React.createElement("div", {
    className: "v-opts"
  }, choices.map(ch => typeof MsxChoiceInfo === 'function' && seenId ? React.createElement(React.Fragment, {
    key: ch.c
  }, React.createElement("div", {
    className: "msx-optrow"
  }, React.createElement("button", {
    type: "button",
    className: "v-opt",
    disabled: ch.ok === false,
    onClick: () => choose(ch.c)
  }, React.createElement("span", {
    style: JA_LABEL_STYLE
  }, jaWrap(ch.t)), ch.ok === false && ch.need ? React.createElement("small", {
    "data-msx-ch-need": true
  }, msxChNeedText(ch.need)) : MSX_LOOK[ch.look] ? React.createElement("small", null, MSX_LOOK[ch.look]) : null), React.createElement("button", {
    type: "button",
    className: `msx-info sym info${info === ch.c ? ' on' : ''}`,
    "aria-label": "詳細",
    onClick: () => setInfo(info === ch.c ? null : ch.c),
    "data-msx-info": ch.c
  })), React.createElement(MsxChoiceInfo, {
    evId: seenId,
    c: ch.c,
    open: info === ch.c
  })) : React.createElement("button", {
    type: "button",
    key: ch.c,
    className: "v-opt",
    disabled: ch.ok === false,
    onClick: () => choose(ch.c)
  }, React.createElement("span", {
    style: JA_LABEL_STYLE
  }, jaWrap(ch.t)), ch.ok === false && ch.need ? React.createElement("small", {
    "data-msx-ch-need": true
  }, msxChNeedText(ch.need)) : MSX_LOOK[ch.look] ? React.createElement("small", null, MSX_LOOK[ch.look]) : null))) : null;
  if (isStory) {
    if (!ready || !main.lines.length || !picked && o.ep !== 4 && o.ep !== 'special' && !choices.length) {
      return React.createElement(React.Fragment, null, React.createElement(MsxHd, {
        back: "中断",
        onBack: onPause,
        title: head
      }), React.createElement("div", {
        className: "v-log",
        role: "status"
      }, !ready && waiting ? 'お話を読み込んでいます…' : 'お話を読み込めませんでした。'), !ready && waiting ? null : React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => {
          setWaiting(true);
          setRetry(n => n + 1);
        }
      }, "もう一度読み込む")));
    }
    const lines = picked ? [...main.lines, ...afterLines, ...main.after] : main.lines;
    const start = picked ? Math.min(main.lines.length, Math.max(0, lines.length - 1)) : 0;
    return React.createElement(MsxStoryReader, {
      key: `${seenId}-${!!picked}`,
      run: run,
      head: head,
      who: who,
      lines: lines,
      start: start,
      actions: actions,
      onPause: onPause,
      onNext: () => picked ? onDone(run) : choose('a')
    });
  }
  return React.createElement(React.Fragment, null, picked && Number.isFinite(picked.hp0) ? React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev,
    hpFrom: picked.hp0,
    stFrom: picked.st0,
    gainTag: typeof MsxGaugeFx !== 'function'
  }) : pp ? React.createElement(MsxBand, {
    s: {
      ...s,
      hp: pp.hp0,
      stress: pp.st0
    },
    v: v,
    ev: ev
  }) : React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: "v-scene",
    style: {
      flex: '1 1 0'
    }
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "gr",
    style: {
      left: '30%',
      bottom: 'calc(30% - 5px)'
    }
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    style: {
      left: '30%',
      bottom: '30%',
      height: '17%'
    },
    live: true
  }), cheerIdx != null && s.team[cheerIdx] ? Array.isArray(s.team[cheerIdx].colors) && s.team[cheerIdx].colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
    baseId: s.team[cheerIdx].species,
    src: msxMonImg(s.team[cheerIdx].species),
    masuColors: s.team[cheerIdx].colors,
    alt: "",
    draggable: false,
    className: "mon",
    style: {
      left: '70%',
      bottom: '30%',
      height: '36%'
    }
  }) : React.createElement("img", {
    className: "mon",
    src: msxMonImg(s.team[cheerIdx].species),
    alt: "",
    style: {
      left: '70%',
      bottom: '30%',
      height: '36%'
    }
  }) : santa ? React.createElement("img", {
    src: typeof msxSantaBody === 'function' ? msxSantaBody(s.aid, 'happy') : msxBody(s.aid, 'happy'),
    alt: "",
    "data-msx-ev-santa": typeof MSX_SANTA_ART_AIDS !== 'undefined' && MSX_SANTA_ART_AIDS.includes(s.aid) ? 'santa' : 'normal',
    style: {
      position: 'absolute',
      right: '-3%',
      bottom: '17%',
      height: '88%',
      width: '56%',
      objectFit: 'contain',
      objectPosition: 'right bottom'
    }
  }) : isUniq || view && view.id === 'ev.self.anniv' ? React.createElement("img", {
    src: msxBody(s.aid, 'happy'),
    alt: "",
    style: {
      position: 'absolute',
      right: '-3%',
      bottom: '17%',
      height: '88%',
      width: '56%',
      objectFit: 'contain',
      objectPosition: 'right bottom'
    }
  }) : null, view && view.id === 'ev.self.peakin' && !picked ? React.createElement("div", {
    className: "msx-peak-card msx-pop",
    "data-msx-peak-start": true
  }, "🔥 ピークが始まった!") : null, (() => {
    const an = msxAidName(s.aid);
    if (isUniq) {
      const arc = globalThis.MONHERO_SUCCESS_ARC && globalThis.MONHERO_SUCCESS_ARC.ARC && globalThis.MONHERO_SUCCESS_ARC.ARC[s.aid];
      const n = arc && Array.isArray(arc.uniq) ? arc.uniq.findIndex(u => u.id === view.id) + 1 : 0;
      return React.createElement(MsxEvHead, {
        kind: "days",
        label: `${an}の日々${n > 0 ? ` その${n}` : ''}`,
        title: view.title ? `「${view.title}」` : 'お話'
      });
    }
    const k = view && view.kind === 'team' ? 'team' : view && view.kind === 'cup' ? 'cup' : 'ikusei';
    return React.createElement(MsxEvHead, _extends({
      kind: k,
      title: head
    }, pp ? {
      label: head
    } : {}));
  })(), React.createElement("div", _extends({
    className: "v-talk"
  }, guestLines.length ? {
    'data-msx-ev-guests': guests.join(' ')
  } : {}), shown.length ? shown.map((l, i) => React.createElement("div", {
    key: i
  }, who(l) ? React.createElement("span", {
    className: "who"
  }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)) : React.createElement("div", null, picked ? '…' : 'なにか起きそうだ…'))), actions, picked || !choices.length ? React.createElement("div", {
    className: "v-ft",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => picked ? onDone(run) : choose(null)
  }, "次へ ▶")) : null);
}
