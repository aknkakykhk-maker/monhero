// ── ビートクエストの画面で共通に使う部品(土3・r1226-287「土台から直して」) ──
//   置く時は、その画面に <BeatQuestKitStyle /> を1つ置く(2つ置いても見た目は同じ)。どの親の中でも同じに見えるように、CSS は bqk- だけに掛ける
//   ・BeatQuestDelta      差の印(▲緑 / ▼赤 + 数)
//   ・BeatQuestPower      技の威力の目安(5段)
//   ・BeatQuestTechCard   説明の札(技1つ: 名前・威力・何をする技か・だれに効くか)
//   ・BeatQuestEffectLine 説明の帯(だれの効果か・短い文・続くラウンド)
//   ・BeatQuestCompare    見比べ(今と候補)/ BeatQuestScore 数の移り変わり(1,145 → 1,225 ▲80)
//   ・BeatQuestLock       錠前と鎖(まだ開いていない物)
//   ・BeatQuestKitGo   決める金のボタン / BeatQuestKitSub ふつうのボタン
//   紙の上に置く時は、親か部品に className="bqk-paper"(濃い字に替わる)
const BQK_LOCK_ART = 'images/ui/beat-quest-gear/lock.webp';
// d … 増えた数(マイナスは減った数)。good … 1 は増えると良い・-1 は減ると良い(ガッツなど)・0 は良し悪し無し。zero … 差が無い時に ±0 を出す
const BeatQuestDelta = ({ d, good = 1, unit = '', zero = false }) => {
  const v = Math.round((Number(d) || 0) * 10) / 10; if (!v) return zero ? <em className="bqk-d eq">±0</em> : null;
  return <em className={`bqk-d ${!good ? 'eq' : v * good > 0 ? 'up' : 'dn'}`}>{v > 0 ? '▲' : '▼'}{Math.abs(v).toLocaleString()}{unit}</em>;
};
// 1つの技を、どの画面でも同じ言葉で見せる元 { name, say 何をする技か, tags だれに何を [色, 字], power 威力(攻撃しない技は 0), help }。中身は役割の表(BEAT_QUEST_ARM_ROLES)と型の言葉から出す
//   help … 味方だけを助ける技。威力の代わりに「攻撃しない」と出す
// 役割の印は5つだけ(攻撃・弱体・守り・回復・応援)。武器の技は役割の表の数字から、自分の技は型から決める。どの画面でも、ここで決めた同じ印を出す
const BQK_ROLES = Object.freeze({
  atk: Object.freeze({ name: '攻撃', art: 'images/beat-quest-weapons/sword-U.webp' }), weak: Object.freeze({ name: '弱体', art: 'images/beat-quest-armor/chest-mask-R.webp' }),
  guard: Object.freeze({ name: '守り', art: 'images/beat-quest-armor/chest-shield-U.webp' }), heal: Object.freeze({ name: '回復', art: 'images/beat-quest-armor/charm-flower-U.webp' }), cheer: Object.freeze({ name: '応援', art: 'images/beat-quest-armor/charm-horn-L.webp' })
});
const BQK_ATK_POWER = 16; // 威力がこれより小さい支える技には「攻撃」の印を付けない(何のための武器かが分かるように)
const beatQuestKitRoles = (t) => {
  if (!t) return []; if (t.from !== 'arm') return t.habit === 'drain' ? ['atk', 'weak'] : ['atk'];
  const R = beatQuestArmRoleOf(t.form, t.by, t.line) || {}, has = (l) => l.some((k) => R[k]), out = [];
  if (has(['heal', 'regen', 'revive'])) out.push('heal'); if (has(['wall', 'cover', 'defUp'])) out.push('guard');
  if (has(['atkUp', 'longBuff', 'elWeak', 'teamGuts'])) out.push('cheer'); if (has(['defDown', 'atkDown', 'stagger', 'longWeak'])) out.push('weak');
  return (!t.help && (Number(t.power) >= BQK_ATK_POWER || !out.length) ? ['atk', ...out] : out).slice(0, 2);
};
const BeatQuestRoles = ({ list, bare = false }) => (list && list.length ? <span className={`bqk-roles${bare ? ' bare' : ''}`}>{list.map((k) => <i key={k} className={k} data-beat-quest-role={k} {...(bare ? { role: 'img', 'aria-label': BQK_ROLES[k].name } : {})}><u aria-hidden="true"><img src={BQK_ROLES[k].art} alt="" draggable={false} /></u>{bare ? null : BQK_ROLES[k].name}</i>)}</span> : null);
const beatQuestKitTech = (t) => (t ? { name: t.name, say: (t.from === 'arm' ? t.say : beatQuestHabitText(t.habit)) || (t.help ? '味方を助ける' : '敵にダメージ'), roles: beatQuestKitRoles(t), rank: beatQuestTechRank(t), guts: beatQuestTechCost(t), power: t.help ? 0 : Number(t.power) || 0, help: !!t.help } : null);
const BQK_POWER_AT = Object.freeze([11, 16, 21, 27]); // 威力の目安の区切り(2〜5段)
const beatQuestPowerStep = (v) => BQK_POWER_AT.filter((x) => v >= x).length + 1;
const BeatQuestPower = ({ T }) => (!T ? null : T.help ? <span className="bqk-pw help">攻撃しない</span>
  : <span className="bqk-pw" aria-label={`威力 ${beatQuestPowText(T)}`}>威力<span className="pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= beatQuestPowerStep(T.power) ? 'on' : ''} />)}</span></span>);
// 技の1行(紙の札)。n … 戦いのボタンの番号 / art … 武器の絵(自分の技はモンスターの顔)/ lead … 名前の上の小さい字(武器の名前など)/ stat … 威力とガッツも出す
const BeatQuestTechStrip = ({ n = 0, slot = '', art = null, lead = '', T, stat = false, className = '', children, ...rest }) => (
  <button type="button" {...rest} className={`bqk-strip${className ? ` ${className}` : ''}`}>
    <span className="n">{n ? <i>{n}</i> : null}{slot ? <small>{slot}</small> : null}</span><span className="ic">{art}</span>
    <span className="tx">{lead ? <small className="ld">{lead}</small> : null}{T ? <><span className="nm"><b>{T.name}</b><BeatQuestRoles list={T.roles} /></span><span className="say" style={JA_WRAP_STYLE}>{jaWrap(T.say)}</span>{stat ? <span className="st"><BeatQuestPower T={T} /><span className="gt">ガッツ <b>{T.guts}</b></span></span> : null}</> : null}{children}</span>
  </button>
);
// 説明の札。T … beatQuestKitTech の形(名前と説明だけでもよい)/ art … 絵 / label … 上の小さい見出し(「今」「候補」など)/ from … どの武器の技か / guts … 使うガッツ(書く時だけ)/ tone … now 今・next 候補(赤い枠)
const BeatQuestTechCard = ({ T, art = null, label = '', from = '', tone = '', guts = null, children, ...rest }) => (
  <div {...rest} className={`bqk-card bqk-paper${tone ? ` ${tone}` : ''}`}>
    {label || from ? <p className="lb">{label ? <i>{label}</i> : null}<span>{from}</span></p> : null}
    <div className={`bd${art ? '' : ' no'}`}>{art ? <span className="ic">{art}</span> : null}<div className="nm">{T && T.name ? <b>{beatQuestNmCut(T.name)}</b> : null}{T && T.power !== undefined ? <span className="pg"><BeatQuestPower T={T} />{guts === null ? null : <span className="gt">ガッツ <b>{guts}</b></span>}</span> : null}</div></div>
    <p className="say" style={JA_WRAP_STYLE}>{T && T.say ? jaWrap(T.say) : '—'}</p>
    {T ? <BeatQuestRoles list={T.roles} /> : null}{children}
  </div>
);
// 説明の帯。faces … だれの効果か(隊員の列)/ text … 短い文 / turns … 続くラウンド(0 は書かない)/ tone … atk・heal・buff・weak(左の色)
const BeatQuestEffectLine = ({ faces = [], text, turns = 0, tone = 'buff', ...rest }) => (
  <p {...rest} className={`bqk-line ${tone}`}>{faces.length ? <span className="fc">{faces.map((m, i) => <BeatQuestFace key={i} m={m} size={28} />)}</span> : null}<b style={JA_WRAP_STYLE}>{jaWrap(text)}</b>{turns > 0 ? <small>{turns}ラウンド</small> : null}</p>
);
// 見比べ。now・next … BeatQuestTechCard に渡す物。next が無ければ1枚だけ
const BeatQuestCompare = ({ now, next = null }) => <div className={`bqk-cmp${next ? '' : ' one'}`}><BeatQuestTechCard label="今" {...now} tone="now" />{next ? <BeatQuestTechCard label="候補" {...next} tone="next" /> : null}</div>;
const BeatQuestScore = ({ label, now, next = null, good = 1 }) => <span className="bqk-score"><span>{label}</span>{next === null ? <b>{now.toLocaleString()}</b> : <><s>{now.toLocaleString()}</s><i>→</i><b>{next.toLocaleString()}</b><BeatQuestDelta d={next - now} good={good} zero /></>}</span>;
// 錠前。絵だけの枠(text なし)と、いつ開くかを書いた帯(text あり)
const BeatQuestLock = ({ text = '', sub = '', label = '', ...rest }) => (
  <span {...rest} className={`bqk-lock${text ? ' line' : ''}`} {...(text ? {} : { role: 'img', 'aria-label': label || 'まだ開いていない' })}><img src={BQK_LOCK_ART} alt="" draggable={false} />{text ? <span><b>{text}</b>{sub ? <small>{sub}</small> : null}</span> : null}</span>
);
// 決めるボタンは1画面に1つ。押した後どうなるかを短い言葉で(「装備する ▶」「受け取る ▶」)
const BeatQuestKitGo = ({ className = '', children, ...rest }) => <PlateButton {...rest} className={`bqk-btn go${className ? ` ${className}` : ''}`}>{children}</PlateButton>;
const BeatQuestKitSub = ({ className = '', children, ...rest }) => <PlateButton thin {...rest} className={`bqk-btn${className ? ` ${className}` : ''}`}>{children}</PlateButton>;

const BQKIT_CSS = `
.bqk-d{font-style:normal;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}.bqk-d.up{color:#7dfa8f}.bqk-d.dn{color:#ff9c8f}.bqk-d.eq{color:#cbb896}
.bqk-paper .bqk-d.up{color:#1c6b34}.bqk-paper .bqk-d.dn{color:#a3301c}.bqk-paper .bqk-d.eq{color:#6a5336}
.bqk-pw{display:inline-flex;align-items:center;gap:4px;font:700 11px/14px sans-serif;white-space:nowrap}.bqk-pw .pips{display:inline-flex;gap:2px}.bqk-pw .pips i{width:8px;height:9px;background:#fff2;box-shadow:inset 0 0 0 1px #8a6c42;transform:skewX(-14deg)}.bqk-paper .bqk-pw .pips i{background:#0003}.bqk-pw .pips i.on,.bqk-paper .bqk-pw .pips i.on{background:#f08a24;box-shadow:inset 0 0 0 1px #7a3a08}
.bqk-roles{display:inline-flex;flex-wrap:wrap;gap:2px 7px;vertical-align:middle}.bqk-roles i{display:inline-flex;align-items:center;gap:3px;font:900 12px/20px sans-serif;white-space:nowrap;color:var(--k,#fff)}
.bqk-roles u{position:relative;display:block;width:20px;height:20px;border-radius:50%;text-decoration:none;background:radial-gradient(circle at 38% 30%,#fff5 0 8%,#0000 34%),var(--c);border:1.5px solid #d9a441;box-shadow:0 0 0 1px #2b1a0c,0 1px 1px 1px #0006;overflow:hidden}.bqk-roles u img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform:scale(1.02)}
.bqk-roles .atk{--c:#8e2417;--k:#ffb8a6}.bqk-roles .weak{--c:#4c2a72;--k:#dfc2ff}.bqk-roles .guard{--c:#1d4a72;--k:#aed8ff}.bqk-roles .heal{--c:#1d5a31;--k:#aef0b8}.bqk-roles .cheer{--c:#8a5410;--k:#ffdc92}
.bqk-paper .bqk-roles .atk,.bqk-strip .bqk-roles .atk{--k:#8e2417}.bqk-paper .bqk-roles .weak,.bqk-strip .bqk-roles .weak{--k:#4c2a72}.bqk-paper .bqk-roles .guard,.bqk-strip .bqk-roles .guard{--k:#1d4a72}.bqk-paper .bqk-roles .heal,.bqk-strip .bqk-roles .heal{--k:#1d5a31}.bqk-paper .bqk-roles .cheer,.bqk-strip .bqk-roles .cheer{--k:#75430a}
.bqk-strip{position:relative;box-sizing:border-box;width:100%;min-width:0;min-height:54px;margin:0;padding:4px 10px 4px 6px;display:grid;grid-template-columns:auto 44px minmax(0,1fr);gap:0 8px;align-items:center;text-align:left;color:#2c1a0c;background:none;border:1px solid transparent;border-image:url("images/ui/beat-quest-battle/battle-foe-note.png") 24 fill / 11px stretch;--rc:#e8dcc4}
.bqk-strip:active:enabled{transform:translateY(2px)}.bqk-strip.rU{--rc:#8ec5ff}.bqk-strip.rR{--rc:#d9a4ff}.bqk-strip.rL{--rc:#ffc46b}
.bqk-strip i{font-style:normal}.bqk-strip .n{display:grid;justify-items:center;gap:1px;min-width:22px}.bqk-strip .n i{width:20px;height:20px;display:grid;place-items:center;border-radius:50%;font:900 13px/1 sans-serif;color:#fff3d6;background:#b3261e}.bqk-strip .n small{min-width:36px;text-align:center;font-size:11px;line-height:14px;font-weight:700;color:#6a5336;white-space:nowrap}
.bqk-strip .ic{position:relative;inset:auto;display:block;width:44px;height:44px;overflow:hidden;background:#2a2019;border-bottom:2px solid var(--rc);box-sizing:border-box}.bqk-strip .ic>:is(img,svg,canvas){position:absolute;left:6%;top:4%;width:88%;height:88%;object-fit:contain}.bqk-strip .ic .pl{position:absolute;right:1px;top:1px;padding:0 3px;font:900 10px/13px sans-serif;color:#fff;background:#000a;text-decoration:none}
.bqk-strip .tx{min-width:0;display:grid}.bqk-strip .ld{font-size:11px;line-height:14px;font-weight:700;color:#6a5336;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqk-strip .nm{display:flex;flex-wrap:wrap;align-items:center;gap:0 10px}.bqk-strip .nm>b{font-size:15px;line-height:20px;font-weight:900}.bqk-strip .say{font-size:12px;line-height:16px;font-weight:700}
.bqk-strip .st{display:flex;gap:12px;align-items:center}.bqk-strip .gt{font:700 11px/14px sans-serif}.bqk-strip .gt b{font-size:13px}
.bqk-paper .bqk-pw .pips i,.bqk-strip .bqk-pw .pips i{background:#0003}.bqk-strip .bqk-pw .pips i.on{background:#f08a24;box-shadow:inset 0 0 0 1px #7a3a08}
.bqk-card{min-width:0;padding:4px 6px;text-align:left;color:#2c1a0c;border:1px solid #aa906c;background:#f6e7c4}.bqk-card.next{border:2px solid #b3261e;background:#fffaf0}
.bqk-card p{margin:0}.bqk-card .lb{display:flex;gap:5px;align-items:center;font-size:11px;line-height:16px;color:#5a452c;white-space:nowrap;overflow:hidden}.bqk-card .lb i{flex:none;padding:0 5px;font-style:normal;font-weight:900;color:#fff3d6;background:#6b5137}.bqk-card.next .lb i{background:#b3261e}.bqk-card .lb span{overflow:hidden;text-overflow:ellipsis}
.bqk-card .bd{display:grid;grid-template-columns:40px minmax(0,1fr);gap:6px;align-items:center;margin:3px 0}.bqk-card .bd.no{display:block}.bqk-card .ic{position:relative;width:40px;height:40px;overflow:hidden;background:#2a2019}.bqk-card .ic :is(img,svg,canvas){position:absolute;left:6%;top:6%;width:88%;height:88%;object-fit:contain}
.bqk-card .nm{min-width:0;display:grid;justify-items:start;gap:2px}.bqk-card .pg{display:flex;flex-wrap:wrap;gap:0 12px;align-items:center}.bqk-card .gt{font-size:11px;line-height:14px;font-weight:700;white-space:nowrap}.bqk-card .nm .gt b{font:900 14px/14px sans-serif}.bqk-card .nm>b{font:900 15px/18px var(--bq-serif,serif);overflow-wrap:anywhere}.bqk-card .say{font-size:13px;line-height:17px;font-weight:900;overflow-wrap:anywhere}.bqk-card .bqk-roles{margin-top:3px}
.bqk-cmp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.bqk-cmp.one{grid-template-columns:minmax(0,1fr)}
.bqk-score{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:0 6px;font-size:12px;line-height:26px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}.bqk-score s{font-size:15px;text-decoration:none;opacity:.75}.bqk-score i{font-style:normal}.bqk-score b{font-size:22px;font-weight:900}.bqk-score .bqk-d{font-size:18px}
.bqk-line{display:flex;align-items:center;gap:8px;min-height:36px;margin:0;padding:3px 10px 3px 6px;color:#fff4de;background:#201812;border-left:5px solid #3f86b8;font-size:13px;line-height:18px}.bqk-line.atk{border-color:#c2452e}.bqk-line.heal{border-color:#3a9a58}.bqk-line.weak{border-color:#8f62bd}
.bqk-line .fc{flex:none;display:flex}.bqk-line .fc img{width:28px;height:28px;border-radius:50%;object-fit:cover;background:#4a3b2b;border:1px solid #d8c79c}.bqk-line .fc img+img{margin-left:-9px}.bqk-line b{flex:1 1 0;min-width:0;font-weight:900;overflow-wrap:anywhere}.bqk-line small{flex:none;padding:0 6px;font-size:11px;line-height:17px;font-weight:900;color:#2c1a0c;background:#e5cf9c;white-space:nowrap}
.bqk-lock{position:relative;display:block;width:100%;height:100%;overflow:hidden;background:#1b130c url("images/ui/beat-quest-battle/battle-command-desk.png") center/220%;box-shadow:inset 0 0 0 2px #59422a,inset 0 0 14px #000}.bqk-lock>img{position:absolute;left:50%;top:50%;width:130%;height:130%;max-width:none;transform:translate(-50%,-50%);object-fit:contain}
.bqk-lock.line{display:flex;align-items:center;gap:10px;height:auto;min-height:52px;padding:4px 12px;box-sizing:border-box}.bqk-lock.line>img{position:static;width:52px;height:52px;margin:-4px 0;transform:none}.bqk-lock.line>span{min-width:0}.bqk-lock.line b{display:block;font-size:14px;line-height:18px;font-weight:900;color:#ffe7b0}.bqk-lock.line small{display:block;font-size:11px;line-height:15px;color:#d9c6a2}
.mhg-plate.mhg-plate.mhg-plate.bqk-btn{position:relative;overflow:visible;min-width:0;min-height:48px;margin:0;padding:0 6px;border:1px solid transparent;border-radius:0;background:transparent;box-shadow:none;border-image:url("images/ui/beat-quest-battle/battle-btn.png") 32 fill / 15px stretch;color:#fff0d7;font-size:14px;line-height:1.15;white-space:nowrap}
.mhg-plate.mhg-plate.mhg-plate.bqk-btn.go{border-image-source:url("images/ui/beat-quest-battle/battle-btn-act.png");font-size:16px}.mhg-plate.mhg-plate.mhg-plate.bqk-btn:disabled{border-image-source:url("images/ui/beat-quest-battle/battle-btn-disabled.png");color:#d2c8b8}.mhg-plate.mhg-plate.mhg-plate.bqk-btn::before{content:none}`;
const BQKIT_TINY_CSS = `@media(max-width:345px),(orientation:landscape) and (max-height:345px){.bqk-strip{gap:0 6px;padding-right:7px}.bqk-strip .n small{min-width:30px;font-size:10px}.bqk-strip .nm{gap:0 4px}.bqk-strip .nm>b{font-size:13px;letter-spacing:-.02em}.bqk-strip .say{font-size:11px;line-height:14px}.bqk-strip .bqk-roles{gap:0 4px}.bqk-strip .bqk-roles i{gap:2px;font-size:11px}.bqk-strip .bqk-roles u{width:17px;height:17px}}`;
const BeatQuestKitStyle = () => <ViewCss>{BQKIT_CSS + BQKIT_TINY_CSS}</ViewCss>;
