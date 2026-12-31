// 第3章の山場。演奏に入る時は戦場ごと外れる。既存の絵に、狙う場所と次の手の目印を重ねる。
const BEAT_QUEST_ISLAND_STAGE = new Map();
const beatQuestIslandRace = (no) => no === 24 || no === 29;
const beatQuestIslandGoal = (no) => no === 30 ? '大波を鎮めた' : beatQuestIslandRace(no) ? '競走に勝利' : '';
// 水の効果の左上の波。技の面でも同じ1コマを使う。読めない場合も手前の鈴だけを対象にする。
const beatQuestIslandPrepareWave = (stage) => {
  if (typeof Image !== 'function' || typeof document === 'undefined') return;
  const sheet = new Image();
  let done;
  stage.ready = new Promise((ok) => { done = ok; }); // 登場の画面が、用意できた時に描き直す
  sheet.onerror = done;
  sheet.onload = () => {
    try {
      const cv = document.createElement('canvas');
      cv.width = 210; cv.height = 247;
      cv.getContext('2d').drawImage(sheet, 0, 0, 210, 247, 0, 0, 210, 247);
      cv.toBlob((blob) => { if (blob) stage.art.body = URL.createObjectURL(blob); done(); });
    } catch (_) { done(); /* 鈴のまま */ }
  };
  sheet.src = BEAT_QUEST_ISLAND_ART.wave;
};
const beatQuestIslandStage = (foe) => {
  const no = foe.port.no;
  if (!BEAT_QUEST_ISLAND_STAGE.has(no)) {
    const body = no === 30 ? BEAT_QUEST_ISLAND_ART.bell : beatQuestMonImg(foe.look || foe.sp);
    if (!body) return null;
    const s = [72, 75, 70, 69, 75, 75, 75, 74, 75, 69][no - 21];
    const wave = no === 30;
    const stage = { no, art: { body }, s, foot: 86, x: wave ? 49 : 59, sS: s + 5, xS: wave ? 58 : 69, sW: s + (no === 21 ? 26 : no === 23 ? 18 : 7), xW: wave ? 60 : 73 }; // 横幅の広い2体は、低い横画面でだけ大きく出す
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
  return <span className="bqis-score" data-island-score={won ? 8 : n} aria-hidden="true">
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
const BeatQuestIslandSign = ({ b, down }) => {
  const p = b.foe.port, no = p.no;
  if (down) return null;
  const badge = (name, img) => <i aria-hidden="true" className={'bqis-badge ' + name}><img alt="" src={img} draggable={false}/></i>;
  switch (no) {
    case 21: return p.sand ? badge('wall', 'images/card-tactics/l/land.webp') : null;
    case 22: return badge(p.lid ? 'note' : 'note shut', BEAT_QUEST_ISLAND_ART.notes);
    case 23: return p.land ? null : <>{badge('feather', 'images/beat-quest-armor/inst-feather-N.webp')}{p.futon > 1 ? badge('feather two', 'images/beat-quest-armor/inst-feather-N.webp') : null}</>;
    case 25: return !p.land ? badge('leaf', BEAT_QUEST_ISLAND_ART.herb) : null;
    case 26: return p.next !== 2 ? badge('shell', 'images/beat-quest-materials/bq_mat_rock.webp') : null;
    case 27: return p.next === 2 ? badge(Number.isInteger(p.pin) ? 'tag pinned' : 'tag', 'images/beat-quest-materials/bq_item_ticket.webp') : null;
    case 28: return <i className="bqis-strings" aria-hidden="true" data-loose={p.loose || undefined}>{Array.from({ length: p.loose ? 3 : p.thread }, (_, i) => <i key={i} style={{ '--thread': i + 1 }}/>)}</i>;
    case 29: return badge('parcel', BEAT_QUEST_ISLAND_ART.chest);
    default: return null;
  }
};
const BeatQuestIslandField = ({ b, stage, down, turn }) => {
  const no = stage.no, wave = no === 30, race = beatQuestIslandRace(no), p = b.foe.port;
  const [live,setLive] = React.useState(false);
  const rig = React.useRef(!wave && typeof BEAT_QUEST_FOE_GL === 'object' && BEAT_QUEST_FOE_GL.usable()).current;
  const v = { '--s': stage.s, '--x': stage.x, '--ft': stage.foot, '--sS': stage.sS, '--xS': stage.xS, '--sW': stage.sW, '--xW': stage.xW };
  const sank = no === 29 && !!p.heavy;
  const open = [23, 24, 26].includes(no) && beatQuestIslandOpen(b.foe);
  const path = wave ? (p.land ? 'calm' : p.next === 2 ? 'crest' : '') : sank ? 'sank' : open ? 'open' : '';
  return <>
    <i className="bqfl-sun" aria-hidden="true"/>
    {wave && <img className="bqis-far" alt="チェレ" src={BEAT_QUEST_ISLAND_ART.chere} draggable={false}/>}
    <div className={'bqp-foe-art bqfl bqis-stage island' + no + ' ' + path + (live && !down ? ' live' : '')} data-beat-quest-foe-stage={no} style={v}>
      <div className={'body' + (down && race ? ' finish' : '')}>
        {wave ? <i aria-label="八音の大波" role="img" className={'bqis-wave' + (down ? ' clear' : '')} style={{ backgroundImage: 'url("' + BEAT_QUEST_ISLAND_ART.wave + '")' }}/>
          : <img className={'art' + (down && !race ? ' down' : '')} src={stage.art.body} alt="" draggable={false}/>}
      </div>
      {rig && !down ? <BeatQuestFoePuppet art={stage.art} kind={'island' + no} hot={no === 28 ? [.84,.46,1] : [1,.69,.34]}
        mode={{ charge:turn ? 1 : 0, rage:0, weak:0 }} onReady={setLive}/> : null}
      <BeatQuestIslandSign b={b} down={down}/>
    </div>
    {(no === 24 || wave) && <BeatQuestIslandSong key={b.foe.acts} b={b} no={no} won={down}/>}
  </>;
};
const BEAT_QUEST_ISLAND_STAGE_CSS = `
.bqis-stage,.bqis-far,.bqis-badge,.bqis-strings,.bqis-score{pointer-events:none;user-select:none}
.bqis-far{position:absolute;right:0;bottom:32%;width:45%;height:51%;object-fit:contain;object-position:right bottom}
.bqis-stage .bqis-wave{position:absolute;bottom:0;left:7.5%;width:85%;height:100%;background:0 0/365.714% 274.494% no-repeat;transform-origin:50% 98%;transition:transform .45s}
.bqis-stage .bqis-wave.clear{transform:scaleY(.24);opacity:.35}
.bqis-stage.crest .bqis-wave:not(.clear){transform:scale(1.13,1.11)}
.bqis-stage.calm .bqis-wave:not(.clear){transform:scale(1,.69)}
.bqis-stage .bqis-badge{position:absolute;left:19%;bottom:2%;width:23%;height:23%;transform:rotate(-10deg)}
.bqis-stage .bqis-badge.note{left:33%;bottom:8%;transition:transform .3s}
.bqis-stage .bqis-badge.shut{transform:translateY(-60%) scale(.67) rotate(18deg)}
.bqis-stage .bqis-badge.feather{left:72%;bottom:34%}
.bqis-stage .bqis-badge.feather.two{left:60%;bottom:52%}
.bqis-stage .bqis-badge.leaf{left:60%;bottom:9%;transform-origin:0 0}
.bqis-stage .bqis-badge.tag{left:65%;bottom:7%;transform:rotate(20deg)}
.bqis-stage .bqis-badge.pinned{transform:rotate(-18deg);border-bottom:4px solid #ffe276}
.bqis-stage .bqis-badge.parcel{left:67%;bottom:67%;width:27%;height:27%;transform:none}
.bqis-stage .bqis-strings{position:absolute;left:20%;top:22%;width:59%;height:52%;transform:rotate(-10deg);transform-origin:left center;transition:transform .3s}
.bqis-stage .bqis-strings i{position:absolute;left:0;top:calc(8% + var(--thread)*19%);background:#221422;height:4px;border-block:1px solid #cea0db;width:100%;transform:rotate(calc((var(--thread) - 2)*7deg));transform-origin:right center}
.bqis-stage .bqis-strings[data-loose]{transform:translateY(20%) rotate(13deg)}
.bqis-strings[data-loose] i{background:none;height:13%;border:0;border-bottom:2px solid #332339;border-radius:50%}
.bqis-stage .body{transition:transform .38s,opacity .4s;transform-origin:50% 96%}
.bqis-stage.sank .body,.bqis-stage.sank .puppet{transform:translateY(9%)}
.bqis-stage .body.finish{transform:translate(13%,-6%) scale(.88)}
.bqis-score{box-sizing:border-box;display:flex;position:absolute;z-index:2;width:min(56cqw,214px);right:max(7px,4cqw);bottom:6px;gap:1.5%;padding:3px 4px;border:2px solid #e8c481;background:#2e1e19ec;border-radius:100px;box-shadow:0 2px 3px #150b095e}
.bqv-camp .bqp-wide .bqis-score{top:46px;bottom:auto;right:112px;width:min(33cqw,164px)}
.bqv-camp .bqp-main:not(.bqp-wide) .bqis-score{top:56px;bottom:auto;right:46px;width:min(48cqw,188px)}
/* 低い縦は、行動の順と敵の攻撃だけで欄が埋まる。同じ数と歌は見出しに出ている */
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){.bqv-camp .bqp-main:not(.bqp-wide) .bqis-score{display:none}}
.mhqs>.bqis-score{right:50%;translate:50% 0;bottom:7%;width:min(72cqw,270px)}
.mhqs.bqp .ko-stamp.bqis-goal{font-size:min(17cqw,24cqh,82px);color:#fff3b0;-webkit-text-stroke:7px #17586b;text-shadow:0 4px 0 #0b2c38}
.bqis-score i{display:block;position:relative;flex:1 1 0;aspect-ratio:1;border-radius:50%;overflow:hidden;background:#655149;box-shadow:inset 0 1px 2px #110900bb}
.bqis-score i:nth-child(2n):not(:last-child){margin-right:2%}
.bqis-score i:not([data-lit]) img{opacity:.14}
.bqis-score i[data-lit]{background:#ffe798;box-shadow:0 0 5px #ffa329}
.bqis-score i img{display:block;width:100%;height:100%;position:absolute;inset:0;object-fit:contain}
.bqis-stage.island30 + .bqis-score i[data-lit]{background:#bff4ff;box-shadow:0 0 6px #80f0ff}
.bqv-camp .bqv-tech[data-port-attack="荷札"] .bqpt-tech-mark{width:auto;padding:0 3px;font-size:11px}
@media(prefers-reduced-motion:no-preference){
 .bqfl.bqis-stage.island21 .body,.bqfl.bqis-stage.island29:not(.sank) .body:not(.finish){animation:bqisSide 3.6s ease-in-out infinite}
 .bqfl.bqis-stage.island23:not(.open) .body,.bqfl.bqis-stage.island25 .body,.bqfl.bqis-stage.island24:not(.open) .body:not(.finish){animation:bqisRise 2s ease-in-out infinite}
 .bqfl.bqis-stage.island30 .body{animation:bqisSurf 2.5s ease-in-out infinite}
 .bqfl.bqis-stage.sank .body,.bqfl.bqis-stage .body.finish,.bqfl.bqis-stage.open .body{animation:none}
 .bqis-badge.feather,.bqis-badge.leaf,.bqis-badge.tag:not(.pinned){animation:bqisSwing 1.7s ease-in-out infinite}
 .bqis-score [data-pulse]{animation:bqisPulse .35s ease-out calc(.18s * var(--step)) both}
}
@keyframes bqisSwing{0%,to{transform:rotate(-12deg)}50%{transform:translate(20%,-15%) rotate(28deg)}}
@keyframes bqisSide{0%,to{transform:translateX(0)}35%,50%{transform:translateX(-5%)}65%,85%{transform:translateX(3%)}}
@keyframes bqisRise{0%,to{transform:translateY(0)}50%{transform:translateY(-6%)}}
@keyframes bqisSurf{0%,to{transform:scale(1,.91)}50%{transform:translateX(-3%) scale(.98,1.02)}}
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
    // 大蛇。札の折り目から首が伸び、穴の開いた部分を残して鈴が振れる。
    joint(o,614,404,.046*p.wave-.066*p.k,1-E(262,506,y));
    o[0] += p.lift*E(365,515,y)*(1-E(573,723,y));
    joint(o,783,563,p.tip*1.4+.065*p.k,E(642,828,x)*E(395,567,y));
  }, [780,538]),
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
