// ヘルプ(攻略情報局)を検証する。
//
//   ① data/help.js のデータが壊れていない(id重複なし・必須項目あり・本文が空でない)
//   ② 将来の「助手」がそのまま使えるよう、全トピックに助手のひとこととプレーンテキストがある
//   ③ 画面がカテゴリ一覧 → 項目一覧 → 本文 の3階層で組まれ、データから描画している
//   ④ ヘルプに書いた数値が、実際のゲームの計算と食い違っていない
//   ⑤ data/help.js が読めなかったときもヘルプを開くだけで落ちない
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const helpSrc = fs.readFileSync(path.join(root, 'monster-hero/data/help.js'), 'utf8');
const breeder = fs.readFileSync(path.join(root, 'monster-hero/data/breeder.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'monster-hero/index.html'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const has = (needle) => source.includes(needle);
const grab = (text, a, b) => text.slice(text.indexOf(a), text.indexOf(b));

// --- ① データを実際に読み込む ---
const helpCtx = {};
vm.createContext(helpCtx);
vm.runInContext(`${helpSrc}\nglobalThis.__h={HELP_CATEGORIES,HELP_INTRO,helpPlainText,helpBlockPlainText,helpFindCategory,helpFindTopic};`, helpCtx);
const h = helpCtx.__h;
const categories = h.HELP_CATEGORIES;
const topics = categories.flatMap(c => c.topics.map(t => ({ ...t, catId: c.id })));

// キャッシュキー付きで読み込んでいること。読み込み完了をローディングのゲージへ伝える
// onload などの属性が付くことがあるので、タグの中身までは決め打ちしない
// 起動で読むのは一覧(help-list.js)、頁の本文(help-body.js)は開いた時に読む(2026-12-24 r1223-389・tools/split-late-text.js)。
// 本文の版も中身の指紋で、一覧の側に書いてある。中身が元の help.js と同じかは late-text-check.js が見る
check('index.htmlがヘルプの一覧を読み込んでいる', /<script src="data\/help-list\.js\?v=[0-9a-f]{12}"[^>]*><\/script>/.test(indexHtml));
check('ヘルプの本文の版が、中身と合っている', (() => {
  const v = (fs.readFileSync(path.join(root, 'monster-hero/data/help-list.js'), 'utf8').match(/HELP_BODY_FILE = 'data\/help-body\.js\?v=([0-9a-f]{12})'/) || [])[1];
  return !!v && v === require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root, 'monster-hero/data/help-body.js'))).digest('hex').slice(0, 12);
})());
check('カテゴリが複数ある', categories.length >= 4, `${categories.length}カテゴリ / ${topics.length}項目`);
check('カテゴリのidが重複していない', new Set(categories.map(c => c.id)).size === categories.length);
check('カテゴリに必要な項目がそろっている',
  categories.every(c => c.id && c.emoji && c.title && c.summary && c.assistant && /^#[0-9a-f]{6}$/i.test(c.color) && Array.isArray(c.topics) && c.topics.length > 0));
check('項目のidがカテゴリ内で重複していない', categories.every(c => new Set(c.topics.map(t => t.id)).size === c.topics.length));
check('項目に必要な項目がそろっている', topics.every(t => t.id && t.emoji && t.title && Array.isArray(t.blocks) && t.blocks.length > 0));

// video は動画(2026-10-13・HELL のプレイ映像)。名前は data/rhythm-mode.js の RHYTHM_HELL_GUIDE_VIDEOS にあるもの
// image は絵(2026-11-11・ホーム画面に追加の手順 #5491。21-assistant.jsx の renderHelpBlocks が出す)
const BLOCK_TYPES = ['p', 'note', 'list', 'steps', 'kv', 'data', 'video', 'image'];
const blocks = topics.flatMap(t => t.blocks);
check('ブロックの種類が想定内', blocks.every(b => BLOCK_TYPES.includes(b.t)), [...new Set(blocks.map(b => b.t))].join('/'));
// ノーツの見本の絵の種類(data/rhythm-mode.js の RHYTHM_NOTE_SWATCH_KINDS の id)
const NOTE_SWATCH_KINDS = (() => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'monster-hero/data/rhythm-mode.js'), 'utf8');
  const i = src.indexOf('const RHYTHM_NOTE_SWATCH_KINDS=');
  return i < 0 ? [] : [...src.slice(i, src.indexOf(']);', i)).matchAll(/\{id:'([A-Z_]+)'/g)].map(m => m[1]);
})();
check('本文のブロックが空でない', blocks.every(b => {
  // 3つ目は、その行のノーツの見本の絵(2026-10-21)。{notes:[…]} だけ・種類は RHYTHM_NOTE_SWATCH_KINDS にあるものだけ
  if (b.t === 'kv') return b.rows.length > 0 && b.rows.every(r => r[0] && r[1] && (r.length === 2
    || (r.length === 3 && r[2] && Object.keys(r[2]).join() === 'notes' && Array.isArray(r[2].notes) && r[2].notes.length > 0 && r[2].notes.every(k => NOTE_SWATCH_KINDS.includes(k)))));
  if (b.t === 'list' || b.t === 'steps') return b.items.length > 0 && b.items.every(Boolean);
  if (b.t === 'data') return !!b.id;
  if (b.t === 'image') return !!b.src && !!b.alt; // 絵の場所と、読み上げ用の説明  // 中身は helpDataRows() が作る(tools/help-coverage-check.js で件数を照合)
  return !!b.text;
}));

