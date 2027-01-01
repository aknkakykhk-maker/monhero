const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// イベント回想(プロフィールから、見たことのある会話イベントを何度でも見返す機能)を確認する。
//
//   node tools/boot/event-replay-check.js
//
// とくに気をつけている点:
//   ・共通のデータ構造(EVENT_REPLAYS)になっていて、きき専用の再生ボタンを直接増やしただけになっていないか
//   ・台本(script)が既存のASSISTANT_KIKI_INTROをそのまま参照していて、二重定義していないか
//   ・未閲覧のイベントはロック表示になり、再生できないか
//   ・再生(何度でも)しても、初回閲覧フラグ・助手選択・仲良し度のどれも変えないか
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const babel = require('@babel/core');
const PRESET_REACT = require.resolve('@babel/preset-react');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const assistantsSrc = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
const helpSrc = fs.readFileSync(path.join(root, 'monster-hero/data/help.js'), 'utf8');
const changelogSrc = fs.readFileSync(path.join(root, 'monster-hero/data/changelog.js'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const has = (needle) => source.includes(needle);

// --- データ構造 ---
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${assistantsSrc}\nglobalThis.__e={EVENT_REPLAYS,ASSISTANT_KIKI_INTRO,ASSISTANT_KIKI_INTRO_CALLS,ASSISTANTS,ASSISTANT_EXPRESSIONS,assistantFaceImage,eventScriptForPlayer};`, ctx);
const { EVENT_REPLAYS: list, ASSISTANT_KIKI_INTRO: kikiScript, ASSISTANT_KIKI_INTRO_CALLS: kikiCalls, ASSISTANTS, ASSISTANT_EXPRESSIONS, assistantFaceImage } = ctx.__e;

check('共通のイベント回想一覧がデータで持たれている', Array.isArray(list) && list.length >= 1, `${list ? list.length : 0}件`);
check('各イベントがid・タイトル・台本・解放判定の呼び名を持つ',
  Array.isArray(list) && list.every(ev => ev.id && ev.title && Array.isArray(ev.script) && ev.script.length > 0 && ev.unlockedKey));

// 専用の読む画面で開くお話(10-core.jsx の EVENT_REPLAY_READERS・2026-12-22 クリスマス特別編)。会話の台本は持たないが、一覧・まとまりには同じ決まりで並ぶ
const readers = (() => {
  const core = fs.readFileSync(path.join(root, 'monster-hero/src/parts/10-core.jsx'), 'utf8'), a = core.indexOf('const EVENT_REPLAY_READERS = '), b = core.indexOf(']);', a);
  const c = vm.createContext({}); vm.runInContext(`${core.slice(a, b + 3)}\nglobalThis.__r=EVENT_REPLAY_READERS;`, c); return [...c.__r];
})();
const all = [...list, ...readers];
check('専用の画面で開くお話も、id・題・日付・まとまり・解放の呼び名・開く画面の名前を持ち、押すとその画面が開く',
  readers.every(ev => ev.id && ev.title && ev.group && ev.unlockedKey && ev.reader && !list.some(x => x.id === ev.id) && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(ev.date) && has(`event.reader === '${ev.reader}'`) && has(`${ev.unlockedKey}:`)));

// 日付で管理する(2026-09-24・ユーザー指示「日付でも管理されるようにして」)
check('各イベントが日付(YYYY-MM-DD HH:MM)を持つ(足すときの書き忘れよけ)',
  Array.isArray(list) && list.every(ev => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(ev.date || '')),
  (list || []).filter(ev => !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(ev.date || '')).map(ev => ev.id).join(', '));
{
  const core = fs.readFileSync(path.join(root, 'monster-hero/src/parts/10-core.jsx'), 'utf8');
  // eventReplayList は eventReplaySorted(絞り込み)の1行になった(2026-10-04・デバッグの全ストーリー確認のため)。
  // 切り出しの終わりは、全件を返す eventReplayAllList の行までにする
  const from = core.indexOf('const eventReplayDateMs'), endMark = 'const eventReplayAllList = () => eventReplaySorted(() => true);', to = core.indexOf(endMark, from);
  const c2 = { EVENT_REPLAYS: list };
  vm.createContext(c2);
  vm.runInContext(`const eventReplayReleased=()=>true;\n${core.slice(from, to + endMark.length)}\nglobalThis.__o={order:eventReplayList().map(e=>e.id),text:eventReplayDateText(EVENT_REPLAYS[0]),bad:eventReplayDateText({date:'x'})};`, c2);
  const order = c2.__o.order;
  const ms = order.map(id => Date.parse(all.find(ev => ev.id === id).date.replace(' ', 'T') + ':00+09:00'));
  check('一覧は日付の新しい順に並ぶ', order.length === all.length && ms.every((v, i) => i === 0 || ms[i - 1] >= v), order.join(' > '));
  check('一覧に出す日付は YYYY/MM/DD・壊れた日付は出さない', /^\d{4}\/\d{2}\/\d{2}$/.test(c2.__o.text) && c2.__o.bad === '', c2.__o.text);
}
check('一覧の各行に日付を出す', (source.match(/data-event-replay-date/g) || []).length >= 2);
// まとまりごとの並び(2026-10-07・ユーザー指示「イベント回想整理して並べてほしい」)
{
  const core = fs.readFileSync(path.join(root, 'monster-hero/src/parts/10-core.jsx'), 'utf8');
  const from = core.indexOf('const eventReplayDateMs'), mid = core.indexOf('const EVENT_REPLAY_GROUPS = ');
  const endMark = ".filter(group => group.events.length > 0);\n};", to = core.indexOf(endMark, mid);
  const c3 = { EVENT_REPLAYS: list };
  vm.createContext(c3);
  vm.runInContext(`const eventReplayReleased=()=>true;\n${core.slice(from, to + endMark.length)}\nglobalThis.__g={groups:eventReplayGroups(),ids:EVENT_REPLAY_GROUPS.map(g=>g.id),fb:EVENT_REPLAY_GROUP_FALLBACK};`, c3);
  const { groups, ids, fb } = c3.__g;
  check('各イベントが、既知のまとまり(group)を持つ(足すときの書き忘れよけ)',
    all.every(ev => ids.includes(ev.group)), all.filter(ev => !ids.includes(ev.group)).map(ev => ev.id).join(', '));
  // 2026-11-22 いま開いているイベントは「咲かせて！ハナウタ・ノート」(前は鍵の向こう側へ・その前はハロウィン・ナイト)
  check('まとまりの並びは、いま開いているイベント(お正月の「みんなの初詣」)が先頭', groups[0] && groups[0].id === 'newyear' && groups[1].id === 'flower3', groups.map(g => g.id).join(' > '));
  check('すべてのイベントが、どれか1つのまとまりにちょうど1回ずつ入る(一覧から消えない・重ならない)',
    groups.flatMap(g => g.events.map(ev => ev.id)).sort().join() === all.map(ev => ev.id).sort().join());
  const msOf = (ev) => Date.parse(ev.date.replace(' ', 'T') + ':00+09:00');
  check('まとまりの中は、日付の古い順(お話の順)に並ぶ', groups.every(g => g.events.every((ev, i) => i === 0 || msOf(g.events[i - 1]) <= msOf(ev))));
  const hw = (groups.find(g => g.id === 'halloween') || { events: [] }).events.map(ev => ev.id);
  const part = (id) => hw.indexOf(id);
  check('ハロウィン・ナイトは第1部から終章までお話の順に並ぶ',
    part('halloween_night_2026_part1') === 0 && part('raid_jack_story_2') < part('raid_jack_story_3') && part('raid_jack_story_5') < part('raid_jack_story_6')
      && part('raid_jack_story_6') < part('raid_jack_ending_cleared'), hw.join(' > '));
  // 2026-10-23 社長「あつときゅうこは助手のお話のほうがいいんじゃない？」。助手の加入のお話は「助手のお話」に、日付の順で並ぶ
  const aw = (groups.find(g => g.id === 'assistant') || { events: [] }).events.map(ev => ev.id);
  const uw = (groups.find(g => g.id === 'update') || { events: [] }).events.map(ev => ev.id);
  // 2026-10-27 ソラシドの加入のお話も「助手のお話」のいちばん後ろに並ぶ
  // 2026-11-05 えるびんの加入のお話も、そのうしろに並ぶ(公開の印が立つまでは一覧に出ない)
  check('「助手のお話」は きき → ももすけ → あつ → きゅうこ → ソラシド → えるびん の加入のお話(新しい遊びのお話には入らない)',
    aw.join() === 'kiki_intro,momosuke_intro,atsu_join_2026_10_22,kyuko_join_2026_10_22,sorashido_join_2026_10_27,erubin_join_2026_11'
      && !uw.includes('atsu_join_2026_10_22') && !uw.includes('kyuko_join_2026_10_22') && !uw.includes('sorashido_join_2026_10_27'), aw.join(' > '));
  // 知らない・書き忘れの group は FALLBACK へ入り、一覧から消えない
  const c4 = { EVENT_REPLAYS: [{ id: 'x', date: '2026-01-01 00:00', group: 'nazo' }, { id: 'y', date: '2026-01-02 00:00' }] };
  vm.createContext(c4);
  vm.runInContext(`const eventReplayReleased=()=>true;\n${core.slice(from, to + endMark.length)}\nglobalThis.__f=eventReplayGroups().map(g=>g.id+':'+g.events.map(e=>e.id).join('+'));`, c4);
  check('まとまりの名前が不明・無い項目は、既定のまとまりへ入る', c4.__f.filter(row => readers.every(ev => !row.endsWith(`:${ev.id}`))).join() === `${fb}:x+y`, c4.__f.join());
}
check('一覧は2ページ: 1ページ目はイベント単位のパネル(押すとそのまとまりのお話へ)、2ページ目はお話の一覧',
  has('eventReplayGroups()') && has('data-event-replay-group={group.id}') && has('setEventReplayGroupId(group.id)') && has('data-event-replay-episodes') && has('data-event-replay-back'));
check('パネルに「見た数/全部」を出す', has('{seen}/{total}') && has('見たお話 {seenOf(activeGroup)}/{activeGroup.events.length}'));
check('開くたびに1ページ目(ジャンルの扉)から始める', has('onOpenEventReplayList={()=>{setEventReplayGroupId(null);setEventReplayGenreId(null);setShowEventReplayList(true);}}'));
// 2026-11-23 案B(社長): 1ページ目はジャンルの扉4枚(期間イベント・助手のお話・曲のお話・遊びの案内)。期間イベントはシリーズの札→お話、ほかはお話の一覧
check('1ページ目はジャンルの扉で、ジャンルの中へ進める', has('eventReplayGenreList()') && has('data-event-replay-genre={genre.id}') && has('setEventReplayGenreId(genre.id)') && has('data-event-replay-genre-back') && has('data-event-replay-genre-list={activeGenre.id}'));
check('まとまりには、どれもジャンル(genre)が書いてある(書き忘れると期間イベントに入る)', (() => {
  const at = source.indexOf('const EVENT_REPLAY_GROUPS = Object.freeze([');
  const end = source.indexOf(']);', at);
  if (at < 0 || end < 0) return false;
  const rows = source.slice(at, end).split('\n').filter(line => /^\s*\{ id:'/.test(line));
  return rows.length > 0 && rows.every(line => /genre:'(event|assistant|song|play)'/.test(line));
})());
check('一覧から始めた再生は、終わる・スキップすると同じまとまりのお話の一覧へ戻る',
  has('setEventReplay({ id: event.id, step: 0, fromList: true })') && (source.match(/onClick=\{\(\)=>openReplayFromList\(event\)\}/g) || []).length === 2 && has("if(xmasSpecialReader==='debug')setShowDebugStoryList(true);else setShowEventReplayList(true);setXmasSpecialReader(false);") && (source.match(/if\(eventReplay\.fromList\) setShowEventReplayList\(true\);/g) || []).length === 2);
check('お話の一覧の窓は、見出しと下のボタンを固定して中身だけスクロールする',
  has('data-event-replay-groups className="min-h-0 flex-1 overflow-y-auto mh-scroll') && has('data-event-replay-episodes className="min-h-0 flex-1 overflow-y-auto mh-scroll'));
// ハロウィン・ナイトとジャックの会話は、全部に曲が付く(2026-10-04・「レイドの遊び方のときにBGMがない」。設定表への1行の書き忘れだった)
{
  const bgm = fs.readFileSync(path.join(root, 'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), 'utf8');
  const line = (bgm.match(/const EVENT_BGM_SCENES = Object\.freeze\(\{[^\n]*\}\);/) || [''])[0];
  const missing = (list || []).filter(ev => /^(raid_jack|halloween_night)/.test(ev.id) && !new RegExp(`\\b${ev.id}:'`).test(line)).map(ev => ev.id);
  check('ハロウィン・ナイトとジャックの会話は、すべて EVENT_BGM_SCENES に曲が登録されている', line !== '' && missing.length === 0, missing.join(', '));
}

const kikiEvent = Array.isArray(list) ? list.find(ev => ev.id === 'kiki_intro') : null;
check('最初の登録イベントがきき加入イベント', !!kikiEvent);
check('タイトルが指定どおり', kikiEvent && kikiEvent.title === 'きき加入 ～ふたりの助手～', kikiEvent && kikiEvent.title);
// ★台本を二重に持たない。ASSISTANT_KIKI_INTROと同じ配列(参照)を使っていること
check('台本はASSISTANT_KIKI_INTROをそのまま参照している(二重定義していない)',
  kikiEvent && kikiEvent.script === kikiScript);
check('呼び名(calls)もASSISTANT_KIKI_INTRO_CALLSをそのまま参照している',
  kikiEvent && kikiEvent.calls === kikiCalls);
check('解放判定の呼び名がkikiIntroSeen(既存の既読フラグ)を指している',
  kikiEvent && kikiEvent.unlockedKey === 'kikiIntroSeen');

// --- 解放判定(画面側) ---
check('きき加入の既読フラグを読み取り専用ミラーで持っている',
  has('const [kikiIntroSeenFlag, setKikiIntroSeenFlag] = useState(false);'));
check('会話を見た瞬間にミラーも更新する',
  has('setKikiIntroSeenFlag(kikiIntroSeen === true);')
    && has('storeSet(KIKI_INTRO_SEEN_KEY, true, false); setKikiIntroSeenFlag(true);')
    && has('const markKikiIntroSeen = useCallback(() => {\n    setKikiIntroStep(null);\n    setKikiIntroSeenFlag(true);'));
check('解放判定は呼び名→state の対応表を通す(今後のイベントも1行足すだけでよい形)',
  /const EVENT_REPLAY_UNLOCK_FLAGS = \{[^}]*kikiIntroSeen: kikiIntroSeenFlag/.test(source)
    && has('EVENT_REPLAY_UNLOCK_FLAGS[event && event.unlockedKey]'));
// alwaysUnlocked を付けたイベントは、本編でまだ見ていなくても回想から見られる
check('本編を待たずに見られるイベントを作れる',
  has('!!(event && event.alwaysUnlocked) ||'));

// --- プロフィール画面の入口 ---
// 2026-09-10(STEP 6-7)にプロフィールを ProfileScreen へ切り出したので、
// 「画面のボタンが伝える」→「本体が一覧を開く」の2段で見る
// ★見出しの字の大きさまで固定すると、見た目を整えるたびにここだけが落ちる
//   (text-[11px] → text-[13px] にしたときに落ちた)。ここで見るのは「入口があるか」だけ
check('プロフィールに「イベント回想」の入口がある',
  // 2026-11-23 案B: プロフィールの扉「思い出」(イベント回想 見た数/全部)から開く。2026-12-06 束1 で絵文字を外し小さい扉へ
  has("id: 'memories', label: '思い出', note: `${seen}/${replays.length}`")
    && has('onClick: onOpenEventReplayList')
    && has('onOpenEventReplayList={()=>{setEventReplayGroupId(null);setEventReplayGenreId(null);setShowEventReplayList(true);}}'));

// --- 一覧(ロック表示) ---
check('未閲覧は「？？？」でロック表示になる(タップできない)', (() => {
  const at = source.indexOf('{showEventReplayList&&(');
  if (at < 0) return false;
  const end = source.indexOf('{showIconPicker&&(', at);
  const block = source.slice(at, end);
  if (!(block.includes('？？？') && block.includes('まだ見ていません') && block.includes('if(!eventUnlocked){'))) return false;
  // ロック表示のdivブロックだけを取り出し、そこにonClick(=再生できてしまう)が無いことを確かめる
  const lockAt = block.indexOf('if(!eventUnlocked){');
  const lockEnd = block.indexOf('return (', lockAt) >= 0 ? block.indexOf('}\n', block.indexOf('まだ見ていません', lockAt)) : -1;
  const lockBlock = lockEnd > lockAt ? block.slice(lockAt, lockEnd) : block.slice(lockAt, lockAt + 400);
  return !lockBlock.includes('onClick');
})());

// --- 再生画面のJSXを取り出して確認 ---
const START = '      {eventReplay!=null&&(()=>{';
const END = '      {dailyMasuAdvice&&(()=>{';
const from = source.indexOf(START);
const to = source.indexOf(END, from);
check('再生画面のJSXを切り出せる', from >= 0 && to > from);

let replayBlock = '';
if (from >= 0 && to > from) {
  replayBlock = source.slice(from, to);

  // ★見るだけ。保存に触れる関数を一切呼んでいないこと
  check('再生しても初回閲覧フラグを書き換えない(markKikiIntroSeen等を呼ばない)',
    !/markKikiIntroSeen|storeSet\s*\(/.test(replayBlock));
  check('再生しても助手選択を変えない',
    !/chooseAssistant|setSelectedAssistantId|ASSISTANT_SELECTED_KEY/.test(replayBlock));
  check('再生しても仲良し度を動かさない',
    !/addAssistantBond|setAssistantBonds|assistantBondKeyFor/.test(replayBlock));
  check('再生しても通常のアップデート通知(updateGuideQueue等)に触れない',
    !/updateGuideQueue|finishUpdateGuide/.test(replayBlock));
  check('閉じる操作はeventReplayをnullに戻すだけ',
    replayBlock.includes('setEventReplay(null)'));

  const AssistantFace = ({ who, size, expression }) => React.createElement('img', {
    'data-face': who && who.id, 'data-size': size, 'data-expression': expression,
    alt: who && who.name, src: assistantFaceImage(who, expression),
  });
  // ★回想の画面は、あとから「呼び方・仲良し度に合わせた言い回し」と
  // 「本編で流したぶんを見たことにする」処理を使うようになった(2026-09-11)。
  // 名前を渡していないと ReferenceError で描画そのものが落ち、下の確認が1件も走らない
  const transformed = babel.transformSync(
    // 題とせりふは 21-assistant.jsx の本物の部品を使う。
    `const jaWrap = (t) => t, JA_LABEL_STYLE = undefined;\n${(source.match(/const StoryTitleLine = [\s\S]*?\n\);\n/) || [''])[0]}${source.match(/const StoryFitLine = [\s\S]*?\n\};\n/)[0]}`
    + 'const Screen = ({ eventReplay, setEventReplay, EVENT_REPLAYS, eventReplayList, ASSISTANT_LIST, assistantById, storyCastOf, AssistantFace,\n'
    + '  normalizeAssistantBond, assistantBonds, assistantCallStyles, assistantSpeakText, assistantBondLevelOf,\n'
    + '  breederName, markRhythmEventStorySeen, MONBEAT_CUP_STORY_ID, eventScriptForPlayer, rhythmEventStorySeen }) => (<>\n'
    + replayBlock + '\n</>);\nmodule.exports = { Screen };',
    { presets: [[PRESET_REACT, { runtime: 'classic' }]], filename: 'event-replay-check.jsx' });
  const moduleScope = { exports: {} };
  // お話・お知らせの文は言葉の区切りの部品(21-assistant.jsx の bubbleWrap)を通して描く(2026-10-24)。ここでは文の中身だけを見るので、そのまま返す
  const BUBBLE_WRAP_STUB = 'const bubbleWrap = (t) => t, bubbleWrapStyle = () => undefined;\n'
  // お話の真ん中のモンスター(2026-10-27・21-assistant.jsx)。ここでは位置を測らず、絵の対応も空にしておく
  + 'const storyMeasureRef = () => undefined, STORY_MONSTER_ART = {}, withMonsterIdleArt = (id, art) => art;\n'
  // お正月のお話だけの見た目(82-newyear-omikuji.jsx)。ここで描くほかのお話には使わない(お正月のお話は tools/boot/newyear-omikuji-browser-check.js が本物の画面で見る)
  + "const NEWYEAR_STORY_ID = 'newyear_2027', newyearReplayScript = (rows) => rows, NewyearStory = () => null;\n";
  new Function('module', 'exports', 'React', BUBBLE_WRAP_STUB + transformed.code)(moduleScope, moduleScope.exports, React);
  const render = (step) => ReactDOMServer.renderToStaticMarkup(React.createElement(moduleScope.exports.Screen, {
    eventReplay: { id: 'kiki_intro', step },
    setEventReplay: () => {},
    EVENT_REPLAYS: list,
    // ★画面は「公開フラグでふるいにかけた一覧」(eventReplayList)を通すようになった。
    //   渡していないと ReferenceError で描画そのものが落ちる
    eventReplayList: () => list,
    ASSISTANT_LIST: ASSISTANTS,
    assistantById: (id) => ASSISTANTS.find(x => x.id === id) || ASSISTANTS[0],
    // 台本に出てくる話し手(助手+登場人物)。この検査では助手だけで足りる(ジャックの再生は tools/mode/raid-jack-story-check.js が見る)
    storyCastOf: (script) => ASSISTANTS.filter(who => script.some(l => l.who === who.id)),
    AssistantFace,
    // 言い回しの部品。ここでは「本文がそのまま出る」いちばん素直な形にしておく
    // (呼び方や仲良し度そのものは tools/assistant-check.js の担当)
    normalizeAssistantBond: (v) => ({ points: 0, ...(v && typeof v === 'object' ? v : {}) }),
    assistantBonds: {},
    assistantCallStyles: {},
    assistantSpeakText: (t) => t,
    assistantBondLevelOf: () => 1,
    breederName: 'テストブリーダー',
    markRhythmEventStorySeen: () => {},
    MONBEAT_CUP_STORY_ID: 'monbeat_cup_2026_09',
    // あつの解放で行を選ぶ(2026-10-23)。きき加入の会話は印が無いので、台本はそのまま
    eventScriptForPlayer: ctx.__e.eventScriptForPlayer, rhythmEventStorySeen: [],
  }));
  const text = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const first = render(0);
  check('再生画面が落ちずに描ける', first.length > 0);
  check('タイトルが表示される', text(first).includes(kikiEvent.title));
  check('発言者の名前が出る', text(first).includes(ASSISTANTS.find(a => a.id === kikiScript[0].who).name));
  check('発言者に合わせた顔と表情が出る',
    first.includes(`data-face="${kikiScript[0].who}"`) && first.includes(`data-expression="${kikiScript[0].e}"`));
  // 顔を並べるのは、その台本に出てくる助手だけ。全員を並べると、
  // まだ登場していない助手までその場面に映ってしまう
  // 2026-11-03 社長「小さい顔の列には、その場面にいる人だけ」「あとから現れる人は、現れたときまで出さない」:
  //   列に並ぶのは、そのページまでに一度でも話した助手。ほかの助手は、はじめて話した行から並ぶ
  const kikiCast = [...new Set(kikiScript.map(l => l.who))];
  const lastRender = render(kikiScript.length - 1);
  check('話した助手は、はじめて話した行から並ぶ(最後のページでは全員がそろう)', kikiCast.every(id => lastRender.includes(`data-face="${id}"`)));
  const laterWho = kikiCast.find((id) => id !== kikiScript[0].who);
  check('まだ話していない助手は、1ページ目の列に出ない', !laterWho || !first.includes(`data-story-cast-member="${laterWho}"`));
  check('その会話に出てこない助手は並ばない',
    ASSISTANTS.filter(w => !kikiCast.includes(w.id)).every(w => !first.includes(`data-face="${w.id}"`)));
  check('タップで次へ進める', /aria-label="次へ"/.test(first) && /次へ/.test(text(first)));
  check('どのセリフでも発言者と顔が一致する(何度描画しても同じ)', kikiScript.every((l, i) => {
    const html = render(i);
    return html.includes(`data-face="${l.who}"`) && html.includes(`data-expression="${l.e}"`)
      && text(html).includes(l.t.replace(/\s+/g, ' '));
  }));
  const lastHtml = render(kikiScript.length - 1);
  check('最後は「閉じる」で終わる', /閉じる/.test(text(lastHtml)));
  check('進み具合が分かる', /1 \/ /.test(text(first)));
  check('縦画面で見切れない作りになっている',
    /max-h-\[calc\(var\(--mh-vh\)-env\(safe-area-inset-top\)\)\]/.test(first)
      && /overflow-y-auto/.test(first)
      && /env\(safe-area-inset-bottom\)/.test(first));
  // 何度でも同じ内容で再生できる(状態が壊れて変な表示にならない)
  check('同じstepなら何度描画しても同じ内容になる(回数で状態が変わらない)',
    render(1) === render(1) && render(1) === render(1));
}

// --- イベントBGM ---
// 回想から再生したときも、通常再生(きき加入)と同じBGM設定を使う。
// 画面ごとに分岐を増やすと、片方だけ直して食い違うため、1か所の対応表から引く。
check('回想でも同じイベントBGM設定を使う',
  /EVENT_BGM_SCENES/.test(source)
  && /eventReplay\s*\?\s*\(?EVENT_BGM_SCENES\[eventReplay\.id\]\s*\|\|\s*null\)?\s*:\s*null/.test(source));
check('対応表に回想イベントのidが載っている',
  /kiki_intro:'kikiIntro'/.test(source.replace(/\s+/g, '')) || /kiki_intro:\s*'kikiIntro'/.test(source));
check('回想を閉じれば元の画面のBGMへ戻す(依存に入っている)',
  // 依存配列の**並びの末尾**を見ていたため、あとから項目が増えると落ちていた
  // (実際 mainHero?.id などが足されて落ちた)。見たいのは「入っているか」だけ。
  /\}, \[[^\]]*\beventBgmScene\b[^\]]*\]\);/.test(source)
  && /\}, \[[^\]]*\bbgmArrangement\b[^\]]*\]\);/.test(source));

