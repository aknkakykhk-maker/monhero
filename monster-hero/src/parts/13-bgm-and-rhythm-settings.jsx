// =====================================================================
// AUDIO: BGM/ジングルはAudioBuffer、SEはTone.js(Web Audio)で再生
// デフォルトは無音。ユーザーが音量ボタンを押すと有効化される。
// =====================================================================
const BGM_TRACKS = [
  { id:'original_title', name:'タイトルテーマ', creator:'オリジナル', src:'audio/bgm-title-theme.mp3', gain:1, loop:true, legacyKey:'title' },
  // タイトル画面の曲。旧デフォルトのoriginal_titleはlegacyKeyを保ったまま残し、
  // BGMアレンジからいつでも選び直せるようにする。Monster Hero・Monster Hero -Another- もアレンジの選択肢として残す
  // (別テイクの曲で、同じ曲の別品質ではない)。いまの既定は2期のテーマソング HEROES' HORIZON(melo_heroes_horizon・2026-12-26 社長 r1223-892)。
  // その曲は曲ファイル(rhythm-charts/heroes_horizon.js)から、組み立てのときにこの表の末尾へ入る
  { id:'monster_hero_theme', name:'Monster Hero', creator:'オリジナル', src:'audio/bgm-monster-hero-theme.mp3', gain:1, loop:true },
  { id:'monster_hero_theme_alt', name:'Monster Hero -Another-', creator:'オリジナル', src:'audio/bgm-monster-hero-theme-alt.mp3', gain:1, loop:true },
  { id:'original_home', name:'HOMEテーマ', creator:'オリジナル', src:'audio/bgm-title.mp3', gain:1, loop:true, legacyKey:'home' },
  // 社長の持ち込み(2026-11-13)。元の音源は tools/art-sources/song-audio/home_2/。頭に無音は無く、終わりの0.03秒だけ消して継ぎ目を整えた(90.0秒)
  { id:'original_home_2', name:'モンヒロサクセス ホーム', creator:'オリジナル', src:'audio/bgm-home-2.mp3', gain:1, loop:true },
  // 社長の持ち込み(2026-11-14・作り直し版)。元の音源は tools/art-sources/song-audio/monsuc_training/ と monsuc_rest/。終わりの小さくなる所は使わず、手前で頭へ戻す形にした(2026-11-14 社長)。トレーニングは150.25BPMの24小節=38.32秒の所で戻し、頭の0.4秒と重ねてつなぐ(37.9秒)。休養は48.5秒の所で戻し、頭の1.5秒と重ねてつなぐ(47.0秒)
  { id:'monsuc_training', name:'モンヒロサクセス トレーニング', creator:'オリジナル', src:'audio/bgm-monsuc-training.mp3', gain:1, loop:true },
  { id:'monsuc_rest', name:'モンヒロサクセス 休養', creator:'オリジナル', src:'audio/bgm-monsuc-rest.mp3', gain:1, loop:true },
  // 社長の持ち込み(2026-11-14・3〜4曲目)。元の音源は tools/art-sources/song-audio/monsuc_cup/・monsuc_win/・monsuc_lose/・monsuc_menu/。モンヒロビートには足さない
  //   大会: 131.8BPMの52小節(94.7秒)で戻して頭と重ねる(終わりの小さくなる所は使わない)。真のピークの上限(-1 dBTP)に合わせて -16.1 LUFS(圧縮はしない)
  //   メイン: 138BPMのちょうど78小節(135.7秒)。元がそのままループになる作りで、頭と終わりの無音だけ落とした
  //   勝利・敗北: 7秒ほどのジングル。loop:false = 1回だけ流して無音(社長の答え)
  { id:'monsuc_cup', name:'モンヒロサクセス 大会', creator:'オリジナル', src:'audio/bgm-monsuc-cup.mp3', gain:1, loop:true },
  { id:'monsuc_menu', name:'モンヒロサクセス メイン', creator:'オリジナル', src:'audio/bgm-monsuc-menu.mp3', gain:1, loop:true },
  { id:'monsuc_win', name:'モンヒロサクセス 勝利(1回だけ)', creator:'オリジナル', src:'audio/bgm-monsuc-win.mp3', gain:1, loop:false },
  { id:'monsuc_lose', name:'モンヒロサクセス 敗北(1回だけ)', creator:'オリジナル', src:'audio/bgm-monsuc-lose.mp3', gain:1, loop:false },
  { id:'original_prep', name:'強化テーマ', creator:'オリジナル', src:'audio/bgm-menu.mp3', gain:1, loop:true, legacyKey:'prep' },
  { id:'original_battle', name:'バトルテーマ', creator:'オリジナル', src:'audio/bgm-battle.mp3', gain:1, loop:true, legacyKey:'battle' },
  { id:'original_boss', name:'ボステーマ', creator:'オリジナル', src:'audio/bgm-boss.mp3', gain:1, loop:true, legacyKey:'boss' },
  { id:'original_dullahan', name:'デュラハンテーマ', creator:'オリジナル', src:'audio/bgm-dullahan.mp3', gain:1, loop:true, legacyKey:'dullahan' },
  { id:'original_game_over', name:'ゲームオーバーテーマ', creator:'オリジナル', src:'audio/bgm-game-over.mp3', gain:1, loop:true, legacyKey:'gameOver' },
  { id:'original_fusion', name:'合体テーマ', creator:'オリジナル', src:'audio/bgm-fusion.mp3', gain:1, loop:true, legacyKey:'fusion' },
  { id:'original_enhance', name:'強化画面テーマ', creator:'オリジナル', src:'audio/bgm-enhance.mp3', gain:1, loop:true, legacyKey:'enhance' },
  { id:'original_result', name:'リザルトテーマ', creator:'オリジナル', src:'audio/bgm-result.mp3', gain:1, loop:true, legacyKey:'result' },
  { id:'original_market', name:'マーケットテーマ', creator:'オリジナル', src:'audio/bgm-market.mp3', gain:1, loop:true, legacyKey:'market' },
  { id:'original_profile', name:'プロフィールテーマ', creator:'オリジナル', src:'audio/bgm-profile.mp3', gain:1, loop:true, legacyKey:'profile' },
  { id:'ichika_home', name:'ホームテーマ by いちか', creator:'いちか', src:'audio/bgm-home-ichika.mp3', gain:1, loop:true },
  { id:'ichika_battle', name:'バトルテーマ by いちか', creator:'いちか', src:'audio/bgm-battle-ichika.mp3', gain:1, loop:true },
  { id:'ichika_boss', name:'ボステーマ by いちか', creator:'いちか', src:'audio/bgm-boss-ichika.mp3', gain:1, loop:true },
  { id:'ichika_clear', name:'クリアテーマ by いちか', creator:'いちか', src:'audio/bgm-clear-ichika.mp3', gain:1, loop:true, legacyKey:'clear' },
  // 会話イベント用。1が既定で、2はBGMアレンジから自分で選べる(自動では使わない)
  { id:'original_event_01', name:'イベントBGM 1', creator:'オリジナル', src:'audio/bgm-event-01.mp3', gain:1, loop:true },
  { id:'original_event_02', name:'イベントBGM 2', creator:'オリジナル', src:'audio/bgm-event-02.mp3', gain:1, loop:true },
  // タクティクスバトル用に受け取った曲(2026-09-21 ユーザー指示「通常曲とボス曲の変更 /
  // 戦場→通常曲 / 魔窟→ボス戦」)。ジャケットは tools/art-sources/song-art/ に預けてあり、
  // 今後モンヒロビートへ入れるときに使う。
  // ★曲の一覧(BGMアレンジの選択肢)は公開前でも全部出るので、**名前にモード名を入れない**。
  //   「タクティクス ボステーマ」のような名前にすると、まだ見せていないモードの名前が見えてしまう
  { id:'senjou_no_shippuu', name:'戦場の疾風', creator:'オリジナル', src:'audio/bgm-senjou-no-shippuu.mp3', gain:1, loop:true },
  { id:'makutsu_no_senritsu', name:'魔窟の旋律', creator:'オリジナル', src:'audio/bgm-makutsu-no-senritsu.mp3', gain:1, loop:true },
  // プロモードの戦闘用
  { id:'original_pro_battle_01', name:'プロ戦闘BGM 1', creator:'オリジナル', src:'audio/bgm-pro-battle-01.mp3', gain:1, loop:true },
  { id:'original_pro_battle_02', name:'プロ戦闘BGM 2', creator:'オリジナル', src:'audio/bgm-pro-battle-02.mp3', gain:1, loop:true },
  // デュラハン戦用。A(時計仕掛け)をクイック、B(鋼鉄の亡霊)をプロの既定にする。
  // -Another- の2曲は既定では使わないが、BGMアレンジからどの枠へも選べる
  { id:'melo_dullahan_clockwork', name:'呪われた騎士の時計仕掛け', creator:'オリジナル', src:'audio/bgm-dullahan-clockwork.mp3', gain:1, loop:true },
  // モンビーの新曲2曲(2026-09-06)。mp4で受け取った音源から映像を落として入れたもの
  { id:'melo_toriko', name:'トリコ', creator:'オリジナル', src:'audio/bgm-toriko.mp3', gain:1, loop:true },
  { id:'melo_4u_hitasura', name:'4U ～ひたすら～', creator:'オリジナル', src:'audio/bgm-4u-hitasura.mp3', gain:1, loop:true },
  // モンビーの新曲(2026-09-07)。同じくmp4で受け取った音源から映像を落として入れたもの
  { id:'melo_kindan_no_resistance', name:'禁断のレジスタンス', creator:'オリジナル', src:'audio/bgm-kindan-no-resistance.mp3', gain:1, loop:true },
  // モンビーの新曲(2026-09-08)。同じくmp4で受け取った音源から映像を落として入れたもの
  { id:'melo_crossing_field', name:'crossing field', creator:'オリジナル', src:'audio/bgm-crossing-field.mp3', gain:1, loop:true },
  { id:'melo_nothing_without_you', name:'Nothing Without You', creator:'オリジナル', src:'audio/bgm-nothing-without-you.mp3', gain:1, loop:true },
  // モンビーの新曲(2026-09-13)。同じくmp4で受け取った音源から映像を落として入れたもの
  { id:'melo_freedom_dive', name:'FREEDOM DiVE↓', creator:'オリジナル', src:'audio/bgm-freedom-dive.mp3', gain:1, loop:true },
  // モンビーの新曲(2026-09-14)。m4aで受け取った音源から映像とタグを落として入れたもの
  { id:'melo_the_city_beneath_the_comets', name:'The City Beneath the Comets short ver.', creator:'オリジナル', src:'audio/bgm-the-city-beneath-the-comets.mp3', gain:1, loop:true },
  // フル版(2026-12-19 社長)。元の音源(m4a・48kHz)は tools/art-sources/song-audio/the_city_beneath_the_comets_full/。上の曲はショート版になった
  { id:'melo_the_city_beneath_the_comets_full', name:'The City Beneath the Comets', creator:'オリジナル', src:'audio/bgm-the-city-beneath-the-comets-full.mp3', gain:1, loop:true },
  // 「ドラ」さんのゲーム「CREATE MONSTERS」の曲(2026-09-14)。本人の許可を得て入れている
  { id:'melo_mou_hitotsu_no_sekai_e', name:'もう1つの世界へ', creator:'ドラ', src:'audio/bgm-mou-hitotsu-no-sekai-e.mp3', gain:1, loop:true },
  // モンビーの新曲(2026-09-28)。mp4で受け取った音源から映像とタグを落として入れたもの
  { id:'melo_only_my_railgun', name:'only my railgun', creator:'オリジナル', src:'audio/bgm-only-my-railgun.mp3', gain:1, loop:true },
  { id:'melo_big_bridge_no_shitou', name:'ビッグブリッヂの死闘', creator:'オリジナル', src:'audio/bgm-big-bridge-no-shitou.mp3', gain:1, loop:true },
  { id:'melo_rising_hope', name:'Rising Hope', creator:'オリジナル', src:'audio/bgm-rising-hope.mp3', gain:1, loop:true },
  { id:'melo_haruka', name:'ハルカ', creator:'オリジナル', src:'audio/bgm-haruka.mp3', gain:1, loop:true },
  { id:'melo_stay_with_me_short', name:'Stay With Me ～Locked Fate～ short ver.', creator:'オリジナル', src:'audio/bgm-stay-with-me-short.mp3', gain:1, loop:true },
  { id:'melo_kiki_issen_short', name:'綺季一閃 ～花雪に舞う詠姫～ short ver.', creator:'オリジナル', src:'audio/bgm-kiki-issen-short.mp3', gain:1, loop:true },
  { id:'melo_crazy_party_night', name:'Crazy Party Night ～ぱんぷきんの逆襲～', creator:'オリジナル', src:'audio/bgm-crazy-party-night.mp3', gain:1, loop:true },
  { id:'melo_crazy_party_night_full', name:'Crazy Party Night ～ぱんぷきんの逆襲～ full', creator:'オリジナル', src:'audio/bgm-crazy-party-night-full.mp3', gain:1, loop:true },
  // クリスマスイベント「聖夜の名探偵」のイベントページの曲(2026-11-26 社長・台帳 r1126-015)。5分4秒。元の音源は tools/art-sources/song-audio/kiss_mystery/
  { id:'melo_kiss_mystery', name:'Kissからはじまるミステリー', creator:'オリジナル', src:'audio/bgm-kiss-mystery.mp3', gain:1, loop:true },
  // クリスマスイベントの3曲(2026-11-26 社長・台帳 r1126-023)。モンヒロビートの曲でもある(頭に2秒の無音を足した版)。元の音源は tools/art-sources/song-audio/<kiss_mystery|dear_santa|winter_fall>/
  { id:'melo_kiss_mystery_short', name:'Kissからはじまるミステリー short ver.', creator:'オリジナル', src:'audio/bgm-kiss-mystery-short.mp3', gain:1, loop:true },
  { id:'melo_dear_santa', name:'Dear Santa', creator:'オリジナル', src:'audio/bgm-dear-santa.mp3', gain:1, loop:true },
  { id:'melo_dear_santa_short', name:'Dear Santa short ver.', creator:'オリジナル', src:'audio/bgm-dear-santa-short.mp3', gain:1, loop:true },
  { id:'melo_winter_fall', name:'winter fall', creator:'オリジナル', src:'audio/bgm-winter-fall.mp3', gain:1, loop:true },
  { id:'melo_winter_fall_short', name:'winter fall short ver.', creator:'オリジナル', src:'audio/bgm-winter-fall-short.mp3', gain:1, loop:true },
  // 2026-11-28 新曲 Glass Crown(台帳 r1126-106)。頭に2秒の無音を足した版。元の音源は tools/art-sources/song-audio/glass_crown/
  { id:'melo_glass_crown', name:'Glass Crown', creator:'オリジナル', src:'audio/bgm-glass-crown.mp3', gain:1, loop:true },
  { id:'melo_glass_crown_short', name:'Glass Crown short ver.', creator:'オリジナル', src:'audio/bgm-glass-crown-short.mp3', gain:1, loop:true },
  // 3y3s(2026-11-28 社長・台帳 r1126-110・ボス曲)。頭に2秒の無音を足した版。元の音源(WAV)は tools/art-sources/song-audio/three_y_three_s/
  // 2026-12-02 新曲 Reason(VORVADOS)。頭に2秒の無音を足した版。元の音源(m4a)は tools/art-sources/song-audio/reason/
  { id:'melo_reason', name:'Reason', creator:'オリジナル', src:'audio/bgm-reason.mp3', gain:1, loop:true },
  { id:'melo_reason_short', name:'Reason short ver.', creator:'オリジナル', src:'audio/bgm-reason-short.mp3', gain:1, loop:true },
  { id:'melo_three_y_three_s', name:'3y3s', creator:'オリジナル', src:'audio/bgm-three-y-three-s.mp3', gain:1, loop:true },
  { id:'melo_paranoia_revolution', name:'PARANOiA Revolution', creator:'CLIMAX of MAXX 360', src:'audio/bgm-paranoia-revolution.mp3', gain:1, loop:true },
  { id:'melo_deinos_phainein', name:'DEINOS PHAINEIN', creator:'Blacklolita vs Juggernaut.', src:'audio/bgm-deinos-phainein.mp3', gain:1, loop:true },
  // Beyond the Falling Sky(2026-12-20 社長)。作曲者は分からないので出さない(窓口)。元の音源(mp3・48kHz)とジャケットは tools/art-sources/song-audio/beyond_the_falling_sky_full/
  // ショートは原曲の頭107秒を切り出し、104.4秒から下げたもの(2026-12-22 社長の音源と同じ所)。フルは beyond_the_falling_sky_full
  { id:'melo_beyond_the_falling_sky', name:'Beyond the Falling Sky short ver.', creator:'', src:'audio/bgm-beyond-the-falling-sky.mp3', gain:1, loop:true },
  { id:'melo_beyond_the_falling_sky_full', name:'Beyond the Falling Sky', creator:'', src:'audio/bgm-beyond-the-falling-sky-full.mp3', gain:1, loop:true },
  // NNRT(2026-12-04 社長・台帳 r1204-036・ボス曲)。頭に2秒の無音を足した版。元の音源(mp3)は tools/art-sources/song-audio/nnrt/
  { id:'melo_nnrt', name:'NNRT', creator:'オリジナル', src:'audio/bgm-nnrt.mp3', gain:1, loop:true },
  // Thunderbolt・Almagest(2026-12-05 社長・台帳 r1205-001・ボス曲)。Thunderbolt は頭に1秒の無音を足した版・Almagest は元のまま。元の音源(mp3)は tools/art-sources/song-audio/<曲>/
  { id:'melo_thunderbolt', name:'Thunderbolt', creator:'オリジナル', src:'audio/bgm-thunderbolt.mp3', gain:1, loop:true },
  { id:'melo_almagest', name:'Almagest', creator:'オリジナル', src:'audio/bgm-almagest.mp3', gain:1, loop:true },
  // ココ☆ナツ(2026-12-06 社長・台帳 r1206-028・無料の曲)。元の音源(mp4)は tools/art-sources/song-audio/coconatsu/
  { id:'melo_coconatsu', name:'ココ☆ナツ', creator:'オリジナル', src:'audio/bgm-coconatsu.mp3', gain:1, loop:true },
  // Sweet trap or spicy bullet(2026-12-06 社長・きゅうこ作の完全オリジナル曲・ビートP500)。元の音源(m4a)とジャケットは tools/art-sources/song-audio/sweet_trap/
  { id:'melo_sweet_trap', name:'Sweet trap or spicy bullet', creator:'きゅうこ', src:'audio/bgm-sweet-trap.mp3', gain:1, loop:true },
  { id:'melo_sweet_trap_short', name:'Sweet trap or spicy bullet short ver.', creator:'きゅうこ', src:'audio/bgm-sweet-trap-short.mp3', gain:1, loop:true },
  // ネジは1本(2026-12-07 社長・イッサ博士の新曲・ビートP500)。元の音源(mp3)は tools/art-sources/song-audio/neji_wa_ippon/
  { id:'melo_neji_wa_ippon', name:'ネジは1本', creator:'イッサ博士', src:'audio/bgm-neji-wa-ippon.mp3', gain:1, loop:true },
  // だって、すきだもん…(2026-12-09 社長・もものセカンドシングル・ビートP500)。元の音源(mp3)とジャケット・歌詞カードは tools/art-sources/song-audio/datte_sukidamon/
  { id:'melo_datte_sukidamon', name:'だって、すきだもん…', creator:'オリジナル', src:'audio/bgm-datte-sukidamon.mp3', gain:1, loop:true },
  // 「またね」のあとで(2026-12-09 社長・みゅあのセカンドシングル・ビートP500)。元の音源(mp3)とジャケット・歌詞カードは tools/art-sources/song-audio/matane_no_atode/
  { id:'melo_matane_no_atode', name:'「またね」のあとで', creator:'オリジナル', src:'audio/bgm-matane-no-atode.mp3', gain:1, loop:true },
  { id:'melo_make_room', name:'MAKE ROOM', creator:'メロソ', src:'audio/bgm-make-room.mp3', gain:1, loop:true },
  // MŪ：偽りの凱歌(2026-12-10 社長・台帳 r1210-069・ボス曲)。元の音源(mp3)は tools/art-sources/song-audio/mu_itsuwari_no_gaika/
  { id:'melo_mu_itsuwari_no_gaika', name:'MŪ：偽りの凱歌', creator:'オリジナル', src:'audio/bgm-mu-itsuwari-no-gaika.mp3', gain:1, loop:true },
  // the kiosk beat(2026-12-10 社長・台帳 r1210-097・ビートP500)。元の音源(mp3)とジャケットは tools/art-sources/song-audio/the_kiosk_beat/
  { id:'melo_the_kiosk_beat', name:'the kiosk beat', creator:'オリジナル', src:'audio/bgm-the-kiosk-beat.mp3', gain:1, loop:true },
  { id:'melo_emerald_rush', name:'Emerald Rush', creator:'オリジナル', src:'audio/bgm-emerald-rush.mp3', gain:1, loop:true },
  { id:'melo_wrath_of_the_thorn_king', name:'Wrath of the Thorn King「茨の王の怒り」', creator:'オリジナル', src:'audio/bgm-wrath-of-the-thorn-king.mp3', gain:1, loop:true },
  { id:'melo_monster', name:'Monster', creator:'オリジナル', src:'audio/bgm-monster.mp3', gain:1, loop:true },
  { id:'melo_monster_short', name:'Monster short ver.', creator:'オリジナル', src:'audio/bgm-monster-short.mp3', gain:1, loop:true },
  { id:'melo_anima', name:'ANiMA', creator:'オリジナル', src:'audio/bgm-anima.mp3', gain:1, loop:true },
  { id:'melo_journey', name:'Journey', creator:'DECO*27', src:'audio/bgm-journey.mp3', gain:1, loop:true },
  { id:'melo_sheriruth', name:'Sheriruth', creator:'Team Grimoire', src:'audio/bgm-sheriruth.mp3', gain:1, loop:true },
  { id:'melo_grievous_lady', name:'Grievous Lady', creator:'Team Grimoire vs Laur', src:'audio/bgm-grievous-lady.mp3', gain:1, loop:true },
  { id:'melo_against_my_own_shadow', name:'Against My Own Shadow', creator:'オリジナル', src:'audio/bgm-against-my-own-shadow.mp3', gain:1, loop:true },
  { id:'melo_rose', name:'ROSE', creator:'HANA', src:'audio/bgm-rose.mp3', gain:1, loop:true },
  { id:'melo_rose_short', name:'ROSE short ver.', creator:'HANA', src:'audio/bgm-rose-short.mp3', gain:1, loop:true },
  { id:'melo_sad_song', name:'SAD SONG', creator:'オリジナル', src:'audio/bgm-sad-song.mp3', gain:1, loop:true },
  { id:'melo_sad_song_short', name:'SAD SONG short ver.', creator:'オリジナル', src:'audio/bgm-sad-song-short.mp3', gain:1, loop:true },
  { id:'melo_toward_the_stars_short', name:'Toward the Stars, Paradise or Truth short ver.', creator:'hitoyakyuko', src:'audio/bgm-toward-the-stars-short.mp3', gain:1, loop:true },
  { id:'melo_black_shout', name:'BLACK SHOUT', creator:'Roselia', src:'audio/bgm-black-shout.mp3', gain:1, loop:true },
  { id:'melo_light_player', name:'light player', creator:'school food punishment', src:'audio/bgm-light-player.mp3', gain:1, loop:true },
  { id:'melo_light_player_short', name:'light player short ver.', creator:'school food punishment', src:'audio/bgm-light-player-short.mp3', gain:1, loop:true },
  { id:'melo_tsuki_ga_michiru_mae_ni', name:'月が満ちる前に', creator:'Fuki Commune', src:'audio/bgm-tsuki-ga-michiru-mae-ni.mp3', gain:1, loop:true },
  { id:'melo_rebellion', name:'Rebellion ～Beyond the Lock～', creator:'オリジナル', src:'audio/bgm-rebellion.mp3', gain:1, loop:true },
  { id:'melo_rebellion_short', name:'Rebellion ～Beyond the Lock～ short ver.', creator:'オリジナル', src:'audio/bgm-rebellion-short.mp3', gain:1, loop:true },
  { id:'melo_altar_world_tree', name:'Altar of the World Tree, Beneath the White Night', creator:'仙夜玖子', src:'audio/bgm-altar-world-tree.mp3', gain:1, loop:true },
  { id:'melo_altar_world_tree_short', name:'Altar of the World Tree, Beneath the White Night short ver.', creator:'仙夜玖子', src:'audio/bgm-altar-world-tree-short.mp3', gain:1, loop:true },
  { id:'melo_evans', name:'Evans', creator:'DJ YOSHITAKA', src:'audio/bgm-evans.mp3', gain:1, loop:true },
  // 2026-11-07 追加。ZUTOMAYO(ずっと真夜中でいいのに。)。表記はジャケットのとおり
  { id:'melo_humanoid', name:'ヒューマノイド', creator:'ZUTOMAYO', src:'audio/bgm-humanoid.mp3', gain:1, loop:true },
  { id:'melo_lamia', name:'LAMIA', creator:'BlackY', src:'audio/bgm-lamia.mp3', gain:1, loop:true },
  { id:'melo_saudade', name:'サウダージ', creator:'ポルノグラフィティ', src:'audio/bgm-saudade.mp3', gain:1, loop:true },
  { id:'melo_saudade_short', name:'サウダージ short ver.', creator:'ポルノグラフィティ', src:'audio/bgm-saudade-short.mp3', gain:1, loop:true },
  { id:'melo_megalovania_sans', name:'メガロバニア（サンズ戦）', creator:'ねるかめちゃん', src:'audio/bgm-megalovania-sans.mp3', gain:1, loop:true },
  { id:'melo_megalovania_smash', name:'MEGALOVANIA（スマブラver）', creator:'暇人[もちゃ]', src:'audio/bgm-megalovania-smash.mp3', gain:1, loop:true },
  { id:'melo_departure', name:'departure!', creator:'小野正利', src:'audio/bgm-departure.mp3', gain:1, loop:true },
  { id:'melo_departure_short', name:'departure! short ver.', creator:'小野正利', src:'audio/bgm-departure-short.mp3', gain:1, loop:true },
  { id:'melo_rpg', name:'RPG', creator:'school food punishment', src:'audio/bgm-rpg.mp3', gain:1, loop:true },
  { id:'melo_rpg_short', name:'RPG short ver.', creator:'school food punishment', src:'audio/bgm-rpg-short.mp3', gain:1, loop:true },
  { id:'melo_midnight_studio', name:'Midnight Studio', creator:'music studio 9 for 5', src:'audio/bgm-midnight-studio.mp3', gain:1, loop:true },
  { id:'melo_midnight_studio_short', name:'Midnight Studio short ver.', creator:'music studio 9 for 5', src:'audio/bgm-midnight-studio-short.mp3', gain:1, loop:true },
  { id:'melo_hopes_and_dreams', name:'Hopes and Dreams', creator:'Toby Fox', src:'audio/bgm-hopes-and-dreams.mp3', gain:1, loop:true },
  { id:'melo_hopes_and_dreams_short', name:'Hopes and Dreams short ver.', creator:'Toby Fox', src:'audio/bgm-hopes-and-dreams-short.mp3', gain:1, loop:true },
  { id:'melo_sparkling_pink_overture', name:'Sparkling Pink Overture', creator:'オリジナル', src:'audio/bgm-sparkling-pink-overture.mp3', gain:1, loop:true },
  { id:'melo_seasons_of_a_little_plaza', name:'僕たちのページは晴れ模様', creator:'きき', src:'audio/bgm-seasons-of-a-little-plaza.mp3', gain:1, loop:true },
  { id:'melo_eiyuu_no_akashi', name:'英雄の証', creator:'オリジナル', src:'audio/bgm-eiyuu-no-akashi.mp3', gain:1, loop:true },
  { id:'melo_eiyuu_no_akashi_milktea', name:'英雄の証（ミラクル☆ミルクティ版）', creator:'オリジナル', src:'audio/bgm-eiyuu-no-akashi-milktea.mp3', gain:1, loop:true },
  { id:'melo_gourmet_race_64', name:'グルメレース 64 ver.', creator:'石川淳', src:'audio/bgm-gourmet-race-64.mp3', gain:1, loop:true },
  { id:'melo_gourmet_race_dx', name:'グルメレース DX ver.', creator:'石川淳', src:'audio/bgm-gourmet-race-dx.mp3', gain:1, loop:true },
  { id:'melo_dr_wily_stage_1', name:'Dr.WILY STAGE 1', creator:'Takashi Tateishi', src:'audio/bgm-dr-wily-stage-1.mp3', gain:1, loop:true },
  { id:'melo_dr_wily_stage_1_okkussenman', name:'Dr.WILY STAGE 1（おっくせんまん版）', creator:'ゴム', src:'audio/bgm-dr-wily-stage-1-okkussenman.mp3', gain:1, loop:true },
  { id:'melo_erfolg', name:'Erfolg', creator:'浜渦正志', src:'audio/bgm-erfolg.mp3', gain:1, loop:true },
  { id:'melo_erfolg_piano', name:'Erfolg（ピアノ ver.）', creator:'浜渦正志', src:'audio/bgm-erfolg-piano.mp3', gain:1, loop:true },
  { id:'melo_amakakeru_tsubasa', name:'天翔る翼', creator:'浜渦正志', src:'audio/bgm-amakakeru-tsubasa.mp3', gain:1, loop:true },
  { id:'melo_beyond_the_same_sky', name:'Beyond the Same Sky', creator:'あつ × みゅあ', src:'audio/bgm-beyond-the-same-sky.mp3', gain:1, loop:true },
  { id:'melo_beyond_the_same_sky_short', name:'Beyond the Same Sky short ver.', creator:'あつ × みゅあ', src:'audio/bgm-beyond-the-same-sky-short.mp3', gain:1, loop:true },
  { id:'melo_desert_crown', name:'Desert Crown', creator:'えるびん', src:'audio/bgm-desert-crown.mp3', gain:1, loop:true },
  { id:'melo_brand_new_sky', name:'BRAND NEW SKY', creator:'オリジナル', src:'audio/bgm-brand-new-sky.mp3', gain:1, loop:true },
  { id:'melo_zenbu_hissatsuwaza', name:'全部必殺技でつ( `･ω･)', creator:'オリジナル', src:'audio/bgm-zenbu-hissatsuwaza.mp3', gain:1, loop:true },
  { id:'melo_walkure', name:'ワルキューレ', creator:'ALHAMBRA', src:'audio/bgm-walkure.mp3', gain:1, loop:true },
  { id:'melo_walkure_short', name:'ワルキューレ short ver.', creator:'ALHAMBRA', src:'audio/bgm-walkure-short.mp3', gain:1, loop:true },
  { id:'melo_kimimachi_loop', name:'きみ待ち♡ループ', creator:'オリジナル', src:'audio/bgm-kimimachi-loop.mp3', gain:1, loop:true },
  { id:'melo_tsuki_ga_michiru_mae_ni_short', name:'月が満ちる前に short ver.', creator:'Fuki Commune', src:'audio/bgm-tsuki-ga-michiru-mae-ni-short.mp3', gain:1, loop:true },
  { id:'melo_dullahan_clockwork_alt', name:'呪われた騎士の時計仕掛け -Another-', creator:'オリジナル', src:'audio/bgm-dullahan-clockwork-alt.mp3', gain:1, loop:true },
  { id:'melo_dullahan_steel_ghost', name:'鋼鉄の亡霊', creator:'オリジナル', src:'audio/bgm-dullahan-steel-ghost.mp3', gain:1, loop:true },
  { id:'melo_dullahan_steel_ghost_alt', name:'鋼鉄の亡霊 -Another-', creator:'オリジナル', src:'audio/bgm-dullahan-steel-ghost-alt.mp3', gain:1, loop:true },
  // パンドラ勇者のムー戦では自動優先するが、ほかの曲と同様にBGMアレンジからも選べる
  { id:'pandora_boss', name:'Stay With Me ～Locked Fate～', creator:'オリジナル', src:'audio/bgm-pandora-boss.mp3', gain:1, loop:true },
  { id:'eiki_boss', name:'綺季一閃 ～花雪に舞う詠姫～', creator:'オリジナル', src:'audio/綺季一閃_～花雪に舞う詠姫～.mp3', gain:1, loop:true },
  // 2026-09-05 に「あつ杯テーマ」から「MF × ICHIKA MIX」へ改称した(音源そのものは同じ)。
  // 保存データが持つのは id なので、名前を変えてもBGMアレンジの設定は影響を受けない。
  { id:'atsu_cup_theme', name:'MF × ICHIKA MIX', creator:'オリジナル', src:'audio/bgm-atsu-cup-theme.mp3' },
  // もらった音源は5分・約7MBあったので、ほかのBGMと同じ96kbps・44.1kHzへ作り直して約半分にした
  // (tools/mode/rhythm-audio-reencode.js)。「ショート」はモンビー用に頭から2分半ほどを切り出した版で、
  // BGMアレンジからも選べる。どちらも同じ曲なので、好きなほうを好きな場面へ置ける。
  { id:'six_eternel', name:'SIX ÉTERNEL ―愛はひとつじゃない―', creator:'オリジナル', src:'audio/bgm-six-eternel.mp3', gain:1, loop:true },
  { id:'six_eternel_remix', name:'SIX ÉTERNEL ドパガキリミックス', creator:'オリジナル', src:'audio/bgm-six-eternel-remix.mp3', gain:1, loop:true },
  { id:'six_eternel_beat', name:'SIX ÉTERNEL（ショート）', creator:'オリジナル', src:'audio/bgm-six-eternel-beat.mp3', gain:1, loop:true },
  { id:'six_eternel_remix_beat', name:'SIX ÉTERNEL ドパガキリミックス（ショート）', creator:'オリジナル', src:'audio/bgm-six-eternel-remix-beat.mp3', gain:1, loop:true },
  // ボス戦の2曲も、SIX ÉTERNEL と同じようにモンビー用へ2〜3分を切り出した(頭からサビの終わりまで)。
  // 元の全尺は残したままなので、バトルのBGMは今までどおり変わらない。
  { id:'pandora_boss_beat', name:'Stay With Me ～Locked Fate～（ショート）', creator:'オリジナル', src:'audio/bgm-pandora-boss-beat.mp3', gain:1, loop:true },
  { id:'eiki_boss_beat', name:'綺季一閃 ～花雪に舞う詠姫～（ショート）', creator:'オリジナル', src:'audio/bgm-eiki-boss-beat.mp3', gain:1, loop:true },
  // モンビー用に足した1分40秒の穏やかな曲。ほかの曲より譜面をやさしめにしてある。
  { id:'kaze_ga_soyogu', name:'風がそよぐ場所', creator:'オリジナル', src:'audio/bgm-kaze-ga-soyogu-basho.mp3', gain:1, loop:true },
  { id:'close_to_your_heart', name:'Close To Your Heart', creator:'オリジナル', src:'audio/bgm-close-to-your-heart.mp3', gain:1, loop:true },
  // 同じ曲のBGM版(2026-09-21 ユーザー指示「イベントBGMはこれにしよう」)。別テイクなので
  // 長さも違う(2分04秒 / もとは2分00秒)。タクティクスの導入会話でかける
  { id:'close_to_your_heart_alt', name:'Close To Your Heart -BGM-', creator:'オリジナル', src:'audio/bgm-close-to-your-heart-alt.mp3', gain:1, loop:true },
  // ボス戦2曲のリミックス(2026-09-05・ユーザー提供)。モンビー用の別の曲として足す。
  // 元の曲・ショート版はそのまま残すので、バトルのBGMも今までの譜面も変わらない。
  { id:'eiki_boss_remix', name:'綺季一閃 ～花雪に舞う詠姫～ battle remix', creator:'オリジナル', src:'audio/bgm-eiki-boss-remix.mp3', gain:1, loop:true },
  { id:'pandora_boss_remix', name:'Stay With Me ～Locked Fate～ remix', creator:'オリジナル', src:'audio/bgm-pandora-boss-remix.mp3', gain:1, loop:true },
  // Battle #5(2026-11-22 の新曲。11/28 10:00 に解禁・台帳 r1126-064)
  { id:'melo_battle_5', name:'Battle #5', creator:'オリジナル', src:'audio/bgm-battle-5.mp3', gain:1, loop:true },
  { id:'melo_battle_5_short', name:'Battle #5 short ver.', creator:'オリジナル', src:'audio/bgm-battle-5-short.mp3', gain:1, loop:true },
];
// デバッグ専用の試作曲(モンヒロビートの「空中の段」の試作・2026-10-10)の音源。BGM_TRACKS へは入れない
// (BGM_TRACKS はBGMアレンジ・自動周回のBGMの選択肢にそのまま並ぶので、入れるとプレイヤーに見えてしまう)。
// 演奏のときに id から音源を引けるよう、BGM_TRACK_BY_ID にだけ足す
const BGM_PROTO_TRACKS = Object.freeze([
  { id:'melo_sheriruth_proto', name:'Sheriruth 試作', creator:'Team Grimoire', src:'audio/bgm-sheriruth-proto.mp3', gain:1, loop:true },
]);
// 公開を止めている曲の音源。BGM_TRACKS へは入れず、曲データ(rhythm-mode.js)から id で引けるよう BGM_TRACK_BY_ID にだけ足す(試作曲と同じ扱い)。
// (Battle #5 は 2026-11-27 社長の決定・台帳 r1126-064 で BGM_TRACKS へ移した。一覧に出すのは 11/28 10:00 から=下の BGM_TRACK_LISTED_FROM)
// ビートクエストの戦いの3曲(2026-12-27 社長 r1226-267)。元の音とジャケットは tools/art-sources/song-audio/<曲>/。大きさは -14 LUFS(圧縮なし)。
//   終わりで音が小さくなるので、loopTo の秒まで来たら loopFrom へ戻る(小節の数ちょうど。FIRST CLASH 26小節・TITAN'S MARCH 34小節・FATEBREAKER 26小節)。
//   曲は終わりまで丸ごと入っているので、モンヒロビートの曲にする時も同じ id・同じ音源を使える(公開する時に BGM_TRACKS へ移す)。loopFrom・loopTo を使うのは裏で流す時だけ
//   見張り: tools/mode/beat-quest-battle-bgm-loop-check.js
const BGM_UNRELEASED_TRACKS = Object.freeze([
  { id:'melo_first_clash', name:'FIRST CLASH', creator:'オリジナル', src:'audio/bgm-first-clash.mp3', gain:1, loop:true, loopFrom:40.5825, loopTo:82.1825 },
  { id:'melo_titans_march', name:"TITAN'S MARCH", creator:'オリジナル', src:'audio/bgm-titans-march.mp3', gain:1, loop:true, loopFrom:28.46, loopTo:88.46 },
  { id:'melo_fatebreaker', name:'FATEBREAKER', creator:'オリジナル', src:'audio/bgm-fatebreaker.mp3', gain:1, loop:true, loopFrom:65.49, loopTo:99.40 },
  // ビートクエストの題の画面。最後の余韻と冒頭の音量がそろう所で、頭の無音を飛ばして戻る
  { id:'bq_a_world_yet_to_sing', name:'A WORLD YET TO SING', creator:'オリジナル', src:'audio/bgm-a-world-yet-to-sing.mp3', gain:1, loop:true, loopFrom:0.198667, loopTo:109.235542 },
  // ビートクエストのホームと、音の戻った土地の曲(2026-12-29 社長 r1226-419・420)。静かに終わる曲なので、最後の音が消えていく途中(頭の音と同じくらいの大きさになった所)で、頭の無音を飛ばした所へ戻る
  { id:'bq_harmony_haven', name:'HARMONY HAVEN', creator:'オリジナル', src:'audio/bgm-harmony-haven.mp3', gain:1, loop:true, loopFrom:0.155, loopTo:116.6 },
  { id:'bq_the_first_echo', name:'THE FIRST ECHO', creator:'オリジナル', src:'audio/bgm-the-first-echo.mp3', gain:1, loop:true, loopFrom:0.135, loopTo:117.3 },
  { id:'bq_forgotten_resonance', name:'FORGOTTEN RESONANCE', creator:'オリジナル', src:'audio/bgm-forgotten-resonance.mp3', gain:1, loop:true, loopFrom:0.135, loopTo:105.66 },
]);
// 場面の曲として裏で流す時(playBGM)だけ、頭の無音を飛ばす秒数(2026-12-24 社長「無音を飛ばす」r1223-561)。くり返しの2周目からも、ここへ戻る。
// 演奏・鑑賞・曲選びとBGMアレンジの試聴は、曲の頭から鳴らす(譜面の時刻は曲の頭から数える)。音が始まる少し手前の秒を書く。
// 後ろの2曲は、クリスマスのイベントページとレイド戦の曲。お話の曲は、間が場面に合っているかもしれないので入れない
const BGM_HEAD_SKIP_SEC = Object.freeze({ melo_dear_santa: 2.12, melo_kiss_mystery: 2.5, melo_winter_fall: 2.19, melo_heroes_horizon: 1.8, title_light_heroes_horizon: 1.8, melo_kanon: 2, melo_kanon_short: 2, melo_hyouka: 2, melo_hyouka_short: 2 });
const BGM_TRACK_BY_ID = Object.fromEntries(BGM_TRACKS.map(track => [track.id, track]));
// 第11話の挿入歌は曲選び・通常のBGM設定には並べない。
[
  {id:'hyouka_story1',src:'audio/hyouka-story1.mp3',loop:true},
  {id:'hyouka_story2',src:'audio/hyouka-story2.mp3',loop:false},
  {id:'hyouka_story3',src:'audio/hyouka-story3.mp3',loop:false},
].forEach(track => { BGM_TRACK_BY_ID[track.id] = {...track, gain:1, insertSong:true}; });
// モンサクの季節の行事の中だけで流す曲(2026-12-31・自作の合成 tools/success/season-props/sound.py)。曲を選ぶ一覧には並べない
[
  { id:'monsuc_xmas', name:'モンヒロサクセス 雪の夜', creator:'オリジナル', src:'audio/bgm-monsuc-xmas.mp3', gain:1, loop:true },
  { id:'monsuc_hanami', name:'モンヒロサクセス 花の下の散歩', creator:'オリジナル', src:'audio/bgm-monsuc-hanami.mp3', gain:1, loop:true },
  { id:'monsuc_natsu', name:'モンヒロサクセス 夜店の道', creator:'オリジナル', src:'audio/bgm-monsuc-natsu.mp3', gain:1, loop:true },
  { id:'monsuc_halloween', name:'モンヒロサクセス かぼちゃ畑の夜', creator:'オリジナル', src:'audio/bgm-monsuc-halloween.mp3', gain:1, loop:true },
].forEach(track => { BGM_TRACK_BY_ID[track.id] = track; });
// 曲を選ぶ一覧(BGMアレンジ・自動戦闘のBGM・MFバトルカードの対戦BGMとその「おまかせ」)に出すかどうか(2026-11-26 ミハリの指摘・PR #7771)。
// 公開を止めている曲は、はじめから BGM_TRACKS に入れない(上の BGM_UNRELEASED_TRACKS)。鳴らす口(BGM_TRACK_BY_ID)は絞らない。HOME やレイドの曲として決まった時刻から鳴らす物は、一覧に出る前でも鳴らせる。
//  ・BGM_TRACK_LISTED_FROM … 一覧に出しはじめる時刻。モンヒロビートの RHYTHM_SONG_RELEASE_AT と同じ時刻にそろえる。見るたびに数え直す(CLAUDE.md ⑥-4)
const BGM_TRACK_LISTED_FROM = Object.freeze({
  // Battle #5(台帳 r1126-064)。クリスマスイベントの開幕 11/28 10:00 から
  melo_battle_5: '2026-11-28T10:00:00+09:00',
  melo_battle_5_short: '2026-11-28T10:00:00+09:00',
  // クリスマスイベントの曲(台帳 r1126-023)。開幕の 11/28 10:00 から(Kiss の全編はイベントページの曲として先に入っているので外さない)
  melo_kiss_mystery_short: '2026-11-28T10:00:00+09:00',
  melo_dear_santa: '2026-11-28T10:00:00+09:00',
  melo_dear_santa_short: '2026-11-28T10:00:00+09:00',
  melo_winter_fall: '2026-11-28T10:00:00+09:00',
  melo_winter_fall_short: '2026-11-28T10:00:00+09:00',
  // お正月の新曲 YOU SHALL RISE(台帳 r1226-625・626)。1/1 0:00 から
  melo_you_shall_rise: '2027-01-01T00:00:00+09:00',
});
const bgmTrackListed = (track, nowMs = Date.now()) => {
  const id = track && track.id;
  if (!id) return false;
  const from = BGM_TRACK_LISTED_FROM[id];
  if (!from) return true;
  const ms = Date.parse(from);
  return Number.isFinite(ms) && Number(nowMs) >= ms;
};
const bgmListedTracks = (nowMs = Date.now()) => BGM_TRACKS.filter((track) => bgmTrackListed(track, nowMs));
BGM_PROTO_TRACKS.forEach(track => { if (!BGM_TRACK_BY_ID[track.id]) BGM_TRACK_BY_ID[track.id] = track; });
BGM_UNRELEASED_TRACKS.forEach(track => { if (!BGM_TRACK_BY_ID[track.id]) BGM_TRACK_BY_ID[track.id] = track; });
// タイトル画面で流す時だけ使う軽い版(2026-12-26 社長が聴き比べて「違いが気にならないので軽い版」r1223-918)。曲は全部受け取ってから鳴るので、軽いほど早く鳴り始める。
// 選ぶ一覧・試聴・演奏・HOME などは元の音のまま。保存する曲の番号も元の曲のまま(この番号は保存しない)
const BGM_TITLE_LIGHT = Object.freeze({ melo_heroes_horizon: { id:'title_light_heroes_horizon', src:'audio/bgm-heroes-horizon-title.mp3' } });
Object.entries(BGM_TITLE_LIGHT).forEach(([id, light]) => { BGM_TRACK_BY_ID[light.id] = { ...BGM_TRACK_BY_ID[id], ...light }; });
// タイトル画面で鳴らす曲。HOME にも同じ曲を選んでいる人は、タイトルから HOME へ切れずに続くよう、元の音のまま
const titleBgmKeyOf = arrangement => { const id = arrangement && arrangement.title; return BGM_TITLE_LIGHT[id] && arrangement.home !== id ? BGM_TITLE_LIGHT[id].id : id; };
const BGM_TRACK_BY_KEY = Object.fromEntries(BGM_TRACKS.filter(track => track.legacyKey).map(track => [track.legacyKey, track]));
// 音ゲーは曲データ側で既存track IDだけを持ち、音源・音量・ループ情報は必ずBGM_TRACKSから解決する。
const rhythmSongTrack = song => BGM_TRACK_BY_ID[song?.bgmTrackId] || null;
const RHYTHM_SETTINGS_KEY = 'mh_rhythm_settings_v1';
// 曲えらび画面の「見え方」だけを覚えるキー。演奏に関わる設定(mh_rhythm_settings_v1)とは
// 別に持つ(2026-09-05・ユーザー指示で並び替えと助手の折りたたみを足したときに新設)。
// 別キーにしたのは、演奏の設定を読み書きする経路へ画面の都合を混ぜないため。
// 保存値が無い・壊れているときは既定へ落ちるので、これまでのユーザーもそのまま動く。
const RHYTHM_SELECT_VIEW_KEY = 'mh_rhythm_select_v1';
// 曲えらびで最後に選んだ難易度(2026-10-11 社長「モンビーで新たに始めるとイージーからの表示になるから、前のやつを引き継いで」)。
// 新しいキーに難易度の名前(文字列)だけを入れる。読むときは normalizeRhythmLastDifficulty を必ず通す。
// 入れてよいのは公開している5難易度だけ。HELL などまだ公開していない難易度・壊れた値は '' (今までどおり EASY から)。
// その曲にその難易度が無い・まだ解放していないときは、曲えらびの部品が今までどおり選べるいちばん下(EASY)を出す。
// デバッグの全解放の曲えらび(RHYTHM_DEBUG_SELECT)は別の入れ物を使うので、ここへは混ざらない
const RHYTHM_LAST_DIFFICULTY_KEY = 'mh_rhythm_last_difficulty_v1';
const normalizeRhythmLastDifficulty = value => (typeof value === 'string' && RHYTHM_DEMO_DIFFICULTY_IDS.includes(value)) ? value : '';
// 並び順。id は保存値になるので、増やすことはあっても**名前は変えない**。
const RHYTHM_SORT_ORDERS = Object.freeze([
  Object.freeze({ id:'added',  label:'入手順',  note:'追加された順。いつも同じ並びになります' }),
  Object.freeze({ id:'level',  label:'難易度順', note:'いま選んでいる難易度のLv.が低い順' }),
  Object.freeze({ id:'name',   label:'名前順',  note:'曲名のあいうえお・アルファベット順' }),
  Object.freeze({ id:'length', label:'長さ順',  note:'曲が短い順。軽く1曲遊びたいときに' }),
]);
const RHYTHM_SORT_IDS = Object.freeze(RHYTHM_SORT_ORDERS.map(item => item.id));
// ジャンル(曲の絞り込み)。2026-09-11・ユーザー指示
// 「対象曲のところをジャンルに変えて、その中から選べるようにしよう。イベント曲、オリジナル、MF とか。
//   ジャンルを決めないとだから、とりあえずイベント曲だけ選べるようにすればおけ」。
//
// ★ジャンルを増やすときは、ここへ1件足して、曲の側に見分けるための印を付ける。
//   画面(29-rhythm-screens.jsx)は書き換えない。
// ★whileEvent:true を付けたものは、イベントを開催しているあいだだけ選べる。
//   開催していないときに選ぶと一覧が空になるため。
// ★2026-09-26 に、曲えらびの左(縦持ちは上)へタブで並べる形にした(ユーザー指示
//   「オール、オリジナル、コラボ、イベント、お気に入り。あとはこれから追加できる仕組みを」)。
//   ジャンルを足すときは、ここへ1件。曲を見分ける印は3通りから選ぶ。
//     tag:'◯◯'    … 曲に付けた印(下の RHYTHM_SONG_GENRE_TAGS / rhythmSongGenreTags)で見分ける
//     whileEvent  … いま開催しているイベントの対象曲(開催していないあいだは押せない)
//     favorite    … お気に入りに入れた曲(曲えらびの保存値の favorites)
//   id は保存値になるので、増やすことはあっても名前は変えない('all' と 'event' は前からある)。
// ★同じ日のうちに、常に並べるタブをやめて「押して選ぶ」形へ戻した(ユーザー指示
//   「ジャンルは常時出すより押して選べるタイプにしたい / いまのとこはイベントとお気に入り以外は作らなくていい」)。
//   'original' / 'collab' は半日だけ出していたので、保存値に残っている人がいる。一覧に無い id は
//   normalizeRhythmSelectView が 'all' へ倒すので、消しても一覧が空になる人は出ない。
//   また出すときは同じ id で足し直す(別の意味で使い回さない)。
const RHYTHM_GENRES = Object.freeze([
  Object.freeze({ id:'all',      label:'ALL',        note:'遊べる曲を全部' }),
  // ボス曲(2026-12-04・社長「ジャンルでとりあえずボス曲だけ作ろうか」・台帳 r1204-038)。曲は下の RHYTHM_SONG_GENRE_TAGS の 'boss'
  Object.freeze({ id:'boss',     label:'ボス曲',     note:'ノーツの流れが変わる仕掛けのある曲など、とくに手ごわい曲', tag:'boss' }),
  Object.freeze({ id:'event',    label:'イベント',   note:'いま開催しているイベントの対象曲', whileEvent:true }),
  Object.freeze({ id:'favorite', label:'お気に入り', note:'♡を付けた曲', favorite:true }),
]);
// 曲に付ける印(ジャンルの tag)。書いていない曲は 'original'。**曲のジャンルはここ1か所だけで決まる。**
// ★tag で見分けるジャンルを足すときは、上の一覧へ1件足して、ここへ曲ごとの印を1行ずつ書く。
//   1曲に2つ以上付けてよい(例: Object.freeze(['boss','collab']))。
// ★ボス曲(2026-12-04 r1204-038): 譜面に止まる・速さが変わる・戻るの変動ギミック(scrollChanges)を持つ曲と、
//   社長が選んだ手ごわい曲(ヒューマノイド・FREEDOM DiVE↓。仕掛けは無い)。
//   新しいボス曲を足したら、ここへ1行足す(例: nnrt: Object.freeze(['boss']))。
//   見落としは tools/mode/rhythm-song-genre-check.js が止める(変動ギミックを持つのに印の無い曲)。
const RHYTHM_SONG_GENRE_TAGS = Object.freeze({
  sheriruth:       Object.freeze(['boss']),
  grievous_lady:   Object.freeze(['boss']),
  evans:           Object.freeze(['boss']),
  lamia:           Object.freeze(['boss']),
  three_y_three_s: Object.freeze(['boss']),
  humanoid:        Object.freeze(['boss']),
  freedom_dive:    Object.freeze(['boss']),
  paranoia_revolution: Object.freeze(['boss']),
  deinos_phainein: Object.freeze(['boss']),
  nnrt:            Object.freeze(['boss']),
  anima:           Object.freeze(['boss']),
  thunderbolt:     Object.freeze(['boss']),
  almagest:        Object.freeze(['boss']),
  mu_itsuwari_no_gaika: Object.freeze(['boss']),
});
const rhythmSongGenreTags = song => {
  const tags = song && RHYTHM_SONG_GENRE_TAGS[song.songId];
  return Array.isArray(tags) && tags.length ? tags : ['original'];
};
// お気に入りの上限(保存値が膨らみすぎないように)
const RHYTHM_FAVORITES_MAX = 200;
const RHYTHM_GENRE_IDS = Object.freeze(RHYTHM_GENRES.map(item => item.id));
// genre … 曲の絞り込み(2026-09-11)。並び替えではないので、並び替えの一覧には混ぜない。
//   ★開催していないときは、保存値が 'event' のままでも絞らない(画面側で見る)。
//     そうしないと、イベントが終わったあとに一覧が空の人が出てしまう。
//   ★新しい項目なので、持っていない既存ユーザーは既定値('all')で補われる(CLAUDE.md ⑦)。
//   ★短いあいだ eventOnly(真偽値)で持っていたので、その値も読める形にしてある。
//     消さずに読み替えるだけ。true だった人は 'event' を選んでいた扱いになる。
// favorites … お気に入りに入れた曲のid(2026-09-26)。新しい項目なので、持っていない既存ユーザーは空で補われる
// noticeOpenShort … 縦が低い画面(高さ700px以下)での助手のひとことの開け閉め(2026-10-07)。低い画面ではひとことを出すと
//   曲の一覧が1行も見えなくなるので、はじめは畳んでおく。新しい項目なので、持っていない既存ユーザーは false で補われる
//   (ふつうの画面の noticeOpen とは別に持つ。片方を変えても、もう片方は変わらない)
// noticeTouched … ふつうの画面で💬を押して、助手のひとことの開け閉めを自分で選んだか(2026-10-09)。押したことのない人は、
//   5曲以上遊んでいればはじめから畳む(RHYTHM_NOTICE_FOLD_PLAYED_SONGS)。新しい項目なので、持っていない既存ユーザーは false で補われる
const DEFAULT_RHYTHM_SELECT_VIEW = Object.freeze({ sort:'added', desc:false, noticeOpen:true, noticeOpenShort:false, noticeTouched:false, genre:'all', favorites:Object.freeze([]) });
// 何曲遊んだら、助手のひとことをはじめから畳むか(2026-10-09・社長の選択「5曲遊んだ人は畳む」。曲の一覧が3行しか見えなかった)
const RHYTHM_NOTICE_FOLD_PLAYED_SONGS = 5;
const normalizeRhythmSelectView = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const genre = RHYTHM_GENRE_IDS.includes(source.genre) ? source.genre
    : (source.eventOnly === true ? 'event' : DEFAULT_RHYTHM_SELECT_VIEW.genre);
  return {
    sort: RHYTHM_SORT_IDS.includes(source.sort) ? source.sort : DEFAULT_RHYTHM_SELECT_VIEW.sort,
    desc: typeof source.desc === 'boolean' ? source.desc : DEFAULT_RHYTHM_SELECT_VIEW.desc,
    noticeOpen: typeof source.noticeOpen === 'boolean' ? source.noticeOpen : DEFAULT_RHYTHM_SELECT_VIEW.noticeOpen,
    noticeOpenShort: typeof source.noticeOpenShort === 'boolean' ? source.noticeOpenShort : DEFAULT_RHYTHM_SELECT_VIEW.noticeOpenShort,
    noticeTouched: source.noticeTouched === true,
    genre,
    favorites: Array.isArray(source.favorites)
      ? [...new Set(source.favorites.filter(id => typeof id === 'string' && id.length > 0 && id.length <= 80))].slice(0, RHYTHM_FAVORITES_MAX)
      : [],
  };
};
// ノーツ速度は見た目のtravelだけを変える。1.0〜12.0を0.1刻みで選べ、6.0は従来の見た目(2150ms)を維持する。
// 旧保存値(3.0〜10.0 / 0.5刻み)はこの範囲の内側なので、そのまま読み込める。
const RHYTHM_NOTE_SPEED_MIN=1;
const RHYTHM_NOTE_SPEED_MAX=12;
const RHYTHM_NOTE_SPEED_STEP=.1;
const RHYTHM_BEST_RECORDS_KEY = 'mh_rhythm_best_v1';
// 刻みの数え方(2026-10-17・社長の決定)の自己ベスト。物差しが変わるので、今の mh_rhythm_best_v1 は消さず書き換えず、新しいキーに分ける(CLAUDE.md ⑦)。
// 形は v1 と同じ(normalizeRhythmBestRecords)。切り替えの時刻(RHYTHM_TICK_SWITCH_AT)を過ぎて始めた演奏の記録だけがここへ入る
const RHYTHM_BEST_RECORDS_V2_KEY = 'mh_rhythm_best_v2';
// 作り直した譜面(data/rhythm-mode.js の RHYTHM_CHART_RESETS)の自己ベスト(2026-11-23・台帳 r1119-136・社長「スコアはリセット」)。
// 形は { '<songId>|<難易度id>|<版の印>': 1件の記録(normalizeRhythmBestRecord) }。v1・v2 の旧の記録は消さず書き換えない(CLAUDE.md ⑦)。
// 読むときは、作り直した曲・難易度だけ、旧の記録のかわりにこちらを出す(まだ遊んでいなければ0から)。印が変われば別の記録になる
const RHYTHM_BEST_CHART_RESET_KEY = 'mh_rhythm_best_chart_reset_v1';
const rhythmBestChartResetId = (songId,difficultyId) => {const tag=typeof rhythmChartResetTag==='function'?rhythmChartResetTag(songId,difficultyId):null;return tag?`${songId}|${difficultyId}|${tag}`:null;};
const normalizeRhythmBestChartResets = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  return Object.fromEntries(Object.entries(source).filter(([id,record])=>/^[a-z0-9_]{1,80}\|[A-Z][A-Z0-9_]{0,23}\|[a-z0-9]{1,8}$/.test(id)&&record&&typeof record==='object'&&!Array.isArray(record)).map(([id,record])=>[id,normalizeRhythmBestRecord(record)]));
};
// 記録の一覧(normalizeRhythmBestRecords の形)の、作り直した曲・難易度を、作り直したあとの記録に差し替える(ほかはそのまま)
const rhythmBestRecordsWithChartResets = (records,resets) => {
  const out={...records},clean=normalizeRhythmBestChartResets(resets);
  if(typeof RHYTHM_CHART_RESETS==='undefined')return out;
  Object.keys(RHYTHM_CHART_RESETS).forEach(pair=>{const [songId,difficultyId]=pair.split('|');if(!out[songId]||!Object.prototype.hasOwnProperty.call(out[songId],difficultyId))return;
    const id=rhythmBestChartResetId(songId,difficultyId);if(!id)return;
    out[songId]={...out[songId],[difficultyId]:normalizeRhythmBestRecord(clean[id])};
    RHYTHM_BEST_LEGACY_SHOWN.delete(`${songId}|${difficultyId}`);});
  return out;
};
// 新しい数え方の記録と旧の記録を合わせて見せる(2026-10-17)。
//   ・新しい数え方でまだ遊んでいない曲・難易度(v2 の点が0)は、旧の記録(点・判定の内訳・最大コンボ・印)をそのまま出す
//     (★当初は印だけを重ねていたため、新しい数え方で遊ぶまで自己ベストが0に見えた。社長「自分のスコアの記録がリセットされてるんだけど」で直した)
//   ・両方あるときは新しい数え方の記録を出し、旧の記録の印(played・clear・称号)を重ねる(HELL の開放などが閉じない・取った称号は下げない)
//   旧の記録を出している曲・難易度は RHYTHM_BEST_LEGACY_SHOWN に `曲|難易度` で覚える(曲えらびの「旧」の印)。保存値はどちらも書き換えない
const RHYTHM_BEST_LEGACY_SHOWN = new Set();
const rhythmBestRecordsWithLegacyMarks = (current,legacy) => {
  const now=normalizeRhythmBestRecords(current),old=normalizeRhythmBestRecords(legacy);
  RHYTHM_BEST_LEGACY_SHOWN.clear();
  Object.keys(now).forEach(songId=>{Object.keys(now[songId]||{}).forEach(diff=>{const a=now[songId][diff],b=old?.[songId]?.[diff];if(!a||!b||typeof a!=='object'||typeof b!=='object')return;
    // 旧の記録のほうが点が高い(新しい数え方でまだ遊んでいないときを含む)なら、旧の記録を出す(社長「1つにつなげる。高いほう」)
    if(Number(b.bestScore)>Number(a.bestScore)||(!(Number(a.bestScore)>0)&&b.played===true)){now[songId][diff]={...b,played:b.played||a.played===true,clear:b.clear||a.clear===true,fullCombo:b.fullCombo||a.fullCombo===true,allExcellent:b.allExcellent||a.allExcellent===true,allMarvelous:b.allMarvelous||a.allMarvelous===true};if(Number(b.bestScore)>0)RHYTHM_BEST_LEGACY_SHOWN.add(`${songId}|${diff}`);return;}
    now[songId][diff]={...a,played:a.played||b.played===true,clear:a.clear||b.clear===true,fullCombo:a.fullCombo||b.fullCombo===true,allExcellent:a.allExcellent||b.allExcellent===true,allMarvelous:a.allMarvelous||b.allMarvelous===true};});});
  return now;
};
// 曲えらびで、その曲・難易度の自己ベストが旧の数え方の記録かどうか
const rhythmBestShowsLegacy = (songId,difficultyId) => RHYTHM_BEST_LEGACY_SHOWN.has(`${songId}|${difficultyId}`);
// ===== ビートダンジョン・無限回廊の「装備・強化を除いた点」(2026-12-19 社長 案A・称号と解放も数える・docs/progress/beat-dungeon-hiscore-2026-12-18/) =====
//   演奏の中で、強化(判定の幅＋・盾)で持ち上げる前の判定と、ふつうのライフで並べて数えた点(30-rhythm-play.jsx の run.bare)を、新しいキーにだけ残す。
//   ★mh_rhythm_best_v1 / _v2 には書かない(CLAUDE.md ⑦)。見せるとき(loadRhythmBestRecordsNow)だけ、いつもの記録と「高い方」を重ね、
//     クリア・FULL COMBO などの印は「どちらかで取れていれば」立てる(次の難易度・HELL が開く・実績にも数える)。全国ランキングには送らない。
//   形: { v1: { 曲: { 難易度: 1件の記録 } }, v2: {…} }。v1/v2 は点の物差しの版(いつもの記録と同じ分け方)。
//   1件の記録は normalizeRhythmBestRecord の形 + chart(作り直した譜面の版の印。今の版と違えば重ねない)。壊れた値は捨てて空から
const RHYTHM_DUNGEON_BARE_BEST_KEY = 'mh_rhythm_dungeon_bare_best_v1';
const RHYTHM_DUNGEON_BARE_SHOWN = new Set();
const rhythmDungeonBareChartTag = (songId,difficultyId) => {const tag=typeof rhythmChartResetTag==='function'?rhythmChartResetTag(songId,difficultyId):'';return typeof tag==='string'?tag:'';};
const normalizeRhythmDungeonBareBest = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const out={v1:{},v2:{}};
  for(const ver of ['v1','v2']){
    const songs=source[ver]&&typeof source[ver]==='object'&&!Array.isArray(source[ver])?source[ver]:{};
    for(const [songId,byDiff] of Object.entries(songs)){
      if(!songId||songId.length>80||!byDiff||typeof byDiff!=='object'||Array.isArray(byDiff))continue;
      for(const [diff,rec] of Object.entries(byDiff)){
        if(!/^[A-Z][A-Z0-9_]{0,23}$/.test(diff)||!rec||typeof rec!=='object'||Array.isArray(rec))continue;
        const n=normalizeRhythmBestRecord(rec);if(!n.played)continue;
        (out[ver][songId]||(out[ver][songId]={}))[diff]={...n,chart:typeof rec.chart==='string'?rec.chart.slice(0,40):''};
      }
    }
  }
  return out;
};
// 1階ぶんの素の点を足す(高ければ上書き・印はどちらかで取れていれば)。同じ結果を2回通しても値は増えない。元の値は書き換えず新しい物を返す
const rhythmDungeonBareBestMerge = (store,version,songId,difficultyId,bare) => {
  const next=normalizeRhythmDungeonBareBest(store);
  if(!bare||typeof bare!=='object'||typeof songId!=='string'||typeof difficultyId!=='string')return next;
  const ver=version===2?'v2':'v1',tag=rhythmDungeonBareChartTag(songId,difficultyId);
  const prev=next[ver]?.[songId]?.[difficultyId];
  const base=prev&&prev.chart===tag?prev:null;/* 譜面を作り直したあとは、前の版の点と比べない */
  (next[ver][songId]||(next[ver][songId]={}))[difficultyId]={...mergeRhythmBestRecord(base,bare),chart:tag};
  return next;
};
// 見せる記録へ重ねる(loadRhythmBestRecordsNow の最後)。records は書き換えず新しい物を返す。素の点が高い曲・難易度は RHYTHM_DUNGEON_BARE_SHOWN に覚える(曲えらびの「ダンジョン」の印)
const rhythmBestRecordsWithDungeonBare = (records,store,version) => {
  const now=normalizeRhythmBestRecords(records),bare=normalizeRhythmDungeonBareBest(store)[version===2?'v2':'v1'];
  RHYTHM_DUNGEON_BARE_SHOWN.clear();
  for(const songId of Object.keys(now)){
    for(const diff of Object.keys(now[songId]||{})){
      const a=now[songId][diff],b=bare?.[songId]?.[diff];
      if(!a||!b||b.chart!==rhythmDungeonBareChartTag(songId,diff))continue;
      const marks={played:true,clear:a.clear||b.clear===true,fullCombo:a.fullCombo||b.fullCombo===true,allExcellent:a.allExcellent||b.allExcellent===true,allMarvelous:a.allMarvelous||b.allMarvelous===true};
      if(Number(b.bestScore)>Number(a.bestScore)){
        const {chart,...rec}=b;
        now[songId][diff]={...rec,...marks,maxCombo:Math.max(Number(a.maxCombo)||0,Number(b.maxCombo)||0)};
        RHYTHM_DUNGEON_BARE_SHOWN.add(`${songId}|${diff}`);RHYTHM_BEST_LEGACY_SHOWN.delete(`${songId}|${diff}`);
      }else now[songId][diff]={...a,...marks};
    }
  }
  return now;
};
// 曲えらびで、その曲・難易度のベストがダンジョン(装備・強化を除いた点)の記録かどうか
const rhythmBestShowsDungeon = (songId,difficultyId) => RHYTHM_DUNGEON_BARE_SHOWN.has(`${songId}|${difficultyId}`);
// 全国ランキングへの送信に失敗したときだけ退避する専用キー(2026-09-04)。
// 既存のBEST記録(RHYTHM_BEST_RECORDS_KEY)とは別で、自動の再送はしない
// (端末内に「送れなかった記録が残っている」という手がかりを残すだけ)。
// 際限なく増やさないよう直近の件数だけ保つ
const RHYTHM_RANKING_PENDING_KEY = 'mh_rhythm_rank_pending_v1';
const RHYTHM_RANKING_PENDING_MAX = 20;
// 演出量の段。**重い順**に並べる(この順そのものが「どちらが軽いか」の正本)。
// 2026-09-13にユーザー指摘「通常が今までの多めの演出量になってる気がする」。
// 実際そのとおりで、LOW が止めていたのは判定文字の流れるグラデーションとぼかしの枚数だけ。
// 判定ラインの脈打ち・マスモンの跳ね・コンボの跳ねなど**ずっと動き続けるもの**は
// NORMAL と同じままだった。そこで LIGHT を1段足し(「段を増やして更に標準をもっと軽くする」)、
// 既定をそこへ置いた。既存のIDは足しただけで意味を変えていない(CLAUDE.md ⑦)。
const RHYTHM_EFFECT_LEVELS = Object.freeze(['NORMAL','LOW','LIGHT','MINIMAL']);
// 「この段より軽い側か」を1か所で判定する。段を足すたびに条件を書き足さなくて済む。
// 例: rhythmEffectAtMost(settings.effectAmount,'LIGHT') は LIGHT と MINIMAL で true
const rhythmEffectRank = (amount)=>{
  const index=RHYTHM_EFFECT_LEVELS.indexOf(amount);
  return index<0?RHYTHM_EFFECT_LEVELS.indexOf(DEFAULT_RHYTHM_SETTINGS.effectAmount):index;
};
const rhythmEffectAtMost = (amount,level)=>rhythmEffectRank(amount)>=RHYTHM_EFFECT_LEVELS.indexOf(level);
// コンボの節目でお祝いを出す刻み。100コンボごと。
const RHYTHM_COMBO_MILESTONE_STEP = 100;
// コンボ数の見せ方の段(2026-09-12・ユーザー指示
//   「コンボ数もわかりにくい。増えれば増えるほど目立つようにして」)。
// 100コンボごとのお祝い(RHYTHM_COMBO_MILESTONE_STEP)とは別で、こちらはHUDの数字そのものが
// 段を上がるたびに大きく・熱い色になるための分類。**見た目だけの値で、判定・スコア・
// コンボの数え方(rhythmComboAfter)には一切関わらない。**
// 節目は 10 / 30 / 50 / 100 / 200 / 300 / 500 の7つ。最初の段を10に置いているのは、
// 「増えている」という手応えが序盤から出るようにするため(100まで何も変わらないと気づけない)。
const RHYTHM_COMBO_TIER_STEPS = Object.freeze([10,30,50,100,200,300,500]);
const rhythmComboTier = combo => {
  const value = Number(combo);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return RHYTHM_COMBO_TIER_STEPS.reduce((tier,step)=>value>=step?tier+1:tier,0);
};
// 段ごとの大きさ。font-size ではなく transform:scale() で効かせる。
// ★font-size を段ごとに上書きすると、横持ち(landscape:text-base)の詰めた文字サイズまで
//   巻き添えで壊れる。倍率なら縦持ち・横持ちのどちらの基準サイズもそのまま活かせる。
// ★2026-09-12にコンボをプレイエリアの真ん中へ移したので、台形にかかる心配がなくなった。
//   HUDの右上に居たころは1.13倍が上限だった(4桁まで伸びると台形へかかり、奥のノーツが
//   読めなくなるため)。中央なら左右に十分な余地があるので、段でしっかり大きくできる。
const RHYTHM_COMBO_TIER_SCALES = Object.freeze([1,1.08,1.16,1.26,1.36,1.46,1.56,1.66]);
const rhythmComboTierScale = tier => {
  const index = Math.trunc(Number(tier)||0);
  return RHYTHM_COMBO_TIER_SCALES[Math.max(0,Math.min(RHYTHM_COMBO_TIER_SCALES.length-1,index))];
};
// コンボ数の置き場所(2026-09-12・ユーザー指示「元位置（元位置より少し右より）とか選べるほうがいい」)。
// 真ん中へ移したのは同じ日で、それまでは右上のHUDの中に居た。人によってはノーツと重なるのが
// 気になるし、前の位置に慣れている人もいるので、選べるようにする。
// ★既定は CENTER(いまの真ん中)。既存の保存値にはこのキー自体が無いので、
//   読み込み時に CENTER で補われる(既存のキーは1つも触らない)。
// ★実際の座標は index.html の [data-combo-pos="…"] が持つ。ここは名前だけ。
// ライフの見せ方の段(2026-09-12・ユーザー指示
//   「ライフ変動や0になったときとか気付きにくいからもっと強調して / 0だとライフが赤くなるとか
//     バーが割れるとか」)。
// ライフの数値・減り方(RHYTHM_LIFE_DELTA)・DOWNの扱いは一切変えない。色と点滅とひび割れを
// CSSへ伝えるためだけの分類で、rhythmLifeRatio の値をそのまま段に読み替える。
const rhythmLifeState = life => {
  const ratio = rhythmLifeRatio(life);
  if (ratio <= 0) return 'down';
  if (ratio <= .25) return 'danger';
  if (ratio <= .5) return 'caution';
  return 'ok';
};
// オプション画面の選択肢の「名前」(2026-09-13)。
// ★閉じているセクションに出す「いまの値」と、開いたときのボタンの**両方がここを見る**。
//   名前を2か所に書くと必ずずれる(一方だけ直して、もう一方が古い名前のまま残る)。
// ★並びはそのまま画面のボタンの並びになる。IDの集合は値の正本
//   (RHYTHM_EFFECT_LEVELS など)と一致していること。tools/mode/rhythm-options-summary-check.js が見る。
// 判定タイミング調整の範囲と刻み(2026-09-13)。
// ★刻みを5ms→**1ms**へ細かくした(ユーザー指示「タップ調整ももっと精度良くつくって」)。
//   いちばん良い判定(MARVELOUS)は±55msなので、5ms刻みだとその1/11ずつしか動かせなかった。
// ★**広げたのではなく細かくしただけ**なので、これまでの保存値(5の倍数)はすべてそのまま
//   有効で、意味も変わらない(-100〜+100の範囲は同じ)。
const RHYTHM_TIMING_OFFSET_MAX_MS = 100;
const RHYTHM_TIMING_OFFSET_STEP_MS = 1;
// モンスターノーツを取ったときの演出の強さ(2026-09-13・ユーザー依頼
// 「設定でモンスターノーツを踏んだときの軽量化バージョンもほしい」)。
//   NORMAL … いまのまま(粒が2.1倍・画面全体が金色に光る・そのマスモンが大きく跳ねる)
//   LIGHT  … **画面全体の光をやめる**。粒と跳ねは残す。いちばん重いのが全画面の描き直し
//   OFF    … 粒もふつうのノーツと同じにして、跳ねもやめる
//   NONE   … **ノーツに乗るマスモンの絵を出さない**。能力名の大きな表示も出さない
// ★NONE を足した理由(2026-09-13・ユーザー指摘「モンスターノーツの演出もっと軽いの設定で
//   選べるようにしてほしい / あれは踏んだときまだカクつきがある / ちなみに設定は最小」)。
//   モンスターノーツだけは、canvasに描くのとは**別に**マスモンの絵をDOMの要素で重ね、
//   毎フレーム transform と scale を書き換えている(30-rhythm-play.jsx の tick)。
//   ふつうのノーツには無い処理なので、OFF にしてもここだけは残っていた。
//   NONE では絵そのものを作らないので、モンスターノーツもふつうのノーツと同じ扱いになる。
//   金色の粒は canvas 側で描くので、どれがモンスターノーツかは色で分かる。
// ★どの段でも**音・振動・能力の効果は残す**。取れたことが分からなくなるのがいちばん困るため
//   (能力名の大きな表示だけは NONE で出さない。効いていることは左上のバッジで分かる)。
// ★既定は LIGHT。2026-09-13にユーザーから「演出量が普通だと重いという声が多い /
//   少なめをデフォルトにして今の普通を多めとかにしたい / モンスターノーツも同じく」。
//   同日さらに「デフォルトの名称を標準にして」と指示があり、**既定の段を「標準」と呼ぶ**
//   ことにした(多め / 標準 / 最小)。演出量も同じ並びにそろえてある。
//   IDは変えない(保存済みの値の意味が変わらないようにするため。CLAUDE.md ⑦)。
//   変えるのは**画面に出す名前と既定値だけ**なので、自分で選んで保存した人はそのまま。
const RHYTHM_MONSTER_EFFECT_LABELS = Object.freeze([['NORMAL','多め'],['LIGHT','標準'],['OFF','少なめ'],['NONE','最小']]);
const RHYTHM_MONSTER_EFFECT_LEVELS = Object.freeze(RHYTHM_MONSTER_EFFECT_LABELS.map(([id])=>id));
// 「この段より軽い側か」を1か所で判定する(演出量の rhythmEffectAtMost と同じ考え方)。
// ★段の名前を並べて比べない。2026-09-13に「最小(NONE)」を足したとき、踏んだ瞬間の
//   大きな光を外す条件が `!=='OFF'` のままだったため、**いちばん軽いはずの「最小」で
//   「少なめ」より重い光(900ms・粒2.1倍)が出ていた**。段を足すたびに条件を書き足す
//   書き方だと、また同じ取りこぼしが起きる。順位で比べればその心配がない。
// 例: rhythmMonsterEffectAtMost(level,'OFF') は OFF と NONE で true
const rhythmMonsterEffectRank = (level)=>{
  const index=RHYTHM_MONSTER_EFFECT_LEVELS.indexOf(level);
  return index<0?RHYTHM_MONSTER_EFFECT_LEVELS.indexOf(DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect):index;
};
const rhythmMonsterEffectAtMost = (level,limit)=>rhythmMonsterEffectRank(level)>=RHYTHM_MONSTER_EFFECT_LEVELS.indexOf(limit);
// コンボ数の大きさ(2026-09-13・ユーザー依頼「コンボ数のサイズ設定もほしい」)。
// 置き場所ごとの基準の大きさ(真ん中52px / 端34px)へ、この割合を掛ける。
// コンボ数の濃さ(2026-09-13・ユーザー依頼「オプションにコンボ数表記の透過度の設定」)。
// 段ごとの濃さ(.62〜1)へこの割合を掛ける。0にはできない(消したいなら「コンボ数表示」を切る)。
const RHYTHM_COMBO_OPACITY_MIN = 30;
const RHYTHM_COMBO_OPACITY_MAX = 100;
const RHYTHM_COMBO_OPACITY_STEP = 10;
// ライフ表示の大きさ(2026-09-13・ユーザー依頼「ライフ表示が目立たないからもっと大きく
// 見やすくしてほしい（設定調整可能）」)。100%がそれまでの大きさで、既定はひと回り大きい150%。
// 太さ・ハート・数字にそのまま掛かる。横幅だけは台形の外の空きに収める都合で伸びを抑える。
const RHYTHM_LIFE_SIZE_MIN = 100;
const RHYTHM_LIFE_SIZE_MAX = 200;
const RHYTHM_LIFE_SIZE_STEP = 10;
// 判定ラインの高さ(2026-09-13・ユーザー依頼「タップする判定ラインの位置を
// オプションでいじれるようにしたい / 下過ぎて使いづらいという声があり」)。
// プレイエリアの**下から何%**か。既定の12はこれまでと同じ位置で、
// 大きくするほど上へ上がる(指が画面の下へ届かない端末向け)。
// ★上限は32%で止める。これを越えると判定ラインがエリアの上半分へ入り、
//   「まだ形が決まっていない」と見なす見張り(rhythmTravelLooksReady)とぶつかる。
// 2026-10-14 社長「空中ラインと地上ラインの調整範囲もっと広げないと意味ない」→ 8〜32 から 4〜50 へ。上は50まで(判定ラインは画面の上半分より下に置く作り。
// rhythmTravelLooksReady が線の中心を高さの45%より下と見ている)。古い版で開いても、範囲の端(32)に丸めて読むだけで壊れない
const RHYTHM_JUDGMENT_LINE_HEIGHT_MIN = 4;
const RHYTHM_JUDGMENT_LINE_HEIGHT_MAX = 50;
const RHYTHM_JUDGMENT_LINE_HEIGHT_STEP = 2;
const RHYTHM_COMBO_SIZE_MIN = 70;
const RHYTHM_COMBO_SIZE_MAX = 150;
const RHYTHM_COMBO_SIZE_STEP = 10;
const RHYTHM_LANE_GLOW_LABELS = Object.freeze([['NORMAL','標準'],['LOW','控えめ'],['NONE','なし']]);
// 横向きの道の幅(2026-09-27)。値の倍率は RHYTHM_ROAD_WIDTHS(data/rhythm-mode.js)
const RHYTHM_ROAD_WIDTH_LABELS = Object.freeze([['WIDE','広い'],['STANDARD','ふつう'],['NARROW','細い']]);
// 道の奥行き(2026-10-27 社長の選択「案A」: 案3のカメラを寝かせる形をオプションで選べるように)。「深い」は道が奥へ長く伸び、遠くのノーツほど小さく、手前で速く近づく
const RHYTHM_ROAD_DEPTH_LABELS = Object.freeze([['NORMAL','いまの'],['DEEP','深い']]);
// 空中ノーツの上がり方(2026-11-23 台帳 r1119-138)。skyRise(NOW/OLD)は #7358 で入れた最初の形。画面からは外したが、保存値の意味は変えずに読み直すだけ(保存の決まり)
const RHYTHM_SKY_RISE_MODES = Object.freeze(['NOW','OLD']);
// 空中ノーツの上がり方のタイプ(2026-11-23 台帳 r1119-146・社長「ABC。デフォルト(A)を1個前のやつにしてBをもともとのやつ、Cが今作ったやつ」)。
//   A は 11/22 の式(既定)、B はいちばん最初の式。式は data/rhythm-mode.js の RHYTHM_SKY_RISE_MODE。
//   C(#7303 の案B 1/4)は社長「Cは違和感ありまくりで欠陥レベル」で外した。保存値が C の人も A で読む
const RHYTHM_SKY_RISE_TYPE_LABELS = Object.freeze([['A','タイプA'],['B','タイプB']]);
const RHYTHM_SKY_RISE_TYPES = Object.freeze(RHYTHM_SKY_RISE_TYPE_LABELS.map(([id])=>id));
// 選んでいるタイプの見え方(オプションの説明文に出す)
// 空中スライドの色の分け方(2026-11-23 台帳 r1119-149 追記3)。HEIGHT=空中・地上で色分け(既定・新しい見た目)/ HAND=左右の手で色分け(前の見た目)
const RHYTHM_SKY_SLIDE_COLOR_LABELS = Object.freeze([['HEIGHT','空中・地上で色分け'],['HAND','左右の手で色分け']]);
const RHYTHM_SKY_SLIDE_COLORS = Object.freeze(RHYTHM_SKY_SLIDE_COLOR_LABELS.map(([id])=>id));
const RHYTHM_SKY_SLIDE_COLOR_NOTES = Object.freeze({HEIGHT:'空中を通る所は桃、地上を通る所は青になります。',HAND:'左手で取る帯は青、右手で取る帯は桃になります（前の見た目）。'});
const RHYTHM_SKY_RISE_TYPE_NOTES = Object.freeze({A:'道の奥から出て、手前へ来るにつれてだんだん空の高さへ上がります。',B:'少し遅れて、画面の上から空の高さで出てきます。'});
// ★既定は LIGHT(標準)。重い順に 最大 / 多め / 標準 / 最小 の4段。
//   2026-09-13・ユーザー指示「段を増やして更に標準をもっと軽くする」。
//   名前は重さの順に読めるようにそろえてある(既定が「標準」なのは前の指示のまま)。
const RHYTHM_EFFECT_LABELS = Object.freeze([['NORMAL','最大'],['LOW','多め'],['LIGHT','標準'],['MINIMAL','最小']]);
// 押したときの光(2026-10-15・社長「演出量を最小にしても、フリックとかのタップ時の光は出る設定がほしい」)。
// AUTO   … 演出量に合わせる。演出量「最小」では光だけ出す(2026-11-02)。軽量モードでは出さない
// ALWAYS … 軽量モードでも、判定ラインで弾ける光だけは出す(ほかの演出は止めたまま)
const RHYTHM_TAP_LIGHT_MODES = Object.freeze(['AUTO','ALWAYS']);
const RHYTHM_TAP_LIGHT_LABELS = Object.freeze([['AUTO','おまかせ'],['ALWAYS','いつも出す']]);
// 「最小」・軽量モードのせいで止まっている光を、この設定で出すときだけ真(ふだんの段では、もともと光が出ているので偽)
// 2026-11-02 社長「演出量を最小にしてフリックやノーツを押したときの光だけ出すようにしたい」→ 演出量「最小」は、押したときの光をいつも出す
//   (「押したときの光」がおまかせでも)。軽量モードは今までどおり「いつも出す」を選んだときだけ。設定 fx の「弾ける光」を「なし」にすれば止められる
const rhythmTapLightOnly = settings => !!settings&&((settings.effectAmount==='MINIMAL'&&settings.lightweightMode!==true)
  ||(settings.tapLight==='ALWAYS'&&(settings.lightweightMode===true||settings.effectAmount==='MINIMAL')));
