#!/usr/bin/env node
// 判定ラインの高さを設定で動かせること(2026-09-13・ユーザー依頼
//   「タップする判定ラインの位置をオプションでいじれるようにしたい / 下過ぎて使いづらいという声があり」)
// を確かめる。
//
//   python3 tools/serve.py を起動した状態で
//   node tools/mode/rhythm-judgment-line-height-check.js
//
// ★動かしてよいのは「置き場所」だけ。判定の窓(秒数)・スコア・譜面は1つも変えない。
//   ノーツが流れ着く先は measureTravel が**ラインを実測**して決めるので、
//   CSSの変数を動かすだけでノーツも判定もついてくる。そこを実ブラウザで測る。
const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(__dirname,'..','..'),PORT=9197;
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const game=fs.readFileSync(path.join(ROOT,'monster-hero/src/game-system.jsx'),'utf8');
const data=fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8');

// ---- 保存のしかた(CLAUDE.md ⑦) ----
// 既定は2026-09-26に12→20へ上げた(ユーザー指示「奥行きの違いが気になる」。判定ラインの下にも道が続く見え方)。
// 保存してある値は書き換えない(前から遊んでいる人は選んでいた高さのまま)。
ok('新しいキーを足しただけで、既存のキーは触っていない(既定は20)',
  /DEFAULT_RHYTHM_SETTINGS = Object\.freeze\(\{[\s\S]{0,900}judgmentLineHeight:20/.test(game));
ok('保存値が無い・壊れているときは既定(12＝これまでの位置)へ倒れる',
  /judgmentLineHeight:rhythmFiniteStep\(source\.judgmentLineHeight,RHYTHM_JUDGMENT_LINE_HEIGHT_MIN,RHYTHM_JUDGMENT_LINE_HEIGHT_MAX,RHYTHM_JUDGMENT_LINE_HEIGHT_STEP,DEFAULT_RHYTHM_SETTINGS\.judgmentLineHeight\)/.test(game));
// 2026-10-14 社長「調整範囲もっと広げないと意味ない」で 32→50 へ広げた(#2983)。50でも線の中心は見張りの区切り(高さの45%)より下に残る
ok('上限は50%。これを超えると「まだ形が決まっていない」の見張りとぶつかる',
  /RHYTHM_JUDGMENT_LINE_HEIGHT_MAX = 50/.test(game)
  &&/lineCenter>areaRect\.top\+areaRect\.height\*0\.45/.test(game));

// ---- 置き場所だけを動かす ----
ok('ライン・弾ける光・判定文字が同じ変数を見る',
  game.includes("bottom:'var(--mh-judgment-line-bottom,12%)'")
  // 地上の判定の文字は、既定(今の位置)が判定線の38px上。デバッグの切り替え(#2849 RHYTHM_JUDGE_TEXT_POS)の案A・Cは同じ変数から26%上。どちらも同じ変数を基準にする
  // 2026-12-05 r1205-066 ②-1: 空中の無い譜面は判定線の18%上(来るノーツを隠さない)。空中のある譜面は今までどおり38px上
  &&game.includes("'calc(var(--mh-judgment-line-bottom,12%) + 26%)':!skyChart?'calc(var(--mh-judgment-line-bottom,12%) + 18%)':'calc(var(--mh-judgment-line-bottom,12%) + 38px)'")
  // 弾ける光は、空中のノーツのときだけ空中の判定線まで持ち上げる(--rhythm-hit-lift・地上は0%)。基準の変数は同じ
  &&data.includes('[data-rhythm-hit-effect]{position:absolute;bottom:calc(var(--mh-judgment-line-bottom,12%) + var(--rhythm-hit-lift,0%));'));
// 2026-10-11 社長「地上は今まで通り、空中は地上と同じ仕組みを空中版の位置にする」:
// 空中のノーツの判定の文字は、同じ変数から空中の判定線(RHYTHM_SKY_LIFT.ratio ぶん上)を基準に出す。空中のある譜面だけ地上の文字を下へ小さく出していた形は残さない。
// 2026-10-12 社長の決定(#2833): 既定は空中の線のすぐ下(64px 下・来るノーツに重ならない)。前の位置(38px 上)はデバッグの切り替え RHYTHM_HELL_SKY_TEXT の above
ok('空中の判定の文字は、同じ変数から空中の判定線を基準に出る(既定は線のすぐ下・地上の文字はふつうの位置のまま)',
  game.includes('data-rhythm-sky-judgment-display')
  &&game.includes("bottom:`calc(var(--mh-judgment-line-bottom,12%) + ${(RHYTHM_SKY_LIFT.ratio*100).toFixed(2)}% ${RHYTHM_HELL_SKY_TEXT.id==='below'?'- 64px':'+ 38px'})`")
  &&!game.includes("calc(var(--mh-judgment-line-bottom,12%) - 64px)")
  // 小さく出す形(scale(.78))は、演奏の画面の中だけで見る。本体全体で見ると、ほかの画面の動き(ビートクエストの跳ぶ動き)に同じ字があるだけで落ちた(2026-12-22 #10567)
  &&!fs.readFileSync(path.join(__dirname,'..','..','monster-hero/src/parts/30-rhythm-play.jsx'),'utf8').includes("scale(.78)"));
// 2026-10-12 fecc71c(#2926・HELL のオプション)で、実測した値をいったん lineRatio に入れ、動いたときに空中の線を描き直す形になった。
// 書き方が変わっても「準備ができたときだけ、実測した線の中心の比を set へ渡す」ことは同じなので、その形を見る(.88 の決めうちが戻っていないことも見る)
const lineSet=game.match(/if\(ready\)\{const lineRatio=\(lineRect\.top-areaRect\.top\+lineRect\.height\/2\)\/areaRect\.height[^;]*;\s*RHYTHM_JUDGMENT_LINE_Y\.set\(lineRatio\);/);
ok('追従(HOLD/SLIDE)は、決めうちの.88ではなく実測した位置を見る',
  data.includes('rect.top+rect.height*RHYTHM_JUDGMENT_LINE_Y.ratio')
  &&!!lineSet
  // set を呼ぶのは演奏画面の1か所と、マルチの観戦の道(同じ枠の線を実測して入れる・2026-11-15)の1か所だけ。観戦のほうも実測の比を渡す形であること
  &&(game.match(/RHYTHM_JUDGMENT_LINE_Y\.set\(/g)||[]).length===2
  &&/RHYTHM_JUDGMENT_LINE_Y\.set\(\(lineRect\.top - areaRect\.top \+ lineRect\.height \/ 2\) \/ areaRect\.height\)/.test(game)
  &&!/RHYTHM_JUDGMENT_LINE_Y\.set\(\s*\.88|RHYTHM_JUDGMENT_LINE_Y\.set\(\s*0\.88/.test(game));
ok('設定を変えたら測り直す(古い位置のまま流れない)',
  /\},\[settings\.noteStartPosition,settings\.judgmentLineHeight\]\);/.test(game)
  &&/\},\[settings\.noteStartPosition,settings\.noteSize,settings\.judgmentLineHeight,view\.status\]\);/.test(game));
// ★判定の窓(秒数)・スコアの数え方には一切入れない
ok('判定の窓・スコアの数え方には入れていない',
  !/RHYTHM_JUDGMENTS[\s\S]{0,400}judgmentLineHeight/.test(game)
  &&!/rhythmCalculateScore\([^)]*judgmentLineHeight/.test(game)
  &&!/rhythmJudgeTap\([^)]*judgmentLineHeight/.test(game));

// ---- 設定の通り道(2026-11-07 社長「オプションの判定ラインの位置の設定が、ゲームとちゃんとリンクできているか」) ----
// 演奏画面を出すのは1か所だけで、マルチのとき以外は保存した設定(rhythmSettings)をそのまま渡す
// 2026-12-19: デバッグの「ビートクエストの技ランクの試し」(31-debug-ui.jsx・debugPlay の印付き)は別に演奏画面を出す。
//   それはデバッグ設定の中だけで、自分の設定(rhythmSettings)をそのまま渡していることを見たうえで、通常の入口の数からは外す
const rhythmTapTags=[...game.matchAll(/<RhythmTapTest [^>]*?\/?>/g)].map(m=>m[0]);
const rhythmDebugTaps=rhythmTapTags.filter(t=>/\bdebugPlay\b/.test(t));
// 2026-12-23: 新しいオプションの「動く見本」(42-refresh-f-options.jsx の RbtoLive)も、別に演奏画面を出す。「見てみる」と同じ見本モードで、
//   保存前の設定(draft)をそのまま見せるだけ・記録も保存もしない。下の形が1つでも崩れたら(見本モードでない・終わりに何かする・別の設定を渡す)落とす
const rhythmLiveTaps=rhythmTapTags.filter(t=>t.includes('key={`rbto-${gen}`}'));
const rhythmLiveTapsOk=rhythmLiveTaps.length<=1&&rhythmLiveTaps.every(t=>['settings={settings}','bestRecord={null}','lineAdjust={adjust}','onComplete={nothing}','onExit={nothing}'].every(x=>t.includes(x)))
  &&(!rhythmLiveTaps.length||(game.includes("const adjust = useMemo(() => ({ phase: 'try', preview: true, quick: true,")&&game.includes('const nothing = useCallback(() => {}, []);')
    &&game.includes('const settings = useMemo(() => ({ ...draft, vibrationEnabled: false,')));
const rhythmDebugTapsOk=rhythmDebugTaps.every(t=>t.includes('settings={settings}'))
  &&(rhythmDebugTaps.length===0||game.includes("{gameState==='DEBUG_SETTINGS'&&bqRankTrialOpen&&<BeatQuestTrialRankScreen settings={rhythmSettings} "));
ok('演奏画面へ渡す設定は、マルチは自分の設定に見た目の組を重ねたもの・それ以外は自分の設定',
  (game.match(/<RhythmTapTest /g)||[]).length-rhythmDebugTaps.length-rhythmLiveTaps.length===1
  &&rhythmDebugTapsOk&&rhythmLiveTapsOk
  // 2026-11-11: オプションの「▶ 見てみる」(#5279)は保存前の設定(rhythmPreview.draft)で見本を流す。それ以外は今までどおり
  &&(game.includes("settings={rhythmPlay.from==='multi'?rhythmMultiPlaySettings:rhythmSettings}")
    ||game.includes("settings={rhythmPlay.from==='multi'?rhythmMultiPlaySettings:rhythmPlay.from==='preview'&&rhythmPreview?rhythmPreview.draft:rhythmSettings}")
    // 2026-12-11 r1211-032: 曲鑑賞は鑑賞専用のオプション(rhythmViewOptions・別のキー)を渡す。鑑賞は記録を何も残さない。演奏はこれまでどおり自分の設定
    ||game.includes("settings={rhythmPlay.from==='listen'&&rhythmViewOptions?rhythmViewOptions:rhythmPlay.from==='multi'?rhythmMultiPlaySettings:rhythmPlay.from==='preview'&&rhythmPreview?rhythmPreview.draft:rhythmSettings}")
    // 2026-12-28 r1226-337: ビートクエストの演奏だけは、自分の設定の曲の音量だけを専用の音量に替えた物を渡す。ほかの項目(判定ラインの高さなど)を1つでも替えたら落とす
    ||(game.includes("settings={rhythmPlay.from==='listen'&&rhythmViewOptions?rhythmViewOptions:rhythmPlay.from==='multi'?rhythmMultiPlaySettings:rhythmPlay.from==='preview'&&rhythmPreview?rhythmPreview.draft:rhythmPlay.from==='quest'?bqPlaySettings:rhythmSettings}")
      &&game.includes('const bqPlaySettings = useMemo(() => (bqBeatVolume === rhythmSettings.bgmVolume ? rhythmSettings : { ...rhythmSettings, bgmVolume: bqBeatVolume }), [rhythmSettings, bqBeatVolume]);'))));
// マルチで重ねる見た目の組(RHYTHM_LOOK_PRESETS)に判定ラインの高さが入っていない(部屋や組に引きずられない)
{const presets=(game.match(/const RHYTHM_LOOK_PRESETS[\s\S]*?\]\);/)||[''])[0];
  ok('マルチの見た目の組は、判定ラインの高さを上書きしない',presets.length>0&&!presets.includes('judgmentLineHeight'));}
