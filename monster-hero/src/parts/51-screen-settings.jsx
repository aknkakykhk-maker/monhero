// ==== 画面: 設定(gameState === 'SETTINGS') ====
//
// MonsterHeroGame から最初に切り出した画面(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-2)。
// 依存が少なく、実ブラウザの検査が厚い(設定 → ヘルプ → デバッグ設定の経路を
// boot/screen-error-boundary-check.js が通り、音量設定と BGM アレンジは audio/* が開く)ので最初に選んだ。
//
// 【切り出しの決めごと】
// ・文言・並び・遷移先は1文字も変えない
// ・必要な値は props で明示する。setState をそのまま渡すのではなく「押されたら何をするか」を
//   MonsterHeroGame 側に残し、この画面へは出来上がった操作だけを渡す
//   (データ引き継ぎのように setState を5つ呼ぶものが、画面側の知識にならないようにするため)
// ・BUILD_DATE・ArrowLeft・AssistantBubble は共有層(10〜30)の持ち物なので props にしない
// ・この画面にタイマーは無い(docs/refactor/SCREEN_EFFECTS_MAP.md に SETTINGS の行が無い)ので、
//   useScreenEffects はまだ使っていない
//
// 【2026-09-18・見た目をそろえたときの決めごと】
// ・この画面だけ根に data-mh-screen が無く、画面ぜんぶが一枚でスクロールしていた。
//   根は SCREEN_SHELL_CLASS、中身は根の直下の SCREEN_LIST_CLASS へ移した
//   (横画面で「左＝見出し・助手 / 右＝メニュー」に組み替わるのも、この形が条件)
// ・メニューの1行は SettingsMenuLink ひとつに寄せた(以前は menuClass)。高さ(64px)・角丸・枠線・押した手応えを
//   ここでだけ決める。「ゲームを更新」だけ余白と枠色がずれていたのも同じ型に入れた
// 設定のメニュー1行。「絵＋名前＋説明＋›」。押せる高さは 64px 以上
// 新しい見た目で、行の頭の絵文字を、円盤石に彫った印に替える
const SETTINGS_LINK_MARKS = Object.freeze({ '🧪': 'test', '⚔️': 'attack', '🎚️': 'sound', '🎵': 'note', '🖼️': 'picture', '🏡': 'home', '🎨': 'brush', '📥': 'down', '💾': 'save', '📲': 'phone', '📚': 'smart', '🔄': 'turn' });
function SettingsMenuLink({ icon, label, desc, onClick, disabled = false, accent = 'text-white', ...rest }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} {...rest} data-settings-link={homeRefreshOn() ? '' : undefined}
      className="mh-button mh-button-secondary w-full min-h-[64px] flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-left active:scale-[.98] disabled:opacity-40">
      {/* 絵文字はCSS(.mh-emoji-icon)で描き、ボタンの文字には含めない。文字が「📚ヘルプ…」になると、
          「ヘルプ」で始まるボタンを探す検査や読み上げが絵文字に引っかかる */}
      {homeRefreshOn() && SETTINGS_LINK_MARKS[icon]
        ? <span aria-hidden="true" className="mhr-seal"><GameMark id={SETTINGS_LINK_MARKS[icon]} size={24}/></span>
        : <span aria-hidden="true" data-icon={icon} className="mh-emoji-icon w-8 shrink-0 text-center text-[22px] leading-none"/>}
      <span className="min-w-0 flex-1">
        <span className={`block text-[14px] font-black leading-tight ${accent}`}>{label}</span>
        <span className="mt-0.5 block text-[10px] font-bold leading-snug text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(desc)}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 opacity-60"/>
    </button>
  );
}

// 設定の選び方の部品(2026-12-05 AIっぽさをなくす 広げ B・r1205-064)。見た目は ui-rules の PARTS §10。
// ・2〜4択は「へこむ切り替え」(SegSwitch)。選んだ側が押し込まれて黄。各選択肢の短い説明は、選んでいる物の1行だけを下に出す
// ・入/切は「ランプ」(LampToggle)。灯っていれば入。「ON」「入」の字で状態を書かない
// 値・保存キー・押したときの処理は前のまま(見た目だけ)
function SettingsChoice({ title, desc = null, items, value, onChange, children = null, ...rest }) {
  const list = Array.isArray(items) ? items : [];
  const picked = list.find(o => o.id === value);
  return (
    <div {...rest}>
      <b className="block text-[13px] font-black text-slate-200">{title}</b>
      {desc && <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{desc}</p>}
      {children}
      <SegSwitch items={list.map(o => ({ id: o.id, label: o.label, attrs: o.attrs }))} value={value} onChange={onChange} style={{ display: 'flex', width: '100%', marginTop: 8 }}/>
      <p data-settings-choice-note className="mt-1 h-4 truncate text-[11px] font-bold leading-4 text-slate-300">{picked ? picked.note : ''}</p>
    </div>
  );
}
function SettingsLamp({ label, desc = null, on, onChange, lampAttrs = {}, disabled = false, ...rest }) {
  return (
    <div {...rest}>
      <LampToggle {...lampAttrs} on={!!on} onChange={onChange} label={label} disabled={disabled} style={{ width: '100%' }}/>
      {desc && <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{desc}</p>}
    </div>
  );
}

