#!/usr/bin/env node
// 助手とおしゃべり(2026-10-14・社長の決定)で、中継役(supabase/functions/assistant-chat)が
// Claude へ渡す「ヘルプの中身」と「助手の人柄」を、いまの data/help.js・data/assistants.js から作る。
//   出力: monster-hero/data/assistant-chat-digest.json(公開中のサイトから中継役が読む)
// 手で書き写さないので、ヘルプやセリフを直せば次のビルドで追従する。
//
// 中身は3つ(2026-10-14 窓口の指摘「HELL を取り違えた」で作り直した):
//   index  … ヘルプ全項目の目次(カテゴリ／見出し)。中継役が毎回渡し、キャッシュする
//   basics … いちばん最初のカテゴリ(基本ルール)の本文。毎回渡し、キャッシュする
//   topics … 全項目の見出しと本文。中継役が質問の言葉で上位の数項目を選んで足す(キャッシュの区切りの後ろ)
// ★公開の印(releaseFlag / unreleasedFlag)は、ビルドの時点の RELEASE_FLAGS の値で決める
//   (src/parts/17-release-changelog-login-missions.jsx の RELEASE_FLAGS を、parts にある定数と、下の OUTSIDE_FLAGS で評価する)。
//   値が分からない印は、まだ出ていないものとしてはぶく。
// ★毎回渡す部分(目次・基本・人柄)に上限を置く(CACHED_MAX_CHARS)。超えたらビルドを止める。
//
//   node tools/build-assistant-chat-digest.js           作り直す
//   node tools/build-assistant-chat-digest.js --check   いまのデータと合っているかだけ見る
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'monster-hero', 'data');
const PARTS = path.join(ROOT, 'monster-hero', 'src', 'parts');
const OUT = path.join(DATA, 'assistant-chat-digest.json');
// 毎回渡す部分(目次・基本・人柄)の上限。日本語はおよそ1文字1トークン強
const CACHED_MAX_CHARS = 20000;
const BASICS_MAX_CHARS = 5000;
// 選んで渡す1項目の本文の上限
const TOPIC_MAX_CHARS = 1500;
// 助手ごとの口調の見本の数(2026-10-14 社長「キャラごとの喋り方の特徴がちゃんと反映されてない気がする」で 24 → 80)
const SAMPLE_LINES = 80;
// 見本から外したいゲームの説明っぽい言葉(多いほど点を下げる)。くせの強い雑談寄りのセリフを残すため
const EXPLAIN_WORDS = /難易度|編成|ボタン|画面|設定|タブ|一覧|押す|押して|選んで|選べ|できる|られる|WAVE|ポイント|ダイヤ|報酬|交換|解放|ランキング|ノーツ|判定/g;
// 検索用の言いかえ(項目id → 遊ぶ人が使いそうな呼び方)。ヘルプの見出しと、画面やプレイヤーの呼び方がずれている項目だけ。
// 答えの中身ではなく「その項目を選ぶための言葉」なので、ここに説明は書かない
const TOPIC_ALIASES = {
  'rhythm/rhythm-multi': 'マルチ マルチプレイ 協力 部屋 フリーマッチ プライベート',
  'rhythm/rhythm-singularity': 'シンギュラリティ シンギュラ',
  // 2026-10-22 社長「タンクが90のときほかの子は何%？」(ゲームの中の名前は🔥・狙われやすさ。プレイヤーは「ヘイト」とも呼ぶ)
  'basics/tactics-hate': 'ヘイト 狙われ 狙われる 狙われやすさ タゲ',
  'basics/tactics-hate-numbers': 'ヘイト 狙われ 確率 何% 何パーセント 増え方 タンク 数字 目安',
};
// 用語の小さな表(2026-10-14 窓口の指摘「みゅあが自分の愛称『モンビー』を知らないと答えた」)。
// ここに書くのは「同じものの言い方の組」と「説明を取るヘルプの項目」だけ。
//   説明 … そのヘルプ項目(無ければ全項目)で、その言葉を最初に含む1文を機械で取る
//   呼び方 … 助手ごとに、実際のセリフでどの言い方を何回使っているかを数え、いちばん多いものを書く
const TERM_GROUPS = [
  // prefer … 助手の設定にある「いまの呼び方」(ASSISTANTS の rhythmCall)。公開済みのお話は昔の呼び方のままなので、数だけで並べると古い呼び方が先に来る
  { variants: ['モンヒロビート', 'モンビー', 'モンビート'], topic: 'rhythm/rhythm-mode', prefer: 'rhythmCall' },
  { variants: ['モンヒロバトル', 'モンバト'], topic: 'basics/battle-modes' },
  { variants: ['マスモン'], topic: 'masu/masumon' },
  { variants: ['ベースモン'], topic: 'home/roster' },
  { variants: ['勇者モン'], topic: 'basics/quickstart' },
  { variants: ['供モン'], topic: 'basics/quickstart' },
  { variants: ['絆レベル', '絆Lv'], topic: 'masu/masumon' },
  { variants: ['仲良し度'], topic: 'tips/bond' },
  // 2026-11-11 「マルチのスタンプ」の項目を足したら「マルチってなに？」でそちらが先に選ばれた。マルチの説明は「みんなで対戦」の項目
  { variants: ['マルチ', 'みんなで遊ぶ', 'みんなで対戦'], topic: 'rhythm/rhythm-multi' },
  { variants: ['M/B管理'], topic: 'home/roster' },
];

