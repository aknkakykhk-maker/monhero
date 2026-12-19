// ==== 画面: モンヒロビート(演奏画面以外) ====
//
// MonsterHeroGame から切り出した9画面目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-10)。
// 曲えらび・案内・マスモン枠・全国ランキング・入口の案内の5つ。
//
// 【この画面ならではの注意】
// ・**演奏画面(RHYTHM_PLAY / RhythmTapTest)は触っていない。** タイミング基盤は STEP 9 の領域で、
//   REGRESSION_RISK_MAP.md §4-1 の「構造目的では変更しない」対象
// ・曲を決めて演奏へ入る処理(全画面化の要求・静音・setRhythmPlay)は、
//   「指で押した直後」でないとブラウザに断られるため、中身は MonsterHeroGame 側に残して
//   onPlaySong として受け取る
// ・オプション画面(RHYTHM_OPTIONS)は前から共有層 29 の RhythmOptions に出ているので対象外
// ・∞周回を裏で走らせたままモンヒロビートへ来ている場合(rhythmBackgroundRun)は
//   戻り先が変わる。判断は本体に残し、画面は onExit を呼ぶだけ

function RhythmInfoScreen({
  returnToHome,
}) {
  return (
      <main data-rhythm-info className="flex h-full flex-1 flex-col bg-slate-950 text-white">
        <header className="z-10 flex shrink-0 items-center gap-2 border-b border-cyan-400/15 bg-slate-950/95 px-3 py-1" style={{paddingTop:'calc(0.25rem + var(--mh-sa-top))'}}>
          <button aria-label="HOMEへ戻る" onClick={returnToHome} className="flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"><ArrowLeft size={18}/><span className="whitespace-nowrap text-[11px] font-black">HOMEへ戻る</span></button>
          <div className="min-w-0"><small className="block text-[8px] font-black text-cyan-300">COMING SOON</small><h2 className="text-sm font-black tracking-widest text-cyan-200">モンヒロビート</h2></div>
        </header>
        <div className="flex-1 overflow-y-auto mh-scroll px-4 pb-6 pt-3" style={{paddingBottom:'calc(1.5rem + var(--mh-sa-bottom))'}}>
          <div className="my-6 text-center text-6xl">🎵</div>
          <h3 style={JA_WRAP_STYLE} className="text-center text-xl font-black text-cyan-200">{jaWrap('モンヒロビートは準備中です')}</h3>
          <p style={JA_WRAP_STYLE} className="mt-3 text-[11px] leading-relaxed text-slate-300">
            {jaWrap('曲に合わせて、6つのレーンを流れてくるノーツを演奏する音ゲーのモードです。')}
          </p>
          <p style={JA_WRAP_STYLE} className="mt-2 text-[11px] leading-relaxed text-slate-300">
            {jaWrap('設定したマスモンが曲の途中で「モンスターノーツ」になって流れてきて、取ると血統ごとの力が働く予定です。')}
          </p>
          <div className="mt-4 rounded-2xl border border-amber-300/40 bg-amber-500/10 p-3">
            <b className="text-[11px] font-black text-amber-200">正式実装前のお知らせ</b>
            <small style={JA_WRAP_STYLE} className="mt-1 block text-[10px] leading-relaxed text-amber-100/90">
              {jaWrap('いまは譜面を制作している段階です。通常プレイからは開始できません。ハイスコアの記録や報酬の付与も行いません。')}
            </small>
          </div>
          <button onClick={returnToHome} className="mt-5 min-h-[48px] w-full rounded-xl bg-slate-700 text-sm font-black">HOMEへ戻る</button>
        </div>
      </main>
  );
}

