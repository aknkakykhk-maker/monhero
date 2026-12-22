#!/usr/bin/env node
// 相棒(モンヒロビートのマルチに呼ぶ、自分のマスモン)を、通信も実時間も使わずに動かして確かめる。
//
//   node tools/mode/rhythm-buddy-check.js
//
// 【なぜ要るか】
// 相棒は、呼んだ人の端末が「もう1人ぶん」の知らせを代わりに出して部屋に入る作り(サーバーを持たない)。
// 部屋主にならないこと・抜けるときに一緒に消えること・MVPを取らないこと・報酬の人数に入ることは、
// 実機で2台以上そろえないと試せない。ここでは本物の RHYTHM_MULTI(77-screen-rhythm-multi.jsx)と
// 相棒の計算(33-rhythm-buddy.jsx)を、偽の通信と偽の時計の上で動かして決めごとを1つずつ確かめる。
// 仕様の正本: docs/spec/RHYTHM_BUDDY.md
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const MULTI = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/77-screen-rhythm-multi.jsx'), 'utf8');
const BUDDY = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/33-rhythm-buddy.jsx'), 'utf8');
const TALK = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/33-rhythm-buddy-talk.jsx'), 'utf8');
const CONVO = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/33-rhythm-buddy-convo.jsx'), 'utf8');
const cut = MULTI.indexOf('const useRhythmMultiView');
if (cut < 0) { console.log('NG: RHYTHM_MULTI の部分を切り出せませんでした'); process.exit(1); }
const multiSource = MULTI.slice(0, cut);

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// ===== A. 相棒の計算(純粋) =====
const pure = (() => {
  const sb = { Math, Date, Object, Number, String, Array, JSON, console };
  vm.createContext(sb);
  vm.runInContext(`${BUDDY}\n;globalThis.__b={norm:rhythmBuddyNormalize,normMon:rhythmBuddyNormalizeMon,freeLeft:rhythmBuddyFreeLeft,useFree:rhythmBuddyUseFree,
    choose:rhythmBuddyChooseSong,whyText:RHYTHM_BUDDY_PICK_WHY,newChance:rhythmBuddyNewSongChance,topSongs:rhythmBuddyTopSongs,level:rhythmBuddyLevelInfo,apply:rhythmBuddyApplyLive,stars:rhythmBuddyFamiliarStars,mood:rhythmBuddyMood,moods:RHYTHM_BUDDY_MOODS,
    play:rhythmBuddyPlay,lean:rhythmBuddySpeciesLean,comfort:rhythmBuddyComfortLevelOf,day:rhythmBuddyDayKey,key:RHYTHM_BUDDY_KEY,free:RHYTHM_BUDDY_FREE_PER_DAY,max:RHYTHM_BUDDY_LEVEL_MAX,need:rhythmBuddyNeedExp,
    addCall:rhythmBuddyAddCall,useFreeCall:rhythmBuddyUseFreeWithCall,markStarted:rhythmBuddyMarkStarted,settle:rhythmBuddySettleCall,leftovers:rhythmBuddySettleLeftovers,refundText:rhythmBuddyRefundText};`, sb);
  return sb.__b;
})();
{
  const b = pure;
  check('保存キーは新しいキー(mh_rhythm_buddy_v1)', b.key === 'mh_rhythm_buddy_v1');
  // ---- 選曲(2026-10-07・「もうちょい選曲に意思をもたせる」) ----
  {
    const cat = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const infoOf = (id) => ({ level: { a: 5, b: 9, c: 7, d: 3, e: 8, f: 6, g: 4 }[id], durationMs: { a: 90000, b: 120000, c: 200000, d: 100000, e: 110000, f: 95000, g: 80000 }[id] });
    const mk = (trait) => ({ exp: 5000, songs: { a: 30, b: 20, c: 10, d: 5, e: 2 }, trait });
    const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };
    const mood = (id) => ({ id });
    const none = b.choose(mk(''), [], {});
    check('遊べる曲が無ければ選ばない', none.songId === '' && none.why === '');
    const first = b.choose(undefined, cat, { rand: () => 0 });
    check('まだ一緒に遊んだ曲が無い子は、遊べる曲から「はじめて」で選ぶ', first.songId === 'a' && first.why === 'new');
    const fresh = b.choose(mk(''), cat, { mood: mood('normal'), info: infoOf, rand: seq(0, 0) });
    check('たまに新しい曲(まだ遊んでいない曲)に挑戦する', fresh.why === 'new' && ['f', 'g'].includes(fresh.songId), JSON.stringify(fresh));
    const fav = b.choose(mk(''), cat, { mood: mood('normal'), info: infoOf, rand: seq(0.99, 0.5) });
    check('ふだんは得意な上位3曲から選ぶ', fav.why === 'fav' && ['a', 'b', 'c'].includes(fav.songId), JSON.stringify(fav));
    const bad = b.choose(mk(''), cat, { mood: mood('bad'), info: infoOf, rand: seq(0.99, 0.5) });
    check('不機嫌な日は、いちばん慣れた曲で安心する', bad.why === 'safe' && bad.songId === 'a', JSON.stringify(bad));
    const great = b.choose(mk(''), cat, { mood: mood('great'), info: infoOf, rand: seq(0.99, 0.5) });
    check('ご機嫌な日は、慣れた曲の中でいちばん難しい曲に挑戦する', great.why === 'hard' && great.songId === 'b', JSON.stringify(great));
    const brave = b.choose(mk('brave'), cat, { mood: mood('normal'), info: infoOf, rand: seq(0.99, 0.5) });
    check('勇敢な子は調子が普通でも難しい曲に挑む', brave.why === 'hard' && brave.songId === 'b', JSON.stringify(brave));
    const easy = b.choose(mk('easygoing'), cat, { mood: mood('normal'), info: infoOf, rand: seq(0.99, 0.5) });
    check('のんびり屋は、慣れた曲の中でいちばん長い曲をえらぶ', easy.why === 'long' && easy.songId === 'c', JSON.stringify(easy));
    const worry = b.choose(mk('worrier'), cat, { mood: mood('great'), info: infoOf, rand: seq(0.99, 0.5) });
    check('心配性の子は、調子が良くても慣れた曲をえらぶ', worry.why === 'safe' && worry.songId === 'a', JSON.stringify(worry));
    const jest = b.choose(mk('jester'), cat, { mood: mood('normal'), info: infoOf, rand: seq(0.99, 0.99) });
    check('ひょうきんな子は、上位5曲から気分で選ぶ', jest.why === 'fun' && jest.songId === 'e', JSON.stringify(jest));
    check('選んだ曲は、いつも遊べる曲の中から選ぶ', [mk(''), mk('brave'), mk('easygoing')].every((mon) => { const r = b.choose(mon, ['c', 'd'], { mood: mood('great'), info: infoOf, rand: Math.random }); return ['c', 'd'].includes(r.songId); }));
    check('新しい曲に挑戦する確率は、調子で上下して0〜40%に収まる', b.newChance('', 'great') === 0.2 && b.newChance('', 'awful') === 0.04 && b.newChance('jester', 'great') === 0.33 && b.newChance('stubborn', 'awful') === 0);
    check('選んだ理由のコードは、すべてひとことの文を持つ', ['fav', 'hard', 'safe', 'long', 'fun', 'new'].every((k) => typeof b.whyText[k] === 'string' && b.whyText[k].length > 0));
  }
  const broken = [null, undefined, 'x', 3, [], { mons: 'x' }, { day: 5, used: -3, mons: { a: { exp: 'zz', songs: [1], diffs: null, trait: 'evil' } } }];
  check('壊れた保存でも既定値で読める', broken.every((raw) => { const s = b.norm(raw); return s && typeof s.mons === 'object' && Number.isFinite(s.used) && s.used >= 0; }));
  const bad = b.norm(broken[6]).mons.a;
  check('知らない性格・壊れた数字は捨てる', bad && bad.trait === '' && bad.exp === 0 && Object.keys(bad.songs).length === 0 && bad.diffs.MASTER === 0);

  let st = b.norm(null);
  const d1 = '2026-10-07';
  check('1日に無料で呼べるのは3回', b.free === 3 && b.freeLeft(st, d1) === 3);
  for (let i = 0; i < 3; i += 1) st = b.useFree(st, d1);
  check('3回使うと残り0回になり、4回目は使えない(null)', b.freeLeft(st, d1) === 0 && b.useFree(st, d1) === null);
  check('日付が変わると3回に戻る', b.freeLeft(st, '2026-10-08') === 3);
  // 朝4:00(JST)で区切る(2026-11-07 にほかの「1日」とそろえた): JST 3:59 は前の日、4:00 はその日
  const jst = (h, m) => Date.UTC(2026, 9, 7, h - 9, m);
  check('日付の区切りは朝4:00(JST)', b.day(jst(3, 59)) === '2026-10-06' && b.day(jst(4, 0)) === '2026-10-07');

  check('Lv は1から始まり、100で止まる', b.level(0).level === 1 && b.level(1e9).level === b.max && b.max === 100);
  let expTo50 = 0; for (let l = 1; l < 50; l += 1) expTo50 += b.need(l);
  let expTo100 = expTo50; for (let l = 50; l < 100; l += 1) expTo100 += b.need(l);
  check('Lv.50までは1,000〜2,500(30〜50ライブ)、Lv.100までは5,000〜8,000(100〜160ライブ)', expTo50 >= 1000 && expTo50 <= 2500 && expTo100 >= 5000 && expTo100 <= 8000, `${expTo50} / ${expTo100}`);

  const r1 = b.apply(null, { round: 'r1', songId: 'songA', diffId: 'HARD', durationMs: 120000, teamRank: 'A', dayKey: d1, lean: 'steady', nowMs: 1 });
  const r1b = b.apply(r1.mon, { round: 'r1', songId: 'songA', diffId: 'HARD', durationMs: 120000, teamRank: 'A', dayKey: d1, lean: 'steady', nowMs: 2 });
  check('1ライブで経験値・回数・なじみ・難易度の熟練が増える', r1.gain > 0 && r1.mon.lives === 1 && r1.mon.songs.songA === 1 && r1.mon.diffs.HARD === 1);
  check('同じ回(round)は2度数えない', r1b.gain === 0 && r1b.mon.lives === 1);
  const rs = b.apply(null, { round: 'rs', songId: 'songA', diffId: 'MASTER', teamRank: 'S', dayKey: d1, nowMs: 5, score: 812345, maxScore: 1000000 });
  check('スコアの伸びのために、その回のスコアと満点を覚える', rs.mon.recent.length === 1 && rs.mon.recent[0].score === 812345 && rs.mon.recent[0].max === 1000000 && rs.mon.recent[0].diffId === 'MASTER');
  let many = null; for (let i = 0; i < 40; i += 1) many = b.apply(many, { round: `m${i}`, songId: 'songA', diffId: 'EASY', teamRank: 'C', dayKey: d1, nowMs: i, score: i, maxScore: 600000 }).mon;
  check('覚えるのは最近30回まで(新しい順)', many.recent.length === 30 && many.recent[0].score === 39);
  check('壊れたスコアの記録は捨てる', b.normMon({ recent: [null, { score: 9, max: 5 }, { score: 'x', max: 10 }, 7] }).recent.length === 1);
  check('叩ける譜面Lv.の目安は、育つほど上がる(Lv.1 で14前後・Lv.100 で50台)', b.comfort(null) >= 12 && b.comfort(null) <= 16 && b.comfort({ exp: 1e9 }) >= 50, `${b.comfort(null)} → ${b.comfort({ exp: 1e9 })}`);
  check('難しい難易度・高いチームランクほど経験値が多い',
    b.apply(null, { round: 'x', diffId: 'MASTER', teamRank: 'S' }).gain > b.apply(null, { round: 'x', diffId: 'EASY', teamRank: 'C' }).gain);
  {
    const gainOf = (moodId, trait = '') => b.apply({ trait }, { round: `m-${moodId}-${trait}`, diffId: 'HARD', teamRank: 'A', moodId }).gain;
    const normal = gainOf('normal');
    check('調子が良いほど経験値が多く、悪いほど少ない', gainOf('great') > gainOf('good') && gainOf('good') > normal && normal > gainOf('bad') && gainOf('bad') > gainOf('awful'), [gainOf('great'), gainOf('good'), normal, gainOf('bad'), gainOf('awful')].join('/'));
    check('倍率は 超ご機嫌1.3・ご機嫌1.15・普通1・不機嫌0.85・超不機嫌0.7', gainOf('great') === Math.round(normal * 1.3) && gainOf('awful') === Math.round(normal * 0.7) && b.apply(null, { round: 'z', diffId: 'HARD', teamRank: 'A' }).gain === normal);
    check('真面目は調子の影響が半分(超ご機嫌1.15・超不機嫌0.85)', gainOf('great', 'serious') === Math.round(normal * 1.15) && gainOf('awful', 'serious') === Math.round(normal * 0.85));
    check('壊れた調子は普通と同じ', b.apply(null, { round: 'y', diffId: 'HARD', teamRank: 'A', moodId: 'xxx' }).gain === normal);
  }
  check('得意度は0〜5の星。インテリは早くたまる', b.stars(0, '') === 0 && b.stars(1, '') === 1 && b.stars(99, '') === 5 && b.stars(4, 'smart') > b.stars(4, ''));

  // 性格は Lv.10 まで見えない
  let mon = null; let traitAtLevel = 0;
  for (let i = 0; i < 400 && !traitAtLevel; i += 1) {
    // 2026-11-06: 新しい性格(努力家=同じ曲・せっかち=短い曲)に寄らないよう、曲を回し、2分10秒の曲にする
    // 日もばらす(同じ日にたくさん遊ぶと熱血になる)。1日4曲を1日おき
    const dk = new Date(Date.UTC(2026, 9, 1) + Math.floor(i / 4) * 2 * 86400000).toISOString().slice(0, 10);
    const r = b.apply(mon, { round: `r${i}`, songId: `s${i % 6}`, diffId: i % 2 ? 'MASTER' : 'EXPERT', durationMs: 130000, teamRank: 'B', dayKey: dk, lean: '', nowMs: 1 });
    mon = r.mon;
    if (mon.trait) traitAtLevel = b.level(mon.exp).level;
  }
  check('性格は Lv.30 で決まる', traitAtLevel === 30, `Lv.${traitAtLevel}`);
  check('EXPERT・MASTER をよく遊ぶとひょうきん(種類の傾向より育て方が勝つ)', mon && mon.trait === 'jester', mon && mon.trait);

  // 性格: 育て方ごとに決まる(2026-11-06 に19個。ふつうの遊び方は、どの性格にも寄らない形にした:
  //   6曲を回す・1日4曲を1日おき・2人の部屋・2分10秒の曲・昼・譜面Lv.は渡さない・HARD と EXPERT を2曲ずつ)
  const grow = (opts) => {
    let m2 = null;
    for (let i = 0; i < 60; i += 1) {
      const dayN = opts.daily ? i : opts.marathon ? Math.floor(i / 10) * 2 : Math.floor(i / 4) * 2;
      const day = new Date(Date.UTC(2026, 9, 1) + dayN * 86400000).toISOString().slice(0, 10);
      const diffId = typeof opts.diff === 'function' ? opts.diff(i) : opts.diff || ['HARD', 'HARD', 'EXPERT', 'EXPERT'][i % 4];
      const songId = opts.songs ? `s${i}` : opts.same ? 'songA' : opts.retry ? `s${Math.floor(i / 2) % 6}` : `s${i % 6}`;
      const nowMs = Date.UTC(2026, 9, 1 + dayN, opts.night ? 14 : 3) + i * 60000; // 14:00 UTC = 23:00 JST / 3:00 UTC = 12:00 JST
      m2 = b.apply(m2, { round: `g${i}`, songId, diffId, durationMs: opts.long ? 200000 : opts.short ? 90000 : 130000, teamRank: 'B', dayKey: day, lean: '', nowMs,
        chartLevel: opts.hard ? 99 : opts.easy ? 1 : 0, humans: opts.crowd ? 4 : opts.solo ? 1 : 2, moodId: opts.bad ? 'bad' : opts.good ? 'good' : 'normal',
        ...(opts.high ? { score: 950000, maxScore: 1000000 } : {}) }).mon;
    }
    return m2.trait;
  };
  const mixed = (i) => ['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER'][i % 5];
  const cases = {
    brave: grow({ diff: mixed, hard: true }), proud: grow({ diff: mixed, crowd: true }), worrier: grow({ diff: mixed, bad: true }),
    clingy: grow({ diff: mixed, daily: true }), smart: grow({ diff: mixed, songs: true }), easygoing: grow({ diff: mixed, long: true }),
    stubborn: grow({ diff: 'NORMAL' }), serious: grow({ diff: (i) => ['EASY', 'NORMAL', 'HARD'][i % 3] }),
  };
  check('9つの性格は、それぞれの育て方で決まる', Object.entries(cases).every(([want, got]) => want === got), JSON.stringify(cases));
  // 2026-11-06 の10個
  const cases2 = {
    fiery: grow({ marathon: true }), cool: grow({ high: true }), fickle: grow({ diff: (i) => (i % 2 ? 'HARD' : 'EXPERT') }), mellow: grow({ easy: true }),
    hasty: grow({ short: true }), competitive: grow({ retry: true }), showoff: grow({ good: true }), shy: grow({ solo: true }),
    hardworker: grow({ same: true }), romantic: grow({ night: true }),
  };
  check('新しい10個の性格も、それぞれの育て方で決まる', Object.entries(cases2).every(([want, got]) => want === got), JSON.stringify(cases2));
  check('はじめの4つで決まっていた性格は、読み込むときに置き換える', ['steady', 'burst', 'stamina', 'artisan'].map((t) => b.normMon({ trait: t }).trait).join(',') === 'serious,jester,easygoing,smart');
  // 効き目
  const seqT = (seed) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
  const normalT = b.moods.find((m) => m.id === 'normal');
  const playAvg = (trait, extra = {}) => { const rand = seqT(11); let sum = 0; let miss = 0; for (let i = 0; i < 300; i += 1) { const r = b.play({ mon: { exp: 3000, trait, diffs: { MASTER: 30, EASY: 0 } }, songId: 's', diffId: 'MASTER', totalNotes: 330, maxScore: 1000000, durationMs: 100000, mood: normalT, rand, chartLevel: 26, ...extra }); sum += r.score; miss += r.judgments.MISS; } return { avg: sum / 300, miss: miss / 300 }; };
  check('勇敢は、難しい譜面で落ちにくい', playAvg('brave', { chartLevel: 47 }).avg > playAvg('serious', { chartLevel: 47 }).avg);
  check('心配性は、MISSが少ない', playAvg('worrier').miss < playAvg('serious').miss);
  check('プライドが高いは、人が多い部屋ほど上手', playAvg('proud', { humans: 5 }).avg > playAvg('proud', { humans: 1 }).avg);
  const stubEasy = (() => { const rand = seqT(5); let s1 = 0; for (let i = 0; i < 300; i += 1) s1 += b.play({ mon: { exp: 3000, trait: 'stubborn', diffs: {} }, songId: 's', diffId: 'MASTER', totalNotes: 330, maxScore: 1000000, durationMs: 100000, mood: normalT, rand, chartLevel: 26 }).score; return s1 / 300; })();
  check('頑固は、慣れていない難易度でかなり落ちる', stubEasy < playAvg('stubborn').avg - 30000, `${Math.round(stubEasy)}`);
  const clingyBad = (lastDay) => { let n = 0; for (let i = 0; i < 2000; i += 1) if (['bad', 'awful'].includes(b.mood(`c${i}`, d1, { trait: 'clingy', lastDay }).id)) n += 1; return n; };
  check('甘えん坊は、毎日呼ぶと不機嫌になりにくく、何日もあくと不機嫌になりやすい', clingyBad('2026-10-06') < 300 && clingyBad('2026-09-30') > 800, `${clingyBad('2026-10-06')} / ${clingyBad('2026-09-30')}`);

  const counts = {};
  for (let i = 0; i < 4000; i += 1) { const m = b.mood(`masu_${i}`, d1, null); counts[m.id] = (counts[m.id] || 0) + 1; }
  const near = (id, pct) => Math.abs(counts[id] / 4000 * 100 - pct) < 3;
  check('調子の出やすさは 10/25/35/20/10%', near('great', 10) && near('good', 25) && near('normal', 35) && near('bad', 20) && near('awful', 10), JSON.stringify(counts));
  check('調子は同じ子・同じ日なら何度見ても同じ', b.mood('masu_a', d1, null).id === b.mood('masu_a', d1, null).id);
  let kept = 0; let plain = 0;
  for (let i = 0; i < 4000; i += 1) {
    if (['bad', 'awful'].includes(b.mood(`m${i}`, d1, { lastDay: '2026-10-06' }).id)) kept += 1;
    if (['bad', 'awful'].includes(b.mood(`m${i}`, d1, null).id)) plain += 1;
  }
  check('前の日に一緒に遊ぶと、不機嫌が出にくい', kept < plain, `${kept} < ${plain}`);
  // 2026-12-22 総点検80番: 1曲遊んでも、その日の調子は朝4:00まで変わらない(昨日も遊んだ子・3日あいた子・甘えん坊・はじめての子・古い記録)
  {
    const live = (mon, round) => b.apply(mon, { round, songId: 'songA', diffId: 'HARD', durationMs: 120000, teamRank: 'A', dayKey: d1, lean: 'steady', nowMs: 2 }).mon;
    let changed = 0; let old = 0;
    for (const trait of ['', 'clingy']) for (const [lastDay, streakDays] of [['2026-10-06', 3], ['2026-09-30', 1], ['', 0]]) for (let i = 0; i < 400; i += 1) {
      const mon = { trait, lastDay, streakDays, exp: 10 }; const id = `d${i}`; const m0 = b.mood(id, d1, mon).id; const m1 = live(mon, 'x1'); const m2 = live(m1, 'x2');
      if (b.mood(id, d1, m1).id !== m0 || b.mood(id, d1, m2).id !== m0) changed += 1;
      if (lastDay === '2026-10-06') { const o = { ...m1 }; delete o.prevDay; if (b.mood(id, d1, o).id !== m0) old += 1; }
    }
    check('1曲・2曲遊んでも、その日の調子は変わらない', changed === 0, `変わった ${changed}`);
    check('前の版で今日遊んだ記録(prevDay が無い)でも、昨日も遊んだ子の調子は変わらない', old === 0, `変わった ${old}`);
    // 79番: 115曲を1回ずつ3周しても、どの曲も3回と数える
    let mon = {}; for (let r = 0; r < 3; r += 1) for (let i = 0; i < 115; i += 1) mon = b.apply(mon, { round: `r${r}-${i}`, songId: `song${i}`, diffId: 'HARD', durationMs: 120000, teamRank: 'A', dayKey: d1, lean: 'steady', nowMs: 2 }).mon;
    const counts3 = Object.values(b.normMon(mon).songs); check('115曲を3周すると、115曲とも3回と覚えている', counts3.length === 115 && counts3.every((n) => n === 3), `${counts3.length}曲`);
  }

  // 演奏の結果
  const seq = (seed) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
  const normal = b.moods.find((m) => m.id === 'normal');
  // 譜面は実際の曲の真ん中あたり(MASTER は Lv.26・1秒に3.3個)。chart で変えられる
  const run = (lvExp, diffId, max, plays, songPlays = 0, chart = {}) => {
    const lvOf = { EASY: 7, NORMAL: 9, HARD: 14, EXPERT: 19, MASTER: 26 }[diffId];
    const chartLevel = chart.level || lvOf;
    const notes = chart.notes || Math.round((1 + chartLevel / 10) * 100);
    const rand = seq(7); const scores = []; let fc = 0; let perfect = 0; let over = false;
    for (let i = 0; i < 400; i += 1) {
      const r = b.play({ mon: { exp: lvExp, diffs: { [diffId]: plays }, songs: { s: songPlays } }, songId: 's', diffId, totalNotes: notes, maxScore: max, durationMs: 100000, mood: normal, rand, chartLevel });
      if (r.score > max || r.score < 0) over = true;
      scores.push(r.score); if (r.fullCombo) fc += 1; if (r.score >= max) perfect += 1;
    }
    scores.sort((x, y) => x - y);
    return { over, fc, perfect, avg: scores.reduce((x, y) => x + y, 0) / scores.length, width: scores[379] - scores[20] };
  };
  const lv1 = run(0, 'EASY', 600000, 0);
  const lv50 = run(1e9, 'EASY', 600000, 40);
  const lv1m = run(0, 'MASTER', 1000000, 0);
  const lv50m = run(1e9, 'MASTER', 1000000, 40);
  const lv50mFav = run(1e9, 'MASTER', 1000000, 40, 30);
  check('スコアは0〜その難易度の満点に収まる', [lv1, lv50, lv1m, lv50m, lv50mFav].every((x) => !x.over));
  check('育つほどうまくなる(Lv.1 < Lv.50)', lv1.avg < lv50.avg, `${Math.round(lv1.avg)} < ${Math.round(lv50.avg)}`);
  // 育ちきると満点に近づいて差が小さくなるので、Lv.50(経験値1,800)で比べる
  const midFav = run(1764, 'MASTER', 1000000, 40, 30);
  const midNew = run(1764, 'MASTER', 1000000, 40, 0);
  check('遊んだ曲ほど得意(30回遊んだ曲 > 初めての曲)', midFav.avg > midNew.avg + 30000, `${Math.round(midFav.avg)} > ${Math.round(midNew.avg)}`);
  const lv50mFav50 = run(1e9, 'MASTER', 1000000, 40, 60);
  check('育ちきって得意な曲なら、MASTERでSに届き、たまに満点(上限は満点)', lv50mFav.avg >= 850000 && lv50mFav50.perfect > 0, `平均${Math.round(lv50mFav.avg)} 満点${lv50mFav50.perfect}/400`);
  const hardChart = run(1e9, 'MASTER', 1000000, 40, 0, { level: 47 });
  const easyChart = run(1e9, 'MASTER', 1000000, 40, 0, { level: 20 });
  check('譜面のLv.が高いほどスコアが落ちる(同じ MASTER でも Lv.20 > Lv.47)', easyChart.avg > hardChart.avg, `${Math.round(easyChart.avg)} > ${Math.round(hardChart.avg)}`);
  const midLv = 250; // 経験値250(Lv.15前後)
  const reach26 = run(midLv, 'MASTER', 1000000, 40, 0, { level: 26 });
  const reach47 = run(midLv, 'MASTER', 1000000, 40, 0, { level: 47 });
  check('育ちかけの相棒には、難しい譜面ほど差が大きい', (reach26.avg - reach47.avg) > (easyChart.avg - hardChart.avg), `${Math.round(reach26.avg - reach47.avg)} > ${Math.round(easyChart.avg - hardChart.avg)}`);
  const dense = run(1e9, 'MASTER', 1000000, 40, 0, { level: 26, notes: 560 });
  check('Lv.の割にノーツが詰まった譜面は、さらに少し落ちる', dense.avg < run(1e9, 'MASTER', 1000000, 40, 0, { level: 26 }).avg);
  check('育てはじめは満点もフルコンボも出ない', lv1.perfect === 0 && lv1m.perfect === 0 && lv1.fc === 0 && lv1m.fc === 0);
  check('うまくなるほどブレが小さい(Lv.1 の振れ幅 > Lv.50)', lv1m.width > lv50m.width, `${lv1m.width} > ${lv50m.width}`);
  const great = b.moods.find((m) => m.id === 'great');
  const awful = b.moods.find((m) => m.id === 'awful');
  const byMood = (mood) => { const rand = seq(3); let s = 0; for (let i = 0; i < 300; i += 1) s += b.play({ mon: { exp: 5000 }, songId: 's', diffId: 'HARD', totalNotes: 500, maxScore: 800000, mood, rand }).score; return s / 300; };
  check('調子が良い日ほどスコアが高い', byMood(great) > byMood(normal) && byMood(normal) > byMood(awful));

  const bases = [{ baseHp: 900, baseAtk: 100, baseDef: 60, baseGuts: 120 }, { baseHp: 300, baseAtk: 220, baseDef: 50, baseGuts: 100 }, { baseHp: 500, baseAtk: 100, baseDef: 250, baseGuts: 80 }, { baseHp: 300, baseAtk: 120, baseDef: 50, baseGuts: 180 }];
  check('種類の傾向は能力値でいちばん抜けたもの(ライフ→のんびり屋・ちから→勇敢・丈夫さ→真面目・ガッツ→ひょうきん)',
    bases.map((x) => b.lean(x, bases)).join(',') === 'easygoing,brave,serious,jester');
}

