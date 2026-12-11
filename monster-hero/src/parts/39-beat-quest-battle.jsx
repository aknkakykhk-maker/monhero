// ==================== ビートクエストのターン制の戦いの部品(T1・2026-12-11) ====================
// クエストの画面(80-screen-rhythm-quest.jsx の BeatQuestScreen)の中で、戦いの途中だけ出す部品。画面そのものではないので 39 番台に置く
// 計算は 39-beat-quest-turn.jsx、戦いの状態(保存しない)は 80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE.battle。台帳 r1211-023・r1211-026。
// 画面: 上に敵(実装済みのマスモンの全身の絵・体力)・番の順(素早さ順・敵も含む)・3体のパーティ・下の板
//   味方の番 … 技を4つから選んで「この技で攻撃 ▶」→ 技の短い譜面(演奏画面)
//   敵の番   … 敵の技の予告(全体に少しずつ / 1体に大きく)→「防ぐ ▶」→ 敵の技の短い譜面
//   終わり   … 勝ち負け・与えたダメージ・経験値 →「戻る」
// 技を叩き終えて戻ると、直前の番の結果(成績・ダメージ / 防いだ割合・傷)と当たりの動きを出す。

const BEAT_QUEST_BATTLE_CSS = `
.mhqb-foe{position:relative;flex:1 0 200px;min-height:200px;border-radius:16px;border:1px solid #3b3566;background:radial-gradient(90% 70% at 50% 60%,#2a1650,#140f2a);overflow:hidden}
.mhqb-foe img.art{position:absolute;left:50%;bottom:0;height:92%;max-width:80%;transform:translateX(-50%);object-fit:contain}
.mhqb-foe img.art.hit{animation:mhqbHit .6s ease-out}
@keyframes mhqbHit{0%{filter:brightness(2.2)}20%{transform:translateX(calc(-50% - 10px))}40%{transform:translateX(calc(-50% + 8px))}60%{transform:translateX(calc(-50% - 4px))}100%{transform:translateX(-50%);filter:none}}
.mhqb-foe .tag{position:absolute;left:12px;top:12px;right:12px}
.mhqb-foe .tag b{font-size:16px;font-weight:900}
.mhqb-foe .tag small{margin-left:6px;font-size:11px;font-weight:700;color:#fca5a5}
.mhqb-hp{height:8px;margin-top:4px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.mhqb-hp i{display:block;height:100%}
.mhqb-num{font-size:11px;font-weight:700;color:#e2e8f0;font-variant-numeric:tabular-nums}
.mhqb-run{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-run .step{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-run .step img,.mhqb-run .step i{width:32px;height:32px;flex:0 0 32px;border-radius:8px;object-fit:cover;background:#140f2a}
.mhqb-run .step i{display:flex;align-items:center;justify-content:center;font-style:normal;font-size:16px;font-weight:900;color:#94a3b8}
.mhqb-run .step small{font-size:11px;font-weight:900;color:#cbd5e1;white-space:nowrap;line-height:1.3}
.mhqb-run .step.now{border:2px solid #fde047}
.mhqb-run .step.done{opacity:.55}
.mhqb-foe .tag small.k-elite{color:#d8b4fe}
.mhqb-foe .tag small.k-mimic{color:#fde047}
.mhqb-foe .tag small.k-minion{color:#cbd5e1}
.mhqb-order{display:flex;align-items:center;gap:4px;min-height:36px}
.mhqb-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:4px}
.mhqb-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.mhqb-order img.now{border:2px solid #fde047}
.mhqb-order img.foe{border-color:#f87171}
.mhqb-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-mem{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-mem.now{border:2px solid #fde047}
.mhqb-mem.down{opacity:.4}
.mhqb-mem.hurt{animation:mhqbHurt .5s ease-out}
@keyframes mhqbHurt{0%{background:#7f1d1d}30%{transform:translateX(-6px)}60%{transform:translateX(5px)}100%{transform:none;background:#1e1a36}}
.mhqb-mem img{width:44px;height:44px;border-radius:12px;object-fit:cover}
.mhqb-mem b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-mem .mhqb-hp{width:80%}
.mhqb-log{word-break:auto-phrase;padding:8px 12px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;font-size:13px;font-weight:900;text-align:center;line-height:1.5}
.mhqb-log.foe{border-color:#93c5fd}
.mhqb-log.ally{border-color:#fde047}
.mhqb-panel{display:flex;flex-direction:column;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.mhqb-panel h3{font-size:16px;font-weight:900}
.mhqb-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
.mhqb-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhqb-tech{min-height:52px;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-tech:active{transform:translateY(3px);box-shadow:none}
.mhqb-tech[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tech b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-tech b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-tech b i{font-style:normal;font-size:11px;color:#cbd5e1}
.mhqb-tech:disabled{opacity:.45;box-shadow:none}
.mhqb-tech small .cost{color:#cbd5e1}
.mhqb-tech small .cost i{font-style:normal}
@media (max-width:360px){.mhqb-tech small .cost{display:block}.mhqb-tech small .cost i{display:none}}
.mhqb-gut{width:80%;height:4px;border-radius:999px;background:#2a2450;overflow:hidden}
.mhqb-gut i{display:block;height:100%;background:#fbbf24}
.mhqb-panel .head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.mhqb-panel .head small{font-size:11px;font-weight:900;color:#fbbf24;white-space:nowrap}
.mhqb-acts{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px;align-items:end}
.mhqb-log.rest{border-color:#fbbf24}
.mhqb-tsheet{display:flex;flex-direction:column;gap:8px}
.mhqb-tsheet .who{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-tsheet .who button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:44px;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff}
.mhqb-tsheet .who button[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tsheet .who img{width:32px;height:32px;border-radius:8px;object-fit:cover}
.mhqb-tsheet .who b{font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-tsheet .cnt{font-size:13px;font-weight:900;display:flex;gap:8px;align-items:baseline}
.mhqb-tsheet .cnt small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhqb-tsheet .who b.eq{font-size:11px;color:#fde68a}
.mhqb-drops{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));grid-auto-rows:1fr;gap:8px}
.mhqb-gear{display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;border-left:4px solid;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-gear:active{transform:translateY(3px);box-shadow:none}
.mhqb-gear[aria-pressed="true"]{border-top:2px solid #fde047;border-right:2px solid #fde047;border-bottom:2px solid #fde047}
.mhqb-gear b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-gear b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-gear b i{font-style:normal;font-size:11px}
.mhqb-gear small{font-size:11px;font-weight:700;line-height:1.4;word-break:auto-phrase}
.mhqb-gear small.slot{color:#cbd5e1}
.mhqb-gear small.gain{color:#a7f3d0}
.mhqb-gear small.cost{color:#fca5a5}
.mhqb-tech small{display:block;font-size:11px;font-weight:700;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-act{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.mhqb-act img,.mhqb-act i{position:absolute;opacity:0}
.mhqb-act .beam{left:50%;bottom:0;width:18px;height:62%;margin-left:-9px;border-radius:999px;background:linear-gradient(#fff,#fde68a 40%,rgba(253,230,138,0));transform-origin:50% 100%;animation:mhqbBeam .9s ease-out forwards}
@keyframes mhqbBeam{0%{opacity:1;transform:scaleY(0)}35%{opacity:1;transform:scaleY(1)}100%{opacity:0;transform:scaleY(1) scaleX(3)}}
.mhqb-act .glow{left:50%;top:38%;width:180px;height:180px;margin:-90px 0 0 -90px;animation:mhqbPop .9s ease-out .3s forwards}
@keyframes mhqbPop{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.4)}}
.mhqb-act .slash{left:50%;top:40%;width:220px;height:220px;margin:-110px 0 0 -110px;animation:mhqbSlash .8s ease-out forwards}
.mhqb-act .slash.b{animation-delay:.15s}
@keyframes mhqbSlash{0%{opacity:1;transform:rotate(var(--r)) scale(.2)}40%{opacity:1;transform:rotate(var(--r)) scale(1)}100%{opacity:0;transform:rotate(var(--r)) scale(1.1)}}
.mhqb-act .dash{left:50%;bottom:-10%;width:120px;height:120px;margin-left:-60px;object-fit:contain;animation:mhqbDash .9s ease-in forwards}
@keyframes mhqbDash{0%{opacity:1;transform:translateY(0) scale(.6)}50%{opacity:1;transform:translateY(-60%) scale(1.5)}70%{opacity:1;transform:translateY(-55%) scale(1.4)}100%{opacity:0;transform:translateY(-40%) scale(1.2)}}
.mhqb-act .star{left:50%;top:40%;width:150px;height:150px;margin:-75px 0 0 -75px;animation:mhqbPop .6s ease-out .45s forwards}
.mhqb-act .mini{width:80px;height:80px;margin:-40px 0 0 -40px;animation:mhqbPop .45s ease-out forwards}
.mhqb-act .dot{left:50%;top:40%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:999px;background:#a7f3d0;box-shadow:0 0 10px #34d399;animation:mhqbDrain .9s ease-in forwards}
@keyframes mhqbDrain{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--x),var(--y))}}
.mhqb-act .orb{width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:999px;background:radial-gradient(circle,#fff7cc 0,#fdba74 35%,#f97316 60%,rgba(249,115,22,0) 72%);animation:mhqbOrb .7s ease-in forwards}
@keyframes mhqbOrb{0%{opacity:1;transform:translate(0,-140px) scale(.6)}100%{opacity:1;transform:translate(0,0) scale(1.2)}}
.mhqb-act .ring{width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:999px;border:4px solid #93c5fd;animation:mhqbPop .5s ease-out .65s forwards}
.mhqb-act .wave{left:-20%;right:-20%;top:-40px;height:60px;border-radius:999px;background:linear-gradient(90deg,rgba(249,115,22,0),#fb923c 30%,#fde68a 50%,#fb923c 70%,rgba(249,115,22,0));animation:mhqbWave .8s ease-in forwards}
@keyframes mhqbWave{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(160px)}}
@media (max-height:640px){.mhqb-order{display:none}.mhqb-foe{flex-basis:130px;min-height:130px}.mhqb-foe img.art{height:70%}.mhqb-run .step{padding:2px}.mhqb-run .step small{display:none}.mhqb-run .step img,.mhqb-run .step i{width:28px;height:28px;flex-basis:28px}}
`;

