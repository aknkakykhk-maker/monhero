// ── ビートクエストの最初の相棒(社長 12/14「1体選んで仲間が増える」→「相棒だけ自由・仲間は物語」・第2版OK) ──
// 第1話の始まりの途中で、武器を持てる30種から相棒を1体選ぶ。第2話・第3話で物語の仲間が1体ずつ入り、3体そろう。
//   仲間は中庭にいたライガー(水)・スエゾー(風)・モッチー(火)から、相棒と同じ属性の子を外し、この並びで先から2体
//   3体そろうまでは、戦いに出るのは入った子だけ・敵の体力と攻撃を人数で下げる(1体 ×0.45・2体 ×0.7)・隊の入れ替えは閉じる
// 保存は新しいキー mh_beat_quest_starter_v2 { v:1, pick, joined:[入った仲間] }(今のキーの形は変えない)。
//   キーが無い端末は、だれでも第1話の相棒選びから(窓口の判断 12/14・公開の印の中なので遊ぶのは社長だけ)
//   下書き: docs/progress/beat-quest-starter-2026-12-15/DRAFT.md
// このファイルは 39-beat-quest.jsx より先に読まれるので、上の段でほかのファイルの定数を使わない(関数の中だけで使う)
const BEAT_QUEST_STARTER_KEY = 'mh_beat_quest_starter_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_STARTER_MATES = Object.freeze(['Tiger', 'Suezo', 'Mocchi']);
const BEAT_QUEST_FEW_MUL = Object.freeze({ 1: 0.45, 2: 0.7 });
// 選べる子: 武器を持てる子(技の名前が両方そろっている子)のうち、このモードの種族の表にいる子。表の並びのまま
const beatQuestStarterChoices = () => {
  const ids = typeof BEAT_QUEST_SPECIES_IDS !== 'undefined' ? BEAT_QUEST_SPECIES_IDS : [];
  const wp = typeof beatQuestWeaponSpecies === 'function' ? new Set(beatQuestWeaponSpecies()) : null;
  return ids.filter((sp) => !wp || wp.has(sp));
};
const beatQuestStarterElOf = (sp) => { const s = typeof beatQuestSpeciesOf === 'function' ? beatQuestSpeciesOf(sp) : null; return s ? s.el : ''; };
// 第2話・第3話に入る仲間(相棒と同じ子・同じ属性の子は外す)
const beatQuestStarterMatesOf = (pick) => { const el = beatQuestStarterElOf(pick); return BEAT_QUEST_STARTER_MATES.filter((sp) => sp !== pick && beatQuestStarterElOf(sp) !== el).slice(0, 2); };
// 読むときは必ず整える。選んでいない・壊れている・選べない子なら null(= 第1話の相棒選びから)
const beatQuestNormalizeStarter = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1 || typeof raw.pick !== 'string') return null;
  if (!beatQuestStarterChoices().includes(raw.pick)) return null;
  const got = new Set(Array.isArray(raw.joined) ? raw.joined.filter((x) => typeof x === 'string') : []);
  // 仲間は決まった並びの先から入る(途中が抜けた形は作らない)
  const mates = beatQuestStarterMatesOf(raw.pick); const joined = [];
  for (const sp of mates) { if (!got.has(sp)) break; joined.push(sp); }
  return { v: 1, pick: raw.pick, joined };
};
// 3体そろうまで(相棒を選んだあと・仲間がまだ2体入っていない)
const beatQuestStarterLocked = (st) => !!st && st.joined.length < 2;
// 話 no を始めるときに入る仲間(第2話で1体目・第3話で2体目。先の話から始めたときはまとめて入る)
const beatQuestStarterJoinFor = (st, no) => {
  if (!st) return [];
  const need = Math.max(0, Math.min(2, Math.floor(Number(no) || 0) - 1));
  return beatQuestStarterMatesOf(st.pick).slice(st.joined.length, need);
};
// 戦いに出る隊(3体そろうまでは、相棒と入った仲間だけ。並びは隊の並びのまま)
const beatQuestFieldParty = (party, st) => {
  if (!party || !beatQuestStarterLocked(st)) return party;
  const ok = new Set([st.pick, ...st.joined]);
  const members = party.members.filter((m) => !m.from && ok.has(m.sp));
  return members.length ? { ...party, members } : party;
};
// 相棒を選んだときの隊: 左 = 相棒・中と右 = 仲間の2体(育てた経験値・覚醒・付けた技はしまい場所から読む)
const beatQuestStarterParty = (party, pick) => {
  // 今の隊の子の経験値は、しまい場所へ写してから入れ替える(隊から外れても育てた分は消えない)
  const bank = { ...((party && party.bank) || {}) };
  ((party && party.members) || []).forEach((m) => { const k = typeof beatQuestMemberKey === 'function' ? beatQuestMemberKey(m) : m.sp; const v = Number(m.exp) || 0; if (k && v > (Number(bank[k]) || 0)) bank[k] = v; });
  const raw = { ...(party || {}), bank, members: [pick, ...beatQuestStarterMatesOf(pick)].map((sp) => ({ sp, exp: Number(bank[sp]) || 0 })) };
  return typeof beatQuestNormalizeParty === 'function' ? beatQuestNormalizeParty(raw) : raw;
};
// 物語の台本の {pick}・{j1}・{j2}・{rest} と、行の出し分け(need)。data/assistants.js の beatQuestStoryLines が読む
//   need: 'pick' … 相棒を選んだ後だけ / 'noPick' … 選ぶ前だけ / 'pickPixie' … 相棒がピクシー / 'notPickPixie' … それ以外
const beatQuestStarterCast = () => {
  const st = typeof BEAT_QUEST_STORE !== 'undefined' ? BEAT_QUEST_STORE.get().starter : null;
  const nm = (sp) => (typeof beatQuestMonName === 'function' ? beatQuestMonName(sp) : sp);
  if (!st) return { has: false, pickSp: '', pick: '相棒', j1: '仲間', j2: '仲間', rest: BEAT_QUEST_STARTER_MATES.map(nm).join('と') };
  const mates = beatQuestStarterMatesOf(st.pick);
  return { has: true, pickSp: st.pick, pick: nm(st.pick), j1: nm(mates[0]), j2: nm(mates[1]), rest: BEAT_QUEST_STARTER_MATES.filter((sp) => sp !== st.pick).map(nm).join('と') };
};
const beatQuestStarterLineOk = (l, c) => {
  const n = l && l.need; if (!n) return true;
  return n === 'pick' ? c.has : n === 'noPick' ? !c.has : n === 'pickPixie' ? c.pickSp === 'Pixie' : n === 'notPickPixie' ? c.pickSp !== 'Pixie' : true;
};
const beatQuestStarterFill = (s, c) => (typeof s === 'string' ? s.replace(/\{(pick|j1|j2|rest)\}/g, (_, k) => c[k]) : s);
const beatQuestStarterApply = (lines) => {
  const c = beatQuestStarterCast();
  return (Array.isArray(lines) ? lines : []).filter((l) => beatQuestStarterLineOk(l, c)).map((l) => (l && (/\{(pick|j1|j2|rest)\}/.test(l.t || '') || /\{(pick|j1|j2|rest)\}/.test(l.fxText || '')) ? { ...l, t: beatQuestStarterFill(l.t, c), fxText: beatQuestStarterFill(l.fxText, c) } : l));
};

