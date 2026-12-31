#!/usr/bin/env node
// 配信している譜面(monster-hero/data/rhythm-mode.js)を、道具から読み書きするための共通部品。
//
// 【なぜ要るか】
// 譜面の検査はこれまで authoring/ の中間ファイル(grid単位)を見ていた。
// けれどプレイヤーが実際に遊ぶのは rhythm-mode.js のマーカーの中身(ms単位)で、
// そこへ入ったあとの配置は誰も測っていなかった。
// 実機の指摘(2026-09-05)「スライドノーツに他ノーツが重なってるパターンで
// 太さが同じぐらいのスライドノーツにくると物理的に押せない」は、まさにそこで起きていた。
//
// ここでは、
//   ・配信データをそのまま読む(ランタイムの関数を使うので、見た目と同じ幅・位置になる)
//   ・押せない重なりを見つける
//   ・マーカーの内側だけを書き戻す
// の3つを提供する。検査(-check)と修正(-fix)が同じ物差しを使うために切り出した。
'use strict';
const fs=require('fs');
const path=require('path');
const vm=require('vm');

const ROOT=path.resolve(__dirname,'..','..');
const RUNTIME=path.join(ROOT,'monster-hero/data/rhythm-mode.js');
const {HAND_MODEL}=require('./rhythm-hand-model.js');

// 指の太さはレーン単位で決めてあるので、サブレーン(1レーン=2サブレーン)へ直して使う
const FINGER_GAP_SUB=HAND_MODEL.fingerMinGapLanes*2;

const loadRuntime=()=>{
  const source=fs.readFileSync(RUNTIME,'utf8');
  const context={console};
  vm.createContext(context);
  vm.runInContext(`${source}\nglobalThis.__x={RHYTHM_SONGS,RHYTHM_DEMO_SONG_IDS,RHYTHM_DIFFICULTIES,`
    +`rhythmHoldSpanAt,rhythmSlideExpectedLane,rhythmSlideWidthAt,rhythmSlideFittedLane,RHYTHM_SUB_LANE_COUNT,RHYTHM_MAX_SUB_LANE_WIDTH};`,context);
  return {source,...context.__x};
};

// ノーツが時刻 t に占めるサブレーンの範囲。見た目・入力の受け付けと同じ関数で出す。
const makeSpanAt=(rt)=>(note,timeMs)=>{
  if(note.type==='SLIDE'){
    const width=rt.rhythmSlideWidthAt(note,timeMs);
    const lane=rt.rhythmSlideExpectedLane(note,timeMs);
    const center=(rt.rhythmSlideFittedLane(lane,width)+.5)*2;
    return [center-width/2,center+width/2];
  }
  if(note.type==='HOLD'){
    const span=rt.rhythmHoldSpanAt(note,timeMs);
    return [span.subLane,span.subLane+span.subLaneWidth];
  }
  const subLane=Number(note.subLane),width=Number(note.subLaneWidth)||2;
  if(Number.isFinite(subLane))return [subLane,subLane+width];
  const lane=Number(note.lane)||0;
  return [lane*2,lane*2+2];
};
// 指にも太さがあるので、帯の端ぎりぎりには置けない。左右へ半径ぶん残した範囲が「置ける場所」。
// 指より狭い帯は動かす余地が無いので中心の1点になる(rhythm-hand-model.js と同じ考え方)。
const usableSpan=([lo,hi])=>{
  const radius=FINGER_GAP_SUB/2;
  if(hi-lo<=radius*2){const center=(lo+hi)/2;return [center,center];}
  return [lo+radius,hi-radius];
};
// 押さえ続けている指が実際にいられる範囲。
// usableSpan と違い、端まで寄せられるとは考えない。
// 次に何が来るかを知らないと端へ寄せて構えることはできないため
// (2026-09-05・実機の指摘「まだ物理的に押せない(押しづらすぎる？)箇所がある」)。
// SLIDEを押さえている指は経路に沿うので、中心から動かせない。
const HOLD_SHIFT_SUB=HAND_MODEL.holdShiftLanes*2;
const heldSpan=([lo,hi],isSlide)=>{
  const center=(lo+hi)/2;
  const shift=isSlide?0:Math.min((hi-lo)/4,HOLD_SHIFT_SUB);
  return [center-shift,center+shift];
};
// 2本の指をいちばん離して置いたときの距離
const maxSeparation=(a,b)=>Math.max(a[1]-b[0],b[1]-a[0]);
const noteEndMs=note=>Number(note.endTimeMs??note.timeMs);
const isHeld=note=>note.type==='HOLD'||note.type==='SLIDE';

