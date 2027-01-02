// ==================== ビートクエストの順位: チーム総合力・単体総合力・物語・モンスターのLv.(社長 r1226-822・823・885) ====================
// 今週のボス・無限回廊・ビートアタックの順位(beatQuestRankOn)とは別の物。あちらは本公開まで切のまま、こちらは体験版から出す。公開の印は 10-core の BEAT_QUEST_RECORD_RANK_RELEASE の1つだけ(更新履歴・ヘルプも同じ印)
//   チーム … チーム総合力(戦いに出る3体の合計)の、いちばん高い記録。同じ数字なら先に着いた人が上
//   単体   … 戦いに出る隊の中で、総合力がいちばん高い1体の、いちばん高い記録。同じ数字なら先に着いた人が上。種族・付けた名前・Lv. は、記録が伸びた時だけ一緒に替わる(社長 r1226-885)
//   物語   … 続けてクリアした、いちばん先の話。同じ話ならチーム総合力の高い人が上(社長 r1226-861)、それも同じなら先に出した人が上(時刻はサーバーが付ける。端末の時計は使わない)
//   Lv.    … いちばん高い1体。同じ Lv. なら経験値が多い人、それも同じなら先に着いた人が上
// 送る: 入口(ハブ)を開いた時・話をクリアして地図へ戻った時・順位を開いた時だけ。まとめて1回で送り、前に送った数より上がっていなければ送らない
// 読む: 順位を開いて、その種類を見た時だけ。同じ種類は1分のあいだ読み直さない
// 体験版と本公開で記録を分ける(本公開は Lv. と物語が最初からになるため)。今ある mh_* と、今ある3つの順位の通信・保存には触れない
const beatQuestRecordRankOn = () => BEAT_QUEST_RECORD_RANK_RELEASE === true && typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true;
// 全部の章を開ける抜け道(検査・撮影)で遊んだ記録は送らない
const beatQuestRecordRankSendOn = () => beatQuestRecordRankOn() && globalThis.__mhBeatQuestFull !== true && !beatQuestPortTryOn();
const beatQuestRecordRankSeason = () => (BEAT_QUEST_TRIAL === true ? 'trial' : 'main');
const BEAT_QUEST_RECORD_RANK_KEY = 'mh_beat_quest_record_rank_v1'; // 送った控え(データ1〜3で1つ)。{ v:1, season, owner, force, story, exp, at, solo }。solo は r1226-885 で足した項目(前の控えには無い)
const BEAT_QUEST_RECORD_RANK_GAP_MS = 10 * 60 * 1000, BEAT_QUEST_RECORD_RANK_CACHE_MS = 60 * 1000, BEAT_QUEST_RECORD_RANK_FRIENDS = 200, BEAT_QUEST_RECORD_RANK_REST_MS = 10 * 60 * 1000;
const BEAT_QUEST_RECORD_KINDS = Object.freeze([
  Object.freeze({ id: 'force', tab: 'チーム', name: 'チーム総合力', same: '同じ数字なら、先に出した人が上' }),
  Object.freeze({ id: 'solo', tab: '単体', name: '単体総合力', same: '1体の総合力。同じなら先着順' }),
  Object.freeze({ id: 'story', tab: '物語', name: '物語の進み', same: '同じ話なら、チーム総合力の高い順' }),
  Object.freeze({ id: 'lv', tab: 'モンスターLv.', name: 'モンスターのLv.', same: '同じLv.なら、経験値が多い人が上' }),
]);
const beatQuestRecordInt = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
const beatQuestNormalizeRecordSent = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.v === 1 ? raw : {}, n = beatQuestRecordInt;
  return { v: 1, season: o.season === 'main' || o.season === 'trial' ? o.season : '', owner: typeof o.owner === 'string' ? o.owner.slice(0, 64) : '', force: n(o.force), story: n(o.story), exp: n(o.exp), at: n(o.at), solo: Number.isFinite(o.solo) ? n(o.solo) : null }; // solo … null は、まだ1度も送っていない控え / 0 は、送ったがサーバーがまだ受け取れなかった
};
// 第1話から続けてクリアした、いちばん先の話(とばした番号より先は数えない)
const beatQuestRecordStoryOf = (story) => { const c = new Set(story && Array.isArray(story.cleared) ? story.cleared : []); let n = 0; while (c.has(n + 1)) n += 1; return n; };
// 今の記録 { force, party, story, exp, lv, sp, solo: { force, sp, name(付けた名前。無ければ ''), exp, lv } }。総合力は今の隊の数字(いちばん高い記録は、サーバーが残す)
const beatQuestRecordNow = (st, story) => {
  const rows = beatQuestForceRows(st), top = rows.reduce((a, r) => (!a || beatQuestRecordInt(r.m.exp) > beatQuestRecordInt(a.exp) ? r.m : a), null), best = rows.reduce((a, r) => (!a || beatQuestRecordInt(r.v) > beatQuestRecordInt(a.v) ? r : a), null), b = best && best.m;
  return { force: beatQuestForceTotal(rows), party: rows.map((r) => r.m.sp).slice(0, 3), story: beatQuestRecordStoryOf(story), exp: top ? beatQuestRecordInt(top.exp) : 0, lv: top ? beatQuestLevelOf(top.exp, top.aw).lv : 0, sp: top ? top.sp : '',
    solo: { force: best ? beatQuestRecordInt(best.v) : 0, sp: b ? b.sp : '', name: b ? beatQuestRecordName(b.name) : '', exp: b ? beatQuestRecordInt(b.exp) : 0, lv: b ? beatQuestLevelOf(b.exp, b.aw).lv : 0 } };
};
// 送るか。話が進んだ時はすぐ、総合力・経験値だけなら前に送ってから10分あける。順位を開いた時(open)は、上がっていれば待たない
const beatQuestRecordNeed = (now, sent, { season, owner, open = false, nowMs = Date.now() }) => {
  if (!now || !(now.force > 0)) return false;
  if (sent.season !== season || sent.owner !== owner) return true;
  if (now.story > sent.story || (sent.solo === null && now.solo.force > 0)) return true; // 単体総合力を足す前の控えなら、ほかが上がっていなくても1回送る
  const rest = Math.abs(nowMs - sent.at) >= BEAT_QUEST_RECORD_RANK_GAP_MS; if (now.solo.force > sent.solo && rest) return true;
  return (now.force > sent.force || now.exp > sent.exp || (sent.solo > 0 && now.solo.force > sent.solo)) && (open || rest); // サーバーが単体をまだ受け取れない間(0)は、順位を開いても10分あける
};
const beatQuestRecordCall = async (name, body) => { // 落ちない(失敗は null)
  if (typeof SUPABASE_URL === 'undefined') return null;
  const ac = typeof AbortController === 'function' ? new AbortController() : null, timer = ac ? setTimeout(() => ac.abort(), 8000) : null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: 'POST', headers: SB_HEADERS, body: JSON.stringify(body), signal: ac ? ac.signal : undefined });
    const j = r.ok ? await r.json().catch(() => null) : null; return j && typeof j === 'object' ? j : null;
  } catch (_) { return null; } finally { if (timer) clearTimeout(timer); }
};
const BEAT_QUEST_RECORD_CACHE = new Map(); // 種類と範囲 → { at, board }
let beatQuestRecordJob = null;
// 断られた・届かなかった時は、10分休んでから送り直す(入口や種類を開くたびに送らない)。この起動の間だけ覚える。reason … 断られた訳(届かなかった時は '')。順位の窓に出す
const BEAT_QUEST_RECORD_REST = { until: 0, reason: '' };
const BEAT_QUEST_RECORD_WHY = Object.freeze({ locked: '別の端末の記録なので、この端末からは載せられません', over_cap: '今の記録は載せられませんでした', bad: '今の記録は載せられませんでした' });
// 名前。半分に切れた絵文字が混ざると、送る中身ごと断られるので落とす
const beatQuestRecordName = (v) => Array.from(String(v || '')).filter((c) => !/^[\ud800-\udfff]$/.test(c)).slice(0, 40).join('');
// 記録を送る。上がっていなければ何もしない。失敗しても遊びは止めない。again … 「もう1度読み込む」を押した時(届かなかっただけなら、休まずに送る)
const beatQuestRecordSend = (story, profile, open = false, again = false) => {
  if (!beatQuestRecordRankSendOn() || !story) return Promise.resolve(null);
  if (beatQuestRecordJob) return beatQuestRecordJob;
  const R = BEAT_QUEST_RECORD_REST; if (Date.now() < R.until && !(again && !R.reason)) return Promise.resolve(null);
  const store = BEAT_QUEST_STORE, slot = beatQuestSlotToken(); if (!beatQuestSlotCanAct(slot)) return Promise.resolve(null);
  const job = (async () => {
    const me = await masmonPvpSelf(true); if (!me) return null;
    const season = beatQuestRecordRankSeason(), sent = beatQuestNormalizeRecordSent(await storeGet(BEAT_QUEST_RECORD_RANK_KEY, null, false));
    if (store !== BEAT_QUEST_STORE || !beatQuestSlotCanAct(slot)) return null; // 待っている間にデータ1〜3を替えた時は送らない(話と総合力が別のデータの物にならないように)
    const now = beatQuestRecordNow(store.get(), story);
    if (!beatQuestRecordNeed(now, sent, { season, owner: me.owner, open })) return null;
    const p = profile || {}, same = sent.season === season && sent.owner === me.owner;
    const res = await beatQuestRecordCall('beat_quest_record_put', { p_owner: me.owner, p_key: me.key, p_row: { season, force: now.force, party: now.party, story: now.story, exp: now.exp, lv: now.lv, sp: now.sp, solo: now.solo.force, solo_sp: now.solo.sp, solo_name: now.solo.name, solo_exp: now.solo.exp, user_name: beatQuestRecordName(p.name), icon: p.icon || '', profile_frame: p.frame || '' } });
    const done = !!res && res.ok === true; Object.assign(R, { until: done ? 0 : Date.now() + BEAT_QUEST_RECORD_RANK_REST_MS, reason: done ? '' : String((res && res.reason) || '') });
    if (!done) return res;
    BEAT_QUEST_RECORD_CACHE.clear();
    const most = (k) => Math.max(now[k], same ? sent[k] : 0);
    await storeSet(BEAT_QUEST_RECORD_RANK_KEY, { v: 1, season, owner: me.owner, force: most('force'), story: most('story'), exp: most('exp'), at: Date.now(), solo: Number.isFinite(res.solo) ? Math.max(now.solo.force, (same && sent.solo) || 0) : 0 }, false); // 返事に solo が無いのは、単体をまだ受け取れないサーバー。0 で覚えて、後でもう1度送る
    return res;
  })().catch(() => null).finally(() => { beatQuestRecordJob = null; });
  beatQuestRecordJob = job; return job;
};
// 地図から送る(話をクリアして地図へ戻った時。社長 r1226-913)。初めての人は入口(ハブ)を通らずに次の話へ進むので、入口だけだと順位に載らない。
// 名前・アイコンは、画面の入口(RhythmBeatHubScreen)が最初に開いた時に控えた物を使う。控えが無ければ送らない(名前を空で上書きしない)。送る間隔の決まりは入口と同じ
const BEAT_QUEST_RECORD_PROFILE = { v: null };
const beatQuestRecordSendFromMap = (story) => { void beatQuestVisitSend(story); return beatQuestRecordSendOfMap(story); }; // 隊(39-beat-quest-visit.jsx)も、順位と同じ所で送る
const beatQuestRecordSendOfMap = (story) => (BEAT_QUEST_RECORD_PROFILE.v ? beatQuestRecordSend(story, BEAT_QUEST_RECORD_PROFILE.v) : Promise.resolve(null));
const beatQuestRecordRow = (r) => (r && typeof r === 'object' ? { place: beatQuestRecordInt(r.place), breederId: typeof r.breeder_id === 'string' ? r.breeder_id : '', userName: String(r.user_name || '名無しのブリーダー'), icon: r.icon || null, profileFrame: r.profile_frame || null,
  force: beatQuestRecordInt(r.force), story: beatQuestRecordInt(r.story), lv: beatQuestRecordInt(r.lv), sps: (Array.isArray(r.party) ? r.party : []).filter((x) => typeof x === 'string').slice(0, 3), sp: typeof r.sp === 'string' ? r.sp : '',
  solo: { force: beatQuestRecordInt(r.solo), sp: typeof r.solo_sp === 'string' ? r.solo_sp : '', name: typeof r.solo_name === 'string' ? r.solo_name.trim() : '', lv: beatQuestRecordInt(r.solo_lv) } } : null);
