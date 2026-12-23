// お知らせ(更新履歴)の新しい画面(2026-12-23 社長「いまのおしらせってやたらみにくい」)。印 homeRefreshOn が入の端末だけで使う。
// ・大きい知らせ = 絵つきの大きい札(新曲はジャケット・新しいモンスターは立ち絵・画面の話はその画面の絵)
// ・小さい直し = 遊びごとの石板に1行ずつ。題は data/changelog.js の題をそのまま全部出す(「…」で切らない)。押すと詳しい説明
// ・前に見た時より新しい物を一番上に集める。見た・見ていないの保存(mh_changelog_seen_ids_*)は 60-app.jsx の今までの物を読むだけ
// ・2000件を超えるので、はじめは NEWS_STEP 件だけ描き、下まで送ったら足す
const NEWS_STEP = 30;
const NEWS_FRESH_MAX = 40; // 一番上に集める数の上限。長く開いていなかった人は、あふれた分を日付の並びの中に NEW 付きで出す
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
  if (face) return { kind: 'face', src: face };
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
const newsText = (text) => (typeof text === 'string' && typeof XmasNovelWrap === 'function' ? <XmasNovelWrap text={text}/> : text);
const newsHideBroken = (e) => { e.currentTarget.style.display = 'none'; };

const NEWS_CSS = `
.mhn .mhn-h{display:flex;align-items:baseline;gap:8px;margin:14px 0 8px;font-size:13px;line-height:1.3;font-weight:900;color:#ffd96a}
.mhn .mhn-h::after{content:"";flex:1;align-self:center;height:1px;background:#e0ad4566}
.mhn .mhn-h.is-fresh{margin-top:12px;font-size:16px;color:#ffe9a0}
.mhn .mhn-h small{font-size:11px;color:#cdd8cb}
.mhn button{color:inherit;text-align:left}
.mhn-new{flex:none;display:inline-block;padding:1px 6px;border-radius:8px;background:#c8281e;color:#fff;font-size:10px;line-height:1.5;font-weight:900;font-style:normal}
/* 大きい札 */
.mhn-big{position:relative;margin:0 0 12px;border:3px solid transparent;border-radius:14px;background:${rfStone('#3a5a4e', 30, 0)};box-shadow:0 0 0 1px #0a0d0c,0 4px 0 1px #3b2a12;overflow:hidden}
.mhn-big>button{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:8px}
.mhn-big>button:active,.mhn-row>button:active{filter:brightness(.86)}
.mhn-pic{position:relative;flex:none;display:block;box-sizing:border-box;width:116px;height:116px;border-radius:8px;overflow:hidden;background:#0b1512;box-shadow:0 0 0 1px #0a0d0c}
.mhn-pic>img{display:block;width:100%;height:100%;object-fit:cover}
.mhn-pic.is-stand{overflow:visible;background:url("images/home-refresh/ui/disc.webp") 50% 50%/100% no-repeat;box-shadow:none}
.mhn-pic.is-stand>img{object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 2px 2px #000a)}
.mhn-pic.is-face{border-radius:50%;background:#24423a;box-shadow:0 0 0 2px #e0ad45}
.mhn-words{flex:1;min-width:0;display:block}
.mhn-words>b{display:block;margin-top:4px;font-size:16px;line-height:1.35;font-weight:900;color:#fff6dc;word-break:auto-phrase;overflow-wrap:anywhere;text-shadow:0 1px 2px #000c}
.mhn-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:11px;line-height:1.4;font-weight:900;color:#ffd96a}
.mhn-meta>span{color:#dfe8dc;font-weight:700}
.mhn-big.is-wide>button{display:block;padding:0}
.mhn-big.is-wide .mhn-pic{width:100%;height:auto;aspect-ratio:2/1;max-height:min(190px,34vh);border-radius:0;box-shadow:0 1px 0 #0a0d0c}
.mhn-big.is-wide .mhn-words{padding:8px 12px 10px}
/* 押せる印: 右下の角のめくれ */
.mhn-big::after{content:"";position:absolute;right:0;bottom:0;width:14px;height:14px;background:linear-gradient(135deg,#0000 50%,#e0ad45 50%);pointer-events:none}
.mhn-big.is-open::after{display:none}
/* 遊びごとの石板 */
.mhn-panel{margin:0 0 12px;border:2px solid transparent;border-radius:12px;background:linear-gradient(#16251f,#101b17) padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 3px 5px #0007;overflow:hidden}
.mhn-panel>header{display:flex;align-items:center;height:34px;background:#24423a;border-bottom:1px solid #e0ad4566}
.mhn-panel>header img{flex:none;display:block;width:76px;height:34px;object-fit:cover}
.mhn-panel>header b{margin-left:10px;font-size:13px;line-height:1.3;font-weight:900;color:#ffe9a0;text-shadow:0 1px 1px #000}
.mhn-row+.mhn-row{border-top:1px solid #ffffff1c}
.mhn-row>button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:8px 10px 8px 12px}
.mhn-row>button>b{flex:1;min-width:0;font-size:13px;line-height:1.45;font-weight:700;color:#f3ecd8;word-break:auto-phrase;overflow-wrap:anywhere}
.mhn-row>button>i{flex:none;width:8px;height:8px;margin:0 2px;border:solid #e0ad45;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.mhn-row.is-open>button>i{transform:translateY(2px) rotate(225deg)}
.mhn-row.is-open{background:#1f3129}.mhn-row.is-open>button>b{font-weight:900;color:#fff6dc}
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
.mhn-end{margin:14px 0 6px;text-align:center;font-size:11px;color:#a9b8ad}
/* 見出しの帯に掲示板の絵をのせる(絵だけの帯をなくし、知らせが見える所を広げる) */
.mh-dialog-head.mhn-head{position:relative;overflow:hidden}
.mhn-head>svg{position:absolute;right:6px;bottom:0;width:78px;height:44px}
@media(orientation:landscape){.mhn-head>svg{display:none}}
@media(max-width:359px){.mhn-pic{width:92px;height:92px}.mhn-big>button{gap:10px}.mhn-words>b{font-size:13px;line-height:1.45}.mhn-big.is-wide .mhn-words>b{font-size:16px}}
/* 横は、大きい札を2列に並べる(横長の告知の絵は1段を使い、絵を左に置く) */
@media(orientation:landscape) and (min-width:760px){.mhn-bigs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:dense;gap:0 12px}.mhn-bigs>:is(.is-open,.is-wide,:only-child){grid-column:1/-1}.mhn-pic{width:96px;height:96px}.mhn-big.is-wide>button{display:flex;padding:0}.mhn-big.is-wide .mhn-pic{width:48%;height:auto}.mhn-big.is-wide .mhn-words{padding:8px 12px 8px 0}}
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

const NewsDetail = ({ entry, onZoom, onHelp, onFold }) => {
  const help = helpLocateTopic(entry.helpId);
  const link = changelogSafeLink(entry.link);
  return (
    <div className="mhn-detail" data-changelog-detail>
      <time>{entry.date}</time>
      {typeof entry.image === 'string' && entry.image && <img data-changelog-image src={entry.image} alt={`${entry.title}のお知らせ`} onError={newsHideBroken} onClick={() => onZoom(entry.image)} loading="lazy" decoding="async"/>}
      {typeof entry.video === 'string' && entry.video && <figure data-changelog-video><figcaption>予告動画</figcaption><ChangelogVideo src={entry.video} poster={typeof entry.videoPoster === 'string' ? entry.videoPoster : undefined}/></figure>}
      {(entry.items || []).map((x, i) => (changelogItemHeading(x)
        ? <p key={i} className="is-sub" data-changelog-subhead>{changelogItemHeading(x)}</p>
        : <p key={i}>・{newsText(x)}</p>))}
      {(Array.isArray(entry.gallery) ? entry.gallery : []).filter(g => g && typeof g.image === 'string' && g.image).map((g, i) => (
        <figure key={`g${i}`} data-changelog-gallery>{g.caption && <figcaption>{g.caption}</figcaption>}
          <img src={g.image} alt={g.caption || `${entry.title}の見本`} onError={newsHideBroken} onClick={() => onZoom(g.image)} loading="lazy" decoding="async"/></figure>))}
      <div className="mhn-act">
        <button type="button" data-changelog-fold-bottom onClick={onFold}>たたむ</button>
        {help && <button type="button" data-changelog-help-link data-help-id={help.topicId} onClick={() => onHelp(help)}>ヘルプを見る</button>}
        {link && <a data-changelog-link href={link} target="_blank" rel="noopener noreferrer">{(entry.link && entry.link.label) || '詳しく見る'} ↗</a>}
      </div>
    </div>
  );
};

const NewsBigCard = ({ entry, open, isNew, event = null, onToggle, detail }) => {
  const art = newsArtOf(entry);
  return (
    <div className={`mhn-big is-${art.kind}${open ? ' is-open' : ''}`} data-news-big={art.kind} data-news-id={entry.id} data-changelog-open={open ? '1' : '0'}
      {...(event ? { 'data-changelog-pinned': '', 'data-changelog-event-new': isNew ? '1' : '0' } : {})}>
      <button type="button" data-changelog-toggle aria-expanded={open} onClick={onToggle}>
        <span className={`mhn-pic is-${art.kind}`}><img src={art.src} alt="" aria-hidden="true" onError={newsHideBroken} loading="lazy" decoding="async" style={art.pos ? { objectPosition: art.pos } : undefined}/></span>
        <span className="mhn-words">
          <span className="mhn-meta">{isNew && <em className="mhn-new" data-changelog-event-new-mark={event ? '' : undefined}>NEW</em>}
            {event ? <>{event.badge}{event.remain && <span data-changelog-event-remain>{event.remain}</span>}</> : changelogGroupInfo(changelogGroupIdOf(entry)).label}</span>
          <b>{entry.title}</b>
          {event && event.period && <span className="mhn-meta" data-changelog-event-period><span>{event.period}</span></span>}
        </span>
      </button>
      {open && detail}
    </div>
  );
};

// tab: 'update' | 'event' | 'issue' / unreadIds: そのタブの未読(新しい順) / eventUnreadIds: まだ開いていないイベントの札
const NewsBoard = ({ tab, unreadIds, eventUnreadIds, eventCards, clock, openId, onOpen, onEventSeen, onZoom, onHelp, listRef }) => {
  const [limit, setLimit] = useState(NEWS_STEP);
  const endRef = useRef(null);
  const all = useMemo(() => (tab === 'event' ? [] : changelogEntriesOfTab(tab)), [tab]);
  const unread = useMemo(() => new Set([...(unreadIds || []), ...(eventUnreadIds || [])]), [unreadIds, eventUnreadIds]);
  // 前に見た時より新しい物(イベントの札は「イベント」タブが受け持つので、ここへは集めない)
  const fresh = useMemo(() => { const ids = new Set(unreadIds || []); return all.filter(e => ids.has(e.id)).slice(0, NEWS_FRESH_MAX); }, [all, unreadIds]);
  const rest = useMemo(() => { const ids = new Set(fresh.map(e => e.id)); return all.filter(e => !ids.has(e.id)); }, [all, fresh]);
  const shown = useMemo(() => {
    const days = [];
    rest.slice(0, limit).forEach(entry => { const day = String(entry.date || '').slice(0, 10); const last = days[days.length - 1]; if (last && last.day === day) last.entries.push(entry); else days.push({ day, entries: [entry] }); });
    return days.map(d => ({ day: d.day, blocks: newsBlocks(d.entries, d.day) }));
  }, [rest, limit]);
  const freshAll = (unreadIds || []).length;
  const freshBlocks = useMemo(() => newsBlocks(fresh, 'fresh'), [fresh]);
  const more = limit < rest.length;
  // 終わりが近づいたら続きを足す
  useEffect(() => {
    const el = endRef.current;
    if (!more || !el) return undefined;
    if (typeof IntersectionObserver !== 'function') { setLimit(rest.length); return undefined; }
    const io = new IntersectionObserver(hits => { if (hits.some(h => h.isIntersecting)) setLimit(n => n + NEWS_STEP); }, { root: listRef.current, rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [more, limit, rest.length, tab]);
  const toggle = (id) => onOpen(openId === id ? null : id);
  // 長い説明をたたんだら、その札の頭が見える所へ一覧だけを送る(外側の画面は動かさない)
  const fold = (e) => {
    const box = e.currentTarget.closest('[data-news-id]'); onOpen(null);
    requestAnimationFrame(() => { try { const list = listRef.current; const top = box.getBoundingClientRect().top - list.getBoundingClientRect().top; if (top < 0) list.scrollTop += top - 8; } catch (_) { /* 送れなくても、たたむのは済んでいる */ } });
  };
  const detailOf = (entry) => <NewsDetail entry={entry} onZoom={onZoom} onHelp={onHelp} onFold={fold}/>;
  const drawBlocks = (blocks, inFresh) => {
    const bigs = blocks.filter(b => b.kind === 'big'), panels = blocks.filter(b => b.kind === 'panel');
    const isNew = (entry) => !inFresh && unread.has(entry.id);
    return <>
      {bigs.length > 0 && <div className="mhn-bigs">{bigs.map(b => <NewsBigCard key={b.key} entry={b.entry} open={openId === b.entry.id} isNew={isNew(b.entry)} onToggle={() => toggle(b.entry.id)} detail={openId === b.entry.id ? detailOf(b.entry) : null}/>)}</div>}
      {panels.map(p => { const [src, pos] = newsGroupArt(p.groupId); return (
        <section key={p.key} className="mhn-panel" data-changelog-group={p.groupId}>
          <header><img src={src} alt="" aria-hidden="true" onError={newsHideBroken} loading="lazy" decoding="async" style={{ objectPosition: pos }}/><b>{changelogGroupInfo(p.groupId).label}</b></header>
          {p.entries.map(entry => { const open = openId === entry.id; return (
            <div key={entry.id} className={`mhn-row${open ? ' is-open' : ''}`} data-news-id={entry.id} data-news-row data-changelog-open={open ? '1' : '0'}>
              <button type="button" data-changelog-toggle aria-expanded={open} onClick={() => toggle(entry.id)}>
                {isNew(entry) && <em className="mhn-new">NEW</em>}<b>{entry.title}</b><i aria-hidden="true"/></button>
              {open && detailOf(entry)}
            </div>); })}
        </section>); })}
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
      {fresh.length > 0 && <section data-news-fresh={fresh.length}><h4 className="mhn-h is-fresh">新しいお知らせ<small>{freshAll > fresh.length ? `新しい方から${fresh.length}件` : `${fresh.length}件`}</small></h4>{drawBlocks(freshBlocks, true)}</section>}
      {shown.map(d => <section key={d.day}><h4 className="mhn-h" data-changelog-day={d.day}>{newsDayLabel(d.day)}</h4>{drawBlocks(d.blocks, false)}</section>)}
      {more ? <div ref={endRef} data-news-more style={{ height: 1 }}/> : <div className="mhn-end" data-changelog-end>ここまでです</div>}
    </div>
  );
};
