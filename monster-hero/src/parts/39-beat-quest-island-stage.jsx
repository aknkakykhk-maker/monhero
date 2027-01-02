// 第3章の山場。演奏に入る時は戦場ごと外れる。既存の絵に、狙う場所と次の手の目印を重ねる。
const BEAT_QUEST_ISLAND_STAGE = new Map();
const beatQuestIslandRace = (no) => no === 24 || no === 29;
const beatQuestIslandGoal = (no) => no === 30 ? '大波を鎮めた' : beatQuestIslandRace(no) ? '競走に勝利' : '';
// 水の効果の左上の波。技の面でも同じ1コマを使う。読めない場合も手前の鈴だけを対象にする。
const beatQuestIslandPrepareWave = (stage) => {
  if (typeof Image !== 'function' || typeof document === 'undefined') return;
  let done;
  stage.wait = true;
  stage.ready = new Promise((ok) => { done = () => { stage.wait = false; ok(); }; }); // 登場の画面が、用意できた時に描き直す
  // 読めない・描くと空の時は、手前の鈴のまま始めて、読めた所で波に替える
  const retry = () => { done(); SURE_ART.until(BEAT_QUEST_ISLAND_ART.wave, cut); };
  const cut = (sheet) => {
    try {
      const cv = document.createElement('canvas');
      cv.width = 210; cv.height = 247;
      cv.getContext('2d').drawImage(sheet, 0, 0, 210, 247, 0, 0, 210, 247);
      if (!SURE_ART.inked(cv)) { SURE_ART.count(BEAT_QUEST_ISLAND_ART.wave); /* 受け取れているのに描けない時も、間を延ばしていく */ retry(); return; }
      cv.toBlob((blob) => { if (blob) stage.art.body = URL.createObjectURL(blob); done(); });
    } catch (_) { done(); /* 鈴のまま */ }
  };
  void SURE_ART.load(BEAT_QUEST_ISLAND_ART.wave).then((im) => { if (im) cut(im); else retry(); });
};
const beatQuestIslandStage = (foe) => {
  const no = foe.port.no;
  if (!BEAT_QUEST_ISLAND_STAGE.has(no)) {
    const body = no === 30 ? BEAT_QUEST_ISLAND_ART.bell : beatQuestMonImg(foe.look || foe.sp);
    if (!body) return null;
    // hw … 体の半分の幅に、揺れて画面の右端で切れない分の余白を足した物 / foot … 足もとの影(39-beat-quest-foe-look.jsx と同じ測り方)
    const hw = [.48, .4, .48, .43, .33, .47, .47, .28, .47, .42][no - 21], foot = [[52, 38, 95], [53, 26, 95], [48, 38, 95], [50, 36, 95], [58, 18, 95], [50, 38, 95], [48, 38, 95], [42, 16, 95], [50, 24, 95], [50, 38, 96]][no - 21];
    const wave = no === 30, stage = { no, kind: 'island' + no, tall: { 21: 1.45, 23: 1.35, 26: 1.15 }[no] /* 背の低い体は、絵の上が空いている分だけ大きく出す */, hot: no === 28 ? [.84, .46, 1] : wave ? [.31, .88, 1] : [1, .69, .34], art: { body }, hw, foot };
    BEAT_QUEST_ISLAND_STAGE.set(no, stage);
    if (wave) beatQuestIslandPrepareWave(stage);
  }
  return BEAT_QUEST_ISLAND_STAGE.get(no);
};
// 第24話の足跡と第30話の音符は同じ並び。手番ごとに増やしたり演奏から戻るたびに鳴らしたりしない。
// n … 第24話は、着地までに跳んだ数(敵の1手で2つ)。第30話は、ほどいた音の数
const beatQuestIslandPulses = (b) => { const p = b.foe.port; return p.no === 30 ? (p.land ? 8 : 8 - p.left) : p.land ? 8 : Math.min(7, 2 + 2 * (p.since || 0)); };
const BeatQuestIslandSong = ({ b, no, won = false }) => {
  const wave = no === 30, n = beatQuestIslandPulses(b);
  return <span className="bqis-score" data-sea={wave || undefined} data-island-score={won ? 8 : n} aria-hidden="true">
    {Array.from({ length: 8 }, (_, i) =>
      <i key={i} data-lit={i < n || won || undefined} data-pulse={(won ? i >= n : i === n - 1 || i === n - 2) || undefined} style={{ '--step': won ? i - n : i % 2 }}>
        <img alt="" src={wave ? BEAT_QUEST_ISLAND_ART.notes : 'images/card-tactics/l/paw.webp'} draggable={false}/>
      </i>)}
  </span>;
};
// 増えた音だけを戦いの画面で鳴らす。演奏や技の場面から戻っても鳴らし直さない。早く勝った時は残りを決着の場面で続ける
const BEAT_QUEST_ISLAND_SUNG = { key: '' };
const BeatQuestIslandVoice = ({ b, hold, ending }) => {
  const no = beatQuestIslandBoss(b)?.no, on = (no === 24 || no === 30) && !!b.run, won = b.over === 'win';
  const now = on ? beatQuestIslandPulses(b) : 0, was = React.useRef(0), key = on ? [b.run.seed, b.run.step, b.foe.acts, now, won ? 'win' : ''].join('|') : '';
  React.useEffect(() => {
    if (!on || BEAT_QUEST_ISLAND_SUNG.key === key || (won ? !ending : hold || b.over)) return undefined;
    BEAT_QUEST_ISLAND_SUNG.key = key;
    const from = won ? now : now > was.current ? was.current : 0, to = won ? 8 : now, timers = []; was.current = now;
    for (let i = from; i < to; i++) timers.push(setTimeout(() => beatQuestIslandRing(i), (won ? 1500 : 60) + (i - from) * 220));
    return () => timers.forEach(clearTimeout);
  }, [key, hold, ending]);
  return null;
};
// 決め技を予告している間の、体に重ねる合図 [形, 字]
const BEAT_QUEST_ISLAND_POSE = Object.freeze({ 21: ['shadow', '砂浜返し'], 22: ['shadow', 'がぶり'], 23: ['wind', '羽ばたき'], 24: ['wind', '八段跳び'], 25: ['wind', 'つむじ風'], 26: ['shadow', '岩殻突進'], 27: ['tune', '鈴しぐれ'], 28: ['chord', '重奏'], 29: ['wave', '地割り'], 30: ['surf', '大波'] });
const BeatQuestIslandSign = ({ foe }) => {
  const p = foe.port, no = p.no; if (foe.hp <= 0) return null;
  const badge = (name, img) => <i key={name} aria-hidden="true" className={'bqis-badge ' + name}><img alt="" src={img} draggable={false}/></i>;
  switch (no) {
    // 足もとに積んだ砂の壁。崩れている間は低い山だけ
    case 21: return <svg className="bqpt-sign" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet" aria-hidden="true">{p.sand ? <>
      <path d="M96 968Q120 842 214 806Q262 742 352 772Q430 700 540 752Q640 716 706 778Q812 778 842 850Q920 886 930 968Z" fill="#dcb877" stroke="#8a6231" strokeWidth="9" strokeLinejoin="round" />
      <path d="M96 968Q170 902 300 914T560 902T790 920T930 968Z" fill="#c39a58" />
      <path d="M214 806Q262 742 352 772Q430 700 540 752Q640 716 706 778" fill="none" stroke="#f7e0ac" strokeWidth="14" strokeLinecap="round" />
      <g fill="#a87c3e"><circle cx="300" cy="848" r="9" /><circle cx="462" cy="826" r="11" /><circle cx="604" cy="858" r="8" /><circle cx="742" cy="846" r="10" /></g>
    </> : <path d="M150 968Q230 926 330 944T560 930T760 946T880 968Z" fill="#d2ac69" stroke="#8a6231" strokeWidth="7" strokeLinejoin="round" />}</svg>;
    case 22: return badge(p.lid ? 'note' : 'note shut', BEAT_QUEST_ISLAND_ART.notes);
    case 25: return !p.land ? badge('leaf', BEAT_QUEST_ISLAND_ART.herb) : null;
    case 27: return p.next === 2 ? badge(Number.isInteger(p.pin) ? 'tag pinned' : 'tag', 'images/beat-quest-materials/bq_item_ticket.webp') : null;
    case 28: return <i className="bqis-strings" aria-hidden="true" data-loose={p.loose || undefined}>{Array.from({ length: p.loose ? 3 : p.thread }, (_, i) => <i key={i} style={{ '--thread': i + 1 }}/>)}</i>;
    case 29: return p.heavy ? null : badge('parcel', BEAT_QUEST_ISLAND_ART.chest);
    default: return null;
  }
};
// 横長では、敵の名前とライフの間に置く(39-beat-quest-battle.jsx の敵の札)。戦場に置くと体と行動の順に重なる
const beatQuestIslandSings = (b) => { const no = beatQuestIslandBoss(b)?.no; return no === 24 || no === 30 ? no : 0; };
const BeatQuestIslandField = ({ b, stage, down, turn, brace, open, wide }) => {
  const no = stage.no, wave = no === 30, [, redraw] = React.useState(0);
  // 大波の絵は、切り出しが終わってから届く。届いたら描き直す(それまでは出さない)
  React.useEffect(() => { let on = true; if (stage.ready) void stage.ready.then(() => { if (on) redraw((n) => n + 1); }); return () => { on = false; }; }, [stage]);
  return <>
    {wave ? <img className="bqis-far" alt="" src={BEAT_QUEST_ISLAND_ART.chere} draggable={false}/> : null}
    {stage.wait ? null /* 切り出しが済むまでは、別の絵を見せない */ : <BeatQuestFoeStage key={stage.art.body /* 動く絵の面は、最初に受け取った絵を持ち続ける */} foe={b.foe} stage={stage} turn={turn} brace={brace} open={open} down={down} />}
    {!wide && beatQuestIslandSings(b) ? <BeatQuestIslandSong key={b.foe.acts} b={b} no={no} won={down}/> : null}
  </>;
};
// 「効果」の窓: ボスの決まり
const BeatQuestIslandRules = ({ b }) => { const rows = beatQuestIslandRule(b); return rows.length ? <section data-beat-quest-island-rule><p className="nm">{b.foe.name}の特徴</p>{rows.map((x) => <p key={x}>{x}</p>)}</section> : null; };
const BEAT_QUEST_ISLAND_STAGE_CSS = `
.bqis-far,.bqis-badge,.bqis-strings,.bqis-score{pointer-events:none;user-select:none}
.bqis-far{position:absolute;right:0;bottom:32%;width:45%;height:51%;object-fit:contain;object-position:right bottom}
.bqp-wide .bqis-far{right:26%;bottom:27%;width:24%;height:46%}
.bqfl .bqis-badge{position:absolute;z-index:1;left:19%;bottom:2%;width:23%;height:23%;transform:rotate(-10deg)}
.bqfl .bqis-badge.note{left:33%;bottom:8%;transition:transform .3s}
.bqfl .bqis-badge.shut{transform:translateY(-60%) scale(.67) rotate(18deg)}
.bqfl .bqis-badge.leaf{left:60%;bottom:9%;transform-origin:0 0}
/* 大蛇: 狙う所は、絵のしっぽに付いた赤い荷札。輪で囲み、押さえたら輪を太くする */
.bqfl .bqis-badge.tag{box-sizing:border-box;left:78%;bottom:30%;width:20%;height:22%;transform:none;border:3px dashed #ffe276;border-radius:50%;box-shadow:0 0 8px #ffb52e}
.bqfl .bqis-badge.tag img{display:none}
.bqfl .bqis-badge.pinned{border:6px solid #ffe276}
.bqfl .bqis-badge.parcel{left:67%;bottom:67%;width:27%;height:27%;transform:none}
.bqfl .bqis-strings{position:absolute;z-index:1;left:25%;top:22%;width:44%;height:52%;transform:rotate(-10deg);transform-origin:left center;transition:transform .3s}
.bqfl .bqis-strings i{position:absolute;left:0;top:calc(8% + var(--thread)*19%);background:#221422;height:4px;border-block:1px solid #cea0db;width:100%;transform:rotate(calc((var(--thread) - 2)*7deg));transform-origin:right center}
.bqfl .bqis-strings[data-loose]{transform:translateY(20%) rotate(13deg)}
.bqis-strings[data-loose] i{background:none;height:13%;border:0;border-bottom:2px solid #332339;border-radius:50%}
.bqis-score{box-sizing:border-box;display:flex;position:absolute;z-index:2;width:min(56cqw,214px);right:max(7px,4cqw);bottom:6px;gap:1.5%;padding:3px 4px;border:2px solid #e8c481;background:#2e1e19ec;border-radius:100px;box-shadow:0 2px 3px #150b095e}
.bqv-camp .bqp-plate .nm>.bqis-score{position:static;flex:0 1 150px;min-width:84px;margin-left:auto;padding:2px 3px;border-width:1px}
.bqp-plate .nm>.bqis-score+.hpn{margin-left:4px}
.bqv-camp .bqp-main:not(.bqp-wide) .bqp-field>.bqis-score{top:98px;bottom:auto;right:8px;width:min(35cqw,150px)}
/* 決め技の予告の間ずっと出ている幕は、体の後ろへ回して薄くする(顔と体を隠さない) */
.bqfl .bqpt-signal.back{z-index:auto;opacity:.8}
/* 低い縦は、行動の順と敵の攻撃だけで欄が埋まる。同じ数と歌は見出しに出ている */
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){.bqv-camp .bqp-main:not(.bqp-wide) .bqp-field>.bqis-score{display:none}}
.mhqs>.bqis-score{right:50%;translate:50% 0;bottom:7%;width:min(72cqw,270px)}
.mhqs.bqp .ko-stamp.bqis-goal{font-size:min(17cqw,24cqh,82px);color:#fff3b0;-webkit-text-stroke:7px #17586b;text-shadow:0 4px 0 #0b2c38}
.bqis-score i{display:block;position:relative;flex:1 1 0;aspect-ratio:1;border-radius:50%;overflow:hidden;background:#655149;box-shadow:inset 0 1px 2px #110900bb}
.bqis-score i:nth-child(2n):not(:last-child){margin-right:2%}
.bqis-score i:not([data-lit]) img{opacity:.14}
.bqis-score i[data-lit]{background:#ffe798;box-shadow:0 0 5px #ffa329}
.bqis-score i img{display:block;width:100%;height:100%;position:absolute;inset:0;object-fit:contain}
.bqis-score[data-sea] i[data-lit]{background:#bff4ff;box-shadow:0 0 6px #80f0ff}
.bqv-camp .bqv-tech[data-port-attack] .bqpt-tech-mark{width:auto;padding:0 3px;font-size:11px}
@media(prefers-reduced-motion:no-preference){
  .bqis-score [data-pulse]{animation:bqisPulse .35s ease-out calc(.18s * var(--step)) both}
}
@keyframes bqisSwing{0%,to{transform:rotate(-12deg)}50%{transform:translate(20%,-15%) rotate(28deg)}}
@keyframes bqisPulse{0%{opacity:.15;transform:scale(.78)}50%{transform:translateY(-23%) scale(1.19)}to{opacity:1;transform:none}}
`;