// 曲えらびのアシスト・ミラー譜面の切り替え(キー・絵・名前・ONの色)。縦は上の題名の行、横はジャケットの右に同じものを置く
const RHYTHM_SELECT_PLAY_MODES=[['assistMode','🛟','アシスト','border-emerald-300 bg-emerald-600/80 text-white'],['mirrorChart','↔','ミラー譜面','border-sky-300 bg-sky-600/80 text-white']];/* 縦の頭のボタンは絵と色を使わずランプで見せる(2026-12-05)。絵と色は横の下の列で使う */
// デバッグの全解放の曲えらび(debugAll)で並べる曲。'proto' は試作の枠だけ、それ以外は公開曲・公開前・デバッグ用の曲と試作の枠を全部。
// 譜面が1つも無い曲(曲の一覧の部品も並べない)は先に外して、切り替えに出す曲の数と一覧をそろえる
const rhythmDebugSelectSongs=(filter)=>{
  const proto=typeof RHYTHM_PROTO_SONGS!=='undefined'&&Array.isArray(RHYTHM_PROTO_SONGS)?RHYTHM_PROTO_SONGS:[];
  const playable=song=>!!song&&RHYTHM_PLAY_DIFFICULTIES.some(d=>rhythmChartPlayable(song,d.id));
  return (filter==='proto'?[...proto]:[...RHYTHM_SONGS,...proto]).filter(playable);
};
// 切り替えに出す曲の数。一覧は同じ曲の版(full・short など)を1行にまとめるので、その行の数で数える
const rhythmDebugSelectRowCount=(filter)=>new Set(rhythmDebugSelectSongs(filter).map(song=>rhythmSongVersionHead(song.songId))).size;
function RhythmSongSelectScreen({
  catchingUp, difficulty, dismissQuickRhythmBackground, dismissRhythmEventNotice, dismissRhythmSixLaneIntro, rhythmSixLaneIntroVisible, dismissRhythmLookIntro, rhythmLookIntroVisible, onTryRhythmLook, exitingQuickRun, handleGiveUp, mainHero,
  onExit, onOpenEventRanking, onOpenHelp, onOpenMulti = null, onOpenMonsterSlots, onOpenOptions, onOpenRanking,
  onPlaySong, onListenSong=null, onListenOptions=null, onToggleRhythmSetting, quickClearCounts, quickRhythmBackgroundVisible, quickRunDetailOpen, quickRunFinishReasonText,
  quickRunPendingRewards, quickRunProgress, quickRunResumable, quickRunStartError, quickRunStopConfirm,
  repeatTemplateForNewRun, resultProcessing, resumeQuickRunFromRhythm, returnToBackgroundRun, returnToHome,
  rhythmBackgroundRun, rhythmBestRecords, rhythmSettings, rhythmEventNotice, rhythmSelectView, rhythmSelectedDifficultyId, rhythmSelectedSongId,
  rhythmSongListScrollRef, runStage, runStageRef, saveRhythmSelectView, setQuickRunDetailOpen,
  setQuickRunStartError, setQuickRunStopConfirm, setRhythmSelectedDifficultyId, setRhythmSelectedSongId, spotClass,
  startQuickRunFromRhythm, wave, monsterSlots=[], raidChallenge=null, debugAll=false,
}) {
      // ★デバッグの全解放の曲えらび(debugAll・2026-10-26 社長室「デバッグモードが分かりにくい: モンヒロビートのデバッグの曲えらびを本物と同じ画面に」)。
      //   同じ画面を使い、曲は公開曲・公開前・試作の枠を全部、難易度は HELL まで、鍵は見ない(unlockAll)。演奏は記録しない(呼ぶ側が from:'proto')。
      //   デバッグで意味の無いもの(周回の帯と入口・イベントやビートPの案内・一度きりの案内・ランキング)は出さない。本物の曲えらびは何も変わらない
      if(debugAll){quickRunProgress=null;raidChallenge=null;rhythmEventNotice=null;quickRhythmBackgroundVisible=false;rhythmSixLaneIntroVisible=false;rhythmLookIntroVisible=false;exitingQuickRun=false;}
      // 試作の枠だけに絞る切り替え(社長室「試作の切り替えを目立つ形で」)。画面を離れたら「すべて」に戻る
      const [debugSongFilter,setDebugSongFilter]=useState('all');
      const songs=debugAll?rhythmDebugSelectSongs(debugSongFilter):rhythmDemoSongs(RHYTHM_SONGS);
      // 5難易度 + HELL(HELL は譜面がある曲だけボタンに出る。rhythmDemoDifficulties が空の譜面を外す)
      // レイドバトルへ挑んでいるあいだも同じ(2026-10-21 社長「選べるようにして重みも上げる」。HELL の重みは RAID_JACK_RHYTHM_DIFFICULTY_FACTORS)
      const difficulties=debugAll?RHYTHM_PLAY_DIFFICULTIES:rhythmDemoDifficultyList(RHYTHM_PLAY_DIFFICULTIES);
      // 今週の対象曲の名前。曲名はデータから引くので、ここに書き写さない。
      // 副題まで入れるのは rhythmSongFullName の役目(原曲とリミックスが同じ displayName を持つため)
      const eventSongTitles=rhythmEventNotice
        ?rhythmEventDivisions(rhythmEventNotice,RHYTHM_SONGS).filter(division=>division.songId).map(division=>division.lockedText||rhythmSongFullName(division.song)||division.songId)
        :[];
      // ビートP交換所は常設。獲得案内は、開催中だけ「獲得期間中」を出す
      // (2026-09-24・ユーザー指示「いつでももらえるように。ただしイベント時の1/5」。
      //  非開催中の「いつでも貯まります」の帯は 2026-09-26 に外した)。
      const beatPointReleased=!debugAll&&RELEASE_FLAGS.rhythmEventPoints===true;
      const beatPointEvent=beatPointReleased?rhythmLimitedEventAt(Date.now()):null;
      const beatPointTargetSong=!!beatPointEvent&&rhythmEventHasSong(beatPointEvent,rhythmSelectedSongId);
      // ビートPアップキャンペーン(2026-09-28)。ランキングイベントと重なったときはイベントの帯を出す
      // (計算もイベントのほうを使う。rhythmEventPointAwardAt)。開いているあいだは描き直すたびに数え直す
      const beatPointCampaign=beatPointReleased&&!beatPointEvent?rhythmEventPointCampaignAt(Date.now()):null;
      // イベントと周回キャンペーンが重なったときは、イベントの帯に「周回 ◯倍」を足す(キャンペーンの帯は出ないため。2026-11-02)
      const eventLoopCampaign=beatPointEvent?rhythmLoopCampaignAt(Date.now()):null;
      // 獲得期間の終わり(2026-11-29 API総点検 AT-2611E-024: 「獲得期間中」とだけ出て、いつまでかがどこにも無かった)。キャンペーンの帯と同じ「〜11/30(月) 0:00」の形
      //   endAt は「その時刻より前まで」なので、画面用の displayEndAt が無いイベントは1分前を出す(HOME の札の「〜11/29 23:59」とそろえる)
      const beatPointEventEndText=beatPointEvent?rhythmEventJstText(beatPointEvent.displayEndAt?Date.parse(beatPointEvent.displayEndAt):Date.parse(beatPointEvent.endAt)-60000):'';
      // 横持ちの左の細い列(幅104px)へ入れる札。中身は縦持ちの帯と同じ
      const beatPointSideCard=beatPointCampaign
        ?<div data-rhythm-beat-band-landscape data-rhythm-beat-point-campaign-side className="rounded-xl border border-amber-300/40 bg-amber-500/10 px-1.5 py-1 text-left text-[10px] font-black leading-tight text-amber-100">
          <span className="block rounded-full bg-amber-400 px-1 text-[10px] leading-4 text-slate-950">ビートP ×{beatPointCampaign.boost}</span>
          <span className="mt-0.5 block">キャンペーン中</span>
          {Number(beatPointCampaign.loopBoost)>0&&<span className="block">周回 {beatPointCampaign.loopBoost}倍</span>}
          <span className="block text-amber-200/80">〜{rhythmEventJstText(Date.parse(beatPointCampaign.displayEndAt||beatPointCampaign.endAt))}</span>
        </div>
        :beatPointEvent
          ?<div data-rhythm-beat-band-landscape data-rhythm-beat-point-active-side className="rounded-xl border border-violet-400/30 bg-violet-950/25 px-1.5 py-1 text-left text-[10px] font-black leading-tight text-violet-100">
            <span style={JA_WRAP_STYLE} className="block text-violet-50">{jaWrap('ビートP獲得期間中')}</span>
            {eventLoopCampaign&&<span className="block text-amber-200">周回 {eventLoopCampaign.loopBoost}倍</span>}
            <span data-rhythm-beat-point-event-end className="block text-violet-200/80">〜{beatPointEventEndText}</span>
            <span style={JA_WRAP_STYLE} className="mt-0.5 block text-violet-200/80">{beatPointTargetSong?jaWrap(`選択中のイベント対象曲は${rhythmEventTargetPointLabel(beatPointEvent)}`):jaWrap('公開曲なら獲得できます')}</span>
          </div>
          :null;
      // 所持ビートP(2026-09-28・ユーザー指示「曲選択画面で邪魔にならないところにビートPの表示を作って」)。
      // 題名の下に小さく1行だけ出す。ヘッダーの高さはボタン(44px)で決まっているので、この1行を足しても高さは変わらず、曲の一覧も減らない。
      // 画面を開くたびに保存値から読み直す(演奏から戻るとこの部品は作り直されるので、そのたびに最新になる)。読めないあいだは出さない
      const [beatPointBalance,setBeatPointBalance]=React.useState(null);
      // 曲えらびの上のイベント案内は、最初はたたんだ帯で出す(2026-11-02 社長「C たたんだ形で出す」。
      //   開いた形だと縦画面 390×844 で曲の一覧が下の欄の裏に隠れた)。押すと開く。保存はしない(開くたびにたたんだ形から)
      const [eventNoticeOpen,setEventNoticeOpen]=React.useState(false);
      React.useEffect(()=>{
        if(!beatPointReleased)return undefined;
        let alive=true;
        loadRhythmEventPoints().then(value=>{if(alive)setBeatPointBalance(value);}).catch(()=>{});
        return ()=>{alive=false;};
      },[beatPointReleased]);
      // 持っている有料の曲(2026-11-13)。買うとビートPの表示も減らす。デバッグの全解放では何も止めない
      const ownedSongs=useRhythmOwnedSongs();
      const buySong=async song=>{const r=await rhythmSongBuy(song.songId);if(r&&typeof r.eventPoints==='number')setBeatPointBalance(r.eventPoints);return r;};
      // ===== クイック∞周回の進捗(docs/spec/QUICK_RHYTHM_LINK.md PR6) =====
      // 1行の帯は、縦持ちならヘッダーの下、横持ちならヘッダーの空きへ入れる。
      // 横は上のタブに余白があるので、そこを使えば曲の一覧を押し下げずに済む
      // (2026-09-07・ユーザー提案)。縦は余白が無いので今までどおり下に置く。
      // 中身は同じものを使い回す(2つ書くと片方だけ直す事故が起きる)。
      const quickRunBandLabel = quickRunProgress
        ? (quickRunProgress.finished
          // なぜ終わったかまで出す。「終わりました」だけだと、負けたのか
          // アプリが裏に回ったのか分からなかった(2026-09-07・ユーザー報告)
          ? `${quickRunFinishReasonText(quickRunProgress.reason)}（タップで結果へ）`
          // ★演奏で何周ぶん入ったかは曲リザルトで出す。ここはいま何WAVE・何周目かを
          //   出す唯一の場所なので、知らせを重ねない
          //   (2026-09-07・ユーザー提案「曲リザルトの画面で出すほうがいい。
          //    そうしたら帯にわざわざ何周分追加とか表示する必要もない」)
          : `WAVE ${wave}/10 ・ ${quickRunProgress.loops}周目${catchingUp?' ・ 追いつき中':''}`)
        : '';
      // ★縦の帯は1行の文字(10px)だけなので、高さは30pxにする(2026-09-28・ユーザー指示
      //   「クイック周回の帯が縦に無駄に広いから狭くして縦幅の確保して」。以前は44pxで、そのぶん曲の一覧が狭かった)。
      //   横幅いっぱいのボタンなので、30pxでも押し損ねにくい
      const quickRunBandButton = quickRunProgress
        ? <button type="button" data-quick-run-band onClick={()=>setQuickRunDetailOpen(open=>!open)} aria-expanded={quickRunDetailOpen} aria-label="クイック周回の進捗"
            className="flex min-h-[30px] w-full items-center gap-2 px-3 py-0.5 text-left active:scale-[.995]">
            <span className={`shrink-0 text-[10px] font-black ${quickRunProgress.finished?'text-amber-200':'text-fuchsia-200'}`}>{quickRunProgress.finished?'⏹':'⚔'}</span>
            <span className="min-w-0 flex-1 truncate text-[10px] font-black text-slate-200">{quickRunBandLabel}</span>
            <span className="shrink-0 text-[9px] font-black text-slate-400">{quickRunDetailOpen?'▲':'▼'}</span>
          </button>
        : null;
      // 周回していないときの「ここから始める」。帯と同じく、縦持ちはヘッダーの下・
      // 横持ちはヘッダーの空きへ入れる。中身は1つ作って使い回す(2つ書くと片方だけ直す事故になる)。
      // ★塗りつぶしをやめて枠だけにし、主張を抑える。モンヒロビートだけで遊ぶ人には
      //   関係のないボタンなので、大きく出しすぎない(2026-09-07・ユーザー指摘)
      const quickRunStartNode = !debugAll && !quickRunProgress && !runStage
        ? (repeatTemplateForNewRun()
          ? <button style={JA_WRAP_STYLE} type="button" data-quick-run-start-button onClick={()=>{if(!startQuickRunFromRhythm())setQuickRunStartError(true);}}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-fuchsia-400/40 px-2 text-[10px] font-black text-fuchsia-200 active:scale-[.98]">{jaWrap('裏でクイックの∞周回を始める')}</button>
          // ★案内は1行に畳んでおき、知りたい人だけ開く。3行の説明文が曲の一覧の上に
          //   いつも居座っていて、縦画面で見える曲がそのぶん減っていた。
          //   開け閉めはブラウザの <details> に任せる(状態を持たないので、どこへ置いても同じに動く)
          : <details data-quick-run-start-hint className="group px-1 py-0.5 text-[10px] leading-relaxed text-slate-500">
              <summary className="flex min-h-[32px] cursor-pointer list-none items-center gap-1 font-black text-slate-400 [&::-webkit-details-marker]:hidden">
                <span style={JA_WRAP_STYLE} className="min-w-0 flex-1 truncate">{jaWrap('裏でクイックの∞周回を回すには？')}</span>
                <span aria-hidden="true" className="shrink-0 text-slate-500 group-open:rotate-180">▾</span>
              </summary>
              <p className="pb-1" style={JA_WRAP_STYLE}>{jaWrap('クイックで1度∞周回を始めるか、M/B管理の「AUTO設定 → モンヒロビート中に回すクイック周回」で勇者モン・配置距離・難易度を決めてください。')}</p>
            </details>)
        : null;
      // ===== 💬でまとめて畳む(2026-10-10・改善部の提案 K3・社長の選択「💬で3つまとめて畳む」) =====
      // 曲えらびの💬(助手のひとこと)を畳んでいるときは、一覧の上の吹き出し(一度きりの案内・週間イベント)と、
      // 縦持ちの「裏でクイック…」の行も一緒に畳む。答えは曲えらびの部品と同じ rhythmSelectNoticeOpen(保存は今の見た目の設定のまま)。
      // ★裏で周回が動いているときの帯(負けて止まった・始め直すなど)は畳まない。大事な知らせは見えたままにする
      const selectNoticeShort=useRhythmShortPortrait();
      const selectNoticesOpen=rhythmSelectNoticeOpen(normalizeRhythmSelectView(rhythmSelectView),rhythmPlayedSongCount(rhythmBestRecords),selectNoticeShort);
      const quickRunStartRowVisible=!debugAll&&!quickRunProgress&&!runStage;
      const foldedNoticeCount=selectNoticesOpen?0:
        [!!rhythmEventNotice,!!rhythmSixLaneIntroVisible,!!rhythmLookIntroVisible,!!quickRhythmBackgroundVisible].filter(Boolean).length;
      return (
      <main data-rhythm-demo-home={debugAll?undefined:true} data-rhythm-debug-select={debugAll?true:undefined} className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-white">
        {/* 周回を締めているあいだ。いまは報酬の付与と記録だけで端末の中で完結するので
            ほぼ一瞬だが、まれに引っかかったときに2度押しされないよう薄い幕だけ残す
            (2026-09-14・ユーザー指摘「待ち時間が長くてストレス」。
             それまでは進んでいるターンの演出の終わりを待っていて、実測で3〜6秒かかっていた。
             いまは returnToHome がランの世代を1つ進めて演出を止めるので、待つ必要がない) */}
        {exitingQuickRun&&<div data-rhythm-exiting-run role="status" aria-live="polite"
          className="absolute inset-0 z-[90000] flex items-center justify-center bg-slate-950/60 px-6 text-center">
          <b className="text-sm font-black text-amber-200">周回を終えています…</b>
        </div>}
        {/* 幅360px未満(320px など)は左右の余白を2px詰める。縦横ボタンを押しやすく幅44pxにしたぶん、題名「曲選び」が「曲…」と切れていた(2026-12-17) */}
        <header className="z-10 flex shrink-0 items-center gap-1 border-b border-cyan-400/15 bg-slate-950/95 px-2 max-[359px]:px-1.5 py-1" style={{paddingTop:'calc(0.25rem + var(--mh-sa-top))'}}>
          {/* ★裏でクイック∞周回が回っていても、ここからHOMEへ戻れる
              (2026-09-13・ユーザー指摘「止めないでもホームに戻れて自動的に周回も
               終わるようにしたい」)。それまでは「⚔ バトルへ戻る」しかできず、
              バトルで∞を切ってからHOMEへ、という2工程になっていた。
              ★押すと周回を締めてから戻る(そこまでのWAVEぶんの報酬は入る)ので、
              ボタンの見た目でもそれが分かるようにしてある(⏹ と琥珀色)。
              誤って押しても報酬は捨てないが、「終わる」ことは先に伝える。
              ★バトルを見に行きたいときは、周回の帯の詳細にある「⚔ バトルへ戻って…」から。 */}
          {/* ★押したあとはHOMEへ抜けるまで数秒かかる(報酬の付与・送信・バトルの演出の終わり待ち)。
              そのあいだは押せなくし、何を待っているのかを畫面で言う(2026-09-13) */}
          {/* 曲えらびの戻るはモードえらびへ(2026-10-03)。∞周回を締めてHOMEへ戻るボタンは、モードえらびの左上へ移した */}
          <button data-rhythm-song-select-back type="button" aria-label={debugAll?'モンヒロビートのデバッグへ戻る':'モード選びへ戻る'} title={debugAll?'デバッグへ戻る':'モード選びへ戻る'}
            onClick={onExit}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-0.5 px-1 text-slate-300"><ArrowLeft size={20}/>{/* 幅500px未満は矢印だけ(題「曲選び」とビートPが「曲…」「0 ビ…」と切れていた・2026-11-22 r1119-094 点検 N7。
              380px で分けていたが、縦の390・430幅でもアシスト・ミラー・横・設定の4つと並んで切れていた・2026-11-29 API総点検 AT-2611E-002) */}<span className="whitespace-nowrap text-[11px] font-black max-[499px]:hidden">{debugAll?'デバッグへ戻る':'モード選びへ戻る'}</span></button>
          {/* ボタンが4つ並ぶので、題名は縮んでも1行のまま(truncate)にする。
              折り返すとヘッダーが2行になり、そのぶん曲の一覧が減るため */}
          <div className="min-w-0 flex-1">
            {/* 「体験版」の札は、右のボタンの幅を空けるためこの小さな行へ入れた(2026-10-01)。
                題名はヘルプや案内と同じ呼び名「曲えらび」にそろえた(以前は「楽曲選択」) */}
            {/* 英字の飾り「MONBEAT」は外した(2026-12-05 r1205-045 見た目の決まり §0b-7) */}<small className="flex items-center gap-1.5 text-[10px] font-black leading-none text-fuchsia-300 empty:hidden">{/* 本オープン(2026-11-09 10:00)のあとは「体験版」を出さない(2026-11-08 ミハリ S1)。デバッグの「記録しない」は今までどおり */}{(debugAll||!(typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS.rhythmGrandOpen===true))&&<span data-rhythm-demo-badge data-rhythm-debug-select-badge={debugAll?true:undefined} className="rounded-full border border-amber-300/60 bg-amber-500/15 px-1.5 py-px text-[10px] tracking-normal text-amber-200">{debugAll?'記録しない':'体験版'}</span>}</small>
            {/* 幅の狭い端末(320px など)は縦の題名の行にアシスト・ミラーが入るので、♪と字の間隔を詰めて「曲えらび」を収める(2026-10-19) */}
            <h2 className="truncate text-base font-black leading-tight text-white">曲選び</h2>
            {beatPointReleased&&Number.isFinite(beatPointBalance)&&<small data-rhythm-beat-point-balance aria-label={`所持ビートP ${beatPointBalance.toLocaleString()}`}
              className="block truncate text-[11px] font-black leading-tight tabular-nums text-violet-100">{beatPointBalance.toLocaleString()} <span className="text-[10px] text-violet-300/80">ビートP</span></small>}
          </div>
          {/* 横持ちはここに余白があるので、周回の帯をヘッダーへ入れる(縦持ちでは出さない) */}
          {quickRunProgress&&<div data-quick-run-progress-header className="min-w-0 max-w-[260px] flex-1 rounded-lg border border-fuchsia-400/30 bg-slate-900/70">{quickRunBandButton}</div>}
          {/* 周回していないときの入口も、横持ちではここへ入れる(縦持ちでは出さない) */}
          {quickRunStartNode&&<div data-quick-run-start-header className="min-w-0 max-w-[260px] flex-1">{quickRunStartNode}</div>}
          {/* 縦⇄横の切り替え。端末の回転ロックを解除しに行かなくても横画面で遊べるようにする
              (2026-09-05・ユーザー指示「縦なら横に横なら縦に変わるボタン」) */}
          {/* 縦画面だけ、アシスト・ミラー譜面をここ(横・設定の左)へ置く(2026-10-19 社長「縦画面だと曲選択が見づらい。
              アシスト、ミラーとかを上部の空いてるとこに移動して」)。下の詳細の箱が1段低くなり、そのぶん曲の一覧が多く見える。
              形は横・設定と同じ「絵＋下に小さく名前」で、ONのときは色が付く。入/切の意味と保存は今までどおり(オプションの「演奏」タブと同じ値) */}
          <div data-rhythm-header-play-modes className="flex shrink-0 gap-1 landscape:hidden">
            {RHYTHM_SELECT_PLAY_MODES.map(([key,icon,name,on])=>{
              const active=!!(rhythmSettings&&rhythmSettings[key]);
              return <button key={key} type="button" data-rhythm-play-mode-toggle={key} data-rhythm-play-mode-place="header" aria-pressed={active}
                aria-label={`${name} ${active?'ON':'OFF'}`} title={name}
                onClick={()=>onToggleRhythmSetting&&onToggleRhythmSetting(key)}
                data-rhythm-play-mode-lamp={active?'on':'off'}
                className={`flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-1.5 leading-none ${active?'translate-y-px border-amber-200 bg-slate-800 text-white':'border-white/15 bg-slate-900/80 text-slate-300'}`}>
                {/* 入/切は「ON/OFF」の字でなくランプで見せる(見た目の決まり §3-3。入ると玉が灯る) */}
                <span aria-hidden="true" className={`block h-3 w-3 rounded-full ${active?'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]':'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`}/>
                <span className="text-[11px] font-black leading-none">{name==='ミラー譜面'?'ミラー':name}</span>
              </button>;
            })}
          </div>
          <RhythmOrientationButton/>
          {/* 右上の4つのボタンは「絵＋下に小さく名前」の同じ形(2026-10-01・ユーザー指摘「マスモン設定ボタン自体も
              分かりづらいから画面幅を無駄にせず分かりやすいように」)。絵文字だけだと何のボタンか分からなかった。
              マスモンのボタンは、設定中の子の顔を重ねて並べる(何体入っているかもひと目で分かる)。幅は前と同じくらい */}
          {/* 対戦・遊びかた・マスモン設定は、モードえらびの画面へ移した(2026-10-03・ユーザー指示「これによって曲選択画面の
              上の帯にスペースができる」)。オプションは曲を選びながら速さなどを変えたいので、ここに残す */}
          <button data-rhythm-demo-options aria-label="オプション" title="オプション"
            onClick={onOpenOptions}
            className={`flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/15 bg-slate-900/80 px-1 leading-none text-slate-200${spotClass('options')}`}><span className="text-[11px] font-black leading-none">設定</span></button>
        </header>
        {/* デバッグの全解放のときだけ: 試作の枠だけに絞る切り替え(社長室「試作の切り替えを目立つ形で」)。曲の数も出す */}
        {debugAll&&(()=>{const protoCount=rhythmDebugSelectRowCount('proto'),allCount=rhythmDebugSelectRowCount('all');
          return <div data-rhythm-debug-song-filter role="radiogroup" aria-label="並べる曲" className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-amber-400/30 bg-amber-950/30 px-2 py-1.5">
            {[['all',`全ての曲(${allCount})`],['proto',`🧪 試作だけ(${protoCount})`]].map(([id,label])=>{const on=debugSongFilter===id;
              return <button key={id} type="button" role="radio" aria-checked={on} data-rhythm-debug-song-filter-option={id} onClick={()=>setDebugSongFilter(id)}
                className={`min-h-[44px] rounded-xl border px-2 text-[12px] font-black leading-tight ${on?'border-amber-300 bg-amber-500/80 text-slate-950':'border-white/15 bg-slate-900/80 text-amber-100'}`}>{label}</button>;})}
          </div>;})()}
        {/* レイドバトルのモンヒロビート挑戦で開いたときの帯(2026-10-06・ユーザー指示)。遊んだ1曲のスコアが、ボスへのダメージになる。頭の絵文字はイベントのつなぎ口(39-raid-rhythm.jsx)の icon */}
        {raidChallenge&&<div style={JA_WRAP_STYLE} data-raid-challenge-banner role="status" className="shrink-0 border-b border-orange-300/40 bg-orange-950/80 px-3 py-1.5 text-center text-[10px] font-black leading-snug text-orange-100">
          {raidChallenge.icon||'🎃'} レイドバトル「{raidChallenge.tierName}{jaWrap('」に挑戦中。好きな曲と難易度を選んで、最後まで遊んでください。スコアがダメージになります(決定すると挑戦回数を1回使います)')}
        </div>}
        {/* ===== クイック∞周回の進捗(docs/spec/QUICK_RHYTHM_LINK.md PR6) =====
            常に出すのは1行だけ。曲の一覧を押し下げないよう、詳細はタップで開く。
            演奏中(RHYTHM_PLAY)はこの画面ではないので、そもそも出ない */}
        {quickRunProgress&&<div data-quick-run-progress className="shrink-0 border-b border-fuchsia-400/20 bg-slate-900/80">
          {/* 横持ちのときはヘッダーの中に同じものを出しているので、こちらは隠す */}
          <div data-quick-run-band-portrait>{quickRunBandButton}</div>
          {quickRunDetailOpen&&<div data-quick-run-progress-detail className="border-t border-white/10 px-3 py-2">
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
              <div className="flex justify-between gap-2"><dt className="text-slate-400">周回数</dt><dd className="font-black text-white">{quickRunProgress.loops}周</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-slate-400">難易度</dt><dd className="font-black text-white">{quickDifficultySetting(difficulty)?.label||difficulty}</dd></div>
              {(()=>{const pending=quickRunPendingRewards();return <>
              <div className="flex justify-between gap-2"><dt className="text-slate-400">経験値</dt><dd className="font-black text-cyan-200">+{Math.floor(quickRunProgress.xp+pending.xp).toLocaleString()}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-slate-400">ダイヤ</dt><dd className="font-black text-amber-200">+{Math.floor(quickRunProgress.gold+pending.gold).toLocaleString()}</dd></div>
              {(pending.xp>0||pending.gold>0)&&<div style={JA_WRAP_STYLE} className="col-span-2 text-[9px] text-slate-500">{jaWrap('うち今の周のぶん（経験値 +')}{Math.floor(pending.xp).toLocaleString()} ／ ダイヤ +{Math.floor(pending.gold).toLocaleString()}{jaWrap('）は、この周が終わったときに入ります（負けても、途中でやめても、ここまでのぶんは入ります）。')}</div>}
              {/* 直前の演奏で入ったぶん(2026-09-07・ユーザー提案) */}
              {/* 演奏で何周ぶん入ったかは、曲リザルト([data-rhythm-result-quick-run])で出す。
                  ここは進捗を見る場所なので、演奏1回ごとの知らせは重ねない
                  (2026-09-07・ユーザー提案) */}
              </>;})()}
              <div className="col-span-2 flex justify-between gap-2"><dt className="text-slate-400">勇者モン</dt><dd className="truncate font-black text-white">{mainHero?.masuName||mainHero?.name||'—'}</dd></div>
            </dl>
            <p style={JA_WRAP_STYLE} className="mt-1 text-[9px] leading-relaxed text-slate-400">{quickRunProgress.finished
              // 止まっていても、挑戦がまだ生きていれば続きから再開できる。
              // ★負けた・リタイアしたあとは「続き」が無い。ランの段階は残るので、
              //   段階の有無ではなく勝負がついたかどうかで分ける
              //   (2026-09-07・ユーザー報告「負けた場合は最初からにしないとおかしい」)
              ?(quickRunResumable
                ?jaWrap(`${quickRunFinishReasonText(quickRunProgress.reason)}。下の「再開する」で続きから回せます。`)
                :jaWrap(`${quickRunFinishReasonText(quickRunProgress.reason)}。続きはないので、始めるときは1周目からになります。バトルへ戻ると結果を見られます。`))
              :catchingUp
                ?jaWrap('演奏で止まっていたぶんを取り戻しています。しばらく速く進みます（バトルへ戻ると通常の速さに戻ります）。')
                // ★仕様が「曲の長さぶんの周回クリア」へ変わったので、文言もそちらへ合わせる
                //   (2026-09-07・ユーザー指摘「演奏中の文言ってこれであってる？仕様変わったよね？」。
                //    追いつき方式のころの説明が残っていた)。
                //   まだその難易度をクリアしていない人には入らないので、そこも言い分ける
                :rhythmPlayRunLoopsAllowed(difficulty,quickClearCounts)
                  ?jaWrap('ここにいるあいだも周回は進みます。演奏中は止まりますが、曲を最後まで演奏すると、その曲の長さぶんの周回がクリア扱いで入ります（2分台までは4周・3分台は6周…）。イベント開催中は、その対象曲だけ3倍（2分台6周・3分台9周）になります。')
                  :jaWrap('ここにいるあいだも周回は進みます。演奏中は止まり、そのぶんは曲のあとに速く進んで取り戻します。この難易度をクイックで1度クリアすると、演奏したぶんがそのまま周回クリアとして入るようになります。')}</p>
            {/* ===== ここから操作。状態は3つだけ(2026-09-07に整理) =====
                  ① 回っている                … バトルへ戻る ／ ここで周回をやめる
                  ② 止まった・挑戦は生きている … 周回を再開する ／ バトルへ戻る
                  ③ 止まった・勝負がついた     … 新しく周回を始める ／ バトルへ戻る(結果を見る)
                ★②と③の分かれ目は quickRunResumable。ランの段階(runStage)は負けても
                  残るので、段階の有無で分けると負けたあとに②が出てしまう
                  (2026-09-07・ユーザー報告)。
                ★どの状態でも「バトルへ戻る」は出す。行き先を失わないため */}
            {quickRunProgress.finished&&quickRunResumable&&<button type="button" data-quick-run-resume
              onClick={()=>{resumeQuickRunFromRhythm();}}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-emerald-300/60 bg-emerald-800/70 text-[11px] font-black text-emerald-50 active:scale-[.98]">▶ 周回を再開する</button>}
            {quickRunProgress.finished&&!quickRunResumable&&repeatTemplateForNewRun()&&<button style={JA_WRAP_STYLE} type="button" data-quick-run-restart
              disabled={resultProcessing}
              onClick={()=>{if(!startQuickRunFromRhythm())setQuickRunStartError(true);}}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-fuchsia-300/60 bg-fuchsia-800/70 text-[11px] font-black text-fuchsia-50 active:scale-[.98] disabled:opacity-50">{resultProcessing?'結果を記録しています…':jaWrap('⚔ 1周目から新しく始める')}</button>}
            {quickRunStartError&&<p style={JA_WRAP_STYLE} className="mt-1 text-[9px] font-black text-red-300">{jaWrap('いま周回を始められませんでした。編成のモンスターが見当たらないか、難易度がまだ解放されていません。')}</p>}
            <button style={JA_WRAP_STYLE} type="button" data-quick-run-progress-back onClick={()=>{if(runStageRef.current)returnToBackgroundRun();}}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-fuchsia-300/60 bg-fuchsia-800/70 text-[11px] font-black text-fuchsia-50 active:scale-[.98]">{quickRunProgress.finished&&!quickRunResumable?jaWrap('⚔ バトルへ戻って結果を見る'):'⚔ バトルへ戻る'}</button>
            {/* バトルへ行かずにここで終わらせる(2026-09-07・ユーザー指示
                「バトルにいかなくてもクイック周回を止められるようにしたい」)。
                やめ方は「あきらめる」と同じで、そこまでにクリアしたWAVEの報酬が
                その場で入る(ユーザー選択「その周も終わらせて報酬を受け取る」)。
                ★時間をかけて積み上げるものなので、誤って押しても止まらないよう確認をはさむ */}
            {!quickRunProgress.finished&&quickRunResumable&&(quickRunStopConfirm
              ? <div data-quick-run-stop-confirm className="mt-2 rounded-xl border border-amber-400/50 bg-amber-950/30 p-2">
                  <p style={JA_WRAP_STYLE} className="text-[9px] leading-relaxed text-amber-100">{jaWrap('周回をやめますか？ いまの周もここで終わり、クリアしたWAVEぶんの報酬が入ります。')}</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button type="button" onClick={()=>setQuickRunStopConfirm(false)}
                      className="min-h-[44px] rounded-lg border border-white/20 text-[10px] font-black text-slate-300 active:scale-[.98]">続ける</button>
                    <button type="button" data-quick-run-stop-yes onClick={()=>{setQuickRunStopConfirm(false);void handleGiveUp();}}
                      className="min-h-[44px] rounded-lg border border-amber-300/70 bg-amber-800/60 text-[10px] font-black text-amber-50 active:scale-[.98]">周回をやめる</button>
                  </div>
                </div>
              : <button type="button" data-quick-run-stop onClick={()=>setQuickRunStopConfirm(true)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 text-[10px] font-black text-slate-400 active:scale-[.98]">⏹ ここで周回をやめる</button>)}
          </div>}
        </div>}
        {/* 週間ランキングの「今週の対象曲」案内(docs/spec/RHYTHM_RANKING.md §10.2)。
            その週の初回に1度だけ出す。閉じるか、その週にもう1度見たら出ない。
            ★ヘルプと更新履歴は探しに行った人しか読まないので、画面のなかでも伝える(CLAUDE.md ⑤) */}
        {selectNoticesOpen&&rhythmEventNotice&&!eventNoticeOpen&&<div data-rhythm-event-notice data-rhythm-event-notice-folded className="shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2">
          <div className="flex items-center gap-1">
            <button style={JA_WRAP_STYLE} type="button" data-rhythm-event-notice-toggle aria-expanded="false" onClick={()=>setEventNoticeOpen(true)}
              className="min-h-[44px] min-w-0 flex-1 text-left text-[11px] font-black leading-tight text-amber-200 active:scale-[.99]">
              🏆 {rhythmEventNotice.kind==='limited'?<>{jaWrap(rhythmEventNotice.name)} 開催中！</>:jaWrap('今週の対象曲')}<span className="ml-1 text-[10px] text-fuchsia-200">▼ 開く</span>
            </button>
            <button type="button" data-rhythm-event-notice-close onClick={dismissRhythmEventNotice} aria-label="この案内を閉じる" className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black">×</button>
          </div>
        </div>}
        {selectNoticesOpen&&rhythmEventNotice&&eventNoticeOpen&&<div data-rhythm-event-notice data-rhythm-event-notice-open-body className="shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2 py-1">
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1">
              <button type="button" data-rhythm-event-notice-toggle aria-expanded="true" onClick={()=>setEventNoticeOpen(false)}
                className="min-h-[44px] w-full rounded-lg text-left text-[10px] font-black text-fuchsia-200 active:scale-[.99]">▲ たたむ</button>
              <AssistantBubble scene="rhythmWeeklyEvent" condition={rhythmEventNotice.kind==='limited'?'limited':null} compact/>
              {/* 期間限定のときはイベントの名前を出す。「今週の対象曲」のままだと、
                  週間ランキングが動いていると誤解される */}
              <RhythmEventBanner event={rhythmEventNotice} className="mt-1"/>
              {rhythmEventNotice.kind==='limited'&&<p className="mt-1 truncate text-[10px] font-black text-amber-200">🏆 {rhythmEventNotice.name} 開催中！</p>}
              <p className="mt-1 text-[10px] font-black leading-tight text-fuchsia-100">{rhythmEventSongsLabel(rhythmEventNotice)}：{eventSongTitles.join(' ／ ')}</p>
              <button style={JA_WRAP_STYLE} type="button" data-rhythm-event-notice-open onClick={onOpenEventRanking}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-fuchsia-400/40 px-2 text-[10px] font-black text-fuchsia-200 active:scale-[.98]">🏆 {rhythmEventNotice.kind==='limited'?jaWrap('イベントランキングを見る'):'週間ランキングを見る'}</button>
            </div>
            <button type="button" data-rhythm-event-notice-close onClick={dismissRhythmEventNotice} aria-label="この案内を閉じる" className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black">×</button>
          </div>
        </div>}
        {/* ビートPアップキャンペーン中の帯。2行に折り返して曲の一覧を押し下げていた
            (2026-09-28 ユーザー指摘「縦スペース取られてるし文字列が悪い」)。
            いちばん知りたい「ビートP×5」を札にして左へ、終わりの時刻を右へ置き、必ず1行に収める。
            「公開曲なら」などの細かい条件は交換所の知らせとヘルプに任せる */}
        {/* 横持ちでは、この帯が右の列(難易度・決定)まで押し下げ、高さ360pxの端末で「決定」が画面の下へ5pxはみ出していた
            (2026-09-28)。縦持ちだけここへ置き、横持ちは曲の一覧の左の細い列へ小さな札として移す(beatPointSideCard)。
            出し分けは index.html の素のCSS(見た目の案内・クイック周回の帯と同じ考え方) */}
        {(beatPointCampaign||beatPointEvent)&&<div data-rhythm-beat-band-portrait className="shrink-0">
          {beatPointCampaign&&<div data-rhythm-beat-point-campaign className="shrink-0 flex items-center gap-2 whitespace-nowrap border-b border-amber-300/25 bg-amber-500/10 px-3 py-0.5 text-[10px] font-black leading-5 text-amber-100">
            <span className="shrink-0 rounded-full bg-amber-400 px-2 text-[10px] font-black leading-4 text-slate-950">ビートP ×{beatPointCampaign.boost}</span>
            {/* 細い端末(320幅)で「周回 5倍」のほうが「…」に消えていた。縮めるのはイベント名だけにし、倍率は必ず見せる(2026-10-26) */}
            <span className="flex min-w-0"><span className="min-w-0 truncate">{beatPointCampaign.name}</span><span className="shrink-0">{Number(beatPointCampaign.loopBoost)>0?`・周回 ${beatPointCampaign.loopBoost}倍`:'中'}</span></span>
            <span className="ml-auto shrink-0 text-amber-200/80">〜{rhythmEventJstText(Date.parse(beatPointCampaign.displayEndAt||beatPointCampaign.endAt))}</span>
          </div>}
          {/* 頭の🎟️と中央そろえの2行をやめ、キャンペーンの帯と同じ1行(札・中身・終わり)にした(見た目の決まり §0b-5・§7・2026-12-06 束6)。
              狭い端末で縮めるのは中身の文だけ。札・周回の倍率・終わりの時刻は必ず見せる */}
          {beatPointEvent&&<div data-rhythm-beat-point-active data-target-song={beatPointTargetSong?'true':'false'} aria-label="ビートP獲得期間中" className="shrink-0 flex items-center gap-2 whitespace-nowrap border-b border-violet-400/20 bg-violet-950/25 px-3 py-0.5 text-[10px] font-black leading-5 text-violet-100">
            <span className="shrink-0 rounded-full bg-violet-300 px-2 text-[10px] font-black leading-4 text-slate-950">ビートP獲得中</span>
            <span className="flex min-w-0">{beatPointTargetSong
              ?<span className="min-w-0 truncate">対象曲は{Number(beatPointEvent.targetPointBoost)>0?Number(beatPointEvent.targetPointBoost):1.5}倍</span>
              :<span className="min-w-0 truncate max-[359px]:hidden">公開曲で獲得</span>}{eventLoopCampaign&&<span className="shrink-0 text-amber-200"><span className={beatPointTargetSong?'':'max-[359px]:hidden'}>・</span>周回 {eventLoopCampaign.loopBoost}倍</span>}</span>
            <span data-rhythm-beat-point-event-end className="ml-auto shrink-0 text-violet-200/80">〜{beatPointEventEndText}</span></div>}
        </div>}
        {/* 開催していないときの「ビートPはいつでも貯まります」の帯は外した(2026-09-26・ユーザー指示
            「ビートPがいつでももらえるはここに書く必要はない / この分でもスペース無駄にしてる」)。
            同じことはヘルプとリザルト(獲得したとき)で分かる。開催中の帯だけ残す */}
        {/* 6レーンになったこと・MASTERの横フリックを、曲えらびを開いた最初の1回だけ伝える(2026-09-26) */}
        {selectNoticesOpen&&rhythmSixLaneIntroVisible&&<div data-rhythm-six-lane-intro className="shrink-0 border-b border-cyan-400/20 bg-slate-950/90 px-2 py-1">
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1"><AssistantBubble scene="rhythmSixLaneIntro" compact/></div>
            <button type="button" onClick={dismissRhythmSixLaneIntro} aria-label="この案内を閉じる" className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black">×</button>
          </div>
        </div>}
        {/* 見た目の設定が増えたことを、曲えらびを開いた最初の1回だけ伝える(2026-09-27)。その場で「華やか」を試せる */}
        {/* 横持ちは高さが足りず、吹き出し＋ボタン2段(118px)で「決定」が画面の外へ押し出されていた(2026-09-27)。
            1行にまとめても高さ360pxの端末でははみ出すので、横持ちだけ左下(曲の一覧の上)へ浮かせ、
            右の列(難易度・決定)を押し下げないようにする。出し分けは index.html の素のCSS(クイック周回の帯と同じ考え方) */}
        {selectNoticesOpen&&rhythmLookIntroVisible&&<div data-rhythm-look-intro className="shrink-0 border-b border-cyan-400/20 bg-slate-950/90 px-2 py-1">
          <div data-rhythm-look-intro-landscape>
            <div className="flex items-start gap-1">
              <p style={JA_WRAP_STYLE} className="min-w-0 flex-1 pt-1 text-[11px] font-black leading-snug text-cyan-100">{jaWrap('✨ モンヒロビートの見た目を、もっと華やかにできるようになりました')}</p>
              <button type="button" onClick={dismissRhythmLookIntro} aria-label="この案内を閉じる" className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black">×</button>
            </div>
            <div className="flex gap-2 pb-1">
              <button type="button" onClick={()=>onTryRhythmLook&&onTryRhythmLook('VIVID')} className="min-h-[44px] flex-1 rounded-xl bg-cyan-400 text-[12px] font-black text-slate-950">華やかにしてみる</button>
              <button type="button" onClick={dismissRhythmLookIntro} className="min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black text-slate-200">いまのままにする</button>
            </div>
          </div>
          <div data-rhythm-look-intro-portrait>
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1"><AssistantBubble scene="rhythmLookIntro" compact/></div>
            <button type="button" onClick={dismissRhythmLookIntro} aria-label="この案内を閉じる" className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black">×</button>
          </div>
          <div className="mt-1 flex gap-2 pb-1">
            <button type="button" data-rhythm-look-intro-try onClick={()=>onTryRhythmLook&&onTryRhythmLook('VIVID')} className="min-h-[44px] flex-1 rounded-xl bg-cyan-400 text-[12px] font-black text-slate-950">華やかにしてみる</button>
            <button type="button" onClick={dismissRhythmLookIntro} className="min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black text-slate-200">いまのままにする</button>
          </div>
          </div>
        </div>}
        {/* 裏で周回したままモンビーを開いた最初の1回だけ(PR8) */}
        {selectNoticesOpen&&quickRhythmBackgroundVisible&&<div data-quick-rhythm-background className="shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2 py-1">
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1"><AssistantBubble scene="quickRhythmBackground" compact/></div>
            <button type="button" onClick={dismissQuickRhythmBackground} aria-label="この案内を閉じる" className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black">×</button>
          </div>
        </div>}
        {/* 周回していないときだけ「ここから始める」を出す。
            編成は「1周目に自分で組んだもの」→ 無ければAUTO設定の事前設定(PR5)。
            ★周回中の帯と同じく、縦持ちはヘッダーの下・横持ちはヘッダーの空きへ入れる。
              横持ちで下に置いたままだと画面の幅いっぱいの大きな帯になってしまっていた。
              モンヒロビートだけで遊ぶ人もいるので、塗りつぶしをやめて枠だけにし、
              主張を抑える(2026-09-07・ユーザー指摘
              「クイック前の場所は変わってない」「主張は強くしすぎないほうがいい」)。 */}
        {selectNoticesOpen&&quickRunStartRowVisible&&<div data-quick-run-start data-quick-run-start-portrait className="shrink-0 border-b border-white/10 bg-slate-900/40 px-3 py-1">
          {quickRunStartNode}
          {quickRunStartError&&<p style={JA_WRAP_STYLE} className="mt-1 text-[9px] font-black text-red-300">{jaWrap('いま周回を始められませんでした。編成のモンスターが見当たらないか、難易度がまだ解放されていません。')}</p>}
        </div>}
        {/* 曲えらびの上に固定で出すのは、助手のひとことだけにする(notice)。
            「これは体験版です…」の長い断り書きと横画面の案内はここから外した。
            曲を選ぶ画面でいちばん要るのは曲の並びで、読み物は場所を取りすぎるため
            (2026-09-05・ユーザー指示)。同じ内容はチュートリアルと「📖 遊びかた」にある。 */}
        <RhythmSongSelect
          squeezeWide
          songs={songs}
          difficulties={difficulties}
          bestRecords={rhythmBestRecords}
          songId={rhythmSelectedSongId}
          difficultyId={rhythmSelectedDifficultyId}
          onSongId={setRhythmSelectedSongId}
          onDifficultyId={setRhythmSelectedDifficultyId}
          spotClass={spotClass}
          onPlay={onPlaySong}
          onListen={debugAll||raidChallenge?null:onListenSong} onListenOptions={debugAll||raidChallenge?null:onListenOptions}
          notice={debugAll?null:<AssistantBubble scene="rhythmHome" compact/>}
          unlockAll={debugAll}
          playLabel={debugAll?'決定(記録しない)':undefined}
          songLock={debugAll?null:{owned:ownedSongs,balance:beatPointBalance,onBuy:buySong}}
          noticeHidden={foldedNoticeCount}
          toolbarExtra={beatPointSideCard}
          view={rhythmSelectView}
          onView={saveRhythmSelectView}
          listScrollTop={rhythmSongListScrollRef?rhythmSongListScrollRef.current:null}
          onListScrollTop={top=>{if(rhythmSongListScrollRef)rhythmSongListScrollRef.current=top;}}
          actionExtra={debugAll?null:song=><button type="button" data-rhythm-demo-ranking data-rhythm-ranking-place="action" onClick={()=>onOpenRanking(song)} aria-label="この曲の全国ランキング" title="全国ランキング"
            className="mhg-plate thin min-h-[50px]" style={{width:50,padding:0}}><span>順位</span></button>}
          footer={song=><>
            {/* アシストモードとミラー譜面は、アワーノーツと同じく「遊ぶ前にその場で」切り替えられるようにする
                (2026-09-24)。オプションの「演奏」タブにも同じ設定があり、どちらで変えても同じ値が保存される */}
            {/* アシスト・ミラー・全国ランキングは1行に3つ並べる。2行に分けていたら縦画面で曲が2曲しか
                見えなくなった(2026-09-25・ユーザー指摘「曲選択画面が狭くなっちゃってる」)。
                全国ランキングは曲ごとなので、いま選んでいる曲のぶんを開く。
                ここにあったマスモンの説明文は外した。同じ内容が「📖 遊びかた」にあり、
                曲えらびでは1行でも多く曲を並べたいため
                (2026-09-05・ユーザー指摘「縦画面の楽曲選択が2曲までしか出ないのがやりづらい」)。 */}
            {/* 2026-09-26 に見本の形へ(ユーザー指示「見本の形がかなり理想」)。縦は1行の横長ボタン、
                横はジャケットの右(自己ベストの下)へ入るので、絵文字とON/OFFだけの小さなボタンにする */}
            {/* 縦画面ではこの段を出さない(2026-10-19)。アシスト・ミラーは上の題名の行へ、ランキングは「決定」の右へ移した */}
            <div data-rhythm-play-modes className={`hidden ${debugAll?'grid-cols-2':'grid-cols-3'} gap-1.5 landscape:grid`}>
              {RHYTHM_SELECT_PLAY_MODES.map(([key,icon,name,on])=>{
                const active=!!(rhythmSettings&&rhythmSettings[key]);
                return <button key={key} type="button" data-rhythm-play-mode-toggle={key} aria-pressed={active}
                  aria-label={`${name} ${active?'ON':'OFF'}`} title={name}
                  onClick={()=>onToggleRhythmSetting&&onToggleRhythmSetting(key)}
                  data-rhythm-play-mode-lamp={active?'on':'off'}
                  className={`flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-1 text-[11px] font-black leading-tight ${active?'translate-y-px border-amber-200 bg-slate-800 text-white':'border-white/15 bg-slate-900/80 text-slate-300'}`}>
                  {/* 入/切は「ON/OFF」の字と絵文字でなくランプで見せる(2026-12-05 r1205-045 見た目の決まり §3-3)。名前は縦の頭と同じ */}
                  <span aria-hidden="true" className={`block h-3 w-3 shrink-0 rounded-full ${active?'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]':'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`}/>
                  <span className="whitespace-nowrap">{name==='ミラー譜面'?'ミラー':name}</span></button>;
              })}
              {!debugAll&&<button data-rhythm-demo-ranking onClick={()=>onOpenRanking(song)} aria-label="この曲の全国ランキング" title="全国ランキング"
                className="mhg-plate thin min-h-[44px]" style={{padding:0}}><span>順位</span></button>}
            </div>
            {rhythmSettings&&rhythmSettings.assistMode&&<p style={JA_WRAP_STYLE} data-rhythm-assist-note className="mt-1 text-[9px] font-bold leading-snug text-emerald-200">{jaWrap('アシストON：フリックはタップで取れて、コンボをガードが守ります。スコアは8割で、自己ベスト・ランキングには残りません。')}</p>}
          </>}/>
      </main>
      );
}

// ノーツ図鑑(2026-10-21)の説明。ヘルプの表(topic の kv)から、見出しが entry.help[1] で始まる行を引く(書き写さない)。
//   label … 表の見出し(色や形の手がかりが入っている)・text … 説明。見つからなければ空
const rhythmNoteDexHelpRow=(entry)=>{
  const category=typeof helpCategoryById==='function'?helpCategoryById('rhythm'):null;
  const topic=((category&&category.topics)||[]).find(x=>x.id===(entry&&entry.help&&entry.help[0]));
  for(const block of (topic&&topic.blocks)||[]){if(block.t!=='kv')continue;
    for(const row of block.rows||[])if(Array.isArray(row)&&String(row[0]).startsWith(entry.help[1]))return {label:String(row[0]),text:String(row[1]||'')};}
  return {label:entry?entry.name:'',text:''};
};
const rhythmNoteDexHelpText=(entry)=>rhythmNoteDexHelpRow(entry).text;

// ノーツ図鑑の画面。ノーツを選ぶと、本物の演奏画面でそのノーツだけが流れてきて試し打ちできる(記録には残らない)
function RhythmNoteDexScreen({onBack,onPlay}){
  return (
    <main data-rhythm-note-dex className="flex h-full min-h-0 flex-1 flex-col bg-slate-950 text-white">
      <header className="z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1" style={{paddingTop:'calc(0.25rem + var(--mh-sa-top))'}}>
        <button aria-label="戻る" data-rhythm-note-dex-back onClick={onBack} className="flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"><ArrowLeft size={18}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button>
        <div className="min-w-0 flex-1">
          <small className="block text-[8px] font-black leading-none tracking-[0.2em] text-fuchsia-300">MONBEAT</small>
          <h2 className="text-sm font-black leading-tight tracking-widest text-amber-200">📒 ノーツ図鑑</h2>
        </div>
      </header>
      <div data-rhythm-note-dex-scroll className="flex-1 min-h-0 overflow-y-auto mh-scroll px-3 pb-6 pt-3" style={{paddingBottom:'calc(1.5rem + var(--mh-sa-bottom))'}}>
        <p className="text-[11px] leading-relaxed text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('ノーツを選ぶと、実際のプレイ画面でそのノーツが流れてきます。叩いて、判定がどう出るか試せます。記録やランキング・ビートP・ミッションには数えません。')}</p>
        <div data-rhythm-note-dex-list className="mt-3 grid gap-2" style={{gridTemplateColumns:'repeat(auto-fill,minmax(min(100%,300px),1fr))'}}>
          {RHYTHM_NOTE_DEX.map(entry=>{const row=rhythmNoteDexHelpRow(entry);return (
            <div key={entry.id} data-rhythm-note-dex-item={entry.id} className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-3">
              <div className="flex min-w-0 items-start gap-3">
              {/* 一覧の絵は、演奏画面と同じ描き方の部品(開発部の RhythmNoteSwatch)。部品がまだ無い版では出さない */}
              {typeof RhythmNoteSwatch==='function'&&entry.swatch&&<span data-rhythm-note-dex-swatch={entry.swatch} className="shrink-0"><RhythmNoteSwatch kind={entry.swatch} width={64} height={48}/></span>}
              <div className="min-w-0 flex-1">
                <b data-rhythm-note-dex-name className="block text-[13px] font-black text-amber-100">{row.label||entry.name}</b>
                {row.text&&<span data-rhythm-note-dex-text className="mt-1 block text-[11px] leading-relaxed text-slate-300">{helpWrap(row.text)}</span>}
              </div>
              </div>
              <button data-rhythm-note-dex-play={entry.id} onClick={()=>onPlay(entry.id)}
                className="mt-auto min-h-[44px] w-full rounded-xl bg-gradient-to-r from-amber-400 to-fuchsia-500 text-[12px] font-black text-slate-950">▶ 流して試す</button>
            </div>);})}
        </div>
      </div>
    </main>
  );
}

function RhythmHelpScreen({
  onBackToSongSelect, rhythmHelpTopicId, setRhythmHelpTopicId, startRhythmPractice, startRhythmTutorial, onOpenNoteDex,
}) {
      // 公開フラグで伏せてある項目を出さないよう、生の HELP_CATEGORIES ではなく
      // ふるい分け済みの HELP_GUIDE から引く
      const category=helpCategoryById('rhythm');
      const topics=(category&&category.topics)||[];
      const topic=rhythmHelpTopicId?topics.find(x=>x.id===rhythmHelpTopicId)||null:null;
      const accent=(category&&category.color)||'#fbbf24';
      const topicIndex=topic?topics.findIndex(x=>x.id===topic.id):-1;
      const nextTopic=topicIndex>=0?topics[topicIndex+1]:null;
      return (
      <main data-rhythm-demo-help className="flex h-full min-h-0 flex-1 flex-col bg-slate-950 text-white">
        <header className="z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1" style={{paddingTop:'calc(0.25rem + var(--mh-sa-top))'}}>
          <button aria-label="戻る" data-rhythm-demo-help-back onClick={()=>{if(topic)setRhythmHelpTopicId(null);else onBackToSongSelect();}} className="flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"><ArrowLeft size={18}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button>
          <div className="min-w-0 flex-1">
            <small className="block text-[8px] font-black leading-none tracking-[0.2em] text-fuchsia-300">MONBEAT</small>
            <h2 className="text-sm font-black leading-tight tracking-widest text-amber-200">{topic?`${topic.emoji} ${topic.title}`:'📖 遊びかた'}</h2>
          </div>
        </header>
        <div data-rhythm-demo-help-scroll className="flex-1 min-h-0 overflow-y-auto mh-scroll px-3 pb-6 pt-3" style={{paddingBottom:'calc(1.5rem + var(--mh-sa-bottom))'}}>
          <RhythmLandscapeHint className="mb-3"/>
          {!topic&&(<>
            <AssistantBubble scene="rhythmHelp"/>
            {/* 【2026-09-05・ユーザー指示】「実際の音ゲー画面でやり方や各ノーツの操作方法などまで作って」
                読むだけの案内と、叩いて覚える練習の2つを並べる。練習は記録に残らない */}
            <button data-rhythm-demo-practice onClick={startRhythmPractice}
              className="mt-3 min-h-[56px] w-full rounded-2xl bg-gradient-to-r from-amber-400 to-fuchsia-500 text-sm font-black text-slate-950">🥁 叩いて練習する</button>
            <p className="mt-2 text-[10px] leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('実際のプレイ画面で、タップ・同時押し・ホールド・スライド・フリック・終点フリック・モンスターノーツを1つずつ練習します。約20秒です。スコアも自己ベストも残りません。')}</p>
            {onOpenNoteDex&&<>
              <button data-rhythm-demo-note-dex onClick={onOpenNoteDex}
                className="mt-3 min-h-[52px] w-full rounded-2xl border border-amber-300/50 bg-slate-900 text-sm font-black text-amber-100">📒 ノーツ図鑑</button>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('ノーツを1種類ずつ選んで、実際のプレイ画面で流して試せます。HELL の空のノーツも見られます。記録には残りません。')}</p>
            </>}
            <button style={JA_WRAP_STYLE} data-rhythm-demo-help-tutorial onClick={startRhythmTutorial}
              className="mt-3 min-h-[52px] w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-fuchsia-600 text-sm font-black text-white">{jaWrap('🎓 もう1度チュートリアルを見る')}</button>
            <p className="mt-2 text-[10px] leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('曲選びへ戻って、助手が最初から説明します。何度でも見られます。')}</p>
            <div data-rhythm-demo-help-list className="mt-4 space-y-2">
              {topics.length===0
                ?<p className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-xs text-slate-300">説明がまだありません。</p>
                :topics.map((x,i)=>(
                  <React.Fragment key={x.id}>
                    {x.group&&x.group!==(topics[i-1]||{}).group&&(
                      <div data-rhythm-demo-help-group className="pt-2 pb-0.5 text-[10px] font-black tracking-[0.18em]" style={{color:accent}}>{x.group}</div>
                    )}
                    <button data-rhythm-demo-help-open={x.id} onClick={()=>setRhythmHelpTopicId(x.id)}
                      className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left active:scale-95" style={{borderColor:`${accent}55`,backgroundColor:'rgba(15,23,42,0.7)'}}>
                      <span className="shrink-0 text-base leading-none">{x.emoji}</span>
                      <span className="min-w-0 flex-1 text-[12px] font-black leading-tight text-white" style={JA_WRAP_STYLE}>{jaWrap(x.title)}</span>
                      <ChevronRight size={16} className="shrink-0 text-slate-500"/>
                    </button>
                  </React.Fragment>
                ))}
            </div>
          </>)}
          {topic&&(
            <div data-rhythm-demo-help-topic={topic.id} className="space-y-3.5 pb-2">
              <p className="text-[10px] font-bold leading-relaxed text-cyan-200" style={JA_WRAP_STYLE}>{jaWrap(topic.assistant)}</p>
              {/* 本文の描き方は本ゲームのヘルプと共通(renderHelpBlocks) */}
              {renderHelpBlocks(topic.blocks,accent)}
              <div className="flex gap-2 pt-1">
                <button data-rhythm-demo-help-list-back onClick={()=>setRhythmHelpTopicId(null)} className="min-h-[48px] flex-1 rounded-2xl border border-white/10 bg-slate-900 py-3 text-[11px] font-black text-slate-300 active:scale-95">項目一覧へ</button>
                {nextTopic&&<button data-rhythm-demo-help-next onClick={()=>setRhythmHelpTopicId(nextTopic.id)} className="min-h-[48px] flex-1 truncate rounded-2xl px-2 py-3 text-[11px] font-black text-black active:scale-95" style={{backgroundColor:accent}}>次: {nextTopic.title}</button>}
              </div>
            </div>
          )}
        </div>
      </main>
      );
}

// モンヒロビートの通常マスモン設定専用。共用の編成・能力・保存の処理はそのまま。
const RHYTHM_MONSTER_LINEUP_SKIN_CSS=`/* モンヒロビートのマスモン設定だけ。編成・能力・保存の元の処理はそのまま。 */
main[data-rhythm-demo-monsters-screen] {
  --team-floor:#0f0e1c;
  --team-board:#1a1527;
  --team-ink:#f1e9fc;
  --team-muted:#bbb1cf;
  --team-line:#534461;
  --team-hair:#3d324d;
  --team-cyan:#93eaf5;
  --team-gold:#f1c577;
  background:#0f0d1b;color:var(--team-ink);
}
main[data-rhythm-demo-monsters-screen] > header {
  background:#140f22;
  border-bottom:2px solid #665478;
  box-shadow:inset 0 -1px #9b7dbc3b;
}
main[data-rhythm-demo-monsters-screen] > header button {
  border-inline-end:1px solid #685676;
  color:var(--team-muted);
}
main[data-rhythm-demo-monsters-screen] > header h2 {
  color:var(--team-ink);font-size:18px;letter-spacing:.035em;
}
main[data-rhythm-demo-monsters-screen] > header+div {
  width:100%;max-width:1050px;margin-inline:auto;
  display:flex; flex-direction:column;gap:12px;
}
main[data-rhythm-demo-monsters-screen] > header+div > * { margin-block:0 !important; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] {
  order:-1;
  display:flex;flex-direction:column;
  background:var(--team-board);
  padding:10px 8px 8px;
  border:1px solid var(--team-line);
  border-radius:6px 6px 2px 2px;
  box-shadow:inset 0 2px #8f739b75,0 3px #080610;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > div:first-child {
  align-items:center;
  margin:0 4px 8px;padding:3px 3px 8px;
  border-bottom:1px solid var(--team-line);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > div:first-child h3 {
  color:#eadcf5;font-size:14px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-count] {
  background:#100c1c;color:#f3d499;border:1px solid #806a53;border-radius:2px;
  font-size:11px;line-height:1.35;padding:2px 6px;font-variant-numeric:tabular-nums;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) {
  order:1;display:grid;grid-template-columns:minmax(0,1fr);gap:5px;
  margin:0;padding:0 0 4px; align-items:start;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) > li {
  min-width:0;margin:0 !important;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] {
  position:relative;color:var(--team-ink);background:#1f182d;border:0;border-radius:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) {
  padding:6px 6px 2px 9px;
  border-left:2px solid #bc9966;
  border-bottom:1px solid #4a3b55;
  box-shadow:inset 0 1px #6b586f5c;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:first-child {
  gap:7px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > span:first-child,
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add] > span:first-child {
  border-radius:0;border:0;border-inline-end:1px solid #785e46;
  width:48px;text-align:left;padding:4px 3px 4px 0;
  color:#f1d39c;font-size:11px;line-height:1.18;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > span:first-child > span,
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add] > span:first-child > span {
  margin-top:3px;color:#d2b591;font-size:10px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > div:nth-child(2) {
  width:64px;height:61px;overflow:hidden;
  background:linear-gradient(140deg,#352845 0 20%,#241b36 20% 74%,#322641 74%);
  border-radius:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > div:nth-child(3) {
  min-width:0;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child b {
  color:var(--team-ink);font-size:15px;line-height:1.18;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child small {
  margin-top:3px;color:var(--team-muted);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-ability] {
  border-radius:0;border-width:0 0 0 2px;margin:5px 0 0;
  padding:3px 6px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child {
  margin-top:1px;gap:4px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > button {
  border-radius:0;border-color:transparent;
  min-height:44px;
  background:transparent;box-shadow:none;color:#ddd2eb;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > button:disabled { opacity:.45; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > [data-rhythm-monster-replace] {
  border-bottom-color:#7288a9;color:#b9e7f4;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot]:has([data-rhythm-monster-replace]) > div:last-child > [data-rhythm-monster-remove] {
  color:#e3b9c8;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add] {
  isolation:isolate;position:relative;
  min-height:49px;padding:4px 8px;gap:8px; border-radius:0;border:1px solid transparent;
  background:transparent;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:not(:disabled)::before {
  content:"";position:absolute;inset:0;pointer-events:none;z-index:-1;
  clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%);
  background:#233850;border-left:3px solid var(--team-cyan);
  box-shadow:inset 0 -2px #516e90;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:not(:disabled)>span:last-child { color:#d9f9ff; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:disabled { border-top-color:#493c56; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot-add]:disabled > span:last-child { color:var(--team-muted); }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-message] {
  order:2;margin:2px 4px 0;padding-left:5px;
  border-left:2px solid var(--team-cyan);color:#c3e8ee;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] {
  order:3;
  margin-top:7px;
  gap:0;
  color:#e6d9f0;
  padding-block:4px 0;
  border-top:1px solid var(--team-hair);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li {
  border:0;border-start-start-radius:0;border-end-start-radius:0;
  border-inline-end:1px solid var(--team-hair);
  background:transparent;padding:2px 4px 5px;line-height:1.33;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li:last-child {
  border-inline-end:0;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li > span {
  font-size:0; height:13px; margin-bottom:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li > span::before {
  content:"";display:inline-block;border-color:#b2a3c6;border-style:solid;
  width:10px;height:10px;vertical-align:top;border-width:1px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li:nth-child(2) > span::before {
  border-color:var(--team-gold);transform:rotate(45deg);width:8px;height:8px;margin-top:1px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-steps] > li:nth-child(3) > span::before {
  width:12px;height:7px;border-top:0;border-right:0;transform:rotate(-45deg);border-color:#9bcad1;margin-top:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > p:not([data-rhythm-monster-message]) {
  order:4;margin:4px 4px 0;color:var(--team-muted);line-height:1.45;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-guide] details {
  border-radius:1px;border-color:#59486b;background:#1a1527;padding:4px 9px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-guide] summary {
  color:#ede4f4;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-guide] summary > span {
  color:#bbabc8;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-ability] {
  border-radius:2px;border-width:0 0 0 2px;
}
/* 候補はジャケット一覧のように高さの揃った横レール。範囲は同じ画面の窓だけ。 */
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) {
  background-color:#090712de !important;
}
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) > div {
  display:flex;flex-direction:column;min-height:0;max-height:100%;
  border:1px solid #79668b;border-radius:7px 7px 2px 2px;background:#171324;
  padding:10px 10px 5px;
  box-shadow:inset 0 2px #9682a8,0 8px 28px #0706109c;
}
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) h3 {
  flex:none;
  border-bottom:1px solid #5d4b70;padding:3px 3px 7px;text-align:left;
  color:#f2e8f8;
}
main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) h3 + p {
  flex:none;text-align:left;color:#d8c29d;padding:0 3px 0 3px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] {
  overflow:auto;overscroll-behavior:contain;min-height:0;flex:auto;margin-top:9px;
  max-height:min(58vh,490px);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li {
  margin:0 !important;
  min-width:0;border-bottom:1px solid #453c54;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button {
  display:grid; grid-template-columns:50px minmax(0,1fr);grid-template-rows:auto auto;
  gap:2px 8px;width:100%;min-height:54px;padding:4px 5px;
  background:#1c182c;color:#f1e7fa;border-color:transparent;border-radius:0;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button:not(:disabled) {
  border-left-color:var(--team-cyan);
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button:disabled {
  opacity:1;background:#151222;color:#b6a8c4;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:first-child {
  width:48px;height:48px; grid-area:1 / 1 / span 2 / 2;border-radius:1px;background:#231b35;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:nth-child(2) {
  grid-column:2;grid-row:1/-1;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:nth-child(2) > span {
  border-radius:0;border-width:0 0 0 2px;padding:1px 4px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > div:nth-child(2) b {
  white-space:normal; word-break:normal;overflow-wrap:anywhere;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button:has(>small) > div:nth-child(2) { grid-row:1; }
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] > li > button > small {
  grid-area:2 / 2;text-align:left;color:#dec1d4;font-size:10px;line-height:1.25;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] + div {
  flex:none;border-top:1px solid #6a557e;padding:3px 0 0;margin-top:2px;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] + div .mhg-plate.thin {
  background:transparent;color:#e8d9f4;border-radius:0;border-color:transparent;box-shadow:none;
}
main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] + div .mhg-plate.thin::before { display:none; }
main[data-rhythm-demo-monsters-screen] :is(button,summary):focus-visible {
  outline:2px solid #c1f7fc;outline-offset:-3px;
}
@media (orientation:landscape) and (max-height:540px) {
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) { grid-template-columns:repeat(2,minmax(0,1fr)); }
  main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) > div { max-width:660px; }
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 9px; }
}
[data-mh-view-rotation="true"] main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > ol:not([data-rhythm-monster-steps]) { grid-template-columns:repeat(2,minmax(0,1fr)); }
[data-mh-view-rotation="true"] main[data-rhythm-demo-monsters-screen] [role=dialog]:has([data-rhythm-monster-picker]) > div { max-width:660px; }
[data-mh-view-rotation="true"] main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-picker] { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 9px; }
@media(max-width:355px) {
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] { padding-inline:6px; }
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slots] > div:first-child h3 { font-size:13px; }
  main[data-rhythm-demo-monsters-screen] [data-rhythm-monster-slot] > div:first-child > div:nth-child(2) { width:54px;height:55px; }
}`;
function RhythmMonstersScreen({
  applyRhythmMonsterSlots, masuMons, onBackToSongSelect, rhythmMonsterMessage, rhythmMonsterPickerOpen,
  rhythmMonsterSlotIdsInUse, rhythmMonsterSlots, setRhythmMonsterMessage, setRhythmMonsterPickerOpen,
}) {
  return (
      <main data-rhythm-demo-monsters-screen className="flex h-full flex-1 flex-col bg-slate-950 text-white">
        <style data-rhythm-monster-lineup-skin>{RHYTHM_MONSTER_LINEUP_SKIN_CSS}</style>
        <header className="z-10 flex shrink-0 items-center gap-2 border-b border-fuchsia-400/15 bg-slate-950/95 px-3 py-1" style={{paddingTop:'calc(0.25rem + var(--mh-sa-top))'}}>
          <button aria-label="戻る" onClick={()=>{setRhythmMonsterPickerOpen(false);onBackToSongSelect();}} className="flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"><ArrowLeft size={18}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button>
          <h2 className="text-sm font-black tracking-widest text-fuchsia-200">👾 マスモン設定</h2>
        </header>
        {/* 【2026-09-05・ユーザー指示】「マスモン設定のとこをUIやレイアウトを整えて。
            モンスターノーツが何がつくかとか説明とかその辺の詳細を追加して」
            枠を並べるだけだったのを、①助手のひとこと ②設定枠(何番目・何の能力が出るか)
            ③モンスターノーツの説明と能力の一覧、の3段に分けた。
            能力の一覧はデータから作るので、値を変えてもここが古くならない */}
        <div className="flex-1 overflow-y-auto mh-scroll px-3 pb-6 pt-3 space-y-3" style={{paddingBottom:'calc(1.5rem + var(--mh-sa-bottom))'}}>
          <RhythmLandscapeHint/>
          <AssistantBubble scene="rhythmMonsters" compact/>
          <RhythmMonsterSlotsPanel rhythmMonsterSlots={rhythmMonsterSlots} rhythmMonsterSlotIdsInUse={rhythmMonsterSlotIdsInUse} rhythmMonsterPickerOpen={rhythmMonsterPickerOpen} setRhythmMonsterPickerOpen={setRhythmMonsterPickerOpen} rhythmMonsterMessage={rhythmMonsterMessage} setRhythmMonsterMessage={setRhythmMonsterMessage} applyRhythmMonsterSlots={applyRhythmMonsterSlots} masuMons={masuMons}/>
          <RhythmMonsterNoteGuide/>
        </div>
      </main>
  );
}

// モンヒロビートのイベント報酬の受け取り(docs/spec/RHYTHM_RANKING.md §9.1)。
// イベントが終わったあと、入賞していた人にだけ最初の起動で1度だけ出す。
// ★新しい画面(gameState)は増やさない。重ねて出すだけなので、ヘルプの対応表・戻り先・
//   BGMの引き継ぎに手を入れずに済む(CLAUDE.md ⑤)。
function RhythmEventRewardModal({ prize, onClaim, claiming }) {
  if (!prize) return null;
  const { event, prizes, participation } = prize;
  // 入賞していなくても参加報酬だけで出ることがあるので、見出しを言い分ける
  const won = Array.isArray(prizes) && prizes.length > 0;
  // 週間ランキングは「イベント」ではないので、見出しと参加条件の言い方を分ける
  const weekly = event && event.kind === 'weekly';
  return (
    <div data-rhythm-event-reward className="fixed inset-0 z-[90000] flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-sm rounded-3xl border-2 border-amber-300/70 bg-slate-950 p-4 shadow-2xl">
        <p className="text-center text-[10px] font-black tracking-widest text-amber-300">RESULT</p>
        <h3 style={JA_WRAP_STYLE} className="mt-1 text-center text-base font-black text-amber-100">{won ? jaWrap('入賞おめでとうございます！') : jaWrap('ご参加ありがとうございました！')}</h3>
        <p className="mt-1 text-center text-[10px] font-bold text-slate-300">{event.name}</p>
        <ul className="mt-3 space-y-2">
          {prizes.map(entry => (
            <li key={entry.divisionId} data-rhythm-event-reward-row className="rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2">
              <p className="flex items-baseline gap-2 text-[10px] font-black text-amber-200">
                <span className="min-w-0 flex-1 truncate text-slate-200">
                  {entry.songId ? (rhythmSongFullName(rhythmEventSong(entry.songId, RHYTHM_SONGS)) || entry.songId) : (weekly ? 'その週の累計スコア' : '総合')}
                </span>
                <b className="shrink-0 text-sm text-amber-100">{entry.rank}位</b>
              </p>
              <p className="mt-1 text-[10px] leading-tight text-white">{helpWrap(rhythmEventRewardText(entry.reward))}</p>
            </li>
          ))}
        </ul>
        {participation&&(
          <div data-rhythm-event-reward-participation className="mt-2 rounded-2xl border border-cyan-300/40 bg-cyan-500/5 p-2">
            <p className="text-[10px] font-black text-cyan-200">参加報酬（{weekly?`その週に${participation.plays}回遊びました`:`対象曲を${participation.songs}曲全て`}）</p>
            <p className="mt-1 text-[10px] leading-tight text-white">{helpWrap(rhythmEventParticipationText(participation))}</p>
          </div>
        )}
        <button type="button" data-rhythm-event-reward-claim disabled={claiming} onClick={onClaim}
          className="mt-4 min-h-[52px] w-full rounded-2xl border-2 border-amber-300 bg-amber-500/20 text-sm font-black text-amber-50 active:scale-[.98] disabled:opacity-50">
          {claiming ? '受け取っています…' : '🎁 ギフトで受け取る'}
        </button>
        {/* ★アイテム欄へ直接入れず、ギフトボックスへ届ける(2026-09-14・ユーザー指摘
            「イベント報酬が直接アイテム欄に入ってた / ギフト経由して」)。
            何をもらったかが残るので、あとから見返せる */}
        <p style={JA_WRAP_STYLE} className="mt-2 text-center text-[9px] leading-relaxed text-slate-400">{jaWrap('報酬はHOMEの「ギフト」へ届きます。ギフトボックスで「受け取る」を押すと、アイテムとダイヤが入ります。')}{weekly&&jaWrap('勇者の証片はマーケットで20個ごとに「勇者の証」1個と交換できます。')}</p>
      </div>
    </div>
  );
}

function RhythmRankingScreen({
  loadRhythmEventRanking, loadRhythmRanking, loadRhythmTotalRanking, onBackToSongSelect, onGoToSongSelect,
  rankingBreederIcon, rhythmEventDivision, rhythmEventRanking, rhythmRanking, rhythmRankingDetail,
  rhythmRankingTab, rhythmTotalRanking,
  rhythmRankingPending=null, onResendRhythmRankingPending=null,
  setRhythmEventDivision, setRhythmRankingDetail, setRhythmRankingTab,
}) {
      // イベント詳細(告知画像と報酬の表)を開いているか。
      // 一覧の上へ積むとランキングが画面の外へ押し出されるので、別に開く形にした
      // (2026-09-11・ユーザー指摘「下までいかないとランキング見れないのが不便」)
      const [eventDetailOpen, setEventDetailOpen] = useState(false);
      // 曲えらびから開いたときの曲を追いかける。曲が5つになったので、
      // ここを固定にすると「別の曲のランキングを見ているのに曲名が違う」ことになる。
      const song=RHYTHM_SONGS.find(entry=>entry.songId===rhythmRanking.songId)||rhythmDemoSong(RHYTHM_SONGS);
      // 「この曲」と「総合(全曲合算)」の出し分け(2026-09-11)。
      // 画面(gameState)は増やさない。増やすとヘルプの対応表・戻り先・BGMの引き継ぎが
      // それぞれ別の場所にあるため、どこかで必ず抜ける(CLAUDE.md ⑤)。
      //
      // ★公開フラグが立つまでタブごと出さない。集計はSupabase側のビューが行うので、
      //   SQLを適用するまで中身が無い。機能と案内(ヘルプ・更新履歴・助手の告知)を
      //   同じフラグでまとめて出し入れし、「説明だけ先に出る」を起こさない。
      const totalReleased=RELEASE_FLAGS.rhythmTotalRanking===true;
      const totalTab=totalReleased&&rhythmRankingTab==='total';
      const total=rhythmTotalRanking||{status:'idle',entries:[],self:null};
      // 曲数も理論満点もデータから作る。曲が増えても、ここは書き換えない
      // (docs/spec/RHYTHM_RANKING.md §5.1)
      const totalSongCount=rhythmTotalRankingSongCount(RHYTHM_SONGS);
      // 週間ランキングとイベントランキング(2026-09-11・docs/spec/RHYTHM_RANKING.md §6・§7)。
      // ★2026-09-11・ユーザー指示「週間ランキングとイベントランキングは別々に作ったほうがいい」。
      //   タブを分け、両方を同時に動かす。週末イベントの裏でもいつもの週間は進む。
      // ★ここも公開フラグが立つまでタブごと出さない。期間の窓と集計はSupabase側の
      //   ビュー・関数が行うので、SQLを適用するまで中身が出せない(総合タブと同じ考え方)。
      // ★部門(対象曲ごと＋総合)の数は対象曲の数から作る。3曲でも5曲でも画面は書き換えない。
      const eventReleased=RELEASE_FLAGS.rhythmWeeklyRanking===true;
      // ★イベントのタブは**常設**する(2026-09-14・ユーザー依頼「イベントタブを常設して、
      //   前回のランキングと今回のランキングを見れるようにしたい。前回や今回がない場合は
      //   そのような文言をいれとく」)。これまでは開催しているあいだしかタブを出していなかったので、
      //   終わった瞬間に順位を見る場所が消えていた。
      //   タブの中で「今回(開催中)」と「前回(いちばん最近に終わった回)」を切り替える。
      // ★開催の判定は端末の時計でよい(順位の期間はサーバーから受け取ったもの・定義に書いた日時を使う)。
      //   ★見るたびに数え直す(CLAUDE.md ⑥-4)。開きっぱなしの端末でも、開始・終了の時刻を
      //     またいだ瞬間に「今回」「前回」の中身が入れ替わる。
      const limitedEvent=eventReleased?rhythmLimitedEventAt(Date.now()):null;
      const prevEventEntry=eventReleased?rhythmPreviousLimitedEvent(Date.now()):null;
      const nextEventEntry=eventReleased?rhythmNextLimitedEvent(Date.now()):null;
      // 押されるまではおまかせ。開催中なら「今回」、開催していなければ「前回」を先に見せる
      const [eventPhasePicked,setEventPhasePicked]=useState(null);
      const eventPhase=(eventPhasePicked==='prev'&&!prevEventEntry)?'now'
        :(eventPhasePicked||(limitedEvent?'now':(prevEventEntry?'prev':'now')));
      const eventTabOpen=eventReleased&&rhythmRankingTab==='event';
      const boardKind=rhythmRankingTab==='weekly'?'weekly'
        :(eventTabOpen?(eventPhase==='prev'?(prevEventEntry?'prevEvent':null):(limitedEvent?'limited':null)):null);
      const boardTab=eventReleased&&!!boardKind;
      // イベントのタブを開いていて中身が無いとき(今回が未開催・前回がまだ無い)は、
      // 曲別の一覧へ落ちないようにする。文言だけを出す
      const totalTabOpen=totalTab&&!boardTab&&!eventTabOpen;
      const songTab=!totalTabOpen&&!boardTab&&!eventTabOpen;
      const boards=rhythmEventRanking||{};
      const event=(boardKind&&boards[boardKind])||{status:'idle',window:null,event:null,boards:{}};
      const eventDefinition=event.event||null;
      const eventDivisions=eventDefinition?rhythmEventDivisions(eventDefinition,RHYTHM_SONGS):[];
      const wantedDivision=(rhythmEventDivision&&boardKind&&rhythmEventDivision[boardKind])||RHYTHM_EVENT_TOTAL_DIVISION;
      const eventDivisionId=eventDivisions.some(division=>division.id===wantedDivision)
        ?wantedDivision:RHYTHM_EVENT_TOTAL_DIVISION;
      const eventBoard=(event.boards&&event.boards[eventDivisionId])||{status:'idle',entries:[],self:null};
      const eventSongId=rhythmEventDivisionSongId(eventDivisionId);
      const eventRange=rhythmEventWindow(eventDefinition,event.window);
      const eventSongCount=eventDefinition?eventDefinition.songIds.length:0;
      // ★週間は**累計スコア方式**(2026-09-13)。曲ごとのベストではなく、その週に出した記録を
      //   ぜんぶ足す。対象曲も無いので、1行に出すのは「遊んだ回数」にする
      const eventWeekly=boardKind==='weekly';
      // 何位まで報酬があるか。週間は1〜10位、イベントは1〜5位(数はデータ側が決める)
      const eventRankCount=rhythmEventRewardRankCount(eventDefinition);
      // その部門の報酬(1位から順に)
      const eventRewardRanks=eventDefinition
        ?Array.from({length:eventRankCount},(_,index)=>({
          rank:index+1,reward:rhythmEventRewardForRank(eventDefinition,eventDivisionId,index+1),
        })).filter(entry=>!!entry.reward)
        :[];
      const eventReward=eventRewardRanks.length>0;
      // ★詳細では「いま見ている部門」ではなく、全部門ぶんの報酬を出す
      //   (2026-09-11・ユーザー指示「詳細ページは部門別とか全報酬とか細かいことまとめていれても
      //    いいんじゃない？」)。部門を切り替えないと何がもらえるか分からない状態だった。
      //   部門の数も順位の数も個数もデータから作るので、ここに数字を書き写さない
      const eventRewardsByDivision=eventDefinition
        ?eventDivisions.map(division=>({
          division,
          ranks:Array.from({length:eventRankCount},(_,index)=>({
            rank:index+1,reward:rhythmEventRewardForRank(eventDefinition,division.id,index+1),
          })).filter(entry=>!!entry.reward),
        })).filter(entry=>entry.ranks.length>0)
        :[];
      // 参加報酬(入賞しなくても、対象曲をすべて遊べばもらえる)
      const eventParticipation=rhythmEventParticipationReward(eventDefinition);
      // 「イベント」の言い回しをするのは、開催中と前回のどちらも(週間だけ別の言い回し)
      const eventPrev=boardKind==='prevEvent';
      const eventLimited=boardKind==='limited'||eventPrev;
      // 残り時間だけは端末の時計で数える(1秒ごとにサーバーへ聞きに行かないため・§6.1)。
      // 30秒ごとに数え直せば「残り ◯時間 ◯分」の表示には足りる
      const [eventNowMs,setEventNowMs]=React.useState(()=>Date.now());
      React.useEffect(()=>{
        if(!boardTab&&!eventTabOpen)return undefined;
        setEventNowMs(Date.now());
        const timer=setInterval(()=>setEventNowMs(Date.now()),30000);
        return ()=>clearInterval(timer);
      },[boardTab,eventTabOpen]);
      // タブを開いたままこの画面へ戻ってきたときに、その一覧をまだ一度も読んでいなければ読む。
      // ★これが無いと status が 'idle' のままで、画面に何も出ない状態になりうる
      //   (タブの中身は loading / ready / error / closed しか描いていないため)。
      React.useEffect(()=>{
        if(!boardTab||event.status!=='idle')return;
        loadRhythmEventRanking&&loadRhythmEventRanking(boardKind,eventDivisionId);
      },[boardTab,boardKind,event.status,eventDivisionId]);
      const rankingTabs=[
        {id:'song',label:'この曲'},
        ...(totalReleased?[{id:'total',label:'総合'}]:[]),
        ...(eventReleased?[{id:'weekly',label:'週間'}]:[]),
        // ★開催していないあいだもタブを出す(2026-09-14・ユーザー依頼「イベントタブを常設」)。
        //   中で「今回／前回」を切り替える。どちらも無いときは、その旨の文言を出す
        ...(eventReleased?[{id:'event',label:'イベント'}]:[]),
      ];
      // ★タブも部門も、押すたびに取り直す(2026-09-11・ユーザー指摘「総合だけ反映が遅い」)。
      //   「初めて開いたときだけ」にしていたため、一度見た部門は古い順位のまま残っていた。
      //   総合は"イベントタブを開いた瞬間"に読むので、いちばん最初に取った内容が
      //   そのまま貼り付き、遊んで戻ってきても更新されなかった。
      //   曲別はあとから初めて開くことが多く、そのときに取るので新しく見えていた。
      //   ★読み直しているあいだも前の順位は消さない(loadRhythmEventRanking 側)。
      //     取れたら差し替わるので、画面が一瞬空になることはない。
      const openTab=(tab)=>{
        setRhythmRankingTab(tab);
        if(tab==='total')loadRhythmTotalRanking&&loadRhythmTotalRanking();
        // イベントのタブは「今回／前回」で読む先が変わる。どちらも無いときは読みに行かない
        const kind=tab==='weekly'?'weekly'
          :(tab==='event'?(eventPhase==='prev'?(prevEventEntry?'prevEvent':null):(limitedEvent?'limited':null)):null);
        if(kind){
          // その種別でいま見ている部門をそのまま読み直す(初回は総合)
          const want=(rhythmEventDivision&&rhythmEventDivision[kind])||RHYTHM_EVENT_TOTAL_DIVISION;
          loadRhythmEventRanking&&loadRhythmEventRanking(kind,want);
        }
      };
      // イベントのタブの中で「今回／前回」を切り替える。押した側をそのまま読みに行く
      const openEventPhase=(phase)=>{
        setEventPhasePicked(phase);
        const kind=phase==='prev'?(prevEventEntry?'prevEvent':null):(limitedEvent?'limited':null);
        if(!kind)return;
        const want=(rhythmEventDivision&&rhythmEventDivision[kind])||RHYTHM_EVENT_TOTAL_DIVISION;
        loadRhythmEventRanking&&loadRhythmEventRanking(kind,want);
      };
      const openDivision=(divisionId)=>{
        if(!boardKind)return;
        setRhythmEventDivision&&setRhythmEventDivision(prev=>({...prev,[boardKind]:divisionId}));
        loadRhythmEventRanking&&loadRhythmEventRanking(boardKind,divisionId);
      };
      const refresh=()=>{
        if(boardTab)loadRhythmEventRanking&&loadRhythmEventRanking(boardKind,eventDivisionId);
        else if(totalTabOpen)loadRhythmTotalRanking&&loadRhythmTotalRanking();
        else loadRhythmRanking(song,rhythmRanking.difficultyId||'ALL');
      };
      // ランク(S/SS/…)を決める点数。回数ボーナス込みの点だと満点を超えてしまうので、
      // 素点が返っているときはそちらを使う(素点が無い＝加点なしの集計ならそのまま)
      const eventRankScore=(entry)=>entry&&entry.baseScore!==null&&entry.baseScore!==undefined?entry.baseScore:(entry?.score||0);
      const totalRow=(entry,rank,mine)=>(
        <div data-rhythm-total-row className={`flex items-center gap-2 rounded-2xl border p-2 ${mine?'border-amber-300/60 bg-amber-500/10':'border-white/10 bg-slate-900/80'}`}>
          <b className="w-8 shrink-0 text-center text-xs font-black text-amber-200">{rank?`${rank}`:'—'}</b>
          {rankingBreederIcon(entry)}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-black text-white">{entry.userName}</p>
            <p className="text-[9px] text-slate-400">{entry.songCount} / {totalSongCount}曲 ・ Lv.{entry.level}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-sm font-black text-amber-200">{entry.totalScore.toLocaleString()}</p>
            <p className="text-[9px] text-slate-400">{rhythmTotalRankingProgress(entry.totalScore,RHYTHM_SONGS).toFixed(1)}%</p>
          </div>
        </div>
      );
      // イベントの「対象曲」部門の1行。難易度は問わないので、遊んだ難易度も出す
      const eventSongRow=(entry,rank,mine)=>(
        <div data-rhythm-event-row className={`flex items-center gap-2 rounded-2xl border p-2 ${mine?'border-fuchsia-300/60 bg-fuchsia-500/10':'border-white/10 bg-slate-900/80'}`}>
          <b className="w-8 shrink-0 text-center text-xs font-black text-fuchsia-200">{rank?`${rank}`:'—'}</b>
          {rankingBreederIcon(entry)}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-black text-white">{entry.userName}</p>
            {/* 難易度は曲えらびと同じ色(EASY=緑 / NORMAL=青 / HARD=橙 / EXPERT=赤 / MASTER=紫)。
                2026-09-13・ユーザー指示「色が決められてるやつは色つけたい」 */}
            <p className="text-[9px] text-slate-400"><b data-rhythm-difficulty-name className={`font-black ${rhythmDifficultyTextColor(entry.difficultyId)}`}>{RHYTHM_DEMO_DIFFICULTY_LABELS[entry.difficultyId]?.name||entry.difficultyId||'-'}</b> ・ Lv.{entry.level}</p>
          </div>
          <div className="shrink-0 text-right">
            {/* ★一覧に出る数は**回数ボーナス込み**(2026-09-11・ユーザー指示
                「加点分含めたスコアが表に出て、内訳を見るボタンをつけて…」)。
                ランクだけは素点で決める。加点で満点を超えてSSS+に化けないようにするため */}
            <p className="font-mono text-sm font-black text-fuchsia-100">{entry.score.toLocaleString()}</p>
            <p className={`text-[10px] font-black ${RHYTHM_RANK_COLORS[rhythmRankForScore(eventRankScore(entry))]}`}>{rhythmRankForScore(eventRankScore(entry))}</p>
            {entry.bonusScore>0&&<p className="text-[9px] font-black text-amber-300">+{entry.bonusScore.toLocaleString()}（{entry.playCount}回）</p>}
          </div>
          {/* ★判定の内訳とスコアの内訳。「この曲」タブと同じ見た目・同じモーダルを使う
              (2026-09-11・ユーザー指摘「イベント側の対象曲のほうの詳細がない」)。
              どちらも無い行(SQL未適用・古い記録)ではボタンを出さない */}
          {(entry.detail||entry.baseScore!==null)&&<button data-rhythm-event-detail-row onClick={()=>setRhythmRankingDetail(entry)}
            className="shrink-0 min-h-[44px] rounded-lg border border-white/20 px-2 text-[9px] font-black text-slate-200">詳細</button>}
        </div>
      );
      // イベントの「総合」部門の1行。分母は対象曲の数から作る(曲数を書き写さない)
      const eventTotalRow=(entry,rank,mine)=>(
        <div data-rhythm-event-row className={`flex items-center gap-2 rounded-2xl border p-2 ${mine?'border-fuchsia-300/60 bg-fuchsia-500/10':'border-white/10 bg-slate-900/80'}`}>
          <b className="w-8 shrink-0 text-center text-xs font-black text-fuchsia-200">{rank?`${rank}`:'—'}</b>
          {rankingBreederIcon(entry)}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-black text-white">{entry.userName}</p>
            <p className="text-[9px] text-slate-400">{eventWeekly?`${entry.playCount}回 ・ ${entry.songCount}曲`:`${entry.songCount} / ${eventSongCount}曲`} ・ Lv.{entry.level}</p>
            {/* ★週間は「いつの記録か」を出す(2026-09-14・ユーザー指摘
                「普通に朝起きたらスコア残ってたからそこが気になる」)。
                その週のものかどうかを、画面を見ただけで確かめられるようにするため */}
            {eventWeekly&&entry.lastScoredAtMs&&<p data-rhythm-week-last className="text-[9px] text-slate-500">最後の記録 {rhythmEventJstText(entry.lastScoredAtMs)}</p>}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-sm font-black text-fuchsia-100">{entry.totalScore.toLocaleString()}</p>
            {entry.bonusScore>0&&<p className="text-[9px] font-black text-amber-300">+{entry.bonusScore.toLocaleString()}（{entry.playCount}回）</p>}
          </div>
          {/* 総合には判定の内訳が無いので、押せるのは回数ボーナスの内訳があるときだけ */}
          {entry.baseScore!==null&&<button data-rhythm-event-bonus-row onClick={()=>setRhythmRankingDetail(entry)}
            className="shrink-0 min-h-[44px] rounded-lg border border-white/20 px-2 text-[9px] font-black text-slate-200">内訳</button>}
        </div>
      );
      const eventRow=(entry,rank,mine)=>eventSongId?eventSongRow(entry,rank,mine):eventTotalRow(entry,rank,mine);
      return (
      <main data-rhythm-ranking className="flex h-full flex-1 flex-col bg-slate-950 text-white">
        <header className="z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1" style={{paddingTop:'calc(0.25rem + var(--mh-sa-top))'}}>
          <button aria-label="戻る" onClick={onBackToSongSelect} className="flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"><ArrowLeft size={18}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button>
          {/* 飾りの🏆と字間を外し、戻るの右に画面の名前だけ(2026-12-05 r1205-045・手本 monsuc-rank.md) */}
          <h2 className="min-w-0 truncate text-[20px] font-black leading-tight text-white max-[359px]:text-base">全国ランキング</h2>
          <button aria-label="更新" data-rhythm-ranking-refresh onClick={refresh} className="mhg-chip ml-auto shrink-0"><span>更新</span></button>
        </header>
        {/* タブ。押したときに初めて取りにいく。公開前はタブごと出さない */}
        {rankingTabs.length>1&&<div data-rhythm-ranking-tabs className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-slate-950/95 px-3 pb-2 pt-1">
          {rankingTabs.map(tab=>(
            <button key={tab.id} data-rhythm-ranking-tab={tab.id} onClick={()=>openTab(tab.id)}
              className={`min-h-[44px] min-w-fit flex-1 whitespace-nowrap rounded-xl border px-2 text-[11px] font-black ${rhythmRankingTab===tab.id?'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]':'border-white/10 bg-slate-900/60 text-slate-400'}`}>
              {tab.label}
            </button>
          ))}
        </div>}
        {/* 送れていない記録があるときだけ出す(2026-09-29・ユーザー報告「スコアがランキングに反映されない」)。
            電波が弱くて送れなかった記録は端末に取ってあり、つながれば自動で送る。それが画面のどこにも出ていなかった。
            ふだんは出ない。件数と、送れなかった理由（番号）を短く見せ、その場で送り直せるようにする */}
        {rhythmRankingPending&&rhythmRankingPending.count>0&&<div data-rhythm-ranking-pending className="flex shrink-0 items-center gap-2 border-b border-amber-300/25 bg-amber-500/10 px-3 py-1.5">
          <p className="min-w-0 flex-1 text-[10px] font-black leading-tight text-amber-100">
            まだ届いていない記録が{rhythmRankingPending.count}件あります
            <span style={JA_WRAP_STYLE} className="block text-[9px] font-bold text-amber-200/70">{jaWrap('つながると自動で送ります')}{rhythmRankingPending.status?`（エラー ${rhythmRankingPending.status}）`:jaWrap('（通信がつながらなかったようです）')}</span>
          </p>
          <button type="button" data-rhythm-ranking-pending-send onClick={async()=>{if(onResendRhythmRankingPending)await onResendRhythmRankingPending();refresh();}}
            className="min-h-[44px] shrink-0 rounded-lg border border-amber-300/50 bg-amber-500/20 px-3 text-[10px] font-black text-amber-50 active:scale-[.98]">いま送る</button>
        </div>}
        <div data-rhythm-ranking-scroll className="flex-1 overflow-y-auto mh-scroll px-3 pb-6 pt-3" style={{paddingBottom:'calc(1.5rem + var(--mh-sa-bottom))'}}>
          {/* ★ここには説明を置かない(2026-09-11・ユーザー指摘
              「ランキングページに余計な説明が多くて見にくい／横画面対応、ページ説明みたいの、
              助手のコメント、これはなくしていいとおもう」)。
              ランキングは順位を見に来る画面なので、読み物は場所を取りすぎる。
              説明はヘルプ(rhythm-ranking)に、案内は曲えらびのみゅあの吹き出しにある。
              ・横画面の案内(RhythmLandscapeHint)  … 曲えらび・遊びかたの側にある
              ・タブごとの説明文                   … ヘルプの「全国ランキング」にある
              ・みゅあの吹き出し                   … 曲えらび(イベント開催中)にある */}
          {totalTabOpen&&(<>
            {total.status==='loading'&&<p data-rhythm-total-loading className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300">読み込み中…</p>}
            {/* 集計のしたくがまだのとき。エラーではないので、赤い表示にはしない */}
            {total.status==='notReady'&&<p data-rhythm-total-not-ready className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('総合ランキングはただいま準備中です。もうしばらくお待ちください。')}</p>}
            {total.status==='error'&&<p data-rhythm-total-error className="rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200" style={JA_WRAP_STYLE}>{jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')}</p>}
            {total.status==='ready'&&(<>
              {/* ★自分の行を上に固定しない(2026-09-11・ユーザー指示
                  「自分の名前の固定はなしでおけ。今後人が増えたらまた考える」)。
                  上位に入っていると、同じ行が「あなたの記録」と一覧の両方に並んで見にくかった。
                  自分の行は一覧の中で色を変えて示す。まだ遊んでいない曲への入口だけは残す */}
              {total.self&&total.self.songCount<totalSongCount&&(
                <button data-rhythm-total-remaining onClick={onGoToSongSelect}
                  className="mb-3 w-full min-h-[44px] rounded-xl border border-amber-300/40 bg-slate-900/70 px-3 text-[10px] font-black text-amber-100">
                  まだ記録のない曲が {totalSongCount-total.self.songCount} 曲あります ▶ 曲を選ぶ
                </button>
              )}
              {!total.self&&<p data-rhythm-total-self-empty className="mb-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-center text-[10px] text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('まだあなたの記録がありません。1曲でも遊ぶとここに載ります。')}</p>}
              {total.entries.length===0&&<p style={JA_WRAP_STYLE} data-rhythm-total-empty className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300">{jaWrap('まだ記録がありません。最初の1件になってみましょう。')}</p>}
              {total.entries.length>0&&<ol data-rhythm-total-list className="space-y-2">
                {total.entries.map((entry,index)=>(
                  <li key={`${entry.identityKey}-${index}`}>
                    {totalRow(entry,index+1,!!total.self&&entry.identityKey===total.self.identityKey)}
                  </li>
                ))}
              </ol>}
            </>)}
          </>)}
          {/* イベントのタブは常設。中で「今回／前回」を切り替える
              (2026-09-14・ユーザー依頼)。どちらも無いときは、その旨を文言で出す */}
          {eventTabOpen&&(<>
            <div data-rhythm-event-phase-tabs className="mb-3 flex gap-1">
              {[{id:'now',label:'今回'},{id:'prev',label:'前回'}].map(phase=>(
                <button key={phase.id} type="button" data-rhythm-event-phase={phase.id}
                  data-rhythm-event-phase-active={eventPhase===phase.id?'1':undefined}
                  onClick={()=>openEventPhase(phase.id)}
                  className={`min-h-[44px] flex-1 rounded-xl border px-2 text-[11px] font-black ${eventPhase===phase.id?'border-fuchsia-300/60 bg-fuchsia-500/15 text-fuchsia-100':'border-white/10 bg-slate-900/60 text-slate-400'}`}>
                  {phase.label}
                </button>
              ))}
            </div>
            {/* 今回が開催していないとき。決まっている次の予定があれば一緒に出す */}
            {eventPhase==='now'&&!limitedEvent&&<p style={JA_WRAP_STYLE} data-rhythm-event-none-now className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs leading-relaxed text-slate-300">
              {jaWrap('いま開催しているイベントはありません。')}
              {nextEventEntry
                ?<><br/>次回は {rhythmEventJstText(nextEventEntry.startMs)} から「{nextEventEntry.event.name}」を開催します。</>
                :<><br/>{jaWrap('次の開催をお待ちください。')}{prevEventEntry&&jaWrap('「前回」から、前のイベントの結果を見られます。')}</>}
            </p>}
            {/* 前回がまだ無いとき(1度も終わっていない) */}
            {eventPhase==='prev'&&!prevEventEntry&&<p style={JA_WRAP_STYLE} data-rhythm-event-none-prev className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs leading-relaxed text-slate-300">
              {jaWrap('まだ終わったイベントがありません。')}<br/>{jaWrap('イベントが1回終わると、ここで結果を見られるようになります。')}
            </p>}
          </>)}
          {boardTab&&(<>
            {event.status==='loading'&&<p data-rhythm-event-loading className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300">読み込み中…</p>}
            {/* 集計のしたくがまだのとき。エラーではないので、赤い表示にはしない */}
            {event.status==='notReady'&&<p data-rhythm-event-not-ready className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('週間ランキングはただいま準備中です。もうしばらくお待ちください。')}</p>}
            {event.status==='closed'&&<p style={JA_WRAP_STYLE} data-rhythm-event-closed className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300">{jaWrap('いま開催しているイベントはありません。次の開催をお待ちください。')}</p>}
            {event.status==='error'&&<p data-rhythm-event-error className="rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200" style={JA_WRAP_STYLE}>{jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')}</p>}
            {event.status==='ready'&&eventDefinition&&(<>
              {/* 期間はサーバーが決める。残り時間の見た目だけ端末の時計で数える */}
              <div data-rhythm-event-window className="mb-3 flex items-center gap-2 rounded-2xl border border-fuchsia-300/40 bg-slate-900/70 p-2">
                <div className="min-w-0 flex-1">
                  {/* 長いイベント名(「鍵の向こう側へ ～パンドラとふたつの翼～」)が幅320で「…」に切れていた。切らずに折り返す(2026-11-02) */}
                  <p style={JA_WRAP_STYLE} className="text-[11px] font-black leading-tight text-fuchsia-100">{jaWrap(eventDefinition.name)}</p>
                  {/* 週間は「毎週月曜4:00に切り替わります」、期間限定は開始と終了そのものを出す */}
                  <p data-rhythm-event-period className="text-[9px] text-slate-400">{rhythmEventPeriodText(eventDefinition,eventRange)}</p>
                </div>
                <p data-rhythm-event-remaining className="shrink-0 text-[10px] font-black text-fuchsia-200">
                  {helpWrap(eventRange?rhythmEventRemainingText(eventRange.endMs-eventNowMs):'—')}
                </p>
              </div>
              {/* ★告知画像と報酬の表は詳細へ移した(2026-09-11・ユーザー指摘
                  「下までいかないとランキング見れないのが不便 /
                   イベント詳細ページみたいなのに飛べるようにして、そこで報酬やバナーが見れるように」)。
                  順位を見に来る画面なので、開いてすぐ順位が見えるほうがよい */}
              {/* 飾りの🎁と「›」をやめ、帯そのものを押せる札に(右下の角の印・押すと沈む。2026-12-05 社長の指摘・見た目の決まり §3-4) */}
              <TapCard data-rhythm-event-detail-open onClick={()=>setEventDetailOpen(true)}
                className="rounded-2xl border border-amber-300/40 bg-slate-900/80 px-3 text-left"
                style={{minHeight:'44px',marginBottom:12,paddingRight:22,display:'flex',alignItems:'center'}}>
                <span className="block min-w-0 flex-1 truncate text-[13px] font-black text-amber-100">{eventWeekly?'週間ランキングの詳細（報酬・数え方）':'イベント詳細（報酬・対象曲）'}</span>
              </TapCard>
              {/* 部門。対象曲ごと＋総合で、数は対象曲の数から作る。
                  ★対象曲を持つのはイベントだけなので、週間では部門が総合1つになり、
                    ボタンそのものを出さない(2026-09-11・ユーザー指示) */}
              {eventDivisions.length>1&&<div data-rhythm-event-divisions className="mb-3 flex flex-wrap gap-1">
                {eventDivisions.map(division=>(
                  <button key={division.id} data-rhythm-event-division={division.id} onClick={()=>openDivision(division.id)}
                    className={`min-h-[44px] flex-1 basis-[45%] rounded-xl border px-2 py-1 text-[10px] font-black leading-tight ${division.id===eventDivisionId?'border-fuchsia-300/60 bg-fuchsia-500/15 text-fuchsia-100':'border-white/10 bg-slate-900/60 text-slate-400'}`}>
                    {division.songId?(division.lockedText||(rhythmSongFullName(division.song)?<RhythmSongName song={division.song}/>:division.songId)):'総合'}
                  </button>
                ))}
              </div>}
              {eventBoard.status==='loading'&&<p data-rhythm-event-board-loading className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300">読み込み中…</p>}
              {eventBoard.status==='error'&&<p data-rhythm-event-board-error className="rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200" style={JA_WRAP_STYLE}>{jaWrap('この部門を読み込めませんでした。「更新」をお試しください。')}</p>}
              {eventBoard.status==='ready'&&(<>
                {/* ★自分の行は上に固定しない(2026-09-11・ユーザー指示)。一覧の中で色を変えて示す。
                    まだ1曲も遊んでいない人にだけ、対象曲への入口を出す */}
                {!eventBoard.self&&<div className="mb-3">
                  {/* ★「対象曲をえらぶ」ボタンは外した(2026-09-11・ユーザー指摘「対象曲を選ぶはいらない」)。
                      この画面は曲えらびから来るので、戻る道はもう上にある */}
                  <p data-rhythm-event-self-empty className="rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-center text-[10px] text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(eventPrev?'このイベントに、あなたの記録はありませんでした。':eventLimited?'まだあなたの記録がありません。対象曲を1曲でも遊ぶとここに載ります。':'今週はまだあなたの記録がありません。どの曲でも1曲遊ぶとここに載ります。')}</p>
                </div>}
                {eventBoard.entries.length===0&&<p style={JA_WRAP_STYLE} data-rhythm-event-empty className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300">{eventPrev?jaWrap('このイベントの記録はありませんでした。'):eventLimited?jaWrap('まだ記録がありません。最初の1件になってみましょう。'):jaWrap('今週はまだ記録がありません。最初の1件になってみましょう。')}</p>}
                {eventBoard.entries.length>0&&<ol data-rhythm-event-list className="space-y-2">
                  {eventBoard.entries.map((entry,index)=>(
                    <li key={`${entry.identityKey}-${index}`}>
                      {eventRow(entry,index+1,!!eventBoard.self&&entry.identityKey===eventBoard.self.identityKey)}
                    </li>
                  ))}
                </ol>}
              </>)}
            </>)}
          </>)}
          {/* 「この曲」がどの曲かを出す(2026-10-07・ユーザー報告「トップのランキングから飛ぶと『この曲』の欄があるのに、どの曲か分からない」)。
              曲えらびを通らずに開いても、見ている曲(最後に選んでいた曲)が分かるようにする */}
          {/* どの曲かは、曲のジャケットで見せる(2026-12-05 r1205-045 見た目の決まり §0b-2・10)。
              2026-12-06 社長「ランキング画面でジャケット出るの良いんだけどサイズ感悪いよ」: 幅いっぱいの横長に切り抜くと、縦では顔が切れ、
              横持ちでは帯が画面を埋めて順位が見えなかった。ランキングが主役なので、ジャケットは小さめの正方形で左に置き、切り抜かない(object-contain)。
              大きさは 縦=幅の約3割・横持ち=高さの約2割 の小さい方(320幅 約90px・390幅 約110px・横844 約86px)。右に曲名(2行まで)と作者の一行。
              ジャケットが無い曲は同じ大きさの暗い升に音符の記号だけ(位置を変えない)
              2026-12-07 社長(iPhone 横の写真)「ジャケットでランキングの枠が少なすぎて見づらい」: 横(🔄横も)は index.html の
              「全国ランキング(横…)」の規則で、ジャケットを曲名の横の小さい絵にし、難易度を曲名の横(狭い横は下)に1列で並べる */}
          {/* 難易度の切り替え(2026-10-13 社長「曲ごとの難易度別も表示させよう」)。既定は全難易度(いままでの表。その人のいちばん高いスコア1件で並べる。足し算ではないので「合算」と書かない・2026-10-13 社長)。
              並べるのは、その曲に譜面がある難易度だけ。HELL は公開の印が真のときだけ(rhythmScoredDifficultyIds) */}
          {/* (難易度の行は下の頭の格子の中に置く) */}
          {songTab&&song&&(()=>{const diffRow=(()=>{const chartIds=rhythmDemoDifficulties(song,RHYTHM_PLAY_DIFFICULTIES).map(d=>d.id);
            const ids=['ALL',...rhythmScoredDifficultyIds().filter(id=>chartIds.includes(id))];const cur=rhythmRanking.difficultyId||'ALL';
            /* 7つ(全難易度+5難易度+HELL)まで、縦390幅でも切れずに並ぶよう等分する(2026-10-13 窓口「MASTER が途中で切れている」) */
            return <div data-rhythm-ranking-diffs className="col-span-2 flex gap-1">{ids.map(id=>(
              <button key={id} type="button" data-rhythm-ranking-diff={id} aria-pressed={cur===id} onClick={()=>loadRhythmRanking(song,id)}
                className={`min-h-[44px] min-w-0 flex-1 basis-0 rounded-lg border px-0.5 text-[10px] font-black leading-tight [container-type:inline-size] ${cur===id?'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]':'border-white/15 bg-slate-900/70 text-slate-300'}`}>
                {/* 細い端末で「全難／易度」と折れていた。折れるなら「全／難易度」にする(2026-10-26)。名前の字は 10px のまま、札が細いときは字の幅だけ詰める(2026-12-05) */}
                {id==='ALL'?<span className="break-keep">全<wbr/>難易度</span>:<span className={`inline-block whitespace-nowrap ${rhythmDifficultyTextColor(id)} [@container(max-width:44px)]:scale-x-[.8] [@container(max-width:36px)]:scale-x-[.66]`}>{RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name||id}</span>}</button>))}</div>;})();
            const art=typeof rhythmSongArtSrc==='function'?rhythmSongArtSrc(song):'';const side='clamp(64px, min(28vw, 22vh), 120px)';
            const credit=song.credit&&typeof song.credit.text==='string'?song.credit.text.trim():'';
            return <div data-rhythm-ranking-song-head className="mb-2 grid items-center gap-x-3 gap-y-2 rounded-2xl border border-white/10 bg-slate-900/80 p-2" style={{gridTemplateColumns:`${side} minmax(0,1fr)`}}>
              <div data-rhythm-ranking-song-art className="relative row-span-1 overflow-hidden rounded-xl border border-white/15 bg-slate-950" style={{width:side,height:side}}>
                {art?<img src={art} alt="" draggable={false} decoding="async" className="absolute inset-0 h-full w-full object-contain"/>
                  :<span className="absolute inset-0 flex items-center justify-center text-[20px] font-black text-slate-500">♪</span>}
              </div>
              <div data-rhythm-ranking-song-text className="min-w-0 self-center">
                <p data-rhythm-ranking-song className="text-[16px] font-black leading-snug text-white" style={{...JA_WRAP_STYLE,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{jaWrap(rhythmSongFullName(song)||song.displayName)}</p>
                {credit&&<p data-rhythm-ranking-song-credit className="mt-1 truncate text-[11px] font-bold text-slate-400">{credit}</p>}
              </div>
              {diffRow}
            </div>;})()}
          {songTab&&rhythmRanking.status==='loading'&&<p data-rhythm-ranking-loading className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300">読み込み中…</p>}
          {songTab&&rhythmRanking.status==='error'&&<p data-rhythm-ranking-error className="rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200" style={JA_WRAP_STYLE}>{jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')}</p>}
          {songTab&&rhythmRanking.status==='ready'&&rhythmRanking.entries.length===0&&<div data-rhythm-ranking-empty className="flex flex-col items-center px-4 pb-6 pt-4 text-center">
            <img src="images/monster-icons/face/mocchi.png" alt="" draggable={false} decoding="async" className="h-28 w-28 object-contain"/>
            <p className="mt-2 text-base font-black text-white">まだ記録がありません</p>
            <p style={JA_WRAP_STYLE} className="mt-1 text-[13px] font-bold text-slate-400">{jaWrap('最初の1件になってみましょう')}</p>
          </div>}
          {songTab&&rhythmRanking.status==='ready'&&rhythmRanking.entries.length>0&&<ol data-rhythm-ranking-list className="space-y-2">
            {rhythmRanking.entries.map((entry,index)=>(
              <li key={`${entry.userName}-${index}`} data-rhythm-ranking-row>{(()=>{
                // 判定の内訳がある行は、行そのものが押せる札(右下の角の印・押すと沈む)。「詳細」の小さなボタンは外した(2026-12-05 r1205-045 §3-4)
                const inner=<>
                <b className={`w-7 shrink-0 text-center font-black tabular-nums ${index<3?'text-[16px] text-amber-200':'text-[13px] text-slate-300'}`}>{index+1}</b>
                {rankingBreederIcon(entry)}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-black text-white">{entry.userName}</p>
                  <p className={`text-[11px] font-black ${rhythmDifficultyTextColor(entry.difficultyId)}`}>{RHYTHM_DEMO_DIFFICULTY_LABELS[entry.difficultyId]?.name||entry.difficultyId||'-'}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-base font-black leading-tight tabular-nums text-amber-200">{entry.score.toLocaleString()}</p>
                  <p className={`text-[11px] font-black ${RHYTHM_RANK_COLORS[rhythmRankForScore(entry.score)]}`}>{rhythmRankForScore(entry.score)}</p>
                </div></>;
                return entry.detail
                  ?<TapCard data-rhythm-ranking-detail aria-label={`${entry.userName}の判定の内訳`} onClick={()=>setRhythmRankingDetail(entry)} className="rounded-2xl border border-white/10 bg-slate-900/80 p-2" style={{paddingRight:16}}><span className="flex items-center gap-2">{inner}</span></TapCard>
                  :<div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-2" style={{paddingRight:16}}>{inner}</div>;})()}
              </li>
            ))}
          </ol>}
        </div>
        {/* 詳細。曲の行(判定の内訳を持つ)と総合の行(持たない)の両方から開く。
            回数ボーナスの内訳は、素点が返っているときだけ出す
            (2026-09-11・ユーザー指示「加点分含めたスコアが表に出て、内訳を見るボタンを
             つけて、そこで加点分と合わせた詳細スコアが見れるようにしたい」) */}
        {rhythmRankingDetail&&(()=>{
          const isTotal=rhythmRankingDetail.totalScore!==undefined&&rhythmRankingDetail.totalScore!==null;
          const shownScore=Number(isTotal?rhythmRankingDetail.totalScore:rhythmRankingDetail.score)||0;
          const baseScore=(rhythmRankingDetail.baseScore===null||rhythmRankingDetail.baseScore===undefined)?null:Number(rhythmRankingDetail.baseScore);
          const bonusScore=Number(rhythmRankingDetail.bonusScore)||0;
          const playCount=Number(rhythmRankingDetail.playCount)||0;
          // 難易度ごとの回数(2026-09-12・ユーザー指示「難易度別回数の内訳もあったほうがいい」)。
          // 返ってこない環境(SQL未適用)では空になり、この段は出ない
          const playCountRows=rhythmEventPlayCountRows(rhythmRankingDetail.playCounts,RHYTHM_DEMO_DIFFICULTY_IDS.concat(rhythmScoredDifficultyIds().filter(id=>!RHYTHM_DEMO_DIFFICULTY_IDS.includes(id))));
          return (
          <div data-rhythm-ranking-detail-modal className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3" onClick={()=>setRhythmRankingDetail(null)}>
            <div className="w-full max-w-md rounded-2xl border border-amber-300/40 bg-slate-900 p-4" onClick={e=>e.stopPropagation()}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-black text-amber-200">{rhythmRankingDetail.userName} のリザルト</h3>
              </div>
              {isTotal
                ?<p className="text-[10px] text-slate-400">総合 {rhythmRankingDetail.songCount}曲 / スコア {shownScore.toLocaleString()}</p>
                :(()=>{const detailRank=rhythmRankForScore(baseScore===null?shownScore:baseScore);return (
                  <p className="text-[10px] text-slate-400">
                    <b data-rhythm-difficulty-name className={`font-black ${rhythmDifficultyTextColor(rhythmRankingDetail.difficultyId)}`}>{RHYTHM_DEMO_DIFFICULTY_LABELS[rhythmRankingDetail.difficultyId]?.name||rhythmRankingDetail.difficultyId}</b>
                    {' / スコア '}{shownScore.toLocaleString()}{' / ランク '}
                    <b data-rhythm-rank-name className={`font-black ${RHYTHM_RANK_COLORS[detailRank]}`}>{detailRank}</b>
                  </p>);})()}
              {baseScore!==null&&(
              <dl data-rhythm-bonus-breakdown className="mt-2 rounded-xl border border-fuchsia-300/30 bg-fuchsia-500/10 p-2 text-[10px]">
                <div className="flex items-center justify-between"><dt className="text-slate-300">素点（ベスト）</dt><dd className="font-mono text-white">{baseScore.toLocaleString()}</dd></div>
                <div className="mt-1 flex items-center justify-between"><dt className="text-slate-300">遊んだ回数</dt><dd className="font-mono text-white">{playCount}回</dd></div>
                {playCountRows.length>0&&<div data-rhythm-bonus-difficulties className="mt-0.5 space-y-0.5 border-l border-white/15 pl-2">
                  {playCountRows.map(row=>(
                    <div key={row.id} className="flex items-center justify-between text-[9px]">
                      <dt className="text-slate-400">{RHYTHM_DEMO_DIFFICULTY_LABELS[row.id]?.name||row.id}<span className="ml-1 text-fuchsia-300/80">{row.rateText}</span></dt>
                      <dd className="font-mono text-slate-200">{row.count}回</dd>
                    </div>
                  ))}
                </div>}
                <div className="mt-1 flex items-center justify-between"><dt className="text-slate-300">回数ボーナス</dt><dd className="font-mono font-black text-amber-300">+{bonusScore.toLocaleString()}</dd></div>
                <div className="mt-1 flex items-center justify-between border-t border-white/15 pt-1"><dt className="font-black text-amber-200">合計（順位に使う点）</dt><dd className="font-mono font-black text-amber-200">{shownScore.toLocaleString()}</dd></div>
              </dl>)}
              {!isTotal&&(<React.Fragment>
                {/* コンボ数も、遊んでいるときの段と同じ色で出す(伸びるほど金へ) */}
                <p className="mt-1 text-[10px] text-slate-400">最大コンボ <b data-rhythm-max-combo className={`font-black tabular-nums ${rhythmComboTextColor(rhythmRankingDetail.detail?.maxCombo)}`}>{rhythmRankingDetail.detail?.maxCombo??'-'}</b></p>
                <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[9px]">
                  {RHYTHM_JUDGMENT_IDS.map(id=><React.Fragment key={id}>
                    {/* ぴったりのMARVELOUSの回数。MARVELOUSの**内数**だが、並びはリザルトとそろえて
                        MARVELOUSの**上**へ置く(2026-09-13・ユーザー指示)。
                        ★これより前に送られた記録には precise が無い。
                          0と出すと「1度も取れていない」に見えるので「—」で分ける。 */}
                    {id==='MARVELOUS'&&<React.Fragment key="precise">
                      <dt data-rhythm-ranking-precise-label data-rhythm-judgment-row="JUST">JUST MARVELOUS</dt>
                      <dd data-rhythm-ranking-precise data-rhythm-judgment-row="JUST" className="text-right font-mono">{Number.isFinite(Number(rhythmRankingDetail.detail?.precise))?Math.max(0,Math.floor(Number(rhythmRankingDetail.detail.precise))):'—'}</dd>
                    </React.Fragment>}
                    {/* 判定の内訳はリザルトと同じ判定の色で出す(2026-09-13・ユーザー指示)。
                        ★この画面は音ゲの設定を知らないので、流れる動きは付けず色だけにする
                        (「演出量」や軽量モードを守れない動きを出さないため)
                        白いノーツ(CHAIN SLIDE)の判定はリザルトと同じく合計で出す。nodeJudgments の無い記録(それより前)は judgments のまま(2026-12-10) */}
                    <dt data-rhythm-judgment-row={id}>{id}</dt><dd data-rhythm-judgment-row={id} className="text-right font-mono">{rhythmJudgmentsWithNodes(rhythmRankingDetail.detail?.judgments,rhythmRankingDetail.detail?.nodeJudgments)[id]??0}</dd>
                  </React.Fragment>)}
                </dl>
                {!Number.isFinite(Number(rhythmRankingDetail.detail?.precise))&&<p style={JA_WRAP_STYLE} data-rhythm-ranking-precise-missing className="mt-1 text-[8px] text-slate-500">{jaWrap('JUST MARVELOUSの「—」は、この記録を出したときはまだ数えていなかったことを示します。')}</p>}
                <p className="mt-2 text-[9px] font-black text-amber-200">
                  {rhythmRankingDetail.detail?.allMarvelous?'ALL MARVELOUS!!':rhythmRankingDetail.detail?.allExcellent?'ALL EXCELLENT!!':rhythmRankingDetail.detail?.fullCombo?'FULL COMBO!':''}
                </p>
              </React.Fragment>)}
              <button type="button" data-rhythm-ranking-detail-close onClick={()=>setRhythmRankingDetail(null)} className="mt-3 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]">閉じる</button>
            </div>
          </div>);
        })()}
        {boardTab&&eventDetailOpen&&(
        <div data-rhythm-event-detail role="dialog" aria-modal="true" aria-label="イベント詳細"
          className="fixed inset-0 z-[80000] flex items-center justify-center bg-slate-950/95 p-4"
          style={{paddingTop:'calc(1rem + var(--mh-sa-top))',paddingBottom:'calc(1rem + var(--mh-sa-bottom))'}}>
          {/* ★高さは --mh-vh から引いて決める。%(max-h-full)に頼ると、端末によっては
              画面より高い箱になり「とじる」が下へはみ出す(2026-09-11・ユーザー指摘「下にずれてる？」)。
              --mh-vh はiPhoneのアドレスバーを除いた実際の高さを入れてあるもの
              ★横画面ボタンで絵だけ90度回しているときは、器の高さが「端末の横幅」になる
              (RHYTHM_VIEW_ROTATION.frameStyle)。--mh-vh(端末の縦)のままだと器より背の高い箱になり、
              上下が切れて「閉じる」に届かず、開き直すしかなくなっていた(2026-10-06・プレイボットが発見) */}
          <div className="w-full max-w-md overflow-y-auto mh-scroll rounded-3xl border-2 border-amber-300/60 bg-slate-950 p-4"
            style={{maxHeight:RHYTHM_VIEW_ROTATION.active()&&typeof window!=='undefined'
              ?`calc(${window.innerWidth||0}px - 2rem - var(--mh-sa-top) - var(--mh-sa-bottom))`
              :'calc(var(--mh-vh) - 2rem - var(--mh-sa-top) - var(--mh-sa-bottom))'}}>
            <p className="mb-2 text-center text-[10px] font-black tracking-widest text-amber-300">{eventWeekly?'WEEKLY':'EVENT'}</p>
            {/* 告知画像。開いたときだけ読むので、ここへ置いても起動は重くならない */}
            <RhythmEventBanner event={eventDefinition||(boardKind==='limited'?limitedEvent:null)} className="mb-3"/>
            {eventDefinition&&<div className="mb-3">
              <p className="text-[12px] font-black text-fuchsia-100">{eventDefinition.name}</p>
              <p className="text-[9px] text-slate-400">{rhythmEventPeriodText(eventDefinition,eventRange)}</p>
            </div>}
            {/* 対象曲。曲の名前はデータから引くので、ここに書き写さない */}
            {eventDefinition&&eventDivisions.length>1&&<p className="mb-3 text-[10px] leading-tight text-fuchsia-100">
              <b className="text-fuchsia-200">{rhythmEventSongsLabel(eventDefinition)}</b>　
              {eventDivisions.filter(division=>division.songId).map(division=>division.lockedText||rhythmSongFullName(division.song)||division.songId).join(' ／ ')}
            </p>}
            {/* 部門ごとの報酬。どの部門で何位を狙うと何がもらえるかを、切り替えずに見渡せるようにする */}
            {eventRewardsByDivision.length>0&&<div data-rhythm-event-rewards className="space-y-2">
              <p style={JA_WRAP_STYLE} className="text-[10px] font-black text-amber-200">{jaWrap('部門別の報酬（終わったあとに受け取れます）')}</p>
              {eventRewardsByDivision.map(({division,ranks})=>(
                <div key={division.id} data-rhythm-event-reward-division={division.id}
                  className="rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2">
                  <p className="mb-1 truncate text-[10px] font-black text-fuchsia-100">
                    {division.songId?(division.lockedText||rhythmSongFullName(division.song)||division.songId):(eventWeekly?'その週の累計スコア':'総合（対象曲の合計）')}
                  </p>
                  <ul className="space-y-0.5">
                    {ranks.map(({rank,reward})=>(
                      <li key={rank} className="flex items-baseline gap-2 text-[10px] leading-tight">
                        <b className="w-7 shrink-0 text-right font-black text-amber-200">{rank}位</b>
                        <span className="min-w-0 flex-1 text-slate-200">{rhythmEventRewardText(reward)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {/* 参加報酬。入賞しなくてももらえるので、順位の表とは分けて出す */}
              {eventParticipation&&<p data-rhythm-event-participation
                className="rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200">
                <b className="text-fuchsia-200">参加報酬</b>　{eventWeekly?`その週に${eventParticipation.plays}回遊ぶと`:`対象曲を${eventParticipation.songs}曲全て遊ぶと`} {rhythmEventParticipationText(eventParticipation)}
              </p>}
              {/* 週間の数え方(2026-09-13・ユーザーが決めた)。「ベストが載る」と思って遊ぶと
                  何度も遊ぶ意味が伝わらないので、報酬の表と同じ場所で先に伝える */}
              {eventWeekly&&<p style={JA_WRAP_STYLE} data-rhythm-week-score-rule
                className="rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200">
                <b className="text-fuchsia-200">スコアの数え方</b>　その週に遊んだぶんを<b className="text-white">全て足します</b>{jaWrap('。曲も難易度も問わず、同じ曲を何度遊んでもそのつど積み上がります（上限なし）。満点は難易度ごとに違います（EASY 80万〜MASTER 100万）。「総合」タブが曲ごとのベストを合計するのに対し、こちらは')}<b className="text-white">遊んだ量</b>で競います。
              </p>}
              {/* ∞周回の倍率(2026-09-11・ユーザー指示「イベント時は対象曲は3倍」)。
                  報酬の表と同じ場所に置く。対象曲を遊ぶ理由が順位だけではなくなるため */}
              {!eventWeekly&&<p style={JA_WRAP_STYLE} data-rhythm-event-loop-bonus
                className="rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2 text-[10px] leading-tight text-slate-200">
                {/* 周回キャンペーン中は、そちらの倍率が曲を問わず効く(rhythmPlayRunLoopScale)。窓の案内も実際と同じにする(2026-11-02 社長「×3 と出ている」) */}
                {rhythmLoopCampaignAt(Date.now())&&RELEASE_FLAGS.rhythmEventPoints===true
                  ?<><b className="text-amber-200">∞周回 ×{rhythmLoopCampaignAt(Date.now()).loopScale}</b>　{jaWrap(`キャンペーン中は、クイックの∞周回を裏で回しながらモンヒロビートを演奏すると、どの曲でも入る周回数がいつもの${rhythmLoopCampaignAt(Date.now()).loopBoost}倍になります`)}</>
                  :<><b className="text-amber-200">∞周回 ×{RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE}</b>　{jaWrap('クイックの∞周回を裏で回しながら対象曲を演奏すると、入る周回数がふだん（×')}{RHYTHM_PLAY_RUN_LOOP_SCALE}）の{RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE}倍になります</>}
              </p>}
              {/* 回数ボーナス(2026-09-11・ユーザー指示)。遊んだ回数が順位に効くことは、
                  ランキングを見ているだけでは分からないので、報酬の表と同じ場所で伝える。
                  割合の表は RHYTHM_EVENT_PLAY_BONUS_RATES から作る(数字を書き写さない) */}
              {rhythmEventPlayBonusRates(eventDefinition)&&<div style={JA_WRAP_STYLE} data-rhythm-event-play-bonus
                className="rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200">
                <b className="text-fuchsia-200">回数ボーナス</b>　{jaWrap('対象曲を遊んだ回数ぶん、自分のベストスコアに加点されます（上限なし）。ランキングに出ている点は加点込みで、「詳細」「内訳」から素点との内訳を見られます。')}
                <ul className="mt-1 space-y-0.5">
                  {rhythmScoredDifficultyIds().map(id=>(
                    <li key={id} className="flex items-baseline gap-2">
                      <b className="w-14 shrink-0 font-black text-fuchsia-200">{RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name||id}</b>
                      <span className="min-w-0 flex-1 text-slate-200">{rhythmEventPlayBonusPercentText(id)}</span>
                    </li>
                  ))}
                </ul>
              </div>}
              {/* 受け取り方。いつ・どこで受け取るのかが分からないと、終わったあとに迷う */}
              <p style={JA_WRAP_STYLE} className="text-[9px] leading-relaxed text-slate-400">
                報酬は{eventWeekly?'その週が終わったあと':'イベントが終わったあと'}{jaWrap('、ゲームを開いたときに受け取れます。受け取れるのは')}{eventWeekly?'切り替わりから':'終了から'}2週間までです。順位は{eventWeekly?'切り替わった':'終了した'}{jaWrap('時点で決まるので、遅れて受け取っても内容は変わりません。')}
              </p>
            </div>}
            <button type="button" data-rhythm-event-detail-close onClick={()=>setEventDetailOpen(false)}
              className="mt-3 w-full min-h-[50px] rounded-2xl bg-white text-sm font-black text-black active:scale-95">閉じる</button>
          </div>
        </div>
      )}
    </main>
      );
}
