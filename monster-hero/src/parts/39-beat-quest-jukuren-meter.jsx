// ── ビートクエスト: 武器の熟練の、戦いの画面に出す数 ── たまる物の印(刀の「剣気」など)と、追い打ちの数。数を読んで見せるだけ(計算は 39-beat-quest-jukuren-fight.jsx)
//   どれも st.jk がある時だけ。公開の印が切の間は st.jk が無いので、何も出ない
// 種類 → [画面に出す言葉, (S, p, 立っている仲間の数) → [今の数, 最大の数]]。数でたまらない4種類(槍・大剣・扇・タクト)は出さない。剣は数でなく、いまの型を字で
const BEAT_QUEST_JUKUREN_METER = Object.freeze({
  katana: ['剣気', (S, p) => [S.ki, p[50] ? 3 : p[30] ? 4 : 5]], gauntlet: ['受け', (S, p) => [S.u, p[43] ? 7 : 5]], bell: ['余韻', (S) => [S.yo, 3]], bow: ['狙い', (S) => [S.a, 4]],
  axe: ['ひび', (S, p) => [S.cr, p.max]], hammer: ['足止め', (S, p) => [S.c, p.max]], whip: ['縄', (S, p) => [S.rp, p.max]], scythe: ['魂', (S, p) => [S.za, p.max]], dagger: ['足取り', (S, p) => [S.za, p.max]],
  cannon: ['火薬', (S, p) => [S.za, p.max]], flag: ['士気', (S, p) => [S.za, p.max]], chakram: ['輪', (S, p) => [S.za, p.max]], stick: ['拍', (S, p) => [S.za, p.need || p.max]], knuckle: ['のり', (S, p) => [S.za, p.max]],
  claw: ['傷', (S, p) => [S.wd, p.max]], staff: ['色', (S) => [(S.el || []).length, 3]], tome: ['頁', (S, p) => [S.za, p.max]], mirror: ['写し', (S, p) => [(S.zm || []).length, p.max]], flute: ['合奏', (S, p, up) => [(S.cz || []).length, up]],
  sword: ['型', (S) => ({ text: S.zt === 'g' ? '守り' : '攻め' })],
});
// その隊員の印 [{ k, word, n, max, full, text }]。持って出た種類の全部(技の極めで使うだけの種類は、たまらないので出さない)
const beatQuestJukurenMeters = (b, i) => {
  if (!b || !b.jk) return []; const up = b.members.filter((m) => m.hp > 0).length;
  return b.jk.filter((o) => o.i === i && !o.bare && BEAT_QUEST_JUKUREN_METER[o.k]).map((o) => {
    const [word, of] = BEAT_QUEST_JUKUREN_METER[o.k], v = of(o.S, beatQuestJukurenP(o.k, o.lv, o.won), up); if (v.text) return { k: o.k, word, text: v.text, n: 0, max: 0, full: false };
    const max = Math.max(1, Number(v[1]) || 1), n = Math.max(0, Math.min(max, Math.round(Number(v[0]) || 0))); return { k: o.k, word, n, max, full: n >= max };
  });
};
// 印の見せ方は2案(社長が選ぶまで): 'a' 隊の欄の名前の右に、全員の分を絵と数で / 'b' 舞台の左上の札(「苦手」「次の攻撃」)の並びに、いまの番の子の分を言葉と数で。どちらも、ほかの物の場所を取らない
const BEAT_QUEST_JUKUREN_METER_LOOK = 'b', beatQuestJukurenMeterLook = () => (typeof window !== 'undefined' && /^[ab]$/.test(window.__mhBeatQuestJukurenMeter || '') ? window.__mhBeatQuestJukurenMeter : BEAT_QUEST_JUKUREN_METER_LOOK);
const beatQuestJukurenMeterSay = (x) => (x.text ? `${x.word} ${x.text}` : `${x.word} ${x.n}/${x.max}`);
// 案a: 隊の欄。1体に1つ(いちばんたまっている物。横の画面は2つまで)
const BeatQuestJukurenMini = ({ b, i }) => {
  const L = beatQuestJukurenMeters(b, i).filter((x) => x.max).sort((x, y) => y.n / y.max - x.n / x.max).slice(0, 2); if (!L.length) return null;
  return <span className="bqjm-a" data-bq-jukuren-meter="a">{L.map((x) => <span key={x.k} className={x.full ? 'full' : ''} role="img" aria-label={beatQuestJukurenMeterSay(x)}><img src={beatQuestJukurenArt(x.k, 1)} alt="" draggable={false} /><em>{x.n}</em></span>)}</span>;
};
// 案b: 舞台の左上の札の並び。0の物は出さない(何も無い所に「0」を並べない)
const beatQuestJukurenTags = (b, i) => beatQuestJukurenMeters(b, i).filter((x) => x.text || x.n > 0).map((x) => <span key={x.k} className={`tag bqjm-t${x.full ? ' full' : ''}`} data-bq-jukuren-meter="b"><img src={beatQuestJukurenArt(x.k, 1)} alt="" draggable={false} />{x.word} <b>{x.text || `${x.n}/${x.max}`}</b></span>);
// ── 追い打ち ── 記録 log[].jk = [{ k: 武器の種類, v: ダメージ }]
const BEAT_QUEST_JUKUREN_CHASE = Object.freeze({ bell: '追い音', bow: '追い矢', stick: '総打ち', whip: '縄の食い込み', claw: '傷の痛み', tome: '頁の声' });
const beatQuestJukurenChase = (l) => { const o = new Map(); for (const { k, v } of (l && Array.isArray(l.jk) && l.jk) || []) if (v > 0) o.set(k, (o.get(k) || 0) + v); return [...o].map(([k, v]) => ({ k, v, word: BEAT_QUEST_JUKUREN_CHASE[k] || '追い打ち' })); };
const beatQuestJukurenLogText = (l) => beatQuestJukurenChase(l).map((x) => `・${x.word} ${x.v.toLocaleString()}`).join('');
// 場面が終わって戦いの画面に戻った時に、敵の足もとへ1.8秒。見込みの札のすぐ上に置く(敵の顔と、順番の顔を隠さない。札の高さは中身で変わるので、その場で測る)
const BeatQuestJukurenHit = ({ b }) => { const L = beatQuestJukurenChase(b.log[b.log.length - 1]), ref = React.useRef(null), n = b.log.length;
  React.useLayoutEffect(() => { const e = ref.current, f = e && e.offsetParent, t = f && [...f.querySelectorAll('.bqp-pred,.bqp-plate')].filter((x) => x.offsetParent === f && x.offsetHeight && x.offsetTop > f.clientHeight * 0.4).map((x) => x.offsetTop); if (t && t.length) e.style.bottom = `${Math.round(f.clientHeight - Math.min(...t) + 3)}px`; }, [n]);
  return L.length ? <div key={n} ref={ref} className="bqjm-hit" data-bq-jukuren-chase role="status">{L.map((x) => <p key={x.k}><small>{x.word}</small><b>{x.v.toLocaleString()}</b></p>)}</div> : null; };