// A-控え 呼んだ1回ごとの控え(2026-10-09・ユーザー指示「1曲も始まらなければ返す」)
{
  const B = pure, day = '2026-10-09', next = '2026-10-10';
  const call = (id, extra = {}) => ({ id, masuId: 'm1', at: 1, load: 'L1', ...extra });
  const st = B.useFreeCall(B.norm(null), day, call('c1'));
  check('無料1回を使うのと同じ書き込みで、呼んだ1回の控えが残る', st && st.used === 1 && st.calls.length === 1 && st.calls[0].paid === 'free' && st.calls[0].started === false, JSON.stringify(st));
  const r1 = B.settle(st, 'c1', 'end', day);
  check('1曲も始まらないまま部屋を出たら、無料1回が返り、控えが消える', r1 && r1.refund === 'free' && r1.next.used === 0 && r1.next.calls.length === 0, JSON.stringify(r1));
  check('同じ控えを二度片づけても、二度は返らない', B.settle(r1.next, 'c1', 'end', day) === null);
  const st2 = B.markStarted(B.useFreeCall(B.norm(null), day, call('c2')), 'c2');
  const r2 = B.settle(st2, 'c2', 'end', day);
  check('1曲始まったあとに部屋を出ても返さない(使った扱い。控えは消える)', r2 && r2.refund === '' && r2.next.used === 1 && r2.next.calls.length === 0, JSON.stringify(r2));
  check('1曲始まった印は二度付けない', B.markStarted(st2, 'c2') === null);
  const r3 = B.settle(st2, 'c2', 'bump', day);
  check('人が来て席をゆずったときは、1曲始まっていてもいままでどおり返す', r3 && r3.refund === 'free' && r3.next.used === 0);
  const r4 = B.settle(B.useFreeCall(B.norm(null), day, call('c3')), 'c3', 'end', next);
  check('朝4:00をまたいだら、無料1回は返さない(無料回数はもう戻っているので増えすぎない)', r4 && r4.refund === '' && r4.next.calls.length === 0, JSON.stringify(r4));
  const r5 = B.settle(B.addCall(B.norm(null), { ...call('c4'), paid: 'ticket', day }), 'c4', 'end', day);
  check('セッション券で呼んだ子は、券を1枚返す(日付をまたいでも返す)', r5 && r5.refund === 'ticket' && r5.next.used === 0 && B.settle(B.addCall(B.norm(null), { ...call('c5'), paid: 'ticket', day }), 'c5', 'end', next).refund === 'ticket');
  let st6 = B.useFreeCall(B.norm(null), day, call('o1', { load: 'OLD' }));
  st6 = B.addCall(st6, { ...call('o2', { load: 'OLD' }), paid: 'ticket', day });
  st6 = B.markStarted(B.addCall(st6, { ...call('o3', { load: 'OLD' }), paid: 'ticket', day }), 'o3');
  st6 = B.useFreeCall(st6, day, call('n1', { load: 'NOW' }));
  const left = B.leftovers(st6, 'NOW', day);
  check('アプリを閉じて残った控えは、次に開いたとき、始まっていない子のぶんだけ返す(無料1回・券1枚)', left && left.free === 1 && left.tickets === 1 && left.next.used === 1, JSON.stringify(left));
  check('いま部屋にいる子(いまの起動)の控えは片づけない', left && left.next.calls.map((c) => c.id).join() === 'n1');
  check('残りを片づけたあとは、もう一度やっても何も返らない(二重に返らない)', left && B.leftovers(left.next, 'NOW', day) === null);
  const old = B.norm({ day, used: 2, mons: {} });
  check('控えの無い、いままでの保存もそのまま読める(回数は変わらない)', Array.isArray(old.calls) && old.calls.length === 0 && old.used === 2 && old.day === day);
  check('壊れた控えは捨てて読む', B.norm({ day, used: 1, calls: [null, 3, { id: 'x' }, { id: 'y', paid: 'ticket' }] }).calls.map((c) => c.id).join() === 'y');
  check('返したときの一言', B.refundText(1, 0) === '演奏しなかったので、無料1回を返しました' && B.refundText(0, 1) === '演奏しなかったので、セッション券1枚を返しました' && B.refundText(1, 2) === '演奏しなかったので、無料1回とセッション券2枚を返しました' && B.refundText(0, 0) === '');
}

