// ── ビートクエストの最初の相棒(社長 12/14「1体選んで仲間が増える」→「相棒だけ自由・仲間は物語」・第2版OK) ──
// 第1話の始まりの途中で、武器を持てる30種から相棒を1体選ぶ。第2話・第3話で物語の仲間が1体ずつ入り、3体そろう。
//   仲間は中庭にいたライガー(水)・スエゾー(風)・モッチー(火)から、相棒と同じ属性の子を外し、この並びで先から2体
//   3体そろうまでは、戦いに出るのは入った子だけ・敵の体力と攻撃を人数で下げる(1体 ×0.45・2体 ×0.7)・隊の入れ替えは閉じる
// 保存は新しいキー mh_beat_quest_starter_v1 { v:1, pick, joined:[入った仲間] }(今のキーの形は変えない)。
//   キーが無い端末は、だれでも第1話の相棒選びから(窓口の判断 12/14・公開の印の中なので遊ぶのは社長だけ)
//   下書き: docs/progress/beat-quest-starter-2026-12-15/DRAFT.md
// このファイルは 39-beat-quest.jsx より先に読まれるので、上の段でほかのファイルの定数を使わない(関数の中だけで使う)
const BEAT_QUEST_STARTER_KEY = 'mh_beat_quest_starter_v1';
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
  let cb = null; const ls = new Set();
  return { get: () => cb, set: (f) => { cb = f; ls.forEach((fn) => fn(cb)); }, subscribe: (fn) => { ls.add(fn); return () => ls.delete(fn); } };
})();
const beatQuestStarterAsk = (onPick) => BEAT_QUEST_STARTER_ASK.set(onPick);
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
  const [box, setBox] = React.useState(() => ({ cb: BEAT_QUEST_STARTER_ASK.get() }));
  React.useEffect(() => BEAT_QUEST_STARTER_ASK.subscribe((f) => setBox({ cb: f })), []);
  const cb = box.cb;
  return cb ? <BeatQuestStarterPick onPick={(sp) => { BEAT_QUEST_STARTER_ASK.set(null); cb(sp); }} /> : null;
};
const BeatQuestStarterPick = ({ onPick }) => {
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
      <div className="mhbqs-hd"><img src="images/story-guests/takt_face.png" alt="" draggable={false} /><p><i>タクト</i>いっしょに行く1体を、好きに選んでください</p></div>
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
      </div>
    </div>
  );
};

// ── デバッグの設定「ビートクエストのセーブを消す」(窓口の判断 12/14・更新履歴とヘルプには載せない) ──
// 消すのはビートクエストだけのキー(この一覧に固定で書く。mh_beat_quest_ の前方一致では消さない)。
//   消さない: 共通の装備 mh_gear_common_*(公開中のダンジョンと共有)・ランキングの控え mh_beat_quest_rank_v1・見る印 mh_beat_quest_preview_proto・
//   ダンジョン・無限回廊・ほかの遊びのキー。自動では消さない(押した時だけ)
const BEAT_QUEST_RESET_KEYS = Object.freeze([
  'mh_beat_quest_party_v1', 'mh_beat_quest_best_v1', 'mh_beat_quest_story_v1', 'mh_beat_quest_tutorial_v1', 'mh_beat_quest_starter_v1',
  'mh_beat_quest_weapons_v1', 'mh_beat_quest_wield_v1', 'mh_beat_quest_wield_sub_v1',
  'mh_beat_quest_gear_v1', 'mh_beat_quest_loadout_v1', 'mh_beat_quest_gear_book_v1', 'mh_beat_quest_mats_v1',
  'mh_beat_quest_ui_v1', 'mh_beat_quest_weekly_v1', 'mh_beat_quest_tx_v1',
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
    if (!window.confirm('ビートクエストのセーブ(隊・経験値・物語の進み・武器・熟練・案内の見た印・相棒など)を消します。共通の装備・ダンジョン・無限回廊・ランキングは消えません。よろしいですか？')) return;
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