// --- ② 助手が使える形になっているか ---
check('全カテゴリ・全項目に助手のひとことがある', categories.every(c => c.assistant) && topics.every(t => t.assistant));
check('カテゴリ一覧に導入文がある', !!h.HELP_INTRO);
check('どの項目もプレーンテキストを取り出せる', topics.every(t => h.helpPlainText(t).length > 20));
check('表・箇条書きもプレーンテキストになる',
  h.helpBlockPlainText({ t:'kv', rows:[['A','B']] }) === 'A: B'
    && h.helpBlockPlainText({ t:'list', items:['x','y'] }) === 'x\ny'
    && h.helpBlockPlainText({ t:'note', title:'T', text:'X' }) === 'T: X'
    && h.helpBlockPlainText({ t:'p', text:'X' }) === 'X');
check('idから引ける', h.helpFindCategory('battle')?.id === 'battle' && h.helpFindTopic('battle', 'distance')?.id === 'distance');
check('存在しないidではnullを返す', h.helpFindCategory('nope') === null && h.helpFindTopic('battle', 'nope') === null);

// --- ③ 画面 ---
check('ヘルプはカテゴリ→項目→本文の3階層', has('const [helpCatId, setHelpCatId] = useState(null);') && has('const [helpTopicId, setHelpTopicId] = useState(null);'));
check('ヘルプを開くと必ずカテゴリ一覧から始まる',
  has('const openHelp = () => { setHelpCatId(null); setHelpTopicId(null); setShowHelp(true); };')
    && !/onClick=\{\(\)=>setShowHelp\(true\)\}/.test(source));
check('戻るは1階層ずつ戻る', has('const goBack = () => { if(topic) setHelpTopicId(null); else if(cat) setHelpCatId(null); else setShowHelp(false); };'));
check('カテゴリの色をそのまま使う(Tailwindの動的クラスに頼らない)', has("style={{'--tap-mark':c.color"));
check('画面はデータから作る(本文をJSXに直書きしていない)', has('const withArt=HELP_GUIDE.filter(') && has('const rows=HELP_GUIDE.filter(') && has('{cat.topics.map((t,i)=>(') && has('(blocks || []).map((b, i) => {'));
check('ブロックの種類ごとに描き分ける', ['b.t===\'note\'', 'b.t===\'list\'', 'b.t===\'steps\'', 'b.t===\'kv\'', 'b.t===\'data\'', 'b.t===\'video\''].every(has));
{
  const rm = fs.readFileSync(path.join(__dirname, '..', 'monster-hero', 'data', 'rhythm-mode.js'), 'utf8');
  const m = rm.match(/const RHYTHM_HELL_GUIDE_VIDEOS=Object\.freeze\(\{([\s\S]*?)\n\}\);/);
  const names = m ? [...m[1].matchAll(/^\s*([a-z_]+):Object\.freeze/gm)].map((x) => x[1]) : [];
  const bad = blocks.filter((b) => b.t === 'video' && !names.includes(b.video)).map((b) => String(b.video));
  check('動画のブロックの名前が RHYTHM_HELL_GUIDE_VIDEOS にある', bad.length === 0, bad.join(' / '));
}
check('助手ボタンと吹き出しがある', has('data-help-bubble-toggle') && has('<AssistantBubble key={`${helpCatId||\'\'}/${helpTopicId||\'\'}`}'));
check('助手は開いている階層に応じて話す', has("const assistantLine = topic ? topic.assistant : cat ? cat.assistant : null;") && has("const assistantScene = (!cat && !topic) ? 'helpTop' : null;"));
check('項目を開いているときは本文を詳細として渡す', has('const assistantHelpRef = topic ? `${cat.id}/${topic.id}` : null;'));
check('本文の描き方は助手の詳細と共通', has('{renderHelpBlocks(topic.blocks, cat.color)}') && has('const renderHelpBlocks = (blocks, accent)'));
check('本文から次の項目へ進める', has('const nextTopic = topicIndex>=0 ? cat.topics[topicIndex+1] : null;') && has('次: {nextTopic.title}'));
check('ヘルプは縦スクロールできる', has('<div className="flex-1 min-h-0 overflow-y-auto mh-scroll p-4 bg-black"'));
check('古いタブ形式のヘルプが残っていない', !source.includes('helpTab') && !source.includes('Help Guide'));