// 味方モンスターの材料を、ゲームと同じデータから読む(画像の定数 → モンスター → 血統と図鑑の順に、1つの入れ物で読む)。
// タイプの表は本体の parts(32-tactics-units.jsx)にあるので、その2つの表だけを切り出して読む
const loadMonsters = () => {
  const ctx = vm.createContext({ console, Math, Date, JSON, Object, Array, String, Number });
  for (const f of ['images/images-ally.js', 'ally-monsters.js', 'lineages.js']) vm.runInContext(fs.readFileSync(path.join(DATA, f), 'utf8'), ctx, { filename: f });
  const tactics = fs.readFileSync(path.join(PARTS, '32-tactics-units.jsx'), 'utf8');
  const tableOf = (name) => { const i = tactics.indexOf(`const ${name} = {`); return i < 0 ? '{}' : tactics.slice(i + `const ${name} = `.length, tactics.indexOf('\n};', i) + 2); };
  const out = vm.runInContext(`({ mons: ALL_PLAYER_MONSTERS, map: MONSTER_LINEAGE_MAP, lineages: MONSTER_LINEAGES, cats: MONSTER_CATEGORIES, dex: MONSTER_DEX_DESCRIPTIONS,
    types: ${tableOf('MONSTER_TYPES')}, typeOf: ${tableOf('MONSTER_TYPE_OF')} })`, ctx);
  return Object.values(out.mons || {}).filter(m => m && !m.debugOnly && m.name).map(m => {
    const e = out.map[m.id] || {};
    const main = out.lineages[e.main], sub = out.lineages[e.sub != null ? e.sub : e.main];
    const category = !main || !sub ? '' : (main.rare || sub.rare) ? out.cats.rare.name : main.id === sub.id ? out.cats.pure.name : out.cats.derived.name;
    const t = out.typeOf[m.id], tm = t && out.types[t.main], ts = t && t.sub && t.sub !== t.main && out.types[t.sub];
    return { id: m.id, name: clean(m.name), lineage: main && sub ? `${main.name}×${sub.name}` : '(図鑑に書いていない)', category,
      type: tm ? `${tm.label}${ts ? `(サブは${ts.label})` : ''}` : '', unique: clean(m.unique && m.unique.name), dex: clean(out.dex[m.id] || '') };
  });
};

// ノーツの見た目の表を写すヘルプの項目(カテゴリid/項目id)。表(kv)の行をそのまま毎回渡す部分へ入れる
const LOOK_TOPICS = ['rhythm/rhythm-note-types', 'rhythm/rhythm-hell'];

const loadScript = (file, names) => {
  const src = fs.readFileSync(path.join(DATA, file), 'utf8');
  const ctx = vm.createContext({ console, Math, Date, JSON, Object, Array, String, Number });
  vm.runInContext(`${src}\n;globalThis.__out = { ${names.map(n => `${n}: (typeof ${n} !== 'undefined' ? ${n} : undefined)`).join(', ')} };`, ctx, { filename: file });
  return ctx.__out;
};

const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);

