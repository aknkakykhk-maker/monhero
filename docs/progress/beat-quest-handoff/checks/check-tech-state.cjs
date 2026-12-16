'use strict';

// 旧検査を変更せず、技の表示→選択→保存→戦闘とレベル別サブの開閉を本体関数で追加検査する。
// 実データ・実保存・通信は使わない。node check-tech-state.cjs 作業ツリー
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  a = require('node:assert/strict');
const file = path.resolve(process.argv[2] || 'fixed', 'tools/mode/beat-quest-measure.js');
const body = fs.readFileSync(file, 'utf8').replace('beatQuestRankScore })', 'beatQuestRankScore, beatQuestWeaponTechs, beatQuestTechChart, beatQuestTechEffects, beatQuestMasteryGain, beatQuestWeaponCapStage, beatQuestWeaponActiveTechs, beatQuestLoadout, beatQuestTechSaveId, beatQuestTechStars, beatQuestSubTech, beatQuestNormalizeWeapons, beatQuestWeaponTechOf, beatQuestSubOf, beatQuestSubFx, beatQuestWeaponSpecies, BEAT_QUEST_SUB, beatQuestLearnedTechs })');
const {
  Q,
  prepare
} = vm.runInNewContext(body + '\nmodule.exports;', {
  module: {},
  require: require('node:module').createRequire(file),
  __dirname: path.dirname(file),
  console,
  process
});
const J = JSON.stringify,
  cmp = (x, y, desc) => a.equal(J(x), J(y), desc),
  ids = xs => Array.from(xs, t => t.id),
  ranks = ['N', 'U', 'R', 'L'];
const all = Array.from(Q.beatQuestWeaponSpecies()),
  boss = Q.beatQuestStoryBossOf(20);
cmp(Q.BEAT_QUEST_SUB.lv, [5, 15, 25]);
a.equal(Q.BEAT_QUEST_SUB.stat, .3);
a.equal(all.length, 30);
let capped = 0,
  total = 0,
  skills = 0,
  used = 0,
  support = 0,
  menu = 0,
  sub = 0,
  subs = 0,
  dup = 0,
  clone = 0;
const samples = [];
let shared = 0,
  identical = 0,
  chartDiff = 0,
  secDiff = 0,
  sourceDiff = 0,
  mastery = 0;