// 演奏中に1秒あたり何回描くか(2026-09-24・ユーザーと相談して決めた)。
// POWER_SAVE … 120Hz以上の画面では1回おきに描き、毎秒60回ほどに抑える。発熱と電池を抑える。
//   90Hzの画面は抑えない(60へ落とすと 11ms/22ms が交互に並び、かえってガタついて見える)。
// DEVICE     … 画面の速さに合わせてそのまま描く(これまでの動き)。
// ★判定は指が触れた時刻と曲の時刻で決めているので、どちらでも判定の正確さは変わらない
const RHYTHM_FRAME_RATE_MODES = Object.freeze(['POWER_SAVE','DEVICE']);
const RHYTHM_FRAME_RATE_LABELS = Object.freeze([['POWER_SAVE','省電力'],['DEVICE','端末に合わせる']]);
// 画質(2026-09-26・ユーザー指示「画質の設定を入れて」)。演奏中に canvas で描くもの
// (ノーツ・マスモンの顔・判定文字の光・ライブ背景の光)を、どこまで細かく描くか。
// iPhone は画面の画素がとても細かい(3倍)ので、少し下げても見分けにくく、端末の負担と発熱が減る。
// 既定は「高」(これまでの細かさ)。判定・スコア・叩く位置には一切関わらない。
const RHYTHM_RENDER_QUALITY_MODES = Object.freeze(['AUTO','HIGH','STANDARD','SAVE']);
const RHYTHM_RENDER_QUALITY_LABELS = Object.freeze([['AUTO','自動'],['HIGH','高'],['STANDARD','標準'],['SAVE','省電力']]);
// 「自動」(2026-09-26・ユーザー指示「画質の自動を入れて」)。演奏中に、描くのが間に合わなかったフレームが
// 3秒のうち8%を超えたら一段下げる(高→標準→省電力)。下げた段は、アプリを開いているあいだ次の曲にも引き継ぐ
// (保存はしない。開き直すと「高」から)。上げ直しはしない(上げ下げを繰り返すと、そのたびに描き直しで詰まるため)。
// 描画方式(2026-09-26・ユーザー指示「設定で選べるようにしてほしい」)。
// 名前は一度「ふつう/軽い」にしたが、「表現としていまいち / 専門用語使っていいから説明で補完しよう」(同日)で
// ボタンは「Canvas/WebGL」にし、何で描くのかは説明に書く。保存する値(STANDARD/LIGHT)は変えない(選んだ人の設定をそのまま引き継ぐ)。
// LIGHT＝ノーツと叩いたときの光を WebGL で描く(GPU にまとめて任せる)。見た目は Canvas と同じ。
// 既定は Canvas(これまでの描き方)。WebGL が使えない端末・途中で使えなくなったときは、自動で「ふつう」の描き方に戻す。
// デバッグ画面の「ノーツの描き方(検証用)」を選んでいるときは、そちらが優先される(rhythmWebglNotesActive)。
// 「自動」(2026-09-26・ユーザー指示「WebGLをデフォルトにしたい」)。端末にちゃんとした GPU があれば WebGL、
// 無ければ(ブラウザが CPU で WebGL を肩代わりしている端末など)Canvas で描く。見極めは rhythmWebglGpuUsable。
// ★既定は「自動」。すでに保存した STANDARD(Canvas)・LIGHT(WebGL)は意味を変えずにそのまま使う(移行はしない)。
const RHYTHM_NOTE_DRAW_MODES = Object.freeze(['AUTO','STANDARD','LIGHT']);
const RHYTHM_NOTE_DRAW_LABELS = Object.freeze([['AUTO','自動'],['STANDARD','Canvas'],['LIGHT','WebGL']]);
const RHYTHM_RENDER_QUALITY_STEPS = Object.freeze(['HIGH','STANDARD','SAVE']);
const RHYTHM_AUTO_QUALITY_WINDOW_MS = 3000;
// 3秒の枠で判断するのに要るフレーム数。とても遅い端末(1秒に2フレームほど)でも判断できるよう、少なめにしてある(2026-09-27・10→5)
const RHYTHM_AUTO_QUALITY_MIN_FRAMES = 5;
const RHYTHM_AUTO_QUALITY_SLOW_RATIO = .08;
// 「自動」のとき、いま使う段。それ以外はそのまま
const rhythmEffectiveRenderQuality = (quality, autoLevel) => (quality==='AUTO' ? (RHYTHM_RENDER_QUALITY_STEPS.includes(autoLevel) ? autoLevel : 'HIGH') : quality);
// 画素密度の上限。highCap は「高」のときの上限(描くものごとに違う)。標準は1.5倍まで、省電力は1倍
const rhythmRenderQualityCap = (quality, highCap) => (quality==='SAVE' ? 1 : quality==='STANDARD' ? Math.min(highCap, 1.5) : highCap);
// 演奏中の背景の演出(2026-09-24・ユーザー指示「全体的に地味だから設定ありきで派手な感じにしたい」)。
// VIVID  … 曲のジャケットをぼかして敷き、ノーツのタイミングで背景が光り、光の粒とサーチライトが動く
// CALM   … ジャケットとノーツのタイミングの光だけ(動き続けるものは出さない)
// SIMPLE … これまでの見た目のまま(何も足さない)
// ★軽量モードのときは、ここの値に関わらず SIMPLE として扱う(rhythmStageLevel)
// LIVE   … 派手に加えて、拍に合わせて光るサーチライト・レーザー・観客のペンライト(2026-09-27)。GPU で背景を描ける端末だけ。無ければ派手と同じ
const RHYTHM_STAGE_EFFECTS = Object.freeze(['LIVE','VIVID','CALM','SIMPLE']);
// 見た目の「おまかせ」(2026-09-27・ユーザー指示「UIUXの改良 全部やって」)。押すと見た目の設定だけをまとめて切り替える
// (音・判定・操作・画質・描画方式には触らない)。いまの設定がどれかにぴったり当てはまるときは、そのボタンを光らせる。
// image … その見た目で演奏しているところの見本(同じ曲・同じ場面を撮って、幅240の JPEG に縮めたもの。オプションを開いたときだけ読む)
const RHYTHM_LOOK_PRESETS = Object.freeze([
  {id:'LIGHT',label:'軽さ優先',image:'images/rhythm-look/look-light-v2.jpg',values:{effectAmount:'MINIMAL',stageEffect:'SIMPLE',roadFx:false,judgmentFx:false,noteMotionFx:false,comboMilestoneFx:false,noteBloom:false,climaxFx:false}},
  {id:'STANDARD',label:'標準',image:'images/rhythm-look/look-standard-v2.jpg',values:{effectAmount:'LIGHT',stageEffect:'SIMPLE',roadFx:false,judgmentFx:false,noteMotionFx:false,comboMilestoneFx:false,noteBloom:false,climaxFx:false}},
  {id:'VIVID',label:'華やか',image:'images/rhythm-look/look-vivid-v2.jpg',values:{effectAmount:'LOW',stageEffect:'VIVID',roadFx:true,judgmentFx:true,noteMotionFx:true,comboMilestoneFx:true,noteBloom:false,climaxFx:true}},
  {id:'FULL',label:'全部のせ',image:'images/rhythm-look/look-full-v2.jpg',values:{effectAmount:'NORMAL',stageEffect:'LIVE',roadFx:true,judgmentFx:true,noteMotionFx:true,comboMilestoneFx:true,noteBloom:true,climaxFx:true}},
]);
// 演出の自動調整(設定「重いときは演出を自動で控えめに」・2026-09-27)で下げる順番。重いものから。
// 段 n では 1〜n 番目を当てる(当てるものが無い段は飛ばす)。演奏中の見た目だけを変え、保存してある設定は変えない
const RHYTHM_AUTO_EFFECT_STEPS = Object.freeze([
  // 演出を1つずつ選ぶ設定(fx・2026-11-01)で「出す」「多い」「強」「大」などにした項目を、まず「おまかせ」へ戻す(「出さない」「なし」はそのまま)
  s=>{const up=['ON','MANY','STRONG','L','DARK'],fx=s.fx||{};const keys=Object.keys(fx).filter(key=>up.includes(fx[key]));
    return keys.length?{fx:{...fx,...Object.fromEntries(keys.map(key=>[key,'AUTO']))}}:null;},
  s=>s.noteBloom?{noteBloom:false}:null,
  s=>s.stageEffect==='LIVE'?{stageEffect:'VIVID'}:null,
  s=>s.roadFx||s.noteMotionFx||s.climaxFx?{roadFx:false,noteMotionFx:false,climaxFx:false}:null,
  s=>s.judgmentFx||s.comboMilestoneFx?{judgmentFx:false,comboMilestoneFx:false}:null,
  s=>s.stageEffect==='VIVID'?{stageEffect:'CALM'}:null,
  s=>s.stageEffect==='CALM'?{stageEffect:'SIMPLE'}:null,
  // 設定「押したときの光」の「いつも出す」(2026-10-15)。ノーツの canvas へ描く既定の描き方では、測って軽かったので下げない
  // (実際の演奏・CPU 4倍遅くした状態の30秒で、演出量「最小」のまま光を足しても 33ms をこえたコマは 25→21 本で増えなかった)。
  // 画面の要素で光らせる描き方(デバッグの設定で選んだとき)だけは、レイアウトと見た目の計算が 1.2秒→4.1秒、33ms をこえたコマが 23→65 本に増えたので、ここで止める
  s=>s.tapLight==='ALWAYS'&&typeof rhythmCanvasHitsActive==='function'&&!rhythmCanvasHitsActive()?{tapLight:'AUTO'}:null,
]);
const rhythmCapEffects = (settings,level) => {let out=settings;for(let i=0;i<Math.min(Number(level)||0,RHYTHM_AUTO_EFFECT_STEPS.length);i++){const patch=RHYTHM_AUTO_EFFECT_STEPS[i](out);if(patch)out={...out,...patch};}return out;};
// 段ごとの名前(デバッグの性能計測に「何を下げたか」を出すためだけに使う。並びは RHYTHM_AUTO_EFFECT_STEPS と同じ)
const RHYTHM_AUTO_EFFECT_STEP_LABELS = Object.freeze(['にじむ光','ライブ→派手','道の演出・ノーツの動き・盛り上がりの光','判定の演出・コンボの節目','派手→控えめ','控えめ→シンプル','押したときの光(画面の要素で描くとき)']);
// 次に下げる段(当てるものがある段)。もう下げるものが無ければ null
const rhythmNextEffectCap = (settings,level) => {const now=rhythmCapEffects(settings,level);for(let i=Math.max(0,Number(level)||0);i<RHYTHM_AUTO_EFFECT_STEPS.length;i++){if(RHYTHM_AUTO_EFFECT_STEPS[i](now))return i+1;}return null;};
// 対戦の演出の段階。見た目のおまかせの id と、自分の設定のまま(OWN)
const RHYTHM_MULTI_LOOK_LEVELS = Object.freeze(['LIGHT', 'STANDARD', 'VIVID', 'OWN']);
const rhythmLookPresetOf = settings => (RHYTHM_LOOK_PRESETS.find(preset=>Object.entries(preset.values).every(([key,value])=>settings&&settings[key]===value))||{id:''}).id;
// ノーツの色の組(B5・2026-11-07)。並びは画面のボタンの順。id は data/rhythm-mode.js の RHYTHM_NOTE_PALETTES と同じ
const RHYTHM_NOTE_PALETTE_CHOICES = Object.freeze([['STANDARD','標準'],['PASTEL','パステル'],['NEON','ネオン'],['CLEAR','見分けやすい']]);
// ノーツの形(2026-11-07 社長「ノーツの形も何種類か作って選べるようにしたい」)。id は data/rhythm-mode.js の RHYTHM_NOTE_SHAPE_IDS と同じ
const RHYTHM_NOTE_SHAPE_CHOICES = Object.freeze([['STANDARD','標準'],['ROUND','まる'],['DIAMOND','ひし形'],['CHEVRON','Vの字'],['HOLLOW','中抜き'],['PIXEL','ドット'],['GEM','宝石'],['PAW','肉球']]);
// 描画方式は道とノーツの見せ方。背景の絵・演出量や描画エンジンの設定とは別に選べる。
const RHYTHM_LANE_STYLE_CHOICES = Object.freeze([
  ['ECLIPSE','月蝕'],['ECLIPSE_STILL','月蝕（固定）'],['CLASSIC','クラシック'],
]);
// 「描画方式」の下に添える一言。SINGULARITY を選べる端末だけに出す(演奏と鑑賞の両方のオプションが読む)。
// ★「月蝕（固定）」と「視点演出」は、SINGULARITY を公開したあとも選べるままにし、HELL までの難易度に効かせる
//   (2026-12-23 社長「やっぱシンギュラリティ出ても傾きと固定の設定は残しとこう」「もうシンギュラリティがべつものになってるから」)。
//   SINGULARITY の中だけは専用の視点が優先(30-rhythm-play.jsx の singular)。保存してある値は書き換えない
const rhythmSingularityOptionNote = () => typeof rhythmSingularityOpen==='function'&&rhythmSingularityOpen()?'SINGULARITY では専用の見た目と動きになります':'';
// 本オープン記念だけは公開の印が立つまで表示しない。ほかの設定を保存しても記念ステージの選択は残す。
const RHYTHM_STAGE_THEME_CHOICES = Object.freeze([
  ['NONE','おまかせ'],['MOONLIGHT','月夜の聖堂'],['STARS','星渡りの夜'],['GRAND_OPEN','本オープン記念'],
]);
const rhythmStageThemeActive = (settings) => settings?.stageTheme === 'GRAND_OPEN'
  && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmGrandOpen === true;
