#!/usr/bin/env node
// SLIDEの経路が帯(fill)・ふち(edge)・チェックポイント(marks)の3つに分かれているか。
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../..'),file=path.join(ROOT,'monster-hero/data/rhythm-mode.js'),source=fs.readFileSync(file,'utf8'),game=fs.readFileSync(path.join(ROOT,'monster-hero/src/game-system.jsx'),'utf8');
let failed=0;const check=(name,ok)=>{console.log(`${ok?'✓':'✗'} ${name}`);if(!ok)failed++;};
const projection=source.match(/const RHYTHM_PROJECTION_TOP_SCALE=[\s\S]*?const rhythmProjectTravelProgress=[\s\S]*?\n\};/)?.[0],slide=source.match(/const rhythmSlidePoints=[\s\S]*?const rhythmSlideExpectedLane=[\s\S]*?\n\};/)?.[0],segments=source.match(/const rhythmSlideSegmentPolygons=[\s\S]*?\n\};/)?.[0],scroll=source.match(/const RHYTHM_SCROLL=[\s\S]*?const rhythmScrollPos=[\s\S]*?\n\};/)?.[0],minAfter=source.match(/const rhythmScrollMinAfter=[\s\S]*?\n\};/)?.[0],segStart=source.match(/const rhythmSlideSegmentStart=[\s\S]*?\n\};/)?.[0],helpers=[projection,scroll,minAfter,segStart,slide,segments].filter(Boolean).join('\n');
check('SLIDE経路描画helperを抽出できる',!!helpers);
if(helpers){
  const context={RHYTHM_LANE_COUNT:5,RHYTHM_SLIDE_OFFSCREEN_PX:Number(source.match(/const RHYTHM_SLIDE_OFFSCREEN_PX=(\d+)/)?.[1]||64)};vm.runInNewContext(`${helpers}\nthis.out={rhythmSlideExpectedLane,rhythmSlideSegmentPolygons,rhythmProjectLane,rhythmProjectTravelProgress};`,context);
  const h=context.out,note={type:'SLIDE',timeMs:1000,endTimeMs:4000,lane:0,endLane:4,slidePoints:[{timeMs:1000,lane:0},{timeMs:2000,lane:3},{timeMs:3000,lane:1},{timeMs:4000,lane:4}]},travel={visualTime:1000,travelMs:4000,spawnY:0,travelPx:800,noteHalfHeight:10},rect={width:500,height:900};
  const steps=Number(source.match(/const RHYTHM_SLIDE_SEGMENT_STEPS=(\d+)/)?.[1])||1;
  const all=h.rhythmSlideSegmentPolygons(note,1000,travel,rect),remaining=h.rhythmSlideSegmentPolygons(note,2500,travel,rect);
  check('slidePointsの全区間を個別polygonへ変換',all.length===(note.slidePoints.length-1)*steps);
  check('始点と終点だけを直結する巨大polygonを作らない',all.length===3*steps&&steps>=2&&source.includes("createElementNS('http://www.w3.org/2000/svg','polygon')"));
  check('通過済み区間を除き現在補間位置から残りだけ描画',remaining.length===2*steps&&Math.abs(h.rhythmSlideExpectedLane(note,2500)-2)<1e-9);
  const widths=all.map(points=>{const n=points.split(/[ ,]/).map(Number);return [n[2]-n[0],n[4]-n[6]];});
  check('各端の帯幅は横移動量でなく同一レーン幅基準',widths.flat().every(width=>width>0&&width<70));
  check('奥から手前へ共通projectionに従って自然に太くなる',widths[0][1]<widths[0][0]);
  const last=all[all.length-1].split(/[ ,]/).map(Number),endY=last[5],endLane=h.rhythmProjectLane(4,endY/rect.height);
  check('最後の帯中心はslidePoints終端・ENDバーと同じレーン投影',Math.abs((last[4]+last[6])/2-rect.width*endLane.center)<.02&&source.includes('rhythmReleaseLane(note),endY'));
}
check('描画は判定と同じrhythmSlidePointsを正本にしてnote単位で再利用できる',source.includes('const points=rhythmSlidePoints(note);')&&source.includes('note?._rhythmSlideRenderPoints||rhythmSlidePoints(note)')&&game.includes('_rhythmSlideRenderPoints:rhythmSlidePoints(note)'));
check('既存projectionとプレイ本体rAFの時刻を再利用',source.includes('rhythmProjectTravelProgress(progress)')&&source.includes('rhythmProjectSlideSpan(Number(point.lane),note,yRatio,point.timeMs)')&&game.includes('chartNowMs:songTimeMs-settings.judgmentTimingOffsetMs'));
check('SLIDE区間計算は毎frameのfilter・map・spread配列を作らない',!segments.includes('.filter(')&&!segments.includes('.map(')&&!segments.includes('...source'));
check('playArea rectとnote高さは1frameの計測結果を全noteで共有',game.includes('rect:areaRect,noteHeight')&&game.includes('{rect:travel.rect,noteHeight:travel.noteHeight,bodyHeight:bodyPx}'));
check('表示外noteは重いprojectionとpolygon更新をskip',game.includes("if(!visible||!travel)return;")&&game.indexOf("if(!visible||!travel)return;")<game.indexOf('rhythmLayoutNoteVisual(el,note'));
// 2026-09-12: 帯(fill)・ふち(edge)・チェックポイント(marks)の3グループへ分けたので、
// polygon の使い回し先は body 直下ではなく fill グループになった。作りの意図は同じ。
check('polygon DOMは不足分だけ追加し通過済み区間を非表示で再利用',source.includes("if(!segment){segment=document.createElementNS")&&source.includes("fill.childNodes[index].style.display='none'")&&!source.includes('body.lastChild.remove()'));
check('同一polygon pointsのsetAttributeを省略',source.includes("if(segment._rhythmPoints!==points){segment.setAttribute('points',points);segment._rhythmPoints=points;}"));
// 2026-10 の追従の見直し(b2439dc)で、的と許し幅を先に変数へ取り、判定ラインの高さの位置・指の位置の両方で同じ比べ方をする形になった。
// 2026-11-02 社長「全部+0.25」で .82+.25 になった。
// 見ることは同じ: 幅2の許し幅 .82+.25・その時刻の帯の中心(rhythmSlideExpectedLane)から許し幅(rhythmSlideTrackingTolerance)より離れたら外れ
check('SLIDE幅2の許容値と現在幅を使う追従判定',source.includes('const RHYTHM_SLIDE_TOLERANCE_LANES = .82+.25;')
  &&source.includes('const target=rhythmSlideExpectedLane(session.note,chartNow),tolerance=rhythmSlideTrackingTolerance(session.note,chartNow);')
  // 2026-10-16: 空中の段のあるスライドだけ、帯が少し前(RHYTHM_SKY_SLIDE_FINGER_LAG_MS)にいた所も帯の上と見る(lagged)。空中の段の無い曲は lagged が null で今までどおり
  &&(source.includes('const off=actual=>actual===null||Math.abs(actual-target)>tolerance;')
    // 2026-12-09 r1209-017: CHAIN SLIDE(急な角度がある)も同じく lagged を使う(RHYTHM_CHAIN_SLIDE_FINGER_LAG_MS)。普通の地上のスライドは今までどおり null
    ||((source.includes('const lagged=rhythmSlideHasSky(session.note)?rhythmSlideExpectedLane(session.note,chartNow-RHYTHM_SKY_SLIDE_FINGER_LAG_MS):null;')
        ||source.includes('const lagged=rhythmSlideHasSky(session.note)?rhythmSlideExpectedLane(session.note,chartNow-RHYTHM_SKY_SLIDE_FINGER_LAG_MS)\n      :rhythmNoteIsNodeBand(session.note)?rhythmSlideExpectedLane(session.note,chartNow-RHYTHM_CHAIN_SLIDE_FINGER_LAG_MS):null;'))
      &&source.includes('const off=actual=>actual===null||(Math.abs(actual-target)>tolerance&&(lagged===null||Math.abs(actual-lagged)>tolerance));'))));
