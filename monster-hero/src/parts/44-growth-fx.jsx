// ==================== 上がる値の演出(2026-11-07 社長「色んな親密度があるけど、アイテムであがるものなど、もっと変動の演出をつけたい」) ====================
// 演出担当ハナビ。案と止め絵: docs/progress/growth-fx/PLAN.md(社長が3段・色・「小は全部の行動で出す」を選んだ)
// ★見た目だけ。保存のキー・値の計算・1日の上限には一切触らない。演出を見たかどうかも保存しない(取りこぼしても値は正しい)。
// ★画面を切り替えない・ゲームの状態を書き換えない。出してよい画面(GROWTH_FX_CALM_SCREENS)にいるときだけ出し、
//   演奏中・マルチ中・バトル中・お話の最中は出さずに貯めておき、出してよい画面へ来たときに出す。
// 強さの段:
//   small … 行動でちょっと上がった。右上の札(1.9秒)。同じ値・同じ相手が続いたら1枚にまとめて数字を足す。押せない(下の画面の操作を邪魔しない)
//   item  … アイテムを使った。真ん中のカード(約3.4秒・押せばすぐ閉じる)
//   level … Lvが上がった。画面いっぱい(押すと最後の形へ → もう1回で閉じる)
// 軽さ: バトル設定「画面の軽さ」と端末の「動きを減らす」に合わせる(full / reduced / minimal)。
// 呼び方: growthFxPush({ tier, kind, ... })。値ごとの便利な呼び方は下の growthFxAssistantBond など。

const GROWTH_FX_KINDS = Object.freeze({
  bond:    { color: '#f472b6', deep: '#9d174d', icon: '💗', particle: '♥', label: '仲良し度' },
  friend:  { color: '#fb923c', deep: '#9a3412', icon: '🤝', particle: '✦', label: '友情Lv', gainLabel: '友情' },
  star:    { color: '#facc15', deep: '#a16207', icon: '★', particle: '★', label: '絆Lv' },
  session: { color: '#c084fc', deep: '#6b21a8', icon: '🎤', particle: '♪', label: 'セッションLv' },
  beat:    { color: '#a3e635', deep: '#3f6212', icon: '🎵', particle: '♪', label: 'ビートLv' },
  breeder: { color: '#60a5fa', deep: '#1e40af', icon: '🛡️', particle: '◆', label: 'ブリーダーLv' },
  // 助手ライフの裏クイックを止めた・閉じたときの結果の一言(text だけを出す札。ゲージ・数字は出さない)
  quick:   { color: '#e879f9', deep: '#86198f', icon: '⚡', particle: '⚔', get label() { return typeof expeditionOn === 'function' && expeditionOn() ? 'クイック' : '裏クイック'; } },
});
const growthFxKind = (kind) => GROWTH_FX_KINDS[kind] || GROWTH_FX_KINDS.bond;

// 出してよい画面。ここに無い画面(バトル・モンヒロビート・マルチ・カード対戦・お話・結果画面など)では出さずに貯める
const GROWTH_FX_CALM_SCREENS = Object.freeze(new Set([
  'HOME', 'PROFILE', 'ITEM_INVENTORY', 'GIFT_BOX', 'MISSIONS', 'BREEDER_MARKET', 'MB_MANAGEMENT', 'MASU_MONS',
  'OWNED_MONSTERS', 'MONSTER_DEX', 'MONSTER_DEX_DETAIL', 'MONSTER_LIST_MENU', 'FRIENDS', 'ASSISTANT_SELECT',
  'MASU_ENHANCE', 'MASU_AUTO_ENHANCE', 'MASU_FUSION', 'MASU_DONATION', 'MASU_OFFERING', 'MASU_REBIRTH', 'MASU_REGENERATION',
  'MASU_REGENERATION_DETAIL', 'MASU_REINCARNATE', 'MASU_SOUL_RANK', 'MASU_SOUL_TRAITS', 'MASU_TRANSCENDENCE', 'MASU_TRANSCEND_ENHANCE',
]));
// 画面の上にこれが出ているあいだは出さない(お話・ほかの大きな演出・案内)。中・大の段だけ止める目印もある(おしゃべりの画面)
// 事件簿(79-screen-xmas-novel.jsx・body に重ねて開く data-xmas-novel-host)を開いているあいだも出さない。閉じたら出す(r1126-072 社長「音とか表示は絶対出さない」)
const GROWTH_FX_HOLD_ALL_SELECTOR = '[data-event-story],[data-story-stage],[data-story-sheet],[data-player-rank-up-fx],[data-xmas-novel-host]';
// 助手ライフで裏クイックが回っているあいだ(帯 data-life-quick-run="live")も、全面のお祝いは貯めておく。止めたり閉じたりしたら出す
//   (モンヒロビート・カードの画面では裏の周回のお祝いは出ない作りなのに、助手ライフは HOME の上なので毎回全面で出ていた。2026-11-08 社長「中途半端」)
const GROWTH_FX_HOLD_SHEET_SELECTOR = '[data-assistant-chat],[data-life-quick-run="live"]';
// 裏クイックをどこでも回しているあいだ(右下の帯 data-quick-anywhere がある)は、Lvアップの全面は HOME でだけ出し、ほかの画面では貯めておく
//   (2026-11-11 社長「ホームにいなくても出るときがある」。HOME へ戻ったときにまとめて出す)
const GROWTH_FX_HOLD_LEVEL_OFF_HOME_SELECTOR = '[data-quick-anywhere]';
// 新しい儀式の画面(.mh-rite)が出ているあいだは、Lvアップの全面を貯めておき、閉じたら出す(2026-12-23)。
//   寄付や合体でちょうど仲良し度のLvが上がると、儀式の上に全面がかぶさり、音も2本重なって、儀式を押せなくなっていた。
//   仲良し度を足すのは儀式が画面に出る少し前なので、上がった直後の GROWTH_FX_RITE_WAIT_MS も待つ。前の見た目には .mh-rite が無いので何も変わらない
const GROWTH_FX_RITE_SCREENS = Object.freeze(new Set(['MASU_FUSION', 'MASU_DONATION', 'MASU_OFFERING', 'MASU_REBIRTH', 'MASU_REGENERATION',
  'MASU_REGENERATION_DETAIL', 'MASU_REINCARNATE', 'MASU_SOUL_RANK', 'MASU_TRANSCENDENCE']));
const GROWTH_FX_RITE_WAIT_MS = 900;
const growthFxRiteHold = (screen) => {
  // 染色の演出は、神殿の外(マスモンの詳細・持ち物)から出る。押してから演出が画面に出るまで(riteDyeSoon)も待たせる
  if (typeof document !== 'undefined' && (Date.now() < riteDyeSoon.until || document.querySelector('.mh-rite[data-mh-rite="dye"]'))) return true;
  if (!GROWTH_FX_RITE_SCREENS.has(screen) || typeof document === 'undefined' || typeof homeRefreshOn !== 'function' || !homeRefreshOn()) return false;
  return !!document.querySelector('.mh-rite') || GROWTH_FX_STORE.sheets.some(s => s.tier === 'level' && Date.now() - s.born < GROWTH_FX_RITE_WAIT_MS);
};
// モンヒロサクセスを開いているあいだの目印。サクセスは HOME の上に開く作りで gameState は HOME のままなので、
//   画面の名前だけでは「ホームにいる」ことになってしまう。裏周回ぶんの Lvアップをサクセスへ割り込ませないために、
//   サクセスが開いているあいだは「ホームにいる」と数えない(2026-11-17 社長「裏周回で上がったやつをホーム以外で出さないでほしい」)
const GROWTH_FX_MONSUC_SELECTOR = '[data-monhero-success]';
const GROWTH_FX_SMALL_MS = 1900;
const GROWTH_FX_TEXT_MS = 3600;      // 文の一行の札(読む時間をとる)
const GROWTH_FX_ITEM_MS = 3400;
const GROWTH_FX_SMALL_MAX = 3;       // 一度に並べる札の数
const GROWTH_FX_QUEUE_MAX = 24;      // 貯めておく数の上限(古いものから捨てる。値は保存済みなので見えなくなるだけ)

// ---------- 貯めておく場所(画面の外に置く。React の状態ではないので、どこから呼んでも描画を起こさない) ----------
const GROWTH_FX_STORE = { small: [], sheets: [], seq: 0, listeners: new Set() };
const growthFxEmit = () => { GROWTH_FX_STORE.listeners.forEach(fn => { try { fn(); } catch {} }); };
const growthFxSubscribe = (fn) => { GROWTH_FX_STORE.listeners.add(fn); return () => GROWTH_FX_STORE.listeners.delete(fn); };
const growthFxPct = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0; };
const growthFxNum = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

