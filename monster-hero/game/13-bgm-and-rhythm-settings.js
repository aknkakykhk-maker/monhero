const BGM_TRACKS = [{
  id: 'original_title',
  name: 'タイトルテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-title-theme.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'title'
}, {
  id: 'monster_hero_theme',
  name: 'Monster Hero',
  creator: 'オリジナル',
  src: 'audio/bgm-monster-hero-theme.mp3',
  gain: 1,
  loop: true
}, {
  id: 'monster_hero_theme_alt',
  name: 'Monster Hero -Another-',
  creator: 'オリジナル',
  src: 'audio/bgm-monster-hero-theme-alt.mp3',
  gain: 1,
  loop: true
}, {
  id: 'original_home',
  name: 'HOMEテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-title.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'home'
}, {
  id: 'original_home_2',
  name: 'モンヒロサクセス ホーム',
  creator: 'オリジナル',
  src: 'audio/bgm-home-2.mp3',
  gain: 1,
  loop: true
}, {
  id: 'monsuc_training',
  name: 'モンヒロサクセス トレーニング',
  creator: 'オリジナル',
  src: 'audio/bgm-monsuc-training.mp3',
  gain: 1,
  loop: true
}, {
  id: 'monsuc_rest',
  name: 'モンヒロサクセス 休養',
  creator: 'オリジナル',
  src: 'audio/bgm-monsuc-rest.mp3',
  gain: 1,
  loop: true
}, {
  id: 'monsuc_cup',
  name: 'モンヒロサクセス 大会',
  creator: 'オリジナル',
  src: 'audio/bgm-monsuc-cup.mp3',
  gain: 1,
  loop: true
}, {
  id: 'monsuc_menu',
  name: 'モンヒロサクセス メイン',
  creator: 'オリジナル',
  src: 'audio/bgm-monsuc-menu.mp3',
  gain: 1,
  loop: true
}, {
  id: 'monsuc_win',
  name: 'モンヒロサクセス 勝利(1回だけ)',
  creator: 'オリジナル',
  src: 'audio/bgm-monsuc-win.mp3',
  gain: 1,
  loop: false
}, {
  id: 'monsuc_lose',
  name: 'モンヒロサクセス 敗北(1回だけ)',
  creator: 'オリジナル',
  src: 'audio/bgm-monsuc-lose.mp3',
  gain: 1,
  loop: false
}, {
  id: 'original_prep',
  name: '強化テーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-menu.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'prep'
}, {
  id: 'original_battle',
  name: 'バトルテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-battle.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'battle'
}, {
  id: 'original_boss',
  name: 'ボステーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-boss.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'boss'
}, {
  id: 'original_dullahan',
  name: 'デュラハンテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-dullahan.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'dullahan'
}, {
  id: 'original_game_over',
  name: 'ゲームオーバーテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-game-over.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'gameOver'
}, {
  id: 'original_fusion',
  name: '合体テーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-fusion.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'fusion'
}, {
  id: 'original_enhance',
  name: '強化画面テーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-enhance.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'enhance'
}, {
  id: 'original_result',
  name: 'リザルトテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-result.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'result'
}, {
  id: 'original_market',
  name: 'マーケットテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-market.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'market'
}, {
  id: 'original_profile',
  name: 'プロフィールテーマ',
  creator: 'オリジナル',
  src: 'audio/bgm-profile.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'profile'
}, {
  id: 'ichika_home',
  name: 'ホームテーマ by いちか',
  creator: 'いちか',
  src: 'audio/bgm-home-ichika.mp3',
  gain: 1,
  loop: true
}, {
  id: 'ichika_battle',
  name: 'バトルテーマ by いちか',
  creator: 'いちか',
  src: 'audio/bgm-battle-ichika.mp3',
  gain: 1,
  loop: true
}, {
  id: 'ichika_boss',
  name: 'ボステーマ by いちか',
  creator: 'いちか',
  src: 'audio/bgm-boss-ichika.mp3',
  gain: 1,
  loop: true
}, {
  id: 'ichika_clear',
  name: 'クリアテーマ by いちか',
  creator: 'いちか',
  src: 'audio/bgm-clear-ichika.mp3',
  gain: 1,
  loop: true,
  legacyKey: 'clear'
}, {
  id: 'original_event_01',
  name: 'イベントBGM 1',
  creator: 'オリジナル',
  src: 'audio/bgm-event-01.mp3',
  gain: 1,
  loop: true
}, {
  id: 'original_event_02',
  name: 'イベントBGM 2',
  creator: 'オリジナル',
  src: 'audio/bgm-event-02.mp3',
  gain: 1,
  loop: true
}, {
  id: 'senjou_no_shippuu',
  name: '戦場の疾風',
  creator: 'オリジナル',
  src: 'audio/bgm-senjou-no-shippuu.mp3',
  gain: 1,
  loop: true
}, {
  id: 'makutsu_no_senritsu',
  name: '魔窟の旋律',
  creator: 'オリジナル',
  src: 'audio/bgm-makutsu-no-senritsu.mp3',
  gain: 1,
  loop: true
}, {
  id: 'original_pro_battle_01',
  name: 'プロ戦闘BGM 1',
  creator: 'オリジナル',
  src: 'audio/bgm-pro-battle-01.mp3',
  gain: 1,
  loop: true
}, {
  id: 'original_pro_battle_02',
  name: 'プロ戦闘BGM 2',
  creator: 'オリジナル',
  src: 'audio/bgm-pro-battle-02.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dullahan_clockwork',
  name: '呪われた騎士の時計仕掛け',
  creator: 'オリジナル',
  src: 'audio/bgm-dullahan-clockwork.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_toriko',
  name: 'トリコ',
  creator: 'オリジナル',
  src: 'audio/bgm-toriko.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_4u_hitasura',
  name: '4U ～ひたすら～',
  creator: 'オリジナル',
  src: 'audio/bgm-4u-hitasura.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_kindan_no_resistance',
  name: '禁断のレジスタンス',
  creator: 'オリジナル',
  src: 'audio/bgm-kindan-no-resistance.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_crossing_field',
  name: 'crossing field',
  creator: 'オリジナル',
  src: 'audio/bgm-crossing-field.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_nothing_without_you',
  name: 'Nothing Without You',
  creator: 'オリジナル',
  src: 'audio/bgm-nothing-without-you.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_freedom_dive',
  name: 'FREEDOM DiVE↓',
  creator: 'オリジナル',
  src: 'audio/bgm-freedom-dive.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_the_city_beneath_the_comets',
  name: 'The City Beneath the Comets short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-the-city-beneath-the-comets.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_the_city_beneath_the_comets_full',
  name: 'The City Beneath the Comets',
  creator: 'オリジナル',
  src: 'audio/bgm-the-city-beneath-the-comets-full.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_mou_hitotsu_no_sekai_e',
  name: 'もう1つの世界へ',
  creator: 'ドラ',
  src: 'audio/bgm-mou-hitotsu-no-sekai-e.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_only_my_railgun',
  name: 'only my railgun',
  creator: 'オリジナル',
  src: 'audio/bgm-only-my-railgun.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_big_bridge_no_shitou',
  name: 'ビッグブリッヂの死闘',
  creator: 'オリジナル',
  src: 'audio/bgm-big-bridge-no-shitou.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_rising_hope',
  name: 'Rising Hope',
  creator: 'オリジナル',
  src: 'audio/bgm-rising-hope.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_haruka',
  name: 'ハルカ',
  creator: 'オリジナル',
  src: 'audio/bgm-haruka.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_stay_with_me_short',
  name: 'Stay With Me ～Locked Fate～ short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-stay-with-me-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_kiki_issen_short',
  name: '綺季一閃 ～花雪に舞う詠姫～ short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-kiki-issen-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_crazy_party_night',
  name: 'Crazy Party Night ～ぱんぷきんの逆襲～',
  creator: 'オリジナル',
  src: 'audio/bgm-crazy-party-night.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_crazy_party_night_full',
  name: 'Crazy Party Night ～ぱんぷきんの逆襲～ full',
  creator: 'オリジナル',
  src: 'audio/bgm-crazy-party-night-full.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_kiss_mystery',
  name: 'Kissからはじまるミステリー',
  creator: 'オリジナル',
  src: 'audio/bgm-kiss-mystery.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_kiss_mystery_short',
  name: 'Kissからはじまるミステリー short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-kiss-mystery-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dear_santa',
  name: 'Dear Santa',
  creator: 'オリジナル',
  src: 'audio/bgm-dear-santa.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dear_santa_short',
  name: 'Dear Santa short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-dear-santa-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_winter_fall',
  name: 'winter fall',
  creator: 'オリジナル',
  src: 'audio/bgm-winter-fall.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_winter_fall_short',
  name: 'winter fall short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-winter-fall-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_glass_crown',
  name: 'Glass Crown',
  creator: 'オリジナル',
  src: 'audio/bgm-glass-crown.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_glass_crown_short',
  name: 'Glass Crown short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-glass-crown-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_reason',
  name: 'Reason',
  creator: 'オリジナル',
  src: 'audio/bgm-reason.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_reason_short',
  name: 'Reason short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-reason-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_three_y_three_s',
  name: '3y3s',
  creator: 'オリジナル',
  src: 'audio/bgm-three-y-three-s.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_paranoia_revolution',
  name: 'PARANOiA Revolution',
  creator: 'CLIMAX of MAXX 360',
  src: 'audio/bgm-paranoia-revolution.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_nnrt',
  name: 'NNRT',
  creator: 'オリジナル',
  src: 'audio/bgm-nnrt.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_thunderbolt',
  name: 'Thunderbolt',
  creator: 'オリジナル',
  src: 'audio/bgm-thunderbolt.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_almagest',
  name: 'Almagest',
  creator: 'オリジナル',
  src: 'audio/bgm-almagest.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_coconatsu',
  name: 'ココ☆ナツ',
  creator: 'オリジナル',
  src: 'audio/bgm-coconatsu.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_sweet_trap',
  name: 'Sweet trap or spicy bullet',
  creator: 'きゅうこ',
  src: 'audio/bgm-sweet-trap.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_sweet_trap_short',
  name: 'Sweet trap or spicy bullet short ver.',
  creator: 'きゅうこ',
  src: 'audio/bgm-sweet-trap-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_neji_wa_ippon',
  name: 'ネジは1本',
  creator: 'イッサ博士',
  src: 'audio/bgm-neji-wa-ippon.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_datte_sukidamon',
  name: 'だって、すきだもん…',
  creator: 'オリジナル',
  src: 'audio/bgm-datte-sukidamon.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_matane_no_atode',
  name: '「またね」のあとで',
  creator: 'オリジナル',
  src: 'audio/bgm-matane-no-atode.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_make_room',
  name: 'MAKE ROOM',
  creator: 'メロソ',
  src: 'audio/bgm-make-room.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_mu_itsuwari_no_gaika',
  name: 'MŪ：偽りの凱歌',
  creator: 'オリジナル',
  src: 'audio/bgm-mu-itsuwari-no-gaika.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_the_kiosk_beat',
  name: 'the kiosk beat',
  creator: 'オリジナル',
  src: 'audio/bgm-the-kiosk-beat.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_emerald_rush',
  name: 'Emerald Rush',
  creator: 'オリジナル',
  src: 'audio/bgm-emerald-rush.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_wrath_of_the_thorn_king',
  name: 'Wrath of the Thorn King「茨の王の怒り」',
  creator: 'オリジナル',
  src: 'audio/bgm-wrath-of-the-thorn-king.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_monster',
  name: 'Monster',
  creator: 'オリジナル',
  src: 'audio/bgm-monster.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_monster_short',
  name: 'Monster short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-monster-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_anima',
  name: 'ANiMA',
  creator: 'オリジナル',
  src: 'audio/bgm-anima.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_journey',
  name: 'Journey',
  creator: 'DECO*27',
  src: 'audio/bgm-journey.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_sheriruth',
  name: 'Sheriruth',
  creator: 'Team Grimoire',
  src: 'audio/bgm-sheriruth.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_grievous_lady',
  name: 'Grievous Lady',
  creator: 'Team Grimoire vs Laur',
  src: 'audio/bgm-grievous-lady.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_against_my_own_shadow',
  name: 'Against My Own Shadow',
  creator: 'オリジナル',
  src: 'audio/bgm-against-my-own-shadow.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_rose',
  name: 'ROSE',
  creator: 'HANA',
  src: 'audio/bgm-rose.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_rose_short',
  name: 'ROSE short ver.',
  creator: 'HANA',
  src: 'audio/bgm-rose-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_sad_song',
  name: 'SAD SONG',
  creator: 'オリジナル',
  src: 'audio/bgm-sad-song.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_sad_song_short',
  name: 'SAD SONG short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-sad-song-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_toward_the_stars_short',
  name: 'Toward the Stars, Paradise or Truth short ver.',
  creator: 'hitoyakyuko',
  src: 'audio/bgm-toward-the-stars-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_black_shout',
  name: 'BLACK SHOUT',
  creator: 'Roselia',
  src: 'audio/bgm-black-shout.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_light_player',
  name: 'light player',
  creator: 'school food punishment',
  src: 'audio/bgm-light-player.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_light_player_short',
  name: 'light player short ver.',
  creator: 'school food punishment',
  src: 'audio/bgm-light-player-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_tsuki_ga_michiru_mae_ni',
  name: '月が満ちる前に',
  creator: 'Fuki Commune',
  src: 'audio/bgm-tsuki-ga-michiru-mae-ni.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_rebellion',
  name: 'Rebellion ～Beyond the Lock～',
  creator: 'オリジナル',
  src: 'audio/bgm-rebellion.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_rebellion_short',
  name: 'Rebellion ～Beyond the Lock～ short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-rebellion-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_altar_world_tree',
  name: 'Altar of the World Tree, Beneath the White Night',
  creator: '仙夜玖子',
  src: 'audio/bgm-altar-world-tree.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_altar_world_tree_short',
  name: 'Altar of the World Tree, Beneath the White Night short ver.',
  creator: '仙夜玖子',
  src: 'audio/bgm-altar-world-tree-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_evans',
  name: 'Evans',
  creator: 'DJ YOSHITAKA',
  src: 'audio/bgm-evans.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_humanoid',
  name: 'ヒューマノイド',
  creator: 'ZUTOMAYO',
  src: 'audio/bgm-humanoid.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_lamia',
  name: 'LAMIA',
  creator: 'BlackY',
  src: 'audio/bgm-lamia.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_saudade',
  name: 'サウダージ',
  creator: 'ポルノグラフィティ',
  src: 'audio/bgm-saudade.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_saudade_short',
  name: 'サウダージ short ver.',
  creator: 'ポルノグラフィティ',
  src: 'audio/bgm-saudade-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_megalovania_sans',
  name: 'メガロバニア（サンズ戦）',
  creator: 'ねるかめちゃん',
  src: 'audio/bgm-megalovania-sans.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_megalovania_smash',
  name: 'MEGALOVANIA（スマブラver）',
  creator: '暇人[もちゃ]',
  src: 'audio/bgm-megalovania-smash.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_departure',
  name: 'departure!',
  creator: '小野正利',
  src: 'audio/bgm-departure.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_departure_short',
  name: 'departure! short ver.',
  creator: '小野正利',
  src: 'audio/bgm-departure-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_rpg',
  name: 'RPG',
  creator: 'school food punishment',
  src: 'audio/bgm-rpg.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_rpg_short',
  name: 'RPG short ver.',
  creator: 'school food punishment',
  src: 'audio/bgm-rpg-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_midnight_studio',
  name: 'Midnight Studio',
  creator: 'music studio 9 for 5',
  src: 'audio/bgm-midnight-studio.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_midnight_studio_short',
  name: 'Midnight Studio short ver.',
  creator: 'music studio 9 for 5',
  src: 'audio/bgm-midnight-studio-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_hopes_and_dreams',
  name: 'Hopes and Dreams',
  creator: 'Toby Fox',
  src: 'audio/bgm-hopes-and-dreams.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_hopes_and_dreams_short',
  name: 'Hopes and Dreams short ver.',
  creator: 'Toby Fox',
  src: 'audio/bgm-hopes-and-dreams-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_sparkling_pink_overture',
  name: 'Sparkling Pink Overture',
  creator: 'オリジナル',
  src: 'audio/bgm-sparkling-pink-overture.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_seasons_of_a_little_plaza',
  name: '僕たちのページは晴れ模様',
  creator: 'きき',
  src: 'audio/bgm-seasons-of-a-little-plaza.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_eiyuu_no_akashi',
  name: '英雄の証',
  creator: 'オリジナル',
  src: 'audio/bgm-eiyuu-no-akashi.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_eiyuu_no_akashi_milktea',
  name: '英雄の証（ミラクル☆ミルクティ版）',
  creator: 'オリジナル',
  src: 'audio/bgm-eiyuu-no-akashi-milktea.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_gourmet_race_64',
  name: 'グルメレース 64 ver.',
  creator: '石川淳',
  src: 'audio/bgm-gourmet-race-64.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_gourmet_race_dx',
  name: 'グルメレース DX ver.',
  creator: '石川淳',
  src: 'audio/bgm-gourmet-race-dx.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dr_wily_stage_1',
  name: 'Dr.WILY STAGE 1',
  creator: 'Takashi Tateishi',
  src: 'audio/bgm-dr-wily-stage-1.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dr_wily_stage_1_okkussenman',
  name: 'Dr.WILY STAGE 1（おっくせんまん版）',
  creator: 'ゴム',
  src: 'audio/bgm-dr-wily-stage-1-okkussenman.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_erfolg',
  name: 'Erfolg',
  creator: '浜渦正志',
  src: 'audio/bgm-erfolg.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_erfolg_piano',
  name: 'Erfolg（ピアノ ver.）',
  creator: '浜渦正志',
  src: 'audio/bgm-erfolg-piano.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_amakakeru_tsubasa',
  name: '天翔る翼',
  creator: '浜渦正志',
  src: 'audio/bgm-amakakeru-tsubasa.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_beyond_the_same_sky',
  name: 'Beyond the Same Sky',
  creator: 'あつ × みゅあ',
  src: 'audio/bgm-beyond-the-same-sky.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_beyond_the_same_sky_short',
  name: 'Beyond the Same Sky short ver.',
  creator: 'あつ × みゅあ',
  src: 'audio/bgm-beyond-the-same-sky-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_desert_crown',
  name: 'Desert Crown',
  creator: 'えるびん',
  src: 'audio/bgm-desert-crown.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_brand_new_sky',
  name: 'BRAND NEW SKY',
  creator: 'オリジナル',
  src: 'audio/bgm-brand-new-sky.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_zenbu_hissatsuwaza',
  name: '全部必殺技でつ( `･ω･)',
  creator: 'オリジナル',
  src: 'audio/bgm-zenbu-hissatsuwaza.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_walkure',
  name: 'ワルキューレ',
  creator: 'ALHAMBRA',
  src: 'audio/bgm-walkure.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_walkure_short',
  name: 'ワルキューレ short ver.',
  creator: 'ALHAMBRA',
  src: 'audio/bgm-walkure-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_kimimachi_loop',
  name: 'きみ待ち♡ループ',
  creator: 'オリジナル',
  src: 'audio/bgm-kimimachi-loop.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_tsuki_ga_michiru_mae_ni_short',
  name: '月が満ちる前に short ver.',
  creator: 'Fuki Commune',
  src: 'audio/bgm-tsuki-ga-michiru-mae-ni-short.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dullahan_clockwork_alt',
  name: '呪われた騎士の時計仕掛け -Another-',
  creator: 'オリジナル',
  src: 'audio/bgm-dullahan-clockwork-alt.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dullahan_steel_ghost',
  name: '鋼鉄の亡霊',
  creator: 'オリジナル',
  src: 'audio/bgm-dullahan-steel-ghost.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_dullahan_steel_ghost_alt',
  name: '鋼鉄の亡霊 -Another-',
  creator: 'オリジナル',
  src: 'audio/bgm-dullahan-steel-ghost-alt.mp3',
  gain: 1,
  loop: true
}, {
  id: 'pandora_boss',
  name: 'Stay With Me ～Locked Fate～',
  creator: 'オリジナル',
  src: 'audio/bgm-pandora-boss.mp3',
  gain: 1,
  loop: true
}, {
  id: 'eiki_boss',
  name: '綺季一閃 ～花雪に舞う詠姫～',
  creator: 'オリジナル',
  src: 'audio/綺季一閃_～花雪に舞う詠姫～.mp3',
  gain: 1,
  loop: true
}, {
  id: 'atsu_cup_theme',
  name: 'MF × ICHIKA MIX',
  creator: 'オリジナル',
  src: 'audio/bgm-atsu-cup-theme.mp3'
}, {
  id: 'six_eternel',
  name: 'SIX ÉTERNEL ―愛はひとつじゃない―',
  creator: 'オリジナル',
  src: 'audio/bgm-six-eternel.mp3',
  gain: 1,
  loop: true
}, {
  id: 'six_eternel_remix',
  name: 'SIX ÉTERNEL ドパガキリミックス',
  creator: 'オリジナル',
  src: 'audio/bgm-six-eternel-remix.mp3',
  gain: 1,
  loop: true
}, {
  id: 'six_eternel_beat',
  name: 'SIX ÉTERNEL（ショート）',
  creator: 'オリジナル',
  src: 'audio/bgm-six-eternel-beat.mp3',
  gain: 1,
  loop: true
}, {
  id: 'six_eternel_remix_beat',
  name: 'SIX ÉTERNEL ドパガキリミックス（ショート）',
  creator: 'オリジナル',
  src: 'audio/bgm-six-eternel-remix-beat.mp3',
  gain: 1,
  loop: true
}, {
  id: 'pandora_boss_beat',
  name: 'Stay With Me ～Locked Fate～（ショート）',
  creator: 'オリジナル',
  src: 'audio/bgm-pandora-boss-beat.mp3',
  gain: 1,
  loop: true
}, {
  id: 'eiki_boss_beat',
  name: '綺季一閃 ～花雪に舞う詠姫～（ショート）',
  creator: 'オリジナル',
  src: 'audio/bgm-eiki-boss-beat.mp3',
  gain: 1,
  loop: true
}, {
  id: 'kaze_ga_soyogu',
  name: '風がそよぐ場所',
  creator: 'オリジナル',
  src: 'audio/bgm-kaze-ga-soyogu-basho.mp3',
  gain: 1,
  loop: true
}, {
  id: 'close_to_your_heart',
  name: 'Close To Your Heart',
  creator: 'オリジナル',
  src: 'audio/bgm-close-to-your-heart.mp3',
  gain: 1,
  loop: true
}, {
  id: 'close_to_your_heart_alt',
  name: 'Close To Your Heart -BGM-',
  creator: 'オリジナル',
  src: 'audio/bgm-close-to-your-heart-alt.mp3',
  gain: 1,
  loop: true
}, {
  id: 'eiki_boss_remix',
  name: '綺季一閃 ～花雪に舞う詠姫～ battle remix',
  creator: 'オリジナル',
  src: 'audio/bgm-eiki-boss-remix.mp3',
  gain: 1,
  loop: true
}, {
  id: 'pandora_boss_remix',
  name: 'Stay With Me ～Locked Fate～ remix',
  creator: 'オリジナル',
  src: 'audio/bgm-pandora-boss-remix.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_battle_5',
  name: 'Battle #5',
  creator: 'オリジナル',
  src: 'audio/bgm-battle-5.mp3',
  gain: 1,
  loop: true
}, {
  id: 'melo_battle_5_short',
  name: 'Battle #5 short ver.',
  creator: 'オリジナル',
  src: 'audio/bgm-battle-5-short.mp3',
  gain: 1,
  loop: true
}];
const BGM_PROTO_TRACKS = Object.freeze([{
  id: 'melo_sheriruth_proto',
  name: 'Sheriruth 試作',
  creator: 'Team Grimoire',
  src: 'audio/bgm-sheriruth-proto.mp3',
  gain: 1,
  loop: true
}]);
const BGM_UNRELEASED_TRACKS = Object.freeze([]);
const BGM_TRACK_BY_ID = Object.fromEntries(BGM_TRACKS.map(track => [track.id, track]));
const BGM_TRACK_LISTED_FROM = Object.freeze({
  melo_battle_5: '2026-11-28T10:00:00+09:00',
  melo_battle_5_short: '2026-11-28T10:00:00+09:00',
  melo_kiss_mystery_short: '2026-11-28T10:00:00+09:00',
  melo_dear_santa: '2026-11-28T10:00:00+09:00',
  melo_dear_santa_short: '2026-11-28T10:00:00+09:00',
  melo_winter_fall: '2026-11-28T10:00:00+09:00',
  melo_winter_fall_short: '2026-11-28T10:00:00+09:00'
});
const bgmTrackListed = (track, nowMs = Date.now()) => {
  const id = track && track.id;
  if (!id) return false;
  const from = BGM_TRACK_LISTED_FROM[id];
  if (!from) return true;
  const ms = Date.parse(from);
  return Number.isFinite(ms) && Number(nowMs) >= ms;
};
const bgmListedTracks = (nowMs = Date.now()) => BGM_TRACKS.filter(track => bgmTrackListed(track, nowMs));
BGM_PROTO_TRACKS.forEach(track => {
  if (!BGM_TRACK_BY_ID[track.id]) BGM_TRACK_BY_ID[track.id] = track;
});
BGM_UNRELEASED_TRACKS.forEach(track => {
  if (!BGM_TRACK_BY_ID[track.id]) BGM_TRACK_BY_ID[track.id] = track;
});
const BGM_TRACK_BY_KEY = Object.fromEntries(BGM_TRACKS.filter(track => track.legacyKey).map(track => [track.legacyKey, track]));
const rhythmSongTrack = song => BGM_TRACK_BY_ID[song?.bgmTrackId] || null;
const RHYTHM_SETTINGS_KEY = 'mh_rhythm_settings_v1';
const RHYTHM_SELECT_VIEW_KEY = 'mh_rhythm_select_v1';
const RHYTHM_LAST_DIFFICULTY_KEY = 'mh_rhythm_last_difficulty_v1';
const normalizeRhythmLastDifficulty = value => typeof value === 'string' && RHYTHM_DEMO_DIFFICULTY_IDS.includes(value) ? value : '';
const RHYTHM_SORT_ORDERS = Object.freeze([Object.freeze({
  id: 'added',
  label: '入手順',
  note: '追加された順。いつも同じ並びになります'
}), Object.freeze({
  id: 'level',
  label: '難易度順',
  note: 'いま選んでいる難易度のLv.が低い順'
}), Object.freeze({
  id: 'name',
  label: '名前順',
  note: '曲名のあいうえお・アルファベット順'
}), Object.freeze({
  id: 'length',
  label: '長さ順',
  note: '曲が短い順。軽く1曲遊びたいときに'
})]);
const RHYTHM_SORT_IDS = Object.freeze(RHYTHM_SORT_ORDERS.map(item => item.id));
const RHYTHM_GENRES = Object.freeze([Object.freeze({
  id: 'all',
  label: 'ALL',
  note: '遊べる曲を全部'
}), Object.freeze({
  id: 'boss',
  label: 'ボス曲',
  note: 'ノーツの流れが変わる仕掛けのある曲など、とくに手ごわい曲',
  tag: 'boss'
}), Object.freeze({
  id: 'event',
  label: 'イベント',
  note: 'いま開催しているイベントの対象曲',
  whileEvent: true
}), Object.freeze({
  id: 'favorite',
  label: 'お気に入り',
  note: '♡を付けた曲',
  favorite: true
})]);
const RHYTHM_SONG_GENRE_TAGS = Object.freeze({
  sheriruth: Object.freeze(['boss']),
  grievous_lady: Object.freeze(['boss']),
  evans: Object.freeze(['boss']),
  lamia: Object.freeze(['boss']),
  three_y_three_s: Object.freeze(['boss']),
  humanoid: Object.freeze(['boss']),
  freedom_dive: Object.freeze(['boss']),
  paranoia_revolution: Object.freeze(['boss']),
  nnrt: Object.freeze(['boss']),
  anima: Object.freeze(['boss']),
  thunderbolt: Object.freeze(['boss']),
  almagest: Object.freeze(['boss']),
  mu_itsuwari_no_gaika: Object.freeze(['boss'])
});
const rhythmSongGenreTags = song => {
  const tags = song && RHYTHM_SONG_GENRE_TAGS[song.songId];
  return Array.isArray(tags) && tags.length ? tags : ['original'];
};
const RHYTHM_FAVORITES_MAX = 200;
const RHYTHM_GENRE_IDS = Object.freeze(RHYTHM_GENRES.map(item => item.id));
const DEFAULT_RHYTHM_SELECT_VIEW = Object.freeze({
  sort: 'added',
  desc: false,
  noticeOpen: true,
  noticeOpenShort: false,
  noticeTouched: false,
  genre: 'all',
  favorites: Object.freeze([])
});
const RHYTHM_NOTICE_FOLD_PLAYED_SONGS = 5;
const normalizeRhythmSelectView = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const genre = RHYTHM_GENRE_IDS.includes(source.genre) ? source.genre : source.eventOnly === true ? 'event' : DEFAULT_RHYTHM_SELECT_VIEW.genre;
  return {
    sort: RHYTHM_SORT_IDS.includes(source.sort) ? source.sort : DEFAULT_RHYTHM_SELECT_VIEW.sort,
    desc: typeof source.desc === 'boolean' ? source.desc : DEFAULT_RHYTHM_SELECT_VIEW.desc,
    noticeOpen: typeof source.noticeOpen === 'boolean' ? source.noticeOpen : DEFAULT_RHYTHM_SELECT_VIEW.noticeOpen,
    noticeOpenShort: typeof source.noticeOpenShort === 'boolean' ? source.noticeOpenShort : DEFAULT_RHYTHM_SELECT_VIEW.noticeOpenShort,
    noticeTouched: source.noticeTouched === true,
    genre,
    favorites: Array.isArray(source.favorites) ? [...new Set(source.favorites.filter(id => typeof id === 'string' && id.length > 0 && id.length <= 80))].slice(0, RHYTHM_FAVORITES_MAX) : []
  };
};
const RHYTHM_NOTE_SPEED_MIN = 1;
const RHYTHM_NOTE_SPEED_MAX = 12;
const RHYTHM_NOTE_SPEED_STEP = .1;
const RHYTHM_BEST_RECORDS_KEY = 'mh_rhythm_best_v1';
const RHYTHM_BEST_RECORDS_V2_KEY = 'mh_rhythm_best_v2';
const RHYTHM_BEST_CHART_RESET_KEY = 'mh_rhythm_best_chart_reset_v1';
const rhythmBestChartResetId = (songId, difficultyId) => {
  const tag = typeof rhythmChartResetTag === 'function' ? rhythmChartResetTag(songId, difficultyId) : null;
  return tag ? `${songId}|${difficultyId}|${tag}` : null;
};
const normalizeRhythmBestChartResets = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return Object.fromEntries(Object.entries(source).filter(([id, record]) => /^[a-z0-9_]{1,80}\|[A-Z][A-Z0-9_]{0,23}\|[a-z0-9]{1,8}$/.test(id) && record && typeof record === 'object' && !Array.isArray(record)).map(([id, record]) => [id, normalizeRhythmBestRecord(record)]));
};
const rhythmBestRecordsWithChartResets = (records, resets) => {
  const out = {
      ...records
    },
    clean = normalizeRhythmBestChartResets(resets);
  if (typeof RHYTHM_CHART_RESETS === 'undefined') return out;
  Object.keys(RHYTHM_CHART_RESETS).forEach(pair => {
    const [songId, difficultyId] = pair.split('|');
    if (!out[songId] || !Object.prototype.hasOwnProperty.call(out[songId], difficultyId)) return;
    const id = rhythmBestChartResetId(songId, difficultyId);
    if (!id) return;
    out[songId] = {
      ...out[songId],
      [difficultyId]: normalizeRhythmBestRecord(clean[id])
    };
    RHYTHM_BEST_LEGACY_SHOWN.delete(`${songId}|${difficultyId}`);
  });
  return out;
};
const RHYTHM_BEST_LEGACY_SHOWN = new Set();
const rhythmBestRecordsWithLegacyMarks = (current, legacy) => {
  const now = normalizeRhythmBestRecords(current),
    old = normalizeRhythmBestRecords(legacy);
  RHYTHM_BEST_LEGACY_SHOWN.clear();
  Object.keys(now).forEach(songId => {
    Object.keys(now[songId] || {}).forEach(diff => {
      const a = now[songId][diff],
        b = old?.[songId]?.[diff];
      if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return;
      if (Number(b.bestScore) > Number(a.bestScore) || !(Number(a.bestScore) > 0) && b.played === true) {
        now[songId][diff] = {
          ...b,
          played: b.played || a.played === true,
          clear: b.clear || a.clear === true,
          fullCombo: b.fullCombo || a.fullCombo === true,
          allExcellent: b.allExcellent || a.allExcellent === true,
          allMarvelous: b.allMarvelous || a.allMarvelous === true
        };
        if (Number(b.bestScore) > 0) RHYTHM_BEST_LEGACY_SHOWN.add(`${songId}|${diff}`);
        return;
      }
      now[songId][diff] = {
        ...a,
        played: a.played || b.played === true,
        clear: a.clear || b.clear === true,
        fullCombo: a.fullCombo || b.fullCombo === true,
        allExcellent: a.allExcellent || b.allExcellent === true,
        allMarvelous: a.allMarvelous || b.allMarvelous === true
      };
    });
  });
  return now;
};
const rhythmBestShowsLegacy = (songId, difficultyId) => RHYTHM_BEST_LEGACY_SHOWN.has(`${songId}|${difficultyId}`);
const RHYTHM_DUNGEON_BARE_BEST_KEY = 'mh_rhythm_dungeon_bare_best_v1';
const RHYTHM_DUNGEON_BARE_SHOWN = new Set();
const rhythmDungeonBareChartTag = (songId, difficultyId) => {
  const tag = typeof rhythmChartResetTag === 'function' ? rhythmChartResetTag(songId, difficultyId) : '';
  return typeof tag === 'string' ? tag : '';
};
const normalizeRhythmDungeonBareBest = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const out = {
    v1: {},
    v2: {}
  };
  for (const ver of ['v1', 'v2']) {
    const songs = source[ver] && typeof source[ver] === 'object' && !Array.isArray(source[ver]) ? source[ver] : {};
    for (const [songId, byDiff] of Object.entries(songs)) {
      if (!songId || songId.length > 80 || !byDiff || typeof byDiff !== 'object' || Array.isArray(byDiff)) continue;
      for (const [diff, rec] of Object.entries(byDiff)) {
        if (!/^[A-Z][A-Z0-9_]{0,23}$/.test(diff) || !rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
        const n = normalizeRhythmBestRecord(rec);
        if (!n.played) continue;
        (out[ver][songId] || (out[ver][songId] = {}))[diff] = {
          ...n,
          chart: typeof rec.chart === 'string' ? rec.chart.slice(0, 40) : ''
        };
      }
    }
  }
  return out;
};
const rhythmDungeonBareBestMerge = (store, version, songId, difficultyId, bare) => {
  const next = normalizeRhythmDungeonBareBest(store);
  if (!bare || typeof bare !== 'object' || typeof songId !== 'string' || typeof difficultyId !== 'string') return next;
  const ver = version === 2 ? 'v2' : 'v1',
    tag = rhythmDungeonBareChartTag(songId, difficultyId);
  const prev = next[ver]?.[songId]?.[difficultyId];
  const base = prev && prev.chart === tag ? prev : null;
  (next[ver][songId] || (next[ver][songId] = {}))[difficultyId] = {
    ...mergeRhythmBestRecord(base, bare),
    chart: tag
  };
  return next;
};
const rhythmBestRecordsWithDungeonBare = (records, store, version) => {
  const now = normalizeRhythmBestRecords(records),
    bare = normalizeRhythmDungeonBareBest(store)[version === 2 ? 'v2' : 'v1'];
  RHYTHM_DUNGEON_BARE_SHOWN.clear();
  for (const songId of Object.keys(now)) {
    for (const diff of Object.keys(now[songId] || {})) {
      const a = now[songId][diff],
        b = bare?.[songId]?.[diff];
      if (!a || !b || b.chart !== rhythmDungeonBareChartTag(songId, diff)) continue;
      const marks = {
        played: true,
        clear: a.clear || b.clear === true,
        fullCombo: a.fullCombo || b.fullCombo === true,
        allExcellent: a.allExcellent || b.allExcellent === true,
        allMarvelous: a.allMarvelous || b.allMarvelous === true
      };
      if (Number(b.bestScore) > Number(a.bestScore)) {
        const {
          chart,
          ...rec
        } = b;
        now[songId][diff] = {
          ...rec,
          ...marks,
          maxCombo: Math.max(Number(a.maxCombo) || 0, Number(b.maxCombo) || 0)
        };
        RHYTHM_DUNGEON_BARE_SHOWN.add(`${songId}|${diff}`);
        RHYTHM_BEST_LEGACY_SHOWN.delete(`${songId}|${diff}`);
      } else now[songId][diff] = {
        ...a,
        ...marks
      };
    }
  }
  return now;
};
const rhythmBestShowsDungeon = (songId, difficultyId) => RHYTHM_DUNGEON_BARE_SHOWN.has(`${songId}|${difficultyId}`);
const RHYTHM_RANKING_PENDING_KEY = 'mh_rhythm_rank_pending_v1';
const RHYTHM_RANKING_PENDING_MAX = 20;
const RHYTHM_EFFECT_LEVELS = Object.freeze(['NORMAL', 'LOW', 'LIGHT', 'MINIMAL']);
const rhythmEffectRank = amount => {
  const index = RHYTHM_EFFECT_LEVELS.indexOf(amount);
  return index < 0 ? RHYTHM_EFFECT_LEVELS.indexOf(DEFAULT_RHYTHM_SETTINGS.effectAmount) : index;
};
const rhythmEffectAtMost = (amount, level) => rhythmEffectRank(amount) >= RHYTHM_EFFECT_LEVELS.indexOf(level);
const RHYTHM_COMBO_MILESTONE_STEP = 100;
const RHYTHM_COMBO_TIER_STEPS = Object.freeze([10, 30, 50, 100, 200, 300, 500]);
const rhythmComboTier = combo => {
  const value = Number(combo);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return RHYTHM_COMBO_TIER_STEPS.reduce((tier, step) => value >= step ? tier + 1 : tier, 0);
};
const RHYTHM_COMBO_TIER_SCALES = Object.freeze([1, 1.08, 1.16, 1.26, 1.36, 1.46, 1.56, 1.66]);
const rhythmComboTierScale = tier => {
  const index = Math.trunc(Number(tier) || 0);
  return RHYTHM_COMBO_TIER_SCALES[Math.max(0, Math.min(RHYTHM_COMBO_TIER_SCALES.length - 1, index))];
};
const rhythmLifeState = life => {
  const ratio = rhythmLifeRatio(life);
  if (ratio <= 0) return 'down';
  if (ratio <= .25) return 'danger';
  if (ratio <= .5) return 'caution';
  return 'ok';
};
const RHYTHM_TIMING_OFFSET_MAX_MS = 100;
const RHYTHM_TIMING_OFFSET_STEP_MS = 1;
const RHYTHM_MONSTER_EFFECT_LABELS = Object.freeze([['NORMAL', '多め'], ['LIGHT', '標準'], ['OFF', '少なめ'], ['NONE', '最小']]);
const RHYTHM_MONSTER_EFFECT_LEVELS = Object.freeze(RHYTHM_MONSTER_EFFECT_LABELS.map(([id]) => id));
const rhythmMonsterEffectRank = level => {
  const index = RHYTHM_MONSTER_EFFECT_LEVELS.indexOf(level);
  return index < 0 ? RHYTHM_MONSTER_EFFECT_LEVELS.indexOf(DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect) : index;
};
const rhythmMonsterEffectAtMost = (level, limit) => rhythmMonsterEffectRank(level) >= RHYTHM_MONSTER_EFFECT_LEVELS.indexOf(limit);
const RHYTHM_COMBO_OPACITY_MIN = 30;
const RHYTHM_COMBO_OPACITY_MAX = 100;
const RHYTHM_COMBO_OPACITY_STEP = 10;
const RHYTHM_LIFE_SIZE_MIN = 100;
const RHYTHM_LIFE_SIZE_MAX = 200;
const RHYTHM_LIFE_SIZE_STEP = 10;
const RHYTHM_JUDGMENT_LINE_HEIGHT_MIN = 4;
const RHYTHM_JUDGMENT_LINE_HEIGHT_MAX = 50;
const RHYTHM_JUDGMENT_LINE_HEIGHT_STEP = 2;
const RHYTHM_COMBO_SIZE_MIN = 70;
const RHYTHM_COMBO_SIZE_MAX = 150;
const RHYTHM_COMBO_SIZE_STEP = 10;
const RHYTHM_LANE_GLOW_LABELS = Object.freeze([['NORMAL', '標準'], ['LOW', '控えめ'], ['NONE', 'なし']]);
const RHYTHM_ROAD_WIDTH_LABELS = Object.freeze([['WIDE', '広い'], ['STANDARD', 'ふつう'], ['NARROW', '細い']]);
const RHYTHM_ROAD_DEPTH_LABELS = Object.freeze([['NORMAL', 'いまの'], ['DEEP', '深い']]);
const RHYTHM_SKY_RISE_MODES = Object.freeze(['NOW', 'OLD']);
const RHYTHM_SKY_RISE_TYPE_LABELS = Object.freeze([['A', 'タイプA'], ['B', 'タイプB']]);
const RHYTHM_SKY_RISE_TYPES = Object.freeze(RHYTHM_SKY_RISE_TYPE_LABELS.map(([id]) => id));
const RHYTHM_SKY_SLIDE_COLOR_LABELS = Object.freeze([['HEIGHT', '空中・地上で色分け'], ['HAND', '左右の手で色分け']]);
const RHYTHM_SKY_SLIDE_COLORS = Object.freeze(RHYTHM_SKY_SLIDE_COLOR_LABELS.map(([id]) => id));
const RHYTHM_SKY_SLIDE_COLOR_NOTES = Object.freeze({
  HEIGHT: '空中を通る所は桃、地上を通る所は青になります。',
  HAND: '左手で取る帯は青、右手で取る帯は桃になります（前の見た目）。'
});
const RHYTHM_SKY_RISE_TYPE_NOTES = Object.freeze({
  A: '道の奥から出て、手前へ来るにつれてだんだん空の高さへ上がります。',
  B: '少し遅れて、画面の上から空の高さで出てきます。'
});
const RHYTHM_EFFECT_LABELS = Object.freeze([['NORMAL', '最大'], ['LOW', '多め'], ['LIGHT', '標準'], ['MINIMAL', '最小']]);
const RHYTHM_TAP_LIGHT_MODES = Object.freeze(['AUTO', 'ALWAYS']);
const RHYTHM_TAP_LIGHT_LABELS = Object.freeze([['AUTO', 'おまかせ'], ['ALWAYS', 'いつも出す']]);
const rhythmTapLightOnly = settings => !!settings && (settings.effectAmount === 'MINIMAL' && settings.lightweightMode !== true || settings.tapLight === 'ALWAYS' && (settings.lightweightMode === true || settings.effectAmount === 'MINIMAL'));
const RHYTHM_FRAME_RATE_MODES = Object.freeze(['POWER_SAVE', 'DEVICE']);
const RHYTHM_FRAME_RATE_LABELS = Object.freeze([['POWER_SAVE', '省電力'], ['DEVICE', '端末に合わせる']]);
const RHYTHM_RENDER_QUALITY_MODES = Object.freeze(['AUTO', 'HIGH', 'STANDARD', 'SAVE']);
const RHYTHM_RENDER_QUALITY_LABELS = Object.freeze([['AUTO', '自動'], ['HIGH', '高'], ['STANDARD', '標準'], ['SAVE', '省電力']]);
const RHYTHM_NOTE_DRAW_MODES = Object.freeze(['AUTO', 'STANDARD', 'LIGHT']);
const RHYTHM_NOTE_DRAW_LABELS = Object.freeze([['AUTO', '自動'], ['STANDARD', 'Canvas'], ['LIGHT', 'WebGL']]);
const RHYTHM_RENDER_QUALITY_STEPS = Object.freeze(['HIGH', 'STANDARD', 'SAVE']);
const RHYTHM_AUTO_QUALITY_WINDOW_MS = 3000;
const RHYTHM_AUTO_QUALITY_MIN_FRAMES = 5;
const RHYTHM_AUTO_QUALITY_SLOW_RATIO = .08;
const rhythmEffectiveRenderQuality = (quality, autoLevel) => quality === 'AUTO' ? RHYTHM_RENDER_QUALITY_STEPS.includes(autoLevel) ? autoLevel : 'HIGH' : quality;
const rhythmRenderQualityCap = (quality, highCap) => quality === 'SAVE' ? 1 : quality === 'STANDARD' ? Math.min(highCap, 1.5) : highCap;
const RHYTHM_STAGE_EFFECTS = Object.freeze(['LIVE', 'VIVID', 'CALM', 'SIMPLE']);
const RHYTHM_LOOK_PRESETS = Object.freeze([{
  id: 'LIGHT',
  label: '軽さ優先',
  image: 'images/rhythm-look/look-light-v2.jpg',
  values: {
    effectAmount: 'MINIMAL',
    stageEffect: 'SIMPLE',
    roadFx: false,
    judgmentFx: false,
    noteMotionFx: false,
    comboMilestoneFx: false,
    noteBloom: false,
    climaxFx: false
  }
}, {
  id: 'STANDARD',
  label: '標準',
  image: 'images/rhythm-look/look-standard-v2.jpg',
  values: {
    effectAmount: 'LIGHT',
    stageEffect: 'SIMPLE',
    roadFx: false,
    judgmentFx: false,
    noteMotionFx: false,
    comboMilestoneFx: false,
    noteBloom: false,
    climaxFx: false
  }
}, {
  id: 'VIVID',
  label: '華やか',
  image: 'images/rhythm-look/look-vivid-v2.jpg',
  values: {
    effectAmount: 'LOW',
    stageEffect: 'VIVID',
    roadFx: true,
    judgmentFx: true,
    noteMotionFx: true,
    comboMilestoneFx: true,
    noteBloom: false,
    climaxFx: true
  }
}, {
  id: 'FULL',
  label: '全部のせ',
  image: 'images/rhythm-look/look-full-v2.jpg',
  values: {
    effectAmount: 'NORMAL',
    stageEffect: 'LIVE',
    roadFx: true,
    judgmentFx: true,
    noteMotionFx: true,
    comboMilestoneFx: true,
    noteBloom: true,
    climaxFx: true
  }
}]);
const RHYTHM_AUTO_EFFECT_STEPS = Object.freeze([s => {
  const up = ['ON', 'MANY', 'STRONG', 'L', 'DARK'],
    fx = s.fx || {};
  const keys = Object.keys(fx).filter(key => up.includes(fx[key]));
  return keys.length ? {
    fx: {
      ...fx,
      ...Object.fromEntries(keys.map(key => [key, 'AUTO']))
    }
  } : null;
}, s => s.noteBloom ? {
  noteBloom: false
} : null, s => s.stageEffect === 'LIVE' ? {
  stageEffect: 'VIVID'
} : null, s => s.roadFx || s.noteMotionFx || s.climaxFx ? {
  roadFx: false,
  noteMotionFx: false,
  climaxFx: false
} : null, s => s.judgmentFx || s.comboMilestoneFx ? {
  judgmentFx: false,
  comboMilestoneFx: false
} : null, s => s.stageEffect === 'VIVID' ? {
  stageEffect: 'CALM'
} : null, s => s.stageEffect === 'CALM' ? {
  stageEffect: 'SIMPLE'
} : null, s => s.tapLight === 'ALWAYS' && typeof rhythmCanvasHitsActive === 'function' && !rhythmCanvasHitsActive() ? {
  tapLight: 'AUTO'
} : null]);
const rhythmCapEffects = (settings, level) => {
  let out = settings;
  for (let i = 0; i < Math.min(Number(level) || 0, RHYTHM_AUTO_EFFECT_STEPS.length); i++) {
    const patch = RHYTHM_AUTO_EFFECT_STEPS[i](out);
    if (patch) out = {
      ...out,
      ...patch
    };
  }
  return out;
};
const RHYTHM_AUTO_EFFECT_STEP_LABELS = Object.freeze(['にじむ光', 'ライブ→派手', '道の演出・ノーツの動き・盛り上がりの光', '判定の演出・コンボの節目', '派手→控えめ', '控えめ→シンプル', '押したときの光(画面の要素で描くとき)']);
const rhythmNextEffectCap = (settings, level) => {
  const now = rhythmCapEffects(settings, level);
  for (let i = Math.max(0, Number(level) || 0); i < RHYTHM_AUTO_EFFECT_STEPS.length; i++) {
    if (RHYTHM_AUTO_EFFECT_STEPS[i](now)) return i + 1;
  }
  return null;
};
const RHYTHM_MULTI_LOOK_LEVELS = Object.freeze(['LIGHT', 'STANDARD', 'VIVID', 'OWN']);
const rhythmLookPresetOf = settings => (RHYTHM_LOOK_PRESETS.find(preset => Object.entries(preset.values).every(([key, value]) => settings && settings[key] === value)) || {
  id: ''
}).id;
const RHYTHM_NOTE_PALETTE_CHOICES = Object.freeze([['STANDARD', '標準'], ['PASTEL', 'パステル'], ['NEON', 'ネオン'], ['CLEAR', '見分けやすい']]);
const RHYTHM_NOTE_SHAPE_CHOICES = Object.freeze([['STANDARD', '標準'], ['ROUND', 'まる'], ['DIAMOND', 'ひし形'], ['CHEVRON', 'Vの字'], ['HOLLOW', '中抜き'], ['PIXEL', 'ドット'], ['GEM', '宝石'], ['PAW', '肉球']]);
const RHYTHM_STAGE_THEME_CHOICES = Object.freeze([['NONE', 'いつもの背景'], ['GRAND_OPEN', '本オープン記念']]);
const rhythmStageThemeActive = settings => settings?.stageTheme === 'GRAND_OPEN' && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmGrandOpen === true;
const RHYTHM_STAGE_EFFECT_LABELS = Object.freeze([['LIVE', 'ライブ'], ['VIVID', '派手'], ['CALM', '控えめ'], ['SIMPLE', 'シンプル']]);
const RHYTHM_LANE_COVER_MIN = 0,
  RHYTHM_LANE_COVER_MAX = 60,
  RHYTHM_LANE_COVER_STEP = 5;
