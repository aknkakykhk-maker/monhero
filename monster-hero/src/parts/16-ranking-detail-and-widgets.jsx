// ランキングの記録に載せる部位別の色を作る。
// colors は「何番目の部位か」を位置で表す配列なので、空きを詰めてはいけない。
// 詰めると ["青", 未設定, "青"] が ["青","青"] になり、2番目の部位まで染まって
// 3番目が元の色のまま残る(実際の染色と違う色でランキングに出る)。
// 部位数ぶんの長さに揃え、未設定は null で埋めて位置を保つ。
const rankingPartyColors = (baseId, colors) => {
  const raw = Array.isArray(colors) ? colors : [];
  return Array.from({ length: dyeRegionCount(baseId) }, (_, i) => raw[i] || null);
};
// ランキングの記録に載せる「マスモンの詳細」。編成の詳細から1体ずつ、育て方まで見られるようにする。
// 記録が重くならないよう、表示に必要な最小限だけを送る。技の中身はどの端末も同じデータを
// 持っているので、継承した固有技も元のモンスターIDとレベルだけ送り、見る側で組み立て直す
// (1体あたり数百バイト。以前ここへ画像を入れて読み込みが終わらなくなったことがあるため、
//  「同梱してあるもの(絵・技のデータ)は送らない」という方針を守る)。
// ===== 合体履歴 =====
// 実際に保存されているのは executeMasuFusion が積む
//   { subName, subBaseId, subBondLevel, xpGained, inherited, timestamp }
// の6項目だけ。ここではそれを表示できる形へそろえるだけで、無い項目は null のままにする
// (推測で埋めると「実際には残っていない履歴」を作ってしまう)。
// 継承した固有技そのものは履歴に持っていないが、継承したのは必ず相手の種の固有技なので、
// 主が持っている inheritedUniques から同じ種のものを探し、無ければ種の固有技を出す。
const normalizeFusionHistory = (masu) => {
  const raw = Array.isArray(masu?.fusionHistory) ? masu.fusionHistory : [];
  const inheritedList = Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : [];
  const posNum = (v) => (Number.isFinite(Number(v)) && Number(v) > 0) ? Math.floor(Number(v)) : null;
  return raw.map((entry, index) => {
    const e = (entry && typeof entry === 'object') ? entry : {};
    const subBaseId = (typeof e.subBaseId === 'string' && ALL_PLAYER_MONSTERS[e.subBaseId]) ? e.subBaseId : null;
    const subName = (typeof e.subName === 'string' && e.subName.trim()) ? e.subName.trim() : null;
    const inherited = e.inherited === true;
    let inheritedUnique = null;
    if (inherited && subBaseId) {
      // 主が今も持っている継承技のうち、同じ種から来たもの。見つかればそのときの名前・Lvが分かる
      const owned = inheritedList.find(u => u && u.monId === subBaseId && (!subName || !u.sourceMasuName || u.sourceMasuName === subName))
        || inheritedList.find(u => u && u.monId === subBaseId);
      inheritedUnique = owned || ALL_PLAYER_MONSTERS[subBaseId]?.unique || null;
    }
    const subBondLevel = posNum(e.subBondLevel);
    const xpGained = posNum(e.xpGained);
    const timestamp = posNum(e.timestamp);
    return {
      order: index + 1,                 // 何回目の合体か(古いほうが1)
      subName, subBaseId,
      subBaseName: subBaseId ? ALL_PLAYER_MONSTERS[subBaseId].name : null,
      subBondLevel, xpGained, inherited, inheritedUnique, timestamp,
      // 中身のある履歴かどうか。合体回数しか残っていない古いランキング記録は
      // 「{}」が回数ぶん並ぶだけなので、それを架空の履歴として描かないための目印
      hasDetail: !!(subBaseId || subName || subBondLevel != null || xpGained != null || timestamp != null),
    };
  });
};
const fusionHistoryHasDetail = (list) => Array.isArray(list) && list.some(h => h && h.hasDetail);
// 記録に載せる合体履歴の上限。1件60バイト前後なので、ここを外すと4体ぶんで記録が一気に重くなる。
// 実際の合体回数は fusionCount にそのまま残すので、上限を超えても回数は正しく出せる
const RANKING_FUSION_MAX = 12;
// v1: 育て方(ステータス・間合い適性・固有技Lv)＋合体回数だけ
// v2: 記録時点の総合力(power)と、合体履歴の中身(fusion)を追加。v1の項目はそのまま残す
// v3: 転生回数、v4: 保存済みの転生育成ボーナスと合体継承回数を追加
// v5: 超越(transcended とその強化ぶん)を追加。
//     ここが抜けていたため、ランキング一覧は絆Lv.410なのに「詳細」を開くと
//     Lv.400/400 MAX になる、という食い違いが出ていた。レベル上限は
//     masuLevelCapLimit() が「超越済みなら500、未超越なら400」で決めるので、
//     記録から組み立て直した個体に超越の印が無いと未超越として400へ丸められる。
//     同じ理由で超越強化で振ったぶんのステータスも詳細に出ていなかった。
const RANKING_DETAIL_VERSION = 6;
const rankingMasuDetail = (masu) => {
  if (!masu) return null;
  const sp = masu.statPoints || {};
  const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const inherited = (Array.isArray(masu.inheritedUniques) ? masu.inheritedUniques : []).map((unique, index) => {
    const monId = unique && unique.monId;
    if (!monId) return null;
    return { monId, level: resolveInheritedUniqueLevel(masu, unique, index) };
  }).filter(Boolean);
  return {
    v: RANKING_DETAIL_VERSION,
    name: typeof masu.name === 'string' ? masu.name.slice(0, 24) : null,
    bondXp: num(masu.bondXp),
    rebirthCount: num(masu.rebirthCount),
    // 転生回数。詳細の上部サマリーで「転生 +N」を出すのに要る
    reincarnateCount: num(masu.reincarnateCount),
    reincarnateBonusPoints: ownReincarnateBonusPoints(masu),
    inheritedReincarnateBonusPoints: inheritedReincarnateBonusPointsOf(masu),
    inheritedReincarnateCount: inheritedReincarnateCountOf(masu),
    levelCap: num(masu.levelCap) || null,
    // 超越(v5)。levelCap だけでは足りない。超越済みかどうかでレベル上限そのものが
    // 400/500 と変わるため、印が無いと Lv.400 へ丸められてしまう。
    // 既定値(未超越・0・空)のときは項目ごと入れない。読む側(rankingDetailToMasu)は
    // 項目が無い記録を既定値で読むので、見え方は変わらないまま記録だけ小さくなる
    ...(isTranscended(masu) ? { transcended: true } : {}),
    ...(num(masu.transcendPoints) > 0 ? { transcendPoints: num(masu.transcendPoints) } : {}),
    ...(Object.values(normalizeTranscendStatPoints(masu.transcendStatPoints)).some(v => v > 0)
      ? { transcendStatPoints: normalizeTranscendStatPoints(masu.transcendStatPoints) } : {}),
    ...(normalizeTranscendAptBoosts(masu.transcendAptBoosts).some(v => v > 0)
      ? { transcendAptBoosts: normalizeTranscendAptBoosts(masu.transcendAptBoosts) } : {}),
    // 魂格(v6)。未使用Pは保存せず、記録時の段階・全振り分け・使用済みPだけ固定する。
    ...(normalizeSoulRankStage(masu.soulRankStage) > 0
      ? { soulRankStage: normalizeSoulRankStage(masu.soulRankStage) } : {}),
    ...(Object.keys(normalizeSoulTraitLevels(masu.soulTraitLevels)).length > 0
      ? { soulTraitLevels: normalizeSoulTraitLevels(masu.soulTraitLevels) } : {}),
    ...(soulTraitSpentPoints(masu) > 0 ? { soulSpentPoints: soulTraitSpentPoints(masu) } : {}),
    // 固有技のオリジナル強化に使った固有技Pの合計(2026-11-07 社長「ランキングの詳細に1つだけ足す」)。積んでいなければ入れない。
    // 種類ごとの中身は送らない(合計1つだけ)。読む側は項目が無い記録を0として読む
    ...(uniqueSkillBoostSpentPoints(masu) > 0 ? { uniqueBoostSpent: uniqueSkillBoostSpentPoints(masu) } : {}),
    statPoints: { hp: num(sp.hp), atk: num(sp.atk), def: num(sp.def), guts: num(sp.guts) },
    // 間合い適性は「グレードの文字」の配列(['C','M','C','C'] など)。数値ではないので
    // 数に直そうとすると全部0になり、ランキング側だけ全距離Cに見えてしまう
    distApt: Array.isArray(masu.distApt) ? masu.distApt.slice(0, 4).map(g => DIST_APTITUDE_GRADES.includes(g) ? g : 'C') : null,
    distAptPoints: num(masu.distAptPoints),
    uniqueLevel: num(masu.uniqueSkillLevels?.own),
    inherited,
    fusionCount: Array.isArray(masu.fusionHistory) ? masu.fusionHistory.length : 0,
    // 記録した時点の総合力。あとで種のバランスを変えても、過去の記録の数字が動かないようにする。
    // 計算は必ず共通の monsterPowerOf を通す(ランキング専用の式は作らない)
    power: (() => { const p = monsterPowerOf(mergeMasuIntoMon(masu)); return Number.isFinite(p) && p > 0 ? p : null; })(),
    // 合体履歴。技の中身・絵はどの端末も持っているので、相手の種のIDだけ送って見る側で組み立てる。
    // 空の項目は入れない(1件でも小さくするため)。新しいほうを残したいので後ろから切り出す
    fusion: normalizeFusionHistory(masu).filter(h => h.hasDetail).slice(-RANKING_FUSION_MAX).map(h => {
      const out = {};
      if (h.subBaseId) out.b = h.subBaseId;
      if (h.subName) out.n = h.subName.slice(0, 12);
      if (h.subBondLevel != null) out.l = h.subBondLevel;
      if (h.xpGained != null) out.x = h.xpGained;
      if (h.inherited) out.i = 1;
      if (h.timestamp != null) out.t = Math.floor(h.timestamp / 1000); // 秒で持つ(ミリ秒は要らない)
      return out;
    }),
  };
};
// 記録の詳細を、モンスター詳細の表示に使う「マスモン相当」の形へ戻す。
// 壊れた記録・知らないモンスターが入っていても落ちないよう、すべて既定値へ倒す。
const rankingDetailToMasu = (baseId, detail, colors) => {
  if (!detail || typeof detail !== 'object' || !baseId) return null;
  const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const sp = detail.statPoints || {};
  const uniqueSkillLevels = { own: num(detail.uniqueLevel) };
  const inheritedUniques = [];
  (Array.isArray(detail.inherited) ? detail.inherited : []).forEach((entry) => {
    const source = ALL_PLAYER_MONSTERS[entry && entry.monId]?.unique;
    if (!source) return; // 知らないモンスターの技は出せないので飛ばす(位置は詰めて数え直す)
    uniqueSkillLevels[`inh:${inheritedUniques.length}`] = num(entry.level);
    inheritedUniques.push({ ...source, monId: entry.monId, evoLevel: num(entry.level) });
  });
  return {
    id: null,
    baseId,
    name: (typeof detail.name === 'string' && detail.name.trim()) ? detail.name : (ALL_PLAYER_MONSTERS[baseId]?.name || 'マスモン'),
    bondXp: num(detail.bondXp),
    rebirthCount: num(detail.rebirthCount),
    // 転生回数はv3から。持っていない古い記録は0になる(転生していない扱い)
    reincarnateCount: num(detail.reincarnateCount),
    reincarnateBonusPoints: Number.isFinite(Number(detail.reincarnateBonusPoints)) ? num(detail.reincarnateBonusPoints) : totalReincarnatePoints(detail.reincarnateCount),
    inheritedReincarnateBonusPoints: num(detail.inheritedReincarnateBonusPoints),
    inheritedReincarnateCount: num(detail.inheritedReincarnateCount),
    levelCap: num(detail.levelCap) || INITIAL_MASU_LEVEL_CAP,
    // 超越はv5から。持っていない古い記録は未超越として読む(これまでと同じ見え方のまま)
    transcended: detail.transcended === true,
    transcendPoints: num(detail.transcendPoints),
    transcendStatPoints: normalizeTranscendStatPoints(detail.transcendStatPoints),
    transcendAptBoosts: normalizeTranscendAptBoosts(detail.transcendAptBoosts),
    // 魂格はv6から。旧記録は魂格なし・特性なしとして安全に読む。
    soulRankStage: normalizeSoulRankStage(detail.soulRankStage),
    soulTraitLevels: normalizeSoulTraitLevels(detail.soulTraitLevels),
    soulSpentPointsSnapshot: Number.isFinite(Number(detail.soulSpentPoints)) ? num(detail.soulSpentPoints) : 0,
    // オリジナル強化に使った固有技Pの合計(記録した時点)。古い記録には無いので0
    uniqueBoostSpentSnapshot: num(detail.uniqueBoostSpent),
    statPoints: { hp: num(sp.hp), atk: num(sp.atk), def: num(sp.def), guts: num(sp.guts) },
    // グレード以外(数値へ潰してしまった古い記録など)が入っていたら、その記録には
    // 間合い適性が残っていないものとして扱う。nullにしておけば血統本来の適性が出るので、
    // 「全距離C」という実際には存在しない姿を作り出さずに済む
    distApt: (Array.isArray(detail.distApt) && detail.distApt.length === 4 && detail.distApt.every(g => DIST_APTITUDE_GRADES.includes(g))) ? [...detail.distApt] : null,
    distAptPoints: num(detail.distAptPoints),
    uniqueSkillLevels,
    inheritedUniques,
    // 合体履歴。v2の記録には中身(fusion)が入っている。
    // 中身が無いv1の記録では「回数ぶんの空の項目」だけを置き、履歴の中身は作らない。
    // ここで適当な相手や日時を作ってしまうと、実際には残っていない履歴を見せることになる
    fusionHistory: (() => {
      const raw = Array.isArray(detail.fusion) ? detail.fusion : [];
      const restored = raw.map((e) => {
        if (!e || typeof e !== 'object') return {};
        const t = num(e.t);
        return {
          subName: typeof e.n === 'string' ? e.n : undefined,
          subBaseId: typeof e.b === 'string' ? e.b : undefined,
          subBondLevel: num(e.l) || undefined,
          xpGained: num(e.x) || undefined,
          inherited: e.i === 1 || e.i === true,
          timestamp: t ? t * 1000 : undefined,
        };
      });
      if (restored.length > 0) return restored;
      return Array.from({ length: num(detail.fusionCount) }, () => ({}));
    })(),
    // 記録に残っている合体回数。上限で切った記録でも「全何回か」はこちらで分かる
    fusionRecordedCount: num(detail.fusionCount),
    // 記録した時点の総合力。無い(v1)なら null。0は「総合力0」ではなく「記録が無い」なので入れない
    powerSnapshot: (Number.isFinite(Number(detail.power)) && Number(detail.power) > 0) ? Math.round(Number(detail.power)) : null,
    colors: Array.isArray(colors) ? colors : [],
  };
};
// 限界突破の★。並びと色は breakthroughStars が保存値(rebirthCount)から組み立てる
const renderBreakthroughStar = (star, key, props = {}) => star.image
  ? <img key={key} src={star.image} alt="" className="mh-rainbow-breakthrough-star" {...props}/>
  : <span key={key} style={breakthroughStarStyle(star)} {...props}>★</span>;