const rhythmStageChoices = () => RHYTHM_STAGE_THEME_CHOICES.filter(([id])=>id!=='GRAND_OPEN'||rhythmStageThemeActive({stageTheme:id}));
const rhythmMoonBackdrop = settings => !rhythmStageThemeActive(settings) &&
  (settings?.stageTheme==='MOONLIGHT'||(settings?.stageTheme!=='STARS'&&rhythmEclipseOn(settings)));
const RHYTHM_STAGE_EFFECT_LABELS = Object.freeze([['LIVE','ライブ'],['VIVID','派手'],['CALM','控えめ'],['SIMPLE','シンプル']]);
// ===== 他の音ゲーから取り入れた表示(2026-09-24・ユーザー指示「他の音ゲーを学習して取り入れるとこを取り入れて / 設定でいじれるように」) =====
// レーンカバー(beatmania IIDX・SOUND VOLTEX の SUDDEN)。レーンの奥を何%隠すか。0で出さない
const RHYTHM_LANE_COVER_MIN = 0, RHYTHM_LANE_COVER_MAX = 60, RHYTHM_LANE_COVER_STEP = 5;
// ずれの見せ方(osu!・Arcaea)。STANDARD=FAST/SLOWだけ / MS=ずれの数字も / METER=数字とずれメーター
const RHYTHM_TIMING_DISPLAYS = Object.freeze(['STANDARD','MS','METER']);
const RHYTHM_TIMING_DISPLAY_LABELS = Object.freeze([['STANDARD','FAST/SLOW'],['MS','数字も'],['METER','メーターも']]);
// ===== バンドリ！アワーノーツから取り入れた遊び方(2026-09-24・ユーザー指示「アワーノーツの機能等を見習って学習して実装して」) =====
// ・アシストモード … フリックはタップだけで取れる(終点フリックも離すだけでよい)。BAD・MISSでコンボが切れそうなとき、
//   「コンボガード」が代わりに受け止める(最大3回ぶん。うまく取れているほど減り、崩れているほど早くたまる)。
//   代わりにスコアは8割になり、FULL COMBO等の称号は付かず、自己ベスト・ランキング・ビートPには残らない
//   (アワーノーツも「スコアが下がり、FULL COMBO/ALL PERFECTが付かない」。記録を残さないのはCLAUDE.md ⑦の決めごと)。
// ・ミラー譜面 … 譜面を左右反対にして遊ぶ。判定・スコア・記録はふだんどおり。
const RHYTHM_ASSIST_SCORE_RATE = 0.8;
const RHYTHM_ASSIST_GUARD_MAX = 3;
// ガードが1つたまるまでに要る「コンボをつないだ判定」の数。最近ガードを使った(崩れている)ほど少なくて済む
const RHYTHM_ASSIST_GUARD_RECHARGE = 20, RHYTHM_ASSIST_GUARD_RECHARGE_STRUGGLING = 8;
// 左右反対の譜面を作る。位置は「左はしの半レーン+幅」(TAP・HOLD・FLICK)と「レーンの中心」(SLIDE)の2通り。
// ★元の譜面は書き換えない(新しいオブジェクトを返す)。レベル・ノーツ数・長さはそのまま
const rhythmMirrorNote = note => {
  if(!note||typeof note!=='object')return note;
  // 道のサブレーン数と右はしのレーン番号(2026-09-26 に6レーン=12サブレーンへ)。道の数え方は rhythm-mode.js が正本。
  // ★ここ(呼ばれたとき)で読む。設定の検査は、このファイルの設定まわりだけを切り出して動かすため
  const RHYTHM_MIRROR_SUB_LANES=RHYTHM_SUB_LANE_COUNT,RHYTHM_MIRROR_LAST_LANE=RHYTHM_LANE_COUNT-1;
  const next={...note};
  const width=Number(note.subLaneWidth);
  const w=Number.isFinite(width)&&width>0?width:2;
  if(Number.isFinite(Number(note.lane)))next.lane=RHYTHM_MIRROR_LAST_LANE-Number(note.lane);
  if(Number.isFinite(Number(note.endLane)))next.endLane=RHYTHM_MIRROR_LAST_LANE-Number(note.endLane);
  if(Number.isFinite(Number(note.subLane)))next.subLane=RHYTHM_MIRROR_SUB_LANES-Number(note.subLane)-w;
  if(Array.isArray(note.slidePoints))next.slidePoints=note.slidePoints.map(point=>point&&Number.isFinite(Number(point.lane))?{...point,lane:RHYTHM_MIRROR_LAST_LANE-Number(point.lane)}:point);
  // 横フリックの向きも左右を入れ替える(2026-09-26)
  if(note.flickDir==='left')next.flickDir='right';else if(note.flickDir==='right')next.flickDir='left';
  // 空中のスライドの手の色(左=水色・右=ピンク)も左右を入れ替える(2026-10-10)。hand を書いたノーツ(空中ノーツの譜面)だけに効く
  if(note.hand==='L')next.hand='R';else if(note.hand==='R')next.hand='L';
  if(Array.isArray(note.holdPoints))next.holdPoints=note.holdPoints.map(point=>{
    if(!point||typeof point!=='object')return point;
    const pw=Number(point.subLaneWidth),pointWidth=Number.isFinite(pw)&&pw>0?pw:w;
    const ps=Number(point.subLane),pointSub=Number.isFinite(ps)?ps:Number(note.subLane)||0;
    return {...point,subLane:RHYTHM_MIRROR_SUB_LANES-pointSub-pointWidth};
  });
  return next;
};
// アシストモードの譜面。フリックはタップに、終点フリックはただ離すだけに変える(譜面の数と時刻は変えない)
const rhythmAssistNote = note => {
  if(!note||typeof note!=='object')return note;
  if(note.type==='FLICK')return {...note,type:'TAP',_rhythmAssistFlick:true};
  if(note.endFlick)return {...note,endFlick:false};
  return note;
};
const rhythmTransformChart = (chart,{mirror=false,assist=false}={}) => {
  if(!chart||!Array.isArray(chart.notes)||(!mirror&&!assist))return chart;
  return {...chart,notes:chart.notes.map(note=>{let next=note;if(assist)next=rhythmAssistNote(next);if(mirror)next=rhythmMirrorNote(next);return next;})};
};
// 曲をいくつかの区間に分けて、区間ごとの出来を数える(アワーノーツのライブログ)。log は [ノーツの時刻, 判定] の並び。
// 返すのは区間ごとの {fromMs,toMs,total,good,bad,miss,rate}。rate は MARVELOUS・EXCELLENT の割合(0〜1)
const RHYTHM_LIVE_LOG_SECTIONS = 8;
// 演奏終了時は判定済みのノーツを直接数える。先に倒れた回の候補には downMs までの判定を使う。
const rhythmLiveLogSections = (log,endMs,count=RHYTHM_LIVE_LOG_SECTIONS,fromNotes=false,downMs=null) => {
  const total=Math.max(1,Number(endMs)||0),n=Math.max(1,Math.floor(count));
  const sections=Array.from({length:n},(_,i)=>({fromMs:Math.round(total*i/n),toMs:Math.round(total*(i+1)/n),total:0,good:0,bad:0,miss:0,rate:null}));
  (Array.isArray(log)?log:[]).forEach(entry=>{
    if(fromNotes ? !entry?._rhythmFinalJudgment : !Array.isArray(entry))return;
    const t=fromNotes?(Number(entry.timeMs)||0):Number(entry[0]);
    if(!Number.isFinite(t)||(downMs!=null&&t>downMs))return;
    const judgment=fromNotes?entry._rhythmFinalJudgment:String(entry[1]||'');
    const section=sections[Math.max(0,Math.min(n-1,Math.floor(t/total*n)))];
    section.total++;
    if(judgment==='MARVELOUS'||judgment==='EXCELLENT')section.good++;
    else if(judgment==='BAD')section.bad++;
    else if(judgment==='MISS')section.miss++;
  });
  sections.forEach(section=>{section.rate=section.total>0?section.good/section.total:null;});
  return sections;
};
// リザルトの「1番崩れた区間」を選ぶ(2026-12-10 社長・台帳 r1210-057)。
// ・BAD・MISS の回数がいちばん多い区間を選び、その回数を出す(同じ数なら早い区間)
// ・DOWNしたまま終えた回(downMs あり)は、DOWNした判定までだけを候補にする。DOWN後に流れたノーツは練習のヒントに入れない。
//   棒(rhythmLiveLogSections)は全曲のまま。根性で生き返った回は downMs が null で、全部が候補
// ・DOWNを含む区間を選んだときは、区間の終わりをDOWNの時刻で切る
// 返すのは {downMs,early,worst:{index,fromMs,toMs,count}|null}。early は1つ目の区間の中でDOWNしたとき
const rhythmLiveLogPick = (log,endMs,downMs=null,count=RHYTHM_LIVE_LOG_SECTIONS,fromNotes=false) => {
  const down=downMs==null||!Number.isFinite(Number(downMs))?null:Number(downMs);
  const sections=rhythmLiveLogSections(log,endMs,count,fromNotes,down);
  let worst=null;
  sections.forEach((section,index)=>{const n=section.bad+section.miss;if(n>0&&(!worst||n>worst.count))worst={index,fromMs:section.fromMs,toMs:down!=null&&down<section.toMs?Math.max(section.fromMs,down):section.toMs,count:n};});
  const first=sections[0];
  return {downMs:down,early:down!=null&&!!first&&down<first.toMs,worst};
};
// ===== ラッキーラッシュ(2026-09-25・ユーザー指示。バンドリ！アワーノーツの「LUCK撃奏」を見習ったもの) =====
// うまく叩くとラッキーゲージがたまり、満タンで抽選する。当たりで「LUCKY RUSH!!」になり、
// しばらくのあいだゲージが2倍の速さでたまり、次の抽選も当たりやすくなる。抽選のたびにラッキーptが入る。
// ★スコア・判定・ランキングには一切入れない(アワーノーツはスコアも上がるが、ここではランキングを守るため入れない)。
//   おまけは曲の終わりのビートPだけで、上限10P(ふだんの1プレイの5%ほど)。イベントを開いていない期間は1/5
const RHYTHM_LUCK_GAUGE_MAX = 100;
const RHYTHM_LUCK_GAIN = Object.freeze({ MARVELOUS:4, EXCELLENT:3, GREAT:2, GOOD:1, BAD:0, MISS:0 });
const RHYTHM_LUCK_WIN_RATE = 0.3, RHYTHM_LUCK_WIN_RATE_RUSH = 0.6;
const RHYTHM_LUCK_RUSH_MS = 8000, RHYTHM_LUCK_RUSH_EXTEND_MS = 6000;
const RHYTHM_LUCK_POINTS = Object.freeze({ win:10, winRush:8, lose:2, loseRush:3 });
const RHYTHM_LUCK_BONUS_MAX = 10;
// 抽選1回ぶん。roll は 0〜1 の乱数(検査で決まった値を渡せるよう、外から受け取る)
const rhythmLuckDraw = (rushActive,roll) => {
  const r=Number.isFinite(Number(roll))?Number(roll):0.99;
  const win=r<(rushActive?RHYTHM_LUCK_WIN_RATE_RUSH:RHYTHM_LUCK_WIN_RATE);
  return { win, points:win?(rushActive?RHYTHM_LUCK_POINTS.winRush:RHYTHM_LUCK_POINTS.win):(rushActive?RHYTHM_LUCK_POINTS.loseRush:RHYTHM_LUCK_POINTS.lose),
    rushMs:win?(rushActive?RHYTHM_LUCK_RUSH_EXTEND_MS:RHYTHM_LUCK_RUSH_MS):0 };
};
// ラッキーptから曲の終わりのおまけビートPを出す。offEvent(イベントを開いていない)ときは1/5
const rhythmLuckBonusPoints = (points,offEvent) => {
  const base=Math.min(RHYTHM_LUCK_BONUS_MAX,Math.floor(Math.max(0,Number(points)||0)/10));
  return offEvent?Math.floor(base/5):base;
};
const rhythmStageLevel = settings => settings&&settings.lightweightMode?'SIMPLE'
  :(RHYTHM_STAGE_EFFECTS.includes(settings&&settings.stageEffect)?settings.stageEffect:'SIMPLE');
