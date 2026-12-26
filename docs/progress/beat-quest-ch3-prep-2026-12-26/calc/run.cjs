// 第3章だけの再計算。読み取り専用。出力は標準出力の表のみ。
// node calc/run.cjs [隊の数=32] [手順を変える回数=5] [最初の話=21]
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const check = require('node:assert/strict');
const island = require('./foes.cjs');
const [size = 32, tries = 5, start = 21] = process.argv.slice(2).map(Number);
check(Number.isInteger(size) && size > 0 && Number.isInteger(tries) && tries >= 0);
const config = {
  rate: 0.6,
  expectedAt20: 4507, // 前章の武器中心の推奨。ずれたら入力を再点検。
  withArmor: [5780, 7660], // 比較列のみ。実際の戦いには使わない。
  full: [2, 3, 2, 3, 2, 3, 2, 3, 2, 3],
  half: [1, 2, 1, 1, 1, 2, 1, 1, 1, 2]
};
// 本体の測定用定義を読み込み、手渡す文字列だけで試算部分を差し替える。
// 本体・測定用ファイルは書き換えない。入口が変わったら途中で止める。
function rules() {
  const file = path.resolve(__dirname, '../../../../tools/mode/beat-quest-measure.js');
  const text = fs.readFileSync(file, 'utf8');
  const make = text.slice(0, text.indexOf('const fieldOf =')) + '\nQ;';
  const originalRequire = require('node:module').createRequire(file);
  const load = (id) => id !== 'vm' ? originalRequire(id) : {
    runInNewContext(body, globals) {
      function replace(a, b) {
        check.equal(body.split(a).length, 2, a);
        body = body.replace(a, () => b);
      }
      replace('({ BEAT_QUEST_RUSH,', '({ beatQuestLapStart, beatQuestLapRoll, beatQuestLapMul, beatQuestLapExp, beatQuestFarmRoll, beatQuestWeaponForgeCost, beatQuestWeaponForgeRate, BEAT_QUEST_ARM_SHARDS, BEAT_QUEST_TRIAL_TEAM, BEAT_QUEST_RUSH,');
      replace('const t = beatQuestFoeTechNow(st); const target', 'const t = island.attack(st); const target');
      replace('const dmg = crit2 && crit2.k > 0 ? Math.round(dmg0 * crit2.mul) : dmg0;', 'const dmg = island.strike(st, crit2 && crit2.k > 0 ? Math.round(dmg0 * crit2.mul) : dmg0);');
      replace('hurtOn(st.members[j]) * beatQuestArmTake', 'island.harm(st) * hurtOn(st.members[j]) * beatQuestArmTake');
      replace('if (!st.queue.length && st.foe.hp > 0) { const bv', 'if (!st.queue.length) island.after(st); if (!st.queue.length && st.foe.hp > 0) { const bv');
      // 一手ごとの全コピーを省く。候補を試すたびに、戦闘開始時の状態を複製。
      replace('const st = JSON.parse(JSON.stringify(st0));\n  const now = beatQuestTurnNow(st);', 'const st = st0; const now = beatQuestTurnNow(st);');
      return vm.runInNewContext(body, { ...globals, island });
    }
  };
  return vm.runInNewContext(make, { require: load, __dirname: path.dirname(file), console });
}
const Q = rules(), team = Q.BEAT_QUEST_TRIAL_TEAM;
const forms = ['greatsword','scythe','whip','gauntlet','katana','hammer','bell','spear','flute','axe','sword','fan'];
const usable = Q.beatQuestArmUsable(team.map(sp => ({ sp })));
const random = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const base = Q.beatQuestAdventureBaseExp;
const middle = a => a.slice().sort((x,y) => x-y)[Math.floor(a.length / 2)];
const average = a => a.length ? +(a.reduce((p,q) => p + q, 0) / a.length).toFixed(1) : '-';
const need = l => {
  if (l <= 10) return base(l);
  const i = Math.floor((l - 10) / 10), t = ((l - 10) % 10) / 10;
  const a = [1, 1.3, 1.6, 1.95];
  return Math.round(base(l) * (a[i] + (a[i+1] - a[i]) * t));
};
function squad(lv, arms) {
  let exp = 0;
  for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l);
  const members = team.map(sp => ({ sp, exp }));
  const items = forms.map((form,i) => ({ uid: 'n'+i, form, ...arms[form] }));
  const wield = {};
  members.forEach((m,i) => {
    const row = [0,1,2,3].map(k => items[i + 3*k]);
    check(row.every(w => arms[w.form] && Q.beatQuestArmCanUse(m.sp, w)));
    wield[Q.beatQuestMemberKey(m)] = row.map(w => w.uid);
  });
  const party = { members, bank: {}, techs: {} };
  const equip = { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items }), armWield: wield, armSlots: 4 };
  const f = Q.beatQuestForceSum(Q.beatQuestForceTeam(party, equip));
  return { party, equip, lv, f };
}
// 育成案 w4/grow.js に合わせ、前章までは同じ乱数・費用・重ね方。
// 第3章で拾うボス素材は研究所用にとっておく。
function grow(seed, schedule, islandPlan = schedule) {
  const rnd = random(seed * 7919 + 13), arms = {}, mats = {}, record = {};
  const rarity = { N: 0, U: .04, R: .08, L: .14 };
  const rating = w => rarity[w.rarity] + .06*(w.tier-1) + .04*Math.min(5, w.dup);
  const add = (a,b) => (rarity[a.rarity] > rarity[b.rarity] ? 2 : 1) + a.dup;
  const order = ['note','note','note','vane','vane','vane','skin','skin','skin','rock'];
  const mat = ['vane','skin','vane','vane','vane','skin','note','note','vane','note','note','vane'];
  let shard = 0, lv = 1, exp = 0, wins = 0, laps = 0;
  function gain(e) {
    exp += e;
    while (exp >= need(lv)) { exp -= need(lv); lv++; }
  }
  function items(draw) {
    shard += draw.shard;
    for (const { form, rarity:r, tier } of draw.arms) {
      if (!forms.includes(form)) { shard += Q.BEAT_QUEST_ARM_SHARDS[r]; continue; }
      const w = arms[form], fresh = { rarity:r, tier, plus:0, dup:0 };
      if (!w) { arms[form] = fresh; continue; }
      const alt = { ...fresh, dup:Math.min(6,add(w,fresh)) };
      if (rating(alt) > rating(w) + .01*w.plus + 1e-9) arms[form] = alt;
      else if (w.dup < 5) w.dup = Math.min(6,w.dup+add(fresh,w));
      else shard += Q.BEAT_QUEST_ARM_SHARDS[r];
    }
  }
  function spend(no) {
    if (no < 3) return;
    if (no >= 7 && no <= 20) forms.forEach((form,i) => {
      const w = arms[form], id = mat[i];
      while (w && w.dup < 5 && mats[id] >= 3) { mats[id] -= 3; w.dup++; }
    });
    for (;;) {
      let pick;
      for (const form of forms) {
        const w = arms[form];
        if (!w || w.plus >= Q.beatQuestWeaponPlusMax(w.tier)) continue;
        const cost = Q.beatQuestWeaponForgeCost(w.plus), rate = Q.beatQuestWeaponForgeRate(w.plus);
        if (!pick || cost/rate < pick.cost/pick.rate) pick = { w, cost, rate };
      }
      if (!pick || shard < pick.cost) return;
      shard -= pick.cost;
      if (rnd() < pick.rate) pick.w.plus++;
    }
  }
  for (let no = 1; no <= 30; no++) {
    if (no % 2) wins = 0;
    if (no === 21) laps = 0;
    const chapter = Math.ceil(no / 10), context = { no, chapter, owned: forms, usable };
    const gift = when => {
      if (no <= 10) for (const [f] of Q.beatQuestArmGiftsOf(no, when)) {
        arms[f] ??= { rarity:'N', tier:1, plus:0, dup:0 };
      }
    };
    gift('before');
    if (no >= 20) record[no] = { ...squad(lv, arms), laps };
    const fight = kind => items(Q.beatQuestFarmRoll({ ...context, kind }, rnd));
    fight('minion'); fight(rnd() < .5 ? 'minion' : 'boss'); fight('boss');
    gain(Math.round(base(no) * (config.rate / .8)));
    gift('after'); spend(no);
    const count = no <= 10 ? 0 : (no <= 20 ? schedule : islandPlan)[(no-1)%10];
    rnd(); // 先行案で端数周を抽選する分。今回は各話とも整数。
    for (let q = 0; q < count; q++) {
      laps++;
      for (const kind of ['minion','minion','minion','boss']) {
        const mul = Q.beatQuestLapMul(++wins), fade = Math.max(.05, Math.min(1, 1-.2*(lv-no-2)));
        gain(Q.beatQuestLapExp({kind,no,rate:config.rate,fade,mul}));
        items(Q.beatQuestLapRoll({ ...context, kind, mul }, rnd));
        const v = kind === 'boss' ? mul : .5*mul;
        const amount = Math.floor(v) + Number(rnd() < v - Math.floor(v));
        if (kind === 'boss' && no <= 20) {
          const id = order[(no-1)%10];
          mats[id] = (mats[id] || 0) + amount;
        }
      }
      spend(no);
    }
  }
  return record;
}

