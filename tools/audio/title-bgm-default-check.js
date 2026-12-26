#!/usr/bin/env node
// タイトル画面のデフォルトBGMが、2期のテーマソング「HEROES' HORIZON」であることを確認する(2026-12-26 社長 r1223-892)。
// その前は「Monster Hero -Another-」(2026-08-30)、さらに前は「タイトルテーマ」。前の曲はどれもアレンジの選択肢に残す。
//   ・Monster HeroとMonster Hero -Another-は生成元が別の曲(同じ曲の高音質版ではない)。
//     どちらもアレンジの選択肢として残す
//   ・新規登録曲がどちらもBGMアレンジの共通選択肢(選択・試聴・保存)に含まれる
//   ・タイトルの既定値が新しい曲になっている
//   ・タイトルはこれまでbgmArrangementの対象外だった(=旧保存にtitleキーは無い)ため、
//     新規キーを足すだけで「旧保存のまま = 新しい既定」に自動でなる
//   ・すでに自分でタイトル曲を選んでいる人の保存はそのまま尊重される
//   ・前の既定(-Another-)のまま保存されている人だけを、専用の印で一度だけ新しい曲へ移す。ほかの曲の人は変えない。
//     移したあとで -Another- を選び直した人・バックアップから戻した人で、二度目は動かない
//   ・タイトル再生の呼び出し箇所が、決め打ちの'title'ではなくbgmArrangement.titleから決めた曲(titleBgmKey)を使う
//   ・タイトルで流す時だけ軽い版を使い、選ぶ一覧・保存・ほかの場面は元の曲のまま(2026-12-26 社長 r1223-918)
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const files = ['monster-hero/src/game-system.jsx', 'monster-hero/game-system.compiled.js'];
let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) failed++;
};

