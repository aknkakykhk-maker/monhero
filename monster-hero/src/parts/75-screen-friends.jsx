// ==== 画面: フレンド(gameState === 'FRIENDS') ====
//
// フレンド一覧・申請・追加(フレンドコード)・ブロック・フレンドのプロフィール閲覧を1画面に収める。
// 設計の正本: docs/spec/FRIENDS.md / 通信: 34-friends-api.jsx(Supabase の friend_codes / friend_links)。
//
// 【この画面の決めごと】
// ・保存データ(mh_*)には一切触れない。新しい保存キーも作らない。フレンドの正本はサーバー
// ・自分のブリーダーIDは ensureBreederId() で取る。IDが作れない端末(保存できない環境)は、
//   「この端末ではフレンドを使えません」と出す
// ・表がまだ無い環境(SQL未適用)は「準備中」。エラー扱いにしない
// ・タイマーは持たない(結果の文は次の操作まで出したままにする)
// ・フレンドを増やす入口は2つ。①フレンドコードの入力(この画面) ②ランキングの顔のアイコンから(60-app 側のシート)
//   どちらも sbSendFriendRequest を通る。申請の状態の判断はそこだけが持つ
// 招待の行に置く小さな印(カード部 91・ビート部 77 の共通。中身は 34 の friendsPresenceFor。34 は検査がふつうの JS として読むので、画面の部品はここに置く): 緑の点+いまの場所(ログイン中)/灰色の点+最後に来た時刻。info が無いときは何も出さない
const FriendPresenceTag = ({ info, className = '' }) => (info ? (
  <small data-friend-presence={info.online ? 'on' : 'off'} className={`flex min-w-0 items-center gap-1 text-[10px] font-bold ${info.online ? 'text-emerald-200' : 'text-slate-400'} ${className}`}>
    <i aria-hidden="true" className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${info.online ? 'bg-emerald-400' : 'bg-slate-500'}`}/>
    <span className="truncate">{info.text}</span>
  </small>
) : null);
// ==== いましていること(絵つき・2026-12-25 r1223-594・604)。言葉と場所の絵は 34 の friendsNowView ====
//   一覧 … 名前・していること・中身の3行と絵1つ / プロフィール … 上の絵が「いま」に変わる。場所の絵が無い時は今までの形
const FRIEND_NOW_CSS = `
html[data-mh-refresh] [data-rfb="friends"] .fn-row{isolation:isolate}
.fn-bg{position:absolute;z-index:-1;inset:0;border-radius:10px;background-size:cover}.fn-bg::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(90deg,#0b1512f2 0 46%,#0b151299 62%,#0b151226 80%)}
/* タブは、字が大きい時だけ「フレンド」と「12/50」の2段になる(言葉の途中では折らない) */
html[data-mh-refresh] [data-rfb="friends"] .mh-tab.mh-tab{padding-block:7px;white-space:normal;word-break:keep-all}
.fn-t{min-width:0;flex:1;padding-left:2px}.fn-t>*{display:block}
.fn-t>b{overflow:hidden;color:#fff6dc;font-size:15px;font-weight:900;line-height:1.35;text-overflow:ellipsis;white-space:nowrap}.fn-t>b.long{font-size:13px}
.fn-t>em{color:#7fe0a0;font-size:11px;font-style:normal;font-weight:800;line-height:1.45}.fn-t>em>*{display:inline-block;margin-right:8px;font-style:normal;white-space:nowrap}.fn-t>em.idle,.fn-now>em.idle{color:#fcd34d}
.fn-t>strong{color:#fff6dc;font-size:13px;font-weight:800;line-height:1.35;overflow-wrap:anywhere}.fn-t>strong.long{font-size:11px}.fn-t>strong{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2}.fn-t>strong>i{font-style:normal;white-space:nowrap}
.fn-t>small{overflow:hidden;color:#fde68a;font-size:10px;font-weight:700;text-overflow:ellipsis;white-space:nowrap}
.fn-art{position:relative;display:flex;flex:none;width:84px;height:64px;align-items:flex-end;justify-content:center}
.fn-art .mon{width:64px;max-width:none;height:64px;object-fit:contain;object-position:50% 100%;--mh-art-py:100%;filter:drop-shadow(0 3px 2px #000a)}
.fn-art.many .mon{width:40px;height:44px;margin:0 -6px}.fn-art.many .mon:first-child{z-index:1;order:2;width:56px;height:60px}.fn-art.many .mon:nth-child(n+3){order:3}
.fn-art .stand{width:auto;max-width:none;height:70px;margin-bottom:-3px}
.fn-jk{position:relative;width:60px;height:60px;border-radius:8px;box-shadow:0 0 0 2px #e0ad45,0 0 0 3.5px #0a0d0c,0 5px 6px 2px #000a}.fn-jk>img{width:100%;height:100%;border-radius:8px;object-fit:cover}
.fn-jk>i{position:absolute;right:-7px;bottom:-5px;padding:1px 6px;border-radius:6px;color:#fff;font-size:10px;font-style:normal;font-weight:900;line-height:1.5;box-shadow:0 0 0 1.5px #0a0d0c;white-space:nowrap}.fn-jk>i.long{padding-inline:4px;letter-spacing:-.05em}
.fn-stage>.bg{height:100%;-webkit-mask:none;mask:none;border-radius:9px}.fn-stage .rfb-me-stage{height:172px}.fn-stage .rfb-me-face{width:112px;height:112px}
.fn-stage .fn-art{width:100%;height:100%;padding-bottom:14px}.fn-stage .fn-art .mon{width:136px;height:136px}.fn-stage .fn-art .stand{height:158px;margin-bottom:-8px}
.fn-stage .fn-art.many .mon{width:54px;height:70px;margin:0 -13px}.fn-stage .fn-art.many .mon:first-child{width:96px;height:112px}
.fn-stage .fn-jk{width:116px;height:116px}.fn-stage .fn-jk>i{right:-10px;padding:1px 8px;font-size:13px}
.fn-now{display:flex;min-height:44px;flex-wrap:wrap;align-items:center;gap:0 8px;padding:8px 12px;border-radius:0 0 9px 9px;background:#0b1512e0}
.fn-now>em{flex:none;color:#7fe0a0;font-size:13px;font-style:normal;font-weight:900}.fn-now>b{min-width:0;color:#fff6dc;font-size:16px;font-weight:900;line-height:1.35;overflow-wrap:anywhere}.fn-now>small{flex:none;margin-left:auto;color:#cdbf9b;font-size:11px;font-weight:700}
.fn-go{position:relative;display:flex;min-width:0;flex:1;align-self:stretch;align-items:center;gap:6px;padding:0;border:0;background:none;color:inherit;text-align:left}.fn-go:active .fn-tag{transform:translateY(2px);box-shadow:inset 0 0 0 1px #9fc4b3aa,0 1px 0 #0a0d0c}
/* 札は絵の下・枠の中(2027-01-01。前は枠の下へはみ出していた)。絵は札のぶん小さく */
.fn-side{display:flex;flex:none;flex-direction:column;align-items:center;gap:4px;padding:2px 0 3px}.fn-go .fn-art{height:50px}.fn-go .fn-jk{width:48px;height:48px}.fn-go .fn-art .mon{width:50px;height:50px}.fn-go .fn-art .stand{height:54px}
.fn-tag{display:flex;min-width:64px;height:28px;align-items:center;justify-content:center;padding:0 12px;border:1.5px solid #0a0d0c;border-radius:8px;color:#eaf6ee;background:linear-gradient(#53796a 0 50%,#456a5c 50%);box-shadow:inset 0 0 0 1px #9fc4b3aa,0 3px 0 #0a0d0c;font-size:13px;font-style:normal;font-weight:900;line-height:1;white-space:nowrap}
.fn-tag.hot{color:#2a1a02;background:linear-gradient(#ffd96a 0 50%,#efb93c 50%);box-shadow:inset 0 0 0 1px #fff3c4,0 3px 0 #5b3a06}.fn-go .fn-jk>i{top:-6px;bottom:auto;-webkit-text-size-adjust:100%;text-size-adjust:100%}
/* 達成の1行。行の下の端から端まで使う(2027-01-01 社長「文字切れ気になる」)。省略してよいのは曲名だけ。入らない時は言葉の切れ目で次の段へ */
.rfb-person.fn-ev{flex-wrap:wrap;row-gap:3px}
.fn-latest{display:flex;min-width:0;flex:1 0 100%;flex-wrap:wrap;align-items:baseline;gap:0 8px;padding:0 8px;border-radius:6px;background:#0b1512c4;color:#cdbf9b;font-size:11px;font-style:normal;font-weight:700;line-height:1.4}
.fn-latest>b{min-width:0;color:#fde68a;font-size:13px;font-weight:800}.fn-latest>b>i{display:inline-block;font-style:normal;white-space:nowrap}.fn-latest>b>i+i{margin-left:5px}
.fn-latest>span{display:flex;min-width:0;max-width:100%;flex:1 0 auto;align-items:baseline;gap:8px;white-space:nowrap}.fn-latest>span.song{flex:1 1 8.5em}.fn-latest>span>i{color:#fff6dc;font-style:normal}.fn-latest>span>i[data-song-name]{min-width:0;overflow:hidden;text-overflow:ellipsis}.fn-latest time{flex:none;margin-left:auto}
.fn-news{margin-top:12px}.fn-news>div:not(:first-of-type){border-top:1px solid #ffffff24}.fn-news>div[data-friend-event]{display:flex;min-height:60px;align-items:center;gap:12px;padding:8px 4px}
.fn-news .pic{display:flex;flex:none;width:44px;height:44px;align-items:center;justify-content:center;overflow:hidden;border-radius:8px;background:#0b1512}.fn-news .pic>img{width:100%;height:100%;object-fit:cover}.fn-news .pic .mon{width:42px;height:42px;object-fit:contain}
.fn-news p{min-width:0;flex:1}.fn-news p>*{display:block}.fn-news p>b>i{display:inline-block;font-style:normal;white-space:nowrap}.fn-news p>b{color:#fff6dc;font-size:13px;font-weight:900;line-height:1.4}.fn-news p>span{color:#cdbf9b;font-size:11px;font-weight:700;line-height:1.4;overflow-wrap:anywhere}.fn-news time{flex:none;color:#cdbf9b;font-size:11px;font-weight:700}
@media(max-width:359px){.fn-tag{min-width:56px;padding:0 8px}.fn-latest{gap:0 6px;padding-inline:6px}.fn-latest>b{font-size:11px}.fn-t>em:not(.idle)>i{display:none}.fn-t>b{font-size:13px}.fn-t>strong{font-size:11px;letter-spacing:-.02em}.fn-art{width:64px}.fn-go .fn-art{width:56px}.fn-t>em{letter-spacing:-.03em}.fn-art .mon{width:56px;height:58px}.fn-art.many .mon{width:30px;height:36px}.fn-art.many .mon:first-child{width:44px;height:52px}.fn-jk{width:50px;height:50px}.fn-stage .rfb-me-face{width:92px;height:92px}.fn-stage .fn-jk{width:98px;height:98px}.fn-stage .fn-art.many .mon{width:46px;height:60px}.fn-stage .fn-art.many .mon:first-child{width:78px;height:96px}.fn-now>b{font-size:13px}}
@media(orientation:landscape) and (max-height:600px){.fn-stage .rfb-me-stage{height:140px}.fn-stage .rfb-me-face{width:96px;height:96px}.fn-stage .fn-art .mon{width:116px;height:116px}.fn-stage .fn-art .stand{height:128px}.fn-stage .fn-jk{width:104px;height:104px}}
`;
// 絵1つ。曲=ジャケットと難易度 / モンスター(遠征は顔ぶれ) / 助手の部屋=その助手。中身が無い時は、その人の好きなモンスター
function FriendNowArt({ view, favorite = null, big = false }) {
  if (view.song) return <span className="fn-art"><span className="fn-jk"><img src={big ? rhythmSongArtSrc(view.song) || rhythmSongArtThumbSrc(view.song) : rhythmSongArtThumbSrc(view.song)} alt="" draggable={false}/><i className={view.diff.id.length > 7 ? 'long' : undefined} style={{ background: (RFB_DIFF[view.diff.id] || [])[1] || '#444' }}>{view.diff.id}</i></span></span>;
  if (view.assistant) return <span className="fn-art"><img className="stand" src={assistantFullBodyImageOf(view.assistant, '')} alt="" draggable={false}/></span>;
  const mons = (view.mons.length ? view.mons : [favorite]).map((id) => (id ? ALL_PLAYER_MONSTERS[id] : null)).filter(Boolean).slice(0, big ? 4 : 3);
  return <span className={`fn-art${mons.length > 1 ? ' many' : ''}`}>{mons.map((mon, i) => <RfbArt key={`${mon.id}-${i}`} src={big ? mon.imgUrl || mon.iconUrl : monsterSmallIconUrl(mon)} maxHeight={big ? 136 : 64} className="mon"/>)}</span>;
}
// 「最近のできごと」(2026-12-25 r1223-604)。プロフィールの1まとまり。1件も無ければ見出しごと出さない。中身と言葉は 34 の friendsEventView
function FriendEventList({ events, now, underworldOpen = false }) {
  const rows = friendsPickEvents(events, now).map((e) => friendsEventView(e, underworldOpen));
  if (!rows.length) return null;
  return (<section data-friend-events className="fn-news"><style>{FRIEND_NOW_CSS}</style>
    <ScreenSectionLabel>最近のできごと</ScreenSectionLabel>
    {rows.map((row, i) => { const mon = row.mon ? ALL_PLAYER_MONSTERS[row.mon] : null; return (
      <div key={`${row.at}-${i}`} data-friend-event>
        <span className="pic" aria-hidden="true">{row.song ? <img src={rhythmSongArtThumbSrc(row.song)} alt="" draggable={false}/> : mon ? <RfbArt src={monsterSmallIconUrl(mon)} maxHeight={42} className="mon"/> : <GameMark id="paw" size={26}/>}</span>
        <p><b>{row.title.replace('でALL ', 'で\nALL ').split('\n').map((t) => <i key={t}>{t}</i>)}</b><span style={JA_WRAP_STYLE}>{jaWrap(row.sub)}</span></p><time>{friendsEventAgo(row.at, now)}</time>
      </div>); })}
  </section>);
}
// ---- 声をかける(2026-12-25 r1223-821)。決まりと通信は 34 の friendsVoice… ----
const FRIEND_VOICE_CSS = `
.fv{margin-top:12px}.fv-h{display:flex;align-items:baseline;justify-content:space-between}.fv-h>small{color:#cdbf9b;font-size:11px;font-weight:700}
.fv-got{display:flex;align-items:center;gap:10px;margin-top:6px;padding:8px 10px;border-radius:12px;background:#0b1512;box-shadow:inset 0 0 0 1px #47574f}
.fv-got p{min-width:0;flex:1;color:#fff6dc;font-size:13px;font-weight:900;line-height:1.4}.fv-got p span{display:inline-block}.fv-got p small{display:block;color:#cdbf9b;font-size:11px;font-weight:700}
.fv-bt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px;padding:0 2px 6px}
.fv .fv-b{display:flex;min-width:0;min-height:66px;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0;border:2px solid transparent;border-radius:12px;color:#fff6dc;font-size:11px;font-weight:900;line-height:1.3;background:linear-gradient(#5b8371 0 50%,#46705d 50%) padding-box,linear-gradient(#f4d27c,#a36f22) border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;white-space:nowrap}
.fv .fv-b:active{transform:translateY(4px);box-shadow:0 0 0 1.5px #0a0d0c}
.fv .fv-got .fv-b{min-width:88px;min-height:44px;flex:none;font-size:13px;box-shadow:0 0 0 1.5px #0a0d0c,0 2px 0 1.5px #3b2a12}
.fv .fv-b.sent{transform:translateY(4px);color:#cdbf9b;background:linear-gradient(#16241f,#16241f) padding-box,linear-gradient(#7d8b83,#4a5850) border-box;box-shadow:0 0 0 1.5px #0a0d0c}
.fv .fv-b.off{transform:translateY(4px);color:#93a199;background:linear-gradient(#26332d,#26332d) padding-box,linear-gradient(#5b6a62,#3c4842) border-box;box-shadow:0 0 0 1.5px #0a0d0c}.fv .fv-b.off svg{opacity:.4;filter:grayscale(1)}
.fv-ink{display:flex;width:32px;height:32px;margin:-3px 0;align-items:center;justify-content:center;border:2.5px solid #ff6a5c;border-radius:50%;color:#ff6a5c;font-size:16px;line-height:1;transform:rotate(-12deg)}
.fv-say{margin-top:4px;color:#fcd34d;font-size:11px;font-weight:700;line-height:1.5}
.fv-dot{position:absolute;z-index:3;right:-6px;bottom:-5px;display:flex;width:26px;height:26px;align-items:center;justify-content:center;border-radius:50%;background:#3a1626;box-shadow:0 0 0 2px #ff9cc4,0 0 0 3.5px #0a0d0c}
@media(max-width:359px){.fv-bt{gap:6px}.fv-dot{right:-3px;width:24px;height:24px}}
`;
const FRIEND_VOICE_FAIL = Object.freeze({ limit: 'この人へは、今日はもう3回送りました', 'limit-all': '今日はもう送れません。明日また送れます', off: 'いまは送れませんでした', gone: 'いまは送れませんでした', error: '送れませんでした。通信を確かめてください' });
// プロフィールの「声をかける」。中身がまだ読めていない時・関数が無い時は出さない。相手が受け取らない設定なら、届いている声だけを出す
function FriendVoicePanel({ voice, otherId, now }) {
  const [busy, setBusy] = React.useState(false), [fail, setFail] = React.useState('');
  const alive = React.useRef(true), lock = React.useRef(false);
  React.useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const view = voice ? friendsVoiceView(voice.data, otherId, now) : null, got = view ? view.got : null;
  React.useEffect(() => { if (got) voice.see(otherId); }, [otherId, got ? got.id : '']);
  if (!view || (view.off && !got)) return null;
  const send = async (kind, re = null) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFail('');
    try { const result = await voice.send(otherId, kind, re); if (alive.current) setFail(FRIEND_VOICE_FAIL[result] || ''); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  };
  const thanks = got && got.kind !== 'thanks' && !view.off;
  return (<section data-friend-voice className="fv"><style>{FRIEND_VOICE_CSS}</style>
    <div className="fv-h"><ScreenSectionLabel>{view.off ? '届いた声' : '声をかける'}</ScreenSectionLabel>{!view.off && <small data-friend-voice-left>{view.left > 0 ? `今日あと${view.left}回` : 'つづきは明日'}</small>}</div>
    {got && <div data-friend-voice-got={got.kind} className="fv-got"><GameMark id={FRIEND_VOICES[got.kind].mark} size={26}/><p><span>「{FRIEND_VOICES[got.kind].label}」</span><span>が届きました</span><small>{friendsEventAgo(got.at, now)}</small></p>
      {thanks && <button type="button" data-friend-voice-send="thanks" disabled={busy || got.thanked || !view.rest} onClick={() => send('thanks', got.id)} className={`fv-b${got.thanked ? ' sent' : view.rest ? '' : ' off'}`}>ありがとう</button>}</div>}
    {!view.off && <div className="fv-bt">{FRIEND_VOICE_KINDS.map((kind) => { const sent = view.sent.includes(kind), one = FRIEND_VOICES[kind]; return (
      <button key={kind} type="button" data-friend-voice-send={kind} disabled={busy || sent || view.left < 1} aria-label={sent ? `${one.label}(送りました)` : one.label} onClick={() => send(kind)} className={`fv-b${sent ? ' sent' : view.left < 1 ? ' off' : ''}`}>
        {sent ? <span className="fv-ink" aria-hidden="true">済</span> : <GameMark id={one.mark} size={26}/>}{one.label}</button>); })}</div>}
    {fail ? <p role="status" className="fv-say" style={JA_WRAP_STYLE}>{jaWrap(fail)}</p> : null}
  </section>);
}
// 「フレンドの声を受け取る」(初めは入)。覚えるのはサーバーだけ。読めていない時は出さない
function FriendVoiceAcceptSetting({ voice }) {
  const [busy, setBusy] = React.useState(false), [fail, setFail] = React.useState(false), alive = React.useRef(true);
  React.useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  if (!voice || !voice.data) return null;
  const change = async (on) => { setBusy(true); setFail(false); const ok = await voice.accept(on); if (alive.current) { setBusy(false); setFail(!ok); } };
  return (
    <div className={SCREEN_PANEL_CLASS} data-friend-voice-setting>
      <label className="flex items-center justify-between gap-2 text-[12px] font-black text-white">
        <span>フレンドの声を受け取る</span>
        <input type="checkbox" checked={voice.data.on} disabled={busy} onChange={(e) => change(e.target.checked)}/>
      </label>
      <p className="mt-1 text-[11px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(fail ? '切り替えられませんでした。通信を確かめて、もう1度押してください。' : '「いいね」などの短い声が届きます。')}</p>
    </div>);
}
// 「いまの状態をフレンドに見せる」(2026-11-08 社長・既定は入)。34 の FRIEND_PRESENCE_SHOW_KEY に保存し、すぐ1回送り直す
function FriendPresenceShowSetting() {
  const [on, setOn] = React.useState(true);
  React.useEffect(() => { let alive = true; (async () => { try { const v = await storeGet(FRIEND_PRESENCE_SHOW_KEY, true); if (alive) setOn(v !== false); } catch {} })(); return () => { alive = false; }; }, []);
  return (
    <div className={SCREEN_PANEL_CLASS} data-friend-presence-setting>
      <label className="flex items-center justify-between gap-2 text-[12px] font-black text-white">
        <span>いまの状態をフレンドに見せる</span>
        <input type="checkbox" checked={on} onChange={(e) => { const v = e.target.checked; setOn(v); friendsSetPresenceShow(v); }}/>
      </label>
      <p className="mt-1 text-[11px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(friendsEventsOn() ? '遊んでいる曲・育てているモンスター・最近のできごとも見えます。' : '遊んでいる曲や、育てているモンスターも見えます。')}<br/>{jaWrap('切にすると、「ログイン中」とだけ出ます。')}</p>
    </div>);
}
// 一覧にいるフレンドが、いま観戦・参加・訪問できるかを聞く部品(何も描かない)。そのあそびにいる人がいる時だけつなぐ。変わった時だけ onLive で渡す
function FriendLiveProbe({ ids, beat, card, life, onLive }) {
  const [rooms, setRooms] = React.useState([]), [plays, setPlays] = React.useState([]);
  // カードのスターターをまだ受け取っていない人は、観戦の画面へ行けないので「観戦」を出さない
  const [starter, setStarter] = React.useState(false), cardOn = card && starter;
  React.useEffect(() => { let alive = true; if (card) void (async () => { try { const v = await storeGet(CARD_SAVE_KEYS.starter, null); if (alive) setStarter(!!cardNormalizeStarter(v)); } catch (error) { /* 読めなければ出さない */ } })(); return () => { alive = false; }; }, [card]);
  const watching = useCardWatchLive(cardOn), s = useAssistantLifeFriendState(), sent = React.useRef('');
  React.useEffect(() => {
    if (!beat) { setRooms([]); setPlays([]); return undefined; }
    const offs = [RHYTHM_MULTI.watchRooms('free', (list) => setRooms(Array.isArray(list) ? list : [])), RHYTHM_WATCH.listRooms((list) => setPlays(Array.isArray(list) ? list : []))];
    return () => offs.forEach((off) => off());
  }, [beat]);
  React.useEffect(() => { if (life && alfEnabled()) void (async () => { try { await ALF_STORE.load(); await alfFetchHouses(); } catch (error) { /* 家が読めなければ札を出さない */ } })(); }, [life]);
  const cards = {};
  if (cardOn) cardWatchLiveList(watching.seen, watching.now, new Set(ids)).filter((x) => x.friend >= 0 && x.eyes < CARD_WATCH_MAX).forEach((x) => x.p.forEach((y, side) => { if (y.bid && ids.includes(y.bid)) cards[y.bid] = { live: x, side }; }));
  const mine = (list) => list.filter((r) => ids.includes(r.hb)).map(({ code, n, hb }) => ({ code, n, hb }));
  const next = { rooms: mine(rooms), plays: mine(plays), cards, houses: life && alfEnabled() && s.ready ? ids.filter((id) => alfVisitBlockedText(id, '', s) === null) : [], roomMax: RHYTHM_MULTI_ROOM_MAX, inBeat: !!RHYTHM_MULTI.view(), inCard: CARD_PVP.get().phase !== 'idle' };
  React.useEffect(() => {
    const key = JSON.stringify([next.rooms, next.plays, Object.entries(cards).map(([id, c]) => [id, c.live.match, c.side]), next.houses, next.inBeat, next.inCard]);
    if (key !== sent.current) { sent.current = key; onLive(next); }
  });
  return null;
}
// 飛んだ先で入れたかを見張る部品(何も描かない・60-app が置く)。入れなかったら、その遊びをやめて onFail(理由)。入れたら onDone
//   ★戻すのは、飛んだ先の画面がまだ出ている時だけ。もう離れて別の遊びをしている人は連れ戻さず、入る前のつなぎをその場でやめる。
//   カードは、同じ CARD_TOP の中でデッキえらびなどへ移れるので、観戦の画面そのものが出ているかで見る。screen … いまの gameState
const FRIEND_JUMP_BEAT_SCREENS = Object.freeze(['RHYTHM_MODE_SELECT', 'RHYTHM_MULTI']);
const friendsJumpHere = (kind, screen) => (kind === 'cardWatch'
  ? screen === 'CARD_TOP' && !!document.querySelector('[data-card-watch],[data-card-watch-badge]') : FRIEND_JUMP_BEAT_SCREENS.includes(screen));
function FriendJumpGuard({ jump, screen, onDone, onFail }) {
  const screenRef = React.useRef(screen); screenRef.current = screen;
  React.useEffect(() => {
    const at = Date.now(); let seen = false, been = false;
    const read = () => {
      if (jump.kind === 'cardWatch') { const w = CARD_WATCH.get(); return w.phase === 'idle' ? null : { full: w.phase === 'full', none: w.phase === 'broken' || (w.phase === 'connecting' && !!w.error), in: w.phase === 'watching' || w.phase === 'over' }; }
      if (jump.kind === 'beatWatch') { const v = RHYTHM_WATCH.view(); return v && { full: v.phase === 'full', none: v.phase === 'none', in: v.phase !== 'connecting' }; }
      const v = RHYTHM_MULTI.view(); return v && { full: !!v.full, none: false, in: v.status === 'open' && v.members.filter((m) => !m.cpu).length > 1 };
    };
    const stop = () => {
      if (jump.kind === 'cardWatch') { CARD_WATCH.leave(); return; }
      if (jump.kind === 'beatWatch') RHYTHM_WATCH.stop(); else RHYTHM_MULTI.leave();
      mhBeatFriendJump('', '');
    };
    const timer = setInterval(() => {
      const state = read();
      if (seen && !state) { clearInterval(timer); onDone(); return; } // 入る前に、自分でやめた
      seen = seen || !!state;
      const here = friendsJumpHere(jump.kind, screenRef.current), away = been && !here; been = been || here;
      if (away && !(jump.kind === 'beatJoin' && state && state.in)) { clearInterval(timer); if (state) stop(); onDone(); return; } // 入る前に離れた(裏でつなぎ続けない)
      const answer = friendsJumpResult(jump.kind, state, Date.now() - at);
      if (!answer) return;
      clearInterval(timer);
      if (answer === 'ok') { onDone(); return; }
      stop();
      if (here || (!been && screenRef.current === 'FRIENDS')) onFail(answer); else onDone();
    }, 400);
    return () => clearInterval(timer);
  }, [jump]);
  return null;
}
const FRIENDS_RESULT_TEXT = Object.freeze({
  sent: ['フレンド申請を送りました。承認されるとフレンドになります', 'ok'],
  accepted: ['フレンドになりました!', 'ok'],
  already: ['この人とはもうフレンドです', 'info'],
  pending: ['すでに申請しています。返事を待ちましょう', 'info'],
  self: ['自分自身にはフレンド申請できません', 'warn'],
  notfound: ['そのフレンドコードの人が見つかりません。コードを確かめてください', 'warn'],
  'blocked-by-me': ['この人はブロック中です。申請するには、先にブロックを解除してください', 'warn'],
  unavailable: ['この人には申請できませんでした', 'warn'],
  full: [`フレンドがいっぱいです(${FRIENDS_MAX}人まで)。だれかを解除すると申請できます`, 'warn'],
  'their-full': ['相手のフレンドがいっぱいで、いまは成立できませんでした', 'warn'],
  limit: [`申請中の人が多すぎます(${FRIENDS_PENDING_MAX}人まで)。返事を待つか、取り消してください`, 'warn'],
  gone: ['この申請はもう変わっていました。一覧を更新しました', 'info'],
  declined: ['申請を断りました', 'info'],
  blocked: ['ブロックしました', 'info'],
  unblocked: ['ブロックを解除しました', 'info'],
  cancelled: ['申請を取り消しました', 'info'],
  removed: ['フレンドを解除しました', 'info'],
  moved: ['この端末では、フレンドの操作ができません。前の端末からもう1度引き継ぐか、前の端末が無いときは、お問い合わせ(サポート)へ連絡してください', 'warn'],
  notready: ['フレンド機能はただいま準備中です', 'warn'],
  error: ['通信がうまくいきませんでした。少し待ってからもう1度試してください', 'warn'],
});
const FRIENDS_TONE_CLASS = Object.freeze({
  ok: 'border-emerald-400/60 bg-emerald-950/50 text-emerald-100',
  info: 'border-sky-400/50 bg-sky-950/40 text-sky-100',
  warn: 'border-amber-400/60 bg-amber-950/40 text-amber-100',
});

// 「2026-09-01」→「2026年9月1日」
const friendsDayText = (day) => {
  const m = typeof day === 'string' ? day.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  return m ? `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日` : '';
};
// requestCount … 届いている申請の件数(あれば最初に「申請」のタブを開く)
// onIncomingCount … 読み込み直したあと、届いている申請の数を知らせる(HOME・プロフィールのバッジを合わせるため)
// onOpenMonsterDetail … 好きなモンスターの詳細を開く(ランキングの詳細と同じ画面)
// onJump(jump, id) … その人の遊びへ飛ぶ(60-app)。飛べなかった理由の文を返すと、その人のページを開いて知らせる
// arrive … 飛んだ先で入れずに戻ってきた { id, text }。その人のページを開いて理由を出し、onArrived で空にしてもらう(同じ知らせを2度出さない)
// onCardShareGo … フレンドのデッキの札の「このデッキと戦う」(95 の CardShareDeckActions)から MFバトルカードへ移る(60-app)
function FriendsScreen({ resolveIconUrl, target = null, requestCount = 0, onBack, onTargetHandled, onIncomingCount, onOpenMonsterDetail, onCardShareGo = null, onJump = null, arrive = null, onArrived = null, underworldOpen = false, openSetting = false, onSettingOpened = null, voice = null }) {
  const [tab, setTab] = React.useState(openSetting ? 'add' : Number(requestCount) > 0 ? 'requests' : 'friends');
  // 一覧 → フレンドのプロフィール → 戻る で、一覧がいちばん上に戻っていた(2026-10-30 社長「フレンドをタップして戻ったら1番上に戻るから記憶するようにして」)。
  // 押す前の位置と押した人を覚えておき、戻ったらその位置へ。読み直しで並びが変わって押した人が見えなければ、その人が見える所まで動かす
  const listScrollRef = React.useRef(null);
  const listScrollMemoRef = React.useRef({ top: 0, rowId: null });
  const [phase, setPhase] = React.useState('loading');   // loading / ready / notready / noid / error
  const [selfId, setSelfId] = React.useState('');
  const [myCode, setMyCode] = React.useState('');
  const [groups, setGroups] = React.useState({ friends: [], incoming: [], outgoing: [], blocked: [] });
  const [profiles, setProfiles] = React.useState({});
  const [summaries, setSummaries] = React.useState({});     // フレンドに見せる情報(いまの場所・プレイ時間・最高絆Lvなど)
  const [playOf, setPlayOf] = React.useState({});           // 遊びごとのプレイ時間。開いた人の分だけ読む。見せていない人・読めない時は無い
  const [codeInput, setCodeInput] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [inviteTry, setInviteTry] = React.useState(0);   // 招待リンクの相手をもう1度確かめた回数
  const [codeNotice, setCodeNotice] = React.useState(null); // コードで申請した結果。押したボタンのすぐ下に出す { text, tone, sent }
  const codeNoticeRef = React.useRef(null);
  const [notice, setNotice] = React.useState(null);      // { text, tone }
  const [selected, setSelected] = React.useState(null);  // フレンドのプロフィールを開いているとき { otherId, ... }
  const [summary, setSummary] = React.useState({ status: 'idle', entry: null });
  const [confirm, setConfirm] = React.useState(null);    // { kind: 'remove'|'block', otherId }
  // 申請の相手。ランキングから来たときは breederId が入っている。招待リンクから来たときは code だけなので、読み込みのあとで引き当てる
  const [targetAsk, setTargetAsk] = React.useState(target && target.breederId ? target : null);
  const [notes, setNotes] = React.useState({});             // フレンドごとのメモ(自分だけ・端末だけに覚える。12文字まで)
  const [noteEdit, setNoteEdit] = React.useState(null);     // { id, text }(メモを書き換え中)
  const [recent, setRecent] = React.useState([]);           // 最近いっしょに遊んだ人(みんなで対戦で同じ部屋にいた人。端末だけに覚える)
  const [myBest, setMyBest] = React.useState(null);         // 自分のモンヒロビートの記録(スコア勝負で比べるため。読むだけ)
  const [favorites, setFavorites] = React.useState([]);   // お気に入りのフレンド(端末だけに覚える。サーバーには送らない)
  const [query, setQuery] = React.useState('');
  const [profileTab, setProfileTab] = React.useState('overview');   // フレンドのプロフィールの中のタブ(概要 / バトル / 曲 / 集めたもの)
  const aliveRef = React.useRef(true);
  React.useEffect(() => () => { aliveRef.current = false; }, []);
  React.useEffect(() => {
    let cancelled = false;
    Promise.resolve(storeGet(FRIEND_FAVORITES_KEY, [], false)).then((saved) => {
      if (!cancelled && aliveRef.current) setFavorites(friendsNormalizeFavorites(saved));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const savedNotes = friendsNormalizeNotes(await storeGet(FRIEND_NOTES_KEY, {}, false));
        const savedRecent = friendsNormalizeRecent(await storeGet(FRIEND_RECENT_KEY, [], false));
        const best = await loadRhythmBestRecordsNow();
        if (cancelled || !aliveRef.current) return;
        setNotes(savedNotes); setRecent(savedRecent); setMyBest(best);
        // 最近遊んだ人の最新の名前・アイコンも読んでおく(読めなければ、覚えていた名前のまま出す)
        const found = await sbFetchFriendProfiles(savedRecent.map((e) => e.id));
        if (!cancelled && aliveRef.current) setProfiles((prev) => ({ ...found, ...prev }));
      } catch (error) { /* 読めなくても、一覧そのものは出す */ }
    })();
    return () => { cancelled = true; };
  }, []);
  const saveNote = (id, text) => {
    const clean = friendsCleanNote(text);
    const put = (map) => { const next = { ...map }; if (clean) next[id] = clean; else delete next[id]; return next; };
    setNotes(put);
    setNoteEdit(null);
    // 端末の中身を読み直してから、この人の分だけ替えて書く(ほかの人のメモは減らさない)
    Promise.resolve(storeGet(FRIEND_NOTES_KEY, {}, false)).then((saved) => storeSet(FRIEND_NOTES_KEY, friendsNormalizeNotes(put(friendsNormalizeNotes(saved))), false)).catch(() => {});
  };
  // 招待リンクから来たとき(?friend=コード): コードの持ち主を引き当てて、申請の確認を出す
  React.useEffect(() => {
    if (!target || !target.code || target.breederId || phase !== 'ready' || !selfId) return undefined;
    let cancelled = false;
    (async () => {
      let id = null, look = {};
      setNotice(null);
      try {
        id = await sbFindBreederIdByCode(target.code);
        if (id && id !== selfId) look = await sbFetchFriendProfiles([id]);
      } catch (error) {
        // 通信の失敗は「コードが違う」と分ける。招待は片づけずに残し、その場でもう1度確かめられるようにする
        if (cancelled || !aliveRef.current) return;
        if (error && error.notReady) { if (typeof onTargetHandled === 'function') onTargetHandled(); say('notready'); return; }
        setNotice({ text: '通信が切れて、招待の相手を確かめられませんでした', tone: 'warn', retryInvite: true });
        return;
      }
      if (cancelled || !aliveRef.current) return;
      if (typeof onTargetHandled === 'function') onTargetHandled();
      if (!id) { say('notfound'); setTab('add'); return; }
      if (id === selfId) { say('self'); setTab('add'); return; }
      setTargetAsk({ breederId: id, userName: (look[id] || {}).userName || '名無しのブリーダー' });
    })();
    return () => { cancelled = true; };
  }, [phase, selfId, inviteTry]);
  const toggleFavorite = (id) => {
    const on = !favorites.includes(id);
    const put = (list) => { const rest = list.filter((x) => x !== id); return on ? friendsNormalizeFavorites([id, ...rest]) : rest; };
    setFavorites(put);
    // 端末の中身を読み直してから、この人の分だけ替えて書く
    Promise.resolve(storeGet(FRIEND_FAVORITES_KEY, [], false)).then((saved) => storeSet(FRIEND_FAVORITES_KEY, put(friendsNormalizeFavorites(saved)), false)).catch(() => {});
  };

  const say = (key) => {
    const pair = FRIENDS_RESULT_TEXT[key] || FRIENDS_RESULT_TEXT.error;
    setNotice({ text: pair[0], tone: pair[1] });
  };
  // 一覧と相手の見た目を読み直す。送った・返した直後にも呼ぶ
  const reload = React.useCallback(async (idOverride) => {
    const id = idOverride || selfId;
    if (!id) return;
    if (voice) voice.refresh(); // 待たない(読めなくても一覧は出す)
    // 自分のコード。初回に取れなかった時も、読み直しのたびに取り直す(取れていれば控えから返るので、通信は増えない)
    try {
      const code = await sbEnsureFriendCode(id);
      if (!aliveRef.current) return;
      if (code) setMyCode(code);
    } catch (error) {
      if (!aliveRef.current) return;
      if (error && error.notReady) { setPhase('notready'); return; }
      console.error('[friends]', error && error.message ? error.message : error);
    }
    try {
      const rows = await sbFetchFriendLinks(id);
      const next = friendsGroup(id, rows);
      const ids = [...next.friends, ...next.incoming, ...next.outgoing, ...next.blocked].map((view) => view.otherId);
      const [found, foundSummaries] = await Promise.all([
        sbFetchFriendProfiles(ids),
        sbFetchFriendSummaries(next.friends.map((view) => view.otherId)),
      ]);
      if (!aliveRef.current) return;
      setGroups(next);
      setProfiles((prev) => ({ ...prev, ...found }));
      setSummaries((prev) => ({ ...prev, ...foundSummaries }));
      if (typeof onIncomingCount === 'function') onIncomingCount(next.incoming.length);
      setPhase('ready');
    } catch (error) {
      if (!aliveRef.current) return;
      if (error && error.notReady) setPhase('notready');
      else { console.error('[friends]', error && error.message ? error.message : error); setPhase('error'); }
    }
  }, [selfId]);
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const id = await ensureBreederId();
      if (cancelled || !aliveRef.current) return;
      if (!id) { setPhase('noid'); return; }
      setSelfId(id);
      await reload(id);
    })();
    return () => { cancelled = true; };
  }, []);

  const lookOf = (id) => profiles[id] || { userName: '名無しのブリーダー', icon: null, profileFrame: PROFILE_FRAME_NONE_ID, lastSeenAt: 0 };
  const avatar = (id, sizeClass, emojiClass = 'text-base') => {
    const look = lookOf(id);
    const url = resolveIconUrl ? resolveIconUrl(look.icon) : null;
    return url
      // 枠ごと同じ四角に収める(fit)・小さい版の枠(small)。枠のある人だけ大きく見えて名前や時刻にかぶらないように(2026-10-21 社長「フレームのサイズ感微妙？」)
      ? (homeRefreshOn() ? <RfbAvatar px={sizeClass === 'h-full w-full' ? 280 : 150} src={url} id={look.icon} frameId={look.profileFrame} fit small className={`${sizeClass} shrink-0`}/> : <ProfileAvatar src={url} id={look.icon} frameId={look.profileFrame} fit small className={`${sizeClass} shrink-0`}/>)
      : <ProfileAvatar frameId={look.profileFrame} fit small className={`${sizeClass} shrink-0`}
          fallback={<span className={`flex h-full w-full items-center justify-center rounded-full bg-slate-800 ${emojiClass}`}>👤</span>}/>;
  };
  const run = async (task, { thenReload = true, tell = say } = {}) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await task();
      if (!aliveRef.current) return;
      tell(result);
      if (result === 'accepted' && typeof rewardFxCard === 'function') rewardFxCard({ title: 'フレンドになりました', se: 'regist', rows: [{ name: 'フレンドの一覧に加わりました', amount: '', mark: 'friend' }] });
      if (thenReload) await reload();
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  };
  const tellCode = (key) => {
    const pair = FRIENDS_RESULT_TEXT[key] || FRIENDS_RESULT_TEXT.error;
    setNotice(null);
    setCodeNotice({ text: pair[0], tone: pair[1], sent: key === 'sent' || key === 'pending' });
  };
  // 結果は押したボタンのすぐ下に出し、見えていなければ一覧の箱だけを送る
  React.useLayoutEffect(() => {
    const box = listScrollRef.current, el = codeNoticeRef.current;
    if (!codeNotice || !box || !el) return;
    const over = el.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 12;
    if (over > 0) box.scrollTop += over;
  }, [codeNotice]);
  const sendByCode = () => run(async () => {
    const code = friendsNormalizeCode(codeInput);
    if (!code) return 'notfound';
    if (code === myCode) return 'self';
    let found = null;
    try { found = await sbFindBreederIdByCode(code); } catch (error) {
      return error && error.notReady ? 'notready' : 'error';
    }
    if (!found) return 'notfound';
    const result = await sbSendFriendRequest(selfId, found);
    if (result === 'sent' || result === 'accepted') setCodeInput('');
    return result;
  }, { tell: tellCode });
  const sendToTarget = () => run(async () => {
    const id = targetAsk && targetAsk.breederId;
    setTargetAsk(null);
    if (typeof onTargetHandled === 'function') onTargetHandled();
    return sbSendFriendRequest(selfId, id);
  });
  const respond = (otherId, action) => run(() => sbRespondFriendRequest(selfId, otherId, action));
  const cancelRequest = (otherId) => run(() => sbCancelFriendRequest(selfId, otherId));
  const unblock = (otherId) => run(() => sbUnblockFriendUser(selfId, otherId));
  const doConfirmed = () => {
    const ask = confirm;
    setConfirm(null);
    if (!ask) return;
    setSelected(null);
    run(async () => {
      const result = await (ask.kind === 'remove' ? sbRemoveFriend(selfId, ask.otherId) : sbBlockFriendUser(selfId, ask.otherId));
      if (voice && (result === 'removed' || result === 'blocked')) voice.drop(ask.otherId);
      return result;
    });
  };
  React.useLayoutEffect(() => {
    if (selected) return;
    const box = listScrollRef.current, memo = listScrollMemoRef.current;
    if (!box || !memo.rowId) return;
    box.scrollTop = memo.top;
    const row = [...box.querySelectorAll('[data-friend-row]')].find((el) => el.getAttribute('data-friend-row') === memo.rowId);
    if (row) {
      const b = box.getBoundingClientRect(), r = row.getBoundingClientRect();
      // 一覧の箱だけを動かす(scrollIntoView は外側の画面まで動かすので使わない。viewport-height-check)
      if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += (r.top - b.top) - (b.height - r.height) / 2;
    }
  }, [selected]);
  // 助手の知らせから来た時は、「いまの状態をフレンドに見せる」が見える所まで一覧の箱を送る
  React.useLayoutEffect(() => {
    const box = listScrollRef.current, row = openSetting && phase === 'ready' && box ? box.querySelector('[data-friend-presence-setting]') : null;
    if (!row) return;
    box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
    if (onSettingOpened) onSettingOpened(); // 次にふつうに開いた時は、いつもの一覧から
  }, [phase]);
  const [live, setLive] = React.useState({});
  const [visitId, setVisitId] = React.useState('');   // 「訪ねる」で開いた人。ページを開くと、そのまま家へ入る
  const jumpTo = async (view, jump) => {
    if (busy) return;
    if (jump.kind === 'visit') { setVisitId(view.otherId); openProfile(view); return; }
    const why = onJump ? await onJump(jump, view.otherId) : '';
    if (why && aliveRef.current) { openProfile(view); setNotice({ text: why, tone: 'info' }); }
  };
  React.useEffect(() => {
    if (!arrive || phase !== 'ready') return;
    const view = groups.friends.find((x) => x.otherId === arrive.id);
    if (view) { openProfile(view); setNotice({ text: arrive.text, tone: 'info' }); }
    if (onArrived) onArrived();
  }, [arrive, phase]);
  const openProfile = async (view) => {
    // 一覧のどこを見ていたかを覚えておく(戻ったときにその位置へ戻す。画面を開いているあいだだけ・保存しない)
    listScrollMemoRef.current = { top: listScrollRef.current ? listScrollRef.current.scrollTop : 0, rowId: view && view.otherId ? view.otherId : null };
    setSelected(view);
    setProfileTab('overview');
    setSummary({ status: 'loading', entry: null });
    friendsFetchPlay(selfId, [view.otherId]).then((got) => { if (aliveRef.current && got) setPlayOf((cur) => ({ ...cur, [view.otherId]: got.f[view.otherId] || null })); });
    const entry = await sbFetchFriendRhythmSummary(view.otherId);
    if (aliveRef.current) setSummary({ status: 'done', entry });
  };
  // 招待リンク(開くだけでフレンド申請の確認が出る)。共有の窓が使えない端末では、リンクをコピーする
  const inviteLink = () => friendsInviteLink(typeof window !== 'undefined' ? window.location.href : '', myCode);
  const shareLink = async () => {
    const url = inviteLink();
    if (!url) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) { await navigator.share({ title: 'モンスターヒーロー', text: 'フレンドになろう！ このリンクを開くと申請できるよ', url }); return; }
      await navigator.clipboard.writeText(url);
      setNotice({ text: '招待リンクをコピーしました。LINEなどに貼って送ってください', tone: 'ok' });
    } catch (error) {
      if (error && error.name === 'AbortError') return;   // 共有をやめたときは何も言わない
      setNotice({ text: 'リンクを共有できませんでした。コードを伝えてください', tone: 'warn' });
    }
  };
  const requestRecent = (id) => run(() => sbSendFriendRequest(selfId, id));
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(myCode);
      setNotice({ text: 'フレンドコードをコピーしました', tone: 'ok' });
    } catch (error) {
      setNotice({ text: 'コピーできませんでした。コードを見ながら伝えてください', tone: 'warn' });
    }
  };

  const now = Date.now();
  const tabs = [
    { id: 'friends', label: <>フレンド <span className="whitespace-nowrap">{groups.friends.length}/{FRIENDS_MAX}</span></> },
    { id: 'requests', label: '申請', badge: groups.incoming.length },
    { id: 'add', label: '追加' },
  ];
  const btn = 'min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 disabled:opacity-40';
  const noticeBox = notice && (
    <div role="status" className={`mb-2 shrink-0 rounded-xl border px-3 py-2 text-[11px] font-bold leading-relaxed ${FRIENDS_TONE_CLASS[notice.tone] || FRIENDS_TONE_CLASS.info}`}>{notice.text}
      {notice.retryInvite && <button type="button" data-friend-invite-retry onClick={() => setInviteTry((n) => n + 1)} className={`${btn} mt-2 w-full border-amber-300/60 bg-amber-500/20 text-amber-50`}>もう1度確かめる</button>}</div>
  );

  // ---- 状態が整っていないとき ----
  if (phase !== 'ready') {
    const lines = phase === 'loading' ? ['フレンドを読み込んでいます…']
      : phase === 'notready' ? ['フレンド機能はただいま準備中です', 'しばらくしてからもう1度開いてください']
      : phase === 'noid' ? ['この端末ではフレンドを使えません', 'セーブデータを保存できる状態で開いてください']
      : ['フレンドを読み込めませんでした', '通信を確かめて、もう1度開いてください'];
    return (
      <div data-mh-screen data-rfb={homeRefreshOn() ? 'friends' : undefined} data-friends-phase={phase} className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="フレンド" accent="text-pink-300" onBack={onBack} backLabel="プロフィールへ戻る"/>
        <ScreenEmpty emoji={homeRefreshOn() ? <GameMark id={phase === 'loading' ? 'rest' : 'friend'} size={44}/> : phase === 'loading' ? '⏳' : '🤝'} lines={lines}
          action={phase === 'error' ? <button type="button" onClick={() => { setPhase('loading'); reload(); }} className={`${btn} w-full border-white/20 bg-slate-800 text-slate-200`}>もう1度読み込む</button> : null}/>
      </div>
    );
  }

  // ---- フレンドのプロフィール ----
  if (selected) {
    const look = lookOf(selected.otherId);
    const entry = summary.entry;
    return (
      <div data-mh-screen data-rfb={homeRefreshOn() ? 'friends' : undefined} data-friends-profile className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="フレンドのプロフィール" accent="text-pink-300" onBack={() => { setVisitId(''); setSelected(null); }} backLabel="フレンド一覧へ戻る"/>
        <div className={`${SCREEN_LIST_CLASS} pb-4`}>
          {noticeBox}
          {(() => {
            const sum = summaries[selected.otherId] || null;
            const seen = friendsPresenceText(sum ? sum.place : null, Math.max(sum ? sum.updatedAt : 0, look.lastSeenAt || 0), now, sum ? sum.records : null);
            const monName = (id) => (id && ALL_PLAYER_MONSTERS[id] ? ALL_PLAYER_MONSTERS[id].name : '');
            const fav = sum && sum.favorite ? sum.favorite : null;
            const play = sum && sum.playSeconds != null && playOf[selected.otherId] ? playtimeContentView({ friend: playOf[selected.otherId] }, sum.playSeconds * 1000) : null; // 遊びごとのプレイ時間
            const favBase = fav ? ALL_PLAYER_MONSTERS[fav.monsterId] : null;
            const favFace = favBase ? friendsFaceIconOf(fav.monsterId) : null;
            // 記録の「たたみ」の見出し。押した行だけ開き、もう一度押すと閉じる
            const fold = (id, label) => (
              <button type="button" data-friend-fold={id} aria-expanded={profileTab === id} onClick={() => setProfileTab(profileTab === id ? '' : id)}
                className={`mt-2 flex w-full min-h-[48px] items-center gap-2 rounded-xl border px-3 text-left active:scale-[.98] ${profileTab === id ? 'border-amber-400/70 bg-amber-950/30' : 'border-white/10 bg-slate-900/60'}`}>
                <b className="min-w-0 flex-1 text-[13px] font-black text-white">{label}</b>
                <span className="shrink-0 text-[12px] font-black text-amber-300" aria-hidden="true">{profileTab === id ? '▲' : '▼'}</span>
              </button>);
            const recordsMissing = (
              <div className={`${SCREEN_PANEL_FLAT_CLASS} mt-2`} data-friend-records-missing>
                <p className="text-[11px] font-bold leading-relaxed text-slate-400">この人の記録のまとめは、まだ見られません。相手がゲームを開き直すと出ます。</p>
              </div>);
            const stat = (label, value, sub, color) => (
              <div className="min-w-0"><dt className="text-[9px] font-bold text-slate-400">{label}</dt>
                <dd className={`truncate text-sm font-black ${color}`}>{value}</dd>
                {sub ? <dd className="truncate text-[9px] font-bold text-slate-500">{sub}</dd> : null}</div>);
            const buddy = homeRefreshOn(), view = buddy ? friendsNowView(sum ? sum.place : null, sum ? sum.records : null, seen) : null;
            return (<>
              {view && <section data-friend-now className="rfb-me-card rfb-buddy fn-stage"><style>{FRIEND_NOW_CSS}</style>
                <img className="bg" src={view.bg} alt="" draggable={false} style={{ objectPosition: view.pos }}/>
                <div className="rfb-me-stage"><span className="rfb-me-face">{avatar(selected.otherId, 'h-full w-full', 'text-4xl')}</span><FriendNowArt view={view} favorite={fav ? fav.monsterId : null} big/></div>
                <div className="fn-now"><em data-friend-presence="online" data-friend-presence-auto={seen.auto ? '1' : undefined} className={seen.auto ? 'idle' : undefined}>● {view.what}</em>{view.long ? <b style={JA_WRAP_STYLE}>{jaWrap(view.long)}</b> : null}{view.extra ? <small data-friend-presence-sub={seen.idle ? '' : undefined}>{view.extra}</small> : null}</div>
              </section>}
              {buddy && !view && <section className="rfb-me-card rfb-buddy">
                <img className="bg" src="images/home-refresh/home/profile-stage.webp" alt="" draggable={false}/>
                <div className="rfb-me-stage"><span className="rfb-me-face">{avatar(selected.otherId, 'h-full w-full', 'text-4xl')}</span>
                  <span className={`rfb-me-mon${favBase ? '' : ' none'}`}>{favBase ? <RfbArt src={favBase.imgUrl || favBase.iconUrl} maxHeight={120} className="mon"/> : <GameMark id="paw" size={54}/>}
                    <span className="plate"><small>好きなモンスター</small>{favBase ? <><b>{fav.name || favBase.name}</b><em><GameMark id="bond" size={13}/>絆Lv.{Number(fav.bondLevel) || '—'}</em></> : <b>まだ<wbr/>選んでいません</b>}</span></span></div>
              </section>}
              <div className={`${SCREEN_PANEL_CLASS} flex flex-col items-center gap-2 text-center ${buddy ? 'rfb-buddy-name' : 'py-5'}`}>
                {!buddy && avatar(selected.otherId, 'h-20 w-20', 'text-4xl')}
                <b className="max-w-full truncate text-lg font-black text-white">{look.userName}</b>
                {!view && <span data-friend-presence={seen.online ? 'online' : 'offline'} data-friend-presence-auto={seen.auto ? '1' : undefined} className={`text-[11px] font-black ${seen.auto ? 'text-amber-300' : seen.online ? 'text-emerald-300' : 'text-slate-400'}`}>{seen.online ? '● ' : ''}{(seen.long || seen.text)}</span>}
                {!view && seen.sub ? <span data-friend-presence-sub className="text-[10px] font-bold text-slate-400">{seen.sub}</span> : null}
                {sum && sum.message ? <p data-friend-message className="max-w-full break-words rounded-xl bg-black/30 px-3 py-1.5 text-[12px] font-bold leading-snug text-pink-100">「{sum.message}」</p> : null}
                <NewyearFriendPaper records={sum ? sum.records : null} now={now}/>
                {noteEdit && noteEdit.id === selected.otherId ? (
                  <div data-friend-note-form className="flex w-full max-w-[280px] gap-1">
                    <input type="text" data-friend-note-input value={noteEdit.text} maxLength={FRIEND_NOTE_MAX} autoComplete="off" spellCheck={false} aria-label="フレンドのメモ"
                      onChange={(event) => setNoteEdit({ id: noteEdit.id, text: event.target.value })} placeholder="あだ名・メモ"
                      className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-center text-[13px] font-bold text-white placeholder:text-slate-600"/>
                    <button type="button" data-friend-note-save onClick={() => saveNote(noteEdit.id, noteEdit.text)} className={`${btn} shrink-0 px-3 border-emerald-400/60 bg-emerald-500/20 text-emerald-100`}>保存</button>
                    <button type="button" aria-label="メモをやめる" onClick={() => setNoteEdit(null)} className={`${btn} shrink-0 px-3 border-white/20 bg-slate-800 text-slate-200`}>×</button>
                  </div>
                ) : (
                  <button type="button" data-friend-note-edit onClick={() => setNoteEdit({ id: selected.otherId, text: notes[selected.otherId] || '' })}
                    className="max-w-full truncate rounded-full border border-amber-400/40 bg-amber-950/30 px-3 py-1 text-[11px] font-black text-amber-200 active:scale-95">{buddy ? '' : '📝 '}{notes[selected.otherId] || 'メモを書く（自分だけに見えます）'}</button>
                )}
              </div>
              {/* 見せる札(2026-10-29 社長が案Bを選んだ)。自分のプロフィールと同じ形で、好きなモンスターとバトルカードのデッキを横に2枚。
                  デッキの札(95 の CardShareDeckTile)は、札の下に「このデッキと戦う」「借りる」を持つ。登録していない人は出さない */}
              <FriendVoicePanel key={selected.otherId} voice={voice} otherId={selected.otherId} now={now}/>
              <FriendEventList events={sum ? sum.events : null} now={now} underworldOpen={underworldOpen}/>
              <div className="mt-3 mb-1"><ScreenSectionLabel>見せる欄</ScreenSectionLabel></div>
              <div className="grid grid-cols-2 gap-2 items-start">
                <div data-friend-favorite className="flex min-h-[132px] flex-col items-start gap-1 rounded-2xl border-2 border-amber-600/60 bg-indigo-950/50 p-2">
                  <small className="text-[10px] font-black text-amber-300">好きなモンスター</small>
                  {!favBase && <p className="text-[11px] font-bold text-slate-400">まだ選んでいません</p>}
                  {favBase && (<>
                    {buddy ? null : favFace ? <ProfileAvatar src={favFace.src} id={favFace.id} className="h-14 w-14 shrink-0"/> : <span className="flex h-14 w-14 shrink-0 items-center justify-center text-3xl">❓</span>}
                    <b className="block w-full break-words text-[13px] font-black leading-tight text-white">{fav.name || favBase.name}</b>
                    <small className="block text-[10px] font-bold text-pink-300">絆Lv.{Number(fav.bondLevel) || '—'}{fav.power ? `　総合力 ${Number(fav.power).toLocaleString()}` : ''}</small>
                    {fav.detail && typeof onOpenMonsterDetail === 'function' && (
                      <button type="button" data-friend-favorite-detail onClick={() => onOpenMonsterDetail({ baseId: fav.monsterId, monsterId: fav.monsterId, name: fav.name || favBase.name, bondLevel: Number(fav.bondLevel) || 0, detail: fav.detail, colors: Array.isArray(fav.colors) ? fav.colors : [] })}
                        className={`${btn} mt-auto w-full px-3 border-indigo-400/60 bg-indigo-500/20 text-indigo-100`}>詳細 ›</button>
                    )}
                  </>)}
                </div>
                {typeof CardShareDeckTile === 'function' && <CardShareDeckTile mode="friend" breederId={selected.otherId}/>}
              </div>
              {/* 札の下(2枚並びの外・全幅)に「このデッキと戦う」「借りる」。登録していない人は出ない(95 の CardShareDeckActions) */}
              {typeof CardShareDeckActions === 'function' && <div className="mt-2"><CardShareDeckActions breederId={selected.otherId} onGo={onCardShareGo}/></div>}
              {/* 「🏘 家へ遊びに行く」(56-assistant-life-friend の AssistantLifeFriendProfileVisit・2026-11-08 社長)。助手ライフが開いていない人には出ない */}
              {typeof AssistantLifeFriendProfileVisit === 'function' && <AssistantLifeFriendProfileVisit friendId={selected.otherId} friendName={look.userName} autoOpen={visitId === selected.otherId} onAutoOpened={() => setVisitId('')}/>}
              {/* ビートクエストの今の隊(39-beat-quest-visit.jsx・r1226-920)。届いていない人・見せない人には出ない */}
              <BeatQuestVisitCard self={selfId} target={{ id: selected.otherId, name: look.userName, face: avatar(selected.otherId, 'h-full w-full', 'text-2xl'), best: 0 }}/>
              {/* 記録は1行ずつにたたむ(2026-10-29 案B。前はタブ4つ)。押した行だけ開く。もう一度押すと閉じる */}
              {fold('overview', '遊んだ記録')}
              {profileTab === 'overview' && (<>
              <div className={`${SCREEN_PANEL_FLAT_CLASS} mt-1`}>
                {!sum && <p className="text-[11px] font-bold text-slate-400">この人はまだ記録を公開していません（ゲームを開き直すと出ます）</p>}
                {sum && (
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                    {stat('プレイ時間', sum.playSeconds != null ? friendsPlaytimeText(play ? play.total / 1000 : sum.playSeconds) : '—', null, 'text-sky-200')}
                    {stat('遊びはじめ', friendsDayText(sum.startedOn) || '—', sum.startedOn ? 'プレイ時間の記録開始日' : null, 'text-sky-200')}
                    {stat('最高絆Lv', sum.bestBond != null ? `Lv.${sum.bestBond}` : '—', monName(sum.bestBondMon), 'text-pink-200')}
                    {stat('最高総合力', sum.bestPower != null ? Number(sum.bestPower).toLocaleString() : '—', monName(sum.bestPowerMon), 'text-amber-200')}
                  </dl>
                )}
              </div>
              {play && <><div className="mt-3 mb-2"><ScreenSectionLabel>遊びごとのプレイ時間</ScreenSectionLabel></div>
                <PlaytimeContents view={play}/></>}
              <div className="mt-3"><ScreenSectionLabel>モンヒロビートの記録</ScreenSectionLabel></div>
              <div className={`${SCREEN_PANEL_FLAT_CLASS} mt-1`}>
                {summary.status === 'loading' && <p className="text-[11px] font-bold text-slate-400">読み込んでいます…</p>}
                {summary.status === 'done' && !entry && <p className="text-[11px] font-bold text-slate-400">まだ記録がありません</p>}
                {entry && (
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    <div><dt className="text-[9px] font-bold text-slate-400">ブリーダーLv.</dt><dd className="text-sm font-black text-indigo-200">{entry.level > 0 ? entry.level : '—'}</dd></div>
                    <div><dt className="text-[9px] font-bold text-slate-400">合計スコア</dt><dd className="text-sm font-black text-amber-200">{Number(entry.totalScore).toLocaleString()}</dd></div>
                    <div><dt className="text-[9px] font-bold text-slate-400">遊んだ曲数</dt><dd className="text-sm font-black text-pink-200">{entry.songCount}曲</dd></div>
                  </dl>
                )}
              </div>
              </>)}
              {fold('battle', 'バトル')}
              {profileTab === 'battle' && !(sum && sum.records) && recordsMissing}
              {profileTab === 'battle' && sum && sum.records && (() => {
                const labels = friendsBattleModeLabels();
                const rows = sum.records.battle.filter((e) => labels[e.id]);
                return (
                  <div data-friend-battle className="mt-2 flex flex-col gap-2">
                    {/* MFバトルカードの戦績(ランキングの表を、その人のブリーダーの番号で読むだけ。記録が無ければ出さない。90-card-rank.jsx) */}
                    <CardBattleStatsFriend breederId={selected.otherId}/>
                    {rows.length === 0 && <p className="px-1 py-4 text-center text-[11px] font-bold text-slate-500">まだバトルの記録がありません</p>}
                    {rows.map((e) => (
                      <div key={e.id} className={`${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2`}>
                        {homeRefreshOn() ? <GameMark id={RFB_MODE_MARK(e.id)} size={24}/> : <span className="text-xl" aria-hidden="true">{labels[e.id].emoji}</span>}
                        <b className="min-w-0 flex-1 truncate text-[12px] font-black text-white">{labels[e.id].label}</b>
                        <strong className="shrink-0 text-[13px] font-black text-amber-200">{e.k === 'w' ? `WAVE ${e.v.toLocaleString()}` : `${e.v.toLocaleString()} pt`}</strong>
                      </div>))}
                    <p className="px-1 text-[10px] font-bold text-slate-500">モード別の、1番良い記録です。</p>
                  </div>);
              })()}
              {fold('songs', '曲のベスト')}
              {profileTab === 'songs' && !(sum && sum.records) && recordsMissing}
              {profileTab === 'songs' && sum && sum.records && (() => {
                const flagText = ['', 'フルコンボ', 'オールエクセレント', 'オールマーベラス'];
                const cmp = friendsCompareScores(sum.records.rhythm.songs, myBest);
                const songs = cmp.map((e) => ({ e, song: RHYTHM_SONGS.find((x) => x.songId === e.s) })).filter((x) => x.song);
                const wins = songs.filter((x) => x.e.result === 'win').length;
                const loses = songs.filter((x) => x.e.result === 'lose').length;
                const draws = songs.filter((x) => x.e.result === 'draw').length;
                const resultStyle = { win: 'bg-emerald-500/25 text-emerald-200', lose: 'bg-rose-500/25 text-rose-200', draw: 'bg-sky-500/25 text-sky-200', none: 'bg-slate-700/60 text-slate-300' };
                return (
                  <div data-friend-songs className="mt-2 flex flex-col gap-2">
                    <p className="px-1 text-[10px] font-black text-slate-400">遊んだ曲 {sum.records.rhythm.played}曲（スコアの高い順に{FRIEND_RECORD_SONG_MAX}曲まで）</p>
                    <RhythmAchievementPanel rows={sum.records.rhythm.ach} who="friend" />
                    {songs.length > 0 && (
                      <div data-friend-versus className={`${SCREEN_PANEL_FLAT_CLASS} text-center`}>
                        <small className="block text-[9px] font-bold text-slate-400">スコア勝負（同じ曲・同じ難易度で、自分と比べます）</small>
                        <b className="text-[14px] font-black text-white"><span className="text-emerald-300">{wins}勝</span>　<span className="text-rose-300">{loses}敗</span>{draws > 0 ? <span className="text-sky-300">　{draws}分</span> : null}</b>
                      </div>
                    )}
                    {songs.length === 0 && <p className="px-1 py-4 text-center text-[11px] font-bold text-slate-500">まだ曲の記録がありません</p>}
                    {songs.map(({ e, song }) => (
                      <div key={e.s} className={`${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2`}>
                        <div className="min-w-0 flex-1">
                          <b className="block truncate text-[12px] font-black text-white">{rhythmSongFullName(song)}</b>
                          <small className="block text-[9px] font-bold text-slate-400">{e.d}{e.f > 0 ? `　★${flagText[e.f]}` : ''}</small>
                        </div>
                        <div className="shrink-0 text-right">
                          <strong className="block text-[13px] font-black tabular-nums text-pink-200">{e.sc.toLocaleString()}</strong>
                          <small data-friend-versus-row={e.result} className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-black ${resultStyle[e.result]}`}>
                            {e.result === 'none' ? 'まだ遊んでいません' : e.result === 'win' ? `自分 ${e.mine.toLocaleString()}　勝ち +${e.diff.toLocaleString()}` : e.result === 'lose' ? `自分 ${e.mine.toLocaleString()}　あと${(-e.diff).toLocaleString()}点` : `自分 ${e.mine.toLocaleString()}　同点`}
                          </small>
                        </div>
                      </div>))}
                    <p className="px-1 text-[10px] font-bold text-slate-500">曲ごとに、相手が遊んだいちばん上の難易度の記録です。自分の同じ難易度の記録と比べています。</p>
                  </div>);
              })()}
              {fold('collection', '集めたもの')}
              {profileTab === 'collection' && !(sum && sum.records) && recordsMissing}
              {profileTab === 'collection' && sum && sum.records && (() => {
                const c = sum.records.collection;
                const cell = (label, value, color) => (
                  <div className={`${SCREEN_PANEL_FLAT_CLASS} text-center`}><dt className="text-[9px] font-bold text-slate-400">{label}</dt><dd className={`text-base font-black ${color}`}>{value}</dd></div>);
                return (
                  <dl data-friend-collection className="mt-2 grid grid-cols-2 gap-2">
                    {cell('マスモン', `${c.masu}体`, 'text-pink-200')}
                    {cell('図鑑', c.dexTotal > 0 ? `${c.dex} / ${c.dexTotal}` : `${c.dex}`, 'text-sky-200')}
                    {cell('超越したモンスター', `${c.transcended}体`, 'text-amber-200')}
                    {cell('転生したモンスター', `${c.reincarnated}体`, 'text-emerald-200')}
                    {cell('アイコン', `${c.icons}個`, 'text-indigo-200')}
                    {cell('フレーム', `${c.frames}個`, 'text-indigo-200')}
                  </dl>);
              })()}
            </>);
          })()}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => setConfirm({ kind: 'remove', otherId: selected.otherId })} className={`${btn} border-white/20 bg-slate-800 text-slate-200`}>フレンドを解除</button>
            <button type="button" disabled={busy} onClick={() => setConfirm({ kind: 'block', otherId: selected.otherId })} className={`${btn} border-rose-400/50 bg-rose-950/40 text-rose-200`}>ブロックする</button>
          </div>
        </div>
        {confirm && shellWindow(
          <ConfirmSheet
            title={confirm.kind === 'remove' ? `${look.userName}さんとのフレンドを解除しますか?` : `${look.userName}さんをブロックしますか?`}
            message={confirm.kind === 'remove' ? '解除しても、あとからもう1度申請できます。' : 'ブロックすると、フレンドが解除され、相手からの申請も届かなくなります。申請の画面からいつでも解除できます。'}
            confirmLabel={confirm.kind === 'remove' ? '解除する' : 'ブロックする'} danger
            onConfirm={doConfirmed} onCancel={() => setConfirm(null)}/>
        )}
      </div>
    );
  }

  // ---- 一覧(3つのタブ) ----
  // フレンドの一覧(お気に入り → ログイン中 → 最近開いた順。名前で絞り込める)
  const arranged = friendsArrangeList({ views: groups.friends, looks: profiles, summaries, favorites, query, nowMs: now, notes });
  const onlineCount = arranged.filter((row) => row.online).length;
  const person = (view, right, extra = null) => {
    const look = lookOf(view.otherId);
    const heard = extra && voice && voice.unheard.includes(view.otherId) ? FRIEND_VOICES[voice.data.f[view.otherId].got.kind] : null; // まだ見ていない声
    const dot = heard ? <span data-friend-voice-dot role="img" aria-label={`「${heard.label}」が届いています`} className="fv-dot"><GameMark id={heard.mark} size={16}/></span> : null;
    if (homeRefreshOn()) {
      const sum = summaries[view.otherId], seen = friendsPresenceText(sum ? sum.place : null, Math.max(sum ? sum.updatedAt : 0, look.lastSeenAt || 0), now, sum ? sum.records : null);
      const mon = extra && sum && sum.favorite ? ALL_PLAYER_MONSTERS[sum.favorite.monsterId] : null;
      const jump = extra && onJump ? friendsJumpOf(view.otherId, sum ? sum.place : null, sum ? sum.records : null, seen, live) : null;
      const scene = jump && jump.kind === 'beatJoin' ? friendsRoomView(jump) : extra ? friendsNowView(sum ? sum.place : null, sum ? sum.records : null, seen) : null;
      const Body = jump ? 'button' : React.Fragment, go = jump ? { type: 'button', className: 'fn-go', 'data-friend-jump': jump.kind, 'aria-label': `${look.userName}さん: ${scene.what} ${scene.main} ${jump.label}`,
        onClick: (event) => { event.stopPropagation(); jumpTo(view, jump); }, onKeyDown: (event) => event.stopPropagation() } : {};
      const tail = scene && scene.song && scene.song.subtitle && scene.main.endsWith(` ${scene.song.subtitle}`) ? scene.song.subtitle : ''; // 「short ver.」は途中で折らない
      const art = scene ? <FriendNowArt view={scene} favorite={mon ? sum.favorite.monsterId : null}/> : null;
      const main = scene ? scene.main.slice(0, scene.main.length - tail.length) : '', wave = scene && scene.song ? main.match(/^(.*\s)([～〜]\S+)(.*)$/) : null; // 「〜Bouquet」の「〜」だけを行の終わりに残さない
      if (scene) return (
        <div key={view.otherId} {...extra} className={`rfb-person fn-row flex cursor-pointer items-center${jump ? ' go' : ''}`}>
          <span className="fn-bg" aria-hidden="true" style={{ backgroundImage: `url(${scene.bg})`, backgroundPosition: scene.pos }}/>
          <span className="rfb-face on">{avatar(view.otherId, 'h-[58px] w-[58px]')}{dot}</span>
          <Body {...go}><span className="fn-t"><b className={String(look.userName || '').length > 7 ? 'long' : undefined}><NewyearFriendTag records={sum ? sum.records : null} now={now}/>{look.userName}</b>
            <em data-friend-presence="online" data-friend-presence-auto={seen.auto ? '1' : undefined} className={seen.auto ? 'idle' : undefined}><span>● {scene.what}</span>{scene.extra ? <i data-friend-presence-sub={seen.idle ? '' : undefined}>{scene.extra}</i> : null}</em>
            {scene.main ? <strong className={scene.main.length > 18 ? 'long' : undefined} style={JA_WRAP_STYLE}>{wave ? <>{jaWrap(wave[1])}<i>{wave[2]}</i>{wave[3]}</> : jaWrap(main)}{tail ? <i data-song-tail>{tail}</i> : null}</strong> : null}
            {notes[view.otherId] ? <small data-friend-note-label>{notes[view.otherId]}</small> : null}</span>
          {jump ? <span className="fn-side">{art}<i className={`fn-tag${jump.hot ? ' hot' : ''}`}>{jump.label}</i></span> : art}</Body>
          {right}
        </div>
      );
      // 閉じている人の行には、一番新しいできごとを1つだけ
      const latest = extra && !seen.online && sum ? friendsPickEvents(sum.events, now).slice(0, 1).map((e) => friendsEventView(e, underworldOpen))[0] : null;
      return (
        <div key={view.otherId} {...(extra || {})} className={`rfb-person flex items-center${extra ? ' cursor-pointer' : ''}${latest ? ' fn-ev' : ''}`}>
          <span className={`rfb-face${seen.online ? ' on' : ''}`}>{avatar(view.otherId, 'h-[58px] w-[58px]')}{dot}</span>
          <div className="rfb-who"><b><NewyearFriendTag records={sum ? sum.records : null} now={now}/>{look.userName}</b>
            {notes[view.otherId] ? <small data-friend-note-label className="block truncate font-bold text-amber-200">{notes[view.otherId]}</small> : null}
            <span data-friend-presence={seen.online ? 'online' : 'offline'} data-friend-presence-auto={seen.auto ? '1' : undefined} className={`block truncate font-bold ${seen.auto ? 'text-amber-300' : seen.online ? 'text-emerald-300' : 'text-slate-400'}`}>{seen.online ? '● ' : ''}{extra && friendsEventsOn() ? seen.text.replace(/^(.+)に開きました$/, 'ログイン $1') : seen.text}</span>
            {seen.sub ? <small data-friend-presence-sub className="block truncate font-bold text-slate-400">{seen.sub}</small> : null}</div>
          {mon && <span className="rfb-fav" aria-hidden="true"><RfbArt src={monsterSmallIconUrl(mon)} maxHeight={50}/></span>}
          {right}
          {latest ? <em data-friend-event-latest className="fn-latest"><b>{latest.brief.map((t) => <i key={t}>{t}</i>)}</b>
            <span className={latest.song ? 'song' : undefined}><i data-song-name={latest.song ? '' : undefined}>{latest.sub}</i><time>{friendsEventAgo(latest.at, now)}</time></span></em> : null}
        </div>
      );
    }
    return (
      <div key={view.otherId} {...(extra || {})} className={`${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2 ${extra ? 'cursor-pointer active:scale-[.99]' : ''}`}>
        {/* 行の高さ(62px)を変えずに 52px へ(上下の余白へ少しかぶせる・2026-12-20 社長「けっこうスペースあいてるから」) */}
        {avatar(view.otherId, 'h-[52px] w-[52px] -my-1')}
        <div className="min-w-0 flex-1">
          <b className="block truncate text-[12px] font-black text-white">{look.userName}</b>
          {notes[view.otherId] ? <small data-friend-note-label className="block truncate text-[9px] font-bold text-amber-200">📝 {notes[view.otherId]}</small> : null}
          {(() => {
            const sum = summaries[view.otherId];
            const seen = friendsPresenceText(sum ? sum.place : null, Math.max(sum ? sum.updatedAt : 0, look.lastSeenAt || 0), now, sum ? sum.records : null);
            return <><span data-friend-presence={seen.online ? 'online' : 'offline'} data-friend-presence-auto={seen.auto ? '1' : undefined} className={`block truncate text-[9px] font-bold ${seen.auto ? 'text-amber-300' : seen.online ? 'text-emerald-300' : 'text-slate-400'}`}>{seen.online ? '● ' : ''}{seen.text}</span>
              {seen.sub ? <span data-friend-presence-sub className="block truncate text-[8.5px] font-bold text-slate-400">{seen.sub}</span> : null}</>;
          })()}
        </div>
        {right}
      </div>
    );
  };
  return (
    <div data-mh-screen data-rfb={homeRefreshOn() ? 'friends' : undefined} data-friends-phase="ready" className={SCREEN_SHELL_CLASS}>
      {homeRefreshOn() && <style>{FRIEND_NOW_CSS}{FRIEND_VOICE_CSS}</style>}
      {homeRefreshOn() && onJump && tab === 'friends' && (() => {
        const at = (list) => groups.friends.some((v) => { const sum = summaries[v.otherId]; return sum && list.includes(sum.place) && now - sum.updatedAt < FRIENDS_ONLINE_MS; });
        const beat = at(['rhythm', 'multi', 'room', 'rhythmPlay']), card = at(['cardBattle']), life = at(['life']);
        return beat || card || life ? <FriendLiveProbe ids={groups.friends.map((v) => v.otherId)} beat={beat} card={card} life={life} onLive={setLive}/> : null;
      })()}
      <ScreenHead title="フレンド" accent="text-pink-300" onBack={onBack} backLabel="プロフィールへ戻る"/>
      <div className="mb-2 shrink-0"><AssistantBubble scene="friends" compact/></div>
      <ScreenTabs items={tabs} value={tab} onChange={(id) => { setTab(id); setCodeNotice(null); if (!(notice && notice.retryInvite)) setNotice(null); }}/>
      <div ref={listScrollRef} className={`${SCREEN_LIST_CLASS} pb-4`}>
        {noticeBox}
        {tab === 'friends' && (groups.friends.length === 0
          ? <ScreenEmpty emoji={homeRefreshOn() ? <GameMark id="friend" size={44}/> : '🤝'} lines={['まだフレンドがいません', '「追加」から、フレンドコードで申請してみましょう']}
              action={<button type="button" onClick={() => setTab('add')} className={`${btn} w-full border-pink-400/60 bg-pink-500/20 text-pink-100`}>フレンドを追加する</button>}/>
          : <div className="flex flex-col gap-2">
              {(groups.friends.length >= 6 || query) && (
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value.slice(0, 20))} data-friend-search
                  placeholder="名前で探す" aria-label="フレンドを名前で探す" autoComplete="off" spellCheck={false}
                  className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-[13px] font-bold text-white placeholder:text-slate-500"/>
              )}
              <p data-friend-online-count className="px-1 text-[10px] font-black text-slate-400">
                {onlineCount > 0 ? <span className="text-emerald-300">● ログイン中 {onlineCount}人</span> : 'ログイン中の人はいません'}
                <span className="ml-2 text-slate-500">／ ★でお気に入り(上に並びます)</span>
              </p>
              {arranged.length === 0 && <p className="px-1 py-6 text-center text-[11px] font-bold text-slate-500">「{query}」に当てはまるフレンドはいません</p>}
              {arranged.length === 0 && query && <button type="button" data-friend-search-clear onClick={() => setQuery('')} className={`${btn} w-full border-white/20 bg-slate-800 text-slate-200`}>検索をやめて全員を見る</button>}
              {arranged.map((row) => person(row.view, (
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" data-friend-star={row.favorite ? 'on' : 'off'} aria-pressed={row.favorite} aria-label={row.favorite ? 'お気に入りをやめる' : 'お気に入りにする'}
                    onClick={(event) => { event.stopPropagation(); toggleFavorite(row.view.otherId); }}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border text-lg active:scale-90 ${row.favorite ? 'border-amber-400/70 bg-amber-500/20 text-amber-300' : 'border-white/15 bg-black/30 text-slate-500'}`}>{row.favorite ? '★' : '☆'}</button>
                  {!homeRefreshOn() && <span aria-hidden="true" className="text-slate-500">›</span>}
                </div>),
                { role: 'button', tabIndex: 0, 'data-friend-row': row.view.otherId, onClick: () => openProfile(row.view),
                  onKeyDown: (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openProfile(row.view); } } }))}
            </div>)}
        {tab === 'requests' && (
          <div className="flex flex-col gap-3">
            <div>
              <ScreenSectionLabel>届いている申請</ScreenSectionLabel>
              {groups.incoming.length === 0
                ? <p className="px-1 py-2 text-[11px] font-bold text-slate-500">届いている申請はありません</p>
                : <div className="mt-1 flex flex-col gap-2">{groups.incoming.map((view) => person(view,
                    <div className="flex shrink-0 gap-1">
                      <button type="button" disabled={busy} onClick={() => respond(view.otherId, 'accept')} className={`${btn} px-3 border-emerald-400/60 bg-emerald-500/20 text-emerald-100`}>承認</button>
                      <button type="button" disabled={busy} onClick={() => respond(view.otherId, 'decline')} className={`${btn} px-3 border-white/20 bg-slate-800 text-slate-200`}>断る</button>
                      <button type="button" disabled={busy} onClick={() => respond(view.otherId, 'block')} className={`${btn} px-2 border-rose-400/50 bg-rose-950/40 text-rose-200`}>ブロック</button>
                    </div>))}</div>}
            </div>
            <div>
              <ScreenSectionLabel>送った申請</ScreenSectionLabel>
              {groups.outgoing.length === 0
                ? <p className="px-1 py-2 text-[11px] font-bold text-slate-500">返事を待っている申請はありません</p>
                : <div className="mt-1 flex flex-col gap-2">{groups.outgoing.map((view) => person(view,
                    <button type="button" disabled={busy} onClick={() => cancelRequest(view.otherId)} className={`${btn} shrink-0 px-3 border-white/20 bg-slate-800 text-slate-200`}>取り消す</button>))}</div>}
            </div>
            {groups.blocked.length > 0 && (
              <div>
                <ScreenSectionLabel>ブロック中</ScreenSectionLabel>
                <div className="mt-1 flex flex-col gap-2">{groups.blocked.map((view) => person(view,
                  <button type="button" disabled={busy} onClick={() => unblock(view.otherId)} className={`${btn} shrink-0 px-3 border-white/20 bg-slate-800 text-slate-200`}>解除する</button>))}</div>
              </div>
            )}
          </div>
        )}
        {tab === 'add' && (
          <div className="flex flex-col gap-3">
            <div className={SCREEN_PANEL_CLASS}>
              <ScreenSectionLabel>あなたのフレンドコード</ScreenSectionLabel>
              <p data-friend-code className="my-2 text-center text-3xl font-black tracking-widest text-pink-200">{myCode ? friendsFormatCode(myCode) : '— — — —'}</p>
              <button type="button" disabled={!myCode} onClick={copyCode} className={`${btn} w-full border-pink-400/60 bg-pink-500/20 text-pink-100`}>コードをコピー</button>
              <button type="button" data-friend-share-link disabled={!myCode} onClick={shareLink} className={`${btn} mt-2 w-full border-sky-400/60 bg-sky-500/20 text-sky-100`}>招待リンクを送る（LINEなど）</button>
              <p className="mt-2 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('このコードを伝えると、相手からフレンド申請してもらえます。コードは変わりません。')}</p>
            </div>
            {typeof FriendPresenceShowSetting === 'function' && <FriendPresenceShowSetting/>}
            <FriendVoiceAcceptSetting voice={voice}/>
            <div className={SCREEN_PANEL_CLASS}>
              <ScreenSectionLabel>コードで申請する</ScreenSectionLabel>
              <input type="text" value={codeInput} onChange={(event) => setCodeInput(event.target.value.slice(0, 16))}
                inputMode="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false}
                placeholder="相手のフレンドコード" aria-label="相手のフレンドコード"
                className="mt-2 w-full min-h-[44px] rounded-xl border border-white/15 bg-black/40 px-3 text-center text-base font-black tracking-widest text-white placeholder:text-slate-600"/>
              <button type="button" disabled={busy || !friendsNormalizeCode(codeInput)} onClick={sendByCode} className={`${btn} mt-2 w-full border-emerald-400/60 bg-emerald-500/20 text-emerald-100`}>フレンド申請を送る</button>
              {codeNotice && (
                <div ref={codeNoticeRef} role="status" data-friend-code-result className={`mt-2 rounded-xl border px-3 py-2 text-[11px] font-bold leading-relaxed ${FRIENDS_TONE_CLASS[codeNotice.tone] || FRIENDS_TONE_CLASS.info}`} style={JA_WRAP_STYLE}>{jaWrap(codeNotice.text)}
                  {codeNotice.sent && <button type="button" data-friend-code-sent onClick={() => { setTab('requests'); setCodeNotice(null); }} className={`${btn} mt-2 w-full border-white/20 bg-slate-800 text-slate-200`}>送った申請を見る</button>}
                </div>
              )}
              <p className="mt-2 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('ランキングで顔のアイコンをタップしても、その人に申請できます。')}</p>
            </div>
            {(() => {
              const related = new Set([...groups.friends, ...groups.incoming, ...groups.outgoing, ...groups.blocked].map((view) => view.otherId));
              const candidates = recent.filter((e) => e.id !== selfId && !related.has(e.id)).slice(0, 10);
              if (candidates.length === 0) return null;
              return (
                <div data-friend-recent className={SCREEN_PANEL_CLASS}>
                  <ScreenSectionLabel>最近いっしょに遊んだ人</ScreenSectionLabel>
                  <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400">「みんなで遊ぶ」で同じ部屋にいた人です。気が合ったら、申請してみましょう。</p>
                  <div className="mt-2 flex flex-col gap-2">
                    {candidates.map((e) => {
                      const look = profiles[e.id];
                      return (
                        <div key={e.id} data-friend-recent-row={e.id} className={`${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2`}>
                          {avatar(e.id, 'h-9 w-9')}
                          <b className="min-w-0 flex-1 truncate text-[12px] font-black text-white">{(look && look.userName) || e.name}</b>
                          <button type="button" disabled={busy} onClick={() => requestRecent(e.id)} className={`${btn} shrink-0 px-3 border-emerald-400/60 bg-emerald-500/20 text-emerald-100`}>申請</button>
                        </div>);
                    })}
                  </div>
                </div>);
            })()}
          </div>
        )}
      </div>
      {targetAsk && shellWindow(
        <ConfirmSheet title={`${targetAsk.userName || '名無しのブリーダー'}さんにフレンド申請しますか?`}
          message="相手が承認すると、フレンドになります。" confirmLabel="申請する"
          onConfirm={sendToTarget} onCancel={() => { setTargetAsk(null); if (typeof onTargetHandled === 'function') onTargetHandled(); }}/>
      )}
    </div>
  );
}