// --- スキップ ---
// 長い会話を途中でやめられるようにした(2026-09-05・ユーザー要望
// 「プロフィールからイベント回想中でスキップで飛ばせるようにしてほしい」)。
// 最後まで見ていないので「見たことがある」は立てない。回想は何度でも開けるので失うものはない
// ★1行まるごと突き合わせていたため、中身が増えた時点で空振りしていた
// (2026-09-11: 本編で流しているときだけ「見た」にする分岐が足された)。
// 見たいのは「スキップがあって、押すと回想が閉じる」ことなので、形ではなく中身で見る
check('回想を途中でやめるスキップがある', (() => {
  const at = source.indexOf('const skip=()=>{');
  if (at < 0) return false;
  const body = source.slice(at, source.indexOf('};', at));
  // ★ボタンの書き方は2026-09-17に変わった(当たり判定の直しで stopPropagation を挟んだ)。
  //   形ではなく「スキップを呼んでいるボタンがある」ことで見る
  return body.includes('setEventReplay(null)')
    && /onClick=\{(skip|\(e\)=>\{e\.stopPropagation\(\);skip\(\);\})\}/.test(source)
    && /スキップ/.test(source);
})());
check('スキップは既読フラグを立てない(最後まで見ていないため)',
  (() => {
    const i = source.indexOf('const skip=()=>{');
    if (i < 0) return false;
    const body = source.slice(i, source.indexOf('};', i));
    return !/markMomosukeIntroSeen|markKikiIntroSeen/.test(body);
  })());
check('最後の1枚ではスキップを出さない(そこは「閉じる」だけ)',
  /\{!last&&<button [^>]*onClick=\{\(e\)=>\{e\.stopPropagation\(\);skip\(\);\}\}/.test(source));

// --- 更新履歴とヘルプ ---
check('更新履歴に書いてある', /イベント回想/.test(changelogSrc));
check('ヘルプに書いてある', /イベント回想/.test(helpSrc));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
