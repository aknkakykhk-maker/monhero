// ---- 事件簿の「遺された影」(見た死の図鑑・台帳 r1126-115 追記31・34 案B「人ごとの黒い頁」) ----
//  起動画面の目次(人物調書の下)と、読む画面の「≡」から開く。1人1行で、その人の死の写真が横に並ぶ。押すと1頁(写真・場所・様子・見た所)。
//  ・件数は台本から作る: 帯の行の〔死:人｜場所｜様子〕(生成物では row.death)。結末で起きた死は結末ごとに1件(主役の a / s の行は1件にまとまる)。
//    台本に印を足せば図鑑にも足される(書き方は docs/progress/xmas-novel/FORMAT.md の「遺された影の印」)
//  ・写真は新しい絵を使わない: その行の背景の絵(冷たく暗く)＋その人の立ち絵を真っ黒にして倒した影＋赤い血だまり(r1126-065)。
//    体の見つからない死(行方知れず)は、落とし物の影と引きずった跡だけ。顔・傷は描かない。〔血なし〕の行と白衣の影は血を出さない
//  ・開く: その行を読んだ(mh_xmas_novel_v1 の read)か、その死の結末を見た(endings)。
//  ・ネタバレにしない(追記34 の追記・社長「並びで誰が死ぬとか…」): 見た死だけを見た順に並べる。まだの人の行・伏せた枠・全体の件数・人の総数は出さない
//  ・「新」の印: 図鑑で見た番号を新しいキー mh_xmas_novel_deaths_seen_v1 に足すだけ(mh_xmas_novel_v1 は読むだけ・⑦)。
//    開いた時点で開いている物を見た物にする(その回は「新」が出たまま、次に開くと消える)
const XMAS_NOVEL_DEATHS_SEEN_KEY = 'mh_xmas_novel_deaths_seen_v1';
const xmasNovelDeathsSeenNormalize = (raw) => {
  const r = raw && typeof raw === 'object' ? raw : {};
  const ids = Array.isArray(r.ids) ? [...new Set(r.ids.filter((x) => typeof x === 'string' && x && x.length <= 80))].slice(-3000) : [];
  return { v: 1, ids };
};
const xmasNovelDeathsSeenLoad = async () => {
  try { return xmasNovelDeathsSeenNormalize(await storeGet(xmasNovelKeyOf(XMAS_NOVEL_DEATHS_SEEN_KEY), null, false)); } catch (e) { return xmasNovelDeathsSeenNormalize(null); }
};
const xmasNovelDeathsSeenSave = async (seen) => {
  try { await storeSet(xmasNovelKeyOf(XMAS_NOVEL_DEATHS_SEEN_KEY), xmasNovelDeathsSeenNormalize(seen), false); return true; } catch (e) { return false; }
};

