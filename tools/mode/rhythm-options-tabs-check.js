const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// モンビーのオプション画面が「1画面に収まる・押す場所が小さくなっていない」かを見る。
//
//   node tools/mode/rhythm-options-tabs-check.js
//
// 【なぜ要るか】
// 実機の指摘(2026-09-13)
//   「下にどんどん伸びていって使いづらい / 1画面に収まるようにして、いじりたいやつは
//     タップしたら詳細変えれるとかにしたほうがいい」
//   そのあと実際の音ゲーの画面を示して「オプションはこういうのを参考にしたい」。
//
// 参考の形（上のタブで3つに分ける／1項目=1枠／数値は粗細4つのボタン）は、
// 項目を足すときに**次の3つで静かに崩れる**。
//   ① タブを通さず直に置く       → また1本の長い列に戻る
//   ② 説明を畳まずに出す         → 枠が伸びて、参考の形の「見渡せる」が消える
//   ③ 押す場所を小さくして詰める → 入る量は増えるが、押しにくくなる
// どれも画面はふつうに動いてしまうので、ここで機械的に拾う。
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(TOOLS_DIR, '..');
const web = path.join(root, 'monster-hero');
const game = fs.readFileSync(path.join(web, 'src/game-system.jsx'), 'utf8');
const data = fs.readFileSync(path.join(web, 'data/rhythm-mode.js'), 'utf8');
const tailwind = fs.readFileSync(path.join(web, 'tailwind.css'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const grab = (from, to) => {
  const i = game.indexOf(from);
  const j = game.indexOf(to, i);
  return i >= 0 && j > i ? game.slice(i, j) : '';
};
const options = grab('const RhythmOptions=({', // 引数は足されることがある(2026-12-19 soloOptionsSkin)ので頭だけで探す
   '\n// モンスターノーツ用のマスモン設定');

// ---- タブ ----
check('オプションの本体が取り出せている', options.length > 0);
// 2026-10-13 社長の選択「案1 タブ4つ+よく触るものを上」で4つに(id は前のまま+display)
check('上のタブで4つに分けている(演奏・表示・音・軽さ・演出)',
  /const RHYTHM_OPTION_TABS=Object\.freeze\(\[\['live','演奏'\],\['display','表示'\],\['volume','音'\],\['system','軽さ・演出'\]\]\)/.test(game)
  && /const \[tab,setTab\]=useState\('live'\);/.test(options));
check('タブは押せるボタンで、いま見ているものが分かる',
  /data-rhythm-options-tab=\{id\} aria-pressed=\{tab===id\}/.test(options)
  && options.includes("${wide?'min-h-[38px]':'min-h-[44px]'}"));
// 【2026-09-13・ユーザー指摘】縦横ボタンで横にしたオプション画面が「明らかにみづらい」。
// ★モンビーの横画面は**端末を回していない**。器を transform:rotate(90deg) で回している
//   だけなので、CSSの landscape: (＝@media (orientation:landscape)) は縦のままと答える。
//   横向け指定を landscape: で書くと、縦横ボタンで回したときに**1つも当たらない**。
//   実際にそうなっていて、横倒しの画面に1項目だけが並ぶ形になっていた。
// ★なので向きはJSで決める(orientationIsLandscape が端末の向きと自前回転の両方を見る)。
check('向きはJSで決める(CSSの landscape: に頼らない)',
  /const \[wide,setWide\]=useState\(\(\)=>orientationIsLandscape\(\)\);/.test(options)
  && options.includes('RHYTHM_VIEW_ROTATION.subscribe(onChange)')
  // 縦横ボタンで回しても当たるよう、オプション画面には landscape: を1つも残さない
  && !options.split('\n').filter(line => !line.trim().startsWith('//') && !line.trim().startsWith('*')).join('\n').includes('landscape:'));
check('横向きでは見出しとタブを1行に並べる',
  options.includes("data-rhythm-options-bar className={`z-10 shrink-0 border-b border-cyan-400/15 bg-slate-950/95 ${wide?'flex items-center gap-3':''}`}")
  && /data-rhythm-options-tabs className=\{`grid shrink-0 grid-cols-4 px-3 \$\{wide\?'min-w-0 flex-1/.test(options));
check('横向きでは中身を3列に並べる',
  // 2026-11 に横の列を上そろえ(items-start)にした。3列のままであることを見る
  // 2026-12-06 縦は1列の一覧(行の間に細い線)に替えた。横の3列は同じ
  // 2026-12-23 多くて3列・1列が195pxに足りない小さい画面だけ2列。画面に出た列の数は rhythm-multi-layout-check.js が測る
  options.includes("const grid=wide?'grid grid-cols-[repeat(auto-fit,minmax(max(195px,33%_-_5px),1fr))] items-start gap-2':'grid grid-cols-1 divide-y divide-white/10';"));
// 横向きは高さが390pxしかない。高さを食うものは出さない・詰める
check('横向きでは高さを食うものを省く(説明・スライダー・外枠・見出し)',
  // 2026-12-06 説明は「?」で開く形になった。横は一言(hint)を出さない
  options.includes("{hint&&!wide&&<small")
  // スライダーは横向きでは省く。判定ラインの位置の行だけは slider:true で横向きでも出す(2026-10-14 社長「−/+とスライダーの両方で」)
  && options.includes('{(!wide||slider)&&<input type="range" data-rhythm-option-slider={key}')
  && /const card=wide\?'':'rounded-2xl/.test(options)
  && options.includes('{!wide&&<h3 className={head}>見え方</h3>}')
  && options.includes('{!wide&&<h3 className={favHead}>よく触る設定</h3>}'));
// 2026-12-06 社長「モンビーのオプション画面も正直みにくいしつかいづらい」で、1項目=帯つきの箱 → 行の一覧に替えた。
// 行は「題(左)・?(右)・一言・操作」の順を1か所(field)で組む。入/切はランプの札(ON/OFF の字は書かない)
check('項目は1か所(field)で、題・一言・操作の順に組む',
  /const field=\(title,control,description=null,\{full=false(?:,wideFull=false)?(?:,extra=null)?\}=\{\}\)=>/.test(options)
  && options.includes('data-rhythm-option-field')
  && options.includes('data-rhythm-option-title')
  && options.includes('RHYTHM_OPTION_HINTS[title]'));
check('入/切はランプの札で、ON/OFF の字を書かない',
  options.includes('className={`mhg-tag lamp') && options.includes('data-rhythm-option-onoff={key} role="switch"')
  && !/\[\[true,'ON'\],\[false,'OFF'\]\]/.test(options));
check('説明は「?」で開く(消してはいない)',
  options.includes('data-rhythm-option-help-open aria-expanded={open}')
  && options.includes('<div data-rhythm-option-help')
  && /\{typeof description==='string'\?jaWrap\(description\):description\}/.test(options));
check('選択肢は、選んでいる物が何をするかを1行で添える(重さに関わる物)',
  options.includes('data-rhythm-option-choice-hint={key}')
  && ['frameRateMode', 'renderQuality', 'noteDrawMode', 'effectAmount'].every(k => new RegExp(`RHYTHM_OPTION_CHOICE_HINTS = Object\\.freeze\\(\\{[\\s\\S]*?\\b${k}:\\{`).test(game)));

// ---- 数値は粗く/細かくの4つ ----
check('数値は粗く動かす／細かく動かすの4つのボタンで変えられる',
  /const stepper=\(key,min,max,step,\{fine=step,coarse=step\*10/.test(options)
  && options.includes('data-rhythm-option-nudge={`${key}${sign(amount)}`}')
  && options.includes('rhythmNudgeOptionValue(value,min,max,step,amount)'));
// 押す場所は44px以上。字を詰めて入る量を増やさない(2026-09-05の指示がここでも効く)
const withoutSummaries = options.split('\n').filter(line => !line.includes('<summary')).join('\n');
// 縦向きは44px。横向き(wide)だけは38pxまで許す — 画面の高さが390pxしかなく、
// 44pxのままだと3行目が入らない。横向きは横幅が広いので指は届きやすい。
const portraitOnly = withoutSummaries.replace(/wide\?'min-h-\[\d+px\][^']*':/g, '');
const portraitTargets = [...portraitOnly.matchAll(/min-h-\[(\d+)px\]/g)].map(m => Number(m[1])).filter(px => px < 44);
const anyTargets = [...withoutSummaries.matchAll(/min-h-\[(\d+)px\]/g)].map(m => Number(m[1])).filter(px => px < 38);
check('縦向きの押す場所が44pxより小さくなっていない', portraitTargets.length === 0,
  portraitTargets.length ? `小さいもの: ${portraitTargets.join(', ')}px` : '');
check('横向きでも38pxより小さくしていない', anyTargets.length === 0,
  anyTargets.length ? `小さいもの: ${anyTargets.join(', ')}px` : '');

// ---- 選択肢の名前は1か所だけ ----
// ボタンの名前が2か所に書かれていると、片方だけ直して必ずずれる。
const LABEL_SETS = [
  ['RHYTHM_MONSTER_EFFECT_LABELS', 'RHYTHM_MONSTER_EFFECT_LEVELS'],
  ['RHYTHM_LANE_GLOW_LABELS', 'RHYTHM_LANE_GLOW_LEVELS'],
  ['RHYTHM_EFFECT_LABELS', 'RHYTHM_EFFECT_LEVELS'],
  ['RHYTHM_SIDE_MONSTER_OPACITY_LABELS', 'RHYTHM_SIDE_MONSTER_OPACITIES'],
  ['RHYTHM_SIDE_MONSTER_MOTION_LABELS', 'RHYTHM_SIDE_MONSTER_MOTIONS'],
  ['RHYTHM_COMBO_POSITION_LABELS', 'RHYTHM_COMBO_POSITIONS'],
];
const idsOf = name => {
  const re = new RegExp(`const ${name} *= *Object\\.freeze\\(([\\s\\S]*?)\\);`);
  const m = game.match(re) || data.match(re);
  if (!m) return null;
  const derived = m[1].match(/^([A-Z_]+)\.map\(\(\[id\]\)=>id\)$/);
  if (derived) return idsOf(derived[1]);
  return [...m[1].matchAll(/'([A-Z_]+)'/g)].map(x => x[1]);
};
for (const [labels, levels] of LABEL_SETS) {
  const a = idsOf(labels), b = idsOf(levels);
  const same = a && b && a.length === b.length && a.every(id => b.includes(id));
  check(`${labels} の中身が ${levels} と同じ`, !!same,
    same ? a.join('/') : `名前側 ${a ? a.join('/') : 'なし'} / 値側 ${b ? b.join('/') : 'なし'}`);
}
check('選択肢のボタンは名前の定数を渡している',
  LABEL_SETS.every(([labels]) => options.includes(`,${labels})`)));

// ---- 画面から変えられる設定が、どこかのタブに置いてあるか ----
// 置き忘れると「保存はされるのに変える場所が無い」設定ができる。
// multiLightLook と multiLook(対戦の演出の段階)はオプションではなく、みんなで対戦の難易度えらびの画面で切り替える(77-screen-rhythm-multi.jsx)
// roadDepth(道の奥行き)は 2026-10-27 社長「もとの見た目に直して」で画面から外した(#4091)。選んだ人の保存値は消さずに残すだけで、どこからも使わない
const SCREENLESS = new Set(['displayTimingOffsetMs', 'judgmentTextPosition', 'holdSlideOpacity', 'livePartnerVisible', 'multiLightLook', 'multiLook', 'modeSelectArt', 'modeSelectComment', 'roadDepth', 'skyRise']); // skyRise は r1119-146 で画面から外した(skyRiseType へ分けた)。保存値は読み直すだけ
const defaults = grab('const DEFAULT_RHYTHM_SETTINGS = Object.freeze({', '});');
const settingKeys = [...defaults.matchAll(/(?:^|[\s{,])([a-zA-Z][a-zA-Z0-9]*)\s*:/g)].map(m => m[1]);
// fx(演出を1つずつ選ぶ・2026-11-01)は項目の一覧 RHYTHM_FX_ITEMS を「軽さ・演出」タブに並べて変える
const placed = key => key === 'fx' ? options.includes('.map(fxField)') : options.includes(`'${key}'`);
const missing = settingKeys.filter(key => !SCREENLESS.has(key) && !placed(key));
check('画面から変えられる設定は、どれかのタブに置いてある', settingKeys.length > 0 && missing.length === 0,
  missing.length ? `置き場所が無い: ${missing.join(', ')}` : `${settingKeys.filter(k => !SCREENLESS.has(k)).length}件`);

// ---- 実際に開いて、1つのタブが1画面に収まるか測る ----
// クラスはソースから取り出して組むので、見た目を詰め直したら測り直しになる。
const classOf = re => { const m = options.match(re); return m ? m[1] : ''; };
const cardClass = classOf(/const card=wide\?'':'([^']+)'/);
const headClass = classOf(/const head='([^']+)'/);
const labelClass = classOf(/const label='([^']+)'/);
const fieldClass = 'rounded-xl border border-cyan-400/20 bg-slate-950/55 p-2.5';
const tabClass = 'min-h-[44px] rounded-xl border text-[13px] font-black';

(async () => {
  check('枠のクラスをソースから取り出せている', !!(cardClass && headClass && labelClass && fieldClass));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const field = (title, control, wide) => `<div class="${wide ? 'col-span-2' : ''} ${fieldClass}">
      <p class="mb-2 rounded-lg bg-cyan-700/70 px-2 py-1 text-center ${labelClass}">${title}</p>${control}
      <details class="mt-2"><summary class="min-h-[24px] list-none text-[10px] font-black leading-[24px] text-cyan-300/90">▸ 詳しく</summary></details></div>`;
    const stepperCols = classOf(/className="(grid grid-cols-\[[^"]*?\]) items-center gap-1"/) || 'grid grid-cols-3';
    const stepper = value => `<div class="space-y-1.5"><div class="${stepperCols} items-center gap-1">
      ${['-10', '-1', value, '+1', '+10'].map((t, i) => i === 2
        ? `<output class="min-h-[46px] rounded-lg border border-cyan-400/40 bg-slate-950 px-1 text-center text-[13px] font-black leading-[46px] tabular-nums">${t}</output>`
        : `<button class="min-h-[46px] rounded-xl border border-white/15 bg-slate-800 px-0.5 text-[11px] font-black tabular-nums text-slate-100">${t}</button>`).join('')}
      </div><input type="range" class="h-3 w-full appearance-none rounded-full border border-white/15 bg-slate-950"></div>`;
    const onoff = `<div class="grid grid-cols-2 gap-1">${['ON', 'OFF'].map(t => `<button class="min-h-[44px] rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black">${t}</button>`).join('')}</div>`;
    // いちばん項目の多い「音量」タブで測る(ここが収まれば、数の少ないタブも収まる)
    const body = `<div class="grid grid-cols-2 gap-2.5">
      ${field('BGM音量', stepper('100'), true)}${field('タップ音量', stepper('70'), true)}
      ${field('タップ音', onoff)}<div class="grid gap-2"><button class="min-h-[44px] rounded-xl bg-indigo-700 text-[12px] font-black">♪ BGM試聴</button><button class="min-h-[44px] rounded-xl bg-fuchsia-700 text-[12px] font-black">タップ音試聴</button></div>
    </div>`;
    await page.setContent(`<!doctype html><html><head><style>${tailwind}</style></head>
      <body style="margin:0"><main class="flex min-h-0 flex-col overflow-hidden bg-slate-950 text-white" style="height:844px">
      <header class="z-10 flex shrink-0 items-center gap-2 border-b border-cyan-400/15 bg-slate-950/95 px-3 py-2"><button class="min-h-[44px] min-w-[44px]">←</button><div><small class="block text-[8px] font-black tracking-[0.2em] text-cyan-300">MONBEAT</small><h2 class="text-base font-black">⚙️ オプション</h2></div></header>
      <nav class="z-10 grid shrink-0 grid-cols-3 gap-2 border-b border-cyan-400/15 bg-slate-950/95 px-3 pb-2 pt-2">${['ライブ', '音量', 'システム'].map(t => `<button class="relative ${tabClass} border-white/15 bg-slate-800 text-slate-300">${t}</button>`).join('')}</nav>
      <div id="scroll" class="flex-1 min-h-0 overflow-y-auto px-3 pb-5 pt-3"><div id="stack" class="space-y-4">
      <section class="${cardClass}"><h3 class="${headClass}">🔊 音量</h3><div class="mt-3">${body}</div>
      <details class="mt-3"><summary class="min-h-[24px] list-none text-[10px] font-black leading-[24px] text-cyan-300/90">▸ 音量について詳しく</summary></details></section>
      <p class="rounded-xl border border-cyan-400/25 bg-cyan-950/25 px-3 py-2 text-[10px] leading-relaxed text-cyan-100">判定を甘くする設定ではありません。端末ごとの見え方・音量・タイミングを調整する項目です。</p>
      </div></div>
      <footer class="z-20 shrink-0 border-t border-cyan-400/25 bg-slate-950/98 px-3 pt-2" style="padding-bottom:.5rem"><div class="grid grid-cols-[.9fr_1.1fr] gap-3"><button class="min-h-[52px] rounded-xl border border-white/20 bg-slate-800 px-2 text-[12px] font-black">最初の設定に戻す</button><button class="min-h-[52px] rounded-xl bg-amber-600 px-3 font-black">保存</button></div></footer>
      </main></body></html>`, { waitUntil: 'load' });
    const box = await page.evaluate(() => {
      const scroll = document.getElementById('scroll'), stack = document.getElementById('stack');
      return { view: scroll.clientHeight, content: stack.scrollHeight };
    });
    check('390×844の端末で、音量タブが1画面に収まる(縦スクロールが出ない)',
      box.content <= box.view, `中身 ${box.content}px / 画面 ${box.view}px`);
  } finally {
    await browser.close();
  }
  console.log(failed === 0 ? '\nすべてOK' : `\n${failed}件のNGがあります`);
  process.exit(failed === 0 ? 0 : 1);
})();