// ===== B. 部屋の中の相棒 =====
const clock = {
  now: 1_800_000_000_000, seq: 0, timers: new Map(),
  set(fn, ms, repeat) { const id = ++this.seq; this.timers.set(id, { fn, at: this.now + Math.max(0, ms || 0), ms: Math.max(1, ms || 0), repeat }); return id; },
  clear(id) { this.timers.delete(id); },
  advance(ms) {
    const end = this.now + ms;
    for (;;) {
      let next = null;
      for (const [id, t] of this.timers) if (t.at <= end && (!next || t.at < next[1].at || (t.at === next[1].at && id < next[0]))) next = [id, t];
      if (!next) break;
      const [id, t] = next;
      this.now = Math.max(this.now, t.at);
      if (t.repeat) t.at += t.ms; else this.timers.delete(id);
      try { t.fn(); } catch (e) { console.log('NG: タイマーの中で例外', e && e.message); failed++; }
    }
    this.now = end;
  },
};
const hub = { sockets: new Set() };
class FakeSocket {
  constructor() {
    this.readyState = 0; this.topic = null; this.owner = FakeSocket.owner;
    hub.sockets.add(this);
    clock.set(() => { if (this.readyState === 0) { this.readyState = 1; this.onopen && this.onopen(); } }, 0, false);
  }
  deliver(msg) { if (this.readyState !== 1) return; const data = JSON.stringify(msg); clock.set(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0, false); }
  send(data) {
    if (this.readyState !== 1) throw new Error('closed');
    const m = JSON.parse(data);
    if (m.event === 'phx_join') { this.topic = m.topic; this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }); return; }
    if (m.event !== 'broadcast') return;
    for (const s of hub.sockets) if (s.topic === m.topic) s.deliver({ topic: m.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: m.payload.payload } });
  }
  close() { this.readyState = 3; hub.sockets.delete(this); }
}
const RANKS = [['M', 1000000], ['SS', 900000], ['S', 800000], ['A', 700000], ['B', 600000], ['C', 500000], ['D', 0]];
let seq = 0;
const makeClient = (name, { brain = true, talk = false } = {}) => {
  const tag = `${name}#${++seq}`;
  const sandbox = {
    console, Math, JSON, Object, Array, Number, String, Boolean, Promise, Set, Map, Error,
    Date: { now: () => clock.now },
    setTimeout: (fn, ms) => clock.set(fn, ms, false), clearTimeout: (id) => clock.clear(id),
    setInterval: (fn, ms) => clock.set(fn, ms, true), clearInterval: (id) => clock.clear(id),
    SUPABASE_URL: 'https://example.test', SUPABASE_KEY: 'test-key',
    WebSocket: class extends FakeSocket { constructor(url) { FakeSocket.owner = tag; super(url); } },
    storeGet: async (k, d) => d, storeSet: async () => {},
    rhythmRankForScore: (score) => (RANKS.find(([, min]) => score >= min) || ['D'])[0],
    rhythmBareScore: (score, from) => Math.max(0, (Number(score) || 0) - (Number(from && from.comboBonus) || 0)), // data/rhythm-mode.js と同じ(コンボボーナスを抜いた点)
    RHYTHM_LOOK_PRESETS: [{ id: 'LIGHT', values: {} }],
  };
  // おしゃべりの検査用: 乱数は 0〜0.14 の決まった並び(どの確率の関門も通り、IDは人ごとに別になる)
  if (talk) {
    let r = 1000 + seq * 77;
    sandbox.Math = Object.assign(Object.create(Math), { random: () => { r = (r * 9301 + 49297) % 233280; return 0.14 * (r / 233280); } });
  }
  vm.createContext(sandbox);
  vm.runInContext(`${TALK}\n${CONVO}\n${multiSource}\n;globalThis.__api={parse:rhythmBuddyConvoParse,M:RHYTHM_MULTI,team:rhythmMultiTeamResult,clean:rhythmMultiCleanMessage,scale:rhythmMultiRewardScale,total:rhythmMultiTotalScale};`, sandbox);
  const api = sandbox.__api;
  const starts = [];
  api.M.onStart((info) => starts.push(info));
  api.M.setCatalog(['songA', 'songB', 'songC'], { songA: 60000, songB: 90000, songC: 120000 });
  const plays = [];
  const refunds = [];
  const refundCalls = [];
  const startedCalls = [];
  const endedCalls = [];
  const talks = [];
  if (brain) {
    api.M.setCpuBrain({
      play: (req) => { plays.push(req); return { score: 650000, maxCombo: 300, judgments: { MARVELOUS: 300, EXCELLENT: 50, GREAT: 20, GOOD: 5, BAD: 2, MISS: 3 }, fast: 30, slow: 47 }; },
      pick: () => 'songC',
      refund: (masuId, callId) => { refunds.push(masuId); refundCalls.push(callId); },
      started: (masuId, callId) => startedCalls.push(callId),
      ended: (masuId, callId) => endedCalls.push(callId),
      // おしゃべり: 場面を「T:場面」の文にして返す(中身の選び方は rhythm-buddy-talk-check.js が見る)
      talk: (req) => { talks.push(req); return `T:${req.kind}`; },
      // 人の発言を読む(本物の読み取り)。曲の一覧は2曲だけの偽物
      understand: (req) => { const parsed = api.parse({ text: req.text, names: req.names, awaiting: req.awaiting, songs: [{ id: 'songA', name: 'テスト曲A' }, { id: 'songB', name: 'ビートB' }] }); return { ...parsed, songId: parsed.song ? parsed.song.id : '' }; },
    });
  }
  return { name, ...api, starts, plays, refunds, refundCalls, startedCalls, endedCalls, talks };
};
const view = (c) => c.M.view();
const phaseOf = (c) => (view(c) ? view(c).room.phase : '-');
const join = (c, code, mode, i = 0) => { c.M.join(code, { name: c.name, level: 40, icon: '', frame: '', diff: 'HARD' }, mode); clock.advance(10 + i); };
const MATE = { masuId: 'masu_1', name: 'モッチー', level: 12, baseId: 'mocchi', colors: ['red', 'custom:120:50:80'] };