for (const file of files) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const compact = source.replace(/\s+/g, '');
  const arrangeableBlock = source.match(/const BGM_TRACKS = \[([\s\S]*?)\];/)?.[1] || '';
  const arrangeableCompact = arrangeableBlock.replace(/\s+/g, '');
  const defaultsMatch = source.match(/const DEFAULT_BGM_ARRANGEMENT = Object\.freeze\((\{[^;]+\})\);/);
  const defaults = defaultsMatch ? Function(`return (${defaultsMatch[1]})`)() : {};

  check(`${file}: Monster Hero(既存)のID・曲名・保存先を登録曲一覧へ追加`,
    arrangeableCompact.includes("id:'monster_hero_theme'") &&
    arrangeableCompact.includes("name:'MonsterHero'") &&
    arrangeableCompact.includes("src:'audio/bgm-monster-hero-theme.mp3'"));
  check(`${file}: Monster Hero -Another-(前の既定)のID・曲名・保存先を登録曲一覧へ追加`,
    arrangeableCompact.includes("id:'monster_hero_theme_alt'") &&
    arrangeableCompact.includes("name:'MonsterHero-Another-'") &&
    arrangeableCompact.includes("src:'audio/bgm-monster-hero-theme-alt.mp3'"));
  check(`${file}: 新規曲2つともBGMアレンジの選択・試聴・保存対象に含める(専用の新しい仕組みを作らない)`,
    arrangeableCompact.includes("id:'monster_hero_theme'") &&
    arrangeableCompact.includes("id:'monster_hero_theme_alt'") &&
    compact.includes('BGM_TRACKS.map(track=>') &&
    compact.includes('Audio_.previewBGM(trackId)') &&
    !source.includes('mh_title_bgm') && !source.includes('mh_monster_hero_theme'));
  check(`${file}: 旧title(legacyKey)の曲もそのまま残り、いつでも選び直せる`,
    arrangeableCompact.includes("id:'original_title'") && arrangeableCompact.includes("legacyKey:'title'"));
  check(`${file}: HEROES' HORIZONが登録曲一覧にあり、タイトルBGMの既定値になっている`,
    arrangeableCompact.includes("id:'melo_heroes_horizon'") && arrangeableCompact.includes("src:'audio/bgm-heroes-horizon.mp3'") &&
    defaults.title === 'melo_heroes_horizon');
  check(`${file}: 頭の無音(モンヒロビート用に足した分)は、タイトルで流すときに飛ばす`,
    /BGM_HEAD_SKIP_SEC=Object\.freeze\(\{[^}]*melo_heroes_horizon:1\.8/.test(compact));
  check(`${file}: 前の既定のままの人への入れ替えは、専用の印で一度きり`,
    compact.includes("BGM_TITLE_DEFAULT_MIGRATION_KEY='mh_bgm_title_default_migrated_v1'") &&
    compact.includes("BGM_TITLE_PREVIOUS_DEFAULTS=Object.freeze({title:'monster_hero_theme_alt'})") &&
    /storeGet\(BGM_TITLE_DEFAULT_MIGRATION_KEY,false,false\)\)!==true/.test(compact) &&
    compact.includes('storeSet(BGM_TITLE_DEFAULT_MIGRATION_KEY,true,false)'));
  check(`${file}: タイトル以外の既定値は変更していない`,
    defaults.home === 'original_home' && defaults.management === 'original_profile' &&
    defaults.market === 'original_market' && defaults.temple === 'original_fusion' &&
    defaults.battle === 'original_battle' && defaults.boss === 'original_boss' &&
    defaults.clear === 'ichika_clear');
  check(`${file}: BGMアレンジの基本カテゴリにタイトルの設定欄がある`,
    /id:'basic',label:'基本',items:\[\['home','HOMEBGM'\],\['title','タイトルBGM'\]/.test(compact));
  check(`${file}: 起動時のタイトル再生が決め打ちの'title'ではなくbgmArrangement.titleから決めた曲を使う`,
    compact.includes('consttitleBgmKey=titleBgmKeyOf(bgmArrangement);') &&
    compact.includes("bootPhase==='TITLE'||bootPhase==='ENTERING_GAME'?titleBgmKey:null") &&
    compact.includes('Audio_.prepareBGM(titleBgmKey,5000)') &&
    compact.includes('Audio_.playBGM(titleBgmKey)') &&
    compact.includes('Audio_.ensurePlaying(titleBgmKey)') &&
    !/Audio_\.(?:prepareBGM|playBGM|ensurePlaying)\('title'/.test(source));
  check(`${file}: 決め打ちのtitle再生を残していない(bgmKeyForState等)`,
    !compact.includes("bootPhase==='TITLE'||bootPhase==='ENTERING_GAME'?'title':null"));
}

// 旧保存互換・移行の確認は normalizeBgmArrangement を実際に切り出して動かす
{
  const source = fs.readFileSync(path.join(ROOT, 'monster-hero/src/game-system.jsx'), 'utf8');
  const trackBlock = source.match(/const BGM_TRACKS = \[[\s\S]*?\n\];/)?.[0];
  const byIdLine = source.match(/const BGM_TRACK_BY_ID = [^\n]+;/)?.[0];
  const byKeyLine = source.match(/const BGM_TRACK_BY_KEY = [^\n]+;/)?.[0];
  const defaultsLine = source.match(/const DEFAULT_BGM_ARRANGEMENT = Object\.freeze\(\{[^;]+\}\);/)?.[0];
  const legacyLine = source.match(/const BGM_ARRANGEMENT_LEGACY_FALLBACK = [^\n]+;/)?.[0];
  const toggleLine = source.match(/const BGM_TOGGLE_SCENES = [^\n]+;/)?.[0]; // ON/OFF だけの場面(AUTO の勝利ジングル等)。normalize が参照する
  const normalizeLine = source.match(/const normalizeBgmArrangement = [\s\S]*?\n\}\)\);/)?.[0];
  check('normalizeBgmArrangementまわりを取り出せる',
    !!(trackBlock && byIdLine && byKeyLine && defaultsLine && legacyLine && toggleLine && normalizeLine));
  let normalizeBgmArrangement = null;
  try {
    normalizeBgmArrangement = Function(`
      ${trackBlock}
      ${byIdLine}
      ${byKeyLine}
      ${defaultsLine}
      ${legacyLine}
      ${toggleLine}
      ${normalizeLine}
      return normalizeBgmArrangement;
    `)();
  } catch (e) { console.error(e); }
  check('normalizeBgmArrangementを実行できる', typeof normalizeBgmArrangement === 'function');
  if (normalizeBgmArrangement) {
    check('titleキーが無い旧保存は新しい既定(2期のテーマソング)へ自動で解決される',
      normalizeBgmArrangement({ home:'original_home' }).title === 'melo_heroes_horizon');
    check('保存が空(初回起動)でも新しい既定になる',
      normalizeBgmArrangement({}).title === 'melo_heroes_horizon');
    check('自分でタイトル曲を選んでいる人(旧曲のまま)の保存は上書きされない',
      normalizeBgmArrangement({ title:'original_title' }).title === 'original_title');
    check('自分でMonster Hero(既存版)を選んでいる人の保存も上書きされない',
      normalizeBgmArrangement({ title:'monster_hero_theme' }).title === 'monster_hero_theme');
    check('自分でMonster Hero -Another- 以外の曲を選んでいる人の保存も上書きされない',
      normalizeBgmArrangement({ title:'ichika_home' }).title === 'ichika_home');
    check('存在しないtrack idは既定へ正規化される(壊れた保存の保護)',
      normalizeBgmArrangement({ title:'no_such_track' }).title === 'melo_heroes_horizon');
    check('タイトル以外の項目は今までどおり正規化される(既存の互換を壊していない)',
      normalizeBgmArrangement({ quickMoo:'boss' }).quickMoo === 'original_boss');
  }
}

