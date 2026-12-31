#!/usr/bin/env node
// 難易度レベル（Lv.）の物差しが、ずれていないことを毎回確かめる。
//
//   node tools/mode/rhythm-chart-level-check.js
//
// 【なぜ要るか】
// レベルは「Monster Hero 候補v3 の MASTER = Lv.30」を基準にした相対の数字なので、
// 譜面を作り直すたびに全曲の意味が変わる。ランタイムに書いてある表が
// **いまの譜面から計算した値と一致している**ことを機械で確かめておかないと、
// 譜面だけ更新してレベルが古いまま、という食い違いに気づけない。
'use strict';
const fs=require('fs');
const path=require('path');
const {chartLevel,chartStrain,songLevels,loadRuntimeSongs,LEVEL_ANCHOR,LEVEL_SCALE,LEVEL_MIN,LEVEL_MAX,LEVEL_MIN_NOTES}
  =require('./rhythm-chart-level.js');

const ROOT=path.resolve(__dirname,'..','..');
// 固定した物差しと、基準の曲に許すずれ(下の「1. 基準点」を見る)
const LEVEL_SCALE_FIXED=23.2739,LEVEL_ANCHOR_TOLERANCE=1;
let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'✓':'✗'} ${name}${detail?` (${detail})`:''}`);if(!ok)failed++;};

const {RHYTHM_SONGS,RHYTHM_DIFFICULTIES,RHYTHM_DEMO_SONG_IDS}=loadRuntimeSongs();
const runtime=fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8');

// --- 1. 基準点 ---
{
  const song=RHYTHM_SONGS.find(entry=>entry.songId===LEVEL_ANCHOR.songId);
  check('基準の曲がランタイムにある',!!song,LEVEL_ANCHOR.songId);
  if(song){
    const chart=song.difficulties[LEVEL_ANCHOR.difficulty];
    // ★物差し(LEVEL_SCALE)は固定する(2026-09-27・ユーザー指示「今後の運用に適した設定にして」)。
    //   基準の曲も作り直しのたびに少し変わる(6レーンで作り直したあと Lv.29 になった)。そのたびに取り直すと、
    //   何も変わっていない他の曲のレベルまで上下する(取り直すと115譜面のうち57譜面が +1 だった)。
    //   基準は「物差しを決めたときの目印」として扱い、作り直しで ±1 動くのは許す。大きくずれたら物差しを見直す合図
    // 2026-12-10 r1210-092: 表示の Lv. は難易度ごとの割合(DIFFICULTY_LEVEL_FACTOR・MASTER ×0.95)を掛けたあとの値になった。
    //   物差し(LEVEL_SCALE)そのものは変えていないので、基準は「割合を掛ける前の、物差しで測った値」で見る
    {const {levelFromRaw,DIFFICULTY_LEVEL_FACTOR}=require('./rhythm-chart-level.js');
      const ruler=levelFromRaw(chartStrain(chart,{songId:LEVEL_ANCHOR.songId,difficulty:LEVEL_ANCHOR.difficulty}).raw);
      check(`基準（${LEVEL_ANCHOR.songId} ${LEVEL_ANCHOR.difficulty}）が物差しで Lv.${LEVEL_ANCHOR.level}±${LEVEL_ANCHOR_TOLERANCE} に収まっている`,
        Math.abs(ruler-LEVEL_ANCHOR.level)<=LEVEL_ANCHOR_TOLERANCE,`物差しで Lv.${ruler} / 表示 Lv.${chart.level}(×${DIFFICULTY_LEVEL_FACTOR[LEVEL_ANCHOR.difficulty]})`);}
    check('基準の譜面から計算した値も同じ範囲',Math.abs(chartLevel(chart).level-LEVEL_ANCHOR.level)<=LEVEL_ANCHOR_TOLERANCE,
      `計算 Lv.${chartLevel(chart).level} / 生の値 ${chartStrain(chart)?.raw}`);
    check('物差し(LEVEL_SCALE)を黙って取り直していない',LEVEL_SCALE===LEVEL_SCALE_FIXED,
      `いま ${LEVEL_SCALE} / 決めた値 ${LEVEL_SCALE_FIXED}(取り直すと全曲のレベルが動く。変えるときはユーザーに確かめてからここも直す)`);
  }
}

// --- 2. ランタイムの表が、いまの譜面から計算した値と一致している ---
{
  const mismatched=[];
  for(const song of RHYTHM_SONGS){
    // 曲えらびに出る数字は songLevels() が決める（生の値が上なら表示も必ず1以上上げる）。
    // 1難易度ずつ chartLevel() で測ると、その手当てのぶんだけ食い違って見える。
    const levels=songLevels(song,RHYTHM_DIFFICULTIES);
    for(const difficulty of RHYTHM_DIFFICULTIES){
      const chart=song.difficulties[difficulty.id];
      const computed=levels[difficulty.id].level;
      // 数個しか無い確認用の型は測れない（そのときは譜面が持っている値をそのまま使う）
      // HELL(6段目)は譜面がある曲だけにある。無い曲は測らない
      if(!chart||chart.totalNotes<LEVEL_MIN_NOTES)continue;
      if(chart.level!==computed)mismatched.push(`${song.songId} ${difficulty.id}: 表 ${chart.level} / 計算 ${computed}`);
    }
  }
  check('全曲・全難易度のレベルが、いまの譜面から計算した値と一致している',
    mismatched.length===0,mismatched.slice(0,4).join(' / ')
      +(mismatched.length>4?` ほか${mismatched.length-4}件`:'')
      +(mismatched.length?'（node tools/mode/rhythm-chart-level.js --write で直す）':''));
}

// --- 3. 表はツールが書く場所にあり、手書きしていない ---
{
  check('レベル表がマーカーの内側にある',
    runtime.includes('// <rhythm-chart-levels>')&&runtime.includes('// </rhythm-chart-levels>'));
  check('レベルを差し替える口が1か所にまとまっている',
    // 6レーン化(2026-09-26)で、譜面は道の上へ寄せる rhythmChartOnRoad(…) に包んでから渡す形になった。どちらの形でも通す
    runtime.includes('const rhythmChartWithLevel=')
      &&/rhythmChartWithLevel\(song\.songId,id,(?:rhythmChartOnRoad\()?song\.difficulties\[id\]/.test(runtime));
  check('レベル表は手で決めない、と書いてある',runtime.includes('rhythm-chart-level.js が'));
}

// --- 4. レベルの並びが難易度の順になっている（同じ曲の中で下がらない） ---
{
  const broken=[];
  for(const song of RHYTHM_SONGS){
    const levels=RHYTHM_DIFFICULTIES
      .map(difficulty=>({id:difficulty.id,chart:song.difficulties[difficulty.id]}))
      .filter(entry=>entry.chart&&entry.chart.totalNotes>=LEVEL_MIN_NOTES);
    // テスト用の譜面は、難易度ごとに別々の確認内容を入れてあるので順番を持たない。
    // 曲えらびへ出る曲(RHYTHM_DEMO_SONG_IDS)は全部見る。以前は songId の綴りで
    // 拾っていたため、stay_with_me や kiki_issen のような正式曲が丸ごと外れていた。
    const released=RHYTHM_DEMO_SONG_IDS.includes(song.songId)||/candidate|six_eternel/.test(song.songId);
    if(!released)continue;
    for(let i=1;i<levels.length;i++){
      if(levels[i].chart.level<levels[i-1].chart.level){
        broken.push(`${song.songId} ${levels[i-1].id}(${levels[i-1].chart.level})→${levels[i].id}(${levels[i].chart.level})`);
      }
    }
  }
  check('本物の曲は、難易度が上がるほどレベルも上がる',broken.length===0,broken.join(' / '));
}

// --- 4b. 空中の段(HELL)は、空中のぶんだけが数字に効く(2026-10-10・社長「空中のぶんを数字に足す」) ---
// 空中のノーツが無い譜面は1つも数字が変わらないこと、HELL は空中のぶんだけ MASTER より重くなることを見る。
// Sheriruth の HELL は 2026-10-11 に案Z・高さの差39%で組み直した(MASTER の写しではない)ので、空中を地上へ戻すと
// 空中⇄地上の切り替えのぶんだけ生の値が下がり、切り替えを1度も数えなくなることを見る
{
  const hasSky=chart=>(chart&&Array.isArray(chart.notes)?chart.notes:[]).some(note=>Number(note.skyHeight)>0
    ||(Array.isArray(note.slidePoints)&&note.slidePoints.some(point=>Number(point.sky)>0)));
  const grounded=chart=>({...chart,notes:chart.notes.map(note=>({...note,skyHeight:0,
    ...(Array.isArray(note.slidePoints)?{slidePoints:note.slidePoints.map(point=>({...point,sky:0}))}:{})}))});
  const skyless=[];
  for(const song of RHYTHM_SONGS){
    for(const difficulty of RHYTHM_DIFFICULTIES){
      const chart=song.difficulties[difficulty.id];
      if(!chart||hasSky(chart))continue;
      const strain=chartStrain(chart);
      if(strain&&strain.parts.skySwitch!==0)skyless.push(`${song.songId} ${difficulty.id}`);
    }
  }
  check('空中のノーツが無い譜面では、空中⇄地上の切り替えを1度も数えない',skyless.length===0,skyless.join(' / '));
  const sheriruth=RHYTHM_SONGS.find(song=>song.songId==='sheriruth');
  // 公開前は HELL をデバッグの試作の枠(RHYTHM_PROTO_SONGS の sheriruth_hell_debug)に置いている。公開したら公開曲のほうを見る
  const hellDebug=(loadRuntimeSongs().RHYTHM_PROTO_SONGS||[]).find(song=>song.songId==='sheriruth_hell_debug');
  const hell=(sheriruth&&sheriruth.difficulties.HELL)||(hellDebug&&hellDebug.difficulties.HELL),master=sheriruth&&sheriruth.difficulties.MASTER;
  check('Sheriruth HELL の譜面が見つかる(公開曲かデバッグの試作の枠)',!!(hell&&hell.notes&&hell.notes.length));
  if(hell&&master){
    // 公開前は表(RHYTHM_CHART_LEVELS)を通らないので、譜面に書いた Lv. が式の値と一致しているかも見る
    // 社長の値(LEVEL_OVERRIDES の sheriruth_hell_debug)があればその値、無ければ式の値と同じか
    {const {shownLevel,LEVEL_OVERRIDES}=require('./rhythm-chart-level.js');const want=shownLevel('sheriruth_hell_debug','HELL',hell),over=(LEVEL_OVERRIDES.sheriruth_hell_debug||{}).HELL;
      check(`Sheriruth HELL の Lv. が${Number.isFinite(over)?'社長の値':'式で出した値'}と同じ`,hell.level===want,`譜面 Lv.${hell.level} / ${Number.isFinite(over)?`社長の値 Lv.${over}・`:''}式 Lv.${chartLevel(hell).level}`);}
    const back=chartStrain(grounded(hell)),masterStrain=chartStrain(master),hellStrain=chartStrain(hell);
    check('Sheriruth HELL の空中を地上へ戻すと、空中のぶんだけ生の値が下がる',back.raw<hellStrain.raw&&back.parts.skySwitch===0&&hellStrain.parts.skySwitch>0,
      `戻した HELL ${back.raw}(切り替え ${back.parts.skySwitch}) / HELL ${hellStrain.raw}(切り替え ${hellStrain.parts.skySwitch})`);
    // 空中を測る式(2026-10-13 社長「今後作るものは測る形で。今あるものは変えなくていい」): 空中のある譜面の式の Lv. は、空中の難しさを
    // 1ノーツの重さに足した生の値そのもの(一律の倍率ではない)で、空中を地上と見なした Lv. より下にならない
    {const {levelFromRaw}=require('./rhythm-chart-level.js');const groundLv=chartLevel(grounded(hell)).level,lv=chartLevel(hell);
      check('Sheriruth HELL の式の Lv. は、空中込みの生の値から測った値(空中を地上と見なした Lv. 以上)',lv.level===levelFromRaw(lv.strain.raw)&&lv.level>=groundLv,`式 Lv.${lv.level} / 地上と見なして Lv.${groundLv}`);}
    // 公開中の HELL 4曲の表示(2026-10-20 夕方からは新しい測り方 v2 の値。下の 5-2 で9譜面まとめて見る)
    {const {shownLevel,loadRuntimeSongs:loadSongs}=require('./rhythm-chart-level.js');const all=[...(loadSongs().RHYTHM_PROTO_SONGS||[])];
      // 2026-12-22 社長が一覧を見て決めた値(rhythm-level-approved.json。前は 51・64・20・49)
      for(const [id,d,want] of [['sheriruth_hell_debug','HELL',66],['grievous_lady_hell','MASTER',76],['kaze_ga_soyogu_hell_debug','HELL',19],['against_my_own_shadow_hell_debug','HELL',46]]){
        const s=all.find(x=>x.songId===id),c=s&&s.difficulties[d];
        check(`公開中の HELL ${id} の表示は Lv.${want}(社長が決めた一覧の値)`,!!c&&shownLevel(id,d,c)===want&&c.level===want,`譜面 Lv.${c&&c.level} / 表示 ${c&&shownLevel(id,d,c)}`);}}
    check('Sheriruth HELL は空中のぶん MASTER より重い',hellStrain.raw>masterStrain.raw&&hell.level>master.level,
      `HELL 生${hellStrain.raw} Lv.${hell.level} / MASTER 生${masterStrain.raw} Lv.${master.level}`);
  }
}

// --- 5. レベルが決めた範囲に収まっている ---
{
  const out=[];
  for(const song of RHYTHM_SONGS){
    for(const difficulty of RHYTHM_DIFFICULTIES){
      const chart=song.difficulties[difficulty.id];
      // HELL(6段目)は譜面がある曲だけにある。無い曲は測らない
      if(!chart||chart.totalNotes<LEVEL_MIN_NOTES)continue;
      if(!(chart.level>=LEVEL_MIN&&chart.level<=LEVEL_MAX))out.push(`${song.songId} ${difficulty.id}=${chart.level}`);
    }
  }
  check(`レベルが ${LEVEL_MIN}〜${LEVEL_MAX} に収まっている`,out.length===0,out.join(' / '));
}

// --- 5-2. 新しい測り方(v2・2026-10-20)。これから足す曲だけに使い、いまある曲の表示は1つも動かさない ---
{
  const L=require('./rhythm-chart-level.js');
  const {RHYTHM_PROTO_SONGS}=loadRuntimeSongs();
  const all=[...RHYTHM_SONGS,...(RHYTHM_PROTO_SONGS||[])];
  // 2026-10-21 社長の指示で HELL を作り直した5譜面だけは v3 で測る(見分けにくい形なしで作り直したので、新しい測り方の値を出す)
  const REWORKED_V3=['toward_the_stars_short_hell_debug','rose_hell_debug','rose_short_hell_debug','sad_song_hell_debug','sad_song_short_hell_debug',
    'sheriruth_hell_debug','grievous_lady_hell','kaze_ga_soyogu_hell_debug','against_my_own_shadow_hell_debug',
    // 2026-10-21 社長「全曲ヘルを実装して」: 34曲の HELL(新しく作ったので v3)
    'mf_ichika_mix_hell_debug','monster_hero_hell_debug','monster_hero_another_hell_debug','six_eternel_beat_hell_debug','six_eternel_remix_hell_debug','stay_with_me_hell_debug','kiki_issen_hell_debug','close_to_your_heart_hell_debug','eiki_boss_remix_hell_debug','pandora_boss_remix_hell_debug','dullahan_hell_debug','dullahan_clockwork_hell_debug','toriko_hell_debug','4u_hitasura_hell_debug','kindan_no_resistance_hell_debug','crossing_field_hell_debug','nothing_without_you_hell_debug','mou_hitotsu_no_sekai_e_hell_debug','senjou_no_shippuu_hell_debug','makutsu_no_senritsu_hell_debug','the_city_beneath_the_comets_hell_debug','freedom_dive_hell_debug','only_my_railgun_hell_debug','big_bridge_no_shitou_hell_debug','rising_hope_hell_debug','haruka_hell_debug','stay_with_me_short_hell_debug','kiki_issen_short_hell_debug','crazy_party_night_hell_debug','crazy_party_night_full_hell_debug','emerald_rush_hell_debug','wrath_of_the_thorn_king_hell_debug','monster_hell_debug','monster_short_hell_debug'];
  // 2026-10-21 に足した ANiMA・Journey の HELL(新しく足した譜面なので v1 の一覧には入れない・v3 で測る)
  REWORKED_V3.push('anima_hell_debug','journey_hell_debug');
  // 2026-10-21 の新曲 BLACK SHOUT(新曲は v3 で測る)
  REWORKED_V3.push('black_shout','black_shout_hell_debug');
  // 2026-10-23 に足した新曲 light player・月が満ちる前に(全編と short ver.・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('light_player','light_player_hell_debug','light_player_short','light_player_short_hell_debug','tsuki_ga_michiru_mae_ni','tsuki_ga_michiru_mae_ni_hell_debug','tsuki_ga_michiru_mae_ni_short','tsuki_ga_michiru_mae_ni_short_hell_debug');
  // 2026-11-01 に足した新曲 Rebellion ～Beyond the Lock～(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('rebellion','rebellion_hell_debug','rebellion_short','rebellion_short_hell_debug');
  // 2026-11-01 に足した新曲 Altar of the World Tree, Beneath the White Night(全編と short ver.・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('altar_world_tree','altar_world_tree_hell_debug','altar_world_tree_short','altar_world_tree_short_hell_debug');
  // 2026-11-05 に足した新曲 Evans(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('evans','evans_hell_debug');
  // 2026-11-07 に足した新曲 ヒューマノイド(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('humanoid','humanoid_hell_debug');
  // 2026-11-11 に足した新曲 LAMIA(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('lamia','lamia_hell_debug');
  // 2026-11-11 に足した新曲 サウダージ(通常版・short ver.。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('saudade','saudade_short','saudade_hell_debug','saudade_short_hell_debug');
  // 2026-11-12 に足した新曲 メガロバニア2曲(サンズ戦・スマブラver。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('megalovania_sans','megalovania_smash','megalovania_sans_hell_debug','megalovania_smash_hell_debug');
  // 2026-11-14 に足した新曲 departure!・RPG・Midnight Studio(通常版と short ver.。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('departure','departure_short','rpg','rpg_short','midnight_studio','midnight_studio_short','departure_hell_debug','departure_short_hell_debug','rpg_hell_debug','rpg_short_hell_debug','midnight_studio_hell_debug','midnight_studio_short_hell_debug');
  // 2026-11-15 に足した新曲 Hopes and Dreams(通常版と short ver.。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('hopes_and_dreams','hopes_and_dreams_short','hopes_and_dreams_hell_debug','hopes_and_dreams_short_hell_debug');
  // 2026-11-15 に足した新曲 Sparkling Pink Overture(1曲・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('sparkling_pink_overture','sparkling_pink_overture_hell_debug');
  // 2026-11-18 に足した新曲 英雄の証(戦闘版とミラクル☆ミルクティ版・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('eiyuu_no_akashi','eiyuu_no_akashi_hell_debug','eiyuu_no_akashi_milktea','eiyuu_no_akashi_milktea_hell_debug');
  // 2026-11-19 に足した新曲 グルメレース(64 ver.・DX ver.。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('gourmet_race_64','gourmet_race_dx','gourmet_race_64_hell_debug','gourmet_race_dx_hell_debug');
  // 2026-11-19 に足した新曲 Dr.WILY STAGE 1(原曲とおっくせんまん版・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('dr_wily_stage_1','dr_wily_stage_1_hell_debug','dr_wily_stage_1_okkussenman','dr_wily_stage_1_okkussenman_hell_debug');
  // 2026-11-19 に足した新曲 Erfolg(原曲とピアノ版・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('erfolg','erfolg_hell_debug','erfolg_piano','erfolg_piano_hell_debug');
  // 2026-11-20 に足した新曲 天翔る翼(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('amakakeru_tsubasa','amakakeru_tsubasa_hell_debug');
  // 2026-11-21 に足した新曲 Beyond the Same Sky(原曲と short ver.・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('beyond_the_same_sky','beyond_the_same_sky_hell_debug','beyond_the_same_sky_short','beyond_the_same_sky_short_hell_debug');
  // 2026-11-22 に足した新曲 Desert Crown(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('desert_crown','desert_crown_hell_debug');
  // 2026-11-22 に足した新曲 ワルキューレ(原曲と short ver.・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('walkure','walkure_hell_debug','walkure_short','walkure_short_hell_debug');
  // 2026-11-22 に足した新曲 Battle #5(原曲と short ver.・5難易度と HELL・v3 で測る。公開は社長のタイミングで別途・台帳 r1119-120)
  REWORKED_V3.push('battle_5','battle_5_hell_debug','battle_5_short','battle_5_short_hell_debug');
  // 2026-11-22 に足した新曲 BRAND NEW SKY(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('brand_new_sky','brand_new_sky_hell_debug');
  // 2026-11-22 に足した新曲 きみ待ち♡ループ(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('kimimachi_loop','kimimachi_loop_hell_debug');
  // 2026-11-22 に足した新曲 全部必殺技でつ(ききの曲・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('zenbu_hissatsuwaza','zenbu_hissatsuwaza_hell_debug');
  // 2026-11-26 に足したクリスマスイベントの新曲 Kissからはじまるミステリー・Dear Santa・winter fall(原曲と short ver.・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('kiss_mystery','kiss_mystery_hell_debug','kiss_mystery_short','kiss_mystery_short_hell_debug','dear_santa','dear_santa_hell_debug','dear_santa_short','dear_santa_short_hell_debug','winter_fall','winter_fall_hell_debug','winter_fall_short','winter_fall_short_hell_debug');
  // 2026-11-28 に足した新曲 3y3s(ボス曲。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('three_y_three_s','three_y_three_s_hell_debug');
  // 2026-11-28 に足した新曲 Glass Crown(原曲と short ver.・5難易度と HELL・v3 で測る。譜面とレベルはそのまま、検査の一覧へ足すだけ)
  REWORKED_V3.push('glass_crown','glass_crown_hell_debug','glass_crown_short','glass_crown_short_hell_debug');
  // 2026-12-02 に足した新曲 Reason(原曲と short ver.・5難易度と HELL・v3 で測る。譜面とレベルはそのまま、検査の一覧へ足すだけ)
  REWORKED_V3.push('reason','reason_hell_debug','reason_short','reason_short_hell_debug');
  // 2026-12-04 に足した新曲 NNRT(ボス曲。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('nnrt','nnrt_hell_debug');
  // 2026-12-05 に足した新曲 Thunderbolt・Almagest(ボス曲。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('thunderbolt','thunderbolt_hell_debug','almagest','almagest_hell_debug');
  // 2026-12-06 に足した新曲 ココ☆ナツ(無料の曲。5難易度と HELL・v3 で測る)
  REWORKED_V3.push('coconatsu','coconatsu_hell_debug');
  // 2026-12-06 に足した新曲 Sweet trap or spicy bullet(原曲と short ver.・5難易度と HELL・v3 で測る)
  REWORKED_V3.push('sweet_trap','sweet_trap_hell_debug','sweet_trap_short','sweet_trap_short_hell_debug');
  // 2026-12-07 に足した新曲 ネジは1本(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('neji_wa_ippon','neji_wa_ippon_hell_debug');
  REWORKED_V3.push('datte_sukidamon','datte_sukidamon_hell_debug');
  REWORKED_V3.push('matane_no_atode','matane_no_atode_hell_debug');
  // 2026-12-10 に足した新曲 MAKE ROOM(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('make_room','make_room_hell_debug');
  // 2026-12-10 に足した新曲 MŪ：偽りの凱歌(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('mu_itsuwari_no_gaika','mu_itsuwari_no_gaika_hell_debug');
  // 2026-12-10 に足した新曲 the kiosk beat(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('the_kiosk_beat','the_kiosk_beat_hell_debug');
  // 2026-12-19 に足した The City Beneath the Comets のフル版(5難易度と HELL・v3 で測る。今までの曲はショート版として v1 のまま)
  REWORKED_V3.push('the_city_beneath_the_comets_full','the_city_beneath_the_comets_full_hell_debug');
  REWORKED_V3.push('paranoia_revolution','paranoia_revolution_hell_debug');
  REWORKED_V3.push('deinos_phainein','deinos_phainein_hell_debug');
  // 2026-12-20 に足した新曲 Beyond the Falling Sky(5難易度と HELL・v3 で測る)
  REWORKED_V3.push('beyond_the_falling_sky_full','beyond_the_falling_sky_full_hell_debug');
  REWORKED_V3.push('beyond_the_falling_sky','beyond_the_falling_sky_hell_debug');
  // 2026-12-26 に足した新曲 HEROES' HORIZON(5難易度と HELL・5難易度は v3 で測る)
  REWORKED_V3.push('heroes_horizon','heroes_horizon_hell_debug');
  // 2026-12-26 に足した新曲 さよならの前に
  REWORKED_V3.push('sayonara_no_mae_ni','sayonara_no_mae_ni_hell_debug');
  // 2026-12-26 に足した新曲 Burning Flower
  REWORKED_V3.push('burning_flower','burning_flower_hell_debug');
  // 2026-12-28 に足した新曲 Kanon(原曲・short ver.)
  REWORKED_V3.push('kanon','kanon_hell_debug','kanon_short','kanon_short_hell_debug');
  REWORKED_V3.push('hyouka','hyouka_hell_debug','hyouka_short','hyouka_short_hell_debug');
  // 2026-12-31 に足した新曲 YOU SHALL RISE
  REWORKED_V3.push('you_shall_rise','you_shall_rise_hell_debug');
  check('いまある曲は全部、前の測り方(v1)で測る一覧に入っている(作り直した HELL 5譜面と、10/21 に足した HELL 2譜面は v3)',all.length>0&&all.every(song=>L.levelFormulaFor(song.songId)===(REWORKED_V3.includes(song.songId)?'v3':'v1')),
    all.filter(song=>L.levelFormulaFor(song.songId)!==(REWORKED_V3.includes(song.songId)?'v3':'v1')).map(song=>song.songId).join(','));
  check('一覧に無い曲(これから足す曲)はいちばん新しい測り方(v3・2026-10-21)',L.levelFormulaFor('a_new_song_not_listed')==='v3');
  check('v3 の重み: 見分けにくさ 10(× 近さ・短さ・形の score)・指を離した位置への持ち上げ・下ろしは 0.6 軽く(ほかは v2 と同じ)',L.SKY_CONFUSE_WORK===10&&L.SKY_NATURAL_RELIEF===.6
    &&L.WORK_V3.skyConfuse===10&&L.WORK_V3.skyNatural===.6&&L.WORK_V3.sameSideHeld===L.WORK_V2.sameSideHeld&&L.WORK_V3.skySwitch===L.WORK_V2.skySwitch&&!L.WORK_V2.skyConfuse);
  check('v2 の重み: 空中の入り乱れは 1.7倍、押さえている手の側は 3',L.SKY_MIX_FACTOR===1.7&&L.SAME_SIDE_HELD===3
    &&Math.abs(L.WORK_V2.sameHandFast-L.WORK.sameHandFast*1.7)<1e-9&&Math.abs(L.WORK_V2.skySwitch-L.WORK.skySwitch*1.7)<1e-9&&L.WORK_V2.sameSideHeld===3&&!L.WORK.sameSideHeld);
  // 社長が決めた5曲の HELL(2026-10-20)は、新しい測り方の値を表示にした。値は v2 で測った値と同じ・譜面の数字とも同じ
  // 2026-10-20 夕方からは公開中の HELL 9譜面すべて(Grievous Lady は試作の枠の MASTER の段に置いてある)。表示は v2 の値のまま(v3 は新曲から)
  // 2026-10-21 作り直した5譜面は v3 の値(Toward 50・ROSE 51・ROSE short 49・SAD SONG 39・SAD SONG short 42。同じ日に残りの見分けにくい所も直した)
  // 2026-10-22 指が同じ位置に来る形を直した(社長の決定)ので、SAD SONG 38・SAD SONG short 43・Sheriruth 50 に変わった(測った値どおり)
  // 2026-10-27 SAD SONG は社長の値(LEVEL_OVERRIDES・43)を表示にしたので、下の「社長の値」の組で見る
  // 2026-12-10 r1210-090・092 社長の決定で、刻み(0.5)とスライドの動き(ふつう)も数え、難易度ごとに合わせる測り方に付け直した。前の値 50・51・49・43・50・64・49・21
  // 2026-12-27 Against My Own Shadow は音とのずれを直すために作り直した(5回目の束・表示は 46 のまま)ので、測った値が 49→51 に変わった
  const SET={toward_the_stars_short_hell_debug:50,rose_hell_debug:51,rose_short_hell_debug:49,sad_song_short_hell_debug:45,
    sheriruth_hell_debug:51,grievous_lady_hell:64,against_my_own_shadow_hell_debug:51,kaze_ga_soyogu_hell_debug:20};
  for(const [id,want] of Object.entries(SET)){
    const d=id==='grievous_lady_hell'?'MASTER':'HELL',song=all.find(x=>x.songId===id),c=song&&song.difficulties[d],f=REWORKED_V3.includes(id)?'v3':'v2';
    const lvOf=formula=>L.chartLevel(c,{formula,songId:id,difficulty:d}).level;
    // 2026-12-22 から表示は社長が決めた一覧の値。測り方(${f})の値そのものが動いていないことは、ここで今までどおり見る
    check(`${id} の HELL は ${f} で測ると Lv.${want}・譜面の数字と表示は決めた一覧の値`,!!c&&c.level===L.approvedLevel(id,d)&&L.shownLevel(id,d,c)===c.level&&lvOf(f)===want,
      c?`譜面 ${c.level} / 表示 ${L.shownLevel(id,d,c)} / ${f} ${lvOf(f)} / v1 ${lvOf('v1')}`:'譜面が無い');
  }
  // 2026-10-27 社長の値(表示の Lv. だけ上げた HELL 7譜面・譜面は1音も変えない): 譜面の数字と表示が社長の値で、式の値より上
  //   2026-12-10 r1210-090・092: 合算の測り方に付け直したとき「前の社長の値 × 合算で増えた割合 × 難易度ごとの合わせ」に置き直した(前は 48・44・43・44・44・35・32)
  {const BOSS={stay_with_me:50,stay_with_me_short:47,sad_song:45,six_eternel_remix:46,kiki_issen_short:45,mf_ichika_mix:38,toriko:32};
    for(const [base,want] of Object.entries(BOSS)){const id=`${base}_hell_debug`,song=all.find(x=>x.songId===id),c=song&&song.difficulties.HELL;
      // 2026-12-22 社長「変えていい」→ 一覧の値に付け直した。前の社長の値(want)より下げてはいないことも見る
      check(`${base} の HELL は決めた一覧の値(譜面の数字と表示が同じ・前の社長の値 Lv.${want} 以上)`,!!c&&c.level===L.approvedLevel(base,'HELL')&&L.shownLevel(id,'HELL',c)===c.level&&L.shownLevel(base,'HELL',c)===c.level&&c.level>=want,
        c?`譜面 ${c.level} / 表示 ${L.shownLevel(id,'HELL',c)} / v3 ${L.chartLevel(c,{formula:'v3',songId:id,difficulty:'HELL'}).level}`:'譜面が無い');}}
  // ② 押さえている手の側に来るノーツ: 右で押さえている間に右へ来るタップは数え、左へ来るタップは数えない
  const hold={type:'HOLD',lane:4,subLane:8,subLaneWidth:2,timeMs:1000,endTimeMs:3000};
  const taps=(lane)=>Array.from({length:10},(_,i)=>({type:'TAP',lane,subLane:lane*2,subLaneWidth:2,timeMs:1200+i*150}));
  const same=chartStrain({notes:[hold,...taps(5)]},{formula:'v2'}),other=chartStrain({notes:[hold,...taps(0)]},{formula:'v2'});
  check('② 押さえている側へ来るノーツを数え、反対側は数えない',same.parts.sameSideHeld===10&&other.parts.sameSideHeld===0,`同じ側 ${same.parts.sameSideHeld} / 反対側 ${other.parts.sameSideHeld}`);
  const sameV1=chartStrain({notes:[hold,...taps(5)]},{formula:'v1'}),otherV1=chartStrain({notes:[hold,...taps(0)]},{formula:'v1'});
  check('② は新しい測り方だけで重くなる(前の測り方では足さない)',same.raw>sameV1.raw&&Math.abs(other.raw-otherV1.raw)<1e-9,
    `同じ側 v2 ${same.raw} / v1 ${sameV1.raw}・反対側 v2 ${other.raw} / v1 ${otherV1.raw}`);
}

// --- 5-2b. 2026-12-22 の付け直し(社長が一覧を見て決めた値・HELL の測り方 v5) ---
{
  const L=require('./rhythm-chart-level.js'),V=require('./rhythm-hell-level-v5.js'),A=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'rhythm-level-approved.json'),'utf8'));
  const rt=L.loadRuntimeSongs(),off=[],down=[];let seen=0;
  for(const [id,row] of Object.entries(A.levels)){const song=rt.RHYTHM_SONGS.find(x=>x.songId===id);
    for(const [d,want] of Object.entries(row)){const c=d==='HELL'?rt.RHYTHM_HELL_CHARTS[id]:song&&song.difficulties[d];seen++;if(!c||c.level!==want)off.push(`${id}/${d} 決めた値 ${want}・譜面 ${c&&c.level}`);}
    const hell=rt.RHYTHM_HELL_CHARTS[id];if(hell&&song&&hell.level<=song.difficulties.MASTER.level)down.push(id);}
  check(`決めた一覧の ${seen}譜面は、譜面の数字がそのとおり`,seen>=120&&!off.length,off.slice(0,6).join(' / '));
  check('HELL は同じ曲の MASTER より上',!down.length,down.join(' '));
  const deinos=rt.RHYTHM_HELL_CHARTS.deinos_phainein,measured=L.chartLevel(deinos,{songId:'deinos_phainein',difficulty:'HELL'});
  check('新しい HELL は v5 で測る(DEINOS PHAINEIN は計算どおり 93・動かす幅は12まで)',L.levelFormulaFor('some_new_song','HELL')==='v5'&&measured.level===93&&measured.level-measured.v3Level<=V.V5.CAP,`v3 ${measured.v3Level} → v5 ${measured.level}`);
  const master=rt.RHYTHM_SONGS.find(x=>x.songId==='evans').difficulties.MASTER;
  check('EASY〜MASTER の測り方は v3 のまま',L.levelFormulaFor('some_new_song','MASTER')==='v3'&&L.chartLevel(master,{difficulty:'MASTER'}).level===L.chartLevel(master,{difficulty:'MASTER',formula:'v3'}).level);
  // 同じノーツの数でも、同じ手で空中と地上を行き来するほど上がる
  const tap=(t,sub,sky)=>({type:'TAP',timeMs:t,lane:Math.floor(sub/2),subLane:sub,subLaneWidth:2,...(sky?{skyHeight:1}:{})});
  const make=f=>({laneCount:6,notes:Array.from({length:240},(_,i)=>tap(1000+i*200,i%2?8:2,f(i)))}),still=make(i=>i%2===1),moving=make(i=>Math.floor(i/2)%2===1);
  check('v5: 同じ手の空中⇔地上の行き来が多いほど上がる',V.hellFeatures(moving).handSwitch>V.hellFeatures(still).handSwitch&&L.chartLevel(moving,{difficulty:'HELL'}).v5.measured>L.chartLevel(still,{difficulty:'HELL'}).v5.measured);
}

// --- 5-3. 地上と空中の見分けにくさ(v3・2026-10-21 社長「見分けづらいってのが相当難易度高い」)。見分けにくい所は重く、指を離した位置への持ち上げ・下ろしは軽く ---
{
  const HR=require('./rhythm-chart-hand-rules.js');
  const base=Array.from({length:12},(_,i)=>({type:'TAP',lane:i%2?4:1,subLane:i%2?8:2,subLaneWidth:2,timeMs:500+i*400}));
  // 右手が地上のタップ(レーン4)を離した直後に、同じ位置で空中のタップ(自然)/2レーン離れた所で空中のタップ(重ならない)
  const pair=(lane)=>[{type:'TAP',lane:4,subLane:8,subLaneWidth:2,timeMs:6000},{type:'TAP',lane,subLane:lane*2,subLaneWidth:2,skyHeight:1,timeMs:6200}];
  // 隣り合うレーンへ、地上(左手)と空中(右手)を同時に(重なって見える・形が同じ)
  const chord=[{type:'TAP',lane:2,subLane:4,subLaneWidth:2,timeMs:6000},{type:'TAP',lane:3,subLane:6,subLaneWidth:2,skyHeight:1,timeMs:6000}];
  const near=chartStrain({notes:[...base,...pair(4)]}),far=chartStrain({notes:[...base,...pair(6)]}),mix=chartStrain({notes:[...base,...chord]});
  check('v3 は、指を離した位置への持ち上げを自然として数え、見分けにくさには数えない',near.parts.skyNatural===1&&near.parts.skyConfuse===0,
    `自然 ${near.parts.skyNatural}・見分けにくい ${near.parts.skyConfuse}`);
  check('重ならないほど離れた高さの入れ替わりは、見分けにくさに数えない',far.parts.skyConfuse===0,`見分けにくい ${far.parts.skyConfuse}`);
  check('隣のレーンへ同時に地上と空中は、見分けにくい所に数え、v2 より重い',mix.parts.skyConfuse===1&&mix.raw>chartStrain({notes:[...base,...chord]},{formula:'v2'}).raw,
    `見分けにくい ${mix.parts.skyConfuse} / v3 ${mix.raw} / v2 ${chartStrain({notes:[...base,...chord]},{formula:'v2'}).raw}`);
  const one=HR.skyConfusable(chord)[0],slide=HR.skyConfusable([chord[0],{type:'HOLD',lane:3,subLane:6,subLaneWidth:2,skyHeight:1,timeMs:6000,endTimeMs:6400}])[0];
  check('形が同じで高さだけ違う組は、形の違う組より重い',!!one&&!!slide&&one.sameShape&&!slide.sameShape&&one.score>slide.score,
    one&&slide?`同じ形 ${one.score} / 違う形 ${slide.score}`:'拾えていない');
}

// --- 6. 画面へ出ている ---
{
  const game=fs.readFileSync(path.join(ROOT,'monster-hero/src/game-system.jsx'),'utf8');
  check('体験版の曲えらびにレベルが出る',game.includes('data-rhythm-demo-level')&&/Lv\.\{chart\.level\}/.test(game));
  check('デバッグの曲一覧にもレベルが出る',/Lv\.\{chart\.level\}/.test(game));
}

console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
