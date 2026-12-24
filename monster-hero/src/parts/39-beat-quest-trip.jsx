// ── ビートクエスト: 遊んだ分の「遠征 ◯周ぶん」(社長 12/25・r1223-588 / 601) ──
// 物語の1話・クエストバトルの1周を勝って終えた時に、手で演奏した時間から1回だけ渡す。ビートラッシュは本物の曲なので、曲と同じ量(60-app.jsx の rhythmPlayLoopsFor)。
// 数えるのは番ごとに決まった長さだけ(ポーズ・演出の時間は見ない)。負けた・途中でやめた時は渡さない。オートの番・「何もしない」・「ガッツをためる」は、演奏が無いので 0。
// 保存は遠征の今の入口だけを使う(新しいキーは作らない)。戦いの中の playMs・tripDone・trip は端末に残らない
const BEAT_QUEST_TRIP_RATE = Object.freeze({ perMin: 3, min: 1, max: 9 }); // 演奏1分につき3周・四捨五入
const BEAT_QUEST_TRIP_ART = 'images/home-refresh/home/gift.webp'; // 遠征の画面の荷物と同じ絵
const beatQuestTripLoops = (ms) => { const n = Number(ms), R = BEAT_QUEST_TRIP_RATE; return Number.isFinite(n) && n > 0 ? Math.max(R.min, Math.min(R.max, Math.round(n / 60000 * R.perMin))) : 0; };
// 1番の演奏の長さ(その技の区間。弱い敵の技は短い)
const beatQuestPlayMs = (chart) => { const s = chart && chart.section, n = s ? Number(s.endMs) - Number(s.startMs) : 0; return Number.isFinite(n) && n > 0 ? Math.round(n) : 0; };
// give … 周を遠征へ入れて、入った周を返す / song … 曲1つぶんを入れる。どちらも 60-app.jsx が入れる。遠征が切の時は 0
const BEAT_QUEST_TRIP = { give: null, song: null };
const beatQuestTripRun = (run) => !!run && (!!run.story || !!run.lap);
const beatQuestTripAdd = (battle, quest) => { const ms = Number(quest && quest.playMs); return battle && beatQuestTripRun(battle.run) && ms > 0 ? { ...battle, run: { ...battle.run, playMs: (Number(battle.run.playMs) || 0) + ms } } : battle; };
const beatQuestTripDue = (b) => (b && b.over === 'win' && beatQuestTripRun(b.run) && b.run.ended && !b.run.tripDone ? beatQuestTripLoops(b.run.playMs) : 0);
// 1手の終わりに毎回呼ぶ。勝って終えた時だけ、先に「渡した」印を付けてから渡す(2回は入らない)
const beatQuestTripSettle = async () => {
  let n = 0, seed = null;
  await BEAT_QUEST_STORE.update((s) => { n = beatQuestTripDue(s.battle); if (!n) return null; seed = s.battle.run.seed; return { battle: { ...s.battle, run: { ...s.battle.run, tripDone: true } } }; });
  if (!n || typeof BEAT_QUEST_TRIP.give !== 'function') return 0;
  let got = 0; try { got = Number(await BEAT_QUEST_TRIP.give(n)) || 0; } catch (_) { got = 0; } // 入らなくても、戦いの結果は止めない
  if (got > 0) await BEAT_QUEST_STORE.update((s) => (s.battle && s.battle.run && s.battle.run.tripDone && s.battle.run.seed === seed ? { battle: { ...s.battle, run: { ...s.battle.run, trip: got } } } : null));
  return got;
};
// ビートラッシュの1曲。失敗(ライフ0)は 0
const beatQuestTripSong = async (song, difficulty, cleared) => { if (!cleared || typeof BEAT_QUEST_TRIP.song !== 'function') return 0; try { return Number(await BEAT_QUEST_TRIP.song(song, difficulty)) || 0; } catch (_) { return 0; } };
