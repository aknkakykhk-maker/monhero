// 宝箱の島。物語とクエストバトルの専用技・合図。港と同じく譜面と曲は元の種族から取る。
// 一巡は手数でなくラウンドで数える。山場の3技目が決め技。第24・30話だけ4技目の着地までが一巡。
const BEAT_QUEST_ISLAND_FOES = Object.freeze({
  21: beatQuestPortFoe(5900, 400, beatQuestPortMove('砂つぶて', 14),
    beatQuestPortMove('横ばさみ', 18), beatQuestPortMove('泡しぶき', 24, 'all'), beatQuestPortMove('砂浜返し', 34)),
  22: beatQuestPortFoe(6100, 410, beatQuestPortMove('枝打ち', 14),
    beatQuestPortMove('歯鳴らし', 16), beatQuestPortMove('舌巻き', 22), beatQuestPortMove('巻き舌がぶり', 40)),
  23: beatQuestPortFoe(6700, 440, beatQuestPortMove('羽根吹雪', 19, 'all'),
    beatQuestPortMove('巣づくろい', 18), beatQuestPortMove('くちばし突き', 22), beatQuestPortMove('ふとん羽ばたき', 36, 'all')),
  24: beatQuestPortFoe(7300, 465, beatQuestPortMove('跳ね石', 15),
    beatQuestPortMove('砂蹴り', 20), beatQuestPortMove('波渡り', 26, 'all'), beatQuestPortMove('八段跳び', 38), beatQuestPortMove('波渡り', 18, 'all')),
  25: beatQuestPortFoe(7350, 490, beatQuestPortMove('草笛の風', 21, 'all'),
    beatQuestPortMove('木の葉舞い', 20, 'all'), beatQuestPortMove('かご回し', 24), beatQuestPortMove('坂道つむじ風', 36, 'all')),
  26: beatQuestPortFoe(7300, 410, beatQuestPortMove('綱はじき', 16),
    beatQuestPortMove('はさみ突き', 18), beatQuestPortMove('桟橋揺らし', 25, 'all'), beatQuestPortMove('岩殻突進', 40)),
  27: beatQuestPortFoe(8150, 525, beatQuestPortMove('紙吹き矢', 16),
    beatQuestPortMove('紙吹雪', 21, 'all'), beatQuestPortMove('とぐろ巻き', 24), beatQuestPortMove('鈴しぐれ', 42, 'all')),
  28: beatQuestPortFoe(8500, 550, beatQuestPortMove('荷車突進', 22, 'all'),
    beatQuestPortMove('弓払い', 20), beatQuestPortMove('糸巻き', 26), beatQuestPortMove('黒糸の重奏', 42, 'all')),
  29: beatQuestPortFoe(8100, 355, beatQuestPortMove('箱押し', 16),
    beatQuestPortMove('肩当て', 20), beatQuestPortMove('地響き', 26, 'all'), beatQuestPortMove('砂浜の地割り', 44)),
  30: beatQuestPortFoe(9650, 520, beatQuestPortMove('潮騒', 22, 'all'),
    beatQuestPortMove('鈴弾き', 20), beatQuestPortMove('さざ波', 28, 'all'), beatQuestPortMove('八音の大波', 42, 'all'), beatQuestPortMove('鈴弾き', 16)),
});
const BEAT_QUEST_ISLAND_SECOND = Object.freeze({ elite: beatQuestPortMove('岩はじき', 20), mimic: beatQuestPortMove('ふた落とし', 22) });
const BEAT_QUEST_ISLAND_LAP_BOSS = Object.freeze({ hp: 0.8, atk: 0.6, lastHp: 0.7, lastAtk: 0.45 });
const BEAT_QUEST_ISLAND_SONG = Object.freeze(['ラン、リ', 'ラ、リ', 'ラン、リ', 'ラ、ロン']);
const beatQuestIslandBoss = (st) => st?.foe?.kind === 'boss' ? st.foe.island : null;
const beatQuestIslandRank = (no, i) => i === 3 ? 1 : no === 30 && i === 2 ? 4 : i + 1;
const beatQuestIslandBegin = (st, no, pool, few, lap) => {
  const row = BEAT_QUEST_ISLAND_FOES[no];
  if (!row) return;
  const f = st.foe, ti = beatQuestTierOf(st.tier), boss = f.kind === 'boss', elite = f.kind === 'elite', mimic = f.kind === 'mimic';
  const ratio = BEAT_QUEST_ISLAND_LAP_BOSS;
  const hp = boss ? row.hp * (!lap ? 1 : no < 28 ? ratio.hp : ratio.lastHp) : (1650 + 80 * (no - 21)) * (elite ? 1.55 : mimic ? 1.2 : 1);
  const atk = boss ? row.atk * (!lap ? 1 : no < 28 ? ratio.atk : ratio.lastAtk) : (226 + 9 * (no - 21)) * (elite ? 1.35 : mimic ? 1.2 : 1);
  // 種族のちから・かしこさの比と丈夫さはそのまま。試走と同じく実際に選ばれた相手の数値を基準にする。
  const scale = atk * BEAT_QUEST_TIER_POWER.atk[ti] * few / Math.max(1, f.atk);
  f.pow = Math.max(1, Math.round(f.pow * scale)); f.wise = Math.max(1, Math.round(f.wise * scale)); f.atk = Math.max(f.pow, f.wise);
  f.hp = f.hpMax = Math.max(1, Math.round(hp * BEAT_QUEST_TIER_POWER.hp[ti] * few));
  f.adventureTaken = 1;
  const skills = boss ? row.skills : elite || mimic ? [row.road, BEAT_QUEST_ISLAND_SECOND[f.kind]] : [row.road];
  f.techs = skills.map((skill, i) => {
    const choices = pool.filter((t) => t.rank === beatQuestIslandRank(no, i));
    const t = choices.find((x) => beatQuestTechTarget(x) === skill.target) || choices[0] || pool[0];
    return t.chartId || t.id;
  });
  f.island = { no };
  // 地図と台詞ではチェレ。戦いの残り量と狙いは手前の大波だけを指す。
  if (boss && no === 30) f.name = '八音の大波';
};
const beatQuestIslandTech = (st, t) => {
  const f = st.foe, no = f.island.no, row = BEAT_QUEST_ISLAND_FOES[no], i = (st.round - 1) % f.techs.length;
  const a = f.kind === 'boss' ? row.skills[i] : i ? BEAT_QUEST_ISLAND_SECOND[f.kind] : row.road;
  // 狙いは表の通り。元の技が遠距離でも1体の技が全員に当たらないようにする。
  return { ...t, name: a.name, bqRuleName: t.name, power: a.power, kind: a.target === 'all' ? 'wise' : 'pow', dist: [], target: a.target, rank: beatQuestIslandRank(no, i), best: i === 2 };
};
// 会心を含めた直接の一撃。支援に付く分・火傷・反撃は通さない。印はこの1戦の敵だけが持つ。
const beatQuestIslandDamage = (st, hit) => {
  const p = beatQuestIslandBoss(st), f = st.foe, r = st.round;
  if (!p || !(hit > 0)) return hit;
  let k = 1;
  switch (p.no) {
    case 21: k = p.sand === r ? 1.25 : 0.65; p.sand = r; break;
    case 22: k = r % 2 ? 0.7 : 1.4; break;
    case 23: k = r % 3 === 0 ? 1.6 : 0.8; break;
    case 24: k = r % 4 === 0 ? 1.65 : 0.85; break;
    case 26: k = r % 3 === 2 ? 1.55 : 0.75; break;
    case 27: if (r % 3 === 2) p.tag = r + 1; break;
    case 28: if (hit >= 450) p.loose = true; break;
    case 29: k = f.hp * 2 > f.hpMax ? 0.8 : 1.35; break;
    case 30: k = r % 4 === 0 ? 1.85 : 0.8; break;
  }
  return Math.round(hit * k);
};
// EXの確定記録を読む。攻撃の部品を持つ一撃だけが砂・荷札・弓に届く。威力の倍率は直接の技だけのまま。
const beatQuestIslandEx = (st) => {
  const p = beatQuestIslandBoss(st), log = st.log[st.log.length - 1];
  if (!p || log?.k !== 'ex') return;
  const { hit, of } = beatQuestExPartsOf(st, log.list.map((x) => x.i)), attacks = (parts) => (parts || []).some(([id]) => id === 'hit');
  const best = Math.max(hit && attacks(hit.c.parts) ? log.cv || 0 : 0, ...log.list.map((x) => (attacks(of(x.i)) ? x.v : 0)));
  if (!(best > 0)) return;
  if (p.no === 21) p.sand = st.round;
  if (p.no === 27 && st.round % 3 === 2) p.tag = st.round + 1;
  if (p.no === 28 && best >= 450) p.loose = true;
};
const beatQuestIslandHarm = (st) => {
  const p = beatQuestIslandBoss(st), r = st.round;
  switch (p?.no) {
    case 24: return r % 4 === 0 ? 0.5 : 1;
    case 27: return p.tag === r ? 0.55 : 1;
    case 28: return p.loose ? 0.75 : 1;
    case 29: return st.foe.hp * 2 > st.foe.hpMax ? 1 : 1.25;
    case 30: return r % 4 === 3 ? 1.35 : 1;
    default: return 1;
  }
};
const beatQuestIslandRoundEnd = (st) => {
  if (beatQuestIslandBoss(st)?.no !== 25 || st.round % 3 === 0) return;
  for (const m of st.members) if (m.hp > 0 && Number.isFinite(m.guts)) m.guts = Math.max(0, m.guts - 8);
};
const beatQuestIslandTechMark = (b, m, tech) => {
  const p = beatQuestIslandBoss(b);
  if (!p || b.over || !m || m.hp <= 0 || m.fx?.healer || !beatQuestPortAttack(tech)) return undefined;
  if (p.no === 21 && p.sand !== b.round) return '砂';
  if (p.no === 27 && b.round % 3 === 2 && p.tag !== b.round + 1) return '荷札';
  if (p.no === 28 && !p.loose) return '弓';
  if (p.no === 30) return '波';
  return undefined;
};
// 表示の色に頼らず、今の手番で使える合図を示す。歌は4ラウンドで一巡し、手数で進まない。
const beatQuestIslandNotice = (st) => {
  const p = beatQuestIslandBoss(st);
  if (!p || st.over) return null;
  const f = st.foe, r = st.round, i = (r - 1) % 4, third = r % 3, guard = st.queue.some((q) => q.who === 'foe');
  const cue = (name, text, hot = false) => ({ name, text, hot });
  // その場で立っている仲間と、回復への切り替えを含む実際の技に合わせる。
  if ((p.no === 21 && p.sand !== r || p.no === 27 && third === 2 && p.tag !== r + 1 || p.no === 28 && !p.loose) &&
      !st.members.some((m) => m.hp > 0 && !m.fx?.healer && m.techs.some((id) => beatQuestPortAttack(beatQuestTechById(m.sp, id, m))))) {
    if (p.no === 21) return cue('砂の壁', '攻撃技なし・支援可');
    if (p.no === 27) return cue('荷札', '攻撃技なし・防御準備');
    return cue('弓の構え', '攻撃技なし・勝利で解除');
  }
  switch (p.no) {
    case 21: return p.sand === r ? cue('崩れた砂', '攻撃の好機', true) : cue('砂の壁', '最初の一撃で崩壊');
    case 22: return r % 2 ? cue('ふた閉じ', 'ガッツの温存') : cue('ふた開き', '攻撃の好機', true);
    case 23: return !third ? cue('着地', '攻撃の好機', true) : cue(third === 2 ? '次は着地' : '飛行中', '着地に備えて回復');
    case 24: case 30: {
      const wave = p.no === 30;
      const action = i === 3 ? (wave ? '両翼開き・波へ攻撃' : '着地・攻撃') : i === 2 ? (wave ? '大波' : '向かい風') + (guard ? '・防御' : '・次は攻撃') : i ? '回復・支援' : 'ガッツ温存';
      return cue((i * 2 + 2) + '/8 ' + BEAT_QUEST_ISLAND_SONG[i], action, i >= 2);
    }
    case 25: return third ? cue('逆風', '回復前にガッツ −8') : cue('風やみ', guard ? 'つむじ風の防御' : 'ガッツ回復', guard);
    case 26: return third === 2 ? cue('はさみ開き', '攻撃の好機', true) : !third && guard ? cue('殻の突進', '防御の演奏', true) : cue('岩の殻', 'はさみの開き待ち');
    case 27: return third === 2 ? p.tag === r + 1 ? cue('荷札固定', '次の鈴しぐれ軽減') : cue('荷札', '一撃でしっぽ固定', true)
      : !third && guard ? cue('鈴しぐれ', p.tag === r ? '荷札固定・軽減' : '全体攻撃・防御', true) : cue('紙のしっぽ', '荷札の着地待ち');
    case 28: return p.loose ? cue('弓のずれ', '敵の攻撃を軽減') : cue('弓の構え', '弓に一撃 450以上', true);
    case 29: return f.hp * 2 > f.hpMax ? cue('荷運び', '残り半分の前に回復') : cue('砂に沈む足', '与・被ダメージ増', true);
    default: return null;
  }
};

// 島の材料も既存の素材袋に収める。第28・29話での鼓石は、指定した周回だけ太鼓の皮と入れ替える。
const beatQuestIslandEpisode = (no) => Number.isInteger(no) && no >= 21 && no <= 30;
const beatQuestIslandRock = (no, target) => (no === 28 || no === 29) && target === 'rock';
const beatQuestIslandMats = (no, target = '') => !beatQuestIslandEpisode(no) ? null
  : no === 30 || beatQuestIslandRock(no, target) ? ['stone', 'rock'] : BEAT_QUEST_MAT_SETS[no < 24 ? 'gate' : no < 27 ? 'windmill' : 'cave'];
const BEAT_QUEST_ISLAND_COST = Object.freeze({ loot: 40, mat: 60, shard: 300, rate: 0.005 });
const BEAT_QUEST_ISLAND_LEGEND = Object.freeze({ ep: 30, uniq: 'island_spear', form: 'spear', name: 'グラビティ・プレッシャー', move: '烈火舞槍',
  power: 14, rank: 4, guts: 32, say: '追い打ち・敵技の軽減・全員の攻撃上昇の順' });