// ── 相棒を選ぶ画面(物語の途中に重ねる1画面・止め絵 DRAFT.md ①) ──
// 開くのは beatQuestStarterAsk(onPick)。決めるのは下の「この相棒と行く」だけ(札を押しただけでは決まらない)
const BEAT_QUEST_STARTER_ASK = (() => {
  let cb = null; let err = ''; const ls = new Set();
  return { get: () => cb, err: () => err, set: (f, e = '') => { cb = f; err = f ? String(e || '') : ''; ls.forEach((fn) => fn(cb)); }, subscribe: (fn) => { ls.add(fn); return () => ls.delete(fn); } };
})();
// err … 相棒を記録できなかった時の一言(12/17・全員1から)。出すと「やめる」も出る(別の隊で戦わせず、選び直すかやめるか)
const beatQuestStarterAsk = (onPick, err = '') => BEAT_QUEST_STARTER_ASK.set(onPick, err);
const BEAT_QUEST_STARTER_CSS = `
.mhbqs{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:#0b0a14;color:#fff;padding:calc(var(--mh-sa-top,0px) + 12px) 12px 0}
.mhbqs-bg{position:absolute;inset:0;background:url(images/story-bg/bq_castle_hall.jpg) center/cover;filter:brightness(.3) saturate(.5);pointer-events:none}
.mhbqs>*{position:relative}
.mhbqs-hd{display:flex;align-items:center;gap:8px}
.mhbqs-hd img{width:44px;height:44px;border-radius:50%;border:2px solid #fde68a;background:#2a2340;flex:none}
.mhbqs-hd p{flex:1;background:#fffdf5;color:#2b2536;border-radius:12px;padding:7px 10px;font-size:13px;line-height:1.45;margin:0}
.mhbqs-hd p i{display:block;font-style:normal;font-size:10px;color:#a16207;font-weight:700}
.mhbqs h2{font-size:19px;font-weight:900;letter-spacing:.12em;text-align:center;margin:10px 0 8px}
.mhbqs-list{flex:1;min-height:0;overflow-y:auto;margin-top:8px;padding-bottom:8px}
.mhbqs-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.mhbqs-card{position:relative;border-radius:12px;background:rgba(22,20,42,.9);border:2px solid rgba(255,255,255,.12);padding:4px 4px 6px;text-align:center;color:#fff}
.mhbqs-card .art{width:100%;aspect-ratio:1;display:block;object-fit:contain}
.mhbqs-card b{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbqs-card .el{position:absolute;top:5px;left:5px}
.mhbqs-card[aria-pressed="true"]{border-color:#fde047;background:rgba(60,48,12,.92)}
.mhbqs-card[aria-pressed="true"] b{color:#fde047}
.mhbqs-ft{margin:0 -12px;padding:10px 12px calc(var(--mh-sa-bottom,0px) + 14px);background:rgba(12,11,24,.97);border-top:1px solid rgba(255,255,255,.14)}
.mhbqs-sel{display:flex;align-items:center;gap:10px;min-height:58px}
.mhbqs-sel .art{width:58px;height:58px;flex:none}
.mhbqs-sel .t{flex:1;min-width:0}
.mhbqs-sel .n{display:flex;align-items:center;gap:6px;font-size:17px;font-weight:800}
.mhbqs-sel .n small{font-size:11px;font-weight:400;color:#cbd5e1;margin-left:auto;white-space:nowrap}
.mhbqs-sel .none{font-size:13px;color:#a8a3c4}
.mhbqs-ft .mhg-plate{width:100%;margin-top:10px}
@media (max-height:600px){.mhbqs-hd img{width:36px;height:36px}.mhbqs h2{font-size:16px;margin:6px 0}.mhbqs-sel .art{width:46px;height:46px}.mhbqs-ft{padding-top:8px}}
`;
const BeatQuestStarterHost = () => {
  // 関数は React の state にそのまま入れない(更新の関数として呼ばれてしまう)。包んで持つ
  const [box, setBox] = React.useState(() => ({ cb: BEAT_QUEST_STARTER_ASK.get(), err: BEAT_QUEST_STARTER_ASK.err() }));
  React.useEffect(() => BEAT_QUEST_STARTER_ASK.subscribe((f) => setBox({ cb: f, err: BEAT_QUEST_STARTER_ASK.err() })), []);
  const cb = box.cb;
  return cb ? <BeatQuestStarterPick err={box.err} onPick={(sp) => { BEAT_QUEST_STARTER_ASK.set(null); cb(sp); }} onQuit={() => BEAT_QUEST_STARTER_ASK.set(null)} /> : null;
};
const BeatQuestStarterPick = ({ onPick, err = '', onQuit }) => {
  const [el, setEl] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const listRef = React.useRef(null);
  const choices = beatQuestStarterChoices();
  const shown = choices.filter((sp) => el === 'all' || beatQuestStarterElOf(sp) === el);
  // 絞ったら一覧の頭へ戻す(今の隊員を選ぶ窓と同じ)
  const chooseEl = (v) => { setEl(v); try { if (listRef.current) listRef.current.scrollTop = 0; } catch (_) {} };
  const sp = sel ? beatQuestSpeciesOf(sel) : null;
  const stats = sel ? beatQuestStatsAtLv(sel, 1) : null;
  return (
    <div data-beat-quest-starter className="mhbqs" role="dialog" aria-label="相棒を選ぶ">
      <style>{BEAT_QUEST_STARTER_CSS}</style>
      <div className="mhbqs-bg" aria-hidden="true" />
      <div className="mhbqs-hd"><img src="images/story-guests/takt_face.png" alt="" draggable={false} /><p data-beat-quest-starter-err={err ? '' : undefined}><i>タクト</i>{err || 'いっしょに行く1体を、好きに選んでください'}</p></div>
      <h2>相棒を選ぶ</h2>
      <SegSwitch data-beat-quest-starter-el items={beatQuestPickElItems()} value={el} onChange={chooseEl} style={{ display: 'flex', width: '100%' }} />
      <div ref={listRef} className="mhbqs-list">
        <div className="mhbqs-grid">
          {shown.map((x) => (
            <button key={x} type="button" data-beat-quest-starter-card={x} className="mhbqs-card" aria-pressed={sel === x} onClick={() => setSel(x)}>
              <span className="el"><BeatQuestElementIcon el={beatQuestStarterElOf(x)} size={16} /></span>
              <BeatQuestBody m={{ sp: x }} size={200} className="art" />
              <b>{beatQuestMonName(x)}</b>
            </button>
          ))}
        </div>
      </div>
      <div className="mhbqs-ft">
        <div data-beat-quest-starter-sel className="mhbqs-sel">
          {sp ? <BeatQuestBody m={{ sp: sel }} size={120} className="art" /> : null}
          {sp ? (
            <div className="t">
              <div className="n"><BeatQuestElementIcon el={sp.el} size={18} />{beatQuestMonName(sel)}<small>必殺 {sp.skillName}</small></div>
              <BeatQuestStatRow s={stats} />
            </div>
          ) : <p className="none">まだ選んでいません</p>}
        </div>
        <PlateButton data-beat-quest-starter-go disabled={!sel} onClick={() => { if (sel) onPick(sel); }}>この相棒と行く</PlateButton>
        {err && onQuit ? <button type="button" data-beat-quest-starter-quit onClick={onQuit} style={{ display: 'block', margin: '8px auto 0', padding: '6px 14px', fontSize: 12, fontWeight: 700, color: '#cbd5e1', background: 'none', border: 0 }}>やめる</button> : null}
      </div>
    </div>
  );
};