// 順位を読む。{ total, rows(上から50), me(自分の行か null) }。読めなければ null。ids … フレンドだけの時の相手(自分も入れる)
const beatQuestRecordFetch = async (kind, self, ids = null) => {
  const key = `${kind}:${ids ? 'friend' : 'all'}`, hit = BEAT_QUEST_RECORD_CACHE.get(key); if (hit && Date.now() - hit.at < BEAT_QUEST_RECORD_RANK_CACHE_MS) return hit.board;
  const j = await beatQuestRecordCall('beat_quest_record_board', { p_season: beatQuestRecordRankSeason(), p_kind: kind, p_self: self || '', p_ids: ids ? [...new Set([...ids, self].filter(Boolean))].slice(0, BEAT_QUEST_RECORD_RANK_FRIENDS) : null });
  if (kind === 'solo' && j && j.ok === false) return { total: 0, rows: [], me: null, soon: true }; // 単体をまだ知らないサーバー
  if (!j || j.ok !== true || !Array.isArray(j.rows)) return null;
  const board = { total: beatQuestRecordInt(j.total), rows: j.rows.map(beatQuestRecordRow).filter((r) => r && r.place).slice(0, 50), me: beatQuestRecordRow(j.me) };
  BEAT_QUEST_RECORD_CACHE.set(key, { at: Date.now(), board }); return board;
};

