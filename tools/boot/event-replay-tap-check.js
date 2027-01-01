require('./auto-seed').ownStories('イベント回想のお話を流して確かめる'); // お話の種を自動で入れない
const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// イベント会話(回想・本編)の「スキップ」が、実際のブラウザで押せるかを確かめる。
//
//   node tools/boot/event-replay-tap-check.js
//
// 2026-09-17・ユーザー報告「イベント中のスキップを押してもスキップ出来ない/次のセリフへ進むだけ」。
// 原因は当たり判定だった。会話の紙(パネル)を pointerEvents:'none' にして、
// ボタン列だけ 'auto' で切り抜いていたため、「スキップ」を押しても背面の
// “画面全体＝次へ”ボタンへ抜けてしまう端末があった。見た目は正しく、
// ソースを読んでも気づけない類なので、**実際に押して確かめる**検査を置く。
//
// 見るのは3つだけ。
//   ① スキップの位置の当たり判定が、スキップ自身であること(背面へ抜けていない)
//   ② 押したら会話が閉じること(1枚進むだけになっていない)
//   ③ 紙の本文をタップしたときは、これまでどおり1枚進むこと
//   ④ 光る演出(fx)の無い行でも、場面の説明(fxText)が出ること(2026-11-11 足した。
//      2026-11-05 #4568: fx の無い行の説明が、どのお話でも出ていなかった。表示の条件が fx だけだった)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const babel = require('@babel/core');
const PRESET_REACT = require.resolve('@babel/preset-react');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const assistantsSrc = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
const OUT = path.join(root, '.tmp-event-replay-tap');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

const START = '      {eventReplay!=null&&(()=>{';
const END = '      {dailyMasuAdvice&&(()=>{';
const from = source.indexOf(START);
const to = source.indexOf(END, from);
if (!(from >= 0 && to > from)) { console.log('NG: 再生画面のJSXを切り出せない'); process.exit(1); }
const replayBlock = source.slice(from, to);
// 説明のコメントにも同じ言葉が出るので、見るのは中身だけにする
const replayCode = replayBlock.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');

// --- ソースの決まりごと(実ブラウザが無い環境でもここまでは見る) ---
check('会話の紙はタップを受け取る側にしてある(pointerEvents:none で切り抜かない)',
  !/pointerEvents:'none'/.test(replayCode));
check('重なり順を z-index で明示している(描画順まかせにしない)',
  /pointerEvents:'auto',zIndex:1/.test(replayCode) && /pointerEvents:'auto',zIndex:2/.test(replayCode));
check('ボタンは紙の「どこでも次へ」を止めてから動く(stopPropagation)',
  /onClick=\{\(e\)=>\{e\.stopPropagation\(\);skip\(\);\}\}/.test(replayCode)
    && /onClick=\{\(e\)=>\{e\.stopPropagation\(\);next\(\);\}\}/.test(replayCode));

let playwright;
try { playwright = require('playwright'); }
catch { console.log('SKIP: playwright が入っていないので、実際に押す確認はできません'); process.exit(failed ? 1 : 0); }

const ctx = {};
vm.createContext(ctx);
ctx.JACK_ICON_IMG = 'images/raid/jack-icon.png';
vm.runInContext(`${assistantsSrc}\nglobalThis.__e={EVENT_REPLAYS};`, ctx);
const list = ctx.__e.EVENT_REPLAYS;
// いちばん長い会話(＝スキップを押したくなる会話)で見る
const target = list.slice().sort((a, b) => b.script.length - a.script.length)[0];

