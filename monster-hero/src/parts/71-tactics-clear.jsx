// タクティクスバトルの戦いの画面を分かりやすくした形(2026-12-22 社長「Bの並び+今の札の枠」「この形で作る」)。
// 効くのは 新しい盤面(TACTICS_NEW) + 全画面の一新の印(homeRefreshOn)のときだけ。クラシック・タクティクス旧・クイック・印が切の端末は今までどおり。
// ここにあるのは見た目の部品と CSS だけ。計算・敵の動き・記録には触れない(数字は 71-screen-battle.jsx が作った物を受け取る)。
// 決まった見本と移した先の一覧: docs/progress/tactics-clear-2026-12-22/README.md
const TACTICS_CLEAR_SEEN_KEY = 'mh_tactics_clear_seen_v1'; // 初めての知らせを見た印。{order:true, skill:true}
const tacticsClearSeen = () => { try { const v = JSON.parse(localStorage.getItem(TACTICS_CLEAR_SEEN_KEY) || 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };
const markTacticsClearSeen = (id) => { try { localStorage.setItem(TACTICS_CLEAR_SEEN_KEY, JSON.stringify({ ...tacticsClearSeen(), [id]: true })); } catch (_) { /* 残せなくても戦いは止めない */ } };
// 味方の絵の箱(px)。CSS の --tc-art と同じ値(パンドラの2体だけは JS で大きさを決めるので、ここで渡す)
const tacticsClearArtPx = () => (typeof window === 'undefined' ? 78 : window.innerWidth > window.innerHeight && window.innerHeight <= 520 ? 58 : window.innerHeight <= 700 ? 61 : 80);
// 1億からは「172億」「1.92兆」。設定「ダメージの表示」が「細かく」のときは、入る所は全部の桁(r1223-951・998)
const tcNum = (n, room = battleSlotPx() - 18, base = 11, min = 10) => <BattleNum of={n || 0} room={room} base={base} min={min}/>;

// ==== 効果の印(2026-12-22 社長「これごちゃごちゃするから難しいよね なんとかいい感じに仕上げてみて」) ====
// 5種(攻撃・守り・回復・ガッツ・特別)を色と絵で、強化は上がとがった札、弱体は下がとがった札で見分ける。数字は残りターン、溜まる物は×数。
// 出すのは「いま選ぶのに効く物」から3つまで(残り1ターン → 弱体 → 攻撃 → 守り → ほか)。残りは「+N」、中身は枠・敵の名前を押した窓で全部見られる。
// その子自身のEXは絵の下の「EX中」が言うので、ここには出さない
const TC_FX_MARK = Object.freeze({ atk: 'attack', def: 'guard', heal: 'hp', guts: 'bolt', sp: 'shine' });
const TC_FX_NAME = Object.freeze({ atk: '攻撃', def: '守り', heal: '回復', guts: 'ガッツ', sp: '特別' });
const TC_FX_CAT = Object.freeze(Object.fromEntries(Object.entries({
  atk: 'statBoost distMatch dodgeCombo multiBuff stage thunder counter allIn comboBurst hoshiai trickConfuse nightmareKey pandoraBox partyBoost cookieBox millefeuille kitsunebi bow kenshi trickAtk fateCombo fateAtk rengoku chuuni dodges voltage roar atkDown fateAtkDown',
  def: 'coverAll partyGuard avoidCharge trickDef avoid kagero konjo chuuniCut shell taken fateTakenUp nightmare psycho aquaFreeze aquaFinale kusabi dreamPain',
  heal: 'lifeSpring damageBack trickRegen', guts: 'present',
}).flatMap(([cat, keys]) => keys.split(' ').map((k) => [k, cat]))));
const tcFxCat = (key) => TC_FX_CAT[String(key || '').replace(/^stack:/, '').split('@')[0]] || 'sp';
const tcFxSort = (list) => { const rank = { atk: 0, def: 1, heal: 2, guts: 3, sp: 4 }; return list.sort((a, b) => (b.last - a.last) || (b.down - a.down) || rank[a.cat] - rank[b.cat]); };
const TC_MARK_VIEW = [['⚔', 'atk', false, '攻撃力'], ['★', 'atk', false, '会心が確定'], ['🛡', 'def', false, '受けるダメージ'], ['⚡0', 'guts', false, '消費ガッツ 0'], ['⚡½', 'guts', false, '消費ガッツ 半分'], ['⚡+', 'guts', true, '消費ガッツ']];
const tcMarkView = (m) => TC_MARK_VIEW.find(([head]) => String(m.text).startsWith(head)) || [null, 'sp', false, String(m.text)];
const tacticsClearSlotFx = (effects, marks, slot) => tcFxSort([
  ...exEffectsShown(effects).filter((e) => !(String(e.key).includes('@') && e.fromSlot === slot)).map((e) => { const turns = Number(e.turnsLeft), hasTurns = e.turnsLeft != null && e.turnsLeft !== 'wave' && Number.isFinite(turns), stack = e.kind === 'stack' && !hasTurns;
    return { key: e.key, cat: tcFxCat(e.key), down: e.kind === 'debuff', num: hasTurns ? String(turns) : stack ? `×${Math.floor(Number(e.count) || 0)}` : '', last: hasTurns && turns === 1, name: e.name }; }),
  ...(Array.isArray(marks) ? marks : []).map((m) => { const [, cat, down, name] = tcMarkView(m); return { key: `mark:${name}`, cat, down, num: '1', last: true, name }; }),
]);
// その子だけのこのターンの効果を、詳細の窓の行にする(前は枠の名前の横に出ていた物)
const tacticsClearMarkChips = (marks, slot) => (Array.isArray(marks) ? marks : []).map((m) => { const [, cat, , name] = tcMarkView(m); return { key: `slotmark-${name}`, mark: <GameMark id={TC_FX_MARK[cat]} size={14}/>, label: name, value: `${/[×%]/.test(m.text) ? m.text.replace(/^[^×+\-0-9]+/, '') : ''} このターン`.trim(), tone: '', owner: slot }; });
const tacticsClearEnemyRows = (debuffs, counts) => [...(Array.isArray(debuffs) ? debuffs : []), ...Object.keys(counts || {}).filter((k) => Number(counts[k]) > 0 && !(debuffs || []).some((d) => d.key === k)).map((k) => { const m = BATTLE_STACK_MARKS[k] || {}; return { key: k, mark: m.mark, label: m.label || k, value: m.unit === 'T' ? `残り${counts[k]}T` : `×${counts[k]}`, tone: '', note: '', short: m.unit === 'T' ? `${counts[k]}T` : `×${counts[k]}` }; })];
const tacticsClearEnemyFx = (debuffs, counts) => tcFxSort(tacticsClearEnemyRows(debuffs, counts).map((d) => { const text = `${d.short || ''} ${d.value || ''}`, t = text.match(/(\d+)T/), n = text.match(/×(\d+)/);
  return { key: d.key, cat: tcFxCat(d.key), down: !(d.key === 'roar' || d.key === 'shell'), num: t ? t[1] : n ? `×${n[1]}` : '', last: !!t && t[1] === '1', name: d.label }; })).sort((a, b) => a.down - b.down); // 敵は、こちらが危ない「強化」を先に
const tacticsClearLow = () => typeof window !== 'undefined' && (window.innerHeight <= 640 || (window.innerWidth > window.innerHeight && window.innerHeight <= 520)); // 層のゲージが出ない低い画面
const tacticsClearFxMax = () => (typeof window !== 'undefined' && window.innerWidth > window.innerHeight && window.innerWidth <= 700 ? 2 : 3);
const TacticsClearFx = ({ list, max = 3, className = '' }) => {
  if (!list || !list.length) return null;
  const shown = list.length > max ? list.slice(0, Math.max(1, max - (max < 3 || (typeof window !== 'undefined' && window.innerHeight <= 700 && className !== 'is-row') ? 1 : 0))) : list, rest = list.length - shown.length;
  return <span data-tactics-clear-fx={list.length} className={`tc-fxs ${className}`} role="img" aria-label={list.map((e) => `${e.name}${e.down ? '(弱体)' : ''}${e.num ? ` ${e.num}` : ''}`).join('、')}>
    {shown.map((e) => <span key={e.key} data-cat={e.cat} data-down={e.down ? 'true' : undefined} data-last={e.last ? 'true' : undefined} className="tc-fxp"><GameMark id={TC_FX_MARK[e.cat]} size={12}/>{e.num && <b>{e.num}</b>}</span>)}
    {rest > 0 && <span className="tc-fxp is-more">+{rest}</span>}</span>;
};
// 全員の強化のボタンの顔。攻撃と守りの合計だけを数字で出す。どちらも無いときは数
const TacticsClearTeamFace = ({ chips }) => {
  const by = (k) => chips.find((c) => c.key === k), atk = by('atk'), def = by('dmgCut') || by('def');
  return <><small>全員の強化</small>{atk && <span><GameMark id="attack" size={12}/>{String(atk.value).replace('-', '−')}</span>}{def && <span><GameMark id="guard" size={12}/>{String(def.value).replace('-', '−')}</span>}{!atk && !def && <span><b>{chips.length}</b>つ</span>}</>;
};

const TacticsClearTop = ({ label, extreme, onWave, turnCount, turnLimit, speed, speedFixed, speedDisabled, onSpeed, onMenu, spot = '', debug }) => {
  const left = Math.max(0, turnLimit - turnCount + 1), late = left <= 3;
  return (
    <header data-battle-header className="tc-top">
      <button type="button" data-tactics-clear-wave className={`tc-stone tc-tap${spot}`} onClick={onWave} aria-label={`${label}。詳しく見る`}>{label}{extreme && <em>極限</em>}<i aria-hidden="true">▼</i></button>
      <span data-battle-turn data-battle-turn-left={late ? left : undefined} className={late ? 'tc-turn is-late' : 'tc-turn'}>ターン <b>{turnCount}</b>/{turnLimit}{late && <strong>あと{left}</strong>}</span>
      {debug && <small className="tc-debug">DEBUG</small>}
      <span className="tc-sp"/>
      <span data-battle-controls className="tc-ctl"><button type="button" className="tc-stone tc-tap tc-sq" disabled={speedDisabled} onClick={onSpeed} aria-label={speedFixed || `バトル速度、現在${speed}倍。タップで切り替え`}>×{speed}</button>
      <button type="button" data-battle-menu-button className="tc-stone tc-tap tc-sq tc-menu" onClick={onMenu} aria-label="メニュー（BGM・ヘルプ・あきらめる）"><Settings size={14}/><small>メニュー</small></button></span>
    </header>);
};

// 敵の名前・効果の数・ライフ。まるごと1つのボタンで、押すと敵の能力と効果の中身が出る
// last … WAVE 10 の敵。いまの画面と同じく、名前を赤くして知らせる / bossTag … 層のあるボス。背の低い画面では層のゲージ(👑 BOSS)が出ないので、名前の横に札を出す
const TacticsClearFoeHead = ({ enemy, fx, hpGradient, onOpen, last = false, bossTag = false }) => (
  <button type="button" data-tactics-clear-foe className="tc-foe" onClick={onOpen} aria-label={`${enemy.name}の能力と効果を見る`}>
    <span className="tc-foe-row"><b data-enemy-name data-last-wave={last ? 'true' : undefined}>{enemy.name}</b>{bossTag && <i data-inferno-boss-name className="tc-boss">BOSS</i>}
      <TacticsClearFx list={fx} max={bossTag && tacticsClearLow() ? 2 : 3} className="is-row"/>
      <span data-enemy-hp-text className="tc-foe-hp">{tcNum(Math.max(0, enemy.hp), battleColPx() * .56, 14)}<small className={enemy.maxHp >= 1000000 ? 'is-long' : ''} hidden={battleHpMaxHidden(enemy.maxHp)}> / {tcNum(enemy.maxHp, 400, 10)}</small></span></span>
    <span data-enemy-hpbar className="tc-bar"><i className="tc-hpfill" style={{ transform: `scaleX(${Math.min(1, Math.max(0, enemy.hp) / (enemy.maxHp || 1))})`, backgroundImage: hpGradient || undefined }}/></span>
  </button>);

const TC_INTENT_MARK = { SPECIAL: 'fire', CHARGE: 'warn', PIERCE_CHARGE: 'warn', MOVE: 'dodge', ROAR: 'sound', REGEN: 'hp', WAIT: 'rest', CONFUSED: 'psyche' };
const TacticsClearIntent = ({ intent, model, live, coverActive, aimedName, aimedSlots, rush, voidLabel, onOpen, spot = '', acting = null }) => {
  // 行動中は予告が無いので、敵が出した技の名前をここに出す(舞台の上に出すと、飛ぶ数字に重なる)
  if (!live && acting) return <div data-enemy-intent-strip="idle" data-enemy-skill-band aria-hidden="true" className="tc-int is-skill"><span>{acting}</span></div>;
  if (!live) return <div data-enemy-intent-strip="idle" aria-hidden="true" className="tc-int is-idle"/>;
  const { rawDmg, plannedHit, plannedTotalText, plannedDmg, showPlannedInBubble, regenHeal, intentTitle } = model;
  const prep = intent.type === 'CHARGE' || intent.type === 'PIERCE_CHARGE';
  const target = intent.targetsAll && !coverActive ? '全員' : (aimedName || null);
  const showNum = rawDmg > 0 && showPlannedInBubble, hits = rush > 1 ? rush : plannedHit.parts.length;
  const title = aimedSlots.length === 1 ? String(intentTitle || '').replace(/\s*[:：]\s*[零近中遠]$/, '') : intentTitle; // どの距離かは矢印で分かる
  const kind = prep ? (intent.type === 'PIERCE_CHARGE' ? '貫通技の準備' : '必殺技の準備') : String(intent.notice || '攻撃').replace(/[！!]+$/, '');
  return (
    <button type="button" data-enemy-intent data-enemy-intent-strip={intent.type || 'ATTACK'} onClick={onOpen} className={`tc-int${prep ? ' is-prep' : ''}${intent.type === 'REGEN' ? ' is-heal' : ''}${['MOVE', 'WAIT', 'CONFUSED'].includes(intent.type) ? ' is-calm' : ''}${spot}`}>
      <span className="tc-int-ic"><GameMark id={TC_INTENT_MARK[intent.type] || 'attack'} size={22}/></span>
      <span className="tc-int-tx"><b>{title}</b><small data-enemy-notice={intent.notice || undefined}>{kind}{hits > 1 && !/連/.test(kind) ? ` ${hits}連撃` : ''}{target ? <span data-enemy-intent-target> ▶ {target}</span> : null}{intent.type === 'CONFUSED' ? <span data-enemy-confused> 動けない・会心確定</span> : null}</small></span>
      {prep ? <span className="tc-int-nx">次に来る</span>
        : showNum && plannedHit.voidedBy ? <span className="tc-int-dm" data-enemy-intent-voided={plannedHit.voidedBy}>0<small>{voidLabel}で無効</small></span>
        : showNum ? <span className="tc-int-dm">{tcNum(plannedDmg, battleColPx() * .36, 22, 11)}{plannedHit.raw > plannedDmg && <small aria-label={plannedTotalText}>軽減前 {tcNum(plannedHit.raw, battleColPx() * .28, 10)}</small>}</span>
        : regenHeal > 0 ? <span className="tc-int-dm is-heal" data-enemy-regen-heal={regenHeal}>+{tcNum(regenHeal, battleColPx() * .36, 22, 11)}</span> : null}
      {aimedSlots.map((i) => <i key={i} aria-hidden="true" className="tc-ptr" style={{ '--c': i }}/>)}
    </button>);
};

// 味方の列の見出し。零・近・中・遠 と、敵のいる所・次に動く先(点線)・狙われやすさ
const TacticsClearRail = ({ enemy, enemyDist, moveTo, chances, showAll, dists, broken }) => {
  const top = chances ? Math.max(...chances.map((n) => (Number.isInteger(n) ? n : -1))) : -1;
  const best = chances ? chances.indexOf(top) : -1;
  return (
    <div data-tactics-clear-rail data-tactics-range-lane={enemyDist} data-tactics-range-move={moveTo != null && moveTo !== enemyDist ? String(moveTo) : undefined} className="tc-rail">
      {[0, 1, 2, 3].map((i) => {
        const here = enemyDist === i, next = moveTo === i && !here, pct = chances ? chances[i] : null, lv = broken[i] || 0;
        const dist = dists && Number.isFinite(dists[i]) ? (Math.abs(dists[i]) < 10 ? Number((dists[i] * 100).toFixed(1)) : dists[i] * 100) : null;
        const eye = dist == null && Number.isInteger(pct) && pct > 0 && (showAll || i === best);
        return (
          <span key={i} data-tactics-range-cell={i} data-tactics-range-enemy={here ? 'true' : undefined} data-tc-dist={i} className={`${here ? 'is-here' : ''}${next ? ' is-next' : ''}${lv ? ' is-broken' : ''}`}
            aria-label={`${RANGE_LABELS[i]}距離${here ? '・敵がいる' : ''}${next ? '・敵が次に来る' : ''}${lv ? `・BREAK Lv${lv} 与ダメージ${100 * (0.5 ** lv)}%` : ''}${eye ? `・狙われやすさ ${pct}%` : ''}`}>
            {here && (enemy.imgUrl ? <img src={enemy.imgUrl} alt=""/> : <Skull size={13}/>)}
            {here && !eye && !lv && dist == null && <u>敵</u>}<b>{next ? `→${RANGE_LABELS[i]}` : RANGE_LABELS[i]}</b>
            {dist != null && <em data-dist-chip className={dist < 0 ? 'is-low' : dist > 0 ? 'is-up' : ''}>{dist > 0 ? '+' : dist < 0 ? '−' : ''}{Math.abs(dist) < 1000 ? Number(Math.abs(dist).toFixed(1)) : battlePctNum(dist / 100, battleSlotPx() - 26)}%</em>}
            {lv > 0 && dist == null && <u className="brk">与{100 * (0.5 ** lv)}%</u>}
            {eye && !(lv > 0 && here) && <i data-tactics-hate={i} data-tactics-hate-pct={pct}><GameMark id="look" size={11}/>{pct}%</i>}
          </span>);
      })}
    </div>);
};

// 味方1体の、絵の下の段(EX → 名前か受けるダメージ → ライフ → ガッツ)
const TacticsClearSlotInfo = ({ slot, mon, unit, hero, ex, hot, fx, dmg, dmgPending, guard, guardKind, guardTotal, cards, hit, shield, spot = '' }) => {
  if (!mon) return <span data-tactics-clear-empty className="tc-info is-empty">空き</span>;
  const u = unit || { hp: 0, maxHp: 0, guts: 0, maxGuts: 0 };
  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(1, a / b)) : 0);
  const taken = hit ? Math.max(0, hit.taken - (shield > 0 ? shield : 0)) : 0, dead = taken > 0 && taken >= u.hp && !u.downed;
  const after = Math.max(0, u.hp - taken);
  const exText = ex ? String(ex.text).replace(/あと(\d+)ターン/, '$1').replace(/^WAVE中$/, '') : '';
  // 中身のある印(雷・反撃・プレゼント・持ち方)は、字が長いので「EX中」を付けない(緑の色が「効いている」)。残りターンは入る画面だけ
  const [exMain, exLeft] = exText.split('・あと');
  const exLast = !!(ex && ex.active) && (exLeft ?? exText) === '1'; // 残り1ターン。いまの画面の札と同じく、赤く光らせて知らせる
  const gd = guard > 0 ? guard : guardTotal;
  return (
    <span className="tc-info">
      <TacticsClearFx list={u.downed ? [] : fx} max={tacticsClearFxMax()} className="is-col"/>
      {hero && <span data-tactics-clear-hero className="tc-crown" role="img" aria-label="勇者モン"><GameMark id="crown" size={13}/></span>}
      <span className="tc-ex">
        {dmg > 0 && <span data-tactics-damage-preview={dmg} className={`tc-chip go${dmgPending ? ' is-pending' : ''}`}><GameMark id="attack" size={11}/>{tcNum(dmg)}{cards > 1 && <small>{cards}枚</small>}</span>}
        {gd > 0 && <span data-tactics-guard-preview={guard > 0 ? guard : undefined} data-tactics-guard-total={guard > 0 ? undefined : guardTotal} data-tactics-guard-kind={guardKind || undefined} className="tc-chip gd"><GameMark id="guard" size={11}/>{guardKind === 'rush' ? '連撃' : ''}{tcNum(gd)}</span>}
        {!(dmg > 0) && !(gd > 0) && cards > 0 && <span data-tactics-slot-chips={cards} className="tc-chip go">{cards}枚</span>}
        {!(dmg > 0) && !(gd > 0) && !(cards > 0) && hot && <span className="tc-chip hot">{hot}</span>}
        {!(dmg > 0) && !(gd > 0) && !(cards > 0) && !hot && ex && <span data-tactics-ex-mark={slot} data-tactics-ex-state={ex.text} data-ex-last={exLast ? 'true' : undefined} className={`tc-chip ${ex.active ? 'on' : ex.uses === 0 ? 'off' : 'can'}`}>
          {ex.active ? (/^\d*$/.test(exText) ? `EX中${exText ? ` ${exText}` : ''}` : <>{exMain}{exLeft != null && <small className="tc-exl">あと{exLeft}</small>}</>) : ex.text !== 'EX' ? <><i className="tc-exl">EX </i>{exText}</> : ex.uses != null ? `EX ${ex.uses}回` : 'EX'}</span>}
      </span>
      <span data-slot-head={slot} className={hit && !u.downed ? 'tc-name is-hit' : 'tc-name'}>
        {u.downed ? <span data-tactics-down-mark={slot} data-tactics-revive={String(Math.floor(pct(u.hp, u.maxHp) * 100))} className="tc-down"><i>ダウン </i>復活{Math.floor(pct(u.hp, u.maxHp) * 100)}%</span>
          : hit ? <span data-tactics-aimed-damage={hit.taken} data-tactics-aimed-parts={hit.parts.length > 1 ? hit.parts.join('/') : undefined} className={`tc-hit${dead ? ' is-dead' : ''}`}>{hit.shared ? <i className="tc-half" data-aim-share-mark aria-label="分け合う分"/> : <GameMark id={dead ? 'warn' : 'hit'} size={12}/>}{hit.taken > 0 ? <>−{tcNum(hit.taken, battleSlotPx() - 26, 12)}</> : hit.voidedBy ? '無効' : '0'}</span>
          : <b style={{ '--n': [...String(mon.name || '')].length + 0.3 }} data-hero={hero ? 'true' : undefined}>{mon.name}</b>}
      </span>
      <span data-tactics-party-slot={slot} data-tactics-hp={`${u.hp}/${u.maxHp}`} data-tactics-guts={`${u.guts}/${u.maxGuts}`} data-tactics-downed={u.downed ? 'true' : 'false'} className={`tc-vital${spot}`}>
        <span className="tc-hp">{shield > 0 && <em data-tactics-shield={shield}><GameMark id="guard" size={10}/>{Math.floor(shield)}</em>}{u.hp}{!(shield > 0) && <small data-tactics-hp-max>/{u.maxHp}</small>}</span>
        <span className="tc-bar tc-bar-h"><i className="lo" style={{ transform: `scaleX(${pct(u.hp, u.maxHp)})` }}/><i data-tactics-hp-bar className={u.downed ? 'dn' : ''} style={{ transform: `scaleX(${pct(after, u.maxHp)})` }}/>{shield > 0 && <i data-tactics-shield-bar className="sh" style={{ transform: `scaleX(${pct(shield, u.maxHp)})` }}/>}</span>
        <span className="tc-gt"><GameMark id="bolt" size={11}/><b>{u.guts}</b><small data-tactics-guts-max>/{u.maxGuts}</small></span>
        <span className="tc-bar tc-bar-g"><i data-tactics-guts-bar style={{ transform: `scaleX(${pct(u.guts, u.maxGuts)})` }}/></span>
      </span>
    </span>);
};