function auto(set) {
  return Q.beatQuestTurnStart({
    ...set,
    boss,
    tier: 2,
    progression: true
  });
}
// 武器ごとに1つの模擬編成。重複を意図的に含むサブ3つ、全員を第1〜10段で試す。
for (const sp of all) {
  const forms = Array.from(Q.beatQuestWeaponFormsOf(sp)),
    own = Q.beatQuestOwnTechs(sp);
  a.equal(own.length, 2);
  a([2, 3].includes(forms.length));
  const al = sp === 'Mocchi' ? 'Tiger' : 'Mocchi';
  for (let fi = 0; fi < forms.length; fi++) for (const rarity of ranks) for (let tier = 1; tier <= 10; tier++) {
    const form = forms[fi],
      key = sp,
      ctx = [sp, form, rarity, tier].join('/');
    const mk = (f, r, u) => Q.beatQuestWeaponMake({
      uid: u,
      sp,
      form: f,
      rarity: r,
      tier
    }, Q.beatQuestRng(8301 + total * 101 + u.charCodeAt(u.length - 1)));
    const w = mk(form, rarity, 'main1'),
      a0 = Q.beatQuestWeaponActiveTechs(w);
    const expected = {
      N: ['u'],
      U: ['f'],
      R: ['x'],
      L: ['L', 'x']
    }[rarity];
    cmp(a0.map(t => t.slot), expected, ctx);
    const set = prepare({
      field: [sp, al],
      lv: 25,
      noWeapon: true
    });
    const gear = [w, mk(forms[(fi + 1) % forms.length], ranks[(total + 1) % 4], 'sub1'), mk(form, 'L', 'sub2'), mk(form, 'N', 'sub3')];
    const wield = {
        [sp]: w.uid
      },
      list = gear.slice(1).map((v, i) => ({
        u: v.uid,
        s: i === 2 ? 'n' : 'u'
      }));
    const save = {
      v: 1,
      items: gear,
      scores: {},
      plain: {}
    };
    const st = Q.beatQuestWeaponState(save, wield, {
      [sp]: list
    }, set.party);
    a(st.wok && !st.wkeep.length, ctx);
    cmp(st.wsub[sp], list, ctx);
    cmp(st.weapons.items.map(v => v.techs), gear.map(v => v.techs), ctx);
    const equip = Q.beatQuestEquipOf({
      ...st,
      gear: {
        items: []
      },
      loadout: {}
    });
    equip.common = set.equip.common;
    const screen = Q.beatQuestMemberWeaponTechs(equip, key, sp, 25);
    a.equal(screen.length, a0.length + 3, ctx);
    const snap = J(equip);
    const selected = screen.map(t => Q.beatQuestTechSaveId(sp, screen, t)),
      party = {
        ...set.party,
        techs: {
          [sp]: selected.slice(0, 4)
        }
      };
    const s = auto({
        party,
        equip
      }),
      m = s.members[0];
    cmp(ids(screen), Object.keys(m.wt), ctx);
    cmp(m.techs, ids(screen).slice(0, 4), ctx);
    cmp(Q.beatQuestLoadout(sp, 25, selected.slice(0, 4), screen).map(t => t.id), m.techs, ctx);
    const ts = Q.beatQuestLoadout(sp, 25, null, screen),
      names = new Set(ts.map(t => t.name));
    if (ts.length > names.size) {
      dup++;
      if (samples.length < 3) samples.push({
        ctx,
        techs: ts.map(t => [t.id, t.name, t.power, Q.beatQuestTechCost(t)])
      });
    }
    if (ts.some((t, i) => ts.some((v, j) => j !== i && v.name === t.name && v.power === t.power && v.guts === t.guts && v.role === t.role))) clone++;
    // 威力と名前だけではなく、全効果・費用・出所と実際の譜面を比較する。別の武器なら熟練先が別。
    const sameBase = (t, v) => {
      const {
          id: it,
          sub: st,
          ...xt
        } = t,
        {
          id: iv,
          sub: sv,
          ...xv
        } = v;
      return t.from === 'weapon' && v.from === 'weapon' && J(xt) === J(xv) && Q.beatQuestTechCost(t) === Q.beatQuestTechCost(v) && J(Q.beatQuestTechEffects(t)) === J(Q.beatQuestTechEffects(v));
    };
    let pair = null;
    for (let i = 0; i < ts.length && !pair; i++) for (let j = i + 1; j < ts.length; j++) if (sameBase(ts[i], ts[j])) {
      pair = [ts[i], ts[j]];
      break;
    }
    if (pair) {
      shared++;
      const [x, y] = pair;
      const ca = Q.beatQuestTechChart(x, boss.songId, 2, false),
        cb = Q.beatQuestTechChart(y, boss.songId, 2, false);
      a(ca && cb, ctx + ' 曲を読めない');
      if (ca.section.startMs !== cb.section.startMs) secDiff++;
      if (J(ca.notes) !== J(cb.notes)) chartDiff++;
      if (x.id.split(':')[1] !== y.id.split(':')[1]) sourceDiff++;
      if (x.id === y.id) identical++;
      if (shared === 1) console.log(J({
        ctx,
        first: [x.id, x.name, x.power, Q.beatQuestTechCost(x), ca.section.startMs, ca.totalNotes],
        other: [y.id, y.name, y.power, Q.beatQuestTechCost(y), cb.section.startMs, cb.totalNotes]
      }));
    }
    // メニューから1つずつ技を選び、そのIDで実戦の番を進める。先頭の手を味方に固定してほかの行動と分離する。
    for (const t of screen) {
      cmp(m.wt[t.id], t, ctx);
      a(Q.beatQuestTechById(sp, t.id, m), ctx);
      a(!Q.beatQuestTechById(al, t.id, s.members[1]), ctx);
      a.equal(Q.beatQuestTechStars(t), t.stars, ctx);
      const saved = Q.beatQuestTechSaveId(sp, screen, t),
        res = Q.beatQuestLoadout(sp, 25, [saved], screen);
      cmp(ids(res), [t.id], ctx);
      if (t.sub) {
        const ix = gear.findIndex(v => t.id.split(':')[1] === v.uid),
          expect = Q.beatQuestWeaponActiveTechs(gear[ix]),
          pick = expect[list[ix - 1].s === 'u' && expect.length === 2 ? 1 : 0];
        a.equal(pick.id, t.id, ctx);
        cmp(Q.beatQuestSubTech(gear[ix], list[ix - 1].s), {
          ...pick,
          sub: true
        }, ctx);
        sub++;
      }
      const starts = {
        ...s,
        queue: [{
          who: 'ally',
          i: 0
        }],
        run: {
          story: 20,
          step: 2
        },
        members: [{
          ...m,
          techs: [t.id]
        }, s.members[1]]
      };
      const log = Q.beatQuestTurnApply(starts, {
        rate: .97,
        crit: false,
        full: true
      }, t.id).log[0];
      a(log && log.id === t.id && log.tech === t.name && log.full === true && log.rate === 97, ctx + ': ' + J(log));
      if (log.k === 'heal') support++;else a(log.k === 'ally' && log.v > 0, ctx);
      const [, uid, slot] = t.id.split(':'),
        gain = Q.beatQuestMasteryGain(.97, true);
      a.equal(gain, 5);
      const change = Q.beatQuestWeaponsAddFromLog(equip.weapons, [log]);
      for (const old of equip.weapons.items) {
        const newOne = change.weapons.items.find(v => v.uid === old.uid);
        const expect = JSON.parse(J(old));
        if (old.uid === uid) {
          const slotEntry = expect.techs.find(v => v.slot === slot);
          a(slotEntry);
          a.equal(slotEntry.mastery, 0);
          if ((slotEntry.stage ?? slotEntry.lv) < Q.beatQuestWeaponCapStage(old, slot)) slotEntry.mastery = 5;else capped++;
        }
        cmp(newOne, expect, ctx + ' 熟練先');
        if (J(newOne) !== J(old)) mastery++;
      }
      used++;
    }
    for (const t of Q.beatQuestWeaponTechs(w)) if (!ids(a0).includes(t.id)) {
      a(!Q.beatQuestTechById(sp, t.id, m), ctx);
      const fb = Q.beatQuestLoadout(sp, 25, [t.id], screen);
      a(fb.length && fb.every(v => v.id !== t.id), ctx);
      menu++;
    }
    // サブ枠の全境界は第5段・全種族、形、レア度で試す。装備の数字と技を混同しない。
    if (tier === 5) {
      for (const [lv, n] of [[1, 0], [4, 0], [5, 1], [14, 1], [15, 2], [24, 2], [25, 3]]) {
        const sc = prepare({
            field: [sp, al],
            lv,
            noWeapon: true
          }),
          p = auto({
            party: sc.party,
            equip
          }).members[0];
        a.equal(p.lv, lv, ctx);
        cmp(p.subs || [], list.slice(0, n).map(q => q.u), ctx);
        cmp(Object.keys(p.wt), ids(screen).slice(0, n + a0.length), ctx);
        cmp(ids(Q.beatQuestMemberWeaponTechs(equip, key, sp, lv)), Object.keys(p.wt), ctx);
        subs++;
      }
      const fx = Q.beatQuestSubFx(Q.beatQuestSubOf(equip.sub, equip.weapons, key, sp, 25)),
        sum = gear.slice(1).reduce((s, v) => s + (Q.beatQuestWeaponFx(v).atk || 0), 0);
      a(Math.abs((fx.atk || 0) - Math.round(sum * .3 * 1000) / 1000) < 1e-9, ctx);
    }
    a.equal(J(equip), snap, ctx);
    total++;
    skills += a0.length;
  }
}
a.equal(total, 3040);
a.equal(sub, 9120);
a.equal(used, 12920);
a.equal(subs, 2128);
a.equal(capped + mastery, used);
a.equal(identical, 0);
a.equal(shared, sourceDiff);
console.log(J({
  capped,
  total,
  skills,
  used,
  support,
  sub,
  subs,
  hidden: menu,
  mastery,
  dup,
  clone,
  shared,
  chartDiff,
  secDiff,
  sourceDiff,
  identical,
  samples
}));