const RHYTHM_TIMING_DISPLAYS = Object.freeze(['STANDARD', 'MS', 'METER']);
const RHYTHM_TIMING_DISPLAY_LABELS = Object.freeze([['STANDARD', 'FAST/SLOW'], ['MS', '数字も'], ['METER', 'メーターも']]);
const RHYTHM_ASSIST_SCORE_RATE = 0.8;
const RHYTHM_ASSIST_GUARD_MAX = 3;
const RHYTHM_ASSIST_GUARD_RECHARGE = 20,
  RHYTHM_ASSIST_GUARD_RECHARGE_STRUGGLING = 8;
const rhythmMirrorNote = note => {
  if (!note || typeof note !== 'object') return note;
  const RHYTHM_MIRROR_SUB_LANES = RHYTHM_SUB_LANE_COUNT,
    RHYTHM_MIRROR_LAST_LANE = RHYTHM_LANE_COUNT - 1;
  const next = {
    ...note
  };
  const width = Number(note.subLaneWidth);
  const w = Number.isFinite(width) && width > 0 ? width : 2;
  if (Number.isFinite(Number(note.lane))) next.lane = RHYTHM_MIRROR_LAST_LANE - Number(note.lane);
  if (Number.isFinite(Number(note.endLane))) next.endLane = RHYTHM_MIRROR_LAST_LANE - Number(note.endLane);
  if (Number.isFinite(Number(note.subLane))) next.subLane = RHYTHM_MIRROR_SUB_LANES - Number(note.subLane) - w;
  if (Array.isArray(note.slidePoints)) next.slidePoints = note.slidePoints.map(point => point && Number.isFinite(Number(point.lane)) ? {
    ...point,
    lane: RHYTHM_MIRROR_LAST_LANE - Number(point.lane)
  } : point);
  if (note.flickDir === 'left') next.flickDir = 'right';else if (note.flickDir === 'right') next.flickDir = 'left';
  if (note.hand === 'L') next.hand = 'R';else if (note.hand === 'R') next.hand = 'L';
  if (Array.isArray(note.holdPoints)) next.holdPoints = note.holdPoints.map(point => {
    if (!point || typeof point !== 'object') return point;
    const pw = Number(point.subLaneWidth),
      pointWidth = Number.isFinite(pw) && pw > 0 ? pw : w;
    const ps = Number(point.subLane),
      pointSub = Number.isFinite(ps) ? ps : Number(note.subLane) || 0;
    return {
      ...point,
      subLane: RHYTHM_MIRROR_SUB_LANES - pointSub - pointWidth
    };
  });
  return next;
};
const rhythmAssistNote = note => {
  if (!note || typeof note !== 'object') return note;
  if (note.type === 'FLICK') return {
    ...note,
    type: 'TAP',
    _rhythmAssistFlick: true
  };
  if (note.endFlick) return {
    ...note,
    endFlick: false
  };
  return note;
};
const rhythmTransformChart = (chart, {
  mirror = false,
  assist = false
} = {}) => {
  if (!chart || !Array.isArray(chart.notes) || !mirror && !assist) return chart;
  return {
    ...chart,
    notes: chart.notes.map(note => {
      let next = note;
      if (assist) next = rhythmAssistNote(next);
      if (mirror) next = rhythmMirrorNote(next);
      return next;
    })
  };
};
const RHYTHM_LIVE_LOG_SECTIONS = 8;
const rhythmLiveLogSections = (log, endMs, count = RHYTHM_LIVE_LOG_SECTIONS, fromNotes = false, downMs = null) => {
  const total = Math.max(1, Number(endMs) || 0),
    n = Math.max(1, Math.floor(count));
  const sections = Array.from({
    length: n
  }, (_, i) => ({
    fromMs: Math.round(total * i / n),
    toMs: Math.round(total * (i + 1) / n),
    total: 0,
    good: 0,
    bad: 0,
    miss: 0,
    rate: null
  }));
  (Array.isArray(log) ? log : []).forEach(entry => {
    if (fromNotes ? !entry?._rhythmFinalJudgment : !Array.isArray(entry)) return;
    const t = fromNotes ? Number(entry.timeMs) || 0 : Number(entry[0]);
    if (!Number.isFinite(t) || downMs != null && t > downMs) return;
    const judgment = fromNotes ? entry._rhythmFinalJudgment : String(entry[1] || '');
    const section = sections[Math.max(0, Math.min(n - 1, Math.floor(t / total * n)))];
    section.total++;
    if (judgment === 'MARVELOUS' || judgment === 'EXCELLENT') section.good++;else if (judgment === 'BAD') section.bad++;else if (judgment === 'MISS') section.miss++;
  });
  sections.forEach(section => {
    section.rate = section.total > 0 ? section.good / section.total : null;
  });
  return sections;
};
const rhythmLiveLogPick = (log, endMs, downMs = null, count = RHYTHM_LIVE_LOG_SECTIONS, fromNotes = false) => {
  const down = downMs == null || !Number.isFinite(Number(downMs)) ? null : Number(downMs);
  const sections = rhythmLiveLogSections(log, endMs, count, fromNotes, down);
  let worst = null;
  sections.forEach((section, index) => {
    const n = section.bad + section.miss;
    if (n > 0 && (!worst || n > worst.count)) worst = {
      index,
      fromMs: section.fromMs,
      toMs: down != null && down < section.toMs ? Math.max(section.fromMs, down) : section.toMs,
      count: n
    };
  });
  const first = sections[0];
  return {
    downMs: down,
    early: down != null && !!first && down < first.toMs,
    worst
  };
};
const RHYTHM_LUCK_GAUGE_MAX = 100;
const RHYTHM_LUCK_GAIN = Object.freeze({
  MARVELOUS: 4,
  EXCELLENT: 3,
  GREAT: 2,
  GOOD: 1,
  BAD: 0,
  MISS: 0
});
const RHYTHM_LUCK_WIN_RATE = 0.3,
  RHYTHM_LUCK_WIN_RATE_RUSH = 0.6;
