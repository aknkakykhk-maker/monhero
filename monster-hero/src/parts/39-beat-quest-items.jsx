// ビートクエストの道具。入手は冒険の戦利品だけ。隊で共通の枠(お守り1つ・道具3つ)に入れて持っていく(社長 r1226-647)。
const BEAT_QUEST_ITEMS_ON = true;
const BEAT_QUEST_ITEMS_KEY = 'mh_beat_quest_items_v1';
// 続きの記録の形を変えず、同じ話・同じ回・同じ戦いの分だけ重ねる。
const BEAT_QUEST_ITEM_RUN_KEY = 'mh_beat_quest_open_item_run_v1';
// 隊の枠。{ charm: id, bag: [id, id, id] }。空は ''。データ(1〜3)ごとに持つ
const BEAT_QUEST_ITEM_SET_KEY = 'mh_beat_quest_open_item_set_v1';
const BEAT_QUEST_ITEM_BAG = 3;
// 強化素材の使い道(39-beat-quest-hard.jsx)。切の間は、使う所を出さない・受け付けない・持ち物の1行の文は前のまま
const BEAT_QUEST_HM_ON = false; // 公開の印
const beatQuestHmOn = () => BEAT_QUEST_HM_ON === true;
const BEAT_QUEST_HARD_SAY = Object.freeze({ kedama: '装備の強化素材', silver: '限界突破の同じ品の代わり(ふつう・レア)', gold: '限界突破の同じ品の代わり(エピック・伝説)', papas: '3つで刻印の枠+1', emerald: '刻印を別の種類に替える', diamond: '刻印の数を引き直す' });
const beatQuestHardSay = (id) => (id === 'kagayaki' ? 'どの装備も1凸 限界突破できる' : beatQuestHmOn() ? BEAT_QUEST_HARD_SAY[id] : '装備の強化素材');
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
  ['hero_badge', 'ヒーローバッチ', 'charm', 'アタッカーの与ダメージ+5%', { hero: .05 }],
  // ヒールは「悪役」の意味(社長)。攻めも守りも荒くなる。回復を伸ばすのは水さし。
  ['heal_badge', 'ヒールバッチ', 'charm', '与・被ダメージ+8%', { atk: .08, take: .08 }],
  ['jug_twin', 'ふたごの水さし', 'charm', '回復量+10%', { heal: .10 }],
  ['dino', 'ディノのしっぽ', 'charm', '被ダメージ−4%', { take: -.04 }],
  ['kaze_fue', '風ブエ', 'charm', '回避+4%', { dodge: .04 }],
  ['kaze_taiko', '風ダイコ', 'charm', '大技の与ダメージ+6%', { big: .06 }],
  ['artemis', 'アルテミス像', 'charm', '戦闘後 全員ライフ+5%', { after: .05 }],
  ...[['kedama', '七色毛玉'], ['kagayaki', 'かがやき石'], ['papas', 'パパス杉の丸太'], ['gold', '金のかたまり'],
    ['silver', '銀のかたまり'], ['diamond', beatQuestHmOn() ? '金剛石' : 'ダイヤモンド' /* 印が切の間は前の名前のまま */], ['emerald', 'エメラルド']].map(([id, name]) => [id, name, 'material', beatQuestHardSay(id), {}]),
].map(([id, name, kind, desc, effect, one = false]) => Object.freeze({ id, name, kind, desc, effect: Object.freeze(effect), one, source: '冒険の戦利品' })));
const BEAT_QUEST_ITEM_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_ITEMS.map((x) => [x.id, x])));
// 効く相手が型で決まるお守り(ヒーローバッチ = アタッカーだけ)の、今の隊で効く仲間の一言。全員に効く物は ''
const beatQuestItemWhoSay = (item, members) => { if (!item || !item.effect.hero) return ''; const who = (members || []).filter((m) => beatQuestTypeOf(m.sp).main === 'attacker').map((m) => m.name || beatQuestMonName(m.sp)); return who.length ? `効く仲間：${who.join('・')}` : '今の隊には、効く仲間がいない'; };
const beatQuestNormalizeItems = (raw) => !raw || typeof raw !== 'object' || Array.isArray(raw) ? {} :
  Object.fromEntries(Object.entries(raw).filter(([, n]) => Number.isFinite(n) && n >= 1).map(([id, n]) => [id, Math.min(99, Math.floor(n))]));

