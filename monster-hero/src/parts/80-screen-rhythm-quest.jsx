// ==================== ビートクエストの画面と、演奏の上の戦いの絵(2026-12-11 段1) ====================
// 計算は 39-beat-quest.jsx。台帳 r1211-019・r1211-020・r1211-022。
// ・入口まとめ(RhythmBeatHubScreen): モード選びの「ダンジョン」「無限回廊」の2枚を1枚にまとめ、開くとダンジョン・無限回廊・ビートクエストを選ぶ。
//   見る印(mh_beat_quest_preview_proto)の端末だけ。印が無い端末は今の2枚のまま(12/14 4時のダンジョン v2 の見え方は変えない)
// ・ビートクエストの画面(BeatQuestScreen): 3体のパーティ・今週のボス・難易度・始める・前の戦いの結果
// ・演奏の上の絵(BeatQuestPlayFx): ボスの絵はレーンの奥(ノーツの下の層)、パーティ・字幕・倍率は判定線の下。ノーツと判定の上には札を重ねない
// 保存は新しいキー2つ(mh_beat_quest_party_v1・mh_beat_quest_best_v1)だけ。今の自己ベスト・全国ランキング・バトルのマスモンには書かない

// 公開の印(BEAT_QUEST_RELEASE・39-beat-quest.jsx)か、デバッグの見る印を入れた端末だけ開く
const BEAT_QUEST_PREVIEW_KEY = 'mh_beat_quest_preview_proto';
const beatQuestPreviewOn = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem(BEAT_QUEST_PREVIEW_KEY) === '1'; } catch (_) { return false; } };
const beatQuestOpen = () => BEAT_QUEST_RELEASE === true || beatQuestPreviewOn();