// ev: { tier:'small'|'item'|'level', kind, key?, who?, name?, gain?, pctFrom?, pctTo?, ... }
const growthFxPush = (ev) => {
  if (!ev || typeof ev !== 'object') return;
  const tier = ev.tier === 'item' || ev.tier === 'level' ? ev.tier : 'small';
  if (tier === 'small') {
    const gain = growthFxNum(ev.gain);
    if (gain <= 0) return;
    const key = String(ev.key || `${ev.kind}:${ev.who || ''}`);
    const list = GROWTH_FX_STORE.small;
    // 文の一行の札(裏クイックの結果)は、同じ中身がまだ並んでいれば足さない(止める・閉じるが続けて呼ばれても1枚。2026-11-08 ミハリ)
    if (ev.text && list.some(c => c.kind === ev.kind && c.text === String(ev.text))) return;
    const same = list.find(c => c.key === key);
    // 続けて上がったら1枚にまとめる(数字を足し上げ、ゲージは今の位置へ)。出し直しの合図(rev)を進めて、消える時間を延ばす
    if (same) { same.gain += gain; same.pctTo = growthFxPct(ev.pctTo); same.rev += 1; }
    else {
      list.push({ id: ++GROWTH_FX_STORE.seq, rev: 0, key, kind: ev.kind, name: String(ev.name || ''), text: String(ev.text || ''), gain,
        pctFrom: growthFxPct(ev.pctFrom), pctTo: growthFxPct(ev.pctTo) });
      if (list.length > GROWTH_FX_QUEUE_MAX) list.splice(0, list.length - GROWTH_FX_QUEUE_MAX);
    }
  } else {
    // 同じ値の Lvアップが続いたら(貯めているあいだに2つ上がったなど)、新しいほうへまとめる(from は古いほうのまま)
    const sheets = GROWTH_FX_STORE.sheets;
    const mergeKey = tier === 'level' ? String(ev.key || `${ev.kind}:${ev.who || ''}`) : null;
    // ★出している最中のもの(先頭)にもまとめる。先頭を外していたため、一気に上がると同じ Lvアップが2回出ていた(2026-11-11 社長「一気に上がるときに2回表示される」)。
    //   まとめた先頭はそのまま描き直され、「Lv.元 → Lv.いま」になる(id は変えないので、閉じるまで1枚のまま)
    const prev = mergeKey ? sheets.find((s) => s.tier === 'level' && s.key === mergeKey) : null;
    // セッションLv は、助手ごとに「Lv.◯ → ◯」の1行へまとめ直す(行を足し重ねない。2026-11-08 社長「一気に上がったときは…まとめて出す」)
    if (prev && Array.isArray(prev.sessionUps) && Array.isArray(ev.sessionUps)) Object.assign(prev, growthFxSessionSheet([...prev.sessionUps, ...ev.sessionUps]), { tier, key: mergeKey });
    else if (prev) Object.assign(prev, { ...ev, tier, key: mergeKey, levelFrom: prev.levelFrom, gains: [...(prev.gains || []), ...(ev.gains || [])] });
    else {
      sheets.push({ ...ev, tier, key: mergeKey, id: ++GROWTH_FX_STORE.seq, born: Date.now(), inLife: typeof ASSISTANT_LIFE_STORE !== 'undefined' && !!ASSISTANT_LIFE_STORE.state.open }); // inLife … 助手ライフの中で上がった(音だけ替える・44-reward-fx.jsx)
      if (sheets.length > GROWTH_FX_QUEUE_MAX) sheets.splice(0, sheets.length - GROWTH_FX_QUEUE_MAX);
    }
  }
  growthFxEmit();
};
const growthFxDropSmall = (id) => { GROWTH_FX_STORE.small = GROWTH_FX_STORE.small.filter(c => c.id !== id); growthFxEmit(); };
const growthFxDropSheet = (id) => { GROWTH_FX_STORE.sheets = GROWTH_FX_STORE.sheets.filter(s => s.id !== id); growthFxEmit(); };

// ---------- 値ごとの呼び方 ----------
// 助手の顔の絵(表情つき)。登録が無ければ null
// 公開済みの助手だけを引く(まだ公開していない助手は、名前も顔も演出に出さない。unreleased-assistant-hidden-check.js)
const growthFxAssistantOf = (assistantId) => {
  if (typeof assistantReleased === 'function' && !assistantReleased(assistantId)) return null;
  return ((typeof ASSISTANT_LIST !== 'undefined' && Array.isArray(ASSISTANT_LIST)) ? ASSISTANT_LIST : [])
    .filter(a => a && (typeof assistantReleased !== 'function' || assistantReleased(a.id))).find(a => a.id === assistantId) || null;
};
const growthFxAssistantFace = (assistantId, expression = 'happy') => {
  const who = growthFxAssistantOf(assistantId);
  if (!who || !who.imageDir || !who.imagePrefix) return null;
  // 着ている服の立ち絵(2026-11-23 r1119-153 窓口: 前はふだんの服の立ち絵を出していた)。服の立ち絵が無ければふだんの服
  const outfit = typeof assistantWornOutfitName === 'function' ? assistantWornOutfitName(who) : '';
  return (typeof assistantStandArt === 'function' && ((outfit && assistantStandArt(who, expression, outfit)) || assistantStandArt(who, expression))) || (typeof assistantArtFile === 'function' ? assistantArtFile(`${who.imageDir}/${who.imagePrefix}_${expression}.PNG`) : `${who.imageDir}/${who.imagePrefix}_${expression}.PNG`); // 胸像は WebP(r1126-119 追記1)
};
const growthFxAssistantName = (assistantId) => {
  const who = growthFxAssistantOf(assistantId);
  return (who && who.name) || '';
};
// 仲良し度の、いまの段の中での位置(0〜100)。段の表は助手ごとに同じ点数(ASSISTANT_BOND_LEVELS)
const growthFxAssistantBondPct = (points) => {
  const p = growthFxNum(points);
  const stage = typeof assistantBondStage === 'function' ? assistantBondStage(p) : null;
  const next = typeof assistantBondNext === 'function' ? assistantBondNext(p) : null;
  if (!stage) return 0;
  if (!next) return 100;
  const span = Math.max(1, next.need - growthFxNum(stage.need));
  return growthFxPct(((p - growthFxNum(stage.need)) / span) * 100);
};
// 助手の仲良し度が上がった(60-app.jsx の addAssistantBondFor から。値と保存はそちらで済んでいる)
const growthFxAssistantBond = (assistantId, beforePoints, afterPoints) => {
  const before = growthFxNum(beforePoints), after = growthFxNum(afterPoints);
  if (!(after > before) || !growthFxAssistantOf(assistantId)) return;
  const name = growthFxAssistantName(assistantId);
  const lvOf = (p) => (typeof assistantBondLevel === 'function' ? assistantBondLevel(p) : 1);
  const levelFrom = lvOf(before), levelTo = lvOf(after);
  growthFxPush({ tier: 'small', kind: 'bond', who: assistantId, name, gain: after - before,
    pctFrom: levelTo > levelFrom ? 0 : growthFxAssistantBondPct(before), pctTo: growthFxAssistantBondPct(after) });
  if (levelTo <= levelFrom) return;
  // 新しく開いたもの(プロフィールの「ごほうび一覧」と同じ表から。56-screen-profile.jsx の assistantBondRewardRows)
  const gains = [];
  const rows = typeof assistantBondRewardRows === 'function' ? assistantBondRewardRows(assistantId) : [];
  for (let lv = levelFrom + 1; lv <= levelTo; lv++) {
    const row = rows.find(r => r && r.level === lv);
    if (!row) continue;
    if (row.rewards && row.rewards.length) gains.push({ icon: '🎁', text: 'ごほうび', note: `${row.rewards.join('・')}(ギフトボックスへ)` });
    (row.frames || []).forEach(frame => gains.push({ icon: '🖼️', text: (frame && frame.name) || `${name}の飾り枠`, note: 'プロフィールで使える', isNew: true }));
    if (row.callStyle) gains.push({ icon: '💬', text: '呼ばれ方を自由に決められる', note: 'プロフィールの助手の欄から', isNew: true });
  }
  const stage = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(levelTo, assistantId) : null;
  growthFxPush({ tier: 'level', kind: 'bond', who: assistantId, levelFrom, levelTo,
    title: '仲良し度 UP!', sub: `${name} との仲良し度が Lv.${levelTo} になった${stage && stage.title ? `(${stage.title})` : ''}`,
    face: growthFxAssistantFace(assistantId, 'excited'), gains });
};
// マスモンに絆経験値のアイテムを使った(60-app.jsx の useBondXpTickets から)
const growthFxMasuBondItem = ({ masuName, image, itemName, itemEmoji, count, gain, before, after, note = '' }) => {
  if (!before || !after || !(growthFxNum(gain) > 0)) return;
  const pct = (info) => growthFxPct((growthFxNum(info.xpIntoLevel) / Math.max(1, growthFxNum(info.xpForNext))) * 100);
  growthFxPush({ tier: 'item', kind: 'star', title: `${masuName} に ${itemName}！`, item: `${itemEmoji || ''} ${itemName} ×${count}`, sub: note ? String(note) : undefined,
    faces: image ? [image] : [], faceRound: true,
    rows: [{ kind: 'star', label: '絆Lv', levelFrom: before.level, levelTo: after.level, pctFrom: pct(before), pctTo: pct(after), gain, unit: '絆経験値' }] });
};
// ブリーダーLvが上がった(60-app.jsx でブリーダー経験値を足した所から)。経験値の伸びは結果画面のバーで見せているので、ここは Lvアップだけ
// opts.quick … 裏周回で上がったぶん(クイック周回ぶんの配布・どこでも裏クイックの周回ぶん)。出す場所をホームだけに絞る印で、
//   まとめ直しのときに消えないよう growthFxPush の側でも扱いは変えない(片方に印があれば、まとめた1枚にも印が残る)
const growthFxBreederLevel = (levelFrom, levelTo, breederName = '', opts = {}) => {
  const a = growthFxNum(levelFrom), b = growthFxNum(levelTo);
  if (!(b > a)) return;
  growthFxPush({ tier: 'level', kind: 'breeder', who: 'self', levelFrom: a, levelTo: b,
    ...(opts && opts.quick ? { quick: true } : {}),
    title: 'ブリーダーLv UP!', sub: `${breederName ? `${breederName} の` : ''}ブリーダーLvが Lv.${b} になった`, gains: [] });
};
// 貯まっているシートを、いま出してよいか(1枚ずつ見る。GrowthFxLayer が先頭から出せるものを探す)
//   裏周回ぶん(quick の印)は、全面を出してよい条件(vis.level)に加えて、ホームそのものを見ている(atHome)ときだけ出す。
//   サクセスなど HOME の上に開く画面にいるときは atHome が偽になり、ホームへ戻るまで貯まったままになる(2026-11-17 社長)
const growthFxSheetReady = (sheet, vis, atHome) => {
  if (!sheet || !vis || !vis.sheet) return false;
  if (sheet.tier !== 'level') return true;
  if (!vis.level) return false;
  if (sheet.quick && !atHome) return false;
  return true;
};

