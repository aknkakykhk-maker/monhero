# 元から落ちる一覧に無かったブラウザ検査45本の行き先(2026-12-07 開発部)

台帳 r1206-028 追記1・追跡表 r1207-005。前の見直し([`README.md`](README.md))で「main で落ちるのに一覧 `tools/run-checks-known-fail.json` に無い」とした45本を、
main(a2fee438)で `node tools/run-checks.js --refresh-known-fail --script <45本>` で回し直し(落ちた物は1本ずつ回し直しても落ちることを確かめた)、一覧に載せた。
**直すのは各部**。この表は「どの検査をどの部が直すか」。部は検査が見ている画面の部品(`node tools/ctx.js dept --of`)で決めた。

## まとめ

| 部 | 直す本数 | うち一覧に載せた | 載せられない(NG の行が出ない) |
| --- | ---: | ---: | ---: |
| 開発部 | 19 | 15 | 4 |
| バトル部 | 9 | 8 | 1 |
| ビート部 | 6 | 6 | 0 |
| カード部 | 4 | 3 | 1 |
| 助手部ナカヨシ | 1 | 1 | 0 |
| 助手部オトズレ | 1 | 0 | 1 |
| モンスター部 | 1 | 0 | 1 |
| **計** | **41** | **33** | **8** |

- 45本のうち **4本は main で通った**(`boot/ja-wrap`・`boot/page-zoom-guard`・`card/card-shop-two-tabs-browser`・`card/card-tap-instant-browser`。前の計測のあとに直ったか、混み具合で落ちていた物)。直す物から外した
- 「一覧に載せた」33本 = 今回足した30本 + 前から載っていて控えを今の落ち方にした3本(`growth-fx-chip-place`・`title-bgm`・`ja-wrap-beat-result`)
- **載せられない8本**は、失敗を名指しする行(`NG:` など)を出さずに例外で止まるため、一覧の「同じ行で落ちたら元から」の見分けができない。
  検査が NG の行を出すように直すか、元の画面を直すまでは赤いまま。うち3本(フレンド・プロフィール・カードの戦績)は同じ原因
  (プロフィールの印 `[data-profile-battle-records]` が出ない)なので、開発部がプロフィールの側を見たあと、カード部・助手部オトズレへ回す
- 一覧の作り直しでは、ほかに `team/team-tools-check.js` が main で通ったので外れた。前から載っていた18本は控えを今の落ち方に直した(一覧は計80本)

### 開発部(クラフトくん) — 直す 19 本(ほかに main で通った 2 本)

