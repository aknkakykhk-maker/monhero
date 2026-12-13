const PLAYER_RANK_KINDS = Object.freeze({
  beat: {
    label: 'ビートランク',
    icon: '🎵',
    pill: 'bg-cyan-700 text-cyan-50',
    accent: 'text-cyan-200',
    bar: 'from-cyan-400 to-fuchsia-300',
    border: 'border-cyan-300/50',
    panel: 'bg-slate-900/85'
  },
  card: {
    label: 'カードランク',
    icon: '🃏',
    pill: 'bg-amber-700 text-amber-50',
    accent: 'text-amber-200',
    bar: 'from-emerald-400 to-amber-300',
    border: 'border-amber-300/50',
    panel: 'bg-slate-900/85'
  }
});
const playerRankKind = kind => PLAYER_RANK_KINDS[kind] || PLAYER_RANK_KINDS.beat;
const playerRankTier = rank => {
  const r = Math.max(1, Math.floor(Number(rank) || 1));
  if (r >= 50) return {
    t: 5,
    name: 'レインボー'
  };
  if (r >= 30) return {
    t: 4,
    name: 'アメジスト'
  };
  if (r >= 20) return {
    t: 3,
    name: 'ゴールド'
  };
  if (r >= 10) return {
    t: 2,
    name: 'シルバー'
  };
  return {
    t: 1,
    name: 'ブロンズ'
  };
};
const PLAYER_RANK_BADGE_CSS = `
.mh-prb{display:inline-flex;align-items:center;gap:6px}
.mh-prb-shield{position:relative;width:52px;height:58px;flex:none;filter:drop-shadow(0 3px 0 rgba(0,0,0,.45)) drop-shadow(0 0 10px var(--prb-glow))}
.mh-prb-shield::before{content:"";position:absolute;inset:0;clip-path:polygon(50% 0,100% 18%,100% 70%,50% 100%,0 70%,0 18%);background:var(--prb-rim)}
.mh-prb-shield::after{content:"";position:absolute;inset:3px;clip-path:polygon(50% 0,100% 18%,100% 70%,50% 100%,0 70%,0 18%);background:var(--prb-face)}
.mh-prb-gloss{position:absolute;inset:3px 3px 50% 3px;z-index:2;clip-path:polygon(50% 0,100% 18%,100% 100%,0 100%,0 18%);background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,.05))}
.mh-prb-num{position:absolute;inset:-2.7% 0 2.7% 0;z-index:3;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px;color:#fff;-webkit-text-stroke:5px var(--prb-ink);paint-order:stroke fill;letter-spacing:-.04em;line-height:1}
.mh-prb-num.mh-prb-w3{font-size:20px}
/* 2026-10-30 社長「数字の位置がセンターずれ」: 字の上下の余白(字体ごとに違う)を切り落として数字そのものを真ん中に置き、
   盾は下が長く尖っていて見た目の重心が箱の真ん中より上(約47%)なので、数字の箱(.mh-prb-num)を盾の高さの2.7%だけ上へずらす。
   字間を詰めた分(最後の字のうしろも詰まる)は右に足して打ち消す */
.mh-prb-digits{display:inline-block;text-box:trim-both cap alphabetic;padding-right:.04em}
.mh-prb-tag{display:flex;flex-direction:column;line-height:1.05}
.mh-prb-kind{white-space:nowrap;font-size:10px;font-weight:900;color:var(--prb-label);letter-spacing:.08em}
.mh-prb-name{white-space:nowrap;font-size:14px;font-weight:900;color:#fff;-webkit-text-stroke:3px var(--prb-ink);paint-order:stroke fill}
.mh-prb.mh-prb-s .mh-prb-shield{width:32px;height:36px}.mh-prb.mh-prb-s .mh-prb-shield::after{inset:2px}
.mh-prb.mh-prb-s .mh-prb-num{font-size:16px;-webkit-text-stroke:3.5px var(--prb-ink)}.mh-prb.mh-prb-s .mh-prb-num.mh-prb-w3{font-size:12px}
.mh-prb.mh-prb-s .mh-prb-name{font-size:12px}.mh-prb.mh-prb-s .mh-prb-kind{display:none}
.mh-prb.mh-prb-xs{gap:4px}.mh-prb.mh-prb-xs .mh-prb-shield{width:18px;height:20px;filter:drop-shadow(0 1px 0 rgba(0,0,0,.45)) drop-shadow(0 0 5px var(--prb-glow))}.mh-prb.mh-prb-xs .mh-prb-shield::after{inset:1.5px}
.mh-prb.mh-prb-xs .mh-prb-num{font-size:10px;-webkit-text-stroke:2.5px var(--prb-ink)}.mh-prb.mh-prb-xs .mh-prb-num.mh-prb-w3{font-size:8px}
.mh-prb.mh-prb-xs .mh-prb-name{font-size:10px;-webkit-text-stroke:2.5px var(--prb-ink)}.mh-prb.mh-prb-xs .mh-prb-kind{display:none}
.mh-prb-t1{--prb-rim:linear-gradient(160deg,#fde2c4,#9a4b1c 55%,#5a250b);--prb-face:linear-gradient(160deg,#e08a4a,#8a3f12);--prb-ink:#3b1406;--prb-glow:rgba(234,138,74,.55);--prb-label:#fbbf8a}
.mh-prb-t2{--prb-rim:linear-gradient(160deg,#ffffff,#94a3b8 55%,#475569);--prb-face:linear-gradient(160deg,#cbd5e1,#64748b);--prb-ink:#1e293b;--prb-glow:rgba(203,213,225,.6);--prb-label:#e2e8f0}
.mh-prb-t3{--prb-rim:linear-gradient(160deg,#fff7c2,#f59e0b 55%,#92400e);--prb-face:linear-gradient(160deg,#fcd34d,#d97706);--prb-ink:#5b2a03;--prb-glow:rgba(251,191,36,.7);--prb-label:#fde68a}
.mh-prb-t4{--prb-rim:linear-gradient(160deg,#f5d0fe,#a21caf 55%,#4a044e);--prb-face:linear-gradient(160deg,#c084fc,#6d28d9);--prb-ink:#2e1065;--prb-glow:rgba(192,132,252,.75);--prb-label:#f0abfc}
.mh-prb-t5{--prb-rim:conic-gradient(from 0deg,#f43f5e,#f59e0b,#84cc16,#06b6d4,#8b5cf6,#f43f5e);--prb-face:linear-gradient(160deg,#1e1b4b,#0f172a);--prb-ink:#000;--prb-glow:rgba(255,255,255,.8);--prb-label:#fff}
`;
const ensurePlayerRankBadgeCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-player-rank-badge-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-player-rank-badge-css';
    el.textContent = PLAYER_RANK_BADGE_CSS;
    document.head.appendChild(el);
  } catch (_) {}
};
function PlayerRankBadge({
  kind = 'beat',
  rank = 1,
  size = 'lg',
  showName = true
}) {
  ensurePlayerRankBadgeCss();
  const k = playerRankKind(kind);
  const r = Math.max(1, Math.floor(Number(rank) || 1));
  const tier = playerRankTier(r);
  const text = r.toLocaleString();
  return React.createElement("span", {
    "data-player-rank-badge": kind,
    "data-player-rank-tier": tier.t,
    "aria-label": `${k.label} ${r}`,
    className: `mh-prb mh-prb-t${tier.t}${size === 'sm' ? ' mh-prb-s' : size === 'xs' ? ' mh-prb-xs' : ''}`
  }, React.createElement("span", {
    className: "mh-prb-shield",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "mh-prb-gloss"
  }), React.createElement("b", {
    "data-player-rank-value": true,
    className: `mh-prb-num${text.length >= 3 ? ' mh-prb-w3' : ''}`
  }, React.createElement("span", {
    className: "mh-prb-digits"
  }, text))), showName && React.createElement("span", {
    className: "mh-prb-tag",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "mh-prb-kind"
  }, tier.name), React.createElement("span", {
    className: "mh-prb-name"
  }, k.label)));
}
function PlayerRankGauge({
  kind = 'beat',
  info,
  note = ''
}) {
  const k = playerRankKind(kind);
  const into = Math.max(0, Number(info && info.into) || 0),
    need = Math.max(1, Number(info && info.need) || 1);
  return React.createElement("div", {
    "data-player-rank-gauge": kind
  }, React.createElement("div", {
    className: "h-2 overflow-hidden rounded-full bg-slate-700",
    role: "progressbar",
    "aria-label": "次のランクまで",
    "aria-valuemin": 0,
    "aria-valuemax": need,
    "aria-valuenow": into
  }, React.createElement("i", {
    className: `block h-full rounded-full bg-gradient-to-r ${k.bar}`,
    style: {
      width: `${Math.min(100, Math.round(into / need * 100))}%`
    }
  })), React.createElement("div", {
    className: "mt-0.5 flex justify-between gap-2 text-[10px] font-bold text-slate-300"
  }, React.createElement("span", {
    className: "tabular-nums"
  }, `${into.toLocaleString()} / ${need.toLocaleString()}`), React.createElement("span", {
    className: "min-w-0 text-right",
    style: JA_WRAP_STYLE
  }, jaWrap(note || `次まで ${(need - into).toLocaleString()}`))));
}
function PlayerRankPanel({
  kind = 'beat',
  xp = 0,
  note = '',
  sub = ''
}) {
  const k = playerRankKind(kind);
  const info = playerRankInfo(xp);
  return React.createElement("section", {
    "data-player-rank-panel": kind,
    className: `rounded-2xl border px-3 py-2 ${k.border} ${k.panel}`
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(PlayerRankBadge, {
    kind: kind,
    rank: info.rank,
    size: "lg"
  }), React.createElement("small", {
    className: "ml-auto shrink-0 text-[11px] font-black text-slate-200 tabular-nums"
  }, `次まで ${(info.need - info.into).toLocaleString()}`)), React.createElement("div", {
    className: "mt-1.5"
  }, React.createElement(PlayerRankGauge, {
    kind: kind,
    info: info,
    note: note || ' '
  })), sub && React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-snug text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(sub)));
}
function PlayerRankStrip({
  kind = 'beat',
  xp = 0,
  size = 'sm'
}) {
  const k = playerRankKind(kind);
  const info = playerRankInfo(xp);
  return React.createElement("div", {
    "data-player-rank-strip": kind,
    className: "flex min-w-0 items-center gap-1.5"
  }, React.createElement(PlayerRankBadge, {
    kind: kind,
    rank: info.rank,
    size: size
  }), React.createElement("div", {
    className: "h-1.5 min-w-[40px] flex-1 overflow-hidden rounded-full bg-slate-700/80",
    role: "progressbar",
    "aria-label": "次のランクまで",
    "aria-valuemin": 0,
    "aria-valuemax": info.need,
    "aria-valuenow": info.into
  }, React.createElement("i", {
    className: `block h-full rounded-full bg-gradient-to-r ${k.bar}`,
    style: {
      width: `${Math.min(100, Math.round(info.into / info.need * 100))}%`
    }
  })), React.createElement("small", {
    className: "shrink-0 whitespace-nowrap text-[9px] font-black text-slate-300 tabular-nums"
  }, `次のランクまで あと${(info.need - info.into).toLocaleString()}`));
}
const PLAYER_RANK_REWARDS_STEP = 30;
function PlayerRankRewards({
  kind = 'beat',
  rank = 1,
  rewardsOf,
  cls = ''
}) {
  const k = playerRankKind(kind);
  const cur = Math.max(1, Math.floor(Number(rank) || 1));
  const [last, setLast] = React.useState(Math.max(50, cur + 50));
  const boxRef = React.useRef(null),
    curRef = React.useRef(null);
  React.useEffect(() => {
    const box = boxRef.current,
      row = curRef.current;
    if (box && row) box.scrollTop = Math.max(0, row.offsetTop - 4);
  }, []);
  const onScroll = e => {
    const b = e.currentTarget;
    if (b.scrollTop + b.clientHeight >= b.scrollHeight - 80) setLast(n => n + PLAYER_RANK_REWARDS_STEP);
  };
  const rows = [];
  for (let r = 2; r <= last; r++) rows.push(r);
  return React.createElement("div", {
    ref: boxRef,
    "data-player-rank-rewards": kind,
    onScroll: onScroll,
    className: `relative max-h-[min(46vh,360px)] overflow-y-auto overscroll-contain rounded-xl bg-black/35 p-1.5 ${cls}`
  }, React.createElement("ul", {
    className: "space-y-1"
  }, rows.map(r => {
    const got = r <= cur,
      next = r === cur + 1,
      items = (typeof rewardsOf === 'function' ? rewardsOf(r, got) : []) || [];
    return React.createElement("li", {
      key: r,
      ref: r === Math.max(2, cur) ? curRef : null,
      "data-player-rank-reward-row": r,
      "data-got": got ? 'true' : 'false',
      className: `flex items-start gap-2 rounded-lg border px-2 py-1.5 ${next ? `${k.border} bg-white/10` : r % 5 === 0 ? 'border-pink-300/40 bg-pink-500/10' : 'border-white/5 bg-slate-900/60'} ${got ? 'opacity-55' : ''}`
    }, React.createElement("div", {
      className: "w-[52px] shrink-0 leading-tight"
    }, React.createElement("b", {
      className: `block text-[12px] font-black tabular-nums ${k.accent}`
    }, `ランク${r}`), got && React.createElement("small", {
      className: "block text-[9px] font-black text-emerald-300"
    }, "✓ もらった"), next && React.createElement("small", {
      className: "block text-[9px] font-black text-amber-200"
    }, "▶ 次")), React.createElement("ul", {
      className: "min-w-0 flex-1 space-y-0.5 text-[11px] font-bold leading-snug text-slate-100"
    }, items.map((g, i) => React.createElement("li", {
      key: i,
      className: "flex items-start gap-1"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "shrink-0"
    }, cardIconNode(g.icon, 12)), React.createElement("span", {
      className: "min-w-0",
      style: JA_WRAP_STYLE
    }, jaWrap(String(g.text || '')), g.bonus && React.createElement("small", {
      className: "ml-1 whitespace-nowrap rounded bg-pink-500/30 px-1 text-[9px] font-black text-pink-100"
    }, "5ランクごとのおまけ"))))));
  })), React.createElement("button", {
    type: "button",
    "data-player-rank-rewards-more": true,
    onClick: () => setLast(n => n + PLAYER_RANK_REWARDS_STEP),
    className: "mt-1.5 min-h-[40px] w-full rounded-lg border border-white/15 bg-slate-800/80 text-[12px] font-black text-slate-200"
  }, `ランク${last + 1}から先も見る`));
}
function PlayerRankDetail({
  kind = 'beat',
  xp = 0,
  rewardsOf,
  how = '',
  onClose = null
}) {
  const k = playerRankKind(kind);
  const info = playerRankInfo(xp);
  const close = () => {
    if (typeof Audio_ !== 'undefined' && Audio_.fgSe) Audio_.fgSe.tap();
    if (onClose) onClose();
  };
  return React.createElement("div", {
    "data-player-rank-detail": kind,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": k.label,
    className: "fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-3",
    onClick: close
  }, React.createElement("div", {
    className: `flex max-h-[calc(var(--mh-vh)-24px)] w-full max-w-[380px] flex-col rounded-2xl border-2 bg-gradient-to-b from-violet-950 to-slate-950 p-3 text-white ${k.border}`,
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex shrink-0 justify-center [@media(max-height:480px)]:hidden"
  }, React.createElement(PlayerRankBadge, {
    kind: kind,
    rank: info.rank,
    size: "lg"
  })), React.createElement("div", {
    className: "hidden shrink-0 justify-center [@media(max-height:480px)]:flex"
  }, React.createElement(PlayerRankBadge, {
    kind: kind,
    rank: info.rank,
    size: "sm"
  })), React.createElement("div", {
    className: "mt-2 shrink-0"
  }, React.createElement(PlayerRankGauge, {
    kind: kind,
    info: info,
    note: `次のランクまで あと${(info.need - info.into).toLocaleString()}`
  })), React.createElement("b", {
    className: `mt-2 block text-[13px] font-black ${k.accent}`
  }, "ランクごとのごほうび"), React.createElement("p", {
    className: "mb-1 text-[10px] font-bold text-slate-300 [@media(max-height:480px)]:hidden",
    style: JA_WRAP_STYLE
  }, jaWrap('ランクが上がると、そのランクの物をもらえます。下へ送ると先のランクも見られます。')), React.createElement(PlayerRankRewards, {
    kind: kind,
    rank: info.rank,
    rewardsOf: rewardsOf,
    cls: "min-h-[96px] shrink"
  }), how && React.createElement("p", {
    className: "mt-2 shrink-0 text-[11px] font-bold leading-relaxed text-slate-300 [@media(max-height:480px)]:hidden",
    style: JA_WRAP_STYLE
  }, jaWrap(how)), React.createElement("button", {
    type: "button",
    "data-player-rank-detail-close": true,
    onClick: close,
    className: "mh-button mt-2 min-h-[44px] w-full shrink-0 rounded-xl text-[14px] font-black"
  }, "閉じる")));
}
function PlayerRankUp({
  kind = 'beat',
  from = 1,
  to = 1,
  gains = []
}) {
  if (!(to > from)) return null;
  return React.createElement("div", {
    "data-player-rank-up": kind,
    className: "rounded-2xl border-2 border-fuchsia-300 bg-gradient-to-b from-violet-700/80 to-indigo-950/90 px-3 py-2 text-center"
  }, React.createElement("small", {
    className: "block text-[10px] font-black tracking-[.2em] text-fuchsia-100"
  }, "RANK UP!"), React.createElement("div", {
    className: "mt-0.5 flex items-center justify-center gap-2"
  }, React.createElement(PlayerRankBadge, {
    kind: kind,
    rank: from,
    size: "sm",
    showName: false
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "font-black text-fuchsia-200"
  }, "→"), React.createElement(PlayerRankBadge, {
    kind: kind,
    rank: to,
    size: "lg"
  })), gains.length > 0 && React.createElement("ul", {
    "data-player-rank-up-gains": true,
    className: "mt-1.5 flex flex-wrap justify-center gap-1.5"
  }, gains.map((g, i) => React.createElement("li", {
    key: i,
    className: "rounded-lg border border-fuchsia-200/40 bg-slate-950/70 px-2 py-0.5 text-[11px] font-black text-amber-100"
  }, g.icon && React.createElement("span", {
    "aria-hidden": "true"
  }, cardIconNode(g.icon, 14), " "), React.createElement("span", {
    style: JA_WRAP_STYLE
  }, jaWrap(String(g.text || '')))))));
}
const PLAYER_RANK_XP_BAR_CSS = `
.mh-prxb{--prxb-a:#22d3ee;--prxb-b:#f0abfc;--prxb-glow:rgba(103,232,249,.9);position:relative;cursor:pointer;user-select:none}
.mh-prxb.gold{--prxb-a:#f59e0b;--prxb-b:#fde68a;--prxb-glow:rgba(253,224,71,.95)}
.mh-prxb-fx{position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:6}
.mh-prxb::after{content:"";position:absolute;inset:-6px;border-radius:16px;background:#fff;opacity:0;pointer-events:none;z-index:7}
.mh-prxb.flash::after{animation:mhPrxbCardFlash .45s ease-out}
.mh-prxb-add{display:inline-block;font-size:22px;font-weight:900;line-height:1.1;color:#fff;-webkit-text-stroke:4px rgba(30,10,60,.9);paint-order:stroke fill;font-variant-numeric:tabular-nums;text-shadow:0 0 12px var(--prxb-glow)}
.mh-prxb-add.bump{animation:mhPrxbBump .22s cubic-bezier(.2,1.8,.4,1),mhPrxbTint .22s ease-out}
.mh-prxb-add.final{animation:mhPrxbFinal .6s cubic-bezier(.2,1.8,.4,1)}
.mh-prxb-chip{display:inline-block;font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.1);color:#e2e8f0;opacity:0;transform:translateY(6px) scale(.8);transition:opacity .18s,transform .25s cubic-bezier(.2,1.6,.4,1)}
.mh-prxb-chip.on{opacity:1;transform:none}
.mh-prxb-chip b{color:#fde68a}
.mh-prxb-track{position:relative}
.mh-prxb-track.shake{animation:mhPrxbShake .28s ease-in-out}
.mh-prxb-bar{position:relative;height:16px;border-radius:999px;background:#1f2937;overflow:hidden;border:2px solid rgba(255,255,255,.18);box-shadow:inset 0 2px 4px rgba(0,0,0,.6)}
.mh-prxb-bar.full{animation:mhPrxbFull .55s ease-out}
.mh-prxb-bar.switch{animation:mhPrxbSwitch .35s ease-out}
.mh-prxb-fill{position:absolute;inset:0 auto 0 0;border-radius:999px;background:linear-gradient(90deg,var(--prxb-a),var(--prxb-b));box-shadow:0 0 12px var(--prxb-glow);transition:width .34s cubic-bezier(.3,.8,.4,1)}
.mh-prxb-fill::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.75) 45%,transparent 60%);background-size:220% 100%;animation:mhPrxbSheen 1.1s linear infinite}
.mh-prxb-fill::before{content:"";position:absolute;inset:0 0 50% 0;background:linear-gradient(180deg,rgba(255,255,255,.45),transparent);border-radius:999px}
.mh-prxb.instant .mh-prxb-fill,.mh-prxb.instant .mh-prxb-tip{transition:none}
.mh-prxb-tip{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:radial-gradient(circle,#fff 0 25%,var(--prxb-glow) 40%,transparent 70%);opacity:0;pointer-events:none;z-index:3;transition:left .34s cubic-bezier(.3,.8,.4,1)}
.mh-prxb-tip.on{opacity:1;animation:mhPrxbTwinkle .25s ease-in-out infinite alternate}
.mh-prxb-up{position:absolute;right:0;top:-18px;font-size:24px;font-weight:900;line-height:1;background:linear-gradient(90deg,#f43f5e,#f59e0b,#fde047,#84cc16,#06b6d4,#8b5cf6,#f43f5e);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:2px rgba(124,45,18,.9);text-shadow:none;filter:drop-shadow(0 0 8px rgba(253,224,71,.9));pointer-events:none;z-index:8;animation:mhPrxbUpPop .5s cubic-bezier(.2,1.8,.4,1) both,mhPrxbUpPulse 1s ease-in-out .5s infinite,mhPrxbRainbow 1.2s linear infinite}
.mh-prxb-spark,.mh-prxb-mote{position:absolute;border-radius:50%;background:#fff;box-shadow:0 0 6px var(--prxb-glow);pointer-events:none;z-index:4}
.mh-prxb-spark{width:5px;height:5px;animation:mhPrxbSpark .55s ease-out forwards}
.mh-prxb-mote{width:4px;height:4px;animation:mhPrxbMote .9s ease-out forwards}
.mh-prxb-boom{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 14px var(--prxb-glow);pointer-events:none;z-index:5;animation:mhPrxbBoom .4s ease-out forwards}
.mh-prxb-ring{position:absolute;left:50%;top:50%;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;border:3px solid var(--prxb-glow);pointer-events:none;z-index:4;animation:mhPrxbRing .6s ease-out forwards}
.mh-prxb-burst,.mh-prxb-rad{position:absolute;border-radius:2px;pointer-events:none;z-index:7}
.mh-prxb-burst{width:7px;height:7px;animation:mhPrxbBurst .8s ease-out forwards}
.mh-prxb-rad{width:8px;height:8px;animation:mhPrxbBurst .9s cubic-bezier(.2,.7,.4,1) forwards}
.mh-prxb-star{position:absolute;z-index:8;color:#fff;font-size:18px;line-height:1;text-shadow:0 0 10px var(--prxb-glow),0 0 18px #fff;pointer-events:none;animation:mhPrxbStar .9s ease-out forwards}
.mh-prxb-fly{position:absolute;z-index:8;font-size:18px;font-weight:900;color:#fde68a;-webkit-text-stroke:3px rgba(30,10,60,.9);paint-order:stroke fill;text-shadow:0 0 10px var(--prxb-glow);pointer-events:none;animation:mhPrxbFly .5s cubic-bezier(.3,.7,.4,1) forwards}
.mh-prxb-newrank{position:absolute;left:50%;top:-6px;z-index:8;font-size:30px;font-weight:900;line-height:1;color:#fff;-webkit-text-stroke:5px rgba(30,10,60,.95);paint-order:stroke fill;text-shadow:0 0 18px var(--prxb-glow);pointer-events:none;animation:mhPrxbNewRank .9s cubic-bezier(.2,1.8,.4,1) forwards}
@keyframes mhPrxbCardFlash{0%{opacity:.85}100%{opacity:0}}
@keyframes mhPrxbBump{0%{transform:scale(1)}50%{transform:scale(1.35)}100%{transform:scale(1)}}
@keyframes mhPrxbTint{0%{color:#fff}40%{color:#fde047}100%{color:#fff}}
@keyframes mhPrxbFinal{0%{transform:scale(1)}35%{transform:scale(1.7);color:#fde047;text-shadow:0 0 24px var(--prxb-glow),0 0 40px #fff}100%{transform:scale(1)}}
@keyframes mhPrxbShake{0%,100%{transform:none}20%{transform:translate(-3px,1px)}40%{transform:translate(3px,-1px)}60%{transform:translate(-2px,0)}80%{transform:translate(2px,0)}}
@keyframes mhPrxbFull{0%{box-shadow:0 0 0 rgba(255,255,255,0)}30%{box-shadow:0 0 26px 8px var(--prxb-glow);background:#fff;border-color:#fff}100%{box-shadow:0 0 0 rgba(255,255,255,0)}}
@keyframes mhPrxbSwitch{0%{background:#fff}100%{background:#1f2937}}
@keyframes mhPrxbSheen{from{background-position:120% 0}to{background-position:-120% 0}}
@keyframes mhPrxbTwinkle{from{transform:scale(.8)}to{transform:scale(1.3)}}
@keyframes mhPrxbUpPop{0%{transform:scale(.2) rotate(-12deg);opacity:0}100%{transform:scale(1) rotate(-6deg);opacity:1}}
@keyframes mhPrxbUpPulse{0%,100%{transform:scale(1) rotate(-6deg)}50%{transform:scale(1.12) rotate(-6deg)}}
@keyframes mhPrxbRainbow{from{background-position:0 0}to{background-position:200% 0}}
@keyframes mhPrxbSpark{to{transform:translate(var(--x),var(--y)) scale(.2);opacity:0}}
@keyframes mhPrxbMote{0%{opacity:0;transform:translate(0,0) scale(.5)}20%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.2)}}
@keyframes mhPrxbBoom{from{transform:scale(.3);opacity:1}to{transform:scale(2.4);opacity:0}}
@keyframes mhPrxbRing{from{transform:scale(.3);opacity:1}to{transform:scale(4.5,2.2);opacity:0}}
@keyframes mhPrxbBurst{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}
@keyframes mhPrxbStar{0%{transform:scale(0) rotate(0);opacity:0}30%{transform:scale(1.4) rotate(90deg);opacity:1}100%{transform:scale(.4) rotate(180deg);opacity:0}}
@keyframes mhPrxbFly{0%{transform:translate(0,0) scale(.6);opacity:0}25%{transform:translate(calc(var(--dx)*.2),-26px) scale(1.25);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.5);opacity:0}}
@keyframes mhPrxbNewRank{0%{transform:translate(-50%,10px) scale(.2);opacity:0}35%{transform:translate(-50%,-14px) scale(1.5);opacity:1}75%{transform:translate(-50%,-10px) scale(1.1);opacity:1}100%{transform:translate(-50%,-22px) scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.mh-prxb *{animation-duration:.01s!important;transition:none!important}.mh-prxb.flash::after{animation:none}}
`;
const ensurePlayerRankXpBarCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-player-rank-xp-bar-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-player-rank-xp-bar-css';
    el.textContent = PLAYER_RANK_XP_BAR_CSS;
    document.head.appendChild(el);
  } catch (_) {}
};
const PLAYER_RANK_XP_COLORS = ['#fde047', '#f0abfc', '#22d3ee', '#fff', '#a3e635'];
const PLAYER_RANK_XP_TICK_GAP_MS = 90;
const playerRankXpTickDue = (run, now) => {
  if (!run || !Number.isFinite(now)) return false;
  if (Number.isFinite(run.lastTickAt) && now - run.lastTickAt < PLAYER_RANK_XP_TICK_GAP_MS) return false;
  run.lastTickAt = now;
  return true;
};
const playerRankXpFinalSe = (rankUp, hasFullFx) => !(rankUp && hasFullFx);
function PlayerRankXpBar({
  kind = 'beat',
  award,
  onFull = null,
  onDone = null,
  onStart = null,
  hold = false
}) {
  ensurePlayerRankXpBarCss();
  const k = playerRankKind(kind);
  const add = Math.max(0, Math.floor(Number(award && award.add) || 0));
  const toXp = playerRankSafeXp(award && award.xp);
  const fromXp = Math.max(0, toXp - add);
  const parts = React.useMemo(() => {
    const list = (Array.isArray(award && award.parts) ? award.parts : []).filter(p => p && Number(p.xp) > 0).map(p => ({
      label: String(p.label || ''),
      xp: Math.floor(Number(p.xp))
    }));
    const sum = list.reduce((a, p) => a + p.xp, 0);
    if (sum < add) list.push({
      label: '経験値',
      xp: add - sum
    });
    return list;
  }, [add]);
  const startInfo = playerRankInfo(fromXp),
    endInfo = playerRankInfo(toXp);
  const rankUp = endInfo.rank > startInfo.rank;
  const [view, setView] = React.useState({
    rank: startInfo.rank,
    into: startInfo.into,
    shown: 0,
    chips: 0,
    up: false,
    instant: true,
    tip: false,
    done: false
  });
  const rootRef = React.useRef(null),
    trackRef = React.useRef(null),
    fxRef = React.useRef(null),
    addRef = React.useRef(null),
    chipRefs = React.useRef([]);
  const runRef = React.useRef({
    timers: [],
    fullSent: false,
    doneSent: false,
    running: true
  });
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    if (seen) return undefined;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver !== 'function') {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) setSeen(true);
    }, {
      threshold: 0.6
    });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  const se = name => {
    try {
      const bank = typeof Audio_ !== 'undefined' ? Audio_.fgSe || Audio_.se : null;
      if (bank && typeof bank[name] === 'function') bank[name]();
    } catch (_) {}
  };
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    runRef.current.timers.push(id);
    return id;
  };
  const spawn = (host, cls, style, ms) => {
    if (!host) return;
    const e = document.createElement('i');
    e.className = cls;
    Object.entries(style).forEach(([kk, v]) => e.style.setProperty(kk, v));
    host.appendChild(e);
    setTimeout(() => e.remove(), ms);
    return e;
  };
  const pct = (rank, into) => Math.min(100, into / playerRankNeed(rank) * 100);
  const tipX = () => {
    const tr = trackRef.current;
    if (!tr) return 0;
    const fill = tr.querySelector('.mh-prxb-fill');
    return fill ? fill.getBoundingClientRect().right - tr.getBoundingClientRect().left : 0;
  };
  const sparks = n => {
    const tr = trackRef.current;
    if (!tr) return;
    const x = tipX();
    for (let i = 0; i < n; i++) spawn(tr, 'mh-prxb-spark', {
      left: `${x - 2}px`,
      top: '6px',
      '--x': `${-10 - Math.random() * 30}px`,
      '--y': `${Math.random() * 28 - 14}px`
    }, 600);
  };
  const motes = () => {
    const tr = trackRef.current;
    if (!tr) return;
    const w = Math.max(20, tipX());
    for (let i = 0; i < 3; i++) spawn(tr, 'mh-prxb-mote', {
      left: `${Math.random() * w}px`,
      top: `${3 + Math.random() * 10}px`,
      '--x': `${Math.random() * 30 - 15}px`,
      '--y': `${-14 - Math.random() * 26}px`
    }, 950);
  };
  const boom = () => {
    const tr = trackRef.current;
    if (!tr) return;
    spawn(tr, 'mh-prxb-boom', {
      left: `${tipX()}px`,
      top: '8px'
    }, 420);
    sparks(12);
    tr.classList.remove('shake');
    void tr.offsetWidth;
    tr.classList.add('shake');
  };
  const flyIn = (i, amount) => {
    const root = rootRef.current,
      fx = fxRef.current,
      chip = chipRefs.current[i],
      tr = trackRef.current;
    if (!root || !fx || !chip || !tr) return;
    const cr = root.getBoundingClientRect(),
      hr = chip.getBoundingClientRect(),
      trr = tr.getBoundingClientRect();
    const e = spawn(fx, 'mh-prxb-fly', {
      left: `${hr.left - cr.left + hr.width / 2 - 14}px`,
      top: `${hr.top - cr.top - 4}px`,
      '--dx': `${trr.left - cr.left + tipX() - (hr.left - cr.left + hr.width / 2)}px`,
      '--dy': `${trr.top - hr.top + 6}px`
    }, 560);
    if (e) e.textContent = `+${amount}`;
  };
  const fullBurst = () => {
    const root = rootRef.current,
      fx = fxRef.current,
      tr = trackRef.current;
    if (!root || !fx || !tr) return;
    const bar = tr.querySelector('.mh-prxb-bar');
    if (bar) {
      bar.classList.remove('full');
      void bar.offsetWidth;
      bar.classList.add('full');
    }
    root.classList.remove('flash');
    void root.offsetWidth;
    root.classList.add('flash');
    spawn(tr, 'mh-prxb-ring', {}, 650);
    const w = tr.clientWidth;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2,
        d = 30 + Math.random() * 60;
      spawn(tr, 'mh-prxb-burst', {
        left: `${Math.random() * w}px`,
        top: '6px',
        background: PLAYER_RANK_XP_COLORS[i % 5],
        '--x': `${Math.cos(a) * d}px`,
        '--y': `${Math.sin(a) * d - 20}px`,
        '--r': `${Math.random() * 540}deg`
      }, 850);
    }
    const cr = root.getBoundingClientRect(),
      trr = tr.getBoundingClientRect(),
      ox = cr.width / 2,
      oy = trr.top - cr.top + 8;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2,
        d = 60 + Math.random() * Math.max(cr.width, cr.height) * 0.6;
      spawn(fx, 'mh-prxb-rad', {
        left: `${ox}px`,
        top: `${oy}px`,
        background: PLAYER_RANK_XP_COLORS[i % 5],
        '--x': `${Math.cos(a) * d}px`,
        '--y': `${Math.sin(a) * d}px`,
        '--r': `${Math.random() * 720}deg`
      }, 950);
    }
    for (let j = 0; j < 7; j++) later(() => {
      const st = spawn(fx, 'mh-prxb-star', {
        left: `${Math.random() * Math.max(0, cr.width - 20)}px`,
        top: `${Math.random() * Math.max(0, cr.height - 20)}px`
      }, 950);
      if (st) st.textContent = '✦';
    }, j * 70);
  };
  const newRankPop = rank => {
    const e = spawn(trackRef.current, 'mh-prxb-newrank', {}, 950);
    if (e) e.textContent = String(rank);
  };
  const bumpAdd = cls => {
    const a = addRef.current;
    if (!a) return;
    a.classList.remove('bump', 'final');
    void a.offsetWidth;
    a.classList.add(cls);
  };
  const sendFull = () => {
    if (rankUp && !runRef.current.fullSent) {
      runRef.current.fullSent = true;
      if (onFull) onFull();
    }
  };
  const sendDone = () => {
    if (!runRef.current.doneSent) {
      runRef.current.doneSent = true;
      if (onDone) onDone();
    }
  };
  const finish = () => {
    runRef.current.running = false;
    runRef.current.timers.forEach(clearTimeout);
    runRef.current.timers = [];
    setView({
      rank: endInfo.rank,
      into: endInfo.into,
      shown: add,
      chips: parts.length,
      up: rankUp,
      instant: true,
      tip: false,
      done: true
    });
    sendFull();
    sendDone();
  };
  React.useEffect(() => {
    if (!seen || hold || !(add > 0) || !runRef.current.running) return undefined;
    const run = runRef.current;
    if (onStart) onStart();
    const moteTimer = setInterval(() => {
      if (!run.running) {
        clearInterval(moteTimer);
        return;
      }
      motes();
    }, 90);
    later(() => setView(v => ({
      ...v,
      instant: false
    })), 40);
    let t = 250,
      cum = 0,
      crossed = false;
    parts.forEach((p, i) => {
      const before = cum;
      cum += p.xp;
      const crossesHere = !crossed && fromXp + cum >= fromXp - startInfo.into + playerRankNeed(startInfo.rank);
      later(() => setView(v => ({
        ...v,
        chips: i + 1
      })), t);
      later(() => flyIn(i, p.xp), t + 80);
      later(() => {
        const t0 = performance.now();
        let last = -1;
        const step = now => {
          if (!run.running) return;
          const kk = Math.min(1, (now - t0) / 320),
            val = Math.round(before + p.xp * kk);
          if (val !== last) {
            last = val;
            setView(v => ({
              ...v,
              shown: val
            }));
            bumpAdd('bump');
            if (playerRankXpTickDue(run, now)) se('xpTick');
          }
          if (kk < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        boom();
        if (crossesHere) {
          setView(v => ({
            ...v,
            tip: true,
            into: playerRankNeed(startInfo.rank)
          }));
          later(() => {
            fullBurst();
            se('levelUp');
            setView(v => ({
              ...v,
              up: true
            }));
            sendFull();
          }, 340);
          later(() => {
            const mid = playerRankInfo(fromXp + cum);
            setView(v => ({
              ...v,
              rank: mid.rank,
              into: 0,
              instant: true
            }));
            const bar = trackRef.current && trackRef.current.querySelector('.mh-prxb-bar');
            if (bar) {
              bar.classList.remove('switch');
              void bar.offsetWidth;
              bar.classList.add('switch');
            }
            newRankPop(mid.rank);
            later(() => {
              setView(v => ({
                ...v,
                instant: false,
                into: mid.into
              }));
              sparks(6);
            }, 60);
          }, 820);
        } else {
          const mid = playerRankInfo(fromXp + cum);
          setView(v => ({
            ...v,
            tip: true,
            rank: mid.rank,
            into: mid.into
          }));
          sparks(6);
        }
        later(() => setView(v => ({
          ...v,
          tip: false
        })), crossesHere ? 1000 : 420);
      }, t + 320);
      if (crossesHere) crossed = true;
      t += crossesHere ? 1150 : 480;
    });
    later(() => {
      bumpAdd('final');
      sparks(10);
      if (playerRankXpFinalSe(rankUp, !!onFull)) se('trainingReward');
    }, t + 150);
    later(() => {
      run.running = false;
      setView(v => ({
        ...v,
        done: true
      }));
      sendDone();
    }, t + 250);
    return () => {
      run.running = false;
      clearInterval(moteTimer);
      run.timers.forEach(clearTimeout);
    };
  }, [seen, hold]);
  const need = playerRankNeed(view.rank);
  const w = `${pct(view.rank, view.into)}%`;
  return React.createElement("div", {
    ref: rootRef,
    "data-player-rank-xp-bar": kind,
    "data-player-rank-xp-bar-done": view.done ? 'true' : 'false',
    className: `mh-prxb${kind === 'card' ? ' gold' : ''}${view.instant ? ' instant' : ''}`,
    role: "button",
    tabIndex: 0,
    "aria-label": view.done ? `${k.label} 経験値 +${add}` : '押すと最後まで飛ばす',
    onClick: () => {
      if (!view.done) finish();
    },
    onKeyDown: e => {
      if ((e.key === 'Enter' || e.key === ' ') && !view.done) {
        e.preventDefault();
        finish();
      }
    }
  }, React.createElement("div", {
    className: "flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
  }, React.createElement("span", {
    className: `self-center rounded-full px-2 py-0.5 text-[10px] font-black ${k.pill}`
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, cardIconNode(k.icon, 12), " "), k.label), React.createElement("b", {
    ref: addRef,
    "data-player-rank-gain-add": true,
    className: "mh-prxb-add"
  }, `経験値 +${view.shown.toLocaleString()}`), React.createElement("span", {
    className: "text-[12px] font-black text-white tabular-nums"
  }, view.up ? `(ランク${startInfo.rank}→${endInfo.rank})` : `(ランク${view.rank})`)), parts.length > 1 && React.createElement("div", {
    "data-player-rank-gain-parts": true,
    className: "mb-3 mt-1.5 flex flex-wrap gap-1.5"
  }, parts.map((p, i) => React.createElement("span", {
    key: i,
    ref: el => {
      chipRefs.current[i] = el;
    },
    className: `mh-prxb-chip${i < view.chips ? ' on' : ''}`
  }, p.label, " ", React.createElement("b", null, `+${p.xp}`)))), React.createElement("div", {
    ref: trackRef,
    className: "mh-prxb-track"
  }, React.createElement("div", {
    className: "mh-prxb-bar",
    role: "progressbar",
    "aria-label": "次のランクまで",
    "aria-valuemin": 0,
    "aria-valuemax": need,
    "aria-valuenow": view.into
  }, React.createElement("i", {
    className: "mh-prxb-fill",
    style: {
      width: w
    }
  })), React.createElement("i", {
    className: `mh-prxb-tip${view.tip ? ' on' : ''}`,
    style: {
      left: w
    }
  }), view.up && React.createElement("span", {
    className: "mh-prxb-up",
    "aria-hidden": "true"
  }, "RANK UP!")), React.createElement("div", {
    "data-player-rank-xp-left": true,
    className: "mt-1 text-right text-[10px] font-bold text-slate-300 tabular-nums"
  }, `次のランクまで あと ${(need - view.into).toLocaleString()}`), React.createElement("div", {
    ref: fxRef,
    className: "mh-prxb-fx",
    "aria-hidden": "true"
  }));
}
function PlayerRankGain({
  kind = 'beat',
  award,
  next = '',
  onFull = null,
  onDone = null,
  onStart = null,
  hold = false
}) {
  const [done, setDone] = React.useState(false);
  if (!award || !(award.add > 0)) return null;
  const k = playerRankKind(kind);
  const up = award.to > award.from;
  return React.createElement("section", {
    "data-player-rank-gain": kind,
    className: `relative my-3 space-y-1.5 rounded-2xl border p-3 pt-4 text-left ${k.border} ${k.panel}`
  }, React.createElement(PlayerRankXpBar, {
    kind: kind,
    award: award,
    hold: hold,
    onFull: onFull,
    onStart: onStart,
    onDone: () => {
      setDone(true);
      if (onDone) onDone();
    }
  }), next && React.createElement("p", {
    "data-player-rank-gain-next": true,
    className: "text-[10px] font-bold text-slate-300"
  }, "次は ", String(next).split('・').map((part, i) => React.createElement("span", {
    key: i,
    className: "inline-block whitespace-nowrap"
  }, `${i ? '・' : ''}${part}`))), up && done && React.createElement(PlayerRankUp, {
    kind: kind,
    from: award.from,
    to: award.to,
    gains: award.gains || []
  }));
}
function PlayerRankRow({
  kind = 'beat',
  place = null,
  icon = null,
  name = '',
  rank = 1,
  xp = 0,
  mine = false
}) {
  const k = playerRankKind(kind);
  return React.createElement("li", {
    "data-player-rank-row": kind,
    "data-player-rank-mine": mine ? 'true' : undefined,
    className: `flex items-center gap-2 rounded-xl border px-2 py-1.5 ${mine ? `border-2 ${k.border} bg-cyan-950/50` : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: `w-9 shrink-0 text-center text-sm font-black tabular-nums ${place === 1 ? 'text-amber-300' : 'text-slate-200'}`
  }, place ? place.toLocaleString() : '—'), icon, React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-xs font-black text-white"
  }, name, mine ? '(あなた)' : ''), React.createElement("span", {
    className: "flex shrink-0 flex-col items-end gap-0.5"
  }, React.createElement(PlayerRankBadge, {
    kind: kind,
    rank: rank,
    size: "sm",
    showName: false
  }), React.createElement("small", {
    className: "block text-[9px] font-bold text-slate-400 tabular-nums"
  }, `経験値 ${playerRankSafeXp(xp).toLocaleString()}`)));
}
function PlayerRankBoard({
  kind = 'beat',
  fetchTop,
  fetchMine,
  renderIcon = null,
  selfBreederId = '',
  selfXp = 0,
  reloadKey = 0
}) {
  const [board, setBoard] = React.useState({
    status: 'loading',
    top: [],
    mine: null
  });
  React.useEffect(() => {
    let alive = true;
    setBoard(b => ({
      ...b,
      status: b.top.length ? 'ready' : 'loading'
    }));
    (async () => {
      try {
        const [top, mine] = await Promise.all([fetchTop ? fetchTop() : null, fetchMine ? fetchMine().catch(() => null) : null]);
        if (!alive) return;
        if (top === null) {
          setBoard({
            status: 'closed',
            top: [],
            mine: null
          });
          return;
        }
        setBoard({
          status: 'ready',
          top,
          mine
        });
      } catch (_) {
        if (alive) setBoard(b => ({
          ...b,
          status: b.top.length ? 'ready' : 'error'
        }));
      }
    })();
    return () => {
      alive = false;
    };
  }, [reloadKey]);
  const label = playerRankKind(kind).label;
  const iconOf = e => renderIcon ? renderIcon({
    icon: e.icon,
    profileFrame: e.profileFrame,
    userName: e.name,
    breederId: e.breederId
  }) : null;
  if (board.status === 'loading') return React.createElement("p", {
    "data-player-rank-board": "loading",
    className: "px-3 py-6 text-center text-xs font-black text-slate-400"
  }, "読み込んでいます…");
  if (board.status === 'closed') return React.createElement("p", {
    "data-player-rank-board": "closed",
    className: "px-3 py-6 text-center text-xs font-black text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`${label}のランキングは準備中です。`));
  if (board.status === 'error') return React.createElement("p", {
    "data-player-rank-board": "error",
    className: "px-3 py-6 text-center text-xs font-black text-rose-300",
    style: JA_WRAP_STYLE
  }, jaWrap('ランキングを読み込めませんでした。電波のよいところで「更新」を押してください。'));
  const selfId = selfBreederId || board.mine && board.mine.breederId || '';
  const inTop = !!selfId && board.top.some(e => e.breederId === selfId);
  return React.createElement("div", {
    "data-player-rank-board": kind,
    className: "space-y-2 px-3 py-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('ランクの高い順。同じランクなら、経験値の合計が多い順です(上位100人とあなた)。')), board.top.length === 0 ? React.createElement("p", {
    className: "py-4 text-center text-xs font-black text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`まだだれも載っていません。${kind === 'card' ? 'MFバトルカードで対戦する' : '曲を遊ぶ'}と、ここに載ります。`)) : React.createElement("ol", {
    className: "space-y-1.5"
  }, board.top.map((e, i) => React.createElement(PlayerRankRow, {
    key: e.breederId || i,
    kind: kind,
    place: i + 1,
    icon: iconOf(e),
    name: e.name,
    rank: e.rank,
    xp: e.xp,
    mine: !!selfId && e.breederId === selfId
  }))), !inTop && (board.mine ? React.createElement("ol", {
    className: "border-t border-white/10 pt-2"
  }, React.createElement(PlayerRankRow, {
    kind: kind,
    place: board.mine.place,
    icon: iconOf(board.mine),
    name: board.mine.name,
    rank: board.mine.rank,
    xp: board.mine.xp,
    mine: true
  })) : selfXp > 0 && React.createElement("p", {
    className: "border-t border-white/10 pt-2 text-center text-[10px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`あなたの記録は、次に${kind === 'card' ? 'ランクが上がった' : '曲を遊んだ'}ときに載ります。`))));
}
const PLAYER_RANK_UP_FX_CSS = `
.mh-prfx{position:fixed;inset:0;z-index:95000;container-type:size;background:radial-gradient(circle at 50% 38%,rgba(64,24,120,.92),rgba(8,4,20,.94) 70%);cursor:pointer;user-select:none;overflow:hidden}
.mh-prfx-stage{position:relative;width:100%;height:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:12px;padding:max(16px,var(--mh-sa-top,0px)) 16px max(16px,var(--mh-sa-bottom,0px));overflow-y:auto}
.mh-prfx-head{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;gap:8px}
.mh-prfx-side{flex:none;display:flex;flex-direction:column;align-items:center;gap:10px;width:min(100%,560px)}
.mh-prfx-big .mh-prb-shield{width:96px;height:107px}
.mh-prfx-big .mh-prb-shield::after{inset:5px}
.mh-prfx-big .mh-prb-num{font-size:46px;-webkit-text-stroke:8px var(--prb-ink)}
.mh-prfx-big .mh-prb-num.mh-prb-w3{font-size:34px}
.mh-prfx-title{font-weight:900;font-size:32px;line-height:1.1;color:#fff;-webkit-text-stroke:6px #4c1d95;paint-order:stroke fill;letter-spacing:.04em}
.mh-prfx-kind{font-weight:900;font-size:15px;line-height:1.2;color:#fff;-webkit-text-stroke:3px #1e293b;paint-order:stroke fill}
.mh-prfx-slot{position:relative;width:96px;height:107px}
.mh-prfx-half{position:absolute;inset:0}
.mh-prfx-half.l{clip-path:polygon(0 0,52% 0,44% 100%,0 100%)}
.mh-prfx-half.r{clip-path:polygon(52% 0,100% 0,100% 100%,44% 100%)}
.mh-prfx-new{position:absolute;inset:0}
.mh-prfx-ring{position:absolute;left:50%;top:53px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:4px solid rgba(255,255,255,.9);opacity:0;pointer-events:none}
.mh-prfx-conf{position:absolute;left:50%;top:53px;width:8px;height:12px;border-radius:2px;opacity:0;pointer-events:none}
.mh-prfx-rays{position:absolute;left:50%;top:38%;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;opacity:0;pointer-events:none;background:repeating-conic-gradient(from 0deg,var(--prfx-ray) 0 8deg,transparent 8deg 24deg);-webkit-mask:radial-gradient(circle,#000 25%,transparent 68%);mask:radial-gradient(circle,#000 25%,transparent 68%)}
.mh-prfx-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.mh-prfx-band{align-self:stretch;text-align:center;padding:8px 0;font-weight:900;font-size:20px;line-height:1.2;color:#fff;-webkit-text-stroke:4px rgba(0,0,0,.6);paint-order:stroke fill;opacity:0;background:linear-gradient(90deg,transparent,var(--prfx-band),transparent)}
/* 2列にするのは、1つの札に字が入りきる幅(220px)が取れるときだけ(2026-10-30 カード部の検査「390幅でセッション券が札の外」) */
.mh-prfx-gains{list-style:none;margin:0;padding:0;width:100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}
.mh-prfx-gain{display:flex;align-items:center;gap:10px;min-width:0;padding:8px 12px;border-radius:14px;background:rgba(15,10,35,.88);border:1px solid rgba(253,224,71,.45);opacity:0}
.mh-prfx-gain.bonus{border-color:#f0abfc;box-shadow:0 0 18px rgba(240,171,252,.45)}
.mh-prfx-gain b{display:block;font-size:18px;font-weight:900;line-height:1.2;color:#fef08a;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:anywhere}
.mh-prfx-gain small{display:block;font-size:10px;font-weight:700;color:#cbd5e1}
.mh-prfx-gain .ico{flex:none;font-size:24px}
.mh-prfx-hint{flex:none;text-align:center;font-size:11px;font-weight:700;color:rgba(255,255,255,.6)}
/* 横向きで背が低い(画面を回した形も含む。演出の枠の形で見る): 左に盾、右に帯ともらった物 */
@container (orientation:landscape) and (max-height:520px){
  .mh-prfx-stage{flex-direction:row;gap:20px;padding:max(12px,var(--mh-sa-top,0px)) max(16px,var(--mh-sa-right,0px)) max(12px,var(--mh-sa-bottom,0px)) max(16px,var(--mh-sa-left,0px))}
  .mh-prfx-side{flex:1 1 0;min-width:0;max-width:560px}
  .mh-prfx-title{font-size:26px}
  .mh-prfx-gains{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
  .mh-prfx-gain{padding:6px 10px}
  .mh-prfx-gain b{font-size:16px}
  .mh-prfx-band{font-size:17px;padding:6px 0}
}
/* さらに背が低いときは盾と題を小さく */
@container (max-height:340px){
  .mh-prfx-head{gap:4px}
  .mh-prfx-slot{transform:scale(.8);margin:-10px 0}
  .mh-prfx-title{font-size:22px}
  .mh-prfx-gain small{display:none}
}
.mh-prfx.play .mh-prfx-half .mh-prb{animation:mhPrfxShake .5s ease-in-out}
.mh-prfx.play .mh-prfx-half.l{animation:mhPrfxSplitL .45s ease-in .5s forwards}
.mh-prfx.play .mh-prfx-half.r{animation:mhPrfxSplitR .45s ease-in .5s forwards}
.mh-prfx.play .mh-prfx-new{animation:mhPrfxPop .5s cubic-bezier(.2,1.6,.4,1) .75s both}
.mh-prfx.play .mh-prfx-ring{animation:mhPrfxRing .7s ease-out .75s both}
.mh-prfx.play .mh-prfx-title{animation:mhPrfxDrop .45s cubic-bezier(.2,1.4,.4,1) .9s both}
.mh-prfx.play .mh-prfx-kind{animation:mhPrfxFade .3s ease-out 1.1s both}
.mh-prfx.play .mh-prfx-conf{animation:mhPrfxConf 1.2s ease-out var(--d) both}
.mh-prfx.play .mh-prfx-flash{animation:mhPrfxFlash .5s ease-out .7s both}
.mh-prfx.play .mh-prfx-rays{animation:mhPrfxRays 2.4s ease-out .75s both}
.mh-prfx.play .mh-prfx-band{animation:mhPrfxBand .5s ease-out 1.3s both}
.mh-prfx.play .mh-prfx-gain{animation:mhPrfxFly .45s cubic-bezier(.2,1.3,.4,1) var(--d) both}
.mh-prfx.done *{animation:none!important}
.mh-prfx.done .mh-prfx-half,.mh-prfx.done .mh-prfx-conf,.mh-prfx.done .mh-prfx-ring,.mh-prfx.done .mh-prfx-flash{display:none}
.mh-prfx.done .mh-prfx-new,.mh-prfx.done .mh-prfx-title,.mh-prfx.done .mh-prfx-kind,.mh-prfx.done .mh-prfx-gain,.mh-prfx.done .mh-prfx-band{opacity:1;transform:none}
.mh-prfx.done .mh-prfx-rays{opacity:.9}
@keyframes mhPrfxShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px) rotate(-3deg)}40%{transform:translateX(6px) rotate(3deg)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}
@keyframes mhPrfxSplitL{to{transform:translate(-60px,40px) rotate(-25deg);opacity:0}}
@keyframes mhPrfxSplitR{to{transform:translate(60px,40px) rotate(25deg);opacity:0}}
@keyframes mhPrfxPop{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes mhPrfxRing{from{transform:scale(.4);opacity:1}to{transform:scale(2.6);opacity:0}}
@keyframes mhPrfxDrop{from{transform:translateY(-30px) scale(1.4);opacity:0}to{transform:none;opacity:1}}
@keyframes mhPrfxFade{from{opacity:0}to{opacity:1}}
@keyframes mhPrfxConf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}
@keyframes mhPrfxFlash{0%{opacity:.9}100%{opacity:0}}
@keyframes mhPrfxRays{0%{opacity:0;transform:rotate(0) scale(.6)}30%{opacity:1}100%{opacity:.9;transform:rotate(60deg) scale(1)}}
@keyframes mhPrfxBand{from{opacity:0;transform:scaleX(.2)}to{opacity:1;transform:none}}
@keyframes mhPrfxFly{from{opacity:0;transform:translateX(80px) scale(.8)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.mh-prfx.play *{animation-duration:.01s!important;animation-delay:0s!important}}
`;
const ensurePlayerRankUpFxCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-player-rank-up-fx-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-player-rank-up-fx-css';
    el.textContent = PLAYER_RANK_UP_FX_CSS;
    document.head.appendChild(el);
  } catch (_) {}
};
const PLAYER_RANK_UP_TIER_FX = Object.freeze({
  1: {
    ray: 'rgba(234,138,74,.3)',
    band: 'rgba(154,75,28,.85)'
  },
  2: {
    ray: 'rgba(226,232,240,.3)',
    band: 'rgba(100,116,139,.85)'
  },
  3: {
    ray: 'rgba(253,224,71,.32)',
    band: 'rgba(217,119,6,.85)'
  },
  4: {
    ray: 'rgba(192,132,252,.34)',
    band: 'rgba(109,40,217,.85)'
  },
  5: {
    ray: 'rgba(255,255,255,.3)',
    band: 'rgba(79,70,229,.85)'
  }
});
const PLAYER_RANK_UP_CONFETTI = ['#fde047', '#f0abfc', '#22d3ee', '#f472b6', '#a3e635', '#fff'];
function PlayerRankUpFx({
  kind = 'beat',
  from = 1,
  to = 1,
  gains = [],
  onClose = null
}) {
  ensurePlayerRankBadgeCss();
  ensurePlayerRankUpFxCss();
  const [stage, setStage] = React.useState('play');
  const tierFrom = playerRankTier(from),
    tierTo = playerRankTier(to);
  const tierUp = tierTo.t !== tierFrom.t;
  const fx = PLAYER_RANK_UP_TIER_FX[tierTo.t] || PLAYER_RANK_UP_TIER_FX[1];
  const confetti = React.useMemo(() => Array.from({
    length: tierUp ? 48 : 18
  }, (_, i) => {
    const a = Math.random() * Math.PI * 2,
      d = 60 + Math.random() * 130;
    return {
      x: `${Math.cos(a) * d}px`,
      y: `${Math.sin(a) * d + 120}px`,
      r: `${Math.random() * 720 - 360}deg`,
      d: `${0.75 + Math.random() * 0.3}s`,
      c: PLAYER_RANK_UP_CONFETTI[i % PLAYER_RANK_UP_CONFETTI.length]
    };
  }), []);
  const list = Array.isArray(gains) ? gains : [];
  const gainStart = tierUp ? 1.8 : 1.3;
  React.useEffect(() => {
    const se = name => {
      try {
        const bank = typeof Audio_ !== 'undefined' ? Audio_.fgSe || Audio_.se : null;
        if (bank && typeof bank[name] === 'function') bank[name]();
      } catch (_) {}
    };
    const timers = [setTimeout(() => se('crit'), 500), setTimeout(() => se(tierUp ? 'rankFanfareGrand' : 'rankFanfare'), 750), ...list.map((_, i) => setTimeout(() => se('trainingReward'), (gainStart + i * 0.35) * 1000 + 150)), setTimeout(() => setStage(s => s === 'play' ? 'done' : s), (gainStart + list.length * 0.35 + 0.6) * 1000)];
    return () => timers.forEach(clearTimeout);
  }, []);
  const next = () => {
    if (stage === 'play') setStage('done');else if (onClose) onClose();
  };
  const k = playerRankKind(kind);
  const shield = (rank, cls = '') => React.createElement("span", {
    className: `mh-prb mh-prfx-big mh-prb-t${playerRankTier(rank).t} ${cls}`
  }, React.createElement("span", {
    className: "mh-prb-shield"
  }, React.createElement("span", {
    className: "mh-prb-gloss"
  }), React.createElement("b", {
    className: `mh-prb-num${String(rank).length >= 3 ? ' mh-prb-w3' : ''}`
  }, React.createElement("span", {
    className: "mh-prb-digits"
  }, rank))));
  return React.createElement("div", {
    "data-player-rank-up-fx": kind,
    "data-player-rank-up-fx-stage": stage,
    className: `mh-prfx ${stage}`,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${k.label}が${to}に上がりました`,
    tabIndex: 0,
    onClick: next,
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        next();
      }
    },
    style: {
      '--prfx-ray': fx.ray,
      '--prfx-band': fx.band
    }
  }, tierUp && React.createElement("div", {
    className: "mh-prfx-rays",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-prfx-stage"
  }, React.createElement("div", {
    className: "mh-prfx-head"
  }, React.createElement("div", {
    className: "mh-prfx-ring",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-prfx-slot"
  }, React.createElement("div", {
    className: "mh-prfx-half l",
    "aria-hidden": "true"
  }, shield(from)), React.createElement("div", {
    className: "mh-prfx-half r",
    "aria-hidden": "true"
  }, shield(from)), React.createElement("div", {
    className: "mh-prfx-new"
  }, shield(to))), React.createElement("div", {
    className: "mh-prfx-title"
  }, "RANK UP!"), React.createElement("div", {
    className: "mh-prfx-kind"
  }, k.label), confetti.map((c, i) => React.createElement("span", {
    key: i,
    className: "mh-prfx-conf",
    "aria-hidden": "true",
    style: {
      '--x': c.x,
      '--y': c.y,
      '--r': c.r,
      '--d': c.d,
      background: c.c
    }
  }))), React.createElement("div", {
    className: "mh-prfx-side"
  }, tierUp && React.createElement("div", {
    className: "mh-prfx-band"
  }, `${tierTo.name}に昇格!`), list.length > 0 && React.createElement("ul", {
    className: "mh-prfx-gains",
    "aria-label": "もらった物"
  }, list.map((g, i) => React.createElement("li", {
    key: i,
    className: `mh-prfx-gain${g.bonus ? ' bonus' : ''}`,
    style: {
      '--d': `${gainStart + i * 0.35}s`
    }
  }, g.icon && React.createElement("span", {
    className: "ico",
    "aria-hidden": "true"
  }, cardIconNode(g.icon, 16)), React.createElement("span", {
    className: "min-w-0"
  }, React.createElement("b", null, String(g.text || '')), g.note && React.createElement("small", {
    style: JA_WRAP_STYLE
  }, jaWrap(String(g.note))))))), React.createElement("div", {
    className: "mh-prfx-hint"
  }, stage === 'play' ? '押すと先へ' : '押すと閉じる'))), tierUp && React.createElement("div", {
    className: "mh-prfx-flash",
    "aria-hidden": "true"
  }));
}
const TIME_OF_DAY_STORAGE_KEY = 'mh_time_of_day_v1';
const TIME_OF_DAY_SLOTS = Object.freeze([Object.freeze({
  id: 'night',
  from: 0,
  icon: '🌙',
  label: '深夜'
}), Object.freeze({
  id: 'morning',
  from: 6,
  icon: '🌅',
  label: '朝'
}), Object.freeze({
  id: 'day',
  from: 10,
  icon: '☀️',
  label: '昼'
}), Object.freeze({
  id: 'evening',
  from: 16,
  icon: '🌇',
  label: '夕方'
}), Object.freeze({
  id: 'night',
  from: 18,
  icon: '🌙',
  label: '夜'
})]);
const TIME_OF_DAY_JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const timeOfDayJstParts = (now = Date.now()) => {
  const d = new Date((Number.isFinite(Number(now)) ? Number(now) : Date.now()) + TIME_OF_DAY_JST_OFFSET_MS);
  return {
    h: d.getUTCHours(),
    m: d.getUTCMinutes()
  };
};
const timeOfDayAt = (now = Date.now()) => {
  const {
    h
  } = timeOfDayJstParts(now);
  let slot = TIME_OF_DAY_SLOTS[TIME_OF_DAY_SLOTS.length - 1];
  for (const s of TIME_OF_DAY_SLOTS) if (h >= s.from) slot = s;
  return slot;
};
const timeOfDayClockText = (now = Date.now(), format = '24h') => {
  const {
    h,
    m
  } = timeOfDayJstParts(now);
  const mm = String(m).padStart(2, '0');
  if (format === '12h') return `${h < 12 ? 'AM' : 'PM'} ${h % 12 || 12}:${mm}`;
  return `${h}:${mm}`;
};
const normalizeTimeOfDaySettings = value => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    mood: v.mood === 'off' ? 'off' : 'on',
    clock: v.clock === 'off' ? 'off' : 'on',
    format: v.format === '12h' ? '12h' : '24h'
  };
};
const TIME_OF_DAY_STORE = {
  settings: normalizeTimeOfDaySettings(null),
  loaded: false,
  slot: timeOfDayAt(),
  minute: timeOfDayClockText(),
  listeners: new Set(),
  timer: null
};
const timeOfDayEmit = () => {
  TIME_OF_DAY_STORE.listeners.forEach(fn => {
    try {
      fn();
    } catch {}
  });
};
const timeOfDayLoad = async () => {
  if (TIME_OF_DAY_STORE.loaded) return;
  TIME_OF_DAY_STORE.loaded = true;
  try {
    TIME_OF_DAY_STORE.settings = normalizeTimeOfDaySettings(await storeGet(TIME_OF_DAY_STORAGE_KEY, null));
    TIME_OF_DAY_STORE.minute = timeOfDayClockText(Date.now(), TIME_OF_DAY_STORE.settings.format);
  } catch {}
  timeOfDayEmit();
};
const timeOfDaySetSettings = patch => {
  TIME_OF_DAY_STORE.settings = normalizeTimeOfDaySettings({
    ...TIME_OF_DAY_STORE.settings,
    ...(patch || {})
  });
  TIME_OF_DAY_STORE.minute = timeOfDayClockText(Date.now(), TIME_OF_DAY_STORE.settings.format);
  try {
    storeSet(TIME_OF_DAY_STORAGE_KEY, TIME_OF_DAY_STORE.settings, false);
  } catch {}
  timeOfDayEmit();
};
const timeOfDayTick = () => {
  const slot = timeOfDayAt(),
    minute = timeOfDayClockText(Date.now(), TIME_OF_DAY_STORE.settings.format);
  if (slot === TIME_OF_DAY_STORE.slot && minute === TIME_OF_DAY_STORE.minute) return;
  TIME_OF_DAY_STORE.slot = slot;
  TIME_OF_DAY_STORE.minute = minute;
  timeOfDayEmit();
};
const useTimeOfDay = () => {
  const [, setTick] = useState(0);
  useEffect(() => {
    void timeOfDayLoad();
    const off = (() => {
      const fn = () => setTick(t => t + 1);
      TIME_OF_DAY_STORE.listeners.add(fn);
      return () => TIME_OF_DAY_STORE.listeners.delete(fn);
    })();
    timeOfDayTick();
    return off;
  }, []);
  return TIME_OF_DAY_STORE;
};
const TIME_OF_DAY_CSS = `
.mh-home-background::after,.mh-home-background::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 2.4s ease}
.mh-home-background::after{z-index:3}.mh-home-background::before{z-index:4}
html[data-mh-tod="morning"] .mh-home-background::after{opacity:1;background:linear-gradient(180deg,rgba(186,214,255,.30) 0%,rgba(214,236,255,.16) 50%,rgba(255,236,214,.10) 100%)}
html[data-mh-tod="evening"] .mh-home-background::after{opacity:1;background:linear-gradient(180deg,rgba(255,128,48,.34) 0%,rgba(255,110,64,.24) 45%,rgba(120,40,30,.34) 100%)}
html[data-mh-tod="night"] .mh-home-background::after{opacity:1;background:linear-gradient(180deg,rgba(5,8,34,.84) 0%,rgba(10,16,52,.70) 50%,rgba(6,10,34,.76) 100%)}
html[data-mh-tod="night"] .mh-home-background::before{opacity:1;background: radial-gradient(2.2px 2.2px at 12% 8%,#fff 60%,transparent),radial-gradient(1.6px 1.6px at 24% 15%,#fff 60%,transparent),radial-gradient(2.2px 2.2px at 41% 6%,#fff 60%,transparent), radial-gradient(1.6px 1.6px at 57% 12%,#fff 60%,transparent),radial-gradient(2.2px 2.2px at 69% 4%,#fff 60%,transparent),radial-gradient(1.6px 1.6px at 83% 14%,#fff 60%,transparent), radial-gradient(1.6px 1.6px at 92% 7%,#fff 60%,transparent),radial-gradient(1.6px 1.6px at 33% 20%,#fffbe8 60%,transparent),radial-gradient(2.2px 2.2px at 76% 21%,#fffbe8 60%,transparent), radial-gradient(40% 18% at 50% 100%,rgba(255,190,100,.38),transparent 70%), radial-gradient(14% 8% at 20% 62%,rgba(255,196,110,.50),transparent 70%),radial-gradient(14% 8% at 80% 58%,rgba(255,196,110,.50),transparent 70%), radial-gradient(10% 6% at 50% 46%,rgba(140,200,255,.42),transparent 70%)}
.mh-title-gate img.mh-title-visual,.mh-title-gate img.mh-title-backdrop{transition:filter 2.4s ease}
html[data-mh-tod="morning"] .mh-title-gate img.mh-title-visual{filter:brightness(1.04) saturate(.92) hue-rotate(-6deg)}
html[data-mh-tod="evening"] .mh-title-gate img.mh-title-visual{filter:sepia(.32) saturate(1.2) brightness(.92)}
html[data-mh-tod="night"] .mh-title-gate img.mh-title-visual{filter:brightness(.62) saturate(.85)}
[data-mh-theme-category="menu"] .mh-screen-shell,[data-mh-theme-category="market"] .mh-screen-shell,[data-mh-theme-category="temple"] .mh-screen-shell,.mhms-stage{transition:box-shadow 2.4s ease}
html[data-mh-tod="morning"] :is([data-mh-theme-category="menu"],[data-mh-theme-category="market"],[data-mh-theme-category="temple"]) .mh-screen-shell,html[data-mh-tod="morning"] .mhms-stage{box-shadow:inset 0 0 0 100vmax rgba(190,215,255,.05)}
html[data-mh-tod="evening"] :is([data-mh-theme-category="menu"],[data-mh-theme-category="market"],[data-mh-theme-category="temple"]) .mh-screen-shell,html[data-mh-tod="evening"] .mhms-stage{box-shadow:inset 0 0 0 100vmax rgba(255,120,48,.07)}
html[data-mh-tod="night"] :is([data-mh-theme-category="menu"],[data-mh-theme-category="market"],[data-mh-theme-category="temple"]) .mh-screen-shell,html[data-mh-tod="night"] .mhms-stage{box-shadow:inset 0 0 0 100vmax rgba(6,10,40,.24)}
.mh-tod-tint{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 2.4s ease;border-radius:inherit}
html[data-mh-tod="morning"] .mh-tod-tint{opacity:var(--tod-k,1);background:linear-gradient(180deg,rgba(186,214,255,.30) 0%,rgba(214,236,255,.16) 50%,rgba(255,236,214,.10) 100%)}
html[data-mh-tod="evening"] .mh-tod-tint{opacity:var(--tod-k,1);background:linear-gradient(180deg,rgba(255,128,48,.34) 0%,rgba(255,110,64,.24) 45%,rgba(120,40,30,.34) 100%)}
html[data-mh-tod="night"] .mh-tod-tint{opacity:var(--tod-k,1);background:linear-gradient(180deg,rgba(5,8,34,.84) 0%,rgba(10,16,52,.70) 50%,rgba(6,10,34,.76) 100%)}
@media (prefers-reduced-motion:reduce){.mh-tod-tint{transition:none!important}}
@media (prefers-reduced-motion:reduce){.mh-home-background::after,.mh-home-background::before,.mh-title-gate img,.mh-screen-shell,.mhms-stage{transition:none!important}}
.mh-tod-clock{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid #eed99566;border-radius:999px;background:#0f1d2ad9;color:#f9eac2;font-family:inherit;font-size:11px;font-weight:900;line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap;box-shadow:0 2px 6px #0007;pointer-events:none}
.mh-home-scene button.mh-tod-clock{pointer-events:auto;cursor:pointer}
.mh-tod-clock i{font-style:normal;font-size:12px}
.mh-home-scene .mh-tod-clock{position:absolute;z-index:5;right:9px;top:calc(107px + env(safe-area-inset-top))}
@media (orientation:landscape) and (max-height:600px){.mh-home-scene .mh-tod-clock{top:calc(69px + env(safe-area-inset-top));right:calc(9px + var(--mh-tod-upd,0px))}}
[data-mh-view-rotation="true"] .mh-home-scene .mh-tod-clock{top:calc(69px + env(safe-area-inset-top));right:calc(9px + var(--mh-tod-upd,0px))}
`;
let timeOfDayCssDone = false;
const ensureTimeOfDayCss = () => {
  if (timeOfDayCssDone || typeof document === 'undefined') return;
  timeOfDayCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-time-of-day-css', '');
  el.textContent = TIME_OF_DAY_CSS;
  document.head.appendChild(el);
};
const TimeOfDayRoot = () => {
  const st = useTimeOfDay();
  useEffect(() => {
    ensureTimeOfDayCss();
    const t = setInterval(timeOfDayTick, 20000);
    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') timeOfDayTick();
    };
    try {
      document.addEventListener('visibilitychange', onVis);
    } catch {}
    return () => {
      clearInterval(t);
      try {
        document.removeEventListener('visibilitychange', onVis);
      } catch {}
    };
  }, []);
  const tod = st.settings.mood === 'on' ? st.slot.id : null;
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    if (tod) html.setAttribute('data-mh-tod', tod);else html.removeAttribute('data-mh-tod');
  }, [tod]);
  return null;
};
const TimeOfDayClock = ({
  home = false
}) => {
  const st = useTimeOfDay();
  const ref = useRef(null);
  const [formatOpen, setFormatOpen] = useState(false);
  useEffect(() => {
    ensureTimeOfDayCss();
    if (!home || typeof window === 'undefined') return undefined;
    const measure = () => {
      const el = ref.current,
        upd = el && el.parentElement && el.parentElement.querySelector('.mh-home-update');
      if (el) el.style.setProperty('--mh-tod-upd', upd ? `${Math.round(upd.getBoundingClientRect().width + 6)}px` : '0px');
    };
    measure();
    const t = setTimeout(measure, 600);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [home]);
  if (st.settings.clock !== 'on') return null;
  const label = `いまの時刻 ${st.minute}(${st.slot.label})`;
  const inside = React.createElement(React.Fragment, null, React.createElement("i", {
    "aria-hidden": "true"
  }, st.slot.icon), st.minute);
  if (!home) return React.createElement("span", {
    ref: ref,
    className: "mh-tod-clock",
    "data-time-of-day-clock": st.slot.id,
    "aria-label": label
  }, inside);
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    ref: ref,
    className: "mh-tod-clock",
    "data-time-of-day-clock": st.slot.id,
    "aria-label": `${label}。表示形式を変更`,
    onClick: () => setFormatOpen(true)
  }, inside), formatOpen && typeof document !== 'undefined' && ReactDOM.createPortal(React.createElement("div", {
    "data-time-of-day-format-sheet": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "時刻表示",
    onClick: () => setFormatOpen(false),
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 2147483647,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      background: '#020617bb'
    }
  }, React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      width: 'min(300px, 92%)',
      borderRadius: '18px',
      border: '1px solid #fcd34d88',
      background: '#0f172af2',
      color: '#f8fafc',
      padding: '14px',
      boxShadow: '0 12px 36px #000b'
    }
  }, React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '10px'
    }
  }, React.createElement("div", null, React.createElement("b", {
    style: {
      display: 'block',
      fontSize: '14px'
    }
  }, "🕐 時刻表示"), React.createElement("span", {
    style: {
      display: 'block',
      marginTop: '2px',
      color: '#cbd5e1',
      fontSize: '10px',
      fontWeight: 700
    }
  }, "日本時間で表示します")), React.createElement("button", {
    type: "button",
    "data-time-of-day-format-close": true,
    onClick: () => setFormatOpen(false),
    style: {
      minWidth: '42px',
      minHeight: '36px',
      borderRadius: '12px',
      border: '1px solid #64748b',
      background: '#1e293b',
      color: '#e2e8f0',
      fontSize: '11px',
      fontWeight: 900
    }
  }, "閉じる")), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '8px',
      marginTop: '12px'
    }
  }, [['24h', '24時間', '18:32'], ['12h', 'AM・PM', 'PM 6:32']].map(([value, title, sample]) => {
    const selected = st.settings.format === value;
    return React.createElement("button", {
      key: value,
      type: "button",
      "data-time-of-day-format": value,
      "aria-pressed": selected,
      onClick: () => timeOfDaySetSettings({
        format: value
      }),
      style: {
        minHeight: '62px',
        borderRadius: '14px',
        border: `2px solid ${selected ? '#fcd34d' : '#475569'}`,
        background: selected ? '#fcd34d' : '#1e293b',
        color: selected ? '#0f172a' : '#e2e8f0',
        padding: '8px',
        fontWeight: 900
      }
    }, React.createElement("span", {
      style: {
        display: 'block',
        fontSize: '12px'
      }
    }, title), React.createElement("span", {
      style: {
        display: 'block',
        marginTop: '3px',
        fontSize: '11px',
        opacity: .82,
        fontVariantNumeric: 'tabular-nums'
      }
    }, sample));
  })))), document.body));
};
const TimeOfDayClockText = ({
  prefix = ' '
}) => {
  const st = useTimeOfDay();
  if (st.settings.clock !== 'on') return null;
  return React.createElement("span", {
    "data-time-of-day-clock-text": st.slot.id,
    style: {
      fontVariantNumeric: 'tabular-nums'
    }
  }, prefix, st.minute);
};
const TimeOfDayTint = ({
  strength = 1,
  className = ''
}) => {
  useEffect(() => {
    ensureTimeOfDayCss();
  }, []);
  const k = Math.max(0, Math.min(1, Number(strength)));
  return React.createElement("span", {
    "aria-hidden": "true",
    "data-time-of-day-tint": true,
    className: `mh-tod-tint ${className}`,
    style: {
      '--tod-k': Number.isFinite(k) ? k : 1
    }
  });
};
const timeOfDayLabelAt = (now = Date.now()) => timeOfDayAt(now).label;
const TimeOfDaySettingsPanel = () => {
  const st = useTimeOfDay();
  const row = (key, title, desc) => React.createElement("div", {
    className: "mt-2"
  }, React.createElement(LampToggle, {
    "data-time-of-day-setting": key,
    on: st.settings[key] === 'on',
    onChange: on => timeOfDaySetSettings({
      [key]: on ? 'on' : 'off'
    }),
    label: title,
    style: {
      width: '100%'
    }
  }), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(desc)));
  return React.createElement("div", {
    "data-time-of-day-settings": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left`
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-slate-200"
  }, "時間帯"), row('mood', '時間帯で雰囲気を変える', '日本時間に合わせて、朝・昼・夕・夜で背景の色が変わります。'), row('clock', 'いまの時刻を出す', 'ホームとプロフィールに、いまの時刻(日本時間)を小さく出します。'));
};
const GROWTH_FX_KINDS = Object.freeze({
  bond: {
    color: '#f472b6',
    deep: '#9d174d',
    icon: '💗',
    particle: '♥',
    label: '仲良し度'
  },
  friend: {
    color: '#fb923c',
    deep: '#9a3412',
    icon: '🤝',
    particle: '✦',
    label: '友情Lv'
  },
  star: {
    color: '#facc15',
    deep: '#a16207',
    icon: '★',
    particle: '★',
    label: '絆Lv'
  },
  session: {
    color: '#c084fc',
    deep: '#6b21a8',
    icon: '🎤',
    particle: '♪',
    label: 'セッションLv'
  },
  beat: {
    color: '#a3e635',
    deep: '#3f6212',
    icon: '🎵',
    particle: '♪',
    label: 'ビートLv'
  },
  breeder: {
    color: '#60a5fa',
    deep: '#1e40af',
    icon: '🛡️',
    particle: '◆',
    label: 'ブリーダーLv'
  },
  quick: {
    color: '#e879f9',
    deep: '#86198f',
    icon: '⚡',
    particle: '⚔',
    label: '裏クイック'
  }
});
const growthFxKind = kind => GROWTH_FX_KINDS[kind] || GROWTH_FX_KINDS.bond;
const GROWTH_FX_CALM_SCREENS = Object.freeze(new Set(['HOME', 'PROFILE', 'ITEM_INVENTORY', 'GIFT_BOX', 'MISSIONS', 'BREEDER_MARKET', 'MB_MANAGEMENT', 'MASU_MONS', 'OWNED_MONSTERS', 'MONSTER_DEX', 'MONSTER_DEX_DETAIL', 'MONSTER_LIST_MENU', 'FRIENDS', 'ASSISTANT_SELECT', 'MASU_ENHANCE', 'MASU_AUTO_ENHANCE', 'MASU_FUSION', 'MASU_DONATION', 'MASU_OFFERING', 'MASU_REBIRTH', 'MASU_REGENERATION', 'MASU_REGENERATION_DETAIL', 'MASU_REINCARNATE', 'MASU_SOUL_RANK', 'MASU_SOUL_TRAITS', 'MASU_TRANSCENDENCE', 'MASU_TRANSCEND_ENHANCE']));
const GROWTH_FX_HOLD_ALL_SELECTOR = '[data-event-story],[data-story-stage],[data-story-sheet],[data-player-rank-up-fx],[data-xmas-novel-host]';
const GROWTH_FX_HOLD_SHEET_SELECTOR = '[data-assistant-chat],[data-life-quick-run="live"]';
const GROWTH_FX_HOLD_LEVEL_OFF_HOME_SELECTOR = '[data-quick-anywhere]';
const GROWTH_FX_MONSUC_SELECTOR = '[data-monhero-success]';
const GROWTH_FX_SMALL_MS = 1900;
const GROWTH_FX_TEXT_MS = 3600;
const GROWTH_FX_ITEM_MS = 3400;
const GROWTH_FX_SMALL_MAX = 3;
const GROWTH_FX_QUEUE_MAX = 24;
const GROWTH_FX_STORE = {
  small: [],
  sheets: [],
  seq: 0,
  listeners: new Set()
};
const growthFxEmit = () => {
  GROWTH_FX_STORE.listeners.forEach(fn => {
    try {
      fn();
    } catch {}
  });
};
const growthFxSubscribe = fn => {
  GROWTH_FX_STORE.listeners.add(fn);
  return () => GROWTH_FX_STORE.listeners.delete(fn);
};
const growthFxPct = v => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
};
const growthFxNum = v => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const growthFxPush = ev => {
  if (!ev || typeof ev !== 'object') return;
  const tier = ev.tier === 'item' || ev.tier === 'level' ? ev.tier : 'small';
  if (tier === 'small') {
    const gain = growthFxNum(ev.gain);
    if (gain <= 0) return;
    const key = String(ev.key || `${ev.kind}:${ev.who || ''}`);
    const list = GROWTH_FX_STORE.small;
    if (ev.text && list.some(c => c.kind === ev.kind && c.text === String(ev.text))) return;
    const same = list.find(c => c.key === key);
    if (same) {
      same.gain += gain;
      same.pctTo = growthFxPct(ev.pctTo);
      same.rev += 1;
    } else {
      list.push({
        id: ++GROWTH_FX_STORE.seq,
        rev: 0,
        key,
        kind: ev.kind,
        name: String(ev.name || ''),
        text: String(ev.text || ''),
        gain,
        pctFrom: growthFxPct(ev.pctFrom),
        pctTo: growthFxPct(ev.pctTo)
      });
      if (list.length > GROWTH_FX_QUEUE_MAX) list.splice(0, list.length - GROWTH_FX_QUEUE_MAX);
    }
  } else {
    const sheets = GROWTH_FX_STORE.sheets;
    const mergeKey = tier === 'level' ? String(ev.key || `${ev.kind}:${ev.who || ''}`) : null;
    const prev = mergeKey ? sheets.find(s => s.tier === 'level' && s.key === mergeKey) : null;
    if (prev && Array.isArray(prev.sessionUps) && Array.isArray(ev.sessionUps)) Object.assign(prev, growthFxSessionSheet([...prev.sessionUps, ...ev.sessionUps]), {
      tier,
      key: mergeKey
    });else if (prev) Object.assign(prev, {
      ...ev,
      tier,
      key: mergeKey,
      levelFrom: prev.levelFrom,
      gains: [...(prev.gains || []), ...(ev.gains || [])]
    });else {
      sheets.push({
        ...ev,
        tier,
        key: mergeKey,
        id: ++GROWTH_FX_STORE.seq
      });
      if (sheets.length > GROWTH_FX_QUEUE_MAX) sheets.splice(0, sheets.length - GROWTH_FX_QUEUE_MAX);
    }
  }
  growthFxEmit();
};
const growthFxDropSmall = id => {
  GROWTH_FX_STORE.small = GROWTH_FX_STORE.small.filter(c => c.id !== id);
  growthFxEmit();
};
const growthFxDropSheet = id => {
  GROWTH_FX_STORE.sheets = GROWTH_FX_STORE.sheets.filter(s => s.id !== id);
  growthFxEmit();
};
const growthFxAssistantOf = assistantId => {
  if (typeof assistantReleased === 'function' && !assistantReleased(assistantId)) return null;
  return (typeof ASSISTANT_LIST !== 'undefined' && Array.isArray(ASSISTANT_LIST) ? ASSISTANT_LIST : []).filter(a => a && (typeof assistantReleased !== 'function' || assistantReleased(a.id))).find(a => a.id === assistantId) || null;
};
const growthFxAssistantFace = (assistantId, expression = 'happy') => {
  const who = growthFxAssistantOf(assistantId);
  if (!who || !who.imageDir || !who.imagePrefix) return null;
  const outfit = typeof assistantWornOutfitName === 'function' ? assistantWornOutfitName(who) : '';
  return typeof assistantStandArt === 'function' && (outfit && assistantStandArt(who, expression, outfit) || assistantStandArt(who, expression)) || (typeof assistantArtFile === 'function' ? assistantArtFile(`${who.imageDir}/${who.imagePrefix}_${expression}.PNG`) : `${who.imageDir}/${who.imagePrefix}_${expression}.PNG`);
};
const growthFxAssistantName = assistantId => {
  const who = growthFxAssistantOf(assistantId);
  return who && who.name || '';
};
const growthFxAssistantBondPct = points => {
  const p = growthFxNum(points);
  const stage = typeof assistantBondStage === 'function' ? assistantBondStage(p) : null;
  const next = typeof assistantBondNext === 'function' ? assistantBondNext(p) : null;
  if (!stage) return 0;
  if (!next) return 100;
  const span = Math.max(1, next.need - growthFxNum(stage.need));
  return growthFxPct((p - growthFxNum(stage.need)) / span * 100);
};
const growthFxAssistantBond = (assistantId, beforePoints, afterPoints) => {
  const before = growthFxNum(beforePoints),
    after = growthFxNum(afterPoints);
  if (!(after > before) || !growthFxAssistantOf(assistantId)) return;
  const name = growthFxAssistantName(assistantId);
  const lvOf = p => typeof assistantBondLevel === 'function' ? assistantBondLevel(p) : 1;
  const levelFrom = lvOf(before),
    levelTo = lvOf(after);
  growthFxPush({
    tier: 'small',
    kind: 'bond',
    who: assistantId,
    name,
    gain: after - before,
    pctFrom: levelTo > levelFrom ? 0 : growthFxAssistantBondPct(before),
    pctTo: growthFxAssistantBondPct(after)
  });
  if (levelTo <= levelFrom) return;
  const gains = [];
  const rows = typeof assistantBondRewardRows === 'function' ? assistantBondRewardRows(assistantId) : [];
  for (let lv = levelFrom + 1; lv <= levelTo; lv++) {
    const row = rows.find(r => r && r.level === lv);
    if (!row) continue;
    if (row.rewards && row.rewards.length) gains.push({
      icon: '🎁',
      text: 'ごほうび',
      note: `${row.rewards.join('・')}(ギフトボックスへ)`
    });
    (row.frames || []).forEach(frame => gains.push({
      icon: '🖼️',
      text: frame && frame.name || `${name}の飾り枠`,
      note: 'プロフィールで使える',
      isNew: true
    }));
    if (row.callStyle) gains.push({
      icon: '💬',
      text: '呼ばれ方を自由に決められる',
      note: 'プロフィールの助手の欄から',
      isNew: true
    });
  }
  const stage = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(levelTo, assistantId) : null;
  growthFxPush({
    tier: 'level',
    kind: 'bond',
    who: assistantId,
    levelFrom,
    levelTo,
    title: '仲良し度 UP!',
    sub: `${name} との仲良し度が Lv.${levelTo} になった${stage && stage.title ? `(${stage.title})` : ''}`,
    face: growthFxAssistantFace(assistantId, 'excited'),
    gains
  });
};
const growthFxMasuBondItem = ({
  masuName,
  image,
  itemName,
  itemEmoji,
  count,
  gain,
  before,
  after,
  note = ''
}) => {
  if (!before || !after || !(growthFxNum(gain) > 0)) return;
  const pct = info => growthFxPct(growthFxNum(info.xpIntoLevel) / Math.max(1, growthFxNum(info.xpForNext)) * 100);
  growthFxPush({
    tier: 'item',
    kind: 'star',
    title: `${masuName} に ${itemName}！`,
    item: `${itemEmoji || ''} ${itemName} ×${count}`,
    sub: note ? String(note) : undefined,
    faces: image ? [image] : [],
    faceRound: true,
    rows: [{
      kind: 'star',
      label: '絆Lv',
      levelFrom: before.level,
      levelTo: after.level,
      pctFrom: pct(before),
      pctTo: pct(after),
      gain,
      unit: '絆経験値'
    }]
  });
};
const growthFxBreederLevel = (levelFrom, levelTo, breederName = '', opts = {}) => {
  const a = growthFxNum(levelFrom),
    b = growthFxNum(levelTo);
  if (!(b > a)) return;
  growthFxPush({
    tier: 'level',
    kind: 'breeder',
    who: 'self',
    levelFrom: a,
    levelTo: b,
    ...(opts && opts.quick ? {
      quick: true
    } : {}),
    title: 'ブリーダーLv UP!',
    sub: `${breederName ? `${breederName} の` : ''}ブリーダーLvが Lv.${b} になった`,
    gains: []
  });
};
const growthFxSheetReady = (sheet, vis, atHome) => {
  if (!sheet || !vis || !vis.sheet) return false;
  if (sheet.tier !== 'level') return true;
  if (!vis.level) return false;
  if (sheet.quick && !atHome) return false;
  return true;
};
const growthFxPeerPct = points => {
  const list = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' && Array.isArray(ASSISTANT_PEER_BOND_LEVELS) ? ASSISTANT_PEER_BOND_LEVELS : [];
  const p = growthFxNum(points);
  let cur = list[0],
    next = null;
  for (let i = 0; i < list.length; i++) {
    if (p >= growthFxNum(list[i].min)) {
      cur = list[i];
      next = list[i + 1] || null;
    }
  }
  if (!cur) return 0;
  if (!next) return 100;
  return growthFxPct((p - growthFxNum(cur.min)) / Math.max(1, growthFxNum(next.min) - growthFxNum(cur.min)) * 100);
};
const growthFxPeerLevelName = (level, lifeName = true) => {
  const list = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' && Array.isArray(ASSISTANT_PEER_BOND_LEVELS) ? ASSISTANT_PEER_BOND_LEVELS : [];
  const row = list.find(r => r && r.level === level);
  return row ? lifeName && row.lifeName || row.name || '' : '';
};
const growthFxPeerLevel = ({
  pair,
  levelBefore,
  levelAfter
} = {}) => {
  if (!Array.isArray(pair) || pair.length !== 2 || !(growthFxNum(levelAfter) > growthFxNum(levelBefore))) return;
  if (!growthFxAssistantOf(pair[0]) || !growthFxAssistantOf(pair[1])) return;
  const [a, b] = pair;
  const stage = growthFxPeerLevelName(levelAfter);
  growthFxPush({
    tier: 'level',
    kind: 'friend',
    who: [a, b].sort().join('-'),
    levelFrom: levelBefore,
    levelTo: levelAfter,
    title: '友情Lv UP!',
    sub: `${growthFxAssistantName(a)} と ${growthFxAssistantName(b)} の友情Lvが Lv.${levelAfter} になった${stage ? `(${stage})` : ''}`,
    face: growthFxAssistantFace(a, 'excited'),
    gains: []
  });
};
const growthFxPeerItem = ({
  pair,
  itemId,
  pointsBefore,
  pointsAfter,
  levelBefore,
  levelAfter,
  reaction = null,
  playerGain = 0,
  playerGains = null,
  likes = null
} = {}) => {
  if (!Array.isArray(pair) || pair.length !== 2 || !growthFxAssistantOf(pair[0]) || !growthFxAssistantOf(pair[1])) return;
  const gain = growthFxNum(pointsAfter) - growthFxNum(pointsBefore);
  if (!(gain > 0) && !(growthFxNum(playerGain) > 0)) return;
  const items = typeof BREEDER_MARKET_ITEMS !== 'undefined' && Array.isArray(BREEDER_MARKET_ITEMS) ? BREEDER_MARKET_ITEMS : [];
  const item = items.find(i => i && i.id === itemId) || {};
  const [a, b] = pair;
  const rows = [];
  if (gain > 0) rows.push({
    kind: 'friend',
    label: '2人の友情Lv',
    levelFrom: levelBefore,
    levelTo: levelAfter,
    pctFrom: growthFxPeerPct(pointsBefore),
    pctTo: growthFxPeerPct(pointsAfter),
    gain
  });
  const likeWord = i => {
    const l = Array.isArray(likes) ? likes[i] : null;
    return l === 'like' ? '・💗 好き！' : l === 'bad' ? '・💧 苦手…' : l === 'mid' ? '・ふつう' : '';
  };
  const each = Array.isArray(playerGains) && playerGains.length === 2 && (playerGains[0] !== playerGains[1] || Array.isArray(likes) && likes.length === 2);
  if (each) pair.forEach((id, i) => {
    if (growthFxNum(playerGains[i]) > 0) rows.push({
      kind: 'bond',
      label: `仲良し度(${growthFxAssistantName(id)}${likeWord(i)})`,
      pctFrom: 0,
      pctTo: 100,
      gain: growthFxNum(playerGains[i])
    });
  });else if (growthFxNum(playerGain) > 0) rows.push({
    kind: 'bond',
    label: 'あなたとの仲良し度(2人とも)',
    pctFrom: 0,
    pctTo: 100,
    gain: growthFxNum(playerGain)
  });
  const faceOf = i => {
    const l = Array.isArray(likes) ? likes[i] : null;
    return l === 'bad' ? 'troubled' : l === 'like' ? 'excited' : l === 'mid' ? 'happy' : reaction === 'dislike' ? 'troubled' : reaction === 'like' ? 'excited' : 'happy';
  };
  const face = id => growthFxAssistantFace(id, faceOf(pair.indexOf(id)));
  growthFxPush({
    tier: 'item',
    kind: 'friend',
    title: `${growthFxAssistantName(a)} と ${growthFxAssistantName(b)} に ${item.name || ''}！`,
    item: `${item.emoji || ''} ${item.name || ''} ×1`,
    faces: [face(a), face(b)].filter(Boolean),
    reaction,
    rows
  });
};
const GROWTH_FX_SESSION_ROWS_MAX = 4;
const growthFxSessionUnlocks = () => {
  const L = (v, d) => typeof v !== 'undefined' && Number.isFinite(Number(v)) ? Number(v) : d;
  const rows = [[L(typeof RHYTHM_ASSIST_SESSION_TASTE_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_TASTE_LEVEL : undefined, 10), '好きな曲が見える'], [L(typeof RHYTHM_ASSIST_SESSION_GLOW_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_GLOW_LEVEL : undefined, 15), 'サビで顔が光る'], [L(typeof RHYTHM_ASSIST_SESSION_CHEER_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_CHEER_LEVEL : undefined, 25), '得意の応援'], [L(typeof RHYTHM_ASSIST_SESSION_FRAME_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_FRAME_LEVEL : undefined, 45), '結果の枠が助手の色に'], [L(typeof RHYTHM_ASSIST_SESSION_BADGE_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_BADGE_LEVEL : undefined, 50), 'プロフィールにバッジ'], [L(typeof RHYTHM_ASSIST_SESSION_LISTEN_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_LISTEN_LEVEL : undefined, 75), '曲の聞きどころ'], [L(typeof RHYTHM_ASSIST_SESSION_BACK_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_BACK_LEVEL : undefined, 90), '名前入りの背景'], [L(typeof RHYTHM_ASSIST_SESSION_MASTER_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_MASTER_LEVEL : undefined, 100), '称号「セッションマスター」']];
  const bonus = typeof RHYTHM_ASSIST_SESSION_P_BONUS !== 'undefined' && Array.isArray(RHYTHM_ASSIST_SESSION_P_BONUS) ? RHYTHM_ASSIST_SESSION_P_BONUS : [];
  bonus.forEach(([lv, rate]) => rows.push([Number(lv), `ビートP +${Math.round(Number(rate) * 100)}%`]));
  return rows.filter(r => Number.isFinite(r[0])).sort((a, b) => a[0] - b[0]);
};
const growthFxSessionSheet = (list = []) => {
  const ups = (Array.isArray(list) ? list : []).filter(u => u && growthFxNum(u.levelAfter) > growthFxNum(u.levelBefore) && growthFxAssistantOf(u.assistantId));
  const by = new Map();
  ups.forEach(u => {
    const id = u.assistantId,
      b = growthFxNum(u.levelBefore),
      a = growthFxNum(u.levelAfter),
      t = growthFxNum(u.tickets);
    const cur = by.get(id);
    if (!cur) by.set(id, {
      assistantId: id,
      levelBefore: b,
      levelAfter: a,
      tickets: t > 0 ? t : 0
    });else {
      cur.levelBefore = Math.min(cur.levelBefore, b);
      cur.levelAfter = Math.max(cur.levelAfter, a);
      cur.tickets += t > 0 ? t : 0;
    }
  });
  const rows = [...by.values()].map((r, i) => ({
    ...r,
    i
  })).sort((a, b) => b.levelAfter - b.levelBefore - (a.levelAfter - a.levelBefore) || a.i - b.i);
  const unlocks = growthFxSessionUnlocks();
  const gainOf = r => {
    const opened = unlocks.filter(([lv]) => lv > r.levelBefore && lv <= r.levelAfter).map(([lv, text]) => `Lv.${lv} ${text}`);
    const notes = [...(r.tickets > 0 ? [`セッション券 ×${r.tickets}`] : []), ...opened];
    const note = notes.length > 3 ? `${notes.slice(0, 3).join('・\u200b')}・\u200bほか${notes.length - 3}つ` : notes.join('・\u200b');
    return {
      icon: '🎤',
      text: `${growthFxAssistantName(r.assistantId)} セッションLv.${r.levelBefore} → ${r.levelAfter}`,
      up: `+${r.levelAfter - r.levelBefore}`,
      note,
      session: true
    };
  };
  const shown = rows.length > GROWTH_FX_SESSION_ROWS_MAX ? rows.slice(0, GROWTH_FX_SESSION_ROWS_MAX - 1) : rows;
  const gains = shown.map(gainOf);
  if (shown.length < rows.length) {
    const rest = rows.slice(shown.length);
    gains.push({
      icon: '🎤',
      text: `ほか${rest.length}人`,
      note: rest.map(r => `${growthFxAssistantName(r.assistantId)} Lv.${r.levelAfter}`).join('・'),
      session: true
    });
  }
  const top = rows[0] || null;
  return {
    sessionUps: ups,
    levelFrom: top ? top.levelBefore : 0,
    levelTo: top ? top.levelAfter : 0,
    sub: rows.length > 1 ? 'いっしょに演奏した\u200b助手の\u200bセッションLvが\u200b上がった' : top ? `${growthFxAssistantName(top.assistantId)} とのセッションLvが Lv.${top.levelAfter} になった` : '',
    face: top ? growthFxAssistantFace(top.assistantId, 'excited') : null,
    gains: rows.length > 1 || gains[0] && (gains[0].note || rows[0].levelAfter - rows[0].levelBefore > 1) ? gains : []
  };
};
const growthFxSessionLevel = (list = []) => {
  const sheet = growthFxSessionSheet(list);
  if (!sheet.sessionUps.length) return;
  growthFxPush({
    tier: 'level',
    kind: 'session',
    key: 'session:all',
    who: 'session',
    title: 'セッションLv UP!',
    ...sheet
  });
};
const GROWTH_FX_CSS = `
.mh-gfx-chips{position:fixed;top:calc(env(safe-area-inset-top,0px) + 52px);right:10px;z-index:44000;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
.mh-gfx-chips.left{right:auto;left:10px;align-items:flex-start}@media (min-width:768px) and (min-height:601px){.mh-gfx-chips{right:max(10px,calc((100vw - 600px) / 2 + 10px))}.mh-gfx-chips.left{right:auto;left:max(10px,calc((100vw - 600px) / 2 + 10px))}html:has(.mh-home-scene:not([data-assistant-life-map])) .mh-gfx-chips{right:max(10px,calc((100vw - 1024px) / 2 + 10px))}html:has(.mh-home-scene:not([data-assistant-life-map])) .mh-gfx-chips.left{right:auto;left:max(10px,calc((100vw - 1024px) / 2 + 10px))}}.mh-gfx-chips.one .mh-gfx-chip:not(:first-child){display:none}.mh-gfx-chips.one .mh-gfx-chip:first-child::after{content:attr(data-more);margin-left:2px;border-radius:999px;background:#ffffff26;padding:0 5px;font-size:10px;font-weight:900}.mh-gfx-chips.row{flex-direction:row;align-items:flex-start;max-width:calc(100% - 20px);flex-wrap:nowrap}
.mh-gfx-chips.mini .mh-gfx-chip>.min-w-0{display:none}.mh-gfx-chips.mini .mh-gfx-chip{padding:3px 8px 3px 4px;gap:4px}
.mh-gfx-chip{position:relative;display:flex;align-items:center;gap:7px;padding:5px 11px 5px 6px;border-radius:999px;background:linear-gradient(90deg,#1e1b2ef0,#0f172af0);
  border:1.5px solid var(--gc);box-shadow:0 0 14px color-mix(in srgb,var(--gc) 40%,transparent);font-weight:900;font-size:11px;color:#fff;
  animation:mhGfxChipIn .35s cubic-bezier(.2,1.6,.4,1) both}
.mh-gfx-chip.out{animation:mhGfxChipOut .3s ease-in forwards}
.mh-gfx-chip .ico{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--gc) 30%,transparent);font-size:13px;color:var(--gc)}
.mh-gfx-chip .ico.beat{animation:mhGfxBeat .5s ease-out}
.mh-gfx-chip .who{font-size:9px;color:#cbd5e1;line-height:1.1;max-width:9.5em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mh-gfx-chip .txt{font-size:11px;font-weight:800;color:#f8fafc;line-height:1.25;max-width:15em}.mh-gfx-chip .txt b{color:var(--gc);font-weight:900}
.mh-gfx-chip .bar{width:56px;height:5px;border-radius:9px;background:#334155;overflow:hidden;margin-top:2px}
.mh-gfx-chip .bar i{display:block;height:100%;background:var(--gc);transition:width .7s ease-out}
.mh-gfx-chip .num{color:var(--gc);font-size:14px;font-variant-numeric:tabular-nums}
.mh-gfx-chip .num.pop{animation:mhGfxPop .4s cubic-bezier(.2,1.8,.4,1)}
.mh-gfx-chip .pt{position:absolute;left:12px;top:4px;font-size:12px;color:var(--gc);text-shadow:0 0 6px var(--gc);animation:mhGfxFloat 1.1s ease-out both}
@keyframes mhGfxChipIn{from{transform:translateX(26px) scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes mhGfxChipOut{to{transform:translateY(-12px);opacity:0}}
@keyframes mhGfxBeat{40%{transform:scale(1.45)}}
@keyframes mhGfxPop{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}
@keyframes mhGfxFloat{0%{transform:translate(0,0) scale(.4);opacity:0}20%{opacity:1}100%{transform:translate(var(--dx),-46px) scale(.7);opacity:0}}
.mh-gfx-sheet{position:fixed;inset:0;z-index:44500;display:flex;align-items:center;justify-content:center;padding:16px;cursor:pointer}
.mh-gfx-sheet.item{background:#0b102666}
.mh-gfx-card{position:relative;width:min(340px,100%);border-radius:22px;padding:14px 16px 14px;text-align:center;color:#fff;
  background:linear-gradient(180deg,#1f1633f5,#0f172af5);border:2px solid var(--gc);box-shadow:0 0 36px color-mix(in srgb,var(--gc) 40%,transparent),0 12px 40px #0009;
  animation:mhGfxCardIn .45s cubic-bezier(.2,1.5,.4,1) both}
.mh-gfx-card .faces{display:flex;justify-content:center;gap:4px;height:64px}
.mh-gfx-card .faces img{height:116px;margin-top:-60px;object-fit:contain;filter:drop-shadow(0 6px 10px #0008);animation:mhGfxHop .5s .4s ease-out both}
.mh-gfx-card .faces img.round{height:92px;width:92px;margin-top:-46px;border-radius:20px;border:2px solid var(--gc);background:#0f172a;object-fit:cover}
.mh-gfx-card .ttl{font-weight:900;font-size:14px;margin-top:4px;line-height:1.35}
.mh-gfx-card .itm{display:inline-flex;gap:6px;font-size:11px;font-weight:900;color:#e2e8f0;background:#ffffff14;border-radius:999px;padding:3px 10px;margin-top:6px;animation:mhGfxPop .45s .1s ease-out both}
.mh-gfx-card .tag{display:inline-block;font-size:10px;font-weight:900;padding:1px 8px;border-radius:999px;margin-left:4px;background:#ffffff22}
.mh-gfx-card .tag.like{background:#f472b6;color:#3b0a24}.mh-gfx-card .tag.dislike{background:#64748b}
.mh-gfx-row{display:flex;align-items:center;gap:8px;margin-top:10px;text-align:left}
.mh-gfx-row .ico{font-size:18px;width:26px;text-align:center;color:var(--rc)}
.mh-gfx-row .lab{font-size:11px;font-weight:900;color:#cbd5e1}
.mh-gfx-row .lab em{font-style:normal;color:var(--rc)}
.mh-gfx-row .lab .up{margin-left:4px;font-size:10px;background:var(--rc);color:#111;border-radius:6px;padding:0 5px;animation:mhGfxPop .35s cubic-bezier(.2,1.8,.4,1) both}
.mh-gfx-gauge{height:10px;border-radius:9px;background:#334155;position:relative;overflow:hidden;border:1px solid #fff2;margin-top:3px}
.mh-gfx-gauge i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,color-mix(in srgb,var(--rc) 65%,#000),var(--rc))}
.mh-gfx-row .val{font-weight:900;font-size:18px;color:var(--rc);min-width:64px;text-align:right;font-variant-numeric:tabular-nums;line-height:1.1}
.mh-gfx-row .val small{display:block;font-size:9px;color:#94a3b8}
.mh-gfx-hint{font-size:10px;color:#94a3b8;margin-top:10px}
.mh-gfx-burst{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}
.mh-gfx-burst span{position:absolute;color:var(--gc);text-shadow:0 0 10px var(--gc);animation:mhGfxBurst 1.2s var(--d) cubic-bezier(.1,.8,.3,1) both}
@keyframes mhGfxBurst{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}15%{opacity:1}100%{transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) rotate(var(--r));opacity:0}}
@keyframes mhGfxCardIn{from{transform:translateY(30px) scale(.7);opacity:0}to{transform:none;opacity:1}}
@keyframes mhGfxHop{0%{transform:translateY(14px);opacity:0}60%{transform:translateY(-8px);opacity:1}100%{transform:none}}
.mh-gfx-sheet.level{background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--gc) 36%,transparent) 0%,#0b1026f0 62%);animation:mhGfxFade .3s both;overflow:hidden}
.mh-gfx-rays{position:absolute;left:50%;top:38%;width:170vmax;height:170vmax;transform:translate(-50%,-50%);pointer-events:none;
  background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--gc) 14%,transparent) 0 8deg,transparent 8deg 22deg);animation:mhGfxSpin 12s linear infinite;
  -webkit-mask:radial-gradient(circle,#000 0 20%,transparent 60%);mask:radial-gradient(circle,#000 0 20%,transparent 60%)}
.mh-gfx-lv{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;margin-top:-16vh}
.mh-gfx-lv .left{display:flex;flex-direction:column;align-items:center}
.mh-gfx-emblem{position:relative;width:140px;height:140px;display:grid;place-items:center;animation:mhGfxEm .7s .1s cubic-bezier(.2,1.6,.4,1) both}
.mh-gfx-emblem svg{position:absolute;inset:0;width:140px;height:140px;filter:drop-shadow(0 0 20px var(--gc))}
.mh-gfx-emblem .n{position:relative;font-weight:900;font-size:40px;line-height:1;padding-top:6px;text-shadow:0 2px 0 var(--gd),0 0 12px #fff;text-align:center;color:#fff}
.mh-gfx-emblem .n small{display:block;font-size:13px;margin-bottom:-2px}
.mh-gfx-ring{position:absolute;left:50%;top:50%;width:140px;height:140px;border-radius:50%;border:4px solid #fff;transform:translate(-50%,-50%);animation:mhGfxRing .9s .5s ease-out both;pointer-events:none}
.mh-gfx-lv .ttl{font-weight:900;font-size:26px;letter-spacing:.06em;margin-top:6px;color:#fff;text-shadow:0 0 14px var(--gc),0 3px 0 #0006;animation:mhGfxPop .45s .6s cubic-bezier(.2,1.8,.4,1) both}
.mh-gfx-lv .sub{font-size:12px;font-weight:900;color:#e2e8f0;text-align:center;max-width:300px;animation:mhGfxFade .4s .75s both}
.mh-gfx-gains{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:6px;width:min(300px,82vw)}
.mh-gfx-gains li{display:flex;align-items:center;gap:8px;background:#0f172ae0;border:1px solid color-mix(in srgb,var(--gc) 60%,transparent);border-radius:12px;padding:6px 10px;font-size:12px;font-weight:900;text-align:left;
  animation:mhGfxGain .4s var(--d) cubic-bezier(.2,1.5,.4,1) both}
/* 添え書き・説明は言葉の途中で折らない(空白・「・」・U+200B の所だけで折る) */
.mh-gfx-lv .sub{word-break:keep-all;overflow-wrap:anywhere}
.mh-gfx-gains li small{word-break:keep-all;overflow-wrap:anywhere;display:block;font-size:10px;color:#94a3b8;font-weight:700;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
/* 行が多くても画面の外へ出さない(2026-11-08 社長のスクショ: セッションLv の行が20行以上並び、見出しも下も切れた)。入りきらない分は中で送る */
.mh-gfx-gains{max-height:calc(var(--mh-vh) - 400px);min-height:0;overflow-y:auto;overscroll-behavior:contain}
.mh-gfx-gains li .new{margin-left:auto;font-size:9px;background:var(--gc);color:#111;border-radius:6px;padding:1px 5px}
.mh-gfx-face{position:absolute;height:32vh;left:50%;margin-left:-21vh;bottom:0;z-index:1;pointer-events:none;animation:mhGfxRise .6s .85s cubic-bezier(.2,1.4,.4,1) both;filter:drop-shadow(0 0 20px #000a)}
.mh-gfx-lv-hint{position:absolute;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);left:0;right:0;text-align:center;font-size:10px;color:#cbd5e1;z-index:3;animation:mhGfxFade .3s 1.6s both}
.mh-gfx-conf{position:absolute;left:50%;top:38%;width:8px;height:12px;pointer-events:none;animation:mhGfxConf 1.8s var(--d) cubic-bezier(.1,.7,.3,1) both}
@keyframes mhGfxConf{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}10%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}
@keyframes mhGfxSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes mhGfxFade{from{opacity:0}to{opacity:1}}
@keyframes mhGfxEm{0%{transform:scale(.1) rotate(-30deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes mhGfxRing{0%{transform:translate(-50%,-50%) scale(.6);opacity:1}100%{transform:translate(-50%,-50%) scale(2.6);opacity:0}}
@keyframes mhGfxRise{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
@keyframes mhGfxGain{from{transform:translateY(14px) scale(.9);opacity:0}to{transform:none;opacity:1}}
@media (orientation:landscape){
  .mh-gfx-lv{flex-direction:row;gap:22px;margin-top:0}
  .mh-gfx-sheet.has-face .mh-gfx-lv{margin-left:min(36vw,300px)}
  .mh-gfx-lv .sub{max-width:240px}
  .mh-gfx-gains{margin-top:0;width:290px;max-height:calc(var(--mh-vh) - 48px)}
  .mh-gfx-face{left:0;margin-left:0;height:62vh}
}
/* 🔄 横(端末は縦のまま、アプリが画面を回す)でも横画面の並びにする(2026-11-08)。回っているとき vh は回した後の横幅・vw は高さになる */
[data-mh-view-rotation="true"] .mh-gfx-lv{flex-direction:row;gap:22px;margin-top:0}
[data-mh-view-rotation="true"] .mh-gfx-sheet.has-face .mh-gfx-lv{margin-left:min(36vh,300px)}
[data-mh-view-rotation="true"] .mh-gfx-lv .sub{max-width:240px}
[data-mh-view-rotation="true"] .mh-gfx-gains{margin-top:0;width:290px;max-height:calc(100vw - 48px)}
[data-mh-view-rotation="true"] .mh-gfx-face{left:0;margin-left:0;height:62vw}
/* 最後の形(押して飛ばした・軽い設定): 動きを終わらせた状態で見せる */
.mh-gfx-done *,.mh-gfx-done{animation-delay:0s !important;animation-duration:.01s !important}
.mh-gfx-done .mh-gfx-rays{animation:none !important}
/* 控えめ: 粒・光の筋・紙吹雪・光の輪を出さない */
.mh-gfx-reduced .pt,.mh-gfx-reduced .mh-gfx-burst,.mh-gfx-reduced .mh-gfx-rays,.mh-gfx-reduced .mh-gfx-conf,.mh-gfx-reduced .mh-gfx-ring{display:none}
/* 最小: 動かさない(札・カード・帯がその場に出て消えるだけ) */
.mh-gfx-minimal *,.mh-gfx-minimal{animation:none !important;transition:none !important}
.mh-gfx-minimal .pt,.mh-gfx-minimal .mh-gfx-burst,.mh-gfx-minimal .mh-gfx-rays,.mh-gfx-minimal .mh-gfx-conf,.mh-gfx-minimal .mh-gfx-ring,.mh-gfx-minimal .mh-gfx-face{display:none}
.mh-gfx-band{position:relative;width:100%;padding:12px 16px;display:flex;flex-direction:column;align-items:center;gap:2px;font-weight:900;color:#fff;
  background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--gc) 45%,#0f172a) 20% 80%,transparent);border-block:1.5px solid var(--gc)}
.mh-gfx-band .big{font-size:20px;white-space:nowrap}
.mh-gfx-band small{font-size:11px;color:#e2e8f0;text-align:center}
`;
let growthFxCssDone = false;
const ensureGrowthFxCss = () => {
  if (growthFxCssDone || typeof document === 'undefined') return;
  growthFxCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-growth-fx-css', '');
  el.textContent = GROWTH_FX_CSS;
  document.head.appendChild(el);
};
const growthFxVisible = (screen, domHold = {}) => {
  const all = GROWTH_FX_CALM_SCREENS.has(screen) && !domHold.all;
  const sheet = all && !domHold.sheet;
  return {
    all,
    sheet,
    level: sheet && !(domHold.quickAnywhere && screen !== 'HOME')
  };
};
const growthFxLevelOf = load => {
  let reduce = false;
  try {
    reduce = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {}
  if (reduce || load === 'MINIMAL') return 'minimal';
  if (load === 'STANDARD' || load === 'LIGHT') return 'reduced';
  return 'full';
};
const growthFxBurstBits = (n, delay, size) => Array.from({
  length: n
}, (_, i) => {
  const a = i / n * Math.PI * 2,
    r = 150 + i % 3 * 40;
  return {
    x: `${Math.round(Math.cos(a) * r)}px`,
    y: `${Math.round(Math.sin(a) * r - 30)}px`,
    r: `${i * 47 % 90 - 45}deg`,
    d: `${(delay + i % 4 * 0.04).toFixed(2)}s`,
    s: size - i % 3 * 4
  };
});
const GROWTH_FX_CONFETTI_COLORS = ['#fde047', '#ffffff', '#c084fc', '#22d3ee'];
const GrowthFxCount = ({
  from = 0,
  to = 0,
  delay = 0,
  duration = 1000,
  instant = false,
  prefix = ''
}) => {
  const [v, setV] = useState(instant ? to : from);
  useEffect(() => {
    if (instant) {
      setV(to);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now() + delay;
    const step = now => {
      const x = Math.max(0, Math.min(1, (now - t0) / Math.max(1, duration)));
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - x, 3))));
      if (x < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, to, delay, duration, instant]);
  return React.createElement("span", null, prefix, Number(v).toLocaleString());
};
const GrowthFxGauge = ({
  from = 0,
  to = 0,
  wrap = false,
  delay = 700,
  instant = false
}) => {
  const [w, setW] = useState(instant ? to : from);
  const [noTr, setNoTr] = useState(false);
  useEffect(() => {
    if (instant) {
      setW(to);
      return undefined;
    }
    const ts = [];
    if (wrap) {
      ts.push(setTimeout(() => setW(100), delay));
      ts.push(setTimeout(() => {
        setNoTr(true);
        setW(0);
      }, delay + 650));
      ts.push(setTimeout(() => {
        setNoTr(false);
        setW(to);
      }, delay + 720));
    } else ts.push(setTimeout(() => setW(to), delay));
    return () => ts.forEach(clearTimeout);
  }, [from, to, wrap, delay, instant]);
  return React.createElement("div", {
    className: "mh-gfx-gauge"
  }, React.createElement("i", {
    style: {
      width: `${w}%`,
      transition: noTr ? 'none' : 'width .65s cubic-bezier(.3,0,.2,1)'
    }
  }));
};
const GrowthFxChip = ({
  chip,
  level,
  held
}) => {
  const k = growthFxKind(chip.kind);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (held) return undefined;
    setOut(false);
    const ms = chip.text ? GROWTH_FX_TEXT_MS : GROWTH_FX_SMALL_MS;
    const t1 = setTimeout(() => setOut(true), ms);
    const t2 = setTimeout(() => growthFxDropSmall(chip.id), ms + 320);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [chip.id, chip.rev, held]);
  const pts = level === 'full' ? [0, 1, 2, 3] : [];
  if (chip.text) return React.createElement("div", {
    className: `mh-gfx-chip text${out ? ' out' : ''}`,
    "data-growth-fx-chip": chip.kind,
    "data-growth-fx-chip-id": chip.id,
    style: {
      '--gc': k.color
    }
  }, React.createElement("span", {
    className: "ico beat",
    "aria-hidden": "true"
  }, cardIconNode(k.icon, 13)), React.createElement("span", {
    className: "txt"
  }, React.createElement("b", null, k.label), " ", chip.text));
  return React.createElement("div", {
    className: `mh-gfx-chip${out ? ' out' : ''}`,
    "data-growth-fx-chip": chip.kind,
    style: {
      '--gc': k.color
    }
  }, React.createElement("span", {
    key: `i${chip.rev}`,
    className: "ico beat",
    "aria-hidden": "true"
  }, cardIconNode(k.icon, 13)), React.createElement("span", {
    className: "min-w-0"
  }, React.createElement("span", {
    className: "who block"
  }, chip.name ? `${chip.name}・` : '', k.label), React.createElement("span", {
    className: "bar block"
  }, React.createElement("i", {
    style: {
      width: `${chip.pctTo}%`
    }
  }))), React.createElement("span", {
    key: `n${chip.rev}`,
    className: "num pop"
  }, "+", Number(chip.gain).toLocaleString()), pts.map(i => React.createElement("span", {
    key: `p${chip.rev}-${i}`,
    className: "pt",
    "aria-hidden": "true",
    style: {
      '--dx': `${i * 53 % 50 - 25}px`,
      animationDelay: `${0.15 + i * 0.1}s`
    }
  }, k.particle)));
};
const GrowthFxItemCard = ({
  sheet,
  level,
  onClose
}) => {
  const k = growthFxKind(sheet.kind);
  const instant = level === 'minimal';
  useEffect(() => {
    const t = setTimeout(onClose, GROWTH_FX_ITEM_MS);
    return () => clearTimeout(t);
  }, [sheet.id]);
  const reaction = sheet.reaction === 'like' || sheet.reaction === 'dislike' ? sheet.reaction : null;
  return React.createElement("div", {
    className: `mh-gfx-sheet item mh-gfx-${level}`,
    "data-growth-fx-sheet": "item",
    "data-growth-fx-kind": sheet.kind,
    role: "dialog",
    "aria-label": sheet.title || '',
    style: {
      '--gc': k.color
    },
    onClick: onClose
  }, React.createElement("div", {
    className: "mh-gfx-card"
  }, (sheet.faces || []).length > 0 && React.createElement("div", {
    className: "faces"
  }, sheet.faces.map((src, i) => React.createElement("img", {
    key: i,
    src: src,
    alt: "",
    className: sheet.faceRound ? 'round' : '',
    style: {
      animationDelay: `${0.4 + i * 0.15}s`
    }
  }))), React.createElement("div", {
    className: "ttl"
  }, sheet.title, reaction && React.createElement("span", {
    className: `tag ${reaction}`
  }, reaction === 'like' ? '大好き！' : 'ちょっと苦手…')), sheet.item && React.createElement("div", {
    className: "itm"
  }, sheet.item), sheet.sub && React.createElement("div", {
    className: "itm",
    "data-growth-fx-note": true
  }, sheet.sub), (sheet.rows || []).map((row, i) => {
    const rk = growthFxKind(row.kind);
    const lvUp = growthFxNum(row.levelTo) > growthFxNum(row.levelFrom);
    return React.createElement("div", {
      key: i,
      className: "mh-gfx-row",
      style: {
        '--rc': rk.color
      }
    }, React.createElement("span", {
      className: "ico",
      "aria-hidden": "true"
    }, cardIconNode(rk.icon, 18)), React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("div", {
      className: "lab"
    }, React.createElement("em", null, row.label || rk.label, row.levelTo != null ? React.createElement(React.Fragment, null, " Lv.", React.createElement(GrowthFxCount, {
      from: row.levelFrom,
      to: row.levelTo,
      delay: 900,
      duration: 900,
      instant: instant
    })) : null), lvUp && React.createElement("span", {
      className: "up",
      style: {
        animationDelay: instant ? '0s' : '1.6s'
      }
    }, "Lv +", row.levelTo - row.levelFrom)), React.createElement(GrowthFxGauge, {
      from: row.pctFrom,
      to: row.pctTo,
      wrap: lvUp,
      delay: 700 + i * 400,
      instant: instant
    })), React.createElement("div", {
      className: "val"
    }, React.createElement(GrowthFxCount, {
      from: 0,
      to: growthFxNum(row.gain),
      delay: 700 + i * 400,
      duration: 1100,
      instant: instant,
      prefix: "+"
    }), row.unit && React.createElement("small", null, row.unit)));
  }), React.createElement("div", {
    className: "mh-gfx-hint"
  }, "押すと閉じる")), level === 'full' && React.createElement("div", {
    className: "mh-gfx-burst",
    "aria-hidden": "true"
  }, growthFxBurstBits(reaction === 'like' ? 18 : 12, 0.7, 18).map((b, i) => React.createElement("span", {
    key: i,
    style: {
      '--x': b.x,
      '--y': b.y,
      '--r': b.r,
      '--d': b.d,
      fontSize: `${b.s}px`
    }
  }, k.particle))));
};
const GrowthFxLevelUp = ({
  sheet,
  level,
  onClose
}) => {
  const k = growthFxKind(sheet.kind);
  const [done, setDone] = useState(level === 'minimal');
  const opened = useRef(Date.now());
  useEffect(() => {
    try {
      if (level !== 'minimal' && typeof Audio_ !== 'undefined') Audio_.se.levelUp();
    } catch {}
  }, [sheet.id]);
  const next = () => {
    if (Date.now() - opened.current < 250) return;
    if (!done) setDone(true);else onClose();
  };
  const gains = Array.isArray(sheet.gains) ? sheet.gains : [];
  const jumpFrom = growthFxNum(sheet.levelFrom),
    jumpTo = growthFxNum(sheet.levelTo);
  const jump = jumpFrom > 0 && jumpTo - jumpFrom >= 2;
  const label = jump ? `${k.label}が Lv.${jumpFrom} から Lv.${jumpTo} に上がりました` : `${k.label}が Lv.${sheet.levelTo} に上がりました`;
  if (level === 'minimal') {
    return React.createElement("div", {
      className: "mh-gfx-sheet level-mini mh-gfx-minimal",
      "data-growth-fx-sheet": "level",
      "data-growth-fx-kind": sheet.kind,
      role: "dialog",
      "aria-label": label,
      style: {
        '--gc': k.color,
        background: '#0b102699'
      },
      onClick: onClose
    }, React.createElement("div", {
      className: "mh-gfx-band"
    }, React.createElement("span", {
      className: "big"
    }, cardIconNode(k.icon, 20), " ", k.label, " ", jump ? `Lv.${jumpFrom} → ` : '', "Lv.", sheet.levelTo), React.createElement("small", null, sheet.sub, gains.length ? ` ・ ${gains.map(g => g.text).join('・')}` : ''), React.createElement("small", null, "押すと閉じる")));
  }
  const conf = level === 'full' ? Array.from({
    length: 24
  }, (_, i) => ({
    c: i % 2 ? k.color : GROWTH_FX_CONFETTI_COLORS[i % 4],
    x: `${i * 71 % 340 - 170}px`,
    y: `${i * 43 % 300 - 200}px`,
    r: `${i * 57}deg`,
    d: `${(0.5 + i % 6 * 0.05).toFixed(2)}s`
  })) : [];
  return React.createElement("div", {
    className: `mh-gfx-sheet level mh-gfx-${level}${done ? ' mh-gfx-done' : ''}${sheet.face ? ' has-face' : ''}`,
    "data-growth-fx-sheet": "level",
    "data-growth-fx-kind": sheet.kind,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": label,
    tabIndex: 0,
    style: {
      '--gc': k.color,
      '--gd': k.deep
    },
    onClick: next,
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        next();
      }
    }
  }, React.createElement("div", {
    className: "mh-gfx-rays",
    "aria-hidden": "true"
  }), conf.map((c, i) => React.createElement("span", {
    key: i,
    className: "mh-gfx-conf",
    "aria-hidden": "true",
    style: {
      background: c.c,
      '--x': c.x,
      '--y': c.y,
      '--r': c.r,
      '--d': c.d
    }
  })), sheet.face && React.createElement("img", {
    className: "mh-gfx-face",
    src: sheet.face,
    alt: ""
  }), React.createElement("div", {
    className: "mh-gfx-lv"
  }, React.createElement("div", {
    className: "left"
  }, React.createElement("div", {
    className: "mh-gfx-emblem"
  }, React.createElement("svg", {
    viewBox: "0 0 100 100",
    "aria-hidden": "true"
  }, sheet.kind === 'bond' ? React.createElement("path", {
    d: "M50 88 C20 66 6 50 6 32 C6 18 17 8 30 8 C40 8 46 14 50 21 C54 14 60 8 70 8 C83 8 94 18 94 32 C94 50 80 66 50 88Z",
    fill: k.color,
    stroke: "#fff",
    strokeWidth: "3"
  }) : sheet.kind === 'friend' ? React.createElement("g", {
    fill: k.color,
    stroke: "#fff",
    strokeWidth: "3"
  }, React.createElement("circle", {
    cx: "36",
    cy: "52",
    r: "32"
  }), React.createElement("circle", {
    cx: "64",
    cy: "52",
    r: "32",
    fillOpacity: ".85"
  })) : sheet.kind === 'star' ? React.createElement("path", {
    d: "M50 4 L62 36 L96 38 L69 59 L79 93 L50 73 L21 93 L31 59 L4 38 L38 36 Z",
    fill: k.color,
    stroke: "#fff",
    strokeWidth: "3"
  }) : React.createElement("path", {
    d: "M50 6 L88 20 L84 58 C80 76 66 88 50 95 C34 88 20 76 16 58 L12 20 Z",
    fill: k.color,
    stroke: "#fff",
    strokeWidth: "3"
  })), React.createElement("span", {
    className: "n"
  }, React.createElement("small", null, "Lv."), sheet.levelTo), React.createElement("div", {
    className: "mh-gfx-ring",
    "aria-hidden": "true"
  })), React.createElement("div", {
    className: "ttl"
  }, sheet.title || `${k.label} UP!`), jump && React.createElement("div", {
    className: "sub",
    "data-growth-fx-level-jump": true
  }, React.createElement("b", null, "Lv.", jumpFrom, " → Lv.", jumpTo)), sheet.sub && React.createElement("div", {
    className: "sub"
  }, sheet.sub)), gains.length > 0 && React.createElement("ul", {
    className: "mh-gfx-gains",
    "aria-label": "新しく開いたもの"
  }, gains.map((g, i) => React.createElement("li", {
    key: i,
    style: {
      '--d': `${1.2 + i * 0.3}s`
    }
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, cardIconNode(g.icon || '✨', 14)), React.createElement("span", {
    className: "min-w-0"
  }, React.createElement("b", null, String(g.text || '')), g.note && React.createElement("small", null, String(g.note))), g.up && React.createElement("span", {
    className: "new",
    "data-gfx-session-up": true
  }, String(g.up)), g.isNew && React.createElement("span", {
    className: "new"
  }, "NEW"))))), React.createElement("div", {
    className: "mh-gfx-lv-hint"
  }, done ? '押すと閉じる' : '押すと先へ'));
};
const GROWTH_FX_CHIP_TOPS = [52, 8, 96, 140];
const GROWTH_FX_CHIP_BUSY_SEL = 'button,a,input,[role="tab"],[role="button"],[data-assistant-bubble],img,svg,p,span,b,small,strong,em,h1,h2,h3,h4,li,label,div,[data-alf-face]';
const growthFxChipSnapshot = cache => {
  if (cache && cache.snap) return cache.snap;
  const snap = [];
  for (const el of document.querySelectorAll(GROWTH_FX_CHIP_BUSY_SEL)) {
    const e = el.getBoundingClientRect();
    if (!e.width || !e.height) {
      snap.push({
        el,
        e,
        shown: false,
        textRects: []
      });
      continue;
    }
    const cs = getComputedStyle(el);
    const shown = !(cs.visibility === 'hidden' || Number(cs.opacity) === 0);
    const isPic = /^(IMG|SVG)$/i.test(el.tagName) || el.hasAttribute('data-alf-face');
    const isAct = el.matches('button,a,input,[role="tab"],[role="button"],[data-assistant-bubble]');
    const textRects = [];
    if (shown) for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      textRects.push(...rg.getClientRects());
    }
    snap.push({
      el,
      e,
      shown,
      isPic,
      isAct,
      textRects
    });
  }
  if (cache) cache.snap = snap;
  return snap;
};
const growthFxChipPointStack = (cache, x, y) => {
  if (!cache) return document.elementsFromPoint(x, y);
  const pts = cache.pts || (cache.pts = new Map());
  const k = `${Math.round(x * 2)},${Math.round(y * 2)}`;
  let v = pts.get(k);
  if (!v) {
    v = document.elementsFromPoint(x, y);
    pts.set(k, v);
  }
  return v;
};
const growthFxChipSpotScore = (box, first = false, cache = null) => {
  if (typeof document === 'undefined' || !document.elementsFromPoint) return 0;
  const r = [...box.querySelectorAll('.mh-gfx-chip')].reduce((a, c) => {
    const q = c.getBoundingClientRect();
    if (!q.width || !q.height) return a;
    return {
      left: Math.min(a.left, q.left),
      top: Math.min(a.top, q.top - 12),
      right: Math.max(a.right, q.right),
      bottom: Math.max(a.bottom, q.bottom + 4)
    };
  }, (() => {
    const b = box.getBoundingClientRect();
    return {
      left: b.left,
      top: b.top,
      right: b.right,
      bottom: b.bottom
    };
  })());
  r.width = r.right - r.left;
  r.height = r.bottom - r.top;
  let score = 0;
  for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.25, 0.75]) {
    const x = r.left + r.width * fx,
      y = r.top + r.height * fy;
    const under = growthFxChipPointStack(cache, x, y).find(el => !box.contains(el) && !el.contains(box));
    if (!under) continue;
    if (under.closest('button,a,input,[role="tab"],[role="button"],[data-assistant-bubble]')) {
      score += 3;
      if (first) return score;
    } else if ([...under.childNodes].some(n => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return false;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      return [...rg.getClientRects()].some(q => x >= q.left - 2 && x <= q.right + 2 && y >= q.top - 2 && y <= q.bottom + 2);
    })) {
      score += 2;
      if (first) return score;
    }
  }
  const vw = window.innerWidth,
    vh = window.innerHeight;
  if (r.left < 4 || r.top < -8 || r.right > vw - 4 || r.bottom > vh - 4) {
    score += 5;
    if (first) return score;
  }
  const hit = e => Math.min(r.right, e.right) - Math.max(r.left, e.left) > 1 && Math.min(r.bottom, e.bottom) - Math.max(r.top, e.top) > 1;
  const seen = (el, e) => {
    const x0 = Math.max(r.left, e.left),
      y0 = Math.max(r.top, e.top),
      x1 = Math.min(r.right, e.right),
      y1 = Math.min(r.bottom, e.bottom);
    return [[x0 + 1, y0 + 1], [(x0 + x1) / 2, (y0 + y1) / 2]].some(([cx, cy]) => {
      const top = growthFxChipPointStack(cache, cx, cy).find(x => !box.contains(x) && !x.contains(box));
      return !top || top === el || el.contains(top) || top.contains(el);
    });
  };
  for (const sh of document.querySelectorAll('.mhl-sheet,[data-mhl-sheet],[role="dialog"]')) {
    if (box.contains(sh) || sh.contains(box)) continue;
    const e = sh.getBoundingClientRect();
    if (!e.width || !e.height || !hit(e)) continue;
    const cs = getComputedStyle(sh);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    score += 3;
    if (first) return score;
  }
  for (const it of growthFxChipSnapshot(cache)) {
    const el = it.el;
    if (box.contains(el)) continue;
    const e = it.e;
    if (!e.width || !e.height || !hit(e)) continue;
    if (!it.shown) continue;
    const {
      isPic,
      isAct
    } = it;
    if (it.textRects.length) {
      let on = null;
      for (const q of it.textRects) if (hit(q)) {
        on = q;
        break;
      }
      if (on && seen(el, on)) {
        score += isAct ? 3 : 2;
        if (first) return score;
        continue;
      }
      if (!isAct) continue;
    }
    if (!isPic && !isAct) continue;
    if (e.width > vw * 0.9 || e.height > vh * 0.5) continue;
    if (!seen(el, e)) continue;
    score += isAct ? 3 : 1;
    if (first) return score;
  }
  return score;
};
const growthFxChipSpotBusy = (box, cache = null) => growthFxChipSpotScore(box, true, cache) > 0;
const GrowthFxChipsBox = ({
  level,
  count,
  children
}) => {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const place = () => {
      const box = ref.current;
      if (!box) return;
      const frameH = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.active && RHYTHM_VIEW_ROTATION.active() ? window.innerWidth : window.innerHeight;
      const steps = [];
      for (let y = frameH - 10 - box.offsetHeight; y >= 8; y -= 24) steps.push(Math.round(y));
      const tops = [...new Set([...GROWTH_FX_CHIP_TOPS, Math.max(60, frameH - 120 - box.offsetHeight), ...steps])];
      const spotCache = {};
      const chipEls = box.querySelectorAll('.mh-gfx-chip');
      const more = Math.max(0, chipEls.length - 1);
      if (chipEls[0]) chipEls[0].setAttribute('data-more', more ? `ほか${more}` : '');
      for (const [mini, row, one] of [[false, false, false], [true, false, false], [true, true, false], ...(more ? [[true, false, true]] : [])]) {
        box.classList.toggle('mini', mini);
        box.classList.toggle('row', row);
        box.classList.toggle('one', one);
        for (const left of [false, true]) {
          box.classList.toggle('left', left);
          for (const t of tops) {
            box.style.top = `calc(env(safe-area-inset-top, 0px) + ${t}px)`;
            if (!growthFxChipSpotBusy(box, spotCache)) {
              box.dataset.growthFxChipsTop = `${mini ? 'mini-' : ''}${row ? 'row-' : ''}${one ? 'one-' : ''}${left ? 'left-' : ''}${t}`;
              return;
            }
          }
        }
      }
      let best = null;
      for (const [row, one] of [[false, false], [true, false], ...(more ? [[false, true]] : [])]) for (const left of [false, true]) {
        box.classList.toggle('row', row);
        box.classList.toggle('one', one);
        box.classList.toggle('left', left);
        for (const t of tops) {
          box.style.top = `calc(env(safe-area-inset-top, 0px) + ${t}px)`;
          const sc = growthFxChipSpotScore(box, false, spotCache);
          if (!best || sc < best.sc) best = {
            sc,
            left,
            t,
            row,
            one
          };
        }
      }
      box.classList.toggle('row', !!(best && best.row));
      box.classList.toggle('one', !!(best && best.one));
      box.classList.toggle('left', !!(best && best.left));
      box.style.top = `calc(env(safe-area-inset-top, 0px) + ${best ? best.t : GROWTH_FX_CHIP_TOPS[1]}px)`;
      box.dataset.growthFxChipsTop = `mini-busy${best ? `-${best.left ? 'left-' : ''}${best.t}` : ''}`;
    };
    place();
    let tm = null;
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(list => {
      if (list.every(m => ref.current && ref.current.contains(m.target))) return;
      if (tm) return;
      tm = setTimeout(() => {
        tm = null;
        place();
      }, 50);
    }) : null;
    if (mo && document.body) mo.observe(document.body, {
      childList: true,
      subtree: true
    });
    const onAnimEnd = e => {
      if (ref.current && ref.current.contains(e.target)) return;
      if (tm) return;
      tm = setTimeout(() => {
        tm = null;
        place();
      }, 50);
    };
    document.addEventListener('animationend', onAnimEnd, true);
    document.addEventListener('transitionend', onAnimEnd, true);
    const t1 = setTimeout(place, 500),
      t2 = setTimeout(place, 1500),
      iv = setInterval(place, 700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearInterval(iv);
      if (tm) clearTimeout(tm);
      if (mo) mo.disconnect();
      document.removeEventListener('animationend', onAnimEnd, true);
      document.removeEventListener('transitionend', onAnimEnd, true);
    };
  }, [count]);
  return React.createElement("div", {
    ref: ref,
    className: `mh-gfx-chips mh-gfx-${level}`,
    "data-growth-fx-chips": true,
    "aria-live": "polite"
  }, children);
};
const GrowthFxLayer = ({
  screen,
  load
}) => {
  const [, setTick] = useState(0);
  const [domHold, setDomHold] = useState({
    all: false,
    sheet: false,
    quickAnywhere: false,
    monsuc: false
  });
  useEffect(() => {
    ensureGrowthFxCss();
    return growthFxSubscribe(() => setTick(t => t + 1));
  }, []);
  const small = GROWTH_FX_STORE.small,
    sheets = GROWTH_FX_STORE.sheets;
  const pending = small.length + sheets.length;
  useEffect(() => {
    if (!pending || typeof document === 'undefined') return undefined;
    const check = () => {
      const all = !!document.querySelector(GROWTH_FX_HOLD_ALL_SELECTOR);
      const sheet = all || !!document.querySelector(GROWTH_FX_HOLD_SHEET_SELECTOR);
      const quickAnywhere = !!document.querySelector(GROWTH_FX_HOLD_LEVEL_OFF_HOME_SELECTOR);
      const monsuc = !!document.querySelector(GROWTH_FX_MONSUC_SELECTOR);
      setDomHold(prev => prev.all === all && prev.sheet === sheet && prev.quickAnywhere === quickAnywhere && prev.monsuc === monsuc ? prev : {
        all,
        sheet,
        quickAnywhere,
        monsuc
      });
    };
    check();
    const t = setInterval(check, 600);
    return () => clearInterval(t);
  }, [pending > 0]);
  if (!pending) return null;
  const vis = growthFxVisible(screen, domHold);
  const holdAll = !vis.all;
  const level = growthFxLevelOf(load);
  const atHome = screen === 'HOME' && !domHold.monsuc;
  const sheet = sheets.find(s => growthFxSheetReady(s, vis, atHome)) || null;
  const smallMax = atHome && (typeof homeV2At !== 'function' || homeV2At()) ? 1 : GROWTH_FX_SMALL_MAX;
  return React.createElement(React.Fragment, null, !holdAll && !sheet && small.length > 0 && React.createElement(GrowthFxChipsBox, {
    level: level,
    count: Math.min(small.length, smallMax)
  }, [...small].sort((a, b) => (b.text ? 1 : 0) - (a.text ? 1 : 0)).slice(0, smallMax).map(c => React.createElement(GrowthFxChip, {
    key: c.id,
    chip: c,
    level: level,
    held: false
  }))), sheet && (sheet.tier === 'level' ? React.createElement(GrowthFxLevelUp, {
    key: sheet.id,
    sheet: sheet,
    level: level,
    onClose: () => growthFxDropSheet(sheet.id)
  }) : React.createElement(GrowthFxItemCard, {
    key: sheet.id,
    sheet: sheet,
    level: level,
    onClose: () => growthFxDropSheet(sheet.id)
  })));
};
const QUICK_ANYWHERE_FLOAT_STEP = 6;
const QUICK_ANYWHERE_FLOAT_MAX_LIFT = 0.6;
const QUICK_ANYWHERE_FLOAT_SIDES = Object.freeze({
  TEMPLE: 'left'
});
const quickAnywhereFloatSlot = el => {
  if (typeof document === 'undefined' || !el) return null;
  const slot = document.querySelector('[data-quick-anywhere-slot]');
  if (!slot || !slot.getClientRects().length) return null;
  const r = slot.getBoundingClientRect();
  const w = el.offsetWidth || 70,
    h = el.offsetHeight || 34;
  if (r.width < w || r.height < h) return null;
  return {
    side: 'right',
    lift: 0,
    slot: true,
    top: Math.round(r.top + (r.height - h) / 2),
    left: Math.round(r.left + (r.width - w) / 2)
  };
};
const quickAnywhereFloatStyle = spot => {
  const s = spot.hidden ? {
    visibility: 'hidden',
    pointerEvents: 'none'
  } : {
    opacity: 0.86
  };
  if (spot.slot) return Object.assign(s, {
    position: 'fixed',
    top: `${spot.top}px`,
    left: `${spot.left}px`
  });
  Object.assign(s, {
    position: 'fixed',
    bottom: `max(${8 + spot.lift}px, calc(var(--mh-sa-bottom, 0px) + ${6 + spot.lift}px))`
  });
  if (spot.side === 'right') s.right = 'max(8px, calc(var(--mh-sa-right, 0px) + 6px))';else s.left = 'max(8px, calc(var(--mh-sa-left, 0px) + 6px))';
  return s;
};
const quickAnywhereFloatRect = (el, spot) => {
  const w = el.offsetWidth || 70,
    h = el.offsetHeight || 34;
  if (spot.slot) return {
    left: spot.left,
    top: spot.top,
    right: spot.left + w,
    bottom: spot.top + h
  };
  const css = getComputedStyle(document.documentElement);
  const num = v => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  };
  const saB = num(css.getPropertyValue('--mh-sa-bottom')),
    saL = num(css.getPropertyValue('--mh-sa-left')),
    saR = num(css.getPropertyValue('--mh-sa-right'));
  const bottom = Math.max(8 + spot.lift, saB + 6 + spot.lift);
  const top = window.innerHeight - bottom - h;
  const left = spot.side === 'right' ? window.innerWidth - Math.max(8, saR + 6) - w : Math.max(8, saL + 6);
  const R = {
    left,
    top,
    right: left + w,
    bottom: top + h
  };
  return R;
};
const quickAnywhereFloatHits = (el, spot, known = null) => {
  if (typeof document === 'undefined' || !el) return 0;
  const R = quickAnywhereFloatRect(el, spot);
  let hits = 0;
  for (const o of document.querySelectorAll('button,a,[role=button],[data-quick-avoid]')) {
    if (o === el || el.contains(o) || o.contains(el) || o.closest('[data-quick-anywhere-detail]') || !o.getClientRects().length) continue;
    if (o.closest('[aria-hidden="true"]')) continue;
    if (known && known.has(o) && !o.hasAttribute('data-quick-avoid')) continue;
    const cs = getComputedStyle(o);
    if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || Number(cs.opacity) === 0) continue;
    const r = o.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (Math.min(R.right, r.right) - Math.max(R.left, r.left) > 1 && Math.min(R.bottom, r.bottom) - Math.max(R.top, r.top) > 1) hits++;
  }
  return hits;
};
const quickAnywhereFloatPick = (el, screen) => {
  const first = QUICK_ANYWHERE_FLOAT_SIDES[screen] === 'left' ? 'left' : 'right';
  const sides = first === 'left' ? ['left', 'right'] : ['right', 'left'];
  const slot = quickAnywhereFloatSlot(el);
  if (slot && quickAnywhereFloatHits(el, slot) === 0) return slot;
  for (const side of sides) {
    const spot = {
      side,
      lift: 0
    };
    if (quickAnywhereFloatHits(el, spot) === 0) return spot;
  }
  const maxLift = Math.max(0, Math.floor((typeof window !== 'undefined' ? window.innerHeight : 0) * QUICK_ANYWHERE_FLOAT_MAX_LIFT / QUICK_ANYWHERE_FLOAT_STEP)) * QUICK_ANYWHERE_FLOAT_STEP;
  for (const side of sides) {
    for (let lift = QUICK_ANYWHERE_FLOAT_STEP; lift <= maxLift; lift += QUICK_ANYWHERE_FLOAT_STEP) {
      const spot = {
        side,
        lift
      };
      if (quickAnywhereFloatHits(el, spot) === 0) return spot;
    }
  }
  return {
    side: first,
    lift: 0,
    hidden: true
  };
};
const QuickAnywhereFloat = ({
  screen,
  children,
  style,
  ...rest
}) => {
  const ref = useRef(null);
  const [spot, setSpot] = useState({
    side: QUICK_ANYWHERE_FLOAT_SIDES[screen] === 'left' ? 'left' : 'right',
    lift: 0
  });
  const knownRef = useRef(new WeakSet());
  const placedRef = useRef(null);
  React.useLayoutEffect(() => {
    const remember = base => {
      const set = new WeakSet();
      const el = ref.current;
      if (typeof document !== 'undefined' && el) {
        const R = quickAnywhereFloatRect(el, base);
        for (const o of document.querySelectorAll('button,a,[role=button],[data-quick-avoid]')) {
          const r = o.getBoundingClientRect();
          if (!(Math.min(R.right, r.right) - Math.max(R.left, r.left) > 1 && Math.min(R.bottom, r.bottom) - Math.max(R.top, r.top) > 1)) set.add(o);
        }
      }
      knownRef.current = set;
    };
    const decide = () => {
      if (!ref.current) return;
      const next = quickAnywhereFloatPick(ref.current, screen);
      const base = {
        side: next.side,
        lift: next.lift,
        ...(next.slot ? {
          slot: true,
          top: next.top,
          left: next.left
        } : {})
      };
      placedRef.current = {
        ...base,
        fromHidden: !!next.hidden
      };
      remember(base);
      setSpot(next.hidden ? {
        ...base,
        hidden: true
      } : base);
    };
    const watch = () => {
      const el = ref.current,
        placed = placedRef.current;
      if (!el || !placed) return;
      if (placed.fromHidden) {
        decide();
        return;
      }
      const base = {
        side: placed.side,
        lift: placed.lift,
        ...(placed.slot ? {
          slot: true,
          top: placed.top,
          left: placed.left
        } : {})
      };
      const covered = quickAnywhereFloatHits(el, base, knownRef.current) > 0;
      setSpot(prev => !!prev.hidden === covered && prev.side === base.side && prev.lift === base.lift && prev.top === base.top && prev.left === base.left ? prev : covered ? {
        ...base,
        hidden: true
      } : base);
    };
    decide();
    const t1 = setTimeout(decide, 300),
      t2 = setTimeout(decide, 1200),
      iv = setInterval(watch, 800);
    let rt = null;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(decide, 250);
    };
    if (typeof window !== 'undefined') window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(rt);
      clearInterval(iv);
      if (typeof window !== 'undefined') window.removeEventListener('resize', onResize);
    };
  }, [screen]);
  return React.createElement("button", _extends({
    ref: ref,
    type: "button",
    "data-quick-anywhere-spot": spot.hidden ? 'hidden' : spot.slot ? 'slot' : `${spot.side}-${spot.lift}`
  }, rest, {
    style: {
      ...(style || {}),
      ...quickAnywhereFloatStyle(spot)
    }
  }), children);
};
const mhErrorPartName = componentStack => {
  try {
    const lines = String(componentStack || '').split('\n').map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      const name = line.replace(/^(at|in)\s+/, '').split(/[\s@(]/)[0];
      if (/^[A-Z][A-Za-z0-9_$]*$/.test(name)) return name.slice(0, 40);
    }
  } catch (e) {}
  return '';
};
const mhErrorTimeText = at => {
  try {
    const d = new Date(at),
      p = n => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  } catch (e) {
    return '';
  }
};
class MhErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      error: null,
      screen: props.screen,
      at: 0,
      part: ''
    };
  }
  static getDerivedStateFromError(error) {
    return {
      error: error || new Error('unknown'),
      at: Date.now()
    };
  }
  static getDerivedStateFromProps(props, state) {
    if (props.screen !== state.screen) return {
      screen: props.screen,
      error: null,
      part: ''
    };
    return null;
  }
  componentDidCatch(error, info) {
    try {
      const part = mhErrorPartName(info && info.componentStack);
      if (part) this.setState({
        part
      });
    } catch (e) {}
    try {
      const stack = info && info.componentStack ? info.componentStack.split('\n').filter(Boolean).slice(0, 3).join(' ') : '';
      window.__mhErr && window.__mhErr('[screen-error] ' + (this.props.screen || 'root') + ': ' + (error && error.message) + ' ' + stack);
      if (typeof MH_SCREEN_TRAIL !== 'undefined') MH_SCREEN_TRAIL.push('err', (this.props.screen || 'root') + ':' + String(error && error.message || '').slice(0, 60));
    } catch (e) {}
  }
  render() {
    if (!this.state.error) return this.props.children;
    const detail = String(this.state.error && (this.state.error.stack || this.state.error.message) || this.state.error);
    const message = String(this.state.error && this.state.error.message || this.state.error || '').replace(/\s+/g, ' ').trim().slice(0, 80) || '(文面なし)';
    const where = [this.props.screen || 'root', this.state.part].filter(Boolean).join(' / ');
    const when = mhErrorTimeText(this.state.at || Date.now());
    const recover = () => {
      this.setState({
        error: null,
        part: ''
      });
      try {
        this.props.onRecover && this.props.onRecover();
      } catch (e) {}
    };
    const reload = () => {
      try {
        window.location.reload();
      } catch (e) {}
    };
    return React.createElement("main", {
      "data-screen-error": true,
      className: "h-full w-full bg-slate-950 text-white flex flex-col items-center justify-center gap-4 p-6 text-center",
      style: {
        minHeight: 'var(--mh-vh)',
        boxSizing: 'border-box'
      }
    }, React.createElement("div", {
      style: {
        fontSize: '40px',
        lineHeight: 1
      }
    }, "⚠️"), React.createElement("h2", {
      className: "text-lg font-black"
    }, "画面の表示でエラーが起きました"), React.createElement("div", {
      "data-screen-error-summary": true,
      className: "w-full text-left rounded-xl border border-amber-300/40 bg-slate-900 px-3 py-2 text-[12px] leading-snug",
      style: {
        maxWidth: '22rem',
        boxSizing: 'border-box',
        wordBreak: 'break-all'
      }
    }, React.createElement("div", null, React.createElement("span", {
      className: "font-black text-amber-200"
    }, "エラー"), " ", React.createElement("span", {
      "data-screen-error-message": true,
      className: "text-white"
    }, message)), React.createElement("div", {
      className: "mt-1"
    }, React.createElement("span", {
      className: "font-black text-amber-200"
    }, "場所"), " ", React.createElement("span", {
      "data-screen-error-where": true,
      className: "text-slate-100"
    }, where)), React.createElement("div", {
      className: "mt-1"
    }, React.createElement("span", {
      className: "font-black text-amber-200"
    }, "時刻"), " ", React.createElement("span", {
      "data-screen-error-time": true,
      className: "text-slate-100 tabular-nums"
    }, when)), React.createElement("div", {
      className: "mt-2 text-[11px] font-black text-amber-100"
    }, "この画面を撮って送ってください")), React.createElement("p", {
      className: "text-sm text-slate-300",
      style: {
        maxWidth: '22rem'
      }
    }, "進行データは操作のたびに保存されているので、失われていません。ホームへ戻るか、ゲームを読み込み直してください。"), this.props.onRecover && React.createElement("button", {
      onClick: recover,
      className: "w-full bg-emerald-600 text-white py-3 rounded-2xl font-black shadow-lg active:scale-95",
      style: {
        maxWidth: '20rem'
      }
    }, "ホームへ戻る"), React.createElement("button", {
      onClick: reload,
      className: "w-full bg-slate-700 text-white py-3 rounded-2xl font-black shadow-lg active:scale-95",
      style: {
        maxWidth: '20rem'
      }
    }, "ゲームを読み込み直す"), React.createElement("details", {
      className: "text-left text-xs text-slate-500",
      style: {
        maxWidth: '22rem',
        width: '100%'
      }
    }, React.createElement("summary", null, "詳しい内容(不具合報告に添えてください)"), React.createElement("pre", {
      style: {
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
        marginTop: '8px'
      }
    }, this.props.screen ? `画面: ${this.props.screen}\n` : '', detail)));
  }
}
const DebugThrowScreenError = () => {
  throw new Error('画面エラーの受け止めを試すために、わざと投げた例外');
};
const RELOAD_MARKER_KEY = 'mhdev_session_marker_v1';
const RELOAD_LOG_KEY = 'mhdev_reload_log_v1';
const RELOAD_LOG_LIMIT = 12;
const RELOAD_BEAT_MS = 15000;
const RELOAD_STATES = ['running', 'hidden', 'closed'];
const reloadNum = (value, fallback = null) => Number.isFinite(Number(value)) && value !== null && value !== '' ? Number(value) : fallback;
const normalizeSessionMarker = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const startedAt = reloadNum(value.startedAt),
    lastBeat = reloadNum(value.lastBeat);
  if (startedAt === null || lastBeat === null || startedAt <= 0 || lastBeat < startedAt) return null;
  return {
    id: typeof value.id === 'string' ? value.id.slice(0, 40) : '',
    startedAt,
    lastBeat,
    state: RELOAD_STATES.includes(value.state) ? value.state : 'running',
    screen: typeof value.screen === 'string' ? value.screen.slice(0, 40) : '',
    audioBuffers: reloadNum(value.audioBuffers),
    heapMB: reloadNum(value.heapMB),
    audioMB: reloadNum(value.audioMB),
    decodedMB: reloadNum(value.decodedMB),
    decodeCount: reloadNum(value.decodeCount),
    nav: typeof value.nav === 'string' ? value.nav.slice(0, 20) : ''
  };
};
const normalizeReloadLog = value => (Array.isArray(value) ? value : []).map(entry => {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
  const at = reloadNum(entry.at);
  if (at === null || at <= 0) return null;
  return {
    at,
    kind: entry.kind === 'background' ? 'background' : 'foreground',
    minutes: reloadNum(entry.minutes, 0),
    gapMinutes: reloadNum(entry.gapMinutes, 0),
    screen: typeof entry.screen === 'string' ? entry.screen.slice(0, 40) : '',
    audioBuffers: reloadNum(entry.audioBuffers),
    heapMB: reloadNum(entry.heapMB),
    audioMB: reloadNum(entry.audioMB),
    decodedMB: reloadNum(entry.decodedMB),
    decodeCount: reloadNum(entry.decodeCount),
    nav: typeof entry.nav === 'string' ? entry.nav.slice(0, 20) : ''
  };
}).filter(Boolean).slice(0, RELOAD_LOG_LIMIT);
const buildReloadLogEntry = (previous, now, nav = '') => {
  const prev = normalizeSessionMarker(previous);
  if (!prev || prev.state === 'closed') return null;
  const at = reloadNum(now, Date.now());
  return {
    at,
    kind: prev.state === 'hidden' ? 'background' : 'foreground',
    minutes: Math.max(0, Math.round((prev.lastBeat - prev.startedAt) / 60000)),
    gapMinutes: Math.max(0, Math.round((at - prev.lastBeat) / 60000)),
    screen: prev.screen,
    audioBuffers: prev.audioBuffers,
    heapMB: prev.heapMB,
    audioMB: prev.audioMB,
    decodedMB: prev.decodedMB,
    decodeCount: prev.decodeCount,
    nav: String(nav || '').slice(0, 20)
  };
};
const pushReloadLog = (log, entry) => normalizeReloadLog(entry ? [entry, ...normalizeReloadLog(log)] : log);
const reloadReadJson = key => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};
const reloadWriteJson = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
};
const describeReloadLogEntry = entry => {
  const when = new Date(entry.at).toLocaleString('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  const head = entry.kind === 'background' ? '裏に回ったあと読み込み直された' : '遊んでいる最中に読み込み直された';
  const parts = [`${entry.minutes}分遊んだあと`, entry.screen ? `画面 ${entry.screen}` : '', Number.isFinite(entry.audioBuffers) ? `音のデータ ${entry.audioBuffers}本${Number.isFinite(entry.audioMB) ? `(${entry.audioMB}MB)` : ''}` : '', Number.isFinite(entry.decodedMB) ? `音を解いた合計 ${entry.decodedMB}MB・${Number.isFinite(entry.decodeCount) ? entry.decodeCount : '?'}回` : '', Number.isFinite(entry.heapMB) ? `メモリ ${entry.heapMB}MB` : ''].filter(Boolean);
  return `${when} 起動 — ${head}(${parts.join('・')})`;
};
function ReloadLogPanel() {
  const [log] = React.useState(() => normalizeReloadLog(reloadReadJson(RELOAD_LOG_KEY)));
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    const text = JSON.stringify({
      log,
      marker: reloadReadJson(RELOAD_MARKER_KEY),
      ua: typeof navigator !== 'undefined' && navigator.userAgent || '',
      build: typeof BUILD_DATE !== 'undefined' ? BUILD_DATE : ''
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      setCopied(false);
    }
  };
  return React.createElement("div", {
    "data-reload-log": true,
    className: "mt-2 rounded-xl border border-white/10 bg-black/30 p-2.5 text-left"
  }, React.createElement("div", {
    className: "text-[12px] font-black text-slate-200"
  }, "前回までの読み込み直し"), log.length === 0 ? React.createElement("div", {
    className: "mt-1 text-[11px] font-bold text-slate-400"
  }, "途中で読み込み直された記録は、ありません。") : React.createElement("ul", {
    className: "mt-1 space-y-1"
  }, log.map((entry, i) => React.createElement("li", {
    key: i,
    "data-reload-log-row": true,
    className: "text-[11px] font-bold leading-snug text-slate-300"
  }, describeReloadLogEntry(entry)))), React.createElement("div", {
    className: "mt-1 text-[10px] font-bold leading-snug text-slate-500"
  }, "この端末の中だけに残します(新しい記録が12件を超えると古いものから消えます)。"), log.length > 0 && React.createElement("button", {
    type: "button",
    "data-reload-log-copy": true,
    onClick: copy,
    className: "mh-button mh-button-secondary mt-1.5 min-h-[40px] w-full rounded-xl border border-white/15 bg-slate-800 px-2 text-[11px] font-black text-slate-200 active:scale-95"
  }, copied ? 'コピーしました' : '記録をコピー'));
}
function SettingsMenuLink({
  icon,
  label,
  desc,
  onClick,
  disabled = false,
  accent = 'text-white',
  ...rest
}) {
  return React.createElement("button", _extends({
    type: "button",
    onClick: onClick,
    disabled: disabled
  }, rest, {
    className: "mh-button mh-button-secondary w-full min-h-[64px] flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-left active:scale-[.98] disabled:opacity-40"
  }), React.createElement("span", {
    "aria-hidden": "true",
    "data-icon": icon,
    className: "mh-emoji-icon w-8 shrink-0 text-center text-[22px] leading-none"
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: `block text-[14px] font-black leading-tight ${accent}`
  }, label), React.createElement("span", {
    className: "mt-0.5 block text-[10px] font-bold leading-snug text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(desc))), React.createElement(ChevronRight, {
    size: 18,
    className: "shrink-0 opacity-60"
  }));
}
function SettingsChoice({
  title,
  desc = null,
  items,
  value,
  onChange,
  children = null,
  ...rest
}) {
  const list = Array.isArray(items) ? items : [];
  const picked = list.find(o => o.id === value);
  return React.createElement("div", rest, React.createElement("b", {
    className: "block text-[13px] font-black text-slate-200"
  }, title), desc && React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, desc), children, React.createElement(SegSwitch, {
    items: list.map(o => ({
      id: o.id,
      label: o.label,
      attrs: o.attrs
    })),
    value: value,
    onChange: onChange,
    style: {
      display: 'flex',
      width: '100%',
      marginTop: 8
    }
  }), React.createElement("p", {
    "data-settings-choice-note": true,
    className: "mt-1 h-4 truncate text-[11px] font-bold leading-4 text-slate-300"
  }, picked ? picked.note : ''));
}
function SettingsLamp({
  label,
  desc = null,
  on,
  onChange,
  lampAttrs = {},
  disabled = false,
  ...rest
}) {
  return React.createElement("div", rest, React.createElement(LampToggle, _extends({}, lampAttrs, {
    on: !!on,
    onChange: onChange,
    label: label,
    disabled: disabled,
    style: {
      width: '100%'
    }
  })), desc && React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, desc));
}
function AssetDownloadPage({
  onBack
}) {
  const asset = useAssetCacheState();
  const {
    packs,
    usage
  } = asset.status;
  const job = asset.job;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-asset-download-page": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ダウンロード",
    accent: "text-emerald-200",
    onBack: onBack,
    backLabel: "設定へ戻る"
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3 pb-20`
  }, React.createElement("p", {
    className: "px-1 text-[11px] font-bold leading-relaxed text-slate-300"
  }, "曲や画像を前もってこの端末に入れておくと、初めて開く画面や曲がすぐ始まります。アップデートで変わったものだけを入れ直し、古いものは自動で消えます。"), asset.supported && !asset.enabled && React.createElement("div", {
    "data-asset-disabled": true,
    className: "rounded-xl border border-cyan-400/40 bg-cyan-950/30 px-3 py-2 text-[11px] font-bold leading-relaxed text-cyan-100"
  }, React.createElement("p", null, "いまはダウンロードを使わない設定になっています。"), React.createElement("button", {
    type: "button",
    "data-asset-enable": true,
    onClick: () => asset.setEnabled(true),
    className: "mt-2 w-full min-h-[48px] rounded-xl border border-emerald-400/60 bg-emerald-700 px-2 text-[12px] font-black text-white active:scale-95"
  }, "ダウンロードを使う")), !asset.supported && React.createElement("p", {
    "data-asset-unsupported": true,
    className: "rounded-xl border border-amber-400/40 bg-amber-950/30 px-3 py-2 text-[11px] font-bold leading-relaxed text-amber-100"
  }, "この端末・ブラウザでは前もって入れておくことができません。ふだんどおり、開いたときに読み込みます。"), assetPacksShown().map(pack => {
    const st = packs[pack.id] || {
      count: 0,
      bytes: 0,
      haveCount: 0,
      haveBytes: 0
    };
    const complete = st.count > 0 && st.haveCount >= st.count;
    const running = job && job.packId === pack.id;
    const pct = running ? job.bytesTotal > 0 ? Math.floor(job.bytesDone / job.bytesTotal * 100) : 100 : st.bytes > 0 ? Math.floor(st.haveBytes / st.bytes * 100) : 0;
    return React.createElement("section", {
      key: pack.id,
      "data-asset-pack": pack.id,
      className: `${SCREEN_PANEL_CLASS} w-full text-left`
    }, React.createElement("div", {
      className: "flex items-center gap-3"
    }, React.createElement("span", {
      "aria-hidden": "true",
      "data-icon": pack.icon,
      className: "mh-emoji-icon w-8 shrink-0 text-center text-[22px] leading-none"
    }), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block text-[14px] font-black leading-tight text-slate-100"
    }, pack.label, React.createElement("small", {
      className: "ml-2 text-[11px] font-bold text-slate-400"
    }, "約", formatAssetMB(st.bytes))), React.createElement("span", {
      className: "mt-0.5 block text-[10px] font-bold leading-snug text-slate-400"
    }, helpWrap(pack.desc)))), React.createElement("div", {
      className: "mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800",
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": pct
    }, React.createElement("div", {
      className: `h-full rounded-full ${complete && !running ? 'bg-emerald-400' : 'bg-cyan-400'}`,
      style: {
        width: `${pct}%`
      }
    })), React.createElement("p", {
      "data-asset-pack-progress": true,
      className: "mt-1 text-[10px] font-bold text-slate-300"
    }, running ? `ダウンロード中 ${pct}%(${formatAssetMB(job.bytesDone)} / ${formatAssetMB(job.bytesTotal)})` : complete ? 'この端末に入っています' : st.haveCount > 0 ? `一部が入っています(${formatAssetMB(st.haveBytes)} / ${formatAssetMB(st.bytes)})` : 'まだ入っていません'), running && job.error === 'quota' && React.createElement("p", {
      className: "mt-1 text-[10px] font-bold text-amber-200"
    }, "端末の空きが足りないため止まりました。"), React.createElement("div", {
      className: "mt-2 grid grid-cols-2 gap-2"
    }, running ? React.createElement("button", {
      type: "button",
      "data-asset-cancel": true,
      onClick: () => asset.cancel(),
      className: "min-h-[48px] rounded-xl border border-white/20 bg-slate-950 px-2 text-[12px] font-black text-slate-200 active:scale-95"
    }, "取り消す") : React.createElement("button", {
      type: "button",
      "data-asset-download": pack.id,
      disabled: !asset.supported || !asset.enabled || !!job || complete,
      onClick: () => asset.download(pack.id),
      className: "min-h-[48px] rounded-xl border border-emerald-400/60 bg-emerald-700 px-2 text-[12px] font-black text-white active:scale-95 disabled:opacity-40"
    }, complete ? '入っています' : st.haveCount > 0 ? '残りを入れる' : 'ダウンロード'), React.createElement("button", {
      type: "button",
      "data-asset-remove": pack.id,
      disabled: !asset.supported || st.haveCount === 0,
      onClick: () => {
        if (window.confirm(`${pack.label}をこの端末から消しますか？(セーブデータは消えません)`)) asset.remove(pack.id);
      },
      className: "min-h-[48px] rounded-xl border border-red-500/40 bg-red-950/50 px-2 text-[12px] font-black text-red-200 active:scale-95 disabled:opacity-40"
    }, "端末から消す")));
  }), React.createElement(SettingsLamp, {
    "data-asset-auto": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left`,
    label: "自動ダウンロード",
    desc: jaWrap('よく使う画像と、選んだ曲・遊んだ曲を、すきまの時間に少しずつ入れます。演奏中は止まり、モバイル回線では控えめです。'),
    on: asset.auto === true,
    onChange: on => asset.setAuto(on),
    lampAttrs: {
      'data-asset-auto-lamp': asset.auto === true ? 'on' : 'off'
    }
  }), React.createElement("p", {
    "data-asset-usage": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left text-[10px] font-bold leading-relaxed text-slate-400`
  }, Number.isFinite(usage) ? `このゲームがこの端末で使っている容量: 約${formatAssetMB(usage)}。` : '', "しばらく遊ばないと、端末が空きを作るために消すことがあります。消えても、開いたときにネットから読み込むので遊べます。セーブデータはここでは消えません。")));
}
function SettingsScreen({
  onBack,
  onOpenAudioSettings,
  onOpenBgmArrangement,
  onOpenTitleArt,
  onOpenHomeArt,
  onOpenScreenTheme,
  onOpenBackup,
  onOpenHelp,
  onOpenDebug = null,
  onOpenGameUpdate,
  gameUpdateDisabled,
  onReturnToTitle,
  updateNoticeStyle,
  onChangeUpdateNoticeStyle,
  battleScreenStyle,
  onChangeBattleScreenStyle,
  battleFxSettings,
  onChangeBattleFxSetting,
  battleFxAutoLoad
}) {
  const [battleSettingsOpen, setBattleSettingsOpen] = useState(false);
  const [assetDownloadOpen, setAssetDownloadOpen] = useState(false);
  const [homeScreenGuideOpen, setHomeScreenGuideOpen] = useState(false);
  const assistantBubble = useAssistantBubbleState();
  const peerAuto = typeof useAssistantPeerAuto === 'function' ? useAssistantPeerAuto() : null;
  const homeComment0 = useHomeAssistantComment();
  const homeComment = homeComment0.explicit || homeV2At() ? homeComment0 : {
    ...homeComment0,
    on: true
  };
  const [battleCardLook, setBattleCardLook] = useState(() => BATTLE_CARD_LOOK.value);
  if (assetDownloadOpen) return React.createElement(AssetDownloadPage, {
    onBack: () => setAssetDownloadOpen(false)
  });
  if (battleSettingsOpen) {
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-battle-settings-page": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "バトル設定",
      accent: "text-cyan-200",
      onBack: () => setBattleSettingsOpen(false),
      backLabel: "設定へ戻る"
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3 pb-4`
    }, React.createElement("section", {
      "data-battle-settings": true,
      className: `${SCREEN_PANEL_CLASS} w-full text-left space-y-3`
    }, React.createElement(SettingsChoice, {
      "data-battle-screen-setting": true,
      title: "タクティクスバトル画面",
      desc: jaWrap('タクティクスバトルの表示を選びます。通常のクラシックバトルには影響しません。戦闘ルールは旧／新で共通です。'),
      items: BATTLE_SCREEN_STYLE_LABELS.map(o => ({
        ...o,
        attrs: {
          'data-battle-screen-style': o.id
        }
      })),
      value: battleScreenStyle,
      onChange: onChangeBattleScreenStyle
    }), React.createElement(SettingsChoice, {
      "data-battle-card-look-setting": true,
      className: "border-t border-white/10 pt-3",
      title: "行動カードの見た目",
      desc: jaWrap('タクティクスバトル(新)の手札のカードの見た目を選びます。カードの効果や大きさ・操作は同じです。'),
      items: BATTLE_CARD_LOOKS.map(o => ({
        ...o,
        attrs: {
          'data-battle-card-look': o.id
        }
      })),
      value: battleCardLook,
      onChange: id => setBattleCardLook(BATTLE_CARD_LOOK.set(id))
    }), BATTLE_FX_SETTING_ITEMS.map(item => {
      const current = normalizeBattleFxSettings(battleFxSettings)[item.key];
      const isLamp = item.options.length === 2 && item.options.every(o => o.id === 'ON' || o.id === 'OFF');
      if (isLamp) {
        return React.createElement(SettingsLamp, {
          key: item.key,
          "data-battle-fx-setting": item.key,
          className: "border-t border-white/10 pt-3",
          label: item.title,
          desc: helpWrap(item.desc),
          on: current === 'ON',
          onChange: on => onChangeBattleFxSetting(item.key, on ? 'ON' : 'OFF'),
          lampAttrs: {
            'data-battle-fx-lamp': item.key
          }
        });
      }
      return React.createElement(SettingsChoice, {
        key: item.key,
        "data-battle-fx-setting": item.key,
        className: "border-t border-white/10 pt-3",
        title: item.title,
        desc: helpWrap(item.desc),
        items: item.options.map(o => ({
          ...o,
          attrs: {
            'data-battle-fx-option': o.id
          }
        })),
        value: current,
        onChange: id => onChangeBattleFxSetting(item.key, id)
      }, item.key === 'load' && battleFxAutoLoad && battleFxAutoLoad !== current && React.createElement("p", {
        "data-battle-fx-auto-note": true,
        className: "mt-1 rounded-lg border border-amber-400/40 bg-amber-950/30 px-2 py-1 text-[10px] font-bold leading-relaxed text-amber-100"
      }, "かくつきが続いたので、いまは「", (item.options.find(o => o.id === battleFxAutoLoad) || {}).label, "」で表示しています。アプリを開き直すか、ここで選び直すと元に戻ります。"));
    }))));
  }
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "設定",
    accent: "text-slate-200",
    onBack: onBack,
    backLabel: "HOMEへ戻る"
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-3"
  }, React.createElement(AssistantBubble, {
    scene: "settings",
    compact: true
  })), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3 pb-4`
  }, onOpenDebug && React.createElement(SettingsMenuLink, {
    icon: "🧪",
    label: "デバッグ設定",
    desc: "確認待ちの試作・検証用(この端末だけ)",
    onClick: onOpenDebug
  }), React.createElement(SettingsMenuLink, {
    icon: "⚔️",
    label: "バトル設定",
    desc: "タクティクスの画面・画面の軽さ・待機中の動き",
    onClick: () => setBattleSettingsOpen(true),
    "data-open-battle-settings": true
  }), React.createElement(SettingsMenuLink, {
    icon: "🎚️",
    label: "音量設定",
    desc: "効果音とBGMの大きさ・音が出ないとき",
    onClick: onOpenAudioSettings
  }), React.createElement(SettingsMenuLink, {
    icon: "🎵",
    label: "BGMアレンジ",
    desc: "場面に合わせて流す曲を選ぶ",
    onClick: onOpenBgmArrangement
  }), React.createElement(SettingsMenuLink, {
    icon: "🖼️",
    label: "タイトル画像アレンジ",
    desc: "タイトル画面の絵を選ぶ",
    onClick: onOpenTitleArt,
    "data-open-title-art": true
  }), React.createElement(SettingsMenuLink, {
    icon: "🏡",
    label: "ホーム画面アレンジ",
    desc: "ホーム画面の背景を選ぶ",
    onClick: onOpenHomeArt,
    "data-open-home-art": true
  }), React.createElement(SettingsMenuLink, {
    icon: "🎨",
    label: "画面テーマ",
    desc: "画面の見た目(季節の飾り／クラシック)を選ぶ",
    onClick: onOpenScreenTheme,
    "data-open-screen-theme": true
  }), typeof TimeOfDaySettingsPanel === 'function' && React.createElement(TimeOfDaySettingsPanel, null), React.createElement(SettingsMenuLink, {
    icon: "📥",
    label: "ダウンロード",
    desc: "曲や画像を前もって端末に入れておく",
    onClick: () => setAssetDownloadOpen(true),
    "data-open-asset-download": true
  }), React.createElement(SettingsMenuLink, {
    icon: "💾",
    label: "データ引き継ぎ",
    desc: "バックアップの保存と、別の端末での復元",
    onClick: onOpenBackup
  }), typeof mhHomeScreenGuideMode === 'function' && !!mhHomeScreenGuideMode() && React.createElement(SettingsMenuLink, {
    icon: "📲",
    label: "ホーム画面に追加",
    desc: "アプリのように遊ぶ方法(データの引き継ぎつき)",
    onClick: () => setHomeScreenGuideOpen(true),
    "data-open-home-screen-guide": true
  }), homeScreenGuideOpen && React.createElement(HomeScreenGuideSheet, {
    onClose: () => setHomeScreenGuideOpen(false),
    onOpenBackup: onOpenBackup
  }), React.createElement(SettingsMenuLink, {
    icon: "📚",
    label: "ヘルプ",
    desc: "遊び方・育て方・画面の説明",
    onClick: onOpenHelp
  }), React.createElement(SettingsMenuLink, {
    icon: "🔄",
    label: "ゲームを更新",
    desc: "最新のゲームデータを読み込みます",
    onClick: onOpenGameUpdate,
    disabled: gameUpdateDisabled,
    accent: "text-cyan-200"
  }), React.createElement("div", {
    "data-update-notice-setting": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left`
  }, React.createElement(SettingsChoice, {
    title: "新しいバージョンのお知らせ",
    desc: jaWrap('新しいバージョンが出たときに画面へ出るお知らせです。「出さない」を選んでも、上の「ゲームを更新」からいつでも更新できます。'),
    items: UPDATE_NOTICE_STYLE_LABELS.map(o => ({
      ...o,
      attrs: {
        'data-update-notice-style': o.id
      }
    })),
    value: updateNoticeStyle,
    onChange: onChangeUpdateNoticeStyle
  }), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('モンヒロビートの演奏中は、どの設定でも出ません（レーンの上に重なってしまうため）。曲が終わってから出ます。'))), React.createElement(SettingsChoice, {
    "data-assistant-bubble-setting": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left`,
    title: "助手のひとこと",
    desc: jaWrap('画面の上に出る助手の吹き出しです。「1日1回」にすると、同じ画面のひとことは1日1回だけ出ます(朝4:00で戻ります)。「出さない」にしても、初めての案内やHOMEの助手、新しい機能のお知らせは出ます。'),
    items: ASSISTANT_BUBBLE_MODE_LABELS.map(o => ({
      ...o,
      attrs: {
        'data-assistant-bubble-mode': o.id
      }
    })),
    value: assistantBubble.mode,
    onChange: id => ASSISTANT_BUBBLE_STORE.setMode(id)
  }), React.createElement(SettingsLamp, {
    "data-home-assistant-comment-setting": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left`,
    label: "ホームの助手コメント",
    desc: jaWrap('ホーム画面の上に出る助手の吹き出しです。はじめは消えていて、助手の顔だけが出ます(顔を押すと吹き出しが開きます)。灯すと、いつも吹き出しが出ます。新しい機能のお知らせは、これまでどおり出ます。'),
    on: homeComment.on,
    onChange: on => HOME_ASSISTANT_COMMENT_STORE.setOn(on),
    lampAttrs: {
      'data-home-assistant-comment': homeComment.on ? 'on' : 'off'
    }
  }), peerAuto && typeof assistantPeerEnabled === 'function' && assistantPeerEnabled() && React.createElement(SettingsLamp, {
    "data-assistant-peer-auto-setting": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left`,
    label: "助手どうしの会話を自動で進める",
    desc: jaWrap('助手たちの掛け合いや特別なお話、助手ライフの場面の言葉の進め方です。消えているときは、タップするまで次へ進みません。'),
    on: peerAuto.on,
    onChange: on => ASSISTANT_PEER_AUTO_STORE.setOn(on),
    lampAttrs: {
      'data-assistant-peer-auto': peerAuto.on ? 'on' : 'off'
    }
  }), typeof AssistantLifeUiSettingRow === 'function' && React.createElement(AssistantLifeUiSettingRow, null), React.createElement("div", {
    className: "border-t border-white/10 pt-6 space-y-3"
  }, React.createElement("div", {
    className: "text-center text-[10px] font-mono text-slate-400"
  }, "BUILD ", BUILD_DATE), React.createElement("button", {
    type: "button",
    onClick: onReturnToTitle,
    className: "mh-button mh-button-danger w-full min-h-[64px] flex items-center justify-center rounded-2xl border border-red-500/40 bg-red-950/50 px-4 py-3 font-black text-red-200 active:scale-[.98]"
  }, "タイトルへ戻る"))));
}
const settingsBackdropProps = onClose => ({
  onPointerDown: e => {
    e.stopPropagation();
    e.currentTarget.dataset.downOnBackdrop = e.target === e.currentTarget ? '1' : '';
  },
  onClick: e => {
    const ok = e.target === e.currentTarget && e.currentTarget.dataset.downOnBackdrop === '1';
    e.currentTarget.dataset.downOnBackdrop = '';
    if (ok) onClose();
  }
});
function ArtPickerModal({
  pickerId,
  heading,
  note,
  options,
  value,
  resolved,
  onChange,
  onClose
}) {
  ensureArtPickerCss();
  const auto = value === 'auto';
  const [initial] = React.useState(value);
  const cancel = () => {
    if (value !== initial) onChange(initial);
    onClose();
  };
  return React.createElement(ModalSheet, {
    title: heading,
    onClose: cancel,
    size: "wide",
    dataProps: {
      'data-art-picker': pickerId,
      onPointerDown: e => e.stopPropagation()
    },
    footer: React.createElement(React.Fragment, null, React.createElement(ModalSheetButton, {
      back: true,
      onClick: cancel
    }, "やめる"), React.createElement(ModalSheetButton, {
      kind: "go",
      onClick: onClose,
      "data-art-picker-ok": true
    }, "決定"))
  }, React.createElement("div", {
    className: "mh-art-picker"
  }, React.createElement("div", {
    className: "mh-art-picker-side"
  }, React.createElement("p", {
    className: "text-[12px] font-bold leading-relaxed text-slate-300",
    style: JA_LABEL_STYLE
  }, jaWrap(note)), React.createElement("button", {
    type: "button",
    "aria-pressed": auto,
    onClick: () => onChange('auto'),
    className: `w-full min-h-[44px] rounded-xl border-2 px-3 py-2 text-left text-[12px] font-black ${auto ? 'border-amber-300 bg-amber-500/15 text-amber-100' : 'border-white/15 bg-white/5 text-slate-200'}`
  }, "おまかせ(季節に合わせて切り替え)", auto && React.createElement("small", {
    className: "block text-[10px] font-bold text-amber-200/80"
  }, "いまは「", (options.find(o => o.id === resolved) || options[0]).label, "」を出しています"))), React.createElement("div", {
    className: "mh-art-picker-grid"
  }, options.map(option => {
    const selected = value === option.id;
    return React.createElement("button", {
      key: option.id,
      type: "button",
      "aria-pressed": selected,
      onClick: () => onChange(option.id),
      className: `relative flex flex-col overflow-hidden rounded-2xl border-2 text-left ${selected ? 'border-amber-300 bg-amber-500/15 shadow-[0_0_16px_rgba(252,211,77,.45)]' : 'border-white/15 bg-white/5'}`
    }, React.createElement("img", {
      src: option.src,
      alt: option.label,
      loading: "lazy",
      className: "block w-full aspect-[9/16] object-cover"
    }), selected && React.createElement("span", {
      className: "absolute right-1.5 top-1.5 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-900"
    }, "選択中"), auto && resolved === option.id && React.createElement("span", {
      className: "absolute right-1.5 top-1.5 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-black text-slate-900"
    }, "おまかせ中"), React.createElement("span", {
      className: "block px-2 pt-1.5 text-[13px] font-black text-white"
    }, option.label), React.createElement("small", {
      className: "mh-art-desc block px-2 pb-2 text-[10px] font-bold leading-snug text-slate-400",
      style: JA_LABEL_STYLE
    }, jaWrap(option.desc)));
  }))));
}
const ART_PICKER_CSS = `
.mh-art-picker{display:flex;flex-direction:column;gap:12px}
.mh-art-picker-side{display:flex;flex-direction:column;gap:10px}
/* 画面テーマの選択肢(AT-2611E-112・160): 行ごとに3択と4択が混ざっても列がそろうよう4列の格子に置く。名前は言葉の途中で折らない。
   幅360未満は2列×2段に、横の低い画面(2列に並ぶ)は4列のまま字を小さくする */
.mh-theme-chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.mh-theme-chips>button{white-space:nowrap;font-size:clamp(10px,3vw,11px)}
@media (max-width:359px){.mh-theme-chips{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (orientation:landscape) and (max-height:520px){.mh-theme-chips{gap:4px}.mh-theme-chips>button{font-size:10px;padding-left:2px;padding-right:2px}}
.mh-art-picker-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
/* 2026-12-09 r1209-007(点検): 幅320 では札の説明の列が6字ぶんほどしかなく、言葉のかたまりが入りきらずに「。」だけが次の行の頭へ落ちていた(「雪の夜の広場／。」)。
   狭い幅だけ、言葉の切れ目(文節)で折り、句読点・小さい字を行の頭に置かない */
@media (max-width:359px){.mh-art-picker-grid .mh-art-desc{word-break:auto-phrase!important;line-break:strict;text-wrap:wrap!important;padding-left:4px;padding-right:4px;letter-spacing:-.04em}}
/* 絵の名前は1行に(320幅で「クリスマ/ス」と折れていた)。狭い画面だけ字を少し小さくする */
.mh-art-picker-grid button>span.block{white-space:nowrap;font-size:clamp(11px,3.4vw,13px)}
/* 背の低い縦の画面(320×568 など)は絵を 3:4 に短くする(タイトルの窓は説明が長く、3枚目の下が決定の段に隠れていた) */
@media (orientation:portrait) and (max-height:640px){.mh-art-picker-grid button img{aspect-ratio:3/4}}
@media (orientation:landscape) and (max-height:520px){.mh-art-picker{flex-direction:row;align-items:flex-start}.mh-art-picker-side{flex:1 1 0;min-width:0}.mh-art-picker-grid{flex:none;grid-template-columns:repeat(3,124px)}.mh-art-picker-grid button img{aspect-ratio:4/3}}
`;
const ensureArtPickerCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-art-picker-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-art-picker-css';
    el.textContent = ART_PICKER_CSS;
    document.head.appendChild(el);
  } catch (_) {}
};
function ScreenThemeModal({
  screenTheme,
  onChange,
  titleArt,
  onChangeTitleArt,
  homeArt,
  onChangeHomeArt,
  onClose
}) {
  const rows = [{
    id: 'title',
    label: 'タイトル画面',
    value: titleArt,
    set: onChangeTitleArt,
    choices: [...SCREEN_THEME_CHOICES, ...titleArtOptionsAt().filter(option => !SCREEN_THEME_CHOICES.some(choice => choice.id === option.id)).map(option => ({
      id: option.id,
      label: option.label
    }))]
  }, {
    id: 'home',
    label: 'ホーム画面',
    value: homeArt,
    set: onChangeHomeArt,
    choices: [...SCREEN_THEME_CHOICES, ...homeArtOptionsAt().filter(option => !SCREEN_THEME_CHOICES.some(choice => choice.id === option.id)).map(option => ({
      id: option.id,
      label: option.label
    }))]
  }, ...SCREEN_THEME_READY_CATEGORIES.map(category => ({
    ...category,
    value: screenTheme[category.id],
    set: choice => onChange(category.id, choice)
  }))];
  const setAll = choice => {
    onChangeTitleArt(choice);
    onChangeHomeArt(choice);
    onChange('*', choice);
  };
  const [initial] = React.useState(() => ({
    title: titleArt,
    home: homeArt,
    theme: {
      ...(screenTheme || {})
    }
  }));
  const cancel = () => {
    if (titleArt !== initial.title) onChangeTitleArt(initial.title);
    if (homeArt !== initial.home) onChangeHomeArt(initial.home);
    SCREEN_THEME_CATEGORIES.forEach(category => {
      if (screenTheme[category.id] !== initial.theme[category.id]) onChange(category.id, initial.theme[category.id]);
    });
    onClose();
  };
  const nowMs = Date.now();
  const xmasOpen = typeof titleArtXmasOpenAt === 'function' && titleArtXmasOpenAt(nowMs);
  const xmasEnd = (() => {
    try {
      const d = new Date(TITLE_ART_XMAS_UNTIL() - 60000 + 9 * 3600000);
      return `${d.getUTCMonth() + 1}/${d.getUTCDate()}\u00a0${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
    } catch (_) {
      return '';
    }
  })();
  const autoNote = xmasOpen ? `いまはクリスマスイベントの期間中${xmasEnd ? `(${xmasEnd}まで)` : ''}。タイトル画面とホーム画面はクリスマス、ほかの画面はクラシックです。期間が終わると、どれもクラシックに戻ります。` : 'いまは、どの画面もクラシックです。';
  ensureArtPickerCss();
  const chip = selected => `min-h-[44px] min-w-0 rounded-lg border px-1 text-[11px] font-black ${selected ? 'border-amber-300 bg-amber-500/25 text-amber-100' : 'border-white/15 bg-white/5 text-slate-300'}`;
  return React.createElement(ModalSheet, {
    title: "画面テーマ",
    onClose: cancel,
    size: "wide",
    dataProps: {
      'data-screen-theme-picker': '',
      onPointerDown: e => e.stopPropagation()
    },
    footer: React.createElement(React.Fragment, null, React.createElement(ModalSheetButton, {
      back: true,
      onClick: cancel
    }, "やめる"), React.createElement(ModalSheetButton, {
      kind: "go",
      onClick: onClose,
      "data-screen-theme-ok": true
    }, "決定"))
  }, React.createElement("p", {
    className: "text-[12px] font-bold leading-relaxed text-slate-300",
    style: JA_LABEL_STYLE
  }, jaWrap('画面の種類ごとに見た目を選べます。「おまかせ」は季節に合わせて切り替わります。')), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold leading-relaxed text-amber-100/90",
    style: JA_LABEL_STYLE,
    "data-screen-theme-auto-note": true
  }, jaWrap(autoNote)), React.createElement("div", {
    className: "mt-2 rounded-xl border border-amber-300/40 bg-amber-500/10 p-2"
  }, React.createElement("b", {
    className: "block text-[12px] font-black text-amber-100"
  }, "まとめて変える"), React.createElement("div", {
    className: "mt-1.5 mh-theme-chips"
  }, SCREEN_THEME_CHOICES.map(choice => React.createElement("button", {
    key: choice.id,
    type: "button",
    onClick: () => setAll(choice.id),
    className: chip(false)
  }, choice.label)))), React.createElement("div", {
    className: "mt-2 grid grid-cols-1 gap-2 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-2"
  }, rows.map(row => React.createElement("div", {
    key: row.id,
    "data-screen-theme-row": row.id,
    className: "rounded-xl border border-white/10 bg-white/5 p-2"
  }, React.createElement("b", {
    className: "block text-[12px] font-black text-white"
  }, row.label), row.desc && row.desc !== row.label && React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, row.desc), React.createElement("div", {
    className: "mt-1.5 mh-theme-chips",
    "data-screen-theme-chips": true
  }, (row.choices || SCREEN_THEME_CHOICES).map(choice => React.createElement("button", {
    key: choice.id,
    type: "button",
    "aria-pressed": row.value === choice.id,
    onClick: () => row.set(choice.id),
    className: chip(row.value === choice.id)
  }, choice.label)))))));
}
const MH_HOME_SCREEN_GUIDE_KEY = 'mh_home_screen_guide_v1';
const MH_HOME_SCREEN_GUIDE_GAP_MS = 14 * 24 * 60 * 60 * 1000;
const MH_HOME_SCREEN_GUIDE_MAX_AUTO = 3;
const MH_HOME_SCREEN_GUIDE_FIRST_WAIT_MS = 60 * 60 * 1000;
function mhIsIphoneSafariBrowser(ua) {
  try {
    if (typeof window === 'undefined' || !window.navigator) return false;
    if (typeof mhIsIosHomeScreenApp === 'function' && mhIsIosHomeScreenApp()) return false;
    const text = String(ua == null ? window.navigator.userAgent || '' : ua);
    if (!/iPhone|iPod/.test(text)) return false;
    if (!/Safari\//.test(text) || !/Version\//.test(text)) return false;
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|YJApp|DuckDuckGo|Line\/|FBAN|FBAV|Instagram|Twitter|MicroMessenger|KAKAOTALK/i.test(text)) return false;
    return true;
  } catch (_) {
    return false;
  }
}
function mhIsIphoneInAppBrowser(ua) {
  try {
    if (typeof window === 'undefined' || !window.navigator) return false;
    if (typeof mhIsIosHomeScreenApp === 'function' && mhIsIosHomeScreenApp()) return false;
    const text = String(ua == null ? window.navigator.userAgent || '' : ua);
    if (!/iPhone|iPod/.test(text)) return false;
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo/i.test(text)) return false;
    if (/Line\/|FBAN|FBAV|Instagram|Twitter|MicroMessenger|KAKAOTALK|GSA\/|YJApp/i.test(text)) return true;
    return !(/Safari\//.test(text) && /Version\//.test(text));
  } catch (_) {
    return false;
  }
}
function mhHomeScreenGuideMode(ua) {
  if (mhIsIphoneSafariBrowser(ua)) return 'safari';
  if (mhIsIphoneInAppBrowser(ua)) return 'inapp';
  return null;
}
const MH_HOME_SCREEN_HOWTO_STEPS_IMAGE = 'images/guide/home-screen-howto-steps.jpg';
const MH_HOME_SCREEN_HOWTO_ADD_IMAGE = 'images/guide/home-screen-howto-add.jpg';
const MH_HOME_SCREEN_RESTORE_TEXT = '遊び始める前に、タイトルの設定から戻します。ホーム画面のアイコンから開き、タイトル画面の「設定」→「データ引き継ぎ」→「復元」で、保存したファイル(またはコピーしたコード)を読み込みます。';
function normalizeHomeScreenGuideState(value) {
  const src = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const num = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0;
  return {
    firstSeenAt: num(src.firstSeenAt),
    lastShownAt: num(src.lastShownAt),
    autoCount: Math.min(99, Math.floor(num(src.autoCount))),
    never: src.never === true
  };
}
function readHomeScreenGuideState() {
  try {
    return normalizeHomeScreenGuideState(JSON.parse(window.localStorage.getItem(MH_HOME_SCREEN_GUIDE_KEY) || 'null'));
  } catch (_) {
    return normalizeHomeScreenGuideState(null);
  }
}
function writeHomeScreenGuideState(next) {
  try {
    window.localStorage.setItem(MH_HOME_SCREEN_GUIDE_KEY, JSON.stringify(normalizeHomeScreenGuideState(next)));
  } catch (_) {}
}
function homeScreenGuideAutoDue(state, now) {
  const s = normalizeHomeScreenGuideState(state);
  if (s.never || s.autoCount >= MH_HOME_SCREEN_GUIDE_MAX_AUTO) return false;
  if (!s.firstSeenAt || now - s.firstSeenAt < MH_HOME_SCREEN_GUIDE_FIRST_WAIT_MS) return false;
  if (s.lastShownAt && now - s.lastShownAt < MH_HOME_SCREEN_GUIDE_GAP_MS) return false;
  return true;
}
function HomeScreenGuideSheet({
  onClose,
  onNever = null,
  onOpenBackup,
  mode = null
}) {
  const kind = mode || mhHomeScreenGuideMode() || 'safari';
  const inApp = kind === 'inapp';
  const w = x => typeof x === 'string' && typeof jaWrap === 'function' ? React.createElement("span", {
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
  }, jaWrap(x)) : x;
  const step = (no, title, body) => React.createElement("li", {
    "data-home-screen-guide-step": no,
    className: "flex gap-2.5 rounded-2xl border border-white/10 bg-slate-950/70 p-3 text-left"
  }, React.createElement("span", {
    className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[12px] font-black text-slate-950"
  }, no), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("div", {
    className: "text-[12px] font-black leading-snug text-white"
  }, w(title)), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold leading-relaxed text-slate-300"
  }, w(body))));
  const backupText = inApp ? ['「データ引き継ぎ」の「バックアップコードを作成」→「コードをコピー」で控え、メモなどに貼って残します。', '(「バックアップファイルを保存(.mhsave)」でも作れます)'] : ['「データ引き継ぎ」の「バックアップファイルを保存(.mhsave)」を押し、「ファイルに保存」を選びます。', '(「バックアップコードを作成」→「コードをコピー」でも作れます)'];
  const backupBody = React.createElement(React.Fragment, null, w(backupText[0]), React.createElement("br", null), w(backupText[1]), React.createElement("button", {
    type: "button",
    "data-home-screen-guide-backup": true,
    onClick: onOpenBackup,
    className: "mt-2 block min-h-[44px] w-full rounded-xl bg-indigo-600 px-3 text-[12px] font-black text-white active:scale-95"
  }, "💾 データ引き継ぎを開く"));
  const addBody = 'Safari の下にある共有ボタン(四角から上向きの矢印)を押し、「ホーム画面に追加」→ 右上の「追加」。';
  return React.createElement("div", {
    "data-home-screen-guide": kind,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "ホーム画面に追加",
    className: "fixed inset-0 flex items-center justify-center p-4",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 85000,
      backgroundColor: 'rgba(0,0,0,0.82)'
    }
  }, React.createElement("div", {
    className: "w-full max-w-sm max-h-full overflow-y-auto mh-scroll rounded-3xl border border-amber-300/60 bg-slate-900 p-4 shadow-2xl"
  }, React.createElement("div", {
    className: "mh-dialog-head flex items-start justify-between gap-2"
  }, React.createElement("h3", {
    className: "text-[16px] font-black leading-snug text-white"
  }, w(inApp ? '📲 Safari で開いて、ホーム画面に追加しよう' : '📲 ホーム画面に追加して遊ぼう'))), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold leading-relaxed text-slate-300"
  }, w(inApp ? 'いまは X や LINE などのアプリの中で開いています。Safari で開いてホーム画面に追加すると、アプリのように画面が広くなり、ブラウザの操作が出なくなります。' : 'アプリのように画面が広くなり、ブラウザの操作(画面の左端をなぞると戻る、など)が出なくなります。')), React.createElement("div", {
    "data-home-screen-guide-warning": true,
    className: "mt-3 rounded-2xl border border-red-300/70 bg-red-950/60 p-3 text-left"
  }, React.createElement("div", {
    className: "text-[12px] font-black text-red-200"
  }, w(inApp ? '⚠ 開き直す前に、必ずバックアップを作ってください' : '⚠ 追加する前に、必ずバックアップを作ってください')), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold leading-relaxed text-red-100/90"
  }, w(inApp ? 'アプリの中の画面と、Safari・ホーム画面のアプリでは、保存データが別々です。そのまま開き直すと、初めからになります。' : 'iPhone では、ホーム画面のアプリと Safari で保存データが別々です。そのまま追加すると、アプリのほうは 初めからになります。'))), inApp && React.createElement("img", {
    "data-home-screen-guide-image": "steps",
    src: MH_HOME_SCREEN_HOWTO_STEPS_IMAGE,
    alt: "ホーム画面に追加する方法(リンクを押す → ブラウザで開く → ホーム画面に追加)",
    loading: "lazy",
    className: "mt-3 block w-full rounded-2xl"
  }), React.createElement("ol", {
    className: "mt-3 space-y-2"
  }, inApp ? React.createElement(React.Fragment, null, step(1, 'いまの画面でバックアップを作る', backupBody), step(2, 'ブラウザ(Safari)で開く', 'アプリの画面の「⋮」や共有のボタンから「ブラウザで開く」(または「Safari で開く」)を選びます。X なら、画面の下の「github.io」の右にある「⋮」から選べます(絵の③)。'), step(3, 'ホーム画面に追加する', addBody + '(絵の④)'), step(4, '追加したアイコンから開いて、データを戻す', MH_HOME_SCREEN_RESTORE_TEXT)) : React.createElement(React.Fragment, null, step(1, 'いまの Safari でバックアップを作る', backupBody), step(2, 'ホーム画面に追加する', React.createElement(React.Fragment, null, addBody, React.createElement("img", {
    "data-home-screen-guide-image": "add",
    src: MH_HOME_SCREEN_HOWTO_ADD_IMAGE,
    alt: "共有ボタンから「ホーム画面に追加」を選ぶ",
    loading: "lazy",
    className: "mx-auto mt-2 block w-full max-w-[220px] rounded-xl"
  }))), step(3, '追加したアイコンから開いて、データを戻す', MH_HOME_SCREEN_RESTORE_TEXT))), React.createElement("p", {
    className: "mt-3 text-[10px] font-bold leading-relaxed text-slate-400"
  }, w(inApp ? '戻したあとは、ホーム画面のアイコンから遊んでください。アプリの中の画面とホーム画面のアプリの両方で遊ぶと、進み方が別々になります。' : '戻したあとは、ホーム画面のアイコンから遊んでください。Safari とアプリの両方で遊ぶと、進み方が別々になります。')), React.createElement("div", {
    className: "mt-3 flex gap-2"
  }, onNever && React.createElement("button", {
    type: "button",
    "data-home-screen-guide-never": true,
    onClick: onNever,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/10 bg-slate-800 px-2 text-[11px] font-black text-slate-300 active:scale-95"
  }, "もう表示しない"), React.createElement("button", {
    type: "button",
    "data-home-screen-guide-close": true,
    onClick: onClose,
    className: "mh-button min-h-[44px] flex-1 rounded-xl bg-amber-400 px-2 text-[12px] font-black text-slate-950 active:scale-95"
  }, "閉じる"))));
}
function HomeScreenGuideAuto({
  onOpenBackup
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!mhHomeScreenGuideMode()) return undefined;
    const first = readHomeScreenGuideState();
    if (!first.firstSeenAt) writeHomeScreenGuideState({
      ...first,
      firstSeenAt: Date.now()
    });
    let tries = 0,
      timer = null,
      alive = true;
    const busy = () => {
      try {
        return [...document.querySelectorAll('.fixed, [role="dialog"], .mh-title-modal')].some(el => {
          if (el.closest('[data-home-screen-guide]')) return false;
          const st = window.getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
          const z = Number(st.zIndex);
          const r = el.getBoundingClientRect();
          return Number.isFinite(z) && z >= 40 && r.width * r.height >= window.innerWidth * window.innerHeight * 0.3;
        });
      } catch (_) {
        return true;
      }
    };
    const tick = () => {
      if (!alive) return;
      const now = Date.now();
      if (!homeScreenGuideAutoDue(readHomeScreenGuideState(), now)) return;
      if (busy()) {
        if (++tries < 20) timer = setTimeout(tick, 3000);
        return;
      }
      const s = readHomeScreenGuideState();
      writeHomeScreenGuideState({
        ...s,
        lastShownAt: now,
        autoCount: s.autoCount + 1
      });
      setOpen(true);
    };
    timer = setTimeout(tick, 4000);
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, []);
  if (!open) return null;
  return React.createElement(HomeScreenGuideSheet, {
    onClose: () => setOpen(false),
    onNever: () => {
      writeHomeScreenGuideState({
        ...readHomeScreenGuideState(),
        never: true
      });
      setOpen(false);
    },
    onOpenBackup: onOpenBackup
  });
}
const MISSION_PROGRESS_EVENT = 'mh:mission-progress';
const missionNotify = (event, amount = 1) => {
  try {
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent(MISSION_PROGRESS_EVENT, {
      detail: {
        event,
        amount
      }
    }));
  } catch (_) {}
};
const MISSION_DAILY_LINE_URL = `${typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : ''}/functions/v1/mission-daily-line`;
const MISSION_DAILY_LINE_KEY = 'mh_mission_daily_line_v1';
const MISSION_DAILY_LINE_IDS = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
const MISSION_DAILY_LINE_TRIES = 3,
  MISSION_DAILY_LINE_RETRY_MS = 10 * 60 * 1000,
  MISSION_DAILY_LINE_WAIT_MS = 8000;
const MISSION_WEEKDAY_NAMES = Object.freeze(['日', '月', '火', '水', '木', '金', '土']);
const MISSION_DAILY_LINE_TASKS = Object.freeze({
  0: 'フレンドの家へ行く',
  1: 'モンヒロビートを1曲クリアする',
  2: 'MFバトルカードで1回勝つ',
  3: 'クイックモードを1回クリアする',
  4: 'プロモードを1回クリアする',
  5: '種族チャレンジを1回クリアする',
  6: 'アイテムを1個使う'
});
const MISSION_DAILY_LINE_FALLBACK = Object.freeze({
  mua: '今日は{day}曜日！{task}と、{reward}がもらえるよ♪',
  kiki: '今日は{day}曜日でつ。{task}と、{reward}がもらえまつよ♪',
  momosuke: '今日は{day}曜日！！ {task}と{reward}もらえるよ♡ ももと一緒にやろ！！',
  dra: '今日は{day}曜日だな。{task}と、{reward}がもらえるからな。えへへ',
  atsu: '今日は{day}曜日！ とりあえず{task}と{reward}もらえるよ笑',
  kyuko: 'ほい！ 今日は{day}曜日ぃ。{task}と{reward}もらえるよ〜',
  sorashido: '今日は{day}曜日ですねー！ {task}と{reward}がもらえます笑',
  erubin: '今日は{day}曜日だね。{task}と、{reward}がもらえるよ。無理しない程度にね'
});
const missionLineRewardText = r => {
  const n = Math.max(0, Math.floor(Number(r && r.amount) || 0)).toLocaleString();
  if (!r) return '';
  if (r.type === 'diamond') return `ダイヤ${n}`;
  if (r.type === 'beatPoint') return `ビートP${n}`;
  const name = r.type === 'gameItem' ? (typeof giftItemRewardInfo === 'function' && giftItemRewardInfo(r.itemId) || {}).name || '' : typeof GIFT_REWARD_LABELS !== 'undefined' && GIFT_REWARD_LABELS[r.type] || '';
  if (!name) return '';
  return `${name}${n}${/(券|チケット)$/.test(name) ? '枚' : '個'}`;
};
const missionDailyLineFacts = (now = Date.now()) => {
  const wd = typeof missionPeriodWeekday === 'function' ? missionPeriodWeekday(now) : new Date(Number(now) + 5 * 3600000).getUTCDay();
  const m = typeof DAILY_ROTATION_MISSIONS !== 'undefined' ? DAILY_ROTATION_MISSIONS[wd] : null;
  const reward = m ? m.rewards.map(missionLineRewardText).filter(Boolean).join('と') : '';
  return {
    weekday: wd,
    day: MISSION_WEEKDAY_NAMES[wd] || '',
    task: MISSION_DAILY_LINE_TASKS[wd] || '',
    reward
  };
};
const missionDailyLineValid = t => typeof t === 'string' && t.length > 0 && t.length <= 90 && t.split('{task}').length === 2 && t.split('{reward}').length === 2 && !/[0-9０-９]/.test(t) && !/[\r\n]/.test(t) && !/https?:|www\./i.test(t) && !/[<>]/.test(t);
const missionDailyLineFill = (template, facts) => String(template).split('{day}').join(facts.day).split('{task}').join(facts.task).split('{reward}').join(facts.reward);
const missionDailyLineFor = (who, aiLines, facts = missionDailyLineFacts()) => {
  const id = MISSION_DAILY_LINE_IDS.includes(who) ? who : 'mua';
  if (!facts.task || !facts.reward) return null;
  const ai = aiLines && typeof aiLines === 'object' ? aiLines[id] : null;
  return {
    who: id,
    text: missionDailyLineFill(missionDailyLineValid(ai) ? ai : MISSION_DAILY_LINE_FALLBACK[id], facts),
    ai: missionDailyLineValid(ai)
  };
};
const normalizeMissionDailyLine = v => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const lines = {};
  if (r.lines && typeof r.lines === 'object' && !Array.isArray(r.lines)) MISSION_DAILY_LINE_IDS.forEach(id => {
    if (missionDailyLineValid(r.lines[id])) lines[id] = r.lines[id];
  });
  const tries = Number.isFinite(Number(r.tries)) ? Math.max(0, Math.floor(Number(r.tries))) : 0;
  return {
    day: typeof r.day === 'string' ? r.day : '',
    lines,
    tries,
    at: Number.isFinite(Number(r.at)) ? Number(r.at) : 0
  };
};
const missionDailyLineShouldFetch = (saved, today, now = Date.now()) => {
  const s = normalizeMissionDailyLine(saved);
  if (s.day !== today) return true;
  if (Object.keys(s.lines).length) return false;
  return s.tries < MISSION_DAILY_LINE_TRIES && now - s.at >= MISSION_DAILY_LINE_RETRY_MS;
};
const missionDailyLineOpen = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.missionDailyLine === true;
const missionDailyLineFetch = async () => {
  if (!missionDailyLineOpen() || typeof fetch === 'undefined') return null;
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (ac) ac.abort();
  }, MISSION_DAILY_LINE_WAIT_MS);
  try {
    const r = await fetch(MISSION_DAILY_LINE_URL, {
      method: 'POST',
      headers: typeof SB_HEADERS !== 'undefined' ? SB_HEADERS : {
        'Content-Type': 'application/json'
      },
      body: '{}',
      signal: ac ? ac.signal : undefined
    });
    const res = r.ok ? await r.json() : null;
    return res && res.ok === true && res.lines && typeof res.lines === 'object' ? normalizeMissionDailyLine({
      lines: res.lines
    }).lines : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const useMissionDailyLines = () => {
  const [lines, setLines] = useState({});
  useEffect(() => {
    let live = true;
    (async () => {
      const today = typeof jstDayKey4 === 'function' ? jstDayKey4() : '';
      let saved = null;
      try {
        saved = await storeGet(MISSION_DAILY_LINE_KEY, null, false);
      } catch (e) {
        saved = null;
      }
      const s = normalizeMissionDailyLine(saved);
      if (s.day === today && live) setLines(s.lines);
      if (!missionDailyLineOpen() || !missionDailyLineShouldFetch(saved, today)) return;
      const got = await missionDailyLineFetch();
      const next = got && Object.keys(got).length ? {
        day: today,
        lines: got,
        tries: (s.day === today ? s.tries : 0) + 1,
        at: Date.now()
      } : {
        day: today,
        lines: {},
        tries: (s.day === today ? s.tries : 0) + 1,
        at: Date.now()
      };
      try {
        await storeSet(MISSION_DAILY_LINE_KEY, next, false);
      } catch (e) {}
      if (live) setLines(next.lines);
    })();
    return () => {
      live = false;
    };
  }, []);
  return lines;
};
const missionRewardChipText = r => giftRewardText(r);
function MissionsScreen({
  gifts,
  missions,
  missionTab,
  onSelectTab,
  onBack,
  onClaim,
  onClaimAll,
  ownedItems = null
}) {
  const state = normalizeMissions(missions),
    defs = MISSION_DEFS[missionTab];
  const bond = typeof useAssistantBond === 'function' ? useAssistantBond() : null;
  const aiLines = useMissionDailyLines();
  const dailyLine = missionDailyLineFor(bond && bond.assistantId, aiLines);
  const [room, setRoom] = useState(() => typeof ASSISTANT_LIFE_GIFT_STORE !== 'undefined' && ASSISTANT_LIFE_GIFT_STORE.loaded ? ASSISTANT_LIFE_GIFT_STORE.state.room : null);
  useEffect(() => {
    let live = true;
    if (typeof ASSISTANT_LIFE_GIFT_STORE !== 'undefined') void ASSISTANT_LIFE_GIFT_STORE.load().then(st => {
      if (live) setRoom(st.room || null);
    }).catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const sent = missionTab === 'daily' ? state.sentDaily : missionTab === 'weekly' ? state.sentWeekly : state.sentMonthly;
  const resetAt = missionNextReset(missionTab);
  const periodNow = missionTab === 'daily' ? state.dailyPeriod : missionTab === 'weekly' ? state.weeklyPeriod : state.monthlyPeriod;
  const inGiftBox = m => (Array.isArray(gifts) ? gifts : []).some(g => g?.id === `gift_mission_${missionTab}_${periodNow}_${m.id}` && !g.claimedAt);
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ミッション",
    onBack: onBack,
    backLabel: "ホームへ戻る"
  }), (() => {
    const claimable = missionClaimableCount(state) > 0;
    const allDone = ['daily', 'weekly', 'monthly'].every(t => MISSION_DEFS[t].every(m => missionValue(state, t, m) >= m.target));
    return React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, dailyLine && missionTab === 'daily' ? React.createElement("div", {
      "data-mission-daily-line": true
    }, React.createElement(AssistantBubble, {
      key: `line-${dailyLine.who}`,
      assistantId: dailyLine.who,
      line: dailyLine.text,
      helpRef: "items/missions",
      expression: "happy",
      compact: true,
      collapseKey: "screen:missions"
    })) : React.createElement(AssistantBubble, {
      key: claimable ? 'claim' : 'normal',
      scene: claimable ? 'missionsClaimable' : 'missionsNormal',
      condition: claimable && allDone ? 'allDone' : null,
      compact: true
    }));
  })(), React.createElement(ScreenTabs, {
    value: missionTab,
    onChange: onSelectTab,
    items: [{
      id: 'daily',
      label: React.createElement(React.Fragment, null, "デイリー", tabCountBadge(missionClaimableList(state, 'daily').length))
    }, {
      id: 'weekly',
      label: React.createElement(React.Fragment, null, "ウィークリー", tabCountBadge(missionClaimableList(state, 'weekly').length))
    }, {
      id: 'monthly',
      label: React.createElement(React.Fragment, null, "マンスリー", tabCountBadge(missionClaimableList(state, 'monthly').length))
    }]
  }), (() => {
    const nowMs = Date.now();
    const backlog = (Array.isArray(gifts) ? gifts : []).filter(g => g?.source === 'mission' && !g.claimedAt && giftIsClaimable(g, nowMs)).length;
    const total = missionClaimableCount(state) + backlog;
    return React.createElement("div", {
      className: "shrink-0 mb-1"
    }, React.createElement(PlateButton, {
      wide: true,
      "data-mission-claim-all": true,
      disabled: !total,
      onClick: () => onClaimAll()
    }, total > 0 ? `${total}件まとめて受け取る` : '全て受け取る'));
  })(), React.createElement("p", {
    className: "mb-2 shrink-0 text-right text-[11px] font-bold tabular-nums text-slate-400"
  }, "次回更新 ", new Date(resetAt).toLocaleString('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
  }, defs.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🗒️",
    lines: ['このタブのミッションはありません', 'ほかのタブに受け取れるものがあるかもしれません']
  }) : [...defs].map((m, i) => ({
    m,
    i,
    rank: missionValue(state, missionTab, m) >= m.target && !sent.includes(m.id) ? 0 : 1
  })).sort((a, b) => a.rank - b.rank || a.i - b.i).map(({
    m
  }) => {
    const shownRewards = missionRewardsFor(m.rewards, {
        ownedItems,
        room
      }),
      swapped = shownRewards.filter(r => r.swappedFrom),
      value = missionValue(state, missionTab, m),
      done = value >= m.target,
      isSent = sent.includes(m.id),
      ready = done && !isSent,
      pct = Math.min(100, Math.floor(value / m.target * 100));
    return React.createElement("article", {
      key: m.id,
      "data-mission-state": isSent ? 'sent' : ready ? 'ready' : 'open',
      className: `rounded-2xl p-3 ${ready ? 'border-2 border-[#fde047] bg-amber-950/40' : isSent ? 'border border-white/5 bg-slate-950/60 opacity-70' : 'border border-white/10 bg-slate-900'}`
    }, React.createElement("div", {
      className: "flex items-baseline justify-between gap-2"
    }, React.createElement("h3", {
      className: "min-w-0 text-[13px] font-black leading-snug text-white",
      style: JA_WRAP_STYLE
    }, jaWrap(m.name)), React.createElement("b", {
      className: `shrink-0 text-[13px] font-black tabular-nums ${ready ? 'text-[#fde047]' : 'text-slate-300'}`
    }, Math.min(value, m.target), React.createElement("span", {
      className: "text-[11px] text-slate-500"
    }, " / ", m.target))), React.createElement("p", {
      className: "mt-0.5 text-[11px] font-bold leading-snug text-slate-400",
      style: JA_WRAP_STYLE
    }, m.tag && React.createElement("span", {
      "data-mission-tag": true,
      className: "mr-1 whitespace-nowrap text-slate-300"
    }, m.tag), jaWrap(m.condition)), React.createElement("div", {
      className: "my-2 h-1.5 overflow-hidden rounded-full bg-black/50"
    }, React.createElement("div", {
      className: `h-full rounded-full transition-[width] ease-out ${done ? 'bg-[#fde047]' : 'bg-cyan-500'}`,
      style: {
        width: `${pct}%`
      }
    })), React.createElement("div", {
      className: "flex items-center justify-between gap-2"
    }, React.createElement("div", {
      className: "min-w-0 flex-1",
      "data-mission-rewards": true
    }, React.createElement("div", {
      className: "flex flex-wrap items-center gap-1"
    }, shownRewards.map((r, i) => React.createElement("span", {
      key: i,
      "data-mission-reward-chip": true,
      className: "whitespace-nowrap rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[11px] font-black text-amber-100"
    }, missionRewardChipText(r)))), swapped.length > 0 && React.createElement("p", {
      "data-mission-furniture-swap": true,
      className: "mt-1 text-[10px] font-bold leading-snug text-slate-400"
    }, swapped.map(r => giftItemRewardInfo(r.swappedFrom)?.name || '家具').join('・'), "は持っているので、ビートPに替えて届きます")), isSent ? React.createElement("button", {
      type: "button",
      disabled: true,
      "data-mission-sent": true,
      className: "shrink-0 min-h-[44px] px-1 text-[11px] font-black text-slate-400"
    }, inGiftBox(m) ? 'ギフトボックスに届いています' : '受け取り済み') : ready ? React.createElement(PlateButton, {
      thin: true,
      className: "fit shrink-0",
      style: {
        minWidth: 96
      },
      onClick: () => onClaim(missionTab, m)
    }, "受け取る") : null));
  })));
}
function GiftBoxScreen({
  gifts,
  giftTab,
  onSelectTab,
  onBack,
  onClaim,
  onOpenLoginBonusList
}) {
  const now = Date.now();
  const unclaimed = gifts.filter(g => !g?.claimedAt);
  const history = gifts.filter(g => g?.claimedAt);
  const shown = giftTab === 'unclaimed' ? unclaimed : history;
  const claimable = unclaimed.filter(g => giftIsClaimable(g, now));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ギフトボックス",
    onBack: onBack,
    backLabel: "ホームへ戻る"
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    key: claimable.length > 0 ? 'claim' : 'empty',
    scene: claimable.length > 0 ? 'giftClaimable' : 'giftEmpty',
    compact: true
  })), React.createElement(ScreenTabs, {
    value: giftTab,
    onChange: onSelectTab,
    items: [{
      id: 'unclaimed',
      label: React.createElement(React.Fragment, null, "未受取", tabCountBadge(claimable.length))
    }, {
      id: 'history',
      label: `受取済み (${history.length})`
    }]
  }), React.createElement("div", {
    className: "mb-2 grid shrink-0 gap-2",
    style: {
      gridTemplateColumns: giftTab === 'unclaimed' ? 'minmax(0,1.4fr) minmax(0,1fr)' : 'minmax(0,1fr)'
    }
  }, giftTab === 'unclaimed' && React.createElement(PlateButton, {
    wide: true,
    "data-gift-claim-all": true,
    disabled: !claimable.length,
    onClick: () => onClaim(claimable.map(g => g.id))
  }, claimable.length > 0 ? `${claimable.length}件 全て受け取る` : '全て受け取る'), React.createElement(PlateButton, {
    thin: true,
    wide: true,
    className: "fit",
    style: {
      minHeight: 48
    },
    onClick: onOpenLoginBonusList
  }, "ログインボーナス")), React.createElement("div", {
    className: `mh-gift-list ${SCREEN_LIST_CLASS} pb-4`
  }, shown.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🎁",
    lines: giftTab === 'unclaimed' ? ['未受取のギフトはありません', 'ミッションやログインボーナスを達成すると、ここに届きます'] : ['受取済みのギフトはありません', '受け取ったギフトは、ここに残ります']
  }) : shown.map(g => {
    const expired = giftIsExpired(g, now);
    const valid = !!normalizeGiftRewards(g);
    const display = giftTitleDisplay(g);
    return React.createElement("article", {
      key: g.id,
      title: g.description || g.title || undefined,
      className: `mh-gift-card rounded-2xl border ${g.claimedAt ? 'bg-[#111329] border-white/10' : expired ? 'bg-[#250a1e] border-red-500/60' : 'bg-[#131630] border-cyan-400/60'}`
    }, React.createElement("div", {
      className: "mh-gift-heading"
    }, React.createElement("h3", null, display.label && React.createElement("span", null, display.label), React.createElement("b", {
      style: JA_WRAP_STYLE
    }, typeof display.title === 'string' && /\s/.test(display.title.trim()) ? display.title.trim().split(/\s+/).map((seg, i) => React.createElement(React.Fragment, {
      key: i
    }, i > 0 && ' ', React.createElement("i", {
      style: {
        display: 'inline-block',
        maxWidth: '100%',
        fontStyle: 'normal'
      }
    }, jaWrap(seg)))) : jaWrap(display.title))), (() => {
      if (!g.claimedAt && !expired && valid) {
        const left = (g.expiresAt ? new Date(g.expiresAt).getTime() : NaN) - now;
        if (!Number.isFinite(left) || left <= 0 || left > 3 * 86400000) return null;
        const hours = Math.ceil(left / 3600000);
        return React.createElement("em", {
          "data-gift-deadline-soon": true,
          className: "bg-red-700 text-white"
        }, hours < 24 ? `あと${hours}時間` : `あと${Math.ceil(left / 86400000)}日`);
      }
      return React.createElement("em", {
        className: `${g.claimedAt ? 'bg-slate-700 text-slate-300' : expired ? 'bg-red-900 text-red-200' : 'bg-amber-900 text-amber-200'}`
      }, g.claimedAt ? '受取済み' : expired ? '期限切れ' : '要確認');
    })()), React.createElement("div", {
      className: "mh-gift-main"
    }, React.createElement("div", {
      className: "mh-gift-rewards"
    }, Array.isArray(g.rewards) && g.rewards.map((r, i) => React.createElement("span", {
      key: i
    }, giftRewardText(r)))), !g.claimedAt && React.createElement(PlateButton, {
      thin: true,
      className: "fit",
      style: {
        minWidth: 96
      },
      disabled: expired || !valid,
      onClick: () => onClaim([g.id])
    }, "受け取る")), React.createElement("div", {
      className: "mh-gift-deadline"
    }, g.claimedAt ? `受取日時: ${new Date(g.claimedAt).toLocaleString('ja-JP')}` : `受取期限: ${g.expiresAt ? new Date(g.expiresAt).toLocaleString('ja-JP') : '期限なし'}`));
  })));
}
function ItemInventoryScreen({
  ownedItems,
  onBack,
  onUseItem
}) {
  const inventoryItems = [...BREEDER_MARKET_ITEMS.filter(item => item.type === 'item' && (ownedItems[item.id] || 0) > 0), ...((ownedItems[HERO_PROOF_ITEM_ID] || 0) > 0 ? [HERO_PROOF_ITEM] : []), ...((ownedItems[HERO_PROOF_SHARD_ITEM_ID] || 0) > 0 ? [HERO_PROOF_SHARD_ITEM] : []), ...((ownedItems[SOUL_CRYSTAL_ITEM_ID] || 0) > 0 ? [SOUL_CRYSTAL_ITEM] : []), ...Object.values(speciesTranscendFruitItems()).filter(item => (ownedItems[item.id] || 0) > 0)];
  const usageNoteClass = 'shrink-0 w-[84px] text-center text-[10px] font-black leading-tight text-slate-400';
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "アイテム",
    icon: React.createElement(Package, {
      size: 20
    }),
    accent: "text-teal-300",
    onBack: onBack
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "inventory",
    compact: true
  })), React.createElement(ScreenLead, null, "所持しているアイテムです。使う場所が決まっているアイテムは右側に表示します。"), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, inventoryItems.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🎒",
    lines: ['まだアイテムを持っていません。', 'マーケットの「アイテム」タブから購入できます。']
  }) : React.createElement("div", {
    className: "flex flex-col gap-2 pb-4"
  }, inventoryItems.map(item => React.createElement("div", {
    key: item.id,
    className: "rounded-2xl border border-teal-500/30 bg-slate-900 p-3 flex items-center gap-3 min-h-[76px]"
  }, React.createElement("div", {
    className: "w-12 h-12 rounded-full overflow-hidden border-2 border-white/10 shrink-0 flex items-center justify-center bg-black/30"
  }, item.icon ? React.createElement("img", {
    src: item.icon,
    alt: item.name,
    className: "w-full h-full object-cover"
  }) : React.createElement("span", {
    className: "text-2xl"
  }, item.emoji)), React.createElement("div", {
    className: "flex-1 min-w-0"
  }, React.createElement("div", {
    className: "flex items-start gap-2"
  }, React.createElement("div", {
    className: "flex-1 min-w-0 text-[13px] leading-snug font-black text-white"
  }, item.name), React.createElement("span", {
    className: "shrink-0 rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[11px] font-black tabular-nums text-teal-300"
  }, "所持数: ", ownedItems[item.id])), React.createElement("div", {
    className: "text-[10px] text-slate-400 leading-relaxed mt-1"
  }, helpWrap(typeof assistantLifeItemDesc === 'function' ? assistantLifeItemDesc(item) : item.desc))), item.usage === 'battleSkip' ? React.createElement("div", {
    className: usageNoteClass
  }, "バトルの", React.createElement("br", null), DIFFICULTY_SETTINGS[item.skipDifficulty]?.label, React.createElement("br", null), "スキップで使用") : item.usage === 'breakthrough' ? React.createElement("div", {
    className: usageNoteClass
  }, "神殿の", React.createElement("br", null), "限界突破で", React.createElement("br", null), "使用") : item.usage === 'uniqueSkillReset' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "固有技強化で", React.createElement("br", null), "使用") : item.usage === 'transcendReset' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "超越強化で", React.createElement("br", null), "使用") : item.usage === 'transcendFruit' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "超越強化で", React.createElement("br", null), "使用") : item.usage === 'soulRank' ? React.createElement("div", {
    className: usageNoteClass
  }, "神殿の", React.createElement("br", null), "魂格進化で", React.createElement("br", null), "使用") : item.usage === 'heroProofShard' ? React.createElement("div", {
    className: usageNoteClass
  }, "マーケットで", React.createElement("br", null), HERO_PROOF_SHARD_PER_PROOF, "個→", React.createElement("br", null), "勇者の証1個") : item.usage === 'rhythmBuddy' ? React.createElement("div", {
    className: usageNoteClass
  }, "モンヒロビートの", React.createElement("br", null), "マルチで", React.createElement("br", null), "マスモンを呼ぶ") : item.usage === 'assistantPeer' && typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() ? React.createElement("button", {
    type: "button",
    "data-assistant-life-item-use": item.id,
    onClick: () => assistantLifeOpenScreen(),
    className: "shrink-0 w-[84px] min-h-[44px] rounded-xl border border-amber-300/60 bg-amber-400/15 text-[12px] font-black text-amber-100 active:scale-95"
  }, "使う ▸") : item.usage === 'assistantPeer' ? React.createElement("div", {
    className: usageNoteClass
  }, "プロフィールの", React.createElement("br", null), "助手どうしの", React.createElement("br", null), "関係図で使う") : item.usage === 'soulRankRespec' || item.usage === 'soulCrystal' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "魂格特性で", React.createElement("br", null), "使用") : React.createElement("button", {
    onClick: () => onUseItem(item.id),
    className: "shrink-0 w-[84px] min-h-[44px] rounded-xl bg-teal-600 text-[12px] font-black text-white active:scale-95"
  }, "使う"))))));
}
const marketPartnerRibbon = cardId => cardId && typeof assistantPartnerLockedNow === 'function' && assistantPartnerLockedNow(cardId) && typeof ASSISTANTS !== 'undefined' && ASSISTANTS.some(a => a && a.id === cardId) ? '🤝 使うと助手になります' : null;
const CARD_SHOP_ROW_ATTRS = ['data-card-shop-pack', 'data-card-shop-starter', 'data-card-shop-disc', 'data-card-shop-assist'];
const cardShopScrollMemo = {
  pending: false,
  tab: null,
  top: 0,
  row: null
};
function BreederMarketScreen({
  gold,
  breederPoints,
  ownedItems,
  marketTab,
  marketExchangeError,
  purchaseProcessing,
  isItemOwned,
  previewIcon = null,
  onBack,
  onSelectTab,
  onZoomIcon,
  onBuy,
  onOpenDetail,
  onOpenItemDetail,
  onExchangeSoulRankRespec,
  onExchangeHeroProof,
  eventPoints = 0,
  onExchangeEventPoints,
  legendPassActive = false,
  legendPassLetterAvailable = false,
  onReadLegendPassLetter = null,
  onOpenUpcomingDetail,
  frameConditionOf = null,
  cardShop = null,
  initialSection = null,
  initialTab = null
}) {
  const [marketSection, setMarketSection] = useState(initialSection);
  const [cardShopLine] = useState(() => typeof MUA_CARD_SHOP_LINES !== 'undefined' && MUA_CARD_SHOP_LINES.length ? MUA_CARD_SHOP_LINES[Math.floor(Math.random() * MUA_CARD_SHOP_LINES.length)] : {
    e: 'normal',
    t: ''
  });
  const [sheet, setSheet] = useState(null);
  const shortLandscapeQuery = '(orientation: landscape) and (max-height: 600px)';
  const [shortLandscape, setShortLandscape] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(shortLandscapeQuery).matches);
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mql = window.matchMedia(shortLandscapeQuery);
    const on = () => setShortLandscape(mql.matches);
    on();
    if (mql.addEventListener) {
      mql.addEventListener('change', on);
      return () => mql.removeEventListener('change', on);
    }
    mql.addListener(on);
    return () => mql.removeListener(on);
  }, []);
  const [sheetQuantity, setSheetQuantity] = useState(1);
  const [sheetPending, setSheetPending] = useState(false);
  const [perkTick, setPerkTick] = useState(0);
  React.useEffect(() => {
    let alive = true;
    Promise.resolve(assistantMarketPerkLoad()).then(() => {
      if (alive) setPerkTick(n => n + 1);
    });
    return () => {
      alive = false;
    };
  }, []);
  const perkToday = (() => {
    void perkTick;
    const p = assistantMarketPerkToday();
    return p && !p.used ? p : null;
  })();
  const [rebirth, setRebirth] = useState(null);
  const [sectionTabs, setSectionTabs] = useState(() => initialSection === 'card' && cardShopScrollMemo.pending && cardShopScrollMemo.tab ? {
    card: cardShopScrollMemo.tab
  } : initialSection && initialTab ? {
    [initialSection]: initialTab
  } : {});
  const cardListRef = React.useRef(null);
  React.useEffect(() => {
    if (!(initialSection === 'event' && initialTab === 'item')) return;
    let n = 0;
    const t = setInterval(() => {
      const el = document.querySelector('[data-event-point-life-gift]');
      n++;
      if (el) {
        clearInterval(t);
        let box = el.parentElement;
        while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
        if (box) {
          const r = el.getBoundingClientRect(),
            b = box.getBoundingClientRect();
          box.scrollTop += r.top - b.top - Math.max(0, (b.height - r.height) / 2);
        }
      } else if (n > 40) clearInterval(t);
    }, 50);
    return () => clearInterval(t);
  }, []);
  const cardPressedRowRef = React.useRef(null);
  const mountedRef = React.useRef(true);
  React.useEffect(() => () => {
    mountedRef.current = false;
  }, []);
  React.useLayoutEffect(() => {
    const memo = cardShopScrollMemo;
    if (!(initialSection === 'card' && memo.pending)) return;
    memo.pending = false;
    let tries = 0,
      raf = 0;
    const apply = () => {
      const box = cardListRef.current;
      const row = box && memo.row ? box.querySelector(`[${memo.row.attr}="${String(memo.row.value).replace(/"/g, '')}"]`) : null;
      const ready = box && (row || !memo.row && box.scrollHeight - box.clientHeight >= memo.top);
      if (box && (ready || tries >= 40)) {
        box.scrollTop = memo.top;
        if (row) {
          const b = box.getBoundingClientRect(),
            r = row.getBoundingClientRect();
          if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - (b.height - r.height) / 2;
        }
        return;
      }
      tries++;
      raf = requestAnimationFrame(apply);
    };
    apply();
    return () => cancelAnimationFrame(raf);
  }, []);
  const rememberCardShop = tab => {
    const box = cardListRef.current;
    Object.assign(cardShopScrollMemo, {
      pending: true,
      tab,
      top: box ? box.scrollTop : 0,
      row: cardPressedRowRef.current
    });
  };
  const withCardShopMemo = (tab, fn) => fn ? async (...args) => {
    rememberCardShop(tab);
    let r;
    try {
      r = await fn(...args);
    } catch (e) {
      cardShopScrollMemo.pending = false;
      throw e;
    }
    if (!(r && (r === true || r.ok))) cardShopScrollMemo.pending = false;else setTimeout(() => {
      if (mountedRef.current) cardShopScrollMemo.pending = false;
    }, 1500);
    return r;
  } : fn;
  const safeEventPoints = normalizeRhythmEventPoints(eventPoints);
  const psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const shardHave = ownedItemCount(ownedItems, HERO_PROOF_SHARD_ITEM_ID);
  const proofHave = ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID);
  const marketItems = BREEDER_MARKET_ITEMS.filter(item => item.shop !== false).map(item => perkToday && item.id === perkToday.itemId ? {
    ...item,
    cost: perkToday.discountedCost,
    perk: true,
    perkBaseCost: item.cost
  } : item);
  const costumeItems = marketItems.filter(item => item.type === 'costume');
  const diamondTabs = [{
    key: 'disc',
    label: '円盤石'
  }, {
    key: 'assist',
    label: 'アシスト'
  }, {
    key: 'item',
    label: 'アイテム'
  }, ...(costumeItems.length ? [{
    key: 'costume',
    label: '着替え'
  }] : [])];
  const activeDiamondTab = diamondTabs.some(tab => tab.key === marketTab) ? marketTab : 'disc';
  const diamondItems = marketItems.filter(item => item.type === activeDiamondTab && item.type !== 'icon' && item.currency !== 'psyche');
  const breederPointItems = (() => {
    const icons = marketItems.filter(item => item.type === 'icon');
    const seen = new Set();
    const out = [];
    icons.forEach(item => {
      const group = breederIconGroupOf(item.id);
      if (!group) {
        out.push(item);
        return;
      }
      if (seen.has(group.id)) return;
      seen.add(group.id);
      const members = group.memberIds.map(id => icons.find(m => m.id === id)).filter(Boolean);
      out.push({
        ...members[0],
        name: `${group.name}のアイコン`,
        groupMembers: members,
        groupId: group.id
      });
    });
    return out;
  })();
  const hasDiscIconCards = breederPointItems.some(item => /_disc_icon$/.test(item.id));
  const giftFrameItems = (typeof releasedProfileFrames === 'function' ? releasedProfileFrames() : []).filter(frame => profileFrameGift(frame)).map(frame => ({
    id: frame.id,
    name: `${frame.name}のフレーム`,
    emoji: '🖼️',
    type: 'frame',
    currency: 'breederPoint',
    cost: 0,
    desc: frame.desc || '',
    giftOnly: true,
    giftHow: PROFILE_FRAME_GIFT_LABELS[profileFrameGift(frame)] || 'プレゼントで届きます'
  }));
  const breederFrameItems = [...marketItems.filter(item => item.type === 'frame'), ...giftFrameItems];
  const itemExchangeItems = marketItems.filter(item => item.currency === 'psyche');
  const SECTION_TABS = {
    breeder: {
      color: '#d97706',
      tabs: [{
        key: 'face',
        label: 'アイコン'
      }, ...(hasDiscIconCards ? [{
        key: 'disc',
        label: '円盤石アイコン'
      }] : []), ...(breederFrameItems.length ? [{
        key: 'frame',
        label: 'フレーム'
      }] : [])]
    },
    exchange: {
      color: '#059669',
      tabs: [{
        key: 'psyche',
        label: 'プシュケー'
      }, {
        key: 'proof',
        label: '勇者の証'
      }]
    },
    card: {
      color: '#ea580c',
      tabs: [{
        key: 'pack',
        label: 'パック'
      }, {
        key: 'tactics',
        label: '戦術カード'
      }, {
        key: 'starter',
        label: 'スターター'
      }, {
        key: 'disc',
        label: '円盤石'
      }, {
        key: 'assist',
        label: 'アシスト'
      }]
    },
    event: {
      color: '#7c3aed',
      tabs: [{
        key: 'disc',
        label: '円盤石'
      }, {
        key: 'assist',
        label: 'アシスト'
      }, ...(RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS.length ? [{
        key: 'frame',
        label: 'フレーム'
      }] : []), ...(RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS.some(offer => offer.available !== false) ? [{
        key: 'costume',
        label: '着替え'
      }] : []), ...(RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS.some(offer => offer.available !== false) ? [{
        key: 'icon',
        label: 'アイコン'
      }] : []), {
        key: 'item',
        label: 'アイテム'
      }, ...(typeof monsucShopOpen === 'function' && monsucShopOpen() ? [{
        key: 'monsuc',
        label: 'モンサク'
      }] : []), {
        key: 'stamp',
        label: 'スタンプ'
      }, ...(typeof rhythmPaidSongList === 'function' && rhythmPaidSongList().length ? [{
        key: 'song',
        label: '曲'
      }] : []), ...(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLife === true && RELEASE_FLAGS.assistantLifeFurniture === true ? [{
        key: 'furniture',
        label: '家具'
      }] : []), {
        key: 'material',
        label: '強化素材'
      }]
    }
  };
  const activeSectionTab = section => {
    const tabs = SECTION_TABS[section]?.tabs || [];
    return tabs.some(tab => tab.key === sectionTabs[section]) ? sectionTabs[section] : tabs[0]?.key || null;
  };
  const selectSectionTab = (section, key) => setSectionTabs(prev => ({
    ...prev,
    [section]: key
  }));
  const breederTab = activeSectionTab('breeder');
  const breederTabItems = breederTab === 'frame' ? breederFrameItems : breederPointItems.filter(item => breederTab === 'disc' === /_disc_icon$/.test(item.id));
  const exchangeTab = activeSectionTab('exchange');
  const eventTab = activeSectionTab('event');
  const BEAT_POINT_MATERIAL_ITEM_IDS = ['rainbow_psyche', 'hero_proof_shard', 'transcend_fruit_rainbow', 'hero_proof'];
  const eventItemOffers = RHYTHM_EVENT_POINT_SHOP_OFFERS.filter(offer => !offer.releaseFlag || typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS[offer.releaseFlag] === true).filter(offer => {
    const furn = String(offer.itemId || '').startsWith('furn_');
    if (eventTab === 'furniture') return furn;
    if (furn) return false;
    return eventTab === 'material' === BEAT_POINT_MATERIAL_ITEM_IDS.includes(offer.itemId);
  }).map(offer => rhythmEventPointShopOfferWithPass(offer, legendPassActive === true));
  const legendPassSlot = eventItemOffers.some(offer => offer.legendPass === true);
  const lifeNoteOf = offer => typeof assistantLifeShopNoteOf === 'function' ? assistantLifeShopNoteOf(offer.itemId) : null;
  const noteSlotOn = legendPassSlot || eventItemOffers.some(offer => !!lifeNoteOf(offer));
  const renderSectionTabs = (section, scroll = false) => {
    const items = SECTION_TABS[section].tabs.map(tab => ({
      id: tab.key,
      label: tab.label,
      color: SECTION_TABS[section].color
    }));
    const value = activeSectionTab(section);
    const tight = section === 'card' || section === 'event';
    if (section === 'event' && items.length >= 6) return React.createElement("div", {
      role: "tablist",
      "data-market-tabs-grid": section,
      className: `mb-2 grid w-full min-w-0 max-w-full shrink-0 gap-1 ${items.length <= 6 ? 'grid-cols-3' : 'grid-cols-4'}`
    }, items.map(tab => {
      const on = tab.id === value;
      return React.createElement("button", {
        key: tab.id,
        type: "button",
        role: "tab",
        "aria-selected": on,
        onClick: () => selectSectionTab(section, tab.id),
        className: `mh-tab relative min-h-[40px] min-w-0 rounded-xl px-0 text-[10.5px] font-black leading-tight whitespace-nowrap active:scale-95 ${on ? 'text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
        style: on ? {
          background: tab.color
        } : undefined
      }, tab.label);
    }));
    if (!scroll || items.length < (tight ? 5 : 6)) return React.createElement(ScreenTabs, {
      value: value,
      onChange: key => selectSectionTab(section, key),
      items: items
    });
    return React.createElement("div", {
      role: "tablist",
      "data-market-tabs-scroll": section,
      className: `mb-2 flex shrink-0 overflow-x-auto pb-0.5 ${tight ? 'gap-1.5' : 'gap-2'}`
    }, items.map(tab => {
      const on = tab.id === value;
      return React.createElement("button", {
        key: tab.id,
        type: "button",
        role: "tab",
        "aria-selected": on,
        onClick: () => selectSectionTab(section, tab.id),
        className: `mh-tab relative min-h-[44px] shrink-0 rounded-xl text-[11px] ${tight ? 'min-w-[56px] flex-auto whitespace-nowrap px-1.5' : 'min-w-[68px] px-2.5'} font-black leading-tight active:scale-95 ${on ? 'text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
        style: on ? {
          background: tab.color
        } : undefined
      }, tab.label);
    }));
  };
  const soulRankRespecItem = marketItems.find(item => item.id === SOUL_RANK_RESPEC_ITEM_ID) || null;
  const sectionMeta = {
    diamond: {
      label: 'ダイヤショップ',
      emoji: '💎'
    },
    breeder: {
      label: 'ブリーダーP交換所',
      emoji: '🪙'
    },
    exchange: {
      label: 'アイテム交換所',
      emoji: '🔄'
    },
    event: {
      label: 'ビートP交換所',
      emoji: '🎟️'
    },
    card: {
      label: 'MFバトルカード',
      emoji: '🃏'
    }
  };
  const balanceOf = currency => currency === 'psyche' ? psycheHave : currency === 'heroProofShard' ? shardHave : currency === 'heroProof' ? proofHave : currency === 'beatPoint' ? safeEventPoints : currency === 'cardPoint' ? cardShop ? cardShop.point : 0 : currency === 'breederPoint' ? breederPoints : gold;
  const busy = purchaseProcessing || sheetPending;
  const openSheet = next => {
    setSheetQuantity(1);
    setSheet(next);
  };
  const closeSheet = () => {
    if (!sheetPending) setSheet(null);
  };
  const sheetBusyRef = React.useRef(false);
  const confirmSheet = async count => {
    if (!sheet || sheetPending || sheetBusyRef.current) return;
    sheetBusyRef.current = true;
    setSheetPending(true);
    try {
      const result = await sheet.confirm(count);
      if (result === true || result?.ok) {
        if (sheet.rebirth && ALL_PLAYER_MONSTERS[sheet.rebirth.monsterId]) setRebirth(sheet.rebirth);
        if (sheet.item && sheet.item.perk) {
          await assistantMarketPerkMarkUsed();
          setPerkTick(n => n + 1);
        }
        setSheet(null);
      }
    } finally {
      sheetBusyRef.current = false;
      setSheetPending(false);
    }
  };
  const ownedMiddle = (count, detailItem, extraDetail = null) => React.createElement(React.Fragment, null, React.createElement("span", {
    className: `text-[11px] font-black ${count > 0 ? 'text-cyan-300' : 'text-slate-400'}`
  }, "×", count), detailItem?.desc && React.createElement(MarketDetailChip, {
    label: `${detailItem.name}の効果を見る`,
    onClick: () => onOpenItemDetail(extraDetail ? {
      ...detailItem,
      ...extraDetail
    } : detailItem)
  }));
  const renderMarketItem = (item, {
    showBase = true,
    showHeroProofExchange = false,
    row = false
  } = {}) => {
    const comingSoon = item.available === false;
    const owned = !comingSoon && isItemOwned(item);
    const frameCondition = item.type === 'frame' && frameConditionOf ? frameConditionOf(item.id, 'breederPoint') : null;
    const frameLocked = !!frameCondition && !frameCondition.met && !owned;
    const giftLocked = !!item.giftOnly && !owned;
    const balance = balanceOf(marketCurrencyOf(item));
    const canBuy = !comingSoon && !frameLocked && !owned && !item.giftOnly && balance >= item.cost && !busy;
    const detailMon = item.type === 'disc' ? ALL_PLAYER_MONSTERS[item.id] || (comingSoon && typeof UPCOMING_MONSTER_DRAFTS !== 'undefined' ? UPCOMING_MONSTER_DRAFTS[item.id] : null) || null : null;
    const detailTeaching = item.type === 'assist' ? TEACHING_CARDS.find(t => t.id === item.id) : null;
    const isSoulRankRespec = item.id === SOUL_RANK_RESPEC_ITEM_ID;
    const exchangeItem = isSoulRankRespec ? {
      ...item,
      currency: 'heroProof',
      cost: 1
    } : null;
    const rowCard = !row ? null : item.groupMembers || item.type === 'icon' || item.giftOnly || item.type === 'item' && item.desc || item.type === 'costume' ? () => onOpenItemDetail(item) : item.type === 'frame' && frameCondition ? () => onOpenItemDetail({
      ...item,
      frameCondition
    }) : detailMon || detailTeaching ? () => detailMon?.draft && onOpenUpcomingDetail ? onOpenUpcomingDetail(item) : onOpenDetail(item, detailMon, detailTeaching) : null;
    return React.createElement(React.Fragment, {
      key: item.id
    }, showBase && React.createElement(MarketProductCard, {
      row: row,
      onCard: rowCard,
      rowNote: row && item.type === 'item' ? `所持 ${ownedItems[item.id] || 0}` : null,
      previewIcon: previewIcon,
      ribbon: item.perk ? '🛍 助手のおすすめ 1割引き' : marketPartnerRibbon(item.type === 'assist' ? item.id : null),
      item: item,
      owned: owned,
      comingSoon: comingSoon || frameLocked || giftLocked,
      comingSoonLabel: giftLocked ? String(item.giftHow || 'プレゼントで届きます').split(/(?<=を)/) : item.type === 'costume' && comingSoon ? marketCostumeSoonLabel(item) : frameLocked ? profileFrameConditionShort(profileFrameById(item.id), 'breederPoint') || '条件を達成すると買えます' : undefined,
      canBuy: canBuy,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        stackable: item.type === 'item' && !item.perk,
        confirm: count => onBuy(item, count),
        rebirth: item.type === 'disc' ? {
          monsterId: item.id,
          discIcon: item.icon
        } : null
      }),
      detail: detailMon || detailTeaching,
      onDetail: () => detailMon?.draft && onOpenUpcomingDetail ? onOpenUpcomingDetail(item) : onOpenDetail(item, detailMon, detailTeaching),
      middle: item.groupMembers ? React.createElement(MarketDetailChip, {
        label: `${item.name}の中身を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : item.type === 'icon' ? React.createElement(MarketDetailChip, {
        label: `${item.name}の詳細を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : item.giftOnly ? React.createElement(MarketDetailChip, {
        label: `${item.name}の手に入れ方を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : item.type === 'frame' && frameCondition ? React.createElement(MarketDetailChip, {
        label: `${item.name}の買える条件を見る`,
        onClick: () => onOpenItemDetail({
          ...item,
          frameCondition
        })
      }) : item.type === 'item' ? React.createElement(React.Fragment, null, React.createElement("span", {
        className: `whitespace-nowrap text-[11px] font-black ${(ownedItems[item.id] || 0) > 0 ? 'text-cyan-300' : 'text-slate-400'}`
      }, "所持 ", ownedItems[item.id] || 0), item.desc && React.createElement(MarketDetailChip, {
        label: `${item.name}の効果を見る`,
        onClick: () => onOpenItemDetail(item)
      })) : item.type === 'costume' ? React.createElement(MarketDetailChip, {
        label: `${item.name}の詳細を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : null
    }), showHeroProofExchange && exchangeItem && React.createElement(MarketProductCard, {
      item: exchangeItem,
      owned: false,
      comingSoon: false,
      canBuy: proofHave > 0 && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item: exchangeItem,
        stackable: true,
        confirm: count => onExchangeSoulRankRespec(count)
      }),
      middle: ownedMiddle(ownedItemCount(ownedItems, SOUL_RANK_RESPEC_ITEM_ID), item)
    }));
  };
  const beatPointItemOf = offer => {
    const base = offer.itemId ? BREEDER_MARKET_ITEMS.find(item => item.id === offer.itemId) || [HERO_PROOF_ITEM, HERO_PROOF_SHARD_ITEM].find(item => item.id === offer.itemId) || null : null;
    return {
      id: offer.id,
      name: offer.grantAmount > 1 ? `${offer.name} ×${offer.grantAmount.toLocaleString()}` : offer.name,
      emoji: offer.emoji,
      icon: base?.icon,
      type: 'item',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: (typeof assistantLifeItemDesc === 'function' ? assistantLifeItemDesc(base) : base?.desc) || '',
      base
    };
  };
  const headerTitle = marketSection ? sectionMeta[marketSection].label : 'マーケット';
  const handleBack = () => {
    if (marketSection && !(initialSection && marketSection === initialSection)) {
      setMarketSection(null);
      return;
    }
    onBack();
  };
  const eventFlow = marketSection === 'event' && !shortLandscape;
  const [eventBubbleCollapsed, setEventBubbleCollapsed] = useBubbleCollapse('market:event');
  const eventTopEl = React.createElement(React.Fragment, null, !eventBubbleCollapsed && React.createElement("div", {
    className: "w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    key: "market-event",
    scene: "market",
    compact: true,
    collapseKey: "market:event",
    collapseHidden: true,
    condition: "shopEvent"
  })), React.createElement("div", {
    "data-market-balances": true,
    "data-market-event-balance-line": true,
    className: "mb-1 flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 pl-3 pr-1"
  }, React.createElement("span", {
    "data-market-balance": "beatPoint",
    className: "flex min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap"
  }, React.createElement("span", {
    className: "text-[11px] font-bold text-slate-400"
  }, MARKET_CURRENCY_META.beatPoint.have), React.createElement("span", {
    "aria-hidden": "true",
    className: "text-[13px]"
  }, MARKET_CURRENCY_META.beatPoint.emoji), React.createElement("b", {
    className: "text-[16px] font-black tabular-nums text-violet-100"
  }, safeEventPoints.toLocaleString())), typeof BubbleFoldButton === 'function' && React.createElement(BubbleFoldButton, {
    open: !eventBubbleCollapsed,
    onToggle: () => setEventBubbleCollapsed(!eventBubbleCollapsed),
    size: "sm",
    "data-bubble-collapse": eventBubbleCollapsed ? undefined : ''
  })));
  const eventListRef = React.useRef(null);
  const eventTabsRef = React.useRef(null);
  React.useEffect(() => {
    const list = eventListRef.current;
    if (!list) return;
    const tabsTop = eventFlow && eventTabsRef.current ? eventTabsRef.current.offsetTop : 0;
    if (list.scrollTop > tabsTop) list.scrollTop = tabsTop;
  }, [eventTab]);
  const assistantBubbleEl = React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, marketSection === 'card' ? React.createElement(AssistantBubble, {
    key: "card-shop",
    assistantId: "mua",
    line: cardShopLine.t,
    expression: cardShopLine.e,
    compact: true,
    collapseKey: "market:card"
  }) : React.createElement(AssistantBubble, {
    key: `market-${marketSection || 'top'}`,
    scene: "market",
    compact: true,
    collapseKey: `market:${marketSection || 'top'}`,
    condition: {
      breeder: 'shopBreeder',
      exchange: 'shopExchange',
      event: 'shopEvent'
    }[marketSection] || (Number.isFinite(CHEAPEST_GOLD_ITEM_COST) && gold < CHEAPEST_GOLD_ITEM_COST ? 'lowGold' : null)
  }));
  const balanceBarEl = marketSection && marketSection !== 'card' ? React.createElement(MarketBalanceBar, {
    balances: marketSection === 'diamond' ? [{
      currency: 'diamond',
      value: gold
    }] : marketSection === 'breeder' ? [{
      currency: 'breederPoint',
      value: breederPoints
    }] : marketSection === 'exchange' ? [{
      currency: 'psyche',
      value: psycheHave
    }, {
      currency: 'heroProofShard',
      value: shardHave
    }, {
      currency: 'heroProof',
      value: proofHave
    }] : [{
      currency: 'beatPoint',
      value: safeEventPoints
    }]
  }) : null;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: headerTitle,
    accent: "text-amber-400",
    onBack: handleBack,
    icon: marketSection ? React.createElement("span", {
      "aria-hidden": "true"
    }, sectionMeta[marketSection].emoji) : null
  }), marketSection !== 'event' && assistantBubbleEl, !marketSection && React.createElement(PlaceHero, {
    src: "images/home/market-scene.webp",
    pos: "50% 42%",
    className: "short w-full max-w-md mx-auto",
    "data-market-hero": true
  }), !marketSection && (() => {
    const shops = [{
      key: 'breeder',
      label: 'ブリーダーP交換所',
      short: 'ブリーダーP',
      sub: `所持 ${compactCount(breederPoints)}`
    }, {
      key: 'exchange',
      label: 'アイテム交換所',
      short: 'アイテム交換',
      sub: `プシュケー ${compactCount(ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID))}`
    }, {
      key: 'event',
      label: 'ビートP交換所',
      short: 'ビートP',
      sub: `所持 ${compactCount(safeEventPoints)}`
    }, ...(cardShop ? [{
      key: 'card',
      label: 'MFバトルカード',
      short: 'MFバトルカード',
      sub: `ビートP ${compactCount(cardShop.point)}`
    }] : [])];
    const tile = (x, shape, pic = null) => React.createElement(PlaceTile, {
      key: x.key,
      tone: "wood",
      shape: shape,
      pic: pic,
      label: x.short,
      sub: x.sub,
      "aria-label": x.label,
      "data-market-section": x.key,
      onClick: () => setMarketSection(x.key)
    });
    return React.createElement("div", {
      "data-market-top": true,
      className: `w-full max-w-md mx-auto ${SCREEN_LIST_CLASS} flex-initial`
    }, React.createElement("div", {
      "data-market-top-list": true
    }, React.createElement(PlaceRow, {
      cols: 1
    }, tile({
      key: 'diamond',
      label: 'ダイヤショップ',
      short: 'ダイヤショップ',
      sub: `所持 ${compactCount(gold)}`
    }, 'big', React.createElement("span", {
      "aria-hidden": "true",
      style: {
        fontSize: 'clamp(26px,9vw,34px)',
        lineHeight: 1
      }
    }, MARKET_CURRENCY_META.diamond.emoji))), React.createElement(PlaceRow, {
      cols: shops.length <= 3 ? shops.length : 2
    }, shops.map(x => tile(x, 'small')))));
  })(), marketSection && React.createElement(React.Fragment, null, marketSection !== 'event' && balanceBarEl, marketSection === 'event' && !eventFlow && React.createElement("div", {
    className: "mb-1 w-full max-w-md mx-auto shrink-0"
  }, eventTopEl), !eventFlow && marketExchangeError && !sheet && React.createElement(MarketNotice, null, marketExchangeError)), marketSection === 'diamond' && React.createElement(React.Fragment, null, React.createElement(ScreenTabs, {
    value: activeDiamondTab,
    onChange: onSelectTab,
    items: diamondTabs.map(tab => ({
      id: tab.key,
      label: tab.label,
      color: '#0891b2'
    }))
  }), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, diamondItems.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🛒",
    lines: ['まだ商品がありません']
  }) : React.createElement(React.Fragment, null, React.createElement("div", {
    "data-market-row-grid": true,
    className: "grid grid-cols-2 gap-2 pb-4 max-[359px]:grid-cols-1 min-[900px]:grid-cols-3 [@media(orientation:landscape)_and_(max-width:760px)]:grid-cols-1"
  }, diamondItems.map(item => renderMarketItem(item, {
    row: true
  })))))), marketSection === 'breeder' && React.createElement(React.Fragment, null, renderSectionTabs('breeder'), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, breederTabItems.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🛒",
    lines: ['まだ商品がありません']
  }) : React.createElement("div", {
    className: MARKET_GRID_CLASS
  }, breederTabItems.map(item => renderMarketItem(item))))), marketSection === 'exchange' && React.createElement(React.Fragment, null, renderSectionTabs('exchange'), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, React.createElement("div", {
    className: MARKET_GRID_CLASS
  }, exchangeTab === 'psyche' && itemExchangeItems.map(item => renderMarketItem(item)), exchangeTab === 'proof' && soulRankRespecItem && renderMarketItem(soulRankRespecItem, {
    showBase: false,
    showHeroProofExchange: true
  }), exchangeTab === 'proof' && (() => {
    const shardExchange = {
      ...HERO_PROOF_ITEM,
      type: 'item',
      currency: 'heroProofShard',
      cost: HERO_PROOF_SHARD_PER_PROOF
    };
    return React.createElement(MarketProductCard, {
      item: shardExchange,
      owned: false,
      comingSoon: false,
      canBuy: shardHave >= HERO_PROOF_SHARD_PER_PROOF && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(HERO_PROOF_ITEM),
      onBuy: () => openSheet({
        item: shardExchange,
        stackable: true,
        confirm: count => onExchangeHeroProof(count)
      }),
      middle: ownedMiddle(proofHave, HERO_PROOF_ITEM)
    });
  })()))), marketSection === 'card' && cardShop && (() => {
    const tab = activeSectionTab('card');
    const cp = cardShop.point;
    return React.createElement(React.Fragment, null, renderSectionTabs('card', true), tab === 'pack' && cardShop.onExchangeCatalog && typeof CardShopGachaBand === 'function' ? React.createElement(CardShopGachaBand, {
      db: CARD_BATTLE_DATA,
      point: cp,
      gacha: cardShop.gacha,
      catalogs: cardShop.catalogs,
      collection: cardShop.collection,
      busy: busy || cardShop.busy,
      onExchangeCatalog: cardShop.onExchangeCatalog,
      onUseCatalog: cardShop.onUseCatalog
    }) : tab === 'tactics' && typeof CardTacticsBand === 'function' ? React.createElement(CardTacticsBand, {
      point: cp,
      busy: busy || cardShop.busy,
      onBuy: cardShop.onBuyTactics,
      onExchange: cardShop.onExchangeTactics
    }) : React.createElement(MarketBalanceBar, {
      balances: [{
        currency: 'cardPoint',
        value: cp
      }]
    }), React.createElement("div", {
      ref: cardListRef,
      className: SCREEN_LIST_CLASS,
      "data-card-shop": true,
      "data-card-shop-tab": tab,
      onClickCapture: e => {
        const el = e.target && e.target.closest ? e.target.closest(CARD_SHOP_ROW_ATTRS.map(k => `[${k}]`).join(',')) : null;
        const attr = el && CARD_SHOP_ROW_ATTRS.find(k => el.hasAttribute(k));
        if (attr) cardPressedRowRef.current = {
          attr,
          value: el.getAttribute(attr)
        };
      }
    }, tab === 'pack' && React.createElement(CardShopPacks, {
      db: CARD_BATTLE_DATA,
      point: cp,
      busy: busy || cardShop.busy,
      collection: cardShop.collection,
      onBuyPack: withCardShopMemo('pack', cardShop.onBuyPack)
    }), tab === 'tactics' && typeof CardTacticsShop === 'function' && React.createElement(CardTacticsShop, {
      point: cp,
      busy: busy || cardShop.busy,
      onBuy: cardShop.onBuyTactics
    }), tab === 'starter' && React.createElement(CardShopStarters, {
      db: CARD_BATTLE_DATA,
      point: cp,
      collection: cardShop.collection,
      busy: busy || cardShop.busy,
      starter: cardShop.starter,
      shop: cardShop.shop,
      onBuyStarter: withCardShopMemo('starter', cardShop.onBuyStarter)
    }), (tab === 'disc' || tab === 'assist') && React.createElement("div", {
      className: MARKET_GRID_CLASS
    }, tab === 'disc' && RHYTHM_EVENT_POINT_SHOP_DISC_OFFERS.map(offer => {
      const disc = BREEDER_MARKET_ITEMS.find(item => item.id === offer.monsterId && item.type === 'disc');
      const mon = ALL_PLAYER_MONSTERS[offer.monsterId] || null;
      const item = {
        id: offer.id,
        name: offer.name,
        emoji: '💿',
        icon: disc?.icon,
        type: 'disc',
        currency: 'cardPoint',
        cost: offer.cost
      };
      const soon = offer.available === false;
      const owned = isItemOwned({
        id: offer.monsterId,
        type: 'disc'
      });
      return React.createElement(MarketProductCard, {
        key: offer.id,
        dataAttrs: {
          'data-card-shop-disc': offer.id
        },
        item: item,
        owned: owned,
        comingSoon: soon,
        canBuy: !soon && !owned && cp >= offer.cost && !busy,
        disabled: purchaseProcessing,
        onZoom: () => onZoomIcon(disc || item),
        onBuy: () => openSheet({
          item,
          confirm: () => cardShop.onExchange(offer),
          rebirth: {
            monsterId: offer.monsterId,
            discIcon: disc?.icon || item.icon
          }
        }),
        detail: mon,
        onDetail: () => mon && onOpenDetail(disc || item, mon, null)
      });
    }), tab === 'assist' && RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS.map(offer => {
      const card = BREEDER_MARKET_ITEMS.find(item => item.id === offer.cardId && item.type === 'assist');
      const teaching = TEACHING_CARDS.find(t => t.id === offer.cardId) || null;
      const item = {
        id: offer.id,
        name: offer.name,
        emoji: '🃏',
        icon: card?.icon,
        type: 'assist',
        currency: 'cardPoint',
        cost: offer.cost
      };
      const owned = isItemOwned({
        id: offer.cardId,
        type: 'assist'
      });
      return React.createElement(MarketProductCard, {
        key: offer.id,
        dataAttrs: {
          'data-card-shop-assist': offer.id
        },
        ribbon: marketPartnerRibbon(offer.cardId),
        item: item,
        owned: owned,
        comingSoon: false,
        canBuy: !owned && cp >= offer.cost && !busy,
        disabled: purchaseProcessing,
        onZoom: () => onZoomIcon(card ? {
          ...card,
          name: offer.name
        } : item),
        onBuy: () => openSheet({
          item,
          confirm: () => cardShop.onExchange(offer)
        }),
        detail: teaching,
        onDetail: () => teaching && onOpenDetail(card || item, null, teaching)
      });
    }))));
  })(), marketSection === 'event' && React.createElement(React.Fragment, null, !eventFlow && renderSectionTabs('event', true), React.createElement("div", {
    ref: eventListRef,
    className: `${SCREEN_LIST_CLASS} relative`,
    "data-market-event-flow": eventFlow ? '' : undefined
  }, eventFlow && React.createElement(React.Fragment, null, eventTopEl, marketExchangeError && !sheet && React.createElement(MarketNotice, null, marketExchangeError), React.createElement("div", {
    ref: eventTabsRef,
    "aria-hidden": "true",
    className: "h-0"
  }), React.createElement("div", {
    "data-market-event-tabs-sticky": true,
    className: "sticky top-0 z-10 pt-1",
    style: {
      background: 'var(--mh-bg, #0b1020)'
    }
  }, renderSectionTabs('event', true))), (() => {
    const campaign = typeof rhythmEventPointCampaignAt === 'function' && !rhythmLimitedEventAt(Date.now()) ? rhythmEventPointCampaignAt(Date.now()) : null;
    return campaign ? React.createElement(MarketNotice, {
      tone: "info",
      "data-event-point-campaign": true
    }, jaWrap(`🎟️ ${campaign.name}中：公開曲のビートPが${campaign.boost}倍${Number(campaign.targetBoost) > 0 ? `(イベント曲は${campaign.targetBoost}倍)` : ''}${Number(campaign.loopBoost) > 0 ? `・演奏のクイック周回も${campaign.loopBoost}倍` : ''}（${rhythmEventJstText(Date.parse(campaign.displayEndAt || campaign.endAt))}まで）`)) : null;
  })(), legendPassLetterAvailable && typeof onReadLegendPassLetter === 'function' && (eventTab === 'item' || eventTab === 'material') && React.createElement("button", {
    type: "button",
    "data-legend-pass-letter": true,
    onClick: onReadLegendPassLetter,
    className: "mh-button mb-2 w-full rounded-xl border border-amber-300/70 bg-amber-400/15 px-3 py-2.5 text-[13px] font-black text-amber-100 active:scale-95"
  }, "🎫 優待パスの手紙を読む"), React.createElement("div", {
    "data-event-point-shop": true,
    "data-event-point-tab": eventTab,
    className: MARKET_GRID_CLASS
  }, (eventTab === 'item' || eventTab === 'material' || eventTab === 'furniture') && eventItemOffers.map(offer => {
    const item = beatPointItemOf(offer);
    const grantText = `${offer.grantAmount.toLocaleString()}${offer.unit}`;
    const middle = offer.kind === 'diamond' ? null : ownedMiddle(ownedItemCount(ownedItems, offer.itemId), item.base ? {
      ...item.base,
      cost: offer.cost,
      currency: 'beatPoint'
    } : null, {
      grantText
    });
    const passNote = offer.legendPass ? React.createElement(React.Fragment, null, React.createElement("span", {
      "data-legend-pass-ribbon": true,
      className: "whitespace-nowrap rounded-full bg-amber-400 px-1.5 text-[9px] font-black leading-[14px] text-slate-900"
    }, "優待パス還元"), React.createElement("span", {
      "data-legend-pass-offer": true,
      className: "whitespace-nowrap text-[9px] font-bold text-slate-400 line-through tabular-nums"
    }, offer.baseCost.toLocaleString(), "P→", offer.baseGrantAmount.toLocaleString(), offer.unit), React.createElement("span", {
      className: "whitespace-nowrap text-[10px] max-[359px]:text-[9px] font-black text-amber-200 tabular-nums"
    }, offer.cost.toLocaleString(), "P→", offer.grantAmount.toLocaleString(), offer.unit)) : null;
    const lifeNoteDef = offer.legendPass ? null : lifeNoteOf(offer);
    const lifeNote = lifeNoteDef ? React.createElement(React.Fragment, null, React.createElement("span", {
      "data-market-life-mark": true,
      className: `whitespace-nowrap rounded-full px-1.5 text-[9px] font-black leading-[14px] ${lifeNoteDef.tone === 'f' ? 'bg-emerald-200 text-emerald-950' : lifeNoteDef.tone === 'p' ? 'bg-pink-300 text-pink-950' : 'bg-amber-400 text-slate-900'}`
    }, lifeNoteDef.mark), lifeNoteDef.lines.map((t, i) => React.createElement("span", {
      key: i,
      className: `whitespace-nowrap text-[10px] max-[359px]:text-[9px] font-bold tabular-nums ${i === 1 && lifeNoteDef.tone !== 'a' ? 'text-slate-400' : 'text-amber-200'}`
    }, t))) : null;
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-offer': offer.id,
        ...(/^peer_/.test(String(offer.itemId || '')) ? {
          'data-event-point-life-gift': offer.itemId
        } : {})
      },
      item: item,
      owned: false,
      comingSoon: false,
      noteSlot: noteSlotOn,
      note: passNote || lifeNote,
      canBuy: safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        stackable: true,
        countUnit: '回',
        grantAmount: offer.grantAmount,
        grantUnit: offer.unit,
        confirm: count => onExchangeEventPoints ? onExchangeEventPoints(offer, count) : false
      }),
      middle: middle
    });
  }), eventTab === 'disc' && RHYTHM_EVENT_POINT_SHOP_DISC_OFFERS.map(offer => {
    const disc = BREEDER_MARKET_ITEMS.find(item => item.id === offer.monsterId && item.type === 'disc');
    const mon = ALL_PLAYER_MONSTERS[offer.monsterId] || null;
    const item = {
      id: offer.id,
      name: offer.name,
      emoji: '💿',
      icon: disc?.icon,
      type: 'disc',
      currency: 'beatPoint',
      cost: offer.cost
    };
    const soon = offer.available === false;
    const owned = isItemOwned({
      id: offer.monsterId,
      type: 'disc'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-disc': offer.id
      },
      item: item,
      owned: owned,
      comingSoon: soon,
      canBuy: !soon && !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(disc || item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false,
        rebirth: {
          monsterId: offer.monsterId,
          discIcon: disc?.icon || item.icon
        }
      }),
      detail: mon,
      onDetail: () => mon && onOpenDetail(disc || item, mon, null)
    });
  }), eventTab === 'assist' && RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS.map(offer => {
    const card = BREEDER_MARKET_ITEMS.find(item => item.id === offer.cardId && item.type === 'assist');
    const teaching = TEACHING_CARDS.find(t => t.id === offer.cardId) || null;
    const item = {
      id: offer.id,
      name: offer.name,
      emoji: '🃏',
      icon: card?.icon,
      type: 'assist',
      currency: 'beatPoint',
      cost: offer.cost
    };
    const owned = isItemOwned({
      id: offer.cardId,
      type: 'assist'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-assist': offer.id
      },
      ribbon: marketPartnerRibbon(offer.cardId),
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(card ? {
        ...card,
        name: offer.name
      } : item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      detail: teaching,
      onDetail: () => teaching && onOpenDetail(card || item, null, teaching)
    });
  }), eventTab === 'song' && React.createElement(RhythmSongShopList, {
    points: safeEventPoints,
    busy: busy,
    disabled: purchaseProcessing,
    openSheet: openSheet,
    onExchange: onExchangeEventPoints,
    onZoomIcon: onZoomIcon
  }), eventTab === 'monsuc' && typeof MonsucShopList === 'function' && React.createElement(MonsucShopList, {
    points: safeEventPoints,
    busy: busy,
    disabled: purchaseProcessing,
    openSheet: openSheet,
    onExchange: onExchangeEventPoints
  }), eventTab === 'stamp' && React.createElement(MultiStampShopList, {
    points: safeEventPoints,
    busy: busy,
    disabled: purchaseProcessing,
    openSheet: openSheet,
    onExchange: onExchangeEventPoints,
    onZoomIcon: onZoomIcon
  }), eventTab === 'costume' && RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS.filter(offer => offer.available !== false).map(offer => {
    const costume = assistantCostumeById(offer.costumeId);
    const who = assistantById(offer.assistantId);
    const item = {
      id: offer.costumeId,
      name: offer.name,
      emoji: '👗',
      icon: costume?.icon,
      type: 'costume',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: `${who?.name || ''}の着替え。${costume?.desc || ''}`
    };
    const owned = isItemOwned({
      id: offer.costumeId,
      type: 'costume'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-costume': offer.id
      },
      previewIcon: previewIcon,
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      middle: item.desc ? React.createElement(MarketDetailChip, {
        label: `${offer.name}の説明を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : null
    });
  }), eventTab === 'icon' && RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS.filter(offer => offer.available !== false).map(offer => {
    const members = offer.memberIds.map(id => BREEDER_MARKET_ITEMS.find(m => m.id === id)).filter(Boolean);
    const item = {
      ...members[0],
      name: offer.name,
      groupMembers: members,
      groupId: offer.groupId,
      type: 'icon',
      currency: 'beatPoint',
      cost: offer.cost
    };
    const owned = isItemOwned({
      id: members[0]?.id,
      type: 'icon'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-icon': offer.id
      },
      previewIcon: previewIcon,
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      middle: React.createElement(MarketDetailChip, {
        label: `${item.name}の中身を見る`,
        onClick: () => onOpenItemDetail(item)
      })
    });
  }), eventTab === 'frame' && RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS.map(offer => {
    const frame = profileFrameById(offer.frameId);
    const item = {
      id: offer.frameId,
      name: offer.name,
      emoji: '🖼️',
      type: 'frame',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: frame?.desc || ''
    };
    const owned = isItemOwned({
      id: offer.frameId,
      type: 'frame'
    });
    const frameCondition = frameConditionOf ? frameConditionOf(offer.frameId, 'beatPoint') : null;
    const frameLocked = !!frameCondition && !frameCondition.met && !owned;
    const detailItem = frameCondition ? {
      ...item,
      frameCondition
    } : item;
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-frame': offer.id
      },
      previewIcon: previewIcon,
      item: item,
      owned: owned,
      comingSoon: frameLocked,
      comingSoonLabel: frameLocked ? profileFrameConditionShort(frame, 'beatPoint') || '条件を達成すると買えます' : undefined,
      canBuy: !owned && !frameLocked && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      middle: item.desc || frameCondition ? React.createElement(MarketDetailChip, {
        label: `${offer.name}の説明を見る`,
        onClick: () => onOpenItemDetail(detailItem)
      }) : null
    });
  }), eventTab === 'disc' && RHYTHM_EVENT_POINT_SHOP_COMING_SOON.map(offer => {
    const disc = BREEDER_MARKET_ITEMS.find(item => item.id === offer.monsterId && item.type === 'disc');
    const item = {
      id: offer.id,
      name: offer.name,
      emoji: '💿',
      icon: disc?.icon,
      type: 'disc',
      currency: 'beatPoint',
      cost: offer.cost
    };
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-coming-soon': offer.id
      },
      item: item,
      comingSoon: true,
      comingSoonLabel: "先行公開予定",
      onZoom: () => onZoomIcon(disc || item),
      detail: disc && onOpenUpcomingDetail ? disc : null,
      onDetail: () => disc && onOpenUpcomingDetail && onOpenUpcomingDetail(disc)
    });
  })))), sheet && React.createElement(MarketPurchaseSheet, {
    item: sheet.item,
    balance: balanceOf(marketCurrencyOf(sheet.item)),
    stackable: !!sheet.stackable,
    countUnit: sheet.countUnit || '個',
    grantAmount: sheet.grantAmount || 0,
    grantUnit: sheet.grantUnit || '',
    quantity: sheetQuantity,
    onQuantity: setSheetQuantity,
    pending: sheetPending || purchaseProcessing,
    error: marketExchangeError,
    onConfirm: confirmSheet,
    onCancel: closeSheet
  }), rebirth && React.createElement(DiscRebirthFx, {
    mon: ALL_PLAYER_MONSTERS[rebirth.monsterId],
    discIcon: rebirth.discIcon,
    onClose: () => setRebirth(null)
  }));
}