// まだ一度も道具の記録が無い人の、最初の1そろい。敵の上乗せ(BEAT_QUEST_ITEM_FOE_UP)が道具0個の人にだけ重くならないように
const BEAT_QUEST_ITEM_FIRST = Object.freeze({ items: Object.freeze({ dino: 1, oily: 1, gummy: 1, nikumodoki: 1 }), set: Object.freeze({ v: 1, charm: 'dino', bag: Object.freeze(['oily', 'gummy', 'nikumodoki']) }) });
// 枠の中身。持っている数より多くは入らない(使って無くなった物は、枠からも消える)
const beatQuestItemSetOf = (s) => {
  const raw = s?.itemSet && typeof s.itemSet === 'object' ? s.itemSet : {}, left = { ...s?.items };
  const take = (id, kind) => (typeof id === 'string' && BEAT_QUEST_ITEM_BY_ID[id]?.kind === kind && left[id] > 0 ? (left[id] -= 1, id) : '');
  const bag = Array.isArray(raw.bag) ? raw.bag : [];
  return { charm: take(raw.charm, 'charm'), bag: Array.from({ length: BEAT_QUEST_ITEM_BAG }, (_, i) => take(bag[i], 'rest')) };
};
// slot: 'charm' か 0〜2。id が '' なら外す
const beatQuestItemSetNext = (s, slot, id) => {
  const now = beatQuestItemSetOf(s), next = slot === 'charm' ? { ...now, charm: id } : { ...now, bag: now.bag.map((x, i) => (i === slot ? id : x)) };
  const fit = beatQuestItemSetOf({ items: s.items, itemSet: next });
  return JSON.stringify(fit) === JSON.stringify(next) ? { itemSet: { v: 1, ...next } } : null;
};
const beatQuestItemSetPut = (slot, id) => BEAT_QUEST_STORE.update((s) => (BEAT_QUEST_ITEMS_ON ? beatQuestItemSetNext(s, slot, id) : null));

const beatQuestItemRest = (b) => {
  const r = b?.run;
  if (BEAT_QUEST_ITEMS_ON && r?.mugen) return b.over === 'win' && !!r.ended; // 無限回廊は、階の間
  return !!(BEAT_QUEST_ITEMS_ON && r?.story && !r.train && !r.cond && !r.nextPhase && !r.ended &&
    b.over === 'win' && r.settled === r.step && (!r.drop?.length || r.dropTaken));
};
const beatQuestItemQueued = (x) => Object.keys(x.effect).some((k) => k !== 'life' && k !== 'revive');
const beatQuestItemCanUse = (b, id, index) => {
  const x = BEAT_QUEST_ITEM_BY_ID[id];
  if (!beatQuestItemRest(b) || x?.kind !== 'rest' || !(b.run.itemBag || []).includes(id)) return false; // 使えるのは、持ってきた物だけ
  const m = b.members[index], e = x.effect;
  if (x.one && !m) return false;
  if (e.revive) return m.hp === 0;
  if (x.one && m.hp <= 0) return false;
  if (!beatQuestItemQueued(x)) return (x.one ? [m] : b.members).some((a) => a.hp > 0 && a.hp < a.hpMax);
  // 次の戦いに効く道具は、1体に1個まで(重ねると山場が楽になりすぎる)。戦利品を増やす物だけは別に数える
  const next = b.run.itemNext || [], loot = (v) => !!BEAT_QUEST_ITEM_BY_ID[v]?.effect.loot, same = next.filter((v) => loot(v.id) === loot(id));
  return !same.some((v) => !x.one || !v.key || v.key === beatQuestMemberKey(m));
};
const beatQuestItemHeal = (m, rate) => m.hp > 0 && m.hp < m.hpMax ?
  { ...m, hp: Math.min(m.hpMax, m.hp + Math.max(1, Math.round(m.hpMax * rate))) } : m;
// 再開した直後は戦闘中の補正がないため、合間の回復は持ってきたお守りから引く。
const beatQuestItemRestHealMul = (run) => 1 + (BEAT_QUEST_ITEM_BY_ID[run.itemCharm]?.effect.heal || 0);

