// ===== モンサクの「あつの弟子」(β3・r1205-018 追記1 → r1205-043 で A+D+E+F。資料: docs/progress/monsuc-atsu-disciple-ideas-2026-12-05/) =====
// 社長「少しアシモン育成要素を作って欲しい。ただめんどすぎないやつ」→ 選択「A」= 技・帯と称号・二番弟子・弟子イベント。あつの育成だけ。計算は芯(data/monhero-success.js の DISCIPLE・dscOf・dscChoose)。
//   育成の始めに編成から1人を弟子に選ぶ(選ばなければ、育てる子の得意にいちばん合う子)。弟子が来ている札でトレーニングすると自動で Lv +1・1Lv につき上がる量 +1%。
//   一番弟子は Lv6 で一人前(いつでも友情タッグ)→ 二番弟子を迎える(Lv10 で免許皆伝)。Lv が上がったあと、ときどき弟子イベント(節目 Lv3・6・10 は必ず)。
//   技は弟子の得意1位の能力で決まる6通り。節目の弟子イベントで「任せてみる」を選ぶと覚える・強くなる(段1〜3)。
// 保存は芯の育成の記録(ds・ds2・dsEv)だけ。この部品は何も保存しない。印 ar3 の無い育成には何も出ない。
// 画面に出す文は下の MSX_DSC_TEXT にまとめた(助手を選ぶ画面の説明・始める画面・ヘルプが同じ言葉を読む)。
// 台詞は仮の文(MSX_DSC_SAY)。バトル部の台本に scn.atsu.dsc.<場面> があればそちらが先に出る(一覧 docs/progress/monsuc-atsu-disciple-script-2026-12-05.md)。
//   MsxDscBadge({ s, i })      … トレーニングの札の顔の右上: 帯の色と称号「弟子 Lv4」「一番弟子」「★免許皆伝」
//   MsxDscUp({ s, o })         … トレーニングの結果: 弟子Lvが上がった知らせ
//   MsxDscEvent({ run, ... })  … 弟子イベントの場面(選ぶ → 一番弟子が一人前なら二番弟子を選ぶ → 結果)
//   MsxDscPickRow(...)         … 始める画面の弟子を選ぶ行(技の名前つき)

const MSX_DSC_TEXT = Object.freeze({
  name: 'あつの弟子',
  icon: '🎓',
  // 助手を選ぶ画面の特色の一文(56-monhero-success-start.jsx が読む)
  perk: '始めに選んだ弟子が一緒に育つ。弟子Lv6で一人前(いつでも友情タッグ)、そのあと二番弟子を迎える',
  morning: '同じトレーニングを3回目からやると、トレーニングレベルが2倍の速さで上がる',
  pickHead: '弟子',
  pickNote: '一緒にトレーニングすると弟子Lvが上がる。Lv6で一人前、二番弟子を迎える',
});
// 弟子の技(芯の DSC_TECH と同じ6つ。数は芯の値 × 段で出す)
const MSX_DSC_TECH = Object.freeze({
  life: Object.freeze({ n: '打たれ強さ', d: (T, k) => `トレーニングの体力の減り −${Math.round(T.hp * k * 100)}%` }),
  pow: Object.freeze({ n: 'ど根性', d: (T, k) => `失敗しない・上がる量 +${Math.round(T.gain * k * 100)}%` }),
  wise: Object.freeze({ n: '見て覚える', d: (T, k) => `1番低い能力にも ${Math.round(T.spill * k * 100)}%` }),
  hit: Object.freeze({ n: '狙いすまし', d: (T, k) => `大成功の率 +${Math.round(T.great * k * 100)}%` }),
  eva: Object.freeze({ n: '身軽', d: (T, k) => `トレーニングLvの経験 +${Math.round(T.xp * k * 10) / 10}` }),
  tough: Object.freeze({ n: '仲間思い', d: (T, k) => `ほかの仲間の上がる量 +${Math.round(T.mate * k * 10) / 10}%` }),
});
// 帯と称号(Lv で決まる。二番弟子は帯の頭に★・Lv10 は黒「免許皆伝」)
const MSX_DSC_BELT = Object.freeze({ w: Object.freeze({ n: '白', c: '#f8fafc', t: '#0f172a' }), y: Object.freeze({ n: '黄', c: '#facc15', t: '#422006' }), g: Object.freeze({ n: '緑', c: '#16a34a', t: '#fff' }), k: Object.freeze({ n: '黒', c: '#0b0b12', t: '#fde047' }) });
const msxDscBelt = (who, lv) => {
  const max = who === 2 ? 10 : 6;
  const b = lv >= 10 && who === 2 ? 'k' : lv >= 6 ? 'g' : lv >= 3 ? 'y' : 'w';
  const t = b === 'k' ? '免許皆伝' : b === 'g' ? (who === 2 ? '二番弟子' : '一番弟子') : b === 'y' ? '弟子' : '見習い';
  return { key: b, ...MSX_DSC_BELT[b], title: t, star: who === 2, top: lv >= max };
};