// 押さえている帯と、その最中に来るノーツとで、指が2本入るか。
// 入らなければ「押さえている指を離すしかない」＝物理的に押せない。
const overlapConflicts=(notes,spanAt)=>{
  const out=[];
  for(let i=0;i<notes.length;i++){
    const held=notes[i];
    if(!isHeld(held))continue;
    const start=Number(held.timeMs),end=noteEndMs(held);
    const heldIsSlide=held.type==='SLIDE';
    for(let j=0;j<notes.length;j++){
      if(j===i)continue;
      const other=notes[j],otherStart=Number(other.timeMs),otherEnd=noteEndMs(other);
      // 相手の**開始時刻**だけでなく、2つが重なっている期間ぜんぶを見る。
      // 開始時点では離れていても、動くSLIDE同士は途中で近づくことがある
      const from=Math.max(start,otherStart),to=Math.min(end,otherEnd);
      if(to<from-1)continue;
      let worst=Infinity,worstAt=from;
      for(let t=from;t<=to+1;t+=20){
        const separation=maxSeparation(
          heldSpan(spanAt(held,t),heldIsSlide),
          heldSpan(spanAt(other,t),other.type==='SLIDE'));
        if(separation<worst){worst=separation;worstAt=t;}
      }
      if(worst+1e-9<FINGER_GAP_SUB)out.push({heldIndex:i,noteIndex:j,timeMs:worstAt,separation:worst});
    }
  }
  return out;
};

// 近いのに速い2音。指が2本入らない近さなのに、1本で叩き直すには間隔が足りない組み合わせ。
// (rhythm-hand-model.js の fingerPairFeasible と同じ考え方を、配信データの ms 単位で見る)
const fastPairConflicts=(notes,spanAt)=>{
  const order=notes.map((note,index)=>({note,index})).sort((a,b)=>Number(a.note.timeMs)-Number(b.note.timeMs));
  const out=[];
  for(let a=1;a<order.length;a++){
    for(let b=a-1;b>=0;b--){
      const dt=Number(order[a].note.timeMs)-Number(order[b].note.timeMs);
      if(dt>=HAND_MODEL.restrikeLimitMs)break;   // ここより前は同じ指で叩き直せる
      if(dt<1)continue;                          // 同時押しは重なりの側で見る
      const gap=maxSeparation(
        heldSpan(spanAt(order[a].note,Number(order[a].note.timeMs)),order[a].note.type==='SLIDE'),
        heldSpan(spanAt(order[b].note,Number(order[b].note.timeMs)),order[b].note.type==='SLIDE'));
      if(gap+1e-9<FINGER_GAP_SUB)out.push({laterIndex:order[a].index,earlierIndex:order[b].index,
        timeMs:Number(order[a].note.timeMs),deltaMs:dt,separation:gap});
    }
  }
  return out;
};