// ── オープニング(社長 12/17「ビークエ開いたらオープニング風な流れにしたい」→「もう少し冒険感のある入りにする」) ──
// 相棒をまだ選んでいない時に第1話を始めると、始まりのお話(前半)の前に1回流す(約8秒・どこを押しても次へ・右上のスキップで飛ばす)。
//   相棒を選んだ後は出ない。保存は増やさない(出しただけでは進んだ扱いにしない・相棒が決まるまでは開くたびに流れる)。
//   台本の第1話(届いたソフト・題字・鐘・タクト)と重ねない: 題字・小包・鐘・タクトは出さず、第1章の土地の絵と「仲間とリズムで戦う」だけ。ムーの声・名前は出さない
// 絵はチャッピーの生成画像5枚(社長 12/17「オープニング画面に使われる画像は生成画像使いたい」・元絵 tools/art-sources/beat-quest-opening/received/・縦 1080×1920)。5枚目は締めの夜空
const BEAT_QUEST_OPENING_CUTS = Object.freeze([
  Object.freeze({ bg: 'images/story-bg/bq_op_01_field.jpg', t: '地図の外へ、道は続く' }),
  Object.freeze({ bg: 'images/story-bg/bq_op_02_windmill.jpg', t: '風の丘を越えて' }),
  Object.freeze({ bg: 'images/story-bg/bq_op_03_cave.jpg', t: '暗い洞窟を抜けて' }),
  Object.freeze({ bg: 'images/story-bg/bq_op_04_rock.jpg', t: 'まだ見ぬ景色のもとへ' }),
]);
const BEAT_QUEST_OPENING_NIGHT = 'images/story-bg/bq_op_05_night.jpg'; // 締めの夜空(5枚目)
const BEAT_QUEST_OPENING_MS = 1700; // 1枚の長さ(4枚 + 締め)
// 締めに並ぶ相棒の候補(社長 12/17「もっと色んなモンスター出しても良さそう」「シルエットにしなくてもいい」)。色のある本来の絵で、奥から3体ずつの3列(奥ほど小さく)。
//   相棒選び(beatQuestStarterChoices)に居ない子は出さない。だれと行くかはこの後で選ぶ
const BEAT_QUEST_OPENING_TEAM = Object.freeze([Object.freeze(['Golem', 'Suezo', 'Kyubi']), Object.freeze(['Undine', 'Ham', 'Plant']), Object.freeze(['Tiger', 'Mocchi', 'Pixie'])]);
const BEAT_QUEST_OPENING_ASK = (() => {
  let cb = null; const ls = new Set();
  return { get: () => cb, set: (f) => { cb = f; ls.forEach((fn) => fn(cb)); }, subscribe: (fn) => { ls.add(fn); return () => ls.delete(fn); } };
})();
// after … 閉じたら(最後まで見た・スキップした)呼ぶ。部品が無い時はすぐ呼ぶ
//   検査・撮る道具は window.__mhBeatQuestSkipOpening = true で飛ばす(tools/boot/quiet-boot-seed.js)
const beatQuestOpeningPlay = (after) => { if (typeof document === 'undefined' || (typeof window !== 'undefined' && window.__mhBeatQuestSkipOpening === true)) { if (after) after(); return; } BEAT_QUEST_OPENING_ASK.set(after || (() => {})); };
const BEAT_QUEST_OPENING_CSS = `
.mhbqo{position:fixed;inset:0;z-index:95;overflow:hidden;background:#05040c;color:#fff;user-select:none;-webkit-user-select:none}
.mhbqo-bg{position:absolute;inset:-6%;background-size:cover;background-position:center;animation:mhbqoPan 2.2s ease-out both}
.mhbqo-bg::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,4,12,.55) 0%,rgba(5,4,12,0) 30%,rgba(5,4,12,0) 55%,rgba(5,4,12,.85) 100%)}
.mhbqo-flash{position:absolute;inset:0;background:#fff;opacity:0;animation:mhbqoFlash .45s ease-out both;pointer-events:none}
.mhbqo-ring{position:absolute;left:50%;top:44%;width:60vmin;height:60vmin;margin:-30vmin 0 0 -30vmin;border-radius:50%;border:3px solid rgba(253,224,71,.8);opacity:0;animation:mhbqoRing .9s ease-out both;pointer-events:none}
.mhbqo-cap{position:absolute;left:0;right:0;bottom:calc(var(--mh-sa-bottom,0px) + 18%);padding:0 24px;text-align:center;font-size:24px;font-weight:900;letter-spacing:.08em;text-shadow:0 2px 10px rgba(0,0,0,.9);animation:mhbqoCap .6s cubic-bezier(.2,.9,.3,1.2) both}
.mhbqo-step{position:absolute;left:0;right:0;bottom:calc(var(--mh-sa-bottom,0px) + 12%);display:flex;justify-content:center;gap:6px}
.mhbqo-step i{width:22px;height:4px;border-radius:2px;background:rgba(255,255,255,.25)}
.mhbqo-step i.on{background:#fde047}
.mhbqo-skip{position:absolute;top:calc(var(--mh-sa-top,0px) + 12px);right:12px;z-index:2;padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(5,4,12,.6);color:#fff;font-size:13px;font-weight:800}
.mhbqo-end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:0 20px calc(var(--mh-sa-bottom,0px) + 24px);background:radial-gradient(circle at 50% 42%,rgba(91,33,182,.25),rgba(5,4,12,.7) 75%),#05040c;background-size:cover;background-position:center}
.mhbqo-team{display:flex;flex-direction:column;align-items:center;width:100%;max-width:440px}
.mhbqo-row{display:flex;justify-content:center;align-items:flex-end;width:100%}
.mhbqo-row{gap:2%;margin-bottom:-4%}
.mhbqo-row:last-child{margin-bottom:0}
.mhbqo-team .art{display:block;height:auto;filter:drop-shadow(0 4px 10px rgba(0,0,0,.6)) drop-shadow(0 0 8px rgba(253,224,71,.35));animation:mhbqoHop .7s ease-out both;animation-delay:calc(var(--i,0) * .07s)}
.mhbqo-row.r0 .art{width:22%;max-width:96px}
.mhbqo-row.r1 .art{width:26%;max-width:112px}
.mhbqo-row.r2 .art{width:30%;max-width:132px}
.mhbqo-end p{margin:0;font-size:15px;font-weight:800;color:#e9d5ff;letter-spacing:.1em;animation:mhbqoCap .6s .3s both}
.mhbqo-end b{display:block;font-size:30px;font-weight:900;letter-spacing:.14em;color:#fde047;text-shadow:0 0 18px rgba(253,224,71,.55);animation:mhbqoCap .7s .5s cubic-bezier(.2,.9,.3,1.3) both}
.mhbqo-end .mhg-plate{width:min(320px,100%);margin-top:6px;animation:mhbqoCap .6s .8s both}
@media (max-height:600px){.mhbqo-cap{font-size:20px}.mhbqo-end b{font-size:24px}.mhbqo-end{gap:10px}}
@keyframes mhbqoPan{from{transform:scale(1.12) translateX(2%)}to{transform:scale(1) translateX(0)}}
@keyframes mhbqoFlash{from{opacity:.55}to{opacity:0}}
@keyframes mhbqoRing{from{opacity:.9;transform:scale(.3)}to{opacity:0;transform:scale(1.4)}}
@keyframes mhbqoCap{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes mhbqoHop{0%{opacity:0;transform:translateY(30px)}60%{opacity:1;transform:translateY(-8px)}100%{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.mhbqo *{animation-duration:.01s!important;animation-delay:0s!important}}
`;
const BeatQuestOpeningHost = () => {
  const [box, setBox] = React.useState(() => ({ cb: BEAT_QUEST_OPENING_ASK.get() }));
  React.useEffect(() => BEAT_QUEST_OPENING_ASK.subscribe((f) => setBox({ cb: f })), []);
  const cb = box.cb;
  return cb ? <BeatQuestOpening onDone={() => { BEAT_QUEST_OPENING_ASK.set(null); try { cb(); } catch (_) { /* 遊びは止めない */ } }} /> : null;
};
const BeatQuestOpening = ({ onDone }) => {
  const n = BEAT_QUEST_OPENING_CUTS.length;
  const [i, setI] = React.useState(0); // 0〜n-1 = 土地の絵・n = 締め
  const done = React.useRef(false);
  const finish = () => { if (done.current) return; done.current = true; onDone(); };
  React.useEffect(() => {
    if (i >= n) return undefined;
    const t = setTimeout(() => setI((x) => Math.min(n, x + 1)), BEAT_QUEST_OPENING_MS);
    return () => clearTimeout(t);
  }, [i, n]);
  const cut = BEAT_QUEST_OPENING_CUTS[i];
  return (
    <div data-beat-quest-opening={i < n ? `cut${i + 1}` : 'end'} className="mhbqo" role="dialog" aria-label="ビートクエストのはじまり" onClick={() => { if (i < n) setI(i + 1); }}>
      <style>{BEAT_QUEST_OPENING_CSS}</style>
      {cut ? (
        <React.Fragment key={i}>
          <div className="mhbqo-bg" style={{ backgroundImage: `url(${cut.bg})` }} aria-hidden="true" />
          <div className="mhbqo-flash" aria-hidden="true" />
          <div className="mhbqo-ring" aria-hidden="true" />
          <p className="mhbqo-cap">{cut.t}</p>
          <div className="mhbqo-step" aria-hidden="true">{BEAT_QUEST_OPENING_CUTS.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        </React.Fragment>
      ) : (
        <div className="mhbqo-end" key="end" style={{ backgroundImage: `radial-gradient(circle at 50% 42%,rgba(91,33,182,.25),rgba(5,4,12,.7) 75%),url(${BEAT_QUEST_OPENING_NIGHT})` }}>
          <div className="mhbqo-ring" aria-hidden="true" />
          <div className="mhbqo-team" aria-hidden="true" data-beat-quest-opening-team>
            {BEAT_QUEST_OPENING_TEAM.map((row, r) => {
              const ok = new Set(beatQuestStarterChoices());
              return <div key={r} className={`mhbqo-row r${r}`}>{row.filter((sp) => ok.has(sp)).map((sp, i) => <BeatQuestBody key={sp} m={{ sp }} size={200} className="art" style={{ '--i': r * 3 + i }} />)}</div>;
            })}
          </div>
          <p>相棒と、リズムで戦え</p>
          <b>冒険が、始まる</b>
          <PlateButton data-beat-quest-opening-go onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); finish(); }}>始める</PlateButton>
        </div>
      )}
      {i < n ? <button type="button" data-beat-quest-opening-skip className="mhbqo-skip" onClick={(e) => { e.stopPropagation(); finish(); }}>スキップ</button> : null}
    </div>
  );
};