// 仮の台詞(本番の文はバトル部へ。{d} 弟子の名前・{d1} 一番弟子の名前・{mon} 育てる子)
const MSX_DSC_SAY = Object.freeze({
  pick: 'こいつは俺が見とくわ。まかせとけ笑',
  up: Object.freeze(['お、いい動きになってきたな笑', '昨日より一歩前。その調子だぞ', 'コツ、つかんできたな笑', '毎日の積み重ねだ。続けようぜ', 'もう少しで一人前だな。楽しみだ笑']),
  max1: 'もう一人前だな。…俺の自慢の弟子だ',
  max2: '免許皆伝だ。…お前ら二人とも、俺の自慢だよ',
  // ふつうの弟子イベントの始まり(4場面 × あつ・弟子)
  open: Object.freeze([
    Object.freeze(['{d}のやつ、最近ちょっと伸び悩んでてさ。どうすっかな', 'あつ兄、もっと教えてください! このままじゃ終われない!']),
    Object.freeze(['{d}、今日はやけに張り切ってんな笑 何かあったか?', '{mon}に負けてらんないからな!']),
    Object.freeze(['お、{d}が自主練してるぞ。見て見ぬふりしといてやるか笑', 'あ、見られてた…! 内緒にしてくださいよ!']),
    Object.freeze(['{d}が「次は何やるんだ」ってうるさくてさ笑', '早く次の練習しましょうよ! 待ちきれない!']),
  ]),
  // 二番弟子のイベントで一番弟子が口を出す一言
  senpai: Object.freeze(['こいつ、俺の若い頃にそっくりだな。根性あるぜ笑', 'あつ兄の練習、きついだろ? 俺もそうだった', '焦んなよ。毎日やってりゃ、ちゃんと伸びる', 'お前ならいける。兄弟子が見ててやる']),
  // 選んだあとの返事(弟子)
  reply: Object.freeze({ hard: 'ぐっ…もう一本、お願いしますっ!', praise: 'やった! もっと頑張れる気がします!', trust: 'はいっ! 任せてください!' }),
  // 選んだあとの あつの一言
  after: Object.freeze({ hard: '弱音一つ吐かなかったな。えらいぞ笑', praise: 'いい顔になったな。褒められて伸びるタイプだ笑', trust: '…ほらな。やりゃできんじゃねぇか笑' }),
  // 節目(帯が変わる場面)
  mile3: Object.freeze(['{d}、今日から黄帯だ。粘り強さ、形になってきたな笑', '見てくれてたんですね! うれしいです!']),
  mile6: Object.freeze(['{d}、緑帯だ。昨日の自分に勝ち続けてるな、えらいぞ', 'あつ兄…! まだまだ、続けます!']),
  mile10: Object.freeze(['{d}、今日から黒帯だ。もう俺から教えることは無ぇよ', 'ありがとうございましたっ!']),
  // 一人前の場面(一番弟子 Lv6)と、二番弟子を迎える場面
  grad: Object.freeze(['…一人前だ、{d}。根性だけは最初から一人前だったけどな笑', 'あつ兄……! ありがとうございますっ!', 'で、だ。次のやつも見てやれ。兄弟子だろ笑']),
  welcome: Object.freeze(['よろしくお願いしますっ!', 'おう、よろしくな後輩! あつ兄の練習、きついぞ笑']),
  // 技を覚えた・強くなったときの あつの一言
  tech: Object.freeze({ life: '打たれても倒れねぇ。それが一番強ぇんだ', pow: '最後の一歩で踏ん張れるやつは伸びるぞ笑', wise: '見てるだけで覚えちまうタイプだな笑', hit: 'ここぞで決める目、持ってるじゃねぇか', eva: '身軽だな。練習の飲み込みが早ぇ', tough: '仲間のために頑張れるやつは強ぇよ' }),
});
// 台本(scn.atsu.dsc.<id>.<弟子の得意>→ scn.atsu.dsc.<id>)→ 仮の文の順。差しこみは台本エンジン({cheer}=弟子・{cheer2}=一番弟子)+ 予備の文は {d}{d1}
const msxDscSay = (ctx, id, t0, fill, type) => {
  let l = null;
  const c2 = fill && (fill.d || fill.d1) ? { ...(ctx || {}), cheer: fill.d || (ctx && ctx.cheer), cheer2: fill.d1 || (ctx && ctx.cheer2) } : (ctx || {}); // 台本の {cheer}=その場面の弟子・{cheer2}=一番弟子
  for (const sc of [type ? `scn.atsu.dsc.${id}.${type}` : null, `scn.atsu.dsc.${id}`]) { if (!sc || l) continue; const x = typeof msxPickLine === 'function' ? msxPickLine(c2, sc, { who: '*' }) : null; if (x && x.t) l = x; }
  let t = l && l.t ? l.t : String(t0 || '');
  Object.entries(fill || {}).forEach(([k, v]) => { t = t.split(`{${k}}`).join(v); });
  return typeof msxFill === 'function' ? msxFill(t, ctx || {}) : t;
};