// ── 保存の窓口(読み書きは1本の列に並べる) ──
const BEAT_QUEST_STORE = (() => {
  let state = { party: beatQuestNormalizeParty(null), best: beatQuestNormalizeBest(null), gear: beatQuestNormalizeGear(null), loadout: {}, last: null };
  let loaded = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (_) { /* 画面側の失敗で保存を止めない */ } });
  const readAll = async () => {
    const [party, best, gearRaw, loadoutRaw] = await Promise.all([
      storeGet(BEAT_QUEST_PARTY_KEY, null).catch(() => null),
      storeGet(BEAT_QUEST_BEST_KEY, null).catch(() => null),
      storeGet(BEAT_QUEST_GEAR_KEY, null).catch(() => null),
      storeGet(BEAT_QUEST_LOADOUT_KEY, null).catch(() => null),
    ]);
    const gear = beatQuestNormalizeGear(gearRaw);
    return { party: beatQuestNormalizeParty(party), best: beatQuestNormalizeBest(best), gear, loadout: beatQuestNormalizeLoadout(loadoutRaw, gear), last: state.last };
  };
  return {
    get: () => state,
    load() { chain = chain.then(async () => { try { state = await readAll(); } catch (_) { /* 既定のまま */ } loaded = true; emit(); }); return chain; },
    // fn(いまの状態) → { party?, best?, last? }(書き換える物だけ)
    update(fn) {
      chain = chain.then(async () => {
        if (!loaded) { try { state = await readAll(); } catch (_) { /* 既定のまま */ } loaded = true; }
        const patch = fn(state);
        if (!patch) return;
        const next = { ...state, ...patch };
        if ('party' in patch) await storeSet(BEAT_QUEST_PARTY_KEY, patch.party);
        if ('best' in patch) await storeSet(BEAT_QUEST_BEST_KEY, patch.best);
        if ('gear' in patch) await storeSet(BEAT_QUEST_GEAR_KEY, patch.gear);
        if ('loadout' in patch) await storeSet(BEAT_QUEST_LOADOUT_KEY, patch.loadout);
        state = next; emit();
      });
      return chain;
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
const useBeatQuestStore = () => {
  const [s, setS] = React.useState(BEAT_QUEST_STORE.get());
  React.useEffect(() => { const off = BEAT_QUEST_STORE.subscribe(setS); BEAT_QUEST_STORE.load(); return off; }, []);
  return s;
};

// 落とし物を1つ受け取る(持ち物がいっぱいなら受け取らない)
const beatQuestTakeDrop = (baseId) => BEAT_QUEST_STORE.update((s) => {
  if (!s.last || s.last.dropTaken || !Array.isArray(s.last.drops) || !s.last.drops.includes(baseId) || !BEAT_QUEST_GEAR_BY_ID[baseId]) return null;
  if (s.gear.items.length >= BEAT_QUEST_GEAR_MAX) return null;
  const uid = `q${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const b = BEAT_QUEST_GEAR_BY_ID[baseId];
  return { gear: { items: [...s.gear.items, { uid, base: b.id, rarity: b.rarity, isNew: true }] }, last: { ...s.last, dropTaken: true, took: baseId } };
});
// 装備を付ける・外す(uid が null なら外す)
const beatQuestEquip = (memberKey, slotId, uid) => BEAT_QUEST_STORE.update((s) => {
  const loadout = {};
  for (const [k, v] of Object.entries(s.loadout)) { const o = { ...v }; for (const sl of BEAT_QUEST_GEAR_SLOTS) if (uid && o[sl.id] === uid) delete o[sl.id]; loadout[k] = o; }
  const mine = { ...(loadout[memberKey] || {}) };
  if (uid) mine[slotId] = uid; else delete mine[slotId];
  loadout[memberKey] = mine;
  return { loadout: beatQuestNormalizeLoadout(loadout, s.gear) };
});

// 戦いを終えたとき(本体の onComplete から)。経験値を足し、今週の最大ダメージを覚え、結果を画面へ渡す
const beatQuestFinishBattle = async (result, quest) => {
  if (!quest || !quest.cfg) return null;
  const sum = beatQuestSummarize(quest.cfg, quest.live, result);
  await BEAT_QUEST_STORE.update((s) => {
    const members = s.party.members.map((m, i) => ({ ...m, exp: m.exp + (sum.exp[i] || 0) }));
    const bank = { ...s.party.bank }; members.forEach((m) => { bank[beatQuestMemberKey(m)] = m.exp; });
    const week = beatQuestWeekKey();
    const best0 = beatQuestNormalizeBest(s.best, week);
    const best = { ...best0, best: Math.max(best0.best, sum.dealt), wins: best0.wins + (sum.won ? 1 : 0), plays: best0.plays + 1 };
    const lvUp = members.map((m, i) => beatQuestLevelOf(m.exp).lv - beatQuestLevelOf(s.party.members[i].exp).lv);
    // 落とし物の候補(3つから1つ選ぶ。選ぶまではこの回の画面だけに持つ)
    const drops = beatQuestDropChoices(sum.won, quest.cfg.drop || 0);
    return { party: { members, bank }, best, last: { ...sum, newBest: sum.dealt > best0.best, lvUp, drops, dropTaken: false } };
  });
  return sum;
};

const BEAT_QUEST_CSS = `
.mhbq{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#f1f5f9;background:radial-gradient(120% 60% at 50% 0%,rgba(239,68,68,.22),transparent 60%),#0b0620}
.mhbq-body{flex:1;min-height:0;overflow-y:auto;padding:0 16px 12px;display:flex;flex-direction:column;gap:8px}
.mhbq-boss{position:relative;flex:1 0 190px;min-height:190px;border-radius:16px;border:1px solid #3b3566;background:#140f2a;overflow:hidden}
.mhbq-boss img.art{position:absolute;right:4%;bottom:0;height:92%;max-width:70%;object-fit:contain;image-rendering:auto}
.mhbq-boss .tag{position:absolute;left:12px;top:12px;max-width:52%}
.mhbq-boss .tag small{display:block;font-size:11px;font-weight:700;color:#fca5a5}
.mhbq-boss .tag b{display:block;font-size:20px;font-weight:900;line-height:1.3}
.mhbq-boss .tag span{display:block;margin-top:4px;font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-boss .tag .weak{display:inline-block;margin-top:4px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:900;line-height:20px;color:#0b0620}
.mhbq-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-mem{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:112px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36;color:#fff;box-shadow:0 3px 0 #0e0a20}
.mhbq-mem:active{transform:translateY(3px);box-shadow:none}
.mhbq-mem .pos{font-size:10px;font-weight:700;color:#94a3b8}
.mhbq-mem img{width:44px;height:44px;border-radius:12px;border:2px solid;background:#0f0b22;object-fit:cover}
.mhbq-mem b{max-width:100%;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-mem small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.mhbq-mem .bar{width:70%;height:4px;border-radius:999px;background:#2a2340;overflow:hidden}
.mhbq-mem .bar i{display:block;height:100%;background:#a78bfa}
.mhbq-diff{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-diff button{min-height:44px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#e2e8f0;font-size:13px;font-weight:900;box-shadow:0 2px 0 #0e0a20}
.mhbq-diff button[aria-pressed="true"]{border:2px solid #fde047;color:#fff;transform:translateY(2px);box-shadow:none}
.mhbq-best{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhbq-best small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-best b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-ft{display:flex;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px))}
.mhbq-ft > *{flex:1}
.mhbq-hub{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding-bottom:calc(8px + var(--mh-sa-bottom,0px))}
.mhbq-hubcard{display:block;width:100%;text-align:left;color:#fff;box-shadow:0 4px 0 #0e0a20}
.mhbq-hubcard:active{transform:translateY(4px);box-shadow:none}
.mhbq-boss .tag .title{font-size:20px;color:#fde68a;font-style:italic;margin-bottom:8px}
.mhbq-hubcard .go{position:absolute;left:12px;bottom:12px;padding:0 12px;border-radius:12px;background:#f59e0b;color:#2a0e02;font-size:13px;font-weight:900;line-height:32px;box-shadow:0 3px 0 #7a3412}
.mhbq-art{display:block;width:44px;height:44px;border-radius:12px;border:2px solid;background:#0f0b22;overflow:hidden}
.mhbq-pick-h{margin:8px 0 4px;font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-pick-h:first-child{margin-top:0}
.mhbq-gear{display:flex;align-items:center;gap:8px;width:100%;min-height:64px;padding:8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 2px 0 #0e0a20}
button.mhbq-gear:active{transform:translateY(2px);box-shadow:none}
.mhbq-gear.on{border:2px solid #fde047}
.mhbq-gear.dim{opacity:.5}
.mhbq-gear.empty{justify-content:center;text-align:center}
.mhbq-gear .gi{flex:0 0 44px;width:44px;height:44px;border-radius:12px;border:2px solid;background:#0f0b22;overflow:hidden}
.mhbq-gear .gi img{width:100%;height:100%;object-fit:contain}
.mhbq-gear .gt{min-width:0;display:flex;flex-direction:column}
.mhbq-gear .gt b{font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-gear .gt small{font-size:10px;font-weight:700}
.mhbq-gear .gain{font-size:11px;font-weight:700;color:#a7f3d0;line-height:1.4}
.mhbq-gear .cost{font-size:11px;font-weight:700;color:#fca5a5;line-height:1.4}
.mhbq-drops{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.mhbq-memsheet{display:flex;flex-direction:column;gap:4px}
.mhbq-memsheet .head{display:flex;align-items:center;gap:8px}
.mhbq-memsheet .head .nm{flex:1;min-width:0;display:flex;flex-direction:column}
.mhbq-memsheet .head .nm b{font-size:16px;font-weight:900}
.mhbq-memsheet .head .nm small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-memsheet .head img,.mhbq-memsheet .head .mhbq-art{width:44px;height:44px;border-radius:12px;border:2px solid;object-fit:cover}
.mhbq-memsheet .list{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.mhbq-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-res{display:flex;flex-direction:column;gap:8px;align-items:stretch}
.mhbq-res .band{padding:8px 12px;border-radius:14px;text-align:center;font-size:24px;font-weight:900;background:#3b0d0d;border:2px solid #fde047}
.mhbq-res .band.lose{background:#1e1a36;border-color:#3b3566;font-size:20px}
.mhbq-res .cells{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-res .cells div{padding:8px 4px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;text-align:center}
.mhbq-res .cells small{display:block;font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-res .cells b{display:block;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-res .note{font-size:11px;font-weight:700;color:#fde047;text-align:center}
`;

// 顔の絵(味方モンスターの顔。無ければ全身)
const beatQuestFaceSrc = (sp) => { const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null; return m ? (m.faceIconUrl || m.iconUrl || m.imgUrl || '') : ''; };
const beatQuestMonName = (sp) => { const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null; return m ? m.name : sp; };
const BEAT_QUEST_POS_LABEL = Object.freeze(['左', '中', '右']);
const beatQuestSongOf = (boss) => (typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find((s) => s.songId === boss.songId) : null);

// ── 入口まとめ(モード選びの1枚) ──
// 見る印の端末だけ、RhythmDungeonModeTiles の代わりに出す(77-screen-rhythm-multi.jsx は今のまま RhythmDungeonModeTiles を呼ぶ)
const RhythmBeatHubTile = ({ onHub }) => {
  const tile = 'mhms-card mhms-in col-span-2 flex min-h-[64px] min-w-0 flex-col items-start justify-center gap-0.5 px-3 text-left text-white active:scale-[.97] portrait:min-h-[36px] portrait:flex-row portrait:items-center portrait:gap-1.5 portrait:py-0.5';
  return (
    <button data-rhythm-mode-hub type="button" onClick={onHub} className={tile}
      style={{ background: 'linear-gradient(135deg,#4c1d95,#312e81 55%,#1e1b4b)', boxShadow: 'inset 0 0 0 2px #a78bfa,inset 0 1px 0 rgba(255,255,255,.35)' }}>
      <span aria-hidden="true" className="mhms-mark" style={{ color: 'rgba(196,181,253,.2)' }}>DUNGEON</span>
      <b className="relative block whitespace-nowrap text-[18px] font-black italic leading-tight text-amber-200 portrait:text-[15px]">ビートダンジョン</b>
      <small className="relative block whitespace-nowrap text-[10px] font-black leading-tight text-violet-200">クエスト・ダンジョン・無限回廊</small>
    </button>
  );
};

// ── 入口まとめの画面(ダンジョン・無限回廊・ビートクエストを選ぶ) ──
const RhythmBeatHubScreen = ({ onBack, onQuest, onDungeon, onEndless }) => {
  const st = typeof useRhythmDungeonStore === 'function' ? useRhythmDungeonStore() : null;
  const week = typeof rhythmDungeonWeekKey === 'function' ? rhythmDungeonWeekKey(Date.now()) : beatQuestWeekKey();
  const left = st && typeof rhythmDungeonLeft === 'function' && typeof RHYTHM_DUNGEON_TIER_IDS !== 'undefined' ? RHYTHM_DUNGEON_TIER_IDS.reduce((n, id) => n + rhythmDungeonLeft(st.daily, id), 0) : null;
  const e = st && st.best ? st.best.endless : null; const depth = e && e.week === week ? e.weekDepth : 0;
  const boss = beatQuestWeeklyBoss();
  const q = useBeatQuestStore();
  return (
    <div data-mh-screen data-rhythm-hub className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="ビートダンジョン" onBack={onBack} backLabel="モード選びへ" />
      <style>{BEAT_QUEST_CSS}</style>
      <div className="mhbq-hub overflow-y-auto">
        {/* 主役: 今週のボスの大きな札(押すとビートクエスト) */}
        <button type="button" data-rhythm-hub-quest className="mhbq-boss mhbq-hubcard" onClick={onQuest}>
          <img className="art" src={boss.img} alt="" draggable={false} />
          <div className="tag"><b className="title">ビートクエスト</b><small>今週のボス</small><b>{boss.name}</b>
            <span>{q.best.best > 0 ? `今週の最大 ${q.best.best.toLocaleString()}` : 'マスモンとノーツで戦う'}</span></div>
          <span className="go">戦いへ ▶</span>
        </button>
        <PlaceRow cols={2}>
          <PlaceTile data-rhythm-hub-dungeon tone="navy" shape="small" onClick={onDungeon} label="ダンジョン" sub={left === null ? '' : `今日あと ${left}回`} />
          <PlaceTile data-rhythm-hub-endless tone="leaf" shape="small" onClick={onEndless} label="無限回廊" sub={depth > 0 ? `今週の最深 B${depth}` : 'どこまでも潜る'} />
        </PlaceRow>
      </div>
    </div>
  );
};

// 隊員の絵。育てたマスモンから連れてきた子は染めた色のまま全身、種族の子は顔
const BeatQuestMemberArt = ({ m, color }) => {
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[m.sp] : null;
  if (m.colors && m.colors.length && mon && typeof DyedMonsterImage === 'function') {
    return <span className="mhbq-art" style={{ borderColor: color }}><DyedMonsterImage baseId={m.sp} src={mon.imgUrl} masuColors={m.colors} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></span>;
  }
  return <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} style={{ borderColor: color }} />;
};
// 選ぶ窓の1枚(どの札も 絵・名前・Lv と属性・必殺の名前 の4行)
const BeatQuestPickCard = ({ pick, party, slot, onPick }) => {
  const key = beatQuestMemberKey(pick);
  const now = party.members.find((m) => beatQuestMemberKey(m) === key);
  const lv = beatQuestLevelOf(now ? now.exp : party.bank[key] || 0).lv;
  const sp = beatQuestSpeciesOf(pick.sp); const e = BEAT_QUEST_ELEMENTS[sp.el];
  const on = beatQuestMemberKey(party.members[slot]) === key;
  return (
    <button type="button" className="mhbq-mem" aria-pressed={on} style={on ? { border: '2px solid #fde047' } : null} onClick={() => onPick(pick)}>
      <BeatQuestMemberArt m={pick} color={e.color} />
      <b>{pick.name || beatQuestMonName(pick.sp)}</b>
      <small>Lv.{lv} {e.label}</small>
      <small>{sp.skillName}</small>
    </button>
  );
};

// 装備の札(絵・名前・レア度・得・引き換え)。どの札も同じ4行
const BEAT_QUEST_RARITY_COLOR = Object.freeze({ N: '#94a3b8', U: '#60a5fa', R: '#c084fc', L: '#fde047' });
const BeatQuestGearCard = ({ base, on = false, dim = false, onClick = null, ...rest }) => {
  if (!base) return null;
  const col = BEAT_QUEST_RARITY_COLOR[base.rarity];
  const body = (<>
    <span className="gi" style={{ borderColor: col }}><img src={base.art} alt="" draggable={false} /></span>
    <span className="gt"><b>{base.name}</b><small style={{ color: col }}>{BEAT_QUEST_RARITY_BY_ID[base.rarity].name}・{BEAT_QUEST_GEAR_SLOTS.find((x) => x.id === base.slot).name}</small>
      <span className="gain">{base.gain}</span><span className="cost">{base.cost || '—'}</span></span>
  </>);
  const cls = `mhbq-gear${on ? ' on' : ''}${dim ? ' dim' : ''}`;
  return onClick ? <button type="button" className={cls} onClick={onClick} {...rest}>{body}</button> : <div className={cls} {...rest}>{body}</div>;
};
// マスモンの札を押したときの窓: 替える・装備3枠
const BeatQuestMemberSheet = ({ st, slot, onClose, onSwap }) => {
  const m = st.party.members[slot]; const key = beatQuestMemberKey(m);
  const stats = beatQuestMemberStats(m); const e = BEAT_QUEST_ELEMENTS[stats.el];
  const [pickGear, setPickGear] = React.useState(null);
  const mine = st.loadout[key] || {};
  const byUid = new Map(st.gear.items.map((it) => [it.uid, it]));
  const usedBy = {}; for (const [k, v] of Object.entries(st.loadout)) for (const u of Object.values(v)) usedBy[u] = k;
  return (
    <ModalSheet title={`${BEAT_QUEST_POS_LABEL[slot]}のレーン`} onClose={onClose}>
      <div data-beat-quest-member className="mhbq-memsheet">
        <div className="head"><BeatQuestMemberArt m={m} color={e.color} />
          <span className="nm"><b>{m.name || beatQuestMonName(m.sp)}</b><small>Lv.{stats.lv} {e.label}・攻撃 {stats.atk}・体力 {stats.hp}</small>
            <small>技 {stats.arts.length ? stats.arts.map((id) => BEAT_QUEST_ARTS.find((a) => a.id === id).name).join('・') : 'なし(Lv.5 で覚える)'}</small></span>
          <PlateButton thin data-beat-quest-swap onClick={onSwap}>替える</PlateButton></div>
        {BEAT_QUEST_GEAR_SLOTS.map((sl) => {
          const it = byUid.get(mine[sl.id]); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
          return (
            <div key={sl.id} className="slot">
              <p className="mhbq-pick-h">{sl.name}</p>
              {b ? <BeatQuestGearCard base={b} on data-beat-quest-gear-slot={sl.id} onClick={() => setPickGear(pickGear === sl.id ? null : sl.id)} />
                : <button type="button" className="mhbq-gear empty" data-beat-quest-gear-slot={sl.id} onClick={() => setPickGear(pickGear === sl.id ? null : sl.id)}><span className="gt"><b>なし</b></span></button>}
              {pickGear === sl.id ? (
                <div className="list">
                  {b ? <PlateButton thin onClick={() => { void beatQuestEquip(key, sl.id, null); setPickGear(null); }}>外す</PlateButton> : null}
                  {st.gear.items.filter((x) => BEAT_QUEST_GEAR_BY_ID[x.base].slot === sl.id && x.uid !== mine[sl.id]).map((x) => (
                    <BeatQuestGearCard key={x.uid} base={BEAT_QUEST_GEAR_BY_ID[x.base]} dim={!!usedBy[x.uid]} onClick={() => { void beatQuestEquip(key, sl.id, x.uid); setPickGear(null); }} />
                  ))}
                  {!st.gear.items.some((x) => BEAT_QUEST_GEAR_BY_ID[x.base].slot === sl.id && x.uid !== mine[sl.id]) ? <p className="mhbq-pick-h">持っていない(戦いの後の落とし物で手に入る)</p> : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </ModalSheet>
  );
};

// ── ビートクエストの画面 ──
const BeatQuestScreen = ({ onBack, onPlay }) => {
  const st = useBeatQuestStore();
  const boss = beatQuestWeeklyBoss();
  const song = beatQuestSongOf(boss);
  const [diff, setDiff] = React.useState('HARD');
  const [pickSlot, setPickSlot] = React.useState(null);
  const [memberSlot, setMemberSlot] = React.useState(null);
  const [showLast, setShowLast] = React.useState(true);
  const party = st.party;
  const el = BEAT_QUEST_ELEMENTS[boss.weak];
  // pick … { sp } (種族)か { sp, from, name, colors }(育てたマスモンの見た目と名前の写し)
  const setMember = (slot, pick) => BEAT_QUEST_STORE.update((s) => {
    const members = s.party.members.map((m) => ({ ...m }));
    const bank = { ...s.party.bank };
    members.forEach((m) => { const k = beatQuestMemberKey(m); bank[k] = Math.max(bank[k] || 0, m.exp); });
    const key = beatQuestMemberKey(pick);
    const other = members.findIndex((m, i) => i !== slot && beatQuestMemberKey(m) === key);
    // 同じ子は1体まで。もう並んでいたら入れ替える
    if (other >= 0) members[other] = { ...members[slot] };
    members[slot] = { ...pick, exp: bank[key] || 0 };
    return { party: { members, bank } };
  });
  // 育てたマスモン(バトルの保存 mh_masu_mons は読むだけ。写すのは種族・名前・染めた色だけ)
  const [masu, setMasu] = React.useState([]);
  React.useEffect(() => {
    if (pickSlot === null) return undefined;
    let alive = true;
    storeGet('mh_masu_mons', []).then((list) => {
      if (!alive) return;
      const out = (Array.isArray(list) ? list : []).filter((x) => x && typeof x.id === 'string' && beatQuestSpeciesOf(x.baseId))
        .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)).slice(0, 30)
        .map((x) => ({ sp: x.baseId, from: String(x.id).slice(0, 64), name: typeof x.name === 'string' ? x.name.trim().slice(0, 12) : '', colors: typeof getMasuColors === 'function' ? getMasuColors(x) : [] }));
      setMasu(out);
    }).catch(() => {});
    return () => { alive = false; };
  }, [pickSlot]);
  const start = () => {
    if (!song) return;
    const chart = song.difficulties && song.difficulties[diff];
    const difficulty = typeof RHYTHM_DIFFICULTIES !== 'undefined' ? RHYTHM_DIFFICULTIES.find((d) => d.id === diff) : { id: diff };
    if (!chart || !difficulty) return;
    const gearFx = party.members.map((m) => beatQuestGearFx(st.loadout, st.gear, beatQuestMemberKey(m)));
    const cfg = beatQuestBattleConfig({ party, boss, chart, difficultyId: diff, gearFx });
    setShowLast(false);
    onPlay(song, difficulty, { damageScale: 1, quest: { cfg, live: beatQuestLiveStart(cfg) } });
  };
  const last = showLast ? st.last : null;
  const lastBoss = last ? BEAT_QUEST_BOSS_BY_ID[last.bossId] : null;
  return (
    <div data-mh-screen data-beat-quest className="mhbq"><style>{BEAT_QUEST_CSS}</style>
      <div style={{ padding: '8px 16px 0' }}><ScreenHead title="ビートクエスト" onBack={onBack} backLabel="ダンジョンへ" compact /></div>
      <div className="mhbq-body overflow-y-auto">
        {last && lastBoss ? (
          <div data-beat-quest-result className="mhbq-res">
            <div className={`band${last.won ? '' : ' lose'}`}>{last.won ? `${lastBoss.name} 撃破!` : `${lastBoss.name} に逃げられた`}</div>
            <div className="cells">
              <div><small>与えたダメージ</small><b>{last.dealt.toLocaleString()}</b></div>
              <div><small>防いだ</small><b>{last.guarded}</b></div>
              <div><small>必殺</small><b>{last.skills}</b></div>
            </div>
            {last.newBest ? <p className="note">今週の最大ダメージを更新</p> : null}
            {Array.isArray(last.drops) && last.drops.length ? (
              <div data-beat-quest-drops>
                <p className="mhbq-pick-h">{last.dropTaken ? '受け取った' : '落とし物(1つ選ぶ)'}</p>
                <div className="mhbq-drops">
                  {last.drops.map((id) => <BeatQuestGearCard key={id} base={BEAT_QUEST_GEAR_BY_ID[id]} on={last.took === id} dim={last.dropTaken && last.took !== id} onClick={last.dropTaken ? null : () => { void beatQuestTakeDrop(id); }} />)}
                </div>
              </div>
            ) : null}
            {last.lvUp && last.lvUp.some((n) => n > 0) ? <p className="note">{last.lvUp.every((n) => n > 0) ? '3体ともレベルアップ' : `${party.members.map((m, i) => (last.lvUp[i] > 0 ? beatQuestMonName(m.sp) : '')).filter(Boolean).join('・')} がレベルアップ`}</p> : null}
          </div>
        ) : null}
        <div data-beat-quest-boss className="mhbq-boss">
          <img className="art" src={boss.img} alt="" draggable={false} />
          <div className="tag"><small>今週のボス</small><b>{boss.name}</b><span>{song ? song.displayName : ''}</span>
            {el ? <span className="weak" style={{ background: el.color }}>弱点 {el.label}</span> : null}</div>
        </div>
        <div data-beat-quest-party className="mhbq-party">
          {party.members.map((m, i) => {
            const s = beatQuestMemberStats(m), lv = beatQuestLevelOf(m.exp), e = BEAT_QUEST_ELEMENTS[s.el];
            return (
              <button key={i} type="button" data-beat-quest-slot={i} className="mhbq-mem" onClick={() => setMemberSlot(i)}>
                <span className="pos">{BEAT_QUEST_POS_LABEL[i]}のレーン</span>
                <BeatQuestMemberArt m={m} color={e.color} />
                <b>{m.name || beatQuestMonName(m.sp)}</b>
                <small>Lv.{lv.lv} {e.label}</small>
                <small data-beat-quest-gear-count>装備 {Object.keys(st.loadout[beatQuestMemberKey(m)] || {}).length}/3</small>
                <span className="bar"><i style={{ width: `${lv.need ? Math.round((lv.into / lv.need) * 100) : 100}%` }} /></span>
              </button>
            );
          })}
        </div>
        <div data-beat-quest-diff className="mhbq-diff">
          {BEAT_QUEST_DIFFS.map((d) => <button key={d} type="button" aria-pressed={diff === d} onClick={() => setDiff(d)}>{d}</button>)}
        </div>
        <div className="mhbq-best"><small>今週の最大ダメージ</small><b>{st.best.best.toLocaleString()}</b></div>
      </div>
      <div className="mhbq-ft"><PlateButton data-beat-quest-start disabled={!song} onClick={start}>戦う ▶</PlateButton></div>
      {memberSlot !== null ? <BeatQuestMemberSheet st={st} slot={memberSlot} onClose={() => setMemberSlot(null)} onSwap={() => { setPickSlot(memberSlot); setMemberSlot(null); }} /> : null}
      {pickSlot !== null ? (
        <ModalSheet title={`${BEAT_QUEST_POS_LABEL[pickSlot]}のレーンのマスモン`} onClose={() => setPickSlot(null)}>
          {masu.length ? <p className="mhbq-pick-h">育てたマスモン(見た目と名前だけ・強さは Lv.1 から)</p> : null}
          {masu.length ? (
            <div data-beat-quest-pick-masu className="mhbq-pick">
              {masu.map((x) => <BeatQuestPickCard key={x.from} pick={x} party={party} slot={pickSlot} onPick={(p) => { void setMember(pickSlot, p); setPickSlot(null); }} />)}
            </div>
          ) : null}
          <p className="mhbq-pick-h">種族から</p>
          <div data-beat-quest-pick className="mhbq-pick">
            {BEAT_QUEST_SPECIES_IDS.map((sp) => <BeatQuestPickCard key={sp} pick={{ sp }} party={party} slot={pickSlot} onPick={(p) => { void setMember(pickSlot, p); setPickSlot(null); }} />)}
          </div>
        </ModalSheet>
      ) : null}
    </div>
  );
};

// ── 演奏の上の戦いの絵 ──
// quest … { cfg, live }。getMs … いまの曲の時刻(ミリ秒)。light … 軽量モード(玉と数字を出さない)
// 毎コマの書き換えは React を通さず、この部品の中の要素だけを直接書き換える(演奏の重さを増やさない)
const BeatQuestPlayFx = ({ quest, getMs, light = false }) => {
  const hostRef = React.useRef(null);
  React.useEffect(() => {
    const host = hostRef.current; if (!host || !quest || !quest.cfg) return undefined;
    const cfg = quest.cfg, live = quest.live, area = host.parentElement;
    if (typeof window !== 'undefined') window.__mhBeatQuest = quest; // 撮る道具(tools/mode/beat-quest-shots.js)が戦いの結果を作るときに読む
    const boss = BEAT_QUEST_BOSS_BY_ID[cfg.bossId] || BEAT_QUEST_BOSSES[0];
    const lanes = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
    let raf = 0, seen = live.seq, shake = 0, stop = false;
    const mk = (tag, css, html = '') => { const el = document.createElement(tag); el.style.cssText = css; if (html) el.innerHTML = html; return el; };
    // ボスの絵(ノーツの下の層)。演奏の場所の箱の中で、背景より上・レーンより下
    const art = mk('img', 'position:absolute;left:50%;top:1%;width:78%;max-width:420px;transform:translateX(-50%);opacity:.6;z-index:0;pointer-events:none;object-fit:contain;transform-origin:50% 60%');
    art.src = boss.img; art.alt = ''; art.setAttribute('data-beat-quest-art', '');
    area.insertBefore(art, area.firstChild);
    const ui = mk('div', 'position:absolute;inset:0;z-index:30;pointer-events:none;font-family:inherit');
    host.appendChild(ui);
    const bar = mk('div', 'position:absolute;left:8px;top:84px;width:150px;padding:6px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(10,8,24,.8)',
      `<div style="color:#fff;font:900 13px/1.3 sans-serif;white-space:nowrap">${boss.name}<span data-q-tag style="color:#fca5a5;font:700 10px/1 sans-serif;margin-left:4px">ボス</span></div>
       <div style="margin-top:4px;height:8px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden"><i data-q-bhp style="display:block;height:100%;width:100%;background:#ef4444"></i></div>
       <div data-q-bnum style="color:#fde2e2;font:700 10px/1.4 sans-serif;font-variant-numeric:tabular-nums"></div>
       <div data-q-next style="color:#cbd5e1;font:700 10px/1.4 sans-serif;display:flex;gap:3px;align-items:center"></div>`);
    bar.setAttribute('data-beat-quest-bossbar', '');
    ui.appendChild(bar);
    const $ = (s) => ui.querySelector(s);
    let geo = null;
    const party = mk('div', 'position:absolute;left:0;right:0;height:80px'); party.setAttribute('data-beat-quest-party-hud', ''); ui.appendChild(party);
    const faces = cfg.members.map((m) => {
      const e = BEAT_QUEST_ELEMENTS[m.el];
      const d = mk('div', 'position:absolute;width:96px;margin-left:-48px;text-align:center',
        `<div data-f style="width:44px;height:44px;margin:0 auto;border-radius:12px;border:2px solid ${e.color};background:#1e1a36;overflow:hidden"><img src="${beatQuestFaceSrc(m.sp)}" alt="" style="width:100%;height:100%;object-fit:cover"></div>
         <div style="height:6px;margin:4px 24px 0;border-radius:999px;background:#2a2340;overflow:hidden"><i data-g style="display:block;height:100%;width:0;background:${e.color}"></i></div>
         <div style="color:#e2e8f0;font:700 10px/1.4 sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${String(m.name || beatQuestMonName(m.sp)).replace(/[<>&"]/g, '')} Lv.${m.lv}</div>`);
      party.appendChild(d); return { d, f: d.querySelector('[data-f]'), g: d.querySelector('[data-g]') };
    });
    const php = mk('div', 'position:absolute;left:16px;right:104px;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden', '<i data-q-php style="display:block;height:100%;width:100%;background:#34d399"></i>');
    const mult = mk('div', 'position:absolute;right:16px;color:#fde047;font:900 20px/1 sans-serif;font-variant-numeric:tabular-nums');
    const cap = mk('div', 'position:absolute;left:12px;right:12px;height:30px;border-radius:12px;color:#fff;font:900 13px/28px sans-serif;text-align:center;white-space:nowrap;overflow:hidden;display:none');
    cap.setAttribute('data-beat-quest-cap', '');
    ui.appendChild(php); ui.appendChild(mult); ui.appendChild(cap);
    const lines = Array.from({ length: BEAT_QUEST_SLOTS + 1 }, () => { const l = mk('div', 'position:absolute;width:4px;margin-left:-2px;border-radius:2px;height:220px;background:linear-gradient(rgba(147,197,253,0),#93c5fd);opacity:0'); ui.appendChild(l); return l; });
    const moving = [];
    // 判定線の位置とレーンの区切りを測る(演奏の場所の大きさが変わったら測り直す)
    const measure = () => {
      const r = area.getBoundingClientRect(), lineEl = area.querySelector('[data-rhythm-judgment-line]');
      if (!lineEl || !r.height) return null;
      const lr = lineEl.getBoundingClientRect(), y = lr.top + lr.height / 2 - r.top, yr = y / r.height;
      const bx = (k) => (typeof rhythmProjectBoundary === 'function' ? rhythmProjectBoundary(k, yr) : k / lanes) * r.width;
      const per = lanes / BEAT_QUEST_SLOTS;
      return { w: r.width, h: r.height, y, slotX: (i) => (bx(i * per) + bx((i + 1) * per)) / 2, cut: (k) => bx(k * per) };
    };
    const place = () => {
      geo = measure(); if (!geo) return;
      party.style.top = `${Math.round(geo.y + 14)}px`;
      faces.forEach((f, i) => { f.d.style.left = `${Math.round(geo.slotX(i))}px`; });
      // 判定線の下が狭い画面(320×568 など)では、字幕を体力の棒の行に重ねて出し、出ている間は棒と倍率を隠す
      geo.compact = geo.h - geo.y < 156;
      php.style.top = `${Math.round(geo.y + 96)}px`; mult.style.top = `${Math.round(geo.y + 90)}px`;
      cap.style.top = `${Math.round(geo.compact ? geo.y + 88 : Math.min(geo.h - 34, geo.y + 116))}px`;
      lines.forEach((l, k) => { l.style.left = `${Math.round(geo.cut(k))}px`; l.style.top = `${Math.round(geo.y - 220)}px`; });
    };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null; if (ro) ro.observe(area);
    place();
    const bossPoint = () => { const a = art.getBoundingClientRect(), r = area.getBoundingClientRect(); return { x: a.left - r.left + a.width / 2, y: a.top - r.top + a.height * 0.42 }; };
    const pop = (text, x, y, big, color) => {
      const el = mk('div', `position:absolute;left:${Math.round(x)}px;top:${Math.round(y)}px;transform:translate(-50%,0);color:${color || '#fff'};font:900 ${big ? 24 : 16}px/1 sans-serif;-webkit-text-stroke:3px #1a1030;paint-order:stroke;font-variant-numeric:tabular-nums;white-space:nowrap`);
      el.textContent = text; ui.appendChild(el); moving.push({ el, t0: performance.now(), dur: 600, upd: (u) => { el.style.marginTop = `${-30 * u}px`; el.style.opacity = String(1 - u * u); } });
    };
    let cut = null;
    const onFx = (fx) => {
      if (!geo) return;
      if (fx.k === 'hit') {
        shake = Math.max(shake, 0.35);
        if (light) return;
        const b = bossPoint(), x0 = geo.slotX(fx.slot), y0 = geo.y + 36, side = fx.slot === 0 ? -1 : fx.slot === 2 ? 1 : (fx.id % 2 ? -1 : 1);
        const dot = mk('div', `position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:999px;background:${BEAT_QUEST_ELEMENTS[cfg.members[fx.slot].el].color}`);
        ui.appendChild(dot);
        moving.push({ el: dot, t0: performance.now(), dur: 280, upd: (u) => { dot.style.left = `${x0 + (b.x - x0) * u}px`; dot.style.top = `${y0 + (b.y - y0) * u - Math.sin(u * Math.PI) * 30}px`; },
          done: () => pop(fx.v.toLocaleString(), b.x + side * 80, b.y + 80, false, fx.weak ? '#fde047' : '#fff') });
      } else if (fx.k === 'guard') {
        const ring = mk('div', `position:absolute;left:${Math.round(geo.slotX(fx.slot))}px;top:${Math.round(geo.y)}px;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:999px;border:3px solid #93c5fd`);
        ui.appendChild(ring); moving.push({ el: ring, t0: performance.now(), dur: 350, upd: (u) => { ring.style.transform = `scale(${0.7 + u * 0.6})`; ring.style.opacity = String(1 - u); } });
      } else if (fx.k === 'hurt') {
        const f = faces[fx.slot]; if (f) { f.f.style.background = '#7f1d1d'; setTimeout(() => { f.f.style.background = '#1e1a36'; }, 180); }
      } else if (fx.k === 'skill') {
        const m = cfg.members[fx.slot];
        if (cut) cut.remove();
        cut = mk('div', `position:absolute;left:12px;right:12px;top:${Math.round(geo.y + 10)}px;height:${Math.max(80, Math.round(geo.h - geo.y - 22))}px;border-radius:16px;border:2px solid #fde047;background:#3b0d0d;overflow:hidden`,
          `<img src="${(ALL_PLAYER_MONSTERS[m.sp] || {}).imgUrl || beatQuestFaceSrc(m.sp)}" alt="" style="position:absolute;left:8px;bottom:-6px;height:118px">
           <div style="position:absolute;right:16px;top:20px;color:#fff;font:900 24px/1.2 sans-serif;-webkit-text-stroke:4px #7c2d12;paint-order:stroke">${m.skillName}</div>
           <div style="position:absolute;right:16px;top:58px;color:#fde047;font:900 16px/1.2 sans-serif">${fx.kind === 'heal' ? `体力 +${fx.v}` : fx.kind === 'stall' ? '次の攻撃を止めた' : '必殺!'}</div>`);
        ui.appendChild(cut);
        const c = cut; moving.push({ el: c, t0: performance.now(), dur: 1200, upd: (u) => { c.style.opacity = u > 0.85 ? String((1 - u) / 0.15) : '1'; }, done: () => { if (fx.kind === 'blast') { const b = bossPoint(); pop(fx.v.toLocaleString(), b.x, b.y + 60, true, '#fde047'); shake = 1; } } });
      }
    };
    const tick = () => {
      if (stop) return;
      const ms = typeof getMs === 'function' ? getMs() : 0;
      while (seen < live.seq) { const fx = live.fx.find((f) => f.id === seen + 1); seen += 1; if (fx) onFx(fx); }
      // ボスの札
      $('[data-q-bhp]').style.width = `${Math.max(0, (live.bossHp / cfg.bossMax) * 100)}%`;
      $('[data-q-bnum]').textContent = `${Math.round(live.bossHp).toLocaleString()} / ${cfg.bossMax.toLocaleString()}`;
      const rage = ms >= cfg.rageAt;
      $('[data-q-tag]').textContent = live.bossHp <= 0 ? '撃破' : rage ? '本気' : 'ボス';
      const ng = beatQuestNextGuard(cfg, live, ms), until = ng ? ng.g.a - ms : Infinity;
      const pips = 4, lit = !ng ? 0 : until <= 0 ? pips : Math.max(0, Math.min(pips, pips - Math.ceil(until / 4000)));
      $('[data-q-next]').innerHTML = `次の攻撃 ${Array.from({ length: pips }, (_, k) => `<b style="display:inline-block;width:8px;height:8px;border-radius:999px;border:1px solid ${k < lit ? '#fecaca' : '#6b6399'};background:${k < lit ? '#f87171' : '#3b3566'}"></b>`).join('')}`;
      // 守るノーツの時間と予告
      const guardNow = !!beatQuestGuardAt(cfg, live, ms), warn = ng && until > 0 && until <= BEAT_QUEST_WARN_MS;
      lines.forEach((l) => { l.style.opacity = guardNow || warn ? '1' : '0'; });
      const prev = cfg.guards.filter((g, i) => g.b <= ms && ms - g.b < 1200 && !live.stalled.has(i)).length > 0;
      let text = '', red = false;
      if (live.bossHp <= 0) text = `${boss.name} 撃破!`;
      else if (guardNow || warn) { text = 'ボスの攻撃! 守るノーツで防ぐ'; red = true; }
      else if (prev) text = `防いだ ×${live.guarded}`;
      cap.style.display = text ? 'block' : 'none'; cap.textContent = text;
      const hideRow = !!(geo && geo.compact && text); php.style.visibility = hideRow ? 'hidden' : 'visible'; mult.style.visibility = hideRow ? 'hidden' : 'visible';
      cap.style.background = red ? '#7f1d1d' : 'rgba(0,0,0,.78)'; cap.style.border = `1px solid ${red ? '#fca5a5' : 'rgba(255,255,255,.3)'}`;
      // パーティ
      $('[data-q-php]').style.width = `${(live.partyHp / cfg.partyMax) * 100}%`;
      mult.innerHTML = `<small style="font:700 11px/1 sans-serif;color:#e2e8f0;margin-right:4px">倍率</small>×${beatQuestComboMul(live.combo).toFixed(1)}`;
      faces.forEach((f, i) => { f.g.style.width = `${Math.round(live.gauges[i] * 100)}%`; f.f.style.boxShadow = live.gauges[i] >= 0.95 ? '0 0 0 2px #fde047' : 'none'; });
      // ボスのゆれ・本気
      shake = Math.max(0, shake - 0.08);
      art.style.filter = rage ? 'saturate(1.6) hue-rotate(-20deg)' : '';
      art.style.opacity = live.bossHp <= 0 ? '.18' : rage ? '.72' : '.6';
      art.style.transform = `translateX(-50%) translate(${((ms * 7) % 10 - 5) * shake}px,${((ms * 3) % 6 - 3) * shake}px)${rage ? ` scale(${1.05 + Math.sin(ms / 160) * 0.02})` : ''}`;
      const now = performance.now();
      for (let k = moving.length - 1; k >= 0; k--) { const o = moving[k], u = Math.min(1, (now - o.t0) / o.dur); o.upd(u); if (u >= 1) { o.el.remove(); moving.splice(k, 1); if (o.done) o.done(); } }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { stop = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); art.remove(); ui.remove(); };
  }, [quest, getMs, light]);
  return <div ref={hostRef} data-beat-quest-fx aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30 }} />;
};
