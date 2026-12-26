// Monster Hero: 長文化した引き継ぎコードを .mhsave ファイルで保存・復元する補助。
// .mhsave の中身は従来のバックアップコードそのもの。保存対象・復元結果は既存仕様と同じ。
(function(){
  'use strict';
  const FILE_EXT = '.mhsave';
  const MAX_FILE_BYTES = 20 * 1024 * 1024;

  // 秘伝のツール(モンヒロの外の公開ページ)の保存キー。mh_ ではないが、同じ保存場所にあるので引き継ぎに一緒に入れる。mh_* と保存形式は変えない
  //   書き出し: 端末にあれば入れる
  //   戻す: 端末に無い物だけ、セーブにあれば書く(2026-12-26 r1226-123・r1226-130)。ツールの側で足した内容を、古いセーブで上書きしないため
  //     秘伝 lmf_hiden_v1 と、その初回投入の印 lmf_hiden_seeded … 端末の秘伝が、無いか0セットのときだけ
  //     育成プラン lmf_aisho_v1 … 端末のプランが、無いか空({} か空の文字列)のときだけ
  //     中身が読めないときは「ある」とみなして触らない
  //   どちらの道でも、消すことはしない
  const EXTRA_BACKUP_KEYS = Object.freeze(['lmf_aisho_v1', 'lmf_hiden_v1', 'lmf_hiden_seeded']);
  function addExtraBackupKeys(data){
    try {
      EXTRA_BACKUP_KEYS.forEach(key => { const v = window.localStorage.getItem(key); if (typeof v === 'string') data[key] = v; });
    } catch (_) {}
    return data;
  }
  function extraKeysToRestore(storage){
    const hidenRaw = storage.getItem('lmf_hiden_v1'), planRaw = storage.getItem('lmf_aisho_v1');
    const hiden = parseStored(hidenRaw), plan = parseStored(planRaw);
    const noHiden = hidenRaw === null || (Array.isArray(hiden) && hiden.length === 0);
    const noPlan = planRaw === null || planRaw === '' || (!!plan && typeof plan === 'object' && !Array.isArray(plan) && Object.keys(plan).length === 0);
    return EXTRA_BACKUP_KEYS.filter(key => (key === 'lmf_aisho_v1' ? noPlan : noHiden));
  }
  window.MH_EXTRA_BACKUP_KEYS = EXTRA_BACKUP_KEYS;
  window.mhAddExtraBackupKeys = addExtraBackupKeys;

  function collectBackupCode(){
    try {
      const data = {};
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('mh_')) data[key] = window.localStorage.getItem(key);
      }
      addExtraBackupKeys(data);
      return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    } catch (_) { return ''; }
  }

  function decodeBackupCode(value){
    const json = decodeURIComponent(escape(atob(String(value || '').trim())));
    const data = JSON.parse(json);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('invalid-save');
    const keys = Object.keys(data).filter(key => key.startsWith('mh_'));
    if (!keys.length) throw new Error('no-save-keys');
    return { data, keys };
  }

  // ── 復元の共通の口(2026-11-12・社長の選択 案1「一覧の印だけ消す」・保存を消すことは社長が確認済み) ──
  // 復元は3か所(このファイルのファイルから戻す・60-app.jsx のコードから戻す/ファイルから戻す)。どれもここを呼ぶ。
  // 新しく始めた端末(はじめての案内を通った端末)に、前から遊んでいる人のバックアップを戻すと、
  // バックアップに無い「はじめての人の印」が端末に残り、前から遊んでいる人がはじめての人の扱いを受けていた。
  // 両方そろったときだけ、下の一覧の印のうちバックアップに無いものを消す(遊んだ記録には触らない。一覧の外は消さない):
  //   ① バックアップが前から遊んでいる人のもの(mh_onboarded が true・無ければ名前とアイコンが決まっている。mh_story_one_at_a_time_v1 が true でない)
  //   ② いまの端末が新しく始めた端末(戻す前の mh_story_one_at_a_time_v1 が true)
  // 消したあとの一覧の印はバックアップと同じになる(元の端末と同じ扱い)ので、お詫び・記念・報酬は二重に配られない。
  // ★はじめての人だけに書く印を増やしたら、ここへ足す(見張り: tools/boot/restore-first-timer-marks-check.js)
  const FIRST_TIMER_MARK_KEYS = Object.freeze([
    'mh_story_one_at_a_time_v1', 'mh_first_steps_v1', 'mh_first_battle_done_v1',
    'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_tactics_intro_seen_v1',
    'mh_story_assistant_chat_seen_v1', 'mh_story_tactics_types_seen_v1', 'mh_story_card_battle_seen_v1',
    'mh_rhythm_look_intro_seen_v1', 'mh_rhythm_event_story_v1',
    'mh_compensation_waived_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_grand_open_gift_v1',
    'mh_sorashido_gift_v1', 'mh_rhythm_event_reward_v1', 'mh_mission_renew_v1',
  ]);
  // ── 「1度だけ」の印(2026-12-22) ──
  // 保存の形を新しくする移し替えは、終わった印を見て2回目からは動かない。印の無い古いバックアップを戻すと、端末に残っていた印のせいで
  // 移し替えが動かず、古い形のまま残っていた(自己ベストが縮まない・編成が戻らないなど)。バックアップに無い印は消して、もう1度動くようにする。
  // ★印を消してよいのは、移し替える元のキー(from)がバックアップにあるときだけ(ミハリ2の指摘 2026-12-22)。
  //   元のキーがバックアップに無ければ、端末に残った「もう移し替えた記録」に2回目が走り、値が壊れる。
  // ★ここに入れるのは、移し替えの印と、移し替えが作る入れ物だけ。ギフト・お詫び・記念を配った印は入れない。
  // ★移し替えの印を増やしたら、ここへ足す(見張り: tools/boot/restore-migration-marks-check.js)
  //   all … 全部バックアップにあるとき / any … どれか1つあるとき / when(has, storage) … それ以外の条件
  const emptyList = (storage, key) => { const v = parseStored(storage.getItem(key)); return !Array.isArray(v) || v.length === 0; };
  // 育成データをマスモンへ移す前の、とても古いバックアップ。端末にマスモンが1体も残っていないときだけ移し替える(いるマスモンに2回目を走らせない)
  const preMasuBackup = (has, storage) => has('mh_bond_xp') && !has('mh_masu_mons') && emptyList(storage, 'mh_masu_mons');
  const MIGRATIONS = Object.freeze([
    { marks: ['mh_rhythm_hell_best_rescaled_v1'], all: ['mh_rhythm_best_v1'] },
    { marks: ['mh_cocytus_open_kept_v1', 'mh_cocytus_open_kept_2nd_v1'], any: ['mh_extreme_clears_INFERNO', 'mh_extreme_clears_EREBUS', 'mh_species_challenge_progress_v1'] },
    { marks: ['mh_monster_roster_sets_v1', 'mh_monster_roster_sets_migrated_v1'], all: ['mh_monster_roster'] },
    { marks: ['mh_volume_curve_migrated_v1', 'mh_volume_curve_prev_v1'], all: ['mh_se_volume', 'mh_bgm_volume'] },
    { marks: ['mh_bgm_pro_default_migrated_v1', 'mh_bgm_dullahan_default_migrated_v1', 'mh_bgm_quick_extreme_default_migrated_v1', 'mh_bgm_title_default_migrated_v1'], all: ['mh_bgm_arrangement'] },
    { marks: ['mh_rhythm_play_defaults_restored_v1'], all: ['mh_rhythm_settings_v1'] },
    // 遊んだ記録を見て1度だけ決めた印(演奏の初めの設定・25-storage.jsx の rhythmFirstLane)。記録が戻ったら、次に開いた時に決め直す
    { marks: ['mh_rhythm_first_lane_v1'], any: ['mh_rhythm_settings_v1', 'mh_rhythm_best_v1', 'mh_rhythm_best_v2', 'mh_rhythm_rank_v1'] },
    // お知らせの1件ごとの既読(17-release-changelog-login-missions.jsx の changelogReadLoad)。無い時に、今までの既読から1度だけ作る
    { marks: ['mh_changelog_read_v1'], any: ['mh_changelog_seen_ids_update', 'mh_changelog_seen_ids_issue'] },
    { marks: ['mh_battle_fx_autoload_default_off_v1'], all: ['mh_battle_fx_v1'] },
    { marks: ['mh_gear_common_v1', 'mh_gear_common_loadout_v1', 'mh_gear_common_book_v1', 'mh_gear_common_migrated_v1'], any: ['mh_rhythm_dungeon_gear_v1', 'mh_beat_quest_gear_v1'] },
    { marks: ['mh_assistant_life_goal_v1', 'mh_assistant_life_goal_migrated_v1'], all: ['mh_assistant_life_daily_v1'] },
    { marks: ['mh_assistant_life_room_layout_v1', 'mh_assistant_life_room_layout_migrated_v1'], all: ['mh_assistant_life_room_v1'] },
    { marks: ['mh_assistant_life_ui_v2_default_v1'], all: ['mh_assistant_life_ui_v2'] },
    { marks: ['mh_assistant_masmon_learn_fill_v1', 'mh_assistant_masmon_train_v1_pre_learn_fill', 'mh_assistant_masmon_sleep_v1_pre_learn_fill'], any: ['mh_assistant_masmon_train_v1', 'mh_assistant_masmon_sleep_v1'] },
    { marks: ['mh_card_pack_pity_split_v1'], all: ['mh_card_pack_pity_v1'] },
    { marks: ['mh_card_points_to_beatp_migrated_v1'], all: ['mh_card_point_v1', 'mh_rhythm_event_points_v1'] },
    { marks: ['mh_masu_migrated'], when: (has, storage) => has('mh_bond_xp') && (has('mh_masu_mons') || preMasuBackup(has, storage)) },
    { marks: ['mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_migration_pending_v1'], when: (has, storage) => has('mh_gold') && (has('mh_masu_mons') || preMasuBackup(has, storage)) },
    { marks: ['mh_unique_lineage_dedupe_migrated_v1', 'mh_masu_baseline_relative_migrated_v1', 'mh_masu_level_rescue_v1', 'mh_masu_level_rescue_backup_v1', 'mh_masu_level_rescue_seen_v1'], all: ['mh_masu_mons'] },
    { marks: ['mh_points_migrated', 'mh_breeder_points_granted'], all: ['mh_breeder_points', 'mh_breeder_xp'] },
  ]);
  // バトルのスコアの縮め直しだけは、元のキーが難易度の数だけある。印を消したうえで、端末に残った(もう縮んでいる)キーの一覧を控え、
  //   移し替え(32-tactics-units.jsx の migrateBattleScoresToShrunk)がその一覧を飛ばす。飛ばし終えたら null になる
  const SCORE_SHRINK_MARK = 'mh_battle_score_shrink_migrated_v1';
  const SCORE_LEFTOVER_KEY = 'mh_restore_score_leftover_v1';
  const isScoreShrinkTarget = key => /^mh_(?:quick_|pro_|extreme_)?hs_/.test(key) || /^mh_rank_(?!tactics|rhythm)/i.test(key) || key === 'mh_species_challenge_progress_v1';
  const MIGRATION_MARK_KEYS = Object.freeze([SCORE_SHRINK_MARK, ...MIGRATIONS.reduce((all, m) => all.concat(m.marks), [])]);
  const storageKeys = storage => { const out = []; for (let i = 0; i < storage.length; i++) { const key = storage.key(i); if (key) out.push(key); } return out; };
  // 復元で変えるキーへ、移し替えの印の片づけを足す(next: Map key → 新しい値か null)
  function planMigrationMarks(storage, next, clear){
    const has = key => next.has(key);
    MIGRATIONS.forEach(m => {
      const run = m.when ? m.when(has, storage) : m.any ? m.any.some(has) : m.all.every(has);
      if (run) m.marks.forEach(clear);
    });
    const hadLeftover = parseStored(storage.getItem(SCORE_LEFTOVER_KEY));
    let leftover = null;
    if (!has(SCORE_SHRINK_MARK) && [...next.keys()].some(isScoreShrinkTarget)) {
      const done = parseStored(storage.getItem(SCORE_SHRINK_MARK)) === true;
      // もう縮め終えた端末なら、残るキーは全部「縮んでいる」。まだなら(続けて2回復元した)、前に控えた一覧を引き継ぐ
      const keep = done ? storageKeys(storage).filter(isScoreShrinkTarget) : (Array.isArray(hadLeftover) ? hadLeftover : []);
      // 縮め直しが済む前に取ったバックアップには、「もう縮んでいる」キーの控えも入っている。それも引き継ぐ
      const inBackup = parseStored(next.get(SCORE_LEFTOVER_KEY));
      const shrunkInBackup = (Array.isArray(inBackup) ? inBackup : []).filter(key => typeof key === 'string' && has(key));
      leftover = keep.filter(key => typeof key === 'string' && !has(key)).concat(shrunkInBackup);
      clear(SCORE_SHRINK_MARK);
    } else if (!has(SCORE_SHRINK_MARK)) return; // 縮める物がバックアップに無い。印も、前の控えもそのまま
    if (leftover && leftover.length) next.set(SCORE_LEFTOVER_KEY, JSON.stringify(leftover));
    else if (storage.getItem(SCORE_LEFTOVER_KEY) !== null || has(SCORE_LEFTOVER_KEY)) next.set(SCORE_LEFTOVER_KEY, null);
  }
  // まとめて書く。1つでも書けなければ、触ったキーを全部元の値へ戻して投げる(半分だけ戻った端末を作らない)
  function writeAllOrRollback(storage, changes){
    const before = changes.map(([key]) => [key, storage.getItem(key)]);
    const size = value => (typeof value === 'string' ? value.length : 0);
    // 小さくなる物・消す物から書く(途中だけ端末の空きを超えるのを避ける)
    const order = changes.map((change, i) => ({ change, delta:size(change[1]) - size(before[i][1]) })).sort((a, b) => a.delta - b.delta);
    try {
      order.forEach(({ change:[key, next] }) => { if (next === null) storage.removeItem(key); else storage.setItem(key, next); });
    } catch (_) {
      // 先に全部どけてから元の値を入れる(元は入っていた量なので、必ず入る)
      before.forEach(([key]) => { try { storage.removeItem(key); } catch (_) {} });
      // 1つ戻せなくても、残りは必ず戻す
      before.forEach(([key, value]) => { if (value !== null) { try { storage.setItem(key, value); } catch (_) {} } });
      const error = new Error('restore-storage-full');
      error.code = 'storage-full';
      throw error;
    }
  }
  // 復元できなかったときの文。空きが足りないときは、コードやファイルのせいにしない
  const restoreFailText = (error, fallback) => (error && error.code === 'storage-full' ? '端末の空きが足りないので、復元できませんでした。データは変わっていません' : fallback);
  window.mhRestoreFailText = restoreFailText;
  function parseStored(raw){
    if (typeof raw !== 'string') return undefined;
    try { return JSON.parse(raw); } catch (_) { return undefined; }
  }
  function isVeteranBackup(data){
    if (parseStored(data.mh_story_one_at_a_time_v1) === true) return false;
    const onboarded = parseStored(data.mh_onboarded);
    if (onboarded === true) return true;
    if (onboarded !== undefined && onboarded !== null) return false;
    // 印が無い古いバックアップは、起動と同じ見分け方(名前とアイコンが決まっている)
    const name = parseStored(data.mh_breeder_name);
    const icon = parseStored(data.mh_breeder_icon);
    return typeof name === 'string' && !!name.trim() && name !== '名無しのブリーダー' && typeof icon === 'string' && icon.length > 0;
  }
  // フレンドの端末の印(34-friends-api.jsx の mh_friend_key_v1)。1度登録した印は作り直せないので、
  //   この端末に同じ番号の印があり、セーブの印が登録済み(ok:true)でなければ、端末の印を残す(セーブの印が null・登録の前・壊れている)
  const FRIEND_KEY = 'mh_friend_key_v1';
  const BREEDER_ID_KEY = 'mh_breeder_id_v1';
  function keepFriendKey(storage, next){
    if (!next.has(FRIEND_KEY)) return;
    const textOf = raw => { const v = parseStored(raw); return typeof v === 'string' ? v : raw; };
    const id = textOf(next.has(BREEDER_ID_KEY) ? next.get(BREEDER_ID_KEY) : storage.getItem(BREEDER_ID_KEY));
    const usable = raw => { const v = parseStored(raw); return v && typeof v === 'object' && v.id === id && /^[0-9a-f]{64}$/.test(v.key) ? v : null; };
    const saved = usable(next.get(FRIEND_KEY));
    if (usable(storage.getItem(FRIEND_KEY)) && !(saved && saved.ok === true)) next.delete(FRIEND_KEY);
  }
  const CLOUD_STATE_KEY = 'mh_cloud_backup_v1';
  const CLOUD_CONTENT_KEY = 'mhcloud_content_v1'; // mh_ で始めない(引き継ぎに写さない)
  function applyBackupRestore(data, keys){
    const storage = window.localStorage;
    let freshDevice = false;
    try { freshDevice = parseStored(storage.getItem('mh_story_one_at_a_time_v1')) === true; } catch (_) { freshDevice = false; }
    const veteran = isVeteranBackup(data);
    const next = new Map(keys.map(key => [key, String(data[key])]));
    // 秘伝のツールの保存(端末に無く、セーブにあるときだけ)。mh_ のキーの一覧(keys)には入れない(はじめての人の判定などに混ぜない)
    extraKeysToRestore(storage).forEach(key => { if (typeof data[key] === 'string') next.set(key, data[key]); });
    const cleared = [];
    const clearIfMissing = key => { if (!next.has(key) && storage.getItem(key) !== null) { next.set(key, null); cleared.push(key); } };
    planMigrationMarks(storage, next, clearIfMissing);
    keepFriendKey(storage, next);
    // フレンドの「最近のできごと」の控え(34-friends-api.jsx)。セーブに無いのに端末の分だけ残すと、戻した記録と比べて、前の達成を「いま達成した」と出し直してしまう
    clearIfMissing('mh_friend_events_v1');
    if (veteran && freshDevice) {
      FIRST_TIMER_MARK_KEYS.forEach(clearIfMissing);
      // 印(mh_onboarded)の無い、とても古いバックアップ(名前とアイコンで前から遊んでいる人と見分けた道)のときだけ:
      // 新しい端末が書いた mh_onboarded=false が残ると、次の起動で「はじめての人」と数え直して印を書き戻すので、true を書く(Fable の留意1・2026-11-12)。ほかのキーには触らない
      if (keys.indexOf('mh_onboarded') < 0) next.set('mh_onboarded', 'true');
    }
    // 助手の解放(2026-11-11・Fable の確認): 今日より前のバックアップには mh_assistant_partner_v1 が無い。先に助手を選んで mode:'earn' が書かれた端末へ戻すと、今の人が助手を失うので、無いときは「今の人(全員が助手)」を書く
    if (keys.indexOf('mh_assistant_partner_v1') < 0) next.set('mh_assistant_partner_v1', JSON.stringify({ v:1, mode:'all', first:null, unlocked:[], noticed:[] }));
    // 中身が入れかわるので、クラウドの「どの版の続きか」の記録(26-cloud-save.jsx)を合わせる。
    //   ・セーブに記録が入っていれば、中身と一緒に戻る。入っていなければ、版が分からない形にする(次の保存で、どちらで遊ぶかを選んでもらう)
    //   ・中身の世代の印を新しくする。復元の前に集めた中身の保存が途中でも、その結果を、復元したあとの記録に混ぜない
    if (!next.has(CLOUD_STATE_KEY)) {
      const cloud = parseStored(storage.getItem(CLOUD_STATE_KEY));
      if (cloud && typeof cloud === 'object' && !Array.isArray(cloud)) next.set(CLOUD_STATE_KEY, JSON.stringify({ ...cloud, lastRev: null, lastHash: '', pending: [] }));
    }
    next.set(CLOUD_CONTENT_KEY, `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
    writeAllOrRollback(storage, [...next]);
    // 開き直すまでのあいだ、画面が持っている前の値(プレイ時間など)で上書きさせない
    try { if (typeof window.mhBlockStorageWrites === 'function') window.mhBlockStorageWrites(); } catch (_) {}
    return { veteran, freshDevice, cleared };
  }
  window.mhApplyBackupRestore = applyBackupRestore;
  window.MH_FIRST_TIMER_MARK_KEYS = FIRST_TIMER_MARK_KEYS;
  window.MH_MIGRATION_MARK_KEYS = MIGRATION_MARK_KEYS;

  function fileStamp(date){
    const pad = value => String(value).padStart(2, '0');
    return `${date.getFullYear()}${pad(date.getMonth()+1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}`;
  }

  function setMessage(modal, text, isError){
    let box = modal.querySelector('[data-mhsave-message]');
    if (!box) {
      box = document.createElement('div');
      box.dataset.mhsaveMessage = 'true';
      box.style.cssText = 'margin-top:8px;text-align:center;font-size:10px;font-weight:800;line-height:1.5;';
      modal.appendChild(box);
    }
    box.textContent = text;
    box.style.color = isError ? '#fca5a5' : '#86efac';
  }

  function saveFile(modal){
    const code = collectBackupCode();
    if (!code) { setMessage(modal, 'バックアップを作成できませんでした', true); return; }
    try {
      const blob = new Blob([code], { type:'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `MonsterHero_Backup_${fileStamp(new Date())}${FILE_EXT}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(modal, 'バックアップファイルを保存しました');
    } catch (_) { setMessage(modal, 'バックアップファイルを保存できませんでした', true); }
  }

  function restoreValue(modal, value){
    try {
      const { data, keys } = decodeBackupCode(value);
      applyBackupRestore(data, keys);
      setMessage(modal, '復元しました。再読み込みします...');
      setTimeout(() => window.location.reload(), 900);
    } catch (error) { setMessage(modal, restoreFailText(error, 'バックアップファイルが正しくありません'), true); }
  }

  function chooseFile(modal){
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.mhsave,text/plain,application/octet-stream';
      input.onchange = async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        if (file.size > MAX_FILE_BYTES) { setMessage(modal, 'バックアップファイルが大きすぎます', true); return; }
        try { restoreValue(modal, await file.text()); }
        catch (_) { setMessage(modal, 'バックアップファイルを読み込めませんでした', true); }
      };
      input.click();
    } catch (_) { setMessage(modal, 'バックアップファイルを開けませんでした', true); }
  }

  function actionButton(label, mode, modal, useTitleStyle){
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.mhsaveAction = mode;
    button.textContent = label;
    if (useTitleStyle) button.className = 'mh-dialog-choice';
    else button.className = 'w-full bg-emerald-600 text-white py-3 rounded-xl font-black text-xs active:scale-95';
    button.addEventListener('click', () => mode === 'export' ? saveFile(modal) : chooseFile(modal));
    return button;
  }

  function findBackupModal(){
    const headings = Array.from(document.querySelectorAll('h3'));
    const heading = headings.find(el => el.textContent.trim() === 'データ引き継ぎ' || el.textContent.trim() === 'データのバックアップ');
    if (!heading) return null;
    if (heading.closest('.mh-title-dialog')) return { modal:heading.closest('.mh-title-dialog'), title:true };
    return { modal:heading.parentElement, title:false };
  }

  let lastFoundModal = null;
  function enhanceModal(){
    const found = findBackupModal();
    lastFoundModal = found && found.modal ? found.modal : null;
    if (!found || !found.modal) return;
    const { modal, title } = found;
    const buttons = Array.from(modal.querySelectorAll('button'));
    const codeRestore = buttons.find(btn => btn.textContent.trim() === 'このコードで復元する');
    const exportMode = !codeRestore;
    const mode = exportMode ? 'export' : 'import';
    modal.querySelectorAll('[data-mhsave-action]').forEach(el => {
      if (el.dataset.mhsaveAction !== mode) el.remove();
    });
    if (modal.querySelector(`[data-mhsave-action="${mode}"]`)) return;

    const button = actionButton(
      exportMode ? 'バックアップファイルを保存（.mhsave）' : 'バックアップファイルから復元（.mhsave）',
      mode, modal, title
    );

    if (title) {
      const tabs = modal.querySelector('.mh-changelog-tabs');
      if (tabs) tabs.insertAdjacentElement('afterend', button); else modal.appendChild(button);
    } else {
      const codeAction = exportMode
        ? buttons.find(btn => /バックアップコードを作成|コードをコピー/.test(btn.textContent))
        : codeRestore;
      const panel = codeAction && codeAction.parentElement;
      if (panel) panel.insertBefore(button, panel.firstChild); else modal.appendChild(button);
    }
  }

  try {
    const categories = typeof HELP_CATEGORIES !== 'undefined' ? HELP_CATEGORIES : [];
    const topics = categories.flatMap(category => Array.isArray(category.topics) ? category.topics : []);
    const settings = topics.find(topic => topic.id === 'settings');
    const backup = topics.find(topic => topic.id === 'backup');
    if (settings) {
      const kv = (settings.blocks || []).find(block => block && block.t === 'kv' && Array.isArray(block.rows));
      if (kv) {
        const row = kv.rows.find(item => Array.isArray(item) && item[0] === 'データ引き継ぎ');
        if (row) row[1] = 'バックアップファイル（.mhsave）または引き継ぎコードで書き出し・読み込み';
      }
    }
    if (backup) {
      backup.assistant = 'ここが一番大事かも…！ ファイルでバックアップしておけば、長いコードを控えなくても復元できるよ。';
      // アカウント連携の注(help.js の releaseFlag:'cloudBackupNotice' の3つ・2026-12-11)は、置きかえても後ろに残す
      const keepCloudNotes = (Array.isArray(backup.blocks) ? backup.blocks : []).filter(block => block && block.releaseFlag === 'cloudBackupNotice');
      backup.blocks = [
        { t:'note', title:'定期的にバックアップしましょう', text:'HOMEの「設定」内にある「データ引き継ぎ」で、バックアップファイル（.mhsave）を保存しておくと安心です。' },
        { t:'p', text:'「バックアップファイルを保存（.mhsave）」なら、長い引き継ぎコードをコピーせず端末のファイルとして保管できます。iPhone / iPadは共有メニューから「ファイルに保存」、Android / PCはダウンロードフォルダへ直接保存されます。端末を替えるときは同じ.mhsaveファイルをGoogle Driveなどで受け渡し、「バックアップファイルから復元」で開きます。' },
        { t:'note', title:'従来のコード方式も使えます', text:'これまでの引き継ぎコードも引き続き作成・復元できます。.mhsaveファイルの中身は従来のバックアップコードと同じデータなので、保存対象のmh_*データや復元結果は変わりません。' },
        ...keepCloudNotes,
      ];
    }
  } catch (_) {}

  // DOM が変わるたびに呼ばれるので、次のフレームへの予約は1つにまとめる(以前は変わった回数だけ積んでいた)。
  // モンヒロビートの演奏中は引き継ぎの画面が開かないので探さない。演奏中は判定文字・タップの波紋などで
  // 1秒に何度も DOM が変わり、そのたびに画面中の見出しを読んでいた(2026-09-25・演奏中のカクつき対策)
  // 引き継ぎの窓は見出し(h3)ごと出てくるので、窓が開いていないあいだは「見出しが出入りした変化」のときだけ探す。
  // 窓が開いているあいだ(書き出し/読み込みの切り替え)は、これまでどおり変化のたびに見る
  // (2026-11-11 カルク: バトル中などは変化のたびに画面中の見出しを読み、20秒で34〜55回動いていた。窓の出方は変わらない)
  let enhancePending = 0;
  let openModal = null;
  const runEnhance = () => {
    enhancePending = 0;
    enhanceModal();
    openModal = lastFoundModal;
  };
  const scheduleEnhance = () => {
    if (enhancePending) return;
    if (document.documentElement.dataset.rhythmPlayActive === 'true') return;
    enhancePending = window.requestAnimationFrame(runEnhance);
  };
  const touchesHeading = (m) => {
    const t = m.target;
    if (t && t.nodeType === 1 && (t.tagName === 'H3' || (t.closest && t.closest('h3')))) return true;
    for (const n of m.addedNodes) if (n.nodeType === 1 && (n.tagName === 'H3' || (n.querySelector && n.querySelector('h3')))) return true;
    return false;
  };
  new MutationObserver((list) => {
    if (enhancePending) return;
    if (openModal && openModal.isConnected) { scheduleEnhance(); return; }
    openModal = null;
    if (list.some(touchesHeading)) scheduleEnhance();
  }).observe(document.documentElement, { childList:true, subtree:true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runEnhance, { once:true });
  else runEnhance();
})();