// --- マーカーの内側を書き戻す ---
// 行の書き方は tools/mode/rhythm-chart-v3-pipeline.js の runtimeRow と同じにする。
// ここがずれると、直していないノーツまで差分に出てしまう。
// 本体の RHYTHM_SLIDE_EASES と同じ並び(rhythm-slide-ease-check.js が突き合わせる)
// 4=through(通り抜け・2026-11-23 r1119-133)。ゲーム本体の RHYTHM_SLIDE_EASES と同じ並び
const SLIDE_EASE_CODES=Object.freeze(['linear','in','out','inout','through']);
// 横フリックの向きの番号。本体の RHYTHM_FLICK_DIRS と同じ並び(rhythm-side-flick-check.js が突き合わせる)
const FLICK_DIR_CODES=Object.freeze(['','left','right']);
const runtimeRow=note=>{
  const time=Math.round(Number(note.timeMs));
  if(note.type==='SLIDE'){
    // 4つ目は曲線の番号(1=in・2=out・3=inout)。直線の点は今までどおり3つだけ書く
    const points=note.slidePoints.map(p=>{const ease=SLIDE_EASE_CODES.indexOf(p.ease);return `[${Math.round(Number(p.timeMs))},${p.lane},${p.subLaneWidth}${ease>0?`,${ease}`:''}]`;}).join(',');
    // CHAIN SLIDE(r1209-017): 節の時刻(nodeMs)を5つ目に書く(書き戻しで節が落ちて普通のスライドに戻らないように・2026-12-10)
    if(Array.isArray(note.nodeMs)&&note.nodeMs.length)return `s(${time},${Math.round(noteEndMs(note))},[${points}],${note.endFlick===true?1:0},${JSON.stringify([...note.nodeMs].map(t=>Math.round(Number(t))))})`;
    return `s(${time},${Math.round(noteEndMs(note))},[${points}]${note.endFlick===true?',1':''})`;
  }
  if(note.type==='HOLD'){
    const taper=Array.isArray(note.holdPoints)&&note.holdPoints.length>=2
      ?`,[${note.holdPoints.map(p=>`[${Math.round(Number(p.timeMs))},${p.subLane},${p.subLaneWidth}]`).join(',')}]`
      :'';
    const flick=taper?(note.endFlick===true?',1':',0'):(note.endFlick===true?',1':'');
    return `h(${time},${note.subLane},${note.subLaneWidth},${Math.round(noteEndMs(note))}${flick}${taper})`;
  }
  if(note.type==='FLICK'){const dir=FLICK_DIR_CODES.indexOf(note.flickDir);return `f(${time},${note.subLane},${note.subLaneWidth}${dir>0?`,${dir}`:''})`;}
  return `t(${time},${note.subLane},${note.subLaneWidth},${note.monsterSlot||0})`;
};
const markerBlock=(source,marker)=>{
  const begin=`// <${marker}-notes>`,end=`// </${marker}-notes>`;
  const b=source.indexOf(begin),e=source.indexOf(end);
  if(b<0||e<b)return null;
  return {begin,end,from:b+begin.length,to:e,body:source.slice(b+begin.length,e)};
};
const renderBlock=notes=>{
  const rows=[...notes].sort((a,b)=>Number(a.timeMs)-Number(b.timeMs)).map(runtimeRow);
  const lines=[];
  for(let i=0;i<rows.length;i+=4)lines.push('  '+rows.slice(i,i+4).join(',')+',');
  return `\n${lines.join('\n')}\n`;
};
const replaceBlock=(source,marker,notes)=>{
  const block=markerBlock(source,marker);
  if(!block)throw new Error(`マーカーが見つかりません: ${marker}`);
  return source.slice(0,block.from)+renderBlock(notes)+source.slice(block.to);
};