| 検査 | 何を見る | 一覧 | 落ち方(控えの1行目) |
| --- | --- | --- | --- |
| `boot/ja-wrap` | 主な画面の短い字の折れ | main で通った(載せない) | — |
| `assistant/quick-guide` | クイック・AUTO設定の案内(56-quick-guide) | 載せた | NG: [縦] 🔄横: 案内の窓が回した画面の中に出て、画面と同じ向きに回る — {"g":false,"p":false,"frame":true} |
| `assistant/growth-fx-chip-place` | 仲良し度の知らせの札(44-growth-fx) | 載っていた(控えを今に) | NG: 🔄横 助手ライフ(friends): 仲良し度の知らせが押せるもの・字に重ならない — 1枚 mini-236 5回🎁贈る道具 3個 |
| `landscape-screens` | 横画面の本編・M/B管理 | 載せた | NG: M/B管理: HOMEへ戻れる |
| `boot/story-stage-landscape-browser` | お話の上のステージ・横 | 載せた | NG: 844×390 ハロウィン・ナイト第2部: 回想から開いて最後までめくれる — 0枚 |
| `boot/story-sheet-buttons-browser` | お話の窓のスキップ・次へ | 載せた | NG: 844×390: 回想から「物置の古い箱」を開いて最後までめくれる — 0枚 |
| `boot/new-player-stories-browser` | はじめての人の通し・イベント回想 | 載せた | NG: 流さなかったお話は、プロフィールのイベント回想に並ぶ — 回想に無い: きゅうこ登場・ことのはの鈴・4人のタイプ・物置の古い箱 |
| `boot/mission-claim-all` | ミッションのすべて受け取る | 載せた | NG: ギフトでも「手に入れたもの」の窓が出る |
| `boot/page-zoom-guard` | ページの拡大のずれ | main で通った(載せない) | — |
| `market/assistant-costume-browser` | ハロウィンの衣装 | 落ちるが NG の行が出ず載せられない | (NG の行なし)起動後の `page.waitForFunction` が30秒で時間切れ |
| `market/halloween-icon-browser` | ハロウィンの衣装のアイコン販売 | 落ちるが NG の行が出ず載せられない | (NG の行なし)起動後の `page.waitForFunction` が30秒で時間切れ(ハロウィンの売り場が終わったのか検査が古いのかは部の判断) |
| `market/frame-shop-browser` | 条件つきのプロフィールフレーム | 落ちるが NG の行が出ず載せられない | (NG の行なし)起動後の `page.waitForFunction` が30秒で時間切れ |
| `ranking/profile-frame-browser` | プロフィールフレーム | 載せた | NG  フレームのボタンがあり、はじめは「フレームなし」 |
| `ranking/breeder-profile-browser` | ランキングのいまの見た目 | 載せた | NG  送る中身は1人1行ぶんだけ(ID・名前・アイコン・フレーム) — breeder_id,user_name,icon,profile_frame |
| `ranking/power-ranking-browser` | 総合力ランキングのタブ | 載せた | NG  種族タブが「すべて」から並ぶ — モッチー種 / スエゾー種 / ゴーレム種 / ライガー種 / ハム種 / ピクシー種 |
| `profile/profile-pickers` | プロフィールの選ぶ画面 | 落ちるが NG の行が出ず載せられない | (NG の行なし)プロフィールの `[data-profile-battle-records]` が出ず15秒で止まる(プロフィールの作り直しで印が無くなった見込み) |
| `masu/unique-boost-screens` | 固有技のオリジナル強化 | 載せた | NG: [縦] ① 固有技強化の枠: 横にはみ出さず、文字が切れていない — {"found":true,"bad":["閉じる(66>58)"],"overX":0} |
| `masu/masu-enhance-layer` | マスモンの詳細・強化 | 載せた | NG: ブラウザで確認できた — page.evaluate: TypeError: Cannot read properties of null (reading 'click' |
| `masu/masu-growth-breakdown` | マスモンの育成の内訳 | 載せた | NG: 確認できませんでした — locator.waitFor: Timeout 20000ms exceeded. |
| `browser/feature` | 主な画面と設定(ミュートの保存) | 載せた | NG  ミュートの切り替えが保存される — 切→null / 入→null |
| `audio/title-bgm` | タイトルBGM・起動タップ | 載っていた(控えを今に) | NG  起動タップがトップ画面まで届かない(誤ってボタンを押さない) — TAP TO START |

### バトル部(ジンくん) — 直す 9 本

| 検査 | 何を見る | 一覧 | 落ち方(控えの1行目) |
| --- | --- | --- | --- |
| `battle/battle` | バトル周りの仕様(配置など) | 載せた | NG  マスモンを近距離に配置できる |
| `battle/battle-menu-browser` | HOME → 難易度画面 | 落ちるが NG の行が出ず載せられない | (NG の行なし)HOME に「モンヒロバトル」のボタンが見つからず30秒で止まる |
| `battle/battle-tutorial-tactics` | タクティクスのれんしゅう | 載せた | NG: 確認できませんでした — locator.dispatchEvent: Timeout 30000ms exceeded. |
| `battle/battle-tutorial-v2` | バトルチュートリアル | 載せた | NG: 確認できませんでした — locator.dispatchEvent: Timeout 30000ms exceeded. |
| `mode/extreme-browser` | 極限チャレンジ | 載せた | locator.click: Error: strict mode violation: getByRole('button', { name: '閉じる' }) resolved |
| `mode/raid-jack-screen-browser` | 種族チャレンジの通し | 載せた | NG: 検査の実行 — page.waitForFunction: Timeout 30000ms exceeded. |
| `mode/raid-jack-revoke-browser` | 初討伐ギフトの取り下げ | 載せた | NG: 受け取っていない初討伐ギフト(中級・上級)が取り下げられ、受け取った初級と、ほかのギフトは残る — monhiro_beat_grand_open_all_v1,gift_ |
| `mode/species-challenge-reward-claimed` | 種族チャレンジの初回クリア報酬 | 載せた | NG: 種族の行にクリア数が反映されている — ピクシー種 限定ピクシー・ミーア・パンドラクリア 1/22自己ベスト 1 pt使える 3体 |
| `mode/pro-pick-room` | プロモードの編成(67-screen-pick) | 載せた | NG: ① 390×667: 一覧が 2段以上見える — 1.89段(見える高さ 157px・1段 83px) |

### ビート部(テンポくん) — 直す 6 本

| 検査 | 何を見る | 一覧 | 落ち方(控えの1行目) |
| --- | --- | --- | --- |
| `mode/rhythm-song-detail-landscape-fit` | 曲えらび・横の右の欄 | 載せた | NG: 小さい横568×320・字が広い: stay_with_me_short の右の欄があふれない — {"metaErr":"","over":[],"out":false, |
| `mode/rhythm-song-row-fit` | 曲えらびの一覧の行 | 載せた | NG: 小さい横568・字が広い: 曲の一覧の74行で、Lv.・スコア・版の札などが重ならず行に収まる — 18件 six_eternel_beat: 「799,166」が行の外へ |
| `mode/rhythm-song-select` | 曲えらび | 載せた | NG: 難易度ボタンごとに自己ベストが出る — 4件 / EASY,NORMAL,EXPERT,MASTER |
| `mode/rhythm-multi-layout` | モードえらび・みんなで対戦の結果 | 載せた | NG: 検査を最後まで実行できる — locator.click: Timeout 30000ms exceeded. |
| `mode/rhythm-forced-rotation` | 画面を回したときのレーン | 載せた | NG: 回していないとき、押した場所のサブレーンが光る — 光ったサブレーン [] / 狙い 4 |
| `boot/ja-wrap-beat-result` | モンヒロビートのリザルトの字の折れ | 載っていた(控えを今に) | NG: リザルトで、言葉の途中で折れた所が上限(RESULT_WRAP_LIMIT)以下 — 1件(上限 0) — リザルト 844×390: 18 の区間でし／た（BAD・MI |

### カード部(ソランドくん) — 直す 4 本(ほかに main で通った 2 本)

| 検査 | 何を見る | 一覧 | 落ち方(控えの1行目) |
| --- | --- | --- | --- |
| `card/card-pvp-browser` | マルチ対戦(91-card-battle-multi) | 載せた | NG: ⑥ ビートPが、2台それぞれに増えている(勝ち+800とその日はじめての+50・負けは自分の番の数で90〜300。マルチは2倍) — A 300 → 3950(win・ラン |
| `card/card-foe-style-browser` | 助手と対戦の型・デッキ | 載せた | NG: ⑥ ふつう: きき→みゅあに替えても、みゅあの標準の服の立ち絵が欄の高さに合う(測った輪郭を使う) — きき 欄80px・絵78px / みゅあ 欄80px・絵80px |
| `card/card-qa-board-browser` | 対戦の通しの見回り・助手の台詞 | 載せた | NG: ⑩ 助手全員の結果の台詞(49本)で、記号だけが行頭に来ない(幅112〜170px) — dra/win/112px:「いい勝負だったよ。また相手してくれよな」の「。」 / |
| `card/card-shop-two-tabs-browser` | カードの売り場(2タブ同時購入) | main で通った(載せない) | — |
| `card/card-tap-instant-browser` | 1回タップで出す | main で通った(載せない) | — |
| `card/card-profile-stats-browser` | プロフィールのカード戦績 | 落ちるが NG の行が出ず載せられない | (NG の行なし)プロフィールの `[data-profile-battle-records]` が出ず15秒で止まる(プロフィールの作り直しで印が無くなった見込み) |

### 助手部ナカヨシ — 直す 1 本

| 検査 | 何を見る | 一覧 | 落ち方(控えの1行目) |
| --- | --- | --- | --- |
| `assistant-bond-reward-browser` | 仲良し度のLvごとのごほうび | 載せた | NG: ④ 一覧は選んでいる助手(きき)の Lv2〜30 — 2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,2 |

### 助手部オトズレ — 直す 1 本

| 検査 | 何を見る | 一覧 | 落ち方(控えの1行目) |
| --- | --- | --- | --- |
| `friends/friends-screen` | フレンド画面 | 落ちるが NG の行が出ず載せられない | (NG の行なし)プロフィールの `[data-profile-battle-records]` が出ず15秒で止まる(プロフィールの作り直しで印が無くなった見込み) |

### モンスター部(ズカンくん) — 直す 1 本

| 検査 | 何を見る | 一覧 | 落ち方(控えの1行目) |
| --- | --- | --- | --- |
| `monster/mermaid-browser` | ウンディーネ/ヤオビクニ | 落ちるが NG の行が出ず載せられない | (NG の行なし)起動後の `page.waitForFunction` が30秒で時間切れ |