// 設定の「ダウンロード」ページ(2026-10-11 社長依頼「よくゲームにある事前ダウンロード」)。
// まとまり(ASSET_PACKS)ごとに、落とす・取り消す・消すと進み具合を出す。仕組みは 25-asset-cache.jsx(ASSET_CACHE)
const ASSET_PACK_ART = Object.freeze({ beat: 'images/home/facility-beat.webp', battle: 'images/home/facility-battle.webp', card: 'images/home/facility-card.webp' });
function AssetDownloadPage({ onBack }) {
  const asset = useAssetCacheState();
  const { packs, usage } = asset.status;
  const job = asset.job;
  const [removeAsk, setRemoveAsk] = React.useState(null); // 消してよいかを聞いている、まとまり
  const removeHold = useFreshPressHold(removeAsk ? 'ask' : 'list'); // 「消す」を続けて押した指が、後ろの「消す」に当たって、もう一度聞かないように
  return (
    <div data-mh-screen data-asset-download-page className={SCREEN_SHELL_CLASS}>
      {removeAsk && <ConfirmSheet title={`${removeAsk.label}をこの端末から消しますか？`} message="セーブデータは消えません。" confirmLabel="消す" danger onCancel={() => setRemoveAsk(null)} onConfirm={() => { const id = removeAsk.id; setRemoveAsk(null); asset.remove(id); }}/>}
      <ScreenHead title="ダウンロード" accent="text-emerald-200" onBack={onBack} backLabel="設定へ戻る"/>
      {/* 下の余白(pb-20)は、ハロウィンの画面のかぼちゃの飾り(背景の左右下・高さ約60px)に最後の行が隠れないため */}
      <div className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3 pb-20`}>
        <p className="px-1 text-[11px] font-bold leading-relaxed text-slate-300">曲や画像を前もってこの端末に入れておくと、初めて開く画面や曲がすぐ始まります。アップデートで変わったものだけを入れ直し、古いものは自動で消えます。</p>
        {asset.supported && !asset.enabled && (
          <div data-asset-disabled className="rounded-xl border border-cyan-400/40 bg-cyan-950/30 px-3 py-2 text-[11px] font-bold leading-relaxed text-cyan-100">
            <p>いまはダウンロードを使わない設定になっています。</p>
            <button type="button" data-asset-enable onClick={() => asset.setEnabled(true)} className="mt-2 w-full min-h-[48px] rounded-xl border border-emerald-400/60 bg-emerald-700 px-2 text-[12px] font-black text-white active:scale-95">ダウンロードを使う</button>
          </div>
        )}
        {!asset.supported && (
          <p data-asset-unsupported className="rounded-xl border border-amber-400/40 bg-amber-950/30 px-3 py-2 text-[11px] font-bold leading-relaxed text-amber-100">この端末・ブラウザでは前もって入れておくことができません。ふだんどおり、開いたときに読み込みます。</p>
        )}
        {assetPacksShown().map(pack => {
          const st = packs[pack.id] || { count: 0, bytes: 0, haveCount: 0, haveBytes: 0 };
          const complete = st.count > 0 && st.haveCount >= st.count;
          const running = job && job.packId === pack.id;
          const ended = !job && !complete && asset.ended && asset.ended.packId === pack.id ? asset.ended : null;
          const pct = running && !job.preparing
            ? (job.bytesTotal > 0 ? Math.floor(job.bytesDone / job.bytesTotal * 100) : 100)
            : (st.bytes > 0 ? Math.floor(st.haveBytes / st.bytes * 100) : 0);
          return (
            <section key={pack.id} data-asset-pack={pack.id} className={`${SCREEN_PANEL_CLASS} w-full text-left`}>
              <div className="flex items-center gap-3">
                {homeRefreshOn() ? <span aria-hidden="true" className="mhs-pack">{ASSET_PACK_ART[pack.id] ? <img src={ASSET_PACK_ART[pack.id]} alt=""/> : <GameMark id="down" size={26}/>}</span>
                  : <span aria-hidden="true" data-icon={pack.icon} className="mh-emoji-icon w-8 shrink-0 text-center text-[22px] leading-none"/>}
                <span className="min-w-0 flex-1">
                  <b className="block text-[14px] font-black leading-tight text-slate-100">{pack.label}<small className="ml-2 text-[11px] font-bold text-slate-400">約{formatAssetMB(st.bytes)}</small></b>
                  <span className="mt-0.5 block text-[10px] font-bold leading-snug text-slate-400">{helpWrap(pack.desc)}</span>
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                <div className={`h-full rounded-full ${complete && !running ? 'bg-emerald-400' : 'bg-cyan-400'}`} style={{ width: `${pct}%` }}/>
              </div>
              <p data-asset-pack-progress className="mt-1 text-[10px] font-bold text-slate-300">
                {running && job.preparing ? '用意しています' : running
                  ? `ダウンロード中 ${pct}%(${formatAssetMB(job.bytesDone)} / ${formatAssetMB(job.bytesTotal)})`
                  : complete ? 'この端末に入っています' : st.haveCount > 0 ? `一部が入っています(${formatAssetMB(st.haveBytes)} / ${formatAssetMB(st.bytes)})` : 'まだ入っていません'}
              </p>
              {ended && (
                <p data-asset-ended={ended.why} className="mt-1 text-[11px] font-bold leading-relaxed text-amber-200" style={JA_LABEL_STYLE}>
                  {jaWrap(ended.why === 'quota' ? '端末の空きが足りないため止まりました。空きを作ってもう一度押すと、続きから入ります。' : `${ended.left}個が届きませんでした。もう一度押すと、続きから入ります。`)}
                </p>
              )}
              <div className="mt-2 grid grid-cols-2 gap-2">
                {running ? (
                  <button type="button" data-asset-cancel onClick={() => asset.cancel()} className="min-h-[48px] rounded-xl border border-white/20 bg-slate-950 px-2 text-[12px] font-black text-slate-200 active:scale-95">取り消す</button>
                ) : (
                  <button type="button" data-asset-download={pack.id} disabled={!asset.supported || !asset.enabled || !!job || complete} onClick={() => asset.download(pack.id)} className="min-h-[48px] rounded-xl border border-emerald-400/60 bg-emerald-700 px-2 text-[12px] font-black text-white active:scale-95 disabled:opacity-40">{complete ? '入っています' : st.haveCount > 0 ? '残りを入れる' : 'ダウンロード'}</button>
                )}
                <button type="button" data-asset-remove={pack.id} disabled={!asset.supported || st.haveCount === 0} onClick={removeHold(() => setRemoveAsk(pack))} className="min-h-[48px] rounded-xl border border-red-500/40 bg-red-950/50 px-2 text-[12px] font-black text-red-200 active:scale-95 disabled:opacity-40">端末から消す</button>
              </div>
            </section>
          );
        })}
        <SettingsLamp data-asset-auto className={`${SCREEN_PANEL_CLASS} w-full text-left`} label="自動ダウンロード"
          desc={jaWrap('よく使う画像と、選んだ曲・遊んだ曲を、すきまの時間に少しずつ入れます。演奏中は止まり、モバイル回線では控えめです。')}
          on={asset.auto === true} onChange={on => asset.setAuto(on)}
          lampAttrs={{ 'data-asset-auto-lamp': asset.auto === true ? 'on' : 'off' }}/>
        <p data-asset-usage className={`${SCREEN_PANEL_CLASS} w-full text-left text-[10px] font-bold leading-relaxed text-slate-400`}>
          {Number.isFinite(usage) ? `このゲームがこの端末で使っている容量: 約${formatAssetMB(usage)}。` : ''}
          しばらく遊ばないと、端末が空きを作るために消すことがあります。消えても、開いたときにネットから読み込むので遊べます。セーブデータはここでは消えません。
        </p>
      </div>
    </div>
  );
}

function SettingsScreen({ onBack, onOpenAudioSettings, onOpenBgmArrangement, onOpenTitleArt, onOpenHomeArt, onOpenScreenTheme, onOpenBackup, onOpenHelp, onOpenDebug = null, onOpenGameUpdate, gameUpdateDisabled, onReturnToTitle, updateNoticeStyle, onChangeUpdateNoticeStyle, battleScreenStyle, onChangeBattleScreenStyle, battleFxSettings, onChangeBattleFxSetting, battleFxAutoLoad, glance = null }) {
  // バトル設定は設定画面の中の1ページ(2026-09-24 ユーザー指示「バトルの設定をバラにしないで、
  // 音量設定の上に作ってその中に細かい設定欄を作って」)。画面(gameState)は増やさず、ここで切り替える
  const [battleSettingsOpen, setBattleSettingsOpen] = useState(false);
  // ダウンロード(事前ダウンロード)も設定画面の中の1ページ。いつも出す(切のときは、ページの中に「使う」ボタンを出す)
  const [assetDownloadOpen, setAssetDownloadOpen] = useState(false);
  // 「ホーム画面に追加」の案内(51-home-screen-guide.jsx。iPhone の Safari のときだけ入口を出す・2026-11-11)
  const [homeScreenGuideOpen, setHomeScreenGuideOpen] = useState(false);
  // 助手のひとことの出し方(21-assistant.jsx の ASSISTANT_BUBBLE_STORE。早期の return より前で読む)
  const assistantBubble = useAssistantBubbleState();
  // 助手どうしの会話を自動で進めるか(56-assistant-peer.jsx の ASSISTANT_PEER_AUTO_STORE。既定は切)
  const peerAuto = typeof useAssistantPeerAuto === 'function' ? useAssistantPeerAuto() : null;
  // HOMEの助手コメントを出すか(21-assistant.jsx の HOME_ASSISTANT_COMMENT_STORE。既定は切=顔だけ・r1126-073)
  const homeComment0 = useHomeAssistantComment();
  // 10:00 より前は、選んでいない人の既定を前のまま「入」で見せる(r1126-086 追記1)
  const homeComment = homeComment0.explicit || homeV2At() ? homeComment0 : { ...homeComment0, on: true };
  // 行動カードの見た目(71-screen-battle.jsx の BATTLE_CARD_LOOK。端末に保存する。バトル画面は開くたびに読む)
  const [battleCardLook, setBattleCardLook] = useState(() => BATTLE_CARD_LOOK.value);
  const [battleNumStyle, setBattleNumStyle] = useState(() => BATTLE_NUM_STYLE.value);
  // 新しい見た目では、助手・時間帯・更新のお知らせも設定画面の中の1ページにする(いちばん上は 51-settings-stone.jsx の SettingsStoneTop)
  const [stonePage, setStonePage] = useState(null);
  if (assetDownloadOpen) return <AssetDownloadPage onBack={() => setAssetDownloadOpen(false)}/>;
  if (battleSettingsOpen && homeRefreshOn()) return <BattleSettingsStone onBack={() => setBattleSettingsOpen(false)} screenStyle={battleScreenStyle} onScreenStyle={onChangeBattleScreenStyle} cardLook={battleCardLook} onCardLook={id => setBattleCardLook(BATTLE_CARD_LOOK.set(id))} fxSettings={battleFxSettings} onFx={onChangeBattleFxSetting} autoLoad={battleFxAutoLoad}/>;
  if (battleSettingsOpen) {
    return (
      <div data-mh-screen data-battle-settings-page className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="バトル設定" accent="text-cyan-200" onBack={() => setBattleSettingsOpen(false)} backLabel="設定へ戻る"/>
        <div className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3 pb-4`}>
          {/* バトル設定(2026-09-24 ユーザー指示「バトル設定を作って。タクティクスの旧画面とかあるし何項目か」)。
              バトルの見た目に関わる設定をここへまとめる。項目と文言は BATTLE_FX_SETTING_ITEMS が正本 */}
          <section data-battle-settings className={`${SCREEN_PANEL_CLASS} w-full text-left space-y-3`}>
            <SettingsChoice data-battle-screen-setting title="タクティクスバトル画面"
              desc={jaWrap('タクティクスバトルの表示を選びます。通常のクラシックバトルには影響しません。戦闘ルールは旧／新で共通です。')}
              items={BATTLE_SCREEN_STYLE_LABELS.map(o => ({ ...o, attrs: { 'data-battle-screen-style': o.id } }))}
              value={battleScreenStyle} onChange={onChangeBattleScreenStyle}/>
            {/* 行動カードの見た目(2026-10-16 社長「前のカードも選べる」)。タクティクスバトル(新)の手札だけ。既定は新しいカードの絵 */}
            <SettingsChoice data-battle-card-look-setting className="border-t border-white/10 pt-3" title="行動カードの見た目"
              desc={jaWrap('タクティクスバトル(新)の手札のカードの見た目を選びます。カードの効果や大きさ・操作は同じです。')}
              items={BATTLE_CARD_LOOKS.map(o => ({ ...o, attrs: { 'data-battle-card-look': o.id } }))}
              value={battleCardLook} onChange={id => setBattleCardLook(BATTLE_CARD_LOOK.set(id))}/>
            <SettingsChoice data-battle-num-setting className="border-t border-white/10 pt-3" title="ダメージの表示"
              desc={jaWrap(BATTLE_NUM_STYLE_DESC)}
              items={BATTLE_NUM_STYLES.map(o => ({ ...o, attrs: { 'data-battle-num-style': o.id } }))}
              value={battleNumStyle} onChange={id => setBattleNumStyle(BATTLE_NUM_STYLE.set(id))}/>
            {BATTLE_FX_SETTING_ITEMS.map(item => {
              const current = normalizeBattleFxSettings(battleFxSettings)[item.key];
              // 「入れる/入れない」の2つだけの項目はランプ。灯っている = ON(保存する値は前のまま 'ON' / 'OFF')
              const isLamp = item.options.length === 2 && item.options.every(o => o.id === 'ON' || o.id === 'OFF');
              if (isLamp) {
                return (
                  <SettingsLamp key={item.key} data-battle-fx-setting={item.key} className="border-t border-white/10 pt-3"
                    label={item.title} desc={helpWrap(item.desc)} on={current === 'ON'}
                    onChange={on => onChangeBattleFxSetting(item.key, on ? 'ON' : 'OFF')}
                    lampAttrs={{ 'data-battle-fx-lamp': item.key }}/>
                );
              }
              return (
                <SettingsChoice key={item.key} data-battle-fx-setting={item.key} className="border-t border-white/10 pt-3"
                  title={item.title} desc={helpWrap(item.desc)}
                  items={item.options.map(o => ({ ...o, attrs: { 'data-battle-fx-option': o.id } }))}
                  value={current} onChange={id => onChangeBattleFxSetting(item.key, id)}>
                  {/* 「重いときは自動で軽く」で、いま自動で下げている軽さ(保存はしていない)。選び直すと消える */}
                  {item.key === 'load' && battleFxAutoLoad && battleFxAutoLoad !== current && (
                    <p data-battle-fx-auto-note className="mt-1 rounded-lg border border-amber-400/40 bg-amber-950/30 px-2 py-1 text-[10px] font-bold leading-relaxed text-amber-100">
                      かくつきが続いたので、いまは「{(item.options.find(o => o.id === battleFxAutoLoad) || {}).label}」で表示しています。アプリを開き直すか、ここで選び直すと元に戻ります。
                    </p>
                  )}
                </SettingsChoice>
              );
            })}
          </section>
        </div>
      </div>
    );
  }
  const noticePanel = (
        <div data-update-notice-setting className={`${SCREEN_PANEL_CLASS} w-full text-left`}>
          <SettingsChoice title="新しいバージョンのお知らせ"
            desc={jaWrap('新しいバージョンが出たときに画面へ出るお知らせです。「出さない」を選んでも、' + (homeRefreshOn() ? '設定' : '上') + 'の「ゲームを更新」からいつでも更新できます。')}
            items={UPDATE_NOTICE_STYLE_LABELS.map(o => ({ ...o, attrs: { 'data-update-notice-style': o.id } }))}
            value={updateNoticeStyle} onChange={onChangeUpdateNoticeStyle}/>
          <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('モンヒロビートの演奏中は、どの設定でも出ません（レーンの上に重なってしまうため）。曲が終わってから出ます。')}</p>
        </div>);
  const assistantPanels = <>
        {/* 助手のひとことを出す回数(2026-10-10・改善 G6)。選べるのは3つ(ASSISTANT_BUBBLE_MODE_LABELS が正本)。
            止めるのは画面ごとのひとことだけ。はじめての案内・1度きりの案内・HOMEの助手・助手の告知は出る(21-assistant.jsx) */}
        <SettingsChoice data-assistant-bubble-setting className={`${SCREEN_PANEL_CLASS} w-full text-left`} title="助手のひとこと"
          desc={jaWrap('画面の上に出る助手の吹き出しです。「1日1回」にすると、同じ画面のひとことは1日1回だけ出ます(朝4:00で戻ります)。「出さない」にしても、初めての案内やHOMEの助手、新しい機能のお知らせは出ます。')}
          items={ASSISTANT_BUBBLE_MODE_LABELS.map(o => ({ ...o, attrs: { 'data-assistant-bubble-mode': o.id } }))}
          value={assistantBubble.mode} onChange={id => ASSISTANT_BUBBLE_STORE.setMode(id)}/>
        {/* HOMEの助手コメントを出すか(2026-11-17 あっくん「ファームが狭く感じる。助手のコメントのオンオフがほしい」)。
            上の「助手のひとこと」の3択は HOME を対象外にしているので、HOME専用の入/切をここに置く。
            「切」にすると HOME の吹き出しと「おしゃべり」のボタンが消えて、広場が広くなる */}
        <SettingsLamp data-home-assistant-comment-setting className={`${SCREEN_PANEL_CLASS} w-full text-left`} label="ホームの助手コメント"
          desc={jaWrap('ホーム画面の上に出る助手の吹き出しです。はじめは消えていて、助手の顔だけが出ます(顔を押すと吹き出しが開きます)。灯すと、いつも吹き出しが出ます。新しい機能のお知らせは、これまでどおり出ます。')}
          on={homeComment.on} onChange={on => HOME_ASSISTANT_COMMENT_STORE.setOn(on)}
          lampAttrs={{ 'data-home-assistant-comment': homeComment.on ? 'on' : 'off' }}/>
        {/* 助手どうしの会話を自動で進める(2026-11-08 社長「勝手にコメントが進むのやめてほしい。設定でオフをデフォルトで」)。
            HOME の掛け合い・特別なお話・助手ライフの場面・見返しが、この1つで切り替わる */}
        {peerAuto && typeof assistantPeerEnabled === 'function' && assistantPeerEnabled() && (
          <SettingsLamp data-assistant-peer-auto-setting className={`${SCREEN_PANEL_CLASS} w-full text-left`} label="助手どうしの会話を自動で進める"
            desc={jaWrap('助手たちの掛け合いや特別なお話、助手ライフの場面の言葉の進め方です。消えているときは、タップするまで次へ進みません。')}
            on={peerAuto.on} onChange={on => ASSISTANT_PEER_AUTO_STORE.setOn(on)}
            lampAttrs={{ 'data-assistant-peer-auto': peerAuto.on ? 'on' : 'off' }}/>)}
        {/* 助手ライフの画面(新しい画面/前の画面)。部品は 56-assistant-life-ux.jsx */}
        {typeof AssistantLifeUiSettingRow === 'function' && <AssistantLifeUiSettingRow/>}
  </>;
  if (homeRefreshOn() && stonePage) return (
    <div data-mh-screen data-settings-page={stonePage} className={SCREEN_SHELL_CLASS}>
      <ScreenHead title={stonePage === 'time' ? '時間帯と時計' : stonePage === 'notice' ? '更新のお知らせ' : '助手の表示'} onBack={() => setStonePage(null)} backLabel="設定へ戻る" wrapTitle/>
      {stonePage === 'time' && <TimeZoneStrip/>}
      <div className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3 pb-4`}>
        {stonePage === 'time' ? <TimeOfDaySettingsPanel/> : stonePage === 'notice' ? noticePanel : assistantPanels}
      </div>
    </div>
  );
  if (homeRefreshOn()) return (
    <div data-mh-screen data-settings-top className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="設定" onBack={onBack} backLabel="ホームへ戻る"/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-3"><AssistantBubble scene="settings" compact/></div>
      <div className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto pb-4`}>
        {onOpenDebug && <SettingsMenuLink icon="🧪" label="デバッグ設定" desc="確認待ちの試作・検証用(この端末だけ)" onClick={onOpenDebug}/>}
        <PlaceHero src="images/home-refresh/home/settings-desk.webp" pos="50% 0%" className="w-full max-w-md mx-auto" style={{ height: 'clamp(84px, 26vw, 112px)' }} data-settings-hero/>
        <SettingsStoneTop glance={glance} updateDisabled={gameUpdateDisabled} showHomeScreenGuide={typeof mhHomeScreenGuideMode === 'function' && !!mhHomeScreenGuideMode()}
          onOpenPage={id => (id === 'battle' ? setBattleSettingsOpen(true) : id === 'download' ? setAssetDownloadOpen(true) : setStonePage(id))}
          actions={{ bgm: onOpenBgmArrangement, audio: onOpenAudioSettings, titleArt: onOpenTitleArt, homeArt: onOpenHomeArt, theme: onOpenScreenTheme, help: onOpenHelp, backup: onOpenBackup, update: onOpenGameUpdate, homeScreen: () => setHomeScreenGuideOpen(true) }}/>
        {homeScreenGuideOpen && <HomeScreenGuideSheet onClose={() => setHomeScreenGuideOpen(false)} onOpenBackup={onOpenBackup}/>}
        <PlateButton tone="danger" wide onClick={onReturnToTitle}>タイトルへ戻る</PlateButton>
        <p className="mt-1 text-center text-[10px] font-mono text-slate-400">BUILD {BUILD_DATE}</p>
      </div>
    </div>
  );
  return (
    <div data-mh-screen className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="設定" accent="text-slate-200" onBack={onBack} backLabel="ホームへ戻る"/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-3"><AssistantBubble scene="settings" compact/></div>
      <div className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3 pb-4`}>
        {/* 1行ずつ「絵＋名前＋何の設定か」を出す(2026-10-05)。名前だけのボタンが9つ同じ見た目で並び、
            どれが何の設定か押すまで分からなかった。M/B管理・神殿のメニューと同じ形 */}
        {/* デバッグ設定の入口(2026-10-16)。一度でもヘルプの奥からデバッグ設定を開いた端末だけに出る。いちばん上に置いてスクロールせずに押せるようにする(60-app.jsx の debugEntryKnown) */}
        {onOpenDebug && <SettingsMenuLink icon="🧪" label="デバッグ設定" desc="確認待ちの試作・検証用(この端末だけ)" onClick={onOpenDebug}/>}
        <SettingsMenuLink icon="⚔️" label="バトル設定" desc="タクティクスの画面・画面の軽さ・待機中の動き" onClick={() => setBattleSettingsOpen(true)} data-open-battle-settings/>
        <SettingsMenuLink icon="🎚️" label="音量設定" desc="効果音とBGMの大きさ・音が出ないとき" onClick={onOpenAudioSettings}/>
        <SettingsMenuLink icon="🎵" label="BGMアレンジ" desc="場面に合わせて流す曲を選ぶ" onClick={onOpenBgmArrangement}/>
        <SettingsMenuLink icon="🖼️" label="タイトル画像アレンジ" desc="タイトル画面の絵を選ぶ" onClick={onOpenTitleArt} data-open-title-art/>
        <SettingsMenuLink icon="🏡" label="ホーム画面アレンジ" desc="ホーム画面の背景を選ぶ" onClick={onOpenHomeArt} data-open-home-art/>
        <SettingsMenuLink icon="🎨" label="画面テーマ" desc="画面の見た目(季節の飾り／クラシック)を選ぶ" onClick={onOpenScreenTheme} data-open-screen-theme/>
        {/* 時間帯で変わる雰囲気・いまの時刻の入/切(44-time-of-day.jsx。2026-11-07 社長) */}
        {typeof TimeOfDaySettingsPanel==='function'&&<TimeOfDaySettingsPanel/>}
        {/* 入/切に関係なく出す(切のままだと、プレイヤーに戻す手段が無い)。対応していない端末はページの中で知らせる */}
        <SettingsMenuLink icon="📥" label="ダウンロード" desc="曲や画像を前もって端末に入れておく" onClick={() => setAssetDownloadOpen(true)} data-open-asset-download/>
        <SettingsMenuLink icon="💾" label="データ引き継ぎ" desc="バックアップの保存と、別の端末での復元" onClick={onOpenBackup}/>
        {typeof mhHomeScreenGuideMode==='function'&&!!mhHomeScreenGuideMode()&&(
          <SettingsMenuLink icon="📲" label="ホーム画面に追加" desc="アプリのように遊ぶ方法(データの引き継ぎつき)" onClick={() => setHomeScreenGuideOpen(true)} data-open-home-screen-guide/>
        )}
        {homeScreenGuideOpen&&<HomeScreenGuideSheet onClose={() => setHomeScreenGuideOpen(false)} onOpenBackup={onOpenBackup}/>}
        <SettingsMenuLink icon="📚" label="ヘルプ" desc="遊び方・育て方・画面の説明" onClick={onOpenHelp}/>
        <SettingsMenuLink icon="🔄" label="ゲームを更新" desc="最新のゲームデータを読み込みます" onClick={onOpenGameUpdate} disabled={gameUpdateDisabled} accent="text-cyan-200"/>
        {/* 新しいバージョンのお知らせ(画面へ出るバナー)の出し方。
            2026-09-12・ユーザー依頼「更新バナーのオンオフをゲーム上の設定で出来るようにしたい」。
            選べるのは3つ(UPDATE_NOTICE_STYLE_LABELS が正本。ここへ手で書き写さない)。
            「出さない」を選んでも、すぐ上の「ゲームを更新」からいつでも更新できる。 */}
        {noticePanel}
        {assistantPanels}
        {/* 「タイトルへ戻る」は後戻りの大きい操作なので、区切り線でメニューから切り離す */}
        <div className="border-t border-white/10 pt-6 space-y-3">
          <div className="text-center text-[10px] font-mono text-slate-400">BUILD {BUILD_DATE}</div>
          <button type="button" onClick={onReturnToTitle} className="mh-button mh-button-danger w-full min-h-[64px] flex items-center justify-center rounded-2xl border border-red-500/40 bg-red-950/50 px-4 py-3 font-black text-red-200 active:scale-[.98]">タイトルへ戻る</button>
        </div>
      </div>
    </div>
  );
}

// タイトル画像アレンジ・ホーム画面アレンジで使う「絵を選ぶ」窓。
// options は { id, label, desc, src } の並び(TITLE_ART_OPTIONS / HOME_ART_OPTIONS)
// 設定まわりの窓(更新履歴・設定・音量設定・BGMアレンジ・データ引き継ぎ・タイトル画像/ホーム画面アレンジ・画面テーマ)は、
// 外側の暗いところを押すと閉じる(ほかの窓と同じ閉じ方。2026-10-26 ダメダシの見回り 6)。
// 押し始めも外側だったときだけ閉じる … 音量のつまみを引いて窓の外で離したときや、窓の中の字を選んで外で離したときに閉じないように。
// onPointerDown の stopPropagation … 下のタイトル画面へ「押した」を伝えない(前からの作り)
const settingsBackdropProps = (onClose) => ({
  onPointerDown: (e) => { e.stopPropagation(); e.currentTarget.dataset.downOnBackdrop = e.target === e.currentTarget ? '1' : ''; },
  onClick: (e) => {
    const ok = e.target === e.currentTarget && e.currentTarget.dataset.downOnBackdrop === '1';
    e.currentTarget.dataset.downOnBackdrop = '';
    if (ok) onClose();
  },
});

function ArtPickerModal({ pickerId, heading, note, options, value, resolved, onChange, onClose }) {
  ensureArtPickerCss();
  const auto=value==='auto';
  // 開いたときの値。「やめる」・窓の外を押したときはこの値へ戻す(2026-11-21 r1119-066②: 閉じる手段が「決定」しか無かった)
  const [initial]=React.useState(value);
  const cancel=()=>{ if (value!==initial) onChange(initial); onClose(); };
  // 窓は共通の3段の型(ModalSheet・41-screen-ui.jsx)。中身だけを巻き、「やめる/決定」はいつも下に見える
  //   (2026-11-21 r1119-066①: 横 844×390 で窓が下にはみ出し「決定」が見えなかった)。
  //   onPointerDown … 下のタイトル画面へ「押した」を伝えない(前からの作り)
  return (
    <ModalSheet title={heading} onClose={cancel} size="wide" dataProps={{'data-art-picker':pickerId,onPointerDown:e=>e.stopPropagation()}}
      footer={<><ModalSheetButton back onClick={cancel}>やめる</ModalSheetButton><ModalSheetButton kind="go" onClick={onClose} data-art-picker-ok>決定</ModalSheetButton></>}>
      <div className="mh-art-picker">
        <div className="mh-art-picker-side">
          <p className="text-[12px] font-bold leading-relaxed text-slate-300" style={JA_LABEL_STYLE}>{jaWrap(note)}</p>
          {/* おまかせは季節に合わせて切り替わる(10月中はハロウィン、11月からクラシック) */}
          <button type="button" aria-pressed={auto} onClick={()=>onChange('auto')} className={`w-full min-h-[44px] rounded-xl border-2 px-3 py-2 text-left text-[12px] font-black ${auto?'border-amber-300 bg-amber-500/15 text-amber-100':'border-white/15 bg-white/5 text-slate-200'}`}>おまかせ(季節に合わせて切り替え){auto&&<small className="block text-[10px] font-bold text-amber-200/80">いまは「{(options.find(o=>o.id===resolved)||options[0]).label}」を出しています</small>}</button>
        </div>
        <div className="mh-art-picker-grid">{options.map(option=>{
          const selected=value===option.id;
          return <button key={option.id} type="button" aria-pressed={selected} onClick={()=>onChange(option.id)} className={`relative flex flex-col overflow-hidden rounded-2xl border-2 text-left ${selected?'border-amber-300 bg-amber-500/15 shadow-[0_0_16px_rgba(252,211,77,.45)]':'border-white/15 bg-white/5'}`}>
            <img src={option.src} alt={option.label} loading="lazy" className="block w-full aspect-[9/16] object-cover"/>
            {selected&&<span className="absolute right-1.5 top-1.5 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-900">選択中</span>}
            {auto&&resolved===option.id&&<span className="absolute right-1.5 top-1.5 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-black text-slate-900">おまかせ中</span>}
            <span className="block px-2 pt-1.5 text-[13px] font-black text-white">{option.label}</span>
            <small className="mh-art-desc block px-2 pb-2 text-[10px] font-bold leading-snug text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(option.desc)}</small>
          </button>;
        })}</div>
      </div>
    </ModalSheet>
  );
}
// 絵を選ぶ窓の中の並び。縦は上から説明・おまかせ・絵の札(3列)。横の低い画面は左に説明とおまかせ、右に絵の札(3列)。
// 2026-11-26 r1125-059: 3枚目(クリスマス)が増えて、縦は3枚目が下の段に隠れ、横は3枚目が見えず説明も切れていた。
//   3列に並べ、横の低い画面では絵を 4:3 に切り抜いて(真ん中を見せる)、札が窓の高さに収まるようにした
const ART_PICKER_CSS = `
.mh-art-picker{display:flex;flex-direction:column;gap:12px}
.mh-art-picker-side{display:flex;flex-direction:column;gap:10px}
/* 画面テーマの選択肢(AT-2611E-112・160): 行ごとに3択と4択が混ざっても列がそろうよう4列の格子に置く。名前は言葉の途中で折らない。
   幅360未満は2列×2段に、横の低い画面(2列に並ぶ)は4列のまま字を小さくする */
.mh-theme-chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.mh-theme-chips>button{white-space:nowrap;font-size:clamp(10px,3vw,11px)}
@media (max-width:359px){.mh-theme-chips{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (orientation:landscape) and (max-height:520px){.mh-theme-chips{gap:4px}.mh-theme-chips>button{font-size:10px;padding-left:2px;padding-right:2px}}
.mh-art-picker-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
/* 2026-12-09 r1209-007(点検): 幅320 では札の説明の列が6字ぶんほどしかなく、言葉のかたまりが入りきらずに「。」だけが次の行の頭へ落ちていた(「雪の夜の広場／。」)。
   狭い幅だけ、言葉の切れ目(文節)で折り、句読点・小さい字を行の頭に置かない */
@media (max-width:359px){.mh-art-picker-grid .mh-art-desc{word-break:auto-phrase!important;line-break:strict;text-wrap:wrap!important;padding-left:4px;padding-right:4px;letter-spacing:-.04em}}
/* 絵の名前は1行に(320幅で「クリスマ/ス」と折れていた)。狭い画面だけ字を少し小さくする */
.mh-art-picker-grid button>span.block{white-space:nowrap;font-size:clamp(11px,3.4vw,13px)}
/* 背の低い縦の画面(320×568 など)は絵を 3:4 に短くする(タイトルの窓は説明が長く、3枚目の下が決定の段に隠れていた) */
@media (orientation:portrait) and (max-height:640px){.mh-art-picker-grid button img{aspect-ratio:3/4}}
@media (orientation:landscape) and (max-height:520px){.mh-art-picker{flex-direction:row;align-items:flex-start}.mh-art-picker-side{flex:1 1 0;min-width:0}.mh-art-picker-grid{flex:none;grid-template-columns:repeat(3,124px)}.mh-art-picker-grid button img{aspect-ratio:4/3}}
`;
const ensureArtPickerCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-art-picker-css')) return;
    const el = document.createElement('style'); el.id = 'mh-art-picker-css'; el.textContent = ART_PICKER_CSS; document.head.appendChild(el);
  } catch (_) { /* 入れられなくても縦に並ぶだけ */ }
};

// 画面テーマ。画面の種類ごとに おまかせ/ハロウィン/クラシック を選ぶ。
// タイトルとホームの絵も同じ3択でここから変えられる(絵を見て選びたいときは各アレンジ画面から)
function ScreenThemeModal({ screenTheme, onChange, titleArt, onChangeTitleArt, homeArt, onChangeHomeArt, onClose }) {
  const rows = [
    // タイトルは季節の絵(クリスマスなど・出してよい期間のもの)も選べる(r1125-061)
    { id: 'title', label: 'タイトル画面', value: titleArt, set: onChangeTitleArt, choices: [...SCREEN_THEME_CHOICES, ...titleArtOptionsAt().filter(option => !SCREEN_THEME_CHOICES.some(choice => choice.id === option.id)).map(option => ({ id: option.id, label: option.label }))] },
    // ホームも季節の絵(クリスマスなど・出してよい期間のもの)も選べる(r1125-059)
    { id: 'home', label: 'ホーム画面', value: homeArt, set: onChangeHomeArt, choices: [...SCREEN_THEME_CHOICES, ...homeArtOptionsAt().filter(option => !SCREEN_THEME_CHOICES.some(choice => choice.id === option.id)).map(option => ({ id: option.id, label: option.label }))] },
    ...SCREEN_THEME_READY_CATEGORIES.map(category => ({ ...category, value: screenTheme[category.id], set: choice => onChange(category.id, choice) })),
  ];
  const setAll = choice => { onChangeTitleArt(choice); onChangeHomeArt(choice); onChange('*', choice); };
  // 開いたときの値。「やめる」・窓の外を押したときはこの値へ戻す(2026-11-21 r1119-066②: 閉じる手段が「決定」しか無かった)
  const [initial] = React.useState(() => ({ title: titleArt, home: homeArt, theme: { ...(screenTheme || {}) } }));
  const cancel = () => {
    if (titleArt !== initial.title) onChangeTitleArt(initial.title);
    if (homeArt !== initial.home) onChangeHomeArt(initial.home);
    SCREEN_THEME_CATEGORIES.forEach(category => { if (screenTheme[category.id] !== initial.theme[category.id]) onChange(category.id, initial.theme[category.id]); });
    onClose();
  };
  // 「おまかせ」がいま何になるか(AT-2611E-161)。クリスマスとお正月の絵はタイトルとホームだけ・その期間だけ
  const nowMs = Date.now();
  const season = titleArtXmasOpenAt(nowMs) ? { name: 'クリスマス', span: 'クリスマスイベント', until: TITLE_ART_XMAS_UNTIL() } : newyearArtOpenAt(nowMs) ? { name: 'お正月', span: 'お正月', until: NEWYEAR_ART_UNTIL() } : null;
  const seasonEnd = (() => { try { const d = new Date(season.until - 60000 + 9 * 3600000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`; } catch (_) { return ''; } })();
  const autoNote = season
    ? jaWrapParts(`いまは${season.span}の期間中`, <span style={{ whiteSpace: 'nowrap' }}>{seasonEnd ? `(${seasonEnd}まで)。` : '。'}</span>, `タイトル画面とホーム画面は${season.name}、ほかの画面はクラシックです。期間が終わると、どれもクラシックに戻ります。`)
    : 'いまは、どの画面もクラシックです。';
  ensureArtPickerCss();
  if (homeRefreshOn()) return <ScreenThemeStone rows={rows} note={autoNote} setAll={setAll} onCancel={cancel} onClose={onClose} titleArt={titleArt} homeArt={homeArt}/>;
  const chip = (selected) => `min-h-[44px] min-w-0 rounded-lg border px-1 text-[11px] font-black ${selected ? 'border-amber-300 bg-amber-500/25 text-amber-100' : 'border-white/15 bg-white/5 text-slate-300'}`;
  // 窓は共通の3段の型(ModalSheet・41-screen-ui.jsx)。中身だけを巻き、「やめる/決定」はいつも下に見える(r1119-066①)
  return (
    <ModalSheet title="画面テーマ" onClose={cancel} size="wide" dataProps={{'data-screen-theme-picker':'',onPointerDown:e=>e.stopPropagation()}}
      footer={<><ModalSheetButton back onClick={cancel}>やめる</ModalSheetButton><ModalSheetButton kind="go" onClick={onClose} data-screen-theme-ok>決定</ModalSheetButton></>}>
      <p className="text-[12px] font-bold leading-relaxed text-slate-300" style={JA_LABEL_STYLE}>{jaWrap('画面の種類ごとに見た目を選べます。「おまかせ」は季節に合わせて切り替わります。')}</p>
      <p className="mt-1 text-[11px] font-bold leading-relaxed text-amber-100/90" style={JA_LABEL_STYLE} data-screen-theme-auto-note>{jaWrap(autoNote)}</p>
      <div className="mt-2 rounded-xl border border-amber-300/40 bg-amber-500/10 p-2">
        <b className="block text-[12px] font-black text-amber-100">まとめて変える</b>
        <div className="mt-1.5 mh-theme-chips">{SCREEN_THEME_CHOICES.map(choice => <button key={choice.id} type="button" onClick={() => setAll(choice.id)} className={chip(false)}>{choice.label}</button>)}</div>
      </div>
      {/* 横の低い画面は2列に並べ、一度に見える場面を増やす */}
      <div className="mt-2 grid grid-cols-1 gap-2 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-2">{rows.map(row => (
        <div key={row.id} data-screen-theme-row={row.id} className="rounded-xl border border-white/10 bg-white/5 p-2">
          <b className="block text-[12px] font-black text-white">{row.label}</b>
          {/* 見出しをくり返すだけの説明(「マーケット／マーケット」)は出さない(2026-11-23 API 総点検③ settings-theme) */}{row.desc && row.desc !== row.label && <small className="block text-[10px] font-bold text-slate-400">{row.desc}</small>}
          <div className="mt-1.5 mh-theme-chips" data-screen-theme-chips>{(row.choices || SCREEN_THEME_CHOICES).map(choice => <button key={choice.id} type="button" aria-pressed={row.value === choice.id} onClick={() => row.set(choice.id)} className={chip(row.value === choice.id)}>{choice.label}</button>)}</div>
        </div>
      ))}</div>
    </ModalSheet>
  );
}