// タイトルで流す時だけの軽い版(2026-12-26 r1223-918)
{
  const source = fs.readFileSync(path.join(ROOT, 'monster-hero/src/game-system.jsx'), 'utf8');
  const pick = re => { const m = source.match(re); if (!m) throw new Error('取り出せない: ' + re); return m[0]; };
  const { tracks, byId, light, keyOf, skip } = Function([
    pick(/const BGM_TRACKS = \[[\s\S]*?\n\];/), pick(/const BGM_HEAD_SKIP_SEC = [^\n]+;/), pick(/const BGM_TRACK_BY_ID = [^\n]+;/),
    pick(/const BGM_TITLE_LIGHT = [^\n]+;/), pick(/Object\.entries\(BGM_TITLE_LIGHT\)[^\n]+;/), pick(/const titleBgmKeyOf = [^\n]+;/),
    'return { tracks: BGM_TRACKS, byId: BGM_TRACK_BY_ID, light: BGM_TITLE_LIGHT, keyOf: titleBgmKeyOf, skip: BGM_HEAD_SKIP_SEC };',
  ].join('\n'))();
  const NEW = 'melo_heroes_horizon', L = light[NEW].id;
  check('軽い版: 新しい曲を選んでいる人のタイトルだけ、軽い版になる', keyOf({ title: NEW, home: 'original_home' }) === L && byId[L].src === 'audio/bgm-heroes-horizon-title.mp3');
  check('軽い版: 元の曲の音源は変わらない(演奏・曲選び・試聴・ほかの場面)', byId[NEW].src === 'audio/bgm-heroes-horizon.mp3');
  check('軽い版: ほかの曲を選んでいる人のタイトルは、その曲のまま', tracks.filter(t => t.id !== NEW).every(t => keyOf({ title: t.id, home: 'original_home' }) === t.id));
  check('軽い版: HOME にも同じ曲を選んでいる人は元の曲のまま(タイトルから HOME へ切れずに続く)', keyOf({ title: NEW, home: NEW }) === NEW);
  check('軽い版: 曲を選ぶ一覧に出ない', !tracks.some(t => t.id === L));
  check('軽い版: 飛ばす頭の無音・音の大きさ・くり返しは元の曲と同じ', skip[L] === skip[NEW] && byId[L].gain === byId[NEW].gain && byId[L].loop === byId[NEW].loop);
  const size = f => fs.statSync(path.join(ROOT, 'monster-hero', f)).size;
  check('軽い版: 元の6割より小さい', size(byId[L].src) < size(byId[NEW].src) * 0.6);
}

