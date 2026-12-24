module.exports=(()=>{const SEED = ({ sps, book }) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1']) put(k, true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_party_v2', { members: sps.map((sp) => ({ sp, exp: 900 })), look: { Mocchi: { name: 'もも', colors: ['custom:200:75:95', 'custom:45:80:95', 'custom:320:60:95'] } } }); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_story_v2', { v: 1, started: [1, 2, 3, 4, 5, 6, 7], cleared: [1, 2, 3, 4, 5, 6, 7] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge'] });
  const it = (uid, form, rarity, o = {}) => ({ uid, form, rarity, tier: 1, plus: 0, dup: 0, ...o });
  put('mh_beat_quest_weapons_v3', { v: 3, gifts: ['1:spear', '2:bell', '3:axe', '3:greatsword', '4:fan', '5:gauntlet', '6:sword', '6:katana', '7:flute'], items: [it('a1', 'spear', 'R', { plus: 5, dup: 1 }), it('a2', 'spear', 'U'), it('a3', 'bell', 'U', { plus: 2 }), it('a4', 'axe', 'N', { plus: 1 }), it('a5', 'hammer', 'L', { lock: true }), it('a6', 'katana', 'R'), it('a7', 'tome', 'U'), it('a8', 'claw', 'N'), it('a9', 'bow', 'U'), it('b1', 'spear', 'N')] });
  put('mh_beat_quest_wield_v3', { [sps[0]]: ['a1', 'a6', null, null] }); put('mh_beat_quest_farm_v1', { v: 1, shard: 214, owed: [] });
  if (book && !localStorage.getItem('mh_beat_quest_combo_v1')) put('mh_beat_quest_combo_v1', book);
};
return SEED})();