const msxDscOf = (s) => (typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.dscOf === 'function' ? msxSuc.SUC.dscOf(s) : null);
const msxDscLine = (lv, max, who) => { const j = Math.min(MSX_DSC_SAY.up.length - 1, Math.floor((Math.max(1, lv) - 1) / 2)); return max ? msxDscSay({}, who === 2 ? 'max2' : 'max1', who === 2 ? MSX_DSC_SAY.max2 : MSX_DSC_SAY.max1) : msxDscSay({}, `up${j + 1}`, MSX_DSC_SAY.up[j]); };
const msxDscName = (m) => (!m ? '' : typeof msxMemberName === 'function' ? msxMemberName(m) : (m.name || m.species));
const msxDscTechKey = (s, i) => (s && s.team && s.team[i] && Array.isArray(s.team[i].top) ? s.team[i].top[0] : null);
const msxDscTechDesc = (key, k) => { const T = msxSuc && msxSuc.SUC && msxSuc.SUC.DSC_TECH ? msxSuc.SUC.DSC_TECH[key] : null; const x = MSX_DSC_TECH[key]; return T && x ? x.d(T, Math.max(1, k)) : ''; };

let msxDscCssDone = false;
function msxDscEnsureCss() {
  if (msxDscCssDone || typeof document === 'undefined') return; msxDscCssDone = true;
  const el = document.createElement('style'); el.setAttribute('data-msx-dsc-css', '');
  el.textContent = `
.v-cm.msx-dsc{position:relative;overflow:visible}
.msx-dsc-b{position:absolute;right:-3px;top:-8px;z-index:2;display:inline-flex;align-items:center;gap:3px;padding:0 5px 0 3px;border-radius:8px;background:#1e1a36;color:#fff;font-size:10px;font-weight:800;line-height:15px;white-space:nowrap;border:1px solid #fff9}
.msx-dsc-b i{display:inline-block;width:12px;height:6px;border-radius:2px;background:var(--bc);border:1px solid #0006;font-style:normal}
.msx-dsc-b.k{background:#0b0b12;border-color:#fde047;color:#fde047}
.v-cm.msx-dsc{box-shadow:0 0 0 2px #ff9a1a}
.msx-dsc-up{border-color:#ff9a1a !important}
.msx-dsc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.msx-dsc-row .dfc{display:flex;gap:4px;flex-wrap:wrap}
.msx-dsc-row button.f{width:44px;height:44px;padding:0;border-radius:12px;border:2px solid #475569;background:#1e293b;overflow:hidden;position:relative}
.msx-dsc-row button.f.on{border-color:#fde047}
.msx-dsc-row button.f:disabled{opacity:.35}
.msx-dsc-row button.f img{width:100%;height:100%;object-fit:cover}
.msx-dsc-row button.f u{position:absolute;right:1px;bottom:0;font-size:10px;text-decoration:none}
.msx .v-talk .msx-dsc-who{color:#c2410c;margin-right:4px;font-weight:900}
.msx .msx-dsc-ev .v-talk{font-size:13px}
.msx .msx-dsc-belt{position:absolute;left:8px;top:44px;z-index:3;display:flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;border-radius:12px;background:#1e1a36ee;border:1px solid #3b3566;color:#fff;font-size:13px;font-weight:900}
.msx .msx-dsc-belt i{display:inline-block;width:28px;height:10px;border-radius:3px;background:var(--bc);border:1px solid #0008;font-style:normal}
.msx .msx-dsc-belt small{font-size:11px;font-weight:700;color:#cbd5e1}
.msx .msx-dsc-belt.pop{animation:msxDscPop .45s cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-dsc-pick{margin:6px 0 0;padding:8px;border-radius:14px;background:#1e1a36;border:1px solid #3b3566}
.msx .msx-dsc-pick .k{font-size:13px;font-weight:900;color:#fde68a}
.msx .msx-dsc-pick small{display:block;font-size:11px;color:#cbd5e1;font-weight:700;margin-top:4px}
@keyframes msxDscPop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.msx .msx-dsc-belt.pop{animation:none}}
`;
  document.head.appendChild(el);
}

