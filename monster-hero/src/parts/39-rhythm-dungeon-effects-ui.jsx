// ビートダンジョン・無限回廊の効き目の見た目(2026-12-17)。計算は 39-rhythm-dungeon-effects.jsx・数字は変えない
//   ・結果の画面の札(この階の点数の内わけ・階を越えたときのライフの戻り)
//   ・演奏の中の札(回復・盾・不屈が働いたとき)

// 結果の画面の札(ダンジョン・無限回廊)。「BEST SCORE」の行の代わりに出す。healedInPlay … 演奏の中で戻ったライフ(実際の単位)
// bare … 装備・強化を除いた点(いつもの BEST に残る点・2026-12-19)。bareNew … それで BEST を越えた。bareOff … 数えない階のわけ
const RHYTHM_DUNGEON_BARE_OFF_TEXT = Object.freeze({ onehand: '「片手だけ」の階はいつものベストに残りません', buddy: '助手と叩いた階はいつものベストに残りません', assist: 'アシストモードはいつものベストに残りません' });
function RhythmDungeonResultScore({ info, healedInPlay = 0, bare = null, bareNew = false, bareOff = '' }) {
  if (!info) return null;
  const healed = Math.max(0, Math.round(Number(healedInPlay) || 0));
  let lifeText = '';
  if (!info.cleared) lifeText = '';
  else if (info.noHeal) lifeText = '呪いでこの階はライフが戻りません';
  else if (info.full) lifeText = '完璧の加護でライフが満タンに';
  else if (info.heal > 0) lifeText = `階を越えるとライフ +${info.heal}`;
  return (
    <div data-rhythm-dungeon-result-score data-floor-score={info.total} data-raw={info.raw} className="mt-1 border-t border-white/10 pt-1 text-[11px] font-black">
      <div className="flex items-baseline justify-between gap-2">
        <span className="tracking-wider text-amber-200">{info.endless ? '無限回廊' : 'ダンジョン'} {info.floor}階の点数</span>
        <b data-rhythm-dungeon-floor-score className="tabular-nums text-amber-100">{info.total.toLocaleString()}</b>
      </div>
      {info.parts.length > 0 && (
        <p data-rhythm-dungeon-score-parts className="mt-0.5 flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] font-bold leading-snug text-slate-300">
          <span>演奏 {info.raw.toLocaleString()}</span>
          {info.parts.map((p) => <span key={p.id} data-rhythm-dungeon-score-part={p.id} className="whitespace-nowrap text-amber-200/90">{p.label} {rhythmDungeonRateText(p.rate)}</span>)}
        </p>
      )}
      {bare && Number.isFinite(Number(bare.score)) && (
        <div data-rhythm-dungeon-bare data-bare-score={bare.score} data-bare-new={bareNew ? '1' : '0'} className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 text-[10px] font-bold text-sky-100">
          <span className="whitespace-nowrap">装備・強化なしの点</span>
          <span className="ml-auto flex shrink-0 items-baseline gap-1">
            {bareNew && <b data-rhythm-dungeon-bare-new className="rounded-full bg-amber-400 px-1.5 py-px text-[9px] font-black leading-none text-slate-950">BEST 更新</b>}
            <b className="tabular-nums text-[11px] text-sky-50">{Math.max(0, Math.floor(Number(bare.score))).toLocaleString()}</b>
          </span>
        </div>
      )}
      {!bare && RHYTHM_DUNGEON_BARE_OFF_TEXT[bareOff] && <p data-rhythm-dungeon-bare-off={bareOff} className="mt-0.5 text-[10px] font-bold text-slate-400">{RHYTHM_DUNGEON_BARE_OFF_TEXT[bareOff]}</p>}
      {(lifeText || healed > 0 || info.slain) && (
        <p data-rhythm-dungeon-result-life className="mt-0.5 flex flex-wrap gap-x-2 text-[10px] font-bold leading-snug text-emerald-200">
          {healed > 0 && <span data-rhythm-dungeon-healed-in-play>演奏の中でライフ +{healed}</span>}
          {lifeText && <span data-rhythm-dungeon-floor-heal>{lifeText}</span>}
          {info.slain && <span className="text-rose-200">番人を撃破！</span>}
        </p>
      )}
    </div>
  );
}

// 札を出す(DOM を直に書きかえる。演奏の描き直しを増やさない)。el … RhythmDungeonLifePop の箱
const rhythmDungeonShowPop = (el, text, tone = 'heal') => {
  if (!el || !text) return;
  try {
    el.textContent = text;
    el.setAttribute('data-tone', tone);
    if (typeof rhythmHudLookPop === 'function') rhythmHudLookPop(el, text); // 演奏中の表示「刃」では2段に分ける(30-rhythm-hud-look.jsx)
    el.classList.remove('mh-dg-pop-on');
    void el.offsetWidth; // 続けて出たときも動きを最初から
    el.classList.add('mh-dg-pop-on');
  } catch (_) { /* 出せなくても演奏は続ける */ }
};
const RHYTHM_DUNGEON_POP_CSS = '[data-rhythm-dungeon-pop]{opacity:0}[data-rhythm-dungeon-pop].mh-dg-pop-on{animation:mhDgPop 1.1s ease-out both}'
  + '[data-rhythm-dungeon-pop][data-tone="heal"]{color:#bbf7d0;border-color:rgba(74,222,128,.6);background:rgba(6,78,59,.82)}'
  + '[data-rhythm-dungeon-pop][data-tone="guard"]{color:#bae6fd;border-color:rgba(56,189,248,.6);background:rgba(12,74,110,.82)}'
  + '[data-rhythm-dungeon-pop][data-tone="none"]{color:#e2e8f0;border-color:rgba(148,163,184,.5);background:rgba(15,23,42,.82)}'
  + '@keyframes mhDgPop{0%{opacity:0;transform:translate(-50%,6px) scale(.92)}12%{opacity:1;transform:translate(-50%,0) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px)}}'
  + '@media (prefers-reduced-motion:reduce){[data-rhythm-dungeon-pop].mh-dg-pop-on{animation:mhDgPopFade 1.1s linear both}@keyframes mhDgPopFade{0%,80%{opacity:1}100%{opacity:0}}}';
// 札の箱(演奏の画面の上の方・まん中)。押せない
function RhythmDungeonLifePop({ popRef }) {
  return (
    <>
      <style>{RHYTHM_DUNGEON_POP_CSS}</style>
      <div ref={popRef} data-rhythm-dungeon-pop aria-live="polite" className="pointer-events-none absolute left-1/2 z-30 whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-black shadow-lg" style={{ top: '14%', transform: 'translate(-50%,0)' }} />
    </>
  );
}
