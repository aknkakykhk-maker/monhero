# ビートクエスト・遊ぶデータの切り替え：画面外の値の棚卸し

調査元：[`main 6ccd938a`](https://github.com/aknkakykhk-maker/monhero/tree/6ccd938a93846f28a7c59f5be56a8ab5be0734e4)。ファイル名は特記のない限り `monster-hero/src/parts/`。下表の行番号は**実装前のこの版**。これはソースと保存境界の監査表で、実機の動作確認済みという意味ではない。

**読み方**　個別＝RAMだけ初期状態に戻し、新番号の保存から読み直す。共有＝保持する。混在＝共通の物と、捨てる参照・読み直す部分を分ける。保存値を消す一覧ではない。スロット番号だけでなく切替の世代でも守る（1→2→1の旧Promiseを拒否）。画面が消える時のcleanup、書き込みの列、通信・音の完了も対象。

## 1. 保存の境界（既存名のまま）

|区分|実際の名前・状態|守ること|
|---|---|---|
|個別 `39-beat-quest-slots:9`|共通の接頭辞に続く `starter_v2 / party_v2 / tavern_v2 / story_v2 / tutorial_v2 / guide_v1 / train_intro_v1 / resume_v1 / replays_v1 / wield_v2 / wield_sub_v2 / wield_v3 / story_equip_v1 / bag_loadout_v2 / tx_v2 / tavern_tx_v2 / played_v1 / perks_v1`|1は従来名、2・3は既存の番号付き名。適用済みのトランザクション、酒場の書きかけ、再開、身に着け方も含む。新しい名前は作らない。|
|共有 `slots:13,18`|`weapons_v2 / weapons_v3 / bag_v2 / bag_armor_v2 / bag_book_v2 / combo_v1 / farm_v1 / weekly_v2 / train_daily_v1 / best_v2 / tech_rate_v1 / ui_v2`、接頭辞の別な `mh_beat_quest_rank_v1 / mh_beat_quest_play_v1 / mh_beat_quest_volume_v1 / mh_beat_quest_wield_see_v1`|持ち物本体・素材・発見・日次週次・音量・演出設定などは分けない。装備の「所持」と「誰が着けているか」を混同しない。|
|混在・例外 `80-screen-rhythm-quest:338–344,401–409,520`|共有 `farm_v1` にあるデータ1の旧 `perks` と、2/3の個別 `perks_v1`|共有farmを空にしない。1の能力を他へコピーしない。2/3では旧farm.perksを能力として採用しない。別キーの可否・監視対象配列の長さ・直近の生データ比較も番号変更時に組み直す。|
|混在・例外 `slots:100–129,158–222,237–251`|選択中番号＋rev、古い回想、共有防具メタのpending.slot（省略は1）|消去以外の切替では個別の既存rawを変更しない。1だけ旧回想から読む。別窓の変更・同番号を他窓で削除・1→2→1でも旧窓はstale。壊れた/読めない値は空で書き戻さない。|
|データではない|`BEAT_QUEST_SLOT_PRIVATE/SHARED`・各キー/計算式・物語や技の表・`BEAT_QUEST_SLOT_RETURN_TTL`|手順に使う定数。リストを毎回消さない。元の番号＋世代に結びついた履歴の戻り印は既存の1回・期限・照合を維持。|

※ `25-storage:659–690` の `__mh_turn_mark__beat-quest-save` は、複数の窓で保存の完了を待つための既存通番で、ゲームの保存値や引き継ぎ対象ではない。切り替え時も巻き戻さず、戦闘・装備・アイテムの変化と区別する。

## 2. 主要ストア・画面をまたぐ非同期処理

|所在・識別子|区分／解放・保持の根拠|
|---|---|
|`80-screen-rhythm-quest:305–548 BEAT_QUEST_STORE`: `state, loaded, tavernReload, chain, common, seen, resetTold, resetNow, seenKeys, separatePerks`|個別（共有値も混ざる読み取りビュー）。旧chainの**最後の書込み**まで待つ。初期stateから作り直し、`battle / last / forge / slotWorn / reset`等も含めて消す。通常のrefreshは `state.last,battle,forge` を引き継ぐので、それだけでは不可。共有品は同じキーから、隊・装備枠・酒場・初期相棒・能力は新番号から。ストアに1度登録したlistenersと袋の購読は複製しない。後発の失敗と復旧を区別して読み直す。|
|`80-screen-rhythm-dungeon:208–318 beatGearMakeBag(...,true) → BEAT_QUEST_GEAR_BAG`: `c,chain,armorBroken,armorStuck,armorView,nonce,listeners`|混在。共有袋内の個別loadoutとpendingのownerを読み直すので旧 `c/armorView` は使わない。旧chainを先に完了。未復旧を示す `armorStuck` は根拠なく正常に戻さず、復旧確認または再読込へ。nonceは衝突防止の共有生成器。別インスタンス `BEAT_GEAR_COMMON` とダンジョン本体ストアは対象外。|
|`39-beat-gear-common:408,462–463`・`39-beat-quest-slots-worn`|装備復旧のowner/他データ着用中の保護は実行時の番号で見る。データ1旧owner省略も尊重。着用表横断チェックで他データに書かない。|
|`39-beat-quest-resume:36–48 BEAT_QUEST_RESUME` の `cur,chain` と `:114 RESUME_ASK` の `v,on`|個別。旧edit/joinの完了後にcurを「未読」undefinedへ（保存済みの「続きなし」nullとは別）。古いfresh,read,finallyが新curを消さない。再開確認vと画面処理は破棄、購読配線は維持。|
|`slots:20–57,72–95,229` の選択raw・番号・`beatQuestSlotOld, beatQuestSlotToday`|番号＋世代rawは自身の成功時にだけ更新。他窓staleのラッチを消して再利用しない。最終プレイ日RAMはデータ別。同日1→2で前番号の日付が妨げにならない。共有キー書き込みは `await beatQuestSlotPending()` を挟むため、開始時の世代・解決済み物理キーで再照合。|
|`25-storage:30,331`／`80-screen-rhythm-quest:181–205,280`|共通storage入口は対象リストのみに委譲。低位の直書き・袋の同期rollbackも対象。既に受け付けた書込みだけが旧番号のまま完了し、新規操作、既に古くなった待機ジョブは受け付けない。内側で同じロックを取り直して待つ構造にはしない。|
|`80-screen-rhythm-quest:2618–2638 beatQuestRankFlush/beatQuestRankRetried`|ランキング本体と「この起動で一度」の再送印は共有。番号ごとに再送し直さない。**旧ロードのchainの後**に予約した処理、通信を待った後の `STORE.update({rank:...})` は所属世代を再照合。応答を旧チームから新データの更新として実行しない。サーバへ余分に送信しない。|
|`60-app:3979–3987,6592–6597,7433–,7549–7758`|混在。BQの回想 `questReplays` は番号別・非同期markの後も世代確認。旧 `beatRush, rhythmPlay.quest, eventReplay`（BQ分のみ）、BGM再生済みref、旧台詞・予約された行のSE・町の環境音を解放。アプリ全体の記録・他モードの回想/設定は消さない。同じ画面名間でもBQの子ツリーは世代で作り直す。|
|`80-screen-rhythm-quest:550–565 BEAT_QUEST_RETURN` の `ready,busy`|個別。loadの解決とローカル2.5秒タイマーの両方が `go()` する。時刻とbusyを消すだけでは古い画面が新番号で開く。タイマー取消か開始世代を完了時にも確認。|
|`80-screen-rhythm-quest:944 BEAT_QUEST_KEEPER_GOT`|共有。無限回廊の結果オブジェクトを弱参照して「番人の石」を表示。BQの隊ではない。切替で報酬の再付与・結果の改変はしない。|
|`80-screen-rhythm-quest:266,591,623,1362,1490,2016,2142,2294,3905`|個別。`BEAT_QUEST_OPEN_AT.v,beatQuestArmReachNow,BEAT_QUEST_TURN_LOST.{key,on,again},beatQuestStoryAfter.{id,after},BEAT_QUEST_START_FAIL.v,beatQuestTrainIntroSeen,BEAT_QUEST_ROAD_SEEN.cleared,BEAT_QUEST_MAP_AT.v,BEAT_QUEST_FIRST_LEFT.v`。経路・武器開放の表示・未保存エラー・旧物語を終えた後の関数・修行の印・前回開いたマップ等を初期値に。物語のfinish/失敗再試行は通常の「次へ」を押した扱いにしない。|
|`80-screen-rhythm-quest-slots:2,4` の `beatQuestTitleVisited, BEAT_QUEST_TITLE_OPEN(on,ls)`|タイトルを閉じたら公開中onをfalse、旧購読を解除。visitedは当該タブでタイトル演出を見たかだけで進行に使わない。選択画面の比較用snapshot、rows、busy/ref、二重タップは操作世代単位。|

## 3. 個別の画面外状態（実物の識別子）

下表の `39-` 以下は、すべて `39-beat-quest` の後ろのファイル名。解放は**旧画面のアンマウント完了後・新画面マウント前**。初期化して終わりではなく、旧Promise・タイマーが完了して書き戻す境界も塞ぐ。

|所在|対象|切替時|
|---|---|---|
|`-guide:18–52,307–334,494以降`|`beatQuestTutorialCache,beatQuestTutorialSaved,beatQuestGuideCache,BEAT_QUEST_GUIDE_HOLD,BEAT_QUEST_PLAY_GATE.cur`|RAMの既読・案内停止/固定・演奏待ちを切る。既読は空のSet、cacheはnull。読取完了後に旧値を代入しない。`beatQuestGuideRestart` は2回awaitがある。通常の `beatQuestPlayGateEnd(true)` は既読を書いて「演奏開始」をresolveするため**取消に流用しない**。開始側 `30-rhythm-play:4048` も保護する。購読 `subs` 自体は共有。|
|`-guide:494,752以降`|`BQ_PRACTICE.flow,owner,visited,lastPage,active,unlockedTrain,statusOffered,available,fresh,workshopAvailable,workshopFresh,workshopOffered`|個別。flow内の対象member/uid・確認前の数/技・消費量・結果も一緒に捨てる。表示のeffectが所有するinterval・click(listener capture)・storyイベント・遅延move・scrollを旧世代で停止。別番号に `did-/later-` を付けない。|
|`-arm-gift:44,59,69,80`|`beatQuestArmGiftFresh,beatQuestSceneSeen,BEAT_QUEST_GIFT_WEAR.on,beatQuestRunGoBusy`|贈呈済み表示Set/場面Set/装備窓と戦闘続行を初期化。旧の贈呈完了やfinallyで新番号に武器を渡さない。窓をfalseで閉じるだけだと呼び元が自動贈呈に進むので世代ガード。|
|`-starter:105,267,395`|`BEAT_QUEST_STARTER_ASK(cb,err), OPENING_ASK(cb), LOOK_ASK(cur)`|旧相棒決定/映像終了/改名・色選びのcallbackを呼ばず破棄。各 `ls` は購読解除と再購読を1対1で行い重ねない。第0章各段の既読writeも発生元の世代に限る。|
|`-trial-bye:5,36`|`BEAT_QUEST_TRIAL_BYE.v,BEAT_QUEST_GEAR_VIEW.v`|旧の体験版終了窓／合体一覧から装備へ入る行き先を初期化。|
|`-auto-ui:17,91`／`-rush-ui:6–7,35,157–158`|`BEAT_QUEST_AUTO.{loop,boss},RUSH_DONE.{seed,out},RUSH_LAST.v,RUSH_VIEW.{on,reset}`|個別。終了済み乱数・配布結果・演奏途中の関数を消す。`RUSH_GO.open` は親Appの配線、`RUSH_GO.settle,RUSH_ENTRY.begin` は読込時に1回だけ入る機能。後者をnullにすると切替後ラッシュが使えない。|
|`-battle:29,474–501,540,978,1817,1830`|`BEAT_QUEST_PALE.{now,seed},CARRY.{audio,timer},SCENE_SEEN.{key,lead,attack,onEnd},TURN_LIVE.{q,unit,dealt,n,w,logAt,on,reset,playing,back},BOSS_SEEN.key,GAUGE_SEEN`|古い敵・チーム数字・表示済みの印を消す。音は実体のstopも（30秒タイマーと短いfade完了は旧実体のみに作用）。`CARRY.count` は診断値、`PALE.src/story` と `WARM.done` は共有。|
|`-charge:5 / -ex-ui:97 / -foe-look:155,187 / -force-ui:4 / -loot:6 / -lvup:199 / -vanish:67`|`BEAT_QUEST_CHARGE_SEEN.key,EX_SEEN,BRACE_SE.key,FOE_MET,FORCE_SHOW.{key,hush},LOOT_DONE.key,LVUP_SEEN.id,beatQuestFoeHitView`|番号をまたぐと同じseed/IDもあり得る。技・敵登場・回復前の数・戦利品・Lv表示の印を初期化。定数とSEファイル名は共有。|
|`-cut:6,83–103,125–190`|`BEAT_QUEST_CUT.on/hold`（cloneしたDOM・timer・手動skip・step・swap）|旧コピーのhold.off、旧場面のRAF/timer/SEのみ止める。早送りだけでは `once(swap)` やcatchが旧の更新を実行する。finallyで新しいonをnullにもしない。 `beatQuestEncounterArt` はsrc照合済み画像だけ。|
|`-bout:98,239–245 / -fx:35–87`|`BEAT_QUEST_BOUT_MATES.{list,base},BAKE_HOLD.{p,ok},BOUT.L,FX_STAGE.G.{S,root,box,key,seq,waited},FX_TRIAL.T.{pick,loop,rows,shot}`|旧座席・手・技・WebGL/React別rootを解放（leave/free/dead）。BAKE_HOLDはoffで待ちを解き、旧処理は新世代を触らない。FX試験の再生指示(loop)は個別、匿名の計測rows・比較設定は共有可。|
|`-song-pick:14,60–106 / -fx-se:21,42`|`BEAT_QUEST_DRAW.{key,used,last,lastAt,next,spare,early}; BEAT_QUEST_SE_LINE.{list,then,busy}`|旧選曲/先読み再試行・音・旧完了通知を解放。`SongQuit` に加えてlast/lastAtも初期化。旧の予約はオブジェクト同一性＋世代で無効化。SE列のbusyは実行中の件数。未完のpromiseが後で減算するため0へ書き直さず完了させる。 `SE_TAME` はファイル→保持方針のキャッシュ。|
|`39-beat-quest:441–447 / -story-sound:84–108`|`beatQuestBgmSceneNow,beatQuestStoryGap,beatQuestMapSpot,beatQuestLookSong,beatQuestChoosing,beatQuestViewScene`|旧の場所/選曲/無音演出/選択中を外し、新画面から1経路で決め直す。`beatQuestBgmListeners` は購読の器。旧音源はstop、新音源は二重に始めない。|

## 4. 共用の控え・機能配線（消してはいけないものを含む）

|所在・識別子|分類の根拠|
|---|---|
|`-aura/-aura-more: BEAT_QUEST_AURA_ART,beatQuestAuraTexOn,BEAT_QUEST_AURA_SHIELD.im,beatQuestAuraKit,BEAT_QUEST_AURA_WORDS/KINDS/TONES,BEAT_QUEST_FX_LEN.pick`|共通絵・登録済み描画関数・テクスチャ・計算式。実行中のアクターそのものは保持しない。|
|`-bout:41–62,162,173,356`: `BEAT_QUEST_FOE_OWN,BOUT_MARU,FOE_NUM,BOUT_GEO,POWER_PICS,POWER_JOBS,RUN_JOBS,beatQuestRunJob`|原画・種族・色・持っている武器から焼く素材／幾何の控えは共通。**走り姿の絵だけ例外**：過去と現在のjobの姿勢名だけのaliasがPOWER_PICSにもある。切替で現在のjobを外し旧姿勢aliasを無効化、旧の作成完了は `beatQuestRunJob===J` の時だけ採用。入力が一致する前計算キャッシュは再利用可。|
|`-combo-*` の `beatQuestFloatForms, BEAT_QUEST_POWER_SHARDS, RIG_MIA` 等のポーズ／表・`-ex-show:69 beatQuestExArt.box, -ex-ui:83 beatQuestExZap.made`|描画用の定義・画像キャッシュ（種族/色/素材キー）。合体各場面の `X.turned,X.rigPick,A.fx.logos` は各stageが所有する一時Mapで、グローバル状態ではない。stageをfree/unmountして解放。|
|`-foe-look:5,28,88 BEAT_QUEST_FOE_STAGE/FOE_RIG/FOE_GL; -cut:96 beatQuestEncounterArt; -tiger-side:29 beatQuestTigerSide`|共通の関節/描画定義、最後に読み込んだ**srcで照合**する原画。描画関数内のg/C/SC/AL/RIMは描画ごとに渡す面/色。DOMやWebGLの可変インスタンスは各使用側effectで捨てる。|
|`-turn:884,917,1006 beatQuestStoryFoeOriginals, beatQuestFlorielSelfCache, BEAT_QUEST_OWN_TECH_IDS; -weapon:278 BEAT_QUEST_WEAPON_RANKS; -force:31 beatQuestForceNeed; -hit-se:40 BEAT_QUEST_HIT_ROWS`|種族/データ定義から再現できる技一覧・威力と経験計算・効果音対応表。現在の能力・経験を格納する場所ではない。|
|`-story-sound:39 BEAT_QUEST_CUE_KEEP; -volume:21 BEAT_QUEST_VOLUME(now,loaded,touched,timer,subs), beatQuestVolumeGame; -auto-ui:7 BEAT_QUEST_PLAY.{fx,raw}; -predict-ui:36 BEAT_QUEST_USUAL.v; -wield:130 BEAT_QUEST_WIELD_SEE.{v,raw,subs}; 39-beat-quest:26 BEAT_QUEST_TRY.{at,on}`|音名配列の同一性、全データ共通音量・表示・成績の目安/デバッグ状態。端末共通の未反映設定を消さない。volumeの遅延保存は既存の共有キーのみ、本体の切替が遮る場合は待つ。|
|`-guide:293 beatQuestRhythmPlayed`|モンヒロビート全体の自己ベストの有無。ビークエ番号の個別チュートリアル既読とは別、保持可。|
|`-auto-ui:278 RUSH_ENTRY.begin; -rush-ui:157 RUSH_GO.settle; -trip:27 BEAT_QUEST_TRIP.give/song; -battle:500 WARM.done`|全体へ接続する一度限りの機能／部品の共通準備。枠をnullにしたままにしない。他データへ報酬を与えないように操作の呼び元を世代で制限。|
|`80-screen-rhythm-quest:2143,3080–3082,3213 beatQuestRoadArt,beatQuestArtCache,beatQuestArtDone,beatQuestArtQueue,beatQuestBeforeColorsJob`|URL/色などの入力キーから再現可能な絵。BeforeColorsは**別モードの共有** `mh_masu_mons` 由来の30秒キャッシュ。色だけ共通で、旧メンバーを格納するReact参照を共通と扱わない。|
|`14-audio / 30-rhythm-play / 60-app`|WebAudioエンジン・音量・音源素材・公開設定は共有。旧演奏インスタンス、環境音レイヤー、声、フェード、行ごとのSE予約、BGMの経路は停止/無効化。ゲーム全体を再マウントして別モードの書込みを誘発する方法は避ける。|

## 5. リリース前の確認境界

- 実装前の119本の `39-beat-quest*.jsx` と `39-beat-gear-common / 80-screen-rhythm-quest* / 80-screen-rhythm-dungeon` を元のGit blob単位で照合。全119本をJSXの宣言/更新/コールに分解し、可変オブジェクト、即時関数に閉じた値、React外の購読・timer、資源キャッシュを追跡した。上表で列挙していない場面定義・技/台詞/姿勢/価格等の固定表、計算時だけのSet/Map、useRef/useStateローカルは永続化しない。**Reactのkey更新だけで上記のモジュール値は消えない。**
- 範囲外の進行中#11319（この基準版には未混入）：`BQ_PRACTICE.tripAction/tripFresh/tripAvailable` を含めて捨てる。回想/週ボスを確定する `tripAction.checking/left/slot`・不在回数と遅延処理について旧番号一致だけでなく世代/同じactionオブジェクトを再照合。`did-lap/did-weekly` 等を新番号に書かない。別PR統合時に専用ケースで再点検。
- 監査対象となる復帰経路：通常1→2→3→1、2を開いて1を管理/削除、共有袋への書込み中、旧世代の案内・贈呈・回想・ランキング・演奏復帰の完了、同一種/同一seed、破損と10秒超、20回同画面、別窓選択→番号が戻る、復元された個別perkと共有袋。**本表だけを根拠に動画・実動合格とはしない。**

### 補足：名前だけでは個別とまぎらわしい定義
- `-wield:150,172,202 BEAT_QUEST_WIELD.imgs/stills` は武器の絵URL（最大12本）、種族＋武器＋前後＋対象の元絵（最大8組）の控え。別データの装備UIDや持ち物数を返さない。読み終わりの絵は元キーだけへ保存する。`BEAT_QUEST_HOLD` は武器部品の原型。個別に作る `H.L` や手足姿勢は場面の持ち主が破棄。`GRIP{,_KIDS,_MOUTHS,_FORMS,_MOVES}/WIELD_{KIDS,ARMS,MOVES}` は全番号同じ取付図。
- `BQ_SHOT` の hill/bell/fest は時刻を引数で受ける演出関数。 `BQG_CODEX` は装備定義から作る見本の表で、どの装備を持っているかの台帳ではない。 `BEAT_QUEST_MARU_CAP` は輪郭座標、`BEAT_QUEST_EX_AT` は人数別の隊列、`BEAT_QUEST_BRACE_STAMP` は動作コマ、`BEAT_QUEST_FOE_FX.mode` は共用設定への窓口。 `BEAT_QUEST_WAVE_LINE, BEAT_QUEST_MINION_SONGS, BEAT_QUEST_RUN_LEGS, BQB_INK, BEAT_QUEST_RESET_ROWS, BEAT_QUEST_D13_DRESS, BEAT_QUEST_D16_PAINT, BEAT_QUEST_STORY_DIM_BG, BEAT_QUEST_EL_ART, BEAT_QUEST_POWER_USE, beatQuestCutDraw` はどれも固定の表示・索引定義。
- 名簿用 `beatQuestTavernStorage` はread/writeのアダプタ（個別キャッシュ自体は無い）。保存される名簿・tavern_txは個別。rootの非メンバー画面で使う箱、セーフエリアの測定やロード済み共通素材はデータと無関係。

## 最終候補 71e5bac936bfc88e16682b8f88450a09c8a14253 の独立監査

- 下記の実関数試験は候補 f9ade0e75293 のGit blob一致を確認して実施。最終候補との差分は 80-screen-rhythm-quest.jsx の beatQuestRankRetryOnce 先頭の条件1行とコメントだけで、下記実関数・保存名・計算式には変更がないことを差分で照合した。実機試験・映像の代わりにはしない。
- 元の版と候補との比較：個別18・共有16の全34個×番号3、すべて従来の保存名のまま。個別は3種類の名前、共有は1種類。通常のクリアは保存済みの値を書き換えず、旧ガイド待ち（falseで解除）・装備表示・チュートリアル・戦闘の効果を解放し、共有の元絵・音読込の進行・ボス連戦の共通窓口は保持。
- 途中切替を注入：連戦開始の前の応答は遅れていても新画面を開かない。古い効果音の再生希望はfalse。戦闘開始時に遅い技/武器の読み込みを2つ完了させると、通常はポーズ2件と音1件の準備を行い、切替後は0件・0件。
- 既に1回送信した戦績の通信と保存に別々の遅延を設けた。元のデータの送信済み値90→200まで確定した後でのみ切替完了。他方の送信済み値20は不変、切替中の新規送信も0。
- 最終候補の追加条件：切替作業中でまだ入室できない時には、beatQuestRankRetryOnce が起動一度の再送機会を消費する前に戻る。これにより、旧世代の通信禁止と従来の起動一回再送の両立を図る。新しい通信・リセット・保存項目は増えていない。これは差分監査であり、当該追加条件を動かす新規試験はここでは行っていない。

## ファイル索引（全119本）

対象の全ファイル名を下に記録。表に載せた可変の所有者だけでなく、見落としやすい固定オブジェクト/IIFEも識別子・行番号で再照合できるようにした。括弧に挙げたものが必ず個別という意味ではない。所有・対応は本文が正本。

- `-arm-can`：定義、関数内・描画インスタンス・React effectのみ。
- `-arm-gift`：`beatQuestArmGiftFresh:44`, `beatQuestSceneSeen:59`, `BEAT_QUEST_GIFT_WEAR:69`, `beatQuestRunGoBusy:80`
- `-arm-insc-ui`：定義、関数内・描画インスタンス・React effectのみ。
- `-arm-insc`：定義、関数内・描画インスタンス・React effectのみ。
- `-arm-moves`：定義、関数内・描画インスタンス・React effectのみ。
- `-arm-ui`：定義、関数内・描画インスタンス・React effectのみ。
- `-arm`：定義、関数内・描画インスタンス・React effectのみ。
- `-aura-more`：定義、関数内・描画インスタンス・React effectのみ。
- `-aura`：`BEAT_QUEST_AURA_ART:9`, `beatQuestAuraTexOn:10`, `BEAT_QUEST_AURA_SHIELD:12`, `BEAT_QUEST_AURA_WORDS:62`, `BEAT_QUEST_FX_LEN:70`, `beatQuestAuraKit:73`, `BEAT_QUEST_AURA_TONES:102`, `BEAT_QUEST_AURA_KINDS:106`
- `-auto-ui`：`BEAT_QUEST_PLAY:7`, `BEAT_QUEST_AUTO:17`, `BEAT_QUEST_RUSH_DONE:91`, `BEAT_QUEST_RUSH_ENTRY:278`
- `-auto`：定義、関数内・描画インスタンス・React effectのみ。
- `-battle`：`BEAT_QUEST_STORY_DIM_BG:25`, `BEAT_QUEST_PALE:29`, `BEAT_QUEST_CARRY:474`, `BEAT_QUEST_WARM:500`, `BEAT_QUEST_SCENE_SEEN:540`, `BEAT_QUEST_EL_ART:843`, `BEAT_QUEST_TURN_LIVE:978`, `BEAT_QUEST_BOSS_SEEN:1817`, `BEAT_QUEST_GAUGE_SEEN:1830`, `BQB_INK:2216`
- `-bout`：`BEAT_QUEST_FOE_OWN:41`, `BEAT_QUEST_POWER_PICS:45`, `BEAT_QUEST_POWER_JOBS:45`, `beatQuestRunJob:58`, `BEAT_QUEST_RUN_JOBS:58`, `BEAT_QUEST_POWER_USE:66`, `BEAT_QUEST_BOUT_MATES:98`, `BEAT_QUEST_BOUT_MARU:162`, `BEAT_QUEST_BOUT_GEO:173`, `BEAT_QUEST_BAKE_HOLD:239`, `BEAT_QUEST_BOUT:240`, `BEAT_QUEST_FOE_NUM:356`
- `-charge`：`BEAT_QUEST_CHARGE_SEEN:5`
- `-combo-cuts`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-fx`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-intro`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-lines`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-power-beam`：`BEAT_QUEST_POWER_SHARDS:8`
- `-combo-power`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-r-mia-dreamy`：`BEAT_QUEST_RIG_MIA:7`
- `-combo-r-suezo`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-cream`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-float`：`beatQuestFloatForms:7`
- `-combo-rig-ghost`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-golem`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-ham`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-hamx`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-mel-whip`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-run`：`BEAT_QUEST_RUN_LEGS:25`
- `-combo-rig-spooky`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-rig-yggdrasil`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d01`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d02`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d03`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d04`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d05`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d06`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d07`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d08`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d09`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d10`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d13`：`BEAT_QUEST_D13_DRESS:11`
- `-combo-s-d15`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d16`：`BEAT_QUEST_D16_PAINT:9`
- `-combo-s-d17`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-d34`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-t01`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-t09`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-s-t15`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-scene`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-stage`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo-turn`：定義、関数内・描画インスタンス・React effectのみ。
- `-combo`：定義、関数内・描画インスタンス・React effectのみ。
- `-cut`：`BEAT_QUEST_CUT:6`, `beatQuestCutDraw:64`, `beatQuestEncounterArt:96`
- `-ex-show`：`beatQuestExArt:69`
- `-ex-ui`：`beatQuestExZap:83`, `BEAT_QUEST_EX_SEEN:97`, `BEAT_QUEST_EX_AT:129`
- `-ex`：定義、関数内・描画インスタンス・React effectのみ。
- `-fall`：定義、関数内・描画インスタンス・React effectのみ。
- `-farm-ui`：定義、関数内・描画インスタンス・React effectのみ。
- `-farm`：定義、関数内・描画インスタンス・React effectのみ。
- `-field`：定義、関数内・描画インスタンス・React effectのみ。
- `-fit`：定義、関数内・描画インスタンス・React effectのみ。
- `-foe-look`：`BEAT_QUEST_FOE_STAGE:5`, `BEAT_QUEST_FOE_RIG:28`, `BEAT_QUEST_FOE_GL:88`, `BEAT_QUEST_BRACE_STAMP:153`, `BEAT_QUEST_BRACE_SE:155`, `BEAT_QUEST_FOE_MET:187`, `BEAT_QUEST_FOE_FX:190`
- `-foe-set`：定義、関数内・描画インスタンス・React effectのみ。
- `-force-ui`：`BEAT_QUEST_FORCE_SHOW:4`
- `-force`：`beatQuestForceNeed:31`
- `-fx-board`：定義、関数内・描画インスタンス・React effectのみ。
- `-fx-se`：`BEAT_QUEST_SE_TAME:21`, `BEAT_QUEST_SE_LINE:42`
- `-fx`：`BEAT_QUEST_FX_STAGE:35`, `BEAT_QUEST_FX_TRIAL:73`
- `-gear-board`：定義、関数内・描画インスタンス・React effectのみ。
- `-gear-craft-ui`：定義、関数内・描画インスタンス・React effectのみ。
- `-gear-craft`：定義、関数内・描画インスタンス・React effectのみ。
- `-gear-ui`：`BQG_CODEX:893`
- `-great-guard`：定義、関数内・描画インスタンス・React effectのみ。
- `-grow-ui`：定義、関数内・描画インスタンス・React effectのみ。
- `-guide`：`beatQuestTutorialCache:18`, `beatQuestTutorialSaved:19`, `beatQuestGuideCache:33`, `BEAT_QUEST_GUIDE_HOLD:52`, `beatQuestRhythmPlayed:293`, `BEAT_QUEST_PLAY_GATE:307`, `BQ_PRACTICE:494`
- `-hit-se`：`BEAT_QUEST_HIT_ROWS:40`
- `-howto`：定義、関数内・描画インスタンス・React effectのみ。
- `-item-ui`：定義、関数内・描画インスタンス・React effectのみ。
- `-kit`：定義、関数内・描画インスタンス・React effectのみ。
- `-lab`：定義、関数内・描画インスタンス・React effectのみ。
- `-life-plate`：定義、関数内・描画インスタンス・React effectのみ。
- `-loot`：`BEAT_QUEST_LOOT_DONE:6`
- `-lvup`：`BEAT_QUEST_LVUP_SEEN:199`
- `-maru`：`BEAT_QUEST_MARU_CAP:40`
- `-perk-ui`：定義、関数内・描画インスタンス・React effectのみ。
- `-power-sheets`：`BEAT_QUEST_POWER_SHEETS:3`
- `-predict-ui`：`BEAT_QUEST_USUAL:36`
- `-resume`：`BEAT_QUEST_RESUME:36`, `BEAT_QUEST_RESUME_ASK:114`
- `-rush-result`：定義、関数内・描画インスタンス・React effectのみ。
- `-rush-ui`：`BEAT_QUEST_RUSH_GO:6`, `BEAT_QUEST_RUSH_LAST:7`, `BEAT_QUEST_RUSH_VIEW:35`
- `-rush`：定義、関数内・描画インスタンス・React effectのみ。
- `-slots-worn`：定義、関数内・描画インスタンス・React effectのみ。
- `-slots`：`BEAT_QUEST_SLOT_PRIVATE:9`, `BEAT_QUEST_SLOT_SHARED:13`, `beatQuestSlotOld:43`, `beatQuestSlotToday:229`
- `-song-beats`：定義、関数内・描画インスタンス・React effectのみ。
- `-song-chart`：定義、関数内・描画インスタンス・React effectのみ。
- `-song-pick`：`BEAT_QUEST_DRAW:14`
- `-starter`：`BEAT_QUEST_STARTER_ASK:105`, `BEAT_QUEST_OPENING_ASK:267`, `BEAT_QUEST_LOOK_ASK:395`
- `-status`：定義、関数内・描画インスタンス・React effectのみ。
- `-story-act`：定義、関数内・描画インスタンス・React effectのみ。
- `-story-big`：定義、関数内・描画インスタンス・React effectのみ。
- `-story-sound`：`BEAT_QUEST_CUE_KEEP:39`, `beatQuestMapSpot:84`, `beatQuestLookSong:91`, `beatQuestChoosing:104`, `beatQuestViewScene:108`
- `-story-stand`：定義、関数内・描画インスタンス・React effectのみ。
- `-talent`：定義、関数内・描画インスタンス・React effectのみ。
- `-tiger-side`：`beatQuestTigerSide:29`
- `-title`：`BQ_SHOT:137`
- `-trial-bye`：`BEAT_QUEST_TRIAL_BYE:5`, `BEAT_QUEST_GEAR_VIEW:36`
- `-trip`：`BEAT_QUEST_TRIP:27`
- `-turn`：`BEAT_QUEST_MINION_SONGS:109`, `beatQuestStoryFoeOriginals:884`, `beatQuestFlorielSelfCache:917`, `BEAT_QUEST_OWN_TECH_IDS:1006`
- `-unique`：定義、関数内・描画インスタンス・React effectのみ。
- `-vanish`：`beatQuestFoeHitView:67`
- `-volume`：`BEAT_QUEST_VOLUME:21`, `beatQuestVolumeGame:37`
- `-wave-kit`：`BEAT_QUEST_WAVE_LINE:4`
- `-weapon`：`BEAT_QUEST_WEAPON_RANKS:278`
- `-wield-grip`：`BEAT_QUEST_GRIP_KIDS:5`, `BEAT_QUEST_GRIP_MOUTHS:43`, `BEAT_QUEST_GRIP_FORMS:170`, `BEAT_QUEST_GRIP_MOVES:218`, `BEAT_QUEST_GRIP:274`
- `-wield-hold`：`BEAT_QUEST_HOLD:17`
- `-wield`：`BEAT_QUEST_WIELD_KIDS:36`, `BEAT_QUEST_WIELD_ARMS:89`, `BEAT_QUEST_WIELD_MOVES:116`, `BEAT_QUEST_WIELD_SEE:130`, `BEAT_QUEST_WIELD:150`
- `（本体）`：`BEAT_QUEST_TRY:26`, `beatQuestBgmSceneNow:441`, `beatQuestBgmListeners:442`, `beatQuestStoryGap:447`