// B-1 ひとり + 相棒で、フリーマッチが始まる
{
  const a = makeClient('A');
  join(a, 'BUDY', 'free');
  clock.advance(3000);
  check('部屋に入ったら相棒を呼べる', a.M.canSummon() === true);
  check('相棒を呼べる', a.M.summon(MATE) === true);
  check('同じマスモンは2体呼べない(別の子なら呼べる)', a.M.summon(MATE) === false && a.M.canSummon() === true);
  clock.advance(2500);
  const v = view(a);
  const cpu = v.members.find((m) => m.cpu);
  check('相棒はメンバーに並び、自分が部屋主のまま', v.members.length === 2 && cpu && v.hostId === v.selfId && v.myCpus.length === 1 && v.myCpus[0].id === cpu.id && v.myCpus[0].masuId === 'masu_1');
  clock.advance(16000);
  check('相棒と2人なら、フリーマッチは待ち時間のあと選曲へ進む', phaseOf(a) === 'select', phaseOf(a));
  clock.advance(1500);
  const cpuSel = view(a).members.find((m) => m.cpu);
  check('相棒は選曲の段に入るとすぐ得意な曲を選ぶ', cpuSel.pick === 'songC' && cpuSel.pickRound === view(a).room.round);
  a.M.pick('songA');
  clock.advance(5000);
  check('人の選んだ曲が優先される(相棒の曲は抽選に入らない)', view(a).room.songId === 'songA' && phaseOf(a) === 'ready', view(a).room.songId);
  a.M.ready();
  clock.advance(1500);
  check('相棒もすぐ準備完了になり、ライブが始まる', phaseOf(a) === 'playing');
  check('報酬の人数に呼んだマスモンも入る(人1+マスモン1 = 1.05倍)', a.starts.length === 1 && a.starts[0].count === 2 && a.starts[0].cpus === 1 && a.scale(a.starts[0].count, a.starts[0].cpus) === 1.05, JSON.stringify(a.starts[0]));
  a.M.reportResult(view(a).room.round, { score: 600000, maxCombo: 200, cleared: true, judgments: {} }, false, { diffId: 'HARD' });
  clock.advance(1500);
  const cpuRes = view(a).members.find((m) => m.cpu).res;
  check('自分の演奏が終わると、相棒の結果も出る(難易度は自分と同じ)', cpuRes && cpuRes.score === 650000 && cpuRes.diffId === 'HARD' && a.plays.length === 1 && a.plays[0].masuId === 'masu_1');
  check('相棒の演奏は1ライブにつき1回だけ作る', a.plays.length === 1);
  check('全員の結果がそろうと結果の段へ進む', phaseOf(a) === 'result');
  const t = a.team(view(a).members, view(a).room.round, view(a).room.participants, true);
  check('相棒もMVPを取れる(スコアがいちばん上なら)', t.mvpId === view(a).myCpus[0].id);
  a.M.leave();
}