// 起動時に保存した設定を読む。これまではモンヒロビートの入口でしか読まず、レイドジャックなど別の画面から演奏を始めると既定(20%)で遊んでいた
ok('演奏の設定を起動時に一度読む(どの入口から演奏しても、保存した高さで遊ぶ)',
  /useEffect\(\(\) => \{ let alive = true; \(async \(\) => \{\s*try \{\s*const settings = normalizeRhythmSettings\(await restoreRhythmPlayDefaultsOnce\(await storeGet\(RHYTHM_SETTINGS_KEY/.test(game)
  &&game.includes('setRhythmSettings(prev => prev === DEFAULT_RHYTHM_SETTINGS ? settings : prev)'));

// ---- 実ブラウザ: 変数を動かすと、ラインもノーツの行き先も一緒に動く ----
const serve=page=>new Promise(r=>{const s=http.createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html'});res.end(page);});s.listen(PORT,()=>r(s));});
(async()=>{
  let playwright;
  try{playwright=require('playwright');}
  catch{console.log('SKIP: playwright が入っていないので確認できません');process.exit(0);}
  const page=`<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{background:#020617}
[data-rhythm-play-area]{position:relative;width:360px;height:600px;overflow:hidden}
[data-rhythm-judgment-line]{position:absolute;left:0;right:0;bottom:var(--mh-judgment-line-bottom,12%);height:3px;background:#fff}
[data-rhythm-hit-effect]{position:absolute;bottom:var(--mh-judgment-line-bottom,12%);left:50%;width:12%;height:0}
[data-rhythm-judgment-display]{position:absolute;left:0;right:0;bottom:calc(var(--mh-judgment-line-bottom,12%) + 38px);height:10px}
</style>
<div data-rhythm-play-area id="area">
  <div data-rhythm-judgment-line></div><div data-rhythm-hit-effect></div><div data-rhythm-judgment-display></div>
</div>`;
  const server=await serve(page);
  let browser,measured=null;
  try{
    browser=await playwright.chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
    const tab=await browser.newPage({viewport:{width:390,height:844}});
    await tab.goto(`http://localhost:${PORT}/`,{waitUntil:'load',timeout:30000});
    measured=await tab.evaluate(()=>{
      const area=document.getElementById('area');
      const read=()=>{
        const a=area.getBoundingClientRect();
        const pick=sel=>{const r=area.querySelector(sel).getBoundingClientRect();
          return Math.round(((r.top+r.height/2)-a.top)/a.height*1000)/10;};
        return {line:pick('[data-rhythm-judgment-line]'),hit:pick('[data-rhythm-hit-effect]'),
          text:pick('[data-rhythm-judgment-display]')};
      };
      const out={};
      [12,20,50].forEach(v=>{area.style.setProperty('--mh-judgment-line-bottom',`${v}%`);out[v]=read();});
      area.style.removeProperty('--mh-judgment-line-bottom');
      out.default=read();
      return out;
    });
  }finally{
    if(browser)await browser.close();
    server.close();
  }
  ok('位置を測れた',!!measured);
  if(measured){
    [12,20,50].forEach(v=>console.log(`      ${v}%: ライン=上から${measured[v].line}% / 光=${measured[v].hit}% / 判定文字=${measured[v].text}%`));
    ok('既定(変数なし)はこれまでどおり下から12%',Math.abs(measured.default.line-88)<0.6,`上から${measured.default.line}%`);
    ok('大きくするほどラインが上がる',measured[12].line>measured[20].line&&measured[20].line>measured[50].line);
    ok('弾ける光はラインと同じ高さ',[12,20,50].every(v=>Math.abs(measured[v].hit-measured[v].line)<0.6));
    ok('判定文字はラインの少し上に付いてくる',
      [12,20,50].every(v=>measured[v].text<measured[v].line&&measured[v].line-measured[v].text<12));
    // 上限でもエリアの上半分へは入らない(rhythmTravelLooksReady と両立する)
    ok('上限(50%)でもラインは見張りの区切り(上から45%)より下に残る',measured[50].line>45,`上から${measured[50].line}%`);
  }
  console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
  process.exit(failed?1:0);
})();