// ソラシドのAIコピー。空いた枠に立つとき(TacticsClearCopySlot)は味方の枠と同じ並び、枠が埋まっているとき(TacticsClearCopyFloat)は
// 舞台の左の小さな札。どちらも、まるごと押すとコピーの手札の窓が開く
const tacticsClearCopyNext = (copy) => (copy.nextCard ? copy.nextCard.name || copy.nextCard.baseName || '考え中' : '考え中');
const TacticsClearCopySlot = ({ slot, copy, out, phase, src, hit, anim, dmg, size, onOpen }) => {
  const f = (a, b) => (Number(b) > 0 ? Math.max(0, Math.min(1, Number(a) / Number(b))) : 0), next = tacticsClearCopyNext(copy);
  return (
    <span data-tactics-ai-copy={slot} data-tactics-ai-copy-out={out ? '1' : '0'} role={onOpen ? 'button' : undefined} aria-label={onOpen ? 'コピーの手札を見る' : undefined} onClick={onOpen ? (e) => { e.stopPropagation(); onOpen(); } : undefined} className="tc-copy">
      <span data-tactics-ai-copy-art={slot} data-ai-copy-phase={phase} data-tactics-ai-copy-hit={hit ? '1' : undefined} className="tc-copy-art"><AiCopyBody src={src} phase={phase} hit={hit} anim={anim} size={size}/></span>
      <span className="tc-info"><span className="tc-ex">{dmg > 0 ? <span data-ai-copy-damage-preview={dmg} className="tc-chip go"><GameMark id="attack" size={11}/>{tcNum(dmg)}</span> : <span className="tc-chip on">{out ? `コピー ${copy.turnsLeft}` : '次から'}</span>}</span>
        <span className="tc-name"><b data-tactics-ai-copy-next={slot} style={{ '--n': [...next].length + 0.3 }}>{next}</b></span>
        <span data-tactics-ai-copy-stats={slot} className="tc-vital"><span className="tc-hp" data-ai-copy-life={`${copy.hp}/${copy.maxHp}`}>{Math.max(0, Math.floor(copy.hp))}<small>/{Math.floor(copy.maxHp)}</small></span><span className="tc-bar tc-bar-h"><i style={{ transform: `scaleX(${f(copy.hp, copy.maxHp)})` }}/></span>
          <span className="tc-gt" data-ai-copy-guts={`${copy.guts}/${copy.maxGuts}`}><GameMark id="bolt" size={11}/><b>{Math.floor(copy.guts)}</b><small>/{Math.floor(copy.maxGuts)}</small></span><span className="tc-bar tc-bar-g"><i style={{ transform: `scaleX(${f(copy.guts, copy.maxGuts)})` }}/></span></span></span>
    </span>);
};
const TacticsClearCopyFloat = ({ copy, src, phase, hit, anim, skill, standing, dmg, hatePct, onOpen }) => {
  const next = tacticsClearCopyNext(copy);
  return (
    <button type="button" data-ai-copy-float="clear" data-ai-copy-phase={phase} disabled={!onOpen || phase === 'vanish'} onClick={onOpen || undefined} aria-label={`${tacticsAiCopyName(copy)}。ライフ ${Math.floor(copy.hp)}。あと${copy.turnsLeft}ターン。次は${next}${Number.isInteger(hatePct) ? `。狙われやすさ ${hatePct}%` : ''}。押すと手札を見る`} className="tc-cfloat">
      {skill && <span data-ai-copy-float-skill className="tc-cskill">{skill}</span>}
      <AiCopyBody src={src} phase={phase} hit={hit} anim={anim} size={34}/>
      <span className="tc-cbody"><span className="tc-cline"><GameMark id="hp" size={11}/><b data-ai-copy-life={`${copy.hp}/${copy.maxHp}`}>{Math.max(0, Math.floor(copy.hp))}</b></span>
        <span className="tc-bar"><i style={{ transform: `scaleX(${Number(copy.maxHp) > 0 ? Math.max(0, Math.min(1, copy.hp / copy.maxHp)) : 0})` }}/></span>
        <span className="tc-cturn">{standing ? `あと${copy.turnsLeft}` : '次から'}</span></span>
      <span className="tc-cnext">{standing && dmg > 0 && <b data-ai-copy-damage-preview={dmg}>{tcNum(dmg)}</b>}<i>{next}</i></span>
    </button>);
};