// 帯の小さな印(色の線 + 称号)
function MsxDscBeltTag({ who, lv, className = '', attrs }) {
  const b = msxDscBelt(who, lv);
  return <span className={`msx-dsc-b ${b.key}${className ? ` ${className}` : ''}`} style={{ '--bc': b.c }} {...(attrs || {})}><i aria-hidden="true"/>{b.star ? '★' : ''}{b.title}{b.top ? '' : ` Lv${lv}`}</span>;
}

// トレーニング画面の札の名前の横: 帯と称号(一番弟子・二番弟子)
function MsxDscBadge({ s, i }) {
  msxDscEnsureCss();
  const d = msxDscOf(s); if (!d) return null;
  if (d.i === i) return <MsxDscBeltTag who={1} lv={d.lv} attrs={{ 'data-msx-dsc-badge': d.lv }}/>;
  if (d.d2 && d.d2.i === i) return <MsxDscBeltTag who={2} lv={d.d2.lv} attrs={{ 'data-msx-dsc-badge': d.d2.lv, 'data-msx-dsc2-badge': d.d2.lv }}/>;
  return null;
}
// 一番弟子・二番弟子のどちらか(札の印に使う)
const msxDscIs = (s, i) => { const d = msxDscOf(s); return !!(d && (d.i === i || (d.d2 && d.d2.i === i))); };

// トレーニングの結果: 弟子Lvが上がったときの短い知らせ + あつの一言
function MsxDscUp({ s, o }) {
  msxDscEnsureCss();
  if (!o || !s || !Array.isArray(s.team)) return null;
  const list = [o.dsc, o.dsc2].filter((u) => u && s.team[u.i]);
  if (!list.length) return null;
  return <>{list.map((u) => { const who = u.who === 2 ? 2 : 1; const nm = msxDscName(s.team[u.i]); const b = msxDscBelt(who, u.lv);
    return <div key={who} className="v-lvup msx-dsc-up" data-msx-dsc-up={u.lv} data-msx-dsc-who={who}>{cardIconNode(MSX_DSC_TEXT.icon, 16)} {who === 2 ? '二番弟子' : '弟子'}の{nm} <b>{u.max ? (who === 2 ? `Lv.${u.lv} 免許皆伝!` : `Lv.${u.lv} 一人前になった!`) : `Lv.${u.lv - 1} → Lv.${u.lv}`}</b>
      <small>{u.max && who === 1 ? 'いつでも友情タッグ・' : ''}{b.n}帯「{b.title}」・上がる量 +{u.add}%。あつ「{msxDscLine(u.lv, u.max, who)}」</small></div>; })}</>;
}

