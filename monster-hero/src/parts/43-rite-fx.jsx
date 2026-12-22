// 神殿の儀式の演出と魂格オーラの部品(2026-12-22)。描く所は 43-rite-engine.jsx、見た目は 42-refresh-d.jsx。印 homeRefreshOn() が入の端末だけが使う。
// 見た目だけ。保存・確率・費用・もらえる物には触らない(保存が済んだあとの結果を受け取って見せるだけ)。

// 魂格オーラ。呼ぶ側は今までの SoulRankAura のまま(16-ranking-detail-and-widgets.jsx が印を見て振り分ける)
const RefreshSoulAura = ({ stage, className = '' }) => {
  const ref = useRef(null), big = /is-ceremony/.test(className), still = /is-still/.test(className) || prefersReducedMotion();
  useEffect(() => {
    if (!ref.current) return undefined;
    const seed = Math.random();
    return soulAuraMount(ref.current, { stage, seed, still, px: big ? 480 : /is-(small|home|battle)/.test(className) ? 240 : 300, sparks: big || /is-battle/.test(className) });
  }, [stage, big, still]);
  return <span className={`mh-soul-aura is-stage-${stage} ${className}`} aria-hidden="true"><canvas ref={ref}/></span>;
};

// 演出の音。飛ばしたら、鳴っている溜めの音も止める
// 絵の時刻にそろえて鳴らす。now = 今すぐ(付けないと0.1秒遅れる)。読み込みで遅れた時は、遅れた分だけ先から鳴らして絵に追いつく
const riteSounds = (list) => {
  const timers = [], live = [], t0 = performance.now(); let off = false;
  if (typeof Audio_ !== 'undefined' && Audio_.fgPlaySeFile) for (const [ms, src, stopAt] of list) timers.push(setTimeout(() => {
    const at = () => { const late = performance.now() - t0 - ms; return late > 15 ? late / 1000 : 0; };
    Promise.resolve(Audio_.fgPlaySeFile(src, { now: true, wanted: () => !off, at })).then((s) => { if (!s) return; if (off) { s.stop(0.05); return; } live.push(s); if (stopAt) timers.push(setTimeout(() => s.stop(0.08), Math.max(0, stopAt - ms))); }).catch(() => {});
  }, ms));
  return () => { off = true; timers.forEach(clearTimeout); live.forEach((s) => { try { s.stop(0.12); } catch (_) { /* もう終わっている */ } }); };
};

// 仲良し度の札(44-growth-fx.jsx)は、演出の間は左下に出す。結果が出たら「閉じる」に重なるので消し、演出を閉じたら戻す
const riteChips = (on) => { const e = typeof document !== 'undefined' && document.querySelector('.mh-gfx-chips'); if (e) { e.style.transition = 'opacity .2s'; e.style.opacity = on ? '' : '0'; } };
// とばすボタン。どこを押しても飛ばせるが、何度もやる人のために押す所を見せる
const RiteSkip = ({ often, onSkip }) => <button type="button" className={`mh-rite-skip${often ? ' is-often' : ''}`} onClick={(e) => { e.stopPropagation(); onSkip(); }}>スキップ ▶</button>;