// 一度きりの入れ替えを、本物の関数と、本物のバックアップの戻し方(data/mhsave-backup.js)で動かす
{
  const vm = require('vm');
  const source = fs.readFileSync(path.join(ROOT, 'monster-hero/src/game-system.jsx'), 'utf8');
  const pick = re => { const m = source.match(re); if (!m) throw new Error('取り出せない: ' + re); return m[0]; };
  const box = {};
  vm.runInNewContext([
    pick(/const BGM_TRACKS = \[[\s\S]*?\n\];/), pick(/const BGM_TRACK_BY_ID = [^\n]+;/), pick(/const BGM_TRACK_BY_KEY = [^\n]+;/),
    pick(/const DEFAULT_BGM_ARRANGEMENT = Object\.freeze\(\{[^;]+\}\);/), pick(/const BGM_ARRANGEMENT_LEGACY_FALLBACK = [^\n]+;/),
    pick(/const BGM_TOGGLE_SCENES = [^\n]+;/), pick(/const normalizeBgmArrangement = [\s\S]*?\n\}\)\);/),
    pick(/const migrateBgmDefaults = [\s\S]*?\n\};/), pick(/const BGM_TITLE_DEFAULT_MIGRATION_KEY = [^\n]+;/),
    pick(/const BGM_TITLE_PREVIOUS_DEFAULTS = [^\n]+;/), pick(/const migrateTitleBgmDefault = [^\n]+;/),
    // 起動の読み込み(60-app.jsx)から、タイトルの入れ替えの段だけをそのまま切り出す
    'out.boot = async (storeGet, storeSet) => { let savedBgmArrangement = normalizeBgmArrangement(await storeGet("mh_bgm_arrangement", DEFAULT_BGM_ARRANGEMENT, false));',
    pick(/if \(\(await storeGet\(BGM_TITLE_DEFAULT_MIGRATION_KEY, false, false\)\) !== true\) \{[\s\S]*?\n      \}/),
    'await storeSet("mh_bgm_arrangement", normalizeBgmArrangement(savedBgmArrangement), false); return savedBgmArrangement; };',
  ].join('\n'), { out: box, Object, Set });
  const device = (initial = {}) => {
    const store = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
    const win = { location: { reload() {} }, localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); }, key: i => [...store.keys()][i] ?? null, get length() { return store.size; } }, mhBlockStorageWrites() {} };
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'monster-hero/data/mhsave-backup.js'), 'utf8'), { window: win, document: { addEventListener() {}, querySelectorAll: () => [], documentElement: {}, readyState: 'loading' }, MutationObserver: class { observe() {} }, setTimeout: () => 0 });
    return {
      boot: async () => (await box.boot(async (k, d) => (store.has(k) ? JSON.parse(store.get(k)) : d), async (k, v) => { store.set(k, JSON.stringify(v)); })),
      choose: id => { store.set('mh_bgm_arrangement', JSON.stringify({ ...JSON.parse(store.get('mh_bgm_arrangement')), title: id })); },
      backup: () => Object.fromEntries(store),
      restore: data => win.mhApplyBackupRestore(data, Object.keys(data).filter(k => k.startsWith('mh_'))),
    };
  };
  const OLD = 'monster_hero_theme_alt', NEW = 'melo_heroes_horizon', saved = title => ({ mh_bgm_arrangement: { title, home: 'ichika_home', battle: 'ichika_battle' } });
  (async () => {
    const a = device(saved(OLD)); const first = await a.boot();
    check('前の既定のまま保存されている人は、新しい曲へ移る(ほかの場面は変わらない)', first.title === NEW && first.home === 'ichika_home' && first.battle === 'ichika_battle');
    for (const own of ['monster_hero_theme', 'original_title', 'ichika_home']) check(`${own} を選んでいる人は変わらない`, (await device(saved(own)).boot()).title === own);
    check('はじめて遊ぶ人は、新しい曲', (await device().boot()).title === NEW);
    a.choose(OLD); check('移ったあとで前の曲を選び直した人は、次に開いても変わらない', (await a.boot()).title === OLD && (await a.boot()).title === OLD);
    const data = a.backup();
    a.restore(data); check('その人がバックアップから戻しても、二度目は動かない(同じ端末)', (await a.boot()).title === OLD);
    const b = device(saved('original_title')); await b.boot(); b.restore(data); check('その人がバックアップから戻しても、二度目は動かない(別の端末)', (await b.boot()).title === OLD);
    const old = device(); await old.boot(); old.restore({ mh_onboarded: 'true', mh_bgm_arrangement: JSON.stringify(saved(OLD).mh_bgm_arrangement) });
    check('入れ替えより前に作ったバックアップを戻したら、一度だけ新しい曲へ移る', (await old.boot()).title === NEW);
    old.choose(OLD); check('そのあとで前の曲を選び直しても、もう動かない', (await old.boot()).title === OLD);
    console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
  })().catch(e => { console.error('NG:', e.message); process.exit(1); });
}

for (const rel of ['monster-hero/audio/bgm-heroes-horizon.mp3', 'monster-hero/audio/bgm-heroes-horizon-title.mp3', 'monster-hero/audio/bgm-monster-hero-theme.mp3', 'monster-hero/audio/bgm-monster-hero-theme-alt.mp3']) {
  const audioPath = path.join(ROOT, rel);
  const audio = fs.existsSync(audioPath) ? fs.readFileSync(audioPath) : null;
  check(`${rel}: MP3が存在し内容を持つ`,
    !!audio && audio.length > 1024 && (audio.slice(0, 3).toString() === 'ID3' || audio[0] === 0xff));
}
{
  const a = fs.readFileSync(path.join(ROOT, 'monster-hero/audio/bgm-monster-hero-theme.mp3'));
  const b = fs.readFileSync(path.join(ROOT, 'monster-hero/audio/bgm-monster-hero-theme-alt.mp3'));
  check('Monster HeroとMonster Hero -Another- は別の音源(同じファイルの使い回しではない)',
    crypto.createHash('sha256').update(a).digest('hex') !== crypto.createHash('sha256').update(b).digest('hex'));
}

const help = fs.readFileSync(path.join(ROOT, 'monster-hero/data/help.js'), 'utf8');
const changelog = fs.readFileSync(path.join(ROOT, 'monster-hero/data/changelog.js'), 'utf8');
check('ヘルプにタイトルBGMの既定変更と既存ユーザー保護を記載',
  /最初の曲は、2期のテーマソング「HEROES\\' HORIZON」/.test(help) && /Monster Hero -Another-/.test(help) && /タイトル/.test(help) && /BGMアレンジ/.test(help));
check('更新履歴にタイトルBGMの既定変更を記載',
  /HEROES' HORIZON|HEROES\\' HORIZON/.test(changelog) && /Monster Hero -Another-/.test(changelog));