// ---- 弟子イベントの場面(今ある出来事の選択の窓と同じ形) ----
// run.out.dsPick … 選んだあとの結果(芯の dscChoose の out + 選ぶ前の体力・ストレス)
function MsxDscEvent({ run, setRun, v, ev, ctx, onDone }) {
  msxDscEnsureCss();
  const { SUC } = msxSuc; const s = run.s; const o = run.out || {}; const res = o.dsPick || null;
  const [hold, setHold] = useState(null); // 一番弟子が一人前になる答え(二番弟子を選ぶ段)
  const [nx, setNx] = useState(null);
  const d = msxDscOf(s); const e = s.dsEv;
  if (!d || (!e && !res)) return <div className="v-ft" style={{ marginTop: 6 }}><button type="button" className="go" onClick={() => onDone(run)} data-msx-dsc-next>次へ ▶</button></div>;
  const DS = SUC.DISCIPLE || { max: 6, max2: 10, hardHp: 5, praiseBond: 5, praiseStress: 5 };
  const who = res ? res.who : e.who;
  const mile = res ? res.mile : e.mile;
  const tgtI = res ? res.i : (who === 2 && d.d2 ? d.d2.i : d.i);
  const tgt = s.team[tgtI]; const nm = msxDscName(tgt); const d1nm = msxDscName(s.team[d.i]);
  const lvNow = who === 2 && d.d2 ? d.d2.lv : d.lv; const maxW = who === 2 ? DS.max2 : DS.max;
  const tkNow = who === 2 && d.d2 ? d.d2.tk : d.tk; const tkey = msxDscTechKey(s, tgtI); const tech = MSX_DSC_TECH[tkey];
  const fill = { d: nm, d1: d1nm };
  const say = (id, t, type = tkey) => msxDscSay(ctx, id, t, fill, type); // 弟子の得意ごとの文があればそちら
  const nAt = Math.max(0, Number(s.ds && s.ds.ev) || 0);
  // 台詞(だれが・何を)
  const L = (w, id, t) => ({ w, t: say(id, t) });
  const wA = 'あつ'; const wD = nm; const wD1 = d1nm;
  let lines;
  if (hold) lines = MSX_DSC_SAY.grad.map((t, j) => L(j === 1 ? wD1 : wA, `grad.${j + 1}`, t));
  else if (res) {
    lines = [L(wD, `reply.${res.pick}`, MSX_DSC_SAY.reply[res.pick]), res.pick === 'trust' && res.tech && MSX_DSC_SAY.tech[res.tech] ? { w: wA, t: say(`tech.${res.tech}`, MSX_DSC_SAY.tech[res.tech], String(res.tk || 1)) } : L(wA, `after.${res.pick}`, MSX_DSC_SAY.after[res.pick])];
    if (Number.isInteger(res.ds2) && s.team[res.ds2]) { const n2 = msxDscName(s.team[res.ds2]); const t2 = msxDscTechKey(s, res.ds2); lines = [{ w: n2, t: say('welcome.1', MSX_DSC_SAY.welcome[0], t2) }, { w: wD1, t: say('welcome.2', MSX_DSC_SAY.welcome[1], t2) }]; }
  } else if (mile) { const m = MSX_DSC_SAY[`mile${mile}`] || MSX_DSC_SAY.mile3; lines = [L(wA, `mile${mile}.1`, m[0]), L(wD, `mile${mile}.2`, m[1])]; }
  else { const op = MSX_DSC_SAY.open[nAt % MSX_DSC_SAY.open.length]; lines = [L(wA, `open${(nAt % 4) + 1}.1`, op[0]), L(wD, `open${(nAt % 4) + 1}.2`, op[1])]; if (who === 2) lines.push(L(wD1, `senpai${(nAt % 4) + 1}`, MSX_DSC_SAY.senpai[nAt % MSX_DSC_SAY.senpai.length])); }
  const choices = res || hold ? [] : (typeof SUC.dscChoices === 'function' ? SUC.dscChoices(s) : []);
  const label = { hard: '厳しく鍛える', praise: '褒めて伸ばす', trust: who === 2 ? '兄弟子に任せる' : '任せてみる' };
  const fx = (p) => (p === 'hard' ? `${lvNow < maxW ? '弟子Lv +1・' : ''}体力 −${DS.hardHp}` : p === 'praise' ? `親密度 +${DS.praiseBond}・ストレス −${DS.praiseStress}` : tech ? `技「${tech.n}」${tkNow > 0 ? 'が強くなる' : 'を覚える'}` : '技を覚える');
  const willGrad = (p) => who === 1 && !d.d2 && (d.lv >= DS.max || (p === 'hard' && d.lv + 1 >= DS.max));
  const apply = (p, next) => {
    const r = SUC.dscChoose(s, p, next); if (!r.out || !r.out.ok) { onDone(run); return; }
    setHold(null); setRun({ ...run, s: r.state, out: { ...o, dsPick: { ...r.out, hp0: s.hp, st0: s.stress } } });
  };
  const choose = (p) => (willGrad(p) ? setHold(p) : apply(p));
  const rec = hold ? (SUC.dscRank(s.team, s.species).filter((x) => x !== d.i)[0]) : null;
  const cur = hold ? (Number.isInteger(nx) && nx !== d.i ? nx : rec) : null;
  const belt = msxDscBelt(who, lvNow); // 選んだあとは選んだあとの Lv(芯の値)
  const showBelt = !!mile || (res && res.pick === 'hard');
  const monImg = (m, style) => (!m ? null : Array.isArray(m.colors) && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function'
    ? <DyedMonsterImage baseId={m.species} src={msxMonImg(m.species)} masuColors={m.colors} alt="" draggable={false} className="mon" style={style}/> : <img className="mon" src={msxMonImg(m.species)} alt="" style={monsterArtStyle(msxMonImg(m.species), style)}/>);
  const sideI = who === 2 && d.i !== tgtI ? d.i : null;
  return (<div className="msx-dsc-ev" data-msx-dsc-ev={res ? `done-${res.pick}` : hold ? 'grad' : mile ? `mile${mile}` : 'open'} style={{ display: 'contents' }}>
    {res && Number.isFinite(res.hp0) ? <MsxBand s={s} v={v} ev={ev} hpFrom={res.hp0} stFrom={res.st0}/> : <MsxBand s={s} v={v} ev={ev}/>}
    <div className="v-scene" style={{ flex: '1 1 0' }}>
      <img className="bg" src={msxSceneBg(s.turn).bg} alt=""/><div className="sh"/>
      <img src={msxBody('atsu', res ? 'happy' : mile ? 'happy' : 'normal')} alt="" style={{ position: 'absolute', right: '-3%', bottom: '17%', height: '88%', width: '52%', objectFit: 'contain', objectPosition: 'right bottom' }}/>
      {sideI != null ? monImg(s.team[sideI], { left: '14%', bottom: '34%', height: '24%' }) : null}
      <div className="gr" style={{ left: '30%', bottom: 'calc(30% - 5px)' }}/>
      {monImg(hold && Number.isInteger(cur) ? s.team[cur] : res && Number.isInteger(res.ds2) ? s.team[res.ds2] : tgt, { left: '30%', bottom: '30%', height: '34%' })}
      <MsxEvHead kind="team" label={MSX_DSC_TEXT.name} title={hold ? '一人前' : res && Number.isInteger(res.ds2) ? '二番弟子' : `${who === 2 ? '二番弟子' : '弟子'} ${nm}`}/>
      {showBelt && !hold ? <div className={`msx-dsc-belt${res ? ' pop' : ''}`} style={{ '--bc': belt.c }} data-msx-dsc-belt={belt.key}><i aria-hidden="true"/>{belt.star ? '★' : ''}{belt.title}<small>{belt.n}帯</small></div> : null}
      <div className="v-talk">{lines.map((l, j) => <div key={j}><b className="msx-dsc-who">{l.w}</b>「{l.t}」</div>)}</div>
    </div>
    {hold ? (<>
      <div className="msx-dsc-pick msx-dsc-row" data-msx-dsc-next-pick={cur}>
        <span className="k">{cardIconNode(MSX_DSC_TEXT.icon, 16)} 二番弟子を迎える</span>
        <span className="dfc">{s.team.map((m, i) => <button type="button" key={i} className={`f${i === cur ? ' on' : ''}`} disabled={i === d.i} aria-pressed={i === cur} aria-label={msxDscName(m)} data-msx-dsc2-face={i} onClick={() => setNx(i)}>
          <img src={msxMonImg(m.species)} style={monsterArtStyle(msxMonImg(m.species))} alt=""/>{i === rec ? <u>⭐</u> : null}</button>)}</span>
        <small style={{ flexBasis: '100%' }}>{msxDscName(s.team[cur])}{cur === rec ? '(おすすめ)' : ''}{MSX_DSC_TECH[msxDscTechKey(s, cur)] ? `・技「${MSX_DSC_TECH[msxDscTechKey(s, cur)].n}」` : ''}</small>
      </div>
      <div className="v-ft" style={{ marginTop: 6 }}><button type="button" onClick={() => setHold(null)}>戻る</button><button type="button" className="go" onClick={() => apply(hold, cur)} data-msx-dsc2-ok>二番弟子にする ▶</button></div>
    </>) : res ? (<>
      <div className="v-log" data-msx-dsc-res={res.pick}>
        {res.pick === 'hard' ? <>{cardIconNode(MSX_DSC_TEXT.icon, 16)} {nm} <b className="gu">弟子Lv {res.lv}</b>・体力 −{DS.hardHp}</> : null}
        {res.pick === 'praise' ? <>{cardIconNode(MSX_DSC_TEXT.icon, 16)} {nm} 親密度 <b className="gu">+{DS.praiseBond}</b>・ストレス <b className="gu">−{DS.praiseStress}</b></> : null}
        {res.pick === 'trust' && MSX_DSC_TECH[res.tech] ? <>🥋 技「<b className="ga">{MSX_DSC_TECH[res.tech].n}</b>」{res.tk > 1 ? `が段${res.tk}に!` : 'を覚えた!'}<br/><small>{msxDscTechDesc(res.tech, res.tk)}(育成中ずっと)</small></> : null}
        {Number.isInteger(res.ds2) && s.team[res.ds2] ? <><br/>{cardIconNode(MSX_DSC_TEXT.icon, 16)} 二番弟子に <b className="ga">{msxDscName(s.team[res.ds2])}</b> を迎えた</> : null}
      </div>
      <div className="v-ft" style={{ marginTop: 6 }}><button type="button" className="go" onClick={() => onDone({ ...run, out: { ...o, dsPick: undefined } })} data-msx-dsc-next>次へ ▶</button></div>
    </>) : (
      <div className="v-opts">{choices.map((p) => <button key={p} type="button" className="v-opt" onClick={() => choose(p)} data-msx-dsc-pick={p}><span style={JA_LABEL_STYLE}>{jaWrap(label[p])}</span><small style={JA_LABEL_STYLE}>{jaWrap(fx(p))}</small></button>)}</div>
    )}
  </div>);
}