// 台本 → 図鑑の1件ずつ(台本の順)。{ id, sc, rows:[{id, body}], w, n, p, h, end, ch, bg, pose, noBlood }
//   end … その死の結末(場面が結末か、「次」をたどって3つ以内に結末へ着く物)。無ければ本編・過去編の死
let xmasNovelDeathsCache = null;
const xmasNovelDeathEntries = (script) => {
  if (!script) return [];
  if (xmasNovelDeathsCache && xmasNovelDeathsCache.script === script) return xmasNovelDeathsCache.list;
  const scenes = typeof xmasNovelScenes === 'function' ? xmasNovelScenes(script) : (script.scenes || []);
  const byId = {}; scenes.forEach((s) => { byId[s.id] = s; });
  const endOf = (s) => {
    let c = s;
    for (let i = 0; c && i < 4; i += 1) {
      if (c.ending && c.ending.id) return c.ending.id;
      if (i > 0 && c.chapter !== 'END') return '';
      c = typeof c.next === 'string' ? byId[c.next] : null;
    }
    return '';
  };
  const list = []; const at = {};
  scenes.forEach((s) => {
    (s.rows || []).forEach((r, idx) => {
      if (!r || !r.death || typeof r.death !== 'object') return;
      const d = r.death;
      const who = d.w || d.n || '';
      const key = `${s.id}:${who}`;
      // 行ごとに、その行で一緒に倒れている人(xmasNovelBodiesOf。f_A1 は行の人の側)。あつ版・ソラシド版で違うので行に持つ
      const matesOf = (side) => (r.body && typeof xmasNovelBodiesOf === 'function' ? xmasNovelBodiesOf(s.rows, idx, { f_A1: side }) : []);
      const rowInfo = { id: r.id, body: r.body || '', mates: { 1: matesOf(1), 2: matesOf(2) } };
      if (at[key] != null) { list[at[key]].rows.push(rowInfo); return; }
      at[key] = list.length;
      const fallen = Array.isArray(r.fx) && r.fx.includes('fallen');
      list.push({
        id: key, sc: s.id, rows: [rowInfo], w: d.w || '', n: d.n || '', p: String(d.p || ''), h: String(d.h || ''),
        end: endOf(s), ch: s.chapter || '', title: String(s.title || ''), sceneRows: s.rows || [], // 死の場面の影の絵を、遺体の行の文から選ぶ
        // 背景: その行の場面の背景。結末の札だけの場面(背景の指定が無い)は、場所の文から選ぶ(「薪小屋」→ 通り道の絵 など)
        bg: (typeof xmasNovelSceneBgName === 'function' ? xmasNovelSceneBgName(s, idx) : (s.bg || '')) || String(d.p || ''),
        pose: r.body ? 'body' : fallen ? 'fallen' : 'lost',
        noBlood: !!r.noBlood || d.w === 'issa',
      });
    });
  });
  xmasNovelDeathsCache = { script, list };
  return list;
};
// 開いているか(保存は読むだけ)
const xmasNovelDeathOpen = (e, save) => {
  const read = save && Array.isArray(save.read) ? save.read : [];
  const endings = save && Array.isArray(save.endings) ? save.endings : [];
  if (e.end && endings.includes(e.end)) return true;
  return e.rows.some((r) => read.includes(`${e.sc}:${r.id}`));
};
const xmasNovelDeathsCount = (script, save) => {
  const list = xmasNovelDeathEntries(script);
  return { total: list.length, open: list.filter((e) => xmasNovelDeathOpen(e, save)).map((e) => e.id) };
};
// 写真に出す人(主役・相手は、読んだ行の人 → いまの A1 の選び方 → あつ)
const xmasNovelDeathWho = (e, save) => {
  const read = save && Array.isArray(save.read) ? save.read : [];
  const hit = e.rows.find((r) => r.body && !/^(lead|partner)$/.test(r.body) && read.includes(`${e.sc}:${r.id}`));
  if (hit) return hit.body;
  const any = e.rows.find((r) => r.body && !/^(lead|partner)$/.test(r.body));
  const w = e.w || (any ? any.body : '');
  if (/^(lead|partner)$/.test(w) || (!any && /^(lead|partner)$/.test(e.rows[0] && e.rows[0].body))) {
    const flags = save && save.cur && save.cur.flags ? save.cur.flags : {};
    const lead = flags.f_A1 === 2 ? 'sorashido' : 'atsu';
    const role = /^(lead|partner)$/.test(w) ? w : e.rows[0].body;
    return role === 'lead' ? lead : (lead === 'atsu' ? 'sorashido' : 'atsu');
  }
  return any ? any.body : w;
};
// 人ごとの行(社長「あつとソラシド一緒にしなくても良くない？」→ 1人1行)。
//   台本の印が 主役 / 相手 の死は、読んだ行の人(あつ版・ソラシド版)の行へ。両方の版を読んでいれば両方の行に出す。
//   どちらの行も読んでいない(結末を見た記録だけで開いた・体の出ない結末)ときは、いまの A1 の選び方で決める。
//   保存(見た印・「新」の印)は図鑑の番号(場面ID:主役 など)のままなので、前の記録もそのまま読める
const XMAS_NOVEL_DEATHS_DUO = ['lead', 'partner', 'atsu', 'sorashido'];
const xmasNovelDeathWhos = (e, save) => {
  if (!XMAS_NOVEL_DEATHS_DUO.includes(e.w)) return [xmasNovelDeathWho(e, save)];
  if (e.w === 'atsu' || e.w === 'sorashido') return [e.w];
  const read = save && Array.isArray(save.read) ? save.read : [];
  const got = [...new Set(e.rows.filter((r) => (r.body === 'atsu' || r.body === 'sorashido') && read.includes(`${e.sc}:${r.id}`)).map((r) => r.body))];
  return got.length ? got.sort((a, b) => (a === 'atsu' ? -1 : 1) - (b === 'atsu' ? -1 : 1)) : [xmasNovelDeathWho(e, save)];
};
// 行(見た順)。行の中の1つずつは図鑑の1件に、写真に出す人 vw を足した物
const xmasNovelDeathGroups = (script, ordered, save) => {
  const keys = []; const items = {};
  ordered.forEach((e) => {
    const whos = XMAS_NOVEL_DEATHS_DUO.includes(e.w) ? xmasNovelDeathWhos(e, save) : [null];
    whos.forEach((w) => {
      const k = w || e.w || `n:${e.n}`;
      if (!keys.includes(k)) { keys.push(k); items[k] = []; }
      items[k].push({ ...e, vw: w || xmasNovelDeathWho(e, save) });
    });
  });
  return keys.map((k) => {
    const c = k.startsWith('n:') ? null : (typeof xmasNovelCastOf === 'function' ? xmasNovelCastOf(k) : null);
    const name = k.startsWith('n:') ? k.slice(2) : (c ? c.name : k);
    return { key: k, name, face: c ? [k] : [], list: items[k] };
  });
};
// どこで見たか(結末の名前と種類 / 章)
const xmasNovelDeathWhere = (script, e) => {
  if (e.end) {
    const sc = typeof xmasNovelSceneById === 'function' ? xmasNovelSceneById(script, e.end) : null;
    const en = sc && sc.ending ? sc.ending : null;
    const kind = en && typeof XMAS_NOVEL_ENDING_KINDS !== 'undefined' ? (XMAS_NOVEL_ENDING_KINDS[en.kind] || {}) : {};
    return { text: en && en.name ? `「${en.name}」` : '結末', kind: (en && en.label) || kind.label || '結末', tone: typeof xmasNovelEndsToneOf === 'function' && en ? xmasNovelEndsToneOf(xmasNovelEndsKindOf(en)) : '#8e1520' };
  }
  const chs = typeof xmasNovelChapters === 'function' ? xmasNovelChapters(script) : [];
  const ch = chs.find((c) => c.id === e.ch) || null;
  // 結末の手前で分かれる道の途中の死(その先の結末が1つに決まらない)は、場面の題で出す
  if (!ch || ch.id === 'END' || ch.outside) return { text: e.title ? `「${e.title}」で` : '道の中で', kind: '道の中', tone: '#7a6a8a' };
  const name = typeof xmasNovelEndsChName === 'function' ? xmasNovelEndsChName(ch) : (ch ? ch.label : '');
  return { text: name ? `${name}で` : '本編で', kind: ch && ch.past ? '過去編' : '本編', tone: '#9b8a66' };
};
// 見た順(r1126-115 追記34 の追記: 並びで誰が死ぬか分からないように、見た物だけを見た順に並べる)。
//   図鑑に出した順(mh_xmas_novel_deaths_seen_v1 の ids の並び)→ まだ出していない物は、結末を見た日時 → 台本の順
const xmasNovelDeathsOrdered = (script, save, seenIds) => {
  const list = xmasNovelDeathEntries(script).filter((e) => xmasNovelDeathOpen(e, save));
  const seen = Array.isArray(seenIds) ? seenIds : [];
  const endAt = save && save.endAt && typeof save.endAt === 'object' ? save.endAt : {};
  const t = (e) => { const v = e.end ? Date.parse(endAt[e.end] || '') : NaN; return Number.isFinite(v) ? v : Infinity; };
  const idx = (e) => xmasNovelDeathEntries(script).indexOf(e);
  return [...list].sort((a, b) => {
    const sa = seen.indexOf(a.id); const sb = seen.indexOf(b.id);
    if (sa >= 0 || sb >= 0) return (sa < 0 ? Infinity : sa) - (sb < 0 ? Infinity : sb) || idx(a) - idx(b);
    return (t(a) - t(b)) || idx(a) - idx(b);
  });
};
const XMAS_NOVEL_DEATHS_CSS = `
.mh-nvd { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #e2d9c4; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(80% 45% at 50% 12%, rgba(90,30,20,.22), transparent 70%), radial-gradient(120% 80% at 50% 30%, #17110d, #050304 72%); }
.mh-nvd[data-in-read] { top: 30px; border-radius: 16px 16px 0 0; box-shadow: 0 -1px 0 1px rgba(109,11,18,.8), 0 -14px 30px rgba(0,0,0,.85); }
.mh-nvd-dim { position: absolute; inset: 0; z-index: 11; background: rgba(0,0,0,.6); }
.mh-nvd-bar { flex: none; padding: calc(max(8px, env(safe-area-inset-top)) + 2px) 12px 6px; background: linear-gradient(#0b0807 82%, rgba(11,8,7,0)); }
.mh-nvd[data-in-read] .mh-nvd-bar { padding-top: 10px; }
.mh-nvd-row { display: flex; align-items: center; gap: 8px; }
.mh-nvd-back { flex: none; display: flex; align-items: center; gap: 3px; min-width: 44px; height: 44px; padding: 0 12px 0 8px; border-radius: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(163,22,31,.8); color: #e2d9c4; font-size: 14px; font-weight: 800; }
.mh-nvd-back b { font-size: 21px; line-height: 1; margin-top: -2px; }
.mh-nvd-ttl { flex: 1; min-width: 0; text-align: center; font-size: 22px; font-weight: 900; letter-spacing: .2em; white-space: nowrap; text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8); }
.mh-nvd-cnt { flex: none; min-width: 52px; text-align: right; font-size: 12px; color: #a59c87; }
.mh-nvd-cnt b { color: #e05a5a; font-size: 16px; }
.mh-nvd-sub { margin-top: 6px; display: flex; align-items: center; gap: 8px; font-size: 11.5px; letter-spacing: .1em; color: #a59c87; }
.mh-nvd-sub .ln { flex: 1; height: 1px; background: linear-gradient(90deg,#a3161f,transparent); }
.mh-nvd-body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 14px calc(max(14px, env(safe-area-inset-bottom)) + 8px); }
.mh-nvd-pr { display: flex; gap: 9px; align-items: center; padding: 8px 0; border-bottom: 1px solid rgba(109,11,18,.45); }
.mh-nvd-face { flex: none; width: 52px; text-align: center; }
.mh-nvd-face .c { position: relative; width: 42px; height: 42px; margin: 0 auto; border-radius: 50%; overflow: hidden; background: #1a1412; box-shadow: 0 0 0 1px rgba(165,156,135,.4); display: flex; }
.mh-nvd-face .c img { flex: 1; min-width: 0; height: 100%; object-fit: cover; object-position: 50% 0; filter: grayscale(1) sepia(.22) contrast(1.18) brightness(.6); }
.mh-nvd-face .c .x { position: absolute; inset: 0; }
.mh-nvd-face .c .q { margin: auto; font-size: 18px; font-weight: 900; color: #3a302a; }
.mh-nvd-face .n { margin-top: 3px; font-size: 10.5px; line-height: 1.25; font-weight: 900; white-space: pre-line; }
.mh-nvd-strip { flex: 1; min-width: 0; display: flex; gap: 5px; overflow-x: auto; scrollbar-width: none; padding: 2px 1px; }
.mh-nvd-strip::-webkit-scrollbar { display: none; }
.mh-nvd-mini { position: relative; flex: none; width: 64px; height: 64px; border-radius: 3px; overflow: hidden; box-shadow: 0 0 0 1px rgba(165,156,135,.3); padding: 0; background: #0a0808; }
.mh-nvd-mini[data-new]::after { content: "新"; position: absolute; top: 2px; left: 2px; z-index: 6; font-size: 9px; font-weight: 900; background: #a3161f; color: #fff; padding: 0 3px; border-radius: 2px; }
.mh-nvd-mini .tag { position: absolute; left: 0; right: 0; bottom: 0; z-index: 5; height: 3px; background: var(--k, #8e1520); }
.mh-nvd-ph { position: absolute; inset: 0; overflow: hidden; background: #0a0808; }
.mh-nvd-ph .bg { position: absolute; inset: 0; background-size: cover; background-position: center; filter: grayscale(.7) brightness(.78) contrast(1.05) saturate(.6); }
.mh-nvd-ph .tint { position: absolute; inset: 0; }
.mh-nvd-ph .cold { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(14,22,44,.5), rgba(10,14,28,.15) 50%, rgba(60,6,10,.25)), radial-gradient(60% 34% at 50% 82%, rgba(200,205,220,.36), rgba(200,205,220,0) 70%); }
.mh-nvd-ph .pool { position: absolute; left: 50%; bottom: 5%; width: 74%; height: 20%; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(closest-side, #7d0a12 0%, #5c070d 45%, rgba(58,5,8,.85) 70%, rgba(58,5,8,0) 100%); animation: mh-nvd-pool 1.4s ease-out both; }
.mh-nvd-ph[data-snow] .pool { background: radial-gradient(closest-side, #8a0f17 0%, rgba(122,12,20,.8) 40%, rgba(90,8,14,.35) 70%, rgba(90,8,14,0) 100%); }
@keyframes mh-nvd-pool { from { transform: translateX(-50%) scale(.4); opacity: .3; } to { transform: translateX(-50%) scale(1); opacity: 1; } }
.mh-nvd-ph .lie { position: absolute; left: 50%; bottom: 13%; transform: translateX(-50%); width: calc(var(--len, 70) * 1%); height: 0; padding-bottom: calc(var(--len, 70) * var(--r, .4) * 1%); }
/* 横長の写真(横の画面の頁)では、体の厚みを写真の高さの46%までにする(上が切れていた・2026-11-29) */
.mh-nvd-ph { container-type: size; }
@supports (width: 1cqh) { .mh-nvd-ph .lie { width: min(calc(var(--len, 70) * 1cqw), calc(46cqh / var(--r, .4))); height: calc(min(calc(var(--len, 70) * 1cqw), calc(46cqh / var(--r, .4))) * var(--r, .4)); padding-bottom: 0; } }
.mh-nvd-ph .lie img { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-90deg); filter: brightness(0) drop-shadow(0 0 1px rgba(0,0,0,.9)); }
.mh-nvd-ph .sit { position: absolute; left: 50%; bottom: -34%; height: 118%; transform: translateX(-50%) rotate(-8deg); filter: brightness(0); -webkit-mask-image: linear-gradient(180deg,#000 62%,transparent 78%); mask-image: linear-gradient(180deg,#000 62%,transparent 78%); }
.mh-nvd-ph .slump { position: absolute; left: 50%; bottom: -78%; height: 150%; transform: translateX(-40%) rotate(-64deg); filter: brightness(0); -webkit-mask-image: linear-gradient(180deg,#000 30%,transparent 42%); mask-image: linear-gradient(180deg,#000 30%,transparent 42%); }
.mh-nvd-ph .artlie { position: absolute; left: 50%; bottom: 10%; transform: translateX(-50%); width: calc(var(--len, 80) * 1%); aspect-ratio: var(--ar, 2.5); }
.mh-nvd-ph .artlie img, .mh-nvd-ph .artup { filter: url(#mh-nv-sil-black) drop-shadow(0 0 1px rgba(255,90,100,.85)) drop-shadow(0 0 8px rgba(150,10,22,.55)); }
.mh-nvd-ph .artlie img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; }
.mh-nvd-ph .artup { position: absolute; left: 50%; bottom: 9%; height: 56%; width: auto; max-width: 88%; object-fit: contain; transform: translateX(-50%); }
.mh-nvd-ph[data-noblood] .artlie img, .mh-nvd-ph[data-noblood] .artup { filter: url(#mh-nv-sil-black) drop-shadow(0 0 1.2px rgba(225,235,255,.9)) drop-shadow(0 0 10px rgba(140,170,230,.5)); }
.mh-nvd-ph .fallen { position: absolute; left: 50%; bottom: 9%; width: 70%; transform: translateX(-50%); }
.mh-nvd-ph .fallen svg { width: 100%; height: auto; display: block; }
.mh-nvd-ph .lostwrap { position: absolute; inset: 0; opacity: .78; -webkit-mask-image: linear-gradient(90deg, #000 45%, rgba(0,0,0,.35) 85%, transparent); mask-image: linear-gradient(90deg, #000 45%, rgba(0,0,0,.35) 85%, transparent); } /* 行方知れず: 血を出さず、片側が雪・暗がりに薄れる */
.mh-nvd-ph .bodywrap { position: absolute; inset: 0; }
.mh-nvd-ph .fallen.lost { opacity: .7; }
.mh-nvd-ph .drag { position: absolute; height: 2px; border-radius: 2px; background: linear-gradient(90deg, rgba(110,10,16,0), rgba(110,10,16,.75), rgba(110,10,16,0)); }
.mh-nvd-ph .vig { position: absolute; inset: 0; box-shadow: inset 0 0 22px 6px rgba(0,0,0,.85); }
.mh-nvd-sec { display: flex; align-items: center; gap: 8px; margin: 10px 0 0; font-size: 12px; font-weight: 900; letter-spacing: .3em; }
.mh-nvd-sec .ln { flex: 1; height: 1px; background: rgba(109,11,18,.55); }
.mh-nvd-page { position: absolute; inset: 0; z-index: 14; display: flex; flex-direction: column; background: #0b0807; animation: mh-nv-fade .2s ease both; }
.mh-nvd-page .big { position: relative; flex: none; height: min(52vh, 440px); }
.mh-nvd-page .big .mh-nvd-back { position: absolute; left: 12px; top: calc(max(8px, env(safe-area-inset-top)) + 4px); z-index: 7; }
.mh-nvd[data-in-read] .mh-nvd-page .big .mh-nvd-back { top: 10px; }
.mh-nvd-paper { flex: 1; min-height: 0; overflow-y: auto; margin: -14px 12px 0; position: relative; z-index: 6; background: linear-gradient(#1a1411,#120d0b); border-radius: 6px 6px 0 0; box-shadow: 0 0 0 1px rgba(109,11,18,.7), 0 -10px 24px rgba(0,0,0,.8); padding: 14px 16px calc(max(14px, env(safe-area-inset-bottom)) + 8px); }
.mh-nvd-paper .t { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.mh-nvd-paper .t b { font-size: 23px; letter-spacing: .1em; }
.mh-nvd-paper .t span { font-size: 12px; color: #a59c87; }
.mh-nvd-paper .say { margin-top: 10px; font-size: 14.5px; line-height: 1.9; color: #d8ceb8; }
.mh-nvd-paper dl { margin-top: 12px; display: grid; grid-template-columns: auto 1fr; gap: 6px 10px; font-size: 12px; }
.mh-nvd-paper dt { color: #6b6150; font-weight: 800; }
.mh-nvd-paper dd { margin: 0; color: #e2d9c4; font-weight: 700; }
.mh-nvd-chip { display: inline-block; margin-left: 4px; padding: 1px 7px; border-radius: 9px; font-size: 10.5px; font-weight: 900; background: var(--k); color: #120d0b; }
.mh-nvd-btns { display: flex; gap: 8px; margin-top: 14px; }
.mh-nvd-btn { flex: 1; min-height: 44px; border-radius: 6px; font-size: 13px; font-weight: 900; background: #1a1311; color: #e2d9c4; box-shadow: 0 0 0 1px rgba(163,22,31,.8); }
.mh-nvd-pager { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 14px; font-size: 12px; color: #a59c87; }
.mh-nvd-pager button { flex: none; white-space: nowrap; min-height: 44px; padding: 0 6px; color: #a59c87; font-weight: 800; }
.mh-nvd-pager button:disabled { opacity: .3; }
.mh-nvd-pager .dots { flex: 1; min-width: 0; display: flex; gap: 4px; flex-wrap: wrap; justify-content: center; }
.mh-nvd-pager .dots i { width: 7px; height: 7px; border-radius: 50%; background: #3a2f26; }
.mh-nvd-pager .dots i[data-on] { background: #a3161f; }
@media (prefers-reduced-motion: reduce) { .mh-nvd-ph .pool { animation: none; } }
`;
// 写真1枚(小さい札にも大きい頁にも使う)
const XmasNovelDeathPhoto = ({ e, who }) => {
  const [ar, setAr] = useState(0);
  const [broken, setBroken] = useState(false);
  const bg = typeof xmasNovelBgOf === 'function' ? xmasNovelBgOf(e.bg) : {};
  // 影の元はその人の立ち絵。行方知れず・型の影の死も、絵のある人なら倒れた影で描く(社長「このへんな絵なに？」:
  //   前は行方知れずに落とし物の帽子だけを置いていて、黒いお椀の塊に見えた)。絵の無い人(みんな・12年前の人など)は型の影
  const src = typeof xmasNovelBodySrc === 'function' && who ? xmasNovelBodySrc(who) : '';
  const shape = src && !broken ? 'body' : (e.pose === 'lost' ? 'lostshape' : 'fallen');
  const c = typeof xmasNovelCastOf === 'function' ? xmasNovelCastOf(who) : null;
  const pose = (typeof XMAS_NOVEL_BODY_POSE !== 'undefined' && XMAS_NOVEL_BODY_POSE[e.sc]) || 'lie';
  const monster = !!(c && c.kind === 'monster');
  const r = ar || (monster ? 1 : 0.4);
  // 横たわる体の長さ(写真の幅の %)。横幅の大きい絵(ドラなど)は倒すと厚い塊になるので、体の厚みが写真の幅の 30% を超えないよう短くする
  const len0 = Math.min(monster ? 46 : 70, 30 / r);
  // 並べる人(社長「これはなに？」: ソラシドの頁に、あつ版の行の人まで並んでいた)。写真の人の版の行から決める。
  //   主役/相手の行は、写真の人が主役なら f_A1 をその人の側に、相手なら反対の側にする
  const row = e.rows.find((x) => x.body === who) || e.rows.find((x) => x.body === 'lead' || x.body === 'partner') || e.rows[0];
  const side = row && row.body === 'partner' ? (who === 'atsu' ? 2 : 1) : (who === 'sorashido' ? 2 : 1);
  const mates = e.pose === 'body' && row && row.mates && Array.isArray(row.mates[side]) ? row.mates[side].filter((m) => m && m !== who).slice(0, 3) : [];
  const len = mates.length ? Math.round(len0 * (mates.length === 1 ? 0.82 : 0.7)) : len0;
  const mateSrc = (m) => (typeof xmasNovelBodySrc === 'function' ? xmasNovelBodySrc(m) : '');
  // 死の場面の影の絵(2026-12-01・79-xmas-novel-sil-art.jsx)。2人を1枚に描いた絵(あつ×きゅうこ)は、並べる人を出さない
  const art = typeof xmasNovelDeathArtFor === 'function' && who ? xmasNovelDeathArtFor(who, e.sceneRows, { f_A1: side }, [who, ...mates]) : null;
  const artMates = art ? mates.map((m) => ({ m, a: xmasNovelDeathArtFor(m, e.sceneRows, { f_A1: side }, [who, ...mates]) })).filter((x) => x.a && x.a.key !== art.key) : [];
  const artImg = (a, k, st = {}) => (a.up
    ? <img key={k} className="artup" src={a.src} alt="" draggable={false} style={{ ...(a.flip ? { transform: 'translateX(-50%) scaleX(-1)' } : {}), ...st }} />
    : <span key={k} className="artlie" style={{ '--ar': a.w / a.h, '--len': st.len || 84, ...(st.left ? { left: st.left } : {}), ...(st.bottom ? { bottom: st.bottom } : {}) }}><img src={a.src} alt="" draggable={false} style={a.flip ? { transform: 'scaleX(-1)' } : undefined} /></span>);
  return (
    <span className="mh-nvd-ph" data-snow={bg.snow ? '' : undefined} data-noblood={e.noBlood ? '' : undefined} aria-hidden="true">
      <span className="bg" style={bg.img ? { backgroundImage: `url(${bg.img})`, backgroundPosition: bg.pos || 'center' } : { background: bg.grad || '#111' }} />
      {bg.tint ? <span className="tint" style={{ background: bg.tint }} /> : null}
      <span className="cold" />
      {e.pose !== 'lost' && !e.noBlood && <span className="pool" style={mates.length ? { width: '92%' } : undefined} />}
      {e.pose === 'lost' && (<>
        <span className="drag" style={{ left: '18%', width: '62%', bottom: '19%', transform: 'rotate(-4deg)' }} />
        <span className="drag" style={{ left: '24%', width: '54%', bottom: '15%', transform: 'rotate(-3deg)' }} />
      </>)}
      {art && artMates.map((x, j) => artImg(x.a, `m-${x.m}`, x.a.up ? { left: `${50 + (j % 2 === 0 ? 26 : -26)}%`, height: '48%' } : { len: 62, left: `${50 + (j % 2 === 0 ? 18 : -20)}%`, bottom: `${18 + 5 * j}%` }))}
      {art && <span className={e.pose === 'lost' ? 'lostwrap' : 'bodywrap'} data-xmas-novel-death-shape="art">{artImg(art, 'me', art.up ? (artMates.length ? { left: '40%' } : {}) : { len: art.w / art.h > 2.4 ? 90 : 78, ...(artMates.length ? { left: '40%' } : {}) })}</span>}
      {!art && shape !== 'body' && <span className={`fallen${e.pose === 'lost' ? ' lost' : ''}`} data-xmas-novel-death-shape={shape}>{typeof XmasNovelFallen === 'function' ? <XmasNovelFallen /> : null}</span>}
      {/* 並べる人: 2人とも床(血だまり)の上に横へ並べる(奥へ上げると宙に浮いて見えた)。座る人は横に */}
      {!art && shape === 'body' && mates.map((m, j) => {
        const ms = mateSrc(m);
        if (!ms) return null;
        if (pose === 'sit' || pose === 'slump') return <img key={m} className={pose} src={ms} alt="" draggable={false} style={{ left: `${50 + (j % 2 === 0 ? 26 : -26)}%`, height: '96%', bottom: '-28%' }} />;
        return (
          <span key={m} className="lie" style={{ '--len': len * 0.92, '--r': 0.4, left: `${50 + (j % 2 === 0 ? 20 : -22)}%`, bottom: `${15 + 3 * j}%` }}>
            <img src={ms} alt="" draggable={false} ref={(im) => { if (im) { const box = im.parentElement; if (box) { const W = box.clientWidth; im.style.height = `${W}px`; im.style.width = `${Math.round(W * 0.4)}px`; } } }} />
          </span>
        );
      })}
      {!art && shape === 'body' && <span className={e.pose === 'lost' ? 'lostwrap' : 'bodywrap'} data-xmas-novel-death-shape="body">{(pose === 'sit' || pose === 'slump'
        ? <img className={pose} src={src} alt="" draggable={false} onError={() => setBroken(true)} />
        : (
          <span className="lie" style={{ '--len': len, '--r': r, ...(monster ? { bottom: '2%' } : {}), ...(mates.length ? { left: '38%' } : {}) }}>{/* モンスターの絵は上下の余白が多く、倒すと床から浮くので低く置く */}
            <img src={src} alt="" draggable={false} ref={(im) => { if (im) { const box = im.parentElement; if (box) { const W = box.clientWidth; im.style.height = `${W}px`; im.style.width = `${Math.round(W * r)}px`; } } }}
              onLoad={(ev) => { const im = ev.currentTarget; if (im.naturalWidth && im.naturalHeight) setAr(im.naturalWidth / im.naturalHeight); }} onError={() => setBroken(true)} />
          </span>
        ))}</span>}
      <span className="vig" />
    </span>
  );
};
const XmasNovelDeathFace = ({ g, open }) => (
  <span className="c">
    {open && g.face.length ? g.face.map((id) => { const f = typeof xmasNovelFaceOf === 'function' ? xmasNovelFaceOf(id) : ''; return f ? <img key={id} src={f} alt="" draggable={false} /> : null; }) : <span className="q">？</span>}
    {open && <span className="x">{typeof XmasNovelMourn === 'function' ? <XmasNovelMourn rid={`d-${g.key || g.face.join('-')}`} /> : null}</span>}
  </span>
);
const XmasNovelDeaths = ({ script, save, route, inRead, onBack, onJump }) => {
  const [pick, setPick] = useState(null); // { g, i }
  useMhBackLayer(() => setPick(null), !!pick, '[data-xmas-novel-host]');
  const [seenIds, setSeenIds] = useState(null); // 前に図鑑で見た物(「新」の印と並びの順)
  useEffect(() => {
    let alive = true;
    xmasNovelDeathsSeenLoad().then((s) => {
      if (!alive) return;
      setSeenIds(s.ids);
      const add = xmasNovelDeathsOrdered(script, save, s.ids).map((e) => e.id).filter((id) => !s.ids.includes(id));
      if (add.length) xmasNovelDeathsSeenSave({ ids: [...s.ids, ...add] });
    });
    return () => { alive = false; };
  }, []);
  const groups = useMemo(() => (seenIds ? xmasNovelDeathGroups(script, xmasNovelDeathsOrdered(script, save, seenIds), save) : []), [script, save, seenIds]);
  const openAll = new Set(groups.flatMap((g) => g.list.map((e) => e.id))).size; // 両方の行に出る死も1頁と数える
  const isNew = (e) => !!seenIds && !seenIds.includes(e.id);
  const side = save && save.cur && save.cur.flags && Number.isFinite(save.cur.flags.f_A1) ? save.cur.flags.f_A1 : 1;
  const cur = pick ? pick.g.list[pick.i] : null;
  const step = (d) => { const n = pick.i + d; if (n >= 0 && n < pick.g.list.length) setPick({ g: pick.g, i: n }); };
  const where = cur ? xmasNovelDeathWhere(script, cur) : null;
  const jump = cur && cur.end && typeof xmasNovelJumpOf === 'function' ? xmasNovelJumpOf(script, save, route, { end: cur.end }, side) : null;
  const at = cur && cur.end && save && save.endAt ? save.endAt[cur.end] : null;
  const who = cur ? cur.vw : '';
  const nameOf = (e, w) => {
    if (e.n) return e.n;
    const c = typeof xmasNovelCastOf === 'function' ? xmasNovelCastOf(w || e.w) : null;
    return c ? c.name : '';
  };
  return (
    <>
      {inRead && <div className="mh-nvd-dim" onClick={onBack} />}
      <div className="mh-nvd" data-xmas-novel-deaths data-in-read={inRead ? '' : undefined} onClick={(ev) => ev.stopPropagation()}>
        <style>{XMAS_NOVEL_DEATHS_CSS}</style>
        {typeof XmasNovelSilDefs === 'function' && <XmasNovelSilDefs />}
        <div className="mh-nvd-bar">
          <div className="mh-nvd-row">
            <button type="button" className="mh-nvd-back" data-xmas-novel-deaths-back onClick={onBack}><b>‹</b>{inRead ? '読んでいた所へ' : '戻る'}</button>
            <h2 className="mh-nv-serif mh-nvd-ttl">遺された影</h2>
            <span className="mh-nvd-cnt mh-nv-serif" data-xmas-novel-deaths-count><b>{openAll}</b> 頁</span>
          </div>
          <div className="mh-nv-serif mh-nvd-sub"><span>見た死だけが、ここに綴じられる</span><span className="ln" /></div>
        </div>
        <div className="mh-nvd-body">
          {groups.map((g) => (
            <div key={g.key} className="mh-nvd-pr" data-xmas-novel-deaths-person={g.key}>
              <div className="mh-nvd-face mh-nv-serif">
                <XmasNovelDeathFace g={g} open />
                <div className="n">{g.name}</div>
              </div>
              <div className="mh-nvd-strip">
                {g.list.map((e, i) => {
                  const wv = xmasNovelDeathWhere(script, e);
                  const w = e.vw;
                  return (
                    <button type="button" key={e.id} className="mh-nvd-mini" data-xmas-novel-death={e.id} data-open="" data-who={w || undefined} data-new={isNew(e) ? '' : undefined}
                      aria-label={`${nameOf(e, w)}・${e.p}`} onClick={() => setPick({ g, i })} style={{ '--k': wv.tone }}>
                      <XmasNovelDeathPhoto e={e} who={w} />
                      <span className="tag" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {cur && (
          <div className="mh-nvd-page" data-xmas-novel-death-page={cur.id}>
            <div className="big">
              <XmasNovelDeathPhoto key={cur.id} e={cur} who={who} />
              <button type="button" className="mh-nvd-back mh-nv-serif" data-xmas-novel-death-close onClick={() => setPick(null)}><b>‹</b>{pick.g.name}の頁</button>
            </div>
            <div className="mh-nvd-paper">
              <div className="t mh-nv-serif"><b>{nameOf(cur, who) || pick.g.name}</b><span>{cur.p}</span></div>
              <div className="say mh-nv-serif">{xmasNovelWrap(`${cur.h}。`.replace(/。。$/, '。'))}</div>
              <dl>
                <dt>見た所</dt><dd>{where.text}<span className="mh-nvd-chip" style={{ '--k': where.tone }}>{where.kind}</span></dd>
                {at ? <><dt>綴じた日</dt><dd>{xmasNovelDateText(at)}</dd></> : null}
              </dl>
              {jump && (
                <div className="mh-nvd-btns">
                  <button type="button" className="mh-nvd-btn mh-nv-serif" data-xmas-novel-death-jump onClick={() => { const c = jump.cur; setPick(null); onJump && onJump(c); }}>分かれ道へ飛ぶ</button>
                </div>
              )}
              {pick.g.list.length > 1 && (
                <div className="mh-nvd-pager">
                  <button type="button" disabled={pick.i <= 0} onClick={() => step(-1)}>‹ 前の頁</button>
                  <span className="dots">{pick.g.list.map((e, i) => <i key={e.id} data-on={i === pick.i ? '' : undefined} />)}</span>
                  <button type="button" disabled={pick.i >= pick.g.list.length - 1} onClick={() => step(1)}>次の頁 ›</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