// 港の技の面を共有。輪郭・軌道・色だけを技に合わせる。第24・29話の競走と波は撃破の絵にしない。
const BEAT_QUEST_ISLAND_MOVES = Object.freeze({
  岩はじき: ['bounce','#ffdf88'], ふた落とし: ['mast','#ffa95f'],
  砂つぶて: ['bounce','#ffd985'], 横ばさみ: ['pincer','#ffb35d'], 泡しぶき: ['bubble','#b0edff'], 砂浜返し: ['fork','#ffcf75',1],
  枝打ち: ['root','#a8db74'], 歯鳴らし: ['chime','#fff2b5'], 舌巻き: ['cord','#ff94b1'], 巻き舌がぶり: ['pincer','#ff83b3',1],
  羽根吹雪: ['petal','#bcefff'], 巣づくろい: ['leaf','#efbc74'], くちばし突き: ['pin','#ffcd53'], ふとん羽ばたき: ['snow','#cceaff',1],
  跳ね石: ['bounce','#f5deb7'], 砂蹴り: ['shadow','#ffd898'], 波渡り: ['steps','#76dfea'], 八段跳び: ['wind','#cbff82',1],
  草笛の風: ['chime','#bbfe95'], 木の葉舞い: ['leaf','#b8e883'], かご回し: ['net','#ffca65'], 坂道つむじ風: ['tornado','#9beab9',1],
  綱はじき: ['cord','#f3c383'], はさみ突き: ['pincer','#ff9374'], 桟橋揺らし: ['wave','#6dd4ff'], 岩殻突進: ['mast','#ffaf51',1],
  紙吹き矢: ['pin','#ffd991'], 紙吹雪: ['page','#ffedb6'], とぐろ巻き: ['eddy','#ffda75'], 鈴しぐれ: ['chime','#ffe66b',1],
  荷車突進: ['bundle','#ffd9ab'], 弓払い: ['blade','#ca9fff'], 糸巻き: ['thread','#c59afc'], 黒糸の重奏: ['chord','#de8bff',1],
  箱押し: ['bundle','#ffce89'], 肩当て: ['bounce','#ffc373'], 地響き: ['shadow','#f3c87e'], 砂浜の地割り: ['cross','#ffa856',1],
  潮騒: ['surf','#86e9eb'], 鈴弾き: ['chime','#fff68f'], さざ波: ['arc','#78d8ff'], 八音の大波: ['wave','#6ef0ff',1],
  烈火舞槍: ['fork','#ff733f',1],
});
const BEAT_QUEST_ISLAND_END_WAVE = Object.freeze(['song','#cbf5ff',1]);
const BEAT_QUEST_ISLAND_FINISH = Object.freeze(['steps','#ffe572',1]);
const beatQuestIslandFinishLook = (b) => { const n = beatQuestIslandBoss(b)?.no; return n === 30 ? BEAT_QUEST_ISLAND_END_WAVE : beatQuestIslandRace(n) ? BEAT_QUEST_ISLAND_FINISH : null; };
// 仕掛けが動いた手に、場面へ重ねる知らせ(39-beat-quest-battle.jsx の beatQuestPortStampOf が読む)
const BEAT_QUEST_ISLAND_STAMPS = Object.freeze({
  sand: ['break', '砂の壁が崩れた！', '次の1撃が有効'], futon: ['break', '布団を全部おろした！', '羽ばたきが単体に'],
  shell: ['break', '突進を弱めた！', '次の突進のダメージ低下'], pin: ['hold', '荷札を押さえた！', '鈴しぐれを軽減'],
  loose: ['break', '弓がゆるんだ！', '敵の攻撃低下'], heavy: ['break', '荷がくずれた！', '与ダメージ増・次の1手で立て直し'], steady: ['hold', '立て直した！', '次の攻撃上昇なし'],
  cage: ['heal', 'かごが届いた！'], tag: ['heal', '荷物が届いた！'], land: ['break', '着地した！', '攻撃の好機'], calm: ['break', '風がやんだ！', '攻撃の好機'], ebb: ['break', '波が引いた！', '攻撃の好機'],
});
const beatQuestIslandStamp = (log) => { const [k, t, s] = BEAT_QUEST_ISLAND_STAMPS[log.port]; return { k, t, s: log.back ? `ガッツ +${log.back.v}` : s || '' }; };

