const CARD_REG_STYLES = Object.freeze([{
  id: 'attack',
  icon: '⚔️',
  name: 'どんどん攻める',
  desc: '倒せる相手から倒す・ガッツがたまったら大技・ピンチのときだけ守る',
  base: ['tAttack', 'tRush', 'tBalance'],
  mons: [['ko', 'atk'], ['myGuts.5', 'cost.大技(4以上)'], ['foeLife.50', 'atk'], ['myGuts.3', 'cost.大技(4以上)'], ['selfLife.30', 'guardDie'], ['foeLife.30', 'atk'], ['any', 'atk'], ['incoming.7', 'guard'], ['turnLe.3', 'atk']],
  breeder: [['any', 'save'], ['foeAlive.3', 'fieldCard']]
}, {
  id: 'guard',
  icon: '🛡️',
  name: '守りを固める',
  desc: '守りのカードを残して堅く守り、相手が弱ったら倒しに行く',
  base: ['tGuard', 'tSteady', 'tBalance'],
  mons: [['selfLife.50', 'guard'], ['ko', 'atk'], ['any', 'guard'], ['incoming.5', 'guard'], ['foeLife.50', 'atk'], ['foeLife.30', 'atk'], ['myGuts.3', 'cost.大技(4以上)'], ['selfLife.30', 'guardDie']],
  breeder: [['any', 'keepGuard'], ['any', 'save']]
}, {
  id: 'save',
  icon: '🔋',
  name: 'ためて大技',
  desc: 'はじめはガッツをため、たまったら大技で一気に削る',
  base: ['tSave', 'tBig', 'tBalance'],
  mons: [['myGuts.5', 'cost.大技(4以上)'], ['myGuts.3', 'cost.大技(4以上)'], ['ko', 'atk'], ['selfLife.30', 'guardDie'], ['foeLife.50', 'atk'], ['any', 'guard']],
  breeder: [['turnLe.3', 'save'], ['any', 'save']]
}, {
  id: 'disrupt',
  icon: '🌀',
  name: '相手を崩す',
  desc: '相手の手札とガッツを減らしてから攻める',
  base: ['tDisrupt', 'tJam', 'tBalance'],
  mons: [['foeHandGe.4', 'disrupt.手札を捨てさせる'], ['foeGutsGe.4', 'disrupt.ガッツを減らす'], ['ko', 'atk'], ['foeLife.50', 'atk'], ['myGuts.3', 'cost.大技(4以上)'], ['any', 'atk']],
  breeder: [['any', 'save']]
}]);
const CARD_REG_COMBOS = Object.freeze([{
  sec: 'おすすめ',
  icon: '🗡️',
  name: '倒せる相手を倒しに行く',
  c: 'ko',
  a: 'atk',
  where: 'mon'
}, {
  sec: 'おすすめ',
  icon: '💥',
  name: 'ためたら大技',
  c: 'myGuts.5',
  a: 'cost.大技(4以上)',
  where: 'mon'
}, {
  sec: 'おすすめ',
  icon: '🛡️',
  name: 'ピンチなら守る',
  c: 'selfLife.30',
  a: 'guard',
  where: 'mon'
}, {
  sec: 'おすすめ',
  icon: '🌊',
  name: '3体いたら全体攻撃',
  c: 'foeAlive.3',
  a: 'reach.全体攻撃',
  where: 'mon'
}, {
  sec: '攻める',
  icon: '⚔️',
  name: '弱った相手を狙う',
  c: 'foeLife.50',
  a: 'atk',
  where: 'mon'
}, {
  sec: '攻める',
  icon: '🎯',
  name: '最後の1体を倒す',
  c: 'foeAlive.1',
  a: 'atk',
  where: 'mon'
}, {
  sec: '攻める',
  icon: '💨',
  name: '初めから攻める',
  c: 'turnLe.3',
  a: 'atk',
  where: 'mon'
}, {
  sec: '攻める',
  icon: '🔥',
  name: '弱った相手に大技',
  c: 'foeLife.30',
  a: 'cost.大技(4以上)',
  where: 'mon'
}, {
  sec: '攻める',
  icon: '✨',
  name: '回避されない技で攻める',
  c: 'any',
  a: 'eff.回避されない',
  where: 'mon'
}, {
  sec: '守る',
  icon: '🧱',
  name: '大きい攻撃だけ守る',
  c: 'any',
  a: 'guardOver.5',
  where: 'mon'
}, {
  sec: '守る',
  icon: '🙏',
  name: '倒されそうなときだけ守る',
  c: 'any',
  a: 'guardDie',
  where: 'mon'
}, {
  sec: '守る',
  icon: '💨',
  name: '守るときは回避を先に',
  c: 'any',
  a: 'guardFirst.回避',
  where: 'mon'
}, {
  sec: '守る',
  icon: '🧊',
  name: '守るときは防御を先に',
  c: 'any',
  a: 'guardFirst.防御',
  where: 'mon'
}, {
  sec: '崩す',
  icon: '🃏',
  name: '手札の多い相手を崩す',
  c: 'foeHandGe.4',
  a: 'disrupt.手札を捨てさせる',
  where: 'mon'
}, {
  sec: '崩す',
  icon: '🔻',
  name: 'ガッツの多い相手を崩す',
  c: 'foeGutsGe.4',
  a: 'disrupt.ガッツを減らす',
  where: 'mon'
}, {
  sec: 'ブリーダー',
  icon: '🔋',
  name: 'ガッツをためる',
  c: 'any',
  a: 'save',
  where: 'breeder'
}, {
  sec: 'ブリーダー',
  icon: '⏳',
  name: '初めのうちはためる',
  c: 'turnLe.3',
  a: 'save',
  where: 'breeder'
}, {
  sec: 'ブリーダー',
  icon: '🛡️',
  name: '守りのカードはガッツにしない',
  c: 'any',
  a: 'keepGuard',
  where: 'breeder'
}, {
  sec: 'ブリーダー',
  icon: '🌐',
  name: '相手が3体なら全体カード',
  c: 'foeAlive.3',
  a: 'fieldCard',
  where: 'breeder'
}, {
  sec: 'ブリーダー',
  icon: '💚',
  name: 'ピンチなら回復',
  c: 'myLife.50',
  a: 'bEff.回復する',
  where: 'breeder'
}]);
const cardRegRowText = row => {
  const combo = CARD_REG_COMBOS.find(x => x.c === row.c && x.a === row.a);
  if (combo) return `${combo.icon} ${combo.name}`;
  const c = cardTacticOf(row.c),
    a = cardTacticOf(row.a);
  if (row.c === 'any') return `いつでも → ${a ? a.line || a.name : '?'}`;
  return `${c ? c.line || c.name : '?'} → ${a ? a.line || a.name : '?'}`;
};
const cardRegSmartNextText = (frames, lv) => {
  const f = cardTacticNormalizeFrames(frames);
  const base = f.base.filter(Boolean).length;
  const rows = cardTacticCountedRows(f);
  const now = cardTacticSmartLevel(f);
  if (now === 'legend') return '1番上の LEGEND です。';
  const next = CARD_TACTIC_SMART[CARD_TACTIC_SMART.indexOf(now) + 1];
  const label = CARD_SHARE_SMART_LABEL[next];
  if (next === 'master') return `次の ${label} まで: 基本カードをあと${2 - base}枚、または、ちゃんと効く戦術カードをあと${Math.max(1, 4 - rows)}枚。`;
  const needRows = {
    grandmaster: 6,
    hell: 9,
    legend: 10
  }[next];
  const needBase = next === 'legend' ? 3 : 2;
  const needs = [];
  if (base < needBase) needs.push(`基本カードをあと${needBase - base}枚`);
  if (rows < needRows) needs.push(`ちゃんと効く戦術カードをあと${needRows - rows}枚`);
  const opened = cardLevelFrames(lv).base || 1;
  const locked = CARD_LEVEL_FRAMES.filter(x => x.base && x.base > opened && x.base <= needBase).map(x => `${x.base}枚目はカードランク${x.at}`);
  const rank = base < needBase && locked.length ? `(基本カードの${locked.join('、')}でセットできるようになります)` : '';
  return `次の ${label} まで: ${needs.join('と')}。${rank}`;
};
const cardRegApplyStyle = (style, tactics, open) => {
  const owns = id => cardTacticsOwns(tactics, id);
  const cands = list => list.filter(([c, a]) => owns(c) && owns(a)).map(([c, a]) => ({
    c,
    a,
    on: true
  }));
  const monC = cands(style.mons);
  const mons = [[], [], []];
  for (let j = 0; j < open.mon; j++) for (let i = 0; i < 3; i++) {
    const x = monC[j * 3 + i];
    if (x) mons[i].push(x);
  }
  const base = style.base.find(owns) || 'tBalance';
  return cardTacticNormalizeFrames({
    base: [base, null, null],
    breeder: cands(style.breeder).slice(0, open.breeder),
    mons
  });
};
const cardRegAutoAces = (db, deck) => {
  const seen = new Set();
  return (deck ? deck.cards : []).map(no => cardOf(db, no)).filter(c => c && cardIsAttackKind(c.kind) && !seen.has(c.no) && seen.add(c.no)).sort((x, y) => (y.damage || 0) - (x.damage || 0)).slice(0, CARD_SHARE_ACES_MAX).map(c => c.no);
};
const CardRegSteps = ({
  step
}) => React.createElement("div", {
  "data-card-reg-steps": true,
  className: "mb-2 flex gap-1"
}, [['deck', '1 デッキ'], ['style', '2 戦い方'], ['confirm', '3 登録']].map(([k, l], i) => {
  const idx = ['deck', 'style', 'confirm'].indexOf(step === 'custom' ? 'style' : step);
  return React.createElement("span", {
    key: k,
    className: `flex-1 rounded-full py-1 text-center text-[12px] font-black ${i === idx ? 'bg-amber-400 text-slate-950' : i < idx ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-800 text-slate-400'}`
  }, l);
}));
const CardRegThumbs = ({
  db,
  deck,
  h = 48
}) => React.createElement("span", {
  className: "flex shrink-0"
}, [0, 1, 2].map(i => {
  const m = deck && cardMonsterOf(db, deck.monsters[i]);
  return m ? React.createElement("img", {
    key: i,
    src: CARD_IMG(m.img),
    alt: m.name,
    style: {
      height: h,
      width: Math.round(h * 0.71)
    },
    className: `rounded-[5px] border border-white/70 object-cover ${i ? '-ml-2' : ''}`
  }) : React.createElement("span", {
    key: i,
    style: {
      height: h,
      width: Math.round(h * 0.71)
    },
    className: `block rounded-[5px] bg-slate-700 ${i ? '-ml-2' : ''}`
  });
}));
const CardRegComboSheet = ({
  tactics,
  where,
  title,
  onPick,
  onCustom,
  onClose
}) => {
  const list = CARD_REG_COMBOS.filter(x => x.where === where);
  const secs = [...new Set(list.map(x => x.sec))];
  return React.createElement("div", {
    "data-card-reg-combos": where,
    className: "fixed inset-0 z-[80] flex flex-col bg-slate-950 p-3",
    style: cardSafePad('.75rem')
  }, React.createElement(ScreenHead, {
    title: title,
    accent: "text-amber-200",
    onBack: onClose
  }), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto pb-2"
  }, secs.map(s => React.createElement("div", {
    key: s,
    className: "mb-2"
  }, React.createElement("p", {
    className: "mb-1 text-[12px] font-black text-amber-200"
  }, s), React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, list.filter(x => x.sec === s).map(x => {
    const ok = cardTacticsOwns(tactics, x.c) && cardTacticsOwns(tactics, x.a);
    return React.createElement("button", {
      key: x.name,
      type: "button",
      "data-card-reg-combo": x.name,
      disabled: !ok,
      onClick: () => {
        Audio_.fgSe.tap();
        onPick({
          c: x.c,
          a: x.a,
          on: true
        });
      },
      className: `rounded-xl border-2 p-2 text-left ${ok ? 'border-slate-600 bg-slate-800 active:scale-[.97]' : 'border-slate-800 bg-slate-900 opacity-50'}`
    }, React.createElement("span", {
      className: "block text-[20px] leading-none"
    }, cardIconNode(x.icon, 20)), React.createElement("b", {
      className: "mt-1 block text-[13px] font-black leading-tight text-white",
      style: JA_WRAP_STYLE
    }, x.name), React.createElement("small", {
      className: "block text-[10px] font-bold text-slate-400",
      style: JA_WRAP_STYLE
    }, ok ? `${(cardTacticOf(x.c) || {}).name} ▶ ${(cardTacticOf(x.a) || {}).name}` : 'まだ持っていない戦術カードがいります(マーケットで引けます)'));
  }))))), React.createElement("button", {
    type: "button",
    "data-card-reg-custom": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onCustom();
    },
    className: "mh-button min-h-[48px] w-full rounded-2xl font-black"
  }, "自分で組み合わせる(条件と行動を別々に選ぶ)"));
};
const CardRegSecHead = ({
  n,
  color,
  title,
  count,
  what
}) => React.createElement("div", null, React.createElement("div", {
  className: "flex items-center gap-2"
}, React.createElement("span", {
  className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[15px] font-black text-slate-950",
  style: {
    background: color
  }
}, n), React.createElement("b", {
  className: "text-[15px] font-black text-white"
}, title), React.createElement("span", {
  className: "ml-auto shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black text-white"
}, count)), React.createElement("p", {
  className: "mt-1 text-[11px] font-bold leading-snug text-slate-300",
  style: JA_WRAP_STYLE
}, jaWrap(what)));
const CARD_REG_WHEN = Object.freeze({
  attack: '攻撃のときに見る',
  guard: '攻撃を受けたときだけ見る',
  guts: 'ガッツを置くときに見る',
  all: ''
});
const CardRegRows = ({
  rows,
  why = [],
  onRows,
  baseName = '',
  rest = ''
}) => React.createElement("div", {
  className: "mt-1.5"
}, rows.map((r, i) => {
  const c = cardTacticOf(r.c),
    a = cardTacticOf(r.a);
  const combo = CARD_REG_COMBOS.find(x => x.c === r.c && x.a === r.a);
  const when = a ? CARD_REG_WHEN[a.phase] || '' : '';
  return React.createElement("div", {
    key: i
  }, i > 0 && React.createElement("p", {
    "data-card-reg-next-row": true,
    className: "py-0.5 text-center text-[10px] font-black text-slate-400"
  }, "↓ 当てはまらなければ、次へ"), React.createElement("div", {
    "data-card-reg-row": i,
    className: "rounded-xl border border-white/10 bg-slate-800 px-2 py-1.5"
  }, React.createElement("div", {
    className: "flex items-start gap-1.5"
  }, React.createElement("span", {
    className: "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-950 text-[11px] font-black text-amber-200"
  }, i + 1), React.createElement("div", {
    className: "min-w-0 flex-1 space-y-1"
  }, combo && React.createElement("small", {
    "data-card-reg-row-combo": true,
    className: "block text-[10px] font-black text-amber-200"
  }, cardIconNode(combo.icon, 12), " ", combo.name), React.createElement("div", {
    "data-card-reg-row-if": true,
    className: "flex items-center gap-1.5"
  }, React.createElement("span", {
    className: "w-[34px] shrink-0 text-[11px] font-black text-sky-300"
  }, "もし"), React.createElement("span", {
    className: "min-w-0 flex-1 rounded-lg bg-blue-700 px-2 py-1 text-[12px] font-black leading-snug text-white",
    style: JA_WRAP_STYLE
  }, r.c === 'any' ? 'いつでも' : c ? c.line || c.name : '?')), React.createElement("div", {
    "data-card-reg-row-then": true,
    className: "flex items-center gap-1.5"
  }, React.createElement("span", {
    className: "w-[34px] shrink-0 text-[11px] font-black text-rose-300"
  }, "なら→"), React.createElement("span", {
    className: "min-w-0 flex-1 rounded-lg bg-red-700 px-2 py-1 text-[12px] font-black leading-snug text-white",
    style: JA_WRAP_STYLE
  }, a ? a.line || a.name : '?')), when && React.createElement("small", {
    "data-card-reg-row-when": true,
    className: "block pl-[40px] text-[10px] font-bold text-slate-400"
  }, `(${when})`)), React.createElement("div", {
    className: "flex shrink-0 flex-col items-center"
  }, React.createElement("button", {
    type: "button",
    "aria-label": "外す",
    "data-card-reg-row-remove": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onRows(rows.filter((_, j) => j !== i));
    },
    className: "px-1 text-[14px] text-slate-400"
  }, "✕"), React.createElement("button", {
    type: "button",
    "aria-label": "上へ",
    disabled: i === 0,
    onClick: () => {
      const x = rows.slice();
      [x[i - 1], x[i]] = [x[i], x[i - 1]];
      onRows(x);
    },
    className: "px-1 text-[12px] text-slate-300 disabled:opacity-20"
  }, "▲"), React.createElement("button", {
    type: "button",
    "aria-label": "下へ",
    disabled: i >= rows.length - 1,
    onClick: () => {
      const x = rows.slice();
      [x[i + 1], x[i]] = [x[i], x[i + 1]];
      onRows(x);
    },
    className: "px-1 text-[12px] text-slate-300 disabled:opacity-20"
  }, "▼"))), why[i] && React.createElement("small", {
    className: "block pl-6 text-[10px] font-bold text-slate-400"
  }, `賢さに数えない(${why[i]})`)));
}), rows.length > 0 && React.createElement(React.Fragment, null, React.createElement("p", {
  className: "py-0.5 text-center text-[10px] font-black text-slate-400",
  style: JA_WRAP_STYLE
}, `↓ どれにも当てはまらなければ${rest}`), React.createElement("div", {
  "data-card-reg-row-base": true,
  className: "rounded-xl border border-amber-500/70 bg-amber-950/60 px-2 py-1.5 text-[12px] font-black text-amber-100"
}, `📘 基本の型${baseName ? `「${baseName}」` : ''}で打つ`)));
const CardRegMonSheet = ({
  db,
  deck,
  k,
  rows,
  max,
  why,
  name,
  counts,
  baseName = '',
  onRows,
  onSwitch,
  onClose,
  onAdd,
  onCopy,
  onAuto
}) => {
  const m = deck && cardMonsterOf(db, deck.monsters[k]);
  return React.createElement("div", {
    "data-card-reg-mon-sheet": k,
    className: "fixed inset-0 z-[78] flex flex-col justify-end bg-black/55",
    style: cardSafePad('0px'),
    onClick: onClose
  }, React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "max-h-[82%] overflow-y-auto rounded-t-3xl border-t-[3px] border-sky-400 bg-slate-950 p-3",
    style: {
      paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2.5"
  }, m && React.createElement("img", {
    src: CARD_IMG(m.img),
    alt: "",
    className: "aspect-[5/7] w-[52px] rounded-[8px] border-2 border-sky-400 object-cover"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[18px] font-black text-white"
  }, `${name(k)}の戦い方`), React.createElement("small", {
    className: "block text-[11px] font-bold text-sky-200"
  }, "上から順に見て、", React.createElement("u", null, "最初に当てはまった1つ"), "だけを使います"), React.createElement("span", {
    className: "mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black text-white"
  }, `${rows.length}枚 / 入れられる ${max}枚`)), React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    "data-card-reg-mon-close": true,
    onClick: onClose,
    className: "self-start px-2 text-[22px] text-slate-400"
  }, "✕")), React.createElement(CardRegRows, {
    rows: rows,
    why: why,
    onRows: onRows,
    baseName: baseName,
    rest: "(攻撃のときは、ほかのモンスター・ブリーダーの手も見てから)"
  }), rows.length < max ? React.createElement("button", {
    type: "button",
    "data-card-reg-add": k,
    onClick: () => {
      Audio_.fgSe.tap();
      onAdd();
    },
    className: "mt-1.5 w-full rounded-xl border-2 border-dashed border-sky-300/70 py-2 text-[12px] font-black text-sky-100"
  }, `＋ ${name(k)}の戦い方を入れる`) : CARD_FRAME_MAX_TEXT('mon', max) && React.createElement("small", {
    className: "mt-1 block text-center text-[10px] font-bold text-slate-400"
  }, CARD_FRAME_MAX_TEXT('mon', max)), React.createElement("p", {
    className: "mt-1.5 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-bold leading-snug text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap('入れると: このモンスターが場面に合った技を出すようになり、賢さが上がります。守るカードは、このモンスターが狙われたときに見ます。')), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-card-reg-mon-copy": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onCopy();
    },
    className: "mh-button min-h-[44px] rounded-xl text-[12px] font-black"
  }, "ほかの2体にも同じ戦い方"), React.createElement("button", {
    type: "button",
    "data-card-reg-mon-auto": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onAuto();
    },
    className: "mh-button mh-button-primary min-h-[44px] rounded-xl text-[12px] font-black"
  }, "おすすめで入れる")), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-1.5"
  }, [0, 1, 2].map(i => React.createElement("button", {
    key: i,
    type: "button",
    "data-card-reg-mon-tab": i,
    onClick: () => {
      Audio_.fgSe.tap();
      onSwitch(i);
    },
    className: `rounded-xl border-2 py-1.5 text-center ${i === k ? 'border-sky-400 bg-sky-900/50' : 'border-white/15 bg-slate-800'}`
  }, React.createElement("b", {
    className: "block truncate px-1 text-[12px] font-black text-white"
  }, name(i)), React.createElement("small", {
    className: "text-[11px] font-black text-emerald-300"
  }, `${counts[i]} / ${max}`))))));
};
const CARD_REG_TRIAL_GAMES = 5;
const CARD_REG_TRIAL_FOES = Object.freeze(['kyuko', 'mua', 'kiki', 'dra', 'atsu']);
const cardRegTrialOne = (db, deck, battle, aces, g) => {
  let s = (g + 1) * 2654435761 + (Date.now() & 0xffff) >>> 0;
  const rand = () => {
    const n = cardRngNext(s);
    s = n.s;
    return n.v;
  };
  const foe = CARD_REG_TRIAL_FOES[g % CARD_REG_TRIAL_FOES.length];
  const foeDeck = cardAiBuildDeck(db, foe, 'master', rand, {
    playerDeck: deck
  });
  const me = {
    ...cardSharePolicy({
      name: deck.name,
      habit: cardShareMainHabit(battle, 'kyuko'),
      aces,
      f: cardTacticPackFrames(battle)
    }, 'master'),
    search: null
  };
  const pols = [me, cardAiPolicy(foe, 'master')];
  let st = cardCreateGame(db, {
    decks: [{
      monsters: deck.monsters.slice(),
      cards: deck.cards.slice()
    }, foeDeck],
    seed: s,
    first: g % 2
  });
  const used = {};
  for (let i = 0; i < 4000 && st.winner === null; i++) {
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    if (typeof cardTacticTakeWhy === 'function') cardTacticTakeWhy();
    const act = cardAiChooseAction(db, st, pols[who], rand);
    if (who === 0 && typeof cardTacticTakeWhy === 'function') {
      const w = cardTacticTakeWhy();
      if (w) {
        const k = `${w.mi === null || w.mi === undefined ? 'b' : w.mi}|${w.c}|${w.a}`;
        used[k] = (used[k] || 0) + 1;
      }
    }
    const next = cardApplyAction(db, st, act);
    if (next) {
      st = next;
      continue;
    }
    const fb = st.pending ? {
      type: 'pass'
    } : st.phase === 'main' ? {
      type: 'endAttacks'
    } : st.phase === 'guts' ? {
      type: 'guts',
      hand: []
    } : null;
    if (!fb) break;
    st = cardApplyAction(db, st, fb) || st;
  }
  return {
    win: st.winner === 0,
    turn: st.turn,
    used,
    foe
  };
};
const CardRegTrialSheet = ({
  db,
  deck,
  battle,
  aces,
  monName,
  onClose
}) => {
  const [res, setRes] = useState([]);
  useEffect(() => {
    let alive = true;
    const run = g => {
      if (!alive || g >= CARD_REG_TRIAL_GAMES) return;
      const r = cardRegTrialOne(db, deck, battle, aces, g);
      if (!alive) return;
      setRes(cur => [...cur, r]);
      setTimeout(() => run(g + 1), 30);
    };
    const t = setTimeout(() => run(0), 60);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);
  const done = res.length >= CARD_REG_TRIAL_GAMES;
  const used = {};
  res.forEach(r => Object.entries(r.used).forEach(([k, n]) => {
    used[k] = (used[k] || 0) + n;
  }));
  const rows = [...[0, 1, 2].flatMap(mi => battle.mons[mi].map(r => ({
    k: `${mi}|${r.c}|${r.a}`,
    by: monName(mi),
    r
  }))), ...battle.breeder.map(r => ({
    k: `b|${r.c}|${r.a}`,
    by: 'ブリーダー',
    r
  }))];
  const seen = new Set();
  const uniq = rows.filter(x => seen.has(x.k) ? false : seen.add(x.k));
  const top = uniq.filter(x => used[x.k] > 0).sort((a, b) => used[b.k] - used[a.k]);
  const zero = uniq.filter(x => !used[x.k]);
  const max = Math.max(1, ...top.map(x => used[x.k]));
  const wins = res.filter(r => r.win).length;
  return React.createElement("div", {
    "data-card-reg-trial": done ? 'done' : 'run',
    className: "fixed inset-0 z-[82] flex flex-col bg-slate-950 p-3",
    style: cardSafePad('.75rem')
  }, React.createElement(ScreenHead, {
    title: "試しに戦わせる",
    accent: "text-violet-200",
    onBack: onClose,
    note: `いまの戦い方で、助手(MASTER)と${CARD_REG_TRIAL_GAMES}戦`
  }), React.createElement("div", {
    className: "min-h-0 flex-1 space-y-2 overflow-y-auto pb-3"
  }, React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} py-2 text-center`
  }, done ? React.createElement("b", {
    "data-card-reg-trial-wins": wins,
    className: "text-[18px] font-black text-amber-200"
  }, `${CARD_REG_TRIAL_GAMES}戦 ${wins}勝`) : React.createElement("b", {
    className: "text-[15px] font-black text-white"
  }, `戦わせています… ${res.length} / ${CARD_REG_TRIAL_GAMES}`), done && React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-400"
  }, `平均 ${Math.round(res.reduce((a, r) => a + r.turn, 0) / res.length)}ターン`)), done && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[13px] font-black text-amber-200"
  }, "よく働いたカード"), !top.length && React.createElement("p", {
    className: "text-[12px] font-bold text-slate-400"
  }, "戦術カードの行で動いたことはありませんでした(どの行にも当てはまらず、基本の型で打っていました)"), top.map((x, i) => React.createElement("div", {
    key: x.k,
    "data-card-reg-trial-row": used[x.k],
    className: "flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-2 py-1.5"
  }, React.createElement("b", {
    className: "w-5 shrink-0 text-center text-[15px] font-black text-amber-200"
  }, i + 1), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "text-[12px] font-black leading-snug text-white",
    style: JA_WRAP_STYLE
  }, cardRegRowText(x.r)), React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, x.by), React.createElement("div", {
    className: "mt-1 h-1.5 overflow-hidden rounded-full bg-slate-700"
  }, React.createElement("i", {
    className: "block h-full bg-amber-300",
    style: {
      width: `${Math.round(used[x.k] / max * 100)}%`
    }
  }))), React.createElement("b", {
    className: "shrink-0 text-[15px] font-black text-amber-200"
  }, `${used[x.k]}回`))), zero.length > 0 && React.createElement("p", {
    className: "pt-1 text-[13px] font-black text-rose-200"
  }, "1度も当てはまらなかったカード"), zero.map(x => React.createElement("div", {
    key: x.k,
    "data-card-reg-trial-zero": true,
    className: "rounded-xl border border-white/10 bg-slate-900/60 px-2 py-1.5 opacity-80"
  }, React.createElement("div", {
    className: "text-[12px] font-black leading-snug text-white",
    style: JA_WRAP_STYLE
  }, cardRegRowText(x.r)), React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, `${x.by} ・ 上の行が先に当てはまっていたか、その場面が来なかった`))), React.createElement("p", {
    className: "text-[11px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('試しの対戦は、ビートP・記録・ランクに数えません。自分で打つ対戦では戦術カードは使われません(ほかのブリーダーがこのデッキと戦うときに使われます)')))), done && React.createElement("button", {
    type: "button",
    "data-card-reg-trial-close": true,
    onClick: onClose,
    className: "mh-button mh-button-primary min-h-[48px] w-full rounded-2xl font-black"
  }, "戦い方に戻る"));
};
const CARD_REG_AUTO_GAMES = 3;
const cardRegAutoPick = (db, deck, tactics, open, lv, aces) => {
  const scores = CARD_REG_STYLES.map((s, si) => {
    const frames = cardRegApplyStyle(s, tactics, open);
    const battle = cardTacticsFramesForBattle({
      ...tactics,
      frames
    }, lv);
    let wins = 0;
    for (let g = 0; g < CARD_REG_AUTO_GAMES; g++) if (cardRegTrialOne(db, deck, battle, aces, si * CARD_REG_AUTO_GAMES + g).win) wins++;
    return {
      s,
      frames,
      wins
    };
  });
  return scores.reduce((best, x) => x.wins > best.wins ? x : best, scores[0]);
};
const CardRegTemplateSheet = ({
  db,
  deck,
  tactics,
  open,
  lv,
  aces,
  monName,
  onPick,
  onClose
}) => {
  const [auto, setAuto] = useState('');
  const runAuto = () => {
    setAuto('run');
    setTimeout(() => {
      const best = cardRegAutoPick(db, deck, tactics, open, lv, aces);
      onPick(best.frames, `おまかせ: 「${best.s.name}」が1番勝ちました(${CARD_REG_AUTO_GAMES}戦 ${best.wins}勝)`);
    }, 60);
  };
  return React.createElement("div", {
    "data-card-reg-templates": true,
    className: "fixed inset-0 z-[82] flex flex-col bg-slate-950 p-3",
    style: cardSafePad('.75rem')
  }, React.createElement(ScreenHead, {
    title: "おすすめの組み方",
    accent: "text-amber-200",
    onBack: onClose,
    note: "選ぶと、3体とブリーダーの戦い方がまとめて入ります(いまの戦い方は置きかわります)"
  }), React.createElement("div", {
    className: "min-h-0 flex-1 space-y-2 overflow-y-auto pb-3"
  }, React.createElement("button", {
    type: "button",
    "data-card-reg-auto": true,
    disabled: auto === 'run',
    onClick: () => {
      Audio_.fgSe.tap();
      runAuto();
    },
    className: "mh-button w-full rounded-2xl border-2 border-dashed border-sky-300 bg-sky-950/60 py-3 text-[14px] font-black text-sky-50 disabled:opacity-60",
    style: JA_WRAP_STYLE
  }, auto === 'run' ? '4つの型を、試しに戦わせています…' : `🎲 おまかせ(4つの型を試しに${CARD_REG_AUTO_GAMES}戦ずつ戦わせて、1番勝った型で組む)`), CARD_REG_STYLES.map(s => {
    const f = cardRegApplyStyle(s, tactics, open);
    const rows = [...[0, 1, 2].flatMap(mi => f.mons[mi].slice(0, 1).map(r => `${monName(mi)}: ${cardRegRowText(r)}`)), ...f.breeder.slice(0, 1).map(r => `ブリーダー: ${cardRegRowText(r)}`)];
    return React.createElement("div", {
      key: s.id,
      "data-card-reg-template": s.id,
      className: "rounded-2xl border-2 border-white/15 bg-slate-900 p-2.5"
    }, React.createElement("b", {
      className: "block text-[15px] font-black text-white"
    }, cardIconNode(s.icon, 16), " ", s.name), React.createElement("small", {
      className: "block text-[11px] font-bold text-slate-300",
      style: JA_WRAP_STYLE
    }, cardJaWrap(s.desc)), React.createElement("div", {
      className: "mt-1.5 space-y-0.5"
    }, rows.map((x, i) => React.createElement("div", {
      key: i,
      className: "rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] font-bold text-slate-100",
      style: JA_WRAP_STYLE
    }, x)), React.createElement("div", {
      className: "rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-bold text-amber-100"
    }, `📘 基本の型: ${(cardTacticOf(f.base[0]) || {}).name || ''}`)), React.createElement("button", {
      type: "button",
      "data-card-reg-template-pick": s.id,
      disabled: auto === 'run',
      onClick: () => {
        Audio_.fgSe.tap();
        onPick(f, `「${s.name}」で組みました`);
      },
      className: "mh-button mh-button-primary mt-2 min-h-[40px] w-full rounded-xl text-[13px] font-black"
    }, "これで組む"));
  })));
};
const CardDeckRegister = ({
  db,
  decks,
  collection,
  frame = null,
  onBack,
  onOpenList = null,
  onOpenMarket = null,
  onOpenReplays = null
}) => {
  const [step, setStep] = useState('deck');
  const [data, setData] = useState(null);
  const [mine, setMine] = useState(undefined);
  const [selfId, setSelfId] = useState(null);
  const [profile, setProfile] = useState({
    name: 'ブリーダー',
    icon: '🙂'
  });
  const [deckId, setDeckId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [styleId, setStyleId] = useState(null);
  const [aces, setAces] = useState('auto');
  const [deckBox, setDeckBox] = useState(null);
  const [rowAces, setRowAces] = useState(null);
  const deckDrafts = useRef({});
  const [sheet, setSheet] = useState(null);
  const [custom, setCustom] = useState(null);
  const [trial, setTrial] = useState(false);
  const [tpl, setTpl] = useState(false);
  const [monSheet, setMonSheet] = useState(null);
  const [basePick, setBasePick] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const list = decks && decks.decks || [];
  const issuesOf = d => d ? [...cardDeckProblems(db, d), ...cardDeckOwnProblems(db, d, collection || {})] : ['デッキがありません'];
  useEffect(() => {
    let alive = true;
    void (async () => {
      const [d, byDeck] = await Promise.all([cardTacticsLoad(), cardTacticsDeckLoad()]);
      const [name, icon] = await Promise.all([storeGet('mh_breeder_name', 'ブリーダー', false), storeGet('mh_breeder_icon', '🙂', false)]).catch(() => ['ブリーダー', '🙂']);
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const row = typeof id === 'string' ? await cardShareFetchMine(id).catch(() => null) : null;
      if (!alive) return;
      setData(d);
      setSelfId(typeof id === 'string' ? id : null);
      setMine(row || null);
      setProfile({
        name: typeof name === 'string' && name ? name : 'ブリーダー',
        icon: typeof icon === 'string' && icon ? icon : '🙂'
      });
      const same = row ? list.find(x => JSON.stringify(x.monsters) === JSON.stringify(row.deck.monsters) && JSON.stringify(x.cards) === JSON.stringify(row.deck.cards)) : null;
      const firstId = (same || list.find(x => issuesOf(x).length === 0) || list[0] || {}).id || null;
      setDeckId(firstId);
      setDeckBox(byDeck.box);
      setDraft(cardTacticsFramesOfDeck(byDeck.box, d.tactics, firstId));
      const t = row ? cardShareNormalizeTactics(row.tactics) : null;
      const ra = t && t.aces.length && same ? {
        id: same.id,
        aces: t.aces
      } : null;
      setRowAces(ra);
      const keptAces = cardTacticsAcesOfDeck(byDeck.box, firstId);
      if (keptAces && keptAces.length) setAces(keptAces);else if (ra && ra.id === firstId) setAces(ra.aces);else if (t && t.aces.length && !same) setAces(t.aces);
    })();
    return () => {
      alive = false;
    };
  }, []);
  if (!data || mine === undefined || !draft) return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-reg": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "デッキ登録",
    accent: "text-amber-200",
    onBack: onBack
  }), React.createElement("p", {
    className: "text-[13px] font-bold text-slate-300"
  }, "読み込み中…"));
  const lv = data.info.level;
  const open = cardLevelFrames(lv);
  const tactics = data.tactics;
  const deck = list.find(x => x.id === deckId) || null;
  const monName = i => (deck && cardMonsterOf(db, deck.monsters[i]) || {}).name || ['左のモンスター', '真ん中のモンスター', '右のモンスター'][i];
  const battle = cardTacticsFramesForBattle({
    ...tactics,
    frames: draft
  }, lv);
  const smartLv = cardTacticSmartLevel(battle);
  const smartText = cardShareSmartText({
    f: cardTacticPackFrames(battle)
  });
  const smartNext = cardRegSmartNextText(battle, lv);
  const uncounted = cardTacticUncounted(battle);
  const acesNow = aces === 'auto' ? cardRegAutoAces(db, deck) : aces;
  const setRows = (k, rows) => setDraft(f => k === 'breeder' ? {
    ...f,
    breeder: rows
  } : {
    ...f,
    mons: f.mons.map((r, i) => i === k ? rows : r)
  });
  const rowsOf = k => k === 'breeder' ? draft.breeder : draft.mons[k];
  const maxOf = k => k === 'breeder' ? open.breeder : open.mon;
  const pickDeck = id => {
    if (id === deckId) return;
    if (deckId) deckDrafts.current[deckId] = {
      draft,
      aces,
      styleId
    };
    const kept = deckDrafts.current[id];
    if (kept) {
      setDraft(kept.draft);
      setAces(kept.aces);
      setStyleId(kept.styleId);
    } else {
      setDraft(cardTacticsFramesOfDeck(deckBox, tactics, id));
      const ka = cardTacticsAcesOfDeck(deckBox, id);
      setAces(ka && ka.length ? ka : rowAces && rowAces.id === id ? rowAces.aces : 'auto');
      setStyleId(null);
    }
    setDeckId(id);
  };
  const register = async () => {
    if (!deck || issuesOf(deck).length || !selfId || busy) return;
    setBusy(true);
    setMsg('');
    try {
      const [fresh, freshDeck] = await Promise.all([cardTacticsLoad(), cardTacticsDeckLoad()]);
      const nextT = {
        ...fresh.tactics,
        frames: cardTacticNormalizeFrames(draft)
      };
      const deckEntry = cardTacticsDeckEntry(freshDeck, deck.id, draft, {
        aces: aces === 'auto' ? null : aces,
        seed: {
          ids: list.map(x => x.id),
          frames: fresh.tactics.frames
        }
      });
      const savedT = await saveStoredValuesOrRollback([{
        key: CARD_TACTICS_KEY,
        before: fresh.rawT,
        next: nextT
      }, ...(deckEntry ? [deckEntry] : [])], storeGet, storeSet);
      if (savedT && deckEntry) {
        setDeckBox(cardTacticsDeckNormalize(deckEntry.next));
        delete deckDrafts.current[deck.id];
      }
      const f = cardTacticPackFrames(cardTacticsFramesForBattle(nextT, lv));
      const r = await cardShareRegister({
        ownerId: selfId,
        name: profile.name,
        icon: profile.icon,
        frame,
        deck,
        tactics: {
          name: deck.name,
          habit: cardShareMainHabit(cardTacticUnpackFrames(f), 'kyuko'),
          aces: acesNow,
          f
        }
      });
      if (r === 'ok') {
        setMine(await cardShareFetchMine(selfId));
        setMsg('登録しました。ほかのブリーダーが、フリー対戦でこのデッキと戦えます');
        setStep('done');
      } else setMsg(r === 'locked' ? 'この端末では登録を書きかえられません(登録した端末で操作してください)' : r === 'bad' ? `このデッキは登録できませんでした(${cardShareBadReason(db, deck, {
        aces: acesNow,
        f
      })})` : r === 'nokey' ? 'この端末に保存できなかったため、登録できませんでした' : '通信できませんでした。もう1度お試しください');
    } finally {
      setBusy(false);
    }
  };
  const unregister = async () => {
    if (!selfId || busy) return;
    setBusy(true);
    const r = await cardShareUnregister(selfId);
    if (r === 'ok' || r === 'none') {
      setMine(null);
      setMsg('登録をやめました');
    }
    setBusy(false);
  };
  const footer = (left, right) => React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} flex gap-2`
  }, left, right);
  const back = to => React.createElement("button", {
    type: "button",
    "data-card-reg-back": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setStep(to);
    },
    className: "mh-button min-h-[52px] flex-1 rounded-2xl font-black"
  }, "← 戻る");
  const headRight = onOpenList ? React.createElement("button", {
    type: "button",
    "data-card-reg-list": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenList();
    },
    className: "rounded-lg border border-white/20 px-2 py-1 text-[11px] font-black text-slate-200"
  }, "持っている", React.createElement("br", null), "戦術カード") : null;
  const mineBox = mine ? React.createElement("div", {
    "data-card-reg-mine": true,
    className: `${SCREEN_PANEL_CLASS} mb-2 py-2`
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(CardRegThumbs, {
    db: db,
    deck: mine.deck,
    h: 36
  }), React.createElement("span", {
    className: "min-w-0 flex-1 text-[12px] font-bold text-slate-200"
  }, React.createElement("b", {
    className: "block truncate text-white"
  }, `登録中: ${cardShareNormalizeTactics(mine.tactics).name || 'デッキ'}`), `賢さ ${cardShareSmartText(mine.tactics)}・戦われた ${mine.battles}回`), React.createElement("button", {
    type: "button",
    "data-card-reg-unregister": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      void unregister();
    },
    className: "shrink-0 rounded-lg border border-white/15 px-2 py-1 text-[11px] font-black text-slate-300"
  }, "登録をやめる")), onOpenReplays && React.createElement("button", {
    type: "button",
    "data-card-reg-replays": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenReplays();
    },
    className: "mt-1.5 w-full rounded-xl border-2 border-sky-400 bg-sky-950 py-2 text-[13px] font-black text-sky-50"
  }, "戦われた試合を見る")) : null;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-reg": true,
    "data-card-reg-step": step,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: step === 'custom' ? '戦い方を決める' : 'デッキ登録',
    accent: "text-amber-200",
    onBack: step === 'custom' ? () => setStep('style') : onBack,
    right: headRight,
    note: step === 'custom' ? '上から順に見て、当てはまった物を使います' : React.createElement("span", {
      "data-card-reg-rank": true,
      className: "mt-0.5 inline-flex"
    }, React.createElement(PlayerRankBadge, {
      kind: "card",
      rank: lv,
      size: "sm"
    }))
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-2`
  }, step !== 'custom' && step !== 'done' && React.createElement(CardRegSteps, {
    step: step
  }), msg && step !== 'done' && React.createElement("p", {
    "data-card-reg-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)), step === 'deck' && React.createElement(React.Fragment, null, mineBox, React.createElement("p", {
    className: "text-[16px] font-black text-white"
  }, "登録するデッキを選んでください"), list.map(d => {
    const why = issuesOf(d);
    return React.createElement("button", {
      key: d.id,
      type: "button",
      "data-card-reg-deck": d.id,
      disabled: why.length > 0,
      onClick: () => {
        Audio_.fgSe.tap();
        pickDeck(d.id);
      },
      className: `flex w-full items-center gap-3 rounded-2xl border-2 p-2 text-left ${deckId === d.id ? 'border-amber-300 bg-amber-950/30' : 'border-slate-700 bg-slate-900'} ${why.length ? 'opacity-50' : ''}`
    }, React.createElement(CardRegThumbs, {
      db: db,
      deck: d
    }), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block truncate text-[14px] font-black text-white"
    }, d.name), React.createElement("small", {
      className: `block text-[11px] font-bold ${why.length ? 'text-rose-200' : 'text-slate-400'}`,
      style: JA_WRAP_STYLE
    }, why.length ? why[0] : d.monsters.map(no => (cardMonsterOf(db, no) || {}).name).join('・'))));
  }), !list.length && React.createElement("p", {
    className: "text-[13px] font-bold text-slate-300"
  }, "デッキがありません。デッキ編成で組んでください")), step === 'style' && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[16px] font-black text-white"
  }, "どんな戦い方にしますか?"), CARD_REG_STYLES.map((s, i) => React.createElement("button", {
    key: s.id,
    type: "button",
    "data-card-reg-style": s.id,
    onClick: () => {
      Audio_.fgSe.tap();
      setStyleId(s.id);
      setDraft(cardRegApplyStyle(s, tactics, open));
    },
    className: `flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left ${styleId === s.id ? 'border-amber-300 bg-amber-950/40' : 'border-slate-700 bg-slate-900'}`
  }, React.createElement("span", {
    className: "w-10 text-center text-[28px]"
  }, cardIconNode(s.icon, 28)), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[15px] font-black text-white"
  }, s.name, i === 0 && React.createElement("span", {
    className: "ml-1.5 rounded bg-emerald-600 px-1.5 text-[10px]"
  }, "おすすめ")), React.createElement("small", {
    className: "block text-[11px] font-bold leading-snug text-slate-300",
    style: JA_WRAP_STYLE
  }, cardJaWrap(s.desc))))), React.createElement("button", {
    type: "button",
    "data-card-reg-style": "custom",
    onClick: () => {
      Audio_.fgSe.tap();
      setStyleId('custom');
      setStep('custom');
    },
    className: "flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-slate-500 bg-slate-900 p-3 text-left"
  }, React.createElement("span", {
    className: "w-10 text-center text-[28px]"
  }, "✏️"), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[15px] font-black text-white"
  }, "自分で細かく決める"), React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, "3体それぞれに、戦術カードを1枚ずつセットします(今のセットから直せます)"))), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, "選ぶと、持っている戦術カードから、その戦い方に合う物を3体それぞれに自動でセットします。次の画面で中身を見られます。")), step === 'custom' && React.createElement(React.Fragment, null, React.createElement("section", {
    "data-card-reg-sec": "base",
    className: "rounded-2xl border-2 border-amber-500 bg-slate-900/90 p-2.5"
  }, React.createElement(CardRegSecHead, {
    n: "①",
    color: "#f59e0b",
    title: "基本の型",
    count: `${draft.base.filter(Boolean).length}枚 / 入れられる ${open.base}枚`,
    what: "デッキ全体の大まかな打ち方。下の②③のどれにも当てはまらない場面は、この型で打ちます。"
  }), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-1.5"
  }, [0, 1, 2].map(i => {
    const c = cardTacticOf(draft.base[i]);
    const locked = i >= open.base;
    const lockAt = (CARD_LEVEL_FRAMES.find(f => (f.base || 0) > i) || {}).at;
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-card-reg-base-slot": i,
      disabled: locked,
      onClick: () => {
        Audio_.fgSe.tap();
        setBasePick(i);
      },
      className: `flex min-h-[106px] flex-col rounded-xl border-2 p-1.5 text-left ${locked ? 'items-center justify-center border-dashed border-white/25 bg-slate-800/70 text-center' : c ? 'border-white/60 active:scale-[.97]' : 'items-center justify-center border-dashed border-amber-300/60 bg-slate-800/60 active:scale-[.97]'}`,
      style: !locked && c ? {
        background: 'linear-gradient(160deg,#b45309,#7c2d12)'
      } : undefined
    }, React.createElement("small", {
      className: "text-[10px] font-black text-amber-200"
    }, i === 0 ? 'メイン' : `サブ${i}`), locked ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "text-[20px]"
    }, "🔒"), React.createElement("small", {
      className: "text-[10px] font-black text-slate-300"
    }, lockAt ? `ランク${lockAt}で` : '')) : c ? React.createElement(React.Fragment, null, React.createElement("b", {
      className: "mt-0.5 block text-[14px] font-black leading-tight text-white",
      style: JA_WRAP_STYLE
    }, c.name), React.createElement("small", {
      className: "mt-auto line-clamp-3 text-[10px] font-bold leading-snug text-orange-50",
      style: JA_WRAP_STYLE
    }, cardJaWrap(c.desc))) : React.createElement("b", {
      className: "mt-1 text-[13px] font-black text-amber-100"
    }, "＋ 選ぶ"));
  })), React.createElement("p", {
    className: "mt-1.5 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-bold leading-snug text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap('入れると: 賢さが上がります(基本2枚で MASTER。基本2枚と、ちゃんと効く戦術カード6枚で GRAND MASTER・9枚で HELL。LEGEND は基本3枚と10枚)。サブは、型を3分の1だけ足します。'))), React.createElement("section", {
    "data-card-reg-sec": "breeder",
    className: "rounded-2xl border-2 border-violet-400 bg-slate-900/90 p-2.5"
  }, React.createElement(CardRegSecHead, {
    n: "②",
    color: "#a78bfa",
    title: "ブリーダーの手",
    count: `${draft.breeder.length}枚 / 入れられる ${open.breeder}枚`,
    what: "ブリーダーのカード・全体カードをいつ出すか、ガッツをどこに置くか。攻撃の番は③のあとに見ます。"
  }), React.createElement(CardRegRows, {
    rows: draft.breeder,
    why: uncounted.breeder,
    onRows: a => setRows('breeder', a),
    baseName: (cardTacticOf(draft.base[0]) || {}).name || ''
  }), draft.breeder.length < open.breeder ? React.createElement("button", {
    type: "button",
    "data-card-reg-add": "breeder",
    onClick: () => {
      Audio_.fgSe.tap();
      setSheet({
        where: 'breeder',
        k: 'breeder'
      });
    },
    className: "mt-1.5 w-full rounded-xl border-2 border-dashed border-violet-300/70 py-2 text-[12px] font-black text-violet-100"
  }, "＋ ブリーダーの戦い方を入れる") : CARD_FRAME_MAX_TEXT('breeder', open.breeder) && React.createElement("small", {
    className: "mt-1 block text-center text-[10px] font-bold text-slate-400"
  }, CARD_FRAME_MAX_TEXT('breeder', open.breeder))), React.createElement("section", {
    "data-card-reg-sec": "mons",
    className: "rounded-2xl border-2 border-sky-400 bg-slate-900/90 p-2.5"
  }, React.createElement(CardRegSecHead, {
    n: "③",
    color: "#38bdf8",
    title: "モンスターごとの手",
    count: `${draft.mons.reduce((a, r) => a + r.length, 0)}枚 / 入れられる ${open.mon * 3}枚`,
    what: "そのモンスターが、どの場面で、どの技を出すか。押すと、そのモンスターの手を決められます。"
  }), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-1.5"
  }, [0, 1, 2].map(k => {
    const m = deck && cardMonsterOf(db, deck.monsters[k]);
    const rows = draft.mons[k];
    return React.createElement("button", {
      key: k,
      type: "button",
      "data-card-reg-mon": k,
      onClick: () => {
        Audio_.fgSe.tap();
        setMonSheet(k);
      },
      className: "flex flex-col items-center rounded-xl border-2 border-white/15 bg-slate-800/90 p-1.5 text-center active:scale-[.97]"
    }, m ? React.createElement("img", {
      src: CARD_IMG(m.img),
      alt: "",
      className: "aspect-[5/7] w-[64px] rounded-[6px] border-2 border-white/50 object-cover"
    }) : React.createElement("span", {
      className: "aspect-[5/7] w-[64px] rounded-[6px] bg-slate-700"
    }), React.createElement("b", {
      className: "mt-1 block w-full truncate text-[13px] font-black text-white"
    }, monName(k)), React.createElement("small", {
      className: `block text-[11px] font-black ${rows.length ? 'text-emerald-300' : 'text-slate-400'}`
    }, `${rows.length} / ${open.mon}`), React.createElement("small", {
      className: "mt-0.5 line-clamp-2 text-[10px] font-bold leading-snug text-slate-300",
      style: JA_WRAP_STYLE
    }, rows.length ? `${cardRegRowText(rows[0])}${rows.length > 1 ? ` ほか${rows.length - 1}` : ''}` : 'まだ入っていません'));
  }))), React.createElement("button", {
    type: "button",
    "data-card-reg-template-open": true,
    disabled: !deck,
    onClick: () => {
      Audio_.fgSe.tap();
      setTpl(true);
    },
    className: "mh-button min-h-[48px] w-full rounded-2xl border-2 border-amber-400 bg-amber-900/40 text-[14px] font-black text-amber-50 disabled:opacity-40"
  }, "📋 おすすめの組み方・おまかせ"), React.createElement("button", {
    type: "button",
    "data-card-reg-trial-open": true,
    disabled: !deck || !!issuesOf(deck).length,
    onClick: () => {
      Audio_.fgSe.tap();
      setTrial(true);
    },
    className: "mh-button min-h-[48px] w-full rounded-2xl border-2 border-violet-400 bg-violet-900/60 text-[14px] font-black text-violet-50 disabled:opacity-40"
  }, `▶ 試しに戦わせる(助手と${CARD_REG_TRIAL_GAMES}戦・よく働いたカード)`)), step === 'confirm' && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[16px] font-black text-white"
  }, "この内容で登録します"), React.createElement("div", {
    "data-card-reg-summary": true,
    className: `${SCREEN_PANEL_CLASS} space-y-1 py-2 text-[12px] font-bold leading-relaxed text-slate-200`,
    style: JA_WRAP_STYLE
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(CardRegThumbs, {
    db: db,
    deck: deck,
    h: 36
  }), React.createElement("b", {
    className: "text-[14px] text-white"
  }, deck ? deck.name : '—')), React.createElement("div", null, React.createElement("b", {
    className: "text-amber-200"
  }, "戦い方"), " ", styleId && styleId !== 'custom' ? (CARD_REG_STYLES.find(s => s.id === styleId) || {}).name : '自分で決めた戦い方', ` (基本の型: ${(cardTacticOf(battle.base[0]) || {}).name || 'なし'})`), [0, 1, 2].map(i => React.createElement("div", {
    key: i
  }, `・${monName(i)}: ${battle.mons[i].length ? battle.mons[i].map(cardRegRowText).join(' / ') : 'なし'}`)), React.createElement("div", null, `・ブリーダー: ${battle.breeder.length ? battle.breeder.map(cardRegRowText).join(' / ') : 'なし'}`), React.createElement("button", {
    type: "button",
    "data-card-reg-edit": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setStep('custom');
    },
    className: "text-[12px] font-black text-sky-300"
  }, "▶ 3体それぞれを直す")), React.createElement("div", {
    "data-card-reg-smart": smartLv,
    className: `${SCREEN_PANEL_CLASS} py-2`
  }, React.createElement("div", {
    className: "flex items-center gap-2 text-[13px] font-black text-white"
  }, "賢さ ", React.createElement("span", {
    className: "text-amber-200"
  }, smartText)), React.createElement("div", {
    className: "mt-1 h-2 overflow-hidden rounded-full bg-slate-700"
  }, React.createElement("i", {
    className: "block h-full bg-gradient-to-r from-emerald-400 to-amber-300",
    style: {
      width: `${(CARD_TACTIC_SMART.indexOf(smartLv) + 1) / CARD_TACTIC_SMART.length * 100}%`
    }
  })), React.createElement("small", {
    className: "mt-1 block text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, "賢さは、ほかのブリーダーがこのデッキと戦うときの相手の強さです。ちゃんと効く戦術カードが多いほど上がります。"), smartNext && React.createElement("p", {
    "data-card-reg-smart-next": true,
    className: "mt-1 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-bold leading-snug text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(smartNext))), React.createElement("div", {
    "data-card-reg-aces": true,
    className: `${SCREEN_PANEL_CLASS} py-2`
  }, React.createElement("div", {
    className: "flex items-center gap-2 text-[13px] font-black text-white"
  }, "切り札 ", React.createElement("span", {
    className: "text-[12px] text-amber-200"
  }, aces === 'auto' ? 'おまかせ' : '自分で選ぶ'), React.createElement("button", {
    type: "button",
    "data-card-reg-aces-toggle": true,
    onClick: () => setAces(a => a === 'auto' ? cardRegAutoAces(db, deck) : 'auto'),
    className: "ml-auto text-[12px] font-black text-sky-300"
  }, aces === 'auto' ? '変える ›' : 'おまかせに戻す')), React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, `出せるときに優先して使うカード: ${acesNow.map(no => (cardOf(db, no) || {}).name).filter(Boolean).join('・') || 'なし'}`), aces !== 'auto' && React.createElement("div", {
    className: "mt-1 flex max-h-[24vh] flex-wrap gap-1 overflow-y-auto"
  }, [...new Set(deck ? deck.cards : [])].map(no => {
    const on = aces.includes(no);
    return React.createElement("button", {
      key: no,
      type: "button",
      "data-card-reg-ace": no,
      onClick: () => setAces(a => on ? a.filter(x => x !== no) : a.length >= CARD_SHARE_ACES_MAX ? a : [...a, no]),
      className: `rounded-lg px-2 py-0.5 text-[11px] font-black ${on ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`
    }, (cardOf(db, no) || {}).name || no);
  }))), React.createElement("p", {
    className: "px-1 text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, "登録できるのは1組だけです。登録し直すと前の登録と入れかわります。登録した端末でだけ、書きかえ・やめる・報酬の受け取りができます。")), step === 'done' && React.createElement(React.Fragment, null, mineBox, React.createElement("p", {
    className: "rounded-2xl border border-emerald-300/50 bg-emerald-950/40 p-3 text-[14px] font-black text-emerald-100",
    style: JA_WRAP_STYLE
  }, "登録しました!ほかのブリーダーが、フリー対戦の「ほかのブリーダー」でこのデッキと戦えます。戦われると、次の日に報酬のビートPが届きます。"), onOpenMarket && React.createElement("button", {
    type: "button",
    "data-card-reg-market": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenMarket();
    },
    className: "mh-button min-h-[48px] w-full rounded-2xl font-black"
  }, "戦術カードを引く(マーケット)"))), step === 'deck' && footer(null, React.createElement("button", {
    type: "button",
    "data-card-reg-next": true,
    disabled: !deck || issuesOf(deck).length > 0,
    onClick: () => {
      Audio_.fgSe.tap();
      setStep('style');
    },
    className: "mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black disabled:opacity-40"
  }, "次へ(戦い方を選ぶ)")), step === 'style' && footer(back('deck'), React.createElement("button", {
    type: "button",
    "data-card-reg-next": true,
    disabled: !styleId,
    onClick: () => {
      Audio_.fgSe.tap();
      setStep('confirm');
    },
    className: "mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black disabled:opacity-40"
  }, "次へ")), step === 'custom' && footer(null, React.createElement("button", {
    type: "button",
    "data-card-reg-next": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setStep('confirm');
    },
    className: "mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black"
  }, "決める(登録の確かめへ)")), step === 'confirm' && footer(back(styleId === 'custom' ? 'custom' : 'style'), React.createElement("button", {
    type: "button",
    "data-card-reg-register": true,
    disabled: busy || !deck || !selfId,
    onClick: () => {
      Audio_.fgSe.tap();
      void register();
    },
    className: "mh-button mh-button-primary min-h-[52px] flex-[2] rounded-2xl font-black disabled:opacity-40"
  }, mine ? 'この内容で登録し直す' : 'このデッキを登録する')), step === 'done' && footer(null, React.createElement("button", {
    type: "button",
    onClick: () => {
      Audio_.fgSe.tap();
      onBack();
    },
    className: "mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black"
  }, "閉じる")), tpl && deck && React.createElement(CardRegTemplateSheet, {
    db: db,
    deck: deck,
    tactics: tactics,
    open: open,
    lv: lv,
    aces: acesNow,
    monName: monName,
    onPick: (frames, note) => {
      setDraft(frames);
      setStyleId('custom');
      setTpl(false);
      setMsg(note);
    },
    onClose: () => setTpl(false)
  }), trial && deck && React.createElement(CardRegTrialSheet, {
    db: db,
    deck: deck,
    battle: battle,
    aces: acesNow,
    monName: monName,
    onClose: () => setTrial(false)
  }), monSheet !== null && !sheet && !custom && React.createElement(CardRegMonSheet, {
    db: db,
    deck: deck,
    k: monSheet,
    rows: draft.mons[monSheet],
    max: open.mon,
    why: uncounted.mons[monSheet],
    name: monName,
    counts: draft.mons.map(r => r.length),
    baseName: (cardTacticOf(draft.base[0]) || {}).name || '',
    onRows: a => setRows(monSheet, a),
    onSwitch: setMonSheet,
    onClose: () => setMonSheet(null),
    onAdd: () => setSheet({
      where: 'mon',
      k: monSheet
    }),
    onCopy: () => setDraft(f => ({
      ...f,
      mons: f.mons.map((r, i) => i === monSheet ? r : f.mons[monSheet].slice(0, open.mon))
    })),
    onAuto: () => setRows(monSheet, cardTacticAutoFill(tactics, draft.mons[monSheet], 'monster', open.mon))
  }), basePick !== null && React.createElement(CardTacticPicker, {
    db: db,
    tactics: tactics,
    deck: deck,
    cat: "base",
    title: basePick === 0 ? '基本の型(メイン)を選ぶ' : `基本の型(サブ${basePick})を選ぶ`,
    allowNone: basePick > 0,
    onClose: () => setBasePick(null),
    onPick: id => {
      setDraft(f => ({
        ...f,
        base: f.base.map((x, i) => i === basePick ? id : x)
      }));
      setBasePick(null);
    }
  }), sheet && React.createElement(CardRegComboSheet, {
    tactics: tactics,
    where: sheet.where,
    title: sheet.where === 'breeder' ? 'ブリーダーの戦い方' : `${monName(sheet.k)}の戦い方`,
    onClose: () => setSheet(null),
    onPick: row => {
      setRows(sheet.k, [...rowsOf(sheet.k), row].slice(0, maxOf(sheet.k)));
      setSheet(null);
    },
    onCustom: () => {
      setCustom({
        k: sheet.k,
        where: sheet.where
      });
      setSheet(null);
    }
  }), custom && !custom.c && React.createElement(CardTacticPicker, {
    db: db,
    tactics: tactics,
    deck: deck,
    cat: "cond",
    title: "条件(〜なら)をえらぶ",
    hideSecs: custom.where === 'breeder' ? ['このモンスター', '守るとき'] : [],
    onClose: () => setCustom(null),
    onPick: (id, sp) => {
      if (!id) return;
      setCustom(x => ({
        ...x,
        c: id,
        sp
      }));
    }
  }), custom && custom.c && React.createElement(CardTacticPicker, {
    db: db,
    tactics: tactics,
    deck: deck,
    cat: custom.where === 'breeder' ? 'breeder' : 'monster',
    title: "行動(→ 〜する)をえらぶ",
    onClose: () => setCustom(null),
    onPick: id => {
      if (!id) return;
      setRows(custom.k, [...rowsOf(custom.k), {
        c: custom.c,
        a: id,
        on: true,
        ...(custom.sp ? {
          sp: custom.sp
        } : {})
      }].slice(0, maxOf(custom.k)));
      setCustom(null);
    }
  }));
};
const CARD_TOUR_CLAIMED_KEY = 'mh_card_tour_claimed_v1';
const cardTourNormalizeClaimed = v => {
  if (v === null || v === undefined) return [];
  if (!Array.isArray(v)) return null;
  const num = x => Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0;
  return v.filter(x => x && typeof x.id === 'string' && /^[a-z0-9_-]{1,32}$/.test(x.id)).map(x => ({
    id: x.id,
    place: Number.isInteger(x.place) && x.place > 0 ? x.place : null,
    point: num(x.point),
    at: num(x.at)
  })).slice(-100);
};
let _cardTourUnavailable = false;
const cardTourRpc = async (fn, body) => {
  if (_cardTourUnavailable) return null;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (controller) controller.abort();
  }, 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: SB_HEADERS,
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, text) || res.status === 404) _cardTourUnavailable = true;
      return null;
    }
    try {
      return JSON.parse(text);
    } catch (_) {
      return text;
    }
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const cardTourJstDay = ms => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
const cardTourAddDays = (ymd, n) => cardTourJstDay(Date.parse(`${ymd}T00:00:00+09:00`) + n * 86400000);
const cardTourDayLabel = ymd => {
  if (typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '';
  return `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}(${'日月火水木金土'[new Date(`${ymd}T00:00:00Z`).getUTCDay()]})`;
};
const cardTourTimeLabel = ms => {
  const d = new Date(ms + 9 * 3600000);
  return `${cardTourDayLabel(d.toISOString().slice(0, 10))} ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
const cardTourDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null;
const cardTourInt = v => Number.isInteger(v) ? v : null;
const cardTourNormalizeTour = t => {
  if (!t || typeof t.id !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(t.id)) return null;
  const until = Date.parse(t.entry_until);
  if (!Number.isFinite(until) || !['entry', 'group', 'final', 'done'].includes(t.status)) return null;
  return {
    id: t.id,
    name: typeof t.name === 'string' && t.name ? t.name.slice(0, 40) : 'MFバトルカード大会',
    openOn: cardTourDate(t.open_on),
    entryUntil: until,
    status: t.status,
    firstDay: cardTourDate(t.first_day),
    doneDay: cardTourDate(t.done_day),
    groups: cardTourInt(t.groups),
    rewards: cardTourNormalizeRewards(t.rewards),
    players: Number.isInteger(t.players) && t.players >= 0 ? t.players : null
  };
};
const cardTourNormalizeView = v => {
  const tour = v && cardTourNormalizeTour(v.tour);
  if (!tour) return null;
  const entries = (Array.isArray(v.entries) ? v.entries : []).filter(e => e && typeof e.seat_id === 'string').map(e => ({
    seatId: e.seat_id,
    mine: e.mine === true,
    assist: e.is_assist === true,
    assistId: typeof e.assist_id === 'string' ? e.assist_id : null,
    name: typeof e.user_name === 'string' && e.user_name ? e.user_name.slice(0, 40) : 'ブリーダー',
    monsters: Array.isArray(e.monsters) ? e.monsters.filter(x => typeof x === 'string').slice(0, 3) : [],
    grp: cardTourInt(e.grp),
    seat: cardTourInt(e.seat),
    finalSeat: cardTourInt(e.final_seat),
    place: cardTourInt(e.place),
    wins: cardTourInt(e.wins)
  }));
  const matches = (Array.isArray(v.matches) ? v.matches : []).filter(m => m && Number.isFinite(Number(m.id)) && (m.stage === 'group' || m.stage === 'final')).map(m => {
    const live = m.live && typeof m.live === 'object' ? m.live : null;
    return {
      id: Number(m.id),
      stage: m.stage,
      grp: cardTourInt(m.grp) || 0,
      day: cardTourInt(m.day) || 0,
      a: cardTourInt(m.a),
      b: cardTourInt(m.b),
      playOn: cardTourDate(m.play_on),
      visibleAt: Date.parse(m.visible_at) || 0,
      winner: m.winner === 0 || m.winner === 1 ? m.winner : null,
      kos: Array.isArray(m.kos) ? m.kos.slice(0, 2).map(k => Number.isInteger(k) ? k : 0) : null,
      decided: typeof m.decided === 'string' ? m.decided : null,
      live: live && typeof live.play === 'string' ? {
        who: typeof live.who === 'string' ? live.who : null,
        play: live.play.slice(0, 200),
        review: typeof live.review === 'string' ? live.review.slice(0, 240) : ''
      } : null
    };
  }).filter(m => m.a !== null && m.b !== null);
  return {
    tour,
    me: v.me === true,
    entries,
    matches
  };
};
const cardTourFetchList = async () => {
  const rows = await cardTourRpc('card_tournament_list', {});
  return Array.isArray(rows) ? rows.map(cardTourNormalizeTour).filter(Boolean) : null;
};
const cardTourFetchView = async (tourId, ownerId) => cardTourNormalizeView(await cardTourRpc('card_tournament_view', {
  p_tour: tourId,
  p_owner: ownerId || ''
}));
const CARD_TOUR_HOME_KEEP_MS = 7 * 86400000;
const cardTourHomeBanner = (list, now) => {
  if (!Array.isArray(list)) return null;
  const shown = list.filter(t => {
    if (!t) return false;
    if (t.openOn && now < Date.parse(`${t.openOn}T00:00:00+09:00`)) return false;
    if (t.status !== 'done') return true;
    const done = t.doneDay ? Date.parse(`${t.doneDay}T04:00:00+09:00`) : NaN;
    return Number.isFinite(done) && now < done + CARD_TOUR_HOME_KEEP_MS;
  });
  const t = shown.find(x => x.status !== 'done') || shown[0];
  if (!t) return null;
  let sub;
  if (t.status === 'entry' && now < t.entryUntil) {
    const left = t.entryUntil - now,
      d = Math.floor(left / 86400000),
      h = Math.floor(left / 3600000);
    sub = `受付中 あと${d > 0 ? `${d}日` : h > 0 ? `${h}時間` : `${Math.max(1, Math.ceil(left / 60000))}分`}`;
  } else if (t.status === 'entry') sub = '組み合わせ中';else if (t.status === 'done') sub = '結果発表';else sub = t.status === 'final' ? '開催中 頂上決戦' : '開催中';
  const first = t.rewards && t.rewards.ranks[0] ? t.rewards.ranks[0].point : 0;
  return {
    id: t.id,
    name: t.name,
    sub,
    prize: first > 0 ? `1位 ビートP ${first.toLocaleString()}` : ''
  };
};
const cardTourStageSeats = (view, stage, grp) => view.entries.filter(e => stage === 'final' ? e.finalSeat !== null : e.grp === grp && e.seat !== null).sort((x, y) => stage === 'final' ? x.finalSeat - y.finalSeat : x.seat - y.seat);
const cardTourStageMatches = (view, stage, grp) => view.matches.filter(m => m.stage === stage && (stage === 'final' || m.grp === grp));
const cardTourSeatKey = (e, stage) => stage === 'final' ? e.finalSeat : e.seat;
const cardTourAssistOf = (id, known) => {
  const a = typeof ASSISTANTS !== 'undefined' && Array.isArray(ASSISTANTS) ? ASSISTANTS.find(x => x.id === id) : null;
  if (!a || !(known && known.has(id))) return {
    name: '助手',
    face: null
  };
  return {
    name: a.name,
    face: typeof assistantFaceImage === 'function' ? assistantFaceImage(a, 'normal') : null
  };
};
const CardTourFace = ({
  e,
  known
}) => {
  if (e.assist) {
    const a = cardTourAssistOf(e.assistId, known);
    return a.face ? React.createElement("img", {
      src: a.face,
      alt: "",
      "aria-hidden": "true",
      className: "h-9 w-9 shrink-0 rounded-full border-2 border-amber-300/80 bg-slate-900 object-cover object-top"
    }) : React.createElement("span", {
      "aria-hidden": "true",
      className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-amber-300/80 bg-slate-800 text-[15px]"
    }, "?");
  }
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  const m = db && e.monsters[0] ? cardMonsterOf(db, e.monsters[0]) : null;
  return m ? React.createElement("img", {
    src: CARD_IMG(m.img),
    alt: "",
    "aria-hidden": "true",
    className: "h-9 w-9 shrink-0 rounded-full border-2 border-amber-300/80 bg-slate-900 object-cover object-top"
  }) : React.createElement("span", {
    "aria-hidden": "true",
    className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-amber-300/80 bg-slate-800 text-[15px]"
  }, "🃏");
};
const cardTourNameOf = (e, known) => {
  if (!e.assist) return e.name;
  const n = cardTourAssistOf(e.assistId, known).name;
  return n === '助手' ? n : `${n}(助手)`;
};
const CardTourWho = ({
  e,
  known
}) => React.createElement("span", {
  className: `flex min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 ${e.mine ? 'bg-amber-300/25' : 'bg-white/5'}`
}, React.createElement(CardTourFace, {
  e: e,
  known: known
}), React.createElement("b", {
  className: "min-w-0 truncate text-[13px] font-black text-white"
}, e.mine ? 'あなた' : cardTourNameOf(e, known)));
const cardTourStatusText = (t, now) => {
  if (t.status === 'entry') return now < t.entryUntil ? 'エントリー受付中' : '組み合わせを作っています';
  if (t.status === 'done') return '大会終了';
  return t.status === 'final' ? '頂上決戦' : '総当たり';
};
const CardTourHeadCard = ({
  t,
  now
}) => {
  const firstDay = t.firstDay || cardTourJstDay(t.entryUntil + 1000);
  return React.createElement("div", {
    "data-card-tour-head": true,
    className: "rounded-2xl border-2 border-amber-600/60 bg-indigo-950/60 p-3"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-[17px] font-black text-amber-100"
  }, t.name), React.createElement("span", {
    className: "shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950"
  }, cardTourStatusText(t, now))), React.createElement("div", {
    className: "mt-1.5 space-y-0.5 text-[12px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, React.createElement("div", null, `受付: ${t.openOn ? `${cardTourDayLabel(t.openOn)} 0:00` : ''}〜${cardTourTimeLabel(t.entryUntil - 60000)}`), React.createElement("div", null, `対戦: ${cardTourDayLabel(firstDay)}から毎日1試合${t.doneDay ? `(${cardTourDayLabel(t.doneDay)}まで)` : ''}`), React.createElement("div", {
    className: "text-slate-400"
  }, jaWrap('試合はサーバで自動で行われ、その日の結果は 4:00 に出ます'))));
};
const CardTourEntry = ({
  t,
  view,
  now,
  mine,
  selfId,
  onChanged,
  onOpenRegister
}) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const open = t.status === 'entry' && now < t.entryUntil;
  const act = async fn => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const key = await cardShareOwnerKey(false);
      if (!key || !selfId) {
        setMsg('デッキを登録した端末でだけ、エントリーできます');
        return;
      }
      const r = await cardTourRpc(fn, {
        p_tour: t.id,
        p_owner: selfId,
        p_key: key
      });
      const text = {
        ok: fn === 'card_tournament_enter' ? 'エントリーしました。受付が終わるまでは、デッキ登録でデッキと戦術カードを変えられます' : 'エントリーを取り消しました',
        closed: '受付は終わりました',
        nodeck: 'デッキ登録で、デッキを登録するとエントリーできます',
        locked: 'デッキを登録した端末でだけ、エントリーできます',
        none: 'エントリーしていません',
        bad: 'エントリーできませんでした'
      }[r];
      setMsg(text || '通信できませんでした。もう1度お試しください');
      if (r === 'ok') await onChanged();
    } finally {
      setBusy(false);
    }
  };
  const smart = mine && typeof cardShareSmartText === 'function' ? cardShareSmartText(mine.tactics) : '';
  return React.createElement("div", {
    "data-card-tour-entry": true,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "rounded-2xl border-2 border-amber-600/60 bg-slate-950/70 p-3"
  }, React.createElement("b", {
    className: "block text-[14px] font-black text-amber-200"
  }, "エントリーするデッキ"), mine ? React.createElement("div", {
    className: "mt-1.5 flex items-center gap-2"
  }, typeof CardShareDeckThumbs === 'function' && React.createElement(CardShareDeckThumbs, {
    entry: mine
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block truncate text-[15px] font-black text-white"
  }, mine.tactics && mine.tactics.name || '登録したデッキ'), smart && React.createElement("small", {
    className: "block text-[11px] font-black text-amber-200"
  }, `賢さ ${smart}`))) : React.createElement("p", {
    className: "mt-1 text-[13px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('「デッキ登録」で登録したデッキで出ます。まだ登録していません')), React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('受付が終わったときのデッキで最後まで戦います')), Number.isInteger(t.players) && React.createElement("p", {
    className: "mt-1 text-[12px] font-black text-amber-100"
  }, `いまのエントリー: ${t.players}人`)), view && view.me && React.createElement("p", {
    "data-card-tour-entered": true,
    className: "rounded-xl bg-emerald-900/70 p-2 text-center text-[13px] font-black text-emerald-100"
  }, "エントリーしています"), msg && React.createElement("p", {
    "data-card-tour-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)), open && mine && !(view && view.me) && React.createElement(PlateButton, {
    wide: true,
    "data-card-tour-enter": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      void act('card_tournament_enter');
    }
  }, "このデッキでエントリーする"), open && view && view.me && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-tour-withdraw": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      void act('card_tournament_withdraw');
    }
  }, "エントリーを取り消す"), onOpenRegister && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-tour-register": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenRegister();
    }
  }, mine ? 'デッキと戦術カードを変える' : 'デッキを登録する'));
};
const CARD_TOUR_REVEAL_CSS = `
[data-card-tour-stamp]{display:inline-block;animation:mhTourStamp .32s cubic-bezier(.2,1.6,.4,1) both}
@keyframes mhTourStamp{0%{opacity:0;transform:scale(2.6) rotate(-12deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
[data-card-tour-row-glow="1"] > td:first-child > span{box-shadow:0 0 0 2px #fbbf24,0 0 14px 2px rgba(251,191,36,.75);border-radius:12px;animation:mhTourGlow 1.4s ease-in-out infinite alternate}
[data-card-tour-row-glow="2"] > td:first-child > span{box-shadow:0 0 0 2px #e2e8f0,0 0 12px 2px rgba(226,232,240,.6);border-radius:12px}
[data-card-tour-row-glow="3"] > td:first-child > span{box-shadow:0 0 0 2px #fb923c,0 0 12px 2px rgba(251,146,60,.6);border-radius:12px}
@keyframes mhTourGlow{from{filter:brightness(1)}to{filter:brightness(1.35)}}
[data-card-tour-banner]{animation:mhTourBanner .5s cubic-bezier(.2,1.4,.4,1) both}
@keyframes mhTourBanner{0%{opacity:0;transform:scale(1.8)}100%{opacity:1;transform:scale(1)}}
`;
const _cardTourRevealSeen = new Set();
const CardTourGrid = ({
  view,
  stage,
  grp,
  known,
  now
}) => {
  const seats = cardTourStageSeats(view, stage, grp);
  const ms = cardTourStageMatches(view, stage, grp);
  const size = seats.length;
  const shown = ms.filter(m => m.winner !== null && m.visibleAt <= now).sort((x, y) => x.day - y.day || x.id - y.id);
  const done = view.tour.status === 'done';
  const revealKey = `${view.tour.id}|${stage}|${grp}`;
  const [step, setStep] = useState(() => done && size && shown.length && !_cardTourRevealSeen.has(revealKey) ? 0 : null);
  useEffect(() => {
    if (step === null) return undefined;
    _cardTourRevealSeen.add(revealKey);
    if (step > shown.length) return undefined;
    const gap = step === 0 ? 700 : Math.max(90, Math.min(300, Math.floor(2400 / Math.max(1, shown.length))));
    const t = setTimeout(() => setStep(x => x === null ? null : x + 1), step === shown.length ? 1200 : gap);
    return () => clearTimeout(t);
  }, [step]);
  if (!size) return null;
  const playing = step !== null && step <= shown.length;
  const visible = playing ? shown.slice(0, step) : shown;
  const {
    rank,
    rec
  } = cardTourStandings(size, visible.map(m => ({
    a: m.a,
    b: m.b,
    winner: m.winner,
    kos: m.kos
  })));
  const decisive = stage === 'final' || (view.tour.groups || 1) <= 1;
  const placeOf = i => {
    if (!done || playing) return null;
    const e = seats[i];
    const p = decisive && Number.isInteger(e.place) ? e.place : rank.indexOf(i) + 1;
    return p >= 1 && p <= 3 ? p : null;
  };
  const cell = (i, j) => {
    if (i === j) return React.createElement("span", {
      className: "block h-full w-full bg-[linear-gradient(to_top_right,transparent_calc(50%-1px),rgba(148,163,184,.6),transparent_calc(50%+1px))]"
    });
    const m = ms.find(x => x.a === i && x.b === j || x.a === j && x.b === i);
    if (!m) return null;
    const k = visible.indexOf(m);
    if (playing && k < 0) return null;
    if (m.winner === null || m.visibleAt > now) return React.createElement("span", {
      className: "text-[9px] font-black text-slate-400"
    }, cardTourDayLabel(m.playOn).replace(/\(.\)$/, ''));
    const won = (m.winner === 0 ? m.a : m.b) === i;
    const mark = React.createElement("span", {
      className: `text-[16px] font-black ${won ? 'text-rose-400' : 'text-sky-400'}`
    }, won ? '○' : '×');
    return playing ? React.createElement("span", {
      "data-card-tour-stamp": true
    }, mark) : mark;
  };
  return React.createElement("div", {
    "data-card-tour-grid": `${stage}-${grp}`,
    "data-card-tour-revealing": playing ? '1' : undefined,
    className: "relative space-y-2"
  }, React.createElement("style", null, CARD_TOUR_REVEAL_CSS), playing && React.createElement("button", {
    type: "button",
    "data-card-tour-reveal-skip": true,
    onClick: () => setStep(null),
    className: "absolute inset-0 z-10 flex flex-col items-center justify-between bg-transparent pb-1 pt-1"
  }, React.createElement("b", {
    "data-card-tour-banner": true,
    className: "rounded-xl border-2 border-amber-300 bg-gradient-to-b from-amber-200 to-amber-500 px-5 py-1 text-[22px] font-black italic text-amber-950 shadow-lg"
  }, "大会結果"), React.createElement("small", {
    className: "rounded-full bg-slate-950/80 px-2 text-[11px] font-black text-slate-200"
  }, "タップで飛ばす")), React.createElement("div", {
    className: `overflow-x-auto rounded-2xl bg-slate-950/70 p-2 ${playing ? 'pt-16' : ''}`
  }, React.createElement("table", {
    className: "w-full border-separate border-spacing-[3px]"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null), seats.map((_, j) => React.createElement("th", {
    key: j,
    className: "text-[12px] font-black text-amber-200"
  }, j + 1)))), React.createElement("tbody", null, seats.map((e, i) => {
    const p = placeOf(i);
    return React.createElement("tr", {
      key: e.seatId,
      "data-card-tour-row-glow": p || undefined
    }, React.createElement("td", {
      className: "max-w-[118px]"
    }, React.createElement("span", {
      className: "flex items-center gap-1"
    }, React.createElement("b", {
      className: "w-4 shrink-0 text-center text-[12px] font-black text-amber-200"
    }, i + 1), React.createElement(CardTourWho, {
      e: e,
      known: known
    }), p && React.createElement("b", {
      "data-card-tour-place": p,
      className: `shrink-0 rounded-md px-1 text-[11px] font-black ${p === 1 ? 'bg-amber-400 text-amber-950' : p === 2 ? 'bg-slate-200 text-slate-900' : 'bg-orange-400 text-orange-950'}`
    }, `${p}位`))), seats.map((_, j) => React.createElement("td", {
      key: j,
      className: "h-9 w-9 min-w-[34px] rounded-md border border-slate-600 bg-slate-900 p-0 text-center align-middle"
    }, cell(i, j))));
  })))), done && !playing && shown.length > 0 && React.createElement("div", {
    className: "flex justify-end"
  }, React.createElement(ChipButton, {
    "data-card-tour-reveal-replay": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setStep(0);
    },
    icon: React.createElement(GameIcon, {
      mark: "▶",
      size: 16
    })
  }, "演出リプレイ")), !playing && React.createElement("div", {
    className: "rounded-2xl bg-slate-950/70 p-2.5 text-[12px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, React.createElement("b", {
    className: "text-amber-200"
  }, done ? '順位 ' : 'いまの順位 '), (done && decisive && seats.every(e => Number.isInteger(e.place)) ? seats.map((_, i) => i).sort((x, y) => seats[x].place - seats[y].place) : rank).map((s, k) => `${k + 1}位 ${seats[s].mine ? 'あなた' : cardTourNameOf(seats[s], known)}(${rec[s].wins}勝${rec[s].losses}敗)`).join(' ・ '), React.createElement("div", {
    className: "mt-1 text-slate-400"
  }, jaWrap('勝ち数が同じときは、倒したモンスターの数 → 2人の対戦の勝ち負け → エントリーの早さの順で決まります'))));
};
const CardTourMatchCard = ({
  view,
  m,
  known,
  now,
  onOpenReplay
}) => {
  const seats = cardTourStageSeats(view, m.stage, m.grp);
  const A = seats.find(e => cardTourSeatKey(e, m.stage) === m.a),
    B = seats.find(e => cardTourSeatKey(e, m.stage) === m.b);
  const [openReview, setOpenReview] = useState(false);
  const [replayMsg, setReplayMsg] = useState(null);
  if (!A || !B) return null;
  const done = m.winner !== null && m.visibleAt <= now;
  const caster = m.live && m.live.who ? cardTourAssistOf(m.live.who, known) : null;
  const matchLabel = `${m.stage === 'final' ? '頂上決戦 ' : view.tour.groups > 1 ? `${m.grp + 1}組 ` : ''}第${m.day - (m.stage === 'final' ? Math.min(...view.matches.filter(x => x.stage === 'final').map(x => x.day)) : 0) + 1}試合`;
  const openReplay = async () => {
    if (!onOpenReplay || replayMsg === 'busy') return;
    Audio_.fgSe.tap();
    setReplayMsg('busy');
    let ok = false;
    try {
      ok = await onOpenReplay(m.id, {
        title: `${view.tour.name || '大会'} ${matchLabel}`
      });
    } catch (_) {
      ok = false;
    }
    setReplayMsg(ok === false ? 'この試合は、いまは見返せません。時間をおいて開き直してください' : null);
  };
  return React.createElement("div", {
    "data-card-tour-match": m.id,
    className: "rounded-2xl border-2 border-amber-600/50 bg-slate-950/70 p-2"
  }, React.createElement("div", {
    className: "mb-1 flex items-center justify-between text-[11px] font-black text-amber-200"
  }, React.createElement("span", null, `${matchLabel} ${cardTourDayLabel(m.playOn)}`), done && m.decided && React.createElement("span", {
    className: "text-slate-400"
  }, m.decided === 'deck' ? '山札切れ' : m.decided === 'limit' ? '判定' : '')), React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, [A, B].map((e, k) => React.createElement("div", {
    key: k,
    className: "min-w-0"
  }, React.createElement("b", {
    className: `block text-center text-[13px] font-black italic ${!done ? 'text-slate-500' : m.winner === k ? 'text-orange-400' : 'text-sky-400'}`
  }, !done ? '−' : m.winner === k ? 'WIN' : 'LOSE'), React.createElement(CardTourWho, {
    e: e,
    known: known
  })))), !done && React.createElement("p", {
    className: "mt-1.5 text-center text-[12px] font-black text-slate-400"
  }, `結果は ${cardTourDayLabel(m.playOn)} の 4:00 に出ます`), done && m.live && React.createElement("div", {
    className: "mt-1.5 rounded-xl bg-white/5 p-2 text-[12px] font-bold leading-relaxed text-slate-100",
    style: JA_WRAP_STYLE
  }, React.createElement("b", {
    className: "text-amber-200"
  }, `実況${caster ? `(${caster.name})` : ''} `), jaWrap(m.live.play), m.live.review && (openReview ? React.createElement("div", {
    className: "mt-1"
  }, React.createElement("b", {
    className: "text-amber-200"
  }, "解説 "), jaWrap(m.live.review)) : React.createElement("button", {
    type: "button",
    "data-card-tour-review": true,
    onClick: () => setOpenReview(true),
    className: "mt-1 block text-[11px] font-black text-amber-300 underline"
  }, "解説を読む"))), done && React.createElement("button", {
    type: "button",
    "data-card-tour-replay": true,
    disabled: !onOpenReplay || replayMsg === 'busy',
    onClick: () => {
      void openReplay();
    },
    className: "mt-1.5 w-full rounded-xl border-2 border-amber-500/70 bg-amber-100 py-1.5 text-[13px] font-black text-amber-900 disabled:opacity-50"
  }, !onOpenReplay ? '見返す(準備中)' : replayMsg === 'busy' ? '読み込み中…' : '見返す'), done && replayMsg && replayMsg !== 'busy' && React.createElement("p", {
    "data-card-tour-replay-note": true,
    className: "mt-1 text-center text-[11px] font-bold text-amber-300",
    style: JA_WRAP_STYLE
  }, jaWrap(replayMsg)));
};
const CardTourToday = ({
  view,
  known,
  now,
  onOpenReplay
}) => {
  const shownDays = [...new Set(view.matches.filter(m => m.winner !== null && m.visibleAt <= now).map(m => m.playOn))].sort();
  const lastShown = shownDays[shownDays.length - 1] || null;
  const nextDay = [...new Set(view.matches.filter(m => !(m.winner !== null && m.visibleAt <= now)).map(m => m.playOn))].sort()[0] || null;
  const mineFirst = list => list.slice().sort((x, y) => {
    const has = m => cardTourStageSeats(view, m.stage, m.grp).some(e => e.mine && (cardTourSeatKey(e, m.stage) === m.a || cardTourSeatKey(e, m.stage) === m.b));
    return has(y) - has(x) || x.grp - y.grp || x.id - y.id;
  });
  const block = (day, label) => day && React.createElement("div", {
    key: day,
    className: "space-y-2"
  }, React.createElement("b", {
    className: "block rounded-xl bg-amber-500 px-2 py-1 text-center text-[13px] font-black text-slate-950"
  }, `${cardTourDayLabel(day)} ${label}`), mineFirst(view.matches.filter(m => m.playOn === day)).map(m => React.createElement(CardTourMatchCard, {
    key: m.id,
    view: view,
    m: m,
    known: known,
    now: now,
    onOpenReplay: onOpenReplay
  })));
  if (!lastShown && !nextDay) return React.createElement(ScreenEmpty, {
    emoji: "🃏",
    lines: ['試合はまだありません']
  });
  return React.createElement("div", {
    "data-card-tour-today": true,
    className: "space-y-3"
  }, block(lastShown, 'の結果'), block(nextDay, 'の試合'));
};
const cardTourRewardText = r => r && r.point > 0 ? `ビートP ${r.point.toLocaleString()}` : '';
const CardTourResult = ({
  view,
  known,
  claimed,
  onClaim
}) => {
  const t = view.tour;
  const ranked = view.entries.filter(e => e.place !== null).sort((x, y) => x.place - y.place);
  const others = view.entries.filter(e => e.place === null);
  const me = view.entries.find(e => e.mine);
  const myReward = me && !me.assist ? cardTourRewardOf(t.rewards, me.place, me.wins || 0) : null;
  const got = Array.isArray(claimed) ? claimed.find(c => c.id === t.id) : null;
  return React.createElement("div", {
    "data-card-tour-result": true,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "rounded-2xl border-2 border-amber-600/60 bg-slate-950/70 p-2.5"
  }, React.createElement("b", {
    className: "block rounded-lg bg-amber-700/60 py-1 text-center text-[14px] font-black text-amber-100"
  }, "最終順位"), React.createElement("div", {
    className: "mt-1.5 space-y-1"
  }, ranked.map(e => React.createElement("div", {
    key: e.seatId,
    className: "flex items-center gap-2"
  }, React.createElement("b", {
    className: `w-9 shrink-0 text-center text-[15px] font-black ${e.place === 1 ? 'text-amber-300' : 'text-slate-200'}`
  }, `${e.place}位`), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement(CardTourWho, {
    e: e,
    known: known
  })), React.createElement("small", {
    className: "shrink-0 text-[11px] font-black text-slate-300"
  }, `${e.wins || 0}勝`))), others.length > 0 && React.createElement("p", {
    className: "pt-1 text-[12px] font-bold text-slate-300"
  }, `ほか ${others.length}人(頂上決戦に出なかった人)`))), me && !me.assist && React.createElement("div", {
    "data-card-tour-reward": true,
    className: "rounded-2xl border-2 border-amber-400 bg-amber-50 p-3 text-center text-amber-950"
  }, React.createElement("b", {
    className: "block text-[15px] font-black"
  }, "あなたのごほうび"), React.createElement("p", {
    className: "mt-1 text-[13px] font-bold",
    style: JA_WRAP_STYLE
  }, jaWrap(`${me.place ? `${me.place}位` : '参加賞'}・${me.wins || 0}勝: ${cardTourRewardText(myReward) || 'なし'}`)), got ? React.createElement("p", {
    className: "mt-2 text-[13px] font-black text-emerald-700"
  }, "受け取りました") : React.createElement(PlateButton, {
    wide: true,
    "data-card-tour-claim": true,
    onClick: () => {
      Audio_.fgSe.tap();
      void onClaim();
    },
    style: {
      marginTop: 8
    }
  }, "ごほうびを受け取る")));
};
const CardTournament = ({
  onBack,
  onOpenRegister = null,
  onOpenReplay = null,
  onCredit = null,
  knownAssistants = null,
  onSample = null,
  initialTour = null,
  initialTab = null
}) => {
  const [list, setList] = useState(undefined);
  const [tourId, setTourId] = useState(null);
  const [view, setView] = useState(null);
  const [tab, setTab] = useState(initialTab === 'result' ? 'result' : 'grid');
  const [stageKey, setStageKey] = useState(null);
  const [selfId, setSelfId] = useState(null);
  const [mine, setMine] = useState(undefined);
  const [claimed, setClaimed] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const now = Date.now();
  const known = knownAssistants instanceof Set ? knownAssistants : new Set();
  useEffect(() => {
    let alive = true;
    void (async () => {
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const [l, m, c] = await Promise.all([cardTourFetchList(), id && typeof cardShareFetchMine === 'function' ? cardShareFetchMine(id).catch(() => null) : null, storeGet(CARD_TOUR_CLAIMED_KEY, null).catch(() => null)]);
      if (!alive) return;
      setSelfId(id);
      setMine(m || null);
      setClaimed(cardTourNormalizeClaimed(c) || []);
      setList(l);
      if (l && initialTour) setTourId(initialTour);else if (l && l.length === 1) setTourId(l[0].id);
    })();
    return () => {
      alive = false;
    };
  }, []);
  const reload = async (id = tourId) => {
    if (!id) return;
    const v = await cardTourFetchView(id, selfId);
    setView(v);
  };
  useEffect(() => {
    setView(null);
    setStageKey(null);
    setMsg('');
    if (tourId && selfId !== undefined) void reload(tourId);
  }, [tourId, selfId]);
  const claim = async () => {
    if (busy || !view || !onCredit) return;
    setBusy(true);
    setMsg('');
    try {
      const key = await cardShareOwnerKey(false);
      if (!key || !selfId) {
        setMsg('デッキを登録した端末でだけ、受け取れます');
        return;
      }
      const r = await cardTourRpc('card_tournament_claim', {
        p_tour: view.tour.id,
        p_owner: selfId,
        p_key: key
      });
      const st = r && typeof r === 'object' ? r.status : null;
      if (st === 'ok') {
        const reward = {
          place: Number.isInteger(r.place) ? r.place : null,
          point: Number.isInteger(r.point) && r.point > 0 ? Math.min(100000, r.point) : 0
        };
        if (await onCredit(view.tour, reward)) {
          setClaimed(cardTourNormalizeClaimed(await storeGet(CARD_TOUR_CLAIMED_KEY, null).catch(() => null)) || []);
          setMsg(`ごほうびを受け取りました${reward.point ? `(ビートP +${reward.point.toLocaleString()})` : ''}`);
        } else setMsg('保存できませんでした。通信のよいところで、もう1度お試しください');
        return;
      }
      setMsg({
        claimed: 'もう受け取っています',
        none: 'この大会のごほうびはありません',
        locked: 'デッキを登録した端末でだけ、受け取れます',
        wait: '大会が終わってから受け取れます'
      }[st] || '通信できませんでした。もう1度お試しください');
    } finally {
      setBusy(false);
    }
  };
  const shell = (children, title = 'MFバトルカード大会', back = onBack) => React.createElement("div", {
    "data-mh-screen": true,
    "data-card-tour": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: title,
    accent: "text-amber-200",
    onBack: back,
    note: "デッキ登録のデッキで出る大会。試合は毎日自動で行われます"
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
  }, children, onSample && React.createElement("button", {
    type: "button",
    "data-card-tour-sample": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onSample();
    },
    className: "w-full rounded-xl border-2 border-dashed border-amber-400/70 bg-slate-900/70 py-2 text-[13px] font-black text-amber-200"
  }, "見返しの見本を開く(デバッグ)")));
  if (list === undefined) return shell(React.createElement(ScreenEmpty, {
    emoji: "⏳",
    lines: ['読み込んでいます']
  }));
  if (list === null) return shell(React.createElement(ScreenEmpty, {
    emoji: "🛠️",
    lines: ['大会は準備中です']
  }));
  if (!tourId) {
    if (!list.length) return shell(React.createElement(ScreenEmpty, {
      emoji: "🏆",
      lines: ['いま開いている大会はありません', '次の大会はお知らせで案内します']
    }));
    return shell(list.map(t => React.createElement(TapCard, {
      key: t.id,
      "data-card-tour-pick": t.id,
      onClick: () => {
        Audio_.fgSe.tap();
        setTourId(t.id);
      },
      className: "rounded-2xl"
    }, React.createElement(CardTourHeadCard, {
      t: t,
      now: now
    }))));
  }
  const backFromTour = list.length > 1 && !initialTour ? () => setTourId(null) : onBack;
  if (!view) return shell(React.createElement(ScreenEmpty, {
    emoji: "⏳",
    lines: ['読み込んでいます']
  }), 'MFバトルカード大会', backFromTour);
  const t = view.tour;
  if (t.status === 'entry') return shell(React.createElement(React.Fragment, null, React.createElement(CardTourHeadCard, {
    t: t,
    now: now
  }), React.createElement(CardTourEntry, {
    t: t,
    view: view,
    now: now,
    mine: mine,
    selfId: selfId,
    onChanged: async () => {
      await reload();
      const l = await cardTourFetchList();
      if (l) setList(l);
    },
    onOpenRegister: onOpenRegister
  })), 'MFバトルカード大会', backFromTour);
  const stages = [...Array.from({
    length: t.groups || 1
  }, (_, g) => ({
    key: `g${g}`,
    stage: 'group',
    grp: g,
    label: (t.groups || 1) > 1 ? `${g + 1}組` : '総当たり'
  })), ...(view.matches.some(m => m.stage === 'final') ? [{
    key: 'final',
    stage: 'final',
    grp: 0,
    label: '頂上決戦'
  }] : [])];
  const myStage = stages.find(s => s.stage === 'final' && view.entries.some(e => e.mine && e.finalSeat !== null)) || stages.find(s => view.entries.some(e => e.mine && e.grp === s.grp && s.stage === 'group')) || stages[stages.length - 1];
  const st = stages.find(s => s.key === stageKey) || myStage;
  const tabs = [['grid', '対戦表'], ['today', '試合'], ...(t.status === 'done' ? [['result', '結果']] : [])];
  const shownTab = tab === 'result' && t.status !== 'done' ? 'grid' : tab;
  return shell(React.createElement(React.Fragment, null, React.createElement(CardTourHeadCard, {
    t: t,
    now: now
  }), React.createElement("div", {
    role: "tablist",
    className: "grid gap-1.5",
    style: {
      gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`
    }
  }, tabs.map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": shownTab === k,
    "data-card-tour-tab": k,
    onClick: () => {
      Audio_.fgSe.tap();
      setTab(k);
    },
    className: `min-h-[44px] whitespace-nowrap rounded-xl text-[13px] font-black ${shownTab === k ? 'bg-amber-400 text-slate-950' : 'border border-white/10 bg-slate-900 text-slate-400'}`
  }, label))), shownTab === 'grid' && stages.length > 1 && React.createElement("div", {
    className: "flex flex-wrap gap-1"
  }, stages.map(s => React.createElement("button", {
    key: s.key,
    type: "button",
    "data-card-tour-stage": s.key,
    onClick: () => setStageKey(s.key),
    className: `min-h-[44px] rounded-xl px-3 text-[13px] font-black ${s.key === st.key ? 'border-2 border-yellow-300 bg-slate-900 text-yellow-200' : 'border border-white/10 bg-slate-900 text-slate-300'}`
  }, s.label))), shownTab === 'grid' && React.createElement(CardTourGrid, {
    key: `${t.id}|${st.key}`,
    view: view,
    stage: st.stage,
    grp: st.grp,
    known: known,
    now: now
  }), shownTab === 'today' && React.createElement(CardTourToday, {
    view: view,
    known: known,
    now: now,
    onOpenReplay: onOpenReplay
  }), shownTab === 'result' && React.createElement(CardTourResult, {
    view: view,
    known: known,
    claimed: claimed,
    onClaim: claim
  }), msg && React.createElement("p", {
    "data-card-tour-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg))), 'MFバトルカード大会', backFromTour);
};
const cardTourNormalizeHistory = rows => (Array.isArray(rows) ? rows : []).map(r => {
  if (!r || typeof r.id !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(r.id)) return null;
  const w = r.winner && typeof r.winner === 'object' ? r.winner : null;
  return {
    id: r.id,
    name: typeof r.name === 'string' && r.name ? r.name.slice(0, 40) : 'MFバトルカード大会',
    openOn: cardTourDate(r.open_on),
    doneDay: cardTourDate(r.done_day),
    rewards: cardTourNormalizeRewards(r.rewards),
    players: Number.isInteger(r.players) && r.players >= 0 ? r.players : null,
    winner: w ? {
      name: typeof w.user_name === 'string' ? w.user_name.slice(0, 40) : typeof w.name === 'string' ? w.name.slice(0, 40) : 'ブリーダー',
      assist: w.is_assist === true,
      assistId: typeof w.assist_id === 'string' ? w.assist_id : null
    } : null,
    myPlace: cardTourInt(r.my_place),
    entered: r.my_entered === true
  };
}).filter(Boolean).slice(0, 50);
const cardTourFetchHistory = async ownerId => {
  const rows = await cardTourRpc('card_tournament_history', {
    p_owner: ownerId || ''
  });
  return Array.isArray(rows) ? cardTourNormalizeHistory(rows) : null;
};
const CardTourHistoryList = ({
  list,
  known,
  onOpen,
  onClose
}) => React.createElement("div", {
  "data-card-tour-history": true,
  className: "fixed inset-0 z-[80] flex justify-center bg-slate-950",
  style: cardSafePad('0px')
}, React.createElement("div", {
  className: `${SCREEN_SHELL_CLASS} w-full max-w-[600px]`
}, React.createElement(ScreenHead, {
  title: "公式杯の記録",
  accent: "text-amber-200",
  onBack: onClose,
  note: "終わった大会の結果と、試合の見返しを見られます。新しい順"
}), React.createElement("div", {
  className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
}, list.map(t => {
  const first = t.rewards.ranks[0] ? t.rewards.ranks[0].point : 0;
  const winner = t.winner ? t.winner.assist ? cardTourAssistOf(t.winner.assistId, known).name : t.winner.name : null;
  const me = t.myPlace ? `${t.myPlace}位` : t.entered ? '出場' : '出場なし';
  return React.createElement("div", {
    key: t.id,
    "data-card-tour-history-row": t.id,
    className: "rounded-2xl border-2 border-amber-600/60 bg-indigo-950/70 p-3"
  }, React.createElement("div", {
    className: "flex items-start justify-between gap-2"
  }, React.createElement("b", {
    className: "min-w-0 flex-1 break-words text-[15px] font-black leading-tight text-amber-100"
  }, t.name), React.createElement("span", {
    "data-card-tour-history-me": true,
    className: `shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-black ${t.myPlace && t.myPlace <= 3 ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-100'}`
  }, "あなた ", me)), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap([t.openOn && t.doneDay ? `${cardTourDayLabel(t.openOn)}〜${cardTourDayLabel(t.doneDay)}` : '', winner ? `優勝 ${winner}` : '', first > 0 ? `1位 ビートP ${first.toLocaleString()}` : ''].filter(Boolean).join(' ・ '))), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-1.5"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-card-tour-history-open": "result",
    onClick: () => {
      Audio_.fgSe.tap();
      onOpen(t.id, 'result');
    }
  }, "結果を見る"), React.createElement(PlateButton, {
    thin: true,
    "data-card-tour-history-open": "grid",
    onClick: () => {
      Audio_.fgSe.tap();
      onOpen(t.id, 'grid');
    }
  }, "対戦表・見返し")));
}))));
const CardTourHistoryButton = ({
  onOpen,
  knownAssistants = null
}) => {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const l = await cardTourFetchHistory(id).catch(() => null);
      if (alive) setList(l);
    })();
    return () => {
      alive = false;
    };
  }, []);
  if (!list || !list.length || typeof onOpen !== 'function') return null;
  const known = knownAssistants instanceof Set ? knownAssistants : new Set();
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-profile-card-tour-history": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setOpen(true);
    },
    className: "mb-4 flex w-full min-h-[64px] items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-950/40 px-3 py-2.5 active:scale-[.98]"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-[18px] leading-none"
  }, "🏆"), React.createElement("span", {
    className: "min-w-0 flex-1 text-left"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-100"
  }, "MFバトルカード 公式杯の記録"), React.createElement("small", {
    className: "block text-[10px] text-amber-300"
  }, `終わった大会の結果・見返しを見られます（${list.length}件）`)), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-[16px] font-black text-amber-400"
  }, "›")), open && React.createElement(CardTourHistoryList, {
    list: list,
    known: known,
    onClose: () => setOpen(false),
    onOpen: (id, tab) => {
      setOpen(false);
      onOpen(id, tab);
    }
  }));
};
const cardCupOpen = () => true;
const cardCupText = (t, n = 40) => {
  const s = String(t || '').slice(0, n);
  return typeof cardChatMask === 'function' ? cardChatMask(s) : s;
};
const cardCupNormalizeRow = c => {
  if (!c || typeof c.id !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(c.id)) return null;
  if (!['live', 'auto'].includes(c.mode) || !['rr', 'ko'].includes(c.format) || !['entry', 'running', 'done', 'closed'].includes(c.status)) return null;
  const at = v => Date.parse(v) || 0;
  return {
    id: c.id,
    name: cardCupText(c.name, 20) || '個人杯',
    hostId: typeof c.host_id === 'string' ? c.host_id : '',
    hostName: cardCupText(c.host_name, 40) || 'ブリーダー',
    mode: c.mode,
    format: c.format,
    max: Number.isInteger(c.max) ? c.max : 8,
    listed: c.listed !== false,
    status: c.status,
    entryUntil: at(c.entry_until),
    startAt: at(c.start_at),
    closedReason: typeof c.closed_reason === 'string' ? c.closed_reason : null,
    players: Number.isInteger(c.players) ? c.players : 0,
    code: typeof c.code === 'string' && /^[0-9]{6}$/.test(c.code) ? c.code : null,
    bracket: c.bracket && Array.isArray(c.bracket.rounds) ? c.bracket.rounds : null
  };
};
const cardCupNormalizeView = v => {
  const cup = v && cardCupNormalizeRow(v.cup);
  if (!cup) return null;
  const int = x => Number.isInteger(x) ? x : null;
  const entries = (Array.isArray(v.entries) ? v.entries : []).filter(e => e && typeof e.owner_id === 'string').map(e => ({
    ownerId: e.owner_id,
    mine: e.mine === true,
    name: cardCupText(e.user_name, 40) || 'ブリーダー',
    assist: false,
    monsters: Array.isArray(e.monsters) ? e.monsters.filter(x => typeof x === 'string').slice(0, 3) : [],
    seat: int(e.seat),
    place: int(e.place),
    wins: int(e.wins),
    checkin: e.checkin === true
  }));
  const matches = (Array.isArray(v.matches) ? v.matches : []).filter(m => m && Number.isFinite(Number(m.id))).map(m => ({
    id: Number(m.id),
    round: int(m.round) || 0,
    slot: int(m.slot) || 0,
    a: int(m.a),
    b: int(m.b),
    winner: m.winner === 0 || m.winner === 1 ? m.winner : null,
    ready: !!(m.live && m.live.ready_at),
    dispute: !!(m.live && m.live.dispute),
    kos: Array.isArray(m.kos) ? m.kos.slice(0, 2).map(k => Number.isInteger(k) ? k : 0) : null,
    live: m.live && typeof m.live.play === 'string' ? {
      who: typeof m.live.who === 'string' ? m.live.who : null,
      play: m.live.play.slice(0, 200),
      review: typeof m.live.review === 'string' ? m.live.review.slice(0, 240) : ''
    } : null
  })).filter(m => m.a !== null && m.b !== null);
  return {
    cup,
    me: v.me === true,
    entries,
    matches
  };
};
const cardCupList = async () => {
  const r = await cardTourRpc('card_cup_list', {});
  return Array.isArray(r) ? r.map(cardCupNormalizeRow).filter(Boolean) : null;
};
const cardCupRpcSoft = async (fn, body) => {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify(body)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
};
const cardCupListDone = async () => {
  const r = await cardCupRpcSoft('card_cup_list_done', {});
  return Array.isArray(r) ? r.map(cardCupNormalizeRow).filter(Boolean) : [];
};
const cardCupMine = async owner => {
  const r = await cardTourRpc('card_cup_mine', {
    p_owner: owner || ''
  });
  return Array.isArray(r) ? r.map(cardCupNormalizeRow).filter(Boolean) : null;
};
const cardCupMineWithHosting = async (owner, withHosting = true) => {
  const [a, b] = await Promise.all([cardCupMine(owner), withHosting ? cardCupRpcSoft('card_cup_hosting_of', {
    p_owner: owner || ''
  }) : null]);
  if (!Array.isArray(a)) return a;
  const extra = (Array.isArray(b) ? b : []).map(cardCupNormalizeRow).filter(c => c && !a.some(x => x.id === c.id));
  return [...a, ...extra];
};
const cardCupFind = async code => cardCupNormalizeRow(await cardTourRpc('card_cup_find', {
  p_code: code
}));
const cardCupView = async (id, owner) => cardCupNormalizeView(await cardTourRpc('card_cup_view', {
  p_cup: id,
  p_owner: owner || ''
}));
const CARD_CUP_MODE_LABEL = Object.freeze({
  live: 'リアルタイム',
  auto: 'オート'
});
const CARD_CUP_FORMAT_LABEL = Object.freeze({
  rr: '総当たり',
  ko: 'トーナメント'
});
const cardCupStatusText = (c, now) => c.status === 'entry' ? now < c.entryUntil ? '募集中' : '締め切り' : c.status === 'running' ? '開催中' : c.status === 'done' ? c.mode === 'auto' && now < c.startAt ? '発表待ち' : '終わり' : '中止';
const cardCupTimeText = c => c.mode === 'auto' ? `締め切り ${cardTourTimeLabel(c.entryUntil)}・発表 ${cardTourTimeLabel(c.startAt)}` : `始まり ${cardTourTimeLabel(c.startAt)}`;
const CardCupRow = ({
  c,
  now,
  onOpen
}) => React.createElement(TapCard, {
  "data-card-cup-row": c.id,
  onClick: () => {
    Audio_.fgSe.tap();
    onOpen(c.id);
  },
  className: "rounded-2xl border border-amber-600/60 bg-indigo-950 p-3",
  style: {
    paddingRight: 18
  }
}, React.createElement("span", {
  className: "flex items-center gap-2"
}, React.createElement("b", {
  className: "min-w-0 flex-1 truncate text-[15px] font-black text-amber-100"
}, c.name), React.createElement("span", {
  className: "shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950"
}, cardCupStatusText(c, now))), React.createElement("span", {
  className: "mt-0.5 block text-[12px] font-bold text-slate-200"
}, `${CARD_CUP_MODE_LABEL[c.mode]}・${CARD_CUP_FORMAT_LABEL[c.format]}・${c.players}/${c.max}人・主催 ${c.hostName}`), React.createElement("span", {
  className: "block text-[11px] font-bold text-slate-400"
}, cardCupTimeText(c)));
const CardCupJoinPanel = ({
  mine,
  onJoin,
  onOpenRegister,
  busy = false,
  label = 'このデッキで参加'
}) => {
  if (mine === undefined) return React.createElement("p", {
    className: "text-[13px] font-bold text-slate-300"
  }, "読み込んでいます");
  if (!mine) {
    return React.createElement("div", {
      "data-card-cup-join-nodeck": true,
      className: "space-y-2 rounded-2xl border-2 border-amber-500/70 bg-slate-950/70 p-3"
    }, React.createElement("b", {
      className: "block text-[14px] font-black text-amber-200"
    }, "参加にはデッキ登録が必要です"), React.createElement("p", {
      className: "text-[12px] font-bold leading-relaxed text-slate-200",
      style: JA_WRAP_STYLE
    }, jaWrap('来られないときは、登録したデッキが代わりに自動で戦います。デッキ登録をしてから参加してください')), onOpenRegister && React.createElement(PlateButton, {
      wide: true,
      "data-card-cup-register": true,
      onClick: () => {
        Audio_.fgSe.tap();
        onOpenRegister();
      }
    }, "デッキを登録する"));
  }
  const smart = typeof cardShareSmartText === 'function' ? cardShareSmartText(mine.tactics) : '';
  return React.createElement("div", {
    "data-card-cup-join": true,
    className: "space-y-2 rounded-2xl border-2 border-amber-600/60 bg-slate-950/70 p-3"
  }, React.createElement("b", {
    className: "block text-[14px] font-black text-amber-200"
  }, "参加するデッキ"), React.createElement("div", {
    className: "flex items-center gap-2"
  }, typeof CardShareDeckThumbs === 'function' && React.createElement(CardShareDeckThumbs, {
    entry: mine
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block truncate text-[15px] font-black text-white"
  }, mine.tactics && mine.tactics.name || '登録したデッキ'), smart && React.createElement("small", {
    className: "block text-[11px] font-black text-amber-200"
  }, `賢さ ${smart}`))), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('来られないときは、このデッキが代わりに自動で戦います')), onJoin && React.createElement(PlateButton, {
    wide: true,
    "data-card-cup-join-go": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      onJoin();
    }
  }, label));
};
const CARD_CUP_BRACKET_GAP = 30;
const CardCupBracket = ({
  rounds,
  matches,
  entries,
  done
}) => {
  const first = rounds && rounds[0];
  const size = first ? first.length * 2 : 0;
  const total = size ? Math.round(Math.log2(size)) : 0;
  const [lit, setLit] = useState(() => done ? 0 : total);
  useEffect(() => {
    if (lit >= total) return undefined;
    const t = setTimeout(() => setLit(x => x + 1), lit === 0 ? 700 : 900);
    return () => clearTimeout(t);
  }, [lit, total]);
  if (!first) return null;
  const bySeat = s => entries.find(e => e.seat === s) || null;
  const winOf = (r, k) => {
    const pair = rounds[r] && rounds[r][k];
    if (!pair) return null;
    if (pair[1] === null) return pair[0];
    const m = matches.find(x => x.round === r && x.slot === k);
    return m && m.winner !== null ? m.winner === 0 ? pair[0] : pair[1] : null;
  };
  const champ = total && lit >= total ? winOf(total - 1, 0) : null;
  const H = Math.max(size, 2) * 38,
    W = 340,
    slotW = 112,
    half = size / 2;
  const leftSeats = first.slice(0, first.length / 2).flat(),
    rightSeats = first.slice(first.length / 2).flat();
  const yOf = (i, n) => 10 + (i + 0.5) * ((H - 20) / n);
  const lines = [];
  [0, 1].forEach(side => {
    const dir = side ? -1 : 1,
      x0 = side ? W - slotW - 2 : slotW + 2;
    for (let r = 0; r < total - 1; r++) {
      const n = half / 2 ** r;
      const step = (W / 2 - CARD_CUP_BRACKET_GAP - (slotW + 2)) / (total - 1);
      const xa = x0 + dir * step * r,
        xb = x0 + dir * step * (r + 1);
      for (let k = 0; k < n; k++) {
        const slot = side * (first.length / 2) / 2 ** r + Math.floor(k / 2);
        const w = winOf(r, slot),
          pair = rounds[r] && rounds[r][slot];
        const seat = pair ? pair[k % 2] : null;
        const on = lit > r && w !== null && seat === w;
        const y = yOf(k, n),
          ym = yOf(Math.floor(k / 2), n / 2);
        lines.push(React.createElement("line", {
          key: `h${side}-${r}-${k}`,
          x1: xa,
          y1: y,
          x2: xb,
          y2: y,
          className: on ? 'stroke-amber-300' : 'stroke-slate-600',
          strokeWidth: on ? 3 : 2
        }));
        lines.push(React.createElement("line", {
          key: `v${side}-${r}-${k}`,
          x1: xb,
          y1: y,
          x2: xb,
          y2: ym,
          className: on ? 'stroke-amber-300' : 'stroke-slate-600',
          strokeWidth: on ? 3 : 2
        }));
      }
    }
    const r = total - 1,
      xs = x0 + dir * (W / 2 - CARD_CUP_BRACKET_GAP - (slotW + 2)),
      w = winOf(r, 0),
      pair = rounds[r] && rounds[r][0];
    const seat = pair ? pair[side] : null;
    const on = lit > r && w !== null && seat === w;
    lines.push(React.createElement("line", {
      key: `f${side}`,
      x1: total > 1 ? xs : x0,
      y1: H / 2,
      x2: W / 2 + (side ? 6 : -6),
      y2: H / 2,
      className: on ? 'stroke-amber-300' : 'stroke-slate-600',
      strokeWidth: on ? 3 : 2
    }));
  });
  const slot = (seat, i, side) => {
    const e = seat === null ? null : bySeat(seat);
    const n = side ? rightSeats.length : leftSeats.length;
    return React.createElement("div", {
      key: `${side}-${i}`,
      className: "absolute flex items-center",
      style: {
        left: side ? W - slotW : 0,
        top: yOf(i, n) - 15,
        width: slotW,
        height: 30
      }
    }, e ? React.createElement(CardTourWho, {
      e: e,
      known: null
    }) : React.createElement("span", {
      className: "w-full rounded-xl bg-white/5 px-2 py-1 text-[11px] font-black text-slate-500"
    }, "不戦勝"));
  };
  return React.createElement("div", {
    "data-card-cup-bracket": true,
    "data-card-cup-lit": lit,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "relative mx-auto overflow-hidden rounded-2xl bg-slate-950/70",
    style: {
      width: W,
      height: H
    }
  }, React.createElement("svg", {
    width: W,
    height: H,
    className: "absolute inset-0",
    "aria-hidden": "true"
  }, lines), leftSeats.map((s, i) => slot(s, i, 0)), rightSeats.map((s, i) => slot(s, i, 1)), React.createElement("div", {
    className: "absolute text-center",
    style: {
      left: W / 2 - 30,
      top: H / 2 - 52,
      width: 60
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: `block text-[34px] leading-none ${champ !== null ? '' : 'opacity-40'}`
  }, "🏆"), React.createElement("small", {
    "data-card-cup-champ": true,
    className: "block truncate text-[10px] font-black text-amber-200"
  }, champ !== null && bySeat(champ) ? bySeat(champ).mine ? 'あなた' : bySeat(champ).name : '優勝'))), done && lit >= total && React.createElement("div", {
    className: "flex justify-end"
  }, React.createElement(ChipButton, {
    "data-card-cup-bracket-replay": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setLit(0);
    },
    icon: React.createElement(GameIcon, {
      mark: "▶",
      size: 16
    })
  }, "演出リプレイ")));
};
const cardCupAsTourView = v => ({
  tour: {
    id: v.cup.id,
    status: 'done',
    groups: 1
  },
  entries: v.entries.filter(e => e.seat !== null).map(e => ({
    ...e,
    seatId: e.ownerId,
    grp: 0,
    finalSeat: null,
    assistId: null
  })),
  matches: v.matches.map(m => ({
    id: m.id,
    stage: 'group',
    grp: 0,
    day: m.round,
    a: m.a,
    b: m.b,
    winner: m.winner,
    kos: m.kos,
    visibleAt: 0,
    playOn: null
  }))
});
const cardCupHourOptions = (now, fromMs, days = 3, stepMin = 60) => {
  const out = [];
  const start = Math.ceil(Math.max(now, fromMs) / (stepMin * 60000)) * stepMin * 60000;
  for (let t = start; t <= now + days * 86400000 && out.length < 400; t += stepMin * 60000) out.push(t);
  return out;
};
const CardCupCreate = ({
  now,
  mine,
  onOpenRegister,
  onCreated,
  selfId,
  profile
}) => {
  const [mode, setMode] = useState('auto');
  const [format, setFormat] = useState('ko');
  const [max, setMax] = useState(8);
  const [name, setName] = useState('');
  const [listed, setListed] = useState(true);
  const untilOpts = cardCupHourOptions(now, now + 10 * 60000, 3, 60);
  const [until, setUntil] = useState(() => untilOpts[Math.min(2, untilOpts.length - 1)] || 0);
  const startOpts = mode === 'auto' ? cardCupHourOptions(now, until + 3600000, 4, 60).filter(t => t <= until + 2 * 86400000) : cardCupHourOptions(now, now + 15 * 60000, 3, 15);
  const [start, setStart] = useState(0);
  const startNow = startOpts.includes(start) ? start : startOpts[mode === 'auto' ? 0 : Math.min(4, startOpts.length - 1)] || 0;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const maxOpts = format === 'rr' ? [4, 6, 8] : [4, 8, 16];
  const maxNow = maxOpts.includes(max) ? max : maxOpts[maxOpts.length - 1];
  const seg = (list, cur, set, key) => React.createElement("div", {
    className: "mhg-seg",
    role: "group",
    style: {
      display: 'flex',
      width: '100%'
    }
  }, list.map(([v, label]) => React.createElement("button", {
    key: String(v),
    type: "button",
    "data-card-cup-opt": `${key}-${v}`,
    "aria-pressed": cur === v,
    onClick: () => set(v)
  }, label)));
  const create = async () => {
    if (busy) return;
    const nm = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!nm) {
      setMsg('大会の名前を入れてください');
      return;
    }
    if (typeof cardChatContact === 'function' && cardChatContact(nm)) {
      setMsg('名前に連絡先は入れられません');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const key = await cardShareOwnerKey(false);
      if (!key || !selfId) {
        setMsg('デッキを登録した端末でだけ開けます');
        return;
      }
      const r = await cardTourRpc('card_cup_create', {
        p_owner: selfId,
        p_key: key,
        p_name: nm,
        p_host_name: profile && profile.name || 'ブリーダー',
        p_icon: profile && profile.icon || null,
        p_mode: mode,
        p_format: format,
        p_max: maxNow,
        p_listed: listed,
        p_entry_until: mode === 'auto' ? new Date(until).toISOString() : null,
        p_start_at: new Date(startNow).toISOString()
      });
      const st = r && typeof r === 'object' ? r.status : null;
      if (st === 'ok') {
        onCreated(r.id);
        return;
      }
      setMsg({
        bad: '内容を確かめてください(時刻がずれたときは選び直してください)',
        busy: '開いている個人杯がもうあります(1人1つまで)',
        slot: 'その発表の時刻はいっぱいです。別の時刻を選んでください',
        crowded: 'いまは開けません。少しあとでお試しください',
        many: '出ている個人杯が3つあります',
        nodeck: 'デッキ登録をしてから開いてください',
        locked: 'デッキを登録した端末でだけ開けます'
      }[st] || '通信できませんでした。もう1度お試しください');
    } finally {
      setBusy(false);
    }
  };
  return React.createElement("div", {
    "data-card-cup-create": true,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "space-y-2 rounded-2xl border-2 border-amber-600/60 bg-indigo-950/60 p-3"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "大会の名前(20字まで)"), React.createElement("input", {
    "data-card-cup-name": true,
    value: name,
    maxLength: 20,
    onChange: e => setName(e.target.value),
    placeholder: "例: 金曜の夜カップ",
    className: "w-full rounded-xl border-2 border-slate-600 bg-slate-950 px-3 py-2 text-[15px] font-bold text-white"
  }), React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "遊び方"), seg([['auto', 'オート'], ['live', 'リアルタイム']], mode, setMode, 'mode'), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(mode === 'auto' ? '登録したデッキで出て、決めた時刻に結果が出ます' : '決めた時刻に集まって、1試合ずつ自分で戦います')), React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "形式"), seg([['ko', 'トーナメント'], ['rr', '総当たり']], format, setFormat, 'format'), React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "人数(主催もふくむ)"), seg(maxOpts.map(n => [n, `${n}人まで`]), maxNow, setMax, 'max'), mode === 'auto' && React.createElement(React.Fragment, null, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "エントリーの締め切り"), React.createElement("select", {
    "data-card-cup-until": true,
    value: until,
    onChange: e => setUntil(Number(e.target.value)),
    className: "w-full rounded-xl border-2 border-slate-600 bg-slate-950 px-2 py-2 text-[14px] font-bold text-white"
  }, untilOpts.map(t => React.createElement("option", {
    key: t,
    value: t
  }, cardTourTimeLabel(t))))), React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, mode === 'auto' ? '結果の発表' : '始まる時刻'), React.createElement("select", {
    "data-card-cup-start": true,
    value: startNow,
    onChange: e => setStart(Number(e.target.value)),
    className: "w-full rounded-xl border-2 border-slate-600 bg-slate-950 px-2 py-2 text-[14px] font-bold text-white"
  }, startOpts.map(t => React.createElement("option", {
    key: t,
    value: t
  }, cardTourTimeLabel(t)))), React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "募り方"), seg([[true, '公開の一覧に出す'], [false, '合言葉だけ']], listed, setListed, 'listed')), React.createElement(CardCupJoinPanel, {
    mine: mine,
    onOpenRegister: onOpenRegister
  }), msg && React.createElement("p", {
    "data-card-cup-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)), mine && React.createElement(PlateButton, {
    wide: true,
    "data-card-cup-create-go": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      void create();
    }
  }, "この内容で開く"));
};
const cardCupRoundLabel = (c, r, rounds) => {
  if (c.format !== 'ko') return `第${r + 1}節`;
  const left = rounds - r;
  return left === 1 ? '決勝' : left === 2 ? '準決勝' : left === 3 ? '準々決勝' : `${r + 1}回戦`;
};
const CardCupMatches = ({
  v,
  onOpenReplay,
  selfId = null
}) => {
  const c = v.cup;
  const rounds = Math.max(0, ...v.matches.map(m => m.round + 1));
  const bySeat = s => v.entries.find(e => e.seat === s) || null;
  const nm = e => e ? e.mine ? 'あなた' : e.name : '?';
  if (!v.matches.length) return null;
  return React.createElement("div", {
    "data-card-cup-matches": true,
    className: "space-y-1 rounded-2xl bg-slate-950/70 p-2.5"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "試合"), v.matches.slice().sort((x, y) => y.round - x.round || x.slot - y.slot).map(m => {
    const a = bySeat(m.a),
      b = bySeat(m.b);
    return React.createElement("div", {
      key: m.id,
      "data-card-cup-match": m.id,
      className: "flex items-center gap-2 rounded-xl bg-white/5 px-2 py-1.5"
    }, React.createElement("small", {
      className: "w-14 shrink-0 text-[11px] font-black text-amber-200"
    }, cardCupRoundLabel(c, m.round, c.format === 'ko' && c.bracket ? c.bracket.length : rounds)), React.createElement("span", {
      className: "min-w-0 flex-1 truncate text-[12px] font-bold text-white"
    }, React.createElement("b", {
      className: m.winner === 0 ? 'text-orange-300' : 'text-slate-300'
    }, nm(a)), " 対 ", React.createElement("b", {
      className: m.winner === 1 ? 'text-orange-300' : 'text-slate-300'
    }, nm(b))), React.createElement(ChipButton, {
      "data-card-cup-replay": m.id,
      disabled: !onOpenReplay || m.winner === null,
      onClick: () => {
        Audio_.fgSe.tap();
        void onOpenReplay(m.id, c.name, selfId);
      },
      className: "shrink-0",
      icon: React.createElement(GameIcon, {
        mark: "▶",
        size: 16
      })
    }, "見返す"));
  }));
};
const CardCupDetail = ({
  v,
  now,
  mine,
  selfId,
  profile,
  onChanged,
  onOpenRegister,
  onOpenReplay = null,
  onPlayLive = null,
  getAdapters = null
}) => {
  const c = v.cup;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [prize, setPrize] = useState(null);
  const reloadPrize = async () => {
    if (getAdapters && typeof cardCupPrizeView === 'function') setPrize(await cardCupPrizeView(c.id, selfId));
  };
  useEffect(() => {
    void reloadPrize();
  }, [c.id, selfId]);
  const joinPaid = async () => {
    if (busy || !getAdapters) return;
    setBusy(true);
    setMsg('');
    try {
      const a = await getAdapters();
      if (!a.owner || !a.key) {
        setMsg('デッキを登録した端末でだけ参加できます');
        return;
      }
      const fee = prize.me.host ? null : prize.fee;
      const have = fee ? cardCupHave(fee.item, a.have && a.have.main, a.have && a.have.card) : 0;
      const r = await cardCupJoinPaid({
        ...a,
        name: profile && profile.name || a.name || 'ブリーダー',
        icon: profile && profile.icon || a.icon
      }, c.id, fee, have);
      setMsg(r === 'ok' ? '参加しました' : CARD_CUP_PRIZE_MSG[r] || CARD_CUP_PRIZE_MSG.off);
      if (r === 'ok') {
        await onChanged();
        await reloadPrize();
      }
    } finally {
      setBusy(false);
    }
  };
  const act = async (fn, extra = {}) => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const key = await cardShareOwnerKey(false);
      if (!key || !selfId) {
        setMsg('デッキを登録した端末でだけ参加できます');
        return;
      }
      const r = await cardTourRpc(fn, {
        p_cup: c.id,
        p_owner: selfId,
        p_key: key,
        ...extra
      });
      const text = {
        ok: {
          card_cup_join: '参加しました',
          card_cup_leave: '参加を取り消しました',
          card_cup_cancel: 'この個人杯を取り消しました'
        }[fn],
        closed: '受付は終わりました',
        full: '人数がいっぱいです',
        many: '出ている個人杯が3つあります',
        nodeck: 'デッキ登録をしてから参加してください',
        locked: 'デッキを登録した端末でだけ参加できます',
        none: '参加していません',
        fee: 'この個人杯には、いまは参加できません',
        host: '主催は抜けられません(取り消しはできます)',
        bad: '参加できませんでした'
      }[r];
      setMsg(text || '通信できませんでした。もう1度お試しください');
      if (r === 'ok') await onChanged();
    } finally {
      setBusy(false);
    }
  };
  const host = selfId && c.hostId === selfId;
  const open = c.status === 'entry' && now < c.entryUntil;
  const shown = c.status === 'done' && (c.mode === 'live' || now >= c.startAt);
  const ranked = v.entries.filter(e => e.place !== null).sort((a, b) => a.place - b.place);
  return React.createElement("div", {
    "data-card-cup-detail": c.id,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "rounded-2xl border-2 border-amber-600/60 bg-indigo-950/60 p-3"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-[17px] font-black text-amber-100"
  }, c.name), React.createElement("span", {
    className: "shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950"
  }, cardCupStatusText(c, now))), React.createElement("div", {
    className: "mt-1 text-[12px] font-bold text-slate-200"
  }, `${CARD_CUP_MODE_LABEL[c.mode]}・${CARD_CUP_FORMAT_LABEL[c.format]}・${v.entries.length}/${c.max}人・主催 ${c.hostName}`), React.createElement("div", {
    className: "text-[12px] font-bold text-slate-300"
  }, cardCupTimeText(c)), c.code && v.me && React.createElement("div", {
    "data-card-cup-code": true,
    className: "mt-1.5 text-[13px] font-black text-amber-200"
  }, "合言葉 ", React.createElement("span", {
    className: "text-[20px] tracking-[0.3em] text-amber-100"
  }, c.code)), c.status === 'closed' && React.createElement("div", {
    className: "mt-1 text-[12px] font-black text-rose-200"
  }, c.closedReason === 'few' ? '人数が足りなかったため、中止になりました' : '主催が取り消しました'), c.status === 'done' && !shown && React.createElement("div", {
    className: "mt-1 text-[12px] font-black text-amber-200"
  }, `結果は ${cardTourTimeLabel(c.startAt)} に出ます`), c.mode === 'auto' && c.status === 'running' && React.createElement("div", {
    className: "mt-1 text-[12px] font-black text-amber-200"
  }, `試合はサーバで自動で行われます。結果は ${cardTourTimeLabel(c.startAt)} に出ます`)), prize && getAdapters && typeof CardCupPrizePanel === 'function' && React.createElement(CardCupPrizePanel, {
    c: c,
    v: v,
    now: now,
    selfId: selfId,
    prize: prize,
    reload: async () => {
      await reloadPrize();
      await onChanged();
    },
    getAdapters: getAdapters
  }), c.mode === 'live' && typeof CardCupLivePanel === 'function' && React.createElement(CardCupLivePanel, {
    v: v,
    now: now,
    selfId: selfId,
    onChanged: onChanged,
    onPlay: onPlayLive
  }), shown && c.format === 'ko' && React.createElement(CardCupBracket, {
    rounds: c.bracket,
    matches: v.matches,
    entries: v.entries,
    done: true
  }), shown && c.format === 'rr' && typeof CardTourGrid === 'function' && React.createElement(CardTourGrid, {
    view: cardCupAsTourView(v),
    stage: "group",
    grp: 0,
    known: null,
    now: now
  }), shown && ranked.length > 0 && React.createElement("div", {
    "data-card-cup-ranks": true,
    className: "rounded-2xl bg-slate-950/70 p-2.5 text-[12px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, React.createElement("b", {
    className: "text-amber-200"
  }, "順位 "), ranked.map(e => `${e.place}位 ${e.mine ? 'あなた' : e.name}(${e.wins || 0}勝)`).join(' ・ '), !(prize && (prize.pool.length || prize.fee)) && React.createElement("div", {
    className: "mt-1 text-slate-400"
  }, "この個人杯にはごほうびはありません。ランキングにも入りません")), shown && React.createElement(CardCupMatches, {
    v: v,
    onOpenReplay: onOpenReplay,
    selfId: selfId
  }), !shown && React.createElement("div", {
    "data-card-cup-entries": true,
    className: "space-y-1 rounded-2xl bg-slate-950/70 p-2.5"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, `参加者 ${v.entries.length}/${c.max}人`), v.entries.map(e => React.createElement(CardTourWho, {
    key: e.ownerId,
    e: e,
    known: null
  }))), open && !v.me && React.createElement(CardCupJoinPanel, {
    mine: mine,
    busy: busy,
    onOpenRegister: onOpenRegister,
    label: prize && prize.fee && !prize.me.host ? `参加費 ${cardCupItemText(prize.fee.item, prize.fee.amount)} を払って参加` : 'このデッキで参加',
    onJoin: () => prize && prize.fee ? void joinPaid() : void act('card_cup_join', {
      p_name: profile && profile.name || 'ブリーダー',
      p_icon: profile && profile.icon || null
    })
  }), open && v.me && !host && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-cup-leave": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      void act('card_cup_leave');
    }
  }, "参加を取り消す"), c.status === 'entry' && host && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-cup-cancel": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      void act('card_cup_cancel');
    },
    style: {
      color: '#fecdd3'
    }
  }, "この個人杯を取り消す"), msg && React.createElement("p", {
    "data-card-cup-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)));
};
const CardCup = ({
  onBack,
  onOpenRegister = null,
  initialCup = null,
  onCupChange = null,
  onOpenReplay = null,
  onPlayLive = null,
  getAdapters = null
}) => {
  const [tab, setTab] = useState('list');
  const [list, setList] = useState(undefined);
  const [done, setDone] = useState([]);
  const [mineCups, setMineCups] = useState(undefined);
  const [cupId, setCupId] = useState(initialCup);
  const [view, setView] = useState(null);
  const [selfId, setSelfId] = useState(null);
  const [mine, setMine] = useState(undefined);
  const [profile, setProfile] = useState({
    name: 'ブリーダー',
    icon: null
  });
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const now = Date.now();
  useEffect(() => {
    if (onCupChange) onCupChange(cupId);
  }, [cupId]);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const [l, m, nm, ic] = await Promise.all([cardCupList(), id && typeof cardShareFetchMine === 'function' ? cardShareFetchMine(id).catch(() => null) : null, storeGet('mh_breeder_name', 'ブリーダー', false).catch(() => 'ブリーダー'), storeGet('mh_breeder_icon', null, false).catch(() => null)]);
      if (!alive) return;
      setSelfId(id);
      setMine(m || null);
      setList(l);
      if (l) void cardCupListDone().then(d => {
        if (alive) setDone(d);
      });
      setProfile({
        name: typeof nm === 'string' && nm ? nm.slice(0, 40) : 'ブリーダー',
        icon: typeof ic === 'string' ? ic : null
      });
      if (id) setMineCups(await cardCupMineWithHosting(id, !!getAdapters));
    })();
    return () => {
      alive = false;
    };
  }, []);
  const reload = async (id = cupId) => {
    if (id) setView(await cardCupView(id, selfId));
  };
  useEffect(() => {
    setView(null);
    setMsg('');
    if (cupId) void reload(cupId);
  }, [cupId, selfId]);
  const shell = (children, back = onBack) => React.createElement("div", {
    "data-mh-screen": true,
    "data-card-cup": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "個人杯",
    accent: "text-amber-200",
    onBack: back,
    note: "自分で大会を開いて、仲間と競う"
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
  }, children));
  if (list === undefined) return shell(React.createElement(ScreenEmpty, {
    emoji: "⏳",
    lines: ['読み込んでいます']
  }));
  if (list === null) return shell(React.createElement(ScreenEmpty, {
    emoji: "🛠️",
    lines: ['個人杯は準備中です']
  }));
  if (cupId) {
    const back = () => {
      setCupId(null);
      if (selfId) void cardCupMineWithHosting(selfId, !!getAdapters).then(setMineCups);
      void cardCupList().then(l => l && setList(l));
    };
    if (!view) return shell(React.createElement(ScreenEmpty, {
      emoji: "⏳",
      lines: ['読み込んでいます']
    }), back);
    return shell(React.createElement(CardCupDetail, {
      v: view,
      now: now,
      mine: mine,
      selfId: selfId,
      profile: profile,
      onChanged: () => reload(),
      onOpenRegister: onOpenRegister,
      onOpenReplay: onOpenReplay,
      onPlayLive: onPlayLive,
      getAdapters: getAdapters
    }), back);
  }
  const find = async () => {
    const c = String(code || '').replace(/[^0-9]/g, '');
    if (c.length !== 6) {
      setMsg('合言葉は6けたの数字です');
      return;
    }
    const r = await cardCupFind(c);
    if (r) setCupId(r.id);else setMsg('受付中の個人杯が見つかりませんでした');
  };
  const tabs = [['list', '公開の一覧'], ['mine', '自分の杯'], ['code', '合言葉'], ['create', '開く']];
  return shell(React.createElement(React.Fragment, null, React.createElement("div", {
    role: "tablist",
    className: "grid grid-cols-4 gap-1.5"
  }, tabs.map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": tab === k,
    "data-card-cup-tab": k,
    onClick: () => {
      Audio_.fgSe.tap();
      setTab(k);
      setMsg('');
    },
    className: `min-h-[44px] whitespace-nowrap rounded-xl px-1 text-[11px] font-black ${tab === k ? 'bg-amber-400 text-slate-950' : 'border border-white/10 bg-slate-900 text-slate-400'}`
  }, label))), tab === 'list' && (list.length ? list.map(c => React.createElement(CardCupRow, {
    key: c.id,
    c: c,
    now: now,
    onOpen: setCupId
  })) : React.createElement(ScreenEmpty, {
    emoji: "🏆",
    lines: ['いま募集中の個人杯はありません', '「開く」から自分で開けます']
  })), tab === 'list' && done.length > 0 && React.createElement("div", {
    "data-card-cup-done": true,
    className: "space-y-2"
  }, React.createElement("b", {
    className: "block px-1 pt-1 text-[13px] font-black text-amber-200"
  }, "終わった杯(30日まで結果と見返しが見られます)"), done.map(c => React.createElement(CardCupRow, {
    key: c.id,
    c: c,
    now: now,
    onOpen: setCupId
  }))), tab === 'mine' && (mineCups === undefined ? React.createElement(ScreenEmpty, {
    emoji: "⏳",
    lines: ['読み込んでいます']
  }) : mineCups && mineCups.length ? mineCups.map(c => React.createElement(CardCupRow, {
    key: c.id,
    c: c,
    now: now,
    onOpen: setCupId
  })) : React.createElement(ScreenEmpty, {
    emoji: "📭",
    lines: ['開いた・出ている個人杯はありません']
  })), tab === 'code' && React.createElement("div", {
    "data-card-cup-find": true,
    className: "space-y-2 rounded-2xl border-2 border-amber-600/60 bg-indigo-950/60 p-3"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "合言葉(6けたの数字)"), React.createElement("input", {
    "data-card-cup-code-input": true,
    inputMode: "numeric",
    pattern: "[0-9]*",
    autoComplete: "off",
    maxLength: 6,
    value: code,
    onChange: e => setCode(String(e.target.value).replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/[^0-9]/g, '').slice(0, 6)),
    className: "w-full rounded-xl border-2 border-slate-600 bg-slate-950 px-3 py-2 text-center text-[24px] font-black tracking-[0.3em] text-white"
  }), React.createElement(PlateButton, {
    wide: true,
    "data-card-cup-find-go": true,
    onClick: () => {
      Audio_.fgSe.tap();
      void find();
    }
  }, "探す")), tab === 'create' && React.createElement(CardCupCreate, {
    now: now,
    mine: mine,
    selfId: selfId,
    profile: profile,
    onOpenRegister: onOpenRegister,
    onCreated: id => {
      setCupId(id);
      if (selfId) void cardCupMine(selfId).then(setMineCups);
    }
  }), msg && React.createElement("p", {
    "data-card-cup-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg))));
};
const CARD_CUP_LIVE_CHECKIN_MS = 10 * 60000;
const CARD_CUP_LIVE_POLL_MS = 8000;
const CARD_CUP_LIVE_SETTLE_MS = 30000;
const cardCupLiveNext = v => {
  const me = v.entries.find(e => e.mine);
  const seat = me && Number.isInteger(me.seat) ? me.seat : null;
  if (seat === null) return {
    seat: null,
    match: null,
    out: false
  };
  const mineAll = v.matches.filter(m => m.a === seat || m.b === seat).sort((x, y) => x.round - y.round || x.slot - y.slot);
  const match = mineAll.find(m => m.winner === null) || null;
  const out = v.cup.format === 'ko' && mineAll.some(m => m.winner !== null && (m.winner === 0 ? m.a : m.b) !== seat);
  return {
    seat,
    match,
    out
  };
};
const cardCupLiveMsg = {
  checkin: {
    ok: '集合しました',
    early: 'まだ集合できません(始まる10分前から)',
    closed: 'この個人杯は終わりました',
    none: 'デッキを登録した端末でだけ集合できます',
    bad: '集合できませんでした'
  },
  start: {
    ok: '始まりました',
    early: 'まだ始められません',
    wait: '全員が集合したら、早めに始められます',
    few: '人数が足りなかったため、中止になりました',
    none: 'デッキを登録した端末でだけ始められます',
    closed: 'この個人杯は終わりました',
    bad: '始められませんでした'
  }
};
const CardCupLivePanel = ({
  v,
  now,
  selfId,
  onChanged,
  onPlay = null
}) => {
  const c = v.cup;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const startTried = useRef(false);
  const call = async (fn, extra = {}) => {
    const key = await cardShareOwnerKey(false);
    if (!key || !selfId) return 'none';
    return cardTourRpc(fn, {
      p_cup: c.id,
      p_owner: selfId,
      p_key: key,
      ...extra
    });
  };
  const act = async (fn, kind) => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const r = await call(fn);
      setMsg(cardCupLiveMsg[kind][r] || '通信できませんでした。もう1度お試しください');
      await onChanged();
    } finally {
      setBusy(false);
    }
  };
  const live = c.status === 'entry' || c.status === 'running';
  useEffect(() => {
    if (!live || now < c.startAt - CARD_CUP_LIVE_CHECKIN_MS - 5 * 60000) return undefined;
    const t = setInterval(() => {
      void onChanged();
    }, CARD_CUP_LIVE_POLL_MS);
    return () => clearInterval(t);
  }, [live, c.id]);
  useEffect(() => {
    if (c.status !== 'entry' || !v.me || now < c.startAt || startTried.current) return;
    startTried.current = true;
    void call('card_cup_live_start').then(() => onChanged());
  }, [c.status, v.me, now >= c.startAt]);
  const autoTried = useRef(new Set());
  useEffect(() => {
    if (c.status !== 'running' || !selfId || typeof cardTourPlay !== 'function') return;
    const meE = v.entries.find(e => e.mine);
    if (!meE || !meE.checkin) return;
    const here = s => {
      const e = v.entries.find(x => x.seat === s);
      return !!(e && e.checkin);
    };
    const todo = v.matches.filter(m => m.winner === null && m.ready && !autoTried.current.has(m.id) && (m.dispute || !here(m.a) && !here(m.b)));
    if (!todo.length) return;
    todo.forEach(m => autoTried.current.add(m.id));
    void (async () => {
      const key = await cardShareOwnerKey(false);
      if (!key) return;
      let done = 0;
      for (const m of todo) {
        const r = await cardTourRpc('card_cup_live_match', {
          p_match: m.id,
          p_owner: selfId,
          p_key: key
        });
        if (!r || !r.a_side || !r.b_side || !r.a_side.deck || !r.b_side.deck) continue;
        const res = cardTourPlay(CARD_BATTLE_DATA, {
          deck: r.a_side.deck,
          tactics: r.a_side.tactics || {}
        }, {
          deck: r.b_side.deck,
          tactics: r.b_side.tactics || {}
        }, {
          seed: r.seed,
          first: r.first,
          key: `${c.id}|${r.round}|${r.slot}`
        });
        const out = await cardTourRpc('card_cup_live_report', {
          p_match: m.id,
          p_owner: selfId,
          p_key: key,
          p_winner: res.winner,
          p_how: 'auto',
          p_verified: false,
          p_kos: res.kos,
          p_acts: res.acts,
          p_rules: res.rules
        });
        if (out === 'ok') done += 1;
      }
      if (done) void onChanged();
    })();
  }, [c.status, v.matches, selfId]);
  useEffect(() => {
    if (c.status !== 'running') return undefined;
    const t = setInterval(() => {
      void cardTourRpc('card_cup_live_settle', {
        p_cup: c.id
      }).then(n => {
        if (n > 0) void onChanged();
      });
    }, CARD_CUP_LIVE_SETTLE_MS);
    return () => clearInterval(t);
  }, [c.status, c.id]);
  if (!live) return null;
  const meE = v.entries.find(e => e.mine) || null;
  const host = selfId && c.hostId === selfId;
  const canCheckin = v.me && meE && !meE.checkin && now >= c.startAt - CARD_CUP_LIVE_CHECKIN_MS;
  const here = v.entries.filter(e => e.checkin).length;
  const allHere = v.entries.length >= 2 && here === v.entries.length;
  const next = c.status === 'running' ? cardCupLiveNext(v) : null;
  const bySeat = s => v.entries.find(e => e.seat === s) || null;
  const foe = next && next.match ? bySeat(next.match.a === next.seat ? next.match.b : next.match.a) : null;
  const roundText = m => c.format === 'ko' ? (() => {
    const total = c.bracket && c.bracket[0] ? Math.round(Math.log2(c.bracket[0].length * 2)) : 0;
    return m.round === total - 1 ? '決勝' : m.round === total - 2 ? '準決勝' : `${m.round + 1}回戦`;
  })() : `${m.round + 1}回戦`;
  return React.createElement("div", {
    "data-card-cup-live": c.status,
    className: "space-y-2 rounded-2xl border-2 border-sky-500/60 bg-slate-950/70 p-3"
  }, c.status === 'entry' && React.createElement(React.Fragment, null, React.createElement("b", {
    className: "block text-[14px] font-black text-sky-200"
  }, now < c.startAt ? `${cardTourTimeLabel(c.startAt)} に始まります` : 'まもなく始まります'), React.createElement("div", {
    "data-card-cup-live-here": true,
    className: "text-[12px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, jaWrap(`集合 ${here}/${v.entries.length}人・来られない人は登録デッキが代わりに自動で戦います`)), v.me && meE && meE.checkin && React.createElement("div", {
    "data-card-cup-live-checked": true,
    className: "rounded-xl bg-emerald-900/50 p-2 text-[13px] font-black text-emerald-200"
  }, "集合しました。始まるまでこの画面で待っていてください"), v.me && meE && !meE.checkin && React.createElement(PlateButton, {
    wide: true,
    "data-card-cup-live-checkin": true,
    disabled: busy || !canCheckin,
    onClick: () => {
      Audio_.fgSe.tap();
      void act('card_cup_live_checkin', 'checkin');
    }
  }, canCheckin ? '集合する' : `集合は ${cardTourTimeLabel(c.startAt - CARD_CUP_LIVE_CHECKIN_MS)} から`), host && now < c.startAt && allHere && now >= c.startAt - CARD_CUP_LIVE_CHECKIN_MS && React.createElement(PlateButton, {
    wide: true,
    "data-card-cup-live-start": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      void act('card_cup_live_start', 'start');
    }
  }, "全員そろったので始める")), c.status === 'running' && next && React.createElement("div", {
    "data-card-cup-live-next": true,
    className: "space-y-1.5"
  }, next.seat === null && React.createElement("div", {
    className: "text-[13px] font-bold text-slate-200"
  }, "開催中です。試合のようすは下の表で見られます"), next.seat !== null && next.out && React.createElement("div", {
    "data-card-cup-live-out": true,
    className: "rounded-xl bg-slate-800 p-2 text-[13px] font-black text-slate-200"
  }, "あなたの試合は終わりました。ほかの試合の結果を待っています"), next.seat !== null && !next.out && !next.match && React.createElement("div", {
    className: "rounded-xl bg-slate-800 p-2 text-[13px] font-black text-slate-200"
  }, c.format === 'ko' ? 'この回戦は不戦勝です。次の回戦を待っています' : 'あなたの試合は全部終わりました。ほかの試合の結果を待っています'), next.match && React.createElement(React.Fragment, null, React.createElement("b", {
    className: "block text-[14px] font-black text-sky-200"
  }, `あなたの次の試合: ${roundText(next.match)}`), React.createElement("div", {
    className: "flex items-center gap-2 rounded-xl bg-slate-900 p-2"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[14px] font-black text-white"
  }, `相手: ${foe ? foe.name : 'ブリーダー'}`), React.createElement("span", {
    className: `shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black ${foe && foe.checkin ? 'bg-emerald-500 text-slate-950' : 'bg-slate-600 text-slate-100'}`
  }, foe && foe.checkin ? '来ています' : '来ていません')), React.createElement("div", {
    className: "text-[12px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(foe && foe.checkin ? '相手と2人で戦います(2分来なければ相手の登録デッキと)' : '相手が来ていないので、相手の登録デッキと戦います')), React.createElement(PlateButton, {
    wide: true,
    "data-card-cup-live-play": next.match.id,
    disabled: !next.match.ready || !onPlay,
    onClick: () => {
      Audio_.fgSe.tap();
      if (onPlay) onPlay(next.match);
    }
  }, !next.match.ready ? '前の回戦を待っています' : !onPlay ? '試合の画面は準備中です' : '試合へ ▶'))), c.status === 'running' && c.format === 'ko' && typeof CardCupBracket === 'function' && React.createElement(CardCupBracket, {
    rounds: c.bracket,
    matches: v.matches,
    entries: v.entries,
    done: true
  }), c.status === 'running' && c.format === 'rr' && typeof CardTourGrid === 'function' && typeof cardCupAsTourView === 'function' && React.createElement(CardTourGrid, {
    view: cardCupAsTourView(v),
    stage: "group",
    grp: 0,
    known: null,
    now: now
  }), msg && React.createElement("p", {
    "data-card-cup-live-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)));
};
const cardCupPrizeOpen = () => true;
const CARD_CUP_WALLET_KEY = 'mh_card_cup_wallet_v1';
const CARD_CUP_WALLET_MAX = 200;
const CARD_CUP_ITEMS = Object.freeze([{
  item: 'diamond',
  label: 'ダイヤ',
  emoji: '💎',
  main: true
}, {
  item: 'beatPoint',
  label: 'ビートP',
  emoji: '🎵',
  main: true
}, {
  item: 'rainbowPsyche',
  label: '虹のプシュケー',
  emoji: '🌈',
  main: true,
  owned: 'rainbow_psyche'
}, {
  item: 'rainbowTranscendFruit',
  label: '虹の超越の実',
  emoji: '🍑',
  main: true,
  owned: 'transcend_fruit_rainbow'
}, {
  item: 'gameItem:hero_proof',
  label: '勇者の証',
  emoji: '🏅',
  main: true,
  owned: 'hero_proof'
}, {
  item: 'gameItem:hero_proof_shard',
  label: '勇者の証片',
  emoji: '🔸',
  main: true,
  owned: 'hero_proof_shard'
}, {
  item: 'gameItem:session_ticket',
  label: 'セッション券',
  emoji: '🎫',
  main: true,
  owned: 'session_ticket'
}, {
  item: 'gameItem:skip_ticket_jo',
  label: 'スキップチケット・序',
  emoji: '⏩',
  main: true,
  owned: 'skip_ticket_jo'
}, {
  item: 'gameItem:skip_ticket_ha',
  label: 'スキップチケット・破',
  emoji: '⏩',
  main: true,
  owned: 'skip_ticket_ha'
}, {
  item: 'gameItem:skip_ticket_kyu',
  label: 'スキップチケット・急',
  emoji: '⏩',
  main: true,
  owned: 'skip_ticket_kyu'
}, {
  item: 'gameItem:training_ticket',
  label: 'トレーニングチケット',
  emoji: '🏋️',
  main: true,
  owned: 'training_ticket'
}, {
  item: 'dyeMock',
  label: '染色もどき',
  emoji: '🎨',
  main: true,
  owned: 'dye_mock'
}, {
  item: 'card:shard',
  label: '戦術カードのかけら',
  emoji: '🧩',
  card: 'shards'
}, {
  item: 'card:ticket',
  label: 'カードパック券',
  emoji: '🎟️',
  card: 'tickets'
}, {
  item: 'card:catalog',
  label: 'バトルカードカタログ',
  emoji: '📘',
  card: 'catalogs'
}]);
const cardCupItemOf = item => CARD_CUP_ITEMS.find(x => x.item === item) || null;
const cardCupReadCount = text => {
  const digits = String(text == null ? '' : text).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).split(/[.．。]/)[0].replace(/[^0-9]/g, '');
  const n = parseInt(digits, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const cardCupReadSplit = text => String(text == null ? '' : text).split(/[,，、・\s　]+/).map(cardCupReadCount).filter(x => x > 0).slice(0, 8);
const cardCupItemText = (item, amount) => {
  const it = cardCupItemOf(item);
  return `${it ? `${it.emoji} ${it.label}` : item} ${Number(amount || 0).toLocaleString()}`;
};
const CARD_CUP_ITEMS_NG = Object.freeze([['ブリーダーP', '2度と手に入らない物'], ['マスモン・円盤石・アシストカード', 'ひとつずつの物で、育てた中身がある'], ['アイコン・フレーム・着替え', '1度手に入れたら外さない物'], ['バトルカード(1枚ずつ)', 'これから(番号ごとの預かりが要る)'], ['経験値・ランク・記録', '持ち物ではない']]);
const cardCupGiftReward = (item, amount) => {
  const n = Math.floor(Number(amount));
  if (!(n > 0)) return null;
  if (item === 'diamond' || item === 'beatPoint' || item === 'rainbowPsyche' || item === 'rainbowTranscendFruit' || item === 'dyeMock') return {
    type: item,
    amount: n
  };
  const m = /^gameItem:([a-z0-9_]{1,40})$/.exec(String(item || ''));
  return m ? {
    type: 'gameItem',
    itemId: m[1],
    amount: n
  } : null;
};
const cardCupHave = (item, main, card) => {
  const it = cardCupItemOf(item);
  if (!it) return 0;
  const n = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;
  if (it.card) return n(card && card[it.card]);
  if (item === 'diamond') return n(main && main.gold);
  if (item === 'beatPoint') return n(main && main.beatPoints);
  return n(main && main.ownedItems && main.ownedItems[it.owned]);
};
const cardCupNonce = () => {
  try {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    return Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (_) {
    return Array.from({
      length: 32
    }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  }
};
const cardCupNormalizeWallet = raw => {
  if (!Array.isArray(raw)) return [];
  const states = ['sending', 'held', 'returned', 'claiming', 'claimed', 'elsewhere', 'none'];
  return raw.filter(r => r && typeof r.cup === 'string' && /^[a-z0-9_-]{1,32}$/.test(r.cup) && ['prize', 'fee', 'claim'].includes(r.kind) && typeof r.nonce === 'string' && /^[0-9a-f]{32,64}$/.test(r.nonce) && states.includes(r.state)).map(r => ({
    cup: r.cup,
    kind: r.kind,
    nonce: r.nonce,
    state: r.state,
    at: Number.isFinite(r.at) ? r.at : 0,
    ...(r.kind !== 'claim' ? {
      item: typeof r.item === 'string' ? r.item : '',
      amount: Number.isInteger(r.amount) && r.amount > 0 ? r.amount : 0
    } : {}),
    ...(typeof r.name === 'string' ? {
      name: r.name.slice(0, 40)
    } : {}),
    ...(typeof r.icon === 'string' ? {
      icon: r.icon.slice(0, 64)
    } : {}),
    ...(r.card === true ? {
      card: true
    } : {}),
    ...(r.gift === true ? {
      gift: true
    } : {}),
    ...(Array.isArray(r.items) ? {
      items: r.items.filter(x => x && typeof x.item === 'string' && Number.isInteger(x.amount) && x.amount > 0).slice(0, 20)
    } : {})
  })).slice(-CARD_CUP_WALLET_MAX);
};
const cardCupWalletPut = (list, rec) => {
  const rest = list.filter(r => r.nonce !== rec.nonce);
  const next = [...rest, rec];
  if (next.length <= CARD_CUP_WALLET_MAX) return next;
  const done = ['held', 'returned', 'claimed', 'elsewhere', 'none'];
  const drop = next.findIndex(r => done.includes(r.state) && r.nonce !== rec.nonce);
  return drop >= 0 ? next.filter((_, i) => i !== drop) : next.slice(-CARD_CUP_WALLET_MAX);
};
const cardCupWalletEntry = async rec => {
  const raw = await storeGet(CARD_CUP_WALLET_KEY, null, false);
  if (raw !== null && raw !== undefined && !Array.isArray(raw)) return null;
  return {
    key: CARD_CUP_WALLET_KEY,
    before: raw === undefined ? null : raw,
    next: cardCupWalletPut(cardCupNormalizeWallet(raw), rec)
  };
};
const cardCupWalletLoad = async () => {
  try {
    return cardCupNormalizeWallet(await storeGet(CARD_CUP_WALLET_KEY, null, false));
  } catch (_) {
    return [];
  }
};
const cardCupWalletSet = async rec => {
  const e = await cardCupWalletEntry(rec);
  if (!e) return false;
  return saveStoredValuesOrRollback([e], storeGet, storeSet);
};
const cardCupPrizeRpc = async (fn, body) => {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify(body)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
};
const cardCupPrizeItemsList = async () => {
  const r = await cardCupPrizeRpc('card_cup_prize_items_list', {});
  return Array.isArray(r) ? r.filter(x => x && cardCupItemOf(x.item)).map(x => ({
    item: x.item,
    label: cardCupItemOf(x.item).label
  })) : null;
};
const cardCupPrizeView = async (cup, owner) => {
  const v = await cardCupPrizeRpc('card_cup_prize_view', {
    p_cup: cup,
    p_owner: owner || null
  });
  if (!v || typeof v !== 'object') return null;
  const items = (a, k) => Array.isArray(a) ? a.filter(x => x && cardCupItemOf(x.item) && Number(x[k]) > 0).map(x => ({
    ...x,
    [k]: Math.floor(Number(x[k]))
  })) : [];
  const split = Array.isArray(v.split) && v.split.every(x => Number.isInteger(x) && x > 0) ? v.split.slice(0, 8) : [70, 30];
  return {
    fee: v.fee && cardCupItemOf(v.fee.item) && Number(v.fee.amount) > 0 ? {
      item: v.fee.item,
      amount: Math.floor(Number(v.fee.amount))
    } : null,
    split,
    pool: items(v.pool, 'total'),
    givers: items(v.givers, 'amount').map(g => ({
      name: cardCupText(g.name, 40) || 'ブリーダー',
      icon: typeof g.icon === 'string' ? g.icon : null,
      item: g.item,
      amount: g.amount,
      host: g.host === true
    })),
    hosts: Array.isArray(v.hosts) ? v.hosts.filter(h => h && typeof h.id === 'string').map(h => ({
      id: h.id,
      name: cardCupText(h.name, 40) || 'ブリーダー',
      icon: typeof h.icon === 'string' ? h.icon : null,
      state: h.state === 'joined' ? 'joined' : 'invited'
    })) : [],
    me: {
      host: !!(v.me && v.me.host),
      invited: !!(v.me && v.me.invited),
      claimed: !!(v.me && v.me.claimed)
    },
    code: typeof v.code === 'string' && /^[0-9]{6}$/.test(v.code) ? v.code : null,
    payouts: Array.isArray(v.payouts) ? items(v.payouts, 'amount').filter(x => typeof x.id === 'string') : null
  };
};
const cardCupShares = (total, split, ranks) => {
  const k = Math.max(1, Math.min(split.length, ranks));
  const pct = split.slice(0, k);
  for (let i = k; i < split.length; i++) pct[0] += split[i];
  const each = pct.map(p => Math.floor(total * p / 100));
  each[0] += total - each.reduce((a, b) => a + b, 0);
  return each;
};
const CARD_CUP_SPLITS = Object.freeze([{
  id: 'all',
  label: '優勝が全部',
  split: [100]
}, {
  id: '73',
  label: '7:3',
  split: [70, 30]
}, {
  id: '631',
  label: '6:3:1',
  split: [60, 30, 10]
}, {
  id: '532',
  label: '5:3:2',
  split: [50, 30, 20]
}]);
const cardCupApply = async (adapters, item, amount, extra) => {
  const it = cardCupItemOf(item);
  if (!it) return false;
  const fn = it.card ? adapters.card : adapters.main;
  return typeof fn === 'function' ? !!(await fn([{
    item,
    amount
  }], extra)) : false;
};
const cardCupDepositSettle = async (adapters, rec, reply) => {
  const kept = reply === 'ok' || reply === 'dup';
  if (kept) {
    await cardCupWalletSet({
      ...rec,
      state: 'held',
      at: Date.now()
    });
    return 'ok';
  }
  if (reply === null || reply === undefined) return 'pending';
  const e = await cardCupWalletEntry({
    ...rec,
    state: 'returned',
    at: Date.now()
  });
  if (!e) return 'pending';
  const back = await cardCupApply(adapters, rec.item, rec.amount, [e]);
  return back ? reply : 'pending';
};
const cardCupGive = async (adapters, cup, item, amount, have) => {
  if (!(amount > 0) || amount > have) return 'short';
  const rec = {
    cup,
    kind: 'prize',
    item,
    amount,
    nonce: cardCupNonce(),
    state: 'sending',
    at: Date.now()
  };
  const e = await cardCupWalletEntry(rec);
  if (!e || !(await cardCupApply(adapters, item, -amount, [e]))) return 'save';
  const reply = await cardCupPrizeRpc('card_cup_deposit', {
    p_cup: cup,
    p_owner: adapters.owner,
    p_key: adapters.key,
    p_item: item,
    p_amount: amount,
    p_nonce: rec.nonce
  });
  return cardCupDepositSettle(adapters, rec, reply);
};
const cardCupJoinPaid = async (adapters, cup, fee, have) => {
  if (!fee) {
    const r = await cardCupPrizeRpc('card_cup_join_pay', {
      p_cup: cup,
      p_owner: adapters.owner,
      p_key: adapters.key,
      p_name: adapters.name,
      p_icon: adapters.icon,
      p_nonce: cardCupNonce()
    });
    return r === 'nofee' || r === 'ok' ? 'ok' : r || 'off';
  }
  if (fee.amount > have) return 'short';
  const rec = {
    cup,
    kind: 'fee',
    item: fee.item,
    amount: fee.amount,
    nonce: cardCupNonce(),
    state: 'sending',
    at: Date.now(),
    name: adapters.name,
    icon: adapters.icon || undefined
  };
  const e = await cardCupWalletEntry(rec);
  if (!e || !(await cardCupApply(adapters, fee.item, -fee.amount, [e]))) return 'save';
  const reply = await cardCupPrizeRpc('card_cup_join_pay', {
    p_cup: cup,
    p_owner: adapters.owner,
    p_key: adapters.key,
    p_name: adapters.name,
    p_icon: adapters.icon,
    p_nonce: rec.nonce
  });
  if (reply === 'nofee' || reply === 'paid') {
    const r = await cardCupDepositSettle(adapters, rec, 'refund');
    return r === 'pending' ? 'pending' : 'ok';
  }
  return cardCupDepositSettle(adapters, rec, reply);
};
const cardCupResume = async adapters => {
  const list = await cardCupWalletLoad();
  let n = 0;
  for (const rec of list.filter(r => r.state === 'sending')) {
    const reply = rec.kind === 'prize' ? await cardCupPrizeRpc('card_cup_deposit', {
      p_cup: rec.cup,
      p_owner: adapters.owner,
      p_key: adapters.key,
      p_item: rec.item,
      p_amount: rec.amount,
      p_nonce: rec.nonce
    }) : await cardCupPrizeRpc('card_cup_join_pay', {
      p_cup: rec.cup,
      p_owner: adapters.owner,
      p_key: adapters.key,
      p_name: rec.name || adapters.name,
      p_icon: rec.icon || adapters.icon,
      p_nonce: rec.nonce
    });
    const r = rec.kind === 'fee' && (reply === 'nofee' || reply === 'paid') ? await cardCupDepositSettle(adapters, rec, 'refund') : await cardCupDepositSettle(adapters, rec, reply);
    if (r !== 'pending') n += 1;
  }
  for (const rec of list.filter(r => r.kind === 'claim' && r.state === 'claiming')) {
    if ((await cardCupClaim(adapters, rec.cup, '')).status === 'ok') n += 1;
  }
  return n;
};
const cardCupClaim = async (adapters, cup, cupName) => {
  const list = await cardCupWalletLoad();
  let rec = list.find(r => r.kind === 'claim' && r.cup === cup);
  if (rec && rec.state !== 'claiming') return {
    status: rec.state === 'claimed' ? 'ok' : rec.state,
    items: rec.items || [],
    reason: 'done'
  };
  if (!rec) {
    rec = {
      cup,
      kind: 'claim',
      nonce: cardCupNonce(),
      state: 'claiming',
      at: Date.now()
    };
    if (!(await cardCupWalletSet(rec))) return {
      status: 'pending',
      items: []
    };
  }
  const r = await cardCupPrizeRpc('card_cup_claim', {
    p_cup: cup,
    p_owner: adapters.owner,
    p_key: adapters.key,
    p_nonce: rec.nonce
  });
  if (!r || typeof r !== 'object') return {
    status: 'pending',
    items: []
  };
  if (r.status === 'wait') return {
    status: 'wait',
    items: []
  };
  if (r.status === 'claimed') {
    await cardCupWalletSet({
      ...rec,
      state: 'elsewhere',
      at: Date.now()
    });
    return {
      status: 'elsewhere',
      items: []
    };
  }
  if (r.status !== 'ok') return {
    status: r.status || 'off',
    items: []
  };
  const items = (Array.isArray(r.items) ? r.items : []).filter(x => x && cardCupItemOf(x.item) && Number.isInteger(x.amount) && x.amount > 0);
  rec = {
    ...rec,
    items
  };
  if (!items.length) {
    await cardCupWalletSet({
      ...rec,
      state: 'none',
      at: Date.now()
    });
    return {
      status: 'none',
      items: [],
      reason: r.reason
    };
  }
  const cards = items.filter(x => cardCupItemOf(x.item).card);
  if (cards.length && !rec.card) {
    const e = await cardCupWalletEntry({
      ...rec,
      card: true
    });
    if (!e || typeof adapters.card !== 'function' || !(await adapters.card(cards, [e]))) return {
      status: 'pending',
      items
    };
    rec = {
      ...rec,
      card: true
    };
  }
  const mains = items.filter(x => cardCupItemOf(x.item).main).map(x => cardCupGiftReward(x.item, x.amount)).filter(Boolean);
  if (mains.length && !rec.gift) {
    const gift = {
      id: `card_cup_${cup}`,
      title: `個人杯「${cardCupText(cupName, 20) || '個人杯'}」の${r.reason === 'refund' ? '返却' : 'ごほうび'}`,
      source: 'cardCup',
      rewards: mains
    };
    const e = await cardCupWalletEntry({
      ...rec,
      gift: true
    });
    if (!e || typeof adapters.gift !== 'function' || !(await adapters.gift(gift, [e]))) return {
      status: 'pending',
      items
    };
    rec = {
      ...rec,
      gift: true
    };
  }
  await cardCupWalletSet({
    ...rec,
    state: 'claimed',
    at: Date.now()
  });
  return {
    status: 'ok',
    items,
    reason: r.reason
  };
};
const CARD_CUP_PRIZE_MSG = Object.freeze({
  ok: 'できました',
  short: '持っている数が足りません',
  save: 'この端末に保存できませんでした',
  pending: '通信が途切れました。次に開いたとき、もう1度送ります(持ち物は預けたままです)',
  closed: '受付は終わりました',
  locked: 'デッキを登録した端末でだけできます',
  bad: '内容を確かめてください',
  paid: '参加費を払った人がいるので、もう変えられません',
  notfriend: 'フレンドだけ誘えます',
  host: '主催は外せません',
  none: 'もう返事をしています',
  full: '人数がいっぱいです',
  many: '出ている個人杯が3つあります',
  nodeck: 'デッキ登録をしてから参加してください',
  off: '通信できませんでした。もう1度お試しください',
  nothing: 'この個人杯で受け取る物はありません',
  elsewhere: 'ほかの端末で受け取り済みです',
  got: '受け取りました。本編の持ち物はギフトボックスから受け取ってください',
  wait: 'まだ受け取れません(結果が出てから)'
});
const CardCupPrizePanel = ({
  c,
  v,
  now,
  selfId,
  prize,
  reload,
  getAdapters
}) => {
  const [items, setItems] = useState(null);
  const [have, setHave] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [pick, setPick] = useState(null);
  const [feeItem, setFeeItem] = useState('');
  const [feeAmount, setFeeAmount] = useState(0);
  const [split, setSplit] = useState(null);
  const [friends, setFriends] = useState(null);
  const [claimed, setClaimed] = useState(null);
  const open = c.status === 'entry' && now < c.entryUntil;
  const hostish = !!(prize && prize.me.host);
  useEffect(() => {
    void cardCupPrizeItemsList().then(setItems);
  }, []);
  const refreshHave = async () => {
    try {
      const a = await getAdapters();
      setHave(a.have);
      return a;
    } catch (_) {
      return null;
    }
  };
  useEffect(() => {
    void (async () => {
      const a = await refreshHave();
      if (a && a.owner && a.key) {
        const n = await cardCupResume(a);
        if (n) await reload();
      }
    })();
  }, [c.id]);
  useEffect(() => {
    void cardCupWalletLoad().then(w => {
      const r = w.find(x => x.kind === 'claim' && x.cup === c.id && x.state === 'claimed');
      if (r) setClaimed(r.items || []);
    });
  }, [c.id]);
  useEffect(() => {
    if (prize) {
      setFeeItem(prize.fee ? prize.fee.item : '');
      setFeeAmount(prize.fee ? prize.fee.amount : 0);
      setSplit(prize.split);
    }
  }, [prize && JSON.stringify([prize.fee, prize.split])]);
  if (!prize) return null;
  const run = async fn => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const r = await fn();
      setMsg(CARD_CUP_PRIZE_MSG[r] || CARD_CUP_PRIZE_MSG.off);
      await refreshHave();
      await reload();
    } finally {
      setBusy(false);
    }
  };
  const haveOf = item => cardCupHave(item, have && have.main, have && have.card);
  const hostIds = new Set([c.hostId, ...prize.hosts.filter(h => h.state === 'joined').map(h => h.id)]);
  const players = Math.max(1, c.max - v.entries.filter(e => hostIds.has(e.ownerId)).length - (v.entries.some(e => e.ownerId === c.hostId) ? 0 : 1));
  const poolFull = prize.pool.map(p => ({
    ...p,
    total: p.total + (prize.fee && prize.fee.item === p.item ? prize.fee.amount * Math.max(0, players - v.entries.filter(e => !hostIds.has(e.ownerId)).length) : 0)
  }));
  if (prize.fee && !poolFull.some(p => p.item === prize.fee.item)) poolFull.push({
    item: prize.fee.item,
    total: prize.fee.amount * players
  });
  const shares = total => cardCupShares(total, prize.split, players);
  const giveOptions = items || [];
  const feeOptions = items || [];
  const chip = on => `rounded-full border px-2.5 py-1 text-[12px] font-black ${on ? 'border-amber-300 bg-amber-500/30 text-amber-50' : 'border-white/15 bg-slate-900 text-slate-300'}`;
  const shown = c.status === 'done' && (c.mode === 'live' || now >= c.startAt);
  const myPay = prize.payouts ? prize.payouts.filter(p => p.id === selfId) : [];
  const canClaim = (shown || c.status === 'closed') && !claimed;
  return React.createElement("div", {
    "data-card-cup-prize": true,
    className: "space-y-2 rounded-2xl border-2 border-amber-500/60 bg-slate-950/70 p-2.5"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-200"
  }, "ごほうび"), !prize.pool.length && !prize.fee && React.createElement("p", {
    className: "text-[12px] font-bold text-slate-400"
  }, "この個人杯にはごほうびはありません(ランキングにも入りません)"), prize.pool.map(p => React.createElement("div", {
    key: p.item,
    "data-card-cup-pool": p.item,
    className: "flex items-center justify-between text-[13px] font-black text-white"
  }, React.createElement("span", null, cardCupItemText(p.item, 0).replace(/ 0$/, '')), React.createElement("span", {
    className: "text-amber-200"
  }, p.total.toLocaleString()))), prize.givers.length > 0 && React.createElement("div", {
    "data-card-cup-givers": true,
    className: "text-[11px] font-bold text-slate-400"
  }, React.createElement("p", null, "出した人"), React.createElement("ul", {
    className: "mt-0.5 space-y-0.5"
  }, prize.givers.map((g, i) => React.createElement("li", {
    key: i,
    "data-card-cup-giver": true,
    className: "flex items-center gap-1.5"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "w-4 shrink-0 text-center"
  }, g.icon || '🙂'), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-slate-300"
  }, g.name), g.host && React.createElement("span", {
    className: "shrink-0 rounded bg-amber-400/20 px-1 text-[10px] text-amber-200"
  }, "主催"), React.createElement("span", {
    className: "shrink-0 whitespace-nowrap text-slate-200"
  }, cardCupItemText(g.item, g.amount)))))), prize.fee && React.createElement("p", {
    "data-card-cup-fee": true,
    className: "text-[12px] font-black text-sky-100"
  }, `参加費 ${cardCupItemText(prize.fee.item, prize.fee.amount)}(主催・主催仲間は払いません)`), (prize.pool.length > 0 || prize.fee) && React.createElement("div", {
    "data-card-cup-split": true,
    className: "space-y-0.5 text-[12px] font-bold text-slate-200"
  }, prize.split.map((pct, i) => React.createElement("div", {
    key: i,
    className: "flex justify-between gap-2"
  }, React.createElement("span", {
    className: "shrink-0 whitespace-nowrap"
  }, `${i + 1}位 ${pct}%`), React.createElement("span", {
    className: "min-w-0 text-right text-slate-300"
  }, (() => {
    const t = poolFull.map(p => {
      const s = shares(p.total)[i] || 0;
      return s > 0 ? cardCupItemText(p.item, s) : null;
    }).filter(Boolean);
    return t.length ? t.map((x, k) => React.createElement("span", {
      key: k,
      className: "whitespace-nowrap"
    }, `${x}${k < t.length - 1 ? '・' : ''}`)) : '−';
  })()))), React.createElement("p", {
    className: "text-[11px] text-slate-400"
  }, `${players}人そろったときの見込み。主催・主催仲間は受け取りません(その分は次の順位の人へ)`)), prize.me.invited && open && React.createElement("div", {
    "data-card-cup-invited": true,
    className: "space-y-1.5 rounded-xl bg-amber-500/15 p-2"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-amber-100"
  }, "主催仲間に誘われています"), React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-card-cup-cohost-accept": true,
    disabled: busy,
    onClick: () => run(async () => {
      const a = await getAdapters();
      return cardCupPrizeRpc('card_cup_cohost_answer', {
        p_cup: c.id,
        p_owner: a.owner,
        p_key: a.key,
        p_accept: true,
        p_name: a.name,
        p_icon: a.icon
      });
    }),
    className: "rounded-xl bg-amber-400 py-2 text-[13px] font-black text-slate-950"
  }, "受ける"), React.createElement("button", {
    type: "button",
    "data-card-cup-cohost-decline": true,
    disabled: busy,
    onClick: () => run(async () => {
      const a = await getAdapters();
      return cardCupPrizeRpc('card_cup_cohost_answer', {
        p_cup: c.id,
        p_owner: a.owner,
        p_key: a.key,
        p_accept: false,
        p_name: a.name,
        p_icon: a.icon
      });
    }),
    className: "rounded-xl border border-white/20 bg-slate-800 py-2 text-[13px] font-black text-slate-200"
  }, "断る"))), hostish && open && React.createElement(React.Fragment, null, prize.code && !v.me && React.createElement("p", {
    "data-card-cup-cohost-code": true,
    className: "text-[13px] font-black text-amber-200"
  }, "合言葉 ", React.createElement("span", {
    className: "text-[18px] tracking-[0.3em] text-amber-100"
  }, prize.code)), React.createElement("div", {
    "data-card-cup-give": true,
    className: "space-y-1.5 rounded-xl bg-white/5 p-2"
  }, React.createElement("b", {
    className: "block text-[12px] font-black text-slate-200"
  }, "出す物を足す(あなたの持ち物から預ける)"), React.createElement("div", {
    className: "flex flex-wrap gap-1"
  }, giveOptions.map(x => React.createElement("button", {
    key: x.item,
    type: "button",
    "data-card-cup-give-item": x.item,
    onClick: () => setPick({
      item: x.item,
      amount: haveOf(x.item)
    }),
    className: chip(pick && pick.item === x.item)
  }, cardCupItemOf(x.item).emoji, " ", x.label))), pick && React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement("input", {
    "data-card-cup-give-amount": true,
    inputMode: "numeric",
    pattern: "[0-9]*",
    enterKeyHint: "done",
    autoComplete: "off",
    value: pick.amount,
    onChange: e => setPick({
      ...pick,
      amount: cardCupReadCount(e.target.value)
    }),
    className: "w-24 rounded-lg border border-slate-600 bg-slate-900 px-2 py-1.5 text-[14px] font-black text-white"
  }), React.createElement("small", {
    className: "min-w-0 flex-1 text-[11px] font-bold text-slate-400"
  }, `持っている ${haveOf(pick.item).toLocaleString()}`), React.createElement("button", {
    type: "button",
    "data-card-cup-give-go": true,
    disabled: busy || !(pick.amount > 0),
    onClick: () => run(async () => {
      const a = await getAdapters();
      if (!a.owner || !a.key) return 'locked';
      return cardCupGive(a, c.id, pick.item, pick.amount, haveOf(pick.item));
    }),
    className: "shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-[13px] font-black text-slate-950 disabled:opacity-50"
  }, "預ける"))), React.createElement("div", {
    "data-card-cup-fee-set": true,
    className: "space-y-1.5 rounded-xl bg-white/5 p-2"
  }, React.createElement("b", {
    className: "block text-[12px] font-black text-slate-200"
  }, "参加費と配る割合"), React.createElement("div", {
    className: "flex flex-wrap gap-1"
  }, React.createElement("button", {
    type: "button",
    "data-card-cup-fee-item": "",
    onClick: () => {
      setFeeItem('');
      setFeeAmount(0);
    },
    className: chip(!feeItem)
  }, "なし"), feeOptions.map(x => React.createElement("button", {
    key: x.item,
    type: "button",
    "data-card-cup-fee-item": x.item,
    onClick: () => {
      setFeeItem(x.item);
      setFeeAmount(Math.max(1, feeAmount));
    },
    className: chip(feeItem === x.item)
  }, cardCupItemOf(x.item).emoji, " ", x.label))), feeItem && React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement("input", {
    "data-card-cup-fee-amount": true,
    inputMode: "numeric",
    pattern: "[0-9]*",
    enterKeyHint: "done",
    autoComplete: "off",
    value: feeAmount,
    onChange: e => setFeeAmount(cardCupReadCount(e.target.value)),
    className: "w-24 rounded-lg border border-slate-600 bg-slate-900 px-2 py-1.5 text-[14px] font-black text-white"
  }), React.createElement("small", {
    className: "text-[11px] font-bold text-slate-400"
  }, "参加する人が払う量")), React.createElement("div", {
    className: "flex flex-wrap gap-1"
  }, CARD_CUP_SPLITS.map(s => React.createElement("button", {
    key: s.id,
    type: "button",
    "data-card-cup-split-pick": s.id,
    onClick: () => setSplit(s.split),
    className: chip(split && split.join() === s.split.join())
  }, s.label))), React.createElement("input", {
    "data-card-cup-split-custom": true,
    value: (split || []).join(','),
    onChange: e => setSplit(cardCupReadSplit(e.target.value)),
    placeholder: "自分で決める(例 60,30,10)",
    className: "w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-1.5 text-[13px] font-bold text-white"
  }), React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-400"
  }, `1位から順に・合計100%(いま ${(split || []).reduce((a, b) => a + b, 0)}%)`), React.createElement("button", {
    type: "button",
    "data-card-cup-fee-go": true,
    disabled: busy || !split || split.reduce((a, b) => a + b, 0) !== 100,
    onClick: () => run(async () => {
      const a = await getAdapters();
      return cardCupPrizeRpc('card_cup_prize_set', {
        p_cup: c.id,
        p_owner: a.owner,
        p_key: a.key,
        p_fee_item: feeItem || null,
        p_fee_amount: feeItem ? feeAmount : 0,
        p_split: split
      });
    }),
    className: "w-full rounded-lg bg-amber-400 py-1.5 text-[13px] font-black text-slate-950 disabled:opacity-50"
  }, "この内容で決める")), React.createElement("div", {
    "data-card-cup-cohosts": true,
    className: "space-y-1 rounded-xl bg-white/5 p-2"
  }, React.createElement("b", {
    className: "block text-[12px] font-black text-slate-200"
  }, "主催仲間(フレンドから何人でも。杯の取り消しは主催だけ)"), prize.hosts.map(h => React.createElement("div", {
    key: h.id,
    "data-card-cup-cohost": h.id,
    className: "flex items-center gap-2 text-[12px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 truncate"
  }, `${h.name}${h.state === 'invited' ? '(返事待ち)' : ''}`), React.createElement("button", {
    type: "button",
    "data-card-cup-cohost-remove": h.id,
    disabled: busy,
    onClick: () => run(async () => {
      const a = await getAdapters();
      return cardCupPrizeRpc('card_cup_cohost_remove', {
        p_cup: c.id,
        p_owner: a.owner,
        p_key: a.key,
        p_target: h.id
      });
    }),
    className: "shrink-0 rounded-md border border-white/15 px-2 py-0.5 text-[11px] font-black text-slate-300"
  }, "外す"))), friends === null ? React.createElement("button", {
    type: "button",
    "data-card-cup-friends": true,
    onClick: () => {
      void (async () => {
        setFriends([]);
        setFriends(typeof sbFetchFriendRoster === 'function' ? await sbFetchFriendRoster(selfId).catch(() => []) : []);
      })();
    },
    className: "w-full rounded-lg border border-sky-400/60 bg-sky-950 py-1.5 text-[12px] font-black text-sky-100"
  }, "フレンドから誘う") : friends.filter(f => f.otherId !== c.hostId && !prize.hosts.some(h => h.id === f.otherId)).map(f => React.createElement("div", {
    key: f.otherId,
    className: "flex items-center gap-2 text-[12px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 truncate"
  }, f.userName), React.createElement("button", {
    type: "button",
    "data-card-cup-cohost-invite": f.otherId,
    disabled: busy,
    onClick: () => run(async () => {
      const a = await getAdapters();
      return cardCupPrizeRpc('card_cup_cohost_invite', {
        p_cup: c.id,
        p_owner: a.owner,
        p_key: a.key,
        p_friend: f.otherId
      });
    }),
    className: "shrink-0 rounded-md bg-sky-500 px-2 py-0.5 text-[11px] font-black text-slate-950"
  }, "誘う"))))), shown && myPay.length > 0 && !claimed && React.createElement("p", {
    "data-card-cup-mypay": true,
    className: "text-[13px] font-black text-amber-100"
  }, `あなたのごほうび: ${myPay.map(p => cardCupItemText(p.item, p.amount)).join('・')}`), canClaim && (prize.me.claimed ? React.createElement("p", {
    className: "text-[12px] font-bold text-slate-400"
  }, "受け取り済みです") : React.createElement(PlateButton, {
    wide: true,
    "data-card-cup-claim": true,
    disabled: busy,
    onClick: () => run(async () => {
      const a = await getAdapters();
      if (!a.owner || !a.key) return 'locked';
      const r = await cardCupClaim(a, c.id, c.name);
      if (r.status === 'ok' || r.status === 'none') setClaimed(r.items);
      return {
        ok: r.items.length ? 'got' : 'nothing',
        none: 'nothing',
        wait: 'wait',
        elsewhere: 'elsewhere',
        pending: 'pending'
      }[r.status] || 'off';
    }),
    gain: "ギフトボックスへ"
  }, c.status === 'closed' ? '預けた物を戻す' : 'ごほうびを受け取る')), claimed && React.createElement("p", {
    "data-card-cup-claimed": true,
    className: "text-[12px] font-black text-emerald-200",
    style: JA_WRAP_STYLE
  }, jaWrap(claimed.length ? `受け取りました: ${claimed.map(x => cardCupItemText(x.item, x.amount)).join('・')}(本編の持ち物はギフトボックスから)` : 'この個人杯で受け取る物はありません')), msg && React.createElement("p", {
    "data-card-cup-prize-msg": true,
    className: "rounded-lg bg-slate-900 p-1.5 text-[12px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)));
};
const DEBUG_TRIALS = [{
  id: 'beat_quest_preview',
  added: '2026-12-13',
  area: 'モンヒロビート',
  key: 'mh_beat_quest_preview_proto',
  on: '1',
  title: '🎵 ビートクエストを試す',
  note: 'モンヒロビートの「ダンジョン」「無限回廊」の2枚が1枚の入口にまとまり、開くとビートクエストを選べます。切にすると今の2枚に戻ります(遊んだ記録は残ります)',
  when: 'モンヒロビートを開き直したときから'
}, {
  id: 'rhythm_mon_ab1',
  added: '2026-10-27',
  area: 'モンヒロビート',
  key: 'mh_rhythm_mon_ab_v1',
  on: '1',
  title: '🎵 モンスターノーツのかくつき調べ(1)',
  note: 'モンスターノーツを取ったときの演出を、1回目は跳ね・2回目は能力名・3回目は光の輪だけ出さず、4回目はいつもどおりにします。マスモン4体で遊ぶと、どの回にかくついたかが記録に残ります',
  when: '次の演奏から'
}, {
  id: 'rhythm_mon_ab2',
  added: '2026-10-27',
  area: 'モンヒロビート',
  key: 'mh_rhythm_mon_ab_v1',
  on: '2',
  title: '🎵 モンスターノーツのかくつき調べ(2)',
  note: 'モンスターノーツを取ったときの演出を、1回目は金色の光・2回目は音・3回目はカットインだけ出さず、4回目は全部出しません。マスモン4体で遊ぶと、どの回にかくついたかが記録に残ります',
  when: '次の演奏から'
}, {
  id: 'rhythm_mon_layers',
  added: '2026-10-16',
  area: 'モンヒロビート',
  key: 'mh_rhythm_mon_layers_v1',
  on: 'on',
  title: '🎵 モンスターノーツのかくつきの手当て',
  note: 'モンスターノーツを取ったときに大きくなる両サイドのマスモンと光の輪を、曲の前から用意しておきます(見た目は変わりません)。入と切で同じ曲を1回ずつ遊ぶと、どちらがかくつかないかを記録で比べられます',
  when: '次の演奏から'
}, {
  id: 'bgm_light',
  added: '2026-10-16',
  area: '音',
  key: 'mh_bgm_light_v1',
  on: 'on',
  title: '🔊 場面のBGMを軽く持つ',
  note: 'タイトル・ホーム・バトルなどの BGM を軽くして(少しこもることがあります)、持つ曲を2本までにします。長く遊んだときのメモリ不足の手当てです。モンヒロビートの曲・効果音は変わりません',
  when: '次に BGM が切り替わったときから'
}, {
  id: 'rhythm_floor3d',
  added: '2026-10-16',
  area: 'モンヒロビート',
  key: 'mh_rhythm_floor3d_proto_v1',
  on: 'on',
  title: '🎵 床と空中の見た目',
  note: '地上のノーツを道の床に平たく貼り付け、空中のノーツを厚みのある箱にして床に影を落とします。判定の位置・時刻・指の扱いは変わりません',
  when: '次の演奏から'
}, {
  id: 'rhythm_floor3d2',
  added: '2026-10-16',
  area: 'モンヒロビート',
  key: 'mh_rhythm_floor3d_proto_v1',
  on: 'on2',
  title: '🎵 床と空中の見た目(試作2)',
  note: '色を抜いても高さで見分けられるように、空中のノーツの真下の床に濃い影と白い導線を出し、箱を宙に立てます。空中スライドは床の影と帯の下の薄い幕で浮いたリボンにします。判定は変わりません',
  when: '次の演奏から'
}, {
  id: 'rhythm_floor3d3',
  added: '2026-10-16',
  area: 'モンヒロビート',
  key: 'mh_rhythm_floor3d_proto_v1',
  on: 'on3',
  title: '🎵 床と空中の見た目(試作3・立体)',
  note: '空中の層を道と同じ遠近のガラスの床として見せ、道の両端に床と空中をつなぐ柱を立てます。空中のノーツは厚い立方体、空中スライドは厚みのある管に。床にはっきりした影。色・判定は変わりません',
  when: '次の演奏から'
}, {
  id: 'rhythm_floor3d_c3b',
  added: '2026-10-16',
  area: 'モンヒロビート',
  key: 'mh_rhythm_floor3d_proto_v1',
  on: 'c3b',
  title: '🎵 空中の見た目(案3+カメラを寝かせる)',
  note: '案3の見た目に加えて、カメラを寝かせて道を奥へ深くします(遠くのノーツは小さく、手前で速く近づきます)。押す場所も同じ計算でそろって変わるので、見た目と押す場所はずれません。判定の時刻・色は変わりません',
  when: '次の演奏から'
}, {
  id: 'rhythm_floor3d_c3',
  added: '2026-10-16',
  area: 'モンヒロビート',
  key: 'mh_rhythm_floor3d_proto_v1',
  on: 'c3',
  title: '🎵 空中の見た目(案3・明るい板と光の帯)',
  note: '空中のタップを明るく薄い板と光る縁に、空中スライドを白い芯から手の色がにじむ半透明の光の帯にします(参考動画の見やすさに寄せた見た目)。地上と道は今のまま。色・判定は変わりません',
  when: '次の演奏から'
}];
const DEBUG_TRIALS_SEEN_KEY = 'mh_debug_trials_seen_v1';
const tacticsHateProtoOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.tacticsHate === true;
const monsterTypeProtoOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.tacticsHate === true;
const debugTrialRead = trial => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(trial.key) === trial.on;
  } catch (e) {
    return false;
  }
};
const debugTrialWrite = (trial, on) => {
  try {
    if (on) localStorage.setItem(trial.key, trial.on);else localStorage.removeItem(trial.key);
  } catch (e) {}
  return debugTrialRead(trial);
};
const debugTrialsSeen = () => {
  try {
    const v = JSON.parse(localStorage.getItem(DEBUG_TRIALS_SEEN_KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch (e) {
    return [];
  }
};
const debugTrialsMarkSeen = id => {
  try {
    const seen = debugTrialsSeen();
    if (!seen.includes(id)) localStorage.setItem(DEBUG_TRIALS_SEEN_KEY, JSON.stringify([...seen, id].slice(-100)));
  } catch (e) {}
};
const debugTrialsOrdered = seen => DEBUG_TRIALS.map((t, i) => ({
  t,
  i,
  fresh: !seen.includes(t.id)
})).sort((a, b) => Number(b.fresh) - Number(a.fresh) || String(b.t.added).localeCompare(String(a.t.added)) || a.i - b.i).map(x => ({
  ...x.t,
  fresh: x.fresh
}));
function DebugTrialsPanel({
  onChange,
  bare = false
}) {
  const [, setTick] = useState(0);
  const seen = debugTrialsSeen();
  const list = debugTrialsOrdered(seen);
  if (!list.length) return null;
  const toggle = (trial, on) => {
    debugTrialWrite(trial, on);
    debugTrialsMarkSeen(trial.id);
    setTick(n => n + 1);
    try {
      if (onChange) onChange(trial, on);
    } catch (e) {}
  };
  return React.createElement("section", {
    "data-debug-trials": true,
    className: bare ? '' : 'rounded-2xl border-2 border-lime-400/60 bg-lime-950/30 p-3'
  }, !bare && React.createElement("h3", {
    className: "text-[12px] font-black text-lime-200"
  }, "🧪 確認待ちの試作", React.createElement("small", {
    className: "ml-1 text-[9px] font-bold text-lime-100/70"
  }, "(", list.length, ")")), React.createElement("p", {
    className: "mt-0.5 text-[9px] font-bold leading-relaxed text-lime-100/75"
  }, "iPhone で確かめてほしい試作です。「入」にして遊び、気になる所があれば「切」で元に戻せます。新しいものほど上に出ます。"), React.createElement("div", {
    className: "mt-2 space-y-2"
  }, list.map(trial => {
    const on = debugTrialRead(trial);
    return React.createElement("div", {
      key: trial.id,
      "data-debug-trial": trial.id,
      "data-debug-trial-on": on ? '1' : '0',
      "data-debug-trial-new": trial.fresh ? '1' : undefined,
      className: "rounded-xl border border-white/10 bg-slate-950/60 p-2.5"
    }, React.createElement("div", {
      className: "flex items-start gap-2"
    }, React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block text-[12px] font-black text-white"
    }, trial.fresh && React.createElement("span", {
      "data-debug-trial-new-badge": true,
      className: "mr-1 rounded bg-rose-500 px-1 py-px align-middle text-[8px] font-black text-white"
    }, "NEW"), trial.title), React.createElement("small", {
      className: "mt-0.5 block text-[9px] font-bold text-slate-400"
    }, trial.area, "・", trial.added, "・", trial.when)), React.createElement("span", {
      "data-debug-trial-state": true,
      className: `shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${on ? 'bg-lime-400 text-slate-900' : 'bg-slate-700 text-slate-200'}`
    }, "いま ", on ? '入' : '切')), React.createElement("p", {
      className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-300"
    }, trial.note), React.createElement("div", {
      className: "mt-2 flex gap-2"
    }, [[true, '入'], [false, '切']].map(([value, label]) => React.createElement("button", {
      key: label,
      type: "button",
      "data-debug-trial-set": value ? 'on' : 'off',
      "aria-pressed": on === value,
      onClick: () => toggle(trial, value),
      className: `min-h-[40px] flex-1 rounded-xl text-[12px] font-black active:scale-95 ${on === value ? 'bg-lime-400 text-slate-900' : 'border border-white/20 bg-slate-900 text-slate-200'}`
    }, label))));
  })));
}
if (typeof ASSISTANT_LIFE_LINKS !== 'undefined' && ASSISTANT_LIFE_LINKS) ASSISTANT_LIFE_LINKS.marketPerkToday = assistantMarketPerkToday;
