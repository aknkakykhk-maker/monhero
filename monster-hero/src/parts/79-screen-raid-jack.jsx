// ==================== イベント・レイドボス「ジャック」(レイド画面と編成画面) ====================
// 設計の正本: docs/spec/RAID_BOSS_JACK.md
//   RAID_JACK      … A(ベースモン協力戦・段階ごとの共有HP)とB(マスモンの累計ダメージ)。残り回数・追加購入・ランキング
//   RAID_JACK_PREP … 編成(勇者1体+供モン最大3体)とアシカえらび。始めると専用の1戦(60-app.jsx の startRaidJackBattle)へ
//
// 決めごと:
//  ・この画面は表示と選択だけ。回数を使う・ビートPを払う・戦闘を始めるのは本体側(onChallenge / onPurchase / onStart)。
//  ・サーバー(36-raid-jack-api.jsx)が準備中(SQL未適用)・通信できないときも、画面は壊さず「準備中」と出す。
//  ・A の段階は「前の段階の共有HPが0になったら開く」。未解放はシルエットで見せる(報酬も見えるようにする)。
//  ・B の段階は「自分が前の段階を倒したら開く」。解放した段階にはいつでも戻れる。
//  ・報酬の表は 35-raid-jack.jsx の RAID_JACK_REWARDS(設計書「報酬の表」)。画面は読むだけで、数字を書き写さない。
//    難易度ごとの報酬は各段階のカードの下、モード別・難易度別の一覧は「報酬一覧」から開く。受け取りは本体側(onClaimRewards)がギフトで届ける。

// ランキングの1行ぶんの名前(ブリーダー名)。プロフィールが引けない人は「名無しのブリーダー」
const raidJackNameOf = (breederId) => {
  const profile = typeof latestBreederProfileFor === 'function' ? latestBreederProfileFor({ breederId }) : null;
  return (profile && profile.userName) || '名無しのブリーダー';
};

const RaidJackHpBar = ({ left, max, tone = 'orange' }) => {
  const rate = max > 0 ? Math.max(0, Math.min(1, left / max)) : 0;
  const color = tone === 'emerald' ? 'bg-emerald-500' : 'bg-orange-500';
  return (
    <div className="h-3 w-full overflow-hidden rounded-full border border-white/20 bg-black/50" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.max(0, left)}>
      <div className={`h-full ${color} transition-all`} style={{ width: `${rate * 100}%` }} />
    </div>
  );
};

// 報酬1つぶんの中身(ダイヤ・虹のプシュケー・魂格の結晶・虹の超越の実・勇者の証。0のものは出さない)
// 名前を「…」で切らず、枠の幅に合わせて字を縮めて1行に収める(320 で「オボロゲ…」と切れていた。2026-10-27 カゲあつくん)。
//   編成の枠の名前(67-screen-pick.jsx・#3857)と同じ形
const RaidJackFitName = ({ label, size = 9, className = 'text-slate-100' }) => (
  <span className={`mt-0.5 w-full overflow-hidden whitespace-nowrap font-black leading-tight [container-type:inline-size] ${className}`}>
    <span className="block" style={{ fontSize: `min(${size}px, calc(100cqw / ${[...String(label || '')].length + 0.3}))` }}>{label}</span>
  </span>
);
// 画面の見出しも同じ形で縮める(320 で「カボチャの大王ジャッ」と右の端で切れていた。2026-10-27 ダメダシくん)。
//   見出しの残りの幅いっぱいに置き、字の数で割った大きさ(上限は見出しのふだんの 20px)にする。斜体ぶん少し余らせる
const RaidJackFitTitle = ({ text }) => (
  <span data-raid-jack-fit-title className="block min-w-0 flex-1 overflow-hidden whitespace-nowrap [container-type:inline-size]">
    <span className="block pr-1" style={{ fontSize: `min(1.25rem, calc(100cqw / ${[...text].length + 0.8}))` }}>{text}</span>
  </span>
);
const RaidJackRewardChips = ({ reward }) => (
  <span className="flex flex-wrap gap-x-2 gap-y-0.5">
    {raidJackRewardParts(reward).map((p) => (
      <span key={p.key} className="whitespace-nowrap text-[10px] font-black text-slate-100">{p.emoji}{p.label}<b className="ml-0.5 text-amber-200">×{p.amount.toLocaleString()}</b></span>
    ))}
  </span>
);
const RaidJackRewardRow = ({ label, note, reward, got, dataKey }) => (
  <div data-raid-jack-reward-row={dataKey} className="flex items-start gap-2 border-b border-white/5 py-1.5 last:border-b-0">
    <div className="w-[68px] shrink-0">
      {/* 「初めて倒した／とき」と言葉の途中で折れていたので、言葉の切れ目で折る(2026-10-27 カゲあつくん) */}
      <div className="text-[10px] font-black leading-tight text-orange-200" style={JA_WRAP_STYLE}>{jaWrap(label)}</div>
      {note && <div className="text-[10px] leading-tight text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(note)}</div>}
    </div>
    <div className="min-w-0 flex-1"><RaidJackRewardChips reward={reward} /></div>
    {got && <span className="shrink-0 rounded-full bg-emerald-700 px-1.5 py-0.5 text-[10px] font-black text-white">ギフトに届いた</span>}
  </div>
);
// 1つの段階の報酬(難易度別)。A=討伐報酬+貢献1〜5位 / B=初めて倒したとき。未解放の段階も見える
const RaidJackTierRewards = ({ kind, index, claimed, ev = RAID_EVENT_JACK }) => {
  const have = Array.isArray(claimed) ? claimed : [];
  const RW = ev.rewards;
  if (kind === 'a') {
    return (
      <div data-raid-jack-tier-rewards="a">
        <RaidJackRewardRow dataKey="clear" label="討伐報酬" note="ダメージを与えた全員" reward={RW.aClear[index]} got={have.includes(raidJackClaimId('clear_a', index))} />
        {RW.aRank[index].map((r, k) => (
          // 印を付けるのは、実際に届いた順位の行だけ(順位つきの印がある人)。順位の印が無い古い受け取りは、下の一言で伝える
          <RaidJackRewardRow key={k} dataKey={`rank-${k + 1}`} label={`貢献${k + 1}位`} reward={r} got={have.includes(raidJackPlaceId(raidJackClaimId('rank_a', index), k + 1))} />
        ))}
        {have.includes(raidJackClaimId('rank_a', index)) && !RW.aRank[index].some((r, k) => have.includes(raidJackPlaceId(raidJackClaimId('rank_a', index), k + 1))) && (
          <div data-raid-jack-rank-note="delivered" className="mt-1 rounded-lg bg-emerald-950/40 px-2 py-1 text-[10px] font-black text-emerald-200">順位の報酬は、ギフトに届いています(何位かは、ギフトの名前で分かります)</div>
        )}
        {have.includes(raidJackNoneId(raidJackClaimId('rank_a', index))) && (
          <div data-raid-jack-rank-note="none" className="mt-1 rounded-lg bg-slate-800/60 px-2 py-1 text-[10px] font-black text-slate-300">この段階では、順位の報酬の対象(5位まで)になりませんでした</div>
        )}
        <div className="mt-1 text-[10px] text-slate-400">{index === ev.aTiers.length - 1 ? `${ev.lastTierWord}の順位報酬は、期間中に倒したときだけです。期間の終わり(${ev.endLabel})に確定して、ギフトで届きます。` : '倒したときに順位が確定して、ギフトで届きます。'}</div>
      </div>
    );
  }
  return (
    <div data-raid-jack-tier-rewards="b">
      <RaidJackRewardRow dataKey="clear" label="初めて倒したとき" note="1回だけ" reward={RW.bClear[index]} got={have.includes(raidJackClaimId('clear_b', index))} />
      <div className="mt-1 text-[10px] text-slate-400">倒した直後にギフトで届きます。順位の報酬は、全難易度の累計ダメージで決まります(報酬一覧)。</div>
    </div>
  );
};
// レイドバトル / グランドスラムの切り替え(押し込む形・読み上げの役は tab)。レイド画面・報酬一覧・ランキングで同じ(束8 r1206-011・ui-rules §3-3)
const RaidModeSwitch = ({ value, onChange }) => (
  <div role="tablist" data-raid-mode-switch className="mhg-seg mb-2 shrink-0" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', width: '100%' }}>
    {[{ id: 'a', label: 'レイドバトル' }, { id: 'b', label: 'グランドスラム' }].map((it) => (
      <button key={it.id} type="button" role="tab" aria-selected={value === it.id} aria-pressed={value === it.id} onClick={() => onChange(it.id)}>{it.label}</button>
    ))}
  </div>
);
// 絞り込みの札の選んでいる見た目(押し込む切り替えと同じ: へこむ + 黄)。前は種類ごとに橙・紫で塗り分けていた
const raidPickClass = (on) => `min-h-[44px] min-w-[44px] rounded-xl border px-2.5 ${on ? 'translate-y-[2px] border-[#fde047] bg-[#151b30] text-[#fde047] shadow-[inset_0_2px_0_#0008]' : 'border-[#55618a] bg-[#2a3350] text-[#b9c3dc] shadow-[0_2px_0_#0c1020] active:translate-y-[2px]'}`;
// 報酬一覧(モード別・難易度別)。レイド画面の「報酬一覧」から開く
const RaidJackRewardList = ({ onClose, claimed, initialTab = 'a', ev = RAID_EVENT_JACK, lockedOf = null }) => {
  const [tab, setTab] = useState(initialTab);
  const have = Array.isArray(claimed) ? claimed : [];
  return (
    <div data-raid-jack-reward-list className="fixed inset-0 z-[32000] flex flex-col bg-slate-950 p-3" role="dialog" aria-modal="true" aria-label={`${ev.bossWord}の報酬一覧`}
      style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))', paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <div className="text-[16px] font-black text-orange-200">{ev.bossWord}の報酬一覧</div>
        <button type="button" data-raid-jack-reward-close onClick={onClose} aria-label="報酬一覧を閉じる" className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-4 text-[11px] font-black text-white active:scale-95">閉じる</button>
      </div>
      <RaidModeSwitch value={tab} onChange={setTab} />
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <div className="mb-1 text-[13px] font-black text-orange-200">参加賞<span className="ml-1 text-[11px] font-bold text-slate-300">ダメージを与えた全員</span></div>
          <RaidJackRewardRow dataKey="participation" label="参加賞" reward={ev.rewards.participation} got={have.includes(raidJackClaimId(tab === 'a' ? 'part_a' : 'part_b'))} />
        </div>
        {ev.tiers(tab).map((t, i) => (
          <div key={t.id} data-raid-jack-reward-tier={t.id} className="rounded-2xl border border-white/10 bg-black/30 p-3">
            {/* 字だけの表にしない: 段階の名前の横にボスの絵(まだ開いていない段階は影・束8 r1206-011・ui-rules §0b-10) */}
            <div className="mb-1 flex items-center gap-2">
              <img src={ev.bossImg()} alt="" className="h-10 w-11 shrink-0 object-contain" style={typeof lockedOf === 'function' && lockedOf(tab, i) ? { filter: 'brightness(0)', opacity: 0.5 } : (ev.aura ? { filter: raidJackAuraGlowFilter(i + 1, 0.4) } : undefined)} />
              <span className="min-w-0 truncate text-[13px] font-black text-white">{i + 1}. {raidTierNameOf(ev, tab, i, lockedOf)}</span>
            </div>
            <RaidJackTierRewards kind={tab} index={i} claimed={have} ev={ev} />
          </div>
        ))}
        {tab === 'b' && (
          <div data-raid-jack-reward-final className="rounded-2xl border border-orange-300/30 bg-orange-950/20 p-3">
            <div className="mb-1 text-[12px] font-black text-orange-200">累計ダメージの最終順位(全難易度の合計)</div>
            {ev.rewards.bFinal.map((r, k) => (
              <RaidJackRewardRow key={k} dataKey={`final-${k + 1}`} label={`${k + 1}位`} reward={r} got={have.includes(raidJackPlaceId(raidJackClaimId('final_b'), k + 1))} />
            ))}
            <div className="mt-1 text-[10px] text-slate-400">期間の終わり({ev.endLabel})に確定して、ギフトで届きます。</div>
          </div>
        )}
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3 text-[10px] leading-relaxed text-slate-300">
          🔮 魂格の結晶は、マスモンの魂格特性の画面で使うと、そのマスモンの魂格Pが1個につき+1されます。<br />
          🌈 虹の超越の実は、超越強化で超越ポイント+1に変えられます。
        </div>
      </div>
    </div>
  );
};