const BEAT_QUEST_JUKUREN_METER_CSS = `
.bqjm-a{margin-left:auto;flex:none;display:inline-flex;gap:3px}.bqjm-a>span{display:inline-flex;align-items:center;gap:1px;height:16px;padding:0 4px 0 1px;background:#2a2019;border-radius:3px;color:#fff1cd}.bqjm-a img{width:14px;height:14px;object-fit:contain}.bqjm-a em{font:900 12px/16px sans-serif;font-variant-numeric:tabular-nums}.bqjm-a>.full{background:#f0c765;color:#2c1a0c}
.bqp-mem .nm:has(.bqjm-a) small{display:none}.bqp-main:not(.bqp-wide) .bqp-mem .nm:has(.bqjm-a){position:relative;padding-right:27px}.bqp-main:not(.bqp-wide) .bqp-mem .bqjm-a{position:absolute;right:0;top:0}.bqp-main:not(.bqp-wide) .bqjm-a>span:nth-child(n+2){display:none}
.bqp-sub .bqjm-t.bqjm-t{display:inline-flex;align-items:center;gap:3px}.bqjm-t img{width:15px;height:15px;object-fit:contain}.bqp-sub .bqjm-t.full{color:#ffe08a;outline:1px solid #f0c765}.bqp-sub .bqjm-t.full b{color:#ffe08a}
.bqjm-hit{position:absolute;right:8px;bottom:30%;z-index:30;display:flex;flex-wrap:wrap;gap:0 10px;justify-content:flex-end;pointer-events:none;animation:bqjmHit 1.8s ease-out both}.bqjm-hit p{display:flex;align-items:baseline;gap:5px;margin:0;color:#fff;font-weight:900;text-shadow:0 0 3px #4a1008,0 2px 0 #4a1008,0 0 6px #000}.bqjm-hit small{font-size:12px;color:#ffe08a}.bqjm-hit b{font:900 22px/24px var(--bq-serif,serif);font-variant-numeric:tabular-nums}
@keyframes bqjmHit{0%{opacity:0;transform:translateY(10px)}10%{opacity:1;transform:none}80%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-8px)}}
@media(prefers-reduced-motion:reduce){.bqjm-hit{animation:bqjmStay 1.8s step-end both}}@keyframes bqjmStay{0%{opacity:1}100%{opacity:0}}
`;