// ── デバッグの設定「ビートクエストのセーブを消す」(窓口の判断 12/14・更新履歴とヘルプには載せない) ──
// 消すのはビートクエストだけのキー(この一覧に固定で書く。mh_beat_quest_ の前方一致では消さない)。
//   消さない: 共通の装備 mh_gear_common_*(公開中のダンジョンと共有)・ランキングの控え mh_beat_quest_rank_v1・見る印 mh_beat_quest_preview_proto・
//   ダンジョン・無限回廊・ほかの遊びのキー。自動では消さない(押した時だけ)
//   12/17 体験版の再開で、今読んでいるキー(_v2 と専用の装備の袋)だけを消す形にした。前の _v1 は読んでいないので消さない(BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_RESET_KEYS = Object.freeze([
  'mh_beat_quest_party_v2', 'mh_beat_quest_best_v2', 'mh_beat_quest_story_v2', 'mh_beat_quest_tutorial_v2', 'mh_beat_quest_starter_v2',
  'mh_beat_quest_weapons_v2', 'mh_beat_quest_wield_v2', 'mh_beat_quest_wield_sub_v2',
  'mh_beat_quest_bag_v2', 'mh_beat_quest_bag_loadout_v2', 'mh_beat_quest_bag_book_v2', 'mh_beat_quest_bag_armor_v2',
  'mh_beat_quest_ui_v2', 'mh_beat_quest_weekly_v2', 'mh_beat_quest_tx_v2',
]);
const beatQuestResetSave = async () => {
  let ok = true;
  for (const k of BEAT_QUEST_RESET_KEYS) {
    try { if ((await storeSet(k, null)) === false) ok = false; } catch (_) { ok = false; }
    try { if (typeof window !== 'undefined' && window.localStorage) window.localStorage.removeItem(k); } catch (_) { /* storeSet で null にしてある */ }
  }
  return ok;
};
const BeatQuestResetDebug = () => {
  const [busy, setBusy] = React.useState(false);
  const run = async () => {
    if (busy) return;
    if (!window.confirm('ビートクエストのセーブ(隊・経験値・物語の進み・武器・熟練・ビートクエストの装備・案内の見た印・相棒など)を消します。ダンジョンの装備・ダンジョン・無限回廊・ランキングは消えません。よろしいですか？')) return;
    setBusy(true);
    const ok = await beatQuestResetSave();
    window.alert(ok ? 'ビートクエストのセーブを消しました。読み込み直します' : '一部を消せませんでした。読み込み直します');
    try { window.location.reload(); } catch (_) { setBusy(false); }
  };
  return (
    <section data-debug-beat-quest-reset className="mb-3 rounded-2xl border border-amber-400/50 bg-amber-950/25 p-3">
      <h3 className="text-xs font-black text-amber-200">ビートクエスト</h3>
      <button type="button" data-debug-beat-quest-reset-go disabled={busy} onClick={run} className="mt-2 w-full min-h-[44px] rounded-xl border-2 border-amber-400/60 bg-amber-900/40 text-sm font-black text-amber-100">ビートクエストのセーブを消す</button>
    </section>
  );
};