// ---------- 公開前の値の呼び出し口(呼ぶのはそれぞれの担当。公開の印が真になるまで呼ばれない) ----------
// 友情Lv(助手どうし・ナカヨシ)。points は2人の友情の点数。段の表は ASSISTANT_PEER_BOND_LEVELS
const growthFxPeerPct = (points) => {
  const list = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' && Array.isArray(ASSISTANT_PEER_BOND_LEVELS) ? ASSISTANT_PEER_BOND_LEVELS : [];
  const p = growthFxNum(points);
  let cur = list[0], next = null;
  for (let i = 0; i < list.length; i++) { if (p >= growthFxNum(list[i].min)) { cur = list[i]; next = list[i + 1] || null; } }
  if (!cur) return 0;
  if (!next) return 100;
  return growthFxPct(((p - growthFxNum(cur.min)) / Math.max(1, growthFxNum(next.min) - growthFxNum(cur.min))) * 100);
};
const growthFxPeerLevelName = (level, lifeName = true) => {
  const list = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' && Array.isArray(ASSISTANT_PEER_BOND_LEVELS) ? ASSISTANT_PEER_BOND_LEVELS : [];
  const row = list.find(r => r && r.level === level);
  return row ? ((lifeName && row.lifeName) || row.name || '') : '';
};
// 2人の友情Lvが上がった(どの道で上がっても、assistantPeerGain の結果 { pair, levelBefore, levelAfter } を渡せばよい)
const growthFxPeerLevel = ({ pair, levelBefore, levelAfter } = {}) => {
  if (!Array.isArray(pair) || pair.length !== 2 || !(growthFxNum(levelAfter) > growthFxNum(levelBefore))) return;
  if (!growthFxAssistantOf(pair[0]) || !growthFxAssistantOf(pair[1])) return;
  const [a, b] = pair;
  const stage = growthFxPeerLevelName(levelAfter);
  growthFxPush({ tier: 'level', kind: 'friend', who: [a, b].sort().join('-'), levelFrom: levelBefore, levelTo: levelAfter,
    title: '友情Lv UP!', sub: `${growthFxAssistantName(a)} と ${growthFxAssistantName(b)} の友情Lvが Lv.${levelAfter} になった${stage ? `(${stage})` : ''}`,
    face: growthFxAssistantFace(a, 'excited'), gains: [] });
};
// 2人に品物を渡した。名前と絵は持ち物のデータ(BREEDER_MARKET_ITEMS の name・emoji)から取る(種類・名前はあとで変わるため書き込まない)
//   reaction … 'like' | 'dislike' | null(好き嫌いが入ったら渡す) / playerGain … あなたとの仲良し度の増えた量(2人それぞれ)
//   playerGains … 1人ずつの仲良し度の量 [a, b](助手ライフの道具は好みで変わる・2026-11-08)/ likes … 1人ずつの好み ['like'|'mid'|'bad', …](顔の表情)
const growthFxPeerItem = ({ pair, itemId, pointsBefore, pointsAfter, levelBefore, levelAfter, reaction = null, playerGain = 0, playerGains = null, likes = null } = {}) => {
  if (!Array.isArray(pair) || pair.length !== 2 || !growthFxAssistantOf(pair[0]) || !growthFxAssistantOf(pair[1])) return;
  const gain = growthFxNum(pointsAfter) - growthFxNum(pointsBefore);
  if (!(gain > 0) && !(growthFxNum(playerGain) > 0)) return;
  const items = typeof BREEDER_MARKET_ITEMS !== 'undefined' && Array.isArray(BREEDER_MARKET_ITEMS) ? BREEDER_MARKET_ITEMS : [];
  const item = items.find(i => i && i.id === itemId) || {};
  const [a, b] = pair;
  const rows = [];
  if (gain > 0) rows.push({ kind: 'friend', label: '2人の友情', levelFrom: levelBefore, levelTo: levelAfter,
    pctFrom: growthFxPeerPct(pointsBefore), pctTo: growthFxPeerPct(pointsAfter), gain });
  // 好みが渡っていれば、1人ずつの行にして好みを字で出す(2026-11-11 社長 案5 A「結果の札に好み」。顔の表情だけだと、好みが分かったことに気づけない)
  const likeWord = (i) => { const l = Array.isArray(likes) ? likes[i] : null; return l === 'like' ? '・💗 好き！' : l === 'bad' ? '・💧 苦手…' : l === 'mid' ? '・ふつう' : ''; };
  const each = Array.isArray(playerGains) && playerGains.length === 2 && (playerGains[0] !== playerGains[1] || (Array.isArray(likes) && likes.length === 2));
  if (each) pair.forEach((id, i) => { if (growthFxNum(playerGains[i]) > 0) rows.push({ kind: 'bond', label: `仲良し度(${growthFxAssistantName(id)}${likeWord(i)})`, pctFrom: 0, pctTo: 100, gain: growthFxNum(playerGains[i]) }); });
  else if (growthFxNum(playerGain) > 0) rows.push({ kind: 'bond', label: 'あなたとの仲良し度(2人とも)', pctFrom: 0, pctTo: 100, gain: growthFxNum(playerGain) });
  const faceOf = (i) => { const l = Array.isArray(likes) ? likes[i] : null; return l === 'bad' ? 'troubled' : l === 'like' ? 'excited' : l === 'mid' ? 'happy' : (reaction === 'dislike' ? 'troubled' : reaction === 'like' ? 'excited' : 'happy'); };
  const face = (id) => growthFxAssistantFace(id, faceOf(pair.indexOf(id)));
  growthFxPush({ tier: 'item', kind: 'friend', title: `${growthFxAssistantName(a)} と ${growthFxAssistantName(b)} に ${item.name || ''}！`,
    item: `${item.emoji || ''} ${item.name || ''} ×1`, faces: [face(a), face(b)].filter(Boolean), reaction, rows });
};
// セッションLv(モンヒロビートの助手・マモリ)。マルチの結果で決まるが、マルチの最中は出さず、出してよい画面へ戻ってから出す。
//   何人も一度に上がったら1回にまとめる(list に [{ assistantId, levelBefore, levelAfter, tickets }] を全部入れて呼ぶ)
// 一度に何段も上がっても、助手ごとに1行(「みゅあ セッションLv.7 → 18 +11」)。途中で開いたものは、その行の下に小さく添える。
//   行は GROWTH_FX_SESSION_ROWS_MAX 人まで。それより多いときは「ほか◯人」の1行にまとめる(画面の外に出さない)
const GROWTH_FX_SESSION_ROWS_MAX = 4;
// セッションLv で開くもの(ヘルプ「セッションLvで開くもの」と同じ。数字は 33-rhythm-assistant-session.jsx の定数から読む)
const growthFxSessionUnlocks = () => {
  const L = (v, d) => (typeof v !== 'undefined' && Number.isFinite(Number(v)) ? Number(v) : d);
  const rows = [
    [L(typeof RHYTHM_ASSIST_SESSION_TASTE_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_TASTE_LEVEL : undefined, 10), '好きな曲が見える'],
    [L(typeof RHYTHM_ASSIST_SESSION_GLOW_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_GLOW_LEVEL : undefined, 15), 'サビで顔が光る'],
    [L(typeof RHYTHM_ASSIST_SESSION_CHEER_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_CHEER_LEVEL : undefined, 25), '得意の応援'],
    [L(typeof RHYTHM_ASSIST_SESSION_FRAME_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_FRAME_LEVEL : undefined, 45), '結果の枠が助手の色に'],
    [L(typeof RHYTHM_ASSIST_SESSION_BADGE_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_BADGE_LEVEL : undefined, 50), 'プロフィールにバッジ'],
    [L(typeof RHYTHM_ASSIST_SESSION_LISTEN_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_LISTEN_LEVEL : undefined, 75), '曲の聞きどころ'],
    [L(typeof RHYTHM_ASSIST_SESSION_BACK_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_BACK_LEVEL : undefined, 90), '名前入りの背景'],
    [L(typeof RHYTHM_ASSIST_SESSION_MASTER_LEVEL !== 'undefined' ? RHYTHM_ASSIST_SESSION_MASTER_LEVEL : undefined, 100), '称号「セッションマスター」'],
  ];
  const bonus = typeof RHYTHM_ASSIST_SESSION_P_BONUS !== 'undefined' && Array.isArray(RHYTHM_ASSIST_SESSION_P_BONUS) ? RHYTHM_ASSIST_SESSION_P_BONUS : [];
  bonus.forEach(([lv, rate]) => rows.push([Number(lv), `ビートP +${Math.round(Number(rate) * 100)}%`]));
  return rows.filter(r => Number.isFinite(r[0])).sort((a, b) => a[0] - b[0]);
};
const growthFxSessionSheet = (list = []) => {
  const ups = (Array.isArray(list) ? list : []).filter(u => u && growthFxNum(u.levelAfter) > growthFxNum(u.levelBefore) && growthFxAssistantOf(u.assistantId));
  // 助手ごとにまとめる(いちばん前の Lv から、いちばん後の Lv へ。券は足す)。並びは最初に上がった順
  const by = new Map();
  ups.forEach(u => {
    const id = u.assistantId, b = growthFxNum(u.levelBefore), a = growthFxNum(u.levelAfter), t = growthFxNum(u.tickets);
    const cur = by.get(id);
    if (!cur) by.set(id, { assistantId: id, levelBefore: b, levelAfter: a, tickets: t > 0 ? t : 0 });
    else { cur.levelBefore = Math.min(cur.levelBefore, b); cur.levelAfter = Math.max(cur.levelAfter, a); cur.tickets += t > 0 ? t : 0; }
  });
  // いちばん多く上がった助手を先頭に(盾の Lv と顔はこの人。同じなら最初に上がった順)
  const rows = [...by.values()].map((r, i) => ({ ...r, i })).sort((a, b) => (b.levelAfter - b.levelBefore) - (a.levelAfter - a.levelBefore) || a.i - b.i);
  const unlocks = growthFxSessionUnlocks();
  const gainOf = (r) => {
    const opened = unlocks.filter(([lv]) => lv > r.levelBefore && lv <= r.levelAfter).map(([lv, text]) => `Lv.${lv} ${text}`);
    const notes = [...(r.tickets > 0 ? [`セッション券 ×${r.tickets}`] : []), ...opened];
    // 開いたものが多いときは3つまで(残りは「ほか◯つ」)
    const note = notes.length > 3 ? `${notes.slice(0, 3).join('・\u200b')}・\u200bほか${notes.length - 3}つ` : notes.join('・\u200b');
    return { icon: '🎤', text: `${growthFxAssistantName(r.assistantId)} セッションLv.${r.levelBefore} → ${r.levelAfter}`,
      up: `+${r.levelAfter - r.levelBefore}`, note, session: true };
  };
  const shown = rows.length > GROWTH_FX_SESSION_ROWS_MAX ? rows.slice(0, GROWTH_FX_SESSION_ROWS_MAX - 1) : rows;
  const gains = shown.map(gainOf);
  if (shown.length < rows.length) {
    const rest = rows.slice(shown.length);
    gains.push({ icon: '🎤', text: `ほか${rest.length}人`, note: rest.map(r => `${growthFxAssistantName(r.assistantId)} Lv.${r.levelAfter}`).join('・'), session: true });
  }
  const top = rows[0] || null;
  return { sessionUps: ups, levelFrom: top ? top.levelBefore : 0, levelTo: top ? top.levelAfter : 0,
    // 折れ目は言葉の切れ目だけ(U+200B。.sub は keep-all)
    sub: rows.length > 1 ? 'いっしょに演奏した\u200b助手の\u200bセッションLvが\u200b上がった' : top ? `${growthFxAssistantName(top.assistantId)} とのセッションLvが Lv.${top.levelAfter} になった` : '',
    face: top ? growthFxAssistantFace(top.assistantId, 'excited') : null,
    // 1人で、添えるもの(券・開いたもの)も無いときは行を出さない(大きな数字だけで足りる)
    gains: rows.length > 1 || (gains[0] && (gains[0].note || rows[0].levelAfter - rows[0].levelBefore > 1)) ? gains : [] };
};
const growthFxSessionLevel = (list = []) => {
  const sheet = growthFxSessionSheet(list);
  if (!sheet.sessionUps.length) return;
  // 何回かに分けて届いても1枚にまとめる(key を1つに決める)
  growthFxPush({ tier: 'level', kind: 'session', key: 'session:all', who: 'session', title: 'セッションLv UP!', ...sheet });
};