// 公開の印の元のうち、部品(parts)の外にある物。ここに無いと、公開しても「まだ出ていない」と読み違えて、材料から抜ける
//   (2026-12-23 SINGULARITY・見やすい視点・染色の新しい部位で見つかった。見張りは assistant-chat-check.js の ⑬)
const OUTSIDE_FLAGS = [
  [path.join(ROOT, 'tools', 'mode', 'song-files', 'common.txt'), /^const (RHYTHM_[A-Z0-9_]*_RELEASE)\s*=\s*(true|false)\s*;/gm],
  [path.join(DATA, 'ally-monsters.js'), /^var ([A-Z0-9_]+_OPEN)\s*=\s*(true|false)\s*;/gm],
];
const readText = (file) => fs.readFileSync(file, 'utf8');
// 印の元の値。{ 名前: 'true' など }。外の印をそのまま見るだけの定数(const X = typeof Y !== 'undefined' && Y === true;)は、Y の値にする
const flagConstants = (read = readText) => {
  const consts = {};
  for (const [file, re] of OUTSIDE_FLAGS) for (const m of read(file).matchAll(re)) consts[m[1]] = m[2];
  const parts = fs.readdirSync(PARTS).filter(n => n.endsWith('.jsx')).map(f => read(path.join(PARTS, f)));
  for (const src of parts) for (const m of src.matchAll(/^const ([A-Z][A-Z0-9_]*)\s*=\s*(true|false|'[^'\n]*'|"[^"\n]*")\s*;/gm)) consts[m[1]] = m[2];
  for (const src of parts) for (const m of src.matchAll(/^const ([A-Z][A-Z0-9_]*) = typeof ([A-Z][A-Z0-9_]*) !== 'undefined' && \2 === true;/gm)) if (m[2] in consts) consts[m[1]] = consts[m[2]];
  return consts;
};
// ビルドの時点の RELEASE_FLAGS を読む。上の値を定数として与えて評価する。read … ファイルの読み方(検査で、公開した形を試す時に替える)
const loadReleaseFlags = (read = readText) => {
  const consts = flagConstants(read);
  let flagsSrc = '';
  for (const f of fs.readdirSync(PARTS).filter(n => n.endsWith('.jsx'))) {
    const src = read(path.join(PARTS, f));
    const i = src.indexOf('const RELEASE_FLAGS = {');
    if (i >= 0) flagsSrc = src.slice(i + 'const RELEASE_FLAGS = '.length, src.indexOf('};', i) + 1);
  }
  if (!flagsSrc) throw new Error('RELEASE_FLAGS が見つかりません');
  const ctx = vm.createContext({ Date });
  const flags = vm.runInContext(`${Object.entries(consts).map(([k, v]) => `const ${k} = ${v};`).join('\n')}\n(${flagsSrc})`, ctx);
  const out = {};
  for (const k of Object.keys(flags)) { try { out[k] = flags[k] === true; } catch { out[k] = false; } }
  return out;
};
loadReleaseFlags.constants = flagConstants;

// 実データから作る表(t:'data')のうち、ブラウザなしで作れるものは行を本文に入れる(2026-10-22 社長「こういう質問とかにもおしゃべりで答えられたらいいね」)。
// 行を作るのはゲームと同じ関数(32-tactics-units.jsx の tacticsHateHelpRows)。ほかの表は今までどおり入れない
let game = null;
// クリスマスイベントのボーナスの表(2026-12-19)。行を作るのはゲームと同じ関数(82-card-event-bonus.jsx の xmasEventBonusHelpRows)。
// 数字はビートの5倍(data/rhythm-event.js)・レイドの期間とバトルの倍(35-raid-xmas.jsx)・カードの倍(82)の定数から出る(書き写さない)
let xmasBonus = null;
const loadXmasBonus = () => {
  if (xmasBonus) return xmasBonus;
  const { pickConst } = require('./playbot/sim/load-game');
  const ctx = vm.createContext({ console, Math, Date, JSON, Object, Array, String, Number });
  vm.runInContext(fs.readFileSync(path.join(DATA, 'rhythm-event.js'), 'utf8'), ctx, { filename: 'rhythm-event.js' });
  const raid = fs.readFileSync(path.join(PARTS, '35-raid-xmas.jsx'), 'utf8');
  const card = fs.readFileSync(path.join(PARTS, '82-card-event-bonus.jsx'), 'utf8');
  const release = fs.readFileSync(path.join(PARTS, '17-release-changelog-login-missions.jsx'), 'utf8'); // 遠征の公開の印(言葉が変わる)
  const code = [pickConst(release, 'EXPEDITION_RELEASE'), pickConst(raid, 'RAID_XMAS_EVENT'), pickConst(raid, 'XMAS_BATTLE_BONUS_RATE'),
    ...['CARD_EVENT_BONUS', 'EVENT_BONUS_WEEK', 'eventBonusTimeLabel', 'eventBonusPeriodLabel', 'xmasEventBonusHelpRows'].map(n => pickConst(card, n))].join('\n');
  vm.runInContext(`${code}\n;globalThis.__x = { rows: xmasEventBonusHelpRows(), title: RAID_XMAS_EVENT.title };`, ctx, { filename: 'xmas-bonus' });
  xmasBonus = ctx.__x;
  return xmasBonus;
};
const dataBlockText = (id) => {
  if (id === 'xmasEventBonuses') return loadXmasBonus().rows.map(r => `${r[0]}: ${r[1]}`).join('\n');
  if (!/^tacticsHate/.test(String(id))) return '';
  if (!game) game = require('./playbot/sim/load-game').loadGame();
  const rows = typeof game.tacticsHateHelpRows === 'function' ? game.tacticsHateHelpRows(id) : [];
  return rows.map(r => `${r[0]}: ${r[1]}`).join('\n');
};

const buildDigest = (flags = loadReleaseFlags()) => {
  // playerFlag(端末の進み具合で、届いた人だけに見せる本文・2026-11-05)は、だれにでも話す助手の要約へ入れない
  const released = (x) => !x || (!x.playerFlag && (!x.releaseFlag || flags[x.releaseFlag] === true) && (!x.unreleasedFlag || flags[x.unreleasedFlag] === false));
  const help = loadScript('help.js', ['HELP_CATEGORIES', 'helpBlockPlainText']);
  const index = [];
  const topics = [];
  let basics = '';
  (help.HELP_CATEGORIES || []).filter(released).forEach((cat, ci) => {
    const titles = [];
    for (const topic of (cat.topics || []).filter(released)) {
      const body = (topic.blocks || []).filter(released).map(b => clean(b && b.t === 'data' ? dataBlockText(b.id) : help.helpBlockPlainText(b))).filter(Boolean).join(' ');
      if (!body) continue;
      const title = clean(topic.title);
      titles.push(title);
      // heads … 小見出し(note の title)と助手のひとこと。見出しに近い言葉として、質問との一致を少し重く数える
      // (見出しが「みんなで対戦」でも、中の小見出しや助手が「マルチ」と呼んでいれば拾えるように)
      const heads = clean([TOPIC_ALIASES[`${cat.id}/${topic.id}`], (topic.assistantAfter && released(topic.assistantAfter) ? topic.assistantAfter : topic).assistant, ...(topic.blocks || []).filter(released).map(b => b && b.title)].filter(Boolean).join(' '));
      topics.push({ id: `${cat.id}/${topic.id}`, cat: clean(cat.title), title, heads: cut(heads, 600), text: cut(body, TOPIC_MAX_CHARS) });
      if (ci === 0) basics += `■${title}\n${body}\n`;
    }
    if (titles.length) index.push(`【${clean(cat.title)}】${titles.join('／')}`);
  });

  const a = loadScript('assistants.js', ['ASSISTANTS', 'assistantSceneLines', 'ASSISTANT_SCENES', 'ASSISTANT_LINE_PACKS', 'ASSISTANT_UPDATE_NOTICE_SCRIPTS', 'ASSISTANT_PEER_CALLS', 'ASSISTANT_CHAT_EXAMPLES', 'EVENT_REPLAYS', 'DEFAULT_ASSISTANT_ID', 'ASSISTANT_RELEASE_FLAGS']);
  // 公開の印がまだ偽の助手(2026-10-22 あつ)は、材料に入れない(人柄・ほかの助手の呼び方・お話のセリフ・用語の呼び方)。
  // 入れると、ほかの助手がおしゃべりで「まだ会えない助手」の名前を出してしまう。公開の印を真にしたら作り直す
  const hiddenFlags = Object.entries(a.ASSISTANT_RELEASE_FLAGS || {}).filter(([, f]) => flags[f] !== true);
  const hiddenIds = new Set(hiddenFlags.map(([id]) => id));
  const hiddenFlagNames = new Set(hiddenFlags.map(([, f]) => f));
  const shownAssistants = (a.ASSISTANTS || []).filter(x => x && !hiddenIds.has(x.id));

  // ---- 用語の表 ----
  // 助手ごとのセリフを全部集める(場面の通常・条件つき・あとから足した束)
  const linesBy = {};
  const addLine = (line, fallbackWho) => {
    if (!line || typeof line.t !== 'string') return;
    const who = line.who || fallbackWho || a.DEFAULT_ASSISTANT_ID || 'mua';
    (linesBy[who] = linesBy[who] || []).push(line.t);
  };
  for (const def of Object.values(a.ASSISTANT_SCENES || {})) {
    for (const line of (def && def.lines) || []) addLine(line);
    for (const list of Object.values((def && def.when) || {})) for (const line of list || []) addLine(line);
  }
  for (const pack of a.ASSISTANT_LINE_PACKS || []) {
    for (const list of Object.values((pack && pack.lines) || {})) for (const line of list || []) addLine(line, pack.assistantId);
  }
  // 告知の読み上げ(告知id → 助手id → セリフ)。愛称(モンビー)はここに多い
  for (const byAssistant of Object.values(a.ASSISTANT_UPDATE_NOTICE_SCRIPTS || {})) {
    for (const [who, list] of Object.entries(byAssistant || {})) for (const line of Array.isArray(list) ? list : []) addLine(line, who);
  }
  // イベントのお話(回想)の台詞。掛け合いのくせがいちばんよく出る
  for (const ev of a.EVENT_REPLAYS || []) {
    if (ev && hiddenFlagNames.has(ev.releaseFlag)) continue;
    for (const line of (ev && Array.isArray(ev.script)) ? ev.script : []) if (line && line.who) addLine(line, line.who);
  }
  const countIn = (texts, word) => texts.reduce((n, t) => n + (t.split(word).length - 1), 0);
  const firstSentence = (word, preferId) => {
    const pool = [topics.find(t => t.id === preferId), ...topics].filter(Boolean);
    for (const t of pool) {
      const s = t.text.split(/(?<=。)/).find(x => x.includes(word));
      if (s) return cut(clean(s), 120);
    }
    return '';
  };
  const glossary = [];
  for (const g of TERM_GROUPS) {
    const meaning = firstSentence(g.variants[0], g.topic);
    const calls = [];
    for (const x of shownAssistants) {
      if (!x || x.role !== '助手') continue;
      const texts = linesBy[x.id] || [];
      // その助手が実際に使う言い方を、多い順に全部並べる(いちばん多いものだけにすると、愛称を「知らない」ことになる)
      // 「モンビー」は「モンビート」の中にも入っているので、長い言い方のぶんを引いて数える
      const countOf = (v) => countIn(texts, v) - g.variants.filter(w => w !== v && w.startsWith(v)).reduce((n, w) => n + countIn(texts, w), 0);
      const preferred = g.prefer && g.variants.includes(x[g.prefer]) ? x[g.prefer] : null;
      const used = g.variants.map(v => [v, countOf(v)]).filter(([v, n]) => n > 0 || v === preferred)
        .sort((p, q) => (q[0] === preferred) - (p[0] === preferred) || q[1] - p[1]).map(([v]) => `「${v}」${v === preferred ? '(いまの呼び方)' : ''}`);
      if (used.length) calls.push(`${x.name}は${used.join('とも')}`);
    }
    const head = g.variants.length > 1 ? `${g.variants[0]}(＝${g.variants.slice(1).join('・')}。どれも同じもの)` : g.variants[0];
    glossary.push(`・${head}: ${meaning || '(ヘルプに説明なし)'}${g.variants.length > 1 && calls.length ? ` 助手の呼び方: ${calls.join('、')}` : ''}`);
  }
  // ---- ノーツの見た目の表(2026-10-21 社長「みゅあがノーツの色を作って答えた」TAP を白っぽい丸・HELL の空のノーツを紫の線と言った) ----
  // ヘルプの「ノーツの種類と取り方」「難易度 HELL と空のノーツ」の表(kv)を、ヘルプから機械で写す(手で書き写さない。ヘルプを直せば次のビルドで追従する)。
  // 項目の本文は TOPIC_MAX_CHARS で切られ、しかも質問の言葉で選ばれたときしか渡らないので、毎回渡す部分(用語の後ろ)へ入れる。
  // 決まりも一緒に入れる(中継役の決まり RULES_TEXT を変えるには出し直しが要るため、ここに書いて公開だけで効くようにした)
  const looks = [];
  for (const id of LOOK_TOPICS) {
    const [catId, topicId] = id.split('/');
    const cat = (help.HELP_CATEGORIES || []).find(c => c.id === catId);
    const topic = cat && (cat.topics || []).find(t => t.id === topicId);
    if (!topic || !released(cat) || !released(topic)) continue;
    const rows = (topic.blocks || []).filter(b => b && b.t === 'kv' && released(b)).flatMap(b => b.rows || []);
    if (rows.length) looks.push(`■ヘルプ「${clean(topic.title)}」の表\n${rows.map(r => `・${clean(r[0])}: ${clean(r[1])}`).join('\n')}`);
  }
  if (looks.length) {
    glossary.push('', 'ノーツの見た目(色・形)。本当なのはここに書いてあることだけ:', ...looks,
      '決まり: ノーツや画面の色・形・数字を聞かれたら、この表と渡されたヘルプの項目に書いてあることだけで答える。書いていない色・形・数字や、「難易度やテーマで色が変わる」のような書いていない仕組みは作らない。分からないところは「ヘルプの「ノーツの種類と取り方」(空のノーツは「難易度 HELL と空のノーツ」)を見てね」と案内する。');
  }
  // ---- 味方モンスターの表(2026-10-21 社長「モッチーってどんなモンスター？と聞かれたら、答えと一緒に公式の絵を見せる」) ----
  // ゲームのデータ(ALL_PLAYER_MONSTERS・MONSTER_LINEAGE_MAP・MONSTER_DEX_DESCRIPTIONS・タイプの表)から機械で作る(書き写さない)。
  // 入れるのは図鑑に並ぶモンスター(debugOnly でないもの)だけ。案の段階のモンスターは ALL_PLAYER_MONSTERS に入っていないので出ない。
  // 能力の数字(ライフ・ちからなど)と敵のことは入れない。タイプは公開の印(tacticsHate)が立っているときだけ
  // ---- イベントの期間と倍率(2026-12-19 社長「クリスマスイベントの経験値・ダイヤは何倍？」に答えられなかった) ----
  // 項目の本文は質問の言葉で選ばれたときしか渡らず、長い項目は途中で切れるので、毎回渡す部分へ入れる。
  // 開催中・予告・終了は、中継役が毎回付ける「いまの日時」と期間を比べて助手が言う(ここは期間だけ持つ)
  if (flags.raidXmas === true) {
    const xb = loadXmasBonus();
    glossary.push('', `イベントの期間と倍率。本当なのはここに書いてあることだけ:`,
      `■クリスマスイベント『${xb.title}』`, ...xb.rows.map(r => `・${r[0]}: ${r[1]}`),
      '決まり: イベントの倍率・期間・どこで見られるかを聞かれたら、この表で答える。書いていない倍率(7倍など)や報酬を作らない。'
      + '開催中か、まだ始まっていない(予告)か、終わったかは、<system-reminder> の「いまの日時」と期間を比べて言う。いまの日時が無いときは期間をそのまま伝える。'
      + 'お話を読んでいなくてもボーナスはかかる。物語の中身・犯人・まだ出ていない敵やお話はネタバレなので言わない。');
  }
  const mons = loadMonsters();
  if (mons.length) {
    glossary.push('', '味方モンスター(図鑑に並んでいるもの)。名前・血統・タイプ・固有技・図鑑の説明は、ここに書いてあることだけが本当:',
      ...mons.map(m => `・${m.name}: 血統は${m.lineage}(${m.category})${flags.tacticsHate === true && m.type ? `／タイプは${m.type}` : ''}／固有技は「${m.unique}」${m.dex ? `／図鑑: ${m.dex}` : ''}`),
      '決まり: モンスターの見た目・色・性格・強さ・覚える技などを聞かれたら、この表と渡されたヘルプの項目に書いてあることだけで答える。書いていないことや、この表に無いモンスターは作らない。分からないところは「M/B管理のモンスター図鑑を見てね」と案内する。能力の数字や、出てくる敵の強さは話さない。');
  }
  const assistants = {};
  for (const x of shownAssistants) {
    if (!x || x.role !== '助手') continue;
    // 見本は、その助手の全セリフ(場面・あとから足した束・告知の読み上げ・お話)から、くせの目印(speechMarkers)が多く、
    // ゲームの説明っぽい言葉が少ないものを選ぶ。点が同じなら台本に出てくる順。毎回同じ並びになる(乱数は使わない)
    const markers = x.speechMarkers ? new RegExp(x.speechMarkers, 'g') : null;
    const seen = new Set();
    const scored = [];
    (linesBy[x.id] || []).forEach((raw, i) => {
      const t = clean(raw);
      if (!t || seen.has(t) || t.length < 6 || t.length > 70 || /[{}]/.test(t)) return;
      seen.add(t);
      const quirk = markers ? (t.match(markers) || []).length : 0;
      const explain = (t.match(EXPLAIN_WORDS) || []).length;
      scored.push({ t, i, score: quirk * 2 - explain });
    });
    scored.sort((p, q) => q.score - p.score || p.i - q.i);
    const picked = scored.slice(0, SAMPLE_LINES).sort((p, q) => p.i - q.i).map(x => x.t);
    // ほかの助手の呼び方(ASSISTANT_PEER_CALLS)。「きき → ひめちん」のように名前つきで並べる
    const peers = Object.fromEntries(Object.entries((a.ASSISTANT_PEER_CALLS && a.ASSISTANT_PEER_CALLS[x.id]) || {}).filter(([id]) => !hiddenIds.has(id)));
    const nameOf = (id) => ((a.ASSISTANTS || []).find(y => y && y.id === id) || {}).name || id;
    assistants[x.id] = {
      name: x.name, tagline: clean(x.tagline), intro: clean(x.intro), greeting: clean(x.greeting),
      ...(x.firstPerson ? { firstPerson: clean(x.firstPerson) } : {}),
      ...(x.speech ? { speech: clean(x.speech) } : {}),
      ...(Array.isArray(x.speechQuirks) ? { quirks: x.speechQuirks.map(clean) } : {}),
      ...(a.ASSISTANT_CHAT_EXAMPLES && Array.isArray(a.ASSISTANT_CHAT_EXAMPLES[x.id]) ? { examples: a.ASSISTANT_CHAT_EXAMPLES[x.id].map(e => ({ q: clean(e.q), a: clean(e.a) })) } : {}),
      peerCalls: Object.entries(peers).map(([id, call]) => `${nameOf(id)}は「${call.replace(/\(.*$/, '')}」${/\(/.test(call) ? call.slice(call.indexOf('(')) : ''}`).join('、'),
      samples: picked,
    };
  }
  // terms … 同じものの言い方の組。中継役が質問を広げてから項目を選ぶ(「モンビー」で聞かれてもモンヒロビートの項目が選ばれる)
  return { version: 2, index: index.join('\n'), glossary: glossary.join('\n'), terms: TERM_GROUPS.filter(g => g.variants.length > 1).map(g => g.variants), basics: cut(basics.trim(), BASICS_MAX_CHARS), topics, assistants };
};

const run = ({ check = false } = {}) => {
  const digest = buildDigest();
  const text = `${JSON.stringify(digest, null, 1)}\n`;
  const persona = Math.max(0, ...Object.values(digest.assistants).map(x => JSON.stringify(x).length));
  const size = digest.index.length + digest.glossary.length + digest.basics.length + persona;
  if (size > CACHED_MAX_CHARS) {
    return { ok: false, reason: `助手とおしゃべりの毎回渡す部分が大きすぎます(${size}文字 > ${CACHED_MAX_CHARS})。BASICS_MAX_CHARS を下げてください` };
  }
  const before = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (check) {
    return before === text ? { ok: true, size } : { ok: false, reason: 'assistant-chat-digest.json が古いままです' };
  }
  if (before !== text) fs.writeFileSync(OUT, text);
  return { ok: true, changed: before !== text, size, topics: digest.topics.length, assistants: Object.keys(digest.assistants).length };
};

module.exports = { run, buildDigest, loadReleaseFlags, CACHED_MAX_CHARS };

if (require.main === module) {
  const r = run({ check: process.argv.includes('--check') });
  if (!r.ok) { console.error(`NG: ${r.reason}`); process.exit(1); }
  console.log(r.changed === undefined ? `OK: 助手とおしゃべりの材料は最新です(毎回渡す部分 ${r.size}文字)` : `助手とおしゃべりの材料: ${r.changed ? '作り直しました' : '最新でした'}(毎回渡す部分 ${r.size}文字 / ヘルプ${r.topics}項目 / 助手${r.assistants}人)`);
}