// 始める画面の確かめの段: 弟子を選ぶ行(押さなければ、おすすめの子のまま)
function MsxDscPickRow({ SUC, members, species, value, onChange }) {
  msxDscEnsureCss();
  if (!SUC || typeof SUC.dscRank !== 'function' || !Array.isArray(members) || !members.length) return null;
  const rec = SUC.dscRank(members, species)[0] || 0;
  const cur = Number.isInteger(value) && value >= 0 && value < members.length ? value : rec;
  const nm = (m) => (m.name && m.name !== m.species ? m.name : (typeof msxMonName === 'function' ? msxMonName(m.species) : m.species));
  const tk = members[cur] && Array.isArray(members[cur].top) ? MSX_DSC_TECH[members[cur].top[0]] : null;
  return <div className="v-sum msx-dsc-row" data-msx-dsc-pick={cur}>
    <span className="k">{cardIconNode(MSX_DSC_TEXT.icon, 16)} {MSX_DSC_TEXT.pickHead}</span>
    <span className="dfc">{members.map((m, i) => <button type="button" key={i} className={`f${i === cur ? ' on' : ''}`} aria-pressed={i === cur} aria-label={nm(m)} data-msx-dsc-face={i} onClick={() => onChange(i)}>
      <img src={typeof msxMonImg === 'function' ? msxMonImg(m.species) : ''} style={monsterArtStyle(typeof msxMonImg === 'function' ? msxMonImg(m.species) : '')} alt=""/>{i === rec ? <u>⭐</u> : null}</button>)}</span>
    <small className="v-sumsub" style={{ flexBasis: '100%' }}>{nm(members[cur])}{cur === rec ? '(おすすめ)' : ''}{tk ? `・技「${tk.n}」` : ''}。{MSX_DSC_TEXT.pickNote}</small>
  </div>;
}
