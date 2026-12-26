const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// きき加入の会話(既存プレイヤーへ1回だけ)を確認する。
//
// これは「ききが増える前から遊んでいた人」だけに、追加後の初回ログインで
// 一度だけ見せる会話。新しく始めた人は最初に助手を選ぶので出さない。
//
//   node tools/boot/kiki-intro-check.js
//
// とくに気をつけている点:
//   ・未閲覧フラグだけで判定しない(新しく始めた人も持っていないため)
//   ・会話を見ても、選んでいる助手・仲良し度を勝手に変えない
//   ・2人はもともと知り合い。呼び方は固定(みゅあ→ひめちん / きき→みゅあちん)で、
//     プレイヤー向けの親密度による呼び方は使わない
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const babel = require('@babel/core');
const { screenSource } = require(path.join(TOOLS_DIR, 'harness'));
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

// --- 台本 ---
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${assistantsSrc}\nglobalThis.__k={ASSISTANT_KIKI_INTRO,ASSISTANT_KIKI_INTRO_CALLS,ASSISTANTS,ASSISTANT_EXPRESSIONS,assistantFaceImage};`, ctx);
const { ASSISTANT_KIKI_INTRO: script, ASSISTANT_KIKI_INTRO_CALLS: calls, ASSISTANTS, ASSISTANT_EXPRESSIONS, assistantFaceImage } = ctx.__k;

check('会話の台本がデータで持たれている', Array.isArray(script) && script.length >= 6, `${script ? script.length : 0}件`);
check('発言者と表情と本文がそろっている',
  script.every(l => l.who && l.t && l.e && ASSISTANTS.some(a => a.id === l.who) && ASSISTANT_EXPRESSIONS.includes(l.e)));
check('みゅあとききの両方が話す',
  script.some(l => l.who === 'mua') && script.some(l => l.who === 'kiki'));
check('掛け合いになっている(同じ人が続けて話し続けない)', (() => {
  let run = 1, max = 1;
  for (let i = 1; i < script.length; i++) { run = script[i].who === script[i - 1].who ? run + 1 : 1; if (run > max) max = run; }
  return max <= 2;
})());
// ★呼び方は固定。ここが崩れると2人の関係性が変わってしまう
check('みゅあはききを「ひめちん」と呼ぶ',
  calls && calls.mua === 'ひめちん' && script.some(l => l.who === 'mua' && l.t.includes('ひめちん')));
check('ききはみゅあを「みゅあちん」と呼ぶ',
  calls && calls.kiki === 'みゅあちん' && script.some(l => l.who === 'kiki' && l.t.includes('みゅあちん')));
check('プレイヤーへの呼び方({name})は使わない', !script.some(l => l.t.includes('{name}')));
// 会話画面は 69-screen-home.jsx へ切り出したので、コンポーネント本体だけを見る
// (「次の画面のコメントまで」で切ると本体を丸ごと飲み込んでしまう)
check('画面側も呼び方の置き換えを通さない', (() => {
  const block = screenSource('HOME', 'KikiIntroOverlay');
  return block.includes('const script=(typeof ASSISTANT_KIKI_INTRO') && !block.includes('assistantSpeakText');
})());
check('初対面ではなく再会の空気になっている',
  script.some(l => /久しぶり|なんでここに|また|再会/.test(l.t)));
// 2026-12-22 社長「です、ますは絶対にでつ、まつになるよ」。前の決め「毎文にはしない」はやめた(赤ちゃん言葉は kiki-tone-check.js が見る)
check('ききの話し方が「でつ・まつ」になっている(「です・ます」が残っていない)', (() => {
  const k = script.filter(l => l.who === 'kiki');
  const soft = k.filter(l => /でつ|まつ|おはゆ/.test(l.t)).length;
  return soft >= 2 && !k.some(l => /です|ます(?!ぐ)/.test(l.t));
})(), (() => { const k = script.filter(l => l.who === 'kiki'); return `崩しあり ${k.filter(l => /でつ|まつ|おはゆ/.test(l.t)).length} / ${k.length}件`; })());
check('助手の変え方を会話の中で案内している',
  script.some(l => /プロフィール/.test(l.t)));
check('スマホで読める長さに収まっている',
  script.every(l => l.t.length <= 40), script.filter(l => l.t.length > 40).map(l => `${l.t.length}字`).join(', '));

// --- 発生条件 ---
check('専用の新しい保存キーで覚える',
  has("const KIKI_INTRO_SEEN_KEY = 'mh_kiki_intro_seen_v1';"));
// ★「フラグが無い＝既存プレイヤー」ではない。新しく始めた人も持っていない
check('未閲覧フラグだけでは判定しない(オンボーディング完了と合わせて見る)',
  has('if (wasOnboarded && kikiIntroSeen !== true) setKikiIntroStep(0);'));
check('新しく始めた人は見たことにして、あとから流れないようにする',
  has("else if (!wasOnboarded && kikiIntroSeen !== true) { try { await storeSet(KIKI_INTRO_SEEN_KEY, true, false); setKikiIntroSeenFlag(true); } catch {} }"));
check('助手選択を通ったら見たことにする',
  has('chooseAssistant(pick.id);markKikiIntroSeen();'));
check('見終わったら保存して、二度と自動再生しない',
  has('const markKikiIntroSeen = useCallback(() => {')
    && has('try { storeSet(KIKI_INTRO_SEEN_KEY, true, false); } catch {}'));
check('HOMEでだけ出す(案内やバトルに割り込まない)',
  has("{bootPhase==='GAME'&&gameState==='HOME'&&onboarded&&tutorialStep==null&&kikiIntroStep!=null&&(")
    && has('<KikiIntroOverlay'));
// 助手の登場イベントは今後も増えるので、並び全部ではなく
// 「チュートリアル中・きき加入中は出さない」ことだけを見る
check('アップデート通知と重ならない',
  /tutorialStep==null&&kikiIntroStep==null&&[a-zA-Z=&!]*updateGuideQueue\.length>0/.test(source));
// ★会話を見ただけで助手が変わったり、仲良し度が動いたりしてはいけない
// 「見たことにする」処理の中身だけを取り出す(次の関数まで含めて見ないようにする)
const markSeenBody = (() => {
  const head = 'const markKikiIntroSeen = useCallback(() => {';
  const at = source.indexOf(head);
  if (at < 0) return null;
  const end = source.indexOf('}, []);', at);
  return end > at ? source.slice(at, end) : null;
})();
check('「見たことにする」処理を取り出せる', !!markSeenBody);
check('会話を見ても助手を切り替えない',
  !!markSeenBody && !/chooseAssistant|setSelectedAssistantId|ASSISTANT_SELECTED_KEY/.test(markSeenBody));
check('会話を見ても仲良し度を動かさない',
  !!markSeenBody && !/addAssistantBond|setAssistantBonds|assistantBondKeyFor/.test(markSeenBody));

// --- 画面 ---
// 会話画面は KikiIntroOverlay として 69-screen-home.jsx にある。
// 関数の中身(props 宣言のうしろ〜閉じ括弧の手前)をそのまま描いて確かめる
const component = screenSource('HOME', 'KikiIntroOverlay');
const headEnd = component.indexOf('\n}) {\n');
const jsx = headEnd >= 0 ? component.slice(headEnd + '\n}) {\n'.length, component.lastIndexOf('\n}')) : '';
check('会話画面のJSXを切り出せる', jsx.length > 0);
if (jsx.length > 0) {
  const AssistantFace = ({ who, size, expression }) => React.createElement('img', {
    'data-face': who && who.id, 'data-size': size, 'data-expression': expression,
    alt: who && who.name, src: assistantFaceImage(who, expression),
  });
  const transformed = babel.transformSync(
    'const Screen = ({ kikiIntroStep, setKikiIntroStep,\n'
    + '  ASSISTANT_KIKI_INTRO, ASSISTANT_KIKI_INTRO_CALLS, ASSISTANT_LIST, assistantById, markKikiIntroSeen, AssistantFace }) => {\n'
    + jsx + '\n};\nmodule.exports = { Screen };',
    { presets: [[PRESET_REACT, { runtime: 'classic' }]], filename: 'kiki-intro-check.jsx' });
  const moduleScope = { exports: {} };
  // お話・お知らせの文は言葉の区切りの部品(21-assistant.jsx の bubbleWrap)を通して描く(2026-10-24)。ここでは文の中身だけを見るので、そのまま返す
  const BUBBLE_WRAP_STUB = 'const bubbleWrap = (t) => t, bubbleWrapStyle = () => undefined;\n'
  // お話の真ん中のモンスター(2026-10-27・21-assistant.jsx)。ここでは位置を測らず、絵の対応も空にしておく
  + 'const storyMeasureRef = () => undefined, STORY_MONSTER_ART = {}, withMonsterIdleArt = (id, art) => art;\n';
  // 紹介の窓は本物の部品(42-refresh-windows.jsx の AssistantIntroSheet)で描く
  const sheets = require('../ui/guide-sheet-for-check').guideSheets(React, { AssistantFace, ASSISTANT_LIST: ASSISTANTS, assistantById: (id) => ASSISTANTS.find(x => x.id === id) || ASSISTANTS[0] });
  new Function('module', 'exports', 'React', 'AssistantIntroSheet', BUBBLE_WRAP_STUB + transformed.code)(moduleScope, moduleScope.exports, React, sheets.AssistantIntroSheet);
  const seen = [];
  const render = (stepAt) => ReactDOMServer.renderToStaticMarkup(React.createElement(moduleScope.exports.Screen, {
    kikiIntroStep: stepAt, setKikiIntroStep: (v) => seen.push(v),
    ASSISTANT_KIKI_INTRO: script, ASSISTANT_KIKI_INTRO_CALLS: calls,
    ASSISTANT_LIST: ASSISTANTS, assistantById: (id) => ASSISTANTS.find(x => x.id === id) || ASSISTANTS[0],
    markKikiIntroSeen: () => {}, AssistantFace,
  }));
  const first = render(0);
  const text = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  check('会話画面が落ちずに描ける', first.length > 0);
  check('発言者の名前が出る', text(first).includes(ASSISTANTS.find(a => a.id === script[0].who).name));
  check('発言者に合わせた顔と表情が出る',
    first.includes(`data-face="${script[0].who}"`) && first.includes(`data-expression="${script[0].e}"`));
  // 顔を並べるのは、この台本に出てくる助手だけ(ここは みゅあ と きき の2人の会話)。
  // 全員を並べると、まだ登場していない助手までこの場面に映ってしまう
  check('話していないほうの助手も並ぶ(2人の会話だと分かる)',
    ['mua', 'kiki'].every(id => first.includes(`data-face="${id}"`)));
  check('この会話に出てこない助手は並ばない',
    ASSISTANTS.filter(w => !['mua', 'kiki'].includes(w.id)).every(w => !first.includes(`data-face="${w.id}"`)));
  check('タップで次へ進める(窓の外・窓の中・ボタン)', (() => {
    if (!/data-sheet-outside/.test(first) || !/次へ/.test(text(first))) return false;
    const go = []; const el = sheets.AssistantIntroSheet({ label: '', script, step: 0, onStep: (v) => go.push(v), onDone: () => go.push('done') });
    el.props.onClose(); el.props.children.props.onClick();
    const end = sheets.AssistantIntroSheet({ label: '', script, step: script.length - 1, onStep: (v) => go.push(v), onDone: () => go.push('done') }); end.props.onClose();
    return JSON.stringify(go) === '[1,1,"done"]';
  })());
  // 全ステップで、発言者の顔と本文が食い違わないこと
  check('どのセリフでも発言者と顔が一致する', script.every((l, i) => {
    const html = render(i);
    return html.includes(`data-face="${l.who}"`) && html.includes(`data-expression="${l.e}"`)
      && text(html).includes(l.t.replace(/\s+/g, ' '));
  }));
  const lastHtml = render(script.length - 1);
  check('最後は「閉じる」で終わる', /閉じる/.test(text(lastHtml)));
  check('進み具合が分かる', /1 \/ /.test(text(first)));
  // iPhone縦画面で見切れないための作り
  check('縦画面で見切れない作りになっている',
    // 高さ・送り・切り欠きの余白は、共通の窓(ModalSheet)と下に寄せる形(at-bottom)の CSS が受け持つ
    /const AssistantIntroSheet[\s\S]*?<ModalSheet place="bottom"/.test(source) && /\.mh-msheet-box\{[^}]*max-height:100%/.test(source) && /\.mh-msheet-bd\{[^}]*overflow-y:auto/.test(source)
      && /\.mh-msheet\.at-bottom\{[^}]*env\(safe-area-inset-top\)[^}]*env\(safe-area-inset-bottom\)/.test(source));
}

// --- イベントBGM ---
// 会話中はイベントBGMを鳴らし、終われば元の画面のBGMへ戻す。
// 「画面には出ていないのに曲だけ変わる」「イベントが終わっても曲が残る」を防ぐため、
// 表示条件と同じ判定を使っていること、依存へ入っていることまで見る。
check('会話中はイベントBGMを鳴らす', has('if (eventBgmScene) return bgmArrangementWithEventDefault(bgmArrangement, eventBgmScene);'));
// 行の文字列そのものを見ていたため、戻り値が BGM アレンジ設定から引く形へ変わったときに
// 探し物(`if (isGameOver) return 'gameOver';`)が見つからず、indexOf が -1 を返して
// 「イベントのほうが後ろ」と誤判定していた(2026-09-11)。
// 見たいのは戻り値の書き方ではなく「どちらの分岐が先にあるか」だけ。
check('イベントBGMは画面のBGMより先に決まる', (() => {
  const eventAt = source.search(/if \(eventBgmScene\) return\b/);
  const gameOverAt = source.search(/if \(isGameOver\) return\b/);
  return eventAt >= 0 && gameOverAt >= 0 && eventAt < gameOverAt;
})());
check('鳴らす条件は会話の表示条件と同じ',
  has("const kikiIntroPlaying = gameState === 'HOME' && onboarded && tutorialStep == null && kikiIntroStep != null;"));
check('イベントが終われば元の画面のBGMへ戻す(依存に入っている)',
  // 依存配列の**並びの末尾**を見ていたため、あとから項目が増えると落ちていた
  // (実際 mainHero?.id などが足されて落ちた)。見たいのは「入っているか」だけ。
  /\}, \[[^\]]*\beventBgmScene\b[^\]]*\]\);/.test(source)
  && /\}, \[[^\]]*\bbgmArrangement\b[^\]]*\]\);/.test(source));
check('曲はBGMアレンジの設定から引く(直接ファイル名を書かない)',
  /EVENT_BGM_SCENES = Object\.freeze\(\{[^}]*kiki_intro:'kikiIntro'/.test(source)
  && !/kikiIntroStep[\s\S]{0,400}bgm-event-0/.test(source));

// --- みゅあはききを「ひめちん」と呼ぶ(2026-10-05・ユーザー指摘「みゅあのききの呼び方が変わってた」) ---
// みゅあが話しているセリフ(who:'mua')に、「きき」「ききちゃん」など別の呼び方が混ざっていないこと。
// 告知のセリフ(助手ごとに分かれた台本の mua: [ ... ])も同じ。地の文(fxText)は台詞ではないので見ない(2026-11-23)。
{
  const lines = assistantsSrc.split('\n');
  const bad = [];
  lines.forEach((line, i) => { if (/who:\s*'mua'/.test(line) && /き き|きき|キキ/.test(line.replace(/fxText:\s*'[^']*'/g, '').replace(/ひめちん/g, ''))) bad.push(`${i + 1}行目`); });
  check('みゅあが話すセリフに「きき」の呼び方が混ざっていない(「ひめちん」にする)', bad.length === 0, bad.join(', '));
  // 告知の台本: mua: [ ... ] の中(次の助手の台本が始まるまで)
  const noticeBad = [];
  let inMua = false;
  lines.forEach((line, i) => {
    if (/^\s{4}mua:\s*\[/.test(line)) { inMua = true; return; }
    if (/^\s{4}(kiki|momosuke|dora|draken)\w*:\s*\[/.test(line) || /^\s{2}\w+:\s*\{/.test(line)) inMua = false;
    if (inMua && /きき|キキ/.test(line.replace(/ひめちん/g, '').replace(/^\s*\/\/.*$/, ''))) noticeBad.push(`${i + 1}行目`);
  });
  check('告知の台本でも、みゅあは「ひめちん」と呼ぶ', noticeBad.length === 0, noticeBad.join(', '));
}

// --- 更新履歴とヘルプ ---
check('更新履歴に書いてある', /加入会話|加入イベント/.test(changelogSrc));
check('ヘルプに書いてある', /ききが加わったときの会話/.test(helpSrc));
check('デバッグから再生できる', has('きき加入の会話を再生'));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
