// ── ビートクエスト: 遊んだ分の「遠征 ◯周ぶん」(社長 12/25・r1223-588 / 601 / 629 / 630) ──
// 物語の1話・クエストバトルの1周・修行の場・今週のボスを勝って終えた時に、下の表の決まった量を1回だけ渡す。ビートラッシュは本物の曲なので、曲と同じ量(60-app.jsx の rhythmPlayLoopsFor)。
// 演奏の上手さや長さでは変わらない(勝てば誰でも同じ)。負けた・途中でやめた時は渡さない。オートで打った番があれば、その割合だけ減る(全部オートは 0)。
// 保存は遠征の今の入口だけを使う(新しいキーは作らない)。戦いの中の playN・autoN・tripDone・trip は端末に残らない
// 量の土台は、成績80%で遊んだ時の演奏の長さ(1分3周)を、話が進むほど減らない並びに整えた物。表: docs/progress/beat-quest-trip-2026-12-25/README.md
const BEAT_QUEST_TRIP_TABLE = Object.freeze({
  story: Object.freeze([2, 2, 2, 2, 3, 3, 3, 3, 3, 4]), // 第1〜10話。その先の話は第10話と同じ
  lap: Object.freeze([3, 3, 3, 3, 4, 4, 4, 4, 4, 5]),   // クエストバトルの1周(手下3戦とボス)
  train: 2, trainFirst: 1,                              // 修行の場は主と1戦。いちばん短い、初めの場所だけ 1
  weekly: 6,                                            // 今週のボスは手下2戦と4ターン
  replay: 1,                                            // 山場だけの再戦(1戦)
});
const BEAT_QUEST_TRIP_ART = 'images/home-refresh/home/gift.webp'; // 遠征の画面の荷物と同じ絵
const beatQuestTripBase = (run) => {
  if (!run) return 0; const T = BEAT_QUEST_TRIP_TABLE;
  if (run.mugen) return T.replay; // 無限回廊は1階ずつ(1戦)
  if (run.train) return run.train === 'c1_gate' ? T.trainFirst : T.train;
  if (run.replayPlan) return T.replay;
  const row = run.lap ? T.lap : T.story, no = Number(run.story);
  if (Number.isInteger(no) && no > 0) return row[Math.min(no, row.length) - 1];
  return run.cond ? T.weekly : 0;
};
// playN … 手で演奏した番 / autoN … オートで打った番
const beatQuestTripLoops = (run) => { const p = Number(run && run.playN) || 0, a = Number(run && run.autoN) || 0; return p > 0 ? Math.round(beatQuestTripBase(run) * p / (p + a)) : 0; };
// 1番の演奏の長さ(その技の区間)。0 なら譜面が無い番
const beatQuestPlayMs = (chart) => { const s = chart && chart.section, n = s ? Number(s.endMs) - Number(s.startMs) : 0; return Number.isFinite(n) && n > 0 ? Math.round(n) : 0; };
// give … 周を遠征へ入れて、入った周を返す / song … 曲1つぶんを入れる。どちらも 60-app.jsx が入れる。遠征が切の時は 0
const BEAT_QUEST_TRIP = { give: null, song: null };
const beatQuestTripCount = (b, k) => (b && beatQuestTripBase(b.run) ? { ...b, run: { ...b.run, [k]: (Number(b.run[k]) || 0) + 1 } } : b);
const beatQuestTripAdd = (battle, quest) => (Number(quest && quest.playMs) > 0 ? beatQuestTripCount(battle, 'playN') : battle);
const beatQuestTripAuto = (battle) => beatQuestTripCount(battle, 'autoN');
// 今週のボスは4ターンのダメージ競争なので、倒し切れずに終わっても(time)勝ち。結果の画面と同じ数え方
const beatQuestTripWon = (b) => b.over === 'win' || (b.over === 'time' && !!b.run.cond && !b.run.story && !b.run.train);
const beatQuestTripDue = (b) => (b && b.run && b.run.ended && !b.run.tripDone && beatQuestTripWon(b) ? beatQuestTripLoops(b.run) : 0);
// 1手の終わりに毎回呼ぶ。勝って終えた時だけ、先に「渡した」印を付けてから渡す(2回は入らない)
const beatQuestTripSettle = async () => {
  const store=BEAT_QUEST_STORE; let n = 0, seed = null;
  await BEAT_QUEST_STORE.update((s) => { n = beatQuestTripDue(s.battle); if (!n) return null; seed = s.battle.run.seed; return { battle: { ...s.battle, run: { ...s.battle.run, tripDone: true } } }; });
  if (!n || store!==BEAT_QUEST_STORE || typeof BEAT_QUEST_TRIP.give !== 'function') return 0;
  let got = 0; try { got = Number(await BEAT_QUEST_TRIP.give(n)) || 0; } catch (_) { got = 0; } // 入らなくても、戦いの結果は止めない
  if (got > 0 && store===BEAT_QUEST_STORE) await BEAT_QUEST_STORE.update((s) => (s.battle && s.battle.run && s.battle.run.tripDone && s.battle.run.seed === seed ? { battle: { ...s.battle, run: { ...s.battle.run, trip: got } } } : null));
  return got;
};
// ビートラッシュの1曲。失敗(ライフ0)は 0
const beatQuestTripSong = async (song, difficulty, cleared) => { if (!cleared || typeof BEAT_QUEST_TRIP.song !== 'function') return 0; try { return Number(await BEAT_QUEST_TRIP.song(song, difficulty)) || 0; } catch (_) { return 0; } };