// 攻め手と回復を含む30手の順を一つ試し、1～3か所を変えて早い勝ちを残す。
function perf(rate) {
  const marv = Math.max(0,rate-.2);
  return {rate, crit:false, marv, just:.3*marv, done:true, mJ:Math.round(20*marv), nJ:20};
}
function play(initial, plan) {
  let st = JSON.parse(JSON.stringify(initial)), steps = 0, own = 0;
  while (!st.over && steps++ < 160) {
    const turn = Q.beatQuestTurnNow(st);
    if (turn.who === 'foe') st = Q.beatQuestTurnApply(st,perf(config.rate),null);
    else {
      const m = st.members[turn.i], id = m.techs[plan[own++ % 30] % (m.techs.length + 1)];
      const t = id && Q.beatQuestTechById(m.sp,id,m);
      if (!t || Q.beatQuestTechCost(t) > m.guts) st = Q.beatQuestTurnApply(st,0,Q.BEAT_QUEST_REST_ID);
      else {
        const drop = [0,0,.02,.06,.10,.12][Q.beatQuestTechRank(t)];
        st = Q.beatQuestTurnApply(st, perf(config.rate - drop*(1-config.rate)/.2), id);
      }
    }
  }
  check(st.over === 'win' || st.over === 'lose', '判定なし');
  const hp = st.members.reduce((s,m) => s + m.hp/m.hpMax,0)/st.members.length;
  const value = st.over === 'win' ? steps-1.5*hp : 200+100*st.foe.hp/st.foe.hpMax;
  return { st, steps, value };
}
function best(st, rnd) {
  const draw = () => Math.floor(rnd()*60);
  let plan = Array.from({ length:30 },draw), result = play(st,plan);
  for (let j=0; j<tries; j++) {
    const next = plan.slice();
    for (let i=0; i <= j%3; i++) next[Math.floor(rnd()*30)] = draw();
    const r = play(st,next);
    if (r.value <= result.value) { plan = next; result = r; }
  }
  return result;
}
function attempt(no, unit, lap, rec, seed) {
  const {party,equip,f} = unit, boss = Q.beatQuestStoryBossOf(no);
  const context = {party,equip,boss,seed,ch:3,tier:2,progression:true};
  let st = lap ? Q.beatQuestLapStart({...context,no}) : Q.beatQuestRunStart(context);
  st.run.story = no; st.run.ch = 3;
  check.equal(st.run.foes.length, lap ? 4 : 3);
  const scale = Math.max(1,.85*rec/f)**5;
  const [life, attack] = island.foes[no];
  let total = 0;
  for (let i=0; i<st.run.foes.length; i++) {
    const enemy = st.foe, final = enemy.kind === 'boss';
    const [hp,atk] = final ? [life,attack] : ({ minion:[1,1],elite:[1.55,1.35],mimic:[1.2,1.2] })[enemy.kind];
    const hit = final ? atk : (226+9*(no-21))*atk;
    const ratio = scale*hit/enemy.atk;
    enemy.hp = enemy.hpMax = Math.round(scale*(final ? hp : (1650 + 80*(no-21))*hp));
    for (const key of ['atk','pow','wise']) enemy[key] = Math.max(1,Math.round(enemy[key]*ratio));
    enemy.adventureTaken = 1;
    const r = best(st, random(seed*100+i));
    total += r.steps;
    if (r.st.over !== 'win' || final) return { win:r.st.over === 'win', total, boss:r.steps, stage:i+1 };
    st = Q.beatQuestRunNext(r.st,party,equip);
  }
  throw Error('ボスに到達せず');
}
const groups = [Array(10).fill(0),config.half,config.full].map(schedule =>
  Array.from({length:size},(_,i)=>grow(i+1,schedule)));
