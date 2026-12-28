// ヘルプ画面を実際にReactでレンダリングして、3階層それぞれが描けることを確認する。
//
// このサンドボックスは外部CDN(Tailwind)へ出られず、アプリを起動して目で見る確認ができない。
// そこで game-system.jsx からヘルプ部分のJSXだけを切り出し、状態と外部の関数を差し替えて
// react-dom/server で文字列に描き、期待する内容が出ているかを見る。
// 未定義の変数を参照していればここで例外になるため、開いた瞬間に落ちる不具合を防げる。
const fs = require('fs');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const babel = require('@babel/core');
// どこから実行してもプリセットを見つけられるよう、絶対パスで解決する
const PRESET_REACT = require.resolve('@babel/preset-react');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const helpData = fs.readFileSync(path.join(root, 'monster-hero/data/help.js'), 'utf8');
const breeder = fs.readFileSync(path.join(root, 'monster-hero/data/breeder.js'), 'utf8');
const assistantsData = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
const lineagesData = fs.readFileSync(path.join(root, 'monster-hero/data/lineages.js'), 'utf8');
const allyMonstersData = fs.readFileSync(path.join(root, 'monster-hero/data/ally-monsters.js'), 'utf8');
const rhythmModeData = fs.readFileSync(path.join(root, 'monster-hero/data/rhythm-mode.js'), 'utf8');
const rhythmEventData = fs.readFileSync(path.join(root, 'monster-hero/data/rhythm-event.js'), 'utf8');
const cardCore = fs.readFileSync(path.join(root, 'monster-hero/src/parts/82-card-battle-core.jsx'), 'utf8');
const cardPack = fs.readFileSync(path.join(root, 'monster-hero/src/parts/89-card-pack.jsx'), 'utf8');
const refreshWin = fs.readFileSync(path.join(root, 'monster-hero/src/parts/42-refresh-c-win.jsx'), 'utf8');
const grab = (text, a, b) => text.slice(text.indexOf(a), text.indexOf(b));
// t:'data' の表は本番の helpDataRows() が実データから作るので、その定義と材料もそのまま持ち込む
const dataTablePrelude = [
  // 説明文は本体と同じく文節で折る(jaWrap・JA_WRAP_STYLE・JA_LABEL_STYLE)。部品は本体の定義をそのまま持ち込む
  grab(source, 'const JA_WRAP_LINE = ', '// 大きな所持数を縮めて出す'),
  breeder.slice(breeder.indexOf('const TEACHING_CARDS = [')).replace(/\b[A-Z_]+_(?:ICON|IMG)\b|\bDISC_STONE_BASE\b/g, "''"),
  grab(source, 'const LOGIN_BONUS_REWARDS = [', 'const LOGIN_BONUS_DEFAULT'),
  // ギフトの本文はアイテムのidから名前を引くので、その仕組みも持ち込む(2026-09-14)
  grab(source, 'const GIFT_ITEM_REWARD_TYPE', 'const grantGiftOnce'),
  grab(source, 'const giftRewardText = ', 'const giftTitleDisplay'),
  "const loginBonusPeriodKey=(now=Date.now())=>new Date(Number(now)+5*60*60*1000).toISOString().slice(0,10);",
  grab(source, 'const missionDailyPeriod =', 'const missionClaimableList ='),
  // 難易度の表と、クリアでもらえる虹のプシュケーの表は同じ塊から作る
  grab(source, 'const DIFFICULTY_SETTINGS = {', '// ヘルプの中に出す「実データから作る表」'),
  // 神殿でかかるダイヤの表は、合体・転生の単価をそのまま使う
  grab(source, 'const FUSION_INHERIT_COST =', 'const buildMasuBreakthrough ='),
  'const SKIP_TICKETS = SKIP_TICKET_BY_DIFFICULTY;',
  // 総合力の表は計算式の定数から作るので、そちらも持ち込む
  grab(source, 'const MONSTER_POWER_STAT_WEIGHT', 'const monsterPowerUniques'),
  // 段階の並びは1行だけ持ち込む(宣言と DIST_APTITUDE_MULT は離れた場所にあるため範囲では取らない)
  (source.match(/^const DIST_APTITUDE_GRADES = \[.*$/m) || [''])[0],
  grab(source, 'const STAT_POINT_GAIN = {', 'const STAT_POINT_KEYS'),
  // 血統一覧の表は data/lineages.js・data/ally-monsters.js と血統の引き方から作るので、材料ごと持ち込む
  allyMonstersData.replace(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON)\b/g, "''"),
  lineagesData,
  grab(source, 'const UNKNOWN_LINEAGE =', '// ==================== 総合力'),
  // 種族チャレンジの表は主血統の一覧から作る(定義は本体のずっと前にあるので1行だけ持ち込む)
  (source.match(/^const speciesChallengeLineages = .*$/m) || [''])[0],
  // レベルアップでもらえる強化ポイントの表は、限界突破の段の定義から作る
  (source.match(/^const MAX_MASU_LEVEL_CAP = .*$/m) || [''])[0],
  (source.match(/^const INITIAL_MASU_LEVEL_CAP = .*$/m) || [''])[0],
  (source.match(/^const BREAKTHROUGH_LEVEL_CAP_GAIN = .*$/m) || [''])[0],
  grab(source, 'const BREAKTHROUGH_STARS_PER_TIER', 'const BREAKTHROUGH_LEVEL_CAPS'),
  grab(source, 'const levelUpPointMultiplier =', 'const RAINBOW_STAR_IMAGE'),
  // 音ゲーの表（難易度ごとの満点と上限ランク／体験版の難易度とレベル）は、
  // 難易度定義・ランクしきい値・曲と譜面の実データから作る。切り出すと材料が足りなくなるので
  // data/rhythm-mode.js をまるごと持ち込む（このファイルは単体で読める作りになっている）
  rhythmModeData,
  // 表の行のノーツの見本の絵(2026-10-21)。描く部品は本体のものをそのまま持ち込む(サーバー描画では絵の中身は描かれず、canvas の枠だけ出る)
  grab(source, 'const RhythmNoteSwatch = ', '// 数を直接打ち込む欄'),
  // イベントの回数ボーナスの表は data/rhythm-event.js の割合から作るので、そちらも持ち込む
  // (このファイルは単体で読める作りになっている。曲の一覧が要る所は typeof で守ってある)
  rhythmEventData,
  // 週間ランキングの報酬の表は勇者の証片の名前と絵文字を使うので、その定義だけ持ち込む
  (source.match(/^const HERO_PROOF_SHARD_ITEM_ID = .*$/m) || [''])[0],
  (source.match(/^const HERO_PROOF_SHARD_PER_PROOF = .*$/m) || [''])[0],
  grab(source, 'const HERO_PROOF_SHARD_ITEM = Object.freeze({', 'const HERO_PROOF_CLEAR_REWARDS'),
  // プロモードで入るクイック周回数の表は、この換算をそのまま使う(2026-09-21)
  grab(source, 'const PRO_RUN_QUICK_LOOP_SCALE =', 'const rhythmPlayRunLoopsForResult ='),
  // ジャック(イベント・レイドボス)の段階の表は 35-raid-jack.jsx の定義から作る(純粋な部品なので、まるごと持ち込む)
  fs.readFileSync(path.join(root, 'monster-hero/src/parts/35-raid-jack.jsx'), 'utf8'),
  // タクティクスバトルの敵の技の表。倍率と行動表を実データから作るので、その材料も持ち込む
  // (持ち込まないと helpDataRows が空の表を返し、「本文が最後まで描けない」で落ちる)
  grab(source, 'const TACTICS_SWEEP_MULT', 'const TACTICS_ENEMY_ACTION_IDS'),
  // タクティクスのEXスキルの表(2026-09-23)。定義と、定義をそろえる関数を持ち込む
  grab(source, 'const tacticsSafeInt', 'const tacticsClamp'),
  // タクティクスの狙われやすさ(🔥)の表(2026-10-22)。ヘイトの定義・タイプの表・狙いの重みの倍率を持ち込む
  grab(source, 'const tacticsClamp', '// モンスター1体から、ラン中の現在値を作る。'),
  grab(source, 'const TACTICS_TARGET_LOW_HP_BIAS', '// hate … ヘイト(試作)の配列。'),
  grab(source, '// ===== ヘイト(確認待ちの試作', '// ===== ヘイトの数字ここまで'),
  grab(source, '// ==== タクティクス専用 EXスキル(STEP1: 共通基盤) ====', '// ==== タクティクス専用 EXスキルここまで ===='),
  // MFバトルカードのカードポイント・パックの表(2026-10-26)。強さごとの数・マルチの数・弾の表を持ち込む
  // (カードのデータ本体 CARD_BATTLE_DATA は持ち込まない。種族名は表の id で並ぶ)
  grab(cardCore, 'const CARD_AI_LEVELS = Object.freeze({', '// くせの重み'),
  (cardCore.match(/^const CARD_LEVEL_ORDER = .*$/m) || [''])[0],
  (cardCore.match(/^const CARD_LOSE_SHARE = .*$/m) || [''])[0],
  (cardCore.match(/^const cardLosePoint = .*$/m) || [''])[0],
  (cardCore.match(/^const cardLoseLoops = .*$/m) || [''])[0],
  (cardCore.match(/^const CARD_PVP_REWARD = .*$/m) || [''])[0],
  grab(cardPack, 'const CARD_PACKS = Object.freeze([', '// 全モンスター(any)'),
  // クリスマスイベントのボーナスの表(2026-12-19)。期間(35-raid-xmas)・バトルの倍・カードの倍と、行を作る関数を持ち込む
  // (ビートの5倍は上の rhythmEventData の RHYTHM_EVENT_POINT_CAMPAIGNS から出る)
  // お正月のおみくじの運勢の表(2026-12-28)
  grab(source, 'const NEWYEAR_FORTUNES = Object.freeze([', 'const NEWYEAR_FORTUNE_DEFAULT'),
  grab(source, 'const RAID_XMAS_EVENT = Object.freeze({', 'const RAID_XMAS_STORAGE_KEY'),
  (source.match(/^const XMAS_BATTLE_BONUS_RATE = .*$/m) || [''])[0],
  grab(source, 'const CARD_EVENT_BONUS = Object.freeze({', '// デバッグで期間の前に見るための印'),
  grab(source, '// ===== クリスマスイベントの期間中のボーナスの表', '// ===== クリスマスイベントのボーナスの表ここまで ====='),
  // 曲一覧が使う曲名の組み立て。helpDataRows より前にあるので、別に持ち込む
  grab(source, 'const rhythmSongFullName =', 'const helpDataRows = (id)'),
  grab(source, 'const helpDataRows = (id)', '// ===== 助手(ナビゲーター) ここから ====='),
  // 助手(吹き出し・顔・詳細モーダル)も本番の実装をそのまま持ち込む
  "const { useState, useEffect, useRef, useContext } = React;\nconst MUA_FACE_ICON = 'data:image/png;base64,TEST';\n"
  + "const ChevronRight = ({size}) => React.createElement('i', { 'data-size': size });\nconst X = ChevronRight;",
  // 新しい見た目(印が入)では、注と文を文ごとに分けて出す(2026-12-23)。本物の部品を持ち込み、印は検査の中で入れ替えて両方を描く
  'let refreshOnForCheck = false;\nconst homeRefreshOn = () => refreshOnForCheck;\nconst setRefreshOnForCheck = (on) => { refreshOnForCheck = on; };',
  grab(refreshWin, 'const refreshSentences = (text)', 'const REFRESH_RULE_MARK ='),
  assistantsData,
  grab(source, '// ===== 助手(ナビゲーター) ここから =====', '// ===== 助手(ナビゲーター) ここまで ====='),
].join('\n');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// --- ヘルプのJSXを切り出す ---
const START = '      {showHelp&&(()=>{';
const END = '      })()}';
const from = source.indexOf(START);
const to = source.indexOf(END, from);
if (from < 0 || to < 0) {
  console.log('NG: ヘルプのJSXを切り出せませんでした');
  process.exit(1);
}
const helpJsx = source.slice(from, to + END.length);