// 2026-09-12: 継ぎ目(10等分の境目)の縁取りをやめ、外周だけを1本の線でなぞる形にした。
// 継ぎ目は判定と無関係なのに横線として見えていて、チェックポイントと見分けが付かなかったため。
// 縁の濃さ(.56)はそのまま。「縁が残っていること」を、新しい作りに対して見る。
check('SLIDE帯は薄い塗りと控えめな発光でも縁を維持',source.includes('fill:rgba(168,85,247,.48)')&&source.includes('[data-rhythm-slide-edge]{fill:none;stroke:rgba(233,213,255,.56)')&&source.includes('drop-shadow(0 0 5px rgba(168,85,247,.38)'));
check('継ぎ目そのものには線を引かない(判定と無関係なため)',source.includes('[data-rhythm-slide-segment]{fill:rgba(168,85,247,.48);stroke:none}'));
check('外周は投影をやり直さず同じループで作る',source.includes('segments.outline=rights.length')&&!source.includes('rhythmSlideSegmentQuads(note,chartNowMs,travel,rect,noteHalfHeight);\n  if(!quads'));
check('チェックポイント(判定線)を帯の上へ描く',source.includes('[data-rhythm-slide-checkpoint]')&&source.includes('rhythmSlideCheckpointLines(note,slideTravel.chartNowMs,slideTravel,rect,noteHeight/2)'));
check('TAP・HOLD・FLICK描画分岐を維持',game.includes("note.type==='HOLD'&&<span data-rhythm-hold-body")&&source.includes('[data-note-type="FLICK"]')&&source.includes('rhythmNoteVisualSpan(note,lane,yRatio,slideTravel?.chartNowMs)'));
console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');process.exit(failed?1:0);
