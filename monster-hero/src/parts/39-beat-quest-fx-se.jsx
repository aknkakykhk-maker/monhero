// ============================================================
// ビートクエストの戦いの音(audio/se-bq-*.mp3)。技の演出(39-beat-quest-fx.jsx)と同じ「何が起きる技か」と強さ(0〜3)で引く。見た目と音だけで、計算・保存には触れない
//   当たる前の音(溜め・風切り)は、技の演出の部品が持つ今の音のまま。当たりから後と、会心・全体攻撃・撃破・ボスの登場がこの表
//   音は CC0 の録音と自作だけ。正本・作り方・出どころ: tools/art-sources/battle-se/(beatquest.py・beatquest-table.json・beatquest/sources.json)
//   属性の音は、炎・水・氷・光・闇が起きる技だけ(それ以外は、属性では音を変えない)
// ============================================================
const BEAT_QUEST_SE = Object.freeze({
  master: -5.8, lv: [-6, -3, 0, 0], // 強さごとの当たりの大きさ
  kind: { palm: 2.3, fist: -0.3, foot: 1.4, strike: 1.6, body: -1.2, quake: 3.9, teeth: -0.9, claw: -1.4, cut: 0.2, thrust: 1.2, whip: 1.7, spit: 3.9, splat: 0.5, beam: -1, blast: -0.5, bolt: 1.3, sound: -4, heart: -3.7, mind: -3.4, gas: -2.5, gust: 0.2, bang: 2.3, bomb: -2.6 },
  elem: { fire: ['fire', 1.4], water: ['water', -0.3], ice: ['ice', -0.6], light: ['holy', 1.6], dark: ['dark', -0.2] },
  bits: { coin: 'coin', note1: 'note', note2: 'note', sakura0: 'leaf', sakura1: 'leaf', leafS: 'leaf', card: 'leaf', flake: 'flake', ice: 'flake', rock: 'rock', puff: 'puff', drop: 'drop', dropY: 'drop', candy: 'candy', gift: 'candy' },
});
const beatQuestSeFile = (n) => `audio/se-${/^(mb|bt2)-/.test(n) ? n : `bq-${n}`}.mp3`;
// 当たりの音 [名前, 大きさ] のならび。n = 1・2 の替え玉
const beatQuestSeHit = (what, lv, n) => {
  const S = BEAT_QUEST_SE, e = S.elem[what.k], v = S.lv[lv];
  if (e) return [[`bt2-${lv >= 2 ? 'b' : 'h'}-${e[0]}`, e[1] + v], [`k-body-${n}`, S.kind.body - 6 + v]];
  const k = S.kind[what.k] == null ? 'strike' : what.k; return [[`k-${k}-${n}`, S.kind[k] + v]];
};
// 1手の音 [場面の始まりからの ms, 音, 大きさ dB]。pre = 当たる前の音(見せ場では、当たりの70ms前で消して「しん」とさせる)
const beatQuestFxSe = ({ heard, what, lv, ally, all, crit, ko, hit, boom, hits = [0], n = 1 }) => {
  const S = BEAT_QUEST_SE, out = [], add = (t, name, db) => out.push([Math.max(0, t), beatQuestSeFile(name), Math.max(-24, db + S.master)]);
  const pre = heard.filter(([t]) => t < hit - 40).map(([t, src, g]) => [t, src, Math.max(-14, 20 * Math.log10(Math.min(1.4, g)))]);
  hits.forEach((d, i) => { if (i < 5) for (const [name, db] of beatQuestSeHit(what, lv, i % 2 ? 3 - n : n)) add(hit + d, name, db - Math.min(9, 3 * i)); }); // 続けて当たる技は、2発目から少しずつ小さく
  const bit = (what.bits || []).map((b) => S.bits[b]).find(Boolean); if (bit) add(hit + 60, `bit-${bit}`, -8);
  if (lv === 2) add(hit, 'w-2', -5); else if (lv === 3) add(hit, 'w-3', -2);
  if (crit) { add(hit - 20, 'mb-bt2-crit', -5); add(hit, 'crit-ring', -9); }
  if (!ally && all) { add(hit - 500, 'foe-wave', -6); add(hit, 'foe-hit-1', -3); add(hit + 90, 'foe-hit-2', -4); add(hit + 90, 'foe-hit-3', -6); }
  if (ko) { add(hit + 60, 'ko-shake', -7); add(boom, 'ko-shatter', 0); }
  return { pre, hush: lv === 3 ? hit - 70 : 0, list: out };
};
// この戦いの、隊と敵の技に要る音だけを先に読む
const beatQuestFxSeLoad = (b) => {
  if (typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.preloadSE !== 'function' || !b || !b.foe) return;
  const need = new Set(['rise', 'low-1', 'low-2', 'low-3', 'w-2', 'w-3', 'mb-bt2-crit', 'crit-ring', 'foe-wave', 'foe-hit-1', 'foe-hit-2', 'foe-hit-3', 'ko-shake', 'ko-shatter']);
  if (b.foe.kind === 'boss') { need.add('boss-rise'); need.add('boss-slam'); }
  const one = (m, foe) => (m.techs || []).forEach((id) => {
    const t = beatQuestTechById(m.sp, id, m); if (!t) return; const a = beatQuestFxActOf(m.sp, t.name, foe && !(beatQuestTechsOf(m.sp) || []).some((x) => x.name === t.name) ? 'bq-story-' : id, beatQuestElOf(m.sp)); if (!a) return;
    const w = beatQuestFxWhat(a.act, t.name); for (const lv of [1, 2]) for (const n of [1, 2]) beatQuestSeHit(w, lv, n).forEach(([name]) => need.add(name));
    const bit = (w.bits || []).map((x) => BEAT_QUEST_SE.bits[x]).find(Boolean); if (bit) need.add(`bit-${bit}`);
  });
  b.members.forEach((m) => one(m, false)); one(b.foe, true);
  need.forEach((name) => Audio_.preloadSE(beatQuestSeFile(name)));
};
// ---- 技の場面をサクセスの舞台で描く時(39-beat-quest-bout.jsx)の音 ----
//   技そのものの音はサクセスの試合と同じ表(MonsucBoutSe)。その下に、せり上がり → 一瞬の「しん」→ 重い当たり → 低い余韻 の層を足す(社長 12/24「もっと迫力を」)
const BEAT_QUEST_BOUT_SE = Object.freeze({ rise: [-12, -9, -6, -4], low: [-7, -4.5, -3, -3.6], file: ['low-1', 'low-1', 'low-2', 'low-3'], again: -5, late: 22 });
// [[場面の始まりからの ms, 音, dB]]。late = 硬い当たりの山と重ねない(重ねると割れる)。q = 舞台の時刻(hit と、続けて当たる時刻 multi)
const beatQuestBoutSeList = (q, tier, { ko = false, crit = false } = {}) => {
  const S = BEAT_QUEST_BOUT_SE, L = [[Math.max(0, q.hit - 620), 'rise', S.rise[tier]], [q.hit + S.late, S.file[tier], S.low[tier]]];
  (q.multi || []).filter((m) => m > 90).slice(0, 4).forEach((m, i) => L.push([q.hit + m + S.late, 'low-1', S.low[tier] + S.again - i]));
  if (crit) L.push([q.hit + 70, 'crit-ring', -13]); if (ko) L.push([q.hit + 1080, 'low-2', -4], [q.hit + 1080, 'ko-shatter', -9]);
  return L.map(([t, n, db]) => [t, beatQuestSeFile(n), db]);
};
const beatQuestBoutSe = (q, tier, o) => { const h = MonsucBoutSe.move({ ...q, crit: false, fin: false, big: false }); return { list: beatQuestBoutSeList(q, tier, o), stop: () => h.stop() }; };
