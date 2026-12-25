// お知らせ(更新履歴)の新しい画面(2026-12-23 社長「いまのおしらせってやたらみにくい」)。印 homeRefreshOn が入の端末だけで使う。
// ・大きい知らせ = 絵つきの大きい札(新曲はジャケット・新しいモンスターは立ち絵・画面の話はその画面の絵)
// ・小さい直し = 遊びごとの石板に1行ずつ。題は data/changelog.js の題をそのまま全部出す(「…」で切らない)。押すと詳しい説明
// ・まだ開いていない物を一番上に集める。開くまで残る(閉じただけでは消えない。2026-12-25 r1223-828)。保存(mh_changelog_read_v1)は 60-app.jsx が持ち、ここは読むだけ
// ・2000件を超えるので、はじめは NEWS_STEP 件だけ描き、下まで送ったら足す
const NEWS_STEP = 30;
const NEWS_FRESH_MAX = 100; // 一番上に集める数の上限。長く開いていなかった人は、あふれた分を日付の並びの中に NEW 付きで出す
// たまった時の畳み方(2026-12-23 社長「20とか30のお知らせあってもよみづらいよね」→「大きい3つ+畳む」)。
//   この数より多いまとまり(新しいお知らせ・1日ぶん)は、大きい札を3つだけ出し、残りは遊びごとの1行に畳む。3つに入らない大きい札は、その遊びを開いた中の先頭
const NEWS_FOLD_OVER = 6;
const NEWS_TOP_MAX = 3;
// 遊びごとの絵(どれもゲームにある絵。印だけに小さく出す時も同じ絵)。[絵, 見せる位置]
const NEWS_GROUP_ART = Object.freeze({
  success: ['images/home/facility-success.webp', '50% 30%'], monster: ['images/home/facility-management.webp', '50% 30%'],
  cardBattle: ['images/home/facility-card.webp', '50% 30%'], novel: ['images/home-refresh/home/case-scene.webp', '78% 50%'],
  rhythm: ['images/home/facility-beat.webp', '40% 25%'], masu: ['images/home/facility-management.webp', '50% 30%'],
  battle: ['images/home/facility-battle.webp', '50% 40%'], items: ['images/home/facility-market.webp', '50% 50%'],
  ranking: ['images/home-refresh/home/door-records.webp', '50% 50%'], assistant: ['images/home/facility-life.webp', '50% 40%'],
  ui: ['images/home-refresh/home/settings-desk.webp', '88% 50%'], event: ['images/home-refresh/home/gift-stage.webp', '70% 50%'],
  other: ['images/home-refresh/home/success-scene.webp', '30% 40%'],
});
const newsGroupArt = (id) => NEWS_GROUP_ART[id] || NEWS_GROUP_ART.other;
// 大きい札にする知らせ: 絵が付いている物・新しい遊びや商品・助手が知らせる物。不具合の話は絵があっても1行
const newsIsBig = (entry) => !!entry && !CHANGELOG_ISSUE_TAB_TYPES.includes(entry.type)
  && (!!entry.image || (Array.isArray(entry.gallery) && entry.gallery.length > 0) || (!!entry.type && entry.type !== 'update') || !!entry.assistantNotice);
// 大きい札の絵。kind: jacket(四角いジャケット) / wide(横長の告知の絵) / stand(立ち絵) / face(助手の顔) / place(その遊びの絵)
const newsArtOf = (entry) => {
  const image = typeof entry.image === 'string' ? entry.image : '';
  const title = String(entry.title || '');
  if (image.startsWith('images/song-art/')) {
    const small = typeof RHYTHM_SONG_ART_THUMBS === 'object' && RHYTHM_SONG_ART_THUMBS ? RHYTHM_SONG_ART_THUMBS[image.split('?')[0].split('/').pop()] : '';
    return { kind: 'jacket', src: small || image };
  }
  if (changelogGroupIdOf(entry) === 'monster' && typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS) {
    const id = Object.keys(ALL_PLAYER_MONSTERS).find(k => MONSTER_THUMBS[k] && title.includes(`「${ALL_PLAYER_MONSTERS[k].name}」`));
    if (id) return { kind: 'stand', src: MONSTER_THUMBS[id] };
  }
  if (image) return { kind: 'wide', src: image, pos: typeof entry.bannerPos === 'string' && entry.bannerPos ? entry.bannerPos : '50% 35%' };
  const who = changelogGroupIdOf(entry) === 'assistant' ? ASSISTANT_LIST.find(a => a && a.name && title.includes(a.name)) : null;
  const face = who ? assistantFaceSrc(who, null) : '';
  if (face) return { kind: 'face', src: face, accent: who.accent };
  const [src, pos] = newsGroupArt(changelogGroupIdOf(entry));
  return { kind: 'place', src, pos };
};
const newsDayLabel = (day) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  if (!m) return String(day || '');
  const week = '日月火水木金土'[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()];
  return `${+m[1] === new Date().getFullYear() ? '' : `${m[1]}年 `}${+m[2]}月${+m[3]}日(${week})`;
};
// 項目の並びを「大きい札 → 遊びごとの石板」にまとめる。渡された順(日付の新しい順)は、札どうし・石板の中で保つ
const newsBlocks = (entries, prefix) => {
  const bigs = [], panels = new Map();
  entries.forEach(entry => {
    if (newsIsBig(entry)) { bigs.push({ kind: 'big', key: `${prefix}-${entry.id}`, entry }); return; }
    const id = changelogGroupIdOf(entry);
    if (!panels.has(id)) panels.set(id, { kind: 'panel', key: `${prefix}-p-${id}`, groupId: id, entries: [] });
    panels.get(id).entries.push(entry);
  });
  return [...bigs, ...panels.values()];
};
// 大きい3つの選び方: イベント → 新しいモンスター → 新曲 → 新しい遊び・ほか。同じ中では新しい順(渡された順)
const newsTopRank = (entry) => {
  const group = changelogGroupIdOf(entry);
  if (group === 'event') return 0;
  if (group === 'monster') return 1;
  return typeof entry.image === 'string' && entry.image.startsWith('images/song-art/') ? 2 : 3;
};
// いつも一番上に留めるお知らせ(data/changelog.js の newsPin:'期限'。2026-12-23 r1223-148 社長「お知らせは大型アプデが一番上に出るように直して」)。
//   期限までは、種類の順・日付・未読の数に関係なく先頭に出す。期限を過ぎたら、ほかと同じ並びへ戻る
const newsPinned = (entry, nowMs) => { const until = Date.parse((entry && entry.newsPin) || ''); return Number.isFinite(until) && nowMs < until; };
const newsPinFirst = (entries, pins) => (pins && pins.size ? [...entries.filter(e => pins.has(e.id)), ...entries.filter(e => !pins.has(e.id))] : entries);
const newsFolded = (entries, prefix, pins) => {
  const top = entries.filter(newsIsBig).map((entry, i) => ({ entry, i, rank: pins && pins.has(entry.id) ? -1 : newsTopRank(entry) })).sort((a, b) => a.rank - b.rank || a.i - b.i).slice(0, NEWS_TOP_MAX).map(x => x.entry);
  const picked = new Set(top.map(e => e.id)), panels = new Map();
  entries.forEach(entry => {
    if (picked.has(entry.id)) return;
    const id = changelogGroupIdOf(entry);
    if (!panels.has(id)) panels.set(id, { key: `${prefix}-f-${id}`, groupId: id, bigs: [], entries: [], count: 0 });
    const panel = panels.get(id); panel.count += 1; (newsIsBig(entry) ? panel.bigs : panel.entries).push(entry);
  });
  return { top, panels: [...panels.values()] };
};
// 細かい直し(data/changelog.js の minor:true)は、件数に数えず、そのまとまりの1番下の1行だけにする(2026-12-23 社長「細かい直しは1日1行にまとめる」)
const newsPlan = (list, prefix, pins) => {
  const entries = newsPinFirst(list.filter(e => !changelogIsMinor(e)), pins), minors = list.filter(changelogIsMinor);
  return { ...newsMainPlan(entries, prefix, pins), minors, minorKey: `${prefix}-minor` };
};
const newsMainPlan = (entries, prefix, pins) => (entries.length > NEWS_FOLD_OVER ? { fold: newsFolded(entries, prefix, pins) } : { blocks: newsBlocks(entries, prefix) });
const newsText = (text, max) => (typeof text === 'string' && typeof XmasNovelWrap === 'function' ? <XmasNovelWrap text={text} max={max}/> : text);
// 大きい札の題: 縦のスマホでは絵の横に12字ほどしか入らないので、折らずにまとめる字数を11字までにする(長い曲名のうしろで「を」だけが落ちない)
const newsTitleText = (title) => newsText(title, typeof window !== 'undefined' && window.innerWidth < 480 ? 11 : undefined);
const newsHideBroken = (e) => { e.currentTarget.style.display = 'none'; };

