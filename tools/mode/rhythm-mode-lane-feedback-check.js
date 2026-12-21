const fs=require('fs');
const game=fs.readFileSync('monster-hero/src/game-system.jsx','utf8');
const must=["const setPressedLanes=coordinates=>","Array.from({length:RHYTHM_SUB_LANE_COUNT},(_,subLane)","data-rhythm-sublane-feedback={subLane}","rhythmSubLaneGlowStyle(subLane,eclipse)","liveSubLanes=[]","liveTouchSubLanesRef.current=liveSubLanes;liveTouchSkySubLanesRef.current=liveSkySubLanes;setPressedLanes(pressedLanesNow())","activePointerFeedback.set(e.pointerId,subLaneCoordinate)","setPressedLanes([]);run.notes.forEach","onPointerMove={pointerMove}","inputMoves(inputKey,subLaneCoordinate)","if(subLane===state.subLane)return","if(state.empty)inputStarts([{lane:Math.floor(subLane/2),subLaneCoordinate,inputKey","RHYTHM_JUDGMENT_DISPLAY_MS=450","revision!==judgmentRevisionRef.current","last:''","fastSlow:''","run.audio?.stop();}runRef.current=null;setPressedLanes([])"];
// 2026-09-27 に今の形へ合わせた: 指の光はタッチとマウスの指をまとめて出す(pressedLanesNow)・入力は押し直しの判定(rejudge)が付く・
// 判定の文字の初期値は HUD の部品(rhythmHudInitial)が持つ。光の見た目の細かい値(影・明るさ)は「押したレーンの光をレーン全体へなめらかに」で
// 作り替えたので見ない(光の部品 data-rhythm-sublane-feedback があることは上で見る)
for(const token of must){if(!game.includes(token)){console.error('missing lane feedback token:',token);process.exit(1);}}
// 2026-12-22 月蝕の軽量化: 光の台形は rhythmSubLaneGlowStyle を通して作る。関数の中で、判定と同じ投影(rhythmSubLanePolygon)へ戻れること
const glowRuntime=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const glowHelper=glowRuntime.match(/const rhythmSubLaneGlowStyle=\(subLane,eclipse\)=>\{[\s\S]*?\n\};/)?.[0]||'';
if(!glowHelper.includes('clipPath:rhythmSubLanePolygon(subLane)')){console.error('lane glow helper must fall back to rhythmSubLanePolygon(subLane)');process.exit(1);}
if(!game.includes("rhythmMatchInputBatch(run.notes,inputs,now,settings.judgmentTimingOffsetMs)")){console.error('simultaneous batch input path regressed');process.exit(1);}
// 2026-09-06: 自前で画面を回せるようにしたので、指の位置は inputPoint(=RHYTHM_VIEW_ROTATION.point)
// を通してからサブレーンに直す(回していないときは受け取った値をそのまま返す)。
// 見たいこと(指の位置から連続座標のサブレーンを出している)は変わっていない。
if(!game.includes("const tp=inputPoint(touch.clientX,touch.clientY)")||!game.includes("rhythmSubLaneCoordinateAtPoint(tp.x,tp.y,rect)")){console.error('continuous projection touch path regressed');process.exit(1);}
console.log('rhythm lane press feedback check: OK');