// 画面のアイコンは中身を見ないので、同じ形の差し替えで足りる
const stubIcon = ({ size }) => React.createElement('i', { 'data-size': size });
const transformed = babel.transformSync(
  `${helpData}\n${dataTablePrelude}\n` +
  // 助手の顔の置き方の表(15-face-fit.jsx)。AssistantFace が枠の大きさの判定に使う
  grab(source, 'const FACE_FIT_FACES = {', '// ① の CSS。') +
  // 本体側の「読み込めなかったときの守り」も同じ形で用意する
  // 公開前の項目を隠す絞り込みも本体と同じものを使う(このcheckでは全部を公開扱いにして中身まで描く)
  'const releasedForPlayers = () => true;\n' +
  grab(source, 'const releasedHelpTopic = (topic) =>', 'const HELP_GUIDE_INTRO =') +
  "const HELP_GUIDE_INTRO = (typeof HELP_INTRO !== 'undefined' && HELP_INTRO) || '';\n" +
  'const helpCategoryById = (id) => HELP_GUIDE.find(c => c.id === id) || null;\n' +
  'const helpTopicById = (categoryId, topicId) => ((helpCategoryById(categoryId) || {}).topics || []).find(t => t.id === topicId) || null;\n' +
  // ヘルプの🆕(2026-10-18)。判定は本体と同じもの(保存の読み書きは上の実データ表の塊に入っている)
  grab(source, 'const HELP_NEW_DAYS = ', 'const DIFFICULTY_SETTINGS = {') +
  'const HelpScreen = ({ showHelp, helpCatId, helpTopicId, helpAssistantOpen, helpShort = false, setShowHelp, setHelpCatId, setHelpTopicId, setHelpAssistantOpen,\n' +
  '  ArrowLeft, ChevronRight, getDebugEnemyOptions, difficulty, setDebugEnemyKey, debugBattleRef, setDebugBattle, setDebugOutcome, setGameState, openDebugSettings, requestDebugSettings,\n' +
  // ヘルプの見出しに出す助手。本体では「いま選んでいる助手」がそのまま入る
  '  activeAssistant }) => (<>\n' +
  helpJsx + '\n</>);\nmodule.exports = { HelpScreen, HELP_GUIDE, dataRows: helpDataRows, helpTopicById, AssistantBubble, AssistantFace, setRefreshOnForCheck };',
  { presets: [[PRESET_REACT, { runtime: 'classic' }]], filename: 'help-render-check.jsx' }
);

