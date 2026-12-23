// フルコンボ等を達成して曲を終えたとき、リザルトの数字を出す前に一度大きく祝う
// 「celebrate」画面を見る(2026-09-04、ユーザーからの要望「フルコンボの場合リザルトに
// 行く前に『フルコンボっ！』みたいな声が出る感じにもしたい」に対応)。
//
// 本物の掛け声(音声ファイル)は用意していないため、大きな文字の演出と合成音で代える。
// このファイルはその判断の根拠と、コンボ演出で一度踏んだ「毎ノーツ変わる値をeffectの
// 依存にすると予約タイマーが誤って解除される」バグを再発させていないことを見る。
//
//   node tools/mode/rhythm-fullcombo-celebrate-check.js
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const game=read('monster-hero/src/game-system.jsx');
const rhythm=read('monster-hero/data/rhythm-mode.js');
const html=read('monster-hero/index.html');
const help=read('monster-hero/data/help.js');

let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'✓':'✗'} ${name}${detail?` — ${detail}`:''}`);if(!ok)failed++;};

const finishBlock=(()=>{
  const at=game.indexOf('const finish=useCallback(()=>{');
  const end=game.indexOf('const skipCelebrate=',at);
  return at>=0&&end>at?game.slice(at,end):'';
})();
check('finish()を取り出せる',finishBlock.length>0);

// --- 達成の判定は既存のrhythmResultAchievementsをそのまま使う(判定を増やさない) ---
check('達成の判定はリザルト画面と同じrhythmResultAchievementsを再利用する(二重定義していない)',
  // 2026-10-17 刻みの数え方: 落とした刻みも渡す。旧の物差しの記録(result.legacy)にも同じ関数を使う(二重定義ではない)
  // 2026-12-10 r1209-017: CHAIN SLIDE の節も称号に数える(社長「節も判定に入れる」)。節の数(nodeBelowMarv・nodeBelowExc)を4つ目に渡す
  finishBlock.includes('const achievements=rhythmResultAchievements(run.counts,chart.totalNotes,run.tickRules?run.tickMiss:0,{marv:run.nodeBelowMarv,exc:run.nodeBelowExc});')
  &&(finishBlock.match(/rhythmResultAchievements\(/g)||[]).length<=2&&!/const rhythmResultAchievements/.test(finishBlock));
check('称号の優先順はリザルト画面の表示と同じ(ALL MARVELOUS > ALL EXCELLENT > FULL COMBO)',
  finishBlock.includes("const celebrateTitle=achievements.allMarvelous?'ALL MARVELOUS!!':achievements.allExcellent?'ALL EXCELLENT!!':achievements.fullCombo?'FULL COMBO!':null;"));
// 2026-12-22 曲の終わりの見せ場「月蝕」(30-rhythm-scene-light.jsx・社長の決め)。入のときだけ、ひとりの演奏のふつうのクリア・失敗でもお祝い画面に入る。切のときは今までどおり
check('celebrateTitleが無い(何も達成していない)ときは、見せ場(月蝕)が入のとき以外は今までどおりresultへ直行する',
  finishBlock.includes('status:showCelebrate||showFinale?\'celebrate\':\'result\'')
  &&finishBlock.includes("const showFinale=finaleReady()&&!multi&&!raidPlay&&!dungeonRef.current&&!calibrating&&rhythmFxOn(settings,'fullComboBig',true);")
  &&game.includes('const finaleReady=()=>sceneLightOn&&RHYTHM_CANVAS_RENDERER.sceneLight;')&&/sceneLightOn=useState\(\(\)=>webglWanted&&[^\n]*rhythmLightWanted\('scene'\)\)\[0\];/.test(game));
// 2026-11-01 「フルコンボの大きな表示」を1つずつ選べるようにした。おまかせ(既定)はこれまでどおり MINIMAL・軽量モードで出さない
// 2026-11-24(台帳 r1119-143 追記4・社長「結果と同じくいつも出す」): 最小・軽量モードでも出す。止めるのは「フルコンボの大きな表示」を「出さない」にしたときだけ
check('お祝いの画面は演出量・軽量モードに関係なく出し、「フルコンボの大きな表示」を「出さない」にしたときだけ出さない',
  finishBlock.includes("const showCelebrate=!!celebrateTitle&&!failed&&rhythmFxOn(settings,'fullComboBig',true);"));
// 2026-09-12・ユーザー指示「終了後にクリアか失敗かもわかるようにして」。
// 失敗(ライフ0のまま完走)でお祝いの画面が出ることはない。
// ※BAD・MISSが1つも無いとライフは減らないので理屈上は重ならないが、
//   ライフの増減値を変えたときに静かに矛盾しないよう、条件として書いておく。
check('失敗(ライフ0のまま完走)ではお祝いの画面を出さない',
  // タイミング合わせ(calibrating・2026-09-26)も練習と同じく必ずクリアになったので、間に条件が1つ増えてよい
  /const failed=!tutorial&&(?:!calibrating&&)?run\.lifeDepleted===true;/.test(finishBlock)
  &&finishBlock.includes('cleared:!failed,'));
check('保存(onComplete)はcelebrateの有無に関わらず必ず1回呼ぶ(演出で記録が変わらない)',
  finishBlock.includes('onComplete(result,merged);'));

// --- celebrate画面のライフサイクル ---
const celebrateEffect=(()=>{
  const at=game.indexOf('const celebrateTimerRef=useRef(null);');
  const end=game.indexOf('const skipCelebrate=',at)+'const skipCelebrate='.length+400;
  return at>=0?game.slice(at,end):'';
})();
check('celebrateの効果音・タイマーの一式を取り出せる',celebrateEffect.length>0);
// 2026-11-23 案A「光の柱と花火」(台帳 r1119-143): 称号の段(fc/ae/am)ごとに音も変え、演出は約1.8秒
check('celebrateへ入った瞬間に、段に合った合成音を1回鳴らす',
  celebrateEffect.includes("const finale=finaleTierOf(view.result);")&&celebrateEffect.includes("RHYTHM_NOTE_SE_RUNTIME.playFullCombo(finale||rhythmCelebrateTierOf(view.result)||'fc');"));
check('タイマーで既定の時間(RHYTHM_CELEBRATE_MS・見せ場が入なら段ごとの RHYTHM_FINALE_MS)のあとresultへ進む',
  /setTimeout\(\(\)=>\{setView\(v=>v\.status==='celebrate'\?\{\.\.\.v,status:'result'\}:v\);\},finale\?RHYTHM_FINALE_MS\[finale\]:RHYTHM_CELEBRATE_MS\);/.test(celebrateEffect)
  &&/const RHYTHM_CELEBRATE_MS=\d+;/.test(game));
// ★ここが以前100コンボ演出で実際に踏んだバグと同じ形。view.comboのような毎ノーツ変わる値を
// 依存にすると、非該当の再実行のたびcleanupが走ってタイマーが節目と無関係に解除される。
// celebrateはview.statusが'celebrate'になる一度しか変化しない値なので、それだけを依存にする。
check('effectの依存はview.statusだけ(毎ノーツ変わる値を混ぜていない)',
  /\},\[view\.status\]\);\s*const skipCelebrate=/.test(celebrateEffect));
check('タップで早送りできる(即座にresultへ進む)',
  game.includes('const skipCelebrate=()=>{if(celebrateTimerRef.current){clearTimeout(celebrateTimerRef.current);celebrateTimerRef.current=null;}setView(v=>v.status===\'celebrate\'?{...v,status:\'result\'}:v);};'));
check('アンマウント・状態変化時にタイマーを後片付けする',
  celebrateEffect.includes('return ()=>{if(celebrateTimerRef.current){clearTimeout(celebrateTimerRef.current);celebrateTimerRef.current=null;}};'));

// --- 画面本体 ---
check('celebrate画面がある',game.includes("view.status==='celebrate'")&&game.includes('data-rhythm-celebrate'));
check('達成の種類ごとに段と見出しを出し分ける(ALL MARVELOUS > ALL EXCELLENT > FULL COMBO)',
  game.includes("const rhythmCelebrateTierOf=a=>!a?null:a.allMarvelous?'am':a.allExcellent?'ae':a.fullCombo?'fc':null;")
  &&game.includes("const RHYTHM_CELEBRATE_TITLES=Object.freeze({fc:'FULL COMBO!',ae:'ALL EXCELLENT!!',am:'ALL MARVELOUS!!'});"));
check('最大コンボも添えて出す',/data-rhythm-celebrate-slam[\s\S]{0,300}MAX COMBO \{maxCombo\}/.test(game));
check('タップで早送りできる導線を画面に付けている',/data-rhythm-celebrate data-tier=\{t\}[^>]*onClick=\{onSkip\}/.test(game)&&game.includes('onSkip={skipCelebrate}/>'));
check('演奏画面を入れ替えず、演奏の場所の中へ重ねる(道と判定ラインが残る)',
  !/if\(view\.status==='celebrate'\)\{[^\n]*return <main data-rhythm-celebrate/.test(game)
  &&game.includes("{view.status==='celebrate'&&<RhythmCelebrateFx tier={rhythmCelebrateTierOf(view.result)}"));
check('光の柱は道の形(rhythmProjectLane)から判定ラインの高さでの位置を決める',
  /const lanes=Array\.from\(\{length:RHYTHM_LANE_COUNT\},\(_,i\)=>\{const at=rhythmProjectLane\(i,lineRatio\);/.test(game));
check('火花は「火花」の演出を出さないにしたとき出さない',game.includes("sparksOn={!['OFF','NONE'].includes(rhythmFxPick(settings,'sparks'))}")&&game.includes('const sparkCount=!sparksOn?0:'));

// --- ゲームプレイ側への影響が無いこと ---
check('celebrate中はプレイ画面のタッチ入力を受け付けない(resultと同じ扱い)',
  /view\.status==='result'\|\|view\.status==='celebrate'\)return;const syncTouches=/.test(game));
check('判定窓・スコアの重みは変更していない',
  rhythm.includes('const RHYTHM_SCORE_WEIGHTS = Object.freeze({ judgment:.9, combo:.1 });'));
check('保存キーを増やしていない',!game.includes('mh_rhythm_celebrate')&&!rhythm.includes('mh_rhythm_celebrate'));

// --- 合成音(SE)側 ---
const seBlock=(()=>{
  const at=rhythm.indexOf("const playFullCombo=(tier='fc')=>{");
  // 公開するAPIが増えても切り出しがずれないよう、行頭のreturnだけを目印にする
  const end=rhythm.indexOf('\n  return {warm,',at);
  return at>=0&&end>at?rhythm.slice(at,end):'';
})();
check('専用の合成音(playFullCombo)を持つ',seBlock.length>0);
check('既存のタップ音と同じ設定(ON/OFF・音量・全体ミュート)を読む',
  seBlock.includes('const settings=readSettings();')
  &&seBlock.includes('if(!settings.enabled||settings.volume<=0||!rhythmAudioGloballyEnabled())return false;'));
check('タップ音とは別のAudioContextを新規に作らない(既存のcontext()を使い回す)',
  seBlock.includes('const audio=context();')&&!/new AudioContext/.test(seBlock));
check('鳴らしたオシレーターは鳴らし終えたら片付ける(繋ぎっぱなしにしない)',
  seBlock.includes("oscillator.onended=()=>{try{oscillator.disconnect();gain.disconnect();}catch{}};"));
check('外部からrhythmPlayFullComboとして呼べる',
  /playFullCombo,[^}]*_readSettings:readSettings\};/.test(rhythm) // holdSync などが間に増えても落ちない
  &&game.includes('RHYTHM_NOTE_SE_RUNTIME.playFullCombo('));
check('上の段ほど音を重ねる(ae はきらめき、am はさらに和音と花火)。素材ファイルは使わない',
  seBlock.includes("if(tier!=='ae'&&tier!=='am')return true;")&&seBlock.includes("if(tier!=='am')return true;")
  &&seBlock.includes("burst(now+.3,'bandpass',420,.35,.9);")&&!/\.mp3|\.m4a|fetch\(/.test(seBlock));

// --- CSS ---
check('スラムイン演出のCSSがある',html.includes('[data-rhythm-celebrate-slam]{')&&html.includes('@keyframes mhRhythmCelebrateTitle'));
check('段ごとの色(ae・am)のCSSがある',html.includes('[data-tier="ae"] [data-rhythm-celebrate-slam]{')&&html.includes('[data-tier="am"] [data-rhythm-celebrate-slam]{'));
check('動きを減らす設定の端末でも止めない(お祝いの画面の動きを止める規則を置かない)',
  !/@media \(prefers-reduced-motion:reduce\)\{\s*\[data-rhythm-celebrate\] \*\{animation:none!important\}/.test(html));

// --- 最後のノーツのあとの「FULL COMBO」の帯(2026-11-12・社長「モンビーでフルコンだったのになにも演出なかった」) ---
// それまでの祝いは曲の音が終わってから・しかも演出量「最小」(マルチの既定の「軽さ優先」)では何も出なかった。
// 最後のノーツを取りきった瞬間に演奏画面の上へ帯を出す。動きを減らす設定でも控えめな形で出す。
// 本物のゲームで出ることは tools/mode/rhythm-robot-play.js(「最後のノーツのあとの帯」の行)で確かめる
check('帯は判定の処理の中で、取った数が総ノーツ数に届いた瞬間に1回だけ出す',
  game.includes('if(!run.fullComboBandShown&&!assistOn&&!tutorial&&!calibrating&&!lineAdjustRef.current&&chart.totalNotes>0&&RHYTHM_JUDGMENT_IDS.reduce(')
  &&game.includes('>=chart.totalNotes){run.fullComboBandShown=true;'));
check('帯の称号もリザルトと同じ rhythmResultAchievements(落とした刻みも見る)で決める',
  game.includes('const ach=rhythmResultAchievements(run.counts,chart.totalNotes,run.tickRules?run.tickMiss:0,{marv:run.nodeBelowMarv,exc:run.nodeBelowExc});'));
check('「フルコンボの大きな表示」を「出さない」にしたときだけ出さず、軽量・最小でも全部出す',
  /const rhythmFullComboBandMode=settings=>\{const v=rhythmFxPick\(settings,'fullComboBig'\);if\(v==='OFF'\|\|v==='NONE'\)return 'off';\s*return 'full';\}/.test(game));
check('帯は演奏の場所の中に置き、はじめは隠しておく(描き直しを起こさない)',
  game.includes('<div ref={fullComboBandRef} data-rhythm-fullcombo-band hidden aria-hidden="true">'));
check('帯はタップを通し、控えめな形では紙ふぶき・光の筋を出さない',
  /\[data-rhythm-fullcombo-band\]\{position:absolute;inset:0;z-index:\d+;pointer-events:none;/.test(html)
  &&html.includes('[data-rhythm-fullcombo-band][data-mode="modest"] [data-rhythm-fullcombo-confetti]{display:none}'));
check('動きを減らす設定の端末でも帯の文字を止めない',
  !/@media \(prefers-reduced-motion:reduce\)\{\s*\[data-rhythm-fullcombo-title\]\{animation:none\}/.test(html));

// --- ヘルプ(遊び方として説明されているか) ---
check('ヘルプにフルコンボ演出の説明がある',/フルコンボ|FULL COMBO/.test(help)&&help.includes('releaseFlag'));

console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