const RebirthStars = ({ count = 0, className = '' }) => {
  const value = Math.max(0, Math.floor(Number(count) || 0));
  const stars = breakthroughStars(value);
  if (!stars.length) return null;
  const final = isFinalBreakthroughCount(value);
  return <span className={`mh-rebirth-stars ${className}`} aria-label={final ? `最終限界突破(${value}回)` : `限界突破${value}回`}>{stars.map((s,i)=>renderBreakthroughStar(s,i))}</span>;
};
const breakthroughDebugInfo = (count) => {
  const value = Math.max(0, Math.floor(Number(count) || 0));
  const levelCap = breakthroughLevelCap(value);
  if (!value) return { levelCap, label:'★なし' };
  if (value > BREAKTHROUGH_MAX_COUNT) return { levelCap, label:`虹${value-BREAKTHROUGH_MAX_COUNT}+金${FINAL_BREAKTHROUGH_COUNT-value}`, multiplier:levelUpPointMultiplier(value) };
  return { levelCap, label:BREAKTHROUGH_STAR_TIERS[Math.floor((value - 1) / BREAKTHROUGH_STARS_PER_TIER)].label };
};
const BreakthroughStarDebugCard = ({ count, compact = false }) => {
  const info = breakthroughDebugInfo(count);
  return <article className={`min-w-0 rounded-xl border bg-slate-900/90 text-center ${compact?'border-amber-400/50 p-2':'border-white/10 p-3'}`} data-breakthrough-star-debug-count={count}>
    <b className="block text-[11px] text-white">{count}凸</b>
    <span className="block text-[8px] text-slate-400">上限Lv{info.levelCap}</span>
    {info.multiplier>1&&<span className="block text-[8px] font-black text-amber-300">LvUPボーナス×{info.multiplier}</span>}
    <span className="block text-[9px] font-black text-amber-200">{info.label}</span>
    <div className="mt-2 min-h-[12px] flex items-center justify-center"><RebirthStars count={count}/>{count===0&&<span className="text-[8px] text-slate-600">★なし</span>}</div>
  </article>;
};
// 転生の回数プレート。詳細画面など、回数を確認する場所だけで使う。
// モーション軽減設定。CSS側は @media(prefers-reduced-motion:reduce) で止めるが、
// JS側の演出の長さもここで短くする(読み取れない環境では通常どおり)。
const prefersReducedMotion = () => {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch { return false; }
};
// 超越済みであることを示す共通マーク。モンスターの絵(まるく切り抜いてある)に重ならないよう、
// 丸の外側になる右上の角へ置く。角は丸の外なので、染色した絵をマークが隠さない。
// 虹★・転生バッジは絵の下なので、そちらとも重ならない。
// 画像は増やさず、CSSのグラデーションと「超」の文字だけで作る。
const SOUL_RANK_BADGE_LABELS = Object.freeze(['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ']);
const TranscendenceBadge = ({ transcended = false, soulRankStage = 0, className = '', small = false }) => {
  const stage = normalizeSoulRankStage(soulRankStage);
  if (stage > 0) {
    const label = SOUL_RANK_BADGE_LABELS[stage];
    return <span className={`mh-soul-rank-badge is-stage-${stage}${small ? ' is-small' : ''} ${className}`} aria-label={`魂格${label}`}><b aria-hidden="true">{label}</b></span>;
  }
  if (!transcended) return null;
  return <span className={`mh-transcend-badge${small ? ' is-small' : ''} ${className}`} aria-label="超越済み"><b aria-hidden="true">超</b></span>;
};
const ReincarnateBadge = ({ count = 0, className = '' }) => {
  const value = Math.max(0, Math.floor(Number(count) || 0));
  if (!value) return null;
  return <div className={`mh-reincarnate-badge ${className}`} aria-label={`転生${value}回`}>転生 ×{value}</div>;
};
// 一覧・詳細・HOME・演出で共有する魂格オーラ。
const SOUL_RANK_AURA_IMAGES = {
  1: 'images/effects/soul_rank_I_blue.png',
  2: 'images/effects/soul_rank_II_yellow.png',
  3: 'images/effects/soul_rank_III_green.png',
  4: 'images/effects/soul_rank_IV_red.png',
  5: 'images/effects/soul_rank_V_rainbow.png',
};
const SOUL_RANK_AURA_TONES = { 1:'blue', 2:'yellow', 3:'green', 4:'red', 5:'rainbow' };
const SoulRankAura = ({ soulRankStage = 0, className = '' }) => {
  const stage = normalizeSoulRankStage(soulRankStage);
  if (!stage) return null;
  if (homeRefreshOn()) return <RefreshSoulAura stage={stage} className={className}/>;
  const tone = SOUL_RANK_AURA_TONES[stage];
  const src = SOUL_RANK_AURA_IMAGES[stage];
  return <span className={`mh-reincarnate-aura is-${tone} ${className}`} aria-hidden="true">
    <span className="mh-reincarnate-flame is-back"><img src={src} alt=""/></span>
    <span className="mh-reincarnate-flame is-main"><img src={src} alt=""/></span>
    <span className="mh-reincarnate-flame is-foot"><img src={src} alt=""/></span>
    <span className="mh-reincarnate-sparks"/>
  </span>;
};
// 次に歩いて行く所(歩く層の中の %)。レイドのボス(HP の札ごと)が出ているときは、ボスと重ならない所を選ぶ
//   (2026-11-28 台帳 r1126-088 ①「まん中で黒いサンタ・歩くモンスター・HP の札が重なる」)。
//   マスモンの絵は置き場所から左右へ幅の半分・上へ 72%・下へ 28% に描かれる(.mh-home-masumon の translate(-50%,-72%))ので、その分ボスの四角を広げて避ける。
//   16回試して空いた所が無ければ、ボスの下へ。下に入らなければボスの左右の外へ行く
const homeWalkingMasumonTarget = (el, laneCenter, laneWidth) => {
  const pick = () => ({ x: Math.max(6, Math.min(94, laneCenter + (Math.random() - 0.5) * laneWidth)), y: 10 + Math.random() * 80 });
  let avoid = null;
  try {
    const layer = el && el.parentElement;
    const boss = typeof document !== 'undefined' ? document.querySelector('[data-home-raid-jack]') : null;
    if (layer && boss && boss.getClientRects().length) {
      const L = layer.getBoundingClientRect();
      const rs = [boss, ...boss.querySelectorAll('img')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1 && r.height > 1);
      if (L.width > 0 && L.height > 0 && rs.length) {
        const B = { left: Math.min(...rs.map((r) => r.left)), right: Math.max(...rs.map((r) => r.right)), top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)) };
        const mw = el.offsetWidth || 56;
        avoid = { x1: (B.left - mw / 2 - L.left) / L.width * 100, x2: (B.right + mw / 2 - L.left) / L.width * 100,
          y1: (B.top - mw * 0.28 - L.top) / L.height * 100, y2: (B.bottom + mw * 0.72 - L.top) / L.height * 100 };
      }
    }
  } catch (_) { avoid = null; }
  if (!avoid) return pick();
  const inside = (p) => p.x > avoid.x1 && p.x < avoid.x2 && p.y > avoid.y1 && p.y < avoid.y2;
  for (let i = 0; i < 16; i++) { const p = pick(); if (!inside(p)) return p; }
  const p = pick();
  // ボスの下に入る余地があれば下へ。無ければ(背の低い横向きなど、ボスが歩く層より大きいとき)ボスの左右の外へ(層の外へ少し出てよい)
  if (avoid.y2 <= 96) return { x: p.x, y: avoid.y2 + Math.random() * Math.max(0, 96 - avoid.y2) };
  const left = p.x < 50 ? avoid.x1 - 2 - Math.random() * 12 : null, right = p.x >= 50 ? avoid.x2 + 2 + Math.random() * 12 : null;
  return { x: Math.max(-30, Math.min(130, left !== null ? left : right)), y: p.y };
};
// HOME中央の安全領域だけを歩くマスモン。HOMEから外れるとコンポーネントごと破棄され、
// visibilitychangeでもタイマーを止めるため、画面遷移やバックグラウンド復帰で処理が重複しない。
const HomeWalkingMasumon = ({ masu, base, masuColors, index = 0, count = 1 }) => {
  // 個体ごとに開始位置と速度係数を固定し、再描画で動き方が跳ねないようにする。
  const laneCenter = count <= 1 ? 50 : 12 + (76 * index / Math.max(1, count - 1));
  const speedFactor = 0.9 + ((index * 17) % 5) * 0.045;
  const [motion, setMotion] = useState({ x: laneCenter, y: 24 + (index % 3) * 22, facing: index % 2 ? -1 : 1, walking: false, duration: 0 });
  const timerRef = useRef(null);
  const mountedRef = useRef(true);
  const motionRef = useRef(motion);
  const selfRef = useRef(null);
  useEffect(() => {
    mountedRef.current = true;
    const clearMotionTimer = () => { if (timerRef.current !== null) { clearTimeout(timerRef.current); timerRef.current = null; } };
    const scheduleWalk = (delay = 550 + Math.random() * 1050 + index * 90) => {
      clearMotionTimer();
      timerRef.current = setTimeout(() => {
        if (!mountedRef.current || document.visibilityState === 'hidden') return;
        const current = motionRef.current;
        // 横方向は個体ごとの緩いレーンを持たせ、5体が同じ場所に居続けるのを避ける。
        const laneWidth = count <= 1 ? 84 : 30;
        const { x, y } = homeWalkingMasumonTarget(selfRef.current, laneCenter, laneWidth);
        const distance = Math.hypot(x - current.x, y - current.y);
        const duration = Math.max(2100, Math.min(4800, (1850 + distance * 32) * speedFactor));
        const next = { x, y, facing: x < current.x ? -1 : 1, walking: true, duration };
        motionRef.current = next;
        setMotion(next);
        timerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          const stopped = { ...motionRef.current, walking: false };
          motionRef.current = stopped;
          setMotion(stopped);
          scheduleWalk(750 + Math.random() * 1750 + index * 110);
        }, duration);
      }, delay);
    };
    const onVisibilityChange = () => {
      clearMotionTimer();
      if (document.visibilityState === 'hidden') {
        const stopped = { ...motionRef.current, walking: false };
        motionRef.current = stopped;
        setMotion(stopped);
      } else scheduleWalk(350);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (document.visibilityState !== 'hidden') scheduleWalk();
    return () => { mountedRef.current = false; clearMotionTimer(); document.removeEventListener('visibilitychange', onVisibilityChange); };
  }, [masu.id, index, count]);
  // 新しいホームでは、染色していないモンスターを小さい版(短い辺192px)で出す。約55pxで出す絵に、1024四方の立ち絵をほどかない
  const smallArt = typeof homeRefreshOn === 'function' && homeRefreshOn() && !(Array.isArray(masuColors) && masuColors.some(Boolean))
    && !monsterArtScaleOf(masu.baseId, base.imgUrl, undefined, monsterArtFitStyle(masu.baseId, undefined)) // 大きさをそろえる倍率がある種(ミア・パンドラ)は、小さい版だと5%ほど縮むので元の絵のまま
    && typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS ? MONSTER_THUMBS[masu.baseId] : '';
  return <div ref={selfRef} className={`mh-home-masumon ${motion.walking ? 'is-walking' : ''}`} style={{left:`${motion.x}%`,top:`${motion.y}%`,zIndex:Math.round(motion.y),transitionDuration:`${motion.duration}ms`}}>
    <div className="mh-home-masumon-bob" style={{transform:`scaleX(${motion.facing})`,isolation:'isolate'}}>
      <DyedMonsterImage baseId={masu.baseId} src={smallArt || base.imgUrl || base.iconUrl} alt="" masuColors={masuColors} draggable={false}/>
      <SoulRankAura soulRankStage={masu.soulRankStage} className="is-home"/>
      <RebirthStars count={masu.rebirthCount} className="mh-home-masumon-stars"/>
    </div>
  </div>;
};
// 染色もどきの「カスタム」色選択: 色相バー(1本)+彩度・明度パッド(正方形)で任意の色を選べる
// 自前のスペクトラムピッカー。端末のOS標準カラーピッカー(<input type="color">)はiOS/Android/PCで
// 見た目も操作感もバラバラで、アプリのテーマにも合わせられず自動テストもできないため使わず、
// 既存のVolumeSliderと同じくpointerdown/move/upでドラッグを自前実装している
// 1ずつ動かす「−」「+」ボタン(2026-10-27 染色の数字を表のとおりに合わせるため)。押しっぱなしにすると、少し待ってから続けて動く。
// 押した瞬間に1回動かし、そのあとの click は無視する(二重に動かさない)。キーボードの決定(click だけ)でも1回動く
const RepeatStepButton = ({ onStep, disabled = false, className = '', children, ...rest }) => {
  const stepRef = useRef(onStep);
  stepRef.current = onStep;
  const timers = useRef({ wait: null, loop: null, pressed: false });
  const stop = () => { clearTimeout(timers.current.wait); clearInterval(timers.current.loop); timers.current.wait = null; timers.current.loop = null; };
  useEffect(() => stop, []);
  useEffect(() => { if (disabled) stop(); }, [disabled]);
  return (
    <button type="button" disabled={disabled} className={className} {...rest}
      onPointerDown={(e) => { if (disabled) return; e.preventDefault(); timers.current.pressed = true; stepRef.current(); stop();
        timers.current.wait = setTimeout(() => { timers.current.loop = setInterval(() => stepRef.current(), 70); }, 400); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onClick={() => { if (timers.current.pressed) { timers.current.pressed = false; return; } if (!disabled) stepRef.current(); }}
      onContextMenu={(e) => e.preventDefault()}>{children}</button>
  );
};
const CustomColorPicker = ({ h, s, v, onChange }) => {
  const squareRef = useRef(null);
  const hueRef = useRef(null);
  const [dragTarget, setDragTarget] = useState(null); // 'square'|'hue'|null
  const updateFromSquare = (clientX, clientY) => {
    const el = squareRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ns = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const nv = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    onChange(h, ns, nv);
  };
  const updateFromHue = (clientX) => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const nh = Math.max(0, Math.min(360, ((clientX - rect.left) / rect.width) * 360));
    onChange(nh, s, v);
  };
  useEffect(() => {
    if (!dragTarget) return;
    const onMove = (e) => { if (dragTarget === 'square') updateFromSquare(e.clientX, e.clientY); else updateFromHue(e.clientX); };
    const onUp = () => setDragTarget(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragTarget, h, s, v]);
  const [pr, pg, pb] = _hsvToRgb(h, s, v);
  const previewColor = `rgb(${pr},${pg},${pb})`;
  const [hr, hg, hb] = _hsvToRgb(h, 1, 1);
  const pureHueColor = `rgb(${hr},${hg},${hb})`;
  return (
    <div className="flex flex-col gap-3">
      <div
        ref={squareRef}
        onPointerDown={(e) => { setDragTarget('square'); updateFromSquare(e.clientX, e.clientY); }}
        className="relative mx-auto aspect-square rounded-2xl cursor-pointer touch-none overflow-hidden border border-white/10"
        // 背の低い画面(320×568・横向き)では、四角を画面の高さに合わせて小さくする(数字と「−」「+」が下に収まるように)
        style={{ width: 'min(100%, calc(var(--mh-vh) * 0.34))', backgroundColor: pureHueColor, backgroundImage: 'linear-gradient(to right, #fff, rgba(255,255,255,0)), linear-gradient(to top, #000, rgba(0,0,0,0))' }}
      >
        <div
          className="absolute rounded-full border-2 border-white shadow-[0_0_6px_rgba(0,0,0,0.8)]"
          style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, width: '20px', height: '20px', transform: 'translate(-50%,-50%)', backgroundColor: previewColor }}
        ></div>
      </div>
      <div
        ref={hueRef}
        onPointerDown={(e) => { setDragTarget('hue'); updateFromHue(e.clientX); }}
        className="relative w-full h-6 rounded-full cursor-pointer touch-none"
        style={{ background: 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)' }}
      >
        <div
          className="absolute top-1/2 rounded-full bg-white border-2 border-slate-900 shadow-[0_0_6px_rgba(0,0,0,0.8)]"
          style={{ left: `${(h / 360) * 100}%`, width: '18px', height: '18px', transform: 'translate(-50%,-50%)' }}
        ></div>
      </div>
      {/* いま選んでいる色の数字(2026-10-27 社長「染色のやつはどの色と透明度とかわかるようにして」。前の「数字は出さない」を変えた)。
          見せるだけで、保存する色の形(custom:… の色id)は変えない */}
      <div data-custom-color-numbers className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5">
        <span className="h-6 w-6 shrink-0 rounded-full border border-white/30" style={{ backgroundColor: previewColor }} aria-hidden="true"></span>
        <span className="min-w-0 flex-1">
          {/* 呼び方と幅は、モンスター部の予告の色の表と同じ(色相 0〜360・彩度 0〜100・明るさ 0〜100)。数字は色id custom:色相:彩度:明度 と同じ丸め方 */}
          <b className="block text-[12px] font-black leading-tight text-white [word-break:keep-all]">カスタム(色相{Math.round(h)}・<wbr/>彩度{Math.round(s * 100)}・<wbr/>明るさ{Math.round(v * 100)})</b>
          <small className="block text-[9px] font-bold leading-tight text-slate-400 [word-break:keep-all]">色相 0〜360・<wbr/>彩度 0〜100・<wbr/>明るさ 0〜100</small>
        </span>
      </div>
      {/* 表の数字にぴったり合わせるための「−」「+」(1ずつ動く)。指でなぞるだけでは、帯の1pxで色相が1以上動き、止めにくい(2026-10-27 モンスター部ズカンくん) */}
      <div data-custom-color-steppers className="space-y-1">
        {[['h', '色相', Math.round(h), 360], ['s', '彩度', Math.round(s * 100), 100], ['v', '明るさ', Math.round(v * 100), 100]].map(([key, label, value, max]) => {
          const step = (d) => {
            const next = Math.max(0, Math.min(max, value + d));
            onChange(key === 'h' ? next : Math.round(h), (key === 's' ? next : Math.round(s * 100)) / 100, (key === 'v' ? next : Math.round(v * 100)) / 100);
          };
          return (
            <div key={key} className="flex items-center gap-1.5">
              <span className="w-12 shrink-0 text-[10px] font-black text-slate-300">{label}</span>
              <RepeatStepButton data-custom-color-step={`${key}-down`} aria-label={`${label}を1下げる`} disabled={value <= 0} onStep={() => step(-1)}
                className="min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30">−</RepeatStepButton>
              <span className="min-w-0 flex-1 text-center font-mono text-[13px] font-black tabular-nums text-white">{value}</span>
              <RepeatStepButton data-custom-color-step={`${key}-up`} aria-label={`${label}を1上げる`} disabled={value >= max} onStep={() => step(1)}
                className="min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30">+</RepeatStepButton>
            </div>
          );
        })}
      </div>
    </div>
  );
};
// SE/BGM音量調整用スライダー(0〜max。渡さなければ100、ドラッグ操作+微調整用の±ボタン)
const VolumeSlider = ({ label, icon, value, onChange, onInteractStart, gradient, thumbRing, max = 100 }) => {
  const trackRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const valueFromClientX = (clientX) => {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return value;
    const pct = ((clientX - rect.left) / rect.width) * max;
    return Math.max(0, Math.min(max, Math.round(pct)));
  };
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => onChange(valueFromClientX(e.clientX));
    const onUp = () => setDragging(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragging]);
  const startDrag = (e) => {
    onInteractStart && onInteractStart();
    setDragging(true);
    onChange(valueFromClientX(e.clientX));
  };
  const step = (delta) => { onInteractStart && onInteractStart(); onChange(Math.max(0, Math.min(max, value + delta))); };
  // −／＋は 40px、つまみは上下 16px ぶん外からでもつかめるようにする(2026-10-05。24px の −／＋ と
  // 高さ8pxの溝は、指では押しそこねやすかった)。見た目の溝の太さは変えない
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-9 shrink-0 flex flex-col items-center gap-0.5">
        <span className="text-sm leading-none">{icon}</span>
        <span className="text-[10px] font-black text-slate-300 uppercase tracking-wider leading-none">{label}</span>
      </div>
      <button type="button" aria-label={`${label}の音量を下げる`} onClick={()=>step(-1)} className="shrink-0 w-10 h-10 rounded-xl bg-slate-800 border border-white/10 text-slate-300 font-black text-sm active:scale-90 active:bg-slate-700 flex items-center justify-center select-none">−</button>
      <div ref={trackRef} onPointerDown={startDrag} role="slider" aria-label={`${label}の音量`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="relative flex-1 h-10 flex items-center cursor-pointer touch-none">
        <div className="relative w-full h-2 rounded-full bg-slate-800 border border-white/10">
          <div className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${gradient}`} style={{width:`${value/max*100}%`}}></div>
          <div className={`absolute top-1/2 rounded-full bg-white border-2 ${thumbRing} shadow-[0_0_6px_rgba(255,255,255,0.7)] transition-transform ${dragging?'scale-125':''}`} style={{left:`${value/max*100}%`, width:'18px', height:'18px', transform:'translate(-50%,-50%)'}}></div>
        </div>
      </div>
      <button type="button" aria-label={`${label}の音量を上げる`} onClick={()=>step(1)} className="shrink-0 w-10 h-10 rounded-xl bg-slate-800 border border-white/10 text-slate-300 font-black text-sm active:scale-90 active:bg-slate-700 flex items-center justify-center select-none">＋</button>
      <span data-volume-value className="w-7 shrink-0 text-right text-[11px] font-mono font-black text-slate-200">{value}</span>
    </div>
  );
};

// 音量設定の中に置く「音が出ないとき」。
// (2026-09-11・ユーザー報告「Google Pixel 9a でゲーム自体の音が出ない」)
// 音が出ない原因は、アプリ側(出口が止まっている・効果音エンジンが読めていない)と
// 端末側(メディア音量・マナーモード・別の機器へつながっている)に分かれるが、
// どちらなのかは画面に何も出ないと切り分けようがない。
// 出口へ実際に流れている音の大きさをメーターで見せて、そこを分けられるようにする。
//   メーターが動く → 音は作れている。端末側(音量・出力先)を確かめる
//   メーターが動かない → アプリ側。「音を鳴らし直す」で出口を作り直す
const AudioTroubleshootPanel = ({ info, peak, muted, onTest, onRepair, repairing }) => {
  const state = !info ? 'unknown' : info.ctxState === 'none' ? 'none' : info.ctxState !== 'running' ? 'suspended' : info.stalled ? 'stalled' : 'running';
  const stateView = {
    running: { label: '音を出せています', tone: 'text-emerald-300' },
    stalled: { label: '止まっています', tone: 'text-red-300' },
    suspended: { label: 'お休み中（画面をさわると戻ります）', tone: 'text-amber-300' },
    none: { label: 'まだ開いていません', tone: 'text-slate-400' },
    unknown: { label: '調べられませんでした', tone: 'text-slate-400' },
  }[state];
  // 波形の山(0〜1)は小さい音ほど見えにくいので、平方根で引き伸ばしてから%にする
  const meterPct = Math.max(0, Math.min(100, Math.round(Math.sqrt(Math.max(0, Number(peak) || 0)) * 100)));
  const sounding = meterPct >= 3;
  // 効果音(Tone)はBGMとは別の出口で鳴っている。BGMが出ていても効果音だけ止まることがあるので分けて出す
  const seView = !info ? { label: '不明', tone: 'text-slate-400' }
    : info.toneFailed ? { label: '読み込めていません（効果音だけ出ません）', tone: 'text-red-300' }
    : !info.toneReady ? { label: '読み込み中', tone: 'text-amber-300' }
    : info.toneState !== 'running' ? { label: 'お休み中（「音を鳴らし直す」で戻ります）', tone: 'text-amber-300' }
    : { label: '準備できています', tone: 'text-emerald-300' };
  const playing = (info && info.playing && info.playing[0]) || null;
  // はじめて遊ぶ端末は、音量が最小の1から始まる(いきなり大きな音を出さないため)。
  // 音量1のBGMは音量100の1/500ほどしかなく、「音が出ない」と区別がつかないので、
  // 音がオンなのに小さすぎるときはここで名指しで知らせる
  const lowVolume = !!info && !muted && (info.bgmVolumePct <= 10 || info.seVolumePct <= 10);
  const row = (label, value, tone) => (
    <div className="flex items-start justify-between gap-2 py-1">
      <span className="shrink-0 text-[10px] font-black text-slate-400">{label}</span>
      <span className={`text-right text-[10px] font-black ${tone || 'text-slate-200'}`}>{value}</span>
    </div>
  );
  return (
    <div data-audio-troubleshoot className="mt-2 rounded-2xl border border-white/10 bg-slate-950/70 p-3 text-left">
      {muted && <p className="mb-2 rounded-xl border border-amber-400/40 bg-amber-950/40 px-2 py-1.5 text-[10px] font-black text-amber-200">いまゲームの音はオフです。上の「音を出す」を押してオンにしてください。</p>}
      {lowVolume && <p data-audio-low-volume className="mb-2 rounded-xl border border-amber-400/40 bg-amber-950/40 px-2 py-1.5 text-[10px] font-black leading-relaxed text-amber-200">音量がとても小さいままです（BGM {info.bgmVolumePct} ／ SE {info.seVolumePct}）。初めて遊ぶときは音量1から始まるので、上のスライダーを右へ動かしてください。</p>}
      {row('音の出口', stateView.label, stateView.tone)}
      {row('効果音エンジン', seView.label, seView.tone)}
      {/* 曲の名前で出す(名前の分からない音だけファイル名)。2026-10-26 ダメダシの見回り s02 */}
      {row('いま鳴っている曲', playing ? (playing.name || playing.src) : 'なし', playing ? 'text-slate-200' : 'text-slate-400')}
      <div className="mt-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-black text-slate-400">実際に出ている音</span>
          <span className={`text-[10px] font-black ${sounding ? 'text-emerald-300' : 'text-slate-400'}`}>{sounding ? '出ています' : '出ていません'}</span>
        </div>
        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-slate-800">
          <div data-audio-meter className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-300 transition-[width] duration-100" style={{ width: `${meterPct}%` }}></div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onTest} className="min-h-[44px] rounded-xl border border-indigo-300/40 bg-indigo-700 px-2 text-[11px] font-black text-white active:scale-95">🔔 テスト音</button>
        <button type="button" onClick={onRepair} disabled={repairing} className="min-h-[44px] rounded-xl border border-fuchsia-300/40 bg-fuchsia-700 px-2 text-[11px] font-black text-white active:scale-95 disabled:opacity-60">{repairing ? '直しています…' : '🔧 音を鳴らし直す'}</button>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
        テスト音を押してもメーターが動かないときは、ゲーム側で音が止まっています。「音を鳴らし直す」を押してください。
      </p>
      <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
        メーターは動くのに聞こえないときは、端末側です。次を確かめてください。
      </p>
      <ul className="mt-1 space-y-0.5 text-[10px] leading-relaxed text-slate-400">
        <li>・音量ボタンを押して、出てくる「メディア」の音量を上げる（着信音の音量とは別です）</li>
        <li>・マナーモード／サイレントモード／おやすみ時間モードを切る</li>
        <li>・Bluetoothイヤホンやスピーカーにつながっていないか確かめる</li>
        <li>・音楽や動画を再生している別のアプリを閉じる</li>
      </ul>
    </div>
  );
};
const DIST_APTITUDE_MULT = { G: 0.8, F: 0.85, E: 0.9, D: 0.95, C: 1.0, B: 1.05, A: 1.1, S: 1.15, 'S+': 1.175, SS: 1.2, 'SS+': 1.225, M: 1.25 };
const DIST_APTITUDE_COLOR = { S: "text-yellow-300 bg-yellow-950/60 border-yellow-400/50", 'S+': "text-yellow-300 bg-yellow-950/60 border-yellow-400/50", SS: "text-yellow-300 bg-yellow-950/60 border-yellow-400/50", 'SS+': "text-yellow-300 bg-yellow-950/60 border-yellow-400/50", M: "text-fuchsia-300 bg-gradient-to-br from-purple-950/70 to-pink-950/70 border-fuchsia-400/60", A: "text-red-400 bg-red-950/60 border-red-400/50", B: "text-pink-300 bg-pink-950/60 border-pink-400/50", C: "text-green-300 bg-green-950/60 border-green-400/50", D: "text-teal-300 bg-teal-950/60 border-teal-400/50", E: "text-cyan-300 bg-cyan-950/60 border-cyan-400/50", F: "text-purple-300 bg-purple-950/60 border-purple-400/50", G: "text-slate-400 bg-slate-800/60 border-slate-500/50" };

// タブの右肩に出す「未受取◯件」の赤いバッジ。ミッションとギフトボックスの2画面が使う小部品で、
// MonsterHeroGame の中身を何も見ないので共有層に置く(2026-09-10・STEP 6-3 で 60-app.jsx から移した)
const tabCountBadge = (count) => (count > 0 ? (
  <span
    className="absolute -top-1.5 -right-1.5 flex items-center justify-center rounded-full text-[10px] font-black leading-none"
    style={{ minWidth: '20px', height: '20px', padding: '0 5px', backgroundColor: '#dc2626', color: '#ffffff', border: '2px solid #0f172a' }}
    aria-label={`未受取 ${count}件`}
  >{count > 99 ? '99+' : count}</span>
) : null);

