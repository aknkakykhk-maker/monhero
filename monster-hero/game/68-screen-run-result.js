function UpgradeSkillScreen({
  canRecoverGutsWithPoint,
  continueAfterUniqueUpgrade,
  effectiveMaxGuts,
  guts,
  phasePlan,
  recoverGutsWithPoint,
  slots,
  tacticsUnits,
  uniqueUpgradeEntries,
  uniqueUpgradeRow,
  upgradePoints,
  wave
}) {
  return (React.createElement("div", {
      style: {
        position: "absolute",
        inset: 0,
        zIndex: 30000,
        '--ph': '245,158,11'
      },
      className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-start p-4 pt-3 text-center overflow-hidden"
    }, React.createElement("div", {
      className: "mb-2 shrink-0 w-full max-w-sm flex flex-col items-center gap-1.5"
    }, React.createElement("div", {
      className: "mh-ph-heading"
    }, React.createElement("h2", {
      className: "mh-ph-title text-2xl font-black italic uppercase"
    }, "固有技の強化")), phasePlan && React.createElement(PhaseSteps, {
      plan: phasePlan,
      current: "skill",
      nextWave: wave > 0 ? wave + 1 : null
    }), React.createElement("div", {
      className: "mh-ph-plate flex items-center justify-center gap-2 !tracking-normal"
    }, React.createElement("span", {
      className: "text-[9px] uppercase tracking-widest"
    }, "Remaining Points: ", React.createElement("b", {
      className: "mh-ph-gem ml-1 h-8 w-8 align-middle font-mono text-[14px]",
      style: upgradePoints > 0 ? {
        '--mh-rc': '245,158,11',
        '--mh-rc2': '255,240,160'
      } : {
        '--mh-rc': '71,85,105',
        '--mh-rc2': '203,213,225'
      }
    }, upgradePoints))), React.createElement("p", {
      className: "mh-phase-mid text-[10px] font-bold text-slate-400 leading-snug"
    }, "ポイント1つで固有技が1段上がります。使わなかったポイントは次に持ち越せます")), (() => {
      const tacticsMode = Array.isArray(tacticsUnits);
      const gutsSlots = tacticsMode ? tacticsUnits.map((unit, index) => unit && !unit.downed ? index : -1).filter(index => index >= 0) : [];
      const gutsFull = tacticsMode ? !canRecoverGutsWithPoint && upgradePoints >= GUTS_RECOVERY_POINT_COST : guts >= effectiveMaxGuts;
      const noPoint = upgradePoints < GUTS_RECOVERY_POINT_COST;
      return React.createElement("div", {
        "data-guts-recovery": true,
        className: "mh-ph-panel w-full max-w-sm shrink-0 mb-2 px-3 py-2 flex items-center gap-2"
      }, React.createElement("div", {
        className: "flex-1 min-w-0 text-left"
      }, React.createElement("span", {
        className: "mh-ph-panel-label block text-[8px] font-black leading-none"
      }, "現在ガッツ"), tacticsMode ? React.createElement("span", {
        "data-tactics-guts-recovery": true,
        className: "block font-mono font-black leading-tight"
      }, gutsSlots.length === 0 ? React.createElement("b", {
        className: "text-slate-500",
        style: {
          fontSize: '12px'
        }
      }, "立っているモンスターがいません") : gutsSlots.map(index => {
        const unit = tacticsUnits[index];
        const full = unit.guts >= unit.maxGuts;
        return React.createElement("span", {
          key: index,
          "data-tactics-guts-slot": index,
          className: "mr-2 inline-block whitespace-nowrap"
        }, React.createElement("span", {
          className: "text-slate-500",
          style: {
            fontSize: '9px'
          }
        }, slots?.[index]?.masuName || slots?.[index]?.name || RANGE_LABELS[index], " "), React.createElement("b", {
          className: full ? 'text-amber-300' : 'text-white',
          style: {
            fontSize: '13px'
          }
        }, unit.guts), React.createElement("span", {
          className: "text-slate-500",
          style: {
            fontSize: '10px'
          }
        }, "/", unit.maxGuts));
      })) : React.createElement("span", {
        className: "block font-mono font-black leading-tight"
      }, React.createElement("b", {
        className: gutsFull ? 'text-amber-300' : 'text-white',
        style: {
          fontSize: '17px'
        }
      }, guts), React.createElement("span", {
        className: "text-slate-500",
        style: {
          fontSize: '12px'
        }
      }, " / ", effectiveMaxGuts))), React.createElement("button", {
        type: "button",
        "data-guts-recovery-button": true,
        disabled: !canRecoverGutsWithPoint,
        onClick: recoverGutsWithPoint,
        "aria-label": `強化ポイント${GUTS_RECOVERY_POINT_COST}つでガッツを${GUTS_RECOVERY_AMOUNT}回復する`,
        className: `shrink-0 min-h-[44px] px-3 rounded-xl font-black leading-tight active:scale-95 ${canRecoverGutsWithPoint ? 'mh-ph-btn-gold' : 'mh-ph-btn-off'}`
      }, gutsFull ? React.createElement("span", {
        className: "block",
        style: {
          fontSize: '13px'
        }
      }, "MAX") : React.createElement(React.Fragment, null, React.createElement("span", {
        className: "block",
        style: {
          fontSize: '12px'
        }
      }, GUTS_RECOVERY_POINT_COST, "P で +", GUTS_RECOVERY_AMOUNT), React.createElement("span", {
        className: "block opacity-80",
        style: {
          fontSize: '8px'
        }
      }, noPoint ? 'ポイント不足' : 'ガッツ回復'))));
    })(), React.createElement("div", {
      className: "w-full max-w-sm gap-2 mb-2 min-h-0 overflow-y-auto mh-scroll flex-1 p-1 flex flex-col justify-start"
    }, uniqueUpgradeEntries().map((e, i) => React.createElement(React.Fragment, {
      key: e.rowKey
    }, React.createElement("div", {
      style: {
        '--i': i
      },
      className: "contents"
    }, uniqueUpgradeRow(e))))), React.createElement("button", {
      onClick: continueAfterUniqueUpgrade,
      className: "mh-ph-btn-gold w-full max-w-sm min-h-[52px] rounded-2xl font-black active:scale-95 transition-transform mt-auto shrink-0 flex items-center justify-center gap-1"
    }, "アシストカードへ", React.createElement(ChevronRight, {
      size: 18
    })))
  );
}
function WaveResultScreen({
  battleTutorialSpotClass,
  difficulty,
  distAptPct,
  extremeDifficulty,
  extremeRun,
  handleNextWave,
  runFinalizing,
  runMode,
  scoreMultiplier,
  slots,
  waveResult,
  tacticsUnits = null
}) {
  return (React.createElement("div", {
      style: {
        position: "absolute",
        inset: 0,
        zIndex: 30000,
        '--ph': '251,191,36'
      },
      "data-wave-result": true,
      className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center p-3 text-center overflow-hidden [@media(orientation:landscape)_and_(max-height:520px)]:!fixed [@media(orientation:landscape)_and_(max-height:520px)]:grid [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-2 [@media(orientation:landscape)_and_(max-height:520px)]:grid-rows-[1fr_auto] [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-4 [@media(orientation:landscape)_and_(max-height:520px)]:justify-items-center [@media(orientation:landscape)_and_(max-height:520px)]:items-center [@media(orientation:landscape)_and_(max-height:520px)]:px-6"
    }, React.createElement("div", {
      className: "w-full min-h-0 flex flex-col items-center overflow-y-auto mh-scroll [@media(orientation:landscape)_and_(max-height:520px)]:contents"
    }, React.createElement("div", {
      className: "mb-2 shrink-0 flex flex-col items-center gap-1 [@media(max-height:700px)]:mb-1 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:self-end [@media(orientation:landscape)_and_(max-height:520px)]:mb-3"
    }, React.createElement("span", {
      className: "mh-ph-plate mh-train-sub"
    }, "WAVE ", waveResult.wave, " CLEAR"), React.createElement(Trophy, {
      className: "mh-train-title text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,.8)] [@media(max-height:700px)]:hidden [@media(orientation:landscape)_and_(max-height:520px)]:block",
      size: 34
    }), React.createElement("div", {
      className: "mh-ph-heading"
    }, React.createElement("h2", {
      className: "mh-ph-title mh-train-title text-xl font-black italic uppercase tracking-tighter"
    }, "WAVE ", waveResult.wave, " リザルト"))), React.createElement("div", {
      "data-wave-result-rows": true,
      className: "mh-wave-rows mh-ph-panel w-full max-w-sm p-3 space-y-1.5 mb-3 shrink-0 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-span-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-0 [@media(orientation:landscape)_and_(max-height:520px)]:max-h-full [@media(orientation:landscape)_and_(max-height:520px)]:overflow-y-auto [@media(orientation:landscape)_and_(max-height:520px)]:mh-scroll [@media(orientation:landscape)_and_(max-height:520px)]:self-stretch"
    }, React.createElement("div", {
      className: "grid grid-cols-2 gap-1 rounded-xl bg-indigo-950/60 border border-indigo-400/20 px-2 py-1"
    }, React.createElement("span", {
      className: "text-[10px] font-black text-indigo-200"
    }, "今回：", React.createElement("b", {
      className: "font-mono text-sm text-white"
    }, waveResult.turn), "ターン"), React.createElement("span", {
      className: "text-[10px] font-black text-amber-200"
    }, "累計：", React.createElement("b", {
      className: "font-mono text-sm text-white"
    }, waveResult.totalTurnCount), "ターン")), Array.isArray(tacticsUnits) && tacticsUnits.some(Boolean) && React.createElement("div", {
      "data-wave-result-guts": true,
      className: "rounded-xl border border-amber-400/25 bg-black/30 px-2 py-1"
    }, React.createElement("div", {
      className: "text-left text-[10px] font-black text-amber-200"
    }, "次のWAVEへ持ち越すガッツ"), React.createElement("div", {
      className: "mt-0.5 grid grid-cols-4 gap-1"
    }, tacticsUnits.map((u, i) => {
      const mon = slots[i];
      if (!u || !mon) return React.createElement("div", {
        key: i,
        className: "h-[36px] rounded-lg bg-black/20"
      });
      const pct = u.maxGuts > 0 ? u.guts / u.maxGuts : 0;
      return React.createElement("div", {
        key: i,
        "data-wave-result-guts-slot": i,
        className: "flex h-[36px] min-w-0 items-center gap-1 rounded-lg bg-black/40 px-1"
      }, mon.imgUrl ? React.createElement("img", {
        src: mon.imgUrl,
        alt: "",
        className: "h-6 w-6 shrink-0 object-contain"
      }) : React.createElement("span", {
        className: "w-6 shrink-0 text-center text-[13px]"
      }, mon.emoji), React.createElement("span", {
        className: "flex min-w-0 flex-col items-start leading-none"
      }, u.downed ? React.createElement("span", {
        className: "text-[11px] font-black text-slate-400"
      }, "ダウン") : React.createElement("b", {
        className: `font-mono text-[13px] tabular-nums ${pct < 0.3 ? 'text-red-300' : 'text-amber-300'}`
      }, "⚡", u.guts), React.createElement("span", {
        className: "mt-0.5 font-mono text-[10px] text-slate-400"
      }, "/", u.maxGuts)));
    }))), isQuickMode(runMode) && specialRuleDifficultyForRun(runMode, difficulty, extremeRun, extremeDifficulty) === ULTIMATE_SETTING.id && (() => {
      const normalRate = quickGrowthRateForRun(runMode, 'Normal', waveResult.turn);
      const effectiveRate = quickGrowthRateForRun(runMode, difficulty, waveResult.turn);
      return React.createElement("div", {
        "data-quick-ultimate-growth": true,
        className: "rounded-lg border border-fuchsia-400/40 bg-purple-950/70 px-2 py-1 text-[9px] font-black text-purple-100"
      }, React.createElement("span", {
        className: "text-amber-300"
      }, "自動成長"), "\u3000通常 +", compactPercent(normalRate), " ", React.createElement("span", {
        className: "text-slate-500"
      }, "→"), " 今回 +", compactPercent(effectiveRate), React.createElement("span", {
        className: "block text-[8px] text-purple-300"
      }, "WAVE ", waveResult.turn, "T / ULTIMATE補正 -", compactPercent(normalRate - effectiveRate)));
    })(), waveResult.pendingUltimateDistanceBreak && React.createElement("div", {
      "data-ultimate-distance-break-warning": true,
      className: "rounded-lg border border-red-400/60 bg-purple-950/80 px-2 py-1 text-[10px] font-black text-red-200"
    }, "⚠ 次WAVEで距離弱体化が発動"), React.createElement("div", {
      className: "flex justify-between items-center border-b border-white/10 pb-0.5"
    }, React.createElement("span", {
      className: "text-slate-400 text-[11px] font-bold uppercase"
    }, "WAVE 与ダメージ"), React.createElement("span", {
      className: "text-red-400 font-mono font-black text-base"
    }, React.createElement(TrainingCountUp, {
      from: 0,
      to: waveResult.totalDamage,
      delay: 250,
      duration: 900,
      format: v => v.toLocaleString()
    }))), waveResult.totalAllDamage != null && React.createElement("div", {
      className: "flex justify-between items-center border-b border-white/10 pb-0.5"
    }, React.createElement("span", {
      className: "text-slate-400 text-[11px] font-bold uppercase"
    }, "全WAVE累計ダメージ"), React.createElement("span", {
      className: "text-orange-400 font-mono font-black text-base"
    }, waveResult.totalAllDamage.toLocaleString())), waveResult.distDamage && React.createElement("div", {
      className: "border-b border-white/10 pb-1.5"
    }, React.createElement("div", {
      className: "text-cyan-400 font-black uppercase tracking-widest mb-1 text-left",
      style: {
        fontSize: '9px'
      }
    }, "距離別ダメージ（味方位置）& 補正値(永続)"), React.createElement("div", {
      className: "grid grid-cols-4 gap-1"
    }, ['零', '近', '中', '遠'].map((lbl, i) => {
      const dmg = waveResult.distDamage[i] || 0;
      const cumDmg = waveResult.totalDistDamage?.[i] || 0;
      const normalGained = (waveResult.normalGainedDistBonus?.[i] || 0) * 100;
      const gained = (waveResult.gainedDistBonus?.[i] || 0) * 100;
      const total = (waveResult.newDistBonus?.[i] || 0) * 100;
      const mon = slots[i];
      const aptPct = (distAptPct[i] || 0) * 100;
      const combinedTotal = total + aptPct;
      return React.createElement("div", {
        key: i,
        className: "bg-black/40 rounded-lg border border-white/5 flex flex-col items-center justify-center",
        style: {
          padding: '4px 2px',
          gap: '2px'
        }
      }, React.createElement("div", {
        className: "flex items-center",
        style: {
          gap: '3px'
        }
      }, React.createElement("div", {
        className: "rounded-full bg-indigo-600/40 border border-indigo-400/50 flex items-center justify-center overflow-hidden shrink-0",
        style: {
          width: '26px',
          height: '26px'
        }
      }, mon ? mon.imgUrl ? React.createElement("img", {
        src: mon.imgUrl,
        alt: "",
        className: "w-full h-full object-contain"
      }) : React.createElement("span", {
        style: {
          fontSize: '13px'
        }
      }, mon.emoji) : React.createElement("span", {
        className: "text-slate-600",
        style: {
          fontSize: '9px'
        }
      }, "-")), React.createElement("div", {
        className: "font-black text-slate-300",
        style: {
          fontSize: '10px'
        }
      }, lbl)), React.createElement("div", {
        className: "font-mono font-black text-red-400 leading-none",
        style: {
          fontSize: '11px'
        }
      }, dmg.toLocaleString()), React.createElement("div", {
        className: "text-orange-300/80 font-mono leading-none",
        style: {
          fontSize: '7px'
        }
      }, "累計", cumDmg.toLocaleString()), React.createElement("div", {
        className: "font-mono font-black text-cyan-300 leading-none",
        style: {
          fontSize: '9px'
        }
      }, "+", total.toFixed(1), "%"), gained > 0 && React.createElement("div", {
        className: "text-emerald-400 font-mono leading-none",
        style: {
          fontSize: '7px'
        }
      }, normalGained !== gained ? `通常 +${normalGained.toFixed(1)} → 実際 +${gained.toFixed(1)}` : `(+${gained.toFixed(1)})`), mon && React.createElement("div", {
        className: "text-indigo-300 font-mono font-black leading-none",
        style: {
          fontSize: '8px'
        }
      }, "適性込合計+", combinedTotal.toFixed(1), "%"));
    }))), waveResult.recoveryDelta != null && React.createElement("div", {
      className: "flex justify-between items-center border-b border-white/10 pb-0.5"
    }, React.createElement("span", {
      className: "text-slate-400 text-[11px] font-bold uppercase"
    }, "自動回復率 補正"), React.createElement("span", {
      className: "flex items-baseline gap-2"
    }, React.createElement("span", {
      className: `font-mono font-black text-base ${waveResult.recoveryDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`
    }, waveResult.baseRecoveryDelta !== waveResult.recoveryDelta && React.createElement(React.Fragment, null, "通常 ", waveResult.baseRecoveryDelta >= 0 ? '+' : '', (waveResult.baseRecoveryDelta * 100).toFixed(1), "% → 実際 "), waveResult.recoveryDelta >= 0 ? '+' : '', (waveResult.recoveryDelta * 100).toFixed(1), "%"), React.createElement("span", {
      className: "text-[8px] text-slate-500 font-mono"
    }, "累計 ", React.createElement("span", {
      className: `${waveResult.totalRecoveryDelta >= 0 ? 'text-emerald-300' : 'text-red-300'}`
    }, waveResult.totalRecoveryDelta >= 0 ? '+' : '', (waveResult.totalRecoveryDelta * 100).toFixed(1), "%")))), !isQuickMode(runMode) && React.createElement(React.Fragment, null, React.createElement("div", {
      className: "flex justify-between items-center border-b border-white/10 pb-0.5"
    }, React.createElement("span", {
      className: "text-slate-400 text-[11px] font-bold uppercase"
    }, "WAVE ボーナス (", waveResult.wave, " WAVE)"), React.createElement("span", {
      className: "text-yellow-400 font-mono font-black text-base"
    }, "x", waveResult.waveMult.toFixed(2))), React.createElement("div", {
      className: "flex justify-between items-center border-b border-white/10 pb-0.5"
    }, React.createElement("span", {
      className: "text-slate-400 text-[11px] font-bold uppercase"
    }, "残りターン数ボーナス (", waveResult.remainingTurns, ")"), React.createElement("span", {
      className: "text-blue-400 font-mono font-black text-base"
    }, "x", waveResult.turnMult.toFixed(2))), React.createElement("div", {
      className: "pt-1 flex flex-col gap-0.5 text-right"
    }, React.createElement("div", {
      className: "text-[9px] text-slate-500 font-bold uppercase italic"
    }, "難易度ボーナス (", extremeRun ? extremeDifficulty : difficulty, "): x", scoreMultiplier), React.createElement("div", {
      className: "flex justify-between items-end"
    }, React.createElement("span", {
      className: "text-indigo-400 text-xs font-black uppercase"
    }, "獲得スコア"), React.createElement("span", {
      className: "text-white font-mono font-black text-xl min-w-0 flex-1 pl-2"
    }, React.createElement(FitNumber, {
      finalText: Number(waveResult.roundScore).toLocaleString(),
      style: {
        textAlign: 'right'
      }
    }, React.createElement(TrainingCountUp, {
      from: 0,
      to: waveResult.roundScore,
      delay: 600,
      duration: 1000,
      format: v => v.toLocaleString()
    }))))), React.createElement("div", {
      className: "pt-1 flex justify-between items-end border-t border-white/20"
    }, React.createElement("span", {
      className: "text-amber-500 text-[11px] font-black uppercase"
    }, "累計スコア"), React.createElement("span", {
      className: "text-amber-400 font-mono font-black text-lg min-w-0 flex-1 pl-2"
    }, React.createElement(FitNumber, {
      finalText: Number(waveResult.totalScore).toLocaleString(),
      style: {
        textAlign: 'right'
      }
    }, React.createElement(TrainingCountUp, {
      from: Math.max(0, waveResult.totalScore - waveResult.roundScore),
      to: waveResult.totalScore,
      delay: 900,
      duration: 1000,
      format: v => v.toLocaleString()
    }))))))), React.createElement("button", {
      onClick: handleNextWave,
      disabled: runFinalizing,
      "aria-busy": runFinalizing,
      className: `w-full max-w-xs py-3 rounded-2xl font-black text-lg uppercase shadow-[0_0_20px_rgba(255,255,255,0.3)] shrink-0 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:self-start${battleTutorialSpotClass('waveNext')} ${runFinalizing ? 'bg-slate-500 text-slate-300 cursor-not-allowed' : 'bg-white text-indigo-900 active:scale-95'}`
    }, runFinalizing ? '処理中…' : React.createElement(React.Fragment, null, "次へ進む ", React.createElement(ChevronRight, {
      className: "inline",
      size: 20
    }))))
  );
}
function RewardPickScreen({
  atk,
  battleTutorialSpotClass,
  def,
  difficulty,
  effect,
  extremeDifficulty,
  extremeRun,
  guts,
  handleTraining,
  maxGuts,
  maxHp,
  phasePlan,
  runMode,
  setTrainingPicks,
  slots,
  tacticsUnits,
  trainingPicks,
  waveResult
}) {
  const specialRule = specialRuleDifficultyForRun(runMode, difficulty, extremeRun, extremeDifficulty);
  const tacticsMode = Array.isArray(tacticsUnits);
  const trainableSlots = tacticsMode ? tacticsUnits.map((unit, index) => unit && !unit.downed ? index : -1).filter(index => index >= 0) : [];
  const downedSlots = tacticsMode ? tacticsUnits.map((unit, index) => unit && unit.downed ? index : -1).filter(index => index >= 0) : [];
  const picksOf = slotIdx => trainingPicks.filter(entry => entry && entry.slot === slotIdx).map(entry => entry.id);
  const pendingSlot = tacticsMode ? trainableSlots.find(index => picksOf(index).length < TRAINING_PICK_COUNT) : undefined;
  const currentSlot = tacticsMode ? pendingSlot !== undefined ? pendingSlot : trainableSlots.length ? trainableSlots[trainableSlots.length - 1] : null : null;
  const pickable = !tacticsMode || pendingSlot !== undefined;
  const currentUnit = currentSlot != null ? tacticsUnits[currentSlot] : null;
  const currentName = currentSlot != null ? slots?.[currentSlot]?.masuName || slots?.[currentSlot]?.name || `${currentSlot + 1}番目のモンスター` : '';
  const activePicks = tacticsMode ? currentSlot != null ? picksOf(currentSlot) : [] : trainingPicks;
  const baseStats = currentUnit ? {
    atk: currentUnit.atk,
    def: currentUnit.def,
    hp: currentUnit.baseMaxHp,
    guts: currentUnit.baseMaxGuts
  } : {
    atk,
    def,
    hp: maxHp,
    guts: maxGuts
  };
  const current = resolveTrainingStats(baseStats, activePicks, waveResult?.turn, specialRule, runMode);
  const remaining = TRAINING_PICK_COUNT - activePicks.length;
  const ready = tacticsMode ? trainableSlots.length > 0 && trainableSlots.every(index => picksOf(index).length === TRAINING_PICK_COUNT) : trainingPicks.length === TRAINING_PICK_COUNT;
  const doneSlots = tacticsMode ? trainableSlots.filter(index => picksOf(index).length === TRAINING_PICK_COUNT).length : 0;
  const STYLES = {
    hp: {
      icon: React.createElement(Heart, {
        size: 18
      }),
      tint: 'text-pink-300',
      bar: 'bg-pink-400'
    },
    atk: {
      icon: React.createElement(Sword, {
        size: 18
      }),
      tint: 'text-red-300',
      bar: 'bg-red-400'
    },
    def: {
      icon: React.createElement(ShieldCheck, {
        size: 18
      }),
      tint: 'text-emerald-300',
      bar: 'bg-emerald-400'
    },
    guts: {
      icon: React.createElement(Sparkles, {
        size: 18
      }),
      tint: 'text-amber-300',
      bar: 'bg-amber-400'
    }
  };
  const trainingOptions = trainingOptionsFor(runMode);
  const optionById = id => trainingOptions.find(option => option.id === id);
  const unitName = slotIdx => slots?.[slotIdx]?.masuName || slots?.[slotIdx]?.name || `${slotIdx + 1}番目のモンスター`;
  const trainingFace = slotIdx => {
    const mon = slots?.[slotIdx];
    if (!mon) return React.createElement("span", {
      className: "text-lg"
    }, "？");
    return mon.imgUrl ? React.createElement(DyedMonsterImage, {
      baseId: mon.id,
      src: mon.imgUrl,
      alt: "",
      masuColors: mon.colors,
      className: "h-full w-full object-contain"
    }) : React.createElement("span", {
      className: "text-xl"
    }, mon.emoji);
  };
  const removePick = index => setTrainingPicks(prev => {
    if (!tacticsMode) return prev.filter((_, i) => i !== index);
    let seen = -1;
    return prev.filter(entry => {
      if (!entry || entry.slot !== currentSlot) return true;
      seen += 1;
      return seen !== index;
    });
  });
  return (React.createElement("div", {
      style: {
        position: "absolute",
        inset: 0,
        zIndex: 30000,
        '--ph': '251,191,36'
      },
      className: "mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center p-3 overflow-hidden",
      "data-screen": "training"
    }, React.createElement("div", {
      className: "shrink-0 w-full max-w-sm",
      style: {
        paddingTop: '.25rem'
      }
    }, waveResult?.wave > 0 && React.createElement("div", {
      className: "mb-1 flex justify-center"
    }, React.createElement("span", {
      className: "mh-ph-plate"
    }, "WAVE ", waveResult.wave, " CLEAR")), React.createElement("div", {
      className: "mh-ph-heading"
    }, React.createElement(Trophy, {
      className: "text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,.7)]",
      size: 22
    }), React.createElement("h2", {
      className: "mh-ph-title text-2xl font-black italic uppercase tracking-tighter leading-none"
    }, "トレーニング")), phasePlan && React.createElement(PhaseSteps, {
      plan: phasePlan,
      current: "training",
      nextWave: waveResult?.wave > 0 ? waveResult.wave + 1 : null,
      className: "mt-1.5"
    }), tacticsMode ? React.createElement("div", {
      "data-tactics-training-target": true,
      className: "mt-2 w-full"
    }, pickable && currentSlot != null ? React.createElement("div", {
      key: currentSlot,
      className: "mh-phase-pop mh-ph-panel flex items-center gap-3 px-3 py-2 text-left"
    }, React.createElement("span", {
      className: "mh-ph-medal relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black/40"
    }, trainingFace(currentSlot)), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, React.createElement("span", {
      className: "rounded-full bg-amber-400 px-2 py-px text-[9px] font-black text-slate-900"
    }, "いま強化するモンスター"), React.createElement("span", {
      className: "text-[9px] font-black text-slate-400"
    }, RANGE_LABELS[currentSlot], "距離")), React.createElement("div", {
      className: "mt-0.5 line-clamp-2 text-[17px] max-[359px]:text-[15px] font-black leading-tight text-white",
      style: JA_LABEL_STYLE
    }, jaWrap(`${currentName || '全員'}のトレーニング`))), React.createElement("div", {
      className: "shrink-0 text-center font-mono leading-none"
    }, React.createElement("span", {
      className: "block text-[8px] font-black text-slate-400"
    }, "選んだ数"), React.createElement("b", {
      className: "text-[20px] text-amber-300"
    }, activePicks.length), React.createElement("span", {
      className: "text-[11px] text-slate-500"
    }, "/", TRAINING_PICK_COUNT))) : React.createElement("div", {
      className: "mh-ph-panel px-3 py-2 text-center text-[12px] font-black text-emerald-300"
    }, "全員ぶん決まりました。「決定する」を押してください")) : React.createElement("div", {
      className: "mh-phase-tall mt-1.5 text-center text-[10px] font-black text-slate-300"
    }, "4種類から2つ選ぶ"), React.createElement("div", {
      className: "mt-1 flex items-center justify-center gap-1.5"
    }, Array.from({
      length: TRAINING_PICK_COUNT
    }).map((_, i) => {
      const picked = optionById(activePicks[i]);
      const st = picked ? STYLES[picked.id] || STYLES.hp : null;
      if (!picked) return React.createElement("span", {
        key: i,
        className: "mh-ph-step-todo flex min-w-0 items-center gap-1 rounded-full border-dashed px-2 py-1 text-[10px] font-black",
        style: {
          maxWidth: '42%'
        }
      }, React.createElement("span", {
        className: "shrink-0 text-[9px] text-slate-400"
      }, i + 1, "回目"), React.createElement("span", null, "―"));
      return React.createElement("button", {
        key: `${i}-${picked.id}`,
        type: "button",
        disabled: !!effect,
        onClick: () => removePick(i),
        "aria-label": `${i + 1}回目の${picked.name}を取り消す`,
        "data-ph-kind": picked.id,
        "data-ph-on": "",
        className: "mh-phase-pop mh-ph-frame flex min-w-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-black text-white active:scale-95 disabled:opacity-40",
        style: {
          maxWidth: '42%'
        }
      }, React.createElement("i", {
        "aria-hidden": "true",
        className: "mh-ph-ring"
      }), React.createElement("span", {
        className: "shrink-0 text-[9px] text-slate-300"
      }, i + 1, "回目"), React.createElement("span", {
        className: `shrink-0 ${st.tint}`
      }, cardIconNode(st.icon)), React.createElement("span", {
        className: "truncate"
      }, picked.name), React.createElement("span", {
        "aria-hidden": "true",
        className: "shrink-0 text-[10px] text-slate-300"
      }, "×"));
    }), React.createElement("span", {
      className: "shrink-0 text-[11px] font-black font-mono text-[#f3d27a]"
    }, activePicks.length, " / ", TRAINING_PICK_COUNT)), tacticsMode && React.createElement("div", {
      "data-tactics-training-progress": `${doneSlots}/${trainableSlots.length}`,
      className: "mt-2 flex flex-col items-center gap-1 text-center"
    }, React.createElement("span", {
      className: "text-[10px] font-black text-indigo-300"
    }, doneSlots, " / ", trainableSlots.length, " 体ぶん決定ずみ"), trainableSlots.length > 1 && React.createElement("div", {
      className: "flex flex-wrap items-stretch justify-center gap-1.5"
    }, trainableSlots.map(slotIdx => {
      const count = picksOf(slotIdx).length;
      const done = count >= TRAINING_PICK_COUNT;
      const active = slotIdx === currentSlot && pickable;
      return React.createElement("span", {
        key: slotIdx,
        className: `relative flex w-[62px] flex-col items-center rounded-xl border px-1 py-1 ${active ? 'mh-ph-step-now' : done ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200' : 'mh-ph-step-todo'}`
      }, active && React.createElement("span", {
        "aria-hidden": "true",
        className: "absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] leading-none text-amber-300"
      }, "▼"), React.createElement("span", {
        className: "flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-black/40"
      }, trainingFace(slotIdx)), React.createElement("span", {
        className: "mt-0.5 w-full truncate text-[9px] font-black leading-tight text-white"
      }, unitName(slotIdx)), React.createElement("span", {
        className: "shrink-0 font-mono text-[9px] font-black leading-tight"
      }, done ? '✓ 済' : `${count}/${TRAINING_PICK_COUNT}`));
    }))), extremeRuleNumber(specialRule, 'awakeningZeroTurns') != null && (() => {
      const turns = waveResult?.turn || 0;
      const gainRate = trainingGainRate(turns, specialRule);
      return React.createElement("div", {
        "data-ultimate-training-status": specialRule,
        className: "mt-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-center text-[9px] font-black text-purple-100"
      }, React.createElement("span", {
        className: "text-amber-300"
      }, specialRule, "補正"), "\u3000今回", turns, "T → 強化量 ", compactPercent(gainRate), "（-", compactPercent(1 - gainRate), "）");
    })(), specialRule === 'NIGHTMARE' && React.createElement("div", {
      "data-nightmare-training-status": true,
      className: "mt-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-center text-[9px] font-black text-purple-100"
    }, React.createElement("span", {
      className: "text-amber-300"
    }, "NIGHTMARE補正"), "\u3000強化量 ", specialRulePercent(extremeSpecialRule(specialRule, 'waveEnhancement')))), React.createElement("div", {
      className: `${tacticsMode ? 'mh-phase-mid' : 'mh-phase-tall'} shrink-0 w-full max-w-sm mt-2 text-left`
    }, React.createElement(AssistantBubble, {
      scene: "rewardPick",
      compact: true
    })), (!tacticsMode || currentUnit) && React.createElement("div", {
      className: "mh-phase-tall mh-ph-panel shrink-0 w-full max-w-sm px-2 py-1.5 mt-2",
      "data-training-status": true
    }, React.createElement("div", {
      className: "mh-ph-panel-label text-[8px] font-black text-left mb-1"
    }, tacticsMode && currentName ? `${currentName}の` : '', "現在のステータス", activePicks.length > 0 && React.createElement("span", {
      className: "text-amber-300"
    }, "（選択中の変化）")), React.createElement("div", {
      className: "grid grid-cols-4 gap-1"
    }, trainingOptions.map(option => {
      const st = STYLES[option.id] || STYLES.hp;
      const beforeAll = baseStats[option.stat];
      const afterAll = current[option.stat];
      const diff = afterAll - beforeAll;
      return React.createElement("div", {
        key: option.id,
        className: "mh-ph-cell rounded-lg px-1 py-1 text-center"
      }, React.createElement("span", {
        className: "block text-[8px] font-black text-slate-400 leading-none"
      }, option.statLabel), React.createElement("span", {
        className: `block text-[13px] font-black font-mono leading-tight ${diff > 0 ? st.tint : 'text-slate-300'}`
      }, afterAll), React.createElement("span", {
        className: `block text-[8px] font-black font-mono leading-none ${diff > 0 ? 'text-emerald-400' : 'text-slate-700'}`
      }, diff > 0 ? `+${diff}` : '±0'));
    }))), React.createElement("div", {
      className: `mh-phase-cards w-full max-w-sm mt-2 grid grid-cols-2 grid-rows-2 gap-2 flex-1 min-h-0 overflow-y-auto mh-scroll${battleTutorialSpotClass('rewards')}`
    }, trainingOptions.map((option, optionIndex) => {
      const count = activePicks.filter(id => id === option.id).length;
      const st = STYLES[option.id] || STYLES.hp;
      const before = current[option.stat];
      const after = resolveTrainingStep(current, option.id, waveResult?.turn, specialRule, runMode)[option.stat];
      const full = remaining <= 0;
      return React.createElement("button", {
        key: option.id,
        type: "button",
        disabled: full || !!effect || !pickable,
        onClick: () => setTrainingPicks(prev => {
          if (!tacticsMode) return prev.length >= TRAINING_PICK_COUNT ? prev : [...prev, option.id];
          if (!pickable || currentSlot == null) return prev;
          if (prev.filter(entry => entry && entry.slot === currentSlot).length >= TRAINING_PICK_COUNT) return prev;
          return [...prev, {
            slot: currentSlot,
            id: option.id
          }];
        }),
        "aria-label": `${option.name} ${option.effect}${count > 0 ? ` 選択中${count}回` : ''}`,
        "data-ph-kind": option.id,
        "data-ph-on": count > 0 ? '' : undefined,
        className: "mh-phase-card mh-phase-enter mh-ph-frame relative min-h-[112px] overflow-hidden rounded-2xl border-2 p-2.5 flex flex-col items-stretch gap-1.5 text-left transition-all active:scale-95 disabled:opacity-40",
        style: {
          '--i': optionIndex
        }
      }, React.createElement("i", {
        "aria-hidden": "true",
        className: "mh-ph-ring"
      }), React.createElement("span", {
        "aria-hidden": "true",
        className: "mh-ph-sparkle"
      }), count > 0 && React.createElement("span", {
        "aria-hidden": "true",
        className: "mh-ph-shine"
      }), React.createElement("span", {
        className: "relative flex items-center gap-2"
      }, React.createElement("span", {
        className: `mh-phase-card-icon mh-ph-medal shrink-0 flex h-9 w-9 items-center justify-center rounded-xl ${st.tint}`
      }, cardIconNode(st.icon)), React.createElement("span", {
        className: "min-w-0"
      }, React.createElement("b", {
        className: "mh-phase-card-name block text-[14px] font-black text-white leading-tight"
      }, option.name), React.createElement("span", {
        className: `block text-[10px] font-black ${st.tint} leading-tight`
      }, option.effect, (extremeRuleNumber(specialRule, 'awakeningZeroTurns') != null || extremeRuleNumber(specialRule, 'waveEnhancement') != null) && (() => {
        const normalAfter = resolveTrainingStep(current, option.id, waveResult?.turn, null, runMode)[option.stat];
        const effectiveAfter = resolveTrainingStep(current, option.id, waveResult?.turn, specialRule, runMode)[option.stat];
        const normalGain = normalAfter - current[option.stat],
          effectiveGain = effectiveAfter - current[option.stat];
        return React.createElement("span", {
          className: "block text-purple-200"
        }, "通常 +", normalGain, " → 実際 +", effectiveGain);
      })()))), React.createElement("span", {
        className: "relative flex flex-1 items-center justify-center font-mono font-black leading-none"
      }, React.createElement("span", {
        className: `mh-phase-gain ${after > before ? st.tint : 'text-slate-500'}`,
        style: after > before ? {
          textShadow: '0 0 14px rgba(var(--mh-rc),.75), 0 2px 0 rgba(0,0,0,.7)'
        } : undefined
      }, "+", Math.max(0, after - before))), React.createElement("span", {
        className: "mh-ph-cell relative w-full rounded-lg px-1.5 py-1 font-mono leading-tight"
      }, React.createElement("span", {
        className: "flex items-baseline justify-between gap-1"
      }, React.createElement("span", {
        className: "mh-phase-stat-label text-[8px] text-slate-500 font-black"
      }, option.statLabel), React.createElement("span", {
        className: "mh-phase-card-nums whitespace-nowrap text-[11px] font-black text-slate-300"
      }, before, " ", React.createElement("span", {
        className: "text-slate-600"
      }, "→"), " ", React.createElement("b", {
        className: st.tint
      }, after))), React.createElement("span", {
        className: "mh-phase-bar mt-1 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
      }, React.createElement("span", {
        className: "h-full bg-slate-500",
        style: {
          width: `${after > 0 ? Math.max(0, Math.min(100, before / after * 100)) : 0}%`
        }
      }), React.createElement("span", {
        className: `h-full ${st.bar}`,
        style: {
          width: `${after > 0 ? Math.max(0, Math.min(100, (after - before) / after * 100)) : 0}%`
        }
      }))), count > 0 && React.createElement("span", {
        key: `count-${count}`,
        className: "mh-phase-pop mh-phase-count mh-ph-gem absolute top-1.5 right-1.5 h-7 w-8 text-[11px]"
      }, "×", count));
    })), tacticsMode && downedSlots.length > 0 && React.createElement("div", {
      "data-tactics-training-revive": true,
      className: "shrink-0 w-full max-w-sm mt-2 space-y-1"
    }, downedSlots.map(slotIdx => React.createElement("button", {
      key: slotIdx,
      type: "button",
      disabled: !!effect,
      onClick: () => {
        setTrainingPicks([]);
        handleTraining({
          revive: slotIdx
        });
      },
      "data-ph-kind": "revive",
      className: "mh-ph-frame w-full min-h-[44px] rounded-2xl border-2 px-3 text-left font-black text-emerald-200 active:scale-95 disabled:opacity-40"
    }, React.createElement("span", {
      className: "block text-[12px] leading-tight"
    }, slots?.[slotIdx]?.masuName || slots?.[slotIdx]?.name || `${slotIdx + 1}番目のモンスター`, "を起こす", React.createElement("span", {
      className: "text-[9px] font-black text-emerald-400/90"
    }, "\u3000このWAVEの強化はなし"))))), React.createElement("div", {
      className: "shrink-0 w-full max-w-sm mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-2",
      style: {
        paddingBottom: 'calc(.25rem + env(safe-area-inset-bottom))'
      }
    }, React.createElement("button", {
      type: "button",
      disabled: trainingPicks.length === 0 || !!effect,
      onClick: () => setTrainingPicks([]),
      className: "mh-ph-btn min-h-[52px] px-4 rounded-2xl font-black text-[11px] active:scale-95 disabled:opacity-30"
    }, "選び直す"), React.createElement("button", {
      type: "button",
      disabled: !ready || !!effect,
      onClick: () => {
        const picks = trainingPicks;
        setTrainingPicks([]);
        handleTraining(picks);
      },
      className: `min-h-[52px] rounded-2xl font-black text-base uppercase active:scale-95 transition-all ${ready && !effect ? 'mh-phase-ready mh-ph-btn-gold' : 'mh-ph-btn-off'}`
    }, ready ? '決定する' : `あと${remaining}つ選ぶ`)))
  );
}
function RankingFailedNote() {
  return React.createElement("div", {
    className: "w-full max-w-xs mx-auto mt-3 rounded-2xl border border-amber-300/60 bg-amber-950/40 px-3 py-2 text-left"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-amber-200"
  }, "全国ランキングへ送れませんでした"), React.createElement("div", {
    className: "mt-0.5 text-[10px] leading-relaxed text-amber-100/80"
  }, "記録は端末に残してあります。次にトップ画面へ戻ったとき、自動でもう1度送ります。 自己ベストや報酬はいつもどおり反映されています。"));
}
function ChampionScreen({
  autoRepeat,
  finalRewardSummary,
  masuRegisterButtonNode,
  openSpeciesChallengeSelection,
  resultActionPending,
  resultProcessing,
  returnToHome,
  runHighlights,
  runMode,
  runResultActionOnce,
  score,
  setAutoBattleEnabled,
  setAutoRepeatEnabled,
  setChampionPresentationComplete,
  speciesChallengeBattleRun,
  speciesChallengeClearCardNode,
  speciesChallengeFromDebugRef,
  speciesChallengeSaveRunRef,
  speciesChallengeBattleRunRef
}) {
  return React.createElement("div", {
    "data-champion-screen": true,
    className: "fixed inset-0 flex flex-col items-center p-6 text-center [@media(orientation:landscape)_and_(max-height:520px)]:grid [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-2 [@media(orientation:landscape)_and_(max-height:520px)]:grid-rows-[1fr_auto_auto_auto_auto] [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-4 [@media(orientation:landscape)_and_(max-height:520px)]:justify-items-center [@media(orientation:landscape)_and_(max-height:520px)]:content-stretch",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(24px, env(safe-area-inset-top))',
      paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
      zIndex: 80000,
      background: 'linear-gradient(to bottom right,#fbbf24,#78350f)'
    }
  }, React.createElement(EndConfetti, null), React.createElement("div", {
    className: "relative z-10 shrink-0 w-full flex flex-col items-center [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:self-center"
  }, React.createElement(Crown, {
    size: 64,
    className: "mh-end-crown text-white animate-bounce mb-3 [@media(max-height:700px)]:h-10 [@media(max-height:700px)]:w-10 [@media(max-height:700px)]:mb-1"
  }), React.createElement("h1", {
    className: "mh-end-title text-3xl font-black italic text-white uppercase [@media(max-height:700px)]:text-2xl"
  }, "CHAMPION"), !isQuickMode(runMode) && React.createElement("div", {
    className: "mh-end-score w-full max-w-xs bg-black/40 border border-white/20 rounded-3xl p-6 mb-3 mt-3 shadow-2xl [@media(max-height:700px)]:p-2 [@media(max-height:700px)]:my-1.5 [@media(max-height:700px)]:rounded-2xl"
  }, React.createElement("div", {
    className: "text-5xl font-mono font-black text-white [@media(max-height:700px)]:text-3xl"
  }, React.createElement(FitNumber, {
    finalText: Number(score).toLocaleString()
  }, React.createElement(TrainingCountUp, {
    from: 0,
    to: score,
    delay: 500,
    duration: 1400,
    format: v => v.toLocaleString()
  }))))), React.createElement("div", {
    "data-champion-rewards": true,
    className: "relative z-10 flex-1 min-h-0 w-full flex flex-col items-center overflow-y-auto mh-scroll [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-span-5 [@media(orientation:landscape)_and_(max-height:520px)]:h-full"
  }, React.createElement("div", {
    className: "m-auto w-full flex flex-col items-center"
  }, masuRegisterButtonNode(), speciesChallengeClearCardNode(), finalRewardSummary && React.createElement(RewardSummaryCard, {
    key: resultProcessing ? 'locked' : 'ready',
    summary: finalRewardSummary,
    onPresentationComplete: resultProcessing ? undefined : () => setChampionPresentationComplete(true)
  }), runHighlights.rankingFailed && React.createElement(RankingFailedNote, null))), React.createElement("div", {
    "data-champion-bubble": true,
    className: "relative z-10 w-full max-w-xs mx-auto mt-2 shrink-0 text-left [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1"
  }, React.createElement(AssistantBubble, {
    scene: "resultWin",
    condition: runHighlights.firstWin ? 'firstWin' : runHighlights.newRecord ? 'newRecord' : runHighlights.firstClear ? 'firstClear' : null,
    compact: true
  })), isQuickMode(runMode) && autoRepeat && React.createElement("div", {
    className: "grid grid-cols-2 gap-2 w-full max-w-xs mt-2 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1"
  }, React.createElement("button", {
    onClick: () => setAutoRepeatEnabled(false),
    className: "min-h-[40px] rounded-xl bg-fuchsia-950/70 border border-fuchsia-300 text-fuchsia-100 text-xs font-black"
  }, "∞周回 OFF"), React.createElement("button", {
    onClick: () => setAutoBattleEnabled(false),
    className: "min-h-[40px] rounded-xl bg-slate-900/70 border border-white/30 text-white text-xs font-black"
  }, "AUTO OFF")), speciesChallengeBattleRun && React.createElement("button", {
    "data-species-champion-back": true,
    onClick: () => {
      const keepSaving = speciesChallengeSaveRunRef.current;
      const keepDebug = speciesChallengeFromDebugRef.current;
      const keepMode = speciesChallengeRunMode(speciesChallengeBattleRunRef.current);
      runResultActionOnce(() => {
        returnToHome();
        openSpeciesChallengeSelection({
          saveProgress: keepSaving,
          fromDebug: keepDebug,
          mode: keepMode
        });
      });
    },
    disabled: resultActionPending,
    className: "mhg-plate thin w-full max-w-xs shrink-0 mt-2 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1"
  }, React.createElement("span", null, "種族チャレンジ選択へ戻る")), React.createElement("button", {
    type: "button",
    "data-result-home": true,
    onClick: () => runResultActionOnce(returnToHome),
    disabled: resultActionPending,
    "aria-busy": resultActionPending,
    className: "mhg-plate w-full max-w-xs shrink-0 mt-2 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1"
  }, React.createElement("span", null, resultActionPending ? '処理中…' : 'HOMEへ')));
}
function GameOverScreen({
  finalRewardSummary,
  handleRetry,
  masuRegisterButtonNode,
  resultActionPending,
  returnToHome,
  runHighlights,
  runMode,
  runResultActionOnce,
  score
}) {
  React.useEffect(() => {
    if (typeof battleFxRenewUiSe === 'function') battleFxRenewUiSe('lose');
  }, []);
  return React.createElement("div", {
    className: "mh-game-over-screen fixed inset-0 flex flex-col items-center text-center",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 80000,
      backgroundColor: 'rgba(0,0,0,0.97)'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-end-vignette"
  }), React.createElement("div", {
    className: "mh-game-over-head relative z-10 shrink-0 flex flex-col items-center"
  }, React.createElement(Skull, {
    size: 48,
    className: "mh-end-skull text-red-700 mb-3"
  }), React.createElement("h2", {
    className: "mh-end-title text-2xl font-black italic text-white uppercase"
  }, "敗 北"), !isQuickMode(runMode) && React.createElement("div", {
    className: "mh-end-score bg-white/5 border border-white/10 rounded-2xl p-4 mb-3 mt-3 w-full max-w-xs"
  }, React.createElement("div", {
    className: "text-3xl font-mono font-black text-white"
  }, React.createElement(FitNumber, {
    finalText: Number(score).toLocaleString()
  }, React.createElement(TrainingCountUp, {
    from: 0,
    to: score,
    delay: 500,
    duration: 1000,
    format: v => v.toLocaleString()
  }))))), React.createElement("div", {
    className: "flex-1 min-h-0 w-full flex flex-col items-center overflow-y-auto mh-scroll"
  }, React.createElement("div", {
    className: "m-auto w-full flex flex-col items-center"
  }, masuRegisterButtonNode(), finalRewardSummary && React.createElement(RewardSummaryCard, {
    summary: finalRewardSummary
  }), runHighlights.rankingFailed && React.createElement(RankingFailedNote, null), React.createElement("div", {
    className: "w-full max-w-xs mx-auto mt-3 text-left"
  }, React.createElement(AssistantBubble, {
    scene: "resultLose",
    condition: runHighlights.firstLose ? 'firstLose' : null,
    compact: true
  })))), React.createElement("div", {
    className: "mh-game-over-actions flex flex-col gap-3 w-full max-w-xs shrink-0 mt-2"
  }, React.createElement("button", {
    type: "button",
    "data-result-retry": true,
    onClick: () => runResultActionOnce(handleRetry),
    disabled: resultActionPending,
    className: "mhg-plate w-full"
  }, React.createElement("span", null, resultActionPending ? '処理中…' : '再挑戦')), React.createElement("button", {
    type: "button",
    "data-result-home": true,
    onClick: () => runResultActionOnce(returnToHome),
    disabled: resultActionPending,
    className: "mhg-plate thin w-full"
  }, React.createElement("span", null, "HOMEへ"))));
}
function GaveUpScreen({
  finalRewardSummary,
  handleRetry,
  masuRegisterButtonNode,
  resultActionPending,
  returnToHome,
  runMode,
  runResultActionOnce,
  score
}) {
  React.useEffect(() => {
    if (typeof battleFxRenewUiSe === 'function') battleFxRenewUiSe('lose');
  }, []);
  return React.createElement("div", {
    className: "mh-game-over-screen fixed inset-0 flex flex-col items-center text-center",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 80000,
      backgroundColor: 'rgba(0,0,0,0.97)'
    }
  }, React.createElement("div", {
    className: "mh-game-over-head shrink-0 flex flex-col items-center"
  }, React.createElement(Flag, {
    size: 48,
    className: "mh-end-flag text-slate-400 mb-3"
  }), React.createElement("h2", {
    className: "mh-end-title text-2xl font-black italic text-white uppercase"
  }, "リタイア"), !isQuickMode(runMode) && React.createElement("div", {
    className: "mh-end-score bg-white/5 border border-white/10 rounded-2xl p-4 mb-3 mt-3 w-full max-w-xs"
  }, React.createElement("div", {
    className: "text-3xl font-mono font-black text-white"
  }, React.createElement(FitNumber, {
    finalText: Number(score).toLocaleString()
  }, React.createElement(TrainingCountUp, {
    from: 0,
    to: score,
    delay: 500,
    duration: 1000,
    format: v => v.toLocaleString()
  }))))), React.createElement("div", {
    className: "flex-1 min-h-0 w-full flex flex-col items-center overflow-y-auto mh-scroll"
  }, React.createElement("div", {
    className: "m-auto w-full flex flex-col items-center"
  }, masuRegisterButtonNode(), finalRewardSummary && React.createElement(RewardSummaryCard, {
    summary: finalRewardSummary
  }), React.createElement("div", {
    className: "w-full max-w-xs mx-auto mt-3 text-left"
  }, React.createElement(AssistantBubble, {
    scene: "resultRetire",
    compact: true
  })))), React.createElement("div", {
    className: "mh-game-over-actions flex flex-col gap-3 w-full max-w-xs shrink-0 mt-2"
  }, React.createElement("button", {
    type: "button",
    "data-result-retry": true,
    onClick: () => runResultActionOnce(handleRetry),
    disabled: resultActionPending,
    className: "mhg-plate w-full"
  }, React.createElement("span", null, resultActionPending ? '処理中…' : '再挑戦')), React.createElement("button", {
    type: "button",
    "data-result-home": true,
    onClick: () => runResultActionOnce(returnToHome),
    disabled: resultActionPending,
    className: "mhg-plate thin w-full"
  }, React.createElement("span", null, "HOMEへ"))));
}
function MasuRegisterModal({
  mainHero,
  masuNameInput,
  registerMasuMon,
  setMasuNameInput,
  setShowMasuRegisterModal
}) {
  return React.createElement("div", {
    className: "fixed inset-0 flex items-center justify-center p-6",
    style: {
      position: 'fixed',
      inset: 0,
      paddingTop: 'max(24px, env(safe-area-inset-top))',
      paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
      backgroundColor: 'rgba(0,0,0,0.92)',
      zIndex: 90000
    }
  }, React.createElement("div", {
    className: "bg-slate-900 border-2 border-pink-500 rounded-3xl p-6 w-full max-w-sm flex flex-col gap-4 shadow-2xl"
  }, React.createElement("div", {
    className: "text-center"
  }, React.createElement("div", {
    className: "text-4xl mb-2"
  }, "🐾"), React.createElement("h3", {
    className: "text-lg font-black text-white"
  }, "マスモンとして登録"), React.createElement("div", {
    className: "text-[10px] text-slate-400 mt-1"
  }, "名前を付けて保存すると、今回得た絆レベル・強化ポイントが引き継がれます。同じ種でも違う名前で複数登録できます。")), React.createElement("input", {
    type: "text",
    value: masuNameInput,
    onChange: e => setMasuNameInput(e.target.value.slice(0, 12)),
    placeholder: mainHero?.name || '名前',
    maxLength: 12,
    className: "w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white text-center font-black focus:outline-none focus:border-pink-400"
  }), React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("button", {
    onClick: () => setShowMasuRegisterModal(false),
    className: "w-2/5 bg-slate-800 text-slate-400 py-3 rounded-2xl font-black text-xs uppercase active:scale-95"
  }, "キャンセル"), React.createElement("button", {
    onClick: () => {
      registerMasuMon(masuNameInput);
      setShowMasuRegisterModal(false);
    },
    className: "w-3/5 bg-pink-600 text-white py-3 rounded-2xl font-black text-xs uppercase shadow-lg active:scale-95"
  }, "登録する"))));
}
