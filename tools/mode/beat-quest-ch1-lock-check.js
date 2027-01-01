#!/usr/bin/env node
// 第1章(第1〜10話)の台本と数字が、控え(beat-quest-ch1-lock.json)から変わっていないかを見る(2026-12-27)。
//   第2章・第3章を作る間に、第1章の手直し済みの台本を元の台本で上書きした事があったため。
//   node tools/mode/beat-quest-ch1-lock-check.js            … 確かめる(約5秒・ブラウザなし)
//   node tools/mode/beat-quest-ch1-lock-check.js --update   … 第1章を頼まれて直した時だけ、控えを置き直す。変わった項目を出すので、PR に理由を書く
// 台本 … 話ごとの全行(話し手・表情・台詞・場面の文・背景・曲)と、その下の素の行。武器を受け取る場面も
// 数字 … ボスとザコ・推奨の総合力・修行の場・敵の技・決まった種で3つの成績を戦わせた結果(1手ずつの記録)
//   戦いは2通り: 武器を1本も持たない形(第1話の始め)と、その話までの贈り物の武器を持った形(第2話から・実際の遊び)
// 同じ事を「試す」で第2章・第3章を開けた形でも見る(開けても第1章は同じ)
'use strict';
const assert = require('node:assert/strict'), crypto = require('node:crypto');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const LOCK = path.join(__dirname, 'beat-quest-ch1-lock.json');
const M = require('./beat-quest-measure');
const plain = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));
const mark = (x) => crypto.createHash('sha256').update(JSON.stringify(plain(x))).digest('hex').slice(0, 16);
const EPS = Array.from({ length: 10 }, (_, i) => i + 1), RATES = [0.6, 0.8, 0.95];

const book = read('monster-hero/data/assistants.js');
const from = book.indexOf('const BEAT_QUEST_STORY_PROLOGUE = '), to = book.indexOf('const EVENT_REPLAYS = [');
assert(from > 0 && to > from, '台本のデータの置き場所');
const B = vm.runInNewContext(book.slice(from, to) + '\n;({ BEAT_QUEST_STORY_PROLOGUE, BEAT_QUEST_STORY_PROLOGUE_AT, BEAT_QUEST_STORY_PLAZA, BEAT_QUEST_ARM_GIFT_LINES, BEAT_QUEST_STORY_CH1, beatQuestStoryLines })', { console });

const now = {};
// 台本の行の form … 体験版で出る行("trial"・印なし)と、本公開の形だけで出る行("full")を分ける。体験版の側は、印を外して前からの控えと照らす
const trialRows = (o) => (Array.isArray(o) ? o.filter((l) => !(l && l.form === 'full')).map(trialRows) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'form').map(([k, v]) => [k, trialRows(v)])) : o);
const fullRows = (ep) => Object.entries(ep).flatMap(([k, v]) => (Array.isArray(v) ? v.filter((l) => l && l.form === 'full').map((l) => [k, l]) : []));
now['台本 序章'] = mark([B.BEAT_QUEST_STORY_PROLOGUE, B.BEAT_QUEST_STORY_PROLOGUE_AT]);
now['台本 広場'] = mark(B.BEAT_QUEST_STORY_PLAZA);
now['台本 章の始まりと終わり'] = mark([B.BEAT_QUEST_STORY_CH1.title, B.BEAT_QUEST_STORY_CH1.out0, B.BEAT_QUEST_STORY_CH1.outEnd]);
let lines = 0;
for (const no of EPS) {
  const shown = ['start', 'mid', 'boss', 'end', 'all'].map((k) => plain(B.beatQuestStoryLines(no, k)));
  assert(shown[4].length > 10, `第${no}話の台本が読めない`); lines += shown[4].length;
  now[`台本 第${no}話`] = mark([trialRows(B.BEAT_QUEST_STORY_CH1.episodes.find((e) => e.no === no)), shown.map((x) => trialRows(x)), B.BEAT_QUEST_ARM_GIFT_LINES[no]]);
  // 本公開の形だけの行(form:"full"・r1226-856)は、体験版の控えに混ぜず、別の控えで見る
  const full = fullRows(B.BEAT_QUEST_STORY_CH1.episodes.find((e) => e.no === no)); if (full.length) now[`本公開だけの行 第${no}話`] = mark(full);
}