// カードの下の段。攻撃のカードは、この段(高さ44px)がまるごと「技を変える」ボタン
const TacticsClearCardFoot = ({ index, name, genre, scope, swap, blocked, selected, onSwap, spot = '' }) => (<>
  {swap && !blocked && !selected && genre && <span data-card-genre={genre} className="tc-kind">{genre}</span>}
  {blocked ? null : swap ? <div role="button" aria-label={`${name}の技を変える`} data-skill-change={index} onClick={onSwap} className={`tc-strip${spot}`}><i>技変更 ⇄</i></div>
    : <div data-skill-change-spacer data-card-genre={genre || undefined} data-card-scope={scope || undefined} className="tc-kind is-foot">{genre}{scope && scope !== '敵へ' ? `・${scope}` : ''}</div>}
</>);
// 使えない理由。攻撃のカードは、ここを押すとほかの技へ替えられる(ガッツが足りないときの入口をなくさない)
const TacticsClearBlock = ({ index, name, block, swap, onSwap }) => {
  const lines = String(block.band || block.short).split(/\s+/);
  return <div data-tactics-card-block={block.short} data-tactics-card-block-band={block.band || undefined} data-skill-change={swap ? index : undefined} role={swap ? 'button' : undefined} aria-label={swap ? `${name}は${lines.join(' ')}。技を変える` : undefined} onClick={swap ? onSwap : undefined} className={`tc-why${swap ? ' is-swap' : ''}`}>
    <span><b>{lines[0]}</b>{lines.length > 1 && <b>{lines.slice(1).join(' ')}</b>}{swap && lines.length < 2 && <b>技変更 ⇄</b>}</span></div>;
};

const TacticsClearActions = ({ used, limit, act, autoBattle, autoRepeat, onEmergency, emergencyDisabled, onAuto, autoDisabled, onAct, onPass, busy, spots }) => (
  <footer data-tactics-clear-actions className="tc-act">
    <button type="button" className={`tc-stone${spots('emergency')}`} onClick={onEmergency} disabled={emergencyDisabled} aria-label="緊急回復"><GameMark id="hp" size={17}/>緊急</button>
    <button type="button" data-battle-auto-button className="tc-stone" aria-pressed={autoBattle} disabled={autoDisabled} onClick={onAuto} aria-label={`AUTO ${autoRepeat ? '∞' : autoBattle ? 'ON' : 'OFF'}`}><i className={autoBattle ? 'tc-lamp on' : 'tc-lamp'}/>AUTO{autoRepeat ? '∞' : ''}</button>
    {act.pass ? <button type="button" data-tactics-ex-pass className={`tc-go yes${spots('action')}`} onClick={onPass}>ターンを進める ▶</button>
      : <button type="button" data-battle-action className={`tc-go ${act.can ? 'yes' : 'no'}${spots('action')}`} disabled={!act.can} onClick={onAct}>
        <span data-battle-card-count aria-label={`カード ${used}/${limit}`} className={`tc-dots${Math.max(limit, used) > 4 ? ' is-many' : ''}${spots('cardCount')}`}>{Array.from({ length: Math.min(8, Math.max(limit, used)) }, (_, i) => <i key={i} className={i < used ? 'on' : ''}/>)}</span>
        {act.can ? '行動する ▶' : act.hint || (autoBattle ? 'AUTO中' : busy ? '行動中' : '待つ')}</button>}
  </footer>);

