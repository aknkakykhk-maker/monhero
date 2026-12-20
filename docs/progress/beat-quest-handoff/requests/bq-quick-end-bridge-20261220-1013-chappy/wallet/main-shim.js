// Test-only exact restore / MHC1 codec slices from main 4bb983e54d635dd9ac17c5e7e91dca9fa2caa5f3.
window.mainApplyRestoreOn=localStorage=>{const window={localStorage};
  const EXTRA_BACKUP_KEYS = Object.freeze(['lmf_aisho_v1', 'lmf_hiden_v1', 'lmf_hiden_seeded']);
  const FIRST_TIMER_MARK_KEYS = Object.freeze([
    'mh_story_one_at_a_time_v1', 'mh_first_steps_v1', 'mh_first_battle_done_v1',
    'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_tactics_intro_seen_v1',
    'mh_story_assistant_chat_seen_v1', 'mh_story_tactics_types_seen_v1', 'mh_story_card_battle_seen_v1',
    'mh_rhythm_look_intro_seen_v1', 'mh_rhythm_event_story_v1',
    'mh_compensation_waived_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_grand_open_gift_v1',
    'mh_sorashido_gift_v1', 'mh_rhythm_event_reward_v1', 'mh_mission_renew_v1',
  ]);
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
  function applyBackupRestore(data, keys){
    const storage = window.localStorage;
    let freshDevice = false;
    try { freshDevice = parseStored(storage.getItem('mh_story_one_at_a_time_v1')) === true; } catch (_) { freshDevice = false; }
    const veteran = isVeteranBackup(data);
    keys.forEach(key => storage.setItem(key, data[key]));
    // あつ～るの保存(セーブにあるときだけ)。mh_ のキーの一覧(keys)には入れない(はじめての人の判定などに混ぜない)
    EXTRA_BACKUP_KEYS.forEach(key => { if (typeof data[key] === 'string') { try { storage.setItem(key, data[key]); } catch (_) {} } });
    const cleared = [];
    if (veteran && freshDevice) {
      FIRST_TIMER_MARK_KEYS.forEach(key => {
        if (keys.indexOf(key) >= 0) return;
        try { if (storage.getItem(key) !== null) { storage.removeItem(key); cleared.push(key); } } catch (_) {}
      });
      // 印(mh_onboarded)の無い、とても古いバックアップ(名前とアイコンで前から遊んでいる人と見分けた道)のときだけ:
      // 新しい端末が書いた mh_onboarded=false が残ると、次の起動で「はじめての人」と数え直して印を書き戻すので、true を書く(Fable の留意1・2026-11-12)。ほかのキーには触らない
      if (keys.indexOf('mh_onboarded') < 0) { try { storage.setItem('mh_onboarded', 'true'); } catch (_) {} }
    }
    // 助手の解放(2026-11-11・Fable の確認): 今日より前のバックアップには mh_assistant_partner_v1 が無い。先に助手を選んで mode:'earn' が書かれた端末へ戻すと、今の人が助手を失うので、無いときは「今の人(全員が助手)」を書く
    if (keys.indexOf('mh_assistant_partner_v1') < 0) storage.setItem('mh_assistant_partner_v1', JSON.stringify({ v:1, mode:'all', first:null, unlocked:[], noticed:[] }));
    return { veteran, freshDevice, cleared };
  }
  return applyBackupRestore;};
const CLOUD_SAVE_MAGIC = 'MHC1';
const cloudIsOwnKey = (key) => typeof key === 'string' && key.startsWith('mh_cloud_');
const cloudSha256Hex = async (text) => {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
};

const cloudStreamBytes = async (bytes, stream) => {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
};

// 形: "MHC1" + 1バイト(1=gzip / 0=そのまま) + JSON(UTF-8)
const cloudEncode = async (data) => {
  const json = JSON.stringify(data);
  const raw = new TextEncoder().encode(json);
  let body = raw; let flag = 0;
  if (typeof CompressionStream === 'function') {
    try { body = await cloudStreamBytes(raw, new CompressionStream('gzip')); flag = 1; } catch (_) { body = raw; flag = 0; }
  }
  const head = new TextEncoder().encode(CLOUD_SAVE_MAGIC);
  const bytes = new Uint8Array(head.length + 1 + body.length);
  bytes.set(head, 0); bytes[head.length] = flag; bytes.set(body, head.length + 1);
  return { bytes, json, hash: await cloudSha256Hex(json) };
};
const cloudDecode = async (bytes) => {
  const head = new TextDecoder().decode(bytes.slice(0, 4));
  if (head !== CLOUD_SAVE_MAGIC) throw new Error('bad-magic');
  const flag = bytes[4];
  let body = bytes.slice(5);
  if (flag === 1) {
    if (typeof DecompressionStream !== 'function') throw new Error('no-decompress');
    body = await cloudStreamBytes(body, new DecompressionStream('gzip'));
  } else if (flag !== 0) throw new Error('bad-flag');
  const json = new TextDecoder().decode(body);
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('invalid-save');
  const keys = Object.keys(data).filter(k => k.startsWith('mh_') && !cloudIsOwnKey(k) && typeof data[k] === 'string');
  if (!keys.length) throw new Error('no-save-keys');
  return { data, keys, hash: await cloudSha256Hex(json) };
};


window.testCloudEncode=cloudEncode;window.testCloudDecode=cloudDecode;
