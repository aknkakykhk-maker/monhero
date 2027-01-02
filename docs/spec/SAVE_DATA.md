# セーブデータ設計書

## 1. 保存層

`storeGet` / `storeSet` が保存の唯一の共通入口である。優先順位は次のとおり。

1. `window.storage` があれば JSON 文字列で読み書きする。
2. なければブラウザ `localStorage` を使う。
3. どちらも使えなければ `_memStore` に保存する。この場合は再読み込みで消える。

全呼び出しは `shared=false` である。共有ストレージ利用は現行コードにない。

**書き込みの成否は `storeSet` の戻り値と `getStorageHealth()` で分かる**（2026-09-21）。それまでは失敗を握りつぶすうえ、失敗しても `_memStore` へは書いていたため、保存できなくなっても同じセッション中は読み戻せて画面は正常に見え、落ちて読み込み直した瞬間に最後に書けた時点まで全キーが一斉に戻っていた。実測では保存データ1,678,420文字のうち86%が `mh_ranking_cache` で、`localStorage` の上限（iPhoneのSafariでおよそ5MB。1文字2バイトで数える）へ迫っていた。上限に達すると `hasLocalStorage()` のためし書きが落ち、**どのキーの保存も素通りする**。

- `getStorageHealth()` … 連続失敗数・最後のエラー名・失敗したキー・最後に書けた時刻・書けた最大の長さ
- `probeStorageWritable()` … 「次の1件（最大64KB）が入るか」を書いて消して試す
- `storageUsageReport()` … `mh_` で始まるキーごとの大きさと合計
- 画面側は30秒ごとに見回り、失敗していれば知らせを出し、クイックの∞周回は `stopAllAuto('storage')` で止める。報酬を配り終えたあとに判定するので、**止まった時点までのぶんは端末に入っている**

### 積もり続けるデータの上限（2026-09-21）

| データ | 上限 | 備考 |
| --- | --- | --- |
| `mh_ranking_cache` | 難易度は直近6つまで。行の `party[].detail` は保存しない | 画面が使う控え（`rankingCacheRef`）は `detail` を持ったまま。**保存する形だけ**削る。詳細は開けば取り直せる |
| `mh_gifts` の受け取り済み | 新しい50件まで（`pruneGiftHistory`） | `loginBonus` と `compensation` は消さない（一度きりの付け替え `mistakenLoginPoints` が受け取り済みを数えるため） |

どちらも起動時に一度だけ整理し、設定の「データバックアップ」からも手で整理できる。育成データ（`mh_masu_mons`・`mh_gold`・`mh_breeder_xp`・`mh_owned_items`）には触れない。実データでの効果は 3.20MB → 0.59MB。検査は `tools/boot/storage-quota-guard-check.js`。

## 2. キー一覧