const NEWS_CSS = `
.mhn .mhn-h{display:flex;align-items:baseline;gap:8px;margin:14px 0 8px;font-size:13px;line-height:1.3;font-weight:900;color:#ffd96a}
.mhn .mhn-h::after{content:"";flex:1;align-self:center;height:1px;background:#e0ad4566}
.mhn .mhn-h.is-fresh{margin-top:12px;font-size:16px;color:#ffe9a0}
.mhn .mhn-h small{font-size:11px;color:#cdd8cb}
.mhn-hd{display:flex;flex-wrap:wrap;align-items:center;column-gap:8px}.mhn-hd>.mhn-h.is-fresh{flex:1 0 auto;margin:0;line-height:44px}
.mhn button{color:inherit;text-align:left}
.mhn-hd>.mhn-all{flex:none;display:flex;align-items:center;min-height:44px;margin-left:auto}.mhn-all>span{padding:0 10px;border:1px solid #e0ad45aa;border-radius:999px;background:#1a2a23;color:#ffe9a0;box-shadow:0 2px 0 #0a0d0c;font-size:11px;line-height:28px;font-weight:900;white-space:nowrap}.mhn-all:active>span{transform:translateY(2px);box-shadow:none}
.mhn-fold{position:relative}.mhn-fold>.mhn-new{position:absolute;left:4px;top:4px;box-shadow:0 1px 3px #000a}
.mhn-new{flex:none;display:inline-block;padding:1px 6px;border-radius:8px;background:#c8281e;color:#fff;font-size:10px;line-height:1.5;font-weight:900;font-style:normal}
/* 大きい札 */
.mhn-big{position:relative;margin:0 0 12px;border:3px solid transparent;border-radius:14px;background:${rfStone('#3a5a4e', 30, 0)};box-shadow:0 0 0 1px #0a0d0c,0 4px 0 1px #3b2a12;overflow:hidden}
.mhn-big>button{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:8px}
.mhn-big>button:active,.mhn-row>button:active{filter:brightness(.86)}
.mhn-pic{position:relative;flex:none;display:block;box-sizing:border-box;width:116px;height:116px;border-radius:8px;overflow:hidden;background:#0b1512;box-shadow:0 0 0 1px #0a0d0c}
.mhn-pic>img{display:block;width:100%;height:100%;object-fit:cover}
.mhn-pic.is-stand{overflow:visible;background:url("images/home-refresh/ui/disc.webp") 50% 50%/100% no-repeat;box-shadow:none}
.mhn-pic.is-stand>img{object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 2px 2px #000a)}
.mhn-pic.is-face{border-radius:50%;background:#24423a;box-shadow:0 0 0 2px #fff,0 0 0 6px var(--fc,#e0ad45),0 4px 0 6px var(--fd,#5a3d16)}
.mhn-words{flex:1;min-width:0;display:block}
.mhn-words>b{display:block;margin-top:4px;font-size:15px;line-height:1.35;font-weight:900;color:#fff6dc;word-break:auto-phrase;overflow-wrap:anywhere;text-shadow:0 1px 2px #000c}
.mhn-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:11px;line-height:1.4;font-weight:900;color:#ffd96a}
.mhn-meta>span{color:#dfe8dc;font-weight:700}
.mhn-big.is-wide>button{display:block;padding:0}
.mhn-big.is-wide .mhn-pic{width:100%;height:auto;aspect-ratio:2/1;max-height:min(190px,34vh);border-radius:0;box-shadow:0 1px 0 #0a0d0c}

/* 押せる印: 1行の題と同じ、下向きの山(開いたら上向き) */
.mhn-words{position:relative;padding-right:17px}
.mhn-words>i{position:absolute;right:3px;top:50%;width:9px;height:9px;border:solid #ffd96a;border-width:0 2px 2px 0;transform:translateY(-7px) rotate(45deg)}
.mhn-big.is-open .mhn-words>i{transform:translateY(-2px) rotate(225deg)}
.mhn-big.is-wide .mhn-words{padding:8px 34px 10px 12px}.mhn-big.is-wide .mhn-words>i{right:15px}
.mhn-big.is-wide.is-open .mhn-pic{display:none}/* 開いた説明の頭に同じ絵(押すと大きくなる方)が出る */
/* 遊びごとの石板 */
.mhn-panel{margin:0 0 12px;border:2px solid transparent;border-radius:12px;background:linear-gradient(#16251f,#101b17) padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 3px 5px #0007;overflow:hidden}
.mhn-panel>header{display:flex;align-items:center;height:34px;background:#24423a;border-bottom:1px solid #e0ad4566}
.mhn-panel>header img{flex:none;display:block;width:76px;height:34px;object-fit:cover}
.mhn-panel>header b{margin-left:10px;font-size:13px;line-height:1.3;font-weight:900;color:#ffe9a0;text-shadow:0 1px 1px #000}
.mhn-row+.mhn-row{border-top:1px solid #ffffff1c}
.mhn-row>button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:8px 10px 8px 12px}
.mhn-words>b,.mhn-row>button>b{word-break:keep-all!important}
.mhn-words>b [data-nv-keep],.mhn-row>button>b [data-nv-keep]{display:inline-block;max-width:100%;white-space:normal!important}
.mhn-row>button>b{flex:1;min-width:0;font-size:13px;line-height:1.45;font-weight:700;color:#f3ecd8;word-break:auto-phrase;overflow-wrap:anywhere}
.mhn-row>button>i{flex:none;width:8px;height:8px;margin:0 2px;border:solid #e0ad45;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.mhn-row.is-open>button>i{transform:translateY(2px) rotate(225deg)}
.mhn-row.is-open{background:#1f3129}.mhn-row.is-open>button>b{font-weight:900;color:#fff6dc}
/* 畳んだ遊びの行(押すと中の題が並ぶ) */
.mhn-folds{display:grid;gap:8px;margin:0 0 12px}
.mhn-folds .mhn-panel{margin:0}
.mhn-fold{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 12px 0 0;background:#24423a}
.mhn-fold:active{filter:brightness(.86)}
.mhn-fold img{flex:none;display:block;width:76px;height:44px;object-fit:cover}
.mhn-fold b{flex:1;min-width:0;font-size:13px;line-height:1.3;font-weight:900;color:#ffe9a0;text-shadow:0 1px 1px #000}
.mhn-fold small{flex:none;font-size:13px;font-weight:900;color:#fff6dc;font-variant-numeric:tabular-nums}
.mhn-fold>i{flex:none;width:8px;height:8px;margin:0 2px;border:solid #e0ad45;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.mhn-panel.is-unfold .mhn-fold{border-bottom:1px solid #e0ad4566}.mhn-panel.is-unfold .mhn-fold>i{transform:translateY(2px) rotate(225deg)}
.mhn-in{padding:10px 8px 0}
.mhn-minor{margin:0 0 12px}.mhn-minor .mhn-fold{padding-left:12px;background:#16251f}.mhn-minor .mhn-fold b{color:#cdd8cb;font-weight:700}.mhn-minor .mhn-fold small{color:#cdd8cb}
/* 大きい3つ: 1画面に3つと、下の行の頭まで入る高さ。遊びを開いた中の札も同じ */
:is(.mhn-top,.mhn-in) .mhn-big:not(.is-open){margin-bottom:9px}
:is(.mhn-top,.mhn-in) .mhn-big:not(.is-open)>button{display:flex;gap:10px;padding:6px}
:is(.mhn-top,.mhn-in) .mhn-big:not(.is-open) .mhn-pic{width:76px;height:76px;aspect-ratio:auto}
:is(.mhn-top,.mhn-in) .mhn-big.is-wide:not(.is-open) .mhn-pic{width:124px;border-radius:8px}
:is(.mhn-top,.mhn-in) .mhn-big.is-wide:not(.is-open) .mhn-words{padding:0 22px 0 0}:is(.mhn-top,.mhn-in) .mhn-big.is-wide:not(.is-open) .mhn-words>i{right:3px}
:is(.mhn-top,.mhn-in) .mhn-big:not(.is-open) .mhn-words>b{margin-top:2px;line-height:1.3}
/* 下の段: 閉じるは真ん中のまま、送った時だけ右に「上へ」(一覧の題や絵に重ねない) */
.mhn-foot{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;margin:10px 12px 12px}
.mhn-foot>.mh-dialog-close.mh-dialog-close{position:static;margin:0;min-width:0}.mhn-foot>[data-mh-back].mh-dialog-close{min-width:160px}
.mhn-foot>.mhn-up.mhn-up{grid-column:3;white-space:nowrap;justify-self:end;min-width:0;width:auto;min-height:44px;padding:0 12px;font-size:13px}
.mhn-foot>[data-mh-back]{grid-column:2;grid-row:1}.mhn-foot>.mhn-up{grid-row:1}
@media(orientation:landscape){.mhn-foot{display:flex;grid-column:1;grid-row:4;align-self:end;gap:6px;margin:0 10px 10px}.mhn-foot>[data-mh-back].mh-dialog-close{flex:1;min-width:0;width:auto;padding-inline:4px}.mhn-foot>.mhn-up.mhn-up{flex:none;padding:0 8px}}
/* 小さい横(高さ360未満)は、左の列だけで窓がいっぱいになり、共通メニューが窓の外へ出る。出さずに「閉じる」で戻る */
@media(orientation:landscape) and (max-height:359px){.mh-title-dialog--changelog>.mh-notice-shared-nav.mh-notice-shared-nav{display:none}}
/* 詳しい説明 */
.mhn-detail{padding:2px 12px 12px}
.mhn-big>.mhn-detail{padding-top:10px;background:#101b17}
.mhn-detail>time{display:block;margin-bottom:4px;font-size:11px;color:#a9b8ad}
.mh-title-dialog--changelog .mhn .mhn-detail p{margin:4px 0;font-size:13px;line-height:1.65;color:#e6ecdf}
.mh-title-dialog--changelog .mhn .mhn-detail p.is-sub{margin:12px 0 2px;font-weight:900;color:#ffd96a}
.mhn-detail img{display:block;width:100%;max-height:min(44vh,360px);margin:8px 0;object-fit:contain;border-radius:8px;background:#0008;cursor:zoom-in}
.mhn-detail figure{margin:12px 0 0}.mhn-detail figcaption{font-size:13px;font-weight:900;color:#ffd96a}
.mhn-act{display:flex;gap:8px;margin-top:12px}
.mhn-act>*{flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 8px;border:2px solid transparent;border-radius:12px;font-size:13px;font-weight:900;text-decoration:none;color:#fff6dc!important;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #3b2a12}
.mhn-act>*:active{transform:translateY(2px);box-shadow:0 0 0 1px #0a0d0c}
/* 「NEW」のタブ。NEW と「読んだ」は同じ幅にして、変わっても字が動かないようにする */
.mhn-next{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;margin-top:10px;border:2px solid transparent;border-radius:12px;background:${rfStone('#e0ad45', 150, 40)};box-shadow:0 0 0 1px #0a0d0c,0 4px 0 1px #5a3d16;font-size:16px;font-weight:900;color:#2a1a05!important}
.mhn-next:active{transform:translateY(4px);box-shadow:0 0 0 1px #0a0d0c}.mhn-next>small{font-size:11px;font-weight:900}
.mh-title-dialog--changelog .mhn .mhn-detail p.mhn-last{margin:12px 0 0;text-align:center;font-weight:900;color:#ffe9a0}
.mhn-in.mhn-news{padding:8px 0 0}
.mhn-news :is(.mhn-new,.mhn-done){box-sizing:border-box;width:44px;padding-inline:0;text-align:center}.mhn-done{flex:none;display:inline-block;padding:1px 0;border-radius:8px;font-size:10px;line-height:1.5;font-weight:900;font-style:normal;background:#2b3a33;color:#b7c4ba}
.mhn-news u{flex:none;text-decoration:none;color:#ffd96a}.mhn-news .mhn-meta{gap:2px 8px}
.mhn-news .mhn-big:is(.is-small,.is-read:not(.is-open)){background:linear-gradient(#1b2d26,#13201b) padding-box,${RF_IRON}}.mhn-news .mhn-big.is-small{border-width:2px}
.mhn-in.mhn-news .mhn-big.mhn-big>button{gap:10px;padding:6px}.mhn-in.mhn-news .mhn-big.is-wide.is-open>button{padding:8px 6px 8px 12px}
.mhn-in.mhn-news .mhn-big.mhn-big .mhn-pic{width:76px;height:76px}.mhn-in.mhn-news .mhn-big.is-wide:not(.is-open) .mhn-pic{width:112px}.mhn-in.mhn-news .mhn-big.is-small.is-small .mhn-pic{width:52px;height:52px}
.mhn-in.mhn-news .mhn-big.mhn-big .mhn-words{padding:0 22px 0 0}.mhn-in.mhn-news .mhn-big.mhn-big .mhn-words>i{right:3px}
.mhn-in.mhn-news .mhn-big.mhn-big .mhn-words>b{margin-top:2px;font-size:15px;line-height:1.35}.mhn-in.mhn-news .mhn-big.is-small.is-small .mhn-words>b{font-size:13px;line-height:1.45}
.mhn-news .mhn-big.is-read:not(.is-open) .mhn-pic{opacity:.45}.mhn-news .mhn-big.is-read:not(.is-open) .mhn-words>:is(b,.mhn-meta),.mhn-news .mhn-big.is-read:not(.is-open) :is(u,.mhn-note){color:#a9b8ad}
@media(max-width:359px){.mhn-news .mhn-note{display:none}.mhn-in.mhn-news .mhn-big.is-wide:not(.is-open) .mhn-pic{width:100px}.mhn-in.mhn-news .mhn-big.mhn-big .mhn-words>b{font-size:13px}}
.mh-changelog-tabs.mh-changelog-tabs.has-new{grid-template-columns:minmax(0,.8fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.15fr)}
/* 横は左の列が低いので、4つのタブを2つずつ2段にする。数は角に付ける */
@media(orientation:landscape){.mh-changelog-tabs.mh-changelog-tabs.has-new{grid-template-columns:minmax(0,.88fr) minmax(0,1.12fr);gap:10px 6px;margin-inline:8px}.has-new.mh-changelog-tabs.mh-changelog-tabs button{position:relative;padding:0 2px}.has-new.mh-changelog-tabs.mh-changelog-tabs .mh-unread-badge{position:absolute;right:-4px;top:-8px}.has-new.mh-changelog-tabs.mh-changelog-tabs .active .mh-unread-badge{top:-11px}}
/* 狭い縦と、99件を超えた時(「99+」が字の横に入らない)も、数は角に付ける */
@media(max-width:389px){.has-new.mh-changelog-tabs.mh-changelog-tabs button{position:relative}.has-new.mh-changelog-tabs.mh-changelog-tabs .mh-unread-badge{position:absolute;top:-8px;right:-4px}.has-new.mh-changelog-tabs.mh-changelog-tabs .active .mh-unread-badge{top:-11px}}
.has-many.mh-changelog-tabs.mh-changelog-tabs button{position:relative}.has-many.mh-changelog-tabs.mh-changelog-tabs .mh-unread-badge{position:absolute;top:-8px;right:-4px}.has-many.mh-changelog-tabs.mh-changelog-tabs .active .mh-unread-badge{top:-11px}
.mhn-end{margin:14px 0 6px;text-align:center;font-size:11px;color:#a9b8ad}
/* 見出しの帯に掲示板の絵をのせる(絵だけの帯をなくし、知らせが見える所を広げる) */
.mh-dialog-head.mhn-head{position:relative;overflow:hidden}
.mhn-head>svg{position:absolute;right:6px;bottom:0;width:78px;height:44px}
@media(orientation:landscape){.mhn-head>svg{display:none}}
@media(max-width:359px){.mhn-hd>.mhn-h>small{display:none}.mhn-all>span{padding:0 8px}:is(.mhn-top,.mhn-in) .mhn-big:not(.is-open) .mhn-pic{width:64px;height:64px}:is(.mhn-top,.mhn-in) .mhn-big.is-wide:not(.is-open) .mhn-pic{width:104px}:is(.mhn-top,.mhn-in) .mhn-big:not(.is-open) .mhn-words>b{font-size:13px}.mhn-foot>[data-mh-back].mh-dialog-close{min-width:128px}.mhn-foot>.mhn-up.mhn-up{padding:0 8px}.mhn-pic{width:92px;height:92px}.mhn-big>button{gap:10px}.mhn-words>b{font-size:13px;line-height:1.45}.mhn-big.is-wide .mhn-words>b{font-size:16px}}
/* 横は、大きい札を2列に並べる(横長の告知の絵は1段を使い、絵を左に置く) */
@media(orientation:landscape) and (min-width:760px){.mhn-bigs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:dense;gap:0 12px}.mhn-bigs>:is(.is-open,.is-wide,:only-child){grid-column:1/-1}.mhn-bigs>:not(.is-open,.is-wide,:only-child) .mhn-words>b{font-size:13px}.mhn-pic{width:96px;height:96px}.mhn-big.is-wide>button{display:flex;padding:0}.mhn-big.is-wide .mhn-pic{width:48%;height:auto}.mhn-big.is-wide .mhn-words{padding:8px 34px 8px 0}
/* 横の大きい3つは、絵を上にして横に並べる。畳んだ行は2列 */
.mhn-top .mhn-bigs{grid-template-columns:repeat(3,minmax(0,1fr));gap:0 8px}.mhn-top .mhn-bigs>.is-wide:not(.is-open){grid-column:auto}
.mhn-top .mhn-big:not(.is-open)>button{flex-direction:column;align-items:stretch;gap:4px}.mhn-top .mhn-big.mhn-big:not(.is-open) .mhn-pic{width:100%;height:84px}.mhn-top .mhn-big:not(.is-open) .mhn-pic.is-stand{background-size:auto 100%}
.mhn-top .mhn-big:not(.is-open) .mhn-words.mhn-words{flex:none;padding:0 20px 4px 4px}.mhn-top .mhn-big:not(.is-open) .mhn-words>b{font-size:13px}
.mhn-folds{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:dense}.mhn-folds>:is(.is-unfold,:only-child){grid-column:1/-1}
.mhn-fold{gap:7px;padding-right:8px}.mhn-fold img{width:48px}.mhn-fold b{white-space:nowrap;letter-spacing:-.03em}.mhn-in .mhn-big:not(.is-open) .mhn-words>b{font-size:13px}}
`;