// 合図に先立つ構え。港と同じ関節の動かし方で、足場や荷物を支える側の腕は止めておく。
// 数値は既存の正方形の原画を1000として読んだ肩、爪、札の折り目の位置。第30話は奥のチェレを動かさず波を動かす。
const beatQuestIslandRigs = (portRig, E, joint, tide, puff) => ({
  island21: portRig(3.3, [.7, 1.2, 2.7], (o,x,y,p) => {
    // 大ガニ。手前のはさみと目。反対のかばんはそのまま。
    joint(o, 315, 722, .11*p.wave+.13*p.k, (1-E(200,401,x))*E(488,662,y));
    o[1] -= (9*p.beat+6*p.lag)*E(384,490,y)*(1-E(530,603,y))*E(317,422,x)*(1-E(663,745,x));
  }, [180,755]),
  island22: portRig(3.1, [.6, 2.05], (o,x,y,p) => {
    // ミミック。ふたの根元が軸。舌先はふたより遅れて振る。
    joint(o, 195, 442, -.052*p.wave-.055*p.k, 1-E(351,565,y));
    joint(o, 615, 537, p.tip*1.22+.062*p.k, E(550,799,x)*E(384,519,y)*(1-E(728,817,y)));
  }, [628,451]),
  island23: portRig(2.25, [.48,1.61], (o,x,y,p) => {
    // 布団をくわえたまま、翼の付け根を残して羽先が上がる。
    const side=x<510?-1:1;
    joint(o, 510+side*96, 570, side*(.129*p.lag-.134*p.k), E(100,276,Math.abs(x-510))*(1-E(540,790,y)));
    o[1] += p.lift * (1-E(697,956,y));
  }, [694,461]),
  island24: portRig(2.1, [.4, .88, 1.42, 1.84], (o,x,y,p) => {
    // 台を踏む足の位置から胸を落とし、耳は一拍遅らせる。
    o[1] += (17*p.beat + 23*p.k + 5*p.lag)*(1-E(540,870,y));
    joint(o,504,292,.14*p.tip+.067*p.lag+.09*p.k,1-E(128,334,y));
    joint(o,609,606,p.tip*1.2,E(642,807,x)*E(463,619,y));
  }, [556,788]),
  island25: portRig(3.7, [1.2,2.3], (o,x,y,p) => {
    // ゴースト。帽子としっぽを逆の向きに。かごの脇から風が抜ける。
    tide(o,y,p,988);
    joint(o,517,344,p.tip,1-E(220,360,y));
    o[0] += (18*p.lag+30*p.k)*E(567,879,y);
    o[1] += 25*p.wave*E(699,949,y);
  }, [715,750]),
  island26: portRig(3.5, [.88,2.32], (o,x,y,p) => {
    // 岩を沈め、両はさみを開く。
    const side=x<500?-1:1, arm=E(167,329,Math.abs(x-500))*E(470,690,y);
    joint(o,500+side*157,746,-side*(.085*p.wave+.122*p.k),arm);
    o[1]+=(7*p.lag+10*p.beat+11*p.k)*(1-E(392,708,y));
  }, [228,709]),
  island27: portRig(3.2, [.55,1.46,2.51], (o,x,y,p) => {
    // 大蛇(2027-01-01 の絵)。とぐろは地面に残し、首の付け根から頭を揺らす。右のしっぽは、鈴と荷札ごと別に振れる。
    const neck=1-E(560,860,x);
    joint(o,450,620,.036*p.wave-.05*p.k,(1-E(300,640,y))*neck);
    o[0] += .6*p.lift*E(330,500,y)*(1-E(500,680,y))*neck;
    joint(o,760,700,p.tip+.045*p.k,E(620,840,x)*(1-E(460,720,y)));
  }, [820,500]),
  island28: portRig(2.7, [.53,1.97], (o,x,y,p) => {
    // 弦を押さえる手と弓を引く手を分ける。
    tide(o,y,p);
    const w = (1-E(364,564,x))*E(162,311,y)*(1-E(412,553,y));
    o[0] += (16*p.lag-22*p.k)*w; o[1] -= (17*p.wave-16*p.k)*w;
    joint(o,604,319,p.tip,E(516,711,x)*(1-E(406,513,y)));
  }, [481,324]),
  island29: portRig(3, [.57,2.09], (o,x,y,p) => {
    // 名人。箱を支える右側は水平。左の岩の拳だけを下ろす。
    joint(o,332,477,.09*p.wave+.116*p.k-.078*p.beat,(1-E(192,407,x))*E(302,503,y));
    puff(o,x,y,501,466,164,.024*p.lag);
  }, [138,695]),
});