// 円盤石の再生。円盤がCDのように回り、光の柱からモンスターが現れて、結果の札が出る。どこを押しても最後の形へ飛ぶ
const RITE_DISC_ROWS = [['ライフ', 'hp', 'baseHp'], ['ちから', 'atk', 'baseAtk'], ['丈夫さ', 'def', 'baseDef'], ['ガッツ', 'guts', 'baseGuts']];
// born を渡すと、能力の札の代わりに説明文だけを出す(円盤石を買って新しいモンスターが生まれた時)。born = { note, label }。このとき masu は { id, name } だけでよい
let riteDiscSeen = 0; // この端末で開いてから見た回数。2回目からは、とばすボタンを大きく出す
const RefreshDiscRite = ({ masu, base, onClose, born = null, again = false }) => {
  const host = useRef(null), skip = useRef(() => {}), [done, setDone] = useState(false), tier = born ? 0 : riteDiscTier(masu, base), art = base.imgUrl || base.iconUrl;
  const [often] = useState(() => again || riteDiscSeen > 0); useEffect(() => { riteDiscSeen += 1; }, []);
  useEffect(() => {
    const el = host.current; let fx = null, raf = 0, start = 0, gone = false, quiet = () => {}, jump = prefersReducedMotion();
    const finish = () => { setDone(true); riteChips(false); };
    skip.current = () => { jump = true; quiet(); if (!fx) return; cancelAnimationFrame(raf); fx.render(fx.T.end); finish(); };
    Promise.all([riteDiscMount(el, { W: el.offsetWidth, H: el.offsetHeight, tier, top: parseFloat(getComputedStyle(el).paddingTop) || 0 }), ...[...el.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))]).then(([made]) => {
      if (gone) { made.free(); return; }
      fx = made; el.setAttribute('data-ready', '1'); if (jump) { fx.render(fx.T.end); finish(); return; }
      quiet = riteSounds([[0, tier === 2 ? 'audio/se-rt-disc-rare.mp3' : 'audio/se-rt-disc.mp3']]);
      const step = (now) => { if (!start) start = now; const t = now - start; fx.render(t); if (t >= fx.T.end) finish(); if (t < fx.rest) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }).catch(() => { if (gone) return; el.setAttribute('data-ready', 'plain'); finish(); }); // 描けない端末は、結果の札だけを出す
    return () => { gone = true; riteChips(true); cancelAnimationFrame(raf); quiet(); if (fx) fx.free(); };
  }, []);
  const layer = (n) => <canvas data-rite={n} aria-hidden="true"/>;
  return (
    <div ref={host} data-mh-rite="disc" data-tier={tier} className="mh-rite" role="dialog" aria-modal="true" aria-label={`${masu.name}が誕生しました`} onClick={() => { if (!done) skip.current(); }}>
      <div data-rite="cam">{layer('art')}{layer('face')}{layer('blur')}</div>
      <div data-rite="dim"/><div data-rite="foot"/>
      <div data-rite="cam2">{layer('sheen')}{layer('glow')}</div>
      {layer('back')}<div data-rite="shade"/>
      <img data-rite="mon" src={art} alt="" style={monsterArtStyle(art, undefined, 'object-contain')} draggable={false}/><div data-rite="mon" aria-hidden="true"><canvas data-white={art}/></div>
      {layer('front')}<div data-rite="flash"/>
      <div data-rite="result" className="mh-rite-result">
        <div className="mh-rite-name"><b>{masu.name}</b><span>誕生！</span></div>
        <div className="mh-rite-plate">
          {born ? <p className="is-note" style={JA_WRAP_STYLE}>{jaWrap(born.note || '')}</p> : <p>基礎値との差</p>}
          {!born && <div className="mh-rite-stats">{RITE_DISC_ROWS.map(([label, key, baseKey]) => { const value = masu.individualStats[key], gap = value - base[baseKey]; return <div key={key} data-rite-row className={gap > 0 ? 'is-up' : gap < 0 ? 'is-down' : ''}><i>{label}</i><b>{value}</b><u>{gap > 0 ? '+' : gap < 0 ? '−' : '±'}{Math.abs(gap)}</u></div>; })}</div>}
        </div>
        <PlateButton wide disabled={!done} onClick={onClose} className="w-full">{born ? born.label || '閉じる' : '一覧へ戻る'}</PlateButton>
      </div>
      {!done && <RiteSkip often={often} onSkip={() => skip.current()}/>}
    </div>
  );
};

// 儀式の演出を出している時間。押して早く閉じたら、残りの時計も止める(次の儀式を、前の時計が閉じてしまわないように)
let riteCloseNow = () => {}, riteStay = () => {}; // riteStay(ms) = いまから ms 後に閉じる(演出の長さに合わせて、結果を読む時間を残す)
const riteHold = (close, ms) => {
  let done = false; const run = () => { if (done) return; done = true; clearTimeout(id); close(); }; let id = setTimeout(run, homeRefreshOn() ? Math.max(ms, 9000) : ms); // 新しい演出は、始まってから riteStay で決め直す。9秒は、始まらなかった時の逃げ道
  riteCloseNow = run; riteStay = (wait) => { if (done) return; clearTimeout(id); id = setTimeout(run, wait); }; return run;
};