// 隊の並び順が変わっても、効き目とライフは使った隊員に戻す。強さの数字は保存せず、表から引き直す。
const beatQuestItemRecord = ({ run, members }) => ({
  no: run.story, seed: run.seed, step: run.step, rev: run.itemRev || 0, charm: run.itemCharm || '', bag: run.itemBag || null,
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
  const itemBag = Array.isArray(r.bag) && known(r.bag, BEAT_QUEST_ITEM_BAG).filter((id) => BEAT_QUEST_ITEM_BY_ID[id].kind === 'rest');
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
  return { ...b, members, run: { ...b.run, itemNext, itemGot, itemCharm, ...(itemBag ? { itemBag } : {}), itemAll, itemStep: r.step, itemRev: beatQuestItemRev(r) } };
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
  const itemBag = [...b.run.itemBag]; itemBag.splice(itemBag.indexOf(id), 1);
  const battle = { ...b, members, run: { ...b.run, itemNext, itemBag, itemRev: (b.run.itemRev || 0) + 1 } };
  const items = beatQuestNormalizeItems({ ...s.items, [id]: s.items[id] - 1 });
  return { items, battle, ...(b.run.mugen ? beatQuestMugenKeep(s, battle) : beatQuestResumeDue(b) ? { itemRun: beatQuestItemRecord(battle) } : {}) };
};
const beatQuestItemUse = (b, id, index) => BEAT_QUEST_STORE.update((s) => beatQuestItemSpend(s, b, id, index));

// 出発時と、次の戦いを組み立てた直後だけ。予約はここで使い切る。山場の形態変化は同じ戦い。
// 隊が枠で強くなった分だけ、敵も強くする(社長 r1226-646。武器の r1226-591 と同じ考え)。[敵の強さの番号, ライフの倍率, 攻撃の倍率]。第1話は道具を持っていないのでそのまま。
//   お守り1つと回復2つ・肉1つを使う隊で測り、手数は道具なしと同じ・残りライフは4ポイントほど多くなる所
const BEAT_QUEST_ITEM_FOE_UP = Object.freeze([[1, 1, 1], [2, 1.035, 1.06], [3, 1.07, 1.12]]);
const beatQuestItemFoeUp = (b) => {
  const f = b.foe, no = /^s(\d+)/.exec(String(b.bossId || '')), lv = Math.max(1, Math.floor(Number(f.lv) || (no && Number(no[1])) || 1));
  const [, hp, atk] = BEAT_QUEST_ITEM_FOE_UP[Math.min(lv, BEAT_QUEST_ITEM_FOE_UP.length) - 1];
  f.hpMax = Math.max(1, Math.round(f.hpMax * hp)); f.hp = f.hpMax;
  for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(f[k])) f[k] = Math.round(f[k] * atk);
  if (f.port) beatQuestPortShieldFit(f);
};
const beatQuestItemBegin = (b, charm, phase = false, bag = b.run?.itemBag) => {
  if (!BEAT_QUEST_ITEMS_ON || !(b.run?.mugen || (b.run?.story && !b.run.cond && !b.run.train))) return b;
  const itemCharm = BEAT_QUEST_ITEM_BY_ID[charm]?.kind === 'charm' ? charm : '';
  const active = (phase ? b.run.itemActive : b.run.itemNext) || [];
  // 道具が始まる前に出発した冒険(持ち物の記録が無い)は、敵も前の強さのまま終わりまで
  b.run = { ...b.run, itemCharm, ...(bag ? { itemBag: bag.filter((id) => BEAT_QUEST_ITEM_BY_ID[id]?.kind === 'rest') } : {}), itemActive: active, itemNext: [], itemGot: [] };
  if (bag) beatQuestItemFoeUp(b);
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
    // 素材は使い道ができるまで出さない。
    const pool = BEAT_QUEST_ITEMS.filter((x) => x.kind !== 'material' && !(items[x.id] >= 99));
    if (!pool.length) break;
    const roll = (r.seed + Math.imul(r.step, 0x9e3779b9) + Math.imul(i, 0x85ebca6b)) >>> 0;
    const id = pool[roll % pool.length].id;
    items[id] = (items[id] || 0) + 1;
    itemGot.push(id);
  }
  const after = BEAT_QUEST_ITEM_BY_ID[r.itemCharm]?.effect.after;
  const members = after ? b.members.map((m) => beatQuestItemHeal(m, after)) : b.members;
  const battle = { ...b, members, run: { ...r, itemActive: [], itemStep: r.step, itemGot, itemAll: [...(r.itemAll || []), ...itemGot] } };
  // itemSkip … 道具か続きの記録だけが書けない端末で、道具なしで勝ちを受け取って先へ進むための形(保存はしない)
  const itemSkip = { ...b, run: { ...r, itemActive: [], itemStep: r.step, itemGot: [] } };
  return { ...patch, items, battle, itemSkip, ...(beatQuestResumeDue(b) ? { itemRun: beatQuestItemRecord(battle) } : {}) };
};
// 出発する時に、隊の枠の中身を持っていく
const beatQuestItemDepart = (s, battle) => { const x = beatQuestItemSetOf(s); return beatQuestItemBegin(battle, x.charm, false, x.bag); };