| キー | 値・既定値 | 用途 |
| --- | --- | --- |
| `mh_se_volume` | number / `1` | SE音量0～100 |
| `mh_bgm_volume` | number / `1` | BGM音量0～100 |
| `mh_volume_curve_migrated_v1` | boolean / `false` | 音量の目盛りを新しい曲線(効果音 3乗・BGM 4乗・2026-11-30)へ一度だけ置き換えた印。`true` なら置き換えない |
| `mh_volume_curve_prev_v1` | object / `null` | 置き換える前の `mh_se_volume`・`mh_bgm_volume` の控え `{ v:1, se, bgm }`(元に戻すとき用。前からあれば上書きしない) |
| `mh_bgm_arrangement` | object / 既定の組み合わせ | 場面ごとに選んだBGMのtrack ID。読み込み時に正規化し、知らない項目・不正なIDは既定値で補う |
| `mh_title_art` | string / `'auto'` | タイトル画像アレンジ。`'auto'`(おまかせ)・`'newyear'`・`'xmas'`・`'halloween'`・`'classic'`。無い・知らない値は `'auto'`。起動時の先読み(index.html)もこのキーを読む |
| `mh_home_art` | string / `'auto'` | ホーム画面アレンジ。値は `mh_title_art` と同じ |
| `mh_home_assistant_comment_v1` | boolean / `true` | HOMEの助手コメント(吹き出しと「💬 おしゃべり」ボタン)の入/切。無い・壊れているときは「入」(今の見た目が既定) |
| `mh_screen_theme_v1` | object / 全部 `'auto'` | 画面テーマ。`{ menu, market, temple, battle, rhythm }` に `'auto'`/`'halloween'`/`'classic'`。`normalizeScreenTheme` で知らない項目・不正な値は `'auto'` に補う(docs/spec/SCREEN_THEME.md) |
| `mh_time_of_day_v1` | object / `{ mood:'on', clock:'on', format:'24h' }` | 時間帯で変わる雰囲気、いまの時刻の札の入/切、時刻の表示形式(2026-11-07・2026-11-09・44-time-of-day.jsx)。`{ mood:'on'|'off', clock:'on'|'off', format:'24h'|'12h' }`。`format:'12h'` は `AM 9:05` / `PM 6:32` の形。読みは `normalizeTimeOfDaySettings` を通し、無い・壊れている・旧データは従来どおり mood/clock='on'・format='24h' に補う。見た目だけで、ほかの値には関わらない |
| `mh_crash_watch_v1` | object / `null` | 落ちたときの記録(24-crash-watch.jsx・2026-12-07)の「いまの様子」1つ `{ v:1, open, screen, mode, since, beat, mem }`(2026-12-14 から心拍 `hb:{ f, i, g, lt, ln, v, n }` を足し、前に出ている間は2秒ごとに上書き)。前に出ている間は15秒ごとに上書きし、裏へ回る・閉じると `open:false`。起動時に `open:true` のまま(beat が6時間以内)なら前回は落ちたと見て `mh_crash_log_v1` へ足す。壊れた値は `null` 扱い。既存のキーには書かない・通信しない |
| `mh_crash_hb_v1` | IndexedDB(データベースの名前・表 `hb` の1件 `k`)/ 無し | 途切れ方を見分ける心拍(24-crash-watch.jsx・2026-12-14 r1210-002 追記14)。裏の作業(Worker)が3秒ごとに `{ w: 自分の時刻, m: 主の処理の最後の心拍 }` を上書きする。次の起動で落ちた記録があれば、足あとの最後に `wk<w−m の秒>` を足してから読み直す。localStorage ではない。演奏画面に入ってから8秒の間は項目 `s`(握っている物の合計MB・手放した WebGL の数・書けた時刻の並び・2026-12-22。後ろに空白で区切って、最初の画面を描く直前 `p`・光の描画を作った `g`・描き終えた次のコマ `r` の秒・2026-12-24)も入り、次の起動で `st …` として足す(無い古い値もそのまま読める)。ゲームの数字・名前は入れない。無い・壊れていれば `wk?` |
| `mh_crash_log_v1` | array / `[]` | 落ちた記録の一覧(新しい順・最大5件) `{ at, screen, mode, playedSec, mem, device, seen }`。HOME で `seen:false` の物を一度だけ知らせ、閉じると `seen:true`(記録は残す)。読み込みは `crashLogNormalize` で型を確かめ、配列でなければ `[]` |
| `mh_battle_perf_v1` | boolean / false | バトルの性能計測のON/OFF(デバッグ限定)。`BATTLE_PERF` が持つ |
| `mh_debug_battle_card_art_v1` | `'1'` / 未設定 | 行動カードの絵(試作)を出す切り替え(デバッグ限定・2026-10-15)。`BATTLE_CARD_ART_DEBUG` が持つ。公開の印 `battleCardArt` が真なら、未設定でも絵を出す |
| `mh_battle_card_look_v1` | `'art'` / `'classic'` / 未設定 | 行動カードの見た目(設定 → バトル設定。2026-10-16)。`'classic'` で前のカード、それ以外・未設定・壊れた値は新しいカードの絵(既定)。`BATTLE_CARD_LOOK`(71-screen-battle.jsx)が `normalizeBattleCardLook` を通して読む |
| `mh_battle_num_style_v1` | `'short'` / `'full'` / 未設定 | ダメージの表示(設定 → バトル設定・戦いの中の歯車。2026-12-26 r1223-998)。`'full'` で区切りつきの全部の桁、それ以外・未設定・壊れた値は「短く」(既定)。`BATTLE_NUM_STYLE`(41-screen-ui.jsx)が読み書きする。見せる字だけに効く |
| `mh_asset_prefetch_v1` | object / `{ enabled:true, enabledChosen:false, auto:true, songs:[] }` | 事前ダウンロード(曲・画像を端末にためておく)の入/切・自動ダウンロード・最近選んだ曲(最大12)。`normalizeAssetCacheSettings` で壊れた値は既定に戻す。**`enabled` は `enabledChosen:true`(本人が入/切を押した)のときだけ読む**。既定が切だった 2026-10-11 の約20分に、曲を選んだだけで `enabled:false` が書かれた端末があるため(読み方だけで、保存値は書き換えない)。ためた中身は localStorage ではなく Cache Storage(`mh-assets-v1`)にあり、切にすると消す(docs/spec/ASSET_PREFETCH.md) |
| `mh_breeder_name` | string / `名無しのブリーダー` | 表示名（保存時最大10文字） |
| `mh_breeder_icon` | string or null | 種IDまたは購入アイコンID |
| `mh_breeder_xp` | number / `0` | 累計ブリーダーXP |
| `mh_gold` | number / `0` | ゴールド（UI上のダイヤ表記を含む） |
| `mh_breeder_points` | number / `0` | 未使用マーケットポイント |
| `mh_breeder_points_granted` | number or null | 累計付与済み相当数 |
| `mh_breeder_id_v1` | string or null | 端末ごとに1回だけ作るブリーダーID。全国ランキングで同名の別人を見分けるために送る(名前を変えても変わらない。`docs/spec/RHYTHM_RANKING.md` §4) |
| `mh_assistant_chat_log_v1` | object | 助手とおしゃべりの会話。`{ [助手id]: [{ role:'user'\|'assistant', text, e? }] }`、助手ごとに最後の60件。端末にだけ置き、サーバーには残さない(`docs/spec/ASSISTANT_CHAT.md`) |
| `mh_assistant_chat_memo_v1` | object | 助手とおしゃべりの思い出メモ(前の形)。`{ [助手id]: 120字までの文 }`。2026-10-14 からは**読むだけ**で書かない。新しいキーに無い助手のぶんは「前に話した話題」として引き継ぐ |
| `mh_assistant_chat_memo_v2` | object | 助手とおしゃべりの思い出メモ(2026-10-14〜)。`{ [助手id]: { likes, goals, events, topics, summary, secret } }`(各100字・summary 160字まで)。次の会話で中継役へ渡す。secret(ないしょの話)は 2026-11-07 に足した欄で、ほかの助手には渡さない。無い人は空として読む |
| `mh_assistant_chat_last_v1` | object | 助手ごとに最後におしゃべりの返事が来た日(2026-11-07)。`{ [助手id]: 'YYYY-MM-DD' }`。30日以内に話した助手の思い出メモだけを、ほかの助手とのおしゃべりで共有する |
| `mh_assistant_peer_bond_v1` | object | 助手どうしの仲良し度(2026-11-07)。`{ "kiki-mua"(助手idの名前順): 点数 }`。Lv1〜10 は data/assistants.js の ASSISTANT_PEER_BOND_LEVELS |
| `mh_assistant_peer_bond_day_v1` | object | 助手どうしの仲良し度の、その日に上がった量(1日の上限を数える)。`{ day, got: { [ペア]: { story, switch, talk, choice, daily, streak, gift, token, play } } }`。日付が変われば数え直す |
| `mh_assistant_peer_talk_log_v1` | array | 最近見た助手どうしの掛け合い(30件まで)。`[{ id, at }]`。同じ掛け合いが続かないようにする |
| `mh_assistant_peer_talk_day_v1` | object | その日に流した掛け合いの数。`{ day, home, other }`(HOME は1日5回・ほかの画面は3回まで) |
| `mh_assistant_peer_special_seen_v1` | array | 仲良し度 Lv5 の「2人の特別なお話」を見たペア。`[ペア]`。プロフィールの関係図から見返せる |
| `mh_assistant_peer_talk_gen_v1` | object | API 版で作ったその日の助手どうしの掛け合い(2026-11-07)。`{ day, asked, talks: [{ id, pair, lines: [{ who, e, t }] }] }`。日付が変われば使わない。asked はその日に頼んだ回数(100回まで) |
| `mh_assistant_peer_daily_v1` | object | 助手どうしの「今日のペア」(2026-11-07)。`{ day, pair, seen, done, lastDay, streak }`。seen はその日に見たそのペアの掛け合いの数(3で達成)、streak は続けてログインした日数 |
| `mh_assistant_peer_choice_v1` | object | 助手どうしの掛け合いで選んだ返事。`{ [掛け合いid]: 0〜2 }` |
| `mh_assistant_peer_album_v1` | object | 助手どうしの思い出アルバム。`{ [ペア]: [見た掛け合いid] }`(台本だけ。API 版で作ったものは入れない) |
| `mh_assistant_peer_gift_v1` | object | その日に差し入れ・友情のしるしを渡したペア(2026-11-07)。`{ day, gift, token }`(どちらも全体で1日1回)。品物そのものは `mh_owned_items` の `peer_gift`・`peer_token` |
| `mh_assistant_peer_play_v1` | object | 遊びに連れていくペア。`{ pair }`(null でだれも連れていない) |
| `mh_assistant_peer_quarrel_v1` | object | 助手どうしのけんか→仲直り(2026-11-07)。`{ pending: { id, pair, at } \| null, done: [けんかid] }`。pending は言い合いを見て、まだ仲直りを見ていないもの(次に HOME を開いたとき仲直りが流れる)。done は見たけんか(同じけんかは2度出ない) |
| `mh_assistant_peer_home_wait_v1` | object[] / `[]` | HOME で印を押すまで待っている会話(2026-12-24)。`[{ talk(会話の中身), special, reaction, paid(「自動で進める」が入の時に、見る前に点を付けた印。ある時だけ) }]`。遊びのあとのひとこと1つ+会話6つまで。見終わるか、返事を選ぶと外れる。1日の回数・仲良し度は今までのキーのまま |
| `mh_assistant_peer_special2_seen_v1` | array | 仲良し度 Lv10 の「2人の特別なお話・その2」を見たペア。`[ペア]`。Lv5 の記録(`mh_assistant_peer_special_seen_v1`)とは別に持つ |
| `mh_assistant_market_perk_v1` | object / 無し | 助手がマーケットにいるときの「今日のおすすめ品1割引き」を使ったか(2026-11-11)。`{ day:'YYYY-MM-DD'(朝4時区切りの日), used:true }`。買えたときだけ書き、日が変われば古い日付は無視される。読むときは `normalizeAssistantMarketPerk` を通す(壊れていれば未使用)。既存のキーは触らない |
| `mh_assistant_life_ui_v2` | boolean / 無いときは新UI(2026-11-11 から。それまでは `false`) | 助手ライフの画面の切替(設定の「助手ライフの画面」)。`true` で新UI、`false` で前の画面。押したときだけ書く(例外: 下の移行の1回)・消さない。助手の進行・報酬・親密度には影響しない |
| `mh_assistant_life_ui_v2_default_v1` | `true` / 無いとき未移行 | 2026-11-14 の一度きりの移行の印。`mh_assistant_life_ui_v2` が `false` だった人を一度だけ新UIにし、そのあとは設定で選んだ「前の画面」を守る。消さない・変えない |
| `mh_assistant_life_guide_seen_v1` | boolean / `false` | 助手ライフ(新UI)で「初めて開いた人への1枚」を見たか(2026-11-11)。`true` になると1枚は出なくなり、見守る札の光も止まる。無い・壊れているときは「まだ見ていない」。ほかの保存は読まない・変えない |
| `mh_assistant_life_profile_seen_v1` | object / `normalizeAssistantLifeProfileSeen` | 助手紹介(2026-11-11)の NEW の印。`{ [助手id]: { n: 見た時点の数(分かった好み+聞ける台詞) } }`。いまの数がこれより多い助手に NEW を付ける。はじめて一覧を開いたときは、いまの数を控えるだけ。壊れた値・無い助手は控え直す |
| `mh_assistant_life_daily_v1` | object / `{day:'',heard:[],days:[],claims:0}` | 助手ライフ(新UI)の「時間帯のできごと」(2026-11-11)。`heard` はその日に聞いた時間帯、`days` は聞いた日(最大7・とびとびでよい)、`claims` は7日で🧺おやつバスケットを受け取った回数。7日たまり、持ち物へ足せたときだけ `days` を空にして `claims` を1足す(二重に渡さない)。無い・壊れているときは全部空。ほかの保存(`mh_owned_items` は道具1個を足すだけ)は消さない |
| `mh_assistant_life_goal_v1` | object / `{v:1,day:'',done:{watch,talk,give,play},streak:0,basket:0}` | 助手ライフの作り直し 段5(2026-11-21・docs/spec/ASSISTANT_LIFE.md §7-3)の今日の目標。`done` はその日に済ませた「見る・話す・贈る・誘う」、4つのうち3つで達成。`streak` は達成した日の数(7日でごほうび・とびとびでよい)、`basket` は7日のごほうびを受け取った回数。読むときは `normalizeAssistantLifeGoal` を通す(無い・壊れている → 空)。初めて読むときだけ `mh_assistant_life_daily_v1` から `days` の数と `claims` を写す(古いキーは読むだけ) |
| `mh_assistant_life_goal_migrated_v1` | boolean | 上の一度きりの写しを済ませた印。`true` なら二度と写さない |
| `mh_assistant_life_perks_v1` | `{ day, temple }` / `{ day:'', temple:'' }` | 助手ライフの施設の得「神殿」を、その日(朝4時区切り・`day`)にもう受け取ったか。`temple` は受け取った助手のid(空 = まだ)。日が変われば未受け取りに戻る。壊れた値は既定へ。ランキングに効かない(56-assistant-life-ux.jsx) |
| `mh_assistant_life_v1` | object | 助手たちの今(2026-11-07・公開の印 assistantLife)。いまの時間の様子 `{ salt(端末ごとの種), abs(時間の通し番号), slot, moods:{助手:気分}, groups:[{ids,doing,place}], solo:{助手:{doing,place,reason}}, lonely:[助手], recent:[{kind,abs,pair,ids}](最近のできごと 40件まで), nudges:{invite:[{id,abs}],introduce:[{pair,abs}]}(ブリーダーの声かけ) }`。壊れていたら空として読み直す 2026-11-11 移動12回: 項目 `v:2` を足した。`abs` は 日×12+j(j=0〜11・2時間ずつ)。`v` が 2 でない旧データ(abs=日×6+i)は読み込み時に一度だけ `abs`・`recent[].abs` を 日×12+(区切りの始まり÷2) へ読み替え、旧の `nudges` は捨てる。`v:2` を書いたあとは変換しない |
| `mh_assistant_life_play_v1` | object | 助手たちの今のにぎわい `{ day(朝4時区切り), points, counts:{rhythm,battle,card,chat,peer}, lastDay, streak }`。段(静か/ふつう/にぎやか/お祭り)で助手どうしの仲良くなり方と1日の上限が変わる。助手どうしの点 `mh_assistant_peer_bond_v1` は書き換えない(上がる量が変わるだけ) |
| `mh_assistant_peer_seen14_v1` | object | 助手たちの今で見た台本 `{ [台本の id]: 見た日(朝4時区切り) }`。見た台本は14日のあいだ出しにくくする(全部見ていたら前に見たものから)。14日より前の記録・壊れた値は読むときに捨てる(最大4000件)。公開の印 `assistantLife` が真のときだけ書く |
| `mh_assistant_life_item_intro_v1` | boolean | 2人にあげる道具(差し入れ・友情のしるし)を初めて持ったときの案内を出したか。true なら2度出さない。公開の印 `assistantLife` が真のときだけ書く |
| `mh_assistant_life_gift_day_v1` | object | 助手ライフで、その日に2人へ贈った道具(2026-11-08)。`{ day, used: { [kind]: ペア } }`。同じ道具は1日1回・合わせて1日3回を数える。🧺🤝 は前からの `mh_assistant_peer_gift_v1` にも書く |
| `mh_assistant_life_likes_v1` | object | 分かった助手の好み(2026-11-08)。`{ known: { [助手]: { [道具の key]: 'gift'(贈って分かった) \| 'told'(教えてくれた) } }, told: [{ who, key, day, lv }] }`。told は部屋のシートで見るまで残る知らせ(8件まで)。好みそのものは `ASSISTANT_LIFE_GIFT_LIKES` |
| `mh_assistant_life_masmon_v1` | object | 助手のマスモン(2026-11-08・#5082)。`{ v:1, seed(ブリーダーID か1回だけ作った乱数), made:{ [助手]: [{ slot:1〜5, monster, nick, lv, grow, why, colors:[色id か「色id@濃さ」か null], ai }] }, named(AI の名前を付けたか), noticed:{ [助手]: true }(名前を付け直した1行を出したか), welcomed:{ [助手]: { [モンスターid]: 'YYYY-MM-DD' } } }`。made は1人1回だけ作り、あとで表を直しても変えない。読み込みは normalizeAssistantMasmonSave(壊れた値・知らない助手は捨てる)。何も無い人は表の3体を出す 2026-11-08 引き直し(社長 Q1A): 項目 `draw:{ v:2, at, made:{ [助手]: [{ slot:1〜8, monster, nick, lv, grow, why, role(染め方), welcome(迎える仲良し度 Lv。1・3・5…15), colors, ai }] }, welcomed:{ [助手]:{ [モンスター]: 日付 } }, named, fav:{ [助手]: 好きな色の並び } }` と `dyes:{ [助手]: [{ v:2, d:2, why('season'\|'like'), at, season, fav, roles, slots:{ [slot]: 色の列 } }] }` を足した。画面は draw を先に読み、前の版の made・welcomed・named は書き換えずに残す。draw は助手ごとに1回だけ作る(あれば二度引かない・種はブリーダーID+draw-v2)。dyes は同じ季節・同じ好きな色の並びでは二度足さない。色は `custom:色相:彩度:明度@濃さ` も入る 2026-11-08 迎えるときに選ぶ(社長「迎えるときに決める」): 項目 `pick:{ [助手]: { [slot 2〜8]: { slot, monster, nick, lv, grow, why, role, welcome, colors, ai, reason(選んだわけ), at } } }` と `pickNameDay`(AI の名前を試した日)を足した。迎えた枠は draw の行より pick を先に読み、まだの枠は「？」。draw・welcomed は消さない。1つの枠に1回だけ書く 2026-11-08 「提案する」(社長 Q1B・Q2C): 項目 `asked:[{ day, a, from('masmon'\|'hero'\|'welcome'\|'deck'), text(100字), res('yes'\|'some'\|'no'\|'none'\|'fail'), what, counted }]`(新しい60件)と `mine:{ [助手]: { names:{ [slot]: [前の名前…] }, parts:{ [slot]: [部位の番号…] }, hero: slot, wish: 迎えたい種類, wishSoft, deck:{ face, name, plan, day } } }` を足した。色は dyes に why:'ask' で足す。mine.parts の部位は、季節・好きな色の染め直しで上書きしない。受けてもらった数(counted)は助手1人1日3回まで 2026-11-09 入れ替えの提案: mine に `former:{ [slot]: [入れ替える前のマスモン{ monster, nick, lv, grow, why, role, welcome, colors, ai, at }…] }`(新しい8体)を足し、新しいマスモンは pick[slot](勇者モンの枠1も可)に書く。受けてもらう数は1日10回 2026-11-09 全体のくせの提案: mine に `nameStyle:{ style, day }`・`nameStyleBefore:{ [slot]: くせの前の名前 }`・`colorStyle:{ style, palette[色id…], day }`・`colorStyleBefore:{ [slot]: くせの前の色 }` を足した(やめたら戻す) |
| `mh_assistant_masmon_grow_v1` | object | 助手のマスモンの育成基盤(2026-11-11・社長の仕様書の第①段階・公開の印 `assistantMasmonGrow`)。`{ v:1, mons:{ [助手]: { ["枠:種類"]: { st:{life,pow,wise,hit,eva,tough 0〜999}, fat, str(0〜100), ind(個体差 −1〜1), lv, xp, log:[{ s:回, a:行動, k:能力, g:{伸び}, f?:失敗, p?:自分で決めた }](21回), dg:{ d:日, n:その日の伸び }, src:'init_v1'(初めの値は一度だけ), cg:{ view, pick, ask, ranch }(関わりの倍率で上乗せになった伸びの合計・2026-11-11 足した。前の記録は 0 から) } }, done:{ [助手]: 最後に決めた回 }, focus:{ [助手]: { [枠]: { k, until } } }(相談「鍛えて」), rest:{ [助手]: { [枠]: true } }(相談「休ませて」), care:{ [助手]: { d, view:{ [枠]: true }, picks } }(見に来た・指定した回数), plan:{ [助手]: { [枠]: { s, a, k } } }(次の回の訓練を自分で決めた) }`。`mh_assistant_life_masmon_v1` は読むだけで書き換えない。回は朝4:00・昼12:00・夜18:00(日本時間)。閉じていた分は6回までまとめて決める |
| `mh_assistant_masmon_train_v1` | object | 助手のマスモンの修行と助手の成長(2026-11-11・社長の仕様書の第②段階・公開の印 `assistantMasmonTrain`)。`{ v:1, mons:{ [助手]: { ["枠:種類"]: { m:{ [技id]・guard・dist・swap: 0〜100 }(熟練), learn:[覚えた技の id](技表 data/assistant-masmon-techs.js), day:{ d:日, n:その日の修行回数 }, log:[{ s:回, k:系統, g:{熟練の伸び}, l?:覚えた技, f?:失敗 }](21回), src:'init_v1' } } }, br:{ [助手]: { ab:{know,lead,obs,tac,trust,exp 0〜100}, xp, src:'init_v1' } }(ブリーダー能力・初めの値は一度だけ), ask:{ [助手]: { d:日, q, slot, a?, until? } }(相談), ev:{ [助手]: [{ s, t, x }](30件) }(出来事), at:{ [助手]: [モンヒロバトルにいた回](12件) } }`。`mh_assistant_masmon_grow_v1`・`mh_assistant_life_masmon_v1` は読むだけで書き換えない |
| `mh_assistant_masmon_train_v1_pre_tech2` | object | 技表が第2版になるとき、助手の修行の保存 `mh_assistant_masmon_train_v1` に古い技 id(`mocchi_01` の形)が入っていたら、**1回だけそのままコピー**した控え(2026-11-13・助手部キズナ)。戻せるようにするためで、読み込みでは使わない・消さない。すでにあれば上書きしない |
| `mh_assistant_masmon_sleep_v1_pre_tech2` | object | 上と同じ控えの、冬眠中の子の修行の写し(`mh_assistant_masmon_sleep_v1`)の分(2026-11-13・助手部キズナ)。1回だけ・上書きしない・消さない |
| `mh_assistant_masmon_tech2_migrated_v1` | boolean | 技表の第2版への読み替えの控えを写し終えた一度きりの印(2026-11-13・助手部キズナ)。`true` のあとは写さない。古い技 id は読むたびに新しい id へ読み替える(保存の中身は消さずに足す形) |
| `mh_assistant_masmon_learn_fill_v1` | boolean | 技を1つも覚えていない助手のマスモンに、初めから覚えている技だけを足し終えた一度きりの印(2026-12-23・`amgtFillOnce`)。修行 `mh_assistant_masmon_train_v1` と冬眠中の写し `mh_assistant_masmon_sleep_v1` が相手。1つでも技がある・読めない記録には触らない。技の表が無いとき・書けなかったときは付けない |
| `mh_assistant_masmon_train_v1_pre_learn_fill`・`mh_assistant_masmon_sleep_v1_pre_learn_fill` | object | 上の直しの前の記録を、そのまま写した控え。直す物があったときだけ作る。読み込みでは使わない |
| `mh_assistant_masmon_cheer_v1` | object | モンヒロバトルにいる助手の 👀 修行を見る・📣 応援する(2026-11-11・シュギョウ2・公開の印 `assistantMasmonCheer`)。`{ v:1, day:{ [助手]: { d:日(朝4時区切り), n:今日の回数(見る・応援を合わせて3まで), s:[得をもらった生活の回 abs](12件・同じ回は二度数えない) } }, fr:フレンドの登録編成を見つけた日(-1 は無し。7日のあいだ練習の相手ありとみなす) }`。正規化 `normalizeAssistantMasmonCheer`。読み込む前は書かない。熟練の +1 は `mh_assistant_masmon_train_v1` へ足すだけ(下げない・100で止まる) |
| `mh_assistant_masmon_ranch_v1` | object | M/B管理にいる助手のマスモンにチケットを使ってあげた印(2026-11-11・ボクジョウ・公開の印 `assistantMasmonRanchTicket`)。`{ v:1, used:{ [助手]: [使った生活の回 abs](12件) }, mon:{ [助手]: { [枠:種族]: 使った日 } }, last:{ [助手]: { a:回, nick, kind:'light'\|'heavy', rows:[{k,from,to}] } } }`。印を先に書いてからチケットを減らし、能力は `mh_assistant_masmon_grow_v1` のその1体の `st` に足す(二重に引かない)。チケットは `mh_owned_items` の `training_ticket`・`training_ticket_l` を1枚減らす |
| `mh_assistant_masmon_plan_v1` | object | 育成ノート(助手のマスモンを計画して育てる・2026-11-12 キズナ・公開の印 `assistantMasmonPlan`)。`{ v:1, picks:[{ aid, slot, monster, at }](5体まで), week:{ "助手:枠:種族": [21マス: 'A'まかせる\|'R'休み\|'P'遊び\|'S'修行\|'L:能力'\|'H:能力'] }, once:{ "助手:枠:種族": { s:回, c } }, days:計画で育てた日の延べ(下がらない), dd:{ キー: 最後に数えた日 }, done:{ pickMoved_v1 } }`。今の「訓練を指定」(`mh_assistant_masmon_grow_v1` の `plan`)は消さず、1度だけ `once` へ写す。外した子の予定は消さない |
| `mh_assistant_masmon_cond_v1` | object | 育成ノートの計画のマスモンのけが・病気・家出(2026-11-12 キズナ)。`{ v:1, mons:{ "助手:枠:種族": { k:'hurt'\|'sick'\|'away', from:回, until:回, care:看病した日, find:さがした日, hosp:[効かせた病院の生活の回 abs] } }, log:[{ s, key, k, t:'start'\|'care'\|'hosp'\|'find' }](40件) }`。疲れ・ストレスは育成のキーの値をそのまま使う。読めないときは「何も起きていない」 |
| `mh_assistant_masmon_sleep_v1` | object | 助手のマスモンの冬眠(2026-11-12 キズナ・公開の印 `assistantMasmonSleep`)。`{ v:1, beds:[{ id:'b番号', aid, slot, src:'sleep'\|'former', at:日, fat:前の子の印, row:{ monster, nick, lv, grow, why, role, welcome, colors, ai }, g:育成の1体ぶんの写し, t:修行の1体ぶんの写し, c:{ k, left }(けが等の残り) }], seen:{ "助手:枠:at:種族": true }(並べた前の子), seq }`。起こすときだけ masmon の `pick`・育成・修行のその枠の行を書く(形・意味は変えない)。前の子(`mine.former`)は起こしたときにその1つだけ外す。上限(10〜30)を超えた分も消さない |
| `mh_assistant_life_taste_v1` | object | 助手の好き嫌いが遊んでいくうちに変わる仕組みの「はじめの好みとの差分」(2026-11-15 キズナ8・公開の印 `assistantLifeTaste`・案 `docs/progress/assistant-peer/taste-change/PROPOSAL.md`)。`{ v:1, by:{ [助手id]:{ mon:{[モンスター]:差}, lin:{[血統]:差}, day:{ d, m:{[モンスター]:{up,down,k}} }, log:[{day,target,from,to}], raised } } }`。差は -100〜+100。はじめの好み(masmon-plan)は書き換えない。読み込みは壊れていても既定値(差分なし)・消せばはじめに戻る・移行処理なし |
| `mh_assistant_life_taste_gift_v1` | object | 🧸 モンスターのぬいぐるみ(1人に贈る道具・r1115-035・公開の印 `assistantLifeTaste`・`56-assistant-life-taste-gift.jsx`)で前に選んだもの。`{ v:1, last:{ [助手id]:{ mon, color, day } }, n:{ [助手id]: 贈った回数 } }`。次に贈るとき先に選んでおくためだけ。壊れていたら空として読む。好みの点は `mh_assistant_life_taste_v1` に書く |
| `mh_assistant_masmon_fuse_v1` | object | 冬眠中の助手のマスモンどうしの合体の記録(2026-11-12 キズナ・公開の印 `assistantMasmonFuse`・案 `docs/progress/assistant-peer/masmon-plan/FUSE.md` 第2版)。`{ v:1, seq, log:[{ at:日, aid, main:{ monster, nick, lv, st }, mat:{ monster, nick, lv, st }, out:合体後の6能力 }](新しい50件) }`。合体のときは先にこの記録を書き、そのあと `mh_assistant_masmon_sleep_v1` の主の行を置き換え・素材の行を外す。素材が「前にいた子」なら `mh_assistant_life_masmon_v1` の `mine.former` からその1件だけ外す(前の子に戻すで出さない)。読めない値は既定へ |
| `mh_monsuc_fuse_v1` | object | モンヒロサクセスの保存枠どうしの合体の記録(2026-11-12 開発部・公開の印 `monheroSuccess`・案 `docs/progress/player-raise/PLAN.md` §3)。`{ v:1, seq, log:[{ at:'YYYY-MM-DD HH:MM'(JST), child:生まれた子の id, species, parents:[親2体の箱の行をそのまま写したもの] }](新しい50件) }`。合体のときは先にこの記録を書き、書けたときだけ `mh_monsuc_box_v1` を1回で書く(子を足す・親2体を外して `memory` に残す)。どちらかが書けなければ箱は前のまま。子の id は親2体の id から決まり、同じ子がもういれば何もしない。読めない値は既定へ |
| `mh_monsuc_omakase_v1` | object | モンヒロサクセスのおまかせ育成の回数(2026-12-03 開発部・r1203-002・`56-monsuc-omakase.jsx`)。`{ v:1, day:'YYYY-MM-DD'(朝4時区切り・jstDayKey4), used:その日に使った無料の回数(1日1回), tickets:おまかせ育成券の数(0〜99), last:{ policy:'atk'\|'def'\|'bal'\|'custom', plan:{ order, even, cups, rest, techs } }(前に選んだ方針・次に開いたときの初めの値), pending:{ via, runId, day, at }(使ってから結果を保存するまでの印。結果の保存が無いまま印が残っていれば、次に開いたとき1回だけ戻して消す。その画面でいま育てている1回だけは戻さない) }`。使うのは無料が先。育成を始められなかった・育てている途中で閉じたときだけ1回戻す。おまかせの育成はビートPの印(beatSent)を0のまま始め、名場面を見終えたときの保存で稼いだ分を1回だけ財布へ入れる。券はビートP交換所で交換し、ビートPと1つの取引で保存。途中の育成 `mh_monsuc_run_v1` には足した項目 `omakase:{ policy:'atk'\|'def'\|'bal'\|'custom', scenes:[名場面], seen }` を持つ(無い保存は今までどおり) |
| `mh_assistant_masmon_bond_v1` | object | 助手のマスモンの絆(2026-11-12 キズナ・公開の印 `assistantMasmonBond`・案 `docs/progress/assistant-peer/masmon-plan/POWER.md` 第3版)。`{ v:1, start:数え始めた日, mons:{ "助手:枠:種族": { loy:忠誠0〜100, pop:人気0〜100, pol:育成方針 -3超溺愛〜3超スパルタ, pp:方針の点 -9〜9, gt:成長の型0〜5, age:育てた日数, life:寿命の進み(千分率・小数2桁), last:最後に数えた日, touch:最後に関わった日, fight:最後に対戦した日, sc:{ d, n }(その日に叱った数), rs:[{ s:回, r:'great'\|'ok'\|'fail'\|'cheat'\|'skip', a?:'praise'\|'scold' }](9つまで) } }, bt:[人気を数えた対戦の id](60まで) }`。冬眠の行(`mh_assistant_masmon_sleep_v1` の beds)には同じ形の写し `bd` を足す(起こすときに戻す・合体の子は 忠誠=主・人気=高い方の半分・方針と型=主・年齢0)。総合力・ランクは保存しない(毎回その場で出す)。読めない値は既定(忠誠50・人気0・方針 普通・年齢0)。育成・修行のキーは形も意味も変えない |
| `mh_assistant_masmon_battle_v1` | object | 助手マスモンの対戦 β(2026-11-11・ミセカタ2・公開の印 `assistantMasmonBattleBeta`)。`{ v:1, speed:'x1'|'x2'|'x4'|'hl'(観戦の速さ), mode:{ [助手]: 'auto'|'self' }, last:{ [助手]: { size:1〜3, order:["枠:種類"](3つまで・出る順), plan:'omakase'|'attack'|'guard'|'range'|'big', swap:'omakase'|'early'|'late', foe:相手の助手 } }, rec:{ [助手]: { w, l, d } }(この端末での戦績。フレンド対戦の勝ち負けは数えない・正本はサーバの表), done:[1戦の id](40件・同じ1戦を二度数えない), reg:{ [助手]: { at:登録した時刻, size } }(β その2・フレンドに見せる編成を登録した印。画面の案内だけ・登録の正本はサーバ。2026-11-11 足した) }`。正規化 `normalizeAssistantMasmonBattleSave`。印が偽のあいだ(デバッグからの確かめ)は書かない。`mh_assistant_life_masmon_v1`・`mh_assistant_masmon_grow_v1`・`mh_assistant_masmon_train_v1` は読むだけ。ランキングへは端末から何も送らない |
| `mh_assistant_life_cheki_v1` | object | 思い出チェキを撮った日(2026-11-08)。`{ [ペア]: ['YYYY-MM-DD', …] }`(ペアごとに60枚まで)。思い出アルバムに出す |
| `mh_assistant_life_room_v1` | object | 助手の部屋の家具(2026-11-08 段階B)。`{ [助手]: { put: { ceil, wall, floor }(家具の key か null), kept: [key…](押し入れ), got: { [key]: 'YYYY-MM-DD' }(贈った日。1つの家具は1人に1回) } }`。公開の印 `assistantLifeFurniture` の後ろ |
| `mh_assistant_life_room_layout_v1` | object | 助手の部屋の模様替え(2026-11-11・家具の並び)。`{ [助手]: { items: [{ k 家具の key, x・y(部屋に対する割合 0〜1。y は 0〜0.56 が壁・0.56〜1 が床), s 大きさ(0.5〜2.4), r 回す(-180〜180度), f 左右を返す, h 色あい(0〜359)・l 明るさ(0.5〜1.5)・g あざやかさ(0〜2), a 助手より前, z 重なりの順 }] } }`。同じ家具は1人に1つ。持っている家具・贈った日は `mh_assistant_life_room_v1` の got が正本(そちらは書き換えない)。公開の印 `assistantLifeRoomEdit` の後ろ(オフのあいだは読まない・書かない) |
| `mh_assistant_life_room_layout_migrated_v1` | boolean | 一度きりの写しの印。`mh_assistant_life_room_v1` の put(天井・壁・床の3つ)を `mh_assistant_life_room_layout_v1` の同じあたりの位置へ写したら `true`(二度は写さない)。公開の印 `assistantLifeRoomEdit` の後ろ |
| `mh_assistant_life_solo_gift_v1` | object | 助手1人に贈った道具(2026-11-08 社長 SOLO-GIFT-PLAN.md)。`{ day: 'YYYY-MM-DD', used: { [kind]: 助手 } }`。2人に贈る回数(`mh_assistant_life_gift_day_v1`)とは別に1日3回。1人に贈ったチェキは `mh_assistant_life_cheki_v1` の `{ [助手]: [日…] }` に足す(2人のキーは「a-b」なので重ならない)。公開の印 `assistantLifeSolo`。壊れていたら空として読む |
| `mh_assistant_life_diary_v1` | object | 助手ライフ「助手たちの家」の今日あったこと `{ day(朝4時区切り), items:[{ t('HH:MM'), text, ids, kind }], slots:[書いた時間の番号] }`。日が変わると空から始める。40件まで。公開の印 `assistantLife` が真のときだけ書く(2026-11-07) |
| `mh_assistant_life_intro_v1` | string | 助手ライフの入場の演出を長く見せた日(朝4時区切りの日付)。同じ日の2回目からは短くする。公開の印 `assistantLife` が真のときだけ書く(2026-11-07) |
| `mh_assistant_life_rhythm_v1` | object | 助手ライフの生活のリズムの変わり方 `{ [助手id]: { shift(-1 朝型〜+1 夜型), day(最後に動いた日), dayGain(その日に動いた量) } }`。夜・朝に誘って遊ぶと少しずつ動き、誘わない日は 0 へ戻る。性格ごとの上限あり。公開の印 `assistantLife` が真のときだけ書く(2026-11-07) |
| `mh_assistant_life_plan_v1` | object | 助手の行き先の予定(📅 今日の予定表・2026-11-11) `{ day(日の通し番号=abs÷12), plan:{ [abs]: { [助手id]: 場所id } }, result:{ [abs]: { [助手id]: 'ok'\|'no' } }, went:{ [abs]: { [助手id]: 実際に行った場所 } } }`(went は断ったときの返事「今日は◯◯の気分」用・無い古い保存も読める)。今日の回だけ持ち、日が替わったら捨てる。壊れていれば空。公開の印 `assistantLifePlan` が真のときだけ読み書きする |
| `mh_assistant_life_body_v1` | object | 助手の疲れ・ストレス・けが・病気(🏥 病院・2026-11-12・印 assistantLifeBody) `{ v:1, at:最後に進めた回(abs), s:{ [助手id]: { fat:0〜100, st:0〜100, cond:{ k:'hurt'\|'sick', sev:'light'\|'heavy', left:自然に治るまでの回, visits:あと何回病院 }\|null } }, log:{ [助手id]: [{ abs, place, ev }] }(最近36回) }`。壊れている → はじめの値(疲れ20・ストレス20)。56-assistant-life-body.jsx |
| `mh_assistant_life_place_fx_v1` | object | 助手が中庭・図書室で過ごした回の、マスモンへの効き目を数えた回(2026-12-22 社長) `{ v:1, day, s:{ [助手id]: { garden:[回(abs)], library:[回] } } }`。どちらも助手1人につき1日2回まで・朝4時区切り(`day`)で戻る。無い・壊れている → 空(その日の数を0から数える)。マスモンの育成・修行のキーの形は変えない |
| `mh_assistant_life_rel_v1` | object | 助手ライフの人間らしい出来事(けんか・仲直り)の記録 `{ mended: { [ペア 'a-b']: { day(朝4時区切り), abs(時間の番号) } } }`。仲直りした日から2日は同じ組がけんかしない・同じ時間のうちは部屋に「🤝 仲直り！」を出すのに使う。壊れた値は空として読む。今のけんかの記録(`mh_assistant_peer_quarrel_v1`)は変えない。公開の印 `assistantLife` が偽なら読み書きしない(56-assistant-life-rel.jsx) |
| `mh_assistant_life_friend_v1` | object | 助手ライフのフレンドの家との行き来(2026-11-08) `{ day(朝4時区切り), go, come, look(今日の回数), went・looked(今日行った家), beatP(今日のおみやげ・300まで), seen(見た置き手紙の番号), sentAt・sentSig(控えを送った時刻と中身の印), out・back(行っている/帰ってきた助手), came(来ている助手), photos(行ったことのある家の写真・60件まで), lastHosts, api(Claude API で作ったその日の場面), mail(2026-12-26・送ったが返事をまだ受け取っていない置き手紙 `{ 相手: { day, at, word, note, name, to, ids } }`。照合が済んだら消す・2日で消える・無い保存は空) }`。壊れた値は既定値。日が変わると今日の数だけ戻す。公開の印 `assistantLifeFriend` が偽なら読み書きしない(56-assistant-life-friend.jsx) |
| `mh_assistant_life_friend_settings_v1` | object | 行き来の設定 `{ open(行き来する), show(家の様子を見せる), come(来てもらう), muted(来ないようにした家・100軒まで), noteShow(置き手紙の自由文を見る), noteOff(自由文を見ない人・100人まで), act(最近の遊びを見せる), ms(助手のマスモンのくわしい中身を見せる) }`。無い項目は「入」・空で補う(2026-11-08 noteShow・noteOff・act を足した。2026-11-12 ms を足した) |
| `mh_assistant_life_friend_known_v1` | object | 顔なじみの回数 `{ '自分の助手|フレンドのID|相手の助手': 回数 }`(300組まで)。数字は増えるだけで、ほかの値は変えない |
| `mh_assistant_life_friend_intro_v1` | boolean | 「🏘 フレンド」のはじめての案内を見たか |
| `mh_assistant_life_friend_dot_v1` | string[] / `[]` | HOME の「助手ライフ」の赤い点を消した知らせ(2026-12-24)。助手ライフを開いた時にあった物の名前を300まで。迎えた・読んだの記録(`mh_assistant_life_friend_v1`)は変えない |
| `mh_assistant_life_friend_activity_v1` | object[] / `[]` | フレンドに見せる「最近」のうち、モンヒロビートで遊んだ曲名(2026-11-08)。`[{ k:'beat', x:曲名(30字), at }]` を新しい順に6つまで。公開中の曲だけ・スコアなどは残さない。設定 `act` が切なら送らない(端末の中には残る) |
| `mh_assistant_life_friend_bond_v1` | object | フレンドごとの友情とスタンプ(2026-11-11) `{ day(朝4時区切り), houses(今日スタンプをもらった軒数), f: { フレンドのID: { st(スタンプの数・増えるだけ), t:{talk,find,note}(今日した3つ), done(今日のスタンプ), liked(今日送ったすてきの場所・3つまで), in(来てくれた日・12日ぶん), snap(前に来たときの家具・マスモン・最近の控え) } } }`(100人まで)。日が変わると今日の分だけ戻す |
| `mh_assistant_life_friend_fav_v1` | object | お気に入りの棚(2026-11-11) `{ on(フレンドに見せる), a(好きな助手), m:{aid,mo}(自慢のマスモン), s(好きな曲・30字), fn(集めた家具の数を見せる) }` |
| `mh_alf_sent_notes_v1` | object[] / `[]` | 自分がフレンドの家に残した置き手紙の控え(2026-11-12) `[{ host(フレンドのID), day(朝4時区切り), at, word(決まった一言の番号・12は自由文だけ), name(その時の名前・20字), to(あて先の助手・無ければ null), note(自由文・40字) }]`。新しい順に30日・50通まで(古いものから消える)。同じ家・同じ日は1つ。壊れた値は空(56-assistant-life-friend-sent.jsx) |
| `mh_alf_masmon_share_sent_v1` | object | フレンドに見せる助手のマスモンを、前に送った中身の指紋と時刻(2026-11-12) `{ v:1, at:{ 助手id: 時刻 }, sig:{ 助手id: 指紋 } }`。変わった助手の行だけ送るために使う。壊れていれば空(全部送り直すだけ) |
| `mh_monsuc_record_v1` | object / 空の記録帳 | モンヒロサクセスの育成の記録帳(2026-11-12・まだ画面から使われない)`{ v:1, list:[{ id, species, nick, rank, power, sum, titles, aid, endAt, gen, best }], total }`。新しい順・200件まで(total は数え続ける)。同じ育成の id は2度入れない。保存枠から子が外れても消さない。形と読み込み: `data/monhero-success-record.js` |
| `mh_assistant_daily_lines_v1` | object | ふだんの吹き出しを1日1回まとめて作ったひとこと(2026-10-14)。`{ day, assistantId, lines: { [場面]: [{ e, t, n }] } }`。日付が変われば使わず、次に作ったら入れ替える。n はその日に出した回数 |
| `mh_story_assistant_chat_seen_v1` | boolean | 助手とおしゃべりのお話「話せるようになった日」を本編で見たか(飛ばしても立つ)。公開の後の最初の HOME で1回だけ流すため。回想・デバッグでは立てない |
| `mh_beat_shop_vip_letter_seen_v1` | boolean | お話「レジェンドブリーダーへの招待状」を本編で見たか(飛ばしても立つ・2026-11-05)。ブリーダーレベル1000以上の HOME で1回だけ流す。true の人だけ、ビートP交換所のダイヤ・トレーニングチケット・重トレーニングチケットが「優待パス還元」になる(値段は data/rhythm-event.js の LEGEND_BREEDER_PASS_OFFERS。保存しない)。回想・デバッグでは立てない |
| `mh_rhythm_rank_pass_seen_v1` | boolean | お話「ビートマスターへの招待状」を本編で見たか(飛ばしても立つ・2026-11-30)。ビートランク80以上の HOME で1回だけ流す。true の人は、モンヒロビートの全曲で EXPERT・MASTER が最初から開く(`RHYTHM_BEAT_RANK_PASS`。解放は記録に書かず、判定の場でこの印を見る。HELL は今までどおり MASTER のクリアで開く)。無い・true 以外 = まだ。既存の `mh_rhythm_best_v1` には書きこまない |
| `mh_story_tactics_types_seen_v1` | boolean | 助手4人がタイプを教えるお話「タクティクスバトル ～4人のタイプ～」を本編で見たか(飛ばしても立つ・2026-10-18)。ヘイトとタイプの公開のあと、タクティクスバトルの導入のお話を見た人の最初の HOME で1回流す。回想・デバッグから見たぶんは立てない |
| `mh_story_card_battle_seen_v1` | boolean | お話「MFバトルカード ～物置の古い箱～」を本編で見たか(飛ばしても立つ・2026-10-24)。MFバトルカードの公開(`RELEASE_FLAGS.cardBattle`)のあとの最初の HOME で1回流す。立っていると HOME に MFバトルカードの入口が出る。true 以外(無い・壊れた値)は「まだ」。回想・デバッグから見たぶんは立てない |
| `mh_story_one_at_a_time_v1` | boolean | はじめて遊ぶ人の印(2026-10-27)。はじめての案内を通る人にだけ起動時に true を書き、消さない。true の人は HOME に着くたびにお話を1本だけ流し、残りは HOME を離れて戻ったときに1本ずつ流す。前から遊んでいる人には書かない(無い・false なら今までどおり続けて流す) |
| `mh_first_battle_done_v1` | boolean | はじめて遊ぶ人が最初の本番のバトルを終えた印(2026-11-11)。はじめての人(`mh_story_one_at_a_time_v1` が true)だけに、本番のバトルから HOME へ戻ったときに true を書き、消さない。付くまでイベントのお話を自動では流さない。すでにクリア記録のある人は読み込み時に終えた扱い |
| `mh_first_steps_v1` | number | HOME の「つぎにやること」の進み具合(2026-11-11 案4)。はじめての人(`mh_story_one_at_a_time_v1` が true)だけに書く。0=ギフトを受け取る 1=モンヒロバトルを1回 2=ミッションを受け取る 3=終わり。増やすだけで減らさない・消さない。無い・壊れているときは 0 から。3 になった人と前から遊んでいる人には帯を出さない |
| `mh_help_new_seen_v1` | string[] | ヘルプの🆕(2026-10-18)。開いたことのあるトピックの id(`added` を持つ項目だけ・新しい200件まで)。無い・壊れている = まだ何も開いていない(載せてから14日の項目に🆕が出る) |
| `mh_market_icons` | string[] / `[]` | 購入アイコンID。ブリーダーP交換所だけでなく、**ビートP交換所のハロウィンのアイコン(1000P)の交換でも**、まとまりの中身が全部ここへ足される(2026-10-04)。**同じキャラのアイコン(助手の表情・モンスターの顔と円盤石など)は、どれか1つでも入っていれば全部持っている扱い**(2026-10-03・`BREEDER_ICON_GROUPS` / `expandOwnedMarketIcons`)。広げるのは読むときだけで、保存値は書き換えない。買うと、まとめの中身が全部入る |
| `mh_owned_items` | object / `{}` | 消耗品ID→個数 |
| `mh_corrupt_<元のキー>_last_v1` | string / 無し | 大事な保存(`SAVE_MUST_READ` の6つ)が壊れて読めず、「このまま始める」を選んだ時か、遊んでいる途中に端末の中身が読めなくなった時の、壊れた元の文字列(25-storage.jsx・2026-12-27)。`mh_corrupt_<元のキー>_v1` に違う中身の控えがもうある時だけ書く。ゲームは読まない |
| `mh_item_log_v1` | array / `[]` | 持ち物が減った時の記録(25-storage.jsx・2026-12-27)。新しい順・品ごとに10件・全部で120件まで `{ at, item, from, to, screen, ver }`。名前・IDは入れない。書けなければ捨てる。端末の空きが少ない時は、新しい10件まで減らし、それでも足りなければ丸ごと消して場所を空ける。遊びの計算には使わない(消えても困らない)。この端末で減った時の記録で、このキーの無い古いバックアップへ戻すと、戻す前の記録がそのまま残る(戻した持ち物の履歴ではない) |
| `mh_item_view_v1` | object | アイテム一覧の見せ方 `{ size: 's'(小さい)/'l'(大きい), tab: 'all'/'grow'/'ticket'/'life'/'room' }`(2026-12-27 r1226-192・54-screen-item-inventory.jsx)。読めない値は既定 `{ size:'s', tab:'all' }`(`normalizeItemView`)。端末だけ・ランキングに送らない。持ち物の数(`mh_owned_items`)はこの画面では読むだけ |
| `mh_missions` | object / 期間ごとの既定値 | デイリー・ウィークリー・マンスリーの進捗、期間ID、ギフト送付済みID。旧データの欠損項目は読み込み時に補う |
| `mh_mission_renew_v1` | object / `normalizeMissionRenewMark` | ミッションの作り直し(2026-11-08)の切り替えの印 `{ at, daily, weekly, monthly }`。一度だけ書く。今までミッションの保存があった人は書いた日・週・月の期間、はじめての人は `'-'`。印の期間と今の期間が同じあいだだけ「前の項目を残す・コンプリートは少ないほうの目安」で数える(次の期間へは持ち越さない)。`mh_missions` の形・キー名は変えていない |
| `mh_newyear_2027_v1` | object / `normalizeNewyearSave` | お正月のおみくじの結果 `{ fortune, no, at, sent }`(2026-12-28・`17-newyear-omikuji-core.jsx`)。期間(2027-01-01 0:00〜01-08 4:00)に1回だけ、結果を見せる前に書く。書いたあとは書き直さない(引き直しなし)。`fortune` は運勢の id、`no` は紙の番号(1〜21。無い・その運勢の番号でないときは、その運勢の1番目の紙)、`sent` は引く前に受け取り終えていたミッションの印。無い=まだ引いていない(どの倍も1)。値があるのに運勢が読めないときは小吉として扱い、書き直さない。保存の場所が開かないときは引かせない。期間が終わっても消さない |
| `mh_mission_daily_line_v1` | object / `normalizeMissionDailyLine` | ミッションの助手の1日1行の案内(2026-11-08)。`{ day, lines:{ 助手id: 文 }, tries, at }`。中継役 mission-daily-line から1日1回(届かなければ10分あけて3回まで)もらった文の控え。文は {task}・{reward} の場所だけを持ち、数はゲームが入れる。無い・壊れていたら決まった台詞 |
| `mh_unlocked_monsters` | string[] / 初期8種 | 解放済み種ID |
| `mh_monster_roster` | string[] / 解放済み一覧 | 候補編成。種IDまたは `masu:<id>` |
| `mh_auto_settings_v1` | object / `{strategy:'random', allies:[{rosterEntry:null,slot:null} × 3], breakthroughReserve:{gold:0,psyche:0}, quickRun:{heroRosterEntry:null,distance:null,difficulty:null,autoStart:false}}` | AUTO用の事前設定。方針・供モン・クイック周回設定に加え、AUTO∞自動限界突破で最低限残すダイヤ/虹のプシュケーを `breakthroughReserve` に保存する。`quickRun.autoStart` は「モンヒロビートを開いたら自動で∞周回を始めるか」（既定 `false`。項目の無い既存データ・壊れた値は `false` へ倒す）。欠損・不正値は0へ正規化し、0は保護なし |
| `mh_unlocked_teachings` | string[] / 初期6枚 | 解放済み教えID |
| `mh_teaching_roster` | string[] / 解放済み一覧 | 教え候補編成 |
| `mh_masu_mons` | object[] / `[]` | マスモン個体一覧。AUTO∞自動限界突破は個体ごとに `autoRepeatBreakthroughMode`（`off` / `fixed` / `follow`）と既存の `autoRepeatBreakthroughLevel` を持つ。旧データで数値Lvがあれば `fixed` として保持する。旧仕様で保存できたLv405以上の5刻み値は、通常限界突破の実上限と同じLv400へ丸めて意味を保つ。旧boolean・欠損・不正値はOFFへ落とす。`uniqueSkillPoints`（未使用の固有技ポイント）など後から足した項目も既定値へ正規化する |
| `mh_masu_locked_v1` | string[] / `[]` | マスモンのお気に入り(ロック)のIDの並び(2026-10-01)。お気に入りの子は削除・合体の副・寄付ができない。壊れた値は「お気に入りなし」(`normalizeMasuLockIds`)。`mh_masu_mons` には書かない |
| `mh_favorite_masu_v1` | string / `null` | 「好きなモンスター」にしたマスモン1体のID(フレンド機能・プロフィールで選ぶ。フレンドにだけ見える)。マスモンのロックの「お気に入り」(`mh_masu_locked_v1`)とは**別のもの** |
| `mh_profile_message_v1` | string / `''` | フレンドのプロフィールに出る「ひとこと」(30文字まで。`friendsCleanMessage` を通した文) |
| `mh_breeder_gender_v1` | string / `'none'` | プロフィールの性別(`'male'`/`'female'`/`'none'`=答えない)。`normalizeBreederGender` を通し、無い・壊れているときは `'none'`(これまでと同じ呼び方)。助手の段ごとの呼び方(`ASSISTANT_GENDER_CALLS`)とマスモンのくん/ちゃんに使う。端末の中だけで、ランキング・フレンドには送らない(2026-11-06 社長) |
| `mh_friend_favorites_v1` | string[] / `[]` | フレンド一覧で「お気に入り」にしたフレンドのID(`friendsNormalizeFavorites` を通す) |
| `mh_friend_recent_v1` | object[] / `[]` | 最近いっしょに遊んだ人(`{id,name,at}`。新しい順・同じ人は1件・最大30人。端末だけに覚え、サーバーへは送らない。`friendsNormalizeRecent` を通す) |
| `mh_friend_key_v1` | `{ v:1, id, key, ok, got }` / 無し | フレンドの書き込みに付ける、この端末の印(2026-12-25)。`id`=どのブリーダー番号の印か・`key`=16進64字・`ok`=登録が済んだ・`got`=登録の時に一緒に送った物の目印(短い印だけ。元の値は入らない)。引き継ぎとクラウドに一緒に入る。無い・壊れている・番号がちがう時は作り直し、使えない時は今までの道で動く([`FRIENDS.md`](FRIENDS.md)) |
| `mh_friend_presence_show_v1` | boolean / `true` | 「いまの状態をフレンドに見せる」(2026-11-08)。`false` のときは friend_profiles の place を 'other'(ログイン中)にし、オート周回中・操作なしの分(records.au・records.im)も送らない |
| `mh_friend_events_v1` | `{ v:1, id, bond, up, list }` / 無し | 自分の「最近のできごと」の控え(2026-12-25・公開の印 `friendEvents` が入の時だけ書く)。`id`=どのブリーダー番号の控えか・`bond`=見たことのある一番高い絆Lv(`-1`=まだ見ていない。最初の1回は覚えるだけ)・`up`=フレンドに見せる置き場に何か置いてあるかもしれない(1)・`list`=`[時刻(秒), 種類, …]` の並び(7日・曲3件+ほか5件まで)。`friendsNormalizeEventStore` を通す。引き継ぎとクラウドに一緒に入る。復元するセーブにこのキーが無い時は、端末の分を消す(戻した記録と比べて、前の達成を出し直さないため。`data/mhsave-backup.js`) |
| `mh_friend_voice_seen_v1` | `{ v:1, id, seen }` / 無し | フレンドから届いた声を、どこまで見たか(2026-12-25・公開の印 `friendVoice` が入の時だけ書く)。`id`=どのブリーダー番号の控えか・`seen`=フレンドのID→最後に見た声の時刻(ミリ秒。7日より古い分は捨てる)。`friendsNormalizeVoiceSeen` を通す。無い・壊れている・番号がちがう時は、7日以内の声がまだ見ていない扱いになるだけ |
| `mh_friend_notes_v1` | object / `{}` | フレンドごとのメモ(フレンドのID→メモ。メモは12文字まで・最大200人ぶん。端末だけに覚え、サーバーへは送らない。`friendsNormalizeNotes` を通す) |
| `mh_pending_room_link_v1` | object / `null` | 招待リンク(`?beatRoom=` / `?cardRoom=`)で開いたときの部屋 `{kind, code, at}`。URLの引数は読んだらすぐ消し、ここへ預けて、起動の流れ・はじめての案内が済んだHOMEで部屋へ入ったら消す。3時間たつと捨てる(`mhNormalizeRoomLink` を通す) |
| `mh_restore_score_leftover_v1` | 文字列の配列 / `null` | 引き継ぎの復元で、バックアップに無くて端末に残ったスコアのキーの一覧。次の起動の縮め直し(`mh_battle_score_shrink_migrated_v1`)がこれを飛ばし、終わったら `null`(2026-12-22) |
| `mh_pending_friend_link_v1` | object / `null` | 招待リンク(`?friend=`)で開いたときのフレンドのコード `{code, at}`。はじめての案内が終わって申請の画面を出したら `null`。3日で捨てる(2026-12-22) |
| `mh_rhythm_multi_spectate_v1` | object / `{allow:true}` | モンヒロビートのマルチで、自分の演奏を観戦してもらってよいか(`{ allow: boolean }`。無い・壊れているときは許す。`false` だけ「許さない」)。端末だけに覚える |
| `mh_raid_jack_v1` | object / `raidJackDefaultState()` | イベント・レイドボス「ジャック」の端末側の記録(A/Bそれぞれの今日の使用回数・買い足した回数・倒した段階、Bの累計ダメージの自分用の控え、受け取り済みの報酬ID、送れなかった与ダメージの再送待ち)。`raidJackNormalizeState` を通す。既存のキーには触らない。設計: `docs/spec/RAID_BOSS_JACK.md` |
| `mh_raid_xmas_v1` | object / `raidJackDefaultState()` | クリスマスのレイド(r1119-172)の端末側の記録。形は `mh_raid_jack_v1` と同じ(`raidJackNormalizeState` を通す)。再送待ちの `source` は battle / rhythm / card。書くのは `36-raid-xmas-api.jsx` と、報酬の受け取り済みの印(`claimed`)を足す App の `claimRaidXmasRewards`(ギフト `mh_gifts` と同じ取引で保存)。ジャックのキーには触らない。つなぎ目: `docs/progress/event-xmas-2026/BUILD.md` |
| `mh_xmas_story_v1` | object / `xmasStoryNormalize(null)` | クリスマスイベントのひとりで進める物語(台帳 r1126-006)の進み具合 `{ v:1, cleared:[話のid], seen:[話のid], rewardClaimed }`。`cleared` は読んだ(戦う話は勝った)話、`seen` は開いた話(NEW を消す)。`xmasStoryNormalize` を通す(知らない id・壊れた値は落とす)。書くのは `36-raid-xmas-api.jsx` だけ。つなぎ目: `docs/progress/event-xmas-2026/BUILD.md` §5 |
| `mh_xmas_novel_v1` | object / `xmasNovelNormalize(null)` | クリスマスのミステリーノベル「聖夜の名探偵」(台帳 r1126-022)の進み具合 `{ v:1, cur:{scene,idx,flags,clues,ans}\|null, read:[読んだ行(場面ID:行ID・新しい順に 15000 件まで。前は 6000)], endings:[見たエンディング], first:{問い:{f}}, snaps:{章:cur}, endAt:{エンド:はじめて見た日時}, auto }`。`first` は一番はじめの答えだけ(読み直しで変えない・一発で当てた数の記録)。`endAt` はエンドヒストリー(期間が終わっても消さない)。台本に無い場面ID・壊れた値は正規化で捨てる。形の詳細は `docs/progress/xmas-novel/FORMAT.md`。**書く前に端末の記録と合わせ、結末・読んだ印・一番はじめの答えは減らさない**(`xmasNovelWrite`・`xmasNovelMergeSave`。周・分かれ道・通しの続きも同じ。2026-12-26)。見張り: `tools/novel/xmas-novel-record-check.js` |
| `mh_xmas_novel_route_v1` | object / `xmasNovelRouteNormalize(null)` | クリスマスのミステリーノベルの分岐の地図「聖夜の見取り図」(台帳 r1126-102)の読み直し `{ v:1, at:{"<問いID>\|<派0〜2>": 問いの行に止まった時の cur}, back: 読み直す前の cur\|null, seeded: 0\|1 }`。問いの行に着くたびに上書きするだけ(付与・補償は無い)。`seeded` は地図より前に通った分かれ道を `mh_xmas_novel_v1` の `snaps`・`read` から機械で作る処理を1回だけにする印。`mh_xmas_novel_v1` は変えない。台本に無い場面・問いの行でなくなった物は正規化で捨てる。最大で両方の派の32か所・約4万4千字 2026-11-29 から書くのは軽くした形 `{ v:2, cl:[[名前,文]…], an:[[問いID,答え]…], at:{キー:{scene,idx,flags,panel,c:[clの番号],a:[anの番号]}}, back, seeded }`(手がかりと答えを辞書にまとめ、分かれ道ごとには番号だけ。読むのは v1・v2 とも・`xmasNovelRoutePack` / `xmasNovelRouteNormalize`) |
| `mh_xmas_novel_rank_v1` | object / `xmasNovelRankNormalize(null)` | クリスマスのミステリーノベルのランキング(台帳 r1126-107)へまだ送れていない出来事 `{ v:1, seeded: 0\|1, pending:[{k:'end', id:'END-…'} \| {k:'first', id:'Q2a〜Q7m', ok:bool}] }`。ためるのは50件まで。送れた物から消すだけで、数・付与・補償は持たない(数と順位はサーバの `xmas_novel_*` の表が数える)。`seeded` は、ランキングを入れる前の記録(`mh_xmas_novel_v1` の `endings`・`endAt`・`first`)を1回だけ送った印(サーバも人ごとに1回だけ受ける)。`mh_xmas_novel_v1`・`mh_xmas_novel_route_v1` は読むだけ。壊れた値・知らない出来事は正規化で捨てる。持ち主の鍵は `mh_masmon_pvp_owner_key_v1` を使い回す |
| `mh_xmas_novel_runs_v1` | object / `xmasNovelRunsNormalize(null)` | クリスマスのミステリーノベルの「一発で解いた鍵」を周ごとに数える記録(2026-12-01)。`{ v:1, run: いまの周の番号, ans: { 問いID: { f } }(2周目からの、その周で最初の答え), best: { n: 最高の数, run: その周 } }`。1周目の答えは `mh_xmas_novel_v1` の `first` と同じとして数える(`first` は消さず意味も変えない)。キーが無いときは、その `first` の数を「1周目の記録」として作る(最高は多い方を取るだけなので二重に数えない)。「はじめから」で、いまの周で1問でも答えていれば周が1つ進む |
| `mh_case_<事件のid>_v1`・`_runs_v1`・`_route_v1`・`_deaths_seen_v1`・`_guide_v1`・`_through_v1` | それぞれ `mh_xmas_novel_*` と同じ形 | モンヒロ事件簿の**2件目からの事件**の保存(2026-12-22・いまはまだ1つも書かれない)。1件目(クリスマス)は今までの `mh_xmas_novel_*` のまま。名前は `xmasNovelKeyOf`(79-xmas-novel-engine.jsx)が決める。事件の id は出したあと変えない |
| `mh_xmas_novel_guide_v1` | object / `xmasNovelGuideNormalize(null)` | クリスマスのミステリーノベルの「案内つきで読む」(2026-12-01)で買った結末 `{ v:1, bought: { "END-…": { at: 買った時刻(ms) } } }`。ビートP(`mh_rhythm_event_points_v1`)の 5000 の引き落としと、この印は `saveStoredValuesOrRollback` で1つの取引で書く(片方だけ書かれない)。買ってある結末は払わずに何度でも案内つきで読み直せる(二重に引き落とさない)。消す・減らす処理は無い。`mh_xmas_novel_v1`(見た結末・`first`)・`mh_xmas_novel_runs_v1` は変えない(案内つきで答えた問いは、まだ記録が無ければ `first` に f=false として書く。周の記録・ランキングも外れ。すでにある記録は上書きしない)。形の違う値は正規化で捨てる |
| `mh_xmas_novel_through_v1` | object / `xmasNovelThroughNormalize(null)` | 事件簿の「初めから通しで見る」(2026-12-23)の続きの場所 `{ v:1, at: { "END-…": { s: 場面ID, i: 行の番号, c: 章ID } } }`。旗・手がかり・答えは書かず、道筋を初めからたどり直して作る(`xmasNovelThroughAt`)。最後まで見たら、その結末の分を消す。台本が書き直されて道の上に無くなった場所は、初めからに戻る。通しのあいだ `mh_xmas_novel_v1`・`_route_v1`・`_runs_v1` は書かない |
| `mh_xmas_novel_volume_v1` | object / `xmasNovelVolumeNormalize(null)` | クリスマスのミステリーノベル『モンヒロ事件簿』の中だけの音量(台帳 r1126-116) `{ v:1, bgm, se, amb, clock }`(どれも 0〜100 の整数。無い・壊れている・読めない値は 100 = 今までの聞こえ方)。ゲーム全体の音量(`mh_bgm_volume`・`mh_se_volume`)の上に掛ける倍率で、それらのキーは読まない・書かない。事件簿を閉じると倍率は外れる |
| `mh_xmas_special_volume_v1` | object / 無し | クリスマス特別編の中だけの音量 `{ v:1, bgm, se, amb }`(どれも 0〜100 の整数。無い・壊れている値は 50 = `xmasSpecialVolumeOf`・r1223-592)。つまみを動かした時だけ書く。ゲーム全体の音量のキーは書かない。ゲームの音量が 0 の時は鳴らさない |
| `mh_xmas_novel_deaths_seen_v1` | object / `xmasNovelDeathsSeenNormalize(null)` | 事件簿の「遺された影」(見た死の図鑑・r1126-115 追記34)で、一度図鑑に出した死の番号 `{ v:1, ids:['場面ID:人', ...] }`(3000件まで)。「新」の印・目次のふちの灯り・図鑑の並び(見た順)だけに使う。無い・壊れていても全部を「新」として出すだけ。開く判定は `mh_xmas_novel_v1` の `read`・`endings` を読むだけ(書かない) |
| `mh_xmas_novel_ghost_notice_v1` | string(`'1'`) | 事件簿の雪の栞(もしもの道「カノンの亡霊」の解放・r1202-013)を、題の画面か結末の札で知らせた印。`'1'` 以外(無い・壊れている)は「まだ知らせていない」。解放そのものは `mh_xmas_novel_v1` の `endings`(END-G)から毎回数える |
| `mh_card_collection_v1` | object / `cardNormalizeCollection` | MFバトルカードの持っているカード `{ カード番号: 枚数 }`(モンスターカードも同じ表)。枚数は 1〜99。知らない番号は消さずに残す。設計: `docs/spec/CARD_BATTLE.md` 6-1 |
| `mh_card_pvp_penalty_v1` | number(時刻ms) | MFバトルカードのマルチ対戦で、試合の途中で部屋を出た・アプリを閉じたとき、この時刻(3分後)まで部屋に入れない(2026-10-24・91-card-battle-multi.jsx)。無い・壊れた値・過ぎた時刻は「入れる」 |
| `mh_card_chat_prefs_v1` | object / `cardChatNormalizePrefs` | MFバトルカードのマルチと観戦のコメントの設定 `{ free, flow }`(自由文を出すか・観戦のコメントを流すか。2026-10-30・91-card-battle-multi.jsx)。無い・壊れているときはどちらも true。コメントの本文は保存しない |
| `mh_multi_stamps_v1` | object / `normalizeMultiStamps` | マルチのスタンプ(モンヒロビート・MFバトルカード)の持ち物とよく使う枠 `{ v:1, owned:[買った品のid], slots:[{ f:顔, w:言葉 }|null] }`(2026-11-11・39-multi-stamp.jsx)。無い・壊れているときは、はじめの8つ。ビートP交換所で買うときはビートPと同じ取引で保存 |
| `mh_multi_stamp_prefs_v1` | object / `normalizeMultiStampPrefs` | マルチのスタンプの設定 `{ pic }`(届いたスタンプを絵で出すか。2026-11-11)。無い・壊れているときは絵で出す |
| `mh_card_pvp_history_v1` | array / `cardPvpNormalizeHistory` | MFバトルカードのマルチ対戦の履歴(2026-10-27・92-card-pvp-history.jsx)。新しい30試合まで `[{ match, at, room, outcome, reason, turns, verify, foe:{ bid, name, icon, frame, deckName }, foeDeck:{ monsters, cards }|null, foeSeen:[使われた札], myDeck:{ name, monsters, cards }, rating:{ before, after }|null }]`。相手のデッキは封を開けて「合っている」試合だけ。壊れた行は捨てる。端末の中だけ(Supabase に送らない) |
| `mh_card_pvp_fix_20261108_v1` | object `{ at, undone, matches }` | 2026-11-08 マルチが不具合で止まった試合の投了の負けを、`mh_card_record_v1` の `pvp.lose` から1回だけ戻した印(92 の `cardPvpFix20261108Once`・社長の決定)。当てはまる試合が履歴に無い端末も印だけ書く。印があれば二度と当てない。記録と同じ取引で書く |
| `mh_card_replays_v1` | object / `cardReplayNormalize` | MFバトルカードの過去の対戦を見る(リプレイ)の記録 `{ v:1, list:[{ v:1, id(試合の番号), kind:'pvp'|'cpu', at, rules(ルールの版), first, names, foe:{ name, icon, frame, deckName, who }, outcome, reason, decks:[自分, 相手], seeds:[自分, 相手], acts:[[by, 手], …], prints(1手ごとの場の指紋4文字ずつ), fav, turn(最後の番。2026-10-27 に足した項目・無ければ null), level(助手と対戦の難易度。2026-10-27 に足した項目・無ければ null) }] }`(新しい順)。新しい50試合まで・お気に入り10まで(消さない)・合わせて約750KBまで(2026-10-27 に10試合・3つ・150KBから増やした。キーは同じ)。localStorage へは直に書き、いっぱいのときはゲーム全体の保存の失敗に数えず、128KBの空きが残るまで古い試合(★以外)から消す。それでも入らなければその試合だけ残さない。端末の中だけ(送らない)。壊れた1件は捨て、知らない値は既定で補う。マルチは確かめ(`cardPvpVerify`)が通った試合だけ書く。なぞり直して手が当たらない・指紋が合わない所で止め「ここまでしか見られません」(2026-10-27・93-card-replay.jsx) |
| `mh_card_deck_owner_key_v1` | string(16進48文字)/ `cardShareOwnerKey` | MFバトルカードのみんなのデッキ(2026-10-29・95-card-deck-share.jsx)の持ち主の鍵。はじめて登録するときに端末で作る。表 card_deck_entries には md5 の指紋だけを置き、登録し直し・やめる・報酬の受け取りで照らし合わせる。バックアップで引き継ぐ。消すと、その登録を書きかえられなくなる |
| `mh_masmon_pvp_owner_key_v1` | string(16進48文字)/ `masmonPvpOwnerKey` | 助手のマスモンのフレンド対戦(2026-11-11・56-assistant-masmon-pvp.jsx)の持ち主の鍵。はじめて編成を登録するときに端末で作る。表 masmon_pvp_owners には md5 の指紋だけ。無くしても対戦の記録・ランキングは消えない(その端末から登録し直せなくなるだけ)。データ引き継ぎ(mh_ を全部写す)で運ばれる(検査 masmon-pvp-check H)。戻れない人は窓口が masmon_pvp_owners のその人の行だけ消す(毎回社長に確認・2026-11-11) |
| `mh_monsuc_story_skip_seen_v1` | object | お話「モンヒロサクセス 第2話」を本編で飛ばした印と、みゅあの告知(1回だけ)を出した印 `{ v:1, skippedAt, shownAt }`(2026-11-15 ココロ4・60-app.jsx `normalizeMonsucStorySkip`)。壊れていたら「飛ばしていない」扱い。公開の印 `monheroSuccess` が偽のあいだは書かない |
| `mh_monsuc_run_v1` | object | モンヒロサクセスの途中の育成1つ(2026-11-12・回2・56-monhero-success-store.jsx)。`{ v:1, id, s:芯の状態, nick, colors, from, items, used, phase, out, log:[直近20], startAt }`。1つ進むたびに書く。読めない・形が違えば「途中の育成なし」(値は消さない・上書きは新しく始めたときだけ)。公開の印 monheroSuccess(偽) 芯の状態 s には 2026-11-13 から覚醒・超覚醒の `awake`(0〜2)・`awakeTurn`・`aptAwake`・`omen`(前触れ `{ k, turn }` か null)が加わる(読めなければ起きていない)。2026-11-13 から芯の状態 s に `masterySpent`(技id → 熟練の使った量・いまは空)を足す。古い保存は空として読む。2026-12-04 から `wear`(`{ aid:助手id, c:服id }`・`c` が `''` はふだんの服)を足す: β3 の試し(`mh_monsuc_dbg_kiki_v1`)が入で始めた育成だけが持つ、始めたときに着ていた服(`mh_assistant_costume_worn_v1` は読むだけ)。無い・壊れた保存は持たない(絵は今までどおり)。中の `s.rankBeta` は開始時に確定し、β4 は4（計算版 `s.v=10`）。1〜3と未指定の旧記録は従来の計算で復元し、更新時に4へ移さない。。季節の行事の遊びの途中は `out.sea`(足した項目・2026-12-31・`useMsxSeaPlay`)= `{ v:1, id:行事, c:選んだ物, hits:[1回ごとの判定] }`。10月2年目は `k`・`g`(隠れる場所と見つけたか)・`left`(残りms)、3年目は `t`・`n`・`x`・`e`。結果が決まると消える。壊れていれば、はじめから |
| `mh_monsuc_box_v1` | object | モンヒロサクセスの保存枠 `{ v:1, cap, mons:[…], memory:[…] }`(PLAN.md §9)。回3(2026-11-12・56-monhero-success-r3-store.jsx `msxR3Retire`)が引退した子を1体ずつ足す(1体 `{ id:育成のid, species, nick, colors, gen, parents, st:{life,pow,wise,hit,eva,tough}, techs, mast, loy, pop, lv, gt, rank, score, fav, raised, coach, endAt, paid, over, assists:[{id,lv}], titles, from }`・同じ id は足さない・いっぱいなら入れない)。2026-11-13 から覚醒した子に `awake`(1 覚醒・2 超覚醒)と `aptAwake`([零,近,中,遠] 覚醒で上げた間合い適性の段・合計3まで)を足す(無いマスモンは 0・合体円盤石には印を継がない・ランキングの行には送らない)。お別れは `msxR3Farewell`(memory へ)。読めない値は書く前に `mh_monsuc_box_v1_broken` へ写す。2026-11-13 から、熟練の使った量が1つでもある子だけ `mastSpent`(techs と同じ並びの数・あとでポイントに変える分)を足す(足すだけ・無ければ 0)。回2は読むだけ(書くのは回3の引退・合体)。2026-12-04 から引退した子に `scn`(育てたお話の id・足すだけ。無い子は出さない)を足す。詳細の「シナリオ・育てた助手」は `coach` から引く(`msxCoachRows`・無い子は「—」)。壊れていれば空 |
| `mh_monsuc_dbg_fit_v1` | 文字 `'1'` / 無し | モンヒロサクセスのデバッグの試し「アシモンの効き方: 相性(厳しめ)×0.85」の切替の印(2026-11-29・r1126-109 追記10・56-monhero-success-main.jsx)。この端末だけ。`'1'` で次にデバッグの入口から始める育成が芯の `assistFit` で始まり、育成に `afit:1` が付く(ランキングへ送らない)。切ると消す。無い・壊れていれば切 |
| `mh_monsuc_meta_v1` | object | モンヒロサクセスの記録 `{ v:1, team:いつもの編成, items:{持ちこみの数}, runs, picked:{種:選んだ回数}, best, titles, seen, lend, gift }`。回3が `wonCups`(優勝ずみの大会・スキップ用)・`retired`(引退の回数・保存枠の上限)・`best[種]` を足す(ほかの項目は残す)。壊れていれば既定。β4の種別最高と上位3件のみ任意項目 `beta4v11.best` と `beta4v11.best3` に分ける(前の `beta4` は、取り下げた最初のβ4・版10の控え。読まない・消さない)。無ければ空。従来の best・best3 は旧版用に残す。 |
| `mh_monsuc_meta_v1_broken`・`mh_monsuc_box_v1_broken` | any(読めなかった元の値そのまま) | モンヒロサクセス回3(2026-11-12・56-monhero-success-r3-store.jsx)が、`mh_monsuc_meta_v1`・`mh_monsuc_box_v1` が壊れていて読めないとき、上から書く前に元の値を写しておく控え(消さないため・⑦)。読むところは無い |
| `mh_monsuc_techpick_v1` | object | モンヒロサクセスの「被った升で覚える技の選び」(2026-11-14 開発部・公開の印 `monheroSuccess`・r1114-128・131)。`{ v:1, base:{ 種族: { 升: 技id } }, mon:{ マスモンボックスの子のid: { 升: 技id } } }`。升 = `ランク-間合い`(例 `2-1`)で、1つの升に技が2つ以上ある所だけ入る。育成を始めるとき、その種族(合体で生まれた子は箱の子)の分を育成の状態 `techPick`(`mh_monsuc_run_v1` の `s` の新しい項目)へ写し、選ばなかった技は修行の覚える候補から外す。育成中は、その升の技を覚えるまで変えられる。無い・壊れた値は並びの1つ目(育成の `techPick` が無い古い保存は絞らない)。読めない値は `mh_monsuc_techpick_v1_broken` へ写して空で始める。既存のキーの形は変えていない |
| `mh_monsuc_teach_v1` | object | モンサクの「受け継ぐもの」で教える技(2026-11-29 開発部・r1119-005 (3)・β3 の試し)。`{ v:1, mon:{ マスモンボックス/メモモンの子のid: 技id } }`。マスモン・メモモンの詳しい画面で持ち主が選ぶ(デバッグ設定で β3 の形を入にした端末だけに出る)。選んでいない子は「おまかせ(いちばん大きい技)」。箱の保存(`mh_monsuc_box_v1`・`mh_monsuc_assist_v1`)は書き換えない。読めない・壊れているときは空 |
| `mh_monsuc_dbg_uk3_v1` | string | デバッグ専用(2026-11-29 開発部・r1119-005)。`'1'` のとき、デバッグの入口から始める育成を「受け継ぐもの」β3 の形(芯の `uk3:1`)にする。無ければ切(今の公開版と同じ)。`uk3` を持つ育成はランキングへ送らない |
| `mh_monsuc_dbg_mua05_v1` | string | デバッグ専用(2026-12-03 開発部・r1204-003)。`'1'` のとき、デバッグの入口から始める育成でみゅあの褒めを「甘え度と恐れ度が0.5ずつ」にする(芯の `mh05:1`・端数は途中の育成の `amaHalf` に 0/1)。無ければ切(甘え度 +1・今と同じ)。`mh05` を持つ育成はランキングへ送らない |
| `mh_monsuc_dbg_kiki_v1` | string | デバッグ専用(2026-12-03 開発部・r1204-003)。`'1'` のとき、デバッグの入口の準備画面で助手に「あつ」「きき」も選べ、始めた育成の助手の絵を着替えに合わせて固定する(β3 の試し・r1204-005・r1204-009)。無ければ切(みゅあだけ・今の公開版と同じ)。β版で選べない助手の育成はランキングへ送らない 2026-12-04 追記: この切替が入であつで始めた育成は「あつ流アレンジ」(r1204-008)を持つ。芯の育成の記録 `s` に `ar3:1`(印)と `arrN`(使った回数 0〜3)を足すだけ(切・あつ以外・古い育成には項目そのものが無い・読み直しで壊れていれば0)。 |
| `mh_monsuc_dbg_hp3_v1` | string | デバッグ専用(2026-12-04 開発部)。`'1'` のとき、デバッグの入口から始める育成を体力のアシスト β3 の形(芯の `hp3:1`・トレ後回復と体力消費ダウンの効き目 ×0.28)にする。無ければ切(今の公開版と同じ)。`hp3` を持つ育成はランキングへ送らない |
| `mh_monsuc_dbg_aidlook_v1` | string | デバッグ専用(2026-12-04 開発部・r1204-022)。`'1'` のとき、デバッグの入口から開いたモンサクの育成ホームとトレーニングの画面を助手ごとの見た目(案B・56-monsuc-aidlook.jsx)にする。見た目だけで、育成の記録・子・ランキングには何も書かない。無い・`'1'` 以外なら切(今の画面)。この端末の切替の印だけ |
| `mh_monsuc_assist_v1` | object | モンヒロサクセスの「アシスト用の置き場」(2026-11-14 開発部・公開の印 `monheroSuccess`・r1114-124)。`{ v:1, cap:100, mons:[ マスモンボックスの子をそのまま写したもの + keep:{ from:'fuse'(合体の親)|'farewell'(お別れ), at } ] }`。お別れ(`msxR3Farewell` のあと)・合体(箱を書けたあと)のときに写す(同じ id は足さない・100体いっぱいなら入れない)。育成には使えず、育成を始めるときの編成(`mh_monsuc_meta_v1` の `team` の `{assist:id}`)にだけ入る。マスモンボックス `mh_monsuc_box_v1` の形は変えない・別枠で数える。読めない値は `mh_monsuc_assist_v1_broken` へ写して空で始める。画面の置き場から外すと消える |
| `mh_monsuc_fav_v1` | string[] | マスモンボックス(モンサク)でハートを付けたマスモンの id の並び(2026-11-14 開発部・56-monhero-success-mm.jsx)。ハートの子はお別れで選べない。読めない値は空の並びとして扱う(`msxMmNormFav`)。最大200件。公開の印 `monheroSuccess` の後ろ |
| `mh_monsuc_box_view_v1` | object | マスモンボックス(モンサク)の一覧の見せ方 `{ label: 顔の下に出す物('power'/'grade'/'name'/'lv'/'species'/'gen'/'coach'), sort: 並べ替え('new'/'power'/'grade'/'lv'/'species'/'name') }`(2026-11-14 開発部・56-monhero-success-mm.jsx)。読めない値は既定 `{ label:'power', sort:'new' }`(`msxMmNormView`)。端末だけ・ランキングに送らない |
| `mh_monsuc_tech2_migrated_v1`・`mh_monsuc_run_v1_pre_tech2`・`mh_monsuc_box_v1_pre_tech2` | object(印 `{ at, run, box }`)/ any(写した元の値そのまま) | 技表の第2版(技 id が変わる。2026-11-13 キズナ・開発部)が入って初めてモンサクを開いたとき、古い技 id を含む `mh_monsuc_run_v1`・`mh_monsuc_box_v1` を1回だけそのまま写したもの(56-monhero-success-store.jsx `msxTech2Backup`)。元のキーは書き換えず、読むたびに `ASSISTANT_MASMON_TECHS.canon` で新しい id へ読み替える。印があれば二度は写さない。読むだけで、ゲームは使わない(戻すときの控え) |
| `mh_monsuc_run_over_v1` | object | モンヒロサクセスの能力の上限アップ(2026-11-15 開発部・r1115-103)の控え。`{ id:途中の育成のid, cap:{ life,pow,wise,hit,eva,tough:上限(999〜99,999) }, over:{ 能力: 999 を超えた分 } }`。途中の育成 `mh_monsuc_run_v1` の `s.cap`(始めたときに決めた上限・新しい項目)と 999 を超えた能力を、古い版で開いて 999 に丸められても戻せるように書く(`56-monhero-success-store.jsx` の `msxSaveRunNow`・読むのは `msxReadAll`。同じ育成の id のときだけ使う)。無い・壊れているときは使わない(上限 999 のまま)。マスモンボックスの子は `st` が本当の値(99,999 まで)で、999 を超えた分を `stOver` に控える(新しい項目) |
| `mh_monsuc_run_gone_v1` | array | モンヒロサクセスの終わった育成(やめた・引退・ゲームオーバー)の id の一覧(新しい50件・2026-11-15 開発部・r1115-171)。`msxClearRun` が途中の育成 `mh_monsuc_run_v1` を消す前に足す。`msxSaveRunNow` は、保存が無いときにこの一覧にある育成を書かない(消したあとの古い画面・別のタブからの保存で育成を書き戻さない)。無い・壊れているときは空として読む。あわせて `mh_monsuc_meta_v1` に `retiredIds`(成績を反映した育成の id・新しい300件。足すだけ)を持ち、引退の再試行で引退回数・ベストを二重に数えない。`retiredIds` が無い古い meta は、マスモンボックスに居る子を反映済みとして読む |
| `mh_monsuc_record_beta4_v2` | object / 空の記録帳 | β4(計算の版11から)の育成記録。旧版の `mh_monsuc_record_v1` と同じ形式で直近200件、通算と種別最高を別に集計。旧版・版10からの移行なし。印 `monsucBeta4`(いまは切)の後ろ |
| `mh_monsuc_record_beta4_v1` | object | **控え。** 2026-12-21 に取り下げた最初のβ4(計算の版10)の育成記録。画面では読まない・消さない。版10の続きを引退させた時だけ足す |
| `mh_monsuc_rank_pending_beta4_v1` | object[] / 空配列 | β4専用の登録待ち。送信前に保存し、β4の入口だけへ再送する。β1〜3用の待ち行列と混ぜない。 **2026-12-22 大型アップデートで再開する作り(印 `monsucBeta4`・いまは切)。最初に取り下げたβ4(計算の版10)の分は読まない・送らない・消さない(控え)。** |
| `mh_monsuc_rank_sent_beta4_v1` | string[] / 空配列 | β4で登録済みの育成ID（直近50件）。旧版の送信済み履歴はそのまま。 **2026-12-22 大型アップデートで再開する作り(印 `monsucBeta4`・いまは切)。最初に取り下げたβ4(計算の版10)の分は読まない・送らない・消さない(控え)。** |
| `mh_monsuc_rank_sent_v1` | string[](新しい50件)/ `monsucRankSentList` | モンヒロサクセスの総合力ランキング(2026-11-12・56-monsuc-rank.jsx)へ送れた育成の id(`持ち主の番号-英数字`)。二重に送らない印と「自分の行」の見分けに使う。無い・壊れている → 空。保存枠 mh_monsuc_box_v1 は読み書きしない |
| `mh_monsuc_memento_v1` | object `{ v:1, got:{ 品のid:もらった回数 }, by:{ 品のid:最後に数えた育成のid } }` | モンヒロサクセスの季節の行事の記念の品(2026-12-31・56-monsuc-memento.jsx `msxMemoKeep`)。育成をまたいで足すだけ。効き目は育成の中だけで、ここは飾りの記録。同じ育成では1回しか数えない(`by`)。書く直前に読み直して足す(窓が2つでも前の品は消えない)。読めなかった時・形が違う時は書かない。知らない id と新しい版の項目は消さずに書き戻す |
| `mh_monsuc_event_seen_v1` | object `{ v:1, ch:{ 選択肢id:1 }, ev:{ 出来事id:1 } }` | モンヒロサクセスの見た出来事と選んだ選択肢(2026-11-13 開発部・56-monsuc-dex.jsx `msxSeenMark`)。育成をまたいで足すだけ。出来事の選択肢の「ℹ」詳細(選んだことのある選択肢だけ効果を出す)とイベント図鑑の ◯/◯ が読む。出来事id は表の id・`story.<助手>.ep1〜4|special`・`issa`・`aw.awake|aw.super`、選択肢id は 出来事id + `.` + 選択肢。読めない値は空として扱い、消さない。任意の `ends` は確認した助手第4話の結末ごとに1。無ければ空。ch から旧版の結末を推測しない。 |
| `mh_monsuc_beta_v1` | object `{ v:1, seen:{ 場面の名前:1 } }` | モンヒロサクセスのβ版の話(はじめて開いたとき・はじめての育成を終えたとき)と、最初の1回だけのみゅあの説明(prep・turn・train・result・rest・shugyo・cup・match・rematch・event・awake・retire)を見た印(2026-11-13 開発部・56-monsuc-beta.jsx `msxBetaMark`)。育成をまたいで足すだけ。読み込みは `msxBetaNorm`(知らない名前は捨てる)。無い・壊れているときは「まだ見ていない」として説明がもう一度出るだけ。公開の印 `monheroSuccess` の後ろ |
| `mh_monsuc_arena_bg_v1` | string `'arena'` / `'stadium'` | モンヒロサクセスの試合の場(MsaStage)の背景の選び方(2026-11-14 バトル部・56-monhero-success-arena.jsx `msaBgRead`/`msaBgWrite`)。`arena`=闘技場(既定)・`stadium`=前からの会場の絵。試合の下の「背景」ボタンで書く。助手マスモン対戦βの観戦も読む。無い・知らない値は闘技場として読み、消さない |
| `mh_monsuc_arena_ctl_v1` | string `'manual'` / `'auto'` | 試合の操作の選び方(2026-11-14 バトル部・56-monhero-success-arena.jsx `msaCtlRead`/`msaCtlWrite`)。モンサクの大会の試合(MonsucArena)と助手マスモン対戦βで共通。`manual`=手番ごとに技を選ぶ(既定)・`auto`=オート。試合の下の「手動/オート」ボタン・β の準備の「操作」・手動の帯の「オートにする」で書く。無い・知らない値は手動として読み、消さない。β の前の設定 `mh_assistant_masmon_battle_v1` の `set.ctl` は読まず、消さない(確かめでは書かない) |
| `mh_monsuc_bout_perf_v1` | array(新しい順に12件まで) | デバッグ設定の「モンサクの試合の重さ比べ」の結果(2026-12-23・56-monsuc-boutperf.jsx)。`{ at, build, runs:[{ mode:'old'|'new', match?, sec, base, first, body, hid? }] }`。`match` = 流した試合の id(無い行は見本の試合)。`first`・`body` = 始まり2秒とその後の1コマの間隔 `{ n, avg, over, late, lateOver, stall, max }`。読み込みは配列でなければ空。育成・試合の計算は読まない。消えても困らない |
| `mh_monsuc_bout_perf_run_v1` | object `{ turn, all, at }` | 「モンサクの試合の重さ比べ」を流している途中の印(2026-12-23・56-monsuc-boutperf.jsx)。何回目かを書き、最後まで流れるか「やめる」で消す。残っていれば、途中で落ちたか読み直しになったと知らせる。無い・壊れているときは知らせない。消えても困らない |
| `mh_monsuc_arena_ctl_run_v1` | object `{ id, ctl }` | モンサクの大会の試合の操作(手動/オート)を「その育成の中だけ」覚える(2026-11-14 バトル部・56-monhero-success-arena.jsx `msaCtlRunRead`/`msaCtlRunWrite`)。`id`=育成(run)の id・`ctl`=`'manual'`/`'auto'`。育成の id が違う(新しい育成)・無い・壊れているときは `manual`。前のキー `mh_monsuc_arena_ctl_v1` は消さず、モンサクの試合はもう読まない(助手マスモン対戦βは今までどおり使う) |
| `mh_msx_find_v1` | object `{ day, n, last:{ 助手:居場所 }, pending:[{ item, kind, who, line }](5件まで) }` | 助手ライフの拾い物・贈り物(2026-11-14 ナカヨシ・56-assistant-life-finds.jsx)。その日に手に入った数 `n`(1日2個まで・`day` が変われば0から)、前回の時間帯の助手の居場所 `last`、まだ見せていない知らせ `pending`。手に入った物は `mh_monsuc_meta_v1` の `items` に +1 するだけ(ほかの項目は残す)。読み込みは `assistantLifeFindNorm`(無い・壊れているときは空)。公開の印 `monheroSuccess` が偽のあいだは読み書きしない |
| `mh_monsuc_rank_queue_v1` | object[](5件まで)/ `monsucRankQueue` | 同じランキングへ送れなかった1件ずつの中身(電波・混雑)。開いたときに `monsucRankFlush` が1件ずつ送り直し、送れたら外す。形・上限で断られたものは積まない。無い・壊れている → 空 |
| `mh_monsuc_rank_pending_v1` | object[](50件まで)/ `monsucRankPendingList` | 同じランキングの登録待ち(2026-11-16・56-monsuc-rank.jsx)。送る前に必ずここへ書くので、鍵・ブリーダーIDが取れない・通信が落ちる・送信中にアプリを閉じても残る。1件 = 送る中身 + `raw_id`(育成の id)。`run_id` は送る瞬間に作る(移行で来た分以外は null)。送れたら・形/上限/鍵で断られたら外す。無い・壊れている → 空 |
| `mh_monsuc_rank_pending_migrated_v1` | boolean/ `monsucRankMigrate` | `mh_monsuc_rank_queue_v1` から `mh_monsuc_rank_pending_v1` への一度きりの移行が済んだ印(2026-11-16)。queue_v1 は消さない。無い → まだ移行していない |
| `mh_card_rented_deck_v1` | object / `cardRentedNormalize` | MFバトルカードのみんなのデッキで借りているデッキ(2026-10-29・95-card-deck-share.jsx)。1組だけ `{ ownerId, name, icon, frame, version, deckName, deck:{monsters, cards}, at }`・返すと null。助手と対戦のデッキ選び(87)に並ぶ。マルチでは使えない。壊れた値は「借りていない」 |
| `mh_card_deck_reward_v1` | array / `cardShareNormalizeClaims` | MFバトルカードのみんなのデッキの報酬を、端末のビートPに足した日の一覧(2026-10-29・95/84)。`['2026-10-29', …]`・新しい60日まで。サーバ(card_deck_rewards)で受け取った日のうち、ここに無い日だけを足す(二重に足さない・端末の保存に失敗しても次に開いたときに足し直せる)。壊れた値のときは何も足さない |
| `mh_card_tour_claimed_v1` | array / `cardTourNormalizeClaimed` | MFバトルカード大会のごほうびを受け取った記録(2026-10-30・99/84)。`[{ id, place, point, at }]`(ごほうびはビートPだけ)・新しい100件まで。サーバ(card_tournament_claim)が1回だけ渡したごほうびのビートPを、この記録と同じ取引で足す。ここにある大会は「受け取りました」と出す。壊れた値のときは何も足さない |
| `mh_card_tactics_v1` | object / `cardNormalizeTactics` | MFバトルカードの戦術カード(2026-10-29・82-card-tactics-core / 96-card-tactics.jsx)`{ v:1, own:{ カードid: 枚数 }, frames:{ base:[メイン,サブ1,サブ2], breeder:[行], mons:[[行]×3] }, shards(かけら), tickets(引く券), pulls(引いた回数), dry(SRが出ないまま引いた回数・天井) }`。行は `{ c(条件), a(行動), on, sp(種族) }`。はじめに配る10枚は保存に無くても持っている扱い。知らないカードidは消さずに残す。壊れた値は空。`CARD_SAVE_KEYS` には入れない(デバッグの記録の消去で消さない) |
| `mh_card_tactics_by_deck_v1` | object / `cardTacticsDeckNormalize` | デッキごとの戦術カード(2026-11-02・96-card-tactics.jsx)`{ v:1, decks:{ デッキのid: { frames, aces, at } } }`・新しい40組まで。覚えていないデッキは `mh_card_tactics_v1` の frames から始める(共通のキーは「最後に使った物」のまま両方に書く)。はじめて書くときだけ、ほかのデッキにも書く前の共通の frames を入れる(キーがあれば二度と走らない) |
| `mh_card_auto_reward_v1` | object / `cardAutoRewardNormalize` | オートで挑む(ほかのブリーダーの登録デッキ)のごほうびの回数(2026-11-02・96-card-tactics.jsx)`{ v:1, day:'YYYY-MM-DD'(日本の日付), n }`。日付が今日でなければ0回。1日はじめの3回だけごほうび(手の半分)。壊れていたら0回の扱い |
| `mh_day_reset_20261107_v1` | boolean(一度きりの印) | 2026-11-07 の一度きりの戻しを済ませた印(17-release-changelog-login-missions.jsx の `runDayReset20261107`)。4時そろえ(#4679)の切り替えの夜に0時区切りで書いた「11/7」が今日の分として残ったため、11/7(朝4時区切り)のあいだに1回だけ、`mh_card_daily_v1`・`mh_card_level_v1`・`mh_rhythm_rank_v1` の `day` と `mh_daily_masu_advice_date_v1` が 11/7 なら 11/6 に書き換える(日付だけ。中身はそのまま)。先に立ててから書き換えるので二重に戻さない。ほかの日は読むだけで何もしない |
| `mh_card_cup_wallet_v1` | array / `[]` | MFバトルカード個人杯のごほうび・参加費の印(2026-10-31・99-card-cup-prize.jsx)`[{ cup, kind:'prize'|'fee'|'claim', item, amount, nonce, state, at, card?, gift?, items? }]`(新しい200件まで。終わった物から落とす)。預ける: 持ち物を減らすのと同じ取引で `sending` を書き、サーバの返事で `held`(預けた)か `returned`(戻した)。受け取る: `claiming`(nonce を決めた)→ `claimed`。サーバは nonce ごとに1回だけ数え、受け取りは最初の nonce にだけ中身を返す。壊れていたら書かない(持ち物を足しも減らしもしない) |
| `mh_card_tactic_use_v1` | object / `cardTacticUseNormalize` | MFバトルカードの戦術カードを、登録の一覧から入れた回数 `{ v:1, used:{ [カードid]: 回数 } }`(一覧の「よく使う順」。2026-10-31・97-card-tactics-screen.jsx)。無い・壊れているときは空。知らないカードidと0以下の数は捨てる |
| `mh_card_level_v1` | object / `cardNormalizeLevel` | MFバトルカードのレベル(2026-10-29・96-card-tactics.jsx)`{ v:1, xp, day, dayWin, got:[引く券を配ったレベル] }`。上限なし・全員 Lv1 から(今の戦績からは起こさない)。対戦の結果と同じ取引で足す(84)。公開前はデバッグの人だけ入る。壊れた経験値は0。`got` で引く券を二度配らない。`CARD_SAVE_KEYS` には入れない |
| `mh_card_share_guide_seen_v1` | `true` のみ | MFバトルカードの対戦の入口で、助手が「フリー対戦」と「デッキ登録」を一度だけ知らせる案内を閉じた印(2026-10-30 公開・84)。無い・読めないときは案内を出す(読めなかったときは出さない) |
| `mh_card_first_glow_v1` | `true` のみ | MFバトルカードをはじめて開いたとき、最初に押す「対戦」を光らせる案内を終えた印(2026-11-12 公開・84)。「対戦」を押すと立つ。無い・読めないときは、スターター受け取り済み・練習試合済み・コンピューター戦もマルチも0戦のときだけ光らせる(前から遊んでいる人には出さない) |
| `mh_card_decks_v1` | object / `cardNormalizeDecks` | MFバトルカードのデッキ `{ active, decks:[{ id, name, monsters:[3], cards:[50] }] }`(5つまで)。持っていないカードが入っていても消さない |
| `mh_card_point_v1` | number / `cardNormalizePoint` | MFバトルカードのカードポイント(**2026-10-26 から読まない**。カードポイントをやめてビートPにした・社長。キーは消さずに残す。カードの支払い・受け取りはビートPの `mh_rhythm_event_points_v1`。`CARD_POINT_STORE_KEY`) |
| `mh_card_points_to_beatp_migrated_v1` | `true` のみ | 前のカードポイント(`mh_card_point_v1`)の残りをビートPへ1回だけ移した印(2026-10-26 社長)。印とビートPを1つの取引で書く(`cardMigratePointsOnce`)。`CARD_SAVE_KEYS` には入れない(デバッグの記録の消去で消えて二重に足されないように)。`tools/card/card-point-migration-check.js` |
| `mh_card_starter_v1` | object / `cardNormalizeStarter` | スターターを受け取った一度きりの印 `{ kit, at }`。ある人には二度と配らない(`cardGrantStarter`) |
| `mh_card_daily_v1` | object / `cardNormalizeDaily` | MFバトルカードの今日の記録 `{ day(JST), cpuPoint, pvpPoint, firstWin, foes }`。日が変われば 0 に戻る |
| `mh_card_record_v1` | object / `cardNormalizeRecord` | MFバトルカードの戦績 `{ cpu:{win,lose,surrender}, pvp:{win,lose}, beaten:{助手id:true}, recent:[30件], byLevel:{win:{難易度:数},lose:{…}}, rank:{ total:{難易度:勝ち}, week:{key:月曜の日付, wins:{…}}, streak:{now,best} } }`。byLevel・rank は 2026-10-24 に足した項目(無い人は 0 で補う)。rank はランキングに数えてよい対戦(公開後・デバッグでない人)だけを数える(`cardRecordAfter`) |
| `mh_card_record_detail_v1` | object / `cardNormalizeRecordDetail` | MFバトルカードの記録をくわしく(2026-10-27。記録の画面の「全体」「助手ごと」「マルチ」)。`{ v:1, seeded, foes:{助手id:{win,lose,surrender,now,best,fastest,levels}}, wins:{n,turns,fastest}, day:{key,win}, decks:{id:{name,n}}(20まで), mons:{番号:数}, moves:{番号:回数}, quick, pvpBest }`。助手と対戦の精算と同じ取引で足す(90 の `cardRecordDetailEntry`)。`seeded` … はじめて書くときに `mh_card_record_v1` の最近の30戦から助手ごとの数を1回だけ起こした印(二度は足さない)。`mh_card_record_v1` は書き換えない・Supabase へは送らない |
| `mh_card_cpu_unlocked_v1` | object / `cardNormalizeCpuUnlocked` | コンピューター戦の難易度を開いた印 `{ hard, expert, master }`(EASY・NORMAL は最初から) |
| `mh_card_tutorial_v1` | object / `cardNormalizeTutorial` | MFバトルカードの練習試合(チュートリアル)の印 `{ done, skipped, rewarded, at }`。`rewarded` があれば 100 ビートPを二度と渡さない(`cardTutorialFinish`) |
| `mh_card_pack_pity_v1` | object / `cardNormalizePity` | MFバトルカードのパックの天井 `{ パックid: キラなしで開けた数 }`。2026-10-25 に8弾(p1〜p8)へ作り直した。以前の w1〜w4・hybrid の数も消さずに残す(知らないパックid・数でない値は捨てる。89-card-pack.jsx) |
| `mh_card_pack_pity_split_v1` | boolean | 以前の4弾(w1〜w4)の天井の数を、新しい8弾へ1回だけ写した印(w1→p1〜p3 / w2→p4・p5 / w3→p6 / w4→p7・p8。新しい弾に数があれば上書きしない。89 の `cardSplitPity`・60 の buyCardPacks) |
| `mh_card_shop_v1` | object / `cardNormalizeShop` | マーケットで買った選ばなかったスターターキットの印 `{ starters:{ キットid: 時刻 } }`。印があるキットは二度と買えない(`cardBuyStarter`) |
| `mh_card_gacha_points_v1` | number / `cardNormalizeGacha` | MFバトルカードのガチャポイント(2026-10-27)。ブースターパック1つで +10(パックを買う保存と同じまとまりで1回だけ足す)。上限なし。500で `cardExchangeCatalog` がカタログ1冊にかえる(500減る・あまりは残る)。無い・壊れていたら 0。公開前に買ったパックの分は入れない |
| `mh_card_catalogs_v1` | number / `cardNormalizeCatalogs` | 持っているバトルカードカタログの冊数。`cardUseCatalog` が1冊減らして、選んだカードを `mh_card_collection_v1` に1枚足す(持てる数いっぱいのカードは選べない)。無い・壊れていたら 0 |
| `mh_card_weekly_reward_v1` | array / `cardNormalizeWeeklyClaims` | MFバトルカードの週間報酬(2026-10-29)を受け取った週の一覧 `['card_weekly_2026-11-02', …]`(新しい30件まで)。もらえる物が無かった週も入れる(次から問い合わせない)。配列でない(壊れている)ときは何も配らない。順位はサーバーの表 `card_battle_week_v1`(週+人で1行)から数える。2026-11-02 より前の週は配らない |
| `mh_card_top_assist_v1` | object | MFバトルカードのトップの助手の出し入れ `{ modeSelectArt, modeSelectComment }`。無い・壊れていたら両方ON |
| `mh_card_rank_sync_v1` | string | MFバトルカードのランキング(表 `card_battle_ranks_v2`。無い環境では旧表 `card_battle_ranks`)へ最後に送った行の中身。同じなら送り直さない(90-card-rank.jsx) |
| `mh_card_bgm_v1` | object / `normalizeCardBgm` | MFバトルカードのBGM `{ top: 曲id(トップ画面・2026-10-26 に足した項目), cpu: 'auto'(相手の助手に合わせる)か曲id, pvp: 曲id }`。オプションで曲を選んだときだけ書く。無い項目・知らない曲idは既定(top `atsu_cup_theme` = MF × ICHIKA MIX・cpu `auto`・pvp `ichika_battle`)へ。選んだ人の値は書き換えない |
| `mh_card_cpu_playlist_v1` | object / `cardNormalizeCpuPlaylist` | MFバトルカードの助手と対戦の曲の並び `{ v:1, assistants:{ 助手id: [曲id 1〜5] } }`(2026-10-26)。オプションで直したときだけ書く。無い・壊れていたら助手ごとの曲1つ。知らない助手・知らない曲・同じ曲の2つ目・6曲目からは落とし、0曲になった助手は既定の1曲。これがあれば助手と対戦では `mh_card_bgm_v1` の `cpu` を使わない(そちらは消さない・書き換えない) |
| `mh_card_cpu_open_v1` | object / `cardNormalizeCpuOpen` か `null` | MFバトルカードの助手と対戦の、いま遊んでいる試合の印 `{ id, who, level, rankable, at, beat, facts:{ ownTurns, kos } }`。始めたときに書き、ふつうに終わったら結果と同じ取引で `null` にする。残っていて `beat` が15秒より古ければ、次に開いたときに投了として数えて `null` にする(2026-10-26 社長「負け扱いにする」。84-screen-card-battle.jsx)。壊れていたら数えずに `null` |
| `mh_card_life_reward_v1` | object / `cardLifeRewardNorm` | カード部屋にいる助手と対戦したときの 1.5倍を使った回数(2026-11-08 社長・84-screen-card-battle.jsx)`{ slot: 時間帯の通し番号(assistantLifeSlotAt().abs), used: { 助手id: 回数 } }`。1つの時間帯で助手1人につき1回まで。読むときに slot が今と違えば空(助手たちが動く時間に数え直し)。数えるのは 1.5倍で本当に増えた試合だけで、結果と同じ取引で書く。保存のほうが新しい時間帯なら書かない。壊れた値・数でない値は無視 |
| `mh_card_last_level_v1` | string / `CARD_LEVEL_ORDER` に入っているか確かめる | MFバトルカードの助手と対戦で前に選んだ難易度('easy'〜'master')。難易度を押したときに書き、相手えらびを開いたときの最初の位置にする。無い・壊れている・まだ開いていない難易度ならイージー(2026-10-29) |
| `mh_card_start_level_v1` | string / `cardNormalizeStartLevel` | MFバトルカードの設定「助手と対戦の最初の強さ」。'last'(前に選んだもの・既定)か 'easy'〜'master'。無い・壊れているときは 'last'。選んだ強さがまだ開いていなければ、開いている中でいちばん近い強さ、それも無ければ EASY(2026-10-29) |
| `mh_card_settings_v1` | object / `normalizeCardSettings` | MFバトルカードの演出 `{ speed: 'normal'|'fast', autoPass: 真偽 }`。無い人は ふつう・自動パスON |
| `mh_card_pack_fx_v1` | string / `cardPackFxOn`('OFF' のときだけ切る) | MFバトルカードのオプション「パックを開ける演出」(2026-10-31)。'ON'(強め)か 'OFF'(短め)。無い・壊れていたら強め。見た目だけで、出るカードは変わらない |
| `mh_card_ai_talk_v1` | object / `cardNormalizeAiTalk` | MFバトルカードの助手のおしゃべり(AI)の入/切 `{ on: 真偽 }`(2026-10-25)。無い・壊れていたら入。呼べるのは公開の印かデバッグ端末だけ(83-card-battle-talk-ai.jsx) |
| `mh_card_ai_recipe_v1` | object / `cardNormalizeAiRecipe` | MFバトルカードの助手の3つのデッキ(2026-11-08)。`{ v:1, day, perWho: { 助手id: { met, gamesSince, slotsDone, decks: { attack/guard/normal: { plan, name, line, at, ai } } } } }`。plan は 82 の `cardAiPlanClean` を通す。無い・壊れていたら空(今の組み方)。日付が変わると slotsDone だけ0に戻す。公開の印 `cardGrowStyle` が偽のあいだは読み書きしない 2026-11-08 推し・好き・素顔に作り直してからは**読むだけ**(v2 が無い端末で、会った印・10戦の数・その日の枠の数を引きつぐ。書きかえない・消さない) |
| `mh_card_ai_recipe_v2` | object / `cardNormalizeAiRecipe2` | MFバトルカードの助手の推し・好き・素顔のデッキ(2026-11-08)。`{ v:2, day, perWho: { 助手id: { met, gamesSince, slotsDone, decks: { oshi/suki/yoso/honne: { plan, name, line, at, since, ai } } } } }`。無い・壊れていたら空(v2 が無いときだけ v1 から会った印・10戦の数・枠の数を引きつぐ)。知らない助手・知らない枠は捨てる。方針は `cardAiPlanClean` を通す。名前12字・ひとこと60字。日付が変わると枠の数だけ0 |
| `mh_card_ai_deck_history_v1` | object / `cardNormalizeAiHistory` | 助手の「これまでのデッキ」(2026-11-08)。`{ v:1, perWho: { 助手id: [{ id, slot, name, plan, spec: { lead, avoid, keep, free, style }, monsters, top, from, to }] } }`。組み直しで名前が変わったときだけ1つ足す。助手ごとに新しい順で10個まで(11個目で一番古いものが消える)。壊れた1つは捨てる |
| `mh_card_ai_deck_wish_v1` | object / `cardNormalizeAiWish` | 遊ぶ人が助手に出したデッキの提案を、もう使ったかの印(2026-11-08)。`{ v:1, used: { 助手id: ['推し・好き・素顔の id:YYYY-MM-DD:提案の型と名前の指紋', …] } }`(前の形 `id:YYYY-MM-DD` も読む。同じ日に同じ顔へ別の提案をしても、1回ずつ使う)。助手ごとに新しい20個まで。無い・壊れていたら空(=まだ使っていない)。`fought: { 助手id: [デッキの名前, …] }` は、提案の名前のデッキと初めて戦った印(VS の台詞を1回だけにする。無ければ足すだけ)。提案そのものは助手部の保存にある |
| `mh_card_ai_deck_v1` | object / `cardNormalizeAiDeck` | 助手のデッキを AI で組むかの入/切 `{ on: 真偽 }`(2026-11-08)。無い・壊れていたら入。切なら AI に聞かず、型の中の揺らぎで組み直す |
| `mh_raid_jack_frame_gift_v1` | object / `null` | プロフィールフレーム「ハロウィン・妖」をギフトで届けた印(`{ at, frameId }`・2026-10-20)。レイドで大王まで倒せたときの終章を見た参加者へ1回だけ届けるため。ギフトの一覧(`mh_gifts`)は古いものから消えるので、二重に届けないためにこの印を持つ。ギフトと同じ取引で保存する |
| `mh_raid_jack_ending_replay_v1` | object / `null` | ハロウィン・ナイトの終章を一度だけ流し直した印(`{ at }`・2026-11-01)。終章にソラシドのセリフを足したあと、見終えた人へ前に見た方の終章を1回だけ流すため。終章をはじめて見た人も、見終えたところで立てる。終章を見た印(`mh_rhythm_event_story_v1`)と大王のフレームのギフトには触らない。`RAID_JACK_ENDING_REPLAY_READY` が真になるまで読みも書きもしない |
| `mh_sorashido_gift_v1` | object / `null` | ソラシドの沖縄のおみやげ(10,000ビートP)をギフトで届けた印(`{ at, beatPoints }`・2026-10-27)。ソラシドの加入のお話を見終えた人へ1回だけ届けるため。ギフトの一覧(`mh_gifts`)は古いものから消えるので、それだけでは二重を防げない。イベント回想で見直しても届かない |
| `mh_corrupt_<元のキー>_v1` | string | 保存の JSON が壊れていて読めなかったときの、壊れた元の文字列の控え(2026-10-27)。読み込み(storeGet)が見つけたときに1回だけ書く(すでにあれば書かない)。元のキーは既定値で読まれ、作り直して書く所でそのまま上書きされるため、手で直せるよう残す。ゲームはこのキーを読まない |
| `mh_assistant_bond_rewards_v1` | object / `null` | 助手の仲良し度の節目(Lv22・25・28・30)のごほうびを、**最初の量**(`ASSISTANT_BOND_LEVEL_REWARDS_V1`)で届けた印(`{ 助手のid: [22, 25, ...] }`・2026-10-21 #3241)。量を上げたあと(下の v2)は書かず、読むだけ。この印がある節目には、今の量との差のぶんだけを追加で届ける |
| `mh_assistant_bond_rewards_v2` | object / `null` | 助手の仲良し度のLvごとのごほうび(Lv2〜30・`ASSISTANT_BOND_LEVEL_REWARDS`)を**今の量**で届けた(または最初の量との差を届けた)印(`{ 助手のid: [2, 3, ...] }`・2026-10-21)。助手ごとに各Lv1回。ギフトの一覧(`mh_gifts`)は古いものから消えるので、二重に届けないためにこの印を持つ。ギフトと同じ取引で保存する。起動時に、もう越えているLvのぶんをまとめて届ける |
| `mh_assistant_partner_v1` | object | 助手の解放(2026-11-11)。`{ v:1, mode:'all'\|'earn'\|null, first, unlocked:[助手id], noticed:[助手id] }`。すでに遊んでいた人は読み込みで一度だけ `mode:'all'`(全員が助手のまま・二度と判定しない)。はじめての人は助手えらびで `mode:'earn'`・`first`・`unlocked:[first]`。アシストカードを40回使うと `unlocked` に足す(消さない)。`noticed` は解放の演出を見た助手。読むときは `normalizeAssistantPartner`(18-assistant-partner.jsx)。壊れた値・無い値は「判定前」= 全員選べる |
| `mh_assistant_card_uses_v1` | object | 助手のアシストカードをモンヒロバトルで使った回数 `{ 助手id: 回数 }`(2026-11-11)。プレイヤーが切った分だけ(オート・クイックも含む・AIコピーとデバッグ戦は除く)。全員数える。読むときは `normalizeAssistantCardUses` |
| `mh_raid_jack_boss_down_v1` | object / `null` | レイドの大王ジャックが(みんなで)倒されたのを見た印(`{ at }`・2026-10-20)。フレーム「ハロウィン・恐」をマーケットで買えるようにする条件。倒されたことは取り消されないので、一度見たら持っておき、サーバーへ届かないときも使う |
| `mh_raid_jack_guide_seen_v1` | boolean / `false` | レイド画面を開いた最初の1度だけ出す、画面のなかの案内(助手の吹き出し)を見たか。新しく足したキー。既存のキーには触らない |
| `mh_underworld_tab_seen_v1` | `true` のみ | 難易度選択の「冥界」タブ(冥界チャレンジ・ETERNAL クリアで解放)を一度でも開いた印(2026-11-01・新しく足したキー)。立つまでタブに NEW を出す。無い・読めないときは「まだ」。極限の記録・ランキングのキー(`mh_extreme_*`・`ExtremeINFERNO` など)はそのまま使い、名前も中身も変えない |
| `mh_raid_jack_unused_hs_<難易度>` など | number / `0` | **実際には書かれない**保険のキー(`modeKeyPrefix`)。ジャック戦は記録を書かないが、万一書いても通常のタクティクスの自己ベスト(`mh_tactics_*`)と同じキーを指さないように、別の接頭辞へ逃がしてある |
| `mh_masu_lock_rebirth_v1` | string[] / `[]` | マスモンの転生ロックのIDの並び(2026-10-01)。転生ロックの子は転生できない。お気に入り(`mh_masu_locked_v1`)とは別々に付け外しできる。壊れた値は「ロックなし」。`mh_masu_mons` には書かない |
| `mh_changelog_seen` | string / `''` | 最後に既読にした更新日時 |
| `mh_onboarded` | boolean or null | 初回プロフィール誘導完了 |
| `mh_kiki_intro_seen_v1` | boolean / `false` | きき加入の会話を見たか。既存プレイヤーへ1回だけ流すための判定に使う |
| `mh_momosuke_intro_seen_v1` | boolean / `false` | ももすけ登場の会話を見たか。**これが立っている＝ももすけを助手に選べる**。本編で見ても、プロフィールの回想から先に見ても同じように立つ。新規プレイヤーは助手選択を通る時点で立てる |
| `mh_monhiro_beat_preopen_new_player_campaign_v1` | boolean / `false` | 新規プレイヤーキャンペーンを配布済みか。詳細は第3章 |
| `mh_rhythm_grand_open_gift_v1` | boolean / `false` | モンヒロビート本オープン記念の全員向けギフト(ダイヤ1,000万ほか)を配ったか(2026-11-07)。本オープンの印 `rhythmGrandOpen` が真になってからの起動で1回だけ配り、`true` を立てる。本オープンのあとに始めた人は新規キャンペーン(本オープン記念)を受け取るので、オンボーディングの完了時にも `true` を立てる(二重に配らない) |
| `mh_hs_<難易度>` | number / `0` | 端末ハイスコア（チャレンジ） |
| `mh_attempts_<難易度>` | number / `0` | 挑戦回数 |
| `mh_clears_<難易度>` | number / `0` | 完走回数（チャレンジ） |
| `mh_highest_wave_<難易度>` | number / `0` | 最高到達WAVE（チャレンジ） |
| `mh_quick_hs_<難易度>` | number / `0` | 端末ハイスコア（クイック） |
| `mh_quick_clears_<難易度>` | number / `0` | 完走回数（クイック） |
| `mh_quick_highest_wave_<難易度>` | number / `0` | 最高到達WAVE（クイック） |
| `mh_pro_hs_<難易度>` | number / `0` | 端末ハイスコア（プロ） |
| `mh_pro_clears_<難易度>` | number / `0` | 完走回数（プロ） |
| `mh_pro_highest_wave_<難易度>` | number / `0` | 最高到達WAVE（プロ） |
| `mh_tactics_hs_<難易度>` | number / `0` | 端末ハイスコア（新モード。公開前） |
| `mh_tactics_clears_<難易度>` | number / `0` | 完走回数（新モード。公開前） |
| `mh_tactics_highest_wave_<難易度>` | number / `0` | 最高到達WAVE（新モード。公開前） |
| `mh_tactics_pro_hs_<難易度>` | number / `0` | 端末ハイスコア（タクティクスプロ。公開前） |
| `mh_tactics_pro_clears_<難易度>` | number / `0` | 完走回数（タクティクスプロ。公開前） |
| `mh_tactics_pro_highest_wave_<難易度>` | number / `0` | 最高到達WAVE（タクティクスプロ。公開前） |
| `mh_species_challenge_progress_v1` | object / `{version:1,species:{}}` | 種族チャレンジの種族・難易度別クリアと初回報酬受取状況 |
| `mh_tactics_species_challenge_progress_v1` | object / `{version:1,species:{}}` | タクティクスの種族チャレンジの進行。クラシック側(`mh_species_challenge_progress_v1`)とは**別のキー**にして、どちらの記録も混ざらないようにしている（公開前） |
| `mh_rank_<難易度>` | object[] / `[]` | 全国送信失敗時の端末ランキング |

難易度部分は `Beginner`, `Easy`, `Normal`, `Hard`, `Expert`, `Master`, `GrandMaster`, `Hell`, `Legend`。難易度キーは保存・ランキング識別子なので既存名を変更しない。

バトルモードごとの記録は接頭辞で分ける（`modeKeyPrefix`：チャレンジ `mh_`／クイック `mh_quick_`／プロ `mh_pro_`／タクティクス `mh_tactics_`／タクティクスプロ `mh_tactics_pro_`）。モードを増やしても既存キーの意味は変えず、新しい接頭辞のキーを足すだけにする。未プレイのモードのキーは存在しないので、読み込みは既定値 `0` に落ちる。

全国ランキング（Supabase）はテーブルの列を増やさず、`difficulty` へ入れる値でモードを分ける。プロは `ProHard` のように先頭へ `Pro` を付けた値（`rankingDifficultyForMode`）。既存のチャレンジの行（`Hard` など）は書き換えも変換もしない。

種族チャレンジの進行は次の独立した形式で保存する。`cleared` と `firstRewardClaimed` はそれぞれ値が `true` の有効難易度だけを保持し、欠損・不正な値は空の状態へ正規化する。難易度IDの正本は `SPECIES_CHALLENGE_DIFFICULTY_IDS` とし、未知の難易度は破棄する。一方、空でない文字列の未知speciesIdは将来追加される種族との互換性のため保持する。

```js
{
  version: 1,
  species: {
    [speciesId]: {
      cleared: { [difficultyId]: true },
      firstRewardClaimed: { [difficultyId]: true },
    },
  },
}
```

## 2.5 そのほかのキー(設定・既読・記録・音ゲー)

第2章の表に載っていなかったキー。いずれも `storeGet` / `storeSet` 経由(例外は明記)。一覧は `node tools/boot/save-keys-check.js` が
コード中の文字列と突き合わせるので、キーを足したらここへも 1 行足す。

| キー | 値・既定値 | 用途 |
| --- | --- | --- |
| `mh_home_screen_guide_v1` | object `{firstSeenAt, lastShownAt, autoCount, never}`(既定 0・0・0・false)/ `normalizeHomeScreenGuideState` | 「ホーム画面に追加」の案内(2026-11-11・51-home-screen-guide.jsx)。iPhone の Safari だけ。はじめて HOME に来た時刻・自動で出した時刻と回数(14日あけ・3回まで)・「もう表示しない」。**例外: localStorage を直接読み書き**(同期で小さい値だけ)。データ引き継ぎで運ばれても、ホーム画面のアプリでは案内を出さないので害はない |
| `mh_audio_muted` | boolean / `false` | ミュート状態 |
| `mhdev_session_marker_v1` | object / 無し | **端末の中だけ**の「いま遊んでいる」印(`normalizeSessionMarker`)。起動から15秒ごとに書き直す(`startedAt`・`lastBeat`・`state` = `running`/`hidden`/`closed`・`screen`・`audioBuffers`・`heapMB`・`nav`、2026-10-12 から `audioMB`(持っている音の大きさ)・`decodedMB`(起動してから解いた合計)・`decodeCount`(解いた回数)。無い印は null として読む)。1件だけ。次の起動でこれを読み、正常に終わっていなければ `mhdev_reload_log_v1` へ足す。無い・壊れているときは何もしない。サーバーへは送らない。`localStorage` へ直接書く(`storeSet` は通さない)。**`mhdev_` なのでバックアップに入らない**(この端末の記録なので、別の端末へ引き継がない) |
| `mhdev_reload_log_v1` | array / `[]` | **端末の中だけ**の「前回、途中で読み込み直された」記録(`normalizeReloadLog`)。直近 `RELOAD_LOG_LIMIT`(12)件まで、新しいものが先頭。`kind` は `foreground`(遊んでいる最中に止まった)/ `background`(裏に回ったあと)。音量設定の「🔧 音が出ないとき」の下で見られる。サーバーへは送らない。`localStorage` へ直接書く。**`mhdev_` なのでバックアップに入らない** |
| `mh_battle_speed_v1` | string | バトル速度(`normalizeBattleSpeed` で既定へ) |
| `mh_battle_screen_style_v1` | string / `'TACTICS_NEW'` | タクティクス画面の表示設定（`TACTICS_OLD` / `TACTICS_NEW`）。未保存・旧`CLASSIC`値・不正値は新タクティクスUIへ正規化。通常のクラシックバトルには影響しない |
| `mh_dex_idle_motion_v1` | boolean / `true` | モンスター図鑑の立ち絵を動かすか(図鑑のページの「動きを止める／動かす」)。無い・`false` 以外は動かす。見た目だけ |
| `mh_dex_tech_foe_v1` | string / 無し | 図鑑の「攻撃アクション」(モンヒロサクセスの技)で、技を受ける相手の種の id。無い・壊れている・もう選べない(まだ出会っていない・居ない)時は今までの相手(ゴーレム。ゴーレムを見ている時はモッチー)に戻し、保存した値は書き直さない |
| `mh_dex_tech_venue_v1` | string / 無し | 図鑑の「攻撃アクション」(モンヒロサクセスの技)で、技を見る会場の名前(`MSX_BOUT_VENUES` の8つ)。無い・壊れている・知らない名前の時は今までのスタジアム(`stadium`)に戻し、保存した値は書き直さない。試合の背景の `mh_monsuc_arena_bg_v1` には触れない
| `mh_battle_fx_v1` | object / `{idleMotion:'ON', shake:'ON', autoLoad:'OFF'}`(`autoLoad` の既定は 2026-10-01 に ON→OFF。以前 ON で保存していた人は一度きりの移行で OFF にし、済みの印は `mh_battle_fx_autoload_default_off_v1`) | バトル設定の「待機中の動き」「画面の揺れ」(`normalizeBattleFxSettings` で既定へ。項目が無い・不正値は `'ON'`)。見た目だけで戦闘には影響しない。`waveIntro` は `'ON'`/`'BOSS'`(最後のWAVEだけ・2026-12-07 足した)/`'OFF'`、読めない値は `'ON'` |
| `mh_login_bonus` | object / `LOGIN_BONUS_DEFAULT` | ログインボーナスの受取状況(期間キーと日数) |
| `mh_playtime_v1` | object | プレイ時間の累計と日別(`normalizePlaytime`) |
| `mhdev_playtime_device_v1` | object | **端末ごと**のプレイ時間(`normalizePlaytimeDevice`)。`deviceId`・`baseMs`(この仕組みが入った時点でその端末が持っていた時間)・`ownMs`(そのあとこの端末で遊んだぶん)・`since`。**わざと `mh_` で始めていない**: データ引き継ぎは `mh_` のキーだけを写すので、別の端末へコピーされない(コピーされると2台で二重に数える)。2026-10-06 |
| `mh_playtime_content_v1` | `{ v:1, b, d:{ [端末のID]: { s, c } } }` | 遊びごとのプレイ時間(2027-01-02・`17-playtime-content.jsx`)。`b`=だれの控えか(ブリーダーの番号・ちがう人の控えは使わない)・`s`=数え始めた日・`c`=遊びの番号 → ミリ秒。書き足すのは自分の端末の控えだけで、引き継いだ端末の控えはそのまま持つ。合わせる時は端末ごと・遊びごとに大きい方を取ってから足すので、コピーされても二重にならない。合計(`mh_playtime_v1`)との差が「これまでの分」。知らない遊びの番号は消さない |
| `mhdev_playtime_content_v1` | `{ v:1, id, b, s, c }` | 上のうち、**この端末の控えだけ**の写し。古い控えを戻した時に、この端末で数えた分を減らさないため。引き継がれない |
| `mh_player_id` | string | ランキング送信に使う端末ID。`localStorage` 直接アクセス(`storeGet` を通さない) |
| `mh_ranking_cache` | object | 全国ランキングの取得結果の控え(表示用。無くても取り直す)。**保存する形は軽くする**(下記) |
| `mh_bond_live_sync_v1` | object / `{version:1,sent:{}}` | 絆Lv・総合力ランキング(`bond_levels`)へリアルタイムで送った行の指紋。見出しは「ブリーダー名＋個体ID」、値は行の内容から作った短い文字列。前と同じ行は送らないために使うだけで、壊れていたら空から数え直す(全員を1回送り直すだけで記録は壊れない)。送れた行だけ覚える(2026-09-27) |
| `mh_battle_score_shrink_migrated_v1` | boolean / `false` | スコアを全モード 1/1000 にした(2026-10-03)ときの、端末に残した数字の一度きりの移行が済んだか。縮めるのは `mh_hs_*` / `mh_quick_hs_*` / `mh_pro_hs_*` / `mh_extreme_hs_*` / `mh_species_challenge_progress_v1` の `bestScore` / 送信待ちの `mh_rank_<難易度>`(タクティクス・モンヒロビートは除く)。`mh_ranking_cache` は捨てて取り直させる。縮めた値とこのフラグは1つの取引で書く(途中で止まっても二重に縮まない)。ランキング側の数字は `docs/sql/rankings/SCORE_SHRINK_*.sql` で別に縮める |
| `mh_pro_last_party` | object / `EMPTY_PRO_LAST_PARTY` | プロモードで最後に使った編成(`normalizeProLastParty`) |
| `mh_pro_pick_prefs_v1` | object / `{recent:[],fav:[]}` | プロモードの勇者モン・供モンえらびの「前回使った子」(`recent`・最大8)と「お気に入り」(`fav`)。モンスターIDの配列。壊れている・無いときは空で読む(`readProPickPrefs`) |
| `mh_home_pasture_ids` | string[] / `[]` | HOME の牧場に出すマスモンの個体ID(`normalizeHomePastureIds`) |
| `mh_monster_roster_sets_v1` | object | 編成セット(`normalizeMonsterPartySets`)。`mh_monster_roster` は現在のセットの写し |
| `mh_monster_list_settings` | object / `DEFAULT_MONSTER_LIST_SETTINGS` | マスモン一覧の並び・絞り込み |
| `mh_fusion_sort_settings` | object / `DEFAULT_FUSION_SORT_SETTINGS` | 合体画面の並び |
| `mh_donation_sort_settings` | object / `DEFAULT_DONATION_SORT_SETTINGS` | 寄付画面の並び |
| `mh_temple_regeneration_used_v1` | boolean / `false` | 神殿の再生を一度でも使ったか |
| `mh_onboarding_step` | string or null | はじめての設定の途中段階(完了で `null`) |
| `mh_tutorial_seen_v1` | boolean / `false` | 村の案内(チュートリアル)を見たか |
| `mh_battle_tutorial_seen_v1` | boolean / `false` | バトルのれんしゅうを見たか |
| `mh_battle_tutorial_first_v1` | object / `{done:false, at:0, hints:{system:false, mode:false, difficulty:false}}` | はじめの1戦を通したか・選ぶ画面3つのひとこと案内を見たか(2026-11-11 分割。読むときは `normalizeBattleTutorialFirst`) |
| `mh_battle_tutorial_more_v1` | object / `{offered:false, done:false, declined:false}` | つづきのれんしゅうの誘いを出したか・通したか・あとでにしたか(読むときは `normalizeBattleTutorialMore`) |
| `mh_battle_tutorial_guide_shown_v1` | boolean / `false` | バトルのれんしゅうへの誘導を出したか |
| `mh_rhythm_tutorial_seen_v1` | boolean / `false` | モンビーの練習を見たか |
| `mh_daily_masu_advice_date_v1` | string | 助手の「今日のマスモン助言」を出した日 |
| `mh_seen_update_notices_v1` | string[] / `[]` | 助手の更新告知の既読ID(`normalizeSeenUpdateNoticeIds`) |
| `mh_changelog_seen_ids_<種別>` | string[] | 更新履歴タブごとの既読エントリID(`mh_changelog_seen_ids_update`・`mh_changelog_seen_ids_issue`。旧 `mh_changelog_seen_<種別>` の日時からは起動時に一度だけ移す)。2026-12-25 からは `mh_changelog_read_v1` を作るときに読むだけ |
| `mh_changelog_read_v1` | `{ v:1, base, ids }` | お知らせの1件ごとの既読(2026-12-25 r1223-828)。`base`(日本時間 `YYYY-MM-DD HH:MM`)以前に出た物は全部読んだ物、`ids` はそれより後で読んだ物(1000件まで。超えたら古い物から落として `base` を進める)。「イベント」タブに並ぶ物は `ids` だけで見る。無いときは `mh_changelog_seen_ids_<種別>` から1度だけ作り(元のキーは書きかえない)、読めないときは、いま出ている物を全部読んだ物にする。前に来た日(`mh_login_bonus` の `lastGrantedPeriod`)から7日以上なら、起動の時にタブごとの新しい30件より前を読んだ物にする |
| `mh_assistant_selected_v1` | string / 既定の助手 | 選んでいる助手(`normalizeAssistantId`) |
| `mh_assistant_bond_v1` / `mh_assistant_bond_<id>_v1` | object / `ASSISTANT_BOND_EMPTY` | 助手ごとの親密度。みゅあは無印、ほかの助手は `<id>` 付き(`assistantBondKeyFor`) |
| `mh_assistant_call_style` / `mh_assistant_call_style_<id>` | string | 助手の呼び方(さん付けなど)。みゅあは無印(`assistantCallStyleKeyFor`) |
| `mh_assistant_callname_v1` | object | 会話で決まる呼び方(2026-11-08〜・AI-TALK-PLAN)。`{ [助手id]: { call, by:'chat'｜'offer'｜'ask'｜'profile', at, prev } }`。`call` は `{name}` 入りの型か名前を含まない呼び方(16字まで・名前を入れて12字まで・入れない言葉は読むときにも捨てる)。`assistantCallName` が今の `mh_assistant_call_style*` より先に見る。元に戻すとその助手の行を消す。無い人は空 |
| `mh_assistant_callname_ask_v1` | object | `{ [助手id]: { asked, offeredAt } }`。Lv6 の「なんて呼んだらいい？」を聞いたか・会話の流れで助手が持ちかけた時刻(7日に1回)。無い人は空 |
| `mh_assistant_nickname_v1` | object | プレイヤーが助手を呼ぶあだ名(2026-11-08〜)。`{ [助手id]: { nick, at } }`(10字まで)。おしゃべりで中継役へ渡すだけ。無い人は空 |
| `mh_assistant_unlock_seen_v1` | object / `{}` | 助手の解放告知を見たか(`data/assistants.js` の `normalizeAssistantUnlockSeen`) |
| `mh_extreme_hs_<難易度>` / `mh_extreme_clears_<難易度>`(例: `mh_extreme_clears_INFERNO`・`mh_extreme_clears_EREBUS`) | number / `0` | 極限チャレンジ(`EXTREME` `NIGHTMARE` `CHAOS` `ULTIMATE` `INFINITY` `GOD` `RAGNAROK` `HELHEIM` `ETERNAL` `INFERNO` `EREBUS` `ACHERON` `COCYTUS`)のハイスコアと完走回数。`ACHERON` は2026-12-06に足した新しいキー(`mh_extreme_hs_ACHERON` / `mh_extreme_clears_ACHERON`)。`COCYTUS` は2026-11-01に足した新しいキー(`mh_extreme_hs_COCYTUS` / `mh_extreme_clears_COCYTUS`)。`ETERNAL` は2026-10-29、`INFERNO` は2026-10-31に足した新しいキー(`mh_extreme_hs_ETERNAL` / `mh_extreme_clears_ETERNAL` / `mh_extreme_hs_INFERNO` / `mh_extreme_clears_INFERNO`)で、無ければ0から始まる |
| `mh_cocytus_open_kept_v1` | object / 無し | `{version:1, extreme:boolean, species:string[]}`。INFERNO と COCYTUS のあいだに EREBUS(エレボス)を足したとき(2026-11-04)、すでに COCYTUS が開いていた人を閉じないための印。**公開のあと最初の読み込みで1回だけ**、いまの記録から作る(極限で INFERNO をクリアしていれば extreme、種族チャレンジ(クラシック)で INFERNO をクリアしていた種族を species)。キーがあれば読むだけで作り直さない。読めない・壊れているときは空として読む(COCYTUS の記録がある人は印が無くても開く)。新しく足したキーで、既存のキーは触らない |
| `mh_cocytus_open_kept_2nd_v1` | object / 無し | `{version:1, extreme:boolean, species:string[]}`(v1 と同じ形)。EREBUS と COCYTUS のあいだに ACHERON(アケロン)を足したとき(2026-12-06)、すでに COCYTUS が開いていた人を閉じないための印。**公開のあと最初の読み込みで1回だけ**、いまの記録から作る(極限で EREBUS をクリアしていれば extreme、種族チャレンジ(クラシック)で EREBUS をクリアしていた種族を species)。キーがあれば読むだけで作り直さない。読めない・壊れているときは空として読む。COCYTUS の解放は v1 と 2nd をまとめて(どちらかで開いていれば開いたまま)見る。新しく足したキーで、v1 を含む既存のキーは触らない |
| `mh_rhythm_settings_v1` | object / `DEFAULT_RHYTHM_SETTINGS` | モンビーの演奏設定(`normalizeRhythmSettings`)。2026-09-27 に `roadWidth`(`WIDE`/`STANDARD`/`NARROW`、横画面の道の幅)を足した。2026-10-27 に `roadDepth`(`NORMAL`/`DEEP`、道の奥行き。無い・知らない値は `NORMAL`)を足した。無い・知らない値は `WIDE`(それまでと同じ幅)へ補う。2026-09-28 に `noteSeHoldVolume`(押さえている間の溜める音の大きさ・0〜200・既定100)を足した 2026-10-03 に `multiLightLook`(boolean・既定 `true`。みんなで対戦のライブだけ見た目を「軽さ優先」に重ねる)を追加。無い既存の保存値は既定値で補う。2026-10-04 に `modeSelectArt` / `modeSelectComment`(boolean・既定 `true`。モードえらびの助手の立ち絵とコメントを出すか。無い保存値は `true` で補う)を追加。2026-10-03 に `multiLook`(`LIGHT`/`STANDARD`/`VIVID`/`OWN`・既定 `LIGHT`。対戦の演出の段階)を追加。無い保存値は `multiLightLook` から決める(ON→LIGHT・OFF→OWN)。選び直すときは `multiLightLook` も合わせて書く |
| `mh_rhythm_select_v1` | object / `DEFAULT_RHYTHM_SELECT_VIEW` | 曲えらび画面の見え方(並び順など) |
| `mh_rhythm_last_difficulty_v1` | string / `''` | 曲えらびで最後に選んだ難易度(2026-10-11)。`EASY`〜`MASTER` だけを入れる。無い・壊れている・公開していない難易度(HELL など)は `''` に正規化して EASY から(`normalizeRhythmLastDifficulty`)。デバッグの全解放の曲えらびの選択は入れない |
| `mh_rhythm_best_v1` | object | 曲×難易度ごとの BEST(`normalizeRhythmBestRecords`)。難易度 SINGULARITY の記録だけ、`bestScore` のうちコンボボーナスの分を `comboBonus` に持つ(2026-12-22 に足した項目。無ければ 0・ランクはこれを抜いた点で決める)。この難易度を知らない版は、記録をそのまま残す |
| `mh_rhythm_best_v2` | object | 刻みの数え方(2026-10-17・ホールド・スライドの刻みもノーツとして数える)の BEST。形は `mh_rhythm_best_v1` と同じ(`normalizeRhythmBestRecords`)。切り替えの時刻(`RHYTHM_TICK_SWITCH_AT`)を過ぎて始めた演奏の記録だけが入る。`mh_rhythm_best_v1` は消さず書き換えない(旧記録)。読むときは v2 に v1 のクリア・称号の印だけを重ねる(`loadRhythmBestRecordsNow`) |
| `mh_rhythm_best_chart_reset_v1` | object / `{}` | 作り直した譜面の自己ベスト(2026-11-23・台帳 r1119-136・全部必殺技でつ( `･ω･) の HELL)。`{ '<songId>|<難易度id>|<版の印>': 1件の記録 }`(`normalizeRhythmBestChartResets`)。作り直した曲・難易度(`data/rhythm-mode.js` の `RHYTHM_CHART_RESETS`)だけ、`mh_rhythm_best_v1`/`v2` の旧の記録のかわりにこちらを出す(無ければ0から)。旧の記録は消さず書き換えない。ランキングは鍵の末尾に同じ印(`Rhythm-<songId>-<難易度id>-r2`) |
| `mh_rhythm_tick_preview_proto` | `'1'` / 未設定 | 確認用(デバッグ・自動演奏)。`'1'` なら切り替えの時刻より前でも刻みの数え方で遊ぶ(そのあいだはランキングへ送らない) |
| `mh_rhythm_achievements_v1` | object / 空の台帳 | モンヒロビートの実績の台帳(2026-10-05・`docs/spec/RHYTHM_ACHIEVEMENTS.md`)。`{v:1, items:{'曲:難易度:称号':{at:取った時刻ms(0=不明)}}, claimed:{'実績のid#報酬ルールのid':受け取った時刻ms}}`。称号は fullCombo・allExcellent・allMarvelous(上の称号は下の称号も含む)。**取れたかの正本は BEST のまま**(BESTには何も足さない)。受け取り済みの印は消さない。壊れた項目は読まずに捨てる。台帳が無い人は、モンヒロビートを開いたときに BEST から取り込む(1度きり・時刻は不明の0) |
| `mh_rhythm_monsters_v1` | string[] | モンスターノーツ用のマスモン枠(`data/rhythm-mode.js`) |
| `mh_rhythm_rank_pending_v1` | object[] | 全国ランキングへ送れなかったモンビーの記録(次回に再送) |
| `mh_ranking_refused_v1` | object | サーバーに中身を断られた(400)記録の控え { 記録の印: 断られた時刻(ms) }。送り直しで後回しにするためだけに使う。記録そのものは持たない。無い・壊れていれば空として読む |
| `mh_screen_trail_v1` | array / `null` | 画面の出来事の記録(2026-11-07 追加・診断用)。最近30件の `{ t: 時刻(ms), k: 種類(gs/err/vis/page/gap/gl/rot/play), d: 中身(80文字まで) }`。名前・ID・セーブの中身は入れない。読めない・壊れていれば空から始める。ゲームの進行には使わない |
| `mh_rhythm_multi_ask_open_v1` | string / `null` | マルチのチャットの「◯◯に聞く」の札を開いておくか(2026-11-07 追加)。`'1'` で開く、それ以外・無いときは畳む。読み書きできなくても、その場で開け閉めできる |
| `mh_rhythm_multi_penalty_v1` | object / `null` | みんなで対戦(マルチ)で、公開ルームのライブを途中でやめたときの入室待ち `{ until: 時刻(ms) }`。3分を超える値・壊れた値は0扱い(`rhythmMultiPenaltyLeftMs`)。2026-10-02 追加 |
| `mh_rhythm_multi_record_v1` | object / `null` | みんなで対戦の記録(2026-10-03 追加)。`{ lives, mvp, bestAvg, bestStreak, lastRound, recent:[{at, round, songId, avg, score, n, streak, mvp, quit, names}] }`。最近は30回ぶん。読むときは `rhythmMultiNormalizeRecord` を通し(無い・壊れた値は0から)、同じ回(`round`)は2度数えない(`rhythmMultiAddRecord`) |
| `mh_rhythm_buddy_v1` | object / `null` | マルチに呼んだマスモンのビートLvなど(2026-10-07 追加・docs/spec/RHYTHM_BUDDY.md)。`{ day, used, mons:{ [マスモンid]: { exp, lives, songs:{曲id:回数}, diffs:{EASY…MASTER:回数}, best:{EASY…MASTER:{score,songId}}(2026-10-07 追加。無い人は最近のスコアから拾い直す), longLives, trait, traitAt, lastRound, lastDay, firstAt } } }`。`day`/`used` は1日の無料回数(朝5:00区切り)。マスモン本体(`mh_masu_mons`)には書かない。読むときは `rhythmBuddyNormalize` を通し(無い・壊れた値は既定値)、同じ回(`lastRound`)は2度育てない(`rhythmBuddyApplyLive`) 2026-11-07: 控え `calls` の1件に `kind:'masu'|'assistant'`・`assistantId` を足した(助手とのセッション。無い控えはマスモンとして読む)。2026-12-22: `mons` に `prevDay`(`lastDay` の1つ前に遊んだ日。無ければ空)を足した(今日もう遊んだ子の調子を、遊ぶ前と同じに決める)。`songs` の上限を80曲から300曲へ |
| `mh_rhythm_assistant_session_v1` | object / `null` | モンヒロビートのマルチに呼んだ助手のセッションLvなど(2026-11-07 追加・docs/progress/beat-assistant-session/PLAN.md)。`{ mons:{ [助手id]: { exp, lives, songs, diffs, best, recent …(マスモンの育ちと同じ形・性格は持たない), likes:{曲id:一緒に遊んだ回数} } } }`。読みは `rhythmAssistSessionNormalize`(無い・壊れている → 既定値・知らない助手は捨てる)。回数・控えは `mh_rhythm_buddy_v1` と共有 |
| `mh_rhythm_assistant_session_seen_v1` | boolean | 助手とのセッションの一度きりの案内を見た印(2026-11-07 追加)。呼ぶシートの「助手」のタブで「わかった」を押すと true |
| `mh_rhythm_buddy_seen_v1` | boolean | 「マスモンを呼べるようになった」の一度きりの案内を見たか(2026-10-07 追加) |
| `mh_rhythm_buddy_rank_sync_v1` | object / `null` | マスモンランキング(`rhythm_buddy_ranks`)へ送った行の指紋(2026-10-07 追加)。`{ version, sent:{ "<名前>\u001f<個体ID>": "<指紋>" } }`。壊れていたら空から(全員を1回送り直すだけで、記録は壊れない)。`normalizeRhythmBuddyRankSync` を通して読む |
| `mh_rhythm_buddy_rank_seen_v1` | boolean | マスモンランキングの見かたの一度きりの案内を見たか(2026-10-08 追加) |
| `mh_rhythm_buddy_talk_seen_v1` | boolean | マスモンのおしゃべりの使い方の一度きりの案内を見たか(2026-10-08 追加) |
| `mh_rhythm_multi_select_sec_v1` | number / `null` | マルチでホストが決めた選曲の制限時間(秒。2026-10-07 追加)。`30` / `60` / `90` / `0`(なし)のどれか。次に部屋をつくるときのはじめの値。読むときは `rhythmMultiNormalizeSelectSec` を通す(無い・壊れているときは30) |
| `mh_rhythm_multi_last_song_v1` | string(曲の id) / 未設定 | マルチの曲選びで前に選んだ曲(2026-11-15 r1115-165)。次の曲を選ぶときにその曲を選んだ状態・その位置で開く。読めない・形が違うときは使わない(いちばん上から) |
| `mh_masu_beat_list_v1` | object / `null` | マスモン一覧(モンヒロビート)の並べ替え・しぼりこみ(2026-10-07 追加)。`{ sort, dir, lineage, played, traits[], moods[], view }`(`view` は `'list'` か `'card'`。2026-10-07 追加)。読むときは `rhythmBuddyNormalizeListSettings` を通す(知らない値は既定値) |
| `mh_rhythm_perf_v1` | boolean / `false` | 性能計測(デバッグ限定)の ON/OFF |
| `mh_rhythm_chart_notes_v1` | object / `{}` | 譜面メモ(デバッグ限定・2026-09-26)。`曲id|難易度` → 区間ごとの 👍/👎 とひとことメモ。譜面の作り直しを見分ける `fingerprint` 付き(`normalizeRhythmChartNotes`) |
| `mh_rhythm_play_log_device_v1` | string / 無し | 遊んだ記録(2026-09-28)の端末ごとのでたらめなID(英小文字と数字20文字)。記録の送信(`rhythmPlayLogSend`)だけが使い、無い・形が違うときは作り直す。名前・ブリーダーIDとは結び付かない(`docs/spec/RHYTHM_PLAY_LOG.md`) |
| `mh_rhythm_touch_diag_v1` | array / `[]` | タッチの診断(2026-09-30・`docs/spec/RHYTHM_TOUCH_DIAG.md`)。演奏1曲ごとに、ポインタとタッチの突き合わせ・遅れ・取り消し・入力の無いMISSの数をまとめたもの。直近20曲だけ持つ(ビートクエストの約6秒の番の演奏は入れない・2026-12-27)。配列でない・要素がオブジェクトでないものは読まずに捨てる。判定・スコア・ランキングには使わない。2026-10-01から、要素の `stats` に `playId`(1曲ごとの番号)と `fixes`(効いていた直し方)が入り、リザルトの「押したのに反応しないことがあった」を押した曲には `reported:true` が付く(どれも項目を足しただけ。無い古い要素はそのまま読む) |
| `mh_sky_tap_style_proto` | string / 無し(`plate`) | 空中ノーツの見た目の案(2026-10-10・空中ノーツの試作)。**ゲームは読むだけで書かない**。手で入れたときだけ、空中のノーツ・空中の面の色の案が変わる(`gold`・`ruby` など)。無い・知らない値なら既定の `plate`。記録・判定には関わらない |
| `mh_rhythm_event_notice_v1` | string / `''` | 曲えらびで「今週の対象曲」の案内を見たイベントのID(週が変わると新しいIDになり、その週の初回にもう一度だけ出る。`docs/spec/RHYTHM_RANKING.md` §10.2) |
| `mh_changelog_timed_seen_fix_v1` | boolean / `false` | `visibleFrom` 付きの更新履歴（時刻が来てから出る項目）を、一度きりで未読へ戻したか。開始前に一覧を開いた端末で既読になり、公開時刻にNEWが付かなかったための補正フラグ（二重適用を防ぐ） |
| `mh_rhythm_event_story_v1` | string[] / `[]` | イベントの会話ストーリーを最後まで見たイベントのID(開催中に1度だけ流すためのフラグ。回想からはいつでも見られる) |
| `mh_rhythm_event_points_v1` | number / `0` | モンヒロビートの共通ビートP残高。プレイヤー向け名称のみ旧「イベントP」から変更し、互換性のため保存キーは維持する。0以上の整数へ正規化し、イベント終了時もリセットせず次回へ持ち越す。2026-10-26 から MFバトルカードの支払い・受け取りもこの残高(書く直前に読み直して差だけ足す)。`docs/spec/RHYTHM_EVENT_POINTS.md` |
| `mh_rhythm_owned_songs_v1` | string[] / `[]` | モンヒロビートで買った有料の曲の id(2026-11-13・39-rhythm-song-owned.jsx)。有料の印は `RHYTHM_SONG_PRICES`(曲の id → ビートP。いまは空=全曲無料)で、印の付いた曲だけ、持っていなければ演奏できない。買うとビートP(`mh_rhythm_event_points_v1`)と同じ取引で保存する(失敗したら両方戻す)。読みは `normalizeRhythmOwnedSongs`(配列でない・文字でない・重複は捨てる)。マルチの演奏には効かない(持っていない人もその回だけ遊べる)。データ引き継ぎは `mh_` を全部写すので移る。名前・形は変えない |
| `mh_cloud_backup_v1` | object / `{ v:1, deviceId:'', userId:'', lastRev:null, lastHash:'', lastAt:0, auto:true, conflictRev:null, pending:[] }` | クラウドに預ける(2026-12-11 段2・まだ公開していない・`26-cloud-save.jsx`)。この端末の id・最後に預けた/戻した版(rev)・中身の要約の値・時刻。読みは `normalizeCloudBackupState`(形が違えば既定値)。`userId` がいまログインしている人と違えば「まだ預けていない」と読む(引き継ぎコードで写っても、比べて書くので古い版で上書きしない)。**クラウドへは預けず、クラウドから戻すときも書き換えない**(`mh_cloud_*` は写さない)。段3(2026-12-11): `auto` は自動で預けるの入/切(無い・true 以外の形でも入。false のときだけ切)、`conflictRev` は自動で預けようとして食い違ったクラウドの版で、窓で選ぶまで自動は預けない。**`deviceId` は「この状態を書いた端末」の印**(2026-12-11 ミハリの再確認 NG で変更): 端末の id そのものは `mh_` で始まらない `mhcloud_device_v1` に置き、引き継ぎコード・.mhsave で写らない。写した先の端末では id が新しくなり、`deviceId` が合わない状態(版・印)は使わない。さらに、版が合っていてもクラウドの中身の印が `lastHash` と違えば上から書かない。**`pending`**(2026-12-24 r1223-553・無ければ空の配列): 送る前の控え `[{ path, hash, base, at, dev }]`(新しい5つまで)。送った答えを受け取れずに終わったとき、クラウドの最新が控えと同じ(置き場の名前・印・版の並び・端末の id が全部そろう)なら、この端末が書いた版として版を合わせ、続きを預ける。そろわなければ今までどおり止めて選んでもらう。別のキーに分けない(セーブを戻したとき、中身と控えがいつも同じ時の組になるように)。**復元したとき**(`data/mhsave-backup.js`): セーブにこのキーが入っていれば中身と一緒に戻り、入っていなければ `lastRev`・`lastHash`・`pending` を空にする(次の保存で選んでもらう) |
| `mh_cloud_link_tip_seen_v1` | object / なし | HOME で1回だけ出す「アカウント連携のおすすめ」を出した印 `{ v:1, at }`(2026-12-11 r1211-029・`41-cloud-backup-ui.jsx` の `CloudLinkTip`)。あれば二度と出さない。連携済みの人・はじめての人の案内の途中には出さない |
| `mh_cloud_link_assistant_tip_seen_v1` | object / なし | まだ連携していない人に、選んでいる助手が HOME で1回だけアカウント連携をすすめた印 `{ v:1, at }`(2026-12-13・`41-cloud-backup-ui.jsx` の `CloudLinkAssistantTip`)。あれば二度と出さない。連携済みの人・はじめての人の案内の途中・`mh_cloud_link_tip_seen_v1` の窓を出した同じ起動には出さない |
| `mh_cloud_restore_done_v1` | object / なし | クラウドから戻した印 `{ v:1, slot, rev, path, at }`(2026-12-11 段2)。同じ版(path と rev)を二度戻さないため。読みは `normalizeCloudRestoreDone` |
| `mh_rhythm_dungeon_best_v1` | `{beginner,middle,upper,hell,endless}` 各 `{depth,score,week,weekDepth,weekScore,runs,clears,lastRun?}` / 0(`lastRun` は 2026-12-17 に足した項目: 最後に数えた潜りの印 `${course}:${startedAt}`。同じ潜りを二度数えない。無い古い記録はそのまま読む) | ビートダンジョン(2026-12-10・39-rhythm-dungeon.jsx)の段ごと(と無限回廊)の最深の階・合計点(通算と今週・月曜4時で切り替え)・踏破の回数。一番上の `k` は無限回廊の週間ランキング(rhythm_dungeon_weekly)へ書くときの持ち主の鍵(端末で作る・24〜128字・形が違えば捨てる)。壊れた値は0へ(`rhythmDungeonNormalizeBest`)。今の自己ベスト・全国ランキングには書かない。違う遊びで装備を持ち込んだ無限回廊は `endlessGear`(同じ形)へ分けて入れる(週間ランキングの装備あり。`endless` は素潜りのまま) |
| `mh_rhythm_dungeon_run_v1` | object / null | ビートダンジョンの潜っている途中の状態(階・ライフ・強化・めくった曲・出した3枚)。その日(4時切り替え)のうちだけ続きから。形が合わない物は捨てる(`rhythmDungeonNormalizeRun`)。日が変わった物は、2026-12-17 から「帰還した」として閉じ、拾った物を持ち帰ってから消す(`rhythmDungeonStaleRun`・二重に持ち帰らない印は `mh_rhythm_dungeon_home_v1`)。短い階の数の回(2026-12-17)だけ、項目 `total`(その回の階の数 3/5)・`choices`(いまの階に出した3曲)・`offered`(前の階に出した曲。続けて出さない)を足す(`rhythmDungeonNormalizeShort`。印の無い潜りは今と同じ形)。違う遊びの潜り(`v2: true`)だけ、項目 `doors`(分かれ道の扉)・`room`(いまの部屋と呪い)・`swap`(番人の前室)・`note`(地図の一言)・`played`(演奏した階の数・無限回廊の記録の深さ)・`preview`(公開前の見る印の回・記録に入れない)・`loot`・`gear`・`found`(潜りの中の落とし物と装備)・`carried`・`geared`・`bare`(持ち込み・素潜り)・`slainCount`(番人を撃破した数・段4)・`shop`(ビートPの店の中: 強化3枚・落とし物1つ・買った物)・`shopDone`(この潜りで店に入った印)・`buddyNext`(助手の部屋: 次の演奏する階だけ助手が一緒に叩く)(段5)を足す(`rhythmDungeonNormalizeV2`。印の無い潜りは今と同じ形) |
| `mh_rhythm_dungeon_titles_v1` | `{段:('clear'|10|20|30)[]}` / `[]` | ビートダンジョンを初めて踏破した印(段ごと)・無限回廊で 10・20・30 階を初めて越えた印。二重に渡さないためのもの |
| `mh_rhythm_dungeon_daily_v1` | `{day,counts:{段:回数}}` / 0 | ビートダンジョンの今日潜った回数(段ごと・無限回廊も)。day(4時切り替え)が今日でなければ0から数える(`rhythmDungeonNormalizeDaily`)。上限はダンジョン各3回・無限回廊1回 |
| `mh_rhythm_dungeon_intro_seen_v1` | `true` / 未設定 | ビートダンジョンの入口で、助手が遊び方をひとこと言う案内を見た印(一度きり・2026-12-10) |
| `mh_rhythm_dungeon_bare_best_v1` | `{v1:{曲:{難易度:記録}}, v2:{…}}` / 空(2026-12-19 追加) | ビートダンジョン・無限回廊で出した「装備・強化を除いた点」の曲×難易度ごとのベスト(社長 案A)。演奏の中で、判定の幅＋・盾で持ち上げる前の判定と、ふつうのライフで並べて数えた点(片手だけの呪い・助手が叩いた階・アシストは数えない)。記録の形は `mh_rhythm_best_v1` と同じ(`normalizeRhythmBestRecord`)+ `chart`(作り直した譜面の版の印)。`v1`/`v2` は点の物差しの版。高ければ上書き・印は下げない(`rhythmDungeonBareBestMerge`)。**`mh_rhythm_best_v1`/`_v2` には書かない。** 見せるとき(`loadRhythmBestRecordsNow`)だけ、いつもの記録と高い方を重ね、クリア・称号の印はどちらかで取れていれば立てる(次の難易度・HELL が開く・実績に数える)。全国ランキングには送らない。壊れた値は空から(`normalizeRhythmDungeonBareBest`)。キーを捨てれば今までどおりの見え方に戻る |
| `mh_rhythm_dungeon_gear_v1` | `{items:[{uid,base,rarity,affixes:[{k,v}],plus,floor,isNew,lock?}],shards}` / 空 | ビートダンジョンの違う遊び(r1210-102・段3)で持ち帰った落とし物(60個まで)と音のかけら。読み込みは `rhythmDungeonNormalizeGear`(知らない物・重なり・範囲外の数字は捨てる・整える)。入りきらない分は持ち帰るときに音のかけらへ |
| `mh_rhythm_dungeon_collection_v1` | `{seen:{[base]:数}}` / 空 | ビートダンジョンの図鑑(ハクスラの追加 その1・r1211-012・2026-12-11)。拾ったことのある装備の元ごとの拾った数。潜りを終えたときに足すだけ。読み込みは `rhythmDungeonNormalizeCodex`(知らない元・数でない値は捨てる・持ち物 `mh_rhythm_dungeon_gear_v1` にある物は1として足す) |
| `mh_rhythm_dungeon_best_short_v1` | `mh_rhythm_dungeon_best_v1` と同じ形 / 0 | ビートダンジョンの階が短くなった形(初級3・中級3・上級5・HELL5・2026-12-17)の自己ベスト(新しいキー)。週の区切り `RHYTHM_DUNGEON_SHORT_AT`(2026-12-21 月曜4時)より後に始めた回だけを入れる。古い `mh_rhythm_dungeon_best_v1` は消さず上書きせず、入口では読まないだけ(無限回廊の記録は今のまま `mh_rhythm_dungeon_best_v1`)。読み込みは `rhythmDungeonNormalizeBest` |
| `mh_rhythm_dungeon_home_v1` | `string[]`(最大20) / `[]` | ビートダンジョンの潜りを閉じて拾った物を持ち帰った回の印(新しいキー・2026-12-17)。`コース:始めた時刻` の形。途中の保存(`mh_rhythm_dungeon_run_v1`)が消せずに残っても、この印のある回は続きからも帰還扱いもしない(二重に持ち帰らない)。書く順は 持ち物 → この印 → 途中の保存を消す。読み込みは `rhythmDungeonNormalizeHome`(形の違う物は捨てる) |
| `mh_beat_quest_party_v1` | `{members:[{sp,exp,name?,from?,colors?}]×3,bank:{[しまい場所]:経験値},techs?:{[しまい場所]:[技のid]×4まで},awake?:{[しまい場所]:1〜2}}` / 既定の3体 | ビートクエスト(モンヒロビートの新しい遊び・r1211-022・2026-12-11 段1)の隊員。並びは左・中・右のレーン。レベルと強さはこのモードだけの物(バトルのマスモンの能力値は読まない・書かない)。読むときは `beatQuestNormalizeParty` で整える。`techs`(2026-12-11 ターン制②で足した項目)は種族ごとに付けた技。無い・壊れている種族は自動で選ぶ。まだ覚えていない技は使うときに外す。ほかの項目を書くときも `techs` は消さない(`{...s.party}` で残す)。`from`・`colors`(③で段2を入れ直した項目)は、育てたマスモン(`mh_masu_mons` を読むだけ)から写した元の id と染めた色。しまい場所は、種族の子は種族の名前、連れてきた子は `m:元の id`(`beatQuestMemberKey`) |
| `mh_beat_quest_best_v1` | `{week,bossId,best,wins,plays}` / 0 | ビートクエストの今週の記録(今週のボスへ1回の戦いで与えた最大ダメージ・倒した回数・遊んだ回数)。週(月曜4時)が替わると0から。今の自己ベスト・全国ランキングには書かない |
| `mh_beat_quest_rank_v1` | `{week,bossId,best,sent,party:[種族×3]}` / 空(`best:0`) | ビートクエストの「今週のボス」ランキング用の記録(2026-12-12 指摘3・9・新しいキー)。ふつうの遠征の記録 `mh_beat_quest_best_v1` とは別。決まった段(HARD)で始め、始めたときの週のボスと戦った遠征だけ数える(公開の印が入るまでは書かない)。`best` はその週の最大、`sent` は送れたと分かっている最大。`best > sent` なら、次にビートクエストを開いたときに一度だけ送り直す(期限切れ・受け付けない記録はあきらめて `sent = best`)。読むときは `beatQuestNormalizeRank`(壊れていれば空・`sent` は `best` まで) |
| `mh_beat_quest_visit_sent_v1` | `{v:1,owner,sum,at}` / 無い・`null` | ビートクエストの「隊を見る」(r1226-920)へ最後に送れた中身のしるしと時刻(新しいキー)。データ1〜3で1つ。`sum` … 送った隊の中身から作るしるし。同じなら送らない。無い・壊れていれば、もう1度送るだけで、遊びの記録には関わらない |
| `mh_beat_quest_record_rank_v1` | `{v:1,season,owner,force,story,exp,at,solo}` / 無い・`null` | ビートクエストの順位(チーム総合力・単体総合力・物語・モンスターのLv.)へ最後に送れた数の控え(r1226-822・新しいキー)。データ1〜3で1つ。`season` … `trial`(体験版)か `main`(本公開)・`owner` … 送った時のブリーダーID・`force` チーム総合力・`story` 続けてクリアした話・`exp` いちばん高い1体の経験値・`at` 送った時刻・`solo` 単体総合力(r1226-885 で足した項目。前の控えには無く、無い人は入口を開いた時に1回送る。0 は、送ったがサーバーがまだ受け取れなかった印)。上がっていない時に送らないためだけに使う。消えても、次に1回送り直すだけ。公開の印 `BEAT_QUEST_RECORD_RANK_RELEASE` が切の間は読まない・書かない。送る時の持ち主の鍵は、今ある `mh_masmon_pvp_owner_key_v1` を使う(まだ無い人には、ビートクエストの入口を開いて初めて送る時に作られる。作り方・意味は変えない) |
| `mh_beat_quest_gear_v1` | `{items:[{uid,base,rarity,lock?,plus?,star?,lb?,insc?}]}`(60個まで) / 空 | ビートクエストの装備の持ち物(2026-12-11 ③で段3をターン制に入れ直し)。遠征の戦いのあとの落とし物で増える。上限を超えたら、付けていない「ふつう」の古い物から外す。読むときは `beatQuestNormalizeGear`(知らない元・壊れた値は落とす・レア度は元から決める)。2026-12-12 r1211-038: 1品に `lock`(鍵・true のときだけ持つ・無ければ鍵なし)と `plus`(強化の段 1〜10・0 のときは持たない・壊れた値は +0)・`star`(進化の★ 2〜3 のときだけ持つ・無ければ ★1)・`lb`(限界突破・true のときだけ持つ)・`insc`(刻印 `[{id,v}]`・あるときだけ持つ。**項目の無い古い装備は刻印なしとして読む**。知らない種類・壊れた数字・同じ種類の2つ目は落とし、数字は上限まで・枠は3つ(限界突破で4つ)。`beatQuestNormalizeInsc`)を足した。鍵のある物は捨てられない。伝説は拾った時に鍵が掛かる |
| `mh_beat_quest_loadout_v1` | `{[しまい場所]:{weapon?,charm?,deco?,inst?}}` / 空 | ビートクエストの装備の付け方(隊員のしまい場所ごとに4枠・値は持ち物の uid)。2026-12-12 r1211-038: 4枠目 `inst`(楽器)を足した(古い値に無くてよい)。読むときは `beatQuestNormalizeLoadout`(持っていない物は外す・同じ物を2体に付けない・枠の違う物はその物の枠が空いていれば寄せる = 楽器の枠を足す前に武器・飾りの枠へ付けていた二刀の鈴・長押しの杖・フリックの羽を読むため) |
| `mh_beat_quest_gear_book_v1` | `{got:{[土台の id]:拾った数}}` / `{got:{}}` | ビートクエストの装備の図鑑(2026-12-12 r1211-038・新しいキー)。落とし物を受け取るたびに、その土台の数を1つ足す。読むときは `beatQuestNormalizeCodex`(壊れた値は落とす・**知らない id は残す** = 後の章で足す土台を古い版で開いても消さない・600種類まで)。図鑑に載るのは「このキーの id + いま持っている物」(`beatQuestCodexGot`。キーを足す前に拾った物も載る)。今のダンジョンの図鑑 `mh_rhythm_dungeon_collection_v1` とは混ぜない |
| `mh_beat_quest_items_v1` | `{[道具のid]:個数}` / `{}` | ビートクエストの道具・お守り・強化用の素材。戦利品を受け取ると増え、合間に使った品だけ1個減る。1〜99個の整数で保存し、使い切った品は省く。知らないidの個数も残す。印が切の間は増減しない。 |
| `mh_beat_quest_open_item_run_v1` | `{no,seed,step,rev,charm,bag,next,got,all,team}` / 無い・`null` | ビートクエストの初回の冒険で道具を使った後の続き。話・冒険の種・戦いが一致したときだけ隊員別のライフの割合、お守り、持ってきた道具の残り、次戦の効果、今回と累計の戦利品を戻す。使用回数で重複を防ぎ、所持数と合わせて保存する。既存の続きの記録は変えない。 |
| `mh_beat_quest_open_item_set_v1` | `{v,charm,bag:[3つ]}` / 無い・`null` | ビートクエストの隊の枠(お守り1つ・道具3つ)に入れた物の id。データ1〜3ごと。持っている数より多い分・知らない id・種類の違う物は空として読む。所持数は変えない。 |
| `mh_beat_quest_open_mugen_v1` | `{v:1,week,best,guard,all,by,sent,run}` / 無い・`null` | ビートクエストの無限回廊の記録。データ1〜3ごと。`week` の週に、クリアした最深の階 `best`・たおした番人の階 `guard`・その時の隊 `by`・順位へ送った階 `sent`。`all` はこれまでの最深、`run` は潜っている途中(無ければ `null`)。壊れている・`v` が1でない時は使わず、書かない。知らない項目は残す。公開の印 `BEAT_QUEST_MUGEN_ON` が切の間は読まない・書かない |
| `mh_beat_quest_open_attack_v1` | `{v:1,week,best,diff,by,sent,first,tier,plays,hard,last,all}` / 無い・`null` | ビートクエストのビートアタックの記録。データ1〜3ごと。`week` … `best`(今週の最高点)・`diff`(その難易度)・`by`(その隊の種族)・`sent`(順位へ送れた点)・`first`(週の最初の武器をもらった)・`tier`(受け取った点の段 0〜5)・`plays`・`hard`(今週のボスの強化素材をもらった)の週(月曜4時)/ `last` … 最後に受け取った1回の印(同じ1回を2度受け取らない)/ `all` … これまでの最高。読めない・先の版の時は使わず、書かない。知らない項目は残す。印 `BEAT_QUEST_ATTACK_ON` が切の間は、読みも書きもしない |
| `mh_beat_quest_mats_v1` | `{shard:数,stone:数}` / `{shard:0,stone:0}` | ビートクエストの素材(2026-12-12 r1211-038・新しいキー)。かけら(装備を分解・捨てるともらえ、鍛冶場の強化で使う)。読むときは `beatQuestNormalizeMats`(壊れていれば 0)。2026-12-12 その4: `stone`(進化の石)を足した(古い値に無ければ 0)。2026-12-12 その7(覚醒): `soul`(覚醒の魂)・`keeper`(番人の石)を足した(古い値に無ければ 0)。形は `{shard,stone,soul,keeper}`。隊員の値 `mh_beat_quest_party_v1` には `awake`(しまい場所ごとの覚醒の段 1〜2・無ければ 0)を足した。隊員の `aw` は `awake` から写した物で、読む時はいつも `awake` から作り直す(`beatQuestNormalizeParty`)。Lv の上限は表 `BEAT_QUEST_AWAKE.caps`(50・60・70)から読む |
| `mh_beat_quest_tx_v1` | `{v:1,set:{[保存キー]:書くはずだった値}}` / 無い・`null` | ビートクエストの保存の確定の印(2026-12-12・新しいキー)。分解(装備が減る + かけらが増える)のように2つ以上のキーを書く更新の前に「これから書く中身」をここへ書き、全部書けたら `null` に戻す。途中で書けなければ前の値へ戻す。途中でアプリが落ちて印が残っていたら、次に読む時に印の中身を書き切ってから消す(`beatQuestSaveReplay`・ビートクエストの保存の窓口のキー(`BEAT_QUEST_SAVE_KEYS`)以外は書かない・壊れた印と知らない版は何もしない)。ふだんは `null`。既存のキーの名前・形は変えていない。検査 `tools/mode/beat-quest-save-check.js` |
| `mh_beat_quest_weekly_v1` | `{v:1,week:"YYYY-MM-DD",soul:数,keeper:数}` / 無い・`null` | ビートクエストの覚醒の素材を今週いくつ受け取ったか(2026-12-12 r1211-038 追記12・新しいキー)。覚醒の魂は今週のボスを倒すたび・週3つまで、番人の石は無限回廊で演奏した階20に届いた潜りで週1つまで。週(月曜4:00 区切り)が替われば 0 から。読むときは `beatQuestNormalizeWeekly`(値が無い時は今週 0・値はあるのに壊れている/読めない時は受け取り済み側にして、その週を受け取り済みで書き直す)。保存の確定 `BEAT_QUEST_SAVE_KEYS.weekly` に乗る。装備を出すまで(`beatQuestAwakeMatsOn()` が偽)は読み書きしない |
| `mh_beat_quest_ui_v1` | `{sort:'new'\|'rarity'\|'power',seen:[uid]}` / `{sort:'new',seen:[]}` | ビートクエストの持ち物の画面の覚え(2026-12-12 r1211-038・新しいキー)。並べ替えと、見た物の uid(新着の赤い点を消す・400個まで・持っていない物は書くときに落とす)。読むときは `beatQuestNormalizeUi`(壊れていれば既定値)。消えても遊びには響かない |
| `mh_beat_quest_story_v1` | `{v:1,started:[話の番号],cleared:[話の番号]}` / `{v:1,started:[],cleared:[]}` | ビートクエストの物語の進み具合(2026-12-12 r1212-002・新しいキー)。`started` は始まりのお話を見た話(2回目からは始まりを飛ばして遠征へ)、`cleared` はその話の山場の敵に勝った話(次の話が開く)。読むときは `beatQuestStoryNormalize`(壊れていれば既定値・1〜99の整数だけ残す)。物語の遠征は今週の記録 `mh_beat_quest_best_v1`・全国ランキングに書かない。回想の見た印は既存の `mh_rhythm_event_story_v1` に `bq_ch1_ep<n>` を足す(終わりのお話を見たとき) |
| `mh_beat_quest_starter_v1` | `{v:1,pick:種族,joined:[入った仲間]}` | ビートクエストの最初の相棒(2026-12-14 社長「1体選んで仲間が増える」→「相棒だけ自由・仲間は物語」・新しいキー)。`pick` は第1話の途中で武器を持てる30種から選んだ相棒、`joined` は第2話・第3話で入った物語の仲間(ライガー・スエゾー・モッチーから相棒と同じ属性の子を外した先の2体)。無い・壊れている時は第1話の相棒選びから(隊や物語の進み具合では飛ばさない・窓口の判断 12/14)。3体そろうまで戦いに出るのは入った子だけ・敵の体力と攻撃は 1体 ×0.45・2体 ×0.7・ランキングに数えない。デバッグの「ビートクエストのセーブを消す」で消える(消す一覧は 39-beat-quest-starter.jsx の `BEAT_QUEST_RESET_KEYS`) |
| `mh_beat_quest_tutorial_v1` | `{v:1,seen:[案内の id]}` / `{v:1,seen:[]}` | ビートクエストの遊び方の案内を見た印(2026-12-13 r1213-001 追記13・新しいキー)。案内を見た・指した物を押したら id を足すだけ。読むときは `beatQuestTutorialNormalize`(壊れていれば空・配列でない物や知らない形の id は捨てる・64個まで)。読めないときは書かない(上書きで消さない)。第1話・第2話の教える戦いの弱め方は遠征から決める計算で、保存しない |
| `mh_beat_quest_train_daily_v1` | `{day:'YYYY-MM-DD',used:0〜5}` / 未使用 | ビートクエストの全修行場共通。出発の成功時に1回消費し、負け・中断も数える。日本時間4時をまたいだ最初の出発で新しい日を記録。壊れた値は既定値、読み込み失敗時は出発を止めて上書きしない。デバッグの進行初期化でも、その日の回数を保持する。 |
| `mh_beat_quest_train_intro_v1` | boolean / `false` | 第2話をクリアしたあとに開く修行の案内を最後まで見た印。読めないときは上書きしない。この印は進行初期化の対象外。 |
| `mh_beat_quest_open_party_v2` / `mh_beat_quest_open_best_v2` / `mh_beat_quest_open_story_v2` / `mh_beat_quest_open_tutorial_v2` / `mh_beat_quest_open_starter_v2` / `mh_beat_quest_open_weapons_v2` / `mh_beat_quest_open_wield_v2` / `mh_beat_quest_open_wield_sub_v2` / `mh_beat_quest_open_weapons_v3` / `mh_beat_quest_open_wield_v3` / `mh_beat_quest_open_combo_v1` / `mh_beat_quest_open_farm_v1` / `mh_beat_quest_open_story_equip_v1` / `mh_beat_quest_open_bag_v2` / `mh_beat_quest_open_bag_loadout_v2` / `mh_beat_quest_open_bag_book_v2` / `mh_beat_quest_open_bag_armor_v2` / `mh_beat_quest_open_ui_v2` / `mh_beat_quest_open_weekly_v2` / `mh_beat_quest_open_tx_v2` / `mh_beat_quest_open_tavern_v2` / `mh_beat_quest_open_tavern_tx_v2` / `mh_beat_quest_open_train_daily_v1` / `mh_beat_quest_open_train_intro_v1` / `mh_beat_quest_open_tech_rate_v1` / `mh_beat_quest_open_guide_v1` / `mh_beat_quest_open_resume_v1` | 下の、`open_` の無い同じ名前と同じ形 | **体験版を公開した版の記録**(2026-12-27 社長「前の体験版のデータは消しといて」→「公開の時に自動で消す」・r1226-150)。名前は公開の道具 `kokai.py` が、公開の時にまとめて置き換える。`open_` の無い27個は公開前だけの物で、公開した版は書かず、`beatQuestTriedDrop`(`39-beat-quest-starter.jsx`)が1回だけ捨てる(印は次の行)。**公開の後は、この名前を二度と替えない。** 検査 `beat-quest-tried-drop-check.js` |
| `mh_beat_quest_open_train_daily_v1`(項目を足した・2027-01-02) | `{day, used}` はそのまま。足した物(どれも無くてよい): `log:{'YYYY-MM-DD':1〜5}`(ほかの日に使った回数)・`floor:'YYYY-MM-DD'`・`far:'YYYY-MM-DD'`(数え方の目印) | 前の版は `day` と `used` だけを読む。数え方は `80-screen-rhythm-quest.jsx` の `beatQuestTrainDaily…`。使えない形は「今日は終わった」として開いた時に書き直し、元の字は `mh_corrupt_<キー>_v1` に写す |
| `mh_beat_quest_tried_drop_v1` | `{ v:1 }` / 無い = まだ捨て終えていない、または捨てる物が無かった | 公開前に試した記録27個を捨て終えた印(2026-12-29・r1226-150)。全部無くなった時に1度だけ書く。付いたら二度と捨てない。公開の印 `BEAT_QUEST_RELEASE` が切の間は書かない。キーの名前を置き換える相手には入れない |
| `mh_beat_quest_open_*`(27個) / `mh_beat_quest_tried_drop_v1` | 形は、下と上の表の同じ名前(`open_` を抜いた物)と同じ / 印は `{ v:1 }` | 体験版を公開した版が読み書きする名前(r1226-150)。`open_` の無い27個(名簿 `BEAT_QUEST_TRIED_NAMES`・`39-beat-quest-starter.jsx`)は公開前に試した記録で、公開した版が1回だけ捨てて印 `mh_beat_quest_tried_drop_v1` を付ける。★公開の後は `open_` の名前を二度と替えない。`play_v1`・`wield_see_v1`・`rank_v1`・`volume_v1`・`preview_proto`・前の `_v1` は、捨てず、名前も替えない |
| `mh_beat_quest_party_v2` / `mh_beat_quest_best_v2` / `mh_beat_quest_story_v2` / `mh_beat_quest_tutorial_v2` / `mh_beat_quest_starter_v2` / `mh_beat_quest_weapons_v2` / `mh_beat_quest_wield_v2` / `mh_beat_quest_wield_sub_v2` / `mh_beat_quest_ui_v2` / `mh_beat_quest_weekly_v2` / `mh_beat_quest_tx_v2` | 上の同じ名前の `_v1` と同じ形。`mh_beat_quest_tx_v2` は、装備の袋も一緒に書く時だけ `{ v:2, set:{…}, bag:{ mark:[2つの文字], loadout, codex } }`(bag は袋の行き先。品と素材は見分ける短い印 `mark` だけ。書く順は 印 → 袋 → ほかの記録 → 印を消す。読む時に、袋が行き先と同じなら最後まで書き、違えば印だけ捨てる。検査 `beat-quest-commit-check.js`) | 2026-12-17 体験版の再開で全員1から(社長「みんな最初からで1からのスタート」)。ビートクエストはこちらだけを読み書きする。`_v1` は端末に残したまま読まない・書かない・消さない(写しもしないので印は無い)。ランキングの控え `mh_beat_quest_rank_v1` はそのまま |
| `mh_beat_quest_guide_v1` | `{ v: 1, stop }` / 無い = やめていない | 2026-12-27 ビートクエストの案内をやめたか(r1226-247)。`39-beat-quest-guide.jsx`。やめても物語・記録・見た印(`mh_beat_quest_tutorial_v2`)は消さない。入口の「案内」で見直すと `stop` を戻す。読めない時は案内を出さない(遊びは止めない) |
| `mh_beat_quest_weapons_v3` / `mh_beat_quest_wield_v3` | 武器 `{ v:3, items:[{ uid, form, rarity, tier, plus, dup, lock?, isNew?, insc?:[{ id, v }](刻印), uniq?(専用武器の名前), nick?(付けた名前), dye?:[本体の色id, 飾りの色id] }], gifts?:['1:spear', …] }` / 持ち方 `{ 隊員の鍵: [メイン, サブ1, サブ2, サブ3] }`(uid か null) | 2026-12-24 武器と技の作り直し(r1223-229〜241)。`39-beat-quest-arm.jsx`。読み書きは保存の窓口 `BEAT_QUEST_STORE`(`arms`・`armWield`)。`gifts` はお話で渡した武器の印(`話:種類`・`39-beat-quest-arm-gift.jsx`)。武器と同じ1回で書き、終えた話なのに印の無い武器は、読める時の出発の前に渡す。知らない印は残す。**読めない・壊れている・v が3でない時は使わず、書かない**(`armOk`)。`insc` と `uniq` は読んだまま持ち、知らない物も捨てずに書き戻す(付くのは公開の印 `BEAT_QUEST_AI_ON` が入の時だけ)。武器は持ち主の種族を持たず、技は種類で決まる。前の `_v2`(武器・持ち方・サブ)は消さない・書き換えない・読まない。知らない武器・読んでよい数を超えた武器・知らない項目・上限を超えた数は、使わずに元の値のまま書き戻す。読めない武器を持っていた枠は、別の武器を入れるまで残す。検査 `beat-quest-arm-save-check.js` |
| `mh_beat_quest_combo_v1` | `{ v:1, ex:{ [種族のid]: EX を撃った回数 }, found:[編み出した合体技の印], seen:{ [印]: 最後に見た段 } }` / 無い | 2026-12-24 合体技の覚え書き(r1223-270〜277・新しいキー)。`39-beat-quest-combo.jsx`。見えてくる段は回数から毎回出すので保存しない。合体技の印(`d01`・`t01`)は、名前や組を変えても変えない・使い回さない。**読めない・壊れている・v が1でない時は、撃てるが書かない**。知らない種族・印・項目は残して書き戻す |
| `mh_beat_quest_farm_v1` | `{ v:1, gearDup:{品の uid:凸}, gearPlus:{品の uid:本当の強化。袋に書ける数(10+2×(装備ランク−1)+20)より上に育てた防具とアクセだけ。2027-01-03}, gearMore:[{at:手に入れた順の場所, it:{uid,base,rarity,armorTier?,plus?,…袋と同じ形}}](防具とアクセの121個目から。袋 `mh_beat_quest_open_bag_v2` には120個まで・着けている品は袋の側。120個までなら項目ごと無い。2027-01-03), stoneGot:{配った物の名前:かがやき石の数}, shard:周回で拾ったかけら, owed:[まだ渡していない武器], mats:{素材:数}, ticket:修行チケット, ticketGot:[チケットを渡した話], streak:{no,n}(前の連勝。2026-12-26 から読まない・消さない), dayWins:{day(朝4時区切り),n}(今日の勝利・r1223-969), exp:共有経験値, rushBest:{話:倒した数}, rushLast:最後に受け取った曲の印, bagUsed:装備の袋のかけらから使った数(合計から引く) }`(shard と owed のほかは、使った時だけ書く) / 無い | 2026-12-24 周回と育てる(r1223-341〜370・新しいキー)。`39-beat-quest-farm.jsx`。壊れた時も投げる読み方で読み、読めない時は使わず書かない(`farmOk`)。知らない項目は書く時に戻す。かけらは装備の袋の分と合計で見せ、使う時はこちらから減らす。`owed` は武器の記録が読めなかった時の落とし物で、次に渡せる時に武器と同じ1回の書き込みで移す。防具とアクセの分(印 `BEAT_QUEST_GC_ON` が入の時だけ書く・`39-beat-quest-gear-craft.jsx`): `gearDup` {品の uid: 重ねた数} / `gearOwed` [まだ渡していない品](持ち物がいっぱいの時の伝説と、袋へ書けない時の品)。検査 `beat-quest-gear-craft-check.js` |
| `mh_beat_quest_resume_v1` | `{ v:1, at:'pick' }` / `{ v:1, at:'run', no:話, tier, seed, step:勝った戦い(0か1), seen:間の場面を見たか, exp:まだ渡していない経験値, foes:[敵の種族], team:[{ k:隊員の鍵, hp:残りの割合, x?, xq? }], drop?:[選ぶ前の戦利品], armorOffers?:[その段] }` / `{ v:1, at:'done', no:話, seed, step:戦利品を決め終えた戦い, tier?, exp?, dealt?, drop?:[話の終わりの、選ぶ前の戦利品], armorOffers? }`(その回は終わった・続き無し。drop がある間は、地図を開くと選ぶ所から) / 無い・null(続き無し) | 2026-12-27 ビートクエストの物語を途中で閉じた時の続き(点検 N11・新しいキー)。`39-beat-quest-resume.jsx`。初めて進めている話だけ。最初から始めた時は null、話を終えた・負けた時は `at:'done'` にする(12/28・前の版は続き無しと読む)。戦いの区切りの分は、持ち物と同じまとめ書きで書く。無い・壊れた値・今の隊と合わない値・クリア済みの話の値は使わず、話の始めから |
| `mh_beat_quest_volume_v1` | `{ v:1, own:専用にするか, bgm, beat, se, amb }`(0〜100 の整数。beat だけ 0〜200。どれも、まだ決めていない null) / 無い(ゲームに合わせる) | 2026-12-28 ビートクエスト専用の音量(r1226-337・355・新しいキー)。`39-beat-quest-volume.jsx`。`own` が true の間だけ、ビートクエストの中で4つの値を使う。ゲームの音量(`mh_bgm_volume`・`mh_se_volume`)と `mh_rhythm_settings_v1` は読むだけで書き換えない。壊れた値は「ゲームに合わせる」と読む。始めからにしても消さない |
| `mh_beat_quest_play_v1` | `{ v:1, fx:'full'\|'short'\|'none' }` / 無い(「ふつう」) | 2026-12-24 ビートクエストの技の演出の3段(r1223-365・410・新しいキー)。`39-beat-quest-auto-ui.jsx`。壊れた値は「ふつう」と読む |
| `mh_beat_quest_tech_rate_v1` | `{ v:1, all:[最近の成績%・40まで], by:{ '種族/武器の種類:系統' か '種族/技のid': [最近の成績%・20まで] }, def:[防御の番の成績%・20まで] }` / 無い(まだ記録なし) | 2026-12-28 ビートクエストの技ごとの、いつもの成績(r1226-342・新しいキー)。`39-beat-quest-predict-ui.jsx`。ダメージ予測の「平均」の印だけに使い、強さ・ランキングには使わない。演奏した番が保存できた後に1つ足し、古い分から捨てる。無い・壊れた値は「まだ記録なし」と読む。`v` が1でない(新しい版の)値は使わず、書き戻さない |
| `mh_beat_quest_wield_see_v1` | `{ v:1, all:全員に見せるか, off:[見せない隊員の鍵] }` / 無い(全員に見せる) | 2026-12-25 ビートクエストの「武器を見せる」(r1223-732・733・749・新しいキー)。`39-beat-quest-wield.jsx`。見た目だけで、強さ・効果は変えない。無い・壊れた値は全員に見せると読む。知らない項目は消さずに書き戻す |
| `mh_beat_quest_wear_see_v1` | `{ v:1, all:[全員に見せない部位], off:{ 隊員の鍵:[見せない部位] } }`(部位は `head` 頭・`body` 体・`arm` 腕・`hang` 下げ物) / 無い(全部見せる) | 2026-12-31 ビートクエストの防具とアクセの見た目を、部位ごとに見せるか(新しいキー・公開の印 `BEAT_QUEST_WEAR_ON` が切の間は読まない・書かない)。`39-beat-quest-wear-kit.jsx`。見た目だけで、強さ・効果は変えない。武器の表示は今までの `mh_beat_quest_wield_see_v1` のまま。無い・壊れた値は全部見せると読む。知らない項目・部位は消さずに書き戻す |
| `mh_beat_quest_tavern_v2` | `{ v:1, members:[{ sp, from?, name?, colors? }] }` / 無い（控えの新しい記録なし） | 酒場で初めて編成を確定したときから使う、仲間の姿だけの台帳。個体は本編のID、物語の仲間は種族で区別。冒険の経験・覚醒・技・装備・見た目の変更は従来の個体鍵が正。新規の控えは100体まで（編成3体は別）、以前の100体超は消さない。元の種族を判断できない控えも枠を確保する。読むだけでは作らず、壊れた台帳・知らない版では酒場を書かない。本編は読み取りのみ。 |
| `mh_beat_quest_tavern_tx_v2` | `{ v:1, before:{キー:保存前の値}, after:{キー:保存予定の値} }` / `null` (未確定なし) | 酒場の入れ替えに限る、一時の復旧用。最大4つ、隊・名簿・メイン武器・サブ武器だけ。最初にこの印を書いて端末から読み直し、全項目の確定が確かめられたら消す。途中で失敗・終了したら、次にビートクエストを開くか「記録を読み直す」で全項目を保存前へ戻す。保存前/予定のどちらでもない値・不明な形式・別の未確定記録があれば、その値を上書きせず停止。修復を端末で確かめるまでビートクエストの保存窓口は更新しない。初めて読んだときに印は作らない。本編・ランキング・ほかの冒険の保存は対象外。 |
| `mh_beat_quest_bag_v2` / `mh_beat_quest_bag_loadout_v2` / `mh_beat_quest_bag_book_v2` | `mh_gear_common_v1` / `_loadout_v1` / `_book_v1` と同じ形 / 無い(空から) | 2026-12-17 ビートクエスト専用の装備の袋(社長「ダンジョンの共通の装備はビークエでは使わせない」)。ビートクエストは共通の袋 `mh_gear_common_*` と前の `mh_beat_quest_gear_v1` などを読まない(ダンジョンは共通の袋をそのまま使う)。読めない時は「読めた」にしない |
| `mh_beat_quest_story_equip_v1` | `{ v:1, importedFrom:'bag_loadout_v2', members:{ 隊員の保存ID:{armor:UIDまたはnull, acc:[UIDまたはnull×3]} } }` / 無い | 物語・修行だけの装備位置。無い時は専用の袋の旧胸→防具・旧腕/お守り/楽器→アクセ1/2/3として読む。初回の付け替えで移行の印と一緒にこのキーだけ保存。壊れている時は旧装備表示のみで新キーを上書きせず、装備消費も止める。今週のボス・ビートダンジョン・武器・袋・IDは変えない。 |
| `mh_beat_quest_bag_armor_v2` | `{ v:1, current:{ seal, items:[{ uid, base, armorTier, rarity, plus, star }] }, pending? }` / 無い(段の品が無い) | 2026-12-17 胸の防具の段(#10093)の控え。同じ日に防具・アクセの全部(腕・お守り・楽器・胸のほかの品)の装備ランク(位)にも広げた(台帳 r1217-009・形は同じ・base が増えただけ)。専用の袋の品には段なしの形だけを書き、段・レア度・+10超の強化はここに控える(袋の armorSeal で照合)。読めない・合わない時は段の品の書き換えだけを止め、ほかの記録は書ける。ダンジョンの共通の袋は読まない(ミハリの指摘 a) |
| `mh_gear_common_v1` | `{v:1,items:[{uid,base,from:'dungeon'\|'quest',rarity,plus?(0〜10),affixes?,insc?,star?,lb?,floor?,lock?,isNew?}],mats:{shard,stone,soul,keeper}}` / 無い | 共通の装備の持ち物(ビートクエストにまとめる ①・2026-12-13・r1213-001 追記34・38・新しいキー)。ダンジョンとビートクエストの持ち物・かけら(足し合わせ)・進化の石・覚醒の素材を1つに。受け取るのは120個まで。**受け取ってよい数と、読んでよい数は別**(2027-01-02): 多く入った記録を開いても捨てず・隠さず、全部見せる。読む側は`BEAT_GEAR_BAG_READ_MAX`(2000)・ビートクエストの装備は `BEAT_QUEST_GEAR_READ_MAX`(1000)。検査 `tools/mode/beat-quest-bag-over-check.js`。ダンジョンの `plus`(0〜5)は2倍で入れる。読み込みは `beatGearNormalize`(39-beat-gear-common.jsx)。古いキー(`mh_rhythm_dungeon_gear_v1`・`mh_beat_quest_gear_v1`・`mh_beat_quest_mats_v1`)は書き換えず残す。使い始めるのはまとめた形を出すとき(公開の印・見る印)。検査 `tools/mode/beat-gear-common-check.js` |
| `mh_gear_common_loadout_v1` | `{dungeon:{arm?,chest?,charm?},quest:{[隊員の鍵]:{weapon?,arm?,chest?,charm?,inst?}}}` / 無い | 共通の装備の付け方(新しいキー)。演奏(ダンジョン・無限回廊)は3枠・戦いは5枠。古い `mh_rhythm_dungeon_loadout_v1`・`mh_beat_quest_loadout_v1` から一度だけ写す(ビートクエストの「飾り」は腕・胸・お守りへ。行き先がぶつかったら先の枠の物を残す)。読み込みは `beatGearNormalizeLoadout` |
| `mh_gear_common_book_v1` | `{seen:{'d:土台'\|'q:土台':数}}` / 無い | 共通の装備の図鑑(新しいキー)。`mh_rhythm_dungeon_collection_v1` と `mh_beat_quest_gear_book_v1` を一度だけ足し合わせる。読み込みは `beatGearNormalizeCodex` |
| `mh_gear_common_migrated_v1` | `{v:1,at:時刻,d:数,q:数}` / 無い | 共通の装備へ写し終えた印(一度きり・新しいキー)。この印があれば二度と写さない(かけらの二重取りを作らない)。新しい3つのキーを全部書けた時だけ最後に置く。ダンジョンの潜りの途中(`mh_rhythm_dungeon_run_v1`)は写さず、終わってから。`beatGearMigrate` |
| `mh_beat_quest_weapons_v1` | `{v:1,items:[{uid,sp,form,rarity,plus,star,insc,lock,isNew,techs:[{slot:'n'\|'u'\|'L',stage,pick,mastery}\|{slot:'f'\|'x',id?,lv,mastery}]}],scores:{形か添えの技の id:数},plain:{今の装備の uid:{stage,pick,mastery}}}` / 無い | ビートクエストの血統の専用武器の持ち物と、武器の技の熟練(2026-12-14・r1213-001 追記1〜4・新しいキー)。受け取るのは120本まで・読むのは1000本まで(`BEAT_QUEST_WEAPON_READ_MAX`・今の武器 `_v3` も同じ)。読み込みは `beatQuestNormalizeWeapons`(39-beat-quest-weapon.jsx・壊れた1本だけ落とし、段・数は幅に収める)。`plain` は今の武器の枠の物(木の剣など)を「ふつうの武器」として持つときの熟練。今の装備のキー(`mh_beat_quest_gear_v1`・`mh_gear_common_*_v1`)は書き換えない。段1は形と正規化だけで、読み書きは段3から(公開の印の中)。検査 `tools/mode/beat-quest-weapon-check.js` |
| `mh_beat_quest_wield_v1` | `{隊員の鍵:武器の uid}` / 無い | ビートクエストの隊員ごとに持たせた専用武器(2026-12-14・新しいキー)。持ち物に無い uid・その子が持てない武器・2体で同じ1本は読まない(今の装備の武器の枠へ戻る)。読み込みは `beatQuestNormalizeWield`。読み書きは段3から |
| `mh_beat_quest_wield_sub_v1` | `{隊員の鍵:[{u:武器の uid, s:"n"\|"u"}]}`(3本まで) / 無い | ビートクエストの隊員ごとのサブ武器(2026-12-14・社長の案A・新しいキー)。サブ1本につき選んだわざ1つ(威力はメインと同じ)と、その武器の数字の 30% の上乗せ(社長 12/14 の直し)。持ち物に無い uid・その子が持てない武器・メインと同じ1本・ほかの子が持っている1本は読まない。読み書きは段3から(いまは正規化だけ) |
| `mh_rhythm_dungeon_loadout_v1` | `{arm?,chest?,charm?}`(uid) / `{}` | ビートダンジョンの違う遊びで付けている3つ。持ち物に無い・枠の合わない物は読み込みで外す(`rhythmDungeonNormalizeLoadout`)。潜り始めに潜りへ持ち込む(無限回廊の素潜りでは持ち込まない) |
| `mh_rhythm_listen_hud_v1` | `'1'` / `'0'` / 無し | 曲鑑賞(🎧)の画面の「判定・コンボ」入/切(2026-11-23 r1119-151 追記・30-rhythm-play.jsx の `rhythmListenHudRead`)。鑑賞のあいだだけ判定の文字とコンボ数をまとめて出す・隠す。ふつうに遊ぶ時のオプション(`mh_rhythm_settings_v1` の `judgmentTextDisplay`・`comboDisplay`)は変えない。無い・壊れているときは、オプションのどちらかが入なら入。2026-11-24 r1119-162 からは書かない(下の2つが無いときに読むだけ) |
| `mh_rhythm_listen_judge_v1` | `'1'` / `'0'` / 無し | 曲鑑賞の画面の「判定」入/切(2026-11-24 r1119-162・30-rhythm-play.jsx の `rhythmListenFlagRead`)。鑑賞のあいだだけ判定の文字(切なら FAST・SLOW も)を出す・隠す。オプションは変えない。無いときは `mh_rhythm_listen_hud_v1`、それも無ければオプションのどちらかが入なら入 |
| `mh_rhythm_listen_combo_v1` | `'1'` / `'0'` / 無し | 曲鑑賞の画面の「コンボ」入/切(2026-11-24 r1119-162)。鑑賞のあいだだけコンボ数を出す・隠す。無いときの読み方は上と同じ |
| `mh_rhythm_view_options_v1` | 演奏の設定と同じ形のオブジェクト + `viewSongTitle`(真偽) / 無し | 鑑賞専用のオプション(2026-12-11 r1211-032)。曲鑑賞(通常鑑賞・MV鑑賞)のときだけ演奏の設定の代わりに使う。読むときは `normalizeRhythmViewOptions`(壊れた値は既定)。無い・空のときは、その時の演奏の設定を写して保存する(判定・コンボは上の鑑賞の入/切を引き継ぐ・そのキーは読むだけ)。演奏の設定 `mh_rhythm_settings_v1` には書かない |
| `mh_rhythm_rank_v1` | object / `normalizeBeatRank` | モンヒロビートのビートランク(2026-10-29・18-player-rank.jsx)`{ v:1, xp(経験値の合計), day(その日はじめての1曲を数えた日 JST), dayFirst, got(ごほうびを配り終えたいちばん上のランク), k(全国ランキング rhythm_beat_ranks へ書くときの持ち主の鍵) }`。上限なし・全員ランク1から。壊れた値は0・空として読む。マスモンの「ビートLv」とは別物 |
| `mh_rhythm_event_reward_v1` | string[] / `[]` | イベント報酬を受け取り済みのイベントID。二重受取を防ぐためのフラグ(入賞しなかった場合もここへ入れて、問い合わせ直さないようにする。`docs/spec/RHYTHM_RANKING.md` §9.1) |
| `mh_battle_fx_boost_trial_v1` | `'new'` / `'old'` / `'swap'` / 未設定 | デバッグ画面の「技の新しい演出を試す」。この端末だけの見た目の切り替え(未設定なら公開フラグに従う) |
| `mh_rhythm_canvas_v1` | `'canvas'` / `'dom'` / 未設定 | デバッグ画面の「ノーツの描き方」の上書き(未設定なら公開フラグに従う) |
| `mh_rhythm_gpu_band_v1` | `'gpu'` / `'off'` / 未設定 | デバッグ画面の「スライドの帯の描き方(検証用)」。未設定 = 既定(2026-10-11 から、ノーツを WebGL で描いているときは帯・区切りの線・ノーツの板を GPU で描く)。`'gpu'` = 描画方式に関係なく WebGL+GPU。`'off'` = 使わない |
| `mh_rhythm_floor3d_proto_v1` | `'on'` / `'on2'` / `'on3'` / `'a3d'` / `'c3'` / `'c3b'` / 未設定 | デバッグ画面の「床と空中の見た目(試作)」(2026-10-16)。`'on'` = 地上のノーツを床に寝た台形・空中のノーツを側面と厚みのある箱にする(色は今のまま・見た目だけ)。`'on2'` = 試作2(空中の真下の濃い影と導線・宙に立った箱・空中スライドの床の影と幕。GPU の帯は使わない)。`'c3b'` = 案3の2段目(1段目+カメラを寝かせる。道の遠近と押す場所を同じ計算で替える)。`'c3'` = 案3(空中のタップを明るく薄い板と光る縁・空中スライドを光の帯。GPU の帯は使わない)。`'a3d'` = 段階A(空中のタップ・スライドを WebGL の本物の3D で。地上は今のまま)。`'on3'` = 試作3(空中の層のガラスの床と道の端の柱・空中の立方体・空中スライドの管。GPU の帯は使わない)。未設定 = 今の見た目。演奏を始めるときに1回読む。判定・入力には使わない |
| `mh_rhythm_sky_note_look_v1` | `'3d'` / `'normal'` / 未設定 | モンヒロビートの設定「空中のノーツの見た目」(2026-10-17)。`'3d'` = 立体(段階A: 空中のタップを光の当たる箱・空中スライドを丸い管。ノーツを WebGL で描くときだけ)。未設定・`'normal'`・壊れた値 = いつもの。既定の「いつもの」を選ぶとキーを消す。未設定で `mh_rhythm_floor3d_proto_v1` が `'a3d'` の端末は立体として読む。選び直すと `mh_rhythm_floor3d_proto_v1` の `'a3d'` だけを消す(ほかの試作の値は残す) |
| `mh_rhythm_light_v1` | `'on'` / `'off'` / `'hit'` / `'scene'` / 未設定 | 演奏の光の新しい見せ方(2026-12-22・叩いた時の光・サビ「月が満ちる」・曲の終わり「月蝕」)を、公開の前に見比べる口。`'on'` = 入 / `'off'` = 切 / `'hit'` = 叩いた時の光だけ / `'scene'` = サビと曲の終わりだけ。未設定・壊れた値 = 公開の印 `RHYTHM_LIGHT_RELEASE`(叩いた時の光)・`RHYTHM_SCENE_LIGHT_RELEASE`(サビと曲の終わり。どちらも社長の合図まで切)のとおり。モンヒロビート デバッグの「設定・記録」の欄(`30-rhythm-light-debug.jsx`)が書く。読むのは `30-rhythm-light-pen.jsx` の `rhythmLightWanted`。見た目だけ(判定・点・記録には触れない) |
| `mh_rhythm_mon_layers_v1` | `'on'` / 未設定 | デバッグの「🧪 確認待ちの試作」の「モンスターノーツのかくつきの手当て」(2026-10-16)。`'on'` = 両サイドのマスモンの絵と光の輪を曲の前から GPU の層にしておく(見た目は同じ)。未設定 = 今まで |
| `mh_rhythm_mon_steady_v1` | `'off'` / 未設定 | デバッグの「🧪 確認待ちの試作」の「モンスターノーツのかくつきの直しを止める」(2026-12-22)。未設定・ほかの値 = 直しが入(叩いた瞬間に新しい層・並べ直しを作らない)。`'off'` = 前の動き。見た目・判定は同じ |
| `mh_rhythm_edge_aa_v1` | `'msaa'` / 未設定 | デバッグの「🧪 確認待ちの試作」の「ノーツのふちのならし方を前に戻す」(2026-12-22)。未設定・ほかの値 = 新しいならし方(形のふちに1画素のうすれる帯を足す)。`'msaa'` = 前のならし方(ブラウザの機能・antialias)。変わるのはふちの1画素の濃さと重さだけで、判定・スコアは同じ。演奏を始めるときに読む |
| `mh_rhythm_easy_view_proto_v1` | `'on'` / 未設定 | デバッグの「🧪 確認待ちの試作」の「見やすい視点」(2026-12-22)。未設定・ほかの値 = 今の月蝕。`'on'` = 空中のある譜面を月蝕・月蝕（固定）で遊ぶときだけ、空中の面に厚みと床の影が付き、地上の板は床に寝た形、空中の板は塊になり、上がり下りするスライドに床まで届く坂が付く(傾き・視点の動きは止まる)。見た目だけで、道の形・ノーツの位置・判定・スコアは同じ。公開の印 `RHYTHM_CLEAR_VIEW_RELEASE` が入ると、この値を読まずに全員に効く。演奏を始めるときに読む |
| `mh_rhythm_mon_ab_v1` | `'1'` / `'2'` / 未設定 | デバッグの「🧪 確認待ちの試作」の「モンスターノーツのかくつき調べ(1)(2)」(2026-10-27)。入れた日だけ、1曲の中のモンスターノーツごとに叩いた瞬間の演出を1つずつ止め、止めた物を実機の記録(stats.mon の i.ab)に控える。`'1'` = 跳ね/能力名/光の輪/止めない、`'2'` = 金色の光/音/カットイン/全部。見た目と音だけで、判定・スコア・ライフ・能力の効き目・保存は変えない。演奏を始めるときに1回読む |
| `mh_rhythm_prepare_v1` | `'on'` / `'off'` / 未設定 | デバッグ画面の「演奏前の準備(検証用)」(未設定なら既定。2026-10-11 から する) |
| `mh_rhythm_canvas_hits_v1` | `'canvas'` / `'dom'` / 未設定 | デバッグ画面の「叩いたときの光の描き方(検証用)」。未設定 = 既定(2026-10-11 から canvas)。`'dom'` = 今までどおり画面の要素で光らせる |
| `mh_rhythm_hit_spark_v1` | `'on'` / `'off'` / 未設定 | デバッグ画面の「叩いたときの光の粒(検証用)」。`'on'` = 焼いた丸を貼る(軽い)・`'off'` = 今の形・未設定 = 既定(今の形)。2026-10-12 |
| `mh_rhythm_stage_canvas_v1` | `'on'` / `'off'` / 未設定 | デバッグ画面の「動く物を1枚の板へ描く」。地上の押した光を、画面の部品ではなくノーツと同じ板へ描く。未設定 = 既定 = **入**(2026-12-06 から・全曲。それまでは切で Sheriruth の HELL だけ)・`'on'` = 入・`'off'` = 切(前の描き方。2026-12-06 に足した値)。前の版の「既定(切)」はキーを消していたので、その端末も未設定として入になる。見た目の切り替えだけで、進行・記録には関わらない。2026-12-06(`30-rhythm-stage-canvas.jsx`・資料 `docs/progress/beat-canvas-2026-12-05/README.md`) |
| `mh_rhythm_hud_look_v1` | `'1'`(刃)・`'0'`(前の表示)/ 未設定 | 演奏中の表示「刃」を使うか。デバッグ画面で選ぶ。未設定やほかの値 = 公開の印 `RHYTHM_HUD_LOOK_RELEASE` のとおり。見た目だけで、判定・進行・記録には関わらない。2026-12-22(`30-rhythm-hud-look.jsx`・資料 `docs/progress/beat/hud-blade-2026-12-22/README.md`) |
| `mh_rhythm_stage_gl_v1` | `'css'` / `'webgl'` / 未設定 | デバッグ画面の「ライブ背景の描き方」の上書き(未設定ならノーツが WebGL のときだけ WebGL) |
| `mh_rhythm_look_intro_seen_v1` | `true` / 未設定 | 曲えらびで一度だけ出す「見た目の設定」の助手の案内を見たか(未設定なら出す) |
| `mh_rhythm_play_defaults_restored_v1` | `true` / 未設定 | モンヒロビートの設定の一度きりの戻し(ライブ背景「派手」→「シンプル」・フレームレート「省電力」→「端末に合わせる」。保存値がその当時の既定と同じときだけ)を済ませたか。二度走らせないためのフラグ(`restoreRhythmPlayDefaultsOnce`) |
| `mh_rhythm_six_lane_seen_v1` | `true` / 未設定 | 道が6レーンになり MASTER に横フリックが出ることを、曲えらびで一度だけ伝える助手の案内を見たか(未設定なら出す) |
| `mh_tactics_intro_seen_v1` | `true` / 未設定 | タクティクスバトルの導入会話を見たか(β公開後に1度だけ流す) |
| `mh_rhythm_hell_story_seen_v1` | `true` / 未設定 | 難易度 HELL のお話「空まで届くビート」を見たか(2026-10-11。HELL の公開まで読み書きしない。デバッグから見たぶんは立てない) |
| `mh_rhythm_hell_story_seen_preview_proto` | `true` / 未設定 | デバッグの「公開の印が真だったら」で HELL のお話を見たか(2026-10-12)。本番のキー `mh_rhythm_hell_story_seen_v1` とは別にして、試した人が公開のときに見そびれないようにする |
| `mh_rhythm_hell_best_rescaled_v1` | `true` / 未設定 | 一度きりの移行の完了の印(2026-10-12)。HELL の満点を 110万→105万にしたので、`mh_rhythm_best_v1` の各曲の `HELL.bestScore` を一度だけ 105/110 倍(切り捨て)に縮める。印を先に立ててから書き直すので二重に縮めない。5難易度の記録には触らない。記録が無い端末にも印だけ立つ(起動時の移行・60-app.jsx。計算は `rescaleRhythmHellBestScores`) |
| `mh_rhythm_hell_preview_proto` | `'1'` / 未設定 | デバッグ専用。HELL の「公開の印が真だったら」を試す(2026-10-12)。本番の印 `RELEASE_FLAGS.rhythmHell` は変えない |
| `mh_rhythm_first_lane_v1` | `'STILL'` / `'MOVE'` / 未設定 | 演奏の設定(`mh_rhythm_settings_v1`)の保存が無い時に、どちらの初めの値を使う端末か(2026-12-23 社長「デフォルトはかえてね 演奏の」・もう遊んでいる人は「そのまま」。25-storage.jsx の `rhythmFirstLane`)。SINGULARITY の公開の印(`RHYTHM_SINGULARITY_RELEASE`)が入った版で最初に開いた時に、1度だけ決めて書く。`'STILL'` = 初めて演奏する端末(「月蝕（固定）」・視点演出は切から) / `'MOVE'` = 前から遊んでいる端末(設定の保存か、遊んだ記録・ビートランクの経験値がある。今までどおり「月蝕」)。保存してある設定・鑑賞の設定(`mh_rhythm_view_options_v1`)には触らない。印が切のあいだは読まず・書かない。バックアップを戻した時、記録があってこの印が無ければ消して、次に開いた時に決め直す(`data/mhsave-backup.js` の一覧) |
| `mh_rhythm_singularity_preview_v1` | `'1'` / 未設定 | デバッグ専用。SINGULARITY の「公開の印が真だったら」を試す(2026-12-22)。本番の印 `RHYTHM_SINGULARITY_RELEASE` は変えない。印が切のあいだは、試して出した点もランキングへ送らない |
| `mh_rhythm_singularity_notice_v1` | `'1'` / 未設定 | SINGULARITY を初めて選んだ時の一言(「激しく動く視点で遊びます」)を見たか(2026-12-22)。無ければ1回だけ出す。端末で「視差効果を減らす」を入れている人には、この印に関わらず毎回出す |
| `mh_home_refresh_preview_proto` | `'1'` / 未設定 | デバッグ専用。刷新したホームと各入口を公開の前に見る(2026-12-22)。読み込み時に1回だけ読む。本番の印 `HOME_REFRESH_PUBLIC_RELEASE` は変えない |
| `mh_rhythm_dungeon_story_preview_proto` | `'1'` / 未設定 | デバッグ専用。ビートダンジョンのお話(HOME の5話・ダンジョンの中のひとこと)を公開の前に見る(2026-12-10)。本番の印 `RHYTHM_DUNGEON_STORY_PUBLIC_RELEASE` は偽のまま。お話を見た印は今ある `mh_rhythm_event_story_v1` の id(`rhythm_dungeon_story_1`〜`5`)で、新しいキーは作らない |
| `mh_rhythm_dungeon_preview_proto` | `'1'` / 未設定 | デバッグ専用。ビートダンジョンを公開の前に見る(2026-12-10)。本番の印 `RHYTHM_DUNGEON_PUBLIC_RELEASE` は変えない |
| `mh_rhythm_dungeon_v2_preview_proto` | `'1'` / 未設定 | デバッグ専用。ビートダンジョンの「違う遊び」(分かれ道・呪いの階・新しい強化・落とし物・装備 r1210-102)を公開の前に見る(2026-12-10)。潜り始めに読む。本番の印 `RHYTHM_DUNGEON_V2_RELEASE` は変えない |
| `mh_rhythm_dungeon_hs_preview_proto` | `'1'` / 未設定 | デバッグ専用。ビートダンジョンのハクスラの追加(図鑑など r1211-012)を公開の前に見る(2026-12-11)。本番の印 `RHYTHM_DUNGEON_CODEX_RELEASE` などは変えない |
| `mh_rhythm_dungeon_short_preview_proto` | `'1'` / 未設定 | デバッグ専用。ビートダンジョンの階が短くなった形(3択・続きから・2026-12-17)を、週の区切り `RHYTHM_DUNGEON_SHORT_AT` より前に見る。見る印の回は記録とランキングに入れない |
| `mh_beat_quest_preview_proto` | `'1'` / 未設定 | デバッグ専用。ビートクエストと入口まとめ(モード選びのダンジョン・無限回廊を1枚にまとめる)を公開の前に見る(2026-12-11 段1)。本番の印 `BEAT_QUEST_RELEASE` は偽 |
| `mhdev_screen_fill_v1` | `'on'` / `'off'` / 未設定 | 設定の「画面を下まで使う」(2026-12-27)。iPhone のアイコンから開いた時に、画面を下の端まで使うか。`'off'` のほかは入(既定)。端末ごとの事情で決める物なので、名前は `mhdev_`(セーブの書き出しに入らず、別の端末へ引き継がれない)。読むのは配る HTML の `__mhFill` |
| `mh_sky_box_look_proto` | `'z'`・`'a'`・`'c'` / 未設定 | デバッグ専用。SKY TAP の見た目の案を見比べるための選択(2026-10-11)。未設定なら既定の案B(赤い板・社長の決定)。ふつうのプレイは書かない |
| `mh_sky_lane_look_proto` | `'none'`・`'a'`〜`'c'`・`'d1l'`・`'d1m'`・`'d2l'`・`'d2m'`・`'el'`・`'elp'` / 未設定 | デバッグ専用。空中のレーンの見せ方の案を見比べるための選択(2026-10-11)。未設定なら案E はっきり(`'em'`・2026-10-12 社長の決定で既定。それまでは「なし」)。ふつうのプレイは書かない **2026-10-13 からは、HELL の公開後にオプションの「表示」タブ「空中の道の見え方」(はっきり=em・控えめ=el・なし=none だけを書く)からも書く**(キー・値の意味・既定は変えない。「保存」を押したときに書く) |
| `mh_hell_vis_proto` | `'now'`・`'v1'` / 未設定 | デバッグ専用。HELL の見やすさの案(空中の判定線の長さ・空中の板の明るさ・空中スライドの色・板の影)を見比べる(2026-10-12)。未設定なら案2 はっきり(`'v2'`・2026-10-12 社長の決定で既定)。ふつうのプレイは書かない |
| `mh_hell_sky_hit_proto` | `'on'`(短い柱)・`'far'`(奥まで)・`'off'` / 未設定 | デバッグ専用。HELL で空中を叩いたときに、空中の線の高さにレーンの柱の光を出す案を見比べる(2026-10-12)。未設定なら奥まで(2026-10-12 夜 社長の選択。その前は短い柱が既定。切を選ぶと `'off'` を保存する)。ふつうのプレイは書かない **2026-10-13 からは、HELL の公開後にオプションの「軽さ・演出」タブ「空中を叩いた柱の光」からも書く**(キー・値の意味・既定は変えない。「保存」を押したときに書く) |
| `mh_rhythm_sky_line_offset_v1` | 数(画面の高さの%・0.5刻み・-60〜60。2026-10-14 に ±8 から広げた。古い版は ±8 に丸めて読む)/ 未設定 | モンヒロビートの「空中の判定ライン」(2026-10-14)。実際の高さは画面に収まるよう `rhythmSkyLiftWith` で抑える。HELL の空中の判定線を、地上の判定線からの高さ(`RHYTHM_SKY_LIFT`)に足し引きしてずらす。上が+。空中のノーツ・空中の線・空中を受け付ける範囲が一緒に動く(地上を受け付ける範囲は動かない)。未設定・0なら今の位置(0のときはキーを消す)。数でない・範囲の外は正規化(`rhythmNormalizeSkyLineOffset`)。オプションの「保存」で書く |
| `mh_rhythm_ground_accept_pct_v1` | 数(%・5刻み・50〜100)/ 未設定 | モンヒロビート(HELL)の「地上を受け付ける範囲の広さ」(2026-10-14)。地上の線より上へはみ出して受け付けている部分だけを縮める(100が今の広さ・上限)。未設定・100なら今までどおり(100のときはキーを消す)。数でない・範囲の外は正規化(`rhythmNormalizeAcceptWidth`)。空中の範囲を狭めたときは、案A の自動の動きも狭めた範囲の外へは広げない。オプションの「保存」で書く |
| `mh_rhythm_sky_accept_pct_v1` | 数(%・5刻み・50〜100)/ 未設定 | モンヒロビート(HELL)の「空中を受け付ける範囲の広さ」(2026-10-14)。空中の線より下へはみ出して受け付けている部分だけを縮める(100が今の広さ・上限)。未設定・100なら今までどおり(100のときはキーを消す)。数でない・範囲の外は正規化(`rhythmNormalizeAcceptWidth`)。空中の範囲を狭めたときは、案A の自動の動きも狭めた範囲の外へは広げない。オプションの「保存」で書く |
| `mh_rhythm_sky_accept_top_pct_v1` | 数(%・10刻み・50〜300)/ 未設定 | モンヒロビート(HELL)の「空中の受付の上の端」(2026-10-14)。空中のノーツを受け付ける上の端を、空中の線から上へ画面の高さの20%×この値(%)にする。未設定・100なら既定(100のときはキーを消す)。数でない・範囲の外は正規化(`rhythmNormalizeSkyAcceptTop`)。オプションの「保存」か、演奏画面での合わせの「保存して戻る」で書く |
| `mh_sky_tap_distinct_proto` | `'white'`・`'block'`・`'deep'` / 未設定 | デバッグ専用。空中のタップを上フリックと見分けやすくする板の案(白い板/厚い赤い角材/深い赤+太い白い縁)を見比べる(2026-10-12)。未設定なら今のまま。ふつうのプレイは書かない |
| `mh_flick_up_color_proto` | `'fuchsia'`・`'silver'`・`'lemon'`・`'white'` / 未設定 | デバッグ専用。上フリックの色の案(マゼンタ紫/白銀/レモン黄/白)を見比べる(2026-10-12)。未設定なら今のピンク。読み込み時に1回だけ読む。ふつうのプレイは書かない。**同日の社長の決定(上フリックはピンクのまま)で切り替えを外し、いまは読まない**(端末に残った値は無視される) |
| `mh_sky_note_color_proto` | `'off'`・`'thin'`・`'k1'`・`'k2'`・`'k3'`(・既定と同じ `'deep'` は書かない)/ 未設定 | デバッグ専用。HELL の空中のノーツの色の組を見比べる(2026-10-12)。**未設定なら deep=空中のタップ 深い赤・縁を細く薄く(同日の社長の決定で既定。右手の空中の長押しは桃のまま)**。off=前の見た目(明るい赤・白い縁)/thin 前の色で縁だけ薄く/組1 タップ深い赤・右手マゼンタ紫/組2 タップ白銀・右手深い赤/組3 タップ深い赤・右手白銀(組はどれも白い縁を細く薄く)。既定以外を選んだ人の値はそのまま使う。既存のデータは読まない・変えない |
| `mh_monster_note_gold_proto` | `'goldGlow'`・`'now'`(・前の版で書いた `'gold'`)/ 未設定 | デバッグ専用。マスモンのノーツの形を見比べる(2026-10-12)。**未設定なら金の板(同日の社長の決定で既定)**。`goldGlow`=金の板+強い光・`now`=前の形(琥珀色)を選んだ人の値はそのまま使う。読み込み時に1回だけ読む。ふつうのプレイは書かない |
| `mh_hell_sky_text_proto` | `'above'` / 未設定 | デバッグ専用。HELL の空中の判定の文字の位置(2026-10-12)。未設定なら空中の線のすぐ下(社長の決定で既定)。`'above'` は前の位置(線の38px上) **2026-10-13 からは、HELL の公開後にオプションの「表示」タブ「空中の判定の文字の位置」からも書く**(キー・値の意味・既定は変えない。「保存」を押したときに書く) |
| `mh_rhythm_judge_text_pos_proto` | `'raise'`・`'fade'`・`'both'` / 未設定 | デバッグ専用。地上の判定の文字の置き場所の案(道の中ほどへ上げる/半分透かす/両方)を見比べる(2026-10-12)。未設定なら今の位置。空中のある譜面では効かない。ふつうのプレイは書かない |
| `mh_rhythm_judgment_snap_v1` | `'on'`・`'off'` / 未設定 | デバッグ専用。判定の文字の大きさを、なめらかに変えず一度で変える(2026-10-12・ドライバーくん #2842・発熱の手当て)。未設定なら一度で(2026-10-12 社長の決定で既定に。`'off'` を保存した人は今までの形のまま)。ふつうのプレイは書かない |
| `mh_rhythm_input_rec_v1` | `'on'` / 未設定 | デバッグ専用。モンヒロビートの演奏中の入力(指の時刻・位置・接触の幅)と判定の出来事を記録する(2026-10-15・ドライバーくん)。記録そのものは保存せずメモリに最後の1曲分だけ持ち、デバッグ設定の「最後の演奏の記録をコピー」で取り出す。判定・スコア・ランキングには使わない。ふつうのプレイは書かない |
| `mh_bgm_light_v1` | `'on'` / 未設定 | デバッグ専用。場面のBGM(タイトル・ホーム・バトルなど)を軽く持つ(24kHz に落とし、持つのは2本まで)(2026-10-16・ドライバーくん・社長の決定「案1＋案2」)。未設定なら今までどおり。モンヒロビートの曲・効果音には効かない。ふつうのプレイは書かない |
| `mh_audio_outlet_log_v1` | `[{ at, which, up, app, build, before, after, tries, ua }]` / `[]` | 音の出口が動かず、作り直した時の足あと(2026-12-27)。新しい8件だけ。`which` = `bgm`・`se`、`before`・`after` = 作り直す前と1.5秒後の「状態/時計/周波数」。端末の中だけで、名前や ID は入れない。デバッグ設定の「音の記録」で読む。壊れていれば空として始める。書けなくても遊びには関わらない |
| `mh_debug_entry_v1` | `'1'` / 未設定 | デバッグ専用。デバッグ設定を一度でも開いた端末だけ、設定の画面に「🧪 デバッグ設定」の入口を出す(2026-10-16・ドライバーくん)。ふつうのプレイは書かない |
| `mh_debug_unlocked_v1` | `'1'` / 未設定 | デバッグ専用(2026-10-20)。デバッグ設定の入口で合言葉が合った端末だけ `'1'`。次から合言葉を聞かない。合言葉そのものは保存しない |
| `mh_debug_trials_seen_v1` | 文字の配列 / `[]` | デバッグ専用。デバッグ設定の「確認待ちの試作」で、入/切を一度でも押した試作の id(NEW の印を外すため)(2026-10-16)。配列でない・文字でない要素は捨てて読む。最大100件 |
| `mh_debug_menu_open_v1` | 文字の配列 / `[]` | デバッグ専用。デバッグメニューで開いたままにしているまとまりの id(`monster-look`・`battle` など。2026-10-27)。この端末の見た目だけで、遊び・記録には関わらない。壊れていれば全部閉じた状態で始める |
| `mh_tactics_hate_proto_v1` | `'on'` / 未設定 | デバッグの「🧪 確認待ちの試作」の「タクティクスのヘイト(試作)」(2026-10-17)。`'on'` = タクティクスバトルで、目立った子ほど狙われやすくなり、名前の横に🔥が出る(数字は `TACTICS_HATE`)。未設定 = 今までの狙い方。ヘイトの値そのものはバトル中だけで保存しない。**2026-10-18 に公開してからは読まない**(公開の印 `RELEASE_FLAGS.tacticsHate` で全員に効く)。キーは消さず残す |
| `mh_monster_type_proto_v1` | `'on'` / 未設定 | デバッグの「🧪 確認待ちの試作」の「モンスターのタイプ表記(試作)」(2026-10-17)。`'on'` = 図鑑・図鑑の詳細・パーティ選びにタイプの印を出す(表は `MONSTER_TYPES` / `MONSTER_TYPE_OF`)。未設定 = 出さない。タイプはタクティクスのヘイトの増え方にだけ効き、印の入/切とは関係なくヘイトの試作が入なら使われる。**2026-10-18 に公開してからは読まない**(公開の印 `RELEASE_FLAGS.tacticsHate` で全員に出る)。キーは消さず残す |
| `mh_sky_reach_adapt_proto` | `'1'` / `'0'` / 未設定 | HELL の空中の受け付けの下の境目を、その人の構えに合わせて下げる(案A・2026-10-12・テンポくん)。**未設定なら入**(2026-10-12 社長の決定で既定を入に)。`'0'` は切(固定の境目)を選んだ人。デバッグの切り替えで書く。前は切を選ぶとキーを消していたので、その人も未設定=入になる |
| `mh_tactics_ex_intro_seen_v1` | `true` / 未設定 | タクティクスで「距離枠をタップするとEXが開く」を一度だけ伝える案内を見たか(公開フラグ `tacticsExSkills` と同じで出し入れ) |
| `mh_tactics_clear_seen_v1` | `{order?:true, skill?:true}` / 未設定 | タクティクスの戦いの画面を分かりやすくした形(全画面の一新の印の内側)の、一度だけの知らせを見たか。`order` = 並びが新しくなった知らせ、`skill` = カードの下のボタンで技を替えられる知らせ。無い・壊れているときは「まだ見ていない」(知らせがもう一度出るだけ) |
| `mh_tactics_ex_tap_hint_seen_v1` | `true` / 未設定 | タクティクスで、EXスキルが初めて使えるようになった距離枠に「枠をタップでEXスキル」を出したか(出した時点で `true`。true 以外は「まだ」。公開フラグ `tacticsExSkills` と同じで出し入れ・2026-12-07 r1207-008 ②-6) |
| `mh_profile_frame_v1` | string / `'none'` | 選んでいるプロフィールフレームのid(`data/breeder.js` の `PROFILE_FRAMES`)。ブリーダーアイコン(`mh_breeder_icon`)とは**独立した設定**で、アイコン側のキーは触らない。読み込みは必ず `normalizeProfileFrameId` を通し、値が無い・壊れている・知らないid・未公開(`released:false`)のidはすべて `'none'`(フレームなし)へ倒す |
| `mh_quick_rhythm_intro_seen_v1` | boolean / `false` | クイック∞周回とモンビーの連携の案内(バトル画面)を見たか |
| `mh_quick_rhythm_bg_seen_v1` | boolean / `false` | 裏で周回したままモンビーを開いたときの案内を見たか |
| `mh_screen_note_open_v1` | object / `{}` | 画面ごとの「詳しく」を開いているか(画面idごとの真偽値) |
| `mh_ranking_debug` | `'1'` のとき有効 | ランキングの詳細ログ(手で `localStorage` に入れるデバッグ用。ゲームは書かない) |
| `mh_masu_auto_enhance_intro_seen_v1` | boolean / `true` | マスモンの自動強化の案内を見たか。**既定値は `true`**(保存が無いときに「見た」扱いにすると案内が誰にも出ないため、読み込み側で未保存を判別してから出す) |
| `mh_quick_loop_time_v1` | object / `{v:1,by:{}}`(`normalizeQuickLoopTime`) | クイック∞周回の1周にかかった時間(45-quick-loop-time.jsx・2026-12-24)。難易度ごとに `clear`・`lose`(新しい順に20件まで。`ms` 進んでいた時間・`seen` 見えていた時間・`at` 時刻・`fast` 追いつきか事件簿の3倍がかかった周・`wave` 負けたWAVE)と `best`・`clears`・`loses`。遠征の速さが前の上限(30秒)で止まっていた人を直す時に、1度だけ読む(`expeditionUncap`) |
| `mh_expedition_v1` | object / `normalizeExpedition(null)` | 遠征(45-expedition-core.jsx・2026-12-24。印 `EXPEDITION_RELEASE` が切の間は書かない)。`pool`(難易度ごとの `laps` たまった周・`units` もとになった量)・`pace`(難易度ごとの測った1周の時間。30秒まで)・`fast`(30秒より速い難易度の本当の時間。`pace` が30000の時だけ使う。前の版が読んでも壊れないように分けた・2026-12-26)・`uncapped`(前の上限で止まっていた速さを、`mh_quick_loop_time_v1` から直し終えた印。1度だけ)・`since`(前に受け取ってからの旅の記録)・`total`(これまで)・`prefs`(前の選び方。`zero` は、空きがあるのに絆の割合を0%のまま受け取った編成のモンスターの id。知らせを1度だけにするため・2026-12-26 r1226-059。無ければ空)・`started`・`folded`。受け取りは、これといつものごほうびのキーを1つの取引で書く |
| `mh_expedition_team_v1` | object / 無し(`normalizeExpeditionTeam(null)` = `null`) | 遠征だけの編成(45-expedition-team.jsx・2026-12-26 r1223-946)。`{ v:1, hero, distance, difficulty, allies:[{ rosterEntry, slot }×3] }`。中身の確かめは AUTO設定と同じ関数を通す。無い・壊れている・勇者モンがもう編成に居ない間は、`mh_auto_settings_v1` の編成で動く(保存は書き換えない)。供モンだけ居ない所は「おまかせ」と見る。「決定」「力だめし」を押した時だけ書き、`mh_auto_settings_v1` には触れない |
| `mh_expedition_tutorial_v1` | object / `normalizeExpeditionTutorial(null)` = `{ v:1, seen:false, opened:false, home:false }` | 遠征の最初の案内(45-expedition-core.jsx・2026-12-25)。`seen` 案内を出した・`opened` 遠征の画面を1度でも開いた(ホームの「NEW」を消す)・`home` ホームの吹き出しを出した。無い・壊れているときは全部「まだ」。もう遠征を使っている人かどうかは `mh_expedition_v1` を読んで決め、ここには書かない |
| `mh_quick_guide_seen_v1` | `{ v:1, seen:[案内id] }` | クイック・AUTO設定・裏周回の案内(56-quick-guide.jsx)で、最後まで見た案内の id(g1a g1b g2 g3a g3b g3c auto)。無い・壊れているときは「どれもまだ見ていない」。知らない id ははぶく(2026-11-07 追加) |
| `mh_quick_nudge_v1` | `{ v:1, n:回数, day:'YYYY-MM-DD' }` | クイックをまだクリアしていない人への誘導を出した回数と最後の日(日本時間・朝4時区切り)。1日1回・合計3回まで。無い・壊れているときは0回(2026-11-07 追加) |
| `mh_card_auto_intro_seen_v1` | boolean | MFバトルカードの🤖オートを初めて選んだときの助手の吹き出しを「OK」で閉じたか。無いときは false(まだ見ていない)(2026-11-07 追加) |
| `mh_profile_frame_owned_v1` | string[] / `[]` | 手に入れたプロフィールフレームのid。**一度もらったら外さない**(条件を変えても取り上げにならないよう、「いまのLv」ではなく「もらった記録」を持つ)。`normalizeOwnedProfileFrames` を通す |
| `mh_assistant_costume_owned_v1` | string[] / `[]` | 買った助手の着替え(服)のid。**一度買ったら外さない**。`normalizeOwnedAssistantCostumes` を通す。マーケット(ダイヤショップ・ビートP交換所)で買うたびに、保存を読み直して足す |
| `mh_assistant_costume_worn_v1` | object / `{}` | 助手ごとに今着ている服 `{ 助手id: 服id }`。無い助手は元の服。`normalizeWornAssistantCostumes` を通し、持っていない服・その助手の服ではないもの・消えた服は読み捨てて元の服へ戻す |
| `mh_assistant_costume_unlocked_v1` | string[] / `[]` | 解放が要る服(MFバトルカードでみゅあの MASTER に勝つと並ぶ服など。2026-10-27)のうち、解放したもののid。**足すだけで消さない**。`normalizeUnlockedAssistantCostumes` を通す。書くのは MFバトルカードの助手と対戦の精算(`assistantCostumeUnlockEntry`)だけ。読むときは、このキーに入っているか、`mh_card_record_detail_v1` の `foes[相手].levels[難易度]` が1以上、または `mh_card_record_v1` の最近の30戦(`recent`)にその相手・難易度の勝ちがあれば解放とみなす(前から勝っている人のため。カードの記録は2つとも読むだけで書き換えない) |
| `mh_profile_frame_notice_v1` | string[] / `[]` | フレームをもらったことを知らせ終えたid。枠ごとに覚える(1つのidで既読にすると2枚目以降が知らされない) |
| `mh_rhythm_clear_total_v1` | number / `0` | モンヒロビートの通算クリア回数(2026-10-03・スエゾービートのフレームを買える条件「10回クリア」に使う)。**この更新から数えはじめる**(既存の `mh_rhythm_best_v1` は曲×難易度ごとのクリア有無しか持たず、回数が分からないため。過去の分は入れない)。ライフを残して終えた演奏だけ+1(練習・アシストモード・失敗は数えない)。`normalizeRhythmClearTotal` を通す。減らさない・消さない |
| `mh_update_notice_style_v1` | `'FULL'` / `'MINI'` / `'OFF'` / 既定 `'FULL'` | 更新のお知らせの出し方(`normalizeUpdateNoticeStyle` で既定へ倒す) |
| `mh_rhythm_strip_v1` | object / `{}` | モンヒロビートの見た目をデバッグ画面で間引く設定。ふだんは空で、通常プレイでは何も起きない(既存の音ゲー設定・BESTには触らない別キー) |
| `mh_battle_select_assist_v1` | object / 未設定なら `{ modeSelectArt:true, modeSelectComment:true }` | モンヒロバトルの入口(`BATTLE_SYSTEM_SELECT`)で、助手の立ち絵・コメントを出すか(2026-10-08)。入口のトグルを押したときに書く。読むときは `false` のときだけ消し、それ以外・壊れた値は出す側へ倒す。モンヒロビート用のキーは流用しない |
| `mh_masu_offering_intro_seen_v1` | `true` / 未設定 | 神殿の「お布施」の使い方案内を見たか(2026-10-05)。初めてお布施の画面を開いたときに1度だけ出し、閉じたときに `true` を書く。読むときは `=== true` のときだけ見た扱い |
| `mh_rhythm_fix_override_v1` | object / 未設定なら `{}` | モンヒロビートの「実機でしか分からない直し方」(`RHYTHM_TOUCH_FIXES`)を、この端末だけで入れる/切る上書き(2026-10-07)。`{ 直し方の名前: boolean }`。**`storeSet` ではなく `localStorage` へ直接**書く(`rhythmTouchFixSetOverride`)。読むときは表にある名前の boolean だけ拾い、それ以外・壊れた値は捨てる(上書きなし=表のとおり)。いまゲームの画面からは書かない(検査と手で試すとき用) |
| `mh_sky_lift_portrait_proto` | 文字列 `'25'` / `'39'` / 未設定(=16%) | **デバッグ専用**。縦画面の空中の段の高さの差(道の高さの 16%・25%・39%)を見比べる切り替え(2026-10-11・HELL の試作)。音ゲーデバッグの「プレイ」タブの切り替え(`RhythmSkyLiftSwitch`)だけが `localStorage` へ直接書き、16% を選ぶとキーを消す。読むときは `25`・`39` 以外(未設定・壊れた値)を 16% として読む(`rhythmSkyLiftPortrait`)。空中の段がある譜面(デバッグの試作の枠)だけに効き、通常プレイには何も起きない |
| `mh_assistant_bubble_mode_v1` | `'ALWAYS'` / `'DAILY'` / `'OFF'` / 既定 `'ALWAYS'` | 助手の吹き出し(画面ごとのひとこと)の出し方(2026-10-10・改善G6)。設定画面のボタンで書く。`normalizeAssistantBubbleMode` で既定へ倒す。はじめての案内・`…Intro` の場面・HOMEの助手・助手の告知には効かない |
| `mh_assistant_peer_auto_v1` | `true` / 未設定・`true` 以外は切 | 助手どうしの会話(掛け合い・特別なお話・助手ライフの場面・見返し)を自動で進めるか(2026-11-08 社長)。設定画面の「助手どうしの会話を自動で進める」で書く。既定は切(タップで次へ)。`ASSISTANT_PEER_AUTO_STORE`(56-assistant-peer.jsx) |
| `mh_assistant_bubble_seen_v1` | object / 未設定なら空 | 「1日1回」のときに、その日に出した場面 `{ day:'YYYY-MM-DD'(朝5:00区切り), scenes:[場面のキー] }`。日が違う・壊れた値は空として読む(`normalizeAssistantBubbleSeen`) |
| `mh_bubble_collapsed_v1` | object / 未設定なら空 | 助手の吹き出しを「小さくたたんだ」売り場の印 `{ 'market:event':true, 'help':true, … }`(2026-10-26 開発部 k02・e01。ヘルプの上の助手は 'help'。たたんだものだけ入れ、ひらけば消える)。キーは画面ごとの `collapseKey`。object でない・値が `true` でないものは捨てて「ひらいたまま」として読む(`normalizeBubbleCollapsed`)。既存のキーは触らない |

移行・補償のフラグ(第3章の表に載っていないもの):

| キー | 処理 |
| --- | --- |
| `mh_masu_level_cap_migrated_v1` / `mh_masu_level_cap_migration_pending_v1` | 限界突破の上限Lv形式への一度きり移行と、その途中経過(中断しても続きから) |
| `mh_masu_level_cap_compensation_notice_v1` / `mh_masu_level_cap_compensation_notice_seen_v1` | 上記移行で配ったダイヤの補償の案内と、その既読 |
| `mh_inherited_unique_level_compensation_v1` / `mh_inherited_unique_level_compensation_pending_v1` | 継承固有技Lvの補償を一度だけ行うフラグと、その途中経過 |
| `mh_unique_lineage_dedupe_migrated_v1` | 継承固有技の系統IDの重複を一度だけ整理した記録 |
| `mh_masu_level_rescue_v1` / `mh_masu_level_rescue_backup_v1` / `mh_masu_level_rescue_seen_v1` | 魂格を持つのに超越していないマスモンを一度だけ直した記録(直した個体の名前と上限)・直す前の個体の写し・お知らせの既読。直す物が無い人には書かない |
| `mh_changelog_timed_seen_fix_v1` | 時刻で出しはじめるお知らせ(`visibleFrom`)を、始まる前に既読にしてしまった端末で一度だけ未読へ戻した記録。外すのは `visibleFrom` を持つ項目だけで、ほかの既読には触らない |
| `mh_monster_roster_sets_migrated_v1` | 編成セット形式への一度きり移行 |
| `mh_login_pt_to_xp_v1` | 誤って配ったログインポイントを XP へ一度だけ振り替えた記録 |
| `mh_bgm_dullahan_default_migrated_v1` / `mh_bgm_quick_extreme_default_migrated_v1` | BGM の既定曲を変えたときの一度きりの入れ替え(自分で選んだ曲には触らない) |
| `mh_bgm_title_default_migrated_v1` | タイトルの既定曲を2期のテーマソング「HEROES' HORIZON」に替えたときの一度きりの入れ替え(2026-12-26 r1223-892)。前の既定(`monster_hero_theme_alt`)のまま保存されている人だけを移し、ほかの曲の人には触らない。バックアップに無ければ復元で消え、もう一度だけ動く |

## 3. マイグレーション・補正フラグ

| キー | 処理 |
| --- | --- |
| `mh_masu_migrated` | false時、旧種別絆データからマスモンを一度だけ生成 |
| `mh_points_migrated` | false時、現ブリーダーLv-1相当ポイントを遡及付与 |
| `mh_points_base_granted` | false時、全プレイヤーへ初期1ポイントを一度付与 |
| `mh_breeder_points_granted` | XPカーブ緩和後の不足ポイント補填と二重付与防止 |
| `mh_masu_rebirth_full_reset_migrated_v1` | 旧仕様で転生済みの個体をLv1・未使用強化ポイント5へ一度だけ補正 |
| `mh_masu_baseline_relative_migrated_v1` | 第6Cの基礎値追従形式への安全移行を記録。trueでも未移行個体を再診断する |
| `mh_bgm_pro_default_migrated_v1` | プロモードの既定BGMを専用曲へ変えたときの一度きりの入れ替えを記録。以前の既定のままの項目だけ差し替え、自分で選んだ曲には触らない |

旧形式として `mh_bond_xp`（種ID→XP）、`mh_dist_apt_points`（種ID→未使用点）、`mh_dist_apt_overrides`（種ID→適性配列）を読み込む。XPが正の既知種だけ `masu_migrated_<種ID>` として追加する。旧キーは削除しない。

さらに起動時、各マスモンの現在絆Lvから得られるはずの総点と、使用済み＋未使用点を比較し、不足分だけを補う。通常の補填処理は過剰分を減らさない。

例外として、2026-08-29の既知不具合（34/35凸の現在倍率をLv.1から全レベルへ遡及して補填したもの）だけは `repairEnhancePointBandOvergrant` で不具合由来の差分を特定して戻す。誤式の総数まで到達していない個体は触らず、不具合以前から存在した余剰分も保持する。過剰分が未使用Pだけで戻せる場合は配分を維持し、使用済みに食い込んでいる場合だけ通常の `statPoints` / `distAptBoosts` を0へ戻し、正しい総数を `distAptPoints` へ返す。`enhancePointBandRepairVersion` で二重適用を防ぐ。超越強化・個体基礎値・技・限界突破・転生・合体履歴には触れない。 ただし、過去のベース間合い適性変更により使用済み適性Pを安全に逆算できない `distAptBoosts` 未保持の旧形式ゴーレムは、通常の不足補填と同様に推測補正の対象外とし、現在の保存内容をそのまま維持する。`distAptBoosts` を持つ新形式ゴーレムは他種と同じ補正対象とする。

`mh_onboarded` が存在しない場合、名前が既定値でない、XPが正、またはいずれかのハイスコアが正なら既存利用者としてtrueにする。

### モンヒロビート プレオープン記念 新規プレイヤーキャンペーン

2026-09-05のプレオープンより後に**はじめてゲームを始めた人だけ**へ、ダイヤ100,000と虹のプシュケー100を1回だけ配る。既存プレイヤーへは配らない。

対象の判定に `mh_monhiro_beat_preopen_new_player_campaign_v1` の有無を使ってはいけない。アップデート直後は新規・既存のどちらもこのキーを持っていないため、有無だけで判断すると既存プレイヤー全員へ配ってしまう。判定は起動時に読んだ `mh_onboarded` が `true` だったか（`everOnboarded`）で行う。名前かアイコンが欠けていて再度オンボーディングを通る既存プレイヤーを新規と取り違えないよう、`everOnboarded` は「未完了へ戻す補正」より前の値で決める。

配布は `finishOnboarding`（はじめての設定の完了）でのみ行い、`mh_onboarded` を `true` にする**前**に `mh_gifts` へ追加する。順序を逆にすると、ギフトを足す前に閉じられたときに完了フラグだけが立ち、対象外になって永久に受け取れなくなる。

二重配布は2段構えで防ぐ。配布済みフラグに加えて、`mh_gifts` に同じギフトid（`monhiro_beat_preopen_new_player_v1`、固定）が既にあれば追加しない。これによりギフト追加後・フラグ保存前に終了しても増えない。受け取りは既存のギフト基盤（`buildGiftClaim`）を通すので、ダイヤは `gold` へ、虹のプシュケーは `ownedItems.rainbow_psyche` へ**加算**される（上書きではない）。受取期限は指定がないため付けない（`expiresAt` を書かない＝期限なし）。

キャンペーン自体は `NEW_PLAYER_CAMPAIGN_ENABLED` で後からOFFにできる。終了日時は設定していない。

### はじめての人には7〜8月のお詫びを配らない（2026-10-09）

全員へ配る `COMPENSATION_GIFTS` のうち、固定の4件（`NEW_PLAYER_WAIVED_COMPENSATION_IDS`）は、これからはじめる人には配らない。
その人の分は、はじめての設定を終えたとき「プレオープン記念」のギフトへ合計を足す（ダイヤ1,000・スキップチケット 序2/破2/急7・染色もどき5）。

- **新しい保存キー `mh_compensation_waived_v1`**（配らなかったお詫びのidの配列）を足した。既存のキーは変えていない
- 控えに入れるのは「はじめて遊ぶ人（`compensationEverPlayed` が false）の起動時に、ギフトボックスに無かったid」だけ。
  すでに遊んでいる人は控えに入らず、これまでどおり届く。すでにボックスにあるお詫びは取り上げない・足さない
- 控えが無いと、はじめての設定を終えた次の起動で「idが無い」とみなして配ってしまうため、控えは消さない
- 記念のギフトに足すのは「控えたid かつ ボックスに無いもの」の合計だけ。途中まで届いていた人は二重にならない
- これから足すお詫び（新しいid）は控えの対象ではないので、はじめての人にも普通に届く
- 記念のギフトの定義（`NEW_PLAYER_CAMPAIGN_GIFT`）は変えていない。足すのは作るときだけで、以前に受け取った人のギフトは変わらない

### その人だけに届くお詫び（2026-09-21）

不具合の影響が特定の人にだけ出たときは、全員へ配る `COMPENSATION_GIFTS` とは別の `PLAYER_COMPENSATION_GIFTS` へ1件足す。項目は `playerIds` を持ち、タイトル画面に出している PLAYER ID（`mh_player_id`）が一致した端末でだけ `grantPlayerCompensationGifts` がギフトボックスへ入れる。受け取りは通常のギフトと同じ `buildGiftClaim` を通るので、ダイヤは `gold` へ**加算**される。

- PLAYER ID は `window.localStorage` へ直接書いているため、読むときも同じ経路で読む（`storeGet` ではない）。判定するだけで、ここでは作らない
- 新しい保存キーは作らない。二重配布はギフトidで防ぐ（固定id。既に `mh_gifts` にあれば足さない。受取済みでも再配布しない）
- 受取期限は付けない（`expiresAt` を書かない）。受け取りそこねると取り返しがつかないため
- 項目は消さない。消すと、まだ受け取っていない端末へ再び配られてしまう
- `playerIds` は配る相手を決めるためだけのもので、保存するギフトには残さない
- 限界: 対象IDは公開リポジトリのソースに載るので、保存値を書き換えれば対象外の人でも受け取れる。金額の大きいものはそれを承知で使う
- 限界: IDは端末ごと。機種変すると別IDになり届かなくなる
- **2026-12-27 から、足す物は `playerIds` でなく `playerMarks`**。公開の場所に PLAYER ID を書かないため、塩（`markSalt`）と PBKDF2（20万回）で作った印だけを書く。印は `node tools/player-gift-mark.js <ギフトのid>` で作る（ID は標準入力から）
  - 計算に時間がかかるので、起動の途中ではなく、保存を読み終えて3秒後に1回だけ照らす（どの画面にいるかは見ない）。印が空の物・もう届いた物は計算しない。計算できない端末には届かない
  - 同じお詫びの宛先を後から増やす時は、同じ項目の `playerMarks` へ印を足すだけ。もう届いた人には、ギフトidで見分けて二度届かない。id と `markSalt` は変えない（変えると、届いた人へもう1度届く・印が合わなくなる）
  - 印から ID を総当たりで戻すには大きな手間がかかるが、絶対に戻せないわけではない。ID を知っている人が保存値を書き換えれば受け取れるのは、前と同じ
  - 保存のキーと形は前と同じ（`mh_gifts` へ1件足すだけ）。引き継ぎでは `mh_player_id` と `mh_gifts` が一緒に写るので、受け取った後の控えなら二度は届かない

検査は `tools/boot/gift-login-check.js` と `tools/boot/player-gift-marks-browser-check.js`（本物の画面で、届く・受け取る・書けない時・引き継ぎ）。

### ミッション

`mh_missions` は既存のデイリー／ウィークリーに、マンスリーの項目を追加した単一オブジェクトである。2026-11-08 のミッションの作り直しでは、数える項目(beatPlays・beatClears・cardPlays・cardWins・assistantTouches・friendVisits)と、助手とふれあった日の一覧(weeklyAssistantDays・monthlyAssistantDays)を**足しただけ**で、既存の項目・キー名・受取履歴(sent*)・ギフトの固定idは変えていない。足りない古い保存は0・空で読む。既存キーの改名・削除は行わない。`normalizeMissions` が欠損を補い、日次・週次・月次の期間が変わった部分だけを初期化する。

- 日次: `dailyPeriod`, `daily`, `sentDaily`（JST 04:00更新）
- 週次: `weeklyPeriod`, `weekly`, `sentWeekly`, `weeklyLoginDays`（月曜JST 04:00更新）
- 月次: `monthlyPeriod`, `monthly`, `sentMonthly`, `monthlyLoginDays`, `monthlyDailyCompletePeriods`, `monthlyWeeklyCompletePeriods`（毎月1日JST 04:00更新）

`daily` / `weekly` / `monthly` の数え値に `speciesClears`(種族チャレンジのクリア)を追加した(2026-09-26)。モンヒロビートはミッションに入れない(遊ぶ人が分かれるため)。いったん入れた `rhythmPlays` が残っている保存もあるが、読まないだけで害はない。値を持たない既存の保存は `emptyMissionCounts` が0で補う。タクティクスバトルのクリアは、記録(`mh_tactics_*`)は分けたまま、ミッションだけクラシックの同じモードの数え値(`challengeClears` / `proClears` / `extremeClears`)へ足す。

月次のコンプリート履歴配列は、同じ日次・週次期間を二重加算しないための期間IDだけを保持する。月途中の初導入時は既存の進捗を壊さず月次を空で補い、導入前に完了していた現在の日次・週次は遡及加算しない。個別報酬とコンプリート報酬の二重送付は、`sentMonthly` と `gift_mission_monthly_<期間>_<missionId>` の固定ギフトIDで防ぐ。

## 4. マスモン形式

必須または新規生成時のフィールドは `id`, `baseId`, `name`, `bondXp`, `distAptPoints`, `distApt[4]`,
`statPoints.{hp,atk,def,guts}`, `createdAt`。任意で次を持つ。

- `colors`: 部位別色ID。旧 `color` は読み取り互換あり。
- `fusionHistory[]`: `{subName, subBaseId, subBondLevel, xpGained, inherited, timestamp}`。
- `inheritedUniques[]`: 副の固有技データ、`sourceMasuName`、継承技1件ごとの永久一意な `inheritedUniqueId`。`lineageId` は血統・継承元情報として別に保持する。
- `uniqueSkillLevels`: 自前技は `own`、継承技は `inhId:<inheritedUniqueId>` が恒久Lvの正本。旧 `inh:0`, `inh:1` … は互換用に削除せず残す。
- `fusionBondLevels`: 合体XPによるレベル上昇数。ロード時の強化ポイント不足補填から除外するための累計値。
- `reincarnateBonusPoints`: その個体自身が転生で実際に獲得した強化ポイント累計。欠損する旧個体だけ `reincarnateCount × 10` で補完し、保存値があれば回数から再計算しない。
- `inheritedReincarnateBonusPoints`: 合体で受け継いだ転生由来の強化ポイント累計。欠損時は0。
- `inheritedReincarnateCount`: 合体で受け継いだ転生育成の表示用回数分。自身の転生回数・条件判定には使わず、欠損時は0。
- `enhancePointBandRepairVersion`: 34/35凸の倍率が過去Lvへ遡及された既知不具合を補正済みの個体だけが持つ版番号。欠損は未補正として扱うが、誤式の総数に達していない個体は減算しない。
- `individualStatOffsets`: 第3段階以降に新規再生した個体が持つ `{hp,atk,def,guts}`。同時に保存する `individualStats` と生成時点の種基礎値との差で、最新の種基礎値へ加算して解決する。存在時は `individualStats` より優先する。
- `distAptBoosts`: 第3段階以降に新規登録・新規再生した個体が持つ、零・近・中・遠の順の上昇段階数。生成直後は `[0,0,0,0]` で、最新の種適性へ加え、上限Mで解決する。互換用の完成値 `distApt` も併記・同期する。

第3段階では新規生成個体から新旧形式の併記を開始した。既存 `mh_masu_mons` は未移行であり、ロード時の一括書換えや新フィールドの自動追加は行わない。旧フィールドの `individualStats` と `distApt` も削除せず、欠損は正常な旧データとして扱う。したがって基礎値追従化はまだ完了していない。

継承固有技Lvについては別の構造ベース移行を起動時に行う。`inheritedUniqueId` または対応する安定Lvキーが欠けた
有効な継承技だけを、現在の配列順と旧 `inh:N` を対応させて補完する。専用トップレベルフラグは持たず、2回目は変更せず、
古いバックアップを復元すれば同じ規則で再移行する。解決順は安定IDキー、旧 `inh:N`、`evoLevel` の順である。
配列は表示順にすぎず、ID移行後の本人確認には使わない。継承技削除UI・削除処理・返却処理は未実装である。

第4段階では純粋なドライラン診断だけを追加した。`diagnoseMasuBaselineMigration` は候補と保全検査を返し、一覧版は3分類を集計するが、いずれも保存処理や起動処理から呼ばれない。**第4段階：既存個体の移行可否をドライラン診断可能。実データは未移行。** `mh_masu_mons`、旧個体の各フィールド、移行完了フラグは一切変更しない。

第6Cでは起動時診断が個体全体を `SAFE_EXACT` と確定した場合だけ実移行し、`individualStatOffsets` /
`distAptBoosts` を追加する。`individualStats`、`distApt` とその他の既存フィールドは削除・変更しない。能力は確定した
生成時ベースとの個体差と `statPoints` を維持したまま最新ベースへ追従するため、旧ベース由来個体では基礎値変更分だけ
移行前から変化し、総合力も移行後の能力・4距離適性・固有技Lv等から現行式で再計算される。

保存直前に個体差、能力変化量、4距離適性、ポイント、既存フィールド、総合力を検証し、候補の再診断が
`ALREADY_MODERN` になることまで確認する。少しでも不整合なら元個体をそのまま残す。専用キーは
`mh_masu_baseline_relative_migrated_v1` で、trueでも前回保留個体を再診断する。`PARTIAL` / `AMBIGUOUS` /
`BLOCKED` は推測移行せず完全に未変更とする。

旧形式のゴーレムは、歴代ベース適性の差から実際の間合い適性への投入段階数を一意に復元できないため、
ポイント不足補填でも現在ベースとの差を推測しない。`statPoints`、`distAptPoints`、`distApt` をそのまま保留し、
`distAptBoosts` を持つ新形式のゴーレムだけを通常の不足補填対象とする。

超越(Lv上限を500まで伸ばす育成)で足した項目は `transcended`（真偽）、`transcendPoints`（未使用の超越ポイント）、
`transcendStatPoints`（`{hp,atk,def,guts}` の投入数）、`transcendAptBoosts`（4距離ぶんの上昇段階数）の4つで、
いずれも `mh_masu_mons` の個体オブジェクトへ**追加**するだけである。既存キーの改名・削除・意味変更はしていない。
これらを持たない既存個体は未超越（Lv上限400、超越ポイント0、基礎値の加算なし）として読み、
壊れた値・負数・NaNは0へ落とす。超越ぶんは基礎値側に乗るため、絆ポイントリセットでも転生でも消えない。

`transcended` は神殿で正式に超越したかどうかだけを表す。超越ポイントで基礎値を上げる「超越強化」は
`transcended` が false の個体でも使えるため、**`transcendPoints` / `transcendStatPoints` / `transcendAptBoosts` は
`transcended` が false のままでも 0 以外になりうる**。正式な超越（`buildMasuTranscendence`）は
正規化済みの個体をスプレッドして `transcended` と `levelCap` だけを変えるので、それまでの値は保持され、
超越ポイントの二重付与も起きない。

マーケットの「超越ポイントリセットの書」(`transcend_reset_scroll`) は既存の `mh_owned_items` に個数を持つだけで、
新しい保存キーは作らない。使用時に書き換えるのは `mh_masu_mons`（対象個体の超越3項目）と `mh_owned_items`（本を1冊）の2つだけで、
マスモンの保存が済んでからアイテムを減らすため「本だけ減る」状態にはならない。

固有技設定で足した項目は `uniqueOrder`（並び順。安定キーの配列）と `initialUniqueKey`（初期技。安定キー1つ）の
2つだけで、いずれも `mh_masu_mons` の個体オブジェクトへ**追加**する。新しい保存キーは作らず、既存キーの
改名・削除・意味変更もしていない。キーは恒久Lvと同じ `own` / `inhId:<inheritedUniqueId>` で、配列位置
（`inh:N`）は保存しない。これらを持たない既存個体は「設定なし」として読み、従来どおり自前の固有技が先頭かつ
初期技になる。読み取りのたびに現在の手持ちへ正規化し（存在しない技は無視、増えた技は末尾へ追加、
無効な初期技は自前へフォールバック）、起動時に既存個体を一括で書き換えることはしない。
設定の保存は `uniqueSkillLevels` と `uniqueSkillPoints` に触れないため、並び替えや初期技の変更で
固有技Lv・固有技ポイントが変化することはない。

固有技のオリジナル強化(2026-11-07)で足した項目は `uniqueSkillBoosts` の1つだけで、`mh_masu_mons` の個体オブジェクトへ
**追加**する(新しい保存キーは作らない)。形は `{ '<技のキー>': { '<種類id>': 目盛りの数 } }`。技のキーは恒久Lvと同じ
`own` / `inhId:<inheritedUniqueId>`、種類idは `UNIQUE_BOOST_DEFINITIONS`(11-masu-progression.jsx)の id。
強化に使ったぶんだけ既存の `uniqueSkillPoints` が減り、`uniqueSkillLevels` の意味は変えない。
持たない既存個体は「強化なし」として読み、知らない種類・負の値・上限超えは読むときに捨てる/丸める(一括書き換えはしない)。
転生では持っている個体だけそのまま持ち越す(`resetMasuForRebirth`)。スキルポイントリセット券は Lv と一緒に強化も空にし、
使った固有技Pを `uniqueSkillPoints` へ返す。合体では副の選んだ技の強化を、主に付いた新しい技のキーへ写す。
総合力は「使った固有技P × 10」を足す(100Pで+1000)。ランキングの詳細(`rankingMasuDetail`)には合計だけを
`uniqueBoostSpent` として、積んでいるときだけ足す(読む側は無ければ0)。

### 魂格システム

魂格の詳細仕様は [SOUL_RANK_SYSTEM.md](./SOUL_RANK_SYSTEM.md) を正本とする。保存形式としては、新しいトップレベル `mh_*` キーを増やさず、既存 `mh_masu_mons` の各個体へ次を追加する。

- `soulRankStage`: 魂格段階。0〜5へ正規化し、欠損する旧個体は0。
- `soulPointMaxReachedLevel`: 魂格Pの初到達判定に使う過去最高Lv。500〜1000へ正規化し、欠損する旧個体は500。
- `soulTraitLevels`: 特性ID→強化段階。未知IDは無視し、欠損は空オブジェクト。

未使用魂格Pは保存せず、`soulPointMaxReachedLevel` と `soulTraitLevels` から導出する。転生では上記3項目を明示的に維持し、合体の通常経路では副の魂格段階・最高到達Lv・特性振り分けを主へコピーしない。魂格継承合体を選んだ場合だけ、主の不足段階分の通常進化コストを支払って `soulRankStage` / `levelCap` を先に解放する。

勇者の証 `hero_proof` と魂格再編の書 `soul_rank_respec_scroll` は、既存 `mh_owned_items` の個数として保存する。専用保存キーは作らない。

(2026-10-04・決定・未実装)イベント報酬の「魂格の結晶(仮)」も同じく `mh_owned_items` の個数で持つ。使うと `mh_masu_mons` の個体へ足す `soulBonusPoints`(0以上の整数・欠損は0・0のときは保存しない)が+1される。仕様は SOUL_RANK_SYSTEM.md §5.3.1。

ランキング個体詳細は `RANKING_DETAIL_VERSION = 6` で、記録時の `soulRankStage` / `soulTraitLevels` / `soulSpentPoints` を既存detail内へ追加する。未使用魂格Pはランキングへ保存しない。旧ランキングは魂格なし・特性なし・使用済み0Pとして読む。

既存バックアップは `mh_*` の生文字列を丸ごと保存するため、`mh_masu_mons` 内の魂格項目と `mh_owned_items` 内の勇者の証・再編の書も同じ仕組みで往復する。回帰確認は `node tools/boot/soul-rank-backup-check.js`。

明示的な `schemaVersion` は存在しない。未知フィールドはオブジェクトスプレッドにより多くの更新で維持されるが、全経路での保証は**未確認**。

## 5. ラン中データと保存タイミング

HP、ガッツ、現在WAVE、手札、山札、バフ、技強化、スコア等のラン中stateは保存しない。再読み込みによるラン再開機能はない。

永続データは操作単位で即時保存する。主なタイミングは名前・アイコン・音量変更、購入、編成確定、個体育成・改名・削除・融合、ラン終了報酬、挑戦開始、完走、スコア更新。React state更新と `storeSet` はトランザクションではなく、複数キーをまとめて原子的に更新する仕組みは**未確認**。

## 6. バックアップと復元

プロフィールの手動バックアップは、`localStorage` 内の `mh_` で始まる全キーについて「保存済みの生文字列」をオブジェクトにし、JSON→UTF-8互換変換→Base64化する。従来のコード方式に加えて、この同じBase64文字列を `.mhsave` ファイルとして保存・復元できる。保存ファイル名は `MonsterHero_Backup_YYYYMMDD_HHMM.mhsave`（日時部分は保存時刻）とする。iPhone / iPadでは共有メニューから「ファイルに保存」を選び、Android Chrome / PC Chromeでは共有APIを使わずブラウザのダウンロードとして直接保存する。復元はコードまたは `.mhsave` のBase64を逆変換し、`mh_` キーが1つ以上あれば各値をそのまま `localStorage` へ書き、再読み込みする。

注意事項:

- `window.storage` やメモリフォールバックの内容は書き出さず、`localStorage` 専用。
- 署名、暗号化、チェックサム、スキーマ検証、値型検証はない。
- 復元は既存の `mh_` キーを全消去せず、コードに含まれるキーだけ上書きする。
- 秘伝のツール(モンヒロの外の公開ページ・同じ保存場所)の `lmf_aisho_v1`・`lmf_hiden_v1`・`lmf_hiden_seeded` は、書き出しに入れる。復元は、端末に無い物だけ書く: 秘伝 `lmf_hiden_v1` と初回投入の印 `lmf_hiden_seeded` は端末の秘伝が無いか0セットのとき、育成プラン `lmf_aisho_v1` は端末のプランが無いか空のとき。中身が読めないときは触らない(2026-12-26 r1226-123・r1226-130・見張り `tools/boot/hiden-keep-check.js`)。モンヒロは `lmf_` を消さない。
- 例外(2026-11-12・社長の選択 案1): 3か所の復元は共通の口 `mhApplyBackupRestore`(`data/mhsave-backup.js`)を通り、「バックアップが前から遊んでいる人のもの(`mh_onboarded` が true・`mh_story_one_at_a_time_v1` が true でない)」かつ「戻す前の端末が新しく始めた端末(`mh_story_one_at_a_time_v1` が true)」のときだけ、はじめての人の印の一覧 `MH_FIRST_TIMER_MARK_KEYS`(17キー)のうちバックアップに無いものを消す。遊んだ記録・一覧の外は消さない。印を増やしたら一覧へ足す(見張り `tools/boot/restore-first-timer-marks-check.js`)。
- バックアップコードには進行データと表示名が含まれるため、公開場所へ貼らない。
- クラウドに預ける(2026-12-11 段1・まだ公開していない・`26-cloud-auth.jsx`): Google・X のログインの鍵は `mhcloud_auth_v1`、ログイン中の合言葉は `mhcloud_pkce_v1` に置く。段3で端末の id `mhcloud_device_v1` も同じ理由で `mh_` の外に置いた。中身の世代の印 `mhcloud_content_v1`(2026-12-24・文字列)も同じ。復元で中身が入れかわるたびに変わり、途中だった保存は、印が変わっていたら結果を記録に書かずにやめる。**わざと `mh_` で始めない**(引き継ぎコード・.mhsave は `mh_*` を全部写すので、`mh_` にすると鍵がコードに混ざって人へ渡る)。既存の `mh_*` には触れない。中身は `{ v:1, access_token, refresh_token, expires_at, user_id, providers, at }` で、読むときは `normalizeCloudSession` を通す(形が違えば「つないでいない」)。メールアドレス・名前は持たない。案は `docs/progress/google-backup-plan-2026-12-11/PLAN.md`

## 7. ランキングデータ

Supabaseへ `{difficulty, user_name, hero, party, score, level, icon, clear_id}` の全項目を、全難易度共通の経路から1回だけ送る。`difficulty`は表示名ではなく既存の難易度keyへ正規化し、取得時は過去行の大文字小文字の揺れを含む完全一致で検索する。`clear_id`は送信の冪等化だけに使い、取得・表示のフィルターには使わないため、`clear_id=NULL`の旧記録も表示対象となる。全国保存の成否は端末内フォールバックと別に保持する。全国保存失敗時は `mh_rank_<難易度>` へ `{userName, hero, party, score, diff, level, icon, clearId, at, nationalSaved, nationalError}` を追加し、HTTP status・PostgREST code・response bodyを診断可能にしたうえで、スコア上位50件と名前ごとの最新1件を保持する。

`party` は各枠の `{name, emoji, imgUrl, bondLevel}`。個体名ではなく種名を送る。全国側の保持期間、RLS、重複排除制約、削除方針はリポジトリからは**未確認**。

## 8. 互換性ルール

- キー名、難易度ID、種ID、教えID、アイテムIDを表示文言の都合で変更しない。
- 新形式導入時は既存値の既定値補完と一度限りの移行フラグを用意する。
- `mh_masu_mons` は利用者の育成資産であり、破壊的再生成をしない。
- 保存変更時はバックアップ往復、旧キー移行、起動、購入・報酬、ランキングフォールバックを確認する。

### クリスマス特別編（公開の印は切）

`mh_xmas_special_2026_v1` は端末内専用のしおり。JSON の last は解放済みの最終話番号（0〜13、13でエピローグ読了）、chapter は閲覧中の話（0〜last）、line は非表示行も数えた0始まりの段落番号。thoughts は心の声の表示（既定 true）。欠損・破損は第1話先頭、範囲外は解放済みの話の先頭に戻す。既存の事件簿とは独立。