const riteSeenKinds = {}; // この端末で開いてから、儀式ごとに見た回数
// 合体・限界突破・超越・魂格進化・転生の演出。1回押すと最後の形へ飛び、もう1回押すと閉じる
// 儀式ごとに作った音を、始まりの 0ms に1本だけ鳴らす(山の時刻は音の中に入っている = 43-rite-engine.jsx の riteTimes に合わせて作った。時刻を変えたら音も作り直す)
const RITE_SOUNDS = {
  fusion: () => [[0, 'audio/se-rt-fusion.mp3']],
  rebirth: () => [[0, 'audio/se-rt-limit.mp3']],
  transcend: () => [[0, 'audio/se-rt-transcend.mp3']],
  soul: (b, stage) => [[0, `audio/se-rt-soul${stage}.mp3`]],
  offering: () => [[0, 'audio/se-rt-offering.mp3']],
  donation: () => [[0, 'audio/se-rt-donation.mp3']],
  reincarnate: () => [[0, 'audio/se-rt-reincarnate.mp3']],
};
// 強化した瞬間の音(2026-12-22 社長OK)。新しい画面だけ。今までの画面は今までの levelUp のまま。続けて押したら、前の音を止めてから鳴らす
const RITE_ENHANCE_SOUND = { enhance: 'audio/se-rt-enh.mp3', line: 'audio/se-rt-enh-line.mp3', reset: 'audio/se-ho-reset.mp3' }; // enhance = ふつう・超越 / line = 固有技・オリジナル・魂格特性 / reset = 魂格特性の振り直し
let riteEnhanceQuiet = () => {};
const riteEnhanceSound = (kind) => { if (!homeRefreshOn()) { Audio_.se.levelUp(); return; } riteEnhanceQuiet(); riteEnhanceQuiet = riteSounds([[0, RITE_ENHANCE_SOUND[kind]]]); };
// 1本の音に山の時刻が入っているので、遅れて鳴ると絵とずれる。その儀式の画面にいる間に、使う音だけを先に読んでおく(soul = 次の段階)
const riteWarmSounds = (screen, soul = 0) => {
  const kind = { MASU_FUSION: 'fusion', MASU_DONATION: 'donation', MASU_OFFERING: 'offering', MASU_REBIRTH: 'rebirth', MASU_REINCARNATE: 'reincarnate', MASU_TRANSCENDENCE: 'transcend', MASU_SOUL_RANK: soul ? 'soul' : '' }[screen];
  const list = screen === 'MASU_ENHANCE' ? [RITE_ENHANCE_SOUND.enhance] : screen === 'MASU_SOUL_TRAITS' ? [RITE_ENHANCE_SOUND.line, RITE_ENHANCE_SOUND.reset] : screen === 'MASU_DETAIL' ? [RITE_ENHANCE_SOUND.line] : /^MASU_REGENERATION/.test(screen) ? ['audio/se-rt-disc.mp3', 'audio/se-rt-disc-rare.mp3'] : kind ? RITE_SOUNDS[kind](2000, soul).map((x) => x[1]) : [];
  if (typeof Audio_ !== 'undefined' && Audio_.preloadSE) list.forEach((src) => Audio_.preloadSE(src));
};
const RefreshRite = ({ kind, main, sub, from = 0, to = 0, word, star, title, badge, children, onClose, silent = false, bare = false, stays = false, tier = 0, count = 1, marks = null }) => {
  const host = useRef(null), skip = useRef(() => {}), [done, setDone] = useState(false);
  useEffect(() => {
    const el = host.current; let fx = null, raf = 0, start = 0, gone = false, told = false, quiet = () => {}, jump = prefersReducedMotion(); const finish = () => { setDone(true); riteChips(false); }, cut = [], show = to > 0 ? { rise: 0 } : null;
    skip.current = () => { jump = true; quiet(); if (!fx) return; cancelAnimationFrame(raf); fx.render(fx.T.end); finish(); };
    const result = el.querySelector('[data-rite="result"]'), wide = el.offsetWidth > el.offsetHeight;
    for (const [n, s] of [['aura-from', from], ['aura-to', to]]) { const c = el.querySelector(`[data-rite="${n}"]>canvas`); if (c && s) cut.push(soulAuraMount(c, { show: n === 'aura-to' ? show : null, stage: s, px: 480, sparks: true, still: prefersReducedMotion() })); }
    riteDiscMount(el, { W: el.offsetWidth, H: el.offsetHeight, kind, stage: to, show, tier, count, marks, often: (riteSeenKinds[kind] = (riteSeenKinds[kind] || 0) + 1) > 1, bottom: wide ? 0 : bare ? 150 : Math.min(el.offsetHeight * .44, result.offsetHeight), top: parseFloat(getComputedStyle(el).paddingTop) || 0 }).then((made) => {
      if (gone) { made.free(); return; }
      fx = made; el.setAttribute('data-ready', '1'); if (jump) { if (kind !== 'fusion' && !bare && !stays) riteStay(4100); fx.render(fx.T.end); finish(); return; }
      if (kind !== 'fusion' && !bare && !stays) riteStay(fx.T.end + 2400);
      if (!silent) quiet = riteSounds(RITE_SOUNDS[kind](fx.T.burst, to));
      const step = (now) => { if (!start) start = now; const t = now - start; fx.render(t); if (t >= fx.T.ready && !told) { told = true; finish(); } if (t < fx.rest) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }).catch(() => { if (gone) return; el.setAttribute('data-ready', 'plain'); finish(); });
    return () => { gone = true; riteChips(true); cancelAnimationFrame(raf); quiet(); cut.forEach((f) => f()); if (fx) fx.free(); };
  }, []);
  const layer = (n) => <canvas data-rite={n} aria-hidden="true"/>;
  const mon = (n, m) => [<div key={n} data-rite={n} aria-hidden="true"><DyedMonsterImage baseId={m.baseId} src={m.src} alt="" masuColors={m.colors} className="w-full h-full object-contain" draggable={false}/></div>, <div key={`${n}-white`} data-rite={n} aria-hidden="true"><canvas data-white={m.src}/></div>];
  return (
    <div ref={host} data-mh-rite={kind} className="mh-rite" role="dialog" aria-modal="true" aria-label={title} onClick={() => { if (bare) return; if (done) onClose(); else skip.current(); }}>
      <div data-rite="cam">{layer('art')}{layer('face')}{layer('blur')}</div>
      <div data-rite="dim"/><div data-rite="foot"/>
      <div data-rite="cam2">{layer('sheen')}{layer('glow')}</div>
      {layer('back')}<div data-rite="shade"/>
      {from > 0 && <div data-rite="aura-from" aria-hidden="true"><canvas/></div>}{to > 0 && <div data-rite="aura-to" aria-hidden="true"><canvas/></div>}
      {mon('mon', main)}{sub && mon('sub', sub)}
      {layer('front')}{star && <div data-rite="star" aria-hidden="true">{star}</div>}{word && <div data-rite="word" aria-hidden="true">{[...word].map((c, i) => <span key={i}>{c}</span>)}</div>}<div data-rite="flash"/>
      {bare ? <p data-rite="result" className="mh-rite-word" role="status">{title}</p> : <div data-rite="result" className="mh-rite-result" role="status" aria-live="polite">
        <div className="mh-rite-name"><b>{main.name}</b><span>{title}</span></div>
        <div className="mh-rite-plate">{badge && <div className="mh-rite-badge">{badge}</div>}<div className="mh-rite-stats">{children}</div></div>
        <PlateButton wide disabled={!done} onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); onClose(); }} className="w-full">閉じる</PlateButton>
      </div>}
      {!done && !bare && <RiteSkip often onSkip={() => skip.current()}/>}
    </div>
  );
};
// 結果の札の1行。wide = 2列ぶんの幅
const RiteRow = ({ label, value, gain, wide = false }) => <div data-rite-row className={`${wide ? 'is-wide ' : ''}${gain ? 'is-up' : ''}`}><i>{label}</i><b>{value}</b>{gain ? <u>{gain}</u> : null}</div>;
const riteMon = (masu, base) => ({ baseId: masu.baseId, src: (base && (base.imgUrl || base.iconUrl)) || '', colors: getMasuColors(masu), name: masu.name });
const RITE_ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];
const RiteSkillRow = ({ a }) => (a.raisesSkill === false ? <RiteRow wide label="固有技ポイント" value={`所持 ${a.keptSkillPoints}`} gain="+1"/> : <RiteRow wide label={a.skillName} value={`Lv.${a.skillLevel}`} gain="UP"/>);
const RefreshRebirthRite = ({ a }) => {
  const stars = breakthroughStars(a.masu.rebirthCount || 1), final = isFinalBreakthroughCount(a.masu.rebirthCount);
  const at = Math.max(0, stars.filter((x) => x.key === stars[0].key).length - 1), before = breakthroughStars((a.masu.rebirthCount || 1) - 1), color = (x) => (!x ? undefined : x.image ? null : x.color); // 新しい星は、同じ色の並びのいちばん右
  const marks = { list: [0, 1, 2, 3, 4].map((i) => color(stars[i])), at, was: color(before[at]) };
  return <RefreshRite kind="rebirth" main={riteMon(a.masu, a.base)} title={final ? '最終限界突破！' : '限界突破！'} marks={marks} badge={<RebirthStars count={a.masu.rebirthCount || 1}/>} onClose={() => riteCloseNow()}>
    <RiteRow label="Lv上限" value={a.masu.levelCap}/><RiteRow label="強化P" value="" gain={`+${a.gainedPoints}`}/><RiteSkillRow a={a}/>
  </RefreshRite>;
};
const RefreshTranscendRite = ({ a }) => <RefreshRite kind="transcend" main={riteMon(a.masu, a.base)} title="超越！" word="超越" onClose={() => riteCloseNow()}>
  <RiteRow wide label="Lv上限" value={`${a.fromLevelCap} → ${a.toLevelCap}`} gain="解放"/><RiteRow wide label="超越ポイント" value="" gain="解放"/>