// 見出しの帯の絵(広場の掲示板とドラ)。掲示板の素材には以前の顔と手が含まれるので板だけ使い、顔は実装の正本だけを重ねる
const NewsBoardArt = () => (
  <svg data-home-refresh-notice-art viewBox="0 0 428 262" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
    <defs>
      <clipPath id="mh-notice-board-only"><path d="M125 0H428V315H199V75H125Z"/></clipPath>
      <clipPath id="mh-notice-board-post"><rect x="350" y="72" width="43" height="240"/></clipPath>
    </defs>
    <g transform="translate(-190 0)" clipPath="url(#mh-notice-board-post)"><image href="images/home-refresh/ui/notices-stand.webp" width="428" height="315"/></g>
    <image href="images/home-refresh/ui/notices-stand.webp" width="428" height="315" clipPath="url(#mh-notice-board-only)"/>
    <image href={ASSISTANT_ENTRY_ART.draFace} x="12" y="87" width="162" height="162"/>
  </svg>
);

const NewsDetail = ({ entry, onZoom, onHelp, onFold, next = null }) => {
  const help = helpLocateTopic(entry.helpId);
  const link = changelogSafeLink(entry.link), items = changelogItemsOf(entry);
  return (
    <div className="mhn-detail" data-changelog-detail>
      <time>{entry.date}</time>
      {typeof entry.image === 'string' && entry.image && <img data-changelog-image src={entry.image} alt={`${entry.title}のお知らせ`} onError={newsHideBroken} onClick={() => onZoom(entry.image)} loading="lazy" decoding="async"/>}
      {typeof entry.video === 'string' && entry.video && <figure data-changelog-video><figcaption>予告動画</figcaption><ChangelogVideo src={entry.video} poster={typeof entry.videoPoster === 'string' ? entry.videoPoster : undefined}/></figure>}
      {!items && <LateTextNote kind="changelog"/>}
      {(items || []).map((x, i) => (changelogItemHeading(x)
        ? <p key={i} className="is-sub" data-changelog-subhead>{newsText(changelogItemHeading(x))}</p>
        : <p key={i}>・{newsText(x)}</p>))}
      {(Array.isArray(entry.gallery) ? entry.gallery : []).filter(g => g && typeof g.image === 'string' && g.image).map((g, i) => (
        <figure key={`g${i}`} data-changelog-gallery>{g.caption && <figcaption>{newsText(g.caption)}</figcaption>}
          <img src={g.image} alt={g.caption || `${entry.title}の見本`} onError={newsHideBroken} onClick={() => onZoom(g.image)} loading="lazy" decoding="async"/></figure>))}
      <div className="mhn-act">
        <button type="button" data-changelog-fold-bottom onClick={onFold}>たたむ</button>
        {help && <button type="button" data-changelog-help-link data-help-id={help.topicId} onClick={() => onHelp(help)}>ヘルプを見る</button>}
        {link && <a data-changelog-link href={link} target="_blank" rel="noopener noreferrer">{(entry.link && entry.link.label) || '詳しく見る'} ↗</a>}
      </div>
      {next && (next.go ? <button type="button" className="mhn-next" data-news-next onClick={next.go}>次の NEW ▶<small>あと{next.left}件</small></button> : <p className="mhn-last" data-news-last>NEW はこれで全部です</p>)}
    </div>
  );
};