// 先行公開している曲(RHYTHM_DEMO_SONG_IDS)と、その譜面が入っているマーカー名の対応。
// マーカー名は曲idと違う(音源のidから作られている)ので、ここで1か所にまとめる。
// 曲を足したらここにも1行足す(rhythm-overlap-reach-check.js が抜けを見つける)。
const RELEASED_MARKERS=Object.freeze({
  // 時刻で入れ替わる曲(RHYTHM_SWITCHING_CHARTS)は、いま遊ばれている側(切り替え後の -v4-)を書く。
  // 2026-09-24、ここが -v3- のままだったため、重なりの直し(rhythm-overlap-reach-fix.js)が
  // 公開中の -v4- を読んで、使われていない -v3- へ書き戻していた
  mf_ichika_mix:'atsu-cup-theme-v3',
  monster_hero:'monster-hero-v4',
  monster_hero_another:'monster-hero-theme-alt-v3',
  six_eternel_remix:'six-eternel-remix-beat-v3',
  // 2026-09-12、原曲を公開した。書き忘れると検査だけが静かに対象外になる(CLAUDE.md ⑥-3)
  six_eternel_beat:'six-eternel-beat-v3',
  stay_with_me:'pandora-boss-v3',
  kiki_issen:'eiki-boss-v3',
  kaze_ga_soyogu:'kaze-ga-soyogu-v4',
  close_to_your_heart:'close-to-your-heart-v4',
  eiki_boss_remix:'eiki-boss-remix-v3',
  pandora_boss_remix:'pandora-boss-remix-v3',
  dullahan:'dullahan-v3',
  dullahan_clockwork:'dullahan-clockwork-v3',
  toriko:'toriko-v3',
  '4u_hitasura':'4u-hitasura-v3',
  kindan_no_resistance:'kindan-no-resistance-v3',
  crossing_field:'crossing-field-v3',
  nothing_without_you:'nothing-without-you-v3',
  freedom_dive:'freedom-dive-v3',
  the_city_beneath_the_comets:'the-city-beneath-the-comets-v3',
  the_city_beneath_the_comets_full:'the-city-beneath-the-comets-full-v3',
  mou_hitotsu_no_sekai_e:'mou-hitotsu-no-sekai-e-v3',
  senjou_no_shippuu:'senjou-no-shippuu-v3',
  makutsu_no_senritsu:'makutsu-no-senritsu-v3',
  only_my_railgun:'only-my-railgun-v3',
  big_bridge_no_shitou:'big-bridge-no-shitou-v3',
  rising_hope:'rising-hope-v3',
  haruka:'haruka-v3',
  stay_with_me_short:'stay-with-me-short-v3',
  kiki_issen_short:'kiki-issen-short-v3',
  crazy_party_night:'crazy-party-night-v3',
  crazy_party_night_full:'crazy-party-night-full-v3',
  emerald_rush:'emerald-rush-v3',
  wrath_of_the_thorn_king:'wrath-of-the-thorn-king-v3',
  monster:'monster-v3',
  monster_short:'monster-short-v3',
  anima:'anima-v3',
  journey:'journey-v3',
  sheriruth:'sheriruth-v3',
  against_my_own_shadow:'against-my-own-shadow-v3',
  grievous_lady:'grievous-lady-v3',
  rose:'rose-v3',
  rose_short:'rose-short-v3',
  sad_song:'sad-song-v3',
  sad_song_short:'sad-song-short-v3',
  toward_the_stars_short:'toward-the-stars-short-v3',
  black_shout:'black-shout-v3',
  light_player:'light-player-v3',
  light_player_short:'light-player-short-v3',
  tsuki_ga_michiru_mae_ni:'tsuki-ga-michiru-mae-ni-v3',
  tsuki_ga_michiru_mae_ni_short:'tsuki-ga-michiru-mae-ni-short-v3',
  rebellion:'rebellion-v3',
  rebellion_short:'rebellion-short-v3',
  altar_world_tree:'altar-world-tree-v3',
  altar_world_tree_short:'altar-world-tree-short-v3',
  evans:'evans-v3',
  humanoid:'humanoid-v3',
  lamia:'lamia-v3',
  saudade:'saudade-v3',
  saudade_short:'saudade-short-v3',
  departure:'departure-v3',
  departure_short:'departure-short-v3',
  rpg:'rpg-v3',
  rpg_short:'rpg-short-v3',
  midnight_studio:'midnight-studio-v3',
  midnight_studio_short:'midnight-studio-short-v3',
  hopes_and_dreams:'hopes-and-dreams-v3',
  hopes_and_dreams_short:'hopes-and-dreams-short-v3',
  sparkling_pink_overture:'sparkling-pink-overture-v3',
  seasons_of_a_little_plaza:'seasons-of-a-little-plaza-v3',
  eiyuu_no_akashi:'eiyuu-no-akashi-v3',
  eiyuu_no_akashi_milktea:'eiyuu-no-akashi-milktea-v3',
  gourmet_race_64:'gourmet-race-64-v3',
  gourmet_race_dx:'gourmet-race-dx-v3',
  dr_wily_stage_1:'dr-wily-stage-1-v3',
  dr_wily_stage_1_okkussenman:'dr-wily-stage-1-okkussenman-v3',
  erfolg:'erfolg-v3',
  erfolg_piano:'erfolg-piano-v3',
  walkure:'walkure-v3',
  walkure_short:'walkure-short-v3',
  battle_5:'battle-5-v3',
  battle_5_short:'battle-5-short-v3',
  amakakeru_tsubasa:'amakakeru-tsubasa-v3',
  beyond_the_same_sky:'beyond-the-same-sky-v3',
  beyond_the_same_sky_short:'beyond-the-same-sky-short-v3',
  desert_crown:'desert-crown-v3',
  brand_new_sky:'brand-new-sky-v3',
  kimimachi_loop:'kimimachi-loop-v3',
  kiss_mystery:'kiss-mystery-v3',
  kiss_mystery_short:'kiss-mystery-short-v3',
  dear_santa:'dear-santa-v3',
  dear_santa_short:'dear-santa-short-v3',
  winter_fall:'winter-fall-v3',
  winter_fall_short:'winter-fall-short-v3',
  glass_crown:'glass-crown-v3',
  glass_crown_short:'glass-crown-short-v3',
  reason:'reason-v3',
  reason_short:'reason-short-v3',
  three_y_three_s:'three-y-three-s-v3',
  nnrt:'nnrt-v3',
  paranoia_revolution:'paranoia-revolution-v3',
  thunderbolt:'thunderbolt-v3',
  almagest:'almagest-v3',
  coconatsu:'coconatsu-v3',
  sweet_trap:'sweet-trap-v3',
  sweet_trap_short:'sweet-trap-short-v3',
  neji_wa_ippon:'neji-wa-ippon-v3',
  datte_sukidamon:'datte-sukidamon-v3',
  matane_no_atode:'matane-no-atode-v3',
  make_room:'make-room-v3',
  mu_itsuwari_no_gaika:'mu-itsuwari-no-gaika-v3',
  the_kiosk_beat:'the-kiosk-beat-v3',
  zenbu_hissatsuwaza:'zenbu-hissatsuwaza-v3',
  megalovania_sans:'megalovania-sans-v3',
  megalovania_smash:'megalovania-smash-v3',
  deinos_phainein:'deinos-phainein-v3',
  beyond_the_falling_sky_full:'beyond-the-falling-sky-full-v3',
  beyond_the_falling_sky:'beyond-the-falling-sky-v3',
  heroes_horizon:'heroes-horizon-v3',
  burning_flower:'burning-flower-v3',
  sayonara_no_mae_ni:'sayonara-no-mae-ni-v3',
  kanon:'kanon-v3',
  kanon_short:'kanon-short-v3',
  hyouka:'hyouka-v3',
  hyouka_short:'hyouka-short-v3',
  you_shall_rise:'you-shall-rise-v3',
});

