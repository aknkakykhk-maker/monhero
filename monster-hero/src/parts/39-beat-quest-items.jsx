// ビートクエストの道具。入手は冒険の戦利品だけ。装備の「お守り」とは別枠。
const BEAT_QUEST_ITEMS_ON = false;
const BEAT_QUEST_ITEMS_KEY = 'mh_beat_quest_items_v1';
// 続きの記録の形を変えず、同じ話・同じ回・同じ戦いの分だけ重ねる。
const BEAT_QUEST_ITEM_RUN_KEY = 'mh_beat_quest_open_item_run_v1';
const BEAT_QUEST_ITEMS = Object.freeze([
  ['oily', 'オイリーオイル', 'rest', 'ライフ+30%', { life: .30 }, true],
  // 悪い状態は戦いの間に残らない。次の一手を助けるガッツに振り替え、回復も付く冬美草は半量。
  ['natsumi', '夏美草', 'rest', '初期ガッツ+12', { guts: 12 }, true],
  ['fuyumi', '冬美草', 'rest', 'ライフ+15%・ガッツ+6', { life: .15, guts: 6 }, true],
  ['peach_g', '黄金モモ', 'rest', '復活 ライフ50%', { revive: .50 }, true],
  ['peach_s', '白銀モモ', 'rest', '復活 ライフ25%', { revive: .25 }, true],
  ['banana', 'ソンナ・バナナ', 'rest', '全員 初期ガッツ+12', { guts: 12 }],
  ['prune', 'スタープルーン', 'rest', '次の戦利品+1', { loot: 1 }],
  ['gummy', 'フルーツグミ', 'rest', '全員 ライフ+10%', { life: .10 }],
  ['torokachin', 'トロカチン', 'rest', '与・被ダメージ+10%', { atk: .10, take: .10 }, true],
  ['torokachin_ex', 'トロカチンEX', 'rest', '与・被ダメージ+20%', { atk: .20, take: .20 }, true],
  ['nikumodoki', 'ニクもどき', 'rest', '与ダメージ+6%', { atk: .06 }, true],
  // 命中の抽選はないので、攻撃の威力に使う演奏成績だけを補う。
  ['sakana', 'サカナもどき', 'rest', '攻撃の成績+6%', { hit: .06 }, true],
  ['jaga', 'ジャガもどき', 'rest', '被ダメージ−6%', { take: -.06 }, true],
  ['niku_big', 'ニクてんこもり', 'rest', '全員 与ダメージ+6%', { atk: .06 }],
  ['senbei', 'ガロエせんべい', 'rest', '全員 被ダメージ−6%', { take: -.06 }],
  // 氷は独立した属性ではないので水にまとめる。
  ['danro', 'だんろ石', 'charm', '水の被ダメージ−15%', { water: .15 }],
  ['hikari', 'ひかり石', 'charm', '初期ガッツ+6', { guts: 6 }],
  ['ice', '氷のかたまり', 'charm', '炎の被ダメージ−15%', { fire: .15 }],
  ['hero_badge', 'ヒーローバッチ', 'charm', '攻めの与ダメージ+5%', { hero: .05 }],
  ['heal_badge', 'ヒールバッチ', 'charm', '回復量+10%', { heal: .10 }],
  ['dino', 'ディノのしっぽ', 'charm', '被ダメージ−4%', { take: -.04 }],
  ['kaze_fue', '風ブエ', 'charm', '回避+4%', { dodge: .04 }],
  ['kaze_taiko', '風ダイコ', 'charm', '大技の与ダメージ+6%', { big: .06 }],
  ['artemis', 'アルテミス像', 'charm', '戦闘後 全員ライフ+5%', { after: .05 }],
  ...[['kedama', '七色毛玉'], ['kagayaki', 'かがやき石'], ['papas', 'パパス杉の丸太'], ['gold', '金のかたまり'],
    ['silver', '銀のかたまり'], ['diamond', 'ダイヤモンド'], ['emerald', 'エメラルド']].map(([id, name]) => [id, name, 'material', '装備の強化素材', {}]),
].map(([id, name, kind, desc, effect, one = false]) => Object.freeze({ id, name, kind, desc, effect: Object.freeze(effect), one, source: '冒険の戦利品' })));
const BEAT_QUEST_ITEM_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_ITEMS.map((x) => [x.id, x])));
const beatQuestNormalizeItems = (raw) => !raw || typeof raw !== 'object' || Array.isArray(raw) ? {} :
  Object.fromEntries(Object.entries(raw).filter(([, n]) => Number.isFinite(n) && n >= 1).map(([id, n]) => [id, Math.min(99, Math.floor(n))]));