const RHYTHM_SIDE_MONSTER_OPACITY_LABELS = Object.freeze([['NORMAL','はっきり'],['SOFT','ふつう'],['FAINT','うっすら'],['OFF','出さない']]);
const RHYTHM_SIDE_MONSTER_MOTION_LABELS = Object.freeze([['NORMAL','跳ねる'],['SMALL','小さく跳ねる'],['NONE','動かない']]);
// ★AUTO(おすすめ)は「台形の外でいちばん広く空いているところ」(2026-09-13・ユーザー提案
//   「コンボ数横画面の場合はこの位置が1番良いと思うんだけどどう？ / もう1枠増やして
//    デフォルトもここにしたらどう？」)。実際の画面のスクリーンショットで示された場所。
//   縦は台形の右外・マスモン上段の上、横は台形の右外でマスモンより内側。
//   どちらもノーツの上に重ならないので、既定をここにした。
//   HUD(右上)は「ライフのすぐ下・画面の端」として残す(横ではAUTOより外側になる)。
const RHYTHM_COMBO_POSITION_LABELS = Object.freeze([['AUTO','おすすめ'],['LEFT','左'],['CENTER','中央'],['RIGHT','右'],['HUD','右上']]);
const RHYTHM_COMBO_POSITIONS = Object.freeze(RHYTHM_COMBO_POSITION_LABELS.map(([id])=>id));
const RHYTHM_LANE_GLOW_LEVELS = Object.freeze(['NORMAL','LOW','NONE']);
const RHYTHM_ROAD_WIDTH_LEVELS = Object.freeze(['WIDE','STANDARD','NARROW']);
const RHYTHM_ROAD_DEPTH_LEVELS = Object.freeze(['NORMAL','DEEP']);
const RHYTHM_JUDGMENT_IDS = Object.freeze(['MARVELOUS','EXCELLENT','GREAT','GOOD','BAD','MISS']);
// ランク(G〜M)の表示色。
// このゲームは間合い適性(DIST_APTITUDE_COLOR)でも同じ G〜M の記号を使っていて、
// そこでは「Mは紫、S系は黄、Aは赤、Bはピンク、Cは緑、Dは青緑…」と決まっている。
// モンビーだけ別の配色にしていたため、同じ「A」でも画面によって色が違っていた
// (2026-09-13・ユーザー指示「モンビーのランクもこのゲームの距離適性別色にあわせて」)。
// 色はそちらに合わせる。SSとSだけは、並んだときに見分けられるよう黄の濃さを変える。
// 対応がずれていないかは tools/mode/rhythm-rank-color-check.js が見張る。
const RHYTHM_RANK_COLORS = Object.freeze({
  G:'text-slate-400', F:'text-purple-300', E:'text-cyan-300', D:'text-teal-300',
  C:'text-green-300', B:'text-pink-300', A:'text-red-400', S:'text-yellow-400',
  SS:'text-yellow-200', M:'text-fuchsia-300',
  // MF は HELL の満点でだけ届く最上位(2026-10-12)。間合い適性には無い記号なので、ほかのランクと重ならない橙にする
  MF:'text-orange-300',
});
const DEFAULT_RHYTHM_SETTINGS = Object.freeze({
  bgmVolume:100, noteSpeed:6, noteSize:100, noteStartPosition:0, displayTimingOffsetMs:0, judgmentTimingOffsetMs:0,
  fastSlowDisplay:true, judgmentTextDisplay:true, judgmentTextPosition:50, comboDisplay:true, comboPosition:'AUTO', comboSize:100, comboOpacity:100, lifeDisplaySize:150, holdSlideOpacity:80, laneGlow:'NORMAL',
  monsterNoteEffect:'LIGHT',
  judgmentLineHeight:20,
  noteSeVolume:70, noteSeEnabled:true, vibrationEnabled:false, effectAmount:'LIGHT', lightweightMode:false,
  // 演出を1つずつ選ぶ設定(2026-11-01)。おまかせ以外を選んだ項目だけ入る
  fx:Object.freeze({}),
  // ノーツの色の組と記念ステージ(2026-11-07 本オープンの目玉 B5・社長「4つとも入れる」)。新しい項目なので、保存値に無い人はいまの見た目で補う。
  //   notePalette … RHYTHM_NOTE_PALETTES(data/rhythm-mode.js)の id / stageTheme … RHYTHM_STAGE_THEME_CHOICES の id。既定は NONE
  // 視点演出は道の傾きと別に選ぶ。従来の保存値では演奏・鑑賞のどちらも切。
  eclipseView:false,
  notePalette:'STANDARD', laneStyle:typeof RHYTHM_INITIAL_LANE_STYLE==='undefined'?'ECLIPSE':RHYTHM_INITIAL_LANE_STYLE, stageTheme:'NONE',
  // ノーツの形(2026-11-07)。新しい項目なので、保存値に無い人はいまの形(STANDARD)で補う
  noteShape:'STANDARD',
  // みんなで対戦のライブでは、演出を「軽さ優先」にそろえる(2026-10-03・ユーザー指示「マルチは演出量をデフォで下げたほうがいい」)。
  // ふだんの見た目の設定は書き換えない。対戦のあいだだけ上から重ねる
  multiLightLook:true,
  // 対戦の演出の段階(2026-10-03・ユーザー指示「マルチでの演出量を完全に軽くじゃないやつも切り替えられるようにして」)。
  // LIGHT/STANDARD/VIVID は見た目のおまかせ(RHYTHM_LOOK_PRESETS)を対戦のあいだだけ重ねる。OWN は自分の設定のまま。
  // 新しい項目なので、保存値に無い人は multiLightLook から決める(ON→LIGHT・OFF→OWN。これまでの見え方のまま)
  multiLook:'LIGHT',
  // 対戦の演奏中に、ほかの人の順位・スコア・コンボの札を出すか(2026-11-11 社長「消せる・はじめは入」)。新しい項目なので、保存値に無い人は ON で補われる
  multiLiveBoard:true,
  // 部屋(みんなで対戦・助手とのセッション)のメンバー札の上に出る吹き出しを出すか(2026-11-23 r1119-135)。切でもチャットの欄には残る。
  // 新しい項目なので、保存値に無い・壊れている人は ON(これまでの見え方)で補われる
  multiMemberBubble:true,
  // モードえらびの助手の見せ方(2026-10-04・ユーザー指示「助手コメントが助手に被ってる 位置を変えて、あとはオンオフもつけてほしい」)。
  // 立ち絵とコメントを別々に出し入れできる。新しい項目なので、保存値に無い人は ON(これまでの見え方)で補われる
  modeSelectArt:true, modeSelectComment:true,
  // タップ音の種類(2026-09-26)。新しい項目なので、保存値に無い人は「標準」(これまでの音)で補う
  noteSeType:'STANDARD',
  // 2026-09-27(ユーザー指示「タップ音を他の音ゲーを見習って / 設定で色々変えれるように」)。どれも新しい項目で、
  // 保存値に無い人は既定で補う。判定で音を変える=する、フリック音・ロングの終わりの音=タップ音量の100%、空打ちの音=鳴らす
  noteSeJudgeVary:true, noteSeFlickVolume:100, noteSeEndVolume:100, noteSeEmptyEnabled:true,
  // ホールド・スライドを押さえている間の音(はじめは「ウィーン」、同じ日に鈴の「シャラララ」を経て、見本の録画をまねた高い「シャラシャラ」になった。きらめく音へ作り替えた)の大きさ。タップ音量に対する%。0で鳴らさない(2026-09-28)
  noteSeHoldVolume:100,
  // ホールド・スライドの刻みを通るたびの音(「チリッ」)の大きさ(2026-10-17)。タップ音量に対する%。既定は0(鳴らさない。社長「ださいからなくしていいよ」→「設定でいじれるように」)。
  // 新しい項目なので、保存値に無い人は既定(0)で補う
  noteSeTickVolume:0,
  livePartnerVisible:true,
  // 両サイドのマスモン(2026-09-05)。既存の保存値には無いので、読み込み時は既定で補われる。
  sideMonsterOpacity:'NORMAL', sideMonsterMotion:'NORMAL', sideMonsterAbilityHighlight:true,
  // マスモンの能力が出たときのカットイン(2026-09-26)。新しい項目なので、保存値に無い人は既定(出す)で補う
  monsterCutIn:true,
  // 曲えらびで、選んでいる曲を鳴らすかどうか(2026-09-05)。
  // 既存の保存値には無いので、読み込み時に既定(ON)で補われる。既存のキーは変えない。
  songPreviewEnabled:true,
  // 演奏中は通知を出さない(2026-09-05・ユーザー相談)。
  // ブラウザから通知そのものは止められないので、全画面と画面ロック防止でできる範囲だけ行う。
  // 既定はOFF。勝手に全画面へ入ると「戻れない」と感じる人がいるため
  quietDuringPlay:false,
  // 描く回数(2026-09-24)。既存の保存値には無いので、読み込み時は既定で補われる。
  // ★既定は「端末に合わせる」(=これまでの動き)。一度は省電力を既定にしたが、
  //   「もしもとより操作性変わるならもとのやつをデフォルトに」(2026-09-24・ユーザー指示)で戻した
  frameRateMode:'DEVICE',
  renderQuality:'HIGH',
  // 描画方式(2026-09-26)。既存の保存値に無い人は、読み込み時に既定(自動)で補われる
  noteDrawMode:'AUTO',
  // にじむ光(2026-09-26)。WebGL で描いているときだけ効く。既存の保存値には無いので、読み込み時は既定(OFF)で補われる
  noteBloom:false,
  // 道の演出(2026-09-26・ユーザー指示「重くなると思うから設定で切り替えられる前提で」)。拍の線・道のふちの光・奥のもやと光。既定は OFF
  roadFx:false,
  // 判定の演出・ノーツの動き・コンボの節目の演出(2026-09-27・ユーザー指示「全部やって」。重くなりうるので設定で切り替え)。既定は OFF
  //   judgmentFx … GREAT 以上で判定の文字の後ろに光がはじけ、文字が大きく弾む
  //   noteMotionFx … フリックの矢印と SLIDE の帯に流れる光
  //   comboMilestoneFx … 100コンボごとに「100 COMBO!」の帯と光の輪
  judgmentFx:false, noteMotionFx:false, comboMilestoneFx:false,
  // 盛り上がりの光(2026-09-29・参考動画から。ユーザー指示「最初は OFF・オプションで出せる」)。
  // サビなど曲が盛り上がる区間(RHYTHM_SONG_CLIMAX)に入ると、道の両側に光の筋が流れる。既存の保存値には無いので、読み込み時は既定(OFF)で補われる
  climaxFx:false,
  // 判定の文字を叩いた場所にも小さく出す(2026-09-29・参考動画から)。いつもの真ん中の大きな判定はそのまま。既定は OFF
  judgmentAtTap:false,
  // ビートクエストの演奏で、叩くたびに敵(防ぐ番は味方)へ飛ぶ光の玉(2026-12-27 r1226-151)。見た目だけで、ダメージの数・成績は変わらない。既定は ON(今までどおり)
  questOrb:true,
  // 演奏中は左上の曲名とジャケットを薄くする(2026-09-27)。始まって4秒で薄くなり、ポーズ中は元に戻る。目線を道に集めるため。既定は ON
  hudSongFade:true,
  // 歌詞(2026-12-11 r1211-033 社長「歌詞も表示できるようにしたい」・演奏にも出す・既定は切)。歌詞のある曲だけ、判定ラインの下に今の行と次の行を出し、
  // 歌っている所まで1字ずつ色が進む。新しい項目なので、保存値に無い人は既定(切)で補う。鑑賞のオプションでは既定が入(normalizeRhythmViewOptions)
  lyricsDisplay:false,
  // ホールド・スライドを押せている指は、その指の道の光を出さず、帯を指の所からなぞるように光らせる(2026-11-02 社長・既定 ON)
  holdTrace:true,
  // 重いときは演出を自動で控えめにする(2026-09-27)。演奏中にカクつき続けたら、重い演出から一段ずつ下げる(保存値は変えない)。既定は ON
  autoEffectDown:true,
  // 押したときの光(2026-10-15)。新しい項目なので、保存値に無い人は「おまかせ」(これまでの見え方)で補う
  tapLight:'AUTO',
  // 背景の演出(2026-09-24)。既存の保存値には無いので、読み込み時は既定で補われる。
  // ★既定は「シンプル」(=これまでの見た目)。一度は派手を既定にしたが、実機で
  //   「タップ感度が悪くなってる気がする」と言われ、上と同じ指示で元へ戻した
  stageEffect:'SIMPLE',
  // 他の音ゲーから取り入れた表示(2026-09-24)。どれも既存の保存値には無いので、読み込み時は既定で補われる
  // 横向きの道の幅(2026-09-27)。既定は「広い」(=これまでの幅)。既存の保存値には無いので、読み込み時は既定で補われる
  roadWidth:'WIDE',
  // 道の奥行き(2026-10-27)。既定は「いまの」(=これまでの遠近)。新しい項目なので、保存値に無い人は既定で補われる
  // ★2026-10-27 社長「もとの見た目に直して」で、オプションの「道の奥行き」を画面から外した(深いカメラはデバッグの試作 c3b に戻した)。
  //   選んだ人の保存値は消さずに読み直すだけにする(保存の決まり)。いまはどこからも使わない
  roadDepth:'NORMAL',
  // 空中ノーツの上がり方(2026-11-23 r1119-138)。#7358 の形。いまはどこからも使わない(skyRiseType へ分けた)。保存値は消さずに読み直すだけ
  skyRise:'NOW',
  // 空中ノーツの上がり方のタイプ(2026-11-23 r1119-146)。新しい項目なので、保存値に無い・壊れている人は A で補われる。
  //   skyRise からは引き継がない(NOW は既定のまま保存された人がほとんどのため・全員 A から)。A・B 以外(C を含む)も A。見た目だけに効く
  skyRiseType:'A',
  // 空中スライドの色の分け方(2026-11-23 r1119-149 追記3)。新しい項目なので、保存値に無い・壊れている人は HEIGHT(空中・地上で色分け)。見た目だけに効く
  skySlideColor:'HEIGHT',
  laneCover:0, timingDisplay:'STANDARD', comboStatusDisplay:true, paceDisplay:true,
  // バンドリ！アワーノーツから取り入れた遊び方(2026-09-24)。どちらも既定OFF(=これまでどおり)
  assistMode:false, mirrorChart:false,
  // ラッキーラッシュ(2026-09-25・アワーノーツのLUCK撃奏を見習ったもの)。操作は変えない見た目とおまけなので既定ON
  luckyRush:true,
});
// ===== 演奏の初めの設定(2026-12-23 社長「デフォルトはかえてね 演奏の」) =====
// SINGULARITY の公開の印が入った版から、初めて演奏する人と「最初の設定に戻す」は「月蝕（固定）」・視点演出は切になる。印が切のあいだは今のまま。
// ★上の DEFAULT_RHYTHM_SETTINGS は変えない。保存した設定に項目が無い人(描画方式ができる前に保存した人)を補う値なので、変えるとその人たちの道まで止まる。
//   どの端末が「初めて」かは 25-storage.jsx の rhythmFirstLane が1度だけ決める。鑑賞の初めの値は変えない(rhythmViewFirstFromPlay)
const RHYTHM_START_STILL = Object.freeze({...DEFAULT_RHYTHM_SETTINGS, laneStyle:'ECLIPSE_STILL', eclipseView:false});
const rhythmStartSettings = () => typeof rhythmSingularityReleased==='function'&&rhythmSingularityReleased()?RHYTHM_START_STILL:DEFAULT_RHYTHM_SETTINGS;
const rhythmFiniteInRange = (value,min,max,fallback) => {
  const number=Number(value); return Number.isFinite(number)&&number>=min&&number<=max?number:fallback;
};
const rhythmFiniteStep = (value,min,max,step,fallback) => {
  const number=rhythmFiniteInRange(value,min,max,fallback);
  // 0.1刻みのような小数stepでも 6.300000000000001 のような値を残さない。
  return Math.round((Math.round((number-min)/step)*step+min)*1000)/1000;
};
// ===== 演出を1つずつ選ぶ(2026-11-01 社長「演出量とか背景を別に細かく設定したい」) =====
// 演出量・軽量モード・ライブ背景がまとめて出し入れしているものを、1つずつ選べるようにする。
// 保存は設定に fx を1つ足すだけ(既存のキーは名前も値も変えない・CLAUDE.md ⑦)。どの項目も既定は「おまかせ」(AUTO)で、
// おまかせ = いまの演出量・軽量モード・ライブ背景・各スイッチどおり(見た目は1つも変わらない)。
// おまかせ以外を選んだ項目は、演出量「最小」・軽量モードのときも選んだとおりにする(社長の決定)。
// weight は端末への重さの目安(オプションの札): l=軽 m=中 h=重
const RHYTHM_FX_ON_OFF = Object.freeze([['AUTO','おまかせ'],['ON','出す'],['OFF','出さない']]);
const RHYTHM_FX_GROUPS = Object.freeze([['stage','背景'],['road','道'],['note','ノーツ'],['judge','判定'],['combo','コンボ']]);
const RHYTHM_FX_ITEMS = Object.freeze([
  {key:'stageBlur',group:'stage',label:'ジャケットのぼかし',weight:'m',options:[['AUTO','おまかせ'],['STRONG','強'],['WEAK','弱'],['NONE','なし']]},
  {key:'stageBright',group:'stage',label:'背景の明るさ',weight:'l',options:[['AUTO','おまかせ'],['100','100%'],['70','70%'],['40','40%']]},
  {key:'searchlight',group:'stage',label:'サーチライト',weight:'m',options:RHYTHM_FX_ON_OFF},
  {key:'sparks',group:'stage',label:'光の粒',weight:'m',options:[['AUTO','おまかせ'],['MANY','多い'],['FEW','少ない'],['NONE','なし']]},
  {key:'laser',group:'stage',label:'レーザー',weight:'h',options:RHYTHM_FX_ON_OFF},
  {key:'penlight',group:'stage',label:'観客のペンライト',weight:'h',options:[['AUTO','おまかせ'],['MANY','多い'],['FEW','少ない'],['NONE','なし']]},
  {key:'timingLight',group:'stage',label:'タイミングの光',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'beatLine',group:'road',label:'拍の線',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'roadEdge',group:'road',label:'道のふちの光',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'roadFog',group:'road',label:'奥のもや・脈打ち',weight:'m',options:RHYTHM_FX_ON_OFF},
  {key:'laneLine',group:'road',label:'レーンの区切り線の濃さ',weight:'l',options:[['AUTO','おまかせ'],['DARK','濃い'],['NORMAL','標準'],['LIGHT','薄い']]},
  {key:'noteGlow',group:'note',label:'ノーツの光の強さ',weight:'l',options:[['AUTO','おまかせ'],['STRONG','強'],['NORMAL','標準'],['WEAK','弱']]},
  {key:'flickMotion',group:'note',label:'フリックの矢印の動き',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'slideWave',group:'note',label:'スライドの光の波',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'judgeSize',group:'judge',label:'判定文字の大きさ',weight:'l',options:[['AUTO','おまかせ'],['L','大'],['M','標準'],['S','小']]},
  {key:'judgeFlow',group:'judge',label:'判定文字の金・虹の流れ',weight:'m',options:RHYTHM_FX_ON_OFF},
  {key:'judgeLinePulse',group:'judge',label:'判定ラインの脈打ち',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'burst',group:'judge',label:'判定ラインで弾ける光',weight:'m',options:[['AUTO','おまかせ'],['L','大'],['M','標準'],['S','小'],['NONE','なし']]},
  {key:'flash',group:'judge',label:'画面のフラッシュ',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'comboBounce',group:'combo',label:'コンボ数の跳ね',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'combo100',group:'combo',label:'100コンボのお祝い',weight:'l',options:RHYTHM_FX_ON_OFF},
  {key:'fullComboBig',group:'combo',label:'フルコンボの大きな表示',weight:'l',options:RHYTHM_FX_ON_OFF},
  // 結果の画面の数え上げと演出(2026-11-24・台帳 r1119-156 追記)。社長「リザルトなんて重さ関係ないんだから設定とか関係なしに演出強くしていいよ」
  // 「おまかせ」は演出量・軽量モード・端末の動きを減らす設定に関係なく出す。止めたい人だけ「出さない」
  {key:'resultCount',group:'combo',label:'結果の画面の演出',weight:'l',options:RHYTHM_FX_ON_OFF},
]);
const RHYTHM_FX_KEYS = Object.freeze(RHYTHM_FX_ITEMS.map(item=>item.key));
const RHYTHM_FX_GROUP_ICONS = Object.freeze({stage:'🌌',road:'🛣',note:'🎵',judge:'✨',combo:'🔥'});
// オプションの「▸ 詳しく」の文。どの項目も「おまかせ」は上の「まとめて決める」(演出量・軽量モード)と、組の頭のスイッチどおり
// オプションの項目名の下に出す一言(2026-12-06 社長「モンビーのオプション画面も正直みにくいしつかいづらい」)。
// 長い説明は「?」で開く。ここは「選ぶのに要る一言」だけ(全角20字くらいまで・題の言い直しをしない)。
// 名前が自分で分かる項目(判定文字表示など)には書かない。
const RHYTHM_OPTION_HINTS = Object.freeze({
  '視点演出':'空中ノーツのある譜面で視点が動く',
  'ノーツの速さ':'流れる見た目の速さ。判定は同じ',
  'タイミング調整':'叩いた時と判定のずれを直す',
  'ノーツサイズ':'見た目の大きさだけ。判定は同じ',
  '判定ラインの位置':'上げるほど指が届きやすい',
  'ノーツの出る位置':'−で奥から、＋で手前から出る',
  'レーンカバー':'奥を隠して見えはじめを手前へ',
  '道の幅（横向き）':'細いほどスライドの距離が短い',
  'アシストモード':'フリックがタップで取れる・コンボを守る',
  'ミラー譜面':'譜面を左右反対にする',
  'ラッキーラッシュ':'ゲージ満タンで抽選・おまけのビートP',
  '叩いた場所に判定':'叩いた所にも小さく判定を出す',
  'ダメージの玉':'ビートクエストで敵へ飛ぶ光',
  'フルコンボ表示':'フルコンボ中はコンボの上に出す',
  '自己ベスト比':'ベストより上か下かを数字で出す',
  '演奏中は曲名を薄くする':'始まって4秒で左上を薄く',
  '歌詞':'歌詞のある曲だけ・判定ラインの下に出る',
  'ホールド・スライドをなぞる光':'押している帯を光でなぞる',
  '両サイドのマスモン｜濃さ':'見づらい・重いときは薄く',
  '両サイドのマスモン｜動き':'演出量とは別に決まる',
  'マスモン｜能力のカットイン':'能力が出たら絵が差し込まれる',
  'タップ音のセット':'選ぶとその場で鳴る',
  '判定で音を変える':'うまく叩くほどきらめく音',
  '空打ちの音':'ノーツの無い所を叩いた音',
  'ホールド・スライドの刻みの音':'刻みを通るたびに鳴る(既定0%)',
  '見た目のおまかせ':'押すと見た目の設定がまとめて変わる',
  '軽量モード':'演出量「最小」よりさらに止める',
  '重いときは演出を自動で控えめに':'カクつくと重い演出から下げる',
  'ライブ背景':'派手なほど重い',
  '道の演出':'道が曲に合わせて動く・少し重い',
  '盛り上がりの光':'サビで道の両側に光が流れる',
  'ノーツの動き':'フリック・スライドに動きを付ける',
  'にじむ光':'WebGL のときだけ効く・重め',
  'モンスターノーツの演出':'取った時の光。下げるほど軽い',
  '判定の演出':'GREAT以上で文字の後ろに光',
  '押したときの光':'演出量を下げても光だけ出せる',
  'コンボの節目':'100コンボごとに光の輪',
  '描く回数':'熱くなるときは「省電力」',
  '画質':'熱くなるときは下げる',
  '曲選びで試聴する':'曲を選ぶと曲が流れる',
  'タップ時の振動':'叩くと端末がふるえる',
  '演奏中は通知を出さない':'止められる範囲は端末による',
});
// 選んでいる選択肢が何をするかの一言(選択肢の下に1行)。重さに関わる物と、名前だけでは分からない物だけ
const RHYTHM_OPTION_CHOICE_HINTS = Object.freeze({
  effectAmount:{NORMAL:'1番派手。1番重い',LOW:'文字の流れと光のにじみを止める',LIGHT:'動き続ける物を止める(既定)',MINIMAL:'ほぼ止める。1番軽い'},
  frameRateMode:{POWER_SAVE:'毎秒60回ほど。熱くなりにくく電池長持ち',DEVICE:'画面の速さのまま。なめらかだが熱くなりやすい'},
  renderQuality:{AUTO:'「高」で始め、詰まったら自動で下げる',HIGH:'1番細かい(既定)',STANDARD:'少し粗く描いて負担を減らす',SAVE:'さらに粗く。1番熱くなりにくい'},
  noteDrawMode:{AUTO:'GPU があれば WebGL、無ければ Canvas',STANDARD:'CPU で描く。どの端末でも同じ動き',LIGHT:'GPU で描く。光の輝き方が変わる'},
  laneStyle:{ECLIPSE:'標準。空中ノーツのある譜面で道が傾く',ECLIPSE_STILL:'月蝕の立体感を保って道の傾きを止める',CLASSIC:'これまでの道とノーツで遊ぶ'},
  stageTheme:{NONE:'描画方式に合わせる',MOONLIGHT:'月明かりの差す聖堂',STARS:'星の流れる夜空と浮島',GRAND_OPEN:'金色の光と紙吹雪'},
  stageEffect:{LIVE:'ライト・レーザー・ペンライト。1番重い',VIVID:'ジャケットを敷いて拍で光る',CALM:'ジャケットと拍の光だけ',SIMPLE:'これまでの見た目(既定)'},
  timingDisplay:{STANDARD:'早い・遅いだけ',MS:'ずれをmsの数字でも出す',METER:'数字＋判定ラインの上にメーター'},
  tapLight:{AUTO:'演出量に合わせる',ALWAYS:'軽量モードでもこの光だけ出す'},
  monsterNoteEffect:{NORMAL:'画面全体が金色に光る',LIGHT:'全画面の光をやめる(既定)',OFF:'光と跳ねをふつうのノーツと同じに',NONE:'絵も出さない。1番軽い'},
});
// 描画方式の一言だけは、初めの値(rhythmStartSettings)が変わるのに合わせて「標準。」を付け替える
const rhythmLaneStyleHint = id => (rhythmStartSettings()!==DEFAULT_RHYTHM_SETTINGS&&{ECLIPSE:'空中ノーツのある譜面で道が傾く',ECLIPSE_STILL:'標準。月蝕の立体感のまま道は傾かない'}[id])||RHYTHM_OPTION_CHOICE_HINTS.laneStyle[id];
const RHYTHM_FX_HELP = Object.freeze({
  stageBlur:'ライブ背景に敷く曲のジャケットを、どれだけぼかすかです。既定は「おまかせ」（これまでどおり「強」）。\n「なし」はジャケットをくっきり出します。判定・スコアは変わりません。',
  stageBright:'ライブ背景の明るさです。既定は「おまかせ」（これまでどおり100%）。ノーツが背景に紛れて見づらいときは下げてください。',
  searchlight:'左右から揺れるサーチライトを出すかです。既定は「おまかせ」（ライブ背景が「派手」「ライブ」で、演出量が「最小」でないときに出ます）。\n「出す」を選ぶと、ライブ背景・演出量・軽量モードに関係なく出ます。',
  sparks:'背景に舞う光の粒の量です。既定は「おまかせ」（サーチライトと同じときに出ます）。「少ない」は手前の粒だけにします。',
  laser:'「ライブ」の背景で、小節ごとに向きと色を変えて走るレーザーです。既定は「おまかせ」。\n絵を描くのが得意な専用の部分（GPU）が無い端末では出せません。1番重い演出の1つです。',
  penlight:'「ライブ」の背景で、道の両側に並ぶ観客のペンライトの量です。既定は「おまかせ」。「少ない」は本数を半分ほどにします。\nGPU が無い端末では出せません。重い演出の1つです。',
  timingLight:'ノーツが判定ラインへ来るタイミングで、背景が光る演出です。既定は「おまかせ」（ライブ背景が「シンプル」以外のときに出ます）。',
  beatLine:'曲の拍ごとに、細い線が道の奥から流れてくる演出です。小節の頭では明るい線になります。既定は「おまかせ」（「道の演出」どおり）。',
  roadEdge:'道の左右のふちが、拍に合わせて光る演出です。既定は「おまかせ」（「道の演出」どおり）。',
  roadFog:'道の奥のもやと、その先の光が小節ごとに脈打つ演出です。既定は「おまかせ」（「道の演出」どおり）。',
  laneLine:'レーンとレーンのあいだの線の濃さです。既定は「おまかせ」（これまでどおり「標準」）。「濃い」は線を太く、「薄い」は線を薄くします。',
  noteGlow:'ノーツのまわりの光の強さです。既定は「おまかせ」（演出量「最小」と軽量モードでは「弱」、それ以外は「標準」）。',
  flickMotion:'フリックの矢印に付ける動きです。上へ払うフリックは矢印が3段に重なって光が流れ、横へ払うフリックは払う向きへ残像が流れます。既定は「おまかせ」（「ノーツの動き」どおり）。',
  slideWave:'SLIDE の帯の上を、判定ラインへ向かって光の波が流れる演出です。既定は「おまかせ」（「ノーツの動き」どおり）。',
  judgeSize:'判定の文字（MARVELOUS・GREAT など）の大きさです。既定は「おまかせ」（これまでどおり「標準」）。文字の後ろの光も一緒に大きさが変わります。',
  judgeFlow:'判定の文字の金色の帯・虹が流れる動きと、文字が出た瞬間に弾む動き、文字のまわりの強い光です。既定は「おまかせ」（演出量が「最大」のときに出ます）。\n毎フレーム文字を塗り直すので、カクつく端末ではここを「出さない」にすると効きます。色と大きさはどれでも残ります。',
  judgeLinePulse:'判定ラインが拍に合わせて脈打つ動きです。既定は「おまかせ」（演出量が「最大」「多め」のときに出ます）。',
  burst:'ノーツを取った瞬間に判定ラインで弾ける光の大きさです。既定は「おまかせ」（演出量「最小」では出ます。軽量モードでは出ません。「押したときの光」を「いつも出す」にすると軽量モードでも出ます）。\n「大」「標準」「小」を選ぶと、演出量・軽量モードに関係なく、その大きさで出ます。',
  flash:'モンスターノーツを取ったときに画面全体が光る演出です。既定は「おまかせ」。まぶしいときは「出さない」にしてください。',
  comboBounce:'コンボ数が増えるたびに数字が跳ねる動きと、枠の脈打ちです。既定は「おまかせ」（演出量が「最大」「多め」のときに出ます）。',
  combo100:'コンボが100のくぎりに届いたときのお祝いの表示です。既定は「おまかせ」（演出量「最小」と軽量モードでは出ません）。',
  fullComboBig:'フルコンボ・ALL MARVELOUS を取ったときの表示です。最後のノーツのあとに「FULL COMBO」の帯が出て、曲の終わりに大きく祝います。既定は「おまかせ」（演出量・軽量モード・端末の「視差効果を減らす」などに関係なく出ます）。「出さない」にすると、どちらも出ません。',
  resultCount:'曲が終わったあとの結果の画面で、スコア・判定の数・MAX COMBO が0から数え上がり、決まった瞬間に光る演出です。既定は「おまかせ」（演出量・軽量モード・端末の「視差効果を減らす」などに関係なく出ます）。\n止めたいときは「出さない」にしてください。初めから結果の数字が出ます。タップでいつでも飛ばせます。判定・スコアは変わりません。',
});
const normalizeRhythmFx = raw => {
  const source=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
  // おまかせ(AUTO)以外を選んだ項目だけ持つ(無い項目はおまかせ)。一覧に無い値・壊れた値は落とす
  return Object.fromEntries(RHYTHM_FX_ITEMS.filter(item=>source[item.key]!=='AUTO'&&item.options.some(([id])=>id===source[item.key])).map(item=>[item.key,source[item.key]]));
};
// その項目の選んだ値(おまかせなら 'AUTO')
const rhythmFxPick = (settings,key) => {const v=settings&&settings.fx&&settings.fx[key];return typeof v==='string'&&v?v:'AUTO';};
// CSS の段(演奏画面のプレイエリアの data-fx-<項目> と data-fx-<項目>-lw)。いまの data-rhythm-effect・data-rhythm-lightweight と同じ値の組を、項目ごとに持つ。
// おまかせは「演出量の値・軽量モードかどうか」そのまま(= これまでと同じ止まり方)。出す・強・大 は「最大・軽量でない」、出さない・なし は「最小・軽量」
const rhythmFxLevel = (settings,key) => {
  const v=rhythmFxPick(settings,key);
  if(v==='AUTO')return RHYTHM_EFFECT_LEVELS.includes(settings&&settings.effectAmount)?settings.effectAmount:DEFAULT_RHYTHM_SETTINGS.effectAmount;
  return v==='OFF'||v==='NONE'?'MINIMAL':'NORMAL';
};
const rhythmFxLight = (settings,key) => {const v=rhythmFxPick(settings,key);return v==='AUTO'?!!(settings&&settings.lightweightMode):v==='OFF'||v==='NONE';};
// 演奏画面の要素に付ける属性(CSS の付け替えた規則が見る)
const RHYTHM_FX_CSS_KEYS = Object.freeze(['searchlight','sparks','comboBounce','judgeFlow','burst','flash','judgeLinePulse']);
const rhythmFxAttrs = settings => Object.fromEntries(RHYTHM_FX_CSS_KEYS.flatMap(key=>{const name='data-fx-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
  return [[name,rhythmFxLevel(settings,key)],[name+'-lw',rhythmFxLight(settings,key)?'true':'false']];}));
