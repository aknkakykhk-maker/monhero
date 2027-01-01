// お知らせ(更新履歴)の新しい画面(2026-12-23 社長「いまのおしらせってやたらみにくい」)。印 homeRefreshOn が入の端末だけで使う。
// ・同じ遊びのお知らせは、何件あっても札1枚(NEWS_PLAYS)。札を開くと、大きい知らせ(新曲はジャケット・新しいモンスターは立ち絵) → 更新の題 → 直した所 → 前の更新
// ・NEW は、中の題を1件ずつ押すまで残る(札を開いただけ・閉じただけでは消えない。2026-12-25 r1223-828・12/27 r1226-185)。保存(mh_changelog_read_v1)は 60-app.jsx が持ち、ここは読むだけ
// ・2000件を超えるので、札は開くまで中を描かず、「前の更新」は NEWS_STEP 件ずつ足す
const NEWS_STEP = 30;
const NEWS_FIX_INLINE = 2; // 直した所がこの件数までなら、たたまずに並べる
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
// ===== 遊びごとに1枚(2026-12-27 r1226-181 社長「更新の数がとんでもなくて見る気失せちゃうから…もっとまとめたほうが良さそう」「2にならずに1のままとか？ただ中身は増えてる」) =====
// まだ見ていない更新が何件来ても、同じ遊びなら札は1枚。NEW の数・赤い丸の数は、件数でなく札の枚数で数える(newsCardKeys を全部の入口が使う)。
//   1件で1枚の物は2つだけ: 開催中・開催予定のイベントの札と、期限まで一番上に留める大型アップデート(newsPin)
// 遊びは、まとまり(CHANGELOG_GROUPS)をさらに寄せた9つ+イベント。データは書き換えない
const NEWS_PLAYS = Object.freeze([
  { id: 'rhythm', label: 'モンヒロビート', groups: ['rhythm'] }, { id: 'battle', label: 'モンヒロバトル', groups: ['battle', 'ranking'] },
  { id: 'success', label: 'モンヒロサクセス', groups: ['success'] }, { id: 'cardBattle', label: 'MFバトルカード', groups: ['cardBattle'] },
  { id: 'novel', label: 'モンヒロ事件簿', groups: ['novel'] }, { id: 'assistant', label: '助手・フレンド', groups: ['assistant'] },
  { id: 'masu', label: 'モンスター・育成', groups: ['monster', 'masu'] }, { id: 'items', label: 'アイテム・マーケット', groups: ['items'] },
  { id: 'event', label: 'イベント', groups: ['event'] }, { id: 'ui', label: '画面・そのほか', groups: ['ui', 'other'] },
]);
const NEWS_PLAY_OF_GROUP = Object.freeze(Object.fromEntries(NEWS_PLAYS.flatMap(play => play.groups.map(id => [id, play.id]))));
const newsPlayInfo = (id) => NEWS_PLAYS.find(play => play.id === id) || NEWS_PLAYS[NEWS_PLAYS.length - 1];
// 「その他」と書かれた項目は、題に遊びの名前があればそちらへ入れる
const newsPlayOf = (entry) => {
  const group = changelogGroupIdOf(entry), title = String((entry && entry.title) || '');
  if (group === 'other' || group === 'ui') return /事件簿/.test(title) ? 'novel' : /フレンド/.test(title) ? 'assistant' : 'ui';
  return NEWS_PLAY_OF_GROUP[group] || 'ui';
};
// いつも一番上に留めるお知らせ(data/changelog.js の newsPin:'期限'。2026-12-23 r1223-148 社長「お知らせは大型アプデが一番上に出るように直して」)。
//   期限までは、種類の順・日付・未読の数に関係なく先頭に出す。期限を過ぎたら、ほかと同じ並びへ戻る
const newsPinned = (entry, nowMs) => { const until = Date.parse((entry && entry.newsPin) || ''); return Number.isFinite(until) && nowMs < until; };
let _newsEntryById = null;
const newsEntryById = (id) => { if (!_newsEntryById) _newsEntryById = new Map(CHANGELOG_ENTRIES.map(entry => [entry.id, entry])); return _newsEntryById.get(id); };
// まだ見ていない項目の印の並び → 札の印の並び(重なりなし)。'e:'=1件で1枚 / 'p:'=遊びの1枚。eventIds=イベントの札になっている項目
const newsCardKeyOf = (entry, eventIds, nowMs) => (eventIds.has(entry.id) || newsPinned(entry, nowMs) ? `e:${entry.id}` : `p:${newsPlayOf(entry)}`);
const newsCardKeys = (ids, eventIds, nowMs = Date.now()) => Array.from(new Set(ids.map(newsEntryById).filter(Boolean).map(entry => newsCardKeyOf(entry, eventIds, nowMs))));
// 札の並び: 留める物 → イベント → 大きい知らせのある遊び → ほか。同じ中は新しい順(渡された順)
//   戻り値 [{ key, entry }(1件で1枚) か { key, playId, bigs, rows, fixes }(遊び)]
// その札の中の題。画面に並ぶ順
const newsCardEntries = (card) => (card.entry ? [card.entry] : [...card.bigs, ...card.rows, ...card.fixes]);
const newsCards = (entries, eventIds, nowMs = Date.now()) => {
  const cards = new Map();
  entries.forEach(entry => {
    const key = newsCardKeyOf(entry, eventIds, nowMs);
    if (key.startsWith('e:')) { cards.set(key, { key, entry, rank: newsPinned(entry, nowMs) ? 0 : 1 }); return; }
    if (!cards.has(key)) cards.set(key, { key, playId: key.slice(2), bigs: [], rows: [], fixes: [], rank: 3 });
    const card = cards.get(key);
    if (newsIsBig(entry)) { card.bigs.push(entry); card.rank = 2; } else (entry.type === 'fix' ? card.fixes : card.rows).push(entry);
  });
  return [...cards.values()].map((card, i) => ({ card, i })).sort((a, b) => a.card.rank - b.card.rank || a.i - b.i).map(x => x.card);
};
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
.mhn-row+.mhn-row{border-top:1px solid #ffffff1c}
.mhn-row>button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:8px 10px 8px 12px}
.mhn-words>b,.mhn-row>button>b{word-break:keep-all!important}
.mhn-words>b [data-nv-keep],.mhn-row>button>b [data-nv-keep]{display:inline-block;max-width:100%;white-space:normal!important}
.mhn-row>button>b{flex:1;min-width:0;font-size:13px;line-height:1.45;font-weight:700;color:#f3ecd8;word-break:auto-phrase;overflow-wrap:anywhere}
.mhn-row>button>i{flex:none;width:8px;height:8px;margin:0 2px;border:solid #e0ad45;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.mhn-row.is-open>button>i{transform:translateY(2px) rotate(225deg)}
.mhn-row.is-open{background:#1f3129}.mhn-row.is-open>button>b{font-weight:900;color:#fff6dc}
.mhn-fold{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 12px 0 0;background:#24423a}
.mhn-fold:active{filter:brightness(.86)}
.mhn-fold b{flex:1;min-width:0;font-size:13px;line-height:1.3;font-weight:900;color:#ffe9a0;text-shadow:0 1px 1px #000}
.mhn-fold small{flex:none;font-size:13px;font-weight:900;color:#fff6dc;font-variant-numeric:tabular-nums}
.mhn-fold>i{flex:none;width:8px;height:8px;margin:0 2px;border:solid #e0ad45;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.mhn-panel.is-unfold .mhn-fold{border-bottom:1px solid #e0ad4566}.mhn-panel.is-unfold .mhn-fold>i{transform:translateY(2px) rotate(225deg)}
.mhn-in{padding:10px 8px 0}
.mhn-in .mhn-big:not(.is-open){margin-bottom:9px}
.mhn-in .mhn-big:not(.is-open)>button{display:flex;gap:10px;padding:6px}
.mhn-in .mhn-big:not(.is-open) .mhn-pic{width:76px;height:76px;aspect-ratio:auto}
.mhn-in .mhn-big.is-wide:not(.is-open) .mhn-pic{width:124px;border-radius:8px}
.mhn-in .mhn-big.is-wide:not(.is-open) .mhn-words{padding:0 22px 0 0}.mhn-in .mhn-big.is-wide:not(.is-open) .mhn-words>i{right:3px}
.mhn-in .mhn-big:not(.is-open) .mhn-words>b{margin-top:2px;line-height:1.3}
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
/* 狭い縦も、数は角に付ける */
@media(max-width:389px){.has-new.mh-changelog-tabs.mh-changelog-tabs button{position:relative}.has-new.mh-changelog-tabs.mh-changelog-tabs .mh-unread-badge{position:absolute;top:-8px;right:-4px}.has-new.mh-changelog-tabs.mh-changelog-tabs .active .mh-unread-badge{top:-11px}}
/* 遊びの札(r1226-181): 閉じた札は、どれも同じ高さ。題は2行まで */
.mhn-plays{display:grid;gap:8px;margin:0 0 12px}.mhn-plays .mhn-panel{margin:0}.mhn-plays .mhn-big.mhn-big{margin:0}
.mhn-playhead{display:flex;align-items:center;gap:10px;width:100%;padding:6px;background:#24423a}.mhn-playhead:active{filter:brightness(.86)}
.mhn-playhead .mhn-pic{width:64px;height:64px}.mhn-playhead .mhn-pic.is-face{width:52px;height:52px;margin:6px}
.mhn-playhead .mhn-words{padding-right:22px}.mhn-play.is-unfold .mhn-playhead .mhn-words>i{transform:translateY(-2px) rotate(225deg)}
.mhn-news .mhn-name>:is(.mhn-new,.mhn-done){width:36px}.mhn-name{display:flex;align-items:center;gap:5px;line-height:1.4}.mhn-name>strong{flex:1;min-width:0;font-size:16px;letter-spacing:-.02em;font-weight:900;color:#ffe9a0;white-space:nowrap;text-shadow:0 1px 1px #000}.mhn-name>small{flex:none;font-size:11px;font-weight:700;color:#cdd8cb;font-variant-numeric:tabular-nums}
/* 古いお知らせの札は年も付き、「2026/12/31」の長さになる。名前か日付のどちらかを切らず、
   2つが並ばないときだけ日付を次の行の右に置く。NEW の件数や「見た」の印はこれまで通り。 */
.mhn-name.has-date{flex-wrap:wrap;row-gap:0}
.mhn-name.has-date>strong{flex:1 0 auto;max-width:100%;white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
.mhn-name.has-date>small{margin-left:auto}
.mhn-lead{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;min-height:37px;margin-top:2px;font-size:13px;line-height:1.4;font-weight:700;color:#f3ecd8;word-break:auto-phrase;overflow-wrap:anywhere}
.mhn-play:is(.is-past,.is-read) .mhn-playhead{background:#16251f}.mhn-play.is-read:not(.is-unfold) .mhn-playhead .mhn-pic{opacity:.5}
.mhn-play.is-unfold{background:linear-gradient(#16251f,#101b17) padding-box,linear-gradient(#e0ad45,#8a6424) border-box}.mhn-play.is-unfold .mhn-playhead{border-bottom:1px solid #e0ad4566}.mhn-play.is-unfold .mhn-playhead .mhn-pic{width:44px;height:44px;margin:0}
.mhn-body>.mhn-in{padding:8px 8px 0}.mhn-body .mhn-in .mhn-big.mhn-big{margin-bottom:8px}.mhn-body>.mhn-act{margin:0;padding:12px 8px 10px;border-top:1px solid #ffffff1c}
.mhn-row:has(>button>.mhn-done):not(.is-open)>button>b,.mhn-play .mhn-big:has(.mhn-done):not(.is-open) .mhn-words>b{color:#a9b8ad}.mhn-play .mhn-big:has(.mhn-done):not(.is-open) .mhn-pic{opacity:.5}
.mhn-news .mhn-row>button>:is(.mhn-new,.mhn-done),.mhn-news .mhn-fold>:is(.mhn-new,.mhn-done){width:36px}.mhn-act>.is-go{background:${rfStone('#e0ad45', 150, 40)};color:#2a1a05!important}
.mhn-sub{border-top:1px solid #ffffff1c}.mhn-sub .mhn-fold{gap:8px;padding-left:12px;background:#1b2d26}.mhn-sub .mhn-fold b{color:#cdd8cb}.mhn-sub .mhn-fold small{font-size:11px;color:#cdd8cb}.mhn-panel.is-unfold .mhn-sub .mhn-fold[aria-expanded=false]>i{transform:translateY(-2px) rotate(45deg)}.mhn-panel.is-unfold .mhn-sub .mhn-fold[aria-expanded=false]{border-bottom:0}
.mhn-day{margin:0;padding:10px 12px 4px;font-size:11px;font-weight:900;color:#ffd96a}.mhn-play .mhn-in .mhn-day+.mhn-in{padding:4px 8px 0}.mhn-body :is(.mhn-sub,div)>div>.mhn-in{padding:4px 8px 0}
.mhn-more{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;border-top:1px solid #ffffff1c;font-size:13px;font-weight:900;color:#ffe9a0!important}
@media(max-width:389px){.mhn-name>strong{font-size:13px}}
@media(orientation:landscape) and (min-width:760px){.mhn-plays{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:dense}.mhn-plays>:is(.is-unfold,:only-child),.mhn-plays>:has(>.is-open){grid-column:1/-1}.mhn-name>strong{font-size:13px;letter-spacing:-.04em}}
/* 幅がせまい所(縦の小さい画面・横の2列)は、NEW を絵の角に付けて、名前と件数の幅を空ける */
@media(max-width:359px),(orientation:landscape) and (min-width:760px){.mhn-name>strong{letter-spacing:-.04em}.mhn-play:not(.is-unfold) .mhn-playhead{position:relative;gap:6px}.mhn-play:not(.is-unfold) .mhn-playhead .mhn-words{padding-right:17px}.mhn-play:not(.is-unfold) .mhn-name{gap:4px}.mhn-play:not(.is-unfold) .mhn-playhead .mhn-pic{width:44px;height:56px}.mhn-play:not(.is-unfold) .mhn-playhead .mhn-pic.is-face{width:38px;height:38px;margin:9px 3px}.mhn-play:not(.is-unfold) .mhn-words{position:static}
.mhn-play:not(.is-unfold) .mhn-name>:is(.mhn-new,.mhn-done){position:absolute;left:2px;top:2px;width:36px;box-shadow:0 1px 3px #000a}.mhn-play:not(.is-unfold) .mhn-lead{min-height:31px;font-size:11px}.mhn-play:not(.is-unfold) .mhn-words>i{right:9px}}
/* 見出しの帯に掲示板の絵をのせる(絵だけの帯をなくし、知らせが見える所を広げる) */
.mh-dialog-head.mhn-head{position:relative;overflow:hidden}
.mhn-head>svg{position:absolute;right:6px;bottom:0;width:78px;height:44px}
@media(orientation:landscape){.mhn-head>svg{display:none}}
@media(max-width:359px){.mhn-hd>.mhn-h>small{display:none}.mhn-all>span{padding:0 8px}.mhn-in .mhn-big:not(.is-open) .mhn-pic{width:64px;height:64px}.mhn-in .mhn-big.is-wide:not(.is-open) .mhn-pic{width:104px}.mhn-in .mhn-big:not(.is-open) .mhn-words>b{font-size:13px}.mhn-foot>[data-mh-back].mh-dialog-close{min-width:128px}.mhn-foot>.mhn-up.mhn-up{padding:0 8px}.mhn-pic{width:92px;height:92px}.mhn-big>button{gap:10px}.mhn-words>b{font-size:13px;line-height:1.45}.mhn-big.is-wide .mhn-words>b{font-size:16px}}
/* 横は、大きい札を2列に並べる(横長の告知の絵は1段を使い、絵を左に置く) */
@media(orientation:landscape) and (min-width:760px){.mhn-bigs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:dense;gap:0 12px}.mhn-bigs>:is(.is-open,.is-wide,:only-child){grid-column:1/-1}.mhn-bigs>:not(.is-open,.is-wide,:only-child) .mhn-words>b{font-size:13px}.mhn-pic{width:96px;height:96px}.mhn-big.is-wide>button{display:flex;padding:0}.mhn-big.is-wide .mhn-pic{width:48%;height:auto}.mhn-big.is-wide .mhn-words{padding:8px 34px 8px 0}
.mhn-in .mhn-big:not(.is-open) .mhn-words>b{font-size:13px}}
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

const NewsDetail = ({ entry, onZoom, onHelp, onFold, next }) => {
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
      {next ? <button type="button" className="mhn-next" data-news-next onClick={next}>次の NEW ▶</button> : next === null && <p className="mhn-last" data-news-last>NEW はこれで全部です</p>}
    </div>
  );
};

// from: 「NEW」のタブの札だけ。{ tab:どのタブの物か, note:遊びの名前か残り時間, small:小さい直し }。開いた物は「読んだ」に変わる
const NewsBigCard = ({ entry, open, isNew, event = null, from = null, plain = false, mark = null, onToggle, detail }) => {
  const art = newsArtOf(entry);
  return (
    <div className={`mhn-big is-${art.kind}${open ? ' is-open' : ''}${plain ? ' is-small' : ''}${from && from.read && !isNew ? ' is-read' : ''}`} {...(from && from.read ? { 'data-news-item': isNew ? 'new' : 'read' } : { 'data-news-big': art.kind })} data-news-id={entry.id} data-changelog-open={open ? '1' : '0'}
      {...(event ? { 'data-changelog-pinned': '', 'data-changelog-event-new': isNew ? '1' : '0' } : {})}>
      <button type="button" data-changelog-toggle aria-expanded={open} onClick={onToggle}>
        <span className={`mhn-pic is-${art.kind}`} style={art.accent ? { '--fc': art.accent, '--fd': assistantFaceShade(art.accent) } : undefined}><img src={art.src} alt="" aria-hidden="true" onError={newsHideBroken} loading="lazy" decoding="async" style={art.pos ? { objectPosition: art.pos } : undefined}/></span>
        <span className="mhn-words">
          {plain && mark}
          {!plain && <span className="mhn-meta">{isNew ? <em className="mhn-new" data-changelog-event-new-mark={event ? '' : undefined}>NEW</em> : from && from.read && <em className="mhn-done">見た</em>}
            {from ? <><u data-news-from={from.tab}>{NEWS_TAB_LABELS[from.tab]}</u><span className="mhn-note">{from.note}</span></> : event ? <>{event.badge}{event.remain && <span data-changelog-event-remain>{event.remain}</span>}</> : null}</span>}
          <b>{newsTitleText(event || (from && from.tab === 'event') ? changelogEventListTitle(entry) : entry.title)}</b>
          {event && event.period && <span className="mhn-meta" data-changelog-event-period><span>{event.period}</span></span>}
          <i aria-hidden="true"/>
        </span>
      </button>
      {open && detail}
    </div>
  );
};

const NEWS_TAB_LABELS = Object.freeze({ update: '更新情報', event: 'イベント', issue: '不具合情報' });
// 「全部見たことにする」の確かめの窓
const NewsReadAllAsk = ({ text, onClose, onYes }) => (
  <ModalSheet title="全部見たことにしますか？" zIndex={MODAL_Z.confirm} onClose={onClose} dataProps={{ 'data-news-read-all-ask': '' }}
    footer={<><ModalSheetButton back onClick={onClose}>キャンセル</ModalSheetButton><ModalSheetButton kind="go" data-news-read-all-yes onClick={() => { onClose(); onYes && onYes(); }}>はい</ModalSheetButton></>}>
    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>{newsText(text)}</p></ModalSheet>
);

// 題ごとの印。まだ押していない題は「NEW」、押した題は「見た」(2026-12-27 r1226-185 社長「中の題を全部押すまで消えない」)
const NewsMark = ({ isNew }) => (isNew ? <em className="mhn-new" data-news-mark="new">NEW</em> : <em className="mhn-done" data-news-mark="read">見た</em>);
// 1行の題(押すと下に説明)
const NewsRow = ({ entry, open, mark = null, onToggle, detail }) => (
  <div className={`mhn-row${open ? ' is-open' : ''}`} data-news-id={entry.id} data-news-row data-changelog-open={open ? '1' : '0'}>
    <button type="button" data-changelog-toggle aria-expanded={open} onClick={onToggle}>{mark}<b>{newsText(entry.title)}</b><i aria-hidden="true"/></button>
    {open && detail}
  </div>
);
// 年は、300日より前の物にだけ付ける。年が変わっただけの12月の日付に付けると、横の画面で題に重なる(2027-01-01)
const newsShortDay = (date) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date || '')); return m ? `${Math.abs(Date.now() - Date.parse(`${m[0]}T00:00:00+09:00`)) < 300 * 864e5 ? '' : `${m[1]}/`}${+m[2]}/${+m[3]}` : ''; };

// 遊びの1枚。fresh=まだ見ていなかった物(newsCards の1つ・無ければ null) / past=前の更新(新しい順)
//   件数は、中のまだ押していない題の数。0になったら NEW も件数も消える(札を開いただけでは消えない)
//   開いた中は「大きい知らせ → 更新の題 → 直した所 ○件 → 前の更新」。直した所しか無い時と、2件までの時は、はじめから並べる
const NewsPlayCard = ({ playId, fresh, past, unread, open, onToggle, openId, fixOn, onFix, itemProps, next }) => {
  const [pastOn, setPastOn] = useState(false), [limit, setLimit] = useState(NEWS_STEP);
  const inside = fresh ? newsCardEntries(fresh) : [], left = inside.filter(e => unread.has(e.id)), isNew = left.length > 0;
  const lead = left[0] || inside[0] || past[0];
  const art = lead && fresh && newsIsBig(lead) ? newsArtOf(lead) : null;
  const [src, pos] = art ? [art.src, art.pos] : newsGroupArt(newsPlayInfo(playId).groups[0]);
  const small = (entry, marked) => <NewsBigCard key={entry.id} entry={entry} isNew={false} plain mark={marked || unread.has(entry.id) ? <span className="mhn-meta"><NewsMark isNew={unread.has(entry.id)}/></span> : null} {...itemProps(entry, marked ? fresh : null)}/>;
  const rows = (list, marked) => list.map(entry => <NewsRow key={entry.id} entry={entry} mark={marked || unread.has(entry.id) ? <NewsMark isNew={unread.has(entry.id)}/> : null} {...itemProps(entry, marked ? fresh : null)}/>);
  const days = [];
  if (open && (pastOn || !fresh)) past.slice(0, limit).forEach(entry => { const day = String(entry.date || '').slice(0, 10), last = days[days.length - 1]; if (last && last.day === day) last.entries.push(entry); else days.push({ day, entries: [entry] }); });
  const fixLeft = fresh ? fresh.fixes.filter(e => unread.has(e.id)).length : 0;
  const reading = open && !!openId && [...inside, ...past].some(e => e.id === openId); // 説明の下に「たたむ」がある間は、こちらの「たたむ」を出さない
  const onlyFix = !!fresh && !fresh.bigs.length && !fresh.rows.length;
  const history = <>{days.map(d => { const bigs = d.entries.filter(newsIsBig), rest = d.entries.filter(e => !newsIsBig(e)); return <div key={d.day}><h5 className="mhn-day" data-changelog-day={d.day}>{newsDayLabel(d.day)}</h5>
    {bigs.length > 0 && <div className="mhn-in">{bigs.map(e => small(e, false))}</div>}{rows(rest, false)}</div>; })}
    {past.length > limit && <button type="button" className="mhn-more" data-news-more onClick={() => setLimit(n => n + NEWS_STEP)}>もっと見る</button>}</>;
  return (
    <section className={`mhn-panel mhn-play${open ? ' is-unfold' : ''}${fresh && !isNew ? ' is-read' : ''}${fresh ? '' : ' is-past'}`} data-news-play={playId} data-news-key={`p:${playId}`} data-news-item={fresh ? (isNew ? 'new' : 'read') : undefined} data-news-count={left.length}>
      <button type="button" className="mhn-playhead" data-news-fold={playId} aria-expanded={open} onClick={onToggle}>
        <span className={`mhn-pic is-${art ? art.kind : 'place'}`} style={art && art.accent ? { '--fc': art.accent, '--fd': assistantFaceShade(art.accent) } : undefined}><img src={src} alt="" aria-hidden="true" onError={newsHideBroken} loading="lazy" decoding="async" style={pos ? { objectPosition: pos } : undefined}/></span>
        <span className="mhn-words">
          <span className={`mhn-name${!fresh && !isNew ? ' has-date' : ''}`}>{isNew ? <em className="mhn-new">NEW</em> : fresh && <em className="mhn-done">見た</em>}<strong>{newsPlayInfo(playId).label}</strong>{(isNew || !fresh) && <small>{isNew ? `${left.length}件` : newsShortDay(lead && lead.date)}</small>}</span>
          {!open && <span className="mhn-lead">{lead ? newsText(lead.title) : ''}</span>}
          <i aria-hidden="true"/>
        </span>
      </button>
      {open && <div className="mhn-body">
        {fresh ? <>
          {fresh.bigs.length > 0 && <div className="mhn-in">{fresh.bigs.map(e => small(e, true))}</div>}
          {rows(fresh.rows, true)}
          {onlyFix || fresh.fixes.length <= NEWS_FIX_INLINE ? rows(fresh.fixes, true) : <div className="mhn-sub" data-news-fixes={fresh.fixes.length}><button type="button" className="mhn-fold" data-news-fold={`fix:${playId}`} aria-expanded={fixOn} onClick={onFix}><NewsMark isNew={fixLeft > 0}/><b>直した所</b>{fixLeft > 0 && <small>{fixLeft}件</small>}<i aria-hidden="true"/></button>{fixOn && rows(fresh.fixes, true)}</div>}
          {past.length > 0 && <div className="mhn-sub is-past" data-news-past><button type="button" className="mhn-fold" data-news-fold={`past:${playId}`} aria-expanded={pastOn} onClick={() => setPastOn(v => !v)}><b>前の更新</b><i aria-hidden="true"/></button>{pastOn && history}</div>}
        </> : history}
        {(!reading || next) && <div className="mhn-act">{!reading && <button type="button" data-news-play-close onClick={onToggle}>たたむ</button>}{next && <button type="button" className="is-go" data-news-next onClick={next}>次の NEW ▶</button>}</div>}
      </div>}
    </section>
  );
};

// 「NEW」「更新情報」「不具合情報」のタブ。どれも遊びごとの札を並べる(2026-12-27 r1226-181)。
// ・tab='new' は、お知らせを開いた時にまだ見ていなかった物(3つのタブの合計)だけ。ほかの2つは、そのタブの物の全部で、まだ見ていない遊びが上
// ・見た事にするのは、押した題の1件だけ。札を開いただけでは変えない。見た物は、タブを替えるか閉じるまで同じ所に残る
// ・細かい直し(minor)は NEW に数えないので「前の更新」に入る
// ・openedAt=お知らせを開いた時刻。留める期限・イベントの終わりは、外の数(60-app.jsx)と同じこの時刻で見る
// ・押した札が画面の上で動かないよう、開け閉めのたびに送りの位置を合わせる
const NewsPlaysBoard = ({ tab, openedAt, ids, unreadIds, eventCards, clock, openId, onOpen, onReadAll, onSeen, onZoom, onHelp, listRef }) => {
  const [askAll, setAskAll] = useState(false);
  const [openKeys, setOpenKeys] = useState(() => new Set()); // ひらいている遊びの札(いくつでも)
  const [fixOpen, setFixOpen] = useState(() => new Set()); // 「直した所」をひらいている札
  const holdRef = useRef(null);
  const isNewTab = tab === 'new';
  const events = useMemo(() => new Set(eventCards.map(e => e.id)), [eventCards]);
  const [freshIds] = useState(() => new Set(isNewTab ? ids : unreadIds[tab] || []));
  const [firstEvents] = useState(() => new Set(events));
  const { cards, pins, past } = useMemo(() => {
    const now = openedAt, all = isNewTab ? CHANGELOG_ENTRIES : changelogEntriesOfTab(tab);
    const fresh = all.filter(e => freshIds.has(e.id)), taken = freshIds;
    const byPlay = new Map();
    all.forEach(e => { if (taken.has(e.id) || newsPinned(e, now) || (isNewTab && firstEvents.has(e.id))) return; /* 開催中のイベントは、更新情報の「イベント」の札でも読める(開けばイベントの既読になる) */ const id = newsPlayOf(e); if (!byPlay.has(id)) byPlay.set(id, []); byPlay.get(id).push(e); });
    return { cards: newsCards(fresh, firstEvents, now), pins: isNewTab ? [] : all.filter(e => newsPinned(e, now) && !taken.has(e.id)), past: byPlay };
  }, [tab, isNewTab, freshIds, firstEvents, openedAt]);
  const unread = useMemo(() => new Set(Object.values(unreadIds).flat()), [unreadIds]);
  const cardNew = (card) => newsCardEntries(card).some(e => unread.has(e.id));
  const left = cards.filter(cardNew).length;
  React.useLayoutEffect(() => {
    const hold = holdRef.current, list = listRef.current; holdRef.current = null;
    const el = hold && list && [...list.querySelectorAll(hold.sel)].find(e => e.dataset[hold.data] === hold.id);
    if (el) list.scrollTop += el.getBoundingClientRect().top - list.getBoundingClientRect().top - hold.top;
  }, [openId, openKeys]);
  const hold = (el, sel, data, minTop = null) => { const box = el.closest(sel), top = box.getBoundingClientRect().top - listRef.current.getBoundingClientRect().top; holdRef.current = { sel, data, id: box.dataset[data], top: minTop === null ? top : Math.max(minTop, top) }; };
  const setCard = (key, on) => setOpenKeys(prev => { const next = new Set(prev); if (on) next.add(key); else next.delete(key); return next; });
  const flip = (e, key) => { const on = openKeys.has(key), box = e.currentTarget.closest('[data-news-key]'); hold(e.currentTarget, '[data-news-key]', 'newsKey', on ? 8 : null); if (on && box.querySelector('[data-changelog-open="1"]')) onOpen(null); setCard(key, !on); };
  const toggle = (e, id) => { hold(e.currentTarget, '[data-news-id]', 'newsId'); if (openId !== id) onSeen(id); onOpen(openId === id ? null : id); };
  const fold = (e) => { hold(e.currentTarget, '[data-news-id]', 'newsId', 8); onOpen(null); };
  // 次のまだ見ていない札。下に無ければ、上で飛ばした札へ戻る
  const nextOf = (key) => { const at = cards.findIndex(c => c.key === key), card = [...cards.slice(at + 1), ...cards.slice(0, Math.max(0, at))].find(cardNew); return card ? () => { holdRef.current = { sel: '[data-news-key]', data: 'newsKey', id: card.key, top: 8 }; if (card.entry) onSeen(card.entry.id); onOpen(card.entry ? card.entry.id : null); setOpenKeys(prev => { const next = new Set(prev); next.delete(key); if (!card.entry) next.add(card.key); return next; }); } : null; };
  // 説明の下の「次の NEW ▶」: 同じ札の中の、次のまだ押していない題。無ければ次の札
  const nextIn = (card, id) => {
    const list = newsCardEntries(card), at = list.findIndex(e => e.id === id), entry = [...list.slice(at + 1), ...list.slice(0, at)].find(e => unread.has(e.id));
    if (!entry) return nextOf(card.key);
    return () => { holdRef.current = { sel: '[data-news-id]', data: 'newsId', id: entry.id, top: 8 }; if (card.fixes.includes(entry)) setFixOpen(prev => new Set(prev).add(card.key)); onSeen(entry.id); onOpen(entry.id); };
  };
  const itemProps = (entry, card) => { const open = openId === entry.id; return { open, onToggle: (e) => toggle(e, entry.id), detail: open ? <NewsDetail entry={entry} onZoom={onZoom} onHelp={onHelp} onFold={fold} next={card ? nextIn(card, entry.id) : undefined}/> : null }; };
  const flipFix = (key) => { onOpen(null); setFixOpen(prev => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next; }); };
  const single = (entry, key, fresh) => { const event = events.has(entry.id), open = openId === entry.id, next = open && fresh ? nextOf(key) : undefined; return (
    <div key={key} data-news-key={key}><NewsBigCard entry={entry} open={open} isNew={unread.has(entry.id)} onToggle={(e) => toggle(e, entry.id)}
      from={{ tab: event ? 'event' : CHANGELOG_TAB_OF_ID.get(entry.id) || 'update', note: event ? changelogEventRemainLabel(entry, clock) : '注目', read: fresh }}
      detail={open ? <NewsDetail entry={entry} onZoom={onZoom} onHelp={onHelp} onFold={fold} next={next}/> : null}/></div>); };
  const play = (id, card) => { const key = `p:${id}`; return <NewsPlayCard key={key} playId={id} fresh={card} past={past.get(id) || []} unread={unread} open={openKeys.has(key)} onToggle={(e) => flip(e, key)} openId={openId} fixOn={fixOpen.has(key)} onFix={() => flipFix(key)} itemProps={itemProps} next={openKeys.has(key) && card ? nextOf(key) : null}/>; };
  const freshPlays = new Set(cards.filter(c => c.playId).map(c => c.playId));
  const quiet = isNewTab ? [] : [...past.keys()].filter(id => !freshPlays.has(id));
  return (
    <div className="mhn" data-news-board={tab}>
      {(isNewTab || cards.length > 0) && <div className="mhn-hd"><h4 className="mhn-h is-fresh" data-news-left={left}>{left ? '新しいお知らせ' : '全部見ました'}</h4>
        {onReadAll && left > 0 && <button type="button" className="mhn-all" data-news-read-all onClick={() => setAskAll(true)}><span>全部見たことにする</span></button>}</div>}
      {askAll && <NewsReadAllAsk text="更新情報・イベント・不具合情報の「NEW」が全部消えます。" onClose={() => setAskAll(false)} onYes={onReadAll}/>}
      <div className="mhn-in mhn-news">
        {pins.map(entry => single(entry, `e:${entry.id}`, false))}
        <div className="mhn-plays">{cards.map(card => (card.entry ? single(card.entry, card.key, true) : play(card.playId, card)))}</div>
        {quiet.length > 0 && <>{cards.length > 0 && <h4 className="mhn-h">前の更新</h4>}<div className="mhn-plays">{quiet.map(id => play(id, null))}</div></>}
      </div>
    </div>
  );
};

// 「イベント」タブ。開催中・開催予定の札を1件ずつ
const NewsEventBoard = ({ unreadIds, eventCards, clock, openId, onOpen, onSeen, onZoom, onHelp, listRef }) => {
  if (!eventCards.length) return <p className="mh-changelog-empty" data-changelog-event-empty>いま開催中・開催予定のイベントはありません。</p>;
  const news = new Set(unreadIds.event || []);
  const fold = (e) => {
    const box = e.currentTarget.closest('[data-news-id]'); onOpen(null);
    requestAnimationFrame(() => { try { const list = listRef.current, top = box.getBoundingClientRect().top - list.getBoundingClientRect().top; if (top < 0) list.scrollTop += top - 8; } catch (_) { /* 送れなくても、たたむのは済んでいる */ } });
  };
  return <div className="mhn" data-news-board="event"><div style={{ height: 12 }}/><div className="mhn-bigs">{eventCards.map(entry => { const open = openId === entry.id; return <NewsBigCard key={entry.id} entry={entry} open={open} isNew={news.has(entry.id)}
    event={{ badge: changelogEventUpcoming(entry, clock) ? '開催予定' : '開催中', remain: changelogEventRemainLabel(entry, clock), period: changelogEventPeriodLabel(entry) }}
    onToggle={() => { if (!open) onSeen(entry.id); onOpen(open ? null : entry.id); }} detail={open ? <NewsDetail entry={entry} onZoom={onZoom} onHelp={onHelp} onFold={fold}/> : null}/>; })}</div></div>;
};
const NewsBoard = (props) => (props.tab === 'event' ? <NewsEventBoard {...props}/> : <NewsPlaysBoard {...props}/>);