// ---------- 見た目 ----------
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

// いま出してよいか(画面と、画面の上に出ているもの)。tools/ui/growth-fx-check.js が確かめる
//   all … 札も含めて出す / sheet … 真ん中のカード・Lvアップも出す
//   level … Lvアップの全面も出す(裏クイックをどこでも回しているあいだは HOME だけ)
const growthFxVisible = (screen, domHold = {}) => {
  const all = GROWTH_FX_CALM_SCREENS.has(screen) && !domHold.all;
  const sheet = all && !domHold.sheet;
  return { all, sheet, level: sheet && !domHold.rite && !(domHold.quickAnywhere && screen !== 'HOME') };
};
// 軽さ: 端末の「動きを減らす」と最軽量は minimal、標準・軽めは reduced、豪華は full
const growthFxLevelOf = (load) => {
  let reduce = false;
  try { reduce = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
  if (reduce || load === 'MINIMAL') return 'minimal';
  if (load === 'STANDARD' || load === 'LIGHT') return 'reduced';
  return 'full';
};

// 決まった並びの粒(毎回同じ形。乱数を使わないので止め絵の検査でぶれない)
const growthFxBurstBits = (n, delay, size) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, r = 150 + (i % 3) * 40;
  return { x: `${Math.round(Math.cos(a) * r)}px`, y: `${Math.round(Math.sin(a) * r - 30)}px`, r: `${(i * 47) % 90 - 45}deg`, d: `${(delay + (i % 4) * 0.04).toFixed(2)}s`, s: size - (i % 3) * 4 };
});
const GROWTH_FX_CONFETTI_COLORS = ['#fde047', '#ffffff', '#c084fc', '#22d3ee'];

// 数え上げ(TrainingCountUp と同じ考え方。軽い設定では最初から最後の数)
const GrowthFxCount = ({ from = 0, to = 0, delay = 0, duration = 1000, instant = false, prefix = '' }) => {
  const [v, setV] = useState(instant ? to : from);
  useEffect(() => {
    if (instant) { setV(to); return undefined; }
    let raf = 0; const t0 = performance.now() + delay;
    const step = (now) => {
      const x = Math.max(0, Math.min(1, (now - t0) / Math.max(1, duration)));
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - x, 3))));
      if (x < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, to, delay, duration, instant]);
  return <span>{prefix}{Number(v).toLocaleString()}</span>;
};

// ゲージ(Lvをまたぐときは満タン → 0 → 伸び直す。LevelGrowthBar と同じ動き)
const GrowthFxGauge = ({ from = 0, to = 0, wrap = false, delay = 700, instant = false }) => {
  const [w, setW] = useState(instant ? to : from);
  const [noTr, setNoTr] = useState(false);
  useEffect(() => {
    if (instant) { setW(to); return undefined; }
    const ts = [];
    if (wrap) {
      ts.push(setTimeout(() => setW(100), delay));
      ts.push(setTimeout(() => { setNoTr(true); setW(0); }, delay + 650));
      ts.push(setTimeout(() => { setNoTr(false); setW(to); }, delay + 720));
    } else ts.push(setTimeout(() => setW(to), delay));
    return () => ts.forEach(clearTimeout);
  }, [from, to, wrap, delay, instant]);
  return <div className="mh-gfx-gauge"><i style={{ width: `${w}%`, transition: noTr ? 'none' : 'width .65s cubic-bezier(.3,0,.2,1)' }}/></div>;
};

