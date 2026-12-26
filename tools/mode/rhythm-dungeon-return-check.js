#!/usr/bin/env node
// 無限回廊の続きの決まり(2026-12-26 社長 r1226-045)と、潜り始めの回数の保存を確かめる。
//   node tools/mode/rhythm-dungeon-return-check.js
// 計算(39-rhythm-dungeon.jsx)と、保存の窓口(80-screen-rhythm-dungeon.jsx の RHYTHM_DUNGEON_STORE)だけを取り出し、メモリの保存で動かす。
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const src = read('monster-hero/src/parts/39-rhythm-dungeon.jsx'), screen = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
const cut = (t, h, e) => { const i = t.indexOf(h), j = t.indexOf(e, i); return i >= 0 && j > i ? t.slice(i, j + e.length) : ''; };
const parts = [cut(screen, 'const rhythmDungeonCloseRun = (st, run0) => {', '\n};'), cut(screen, 'const RHYTHM_DUNGEON_STORE = (() => {', '\n})();'), cut(screen, 'const rhythmDungeonFinishFloor = async', '\n};')];
ok('保存の窓口を取り出せる', parts.every(Boolean));
const script = new vm.Script(`${src}\n${parts.join('\n')}\nthis.S=RHYTHM_DUNGEON_STORE;this.finish=rhythmDungeonFinishFloor;this.g=(n)=>eval(n);`);
// 1つの端末の保存(disk)を読む画面を1つ作る(開き直し = もう1つ作る)
const open = (disk, sent = []) => {
  const c = { Math, Date, Number, JSON, Object, Array, Set, String, Promise, console,
    storeGet: async (k, d) => (k in disk ? JSON.parse(disk[k]) : d), storeSet: async (k, v) => { disk[k] = JSON.stringify(v); return true; },
    addRhythmEventPoints: async (n) => { disk.points = JSON.stringify((disk.points ? JSON.parse(disk.points) : 0) + n); }, rhythmBuddyDayKey: () => 'd1' };
  vm.createContext(c); script.runInContext(c); c.S.setSubmitter(async (s) => { sent.push(s.last); }); return c;
};
const next = (floor) => ({ songId: 'a', owner: `a${floor}`, diffId: 'HARD', level: 9, boss: false });
const seed = (g, course, floor, extra = {}) => ({ ...g('rhythmDungeonNewRun')(course, Date.now() - floor, 'd1', true), floor, cleared: floor - 1, played: floor - 1, score: 5000, points: 40 * (floor - 1), life: 700, next: next(floor), ...extra });
const screenOpen = async (t) => { await t.S.load(); await t.S.settlePlay(); await t.S.update(() => null); return t.S.get(); }; // 画面を開いた時と同じ順
const songStart = (t) => t.S.update((s) => { const r = t.g('rhythmDungeonPlayBegan')(s.run); return r === s.run ? null : { run: r }; });