const app = `
const {useState}=React;
const FACE='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const AssistantFace=({who,size})=>React.createElement('img',{src:FACE,style:{width:size,height:size,borderRadius:8,background:'#334155'}});
const ASSISTANT_LIST=ASSISTANTS;
// ★画面は「公開フラグでふるいにかけた一覧」(eventReplayList)を通す。
//   定義していないと ReferenceError で描画ごと落ち、スキップのボタンも出ない
const eventReplayList=()=>EVENT_REPLAYS;
// ★台本に出てくる話し手は、助手に加えて登場人物(ジャックなど)もいる(2026-10-04)。
//   定義していないと ReferenceError で描画ごと落ち、スキップのボタンも出ない
//   (JACK_ICON_IMG は assistants.js 側で定義するので、ここでは宣言しない。二重にすると SyntaxError で画面が出ない)
const STORY_GUESTS=(typeof STORY_GUEST_SPEAKERS!=='undefined'?STORY_GUEST_SPEAKERS:[]);
const assistantById=(id)=>ASSISTANTS.find(x=>x.id===id)||STORY_GUESTS.find(x=>x.id===id)||ASSISTANTS[0];
const storyCastOf=(script)=>[...ASSISTANTS,...STORY_GUESTS].filter(who=>script.some(l=>l.who===who.id));
const normalizeAssistantBond=()=>({points:0});
const assistantBonds={},assistantCallStyles={};
const assistantSpeakText=(t)=>t; const assistantBondLevelOf=()=>1; const breederName='ブリーダー';
// あつの解放で台本の行を選ぶ(2026-10-23・eventScriptForPlayer は assistants.js にある)。ここでは見たお話なし
const rhythmEventStorySeen=[];
const RHYTHM_EVENT_STORY_IDS=[${JSON.stringify(target.id)}];
window.__seen=[]; const markRhythmEventStorySeen=(id)=>{window.__seen.push(id);};
const markMomosukeIntroSeen=()=>{};
// ★難易度 HELL のお話(2026-10-11 #2749)。スキップ・最後まで見たときに event.id と比べるので、定義していないと
//   ReferenceError でスキップが効かなくなる(会話が閉じない)。ここでは比べられれば足りる
const RHYTHM_HELL_STORY_ID='rhythm_hell_story';
const markRhythmHellStorySeen=()=>{}; const markTacticsIntroSeen=()=>{};
const ASSISTANT_CHAT_STORY_ID='assistant_chat_story'; const markAssistantChatStorySeen=()=>{};
const TACTICS_TYPES_STORY_ID='tactics_types'; const markTacticsTypesStorySeen=()=>{};
const setRhythmHellGuide=()=>{}; const setShowDebugStoryList=()=>{}; const setShowEventReplayList=()=>{};
// ★MFバトルカードのはじまり(2026-10-24 #3452)。スキップ・最後まで見たときに event.id と比べて「見た」にするので、
//   定義していないと ReferenceError でスキップが効かなくなる(会話が閉じない)。ここでは比べられれば足りる
const CARD_BATTLE_INTRO_STORY_ID='card_battle_intro'; const markCardBattleIntroSeen=()=>{};
const MONSUC_BETA_EP2_STORY_ID='monsuc_beta_ep2'; const markMonsucStorySkip=()=>{}; const assistantLifeSuccessOpen=()=>false;
// ハロウィン・ナイトの終章の流し直し(2026-11-01・35-raid-jack.jsx)。本体では定義済み。この切り出しの中だけ仮に置く
const RAID_JACK_ENDING_CLEARED_ID='raid_jack_ending_cleared'; const RAID_JACK_ENDING_NOTCLEARED_ID='raid_jack_ending_notcleared'; const markRaidJackEndingReplayed=()=>{};
// ★レジェンドブリーダー優待パスのお話(2026-11-05 #4597・17-release-changelog-login-missions.jsx)。スキップ・最後まで見たときに event.id と比べて
//   「見た」にするので、定義していないと ReferenceError でスキップが効かなくなる(会話が閉じない)。ここでは比べられれば足りる
const LEGEND_BREEDER_PASS_STORY_ID='legend_breeder_pass'; const markLegendPassSeen=()=>{};
// ★ビートマスターへの招待状(2026-11-30・同じ作り)。比べられれば足りる
const BEAT_RANK_PASS_STORY_ID='beat_rank_pass'; const markBeatRankPassSeen=()=>{};
// ★お正月のお話(2026-12-28)。このお話だけ見た目が別の部品なので、本物(17-newyear-omikuji-core.jsx・82-newyear-omikuji.jsx)を下でそのまま入れる
const storyBaseWho=(id)=>id; const setNewyearScreen=()=>{}; const windowOnTop=(n)=>n; const JA_WRAP_STYLE=undefined; const Audio_={fgSe:{}}; const STORY_SCENE_IMAGES={}; const NEWYEAR_COSTUME_EXPRESSIONS={};
// ★お話の文は言葉の区切りの部品(21-assistant.jsx の bubbleWrap)を通して描く(2026-10-24)。定義していないと ReferenceError で描画ごと落ちる。
//   ここでは押せる場所を見るので、文はそのまま返せば足りる
const bubbleWrap=(t)=>t; const bubbleWrapStyle=()=>undefined;
const jaWrap=(t)=>t; const JA_LABEL_STYLE=undefined;
${(source.match(/const StoryTitleLine = [\s\S]*?\n\);\n/)||[''])[0]}
${source.match(/const StoryFitLine = [\s\S]*?\n\};\n/)[0]}
// お話の真ん中のモンスター(2026-10-27・21-assistant.jsx)。ここでは位置を測らず、絵の対応も空にしておく(定義していないと描画ごと落ちる)
const storyMeasureRef=()=>undefined; const STORY_MONSTER_ART={}; const withMonsterIdleArt=(id,art)=>art;
${['17-newyear-omikuji-core.jsx','82-newyear-omikuji.jsx'].map((f)=>fs.readFileSync(path.join(root,'monster-hero/src/parts',f),'utf8')).join('\n')}
function Screen(){
  const [eventReplay,setEventReplay]=useState(window.__init||{id:${JSON.stringify(target.id)},step:0,live:true});
  window.__state=eventReplay;
  return (<>
${replayBlock}
</>);
}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(Screen));
`;
const code = babel.transformSync(app, { presets: [[PRESET_REACT, { runtime: 'classic' }]], filename: 'tap.jsx' }).code;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'app.js'), code);
fs.writeFileSync(path.join(OUT, 'assistants.js'), `var JACK_ICON_IMG='images/raid/jack-icon.png';\n${assistantsSrc}\n;window.EVENT_REPLAYS=EVENT_REPLAYS;window.ASSISTANTS=ASSISTANTS;window.STORY_GUEST_SPEAKERS=STORY_GUEST_SPEAKERS;`);
fs.writeFileSync(path.join(OUT, 'style.css'), `${fs.readFileSync(path.join(root, 'monster-hero/tailwind.css'), 'utf8')}\nhtml,body{margin:0;background:#020617}`);
fs.copyFileSync(path.join(root, 'monster-hero/vendor/react.production.min.js'), path.join(OUT, 'react.js'));
fs.copyFileSync(path.join(root, 'monster-hero/vendor/react-dom.production.min.js'), path.join(OUT, 'react-dom.js'));
fs.writeFileSync(path.join(OUT, 'index.html'),
  `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="style.css"></head><body><div id="root"></div>
<script src="react.js"></script><script src="react-dom.js"></script><script src="assistants.js"></script><script src="app.js"></script></body></html>`);