// 曲id → 音源の一覧(tools/mode/authoring/rhythm-song-registry.json)のid。
// 譜面を作り直すときも、歯ごたえの検査も、曲の長さの検査も、同じ対応表を見る。
// 検査ごとに持つと、曲を足したときに片方だけ古くなる（実際にそうなった）。
const RELEASED_TRACKS=Object.freeze({
  mf_ichika_mix:'atsu_cup_theme',
  monster_hero:'monster_hero_theme',
  monster_hero_another:'monster_hero_theme_alt',
  six_eternel_remix:'six_eternel_remix_beat',
  six_eternel_beat:'six_eternel_beat',
  stay_with_me:'pandora_boss',
  kiki_issen:'eiki_boss',
  kaze_ga_soyogu:'kaze_ga_soyogu',
  close_to_your_heart:'close_to_your_heart',
  eiki_boss_remix:'eiki_boss_remix',
  pandora_boss_remix:'pandora_boss_remix',
  dullahan:'dullahan',
  dullahan_clockwork:'dullahan_clockwork',
  toriko:'toriko',
  '4u_hitasura':'4u_hitasura',
  kindan_no_resistance:'kindan_no_resistance',
  crossing_field:'crossing_field',
  nothing_without_you:'nothing_without_you',
  freedom_dive:'freedom_dive',
  the_city_beneath_the_comets:'the_city_beneath_the_comets',
  the_city_beneath_the_comets_full:'the_city_beneath_the_comets_full',
  mou_hitotsu_no_sekai_e:'mou_hitotsu_no_sekai_e',
  senjou_no_shippuu:'senjou_no_shippuu',
  makutsu_no_senritsu:'makutsu_no_senritsu',
  only_my_railgun:'only_my_railgun',
  big_bridge_no_shitou:'big_bridge_no_shitou',
  rising_hope:'rising_hope',
  haruka:'haruka',
  stay_with_me_short:'stay_with_me_short',
  kiki_issen_short:'kiki_issen_short',
  crazy_party_night:'crazy_party_night',
  crazy_party_night_full:'crazy_party_night_full',
  emerald_rush:'emerald_rush',
  wrath_of_the_thorn_king:'wrath_of_the_thorn_king',
  monster:'monster',
  monster_short:'monster_short',
  anima:'anima',
  journey:'journey',
  sheriruth:'sheriruth',
  grievous_lady:'grievous_lady',
  against_my_own_shadow:'against_my_own_shadow',
  rose:'rose',
  rose_short:'rose_short',
  sad_song:'sad_song',
  sad_song_short:'sad_song_short',
  toward_the_stars_short:'toward_the_stars_short',
  black_shout:'black_shout',
  light_player:'light_player',
  light_player_short:'light_player_short',
  tsuki_ga_michiru_mae_ni:'tsuki_ga_michiru_mae_ni',
  tsuki_ga_michiru_mae_ni_short:'tsuki_ga_michiru_mae_ni_short',
  rebellion:'rebellion',
  rebellion_short:'rebellion_short',
  altar_world_tree:'altar_world_tree',
  altar_world_tree_short:'altar_world_tree_short',
  evans:'evans',
  humanoid:'humanoid',
  lamia:'lamia',
  saudade:'saudade',
  saudade_short:'saudade_short',
  departure:'departure',
  departure_short:'departure_short',
  rpg:'rpg',
  rpg_short:'rpg_short',
  midnight_studio:'midnight_studio',
  midnight_studio_short:'midnight_studio_short',
  hopes_and_dreams:'hopes_and_dreams',
  hopes_and_dreams_short:'hopes_and_dreams_short',
  sparkling_pink_overture:'sparkling_pink_overture',
  seasons_of_a_little_plaza:'seasons_of_a_little_plaza',
  eiyuu_no_akashi:'eiyuu_no_akashi',
  eiyuu_no_akashi_milktea:'eiyuu_no_akashi_milktea',
  gourmet_race_64:'gourmet_race_64',
  gourmet_race_dx:'gourmet_race_dx',
  dr_wily_stage_1:'dr_wily_stage_1',
  dr_wily_stage_1_okkussenman:'dr_wily_stage_1_okkussenman',
  erfolg:'erfolg',
  erfolg_piano:'erfolg_piano',
  walkure:'walkure',
  walkure_short:'walkure_short',
  battle_5:'battle_5',
  battle_5_short:'battle_5_short',
  amakakeru_tsubasa:'amakakeru_tsubasa',
  beyond_the_same_sky:'beyond_the_same_sky',
  beyond_the_same_sky_short:'beyond_the_same_sky_short',
  desert_crown:'desert_crown',
  brand_new_sky:'brand_new_sky',
  kimimachi_loop:'kimimachi_loop',
  kiss_mystery:'kiss_mystery',
  kiss_mystery_short:'kiss_mystery_short',
  dear_santa:'dear_santa',
  dear_santa_short:'dear_santa_short',
  winter_fall:'winter_fall',
  winter_fall_short:'winter_fall_short',
  glass_crown:'glass_crown',
  glass_crown_short:'glass_crown_short',
  reason:'reason',
  reason_short:'reason_short',
  three_y_three_s:'three_y_three_s',
  nnrt:'nnrt',
  paranoia_revolution:'paranoia_revolution',
  thunderbolt:'thunderbolt',
  almagest:'almagest',
  coconatsu:'coconatsu',
  sweet_trap:'sweet_trap',
  sweet_trap_short:'sweet_trap_short',
  neji_wa_ippon:'neji_wa_ippon',
  datte_sukidamon:'datte_sukidamon',
  matane_no_atode:'matane_no_atode',
  make_room:'make_room',
  mu_itsuwari_no_gaika:'mu_itsuwari_no_gaika',
  the_kiosk_beat:'the_kiosk_beat',
  zenbu_hissatsuwaza:'zenbu_hissatsuwaza',
  megalovania_sans:'megalovania_sans',
  megalovania_smash:'megalovania_smash',
  deinos_phainein:'deinos_phainein',
  beyond_the_falling_sky_full:'beyond_the_falling_sky_full',
  beyond_the_falling_sky:'beyond_the_falling_sky',
  heroes_horizon:'heroes_horizon',
  burning_flower:'burning_flower',
  sayonara_no_mae_ni:'sayonara_no_mae_ni',
  kanon:'kanon',
  kanon_short:'kanon_short',
  hyouka:'hyouka',
  hyouka_short:'hyouka_short',
  you_shall_rise:'you_shall_rise',
});

module.exports={SLIDE_EASE_CODES,FLICK_DIR_CODES,heldSpan,HOLD_SHIFT_SUB,ROOT,RUNTIME,FINGER_GAP_SUB,loadRuntime,makeSpanAt,usableSpan,maxSeparation,
  RELEASED_TRACKS,
  noteEndMs,isHeld,overlapConflicts,fastPairConflicts,runtimeRow,markerBlock,renderBlock,replaceBlock,RELEASED_MARKERS};