const BEAT_QUEST_RECORD_RANK_CSS = `
[data-bq-record-rank] .mh-msheet-box.mh-msheet-box{height:min(100%,760px)}[data-bq-record-rank] .mh-msheet-bd{display:flex;flex-direction:column;overflow:hidden}
.bqrr{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:8px}.bqrr>*{flex:none}.bqrr .who b{white-space:nowrap!important;font-size:13px!important}
.bqrr .me{display:grid;grid-template-columns:auto minmax(min-content,1fr) minmax(0,auto);align-items:center;gap:4px 10px;padding:8px 12px;border:0 solid transparent;border-image:var(--bqs-linepaper) 12 fill/6px/0 stretch;color:var(--bqs-ink)}
.bqrr .me .big{font-size:32px;line-height:36px;font-weight:900;color:#7a2c1b;font-variant-numeric:tabular-nums;white-space:nowrap}.bqrr .me .big i{font-size:16px;font-style:normal}
.bqrr .me p{margin:0;min-width:0;font-size:11px;line-height:16px;font-weight:700;color:var(--bqs-muted)}.bqrr .me p b{display:block;font-size:13px;line-height:18px;color:var(--bqs-ink);white-space:nowrap}
.bqrr .me .v{text-align:right;font-size:20px;line-height:24px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}.bqrr .me .v small{display:block;font-size:11px;line-height:16px;font-weight:700;color:var(--bqs-muted)}
.bqrr .me .why{grid-column:1/-1;font-size:11px;line-height:16px;font-weight:700;color:#7a2c1b;word-break:auto-phrase}
.bqrr .rg{display:flex;align-items:center;justify-content:space-between;gap:8px}.bqrr .rg small{font-size:11px;line-height:16px;font-weight:700;color:var(--bqs-muted);word-break:auto-phrase}
.bqrr .rg div{flex:none;display:flex;padding:1px;background:#4b3b2e}.bqrr .rg button{min-height:44px;min-width:44px;padding:0 10px;border:1px solid transparent;background:#33251875;color:#ffeed0;font:inherit;font-size:13px;font-weight:900;white-space:nowrap}.bqrr .rg button[aria-pressed=true]{border-color:#c8a476;background:#301f15;text-decoration:underline;text-decoration-color:#c8a476;text-underline-offset:2px}
.bqrr .list{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#705137 #dabc8d}
[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank.mhqb-rank li{display:grid;grid-template:"place ic name faces score" auto/30px 32px minmax(0,1fr) auto auto;gap:0 7px;min-height:48px;padding:4px 3px}
.bqrr .mhqb-rank .ic{grid-area:ic;display:flex;width:32px;height:32px}[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px;line-height:18px}
[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank .faces{grid-area:faces}.bqrr .mhqb-rank .faces img{width:26px;height:26px}[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank .sc{grid-area:score;min-width:48px;font-size:16px;line-height:20px;color:#603a20}.bqrr .mhqb-rank .sc small{display:block;font-size:11px;line-height:14px;font-weight:700;color:var(--bqs-muted)}
[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank li.mine{background:#d9bb8b;box-shadow:inset 3px 0 #7a2c1b}[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank li.top .pl{font-size:20px;color:#7a2c1b}
.bqrr .none{height:100%;min-height:170px;display:grid;align-content:center;justify-items:center;gap:6px;text-align:center;color:var(--bqs-ink)}.bqrr .none img{width:88px;height:88px;object-fit:contain}.bqrr .none b{font-size:16px;line-height:22px;word-break:auto-phrase}.bqrr .none p{margin:0;font-size:11px;line-height:16px;font-weight:700;color:var(--bqs-muted);word-break:auto-phrase}.bqrr .none .mhg-plate{margin-top:4px}
[data-bq-record-rank] .mhqb-tsheet.bqrr .who{grid-template-columns:repeat(4,auto)}.bqrr .who button{min-width:44px}
.bqrr .me .v .mon,.bqrr .mhqb-rank .mon{display:flex;align-items:baseline;gap:4px;min-width:0;font-size:11px;line-height:16px;font-weight:700;color:var(--bqs-muted);white-space:nowrap}.bqrr .mon>span{min-width:0;overflow:hidden;text-overflow:ellipsis}.bqrr .mon>i{flex:none;font-style:normal;font-variant-numeric:tabular-nums}.bqrr .me .v .mon{justify-content:flex-end}
[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank.mhqb-rank.solo li{grid-template:"place ic name faces score" auto "place ic mon faces score" auto/30px 32px minmax(0,1fr) auto auto;align-content:center;min-height:52px}.bqrr .mhqb-rank .mon{grid-area:mon}.bqrr .mhqb-rank.solo .faces img{width:36px;height:36px}
@container bqSheet (max-width:360px){.bqrr .who b{font-size:12px!important}.bqrr .me{padding:6px 8px;column-gap:8px}.bqrr .me .big{font-size:24px;line-height:30px}.bqrr .me .v{font-size:16px}.bqrr .rg button{padding:0 8px}
  [data-bq-adventure-sheet=rank] .bqrr .mhqb-rank.mhqb-rank li{grid-template:"place ic name score" auto "place ic faces score" auto/26px 32px minmax(0,1fr) auto;min-height:52px}.bqrr .mhqb-rank .faces img{width:22px;height:22px}[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank.mhqb-rank.solo li{grid-template-columns:26px 32px minmax(0,1fr) auto auto;column-gap:6px}.bqrr .mhqb-rank.solo .faces img{width:30px;height:30px}[data-bq-adventure-sheet=rank] .bqrr .mhqb-rank .nm:has(+.faces:empty){grid-row:1/3}}
@container bqSheet (min-width:540px) and (max-height:480px){[data-bq-record-rank] .mh-msheet-box.mh-msheet-box{height:100%;max-width:760px}.bqrr{display:grid;grid-template:auto auto minmax(0,1fr)/minmax(0,248px) minmax(0,1fr);gap:8px 12px}.bqrr .list{grid-area:1/2/4/3}
  .bqrr .me{grid-template-columns:auto minmax(0,1fr)}.bqrr .me .v{grid-column:1/3;text-align:left}.bqrr .me .v small{display:inline;margin-right:6px}.bqrr .me .v .mon{display:flex;justify-content:flex-start;margin:0}.bqrr .rg{align-self:start;flex-direction:column-reverse;align-items:stretch}.bqrr .rg button{flex:1 1 0}}
.mhbh-main .bqrr-go.mhg-plate{min-height:56px;min-width:0;padding-inline:6px}.bqrr-go span{display:grid;justify-items:center}.bqrr-go b{font-size:16px;line-height:20px;font-weight:900;white-space:nowrap}.bqrr-go small{font-size:11px;line-height:15px;font-weight:700;white-space:nowrap}
`;
// 単体総合力の1体: 付けた名前(無ければ種族の名前)と Lv.
const beatQuestRecordMon = (x) => (x.sp ? <><span>{x.name || beatQuestMonName(x.sp)}</span><i>Lv.{x.lv || 1}</i></> : null);
// 1人ぶんの記録の見せ方 [大きい字, 小さい字]。物語は、並べ方に使う総合力も出す
const beatQuestRecordText = (kind, r) => {
  if (kind === 'force') return [r.force ? r.force.toLocaleString() : '—', ''];
  if (kind === 'solo') return [r.solo.force ? r.solo.force.toLocaleString() : '—', ''];
  if (kind === 'lv') return [r.lv ? `Lv.${r.lv}` : '—', ''];
  const a = r.story ? beatQuestStoryAt(r.story) : null; return [r.story ? `${a && a.ch && a.ch.chapter > 1 ? `${a.ch.chapter}章 ` : ''}第${a && a.ep ? a.ep.no : r.story}話` : '—', r.force ? `総合力 ${r.force.toLocaleString()}` : ''];
};
// フレンドのID。「フレンドだけ」を押した時に1回だけ読む(開いているあいだ覚えておく)。読めなければ null
const beatQuestRecordFriends = async (self) => { try { return friendsGroup(self, await sbFetchFriendLinks(self)).friends.map((v) => v.otherId).filter(Boolean); } catch (_) { return null; } };
const BeatQuestRecordRankSheet = ({ st, story, profile, renderBreederIcon = null, onClose }) => {
  const [kind, setKind] = React.useState('force'), [near, setNear] = React.useState(false), [board, setBoard] = React.useState(undefined), [again, setAgain] = React.useState(0), [self, setSelf] = React.useState(''), [visit, setVisit] = React.useState(null); // visit … 隊を見ている人
  const box = React.useRef(null), top = React.useRef(0); React.useLayoutEffect(() => { if (!visit && box.current && top.current) box.current.scrollTop = top.current; }, [visit]);
  const friends = React.useRef(null), retry = React.useRef(false), K = BEAT_QUEST_RECORD_KINDS.find((k) => k.id === kind), now = React.useMemo(() => (story ? beatQuestRecordNow(st, story) : { force: 0, party: [], story: 0, exp: 0, lv: 0, sp: '', solo: { force: 0, sp: '', name: '', exp: 0, lv: 0 } }), [st, story]); // story が無い(題から開いた、まだ遊んでいない人)時は「—」
  React.useEffect(() => {
    let alive = true; const now2 = retry.current; retry.current = false; setBoard(undefined); // now2 … 「もう1度読み込む」を押した直後の1回だけ、休みを飛ばして送る / undefined … 読み中 / null … 読めない
    (async () => {
      const id = (await ensureBreederId().catch(() => '')) || ''; if (!alive) return; setSelf(id); void beatQuestVisitSend(story);
      await Promise.race([beatQuestRecordSend(story, profile, true, now2), new Promise((ok) => setTimeout(ok, 3000))]); if (!alive) return; // 先に送ると、今の自分の順位が出る。返事が遅い時は、3秒で待つのをやめて先に読む
      if (near && !friends.current) friends.current = await beatQuestRecordFriends(id); if (!alive) return;
      const b = near && !friends.current ? null : near && !friends.current.length ? { total: 0, rows: [], me: null, alone: true } : await beatQuestRecordFetch(kind, id, near ? friends.current : null);
      if (alive) setBoard(b);
    })().catch(() => { if (alive) setBoard(null); });
    return () => { alive = false; };
  }, [kind, near, again]);
  const me = board && board.me, why = BEAT_QUEST_RECORD_WHY[BEAT_QUEST_RECORD_REST.reason] || '', own1 = me || now, mine = beatQuestRecordText(kind, own1), face = (sp, i) => <img key={i} src={beatQuestFaceSrc(sp)} alt="" draggable={false} />, iconOf = (r) => (renderBreederIcon ? renderBreederIcon({ userName: r.userName, icon: r.icon, profileFrame: r.profileFrame, breederId: '' }) : null), see = (r) => { top.current = box.current ? box.current.scrollTop : 0; setVisit({ id: r.breederId, name: r.userName, face: iconOf(r), best: r.force }); }, none = (sp, t, n, act, on) => <div className="none" data-beat-quest-record-none><img src={beatQuestFaceSrc(sp)} alt="" draggable={false} /><b>{t}</b>{n ? <p>{n}</p> : null}{act ? <PlateButton thin onClick={on}>{act}</PlateButton> : null}</div>;
  // 隊を見ている間は、順位の窓を下げておく(横に回した時、重ねる先が替わって窓の後ろに隠れるため)。戻ると、送っていた所から見せる
  if (visit) return <BeatQuestVisitGate self={self} target={visit} st={st} story={story} from="ランキングへ" ask turn onClose={() => setVisit(null)} />;
  return (
    <ModalSheet title="ランキング" onClose={onClose} dataProps={{ 'data-bq-adventure-sheet': 'rank', 'data-bq-record-rank': '' }}>
      <ViewCss>{BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_ADVENTURE_SHEET_CSS + BEAT_QUEST_RECORD_RANK_CSS + (beatQuestVisitOn() ? BQV_ROW_CSS : '')}</ViewCss>
      <div className="mhqb-tsheet bqrr" data-beat-quest-record-board={board === undefined ? 'wait' : board ? 'ready' : 'error'}>
        <div className="who">{BEAT_QUEST_RECORD_KINDS.map((k) => <button key={k.id} type="button" data-beat-quest-record-tab={k.id} aria-pressed={k.id === kind} onClick={() => setKind(k.id)}><b>{k.tab}</b></button>)}</div>
        <div className="me" data-beat-quest-record-me={me ? me.place : 0}>
          <span className="big">{me ? <>{me.place.toLocaleString()}<i>位</i></> : '—'}</span>
          <p><b>あなたの順位</b>{me && board.total ? `${near ? 'フレンドと自分 ' : ''}${board.total.toLocaleString()}人中` : board === undefined ? '読み込み中' : board ? 'まだ載っていません' : '今は分かりません'}</p>
          <span className="v">{kind === 'solo' && own1.solo.sp ? <small className="mon" data-beat-quest-record-mon>{beatQuestRecordMon(own1.solo)}</small> : <small>{mine[1] || K.name}</small>}{mine[0]}</span>
          {self && story ? <BeatQuestVisitRow id={self} name="自分" onOpen={() => see({ userName: '', ...(me || {}), ...(me && me.userName ? {} : { userName: (profile && profile.name) || '自分', icon: profile && profile.icon, profileFrame: profile && profile.frame }), breederId: self, force: me ? me.force : 0 })} /> : null}
          {board && why ? <small className="why" data-beat-quest-record-why>{why}</small> : null}
        </div>
        <div className="rg"><small>{K.same}</small><div role="group" aria-label="見る範囲">{[[false, '全体'], [true, 'フレンドだけ']].map(([v, t]) => <button key={t} type="button" data-beat-quest-record-near={v ? 1 : 0} aria-pressed={near === v} onClick={() => setNear(v)}>{t}</button>)}</div></div>
        <div className="list" ref={box}>
          {board === undefined ? <div className="none"><p>読み込み中</p></div>
            : !board ? none('Suezo', '読み込めませんでした', '電波の良い場所で、もう1度お試しください', 'もう1度読み込む', () => { retry.current = true; setAgain((n) => n + 1); })
              : board.soon ? none('Golem', '単体総合力は準備中です', 'もうしばらくお待ちください')
              : !board.rows.length ? (near ? none('Tiger', board.alone ? 'まだフレンドがいません' : 'フレンドの記録はまだありません', board.alone ? 'ホームの「フレンド」から申請できます' : '', '全体の順位を見る', () => setNear(false)) : BEAT_QUEST_RECORD_REST.reason === 'closed' ? none('Golem', 'ランキングは準備中です', 'もうしばらくお待ちください') : none('Mocchi', 'まだ記録がありません', '物語を進めると名前が載ります'))
                : <ol className={`mhqb-rank${kind === 'solo' ? ' solo' : ''}`}>{board.rows.map((r, i) => { const t = beatQuestRecordText(kind, r), own = !!self && r.breederId === self; return (
                  <li key={r.breederId || i} data-beat-quest-record-row={r.place} className={`${own ? 'mine' : ''}${r.place <= 3 ? ' top' : ''}`}>
                    <b className="pl">{r.place}</b><span className="ic">{renderBreederIcon ? renderBreederIcon({ userName: r.userName, icon: r.icon, profileFrame: r.profileFrame, breederId: r.breederId }) : null}</span><span className="nm">{r.userName}</span>{kind === 'solo' ? <span className="mon">{beatQuestRecordMon(r.solo)}</span> : null}
                    <span className="faces">{kind === 'force' ? r.sps.map(face) : kind === 'lv' && r.sp ? face(r.sp, 0) : kind === 'solo' && r.solo.sp ? face(r.solo.sp, 0) : null}</span><b className="sc">{t[0]}{t[1] ? <small>{t[1]}</small> : null}</b>{own && !story ? null : <BeatQuestVisitRow id={r.breederId} name={r.userName} onOpen={() => see(r)} />}
                  </li>); })}</ol>}
        </div>
      </div>
    </ModalSheet>
  );
};
// 入口(ハブ)の板。入口を開いた時に、上がった記録を裏で1回送る
const BeatQuestRecordRankButton = ({ st, story, rank }) => {
  const [open, setOpen] = React.useState(false), { profile = null, renderBreederIcon = null } = rank || {};
  React.useEffect(() => { void beatQuestRecordSend(story, profile); void beatQuestVisitSend(story); }, []);
  return <><ViewCss>{BEAT_QUEST_RECORD_RANK_CSS}</ViewCss><PlateButton thin className="bqrr-go" data-beat-quest-record-open aria-haspopup="dialog" onClick={() => setOpen(true)}><span><b>ランキング</b><small>4つの順位</small></span></PlateButton>
    {open ? <BeatQuestRecordRankSheet st={st} story={story} profile={profile} renderBreederIcon={renderBreederIcon} onClose={() => setOpen(false)} /> : null}</>;
};