(async () => {
  const RUN = 'mh_rhythm_dungeon_run_v1', DAILY = 'mh_rhythm_dungeon_daily_v1';
  {
    const disk = {}, sent = []; let t = open(disk, sent);
    disk[RUN] = JSON.stringify(seed(t.g, 'endless', 6)); // 前からある保存(数えていない)
    let s = await screenOpen(t);
    ok('前からある保存は0回から数える', s.run.floor === 6 && t.g('rhythmDungeonBackCount')(s.run) === 0 && !s.run.play);
    t = open(disk, sent); s = await screenOpen(t);
    ok('曲が鳴り始める前に開き直しても数えない', !!s.run.next && t.g('rhythmDungeonBackCount')(s.run) === 0);
    await songStart(t); await songStart(t);
    t = open(disk, sent); s = await screenOpen(t);
    ok('1回目は演奏の前へ戻る(階・ライフ・曲はそのまま)', !!s.run && s.run.floor === 6 && s.run.life === 700 && s.run.next.owner === 'a6' && t.g('rhythmDungeonBackCount')(s.run) === 1);
    await t.S.load(); await t.S.settlePlay(); await t.S.settlePlay();
    ok('画面を開き直しただけでは増えない', t.g('rhythmDungeonBackCount')(t.S.get().run) === 1);
    await songStart(t); t = open(disk, sent); s = await screenOpen(t);
    const best = JSON.parse(disk.mh_rhythm_dungeon_best_v1).endless;
    ok('2回目はその階が失敗になる(力尽きた時と同じ・それまでの深さと点とごほうびは残る)', !s.run && s.last.down === true && s.last.closedOut === true && s.last.cleared === 5 && s.last.points === 200 && s.last.score === 5000 && best.depth === 5 && best.score === 5000 && best.runs === 1, JSON.stringify(best));
    await new Promise((r) => setTimeout(r, 5));
    ok('失敗になった回も、いつもと同じに1回だけ送る', sent.length === 1 && JSON.parse(disk[RUN]) === null);
    const same = t.g('rhythmDungeonAfterFloor')(seed(t.g, 'endless', 6), { cleared: false, score: 0 }, 0, next(6)).state;
    ok('失敗の計算は力尽きた時と同じ', same.life === s.last.life && same.floor === s.last.floor && same.played === s.last.played && same.floors.length === s.last.floors.length);
  }
  {
    const disk = {}; let t = open(disk); disk[RUN] = JSON.stringify(seed(t.g, 'endless', 6));
    await screenOpen(t); await songStart(t); t = open(disk); await screenOpen(t); await songStart(t);
    await t.finish({ score: 1000, maxCombo: 1, cleared: true, dungeonEndLife: 600, judgments: {} });
    ok('階を越えたら、次の階はまた0回から', t.S.get().run.floor === 7 && t.g('rhythmDungeonBackCount')(t.S.get().run) === 0);
    await t.S.update((s) => ({ run: { ...s.run, picksLeft: 0, offer: [], found: null, next: next(7) } })); await songStart(t);
    t = open(disk); const s = await screenOpen(t);
    ok('次の階でも1回は戻れる', !!s.run && s.run.floor === 7 && t.g('rhythmDungeonBackCount')(s.run) === 1);
  }
  {
    const disk = {}; let t = open(disk); disk[RUN] = JSON.stringify(seed(t.g, 'middle', 2, { total: 3 }));
    for (let i = 0; i < 3; i++) { await screenOpen(t); await songStart(t); t = open(disk); }
    const s = await screenOpen(t);
    ok('無限のほかの難易度は今までどおり(数えない)', !!s.run && s.run.floor === 2 && !s.run.play);
    const N = (play) => t.g('rhythmDungeonNormalizeRun')({ ...seed(t.g, 'endless', 6), play }, 'd1');
    ok('壊れた印は捨てて0回から', [null, 5, 'x', [], {}, { floor: 5, back: 1, on: true }].every((p) => !N(p).play) && N({ floor: 6, back: 'x', on: 1 }).play.back === 0 && N({ floor: 6, back: 99, on: true }).play.back === 1);
  }
  {
    // 今日の回数: 潜りに残した数とそろう
    const disk = {}; let t = open(disk); const D = (c, day = 'd1') => ({ day, counts: { beginner: 0, middle: 0, upper: 0, hell: 0, endless: 0, ...c } });
    disk[RUN] = JSON.stringify(seed(t.g, 'middle', 1, { total: 3, useNo: 2 })); disk[DAILY] = JSON.stringify(D({ middle: 1, beginner: 3 }));
    await screenOpen(t); const c = JSON.parse(disk[DAILY]).counts;
    ok('今日の回数を、潜りに残した数にそろえる(ほかの難易度は変えない)', c.middle === 2 && c.beginner === 3, JSON.stringify(c));
    const f = t.g('rhythmDungeonDailyWithRun'); const d = D({ middle: 2 });
    ok('そろっていれば何も変えない・印の無い前の保存もそのまま・別の日には足さない', f(d, { course: 'middle', useNo: 2, day: 'd1' }) === d && f(d, { course: 'middle', day: 'd1' }) === d && f(d, null) === d && f(d, { course: 'middle', useNo: 3, day: 'd0' }) === d);
    ok('潜り始めは、保存を読み直してから回数を使う', /useNo: used\.counts\[course\] \}, daily: used, last: null \};\n    \}, true\);/.test(screen) && /if \(s\.run\) return null; \/\/ もう潜っている/.test(screen) && /if \(fresh\) loaded = false;/.test(screen));
    const b = {}; const A = open(b), B = open(b); await A.S.load(); await B.S.load();
    const go = (x) => x.S.update((s) => (s.run || x.g('rhythmDungeonLeft')(s.daily, 'endless') <= 0 ? null : { run: seed(x.g, 'endless', 1, { useNo: 1 }), daily: x.g('rhythmDungeonUseOne')(s.daily, 'endless') }), true);
    await go(A); await A.S.update((s) => ({ run: null })); await go(B);
    ok('読み直すので、使い終わった回数はどの画面でも使えない', !B.S.get().run && JSON.parse(b[DAILY]).counts.endless === 1);
    ok('潜りの保存も、ほかの画面で進んだ時の見張りに入っている', /watchOtherTabKey\(RHYTHM_DUNGEON_RUN_KEY\)/.test(screen) && (read('monster-hero/src/parts/25-storage.jsx').match(/otherTabWatched\(\)\.(includes|some)/g) || []).length === 2);
  }
  {
    const play = read('monster-hero/src/parts/30-rhythm-play.jsx');
    ok('印は曲が鳴り始めた所でだけ付ける', (play.match(/onSongStart/g) || []).length === 2 && /void dungeonRef\.current\.onSongStart\(\);\nrhythmSongPlaySignal\(true,song\.songId\);/.test(play));
    const app = read('monster-hero/src/parts/60-app.jsx'), at = app.indexOf('const dungeonFloorDone='), wait = app.indexOf('await dungeonFloorDone;');
    ok('階の結果は、ほかの記録や周回のごほうびより先に保存する(1回だけ)', at > 0 && wait > at && at < app.indexOf("if(rhythmPlay.from==='quest'){", at) && !app.slice(app.lastIndexOf('onComplete={async(result,merged)=>{', at), at).includes("autoRepeatStartingRef.current=false") && (app.match(/rhythmDungeonFinishFloor\(result\)/g) || []).length === 1);
    ok('戻った画面と失敗の画面に、決まりを必ず出す', screen.includes('<b>この階で戻れるのは1回だけ</b>') && /last\.closedOut \? '演奏の途中で2回閉じたので/.test(screen));
  }
  console.log(ng ? `NG ${ng} 件` : '全部 OK'); process.exit(ng ? 1 : 0);
})();