const beatQuestItemRest = (b) => {
  const r = b?.run;
  return !!(BEAT_QUEST_ITEMS_ON && r?.story && !r.train && !r.cond && !r.nextPhase && !r.ended &&
    b.over === 'win' && r.settled === r.step && (!r.drop?.length || r.dropTaken));
};
const beatQuestItemQueued = (x) => Object.keys(x.effect).some((k) => k !== 'life' && k !== 'revive');
const beatQuestItemCanUse = (b, id, index) => {
  const x = BEAT_QUEST_ITEM_BY_ID[id];
  if (!beatQuestItemRest(b) || x?.kind !== 'rest') return false;
  const m = b.members[index], e = x.effect;
  if (x.one && !m) return false;
  if (e.revive) return m.hp === 0;
  if (x.one && m.hp <= 0) return false;
  if (!beatQuestItemQueued(x)) return (x.one ? [m] : b.members).some((a) => a.hp > 0 && a.hp < a.hpMax);
  // 次の戦いの同じ効き目は、同じ隊員に二度予約しない。
  return !(b.run.itemNext || []).some((v) => v.id === id && v.key === (x.one ? beatQuestMemberKey(m) : ''));
};
const beatQuestItemHeal = (m, rate) => m.hp > 0 && m.hp < m.hpMax ?
  { ...m, hp: Math.min(m.hpMax, m.hp + Math.max(1, Math.round(m.hpMax * rate))) } : m;
// 再開した直後は戦闘中の補正がないため、合間の回復は持ってきたお守りから引く。
const beatQuestItemRestHealMul = (run) => 1 + (BEAT_QUEST_ITEM_BY_ID[run.itemCharm]?.effect.heal || 0);

// 隊の並び順が変わっても、効き目とライフは使った隊員に戻す。強さの数字は保存せず、表から引き直す。
const beatQuestItemRecord = ({ run, members }) => ({
  no: run.story, seed: run.seed, step: run.step, rev: run.itemRev || 0, charm: run.itemCharm || '',
  next: run.itemNext || [], got: run.itemGot || [], all: run.itemAll || [],
  team: members.map((m) => ({ key: beatQuestMemberKey(m), life: m.hp / m.hpMax })),
});
const beatQuestItemSame = (r, run) => !!r && r.no === run.story && r.seed === run.seed && r.step === run.step;
const beatQuestItemRev = (r) => Number.isSafeInteger(r?.rev) && r.rev > 0 && r.rev < Number.MAX_SAFE_INTEGER ? r.rev : 0;
const beatQuestItemRestore = (s, b) => {
  const r = s.itemRun;
  if (!BEAT_QUEST_ITEMS_ON || !beatQuestItemSame(r, b.run)) return b;
  const itemCharm = s.items?.[r.charm] && BEAT_QUEST_ITEM_BY_ID[r.charm]?.kind === 'charm' ? r.charm : '';
  const known = (ids, max) => Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && BEAT_QUEST_ITEM_BY_ID[id]?.kind).slice(0, max) : [];
  const itemNext = [], itemGot = known(r.got, 2), itemAll = known(r.all || r.got, 6);
  const members = b.members.map((m) => {
    const a = Array.isArray(r.team) && r.team.find((v) => v?.key === beatQuestMemberKey(m));
    return Number.isFinite(a?.life) && a.life >= 0 && a.life <= 1 ? { ...m, hp: Math.round(m.hpMax * a.life) } : m;
  });
  if (Array.isArray(r.next)) for (const v of r.next) {
    const x = BEAT_QUEST_ITEM_BY_ID[v?.id];
    if (x?.kind !== 'rest' || !beatQuestItemQueued(x) || (x.one ? !members.some((m) => beatQuestMemberKey(m) === v.key) : v.key !== '')) continue;
    if (!itemNext.some((a) => a.id === x.id && a.key === v.key)) itemNext.push({ id: x.id, key: v.key });
  }
  return { ...b, members, run: { ...b.run, itemNext, itemGot, itemCharm, itemAll, itemStep: r.step, itemRev: beatQuestItemRev(r) } };
};
const beatQuestItemSpend = (s, b, id, index) => {
  if (s.battle !== b || !s.items?.[id] || !beatQuestItemCanUse(b, id, index)) return null;
  // 別の窓で使った後に、古い隊のライフや予約で上書きしない。道具が無かった版の続きは0回から。
  if (beatQuestResumeDue(b)) {
    const same = beatQuestItemSame(s.itemRun, b.run);
    if (!same && !(s.resumeRec?.at === 'run' && beatQuestItemSame(s.resumeRec, b.run))) return null;
    if ((same ? beatQuestItemRev(s.itemRun) : 0) !== (b.run.itemRev || 0)) return null;
  }
  const x = BEAT_QUEST_ITEM_BY_ID[id], e = x.effect;
  const key = x.one ? beatQuestMemberKey(b.members[index]) : '';
  const members = b.members.map((m, i) => {
    if (x.one && i !== index) return m;
    if (e.revive) return { ...m, hp: Math.max(1, Math.round(m.hpMax * e.revive)) };
    return e.life ? beatQuestItemHeal(m, e.life * beatQuestItemRestHealMul(b.run)) : m;
  });
  const itemNext = [...(b.run.itemNext || [])];
  if (beatQuestItemQueued(x)) itemNext.push({ id, key });
  const battle = { ...b, members, run: { ...b.run, itemNext, itemRev: (b.run.itemRev || 0) + 1 } };
  const items = { ...s.items, [id]: s.items[id] - 1 };
  if (!items[id]) delete items[id];
  return { items, battle, ...(beatQuestResumeDue(b) ? { itemRun: beatQuestItemRecord(battle) } : {}) };
};
const beatQuestItemUse = (b, id, index) => BEAT_QUEST_STORE.update((s) => beatQuestItemSpend(s, b, id, index));