// 舞台の下の段: 調べる / 合計 / 全員の強化。押すと出る窓は TacticsClearSheet
const TacticsClearTotals = ({ dmg, dmgPending, guard, guardPending, rows, open, onToggle, slots }) => (
  <div data-battle-total-preview data-tactics-preview-band="clear" className="tc-sum">
    {open && rows.length > 0 && <div data-battle-total-detail className="tc-sum-rows">{rows.map((r) => { const mon = slots[r.slotIdx]; return <div key={r.idx} data-battle-total-row={r.slotIdx}>{mon && mon.imgUrl ? <img src={mon.imgUrl} style={monsterArtStyle(mon.imgUrl, undefined, 'object-contain')} alt=""/> : <i/>}<span>{r.name}</span><b>{tcNum(r.dmg, 150, 12)}</b></div>; })}</div>}
    {dmg > 0 && <button type="button" data-battle-total-toggle={rows.length ? (open ? 'close' : 'open') : undefined} disabled={!rows.length} aria-label={`合計ダメージ ${dmg}${rows.length ? '。内訳を見る' : ''}`} onClick={onToggle} className={`tc-total${dmgPending ? ' is-pending' : ''}`}><span>合計</span><b>{tcNum(dmg, battleColPx() - 190, 16, 11)}</b>{rows.length > 0 && <i aria-hidden="true">{open ? '▲' : '▼'}</i>}</button>}
    {guard > 0 && <span className={`tc-total is-guard${guardPending ? ' is-pending' : ''}`} aria-label={`合計の軽減 ${guard}`}><GameMark id="guard" size={14}/><b>{tcNum(guard, battleColPx() - 220, 16, 11)}</b></span>}
  </div>);

// カードの名前の折り方。表にある名前は表のとおり、5字からは「の」の前か後で2行に(「ドラの/緑膝」「みゃる/の薬」)、ほかは battleCardNameLines
// この札だけの折る所(|)。下の決まりに任せると言葉の途中で折れる名前と、「の」だけが行の頭に来る名前(2026-12-26)
const TACTICS_CLEAR_NAME_BREAKS = Object.freeze(Object.fromEntries(['ドリル|コンビネーション', 'コンビネーション', 'スプラッシュ', '風花よ|宵を斬り裂け', '霜華よ|我が刃となれ', '冬虹よ|夜空に架かれ',
  '目醒めよ|氷棺の花', '聖夜の花鐘よ|雪天に鳴れ', '終わらぬ冬よ|万花に還れ', '花束よ|誓いの剣と成れ', 'ももすけの|おねだり', 'ももすけの|だだこね', 'ももすけの|独り占め', 'ソラシドの|無人運転']
  .map((n) => [n.replace('|', ''), Object.freeze(n.split('|'))])));
const tacticsClearNameLines = (name) => {
  if (Object.prototype.hasOwnProperty.call(TACTICS_CLEAR_NAME_BREAKS, String(name))) return TACTICS_CLEAR_NAME_BREAKS[name];
  const text = String(name || ''), fixed = Object.prototype.hasOwnProperty.call(BATTLE_CARD_NAME_BREAKS, text) ? BATTLE_CARD_NAME_BREAKS[text].split('|') : null, n = [...text].length, no = text.indexOf('の');
  // 3行に分ける名前(クラシックの札の形)は、この札では2行に組み直す。3行だと縦320で絵に重なる(2026-12-26)
  if (fixed && fixed.length === 3) { const a = [fixed[0] + fixed[1], fixed[2]], b = [fixed[0], fixed[1] + fixed[2]], w = (l) => Math.max(...l.map((x) => [...x].length)); return w(a) <= w(b) ? a : b; }
  if (fixed && fixed.length > 1) return fixed;
  if (n <= 4) return [text];
  if (no > 0 && n <= 8) return n - no - 1 >= 2 ? [text.slice(0, no + 1), text.slice(no + 1)] : [text.slice(0, no), text.slice(no)];
  const lines = n === 5 ? [text] : battleCardNameLines(text);
  if (lines.length > 1 || n < 6) return lines;
  const cut = text.match(/^(.{2,}?)(バン|レイ|ベル|キック|パンチ|サンダー|ラッシュ)$/) || text.match(/^([ァ-ヶー]{2,})([^ァ-ヶー]{2,})$/) || text.match(/^([^ァ-ヶー]{2,})([ァ-ヶー]{2,})$/); // 「デュアル/バン」「エッジ/もんた」
  return cut ? [cut[1], cut[2]] : lines;
};
// 技名の帯に渡す、いちばん長い行の字数(字の大きさ --n と、横幅を縮める印 data-name-len)
const tacticsClearNameSize = (name) => { const n = Math.max(...tacticsClearNameLines(name).map((l) => [...l].length)); return { 'data-name-len': n, style: { '--n': n } }; };
const TacticsClearTip = ({ id, onClose }) => (
  <div data-tactics-clear-tip={id} className="tc-tip"><AssistantFace who={assistantById('mua')} size={32} accent="#f472b6"/><p>{id === 'skill' ? <>カードの下のボタンで<br/>ほかの技に替えられるよ</> : id === 'ex' ? <>金色の「EX」は使える印<br/>そのモンスターを押してね</> : <>並びが新しくなったよ<br/>左から零・近・中・遠！</>}</p><button type="button" onClick={onClose} aria-label="この知らせを閉じる">×</button></div>);