// 出す・出さないの項目を真偽で。auto はおまかせのときの答え(呼ぶ側が、いまの決まりどおりの値を渡す)
const rhythmFxOn = (settings,key,auto) => {const v=rhythmFxPick(settings,key);return v==='AUTO'?!!auto:!(v==='OFF'||v==='NONE');};
// ノーツの描き手(RHYTHM_CANVAS_RENDERER.begin)へ渡す値。live は演奏中に変わる設定(にじむ光・ノーツの動き)を読む先。
// おまかせの項目は描き手が演出量・軽量モードから決めるので、渡す値もこれまでと同じになる
// 押せているホールド・スライドが、判定ラインのところで覆っているサブレーン(ビットの集まり・前後1つずつ余裕を持たせる)。
// ホールドは譜面の subLane と幅、スライドは今の帯の位置(lane 単位)から数える。道の光を消すのに使う(設定 holdTrace・2026-11-02)
const rhythmHoldTraceMask = (note,visualLane) => {
  if(!note)return 0;
  const w=Math.max(1,Number(note.subLaneWidth)||2);
  const lane=Number(visualLane);
  const start=rhythmNoteIsSlide(note)&&Number.isFinite(lane)?Math.round(lane*2+1-w/2):(Number.isFinite(Number(note.subLane))?Number(note.subLane):Number(note.lane)*2);
  if(!Number.isFinite(start))return 0;
  let mask=0;
  for(let i=Math.max(0,start-1);i<=Math.min(RHYTHM_SUB_LANE_COUNT-1,start+w);i++)mask|=1<<i;
  return mask;
};
const rhythmFxRenderOptions = (settings,live=settings) => {
  const base=!!settings&&!settings.lightweightMode&&settings.effectAmount!=='MINIMAL';
  const motionAuto=!!live&&live.noteMotionFx===true&&base;
  const glow=rhythmFxPick(settings,'noteGlow'),burst=rhythmFxPick(settings,'burst');
  // 弾ける光がおまかせで「押したときの光だけ出す」とき(演出量「最小」・「いつも出す」)は、標準と同じ形の光(炎・十字・柱)を描かせる。
  // 2026-11-02 まで描き手には「最小・軽量」の段をそのまま渡していて、描き手が地上の光を捨てていた(社長「最小でもフリックの炎を出して」で判明)
  const tapOnly=burst==='AUTO'&&rhythmTapLightOnly(settings);
  return {motionFlick:rhythmFxOn(settings,'flickMotion',motionAuto),motionSlide:rhythmFxOn(settings,'slideWave',motionAuto),
    glowLevel:glow==='AUTO'?undefined:glow,hitLevel:tapOnly?'NORMAL':rhythmFxLevel(settings,'burst'),hitLight:tapOnly?false:rhythmFxLight(settings,'burst'),
    hitScale:burst==='L'?1.35:burst==='S'?.7:1,
    // 新しい光(30-rhythm-hit-light.jsx)では、同じ形のまま控えめにする。大きさを自分で選んだとき(おまかせでない)は、選んだとおりに出す
    hitSoft:tapOnly,
    // ホールド・スライドを押せている間、帯を指の所からなぞるように光らせる(設定 holdTrace・既定 ON・演出量や軽量モードに関係なく)
    holdTrace:!!settings&&settings.holdTrace!==false};
};
// 判定文字の枠の置き場所と大きさ(設定 fx「判定文字の大きさ」)。演奏の地上・空中とマルチの観戦の3か所が、これ1つを使う。
// 枠ごと、下のふちの真ん中を軸に広げ・縮める(文字の後ろの光・ずれメーターも一緒に)。
// ★真ん中へは、幅88%・左6%で置く。「left:50% + -translate-x-1/2」と scale を重ねない: scale は移動にも掛かるので、
//   字が横へずれる(標準 .8 で右へ 8.8%・小 .65 で右へ 15.4%・大 1.1 で左へ 4.4%。2026-12-22 r1222-082 で直した・rhythm-judgment-center-check.js)
// 2026-12-05 r1205-066 ②-1: 判定の字が来るノーツを隠さないよう、どの段も一回り小さくした(標準 1→.8・大 1.3→1.1・小 .75→.65)
const rhythmJudgeScaleStyle = settings => {const v=rhythmFxPick(settings,'judgeSize');return {left:'6%',width:'88%',scale:v==='L'?'1.1':v==='S'?'.65':'.8',transformOrigin:'50% 100%'};};
// 背景の段(rhythmStageLevel の答え)を、出すを選んだ背景の項目が出る段まで上げる(下げはしない。下げるのは項目ごとの「出さない」)
const RHYTHM_STAGE_ORDER = Object.freeze(['SIMPLE','CALM','VIVID','LIVE']);
const rhythmFxStageLevel = (settings,base) => {
  const want=key=>{const v=rhythmFxPick(settings,key);return v!=='AUTO'&&v!=='OFF'&&v!=='NONE';};
  const need=want('laser')||want('penlight')?'LIVE':want('searchlight')||want('sparks')?'VIVID'
    :want('timingLight')||want('stageBlur')||['70','40','100'].includes(rhythmFxPick(settings,'stageBright'))?'CALM':'SIMPLE';
  return RHYTHM_STAGE_ORDER.indexOf(need)>RHYTHM_STAGE_ORDER.indexOf(base)?need:base;
};
// 背景の明るさ(設定 fx「背景の明るさ」)。背景の層ごと薄くして暗い地を透かす。おまかせ・100% は何も付けない
const rhythmFxStageStyle = settings => {const v=rhythmFxPick(settings,'stageBright');return v==='70'?{opacity:.7}:v==='40'?{opacity:.4}:undefined;};
// ジャケットのぼかし(設定 fx「ジャケットのぼかし」)。ジャケットを縮めてから引き伸ばしてぼかすので、縮める大きさで強さが変わる(強=これまでの 24)
const rhythmFxArtSize = settings => {const v=rhythmFxPick(settings,'stageBlur');return v==='WEAK'?64:v==='NONE'?256:24;};
// どれか1つでも「おまかせ」以外を選んでいるか(オプションの組の見出し・重いときの自動の控えめに使う)
const rhythmFxChangedCount = (settings,keys=RHYTHM_FX_KEYS) => keys.filter(key=>rhythmFxPick(settings,key)!=='AUTO').length;