// B-2 ほかの人の端末からの見え方・部屋主・抜けたとき
{
  const a = makeClient('A');
  const b = makeClient('B', { brain: false });
  join(a, 'PALS', 'private', 0);
  join(b, 'PALS', 'private', 1);
  clock.advance(3000);
  a.M.summon(MATE);
  clock.advance(2500);
  const seen = view(b).members.find((m) => m.cpu);
  check('ほかの人にも相棒が見え、CPUのしるし・種類・染色の色が届く', seen && seen.name === 'モッチー' && seen.mb === 'mocchi' && seen.mc.join('|') === 'red|custom:120:50:80', seen && JSON.stringify({ mb: seen.mb, mc: seen.mc }));
  check('相棒は部屋主にならない', view(b).hostId === view(a).selfId && view(b).members.length === 3);
  check('ほかの人も自分のマスモンを1体呼べる(1人1体)', b.M.canSummon() === true && b.M.summon({ ...MATE, masuId: 'masu_b', name: 'スエゾー' }) === true);
  clock.advance(2500);
  check('2体そろって並ぶ。人が先、呼んだマスモンはうしろ', view(a).members.length === 4 && view(a).members.map((m) => (m.cpu ? 'c' : 'h')).join('') === 'hhcc', view(a).members.map((m) => (m.cpu ? 'c' : 'h')).join(''));
  a.M.leave();
  clock.advance(1000);
  check('呼んだ人が抜けると、その人のマスモンもすぐいなくなる(ほかの人のマスモンは残る)', view(b).members.length === 2 && view(b).members.filter((m) => m.cpu).length === 1 && view(b).members.find((m) => m.cpu).name === 'スエゾー', view(b).members.map((m) => m.name).join(','));
  b.M.leave();
}

// B-3 呼んだ人がライブに出ないとき・やめたとき
{
  const a = makeClient('A');
  const b = makeClient('B');
  join(a, 'SOLO', 'private', 0);
  join(b, 'SOLO', 'private', 1);
  clock.advance(3000);
  b.M.summon(MATE);
  clock.advance(2500);
  a.M.confirmMembers();
  clock.advance(1500);
  a.M.pick('songB'); b.M.pick('songB');
  clock.advance(5000);
  a.M.ready(); b.M.ready();
  clock.advance(1500);
  check('3人(相棒入り)でライブが始まる', phaseOf(a) === 'playing' && a.starts.length === 1 && a.starts[0].count === 3);
  b.M.reportResult(view(b).room.round, null, true, { diffId: 'HARD', noPenalty: true });
  clock.advance(1500);
  // (A はまだ演奏中で、届いた知らせを溜めている。呼んだ B の端末で見る)
  const cpuRes = view(b).members.find((m) => m.cpu).res;
  check('呼んだ人がやめても、相棒の結果は部屋へ出す(育成は結果画面側で止める)', cpuRes && !cpuRes.quit && cpuRes.score === 650000);
  a.M.reportResult(view(a).room.round, { score: 500000, maxCombo: 100, cleared: true, judgments: {} }, false, { diffId: 'HARD' });
  clock.advance(1500);
  const seenByA = view(a).members.find((m) => m.cpu).res;
  check('ほかの人にも、演奏が終わったあとで相棒の結果が届く', seenByA && seenByA.score === 650000 && phaseOf(a) === 'result');
  a.M.leave(); b.M.leave();
}