// from: 「NEW」のタブの札だけ。{ tab:どのタブの物か, note:遊びの名前か残り時間, small:小さい直し }。開いた物は「読んだ」に変わる
const NewsBigCard = ({ entry, open, isNew, event = null, from = null, onToggle, detail }) => {
  const art = newsArtOf(entry);
  return (
    <div className={`mhn-big is-${art.kind}${open ? ' is-open' : ''}${from && from.small ? ' is-small' : ''}${from && !isNew ? ' is-read' : ''}`} {...(from ? { 'data-news-item': isNew ? 'new' : 'read' } : { 'data-news-big': art.kind })} data-news-id={entry.id} data-changelog-open={open ? '1' : '0'}
      {...(event ? { 'data-changelog-pinned': '', 'data-changelog-event-new': isNew ? '1' : '0' } : {})}>
      <button type="button" data-changelog-toggle aria-expanded={open} onClick={onToggle}>
        <span className={`mhn-pic is-${art.kind}`} style={art.accent ? { '--fc': art.accent, '--fd': assistantFaceShade(art.accent) } : undefined}><img src={art.src} alt="" aria-hidden="true" onError={newsHideBroken} loading="lazy" decoding="async" style={art.pos ? { objectPosition: art.pos } : undefined}/></span>
        <span className="mhn-words">
          <span className="mhn-meta">{isNew ? <em className="mhn-new" data-changelog-event-new-mark={event ? '' : undefined}>NEW</em> : from && <em className="mhn-done">読んだ</em>}
            {from ? <><u data-news-from={from.tab}>{NEWS_TAB_LABELS[from.tab]}</u><span className="mhn-note">{from.note}</span></> : event ? <>{event.badge}{event.remain && <span data-changelog-event-remain>{event.remain}</span>}</> : changelogGroupInfo(changelogGroupIdOf(entry)).label}</span>
          <b>{from && from.small ? newsText(entry.title) : newsTitleText(event || (from && from.tab === 'event') ? changelogEventListTitle(entry) : entry.title)}</b>
          {event && event.period && <span className="mhn-meta" data-changelog-event-period><span>{event.period}</span></span>}
          <i aria-hidden="true"/>
        </span>
      </button>
      {open && detail}
    </div>
  );
};

