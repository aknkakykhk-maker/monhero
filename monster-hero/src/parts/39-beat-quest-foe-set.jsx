// ==================== ビートクエストの敵の技の幅(社長 r1223-896・901・906・907) ====================
// 前は「ランクの高い順に5つ」だったので、第1話のボスからランク3・4ばかり出ていた。
//   ふだんの技(軽い技)と決め技に分ける。決め技は4ラウンドに1回・ライフが3分の1を切ったら2ラウンドに1回。予告に出るので身構えられる
//   使うのは、章の頭打ちの表(39-beat-quest-song-chart.jsx の BEAT_QUEST_DAN_CAP)に行がある章の、物語・修行・クエストバトルだけ。今週のボスとラッシュは前のまま
// ランクと威力は、その敵が使う時だけの数。元の種族の技の表(味方・モンヒロサクセス)は変えない。画面に出るランクも、譜面の段も、この数
//   n … ふだんの技 [技の id, ランク, 威力, 出やすさ] / best … 決め技 [id, ランク, 威力](2つある時は、後ろがライフの減った後)
const BEAT_QUEST_STORY_FOE_SET = Object.freeze({
  1: { n: [['sk-0340', 1, 9, 3], ['sk-0339', 1, 8, 2], ['sk-0342', 2, 15, 2], ['sk-0341', 2, 20, 2]], best: [['sk-0345', 2, 26], ['sk-0350', 2, 28]] },
  2: { n: [['sk-0400', 1, 12, 3], ['sk-0402', 1, 11, 2], ['sk-0403', 2, 20, 2], ['sk-0405', 2, 10, 2]], best: [['sk-0407', 2, 25], ['sk-0410', 2, 28]] },
  3: { n: [['sk-0448', 1, 8, 2], ['sk-0446', 1, 10, 2], ['sk-0451', 2, 20, 2], ['sk-0449', 2, 18, 2]], best: [['sk-0454', 2, 24], ['sk-0457', 2, 25]] },
  4: { n: [['sk-0258', 1, 9, 3], ['sk-0262', 2, 12, 3], ['sk-0263', 2, 17, 2], ['sk-0264', 2, 12, 2]], best: [['sk-0268', 2, 24], ['sk-0269', 2, 28]] },
  5: { n: [['sk-0461', 1, 8, 2], ['sk-0464', 2, 18, 3], ['sk-0463', 2, 12, 2], ['sk-0468', 2, 13, 2]], best: [['sk-0470', 2, 25], ['sk-0473', 2, 29]] },
  6: { n: [['sk-0066', 1, 13, 2], ['sk-0078', 2, 18, 2], ['sk-0069', 2, 20, 2], ['sk-0070', 2, 17, 2], ['sk-0071', 2, 19, 2]], best: [['sk-0080', 2, 24], ['sk-0074', 2, 26]] },
  7: { n: [['bq-drum-01', 1, 12, 3], ['bq-drum-02', 2, 16, 3], ['bq-drum-03', 2, 20, 2]], best: [['bq-drum-04', 3, 34], ['bq-drum-05', 3, 38]] },
  8: { n: [['bq-band-01', 1, 12, 2], ['bq-band-02', 2, 16, 3], ['bq-band-03', 2, 20, 3]], best: [['bq-band-04', 3, 36]] },
  9: { n: [['sk-0386', 1, 12, 2], ['sk-0390', 2, 16, 2], ['sk-0389', 2, 23, 2], ['sk-0393', 2, 24, 2]], best: [['sk-0397', 3, 44], ['sk-0399', 3, 44]] },
  10: { n: [['sk-0293', 1, 20, 2], ['sk-0296', 2, 24, 2], ['sk-0302', 2, 27, 2], ['sk-0303', 2, 33, 2]], best: [['sk-0304', 3, 54], ['sk-0307', 3, 56]] },
});
const BEAT_QUEST_FOE_SET_ATK = 0.75; // 軽い技が増えて平均の威力が下がる分を、敵の攻撃で戻す割合(1 = 全部戻す)。勝ちやすさを測って決めた
// 敵の1戦ぶんの技の組。{ n: 出やすさの数だけ並べた id, best, rows: { id: [ランク, 威力] }, atk: 攻撃に掛ける数 }。使わない時は null
//   boss … 遠征の敵 / ch … 章 / pool … その敵の技の表 / old … 前の選び方の技(威力の平均を比べる)
const beatQuestFoeSet = (boss, ch, pool, old) => {
  const cap = BEAT_QUEST_DAN_CAP[ch], kind = boss.kind || 'boss'; if (!cap) return null;
  const no = kind === 'boss' ? Number((/^bq_story_(\d+)$/.exec(String(boss.id || '')) || [])[1]) || 0 : 0, id = (t) => t.chartId || t.id;
  let S = BEAT_QUEST_STORY_FOE_SET[no];
  if (!S) {
    // 手下・エリート・修行の主: その種族の技から、軽い技を1つと、その上のランクの技を。決め技は、頭打ちが上がる Lv から先の修行の主だけ
    const by = [...pool].sort((a, b) => a.rank - b.rank || a.power - b.power), at = (r) => by.filter((t) => t.rank === r), row = (t) => [id(t), t.rank, t.power, 1];
    const light = at(1).slice(-1), up = by.filter((t) => t.rank > 1 && t.rank <= cap.foe).slice(kind === 'minion' ? -2 : -3), n = [...light, ...up].map(row); if (!n.length) return null;
    S = { n, best: kind === 'boss' && (Number(boss.lv) || 0) >= cap.best ? at(cap.foeBest).slice(-1).map((t) => row(t)) : [] };
  }
  const known = new Set(pool.map(id)), n = S.n.filter((r) => known.has(r[0])), best = S.best.filter((r) => known.has(r[0])); if (!n.length) return null;
  const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), usual = n.flatMap((r) => Array(r[3]).fill(r)), now = best.length ? mean(usual.map((r) => r[2])) * 0.75 + mean(best.map((r) => r[2])) * 0.25 : mean(usual.map((r) => r[2]));
  return { n: usual.map((r) => r[0]), best: best.map((r) => r[0]), rows: Object.fromEntries([...n, ...best].map((r) => [r[0], [r[1], r[2]]])), atk: Math.max(1, mean(old.map((t) => t.power)) / now) ** BEAT_QUEST_FOE_SET_ATK };
};
// 今の番の技の id と、決め技か。2回動く敵の2回目は、ふだんの技だけ
const beatQuestFoeSetPick = (st, set, hash) => {
  const low = st.foe.hp * 3 < st.foe.hpMax, second = !!(st.armed && st.foe.acts % 2), best = set.best.length > 0 && !second && (st.round % 4 === 0 || (low && st.round % 2 === 0));
  return { id: best ? set.best[low ? set.best.length - 1 : 0] : set.n[hash % set.n.length], best };
};