// --- ④ 本文の数値が実際の計算と合っているか ---
const calcCtx = {};
vm.createContext(calcCtx);
vm.runInContext([
  grab(source, 'const WAVE_XP_TABLE =', 'const xpForLevel ='),
  grab(source, 'const DIFFICULTY_SETTINGS = {', 'const normalizeBattleDifficulty'),
  grab(source, 'const FUSION_INHERIT_COST', 'const masuFusionCost'),
  'globalThis.__c={goldForWavesCleared,DIFFICULTY_SETTINGS,FUSION_INHERIT_COST,REGENERATION_COST,REBIRTH_COST_PER_LEVEL};',
].join('\n'), calcCtx);
const c = calcCtx.__c;
const textOf = (catId, topicId) => h.helpPlainText(h.helpFindTopic(catId, topicId));

// 合体・転生の消費ダイヤは、単価を変えてもヘルプが古くならないよう実データの表から出す。
// (以前は本文へ手で書いていて、画面側の説明と食い違ったことがある)
const usesDataTable = (catId, topicId, id) =>
  (h.helpFindTopic(catId, topicId)?.blocks || []).some(b => b.t === 'data' && b.id === id);
check('合体の消費ダイヤは実データの表から出す', usesDataTable('masu', 'fusion', 'masuCosts'));
check('転生の消費ダイヤは実データの表から出す', usesDataTable('masu', 'rebirth', 'masuCosts'));
check('消費ダイヤを本文へ手で書いていない',
  !/[×x]\s*\d+\s*ダイヤ/.test(textOf('masu', 'fusion') + textOf('masu', 'rebirth')));
check('1WAVEあたりのダイヤの説明が実際の合計と合う',
  textOf('home', 'currency').includes('Normal基準100ダイヤ/WAVE') && c.goldForWavesCleared(10, 1.0) === 1000);
check('ダイヤの基準額は毎回の固定額ではなく、全10WAVEの平均と案内する',
  textOf('home', 'currency').includes('全10WAVEの平均はNormal基準100ダイヤ/WAVE')
  && c.goldForWavesCleared(1, 1.0) < c.goldForWavesCleared(10, 1.0) / 10);
const extremeText = textOf('basics', 'extreme-challenge');
check('INFINITYとRAGNAROKの先にも難易度があることと矛盾しない',
  /INFINITY/.test(extremeText) && /RAGNAROK/.test(extremeText)
  && !/(?:INFINITY|RAGNAROK)は[^。]*最終難易度/.test(extremeText));
check('絆レベルの上限の説明が実際の初期上限と一致',
  textOf('masu', 'masumon').includes(`Lv.${source.match(/const INITIAL_MASU_LEVEL_CAP = (\d+);/)[1]}`));
check('転生の上限アップ量が実際の値と一致',
  textOf('masu', 'rebirth').includes(`上限が+${source.match(/const BREAKTHROUGH_LEVEL_CAP_GAIN = (\d+);/)[1]}`));
check('固有技の最大レベルが実際の値と一致',
  textOf('masu', 'rebirth').includes(`上限はLv.${source.match(/const MAX_UNIQUE_SKILL_LEVEL = (\d+);/)[1]}`));