// 攻撃の動き(PLAN §7b・T2)。技を叩き終えて戻った直後に約1秒。成績が低いと小さく・薄く
//   味方: 精密 = 光線 / 会心 = 斬撃 / 重撃 = 体当たり(その子の全身の絵)/ 削り = 吸い取り(光の粒が戻る)/ 省エネ = 連打(小さな当たり3回)
//   敵: 全体の技 = 炎の波がパーティを通る / 1体の技 = 火の玉がその子へ。防いだ割合で青い盾の輪
const BEAT_QUEST_FX = 'images/fx/battle/';
const BeatQuestAllyAct = ({ log, sp }) => {
  if (!log || log.k !== 'ally') return null;
  const sc = 0.55 + 0.45 * (log.rate / 100);
  const body = (() => {
    if (log.habit === 'sure') return <><i className="beam" /><img className="glow" src={`${BEAT_QUEST_FX}holy-glow.webp`} alt="" /></>;
    if (log.habit === 'crit') return <><img className="slash" style={{ '--r': '-35deg' }} src={`${BEAT_QUEST_FX}slash-cyan.webp`} alt="" /><img className="slash b" style={{ '--r': '35deg' }} src={`${BEAT_QUEST_FX}slash-cyan.webp`} alt="" /><img className="glow" src={`${BEAT_QUEST_FX}sparkle-cyan.webp`} alt="" /></>;
    if (log.habit === 'heavy') return <><img className="dash" src={beatQuestMonImg(sp)} alt="" /><img className="star" src={`${BEAT_QUEST_FX}toon-star.webp`} alt="" /></>;
    if (log.habit === 'drain') return <>{[[-80, 120], [-30, 150], [20, 140], [70, 120], [0, 170]].map(([x, y], k) => <i key={k} className="dot" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${k * 0.08}s` }} />)}<img className="glow" src={`${BEAT_QUEST_FX}leaf-green.webp`} alt="" /></>;
    return <>{[[38, 34], [58, 46], [46, 30]].map(([l, t], k) => <img key={k} className="mini" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${k * 0.18}s` }} src={`${BEAT_QUEST_FX}toon-star.webp`} alt="" />)}</>;
  })();
  return <div data-beat-quest-act={log.habit || 'eco'} className="mhqb-act" style={{ transform: `scale(${sc})`, opacity: 0.6 + 0.4 * (log.rate / 100) }}>{body}</div>;
};
const BeatQuestFoeAct = ({ log, aim }) => {
  if (!log || log.k !== 'foe') return null;
  const ring = log.rate >= 50;
  if (log.target === 'all') return <div data-beat-quest-act="wave" className="mhqb-act"><i className="wave" />{ring ? [17, 50, 83].map((x) => <i key={x} className="ring" style={{ left: `${x}%`, top: '40%' }} />) : null}</div>;
  const x = [17, 50, 83][aim >= 0 ? aim : 1];
  return <div data-beat-quest-act="orb" className="mhqb-act"><i className="orb" style={{ left: `${x}%`, top: '40%' }} />{ring ? <i className="ring" style={{ left: `${x}%`, top: '40%' }} /> : null}</div>;
};