// ── 名前と染め(⑦・社長 12/15「最初に選んだモンスターや途中加入のモンスターの名前を変えさせて。染色も。ストーリー中加入はそういう流れを作って」) ──
// 相棒を選んだ直後と、物語で仲間が加わった直後に「名前を付ける」→「色を染める」を1回ずつ(タクトが促す・どちらも飛ばしてよい)。
//   あとからは入口・クエストの画面のマスモン(レーンの子を押した窓)からいつでも変えられる。
//   保存は隊の保存の look(しまい場所ごと・39-beat-quest.jsx の beatQuestNormalizeLook)。名前は育てた子と同じ12字まで。染めはマスモンの染め(部位ごと)と同じ色の id
const BEAT_QUEST_LOOK_ASK = (() => {
  let cur = null; const ls = new Set();
  return { get: () => cur, set: (v) => { cur = v; ls.forEach((fn) => fn(cur)); }, subscribe: (fn) => { ls.add(fn); return () => ls.delete(fn); } };
})();
// opts … { key(しまい場所), steps(['name','dye'] の並び), lead(促す一言・物語の中だけ), onDone }
const beatQuestLookAsk = (opts) => BEAT_QUEST_LOOK_ASK.set(opts || null);
// 物語の中で、入った子を1体ずつ(名前 → 染め)。全部済んだら done。隊に入っていない子(書けなかった)は飛ばす
const beatQuestLookAskStory = (sps, kind, done) => {
  const st = typeof BEAT_QUEST_STORE !== 'undefined' ? BEAT_QUEST_STORE.get() : null;
  const keys = (sps || []).filter((sp) => st && st.party.members.some((m) => beatQuestMemberKey(m) === sp));
  const next = (i) => {
    if (i >= keys.length) { done(); return; }
    const nm = beatQuestMonName(keys[i]);
    beatQuestLookAsk({ key: keys[i], steps: ['name', 'dye'], lead: kind === 'pick' ? `${nm}に、名前を付けてあげましょう` : `仲間になった${nm}にも、名前を付けますか？`, onDone: () => next(i + 1) });
  };
  next(0);
};
// 名前・染めを書く。patch … { name? } / { colors? }。書いた物は隊員の name・colors より強い(表が正)
const beatQuestSetLook = (key, patch) => BEAT_QUEST_STORE.update((s) => {
  if (!beatQuestKeyOk(key)) return null;
  const look = { ...((s.party && s.party.look) || {}) }; const cur = { ...(look[key] || {}) };
  if ('name' in patch) { const n = beatQuestLookName(patch.name); if (!n) return null; cur.name = n; }
  if ('colors' in patch) cur.colors = Array.isArray(patch.colors) ? patch.colors.slice(0, 8).map((c) => (typeof c === 'string' && c ? c : null)) : [];
  look[key] = cur;
  return { party: beatQuestNormalizeParty({ ...s.party, look }) };
});
const BEAT_QUEST_LOOK_CSS = `
.mhbql{position:fixed;inset:0;z-index:31500;display:flex;align-items:center;justify-content:center;padding:calc(var(--mh-sa-top,0px) + 16px) 16px calc(var(--mh-sa-bottom,0px) + 16px);background:rgba(5,3,16,.88);color:#fff}
.mhbql .box{width:min(360px,100%);max-height:100%;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px;border-radius:18px;border:2px solid #fde047;background:#1e1a36;box-shadow:0 4px 0 #0e0a20}
.mhbql .hd{align-self:stretch;display:flex;align-items:center;gap:8px}.mhbql .hd img{width:44px;height:44px;flex:none}.mhbql .hd p{margin:0;font-size:15px;font-weight:800;line-height:1.45}.mhbql .hd i{display:block;font-style:normal;font-size:11px;font-weight:900;color:#fde047}
.mhbql h2{margin:0;font-size:18px;font-weight:900;letter-spacing:.08em}
.mhbql .art{width:150px;height:150px;object-fit:contain}
.mhbql input{width:100%;min-height:48px;border-radius:12px;border:1px solid #475569;background:rgba(0,0,0,.5);padding:10px;text-align:center;font-size:17px;font-weight:800;color:#fff;outline:none}
.mhbql input:focus{border-color:#fcd34d}
.mhbql .cnt{align-self:flex-end;margin-top:-6px;font-size:10px;font-weight:700;color:#94a3b8}
.mhbql .note{margin:0;font-size:11px;font-weight:700;color:#a5b4fc;text-align:center}
.mhbql .row{align-self:stretch;display:grid;grid-template-columns:1fr 1.4fr;gap:8px}
.mhbql-skip{min-height:48px;border-radius:14px;border:1px solid rgba(255,255,255,.15);background:#0f172a;color:#cbd5e1;font-size:14px;font-weight:900}
@media (orientation:landscape) and (max-height:500px){.mhbql .box{width:min(680px,100%);display:grid;grid-template-columns:200px minmax(0,1fr);column-gap:16px;row-gap:8px;align-items:center}.mhbql .box>*{grid-column:2}.mhbql .box>.art{grid-column:1;grid-row:1 / span 6;width:190px;height:190px;justify-self:center}.mhbql h2{display:none}}
body.mhbq-wide-sheets .mhbql .box{width:min(680px,100%);display:grid;grid-template-columns:200px minmax(0,1fr);column-gap:16px;row-gap:8px;align-items:center}body.mhbq-wide-sheets .mhbql .box>*{grid-column:2}body.mhbq-wide-sheets .mhbql .box>.art{grid-column:1;grid-row:1 / span 6;width:190px;height:190px;justify-self:center}body.mhbq-wide-sheets .mhbql h2{display:none}
.mhbql-dye-ft{display:grid;grid-template-columns:1fr 1.4fr;gap:8px;flex:none}
.mhbql-dye-lead{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:800;color:#fff}.mhbql-dye-lead img{width:32px;height:32px}
`;
const BeatQuestLookHost = () => {
  const [opts, setOpts] = React.useState(() => BEAT_QUEST_LOOK_ASK.get());
  React.useEffect(() => BEAT_QUEST_LOOK_ASK.subscribe((v) => setOpts(v)), []);
  if (!opts) return null;
  return <BeatQuestLookFlow key={`${opts.key}|${opts.steps.join()}`} opts={opts} onEnd={() => { BEAT_QUEST_LOOK_ASK.set(null); if (typeof opts.onDone === 'function') opts.onDone(); }} />;
};
const BeatQuestLookFlow = ({ opts, onEnd }) => {
  const st = useBeatQuestStore();
  const m = (st.party.members.find((x) => beatQuestMemberKey(x) === opts.key)) || { sp: opts.key };
  const base = beatQuestMonName(m.sp), now = m.name || base;
  const [i, setI] = React.useState(0); const step = opts.steps[i];
  const [name, setName] = React.useState(now);
  const [colors, setColors] = React.useState(() => (Array.isArray(m.colors) ? [...m.colors] : []));
  const [custom, setCustom] = React.useState(null); // { idx, h, s, v }
  const next = () => { if (i + 1 < opts.steps.length) setI(i + 1); else onEnd(); };
  const saveName = () => { const n = beatQuestLookName(name); if (n && n !== now) void beatQuestSetLook(opts.key, { name: n }); next(); };
  const saveDye = () => { void beatQuestSetLook(opts.key, { colors }); next(); };
  // 知らない段・染めの部品が無いときは飛ばす(描いている途中で state を変えない)
  const skipStep = step !== 'name' && (step !== 'dye' || typeof DyeTabbedSheet !== 'function');
  React.useEffect(() => { if (skipStep) next(); }, [skipStep, i]);
  const src = ((typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[m.sp]) || {}).imgUrl || '';
  const lead = opts.lead ? <div className="hd"><img src="images/story-guests/takt_face.png" alt="" draggable={false} /><p><i>タクト</i>{opts.lead}</p></div> : null;
  if (step === 'name') {
    return (
      <div data-beat-quest-look="name" className="mhbql" role="dialog" aria-modal="true" aria-label="名前を付ける"><style>{BEAT_QUEST_LOOK_CSS}</style>
        <div className="box">
          {lead}
          <h2>名前を付ける</h2>
          <BeatQuestBody m={m} size={300} className="art" />
          <input data-beat-quest-look-name type="text" value={name} maxLength={BEAT_QUEST_NAME_MAX} aria-label="名前" placeholder={base}
            onChange={(e) => setName(e.target.value.slice(0, BEAT_QUEST_NAME_MAX))} onKeyDown={(e) => { if (e.key === 'Enter') saveName(); }} />
          <span className="cnt">{String(name || '').length} / {BEAT_QUEST_NAME_MAX}文字</span>
          {opts.lead ? <p className="note">あとから入口でモンスターを押すと変えられます</p> : null}
          <div className="row">
            <button type="button" data-beat-quest-look-skip className="mhbql-skip" onClick={next}>{opts.lead ? '今は付けない' : 'やめる'}</button>
            <PlateButton data-beat-quest-look-ok disabled={!beatQuestLookName(name)} onClick={saveName}>この名前にする</PlateButton>
          </div>
        </div>
      </div>
    );
  }
  if (skipStep) return null;
  const nm = beatQuestLookName(name) || now;
  return (<>
    <style>{BEAT_QUEST_LOOK_CSS}</style>
    <DyeTabbedSheet baseId={m.sp} src={src} name={nm} colors={colors} title={`${nm}を染める`} aria-label={`${nm}を染める`}
      onChange={(idx, c) => setColors((prev) => { const n = [...prev]; n[idx] = c; return n; })}
      onCustom={(idx) => { const p = typeof _parseCustomColorId === 'function' ? _parseCustomColorId(colors[idx]) : null; setCustom({ idx, h: p && p.h != null ? p.h : 210, s: p && p.s != null ? p.s : 0.7, v: p && p.v != null ? p.v : 0.7 }); }}
      note={opts.lead ? <div className="mhbql-dye-lead"><img src="images/story-guests/takt_face.png" alt="" draggable={false} /><span>色も好きに染められます(あとからでも変えられます)</span></div> : null}
      footer={<div data-beat-quest-look="dye" className="mhbql-dye-ft">
        <button type="button" data-beat-quest-look-skip className="mhbql-skip" onClick={next}>{opts.lead ? '今は染めない' : 'やめる'}</button>
        <PlateButton data-beat-quest-look-ok onClick={saveDye}>この色にする</PlateButton>
      </div>} />
    {custom && typeof CustomColorPicker === 'function' ? (
      <div data-beat-quest-look-custom className="fixed inset-0 flex items-center justify-center p-4" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.94)', zIndex: 32000 }}>
        <div className="bg-slate-900 border-2 border-fuchsia-500 rounded-3xl p-5 w-full max-w-xs max-h-full overflow-y-auto mh-scroll flex flex-col gap-3 shadow-2xl">
          <h3 className="text-sm font-black text-white">カスタムカラー</h3>
          <CustomColorPicker h={custom.h} s={custom.s} v={custom.v} onChange={(h, s, v) => setCustom((p) => (p ? { ...p, h, s, v } : p))} />
          <div className="flex gap-2 mt-1 shrink-0">
            <button type="button" onClick={() => setCustom(null)} className="flex-1 bg-slate-800 text-slate-400 py-3 rounded-xl font-black text-xs">キャンセル</button>
            <button type="button" onClick={() => { setColors((prev) => { const n = [...prev]; n[custom.idx] = withColorAlpha(_encodeCustomColorId(custom.h, custom.s, custom.v), colorAlphaOf(prev[custom.idx])); return n; }); setCustom(null); }} className="flex-1 py-3 rounded-xl font-black text-xs bg-fuchsia-600 text-white active:scale-95">この色に決定</button>
          </div>
        </div>
      </div>
    ) : null}
  </>);
};