check('絆経験値の配分(勇者=満額/供モン1/2/控え1/4)を説明している',
  textOf('masu', 'masumon').includes('半分') && textOf('masu', 'masumon').includes('4分の1'));
// 会心倍率はヒット列の共通の正本(buildAttackHits)が 1 か所で持つ
check('会心の説明が実際の倍率と一致', textOf('battle', 'crit').includes('1.5倍') && source.includes('const critMult = 1.5 + critDmgBonus;'));
check('固有技の会心率の説明が実際の式と一致',
  textOf('battle', 'crit').includes('10% ＋ 固有技レベル×5%') && source.includes('crit: 0.10 + 0.05 * lvl,'));
check('放牧の上限が実際の値と一致',
  textOf('home', 'pasture').includes('最大5体') && source.includes('draftHomePastureIds.length>=5;'));
// 一覧になるものは手書きせず t:'data' を使う(一部しか載らない状態を防ぐ)
const dataIdsIn = (catId, topicId) => (h.helpFindTopic(catId, topicId)?.blocks || []).filter(b => b.t === 'data').map(b => b.id);
check('難易度は実データの表を使う', dataIdsIn('basics', 'difficulty').includes('difficulties'));
check('スキップチケットは実データの表を使う', dataIdsIn('items', 'skip-ticket').includes('skipTickets'));
check('ブリーダーの教えは実データの表を使う', dataIdsIn('growth', 'teaching').includes('teachings'));
check('ログインボーナスとミッションは実データの表を使う',
  dataIdsIn('items', 'login-bonus').includes('loginBonus')
    && dataIdsIn('items', 'missions').includes('missionsDaily')
    && dataIdsIn('items', 'missions').includes('missionsWeekly')
    && dataIdsIn('items', 'missions').includes('missionsMonthly'));

// --- ⑤ 読み込めなかったときの守り ---
check('data/help.jsが読めなくてもヘルプで落ちない',
  has("((typeof HELP_CATEGORIES !== 'undefined' && Array.isArray(HELP_CATEGORIES)) ? HELP_CATEGORIES : [])")
    && has('{HELP_GUIDE.length===0&&<div'));
// 公開前の機能を説明する項目は、公開フラグが立つまで一覧に出さない
check('releaseFlagの付いた項目は公開まで隠す',
  has('const HELP_GUIDE = ') && has('.filter(releasedForPlayers)')
    && has('category.topics.filter(releasedForPlayers)'));

// --- ⑥ モンサクの助手の「特別な力の使い方」の絵(r1206-027): 絵があり、撮ったあとに写る部品が変わったら知らせる ---
//   絵そのものを今の画面と見比べるのは node tools/success/monsuc-aid-guide-shoot.js --check(ブラウザで撮るので、ここでは回さない)
{
  const manPath = path.join(root, 'tools/success/monsuc-aid-guide-shots.json');
  const man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : null;
  const startSrc = fs.readFileSync(path.join(root, 'monster-hero/src/parts/56-monhero-success-start.jsx'), 'utf8');
  const names = [...new Set([...`${startSrc}\n${helpSrc}`.matchAll(/images\/guide\/monsuc-aid-(?:mua|kiki|atsu|sorashido|kyuko|erubin)-(?:use|cut)-v\d+\.jpg/g)].map((m) => m[0]))];
  const missing = names.filter((n) => !fs.existsSync(path.join(root, 'monster-hero', n)));
  check('助手の特別な力の絵が6人×2枚そろい、ファイルがある', names.length === 12 && missing.length === 0, missing.join(', ') || `${names.length}枚`);
  if (man && man.parts) {
    const crypto = require('crypto');
    const moved = Object.entries(man.parts).filter(([p, h0]) => !fs.existsSync(path.join(root, p)) || crypto.createHash('sha1').update(fs.readFileSync(path.join(root, p))).digest('hex').slice(0, 12) !== h0).map(([p]) => path.basename(p));
    if (moved.length) console.log(`知らせ: 助手の特別な力の絵を撮ったあとに ${moved.join('・')} が変わりました。画面が変わったなら node tools/success/monsuc-aid-guide-shoot.js --check で見比べ、違えば撮り直す`);
  }
}

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