const med = (mode,no,key) => middle(groups[mode].map(g=>g[no][key]));
console.log('第20話の推奨を照合', med(2,20,'f'), config.expectedAt20);
console.log('話 武器 防具参考 開始Lv(なし/半/目安) 総合力(なし/半/目安) 周数(半/目安) 敗数(なし/半/目安) 物語平均番(半) ボス平均番(半) 周回敗数(半) 周回平均番(半)');
for (const no of Object.keys(island.foes).map(Number).filter(n=>n>=start)) {
  const rec = med(2,no,'f');
  const [lo,hi] = config.withArmor;
  const withArmor = Math.round(lo*(hi/lo)**((no-20)/10));
  const stats = (group,lap) => {
    const results = group.map((person,i) => attempt(no,person[no],lap,rec,(lap?500000:0)+1000*no+i+1));
    const wins = results.filter(x=>x.win);
    return { losses:size-wins.length, total:average(wins.map(w=>w.total)), boss:average(wins.map(w=>w.boss)) };
  };
  const paths = groups.map(g=>stats(g,false)), loop = stats(groups[1],true);
  const summary = k => groups.map((_,i)=>med(i,no,k)).join('/');
  console.log(no,rec,withArmor,summary('lv'),summary('f'),summary('laps').slice(2),paths.map(p=>p.losses).join('/'),paths[1].total,paths[1].boss,loop.losses,loop.total);
}

// 第2章を13周で終えた場合、第3章のどの段階まで回ると違いが出るか。
// 21〜29話で各1周を先に入れ、その後22・26話の2周目を足す。
if (process.argv.includes('--range')) {
  console.log('追加比較　周回の予定、29・30話の順に直前累計と物語の敗数');
  for (let budget=0; budget<=11; budget++) {
    const plan = Array(10).fill(0);
    for (const offset of [0,1,2,3,4,5,6,7,8,1,5].slice(0,budget)) plan[offset]++;
    const set = Array.from({length:size},(_,i)=>grow(i+1,config.half,plan));
    const compare = no => {
      const rec = med(2,no,'f');
      const lost = set.filter((g,i)=>!attempt(no,g[no],false,rec,1000*no+i+1).win).length;
      return set[0][no].laps+'周'+lost+'敗';
    };
    console.log(plan.join(''),compare(29),compare(30));
  }
}