</RefreshRite>;
const RefreshSoulRite = ({ a }) => <RefreshRite kind="soul" main={riteMon(a.masu, a.base)} from={a.fromStage} to={a.toStage} title="魂格進化！" onClose={() => riteCloseNow()}>
  <RiteRow wide label="魂格" value={`${a.fromStage > 0 ? RITE_ROMAN[a.fromStage] : 'なし'} → ${RITE_ROMAN[a.toStage]}`}/><RiteRow wide label="Lv上限" value={`${a.fromLevelCap} → ${a.toLevelCap}`} gain="UP"/>
</RefreshRite>;
const RefreshReincarnateRite = ({ a }) => {
  const count = normalizeMasuProgression(a.masu).reincarnateCount, many = a.bulk > 1;
  return <RefreshRite kind="reincarnate" main={many ? { ...riteMon(a.masu, a.base), name: `${a.bulk}体` } : riteMon(a.masu, a.base)} title={many ? `計${a.total || a.bulk}回の転生！` : a.times > 1 ? `転生 ×${a.times}！` : '転生！'} onClose={() => riteCloseNow()}>
    {a.bulk ? <><RiteRow wide label="1回ごとに" value={`Lv.−${REINCARNATE_LEVEL_DROP}`} gain={`強化P +${REINCARNATE_POINTS}`}/><RiteRow wide label="固有技ポイント" value="1回ごとに" gain="+1"/></>
      : <><RiteRow label="Lv" value={`${a.fromLevel} → ${a.nextLevel}`}/><RiteRow label="転生" value={`${count}回`}/><RiteSkillRow a={a}/><RiteRow wide label="強化ポイント" value={Number(a.nextPoints || 0).toLocaleString()}/></>}
  </RefreshRite>;
};
// お布施。Lvが100以上伸びたら、刻みの輪が残る。結果は、閉じるまで出たまま(前の「お布施の結果」の窓の代わり)
const RefreshOfferingRite = ({ fx, onFinish }) => {
  const { plan, baseId, name, colors, src } = fx, base = ALL_PLAYER_MONSTERS[baseId], up = plan.toLevel - plan.fromLevel;
  return <RefreshRite kind="offering" tier={up >= 100 || plan.reincarnations > 0 ? 1 : 0} main={{ baseId, src: (base && (base.imgUrl || base.iconUrl)) || src, colors, name }} title={plan.reincarnations > 0 ? 'お布施と転生！' : plan.breakthroughs > 0 ? 'お布施と限界突破！' : 'お布施！'} stays onClose={onFinish}>
    <RiteRow wide label="Lv" value={`${plan.fromLevel} → ${plan.toLevel}`} gain={up > 0 ? `+${up}` : ''}/>
    <RiteRow wide label="絆経験値" value="" gain={`+${plan.xpGained.toLocaleString()}`}/>
    {plan.breakthroughs > 0 && <RiteRow wide label={`限界突破 ×${plan.breakthroughs}`} value={`上限 ${plan.fromCap} → ${plan.toCap}`}/>}
    {plan.reincarnations > 0 && <RiteRow label="転生" value={`×${plan.reincarnations}`}/>}
    {plan.gainedPoints > 0 && <RiteRow wide={!plan.reincarnations} label="強化P" value="" gain={`+${plan.gainedPoints.toLocaleString()}`}/>}
    <RiteRow wide label="使ったダイヤ" value={plan.spent.toLocaleString()}/>
    {plan.stopMessage && <p className="mh-rite-stop">{jaWrap(plan.stopMessage)}</p>}
  </RefreshRite>;
};
// 寄付。結果の窓は、このあと今までどおり別に出る(出ている長さも前と同じ1.5秒)
const RefreshDonationRite = ({ a }) => <RefreshRite kind="donation" bare count={a.count || 1} main={{ baseId: a.baseId, src: ((b) => (b && (b.imgUrl || b.iconUrl)) || a.src)(ALL_PLAYER_MONSTERS[a.baseId]), colors: a.colors, name: a.name }} title={(a.count || 1) > 1 ? 'みんな、いままでありがとう' : `${a.name}、いままでありがとう`} onClose={() => {}}/>;
const RefreshFusionRite = ({ d, onClose }) => {
  const mainBase = ALL_PLAYER_MONSTERS[d.mainBaseId], subBase = ALL_PLAYER_MONSTERS[d.subBaseId], pic = (b, icon) => (b && (b.imgUrl || b.iconUrl)) || icon;
  return <RefreshRite kind="fusion" main={{ baseId: d.mainBaseId, src: pic(mainBase, d.mainIconUrl), colors: d.mainColors, name: d.mainName }} sub={{ baseId: d.subBaseId, src: pic(subBase, d.subIconUrl), colors: d.subColors }} title="合体完了！" onClose={onClose}>
    <RiteRow wide label="絆Lv" value={`${d.before.level} → ${d.after.level}`} gain={d.gainedLevels > 0 ? `+${d.gainedLevels}` : ''}/>
    <RiteRow wide label={d.subCount > 1 ? `副${d.subCount}体の絆経験値` : `${d.subName}の絆経験値`} value="" gain={`+${d.gainedXp.toLocaleString()}`}/>
    {d.soulRankInherited && <RiteRow wide label="魂格を継承" value={`${d.soulRankFromStage > 0 ? RITE_ROMAN[d.soulRankFromStage] : 'なし'} → ${RITE_ROMAN[d.soulRankToStage]}`}/>}
    {d.inherited && <RiteRow wide label="固有技を継承" value={d.subName}/>}
    {d.inheritedReincarnateCount > 0 && <RiteRow wide label={`転生ボーナス ${d.inheritedReincarnateCount}回分`} value="" gain={`強化P +${d.inheritedReincarnatePoints}`}/>}
    <RiteRow wide label="使ったダイヤ" value={d.cost.toLocaleString()}/>
  </RefreshRite>;
};