const moduleScope = { exports: {} };
// 助手の説明の窓は、本物の部品(42-refresh-windows.jsx)で描く。顔は本体の AssistantFace を使う(2026-12-26 r1226-088)
const { AssistantGuideSheet } = require('./ui/guide-sheet-for-check').guideSheets(React, { AssistantFace: (props) => React.createElement(moduleScope.exports.AssistantFace, props) });
new Function('module', 'exports', 'React', 'AssistantGuideSheet', transformed.code)(moduleScope, moduleScope.exports, React, AssistantGuideSheet);
const { HelpScreen, HELP_GUIDE, dataRows, helpTopicById } = moduleScope.exports;
// 助手の顔は data/assistants.js の一覧から先頭(既定の助手)を使う
const defaultAssistant = (typeof ASSISTANTS_FOR_HELP !== 'undefined' && ASSISTANTS_FOR_HELP[0]) || { id:'mua', name:'みゅあ', accent:'#f472b6', emoji:'💖', imageDir:'images/assistant', imagePrefix:'myua' };

const noop = () => {};
const render = (state) => ReactDOMServer.renderToStaticMarkup(React.createElement(HelpScreen, {
  showHelp: true, helpCatId: null, helpTopicId: null, helpAssistantOpen: true,
  setShowHelp: noop, setHelpCatId: noop, setHelpTopicId: noop, setHelpAssistantOpen: noop,
  ArrowLeft: stubIcon, ChevronRight: stubIcon,
  getDebugEnemyOptions: () => [], difficulty: 'Normal',
  setDebugEnemyKey: noop, debugBattleRef: { current:false }, setDebugBattle: noop, setDebugOutcome: noop, setGameState: noop, openDebugSettings: noop, requestDebugSettings: noop,
  activeAssistant: (typeof moduleScope.exports.assistantById === 'function' ? moduleScope.exports.assistantById() : null) || defaultAssistant,
  ...state,
}));
// 描いた文字の「'」「"」「<」「>」「&」は HTML では記号の書き方に変わるので、画面に見える字へ戻してから比べる(2026-12-26 曲名 HEROES' HORIZON)
const text = (html) => html.replace(/<[^>]*>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// --- ① カテゴリ一覧 ---
const hub = render({});
check('カテゴリ一覧が描ける', hub.length > 0);
// 絵の札は題を「名前」と「（補足）」の2行に分けて出す(束2・r1206-004)。かっこを除いた字が続けて出ていればよい
const noParen = (x) => String(x).replace(/[（）()]/g, '');
check('カテゴリ一覧に全カテゴリが出る', HELP_GUIDE.every(c => text(hub).includes(c.title) || noParen(text(hub)).includes(noParen(c.title))), `${HELP_GUIDE.length}件`);
// 助手のセリフは毎回ランダムなので、helpTopの候補のどれかが出ていればよい
const HELP_TOP_LINES = (() => {
  const c = {}; require('vm').createContext(c);
  // セリフの {name} は呼び方に置き換わってから表示されるので、同じ形にしてから比べる
  require('vm').runInContext(assistantsData + ";globalThis.__t=ASSISTANT_SCENES.helpTop.lines.map(l=>assistantSpeak(l.t,'',1));", c);
  return c.__t;
})();
check('カテゴリ一覧に導入文と助手のひとことが出る',
  text(hub).includes('まずはここをチェック') && HELP_TOP_LINES.some(t => text(hub).includes(t)));
check('カテゴリの色がそのまま使われる', HELP_GUIDE.every(c => hub.includes(c.color)));

// --- ② 項目一覧 ---
for (const cat of HELP_GUIDE) {
  const list = render({ helpCatId: cat.id });
  const t = text(list);
  check(`「${cat.title}」の項目一覧が描ける`, cat.topics.every(x => t.includes(x.title)) && t.includes(cat.assistant), `${cat.topics.length}項目`);
  // group(小見出し)を付けたカテゴリは、切り替わり目に見出しが出る。
  // モンヒロビートのように項目が20を超えるカテゴリで、一覧のまま見渡せるようにするためのもの
  const groups = [...new Set(cat.topics.map(x => x.group).filter(Boolean))];
  if (groups.length) {
    const shown = (list.match(/data-help-topic-group[^>]*>([^<]*)</g) || []).map(m => m.replace(/.*>/, '').replace(/<$/, ''));
    check(`「${cat.title}」の項目一覧に小見出しが出る`,
      groups.every(g => shown.includes(g)) && shown.length === groups.length,
      `${shown.join(' / ') || '出ていない'}（データ側 ${groups.length}グループ）`);
  }
}

// --- ③ 本文(全項目) ---
let bodyNg = [];
const playerFlagLeak = [];
for (const cat of HELP_GUIDE) {
  for (const topic of cat.topics) {
    const body = text(render({ helpCatId: cat.id, helpTopicId: topic.id }));
    const missing = topic.blocks.some(b => {
      // その端末で条件を満たした人だけの本文(playerFlag・2026-11-05 レジェンドブリーダー優待パス)は、満たしていない検査の端末では出ないのが正しい
      if (b.playerFlag) { if (body.includes(b.text)) playerFlagLeak.push(`${cat.id}/${topic.id}`); return false; }
      if (b.t === 'kv') return b.rows.some(r => !body.includes(r[0]) || !body.includes(r[1]));
      if (b.t === 'list' || b.t === 'steps') return b.items.some(x => !body.includes(x));
      if (b.t === 'note') return (b.title && !body.includes(b.title)) || !body.includes(b.text);
      // 絵(2026-11-12)。見出しが出ていればよい(絵の中身は文字で見られない)
      if (b.t === 'image') return !!b.title && !body.includes(b.title);
      // 実データから作る表は、行が1つ残らず出ているかを見る
      if (b.t === 'data') {
        const rows = dataRows(b.id);
        return rows.length === 0 || rows.some(r => !body.includes(r[0]) || !body.includes(r[1]));
      }
      return !body.includes(b.text);
    });
    if (missing || !body.includes(topic.assistant)) bodyNg.push(`${cat.id}/${topic.id}`);
  }
}
const topicCount = HELP_GUIDE.reduce((s, c) => s + c.topics.length, 0);
check('全項目の本文が最後まで描ける', bodyNg.length === 0, bodyNg.length ? bodyNg.join(', ') : `${topicCount}項目`);
check('受け取った人だけの本文(playerFlag)は、条件を満たしていない端末に出ない', playerFlagLeak.length === 0, playerFlagLeak.join(', ') || '出ていない');

// 新しい見た目(公開の印が入)でも、文ごとに分けた注と文が1字も欠けずに出る。長い注の「続き」の印と、文の間の空白だけは除いて比べる
const flat = (x) => String(x).replace(/\s/g, '');
const refreshNg = [];
let refreshSeen = 0;
moduleScope.exports.setRefreshOnForCheck(true);
for (const cat of HELP_GUIDE) for (const topic of cat.topics) {
  const html = render({ helpCatId: cat.id, helpTopicId: topic.id }), body = flat(text(html.replace(/<i>続き<\/i>/g, '')));
  if (/mhrc-(?:one|sents|note)/.test(html)) refreshSeen++;
  if (topic.blocks.some((b) => !b.playerFlag && (b.t === 'note' || !['kv', 'list', 'steps', 'image', 'data', 'video'].includes(b.t)) && typeof b.text === 'string' && !body.includes(flat(b.text)))) refreshNg.push(`${cat.id}/${topic.id}`);
}
moduleScope.exports.setRefreshOnForCheck(false);
check('新しい見た目でも、注と文が1字も欠けずに出る', refreshNg.length === 0 && refreshSeen > 0, refreshNg.join(', ') || `${refreshSeen}項目`);

// 以前「難易度が3つしか載っていない」状態だったので、実データの全件が描かれることを名指しで見る
const diffBody = text(render({ helpCatId: 'basics', helpTopicId: 'difficulty' }));
check('難易度は実データの全段階が本文に出る', dataRows('difficulties').every(r => diffBody.includes(r[0]) && diffBody.includes(r[1])), `${dataRows('difficulties').length}段階`);

// --- 助手(ナビゲーター) ---
const withBubble = render({ helpCatId: 'battle', helpTopicId: 'distance' });
check('助手の名前が吹き出しに出る', text(withBubble).includes('みゅあ'));
check('助手のセリフが出る', text(withBubble).includes(helpTopicById('battle','distance').assistant));
// 表情ごとの顔アイコン(images/assistant/face/myua_<表情>.webp)が使われる
check('助手の画像が表情つきで出る', /images\/assistant\/face\/myua_[a-z]+\.webp/.test(withBubble), (withBubble.match(/images\/assistant\/face\/myua_[a-z]+\.webp/)||['見つからず'])[0]);
// 押せることは「タップで詳しく」の字でなく、押せる札の形(角の印・下の影)で分からせる(r1205-045)
check('吹き出しは詳細を開けることが分かる', withBubble.includes('data-bubble-tap') && withBubble.includes('mhg-tap') && !text(withBubble).includes('タップで詳しく') && withBubble.includes('aria-label="みゅあの説明を開く"'));
const hubBubble = text(render({}));
check('カテゴリ一覧では場面(helpTop)のセリフを話す', HELP_TOP_LINES.some(t => hubBubble.includes(t)));
const catBubble = text(render({ helpCatId: 'battle' }));
check('カテゴリでは中身の案内を詳細に出せる', render({ helpCatId: 'battle' }).includes('data-bubble-tap'));

// タップで開く詳細。defaultOpen で開いた状態を作って中身を確かめる
const openedTopic = text(ReactDOMServer.renderToStaticMarkup(React.createElement(moduleScope.exports.AssistantBubble, { helpRef:'battle/distance', line:'テスト', defaultOpen:true })));
const distance = helpTopicById('battle','distance');
check('吹き出しをタップするとヘルプ本文が詳細として開く',
  distance.blocks.every(b => b.t !== 'p' || openedTopic.includes(b.text)) && openedTopic.includes('閉じる'));
const openedDetail = text(ReactDOMServer.renderToStaticMarkup(React.createElement(moduleScope.exports.AssistantBubble, { line:'テスト', detail:['詳しい説明1','詳しい説明2'], defaultOpen:true })));
check('自前の文章も詳細として開ける', openedDetail.includes('詳しい説明1') && openedDetail.includes('詳しい説明2'));
const openedScene = text(ReactDOMServer.renderToStaticMarkup(React.createElement(moduleScope.exports.AssistantBubble, { scene:'helpTop', defaultOpen:true })));
check('場面キーだけで吹き出しと詳細が出せる', openedScene.includes('みゅあ') && openedScene.includes('3段階'));
const noDetail = ReactDOMServer.renderToStaticMarkup(React.createElement(moduleScope.exports.AssistantBubble, { line:'ひとことだけ' }));
// 顔は常にタップできる(次のセリフへ送るため)ので、見るのは吹き出し側だけ
check('詳細が無いときは吹き出しをタップできる見た目にしない',
  !noDetail.includes('data-bubble-tap') && !noDetail.includes('mhg-tap') && !noDetail.includes('の説明を開く'));
check('顔はいつでもタップして話しかけられる', noDetail.includes('に話しかける'));

// --- 助手の開閉と、最後の項目 ---
const closed = text(render({ helpCatId: 'battle', helpAssistantOpen: false }));
// 開いているのは battle なので、比べる相手も battle から引く。
// 以前は HELP_GUIDE[1] と書いていて「2番目のカテゴリ = battle」が前提になっていたため、
// カテゴリを1つ足しただけで別のカテゴリと比べてしまっていた(2026-09-06)
const battleCat = HELP_GUIDE.find(c => c.id === 'battle');
check('助手を閉じるとひとことが消える', !closed.includes(battleCat.assistant) && closed.includes(battleCat.topics[0].title));
const lastCat = HELP_GUIDE[0];
const lastTopic = lastCat.topics[lastCat.topics.length - 1];
check('最後の項目では「次:」を出さない', !text(render({ helpCatId: lastCat.id, helpTopicId: lastTopic.id })).includes('次: '));
check('途中の項目では次の項目名を出す', text(render({ helpCatId: lastCat.id, helpTopicId: lastCat.topics[0].id })).includes(`次: ${lastCat.topics[1].title}`));

// --- 読み込めなかったときも落ちない ---
const emptyTransformed = babel.transformSync(
  `${dataTablePrelude}\n` +
  grab(source, 'const FACE_FIT_FACES = {', '// ① の CSS。') +
  'const HELP_GUIDE = [];\nconst HELP_GUIDE_INTRO = "";\n' +
  'const helpCategoryById = () => null;\nconst helpTopicById = () => null;\n' +
  'const HelpScreen = ({ showHelp, helpCatId, helpTopicId, helpAssistantOpen, helpShort = false, setShowHelp, setHelpCatId, setHelpTopicId, setHelpAssistantOpen,\n' +
  '  ArrowLeft, ChevronRight, getDebugEnemyOptions, difficulty, setDebugEnemyKey, debugBattleRef, setDebugBattle, setDebugOutcome, setGameState, openDebugSettings, requestDebugSettings,\n' +
  // ヘルプの見出しに出す助手。本体では「いま選んでいる助手」がそのまま入る
  '  activeAssistant }) => (<>\n' +
  helpJsx + '\n</>);\nmodule.exports = { HelpScreen };',
  { presets: [[PRESET_REACT, { runtime: 'classic' }]], filename: 'help-empty-check.jsx' }
);
const emptyScope = { exports: {} };
new Function('module', 'exports', 'React', emptyTransformed.code)(emptyScope, emptyScope.exports, React);
const emptyHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(emptyScope.exports.HelpScreen, {
  showHelp: true, helpCatId: null, helpTopicId: null, helpAssistantOpen: true,
  setShowHelp: noop, setHelpCatId: noop, setHelpTopicId: noop, setHelpAssistantOpen: noop,
  ArrowLeft: stubIcon, ChevronRight: stubIcon,
  getDebugEnemyOptions: () => [], difficulty: 'Normal',
  setDebugEnemyKey: noop, debugBattleRef: { current:false }, setDebugBattle: noop, setDebugOutcome: noop, setGameState: noop, openDebugSettings: noop, requestDebugSettings: noop,
  activeAssistant: (typeof moduleScope.exports.assistantById === 'function' ? moduleScope.exports.assistantById() : null) || defaultAssistant,
}));
check('ヘルプの中身が読めなくても落ちず、案内を出す', text(emptyHtml).includes('ヘルプの内容を読み込めませんでした'));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