const skipBox = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => (x.textContent || '').trim() === 'スキップ');
  if (!b) return null;
  const r = b.getBoundingClientRect();
  const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
  const hit = document.elementFromPoint(x, y);
  return { x, y, isSelf: hit === b || b.contains(hit), hitText: hit ? (hit.getAttribute('aria-label') || (hit.textContent || '').trim().slice(0, 12)) : 'なし' };
});

(async () => {
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    // 実機に近い形(タッチのある小さめの画面)で見る
    for (const [w, h] of [[360, 640], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
      await page.goto(`file://${path.join(OUT, 'index.html')}`);
      await page.evaluate(() => document.documentElement.style.setProperty('--mh-vh', `${window.innerHeight}px`));
      await page.waitForTimeout(300);

      const box = await skipBox(page);
      check(`${w}x${h}: スキップの当たり判定がスキップ自身になっている`,
        !!box && box.isSelf, box ? `いちばん上にあるのは「${box.hitText}」` : 'スキップが無い');

      // ③ 紙の本文をタップ → 1枚進む(これまでどおり)
      const body = await page.evaluate(() => {
        const p = [...document.querySelectorAll('[role="dialog"] p')].find(x => /\d+ \/ \d+/.test(x.textContent || ''));
        const r = (p || document.querySelector('[role="dialog"] > div:last-child')).getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      });
      await page.touchscreen.tap(body.x, body.y);
      await page.waitForTimeout(200);
      const afterBody = await page.evaluate(() => window.__state && window.__state.step);
      check(`${w}x${h}: 本文をタップすると1枚進む`, afterBody === 1, `step=${afterBody}`);

      // ② スキップを押す → 会話が閉じる(進むだけになっていない)
      const box2 = await skipBox(page);
      if (box2) await page.touchscreen.tap(box2.x, box2.y);
      await page.waitForTimeout(250);
      const after = await page.evaluate(() => ({ state: window.__state, seen: window.__seen, dialogs: document.querySelectorAll('[role="dialog"]').length }));
      check(`${w}x${h}: スキップを押すと会話が閉じる`, after.state === null && after.dialogs === 0,
        after.state ? `${after.state.step + 1}枚目のまま` : `残り${after.dialogs}枚`);
      check(`${w}x${h}: 本編で飛ばしたぶんは「見た」として残る`,
        Array.isArray(after.seen) && after.seen.includes(target.id), JSON.stringify(after.seen));
      await page.close();
    }
    // ④ 光る演出(fx)の無い行の、場面の説明(fxText)。そういう行をお話から探して、その行を開いて見る
    //   あつ・きゅうこの出し分けの印がある行は、遊ぶ人の台本では行の番号がずれるので選ばない(2026-11-22 あつとみゅあの歌のお話で空振りした)
    // ほかのお話から1本と、見た目が別の部品のお正月のお話(2026-12-28)から1本。両方とも、見張る相手がいなければ落とす
    const pickFxOnly = (evs) => {
      // あつの出し分け(atsu:'with'/'without')の行より後ろは、表示のときに行が抜かれて番号がずれるので選ばない(2026-11-21 えるびんの歌のお話で当たった)
      for (const ev of evs) { const i = ev.script.findIndex((l, k) => k > 0 && l.fxText && !l.fx && !l.stage && !l.monsters && !l.bg && !l.atsu && !l.kyuko && !l.atsuJoin && !l.cardCup && !ev.script.slice(0, k + 1).some((x) => x && x.atsu)); if (i > 0) return { id: ev.id, step: i, text: ev.script[i].fxText }; }
      return null;
    };
    for (const [name, evs] of [['ほかのお話', list.filter((x) => x.id !== 'newyear_2027')], ['お正月のお話', list.filter((x) => x.id === 'newyear_2027')]]) {
      const fxOnly = pickFxOnly(evs);
      check(`④ 光る演出の無い行に、場面の説明を書いたお話がある(${name}・見張る相手がいる)`, !!fxOnly);
      if (!fxOnly) continue;
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      await page.addInitScript((init) => { window.__init = init; }, { id: fxOnly.id, step: fxOnly.step, live: false });
      await page.goto(`file://${path.join(OUT, 'index.html')}`);
      await page.evaluate(() => document.documentElement.style.setProperty('--mh-vh', `${window.innerHeight}px`));
      const shown = await page.waitForFunction((sel) => { const b = document.querySelector(sel); return b && (b.textContent || '').trim(); }, name === 'お正月のお話' ? '[data-event-story] [data-newyear-line]' : '[data-story-banner]', { timeout: 5000 }).then(h => h.jsonValue()).catch(() => '');
      check(`④ 光る演出の無い行でも、場面の説明が出る(${fxOnly.id} の${fxOnly.step + 1}枚目)`, shown && shown.includes(fxOnly.text.slice(0, 8)), shown ? `出た文: ${shown.slice(0, 40)}` : '説明が出ない');
      await page.close();
    }
  } finally {
    await browser.close();
    fs.rmSync(OUT, { recursive: true, force: true });
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
