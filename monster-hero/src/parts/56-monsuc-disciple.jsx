// ===== モンサクの「あつの弟子」(β3・r1205-018 追記1。資料: docs/progress/monsuc-atsu-asimon-2026-12-05/ の案C) =====
// 社長「少しアシモン育成要素を作って欲しい。ただめんどすぎないやつ」。あつの育成だけ。計算は芯(data/monhero-success.js の DISCIPLE・dscOf)。
//   育成の始めに編成から1人を弟子に選ぶ(選ばなければ、育てる子の得意にいちばん合う子)。あとは弟子が来ている札でトレーニングすると自動で Lv +1。
//   弟子Lv 1つにつき、弟子の札の上がる量 +2%(r1205-043 で 3 → 2)。Lv10 で「相棒」= いつでも友情タッグ。新しい操作は増やさない(選ぶのは始めの1回だけ)。
// 保存は芯の育成の記録(ds)だけ。この部品は何も保存しない。印 ar3 の無い育成には何も出ない。
// 画面に出す文は下の MSX_DSC_TEXT にまとめた(助手を選ぶ画面の説明・始める画面・ヘルプが同じ言葉を読む)。

const MSX_DSC_TEXT = Object.freeze({
  name: 'あつの弟子',
  icon: '🎓',
  // 助手を選ぶ画面の特色の一文(56-monhero-success-start.jsx が読む)
  perk: '始めに選んだ1人の弟子が、一緒にトレーニングするたびに育つ(弟子Lv10で相棒・いつでも友情タッグ)',
  morning: '同じトレーニングを3回目からやると、トレーニングレベルが2倍の速さで上がる',
  pickHead: '弟子',
  pickNote: '一緒にトレーニングすると弟子Lvが上がり、弟子がいるトレーニングの上がる量が増える。Lv10で相棒(いつでも友情タッグ)',
});
// あつの一言(Lvが上がったとき。Lv で選ぶ・最後は相棒)
const MSX_DSC_LINES = Object.freeze({
  pick: 'こいつは俺が見とくわ笑',
  up: Object.freeze(['お、いい動きになってきたな笑', '昨日より一歩前。その調子だ', 'コツ、つかんできたな笑', '毎日の積み重ねだ。続けようぜ', 'もう少しで一人前だな']),
  max: 'もう一人前だな。…俺の自慢の弟子だ',
});

const msxDscOf = (s) => (typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.dscOf === 'function' ? msxSuc.SUC.dscOf(s) : null);
const msxDscLine = (lv, max) => (max ? MSX_DSC_LINES.max : MSX_DSC_LINES.up[Math.min(MSX_DSC_LINES.up.length - 1, Math.floor((Math.max(1, lv) - 1) / 2))]);

let msxDscCssDone = false;
function msxDscEnsureCss() {
  if (msxDscCssDone || typeof document === 'undefined') return; msxDscCssDone = true;
  const el = document.createElement('style'); el.setAttribute('data-msx-dsc-css', '');
  el.textContent = `
.v-cm.msx-dsc{position:relative;overflow:visible}
.msx-dsc-b{position:absolute;right:-3px;top:-7px;z-index:2;display:inline-block;padding:0 5px;border-radius:7px;background:#ff7a1a;color:#fff;font-size:10px;font-weight:800;line-height:15px;vertical-align:1px;white-space:nowrap;border:1px solid #fff9}
.msx-dsc-b.max{background:linear-gradient(90deg,#f59e0b,#ef4444)}
.v-cm.msx-dsc{box-shadow:0 0 0 2px #ff9a1a,0 0 10px #ff8c1eaa}
.msx-dsc-up{border-color:#ff9a1a !important}
.msx-dsc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.msx-dsc-row .fc{display:flex;gap:4px;flex-wrap:wrap}
.msx-dsc-row button.f{width:40px;height:40px;padding:0;border-radius:9px;border:2px solid #475569;background:#1e293b;overflow:hidden;position:relative}
.msx-dsc-row button.f.on{border-color:#ff9a1a;box-shadow:0 0 0 2px #ff7a1a66}
.msx-dsc-row button.f img{width:100%;height:100%;object-fit:cover}
.msx-dsc-row button.f u{position:absolute;right:1px;bottom:0;font-size:10px;text-decoration:none}
`;
  document.head.appendChild(el);
}

// トレーニング画面の札の名前の横: 「弟子 Lv6」/「相棒」
function MsxDscBadge({ s, i }) {
  msxDscEnsureCss();
  const d = msxDscOf(s); if (!d || d.i !== i) return null;
  return <span className={`msx-dsc-b${d.tag ? ' max' : ''}`} data-msx-dsc-badge={d.lv}>{d.tag ? '相棒' : `弟子 Lv${d.lv}`}</span>;
}

// トレーニングの結果: 弟子Lvが上がったときの短い知らせ + あつの一言
function MsxDscUp({ s, o }) {
  msxDscEnsureCss();
  const u = o && o.dsc; if (!u || !s || !Array.isArray(s.team) || !s.team[u.i]) return null;
  const m = s.team[u.i]; const nm = typeof msxMemberName === 'function' ? msxMemberName(m) : (m.name || m.species);
  return <div className="v-lvup msx-dsc-up" data-msx-dsc-up={u.lv}>{MSX_DSC_TEXT.icon} 弟子の{nm} <b>{u.max ? `Lv.${u.lv} 相棒になった!` : `Lv.${u.lv - 1} → Lv.${u.lv}`}</b>
    <small>{u.max ? 'いつでも友情タッグ・' : ''}弟子がいるトレーニングの上がる量 +{u.add}% 。あつ「{msxDscLine(u.lv, u.max)}」</small></div>;
}

// 始める画面の確かめの段: 弟子を選ぶ行(押さなければ、おすすめの子のまま)
function MsxDscPickRow({ SUC, members, species, value, onChange }) {
  msxDscEnsureCss();
  if (!SUC || typeof SUC.dscRank !== 'function' || !Array.isArray(members) || !members.length) return null;
  const rec = SUC.dscRank(members, species)[0] || 0;
  const cur = Number.isInteger(value) && value >= 0 && value < members.length ? value : rec;
  const nm = (m) => (m.name && m.name !== m.species ? m.name : (typeof msxMonName === 'function' ? msxMonName(m.species) : m.species));
  return <div className="v-sum msx-dsc-row" data-msx-dsc-pick={cur}>
    <span className="k">{MSX_DSC_TEXT.icon} {MSX_DSC_TEXT.pickHead}</span>
    <span className="fc">{members.map((m, i) => <button type="button" key={i} className={`f${i === cur ? ' on' : ''}`} aria-pressed={i === cur} aria-label={nm(m)} data-msx-dsc-face={i} onClick={() => onChange(i)}>
      <img src={typeof msxMonImg === 'function' ? msxMonImg(m.species) : ''} alt=""/>{i === rec ? <u>⭐</u> : null}</button>)}</span>
    <small className="v-sumsub" style={{ flexBasis: '100%' }}>{nm(members[cur])}{cur === rec ? '(おすすめ)' : ''}。{MSX_DSC_TEXT.pickNote}</small>
  </div>;
}