const normalizeRhythmSettings = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const bool=(key)=>typeof source[key]==='boolean'?source[key]:DEFAULT_RHYTHM_SETTINGS[key];
  return {
    // 上限は RHYTHM_VOLUME_MAX(=200)。**広げただけ**なので、保存してある0〜100は
    // 1つも動かないし、100の意味も今までと同じ(2026-09-12・ユーザー指示)
    bgmVolume:rhythmFiniteStep(source.bgmVolume,0,RHYTHM_VOLUME_MAX,1,DEFAULT_RHYTHM_SETTINGS.bgmVolume),
    noteSpeed:rhythmFiniteStep(source.noteSpeed,RHYTHM_NOTE_SPEED_MIN,RHYTHM_NOTE_SPEED_MAX,RHYTHM_NOTE_SPEED_STEP,DEFAULT_RHYTHM_SETTINGS.noteSpeed),
    noteSize:rhythmFiniteStep(source.noteSize,80,120,5,DEFAULT_RHYTHM_SETTINGS.noteSize),
    noteStartPosition:rhythmFiniteInRange(source.noteStartPosition,-100,100,DEFAULT_RHYTHM_SETTINGS.noteStartPosition),
    displayTimingOffsetMs:0,
    judgmentTimingOffsetMs:rhythmFiniteStep(source.judgmentTimingOffsetMs,-RHYTHM_TIMING_OFFSET_MAX_MS,RHYTHM_TIMING_OFFSET_MAX_MS,RHYTHM_TIMING_OFFSET_STEP_MS,DEFAULT_RHYTHM_SETTINGS.judgmentTimingOffsetMs),
    fastSlowDisplay:bool('fastSlowDisplay'),
    judgmentTextDisplay:bool('judgmentTextDisplay'),
    judgmentTextPosition:rhythmFiniteInRange(source.judgmentTextPosition,0,100,DEFAULT_RHYTHM_SETTINGS.judgmentTextPosition),
    comboDisplay:bool('comboDisplay'),
    comboPosition:RHYTHM_COMBO_POSITIONS.includes(source.comboPosition)?source.comboPosition:DEFAULT_RHYTHM_SETTINGS.comboPosition,
    comboSize:rhythmFiniteStep(source.comboSize,RHYTHM_COMBO_SIZE_MIN,RHYTHM_COMBO_SIZE_MAX,RHYTHM_COMBO_SIZE_STEP,DEFAULT_RHYTHM_SETTINGS.comboSize),
    lifeDisplaySize:rhythmFiniteStep(source.lifeDisplaySize,RHYTHM_LIFE_SIZE_MIN,RHYTHM_LIFE_SIZE_MAX,RHYTHM_LIFE_SIZE_STEP,DEFAULT_RHYTHM_SETTINGS.lifeDisplaySize),
    // ★新しい項目。これまでの保存値には無いので、読むときに既定(12)で補われる
    //   ＝これまでどおりの位置。既存のキーは触らない(CLAUDE.md ⑦)
    judgmentLineHeight:rhythmFiniteStep(source.judgmentLineHeight,RHYTHM_JUDGMENT_LINE_HEIGHT_MIN,RHYTHM_JUDGMENT_LINE_HEIGHT_MAX,RHYTHM_JUDGMENT_LINE_HEIGHT_STEP,DEFAULT_RHYTHM_SETTINGS.judgmentLineHeight),
    comboOpacity:rhythmFiniteStep(source.comboOpacity,RHYTHM_COMBO_OPACITY_MIN,RHYTHM_COMBO_OPACITY_MAX,RHYTHM_COMBO_OPACITY_STEP,DEFAULT_RHYTHM_SETTINGS.comboOpacity),
    monsterNoteEffect:RHYTHM_MONSTER_EFFECT_LEVELS.includes(source.monsterNoteEffect)?source.monsterNoteEffect:DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect,
    holdSlideOpacity:rhythmFiniteInRange(source.holdSlideOpacity,10,100,DEFAULT_RHYTHM_SETTINGS.holdSlideOpacity),
    laneGlow:RHYTHM_LANE_GLOW_LEVELS.includes(source.laneGlow)?source.laneGlow:DEFAULT_RHYTHM_SETTINGS.laneGlow,
    roadWidth:RHYTHM_ROAD_WIDTH_LEVELS.includes(source.roadWidth)?source.roadWidth:DEFAULT_RHYTHM_SETTINGS.roadWidth,
    roadDepth:RHYTHM_ROAD_DEPTH_LEVELS.includes(source.roadDepth)?source.roadDepth:DEFAULT_RHYTHM_SETTINGS.roadDepth,
    skyRise:RHYTHM_SKY_RISE_MODES.includes(source.skyRise)?source.skyRise:DEFAULT_RHYTHM_SETTINGS.skyRise,
    skyRiseType:RHYTHM_SKY_RISE_TYPES.includes(source.skyRiseType)?source.skyRiseType:DEFAULT_RHYTHM_SETTINGS.skyRiseType,
    skySlideColor:RHYTHM_SKY_SLIDE_COLORS.includes(source.skySlideColor)?source.skySlideColor:DEFAULT_RHYTHM_SETTINGS.skySlideColor,
    // タップ音量だけ上限を400へ広げた(2026-09-26)。広げただけなので、保存してある0〜200はそのまま読める
    noteSeVolume:rhythmFiniteStep(source.noteSeVolume,0,RHYTHM_NOTE_SE_VOLUME_MAX,1,DEFAULT_RHYTHM_SETTINGS.noteSeVolume),
    noteSeType:rhythmNoteSeTypeOf(source.noteSeType),
    noteSeJudgeVary:bool('noteSeJudgeVary'), noteSeEmptyEnabled:bool('noteSeEmptyEnabled'),
    noteSeFlickVolume:rhythmFiniteStep(source.noteSeFlickVolume,0,RHYTHM_NOTE_SE_PART_VOLUME_MAX,1,DEFAULT_RHYTHM_SETTINGS.noteSeFlickVolume),
    noteSeEndVolume:rhythmFiniteStep(source.noteSeEndVolume,0,RHYTHM_NOTE_SE_PART_VOLUME_MAX,1,DEFAULT_RHYTHM_SETTINGS.noteSeEndVolume),
    noteSeHoldVolume:rhythmFiniteStep(source.noteSeHoldVolume,0,RHYTHM_NOTE_SE_PART_VOLUME_MAX,1,DEFAULT_RHYTHM_SETTINGS.noteSeHoldVolume),
    noteSeTickVolume:rhythmFiniteStep(source.noteSeTickVolume,0,100,1,DEFAULT_RHYTHM_SETTINGS.noteSeTickVolume),
    noteSeEnabled:bool('noteSeEnabled'), vibrationEnabled:bool('vibrationEnabled'),
    effectAmount:RHYTHM_EFFECT_LEVELS.includes(source.effectAmount)?source.effectAmount:DEFAULT_RHYTHM_SETTINGS.effectAmount,
    lightweightMode:bool('lightweightMode'), livePartnerVisible:bool('livePartnerVisible'), multiLightLook:bool('multiLightLook'), multiLiveBoard:bool('multiLiveBoard'), multiMemberBubble:bool('multiMemberBubble'), modeSelectArt:bool('modeSelectArt'), modeSelectComment:bool('modeSelectComment'),
    multiLook:RHYTHM_MULTI_LOOK_LEVELS.includes(source.multiLook)?source.multiLook:(source.multiLightLook===false?'OWN':'LIGHT'),
    sideMonsterOpacity:RHYTHM_SIDE_MONSTER_OPACITIES.includes(source.sideMonsterOpacity)?source.sideMonsterOpacity:DEFAULT_RHYTHM_SETTINGS.sideMonsterOpacity,
    sideMonsterMotion:RHYTHM_SIDE_MONSTER_MOTIONS.includes(source.sideMonsterMotion)?source.sideMonsterMotion:DEFAULT_RHYTHM_SETTINGS.sideMonsterMotion,
    sideMonsterAbilityHighlight:bool('sideMonsterAbilityHighlight'),
    monsterCutIn:bool('monsterCutIn'),
    songPreviewEnabled:bool('songPreviewEnabled'),
    quietDuringPlay:bool('quietDuringPlay'),
    frameRateMode:RHYTHM_FRAME_RATE_MODES.includes(source.frameRateMode)?source.frameRateMode:DEFAULT_RHYTHM_SETTINGS.frameRateMode,
    renderQuality:RHYTHM_RENDER_QUALITY_MODES.includes(source.renderQuality)?source.renderQuality:DEFAULT_RHYTHM_SETTINGS.renderQuality,
    noteDrawMode:RHYTHM_NOTE_DRAW_MODES.includes(source.noteDrawMode)?source.noteDrawMode:DEFAULT_RHYTHM_SETTINGS.noteDrawMode,
    noteBloom:typeof source.noteBloom==='boolean'?source.noteBloom:DEFAULT_RHYTHM_SETTINGS.noteBloom,
    roadFx:typeof source.roadFx==='boolean'?source.roadFx:DEFAULT_RHYTHM_SETTINGS.roadFx,
    judgmentFx:typeof source.judgmentFx==='boolean'?source.judgmentFx:DEFAULT_RHYTHM_SETTINGS.judgmentFx,
    noteMotionFx:typeof source.noteMotionFx==='boolean'?source.noteMotionFx:DEFAULT_RHYTHM_SETTINGS.noteMotionFx,
    comboMilestoneFx:typeof source.comboMilestoneFx==='boolean'?source.comboMilestoneFx:DEFAULT_RHYTHM_SETTINGS.comboMilestoneFx,
    climaxFx:typeof source.climaxFx==='boolean'?source.climaxFx:DEFAULT_RHYTHM_SETTINGS.climaxFx,
    judgmentAtTap:typeof source.judgmentAtTap==='boolean'?source.judgmentAtTap:DEFAULT_RHYTHM_SETTINGS.judgmentAtTap,
    questOrb:typeof source.questOrb==='boolean'?source.questOrb:DEFAULT_RHYTHM_SETTINGS.questOrb,
    hudSongFade:typeof source.hudSongFade==='boolean'?source.hudSongFade:DEFAULT_RHYTHM_SETTINGS.hudSongFade,
    lyricsDisplay:typeof source.lyricsDisplay==='boolean'?source.lyricsDisplay:DEFAULT_RHYTHM_SETTINGS.lyricsDisplay,
    holdTrace:typeof source.holdTrace==='boolean'?source.holdTrace:DEFAULT_RHYTHM_SETTINGS.holdTrace,
    autoEffectDown:typeof source.autoEffectDown==='boolean'?source.autoEffectDown:DEFAULT_RHYTHM_SETTINGS.autoEffectDown,
    tapLight:RHYTHM_TAP_LIGHT_MODES.includes(source.tapLight)?source.tapLight:DEFAULT_RHYTHM_SETTINGS.tapLight,
    stageEffect:RHYTHM_STAGE_EFFECTS.includes(source.stageEffect)?source.stageEffect:DEFAULT_RHYTHM_SETTINGS.stageEffect,
    laneCover:rhythmFiniteStep(source.laneCover,RHYTHM_LANE_COVER_MIN,RHYTHM_LANE_COVER_MAX,RHYTHM_LANE_COVER_STEP,DEFAULT_RHYTHM_SETTINGS.laneCover),
    timingDisplay:RHYTHM_TIMING_DISPLAYS.includes(source.timingDisplay)?source.timingDisplay:DEFAULT_RHYTHM_SETTINGS.timingDisplay,
    comboStatusDisplay:bool('comboStatusDisplay'), paceDisplay:bool('paceDisplay'),
    assistMode:bool('assistMode'), mirrorChart:bool('mirrorChart'), luckyRush:bool('luckyRush'),
    // 演出を1つずつ(2026-11-01)。無い・壊れた値は全部「おまかせ」
    fx:normalizeRhythmFx(source.fx),
    notePalette:RHYTHM_NOTE_PALETTE_CHOICES.some(([id])=>id===source.notePalette)?source.notePalette:DEFAULT_RHYTHM_SETTINGS.notePalette,
    // 試遊版だけは、描画方式と背景を一緒に保存していた。設定を開き直しても選択を上書きしない。
    eclipseView:bool('eclipseView'),
    laneStyle:RHYTHM_LANE_STYLE_CHOICES.some(([id])=>id===source.laneStyle)?source.laneStyle:
      source.laneStyle==null&&source.stageTheme==='ECLIPSE_STILL'?'ECLIPSE_STILL':DEFAULT_RHYTHM_SETTINGS.laneStyle,
    stageTheme:RHYTHM_STAGE_THEME_CHOICES.some(([id])=>id===source.stageTheme)?source.stageTheme:DEFAULT_RHYTHM_SETTINGS.stageTheme,
    noteShape:RHYTHM_NOTE_SHAPE_CHOICES.some(([id])=>id===source.noteShape)?source.noteShape:DEFAULT_RHYTHM_SETTINGS.noteShape,
  };
};
// ===== 鑑賞専用のオプション(2026-12-11 r1211-032 社長「モンビーの鑑賞でもオプション設定がほしい。鑑賞専用のオプションとして扱いたい」) =====
// 曲えらびの「🎧 この譜面を鑑賞する」(通常鑑賞・MV鑑賞)のときだけ効く。演奏の設定(mh_rhythm_settings_v1)とは別の新しいキーに持ち、
// 鑑賞で変えても演奏の設定は変わらない(逆も同じ)。中身は演奏の設定と同じ形(normalizeRhythmSettings を通す)+ 鑑賞だけの項目。
//   viewSongTitle … 左上の曲名とジャケットを出すか(鑑賞だけ・既定は出す)
// 初めて使うとき(キーが無い・壊れている)は、その時の演奏の設定を写して保存する(写したあとは別々)。
// 判定の文字・コンボ数は、前からある鑑賞の入/切(mh_rhythm_listen_judge_v1 / combo_v1)を引き継ぐ(そのキーは読むだけ)
const RHYTHM_VIEW_OPTIONS_KEY = 'mh_rhythm_view_options_v1';
const normalizeRhythmViewOptions = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  // 歌詞(r1211-033)は鑑賞では既定で出す。保存値に無い(この項目より前に作った鑑賞のオプション)ときも出す
  return {...normalizeRhythmSettings(source), viewSongTitle:source.viewSongTitle!==false, lyricsDisplay:source.lyricsDisplay!==false};
};
// 保存値が鑑賞のオプションとして読めるか(読めないときは演奏の設定から作り直す)
const rhythmViewOptionsSaved = value => !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length>0;
const rhythmViewOptionsFromPlay = (play, flags = {}) => {
  const base=play&&typeof play==='object'?play:{};
  const out={...base, viewSongTitle:true, lyricsDisplay:true};
  if(typeof flags.judge==='boolean'){out.judgmentTextDisplay=flags.judge;if(!flags.judge)out.fastSlowDisplay=false;}
  if(typeof flags.combo==='boolean')out.comboDisplay=flags.combo;
  return normalizeRhythmViewOptions(out);
};
// 鑑賞の初めの値は今までどおり(2026-12-23 社長「デフォルトはかえてね 演奏の」)。「月蝕（固定）」から始まった端末(first が 'STILL')で、演奏の描画方式が
// その初めの値のままなら、鑑賞には今までの初めの描画方式を入れる。ほかの物を選んだ人・前から遊んでいる人は、演奏の設定をそのまま写す
const rhythmViewFirstFromPlay = (play, first) => first==='STILL'&&play&&play.laneStyle===RHYTHM_START_STILL.laneStyle?{...play,laneStyle:DEFAULT_RHYTHM_SETTINGS.laneStyle}:play;
const emptyRhythmBestRecord = () => ({bestScore:0,maxCombo:0,played:false,clear:false,fullCombo:false,allExcellent:false,allMarvelous:false,judgments:Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>[id,0]))});
const normalizeRhythmBestRecord = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const count=value=>Math.max(0,Math.floor(Number.isFinite(Number(value))?Number(value):0));
  return {bestScore:count(source.bestScore),maxCombo:count(source.maxCombo),
    // played … 一度でも最後まで演奏したか(2026-09-12に追加)。clear は「ライフを残して終えた」に
    //   意味を絞ったので、失敗した記録を「まだ遊んでいない」と取り違えないための項目。
    //   ★この項目が無かったころの保存値は、clear が立っていれば played も立っていたものとして読む
    //     (CLAUDE.md ⑦「既存の値に項目を追加する」「保存値が無いときの既定値を通す」)。
    played:source.played===true||source.clear===true,clear:source.clear===true,
    fullCombo:source.fullCombo===true,allExcellent:source.allExcellent===true,allMarvelous:source.allMarvelous===true,
    judgments:Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>[id,count(source.judgments?.[id]??source[id])])),
    // 白いノーツ(CHAIN SLIDE)の判定の数(2026-12-10 に足した項目)。judgments と組で、自己ベストを出した演奏のもの。
    //   無い記録(それより前・白いノーツの無い譜面)は項目ごと無いまま(CLAUDE.md ⑦ 既存の値に項目を足す)
    ...(source.nodeJudgments&&typeof source.nodeJudgments==='object'&&!Array.isArray(source.nodeJudgments)?{nodeJudgments:Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>[id,count(source.nodeJudgments[id])]))}:{}),
    // bestScore のうち、コンボボーナスの分(SINGULARITY だけ・2026-12-22 に足した項目)。ランクはこれを抜いた点で決める(rhythmBareScore)
    ...(count(source.comboBonus)>0?{comboBonus:Math.min(count(source.comboBonus),count(source.bestScore))}:{}),};
};
// HELL の満点を 110万→105万にした(2026-10-12 社長の決定)。110万満点のころにデバッグで付いた HELL の自己ベストを、
// 一度だけ 105/110 に縮める(新しい満点の上を超えないように。割合はそのまま)。5難易度の記録には触らない。
// 二重に縮めないよう、先に完了の印(新しいキー)を立ててから記録を書き直す。印は記録が無い端末にも立てる
const RHYTHM_HELL_BEST_RESCALED_KEY = 'mh_rhythm_hell_best_rescaled_v1';
const rescaleRhythmHellBestScores = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:null;
  if(!source)return {changed:false,next:value};
  let changed=false;const next={...source};
  Object.keys(source).forEach(songId=>{
    const rec=source[songId],hell=rec&&typeof rec==='object'&&!Array.isArray(rec)?rec.HELL:null;
    const score=hell&&typeof hell==='object'?Number(hell.bestScore):NaN;
    if(!Number.isFinite(score)||score<=0)return;
    next[songId]={...rec,HELL:{...hell,bestScore:Math.floor(score*1050000/1100000)}};changed=true;
  });
  return {changed,next};
};
const normalizeRhythmBestRecords = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  return Object.fromEntries(RHYTHM_SONGS.map(song=>{
    const raw=source[song.songId];
    // 5難易度は全曲、HELL などはその曲に譜面があるときだけ(rhythmSongDifficultyDefs)
    const known=Object.fromEntries(rhythmSongDifficultyDefs(song).map(({id})=>[id,normalizeRhythmBestRecord(raw?.[id])]));
    // この版が知らない難易度の記録は、捨てずにそのまま残す(2026-10-10・MASTER の上の難易度を足す前の先回り)。
    // 新しい版で付いた記録を、古い版のまま開いた端末が保存し直して消してしまわないように(CLAUDE.md ⑦「消さない」)。
    // 知っている5難易度の読み方は今までどおり。知らない曲の記録はこれまでどおり持たない
    const extra=raw&&typeof raw==='object'&&!Array.isArray(raw)
      ?Object.fromEntries(Object.entries(raw).filter(([id,record])=>!Object.prototype.hasOwnProperty.call(known,id)&&/^[A-Z][A-Z0-9_]{0,23}$/.test(id)&&record&&typeof record==='object'&&!Array.isArray(record)))
      :{};
    return [song.songId,{...known,...extra}];
  }));
};
const rhythmBestRecord = (records,songId,difficultyId) => normalizeRhythmBestRecord(records?.[songId]?.[difficultyId]);
const rhythmJudgeTap = deltaMs => RHYTHM_JUDGMENTS.find(item=>item.windowMs!==null&&Math.abs(deltaMs)<=item.windowMs)?.id||'MISS';
const rhythmFastSlow = deltaMs => deltaMs<0?'FAST':deltaMs>0?'SLOW':null;
const rhythmComboAfter = (combo,judgment) => ['MARVELOUS','EXCELLENT','GREAT','GOOD'].includes(judgment)?combo+1:0;
const rhythmCalculateScore = ({judgments,maxCombo,totalNotes,maxScore}) => {
  if(!totalNotes) return 0;
  const rates=Object.fromEntries(RHYTHM_JUDGMENTS.map(item=>[item.id,item.scoreRate]));
  const judged=RHYTHM_JUDGMENT_IDS.reduce((sum,id)=>sum+(judgments[id]||0)*rates[id],0);
  return Math.min(maxScore,Math.round((judged/totalNotes*RHYTHM_SCORE_WEIGHTS.judgment+maxCombo/totalNotes*RHYTHM_SCORE_WEIGHTS.combo)*maxScore));
};
// 刻みの数え方(2026-10-17・docs/playbot/reports/2026-10-17/combo-tick-v2/PLAN.md)のスコア。今の rhythmCalculateScore は変えない(旧の物差し)。
//   判定の点 = (ノーツの点の合計 + 刻みの重み × 取った刻みの数) ÷ (ノーツ数 + 刻みの重み × 刻みの数)。刻みは取れば JUST MARVELOUS(1点)・落とせば MISS(0点)
//   コンボの点 = 最大コンボ ÷ (ノーツ数 + 刻みの数)(刻みも1コンボ)
//   ノーツも刻みも全部つなげば、どちらも満点(満点は今のまま)
const RHYTHM_TICK_SCORE_WEIGHT=.5;
const rhythmCalculateScoreTicks = ({judgments,maxCombo,totalNotes,maxScore,tickJust=0,tickTotal=0}) => {
  if(!totalNotes) return 0;
  const ticks=Math.max(0,Number(tickTotal)||0),got=Math.max(0,Math.min(ticks,Number(tickJust)||0));
  const rates=Object.fromEntries(RHYTHM_JUDGMENTS.map(item=>[item.id,item.scoreRate]));
  const judged=RHYTHM_JUDGMENT_IDS.reduce((sum,id)=>sum+(judgments[id]||0)*rates[id],0)+RHYTHM_TICK_SCORE_WEIGHT*got;
  return Math.min(maxScore,Math.round((judged/(totalNotes+RHYTHM_TICK_SCORE_WEIGHT*ticks)*RHYTHM_SCORE_WEIGHTS.judgment+maxCombo/(totalNotes+ticks)*RHYTHM_SCORE_WEIGHTS.combo)*maxScore));
};
// tickMiss … 落とした刻みの数(刻みの数え方のとき)。1つでも落とすと FC・AE・AM は付かない(社長の決定「刻みも落とさないことがフルコンボの条件」)。
//   渡さない呼び出しは0(今までと同じ)。取った称号は記録の側で下げない(mergeRhythmBestRecord は「前に取った or 今回取った」)
// nodeBelow … CHAIN SLIDE の節(r1209-017・台帳 社長「節も判定に入れる」): {marv: MARVELOUS より下だった節の数, exc: GREAT 以下だった節の数}。
//   節が1つでも MARVELOUS より下なら ALL MARVELOUS は付かない。GREAT 以下なら ALL EXCELLENT も付かない(外れた節の MISS は tickMiss でフルコンボが付かない)。渡さない呼び出しは今までどおり
const rhythmResultAchievements = (judgments,totalNotes,tickMiss=0,nodeBelow=null) => {
  const counts=Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>[id,Math.max(0,Number(judgments?.[id])||0)]));
  const kept=!(Number(tickMiss)>0);
  const nodeExc=!(Number(nodeBelow?.exc)>0),nodeMarv=!(Number(nodeBelow?.marv)>0);
  return {
    fullCombo:kept&&counts.BAD===0&&counts.MISS===0,
    allExcellent:kept&&nodeExc&&counts.GREAT===0&&counts.GOOD===0&&counts.BAD===0&&counts.MISS===0,
    allMarvelous:kept&&nodeMarv&&totalNotes>0&&counts.MARVELOUS===totalNotes,
  };
};
// 白いノーツ(CHAIN SLIDE)の判定(2026-12-10 社長「普通に他と同じ判定の1つ」「表示は合計、記録は別に足す」)。
// 記録・ランキングの judgments はノーツだけのまま、白いノーツは nodeJudgments として別に持つ。画面の判定の表は合計で出す。
// nodeJudgments が無い記録(白いノーツが入る前・白いノーツの無い譜面)は judgments をそのまま返す
const rhythmJudgmentsWithNodes = (judgments,nodeJudgments) => Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>{
  const base=Math.max(0,Math.floor(Number(judgments?.[id])||0));
  const node=nodeJudgments&&typeof nodeJudgments==='object'&&!Array.isArray(nodeJudgments)?Math.max(0,Math.floor(Number(nodeJudgments[id])||0)):0;
  return [id,base+node];}));
