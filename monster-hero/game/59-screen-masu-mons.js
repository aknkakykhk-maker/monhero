function MasuMonsScreen({
  masuMons,
  monsterDisplayFlags,
  unifiedMonsterEntriesSingleType,
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  renderMonsterCardBody,
  renderMonsterSortFilterBar,
  onBack,
  onOpenDetail
}) {
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "マスモン一覧",
    accent: "text-pink-400",
    note: "バトル",
    onBack: onBack,
    backLabel: "M/B管理"
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "masuList",
    compact: true
  })), React.createElement(MbBand, {
    plate: React.createElement(React.Fragment, null, React.createElement("span", null, "マスモン ", React.createElement("b", null, masuMons.length), "体"), React.createElement("span", null, "編成は同じ種1体まで"))
  }), renderMonsterSortFilterBar({
    singleType: true
  }), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, (() => {
    const entries = unifiedMonsterEntriesSingleType.filter(e => e.type === 'masu');
    if (entries.length === 0) return (React.createElement("div", {
        className: "flex min-h-full flex-col justify-center"
      }, React.createElement(ScreenEmpty, {
        emoji: React.createElement("img", {
          src: "images/monster-icons/face/mocchi.png",
          alt: "",
          draggable: false,
          className: "mx-auto block rounded-full border-2 border-white/15 bg-slate-800/60 opacity-70",
          style: {
            width: 'clamp(72px,calc(var(--mh-vh, 100svh) - 540px),300px)',
            height: 'clamp(72px,calc(var(--mh-vh, 100svh) - 540px),300px)',
            objectFit: 'cover'
          }
        }),
        lines: masuMons.length === 0 ? ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。'] : ['表示設定で対象が全てオフになっています。']
      }))
    );
    const anyActive = monsterDisplayFlags.active && entries.some(e => e.active);
    return React.createElement("div", {
      className: "grid grid-cols-3 gap-2 pb-4"
    }, entries.map(e => {
      const masu = e.masu,
        base = e.base;
      return React.createElement("button", {
        key: e.key,
        type: "button",
        onClick: () => onOpenDetail(masu),
        style: MONSTER_CARD_STYLE,
        className: `${MB_CARD_CLASS} is-tap is-masu`
      }, renderMonsterCardBody({
        masu,
        base,
        nameBand: true,
        listEntry: e,
        big: true,
        status: anyActive ? React.createElement("span", {
          className: `text-[11px] font-black leading-none ${e.active ? 'text-indigo-200' : 'invisible'}`
        }, "編成中") : null
      }));
    }));
  })()));
}
const ASSISTANT_PARTNER_FX_CSS = `
@keyframes mhPartnerGlow{0%{transform:scale(.92);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes mhPartnerFill{0%{width:70%}100%{width:100%}}
@keyframes mhPartnerSpin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}
@keyframes mhPartnerRise{0%{transform:translateY(18px);opacity:0}100%{transform:translateY(0);opacity:1}}
@keyframes mhPartnerSil{0%{filter:brightness(0) drop-shadow(0 0 22px var(--mh-pc));opacity:0;transform:scale(.9)}100%{filter:brightness(0) drop-shadow(0 0 22px var(--mh-pc));opacity:1;transform:scale(1)}}
.mh-partner-rays{position:absolute;inset:-60%;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,.12) 0 6deg,transparent 6deg 18deg);animation:mhPartnerSpin 18s linear infinite}
@media (prefers-reduced-motion: reduce){.mh-partner-rays{animation:none}}
`;
function AssistantPartnerUnlockFx({
  who,
  cardName = '',
  need = 40,
  line = '',
  effects = [],
  onChoose,
  onLater
}) {
  const reduce = (() => {
    try {
      return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      return false;
    }
  })();
  const [step, setStep] = useState(reduce ? 2 : 0);
  const advance = from => () => setStep(s => s === from ? from + 1 : s);
  if (!who) return null;
  const accent = who.accent || '#38bdf8';
  const name = who.name || '';
  const next = () => setStep(s => s < 2 ? 2 : s === 2 ? 3 : s);
  const stand = expr => typeof assistantFullImage === 'function' ? assistantFullImage(who, expr) : '';
  const face = typeof assistantFaceImage === 'function' ? assistantFaceImage(who, 'normal') : '';
  return React.createElement("div", {
    "data-assistant-partner-fx": who.id,
    "data-step": step,
    onClick: step < 3 ? next : undefined,
    className: "fixed inset-0 overflow-hidden select-none",
    style: {
      zIndex: 90500,
      backgroundColor: '#05060f',
      '--mh-pc': accent
    }
  }, React.createElement("style", null, ASSISTANT_PARTNER_FX_CSS), step >= 1 && step <= 2 && React.createElement("div", {
    className: "mh-partner-rays",
    "aria-hidden": "true"
  }), React.createElement("div", {
    "aria-hidden": "true",
    className: "absolute inset-0",
    style: {
      background: `radial-gradient(circle at 50% 45%, ${accent} 0, transparent 58%)`,
      opacity: step === 1 ? .9 : step === 3 ? .35 : .55
    }
  }), React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center",
    style: {
      padding: 'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))'
    }
  }, step === 0 && React.createElement("div", {
    className: "flex flex-col landscape:flex-row items-center gap-6",
    style: {
      animation: 'mhPartnerGlow .8s ease-out'
    },
    onAnimationEnd: e => {
      if (e.target === e.currentTarget) advance(0)();
    }
  }, React.createElement("div", {
    className: "w-[150px] h-[210px] rounded-2xl flex flex-col items-center justify-center gap-2",
    style: {
      background: 'linear-gradient(160deg,#1e3a8a,#0f172a)',
      border: `3px solid ${accent}`,
      boxShadow: `0 0 30px ${accent}`
    }
  }, React.createElement("img", {
    src: face,
    alt: "",
    className: "w-[92px] h-[92px] rounded-full object-cover border-[3px] border-white"
  }), React.createElement("b", {
    className: "text-[13px] font-black text-white text-center px-2"
  }, cardName)), React.createElement("div", {
    className: "text-center"
  }, React.createElement("div", {
    className: "text-[34px] font-black tabular-nums",
    style: {
      color: '#fde047',
      textShadow: '0 0 14px #facc15'
    }
  }, need, " / ", need), React.createElement("div", {
    className: "w-[220px] h-2.5 rounded-full bg-slate-800 overflow-hidden mx-auto my-1.5"
  }, React.createElement("div", {
    className: "h-full rounded-full",
    style: {
      background: 'linear-gradient(90deg,#38bdf8,#fde047)',
      animation: 'mhPartnerFill .7s ease-out forwards'
    }
  })), React.createElement("div", {
    className: "text-[12px] text-slate-300"
  }, "モンヒロバトルで使った回数"))), step === 1 && React.createElement("img", {
    src: stand('normal'),
    alt: "",
    className: "h-[72%] max-w-[85%] object-contain",
    style: {
      animation: 'mhPartnerSil .8s ease-out forwards'
    },
    onAnimationEnd: advance(1)
  }), step === 2 && React.createElement("div", {
    className: "flex flex-col landscape:flex-row items-center justify-center gap-2 landscape:gap-6 w-full h-full"
  }, React.createElement("img", {
    src: stand('happy'),
    alt: "",
    className: "object-contain max-h-[56%] landscape:max-h-[92%] max-w-[90%] landscape:max-w-[45%] min-h-0",
    style: {
      animation: 'mhPartnerRise .5s ease-out',
      filter: 'drop-shadow(0 0 18px rgba(255,255,255,.35))'
    }
  }), React.createElement("div", {
    className: "max-w-[360px] landscape:max-w-[420px] w-full",
    style: {
      animation: 'mhPartnerRise .6s ease-out'
    }
  }, React.createElement("div", {
    className: "text-[12px] font-black text-center",
    style: {
      color: '#fde047',
      letterSpacing: '.25em'
    }
  }, "NEW PARTNER"), React.createElement("div", {
    className: "text-[24px] font-black text-white text-center whitespace-nowrap my-1"
  }, name, "が助手になりました！"), React.createElement("div", {
    "data-assistant-partner-line": true,
    className: "rounded-2xl px-3 py-2.5 text-[13px] leading-relaxed text-slate-100",
    style: {
      background: 'rgba(15,23,42,.9)',
      border: `2px solid ${accent}`
    }
  }, React.createElement("b", {
    style: {
      color: accent
    }
  }, name), "「", line, "」"), React.createElement("div", {
    className: "text-[11px] text-slate-400 text-center mt-2"
  }, "画面を押して次へ"))), step === 3 && React.createElement("div", {
    className: "flex flex-col landscape:flex-row items-center justify-center gap-3 landscape:gap-6 w-full h-full",
    style: {
      animation: 'mhPartnerRise .4s ease-out'
    }
  }, React.createElement("img", {
    src: stand('wink'),
    alt: "",
    className: "object-contain max-h-[38%] landscape:max-h-[90%] max-w-[80%] landscape:max-w-[40%] min-h-0",
    style: {
      filter: 'drop-shadow(0 0 18px rgba(255,255,255,.35))'
    }
  }), React.createElement("div", {
    className: "w-full max-w-[380px] landscape:max-w-[420px]"
  }, React.createElement("div", {
    className: "text-[19px] font-black text-white text-center mb-2"
  }, name, "とできるようになったこと"), React.createElement("div", {
    className: "flex flex-col gap-1.5"
  }, effects.map(e => React.createElement("div", {
    key: e,
    className: "flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[12.5px] font-bold text-slate-100 border border-slate-700",
    style: {
      background: 'rgba(15,23,42,.8)'
    }
  }, React.createElement("b", {
    className: "text-green-400"
  }, "✓"), e))), React.createElement("div", {
    className: "flex gap-2 mt-3"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-partner-choose": true,
    onClick: onChoose,
    className: "flex-[1.3] min-h-[46px] rounded-2xl font-black text-[14px] text-white active:scale-[.98]",
    style: {
      background: 'linear-gradient(#ec4899,#be185d)'
    }
  }, name, "を助手にする"), React.createElement("button", {
    type: "button",
    "data-assistant-partner-later": true,
    onClick: onLater,
    className: "flex-1 min-h-[46px] rounded-2xl font-black text-[14px] text-slate-300 bg-slate-800 border border-slate-600 active:scale-[.98]"
  }, "あとで")), React.createElement("div", {
    className: "text-[11px] text-slate-400 text-center mt-1.5"
  }, "あとでも、HOME の助手アイコンからいつでも変えられます")))));
}
function MasuRegenerationScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  onBackToTemple,
  onSelectBase,
  renderMonsterCardBody,
  unlockedMonsterIds
}) {
  const unlocked = Object.values(ALL_PLAYER_MONSTERS).filter(m => unlockedMonsterIds.includes(m.id));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ベースモンを選ぶ",
    accent: "text-violet-300",
    onBack: onBackToTemple,
    backLabel: "神殿へ戻る",
    right: unlocked.length ? React.createElement("span", {
      className: "text-[11px] font-black text-slate-300"
    }, unlocked.length, "体") : null
  }), React.createElement(TempleBand, null), React.createElement("div", {
    className: `w-full max-w-md mx-auto ${SCREEN_LIST_CLASS}`
  }, unlocked.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🥚",
    lines: ['再生できるベースモンがいません。', 'モンスターを手に入れると選べるようになります。']
  }) : React.createElement("div", {
    className: "grid grid-cols-3 gap-2 pb-3"
  }, unlocked.map(base => React.createElement(PlaceCard, {
    key: base.id,
    tone: "stone",
    onClick: () => onSelectBase(base.id),
    "aria-label": `${base.name}の再生詳細を見る`,
    "data-regen-base": base.id,
    art: base.imgUrl || base.iconUrl ? React.createElement("img", {
      src: base.imgUrl || base.iconUrl,
      alt: "",
      draggable: false,
      decoding: "async"
    }) : React.createElement("span", {
      className: "flex h-full items-center justify-center text-3xl"
    }, base.emoji),
    label: base.name,
    sub: React.createElement(React.Fragment, null, "総合力 ", React.createElement("b", null, monsterPowerOf(base).toLocaleString()))
  })))));
}
function MasuRegenerationDetailScreen({
  executeMasuRegeneration,
  gold,
  onBackToBaseSelect,
  regenerationProcessing,
  regenerationSelectedId,
  regenerationUsed,
  renderDetailSectionLabel,
  renderMonsterDetailInfo
}) {
  const cost = regenerationUsed ? REGENERATION_COST : 0;
  const selectedBase = regenerationSelectedId ? ALL_PLAYER_MONSTERS[regenerationSelectedId] : null;
  if (!selectedBase) return null;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "再生詳細",
    accent: "text-violet-300",
    onBack: onBackToBaseSelect,
    backLabel: "ベースモン選択へ戻る",
    disabled: regenerationProcessing
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-3`
  }, React.createElement(PlaceHero, {
    src: TEMPLE_ALTAR_SRC,
    pos: "50% 70%",
    className: "stage w-full max-w-md mx-auto",
    "data-temple-hero": true
  }, React.createElement("img", {
    className: "mhp-hero-mon",
    src: selectedBase.imgUrl || selectedBase.iconUrl,
    alt: selectedBase.name,
    draggable: false
  }), React.createElement("div", {
    className: "mhp-hero-plate"
  }, React.createElement("b", null, selectedBase.name))), React.createElement("section", {
    className: "space-y-2",
    "aria-label": `${selectedBase.name}の基礎性能`
  }, renderDetailSectionLabel('ベースモンの性能', '再生前の正式な基礎値です'), renderMonsterDetailInfo(selectedBase))), React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} w-full max-w-md mx-auto space-y-2`
  }, React.createElement("section", {
    "data-quick-avoid": true,
    className: "mhp-plate-row",
    "aria-label": "再生に必要な情報"
  }, React.createElement("span", null, "必要ダイヤ ", React.createElement("b", {
    className: gold >= cost ? '' : 'is-short'
  }, cost === 0 ? '初回無料' : cost.toLocaleString())), React.createElement("span", null, "所持 ", React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", null, gold.toLocaleString()))), React.createElement(PlateButton, {
    wide: true,
    disabled: gold < cost || regenerationProcessing,
    onClick: executeMasuRegeneration,
    className: "w-full"
  }, regenerationProcessing ? '再生中…' : gold < cost ? 'ダイヤが不足しています' : `${selectedBase.name}を再生する`)));
}
function MasuDonationScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  donationError,
  donationProcessing,
  donationSelectedIds,
  donationSortDir,
  donationSortKey,
  draftMonsterRoster,
  gold,
  masuMons,
  monsterRosterIds,
  onLeaveDonation,
  renderMonsterCardBody,
  setDonationConfirmOpen,
  setDonationError,
  setDonationSelectedIds,
  setDonationSortDir,
  setDonationSortKey,
  unlockedMonsterIds,
  lockedMasuIds = []
}) {
  const options = [{
    key: 'bondXp',
    label: '絆経験値'
  }, {
    key: 'bond',
    label: '絆レベル'
  }, {
    key: 'power',
    label: '総合力'
  }, {
    key: 'name',
    label: '名前'
  }, {
    key: 'lineage',
    label: '血統'
  }, {
    key: 'newest',
    label: '新しい順'
  }, {
    key: 'active',
    label: '編成中'
  }];
  const donationArgs = {
    masuMons,
    gold,
    monsterRosterIds,
    draftMonsterRoster,
    unlockedMonsterIds,
    validBaseIds: Object.keys(ALL_PLAYER_MONSTERS),
    requiredCount: STARTER_MONSTER_IDS.length,
    lockedIds: lockedMasuIds
  };
  const selectedSet = new Set(donationSelectedIds.map(String));
  const selectedResult = donationSelectedIds.length ? buildMasuDonations({
    ...donationArgs,
    targetIds: donationSelectedIds
  }) : null;
  const selectedDiamonds = selectedResult?.ok ? selectedResult.diamonds : donationSelectedIds.reduce((sum, id) => sum + donationDiamondValue(masuMons.find(m => String(m.id) === String(id))?.bondXp), 0);
  const selectedPsyche = selectedResult?.ok ? selectedResult.psyche : donationSelectedIds.reduce((sum, id) => {
    const m = masuMons.find(x => String(x.id) === String(id));
    return sum + (m ? donationPsycheValue(m) : 0);
  }, 0);
  const sorted = sortDonationMasuMons(masuMons, donationSortKey, donationSortDir, monsterRosterIds);
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "寄付",
    accent: "text-violet-300",
    onBack: onLeaveDonation,
    backLabel: "神殿へ戻る",
    disabled: donationProcessing
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "donation",
    compact: true,
    collapseKey: "temple:donation"
  })), React.createElement(TempleBand, {
    plate: React.createElement("span", null, "もらえる", React.createElement(Gem, {
      size: 12,
      "aria-hidden": "true"
    }), "ダイヤ = 絆経験値の累計")
  }), React.createElement("div", {
    className: "shrink-0"
  }, React.createElement("div", {
    className: "flex items-center gap-1.5 mb-2 shrink-0 overflow-x-auto mh-scroll pb-0.5",
    role: "group",
    "aria-label": "寄付一覧の並べ替え",
    style: {
      WebkitMaskImage: 'linear-gradient(to right,#000 calc(100% - 18px),transparent)',
      maskImage: 'linear-gradient(to right,#000 calc(100% - 18px),transparent)'
    }
  }, React.createElement("span", {
    className: "shrink-0 text-[10px] font-black text-slate-400"
  }, "並べ替え"), options.map(o => {
    const active = donationSortKey === o.key;
    const direction = donationSortDir === 'asc' ? '低い順' : '高い順';
    const activeLabel = o.key === 'power' ? `${o.label}：${direction}` : `${o.label}${donationSortDir === 'asc' ? ' ▲' : ' ▼'}`;
    return React.createElement("button", {
      key: o.key,
      onClick: () => {
        if (active) setDonationSortDir(d => d === 'asc' ? 'desc' : 'asc');else {
          setDonationSortKey(o.key);
          setDonationSortDir(o.key === 'name' || o.key === 'lineage' ? 'asc' : 'desc');
        }
      },
      "aria-pressed": active,
      "aria-label": o.key === 'power' ? active ? `総合力を${direction}で表示中。押すと${donationSortDir === 'asc' ? '高い順' : '低い順'}に変更` : '総合力を高い順に並べ替え' : undefined,
      className: `shrink-0 min-h-[44px] px-3 max-[359px]:px-2 rounded-xl text-[11px] leading-tight font-black border whitespace-nowrap active:scale-95 ${active ? 'border-amber-300/70 bg-amber-500/25 text-amber-100' : 'bg-slate-900 border-white/10 text-slate-300'}`
    }, active ? activeLabel : o.label);
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 w-3"
  }))), donationError && React.createElement("div", {
    className: "shrink-0 mb-2 rounded-xl border border-amber-500/60 bg-amber-950/40 p-2 text-[10px] font-bold text-amber-200"
  }, React.createElement(AlertCircle, {
    size: 12,
    className: "inline mr-1"
  }), donationError), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, masuMons.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "💎",
    lines: ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。']
  }) : React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5 pb-3"
  }, sorted.map(masu => {
    const base = ALL_PLAYER_MONSTERS[masu.baseId];
    if (!base) return null;
    const diamonds = donationDiamondValue(masu.bondXp);
    const lvl = masuBondLevelInfo(masu);
    const active = monsterRosterIds.includes(`masu:${masu.id}`);
    const selected = selectedSet.has(String(masu.id));
    const trial = selected ? {
      ok: true
    } : buildMasuDonations({
      ...donationArgs,
      targetIds: [...donationSelectedIds, masu.id]
    });
    const canSelect = trial.ok;
    return React.createElement("button", {
      key: masu.id,
      disabled: donationProcessing || !selected && !canSelect,
      "aria-pressed": selected,
      onClick: () => {
        setDonationError('');
        setDonationSelectedIds(ids => selected ? ids.filter(id => String(id) !== String(masu.id)) : [...ids, masu.id]);
      },
      style: MONSTER_CARD_STYLE,
      className: `${MONSTER_CARD_CLASS} ${TEMPLE_CARD_CLASS} disabled:opacity-35`
    }, renderMonsterCardBody({
      masu,
      base,
      badge: React.createElement(React.Fragment, null, active && React.createElement("span", {
        className: "absolute -top-1 -left-1 z-10 rounded-full bg-pink-600/95 px-1 text-[10px] font-black leading-4 text-white"
      }, "編成中"), selected && React.createElement("span", {
        className: "absolute -top-1 -right-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 font-black text-slate-950"
      }, "✓")),
      sub: React.createElement("span", {
        className: "flex items-center gap-0.5 text-[10px] font-black text-amber-300"
      }, React.createElement(Gem, {
        size: 8
      }), diamonds.toLocaleString()),
      status: !canSelect && !selected ? isMasuLocked(lockedMasuIds, masu.id) ? React.createElement("span", {
        className: "text-[10px] font-black leading-tight text-amber-200"
      }, "🔒 お気に入り") : React.createElement("span", {
        className: "text-[10px] font-black leading-tight text-red-300"
      }, "編成を維持できません") : null
    }));
  }))), React.createElement("div", {
    "data-donation-footer": true,
    className: "shrink-0 mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950 px-3 py-2"
  }, React.createElement("div", {
    className: "min-w-0 flex-1 flex flex-col gap-0.5 text-[10px] font-black leading-tight"
  }, React.createElement("span", {
    className: "text-violet-200"
  }, "選択数：", React.createElement("b", {
    className: "text-white text-sm"
  }, donationSelectedIds.length, "体")), React.createElement("span", {
    className: "text-amber-300"
  }, "合計 ", React.createElement(Gem, {
    size: 11,
    className: "inline"
  }), " ", selectedDiamonds.toLocaleString(), " ・ ", React.createElement("span", {
    "aria-label": "虹のプシュケー"
  }, "🌈"), "×", selectedPsyche)), React.createElement(PlateButton, {
    disabled: !donationSelectedIds.length || donationProcessing || !selectedResult?.ok,
    onClick: () => setDonationConfirmOpen(true),
    className: "shrink-0"
  }, "寄付する ▶")));
}
function MasuDonationConfirm({
  donationProcessing,
  donationSelectedIds,
  draftMonsterRoster,
  executeMasuDonation,
  gold,
  masuMons,
  monsterRosterIds,
  setDonationConfirmOpen,
  unlockedMonsterIds
}) {
  const selected = donationSelectedIds.map(id => masuMons.find(m => String(m.id) === String(id))).filter(Boolean);
  const result = buildMasuDonations({
    masuMons,
    targetIds: donationSelectedIds,
    gold,
    monsterRosterIds,
    draftMonsterRoster,
    unlockedMonsterIds,
    validBaseIds: Object.keys(ALL_PLAYER_MONSTERS),
    requiredCount: STARTER_MONSTER_IDS.length
  });
  if (!result.ok) return null;
  return React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-4",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(16px, env(safe-area-inset-top))',
      paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
      backgroundColor: 'rgba(2,6,23,.95)',
      zIndex: 32000
    },
    role: "dialog",
    "aria-modal": "true"
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-2xl border-2 border-violet-400 bg-slate-900 p-5 shadow-2xl"
  }, React.createElement("h3", {
    className: "text-lg font-black text-violet-200 text-center mb-3"
  }, "寄付の最終確認"), React.createElement("div", {
    className: "flex -space-x-2 justify-center mb-3"
  }, selected.slice(0, 5).map(m => {
    const base = ALL_PLAYER_MONSTERS[m.baseId];
    return React.createElement("div", {
      key: m.id,
      className: "w-14 h-14 rounded-xl overflow-hidden border-2 border-amber-400 bg-slate-950"
    }, React.createElement(DyedMonsterImage, {
      baseId: m.baseId,
      src: masuDisplayImageUrl(base),
      alt: m.name,
      masuColors: getMasuColors(m),
      className: "w-full h-full object-contain"
    }));
  }), selected.length > 5 && React.createElement("span", {
    className: "w-14 h-14 flex items-center justify-center rounded-xl border-2 border-amber-400 bg-slate-800 font-black"
  }, "+", selected.length - 5)), React.createElement("div", {
    className: "bg-black/40 rounded-2xl p-3 space-y-1 text-[12px] mb-3"
  }, React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", null, "選択数"), React.createElement("b", null, selected.length, "体")), React.createElement("div", {
    className: "flex justify-between text-amber-300"
  }, React.createElement("span", null, "獲得ダイヤ合計"), React.createElement("b", null, result.diamonds.toLocaleString())), React.createElement("div", {
    className: "flex justify-between text-fuchsia-300"
  }, React.createElement("span", null, "虹のプシュケー合計"), React.createElement("b", null, "×", result.psyche)), React.createElement("div", {
    className: "flex justify-between text-slate-300"
  }, React.createElement("span", null, "寄付後の所持ダイヤ"), React.createElement("b", null, result.nextGold.toLocaleString()))), React.createElement("div", {
    className: "bg-amber-950/40 border border-amber-500/50 text-amber-100 text-[10px] leading-relaxed rounded-xl p-3 mb-3"
  }, React.createElement(AlertCircle, {
    size: 14,
    className: "inline mr-1"
  }), "選択した全マスモンがいなくなります。この操作は取り消せません。"), React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("button", {
    onClick: () => setDonationConfirmOpen(false),
    disabled: donationProcessing,
    className: "flex-1 min-h-[48px] rounded-xl bg-slate-800 text-xs font-black text-slate-300 active:scale-95 disabled:opacity-40"
  }, "戻る"), React.createElement("button", {
    onClick: executeMasuDonation,
    disabled: donationProcessing,
    className: "flex-[2] min-h-[52px] rounded-2xl bg-gradient-to-r from-violet-600 to-amber-600 text-xs font-black text-white shadow-lg active:scale-[.98] disabled:opacity-40"
  }, donationProcessing ? '処理中…' : `${selected.length}体を寄付する`))));
}
function MasuDonationResult({
  donationResult,
  setDonationResult
}) {
  return React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-4",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(16px, env(safe-area-inset-top))',
      paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
      backgroundColor: 'rgba(2,6,23,.96)',
      zIndex: 32100
    }
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-2xl border-2 border-amber-400 bg-slate-900 p-6 text-center shadow-2xl"
  }, React.createElement(Gem, {
    size: 48,
    className: "text-amber-300 mx-auto mb-3"
  }), React.createElement("h3", {
    className: "text-xl font-black text-white mb-3"
  }, "寄付完了"), React.createElement("p", {
    className: "text-sm text-violet-200 font-bold"
  }, donationResult.count === 1 ? `${donationResult.name}を寄付しました` : `${donationResult.count}体をまとめて寄付しました`), React.createElement("p", {
    className: "text-lg text-amber-300 font-black mt-2"
  }, donationResult.diamonds.toLocaleString(), "ダイヤを受け取りました"), React.createElement("p", {
    className: "text-base text-fuchsia-300 font-black mt-1"
  }, "虹のプシュケー ×", donationResult.psyche), React.createElement("p", {
    className: "text-[11px] text-slate-300 mt-2"
  }, "所持ダイヤ ", donationResult.gold.toLocaleString()), React.createElement("button", {
    onClick: () => setDonationResult(null),
    className: "mt-5 w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-violet-600 to-amber-600 text-sm font-black text-white active:scale-[.98]"
  }, "寄付一覧へ戻る")));
}
function MasuRebirthScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  buildUnifiedMonsterEntries,
  executeMasuBreakthrough,
  getRebirthSkillChoices,
  gold,
  masuMons,
  monsterDisplayFlags,
  monsterEntryMatchesDisplayFlags,
  monsterEntryMatchesLineage,
  monsterRosterIds,
  onBackToTemple,
  ownedItems,
  rebirthError,
  rebirthProcessingRef,
  rebirthSelectedId,
  rebirthSkillKey,
  renderMonsterCardBody,
  renderMonsterSortFilterBar,
  renderScreenNote,
  setRebirthSelectedId,
  setRebirthSkillKey,
  sortMonsterEntries
}) {
  const selected = masuMons.find(m => String(m.id) === String(rebirthSelectedId));
  if (!selected) {
    const entries = sortMonsterEntries(buildUnifiedMonsterEntries([], masuMons, monsterRosterIds)).filter(e => e.type === 'masu' && monsterEntryMatchesDisplayFlags(e, monsterDisplayFlags) && monsterEntryMatchesLineage(e));
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "限界突破",
      accent: "text-violet-300",
      onBack: onBackToTemple,
      backLabel: "神殿へ戻る"
    }), React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, React.createElement(AssistantBubble, {
      scene: "rebirth",
      compact: true,
      collapseKey: "temple:rebirth"
    })), React.createElement(TempleBand, {
      plate: React.createElement("span", null, React.createElement("span", {
        "aria-hidden": "true"
      }, "🌈"), "虹のプシュケー 所持 ", React.createElement("b", null, ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID).toLocaleString()))
    }), renderScreenNote('rebirth', '虹のプシュケーで上限を伸ばす', [`30凸までは上限+${BREAKTHROUGH_LEVEL_CAP_GAIN}。31〜35凸はLv.200・230・270・330・400へ上がり、金★が虹★へ1個ずつ置き換わります。`, '虹★4で解放されるLv270→330は強化P×2、虹★5で解放されるLv330→400は×3です。', `必要な虹のプシュケーは1回目${BREAKTHROUGH_ITEM_BASE}個、以降1回ごとに+${BREAKTHROUGH_ITEM_STEP}個。チャレンジ／クイックをクリアするともらえます。`]), renderMonsterSortFilterBar({
      singleType: true
    }), React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, entries.length === 0 ? React.createElement(ScreenEmpty, {
      emoji: "🌈",
      lines: masuMons.length === 0 ? ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。'] : ['表示できるマスモンがいません。', '並べ替え・絞り込みの設定を見直してください。']
    }) : React.createElement("div", {
      className: "grid grid-cols-3 gap-2 pb-3"
    }, entries.map(({
      masu
    }) => {
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      if (!base) return null;
      const lvl = masuBondLevelInfo(masu);
      const cap = normalizeMasuProgression(masu).levelCap;
      const need = breakthroughItemCost(normalizeMasuProgression(masu).rebirthCount + 1);
      const enoughPsyche = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID) >= need;
      const can = lvl.level === cap && cap < MAX_MASU_LEVEL_CAP && enoughPsyche;
      const why = cap >= MAX_MASU_LEVEL_CAP ? '最大まで突破済み' : lvl.level < cap ? `あとLv.${cap - lvl.level}で突破` : !enoughPsyche ? `🌈あと${(need - ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID)).toLocaleString()}個` : '';
      return React.createElement("button", {
        key: masu.id,
        disabled: !can,
        "data-breakthrough-why": why || undefined,
        onClick: () => {
          setRebirthSelectedId(masu.id);
          setRebirthSkillKey(null);
        },
        style: MONSTER_CARD_STYLE,
        className: `${MONSTER_CARD_CLASS} ${TEMPLE_CARD_CLASS} disabled:opacity-60`
      }, renderMonsterCardBody({
        masu,
        base,
        status: React.createElement("span", {
          className: "block text-center leading-tight"
        }, React.createElement("span", {
          className: `text-[10px] font-black ${enoughPsyche ? 'text-fuchsia-300' : 'text-red-400'}`
        }, "🌈", need), !can && why && React.createElement("small", {
          className: "block text-[10px] font-bold text-slate-300"
        }, why), can && React.createElement("small", {
          className: "block text-[10px] font-black text-emerald-300"
        }, "突破できます"))
      }));
    }))));
  }
  const normalized = normalizeMasuProgression(selected),
    base = ALL_PLAYER_MONSTERS[selected.baseId],
    lvl = masuBondLevelInfo(selected),
    cost = masuRebirthCost(lvl.level),
    skills = getRebirthSkillChoices(selected);
  const nextCount = normalized.rebirthCount + 1,
    nextCap = normalized.rebirthCount >= BREAKTHROUGH_MAX_COUNT ? breakthroughLevelCap(nextCount) : normalized.levelCap + BREAKTHROUGH_LEVEL_CAP_GAIN;
  const psycheNeed = breakthroughItemCost(nextCount),
    psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const choiceClass = on => `${TEMPLE_CARD_CLASS} w-full min-h-[44px] rounded-xl p-3 text-left active:translate-y-px disabled:opacity-30 ${on ? 'is-on border-2' : 'border'}`;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "固有技を選ぶ",
    accent: "text-violet-300",
    onBack: () => setRebirthSelectedId(null),
    backLabel: "限界突破の一覧へ戻る",
    disabled: rebirthProcessingRef.current
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-3`
  }, React.createElement(TempleStage, {
    tall: true,
    mon: React.createElement(DyedMonsterImage, {
      baseId: selected.baseId,
      src: base?.imgUrl || base?.iconUrl,
      alt: selected.name,
      masuColors: getMasuColors(selected)
    }),
    plate: React.createElement(React.Fragment, null, React.createElement("span", null, React.createElement("b", null, selected.name)), React.createElement("span", null, "Lv.", lvl.level, " ・ 上限Lv.", normalized.levelCap, " → ", React.createElement("b", null, nextCap)), React.createElement("span", null, "強化ポイント ", React.createElement("b", null, "+", normalized.rebirthCount === 0 ? BREAKTHROUGH_FIRST_POINTS : BREAKTHROUGH_POINTS), nextCount >= 34 ? ` ・ LvUP強化ポイント×${levelUpPointMultiplier(nextCount)}` : ''))
  }), React.createElement(ScreenLead, null, "上げる固有技を1つ選ぶ(最大Lv.", MAX_UNIQUE_SKILL_LEVEL, ")"), skills.map(skill => React.createElement("button", {
    key: skill.key,
    disabled: skill.level >= MAX_UNIQUE_SKILL_LEVEL,
    onClick: () => setRebirthSkillKey(skill.key),
    "aria-pressed": rebirthSkillKey === skill.key,
    className: choiceClass(rebirthSkillKey === skill.key)
  }, React.createElement("div", {
    className: "font-black text-[13px]"
  }, skill.name), React.createElement("div", {
    className: "text-[11px] font-bold text-amber-300"
  }, "Lv.", skill.level, " → Lv.", Math.min(MAX_UNIQUE_SKILL_LEVEL, skill.level + 1)))), React.createElement("button", {
    onClick: () => setRebirthSkillKey(''),
    "aria-pressed": rebirthSkillKey === '',
    className: choiceClass(rebirthSkillKey === '')
  }, React.createElement("div", {
    className: "font-black text-[13px]"
  }, "あとで決める（ポイントとして残す）"), React.createElement("div", {
    className: "text-[11px] font-bold text-amber-300"
  }, "固有技ポイント +1（いまの所持 ", normalized.uniqueSkillPoints, "）"), React.createElement("div", {
    className: "text-[10px] font-bold text-slate-400 mt-1"
  }, "保留したポイントはマスモン詳細の「固有技強化」から使用できます"))), rebirthError && React.createElement("div", {
    className: "shrink-0 text-red-300 text-[11px] my-2"
  }, rebirthError), React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} space-y-2`
  }, React.createElement("section", {
    "data-quick-avoid": true,
    className: "mhp-plate-row",
    "aria-label": "限界突破に必要な物"
  }, React.createElement("span", null, "必要 ", React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", {
    className: gold >= cost ? '' : 'is-short'
  }, cost.toLocaleString()), " ", React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), React.createElement("b", {
    "aria-label": `必要な虹のプシュケー ${psycheNeed}`,
    className: psycheHave >= psycheNeed ? '' : 'is-short'
  }, psycheNeed.toLocaleString())), React.createElement("span", null, "所持 ", React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", null, gold.toLocaleString()), " ", React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), React.createElement("b", null, psycheHave.toLocaleString()))), React.createElement("p", {
    className: "text-center text-[10px] font-bold text-slate-400"
  }, "ダイヤ =（絆Lv.", lvl.level, "）× ", REBIRTH_COST_PER_LEVEL), React.createElement(PlateButton, {
    wide: true,
    disabled: rebirthSkillKey == null || gold < cost || ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID) < breakthroughItemCost(nextCount) || rebirthProcessingRef.current,
    onClick: executeMasuBreakthrough,
    className: "w-full"
  }, gold < cost ? 'ダイヤが足りません' : psycheHave < psycheNeed ? '虹のプシュケーが足りません' : rebirthSkillKey == null ? '固有技を選んでください' : '限界突破する')));
}
function MasuReincarnateScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  buildUnifiedMonsterEntries,
  executeMasuReincarnation,
  getRebirthSkillChoices,
  gold,
  masuMons,
  monsterDisplayFlags,
  monsterEntryMatchesDisplayFlags,
  monsterEntryMatchesLineage,
  monsterRosterIds,
  onBackToTemple,
  reincarnateError,
  reincarnateProcessingRef,
  reincarnateSelectedId,
  reincarnateSkillKey,
  renderMonsterCardBody,
  renderMonsterSortFilterBar,
  renderScreenNote,
  setReincarnateError,
  setReincarnateSelectedId,
  setReincarnateSkillKey,
  sortMonsterEntries,
  rebirthLockedMasuIds = [],
  reincarnateTimes = 1,
  setReincarnateTimes = () => {},
  executeMasuReincarnationBulk = async () => ({
    ok: false
  }),
  favoriteMasuIds = []
}) {
  const [bulkIds, setBulkIds] = React.useState([]);
  const [bulkConfirmOpen, setBulkConfirmOpen] = React.useState(false);
  const [bulkPending, setBulkPending] = React.useState(false);
  const [bulkTimes, setBulkTimes] = React.useState(1);
  const selected = masuMons.find(m => String(m.id) === String(reincarnateSelectedId));
  if (!selected) {
    const entries = sortMonsterEntries(buildUnifiedMonsterEntries([], masuMons, monsterRosterIds)).filter(e => e.type === 'masu' && monsterEntryMatchesDisplayFlags(e, monsterDisplayFlags) && monsterEntryMatchesLineage(e));
    const canReincarnate = masu => masuBondLevelInfo(masu).level >= REINCARNATE_MIN_LEVEL && !isMasuLocked(rebirthLockedMasuIds, masu.id);
    const inParty = masu => (monsterRosterIds || []).some(id => String(id) === String(masu.id));
    const eligible = entries.map(e => e.masu).filter(masu => ALL_PLAYER_MONSTERS[masu.baseId] && canReincarnate(masu));
    const eligibleIds = new Set(eligible.map(masu => String(masu.id)));
    const picked = bulkIds.filter(id => eligibleIds.has(String(id)));
    const togglePick = id => setBulkIds(prev => prev.some(x => String(x) === String(id)) ? prev.filter(x => String(x) !== String(id)) : [...prev.filter(x => eligibleIds.has(String(x))), id]);
    const isFavorite = masu => isMasuLocked(favoriteMasuIds, masu.id);
    const pickAll = () => setBulkIds(eligible.filter(masu => !inParty(masu) && !isFavorite(masu)).map(masu => masu.id));
    const preview = picked.length ? buildMasuReincarnationMulti({
      masuMons,
      ids: picked,
      gold,
      lockedIds: rebirthLockedMasuIds,
      times: bulkTimes
    }) : null;
    const maxPreview = picked.length ? buildMasuReincarnationMulti({
      masuMons,
      ids: picked,
      gold,
      lockedIds: rebirthLockedMasuIds,
      times: 'max'
    }) : null;
    const timesMax = Math.max(1, ...(maxPreview?.done || []).map(d => d.count));
    const timesNum = bulkTimes === 'max' ? timesMax : Math.min(Math.max(1, bulkTimes), timesMax);
    const setTimes = n => setBulkTimes(Math.min(timesMax, Math.max(1, n)));
    const busy = bulkPending || reincarnateProcessingRef.current;
    const confirmBulk = async () => {
      if (busy || !preview?.ok) return;
      setBulkPending(true);
      try {
        const r = await executeMasuReincarnationBulk(picked, bulkTimes);
        if (r?.ok) {
          setBulkIds([]);
          setBulkConfirmOpen(false);
        }
      } finally {
        setBulkPending(false);
      }
    };
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "転生",
      accent: "text-violet-300",
      onBack: onBackToTemple,
      backLabel: "神殿へ戻る"
    }), React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, React.createElement(AssistantBubble, {
      scene: "reincarnate",
      compact: true,
      collapseKey: "temple:reincarnate"
    })), React.createElement(TempleBand, {
      plate: React.createElement("span", null, React.createElement(Gem, {
        size: 12,
        "aria-hidden": "true"
      }), "所持ダイヤ ", React.createElement("b", null, gold.toLocaleString()))
    }), renderScreenNote('reincarnate', `絆Lv.${REINCARNATE_MIN_LEVEL}から、強化を振り直せます`, [`レベルが${REINCARNATE_LEVEL_DROP}下がる代わりに、振った強化を全て振り直せます。`, '限界突破の回数や★はそのまま残ります。', '「全て選択」は編成中とお気に入りのモンスターを選びません。', '左上の□で選ぶと、何体かをまとめて転生できます。1体あたりの回数と「最大」も選べます。']), renderMonsterSortFilterBar({
      singleType: true
    }), React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, entries.length === 0 ? React.createElement(ScreenEmpty, {
      emoji: "🔄",
      lines: masuMons.length === 0 ? ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。'] : ['表示できるマスモンがいません。', '並べ替え・絞り込みの設定を見直してください。']
    }) : React.createElement("div", {
      className: "grid grid-cols-3 gap-2 pb-3"
    }, entries.map(({
      masu
    }) => {
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      if (!base) return null;
      const lvl = masuBondLevelInfo(masu);
      const locked = isMasuLocked(rebirthLockedMasuIds, masu.id);
      const can = lvl.level >= REINCARNATE_MIN_LEVEL && !locked;
      const on = can && picked.some(id => String(id) === String(masu.id));
      return React.createElement("div", {
        key: masu.id,
        className: "relative",
        "data-reincarnate-card": masu.id
      }, React.createElement("button", {
        disabled: !can,
        "data-reincarnate-locked": locked ? '1' : undefined,
        onClick: () => {
          setReincarnateSelectedId(masu.id);
          setReincarnateSkillKey(null);
          setReincarnateTimes(1);
          setReincarnateError('');
        },
        style: MONSTER_CARD_STYLE,
        className: `${MONSTER_CARD_CLASS} w-full ${TEMPLE_CARD_CLASS} ${on ? 'is-on ring-2 ring-yellow-300/60' : ''} disabled:opacity-60`
      }, renderMonsterCardBody({
        masu,
        base,
        status: locked ? React.createElement("span", {
          className: "text-[10px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/50 text-amber-100"
        }, "🔁 転生ロック") : lvl.level < REINCARNATE_MIN_LEVEL ? React.createElement("span", {
          className: "block text-center text-[10px] font-bold leading-tight text-slate-300"
        }, "あとLv.", REINCARNATE_MIN_LEVEL - lvl.level, "で転生") : React.createElement(ReincarnateBadge, {
          count: masu.reincarnateCount,
          className: "is-inline"
        })
      })), can && React.createElement("button", {
        type: "button",
        role: "checkbox",
        "aria-checked": on,
        "aria-label": `${masu.name}をまとめて転生に選ぶ`,
        "data-reincarnate-pick": masu.id,
        disabled: busy,
        onClick: () => togglePick(masu.id),
        className: "absolute left-0 top-0 z-10 flex h-11 w-11 items-start justify-start p-1.5"
      }, React.createElement("span", {
        "aria-hidden": "true",
        className: `flex h-6 w-6 items-center justify-center rounded-md border-2 text-[13px] font-black ${on ? 'border-violet-100 bg-violet-500 text-white' : 'border-white/70 bg-slate-950/80 text-transparent'}`
      }, "✓")));
    }))), eligible.length > 0 && React.createElement("div", {
      className: SCREEN_FOOTER_CLASS,
      "data-reincarnate-bulk-bar": true
    }, React.createElement("div", {
      "data-reincarnate-bulk-times": true,
      className: "mb-2 flex items-center gap-1.5"
    }, React.createElement("span", {
      className: "shrink-0 text-[11px] font-black text-slate-300"
    }, "1体あたりの回数"), React.createElement("button", {
      type: "button",
      disabled: busy || bulkTimes !== 'max' && timesNum <= 1,
      onClick: () => setTimes(timesNum - 1),
      className: "mh-button mh-button-secondary min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 font-black active:scale-95 disabled:opacity-30"
    }, "−"), React.createElement(CountInput, {
      value: timesNum,
      max: timesMax,
      onChange: n => setBulkTimes(n),
      unit: "回",
      label: "1体あたりの回数",
      disabled: busy || !picked.length,
      className: "w-14 shrink-0"
    }), React.createElement("button", {
      type: "button",
      disabled: busy || bulkTimes !== 'max' && timesNum >= timesMax,
      onClick: () => setTimes(timesNum + 1),
      className: "mh-button mh-button-secondary min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 font-black active:scale-95 disabled:opacity-30"
    }, "＋"), React.createElement("button", {
      type: "button",
      disabled: busy,
      onClick: () => setBulkTimes('max'),
      className: `mh-button mh-button-secondary min-h-[44px] flex-1 rounded-xl text-xs font-black active:scale-95 disabled:opacity-30 ${bulkTimes === 'max' ? 'bg-violet-600 text-white' : 'bg-slate-800'}`
    }, "最大", picked.length ? `（${timesMax}回）` : '')), React.createElement("div", {
      className: "grid grid-cols-[auto_auto_minmax(0,1fr)] gap-1.5"
    }, React.createElement("button", {
      type: "button",
      disabled: busy,
      onClick: pickAll,
      className: "mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 px-2.5 text-[11px] font-black active:scale-95 disabled:opacity-30"
    }, "全て選択"), React.createElement("button", {
      type: "button",
      disabled: busy || picked.length === 0,
      onClick: () => setBulkIds([]),
      className: "mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 px-2.5 text-[11px] font-black active:scale-95 disabled:opacity-30"
    }, "選択を外す"), React.createElement("button", {
      type: "button",
      "data-reincarnate-bulk-open": true,
      disabled: busy || picked.length === 0,
      onClick: () => {
        setReincarnateError('');
        setBulkConfirmOpen(true);
      },
      className: "mh-button mh-button-primary w-full min-h-[44px] rounded-xl bg-violet-600 px-2 text-[12px] font-black leading-tight active:scale-[.98] disabled:opacity-30"
    }, picked.length ? `まとめて転生（${picked.length}体${preview?.ok && preview.total > preview.count ? `・計${preview.total}回` : ''}）` : '□で選んで転生'))), bulkConfirmOpen && picked.length > 0 && React.createElement(ModalFrame, {
      label: "まとめて転生の確認",
      border: "border-violet-400/70",
      onClose: busy ? null : () => setBulkConfirmOpen(false)
    }, React.createElement("div", {
      "data-reincarnate-bulk-confirm": true
    }, React.createElement("h3", {
      className: "text-center text-lg font-black text-violet-200"
    }, "まとめて転生（", picked.length, "体", preview?.ok ? `・計${preview.total}回` : '', "）"), React.createElement("p", {
      className: "mt-1 text-center text-[11px] font-bold text-slate-300"
    }, bulkTimes === 'max' ? 'それぞれ続けられるいちばん多い回数' : `1体につき${timesNum}回まで`, "転生します。転生は取り消せません。"), React.createElement("ul", {
      className: "mt-3 max-h-[34vh] space-y-1.5 overflow-y-auto rounded-2xl border border-white/10 bg-black/30 p-2",
      "data-reincarnate-bulk-list": true
    }, (preview?.done || []).map(({
      id,
      count,
      cost,
      fromLevel,
      nextLevel,
      nextPoints
    }) => {
      const m = masuMons.find(x => String(x.id) === String(id));
      return React.createElement("li", {
        key: id,
        className: "flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-2.5 py-2 text-[11px] font-black"
      }, React.createElement("span", {
        className: "min-w-0"
      }, React.createElement("span", {
        className: "block truncate text-white"
      }, m?.name, m && inParty(m) && React.createElement("span", {
        className: "ml-1 rounded-full border border-amber-300/50 bg-amber-500/20 px-1.5 text-[9px] text-amber-100"
      }, "編成中"), m && isFavorite(m) && React.createElement("span", {
        className: "ml-1 rounded-full border border-pink-300/50 bg-pink-500/20 px-1.5 text-[9px] text-pink-100"
      }, "お気に入り")), React.createElement("span", {
        className: "block text-pink-300"
      }, React.createElement("span", {
        "data-reincarnate-bulk-count": true,
        className: "mr-1 rounded-md bg-violet-600/60 px-1 text-white"
      }, "×", count, "回"), "Lv.", fromLevel, " → Lv.", nextLevel)), React.createElement("span", {
        className: "shrink-0 text-right"
      }, React.createElement("span", {
        className: "block text-amber-300"
      }, "強化P ", nextPoints), React.createElement("span", {
        className: "flex items-center justify-end gap-0.5 text-slate-300"
      }, React.createElement(Gem, {
        size: 10
      }), cost.toLocaleString())));
    })), preview?.stopReason && React.createElement("p", {
      className: "mt-2 text-center text-[11px] font-black text-amber-300"
    }, (masuMons.find(x => String(x.id) === String(preview.stoppedId)) || {}).name, preview.outOfGold ? 'の途中でダイヤが足りなくなります' : 'から先は転生できません', "：", preview.stopReason, preview.ok ? `（そこまでの計${preview.total}回を転生します）` : ''), preview?.ok && React.createElement("div", {
      className: "mt-3 space-y-1.5 rounded-2xl border border-white/10 bg-black/30 p-3 text-[12px] font-black"
    }, React.createElement("div", {
      className: "flex justify-between"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "得られる物"), React.createElement("span", {
      className: "text-right text-amber-300"
    }, "転生ぶんの強化ポイント +", REINCARNATE_POINTS, "×", preview.total, "回", React.createElement("br", null), "固有技ポイント +1×", preview.total, "回")), React.createElement("div", {
      className: "flex justify-between"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "失う物"), React.createElement("span", {
      className: "text-right text-pink-300"
    }, "Lv −", REINCARNATE_LEVEL_DROP, "×", preview.total, "回（1回ごと）", React.createElement("br", null), "振った強化は白紙に戻る")), React.createElement("div", {
      className: "flex justify-between text-base"
    }, React.createElement("span", {
      className: "text-slate-300"
    }, "必要ダイヤ合計"), React.createElement("span", {
      className: "flex items-center gap-1 text-amber-300"
    }, React.createElement(Gem, {
      size: 14
    }), preview.cost.toLocaleString())), React.createElement("div", {
      className: "flex justify-between"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "所持ダイヤ"), React.createElement("span", null, gold.toLocaleString())), React.createElement("div", {
      className: "flex justify-between"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "転生後"), React.createElement("span", {
      className: "text-amber-300"
    }, "残り", preview.nextGold.toLocaleString(), "ダイヤ"))), React.createElement("p", {
      className: "mt-2 text-center text-[10px] font-bold text-slate-400"
    }, "固有技は上げずに、固有技ポイントとして残します（「あとで決める」と同じ）。マスモン詳細の「固有技強化」から使えます。"), reincarnateError && React.createElement("p", {
      className: "mt-2 text-center text-[11px] font-black text-red-300"
    }, reincarnateError), React.createElement("div", {
      className: "mt-3 grid grid-cols-1 gap-2"
    }, React.createElement("button", {
      type: "button",
      disabled: busy || !preview?.ok,
      onClick: confirmBulk,
      className: "mh-button mh-button-primary min-h-[52px] rounded-2xl bg-violet-600 font-black active:scale-[.98] disabled:opacity-30"
    }, preview?.ok ? `${preview.count}体を転生する` : '転生できません'), React.createElement(ModalCloseButton, {
      onClick: () => setBulkConfirmOpen(false),
      label: "キャンセル",
      disabled: busy
    })))));
  }
  const normalized = normalizeMasuProgression(selected),
    base = ALL_PLAYER_MONSTERS[selected.baseId],
    lvl = masuBondLevelInfo(selected),
    skills = getRebirthSkillChoices(selected);
  const batchArgs = {
    masu: selected,
    skillKey: reincarnateSkillKey || '',
    gold,
    lockedIds: rebirthLockedMasuIds
  };
  const maxTimes = buildMasuReincarnationBatch({
    ...batchArgs,
    count: REINCARNATE_BATCH_MAX
  }).count || 1;
  const times = Math.min(Math.max(1, reincarnateTimes), maxTimes);
  const batch = buildMasuReincarnationBatch({
    ...batchArgs,
    count: times
  });
  const cost = batch.ok ? batch.cost : masuRebirthCost(lvl.level);
  const nextLevel = batch.ok ? batch.nextLevel : Math.max(1, lvl.level - REINCARNATE_LEVEL_DROP);
  const nextPoints = batch.ok ? batch.nextPoints : nextLevel - 1 + totalBreakthroughPoints(normalized.rebirthCount) + normalized.reincarnateBonusPoints + REINCARNATE_POINTS + normalized.inheritedReincarnateBonusPoints;
  const choiceClass = on => `${TEMPLE_CARD_CLASS} w-full min-h-[44px] rounded-xl p-3 text-left active:translate-y-px disabled:opacity-30 ${on ? 'is-on border-2' : 'border'}`;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "固有技を選ぶ",
    accent: "text-violet-300",
    onBack: () => setReincarnateSelectedId(null),
    backLabel: "転生の一覧へ戻る",
    disabled: reincarnateProcessingRef.current
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-3`
  }, React.createElement(TempleStage, {
    mon: React.createElement(DyedMonsterImage, {
      baseId: selected.baseId,
      src: base?.imgUrl || base?.iconUrl,
      alt: selected.name,
      masuColors: getMasuColors(selected)
    }),
    plate: React.createElement(React.Fragment, null, React.createElement("span", null, React.createElement("b", null, selected.name)), React.createElement("span", null, "Lv.", lvl.level, " → ", React.createElement("b", null, "Lv.", nextLevel), " ・ 上限", normalized.levelCap, "のまま"), React.createElement("span", null, "振り直せる強化ポイント ", React.createElement("b", null, nextPoints)))
  }), React.createElement(ScreenLead, null, "振った強化は白紙に戻ります(うち転生ぶん +", REINCARNATE_POINTS, ")"), React.createElement("div", {
    "data-reincarnate-times": true,
    className: `${TEMPLE_CARD_CLASS} rounded-xl border p-3`
  }, React.createElement("div", {
    className: "flex justify-between text-[11px] font-black"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "転生する回数"), React.createElement("span", {
    className: "font-mono text-slate-300"
  }, "最大 ", maxTimes, "回")), React.createElement("div", {
    className: "mt-2 grid grid-cols-5 items-center gap-1.5"
  }, [['-10', -10], ['-1', -1]].map(([l, d]) => React.createElement(PlateButton, {
    thin: true,
    key: l,
    disabled: times <= 1,
    onClick: () => setReincarnateTimes(Math.max(1, times + d)),
    className: "w-full min-w-0 px-0"
  }, l)), React.createElement(CountInput, {
    value: times,
    max: maxTimes,
    onChange: n => setReincarnateTimes(n),
    unit: "回",
    label: "転生する回数",
    className: "w-full"
  }), [['+1', 1], ['+10', 10]].map(([l, d]) => React.createElement(PlateButton, {
    thin: true,
    key: l,
    disabled: times >= maxTimes,
    onClick: () => setReincarnateTimes(Math.min(maxTimes, times + d)),
    className: "w-full min-w-0 px-0"
  }, l))), React.createElement(PlateButton, {
    thin: true,
    wide: true,
    disabled: times >= maxTimes,
    onClick: () => setReincarnateTimes(maxTimes),
    className: "mt-2 w-full"
  }, "最大（", maxTimes, "回）"), times > 1 && React.createElement("div", {
    className: "mt-2 text-[10px] font-bold text-slate-400"
  }, "Lv.", lvl.level, " → Lv.", nextLevel, "（", times, "回ぶんまとめて転生）。固有技は選んだものを毎回上げ、最大になったあとはポイントとして残します"), batch.ok && batch.stopReason && React.createElement("div", {
    className: "mt-1 text-[10px] font-bold text-amber-300"
  }, batch.stopReason)), React.createElement(ScreenLead, null, "上げる固有技を1つ選ぶ(最大Lv.", MAX_UNIQUE_SKILL_LEVEL, ")"), skills.map(skill => React.createElement("button", {
    key: skill.key,
    disabled: skill.level >= MAX_UNIQUE_SKILL_LEVEL,
    onClick: () => setReincarnateSkillKey(skill.key),
    "aria-pressed": reincarnateSkillKey === skill.key,
    className: choiceClass(reincarnateSkillKey === skill.key)
  }, React.createElement("div", {
    className: "font-black text-[13px]"
  }, skill.name), React.createElement("div", {
    className: "text-[11px] font-bold text-amber-300"
  }, "Lv.", skill.level, " → Lv.", Math.min(MAX_UNIQUE_SKILL_LEVEL, skill.level + 1)))), React.createElement("button", {
    onClick: () => setReincarnateSkillKey(''),
    "aria-pressed": reincarnateSkillKey === '',
    className: choiceClass(reincarnateSkillKey === '')
  }, React.createElement("div", {
    className: "font-black text-[13px]"
  }, "あとで決める（ポイントとして残す）"), React.createElement("div", {
    className: "text-[11px] font-bold text-amber-300"
  }, "固有技ポイント +1（いまの所持 ", normalized.uniqueSkillPoints, "）"), React.createElement("div", {
    className: "text-[10px] font-bold text-slate-400 mt-1"
  }, "保留したポイントはマスモン詳細の「固有技強化」から使用できます"))), reincarnateError && React.createElement("div", {
    className: "shrink-0 text-red-300 text-[11px] my-2"
  }, reincarnateError), React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} space-y-2`
  }, React.createElement("section", {
    "data-quick-avoid": true,
    className: "mhp-plate-row",
    "aria-label": "転生に必要なダイヤ"
  }, React.createElement("span", null, React.createElement("span", {
    className: "font-bold"
  }, "必要ダイヤ"), React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", {
    className: gold >= cost ? '' : 'is-short'
  }, cost.toLocaleString()), times > 1 ? `（${times}回ぶん）` : ''), React.createElement("span", null, React.createElement("span", {
    className: "font-bold"
  }, "所持ダイヤ"), React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", null, gold.toLocaleString()))), gold < cost && React.createElement("p", {
    className: "text-center text-[11px] font-black text-red-300"
  }, "ダイヤが足りません（あと ", (cost - gold).toLocaleString(), "）"), React.createElement(PlateButton, {
    wide: true,
    disabled: reincarnateSkillKey == null || !batch.ok || gold < cost || reincarnateProcessingRef.current,
    onClick: executeMasuReincarnation,
    className: "w-full"
  }, gold < cost ? 'ダイヤが足りません' : reincarnateSkillKey == null ? '固有技を選んでください' : times > 1 ? `${times}回まとめて転生する` : '転生する')));
}
function MasuTranscendenceScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  buildUnifiedMonsterEntries,
  executeMasuTranscendence,
  gold,
  masuMons,
  monsterDisplayFlags,
  monsterEntryMatchesDisplayFlags,
  monsterEntryMatchesLineage,
  monsterRosterIds,
  onBackToTemple,
  ownedItems,
  renderMonsterCardBody,
  renderMonsterSortFilterBar,
  setTranscendError,
  setTranscendSelectedId,
  sortMonsterEntries,
  transcendError,
  transcendProcessingRef,
  transcendSelectedId
}) {
  const psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const selected = masuMons.find(m => String(m.id) === String(transcendSelectedId));
  if (!selected) {
    const entries = sortMonsterEntries(buildUnifiedMonsterEntries([], masuMons, monsterRosterIds)).filter(e => e.type === 'masu' && monsterEntryMatchesDisplayFlags(e, monsterDisplayFlags) && monsterEntryMatchesLineage(e));
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "超越",
      accent: "text-amber-200",
      onBack: onBackToTemple,
      backLabel: "神殿へ戻る"
    }), React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, React.createElement(AssistantBubble, {
      scene: "transcendence",
      compact: true,
      collapseKey: "temple:transcendence"
    })), React.createElement(TempleBand, {
      plate: React.createElement(React.Fragment, null, React.createElement("span", null, "要る物 ", React.createElement("span", {
        "aria-hidden": "true"
      }, "🌈"), React.createElement("b", null, TRANSCEND_PSYCHE_COST.toLocaleString()), " ", React.createElement(Gem, {
        size: 12,
        "aria-hidden": "true"
      }), React.createElement("b", null, TRANSCEND_DIAMOND_COST.toLocaleString())), React.createElement("span", null, "所持 ", React.createElement("span", {
        "aria-hidden": "true"
      }, "🌈"), React.createElement("b", {
        className: psycheHave < TRANSCEND_PSYCHE_COST ? 'is-short' : ''
      }, psycheHave.toLocaleString())))
    }), React.createElement(ScreenLead, null, "Lv.", MAX_MASU_LEVEL_CAP, "・虹★", BREAKTHROUGH_STARS_PER_TIER, "のマスモンだけ。上限がLv.", TRANSCEND_LEVEL_CAP, "へ(1体1回)"), renderMonsterSortFilterBar({
      singleType: true
    }), React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, entries.length === 0 ? React.createElement(ScreenEmpty, {
      emoji: "✨",
      lines: masuMons.length === 0 ? ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。'] : ['表示できるマスモンがいません。', '並べ替え・絞り込みの設定を見直してください。']
    }) : React.createElement("div", {
      className: "grid grid-cols-3 gap-2 pb-3"
    }, entries.map(({
      masu
    }) => {
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      if (!base) return null;
      const lvl = masuBondLevelInfo(masu);
      const normalized = normalizeMasuProgression(masu);
      const eligible = canTranscendMasu(masu);
      return React.createElement("button", {
        key: masu.id,
        "data-transcend-candidate": masu.id,
        disabled: !eligible.ok,
        onClick: () => {
          setTranscendSelectedId(masu.id);
          setTranscendError('');
        },
        style: MONSTER_CARD_STYLE,
        className: `${MONSTER_CARD_CLASS} ${TEMPLE_CARD_CLASS} disabled:opacity-60`
      }, renderMonsterCardBody({
        masu,
        base,
        status: React.createElement("span", {
          className: `text-[10px] font-black leading-tight ${normalized.transcended ? 'text-amber-300' : eligible.ok ? 'text-emerald-300' : 'text-slate-400'}`
        }, normalized.transcended ? '超越済み' : eligible.ok ? '超越できます' : !isFinalBreakthroughCount(normalized.rebirthCount) ? `突破あと${FINAL_BREAKTHROUGH_COUNT - normalized.rebirthCount}回` : `あとLv.${MAX_MASU_LEVEL_CAP - lvl.level}`)
      }));
    }))));
  }
  const base = ALL_PLAYER_MONSTERS[selected.baseId];
  const lvl = masuBondLevelInfo(selected);
  const normalized = normalizeMasuProgression(selected);
  const plan = buildMasuTranscendence({
    masu: selected,
    gold,
    psycheOwned: psycheHave
  });
  const psycheShort = psycheHave < TRANSCEND_PSYCHE_COST,
    goldShort = gold < TRANSCEND_DIAMOND_COST;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS,
    "data-transcend-confirm": selected.id
  }, React.createElement(ScreenHead, {
    title: "超越の儀式",
    accent: "text-amber-200",
    onBack: () => {
      setTranscendSelectedId(null);
      setTranscendError('');
    },
    backLabel: "超越の一覧へ戻る",
    disabled: transcendProcessingRef.current
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-3`
  }, React.createElement(TempleStage, {
    tall: true,
    mon: React.createElement(DyedMonsterImage, {
      baseId: selected.baseId,
      src: base?.imgUrl || base?.iconUrl,
      alt: selected.name,
      masuColors: getMasuColors(selected)
    }),
    plate: React.createElement(React.Fragment, null, React.createElement("span", null, React.createElement("b", null, selected.name)), React.createElement("span", null, "Lv.", lvl.level, " ・ 虹★", BREAKTHROUGH_STARS_PER_TIER), React.createElement("span", null, "上限Lv.", normalized.levelCap, " → ", React.createElement("b", null, TRANSCEND_LEVEL_CAP)))
  }), React.createElement("div", {
    className: `${TEMPLE_CARD_CLASS} rounded-xl border p-3 space-y-1 text-[11px] font-bold leading-relaxed text-slate-300`
  }, React.createElement("p", {
    style: JA_LABEL_STYLE
  }, jaWrap(`Lv.${MAX_MASU_LEVEL_CAP + 1}からは強化ポイントの代わりに「超越ポイント」。基礎能力を永久に強化できます`)), React.createElement("p", {
    style: JA_LABEL_STYLE
  }, jaWrap('超越と超越強化は、転生や強化ポイントリセットでも失われません'))), transcendError && React.createElement("div", {
    className: "text-[11px] text-red-400 font-black text-center"
  }, transcendError)), React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} space-y-2`
  }, React.createElement("section", {
    "data-quick-avoid": true,
    className: "mhp-plate-row",
    "aria-label": "超越に必要な物"
  }, React.createElement("span", null, "必要 ", React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), React.createElement("b", {
    className: psycheShort ? 'is-short' : ''
  }, TRANSCEND_PSYCHE_COST.toLocaleString()), " ", React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", {
    className: goldShort ? 'is-short' : ''
  }, TRANSCEND_DIAMOND_COST.toLocaleString())), React.createElement("span", null, "所持 ", React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), React.createElement("b", null, psycheHave.toLocaleString()), " ", React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", null, gold.toLocaleString()))), React.createElement("p", {
    className: "text-center text-[11px] font-black text-red-300"
  }, "超越は取り消せません"), React.createElement(PlateButton, {
    wide: true,
    "data-transcend-execute": true,
    disabled: !plan.ok || transcendProcessingRef.current,
    onClick: executeMasuTranscendence,
    className: "w-full min-h-[52px]"
  }, psycheShort ? '虹のプシュケーが足りません' : goldShort ? 'ダイヤが足りません' : '超越する')));
}
function MasuSoulRankScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  buildUnifiedMonsterEntries,
  executeMasuSoulRankEvolution,
  gold,
  masuMons,
  monsterDisplayFlags,
  monsterEntryMatchesDisplayFlags,
  monsterEntryMatchesLineage,
  monsterRosterIds,
  onBackToTemple,
  ownedItems,
  renderMonsterCardBody,
  renderMonsterSortFilterBar,
  setSoulRankError,
  setSoulRankSelectedId,
  sortMonsterEntries,
  soulRankError,
  soulRankProcessingRef,
  soulRankSelectedId
}) {
  const heroProofHave = ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID);
  const selected = masuMons.find(m => String(m.id) === String(soulRankSelectedId));
  if (!selected) {
    const entries = sortMonsterEntries(buildUnifiedMonsterEntries([], masuMons, monsterRosterIds)).filter(e => e.type === 'masu' && monsterEntryMatchesDisplayFlags(e, monsterDisplayFlags) && monsterEntryMatchesLineage(e));
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "魂格進化",
      accent: "text-sky-200",
      onBack: onBackToTemple,
      backLabel: "神殿へ戻る"
    }), React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, React.createElement(AssistantBubble, {
      scene: "soulRank",
      compact: true,
      collapseKey: "temple:soulRank"
    })), React.createElement(TempleBand, {
      plate: React.createElement("span", null, React.createElement("span", {
        "aria-hidden": "true"
      }, "🏅"), "勇者の証 所持 ", React.createElement("b", null, heroProofHave.toLocaleString()))
    }), React.createElement(ScreenLead, null, "超越後、上限まで育てたマスモンのLv上限を+100"), renderMonsterSortFilterBar({
      singleType: true
    }), React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, entries.length === 0 ? React.createElement(ScreenEmpty, {
      emoji: "🏅",
      lines: masuMons.length === 0 ? ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。'] : ['表示できるマスモンがいません。', '並べ替え・絞り込みの設定を見直してください。']
    }) : React.createElement("div", {
      className: "grid grid-cols-3 gap-2 pb-3"
    }, entries.map(({
      masu
    }) => {
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      if (!base) return null;
      const status = soulRankEvolutionStatus(masu);
      const normalized = normalizeMasuProgression(masu);
      const canOpen = status.ok;
      const label = normalized.soulRankStage > 0 ? '魂格' + ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][normalized.soulRankStage] : normalized.transcended ? '超越済み' : '未超越';
      const sub = !normalized.transcended ? '先に超越が必要' : !status.ok ? status.reason : status.levelReady ? status.next.label + 'へ進化可能' : 'Lv.' + status.next.requiredLevel + 'で' + status.next.label;
      return React.createElement("button", {
        key: masu.id,
        "data-soul-rank-candidate": masu.id,
        disabled: !canOpen,
        onClick: () => {
          setSoulRankSelectedId(masu.id);
          setSoulRankError('');
        },
        style: MONSTER_CARD_STYLE,
        className: MONSTER_CARD_CLASS + ' ' + TEMPLE_CARD_CLASS + ' disabled:opacity-60'
      }, renderMonsterCardBody({
        masu,
        base,
        nameBand: true,
        status: React.createElement("span", {
          className: "block text-center"
        }, React.createElement("b", {
          className: "text-[10px] text-sky-200"
        }, label), React.createElement("small", {
          className: 'block text-[10px] leading-tight ' + (status.levelReady ? 'text-emerald-300' : 'text-slate-400')
        }, sub))
      }));
    }))));
  }
  const base = ALL_PLAYER_MONSTERS[selected.baseId];
  const status = soulRankEvolutionStatus(selected);
  if (!status.next) {
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "魂格進化",
      accent: "text-sky-200",
      onBack: () => setSoulRankSelectedId(null),
      backLabel: "魂格進化の一覧へ戻る"
    }), React.createElement("div", {
      className: "flex flex-1 min-h-0 items-center justify-center"
    }, React.createElement(ScreenEmpty, {
      emoji: "🏅",
      lines: ['魂格Ⅴまで進化済みです。', 'これ以上の進化はありません。']
    })));
  }
  const plan = buildMasuSoulRankEvolution({
    masu: selected,
    gold,
    ownedItems
  });
  const next = status.next;
  const normalized = normalizeMasuProgression(selected);
  const level = masuBondLevelInfo(selected).level;
  const goldShort = Math.max(0, next.diamondCost - gold);
  const proofShort = Math.max(0, next.heroProofCost - heroProofHave);
  const levelShort = level < next.requiredLevel;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-soul-rank-confirm": selected.id,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: React.createElement("span", {
      style: {
        color: next.accent
      }
    }, "魂格進化の儀"),
    accent: "text-sky-200",
    onBack: () => {
      setSoulRankSelectedId(null);
      setSoulRankError('');
    },
    backLabel: "魂格進化の一覧へ戻る",
    disabled: soulRankProcessingRef.current
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-3`
  }, React.createElement(TempleStage, {
    xl: true,
    mon: React.createElement(DyedMonsterImage, {
      baseId: selected.baseId,
      src: base?.imgUrl || base?.iconUrl,
      alt: selected.name,
      masuColors: getMasuColors(selected)
    }),
    plate: React.createElement(React.Fragment, null, React.createElement("span", null, React.createElement("b", null, selected.name)), React.createElement("span", null, status.currentLabel, " → ", React.createElement("b", null, next.label)), React.createElement("span", null, "上限Lv.", normalized.levelCap, " → ", React.createElement("b", null, next.levelCap)))
  }), React.createElement(ScreenLead, null, `進化しても現在Lv.${level}のまま。上限だけ${next.levelCap}へ`), soulRankError && React.createElement("div", {
    className: "text-[11px] text-red-400 font-black text-center"
  }, soulRankError)), React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} space-y-2`
  }, React.createElement("section", {
    "data-quick-avoid": true,
    className: "mhp-plate-row",
    "aria-label": "魂格進化に必要な物"
  }, React.createElement("span", null, "必要 Lv.", React.createElement("b", {
    "aria-label": `必要Lv ${next.requiredLevel}`,
    className: levelShort ? 'is-short' : ''
  }, next.requiredLevel), " ", React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", {
    "aria-label": `必要ダイヤ ${next.diamondCost}`,
    className: goldShort > 0 ? 'is-short' : ''
  }, next.diamondCost.toLocaleString()), " ", React.createElement("span", {
    "aria-hidden": "true"
  }, "🏅"), React.createElement("b", {
    "aria-label": `必要な勇者の証 ${next.heroProofCost}`,
    className: proofShort > 0 ? 'is-short' : ''
  }, next.heroProofCost.toLocaleString())), React.createElement("span", null, "所持 Lv.", React.createElement("b", null, level), " ", React.createElement(Gem, {
    size: 12,
    "aria-hidden": "true"
  }), React.createElement("b", null, gold.toLocaleString()), " ", React.createElement("span", {
    "aria-hidden": "true"
  }, "🏅"), React.createElement("b", null, heroProofHave.toLocaleString()))), React.createElement("p", {
    className: "text-center text-[11px] font-black text-red-300"
  }, "魂格進化は取り消せません"), React.createElement(PlateButton, {
    wide: true,
    "data-soul-rank-execute": true,
    disabled: !plan.ok || soulRankProcessingRef.current,
    onClick: executeMasuSoulRankEvolution,
    className: "w-full min-h-[52px]"
  }, plan.ok ? next.label + 'へ進化する' : levelShort ? 'Lv.が足りません' : goldShort > 0 ? 'ダイヤが足りません' : proofShort > 0 ? '勇者の証が足りません' : String(plan.reason || '').replace(/。$/, ''))));
}
function MasuRegenerationResult({
  onCloseRegenerationResult,
  regenerationResult
}) {
  const statRows = [['ライフ', 'hp', 'baseHp'], ['ちから', 'atk', 'baseAtk'], ['丈夫さ', 'def', 'baseDef'], ['ガッツ', 'guts', 'baseGuts']];
  return React.createElement("div", {
    className: "mh-regeneration-animation",
    role: "dialog",
    "aria-modal": "true"
  }, React.createElement("img", {
    src: REGENERATION_DISC_IMAGE,
    alt: "円盤石",
    className: "mh-regeneration-disc"
  }), React.createElement("div", {
    className: "mh-regeneration-born"
  }, React.createElement("img", {
    src: regenerationResult.base.iconUrl,
    alt: regenerationResult.masu.name,
    className: "w-28 h-28 object-contain mx-auto"
  }), React.createElement("h3", null, "モンスター誕生！"), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold mt-1"
  }, "ベースモンの基礎値との差"), React.createElement("div", {
    className: "grid grid-cols-2 gap-1 text-[11px] text-left mt-2"
  }, statRows.map(([label, key, baseKey]) => {
    const value = regenerationResult.masu.individualStats[key];
    const delta = value - regenerationResult.base[baseKey];
    return React.createElement("span", {
      key: key
    }, label, " ", React.createElement("b", null, value, " ", React.createElement("small", {
      className: `text-[10px] ${delta > 0 ? 'text-emerald-300' : delta < 0 ? 'text-red-300' : 'text-slate-400'}`
    }, "（", delta > 0 ? '+' : delta < 0 ? '' : '±', delta, "）")));
  })), React.createElement("button", {
    onClick: onCloseRegenerationResult,
    className: "mt-4 w-full min-h-[52px] rounded-xl bg-amber-500 text-sm font-black text-black active:scale-[.98]"
  }, "一覧へ戻る")));
}
function MasuLevelCapCompensation({
  levelCapCompensation,
  onCloseLevelCapCompensation
}) {
  return React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-5",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(20px, env(safe-area-inset-top))',
      paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
      zIndex: 50000,
      backgroundColor: 'rgba(2,6,23,.96)'
    }
  }, React.createElement("div", {
    className: "max-w-sm w-full rounded-2xl border-2 border-amber-400 bg-slate-900 p-6 text-center"
  }, React.createElement(Gem, {
    size: 38,
    className: "text-amber-300 mx-auto mb-3"
  }), React.createElement("h2", {
    className: "font-black text-lg mb-2"
  }, "Lv30上限補償"), React.createElement("p", {
    className: "text-[11px] text-slate-300 leading-relaxed"
  }, "Lv30を超えていた未限界突破マスモンの超過絆経験値を削除し、同数のダイヤへ還元しました。"), React.createElement("div", {
    className: "text-2xl text-amber-300 font-black my-4"
  }, "+", levelCapCompensation.diamonds.toLocaleString(), " ダイヤ"), React.createElement("button", {
    onClick: onCloseLevelCapCompensation,
    className: "w-full min-h-[52px] rounded-2xl bg-amber-500 text-sm font-black text-black active:scale-[.98]"
  }, "受け取る")));
}
function MasuInheritedUniqueCompensation({
  setInheritedUniqueCompensation
}) {
  return React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-5",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(20px, env(safe-area-inset-top))',
      paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
      zIndex: 49999,
      backgroundColor: 'rgba(2,6,23,.96)'
    }
  }, React.createElement("div", {
    className: "max-w-sm w-full rounded-2xl border-2 border-fuchsia-400 bg-slate-900 p-6 text-center"
  }, React.createElement("div", {
    className: "text-4xl mb-3"
  }, "🌈"), React.createElement("h2", {
    className: "font-black text-lg mb-2"
  }, "お詫びの配布"), React.createElement("p", {
    className: "text-[11px] text-slate-300 leading-relaxed"
  }, "継承固有技Lv不具合修正のお詫びとして虹のプシュケー×20を配布しました。"), React.createElement("button", {
    onClick: () => setInheritedUniqueCompensation(false),
    className: "mt-5 w-full min-h-[52px] rounded-2xl bg-fuchsia-500 text-sm font-black text-white active:scale-[.98]"
  }, "確認")));
}
function MasuRebirthAnimation({
  rebirthAnimation
}) {
  React.useEffect(() => {
    if (typeof assistantLifeTemplePerk === 'function') void assistantLifeTemplePerk();
  }, []);
  const starList = breakthroughStars(rebirthAnimation.masu.rebirthCount || 1);
  const finalBreak = isFinalBreakthroughCount(rebirthAnimation.masu.rebirthCount);
  return React.createElement("div", {
    className: "mh-breakthrough-animation",
    role: "status",
    "aria-live": "polite"
  }, React.createElement("div", {
    className: "mh-breakthrough-beam"
  }), React.createElement("div", {
    className: "mh-breakthrough-ring"
  }), React.createElement("div", {
    className: "mh-breakthrough-cap"
  }, "レベル上限", React.createElement("b", null, "Lv.", rebirthAnimation.masu.levelCap)), React.createElement("div", {
    className: "mh-breakthrough-mon"
  }, React.createElement(DyedMonsterImage, {
    baseId: rebirthAnimation.masu.baseId,
    src: rebirthAnimation.base?.iconUrl,
    alt: rebirthAnimation.masu.name,
    masuColors: getMasuColors(rebirthAnimation.masu),
    className: "w-full h-full object-contain"
  })), React.createElement("div", {
    className: "mh-breakthrough-stars",
    "aria-hidden": "true"
  }, starList.map((s, i) => renderBreakthroughStar(s, i, {
    className: `${s.image ? 'mh-rainbow-breakthrough-star ' : ''}${finalBreak || i === 0 ? 'is-new' : 'is-old'}`
  }))), React.createElement("div", {
    className: "mh-breakthrough-copy"
  }, React.createElement("b", null, finalBreak ? '最終限界突破！' : '限界突破！'), React.createElement("span", null, finalBreak ? '★ が虹になりました' : '★ が1つ増えました'), React.createElement("span", null, rebirthAnimation.raisesSkill === false ? `固有技ポイント +1（所持 ${rebirthAnimation.keptSkillPoints}）` : `${rebirthAnimation.skillName} Lv.${rebirthAnimation.skillLevel}へ進化`), React.createElement("span", null, "強化ポイント +", rebirthAnimation.gainedPoints)));
}
function MasuTranscendAnimation({
  transcendAnimation
}) {
  React.useEffect(() => {
    if (typeof assistantLifeTemplePerk === 'function') void assistantLifeTemplePerk();
  }, []);
  return React.createElement("div", {
    className: "mh-transcend-animation",
    role: "status",
    "aria-live": "polite"
  }, React.createElement("div", {
    className: "mh-transcend-converge",
    "aria-hidden": "true"
  }, React.createElement("i", {
    style: {
      '--i': 0
    }
  }), React.createElement("i", {
    style: {
      '--i': 1
    }
  }), React.createElement("i", {
    style: {
      '--i': 2
    }
  }), React.createElement("i", {
    style: {
      '--i': 3
    }
  }), React.createElement("i", {
    style: {
      '--i': 4
    }
  }), React.createElement("i", {
    style: {
      '--i': 5
    }
  }), React.createElement("i", {
    style: {
      '--i': 6
    }
  }), React.createElement("i", {
    style: {
      '--i': 7
    }
  })), React.createElement("div", {
    className: "mh-transcend-halo",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-transcend-halo is-second",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-transcend-rays",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-transcend-mon"
  }, React.createElement(DyedMonsterImage, {
    baseId: transcendAnimation.masu.baseId,
    src: transcendAnimation.base?.iconUrl,
    alt: transcendAnimation.masu.name,
    masuColors: getMasuColors(transcendAnimation.masu),
    className: "w-full h-full object-contain"
  })), React.createElement("div", {
    className: "mh-transcend-flash",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-transcend-shock",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-transcend-title",
    "aria-hidden": "true"
  }, "超\u3000越"), React.createElement("div", {
    className: "mh-transcend-mark",
    "aria-hidden": "true"
  }, React.createElement(TranscendenceBadge, {
    transcended: true
  })), React.createElement("div", {
    className: "mh-transcend-copy"
  }, React.createElement("b", null, "超越完了！"), React.createElement("span", null, "Lv上限 ", transcendAnimation.fromLevelCap, " → ", transcendAnimation.toLevelCap), React.createElement("span", null, "Lv", MAX_MASU_LEVEL_CAP + 1, "以降が解放されました"), React.createElement("span", null, "超越ポイントが解放されました")));
}
function MasuSoulRankAnimation({
  soulRankAnimation
}) {
  React.useEffect(() => {
    if (typeof assistantLifeTemplePerk === 'function') void assistantLifeTemplePerk();
  }, []);
  const a = soulRankAnimation;
  const reduced = prefersReducedMotion();
  const [cap, setCap] = useState(a.fromLevelCap);
  useEffect(() => {
    const start = Date.now(),
      rampMs = reduced ? 300 : 1800,
      delay = reduced ? 0 : 1900;
    const tick = setInterval(() => {
      const t = Math.min(1, Math.max(0, (Date.now() - start - delay) / rampMs)),
        eased = 1 - Math.pow(1 - t, 3);
      setCap(Math.round(a.fromLevelCap + (a.toLevelCap - a.fromLevelCap) * eased));
      if (t >= 1) clearInterval(tick);
    }, 40);
    return () => clearInterval(tick);
  }, []);
  const roman = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];
  return React.createElement("div", {
    "data-soul-rank-animation": true,
    role: "status",
    "aria-live": "polite",
    className: `mh-soulevo${a.toStage === 5 ? ' is-final' : ''}`,
    style: {
      '--accent': a.step.accent
    }
  }, React.createElement("div", {
    className: "mh-soulevo-beams",
    "aria-hidden": "true"
  }, Array.from({
    length: 9
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))), React.createElement("div", {
    className: "mh-soulevo-wave",
    "aria-hidden": "true"
  }, React.createElement("i", null), React.createElement("i", null), React.createElement("i", null)), React.createElement("div", {
    className: "mh-soulevo-mon mh-reincarnate-stack"
  }, React.createElement(DyedMonsterImage, {
    baseId: a.masu.baseId,
    src: a.base?.iconUrl || a.base?.imgUrl,
    alt: a.masu.name,
    masuColors: getMasuColors(a.masu),
    className: "w-full h-full object-contain"
  }), React.createElement(SoulRankAura, {
    soulRankStage: a.toStage,
    className: "is-ceremony"
  }), React.createElement(RebirthStars, {
    count: a.masu.rebirthCount,
    className: "mh-rebirth-stars-overlay"
  })), React.createElement("div", {
    className: "mh-soulevo-sparks",
    "aria-hidden": "true"
  }, Array.from({
    length: 16
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))), React.createElement("div", {
    className: "mh-soulevo-flash",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-soulevo-copy"
  }, React.createElement("div", {
    className: "mh-soulevo-kicker"
  }, "SOUL RANK"), React.createElement("div", {
    className: "mh-soulevo-from"
  }, a.fromStage > 0 ? '魂格' + roman[a.fromStage] : '超越', " →"), React.createElement("div", {
    className: "mh-soulevo-label"
  }, a.step.label), React.createElement("div", {
    className: "mh-soulevo-cap"
  }, "Lv上限 ", React.createElement("b", null, cap)), React.createElement("div", {
    className: "mh-soulevo-sub"
  }, a.fromLevelCap, " → ", a.toLevelCap)));
}
function MasuReincarnateAnimation({
  reincarnateAnimation
}) {
  React.useEffect(() => {
    if (typeof assistantLifeTemplePerk === 'function') void assistantLifeTemplePerk();
  }, []);
  return React.createElement("div", {
    className: "mh-reincarnation-animation",
    role: "status",
    "aria-live": "polite"
  }, React.createElement("div", {
    className: "mh-reincarnation-light"
  }), React.createElement("div", {
    className: "mh-reincarnation-rays",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-reincarnation-mon mh-reincarnate-stack"
  }, React.createElement(DyedMonsterImage, {
    baseId: reincarnateAnimation.masu.baseId,
    src: reincarnateAnimation.base?.iconUrl || reincarnateAnimation.base?.imgUrl,
    alt: reincarnateAnimation.masu.name,
    masuColors: getMasuColors(reincarnateAnimation.masu),
    className: "w-full h-full object-contain"
  }), React.createElement(SoulRankAura, {
    soulRankStage: normalizeMasuProgression(reincarnateAnimation.masu).soulRankStage,
    className: "is-ceremony"
  }), React.createElement(RebirthStars, {
    count: reincarnateAnimation.masu.rebirthCount,
    className: "mh-rebirth-stars-overlay"
  })), React.createElement("div", {
    className: "mh-reincarnation-souls",
    "aria-hidden": "true"
  }, [-30, 16, -8, 34, -38, 6, 24, -18, 40, -12, 28, -24].map((x, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i,
      '--x': x
    }
  }))), React.createElement("div", {
    className: "mh-reincarnation-converge",
    "aria-hidden": "true"
  }, Array.from({
    length: 8
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))), React.createElement("div", {
    className: "mh-reincarnation-halo",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-reincarnation-halo is-second",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-reincarnation-flash",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-reincarnation-title",
    "aria-hidden": "true"
  }, "転\u3000生"), React.createElement("div", {
    className: "mh-reincarnation-mark"
  }, React.createElement(ReincarnateBadge, {
    count: normalizeMasuProgression(reincarnateAnimation.masu).reincarnateCount
  })), React.createElement("div", {
    className: "mh-reincarnation-copy"
  }, reincarnateAnimation.bulk ? React.createElement(React.Fragment, null, React.createElement("b", null, reincarnateAnimation.bulk, "体・計", reincarnateAnimation.total || reincarnateAnimation.bulk, "回の転生完了！"), React.createElement("span", null, "1回ごとにLv.−", REINCARNATE_LEVEL_DROP, "・強化ポイント +", REINCARNATE_POINTS), React.createElement("span", null, "固有技ポイント +1 ずつ"), React.createElement("span", null, "強化は詳細から振り直せます")) : React.createElement(React.Fragment, null, React.createElement("b", null, reincarnateAnimation.times > 1 ? `転生 ×${reincarnateAnimation.times} 完了！` : '転生完了！'), React.createElement("span", null, "Lv.", reincarnateAnimation.fromLevel, " → Lv.", reincarnateAnimation.nextLevel), React.createElement("span", null, reincarnateAnimation.raisesSkill === false ? `固有技ポイント +1（所持 ${reincarnateAnimation.keptSkillPoints}）` : `${reincarnateAnimation.skillName} Lv.${reincarnateAnimation.skillLevel}へ進化`), React.createElement("span", null, "強化ポイント ", reincarnateAnimation.nextPoints, " を振り直せます"))));
}
function MasuDonationAnimation({
  donationAnimation
}) {
  React.useEffect(() => {
    if (typeof assistantLifeTemplePerk === 'function') void assistantLifeTemplePerk();
  }, []);
  return React.createElement("div", {
    className: "mh-donation-animation",
    role: "status",
    "aria-live": "polite",
    "aria-label": "寄付を処理中"
  }, React.createElement("div", {
    className: "mh-donation-beam"
  }), React.createElement("div", {
    className: "mh-donation-monster"
  }, React.createElement(DyedMonsterImage, {
    baseId: donationAnimation.baseId,
    src: donationAnimation.src,
    alt: donationAnimation.name,
    masuColors: donationAnimation.colors,
    className: "w-full h-full object-contain"
  })), React.createElement("div", {
    className: "mh-donation-gem"
  }, React.createElement(Gem, {
    size: 42
  })), React.createElement("div", {
    className: "mh-donation-particles"
  }, Array.from({
    length: 8
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))), React.createElement("div", {
    className: "mh-donation-copy"
  }, "神殿へ寄付中…"));
}
const OFFERING_TAB_LABELS = Object.freeze({
  diamonds: 'ダイヤ指定',
  levels: 'レベル指定',
  reincarnate: '転生'
});
const OFFERING_DIAMOND_STEPS = Object.freeze([100, 1000, 10000, 100000]);
const OFFERING_LEVEL_STEPS = Object.freeze([1, 10, 100]);
function MasuOfferingScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  buildUnifiedMonsterEntries,
  executeMasuOffering,
  gold,
  introVisible = false,
  lockedIds = [],
  masuMons,
  monsterDisplayFlags,
  monsterEntryMatchesDisplayFlags,
  monsterEntryMatchesLineage,
  monsterRosterIds,
  onBackToTemple,
  onDismissIntro,
  ownedItems,
  renderMonsterCardBody,
  renderMonsterSortFilterBar,
  renderScreenNote,
  sortMonsterEntries
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('diamonds');
  const [diamondText, setDiamondText] = useState('');
  const [levels, setLevels] = useState(1);
  const [times, setTimes] = useState(1);
  const [autoBreak, setAutoBreak] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [fx, setFx] = useState(null);
  const selected = masuMons.find(m => String(m.id) === String(selectedId)) || null;
  const resetInputs = () => {
    setMode('diamonds');
    setDiamondText('');
    setLevels(1);
    setTimes(1);
    setError('');
    setDone(null);
    setConfirmOpen(false);
  };
  const pick = id => {
    resetInputs();
    setSelectedId(id);
  };
  const limits = useMemo(() => {
    if (!selected) return {
      maxLevels: 0,
      maxTimes: 0,
      maxDiamonds: 0
    };
    const common = {
      masu: selected,
      gold,
      ownedItems,
      lockedIds,
      autoBreakthrough: autoBreak
    };
    const lv = buildMasuOffering({
      ...common,
      mode: 'levels',
      amount: SOUL_RANK_LEVEL_CAP
    });
    const rt = buildMasuOffering({
      ...common,
      mode: 'reincarnate',
      amount: OFFERING_MAX_REINCARNATIONS
    });
    return {
      maxLevels: Math.max(0, lv.toLevel - lv.fromLevel),
      maxTimes: rt.reincarnations,
      maxDiamonds: donationDiamondValue(gold)
    };
  }, [selected, gold, ownedItems, lockedIds, autoBreak]);
  const diamondDigits = String(diamondText).replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).split(/[.．。]/)[0].replace(/[^0-9]/g, '');
  const diamondAmount = Math.min(limits.maxDiamonds, Math.max(0, parseInt(diamondDigits, 10) || 0));
  const amount = mode === 'diamonds' ? diamondAmount : mode === 'levels' ? Math.min(levels, Math.max(1, limits.maxLevels)) : Math.min(times, Math.max(1, limits.maxTimes));
  const plan = useMemo(() => selected ? buildMasuOffering({
    masu: selected,
    gold,
    ownedItems,
    lockedIds,
    mode,
    amount,
    autoBreakthrough: autoBreak
  }) : null, [selected, gold, ownedItems, lockedIds, mode, amount, autoBreak]);
  const run = async () => {
    if (busy || !plan?.ok) return;
    setBusy(true);
    setError('');
    setConfirmOpen(false);
    try {
      const res = await executeMasuOffering({
        masuId: selected.id,
        mode,
        amount,
        autoBreakthrough: autoBreak
      });
      if (res?.ok) {
        const base = ALL_PLAYER_MONSTERS[selected.baseId];
        setFx({
          plan: res.plan,
          baseId: selected.baseId,
          name: selected.name,
          colors: getMasuColors(selected),
          src: base?.iconUrl
        });
        setDiamondText('');
      } else setError(res?.error || 'お布施を保存できませんでした。もう1度お試しください。');
    } finally {
      setBusy(false);
    }
  };
  const needsConfirm = !!plan && (plan.breakthroughs > 0 || plan.reincarnations > 0);
  if (!selected) {
    const entries = sortMonsterEntries(buildUnifiedMonsterEntries([], masuMons, monsterRosterIds)).filter(e => e.type === 'masu' && monsterEntryMatchesDisplayFlags(e, monsterDisplayFlags) && monsterEntryMatchesLineage(e));
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "お布施",
      accent: "text-violet-300",
      onBack: onBackToTemple,
      backLabel: "神殿へ戻る"
    }), React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, React.createElement(AssistantBubble, {
      scene: "offering",
      compact: true,
      collapseKey: "temple:offering"
    })), React.createElement(TempleBand, {
      plate: React.createElement("span", null, React.createElement(Gem, {
        size: 12,
        "aria-hidden": "true"
      }), "所持ダイヤ ", React.createElement("b", null, gold.toLocaleString()))
    }), introVisible && React.createElement("div", {
      "data-offering-intro": true,
      className: "shrink-0 mb-2 rounded-xl border border-violet-400/40 bg-violet-950/50 p-3 [@media(orientation:landscape)_and_(max-height:520px)]:p-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1.5"
    }, React.createElement("div", {
      className: "flex items-center justify-between gap-2"
    }, React.createElement("div", {
      className: "text-[11px] font-black text-violet-200"
    }, "お布施の使い方"), React.createElement("button", {
      type: "button",
      onClick: onDismissIntro,
      className: "mh-button mh-button-secondary hidden [@media(orientation:landscape)_and_(max-height:520px)]:block min-h-[32px] shrink-0 rounded-lg border border-white/20 bg-slate-900 px-3 text-[11px] font-black active:scale-[.98]"
    }, "分かった")), React.createElement("ol", {
      className: "mt-1 list-decimal space-y-0.5 pl-4 text-[10px] font-bold leading-relaxed text-slate-300 [@media(orientation:landscape)_and_(max-height:520px)]:mt-0.5 [@media(orientation:landscape)_and_(max-height:520px)]:space-y-0 [@media(orientation:landscape)_and_(max-height:520px)]:text-[9px] [@media(orientation:landscape)_and_(max-height:520px)]:leading-snug"
    }, React.createElement("li", null, "お布施をするマスモンを選びます。"), React.createElement("li", null, "「ダイヤ指定」「レベル指定」「転生」から頼み方を選びます。"), React.createElement("li", null, "見積もりを見て「お布施する」を押します。")), React.createElement("button", {
      type: "button",
      onClick: onDismissIntro,
      className: "mh-button mh-button-secondary mt-2 min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-900 text-xs font-black active:scale-[.98] [@media(orientation:landscape)_and_(max-height:520px)]:hidden"
    }, "分かった")), renderScreenNote('offering', 'ダイヤで絆経験値を直接あげられます', ['ダイヤと経験値の割合はトレーニングチケットと同じです（100ダイヤ＝経験値15）。', '上限に届いたら限界突破、Lv.100になったら転生まで続けて行えます。']), renderMonsterSortFilterBar({
      singleType: true
    }), React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, entries.length === 0 ? React.createElement(ScreenEmpty, {
      emoji: "🙏",
      lines: masuMons.length === 0 ? ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。'] : ['表示できるマスモンがいません。', '並べ替え・絞り込みの設定を見直してください。']
    }) : React.createElement("div", {
      className: "grid grid-cols-3 gap-2 pb-3"
    }, entries.map(({
      masu
    }) => {
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      if (!base) return null;
      return React.createElement("button", {
        key: masu.id,
        onClick: () => pick(masu.id),
        style: MONSTER_CARD_STYLE,
        className: `${MONSTER_CARD_CLASS} ${TEMPLE_CARD_CLASS}`
      }, renderMonsterCardBody({
        masu,
        base,
        status: React.createElement(ReincarnateBadge, {
          count: masu.reincarnateCount,
          className: "is-inline"
        })
      }));
    }))));
  }
  const normalized = normalizeMasuProgression(selected);
  const base = ALL_PLAYER_MONSTERS[selected.baseId];
  const lvl = masuBondLevelInfo(selected);
  const psyche = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const stepBtn = 'mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 text-[12px] font-black active:scale-95 disabled:opacity-30';
  const fmt = n => Number(n || 0).toLocaleString();
  const row = (label, value, cls = 'text-slate-200') => React.createElement("div", {
    className: "flex justify-between gap-2 text-[11px] font-bold"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, label), React.createElement("span", {
    className: `font-mono font-black ${cls}`
  }, value));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "お布施",
    accent: "text-violet-300",
    onBack: () => {
      setSelectedId(null);
      resetInputs();
    },
    backLabel: "お布施の一覧へ戻る",
    disabled: busy || !!fx
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-3 pb-2`
  }, React.createElement(TempleBand, {
    mon: React.createElement(DyedMonsterImage, {
      baseId: selected.baseId,
      src: base?.imgUrl || base?.iconUrl,
      alt: selected.name,
      masuColors: getMasuColors(selected)
    }),
    plate: React.createElement(React.Fragment, null, React.createElement("span", null, React.createElement("b", null, selected.name)), React.createElement("span", null, "絆Lv.", React.createElement("b", null, lvl.level), " / 上限Lv.", normalized.levelCap), React.createElement("span", null, "限界突破 ", normalized.rebirthCount, "回 ・ 転生 ", normalized.reincarnateCount, "回"))
  }), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("div", {
    className: SCREEN_PANEL_FLAT_CLASS
  }, React.createElement("div", {
    className: "text-[10px] font-bold text-slate-400"
  }, "所持ダイヤ"), React.createElement("div", {
    className: "flex items-center gap-1 font-mono font-black text-amber-300"
  }, React.createElement(Gem, {
    size: 13
  }), fmt(gold))), React.createElement("div", {
    className: SCREEN_PANEL_FLAT_CLASS
  }, React.createElement("div", {
    className: "text-[10px] font-bold text-slate-400"
  }, "虹のプシュケー"), React.createElement("div", {
    className: "font-mono font-black text-violet-200"
  }, fmt(psyche), "個"))), React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5",
    role: "tablist"
  }, OFFERING_MODES.map(key => React.createElement("button", {
    key: key,
    role: "tab",
    "aria-selected": mode === key,
    onClick: () => {
      setMode(key);
      setError('');
    },
    className: `min-h-[44px] rounded-xl text-xs font-black active:scale-95 ${mode === key ? 'bg-violet-600 text-white' : 'bg-slate-900 border border-slate-700 text-slate-300'}`
  }, OFFERING_TAB_LABELS[key]))), React.createElement("div", {
    className: "mh-panel rounded-2xl border border-white/10 bg-slate-900/70 p-3 space-y-2"
  }, mode === 'diamonds' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "text-[11px] font-black text-slate-300"
  }, "使うダイヤ（自由に入力できます）"), React.createElement("input", {
    type: "text",
    inputMode: "numeric",
    pattern: "[0-9]*",
    enterKeyHint: "done",
    autoComplete: "off",
    "data-offering-diamond-input": true,
    "aria-label": "お布施に使うダイヤ",
    value: diamondText === '' ? '' : diamondAmount.toLocaleString(),
    placeholder: "0",
    onChange: e => setDiamondText(e.target.value),
    className: "w-full min-h-[48px] rounded-xl border border-slate-600 bg-black/50 p-3 text-right font-mono text-lg font-black text-white outline-none focus:border-violet-300"
  }), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5"
  }, OFFERING_DIAMOND_STEPS.map(step => React.createElement("button", {
    key: step,
    className: `${stepBtn} whitespace-nowrap px-1 max-[359px]:text-[11px] max-[359px]:tracking-tight`,
    onClick: () => setDiamondText(String(Math.min(limits.maxDiamonds, diamondAmount + step)))
  }, "+", fmt(step)))), React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, React.createElement("button", {
    className: stepBtn,
    onClick: () => setDiamondText('')
  }, "クリア"), React.createElement("button", {
    className: stepBtn,
    disabled: limits.maxDiamonds <= 0,
    onClick: () => setDiamondText(String(limits.maxDiamonds))
  }, "MAX（", fmt(limits.maxDiamonds), "）"))), mode === 'levels' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "text-[11px] font-black text-slate-300"
  }, "上げるレベル（いまのLvから）"), React.createElement("div", {
    className: "flex items-center justify-center gap-1.5 font-mono text-2xl font-black text-white"
  }, "+", React.createElement(CountInput, {
    value: amount,
    max: limits.maxLevels,
    onChange: setLevels,
    unit: "レベル",
    label: "上げるレベル",
    className: "w-24"
  }), React.createElement("span", {
    className: "ml-1 text-sm text-slate-400"
  }, "→ Lv.", lvl.level + amount)), React.createElement("div", {
    className: "grid grid-cols-6 gap-1.5"
  }, [...OFFERING_LEVEL_STEPS].reverse().map(step => React.createElement("button", {
    key: `m${step}`,
    className: stepBtn,
    disabled: amount <= 1,
    onClick: () => setLevels(Math.max(1, amount - step))
  }, "-", step)), OFFERING_LEVEL_STEPS.map(step => React.createElement("button", {
    key: `p${step}`,
    className: stepBtn,
    disabled: amount >= limits.maxLevels,
    onClick: () => setLevels(Math.min(limits.maxLevels, amount + step))
  }, "+", step))), React.createElement("button", {
    className: `${stepBtn} w-full`,
    disabled: limits.maxLevels <= 0,
    onClick: () => setLevels(limits.maxLevels)
  }, "MAX（+", fmt(limits.maxLevels), "レベル）")), mode === 'reincarnate' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "text-[11px] font-black text-slate-300"
  }, "転生する回数"), React.createElement("div", {
    className: "text-[10px] font-bold leading-relaxed text-slate-400"
  }, "Lv.", REINCARNATE_MIN_LEVEL, "未満なら先に経験値を与え、Lv.", REINCARNATE_MIN_LEVEL, "以上になったところで転生します。これを回数ぶん続けます。固有技は「あとで決める」（固有技ポイント+1）になります。"), React.createElement("div", {
    className: "flex items-center justify-center gap-1.5 font-mono text-2xl font-black text-white"
  }, React.createElement(CountInput, {
    value: amount,
    max: limits.maxTimes,
    onChange: setTimes,
    unit: "回",
    label: "転生する回数",
    className: "w-24"
  }), React.createElement("span", {
    className: "ml-1 text-sm text-slate-400"
  }, "回")), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5"
  }, React.createElement("button", {
    className: stepBtn,
    disabled: amount <= 1,
    onClick: () => setTimes(Math.max(1, amount - 10))
  }, "-10"), React.createElement("button", {
    className: stepBtn,
    disabled: amount <= 1,
    onClick: () => setTimes(Math.max(1, amount - 1))
  }, "-1"), React.createElement("button", {
    className: stepBtn,
    disabled: amount >= limits.maxTimes,
    onClick: () => setTimes(Math.min(limits.maxTimes, amount + 1))
  }, "+1"), React.createElement("button", {
    className: stepBtn,
    disabled: amount >= limits.maxTimes,
    onClick: () => setTimes(Math.min(limits.maxTimes, amount + 10))
  }, "+10")), React.createElement("button", {
    className: `${stepBtn} w-full`,
    disabled: limits.maxTimes <= 0,
    onClick: () => setTimes(limits.maxTimes)
  }, "MAX（", fmt(limits.maxTimes), "回）")), React.createElement("label", {
    className: "flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 text-[11px] font-black text-slate-200"
  }, React.createElement("input", {
    type: "checkbox",
    checked: autoBreak,
    onChange: e => setAutoBreak(e.target.checked),
    className: "h-5 w-5"
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, "上限に届いたら限界突破も続ける", React.createElement("small", {
    className: "block text-[9px] font-bold text-slate-400"
  }, "ダイヤ（Lv×", REBIRTH_COST_PER_LEVEL, "）と虹のプシュケーを使います。固有技はポイントとして残します")))), plan && React.createElement("div", {
    className: "mh-panel rounded-2xl border border-violet-400/30 bg-slate-950/70 p-3 space-y-1.5"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-violet-200"
  }, "この内容でお布施すると"), row('絆Lv', `Lv.${plan.fromLevel} → Lv.${plan.toLevel}`, 'text-pink-300'), row('絆経験値', `+${fmt(plan.xpGained)}`, 'text-emerald-300'), plan.gainedPoints > 0 && row('強化ポイント', `+${fmt(plan.gainedPoints)}`, 'text-amber-300'), plan.breakthroughs > 0 && row('限界突破', `${plan.breakthroughs}回（上限Lv.${plan.fromCap} → ${plan.toCap}）`, 'text-violet-200'), plan.reincarnations > 0 && row('転生', `${plan.reincarnations}回`, 'text-violet-200'), React.createElement("div", {
    className: "my-1 border-t border-white/10"
  }), row('お布施（経験値ぶん）', `${fmt(plan.xpDiamonds)} ダイヤ`), plan.breakthroughs > 0 && row('限界突破', `${fmt(plan.breakDiamonds)} ダイヤ ＋ プシュケー${fmt(plan.psycheUsed)}個`), plan.reincarnations > 0 && row('転生', `${fmt(plan.reincDiamonds)} ダイヤ`), row('合計', `${fmt(plan.spent)} ダイヤ`, 'text-amber-300'), row('お布施後の所持', `${fmt(plan.nextGold)} ダイヤ${plan.psycheUsed > 0 ? ` ／ プシュケー${fmt(psyche - plan.psycheUsed)}個` : ''}`), (plan.stopMessage || plan.reason) && React.createElement("div", {
    className: "rounded-lg bg-amber-500/10 p-2 text-[10px] font-bold leading-relaxed text-amber-200"
  }, plan.changed ? plan.stopMessage : plan.reason, plan.stopDetail && plan.stopReason !== 'none' ? `（${plan.stopDetail}）` : '')), error && React.createElement("div", {
    className: "text-red-300 text-[11px] font-bold"
  }, error)), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement("button", {
    disabled: !plan?.ok || busy,
    onClick: () => needsConfirm ? setConfirmOpen(true) : run(),
    className: "mh-button mh-button-primary w-full min-h-[52px] rounded-2xl bg-violet-600 text-sm font-black active:scale-[.98] disabled:opacity-30"
  }, "お布施する")), confirmOpen && plan && React.createElement(ConfirmSheet, {
    title: "この内容でお布施しますか？",
    message: `${plan.breakthroughs > 0 ? `限界突破 ${plan.breakthroughs}回\n` : ''}${plan.reincarnations > 0 ? `転生 ${plan.reincarnations}回（強化の振り直しになります）\n` : ''}合計 ${fmt(plan.spent)} ダイヤ${plan.psycheUsed > 0 ? ` ・ プシュケー${fmt(plan.psycheUsed)}個` : ''} を使います。\n元には戻せません。`,
    confirmLabel: "お布施する",
    onConfirm: run,
    onCancel: () => setConfirmOpen(false)
  }), fx && React.createElement(MasuOfferingAnimation, {
    fx: fx,
    onFinish: () => {
      setDone(fx.plan);
      setFx(null);
    }
  }), done && !fx && React.createElement(ModalFrame, {
    label: "お布施の結果",
    border: "border-violet-400/70",
    onClose: () => setDone(null)
  }, React.createElement("h3", {
    className: "text-center text-base font-black text-violet-200"
  }, "お布施をしました"), React.createElement("div", {
    className: "mt-3 space-y-1.5"
  }, row('絆Lv', `Lv.${done.fromLevel} → Lv.${done.toLevel}`, 'text-pink-300'), row('絆経験値', `+${fmt(done.xpGained)}`, 'text-emerald-300'), done.gainedPoints > 0 && row('強化ポイント', `+${fmt(done.gainedPoints)}`, 'text-amber-300'), done.breakthroughs > 0 && row('限界突破', `${done.breakthroughs}回（上限Lv.${done.toCap}）`, 'text-violet-200'), done.reincarnations > 0 && row('転生', `${done.reincarnations}回`, 'text-violet-200'), row('使ったダイヤ', fmt(done.spent), 'text-amber-300')), React.createElement("div", {
    className: "mt-4"
  }, React.createElement(ModalCloseButton, {
    onClick: () => setDone(null),
    label: "閉じる"
  }))));
}
function MasuOfferingAnimation({
  fx,
  onFinish
}) {
  const {
    plan,
    baseId,
    name,
    colors,
    src
  } = fx;
  const reduced = prefersReducedMotion();
  const total = reduced ? 900 : 4200;
  const [shown, setShown] = useState(plan.fromLevel);
  useEffect(() => {
    const start = Date.now(),
      rampMs = reduced ? 300 : 2600;
    const tick = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / rampMs),
        eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(plan.fromLevel + (plan.toLevel - plan.fromLevel) * eased));
      if (t >= 1) clearInterval(tick);
    }, 40);
    const end = setTimeout(onFinish, total);
    return () => {
      clearInterval(tick);
      clearTimeout(end);
    };
  }, []);
  const up = plan.toLevel - plan.fromLevel;
  return React.createElement("div", {
    className: "mh-offering-animation",
    role: "status",
    "aria-live": "polite",
    "aria-label": "お布施の演出",
    onClick: onFinish
  }, React.createElement("div", {
    className: "mh-offering-beams",
    "aria-hidden": "true"
  }, Array.from({
    length: 7
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))), React.createElement("div", {
    className: "mh-offering-ring",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-offering-gems",
    "aria-hidden": "true"
  }, Array.from({
    length: 14
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }, React.createElement(Gem, {
    size: 16
  })))), React.createElement("div", {
    className: "mh-offering-mon"
  }, React.createElement(DyedMonsterImage, {
    baseId: baseId,
    src: src,
    alt: name,
    masuColors: colors,
    className: "w-full h-full object-contain"
  })), plan.reincarnations > 0 && React.createElement("div", {
    className: "mh-offering-flash",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "mh-offering-copy"
  }, React.createElement("div", {
    className: "mh-offering-title"
  }, plan.reincarnations > 0 ? 'お布施 ＆ 転生' : plan.breakthroughs > 0 ? 'お布施 ＆ 限界突破' : 'お布施'), React.createElement("div", {
    className: "mh-offering-level"
  }, "Lv.", React.createElement("b", null, shown)), React.createElement("div", {
    className: "mh-offering-xp"
  }, "絆経験値 +", plan.xpGained.toLocaleString()), up > 0 && React.createElement("div", {
    className: "mh-offering-up"
  }, "LEVEL UP! +", up), plan.breakthroughs > 0 && React.createElement("div", {
    className: "mh-offering-badge"
  }, "限界突破 ×", plan.breakthroughs, "\u3000上限 Lv.", plan.fromCap, " → ", plan.toCap), plan.reincarnations > 0 && React.createElement("div", {
    className: "mh-offering-badge is-reincarnate"
  }, "転生 ×", plan.reincarnations), plan.gainedPoints > 0 && React.createElement("div", {
    className: "mh-offering-points"
  }, "強化ポイント +", plan.gainedPoints.toLocaleString())), React.createElement("div", {
    className: "mh-offering-skip"
  }, "タップでスキップ"));
}
function MasuSoulTraitsScreen({
  commitSoulCrystalUse,
  setSoulCrystalOpen,
  soulCrystalOpen,
  commitSoulTraitRespec,
  commitSoulTraitUpgrade,
  getMasuMon,
  masuMonDetail,
  monsterRosterIds,
  onClose,
  ownedItems,
  setSoulTraitDraftLevels,
  setSoulTraitError,
  setSoulTraitRespecOpen,
  setSoulTraitSelectedId,
  setSoulTraitTab,
  soulTraitDraftLevels,
  soulTraitError,
  soulTraitProcessingRef,
  soulTraitRespecOpen,
  soulTraitSelectedId,
  soulTraitTab
}) {
  const sourceMasu = masuMonDetail ? getMasuMon(masuMonDetail.id) || masuMonDetail : null;
  if (!sourceMasu) return null;
  const masu = normalizeMasuProgression(sourceMasu);
  const level = masuBondLevelInfo(masu).level;
  const unlocked = masu.soulRankStage >= 1;
  const stageStep = soulRankEvolutionForStage(masu.soulRankStage);
  const stageLabel = stageStep?.label || '魂格未解放';
  const accent = stageStep?.accent || '#94a3b8';
  const earned = soulPointEarned(masu);
  const spent = soulTraitSpentPoints(masu);
  const available = soulTraitAvailablePoints(masu);
  const scrollHave = ownedItemCount(ownedItems, SOUL_RANK_RESPEC_ITEM_ID);
  const crystalHave = ownedItemCount(ownedItems, SOUL_CRYSTAL_ITEM_ID);
  const bonusPoints = normalizeSoulBonusPoints(masu.soulBonusPoints);
  const traits = SOUL_TRAIT_DEFINITIONS.filter(trait => trait.category === soulTraitTab);
  const selected = soulTraitSelectedId ? SOUL_TRAIT_BY_ID[soulTraitSelectedId] : null;
  const maxUpgrade = selected ? maxSoulTraitUpgradeLevels(masu, selected.id) : 0;
  const draft = selected ? Math.max(0, Math.min(maxUpgrade, Math.floor(Number(soulTraitDraftLevels) || 0))) : 0;
  const currentLevel = selected ? soulTraitLevel(masu, selected.id) : 0;
  const currentEffect = selected ? soulTraitEffectValue(masu, selected.id) : 0;
  const afterLevel = selected ? currentLevel + draft : 0;
  const afterEffect = selected ? afterLevel * selected.effectPerLevel : 0;
  const draftCost = selected ? draft * selected.costPerLevel : 0;
  const closeScreen = () => {
    onClose();
  };
  const openTrait = trait => {
    const max = maxSoulTraitUpgradeLevels(masu, trait.id);
    setSoulTraitSelectedId(trait.id);
    setSoulTraitDraftLevels(max > 0 ? 1 : 0);
    setSoulTraitError('');
  };
  const addDraft = amount => setSoulTraitDraftLevels(prev => Math.max(0, Math.min(maxUpgrade, Math.floor(Number(prev) || 0) + amount)));
  const rosterSoulMasus = monsterRosterIds.filter(entry => String(entry || '').startsWith('masu:')).map(entry => getMasuMon(String(entry).slice(5))).filter(Boolean);
  const inCurrentRoster = rosterSoulMasus.some(entry => String(entry.id) === String(masu.id));
  const currentPartyPreview = inCurrentRoster ? soulTraitPartyPreview(rosterSoulMasus) : null;
  const draftUpgrade = selected && draft > 0 ? buildSoulTraitUpgrade(masu, selected.id, draft) : null;
  const afterPartyPreview = currentPartyPreview && draftUpgrade ? soulTraitPartyPreview(rosterSoulMasus.map(entry => String(entry.id) === String(masu.id) ? draftUpgrade.nextMasu : entry)) : currentPartyPreview;
  const pctText = value => `${(Number(value) || 0).toFixed(1).replace(/\.0$/, '')}%`;
  const partyPreviewRows = currentPartyPreview && afterPartyPreview ? [{
    label: '最終被ダメ軽減',
    before: currentPartyPreview.damageReduction,
    after: afterPartyPreview.damageReduction,
    format: pctText
  }, {
    label: '回避E',
    before: currentPartyPreview.evasion,
    after: afterPartyPreview.evasion,
    format: pctText
  }, {
    label: '反射R',
    before: currentPartyPreview.reflect,
    after: afterPartyPreview.reflect,
    format: pctText
  }, {
    label: '吸収A',
    before: currentPartyPreview.absorb,
    after: afterPartyPreview.absorb,
    format: pctText
  }, {
    label: '特殊防御',
    before: currentPartyPreview.specialDefenseRate,
    after: afterPartyPreview.specialDefenseRate,
    format: pctText
  }, {
    label: '威圧',
    before: currentPartyPreview.intimidate,
    after: afterPartyPreview.intimidate,
    format: pctText
  }, {
    label: '自動ガッツ回復',
    before: (currentPartyPreview.autoGutsMultiplier - 1) * 100,
    after: (afterPartyPreview.autoGutsMultiplier - 1) * 100,
    format: pctText
  }, {
    label: 'カード増加',
    before: currentPartyPreview.coordinationCardBonus,
    after: afterPartyPreview.coordinationCardBonus,
    format: value => `+${value}枚`
  }].filter(row => Math.abs(row.after - row.before) > 1e-9) : [];
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-soul-trait-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "魂格特性",
    accent: "text-sky-200",
    onBack: closeScreen,
    backLabel: "マスモン詳細へ戻る",
    note: React.createElement("span", {
      className: "text-[11px] font-black text-slate-300"
    }, masu.name),
    right: React.createElement("div", {
      className: "text-right"
    }, React.createElement("div", {
      className: "text-[11px] font-black",
      style: {
        color: accent
      }
    }, stageLabel), React.createElement("div", {
      className: "text-[10px] font-mono font-bold text-slate-400"
    }, "Lv.", level))
  }), React.createElement("div", {
    className: "shrink-0 grid grid-cols-3 gap-1.5 mb-2"
  }, React.createElement("div", {
    className: "rounded-xl border border-white/10 bg-sky-950/30 px-2 py-2 text-center"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400 font-black"
  }, "未使用 魂格P"), React.createElement("div", {
    className: "text-lg font-black text-sky-300"
  }, available)), React.createElement("div", {
    className: "rounded-xl border border-white/10 bg-violet-950/30 px-2 py-2 text-center"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400 font-black"
  }, "使用済み"), React.createElement("div", {
    className: "text-lg font-black text-violet-300"
  }, spent)), React.createElement("div", {
    className: "rounded-xl border border-white/10 bg-amber-950/30 px-2 py-2 text-center"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400 font-black"
  }, "総獲得"), React.createElement("div", {
    className: "text-lg font-black text-amber-300"
  }, earned))), inCurrentRoster ? React.createElement("div", {
    "data-soul-trait-party-preview": true,
    className: "shrink-0 mb-2 rounded-xl border border-emerald-500/60 bg-emerald-950/20 px-3 py-2"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-emerald-200"
  }, "現在の編成セット内・合成後効果"), React.createElement("div", {
    className: "text-[10px] font-black text-slate-400"
  }, "マスモン ", rosterSoulMasus.length, "体")), React.createElement("div", {
    className: "mt-1 grid grid-cols-4 gap-1 text-center"
  }, React.createElement("div", {
    className: "rounded-xl bg-black/30 p-1"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400"
  }, "被ダメ軽減"), React.createElement("div", {
    className: "text-[11px] font-black text-emerald-300"
  }, pctText(currentPartyPreview.damageReduction))), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-1"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400"
  }, "特殊防御"), React.createElement("div", {
    className: "text-[11px] font-black text-cyan-300"
  }, pctText(currentPartyPreview.specialDefenseRate))), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-1"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400"
  }, "威圧"), React.createElement("div", {
    className: "text-[11px] font-black text-violet-300"
  }, pctText(currentPartyPreview.intimidate))), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-1"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400"
  }, "カード"), React.createElement("div", {
    className: "text-[11px] font-black text-amber-300"
  }, "+", currentPartyPreview.coordinationCardBonus))), React.createElement("div", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400"
  }, "回避E ", pctText(currentPartyPreview.evasion), " ／ 反射R ", pctText(currentPartyPreview.reflect), " ／ 吸収A ", pctText(currentPartyPreview.absorb), " ／ 自動ガッツ回復 ×", currentPartyPreview.autoGutsMultiplier.toFixed(3), "。実戦では実際に参加した個体だけで再計算します。")) : React.createElement("div", {
    "data-soul-trait-party-preview-empty": true,
    className: "shrink-0 mb-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center text-[10px] font-bold text-slate-400"
  }, "この個体は現在の編成セットに入っていないため、合成後効果プレビューは表示しません。"), !unlocked && React.createElement("div", {
    "data-soul-trait-locked": true,
    className: "shrink-0 mb-2 rounded-xl border border-amber-500/60 bg-amber-950/30 px-3 py-2 text-center text-[10px] font-black text-amber-200"
  }, "Lv500到達＋魂格進化Ⅰで解放", React.createElement("br", null), React.createElement("span", {
    className: "text-[10px] font-bold text-slate-300"
  }, "特性一覧と必要魂格Pは先に確認できます")), React.createElement("div", {
    className: "mb-2 grid shrink-0 gap-2",
    role: "tablist",
    "aria-label": "魂格特性カテゴリ",
    style: {
      gridTemplateColumns: `repeat(${Math.max(1, SOUL_TRAIT_CATEGORIES.length)},minmax(0,1fr))`
    }
  }, SOUL_TRAIT_CATEGORIES.map(category => React.createElement("button", {
    key: category.id,
    type: "button",
    role: "tab",
    "aria-selected": soulTraitTab === category.id,
    onClick: () => {
      setSoulTraitTab(category.id);
      setSoulTraitSelectedId(null);
      setSoulTraitDraftLevels(0);
    },
    className: `min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight active:scale-95 ${soulTraitTab === category.id ? 'bg-sky-600 text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
    style: soulTraitTab === category.id ? {
      boxShadow: '0 3px 12px #0006'
    } : undefined
  }, category.label))), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-3`
  }, traits.length === 0 && React.createElement(ScreenEmpty, {
    emoji: "🔮",
    lines: ['このカテゴリの魂格特性はまだありません。', 'ほかのカテゴリを選んでください。']
  }), traits.map(trait => {
    const traitLevel = soulTraitLevel(masu, trait.id);
    const effect = soulTraitEffectValue(masu, trait.id);
    const maxed = Number.isFinite(trait.maxLevel) && traitLevel >= trait.maxLevel;
    return React.createElement("button", {
      type: "button",
      key: trait.id,
      "data-soul-trait-card": trait.id,
      onClick: () => openTrait(trait),
      className: "w-full min-h-[72px] mh-panel rounded-2xl border border-white/10 bg-slate-900 p-3 text-left active:scale-[.99]"
    }, React.createElement("div", {
      className: "flex items-start justify-between gap-2"
    }, React.createElement("div", {
      className: "min-w-0"
    }, React.createElement("div", {
      className: "text-[12px] font-black text-white"
    }, trait.name), React.createElement("div", {
      className: "mt-0.5 text-[10px] font-bold leading-relaxed text-slate-400"
    }, helpWrap(trait.desc))), React.createElement("div", {
      className: "shrink-0 text-right"
    }, React.createElement("div", {
      className: "text-[10px] font-black text-sky-300"
    }, traitLevel > 0 ? `Lv.${traitLevel}` : '未習得'), traitLevel > 0 && React.createElement("div", {
      className: "text-[10px] font-mono font-black text-emerald-300"
    }, formatSoulTraitEffect(trait, effect)))), React.createElement("div", {
      className: "mt-2 flex items-center justify-between gap-2 text-[10px] font-black"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, trait.id === 'coordination' ? '習得' : '1段階', " ", trait.costPerLevel, "P"), React.createElement("span", {
      className: maxed ? 'text-amber-300' : unlocked && maxSoulTraitUpgradeLevels(masu, trait.id) > 0 ? 'text-sky-300' : 'text-slate-400'
    }, maxed ? 'MAX' : unlocked ? 'タップして強化' : '閲覧のみ')));
  }), React.createElement("div", {
    className: "rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] font-bold leading-relaxed text-slate-400"
  }, "魂格特性による総合力加算：使用済み魂格P ", spent, " × 10 = ", React.createElement("b", {
    className: "text-amber-300"
  }, "+", spent * 10), React.createElement("br", null), "実戦での合成後効果・攻撃予測への反映は、戦闘接続時に同じ特性データから計算します。")), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement("div", {
    className: "mb-2 flex items-center gap-2"
  }, React.createElement("div", {
    className: "min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-2"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-slate-400"
  }, SOUL_CRYSTAL_ITEM.emoji, " ", SOUL_CRYSTAL_ITEM.name), React.createElement("div", {
    className: `text-[11px] font-black ${crystalHave > 0 ? 'text-fuchsia-300' : 'text-slate-400'}`
  }, "所持 ", crystalHave, "個", bonusPoints > 0 ? `(使った分 +${bonusPoints}P)` : '')), React.createElement("button", {
    type: "button",
    "data-soul-crystal-open": true,
    disabled: crystalHave <= 0 || soulTraitProcessingRef.current,
    onClick: () => {
      setSoulTraitError('');
      setSoulCrystalOpen(true);
    },
    className: "min-h-[48px] shrink-0 rounded-xl bg-fuchsia-700 px-4 text-[11px] font-black text-white active:scale-95 disabled:opacity-30"
  }, "結晶を使う")), React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("div", {
    className: "min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-2"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-slate-400"
  }, "魂格再編の書"), React.createElement("div", {
    className: `text-[11px] font-black ${scrollHave > 0 ? 'text-cyan-300' : 'text-slate-400'}`
  }, "所持 ", scrollHave, "冊")), React.createElement("button", {
    type: "button",
    "data-soul-trait-respec-open": true,
    disabled: spent <= 0 && bonusPoints <= 0 || scrollHave <= 0 || soulTraitProcessingRef.current,
    onClick: () => {
      setSoulTraitError('');
      setSoulTraitRespecOpen(true);
    },
    className: "min-h-[48px] shrink-0 rounded-xl bg-cyan-700 px-4 text-[11px] font-black text-white active:scale-95 disabled:opacity-30"
  }, "全リセット"))), soulTraitError && React.createElement("div", {
    className: "shrink-0 mt-1 text-center text-[11px] font-black text-red-400"
  }, soulTraitError), selected && React.createElement("div", {
    className: "fixed inset-0 z-[32000] flex items-end justify-center bg-black/70 p-3",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${selected.name}の魂格特性強化`
  }, React.createElement("div", {
    "data-soul-trait-sheet": true,
    "data-soul-trait-upgrade-sheet": true,
    className: "w-full max-w-sm rounded-t-2xl border-2 border-sky-500/60 bg-slate-950 p-4 shadow-2xl",
    style: {
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "flex items-start justify-between gap-2"
  }, React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black text-sky-300"
  }, "魂格特性"), React.createElement("div", {
    className: "text-lg font-black"
  }, selected.name), React.createElement("div", {
    className: "mt-1 text-[10px] font-bold text-slate-400"
  }, selected.desc)), React.createElement("button", {
    type: "button",
    onClick: () => {
      setSoulTraitSelectedId(null);
      setSoulTraitDraftLevels(0);
      setSoulTraitError('');
    },
    className: "flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-white/10 px-3 text-[11px] font-black text-slate-200 active:scale-90"
  }, "閉じる")), React.createElement("div", {
    className: "mt-3 grid grid-cols-2 gap-2 text-center"
  }, React.createElement("div", {
    className: "rounded-xl border border-white/10 bg-black/30 p-2"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400 font-black"
  }, "現在"), React.createElement("div", {
    className: "text-[13px] font-black text-white"
  }, "Lv.", currentLevel), React.createElement("div", {
    className: "text-[10px] font-mono font-black text-sky-300"
  }, formatSoulTraitEffect(selected, currentEffect))), React.createElement("div", {
    className: "rounded-xl border border-emerald-500/60 bg-emerald-950/20 p-2"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400 font-black"
  }, "強化後"), React.createElement("div", {
    className: "text-[13px] font-black text-white"
  }, "Lv.", afterLevel), React.createElement("div", {
    className: "text-[10px] font-mono font-black text-emerald-300"
  }, formatSoulTraitEffect(selected, afterEffect)))), partyPreviewRows.length > 0 && React.createElement("div", {
    "data-soul-trait-before-after": true,
    className: "mt-2 rounded-xl border border-emerald-500/60 bg-emerald-950/20 p-2"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-emerald-200 mb-1"
  }, "現在編成の実戦値プレビュー"), React.createElement("div", {
    className: "space-y-1"
  }, partyPreviewRows.map(row => React.createElement("div", {
    key: row.label,
    className: "flex items-center justify-between gap-2 text-[11px] font-black"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, row.label), React.createElement("span", null, React.createElement("b", {
    className: "text-slate-300"
  }, row.format(row.before)), React.createElement("span", {
    className: "mx-1 text-slate-400"
  }, "→"), React.createElement("b", {
    className: "text-emerald-300"
  }, row.format(row.after))))))), React.createElement("div", {
    className: "mt-2 rounded-xl border border-white/10 bg-black/30 p-2 text-[11px] font-bold"
  }, React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "1段階の効果"), React.createElement("b", null, formatSoulTraitEffect(selected, selected.effectPerLevel))), React.createElement("div", {
    className: "mt-1 flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "1段階の必要P"), React.createElement("b", null, selected.costPerLevel, "P")), React.createElement("div", {
    className: "mt-1 flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "消費魂格P"), React.createElement("b", {
    className: "text-amber-300"
  }, draftCost, "P")), React.createElement("div", {
    className: "mt-1 flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "強化後の未使用P"), React.createElement("b", {
    className: "text-sky-300"
  }, Math.max(0, available - draftCost), "P"))), !unlocked ? React.createElement("div", {
    className: "mt-3 rounded-xl border border-amber-500/60 bg-amber-950/30 px-3 py-3 text-center text-[10px] font-black text-amber-200"
  }, "Lv500到達＋魂格進化Ⅰで強化操作が解放されます") : selected.id === 'coordination' ? React.createElement("button", {
    type: "button",
    "data-soul-trait-learn": true,
    "data-soul-trait-learn-coordination": true,
    disabled: maxUpgrade <= 0 || soulTraitProcessingRef.current,
    onClick: () => commitSoulTraitUpgrade(masu.id, selected.id, 1),
    className: "mh-button mh-button-primary mt-3 min-h-[52px] w-full rounded-2xl bg-sky-500 text-slate-950 text-[12px] font-black active:scale-[.98] disabled:opacity-30"
  }, currentLevel >= 1 ? '習得済み' : '習得する 200P') : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-3 grid grid-cols-4 gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-soul-trait-minus-one": true,
    disabled: draft <= 0,
    onClick: () => addDraft(-1),
    className: "mh-button mh-button-secondary min-h-[48px] rounded-xl bg-slate-700 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "-1"), React.createElement("button", {
    type: "button",
    "data-soul-trait-plus-one": true,
    disabled: draft >= maxUpgrade,
    onClick: () => addDraft(1),
    className: "mh-button mh-button-secondary min-h-[48px] rounded-xl bg-sky-800 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "+1"), React.createElement("button", {
    type: "button",
    "data-soul-trait-plus-five": true,
    disabled: draft >= maxUpgrade,
    onClick: () => addDraft(5),
    className: "mh-button mh-button-secondary min-h-[48px] rounded-xl bg-sky-700 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "+5"), React.createElement("button", {
    type: "button",
    "data-soul-trait-max": true,
    disabled: maxUpgrade <= 0,
    onClick: () => setSoulTraitDraftLevels(maxUpgrade),
    className: "mh-button mh-button-secondary min-h-[48px] rounded-xl bg-violet-700 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "MAX")), React.createElement("div", {
    "data-soul-trait-draft-input": true,
    className: "my-2 flex items-center justify-center gap-1.5 text-[11px] font-black text-sky-200"
  }, "今回 +", React.createElement(CountInput, {
    value: draft,
    min: 0,
    max: maxUpgrade,
    onChange: n => setSoulTraitDraftLevels(n),
    unit: "段階",
    label: "上げる段階",
    className: "w-20"
  }), "段階"), React.createElement("button", {
    type: "button",
    "data-soul-trait-confirm": true,
    disabled: draft <= 0 || soulTraitProcessingRef.current,
    onClick: () => commitSoulTraitUpgrade(masu.id, selected.id, draft),
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl bg-sky-500 text-slate-950 text-[12px] font-black active:scale-[.98] disabled:opacity-30"
  }, "強化を決定")))), soulCrystalOpen && React.createElement("div", {
    className: "fixed inset-0 z-[32100] flex items-center justify-center bg-black/80 p-4",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "魂格の結晶を使う確認"
  }, React.createElement("div", {
    "data-soul-crystal-sheet": true,
    className: "w-full max-w-sm rounded-2xl border-2 border-fuchsia-500/60 bg-slate-950 p-5"
  }, React.createElement("div", {
    className: "text-center text-xl mb-1"
  }, SOUL_CRYSTAL_ITEM.emoji), React.createElement("h3", {
    className: "text-center text-base font-black text-fuchsia-200"
  }, "魂格の結晶を使う"), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-relaxed text-slate-300"
  }, "「", masu.name, "」の魂格Pが、使った結晶1個につき +1 されます。使った結晶はもとに戻せません。"), React.createElement("div", {
    className: "mt-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] font-black flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "総獲得 魂格P"), React.createElement("span", {
    className: "text-amber-300"
  }, "いま ", earned, "P")), React.createElement("div", {
    className: "mt-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] font-black flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "結晶の所持"), React.createElement("span", {
    className: "text-fuchsia-300"
  }, crystalHave, "個")), React.createElement("div", {
    className: "mt-4 grid grid-cols-1 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-soul-crystal-use-1": true,
    disabled: soulTraitProcessingRef.current || crystalHave < 1,
    onClick: () => commitSoulCrystalUse(masu.id, 1),
    className: "mh-button mh-button-primary min-h-[48px] rounded-xl bg-fuchsia-600 text-slate-950 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "1個使う(+1P)"), crystalHave >= 10 && React.createElement("button", {
    type: "button",
    "data-soul-crystal-use-10": true,
    disabled: soulTraitProcessingRef.current,
    onClick: () => commitSoulCrystalUse(masu.id, 10),
    className: "mh-button mh-button-primary min-h-[48px] rounded-xl bg-fuchsia-600 text-slate-950 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "10個使う(+10P)"), crystalHave > 1 && React.createElement("button", {
    type: "button",
    "data-soul-crystal-use-all": true,
    disabled: soulTraitProcessingRef.current,
    onClick: () => commitSoulCrystalUse(masu.id, crystalHave),
    className: "mh-button mh-button-primary min-h-[48px] rounded-xl bg-fuchsia-600 text-slate-950 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "全部使う(", crystalHave, "個・+", crystalHave, "P)"), React.createElement("button", {
    type: "button",
    disabled: soulTraitProcessingRef.current,
    onClick: () => setSoulCrystalOpen(false),
    className: "mh-button mh-button-secondary min-h-[48px] rounded-xl bg-slate-700 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "キャンセル")))), soulTraitRespecOpen && React.createElement("div", {
    className: "fixed inset-0 z-[32100] flex items-center justify-center bg-black/80 p-4",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "魂格特性の全リセット確認"
  }, React.createElement("div", {
    "data-soul-trait-respec-sheet": true,
    className: "w-full max-w-sm rounded-2xl border-2 border-cyan-500/60 bg-slate-950 p-5"
  }, React.createElement("div", {
    className: "text-center text-xl mb-1"
  }, "🌀"), React.createElement("h3", {
    className: "text-center text-base font-black text-cyan-200"
  }, "魂格特性を全リセット"), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-relaxed text-slate-300"
  }, spent > 0 ? React.createElement(React.Fragment, null, "「", masu.name, "」が使用した魂格P ", React.createElement("b", {
    className: "text-amber-300"
  }, spent, "P"), " を全て未使用へ戻します。") : React.createElement(React.Fragment, null, "「", masu.name, "」は、魂格特性にはまだ振っていません。"), "魂格段階・Lv・最高初到達Lvは変わりません。"), bonusPoints > 0 && React.createElement("p", {
    "data-soul-trait-respec-crystal": bonusPoints,
    className: "mt-2 rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/40 px-3 py-2 text-[10px] font-black leading-relaxed text-fuchsia-100"
  }, "🔮 魂格の結晶 ", React.createElement("b", {
    className: "text-fuchsia-200"
  }, bonusPoints, "個"), " が持ち物に戻ります。結晶で増やした魂格P ", bonusPoints, "P はこのモンスターから無くなり、戻った結晶はほかのマスモンにも使えます。"), React.createElement("div", {
    className: "mt-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] font-black flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "魂格再編の書"), React.createElement("span", {
    className: "text-cyan-300"
  }, scrollHave, " → ", Math.max(0, scrollHave - 1), "冊")), bonusPoints > 0 && React.createElement("div", {
    className: "mt-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] font-black flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "魂格の結晶"), React.createElement("span", {
    className: "text-fuchsia-300"
  }, crystalHave, " → ", crystalHave + bonusPoints, "個")), bonusPoints > 0 && React.createElement("div", {
    className: "mt-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] font-black flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "このモンスターの魂格P(獲得済み)"), React.createElement("span", {
    className: "text-amber-300"
  }, earned, " → ", Math.max(0, earned - bonusPoints), "P")), React.createElement("div", {
    className: "mt-4 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    disabled: soulTraitProcessingRef.current,
    onClick: () => setSoulTraitRespecOpen(false),
    className: "mh-button mh-button-secondary min-h-[48px] rounded-xl bg-slate-700 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    "data-soul-trait-respec-confirm": true,
    disabled: soulTraitProcessingRef.current,
    onClick: () => commitSoulTraitRespec(masu.id),
    className: "mh-button mh-button-primary min-h-[48px] rounded-xl bg-cyan-600 text-slate-950 text-[11px] font-black active:scale-95 disabled:opacity-30"
  }, "1冊使って再編")))));
}
function UniqueBoostSheet({
  masu,
  skillKey,
  onClose,
  onCommit
}) {
  const [tab, setTab] = useState('attack');
  const [draft, setDraft] = useState({});
  const [helpId, setHelpId] = useState(null);
  if (!masu || !skillKey) return null;
  const normalized = normalizeMasuProgression(masu);
  const monId = uniqueBoostMonIdOfKey(normalized, skillKey);
  const level = uniqueBoostSkillLevelOf(normalized, skillKey);
  const base = ALL_PLAYER_MONSTERS[normalized.baseId];
  const uniqueDef = skillKey === OWN_UNIQUE_KEY ? base?.unique : (normalized.inheritedUniques || []).find(u => inheritedUniqueLevelKey(u) === skillKey);
  const skillName = uniqueSkillAtLevel(uniqueDef, level)?.name || uniqueDef?.name || '固有技';
  const current = uniqueBoostStepsOf(normalized, skillKey);
  const targetOf = id => Math.max(current[id] || 0, Math.floor(Number(draft[id]) || 0));
  const draftCost = UNIQUE_BOOST_DEFINITIONS.reduce((sum, def) => sum + (targetOf(def.id) - (current[def.id] || 0)) * def.stepCost, 0);
  const remaining = normalized.uniqueSkillPoints - draftCost;
  const setTarget = (def, target) => setDraft(prev => {
    const have = current[def.id] || 0;
    const now = Math.max(have, Math.floor(Number(prev[def.id]) || 0));
    const otherCost = draftCost - (now - have) * def.stepCost;
    const byPoints = have + Math.floor(Math.max(0, normalized.uniqueSkillPoints - otherCost) / def.stepCost);
    const next = Math.max(have, Math.min(target, uniqueBoostMaxSteps(def), byPoints));
    const out = {
      ...prev
    };
    if (next > have) out[def.id] = next;else delete out[def.id];
    return out;
  });
  const helpDef = helpId ? UNIQUE_BOOST_BY_ID[helpId] : null;
  const capText = def => def.maxValue != null && Number.isFinite(Number(def.maxValue)) ? `・最大${def.sign === -1 ? '−' : '+'}${def.maxValue}${def.unit}` : '';
  const stepText = def => `${def.stepCost.toLocaleString()}Pで${formatUniqueBoostValue(def, 1)}${capText(def)}`;
  const rows = UNIQUE_BOOST_DEFINITIONS.filter(def => def.tab === tab);
  return React.createElement("div", {
    className: "fixed inset-0 flex items-end sm:items-center justify-center",
    style: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(2,6,23,0.78)',
      zIndex: 31600
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${skillName}のオリジナル強化`,
    "data-unique-boost-sheet": true
  }, React.createElement("div", {
    "data-unique-boost-panel": true,
    className: "w-full max-w-md bg-slate-900 border-2 border-amber-500/80 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden [[data-mh-view-rotation=true]_&]:!max-h-full",
    style: {
      maxHeight: 'calc(var(--mh-vh) - env(safe-area-inset-top) - 12px)',
      paddingBottom: 'env(safe-area-inset-bottom)'
    }
  }, React.createElement("div", {
    "data-unique-boost-head": true,
    className: "shrink-0 px-4 pt-3 pb-2 border-b border-white/10 [@media(orientation:landscape)_and_(max-height:520px)]:pt-2 [[data-mh-view-rotation=true]_&]:pt-2 [@media(orientation:landscape)_and_(max-height:520px)]:pb-1.5 [[data-mh-view-rotation=true]_&]:pb-1.5"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2 min-w-0"
  }, React.createElement("div", {
    className: "min-w-0 flex items-baseline gap-1.5"
  }, React.createElement("span", {
    className: "truncate text-[15px] font-black text-white"
  }, skillName), React.createElement("span", {
    className: "shrink-0 text-[11px] font-mono font-black text-amber-300"
  }, "Lv.", level)), React.createElement("div", {
    className: "shrink-0 flex items-center gap-1 text-[11px] font-black text-amber-300"
  }, React.createElement(Sparkles, {
    size: 12
  }), "未使用 固有技P ", normalized.uniqueSkillPoints.toLocaleString())), React.createElement("div", {
    className: "mt-1.5 text-[12px] font-black text-amber-200 [@media(orientation:landscape)_and_(max-height:520px)]:hidden [[data-mh-view-rotation=true]_&]:hidden"
  }, "✨ オリジナル強化(この技だけに効きます)"), React.createElement("div", {
    className: "mt-0.5 text-[10px] font-bold leading-relaxed text-slate-400 [@media(orientation:landscape)_and_(max-height:520px)]:hidden [[data-mh-view-rotation=true]_&]:hidden"
  }, "Lv.8 になった固有技に、余った固有技Pで強化を積めます。合体でこの技を引き継ぐと、強化も一緒に引き継ぎます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2 [@media(orientation:landscape)_and_(max-height:520px)]:mt-1 [[data-mh-view-rotation=true]_&]:mt-1",
    role: "tablist"
  }, UNIQUE_BOOST_TABS.map(t => React.createElement("button", {
    key: t.id,
    type: "button",
    role: "tab",
    "aria-selected": tab === t.id,
    "data-unique-boost-tab": t.id,
    onClick: () => setTab(t.id),
    className: `min-h-[40px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[34px] [[data-mh-view-rotation=true]_&]:min-h-[34px] rounded-xl text-[12px] font-black border ${tab === t.id ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-300 border-white/10'}`
  }, t.label)))), React.createElement("div", {
    "data-unique-boost-rows": true,
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll px-3 py-2 space-y-2"
  }, rows.map(def => {
    const applies = uniqueBoostAppliesTo(def, monId);
    const have = current[def.id] || 0;
    const target = targetOf(def.id);
    const maxSteps = uniqueBoostMaxSteps(def);
    const canAdd = applies && target < maxSteps && remaining >= def.stepCost;
    return React.createElement("div", {
      key: def.id,
      "data-unique-boost-row": def.id,
      "data-unique-boost-applies": applies ? '1' : '0',
      className: `rounded-2xl border px-3 py-2 ${!applies ? 'border-white/5 bg-slate-900/60 opacity-50' : target > have ? 'border-amber-400/80 bg-amber-950/20' : 'border-white/10 bg-slate-800/50'}`
    }, React.createElement("div", {
      className: "flex items-start justify-between gap-2 min-w-0"
    }, React.createElement("div", {
      className: "min-w-0"
    }, React.createElement("div", {
      className: "flex items-center gap-1"
    }, React.createElement("span", {
      className: `text-[13px] font-black ${applies ? 'text-white' : 'text-slate-500'}`
    }, def.name), React.createElement("button", {
      type: "button",
      "aria-label": `${def.name}の説明`,
      onClick: () => setHelpId(def.id),
      className: "shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-slate-300 active:scale-90"
    }, React.createElement(HelpCircle, {
      size: 14
    }))), applies && React.createElement("div", {
      className: "text-[9px] font-bold text-slate-500"
    }, stepText(def))), React.createElement("div", {
      className: "shrink-0 text-right text-[12px] font-mono font-black"
    }, applies ? React.createElement("span", {
      className: target > have ? 'text-amber-300' : 'text-slate-300'
    }, formatUniqueBoostValue(def, have), " → ", formatUniqueBoostValue(def, target)) : React.createElement("span", {
      className: "text-[10px] font-sans text-slate-500"
    }, "この技には効果がありません"))), applies && React.createElement("div", {
      className: "mt-1.5 flex items-center justify-end gap-1.5"
    }, React.createElement("button", {
      type: "button",
      "aria-label": `${def.name}を1つ戻す`,
      disabled: target <= have,
      onClick: () => setTarget(def, target - 1),
      className: "min-w-[44px] min-h-[38px] px-2 rounded-xl bg-slate-800 border border-white/10 text-[12px] font-black text-white disabled:opacity-30"
    }, "−1"), React.createElement("button", {
      type: "button",
      "aria-label": `${def.name}を1つ上げる`,
      disabled: !canAdd,
      onClick: () => setTarget(def, target + 1),
      className: "min-w-[44px] min-h-[38px] px-2 rounded-xl bg-slate-800 border border-white/10 text-[12px] font-black text-white disabled:opacity-30"
    }, "+1"), maxSteps >= 10 && React.createElement("button", {
      type: "button",
      "aria-label": `${def.name}を10上げる`,
      disabled: !canAdd,
      onClick: () => setTarget(def, target + 10),
      className: "min-w-[44px] min-h-[38px] px-2 rounded-xl bg-slate-800 border border-white/10 text-[12px] font-black text-white disabled:opacity-30"
    }, "+10"), React.createElement("button", {
      type: "button",
      "aria-label": `${def.name}を上げられるだけ上げる`,
      disabled: !canAdd,
      onClick: () => setTarget(def, Infinity),
      className: "min-w-[44px] min-h-[38px] px-2 rounded-xl bg-slate-800 border border-white/10 text-[12px] font-black text-white disabled:opacity-30"
    }, "MAX")));
  })), React.createElement("div", {
    className: "shrink-0 px-4 pt-2 pb-3 border-t border-white/10 [@media(orientation:landscape)_and_(max-height:520px)]:pt-1 [[data-mh-view-rotation=true]_&]:pt-1 [@media(orientation:landscape)_and_(max-height:520px)]:pb-2 [[data-mh-view-rotation=true]_&]:pb-2"
  }, React.createElement("div", {
    className: "flex items-center justify-between text-[12px] font-black"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "残りP"), React.createElement("span", {
    className: "text-amber-300"
  }, remaining.toLocaleString())), React.createElement("div", {
    className: "mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2 [@media(orientation:landscape)_and_(max-height:520px)]:mt-1 [[data-mh-view-rotation=true]_&]:mt-1"
  }, React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "min-h-[48px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[40px] [[data-mh-view-rotation=true]_&]:min-h-[40px] rounded-2xl bg-slate-800 text-[13px] font-black text-white"
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    "data-unique-boost-commit": true,
    disabled: draftCost <= 0,
    onClick: () => {
      const plan = {};
      UNIQUE_BOOST_DEFINITIONS.forEach(def => {
        if (targetOf(def.id) > (current[def.id] || 0)) plan[def.id] = targetOf(def.id);
      });
      if (onCommit(plan)) {
        setDraft({});
        onClose();
      }
    },
    className: "min-h-[48px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[40px] [[data-mh-view-rotation=true]_&]:min-h-[40px] rounded-2xl bg-gradient-to-b from-amber-500 to-orange-700 text-[13px] font-black text-white disabled:opacity-40"
  }, "強化を確定")))), helpDef && React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-6",
    style: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(2,6,23,0.6)',
      zIndex: 31700
    },
    onClick: () => setHelpId(null),
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${helpDef.name}の説明`
  }, React.createElement("div", {
    className: "w-full max-w-xs rounded-2xl border border-amber-400/70 bg-slate-900 p-4",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "text-[14px] font-black text-amber-200"
  }, helpDef.name), React.createElement("div", {
    className: "mt-1 text-[12px] font-bold leading-relaxed text-slate-200"
  }, helpDef.desc), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold text-slate-400"
  }, stepText(helpDef)), !uniqueBoostAppliesTo(helpDef, monId) && React.createElement("div", {
    className: "mt-1 text-[11px] font-bold text-slate-500"
  }, "この技には効果がありません。"), React.createElement("button", {
    type: "button",
    onClick: () => setHelpId(null),
    className: "mt-3 w-full min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black text-white"
  }, "閉じる"))));
}
function MasuTranscendEnhanceScreen({
  commitTranscendExchange,
  commitTranscendFruit,
  commitTranscendPlan,
  getMasuMon,
  masuMonDetail,
  onBack,
  onMissing,
  onOpenAutoEnhance,
  ownedItems,
  renderPowerBadge,
  saveMissionProgress,
  setTranscendBulkUnit,
  setTranscendExchangeError,
  setTranscendExchangeOpen,
  setTranscendExchangeWant,
  setTranscendFruitConfirmAmount,
  setTranscendFruitError,
  setTranscendFruitItemId,
  setTranscendFruitOpen,
  setTranscendPlan,
  setTranscendResetError,
  setTranscendResetOpen,
  transcendBulkUnit,
  transcendExchangeError,
  transcendExchangeOpen,
  transcendExchangeWant,
  transcendFruitConfirmAmount,
  transcendFruitError,
  transcendFruitItemId,
  transcendFruitOpen,
  transcendPlan,
  transcendResetError,
  transcendResetOpen,
  useTranscendResetScroll
}) {
  const masu = getMasuMon(masuMonDetail.id) || masuMonDetail;
  const base = ALL_PLAYER_MONSTERS[masu.baseId];
  const normalized = normalizeMasuProgression(masu);
  if (!base) {
    onMissing();
    return null;
  }
  const points = normalized.transcendPoints;
  const psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const plan = transcendPlan || {
    apt: [0, 0, 0, 0],
    stat: {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    }
  };
  const planUsed = plan.apt.reduce((a, b) => a + b, 0) + Object.values(plan.stat).reduce((a, b) => a + b, 0);
  const planLeft = points - planUsed;
  const preview = planUsed > 0 ? applyTranscendPlanToMasu(masu, plan) : null;
  const previewMasu = preview ? preview.masu : masu;
  const currentPower = masuPowerOf(masu);
  const previewPower = masuPowerOf(previewMasu);
  const mergedNow = mergeMasuIntoMon(masu);
  const actualStatOf = key => ({
    hp: mergedNow?.baseHp,
    atk: mergedNow?.baseAtk,
    def: mergedNow?.baseDef,
    guts: mergedNow?.baseGuts
  })[key] || 0;
  const baseApt = Array.isArray(base.distAptitude) ? base.distAptitude.slice(0, 4) : ['C', 'C', 'C', 'C'];
  const maxGrade = DIST_APTITUDE_GRADES[DIST_APTITUDE_GRADES.length - 1];
  const transcendGrade = (idx, extra = 0) => raiseAptitudeGrade(baseApt[idx] || 'C', normalized.transcendAptBoosts[idx] + extra);
  const aptAtMax = idx => transcendGrade(idx, plan.apt[idx]) === maxGrade;
  const changeTranscendPlan = (kind, target, direction) => setTranscendPlan(previous => {
    const q = previous ? {
      apt: [...previous.apt],
      stat: {
        ...previous.stat
      }
    } : {
      apt: [0, 0, 0, 0],
      stat: {
        hp: 0,
        atk: 0,
        def: 0,
        guts: 0
      }
    };
    const current = kind === 'apt' ? q.apt[target] : q.stat[target] || 0;
    const used = q.apt.reduce((a, b) => a + b, 0) + Object.values(q.stat).reduce((a, b) => a + b, 0);
    const remaining = Math.max(0, points - used);
    let amount = transcendBulkUnit === 'MAX' ? direction > 0 ? remaining : current : Math.min(Number(transcendBulkUnit), direction > 0 ? remaining : current);
    if (kind === 'apt' && direction > 0) {
      const room = DIST_APTITUDE_GRADES.length - 1 - DIST_APTITUDE_GRADES.indexOf(transcendGrade(target));
      amount = Math.min(amount, Math.max(0, room - current));
    }
    const next = Math.max(0, current + direction * Math.max(0, amount));
    if (kind === 'apt') q.apt[target] = next;else q.stat[target] = next;
    return q;
  });
  const addApt = (idx, direction) => changeTranscendPlan('apt', idx, direction);
  const addStat = (key, direction) => changeTranscendPlan('stat', key, direction);
  const setTranscendPlanExact = (kind, target, rawValue) => setTranscendPlan(previous => {
    const q = previous ? {
      apt: [...previous.apt],
      stat: {
        ...previous.stat
      }
    } : {
      apt: [0, 0, 0, 0],
      stat: {
        hp: 0,
        atk: 0,
        def: 0,
        guts: 0
      }
    };
    const current = kind === 'apt' ? q.apt[target] : q.stat[target] || 0;
    const used = q.apt.reduce((a, b) => a + b, 0) + Object.values(q.stat).reduce((a, b) => a + b, 0);
    let maxForRow = Math.max(0, points - (used - current));
    if (kind === 'apt') {
      const room = DIST_APTITUDE_GRADES.length - 1 - DIST_APTITUDE_GRADES.indexOf(transcendGrade(target));
      maxForRow = Math.min(maxForRow, Math.max(0, room));
    }
    const next = directEnhancePointAmount(rawValue, maxForRow);
    if (kind === 'apt') q.apt[target] = next;else q.stat[target] = next;
    return q;
  });
  const exchangeMax = transcendPsycheExchange(psycheHave, Number.MAX_SAFE_INTEGER).maxPoints;
  const exchangeWant = Math.max(1, Math.min(Math.max(1, exchangeMax), transcendExchangeWant));
  const exchangeQuote = transcendPsycheExchange(psycheHave, exchangeWant);
  const setWant = n => setTranscendExchangeWant(Math.max(1, Math.min(Math.max(1, exchangeMax), n)));
  const openExchange = () => {
    setTranscendExchangeError('');
    setTranscendExchangeWant(exchangeMax > 0 ? 1 : 1);
    setTranscendExchangeOpen(true);
  };
  const speciesFruitId = masuSpeciesTranscendFruitItemId(masu.baseId);
  const speciesFruit = speciesTranscendFruitItems()[monsterLineageOf(masu.baseId).main.id];
  const speciesFruitHave = transcendFruitOwnedCount(ownedItems, speciesFruitId);
  const rainbowFruitHave = transcendFruitOwnedCount(ownedItems, RAINBOW_TRANSCEND_FRUIT_ITEM_ID);
  const legacyFruitChoices = legacySpeciesTranscendFruitsForLineage(masu.baseId).map(item => ({
    itemId: item.id,
    name: `超越の実（旧・${ALL_PLAYER_MONSTERS[item.baseId]?.name || item.baseId}）`,
    have: transcendFruitOwnedCount(ownedItems, item.id)
  })).filter(choice => choice.have > 0);
  const fruitChoices = [{
    itemId: speciesFruitId,
    name: speciesFruit?.name || '対応種族の超越の実',
    have: speciesFruitHave
  }, ...legacyFruitChoices, {
    itemId: RAINBOW_TRANSCEND_FRUIT_ITEM_ID,
    name: RAINBOW_TRANSCEND_FRUIT_ITEM.name,
    have: rainbowFruitHave
  }];
  const hasTranscendFruit = fruitChoices.some(choice => choice.have > 0);
  const selectedFruitHave = transcendFruitOwnedCount(ownedItems, transcendFruitItemId);
  const selectedFruitName = fruitChoices.find(choice => choice.itemId === transcendFruitItemId)?.name || '';
  const openFruit = () => {
    setTranscendFruitItemId('');
    setTranscendFruitConfirmAmount(0);
    setTranscendFruitError('');
    setTranscendFruitOpen(true);
  };
  const requestFruitUse = async amount => {
    if (amount > 1) {
      setTranscendFruitConfirmAmount(amount);
      return;
    }
    await commitTranscendFruit(masu, transcendFruitItemId, amount);
  };
  const runFruitUse = async () => {
    await commitTranscendFruit(masu, transcendFruitItemId, transcendFruitConfirmAmount);
  };
  const resetScrollHave = ownedItemCount(ownedItems, TRANSCEND_RESET_ITEM_ID);
  const spentPoints = transcendSpentPoints(normalized);
  const openReset = () => {
    setTranscendResetError('');
    setTranscendResetOpen(true);
  };
  const runReset = async () => {
    const done = await useTranscendResetScroll(masu.id);
    if (done) {
      await saveMissionProgress('itemUse', 1);
      setTranscendResetOpen(false);
    }
  };
  const runExchange = async () => {
    const applied = await commitTranscendExchange(masu, exchangeWant);
    if (applied) {
      setTranscendExchangeOpen(false);
      setTranscendExchangeWant(1);
    }
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    style: {
      position: "absolute",
      inset: 0,
      backgroundColor: "#020617",
      zIndex: 30000
    },
    className: `absolute inset-0 overflow-hidden ${SCREEN_SHELL_CLASS}`,
    "data-transcend-enhance": masu.id
  }, React.createElement(ScreenHead, {
    title: "超越強化",
    accent: "text-sky-300",
    note: masu.name,
    onBack: onBack,
    backLabel: "通常強化へ戻る",
    right: React.createElement("span", {
      className: "relative inline-block w-9 h-9 shrink-0"
    }, React.createElement("span", {
      className: "block w-9 h-9 overflow-hidden rounded-full border border-sky-400/40"
    }, React.createElement(DyedMonsterImage, {
      baseId: masu.baseId,
      src: base.iconUrl,
      alt: masu.name,
      masuColors: getMasuColors(masu),
      className: "w-full h-full object-cover"
    })), React.createElement(TranscendenceBadge, {
      transcended: normalized.transcended,
      soulRankStage: normalized.soulRankStage,
      small: true
    }))
  }), React.createElement(EnhanceModeTabs, {
    current: "transcend",
    onNormal: onBack,
    onAuto: onOpenAutoEnhance,
    autoOn: normalizeMasuAutoEnhance(masu.autoEnhance).enabled
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: normalized.transcended ? 'transcendence' : 'masuEnhance',
    compact: true
  })), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3`
  }, React.createElement("div", {
    className: "rounded-2xl border border-sky-400/40 bg-sky-950/30 p-3 shadow-xl"
  }, React.createElement("div", {
    className: "flex items-end justify-between gap-2"
  }, React.createElement("div", null, React.createElement("div", {
    className: "text-[13px] font-black text-sky-200"
  }, "超越ポイント"), React.createElement("div", {
    className: "text-[10px] font-bold text-slate-400"
  }, "通常の強化ポイントとは別枠")), React.createElement("div", {
    "data-transcend-points": true,
    className: "text-right leading-none"
  }, React.createElement("span", {
    className: "text-3xl font-black font-mono text-white"
  }, planLeft), React.createElement("span", {
    className: "text-[10px] font-bold text-slate-400"
  }, " / ", points))), React.createElement("button", {
    type: "button",
    "data-transcend-exchange-open": true,
    onClick: openExchange,
    className: "mt-3 w-full min-h-[48px] rounded-xl border border-fuchsia-400/60 bg-fuchsia-950/40 text-fuchsia-100 text-[11px] font-black active:scale-95 flex items-center justify-center gap-2"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), "虹のプシュケーを変換", React.createElement("span", {
    className: "text-[10px] font-mono text-slate-300"
  }, "所持 🌈", psycheHave.toLocaleString())), hasTranscendFruit && React.createElement("button", {
    type: "button",
    "data-transcend-fruit-open": true,
    onClick: openFruit,
    className: "mt-2 w-full min-h-[48px] rounded-xl border border-emerald-400/60 bg-emerald-950/40 text-emerald-100 text-[11px] font-black active:scale-95 flex items-center justify-center gap-2"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🍎"), "超越の実を使う", React.createElement("span", {
    className: "text-[10px] font-mono text-slate-300"
  }, "種族 ×", speciesFruitHave, "／虹 ×", rainbowFruitHave)), React.createElement("button", {
    type: "button",
    "data-transcend-reset-open": true,
    disabled: spentPoints <= 0 || resetScrollHave <= 0,
    onClick: openReset,
    className: "mt-2 w-full min-h-[48px] rounded-xl border border-amber-400/60 bg-amber-950/30 text-amber-100 text-[11px] font-black active:scale-95 disabled:opacity-30 flex items-center justify-center gap-2"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🌠"), "超越ポイントリセット", React.createElement("span", {
    className: "text-[10px] font-mono text-slate-300"
  }, "書 ×", resetScrollHave)), spentPoints <= 0 && React.createElement("div", {
    className: "mt-1 text-[10px] font-bold text-slate-400 text-center"
  }, "リセットする超越強化がありません"), spentPoints > 0 && resetScrollHave <= 0 && React.createElement("div", {
    className: "mt-1 text-[10px] font-bold text-slate-400 text-center"
  }, "「超越ポイントリセットの書」はマーケットで買えます")), React.createElement("div", {
    "data-transcend-actual-stats": true,
    className: "rounded-2xl border border-sky-400/30 bg-slate-900 p-3"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-sky-200 mb-1.5"
  }, "現在のステータス（強化分込み）"), React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, Object.entries(STAT_POINT_KEYS).map(([key, label]) => {
    const up = normalized.transcendStatPoints[key] || 0,
      add = (plan.stat[key] || 0) * (STAT_POINT_GAIN[key] || 1);
    return React.createElement("div", {
      key: key,
      className: "rounded-xl bg-black/30 px-2.5 py-1.5"
    }, React.createElement("div", {
      className: "flex items-baseline justify-between"
    }, React.createElement("span", {
      className: "text-[10px] font-black text-slate-300"
    }, label), React.createElement("span", {
      className: "font-mono text-[15px] font-black text-white"
    }, actualStatOf(key), add > 0 && React.createElement("span", {
      className: "text-sky-300 text-[11px]"
    }, " →", actualStatOf(key) + add))), React.createElement("div", {
      className: "text-[9px] font-bold text-slate-400 text-right"
    }, "超越の基礎UP +", up));
  }))), React.createElement("div", {
    className: "bg-slate-900 border border-sky-500/40 rounded-2xl p-3 shadow-xl"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2 mb-2"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-sky-300 flex items-center gap-1.5"
  }, React.createElement(Sparkles, {
    size: 14
  }), "基礎値を上げる"), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold"
  }, "全項目共通")), React.createElement("div", {
    className: "grid grid-cols-5 gap-1 p-1 rounded-xl bg-black/30 mb-3",
    role: "group",
    "aria-label": "振り分け単位"
  }, [1, 5, 10, 100, 'MAX'].map(unit => React.createElement("button", {
    type: "button",
    key: unit,
    "data-transcend-unit": unit,
    "aria-pressed": transcendBulkUnit === unit,
    onClick: () => setTranscendBulkUnit(unit),
    className: `min-h-[44px] rounded-xl text-[11px] font-black active:scale-95 ${transcendBulkUnit === unit ? 'bg-sky-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300'}`
  }, unit === 'MAX' ? 'MAX' : `${unit}P`))), React.createElement("div", {
    className: "mb-3"
  }, renderPowerBadge(previewPower, {
    before: currentPower,
    size: 'md'
  })), React.createElement("div", {
    className: "text-[11px] text-slate-400 font-black mb-1.5"
  }, "間合い適性", React.createElement("span", {
    className: "ml-1 text-slate-400"
  }, "（上限", maxGrade, "）")), React.createElement("div", {
    className: "space-y-1.5 mb-3"
  }, RANGE_LABELS.map((label, idx) => {
    const before = transcendGrade(idx),
      after = transcendGrade(idx, plan.apt[idx]),
      added = plan.apt[idx];
    return React.createElement("div", {
      key: idx,
      className: "grid grid-cols-[48px_1fr_56px_1fr] items-center gap-1 rounded-xl bg-black/30 p-1.5"
    }, React.createElement("span", {
      className: `text-[10px] text-center font-black px-1 py-1 rounded-full ${RANGE_STYLES[idx].labelBg}`
    }, label), React.createElement("div", {
      className: "text-center font-mono font-black text-[12px]"
    }, React.createElement("span", {
      className: DIST_APTITUDE_COLOR[before]
    }, before), React.createElement("span", {
      className: "text-slate-400 mx-1"
    }, "→"), React.createElement("span", {
      className: added > 0 ? 'text-sky-300' : 'text-slate-300'
    }, after)), React.createElement("label", {
      className: "flex items-center gap-0.5 min-w-0"
    }, React.createElement("input", {
      "data-direct-point-input": "transcend-apt",
      "aria-label": `${label}の基礎適性の振り分けポイントを直接入力`,
      type: "text",
      inputMode: "numeric",
      pattern: "[0-9]*",
      enterKeyHint: "done",
      autoComplete: "off",
      value: added,
      onFocus: e => e.currentTarget.select(),
      onChange: e => setTranscendPlanExact('apt', idx, e.currentTarget.value),
      onKeyDown: e => {
        if (e.key === 'Enter') e.currentTarget.blur();
      },
      className: "w-full min-w-0 h-11 rounded-xl border border-sky-400/40 bg-slate-950/80 px-0.5 text-center text-[12px] font-mono font-black text-sky-300 outline-none focus:border-sky-300"
    }), React.createElement("span", {
      className: "text-[10px] font-black text-sky-300"
    }, "P")), React.createElement("div", {
      className: "grid grid-cols-2 gap-1"
    }, React.createElement(PressRepeatButton, {
      "aria-label": `${label}の基礎適性を減らす`,
      disabled: added <= 0,
      onPress: () => addApt(idx, -1),
      className: "min-h-[44px] rounded-xl bg-slate-700 text-lg font-black active:scale-95 disabled:opacity-30"
    }, "−"), React.createElement(PressRepeatButton, {
      "aria-label": `${label}の基礎適性を上げる`,
      disabled: planLeft <= 0 || aptAtMax(idx),
      onPress: () => addApt(idx, 1),
      className: "min-h-[44px] rounded-xl bg-sky-600 text-lg font-black active:scale-95 disabled:bg-slate-700 disabled:opacity-30"
    }, "＋")));
  })), React.createElement("div", {
    className: "text-[11px] text-slate-400 font-black mb-1.5"
  }, "ステータス"), React.createElement("div", {
    className: "space-y-1.5"
  }, Object.entries(STAT_POINT_KEYS).map(([key, label]) => {
    const n = plan.stat[key] || 0,
      gain = n * (STAT_POINT_GAIN[key] || 1),
      before = normalized.transcendStatPoints[key],
      actual = actualStatOf(key);
    return React.createElement("div", {
      key: key,
      className: "grid grid-cols-[48px_1fr_56px_1fr] items-center gap-1 rounded-xl bg-black/30 p-1.5"
    }, React.createElement("span", {
      className: "text-[10px] text-center text-sky-200 font-black"
    }, label), React.createElement("div", {
      className: "text-center font-mono font-black leading-tight"
    }, React.createElement("div", {
      className: "text-[12px]"
    }, React.createElement("span", {
      className: "text-white"
    }, actual), React.createElement("span", {
      className: "text-slate-400 mx-1"
    }, "→"), React.createElement("span", {
      className: gain > 0 ? 'text-sky-300' : 'text-slate-300'
    }, actual + gain), gain > 0 && React.createElement("span", {
      className: "text-sky-300 text-[10px]"
    }, " (+", gain, ")")), React.createElement("div", {
      className: "text-[9px] text-slate-400 font-bold"
    }, "超越の基礎UP +", before + gain)), React.createElement("label", {
      className: "flex items-center gap-0.5 min-w-0"
    }, React.createElement("input", {
      "data-direct-point-input": "transcend-stat",
      "aria-label": `${label}の基礎値の振り分けポイントを直接入力`,
      type: "text",
      inputMode: "numeric",
      pattern: "[0-9]*",
      enterKeyHint: "done",
      autoComplete: "off",
      value: n,
      onFocus: e => e.currentTarget.select(),
      onChange: e => setTranscendPlanExact('stat', key, e.currentTarget.value),
      onKeyDown: e => {
        if (e.key === 'Enter') e.currentTarget.blur();
      },
      className: "w-full min-w-0 h-11 rounded-xl border border-sky-400/40 bg-slate-950/80 px-0.5 text-center text-[12px] font-mono font-black text-sky-300 outline-none focus:border-sky-300"
    }), React.createElement("span", {
      className: "text-[10px] font-black text-sky-300"
    }, "P")), React.createElement("div", {
      className: "grid grid-cols-2 gap-1"
    }, React.createElement(PressRepeatButton, {
      "aria-label": `${label}の基礎値を減らす`,
      disabled: n <= 0,
      onPress: () => addStat(key, -1),
      className: "min-h-[44px] rounded-xl bg-slate-700 text-lg font-black active:scale-95 disabled:opacity-30"
    }, "−"), React.createElement(PressRepeatButton, {
      "aria-label": `${label}の基礎値を上げる`,
      disabled: planLeft <= 0,
      onPress: () => addStat(key, 1),
      className: "min-h-[44px] rounded-xl bg-sky-600 text-lg font-black active:scale-95 disabled:bg-slate-700 disabled:opacity-30"
    }, "＋")));
  })), React.createElement("div", {
    className: "text-[10px] text-slate-400 mt-2"
  }, "＋／−は長押しでも連続調整できます。1Pで基礎ライフ+", STAT_POINT_GAIN.hp, "／ちから・丈夫さ・ガッツ+", STAT_POINT_GAIN.atk, "／間合い適性1段階（どれも総合力+10相当）。")), React.createElement("div", {
    className: "text-[10px] font-bold text-slate-400 leading-relaxed"
  }, "超越強化は「基礎値」を上げるので、絆ポイントリセットの書で通常の強化を戻しても消えません。転生・限界突破でも残ります。確定するまで保存データは変わりません。"), !normalized.transcended && React.createElement("div", {
    "data-transcend-not-yet": true,
    className: "rounded-xl border border-white/10 bg-black/30 p-3 text-[11px] font-bold text-slate-400 leading-relaxed"
  }, "この個体はまだ神殿で超越していませんが、超越強化はいつでも使えます。あとで正式に超越しても、ここで上げた基礎値と残っている超越ポイントはそのまま引き継がれます。", React.createElement("br", null), "神殿の「超越」（Lv上限400→500・超越マーク）は、これまでどおりLv.", MAX_MASU_LEVEL_CAP, "・限界突破", FINAL_BREAKTHROUGH_COUNT, "回が必要です。")), React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} w-full max-w-md mx-auto grid grid-cols-2 gap-2`
  }, React.createElement("button", {
    type: "button",
    onClick: () => setTranscendPlan(null),
    disabled: planUsed <= 0,
    className: "mh-button mh-button-secondary min-h-[52px] rounded-xl bg-slate-800 text-slate-200 font-black text-[12px] disabled:opacity-30 active:scale-95"
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    "data-transcend-commit": true,
    disabled: planUsed <= 0,
    onClick: () => commitTranscendPlan(masu, plan),
    className: "mh-button mh-button-primary min-h-[52px] rounded-xl bg-sky-500 text-slate-950 font-black text-[13px] disabled:opacity-30 active:scale-95"
  }, "この配分で確定（", planUsed, "P）")), transcendResetOpen && React.createElement("div", {
    "data-transcend-reset-sheet": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "超越ポイントをリセット",
    className: "absolute inset-0 flex items-end justify-center",
    style: {
      zIndex: 30500,
      backgroundColor: 'rgba(2,6,23,0.86)'
    },
    onClick: () => setTranscendResetOpen(false)
  }, React.createElement("div", {
    className: "w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border-t border-x border-amber-400/40 bg-slate-900 p-4 space-y-3",
    style: {
      maxHeight: 'calc(100% - env(safe-area-inset-top))',
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("h3", {
    className: "text-sm font-black text-amber-200 flex items-center gap-1.5"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🌠"), "超越ポイントをリセットしますか？")), React.createElement("div", {
    className: "rounded-xl border border-amber-400/30 bg-amber-950/25 p-3 space-y-1 text-[10px] font-black"
  }, React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "使用済み超越P"), React.createElement("span", {
    className: "font-mono text-white"
  }, spentPoints, "P")), React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "未使用超越P"), React.createElement("span", {
    className: "font-mono text-white"
  }, points, "P")), React.createElement("div", {
    className: "flex justify-between pt-1 border-t border-white/10"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "リセット後の未使用超越P"), React.createElement("span", {
    className: "font-mono text-amber-200"
  }, points + spentPoints, "P")), React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "超越ポイントリセットの書"), React.createElement("span", {
    className: "font-mono text-white"
  }, "×", resetScrollHave, " → ×", Math.max(0, resetScrollHave - 1)))), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-400 leading-relaxed"
  }, "超越で上げた基礎ステータスと基礎の間合い適性が元へ戻り、そのぶんの超越ポイントが未使用へ返ります。絆レベル・絆経験値・Lv上限・超越済みかどうか・限界突破・転生回数・通常の強化は変わりません。", React.createElement("b", {
    className: "text-amber-200"
  }, "交換に使った虹のプシュケーは戻りません。")), transcendResetError && React.createElement("div", {
    className: "text-[10px] font-black text-red-400"
  }, transcendResetError), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setTranscendResetOpen(false),
    className: "mh-button mh-button-secondary min-h-[52px] rounded-xl bg-slate-800 text-slate-200 font-black text-[12px] active:scale-95"
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    "data-transcend-reset-commit": true,
    disabled: spentPoints <= 0 || resetScrollHave <= 0,
    onClick: runReset,
    className: "mh-button mh-button-primary min-h-[52px] rounded-xl bg-amber-500 text-slate-950 font-black text-[13px] disabled:opacity-30 active:scale-95"
  }, "書を1冊使ってリセット")))), transcendExchangeOpen && React.createElement("div", {
    "data-transcend-exchange-sheet": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "虹のプシュケーを変換",
    className: "absolute inset-0 flex items-end justify-center",
    style: {
      zIndex: 30500,
      backgroundColor: 'rgba(2,6,23,0.86)'
    },
    onClick: () => setTranscendExchangeOpen(false)
  }, React.createElement("div", {
    className: "w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border-t border-x border-fuchsia-400/40 bg-slate-900 p-4 space-y-3",
    style: {
      maxHeight: 'calc(100% - env(safe-area-inset-top))',
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("h3", {
    className: "text-sm font-black text-fuchsia-200 flex items-center gap-1.5"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), "虹のプシュケーを変換")), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2.5 text-center"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-slate-400"
  }, "所持している虹のプシュケー"), React.createElement("div", {
    className: "font-mono text-lg font-black text-white"
  }, psycheHave.toLocaleString())), React.createElement("div", {
    className: "rounded-xl bg-black/30 p-2.5 text-center"
  }, React.createElement("div", {
    className: "text-[10px] font-black text-slate-400"
  }, "交換レート"), React.createElement("div", {
    className: "font-mono text-[11px] font-black text-fuchsia-200"
  }, "🌈", TRANSCEND_PSYCHE_PER_POINT.toLocaleString(), " → 1P"))), exchangeMax <= 0 ? React.createElement("div", {
    className: "rounded-xl border border-amber-500/40 bg-amber-950/25 p-3 text-center text-[11px] font-black text-amber-200"
  }, "虹のプシュケーが ", TRANSCEND_PSYCHE_PER_POINT.toLocaleString(), " 個そろうと変換できます（あと ", (TRANSCEND_PSYCHE_PER_POINT - psycheHave).toLocaleString(), "）。") : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl bg-black/30 p-2.5"
  }, React.createElement(PressRepeatButton, {
    "aria-label": "変換するポイントを減らす",
    disabled: exchangeWant <= 1,
    onPress: () => setWant(exchangeWant - 1),
    className: "min-h-[44px] rounded-xl bg-slate-700 text-xl font-black disabled:opacity-30"
  }, "−"), React.createElement("div", {
    className: "flex items-center justify-center gap-1 leading-none"
  }, React.createElement(CountInput, {
    value: exchangeWant,
    min: 1,
    max: exchangeMax,
    onChange: setWant,
    unit: "P",
    label: "変換するポイント",
    className: "w-20",
    dataAttrs: {
      'data-transcend-exchange-want': exchangeWant
    }
  }), React.createElement("span", {
    className: "text-[10px] font-bold text-slate-400"
  }, "P")), React.createElement(PressRepeatButton, {
    "aria-label": "変換するポイントを増やす",
    disabled: exchangeWant >= exchangeMax,
    onPress: () => setWant(exchangeWant + 1),
    className: "min-h-[44px] rounded-xl bg-fuchsia-700 text-xl font-black disabled:bg-slate-700 disabled:opacity-30"
  }, "＋")), React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5"
  }, [['1P', 1], ['5P', 5], ['MAX', exchangeMax]].map(([label, amount]) => React.createElement("button", {
    key: label,
    "data-transcend-exchange": label,
    disabled: amount > exchangeMax,
    onClick: () => setWant(amount),
    className: `min-h-[44px] rounded-xl text-[11px] font-black active:scale-95 disabled:opacity-30 ${exchangeWant === Math.min(amount, exchangeMax) ? 'bg-fuchsia-600 text-white' : 'bg-slate-800 text-slate-300'}`
  }, label))), React.createElement("div", {
    className: "rounded-xl border border-fuchsia-400/30 bg-fuchsia-950/25 p-3 space-y-1 text-[10px] font-black"
  }, React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "使う🌈"), React.createElement("span", {
    className: "font-mono text-white"
  }, exchangeQuote.psycheCost.toLocaleString())), React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "交換後の🌈"), React.createElement("span", {
    className: "font-mono text-white"
  }, exchangeQuote.nextPsyche.toLocaleString())), React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "超越ポイント"), React.createElement("span", {
    className: "font-mono text-fuchsia-200"
  }, points, " → ", points + exchangeQuote.points))), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-400"
  }, TRANSCEND_PSYCHE_PER_POINT.toLocaleString(), "個に満たない端数は消費しません。変換したポイントは、いま開いている「", masu.name, "」に入ります。")), transcendExchangeError && React.createElement("div", {
    className: "text-[10px] font-black text-red-400"
  }, transcendExchangeError), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setTranscendExchangeOpen(false),
    className: "mh-button mh-button-secondary min-h-[52px] rounded-xl bg-slate-800 text-slate-200 font-black text-[12px] active:scale-95"
  }, "閉じる"), React.createElement("button", {
    type: "button",
    "data-transcend-exchange-commit": true,
    disabled: !exchangeQuote.ok,
    onClick: runExchange,
    className: "mh-button mh-button-primary min-h-[52px] rounded-xl bg-fuchsia-600 text-white font-black text-[13px] disabled:opacity-30 active:scale-95"
  }, "この内容で変換")))), transcendFruitOpen && React.createElement("div", {
    "data-transcend-fruit-sheet": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "超越の実を使う",
    className: "absolute inset-0 flex items-end justify-center",
    style: {
      zIndex: 30500,
      backgroundColor: 'rgba(2,6,23,0.86)'
    },
    onClick: () => setTranscendFruitOpen(false)
  }, React.createElement("div", {
    className: "w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border-t border-x border-emerald-400/40 bg-slate-900 p-4 space-y-3",
    style: {
      maxHeight: 'calc(100% - env(safe-area-inset-top))',
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("h3", {
    className: "text-sm font-black text-emerald-200"
  }, "🍎 超越の実を使う")), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400"
  }, "使用する実を選んでください。虹の実が自動で代用されることはありません。"), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, fruitChoices.map(({
    itemId,
    name,
    have
  }) => React.createElement("button", {
    key: itemId,
    "data-transcend-fruit-select": itemId,
    disabled: have <= 0,
    "aria-pressed": transcendFruitItemId === itemId,
    onClick: () => {
      setTranscendFruitItemId(itemId);
      setTranscendFruitConfirmAmount(0);
      setTranscendFruitError('');
    },
    className: `mh-button mh-button-secondary min-h-[64px] rounded-xl border p-2 text-[11px] font-black active:scale-95 disabled:opacity-30 ${transcendFruitItemId === itemId ? 'border-emerald-200 bg-emerald-600 text-white ring-2 ring-emerald-200' : 'border-white/10 bg-slate-800 text-slate-200'}`
  }, React.createElement("span", {
    className: "block leading-tight"
  }, name), React.createElement("span", {
    className: "mt-1 block font-mono text-[12px]"
  }, "所持 ×", have)))), !transcendFruitItemId ? React.createElement("div", {
    className: "rounded-xl bg-black/30 p-3 text-center text-[10px] font-black text-amber-200"
  }, "使う実を選んでください") : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, [[1, '1'], [10, '10'], [selectedFruitHave, 'MAX']].map(([amount, label]) => React.createElement("button", {
    key: label,
    "data-transcend-fruit-amount": label,
    disabled: selectedFruitHave < amount || amount <= 0,
    onClick: () => requestFruitUse(amount),
    className: "min-h-[44px] rounded-xl bg-emerald-700 text-sm font-black active:scale-95 disabled:opacity-30"
  }, label))), React.createElement("div", {
    className: "rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-3 text-[10px] font-black"
  }, React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "現在の超越ポイント"), React.createElement("span", {
    className: "font-mono"
  }, points, "P")), React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "使用後（選択中）"), React.createElement("span", {
    className: "font-mono text-emerald-200"
  }, points, " → ", points + (transcendFruitConfirmAmount || 1), "P")))), transcendFruitConfirmAmount > 1 && React.createElement("div", {
    "data-transcend-fruit-confirm": true,
    className: "rounded-xl border border-amber-400/40 bg-amber-950/25 p-3 space-y-2"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-amber-200"
  }, selectedFruitName, "を", transcendFruitConfirmAmount, "個使いますか？"), React.createElement("div", {
    className: "text-[10px] font-bold text-slate-300"
  }, "所持 ×", selectedFruitHave, " → ×", selectedFruitHave - transcendFruitConfirmAmount, React.createElement("br", null), "超越ポイント ", points, "P → ", points + transcendFruitConfirmAmount, "P"), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setTranscendFruitConfirmAmount(0),
    className: "mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black active:scale-95"
  }, "← 戻る"), React.createElement("button", {
    type: "button",
    "data-transcend-fruit-commit": true,
    onClick: runFruitUse,
    className: "mh-button mh-button-primary min-h-[44px] rounded-xl bg-amber-500 text-slate-950 text-[12px] font-black active:scale-95"
  }, "使用を確定"))), transcendFruitError && React.createElement("div", {
    className: "text-[10px] font-black text-red-400"
  }, transcendFruitError), React.createElement("button", {
    type: "button",
    onClick: () => setTranscendFruitOpen(false),
    className: "mh-button mh-button-secondary min-h-[52px] w-full rounded-xl bg-slate-800 text-slate-200 text-[12px] font-black active:scale-95"
  }, "閉じる"))));
}
function MasuEnhanceScreen({
  addAssistantBond,
  askConfirm,
  autoEnhanceIntroVisible,
  bulkEnhanceUnit,
  bulkPlan,
  getMasuMon,
  masuMonDetail,
  onBack,
  onDismissAutoEnhanceIntro,
  onMissing,
  onOpenAutoEnhance,
  onOpenTranscendEnhance,
  renderPowerBadge,
  saveMissionProgress,
  setBulkEnhanceUnit,
  setBulkPlan,
  setEffect,
  setMasuMonDetail,
  spendPointsBulk
}) {
  const masu = getMasuMon(masuMonDetail.id) || masuMonDetail;
  const base = ALL_PLAYER_MONSTERS[masu.baseId];
  if (!base) {
    onMissing();
    return null;
  }
  const lvl = masuBondLevelInfo(masu);
  const pct = Math.max(0, Math.min(100, lvl.xpIntoLevel / Math.max(1, lvl.xpForNext) * 100));
  const points = masu.distAptPoints || 0;
  const resolvedIndividualStats = resolveMasuIndividualStats(masu, base);
  const resolvedDistAptitude = resolveMasuDistAptitude(masu, base);
  const currentStatValue = key => (resolvedIndividualStats[key] || 0) + (masu.statPoints?.[key] || 0);
  const currentPower = masuPowerOf(masu);
  const ps = mergeMasuIntoMon(masu)?.plusStats || {};
  const autoEnhance = normalizeMasuAutoEnhance(masu.autoEnhance);
  const backToDetail = async () => {
    const drafted = bulkPlan && (bulkPlan.apt.some(n => n > 0) || Object.values(bulkPlan.stat).some(n => n > 0));
    if (drafted && !(await askConfirm({
      title: '振った分を確定せずに戻りますか？',
      message: 'まだ確定していない強化の振り分けは消えます。確定するには、画面下の「◯ptを使って強化する」を押してください。',
      confirmLabel: '破棄して戻る',
      danger: true
    }))) return;
    onBack();
  };
  const plan = bulkPlan || {
    apt: [0, 0, 0, 0],
    stat: {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    }
  };
  const planUsed = plan.apt.reduce((a, b) => a + b, 0) + Object.values(plan.stat).reduce((a, b) => a + b, 0);
  const planLeft = points - planUsed;
  const restoreDraft = buildBondResetRestorePlan(masu, masu.bondResetAllocationSnapshot);
  const restoreResetAllocation = () => {
    if (restoreDraft?.restored > 0) setBulkPlan(restoreDraft.plan);
  };
  const plannedGrade = idx => {
    const cur = DIST_APTITUDE_GRADES.indexOf(resolvedDistAptitude[idx] || 'C');
    return DIST_APTITUDE_GRADES[Math.min(DIST_APTITUDE_GRADES.length - 1, Math.max(0, cur + plan.apt[idx]))];
  };
  const canPlanApt = idx => planLeft > 0 && DIST_APTITUDE_GRADES.indexOf(plannedGrade(idx)) < DIST_APTITUDE_GRADES.length - 1;
  const changePlan = (kind, target, direction) => setBulkPlan(previous => {
    const q = previous ? {
      apt: [...previous.apt],
      stat: {
        ...previous.stat
      }
    } : {
      apt: [0, 0, 0, 0],
      stat: {
        hp: 0,
        atk: 0,
        def: 0,
        guts: 0
      }
    };
    const current = kind === 'apt' ? q.apt[target] : q.stat[target] || 0;
    const used = q.apt.reduce((a, b) => a + b, 0) + Object.values(q.stat).reduce((a, b) => a + b, 0);
    const remaining = Math.max(0, points - used);
    let amount = bulkEnhanceUnit === 'MAX' ? direction > 0 ? remaining : current : Math.min(Number(bulkEnhanceUnit), direction > 0 ? remaining : current);
    if (kind === 'apt' && direction > 0) {
      const baseGradeIndex = DIST_APTITUDE_GRADES.indexOf(resolvedDistAptitude[target] || 'C');
      amount = Math.min(amount, DIST_APTITUDE_GRADES.length - 1 - baseGradeIndex - current);
    }
    const next = Math.max(0, current + direction * Math.max(0, amount));
    if (kind === 'apt') q.apt[target] = next;else q.stat[target] = next;
    return q;
  });
  const addPlanApt = (idx, direction) => changePlan('apt', idx, direction);
  const addPlanStat = (key, direction) => changePlan('stat', key, direction);
  const setPlanExact = (kind, target, rawValue) => setBulkPlan(previous => {
    const q = previous ? {
      apt: [...previous.apt],
      stat: {
        ...previous.stat
      }
    } : {
      apt: [0, 0, 0, 0],
      stat: {
        hp: 0,
        atk: 0,
        def: 0,
        guts: 0
      }
    };
    const current = kind === 'apt' ? q.apt[target] : q.stat[target] || 0;
    const used = q.apt.reduce((a, b) => a + b, 0) + Object.values(q.stat).reduce((a, b) => a + b, 0);
    let maxForRow = Math.max(0, points - (used - current));
    if (kind === 'apt') {
      const baseGradeIndex = DIST_APTITUDE_GRADES.indexOf(resolvedDistAptitude[target] || 'C');
      maxForRow = Math.min(maxForRow, Math.max(0, DIST_APTITUDE_GRADES.length - 1 - baseGradeIndex));
    }
    const next = directEnhancePointAmount(rawValue, maxForRow);
    if (kind === 'apt') q.apt[target] = next;else q.stat[target] = next;
    return q;
  });
  const applyPlan = () => {
    const updated = spendPointsBulk(masu.id, plan);
    if (!updated) return;
    setMasuMonDetail(updated);
    saveMissionProgress('enhance');
    addAssistantBond('enhance');
    setBulkPlan(null);
    const lines = [];
    plan.apt.forEach((n, i) => {
      if (n > 0) lines.push(`${RANGE_LABELS[i]}間合い適性 +${n}`);
    });
    Object.entries(plan.stat).forEach(([k, n]) => {
      if (n > 0) lines.push(`${STAT_POINT_KEYS[k]} +${n * (STAT_POINT_GAIN[k] || 1)}`);
    });
    setEffect({
      type: 'enhance',
      label: 'まとめて強化！',
      icon: '💪',
      monEmoji: base.emoji,
      imgUrl: base.iconUrl,
      baseId: masu.baseId,
      colors: getMasuColors(updated),
      subLabel: lines.join('\n')
    });
    setTimeout(() => setEffect(null), 1200);
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    style: {
      position: "absolute",
      inset: 0,
      backgroundColor: "#020617",
      zIndex: 30000
    },
    className: `absolute inset-0 overflow-hidden ${SCREEN_SHELL_CLASS}`
  }, React.createElement(ScreenHead, {
    title: "マスモン強化",
    accent: "text-amber-400",
    onBack: backToDetail,
    backLabel: "マスモン詳細へ戻る"
  }), React.createElement(EnhanceModeTabs, {
    current: "normal",
    onTranscend: onOpenTranscendEnhance,
    onAuto: onOpenAutoEnhance,
    autoOn: autoEnhance.enabled
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "masuEnhance",
    compact: true
  })), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3`
  }, React.createElement("div", {
    className: "flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-slate-900 p-3"
  }, React.createElement("div", {
    className: "relative w-16 h-16 shrink-0"
  }, React.createElement("div", {
    className: `w-16 h-16 rounded-full overflow-hidden border ${(masu.fusionHistory || []).length > 0 ? 'border-amber-400 ring-2 ring-amber-400' : 'border-amber-400/40'}`
  }, React.createElement(DyedMonsterImage, {
    baseId: masu.baseId,
    src: base.iconUrl,
    alt: masu.name,
    masuColors: getMasuColors(masu),
    className: "w-full h-full object-cover"
  })), React.createElement(ReincarnateBadge, {
    count: masu.reincarnateCount
  })), React.createElement("div", {
    className: "flex-1 min-w-0"
  }, React.createElement("h3", {
    className: "text-base font-black text-white truncate"
  }, masu.name), React.createElement("div", {
    className: "text-[10px] text-amber-400 font-bold"
  }, "マスモン・元は", base.name), React.createElement("div", {
    className: "mt-1"
  }, React.createElement("div", {
    className: "text-[10px] text-pink-300 font-black flex items-center gap-1"
  }, React.createElement(Heart, {
    size: 10
  }), "絆 Lv.", lvl.level, " ", React.createElement("span", {
    className: "text-slate-400"
  }, "/ ", normalizeMasuProgression(masu).levelCap)), React.createElement("div", {
    className: "w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-pink-500/20 mt-0.5"
  }, React.createElement("div", {
    className: "h-full bg-gradient-to-r from-pink-500 to-rose-400",
    style: {
      width: `${pct}%`
    }
  })), React.createElement("div", {
    className: "mt-1.5"
  }, renderPowerBadge(currentPower, {
    dense: true,
    size: 'sm'
  })))), React.createElement("div", {
    "data-enhance-points": true,
    className: "shrink-0 self-stretch flex flex-col items-center justify-center rounded-xl border border-amber-400/40 bg-black/30 px-2.5"
  }, React.createElement("div", {
    className: "text-[10px] text-amber-300 font-black flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 11
  }), "強化P"), React.createElement("div", {
    className: "text-2xl text-white font-black font-mono leading-none mt-0.5"
  }, points))), autoEnhanceIntroVisible && React.createElement("div", {
    className: "rounded-2xl border border-lime-400/60 bg-lime-950/30 p-3"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-lime-200"
  }, "💡 強化を毎回手で振るのが大変なら"), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold text-slate-200 leading-relaxed"
  }, "上の「オート強化」で、このモンスターごとに「どこまで上げてよいか」と「その中での優先順位」を決めておけます。強化ポイントが入るたび自動で振られるので、転生したあとの周回でも放っておくだけで元の形まで戻ります。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: () => {
      onDismissAutoEnhanceIntro();
      onOpenAutoEnhance();
    },
    className: "mh-button mh-button-secondary min-h-[44px] rounded-xl bg-lime-500 text-slate-950 text-[12px] font-black active:scale-95"
  }, "設定を開く"), React.createElement("button", {
    type: "button",
    onClick: onDismissAutoEnhanceIntro,
    className: "mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 text-slate-300 text-[12px] font-black active:scale-95"
  }, "あとで"))), autoEnhance.enabled && React.createElement("button", {
    type: "button",
    onClick: onOpenAutoEnhance,
    className: "w-full min-h-[44px] rounded-xl border border-lime-400/60 bg-lime-950/20 px-3 py-2 text-left active:scale-95"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-lime-200 flex items-center gap-1.5"
  }, React.createElement(Sparkles, {
    size: 12
  }), "オート強化 ON"), React.createElement("div", {
    className: "text-[10px] font-bold text-slate-300 mt-0.5"
  }, "強化ポイントが入ると、決めた上限と優先順位で自動的に振られます。タップで設定へ。")), points > 0 && React.createElement("div", {
    className: "bg-slate-900 border border-amber-500/40 rounded-2xl p-3 shadow-xl"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2 mb-2"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-amber-300 flex items-center gap-1.5"
  }, React.createElement(Sparkles, {
    size: 14
  }), "まとめて強化"), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold"
  }, "全項目共通")), React.createElement("div", {
    className: "grid grid-cols-5 gap-1 p-1 rounded-xl bg-black/30 mb-3",
    role: "group",
    "aria-label": "振り分け単位"
  }, [1, 5, 10, 100, 'MAX'].map(unit => React.createElement("button", {
    type: "button",
    key: unit,
    "aria-pressed": bulkEnhanceUnit === unit,
    onClick: () => setBulkEnhanceUnit(unit),
    className: `min-h-[44px] rounded-xl text-[11px] font-black active:scale-95 ${bulkEnhanceUnit === unit ? 'bg-amber-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300'}`
  }, unit === 'MAX' ? 'MAX' : `${unit}P`))), (() => {
    const draft = buildMasuAutoEnhancePlan({
      ...masu,
      autoEnhance: {
        ...autoEnhance,
        enabled: true
      }
    }, base);
    return React.createElement("button", {
      type: "button",
      "data-enhance-auto-draft": draft ? 'fill' : 'setup',
      onClick: () => draft ? setBulkPlan({
        apt: [...draft.plan.apt],
        stat: {
          ...draft.plan.stat
        }
      }) : onOpenAutoEnhance(),
      className: "mb-3 w-full min-h-[44px] rounded-xl border border-lime-400/50 bg-lime-950/25 px-3 text-left active:scale-[.98] flex items-center gap-2"
    }, React.createElement(Sparkles, {
      size: 14,
      className: "shrink-0 text-lime-300"
    }), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("span", {
      className: "block text-[12px] font-black text-lime-200"
    }, draft ? 'オート強化の設定で下書きする' : 'いつもの振り方をオート強化で決めておく'), React.createElement("span", {
      className: "block text-[10px] font-bold text-slate-400"
    }, draft ? `決めた上限と優先順位どおりに ${draft.used}P を入れます(まだ保存しません)` : '決めておくと、ここから1回で下書きできます')), React.createElement(ChevronRight, {
      size: 16,
      className: "shrink-0 text-lime-300"
    }));
  })(), restoreDraft && restoreDraft.requested > 0 && React.createElement("div", {
    className: "mb-3 rounded-xl border border-cyan-400/40 bg-cyan-950/20 p-2"
  }, React.createElement("button", {
    type: "button",
    onClick: restoreResetAllocation,
    disabled: restoreDraft.restored <= 0,
    className: "mh-button mh-button-secondary w-full min-h-[44px] rounded-xl bg-slate-800 text-cyan-200 text-[12px] font-black active:scale-95 disabled:opacity-30"
  }, "↩ リセット前の配分を復元"), React.createElement("div", {
    className: `mt-1 text-[10px] font-bold text-center ${restoreDraft.omitted > 0 ? 'text-amber-300' : 'text-slate-400'}`
  }, restoreDraft.omitted > 0 ? `現行の上限・残りptに合わせ、${restoreDraft.restored}ptを仮配分（復元できない分 ${restoreDraft.omitted}pt）` : '保存は「強化する」を押した時だけです')), React.createElement("div", {
    className: "mb-3"
  }, renderPowerBadge(plannedMasuPowerOf(masu, plan), {
    before: currentPower,
    size: 'md'
  })), React.createElement("div", {
    className: "text-[11px] text-slate-400 font-black mb-1.5"
  }, "間合い適性"), React.createElement("div", {
    className: "space-y-1.5 mb-3"
  }, RANGE_LABELS.map((label, idx) => {
    const before = resolvedDistAptitude[idx] || 'C',
      after = plannedGrade(idx),
      added = plan.apt[idx];
    return React.createElement("div", {
      key: idx,
      className: "grid grid-cols-[48px_1fr_56px_1fr] items-center gap-1 rounded-xl bg-black/30 p-1.5"
    }, React.createElement("span", {
      className: `text-[10px] text-center font-black px-1 py-1 rounded-full ${RANGE_STYLES[idx].labelBg}`
    }, label), React.createElement("div", {
      className: "text-center font-mono font-black text-[12px]"
    }, React.createElement("span", {
      className: DIST_APTITUDE_COLOR[before]
    }, before), React.createElement("span", {
      className: "text-slate-400 mx-1"
    }, "→"), React.createElement("span", {
      className: added > 0 ? 'text-cyan-300' : 'text-slate-300'
    }, after)), React.createElement("label", {
      className: "flex items-center gap-0.5 min-w-0"
    }, React.createElement("input", {
      "data-direct-point-input": "normal-apt",
      "aria-label": `${label}間合い適性の振り分けポイントを直接入力`,
      type: "text",
      inputMode: "numeric",
      pattern: "[0-9]*",
      enterKeyHint: "done",
      autoComplete: "off",
      value: added,
      onFocus: e => e.currentTarget.select(),
      onChange: e => setPlanExact('apt', idx, e.currentTarget.value),
      onKeyDown: e => {
        if (e.key === 'Enter') e.currentTarget.blur();
      },
      className: "w-full min-w-0 h-11 rounded-xl border border-amber-400/40 bg-slate-950/80 px-0.5 text-center text-[12px] font-mono font-black text-amber-300 outline-none focus:border-amber-300"
    }), React.createElement("span", {
      className: "text-[10px] font-black text-amber-300"
    }, "P")), React.createElement("div", {
      className: "grid grid-cols-2 gap-1"
    }, React.createElement(PressRepeatButton, {
      "aria-label": `${label}間合い適性を減らす`,
      disabled: added <= 0,
      onPress: () => addPlanApt(idx, -1),
      className: "min-h-[44px] rounded-xl bg-slate-700 text-lg font-black active:scale-95 disabled:opacity-30"
    }, "−"), React.createElement(PressRepeatButton, {
      "aria-label": `${label}間合い適性を増やす`,
      disabled: !canPlanApt(idx),
      onPress: () => addPlanApt(idx, 1),
      className: "min-h-[44px] rounded-xl bg-amber-600 text-lg font-black active:scale-95 disabled:bg-slate-700 disabled:opacity-30"
    }, "＋")));
  })), React.createElement("div", {
    className: "text-[11px] text-slate-400 font-black mb-1.5"
  }, "ステータス"), React.createElement("div", {
    className: "space-y-1.5"
  }, Object.entries(STAT_POINT_KEYS).map(([key, label]) => {
    const n = plan.stat[key] || 0,
      gain = n * (STAT_POINT_GAIN[key] || 1),
      before = currentStatValue(key);
    return React.createElement("div", {
      key: key,
      className: "grid grid-cols-[48px_1fr_56px_1fr] items-center gap-1 rounded-xl bg-black/30 p-1.5"
    }, React.createElement("span", {
      className: "text-[10px] text-center text-emerald-300 font-black"
    }, label), React.createElement("div", {
      className: "text-center font-mono font-black text-[11px]"
    }, React.createElement("span", {
      className: "text-white"
    }, before), React.createElement("span", {
      className: "text-slate-400 mx-1"
    }, "→"), React.createElement("span", {
      className: gain > 0 ? 'text-emerald-300' : 'text-slate-300'
    }, before + gain)), React.createElement("label", {
      className: "flex items-center gap-0.5 min-w-0"
    }, React.createElement("input", {
      "data-direct-point-input": "normal-stat",
      "aria-label": `${label}の振り分けポイントを直接入力`,
      type: "text",
      inputMode: "numeric",
      pattern: "[0-9]*",
      enterKeyHint: "done",
      autoComplete: "off",
      value: n,
      onFocus: e => e.currentTarget.select(),
      onChange: e => setPlanExact('stat', key, e.currentTarget.value),
      onKeyDown: e => {
        if (e.key === 'Enter') e.currentTarget.blur();
      },
      className: "w-full min-w-0 h-11 rounded-xl border border-amber-400/40 bg-slate-950/80 px-0.5 text-center text-[12px] font-mono font-black text-amber-300 outline-none focus:border-amber-300"
    }), React.createElement("span", {
      className: "text-[10px] font-black text-amber-300"
    }, "P")), React.createElement("div", {
      className: "grid grid-cols-2 gap-1"
    }, React.createElement(PressRepeatButton, {
      "aria-label": `${label}を減らす`,
      disabled: n <= 0,
      onPress: () => addPlanStat(key, -1),
      className: "min-h-[44px] rounded-xl bg-slate-700 text-lg font-black active:scale-95 disabled:opacity-30"
    }, "−"), React.createElement(PressRepeatButton, {
      "aria-label": `${label}を増やす`,
      disabled: planLeft <= 0,
      onPress: () => addPlanStat(key, 1),
      className: "min-h-[44px] rounded-xl bg-emerald-700 text-lg font-black active:scale-95 disabled:bg-slate-700 disabled:opacity-30"
    }, "＋")));
  })), React.createElement("div", {
    className: "text-[10px] text-slate-400 mt-2"
  }, "＋／−は長押しでも連続調整できます。確定するまで保存データは変わりません。")), points <= 0 && React.createElement(ScreenEmpty, {
    emoji: "💪",
    lines: ['いま振り分けられる強化ポイントはありません', '絆レベルが上がると強化ポイントが増えます']
  }), React.createElement("div", {
    className: SCREEN_PANEL_FLAT_CLASS
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold mb-1"
  }, "現在のステータス(強化分込み)"), React.createElement("div", {
    className: "grid grid-cols-2 gap-x-3 gap-y-1"
  }, React.createElement("div", {
    className: "flex justify-between text-[11px] font-mono"
  }, React.createElement("span", null, "ライフ:"), React.createElement("span", {
    className: "text-pink-400 font-bold"
  }, currentStatValue('hp'), (masu.statPoints?.hp || 0) > 0 && React.createElement("span", {
    className: "text-emerald-400 text-[10px]"
  }, " (+", masu.statPoints.hp, ")"))), React.createElement("div", {
    className: "flex justify-between text-[11px] font-mono"
  }, React.createElement("span", null, "ちから:"), React.createElement("span", {
    className: "text-red-400 font-bold"
  }, currentStatValue('atk'), (masu.statPoints?.atk || 0) > 0 && React.createElement("span", {
    className: "text-emerald-400 text-[10px]"
  }, " (+", masu.statPoints.atk, ")"))), React.createElement("div", {
    className: "flex justify-between text-[11px] font-mono"
  }, React.createElement("span", null, "丈夫さ:"), React.createElement("span", {
    className: "text-emerald-400 font-bold"
  }, currentStatValue('def'), (masu.statPoints?.def || 0) > 0 && React.createElement("span", {
    className: "text-emerald-400 text-[10px]"
  }, " (+", masu.statPoints.def, ")"))), React.createElement("div", {
    className: "flex justify-between text-[11px] font-mono"
  }, React.createElement("span", null, "ガッツ:"), React.createElement("span", {
    className: "text-amber-400 font-bold"
  }, currentStatValue('guts'), (masu.statPoints?.guts || 0) > 0 && React.createElement("span", {
    className: "text-emerald-400 text-[10px]"
  }, " (+", masu.statPoints.guts, ")"))))), React.createElement("div", {
    className: "rounded-xl border border-pink-500/30 bg-black/30 px-3 py-2"
  }, React.createElement("div", {
    className: "text-[10px] text-pink-400 font-bold"
  }, "合流ボーナス(このマスモンが供モンとして合流した時に加算される値)"), React.createElement("div", {
    className: "text-[11px] text-white font-bold mt-1"
  }, ps.hp > 0 && `ライフ+${ps.hp} `, ps.atk > 0 && `ちから+${ps.atk} `, ps.def > 0 && `丈夫さ+${ps.def} `, ps.guts > 0 && `G+${ps.guts} `, !(ps.hp > 0 || ps.atk > 0 || ps.def > 0 || ps.guts > 0) && 'なし')), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold text-center px-2"
  }, "強化は上の「まとめて強化」で下書きし、確定すると保存されます。"), React.createElement("button", {
    type: "button",
    onClick: backToDetail,
    className: "mh-button mh-button-secondary w-full min-h-[48px] rounded-xl border border-white/10 bg-slate-800 text-slate-300 font-black text-[12px] active:scale-95 mt-2"
  }, "完了")), points > 0 && React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} w-full max-w-md mx-auto`,
    "aria-label": "強化の確定操作"
  }, React.createElement("div", {
    className: "flex items-center justify-between mb-2"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-slate-300"
  }, "残りpt"), React.createElement("span", {
    className: "font-mono font-black"
  }, React.createElement("b", {
    className: planLeft > 0 ? 'text-amber-300' : 'text-slate-400'
  }, planLeft), React.createElement("small", {
    className: "text-slate-400"
  }, " / ", points, " pt"))), React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("button", {
    type: "button",
    disabled: planUsed <= 0,
    onClick: () => setBulkPlan(null),
    className: "mh-button mh-button-secondary min-h-[52px] px-3 rounded-xl font-black text-[12px] bg-slate-800 text-slate-300 active:scale-95 disabled:opacity-30"
  }, "配分を全て取消"), React.createElement("button", {
    type: "button",
    disabled: planUsed <= 0,
    onClick: applyPlan,
    className: "mh-button mh-button-primary min-h-[52px] flex-1 rounded-xl font-black text-[13px] bg-gradient-to-r from-amber-600 to-orange-600 text-white active:scale-95 disabled:opacity-30 disabled:from-slate-700 disabled:to-slate-700"
  }, planUsed > 0 ? `${planUsed}ptを使って強化する` : '振り分けてください'))));
}
function MasuFusionScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  continueFusionFlow,
  executeMasuFusion,
  fusionAnimPhase,
  fusionInheritSoulRank,
  fusionInheritUniqueIds,
  fusionMainId,
  fusionProcessingRef,
  fusionResultData,
  fusionSortDir,
  fusionSortKey,
  fusionStep,
  fusionSubIds,
  getMasuMon,
  gold,
  masuMons,
  onClose,
  ownedItems,
  renderMonsterCardBody,
  renderScreenNote,
  resetFusionFlow,
  setFusionInheritSoulRank,
  setFusionInheritUniqueIds,
  setFusionMainId,
  setFusionResultData,
  setFusionSortDir,
  setFusionSortKey,
  setFusionStep,
  setFusionSubId,
  setFusionSubIds,
  setMasuMonDetail,
  lockedMasuIds = [],
  fusionInheritSkillKeys = {},
  setFusionInheritSkillKeys = () => {}
}) {
  React.useEffect(() => {
    if (fusionResultData && typeof assistantLifeTemplePerk === 'function') void assistantLifeTemplePerk();
  }, [!!fusionResultData]);
  const closeFusion = onClose;
  const fusedBorder = masu => (masu.fusionHistory || []).length > 0 ? 'border-amber-400 ring-1 ring-amber-400' : 'border-violet-400/40';
  const FUSION_SORT_OPTIONS = [{
    key: 'bond',
    label: '絆レベル'
  }, {
    key: 'lineage',
    label: '血統'
  }, {
    key: 'name',
    label: '名前'
  }, {
    key: 'fused',
    label: '合体回数'
  }];
  const sortMasuList = list => {
    const dir = fusionSortDir === 'asc' ? 1 : -1;
    const val = m => {
      if (fusionSortKey === 'bond') return masuBondLevelInfo(m).level;
      if (fusionSortKey === 'fused') return (m.fusionHistory || []).length;
      if (fusionSortKey === 'lineage') return (ALL_PLAYER_MONSTERS[m.baseId] || {}).name || '';
      return m.name || '';
    };
    return [...list].sort((a, b) => {
      const va = val(a),
        vb = val(b);
      if (typeof va === 'string') return va.localeCompare(vb, 'ja') * dir;
      return (va - vb) * dir;
    });
  };
  const fusionSortBar = React.createElement("div", {
    className: "shrink-0"
  }, React.createElement("div", {
    className: "flex items-center gap-1.5 mb-2 shrink-0 overflow-x-auto mh-scroll pb-0.5",
    role: "group",
    "aria-label": "合体一覧の並べ替え",
    style: {
      WebkitMaskImage: 'linear-gradient(to right,#000 calc(100% - 18px),transparent)',
      maskImage: 'linear-gradient(to right,#000 calc(100% - 18px),transparent)'
    }
  }, React.createElement("span", {
    className: "shrink-0 text-[10px] font-black text-slate-400"
  }, "並べ替え"), FUSION_SORT_OPTIONS.map(o => {
    const active = fusionSortKey === o.key;
    return React.createElement("button", {
      key: o.key,
      onClick: () => {
        if (active) setFusionSortDir(d => d === 'asc' ? 'desc' : 'asc');else {
          setFusionSortKey(o.key);
          setFusionSortDir('desc');
        }
      },
      "aria-pressed": active,
      className: `shrink-0 min-h-[44px] px-3 max-[359px]:px-2 rounded-xl text-[11px] font-black border whitespace-nowrap active:scale-95 ${active ? 'border-amber-300/70 bg-amber-500/25 text-amber-100' : 'bg-slate-900 border-white/10 text-slate-300'}`
    }, o.label, active && React.createElement("span", {
      className: "ml-0.5"
    }, fusionSortDir === 'asc' ? '▲' : '▼'));
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 w-3"
  })));
  const fusionGuide = renderScreenNote('fusion', '主が残り、副の絆経験値は主へ', ['上がった絆レベルの数だけ、主が強化ポイントを獲得します。', '主の名前・見た目・間合い適性・ステータス強化はそのまま維持されます（副の強化は引き継がれません）。', '技を引き継がない合体は0ダイヤ、引き継ぐ合体は3000ダイヤです。', '固有技の引き継ぎは、副が絆Lv.30以上のときだけ選べます。条件を満たすと副の固有技が主に記録されます。']);
  if (fusionStep === 'main') {
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "合体・主を選ぶ",
      accent: "text-violet-400",
      onBack: closeFusion,
      backLabel: "神殿へ戻る"
    }), React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, React.createElement(AssistantBubble, {
      scene: "fusion",
      compact: true
    })), React.createElement(TempleBand, null), fusionGuide, fusionSortBar, React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, masuMons.length === 0 ? React.createElement(ScreenEmpty, {
      emoji: "🐾",
      lines: ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。']
    }) : React.createElement("div", {
      className: "grid grid-cols-3 gap-2.5 pb-4"
    }, sortMasuList(masuMons).map(masu => {
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      if (!base) return null;
      return React.createElement("div", {
        key: masu.id,
        className: "relative"
      }, React.createElement("button", {
        onClick: () => {
          setFusionMainId(masu.id);
          setFusionSubId(null);
          setFusionSubIds([]);
          setFusionStep('sub');
        },
        style: MONSTER_CARD_STYLE,
        className: `${MONSTER_CARD_CLASS} ${TEMPLE_CARD_CLASS}`
      }, renderMonsterCardBody({
        masu,
        base,
        mon: null,
        sub: null
      })), React.createElement("button", {
        "aria-label": "詳しく見る",
        onClick: ev => {
          ev.stopPropagation();
          setMasuMonDetail(masu);
        },
        className: "absolute top-0 right-0 z-10 w-11 h-11 p-1 flex items-start justify-end active:scale-90"
      }, React.createElement("span", {
        className: "w-6 h-6 rounded-full bg-black/70 border border-white/20 flex items-center justify-center"
      }, React.createElement(Info, {
        size: 12,
        className: "text-white"
      }))));
    }))));
  }
  if (fusionStep === 'sub') {
    const main = getMasuMon(fusionMainId);
    if (!main) {
      resetFusionFlow();
      return null;
    }
    const candidates = sortMasuList(masuMons.filter(m => m.id !== fusionMainId));
    const candidateIds = new Set(candidates.map(m => m.id));
    const selectedSubs = fusionSubIds.map(id => getMasuMon(id)).filter(m => m && candidateIds.has(m.id) && !isMasuLocked(lockedMasuIds, m.id));
    const totalSubXp = selectedSubs.reduce((sum, sub) => sum + cappedBondXp(sub), 0);
    const plannedXp = cappedBondXp(main, totalSubXp);
    const plannedLevel = bondLevelInfo(plannedXp).level;
    const toggleFusionSub = id => {
      if (isMasuLocked(lockedMasuIds, id)) return;
      setFusionSubIds(prev => prev.includes(id) ? prev.filter(selectedId => selectedId !== id) : [...prev, id]);
    };
    const continueWithFusionSubs = () => {
      if (selectedSubs.length === 0) return;
      setFusionSubId(selectedSubs[0].id);
      setFusionInheritUniqueIds([]);
      setFusionInheritSkillKeys({});
      setFusionStep('confirm');
    };
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "合体・副を選ぶ",
      accent: "text-violet-400",
      backLabel: "主を選ぶへ戻る",
      onBack: () => {
        setFusionMainId(null);
        setFusionSubId(null);
        setFusionSubIds([]);
        setFusionStep('main');
      }
    }), React.createElement(TempleBand, {
      mon: React.createElement(DyedMonsterImage, {
        baseId: main.baseId,
        src: ALL_PLAYER_MONSTERS[main.baseId]?.imgUrl || ALL_PLAYER_MONSTERS[main.baseId]?.iconUrl,
        alt: main.name,
        masuColors: getMasuColors(main)
      }),
      plate: React.createElement("span", {
        style: {
          whiteSpace: 'normal',
          display: 'inline'
        }
      }, "「", React.createElement("b", null, main.name), "」に絆経験値を渡す「副」を選ぶ")
    }), React.createElement("div", {
      className: "shrink-0 mb-2 rounded-2xl border border-[#e9dfc3]/40 bg-slate-950 p-3"
    }, React.createElement("div", {
      className: "flex items-center justify-between gap-2"
    }, React.createElement("div", {
      className: "text-[13px] font-black text-white"
    }, "副 ", React.createElement("span", {
      className: "text-violet-300"
    }, selectedSubs.length, "体"), "選択中"), selectedSubs.length > 0 && React.createElement("button", {
      onClick: () => {
        setFusionSubId(null);
        setFusionSubIds([]);
      },
      className: "shrink-0 min-h-[44px] px-4 rounded-xl border border-white/15 bg-slate-900 text-[11px] font-black text-slate-200 active:scale-95"
    }, "全て解除")), React.createElement("div", {
      className: "mt-2 grid grid-cols-2 gap-2 text-[11px] font-bold"
    }, React.createElement("div", {
      className: `${SCREEN_PANEL_FLAT_CLASS} text-slate-300`
    }, "獲得予定XP", React.createElement("span", {
      className: "block text-sm text-cyan-300 font-black"
    }, "+", totalSubXp.toLocaleString())), React.createElement("div", {
      className: `${SCREEN_PANEL_FLAT_CLASS} text-slate-300`
    }, "主の予定値", React.createElement("span", {
      className: "block text-sm text-emerald-300 font-black"
    }, "Lv.", plannedLevel, " / ", plannedXp.toLocaleString(), " XP"))), selectedSubs.length > 0 && React.createElement("div", {
      className: "mt-2 max-h-16 overflow-y-auto mh-scroll space-y-1"
    }, selectedSubs.map(sub => React.createElement("div", {
      key: sub.id,
      className: "flex justify-between gap-2 text-[11px] text-slate-200"
    }, React.createElement("span", {
      className: "truncate"
    }, sub.name, "・絆Lv.", masuBondLevelInfo(sub).level), React.createElement("span", {
      className: "shrink-0 text-cyan-300"
    }, "+", cappedBondXp(sub).toLocaleString(), " XP")))), selectedSubs.length > 1 && React.createElement("div", {
      className: "mt-2 rounded-xl border border-violet-500/60 bg-violet-950/40 px-3 py-2 text-[11px] leading-relaxed font-bold text-violet-200"
    }, "複数副を選択順にまとめて合体します。固有技継承は確認画面で副ごとに選べ、Lv上限を超える場合は「限界突破して合体」も選べます。"), React.createElement("button", {
      onClick: continueWithFusionSubs,
      disabled: selectedSubs.length === 0,
      className: "mh-button mh-button-primary mt-2 w-full min-h-[52px] rounded-xl bg-violet-600 text-white text-[13px] font-black disabled:bg-slate-800 disabled:text-slate-400 active:scale-95"
    }, selectedSubs.length > 0 ? `副${selectedSubs.length}体で確認へ` : '合体に使うモンスターを選んでください')), fusionSortBar, React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, candidates.length === 0 ? React.createElement(ScreenEmpty, {
      emoji: "💫",
      lines: ['合体できる他のマスモンがいません。', 'マスモンが2体以上いると合体できます。']
    }) : React.createElement("div", {
      className: "grid grid-cols-3 gap-2.5 pb-4"
    }, candidates.map(masu => {
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      if (!base) return null;
      const locked = isMasuLocked(lockedMasuIds, masu.id);
      const selected = !locked && fusionSubIds.includes(masu.id);
      return React.createElement("div", {
        key: masu.id,
        className: "relative"
      }, React.createElement("button", {
        "aria-pressed": selected,
        disabled: locked,
        "data-fusion-sub-locked": locked ? '1' : undefined,
        onClick: () => toggleFusionSub(masu.id),
        style: MONSTER_CARD_STYLE,
        className: `${MONSTER_CARD_CLASS} relative ${TEMPLE_CARD_CLASS} ${locked ? 'opacity-60' : selected ? 'is-on ring-2 ring-yellow-300/60' : ''}`
      }, renderMonsterCardBody({
        masu,
        base,
        mon: null,
        sub: null,
        status: locked ? React.createElement("span", {
          className: "text-[10px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/50 text-amber-100"
        }, "🔒 お気に入り") : null
      }), selected && React.createElement("div", {
        className: "absolute top-1 left-1 z-10 w-6 h-6 rounded-full bg-violet-500 border-2 border-white flex items-center justify-center shadow-lg"
      }, React.createElement(Check, {
        size: 13,
        className: "text-white",
        strokeWidth: 4
      }))), React.createElement("button", {
        "aria-label": "詳しく見る",
        onClick: ev => {
          ev.stopPropagation();
          setMasuMonDetail(masu);
        },
        className: "absolute top-0 right-0 z-10 w-11 h-11 p-1 flex items-start justify-end active:scale-90"
      }, React.createElement("span", {
        className: "w-6 h-6 rounded-full bg-black/70 border border-white/20 flex items-center justify-center"
      }, React.createElement(Info, {
        size: 12,
        className: "text-white"
      }))));
    }))));
  }
  if (fusionStep === 'confirm') {
    const main = getMasuMon(fusionMainId);
    const selectedSubs = fusionSubIds.map(id => getMasuMon(id));
    const sub = selectedSubs[0];
    if (!main || selectedSubs.length === 0 || selectedSubs.some(candidate => !candidate)) {
      resetFusionFlow();
      return null;
    }
    const mainBase = ALL_PLAYER_MONSTERS[main.baseId];
    const subBase = ALL_PLAYER_MONSTERS[sub.baseId];
    if (!mainBase || !subBase) {
      resetFusionFlow();
      return null;
    }
    const mainLvl = masuBondLevelInfo(main);
    const subLvl = masuBondLevelInfo(sub);
    const inheritancePlan = buildFusionInheritancePlan({
      main,
      subs: selectedSubs,
      selectedSubIds: fusionInheritUniqueIds,
      choiceBySubId: fusionInheritSkillKeys
    });
    const soulInheritancePreview = buildFusionSoulRankInheritancePlan({
      main,
      subs: selectedSubs,
      inherit: false,
      gold,
      ownedItems
    });
    const previewMain = fusionInheritSoulRank && soulInheritancePreview.eligible ? soulInheritancePreview.previewMasu : main;
    const mainCap = normalizeMasuProgression(previewMain).levelCap;
    const subXp = selectedSubs.reduce((sum, candidate) => sum + cappedBondXp(candidate), 0);
    const beforeXp = cappedBondXp(main);
    const soulDiamondCost = fusionInheritSoulRank ? soulInheritancePreview.diamondCost : 0;
    const soulHeroProofCost = fusionInheritSoulRank ? soulInheritancePreview.heroProofCost : 0;
    const goldAfterSoul = Math.max(0, donationDiamondValue(gold) - soulDiamondCost);
    const proofAfterSoul = Math.max(0, ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID) - soulHeroProofCost);
    const previewItems = fusionInheritSoulRank ? {
      ...ownedItems,
      [HERO_PROOF_ITEM_ID]: proofAfterSoul
    } : ownedItems;
    const diamondSummary = buildFusionDiamondSummary({
      masu: previewMain,
      fusionXp: subXp,
      gold: goldAfterSoul,
      psycheOwned: ownedItemCount(previewItems, BREAKTHROUGH_ITEM_ID),
      mainLevel: mainLvl.level,
      subLevel: subLvl.level,
      inheritCount: inheritancePlan.inheritCount
    });
    const {
      inheritCost,
      breakthroughDiamondCost,
      breakthroughPlan
    } = diamondSummary;
    const normalTotalDiamondCost = soulDiamondCost + diamondSummary.normalDiamondCost;
    const totalDiamondCost = soulDiamondCost + diamondSummary.totalDiamondCost;
    const normalDiamondAfter = donationDiamondValue(gold) - normalTotalDiamondCost;
    const diamondAfter = donationDiamondValue(gold) - totalDiamondCost;
    const normalDiamondShortage = Math.max(0, -normalDiamondAfter);
    const diamondShortage = Math.max(0, -diamondAfter);
    const soulProofShortage = fusionInheritSoulRank ? soulInheritancePreview.heroProofShortage : 0;
    const canAfford = normalDiamondShortage === 0 && soulProofShortage === 0;
    const afterXp = cappedBondXp(previewMain, subXp);
    const afterLvl = bondLevelInfo(afterXp);
    const gainedLevels = afterLvl.level - mainLvl.level;
    const gainedLevelPoints = gainedEnhancePointsBetweenLevels(mainLvl.level, afterLvl.level);
    const reincarnateTransfer = selectedSubs.reduce((total, candidate) => {
      const transfer = transferableReincarnateBonus(candidate);
      return {
        points: total.points + transfer.points,
        count: total.count + transfer.count
      };
    }, {
      points: 0,
      count: 0
    });
    const wastedXp = Math.max(0, beforeXp + subXp - afterXp);
    const mainPointsNow = main.distAptPoints || 0;
    return React.createElement("div", {
      "data-mh-screen": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "合体の確認",
      accent: "text-violet-400",
      backLabel: "副を選ぶへ戻る",
      onBack: () => {
        setFusionSubId(null);
        setFusionStep('sub');
      }
    }), React.createElement("div", {
      className: SCREEN_LIST_CLASS
    }, React.createElement(TempleStage, {
      pair: React.createElement(React.Fragment, null, React.createElement("span", {
        className: "main"
      }, React.createElement(DyedMonsterImage, {
        baseId: main.baseId,
        src: mainBase.imgUrl || mainBase.iconUrl,
        alt: main.name,
        masuColors: getMasuColors(main)
      })), React.createElement("span", {
        className: "sub"
      }, React.createElement(DyedMonsterImage, {
        baseId: sub.baseId,
        src: subBase.imgUrl || subBase.iconUrl,
        alt: sub.name,
        masuColors: getMasuColors(sub)
      }))),
      plate: React.createElement(React.Fragment, null, React.createElement("span", null, React.createElement("b", null, main.name), " 主(残る)"), React.createElement("span", null, React.createElement("b", null, sub.name), selectedSubs.length > 1 ? ` ほか` : '', " 副", selectedSubs.length, "体(全て消える)"))
    }), soulInheritancePreview.eligible && React.createElement("button", {
      type: "button",
      "data-soul-rank-inherit-fusion": true,
      onClick: () => setFusionInheritSoulRank(v => !v),
      role: "switch",
      "aria-checked": fusionInheritSoulRank,
      className: `${TEMPLE_CARD_CLASS} w-full mb-2 min-h-[44px] rounded-xl p-3 text-left active:translate-y-px ${fusionInheritSoulRank ? 'is-on border-2' : 'border'}`
    }, React.createElement("div", {
      className: "flex items-center justify-between gap-3"
    }, React.createElement("div", {
      className: "min-w-0"
    }, React.createElement("div", {
      className: "text-[12px] font-black text-sky-200"
    }, "魂格を引き継いで合体"), React.createElement("div", {
      className: "text-[10px] font-bold text-slate-400 mt-0.5"
    }, soulInheritancePreview.currentStage > 0 ? `魂格${['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][soulInheritancePreview.currentStage]}` : '魂格なし', ' → ', "魂格", ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][soulInheritancePreview.targetStage], ' ／ ', "Lv上限 ", normalizeMasuProgression(main).levelCap, " → ", soulInheritancePreview.targetLevelCap), React.createElement("div", {
      className: "text-[11px] font-black mt-1 text-amber-200"
    }, "追加 ", soulInheritancePreview.diamondCost.toLocaleString(), "ダイヤ + 勇者の証", soulInheritancePreview.heroProofCost), React.createElement("div", {
      className: "text-[10px] leading-relaxed text-slate-400 mt-1"
    }, "副の魂格P・最高到達Lv・魂格特性はコピーしません。通常合体も選べます。")), React.createElement("span", {
      "aria-hidden": "true",
      className: `w-5 h-5 shrink-0 rounded-full border-2 ${fusionInheritSoulRank ? 'border-sky-100 bg-sky-300 shadow-[0_0_8px_#7dd3fc]' : 'border-slate-500 bg-slate-800'}`
    })), fusionInheritSoulRank && soulInheritancePreview.heroProofShortage > 0 && React.createElement("div", {
      className: "mt-1.5 text-[11px] font-black text-red-300"
    }, "勇者の証 あと ", soulInheritancePreview.heroProofShortage), fusionInheritSoulRank && soulInheritancePreview.diamondShortage > 0 && React.createElement("div", {
      className: "mt-1.5 text-[11px] font-black text-red-300"
    }, "魂格継承分だけでダイヤ あと ", soulInheritancePreview.diamondShortage.toLocaleString())), React.createElement("div", {
      className: `${TEMPLE_CARD_CLASS} mb-2 rounded-2xl border p-3`
    }, React.createElement("div", {
      className: "text-[13px] font-black text-slate-100 mb-2"
    }, "合体後の「", main.name, "」"), React.createElement("div", {
      className: "grid grid-cols-3 items-center gap-1 mb-2"
    }, React.createElement("div", {
      className: "text-center"
    }, React.createElement("div", {
      className: "text-[10px] text-slate-400 font-bold"
    }, "いま"), React.createElement("div", {
      className: "text-[15px] font-mono font-black text-slate-300"
    }, "絆Lv.", mainLvl.level)), React.createElement("div", {
      className: "text-center text-slate-400 text-[14px] font-black"
    }, "→"), React.createElement("div", {
      className: "text-center"
    }, React.createElement("div", {
      className: "text-[10px] text-pink-400 font-bold"
    }, "合体後"), React.createElement("div", {
      className: "text-[15px] font-mono font-black text-pink-300"
    }, "絆Lv.", afterLvl.level), React.createElement("div", {
      className: "text-[10px] text-slate-400 font-bold"
    }, "上限 Lv.", mainCap, fusionInheritSoulRank && soulInheritancePreview.eligible ? '（魂格継承後）' : ''))), React.createElement("div", {
      className: "space-y-1"
    }, React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "絆レベル"), React.createElement("span", {
      className: `font-black ${gainedLevels > 0 ? 'text-pink-300' : 'text-slate-400'}`
    }, gainedLevels > 0 ? `+${gainedLevels}` : '変化なし')), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "絆経験値"), React.createElement("span", {
      className: "text-white font-black"
    }, (main.bondXp || 0).toLocaleString(), " → ", afterXp.toLocaleString(), " XP")), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "次のレベルまで"), React.createElement("span", {
      className: "text-slate-300 font-black"
    }, afterLvl.xpIntoLevel.toLocaleString(), " / ", afterLvl.xpForNext.toLocaleString(), " XP")), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "強化ポイント"), React.createElement("span", {
      className: `font-black ${gainedLevelPoints + reincarnateTransfer.points > 0 ? 'text-amber-300' : 'text-slate-400'}`
    }, mainPointsNow, " → ", mainPointsNow + gainedLevelPoints + reincarnateTransfer.points, gainedLevelPoints + reincarnateTransfer.points > 0 && React.createElement("span", {
      className: "text-amber-200"
    }, " (+", gainedLevelPoints + reincarnateTransfer.points, ")")))), gainedLevels === 0 && wastedXp === 0 && React.createElement("div", {
      className: "text-[10px] text-slate-400 leading-relaxed mt-2"
    }, "※ 絆経験値は加算されますが、次のレベルには届きません(強化ポイントは増えません)"), wastedXp > 0 && React.createElement("div", {
      className: "text-[11px] text-amber-200 leading-relaxed mt-2 bg-amber-950/40 border border-amber-500/60 rounded-xl px-3 py-2"
    }, React.createElement("b", {
      className: "text-amber-300"
    }, "この合体ではLv上限を超える経験値を獲得します"), React.createElement("br", null), "通常合体では、超過する ", wastedXp.toLocaleString(), " XP は失われます。")), breakthroughPlan.count > 0 && React.createElement("div", {
      className: `${TEMPLE_CARD_CLASS} mb-2 rounded-2xl border p-3 space-y-1`
    }, React.createElement("div", {
      className: "flex justify-between text-[12px] font-black text-violet-200"
    }, React.createElement("span", null, "合体後予定"), React.createElement("span", null, "Lv.", breakthroughPlan.plannedLevel)), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "現在のLv上限"), React.createElement("span", null, "Lv.", mainCap)), React.createElement("div", {
      className: "flex justify-between text-[12px] font-black"
    }, React.createElement("span", {
      className: "text-slate-300"
    }, "必要な限界突破"), React.createElement("span", {
      className: "text-violet-300"
    }, "×", breakthroughPlan.count)), React.createElement("div", {
      className: `flex justify-between text-[11px] font-bold ${breakthroughPlan.psycheShortage ? 'text-red-300' : 'text-fuchsia-300'}`
    }, React.createElement("span", null, "虹のプシュケー"), React.createElement("span", null, breakthroughPlan.psycheHave.toLocaleString(), " / ", breakthroughPlan.psycheCost.toLocaleString(), breakthroughPlan.psycheShortage ? `（あと${breakthroughPlan.psycheShortage.toLocaleString()}個）` : '')), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold text-amber-300"
    }, React.createElement("span", null, "限界突破のダイヤ"), React.createElement("span", null, breakthroughDiamondCost.toLocaleString())), breakthroughPlan.diamondCosts.length > 1 && React.createElement("div", {
      className: "text-right text-[10px] text-slate-400"
    }, breakthroughPlan.diamondCosts.map(value => value.toLocaleString()).join(' + ')), !breakthroughPlan.canReceiveAll && React.createElement("div", {
      className: "text-[11px] text-red-300 font-black"
    }, "最大上限Lv.", MAX_MASU_LEVEL_CAP, "でも全XPは受け取れません。"), React.createElement("div", {
      className: "text-[10px] leading-relaxed text-slate-400"
    }, "限界突破分の固有技ポイントは「あとで決める」として保持されます。")), React.createElement("div", {
      className: `${SCREEN_PANEL_CLASS} ${TEMPLE_CARD_CLASS} mb-2 space-y-1.5`
    }, React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "副の数"), React.createElement("span", {
      className: "text-violet-300 font-black"
    }, selectedSubs.length, "体")), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "合計獲得予定XP"), React.createElement("span", {
      className: "text-pink-300 font-black"
    }, subXp.toLocaleString(), " XP")), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "実際に入るXP"), React.createElement("span", {
      className: "text-emerald-300 font-black"
    }, Math.max(0, afterXp - beforeXp).toLocaleString(), " XP")), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "失われるXP"), React.createElement("span", {
      className: wastedXp > 0 ? "text-amber-300 font-black" : "text-slate-300 font-black"
    }, wastedXp.toLocaleString(), " XP")), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "合体後予定Lv"), React.createElement("span", {
      className: "text-pink-300 font-black"
    }, "Lv.", afterLvl.level)), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "転生育成ボーナス"), React.createElement("span", {
      className: "text-amber-300 font-black"
    }, reincarnateTransfer.count, "回分 / +", reincarnateTransfer.points, "P")), reincarnateTransfer.count > 0 && React.createElement("div", {
      className: "text-[10px] leading-relaxed text-slate-400"
    }, selectedSubs.length === 1 ? `副自身 ${normalizeMasuProgression(sub).reincarnateCount}回＋継承済み ${inheritedReincarnateCountOf(sub)}回分を全量継承します` : `選択した副${selectedSubs.length}体の転生由来分を全て累積します`), React.createElement("div", {
      className: "pt-2 border-t border-white/10 text-[11px] font-black text-violet-200 tracking-wider"
    }, "ダイヤ消費"), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "所持ダイヤ"), React.createElement("span", {
      className: "text-white font-black"
    }, Math.max(0, Math.floor(Number(gold) || 0)).toLocaleString())), fusionInheritSoulRank && soulInheritancePreview.eligible && React.createElement(React.Fragment, null, React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "魂格継承ダイヤ"), React.createElement("span", {
      className: "text-sky-300 font-black"
    }, soulDiamondCost.toLocaleString())), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "勇者の証"), React.createElement("span", {
      className: soulProofShortage ? 'text-red-300 font-black' : 'text-sky-200 font-black'
    }, ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID), " / ", soulHeroProofCost, soulProofShortage ? `（あと${soulProofShortage}）` : ''))), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "継承する固有技数"), React.createElement("span", {
      className: "text-amber-300 font-black"
    }, inheritancePlan.inheritCount, "個")), React.createElement("div", {
      className: "flex justify-between gap-2 text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400 shrink-0"
    }, "継承対象"), React.createElement("span", {
      className: "text-amber-200 font-black text-right"
    }, inheritancePlan.inheritedEntries.length ? inheritancePlan.inheritedEntries.map(entry => `${entry.sub.name}「${entry.chosen?.unique?.name || entry.subBase.unique.name}」`).join('、') : 'なし')), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "固有技継承ダイヤ合計"), React.createElement("span", {
      className: "text-amber-300 font-black"
    }, inheritCost.toLocaleString())), React.createElement("div", {
      className: "flex justify-between text-[11px] font-bold"
    }, React.createElement("span", {
      className: "text-slate-400"
    }, "限界突破 ×", breakthroughPlan.count), React.createElement("span", {
      className: "text-amber-300 font-black"
    }, breakthroughDiamondCost.toLocaleString())), React.createElement("div", {
      className: "border-t border-white/15 pt-2 flex justify-between text-[13px] font-black"
    }, React.createElement("span", {
      className: "text-slate-200"
    }, "合計消費"), React.createElement("span", {
      className: diamondShortage ? 'text-red-300' : 'text-amber-300'
    }, totalDiamondCost.toLocaleString())), React.createElement("div", {
      className: "flex justify-between text-[13px] font-black"
    }, React.createElement("span", {
      className: "text-slate-200"
    }, "合体後ダイヤ残高"), React.createElement("span", {
      className: diamondShortage ? 'text-red-300' : 'text-emerald-300'
    }, Math.max(0, diamondAfter).toLocaleString())), diamondShortage > 0 && React.createElement("div", {
      className: "text-[11px] text-red-300 font-black text-right"
    }, "あと", diamondShortage.toLocaleString(), "ダイヤ必要")), React.createElement("div", {
      className: "space-y-2 mb-2"
    }, inheritancePlan.entries.map(entry => {
      const selected = fusionInheritUniqueIds.includes(entry.sub.id);
      const pick = key => {
        if (key == null) {
          setFusionInheritUniqueIds(prev => prev.filter(id => id !== entry.sub.id));
          return;
        }
        setFusionInheritSkillKeys(prev => ({
          ...prev,
          [entry.sub.id]: key
        }));
        setFusionInheritUniqueIds(prev => prev.includes(entry.sub.id) ? prev : [...prev, entry.sub.id]);
      };
      const unusedPoints = normalizeMasuProgression(entry.sub).uniqueSkillPoints;
      const radio = on => React.createElement("span", {
        className: `shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center ${on ? 'border-amber-400' : 'border-slate-500'}`
      }, on && React.createElement("span", {
        className: "w-2.5 h-2.5 rounded-full bg-amber-400"
      }));
      return React.createElement("div", {
        key: entry.sub.id,
        "data-fusion-inherit-pick": true,
        className: `${TEMPLE_CARD_CLASS} rounded-2xl border p-3 space-y-1.5`
      }, React.createElement("div", {
        className: "text-[12px] font-black text-white"
      }, entry.sub.name, " から引き継ぐ技を選ぶ"), React.createElement("div", {
        className: "text-[10px] font-bold text-slate-400"
      }, "1つだけ選べます(副1体につき1つ・", FUSION_INHERIT_COST.toLocaleString(), "ダイヤ)"), !entry.eligible && React.createElement("div", {
        className: "text-[10px] leading-relaxed text-slate-400 font-bold"
      }, "絆Lv", FUSION_INHERIT_MIN_SUB_LEVEL, "以上と継承可能な固有技が必要です"), entry.eligible && React.createElement(React.Fragment, null, React.createElement("button", {
        type: "button",
        role: "radio",
        "aria-checked": !selected,
        onClick: () => pick(null),
        className: `w-full min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-xl border text-left active:scale-[0.99] ${!selected ? 'bg-slate-800/80 border-slate-400/60' : 'bg-slate-900 border-white/10'}`
      }, radio(!selected), React.createElement("span", {
        className: "text-[12px] font-black text-white"
      }, "引き継がない")), entry.options.map(option => {
        const on = selected && entry.chosenKey === option.key;
        const summary = uniqueBoostSummaryText(option.boosts);
        const name = uniqueSkillAtLevel(option.unique, option.level)?.name || option.unique?.name || '固有技';
        return React.createElement("button", {
          key: option.key,
          type: "button",
          role: "radio",
          "aria-checked": on,
          "data-fusion-inherit-option": option.key,
          disabled: option.duplicate,
          onClick: () => pick(option.key),
          className: `w-full min-h-[44px] flex items-start gap-2 px-3 py-2 rounded-xl border text-left active:scale-[0.99] disabled:opacity-50 ${on ? 'bg-amber-950/50 border-amber-400/80' : 'bg-slate-900 border-white/10'}`
        }, radio(on), React.createElement("span", {
          className: "min-w-0 flex-1"
        }, React.createElement("span", {
          className: "flex items-baseline justify-between gap-2"
        }, React.createElement("span", {
          className: "min-w-0 truncate text-[12px] font-black text-white"
        }, name), React.createElement("span", {
          className: "shrink-0 text-[10px] font-mono font-black text-amber-300"
        }, "Lv.", option.level)), React.createElement("span", {
          className: "block text-[10px] font-bold text-indigo-300"
        }, option.own ? '自前' : `引き継ぎ${option.unique?.sourceMasuName ? `(${option.unique.sourceMasuName})` : ''}`), option.duplicate ? React.createElement("span", {
          className: "block text-[10px] font-bold text-rose-300/80"
        }, "同じ系統の固有技を主がすでに持っています") : React.createElement("span", {
          className: "block text-[10px] font-bold text-amber-200"
        }, "オリジナル強化:", summary || (option.level >= MAX_UNIQUE_SKILL_LEVEL ? 'なし' : `なし(Lv.${MAX_UNIQUE_SKILL_LEVEL} から積めます)`))));
      }), selected && entry.inherited && React.createElement("div", {
        className: "rounded-lg bg-amber-900/30 px-2 py-1.5 text-[11px] font-black text-amber-200"
      }, "Lv とオリジナル強化も一緒に引き継ぎます"), selected && !entry.inherited && React.createElement("div", {
        className: "rounded-lg bg-slate-800/60 px-2 py-1.5 text-[10px] font-bold text-slate-300"
      }, "選んだ技は同じ系統の固有技が主または先の副から継承されるため、引き継ぎません(費用もかかりません)")), unusedPoints > 0 && React.createElement("div", {
        className: "rounded-lg bg-rose-950/40 px-2 py-1.5 text-[11px] font-black text-rose-300"
      }, "副の未使用固有技P ", unusedPoints.toLocaleString(), " は消えます"));
    })), React.createElement("p", {
      className: "mb-2 text-center text-[11px] font-black leading-relaxed text-red-300"
    }, "合体すると", selectedSubs.length === 1 ? `副の「${sub.name}」` : `選択した副${selectedSubs.length}体`, "はいなくなります。この操作は取り消せません。")), React.createElement("div", {
      className: `grid grid-cols-1 gap-2 ${SCREEN_FOOTER_CLASS}`
    }, breakthroughPlan.count > 0 && React.createElement("button", {
      onClick: async () => {
        if (diamondShortage || soulProofShortage || !breakthroughPlan.canAfford) return;
        const result = await executeMasuFusion(true);
        if (!result) return;
        setFusionResultData(result);
        setFusionStep('anim');
        Audio_.se.fusion();
      },
      disabled: !!diamondShortage || !!soulProofShortage || !breakthroughPlan.canAfford || fusionProcessingRef.current,
      className: "mhg-plate wide w-full min-h-[52px] py-2 leading-tight"
    }, React.createElement("span", null, "限界突破 ×", breakthroughPlan.count, " して合体", React.createElement("span", {
      className: "block text-[10px] font-bold opacity-80"
    }, totalDiamondCost.toLocaleString(), "ダイヤ消費 → 残り", Math.max(0, diamondAfter).toLocaleString()))), React.createElement("button", {
      onClick: async () => {
        if (!canAfford) return;
        const result = await executeMasuFusion(false);
        if (!result) return;
        setFusionResultData(result);
        setFusionStep('anim');
        Audio_.se.fusion();
      },
      disabled: !canAfford || fusionProcessingRef.current,
      className: `mhg-plate wide${breakthroughPlan.count > 0 ? ' thin' : ''} w-full min-h-[52px] py-2 leading-tight`
    }, React.createElement("span", null, breakthroughPlan.count > 0 ? '通常合体' : '合体する', React.createElement("span", {
      className: "block text-[10px] font-bold opacity-80"
    }, normalTotalDiamondCost.toLocaleString(), "ダイヤ消費", fusionInheritSoulRank && soulHeroProofCost > 0 ? ` + 証${soulHeroProofCost}` : '', " → 残り", Math.max(0, normalDiamondAfter).toLocaleString())))));
  }
  if (fusionStep === 'anim') {
    const d = fusionResultData;
    if (!d) return null;
    return React.createElement("div", {
      className: "fixed inset-0 flex items-center justify-center",
      style: {
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2,6,23,0.97)',
        zIndex: 32000,
        overflow: 'hidden'
      }
    }, fusionAnimPhase >= 3 && React.createElement("div", {
      className: "absolute inset-0",
      style: {
        animation: 'fusionFlashFade 700ms ease-out forwards'
      }
    }), React.createElement("div", {
      className: "flex items-center justify-center gap-6 relative"
    }, React.createElement("div", {
      className: "w-28 h-28 rounded-full overflow-hidden border-4 border-violet-400 shadow-[0_0_30px_rgba(167,139,250,0.6)] bg-slate-900",
      style: {
        animation: fusionAnimPhase === 1 ? 'fusionSlideInLeft 700ms ease-out forwards' : fusionAnimPhase >= 2 ? 'fusionMergeShake 600ms ease-in-out' : 'none'
      }
    }, d.mainIconUrl ? React.createElement(DyedMonsterImage, {
      baseId: d.mainBaseId,
      src: d.mainIconUrl,
      alt: d.mainName,
      masuColors: d.mainColors,
      className: "w-full h-full object-cover"
    }) : React.createElement("div", {
      className: "w-full h-full flex items-center justify-center text-5xl"
    }, d.mainEmoji)), React.createElement("div", {
      className: "w-28 h-28 rounded-full overflow-hidden border-4 border-slate-400 shadow-[0_0_30px_rgba(148,163,184,0.5)] bg-slate-900",
      style: {
        animation: fusionAnimPhase === 1 ? 'fusionSlideInRight 700ms ease-out forwards' : fusionAnimPhase >= 2 ? 'fusionMergeShake 600ms ease-in-out' : 'none'
      }
    }, d.subIconUrl ? React.createElement(DyedMonsterImage, {
      baseId: d.subBaseId,
      src: d.subIconUrl,
      alt: d.subName,
      masuColors: d.subColors,
      className: "w-full h-full object-cover"
    }) : React.createElement("div", {
      className: "w-full h-full flex items-center justify-center text-5xl"
    }, d.subEmoji)), fusionAnimPhase >= 3 && React.createElement("div", {
      className: "absolute left-1/2 top-1/2 rounded-full bg-white",
      style: {
        width: '40px',
        height: '40px',
        marginLeft: '-20px',
        marginTop: '-20px',
        animation: 'fusionFlashBurst 700ms ease-out forwards'
      }
    })));
  }
  const d = fusionResultData;
  if (!d) {
    resetFusionFlow();
    return null;
  }
  const pctAfter = Math.max(0, Math.min(100, d.after.xpIntoLevel / Math.max(1, d.after.xpForNext) * 100));
  return React.createElement("div", {
    className: "fixed inset-0 flex flex-col items-center justify-center p-6",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(24px, env(safe-area-inset-top))',
      paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
      backgroundColor: 'rgba(2,6,23,0.97)',
      zIndex: 32000
    }
  }, React.createElement(Sparkles, {
    size: 32,
    className: "text-amber-300 mb-2"
  }), React.createElement("h2", {
    className: "text-xl font-black italic text-white mb-1"
  }, "合体完了！"), React.createElement("div", {
    className: "w-24 h-24 rounded-full overflow-hidden border-4 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.5)] mb-3 bg-slate-900"
  }, d.mainIconUrl ? React.createElement(DyedMonsterImage, {
    baseId: d.mainBaseId,
    src: d.mainIconUrl,
    alt: d.mainName,
    masuColors: d.mainColors,
    className: "w-full h-full object-cover"
  }) : React.createElement("div", {
    className: "w-full h-full flex items-center justify-center text-5xl"
  }, d.mainEmoji)), React.createElement("div", {
    className: "text-sm font-black text-white text-center mb-3"
  }, d.mainName, "が", d.subCount > 1 ? `副${d.subCount}体を合体し、` : React.createElement(React.Fragment, null, "「", d.subName, "」の"), "絆経験値", React.createElement("span", {
    className: "text-pink-300"
  }, " ", d.gainedXp.toLocaleString(), " XP"), "を受け継いだ！"), React.createElement("div", {
    className: "w-full max-w-xs bg-slate-900/70 border border-pink-500/60 rounded-2xl p-3 mb-2"
  }, React.createElement("div", {
    className: "flex justify-between text-[11px] text-pink-300 font-black mb-1"
  }, React.createElement("span", null, "絆Lv.", d.before.level), React.createElement("span", null, "→"), React.createElement("span", null, "絆Lv.", d.after.level)), React.createElement("div", {
    className: "w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-pink-500/20"
  }, React.createElement("div", {
    className: "h-full bg-gradient-to-r from-pink-500 to-rose-400",
    style: {
      width: `${pctAfter}%`
    }
  })), d.gainedLevels > 0 && React.createElement("div", {
    className: "text-[11px] text-emerald-400 font-black text-center mt-1.5"
  }, "絆レベルが", d.gainedLevels, "上がった！")), d.soulRankInherited && React.createElement("div", {
    "data-soul-rank-inherit-result": true,
    className: "text-[11px] leading-relaxed text-sky-200 font-black bg-sky-950/50 border border-sky-500/60 rounded-xl px-3 py-2 mb-2"
  }, "魂格を継承しました：", d.soulRankFromStage > 0 ? `魂格${['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][d.soulRankFromStage]}` : '魂格なし', " → 魂格", ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][d.soulRankToStage], React.createElement("br", null), React.createElement("span", {
    className: "text-[10px] text-slate-400"
  }, "追加 ", d.soulRankDiamondCost.toLocaleString(), "ダイヤ / 勇者の証", d.soulRankHeroProofCost)), d.inherited && React.createElement("div", {
    className: "text-[11px] leading-relaxed text-amber-300 font-black bg-amber-950/50 border border-amber-500/60 rounded-xl px-3 py-2 mb-2"
  }, "「", d.subName, "」の固有技を継承データとして記録しました"), d.inheritedReincarnateCount > 0 && React.createElement("div", {
    className: "text-[11px] leading-relaxed text-amber-200 font-black bg-amber-950/50 border border-amber-500/60 rounded-xl px-3 py-2 mb-2"
  }, "転生育成ボーナス ", d.inheritedReincarnateCount, "回分（強化ポイント +", d.inheritedReincarnatePoints, "）を継承しました"), React.createElement("div", {
    className: "text-[11px] text-slate-400 font-bold mb-4"
  }, "ダイヤを", d.cost.toLocaleString(), "消費しました"), React.createElement("button", {
    onClick: continueFusionFlow,
    className: "mh-button mh-button-primary w-full max-w-xs min-h-[52px] bg-violet-600 text-white py-3.5 rounded-xl font-black text-sm shadow-lg active:scale-95"
  }, "閉じる"));
}
function SkipPickScreen({
  changeSkipCount,
  closeBattleSkip,
  difficulty,
  getActiveMonsterList,
  getMasuBondLevel,
  getUnlockedBaseMonsterList,
  ownedItems,
  setSkipConfirmOpen,
  setSkipPickTab,
  skipClearSlot,
  skipFlow,
  skipFlowCount,
  skipMaxCount,
  skipMonKey,
  skipPickMon,
  skipPickTab
}) {
  const item = BREEDER_MARKET_ITEMS.find(i => i.id === skipFlow.itemId);
  const label = DIFFICULTY_SETTINGS[skipFlow.difficulty]?.label || skipFlow.difficulty;
  const list = skipPickTab === 'base' ? getUnlockedBaseMonsterList() : getActiveMonsterList();
  const chosen = [skipFlow.hero, ...(skipFlow.allies || [])].filter(Boolean);
  const chosenKeys = new Set(chosen.map(skipMonKey));
  const slotLabels = ['勇者モン', '供モン1', '供モン2', '供モン3'];
  const slotMons = [skipFlow.hero, ...(skipFlow.allies || [])];
  return React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      backgroundColor: '#020617',
      zIndex: 30000
    },
    className: "absolute inset-0 p-4 pt-6 flex flex-col overflow-hidden"
  }, React.createElement("div", {
    className: "mb-2 flex items-center justify-between px-2 shrink-0"
  }, React.createElement("button", {
    type: "button",
    "aria-label": "戻る",
    onClick: closeBattleSkip,
    className: "mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90"
  }, React.createElement(ArrowLeft, {
    size: 20
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("h2", {
    className: "text-lg font-black italic text-teal-400 uppercase tracking-widest"
  }, "スキップ・", label), React.createElement("div", {
    className: "w-[76px]"
  })), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "skipPick",
    compact: true
  })), React.createElement("div", {
    className: "w-full max-w-md mx-auto shrink-0"
  }, React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5"
  }, slotLabels.map((sl, idx) => {
    const mon = slotMons[idx];
    return React.createElement("button", {
      key: sl,
      disabled: !mon,
      onClick: () => skipClearSlot(idx),
      className: `rounded-2xl border-2 p-1.5 flex flex-col items-center gap-1 ${mon ? 'border-teal-400 bg-teal-950/50 active:scale-95' : 'border-dashed border-slate-700 bg-slate-900/50'}`
    }, React.createElement("span", {
      className: `text-[7px] font-black uppercase ${idx === 0 ? 'text-amber-300' : 'text-slate-400'}`
    }, sl), React.createElement("div", {
      className: "w-10 h-10 rounded-full overflow-hidden border border-white/10 flex items-center justify-center bg-black/30"
    }, mon ? mon.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: mon.id,
      src: mon.imgUrl,
      alt: mon.name,
      masuColors: mon.colors,
      className: "w-full h-full object-contain"
    }) : React.createElement("span", {
      className: "text-lg"
    }, mon.emoji) : React.createElement("span", {
      className: "text-slate-600 text-lg"
    }, "＋")), React.createElement("span", {
      className: "text-[8px] font-black text-white truncate w-full text-center"
    }, mon ? mon.name : '未選択'));
  })), React.createElement("div", {
    className: "text-[9px] text-slate-500 font-bold mt-1 px-1 text-center"
  }, "上のわくをタップすると外せます。絆経験値が入るのはマスモンだけです"), React.createElement("div", {
    className: "flex gap-1.5 mt-2"
  }, [['roster', '編成'], ['base', 'ベースモン']].map(([key, tabLabel]) => React.createElement("button", {
    key: key,
    onClick: () => setSkipPickTab(key),
    "aria-pressed": skipPickTab === key,
    className: `flex-1 min-h-[38px] rounded-2xl font-black text-[12px] border-2 active:scale-95 ${skipPickTab === key ? 'bg-teal-600 border-teal-300 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`
  }, tabLabel)))), React.createElement("div", {
    className: "flex-1 overflow-y-auto mh-scroll w-full max-w-md mx-auto min-h-0 mt-2"
  }, React.createElement("div", {
    className: "grid grid-cols-3 gap-2 pb-4"
  }, list.map(mon => {
    const used = chosenKeys.has(skipMonKey(mon));
    const full = chosen.length >= 4;
    return React.createElement("button", {
      key: skipMonKey(mon),
      disabled: used || full,
      onClick: () => skipPickMon(mon),
      className: `rounded-2xl border-2 p-2 flex flex-col items-center gap-1 ${used ? 'border-teal-500 bg-teal-950/40 opacity-50' : 'border-slate-800 bg-slate-900 active:scale-95'} disabled:opacity-40`
    }, React.createElement("div", {
      className: "w-12 h-12 rounded-full overflow-hidden border border-white/10 flex items-center justify-center bg-black/30"
    }, mon.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: mon.id,
      src: mon.imgUrl,
      alt: mon.name,
      masuColors: mon.colors,
      className: "w-full h-full object-contain"
    }) : React.createElement("span", {
      className: "text-2xl"
    }, mon.emoji)), React.createElement("div", {
      className: "text-[9px] font-black text-white truncate w-full text-center"
    }, mon.name), React.createElement("div", {
      className: "text-[7px] font-black"
    }, mon.masuId ? React.createElement("span", {
      className: "text-pink-300"
    }, "絆Lv.", getMasuBondLevel(mon.masuId).level) : React.createElement("span", {
      className: "text-slate-500"
    }, "マスモン未登録")));
  }))), React.createElement("div", {
    className: "w-full max-w-md mx-auto shrink-0 pt-2"
  }, React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold text-center mb-1"
  }, item?.name, " 所持数 ", ownedItems[skipFlow.itemId] || 0, " 枚"), (() => {
    const max = skipMaxCount(skipFlow.itemId);
    const n = skipFlowCount();
    return React.createElement("div", {
      className: "flex items-center gap-2 mb-2"
    }, React.createElement("span", {
      className: "text-[10px] font-black text-slate-400 shrink-0"
    }, "使う枚数"), React.createElement("button", {
      disabled: n <= 1,
      onClick: () => changeSkipCount(n - 1),
      "aria-label": "使う枚数を1枚減らす",
      className: "shrink-0 w-11 h-11 rounded-xl bg-slate-800 text-white font-black text-lg active:scale-95 disabled:opacity-30"
    }, "−"), React.createElement("div", {
      className: "flex flex-1 min-w-0 items-center justify-center gap-1"
    }, React.createElement(CountInput, {
      value: n,
      max: max,
      onChange: changeSkipCount,
      unit: "枚",
      label: "使う枚数",
      className: "w-16",
      dataAttrs: {
        'data-skip-count-input': true
      }
    }), React.createElement("span", {
      className: "shrink-0 text-[10px] font-black text-slate-400"
    }, "/ ", max, "枚")), React.createElement("button", {
      disabled: n >= max,
      onClick: () => changeSkipCount(n + 1),
      "aria-label": "使う枚数を1枚増やす",
      className: "shrink-0 w-11 h-11 rounded-xl bg-slate-800 text-white font-black text-lg active:scale-95 disabled:opacity-30"
    }, "＋"), React.createElement("button", {
      disabled: n >= max,
      onClick: () => changeSkipCount(max),
      className: "shrink-0 h-11 px-3 rounded-xl bg-slate-700 text-white font-black text-[11px] active:scale-95 disabled:opacity-30"
    }, "全部"));
  })(), React.createElement("button", {
    disabled: !skipFlow.hero,
    onClick: () => setSkipConfirmOpen(true),
    className: "w-full min-h-[52px] rounded-2xl bg-teal-600 text-white font-black text-sm uppercase shadow-lg active:scale-[.98] disabled:bg-slate-800 disabled:text-slate-500"
  }, "決定")));
}
function SkipConfirmDialog({
  difficulty,
  executeBattleSkip,
  ownedItems,
  setSkipConfirmOpen,
  skipFlow,
  skipFlowCount
}) {
  const item = BREEDER_MARKET_ITEMS.find(i => i.id === skipFlow.itemId);
  const useCount = skipFlowCount();
  return React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-4",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(16px, env(safe-area-inset-top))',
      paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
      backgroundColor: 'rgba(0,0,0,0.92)',
      zIndex: 41000
    },
    role: "dialog",
    "aria-modal": "true"
  }, React.createElement("div", {
    className: "bg-slate-900 border-2 border-teal-500 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-center"
  }, React.createElement("div", {
    className: "text-4xl mb-2"
  }, item?.emoji), React.createElement("h3", {
    className: "text-base font-black text-white mb-1"
  }, item?.name, "を", useCount, "枚使いますか？"), React.createElement("div", {
    className: "text-[11px] text-slate-400 font-bold mb-2"
  }, DIFFICULTY_SETTINGS[skipFlow.difficulty]?.label, " を最後まで進めた扱いで、経験値とダイヤを", useCount, "周ぶん受け取ります"), React.createElement("div", {
    className: "text-[11px] font-black text-teal-200 bg-black/40 border border-teal-500/30 rounded-xl py-2 mb-4"
  }, "所持数 ", ownedItems[skipFlow.itemId] || 0, "枚 → ", Math.max(0, (ownedItems[skipFlow.itemId] || 0) - useCount), "枚"), React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("button", {
    onClick: () => setSkipConfirmOpen(false),
    className: "w-2/5 bg-slate-800 text-slate-300 py-3.5 rounded-2xl font-black text-sm"
  }, "いいえ"), React.createElement("button", {
    onClick: executeBattleSkip,
    className: "w-3/5 bg-teal-600 text-white py-3.5 rounded-2xl font-black text-sm shadow-lg active:scale-95"
  }, "はい"))));
}
function SkipResultScreen({
  difficulty,
  onClose,
  ownedItems,
  skipAnimPhase,
  skipResult
}) {
  return React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      backgroundColor: '#020617',
      zIndex: 30000
    },
    className: "absolute inset-0 p-4 pt-6 flex flex-col overflow-hidden"
  }, React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll w-full max-w-sm mx-auto"
  }, React.createElement("div", {
    className: "text-center py-4"
  }, React.createElement("div", {
    className: "text-5xl mb-1",
    style: {
      animation: 'idleSpark 900ms ease-in-out infinite'
    }
  }, skipResult.itemEmoji), React.createElement("div", {
    className: "text-[10px] font-black tracking-[.3em] text-teal-400 uppercase"
  }, "Skip Complete"), React.createElement("div", {
    className: "w-full max-w-sm mx-auto mt-3 text-left"
  }, React.createElement(AssistantBubble, {
    scene: "skipResult",
    compact: true
  })), React.createElement("h2", {
    className: "text-2xl font-black italic text-white mt-1"
  }, DIFFICULTY_SETTINGS[skipResult.difficulty]?.label, " 突破！"), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold mt-1"
  }, skipResult.itemName, " を", skipResult.count || 1, "枚使いました（残り ", ownedItems[skipResult.itemId] || 0, "枚）"), React.createElement("div", {
    className: "mt-3 flex items-center justify-center gap-2"
  }, React.createElement("div", {
    className: "w-16 h-16 rounded-full overflow-hidden border-2 border-teal-400 flex items-center justify-center bg-black/40"
  }, skipResult.heroImgUrl ? React.createElement(DyedMonsterImage, {
    baseId: skipResult.heroBaseId,
    src: skipResult.heroImgUrl,
    alt: skipResult.heroName,
    masuColors: skipResult.heroColors,
    className: "w-full h-full object-contain"
  }) : React.createElement("span", {
    className: "text-3xl"
  }, skipResult.heroEmoji)), React.createElement("div", {
    className: "text-left"
  }, React.createElement("div", {
    className: "text-[9px] text-slate-500 font-black uppercase"
  }, "勇者モン"), React.createElement("div", {
    className: "text-sm font-black text-white"
  }, skipResult.heroName)))), React.createElement("div", {
    className: `space-y-2 transition-all duration-500 ${skipAnimPhase > 0 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`
  }, React.createElement("div", {
    className: "bg-black/40 rounded-2xl border border-amber-500/30 p-3 flex items-center justify-between"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-amber-300 flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 13
  }), "ダイヤ"), React.createElement("span", {
    className: "font-mono font-black text-white text-sm"
  }, skipResult.goldBefore.toLocaleString(), " → ", skipResult.goldAfter.toLocaleString(), " ", React.createElement("span", {
    className: "text-amber-300"
  }, "(+", skipResult.goldGain.toLocaleString(), ")"))), React.createElement("div", {
    className: "bg-black/40 rounded-2xl border border-indigo-500/30 p-3"
  }, React.createElement("div", {
    className: "flex items-center justify-between mb-1"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-indigo-300"
  }, "ブリーダー経験値"), React.createElement("span", {
    className: "font-mono font-black text-white text-sm"
  }, "+", skipResult.breederXpGain.toLocaleString())), React.createElement(LevelGrowthBar, {
    levelBefore: skipResult.breederLevelBefore,
    levelAfter: skipResult.breederLevelAfter
  }), skipResult.breederLevelAfter.level > skipResult.breederLevelBefore.level && React.createElement("div", {
    className: "text-[8px] text-amber-300 font-black mt-1 flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 9
  }), "ブリーダーP +", skipResult.breederLevelAfter.level - skipResult.breederLevelBefore.level)), skipResult.heroBondGain ? React.createElement("div", {
    className: "bg-black/40 rounded-2xl border border-pink-500/30 p-3"
  }, React.createElement("div", {
    className: "flex items-center justify-between mb-1"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-pink-300 flex items-center gap-1 truncate"
  }, React.createElement(Heart, {
    size: 13
  }), "絆レベル：", skipResult.heroBondGain.name), React.createElement("span", {
    className: "font-mono font-black text-white text-sm shrink-0"
  }, "+", skipResult.heroBondGain.xpGain.toLocaleString())), React.createElement(LevelGrowthBar, {
    levelBefore: skipResult.heroBondGain.levelBefore,
    levelAfter: skipResult.heroBondGain.levelAfter
  }), skipResult.heroBondGain.levelAfter.level > skipResult.heroBondGain.levelBefore.level && React.createElement("div", {
    className: "text-[8px] text-amber-300 font-black mt-1 flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 9
  }), "強化ポイント +", skipResult.heroBondGain.levelAfter.level - skipResult.heroBondGain.levelBefore.level)) : React.createElement("div", {
    className: "bg-black/30 rounded-2xl border border-white/10 p-3 text-[10px] text-slate-400 font-bold leading-relaxed"
  }, skipResult.heroIsMasu ? '勇者モンの絆経験値は入りませんでした。スキップではマスモン登録はできません。' : '勇者モンがマスモンではないため、絆経験値は入りませんでした。スキップではマスモン登録はできません。'), skipResult.allyBondGains.map(a => React.createElement("div", {
    key: a.masuId,
    className: "bg-black/40 rounded-2xl border border-pink-500/20 p-3"
  }, React.createElement("div", {
    className: "flex items-center justify-between mb-1"
  }, React.createElement("span", {
    className: "text-[10px] font-black text-pink-200 truncate"
  }, "供モン：", a.name), React.createElement("span", {
    className: "font-mono font-black text-white text-xs shrink-0"
  }, "+", a.xpGain.toLocaleString())), React.createElement(LevelGrowthBar, {
    levelBefore: a.levelBefore,
    levelAfter: a.levelAfter
  }))), React.createElement("div", {
    className: "text-[9px] text-slate-500 font-bold text-center px-2 leading-relaxed"
  }, "スコア・ランキング・クリア回数には記録されません"))), React.createElement("button", {
    onClick: onClose,
    className: "w-full max-w-sm mx-auto shrink-0 mt-2 min-h-[52px] rounded-2xl bg-teal-600 text-white font-black text-sm uppercase shadow-lg active:scale-[.98]"
  }, "バトルメニューへ戻る"));
}
const PRO_PICK_PREFS_KEY = 'mh_pro_pick_prefs_v1';
const PRO_PICK_RECENT_MAX = 8;
function readProPickPrefs() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(PRO_PICK_PREFS_KEY) || 'null');
    const ids = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
    return {
      recent: ids(raw && raw.recent).slice(0, PRO_PICK_RECENT_MAX),
      fav: ids(raw && raw.fav)
    };
  } catch (e) {
    return {
      recent: [],
      fav: []
    };
  }
}
function writeProPickPrefs(prefs) {
  try {
    window.localStorage.setItem(PRO_PICK_PREFS_KEY, JSON.stringify(prefs));
  } catch (e) {}
}
function recordProRecentParty(ids) {
  const list = (ids || []).filter(x => typeof x === 'string');
  if (!list.length) return;
  const prefs = readProPickPrefs();
  writeProPickPrefs({
    ...prefs,
    recent: [...list, ...prefs.recent.filter(x => !list.includes(x))].slice(0, PRO_PICK_RECENT_MAX)
  });
}
const PRO_PICK_ACCENT = {
  indigo: {
    ring: 'border-indigo-300 bg-indigo-900/40 ring-2 ring-indigo-400/60',
    check: 'bg-indigo-500',
    button: 'bg-indigo-600 text-white',
    head: 'text-indigo-300',
    tab: 'border-indigo-300 bg-indigo-600 text-white'
  },
  pink: {
    ring: 'border-pink-300 bg-pink-900/40 ring-2 ring-pink-400/60',
    check: 'bg-pink-500',
    button: 'bg-pink-600 text-white',
    head: 'text-pink-300',
    tab: 'border-pink-300 bg-pink-600 text-white'
  }
};
function ProMonsterGridPicker({
  list,
  selectedId = null,
  selectedIds = null,
  isDisabled,
  onSelect,
  onDetail,
  confirmLabel = '決定',
  confirmAria,
  accent = 'indigo',
  instant = false,
  spotClassFor,
  header = null
}) {
  const ac = PRO_PICK_ACCENT[accent] || PRO_PICK_ACCENT.indigo;
  const [prefs, setPrefs] = React.useState(readProPickPrefs);
  const disabled = m => !!(isDisabled && isDisabled(m));
  const [focusId, setFocusId] = React.useState(() => {
    if (selectedId && list.some(m => m.id === selectedId)) return selectedId;
    const p = readProPickPrefs();
    const first = [...p.fav, ...p.recent].map(id => list.find(m => m.id === id)).find(m => m && !disabled(m)) || list.find(m => !disabled(m));
    return first ? first.id : null;
  });
  const focus = list.find(m => m.id === focusId) || null;
  const [detailFolded, setDetailFolded] = React.useState(false);
  const toggleFav = id => setPrefs(prev => {
    const next = {
      ...prev,
      fav: prev.fav.includes(id) ? prev.fav.filter(x => x !== id) : [...prev.fav, id]
    };
    writeProPickPrefs(next);
    return next;
  });
  const byId = new Map(list.map(m => [m.id, m]));
  const [lineageTab, setLineageTab] = React.useState('all');
  const lineageOfMon = m => monsterLineageOf(m.id).main;
  const lineageTabs = [];
  {
    const seen = new Map();
    list.forEach(m => {
      const l = lineageOfMon(m);
      if (!seen.has(l.id)) seen.set(l.id, {
        id: l.id,
        name: l.name,
        count: 0
      });
      seen.get(l.id).count += 1;
    });
    const order = Object.keys(typeof MONSTER_LINEAGES !== 'undefined' && MONSTER_LINEAGES || {});
    [...seen.values()].sort((a, b) => {
      const ia = order.indexOf(a.id),
        ib = order.indexOf(b.id);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    }).forEach(t => lineageTabs.push(t));
  }
  const activeTab = lineageTabs.some(t => t.id === lineageTab) ? lineageTab : 'all';
  const shownList = activeTab === 'all' ? list : list.filter(m => lineageOfMon(m).id === activeTab);
  const pinnedIds = activeTab === 'all' ? [...new Set([...prefs.fav, ...prefs.recent])].filter(id => byId.has(id)) : [];
  const tile = (m, keyPrefix) => {
    const on = focusId === m.id;
    const chosen = selectedId === m.id || Array.isArray(selectedIds) && selectedIds.includes(m.id);
    const tag = prefs.fav.includes(m.id) ? '★' : prefs.recent.includes(m.id) ? '前回' : null;
    return React.createElement("button", {
      key: keyPrefix + m.id,
      disabled: disabled(m),
      "aria-pressed": on,
      "aria-label": `${m.name}を見る`,
      onClick: () => {
        if (instant) {
          onSelect(m);
        } else {
          setFocusId(m.id);
        }
      },
      className: `relative rounded-2xl border p-1.5 flex flex-col items-center gap-1 active:scale-95 transition-all disabled:opacity-25 ${on ? ac.ring : 'border-slate-700 bg-slate-900'}${disabled(m) ? '' : spotClassFor ? spotClassFor(m) : ''}`
    }, tag && React.createElement("span", {
      className: `absolute top-0.5 left-0.5 z-10 rounded-full bg-black/70 px-1 text-[7px] font-black leading-tight ${tag === '★' ? 'text-amber-300' : 'text-cyan-300'}`
    }, tag), chosen && React.createElement("span", {
      className: `absolute top-0.5 right-0.5 z-10 rounded-full p-0.5 ${ac.check}`
    }, React.createElement(Check, {
      size: 9,
      className: "text-white"
    })), React.createElement("div", {
      className: "w-14 h-14 [@media(max-height:760px)]:w-12 [@media(max-height:760px)]:h-12 rounded-full overflow-hidden bg-black/30 border border-white/10 flex items-center justify-center"
    }, m.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: m.id,
      src: m.imgUrl,
      alt: "",
      masuColors: m.colors,
      className: "w-full h-full object-contain"
    }) : React.createElement("span", {
      className: "text-3xl"
    }, m.emoji)), React.createElement("div", {
      className: "w-full truncate text-center text-[9px] font-black text-white leading-tight"
    }, m.name));
  };
  const apt = (m, i) => m.distAptitude && m.distAptitude[i] || 'C';
  return React.createElement("div", {
    "data-pro-pick-grid": true,
    className: "w-full flex-1 min-h-0 flex flex-col"
  }, header, lineageTabs.length > 1 && React.createElement("div", {
    "data-pro-pick-tabs": true,
    role: "tablist",
    "aria-label": "血統",
    className: `shrink-0 pb-1.5 flex gap-1.5 overflow-x-auto mh-scroll${header ? ' [@media(max-height:640px)]:hidden' : ''}`
  }, [{
    id: 'all',
    name: '全て',
    count: list.length
  }, ...lineageTabs].map(t => React.createElement("button", {
    key: t.id,
    role: "tab",
    "aria-selected": activeTab === t.id,
    onClick: () => {
      setLineageTab(t.id);
      const inTab = t.id === 'all' ? list : list.filter(m => lineageOfMon(m).id === t.id);
      if (!inTab.some(m => m.id === focusId)) {
        const first = inTab.find(m => !disabled(m));
        if (first) setFocusId(first.id);
      }
    },
    className: `shrink-0 min-h-[34px] [@media(max-height:760px)]:min-h-[30px] px-2.5 rounded-full border text-[11px] font-black active:scale-95 ${activeTab === t.id ? ac.tab : 'border-slate-700 bg-slate-900 text-slate-400'}`
  }, t.name, React.createElement("span", {
    className: "ml-1 text-[9px] font-mono opacity-70"
  }, t.count)))), React.createElement("div", {
    "data-pro-pick-scroll": true,
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll px-1"
  }, pinnedIds.length > 0 && React.createElement(React.Fragment, null, React.createElement("div", {
    className: `px-1 mb-1 text-[9px] font-black ${ac.head}`
  }, "★お気に入り・前回使ったモンスター"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 mb-3"
  }, pinnedIds.map(id => tile(byId.get(id), 'pin-')))), React.createElement("div", {
    className: `px-1 mb-1 text-[9px] font-black text-slate-400${header ? ' [@media(max-height:760px)]:hidden' : ''}`
  }, activeTab === 'all' ? '全て' : `${(lineageTabs.find(t => t.id === activeTab) || {}).name}血統`, "（", shownList.length, "体）"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 pb-3"
  }, shownList.map(m => tile(m, 'all-')))), React.createElement("div", {
    className: "shrink-0 pt-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:pt-1"
  }, React.createElement("div", {
    key: focus ? focus.id : 'none',
    "data-pro-pick-detail": true,
    className: "rounded-2xl border border-white/15 bg-slate-950 p-2 [@media(orientation:landscape)_and_(max-height:520px)]:p-1.5"
  }, !focus ? React.createElement("div", {
    className: "py-3 text-center text-[10px] font-black text-slate-400"
  }, "モンスターをタップすると、ここに詳しい情報が出ます") : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("div", {
    className: `w-12 h-12 shrink-0${detailFolded ? ' hidden' : ''} rounded-2xl overflow-hidden bg-black/30 border border-white/10 flex items-center justify-center${header ? ' [@media(max-height:640px)]:hidden' : ''}`
  }, focus.imgUrl ? React.createElement(DyedMonsterImage, {
    baseId: focus.id,
    src: focus.imgUrl,
    alt: focus.name,
    masuColors: focus.colors,
    className: "w-full h-full object-contain"
  }) : React.createElement("span", {
    className: "text-4xl"
  }, focus.emoji)), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("b", {
    className: "truncate text-[14px] text-white leading-tight"
  }, focus.name), React.createElement("span", {
    className: "ml-auto shrink-0 text-[9px] text-slate-500 font-black"
  }, "総合力 ", React.createElement("b", {
    className: "text-[12px] text-amber-300 font-mono"
  }, formatMonsterPower(monsterPowerOf(focus)))), React.createElement("button", {
    type: "button",
    "data-pro-pick-fold": true,
    "aria-expanded": !detailFolded,
    "aria-label": detailFolded ? '詳しい情報を開く' : '詳しい情報をたたむ',
    onClick: () => setDetailFolded(v => !v),
    className: "shrink-0 -my-1 min-h-[28px] rounded-lg border border-white/15 bg-slate-900 px-1.5 text-[9px] font-black text-slate-300 active:scale-95"
  }, detailFolded ? '▲ 開く' : '▼ たたむ')), !detailFolded && React.createElement(React.Fragment, null, monsterTypeProtoOn() && React.createElement("div", {
    "data-pick-type-row": true,
    className: `flex${header ? ' [@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`
  }, React.createElement(MonsterTypeBadge, {
    monId: focus.id
  })), React.createElement("div", {
    className: `truncate text-[9px] font-black text-slate-400 leading-tight${header ? ' [@media(max-height:640px)]:hidden' : ''}`
  }, (() => {
    const l = monsterLineageOf(focus.id);
    return l.main.id === l.sub.id ? `${l.main.name}の純血` : `${l.main.name} × ${l.sub.name}`;
  })(), React.createElement("span", {
    className: "ml-1.5 text-[10px] text-amber-300"
  }, React.createElement(Zap, {
    size: 10,
    className: "inline mr-0.5"
  }), focus.unique.name)), React.createElement("div", {
    className: `truncate text-[9px] text-indigo-200 font-black leading-tight${header ? ' [@media(max-height:640px)]:hidden' : ''}`
  }, React.createElement("span", {
    className: "text-indigo-400"
  }, "勇者特性 "), focus.trait || '特性なし')))), !detailFolded && React.createElement("div", {
    "data-pro-pick-stats": true,
    className: `mt-1 grid grid-cols-8 gap-0.5 text-center font-mono${header ? ' [@media(max-height:640px)]:hidden' : ''}`
  }, [['ライフ', focus.baseHp, 'text-pink-300'], ['ちから', focus.baseAtk, 'text-red-300'], ['丈夫さ', focus.baseDef, 'text-emerald-300'], ['ガッツ', focus.baseGuts, 'text-amber-300']].map(([label, value, tint]) => React.createElement("div", {
    key: label,
    className: "min-w-0 rounded-md bg-white/5 py-0.5"
  }, React.createElement("div", {
    className: "text-[7px] text-slate-500 font-black leading-tight whitespace-nowrap"
  }, label), React.createElement("div", {
    className: `text-[11px] font-black leading-tight ${tint}`
  }, value))), RANGE_LABELS.map((label, i) => React.createElement("div", {
    key: label,
    className: "min-w-0 rounded-md bg-white/5 py-0.5"
  }, React.createElement("div", {
    className: "text-[7px] text-slate-500 font-black leading-tight whitespace-nowrap"
  }, label), React.createElement("div", {
    className: `text-[11px] font-black leading-tight rounded ${DIST_APTITUDE_COLOR[apt(focus, i)]}`
  }, apt(focus, i))))), React.createElement("div", {
    className: "mt-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:mt-1 flex gap-1.5"
  }, React.createElement("button", {
    onClick: () => toggleFav(focus.id),
    "aria-pressed": prefs.fav.includes(focus.id),
    "aria-label": prefs.fav.includes(focus.id) ? 'お気に入りを外す' : 'お気に入りに入れる',
    className: `shrink-0 w-11 min-h-[40px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[32px] rounded-xl border text-lg font-black active:scale-95 ${prefs.fav.includes(focus.id) ? 'border-amber-400/60 bg-amber-900/40 text-amber-300' : 'border-slate-700 bg-slate-900 text-slate-500'}`
  }, "★"), React.createElement("button", {
    onClick: () => onDetail && onDetail(focus),
    className: "shrink-0 px-3 min-h-[40px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[32px] rounded-xl border border-indigo-400/30 bg-indigo-950/60 text-[11px] font-black text-indigo-200 active:scale-95"
  }, "詳しく"), React.createElement("button", {
    disabled: disabled(focus),
    onClick: () => onSelect(focus),
    "aria-label": confirmAria ? confirmAria(focus) : undefined,
    className: `flex-1 min-h-[40px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[32px] rounded-xl text-[13px] font-black active:scale-[.98] disabled:opacity-30 ${ac.button}`
  }, typeof confirmLabel === 'function' ? confirmLabel(focus) : confirmLabel))))));
}
function ProPartyPicker({
  list,
  need,
  initialIds = [],
  isDisabled,
  onDone,
  onDetail
}) {
  const ids0 = () => {
    const pick = [...new Set(initialIds)].filter(id => list.some(m => m.id === id)).slice(0, need);
    return Array.from({
      length: need
    }, (_, i) => pick[i] || null);
  };
  const [ids, setIds] = React.useState(ids0);
  const [active, setActive] = React.useState(() => {
    const i = ids0().findIndex(x => !x);
    return i < 0 ? null : i;
  });
  const [step, setStep] = React.useState('members');
  const [heroId, setHeroId] = React.useState(() => initialIds[0] && ids0().includes(initialIds[0]) ? initialIds[0] : null);
  const byId = new Map(list.map(m => [m.id, m]));
  const filled = ids.filter(Boolean).length;
  const full = filled === need;
  const nextEmpty = (arr, from) => {
    for (let n = 1; n <= arr.length; n++) {
      const i = (from + n) % arr.length;
      if (!arr[i]) return i;
    }
    return null;
  };
  const removeAt = i => {
    const next = [...ids];
    if (next[i] === heroId) setHeroId(null);
    next[i] = null;
    setIds(next);
    setActive(i);
  };
  const put = m => {
    const at = ids.indexOf(m.id);
    if (at >= 0) {
      removeAt(at);
      return;
    }
    const i = Number.isInteger(active) && !ids[active] ? active : nextEmpty(ids, ids.length - 1);
    if (i == null) return;
    const next = [...ids];
    next[i] = m.id;
    setIds(next);
    setActive(nextEmpty(next, i));
  };
  const hero = heroId && ids.includes(heroId) ? byId.get(heroId) : null;
  const slot = (id, i) => {
    const m = id ? byId.get(id) : null;
    const on = step === 'members' && !m && active === i;
    const isHero = step === 'hero' && m && m.id === heroId;
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-pro-party-slot": i,
      "data-pro-party-active": on ? 'true' : undefined,
      "data-pro-party-hero": isHero ? 'true' : undefined,
      disabled: step === 'hero' && !m,
      onClick: () => {
        if (step === 'hero') {
          if (m) setHeroId(m.id);
          return;
        }
        if (m) removeAt(i);else setActive(i);
      },
      "aria-label": step === 'hero' ? m ? `${m.name}を勇者モンにする` : '空き' : m ? `${m.name}を枠から外す` : `${i + 1}番目の枠に入れるモンスターを選ぶ`,
      className: `relative flex min-w-0 flex-col items-center rounded-xl border-2 px-0.5 pb-1 pt-0.5 text-center active:scale-95 ${on ? 'border-indigo-300 bg-indigo-900/40 shadow-[0_0_10px_rgba(165,180,252,.55)]' : isHero ? 'border-amber-300 bg-amber-900/50 shadow-[0_0_10px_rgba(252,211,77,.55)]' : m ? 'border-pink-300/50 bg-slate-900/80' : 'border-dashed border-white/20 bg-slate-900/40'}`
    }, React.createElement("span", {
      className: "flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-black/30 [@media(max-height:760px)]:h-8 [@media(max-height:760px)]:w-8 [@media(max-height:640px)]:h-7 [@media(max-height:640px)]:w-7"
    }, m ? m.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: m.id,
      src: m.imgUrl,
      alt: "",
      masuColors: m.colors,
      className: "h-full w-full object-contain"
    }) : React.createElement("span", {
      className: "text-xl"
    }, m.emoji) : React.createElement("span", {
      className: `text-[15px] font-black ${on ? 'text-indigo-100' : 'text-slate-600'}`
    }, "+")), (() => {
      const label = m ? m.name : on ? 'ここに入る' : '空き';
      return React.createElement("span", {
        className: "mt-0.5 w-full whitespace-nowrap overflow-hidden font-black leading-tight text-white [container-type:inline-size]"
      }, React.createElement("span", {
        className: "block",
        style: {
          fontSize: `min(9px, calc(100cqw / ${[...label].length + 0.3}))`
        }
      }, label));
    })(), m && monsterTypeProtoOn() && (() => {
      const t = monsterTypeOf(m.id);
      const icons = [t.main, t.sub].filter(k => k && MONSTER_TYPES[k]).map(k => MONSTER_TYPES[k]);
      return React.createElement("span", {
        "data-pro-party-type": t.main,
        title: icons.map(d => d.label).join('・'),
        className: "text-[9px] leading-[11px] [@media(max-height:640px)]:hidden"
      }, icons.map(d => d.icon).join(''), React.createElement("span", {
        className: "sr-only"
      }, icons.map(d => d.label).join('・')));
    })(), m && step === 'members' && React.createElement("span", {
      "aria-hidden": "true",
      className: "absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-700 text-[9px] font-black leading-none text-slate-100"
    }, "×"), isHero && React.createElement("span", {
      "aria-hidden": "true",
      className: "absolute -top-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200 bg-amber-500 px-1 text-[8px] font-black leading-[12px] text-black"
    }, "👑勇者"));
  };
  const guide = step === 'hero' ? hero ? `${hero.name}が勇者モンです。ほかのモンスターを押すと替えられます` : '勇者モンにするモンスターを、上の枠から1体選んでください' : full ? 'そろいました。枠を押すとそのモンスターを外せます。勇者モンは次で選びます' : `下のモンスターを「枠に入れる」(順は自由・あと${need - filled}体)`;
  const top = React.createElement("section", {
    "data-pro-party": true,
    className: "mb-2 shrink-0 rounded-2xl border border-indigo-300/30 bg-black/30 p-2 [@media(max-height:640px)]:mb-1 [@media(max-height:640px)]:py-1.5"
  }, React.createElement("div", {
    className: "mb-1 flex items-baseline justify-between gap-1 text-[11px] font-black text-indigo-200 [@media(orientation:landscape)_and_(max-height:520px)]:mb-0 [@media(orientation:landscape)_and_(max-height:520px)]:text-[10px]"
  }, React.createElement("span", null, step === 'hero' ? '② 勇者モンを選ぶ' : '① 編成するモンスターを選ぶ'), React.createElement("span", {
    className: "text-[9px] text-slate-400"
  }, filled, " / ", need)), React.createElement("div", {
    className: `grid gap-1 ${need > 4 ? 'grid-cols-6' : 'grid-cols-4'} pt-1`
  }, ids.map(slot)), React.createElement("div", {
    "data-pro-party-guide": true,
    title: guide,
    className: "mt-1 rounded-lg bg-indigo-950/40 px-2 py-1 text-[10px] font-bold text-indigo-100 [@media(max-height:640px)]:hidden"
  }, guide));
  if (step === 'hero') return React.createElement("div", {
    "data-pro-party-step": "hero",
    className: "w-full flex-1 min-h-0 flex flex-col"
  }, top, React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll"
  }, React.createElement("div", {
    className: "rounded-2xl border border-amber-300/30 bg-black/30 p-3 text-[10px] leading-relaxed text-slate-200"
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-black text-amber-200"
  }, "👑 勇者モンとは"), React.createElement("div", null, "戦いの主役になる1体です。最初のWAVEから盤面に立ち、置いた距離から戦いが始まります。ほかのモンスターは供モンの候補になり、これまでどおりWAVEごとに1体ずつ合流します。"))), React.createElement("div", {
    className: "shrink-0 flex gap-2 pt-2"
  }, React.createElement("button", {
    type: "button",
    "data-pro-party-back": true,
    onClick: () => setStep('members'),
    className: "min-h-[48px] shrink-0 rounded-2xl border-2 border-white/15 bg-slate-800 px-3 text-[12px] font-black text-slate-100 active:scale-95"
  }, "← 選び直す"), React.createElement("button", {
    type: "button",
    "data-pro-party-done": true,
    disabled: !hero,
    onClick: () => onDone(hero, ids.filter(id => id && id !== hero.id).map(id => byId.get(id))),
    className: "min-h-[48px] flex-1 rounded-2xl bg-indigo-600 px-3 text-[13px] font-black text-white active:scale-95 disabled:bg-slate-800 disabled:text-slate-500",
    style: JA_LABEL_STYLE
  }, jaWrap(hero ? '次へ(距離を選ぶ)' : '勇者モンを選んでください'))));
  return React.createElement("div", {
    "data-pro-party-step": "members",
    className: "w-full flex-1 min-h-0 flex flex-col"
  }, React.createElement(ProMonsterGridPicker, {
    list: list,
    selectedIds: ids.filter(Boolean),
    accent: "indigo",
    isDisabled: isDisabled,
    header: top,
    confirmLabel: m => ids.includes(m.id) ? '枠から外す' : full ? '枠がいっぱいです' : '枠に入れる',
    confirmAria: m => ids.includes(m.id) ? `${m.name}を枠から外す` : `${m.name}を枠に入れる`,
    onSelect: m => {
      if (!ids.includes(m.id) && full) return;
      put(m);
    },
    onDetail: onDetail
  }), React.createElement("button", {
    type: "button",
    "data-pro-party-next": true,
    disabled: !full,
    onClick: () => setStep('hero'),
    className: "mt-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:mt-1 shrink-0 min-h-[44px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[34px] w-full rounded-2xl bg-indigo-600 px-3 text-[13px] font-black text-white active:scale-95 disabled:bg-slate-800 disabled:text-slate-500"
  }, full ? '次へ(勇者モンを選ぶ)' : `あと${need - filled}体選んでください`));
}
function PickHeroAllyScreen({
  MONSTER_CARD_CLASS,
  MONSTER_CARD_STYLE,
  advanceRunStage,
  allyCardIndex,
  allyCarouselRef,
  allyJoinPreview,
  atk,
  battleTutorial,
  battleTutorialSpotClass,
  currentPickingMon,
  debugHeroMonsterList,
  def,
  difficulty,
  distTotalBonus,
  extremeDifficulty,
  extremeRunRef,
  getMasuMon,
  getUnlockedBaseMonsterList,
  heroPickTab,
  maxGuts,
  maxHp,
  monSelection,
  onBack,
  phasePlan,
  pickMode,
  proHeroPreset,
  renderMonsterCardBody,
  renderMonsterDetailModal,
  renderProMonsterRow,
  runMode,
  scenarioPicksHero,
  setAllyCardIndex,
  setCurrentPickingMon,
  setHeroPickTab,
  setProHeroPreset,
  setupMon,
  slots,
  spendAptPoint,
  spendStatPoint,
  tacticsUnits,
  wave,
  waveResult,
  proAllyPool = [],
  setProAllyPool = null
}) {
  const partyFace = (mon, className = '') => !mon ? React.createElement("span", {
    "aria-hidden": "true",
    className: `block h-4 w-4 shrink-0 rounded-full border border-dashed border-slate-600 ${className}`
  }) : React.createElement("span", {
    "aria-hidden": "true",
    className: `flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black/40 ${className}`
  }, mon.imgUrl ? React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: mon.imgUrl,
    alt: "",
    masuColors: mon.colors,
    className: "h-full w-full object-contain"
  }) : React.createElement("span", {
    className: "text-[10px] leading-none"
  }, mon.emoji));
  return (React.createElement("div", {
      "data-pick-hero-wide": pickMode === 'hero' && !isProMode(runMode) ? '' : undefined,
      style: pickMode === 'ally' ? {
        position: "absolute",
        inset: 0,
        zIndex: 30000,
        '--ph': '129,140,248'
      } : {
        position: "absolute",
        inset: 0,
        backgroundColor: "#020617",
        zIndex: 30000
      },
      className: `absolute inset-0 p-4 pt-6 flex flex-col justify-start overflow-hidden${pickMode === 'ally' ? ' mh-phase mh-ph-bg' : ''}`
    }, pickMode === 'hero' && !isProMode(runMode) && React.createElement("style", null, '@media (orientation: landscape) and (max-height: 520px) { #root > div[data-mh-portrait-layout="true"]:has([data-pick-hero-wide]) { max-width: none !important; } }'), React.createElement("div", {
      className: `mb-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1 flex items-center px-2 shrink-0 ${pickMode === 'hero' ? 'gap-2 text-left' : 'text-center justify-between'}`
    }, React.createElement("button", {
      type: "button",
      "aria-label": "戻る",
      disabled: !!battleTutorial,
      onClick: onBack,
      className: "mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90 disabled:opacity-25"
    }, React.createElement(ArrowLeft, {
      size: 20
    }), React.createElement("span", {
      className: "whitespace-nowrap text-[11px] font-black"
    }, "戻る")), React.createElement("div", {
      className: "min-w-0"
    }, React.createElement("h2", {
      className: pickMode === 'ally' ? 'text-xl font-black italic uppercase tracking-widest mh-ph-title' : 'whitespace-nowrap text-[20px] font-black leading-tight text-indigo-100'
    }, pickMode === 'hero' ? '勇者モンを選ぶ' : '供モンを選ぶ'), React.createElement("p", {
      "data-pick-term-note": true,
      className: `mt-0.5 text-[10px] font-bold leading-snug text-slate-400${pickMode === 'hero' && isProMode(runMode) && !battleTutorial ? ' [@media(max-height:760px)]:hidden' : ''}${pickMode === 'hero' || pickMode === 'ally' ? ' [@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`
    }, helpWrap(pickMode === 'hero' ? '勇者モン＝主役。勇者特性が効く' : '供モン＝勇者モンと一緒に戦う仲間'))), pickMode !== 'hero' && React.createElement("div", {
      className: "w-[76px]"
    })), pickMode === 'ally' && React.createElement("div", {
      className: "-mt-1 mb-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1 flex shrink-0 flex-col items-center gap-1.5"
    }, React.createElement("span", {
      className: "mh-ph-plate"
    }, waveResult?.wave > 0 ? `WAVE ${waveResult.wave} CLEAR ・ ` : '', "新しい仲間が合流"), phasePlan && React.createElement("div", {
      className: "[@media(orientation:landscape)_and_(max-height:520px)]:hidden"
    }, React.createElement(PhaseSteps, {
      plan: phasePlan,
      current: "ally",
      nextWave: wave > 0 ? wave + 1 : null
    }))), !(pickMode === 'hero' && isProMode(runMode) && !battleTutorial) && React.createElement("div", {
      className: `shrink-0 w-full max-w-md mx-auto mb-2${pickMode === 'ally' ? ' mh-phase-tall' : ''}${pickMode === 'hero' && !battleTutorial ? ' [@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`
    }, React.createElement(AssistantBubble, {
      key: pickMode,
      scene: pickMode === 'hero' ? 'pickHero' : 'pickAlly',
      compact: true
    })), pickMode === 'ally' && React.createElement("div", {
      className: "mh-phase-tall mh-ph-panel shrink-0 w-full max-w-md mx-auto mb-2 px-2 py-1.5",
      "data-join-status": true
    }, (() => {
      const joinRule = specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty);
      if (extremeRuleNumber(joinRule, 'allyJoinPenaltyRate') == null) return null;
      const totalTurns = waveResult?.totalTurnCount || 0;
      const multiplier = ultimateAllyJoinMultiplier(totalTurns, joinRule);
      const floorValue = extremeRuleNumber(joinRule, 'minimumAllyJoinBonus');
      return React.createElement("div", {
        "data-ultimate-join-status": joinRule,
        className: "mb-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-[9px] font-black text-purple-100 flex flex-wrap justify-between gap-x-2"
      }, React.createElement("span", {
        className: "text-amber-300"
      }, joinRule, "補正"), React.createElement("span", null, "累計", totalTurns, "T"), React.createElement("span", null, "加入ボーナス ", precisePercent(multiplier), "（-", precisePercent(1 - multiplier), "）", floorValue != null ? `／最低${specialRulePercent(floorValue)}` : ''));
    })(), (() => {
      const rule = specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty);
      if (rule === NIGHTMARE_SETTING.id) return React.createElement("div", {
        "data-nightmare-join-status": true,
        className: "mb-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-[9px] font-black text-purple-100"
      }, React.createElement("span", {
        className: "text-amber-300"
      }, "NIGHTMARE補正"), "\u3000間合い適性：＋", specialRulePercent(extremeSpecialRule(rule, 'positiveModifier')), " / －", specialRulePercent(extremeSpecialRule(rule, 'negativeModifier')));
      if (rule === CHAOS_SETTING.id) return React.createElement("div", {
        "data-chaos-join-status": true,
        className: "mb-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-[9px] font-black text-purple-100"
      }, React.createElement("span", {
        className: "text-amber-300"
      }, "CHAOS補正"), "\u3000加入ボーナス ", specialRulePercent(extremeSpecialRule(rule, 'allyJoinBonus')));
      return null;
    })(), Array.isArray(tacticsUnits) ? React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mh-ph-panel-label text-[8px] font-black text-left mb-1"
    }, "いまの盤面（1体ずつ）"), React.createElement("div", {
      "data-tactics-board-status": true,
      className: "grid grid-cols-4 gap-1"
    }, RANGE_LABELS.map((label, idx) => {
      const mon = slots[idx];
      const unit = tacticsUnits[idx];
      const apt = distTotalBonus(idx);
      return React.createElement("div", {
        key: label,
        "data-tactics-board-slot": idx,
        className: `rounded-lg px-1 py-1 text-center ${mon && unit ? 'mh-ph-cell' : 'bg-black/20'}`
      }, React.createElement("span", {
        className: "block text-[8px] font-black text-slate-500 leading-none"
      }, label), mon && unit ? React.createElement(React.Fragment, null, partyFace(mon, 'mx-auto my-0.5'), React.createElement("span", {
        className: "block truncate text-[8px] font-black text-white leading-tight"
      }, mon.masuName || mon.name), React.createElement("span", {
        className: "block text-[10px] font-black font-mono leading-tight text-pink-300"
      }, unit.hp, React.createElement("span", {
        className: "text-slate-500"
      }, "/", unit.maxHp)), React.createElement("span", {
        className: "block text-[9px] font-black font-mono leading-tight text-red-300"
      }, "力 ", unit.atk), React.createElement("span", {
        className: "block text-[9px] font-black font-mono leading-tight text-emerald-300"
      }, "防 ", unit.def), React.createElement("span", {
        className: "block text-[9px] font-black font-mono leading-tight text-amber-300"
      }, "G ", unit.guts, React.createElement("span", {
        className: "text-slate-500"
      }, "/", unit.maxGuts)), React.createElement("span", {
        className: `block text-[9px] font-black font-mono leading-tight ${apt > 0 ? 'text-cyan-300' : apt < 0 ? 'text-red-300' : 'text-slate-500'}`
      }, formatAptPct(apt))) : React.createElement("span", {
        className: "block py-2 text-[9px] font-black leading-tight text-slate-600"
      }, "空き"));
    }))) : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mh-ph-panel-label text-[8px] font-black text-left mb-1"
    }, "現在のステータス"), React.createElement("div", {
      className: "grid grid-cols-4 gap-1"
    }, [['ライフ', maxHp, 'text-pink-300'], ['ちから', atk, 'text-red-300'], ['丈夫さ', def, 'text-emerald-300'], ['ガッツ', maxGuts, 'text-amber-300']].map(([label, value, tint]) => React.createElement("div", {
      key: label,
      className: "mh-ph-cell rounded-lg px-1 py-1 text-center"
    }, React.createElement("span", {
      className: "block text-[8px] font-black text-slate-500 leading-none"
    }, label), React.createElement("span", {
      className: `block text-[13px] font-black font-mono leading-tight ${tint}`
    }, value)))), React.createElement("div", {
      className: "mh-ph-panel-label text-[8px] font-black text-left mt-1.5 mb-1"
    }, "間合い適性（距離補正）", React.createElement("span", {
      className: "text-slate-600"
    }, "・いまの隊列")), React.createElement("div", {
      className: "grid grid-cols-4 gap-1"
    }, RANGE_LABELS.map((label, idx) => {
      const cur = distTotalBonus(idx);
      return React.createElement("div", {
        key: label,
        className: "mh-ph-cell rounded-lg px-1 py-1 text-center"
      }, React.createElement("span", {
        className: "flex items-center justify-center gap-1"
      }, partyFace(slots[idx]), React.createElement("span", {
        className: "text-[8px] font-black text-slate-500 leading-none"
      }, label)), React.createElement("span", {
        className: `block text-[12px] font-black font-mono leading-tight ${cur > 0 ? 'text-cyan-300' : cur < 0 ? 'text-red-300' : 'text-slate-400'}`
      }, formatAptPct(cur)));
    })))), pickMode === 'hero' && React.createElement("div", {
      className: `shrink-0 w-full max-w-md mx-auto mb-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1${!isProMode(runMode) ? ' [@media(orientation:landscape)_and_(max-height:520px)]:max-w-2xl' : ''}`
    }, !isProMode(runMode) && React.createElement(ScreenTabs, {
      className: "!mb-0",
      value: heroPickTab,
      items: [{
        id: 'roster',
        label: '編成'
      }, {
        id: 'base',
        label: 'ベースモン'
      }],
      onChange: key => {
        setHeroPickTab(key);
        setCurrentPickingMon(null);
      }
    }), (isProMode(runMode) || heroPickTab === 'base') && React.createElement("div", {
      "data-pick-hero-note": true,
      className: `text-[10px] text-slate-400 font-bold mt-1 px-1 text-center${isProMode(runMode) && !battleTutorial ? ' [@media(max-height:760px)]:hidden' : ''}${battleTutorial ? '' : ' [@media(orientation:landscape)_and_(max-height:520px)]:hidden'}`,
      style: JA_LABEL_STYLE
    }, jaWrap(isProMode(runMode) ? 'プロモードはベースモンだけ(育てたマスモンは連れていけません)' : '編成に入れていなくても、終わればマスモン登録できます'))), React.createElement("div", {
      className: `flex-1 ${pickMode === 'hero' && isProMode(runMode) ? 'overflow-hidden' : 'overflow-y-auto mh-scroll'} w-full max-w-md mx-auto pb-4 min-h-0 flex flex-col${pickMode === 'hero' && !isProMode(runMode) ? ' [@media(orientation:landscape)_and_(max-height:520px)]:max-w-4xl' : ''}`
    }, React.createElement("div", {
      className: `w-full${pickMode === 'ally' ? ' m-auto' : ''}${pickMode === 'hero' && isProMode(runMode) ? ' flex-1 min-h-0 flex flex-col' : ''}`
    }, pickMode === 'ally' && !isProMode(runMode) && React.createElement("div", {
      className: "mb-1.5 flex items-center justify-between px-1 text-[9px] font-black text-[#c9ae6a]"
    }, React.createElement("span", null, "合流できる候補 ", (monSelection || []).filter(m => m && !slots.some(x => x && x.id === m.id)).length, "体"), React.createElement("span", null, "カードを押すと詳細")), (() => {
      const allyCarousel = pickMode === 'ally' && isProMode(runMode);
      const inParty = slots.filter(x => x).map(x => x.id);
      const savedRawList = pickMode === 'hero' && (heroPickTab === 'base' || isProMode(runMode)) ? getUnlockedBaseMonsterList() : monSelection;
      const rawList = pickMode === 'hero' ? debugHeroMonsterList(savedRawList) : savedRawList;
      const list = (pickMode === 'ally' ? rawList.filter(m => m && !inParty.includes(m.id)) : rawList) || [];
      const stepAlly = delta => {
        const root = allyCarouselRef.current;
        if (!root) return;
        const next = Math.max(0, Math.min(list.length - 1, allyCardIndex + delta));
        setAllyCardIndex(next);
        centerCarouselChild(root, next, 'smooth');
      };
      if (pickMode === 'hero' && isProMode(runMode) && !battleTutorial && typeof setProAllyPool === 'function') return React.createElement(ProPartyPicker, {
        list: list,
        need: 1 + Math.min(PRO_ALLY_POOL_SIZE, Math.max(0, list.length - 1)),
        initialIds: proHeroPreset?.heroBaseId ? [proHeroPreset.heroBaseId, ...(proAllyPool || []).map(m => m && m.id)] : currentPickingMon && (proAllyPool || []).length ? [currentPickingMon.id, ...proAllyPool.map(m => m && m.id)] : readProPickPrefs().recent,
        isDisabled: m => !scenarioPicksHero(m.id),
        onDone: (hero, allies) => {
          setProAllyPool(allies.filter(Boolean));
          setProHeroPreset(null);
          setCurrentPickingMon(hero);
          advanceRunStage('PICK_SLOT');
        },
        onDetail: m => setCurrentPickingMon(m)
      });
      if (pickMode === 'hero' && isProMode(runMode)) return React.createElement(ProMonsterGridPicker, {
        list: list,
        selectedId: proHeroPreset?.heroBaseId || null,
        accent: "indigo",
        instant: !!battleTutorial,
        isDisabled: m => !scenarioPicksHero(m.id),
        spotClassFor: m => battleTutorialSpotClass('monCards'),
        confirmLabel: "このモンスターで挑む",
        confirmAria: m => `${m.name}を勇者モンに選ぶ`,
        onSelect: m => {
          setProHeroPreset(null);
          setCurrentPickingMon(m);
          advanceRunStage('PICK_SLOT');
        },
        onDetail: m => setCurrentPickingMon(m)
      });
      return React.createElement(React.Fragment, null, allyCarousel && React.createElement("div", {
        className: "text-center text-[8px] tracking-[.18em] text-slate-400 font-black shrink-0 mb-1"
      }, "左右にスワイプして供モンを選ぶ"), allyCarousel && React.createElement("div", {
        className: "relative h-0"
      }, React.createElement("button", {
        "aria-label": "前の供モン",
        disabled: allyCardIndex === 0,
        onClick: () => stepAlly(-1),
        className: "absolute left-0 top-[70px] z-20 w-9 h-12 rounded-r-xl bg-black/70 disabled:opacity-20"
      }, React.createElement(ChevronLeft, null)), React.createElement("button", {
        "aria-label": "次の供モン",
        disabled: allyCardIndex >= list.length - 1,
        onClick: () => stepAlly(1),
        className: "absolute right-0 top-[70px] z-20 w-9 h-12 rounded-l-xl bg-black/70 disabled:opacity-20"
      }, React.createElement(ChevronRight, null))), React.createElement("div", {
        ref: allyCarousel ? allyCarouselRef : null,
        onScroll: allyCarousel ? e => {
          const root = e.currentTarget,
            c = root.scrollLeft + root.clientWidth / 2;
          let best = 0,
            d = Infinity;
          [...root.children].forEach((card, i) => {
            const n = Math.abs(card.offsetLeft + card.offsetWidth / 2 - c);
            if (n < d) {
              d = n;
              best = i;
            }
          });
          if (best !== allyCardIndex) setAllyCardIndex(best);
        } : undefined,
        className: allyCarousel ? 'flex items-start gap-2.5 overflow-x-auto overflow-y-hidden snap-x snap-mandatory overscroll-x-contain py-1 mh-scroll' : `grid grid-cols-2 gap-2.5${pickMode === 'hero' ? ' [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] [@media(orientation:landscape)_and_(max-height:520px)]:gap-2' : ''}`,
        style: allyCarousel ? {
          paddingLeft: '18%',
          paddingRight: '18%',
          touchAction: 'pan-x pinch-zoom'
        } : pickMode === 'hero' && isProMode(runMode) ? {
          display: 'flex',
          flexDirection: 'column'
        } : undefined
      }, list.map((m, cardIndex) => {
        const isSel = currentPickingMon?.id === m.id;
        const focused = allyCarousel && cardIndex === allyCardIndex;
        const pickMasu = m.masuId ? getMasuMon(m.masuId) : null;
        const pickBase = m.debugOnly ? m : ALL_PLAYER_MONSTERS[m.id] || m;
        const enterStyle = pickMode === 'ally' ? {
          '--i': cardIndex
        } : null;
        return React.createElement("button", {
          key: m.id,
          disabled: pickMode === 'hero' && !scenarioPicksHero(m.id),
          onClick: () => setCurrentPickingMon(m),
          style: allyCarousel ? {
            ...MONSTER_CARD_STYLE,
            ...enterStyle,
            flex: '0 0 64%'
          } : {
            ...MONSTER_CARD_STYLE,
            ...enterStyle
          },
          "data-ph-kind": pickMode === 'ally' ? 'ally' : undefined,
          "data-ph-on": pickMode === 'ally' && isSel ? '' : undefined,
          "data-pick-hero-card": pickMode === 'hero' ? m.id : undefined,
          className: `${MONSTER_CARD_CLASS}${pickMode === 'ally' ? ' mh-phase-enter mh-ph-frame' : ' relative overflow-hidden shadow-[0_3px_0_#0c1020] active:translate-y-[2px] active:shadow-[0_1px_0_#0c1020]'} bg-slate-900 transition-all disabled:opacity-25${pickMode !== 'hero' || scenarioPicksHero(m.id) ? battleTutorialSpotClass('monCards') : ''}${allyCarousel ? ` snap-center shrink-0 ${focused ? 'scale-100 opacity-100' : 'scale-[.92] opacity-55'}` : ''} ${isSel ? 'border-indigo-400 bg-indigo-900/30 ring-4 ring-indigo-500/50 scale-[1.03] shadow-[0_0_25px_rgba(99,102,241,0.6)]' : 'border-slate-800'}`
        }, React.createElement("i", {
          "aria-hidden": "true",
          className: "mh-ph-ring"
        }), pickMode === 'hero' && React.createElement("i", {
          "aria-hidden": "true",
          "data-pick-hero-tapmark": true,
          className: "pointer-events-none absolute bottom-0 right-0 z-10 h-[18px] w-[18px]",
          style: {
            background: 'linear-gradient(135deg,transparent 0 50%,var(--mh-gold-light,#f3d494) 50% 100%)'
          }
        }), renderMonsterCardBody({
          masu: pickMasu,
          base: pickBase,
          mon: m,
          badge: m.debugOnly ? React.createElement("div", {
            className: "absolute top-0 left-0 z-10 rounded-br-lg bg-fuchsia-700 px-1.5 py-0.5 text-[7px] font-black text-white"
          }, "DEBUG専用") : isSel ? React.createElement("div", {
            className: "absolute -top-1 -right-1 z-10 bg-indigo-500 rounded-full p-1 shadow-lg"
          }, React.createElement(Check, {
            size: 12,
            className: "text-white"
          })) : null,
          extra: React.createElement(React.Fragment, null, pickMode === 'hero' ? React.createElement("div", {
            className: "w-full truncate px-1 text-center text-[11px] font-black leading-tight text-amber-300"
          }, m.unique.name) : React.createElement("div", {
            className: "text-amber-400 font-black flex items-center gap-1 leading-tight",
            style: {
              fontSize: '9px'
            }
          }, React.createElement(Zap, {
            size: 9
          }), " ", m.unique.name), pickMode === 'hero' ? React.createElement("div", {
            className: "grid grid-cols-2 gap-x-2 gap-y-0 w-full px-1 [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-1 [@media(orientation:landscape)_and_(max-height:520px)]:px-0 font-mono text-[10px]"
          }, React.createElement("div", {
            className: "flex justify-between gap-0.5"
          }, React.createElement("span", {
            className: "text-slate-500 whitespace-nowrap"
          }, "ライフ"), React.createElement("span", {
            className: "text-pink-400 font-bold"
          }, m.baseHp)), React.createElement("div", {
            className: "flex justify-between gap-0.5"
          }, React.createElement("span", {
            className: "text-slate-500 whitespace-nowrap"
          }, "ちから"), React.createElement("span", {
            className: "text-red-400 font-bold"
          }, m.baseAtk)), React.createElement("div", {
            className: "flex justify-between gap-0.5"
          }, React.createElement("span", {
            className: "text-slate-500 whitespace-nowrap"
          }, "丈夫さ"), React.createElement("span", {
            className: "text-emerald-400 font-bold"
          }, m.baseDef)), React.createElement("div", {
            className: "flex justify-between gap-0.5"
          }, React.createElement("span", {
            className: "text-slate-500 whitespace-nowrap"
          }, "ガッツ"), React.createElement("span", {
            className: "text-amber-400 font-bold"
          }, m.baseGuts))) : (() => {
            const preview = allyJoinPreview(m);
            return React.createElement(React.Fragment, null, React.createElement("div", {
              className: "mh-ph-cell w-full rounded-lg px-1 py-1 grid grid-cols-4 gap-0.5 text-center font-mono",
              style: {
                fontSize: '8px'
              }
            }, preview.stats.map(stat => React.createElement("span", {
              key: stat.key,
              className: "min-w-0 block"
            }, React.createElement("span", {
              className: "block text-slate-500 font-black leading-none whitespace-nowrap max-[359px]:text-[6.5px] max-[359px]:tracking-[-0.04em]"
            }, stat.label), preview.tactics ? stat.diff > 0 ? React.createElement("span", {
              className: "block leading-none text-slate-500"
            }, stat.before, " →") : null : [ULTIMATE_SETTING.id, CHAOS_SETTING.id, INFINITY_SETTING.id].includes(specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty)) && stat.normalDiff !== stat.diff ? React.createElement("span", {
              className: "block leading-none text-slate-500"
            }, "本来 +", stat.normalDiff) : null, React.createElement("b", {
              className: `block leading-tight ${stat.diff > 0 ? stat.tint : 'text-slate-400'}`,
              style: {
                fontSize: '9px'
              }
            }, stat.after), preview.tactics ? null : React.createElement("span", {
              className: `block leading-none ${stat.diff > 0 ? 'text-emerald-400' : 'text-slate-700'}`
            }, stat.diff > 0 ? `実際 +${stat.diff}` : '実際 ±0')))), preview.tactics && React.createElement("div", {
              "data-tactics-join-catchup": Math.round((preview.catchUp - 1) * 100),
              "data-tactics-join-turns": preview.catchUpTurns,
              className: `w-full text-center leading-none font-black ${preview.catchUp > 1 ? 'text-emerald-300' : 'text-slate-500'}`,
              style: {
                fontSize: '8px',
                ...JA_LABEL_STYLE
              }
            }, jaWrap(preview.catchUp > 1 ? `追いつき +${Math.round((preview.catchUp - 1) * 100)}%（${preview.catchUpTurns}ターン残して勝ったぶん）` : '追いつき なし（まだWAVEを抜けていません）')), preview.tactics && React.createElement("div", {
              "data-tactics-join-dist-catchup": Math.round((preview.distCatchUp || 0) * 1000) / 10,
              className: `w-full text-center leading-none font-black ${preview.distCatchUp > 0 ? 'text-cyan-300' : 'text-slate-500'}`,
              style: {
                fontSize: '8px',
                ...JA_LABEL_STYLE
              }
            }, jaWrap(preview.distCatchUp > 0 ? `立つ間合いのボーナスを +${((preview.distCatchUp || 0) * 100).toFixed(1)}% まで引き上げ` : '間合いのボーナスの引き上げ なし')), React.createElement("div", {
              className: "mh-ph-cell w-full rounded-lg px-1 py-1 grid grid-cols-4 gap-0.5 text-center font-mono",
              style: {
                fontSize: '8px'
              }
            }, preview.apt.map(range => React.createElement("span", {
              key: range.idx,
              className: "min-w-0 block"
            }, React.createElement("span", {
              className: "block text-slate-500 font-black leading-none"
            }, range.label), specialRuleDifficultyForRun(runMode, difficulty, extremeRunRef.current, extremeDifficulty) === NIGHTMARE_SETTING.id && range.normalDiff !== range.diff ? React.createElement("span", {
              className: "block leading-none text-slate-500"
            }, "通常 ", formatAptPct(range.normalDiff), " →") : null, React.createElement("b", {
              className: `block leading-tight ${range.diff > 0 ? 'text-cyan-300' : range.diff < 0 ? 'text-red-300' : 'text-slate-400'}`
            }, formatAptPct(range.after)), preview.tactics ? null : React.createElement("span", {
              className: `block leading-none ${range.diff > 0 ? 'text-emerald-400' : range.diff < 0 ? 'text-red-400' : 'text-slate-700'}`
            }, range.diff !== 0 ? `${range.normalDiff !== range.diff ? '実際 ' : ''}${formatAptPct(range.diff)}` : '±0')))));
          })(), pickMode !== 'hero' && React.createElement("div", {
            className: "min-h-[32px] w-full rounded-xl font-black mt-1 flex items-center justify-center gap-1 mh-ph-btn",
            style: {
              fontSize: '10px'
            }
          }, "詳しく見る ", React.createElement(ChevronRight, {
            size: 11
          })))
        }));
      })), allyCarousel && React.createElement("div", {
        className: "flex justify-center gap-1 py-1 shrink-0"
      }, list.map((m, i) => React.createElement("button", {
        key: m.id,
        "aria-label": `${i + 1}体目`,
        onClick: () => stepAlly(i - allyCardIndex),
        className: `w-1.5 h-1.5 rounded-full ${i === allyCardIndex ? 'bg-indigo-300 scale-125' : 'bg-slate-700'}`
      }))));
    })())), currentPickingMon && (() => {
      const joinPreview = pickMode === 'hero' ? null : allyJoinPreview(currentPickingMon);
      return renderMonsterDetailModal({
        mon: currentPickingMon,
        masu: currentPickingMon.masuId ? getMasuMon(currentPickingMon.masuId) : null,
        onClose: () => setCurrentPickingMon(null),
        zIndex: 31000,
        paddingTop: battleTutorial ? 'calc(4.25rem + env(safe-area-inset-top))' : undefined,
        detailOpts: {
          statValues: joinPreview ? joinPreview.stats.map(stat => [stat.label, `${stat.before} → ${stat.after}${stat.diff > 0 ? `（+${stat.diff}）` : ''}`, stat.diff > 0 ? stat.tint : 'text-slate-400']) : null,
          statTitle: pickMode === 'hero' ? '基本ステータス' : joinPreview?.tactics ? '基本ステータス(素の値 → 盤面に入る値)' : '基本ステータス(現在 → 合流後)',
          aptCurrentPct: joinPreview?.tactics ? [0, 0, 0, 0] : [0, 1, 2, 3].map(i => distTotalBonus(i)),
          aptDeltaPct: joinPreview ? joinPreview.apt.map(range => range.diff) : null,
          aptPointsLabel: currentPickingMon.masuId ? React.createElement("div", {
            className: "text-[8px] text-amber-300 font-black flex items-center gap-1"
          }, React.createElement(Sparkles, {
            size: 9
          }), "強化P: ", getMasuMon(currentPickingMon.masuId)?.distAptPoints || 0) : null,
          aptExtra: (idx, grade) => {
            const pts = currentPickingMon.masuId ? getMasuMon(currentPickingMon.masuId)?.distAptPoints || 0 : 0;
            const canUp = pts > 0 && DIST_APTITUDE_GRADES.indexOf(grade) < DIST_APTITUDE_GRADES.length - 1;
            return canUp ? React.createElement("button", {
              onClick: () => {
                const updated = spendAptPoint(currentPickingMon.masuId, idx);
                if (updated) setCurrentPickingMon(mergeMasuIntoMon(updated));
              },
              className: "w-full text-[8px] font-black bg-amber-600 text-white rounded py-0.5 active:scale-95"
            }, "+1") : null;
          },
          extraAfterApt: React.createElement(React.Fragment, null, currentPickingMon.masuId && (getMasuMon(currentPickingMon.masuId)?.distAptPoints || 0) > 0 && React.createElement("div", {
            className: "bg-black/40 p-2 rounded-xl border border-emerald-500/30"
          }, React.createElement("div", {
            className: "text-[9px] text-emerald-400 uppercase font-bold mb-1"
          }, "ステータス強化(強化P 1つにつき使用・調整中)"), React.createElement("div", {
            className: "grid grid-cols-4 gap-1"
          }, Object.entries(STAT_POINT_KEYS).map(([key, label]) => React.createElement("button", {
            key: key,
            onClick: () => {
              const updated = spendStatPoint(currentPickingMon.masuId, key);
              if (updated) setCurrentPickingMon(mergeMasuIntoMon(updated));
            },
            className: "flex flex-col items-center gap-0.5 bg-emerald-950/50 border border-emerald-500/30 rounded-lg py-1.5 active:scale-95"
          }, React.createElement("span", {
            className: "text-[9px] text-emerald-300 font-black"
          }, label), React.createElement("span", {
            className: "text-[10px] text-white font-black"
          }, "+", STAT_POINT_GAIN[key] || 1))))), !currentPickingMon.masuId && !currentPickingMon.debugOnly && React.createElement("div", {
            className: "bg-black/30 p-2 rounded-xl border border-white/5 text-[8px] text-slate-500 font-bold text-center"
          }, pickMode === 'hero' ? '勇者モンとして選び、ラン終了時に登録すると「マスモン」として絆レベル・ステータスを強化できます' : '絆レベルの強化は勇者モン(マスモン)のみ対象です'), currentPickingMon.debugOnly && React.createElement("div", {
            className: "rounded-xl border border-fuchsia-400/50 bg-fuchsia-950/50 p-2 text-center text-[9px] font-black text-fuchsia-200"
          }, "DEBUG専用・保存、育成、マスモン登録の対象外"))
        },
        footer: React.createElement("div", {
          className: "flex gap-2 shrink-0"
        }, React.createElement("button", {
          onClick: () => setCurrentPickingMon(null),
          className: "w-2/5 min-h-[48px] bg-slate-800 text-slate-400 rounded-2xl font-black text-sm uppercase active:scale-95"
        }, "戻る"), React.createElement("button", {
          onClick: () => advanceRunStage('PICK_SLOT'),
          className: `flex-1 min-h-[48px] bg-indigo-600 text-white rounded-2xl font-black text-sm uppercase shadow-lg active:scale-95${battleTutorialSpotClass('monDecide')}`
        }, pickMode === 'hero' ? '勇者モンに選ぶ' : 'この供モンを選ぶ'))
      });
    })())
  );
}
function PickProAlliesScreen({
  advanceRunStage,
  clearSlotUniqueSelection,
  confirmProParty,
  getUnlockedBaseMonsterList,
  initialBattleDistanceRef,
  mainHero,
  proAllyDetail,
  proAllyPool,
  proEditingAllyIndex,
  renderMonsterDetailModal,
  renderProMonsterRow,
  runMode,
  setCurrentPickingMon,
  setMainHero,
  setProAllyDetail,
  setProAllyPool,
  setProEditingAllyIndex,
  setProHeroPreset,
  setSlots
}) {
  const mode = battleModeInfo(runMode);
  const candidates = getUnlockedBaseMonsterList().filter(m => m.id !== mainHero?.id);
  const need = Math.min(PRO_ALLY_POOL_SIZE, candidates.length);
  const ready = !!mainHero && proAllyPool.length === need;
  const changeAlly = m => {
    if (!Number.isInteger(proEditingAllyIndex)) return;
    setProAllyPool(prev => {
      const next = [...prev];
      next[proEditingAllyIndex] = m;
      return next.filter(Boolean);
    });
    setProEditingAllyIndex(null);
  };
  const returnToHero = () => {
    setProAllyDetail(null);
    setProEditingAllyIndex(null);
    setProHeroPreset(mainHero ? {
      heroBaseId: mainHero.id,
      heroDistance: initialBattleDistanceRef.current
    } : null);
    setMainHero(null);
    setSlots([null, null, null, null]);
    setCurrentPickingMon(null);
    clearSlotUniqueSelection();
    advanceRunStage('PICK_HERO');
  };
  return React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      backgroundColor: "#020617",
      zIndex: 30000
    },
    className: "absolute inset-0 flex flex-col h-full min-h-0 px-4 overflow-hidden",
    "data-screen": "pick-pro-allies"
  }, React.createElement("div", {
    className: "mb-2 text-center flex items-center justify-between px-2 shrink-0",
    style: {
      paddingTop: '.35rem'
    }
  }, React.createElement("button", {
    type: "button",
    "aria-label": "戻る",
    onClick: returnToHero,
    className: "mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90"
  }, React.createElement(ArrowLeft, {
    size: 20
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("h2", {
    className: "text-xl font-black italic uppercase tracking-widest truncate",
    style: {
      color: mode.color
    }
  }, proEditingAllyIndex === null ? 'プロモード編成' : `供モン${proEditingAllyIndex + 1}を変更`), React.createElement("p", {
    "data-pick-term-note": true,
    className: "mt-0.5 text-[10px] font-bold leading-snug text-slate-400"
  }, "勇者モン＝主役 / 供モン＝一緒に戦う仲間(最大3体)")), React.createElement("div", {
    className: "w-[76px]"
  })), React.createElement("div", {
    className: "w-full max-w-md mx-auto flex-1 min-h-0 flex flex-col"
  }, proEditingAllyIndex === null ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "shrink-0 w-full mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "pickProAllies",
    accent: mode.color,
    compact: true
  })), React.createElement("p", {
    className: "shrink-0 text-[9px] text-slate-400 font-bold text-center mb-2"
  }, "変えたい枠だけ「変更」を押してください。他の枠はそのまま維持されます。"), React.createElement("div", {
    className: "flex-1 overflow-y-auto mh-scroll min-h-0 space-y-1.5 pb-2"
  }, [["勇者モン", mainHero], ...Array.from({
    length: need
  }, (_, i) => [`供モン${i + 1}`, proAllyPool[i]])].map(([label, mon], i) => React.createElement("div", {
    key: label,
    className: "min-h-[58px] rounded-2xl border border-white/10 bg-slate-900/80 px-2 py-1.5 flex items-center gap-2"
  }, React.createElement("span", {
    className: `w-14 shrink-0 text-[9px] font-black ${i === 0 ? 'text-amber-300' : 'text-pink-300'}`
  }, label), React.createElement("button", {
    disabled: !mon,
    onClick: () => setProAllyDetail(mon),
    className: "flex-1 min-w-0 flex items-center gap-2 text-left disabled:opacity-50",
    "aria-label": mon ? `${mon.name}の詳細を見る` : `${label}は未選択`
  }, React.createElement("span", {
    className: "w-10 h-10 rounded-full bg-black/40 border border-white/10 flex items-center justify-center overflow-hidden shrink-0"
  }, mon ? mon.imgUrl ? React.createElement("img", {
    src: mon.imgUrl,
    alt: "",
    className: "w-full h-full object-contain"
  }) : React.createElement("span", {
    className: "text-xl"
  }, mon.emoji) : React.createElement("span", {
    className: "text-slate-600"
  }, "＋")), React.createElement("span", {
    className: "min-w-0"
  }, React.createElement("b", {
    className: "block text-[11px] text-white truncate"
  }, mon?.name || '未選択'), i === 0 && React.createElement("small", {
    className: "block text-[8px] text-slate-500"
  }, RANGE_LABELS[initialBattleDistanceRef.current], "距離に配置"))), React.createElement("button", {
    onClick: () => i === 0 ? returnToHero() : setProEditingAllyIndex(i - 1),
    className: "min-w-[58px] min-h-[42px] rounded-xl border border-pink-400/50 bg-pink-950/60 text-pink-200 text-[11px] font-black active:scale-95"
  }, "変更")))), React.createElement("div", {
    className: "shrink-0 pt-1",
    style: {
      paddingBottom: 'calc(.25rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("button", {
    disabled: !ready,
    onClick: () => {
      recordProRecentParty([mainHero?.id, ...proAllyPool.map(m => m && m.id)]);
      confirmProParty();
    },
    className: "w-full min-h-[52px] rounded-2xl font-black text-sm active:scale-[.98] disabled:opacity-30",
    style: {
      backgroundColor: mode.color,
      color: '#0f172a'
    }
  }, ready ? 'この編成で開始' : `あと${need - proAllyPool.length}体選んでください`))) : React.createElement(React.Fragment, null, React.createElement("p", {
    className: "shrink-0 text-[9px] text-slate-400 font-bold text-center mb-2"
  }, "この枠に入れるベースモンを1体選んでください。"), React.createElement("div", {
    className: "flex-1 min-h-0 pb-2 flex flex-col"
  }, React.createElement(ProMonsterGridPicker, {
    list: candidates.filter(m => !proAllyPool.some((chosen, i) => i !== proEditingAllyIndex && chosen.id === m.id)),
    selectedId: proAllyPool[proEditingAllyIndex]?.id || null,
    accent: "pink",
    confirmLabel: `供モン${proEditingAllyIndex + 1}にする`,
    confirmAria: m => `${m.name}を供モン${proEditingAllyIndex + 1}に選ぶ`,
    onSelect: changeAlly,
    onDetail: setProAllyDetail
  })), React.createElement("button", {
    onClick: () => setProEditingAllyIndex(null),
    className: "shrink-0 w-full min-h-[48px] rounded-2xl bg-slate-800 text-slate-300 font-black text-sm mb-1"
  }, "変更せず戻る")), proAllyDetail && renderMonsterDetailModal({
    mon: proAllyDetail,
    onClose: () => setProAllyDetail(null),
    accent: 'pink',
    zIndex: 31000,
    label: `${proAllyDetail.name}のベースモン詳細`,
    footer: React.createElement("button", {
      onClick: () => setProAllyDetail(null),
      className: "w-full min-h-[48px] bg-slate-800 text-slate-300 rounded-2xl font-black text-sm active:scale-95"
    }, "閉じる")
  })));
}
function PickSlotScreen({
  battleTutorial,
  battleTutorialSpotClass,
  currentPickingMon,
  distTotalBonus,
  getDistAptitude,
  onRepick,
  phasePlan,
  scenarioPicksSlot,
  setupMon,
  slots,
  wave,
  heroStyleDef = null,
  heroStyle = null,
  onHeroStyle = null,
  perSlotApt = false,
  partnerOffer = null,
  partnerPick = false,
  onPartnerPick = null
}) {
  const mon = currentPickingMon;
  const pickedStyle = heroStyleDef ? heroStyleDef.styles.some(st => st.id === heroStyle) ? heroStyle : heroStyleDef.defaultStyle : null;
  const monName = mon?.masuName || mon?.name || '';
  return (React.createElement("div", {
      style: {
        position: "absolute",
        inset: 0,
        zIndex: 30000,
        '--ph': '129,140,248'
      },
      className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center p-4 text-center overflow-hidden"
    }, phasePlan && React.createElement(PhaseSteps, {
      plan: phasePlan,
      current: "slot",
      nextWave: wave > 0 ? wave + 1 : null,
      className: "shrink-0 mb-2"
    }), React.createElement("div", {
      className: "shrink-0 flex flex-col items-center"
    }, React.createElement("div", {
      "data-pick-hero": true,
      className: "mh-phase-bounce-room relative mb-2 flex items-center justify-center"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-ph-rune"
    }), React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-ph-floor"
    }), mon?.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: mon.id,
      src: mon.imgUrl,
      alt: "mon",
      masuColors: mon.colors,
      className: "mh-phase-hero relative z-10 shrink-0 w-24 h-24 object-contain animate-bounce drop-shadow-[0_0_24px_rgba(129,140,248,0.7)]"
    }) : React.createElement("div", {
      className: "mh-phase-hero relative z-10 text-6xl animate-bounce drop-shadow-[0_0_24px_rgba(129,140,248,0.7)]"
    }, mon?.emoji)), monName && React.createElement("div", {
      className: "text-[12px] font-black text-white leading-tight"
    }, monName, React.createElement("span", {
      className: "text-slate-400"
    }, "をどこに置く？")), React.createElement("div", {
      className: "mh-ph-heading mt-0.5"
    }, React.createElement("h2", {
      className: "mh-ph-title text-lg font-black italic uppercase tracking-widest"
    }, "配置場所を決定せよ"))), React.createElement("div", {
      className: "mh-phase-tall shrink-0 w-full max-w-xs mt-1 mb-1 text-left"
    }, React.createElement(AssistantBubble, {
      scene: "pickSlot",
      compact: true
    })), React.createElement("div", {
      "data-slot-aptitude": true,
      className: "mh-phase-tall mh-ph-panel shrink-0 w-full max-w-xs mt-1 px-2 py-1.5"
    }, React.createElement("div", {
      className: "mh-ph-panel-label text-[9px] font-black text-left mb-1"
    }, "このモンスターの間合い適性"), React.createElement("div", {
      className: "grid grid-cols-4 gap-1"
    }, RANGE_LABELS.map((label, i) => {
      const grade = getDistAptitude(mon, i);
      return React.createElement("span", {
        key: label,
        className: "mh-ph-cell rounded-lg px-1 py-1"
      }, React.createElement("span", {
        className: "block text-[9px] font-black text-slate-400 leading-none"
      }, label), React.createElement("span", {
        className: `mt-0.5 inline-block rounded-full border px-1.5 text-[10px] font-black leading-tight ${DIST_APTITUDE_COLOR[grade]}`
      }, grade), React.createElement("span", {
        className: "block text-[9px] font-black font-mono text-slate-300 leading-tight"
      }, formatAptPct(aptGradeToPct(grade))));
    }))), heroStyleDef && React.createElement("div", {
      "data-hero-initial-style": true,
      className: "mh-ph-panel shrink-0 w-full max-w-xs mt-1 px-2 py-1.5 text-left"
    }, React.createElement("div", {
      className: "mh-ph-panel-label text-[9px] font-black mb-1"
    }, "初期スタイル（勇者モンのときだけ選べる）"), React.createElement("div", {
      className: "grid grid-cols-3 gap-1"
    }, heroStyleDef.styles.map(st => React.createElement("button", {
      key: st.id,
      type: "button",
      "data-hero-style": st.id,
      "aria-pressed": pickedStyle === st.id,
      onClick: () => onHeroStyle && onHeroStyle(st.id),
      className: `min-h-[40px] rounded-lg border-2 px-1 text-[11px] font-black active:scale-95 ${pickedStyle === st.id ? 'border-fuchsia-300 bg-fuchsia-700 text-white' : 'border-white/20 bg-black/40 text-slate-300'}`
    }, st.label))), React.createElement("div", {
      className: "mt-1 text-[9px] font-bold leading-snug text-slate-300"
    }, (heroStyleDef.styles.find(st => st.id === pickedStyle) || {}).desc)), partnerOffer && React.createElement("div", {
      "data-orihime-partner": true,
      className: "mh-ph-panel shrink-0 w-full max-w-xs mt-1 px-2 py-1.5 text-left"
    }, React.createElement("button", {
      type: "button",
      "data-orihime-partner-pick": true,
      "aria-pressed": !!partnerPick,
      onClick: () => onPartnerPick && onPartnerPick(!partnerPick),
      className: `min-h-[44px] w-full rounded-lg border-2 px-2 text-[12px] font-black active:scale-95 ${partnerPick ? 'border-sky-300 bg-sky-700 text-white' : 'border-white/20 bg-black/40 text-slate-200'}`
    }, "🎐 ", partnerPick ? '相方にする(このまま置く)' : 'このモンスターを相方にする'), React.createElement("div", {
      className: "mt-1 text-[9px] font-bold leading-snug text-slate-300"
    }, partnerOffer.heroName, "の「天河の契り」の相方になります。相方は1体だけで、置いた距離とのへだたりで効き目が変わります。")), React.createElement("div", {
      className: "mh-phase-mid shrink-0 text-[10px] text-slate-400 font-bold mt-2 leading-relaxed px-2"
    }, perSlotApt ? React.createElement(React.Fragment, null, "間合い適性は、置いた距離にいるモンスターのぶんだけが、そのモンスターの攻撃に効きます(足し算にはなりません)。", React.createElement("br", null), "どの距離に誰を置くかで、そのモンスターの適性が決まります。") : React.createElement(React.Fragment, null, "間合い適性はどこに置いても4距離全てに加算されます。", React.createElement("br", null), "配置は「敵と同じ距離で攻撃する」ことと、覚える距離撃に影響します。")), React.createElement("div", {
      className: "grid grid-cols-2 gap-3 w-full max-w-xs overflow-y-auto min-h-0 p-1 mt-2 flex-1 content-center mh-scroll"
    }, slots.map((s, i) => {
      const grade = getDistAptitude(mon, i);
      const now = distTotalBonus(i);
      const after = now + aptGradeToPct(grade);
      const open = s === null;
      const allowed = scenarioPicksSlot(i);
      return React.createElement("button", {
        key: i,
        disabled: !open || !allowed,
        onClick: () => setupMon(mon, i),
        style: {
          '--i': i
        },
        "data-ph-range": i,
        "data-ph-on": open && allowed ? '' : undefined,
        className: `mh-phase-enter mh-phase-card mh-ph-frame relative overflow-hidden min-h-[96px] rounded-2xl border-2 flex flex-col items-center justify-center gap-1 px-1 py-2 transition-all active:scale-90${scenarioPicksSlot(i) ? battleTutorialSpotClass('slots') : ''} ${open ? allowed ? '' : 'opacity-20' : 'opacity-75 saturate-50'}`
      }, React.createElement("i", {
        "aria-hidden": "true",
        className: "mh-ph-ring"
      }), React.createElement("span", {
        "aria-hidden": "true",
        className: "mh-ph-sparkle"
      }), React.createElement("span", {
        className: `relative text-[10px] font-black uppercase px-3 py-0.5 rounded-full ${RANGE_STYLES[i].labelBg} border border-white/30 shadow-md`,
        style: {
          boxShadow: '0 0 10px rgba(var(--mh-rc),.6), inset 0 1px 0 rgba(255,255,255,.35)'
        }
      }, RANGE_LABELS[i], "距離"), open ? React.createElement(React.Fragment, null, React.createElement(PlusCircle, {
        className: `relative text-white/70${allowed ? ' animate-pulse' : ''}`,
        size: 20
      }), React.createElement("span", {
        className: `relative text-[9px] font-black px-2 py-0.5 rounded-full border ${DIST_APTITUDE_COLOR[grade]}`
      }, grade, " ", perSlotApt ? `この距離で ${formatAptPct(after)}` : `合流すると ${aptGradeToPct(grade) === 0 ? '+' : ''}${formatAptPct(aptGradeToPct(grade))}`)) : React.createElement(React.Fragment, null, s.imgUrl ? React.createElement(DyedMonsterImage, {
        baseId: s.id,
        src: s.imgUrl,
        alt: s.name,
        masuColors: s.colors,
        className: "relative w-10 h-10 object-contain drop-shadow-md"
      }) : React.createElement("span", {
        className: "relative text-2xl drop-shadow-md"
      }, s.emoji), React.createElement("span", {
        className: "relative max-w-full truncate text-[9px] font-black text-white/90"
      }, s.masuName || s.name, React.createElement("span", {
        className: "text-white/50"
      }, "・配置ずみ"))));
    })), React.createElement("button", {
      disabled: !!battleTutorial,
      onClick: onRepick,
      className: "mh-ph-btn shrink-0 mt-2 min-h-[44px] px-4 rounded-full flex items-center gap-2 font-black uppercase text-[10px] active:scale-90 disabled:opacity-25"
    }, React.createElement(ArrowLeft, {
      size: 14
    }), " モンスターを選び直す"))
  );
}
function PickTeachingScreen({
  battleTutorialSpotClass,
  confirmPickTeaching,
  getFullEvolutionDetails,
  ownedTeachings,
  phasePlan,
  scenarioPicksTeaching,
  selectedTeachingCard,
  setSelectedTeachingCard,
  teachingPool,
  wave
}) {
  const TEACHING_MAX_LEVEL = 2;
  const levelPips = (filled, next) => React.createElement("span", {
    className: "flex items-center justify-center gap-2 py-0.5",
    "aria-hidden": "true"
  }, Array.from({
    length: TEACHING_MAX_LEVEL + 1
  }).map((_, i) => React.createElement("i", {
    key: i,
    className: "mh-ph-pip",
    "data-on": i < filled ? '' : undefined,
    "data-next": i === next ? '' : undefined
  })));
  const kindOf = (owned, isMax) => owned ? isMax ? 'max' : 'up' : 'new';
  return (React.createElement("div", {
      style: {
        position: "absolute",
        inset: 0,
        zIndex: 30000,
        '--ph': '192,132,252'
      },
      className: "mh-phase mh-ph-bg absolute inset-0 px-4 py-3 flex flex-col items-center overflow-hidden"
    }, React.createElement("div", {
      className: "mb-2 text-center shrink-0 flex flex-col items-center gap-1"
    }, phasePlan ? React.createElement(PhaseSteps, {
      plan: phasePlan,
      current: "teaching",
      nextWave: wave > 0 ? wave + 1 : null
    }) : React.createElement("span", {
      className: "mh-ph-plate"
    }, "ASSIST CARD"), React.createElement("div", {
      className: "mh-ph-heading"
    }, React.createElement("h2", {
      className: "mh-ph-title text-xl max-[359px]:text-lg font-black italic",
      style: JA_WRAP_STYLE
    }, jaWrap('アシストカードの継承・強化'))), React.createElement("p", {
      className: "mh-phase-tall text-[10px] font-bold text-slate-400",
      style: JA_WRAP_STYLE
    }, jaWrap('1枚選んで、新しく覚えるか、持っているカードを強化します'))), React.createElement("div", {
      className: "mh-phase-tall shrink-0 w-full max-w-sm mb-2"
    }, React.createElement(AssistantBubble, {
      scene: "pickTeaching",
      compact: true
    })), ownedTeachings.length > 0 && React.createElement("div", {
      "data-teaching-owned": true,
      className: "mh-ph-panel shrink-0 w-full max-w-sm mb-2 px-2 py-1.5"
    }, React.createElement("div", {
      className: "mh-ph-panel-label text-[8px] font-black mb-1"
    }, "所持中のアシストカード"), React.createElement("div", {
      className: "flex flex-wrap gap-1.5"
    }, ownedTeachings.map(ot => React.createElement("span", {
      key: ot.uid || ot.id,
      className: "mh-ph-cell flex min-w-0 items-center gap-1 rounded-full py-0.5 pl-0.5 pr-2"
    }, React.createElement("span", {
      className: "mh-ph-medal flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full"
    }, cardIconNode(ot.icon, 22, ot.id)), React.createElement("span", {
      className: "text-[9px] font-black text-purple-100 truncate max-w-[6.5rem]"
    }, BREEDER_EVO_NAMES[ot.id]?.[ot.evoLevel] || ot.name), React.createElement("span", {
      className: `shrink-0 text-[8px] font-black font-mono ${ot.evoLevel >= TEACHING_MAX_LEVEL ? 'text-amber-300' : 'text-slate-400'}`
    }, ot.evoLevel >= TEACHING_MAX_LEVEL ? 'MAX' : `Lv.${ot.evoLevel}`))))), React.createElement("div", {
      className: "w-full max-w-sm [@media(orientation:landscape)_and_(max-height:520px)]:max-w-xl mx-auto flex-1 min-h-0 overflow-y-auto mh-scroll flex flex-col"
    }, React.createElement("div", {
      className: `grid grid-cols-2 gap-x-3 gap-y-4 w-full m-auto px-1 pb-1 pt-3 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-3 [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-2 [@media(orientation:landscape)_and_(max-height:520px)]:gap-y-3`
    }, teachingPool.map((t, cardIndex) => {
      const owned = ownedTeachings.find(ot => ot.id === t.id);
      const level = owned ? owned.evoLevel : 0;
      const isMax = level >= TEACHING_MAX_LEVEL;
      const shownLevel = owned ? isMax ? level : level + 1 : 0;
      const shownDesc = getFullEvolutionDetails(t)[shownLevel]?.desc || '';
      return React.createElement("button", {
        key: t.id,
        disabled: !scenarioPicksTeaching(t.id),
        onClick: () => setSelectedTeachingCard(t),
        style: {
          '--i': cardIndex
        },
        "data-ph-kind": kindOf(owned, isMax),
        "data-ph-on": owned && !isMax ? '' : undefined,
        className: `mh-phase-enter mh-ph-frame relative p-3 pt-4 rounded-2xl border-2 flex flex-col items-center text-center gap-1.5 transition-all min-h-[176px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[132px] [@media(orientation:landscape)_and_(max-height:520px)]:p-2 [@media(orientation:landscape)_and_(max-height:520px)]:pt-3 [@media(orientation:landscape)_and_(max-height:520px)]:gap-1 active:scale-95 disabled:opacity-20${scenarioPicksTeaching(t.id) ? battleTutorialSpotClass('teachings') : ''}`
      }, React.createElement("i", {
        "aria-hidden": "true",
        className: "mh-ph-ring"
      }), React.createElement("span", {
        "aria-hidden": "true",
        className: "mh-ph-sparkle"
      }), owned && !isMax && React.createElement("span", {
        "aria-hidden": "true",
        className: "mh-ph-shine"
      }), React.createElement("span", {
        style: {
          fontSize: '44px'
        },
        className: "mh-ph-medal relative rounded-2xl p-1 leading-none"
      }, cardIconNode(t.icon, 52, t.id)), React.createElement("div", {
        className: "relative text-[11px] font-black leading-tight flex flex-col items-center justify-center",
        style: {
          textShadow: '0 1px 0 rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.6)'
        }
      }, owned && !isMax && React.createElement("div", {
        className: "text-[8px] text-amber-400 mb-0.5 line-through"
      }, BREEDER_EVO_NAMES[t.id][level]), React.createElement("div", {
        className: owned ? "text-white" : "text-slate-100"
      }, owned ? isMax ? BREEDER_EVO_NAMES[t.id][level] : BREEDER_EVO_NAMES[t.id][level + 1] : BREEDER_EVO_NAMES[t.id][0])), levelPips(owned ? level + 1 : 0, isMax ? -1 : shownLevel), React.createElement("div", {
        className: "mh-ph-cell relative w-full flex-1 rounded-lg px-1.5 py-1 text-[9px] font-bold leading-snug text-slate-200",
        style: {
          display: '-webkit-box',
          WebkitLineClamp: 5,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          ...JA_WRAP_STYLE
        }
      }, jaWrap(shownDesc)), React.createElement("span", {
        className: "absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[8px] font-black text-white",
        style: {
          border: '1px solid #f3d27a',
          background: 'linear-gradient(180deg, rgb(var(--mh-rc2)), rgb(var(--mh-rc)) 55%, rgba(var(--mh-rc),.7))',
          boxShadow: '0 0 0 1px rgba(30,18,4,.9), 0 0 10px rgba(var(--mh-rc),.7)',
          textShadow: '0 1px 2px rgba(0,0,0,.9)'
        }
      }, owned ? isMax ? "MAXレベル" : `強化 Lv.${level}→${level + 1}` : "新規習得"));
    }))), selectedTeachingCard && React.createElement("div", {
      className: "fixed inset-0 flex items-center justify-center p-6",
      style: {
        position: 'fixed',
        inset: 0,
        paddingTop: 'max(24px, env(safe-area-inset-top))',
        paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
        backgroundColor: 'rgba(0,0,0,0.85)',
        zIndex: 31000
      }
    }, React.createElement("div", {
      "data-ph-kind": (() => {
        const o = ownedTeachings.find(ot => ot.id === selectedTeachingCard.id);
        return kindOf(o, !!o && o.evoLevel >= TEACHING_MAX_LEVEL);
      })(),
      "data-ph-on": "",
      className: "mh-phase-pop mh-ph-frame relative rounded-3xl p-6 w-full max-w-xs flex flex-col items-center gap-3 h-auto max-h-full [@media(orientation:landscape)_and_(max-height:520px)]:grid [@media(orientation:landscape)_and_(max-height:520px)]:max-w-xl [@media(orientation:landscape)_and_(max-height:520px)]:h-full [@media(orientation:landscape)_and_(max-height:520px)]:p-4 [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-4 [@media(orientation:landscape)_and_(max-height:520px)]:gap-y-1 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-[auto_minmax(0,1fr)] [@media(orientation:landscape)_and_(max-height:520px)]:grid-rows-[auto_auto_minmax(0,1fr)_auto] [@media(orientation:landscape)_and_(max-height:520px)]:items-start"
    }, React.createElement("i", {
      "aria-hidden": "true",
      className: "mh-ph-ring"
    }), React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-ph-sparkle"
    }), React.createElement("div", {
      className: "relative shrink-0 flex items-center justify-center [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:justify-self-center",
      style: {
        '--ph': '243,210,122'
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mh-ph-rune"
    }), React.createElement("span", {
      className: "mh-ph-medal relative z-10 rounded-2xl p-1.5 text-6xl leading-none"
    }, cardIconNode(selectedTeachingCard.icon, 76, selectedTeachingCard.id))), React.createElement("h3", {
      className: "mh-ph-title relative text-lg font-black shrink-0 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:justify-self-center [@media(orientation:landscape)_and_(max-height:520px)]:text-center"
    }, (() => {
      const t = selectedTeachingCard;
      const owned = ownedTeachings.find(ot => ot.id === t.id);
      return BREEDER_EVO_NAMES[t.id][owned ? owned.evoLevel : 0];
    })()), (() => {
      const owned = ownedTeachings.find(ot => ot.id === selectedTeachingCard.id);
      const level = owned ? owned.evoLevel : 0;
      const isMax = !!owned && level >= TEACHING_MAX_LEVEL;
      return React.createElement("div", {
        className: "-mt-1 mb-1 flex shrink-0 flex-col items-center gap-1 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-3 [@media(orientation:landscape)_and_(max-height:520px)]:mt-0"
      }, levelPips(owned ? level + 1 : 0, isMax ? -1 : owned ? level + 1 : 0), React.createElement("span", {
        className: `text-[10px] font-black ${isMax ? 'text-amber-300' : owned ? 'text-purple-200' : 'text-emerald-300'}`
      }, owned ? isMax ? 'MAXレベルです' : `Lv.${level} → Lv.${level + 1} に強化` : '新しく習得します'));
    })(), React.createElement("div", {
      className: "relative w-full space-y-2 mb-4 overflow-y-auto min-h-0 flex-1 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-span-3 [@media(orientation:landscape)_and_(max-height:520px)]:self-stretch [@media(orientation:landscape)_and_(max-height:520px)]:mb-1"
    }, getFullEvolutionDetails(selectedTeachingCard).map(info => {
      const owned = ownedTeachings.find(ot => ot.id === selectedTeachingCard.id);
      const currentLvl = owned ? owned.evoLevel : -1;
      const isCurrent = info.lvl === currentLvl;
      const isNext = info.lvl === currentLvl + 1;
      return React.createElement("div", {
        key: info.lvl,
        className: `p-2 rounded-xl border ${isCurrent ? 'bg-purple-900/50 border-purple-400' : isNext ? 'bg-amber-900/30 border-amber-400/70 shadow-[0_0_12px_rgba(243,210,122,.3)]' : 'mh-ph-cell border-white/5'}`
      }, React.createElement("div", {
        className: "flex justify-between items-center mb-1"
      }, React.createElement("span", {
        className: `text-[9px] font-black ${isCurrent ? 'text-purple-300' : isNext ? 'text-amber-300' : 'text-slate-500'}`
      }, "Lv.", info.lvl, " ", info.name), isCurrent && React.createElement("span", {
        className: "text-[9px] bg-purple-500 text-white px-1.5 rounded"
      }, "所持"), isNext && React.createElement("span", {
        className: "text-[8px] bg-amber-600 text-white px-1.5 rounded"
      }, owned ? '強化後' : '習得後')), React.createElement("div", {
        className: "text-[8px] text-slate-300",
        style: JA_WRAP_STYLE
      }, jaWrap(info.desc)));
    })), React.createElement("div", {
      className: "relative flex gap-2 w-full mt-auto shrink-0 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-4"
    }, React.createElement("button", {
      onClick: () => setSelectedTeachingCard(null),
      className: "mh-ph-btn flex-1 min-h-[44px] py-3 rounded-xl font-bold text-xs"
    }, "戻る"), React.createElement("button", {
      onClick: () => confirmPickTeaching(),
      className: "mh-ph-btn-gold flex-1 min-h-[44px] py-3 rounded-xl font-black text-sm"
    }, ownedTeachings.find(ot => ot.id === selectedTeachingCard.id) ? "強化する" : "習得する")))))
  );
}