const NEWS_TAB_LABELS = Object.freeze({ update: '更新情報', event: 'イベント', issue: '不具合情報' });
// 「全部読んだことにする」の確かめの窓
const NewsReadAllAsk = ({ text, onClose, onYes }) => (
  <ModalSheet title="全部読んだことにしますか？" zIndex={MODAL_Z.confirm} onClose={onClose} dataProps={{ 'data-news-read-all-ask': '' }}
    footer={<><ModalSheetButton back onClick={onClose}>キャンセル</ModalSheetButton><ModalSheetButton kind="go" data-news-read-all-yes onClick={() => { onClose(); onYes && onYes(); }}>はい</ModalSheetButton></>}>
    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>{newsText(text)}</p></ModalSheet>
);

// 「NEW」のタブ(2026-12-26 r1223-864 社長「全部NEWを見るのと探すのがたいへん」→「NEW のタブに集める」)。
// ・ids = お知らせを開いた時にまだ開いていなかった物(3つのタブの合計)。閉じるまで顔ぶれも並びも変えない。開いた物は「読んだ」の見た目で同じ所に残る
// ・畳まずに新しい順で1件ずつ並べる(留める物だけ先頭)。押した札が画面の上で動かないよう、開け閉めのたびに送りの位置を合わせる
const NewsNewBoard = ({ ids, unreadIds, eventCards, clock, openId, onOpen, onReadAll, onSeen, onZoom, onHelp, listRef }) => {
  const [limit, setLimit] = useState(NEWS_STEP);
  const [askAll, setAskAll] = useState(false);
  const endRef = useRef(null), holdRef = useRef(null);
  const entries = useMemo(() => { const now = Date.now(), set = new Set(ids), list = CHANGELOG_ENTRIES.filter(e => set.has(e.id)); return newsPinFirst(list, new Set(list.filter(e => newsPinned(e, now)).map(e => e.id))); }, [ids]);
  const unread = useMemo(() => new Set(Object.values(unreadIds).flat()), [unreadIds]);
  const events = useMemo(() => new Set(eventCards.map(e => e.id)), [eventCards]);
  const left = entries.filter(e => unread.has(e.id)).length;
  const more = entries.length > limit;
  useEffect(() => {
    const el = endRef.current;
    if (!more || !el) return undefined;
    if (typeof IntersectionObserver !== 'function') { setLimit(entries.length); return undefined; }
    const io = new IntersectionObserver(hits => { if (hits.some(h => h.isIntersecting)) setLimit(n => n + NEWS_STEP); }, { root: listRef.current, rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [more, limit, entries.length]);
  // 開け閉めで上の説明がたたまれても、holdRef の札の頭を決めた高さに置く
  React.useLayoutEffect(() => {
    const hold = holdRef.current, list = listRef.current; holdRef.current = null;
    const el = hold && list && [...list.querySelectorAll('[data-news-id]')].find(e => e.dataset.newsId === hold.id);
    if (el) list.scrollTop += el.getBoundingClientRect().top - list.getBoundingClientRect().top - hold.top;
  }, [openId]);
  const topOf = (el) => el.closest('[data-news-id]').getBoundingClientRect().top - listRef.current.getBoundingClientRect().top;
  const toggle = (e, id) => { holdRef.current = { id, top: topOf(e.currentTarget) }; if (openId !== id) onSeen(id); onOpen(openId === id ? null : id); };
  const fold = (e) => { holdRef.current = { id: openId, top: Math.max(8, topOf(e.currentTarget)) }; onOpen(null); };
  // いま開いている物の次。下に無ければ、上で飛ばした物へ戻る
  const at = entries.findIndex(e => e.id === openId);
  const next = at < 0 ? null : [...entries.slice(at + 1), ...entries.slice(0, at)].find(e => unread.has(e.id)) || null;
  const goNext = () => { const i = entries.indexOf(next); if (i >= limit) setLimit(i + NEWS_STEP); holdRef.current = { id: next.id, top: 8 }; onSeen(next.id); onOpen(next.id); };
  return (
    <div className="mhn" data-news-board="new">
      <div className="mhn-hd is-new"><h4 className="mhn-h is-fresh" data-news-left={left}>{left ? `あと ${left}件` : '全部読みました'}</h4>
        {onReadAll && left > 0 && <button type="button" className="mhn-all" data-news-read-all onClick={() => setAskAll(true)}><span>全部読んだことにする</span></button>}</div>
      {askAll && <NewsReadAllAsk text="更新情報・イベント・不具合情報の「NEW」が全部消えます。" onClose={() => setAskAll(false)} onYes={onReadAll}/>}
      <div className="mhn-in mhn-news">{entries.slice(0, limit).map(entry => {
        const open = openId === entry.id, tab = events.has(entry.id) ? 'event' : CHANGELOG_TAB_OF_ID.get(entry.id) || 'update';
        return <NewsBigCard key={entry.id} entry={entry} open={open} isNew={unread.has(entry.id)} onToggle={(e) => toggle(e, entry.id)}
          from={{ tab, small: !newsIsBig(entry), note: tab === 'event' ? changelogEventRemainLabel(entry, clock) : changelogGroupInfo(changelogGroupIdOf(entry)).label }}
          detail={open ? <NewsDetail entry={entry} onZoom={onZoom} onHelp={onHelp} onFold={fold} next={{ left, go: next ? goNext : null }}/> : null}/>;
      })}</div>
      {more ? <div ref={endRef} data-news-more style={{ height: 1 }}/> : <div className="mhn-end" data-changelog-end>ここまでです</div>}
    </div>
  );
};

// tab: 'update' | 'event' | 'issue' / unreadIds: そのタブの未読(新しい順) / eventUnreadIds: まだ開いていないイベントの札
const NewsBoard = ({ tab, unreadIds, minorUnreadIds, eventUnreadIds, eventCards, clock, openId, onOpen, onReadAll, onEventSeen, onSeen, onZoom, onHelp, listRef }) => {
  const [limit, setLimit] = useState(NEWS_STEP);
  const endRef = useRef(null);
  const [askAll, setAskAll] = useState(false); // 「全部読んだことにする」の確かめの窓
  // 「新しいお知らせ」に集める物は、このタブを開いた時の未読で決める。1件開いて既読になっても、開いた物が下の日付の所へ動かない
  const [freshIds] = useState(() => unreadIds || []);
  const [freshMinorIds] = useState(() => minorUnreadIds || []);
  const all = useMemo(() => (tab === 'event' ? [] : changelogEntriesOfTab(tab)), [tab]);
  const pinned = useMemo(() => { const now = Date.now(); return all.filter(e => newsPinned(e, now)); }, [all]);
  const pinIds = useMemo(() => new Set(pinned.map(e => e.id)), [pinned]);
  // 留める物がどれも未読なら「新しいお知らせ」の大きい3つに入れる。読んだあとは、その上に別のまとまりで出し続ける(どちらでも二重には出さない)
  const pinApart = useMemo(() => { const ids = new Set(freshIds); return pinned.length > 0 && !pinned.every(e => ids.has(e.id)); }, [pinned, freshIds]);
  const unread = useMemo(() => new Set([...(unreadIds || []), ...(eventUnreadIds || [])]), [unreadIds, eventUnreadIds]);
  // 前に見た時より新しい物(イベントの札は「イベント」タブが受け持つので、ここへは集めない)
  const fresh = useMemo(() => { const ids = new Set(freshIds); return newsPinFirst(all.filter(e => ids.has(e.id) && !(pinApart && pinIds.has(e.id))), pinIds).slice(0, NEWS_FRESH_MAX); }, [all, freshIds, pinApart, pinIds]);
  // 新しいお知らせがある時だけ、まだ見ていない細かい直しも1行で添える(無ければ、その日の所に出るだけ)
  const freshMinors = useMemo(() => { const ids = new Set(fresh.length ? freshMinorIds : []); return all.filter(e => ids.has(e.id)).slice(0, NEWS_FRESH_MAX); }, [all, fresh, freshMinorIds]);
  const rest = useMemo(() => { const ids = new Set([...fresh, ...freshMinors].map(e => e.id)); return all.filter(e => !ids.has(e.id) && !(pinApart && pinIds.has(e.id))); }, [all, fresh, freshMinors, pinApart, pinIds]);
  // 日ごとのまとまり。畳んだ行の件数が途中で増えないように、1日は分けずに出す
  const days = useMemo(() => {
    const list = [];
    rest.forEach(entry => { const day = String(entry.date || '').slice(0, 10); const last = list[list.length - 1]; if (last && last.day === day) last.entries.push(entry); else list.push({ day, entries: [entry] }); });
    return list;
  }, [rest]);
  const shown = useMemo(() => {
    const list = []; let n = 0;
    for (const d of days) { if (n >= limit) break; n += d.entries.length; list.push({ day: d.day, plan: newsPlan(d.entries, d.day) }); }
    return list;
  }, [days, limit]);
  const [unfolded, setUnfolded] = useState(() => new Set());
  const flip = (key, entries) => {
    const closing = unfolded.has(key);
    setUnfolded(prev => { const next = new Set(prev); if (closing) next.delete(key); else next.add(key); return next; });
    if (closing && entries.some(e => e.id === openId)) onOpen(null); // 中で開いていた説明も閉じる
  };
  const freshAll = freshIds.filter(id => !(pinApart && pinIds.has(id))).length;
  const freshPlan = useMemo(() => newsPlan([...fresh, ...freshMinors], 'fresh', pinIds), [fresh, freshMinors, pinIds]);
  const more = shown.length < days.length;
  // 終わりが近づいたら続きを足す
  useEffect(() => {
    const el = endRef.current;
    if (!more || !el) return undefined;
    if (typeof IntersectionObserver !== 'function') { setLimit(all.length); return undefined; }
    const io = new IntersectionObserver(hits => { if (hits.some(h => h.isIntersecting)) setLimit(n => n + NEWS_STEP); }, { root: listRef.current, rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [more, limit, all.length, tab]);
  const toggle = (id) => { if (openId !== id && tab !== 'event' && onSeen) onSeen(id); onOpen(openId === id ? null : id); };
  // 長い説明をたたんだら、その札の頭が見える所へ一覧だけを送る(外側の画面は動かさない)
  const fold = (e) => {
    const box = e.currentTarget.closest('[data-news-id]'); onOpen(null);
    requestAnimationFrame(() => { try { const list = listRef.current; const top = box.getBoundingClientRect().top - list.getBoundingClientRect().top; if (top < 0) list.scrollTop += top - 8; } catch (_) { /* 送れなくても、たたむのは済んでいる */ } });
  };
  const detailOf = (entry) => <NewsDetail entry={entry} onZoom={onZoom} onHelp={onHelp} onFold={fold}/>;
  // まだ開いていない物には、どこに並んでいても「NEW」を付ける(2026-12-24 r1223-179 社長「どれから未読かわからなくなってる」)
  const drawPlan = (plan) => {
    const isNew = (entry) => !changelogIsMinor(entry) && unread.has(entry.id);
    const cards = (entries) => <div className="mhn-bigs">{entries.map(entry => <NewsBigCard key={entry.id} entry={entry} open={openId === entry.id} isNew={isNew(entry)} onToggle={() => toggle(entry.id)} detail={openId === entry.id ? detailOf(entry) : null}/>)}</div>;
    const rows = (entries) => entries.map(entry => { const open = openId === entry.id; return (
      <div key={entry.id} className={`mhn-row${open ? ' is-open' : ''}`} data-news-id={entry.id} data-news-row data-changelog-open={open ? '1' : '0'}>
        <button type="button" data-changelog-toggle aria-expanded={open} onClick={() => toggle(entry.id)}>
          {isNew(entry) && <em className="mhn-new">NEW</em>}<b>{newsText(entry.title)}</b><i aria-hidden="true"/></button>
        {open && detailOf(entry)}
      </div>); });
    const art = (id) => { const [src, pos] = newsGroupArt(id); return <img src={src} alt="" aria-hidden="true" onError={newsHideBroken} loading="lazy" decoding="async" style={{ objectPosition: pos }}/>; };
    const minorOn = unfolded.has(plan.minorKey);
    const minorRow = plan.minors.length > 0 && <section className={`mhn-panel mhn-minor${minorOn ? ' is-unfold' : ''}`} data-news-minor={plan.minors.length}>
      <button type="button" className="mhn-fold" data-news-fold={plan.minorKey} data-news-count="0" aria-expanded={minorOn} onClick={() => flip(plan.minorKey, plan.minors)}><b>細かい直し</b><small>{plan.minors.length}件</small><i aria-hidden="true"/></button>
      {minorOn && rows(plan.minors)}</section>;
    if (plan.fold) {
      const { top, panels } = plan.fold;
      return <>
        {top.length > 0 && <div className="mhn-top" data-news-top={top.length}>{cards(top)}</div>}
        <div className="mhn-folds">{panels.map(p => { const on = unfolded.has(p.key); const all = [...p.bigs, ...p.entries]; return (
          <section key={p.key} className={`mhn-panel${on ? ' is-unfold' : ''}`} data-changelog-group={p.groupId}>
            <button type="button" className="mhn-fold" data-news-fold={p.key} data-news-count={p.count} aria-expanded={on} onClick={() => flip(p.key, all)}>
              {art(p.groupId)}<b>{changelogGroupInfo(p.groupId).label}</b>{all.some(isNew) && <em className="mhn-new">NEW</em>}<small>{p.count}件</small><i aria-hidden="true"/></button>
            {on && p.bigs.length > 0 && <div className="mhn-in">{cards(p.bigs)}</div>}
            {on && rows(p.entries)}
          </section>); })}</div>
        {minorRow}
      </>;
    }
    const bigs = plan.blocks.filter(b => b.kind === 'big').map(b => b.entry);
    return <>
      {bigs.length > 0 && cards(bigs)}
      {plan.blocks.filter(b => b.kind === 'panel').map(p => (
        <section key={p.key} className="mhn-panel" data-changelog-group={p.groupId}><header>{art(p.groupId)}<b>{changelogGroupInfo(p.groupId).label}</b></header>{rows(p.entries)}</section>))}
      {minorRow}
    </>;
  };
  if (tab === 'event') {
    if (!eventCards.length) return <p className="mh-changelog-empty" data-changelog-event-empty>いま開催中・開催予定のイベントはありません。</p>;
    const news = new Set(eventUnreadIds || []);
    return <div className="mhn" data-news-board="event"><div style={{ height: 12 }}/><div className="mhn-bigs">{eventCards.map(entry => <NewsBigCard key={entry.id} entry={entry} open={openId === entry.id} isNew={news.has(entry.id)}
      event={{ badge: changelogEventUpcoming(entry, clock) ? '開催予定' : '開催中', remain: changelogEventRemainLabel(entry, clock), period: changelogEventPeriodLabel(entry) }}
      onToggle={() => { if (openId !== entry.id) onEventSeen(entry.id); toggle(entry.id); }} detail={openId === entry.id ? detailOf(entry) : null}/>)}</div></div>;
  }
  return (
    <div className="mhn" data-news-board={tab}>
      {pinApart && <section data-news-pin={pinned.length}><h4 className="mhn-h is-fresh">注目のお知らせ</h4>{drawPlan({ fold: { top: pinned, panels: [] }, minors: [] })}</section>}
      {fresh.length > 0 && <section data-news-fresh={fresh.length}><div className="mhn-hd"><h4 className="mhn-h is-fresh">新しいお知らせ<small>{freshAll > fresh.length ? `新しい方から${fresh.length}件` : `${fresh.length}件`}</small></h4>
        {onReadAll && <button type="button" className="mhn-all" data-news-read-all onClick={() => setAskAll(true)}><span>全部読んだことにする</span></button>}</div>{drawPlan(freshPlan)}</section>}
      {askAll && <NewsReadAllAsk text="イベントと不具合情報の「NEW」も消えます。" onClose={() => setAskAll(false)} onYes={onReadAll}/>}
      {shown.map(d => <section key={d.day}><h4 className="mhn-h" data-changelog-day={d.day}>{newsDayLabel(d.day)}</h4>{drawPlan(d.plan)}</section>)}
      {more ? <div ref={endRef} data-news-more style={{ height: 1 }}/> : <div className="mhn-end" data-changelog-end>ここまでです</div>}
    </div>
  );
};
