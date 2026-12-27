// 第3章「次に開ける人へ」。台本の1行の間だけ持つ。演奏や持ち物、保存、周回にはつながない。
const BEAT_QUEST_ISLAND_ART = Object.freeze({
  herb: 'images/success/items/uketsugi-grass.png',
  ribbon: 'images/accessory/kiki-ribbon-N.webp',
  chest: 'images/ui/beat-quest-lab/fuse-box.webp',
  bell: 'images/beat-quest-materials/bq_uniq_bell.webp',
  notes: 'images/beat-quest-materials/bq_mat_note.webp',
  wave: 'images/fx/battle/boost-water.webp',
  shine: 'images/ui/beat-quest-fx/crit-rainbow-star.webp',
  chere: 'images/monsters/bq-story/30.webp',
  path: 'images/story-bg/bq3_bg_chest_cape_color.jpg',
});
const BEAT_QUEST_ISLAND_BELL = 'audio/se-mb-p-bell.mp3';
const beatQuestIslandRing = (index) => {
  if (typeof Audio_ === 'undefined' || !Audio_?.fgPlaySeFile) return;
  // ハムの足跡とミーアの歌。既存の鈴を同じ8音の間隔で鳴らす。消音は本体の設定に従う。
  const rate = 0.56 * Math.pow(2, [0, 2, 4, 2, 0, 2, 4, 7][index] / 12);
  Audio_.fgPlaySeFile(BEAT_QUEST_ISLAND_BELL, { rate, db: -9, now: true });
};
// 0が上。右回りに増やし続け、左→上でも反転させない。
const beatQuestIslandBoxStart = (kind) => ({ stem: kind === 'lesson' ? 1 : 2, bow: kind === 'pack' ? 3 : 2, opened: 0, bulk: false, tip: false });
const beatQuestIslandReady = (kind, s) => kind === 'cape' ? s.opened === 8 : kind === 'lesson' ? s.stem % 4 === 2 : s.bow % 4 === 0 && s.stem % 4 === 0;
const beatQuestIslandSpin = (kind, s, action) => {
  const turn = (q) => (4 - q % 4) % 4;
  if (action === 'assist') return { ...s, bow: s.bow + turn(s.bow), stem: s.stem + turn(s.stem - (kind === 'lesson' ? 2 : 0)), tip: false };
  return { ...s, bow: s.bow + (action === 'box' ? 1 : 0), stem: s.stem + 1, tip: false };
};
const beatQuestIslandBoxLine = (kind, s, line) => {
  const ready = beatQuestIslandReady(kind, s);
  if (kind === 'cape') {
    if (ready) return ['みゅあ', '……あっ！ チェレ！'];
    if (s.opened === 7) return ['あつ', line.t];
    if (s.opened) return ['ミーア', ['ラン！', 'リ！', 'ラ！', 'リ！', 'ラン！', 'リ！'][s.opened - 1] + '　' + ['ひとつ目の石が上がったわ。', 'ふたつ目。次は少し高くね。', 'あら、また薬草がひとつ。', 'もう半分、海に道ができたわ。', 'ここまでみんな、薬草ね。', 'もうすぐ向こうの岸ね。'][s.opened - 1]];
    return ['ミーア', '今度は鈴の音に合わせて、低い台から順にね。'];
  }
  if (kind === 'lesson') return ready ? ['あつ', 'おっ、今度は指が届くよ！'] : ['みゅあ', s.tip ? '茎をもうちょっと、あつのほうへ！' : '茎を手前に向けてみよ！ あつの指、届くかな？'];
  if (kind === 'return') return ['みゅあ', ready ? 'うん、これなら届くね。' : s.tip || s.bow !== 2 ? 'リボンの端、もうちょっと向こうだね。' : '向こうから、あとちょっと届かないね。'];
  if (ready) return ['みゅあ', 'うん、どっちもチェレのほうだね！'];
  if (s.bow % 4 === 0) return ['きき', 'リボンはそのまま、茎だけチェレさんのほうへ♪'];
  if (s.tip || s.bow !== 3 || s.stem !== 2) return ['きき', '箱を回すと、中の薬草も一緒に回りまつよ。'];
  return ['みゅあ', '茎もリボンも、チェレのほうだよ♪'];
};
// 岬の同じ構図の2枚を重ねる。色の戻る前は、鳴った分の石だけを手前から見せる。
// 原画の石の上端（縦1254）。八つの先、水平線までの道と周りの草木は次の台詞で色が戻る。
const BEAT_QUEST_ISLAND_STEPS = [576, 548, 529, 516, 505, 498, 491, 486, 482];
const BeatQuestIslandBox = ({ line, bg, id, step, onDone }) => {
  const kind = line.islandBox, lesson = kind === 'lesson', cape = kind === 'cape', sealed = kind === 'return';
  const [s, set] = React.useState(() => beatQuestIslandBoxStart(kind));
  const locked = React.useRef(false), n = s.opened, ready = beatQuestIslandReady(kind, s);
  const [who, words] = beatQuestIslandBoxLine(kind, s, line), A = BEAT_QUEST_ISLAND_ART;
  const dir = (i) => ['上', '右', '下', '左'][i % 4];
  const label = lesson ? '手前はあつ。茎は' + dir(s.stem) : '上はチェレ、下はみゅあ。リボンは' + dir(s.bow) + (sealed ? '' : '、茎は' + dir(s.stem));
  const open = (bulk) => {
    if (n >= 8) return;
    beatQuestIslandRing(n);
    set({ ...s, opened: n + 1, bulk: bulk && n < 7 });
  };
  React.useEffect(() => {
    if (typeof Audio_ !== 'undefined') Audio_?.preloadSE?.(BEAT_QUEST_ISLAND_BELL);
  }, []);
  React.useEffect(() => {
    if (!s.bulk) return;
    const timer = setTimeout(() => open(true), n === 7 ? 680 : 240);
    return () => clearTimeout(timer);
  }, [s.bulk, n]);
  const spin = (what) => {
    const next = beatQuestIslandSpin(kind, s, what);
    beatQuestIslandRing(beatQuestIslandReady(kind, next) ? 7 : what === 'box' ? 0 : 2);
    set(next);
  };
  const done = () => {
    if (!ready) { set({ ...s, tip: true }); return; }
    if (locked.current) return;
    locked.current = true;
    onDone();
  };
  const names = ['一', '二', '三', '四', '五', '六', '七', '八'];
  const desc = ready ? '開封完了' : names[n] + 'つ目を開く';
  const art = (key) => <img alt="" src={A[key]} draggable={false} />;
  return <div data-event-story={id} data-story-step={step} data-bq-box={kind} role="dialog" aria-modal="true" aria-label={cape ? '岬の八つの箱' : '次に開ける人へ'} style={{ backgroundImage: 'url("' + bg + '")' }}>
    <style>{BEAT_QUEST_ISLAND_BOX_CSS}</style>
    <div className="bqi-room">
      <div className="bqi-head">{art(cape ? 'bell' : 'chest')}<b>{cape ? '岬の八つの箱' : '次に開ける人へ'}</b>{cape && <span aria-live="polite">飛び石　{n}/8</span>}</div>
      <div className="bqi-stage">
        {cape ? <div className="bqi-crossing">
          <div className="bqi-approach" aria-hidden="true">
            <div className="bqi-sea" style={{ backgroundImage: 'url("' + bg + '")' }}>
              <div data-bq-stones={n} style={{ backgroundImage: 'linear-gradient(#ffffff30,#ffffff30),url("' + A.path + '")', clipPath: 'inset(' + (100 * BEAT_QUEST_ISLAND_STEPS[n] / 1254) + '% 42% 54% 41%)' }}/>
            </div>
          </div>
          <div className="bqi-eight">{names.map((name, i) => {
          const opened = n > i, active = n === i;
          return <button key={i} type="button" data-bq-lid={i + 1} data-open={opened || undefined} aria-label={name + 'つ目の箱' + (opened ? i === 7 ? '、チェレ' : '、薬草' : '')} disabled={!active || s.bulk} onClick={() => open(false)}>
            {art(opened ? i === 7 ? 'chere' : 'herb' : 'chest')}
            {active && !s.bulk && <span>{i + 1}</span>}
          </button>;
        })}</div>
        </div> : <>
          <img className="bqi-actor" alt="" src={assistantFullBodyImageOf(lesson ? 'atsu' : 'mua', ready ? 'happy' : 'normal')} draggable={false} />
          <div className="bqi-box" data-ready={ready || undefined} role="img" aria-label={label} aria-live="polite">
            <div className="bqi-in" style={{ transform: 'rotate(' + (s.bow - (sealed ? 2 : 3)) * 90 + 'deg)' }} />
            {sealed ? <div className="bqi-lid" style={{ transform: 'rotate(' + (s.bow - 2) * 90 + 'deg)' }}>{art('chest')}</div> :
              <div className="bqi-herb" style={{ transform: 'rotate(' + (s.stem - 2) * 90 + 'deg)' }}>{art('herb')}</div>}
            {!lesson && <div className="bqi-wrap" style={{ transform: 'rotate(' + s.bow * 90 + 'deg)' }}>{art('ribbon')}</div>}
            {!lesson && <div className="bqi-seat">チェレの席</div>}
            <div className="bqi-near">{lesson ? 'あつ' : 'みゅあ'}</div>
          </div>
        </>}
      </div>
      <div className="bqi-desk">
        <div className="bqi-paper" aria-live="polite"><b>{who}</b><p>{words}</p></div>
        <div className="bqi-actions">
          {cape ? ready ? <button type="button" data-bq-box-next onClick={done}>次へ</button> : <>
            <button type="button" data-bq-box-one disabled={s.bulk} onClick={() => open(false)}>{art('chest')}{desc}</button>
            <button type="button" data-bq-box-all disabled={s.bulk} onClick={() => open(true)}>{s.bulk ? '開封中' : '一括で開く'}</button>
          </> : <>
            {!lesson && <button type="button" data-bq-box-turn onClick={() => spin('box')}>{art('ribbon')}箱を回す</button>}
            {!sealed && <button type="button" data-bq-box-herb onClick={() => spin('herb')}>{art('herb')}薬草を回す</button>}
            <button type="button" data-bq-box-assist onClick={() => spin('assist')}>おまかせ</button>
            <button type="button" data-bq-box-next data-ready={ready || undefined} onClick={done}>{lesson ? '薬草を渡す' : sealed ? '小箱を渡す' : 'ふたを閉じる'}</button>
          </>}
        </div>
      </div>
    </div>
  </div>;
};
const BEAT_QUEST_ISLAND_BOX_CSS = `
[data-bq-box]{position:fixed;inset:0;z-index:77000;isolation:isolate;display:grid;container:bqi/size;background:#302216 center/cover;color:#fff7df;font:800 16px/1.45 "Hiragino Maru Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif;--bqi-wood:#3f3020 url("images/ui/beat-quest-battle/battle-command-desk.png") center/cover}
[data-bq-box] *{box-sizing:border-box}
[data-bq-box] button{display:flex;justify-content:center;align-items:center;gap:4px;min-width:0;min-height:44px;color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
[data-bq-box] button:focus-visible{outline:3px solid #ffdb57;outline-offset:2px}
[data-bq-box] button:active:not(:disabled){transform:translateY(2px)}
[data-bq-box] img{display:block;object-fit:contain;width:100%;height:100%;user-select:none;pointer-events:none}
.bqi-room{width:min(100%,1260px);height:100%;min-height:0;margin:auto;display:grid;grid-template-rows:auto minmax(0,1fr) auto}
.bqi-head,.bqi-desk{background:var(--bqi-wood);padding-inline:max(12px,var(--mh-sa-left,env(safe-area-inset-left,0px))) max(12px,var(--mh-sa-right,env(safe-area-inset-right,0px)))}
.bqi-head{display:flex;gap:8px;align-items:center;justify-content:center;border-bottom:2px solid #cea457;padding-block:calc(8px + var(--mh-sa-top,env(safe-area-inset-top,0px))) 8px;color:#fff4cf;text-shadow:0 2px #291607}
.bqi-head img{width:36px;height:36px}
.bqi-head span{color:#ffda83;margin-left:12px;font-size:15px}
.bqi-stage{position:relative;overflow:hidden;min-height:0;container-type:size}
.bqi-stage .bqi-actor{position:absolute;left:0;bottom:6%;width:34%;height:88%;filter:drop-shadow(0 5px 4px #39190b50)}
.bqi-box{position:absolute;left:65%;top:50%;width:min(51cqw,57cqh,320px);aspect-ratio:1;transform:translate(-50%,-50%);border:2px solid #ffda7d;border-radius:15px;background:var(--bqi-wood);box-shadow:0 4px #311f12,0 7px 16px #29160066}
.bqi-box>div{position:absolute}
.bqi-in{inset:5%;background:#f4deaf url("images/ui/beat-quest-battle/battle-party-cloth.png") center/cover;border:2px solid #7a4a25;border-radius:10px}
.bqi-wrap,.bqi-herb,.bqi-in,.bqi-lid{transition:transform .24s ease-out}
.bqi-wrap{inset:0}
.bqi-wrap img{width:42%;height:42%;margin:-21% auto 0}
.bqi-herb{inset:12%}
.bqi-lid{inset:10%}
.bqi-seat,.bqi-near{left:50%;transform:translateX(-50%);white-space:nowrap;font-size:15px;padding:2px 12px;border:2px solid #ffda7d;border-radius:7px;background:#38271a;color:#fff9df}
.bqi-seat{bottom:116%;background:#17483a}
.bqi-near{top:116%}
[data-bq-box="lesson"] .bqi-near,.bqi-box[data-ready] .bqi-seat{background:#17483a;color:#fff5bb}
.bqi-box[data-ready] .bqi-in{border-color:#146449;box-shadow:inset 0 0 0 3px #ffeb98}
.bqi-crossing{position:absolute;inset:0;display:flex;flex-direction:column;padding-bottom:5cqh}
.bqi-approach{position:relative;flex:1;pointer-events:none}
.bqi-sea{position:absolute;left:50%;top:100%;transform:translate(-50%,-46%);width:max(100cqw,175cqh);aspect-ratio:1;background-size:cover}
.bqi-sea>div{position:absolute;inset:0;background-size:cover;mask-image:linear-gradient(90deg,transparent 41%,#000 43.6%,#000 55.6%,transparent 58%);transition:clip-path .24s ease-out}
.bqi-eight{position:relative;margin-inline:max(3%,var(--mh-sa-left,env(safe-area-inset-left,0px))) max(3%,var(--mh-sa-right,env(safe-area-inset-right,0px)));display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:min(21cqw,31cqh);align-content:center;gap:18px 5px;padding:20px 9px 14px;border:2px solid #dbb269;border-radius:13px;background:var(--bqi-wood);box-shadow:0 4px #321c12,0 5px 16px #23160b80}
.bqi-eight button{position:relative;min-width:0;min-height:0;padding:3px;border:0;background:transparent;filter:drop-shadow(0 4px 3px #2f150c99)}
.bqi-eight button:disabled{cursor:default}
.bqi-eight button:not(:disabled){background:#fff0accc;outline:3px solid #885121;border-radius:13px}
.bqi-eight span{position:absolute;top:-12px;left:-3px;min-width:26px;text-align:center;border:2px solid #fee491;border-radius:8px;background:#1a463d;color:#fff8d9;font-size:15px}
.bqi-eight button[data-open] img{animation:bqiUp .32s ease-out}
@keyframes bqiUp{from{transform:translateY(12px) scale(.55)}70%{transform:translateY(-5px) scale(1.04)}to{transform:none}}
.bqi-desk{display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch;gap:9px;border-top:2px solid #c19d53;padding-block:12px max(12px,var(--mh-sa-bottom,env(safe-area-inset-bottom,0px)))}
.bqi-paper{display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:101px;min-width:0;background:#f3e2b8 url("images/ui/beat-quest-battle/battle-foe-note.png") center/100% 100%;border:1px solid #b18f58;border-radius:6px;color:#3b2418;padding:9px 15px;box-shadow:inset 0 0 0 2px #f4e6c7}
.bqi-paper b{font-size:14px;color:#823715}
.bqi-paper p{margin:0;font-size:16px;line-height:1.42;overflow-wrap:anywhere}
.bqi-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;grid-auto-rows:1fr}
.bqi-actions button{background:#513821;border:1px solid #d9ad62;border-radius:10px;padding:4px 5px;box-shadow:inset 0 -3px #271c13}
.bqi-actions img{width:26px;height:26px}
.bqi-actions button:only-child,.bqi-actions button:nth-child(3):last-child{grid-column:1/-1}
.bqi-actions [data-bq-box-assist],.bqi-actions [data-bq-box-all]{background:#34281b;font-size:14px}
.bqi-actions [data-bq-box-next][data-ready],.bqi-actions [data-bq-box-one],.bqi-actions [data-bq-box-next]:only-child{background:#174c41;box-shadow:inset 0 0 0 3px #286151;border-color:#ffda7d}
@container bqi (aspect-ratio > 1/1){
  .bqi-stage .bqi-actor{left:7%;width:36%;height:94%;bottom:3%}
  .bqi-box{left:60%;width:min(38cqw,54cqh,320px)}
  .bqi-sea{width:max(100cqw,433cqh)}
  .bqi-eight{grid-template-columns:repeat(8,minmax(0,1fr));grid-auto-rows:max(44px,min(10cqw,38cqh));padding-block:15px 8px}
  .bqi-desk{grid-template-columns:minmax(0,1.22fr) minmax(0,1fr);gap:14px;padding-block:9px max(10px,var(--mh-sa-bottom,env(safe-area-inset-bottom,0px)))}
  .bqi-paper{min-height:96px}
  .bqi-actions:has([data-bq-box-one]){grid-template-columns:1fr}
}
@container bqi (max-width:365px) or ((aspect-ratio > 1/1) and (max-width:730px)) or (max-height:355px){
  .bqi-desk{gap:7px;padding-inline:max(7px,var(--mh-sa-left,env(safe-area-inset-left,0px))) max(7px,var(--mh-sa-right,env(safe-area-inset-right,0px)));padding-block:6px max(6px,var(--mh-sa-bottom,env(safe-area-inset-bottom,0px)))}
  .bqi-paper{padding:7px 10px;min-height:94px}
  .bqi-paper p,.bqi-actions button{font-size:14px}
  .bqi-actions{gap:6px}
  .bqi-actions img{height:20px;width:20px}
  .bqi-seat,.bqi-near{font-size:13px;padding:1px 9px}
  .bqi-head{padding-block:calc(4px + var(--mh-sa-top,env(safe-area-inset-top,0px))) 4px;font-size:14px}
  .bqi-head img{width:28px;height:28px}
  .bqi-head span{margin-left:4px;font-size:14px}
}
@container bqi (aspect-ratio > 1/1) and (max-width:580px){
  .bqi-desk{grid-template-columns:minmax(0,1fr) minmax(236px,1fr)}
  .bqi-actions img{display:none}
}
@media(prefers-reduced-motion:reduce){.bqi-wrap,.bqi-herb,.bqi-in,.bqi-lid,.bqi-sea>div{transition:none}.bqi-eight button[data-open] img{animation:none}}
`;