// 出発時と、次の戦いを組み立てた直後だけ。予約はここで使い切る。山場の形態変化は同じ戦い。
const beatQuestItemBegin = (b, charm, phase = false) => {
  if (!BEAT_QUEST_ITEMS_ON || !b.run?.story || b.run.cond || b.run.train) return b;
  const itemCharm = BEAT_QUEST_ITEM_BY_ID[charm]?.kind === 'charm' ? charm : '';
  const active = (phase ? b.run.itemActive : b.run.itemNext) || [];
  b.run = { ...b.run, itemCharm, itemActive: active, itemNext: [], itemGot: [] };
  const effects = b.members.map((m) => {
    const fx = { ...BEAT_QUEST_ITEM_BY_ID[itemCharm]?.effect };
    for (const { id, key } of active) if (!key || key === beatQuestMemberKey(m)) {
      for (const [k, v] of Object.entries(BEAT_QUEST_ITEM_BY_ID[id].effect)) fx[k] = (fx[k] || 0) + v;
    }
    if (phase) delete fx.guts;
    return fx;
  });
  return beatQuestItemsFightBegin(b, effects);
};

// 装備の抽選や演奏の乱数は進めない。敵ごとに道具を1個、プルーンがあればさらに1個。
const beatQuestItemReward = (s, patch) => {
  const b = patch?.battle, r = b?.run;
  if (!BEAT_QUEST_ITEMS_ON || !r?.story || r.train || r.cond || b.over !== 'win' || r.nextPhase ||
      r.settled !== r.step || r.itemStep === r.step) return patch;
  if (beatQuestResumeDue(b) && beatQuestResumeSame(s.itemRun, r) && s.itemRun.step >= r.step) return patch;
  const items = { ...s.items }, itemGot = [];
  const count = 1 + (r.itemActive || []).reduce((n, v) => n + (BEAT_QUEST_ITEM_BY_ID[v.id].effect.loot || 0), 0);
  for (let i = 0; i < count; i++) {
    const pool = BEAT_QUEST_ITEMS.filter((x) => !(items[x.id] >= 99));
    if (!pool.length) break;
    const roll = (r.seed + Math.imul(r.step, 0x9e3779b9) + Math.imul(i, 0x85ebca6b)) >>> 0;
    const id = pool[roll % pool.length].id;
    items[id] = (items[id] || 0) + 1;
    itemGot.push(id);
  }
  const after = BEAT_QUEST_ITEM_BY_ID[r.itemCharm]?.effect.after;
  const members = after ? b.members.map((m) => beatQuestItemHeal(m, after)) : b.members;
  const battle = { ...b, members, run: { ...r, itemActive: [], itemStep: r.step, itemGot, itemAll: [...(r.itemAll || []), ...itemGot] } };
  return { ...patch, items, battle, ...(beatQuestResumeDue(b) ? { itemRun: beatQuestItemRecord(battle) } : {}) };
};
const beatQuestItemPickCharm = () => {
  const { items } = BEAT_QUEST_STORE.get();
  return BEAT_QUEST_ITEMS.some((x) => x.kind === 'charm' && items?.[x.id]) ? beatQuestItemsAsk('charm') : '';
};