// 結果の「刻み」の行に出す数。白いノーツは判定の表で数えるので、HOLD・SLIDE の刻みだけにする(記録・ランキングの刻みの数は変えない)
const rhythmTicksWithoutNodes = (result,nodeJudgments,nodeTotal) => {
  const n=id=>Math.max(0,Math.floor(Number(nodeJudgments?.[id])||0));
  const nodeMiss=n('MISS')+n('BAD'),nodeOk=n('MARVELOUS')+n('EXCELLENT')+n('GREAT')+n('GOOD');
  const total=Math.max(0,(Math.floor(Number(result?.tickTotal)||0))-Math.max(0,Math.floor(Number(nodeTotal)||0)));
  return {total,just:Math.min(total,Math.max(0,(Math.floor(Number(result?.tickJust)||0))-nodeOk)),miss:Math.max(0,(Math.floor(Number(result?.tickMiss)||0))-nodeMiss)};
};
// 今回の完走結果を既存BESTへ統合する純粋関数。判定内訳は、そのBESTスコアを
// 出したプレイと必ず対になるよう、スコア更新時だけ差し替える。
const mergeRhythmBestRecord = (current,result) => {
  const previous=normalizeRhythmBestRecord(current),score=Math.max(0,Math.floor(Number(result?.score)||0));
  const isNewRecord=score>previous.bestScore;
  return normalizeRhythmBestRecord({
    ...previous,
    bestScore:isNewRecord?score:previous.bestScore,
    judgments:isNewRecord?result?.judgments:previous.judgments,
    nodeJudgments:isNewRecord?result?.nodeJudgments:previous.nodeJudgments,
    comboBonus:isNewRecord?result?.comboBonus:previous.comboBonus,
    maxCombo:Math.max(previous.maxCombo,Math.max(0,Math.floor(Number(result?.maxCombo)||0))),
    // 最後まで演奏したこと自体は played、ライフを残して終えたことが clear。
    // ★cleared を渡さない古い呼び出し(undefined)は、これまでどおりクリア扱いにする。
    //   一度でもクリアしていれば、あとで失敗しても clear は下がらない(記録を消さない)。
    played:true,
    clear:previous.clear||result?.cleared!==false,
    fullCombo:previous.fullCombo||result?.fullCombo===true,
    allExcellent:previous.allExcellent||result?.allExcellent===true,
    allMarvelous:previous.allMarvelous||result?.allMarvelous===true,
  });
};
// <rhythm-achievement-ledger>
// ===== モンヒロビートの実績の仕組み(2026-10-05・ユーザー指示「フルコンボ、オールエクセレント、オールマーベラスの実績の仕組みを作って。
//       今後そこに報酬をいれたい。報酬内容はまだ決まってないから仕組みだけ作っといて」) =====
// 仕様の正本: docs/spec/RHYTHM_ACHIEVEMENTS.md
//
// ・実績は「曲 × 難易度 × 称号」ごと。称号は FC(フルコンボ)・AE(オールエクセレント)・AM(オールマーベラス)で、
//   上の称号を取ったら下の称号も取ったことにする(AM ⊃ AE ⊃ FC。プロフィールの実績表と同じ数え方)
// ・「取れたか」の正本は、いまのBEST記録(mh_rhythm_best_v1)。BESTは一度取れば残る(下がらない)ので、実績も下がらない。
//   アシストモード・練習・タイミング合わせはBESTに残らない(受け取る側が除いている)ので、実績にもならない
// ・新しい保存キー mh_rhythm_achievements_v1 に、実績ごとの「いつ取ったか」と、報酬ごとの「受け取り済みか」を持つ。
//   BESTには何も足さない。形が壊れていても、読むときは空の台帳として扱う(CLAUDE.md ⑦)
// ・報酬は RHYTHM_ACHIEVEMENT_REWARDS に足す。**いまは空**(報酬が決まっていない)。空のあいだは何も配らず、何も書かない。
//   足したときは、すでに取っていた実績にも遡って配る(since を書いたときだけ、それより後に取ったものに絞る)
const RHYTHM_ACHIEVEMENT_LEDGER_KEY = 'mh_rhythm_achievements_v1';
const RHYTHM_ACHIEVEMENT_LEDGER_MAX = 4000;
// rank … 大きいほど上の称号。上の称号を取ると、下の称号も取ったことになる
const RHYTHM_ACHIEVEMENT_KINDS = Object.freeze([
  Object.freeze({ id:'fullCombo', short:'FC', name:'フルコンボ', rank:1 }),
  Object.freeze({ id:'allExcellent', short:'AE', name:'オールエクセレント', rank:2 }),
  Object.freeze({ id:'allMarvelous', short:'AM', name:'オールマーベラス', rank:3 }),
]);
const RHYTHM_ACHIEVEMENT_KIND_IDS = Object.freeze(RHYTHM_ACHIEVEMENT_KINDS.map(kind => kind.id));
// 実績のid。曲のidに「:」は入らない(綴りは英数字と _ - だけ)ので、後ろの2つを切り出せば元に戻る
const rhythmAchievementId = (songId,difficultyId,kind) => `${songId}:${difficultyId}:${kind}`;
const parseRhythmAchievementId = id => {
  const text=String(id??'');
  const second=text.lastIndexOf(':'),first=second>0?text.lastIndexOf(':',second-1):-1;
  if(first<=0||second<=first+1)return null;
  const songId=text.slice(0,first),difficultyId=text.slice(first+1,second),kind=text.slice(second+1);
  if(songId.length>80||difficultyId.length>20||!RHYTHM_ACHIEVEMENT_KIND_IDS.includes(kind))return null;
  return {songId,difficultyId,kind};
};
// そのBEST記録で取れている称号(上の称号を取っていれば下の称号も含む)。並びは下の称号から
const rhythmAchievedKinds = record => {
  const am=record?.allMarvelous===true,ae=am||record?.allExcellent===true,fc=ae||record?.fullCombo===true;
  return RHYTHM_ACHIEVEMENT_KINDS.filter(kind=>kind.id==='allMarvelous'?am:kind.id==='allExcellent'?ae:fc).map(kind=>kind.id);
};
const emptyRhythmAchievementLedger = () => ({v:1,items:{},claimed:{}});
// 受け取り済みの印は「実績のid#報酬ルールのid」。同じ実績へ別の報酬ルールを後から足しても、別々に受け取れる
const rhythmAchievementClaimKey = (achievementId,ruleId) => `${achievementId}#${ruleId}`;
const rhythmAchievementTime = value => { const n=Number(value); return Number.isFinite(n)&&n>0?Math.floor(n):0; };
const isRhythmAchievementClaimKey = key => {
  const text=String(key??''),at=text.lastIndexOf('#');
  return at>0&&at<text.length-1&&text.length-at-1<=40&&!!parseRhythmAchievementId(text.slice(0,at));
};
// 保存値を整える。壊れた項目は捨てるだけで、ほかの項目は残す。曲が増えたり減ったりしても落とさない(一覧を見ずに整える)
const normalizeRhythmAchievementLedger = value => {
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const isMap=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const items={},claimed={};
  let count=0;
  for(const [id,entry] of Object.entries(isMap(source.items)?source.items:{})){
    if(count>=RHYTHM_ACHIEVEMENT_LEDGER_MAX)break;
    if(!parseRhythmAchievementId(id))continue;
    items[id]={at:rhythmAchievementTime(isMap(entry)?entry.at:entry)};
    count++;
  }
  for(const [key,at] of Object.entries(isMap(source.claimed)?source.claimed:{})){
    if(Object.keys(claimed).length>=RHYTHM_ACHIEVEMENT_LEDGER_MAX*4)break;
    if(!isRhythmAchievementClaimKey(key))continue;
    claimed[key]=rhythmAchievementTime(at)||1;   // 受け取り済みの印は、時刻が読めなくても消さない(二重に渡さない)
  }
  return {v:1,items,claimed};
};
// BEST記録と台帳をそろえる(足すだけで、消さない)。now は新しく足す実績の時刻。0 は「すでに取っていた(時刻は不明)」
// 返すもの … { ledger: 新しい台帳, added: 今回足した実績のid(新しく取れたものの一覧) }
const syncRhythmAchievementLedger = (ledger,bestRecords,{now=0}={}) => {
  const current=normalizeRhythmAchievementLedger(ledger),items={...current.items},added=[];
  const records=bestRecords&&typeof bestRecords==='object'&&!Array.isArray(bestRecords)?bestRecords:{};
  const at=rhythmAchievementTime(now);
  for(const songId of Object.keys(records)){
    const byDifficulty=records[songId];
    if(!byDifficulty||typeof byDifficulty!=='object')continue;
    for(const difficultyId of Object.keys(byDifficulty)){
      for(const kind of rhythmAchievedKinds(byDifficulty[difficultyId])){
        const id=rhythmAchievementId(songId,difficultyId,kind);
        if(items[id]||!parseRhythmAchievementId(id))continue;
        if(Object.keys(items).length>=RHYTHM_ACHIEVEMENT_LEDGER_MAX)break;
        items[id]={at};added.push(id);
      }
    }
  }
  return {ledger:{...current,items},added};
};
// ── 報酬 ──
// 報酬ルールの形: { id:'ルールの名前(英数字と _ -、40字まで。後から変えない)',
//   kinds:['fullCombo',…]|null, difficulties:['EXPERT',…]|null, songs:['曲のid',…]|null   … null は「すべて」
//   since:取った時刻(ms)の下限(省略=遡って配る。0=時刻不明のものは since を書くと対象外),
//   reward:{ type:'報酬の種類', amount:個数, … } }
// 例: { id:'fc-expert-beat-p', kinds:['fullCombo'], difficulties:['EXPERT','MASTER'], songs:null, reward:{ type:'beatP', amount:100 } }
// ★いまは報酬が決まっていないので空。ルールを足したら、渡す処理を RHYTHM_ACHIEVEMENT_GRANTERS[報酬の種類] へ足す(25-storage.jsx)
const RHYTHM_ACHIEVEMENT_REWARDS = Object.freeze([]);
const normalizeRhythmAchievementRules = list => {
  const seen=new Set(),out=[];
  const pick=(value,allowed)=>Array.isArray(value)?value.map(String).filter(item=>!allowed||allowed.includes(item)):null;
  for(const rule of Array.isArray(list)?list:[]){
    if(!rule||typeof rule!=='object')continue;
    const id=String(rule.id??'');
    if(!/^[A-Za-z0-9_-]{1,40}$/.test(id)||seen.has(id))continue;
    const reward=rule.reward;
    if(!reward||typeof reward!=='object'||typeof reward.type!=='string'||!reward.type||reward.type.length>30)continue;
    const kinds=rule.kinds==null?null:pick(rule.kinds,RHYTHM_ACHIEVEMENT_KIND_IDS);
    if(kinds&&!kinds.length)continue;   // 称号を絞ったのに1つも残らないルールは、すべてに効かせず捨てる
    seen.add(id);
    out.push({id,kinds,difficulties:rule.difficulties==null?null:pick(rule.difficulties),songs:rule.songs==null?null:pick(rule.songs),
      since:rhythmAchievementTime(rule.since),reward:{...reward}});
  }
  return out;
};
// 受け取り待ちの一覧(取れていて、報酬ルールに合い、まだ受け取っていないもの)。eligible(songId,difficultyId) が false の実績は数えない
// (公開していない曲・難易度。デバッグで取れた実績に報酬を出さないため)。並びは実績のid順 → ルールの並び順で、いつも同じ
const rhythmAchievementPending = (ledger,rules,eligible) => {
  const current=normalizeRhythmAchievementLedger(ledger),list=normalizeRhythmAchievementRules(rules),out=[];
  if(!list.length)return out;
  for(const achievementId of Object.keys(current.items).sort()){
    const parsed=parseRhythmAchievementId(achievementId);
    if(!parsed||(typeof eligible==='function'&&!eligible(parsed.songId,parsed.difficultyId)))continue;
    const at=current.items[achievementId].at;
    for(const rule of list){
      if(rule.kinds&&!rule.kinds.includes(parsed.kind))continue;
      if(rule.difficulties&&!rule.difficulties.includes(parsed.difficultyId))continue;
      if(rule.songs&&!rule.songs.includes(parsed.songId))continue;
      if(rule.since>0&&!(at>=rule.since))continue;
      const key=rhythmAchievementClaimKey(achievementId,rule.id);
      if(current.claimed[key])continue;
      out.push({key,achievementId,songId:parsed.songId,difficultyId:parsed.difficultyId,kind:parsed.kind,ruleId:rule.id,reward:{...rule.reward}});
    }
  }
  return out;
};
// </rhythm-achievement-ledger>
const pandoraBossBgmForBattle = (heroId, currentWave, enemyId) =>
  heroId === 'Pandora' && (enemyId === 'Moo' || currentWave === 10) ? 'pandora_boss' : null;
const eikiBossBgmForBattle = (heroId, currentWave, enemyId) =>
  heroId === 'Eiki' && (enemyId === 'Moo' || currentWave === 10) ? 'eiki_boss' : null;
