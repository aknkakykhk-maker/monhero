const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 「助手を選ぶ」画面が、実際に描画できて2人とも選べる形になっているかを見る。
//
// このサンドボックスはBGMの事前ロードを最後まで終えられないため、実ブラウザで
// タイトルから先へ進めない。そこで画面のJSXだけを取り出してReactで描き、
// 「開いた瞬間に落ちないか」「助手が全員並ぶか」「押せるボタンがあるか」を確かめる。
//
//   node tools/assistant/assistant-select-render-check.js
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

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// --- 画面のJSXを切り出す ---
const START = "        {gameState==='ASSISTANT_SELECT'&&(";
const END = "        {/* PROFILE */}";
const from = source.indexOf(START);
const to = source.indexOf(END, from);
if (from < 0 || to < 0) {
  console.log('NG: 助手選択のJSXを切り出せませんでした');
  process.exit(1);
}
const jsx = source.slice(from, to);

// --- 助手データを読む ---
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${assistantsSrc}\nglobalThis.__a={ASSISTANTS,assistantFaceImage,assistantsUnlockedFrom,ASSISTANT_UNLOCK_STORIES,assistantReleased};`, ctx);
const { ASSISTANTS: ALL_ASSISTANTS, assistantFaceImage, assistantsUnlockedFrom, ASSISTANT_UNLOCK_STORIES, assistantReleased } = ctx.__a;
// 公開の印が立つまでの助手(2026-10-22 あつ)は、会話を見ても並ばない。ここで見るのは公開済みの助手だけ(RELEASE_FLAGS はこの中では無い=公開前)
const ASSISTANTS = ALL_ASSISTANTS.filter(w => assistantReleased(w.id));
const HIDDEN_ASSISTANTS = ALL_ASSISTANTS.filter(w => !assistantReleased(w.id));
// イベントで加入する助手(ドラ)は、その回の会話を見終えるまで並ばない(2026-09-17に足した)。
// 「見終えた会話のid」を渡し分けて、出す・出さないの両方を描いて確かめる
const UNLOCK_STORY_IDS = Object.values(ASSISTANT_UNLOCK_STORIES || {});
const EVENT_ASSISTANTS = ASSISTANTS.filter(w => (ASSISTANT_UNLOCK_STORIES || {})[w.id]);
const BASE_ASSISTANTS = ASSISTANTS.filter(w => !(ASSISTANT_UNLOCK_STORIES || {})[w.id]);

// 顔は中身を見ないので、同じ形の差し替えで足りる
const AssistantFace = ({ who, size }) => React.createElement('img', {
  'data-face': who && who.id, 'data-size': size, alt: who && who.name,
  src: assistantFaceImage(who, 'happy'),
});

const transformed = babel.transformSync(
  'const Screen = ({ assistantPickSel, setAssistantPickSel, assistantPickOpen, setAssistantPickOpen, gameState, ASSISTANT_LIST, selectedAssistantId, chooseAssistant, markKikiIntroSeen, setGameState, setTutorialKind, setTutorialStep, AssistantFace, onboardingPreview, assistantsUnlockedFrom, rhythmEventStorySeen, assistantPartner, startAssistantPartnerEarn, RELEASE_FLAGS }) => (<>\n'
  + jsx + '\n</>);\nmodule.exports = { Screen };',
  { presets: [[PRESET_REACT, { runtime: 'classic' }]], filename: 'assistant-select-render-check.jsx' },
);
const moduleScope = { exports: {} };
// 言葉の切れ目で折る部品(41-screen-ui.jsx)は、字をそのまま返す代わりで足りる(training-reward-check.js と同じ)
new Function('module', 'exports', 'React', 'jaWrap', 'JA_WRAP_STYLE', 'JA_LABEL_STYLE', transformed.code)(moduleScope, moduleScope.exports, React, (t) => t, {}, {});
const { Screen } = moduleScope.exports;

const noop = () => {};
const picked = [];
const earned = [];
let partnerFlag = true;
const render = (seenStoryIds) => ReactDOMServer.renderToStaticMarkup(React.createElement(Screen, {
  gameState: 'ASSISTANT_SELECT',
  assistantPickSel: null, setAssistantPickSel: noop, assistantPickOpen: null, setAssistantPickOpen: noop,
  ASSISTANT_LIST: ASSISTANTS,
  selectedAssistantId: 'mua',
  chooseAssistant: (id) => picked.push(id),
  markKikiIntroSeen: noop,
  setGameState: noop, setTutorialKind: noop, setTutorialStep: noop,
  AssistantFace,
  // 通常のプレイと同じ状態で描く(デバッグの初回プレイ再生中だけ上に帯が出て、見出しが下がる)
  onboardingPreview: false,
  assistantsUnlockedFrom, rhythmEventStorySeen: seenStoryIds,
  // 助手の解放(2026-11-11)。はじめての人は判定前(mode:null)で、決めたときに earn を書く
  assistantPartner: { mode: null, first: null, unlocked: [], noticed: [] }, startAssistantPartnerEarn: (id) => earned.push(id),
  RELEASE_FLAGS: { assistantPartnerUnlock: partnerFlag },
}));
// はじめて遊ぶ人(まだどのイベント会話も見ていない)の画面
const html = render([]);
// イベントの会話を見終えた人の画面
const htmlUnlocked = render(UNLOCK_STORY_IDS);
const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const textUnlocked = htmlUnlocked.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

check('助手選択の画面が落ちずに描ける', html.length > 0);
check('見出しが出る', /助手を選ぶ/.test(text));
check('はじめから選べる助手が並ぶ', BASE_ASSISTANTS.every(w => text.includes(w.name)),
  BASE_ASSISTANTS.map(w => w.name).join(', '));
// ★イベントで加入する助手は、会話を見終えるまでここへ並べない。
//   並べてしまうと、まだ会っていない助手をいきなり選べてしまう
check('イベントで加入する助手は、見終えるまで並ばない',
  EVENT_ASSISTANTS.every(w => !text.includes(w.name)),
  EVENT_ASSISTANTS.map(w => w.name).join(', ') || '(いない)');
check('会話を見終えると並ぶ', ASSISTANTS.every(w => textUnlocked.includes(w.name)),
  ASSISTANTS.map(w => w.name).join(', '));
check('公開の印が立つまでの助手は、会話を見終えても並ばない', HIDDEN_ASSISTANTS.every(w => !htmlUnlocked.includes(`aria-label="${w.name}を選ぶ"`)),
  HIDDEN_ASSISTANTS.map(w => w.name).join(', ') || '(いない)');
check('助手ごとの一言が出る',
  ASSISTANTS.every(w => !w.tagline || textUnlocked.includes(w.tagline)));
check('助手ごとの顔アイコンが出る',
  ASSISTANTS.every(w => htmlUnlocked.includes(`data-face="${w.id}"`)));
check('全員ぶんの選ぶボタンがある',
  ASSISTANTS.every(w => htmlUnlocked.includes(`aria-label="${w.name}を選ぶ"`)));
check('はじめての人に「ほかの助手はアシストカードを使うと選べる」と書いてある(助手の解放)', html.includes('data-assistant-pick-partner-note') && /アシストカードを使うと、助手として選べるようになります/.test(text));
partnerFlag = false;
check('公開の印が偽のあいだは、助手の解放の文を出さない', !render([]).includes('data-assistant-pick-partner-note'));
partnerFlag = true;
check('あとから変えられることが目立つ札で書いてある', /あとからいつでも変えられます/.test(text) && html.includes('data-assistant-pick-later'));
check('くわしい紹介は、はじめは閉じている(顔と一言だけ)', !html.includes('data-assistant-pick-intro'));
check('決めるボタン(この助手にする)が1つある', (html.match(/data-assistant-pick-confirm/g) || []).length === 1 && />この助手にする</.test(html));
check('仲良し度が別々なことが書いてある', /助手ごとに別々/.test(text));
// 縦画面で見切れないよう、1人1行で並べてスクロールできること(2026-11-11 案9)
check('1人1行で並べる', /flex flex-col gap-2/.test(html));
check('はみ出す場合はスクロールできる', /overflow-y-auto/.test(html));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