const GrowthFxChip = ({ chip, level, held }) => {
  const k = growthFxKind(chip.kind);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (held) return undefined;
    setOut(false);
    const ms = chip.text ? GROWTH_FX_TEXT_MS : GROWTH_FX_SMALL_MS;
    const t1 = setTimeout(() => setOut(true), ms);
    const t2 = setTimeout(() => growthFxDropSmall(chip.id), ms + 320);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [chip.id, chip.rev, held]);
  const pts = level === 'full' ? [0, 1, 2, 3] : [];
  // 文の一行だけの札(裏クイックの結果)。狭いときの小さい形(mini)でも文は消さない
  if (chip.text) return (
    <div className={`mh-gfx-chip text${out ? ' out' : ''}`} data-growth-fx-chip={chip.kind} data-growth-fx-chip-id={chip.id} style={{ '--gc': k.color }}>
      <span className="ico beat" aria-hidden="true">{cardIconNode(k.icon, 13)}</span>
      <span className="txt"><b>{k.label}</b> {chip.text}</span>
    </div>
  );
  return (
    <div className={`mh-gfx-chip${out ? ' out' : ''}`} data-growth-fx-chip={chip.kind} style={{ '--gc': k.color }}>
      <span key={`i${chip.rev}`} className="ico beat" aria-hidden="true">{cardIconNode(k.icon, 13)}</span>
      <span className="min-w-0"><span className="who block">{chip.name ? `${chip.name}・` : ''}{k.gainLabel || k.label}</span>
        <span className="bar block"><i style={{ width: `${chip.pctTo}%` }}/></span></span>
      <span key={`n${chip.rev}`} className="num pop">+{Number(chip.gain).toLocaleString()}</span>
      {pts.map(i => <span key={`p${chip.rev}-${i}`} className="pt" aria-hidden="true" style={{ '--dx': `${(i * 53) % 50 - 25}px`, animationDelay: `${0.15 + i * 0.1}s` }}>{k.particle}</span>)}
    </div>
  );
};

const GrowthFxItemCard = ({ sheet, level, onClose }) => {
  const k = growthFxKind(sheet.kind);
  const instant = level === 'minimal';
  useEffect(() => { const t = setTimeout(onClose, GROWTH_FX_ITEM_MS); return () => clearTimeout(t); }, [sheet.id]);
  const reaction = sheet.reaction === 'like' || sheet.reaction === 'dislike' ? sheet.reaction : null;
  return (
    <div className={`mh-gfx-sheet item mh-gfx-${level}`} data-growth-fx-sheet="item" data-growth-fx-kind={sheet.kind} role="dialog" aria-label={sheet.title || ''}
      style={{ '--gc': k.color }} onClick={onClose}>
      <div className="mh-gfx-card">
        {(sheet.faces || []).length > 0 && <div className="faces">{sheet.faces.map((src, i) => <img key={i} src={src} alt="" className={sheet.faceRound ? 'round' : ''} style={{ animationDelay: `${0.4 + i * 0.15}s` }}/>)}</div>}
        <div className="ttl">{sheet.title}{reaction && <span className={`tag ${reaction}`}>{reaction === 'like' ? '大好き！' : 'ちょっと苦手…'}</span>}</div>
        {sheet.item && <div className="itm">{sheet.item}</div>}
        {sheet.sub && <div className="itm" data-growth-fx-note>{sheet.sub}</div>}
        {(sheet.rows || []).map((row, i) => {
          const rk = growthFxKind(row.kind);
          const lvUp = growthFxNum(row.levelTo) > growthFxNum(row.levelFrom);
          return (
            <div key={i} className="mh-gfx-row" style={{ '--rc': rk.color }}>
              <span className="ico" aria-hidden="true">{cardIconNode(rk.icon, 18)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="lab"><em>{row.label || rk.label}{row.levelTo != null ? <> Lv.<GrowthFxCount from={row.levelFrom} to={row.levelTo} delay={900} duration={900} instant={instant}/></> : null}</em>
                  {lvUp && <span className="up" style={{ animationDelay: instant ? '0s' : '1.6s' }}>Lv +{row.levelTo - row.levelFrom}</span>}</div>
                <GrowthFxGauge from={row.pctFrom} to={row.pctTo} wrap={lvUp} delay={700 + i * 400} instant={instant}/>
              </div>
              <div className="val"><GrowthFxCount from={0} to={growthFxNum(row.gain)} delay={700 + i * 400} duration={1100} instant={instant} prefix="+"/>{row.unit && <small>{row.unit}</small>}</div>
            </div>
          );
        })}
        <div className="mh-gfx-hint">押すと閉じる</div>
      </div>
      {level === 'full' && <div className="mh-gfx-burst" aria-hidden="true">{growthFxBurstBits(reaction === 'like' ? 18 : 12, 0.7, 18).map((b, i) =>
        <span key={i} style={{ '--x': b.x, '--y': b.y, '--r': b.r, '--d': b.d, fontSize: `${b.s}px` }}>{k.particle}</span>)}</div>}
    </div>
  );
};

const GrowthFxLevelUp = ({ sheet, level, onClose }) => {
  const k = growthFxKind(sheet.kind);
  const [done, setDone] = useState(level === 'minimal');
  const opened = useRef(Date.now());
  useEffect(() => { try { if (level !== 'minimal' && typeof Audio_ !== 'undefined') Audio_.se.levelUp(); } catch {} }, [sheet.id]);
  // 押すと先へ: 演出中 → 最後の形 → 閉じる(開いた直後の押し間違いでは閉じない)
  const next = () => { if (Date.now() - opened.current < 250) return; if (!done) setDone(true); else onClose(); };
  const gains = Array.isArray(sheet.gains) ? sheet.gains : [];
  // 一気に2つ以上上がったときは「Lv.元 → Lv.いま」を出す(2026-11-11 社長「元のレベルとどこまで上がったかを見せて」)
  const jumpFrom = growthFxNum(sheet.levelFrom), jumpTo = growthFxNum(sheet.levelTo);
  const jump = jumpFrom > 0 && jumpTo - jumpFrom >= 2;
  const label = jump ? `${k.label}が Lv.${jumpFrom} から Lv.${jumpTo} に上がりました` : `${k.label}が Lv.${sheet.levelTo} に上がりました`;
  if (level === 'minimal') {
    return (
      <div className="mh-gfx-sheet level-mini mh-gfx-minimal" data-growth-fx-sheet="level" data-growth-fx-kind={sheet.kind} role="dialog" aria-label={label}
        style={{ '--gc': k.color, background: '#0b102699' }} onClick={onClose}>
        <div className="mh-gfx-band"><span className="big">{cardIconNode(k.icon, 20)} {k.label} {jump ? `Lv.${jumpFrom} → ` : ''}Lv.{sheet.levelTo}</span>
          <small>{sheet.sub}{gains.length ? ` ・ ${gains.map(g => g.text).join('・')}` : ''}</small><small>押すと閉じる</small></div>
      </div>
    );
  }
  const conf = level === 'full' ? Array.from({ length: 24 }, (_, i) => ({ c: i % 2 ? k.color : GROWTH_FX_CONFETTI_COLORS[i % 4],
    x: `${(i * 71) % 340 - 170}px`, y: `${(i * 43) % 300 - 200}px`, r: `${i * 57}deg`, d: `${(0.5 + (i % 6) * 0.05).toFixed(2)}s` })) : [];
  return (
    <div className={`mh-gfx-sheet level mh-gfx-${level}${done ? ' mh-gfx-done' : ''}${sheet.face ? ' has-face' : ''}`} data-growth-fx-sheet="level" data-growth-fx-kind={sheet.kind}
      role="dialog" aria-modal="true" aria-label={label} tabIndex={0} style={{ '--gc': k.color, '--gd': k.deep }} onClick={next}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); next(); } }}>
      <div className="mh-gfx-rays" aria-hidden="true"/>
      {conf.map((c, i) => <span key={i} className="mh-gfx-conf" aria-hidden="true" style={{ background: c.c, '--x': c.x, '--y': c.y, '--r': c.r, '--d': c.d }}/>)}
      {sheet.face && <img className="mh-gfx-face" src={sheet.face} alt=""/>}
      <div className="mh-gfx-lv">
        <div className="left">
          <div className="mh-gfx-emblem">
            <svg viewBox="0 0 100 100" aria-hidden="true">{sheet.kind === 'bond'
              ? <path d="M50 88 C20 66 6 50 6 32 C6 18 17 8 30 8 C40 8 46 14 50 21 C54 14 60 8 70 8 C83 8 94 18 94 32 C94 50 80 66 50 88Z" fill={k.color} stroke="#fff" strokeWidth="3"/>
              : sheet.kind === 'friend'
                ? <g fill={k.color} stroke="#fff" strokeWidth="3"><circle cx="36" cy="52" r="32"/><circle cx="64" cy="52" r="32" fillOpacity=".85"/></g>
                : sheet.kind === 'star'
                  ? <path d="M50 4 L62 36 L96 38 L69 59 L79 93 L50 73 L21 93 L31 59 L4 38 L38 36 Z" fill={k.color} stroke="#fff" strokeWidth="3"/>
                  : <path d="M50 6 L88 20 L84 58 C80 76 66 88 50 95 C34 88 20 76 16 58 L12 20 Z" fill={k.color} stroke="#fff" strokeWidth="3"/>}</svg>
            <span className="n"><small>Lv.</small>{sheet.levelTo}</span>
            <div className="mh-gfx-ring" aria-hidden="true"/>
          </div>
          <div className="ttl">{sheet.title || `${k.label} UP!`}</div>
          {jump && <div className="sub" data-growth-fx-level-jump><b>Lv.{jumpFrom} → Lv.{jumpTo}</b></div>}
          {sheet.sub && <div className="sub">{sheet.sub}</div>}
        </div>
        {gains.length > 0 && <ul className="mh-gfx-gains" aria-label="新しく開いたもの">
          {gains.map((g, i) => (
            <li key={i} style={{ '--d': `${1.2 + i * 0.3}s` }}>
              <span aria-hidden="true">{cardIconNode(g.icon || '✨', 14)}</span>
              <span className="min-w-0"><b>{String(g.text || '')}</b>{g.note && <small>{String(g.note)}</small>}</span>
              {g.up && <span className="new" data-gfx-session-up>{String(g.up)}</span>}
              {g.isNew && <span className="new">NEW</span>}
            </li>
          ))}
        </ul>}
      </div>
      <div className="mh-gfx-lv-hint">{done ? '押すと閉じる' : '押すと先へ'}</div>
    </div>
  );
};