// 既存の battle / dullahan / boss はチャレンジ用として維持し、保存済み設定との互換性を守る。
// 追加したモード別専用戦キーは、旧セーブでは従来その場面で使っていた dullahan / boss の選択を継承する。
const DEFAULT_BGM_ARRANGEMENT = Object.freeze({ flowerTrioStoryEvent:'original_event_01', beyondSameSkyStoryEvent:'original_event_01', desertCrownStoryEvent:'original_event_01', nejiWaIpponStoryEvent:'original_event_01', rhythmDungeonStoryEvent:'original_event_01', sparklingPinkStoryEvent:'melo_sparkling_pink_overture', kikiTwintailStoryEvent:'melo_seasons_of_a_little_plaza', erubinJoinStoryEvent:'original_event_01', rhythmGrandOpenEvent:'kaze_ga_soyogu', cardBattleIntroEvent:'atsu_cup_theme', cardCupStoryEvent:'melo_toriko', pandoraWingsStoryEvent:'melo_rebellion', kyukoJoinStoryEvent:'original_event_01', atsuJoinStoryEvent:'melo_against_my_own_shadow', tacticsTypesEvent:'original_event_01', rhythmHellStoryEvent:'melo_sheriruth', assistantChatStoryEvent:'close_to_your_heart_alt', title:'melo_heroes_horizon', home:'original_home', management:'original_profile', market:'original_market', temple:'original_fusion', trainingMenu:'original_home', trainingBoard:'original_home', battle:'original_battle', dullahan:'original_dullahan', boss:'original_boss', quickBattle:'original_battle', quickDullahan:'original_dullahan', quickMoo:'original_boss', proBattle:'original_pro_battle_01', proDullahan:'melo_dullahan_steel_ghost', proMoo:'original_pro_battle_02', extremeBattle:'ichika_battle', extremeDullahan:'melo_dullahan_clockwork', extremeMoo:'ichika_boss', speciesBattle:'original_battle', speciesDullahan:'original_dullahan', speciesMoo:'original_boss', tacticsIntroEvent:'close_to_your_heart_alt', tacticsBattle:'senjou_no_shippuu', tacticsMidBoss:'melo_the_city_beneath_the_comets', tacticsBoss:'makutsu_no_senritsu', autoBattle:'monster_hero_theme', autoVictoryJingle:'off', autoPostWaveBgm:'off', autoRepeatResultBgm:'off', clear:'ichika_clear', enhance:'original_enhance', result:'original_result', gameOver:'original_game_over', kikiIntro:'original_event_01', momosukeIntro:'six_eternel_remix', monbeatCupEvent:'kaze_ga_soyogu', symphonyEvent:'melo_mou_hitotsu_no_sekai_e', rhythmMultiEvent:'melo_haruka', masuCallEvent:'six_eternel',halloweenNightEvent:'melo_crazy_party_night_full', rhythmModeSelect:'pandora_boss_remix' });
// 設定欄を足したときに「前からある近い設定」を引き継ぐための対応表。
// 種族チャレンジの3枠はチャレンジと同じ曲から始めるので、まだ自分で選んでいない人には
// そのときのチャレンジの設定(自分で変えていればその曲)がそのまま入る
// BGMアレンジの「バトル」カテゴリに並ぶタブ。モードを足すたびにここへ1行足す。
// 種族チャレンジは一般公開するまで出さない(モードが見えていないのに設定欄だけあると、
// 何のための項目か分からないため)。曲そのものは公開前でもチャレンジと同じものが鳴る
const BGM_BATTLE_MODE_TABS = Object.freeze([
  { id:'challenge', label:'チャレンジ', items:[['battle','通常戦 BGM'],['dullahan','デュラハン戦 BGM'],['boss','ムー戦 BGM']] },
  { id:'quick', label:'クイック', items:[['quickBattle','通常戦 BGM'],['quickDullahan','デュラハン戦 BGM'],['quickMoo','ムー戦 BGM']] },
  { id:'pro', label:'プロ', items:[['proBattle','通常戦 BGM'],['proDullahan','デュラハン戦 BGM'],['proMoo','ムー戦 BGM']] },
  { id:'extreme', label:'極限', items:[['extremeBattle','通常戦 BGM'],['extremeDullahan','デュラハン戦 BGM'],['extremeMoo','ムー戦 BGM']] },
  ...(SPECIES_CHALLENGE_PUBLIC_RELEASE
    ? [{ id:'species', label:'種族', items:[['speciesBattle','通常戦 BGM'],['speciesDullahan','デュラハン戦 BGM'],['speciesMoo','ムー戦 BGM']] }]
    : []),
  // タクティクスは通常戦・中ボス戦・ボス戦の3枠。ほかのモードと同じ並びになった
  // (2026-09-21、通常戦の曲「戦場の疾風」を受け取ったため)。
  // ★WAVE9はデュラハンではなくスプラッターなので、呼び名は「中ボス戦」にする
  ...((TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE)
    ? [{ id:'tactics', label:'タクティクス', items:[['tacticsBattle','通常戦 BGM'],['tacticsMidBoss','中ボス戦 BGM'],['tacticsBoss','ボス戦 BGM']] }]
    : []),
]);
const BGM_ARRANGEMENT_LEGACY_FALLBACK = Object.freeze({ quickMoo:'boss', proDullahan:'dullahan', proMoo:'boss', extremeDullahan:'dullahan', extremeMoo:'boss', speciesBattle:'battle', speciesDullahan:'dullahan', speciesMoo:'boss' });
// プロモードの既定曲を専用曲へ変えたときの、一度きりの移行。
// この設定は起動のたびに全項目がそのまま保存されるため、既定値を書き換えるだけでは
// すでに遊んでいる人へ新しい曲が届かない。「まだ自分で選び直していない(以前の既定のまま)」
// ときだけ新しい既定へ入れ替え、自分で選んだ曲には触らない。
// 二重適用は専用フラグ(BGM_PRO_DEFAULT_MIGRATION_KEY)で防ぐ。
// 会話イベントごとのBGM設定名。イベントを足すときはここへ1行足せば、
// 通常再生・イベント回想の両方で同じ曲が鳴る(画面側の分岐を増やさない)
// 会話イベントのid → BGMの枠。枠を足したら DEFAULT_BGM_ARRANGEMENT にも既定曲を書く
// (既存プレイヤーの保存値には新しい枠が無いので、normalizeBgmArrangement が既定で埋める)
// rhythm_hell_story … 難易度 HELL のお話(2026-10-11)。既定は Sheriruth(社長の指定)。BGMアレンジの画面に枠を並べるのは HELL の公開のとき
// assistant_chat_story … 助手とおしゃべりのお話(2026-10-14)。既定はタクティクスの導入と同じ曲
// atsu_join_2026_10_22 … あつの加入のお話(2026-10-22)。既定は Against My Own Shadow(社長の指定)。BGMアレンジの画面に枠を並べるのはあつの公開のとき
// card_battle_intro_2026 … MFバトルカードのはじまりのお話(2026-10-26 公開)。既定は MF × ICHIKA MIX(社長「イベントBGM、MFいちかにして」)
// kiki_twintail_2026_11 … ききのツインテールのお話「イメチェン」(2026-11-20)。既定はお話の題材になった、ききの曲「僕たちのページは晴れ模様」。
//   このお話だけ枠の登録が漏れていて専用BGMが流れなかった(2026-11-20 実機報告を受けて追加)
// 会話イベントの台本で、その行までに書かれた最後の bgm:'<曲id>'。無ければ null(=会話イベントの曲のまま)。
// 曲の表(BGM_TRACKS)に無い id は使わない(2026-10-17 社長「途中で変わるのいいね」)
const eventScriptBgmAt = (script, step) => {
  if (!Array.isArray(script) || !script.length) return null;
  const last = Math.max(0, Math.min(Number.isInteger(step) ? step : 0, script.length - 1));
  let found = null;
  for (let i = 0; i <= last; i += 1) {
    const id = script[i] && script[i].bgm;
    // bgm:'default' … そこから会話イベントの曲(いつものお話の曲)へ戻す(2026-11-05 えるびんのお話。社長「モンヒロの世界に入ったら通常のイベントBGMに」)
    if (id === 'default') found = null;
    else if (typeof id === 'string' && BGM_TRACKS.some(t => t.id === id)) found = id;
  }
  return found;
};
const EVENT_BGM_FADE_MS = 800; // 会話イベントの途中で曲を替えるとき、今の曲を下げる長さ
const EVENT_BGM_SCENES = Object.freeze({ flower3_2026_ep1:'flowerTrioStoryEvent', flower3_2026_ep2:'flowerTrioStoryEvent', flower3_2026_ep3:'flowerTrioStoryEvent', flower3_2026_ep4:'flowerTrioStoryEvent', flower3_2026_ep5:'flowerTrioStoryEvent', flower3_2026_ep6:'flowerTrioStoryEvent', flower3_2026_ep7:'flowerTrioStoryEvent', flower3_2026_ep8:'flowerTrioStoryEvent', beyond_same_sky_story:'beyondSameSkyStoryEvent', desert_crown_story:'desertCrownStoryEvent', neji_wa_ippon_story:'nejiWaIpponStoryEvent', rhythm_dungeon_story_1:'rhythmDungeonStoryEvent',rhythm_dungeon_story_2:'rhythmDungeonStoryEvent',rhythm_dungeon_story_3:'rhythmDungeonStoryEvent',rhythm_dungeon_story_4:'rhythmDungeonStoryEvent',rhythm_dungeon_story_5:'rhythmDungeonStoryEvent', sparkling_pink_kiki_story:'sparklingPinkStoryEvent', kiki_twintail_2026_11:'kikiTwintailStoryEvent', erubin_join_2026_11:'erubinJoinStoryEvent', rhythm_grand_open_teaser:'rhythmGrandOpenEvent', rhythm_grand_open:'rhythmGrandOpenEvent', card_battle_intro_2026:'cardBattleIntroEvent', card_cup_2026_10_31:'cardCupStoryEvent', pandora_wings_2026_ep1:'pandoraWingsStoryEvent',pandora_wings_2026_ep2:'pandoraWingsStoryEvent',pandora_wings_2026_ep3:'pandoraWingsStoryEvent',pandora_wings_2026_ep4:'pandoraWingsStoryEvent',pandora_wings_2026_ep5:'pandoraWingsStoryEvent',pandora_wings_2026_ep6:'pandoraWingsStoryEvent',pandora_wings_2026_ep7:'pandoraWingsStoryEvent',pandora_wings_2026_ep8:'pandoraWingsStoryEvent', kyuko_join_2026_10_22:'kyukoJoinStoryEvent', atsu_join_2026_10_22:'atsuJoinStoryEvent', tactics_types:'tacticsTypesEvent', kiki_intro:'kikiIntro', rhythm_hell_story:'rhythmHellStoryEvent', assistant_chat_story:'assistantChatStoryEvent', momosuke_intro:'momosukeIntro', monbeat_cup_2026_09:'monbeatCupEvent', monbeat_cup_2026_09_thanks:'monbeatCupEvent', symphony_2026_09_17:'symphonyEvent', symphony_2026_09_17_thanks:'symphonyEvent', tactics_intro:'tacticsIntroEvent', beat_point_always_2026_09_24:'monbeatCupEvent', rhythm_six_lane_2026_09_26:'monbeatCupEvent', beat_point_up_2026_09_28:'monbeatCupEvent', rhythm_multi_friends_2026_10_03:'rhythmMultiEvent', rhythm_masu_call_2026_10_07:'masuCallEvent', halloween_night_2026_part1:'halloweenNightEvent', raid_jack_howto_2026_10_04:'halloweenNightEvent', raid_jack_rhythm_story_2026_10_06:'halloweenNightEvent', raid_jack_story_1b:'halloweenNightEvent', raid_jack_story_2:'halloweenNightEvent', raid_jack_story_3:'halloweenNightEvent', raid_jack_story_4:'halloweenNightEvent', raid_jack_story_5:'halloweenNightEvent', raid_jack_story_6:'halloweenNightEvent', raid_jack_ending_cleared:'halloweenNightEvent', raid_jack_ending_notcleared:'halloweenNightEvent' });
const BGM_PRO_DEFAULT_MIGRATION_KEY = 'mh_bgm_pro_default_migrated_v1';
const BGM_PRO_PREVIOUS_DEFAULTS = Object.freeze({ proBattle:'original_battle', proDullahan:'original_dullahan', proMoo:'original_boss' });
// 既定曲を入れ替えたときの移行のしかたは毎回同じ(「以前の既定のままの枠だけ新しい既定へ」)なので、
// 中身は1か所にまとめ、対象の表と二重適用フラグだけを回ごとに分ける
const migrateBgmDefaults = (arrangement, previousDefaults) => {
  const next = { ...arrangement };
  let changed = false;
  Object.entries(previousDefaults).forEach(([scene, previousDefault]) => {
    if (next[scene] !== previousDefault) return; // 自分で選び直していれば触らない
    const nextDefault = DEFAULT_BGM_ARRANGEMENT[scene];
    if (!nextDefault || nextDefault === previousDefault) return;
    next[scene] = nextDefault;
    changed = true;
  });
  return { changed, arrangement: changed ? next : arrangement };
};
const migrateProBgmDefaults = (arrangement) => migrateBgmDefaults(arrangement, BGM_PRO_PREVIOUS_DEFAULTS);
// デュラハン戦の曲を足したときの、一度きりの移行。
// クイックのデュラハン・ムーとプロのデュラハンだけ既定が変わる。
// プロのぶんは上の移行で original_pro_battle_01 になっているので、そこからの入れ替えになる。
const BGM_DULLAHAN_DEFAULT_MIGRATION_KEY = 'mh_bgm_dullahan_default_migrated_v1';
const BGM_DULLAHAN_PREVIOUS_DEFAULTS = Object.freeze({ quickDullahan:'original_dullahan', quickMoo:'original_boss', proDullahan:'original_pro_battle_01' });
const migrateDullahanBgmDefaults = (arrangement) => migrateBgmDefaults(arrangement, BGM_DULLAHAN_PREVIOUS_DEFAULTS);
// クイックと極限の既定曲を入れ替えたときの、一度きりの移行。
// 以前の既定のままの枠だけを新しい既定へ移し、自分で選んだ曲は残す。
const BGM_QUICK_EXTREME_DEFAULT_MIGRATION_KEY = 'mh_bgm_quick_extreme_default_migrated_v1';
const BGM_QUICK_EXTREME_PREVIOUS_DEFAULTS = Object.freeze({
  quickBattle: 'ichika_battle',
  quickDullahan: 'melo_dullahan_clockwork',
  quickMoo: 'ichika_boss',
  extremeBattle: 'original_battle',
  extremeDullahan: 'original_dullahan',
  extremeMoo: 'original_boss'
});
const migrateQuickExtremeBgmDefaults = arrangement => migrateBgmDefaults(arrangement, BGM_QUICK_EXTREME_PREVIOUS_DEFAULTS);
// タイトルの既定を2期のテーマソング HEROES' HORIZON へ替えたときの、一度きりの移行(2026-12-26 社長 r1223-892)。
// 前の既定(Monster Hero -Another-)のまま保存されている人だけを移す。ほかの曲を選んでいる人は触らない。
// 移したあとで -Another- を選び直した人は、印があるので二度と動かない(バックアップから戻しても、印も一緒に戻る)。
const BGM_TITLE_DEFAULT_MIGRATION_KEY = 'mh_bgm_title_default_migrated_v1';
const BGM_TITLE_PREVIOUS_DEFAULTS = Object.freeze({ title: 'monster_hero_theme_alt' });
const migrateTitleBgmDefault = arrangement => migrateBgmDefaults(arrangement, BGM_TITLE_PREVIOUS_DEFAULTS);
const BGM_TOGGLE_SCENES = new Set(['autoVictoryJingle','autoPostWaveBgm','autoRepeatResultBgm']);
// イベントのあいだだけ変わる「初期の曲」(2026-10-04・ユーザー指示「ハロウィンイベント関連はこの曲をイベント時のみデフォルトに変更。
// MB管理もデフォルトに変更」)。設定は保存せず、**鳴らす瞬間だけ**差し替える(保存値には触らない。イベントが終われば元の曲へ戻る)。
//   scene … BGMアレンジの場面 / track … 差し替える曲 / replaces … この曲のままのときだけ差し替える(= 設定を変えていない人)
//   campaignId … このキャンペーンの開催中だけ差し替える。書かない場面は常に差し替える(ハロウィン・ナイトのお話の場面は
//   第5部が閉幕の時刻に出るので、期間の内外を見ない)。見るたびに数え直す(CLAUDE.md ⑥-4)
const BGM_EVENT_DEFAULT_OVERRIDES = Object.freeze([
  Object.freeze({ scene:'halloweenNightEvent', track:'melo_crazy_party_night_full', replaces:Object.freeze(['melo_crazy_party_night']) }),
  Object.freeze({ scene:'management', track:'melo_crazy_party_night_full', replaces:Object.freeze(['original_profile']), campaignId:'halloween_night_2026' }),
]);
const bgmArrangementWithEventDefault = (arrangement, scene, nowMs = Date.now()) => {
  const value = arrangement ? arrangement[scene] : undefined;
  const rule = BGM_EVENT_DEFAULT_OVERRIDES.find(item => item.scene === scene);
  if (!rule || !rule.replaces.includes(value) || !BGM_TRACK_BY_ID[rule.track]) return value;
  if (rule.campaignId) {
    const campaign = typeof rhythmEventPointCampaignAt === 'function' ? rhythmEventPointCampaignAt(nowMs) : null;
    if (!campaign || campaign.id !== rule.campaignId) return value;
  }
  return rule.track;
};
const normalizeBgmArrangement = value => Object.fromEntries(Object.entries(DEFAULT_BGM_ARRANGEMENT).map(([scene, fallback]) => {
  const saved = value?.[scene];
  if (BGM_TOGGLE_SCENES.has(scene)) return [scene, saved === 'on' || saved === 'off' ? saved : fallback];
  if (BGM_TRACK_BY_ID[saved]) return [scene, saved];
  const legacySaved = value?.[BGM_ARRANGEMENT_LEGACY_FALLBACK[scene]];
  return [scene, BGM_TRACK_BY_ID[legacySaved] ? legacySaved : fallback];
}));


// 画面テーマ(2026-09-30・ユーザー要望「他画面もハロウィン仕様に」「画面の種類ごとに細かく」「11月になったら自動でクラシックへ」)。
// 画面の種類ごとに 'auto'(おまかせ) / 'halloween' / 'classic' を選ぶ。保存は新しいキー mh_screen_theme_v1 に
// { menu, market, temple, battle, rhythm } の形で持つ。タイトルとホームの絵は既存の mh_title_art / mh_home_art のまま。
// ★'auto' は見るたびに今の時刻で決める(読み込み時に1回だけ決めると、開きっぱなしの端末で11月になっても戻らない)
const SCREEN_THEME_STORAGE_KEY = 'mh_screen_theme_v1';
// 2026-11-01 0:15 社長「全部4:00にして」: ハロウィン・ナイトのイベントの終わり(HALLOWEEN_NIGHT_END_AT・data/rhythm-event.js)と同じ時刻にそろえる。
//   前は 11/1 0:00 で、トップ・ホームの絵だけ先に戻り、イベント(4:00 まで)とずれていた
const SCREEN_THEME_HALLOWEEN_UNTIL = Date.parse(typeof HALLOWEEN_NIGHT_END_AT === 'string' ? HALLOWEEN_NIGHT_END_AT : '2026-11-01T04:00:00+09:00');
const SCREEN_THEME_CHOICES = [
  { id: 'auto', label: 'おまかせ' },
  { id: 'halloween', label: 'ハロウィン' },
  { id: 'classic', label: 'クラシック' },
];
const SCREEN_THEME_CATEGORIES = [
  { id: 'menu', label: 'メニュー画面', desc: '設定・ミッション・ギフト・図鑑・M/B管理など' },
  { id: 'market', label: 'マーケット', desc: 'マーケット' },
  { id: 'temple', label: '神殿', desc: '神殿と、マスモンの再生・合体・転生など' },
  // バトルとモンヒロビートは、見やすさを1画面ずつ確かめてから出す(ready:false のあいだは設定に並べず、クラシックのまま)
  { id: 'battle', label: 'モンヒロバトル', desc: 'バトル選択・バトル中・リザルト' },
  { id: 'rhythm', label: 'モンヒロビート', desc: '曲選び・演奏画面' },
];
const SCREEN_THEME_READY_CATEGORIES = SCREEN_THEME_CATEGORIES.filter(category => category.ready !== false);
// いまの画面に出すテーマ('halloween' / 'classic')。まだ仕上げていない種類はクラシック
const screenThemeFor = (screenTheme, category, now = Date.now()) => SCREEN_THEME_READY_CATEGORIES.some(c => c.id === category) ? resolveScreenTheme(screenTheme && screenTheme[category], now) : 'classic';
const resolveScreenTheme = (value, now = Date.now()) => value === 'halloween' || value === 'classic' ? value : (now < SCREEN_THEME_HALLOWEEN_UNTIL ? 'halloween' : 'classic');
const normalizeScreenThemeChoice = value => SCREEN_THEME_CHOICES.some(choice => choice.id === value) ? value : 'auto';
const normalizeScreenTheme = value => Object.fromEntries(SCREEN_THEME_CATEGORIES.map(category => [category.id, normalizeScreenThemeChoice(value && typeof value === 'object' ? value[category.id] : null)]));
// いま描いている画面(gameState)がどの種類か
const SCREEN_THEME_BATTLE_STATES = new Set(['BATTLE','BATTLE_TUTORIAL','BATTLE_MENU','BATTLE_MODE_SELECT','BATTLE_SYSTEM_SELECT','BATTLE_DIFFICULTY_SELECT','EXTREME_DIFFICULTY_SELECT','SPECIES_CHALLENGE_SELECT','BATTLE_SCORE_RANKING','PICK_HERO','PICK_ALLY','PICK_SLOT','PICK_TEACHING','PICK_PRO_ALLIES','REWARD_PICK','UPGRADE_SKILL','WAVE_RESULT','CHAMPION','QUICK_GROWTH','QUICK_JOIN','SKIP_PICK','SKIP_RESULT','AUTO_SETTINGS']);
const SCREEN_THEME_TEMPLE_STATES = new Set(['TEMPLE','MASU_REGENERATION','MASU_REGENERATION_DETAIL','MASU_DONATION','MASU_OFFERING','MASU_FUSION','MASU_REBIRTH','MASU_REINCARNATE','MASU_TRANSCENDENCE','MASU_SOUL_RANK','MASU_SOUL_TRAITS','MASU_ENHANCE','MASU_TRANSCEND_ENHANCE','MASU_AUTO_ENHANCE']);
const screenThemeCategory = (gameState, rhythmOpen = false) => {
  if (rhythmOpen || String(gameState || '').startsWith('RHYTHM_')) return 'rhythm';
  if (SCREEN_THEME_BATTLE_STATES.has(gameState)) return 'battle';
  if (gameState === 'BREEDER_MARKET') return 'market';
  if (SCREEN_THEME_TEMPLE_STATES.has(gameState)) return 'temple';
  return 'menu';
};

// タイトル画像アレンジ。設定の「タイトル画像アレンジ」から選ぶ(2026-09-30・ユーザー要望)。
// 保存は新しいキー mh_title_art に id だけを持つ。無い・知らない id のときは既定(いちばん新しい絵)。
// 起動直後の先読み(index.html)もこのキーを読むので、キー名と id は変えない。
// squareSrc は縦横比がほぼ正方形の画面、wideSrc は横長の画面に出す絵。無い絵は縦の絵を切り抜いて出す
const TITLE_ART_STORAGE_KEY = 'mh_title_art';
// クリスマス(r1125-061・社長 2026-11-25): from〜until はクリスマスのイベント(RAID_XMAS_START_AT・RAID_XMAS_EVENT.endAt)と同じ。
//   from より前は選択肢にも出さない(titleArtOptionsAt)。おまかせは from〜until のあいだだけクリスマス、そのあとはクラシック。
//   自分で選んだ人は until のあとも選んだまま。期間は見るたびに時刻で決める(保存しない)。★index.html の先読みも同じ時刻を持っている
const TITLE_ART_XMAS_FROM = () => Date.parse(typeof RAID_XMAS_START_AT === 'string' ? RAID_XMAS_START_AT : '2026-11-28T10:00:00+09:00');
const TITLE_ART_XMAS_UNTIL = () => Date.parse(typeof RAID_XMAS_EVENT === 'object' && RAID_XMAS_EVENT && typeof RAID_XMAS_EVENT.endAt === 'string' ? RAID_XMAS_EVENT.endAt : '2026-12-31T04:00:00+09:00');
// お正月(r1226-127・132・136 社長 2026-12-26): タイトルとホームで同じ期間。決まりはクリスマスと同じ(from より前は選択肢にも出さない・
//   おまかせは from〜until のあいだだけ・自分で選んだ人は until のあとも選んだまま)。クリスマスが終わる 12/31 4:00 から 1/1 0:00 までは、ふだんの絵。
//   ★index.html の先読み(tools/site-source.html の newyearFrom・newyearUntil)も同じ時刻を持っている
const NEWYEAR_ART_FROM = () => Date.parse('2027-01-01T00:00:00+09:00');
const NEWYEAR_ART_UNTIL = () => Date.parse('2027-01-08T04:00:00+09:00');
const newyearArtOpenAt = (now = Date.now()) => now >= NEWYEAR_ART_FROM() && now < NEWYEAR_ART_UNTIL();
// shapeOnly:true の絵は、画面の形(横長・四角)に合う絵が無い間、その形の画面ではふだんの絵を出す(窓口 2026-12-26。縦の絵を真ん中に置くと、両脇がぼかしになって見劣りするため)。
//   wideSrc・squareSrc を足せば、その形でもこの絵が出る。★index.html の先読みは TITLE_ARTS_SHAPE_ONLY
// 'broad'(横長と四角のあいだ・4:3 のタブレットの横)は、broadWide:true の絵だけ横長の絵を使う。四角の絵だと、この形では上が切れて顔が隠れるため。ほかの絵は四角のまま
const artKindFor = (option, shape) => shape === true ? 'wide' : shape === 'broad' ? (option && option.broadWide && option.wideSrc ? 'wide' : 'square') : shape;
const artShownIdFor = (options, id, shape, now) => {
  const option = options.find(item => item.id === id), kind = artKindFor(option, shape);
  return option && option.shapeOnly && ((kind === 'wide' && !option.wideSrc) || (kind === 'square' && !option.squareSrc)) ? resolveScreenTheme('auto', now) : id;
};
const TITLE_ART_OPTIONS = [
  { id: 'newyear', label: 'お正月', desc: '初日の出の石段。モッチーたちが晴れ着でお出迎え', src: 'data/images/title-screen-newyear.jpg', squareSrc: 'data/images/title-screen-newyear-square.jpg', wideSrc: 'data/images/title-screen-newyear-wide.jpg', shapeOnly: true, broadWide: true, from: NEWYEAR_ART_FROM },
  { id: 'xmas', label: 'クリスマス', desc: '雪の夜の広場。モッチーたちがクリスマスの装いでお出迎え', src: 'data/images/title-screen-xmas.jpg', squareSrc: 'data/images/title-screen-xmas-square.jpg', wideSrc: 'data/images/title-screen-xmas-wide.jpg', from: TITLE_ART_XMAS_FROM },
  { id: 'halloween', label: 'ハロウィン', desc: '月夜のお城とかぼちゃ。モッチーたちが仮装してお出迎え', src: 'data/images/title-screen-halloween.jpg', squareSrc: 'data/images/title-screen-halloween-square.jpg', wideSrc: 'data/images/title-screen-halloween-wide.jpg' },
  { id: 'classic', label: 'クラシック', desc: 'これまでのタイトル画面', src: 'data/images/title-screen-clean.jpg' },
];
// 'auto'(おまかせ)は季節に合わせる(SCREEN_THEME_HALLOWEEN_UNTIL まではハロウィン、そのあとはクラシック)
const DEFAULT_TITLE_ART = 'auto';
const normalizeTitleArt = value => value === 'auto' || TITLE_ART_OPTIONS.some(option => option.id === value) ? value : DEFAULT_TITLE_ART;
// 選択肢に出す絵(from より前の絵は出さない)。保存の読み方(normalizeTitleArt)は全部の id を受ける
const titleArtAvailable = (option, now = Date.now()) => !!option && (typeof option.from !== 'function' || now >= option.from());
const titleArtOptionsAt = (now = Date.now()) => TITLE_ART_OPTIONS.filter(option => titleArtAvailable(option, now));
const titleArtXmasOpenAt = (now = Date.now()) => now >= TITLE_ART_XMAS_FROM() && now < TITLE_ART_XMAS_UNTIL();
const titleArtAuto = (now = Date.now()) => titleArtXmasOpenAt(now) ? 'xmas' : newyearArtOpenAt(now) ? 'newyear' : resolveScreenTheme('auto', now);
const resolveTitleArt = (value, now = Date.now()) => {
  const v = normalizeTitleArt(value);
  if (v === 'auto') return titleArtAuto(now);
  // まだ出していない絵が入っていたら(時計を戻した等)、おまかせと同じに決める
  return titleArtAvailable(TITLE_ART_OPTIONS.find(option => option.id === v), now) ? v : titleArtAuto(now);
};
// 画面の縦横比から、出す絵の形を決める。縦長(941x1672 = 0.56)・ほぼ正方形(1354x1162 = 1.17)・横長(1672x941 = 1.78)の3枚のうち、
// 比が近いほうを選ぶ(境目は、隣り合う2枚の比の相乗平均。0.81 と 1.44。1.25〜1.44 は 'broad' = 四角の絵か、broadWide の絵なら横長)。折りたたみの横開きの内側(約0.9)は「ほぼ正方形」になる
// ★index.html の先読みも同じ境目を持っている。変えるときは両方そろえる
const titleArtShapeOf = (width, height) => {
  const ratio = Number(width) > 0 && Number(height) > 0 ? width / height : 0.5;
  return ratio < 0.81 ? 'portrait' : ratio < 1.25 ? 'square' : ratio < 1.44 ? 'broad' : 'wide';
};
// 画面の形まで見て、実際に出る絵の id
const titleArtShownId = (value, shape = 'portrait', now = Date.now()) => artShownIdFor(TITLE_ART_OPTIONS, resolveTitleArt(value, now), shape, now);
const titleArtSrc = (value, shape = 'portrait') => {
  const option = TITLE_ART_OPTIONS.find(item => item.id === titleArtShownId(value, shape));
  const kind = artKindFor(option, shape);
  if (kind === 'wide' && option.wideSrc) return option.wideSrc;
  if (kind === 'square' && option.squareSrc) return option.squareSrc;
  return option.src;
};

// ホーム画面の背景アレンジ(2026-09-30・ユーザー要望)。タイトル画像アレンジと同じ作り。
// 保存は新しいキー mh_home_art に id だけ。
// squareSrc は縦横比がほぼ正方形の画面、wideSrc は横長の画面に出す絵。無い絵は縦の絵を切り抜いて出す
// (正方形の絵はクラシックだけ。2026-11-17・タブレット縦で両脇にぼかしの帯が出ていたため)
const HOME_ART_STORAGE_KEY = 'mh_home_art';
// クリスマス(r1125-059・社長 2026-11-25): from〜until は、クリスマスのイベント(RAID_XMAS_START_AT・RAID_XMAS_EVENT.endAt)と同じ。
//   from より前は選択肢にも出さない(homeArtOptionsAt)。おまかせは from〜until のあいだだけクリスマス、そのあとはクラシック。
//   自分で選んだ人は until のあとも選んだまま。期間は見るたびに時刻で決める(保存しない)
const HOME_ART_XMAS_FROM = () => Date.parse(typeof RAID_XMAS_START_AT === 'string' ? RAID_XMAS_START_AT : '2026-11-28T10:00:00+09:00');
const HOME_ART_XMAS_UNTIL = () => Date.parse(typeof RAID_XMAS_EVENT === 'object' && RAID_XMAS_EVENT && typeof RAID_XMAS_EVENT.endAt === 'string' ? RAID_XMAS_EVENT.endAt : '2026-12-31T04:00:00+09:00');
const HOME_ART_OPTIONS = [
  { id: 'newyear', label: 'お正月', desc: '初日の出と雪景色。門松としめ縄で飾った村の広場', src: 'data/images/home-background-newyear.jpg', squareSrc: 'data/images/home-background-newyear-square.jpg', wideSrc: 'data/images/home-background-newyear-wide.jpg', shapeOnly: true, from: NEWYEAR_ART_FROM },
  { id: 'xmas', label: 'クリスマス', desc: '雪の夜、イルミネーションがきらめく村の広場', src: 'data/images/home-background-xmas.jpg', squareSrc: 'data/images/home-background-xmas-square.jpg', wideSrc: 'data/images/home-background-xmas-wide.jpg', from: HOME_ART_XMAS_FROM },
  { id: 'halloween', label: 'ハロウィン', desc: 'かぼちゃの灯りがともる、月夜の村の広場', src: 'data/images/home-background-halloween.jpg', wideSrc: 'data/images/home-background-halloween-wide.jpg' },
  { id: 'classic', label: 'クラシック', desc: 'これまでの村の広場', src: 'data/images/home-background.jpg', squareSrc: 'data/images/home-background-square.jpg', wideSrc: 'data/images/home-background-wide.jpg' },
];
const DEFAULT_HOME_ART = 'auto';
const normalizeHomeArt = value => value === 'auto' || HOME_ART_OPTIONS.some(option => option.id === value) ? value : DEFAULT_HOME_ART;
// 選択肢に出す絵(from より前の絵は出さない)。保存の読み方(normalizeHomeArt)は全部の id を受ける
const homeArtAvailable = (option, now = Date.now()) => !!option && (typeof option.from !== 'function' || now >= option.from());
const homeArtOptionsAt = (now = Date.now()) => HOME_ART_OPTIONS.filter(option => homeArtAvailable(option, now));
const homeArtXmasOpenAt = (now = Date.now()) => now >= HOME_ART_XMAS_FROM() && now < HOME_ART_XMAS_UNTIL();
const homeArtAuto = (now = Date.now()) => homeArtXmasOpenAt(now) ? 'xmas' : newyearArtOpenAt(now) ? 'newyear' : resolveScreenTheme('auto', now);
const resolveHomeArt = (value, now = Date.now()) => {
  const v = normalizeHomeArt(value);
  if (v === 'auto') return homeArtAuto(now);
  // まだ出していない絵が入っていたら(時計を戻した等)、おまかせと同じに決める
  return homeArtAvailable(HOME_ART_OPTIONS.find(option => option.id === v), now) ? v : homeArtAuto(now);
};
const homeArtShownId = (value, shape = 'portrait', now = Date.now()) => artShownIdFor(HOME_ART_OPTIONS, resolveHomeArt(value, now), shape, now);
// 形('portrait' / 'square' / 'wide')から出す絵を決める。形の境目は HOME の場面側(69-screen-home.jsx)が決める。
// 昔の呼び方(真偽値)も受ける: 真なら横長(60-app.jsx の先読みがこの形)
const homeArtSrc = (value, shape = 'portrait') => {
  const option = HOME_ART_OPTIONS.find(item => item.id === homeArtShownId(value, shape));
  const kind = artKindFor(option, shape);
  if (kind === 'wide' && option.wideSrc) return option.wideSrc;
  if (kind === 'square' && option.squareSrc) return option.squareSrc;
  return option.src;
};
const homeArtIsWide = (value, shape = false) => { const kind = shape === true ? 'wide' : shape; return kind === 'wide' && !!HOME_ART_OPTIONS.find(item => item.id === homeArtShownId(value, kind)).wideSrc; };
const homeArtIsSquare = (value, shape = 'portrait') => { const kind = shape === true ? 'wide' : shape; return kind === 'square' && !!HOME_ART_OPTIONS.find(item => item.id === homeArtShownId(value, kind)).squareSrc; };
