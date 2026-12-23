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
  rebirth: () => [[0, 'audio/se-rt-limit2.mp3']],
  transcend: () => [[0, 'audio/se-rt-transcend.mp3']],
  soul: (b, stage) => [[0, `audio/se-rt-soul${stage}.mp3`]],
  offering: () => [[0, 'audio/se-rt-offering.mp3']],
  donation: () => [[0, 'audio/se-rt-donation.mp3']],
  reincarnate: () => [[0, 'audio/se-rt-reincarnate.mp3']],
  dye: () => [[0, 'audio/se-rt-dye.mp3']],
};
// 強化した瞬間の音(2026-12-22 社長OK)。新しい画面だけ。今までの画面は今までの levelUp のまま。続けて押したら、前の音を止めてから鳴らす
const RITE_ENHANCE_SOUND = { enhance: 'audio/se-rt-enh.mp3', line: 'audio/se-rt-enh-line.mp3', reset: 'audio/se-ho-reset.mp3' }; // enhance = ふつう・超越 / line = 固有技・オリジナル・魂格特性 / reset = 魂格特性の振り直し
let riteEnhanceQuiet = () => {};
const riteEnhanceSound = (kind) => { if (!homeRefreshOn()) { Audio_.se.levelUp(); return; } riteEnhanceQuiet(); riteEnhanceQuiet = riteSounds([[0, RITE_ENHANCE_SOUND[kind]]]); };
// 1本の音に山の時刻が入っているので、遅れて鳴ると絵とずれる。その儀式の画面にいる間に、使う音だけを先に読んでおく(soul = 次の段階)
const riteWarmSounds = (screen, soul = 0) => {
  const kind = { MASU_FUSION: 'fusion', MASU_DONATION: 'donation', MASU_OFFERING: 'offering', MASU_REBIRTH: 'rebirth', MASU_REINCARNATE: 'reincarnate', MASU_TRANSCENDENCE: 'transcend', MASU_SOUL_RANK: soul ? 'soul' : '', DYE_SHEET: 'dye' }[screen]; // DYE_SHEET = 染色の窓を開いた時
  const list = screen === 'MASU_ENHANCE' ? [RITE_ENHANCE_SOUND.enhance] : screen === 'MASU_SOUL_TRAITS' ? [RITE_ENHANCE_SOUND.line, RITE_ENHANCE_SOUND.reset] : screen === 'MASU_DETAIL' ? [RITE_ENHANCE_SOUND.line] : /^MASU_REGENERATION/.test(screen) ? ['audio/se-rt-disc.mp3', 'audio/se-rt-disc-rare.mp3'] : kind ? RITE_SOUNDS[kind](2000, soul).map((x) => x[1]) : [];
  if (typeof Audio_ !== 'undefined' && Audio_.preloadSE) list.forEach((src) => Audio_.preloadSE(src));
};
const RefreshRite = ({ kind, main, sub, from = 0, to = 0, word, title, badge, children, onClose, silent = false, bare = false, stays = false, tier = 0, count = 1, marks = null }) => {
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
      {layer('front')}{word && <div data-rite="word" aria-hidden="true">{[...word].map((c, i) => <span key={i}>{c}</span>)}</div>}<div data-rite="flash"/>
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

// ==== 染色が決まった時 ====
// 色の帯が足もとから体のまわりを回って上り、通った所から新しい色になる。保存が済んだあとに出す(見せるだけ)。どこを押しても最後の形へ飛ぶ
//   before / after = 部位ごとの色。どちらも、その姿の絵(src)に合わせた形で受け取る
const riteDyeSoon = { until: 0 }; // 「この色に染める」を押してから、演出が画面に出るまでの目印(出たら 0 に戻す。出なかった時の逃げ道は5秒)。仲良し度のLvがちょうど上がっても、札を演出の後に回すため(44-growth-fx.jsx)
const RITE_DYE_T = { rise: 260, top: 1120, ready: 1420, end: 1900 };
const RefreshDyeRite = ({ baseId, src, name, before, after, onClose }) => {
  const host = useRef(null), skip = useRef(() => {}), [done, setDone] = useState(false);
  const shown = _dyedColorsOf(baseId, after, src), was = _dyedColorsOf(baseId, before, src), count = dyeRegionCountForArt(baseId, src), rows = Array.from({ length: count }, (_, i) => shown[i] || null);
  const art = (colors) => (isMonsterBeforeArt(baseId, src) ? withMonsterBeforeColors([], colors) : colors);
  useEffect(() => {
    riteDyeSoon.until = 0; const el = host.current, q = (n) => el.querySelector(`[data-rite="${n}"]`), W = el.offsetWidth, H = el.offsetHeight, wide = W > H, DP = Math.min(1.25, window.devicePixelRatio || 1), T = RITE_DYE_T; // 光とにじみなので、細かさは控えめでよい
    // 帯の色 = 今回変えた部位の色(元の色へ戻した部位は、うすい金)。色が多くても3本まで
    const diff = rows.map((c, i) => [c, was[i] || null]).filter(([a, b]) => a !== b).map(([a]) => (a ? getColorSwatchHex(a) : '#ffe9b0')), inks = [...new Set(diff.length ? diff : rows.filter(Boolean).map(getColorSwatchHex))].slice(0, 3); if (!inks.length) inks.push('#ffe9b0');
    const top = parseFloat(getComputedStyle(el).paddingTop) || 0, area = wide ? H : H - q('result').offsetHeight - 8, X = wide ? W * .27 : W / 2, mh = wide ? Math.min(area * .78, W * .46) : Math.min(area * .66, W * .88), low = wide ? H * .92 : area - Math.max(8, area * .05), s = Math.max(mh / 1.45 / RITE_DISC.rim, Math.min(W * .00146, low / 950)), feet = Math.min(low, 950 * s); // 絵の上の端が、画面の上に空きを作らない大きさにする
    const put = (e, x, y, w, h) => { e.style.left = `${x}px`; e.style.top = `${y}px`; e.style.width = `${w}px`; e.style.height = `${h}px`; };
    const place = q('place'); put(place, X - RITE_DISC.cx * s, feet - 950 * s, RITE_DISC.size * s, RITE_DISC.size * s);
    const [oldMon, newMon] = el.querySelectorAll('[data-rite="mon"]'), wet = q('wet'), [back, front] = [q('back'), q('front')], shade = q('shade'), res = q('result');
    // 新しい色の絵は、ひとまわり大きい箱(wet)に入れて、箱ごと下からぼかして見せる(しっぽなど、枠から出る所も切らない)
    const mw = mh * 1.3, wh = mh * 1.18, wl = X - mw / 2, wt = feet - mh * 1.12; put(wet, wl, wt, mw, wh); put(oldMon, X - mh / 2, feet - mh, mh, mh); put(newMon, X - mh / 2 - wl, feet - mh - wt, mh, mh);
    put(shade, X - mh * .42, feet - mh * .07, mh * .84, mh * .13); shade.style.opacity = .6; q('foot').style.opacity = wide ? 1 : .85;
    const ch = Math.min(H, feet + mh * .6); for (const c of [back, front]) { c.width = W * DP; c.height = ch * DP; c.style.height = `${ch}px`; }
    // 最後に広がる光は、画面いっぱいのぼけた色なので、粗い面(縦横4分の1)に描いて引き伸ばす
    const haze = q('haze'), HD = .25; haze.width = W * HD; haze.height = ch * HD; haze.style.height = `${ch}px`; const xh = haze.getContext('2d'); let misty = false; const xb = back.getContext('2d'), xf = front.getContext('2d'), rx = mh * .52, ry = rx * .24, head = feet - mh * 1.04;
    // 光のにじみの判子。1色につき1枚だけ作り、押して並べて筋にする(毎コマ、ぼかしを計算しない)
    const blot = (color, hard) => { const c = riteCanvas(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(hard, '#ffffffb8'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, 64, 64); return c; };
    const paint = inks.map((c) => blot(c, .42)), white = blot('#fff', .3), ink0 = blot('#000', .5), dab = (c, img, x, y, w, h, a, turn = 0) => { if (a <= .01 || w < .3) return; c.globalAlpha = Math.min(1, a); if (turn) { c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(img, x - w / 2, y - h / 2, w, h); };
    // 境目の形(波打って染みこむ縁)は最初に1枚だけ作り、上へ動かすだけにする(毎コマ作り直さない)
    const edgeH = mh * .4, edge = riteCanvas(mw * 1.3 / 2, (edgeH + wh * 1.6) / 2), ex = edge.getContext('2d'); ex.scale(.5, .5); ex.fillStyle = '#000'; ex.fillRect(0, edgeH * .62, mw * 1.3, wh * 2);
    for (let i = 0; i < 26; i += 1) { const w = mh * (.15 + .16 * riteRnd(i + 3)); ex.drawImage(ink0, i / 25 * mw * 1.3 - w, edgeH * (.5 + .14 * Math.sin(i * 1.9)) - w * .5 + riteRnd(i + 40) * mh * .05, w * 2, w * 1.7); }
    { const m = `url(${edge.toDataURL()})`; for (const k of ['maskImage', 'webkitMaskImage']) wet.style[k] = m; for (const k of ['maskSize', 'webkitMaskSize']) wet.style[k] = `${mw * 1.3}px ${edgeH + wh * 1.6}px`; for (const k of ['maskRepeat', 'webkitMaskRepeat']) wet.style[k] = 'no-repeat'; edge.width = 0; }
    const ease = (v) => (v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2), rise = (t) => ease(riteSeg(t, T.rise, T.top)), lanes = Math.max(2, Math.min(3, inks.length));
    // 筋の先の場所。k 本目ごとに、回る速さと上る速さが違う(追いかけ合う)。はじけた後は外へほどける
    const tip = (k, t) => { const u = (t - 110) / (T.top - 110), a = k * RITE_TAU / lanes + u * (9.4 + k * 1.5) + Math.sin(u * 5 + k * 2.1) * .5, over = Math.max(0, t - T.top) / 260, e = Math.max(0, Math.min(1.04, rise(t) + Math.sin(u * 7.5 + k * 2.4) * .07 * Math.sin(Math.max(0, Math.min(1, u)) * Math.PI))) + over * .12, w = rx * (1.02 + .1 * Math.sin(u * 6 + k * 3) + over * .5); return [X + Math.cos(a) * w, feet + ry * .1 + (head - feet) * e + Math.sin(a) * ry, Math.sin(a), a]; };
    const streak = (k, t, power) => { const N = 34, long = 430, ink = paint[k % inks.length], color = inks[k % inks.length], dots = [];
      for (let i = 0; i <= N; i += 1) { const u = i / N, at = t - u * long; if (at < 110) break; const [x, y, z] = tip(k, at); dots.push([x, y, z > 0 ? xf : xb, u, mh * power * (Math.pow(Math.min(1, u / .26), .8) * Math.pow(1 - u, 1.05) + .05 * (1 - u)) * (.9 + .2 * Math.sin(u * 13 + k * 2 + t * .008)) * (z > 0 ? 1 : .74) * (.32 + .68 * Math.sqrt(Math.abs(z)))]); } // 横で折り返す所は細くする
      dots.forEach((d, i) => { const [ax, ay] = dots[Math.max(0, i - 1)], [bx, by] = dots[Math.min(dots.length - 1, i + 1)], n = Math.hypot(bx - ax, by - ay) || 1; d.push(-(by - ay) / n, (bx - ax) / n); }); // 進む向きに直角(太さはこの向きに取る)
      for (let i = dots.length - 1; i >= 0; i -= 1) { const [x, y, c, u, w] = dots[i]; if (i % 3 === 0) dab(c, ink, x, y, w * .52, w * .44, .46 * (1 - u * .6)); else dab(c, ink, x, y, w * .27, w * .25, .5 * (1 - u * .8)); } // 外へにじむ色
      // 切れ目の無い筋を重ねる: はけの筋(上下に少しずれた細い線)→ 色の芯 → まん中の白い光。shift = 上下のずれ・wide = 太さ
      const line = (shift, wide, st, al, till = 1) => { for (const c of [xb, xf]) { c.fillStyle = st; c.globalAlpha = al * Math.min(1, power * 1.7); let run = []; const flush = () => { if (run.length > 2) { c.beginPath(); run.forEach(([x, y, h, nx, ny], i) => (i ? c.lineTo(x - nx * h, y - ny * h) : c.moveTo(x - nx * h, y - ny * h))); for (let i = run.length - 1; i >= 0; i -= 1) { const [x, y, h, nx, ny] = run[i]; c.lineTo(x + nx * h, y + ny * h); } c.fill(); } run = []; };
        for (const [x, y, own, u, w, nx, ny] of dots) { if (u > till) break; const off = w * shift * (1 + .5 * Math.sin(u * 17 + shift * 40)), pt = [x + nx * off, y + ny * off, Math.max(0, w * wide * (1 - Math.pow(u / till, 3))), nx, ny]; run.push(pt); if (own !== c) { if (run.length > 1) flush(); run = [pt]; } } flush(); } };
      line(-.085, .012, color, .8, .9); line(.095, .016, color, .75, .8); line(.06, .009, '#fff', .5, .6); line(0, .052, color, .85); line(0, .032, '#fff', .3, .85); line(-.004, .019, '#fff', .95, .7); };
    const render = (t) => {
      for (const c of [xb, xf]) { c.setTransform(DP, 0, 0, DP, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, ch); }
      const on = t >= T.top + 60, tb = t - T.top, y = feet + mh * .05 + (head - mh * .06 - feet) * rise(t - 60) - wt;
      // 境目: 大きさの違うにじみを横に並べ、波打たせながら上へ染みこませる。その下は全部新しい色
      oldMon.style.opacity = on ? 0 : 1; wet.style.opacity = t > T.rise ? 1 : 0;
      if (on) wet.style.webkitMaskImage = wet.style.maskImage = 'none'; else if (t > T.rise) wet.style.webkitMaskPosition = wet.style.maskPosition = `${(-mw * .15 + Math.sin(t * .006) * mw * .07).toFixed(1)}px ${(y - edgeH * .5).toFixed(1)}px`;
      if (tb > 0) newMon.style.transform = `scale(${1 + .05 * Math.sin(Math.min(1, tb / 320) * Math.PI)})`;
      if (t < T.top + 260) {
        for (let i = 0; i < 22; i += 1) { const l = riteSeg(t, riteRnd(i) * 120, 170 + riteRnd(i) * 150); if (l <= 0 || l >= 1) continue; const a = riteRnd(i + 9) * RITE_TAU + l * 1.6, d = 1 - l * l, r = mh * (.02 + .035 * riteRnd(i + 2)); dab(xf, paint[i % inks.length], X + Math.cos(a) * rx * (.5 + d * .9), feet - d * mh * (.25 + riteRnd(i + 4) * .6) + Math.sin(a) * ry, r * 1.7, r * 1.7, .9 * Math.sin(l * Math.PI)); }
        const power = riteSeg(t, 110, 330) * (1 - riteSeg(t, T.top - 20, T.top + 190)); if (power > .02) for (let k = 0; k < lanes; k += 1) streak(k, t, power);
        // 筋のふちから散る、絵の具のしぶきと光の粒
        for (let i = 0; i < 42; i += 1) { const st = 170 + i / 42 * (T.top - 170), l = riteSeg(t, st, st + 260 + 220 * riteRnd(i)); if (l <= 0 || l >= 1) continue; const k = i % lanes, [x0, y0, z, a] = tip(k, st), v = mh * (.07 + .17 * riteRnd(i + 5)), px = x0 + (Math.cos(a) * .9 - Math.sin(a) * .5) * v * riteOut(l), up = .5 + riteRnd(i + 8), py = y0 - v * up * riteOut(l) + l * l * mh * .12, c = z > -.2 ? xf : xb, r = mh * (.01 + .02 * riteRnd(i + 2)) * (1 - l * .5);
          if (i % 3) dab(c, paint[k % inks.length], px, py, r * 2.1, r * 3.4, 2.2 * (1 - l), Math.atan2(-up + l * 2, Math.cos(a)) + Math.PI / 2); else { dab(c, paint[k % inks.length], px, py, r * 5, r * 5, .5 * (1 - l)); dab(c, white, px, py, r * 1.9, r * 1.9, 1 - l); } }
      }
      if (misty || tb > -60) { xh.setTransform(HD, 0, 0, HD, 0, 0); xh.globalAlpha = 1; xh.clearRect(0, 0, W, ch); misty = tb > -60 && tb < 780; }
      if (tb > -60) { // 選んだ色の光が、体から外へふわっと広がって消える
        const cy = feet - mh * .5; inks.forEach((_, k) => { const l = riteSeg(tb, -60 + k * 70, 560 + k * 70); if (l <= 0 || l >= 1) return; const o = riteOut(l), a = k * RITE_TAU / inks.length - 1.3, far = inks.length > 1 ? mh * .16 * o : 0, w = mh * (.9 + 1.25 * o); dab(xh, paint[k], X + Math.cos(a) * far, cy + Math.sin(a) * far, w, w, .8 * Math.sin(Math.min(1, l * 3.2) * Math.PI / 2) * (1 - l)); });
        const g = riteSeg(tb, -60, 300); if (g < 1) dab(xf, white, X, cy, mh * (1.5 + .8 * g), mh * (1.7 + .8 * g), .42 * Math.sin(Math.min(1, g * 4) * Math.PI / 2) * (1 - g));
        for (let i = 0; i < 26; i += 1) { const l = riteSeg(tb, riteRnd(i) * 160, 420 + riteRnd(i + 1) * 340); if (l <= 0 || l >= 1) continue; const a = riteRnd(i + 13) * RITE_TAU, o = riteOut(l), d = mh * (.28 + .5 * riteRnd(i + 6) * o + .12 * o), r = mh * (.012 + .022 * riteRnd(i + 2)), px = X + Math.cos(a) * d, py = cy + Math.sin(a) * d * 1.05 - l * mh * .07; dab(xf, paint[i % inks.length], px, py, r * 2.6, r * 2.6, .85 * (1 - l)); if (i % 2) dab(xf, white, px, py, r, r, 1 - l); }
      }
      for (const c of [xb, xf]) c.globalAlpha = 1;
      const r = riteOut(riteSeg(t, T.top + 60, T.ready)); res.style.opacity = r; res.style.transform = `translateY(${(1 - r) * 34}px)`; res.style.pointerEvents = t >= T.ready ? 'auto' : 'none';
    };
    let raf = 0, start = 0, gone = false, told = false, live = false, quiet = () => {}; const finish = () => { if (told) return; told = true; setDone(true); riteChips(false); };
    const end = () => { cancelAnimationFrame(raf); render(T.end); finish(); }; let jump = prefersReducedMotion(); skip.current = () => { jump = true; quiet(); if (live) end(); };
    // 前と後の絵が染め上がるまで待つ(長くても1.2秒)。待ってからでないと、途中で色が飛ぶ
    const t0 = performance.now(), ready = () => [[oldMon, was], [newMon, shown]].every(([m, c]) => { const i = m.querySelector('img'); return i && i.complete && i.naturalWidth && (!c.some(Boolean) || m.querySelectorAll('img').length > 1 || !i.src.endsWith(String(src).replace(/^\.?\//, ''))); });
    const wait = () => { if (gone) return; if (!(ready() && place.complete) && performance.now() - t0 < 1200) { raf = requestAnimationFrame(wait); return; }
      live = true; render(0); el.setAttribute('data-ready', '1'); if (jump) { end(); return; }
      quiet = riteSounds(RITE_SOUNDS.dye());
      const step = (now) => { if (!start) start = now; const t = Math.min(T.end, now - start); render(t); if (t >= T.ready) finish(); if (t < T.end) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
    wait();
    return () => { gone = true; riteChips(true); cancelAnimationFrame(raf); quiet(); for (const c of [back, front, haze, ...paint, white, ink0]) { c.width = 0; c.height = 0; } };
  }, []);
  const mon = (key, colors) => <div key={key} data-rite="mon" aria-hidden="true"><DyedMonsterImage baseId={baseId} src={src} alt="" masuColors={art(colors)} className="w-full h-full object-contain" draggable={false}/></div>;
  return (
    <div ref={host} data-mh-rite="dye" className="mh-rite" role="dialog" aria-modal="true" aria-label={`${name}の色が変わりました`} onClick={() => { if (done) onClose(); else skip.current(); }}>
      <img data-rite="place" src={RITE_DISC.src} alt="" draggable={false}/><div data-rite="foot"/>
      <canvas data-rite="haze" aria-hidden="true"/><canvas data-rite="back" aria-hidden="true"/><div data-rite="shade"/>
      {mon('old', before)}<div data-rite="wet">{mon('new', after)}</div>
      <canvas data-rite="front" aria-hidden="true"/>
      <div data-rite="result" className="mh-rite-result" role="status" aria-live="polite">
        <div className="mh-rite-name"><b>{name}</b><span>染まった！</span></div>
        <div className="mh-rite-plate"><div className={`mh-rite-inks${count > 6 ? ' is-many' : ''}`}>{rows.map((c, i) => <span key={i}><i className={c ? '' : 'is-none'} style={c ? { background: getColorSwatchHex(c) } : undefined}>{c ? null : '元'}</i>{count > 1 ? DYE_REGION_LABELS[i] || i + 1 : '全身'}</span>)}</div></div>
        <PlateButton wide disabled={!done} onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); onClose(); }} className="w-full">閉じる</PlateButton>
      </div>
      {!done && <RiteSkip often onSkip={() => skip.current()}/>}
    </div>
  );
};