// B-5 人が来たら、呼んだマスモンが席をゆずる(5人まで。人が優先)
{
  const cs = ['A', 'B', 'C', 'D'].map((n) => makeClient(n));
  cs.forEach((c, i) => join(c, 'FULL', 'private', i));
  clock.advance(3000);
  check('4人の部屋で、1人がマスモンを呼べる', cs[0].M.summon({ ...MATE, callId: 'call_bump' }) === true);
  clock.advance(2500);
  check('5人で満員になり、ほかの人はもう呼べない', view(cs[1]).members.length === 5 && cs[1].M.canSummon() === false);
  const e = makeClient('E');
  join(e, 'FULL', 'private', 9);
  clock.advance(4000);
  check('人が入ってくると、呼んだマスモンが席をゆずって帰る', view(e).full === false && view(cs[1]).members.length === 5 && !view(cs[1]).members.some((m) => m.cpu), view(cs[1]).members.map((m) => m.name).join(','));
  check('席をゆずったぶん、呼んだ人に回数・券が返る(1回だけ)', cs[0].refunds.length === 1 && cs[0].refunds[0] === 'masu_1', JSON.stringify(cs[0].refunds));
  check('席をゆずったあとは、呼んでいる子がいなくなる', cs[0].M.myBuddies().length === 0);
  check('席をゆずって返すときは、呼んだ1回の控えの id を渡す', cs[0].refundCalls.join() === 'call_bump');
  [...cs, e].forEach((c) => c.M.leave());
}

// B-14 1曲も始まらないまま部屋を出たら返す・1曲始まったら返さない(2026-10-09・ユーザー指示)
{
  const a = makeClient('A');
  join(a, 'BACK', 'free');
  clock.advance(3000);
  a.M.summon({ ...MATE, callId: 'call_1' });
  a.M.summon({ ...MATE, masuId: 'masu_2', callId: 'call_2' });
  clock.advance(2500);
  a.M.leave();
  check('1曲も始まらないまま部屋を出ると、呼んだ子それぞれの「部屋を出た」が控えの id つきで1回ずつ届く', a.endedCalls.join() === 'call_1,call_2' && a.startedCalls.length === 0, JSON.stringify({ e: a.endedCalls, s: a.startedCalls }));
  a.M.leave();
  check('もう一度抜けても、二度は届かない', a.endedCalls.length === 2);
}
{
  const a = makeClient('A');
  join(a, 'PLAY', 'free');
  clock.advance(3000);
  a.M.summon({ ...MATE, callId: 'call_p' });
  clock.advance(2500);
  clock.advance(17500);
  a.M.pick('songA');
  clock.advance(5000);
  a.M.ready();
  clock.advance(1500);
  check('ライブが始まると、呼んだ子の「1曲始まった」が控えの id つきで1回届く', phaseOf(a) === 'playing' && a.startedCalls.join() === 'call_p', JSON.stringify({ phase: phaseOf(a), s: a.startedCalls }));
  a.M.reportResult(view(a).room.round, { score: 600000, maxCombo: 200, cleared: true, judgments: {} }, false, { diffId: 'HARD' });
  clock.advance(1500);
  a.M.leave();
  check('そのあと部屋を出ても「部屋を出た」は届く(返すかどうかは控えの「始まった」の印で決まり、ここでは返らない)', a.endedCalls.join() === 'call_p' && a.startedCalls.length === 1);
}

// B-6 ひとりで何体も呼べる(空きがあるだけ)。報酬は人+50%、マスモンは+30%/+20%/+10%/+10%
{
  const a = makeClient('A');
  join(a, 'SOLO4', 'free');
  clock.advance(3000);
  const ok = ['m1', 'm2', 'm3', 'm4'].map((id) => a.M.summon({ ...MATE, masuId: id, name: id }));
  check('ひとりで4体まで呼べる(5人で満員)', ok.every(Boolean) && view(a).members.length === 5 && a.M.canSummon() === false && a.M.summon({ ...MATE, masuId: 'm5' }) === false);
  check('人数ボーナス: 人1+マスモン1〜4 は 1.05 / 1.1 / 1.15 / 1.2 倍', [1, 2, 3, 4].map((c) => a.scale(1 + c, c)).join(',') === '1.05,1.1,1.15,1.2', [1, 2, 3, 4].map((c) => a.scale(1 + c, c)).join(','));
  check('人数ボーナス: 人2+マスモン3 は 1.65 倍、人だけの5人は今までどおり3倍', a.scale(5, 3) === 1.65 && a.scale(5, 0) === 3 && a.scale(5) === 3);
  check('連続ボーナスも掛け合わせる', a.total(5, 11, 4) === 2.4, String(a.total(5, 11, 4)));
  clock.advance(16000);
  check('ひとりとマスモンだけでも選曲へ進む', phaseOf(a) === 'select');
  a.M.pick('songA'); clock.advance(5000); a.M.ready(); clock.advance(1500);
  check('4体ともライブに入り、報酬はマスモン4体ぶんで数える', a.starts.length === 1 && a.starts[0].count === 5 && a.starts[0].cpus === 4, JSON.stringify(a.starts[0]));
  a.M.reportResult(view(a).room.round, { score: 600000, maxCombo: 200, cleared: true, judgments: {} }, false, { diffId: 'HARD' });
  clock.advance(1500);
  check('自分の演奏が終わると、呼んだ4体それぞれの結果が出る', a.plays.length === 4 && view(a).members.filter((m) => m.cpu && m.res).length === 4 && phaseOf(a) === 'result');
  a.M.leave();
}

// B-7 人がひとりだけ(あとは呼んだマスモン)のあいだは、選曲の制限時間を進めない
{
  const a = makeClient('A');
  join(a, 'FREE1', 'free');
  clock.advance(3000);
  a.M.summon(MATE);
  clock.advance(18000);
  check('ひとりとマスモンで、選曲の段へ進む', phaseOf(a) === 'select', phaseOf(a));
  const r0 = view(a).room;
  check('選曲の段は、制限時間なし(deadline 0)', r0.deadline === 0 && r0.left === 0, JSON.stringify({ d: r0.deadline, l: r0.left }));
  clock.advance(120000);
  check('2分待っても、選曲の段のまま(おまかせにならず、勝手に抽選もされない)', phaseOf(a) === 'select' && view(a).members.find((m) => !m.cpu).pick === '', phaseOf(a));
  a.M.pick('songB');
  clock.advance(2500);
  check('自分が選べば、すぐ抽選されて準備の段へ進む', phaseOf(a) === 'ready' && view(a).room.songId === 'songB', `${phaseOf(a)} ${view(a).room.songId}`);
  a.M.leave();
}

// B-8 選曲の段のあいだに人が入ってきたら、そこから制限時間が始まる
{
  const a = makeClient('A');
  const b = makeClient('B', { brain: false });
  join(a, 'FREE2', 'private', 0);
  clock.advance(3000);
  a.M.summon(MATE);
  clock.advance(2500);
  a.M.confirmMembers();
  clock.advance(2500);
  check('ひとり+マスモンの選曲の段は、制限時間なし', phaseOf(a) === 'select' && view(a).room.deadline === 0);
  join(b, 'FREE2', 'private', 1);
  clock.advance(4500);
  check('人が入ると、制限時間が始まる(残り30秒以内)', view(a).room.deadline > 0 && view(a).room.left > 0 && view(a).room.left <= 30, JSON.stringify({ l: view(a).room.left }));
  clock.advance(40000);
  check('時間切れになると、ふつうに抽選へ進む(人が2人いるとき)', phaseOf(a) !== 'select', phaseOf(a));
  a.M.leave(); b.M.leave();
}