// 演奏中の帯(ターン制のときだけ・判定線の下)。だれの何の技かと、攻撃か防ぐか。譜面の上には何も重ねない
const BeatQuestTurnFx = ({ quest }) => {
  if (!quest || !quest.turn || !quest.label) return null;
  const foe = !!quest.foe;
  return (
    <div data-beat-quest-turn-band aria-hidden="true" style={{ position: 'absolute', left: 12, right: 12, bottom: 'calc(var(--mh-sa-bottom,0px) + 10px)', zIndex: 30, pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: 8, padding: '4px 10px', borderRadius: 12, background: foe ? 'rgba(127,29,29,.9)' : 'rgba(10,8,24,.86)', border: `1px solid ${foe ? '#fca5a5' : '#fde047'}` }}>
      {quest.face ? <img src={quest.face} alt="" style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', flex: '0 0 32px' }} /> : null}
      <span style={{ minWidth: 0, color: '#fff', font: '900 13px/1.3 sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{quest.label}</span>
    </div>
  );
};

const beatQuestMonImg = (sp) => { const m = beatQuestMonOf(sp); return m ? m.imgUrl || '' : ''; };

// ── 装備の札(③)。名前・レア度・枠・得・引き換え(無ければ「—」)の同じ4行。左の色の帯がレア度 ──
const BeatQuestGearCard = ({ base, on = false, owner = '', onClick }) => {
  if (!base) return null;
  const r = BEAT_QUEST_RARITY_BY_ID[base.rarity] || BEAT_QUEST_RARITIES[0];
  const slot = BEAT_QUEST_GEAR_SLOTS.find((x) => x.id === base.slot);
  return (
    <button type="button" className="mhqb-gear" aria-pressed={on} style={{ borderLeftColor: r.color }} onClick={onClick}>
      <b><em>{base.name}</em><i style={{ color: r.color }}>{r.name}</i></b>
      <small className="slot">{slot ? slot.name : ''}{owner ? `・${owner}` : ''}</small>
      <small className="gain">{base.gain}</small>
      <small className="cost">{base.cost || '—'}</small>
    </button>
  );
};
// 装備の窓(③)。上で3体を選び、枠を選び、持ち物から付ける(もう一度押すと外す)
const BeatQuestGearSheet = ({ st, onClose }) => {
  const [slot, setSlot] = React.useState(0);
  const [part, setPart] = React.useState('weapon');
  const party = st.party, m = party.members[slot] || party.members[0], key = beatQuestMemberKey(m);
  const mine = (st.loadout && st.loadout[key]) || {};
  const ownerOf = (uid) => { const k = Object.keys(st.loadout || {}).find((x) => Object.values(st.loadout[x]).includes(uid)); if (!k || k === key) return ''; const mm = party.members.find((x) => beatQuestMemberKey(x) === k); return mm ? (mm.name || beatQuestMonName(mm.sp)) : 'ほかのマスモン'; };
  const items = st.gear.items.filter((it) => BEAT_QUEST_GEAR_BY_ID[it.base] && BEAT_QUEST_GEAR_BY_ID[it.base].slot === part);
  return (
    <ModalSheet title="装備" onClose={onClose}>
      <style>{BEAT_QUEST_BATTLE_CSS}</style>
      <div data-beat-quest-gear-sheet className="mhqb-tsheet">
        <div className="who">
          {party.members.map((x, i) => (
            <button key={i} type="button" aria-pressed={i === slot} onClick={() => setSlot(i)}>
              <img src={beatQuestFaceSrc(x.sp)} alt="" draggable={false} /><b>{x.name || beatQuestMonName(x.sp)}</b>
            </button>
          ))}
        </div>
        <div className="who">
          {BEAT_QUEST_GEAR_SLOTS.map((g) => {
            const it = st.gear.items.find((x) => x.uid === mine[g.id]); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
            return <button key={g.id} type="button" aria-pressed={part === g.id} onClick={() => setPart(g.id)}><b>{g.name}</b><b className="eq">{b ? b.name : 'なし'}</b></button>;
          })}
        </div>
        {items.length ? (
          <div className="mhqb-drops">
            {items.map((it) => <BeatQuestGearCard key={it.uid} base={BEAT_QUEST_GEAR_BY_ID[it.base]} on={mine[part] === it.uid} owner={ownerOf(it.uid)} onClick={() => { void beatQuestEquip(key, part, mine[part] === it.uid ? null : it.uid); }} />)}
          </div>
        ) : <p className="cnt"><small>この枠の装備はまだ無い。遠征の落とし物で手に入る</small></p>}
      </div>
    </ModalSheet>
  );
};

// ── 技の付け替えの窓(②)。3体を上で選び、覚えた技から4つまで付ける。押すたびに覚える(種族ごと) ──
const BeatQuestTechSheet = ({ party, onClose }) => {
  const [slot, setSlot] = React.useState(0);
  const m = party.members[slot] || party.members[0];
  const lv = beatQuestLevelOf(m.exp).lv;
  const key = beatQuestMemberKey(m);
  const on = beatQuestLoadout(m.sp, lv, party.techs && party.techs[key]).map((t) => t.id);
  const all = [...beatQuestTechsOf(m.sp)].sort((a, b) => a.rank - b.rank || a.power - b.power);
  const toggle = (t) => {
    if (on.includes(t.id)) { if (on.length > 1) void beatQuestSetTechs(key, on.filter((x) => x !== t.id)); return; }
    if (on.length < BEAT_QUEST_TECH_MAX) void beatQuestSetTechs(key, [...on, t.id]);
  };
  return (
    <ModalSheet title="技の付け替え" onClose={onClose}>
      <style>{BEAT_QUEST_BATTLE_CSS}</style>
      <div data-beat-quest-tech-sheet className="mhqb-tsheet">
        <div className="who">
          {party.members.map((x, i) => (
            <button key={i} type="button" aria-pressed={i === slot} onClick={() => setSlot(i)}>
              <img src={beatQuestFaceSrc(x.sp)} alt="" draggable={false} /><b>{x.name || beatQuestMonName(x.sp)}</b>
            </button>
          ))}
        </div>
        <p className="cnt">付けた技 {on.length} / {BEAT_QUEST_TECH_MAX}<small>{on.length >= BEAT_QUEST_TECH_MAX ? '外してから付ける' : ''}</small></p>
        <div className="mhqb-techs">
          {all.map((t) => {
            const need = BEAT_QUEST_RANK_LV[t.rank] || 99, learned = lv >= need, sel = on.includes(t.id);
            return (
              <button key={t.id} type="button" className="mhqb-tech" aria-pressed={sel} disabled={!learned} onClick={() => toggle(t)}>
                <b><em>{t.name}</em><i>{'★'.repeat(beatQuestTechStars(t))}</i></b>
                <small>{learned ? <>威力 {t.power}・{BEAT_QUEST_HABIT_NAME[t.habit] || ''}<span className="cost"><i>・</i>ガッツ {beatQuestTechCost(t)}</span></> : `Lv.${need} で覚える`}</small>
              </button>
            );
          })}
        </div>
      </div>
    </ModalSheet>
  );
};

const BeatQuestBattle = ({ st, onBack, onPlay }) => {
  const b = st.battle;
  const boss0 = BEAT_QUEST_TURN_BOSSES.find((x) => x.id === b.bossId) || beatQuestTurnWeeklyBoss();
  const boss = { ...boss0, songId: b.songId || boss0.songId }; // 譜面の音は遠征のあいだ今週のボスの曲
  const run = b.run || null;
  const kind = BEAT_QUEST_RUN_KINDS[b.foe.kind || 'boss'] || BEAT_QUEST_RUN_KINDS.boss;
  const now = beatQuestTurnNow(b);
  const [pick, setPick] = React.useState(0);
  const mem0 = now && now.who === 'ally' ? b.members[now.i] : null;
  const gutsOf = (m) => (Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX);
  const canUse = (m, t) => !!t && beatQuestTechCost(t) <= gutsOf(m);
  React.useEffect(() => {
    const list = mem0 ? mem0.techs.map((id) => beatQuestTechById(mem0.sp, id)).filter(Boolean) : [];
    const k = list.findIndex((t) => canUse(mem0, t)); setPick(k >= 0 ? k : -1);
  }, [now && now.who, now && now.i, b.round, b.log.length]);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const diffId = BEAT_QUEST_TIER_DIFF[b.tier] || 'HARD';
  const difficulty = typeof RHYTHM_DIFFICULTIES !== 'undefined' ? RHYTHM_DIFFICULTIES.find((d) => d.id === diffId) : null;
  const play = (tech, foe) => {
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId, !!(foe && b.foe.drained));
    if (!ts || !difficulty) return;
    const who = foe ? b.foe : b.members[now.i];
    const label = foe ? `${b.foe.name}の「${tech.name}」 叩いて防ぐ` : `${who.name || beatQuestMonName(who.sp)}の「${tech.name}」 叩いて攻撃`;
    onPlay(ts.song, difficulty, { damageScale: 1, quest: { turn: true, atMs: ts.atMs, techId: foe ? null : tech.id, label, foe: !!foe, face: beatQuestFaceSrc(who.sp) } });
  };
  const back = () => { void beatQuestTurnClose(); onBack(); };
  const mem = now && now.who === 'ally' ? b.members[now.i] : null;
  const techs = mem ? mem.techs.map((id) => beatQuestTechById(mem.sp, id)).filter(Boolean) : [];
  const foeTech = now && now.who === 'foe' ? beatQuestFoeTechNow(b) : null;
  const aim = foeTech && beatQuestTechTarget(foeTech) === 'one' ? beatQuestFoeAim(b) : -1;
  const nameOf = (m) => m.name || beatQuestMonName(m.sp);
  const orderIcons = (b.over ? [] : b.queue).map((q, k) => (q.who === 'foe'
    ? <img key={`f${k}`} className={`foe${k === 0 ? ' now' : ''}`} src={beatQuestFaceSrc(b.foe.sp)} alt="" />
    : <img key={`a${k}`} className={k === 0 ? 'now' : ''} src={beatQuestFaceSrc(b.members[q.i].sp)} alt="" />));
  return (
    <div data-mh-screen data-beat-quest data-beat-quest-battle className="mhbq"><style>{BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS}</style>
      <div style={{ padding: '8px 16px 0' }}><ScreenHead title="ビートクエスト" onBack={back} backLabel="ダンジョンへ" compact /></div>
      <div className="mhbq-body overflow-y-auto">
        {run ? (
          <div data-beat-quest-run className="mhqb-run">
            {run.foes.map((f, k) => {
              const state = k < run.step ? 'done' : k === run.step ? 'now' : 'next';
              const open = state !== 'next' || f.kind === 'boss';
              return (
                <div key={k} className={`step ${state}`}>
                  {open ? <img src={beatQuestFaceSrc(f.sp)} alt="" draggable={false} /> : <i>?</i>}
                  <small>{open ? (BEAT_QUEST_RUN_KINDS[f.kind] || {}).label : '—'}</small>
                </div>
              );
            })}
          </div>
        ) : null}
        <div data-beat-quest-foe className="mhqb-foe">
          <img key={`art${b.log.length}`} className={`art${last && last.k === 'ally' ? ' hit' : ''}`} src={beatQuestMonImg(b.foe.sp)} alt="" draggable={false} />
          <BeatQuestAllyAct key={`act${b.log.length}`} log={last} sp={last && last.k === 'ally' ? b.members[last.i].sp : ''} />
          <div className="tag"><b>{b.foe.name}</b><small className={`k-${b.foe.kind || 'boss'}`}>{kind.label}・ラウンド {b.round}</small>
            <div className="mhqb-hp"><i style={{ width: `${(b.foe.hp / b.foe.hpMax) * 100}%`, background: '#ef4444' }} /></div>
            <div className="mhqb-num">{b.foe.hp.toLocaleString()} / {b.foe.hpMax.toLocaleString()}</div></div>
        </div>
        {orderIcons.length ? <div data-beat-quest-order className="mhqb-order"><small>番の順</small>{orderIcons}</div> : null}
        <div className="mhqb-party" style={{ position: 'relative' }}>
          <BeatQuestFoeAct key={`fact${b.log.length}`} log={last} aim={last && last.k === 'foe' ? last.aim : -1} />
          {b.members.map((m, i) => (
            <div key={`${i}-${b.log.length}`} className={`mhqb-mem${now && now.who === 'ally' && now.i === i ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${last && last.k === 'foe' && last.v > 0 && (last.target === 'all' || last.aim === i) ? ' hurt' : ''}`}>
              {m.colors && typeof BeatQuestMemberArt === 'function' ? <BeatQuestMemberArt m={m} color="#3b3566" /> : <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />}
              <b>{nameOf(m)}</b>
              <div className="mhqb-hp"><i style={{ width: `${(m.hp / m.hpMax) * 100}%`, background: '#34d399' }} /></div>
              <span className="mhqb-num">{m.hp} / {m.hpMax}</span>
              <div className="mhqb-gut" aria-label={`ガッツ ${gutsOf(m)}`}><i style={{ width: `${gutsOf(m)}%` }} /></div>
            </div>
          ))}
        </div>
        {last ? (
          <p data-beat-quest-log className={`mhqb-log ${last.k}`}>
            {last.k === 'rest' ? `${nameOf(b.members[last.i])}はガッツをためた(+${last.v})`
              : last.k === 'heal' ? `「${last.tech}」 成績 ${last.rate}% → 全員の体力 +${last.v}`
              : last.k === 'ally' ? `${last.crit ? '会心! ' : ''}「${last.tech}」 成績 ${last.rate}% → ${last.v.toLocaleString()} ダメージ${last.drain ? '・敵を弱らせた' : ''}${last.streak ? `・連打 ${last.streak}` : ''}`
                : `${last.drained ? '弱った' : ''}「${last.tech}」を ${last.rate}% 防いだ → 傷 ${last.v}`}
          </p>
        ) : null}
      </div>
      <div className="mhqb-panel">
        {b.over && run && Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? (<>
          <h3 data-beat-quest-over>{b.over === 'win' ? `${b.foe.name} 撃破!${b.foe.kind === 'mimic' ? ' 宝箱だった' : ''}` : `パーティが倒れた(${run.step + 1}戦目)`}</h3>
          <p className="mhqb-num">落とし物を1つ選ぶ</p>
          <div data-beat-quest-drops className="mhqb-drops">
            {run.drop.map((id) => <BeatQuestGearCard key={id} base={BEAT_QUEST_GEAR_BY_ID[id]} onClick={() => { void beatQuestTakeDrop(id); }} />)}
          </div>
        </>) : b.over && run && !run.ended ? (<>
          <h3 data-beat-quest-over>{b.foe.name} 撃破!</h3>
          <p className="mhqb-num">{run.dropTaken ? `${BEAT_QUEST_GEAR_BY_ID[run.dropTaken].name}を手に入れた・` : ''}経験値 +{run.gained}・次の戦いの前に体力が少し戻る</p>
          <PlateButton data-beat-quest-next onClick={() => { void beatQuestRunAdvance(); }}>次の戦いへ ▶</PlateButton>
        </>) : b.over ? (<>
          <h3 data-beat-quest-over>{b.over === 'win' ? `${b.foe.name} 撃破! 遠征成功` : `パーティが倒れた(${run ? run.step + 1 : 1}戦目)`}</h3>
          <p className="mhqb-num">{run && run.dropTaken ? `${BEAT_QUEST_GEAR_BY_ID[run.dropTaken].name}を手に入れた・` : ''}ボスへのダメージ {(st.last ? st.last.dealt : b.dealt).toLocaleString()}{st.last && st.last.newBest ? '(今週の最大を更新)' : ''}・経験値 +{st.last ? st.last.exp : 0}</p>
          <PlateButton data-beat-quest-close onClick={() => { void beatQuestTurnClose(); }}>戻る</PlateButton>
        </>) : mem ? (<>
          <div className="head"><h3>{nameOf(mem)}の番</h3><small>ガッツ {gutsOf(mem)}</small></div>
          <div data-beat-quest-techs className="mhqb-techs">
            {techs.map((t, k) => (
              <button key={t.id} type="button" className="mhqb-tech" aria-pressed={pick === k} disabled={!canUse(mem, t)} onClick={() => setPick(k)}>
                <b><em>{t.name}</em><i>{'★'.repeat(beatQuestTechStars(t))}</i></b>
                <small>威力 {t.power}・{BEAT_QUEST_HABIT_NAME[t.habit] || ''}<span className="cost"><i>・</i>ガッツ {beatQuestTechCost(t)}</span></small>
              </button>
            ))}
          </div>
          <div className="mhqb-acts">
            <PlateButton thin data-beat-quest-rest onClick={() => { void beatQuestTurnRest(); }}>ためる</PlateButton>
            <PlateButton data-beat-quest-attack disabled={!techs[pick] || !canUse(mem, techs[pick])} onClick={() => play(techs[pick], false)}>この技で攻撃 ▶</PlateButton>
          </div>
        </>) : foeTech ? (<>
          <h3>{b.foe.name}の「{foeTech.name}」</h3>
          <p className="warn">{aim >= 0 ? `${nameOf(b.members[aim])}に大きく` : '全員に少しずつ'}・叩いた成績で防ぐ{b.foe.drained ? '(弱って短い)' : ''}</p>
          <PlateButton data-beat-quest-guard onClick={() => play(foeTech, true)}>防ぐ ▶</PlateButton>
        </>) : null}
      </div>
    </div>
  );
};