const TacticsClearSheet = ({ kind, onClose, wave, chips, look, intent }) => {
  if (kind === 'wave') return <ModalSheet title="いまの戦い" onClose={onClose} dataProps={{ 'data-tactics-clear-sheet': 'wave' }}><dl className="tc-dl">{wave.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></ModalSheet>;
  if (kind === 'buffs') return <ModalSheet title={`全員の強化 ${chips.length}`} onClose={onClose} dataProps={{ 'data-tactics-clear-sheet': 'buffs' }}><dl className="tc-dl" data-battle-buff-list>{chips.map((c) => <div key={c.key}><dt className="tc-dt-mark">{c.mark}{c.label}</dt><dd>{c.value || c.short || '—'}</dd></div>)}</dl></ModalSheet>;
  if (kind === 'look') return <ModalSheet title="調べる" onClose={onClose} dataProps={{ 'data-tactics-clear-sheet': 'look' }}>
    <div className="tc-look">{look.items.map(([id, label, mark, fn]) => <button key={id} type="button" data-tc-look={id} className="tc-stone" onClick={() => { onClose(); fn(); }}><GameMark id={mark} size={22}/>{label}</button>)}</div>
    {look.hate && <><h4 className="tc-h4">狙われやすさ</h4><dl className="tc-dl">{look.hate.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>}</ModalSheet>;
  if (kind === 'intent' && intent) return <ModalSheet title={intent.title} onClose={onClose} dataProps={{ 'data-tactics-clear-sheet': 'intent' }}><dl className="tc-dl">{intent.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></ModalSheet>;
  return null;
};

// 極限の条件(今までは敵の名前の上の帯)。WAVE の窓の行にする
const tacticsClearExtremeRows = ({ rule, wave, totalTurnCount, turnCount, breakLevels, revivalUsed }) => {
  if (!rule) return [];
  const rows = [], elapsed = totalTurnCount + Math.max(0, turnCount - 1), stage = extremeWaveStageLabel(rule), revival = extremeRevivalCount(rule, wave);
  if (stage) rows.push([stage, `Lv.${extremeWaveStageLevel(wave)}`]);
  if (revival > 0) rows.push(['不死', `残り${Math.max(0, revival - revivalUsed)}回`]);
  if (extremeRuleNumber(rule, 'enemyTurnRate') != null) rows.push(['敵の強化', `+${compactPercent(ultimateEnemyTurnMultiplier(totalTurnCount, rule) * extremeWaveEnemyMultiplier(rule, wave) - 1)}（WAVE開始時 累計${totalTurnCount}ターン）`]);
  if (extremeRuleNumber(rule, 'damageTurnRate') != null) rows.push(['与えるダメージ', `${compactPercent(extremeDamageTurnMultiplier(elapsed, rule, wave))}（累計${elapsed}ターン）`]);
  if (extremeRuleNumber(rule, 'allyJoinPenaltyRate') != null) rows.push(['加入ボーナス', compactPercent(ultimateAllyJoinMultiplier(elapsed, rule))]);
  if (extremeDistanceBreakRule(rule)) rows.push(['BREAK', breakLevels.map((lv, i) => (lv > 0 ? `${RANGE_LABELS[i]} Lv${lv}` : null)).filter(Boolean).join('・') || 'なし']);
  if ([NIGHTMARE_SETTING.id, CHAOS_SETTING.id].includes(rule)) extremeSpecialRuleLines(rule).forEach(([k, v]) => rows.push([k, v]));
  return rows;
};

// れんしゅう(タクティクス)の文のうち、押す所の名前と場所が変わったものだけ、出すときに言い換える(台本 data/assistants.js はそのまま)
const TACTICS_CLEAR_TUTORIAL_WORDS = [['「⇄技変更」の枠があるでしょ？ 枠の中なら、どこを押しても', '「技変更」のボタンがあるでしょ？ そこを押すと'], ['ガッツまでいっしょに囲んである枠だよ', '下にあるボタンだよ'], ['一覧は枠を押したときだけ', '一覧は下のボタンを押したときだけ'], ['「⇄技変更」', '「技変更」'], ['右上の「解析」を押すと', '敵の名前か「調べる」を押すと'], ['解析で確かめる癖', '「調べる」で確かめる癖'], ['「山札」のボタンで', '「調べる」の中の「山札」で'], ['右下の「ACTION」', '右下の「行動する」'], ['ACTIONで', '「行動する」で'], ['ACTION', '「行動する」']];
const tacticsClearTutorialCache = new Map();
const tacticsClearTutorialStep = (step) => {
  if (!step || step.at !== 'BATTLE') return step;
  if (!tacticsClearTutorialCache.has(step)) {
    const say = (v) => (typeof v === 'string' ? TACTICS_CLEAR_TUTORIAL_WORDS.reduce((t, [a, b]) => t.split(a).join(b), v) : v);
    tacticsClearTutorialCache.set(step, { ...step, t: say(step.t), title: say(step.title) });
  }
  return tacticsClearTutorialCache.get(step);
};

const TC = 'html[data-mh-refresh] [data-tactics-clear]';
const TC_SLOT = '[data-slot-index]'.repeat(6); // 前の盤面の飾り(70-bootstrap の data-tactics-look)より強く当てる
const TC_LAND = '@media(orientation:landscape) and (max-height:520px)';
const TC_LOW = '@media(orientation:portrait) and (max-height:700px)';
const refreshTacticsClearCss = () => `
${TC}{--tc-uh:170px;--tc-ch:158px;--tc-art:80px;--tc-ih:48px;--tc-rh:24px;color:#fff6e2;background:linear-gradient(#1d141299,#120c0be0),var(--rf-st) 0 0/240px,#291b18}
${TC_LOW}{${TC}{--tc-uh:144px;--tc-ch:108px;--tc-art:61px;--tc-ih:44px;--tc-rh:20px}}
${TC_LAND}{${TC}{--tc-uh:104px;--tc-ch:134px;--tc-art:58px;--tc-ih:44px;--tc-rh:20px}}
${TC}>[data-battle-stage-bg]{display:none}
/* 石のボタン。見た目が低い物も、押せる範囲は44px */
.tc-stone{position:relative;display:flex;align-items:center;justify-content:center;gap:4px;border:2px solid transparent;border-radius:9px;color:#fff6e2;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #3b2a12;font-size:12px;font-weight:900;line-height:1.2;white-space:nowrap;text-shadow:0 -1px 1px #000c}
.tc-stone:active:not(:disabled),.tc-go.yes:active{transform:translateY(2px)}.tc-stone:disabled{filter:grayscale(.8) brightness(.7)}
.tc-tap::after{content:"";position:absolute;inset:-7px -2px}
${TC} .tc-top.tc-top{background:${rfStone('#4a2b25', 40, 10, '#0000')}!important;border-bottom:2px solid #e0ad45!important}${TC} .tc-act .tc-stone{border-color:transparent!important;background:${rfStone('#587568', 90, 20)}!important;box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #3b2a12!important}${TC} [data-slot-head]{background:none!important;border:0!important}
.tc-top{position:relative;z-index:6500;flex:none;display:flex;align-items:center;gap:6px;height:44px;padding:0 6px;}
.tc-top .tc-stone{flex:none;height:34px;min-width:44px;padding:0 9px}.tc-top .tc-stone>i{font-style:normal;font-size:10px}.tc-top .tc-stone em{font-style:normal;color:#ff9c86}.tc-top .tc-sq{padding:0}.tc-top .tc-menu{flex-direction:column;justify-content:center;gap:1px}.tc-top .tc-menu small{font-size:10px;line-height:1;white-space:nowrap;transform:scaleX(.85)}
.tc-turn{font-size:11px;font-weight:900;color:#d9c9b4;white-space:nowrap}.tc-turn b{font-size:16px;color:#fff6e2}.tc-turn strong{margin-left:5px;padding:2px 5px;border-radius:5px;background:#d92f1d;color:#fff}.tc-turn.is-late b{color:#ff9c86}.tc-sp{flex:1}.tc-ctl{flex:none;display:flex;gap:6px}.tc-debug{font-size:10px;color:#c9a5ff}
/* 敵の名前とライフ */
${TC} [data-enemy-bar]{padding:2px 10px 4px!important;border:0!important;background:#160e0df2!important;box-shadow:none;z-index:6400;position:relative}
.tc-foe{position:relative;display:flex;flex-direction:column;justify-content:center;gap:3px;width:100%;height:40px;text-align:left;color:#fff6e2;font-weight:900}.tc-foe::after{content:"";position:absolute;inset:0 -4px -4px}
.tc-foe-row{display:flex;align-items:center;gap:6px;height:22px;white-space:nowrap}.tc-foe-row>b{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:15px;font-weight:900}.tc-foe-row>b[data-last-wave]{color:#ff8570;animation:tcLastWave 2s ease-in-out infinite}@keyframes tcLastWave{50%{opacity:.8}}.tc-boss{display:none;flex:none;padding:1px 5px;border-radius:7px;background:linear-gradient(#ffe08a,#f0a020);color:#3a1a04;font-size:10px;font-style:normal;line-height:12px;letter-spacing:.02em}@media(max-height:640px),(orientation:landscape) and (max-height:520px){.tc-boss{display:block}.tc-foe-row:has(.tc-boss){gap:4px}.tc-foe-row:has(.tc-boss)>b{flex:0 0 auto;font-size:13px}.tc-foe-row:has(.tc-boss)>.tc-foe-hp{font-size:14px}}[data-tactics-look="calm"] .tc-foe-row>b[data-last-wave]{animation:none}@media(prefers-reduced-motion:reduce){.tc-foe-row>b[data-last-wave]{animation:none}}
.tc-foe-hp{flex:none;margin-left:auto;font-size:15px;font-variant-numeric:tabular-nums}.tc-foe-hp small{font-size:10px;color:#bda999}
/* 効果の印。強化は上、弱体は下がとがる。付いた瞬間は大きく出て列へ収まる。残り1ターンはゆっくり明滅 */
.tc-fxs{display:flex;gap:2px}.tc-fxs.is-col{position:absolute;right:-1px;bottom:calc(100% + 17px);z-index:3;flex-direction:column-reverse;align-items:flex-end;gap:1px;pointer-events:none}.tc-fxs.is-row{flex:none}
.tc-fxp{--f:#7a52b8;display:flex;align-items:center;justify-content:center;gap:1px;min-width:20px;height:17px;padding:4px 3px 1px;background:var(--f);clip-path:polygon(0 5px,50% 0,100% 5px,100% 100%,0 100%);color:#fff;line-height:1;animation:tcFxIn .32s ease-out;transition:opacity .15s}.tc-fxp b{font-size:11px;font-weight:900;font-variant-numeric:tabular-nums}.tc-fxp .mh-mark{flex:none;color:#fff!important}
.tc-fxp[data-cat="atk"]{--f:#c2491f}.tc-fxp[data-cat="def"]{--f:#2a6cab}.tc-fxp[data-cat="heal"]{--f:#23854f}.tc-fxp[data-cat="guts"]{--f:#a87410}
.tc-fxp[data-down]{padding:1px 3px 4px;clip-path:polygon(0 0,100% 0,100% calc(100% - 5px),50% 100%,0 calc(100% - 5px));background:linear-gradient(#0009,#0009),var(--f);color:#ffb4a6}.tc-fxp[data-down] .mh-mark{color:#ffb4a6!important}
.tc-fxp.is-more{--f:#3b302b;padding:0 3px;height:13px;clip-path:none;border-radius:4px;font-size:10px;font-weight:900;color:#ffe9a0}
.tc-fxp[data-last]{animation:tcFxIn .32s ease-out,tcFxLast 1.6s ease-in-out .4s infinite}
@keyframes tcFxIn{0%{transform:scale(2.4);opacity:0}45%{opacity:1}100%{transform:none}}@keyframes tcFxLast{0%,100%{opacity:1}50%{opacity:.45}}@media(prefers-reduced-motion:reduce){.tc-fxp,.tc-fxp[data-last]{animation:none}}
[data-tactics-look="calm"] :is(.tc-fxp[data-last],.tc-chip[data-ex-last]){animation:none}@media(prefers-reduced-motion:reduce){.tc-chip.on[data-ex-last]{animation:none}}
[data-tc-pick="atk"] .tc-info .tc-fxp:not([data-cat="atk"]):not([data-cat="guts"]),[data-tc-pick="def"] .tc-info .tc-fxp:not([data-cat="def"]),[data-tc-pick="other"] .tc-info .tc-fxp:not([data-cat="heal"]):not([data-cat="guts"]):not([data-cat="sp"]){animation:none;opacity:.35}
.tc-bar{position:relative;display:block;height:10px;border-radius:4px;overflow:hidden;background:#050302;box-shadow:0 0 0 1px #7b685c}.tc-bar>i{position:absolute;inset:0;display:block;transform-origin:0 50%;transition:transform .6s}
${TC} .tc-foe [data-enemy-hpbar]{height:10px!important;border:0!important;box-shadow:0 0 0 1px #7b685c!important}${TC} .tc-foe [data-enemy-hpbar]::after{display:none}.tc-hpfill{background:linear-gradient(#ff8a70,#d0361f)}
${TC} [data-raid-status-row]{height:32px;gap:6px;margin:6px 0 2px}${TC} :is([data-raid-growth-chip],[data-raid-xmas-chain]){min-height:32px;border-color:#6b5a50;border-radius:6px;background:#0b0706}${TC} [data-raid-growth-chip]{position:relative;overflow:visible}${TC} [data-raid-growth-chip]::after{content:"";position:absolute;inset:-6px 0}
/* 敵の舞台。丸枠は出さず、絵を大きく */
${TC} [data-battle-stage]{padding:0 8px!important;background:linear-gradient(#120b0a55,#120b0a22 40%,#120b0acc),url('images/home-refresh/home/arena.webp') 50% 55%/cover}
${TC} [data-enemy-ring]{padding:0!important;border-color:transparent!important;background:none!important;box-shadow:none!important}${TC} [data-enemy-ring]::before{display:none!important}
${TC} [data-enemy-art-box]{width:min(88cqw,calc((100cqh - 12px)*1.25),280px)!important;height:min(calc(100cqh - 12px),216px)!important}
${TC} [data-tactics-clear-corner]{position:absolute;bottom:8px;z-index:46;height:44px}
.tc-inv{left:8px;width:52px;flex-direction:column;gap:0!important;font-size:10px!important}.tc-all{right:8px;width:66px;flex-direction:column;gap:0!important}.tc-all small{font-size:10px;letter-spacing:-.04em}.tc-all span{display:flex;align-items:center;gap:1px;font-size:12px;line-height:12px;font-variant-numeric:tabular-nums}
${TC} [data-battle-buffs]{position:relative;z-index:46;flex:none;width:100%;max-width:none;height:0;padding:0;border:0!important;background:none!important;overflow:visible}
.tc-sum{position:absolute;left:66px;right:80px;bottom:8px;z-index:4;display:flex;justify-content:center;gap:5px;pointer-events:none}
.tc-total{pointer-events:auto;display:flex;align-items:center;gap:6px;height:44px;padding:0 10px;border-radius:9px;background:#f0c04a;color:#2f1b02;box-shadow:0 0 0 2px #2f1b02,0 3px 5px #0009;font-size:12px;font-weight:900;white-space:nowrap}.tc-total b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}.tc-total i{font-style:normal}.tc-total.is-guard{background:#1c5a40;color:#d9ffe9;pointer-events:none}.tc-total.is-pending{box-shadow:0 0 0 2px #2f1b02,0 0 0 4px #fff3c0}
.tc-sum-rows{position:absolute;bottom:50px;left:50%;transform:translateX(-50%);min-width:190px;padding:6px 8px;border-radius:9px;background:#160e0d;box-shadow:0 0 0 1.5px #e0ad45;font-size:12px;font-weight:900;pointer-events:auto}.tc-sum-rows>div{display:flex;align-items:center;gap:6px;height:24px}.tc-sum-rows img,.tc-sum-rows i{width:20px;height:20px;object-fit:contain}.tc-sum-rows span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 助手のひとこと(舞台の下の端・左右のボタンの間) */
.tc-tip{position:absolute;left:68px;right:82px;bottom:8px;z-index:6;display:flex;align-items:center;gap:6px;height:44px;padding-left:6px;border-radius:10px;background:#160e0df2;box-shadow:0 0 0 1.5px #f472b6;font-size:11px;font-weight:900;line-height:1.3;pointer-events:auto}.tc-tip p{flex:1;min-width:0}.tc-tip button{flex:none;width:44px;height:44px;font-size:16px;color:#e8d5c4}
/* 敵が次にする事 */
.tc-int{position:relative;z-index:47;flex:none;display:flex;align-items:center;gap:8px;height:var(--tc-ih);margin:6px 6px 8px;padding:0 10px 0 6px;border:2px solid transparent;border-radius:10px;text-align:left;color:#fff;background:linear-gradient(#4a120d,#330b08) padding-box,linear-gradient(#ff8a70,#b8321f) border-box;font-weight:900;white-space:nowrap}
${TC} .tc-int[data-enemy-intent]{box-shadow:0 0 0 1px #000,0 0 0 7px #19110f!important}
.tc-int.is-idle{visibility:hidden}.tc-int.is-skill{justify-content:center;font-size:16px;font-weight:900;animation:tcSkIn .15s ease-out}.tc-int.is-skill>span{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}@keyframes tcSkIn{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){.tc-int.is-skill{animation:none}}.tc-int.is-prep{background:linear-gradient(#4a320b,#2f1f06) padding-box,linear-gradient(#ffd27a,#a86f14) border-box}.tc-int.is-heal{background:linear-gradient(#0f3a28,#0a261b) padding-box,linear-gradient(#8fe0b4,#2b7a55) border-box}.tc-int.is-calm{background:linear-gradient(#26333a,#182126) padding-box,linear-gradient(#9fc0cc,#44606b) border-box}
.tc-int-ic{flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:#0006}.tc-int-tx{flex:1;min-width:0;line-height:1.2}.tc-int-tx b,.tc-int-tx small{display:block;overflow:hidden;text-overflow:ellipsis}.tc-int-tx b{font-size:16px;font-weight:900}
${TC} .tc-int-tx small{outline:0;background:none!important;font-size:11px;color:#ffd9c9}.tc-int-dm{flex:none;font-size:26px;line-height:1;text-align:right;font-variant-numeric:tabular-nums}.tc-int-dm small{display:block;font-size:10px;line-height:1.1;color:#ffc4b3}.tc-int-dm.is-heal{color:#a7f3d0}.tc-int-nx{flex:none;padding:6px 10px;border-radius:7px;background:#0006;color:#ffe2a8;font-size:15px}
.tc-ptr{position:absolute;bottom:-11px;left:calc((100% + 4px)*(var(--c)*2 + 1)/8 - 2px);width:0;height:0;margin-left:-9px;border:9px solid transparent;border-bottom:0;border-top-color:#d8452f;pointer-events:none}
.tc-rail{position:relative;z-index:46;flex:none;display:grid;grid-template-rows:100%;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;height:var(--tc-rh);padding:0 6px}
.tc-rail>span{--c:#d6433a;display:flex;align-items:center;justify-content:center;gap:3px;min-width:0;border-radius:8px 8px 0 0;background:#1b1311;box-shadow:inset 0 2px 0 var(--c);color:#c9b9ac;font-size:12px;font-weight:900;white-space:nowrap}.tc-rail>[data-tc-dist="1"]{--c:#c98f1c}.tc-rail>[data-tc-dist="2"]{--c:#2f9c6a}.tc-rail>[data-tc-dist="3"]{--c:#3f7fd6}
.tc-rail>.is-here{background:var(--c);color:#fff;box-shadow:inset 0 0 0 2px #ffe08a}.tc-rail>.is-next{box-shadow:none;outline:2px dashed #ffe08a;outline-offset:-2px;color:#ffe08a}.tc-rail>.is-broken{background:#5a0f0f;color:#ffd2c8}
.tc-rail b{font-weight:900}.tc-rail em{font-style:normal;font-size:12px;color:#fff6e2;font-variant-numeric:tabular-nums}.tc-rail em.is-up{color:#8fe0b4}.tc-rail em.is-low{color:#ff9c86}.tc-rail .is-here em{color:#fff}.tc-rail u{text-decoration:none}.tc-rail .brk{font-size:10px}.tc-rail img{height:calc(var(--tc-rh) - 4px);width:auto;max-width:24px;object-fit:contain}.tc-rail i{display:inline-flex;align-items:center;gap:1px;font-style:normal;font-size:11px;color:#ffd9a0}.tc-rail .is-here i{color:#fff}
/* 味方4体(左から零・近・中・遠) */
${TC} [data-tactics-board-band]{padding:0 6px 6px!important;border:0!important;background:none!important}
${TC} [data-tactics-debug-layout]{grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-template-rows:minmax(0,1fr)!important;gap:5px!important;height:var(--tc-uh)!important}
${TC} ${TC_SLOT}{display:flex;flex-direction:column;align-items:stretch;min-width:0;padding:0 3px 4px;border:2px solid transparent!important;border-radius:11px!important;transform:none!important;opacity:1;background:linear-gradient(#1b1311,#241815) padding-box,linear-gradient(#a3a29b,#4c4843) border-box!important;box-shadow:0 0 0 1px #0a0d0c}
/* 前の盤面の飾りは、消す(display:none)と待つ間の見た目の計算が毎コマ増えたので、中身だけ空にする(2026-12-22 に測った) */
${TC} ${TC_SLOT}::before,${TC} ${TC_SLOT}::after{background:none!important;box-shadow:none!important;animation:none!important}${TC} [data-slot-ring]{display:none!important}
${TC} ${TC_SLOT}[data-slot-aimed]{background:linear-gradient(#3a120d,#2a0f0b) padding-box,linear-gradient(#ff5a45,#ff5a45) border-box!important;box-shadow:0 0 0 2px #ff5a45}
${TC} ${TC_SLOT}[data-slot-assignable]{background:linear-gradient(#33290f,#241d0b) padding-box,var(--st-gold) border-box!important;box-shadow:0 0 0 2px #ffe08a}${TC} ${TC_SLOT}[data-slot-assignable][data-slot-aimed]{box-shadow:0 0 0 2px #ffe08a,0 0 0 4px #ff5a45}
${TC} ${TC_SLOT}[data-slot-empty]{background:#1b131199 padding-box!important;box-shadow:inset 0 0 0 1.5px #4c4843}
${TC} [data-tactics-attack-content]{order:1;z-index:1;flex:1 1 0;min-height:0;justify-content:flex-end!important}
${TC} [data-tactics-attack-image]{width:var(--tc-art)!important;height:var(--tc-art)!important;margin-bottom:0}${TC} [data-tactics-ex-tap-hint]{display:none}${TC} [data-slot-index][data-tc-fx] [data-tactics-attack-image]{margin-right:16px}${TC} [data-tactics-attack-image] .object-contain.mh-slot-art{width:var(--tc-art)!important;height:var(--tc-art)!important}
${TC} [data-slot-index][data-tactics-down] [data-tactics-attack-image]{filter:grayscale(1) brightness(.45)}
${TC} [data-tactics-slot-popups]{top:2px!important;bottom:102px!important}${TC} [data-slot-index]>:is([data-ex-effect-chips],.mh-stack-marks-ally){display:none}
/* 固有技の切り替え: 左上の小さな札(押せる範囲は44px) */
${TC} [data-unique-switch]{left:0;top:0;z-index:25;height:18px;padding:0 5px;border:0;border-radius:9px 0 7px 0;background:#6b3fa8}${TC} [data-unique-switch]::after{content:"";position:absolute;left:0;top:0;width:44px;height:44px}
/* モンスターごとの演出は、絵の後ろに光と分身だけ。印の絵文字は「EX中」と同じ事なので出さない */
${TC} .mh-mfx{inset:auto;left:-5%;top:-14px;width:270%;height:calc(var(--tc-art) + 42px);z-index:0}${TC} .mh-mfx i,${TC} .mh-mfx :is(.mh-mfx-sword,.mh-mfx-film,.mh-mfx-leaf,.mh-mfx-sprout,.mh-mfx-staff,.mh-mfx-glove,.mh-mfx-spark,.mh-mfx-pbox,.mh-mfx-pile,.mh-mfx-coin),${TC} .mh-mfx-ov.is-beam::after{display:none!important}
.tc-info{position:relative;order:2;z-index:20;flex:none;display:block;font-weight:900;text-align:center;color:#fff6e2}.tc-info.is-empty{padding-bottom:calc(var(--tc-uh)/2 - 12px);font-size:12px;color:#8d7c70}
/* AIコピー */
.tc-copy{position:absolute;inset:0;z-index:24;display:flex;flex-direction:column;justify-content:flex-end;padding:0 3px 4px;border-radius:9px;box-shadow:inset 0 0 0 2px #34a878;background:#0f2a1f}.tc-copy-art{flex:1 1 0;min-height:0;display:flex;align-items:flex-end;justify-content:center}
.tc-cfloat{position:absolute;left:8px;bottom:60px;z-index:46;display:flex;flex-wrap:wrap;align-items:center;gap:2px 4px;width:88px;padding:4px 5px;border-radius:9px;background:#0f2a1f;box-shadow:0 0 0 1.5px #34a878,0 3px 0 1.5px #0a1712;color:#fff6e2;font-weight:900;text-align:left}.tc-cbody{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.tc-cline{display:flex;align-items:center;gap:1px;font-size:13px;line-height:1}.tc-cbody .tc-bar{height:5px}.tc-cbody .tc-bar>i{background:#58c98a}.tc-cturn{font-size:10px;line-height:1.1;color:#a7f3d0;white-space:nowrap}
.tc-cnext{flex:1 0 100%;display:flex;gap:3px;min-width:0;font-size:10px;line-height:1.3;white-space:nowrap}.tc-cnext i{min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}.tc-cnext b{color:#ffd96a}.tc-cskill{position:absolute;left:0;top:-20px;max-width:130px;padding:2px 7px;border-radius:7px;background:#b8321f;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${TC}[data-tc-copy] [data-battle-stage]{padding-left:92px!important}${TC}[data-tc-copy] [data-enemy-art-box]{width:min(calc(100cqw - 4px),calc((100cqh - 12px)*1.25),280px)!important}
${TC}[data-tc-copy] .tc-sum{left:104px}
.tc-crown{position:absolute;left:-2px;bottom:calc(100% + var(--tc-art) - 15px);z-index:3;display:flex;padding:1px;border-radius:5px;background:#1a0d12c0;pointer-events:none}.tc-crown .mh-mark{color:#ffd96a!important}.tc-ex{position:absolute;left:-3px;right:-3px;bottom:calc(100% + 1px);display:flex;flex-direction:column;align-items:center;gap:1px}
${TC} .tc-chip.tc-chip{text-shadow:none}.tc-chip{display:inline-flex;align-items:center;gap:2px;height:18px;padding:0 7px;border-radius:9px;font-size:12px;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}.tc-chip small{font-size:10px}.tc-chip i{font-style:normal}.tc-chip.can,.tc-chip.hot{background:linear-gradient(#f6d77e,#c9902e);color:#2f1b02;box-shadow:0 0 0 1px #000}.tc-chip.hot{background:#f472b6}.tc-chip.on{background:#0f3a28;color:#a7f3d0;box-shadow:0 0 0 1px #34a878}.tc-chip.on[data-ex-last]{background:#8c2114;color:#fff0ea;box-shadow:0 0 0 1.5px #ff7a5c;animation:tcExLast 1.6s ease-in-out infinite}@keyframes tcExLast{50%{opacity:.88}}.tc-chip.off{background:#2e2927;color:#a99d95;box-shadow:0 0 0 1px #4d4541}.tc-chip.go{background:#f0c04a;color:#2f1b02;box-shadow:0 0 0 1px #000}.tc-chip.gd{background:#1c5a40;color:#d9ffe9;box-shadow:0 0 0 1px #000}.tc-chip.is-pending{box-shadow:0 0 0 1px #000,0 0 0 2.5px #fff3c0}
.tc-name{display:flex;align-items:center;justify-content:center;height:20px;container-type:inline-size;font-size:12px;white-space:nowrap}.tc-name>b{font-weight:900;font-size:max(10px,min(12px,calc(100cqw/var(--n))))}.tc-hit{display:flex;align-items:center;justify-content:center;gap:2px;width:100%;height:19px;border-radius:6px;background:#d92f1d;box-shadow:0 0 0 1px #000;font-size:14px;font-variant-numeric:tabular-nums}.tc-hit.is-dead{background:#fff;color:#b01505}.tc-down{font-size:10px;letter-spacing:-.03em;color:#a7f3d0}.tc-down i{font-style:normal}${TC} [data-slot-head] .tc-hit.tc-hit{text-shadow:none}.tc-half{flex:none;width:10px;height:10px;border-radius:50%;background:linear-gradient(90deg,#fff5 50%,#fff 50%)}
.tc-vital{display:block;font-variant-numeric:tabular-nums}.tc-hp{display:flex;align-items:baseline;justify-content:center;height:22px;font-size:19px;line-height:22px}.tc-hp small,.tc-gt small{font-size:10px;color:#b8a798}.tc-hp em{display:inline-flex;align-items:center;margin-right:2px;font-style:normal;font-size:11px;color:#a9dcff}
.tc-bar-h{height:8px}.tc-bar-h>i{background:#58c98a;transition-duration:1s}.tc-bar-h>.lo{background:repeating-linear-gradient(115deg,#ff5a45 0 3px,#5a0f08 3px 6px)}.tc-bar-h>.dn{background:#8d9a92}.tc-bar-h>.sh{height:4px;background:#a9dcff}.tc-bar-g{height:5px}.tc-bar-g>i{background:#ffc83d}
.tc-gt{display:flex;align-items:center;justify-content:center;gap:1px;height:20px;color:#ffd96a;font-size:14px;line-height:1}.tc-gt b{font-weight:900}
/* 手札と、下の端の行動の列 */
${TC} [data-card-discard]{align-items:flex-start;padding-top:22%;font-size:14px}${TC} [data-tactics-drag-card-placeholder]{border-color:#6b5a50;background:#1b1311}
${TC} [data-battle-hand]{height:auto!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}
${TC} [data-battle-hand]>[data-tc-cards]{flex:none!important;gap:5px;height:calc(var(--tc-ch) + 12px);padding:4px 6px 8px;overflow:visible!important}
${TC} [data-battle-hand] [data-hand-card][data-card-art]{scale:1.1 1.04}
${TC} [data-hand-card] .mh-card-art-gem.mh-card-art-gem{left:0!important;top:-3px!important;min-width:28px;height:24px!important;transform:none!important;border:2px solid #e0ad45!important;border-radius:12px;background:#1d1408!important;color:#ffe9a0!important;font:900 14px/20px system-ui,sans-serif!important;visibility:visible!important}
${TC} [data-hand-card] .mh-card-art-roman{top:3px;left:auto;right:0;transform:none;font-size:10px}
${TC} [data-hand-card][data-card-art]>[data-decoration]+div{left:0;right:0;top:43%;bottom:0;display:block}
${TC} [data-hand-card] [data-card-name]{position:absolute;left:0;right:0;top:1px;bottom:44px;height:auto!important;min-height:0;display:flex!important;align-items:center;justify-content:center;container-type:normal!important}
${TC} [data-hand-card] [data-card-name-band]{display:block!important;margin:0!important;padding:0!important;max-width:100%!important;background:none!important;overflow:visible!important;font:900 14px/1.12 'Hiragino Kaku Gothic ProN','Noto Sans JP',system-ui,sans-serif!important;letter-spacing:-.03em!important;text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000!important;white-space:nowrap!important;font-size:max(10px,min(14px,calc(76cqw/var(--n,4))))!important}
/* 1行の字数が多く、最小の字(10px)では札に入らないか隣の札の名前とくっつく時だけ、横幅を縮める(字の高さはそのまま) */
${TC} [data-hand-card] [data-card-name-band]:is([data-name-len="6"],[data-name-len="7"],[data-name-len="8"]){max-width:none!important;transform:scaleX(var(--sq,1))}${TC} [data-hand-card] [data-card-name-band][data-name-len="7"]{--sq:.9}${TC} [data-hand-card] [data-card-name-band][data-name-len="8"]{--sq:.8}
@media(max-width:359px){${TC} [data-hand-card] [data-card-name-band][data-name-len="6"]{--sq:.86}${TC} [data-hand-card] [data-card-name-band][data-name-len="7"]{--sq:.75}${TC} [data-hand-card] [data-card-name-band][data-name-len="8"]{--sq:.67}}
.tc-kind{position:absolute;left:0;right:0;top:-13px;text-align:center;font-size:11px;font-weight:900;line-height:13px;color:#ffe9b8;text-shadow:0 0 3px #000,0 1px 2px #000;pointer-events:none}.tc-kind.is-foot{top:auto;left:5px;right:5px;bottom:12%;height:20px;border-radius:6px;background:#160e0bdb;color:#fff6e2;line-height:20px;letter-spacing:-.03em;white-space:nowrap}
${TC} .tc-strip.tc-strip{position:absolute;left:0;right:0;bottom:0;height:44px!important;min-height:0;padding:0;border:0;display:flex;align-items:center;justify-content:center;text-shadow:none!important}${TC} .tc-strip.tc-strip::after{display:none}
.tc-strip>i{display:flex;align-items:center;justify-content:center;width:100%;height:34px;border-radius:9px;background:linear-gradient(#f3e3bd,#b89a5e);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #4a3412;color:#2a1a06;font-style:normal;font-size:12px;font-weight:900;white-space:nowrap}.tc-strip:active>i{transform:translateY(2px)}
.tc-why{position:absolute;z-index:30;left:0;right:0;bottom:0;height:44px;display:flex;align-items:center;justify-content:center;pointer-events:none}.tc-why.is-swap{pointer-events:auto;cursor:pointer}.tc-why>span{display:block;width:100%;padding:3px 1px;border-radius:6px;background:#2b2624;box-shadow:0 0 0 1px #8d7c70;color:#ffd9a0;font-size:11px;line-height:1.2;text-align:center}.tc-why.is-swap>span{box-shadow:0 0 0 1px #c9b49a,0 2px 0 1px #1a120d}.tc-why b{display:block;overflow:hidden;white-space:nowrap;font-weight:900;letter-spacing:-.04em}
${TC} [data-hand-card] [data-card-hate]{bottom:auto;top:33%;font-size:10px}
.tc-act{position:relative;z-index:40;flex:none;display:flex;align-items:center;gap:7px;padding:4px 8px 8px}.tc-act .tc-stone{height:44px;min-width:64px;padding:0 9px}.tc-lamp{width:11px;height:11px;border-radius:50%;background:#120c0b;box-shadow:0 0 0 1.5px #c9b49a}.tc-lamp.on{background:#ffd257;box-shadow:0 0 0 1.5px #3a2208,0 0 7px #ffb52e}
.tc-go{flex:1;min-width:0;height:48px;display:flex;align-items:center;justify-content:center;gap:9px;border-radius:12px;font-weight:900;white-space:nowrap}.tc-go.no{background:#2e2927;color:#b9ada5;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4d4541;font-size:14px}.tc-go.yes{border:3px solid transparent;background:${rfStone('#e2b048', 20, 70)};color:#2f1b02;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f!important;font-size:17px}
.tc-dots{display:flex;gap:4px}.tc-dots i{width:11px;height:15px;border-radius:3px;background:#0b0706;box-shadow:0 0 0 1.5px #8d7c70}.tc-dots i.on{background:#ffd257;box-shadow:0 0 0 1.5px #3a2208}
/* 押すと出る窓 */
.tc-dl{margin:0;font-size:13px;font-weight:900}.tc-dl>div{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:36px;padding:6px 4px;border-bottom:1px solid #ffffff24}.tc-dl dt{flex:none;opacity:.82}.tc-dl dd{margin:0;text-align:right}.tc-dt-mark{display:flex;align-items:center;gap:6px}.tc-look{display:grid;grid-template-columns:1fr 1fr;gap:10px 8px}.tc-look .tc-stone{height:52px;font-size:13px}.tc-h4{margin:14px 0 2px;font-size:13px;font-weight:900}
@media(orientation:portrait) and (max-height:700px),(orientation:landscape) and (max-height:520px){.tc-cfloat{left:64px;bottom:8px;width:96px;height:44px;flex-wrap:nowrap;padding:2px 4px;gap:3px}.tc-cbody .tc-bar{display:none}.tc-cnext{position:absolute;left:0;right:0;top:-15px;flex:none;padding:0 4px;border-radius:6px 6px 0 0;background:#0f2a1f}.tc-cskill{left:0;right:0;top:-17px;z-index:1;max-width:none;height:17px;padding:1px 5px;border-radius:6px 6px 0 0;line-height:15px}
${TC}[data-tc-copy] [data-battle-stage]{padding-left:160px!important;padding-right:76px!important}${TC}[data-tc-copy] .tc-sum{left:auto;right:8px;z-index:48;background:#120b0a;border-radius:9px}${TC}[data-tc-copy] .tc-total{height:44px;padding:0 7px;gap:3px}${TC}[data-tc-copy] .tc-total>span{display:none}${TC}[data-tc-copy] .tc-total b{font-size:16px}${TC}[data-tc-copy] .tc-total::after{display:none}${TC}[data-tc-copy] .tc-tip{display:none}${TC}[data-tc-copy] [data-enemy-popups]{left:160px;right:76px}${TC}[data-tc-raid] .tc-cfloat{bottom:3px}}
@media(max-width:700px) and (max-height:700px){${TC}[data-tc-copy] [data-enemy-popup]{padding-left:2px;padding-right:2px;padding-top:0;margin-top:0!important;font-size:max(14px,min(22px,24cqh))!important;letter-spacing:-.06em}}
${TC_LOW}{.tc-exl{display:none}${TC} [data-hand-card] [data-card-hate]{top:20%}.tc-dots.is-many{gap:2px}.tc-dots.is-many i{width:7px;height:13px}.tc-act .tc-go:has(.is-many){gap:6px}.tc-rail>.is-broken>i{display:none}.tc-hp em{font-size:10px;letter-spacing:-.05em}${TC}[data-tc-raid]{--tc-uh:140px;--tc-ch:104px}${TC}[data-tc-raid] [data-raid-status-row]{height:24px;margin:2px 0 0}${TC}[data-tc-raid] :is([data-raid-growth-chip],[data-raid-xmas-chain]){min-height:24px}${TC}[data-tc-raid] [data-raid-growth-chip]::after{inset:-1px 0 -20px}${TC}[data-tc-raid] .tc-int{margin:3px 6px 7px}${TC}[data-tc-raid] [data-tactics-clear-corner],${TC}[data-tc-raid] :is(.tc-sum,.tc-tip){bottom:3px}
.tc-debug{display:none}.tc-top .tc-stone{padding:0 6px;font-size:11px}.tc-sum{left:64px;right:78px;justify-content:space-between}.tc-total{height:32px;margin-bottom:0}.tc-total::after{content:"";position:absolute;inset:auto 0 -6px;height:44px}.tc-tip{font-size:10px;letter-spacing:-.05em;padding-left:7px;white-space:nowrap}.tc-hp small,.tc-gt small{display:none}.tc-act{gap:6px;padding:2px 8px 6px}.tc-act .tc-go{height:46px;font-size:16px}.tc-act .tc-go.no{font-size:13px}.tc-int{margin:4px 6px 8px}.tc-foe-hp small.is-long{display:none}.tc-total{gap:3px;padding:0 7px}.tc-total>span{display:none}.tc-total b{font-size:16px}.tc-tip>div{display:none}.tc-rail i{font-size:10px;letter-spacing:-.04em}.tc-rail>span{gap:2px}.tc-rail img{max-width:17px}.tc-kind:not(.is-foot){display:none}.tc-kind.is-foot{left:1px;right:1px;font-size:10px;letter-spacing:-.06em}
${TC} [data-hand-card][data-card-art]>[data-decoration]+div{top:36%}${TC} [data-hand-card] [data-card-name]{top:-4px}
.tc-why>span{font-size:10px}.tc-chip{font-size:11px;padding:0 6px}.tc-hit{font-size:12px;letter-spacing:-.05em;gap:0}.tc-down i{display:none}${TC} [data-tactics-slot-popups]{bottom:94px!important}${TC} ${TC_SLOT}:not([data-slot-empty]){padding-bottom:2px}.tc-hp{height:21px;line-height:21px}.tc-gt{height:18px}}
${TC_LAND}{${TC}[data-battle-speed]{grid-template-columns:58% minmax(0,1fr)!important;grid-template-rows:auto auto minmax(0,1fr) auto auto auto auto!important}
${TC}>*{grid-column:1!important}${TC}>[data-battle-stage]{grid-row:3!important}${TC}>[data-battle-buffs]{grid-row:4!important}${TC}>.tc-int{grid-row:5}${TC}>.tc-rail{grid-row:6}${TC}>[data-tactics-board-band]{grid-row:7!important}${TC}>[data-tactics-ex-intro]{grid-row:4!important;border:0!important}
${TC}>[data-battle-hand]{grid-column:2!important;grid-row:1/-1!important;justify-content:center;border-left:2px solid #6b5a50!important;background:#120c0b99!important;overflow:hidden!important}
${TC} [data-battle-hand]>[data-tc-cards]{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px 6px;height:auto;margin:0!important;padding:8px 8px 10px}${TC} [data-battle-hand]>[data-tc-cards]>*{grid-column:span 2;width:100%;max-width:none!important;height:var(--tc-ch)!important}${TC} [data-tc-cards]>:nth-child(4):nth-last-child(2){grid-column:2/span 2}${TC} [data-tc-cards]>:nth-child(4):last-child{grid-column:3/span 2}
.tc-int{margin:4px 6px 8px}.tc-foe-hp small.is-long{display:none}.tc-sum{justify-content:space-between}
${TC} ${TC_SLOT}:not([data-slot-empty]){display:grid;grid-template-columns:var(--tc-art) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:0 2px;padding:0 4px 3px 0}${TC} [data-tactics-attack-content]{grid-column:1;grid-row:1}${TC} [data-tactics-attack-image]{margin:0 0 2px}${TC} [data-tactics-slot-popups]{left:0;right:auto;width:calc(var(--tc-art) + 8px);top:19px!important;bottom:4px!important}
.tc-kind{top:-12px}
.tc-info{grid-column:2;grid-row:1;display:flex;flex-direction:column;justify-content:flex-end}.tc-info.is-empty{padding-bottom:40px}.tc-ex{position:static}.tc-exl{display:none}.tc-hp:has(em){justify-content:flex-end;align-items:center;gap:3px;font-size:14px;letter-spacing:-.04em}.tc-hp em{height:13px;margin:0;padding:0 2px;border-radius:3px;background:#a9dcff;color:#0b2a45;font-size:10px;line-height:13px;text-shadow:none}.tc-hp em .mh-mark{display:none}.tc-chip{padding:0 4px;font-size:11px}.tc-hp small,.tc-gt small{display:none}.tc-hp{font-size:18px}.tc-name{height:18px}.tc-name>b{font-size:max(10px,min(12px,calc(100cqw/var(--n))))}.tc-info:not(.is-empty)>.tc-name{order:-1;width:auto;margin:0 0 auto calc(-2px - var(--tc-art))}.tc-fxs.is-col{left:calc(-2px - var(--tc-art));right:auto;bottom:0;align-items:flex-start}.tc-crown{left:calc(1px - var(--tc-art));top:21px;bottom:auto}${TC} [data-slot-index][data-tc-fx] [data-tactics-attack-image]{margin-right:-10px}.tc-ex{align-items:stretch}.tc-ex .tc-chip{justify-content:center}
.tc-copy{display:grid;grid-template-columns:var(--tc-art) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:0 2px;padding:0 4px 3px 0}.tc-copy-art{grid-area:1/1}}
/* 横の最も小さい画面(568×320) */
@media(orientation:landscape) and (max-height:520px) and (max-width:700px){.tc-cskill{top:auto;bottom:0;height:16px;border-radius:0 0 8px 8px}${TC}{--tc-uh:95px;--tc-ch:112px}${TC}[data-tc-raid]{--tc-ih:36px;--tc-uh:93px}${TC}[data-tc-raid] [data-enemy-bar]{padding-bottom:2px!important}${TC}[data-tc-raid] [data-raid-status-row]{height:22px;margin:0}${TC}[data-tc-raid] :is([data-raid-growth-chip],[data-raid-xmas-chain]){min-height:22px}${TC}[data-tc-raid] .tc-int::after{content:"";position:absolute;inset:-4px 0}${TC}[data-tc-raid] .tc-int-dm{font-size:22px}
.tc-top .tc-stone{padding:0 6px;font-size:11px}.tc-debug{display:none}.tc-int{margin:2px 6px 7px}.tc-sum{left:64px;right:78px;justify-content:space-between}.tc-total{height:32px;gap:3px;padding:0 7px}.tc-total>span{display:none}.tc-total b{font-size:16px}.tc-total::after{content:"";position:absolute;inset:auto 0 -4px;height:44px}${TC} [data-tactics-clear-corner],.tc-sum,.tc-tip{bottom:3px}.tc-tip>div{display:none}.tc-tip{font-size:10px;letter-spacing:-.05em;padding-left:7px;white-space:nowrap}
${TC} ${TC_SLOT}:not([data-slot-empty]),.tc-copy{grid-template-columns:minmax(0,1fr);padding:0 3px 2px}${TC} [data-tactics-attack-content],.tc-copy-art{grid-area:1/1;align-items:flex-start;justify-content:flex-end}${TC} [data-tactics-attack-image]{margin:0 0 23px -3px}.tc-copy-art{display:flex;align-items:flex-end;justify-content:flex-start;margin:0 0 21px -3px}.tc-info{grid-area:1/1;text-shadow:0 0 3px #000,0 0 3px #000}.tc-info:not(.is-empty)>.tc-name{margin:0 -3px auto;height:17px;border-radius:6px 6px 0 0}${TC} .tc-info:not(.is-empty)>.tc-name{background:#1a0d1280!important}.tc-ex{position:absolute;left:auto;right:1px;top:auto;bottom:25px;align-items:flex-end;z-index:4}.tc-chip{height:16px;padding:0 3px;font-size:10px;letter-spacing:-.05em}.tc-info .tc-fxp:not(.is-more){padding-left:2px;padding-right:2px;letter-spacing:-.05em}.tc-vital{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);gap:1px 4px}.tc-hp{grid-area:1/1;height:17px;font-size:15px;line-height:17px;letter-spacing:-.04em}.tc-gt{grid-area:1/2;height:17px;gap:0;font-size:12px;letter-spacing:-.04em}.tc-down i{display:none}.tc-vital>.tc-bar{height:5px}.tc-bar-h{grid-area:2/1}.tc-bar-g{grid-area:2/2}.tc-hp:has(em){gap:2px;font-size:13px}.tc-vital:has(em) .tc-gt .mh-mark{display:none}.tc-hit{height:17px}.tc-fxs.is-col{left:0;bottom:25px}.tc-crown{left:0;top:19px}${TC} [data-tactics-slot-popups]{left:0;right:0;width:auto;bottom:24px!important}.tc-rail i{font-size:10px;letter-spacing:-.04em}.tc-rail>span{gap:2px}.tc-rail img{max-width:17px}
${TC} [data-battle-hand]>[data-tc-cards]{gap:7px 5px;padding:6px 6px 8px}.tc-kind:not(.is-foot){display:none}${TC} [data-hand-card] [data-card-name]{top:-6px}.tc-act{gap:6px;padding:2px 6px}.tc-act .tc-stone{min-width:50px;padding:0 5px;gap:2px}.tc-act .tc-stone .mh-mark{display:none}.tc-go{flex-direction:column;gap:3px}.tc-act .tc-go{font-size:13px}.tc-dots i{width:9px;height:9px}}
`;