// B-9 呼んだマスモンのおしゃべり(部屋のチャットへ一言)
{
  const a = makeClient('A', { talk: true });
  join(a, 'TALK', 'free');
  clock.advance(3000);
  a.M.summon(MATE);
  clock.advance(4000);
  const cpuId = view(a).myCpus[0].id;
  const said = (c, text) => view(c).chat.filter((x) => x.text === text);
  check('呼ばれたときに話す(マスモンの名前で、チャットに出る)', said(a, 'T:join').length === 1 && said(a, 'T:join')[0].id === cpuId && said(a, 'T:join')[0].name === 'モッチー', JSON.stringify(view(a).chat.map((x) => x.text)));
  check('おしゃべりの頭には、マスモン・場面が渡る', a.talks[0] && a.talks[0].masuId === 'masu_1' && a.talks[0].kind === 'join');
  a.M.sendChat('マスモン入れて!');
  clock.advance(4000);
  check('「マスモン入れて!」に、呼んだマスモンが返事する(必ず)', said(a, 'T:replyCall').length === 1 && said(a, 'T:replyCall')[0].id === cpuId, JSON.stringify(view(a).chat.map((x) => x.text)));
  const before = a.talks.length;
  clock.advance(10000);
  check('マスモン自身の発言には返事しない(返し合いにならない)', a.talks.filter((t) => String(t.kind).startsWith('reply')).length === 1 && a.talks.length >= before);
  a.M.sendChat('おなかすいた');
  clock.advance(4000);
  check('当てはまらない発言には返事しない', a.talks.filter((t) => String(t.kind).startsWith('reply')).length === 1);
  // 曲が決まる・結果が出るときに話す
  clock.advance(16000);
  check('選曲の段へ進む', phaseOf(a) === 'select', phaseOf(a));
  clock.advance(3000);
  check('得意な曲を選んだときに話す', a.talks.some((t) => t.kind === 'pick' && t.songId === 'songC'));
  a.M.pick('songA'); clock.advance(5000);
  check('曲が決まった(準備の段に入った)ときに話す(曲の情報つき)', phaseOf(a) === 'ready' && a.talks.some((t) => t.kind === 'song' && t.songId === 'songA'), phaseOf(a));
  a.M.ready(); clock.advance(1500);
  a.M.reportResult(view(a).room.round, { score: 600000, maxCombo: 200, cleared: true, judgments: {} }, false, { diffId: 'HARD' });
  clock.advance(5000);
  const res = a.talks.filter((t) => t.kind === 'result');
  check('結果が出たときに話す(スコア・難易度・MVPかどうかつき)', res.length === 1 && res[0].score === 650000 && res[0].diffId === 'HARD' && res[0].mvp === true, JSON.stringify(res));
  check('同じ回の結果で2度は話さない', (clock.advance(10000), a.talks.filter((t) => t.kind === 'result').length === 1));
  a.M.leave();
}
// B-10 席をゆずるときに話す・しばらく静かだとひとりごと・おしゃべりの頭が無くても落ちない
{
  const cs = ['A', 'B', 'C', 'D'].map((n, i) => makeClient(n, { talk: i === 0 }));
  cs.forEach((c, i) => join(c, 'TALK2', 'private', i));
  clock.advance(3000);
  cs[0].M.summon(MATE);
  clock.advance(4000);
  const e = makeClient('E', { brain: false });
  join(e, 'TALK2', 'private', 9);
  clock.advance(4000);
  const bumped = cs[1].M.view().chat.filter((x) => x.text === 'T:bump');
  check('人が来て席をゆずるとき、帰る前に一言話す(ほかの人にも届く)', bumped.length === 1 && bumped[0].name === 'モッチー', JSON.stringify(view(cs[1]).chat.map((x) => x.text)));
  check('席をゆずったあと、そのマスモンは話さない', (clock.advance(30000), cs[0].talks.filter((t) => t.kind === 'idle' || t.kind === 'qHow' || t.kind === 'qFav').length === 0));
  [...cs, e].forEach((c) => c.M.leave());
  const q = makeClient('Q', { talk: true });
  join(q, 'TALK3', 'free');
  clock.advance(3000);
  q.M.summon(MATE);
  clock.advance(60000);
  check('待ち合わせがしばらく静かだと、ひとりごとを言うか、話しかけてくる', q.talks.some((t) => t.kind === 'idle' || t.kind === 'qHow' || t.kind === 'qFav'), JSON.stringify(q.talks.map((t) => t.kind)));
  q.M.leave();
  const mute = makeClient('M', { brain: false });
  join(mute, 'TALK4', 'free');
  clock.advance(3000);
  check('おしゃべりの頭が無くても、呼べて落ちない', (mute.M.summon(MATE), clock.advance(30000), true));
  mute.M.leave();
}