let fights = 0;
// その話を始める時の経験値(前の話を1回ずつ)
const expAt = (Q, no) => { let e = 0; for (let k = 1; k < no; k++) e += Q.beatQuestAdventureBaseExp(k); return e; };
// 前の話までの贈り物を、使える仲間へ少ない順に持たせる
const armed = (Q, no, party) => {
  const items = [], rows = party.members.map(() => []);
  for (let k = 1; k < no; k++) for (const [form] of Q.beatQuestArmGiftsOf(k)) {
    const uid = `gift-${k}-${form}`; items.push({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0 });
    const to = party.members.map((m, i) => ({ i, can: Q.beatQuestArmCan(m.sp, form) })).filter((x) => x.can && rows[x.i].length < 4).sort((a, b) => rows[a.i].length - rows[b.i].length)[0];
    if (to) rows[to.i].push(uid);
  }
  const arms = Q.beatQuestNormalizeArms({ items }); assert.equal(arms.items.length, items.length);
  return { party, equip: { arms, armSlots: Q.beatQuestArmSlotsAt(no), gear: { items: [] }, loadout: {},
    armWield: Object.fromEntries(party.members.map((m, i) => [Q.beatQuestMemberKey(m), Array.from({ length: 4 }, (_, s) => rows[i][s] || null)])) } };
};
const play = (Q, no, team, arm) => {
  const log = [];
  for (const [k, rate] of RATES.entries()) {
    const rng = Q.beatQuestRng(no * 7919 + k), marv = Math.max(0, rate - 0.2);
    let st = Q.beatQuestRunStart({ party: plain(team.party), boss: Q.beatQuestStoryBossOf(no), tier: 2, seed: no * 100 + k, equip: plain(team.equip), progression: true });
    assert.equal(!!st.armed, arm, `第${no}話の武器の形`);
    Object.assign(st.run, { story: no, ch: 1, firstClear: true });
    for (let guard = 0; ; guard++) {
      assert(guard < 900, `第${no}話が終わらない`);
      const t = Q.beatQuestTurnNow(st);
      if (!t) {
        st = Q.beatQuestRunSettle(st);
        if (st.run.ended) break;
        st = Q.beatQuestRunNext(st, plain(team.party), plain(team.equip)); continue;
      }
      const id = t.who === 'foe' ? null : Q.beatQuestAutoPick(st, t.i, rng);
      st = Q.beatQuestTurnApply(st, id === Q.BEAT_QUEST_REST_ID ? 0 : { rate, marv, just: marv * 0.3, done: true, mJ: Math.round(marv * 20), nJ: 20 }, id);
      assert(!st.foe.port && !st.foe.island, `第${no}話に、後の章の仕掛けが付いている`);
      log.push([t.who, t.i, id, st.foe.hp, st.members.map((m) => [m.hp, m.guts])]);
    }
    log.push([st.over, st.run.exp]); fights++;
  }
  return log;
};
const numbers = (Q) => {
  const out = {};
  out['数字 修行の場'] = mark(Q.BEAT_QUEST_TRAIN_SPOTS[1]);
  for (const no of EPS) {
    out[`数字 第${no}話の敵`] = mark([Q.beatQuestStoryBossOf(no), Q.beatQuestStoryMinionPool(no), Q.beatQuestForceNeed(no), Q.beatQuestAdventureBaseExp(no)]);
    const members = M.fieldOf(no).map((sp) => ({ sp, exp: expAt(Q, no) }));
    const bare = { party: { members, bank: {}, techs: {} }, equip: { gear: { items: [] }, loadout: {} } };
    out[`数字 第${no}話の戦い(武器なし)`] = mark(play(Q, no, bare, false));
    if (no > 1) out[`数字 第${no}話の戦い(贈り物の武器)`] = mark(play(Q, no, armed(Q, no, bare.party), true));
  }
  return out;
};
const plainRun = numbers(M.Q);
assert.deepEqual(numbers(M.measurePort()), plainRun, '第2章を試す形で、第1章の数字が変わった');
assert.deepEqual(numbers(M.measureIsland()), plainRun, '第3章を試す形で、第1章の数字が変わった');
Object.assign(now, plainRun);

const old = fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, 'utf8')) : {};
const diff = [...new Set([...Object.keys(old), ...Object.keys(now)])].filter((k) => old[k] !== now[k]);
if (process.argv.includes('--update')) {
  fs.writeFileSync(LOCK, JSON.stringify(now, null, 1) + '\n');
  console.log(`控えを置き直した。変わった項目 ${diff.length}: ${diff.join('・') || 'なし'}`);
} else if (diff.length) {
  console.log(`NG: 第1章が控えから変わっている(${diff.length}): ${diff.join('・')}\n  頼まれた直しなら --update。ほかの章の作業で変わったなら、第1章を元へ戻す`);
  process.exit(1);
} else console.log(`OK 第1章の台本 ${lines}行・敵10話・戦い${fights}回が控えと同じ(第2章・第3章を試す形でも同じ)`);