// 小さな札の置き場所(2026-11-08 窓口「通知が下の文字を隠さない位置に」)。右上のいつもの高さ(52px)で、下に文字やボタンがあれば、
//   上の帯(8px)→ 少し下(96・140px)→ 下のほう の順に、下に文字もボタンもない高さを探して置く。どこも空いていなければいつもの高さ
const GROWTH_FX_CHIP_TOPS = [52, 8, 96, 140];
//   2026-11-08 窓口「フレンドの家で、知らせが部屋の名前・顔・声をかけた吹き出しを隠す」: 6つの点だけでは、点のあいだの短い名前や顔の絵を見逃していた。
//   点で見たあとに、札の四角に重なる 文字・ボタン・絵(顔) を全部見る(見えているものだけ。画面いっぱいの入れ物や背景は数えない)
const GROWTH_FX_CHIP_BUSY_SEL = 'button,a,input,[role="tab"],[role="button"],[data-assistant-bubble],img,svg,p,span,b,small,strong,em,h1,h2,h3,h4,li,label,div,[data-alf-face]';
// 置き直し1回ぶんの控え(cache が無いときは、その場で作って捨てる=今までと同じ測り方)。
//   growthFxChipSnapshot … 画面の押せる物・字・絵の四角と、見えているか・字の範囲を1度だけ測る
//   growthFxChipPointStack … ある点の下にある要素の並び(同じ点は1度だけ聞く)
const growthFxChipSnapshot = (cache) => {
  if (cache && cache.snap) return cache.snap;
  const snap = [];
  for (const el of document.querySelectorAll(GROWTH_FX_CHIP_BUSY_SEL)) {
    const e = el.getBoundingClientRect();
    if (e.width && e.height) snap.push({ el, e, shown: null });
  }
  if (cache) cache.snap = snap;
  return snap;
};
// 控えの1つについて、見えているか・字の範囲を測る。札の四角にかかった物だけ、初めての時に1度(2026-12-24。前は画面の全部を先に測っていた)
const growthFxChipDetail = (it) => {
  if (it.shown !== null) return it;
  const { el } = it, cs = getComputedStyle(el);
  it.shown = !(cs.visibility === 'hidden' || Number(cs.opacity) === 0);
  it.isPic = /^(IMG|SVG)$/i.test(el.tagName) || el.hasAttribute('data-alf-face');
  it.isAct = el.matches('button,a,input,[role="tab"],[role="button"],[data-assistant-bubble]');
  it.textRects = [];
  if (it.shown) for (const n of el.childNodes) { if (n.nodeType !== 3 || !n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); it.textRects.push(...rg.getClientRects()); }
  return it;
};
const growthFxChipPointStack = (cache, x, y) => {
  if (!cache) return document.elementsFromPoint(x, y);
  const pts = cache.pts || (cache.pts = new Map());
  const k = `${Math.round(x * 2)},${Math.round(y * 2)}`;
  let v = pts.get(k);
  if (!v) { v = document.elementsFromPoint(x, y); pts.set(k, v); }
  return v;
};
const growthFxChipRange = (box) => {
  // 札は動き(出てくるときのずれ)で入れ物より上にはみ出して描かれ、置いた直後より最後に上へ上がって止まるので、入れ物と札の両方を含む範囲に上12px・下4pxを足して測る(2026-11-08 ナカヨシ8: 10px 上の字を見落とした)
  const r = [...box.querySelectorAll('.mh-gfx-chip')].reduce((a, c) => { const q = c.getBoundingClientRect(); if (!q.width || !q.height) return a; /* 1枚にまとめたとき隠れた札(大きさ0)は数えない */ return { left: Math.min(a.left, q.left), top: Math.min(a.top, q.top - 12), right: Math.max(a.right, q.right), bottom: Math.max(a.bottom, q.bottom + 4) }; }, (() => { const b = box.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom }; })());
  r.width = r.right - r.left; r.height = r.bottom - r.top;
  // core … 余白を足さない、札そのものの四角
  r.core = [...box.querySelectorAll('.mh-gfx-chip')].reduce((a, c) => { const q = c.getBoundingClientRect(); return !q.width || !q.height ? a : { left: Math.min(a.left, q.left), top: Math.min(a.top, q.top), right: Math.max(a.right, q.right), bottom: Math.max(a.bottom, q.bottom) }; }, { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
  return r;
};
// 並べ方(小さく・横1列・左寄せ)を決めた後の、高さごとの札の範囲(2026-12-24)。札を動かすと、測るたびに画面の配置の計算がやり直しになる。
//   高さを変えても札は同じ形のまま平行に動くだけなので、2つの高さで1度ずつ測り、残りは計算で出す。🔄横は横へ動くので、動く向きも測った2つから取る。
//   2つの形が違った時は null を返し、今までどおり1つずつ動かして測る
const growthFxChipTopAt = (box, t) => { box.style.top = `calc(env(safe-area-inset-top, 0px) + ${t}px)`; };
const growthFxChipRanges = (box) => {
  const a0 = 8, a1 = 108;
  growthFxChipTopAt(box, a0); const p = growthFxChipRange(box);
  growthFxChipTopAt(box, a1); const q = growthFxChipRange(box);
  const dx = (q.left - p.left) / (a1 - a0), dy = (q.top - p.top) / (a1 - a0);
  if (Math.abs(q.width - p.width) > 0.05 || Math.abs(q.height - p.height) > 0.05 || Math.abs(Math.abs(dx) + Math.abs(dy) - 1) > 0.01) return null;
  return (t) => { const x = dx * (t - a0), y = dy * (t - a0), c = p.core; return { left: p.left + x, right: p.right + x, top: p.top + y, bottom: p.bottom + y, width: p.width, height: p.height, core: { left: c.left + x, right: c.right + x, top: c.top + y, bottom: c.bottom + y } }; };
};
// 札の四角にかかる物の重さ(0 なら空き)。押せるもの・字は重く(3・2)、絵は軽く(1)数える。first が真なら1つ見つけたところで返す
//   cache(省略できる)… 1回の置き直し(place)のあいだだけ使い回す控え。置き場所の候補は何十通りもあり、画面の要素の四角・字の範囲・見えているか・点の下にある物は
//   札の位置が変わっても変わらない(札の中は数えない)ので、候補ごとに測り直さず1度だけ測る(2026-11-11 M/B管理の長いタスク。測り方・数え方は変えない)
const growthFxChipSpotScore = (box, first = false, cache = null, rect = null, limit = Infinity) => {
  const stop = first ? 1 : limit; // 重さがここに届いたら、残りは数えずに返す(重さは増えるだけなので、いまの一番より軽くなることは無い)
  if (typeof document === 'undefined' || !document.elementsFromPoint) return 0;
  const r = rect || growthFxChipRange(box);
  let score = 0;
  const vw = window.innerWidth, vh = window.innerHeight;
  // 画面の外にはみ出す置き場所は選ばない(見えない札になる)。札は出てくる動きの途中で測ることがあるので、端から4px内側までを使う
  //   (🔄横では回した画面の下が端末の左になるので、上下左右どれも見る。上は札が上へずれる分の12pxを足してある)
  if (r.left < 4 || r.top < -8 || r.right > vw - 4 || r.bottom > vh - 4) { score += 5; if (score >= stop) return score; }
  const hit = (e) => Math.min(r.right, e.right) - Math.max(r.left, e.left) > 1 && Math.min(r.bottom, e.bottom) - Math.max(r.top, e.top) > 1;
  // 手前に別のものが重なって見えていない要素は数えない(角と真ん中の2点で見る。角だけだと、角に顔の丸が乗った地図の札を見落とした)
  const seen = (el, e) => { const x0 = Math.max(r.left, e.left), y0 = Math.max(r.top, e.top), x1 = Math.min(r.right, e.right), y1 = Math.min(r.bottom, e.bottom);
    return [[x0 + 1, y0 + 1], [(x0 + x1) / 2, (y0 + y1) / 2]].some(([cx, cy]) => { const top = growthFxChipPointStack(cache, cx, cy).find(x => !box.contains(x) && !x.contains(box)); return !top || top === el || el.contains(top) || top.contains(el); }); };
  // 下から出るシート(助手ライフ・フレンドの家の .mhl-sheet・窓 role=dialog)が開いているあいだは、シートの四角を丸ごと避ける
  //   (中のボタンだけを見ると、小さい画面でシートの「やめる」の上を選ぶ回があった。2026-11-08 ミハリ 375×667)
  for (const sh of document.querySelectorAll('.mhl-sheet,[data-mhl-sheet],[role="dialog"]')) {
    if (box.contains(sh) || sh.contains(box)) continue;
    const e = sh.getBoundingClientRect();
    if (!e.width || !e.height || !hit(e)) continue;
    const cs = getComputedStyle(sh); if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    score += 3; if (score >= stop) return score;
  }
  for (const it of growthFxChipSnapshot(cache)) {
    const el = it.el;
    if (box.contains(el)) continue;
    const e = it.e;
    if (!hit(e)) continue;
    if (!growthFxChipDetail(it).shown) continue;
    const { isPic, isAct } = it;
    // 字は、要素の四角ではなく字そのものの範囲で見る(幅いっぱいの見出しも拾う。2026-11-08 ナカヨシ8 ビートP交換所の題)
    if (it.textRects.length) {
      let on = null;
      for (const q of it.textRects) if (hit(q)) { on = q; break; }
      if (on && seen(el, on)) { score += isAct ? 3 : 2; if (score >= stop) return score; continue; }
      if (!isAct) continue;
    }
    // 押せるもの・絵は四角で見る(画面いっぱいの入れ物は数えない)
    if (!isPic && !isAct) continue;
    if (e.width > vw * 0.9 || e.height > vh * 0.5) continue;
    if (!seen(el, e)) continue;
    score += isAct ? 3 : 1;
    if (score >= stop) return score;
  }
  // 点の下にある物を聞くのは重いので、四角の重なりを見た後にする(足し算の順だけで、重さは変わらない)
  for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.25, 0.75]) {
    const x = r.left + r.width * fx, y = r.top + r.height * fy;
    const under = growthFxChipPointStack(cache, x, y).find(el => !box.contains(el) && !el.contains(box));
    if (!under) continue;
    if (under.closest('button,a,input,[role="tab"],[role="button"],[data-assistant-bubble]')) { score += 3; if (score >= stop) return score; }
    // 字は、その点に字そのものがあるときだけ(横幅いっぱいの題の空いた所を「字」と数えない)
    else if ([...under.childNodes].some(n => { if (n.nodeType !== 3 || !n.textContent.trim()) return false; const rg = document.createRange(); rg.selectNodeContents(n); return [...rg.getClientRects()].some(q => x >= q.left - 2 && x <= q.right + 2 && y >= q.top - 2 && y <= q.bottom + 2); })) { score += 2; if (score >= stop) return score; }
  }
  return score;
};
// 札そのもの(余白は足さない)が、見えている字・押せる物の上に乗るか、画面の外へ出るか(2026-12-24)
const growthFxChipCovers = (box, r, cache) => {
  const c = r.core;
  if (c.left < 0 || c.top < 0 || c.right > window.innerWidth || c.bottom > window.innerHeight) return true;
  const on = (el, e) => { const x0 = Math.max(c.left, e.left), y0 = Math.max(c.top, e.top), x1 = Math.min(c.right, e.right), y1 = Math.min(c.bottom, e.bottom);
    if (x1 - x0 <= 1 || y1 - y0 <= 1) return false;
    const top = growthFxChipPointStack(cache, (x0 + x1) / 2, (y0 + y1) / 2).find(x => !box.contains(x) && !x.contains(box)); return !top || top === el || el.contains(top) || top.contains(el); };
  for (const it of growthFxChipSnapshot(cache)) {
    if (box.contains(it.el) || (Math.min(r.right, it.e.right) - Math.max(r.left, it.e.left) <= 1 || Math.min(r.bottom, it.e.bottom) - Math.max(r.top, it.e.top) <= 1)) continue;
    if (!growthFxChipDetail(it).shown) continue;
    if (it.textRects.some(q => on(it.el, q))) return true;
    if (it.isAct && it.e.width <= window.innerWidth * 0.9 && it.e.height <= window.innerHeight * 0.5 && on(it.el, it.e)) return true;
  }
  return false;
};
// どんなに混んだ画面でも、知らせを乗せない所(2026-12-27)。助手ライフの周回の帯の「詳細」「止める」・時刻・戻る。
//   重さは絵を1枚ずつ数えるので、絵が何枚も重なる画面(家「今のふたり」)では、ボタン1つの上の方が軽くなり、「止める」に乗っていた
const GROWTH_FX_CHIP_KEEP_SEL = '[data-life-quick-run] button,[data-life-quick-run] small,[data-assistant-life-clock-box],[data-assistant-life-close],[data-alu-back],[data-alu-clock]';
//   札は消える時に12px上へずれ、🔄横では上が端末の右になるので、どの向きにも pad だけ広げて見る
const growthFxChipOnKeep = (r, cache, pad = 0) => {
  const keep = (cache && cache.keep) || [...document.querySelectorAll(GROWTH_FX_CHIP_KEEP_SEL)].map(el => el.getBoundingClientRect()).filter(e => e.width && e.height);
  if (cache) cache.keep = keep;
  const c = r.core;
  return keep.some(e => Math.min(c.right + pad, e.right) - Math.max(c.left - pad, e.left) > 1 && Math.min(c.bottom + pad, e.bottom) - Math.max(c.top - pad, e.top) > 1);
};
//   空きに見えても、乗せない所のすぐ隣は使わない(札は出てくる時に少し行き過ぎて止まるので、4px 離す)
const growthFxChipSpotBusy = (box, cache = null, rect = null) => { const r = rect || growthFxChipRange(box); return growthFxChipOnKeep(r, cache, 4) || growthFxChipSpotScore(box, true, cache, r) > 0; };
//   どの高さも下に文字・ボタンがあるとき(マーケットなど詰まった画面)は、名前とゲージを省いた小さな札(印と +数 だけ)にして、もう一度探す。
//   画面は少しあとで組み替わる(吹き出しが出るなど)ので、出してから 0.5秒・1.5秒でも探し直す
const GrowthFxChipsBox = ({ level, count, children }) => {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const place = (measured) => {
      const box = ref.current;
      if (!box) return;
      // 神殿の儀式の演出(43-rite-fx.jsx)が出ている間は、空きを探さずに左下(とばすボタンの横)へ固定する。右上だと、演出の星や光に重なった。探すと画面全体を測り直し、演出が100〜230ミリ秒ずつ止まっていた(2026-12-22)
      if (document.querySelector('.mh-rite')) { box.classList.remove('mini', 'row', 'one'); box.classList.add('left'); box.style.top = 'calc(var(--mh-vh) - env(safe-area-inset-bottom, 0px) - 56px)'; return; }
      // いつもの高さのあとに、画面の下から上へ24pxおきの高さも試す(詰まった横の画面で、空いた所を見つける)
      // 🔄横(画面を回して見ている)ときは、札の入れ物も回っているので、高さは端末の横幅になる(2026-11-08 ナカヨシ8: 回した画面の外に札を置いていた)
      const frameH = (typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.active && RHYTHM_VIEW_ROTATION.active()) ? window.innerWidth : window.innerHeight;
      const steps = []; for (let y = frameH - 10 - box.offsetHeight; y >= 8; y -= 24) steps.push(Math.round(y));
      const tops = [...new Set([...GROWTH_FX_CHIP_TOPS, Math.max(60, frameH - 120 - box.offsetHeight), ...steps])];
      // 右寄せで空きが無ければ左寄せでも探す(横のビートP交換所は右の列が品物で埋まり、左の列の下が空いている・2026-11-08)
      // 縦に積んで入らないときは、小さくして横1列にも並べて探す(横の画面は高さが無い。2026-11-08 ナカヨシ8)
      // それでも入らない詰まった画面(ビートP交換所)は、先頭の1枚に「+残りの数」を付けた1枚にまとめて探す
      // この置き直しのあいだだけの測りの控え(候補ごとに画面を測り直さない)
      const spotCache = measured || {};
      const chipEls = box.querySelectorAll('.mh-gfx-chip');
      const more = Math.max(0, chipEls.length - 1);
      if (chipEls[0]) chipEls[0].setAttribute('data-more', more ? `ほか${more}` : '');
      for (const [mini, row, one] of [[false, false, false], [true, false, false], [true, true, false], ...(more ? [[true, false, true]] : [])]) {
        box.classList.toggle('mini', mini); box.classList.toggle('row', row); box.classList.toggle('one', one);
        for (const left of [false, true]) {
          box.classList.toggle('left', left);
          const at = growthFxChipRanges(box);
          for (const t of tops) { if (!at) growthFxChipTopAt(box, t); if (!growthFxChipSpotBusy(box, spotCache, at && at(t))) { growthFxChipTopAt(box, t); box.dataset.growthFxChipsTop = `${mini ? 'mini-' : ''}${row ? 'row-' : ''}${one ? 'one-' : ''}${left ? 'left-' : ''}${t}`; return; } }
        }
      }
      // どこにも空きが無いときは、かかる物がいちばん軽い所へ(ボタンや字より絵の上。右上の時計・止めるに重ねない。2026-11-08 ナカヨシ8 助手ライフ)
      //   余白が触れるだけの所と、字の上に本当に乗る所が、同じくらいの重さになることがある(横のビートP交換所で「所持ビートP」に乗った)。
      //   選んだ所で札そのものが字・押せる物に乗る時だけ、乗らない所の中から軽い所を選び直す(1つも無ければ、選んだ所のまま)
      const lightest = (clear) => {
        let best = null;
        for (const [row, one] of [[false, false], [true, false], ...(more ? [[false, true]] : [])]) for (const left of [false, true]) {
          box.classList.toggle('row', row); box.classList.toggle('one', one); box.classList.toggle('left', left);
          const at = growthFxChipRanges(box);
          for (const t of tops) {
            if (!at) growthFxChipTopAt(box, t);
            const r = at ? at(t) : growthFxChipRange(box);
            if (clear && growthFxChipCovers(box, r, spotCache)) continue;
            const keep = growthFxChipOnKeep(r, spotCache) ? 2000 : growthFxChipOnKeep(r, spotCache, 12) ? 1000 : 0; // 乗せない所は、ほかがどれだけ重くても選ばない
            if (best && keep >= best.sc) continue;
            const sc = keep + growthFxChipSpotScore(box, false, spotCache, r, best ? best.sc - keep : Infinity);
            if (!best || sc < best.sc) best = { sc, left, t, row, one, r };
          }
        }
        return best;
      };
      let best = lightest(false);
      if (best && growthFxChipCovers(box, best.r, spotCache)) { const clear = lightest(true); if (clear && (clear.sc < 1000 || clear.sc <= best.sc)) best = clear; }
      box.classList.toggle('row', !!(best && best.row)); box.classList.toggle('one', !!(best && best.one)); box.classList.toggle('left', !!(best && best.left));
      box.style.top = `calc(env(safe-area-inset-top, 0px) + ${best ? best.t : GROWTH_FX_CHIP_TOPS[1]}px)`; box.dataset.growthFxChipsTop = `mini-busy${best ? `-${best.left ? 'left-' : ''}${best.t}` : ''}`;
    };
    place();
    // 画面の中身は遅れて出ることがある(フレンドのタブの案内・交換所の品物)ので、出ているあいだに中身が増えたら、少しおいて置き直す
    let tm = null, raf = 0;
    // 50ミリ秒待つあいだ、増えた字やボタンの上に札が乗ったまま描かれていた(遅い端末で0.1〜0.2秒・2026-12-25)。次に描く直前に1度だけ、いまの場所にかぶったかを見て、
    //   かぶった時だけその場で置き直す(測った控えを使い回す)。どこにも空きが無い画面(mini-busy)では、毎回かぶるので、乗せない所(GROWTH_FX_CHIP_KEEP_SEL)に乗ったかだけを見る
    const beforePaint = () => {
      raf = 0;
      const box = ref.current;
      if (!box || document.querySelector('.mh-rite')) return;
      const measured = {};
      if (/^mini-busy/.test(box.dataset.growthFxChipsTop || '') ? growthFxChipOnKeep(growthFxChipRange(box), measured) : growthFxChipSpotBusy(box, measured)) place(measured);
    };
    const mo = typeof MutationObserver === 'function' ? new MutationObserver((list) => {
      if (list.every(m => ref.current && ref.current.contains(m.target))) return;
      if (!raf) raf = requestAnimationFrame(beforePaint);
      if (tm) return; tm = setTimeout(() => { tm = null; place(); }, 50);
    }) : null;
    if (mo && document.body) mo.observe(document.body, { childList: true, subtree: true });
    // シートが下から出てくる動きなどが終わった瞬間にも置き直す(動きの途中で測ると、止まったあとのボタンにかぶった。2026-11-08 ミハリ フレンドの家の置き手紙)
    const onAnimEnd = (e) => { if (ref.current && ref.current.contains(e.target)) return; if (tm) return; tm = setTimeout(() => { tm = null; place(); }, 50); }; // 何度も来るので、まとめて1回
    document.addEventListener('animationend', onAnimEnd, true); document.addEventListener('transitionend', onAnimEnd, true);
    // 出ているあいだは 0.7秒ごとにも置き直す(画面を一瞬揺らす演出や、帯の字の変わり目で測りまちがえても戻す。探す順は決まっているので、画面が変わらなければ同じ所のまま)
    const again = () => place(), t1 = setTimeout(again, 500), t2 = setTimeout(again, 1500), iv = setInterval(again, 700);
    return () => { clearTimeout(t1); clearTimeout(t2); clearInterval(iv); if (tm) clearTimeout(tm); if (raf) cancelAnimationFrame(raf); if (mo) mo.disconnect(); document.removeEventListener('animationend', onAnimEnd, true); document.removeEventListener('transitionend', onAnimEnd, true); };
  }, [count]);
  return <div ref={ref} className={`mh-gfx-chips mh-gfx-${level}`} data-growth-fx-chips aria-live="polite">{children}</div>;
};