// B-11 会話(発言を読んで返す・名前で呼ぶ・みんな・聞き返しと答え・マスモンどうし)
{
  const a = makeClient('A', { talk: true });
  join(a, 'CONV', 'free');
  clock.advance(3000);
  a.M.summon(MATE);
  a.M.summon({ ...MATE, masuId: 'masu_2', name: 'ハム' });
  clock.advance(5000);
  const ids = view(a).myCpus.map((c) => c.id);
  const chatOf = (id) => view(a).chat.filter((x) => x.id === id).map((x) => x.text);
  const kinds = () => a.talks.map((t) => t.kind);
  const say = (text, ms = 6000) => { a.M.sendChat(text); clock.advance(ms); };
  const lastTalks = (from) => a.talks.slice(from);
  let n = a.talks.length;
  say('モッチー、調子どう?');
  const t1 = lastTalks(n);
  check('名前を呼ばれたマスモンだけが返す(調子の質問)', t1.some((t) => t.masuId === 'masu_1' && t.kind === 'howMe') && !t1.some((t) => t.masuId === 'masu_2' && t.kind === 'howMe'), JSON.stringify(t1.map((t) => `${t.masuId}:${t.kind}`)));
  check('返事の言葉に、話しかけた人の名前が渡る', t1.some((t) => t.who === 'A'), JSON.stringify(t1.map((t) => t.who)));
  check('質問には、聞き返すことがある(調子を聞き返す)', t1.some((t) => t.kind === 'qHow' && t.masuId === 'masu_1'), JSON.stringify(t1.map((t) => t.kind)));
  n = a.talks.length;
  say('元気だよ');
  const t2 = lastTalks(n);
  check('聞き返しへの答え(元気)を、答えとして読んで返す(同じマスモンが、「いい」のほうで)', t2.some((t) => t.masuId === 'masu_1' && t.kind === 'howGood'), JSON.stringify(t2.map((t) => `${t.masuId}:${t.kind}`)));
  n = a.talks.length;
  say('みんなありがとう!');
  const t3 = lastTalks(n);
  check('「みんな」と呼びかけると、いるマスモン全員が返す', t3.filter((t) => t.kind === 'replyThanks').map((t) => t.masuId).sort().join() === 'masu_1,masu_2', JSON.stringify(t3.map((t) => `${t.masuId}:${t.kind}`)));
  n = a.talks.length;
  say('ハム、レベルいくつ?');
  const t4 = lastTalks(n);
  check('名前を呼んでレベルを聞くと、その子が答える', t4.some((t) => t.masuId === 'masu_2' && t.kind === 'lvAsk') && !t4.some((t) => t.masuId === 'masu_1' && t.kind === 'lvAsk'), JSON.stringify(t4.map((t) => `${t.masuId}:${t.kind}`)));
  n = a.talks.length;
  say('テスト曲Aが好き');
  const t5 = lastTalks(n);
  check('曲名を言われると、その曲の話になる(曲の情報つき)', t5.some((t) => t.kind === 'songTalk' && t.songId === 'songA'), JSON.stringify(t5.map((t) => `${t.kind}:${t.songId}`)));
  n = a.talks.length;
  say('マスモン入れて!');
  check('「マスモン入れて!」には、いまも返す', lastTalks(n).some((t) => t.kind === 'replyCall'));
  n = a.talks.length;
  say('ええと');
  check('当てはまらない発言には返さない', lastTalks(n).length === 0, JSON.stringify(lastTalks(n)));
  const before = a.talks.length;
  clock.advance(60000);
  check('マスモンどうしの発言で、会話が止まらなくならない(返し合いの連鎖にならない)', a.talks.length - before < 12, String(a.talks.length - before));
  a.M.leave();
}
// B-11b マスモンどうし(呼びかけの無い発言には1体だけが返し、もう1体が話に加わる)
{
  const a = makeClient('A', { talk: true });
  join(a, 'CONV3', 'free');
  clock.advance(3000);
  a.M.summon(MATE);
  a.M.summon({ ...MATE, masuId: 'masu_2', name: 'ハム' });
  clock.advance(5000);
  const n = a.talks.length;
  a.M.sendChat('ナイス!');
  clock.advance(8000);
  const t = a.talks.slice(n);
  check('呼びかけの無い発言には1体だけが返し、もう1体が話に加わる(マスモンどうし)', t.filter((x) => x.kind === 'replyNice').length === 1 && t.some((x) => x.kind === 'banter' && x.mate), JSON.stringify(t.map((x) => `${x.masuId}:${x.kind}:${x.mate || ''}`)));
  a.M.leave();
}
// B-11c 会話の記憶(さっきの話)・質問がふたつ・Lv.UPのお祝い
{
  const a = makeClient('A', { talk: true });
  join(a, 'CONV4', 'free');
  clock.advance(3000);
  a.M.summon(MATE);
  clock.advance(5000);
  const say = (text, ms = 6000) => { a.M.sendChat(text); clock.advance(ms); };
  let n = a.talks.length;
  say('モッチー、さっきの話は?');
  check('まだ何も話していないとき「さっきの話」には、話していないと答える', a.talks.slice(n).some((t) => t.kind === 'recallNone'), JSON.stringify(a.talks.slice(n).map((t) => t.kind)));
  say('モッチー、調子どう?');
  say('元気だよ');
  n = a.talks.length;
  say('モッチー、さっきの話は?');
  const r = a.talks.slice(n).find((t) => t.kind === 'recall');
  check('「さっきの話は?」には、ひとつ前の話題(調子)を覚えていて答える', !!r && r.topicKind === 'howMe', JSON.stringify(a.talks.slice(n).map((t) => `${t.kind}:${t.topicKind}`)));
  say('テスト曲Aが好き');
  n = a.talks.length;
  say('モッチー、さっきの話は?');
  const r2 = a.talks.slice(n).find((t) => t.kind === 'recall');
  check('曲の話をしたあとは、その曲を覚えている', !!r2 && r2.topicSongId === 'songA', JSON.stringify(a.talks.slice(n).map((t) => `${t.kind}:${t.topicSongId}`)));
  n = a.talks.length;
  say('モッチー、レベルいくつ?あと何点だった?');
  const t3 = a.talks.slice(n).map((t) => t.kind);
  check('質問がふたつ入った発言には、続けて両方に答える(レベル+スコア)', t3.includes('lvAsk') && t3.includes('scoreAsk') && !t3.includes('qHow'), JSON.stringify(t3));
  n = a.talks.length;
  say('アリガトウ');
  check('カタカナの「アリガトウ」にも返す', a.talks.slice(n).some((t) => t.kind === 'replyThanks'));
  n = a.talks.length;
  a.M.noteBuddyGrowth('masu_1', { levelUp: 1, traitNew: 'brave' });
  clock.advance(8000);
  const g = a.talks.slice(n).map((t) => t.kind);
  check('ビートLvが上がった・性格が決まったとき、本人がお祝いを言う', g.includes('lvUp') && g.includes('traitNew'), JSON.stringify(g));
  n = a.talks.length;
  a.M.noteBuddyGrowth('masu_zzz', { levelUp: 1 });
  clock.advance(5000);
  check('呼んでいないマスモンの育ちには、何も言わない', a.talks.length === n);
  a.M.leave();
}
// B-13 部屋のほかの人への反応(入室・退室・選曲・結果)と、名前での呼びかけ
{
  const a = makeClient('A', { talk: true });
  join(a, 'REACT', 'private', 0);
  clock.advance(3000);
  a.M.summon(MATE);
  clock.advance(5000);
  check('呼ばれたとき、呼んだ人の名前を渡して話す(名前で呼びかけられる)', a.talks.some((t) => t.kind === 'join' && t.who === 'A'), JSON.stringify(a.talks.map((t) => `${t.kind}:${t.who || ''}`)));
  const b = makeClient('B', { brain: false });
  const n0 = a.talks.length;
  join(b, 'REACT', 'private', 1);
  clock.advance(6000);
  const welcomes = a.talks.slice(n0).filter((t) => t.kind === 'welcome');
  check('ほかの人が入ってくると、名前を呼んであいさつする', welcomes.length === 1 && welcomes[0].who === 'B', JSON.stringify(a.talks.slice(n0).map((t) => `${t.kind}:${t.who || ''}`)));
  a.M.confirmMembers();
  clock.advance(2500);
  check('選曲の段へ進む', phaseOf(a) === 'select', phaseOf(a));
  const n1 = a.talks.length;
  b.M.pick('songB');
  clock.advance(4000);
  const picks = a.talks.slice(n1).filter((t) => t.kind === 'reactPick');
  check('ほかの人が曲を選ぶと、その人の名前と曲で反応する', picks.length === 1 && picks[0].who === 'B' && picks[0].songId === 'songB', JSON.stringify(a.talks.slice(n1).map((t) => `${t.kind}:${t.who || ''}:${t.songId || ''}`)));
  a.M.pick('songB');
  clock.advance(5000);
  check('みんなが選ぶと準備の段へ', phaseOf(a) === 'ready', phaseOf(a));
  a.M.ready(); b.M.ready();
  clock.advance(3000);
  check('ライブが始まる', phaseOf(a) === 'playing' && a.starts.length === 1, phaseOf(a));
  b.M.reportResult(view(b).room.round, { score: 990000, maxCombo: 300, cleared: true, judgments: {}, fc: 1 }, false, { diffId: 'HARD' });
  a.M.reportResult(view(a).room.round, { score: 500000, maxCombo: 100, cleared: true, judgments: {} }, false, { diffId: 'HARD' });
  const n2 = a.talks.length;
  clock.advance(8000);
  const reacts = a.talks.slice(n2).filter((t) => t.kind === 'reactResult');
  check('人の結果に反応する(最大2人まで)', reacts.length >= 1 && reacts.length <= 2, JSON.stringify(a.talks.slice(n2).map((t) => `${t.kind}:${t.who || ''}`)));
  const forB = reacts.find((t) => t.who === 'B');
  check('MVPの人が先に反応される(スコア・難易度・MVPかどうか・フルコンの印つき)', !!forB && forB.score === 990000 && forB.diffId === 'HARD' && forB.mvp === true, JSON.stringify(reacts));
  check('自分の結果にも、自分の名前で反応する(話しかける相手の名前が渡る)', a.talks.slice(n2).some((t) => t.kind === 'result' && t.who === 'A'));
  const n3 = a.talks.length;
  b.M.leave();
  clock.advance(12000);
  const byes = a.talks.slice(n3).filter((t) => t.kind === 'farewell');
  check('ほかの人が出ていくと、その人の名前でお別れを言う', byes.length === 1 && byes[0].who === 'B', JSON.stringify(a.talks.slice(n3).map((t) => `${t.kind}:${t.who || ''}`)));
  const n4 = a.talks.length;
  clock.advance(6000);
  check('同じ人に、あいさつし直さない', !a.talks.slice(n4).some((t) => t.kind === 'welcome' || t.kind === 'farewell'));
  a.M.leave();
}
// B-13b 途中でやめた人にも反応する
{
  const a = makeClient('A', { talk: true });
  const b = makeClient('B', { brain: false });
  join(a, 'REACT2', 'private', 0);
  join(b, 'REACT2', 'private', 1);
  clock.advance(3000);
  a.M.summon(MATE);
  clock.advance(3000);
  a.M.confirmMembers(); clock.advance(2500);
  a.M.pick('songA'); b.M.pick('songA'); clock.advance(5000);
  a.M.ready(); b.M.ready(); clock.advance(3000);
  b.M.reportResult(view(b).room.round, null, true, { diffId: 'HARD', noPenalty: true });
  a.M.reportResult(view(a).room.round, { score: 800000, maxCombo: 100, cleared: true, judgments: {} }, false, { diffId: 'HARD' });
  const n = a.talks.length;
  clock.advance(8000);
  const quit = a.talks.slice(n).find((t) => t.kind === 'reactResult' && t.who === 'B');
  check('途中でやめた人には、やめたことを伝えて反応する(quit の印つき)', !!quit && quit.quit === true, JSON.stringify(a.talks.slice(n).map((t) => `${t.kind}:${t.who || ''}:${t.quit}`)));
  a.M.leave(); b.M.leave();
}

// B-12 古い端末のおしゃべりの頭(understand が無い)でも、これまでの返事はする
{
  const a = makeClient('A', { talk: true });
  join(a, 'CONV2', 'free');
  clock.advance(3000);
  a.M.setCpuBrain({ talk: (req) => `T:${req.kind}`, play: () => ({ score: 600000, maxCombo: 1, judgments: {} }), pick: () => 'songC', refund: () => {} });
  a.M.summon(MATE);
  clock.advance(5000);
  a.M.sendChat('ありがとう!');
  clock.advance(5000);
  check('understand が無い頭でも、これまでのキーワードで返事する', view(a).chat.some((x) => x.text === 'T:replyThanks'), JSON.stringify(view(a).chat.map((x) => x.text)));
  a.M.leave();
}

// B-4 古い端末との行き来(相棒の項目が無い知らせ)
{
  const c = makeClient('x');
  const plain = c.clean({ t: 'hb', id: 'p1', name: 'ふつうの人' });
  check('相棒の項目が無い知らせは、ふつうの人として読む', plain && plain.cpu === false && plain.mb === undefined);
  const evil = c.clean({ t: 'hb', id: 'c1', cpu: 1, mb: '../x<script>', mc: ['<b>', 'a'.repeat(99), 1, null] });
  const why = c.clean({ t: 'hb', id: 'c2', cpu: 1, pw: 'hard<b>' });
  check('選んだ理由のコードは小文字の英字だけ通る(相棒の知らせのみ)', why.pw === 'hardb' && c.clean({ t: 'hb', id: 'p2', pw: 'hard' }).pw === undefined);
  check('相棒の種類と色は、決まった文字だけを通す', evil && evil.mb === 'xscript' && evil.mc.every((x) => /^[A-Za-z0-9_#:@.-]*$/.test(x) && x.length <= 24));
  // 2026-10-19 剣士モッチーの相棒が赤一色に見えた。濃さ(@NN)を消していたのと、染めていない部位を詰めて色が前の部位へずれていた
  const dyed = c.clean({ t: 'hb', id: 'c3', cpu: 1, mb: 'KenshiMocchi', mc: [null, 'red@60', '', 'custom:200:70:55@40', 'blue'] });
  check('相棒の色は、濃さ(@NN)を残し、染めていない部位も同じ位置に空で残す', dyed && JSON.stringify(dyed.mc) === JSON.stringify(['', 'red@60', '', 'custom:200:70:55@40', 'blue']), JSON.stringify(dyed && dyed.mc));
  const multiSrc = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/77-screen-rhythm-multi.jsx'), 'utf8');
  check('相棒の絵は、色を詰めずに部位の順のまま渡す', /masuColors=\{Array\.isArray\(m\.mc\) \? m\.mc\.map\(\(c\) => c \|\| null\)/.test(multiSrc) && !/m\.mc\.filter\(Boolean\)/.test(multiSrc));
}

console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);