// ランキングの行(レイド画面の中と、ランキング画面で同じ見た目にする)。名前・アイコン・プロフィール枠は、通常バトルのランキングと同じ「いまの設定」をかぶせる
const RaidJackRankingRows = ({ rows, myId, renderPlace, renderIcon, cardClass, limit = 100 }) => {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return (
    <ol data-raid-jack-ranking className="space-y-1.5">
      {rows.slice(0, limit).map((r, i) => {
        const entry = typeof applyLatestBreederProfile === 'function' ? applyLatestBreederProfile({ breederId: r.breederId, userName: raidJackNameOf(r.breederId) }) : { breederId: r.breederId, userName: raidJackNameOf(r.breederId) };
        const mineRow = !!myId && r.breederId === myId;
        return (
          <li key={`${r.breederId}-${i}`} data-raid-jack-ranking-row data-ranking-kind="raid-jack" aria-current={mineRow ? 'true' : undefined}
            className={`${typeof cardClass === 'function' ? cardClass(i) : 'rounded-xl border bg-slate-900 border-white/5'} flex min-w-0 items-center gap-1.5 px-2 py-1.5 ${mineRow ? 'ring-2 ring-orange-300/70' : ''}`}>
            {typeof renderPlace === 'function' ? renderPlace(i) : <span className="w-7 shrink-0 text-center text-[10px] font-black text-amber-200">{i + 1}</span>}
            {typeof renderIcon === 'function' && renderIcon(entry)}
            <span className="min-w-0 flex-1 truncate text-[11px] font-black text-white">{entry.userName || '名無しのブリーダー'}{mineRow && <span className="ml-1 text-[10px] text-orange-200">(あなた)</span>}</span>
            <b className="shrink-0 whitespace-nowrap text-[11px] font-black text-orange-200">{r.total.toLocaleString()}<small className="ml-0.5 text-[10px] text-slate-400">ダメージ</small></b>
          </li>
        );
      })}
    </ol>
  );
};
// ランキング画面(レイド画面の「ランキング」ボタンから開く)。モード別(レイドバトル/グランドスラム)・レイドバトルは段階別。
//   レイドバトルは「累計ダメージ(全段階の合計)」もいつでも見られる(2026-10-15 社長「合計もいつでも累計を出す」。前は大王が倒れたあとだけ)。
//   順位の報酬は、これまでどおり段階ごとの貢献で決まる。上位100位まで。自分の記録と順位は圏外でも出る
// いま戦っている段階(0始まり)。HOME の帯と同じ決め方: 共有HPがまだ残っている最初の段階。全部倒していたら最後の段階。
//   合計がまだ読めていないときは null(読み込み時に1回だけ決めず、開くたびに数え直す)
const raidJackNowTierIndex = (ev, totals) => {
  if (!totals || !totals.a) return null;
  const i = ev.aTiers.findIndex((t, k) => (totals.a[k + 1] ? totals.a[k + 1].total : 0) < t.hp);
  return i < 0 ? ev.aTiers.length - 1 : i;
};
const RaidJackRankingList = ({ onClose, eventId, initialTab = 'a', initialTier = 0, renderPlace, renderIcon, cardClass, ev = RAID_EVENT_JACK, lockedOf = null }) => {
  const [tab, setTab] = useState(initialTab);
  const [nowIdx, setNowIdx] = useState(() => raidJackNowTierIndex(ev, raidJackCachedTotals(eventId)));   // いま戦っている段階(開くたびに数え直す)
  const touchedTier = React.useRef(false);
  const [tierIdx, setTierIdx] = useState(() => (nowIdx !== null ? nowIdx : Math.min(Math.max(initialTier, 0), ev.aTiers.length - 1)));
  useEffect(() => {
    let alive = true;
    (async () => {
      const t = await sbFetchRaidJackTierTotals(eventId);
      if (!alive) return;
      const n = raidJackNowTierIndex(ev, t);
      if (n === null) return;
      setNowIdx(n);
      if (!touchedTier.current) setTierIdx(n);
    })();
    return () => { alive = false; };
  }, [eventId]);
  const [allMode, setAllMode] = useState(false);   // A の「累計ダメージ(全段階の合計)」。合計・バトル・モンヒロビートのどれでもいつでも選べる
  const [maxHit, setMaxHit] = useState(false);     // 「1戦の最大ダメージ」ランキング(A・Bどちらでも・報酬なし)
  const [rows, setRows] = useState(undefined);     // undefined=読み込み中 / null=準備中 / 配列
  const [self, setSelf] = useState(null);
  const [myId, setMyId] = useState(null);
  const [ahead, setAhead] = useState(null);
  const [myMax, setMyMax] = useState(null);
  const [maxTier, setMaxTier] = useState(0);       // 最大ダメージの難易度(0=全難易度 / 1〜5)
  const [showRule, setShowRule] = useState(false); // 「? 決まり」を開いているか
  const [src, setSrc] = useState('all');         // A の与ダメージの種類: 'all'(合計) / 'battle'(バトル) / 'rhythm'(モンヒロビート) / 'card'(バトルカード・クリスマスから)
  const useSrc = tab === 'a' && src !== 'all';
  const srcName = (ev.sources.find(([id]) => id === src) || [src, 'バトル'])[1];
  const srcUnit = src === 'rhythm' ? '1曲' : '1戦';
  const useAll = !maxHit && tab === 'a' && allMode;
  useEffect(() => {
    let alive = true;
    (async () => {
      setRows(undefined); setAhead(null);
      const meId = await ensureBreederId();
      if (!alive) return;
      setMyId(meId || null);
      const mine = meId ? await sbFetchRaidJackSelf(meId, eventId) : null;
      if (!alive) return;
      setSelf(mine);
      const list = useSrc ? await sbFetchRaidJackSourceRanking(src, maxHit ? maxTier : useAll ? 0 : tierIdx + 1, maxHit ? 'max' : 'total', 100, eventId)
        : maxHit ? await sbFetchRaidJackMaxHitRanking(tab, 100, eventId, maxTier)
        : useAll ? await sbFetchRaidJackARanking(100, eventId)
        : tab === 'a' ? await sbFetchRaidJackContributions(tierIdx + 1, 100, eventId) : await sbFetchRaidJackBRanking(100, eventId);
      if (!alive) return;
      if (list) { try { await ensureBreederProfiles('raid-jack'); } catch (e) { /* 名前が引けなくても順位は出る */ } }
      if (!alive) return;
      setRows(list);
      if (list && useSrc) {
        const tierArg = maxHit ? maxTier : useAll ? 0 : tierIdx + 1;
        const metric = maxHit ? 'max' : 'total';
        const best = meId ? await sbFetchRaidJackSourceSelf(meId, src, tierArg, metric, eventId) : null;
        if (!alive) return;
        setMyMax(best);
        const count = best > 0 ? await sbCountRaidJackSourceAhead(src, tierArg, metric, best, eventId) : null;
        if (alive) setAhead(count);
      } else if (list && maxHit) {
        const best = meId ? await sbFetchRaidJackMaxHitSelf(meId, tab, eventId, maxTier) : null;
        if (!alive) return;
        setMyMax(best);
        const count = best > 0 ? await sbCountRaidJackMaxHitAhead(tab, best, eventId, maxTier) : null;
        if (alive) setAhead(count);
      } else if (list && mine) {
        const myTotal = useAll ? Object.values(mine.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? (mine.a[tierIdx + 1] || 0) : mine.bTotal;
        const count = myTotal > 0 ? await sbCountRaidJackAhead(useAll ? 'a_all' : tab, tierIdx + 1, myTotal, eventId) : null;
        if (alive) setAhead(count);
      }
    })();
    return () => { alive = false; };
  }, [tab, tierIdx, useAll, maxHit, maxTier, src, eventId]);
  const myTotal = (useSrc || maxHit) ? (Number(myMax) || 0) : self ? (useAll ? Object.values(self.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? (self.a[tierIdx + 1] || 0) : self.bTotal) : 0;
  const maxTierName = maxTier >= 1 ? raidTierNameOf(ev, tab, maxTier - 1, lockedOf) : '全難易度';
  const title = useSrc && maxHit ? `${srcName}の最大ダメージ(${srcUnit}あたり・${maxTierName})`
    : useSrc ? `${srcName}で与えたダメージの合計(${useAll ? '全段階の合計' : `${raidTierShortOf(ev, 'a', tierIdx, lockedOf)}`})`
    : maxHit ? `${tab === 'a' ? 'レイドバトル' : 'グランドスラム'}の最大ダメージ(1戦あたり・${maxTierName})` : useAll ? 'レイドバトルの累計ダメージ(全段階の合計)' : tab === 'a' ? `${raidTierNameOf(ev, 'a', tierIdx, lockedOf)}への貢献ランキング` : 'グランドスラムの累計ダメージ(5難易度の合計)';
  return (
    <div data-raid-jack-ranking-list className="fixed inset-0 z-[32000] flex flex-col bg-slate-950 p-3" role="dialog" aria-modal="true" aria-label={`${ev.bossWord}のランキング`}
      style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))', paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <div className="text-[16px] font-black text-orange-200">{ev.bossWord}のランキング</div>
        <button type="button" data-raid-jack-ranking-close onClick={onClose} aria-label="ランキングを閉じる" className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-4 text-[11px] font-black text-white active:scale-95">閉じる</button>
      </div>
      <RaidModeSwitch value={tab} onChange={(next) => { setTab(next); setMaxTier(0); setSrc('all'); }} />
      {/* 絞り込みの札は2段まで(320 で4段になり、ランキングが下の半分しか使えなかった。2026-10-27 ダメダシくん)。
          種類と遊び方を1段にまとめ、入りきらないぶんは横に送る。
          ★帯は横にだけ送る(overflow-y-hidden)。選んだ札は 2px 押し込む(translate-y)ので、中身が帯より 2px 高くなり、
            縦にも送れて札の下が切れていた(2026-12-10 社長「ここのタブが上下にも動く」)。押し込みと影が収まる余白を下に足す */}
      <div className="mb-1.5 flex shrink-0 gap-1.5 overflow-x-auto overflow-y-hidden pb-[3px] mh-scroll whitespace-nowrap text-[10px] font-black [&>*]:shrink-0">
      <div data-raid-jack-ranking-kinds className="flex shrink-0 gap-1.5">
        <button type="button" data-raid-jack-ranking-kind="total" onClick={() => setMaxHit(false)}
          className={raidPickClass(!maxHit)}>{tab === 'a' ? '貢献・累計' : '累計ダメージ'}</button>
        <button type="button" data-raid-jack-ranking-kind="max" onClick={() => setMaxHit(true)}
          className={raidPickClass(maxHit)}>1戦の最大ダメージ</button>
      </div>
      {tab === 'a' && (
        <div data-raid-jack-ranking-sources className="flex shrink-0 gap-1.5 border-l border-white/15 pl-1.5">
          {ev.sources.map(([id, label]) => (
            <button type="button" key={id} data-raid-jack-ranking-source={id} onClick={() => setSrc(id)}
              className={raidPickClass(src === id)}>{label}</button>
          ))}
        </div>
      )}
      </div>
      {maxHit && (
        <div data-raid-jack-ranking-max-tiers className="mb-2 flex shrink-0 gap-1.5 overflow-x-auto overflow-y-hidden pb-[3px] mh-scroll whitespace-nowrap text-[10px] font-black [&>*]:shrink-0">
          {[{ id: 'all', name: '全ての段階', n: 0 }, ...ev.tiers(tab).map((t, i) => ({ id: t.id, name: raidTierShortOf(ev, tab, i, lockedOf), n: i + 1 }))].map((t) => (
            <button type="button" key={t.id} data-raid-jack-ranking-max-tier={t.n} onClick={() => setMaxTier(t.n)}
              className={raidPickClass(maxTier === t.n)}>{t.name}</button>
          ))}
        </div>
      )}
      {tab === 'a' && !maxHit && (
        <div data-raid-jack-ranking-tiers className="mb-2 flex shrink-0 gap-1.5 overflow-x-auto overflow-y-hidden pb-[3px] mh-scroll whitespace-nowrap text-[10px] font-black [&>*]:shrink-0">
          {ev.aTiers.map((t, i) => (
            <button type="button" key={t.id} data-raid-jack-ranking-tier={t.id} onClick={() => { touchedTier.current = true; setTierIdx(i); setAllMode(false); }}
              className={raidPickClass(!useAll && tierIdx === i)}>{raidTierShortOf(ev, 'a', i, lockedOf)}{nowIdx === i && <span data-raid-jack-ranking-now className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none text-white">いま</span>}</button>
          ))}
          <button type="button" data-raid-jack-ranking-all onClick={() => { touchedTier.current = true; setAllMode(true); }}
            className={raidPickClass(useAll)}>累計ダメージ</button>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-2xl border border-white/10 bg-black/30 p-3">
        <div className="mb-1 flex items-baseline justify-between gap-2 text-[11px]">
          <span className="font-black text-orange-200">{title}</span>
          {myTotal > 0 && <span data-raid-jack-ranking-mine className="shrink-0 text-[10px] text-slate-200">あなた {myTotal.toLocaleString()}{ahead !== null ? `(${ahead + 1}位)` : ''}</span>}
        </div>
        {/* 説明は1行(報酬があるか)だけ。詳しい決まりは「? 決まり」で開く(3行の説明が一覧を押し下げていた・束8 r1206-011・ui-rules §0b-6) */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-[11px] font-bold text-slate-300">{useSrc || maxHit || useAll ? '順位の報酬はありません' : '1〜5位に報酬があります'}</span>
          <ChipButton data-raid-jack-ranking-rule onClick={() => setShowRule((v) => !v)} aria-expanded={showRule} icon={<GameIcon mark="?" size={16} />}>決まり</ChipButton>
        </div>
        {showRule && <div data-raid-jack-ranking-rule-text className="mb-2 rounded-xl border border-white/10 bg-slate-900/70 p-2 text-[11px] leading-snug text-slate-300">{useSrc && maxHit ? `${src === 'rhythm' ? '1曲' : '1回の戦い'}で出した、1番大きいダメージで競います。難易度ごとにも見られます。順位報酬はありません。` : useSrc ? `${srcName}だけで与えたダメージで競います。順位報酬はありません(報酬は全体の貢献ランキングで決まります)。` : maxHit ? '1回の戦いで出した、1番大きいダメージで競います。難易度ごとにも見られます。順位報酬はありません。' : useAll ? '全段階へ与えたダメージの合計です。この順位に報酬はありません(報酬は段階ごとの貢献で決まります)。' : tab === 'a' ? `貢献は、その段階のボスへ与えたダメージの合計です。1〜5位に報酬があります。${ev.rankNote}(報酬一覧)。` : '1〜5位に報酬があります。期間の終わりに順位が決まります(報酬一覧)。'}</div>}
        {rows === undefined && <div className="py-3 text-center text-[10px] text-slate-400">読み込み中…</div>}
        {rows === null && <div className="py-3 text-center text-[10px] text-slate-400">ランキングは準備中です</div>}
        {Array.isArray(rows) && rows.length === 0 && (
          <div data-raid-ranking-empty className="flex min-h-[260px] flex-1 flex-col items-center justify-center gap-2 px-2 text-center [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[120px]">
            <img src={ev.bossImg()} alt="" className="h-40 w-40 object-contain opacity-90 [@media(orientation:landscape)_and_(max-height:520px)]:h-16 [@media(orientation:landscape)_and_(max-height:520px)]:w-16" style={ev.aura ? { filter: raidJackAuraGlowFilter(1, 0.4) } : undefined} />
            <p className="text-[13px] font-black text-slate-200">まだ記録がありません</p>
            <p className="text-[11px] font-bold text-slate-300">挑戦すると、ここに名前が載ります</p>
            <p className="-mt-1 text-[11px] font-bold text-slate-300">1番乗りを目指そう！</p>
          </div>
        )}
        <RaidJackRankingRows rows={rows} myId={myId} renderPlace={renderPlace} renderIcon={renderIcon} cardClass={cardClass} />
      </div>
    </div>
  );
};

// renderPlace / renderIcon / cardClass … 通常バトルの全国ランキングと同じ部品(60-app.jsx の rankingPlace / rankingBreederIcon / rankingCardClass)。
//   順位のメダル・ブリーダーのアイコン(プロフィール枠つき)・1位の金色のカードを、レイドでも同じ見た目にそろえる
// ev … どのイベントか(36-raid-xmas-api.jsx の RAID_EVENT_JACK / RAID_EVENT_XMAS)。既定はジャック(これまでどおり)。
// ways … レイドバトルの挑み方のボタン('battle' / 'rhythm' / 'card')。クリスマスは本体が、つないだ物だけ渡す
// まだ開いていない段階の名前は伏せる(台帳 r1126-097 追記2・社長「レイドで開放されてない段階は名前伏せといて」)。番号・影の絵・案内の文はそのまま。
//  lockedOf: (kind, i) => 伏せるか。渡さないとき(今までの呼び方)は伏せない
const RAID_HIDDEN_TIER_NAME = '？？？';
const raidTierNameOf = (ev, kind, i, lockedOf) => (typeof lockedOf === 'function' && lockedOf(kind, i) ? RAID_HIDDEN_TIER_NAME : ev.tiers(kind)[i].name);
const raidTierShortOf = (ev, kind, i, lockedOf) => (typeof lockedOf === 'function' && lockedOf(kind, i) ? RAID_HIDDEN_TIER_NAME : raidEventTierShort(ev, ev.tiers(kind)[i]));
// 色違い(橙・紫・青)のボタンを並べるのはやめ、同じ形の板に HOME の施設の絵を載せる(束8 r1206-011・ui-rules §3-1・§3-5)
// 絵が細い帯(高さ20〜36px)に切り抜かれて何の絵か分からなかった(2026-12-06 社長「画像切れすぎてて何がなんだかわかんない」)。
//   絵(正方形)を 4:3 で大きく出し(背の低い画面(高さ720px以下)は 2:1 に詰め、案内の1行も隠して、ボスの札が3枚ぶん見える高さを残す)、顔とモンスターが入る位置(pos)で切る。3枚とも同じ大きさ
const RAID_WAY_BUTTONS = Object.freeze({
  battle: { label: 'バトルで', data: 'data-raid-jack-challenge', img: 'images/home/facility-battle.webp', pos: '50% 30%' },
  rhythm: { label: 'モンヒロビートで', data: 'data-raid-jack-challenge-rhythm', img: 'images/home/facility-beat.webp', pos: '45% 30%' },
  card: { label: 'バトルカードで', data: 'data-raid-challenge-card', img: 'images/home/facility-card.webp', pos: '50% 30%' },
});
const RaidJackScreen = ({ ev = RAID_EVENT_JACK, ways = null, initialTier = 0, onBack, onChallenge, onPurchase, onClaimRewards, beatPoints = 0, eventId, forced = false, unlimited = false, guideVisible = false, onDismissGuide, renderPlace, renderIcon, cardClass, head = null, shellClass = '', onCover = null }) => {
  const [tab, setTab] = useState('a');
  const [sel, setSel] = useState(() => ({ a: Math.min(Math.max(Math.floor(Number(initialTier) || 0), 0), ev.aTiers.length - 1), b: 0 }));   // モンヒロビート挑戦から戻ったときは、挑んでいた段階を選んだまま
  const [state, setState] = useState(() => raidJackDefaultState());
  const [totals, setTotalsState] = useState(() => raidJackCachedTotals(eventId));   // undefined=読み込み中 / null=準備中 / object(前回取れた値から描き始める)
  const setTotals = (t) => { raidJackRememberTotals(eventId, t); setTotalsState((prev) => (t || prev === undefined ? t : prev)); };
  // 開いたときは「いま」の段階を選んでおく(2026-12-10 社長「レイドの初期位置を現在のボスにして。毎回ずらすのめんどい」)。
  //   レイドバトルは共有の合計が読めたら、まだ倒されていない最初の段階(全部倒したあとは最後)。グランドスラムは自分が開いているいちばん先の段階。
  //   利用者が段階を選んだら、その回はそれに従う。挑戦から戻ったとき(initialTier が 1 以上)は、挑んでいた段階のまま
  //   (戻った段階が、戦っているあいだに倒されていたら「いま」へ)
  const touchedSel = React.useRef({ a: false, b: false });
  const returnTierA = Number(initialTier) > 0 ? Math.min(Math.floor(Number(initialTier)), ev.aTiers.length - 1) : -1;
  const tierListRef = React.useRef(null);
  const autoSelRef = React.useRef(false);
  useEffect(() => {
    if (unlimited || touchedSel.current.a || !totals) return;
    const now = raidJackNowTierIndex(ev, totals);
    if (now === null) return;
    const returnAlive = returnTierA >= 0 && ((totals.a && totals.a[returnTierA + 1] ? totals.a[returnTierA + 1].total : 0) < ev.aTiers[returnTierA].hp);
    const n = returnAlive ? returnTierA : now;
    autoSelRef.current = true;
    setSel((prev) => (prev.a === n ? prev : { ...prev, a: n }));
  }, [totals, unlimited]);
  useEffect(() => {
    if (unlimited || touchedSel.current.b) return;
    const n = Math.min(raidJackUnlockedCount('b', state.b.defeated) - 1, ev.tiers('b').length - 1);
    if (!(n >= 0)) return;
    autoSelRef.current = true;
    setSel((prev) => (prev.b === n ? prev : { ...prev, b: n }));
  }, [state.b.defeated, unlimited]);
  const [rows, setRows] = useState(undefined);           // 選択中のランキング(A=その段階の貢献 / B=累計)
  const [self, setSelf] = useState(null);
  const [myId, setMyId] = useState(null);
  const [ahead, setAhead] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [tick, setTick] = useState(0);
  const [showRewards, setShowRewards] = useState(false);
  const [showRanking, setShowRanking] = useState(false);
  // ランキング・報酬一覧の窓を出しているあいだだけ知らせる(イベントページが下の共通メニューを引っこめる。ジャックは渡さない)
  const covered = showRewards || showRanking;
  React.useLayoutEffect(() => {
    if (!covered || typeof onCover !== 'function') return undefined;
    onCover(true);
    return () => onCover(false);
  }, [covered, onCover]);
  // 大王を倒したあと、レイドバトルのランキングを「大王への貢献」から「累計ダメージ(全段階の合計)」へ切り替えられる
  const [aAll, setAAll] = useState(false);
  // 詰めた形: クリスマスのイベントページ(head を渡す)だけ。ボスの一覧を広く見せる(台帳 r1126-097)。ジャックは今までどおり
  const compact = !!head;
  const nowMs = Date.now();
  const windowState = ev.windowAt(nowMs);
  const open = forced || windowState === 'open';

  // 読み込み(サーバーの合計・自分の状態・ランキング)。タブや段階を変えるたびに、そのぶんだけ読み直す
  useEffect(() => {
    let alive = true;
    // 段階の合計は、報酬の受け取りなどを待たずに先に取り始める(待たせるほど、男爵・満タンのまま見える時間が延びる)
    const totalsPromise = sbFetchRaidJackTierTotals(eventId);
    (async () => {
      let loaded = await ev.loadState();
      if (!alive) return;
      setState(loaded);   // 端末の記録はすぐ読める。通信を待つ間も、使い切った回数を「残り3回」と出さない(2026-12-22 総点検 148番)
      // 受け取れる報酬があればギフトで届け(本体側)、届いたら受け取り済みの印を読み直す
      const granted = typeof onClaimRewards === 'function' ? await onClaimRewards() : 0;
      if (!alive) return;
      // 受け取り(と、端末の印の修復)で記録が変わっていることがあるので、読み直す
      loaded = await ev.loadState();
      if (granted > 0 && !(typeof rewardFxCard === 'function' && rewardFxCard({ title: 'ギフトに届きました', rows: [{ name: `${ev.bossWord}の報酬`, amount: `${granted}件`, mark: 'gift' }] }))) setMessage(`${ev.bossWord}の報酬が${granted}件、ギフトに届きました`);
      setState(loaded);
      const meId = await ensureBreederId();
      if (alive) setMyId(meId || null);
      // 通信が弱くて送れなかった与ダメージが残っていれば、読む前に送り直す(本番のイベントだけ。デバッグの別イベントには出さない)
      let flushed = 0;
      if (!forced && eventId === ev.id && loaded.pending && loaded.pending.length > 0) {
        flushed = await ev.flushPending(meId);
        if (!alive) return;
        if (flushed > 0) { setMessage(`送れていなかった与ダメージを${flushed}件、送り直しました`); loaded = await ev.loadState(); if (!alive) return; setState(loaded); }
      }
      const t = flushed > 0 ? await sbFetchRaidJackTierTotals(eventId) : await totalsPromise;
      if (!alive) return;
      setTotals(t);
      const mine = meId ? await sbFetchRaidJackSelf(meId, eventId) : null;
      if (!alive) return;
      setSelf(mine);
      setRows(undefined); setAhead(null);
      // 大王を倒したか(共有の合計が大王のライフ以上)。倒したあとだけ「累計ダメージ」のランキングを選べる
      const bossDown = ev.bossDown(t);
      const useAll = tab === 'a' && aAll && bossDown;
      const list = useAll ? await sbFetchRaidJackARanking(100, eventId)
        : tab === 'a' ? await sbFetchRaidJackContributions(sel.a + 1, 100, eventId) : await sbFetchRaidJackBRanking(100, eventId);
      if (!alive) return;
      if (list) { try { await ensureBreederProfiles('raid-jack'); } catch (e) { /* 名前が引けなくても順位は出る */ } }
      if (!alive) return;
      setRows(list);
      if (list && mine) {
        const myTotal = useAll ? Object.values(mine.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? (mine.a[sel.a + 1] || 0) : mine.bTotal;
        const count = myTotal > 0 ? await sbCountRaidJackAhead(useAll ? 'a_all' : tab, sel.a + 1, myTotal, eventId) : null;
        if (alive) setAhead(count);
      }
    })();
    return () => { alive = false; };
  }, [tab, tab === 'a' ? sel.a : 0, tick, eventId, aAll]);

  const side = tab === 'a' ? state.a : state.b;
  // デバッグの強制表示中は、回数は無制限・全段階を最初から選べる
  const remaining = unlimited ? Infinity : ev.remaining(side, nowMs);
  const tiers = ev.tiers(tab);
  const aTotalOf = (i) => (totals && totals.a && totals.a[i + 1] ? totals.a[i + 1].total : 0);
  const aDefeated = (i) => totals ? aTotalOf(i) >= tiers[i].hp : false;
  const unlocked = unlimited ? () => true : tab === 'a'
    ? (i) => i === 0 || aDefeated(i - 1)
    : (i) => i < raidJackUnlockedCount('b', state.b.defeated);
  // レイドバトル(共有のライフ)は、段階の合計が読めるまで挑ませない。倒れた段階1に挑んで今日の1回が消えていた(2026-12-22 総点検 149番)
  const totalsReady = unlimited || tab !== 'a' || !!totals;
  const current = Math.min(sel[tab], tiers.length - 1);
  const tier = tiers[current];
  // 自分で選んだのでなければ、選んだ段階が一覧の外にあるとき見える所まで送る
  React.useLayoutEffect(() => {
    if (!autoSelRef.current || touchedSel.current[tab]) return;
    const btn = tierListRef.current && tierListRef.current.querySelectorAll('[data-raid-jack-tier]')[current];
    const box = btn && btn.closest('.overflow-y-auto');
    if (!btn || !box) return;
    const r = btn.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += (r.top - b.top) - (b.height - r.height) / 2;
  }, [current, tab]);
  const isOpenTier = unlocked(current);
  const bossDownNow = tab === 'a' && !!totals && aDefeated(tiers.length - 1);
  const showAll = bossDownNow && aAll;
  // 段階が開いているか(タブを問わず)。レイドバトルは共有の合計が読めるまで、最初の段階のほかは伏せる
  const lockedOf = (kind, i) => {
    if (unlimited || i <= 0) return false;
    if (kind === 'a') { if (!totals || !totals.a || !totals.a[i]) return true; return totals.a[i].total < ev.tiers('a')[i - 1].hp; }
    return i >= raidJackUnlockedCount('b', state.b.defeated);
  };
  const myTotalHere = self ? (showAll ? Object.values(self.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? (self.a[current + 1] || 0) : self.bTotal) : 0;

  const buy = async () => {
    setBusy(true); setMessage('');
    try {
      const result = await onPurchase(tab);
      if (result && result.ok) { setMessage(`追加の挑戦を1回ぶん買いました(次の朝4:00まで)`); setTick((n) => n + 1); }
      else setMessage(result && result.reason === 'short' ? 'ビートPが足りません' : '買えませんでした。もう1度試してください');
    } finally { setBusy(false); }
  };

  // 倒した段階(男爵〜公爵)には挑めない。貢献順位が倒れたときに固まり、報酬がその場で決まるため。大王だけは倒したあとも続く
  const closedTier = tab === 'a' && !unlimited && current < tiers.length - 1 && aDefeated(current);
  const challengeLabel = !open ? (windowState === 'before' ? 'まだ始まっていません' : '終了しました')
    : !totalsReady && remaining > 0 ? (totals === undefined ? '読み込み中…' : '通信できません')
    : !isOpenTier ? '前の段階を倒すと開きます' : closedTier ? 'この段階は倒されました(次の段階へ)' : remaining <= 0 ? '今日の挑戦回数がありません' : 'この段階に挑戦する';

  return (
    <div className={`${SCREEN_SHELL_CLASS} overflow-hidden [@media(orientation:landscape)_and_(max-height:520px)]:overflow-y-auto mh-scroll ${shellClass}`} data-raid-jack-screen>
      {/* 横向きの背の低い画面(844×390 など)では、上の札だけで高さを使い切り、一覧が0になって挑戦のボタンが画面の下の外に出ていた
          (送ることもできず挑戦できない。ダメダシ見回り 10/26 raid #1)。その画面だけ、画面ごと下へ送れる形にする */}
      {/* head: クリスマスのイベントページ(79-screen-xmas-event.jsx)が、題・ポスター・タブをこの位置に入れる。ジャックは渡さない(今までどおり) */}
      {head || <ScreenHead title={<RaidJackFitTitle text={ev.title} />} icon={ev.icon} accent="text-orange-200" onBack={onBack}
        note={forced ? '(デバッグ表示・別のイベントIDの記録)' : ev.note} />}
      {guideVisible && (
        <div data-raid-jack-guide className="mb-2 shrink-0">
          <AssistantBubble scene="raidJackIntro" compact />
          <button type="button" data-raid-jack-guide-close onClick={onDismissGuide}
            className="mt-1 w-full min-h-[44px] rounded-xl border border-orange-300/50 bg-orange-950/40 text-[12px] font-black text-orange-100 active:scale-95">分かった</button>
        </div>
      )}
      {/* レイドバトル / グランドスラムは押し込む切り替え(上のイベントのタブと同じ形を2段重ねない・束8 r1206-011・ui-rules §3-3)。読み上げの役は tab のまま */}
      <RaidModeSwitch value={tab} onChange={setTab} />
      {compact ? (
        // 残り回数・1回追加・ランキング・報酬一覧を1段にまとめる(小さいボタン)
        <div data-raid-compact-bar className="mb-1.5 flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-black/30 py-1 pl-2.5 pr-1 text-[10px] text-slate-100">
          <div className="min-w-0 flex-1 leading-tight">
            {/* 小さいボタンを44pxにした分、字を短くする(「ベースモンで挑戦」「今日の残り」が切れた) */}
            <div className="truncate font-black text-orange-200">{tab === 'a' ? 'ベースモン' : 'マスモン'}</div>
            <div data-raid-jack-remaining className="truncate">{unlimited ? <>残り <b className="text-white">無制限</b>(デバッグ)</> : <>残り <b className="text-[12px] text-white">{remaining}</b> 回</>}</div>
          </div>
          <button type="button" data-raid-jack-buy disabled={busy || !open || unlimited} onClick={buy}
            className="min-h-[44px] shrink-0 rounded-lg border border-amber-400/60 bg-amber-950/40 px-1.5 text-[11px] font-black leading-tight text-amber-100 active:scale-95 disabled:border-white/15 disabled:bg-slate-900 disabled:text-slate-400">
            {/* 幅320では値段を1行目へ寄せて狭くし、左の「残り ◯ 回」が切れないようにする(2026-12-26) */}
            1回追加<span className="hidden text-[10px] max-[359px]:inline">({Number(ev.extraCost).toLocaleString()}P)</span><br /><small className="text-[10px] opacity-90"><span className="max-[359px]:hidden">ビートP {Number(ev.extraCost).toLocaleString()}(</span>所持 {(Number(beatPoints) || 0).toLocaleString()}<span className="max-[359px]:hidden">)</span></small><br /><small data-raid-jack-buy-until className="text-[10px]">次の朝4:00まで</small>
          </button>
          <button type="button" data-raid-jack-ranking-open onClick={() => setShowRanking(true)} aria-label="ランキング"
            className="min-h-[44px] w-[44px] shrink-0 rounded-lg border border-orange-300/60 bg-orange-950/50 text-[11px] font-black leading-tight text-orange-100 active:scale-95">順位</button>
          <button type="button" data-raid-jack-reward-list-open-top onClick={() => setShowRewards(true)} aria-label="報酬一覧"
            className="min-h-[44px] w-[44px] shrink-0 rounded-lg border border-orange-300/60 bg-orange-950/50 text-[11px] font-black leading-tight text-orange-100 active:scale-95">報酬</button>
        </div>
      ) : <>
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[11px] text-slate-100">
          <div>
            <div className="font-black text-orange-200">{tab === 'a' ? 'ベースモンで挑戦' : 'マスモンで挑戦'}</div>
            <div data-raid-jack-remaining>{unlimited ? <>今日の残り <b className="text-white">無制限</b>(デバッグ・全段階を選べます)</> : <>今日の残り <b className="text-white">{remaining}</b> 回(無料{ev.freePerDay}回+買い足し・挑み方は問わず共通)</>}</div>
          </div>
          <button type="button" data-raid-jack-buy disabled={busy || !open || unlimited} onClick={buy}
            className="min-h-[44px] shrink-0 rounded-xl border border-amber-400/60 bg-amber-950/40 px-3 text-[11px] font-black leading-tight text-amber-100 active:scale-95 disabled:border-white/15 disabled:bg-slate-900 disabled:text-slate-400">
            1回追加<br /><small className="text-[10px] opacity-80">ビートP {Number(ev.extraCost).toLocaleString()}(所持 {(Number(beatPoints) || 0).toLocaleString()})</small><br /><small data-raid-jack-buy-until className="text-[10px]">次の朝4:00まで</small>
          </button>
        </div>
        <div className="mb-2 grid shrink-0 grid-cols-2 gap-2">
          <button type="button" data-raid-jack-ranking-open onClick={() => setShowRanking(true)}
            className="min-h-[44px] rounded-xl border border-orange-300/60 bg-orange-950/50 px-3 text-[12px] font-black text-orange-100 active:scale-95">ランキング</button>
          <button type="button" data-raid-jack-reward-list-open-top onClick={() => setShowRewards(true)}
            className="min-h-[44px] rounded-xl border border-orange-300/60 bg-orange-950/50 px-3 text-[12px] font-black text-orange-100 active:scale-95">報酬一覧</button>
        </div>
      </>}
      {message && <div className="mb-2 shrink-0 text-center text-[11px] font-black text-amber-200" role="status">{message}</div>}
      {totals === null && <div data-raid-offline role="status" className="mb-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-950/30 p-2 text-[11px] font-bold text-amber-100">
        <span>{totalsReady ? '通信できません。みんなの記録は、つながると見られます' : '通信できません。つながると挑戦できます'}</span>
        <PlateButton thin data-raid-reload onClick={() => { setTotals(undefined); setTick((n) => n + 1); }}>もう一度</PlateButton>
      </div>}

      <div ref={tierListRef} className={`${SCREEN_LIST_CLASS} [@media(orientation:landscape)_and_(max-height:520px)]:flex-none [@media(orientation:landscape)_and_(max-height:520px)]:overflow-visible ${compact ? 'space-y-1.5' : 'space-y-2'}`}>
        {/* 初めて読み込むあいだは、段階もライフも分からないので一覧を出さない(出すと男爵・満タンから本当の姿へ切り替わって見える) */}
        {tab === 'a' && totals === undefined && <div data-raid-jack-loading className="py-6 text-center text-[11px] text-slate-300">読み込み中…</div>}
        {!(tab === 'a' && (totals === undefined || !totalsReady)) && tiers.map((t, i) => {
          const isOpen = unlocked(i);
          // いま本当に挑める段階だけ「挑戦できる」。残り0回・期間の外・通信できない時は「解放済み」(下の挑戦ボタンと同じ条件)
          const canGo = isOpen && open && totalsReady && remaining > 0;
          // 未解放の札は低く。同じ案内の文は最初の未解放の札にだけ出す(4枚に同じ文が並んでいた・束8 r1206-011・ui-rules §0b-1・9)
          const firstLocked = tiers.findIndex((_, k) => !unlocked(k));
          const quiet = !isOpen && i !== current;
          const left = tab === 'a' ? Math.max(0, t.hp - aTotalOf(i)) : t.hp;
          const done = tab === 'a' ? aDefeated(i) : state.b.defeated.includes(t.id);
          // 大王を倒したあとの段階5は、小さなぱんぷきんが相手(共有ライフは無限・毎回ぜんかいのライフから)
          const isPumpkin = tab === 'a' && i === tiers.length - 1 && done;
          const on = i === current;
          return (
            <button type="button" key={t.id} data-raid-jack-tier={t.id} onClick={() => { touchedSel.current[tab] = true; setSel((prev) => ({ ...prev, [tab]: i })); }}
              className={`flex w-full items-center rounded-2xl text-left active:translate-y-[1px] ${compact ? 'gap-2 px-2 py-1' : 'gap-3 p-2'} ${quiet ? 'min-h-[44px] py-0.5' : ''} ${on ? 'border-2 border-[#fde047] bg-orange-950/40' : 'border border-white/10 bg-slate-900/60'}`}>
              {/* 段階ごとに見た目が変わる(オーラの炎・絵の光の色)。未解放は黒いシルエットのまま */}
              <span data-jack-aura={ev.aura && isOpen && !isPumpkin ? i + 1 : undefined} data-raid-pumpkin={isPumpkin ? 'true' : undefined} className={`relative block shrink-0 ${on ? (compact ? 'h-14 w-16' : 'h-[72px] w-20') : quiet ? (compact ? 'h-8 w-12' : 'h-10 w-16') : compact ? 'h-11 w-12' : 'h-14 w-16'}`}>
                {ev.aura && isOpen && !isPumpkin && <JackAuraLayer tier={i + 1} limit={8} />}
                {isPumpkin
                  ? <img src={ev.afterBossImg()} alt="" className={`relative mx-auto object-contain ${compact ? 'h-11 w-11' : 'h-14 w-14'}`} />
                  : <img src={ev.bossImg()} alt="" className="relative mx-auto h-full w-full object-contain"
                      style={isOpen ? (ev.aura ? { filter: raidJackAuraGlowFilter(i + 1, 0.4) } : undefined) : { filter: 'brightness(0)', opacity: 0.5 }} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-black text-white">{i + 1}. {isPumpkin ? ev.afterBoss.name : raidTierNameOf(ev, tab, i, lockedOf)}</span>
                  <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-black ${isPumpkin ? 'bg-amber-500 text-slate-950' : done ? 'bg-emerald-600 text-white' : canGo ? 'bg-orange-600 text-white' : isOpen ? 'bg-slate-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                    {isPumpkin ? ev.afterBossBadge : done ? '討伐済み' : canGo ? '挑戦できる' : isOpen ? '解放済み' : '未解放'}
                  </span>
                </div>
                {tab === 'a' ? (
                  isPumpkin ? (
                    <div data-raid-pumpkin-note className="text-[10px] leading-snug text-amber-100">{ev.afterBossNote}{totals && totals.a && totals.a[i + 1] ? `(${totals.a[i + 1].players.toLocaleString()}人が参加)` : ''}</div>
                  ) : isOpen ? (
                    <>
                      <RaidJackHpBar left={left} max={t.hp} tone={done ? 'emerald' : 'orange'} />
                      <div className="mt-0.5 text-[11px] font-bold text-slate-100">ライフ {left.toLocaleString()} / {t.hp.toLocaleString()}{totals && totals.a && totals.a[i + 1] ? `(${totals.a[i + 1].players.toLocaleString()}人が参加)` : ''}</div>
                    </>
                  ) : i === firstLocked ? <div className="truncate text-[10px] text-slate-400">{ev.lockedNote}</div> : null
                ) : (
                  <><div className="truncate text-[10px] text-slate-300">ライフ {t.hp.toLocaleString()} / 技 {t.actionCount}本</div>{!isOpen && i === firstLocked && <div className="truncate text-[10px] text-slate-400">前の段階を倒すと開きます</div>}</>
                )}
              </div>
            </button>
          );
        })}

        <div data-raid-jack-rewards className="rounded-2xl border border-white/10 bg-black/30 p-3 text-[11px] text-slate-100">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="font-black text-orange-200">{raidTierNameOf(ev, tab, current, lockedOf)}の報酬</span>
            <ChipButton data-raid-jack-reward-list-open onClick={() => setShowRewards(true)}>報酬一覧</ChipButton>
          </div>
          <RaidJackTierRewards kind={tab} index={current} claimed={state.claimed} ev={ev} />
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <div className="mb-1 flex items-baseline justify-between text-[11px]">
            <span className="font-black text-orange-200">{showAll ? 'レイドバトルの累計ダメージ(全段階の合計)' : tab === 'a' ? `${raidTierNameOf(ev, 'a', current, lockedOf)}への貢献ランキング` : '累計ダメージランキング(5段階の合計)'}</span>
            {myTotalHere > 0 && <span data-raid-jack-mine className="text-[10px] text-slate-200">あなた {myTotalHere.toLocaleString()}{ahead !== null ? `(${ahead + 1}位)` : ''}</span>}
          </div>
          {bossDownNow && (
            <div data-raid-jack-all-toggle className="mhg-seg mb-2 text-[11px] font-black" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', width: '100%' }}>
              {[[false, `${ev.lastTierWord}への貢献`], [true, '累計ダメージ']].map(([v, label]) => (
                <button type="button" key={label} data-raid-jack-all-mode={v ? 'all' : 'tier'} aria-pressed={aAll === v} onClick={() => setAAll(v)}>{label}</button>
              ))}
            </div>
          )}
          {rows === undefined && <div className="py-3 text-center text-[10px] text-slate-400">読み込み中…</div>}
          {rows === null && <div className="py-3 text-center text-[10px] text-slate-400">ランキングは準備中です</div>}
          {Array.isArray(rows) && rows.length === 0 && <div className="py-3 text-center text-[10px] text-slate-400">まだ記録がありません。1番乗りを目指そう！</div>}
          <RaidJackRankingRows rows={rows} myId={myId} renderPlace={renderPlace} renderIcon={renderIcon} cardClass={cardClass} />
        </div>
      </div>

      {/* 横の背の低い画面では挑戦のボタンを1行の低い形にして、帯が「ランキング」「報酬一覧」を隠さないようにする(#7857 点検の8) */}
      {/* 横向きの背の低い画面は画面ごと下へ送る形なので、挑戦のボタンが画面3つぶん下にあった(2026-10-27 ジン部長)。
          その画面だけ、送っても画面の下に貼り付けて、すぐ押せるようにする。後ろの一覧が透けないよう地を敷く。画面の下の余白(16px)に止まるので、その下も影で同じ地にする(影のずらしは帯の高さより小さく。大きいと帯と影のあいだに隙間ができて後ろが透ける)。縦画面は変えない */}
      <div data-raid-jack-footer className={`${SCREEN_FOOTER_CLASS} [@media(orientation:landscape)_and_(max-height:520px)]:sticky [@media(orientation:landscape)_and_(max-height:520px)]:bottom-0 [@media(orientation:landscape)_and_(max-height:520px)]:z-20 [@media(orientation:landscape)_and_(max-height:520px)]:-mx-4 [@media(orientation:landscape)_and_(max-height:520px)]:-mb-4 [@media(orientation:landscape)_and_(max-height:520px)]:px-4 [@media(orientation:landscape)_and_(max-height:520px)]:pb-3 [@media(orientation:landscape)_and_(max-height:520px)]:bg-slate-950 [@media(orientation:landscape)_and_(max-height:520px)]:shadow-[0_32px_0_0_#020617]`}>
        {/* レイドバトルは「バトル」と「モンヒロビート」の2つの挑み方(2026-10-06・ユーザー指示)。回数は同じものを使う。
            挑めないとき(開始前・未解放・倒された・回数切れ)は、これまでどおり理由を出す1つのボタンにする */}
        {tab === 'a' && open && totalsReady && isOpenTier && !closedTier && remaining > 0 && Array.isArray(ways) && ways.length > 1 ? (
          <>
          {/* 挑み方がいくつあっても回数は共通(総点検 AT-2611E-399) */}
          <div data-raid-ways-note className="mb-1 text-center text-[11px] font-bold leading-snug text-slate-200 [@media(max-height:720px)]:hidden">どれで挑んでも、今日の残り <b className="text-white">{remaining}</b> 回から1回使います</div>
          <div data-raid-ways={ways.join(' ')} className={`grid ${compact ? 'gap-1.5' : 'gap-2'} ${ways.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {ways.map((way) => {
              const w = RAID_WAY_BUTTONS[way];
              return w ? (
                <button type="button" key={way} {...{ [w.data]: true }} onClick={() => onChallenge(tab, current, way)} data-raid-way-plate={way}
                  className="mhg-plate thin" style={{ flexDirection: 'column', gap: 2, minHeight: 48, padding: '3px 3px 2px', minWidth: 0 }}>
                  <img src={w.img} alt="" draggable={false} className="block aspect-[4/3] w-full rounded-lg object-cover [@media(max-height:720px)]:aspect-[2/1] [@media(orientation:landscape)_and_(max-height:520px)]:hidden" style={{ objectPosition: w.pos }} />
                  <span className="block w-full whitespace-nowrap text-center text-[11px] font-black leading-tight tracking-tight max-[359px]:text-[10px] max-[359px]:tracking-tighter">{w.label}</span>
                </button>
              ) : null;
            })}
          </div>
          </>
        ) : tab === 'a' && open && totalsReady && isOpenTier && !closedTier && remaining > 0 && !Array.isArray(ways) && (RELEASE_FLAGS.raidJackRhythm === true || forced) ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-raid-jack-challenge onClick={() => onChallenge(tab, current, 'battle')}
              className="min-h-[48px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[44px] rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-2 text-[12px] font-black leading-tight text-white active:scale-95">バトルで<br className="[@media(orientation:landscape)_and_(max-height:520px)]:hidden" />挑戦する</button>
            <button type="button" data-raid-jack-challenge-rhythm onClick={() => onChallenge(tab, current, 'rhythm')}
              className="min-h-[48px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[44px] rounded-2xl border-2 border-fuchsia-300/70 bg-fuchsia-800 px-2 text-[12px] font-black leading-tight text-white active:scale-95">モンヒロビートで<br className="[@media(orientation:landscape)_and_(max-height:520px)]:hidden" />挑戦する</button>
          </div>
        ) : (
          <PlateButton wide data-raid-jack-challenge disabled={!open || !totalsReady || !isOpenTier || closedTier || remaining <= 0}
            onClick={() => onChallenge(tab, current, 'battle')}>
            <span style={JA_LABEL_STYLE}>{jaWrap(challengeLabel)}</span>
          </PlateButton>
        )}
      </div>
      {showRanking && <RaidJackRankingList ev={ev} lockedOf={lockedOf} eventId={eventId} initialTab={tab} initialTier={current} renderPlace={renderPlace} renderIcon={renderIcon} cardClass={cardClass} onClose={() => setShowRanking(false)} />}
      {showRewards && <RaidJackRewardList ev={ev} lockedOf={lockedOf} claimed={state.claimed} initialTab={tab} onClose={() => setShowRewards(false)} />}
    </div>
  );
};

// 編成。A: 解放済みのベースモンから / B: 編成に入れているマスモンから。勇者1体+供モン最大3体。アシカは3枚まで
// 2026-10-19 社長「パーティー選ぶときにそのまま同時に距離適性も選択できるように」「アシカの選択も忘れやすいから、パーティー選んで距離決めたあとに」:
//   ① 編成と距離: 零・近・中・遠の4つの枠に、一覧で押した子を置く(光っている枠へ入る)。最初に置いた子が勇者モン(👑で替えられる)。
//      枠と一覧に、その距離での適性(%)を出す。タクティクスは「その距離に立っている子の適性だけ」が効く(足し算にならない)
//   ② アシカ: 編成が決まってから選ぶ。ここで「この編成で挑戦する」
const RAID_JACK_RANGE_TONE = ['border-red-400/70 bg-red-600 text-white', 'border-amber-300/70 bg-amber-500 text-black', 'border-emerald-300/70 bg-emerald-600 text-white', 'border-sky-300/70 bg-sky-600 text-white'];
const raidJackAptPct = (mon, range) => aptGradeToPct((mon && mon.distAptitude && mon.distAptitude[range]) || 'C');
const RaidJackPrepScreen = ({ ev = RAID_EVENT_JACK, kind, tierIndex, candidates, teachings, onBack, onStart, restore = null, onOpenDetail, onOpenTeachingDetail }) => {
  const isB = kind === 'b';
  const [starting, setStarting] = useState(false);   // 押してから戦いが始まるまで(いまのライフを最長4秒待つ)
  const maxTeach = RAID_JACK_TEACHING_MAX;   // レイドバトルもグランドスラムも、アシカは3枚まで(数字は 35-raid-jack.jsx)
  const tier = ev.tierAt(kind, tierIndex);
  const list = Array.isArray(candidates) ? candidates : [];
  const keyOf = (mon) => String(mon.masuId || mon.id);
  const monOf = (k) => (k ? list.find((m) => keyOf(m) === k) || null : null);
  const ranges = RANGE_LABELS.map((_, i) => i);
  const [slotKeys, setSlotKeys] = useState(() => {
    const keys = restore && Array.isArray(restore.slotKeys) ? restore.slotKeys : [];
    return ranges.map((i) => (typeof keys[i] === 'string' && list.some((m) => keyOf(m) === keys[i]) ? keys[i] : null));
  });
  const [heroRange, setHeroRange] = useState(() => (restore && Number.isInteger(restore.heroRange) ? restore.heroRange : null));
  const [pickRange, setPickRange] = useState(() => { const keys = restore && Array.isArray(restore.slotKeys) ? restore.slotKeys : []; const i = ranges.findIndex((r) => !keys[r]); return i < 0 ? null : i; });
  const [step, setStep] = useState('party');
  const [teachIds, setTeachIds] = useState(() => (restore && Array.isArray(restore.teachIds)) ? restore.teachIds : (Array.isArray(teachings) ? teachings : []).slice(0, maxTeach).map((t) => t.id));
  const slotMons = slotKeys.map(monOf);
  // 勇者モンは「② 勇者モンをえらぶ」で選ぶ(2026-10-19 社長「零距離が勇者モン固定になる。距離別に決めたあとに誰を勇者モンにするかの選択で」)。置いた子が1体だけならその子
  const heroIdx = Number.isInteger(heroRange) && slotMons[heroRange] ? heroRange : (slotMons.filter(Boolean).length === 1 ? slotMons.findIndex(Boolean) : -1);
  const hero = heroIdx >= 0 ? slotMons[heroIdx] : null;
  const placedCount = slotMons.filter(Boolean).length;
  // ★オリヒメを勇者モンにしたら、勇者特性「天河の契り」の相方を、置いたほかの子から1体選ぶ(2026-10-28 社長「案イ 編成画面で選ぶ」)。
  //   レイドは配置の画面を通らないので、ここで選ばないと相方が決まらなかった。選ばなければ orihimeAutoPartnerSlot(いちばん近い子)
  const [partnerRange, setPartnerRange] = useState(() => (restore && Number.isInteger(restore.partnerRange) ? restore.partnerRange : null));
  const heroIsOrihime = !!hero && (hero.baseId || hero.id) === ORIHIME_MONSTER_ID;
  const partnerIdx = heroIsOrihime
    ? (Number.isInteger(partnerRange) && partnerRange !== heroIdx && slotMons[partnerRange] ? partnerRange : orihimeAutoPartnerSlot(slotMons, heroIdx))
    : null;
  const partnerChosen = heroIsOrihime && Number.isInteger(partnerRange) && partnerRange === partnerIdx;
  const nextEmpty = (keys, from) => { for (let n = 1; n <= 4; n++) { const r = (from + n) % 4; if (!keys[r]) return r; } return null; };
  const removeAt = (r) => {
    const next = [...slotKeys]; next[r] = null;
    setSlotKeys(next);
    if (heroRange === r) setHeroRange(null);
    if (partnerRange === r) setPartnerRange(null);   // 相方にした子を外したら、自動に戻す
    setPickRange(r);
  };
  const pickMon = (mon) => {
    const k = keyOf(mon);
    const at = slotKeys.indexOf(k);
    if (at >= 0) { removeAt(at); return; }
    const r = Number.isInteger(pickRange) && !slotKeys[pickRange] ? pickRange : nextEmpty(slotKeys, 3);
    if (r == null) return;   // 4つの枠がうまっている
    const next = [...slotKeys]; next[r] = k;
    setSlotKeys(next);
    setPickRange(nextEmpty(next, r));
  };
  const pickSlot = (r) => { if (slotKeys[r]) removeAt(r); else setPickRange(r); };
  const party = hero ? [hero, ...slotMons.filter((m, i) => m && i !== heroIdx)] : [];
  // 詳細の窓に出す「どの段から始まり、いつ強くなるか」。数字は戦闘の中身と同じ定数から作る(60-app.jsx の raidJack の開始処理)
  const teachGrowTurns = RAID_JACK_LEVEL_UP_TURNS.slice(0, RAID_JACK_TEACHING_MAX_LEVEL);
  const teachDetailInfo = isB
    ? { startLevel: RAID_JACK_TEACHING_MAX_LEVEL, note: `このイベントでは Lv.${RAID_JACK_TEACHING_MAX_LEVEL}(最大)から始まります。戦闘中は成長しません` }
    : { startLevel: 0, note: `このイベントでは Lv.0 から始まり、${teachGrowTurns.join('・')}ターン目に1段階ずつ強くなります(最大 Lv.${RAID_JACK_TEACHING_MAX_LEVEL})` };
  const toggleTeach = (id) => setTeachIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : (prev.length >= maxTeach ? (maxTeach === 1 ? [id] : prev) : [...prev, id])));
  const faceOf = (mon, cls) => {
    // 本番のプロフィールのアイコンと同じ見え方(拡大・位置の調整つき)にそろえる
    const face = friendsFaceIconOf(mon.baseId || mon.id);
    return face
      ? <BreederIcon src={face.src} id={face.id} className={`${cls} bg-slate-800`} />
      : <img src={mon.faceIconUrl || mon.iconUrl || mon.imgUrl} alt="" className={`${cls} rounded-full bg-slate-800 object-contain`} />;
  };
  const pctTone = (v) => (v > 0 ? 'text-emerald-300' : v < 0 ? 'text-rose-300' : 'text-slate-300');
  const rangeChip = (r, extra = '') => <span className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full border px-0.5 text-[9px] font-black leading-none ${RAID_JACK_RANGE_TONE[r]} ${extra}`}>{RANGE_LABELS[r]}</span>;
  // 選ぶときにモンスターの詳細(ステータス・技・適性など)を見られる(2026-10-05・ユーザー指示)。
  // 詳細のボタンは、選ぶボタンの入れ子にならないよう、外側のdivの右上に重ねて置く(押しても選択は変わらない)
  const tile = (mon) => {
    const k = keyOf(mon);
    const at = slotKeys.indexOf(k);
    const role = at < 0 ? null : 'placed';
    const showR = at >= 0 ? at : pickRange;
    const pct = Number.isInteger(showR) ? raidJackAptPct(mon, showR) : null;
    return (
    <div key={k} className="relative">
    <button type="button" onClick={() => pickMon(mon)} data-raid-mon={k} data-raid-mon-role={role || undefined} data-raid-mon-range={at >= 0 ? at : undefined} aria-pressed={!!role}
      className={`flex w-full flex-col items-center rounded-xl border-2 p-1 text-center active:scale-95 ${role ? 'border-sky-300 bg-sky-950/60' : 'border-white/10 bg-slate-900/60'}`}>
      {faceOf(mon, 'h-12 w-12')}
      <RaidJackFitName label={mon.name} />
      {/* タイプの印(2026-10-19・社長「タイプわかるようにしてほしい」)。札が狭いのでメインだけ。サブは詳細(i)に出る */}
      {monsterTypeProtoOn() && (() => { const t = MONSTER_TYPES[monsterTypeOf(mon.baseId || mon.id).main]; return t ? <span data-raid-mon-type={monsterTypeOf(mon.baseId || mon.id).main} className="mt-0.5 flex w-full items-center justify-center gap-px truncate rounded-full border border-white/15 bg-black/30 px-0.5 text-[8px] font-black leading-[12px] tracking-tight text-slate-200"><span aria-hidden="true">{cardIconNode(t.icon, 8)}</span>{t.label}</span> : null; })()}
      {/* 置いた距離(置いていなければ、いま光っている枠の距離)での適性 */}
      {pct != null && <span data-raid-mon-apt={showR} className="mt-0.5 flex items-center gap-0.5">{rangeChip(showR)}<span className={`text-[9px] font-black tabular-nums ${pctTone(pct)}`}>{formatAptPct(pct)}</span></span>}
    </button>
    {role && <span aria-hidden="true" className="pointer-events-none absolute -left-1 -top-1 rounded-full border border-sky-200 bg-sky-600 px-1 text-[9px] font-black leading-[14px] text-white shadow">{RANGE_LABELS[at]}に置いた</span>}
    {typeof onOpenDetail === 'function' && (
      <button type="button" data-raid-detail={k} aria-label={`${mon.name}の詳細を見る`} onClick={(e) => { e.stopPropagation(); onOpenDetail(mon); }}
        className="mh-hit-expand absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-sky-300/60 bg-slate-800 text-[11px] font-black leading-none text-sky-200 shadow active:scale-90">i</button>
    )}
    </div>
    );
  };
  // 距離の枠。① 光っている枠が「次に押した子が入る先」。うまった枠を押すと外れる。② 押した子が勇者モンになる
  const slot = (r) => {
    const mon = slotMons[r];
    const active = step === 'party' && !mon && pickRange === r;
    const isHero = mon && step !== 'party' && r === heroIdx;
    const heroPick = step === 'hero' && !!mon;
    const pct = mon ? raidJackAptPct(mon, r) : null;
    return (
      <div key={r} className="relative min-w-0">
        <button type="button" data-raid-slot={r} data-raid-slot-active={active ? 'true' : undefined} onClick={() => { if (step === 'hero') { if (mon) { if (r !== heroRange) setPartnerRange(null); setHeroRange(r); } return; } if (step === 'teach') { setStep('hero'); return; } pickSlot(r); }}
          data-raid-slot-hero={isHero ? 'true' : undefined} disabled={step === 'hero' && !mon}
          aria-label={step === 'party' ? (mon ? `${RANGE_LABELS[r]}距離の${mon.name}を外す` : `${RANGE_LABELS[r]}距離に置くモンスターを選ぶ`) : (mon ? `${mon.name}を勇者モンにする` : `${RANGE_LABELS[r]}距離は空き`)}
          className={`flex w-full min-w-0 flex-col items-center rounded-xl border-2 p-1 ${mon ? 'pb-2.5' : ''} text-center active:scale-95 ${active ? 'border-orange-300 bg-orange-900/40 shadow-[0_0_10px_rgba(253,186,116,.55)]' : mon ? (isHero ? 'border-amber-300 bg-amber-900/50 shadow-[0_0_10px_rgba(252,211,77,.55)]' : heroPick ? 'border-amber-200/50 bg-sky-950/40' : 'border-sky-300/60 bg-sky-950/40') : 'border-dashed border-white/20 bg-slate-900/40'}`}>
          <span className="flex items-center gap-0.5">{rangeChip(r)}<span className="text-[9px] font-black text-slate-200">距離</span></span>
          {mon ? faceOf(mon, 'mt-0.5 h-10 w-10 [@media(max-height:640px)]:h-8 [@media(max-height:640px)]:w-8') : <span className={`mt-0.5 flex h-10 w-10 [@media(max-height:640px)]:h-8 [@media(max-height:640px)]:w-8 items-center justify-center rounded-full border border-dashed text-[16px] font-black ${active ? 'border-orange-200 text-orange-100' : 'border-white/25 text-slate-500'}`}>+</span>}
          <RaidJackFitName label={mon ? mon.name : (active ? 'ここに入る' : '空き')} />
          <span data-raid-slot-apt={mon ? r : undefined} className={`text-[10px] font-black leading-tight tabular-nums ${mon ? pctTone(pct) : 'text-slate-600'}`}>{mon ? formatAptPct(pct) : '—'}</span>
          {mon && step === 'party' && <span aria-hidden="true" className="absolute right-1 top-[18px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-700 text-[9px] font-black leading-none text-slate-100">×</span>}
        </button>
        {isHero && <span aria-hidden="true" className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200 bg-amber-500 px-1 text-[9px] font-black leading-[14px] text-black shadow">👑勇者</span>}
        {heroPick && !isHero && <span aria-hidden="true" className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/30 bg-slate-800 px-1 text-[9px] font-black leading-[14px] text-slate-200 shadow">押して👑</span>}
      </div>
    );
  };
  const guide = step === 'hero' ? (hero ? `${hero.name}が勇者モンです。ほかのモンスターを押すと替えられます` : '勇者モンにするモンスターを、上の枠から1体選んでください')
    : placedCount === 0 ? '好きな距離の枠を押してから、下の一覧で置くモンスターを選んでください(どの順でもOK)'
    : Number.isInteger(pickRange) && placedCount < 4 ? `次は${RANGE_LABELS[pickRange]}距離(ほかの枠を押すとそこに置けます)。全部で${1 + RAID_JACK_ALLY_MAX}体まで`
    : '置けました。枠を押すとそのモンスターを外せます。勇者モンは次で選びます';
  // ②の説明と、挑戦回数の説明。横向きの背の低い画面では、下の「詳しく」にたたんで出す(2026-10-28・844×390 で
  //   オリヒメの相方の行が増えたぶん、下の欄の高さがほぼ0になって読めなかった。ジン部長)
  const heroAboutText = '戦いの主役になる1体で、勇者特性が効きます。ちから・丈夫さは、モンスターごとに自分の値で戦います。勇者モンを置いた距離から戦いが始まります。狙われやすさは、モンスターのタイプで決まります。';
  const raidRuleText = `ライフ ${tier.hp.toLocaleString()} / 技 ${tier.actionCount}本 / 20ターンで終わります。始めると今日の挑戦回数を1回使います。途中でやめても回数は戻りませんが、そこまでのダメージは記録されます。`;
  const partyRow = (
    // 一覧の流れる枠の外に置いて、画面の上に固定する(2026-10-19 社長「編成のとこは固定にしたほうが見やすいんじゃない？」)。
    // 背の低い端末(高さ640以下)は、説明の行を畳み・案内を1行にして、下の一覧が2行以上見える高さを残す
    <section className="mb-2 shrink-0 rounded-2xl border border-orange-300/30 bg-black/30 p-2 [@media(max-height:640px)]:mb-1 [@media(max-height:640px)]:py-1.5" data-raid-party>
      <div className={`mb-1 flex flex-wrap items-baseline gap-x-1 text-[11px] font-black text-orange-200 ${step === 'hero' ? '[@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`}>いまの編成と距離<span className="text-[9px] font-normal text-slate-300 [@media(max-height:640px)]:hidden">%はその距離での適性(その距離に立つモンスターのぶんだけ効きます)</span></div>
      <div className="grid grid-cols-4 gap-1.5 pb-1.5 pt-1">{ranges.map((r) => slot(r))}</div>
      {/* 背の低い端末は2行まで(1行だと 320 で「…置く子をえ…」と切れた。2026-10-27 カゲあつくん) */}
      {step !== 'teach' && <div data-raid-guide title={guide} className={`mt-1.5 rounded-lg bg-orange-950/40 px-2 py-1 text-[10px] font-bold text-orange-100 [@media(max-height:640px)]:mt-1 [@media(max-height:640px)]:line-clamp-2 [@media(max-height:640px)]:py-0.5 [@media(max-height:640px)]:leading-snug ${step === 'hero' ? '[@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`} style={JA_LABEL_STYLE}>{jaWrap(guide)}</div>}
      {/* 天河の契りの相方(オリヒメが勇者モンのとき)。背の低い横向きでも高さを足しすぎないよう、案内の下に1行で並べる(2026-10-28) */}
      {step === 'hero' && heroIsOrihime && Number.isInteger(partnerIdx) && (
        <div data-raid-orihime-partner-row className="mt-1 flex items-center gap-1 text-[10px] font-black text-sky-100">
          <span className="shrink-0">🎐相方{partnerChosen ? '' : '(自動)'}</span>
          {ranges.filter((r) => r !== heroIdx && slotMons[r]).map((r) => (
            <button key={r} type="button" data-raid-orihime-partner-pick={r} aria-pressed={partnerIdx === r} onClick={() => setPartnerRange(r)}
              className={`flex min-h-[32px] min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border-2 px-1 active:scale-95 ${partnerIdx === r ? 'border-sky-300 bg-sky-800/70 text-white' : 'border-white/10 bg-slate-900/60 text-slate-200'}`}>
              {rangeChip(r)}<span className="min-w-0 truncate">{slotMons[r].masuName || slotMons[r].name}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
  return (
    <div data-mh-screen className={`${SCREEN_SHELL_CLASS} overflow-hidden`} data-raid-jack-prep data-raid-prep-step={step}>
      <ScreenHead wrapTitle title={`${tier.name}に挑む`} icon={ev.icon} accent="text-orange-200" onBack={step === 'teach' ? () => setStep('hero') : step === 'hero' ? () => setStep('party') : onBack}
        note={step === 'teach' ? '③ アシカを選ぶ' : step === 'hero' ? '② 勇者モンを選ぶ' : `① ${isB ? 'マスモン' : 'ベースモン'}を距離に置く・20ターン勝負`} />
      {partyRow}
      {/* 根のすぐ下の1つの箱に、一覧と下のボタンを入れる(低い横画面で左右2列になる。前は一覧が細い帯で札が見えなかった。2026-12-22 総点検205) */}
      <div className={SCREEN_LIST_PANE_CLASS}>
      <div className={`${SCREEN_LIST_CLASS} space-y-3`} data-raid-prep-list>
        {step === 'party' && (
        <section className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <div className="mb-1 text-[11px] font-black text-orange-200">モンスター<span className="ml-1 text-[9px] font-normal text-slate-300">押すと上の光っている距離に入ります。右上の <b className="text-sky-200">i</b> で詳細が見られます</span></div>
          <div className="grid grid-cols-4 gap-1.5 pt-1 min-[360px]:grid-cols-5">
            {list.map((mon) => tile(mon))}
          </div>
          {list.length === 0 && <div className="py-2 text-center text-[10px] text-slate-400">編成できるモンスターがいません</div>}
        </section>
        )}
        {step === 'hero' && (
        <section className="rounded-2xl border border-amber-300/30 bg-black/30 p-3 text-[10px] leading-relaxed text-slate-200 [@media(orientation:landscape)_and_(max-height:520px)]:hidden" data-raid-hero-step>
          <div className="mb-1 text-[11px] font-black text-amber-200">👑 勇者モンとは</div>
          <div>{heroAboutText}</div>
        </section>
        )}
        {/* 横向きの背の低い画面だけ: 上の説明と下の挑戦回数の説明を、1行の「詳しく」にたたむ。縦向きは今のまま */}
        {step === 'hero' && (
        <details className="hidden rounded-2xl border border-amber-300/30 bg-black/30 px-3 py-0 text-[10px] leading-relaxed text-slate-200 [@media(orientation:landscape)_and_(max-height:520px)]:block" data-raid-hero-step-compact>
          <summary className="flex min-h-[30px] cursor-pointer list-none items-center gap-1 text-[11px] font-black text-amber-200">👑 勇者モンとは・挑戦回数<span className="ml-auto text-[10px] font-bold text-slate-300">詳しく ▾</span></summary>
          <div className="mt-1">{heroAboutText}</div>
          <div className="mt-1 pb-1 text-slate-300">{raidRuleText}</div>
        </details>
        )}
        {step === 'hero' && heroIsOrihime && (
        <section className="rounded-2xl border border-sky-300/40 bg-sky-950/30 p-3 text-[10px] leading-relaxed text-slate-200 [@media(max-height:640px)]:hidden" data-raid-orihime-partner>
          <div className="mb-1 text-[11px] font-black text-sky-200">🎐 相方を選ぶ(天河の契り)</div>
          <div className="mb-1.5" style={JA_WRAP_STYLE}>{jaWrap(`上の「🎐相方」で、${hero.masuName || hero.name}の相方を1体えらびます。相方との距離の差(1〜3)で効き目が変わります。えらばなければ、いちばん近いモンスターが相方になります。`)}</div>
          {!Number.isInteger(partnerIdx) && <div className="text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('ほかの距離にもモンスターを置くと、相方を選べます。')}</div>}
          {Number.isInteger(partnerIdx) && <div className="mt-1 text-[9px] text-sky-100">{partnerChosen ? '相方' : '相方(自動)'}: {slotMons[partnerIdx].masuName || slotMons[partnerIdx].name}・距離の差 {Math.abs(partnerIdx - heroIdx)}</div>}
        </section>
        )}
        {step === 'teach' && (
        <section className="rounded-2xl border border-white/10 bg-black/30 p-3" data-raid-teach-step>
          <div className="mb-1 text-[11px] font-black text-orange-200">アシカ({maxTeach}つまで)<span className="ml-1 text-[9px] text-slate-300">{teachIds.length} / {maxTeach}</span>{typeof onOpenTeachingDetail === 'function' && <span className="ml-1 text-[9px] font-normal text-slate-300">右上の <b className="text-sky-200">i</b> で効果が見られます</span>}</div>
          <div className="text-[9px] text-slate-300">{isB ? '最大レベルから始まります(戦闘中は成長しません)' : '固有技は3・5・8・11ターン目に2段階ずつ、アシカは3・5ターン目に1段階ずつ強くなります(3枚まで選べます)'}</div>
          <div className="mt-1 grid grid-cols-4 gap-1.5">
            {(Array.isArray(teachings) ? teachings : []).map((t) => (
              <div key={t.id} className="relative">
              <button type="button" data-raid-teach={t.id} onClick={() => toggleTeach(t.id)}
                className={`flex w-full flex-col items-center rounded-xl border-2 p-1 text-center active:scale-95 ${teachIds.includes(t.id) ? 'border-orange-300 bg-orange-950/50' : 'border-white/10 bg-slate-900/60'}`}>
                {/* 手札のカードと同じ見え方(きき のように全身の絵は、カード用の拡大・位置の補正で顔に寄せる) */}
                {cardIconNode(t.icon, 40, t.id)}
                <RaidJackFitName label={t.baseName} />
              </button>
              {/* アシカの効果も見られるようにする(2026-10-13・ユーザー指示)。モンスターの札と同じ右上の i。押しても選ぶ/外すは変わらない */}
              {typeof onOpenTeachingDetail === 'function' && (
                <button type="button" data-raid-teach-detail={t.id} aria-label={`${t.baseName}の効果を見る`} onClick={(e) => { e.stopPropagation(); onOpenTeachingDetail(t, teachDetailInfo); }}
                  className="mh-hit-expand absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-sky-300/60 bg-slate-800 text-[11px] font-black leading-none text-sky-200 shadow active:scale-90">i</button>
              )}
              </div>
            ))}
          </div>
        </section>
        )}
        <div className={`rounded-2xl border border-white/10 bg-black/30 p-3 text-[10px] text-slate-300 ${step === 'hero' ? '[@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`}>
          {raidRuleText}
        </div>
      </div>
      <div className={SCREEN_FOOTER_CLASS}>
        {step === 'party' ? (
          <button type="button" data-raid-prep-next disabled={placedCount === 0} onClick={() => setStep('hero')}
            className="w-full min-h-[48px] rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-3 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400">
            {placedCount > 0 ? '次へ(勇者モンを選ぶ)' : '距離にモンスターを置いてください'}
          </button>
        ) : (
          <div className="flex gap-2">
            <button type="button" data-raid-prep-back onClick={() => setStep(step === 'teach' ? 'hero' : 'party')}
              className="min-h-[48px] shrink-0 rounded-2xl border-2 border-white/15 bg-slate-800 px-3 text-[12px] font-black text-slate-100 active:scale-95">{step === 'teach' ? '← 勇者モン' : '← 置き直す'}</button>
            {step === 'hero' ? (
              <button type="button" data-raid-prep-hero-next disabled={!hero} onClick={() => setStep('teach')}
                className="min-h-[48px] flex-1 rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-3 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400">
                {hero ? '次へ(アシカを選ぶ)' : '勇者モンを選んでください'}
              </button>
            ) : (
              <button type="button" data-raid-prep-start disabled={!hero || starting}
                onClick={() => { setStarting(true); Promise.resolve(onStart({ party, teachingIds: teachIds, slots: slotMons, heroSlot: heroIdx, partnerSlot: partnerIdx, restore: { slotKeys, heroRange: heroIdx, teachIds, partnerRange } })).catch(() => {}).then(() => setStarting(false)); }}
                className="min-h-[48px] flex-1 rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-3 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400">
                {starting ? '準備しています…' : 'この編成で挑戦する'}
              </button>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