// 60-app.jsx に1つだけ置く。screen … いまの gameState / load … バトル設定「画面の軽さ」
const GrowthFxLayer = ({ screen, load }) => {
  const [, setTick] = useState(0);
  const [domHold, setDomHold] = useState({ all: false, sheet: false, quickAnywhere: false, monsuc: false, rite: false });
  useEffect(() => { ensureGrowthFxCss(); return growthFxSubscribe(() => setTick(t => t + 1)); }, []);
  const small = GROWTH_FX_STORE.small, sheets = GROWTH_FX_STORE.sheets;
  const pending = small.length + sheets.length;
  // お話・ほかの大きな演出が画面に出ているかを見る(貯めているものがあるときだけ、0.6秒ごと)
  useEffect(() => {
    if (!pending || typeof document === 'undefined') return undefined;
    const check = () => {
      const all = !!document.querySelector(GROWTH_FX_HOLD_ALL_SELECTOR);
      const sheet = all || !!document.querySelector(GROWTH_FX_HOLD_SHEET_SELECTOR);
      const quickAnywhere = !!document.querySelector(GROWTH_FX_HOLD_LEVEL_OFF_HOME_SELECTOR);
      const monsuc = !!document.querySelector(GROWTH_FX_MONSUC_SELECTOR);
      const rite = growthFxRiteHold(screen); // 変わったら描き直して、待たせた札を出す
      setDomHold(prev => (prev.all === all && prev.sheet === sheet && prev.quickAnywhere === quickAnywhere && prev.monsuc === monsuc && prev.rite === rite ? prev : { all, sheet, quickAnywhere, monsuc, rite }));
    };
    check();
    const t = setInterval(check, 600);
    return () => clearInterval(t);
  }, [pending > 0, screen]);
  if (!pending) return null;
  const vis = growthFxVisible(screen, { ...domHold, rite: growthFxRiteHold(screen) }); // 儀式は、上がったその場の描画から待たせる
  const holdAll = !vis.all;
  const level = growthFxLevelOf(load);
  // ホームそのものを見ているか(サクセスが HOME の上に開いているあいだは、ホームにいるとは数えない)
  const atHome = screen === 'HOME' && !domHold.monsuc;
  // Lvアップを貯めているあいだも、ほかの全面(アイテムのカードなど)は先に出す
  const sheet = sheets.find(s => growthFxSheetReady(s, vis, atHome)) || null;
  // HOME では小さい札は1枚だけ(2026-11-27 台帳 r1126-073・すぐできる直し8)。左右の下に2〜3枚並ぶと端が散らかった。残りは前の札が消えたあとに出る
  const smallMax = atHome && (typeof homeV2At !== 'function' || homeV2At()) ? 1 : GROWTH_FX_SMALL_MAX;
  return (
    <>
      {!holdAll && !sheet && small.length > 0 && <GrowthFxChipsBox level={level} count={Math.min(small.length, smallMax)}>
        {/* 文の一行の札(裏クイックの結果)を先頭に。狭い画面で1枚だけ出す形(one)でも、結果が後ろに隠れない */}
        {[...small].sort((a, b) => (b.text ? 1 : 0) - (a.text ? 1 : 0)).slice(0, smallMax).map(c => <GrowthFxChip key={c.id} chip={c} level={level} held={false}/>)}
      </GrowthFxChipsBox>}
      {sheet && (sheet.tier === 'level' && !sheet.sessionUps && typeof rewardFxOn === 'function' && rewardFxOn()
        ? <RewardFxHappy key={sheet.id} sheet={sheet} onClose={() => growthFxDropSheet(sheet.id)}/>
        : sheet.tier === 'level'
        ? <GrowthFxLevelUp key={sheet.id} sheet={sheet} level={level} onClose={() => growthFxDropSheet(sheet.id)}/>
        : <GrowthFxItemCard key={sheet.id} sheet={sheet} level={level} onClose={() => growthFxDropSheet(sheet.id)}/>)}
    </>
  );
};