const RHYTHM_LUCK_RUSH_MS = 8000,
  RHYTHM_LUCK_RUSH_EXTEND_MS = 6000;
const RHYTHM_LUCK_POINTS = Object.freeze({
  win: 10,
  winRush: 8,
  lose: 2,
  loseRush: 3
});
const RHYTHM_LUCK_BONUS_MAX = 10;
const rhythmLuckDraw = (rushActive, roll) => {
  const r = Number.isFinite(Number(roll)) ? Number(roll) : 0.99;
  const win = r < (rushActive ? RHYTHM_LUCK_WIN_RATE_RUSH : RHYTHM_LUCK_WIN_RATE);
  return {
    win,
    points: win ? rushActive ? RHYTHM_LUCK_POINTS.winRush : RHYTHM_LUCK_POINTS.win : rushActive ? RHYTHM_LUCK_POINTS.loseRush : RHYTHM_LUCK_POINTS.lose,
    rushMs: win ? rushActive ? RHYTHM_LUCK_RUSH_EXTEND_MS : RHYTHM_LUCK_RUSH_MS : 0
  };
};
const rhythmLuckBonusPoints = (points, offEvent) => {
  const base = Math.min(RHYTHM_LUCK_BONUS_MAX, Math.floor(Math.max(0, Number(points) || 0) / 10));
  return offEvent ? Math.floor(base / 5) : base;
};
const rhythmStageLevel = settings => settings && settings.lightweightMode ? 'SIMPLE' : RHYTHM_STAGE_EFFECTS.includes(settings && settings.stageEffect) ? settings.stageEffect : 'SIMPLE';
const RHYTHM_SIDE_MONSTER_OPACITY_LABELS = Object.freeze([['NORMAL', 'はっきり'], ['SOFT', 'ふつう'], ['FAINT', 'うっすら'], ['OFF', '出さない']]);
const RHYTHM_SIDE_MONSTER_MOTION_LABELS = Object.freeze([['NORMAL', '跳ねる'], ['SMALL', '小さく跳ねる'], ['NONE', '動かない']]);
const RHYTHM_COMBO_POSITION_LABELS = Object.freeze([['AUTO', 'おすすめ'], ['LEFT', '左'], ['CENTER', '中央'], ['RIGHT', '右'], ['HUD', '右上']]);
const RHYTHM_COMBO_POSITIONS = Object.freeze(RHYTHM_COMBO_POSITION_LABELS.map(([id]) => id));
const RHYTHM_LANE_GLOW_LEVELS = Object.freeze(['NORMAL', 'LOW', 'NONE']);
const RHYTHM_ROAD_WIDTH_LEVELS = Object.freeze(['WIDE', 'STANDARD', 'NARROW']);
const RHYTHM_ROAD_DEPTH_LEVELS = Object.freeze(['NORMAL', 'DEEP']);
const RHYTHM_JUDGMENT_IDS = Object.freeze(['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD', 'BAD', 'MISS']);
const RHYTHM_RANK_COLORS = Object.freeze({
  G: 'text-slate-400',
  F: 'text-purple-300',
  E: 'text-cyan-300',
  D: 'text-teal-300',
  C: 'text-green-300',
  B: 'text-pink-300',
  A: 'text-red-400',
  S: 'text-yellow-400',
  SS: 'text-yellow-200',
  M: 'text-fuchsia-300',
  MF: 'text-orange-300'
});
const DEFAULT_RHYTHM_SETTINGS = Object.freeze({
  bgmVolume: 100,
  noteSpeed: 6,
  noteSize: 100,
  noteStartPosition: 0,
  displayTimingOffsetMs: 0,
  judgmentTimingOffsetMs: 0,
  fastSlowDisplay: true,
  judgmentTextDisplay: true,
  judgmentTextPosition: 50,
  comboDisplay: true,
  comboPosition: 'AUTO',
  comboSize: 100,
  comboOpacity: 100,
  lifeDisplaySize: 150,
  holdSlideOpacity: 80,
  laneGlow: 'NORMAL',
  monsterNoteEffect: 'LIGHT',
  judgmentLineHeight: 20,
  noteSeVolume: 70,
  noteSeEnabled: true,
  vibrationEnabled: false,
  effectAmount: 'LIGHT',
  lightweightMode: false,
  fx: Object.freeze({}),
  notePalette: 'STANDARD',
  stageTheme: 'NONE',
  noteShape: 'STANDARD',
  multiLightLook: true,
  multiLook: 'LIGHT',
  multiLiveBoard: true,
  multiMemberBubble: true,
  modeSelectArt: true,
  modeSelectComment: true,
  noteSeType: 'STANDARD',
  noteSeJudgeVary: true,
  noteSeFlickVolume: 100,
  noteSeEndVolume: 100,
  noteSeEmptyEnabled: true,
  noteSeHoldVolume: 100,
  noteSeTickVolume: 0,
  livePartnerVisible: true,
  sideMonsterOpacity: 'NORMAL',
  sideMonsterMotion: 'NORMAL',
  sideMonsterAbilityHighlight: true,
  monsterCutIn: true,
  songPreviewEnabled: true,
  quietDuringPlay: false,
  frameRateMode: 'DEVICE',
  renderQuality: 'HIGH',
  noteDrawMode: 'AUTO',
  noteBloom: false,
  roadFx: false,
  judgmentFx: false,
  noteMotionFx: false,
  comboMilestoneFx: false,
  climaxFx: false,
  judgmentAtTap: false,
  hudSongFade: true,
  lyricsDisplay: false,
  holdTrace: true,
  autoEffectDown: true,
  tapLight: 'AUTO',
  stageEffect: 'SIMPLE',
  roadWidth: 'WIDE',
  roadDepth: 'NORMAL',
  skyRise: 'NOW',
  skyRiseType: 'A',
  skySlideColor: 'HEIGHT',
  laneCover: 0,
  timingDisplay: 'STANDARD',
  comboStatusDisplay: true,
  paceDisplay: true,
  assistMode: false,
  mirrorChart: false,
  luckyRush: true
});
const rhythmFiniteInRange = (value, min, max, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : fallback;
};
const rhythmFiniteStep = (value, min, max, step, fallback) => {
  const number = rhythmFiniteInRange(value, min, max, fallback);
  return Math.round((Math.round((number - min) / step) * step + min) * 1000) / 1000;
};
const RHYTHM_FX_ON_OFF = Object.freeze([['AUTO', 'おまかせ'], ['ON', '出す'], ['OFF', '出さない']]);
const RHYTHM_FX_GROUPS = Object.freeze([['stage', '背景'], ['road', '道'], ['note', 'ノーツ'], ['judge', '判定'], ['combo', 'コンボ']]);
const RHYTHM_FX_ITEMS = Object.freeze([{
  key: 'stageBlur',
  group: 'stage',
  label: 'ジャケットのぼかし',
  weight: 'm',
  options: [['AUTO', 'おまかせ'], ['STRONG', '強'], ['WEAK', '弱'], ['NONE', 'なし']]
}, {
  key: 'stageBright',
  group: 'stage',
  label: '背景の明るさ',
  weight: 'l',
  options: [['AUTO', 'おまかせ'], ['100', '100%'], ['70', '70%'], ['40', '40%']]
}, {
  key: 'searchlight',
  group: 'stage',
  label: 'サーチライト',
  weight: 'm',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'sparks',
  group: 'stage',
  label: '光の粒',
  weight: 'm',
  options: [['AUTO', 'おまかせ'], ['MANY', '多い'], ['FEW', '少ない'], ['NONE', 'なし']]
}, {
  key: 'laser',
  group: 'stage',
  label: 'レーザー',
  weight: 'h',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'penlight',
  group: 'stage',
  label: '観客のペンライト',
  weight: 'h',
  options: [['AUTO', 'おまかせ'], ['MANY', '多い'], ['FEW', '少ない'], ['NONE', 'なし']]
}, {
  key: 'timingLight',
  group: 'stage',
  label: 'タイミングの光',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'beatLine',
  group: 'road',
  label: '拍の線',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'roadEdge',
  group: 'road',
  label: '道のふちの光',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'roadFog',
  group: 'road',
  label: '奥のもや・脈打ち',
  weight: 'm',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'laneLine',
  group: 'road',
  label: 'レーンの区切り線の濃さ',
  weight: 'l',
  options: [['AUTO', 'おまかせ'], ['DARK', '濃い'], ['NORMAL', '標準'], ['LIGHT', '薄い']]
}, {
  key: 'noteGlow',
  group: 'note',
  label: 'ノーツの光の強さ',
  weight: 'l',
  options: [['AUTO', 'おまかせ'], ['STRONG', '強'], ['NORMAL', '標準'], ['WEAK', '弱']]
}, {
  key: 'flickMotion',
  group: 'note',
  label: 'フリックの矢印の動き',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'slideWave',
  group: 'note',
  label: 'スライドの光の波',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'judgeSize',
  group: 'judge',
  label: '判定文字の大きさ',
  weight: 'l',
  options: [['AUTO', 'おまかせ'], ['L', '大'], ['M', '標準'], ['S', '小']]
}, {
  key: 'judgeFlow',
  group: 'judge',
  label: '判定文字の金・虹の流れ',
  weight: 'm',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'judgeLinePulse',
  group: 'judge',
  label: '判定ラインの脈打ち',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'burst',
  group: 'judge',
  label: '判定ラインで弾ける光',
  weight: 'm',
  options: [['AUTO', 'おまかせ'], ['L', '大'], ['M', '標準'], ['S', '小'], ['NONE', 'なし']]
}, {
  key: 'flash',
  group: 'judge',
  label: '画面のフラッシュ',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'comboBounce',
  group: 'combo',
  label: 'コンボ数の跳ね',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'combo100',
  group: 'combo',
  label: '100コンボのお祝い',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'fullComboBig',
  group: 'combo',
  label: 'フルコンボの大きな表示',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}, {
  key: 'resultCount',
  group: 'combo',
  label: '結果の画面の演出',
  weight: 'l',
  options: RHYTHM_FX_ON_OFF
}]);
const RHYTHM_FX_KEYS = Object.freeze(RHYTHM_FX_ITEMS.map(item => item.key));
const RHYTHM_FX_GROUP_ICONS = Object.freeze({
  stage: '🌌',
  road: '🛣',
  note: '🎵',
  judge: '✨',
  combo: '🔥'
});
const RHYTHM_OPTION_HINTS = Object.freeze({
  'ノーツの速さ': '流れる見た目の速さ。判定は同じ',
  'タイミング調整': '叩いた時と判定のずれを直す',
  'ノーツサイズ': '見た目の大きさだけ。判定は同じ',
  '判定ラインの位置': '上げるほど指が届きやすい',
  'ノーツの出る位置': '−で奥から、＋で手前から出る',
  'レーンカバー': '奥を隠して見えはじめを手前へ',
  '道の幅（横向き）': '細いほどスライドの距離が短い',
  'アシストモード': 'フリックがタップで取れる・コンボを守る',
  'ミラー譜面': '譜面を左右反対にする',
  'ラッキーラッシュ': 'ゲージ満タンで抽選・おまけのビートP',
  '叩いた場所に判定': '叩いた所にも小さく判定を出す',
  'フルコンボ表示': 'フルコンボ中はコンボの上に出す',
  '自己ベスト比': 'ベストより上か下かを数字で出す',
  '演奏中は曲名を薄くする': '始まって4秒で左上を薄く',
  '歌詞': '歌詞のある曲だけ・判定ラインの下に出る',
  'ホールド・スライドをなぞる光': '押している帯を光でなぞる',
  '両サイドのマスモン｜濃さ': '見づらい・重いときは薄く',
  '両サイドのマスモン｜動き': '演出量とは別に決まる',
  'マスモン｜能力のカットイン': '能力が出たら絵が差し込まれる',
  'タップ音のセット': '選ぶとその場で鳴る',
  '判定で音を変える': 'うまく叩くほどきらめく音',
  '空打ちの音': 'ノーツの無い所を叩いた音',
  'ホールド・スライドの刻みの音': '刻みを通るたびに鳴る(既定0%)',
  '見た目のおまかせ': '押すと見た目の設定がまとめて変わる',
  '軽量モード': '演出量「最小」よりさらに止める',
  '重いときは演出を自動で控えめに': 'カクつくと重い演出から下げる',
  'ライブ背景': '派手なほど重い',
  '道の演出': '道が曲に合わせて動く・少し重い',
  '盛り上がりの光': 'サビで道の両側に光が流れる',
  'ノーツの動き': 'フリック・スライドに動きを付ける',
  'にじむ光': 'WebGL のときだけ効く・重め',
  'モンスターノーツの演出': '取った時の光。下げるほど軽い',
  '判定の演出': 'GREAT以上で文字の後ろに光',
  '押したときの光': '演出量を下げても光だけ出せる',
  'コンボの節目': '100コンボごとに光の輪',
  '描く回数': '熱くなるときは「省電力」',
  '画質': '熱くなるときは下げる',
  '曲選びで試聴する': '曲を選ぶと曲が流れる',
  'タップ時の振動': '叩くと端末がふるえる',
  '演奏中は通知を出さない': '止められる範囲は端末による'
});
const RHYTHM_OPTION_CHOICE_HINTS = Object.freeze({
  effectAmount: {
    NORMAL: '1番派手。1番重い',
    LOW: '文字の流れと光のにじみを止める',
    LIGHT: '動き続ける物を止める(既定)',
    MINIMAL: 'ほぼ止める。1番軽い'
  },
  frameRateMode: {
    POWER_SAVE: '毎秒60回ほど。熱くなりにくく電池長持ち',
    DEVICE: '画面の速さのまま。なめらかだが熱くなりやすい'
  },
  renderQuality: {
    AUTO: '「高」で始め、詰まったら自動で下げる',
    HIGH: '1番細かい(既定)',
    STANDARD: '少し粗く描いて負担を減らす',
    SAVE: 'さらに粗く。1番熱くなりにくい'
  },
  noteDrawMode: {
    AUTO: 'GPU があれば WebGL、無ければ Canvas',
    STANDARD: 'CPU で描く。どの端末でも同じ動き',
    LIGHT: 'GPU で描く。光の輝き方が変わる'
  },
  stageEffect: {
    LIVE: 'ライト・レーザー・ペンライト。1番重い',
    VIVID: 'ジャケットを敷いて拍で光る',
    CALM: 'ジャケットと拍の光だけ',
    SIMPLE: 'これまでの見た目(既定)'
  },
  timingDisplay: {
    STANDARD: '早い・遅いだけ',
    MS: 'ずれをmsの数字でも出す',
    METER: '数字＋判定ラインの上にメーター'
  },
  tapLight: {
    AUTO: '演出量に合わせる',
    ALWAYS: '軽量モードでもこの光だけ出す'
  },
  monsterNoteEffect: {
    NORMAL: '画面全体が金色に光る',
    LIGHT: '全画面の光をやめる(既定)',
    OFF: '光と跳ねをふつうのノーツと同じに',
    NONE: '絵も出さない。1番軽い'
  }
});
const RHYTHM_FX_HELP = Object.freeze({
  stageBlur: 'ライブ背景に敷く曲のジャケットを、どれだけぼかすかです。既定は「おまかせ」（これまでどおり「強」）。\n「なし」はジャケットをくっきり出します。判定・スコアは変わりません。',
  stageBright: 'ライブ背景の明るさです。既定は「おまかせ」（これまでどおり100%）。ノーツが背景に紛れて見づらいときは下げてください。',
  searchlight: '左右から揺れるサーチライトを出すかです。既定は「おまかせ」（ライブ背景が「派手」「ライブ」で、演出量が「最小」でないときに出ます）。\n「出す」を選ぶと、ライブ背景・演出量・軽量モードに関係なく出ます。',
  sparks: '背景に舞う光の粒の量です。既定は「おまかせ」（サーチライトと同じときに出ます）。「少ない」は手前の粒だけにします。',
  laser: '「ライブ」の背景で、小節ごとに向きと色を変えて走るレーザーです。既定は「おまかせ」。\n絵を描くのが得意な専用の部分（GPU）が無い端末では出せません。1番重い演出の1つです。',
  penlight: '「ライブ」の背景で、道の両側に並ぶ観客のペンライトの量です。既定は「おまかせ」。「少ない」は本数を半分ほどにします。\nGPU が無い端末では出せません。重い演出の1つです。',
  timingLight: 'ノーツが判定ラインへ来るタイミングで、背景が光る演出です。既定は「おまかせ」（ライブ背景が「シンプル」以外のときに出ます）。',
  beatLine: '曲の拍ごとに、細い線が道の奥から流れてくる演出です。小節の頭では明るい線になります。既定は「おまかせ」（「道の演出」どおり）。',
  roadEdge: '道の左右のふちが、拍に合わせて光る演出です。既定は「おまかせ」（「道の演出」どおり）。',
  roadFog: '道の奥のもやと、その先の光が小節ごとに脈打つ演出です。既定は「おまかせ」（「道の演出」どおり）。',
  laneLine: 'レーンとレーンのあいだの線の濃さです。既定は「おまかせ」（これまでどおり「標準」）。「濃い」は線を太く、「薄い」は線を薄くします。',
  noteGlow: 'ノーツのまわりの光の強さです。既定は「おまかせ」（演出量「最小」と軽量モードでは「弱」、それ以外は「標準」）。',
  flickMotion: 'フリックの矢印に付ける動きです。上へ払うフリックは矢印が3段に重なって光が流れ、横へ払うフリックは払う向きへ残像が流れます。既定は「おまかせ」（「ノーツの動き」どおり）。',
  slideWave: 'SLIDE の帯の上を、判定ラインへ向かって光の波が流れる演出です。既定は「おまかせ」（「ノーツの動き」どおり）。',
  judgeSize: '判定の文字（MARVELOUS・GREAT など）の大きさです。既定は「おまかせ」（これまでどおり「標準」）。文字の後ろの光も一緒に大きさが変わります。',
  judgeFlow: '判定の文字の金色の帯・虹が流れる動きと、文字が出た瞬間に弾む動き、文字のまわりの強い光です。既定は「おまかせ」（演出量が「最大」のときに出ます）。\n毎フレーム文字を塗り直すので、カクつく端末ではここを「出さない」にすると効きます。色と大きさはどれでも残ります。',
  judgeLinePulse: '判定ラインが拍に合わせて脈打つ動きです。既定は「おまかせ」（演出量が「最大」「多め」のときに出ます）。',
  burst: 'ノーツを取った瞬間に判定ラインで弾ける光の大きさです。既定は「おまかせ」（演出量「最小」では出ます。軽量モードでは出ません。「押したときの光」を「いつも出す」にすると軽量モードでも出ます）。\n「大」「標準」「小」を選ぶと、演出量・軽量モードに関係なく、その大きさで出ます。',
  flash: 'モンスターノーツを取ったときに画面全体が光る演出です。既定は「おまかせ」。まぶしいときは「出さない」にしてください。',
  comboBounce: 'コンボ数が増えるたびに数字が跳ねる動きと、枠の脈打ちです。既定は「おまかせ」（演出量が「最大」「多め」のときに出ます）。',
  combo100: 'コンボが100のくぎりに届いたときのお祝いの表示です。既定は「おまかせ」（演出量「最小」と軽量モードでは出ません）。',
  fullComboBig: 'フルコンボ・ALL MARVELOUS を取ったときの表示です。最後のノーツのあとに「FULL COMBO」の帯が出て、曲の終わりに大きく祝います。既定は「おまかせ」（演出量・軽量モード・端末の「視差効果を減らす」などに関係なく出ます）。「出さない」にすると、どちらも出ません。',
  resultCount: '曲が終わったあとの結果の画面で、スコア・判定の数・MAX COMBO が0から数え上がり、決まった瞬間に光る演出です。既定は「おまかせ」（演出量・軽量モード・端末の「視差効果を減らす」などに関係なく出ます）。\n止めたいときは「出さない」にしてください。初めから結果の数字が出ます。タップでいつでも飛ばせます。判定・スコアは変わりません。'
});
const normalizeRhythmFx = raw => {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return Object.fromEntries(RHYTHM_FX_ITEMS.filter(item => source[item.key] !== 'AUTO' && item.options.some(([id]) => id === source[item.key])).map(item => [item.key, source[item.key]]));
};
const rhythmFxPick = (settings, key) => {
  const v = settings && settings.fx && settings.fx[key];
  return typeof v === 'string' && v ? v : 'AUTO';
};
const rhythmFxLevel = (settings, key) => {
  const v = rhythmFxPick(settings, key);
  if (v === 'AUTO') return RHYTHM_EFFECT_LEVELS.includes(settings && settings.effectAmount) ? settings.effectAmount : DEFAULT_RHYTHM_SETTINGS.effectAmount;
  return v === 'OFF' || v === 'NONE' ? 'MINIMAL' : 'NORMAL';
};
const rhythmFxLight = (settings, key) => {
  const v = rhythmFxPick(settings, key);
  return v === 'AUTO' ? !!(settings && settings.lightweightMode) : v === 'OFF' || v === 'NONE';
};
const RHYTHM_FX_CSS_KEYS = Object.freeze(['searchlight', 'sparks', 'comboBounce', 'judgeFlow', 'burst', 'flash', 'judgeLinePulse']);
const rhythmFxAttrs = settings => Object.fromEntries(RHYTHM_FX_CSS_KEYS.flatMap(key => {
  const name = 'data-fx-' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  return [[name, rhythmFxLevel(settings, key)], [name + '-lw', rhythmFxLight(settings, key) ? 'true' : 'false']];
}));
const rhythmFxOn = (settings, key, auto) => {
  const v = rhythmFxPick(settings, key);
  return v === 'AUTO' ? !!auto : !(v === 'OFF' || v === 'NONE');
};
const rhythmHoldTraceMask = (note, visualLane) => {
  if (!note) return 0;
  const w = Math.max(1, Number(note.subLaneWidth) || 2);
  const lane = Number(visualLane);
  const start = rhythmNoteIsSlide(note) && Number.isFinite(lane) ? Math.round(lane * 2 + 1 - w / 2) : Number.isFinite(Number(note.subLane)) ? Number(note.subLane) : Number(note.lane) * 2;
  if (!Number.isFinite(start)) return 0;
  let mask = 0;
  for (let i = Math.max(0, start - 1); i <= Math.min(RHYTHM_SUB_LANE_COUNT - 1, start + w); i++) mask |= 1 << i;
  return mask;
};
const rhythmFxRenderOptions = (settings, live = settings) => {
  const base = !!settings && !settings.lightweightMode && settings.effectAmount !== 'MINIMAL';
  const motionAuto = !!live && live.noteMotionFx === true && base;
  const glow = rhythmFxPick(settings, 'noteGlow'),
    burst = rhythmFxPick(settings, 'burst');
  const tapOnly = burst === 'AUTO' && rhythmTapLightOnly(settings);
  return {
    motionFlick: rhythmFxOn(settings, 'flickMotion', motionAuto),
    motionSlide: rhythmFxOn(settings, 'slideWave', motionAuto),
    glowLevel: glow === 'AUTO' ? undefined : glow,
    hitLevel: tapOnly ? 'NORMAL' : rhythmFxLevel(settings, 'burst'),
    hitLight: tapOnly ? false : rhythmFxLight(settings, 'burst'),
    hitScale: burst === 'L' ? 1.35 : burst === 'S' ? .7 : 1,
    holdTrace: !!settings && settings.holdTrace !== false
  };
};
const rhythmJudgeScaleStyle = settings => {
  const v = rhythmFxPick(settings, 'judgeSize');
  return {
    scale: v === 'L' ? '1.1' : v === 'S' ? '.65' : '.8',
    transformOrigin: '50% 100%'
  };
};
const RHYTHM_STAGE_ORDER = Object.freeze(['SIMPLE', 'CALM', 'VIVID', 'LIVE']);
const rhythmFxStageLevel = (settings, base) => {
  const want = key => {
    const v = rhythmFxPick(settings, key);
    return v !== 'AUTO' && v !== 'OFF' && v !== 'NONE';
  };
  const need = want('laser') || want('penlight') ? 'LIVE' : want('searchlight') || want('sparks') ? 'VIVID' : want('timingLight') || want('stageBlur') || ['70', '40', '100'].includes(rhythmFxPick(settings, 'stageBright')) ? 'CALM' : 'SIMPLE';
  return RHYTHM_STAGE_ORDER.indexOf(need) > RHYTHM_STAGE_ORDER.indexOf(base) ? need : base;
};
const rhythmFxStageStyle = settings => {
  const v = rhythmFxPick(settings, 'stageBright');
  return v === '70' ? {
    opacity: .7
  } : v === '40' ? {
    opacity: .4
  } : undefined;
};
const rhythmFxArtSize = settings => {
  const v = rhythmFxPick(settings, 'stageBlur');
  return v === 'WEAK' ? 64 : v === 'NONE' ? 256 : 24;
};
const rhythmFxChangedCount = (settings, keys = RHYTHM_FX_KEYS) => keys.filter(key => rhythmFxPick(settings, key) !== 'AUTO').length;
const normalizeRhythmSettings = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const bool = key => typeof source[key] === 'boolean' ? source[key] : DEFAULT_RHYTHM_SETTINGS[key];
  return {
    bgmVolume: rhythmFiniteStep(source.bgmVolume, 0, RHYTHM_VOLUME_MAX, 1, DEFAULT_RHYTHM_SETTINGS.bgmVolume),
    noteSpeed: rhythmFiniteStep(source.noteSpeed, RHYTHM_NOTE_SPEED_MIN, RHYTHM_NOTE_SPEED_MAX, RHYTHM_NOTE_SPEED_STEP, DEFAULT_RHYTHM_SETTINGS.noteSpeed),
    noteSize: rhythmFiniteStep(source.noteSize, 80, 120, 5, DEFAULT_RHYTHM_SETTINGS.noteSize),
    noteStartPosition: rhythmFiniteInRange(source.noteStartPosition, -100, 100, DEFAULT_RHYTHM_SETTINGS.noteStartPosition),
    displayTimingOffsetMs: 0,
    judgmentTimingOffsetMs: rhythmFiniteStep(source.judgmentTimingOffsetMs, -RHYTHM_TIMING_OFFSET_MAX_MS, RHYTHM_TIMING_OFFSET_MAX_MS, RHYTHM_TIMING_OFFSET_STEP_MS, DEFAULT_RHYTHM_SETTINGS.judgmentTimingOffsetMs),
    fastSlowDisplay: bool('fastSlowDisplay'),
    judgmentTextDisplay: bool('judgmentTextDisplay'),
    judgmentTextPosition: rhythmFiniteInRange(source.judgmentTextPosition, 0, 100, DEFAULT_RHYTHM_SETTINGS.judgmentTextPosition),
    comboDisplay: bool('comboDisplay'),
    comboPosition: RHYTHM_COMBO_POSITIONS.includes(source.comboPosition) ? source.comboPosition : DEFAULT_RHYTHM_SETTINGS.comboPosition,
    comboSize: rhythmFiniteStep(source.comboSize, RHYTHM_COMBO_SIZE_MIN, RHYTHM_COMBO_SIZE_MAX, RHYTHM_COMBO_SIZE_STEP, DEFAULT_RHYTHM_SETTINGS.comboSize),
    lifeDisplaySize: rhythmFiniteStep(source.lifeDisplaySize, RHYTHM_LIFE_SIZE_MIN, RHYTHM_LIFE_SIZE_MAX, RHYTHM_LIFE_SIZE_STEP, DEFAULT_RHYTHM_SETTINGS.lifeDisplaySize),
    judgmentLineHeight: rhythmFiniteStep(source.judgmentLineHeight, RHYTHM_JUDGMENT_LINE_HEIGHT_MIN, RHYTHM_JUDGMENT_LINE_HEIGHT_MAX, RHYTHM_JUDGMENT_LINE_HEIGHT_STEP, DEFAULT_RHYTHM_SETTINGS.judgmentLineHeight),
    comboOpacity: rhythmFiniteStep(source.comboOpacity, RHYTHM_COMBO_OPACITY_MIN, RHYTHM_COMBO_OPACITY_MAX, RHYTHM_COMBO_OPACITY_STEP, DEFAULT_RHYTHM_SETTINGS.comboOpacity),
    monsterNoteEffect: RHYTHM_MONSTER_EFFECT_LEVELS.includes(source.monsterNoteEffect) ? source.monsterNoteEffect : DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect,
    holdSlideOpacity: rhythmFiniteInRange(source.holdSlideOpacity, 10, 100, DEFAULT_RHYTHM_SETTINGS.holdSlideOpacity),
    laneGlow: RHYTHM_LANE_GLOW_LEVELS.includes(source.laneGlow) ? source.laneGlow : DEFAULT_RHYTHM_SETTINGS.laneGlow,
    roadWidth: RHYTHM_ROAD_WIDTH_LEVELS.includes(source.roadWidth) ? source.roadWidth : DEFAULT_RHYTHM_SETTINGS.roadWidth,
    roadDepth: RHYTHM_ROAD_DEPTH_LEVELS.includes(source.roadDepth) ? source.roadDepth : DEFAULT_RHYTHM_SETTINGS.roadDepth,
    skyRise: RHYTHM_SKY_RISE_MODES.includes(source.skyRise) ? source.skyRise : DEFAULT_RHYTHM_SETTINGS.skyRise,
    skyRiseType: RHYTHM_SKY_RISE_TYPES.includes(source.skyRiseType) ? source.skyRiseType : DEFAULT_RHYTHM_SETTINGS.skyRiseType,
    skySlideColor: RHYTHM_SKY_SLIDE_COLORS.includes(source.skySlideColor) ? source.skySlideColor : DEFAULT_RHYTHM_SETTINGS.skySlideColor,
    noteSeVolume: rhythmFiniteStep(source.noteSeVolume, 0, RHYTHM_NOTE_SE_VOLUME_MAX, 1, DEFAULT_RHYTHM_SETTINGS.noteSeVolume),
    noteSeType: rhythmNoteSeTypeOf(source.noteSeType),
    noteSeJudgeVary: bool('noteSeJudgeVary'),
    noteSeEmptyEnabled: bool('noteSeEmptyEnabled'),
    noteSeFlickVolume: rhythmFiniteStep(source.noteSeFlickVolume, 0, RHYTHM_NOTE_SE_PART_VOLUME_MAX, 1, DEFAULT_RHYTHM_SETTINGS.noteSeFlickVolume),
    noteSeEndVolume: rhythmFiniteStep(source.noteSeEndVolume, 0, RHYTHM_NOTE_SE_PART_VOLUME_MAX, 1, DEFAULT_RHYTHM_SETTINGS.noteSeEndVolume),
    noteSeHoldVolume: rhythmFiniteStep(source.noteSeHoldVolume, 0, RHYTHM_NOTE_SE_PART_VOLUME_MAX, 1, DEFAULT_RHYTHM_SETTINGS.noteSeHoldVolume),
    noteSeTickVolume: rhythmFiniteStep(source.noteSeTickVolume, 0, 100, 1, DEFAULT_RHYTHM_SETTINGS.noteSeTickVolume),
    noteSeEnabled: bool('noteSeEnabled'),
    vibrationEnabled: bool('vibrationEnabled'),
    effectAmount: RHYTHM_EFFECT_LEVELS.includes(source.effectAmount) ? source.effectAmount : DEFAULT_RHYTHM_SETTINGS.effectAmount,
    lightweightMode: bool('lightweightMode'),
    livePartnerVisible: bool('livePartnerVisible'),
    multiLightLook: bool('multiLightLook'),
    multiLiveBoard: bool('multiLiveBoard'),
    multiMemberBubble: bool('multiMemberBubble'),
    modeSelectArt: bool('modeSelectArt'),
    modeSelectComment: bool('modeSelectComment'),
    multiLook: RHYTHM_MULTI_LOOK_LEVELS.includes(source.multiLook) ? source.multiLook : source.multiLightLook === false ? 'OWN' : 'LIGHT',
    sideMonsterOpacity: RHYTHM_SIDE_MONSTER_OPACITIES.includes(source.sideMonsterOpacity) ? source.sideMonsterOpacity : DEFAULT_RHYTHM_SETTINGS.sideMonsterOpacity,
    sideMonsterMotion: RHYTHM_SIDE_MONSTER_MOTIONS.includes(source.sideMonsterMotion) ? source.sideMonsterMotion : DEFAULT_RHYTHM_SETTINGS.sideMonsterMotion,
    sideMonsterAbilityHighlight: bool('sideMonsterAbilityHighlight'),
    monsterCutIn: bool('monsterCutIn'),
    songPreviewEnabled: bool('songPreviewEnabled'),
    quietDuringPlay: bool('quietDuringPlay'),
    frameRateMode: RHYTHM_FRAME_RATE_MODES.includes(source.frameRateMode) ? source.frameRateMode : DEFAULT_RHYTHM_SETTINGS.frameRateMode,
    renderQuality: RHYTHM_RENDER_QUALITY_MODES.includes(source.renderQuality) ? source.renderQuality : DEFAULT_RHYTHM_SETTINGS.renderQuality,
    noteDrawMode: RHYTHM_NOTE_DRAW_MODES.includes(source.noteDrawMode) ? source.noteDrawMode : DEFAULT_RHYTHM_SETTINGS.noteDrawMode,
    noteBloom: typeof source.noteBloom === 'boolean' ? source.noteBloom : DEFAULT_RHYTHM_SETTINGS.noteBloom,
    roadFx: typeof source.roadFx === 'boolean' ? source.roadFx : DEFAULT_RHYTHM_SETTINGS.roadFx,
    judgmentFx: typeof source.judgmentFx === 'boolean' ? source.judgmentFx : DEFAULT_RHYTHM_SETTINGS.judgmentFx,
    noteMotionFx: typeof source.noteMotionFx === 'boolean' ? source.noteMotionFx : DEFAULT_RHYTHM_SETTINGS.noteMotionFx,
    comboMilestoneFx: typeof source.comboMilestoneFx === 'boolean' ? source.comboMilestoneFx : DEFAULT_RHYTHM_SETTINGS.comboMilestoneFx,
    climaxFx: typeof source.climaxFx === 'boolean' ? source.climaxFx : DEFAULT_RHYTHM_SETTINGS.climaxFx,
    judgmentAtTap: typeof source.judgmentAtTap === 'boolean' ? source.judgmentAtTap : DEFAULT_RHYTHM_SETTINGS.judgmentAtTap,
    hudSongFade: typeof source.hudSongFade === 'boolean' ? source.hudSongFade : DEFAULT_RHYTHM_SETTINGS.hudSongFade,
    lyricsDisplay: typeof source.lyricsDisplay === 'boolean' ? source.lyricsDisplay : DEFAULT_RHYTHM_SETTINGS.lyricsDisplay,
    holdTrace: typeof source.holdTrace === 'boolean' ? source.holdTrace : DEFAULT_RHYTHM_SETTINGS.holdTrace,
    autoEffectDown: typeof source.autoEffectDown === 'boolean' ? source.autoEffectDown : DEFAULT_RHYTHM_SETTINGS.autoEffectDown,
    tapLight: RHYTHM_TAP_LIGHT_MODES.includes(source.tapLight) ? source.tapLight : DEFAULT_RHYTHM_SETTINGS.tapLight,
    stageEffect: RHYTHM_STAGE_EFFECTS.includes(source.stageEffect) ? source.stageEffect : DEFAULT_RHYTHM_SETTINGS.stageEffect,
    laneCover: rhythmFiniteStep(source.laneCover, RHYTHM_LANE_COVER_MIN, RHYTHM_LANE_COVER_MAX, RHYTHM_LANE_COVER_STEP, DEFAULT_RHYTHM_SETTINGS.laneCover),
    timingDisplay: RHYTHM_TIMING_DISPLAYS.includes(source.timingDisplay) ? source.timingDisplay : DEFAULT_RHYTHM_SETTINGS.timingDisplay,
    comboStatusDisplay: bool('comboStatusDisplay'),
    paceDisplay: bool('paceDisplay'),
    assistMode: bool('assistMode'),
    mirrorChart: bool('mirrorChart'),
    luckyRush: bool('luckyRush'),
    fx: normalizeRhythmFx(source.fx),
    notePalette: RHYTHM_NOTE_PALETTE_CHOICES.some(([id]) => id === source.notePalette) ? source.notePalette : DEFAULT_RHYTHM_SETTINGS.notePalette,
    stageTheme: RHYTHM_STAGE_THEME_CHOICES.some(([id]) => id === source.stageTheme) ? source.stageTheme : DEFAULT_RHYTHM_SETTINGS.stageTheme,
    noteShape: RHYTHM_NOTE_SHAPE_CHOICES.some(([id]) => id === source.noteShape) ? source.noteShape : DEFAULT_RHYTHM_SETTINGS.noteShape
  };
};
const RHYTHM_VIEW_OPTIONS_KEY = 'mh_rhythm_view_options_v1';
const normalizeRhythmViewOptions = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    ...normalizeRhythmSettings(source),
    viewSongTitle: source.viewSongTitle !== false,
    lyricsDisplay: source.lyricsDisplay !== false
  };
};
const rhythmViewOptionsSaved = value => !!value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length > 0;
const rhythmViewOptionsFromPlay = (play, flags = {}) => {
  const base = play && typeof play === 'object' ? play : {};
  const out = {
    ...base,
    viewSongTitle: true,
    lyricsDisplay: true
  };
  if (typeof flags.judge === 'boolean') {
    out.judgmentTextDisplay = flags.judge;
    if (!flags.judge) out.fastSlowDisplay = false;
  }
  if (typeof flags.combo === 'boolean') out.comboDisplay = flags.combo;
  return normalizeRhythmViewOptions(out);
};
const emptyRhythmBestRecord = () => ({
  bestScore: 0,
  maxCombo: 0,
  played: false,
  clear: false,
  fullCombo: false,
  allExcellent: false,
  allMarvelous: false,
  judgments: Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, 0]))
});
const normalizeRhythmBestRecord = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const count = value => Math.max(0, Math.floor(Number.isFinite(Number(value)) ? Number(value) : 0));
  return {
    bestScore: count(source.bestScore),
    maxCombo: count(source.maxCombo),
    played: source.played === true || source.clear === true,
    clear: source.clear === true,
    fullCombo: source.fullCombo === true,
    allExcellent: source.allExcellent === true,
    allMarvelous: source.allMarvelous === true,
    judgments: Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, count(source.judgments?.[id] ?? source[id])])),
    ...(source.nodeJudgments && typeof source.nodeJudgments === 'object' && !Array.isArray(source.nodeJudgments) ? {
      nodeJudgments: Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, count(source.nodeJudgments[id])]))
    } : {})
  };
};
const RHYTHM_HELL_BEST_RESCALED_KEY = 'mh_rhythm_hell_best_rescaled_v1';
const rescaleRhythmHellBestScores = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  if (!source) return {
    changed: false,
    next: value
  };
  let changed = false;
  const next = {
    ...source
  };
  Object.keys(source).forEach(songId => {
    const rec = source[songId],
      hell = rec && typeof rec === 'object' && !Array.isArray(rec) ? rec.HELL : null;
    const score = hell && typeof hell === 'object' ? Number(hell.bestScore) : NaN;
    if (!Number.isFinite(score) || score <= 0) return;
    next[songId] = {
      ...rec,
      HELL: {
        ...hell,
        bestScore: Math.floor(score * 1050000 / 1100000)
      }
    };
    changed = true;
  });
  return {
    changed,
    next
  };
};
const normalizeRhythmBestRecords = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return Object.fromEntries(RHYTHM_SONGS.map(song => {
    const raw = source[song.songId];
    const known = Object.fromEntries(rhythmSongDifficultyDefs(song).map(({
      id
    }) => [id, normalizeRhythmBestRecord(raw?.[id])]));
    const extra = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw).filter(([id, record]) => !Object.prototype.hasOwnProperty.call(known, id) && /^[A-Z][A-Z0-9_]{0,23}$/.test(id) && record && typeof record === 'object' && !Array.isArray(record))) : {};
    return [song.songId, {
      ...known,
      ...extra
    }];
  }));
};
const rhythmBestRecord = (records, songId, difficultyId) => normalizeRhythmBestRecord(records?.[songId]?.[difficultyId]);
const rhythmJudgeTap = deltaMs => RHYTHM_JUDGMENTS.find(item => item.windowMs !== null && Math.abs(deltaMs) <= item.windowMs)?.id || 'MISS';
const rhythmFastSlow = deltaMs => deltaMs < 0 ? 'FAST' : deltaMs > 0 ? 'SLOW' : null;
const rhythmComboAfter = (combo, judgment) => ['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD'].includes(judgment) ? combo + 1 : 0;
const rhythmCalculateScore = ({
  judgments,
  maxCombo,
  totalNotes,
  maxScore
}) => {
  if (!totalNotes) return 0;
  const rates = Object.fromEntries(RHYTHM_JUDGMENTS.map(item => [item.id, item.scoreRate]));
  const judged = RHYTHM_JUDGMENT_IDS.reduce((sum, id) => sum + (judgments[id] || 0) * rates[id], 0);
  return Math.min(maxScore, Math.round((judged / totalNotes * RHYTHM_SCORE_WEIGHTS.judgment + maxCombo / totalNotes * RHYTHM_SCORE_WEIGHTS.combo) * maxScore));
};
const RHYTHM_TICK_SCORE_WEIGHT = .5;
const rhythmCalculateScoreTicks = ({
  judgments,
  maxCombo,
  totalNotes,
  maxScore,
  tickJust = 0,
  tickTotal = 0
}) => {
  if (!totalNotes) return 0;
  const ticks = Math.max(0, Number(tickTotal) || 0),
    got = Math.max(0, Math.min(ticks, Number(tickJust) || 0));
  const rates = Object.fromEntries(RHYTHM_JUDGMENTS.map(item => [item.id, item.scoreRate]));
  const judged = RHYTHM_JUDGMENT_IDS.reduce((sum, id) => sum + (judgments[id] || 0) * rates[id], 0) + RHYTHM_TICK_SCORE_WEIGHT * got;
  return Math.min(maxScore, Math.round((judged / (totalNotes + RHYTHM_TICK_SCORE_WEIGHT * ticks) * RHYTHM_SCORE_WEIGHTS.judgment + maxCombo / (totalNotes + ticks) * RHYTHM_SCORE_WEIGHTS.combo) * maxScore));
};
const rhythmResultAchievements = (judgments, totalNotes, tickMiss = 0, nodeBelow = null) => {
  const counts = Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => [id, Math.max(0, Number(judgments?.[id]) || 0)]));
  const kept = !(Number(tickMiss) > 0);
  const nodeExc = !(Number(nodeBelow?.exc) > 0),
    nodeMarv = !(Number(nodeBelow?.marv) > 0);
  return {
    fullCombo: kept && counts.BAD === 0 && counts.MISS === 0,
    allExcellent: kept && nodeExc && counts.GREAT === 0 && counts.GOOD === 0 && counts.BAD === 0 && counts.MISS === 0,
    allMarvelous: kept && nodeMarv && totalNotes > 0 && counts.MARVELOUS === totalNotes
  };
};
const rhythmJudgmentsWithNodes = (judgments, nodeJudgments) => Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id => {
  const base = Math.max(0, Math.floor(Number(judgments?.[id]) || 0));
  const node = nodeJudgments && typeof nodeJudgments === 'object' && !Array.isArray(nodeJudgments) ? Math.max(0, Math.floor(Number(nodeJudgments[id]) || 0)) : 0;
  return [id, base + node];
}));
const rhythmTicksWithoutNodes = (result, nodeJudgments, nodeTotal) => {
  const n = id => Math.max(0, Math.floor(Number(nodeJudgments?.[id]) || 0));
  const nodeMiss = n('MISS') + n('BAD'),
    nodeOk = n('MARVELOUS') + n('EXCELLENT') + n('GREAT') + n('GOOD');
  const total = Math.max(0, Math.floor(Number(result?.tickTotal) || 0) - Math.max(0, Math.floor(Number(nodeTotal) || 0)));
  return {
    total,
    just: Math.min(total, Math.max(0, Math.floor(Number(result?.tickJust) || 0) - nodeOk)),
    miss: Math.max(0, Math.floor(Number(result?.tickMiss) || 0) - nodeMiss)
  };
};
const mergeRhythmBestRecord = (current, result) => {
  const previous = normalizeRhythmBestRecord(current),
    score = Math.max(0, Math.floor(Number(result?.score) || 0));
  const isNewRecord = score > previous.bestScore;
  return normalizeRhythmBestRecord({
    ...previous,
    bestScore: isNewRecord ? score : previous.bestScore,
    judgments: isNewRecord ? result?.judgments : previous.judgments,
    nodeJudgments: isNewRecord ? result?.nodeJudgments : previous.nodeJudgments,
    maxCombo: Math.max(previous.maxCombo, Math.max(0, Math.floor(Number(result?.maxCombo) || 0))),
    played: true,
    clear: previous.clear || result?.cleared !== false,
    fullCombo: previous.fullCombo || result?.fullCombo === true,
    allExcellent: previous.allExcellent || result?.allExcellent === true,
    allMarvelous: previous.allMarvelous || result?.allMarvelous === true
  });
};
const RHYTHM_ACHIEVEMENT_LEDGER_KEY = 'mh_rhythm_achievements_v1';
const RHYTHM_ACHIEVEMENT_LEDGER_MAX = 4000;
const RHYTHM_ACHIEVEMENT_KINDS = Object.freeze([Object.freeze({
  id: 'fullCombo',
  short: 'FC',
  name: 'フルコンボ',
  rank: 1
}), Object.freeze({
  id: 'allExcellent',
  short: 'AE',
  name: 'オールエクセレント',
  rank: 2
}), Object.freeze({
  id: 'allMarvelous',
  short: 'AM',
  name: 'オールマーベラス',
  rank: 3
})]);
const RHYTHM_ACHIEVEMENT_KIND_IDS = Object.freeze(RHYTHM_ACHIEVEMENT_KINDS.map(kind => kind.id));
const rhythmAchievementId = (songId, difficultyId, kind) => `${songId}:${difficultyId}:${kind}`;
const parseRhythmAchievementId = id => {
  const text = String(id ?? '');
  const second = text.lastIndexOf(':'),
    first = second > 0 ? text.lastIndexOf(':', second - 1) : -1;
  if (first <= 0 || second <= first + 1) return null;
  const songId = text.slice(0, first),
    difficultyId = text.slice(first + 1, second),
    kind = text.slice(second + 1);
  if (songId.length > 80 || difficultyId.length > 20 || !RHYTHM_ACHIEVEMENT_KIND_IDS.includes(kind)) return null;
  return {
    songId,
    difficultyId,
    kind
  };
};
const rhythmAchievedKinds = record => {
  const am = record?.allMarvelous === true,
    ae = am || record?.allExcellent === true,
    fc = ae || record?.fullCombo === true;
  return RHYTHM_ACHIEVEMENT_KINDS.filter(kind => kind.id === 'allMarvelous' ? am : kind.id === 'allExcellent' ? ae : fc).map(kind => kind.id);
};
const emptyRhythmAchievementLedger = () => ({
  v: 1,
  items: {},
  claimed: {}
});
const rhythmAchievementClaimKey = (achievementId, ruleId) => `${achievementId}#${ruleId}`;
const rhythmAchievementTime = value => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};
const isRhythmAchievementClaimKey = key => {
  const text = String(key ?? ''),
    at = text.lastIndexOf('#');
  return at > 0 && at < text.length - 1 && text.length - at - 1 <= 40 && !!parseRhythmAchievementId(text.slice(0, at));
};
const normalizeRhythmAchievementLedger = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const isMap = v => v && typeof v === 'object' && !Array.isArray(v);
  const items = {},
    claimed = {};
  let count = 0;
  for (const [id, entry] of Object.entries(isMap(source.items) ? source.items : {})) {
    if (count >= RHYTHM_ACHIEVEMENT_LEDGER_MAX) break;
    if (!parseRhythmAchievementId(id)) continue;
    items[id] = {
      at: rhythmAchievementTime(isMap(entry) ? entry.at : entry)
    };
    count++;
  }
  for (const [key, at] of Object.entries(isMap(source.claimed) ? source.claimed : {})) {
    if (Object.keys(claimed).length >= RHYTHM_ACHIEVEMENT_LEDGER_MAX * 4) break;
    if (!isRhythmAchievementClaimKey(key)) continue;
    claimed[key] = rhythmAchievementTime(at) || 1;
  }
  return {
    v: 1,
    items,
    claimed
  };
};
const syncRhythmAchievementLedger = (ledger, bestRecords, {
  now = 0
} = {}) => {
  const current = normalizeRhythmAchievementLedger(ledger),
    items = {
      ...current.items
    },
    added = [];
  const records = bestRecords && typeof bestRecords === 'object' && !Array.isArray(bestRecords) ? bestRecords : {};
  const at = rhythmAchievementTime(now);
  for (const songId of Object.keys(records)) {
    const byDifficulty = records[songId];
    if (!byDifficulty || typeof byDifficulty !== 'object') continue;
    for (const difficultyId of Object.keys(byDifficulty)) {
      for (const kind of rhythmAchievedKinds(byDifficulty[difficultyId])) {
        const id = rhythmAchievementId(songId, difficultyId, kind);
        if (items[id] || !parseRhythmAchievementId(id)) continue;
        if (Object.keys(items).length >= RHYTHM_ACHIEVEMENT_LEDGER_MAX) break;
        items[id] = {
          at
        };
        added.push(id);
      }
    }
  }
  return {
    ledger: {
      ...current,
      items
    },
    added
  };
};
const RHYTHM_ACHIEVEMENT_REWARDS = Object.freeze([]);
const normalizeRhythmAchievementRules = list => {
  const seen = new Set(),
    out = [];
  const pick = (value, allowed) => Array.isArray(value) ? value.map(String).filter(item => !allowed || allowed.includes(item)) : null;
  for (const rule of Array.isArray(list) ? list : []) {
    if (!rule || typeof rule !== 'object') continue;
    const id = String(rule.id ?? '');
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || seen.has(id)) continue;
    const reward = rule.reward;
    if (!reward || typeof reward !== 'object' || typeof reward.type !== 'string' || !reward.type || reward.type.length > 30) continue;
    const kinds = rule.kinds == null ? null : pick(rule.kinds, RHYTHM_ACHIEVEMENT_KIND_IDS);
    if (kinds && !kinds.length) continue;
    seen.add(id);
    out.push({
      id,
      kinds,
      difficulties: rule.difficulties == null ? null : pick(rule.difficulties),
      songs: rule.songs == null ? null : pick(rule.songs),
      since: rhythmAchievementTime(rule.since),
      reward: {
        ...reward
      }
    });
  }
  return out;
};
const rhythmAchievementPending = (ledger, rules, eligible) => {
  const current = normalizeRhythmAchievementLedger(ledger),
    list = normalizeRhythmAchievementRules(rules),
    out = [];
  if (!list.length) return out;
  for (const achievementId of Object.keys(current.items).sort()) {
    const parsed = parseRhythmAchievementId(achievementId);
    if (!parsed || typeof eligible === 'function' && !eligible(parsed.songId, parsed.difficultyId)) continue;
    const at = current.items[achievementId].at;
    for (const rule of list) {
      if (rule.kinds && !rule.kinds.includes(parsed.kind)) continue;
      if (rule.difficulties && !rule.difficulties.includes(parsed.difficultyId)) continue;
      if (rule.songs && !rule.songs.includes(parsed.songId)) continue;
      if (rule.since > 0 && !(at >= rule.since)) continue;
      const key = rhythmAchievementClaimKey(achievementId, rule.id);
      if (current.claimed[key]) continue;
      out.push({
        key,
        achievementId,
        songId: parsed.songId,
        difficultyId: parsed.difficultyId,
        kind: parsed.kind,
        ruleId: rule.id,
        reward: {
          ...rule.reward
        }
      });
    }
  }
  return out;
};
const pandoraBossBgmForBattle = (heroId, currentWave, enemyId) => heroId === 'Pandora' && (enemyId === 'Moo' || currentWave === 10) ? 'pandora_boss' : null;
const eikiBossBgmForBattle = (heroId, currentWave, enemyId) => heroId === 'Eiki' && (enemyId === 'Moo' || currentWave === 10) ? 'eiki_boss' : null;
const DEFAULT_BGM_ARRANGEMENT = Object.freeze({
  flowerTrioStoryEvent: 'original_event_01',
  beyondSameSkyStoryEvent: 'original_event_01',
  desertCrownStoryEvent: 'original_event_01',
  nejiWaIpponStoryEvent: 'original_event_01',
  rhythmDungeonStoryEvent: 'original_event_01',
  sparklingPinkStoryEvent: 'melo_sparkling_pink_overture',
  kikiTwintailStoryEvent: 'melo_seasons_of_a_little_plaza',
  erubinJoinStoryEvent: 'original_event_01',
  rhythmGrandOpenEvent: 'kaze_ga_soyogu',
  cardBattleIntroEvent: 'atsu_cup_theme',
  cardCupStoryEvent: 'melo_toriko',
  pandoraWingsStoryEvent: 'melo_rebellion',
  kyukoJoinStoryEvent: 'original_event_01',
  atsuJoinStoryEvent: 'melo_against_my_own_shadow',
  tacticsTypesEvent: 'original_event_01',
  rhythmHellStoryEvent: 'melo_sheriruth',
  assistantChatStoryEvent: 'close_to_your_heart_alt',
  title: 'monster_hero_theme_alt',
  home: 'original_home',
  management: 'original_profile',
  market: 'original_market',
  temple: 'original_fusion',
  trainingMenu: 'original_home',
  trainingBoard: 'original_home',
  battle: 'original_battle',
  dullahan: 'original_dullahan',
  boss: 'original_boss',
  quickBattle: 'original_battle',
  quickDullahan: 'original_dullahan',
  quickMoo: 'original_boss',
  proBattle: 'original_pro_battle_01',
  proDullahan: 'melo_dullahan_steel_ghost',
  proMoo: 'original_pro_battle_02',
  extremeBattle: 'ichika_battle',
  extremeDullahan: 'melo_dullahan_clockwork',
  extremeMoo: 'ichika_boss',
  speciesBattle: 'original_battle',
  speciesDullahan: 'original_dullahan',
  speciesMoo: 'original_boss',
  tacticsIntroEvent: 'close_to_your_heart_alt',
  tacticsBattle: 'senjou_no_shippuu',
  tacticsMidBoss: 'melo_the_city_beneath_the_comets',
  tacticsBoss: 'makutsu_no_senritsu',
  autoBattle: 'monster_hero_theme',
  autoVictoryJingle: 'off',
  autoPostWaveBgm: 'off',
  autoRepeatResultBgm: 'off',
  clear: 'ichika_clear',
  enhance: 'original_enhance',
  result: 'original_result',
  gameOver: 'original_game_over',
  kikiIntro: 'original_event_01',
  momosukeIntro: 'six_eternel_remix',
  monbeatCupEvent: 'kaze_ga_soyogu',
  symphonyEvent: 'melo_mou_hitotsu_no_sekai_e',
  rhythmMultiEvent: 'melo_haruka',
  masuCallEvent: 'six_eternel',
  halloweenNightEvent: 'melo_crazy_party_night_full',
  rhythmModeSelect: 'pandora_boss_remix'
});
const BGM_BATTLE_MODE_TABS = Object.freeze([{
  id: 'challenge',
  label: 'チャレンジ',
  items: [['battle', '通常戦 BGM'], ['dullahan', 'デュラハン戦 BGM'], ['boss', 'ムー戦 BGM']]
}, {
  id: 'quick',
  label: 'クイック',
  items: [['quickBattle', '通常戦 BGM'], ['quickDullahan', 'デュラハン戦 BGM'], ['quickMoo', 'ムー戦 BGM']]
}, {
  id: 'pro',
  label: 'プロ',
  items: [['proBattle', '通常戦 BGM'], ['proDullahan', 'デュラハン戦 BGM'], ['proMoo', 'ムー戦 BGM']]
}, {
  id: 'extreme',
  label: '極限',
  items: [['extremeBattle', '通常戦 BGM'], ['extremeDullahan', 'デュラハン戦 BGM'], ['extremeMoo', 'ムー戦 BGM']]
}, ...(SPECIES_CHALLENGE_PUBLIC_RELEASE ? [{
  id: 'species',
  label: '種族',
  items: [['speciesBattle', '通常戦 BGM'], ['speciesDullahan', 'デュラハン戦 BGM'], ['speciesMoo', 'ムー戦 BGM']]
}] : []), ...(TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE ? [{
  id: 'tactics',
  label: 'タクティクス',
  items: [['tacticsBattle', '通常戦 BGM'], ['tacticsMidBoss', '中ボス戦 BGM'], ['tacticsBoss', 'ボス戦 BGM']]
}] : [])]);
const BGM_ARRANGEMENT_LEGACY_FALLBACK = Object.freeze({
  quickMoo: 'boss',
  proDullahan: 'dullahan',
  proMoo: 'boss',
  extremeDullahan: 'dullahan',
  extremeMoo: 'boss',
  speciesBattle: 'battle',
  speciesDullahan: 'dullahan',
  speciesMoo: 'boss'
});
const eventScriptBgmAt = (script, step) => {
  if (!Array.isArray(script) || !script.length) return null;
  const last = Math.max(0, Math.min(Number.isInteger(step) ? step : 0, script.length - 1));
  let found = null;
  for (let i = 0; i <= last; i += 1) {
    const id = script[i] && script[i].bgm;
    if (id === 'default') found = null;else if (typeof id === 'string' && BGM_TRACKS.some(t => t.id === id)) found = id;
  }
  return found;
};
const EVENT_BGM_FADE_MS = 800;
const EVENT_BGM_SCENES = Object.freeze({
  flower3_2026_ep1: 'flowerTrioStoryEvent',
  flower3_2026_ep2: 'flowerTrioStoryEvent',
  flower3_2026_ep3: 'flowerTrioStoryEvent',
  flower3_2026_ep4: 'flowerTrioStoryEvent',
  flower3_2026_ep5: 'flowerTrioStoryEvent',
  flower3_2026_ep6: 'flowerTrioStoryEvent',
  flower3_2026_ep7: 'flowerTrioStoryEvent',
  flower3_2026_ep8: 'flowerTrioStoryEvent',
  beyond_same_sky_story: 'beyondSameSkyStoryEvent',
  desert_crown_story: 'desertCrownStoryEvent',
  neji_wa_ippon_story: 'nejiWaIpponStoryEvent',
  rhythm_dungeon_story_1: 'rhythmDungeonStoryEvent',
  rhythm_dungeon_story_2: 'rhythmDungeonStoryEvent',
  rhythm_dungeon_story_3: 'rhythmDungeonStoryEvent',
  rhythm_dungeon_story_4: 'rhythmDungeonStoryEvent',
  rhythm_dungeon_story_5: 'rhythmDungeonStoryEvent',
  sparkling_pink_kiki_story: 'sparklingPinkStoryEvent',
  kiki_twintail_2026_11: 'kikiTwintailStoryEvent',
  erubin_join_2026_11: 'erubinJoinStoryEvent',
  rhythm_grand_open_teaser: 'rhythmGrandOpenEvent',
  rhythm_grand_open: 'rhythmGrandOpenEvent',
  card_battle_intro_2026: 'cardBattleIntroEvent',
  card_cup_2026_10_31: 'cardCupStoryEvent',
  pandora_wings_2026_ep1: 'pandoraWingsStoryEvent',
  pandora_wings_2026_ep2: 'pandoraWingsStoryEvent',
  pandora_wings_2026_ep3: 'pandoraWingsStoryEvent',
  pandora_wings_2026_ep4: 'pandoraWingsStoryEvent',
  pandora_wings_2026_ep5: 'pandoraWingsStoryEvent',
  pandora_wings_2026_ep6: 'pandoraWingsStoryEvent',
  pandora_wings_2026_ep7: 'pandoraWingsStoryEvent',
  pandora_wings_2026_ep8: 'pandoraWingsStoryEvent',
  kyuko_join_2026_10_22: 'kyukoJoinStoryEvent',
  atsu_join_2026_10_22: 'atsuJoinStoryEvent',
  tactics_types: 'tacticsTypesEvent',
  kiki_intro: 'kikiIntro',
  rhythm_hell_story: 'rhythmHellStoryEvent',
  assistant_chat_story: 'assistantChatStoryEvent',
  momosuke_intro: 'momosukeIntro',
  monbeat_cup_2026_09: 'monbeatCupEvent',
  monbeat_cup_2026_09_thanks: 'monbeatCupEvent',
  symphony_2026_09_17: 'symphonyEvent',
  symphony_2026_09_17_thanks: 'symphonyEvent',
  tactics_intro: 'tacticsIntroEvent',
  beat_point_always_2026_09_24: 'monbeatCupEvent',
  rhythm_six_lane_2026_09_26: 'monbeatCupEvent',
  beat_point_up_2026_09_28: 'monbeatCupEvent',
  rhythm_multi_friends_2026_10_03: 'rhythmMultiEvent',
  rhythm_masu_call_2026_10_07: 'masuCallEvent',
  halloween_night_2026_part1: 'halloweenNightEvent',
  raid_jack_howto_2026_10_04: 'halloweenNightEvent',
  raid_jack_rhythm_story_2026_10_06: 'halloweenNightEvent',
  raid_jack_story_1b: 'halloweenNightEvent',
  raid_jack_story_2: 'halloweenNightEvent',
  raid_jack_story_3: 'halloweenNightEvent',
  raid_jack_story_4: 'halloweenNightEvent',
  raid_jack_story_5: 'halloweenNightEvent',
  raid_jack_story_6: 'halloweenNightEvent',
  raid_jack_ending_cleared: 'halloweenNightEvent',
  raid_jack_ending_notcleared: 'halloweenNightEvent'
});
const BGM_PRO_DEFAULT_MIGRATION_KEY = 'mh_bgm_pro_default_migrated_v1';
const BGM_PRO_PREVIOUS_DEFAULTS = Object.freeze({
  proBattle: 'original_battle',
  proDullahan: 'original_dullahan',
  proMoo: 'original_boss'
});
const migrateBgmDefaults = (arrangement, previousDefaults) => {
  const next = {
    ...arrangement
  };
  let changed = false;
  Object.entries(previousDefaults).forEach(([scene, previousDefault]) => {
    if (next[scene] !== previousDefault) return;
    const nextDefault = DEFAULT_BGM_ARRANGEMENT[scene];
    if (!nextDefault || nextDefault === previousDefault) return;
    next[scene] = nextDefault;
    changed = true;
  });
  return {
    changed,
    arrangement: changed ? next : arrangement
  };
};
const migrateProBgmDefaults = arrangement => migrateBgmDefaults(arrangement, BGM_PRO_PREVIOUS_DEFAULTS);
const BGM_DULLAHAN_DEFAULT_MIGRATION_KEY = 'mh_bgm_dullahan_default_migrated_v1';
const BGM_DULLAHAN_PREVIOUS_DEFAULTS = Object.freeze({
  quickDullahan: 'original_dullahan',
  quickMoo: 'original_boss',
  proDullahan: 'original_pro_battle_01'
});
const migrateDullahanBgmDefaults = arrangement => migrateBgmDefaults(arrangement, BGM_DULLAHAN_PREVIOUS_DEFAULTS);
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
const BGM_TOGGLE_SCENES = new Set(['autoVictoryJingle', 'autoPostWaveBgm', 'autoRepeatResultBgm']);
const BGM_EVENT_DEFAULT_OVERRIDES = Object.freeze([Object.freeze({
  scene: 'halloweenNightEvent',
  track: 'melo_crazy_party_night_full',
  replaces: Object.freeze(['melo_crazy_party_night'])
}), Object.freeze({
  scene: 'management',
  track: 'melo_crazy_party_night_full',
  replaces: Object.freeze(['original_profile']),
  campaignId: 'halloween_night_2026'
})]);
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
const SCREEN_THEME_STORAGE_KEY = 'mh_screen_theme_v1';
const SCREEN_THEME_HALLOWEEN_UNTIL = Date.parse(typeof HALLOWEEN_NIGHT_END_AT === 'string' ? HALLOWEEN_NIGHT_END_AT : '2026-11-01T04:00:00+09:00');
const SCREEN_THEME_CHOICES = [{
  id: 'auto',
  label: 'おまかせ'
}, {
  id: 'halloween',
  label: 'ハロウィン'
}, {
  id: 'classic',
  label: 'クラシック'
}];
const SCREEN_THEME_CATEGORIES = [{
  id: 'menu',
  label: 'メニュー画面',
  desc: '設定・ミッション・ギフト・図鑑・M/B管理など'
}, {
  id: 'market',
  label: 'マーケット',
  desc: 'マーケット'
}, {
  id: 'temple',
  label: '神殿',
  desc: '神殿と、マスモンの再生・合体・転生など'
}, {
  id: 'battle',
  label: 'モンヒロバトル',
  desc: 'バトル選択・バトル中・リザルト'
}, {
  id: 'rhythm',
  label: 'モンヒロビート',
  desc: '曲選び・演奏画面'
}];
const SCREEN_THEME_READY_CATEGORIES = SCREEN_THEME_CATEGORIES.filter(category => category.ready !== false);
const screenThemeFor = (screenTheme, category, now = Date.now()) => SCREEN_THEME_READY_CATEGORIES.some(c => c.id === category) ? resolveScreenTheme(screenTheme && screenTheme[category], now) : 'classic';
const resolveScreenTheme = (value, now = Date.now()) => value === 'halloween' || value === 'classic' ? value : now < SCREEN_THEME_HALLOWEEN_UNTIL ? 'halloween' : 'classic';
const normalizeScreenThemeChoice = value => SCREEN_THEME_CHOICES.some(choice => choice.id === value) ? value : 'auto';
const normalizeScreenTheme = value => Object.fromEntries(SCREEN_THEME_CATEGORIES.map(category => [category.id, normalizeScreenThemeChoice(value && typeof value === 'object' ? value[category.id] : null)]));
const SCREEN_THEME_BATTLE_STATES = new Set(['BATTLE', 'BATTLE_TUTORIAL', 'BATTLE_MENU', 'BATTLE_MODE_SELECT', 'BATTLE_SYSTEM_SELECT', 'BATTLE_DIFFICULTY_SELECT', 'EXTREME_DIFFICULTY_SELECT', 'SPECIES_CHALLENGE_SELECT', 'BATTLE_SCORE_RANKING', 'PICK_HERO', 'PICK_ALLY', 'PICK_SLOT', 'PICK_TEACHING', 'PICK_PRO_ALLIES', 'REWARD_PICK', 'UPGRADE_SKILL', 'WAVE_RESULT', 'CHAMPION', 'QUICK_GROWTH', 'QUICK_JOIN', 'SKIP_PICK', 'SKIP_RESULT', 'AUTO_SETTINGS']);
const SCREEN_THEME_TEMPLE_STATES = new Set(['TEMPLE', 'MASU_REGENERATION', 'MASU_REGENERATION_DETAIL', 'MASU_DONATION', 'MASU_OFFERING', 'MASU_FUSION', 'MASU_REBIRTH', 'MASU_REINCARNATE', 'MASU_TRANSCENDENCE', 'MASU_SOUL_RANK', 'MASU_SOUL_TRAITS', 'MASU_ENHANCE', 'MASU_TRANSCEND_ENHANCE', 'MASU_AUTO_ENHANCE']);
const screenThemeCategory = (gameState, rhythmOpen = false) => {
  if (rhythmOpen || String(gameState || '').startsWith('RHYTHM_')) return 'rhythm';
  if (SCREEN_THEME_BATTLE_STATES.has(gameState)) return 'battle';
  if (gameState === 'BREEDER_MARKET') return 'market';
  if (SCREEN_THEME_TEMPLE_STATES.has(gameState)) return 'temple';
  return 'menu';
};
const TITLE_ART_STORAGE_KEY = 'mh_title_art';
const TITLE_ART_XMAS_FROM = () => Date.parse(typeof RAID_XMAS_START_AT === 'string' ? RAID_XMAS_START_AT : '2026-11-28T10:00:00+09:00');
const TITLE_ART_XMAS_UNTIL = () => Date.parse(typeof RAID_XMAS_EVENT === 'object' && RAID_XMAS_EVENT && typeof RAID_XMAS_EVENT.endAt === 'string' ? RAID_XMAS_EVENT.endAt : '2026-12-31T04:00:00+09:00');
const TITLE_ART_OPTIONS = [{
  id: 'xmas',
  label: 'クリスマス',
  desc: '雪の夜の広場。モッチーたちがクリスマスの装いでお出迎え',
  src: 'data/images/title-screen-xmas.jpg',
  squareSrc: 'data/images/title-screen-xmas-square.jpg',
  wideSrc: 'data/images/title-screen-xmas-wide.jpg',
  from: TITLE_ART_XMAS_FROM
}, {
  id: 'halloween',
  label: 'ハロウィン',
  desc: '月夜のお城とかぼちゃ。モッチーたちが仮装してお出迎え',
  src: 'data/images/title-screen-halloween.jpg',
  squareSrc: 'data/images/title-screen-halloween-square.jpg',
  wideSrc: 'data/images/title-screen-halloween-wide.jpg'
}, {
  id: 'classic',
  label: 'クラシック',
  desc: 'これまでのタイトル画面',
  src: 'data/images/title-screen-clean.jpg'
}];
const DEFAULT_TITLE_ART = 'auto';
const normalizeTitleArt = value => value === 'auto' || TITLE_ART_OPTIONS.some(option => option.id === value) ? value : DEFAULT_TITLE_ART;
const titleArtAvailable = (option, now = Date.now()) => !!option && (typeof option.from !== 'function' || now >= option.from());
const titleArtOptionsAt = (now = Date.now()) => TITLE_ART_OPTIONS.filter(option => titleArtAvailable(option, now));
const titleArtXmasOpenAt = (now = Date.now()) => now >= TITLE_ART_XMAS_FROM() && now < TITLE_ART_XMAS_UNTIL();
const resolveTitleArt = (value, now = Date.now()) => {
  const v = normalizeTitleArt(value);
  if (v === 'auto') return titleArtXmasOpenAt(now) ? 'xmas' : resolveScreenTheme('auto', now);
  return titleArtAvailable(TITLE_ART_OPTIONS.find(option => option.id === v), now) ? v : resolveScreenTheme('auto', now);
};
const titleArtShapeOf = (width, height) => {
  const ratio = Number(width) > 0 && Number(height) > 0 ? width / height : 0.5;
  return ratio < 0.81 ? 'portrait' : ratio < 1.44 ? 'square' : 'wide';
};
const titleArtSrc = (value, shape = 'portrait') => {
  const option = TITLE_ART_OPTIONS.find(item => item.id === resolveTitleArt(value));
  const kind = shape === true ? 'wide' : shape;
  if (kind === 'wide' && option.wideSrc) return option.wideSrc;
  if (kind === 'square' && option.squareSrc) return option.squareSrc;
  return option.src;
};
const HOME_ART_STORAGE_KEY = 'mh_home_art';
const HOME_ART_XMAS_FROM = () => Date.parse(typeof RAID_XMAS_START_AT === 'string' ? RAID_XMAS_START_AT : '2026-11-28T10:00:00+09:00');
const HOME_ART_XMAS_UNTIL = () => Date.parse(typeof RAID_XMAS_EVENT === 'object' && RAID_XMAS_EVENT && typeof RAID_XMAS_EVENT.endAt === 'string' ? RAID_XMAS_EVENT.endAt : '2026-12-31T04:00:00+09:00');
const HOME_ART_OPTIONS = [{
  id: 'xmas',
  label: 'クリスマス',
  desc: '雪の夜、イルミネーションがきらめく村の広場',
  src: 'data/images/home-background-xmas.jpg',
  squareSrc: 'data/images/home-background-xmas-square.jpg',
  wideSrc: 'data/images/home-background-xmas-wide.jpg',
  from: HOME_ART_XMAS_FROM
}, {
  id: 'halloween',
  label: 'ハロウィン',
  desc: 'かぼちゃの灯りがともる、月夜の村の広場',
  src: 'data/images/home-background-halloween.jpg',
  wideSrc: 'data/images/home-background-halloween-wide.jpg'
}, {
  id: 'classic',
  label: 'クラシック',
  desc: 'これまでの村の広場',
  src: 'data/images/home-background.jpg',
  squareSrc: 'data/images/home-background-square.jpg',
  wideSrc: 'data/images/home-background-wide.jpg'
}];
const DEFAULT_HOME_ART = 'auto';
const normalizeHomeArt = value => value === 'auto' || HOME_ART_OPTIONS.some(option => option.id === value) ? value : DEFAULT_HOME_ART;
const homeArtAvailable = (option, now = Date.now()) => !!option && (typeof option.from !== 'function' || now >= option.from());
const homeArtOptionsAt = (now = Date.now()) => HOME_ART_OPTIONS.filter(option => homeArtAvailable(option, now));
const homeArtXmasOpenAt = (now = Date.now()) => now >= HOME_ART_XMAS_FROM() && now < HOME_ART_XMAS_UNTIL();
const resolveHomeArt = (value, now = Date.now()) => {
  const v = normalizeHomeArt(value);
  if (v === 'auto') return homeArtXmasOpenAt(now) ? 'xmas' : resolveScreenTheme('auto', now);
  return homeArtAvailable(HOME_ART_OPTIONS.find(option => option.id === v), now) ? v : resolveScreenTheme('auto', now);
};
const homeArtSrc = (value, shape = 'portrait') => {
  const option = HOME_ART_OPTIONS.find(item => item.id === resolveHomeArt(value));
  const kind = shape === true ? 'wide' : shape;
  if (kind === 'wide' && option.wideSrc) return option.wideSrc;
  if (kind === 'square' && option.squareSrc) return option.squareSrc;
  return option.src;
};
const homeArtIsWide = (value, shape = false) => {
  const kind = shape === true ? 'wide' : shape;
  return kind === 'wide' && !!HOME_ART_OPTIONS.find(item => item.id === resolveHomeArt(value)).wideSrc;
};
const homeArtIsSquare = (value, shape = 'portrait') => {
  const kind = shape === true ? 'wide' : shape;
  return kind === 'square' && !!HOME_ART_OPTIONS.find(item => item.id === resolveHomeArt(value)).squareSrc;
};