// 正面のまま回って止まる円盤石(ほかの画面でも使う)。印 homeRefreshOn() の内側で使う。
//   <RefreshSpinDisc size={220} tone="gold" ms={1100} turns={3} onStop={…}>{止まったあとに重ねる物}</RefreshSpinDisc>
//   tone = blue / gold / rainbow。easing = stop(速く始まり減速)/ rise(ゆっくりから加速して急に止まる)。
//   still = true か、動きを減らす設定では、止まった形をすぐ出す。途中で still を true にすると、その場で止まった形になる
const RefreshSpinDisc = ({ size = 220, tone = 'blue', ms = 1100, turns = 3, easing = 'stop', still = false, onStop, children }) => {
  const box = useRef(null), stop = useRef(onStop), halt = useRef(still), jump = useRef(() => {}); stop.current = onStop; halt.current = still;
  const [done, setDone] = useState(false);
  useEffect(() => { if (still) jump.current(); }, [still]);
  useEffect(() => {
    let raf = 0, gone = false, disc = null, over = false, start = 0; const end = () => { if (over || gone) return; over = true; cancelAnimationFrame(raf); if (disc) disc.run(1); setDone(true); if (stop.current) stop.current(); };
    jump.current = () => { if (disc) end(); };
    riteSpinDiscMount(box.current, { size, tone, turns, easing }).then((d) => { if (gone) { d.free(); return; } disc = d; box.current.setAttribute('data-ready', '1'); if (halt.current || prefersReducedMotion()) { end(); return; }
      const step = (now) => { if (!start) start = now; const p = (now - start) / ms; if (p >= 1) { end(); return; } d.run(p, Math.min(1, p * 2.2)); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }).catch(end); // 描けなくても、止まった知らせは必ず出す
    return () => { gone = true; cancelAnimationFrame(raf); if (disc) disc.free(); };
  }, [size, tone]);
  return <div ref={box} className="mh-spin-disc" style={{ width: size, height: size }}>{['rim', 'face', 'blur', 'sheen', 'glow'].map((n) => <canvas key={n} data-disc={n} aria-hidden="true"/>)}{done && children ? <div className="mh-spin-disc-on">{children}</div> : null}</div>;
};
