#!/usr/bin/env node
// やり直しでの作り直しが、ボタンの文言に頼らず判定されるか。
const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const script=read('monster-hero/data/rhythm-result-replay-remount.js');
const release=read('monster-hero/data/rhythm-step3-release.js');
const source=read('monster-hero/src/game-system.jsx');
const index=read('monster-hero/index.html');
const version=JSON.parse(read('monster-hero/version.json'));
let failed=0;
const check=(name,ok)=>{console.log(`${ok?'✓':'✗'} ${name}`);if(!ok)failed++;};
check('リザルト再プレイはclick captureで完全再マウント',script.includes("label==='もう一度プレイ'")&&script.includes('setRunKey(value=>value+1)'));
// ここは以前「ボタンの文言で見分けていること」を要求していた。
// そのせいでポーズの文言を「中断して音ゲーデバッグへ戻る」から
// 「曲えらびへ戻る」「練習をやめて曲えらびへ戻る」へ変えたとき、
// 橋渡しが外れて iPhone で戻るが効かなくなったのに検査は通ってしまった
// (2026-09-05・実機の指摘)。
// 次は「3つの属性で見分け、見分けられないボタンは素のclickに任せる」ことを要求していたが、これも誤りだった。
// プレイエリアの指の処理が既定の動きを止めるので、指で押すと素のclickは来ない。あとから足した
// 「HELL に変えてやり直す」とダンジョンの「縦画面・横画面」が、押せないまま公開された(2026-12-24 r1223-551)。
// いまは、ポーズの画面のボタンを名前で分けずに全部橋渡しする。見分けるのは作り直しの「リスタート」だけ。
// 実際に橋渡しが働くかどうかは tools/mode/rhythm-pause-bridge-check.js(本物のReactとブラウザのイベント)と
// rhythm-pause-touch-check.js(本物の画面)が確かめる。
check('ポーズの画面のボタンは、名前で分けずに全部 touchend capture で橋渡しする',
  /if\(!info\?\.inPause\)return;\s*if\(info\.isPauseRestart\)\{[\s\S]*?return;\s*\}\s*bridgePauseClick\(event,info\);\s*\};/.test(script)
  &&!/isPause(Known|Resume|Exit|Hell)/.test(script)
  &&script.includes("document.addEventListener('touchend',onTouchEnd,true)"));
check('作り直しの「リスタート」は、文言ではなく属性で見分ける',script.includes("button.hasAttribute('data-rhythm-pause-restart')"));
check('ポーズの3ボタンには見分けるための印が付いている',
  source.includes('data-rhythm-pause-resume')&&source.includes('data-rhythm-pause-restart')&&source.includes('data-rhythm-pause-exit'));
check('止めるのは、橋渡ししたボタンの直後のclickだけ(ほかのボタンの本物のclickは潰さない)',
  script.includes('if(info.inPause&&info.button===lastPauseButton&&Date.now()-lastPauseTouchAt<800)'));
check('ポーズの再開と中断は元React onClickへ橋渡し',script.includes('bridgePauseClick')&&script.includes('info.button.click()')&&script.includes('bridgingPauseClick'));
check('ポーズのリスタートは旧runを再利用せず完全再マウント',script.includes('if(info.isPauseRestart)')&&script.includes('remount(event)')&&script.includes('RHYTHM_GESTURE_RUNTIME.clear?.()'));
check('touchendを旧プレイ入力へ渡さず遮断',script.includes('if(event.cancelable)event.preventDefault()')&&script.includes('event.stopPropagation()')&&script.includes('event.stopImmediatePropagation?.()'));
check('touch後のghost click二重実行を抑止',script.includes('lastPauseTouchAt')&&script.includes('Date.now()-lastPauseTouchAt<800'));
// 後片付けの4つ(mountedRefを倒す・generationを進める・ロックを外す・disposeRun)が
// **この順で揃っている**ことを見る。2026-09-13 に、時刻で入れ替わる譜面を演奏のあいだ
// 固定する rhythmChartSwitchHold(false) を同じ場所へ足したので、文字列の丸ごと一致では
// 通らなくなった。見たいのは「4つが抜けていないこと」なので、間に足したものは通す。
check('元RhythmTapTestのunmount cleanupを維持',
  /return\(\)=>\{mountedRef\.current=false;(?:(?!\}).)*?\+\+generationRef\.current;startLockRef\.current=false;disposeRun\(\);\};/.test(source));
const releaseDate=release.match(/const RHYTHM_RELEASE_DATE='([^']+)'/)?.[1];
const dataBuild=release.match(/const RHYTHM_DATA_BUILD='([^']+)'/)?.[1];
const compiledBuild=release.match(/const RHYTHM_COMPILED_BUILD='([^']+)'/)?.[1];
const buildDate=index.match(/window\.__mhBuildDate = '([^']+)';/)?.[1];
const bridgeTargetsCurrentVersion=version.build===dataBuild;
check('data-only橋渡し対象versionはリリース追記と一致',!bridgeTargetsCurrentVersion||version.build===releaseDate);
check('data-only橋渡し使用時は既存compiledへ正しく写す',!bridgeTargetsCurrentVersion||(compiledBuild===buildDate&&release.includes('if(data?.build===RHYTHM_DATA_BUILD)')&&release.includes('build:RHYTHM_COMPILED_BUILD')));
check('将来versionを隠さない',!release.includes('if(data?.build!==RHYTHM_DATA_BUILD)'));
const help=read('monster-hero/data/help.js');
check('ヘルプにポーズ・リスタート対応を記載',help.includes("id:'rhythm-mode'")&&help.includes('ポーズ')&&help.includes('リスタート'));
for(const rel of ['data/rhythm-result-replay-remount.js','data/rhythm-step3-release.js']){
  const file=path.join(ROOT,'monster-hero',rel),buf=fs.readFileSync(file),size=buf.length,hash=crypto.createHash('sha256').update(buf).digest('hex').slice(0,12);
  check(`${rel} のBOOT_SIZESが実サイズと一致`,index.includes(`"${rel}":${size}`));
  check(`${rel} のcache keyが内容hashと一致`,index.includes(`${rel}?v=${hash}`));
}
console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
process.exit(failed?1:0);
