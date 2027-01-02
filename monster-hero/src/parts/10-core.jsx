
// ==== グローバル(UMD)から React フックと lucide アイコンを取得 ====
const { useState, useEffect, useCallback, useMemo, useRef, useContext } = React;
// ==== 画面の出来事の記録(2026-11-07 社長「モンビー中に音は流れてるのにいきなりホームに戻された」) ====
// 演奏の曲が鳴ったまま HOME が見え、しばらくして戻った。画面を HOME にする道はどれも押したときだけで、再現もできなかった。
// 次に起きたときに何があったかが分かるよう、画面の出来事を端末の中に最近30件だけ残す(新しいキー mh_screen_trail_v1)。
//   gs   … 画面(gameState)が変わった。d は「次の画面 < 動かした処理の名前」
//   err  … 画面のエラーを受け止めた(MhErrorBoundary)
//   vis / page … 画面が隠れた・戻った(アプリの切り替え・通知など)
//   gap  … 画面の処理が1秒ほど以上止まった(見えているのに)
//   gl   … 演奏の絵(WebGL)が端末に捨てられた/戻った
//   rot  … 自前の画面の回転(🔄 横)を切り替えた
//   vv   … ページのずれ・拡大を見つけて戻した(s=倍率 y=ページのスクロール o=見えている範囲のずれ。MH_PAGE_OFFSET_GUARD・2026-11-11)
//   play … 演奏が始まった・終わった
// 演奏ごとの診断(rhythm_touch_diagnostics の stats)にも、その演奏のあいだの出来事を短く足す(stats.scr・足すだけ)。
// 名前・ブリーダーID・セーブデータは入れない。判定・スコア・保存には一切関わらない。読めない・壊れていれば空から始める
// 小さく出している大きな絵の「出す大きさに合わせた版」(2026-12-10 r1210-027 社長の選択「絵＋事件簿の先読み」)。
//   作るのは tools/image/make-small-art.js(元の絵は残す・images/small-art/ に別に置く)。使う所でだけ mhSmallArt(src) を通す。
//   表に無い絵・?v= の付いた元の絵も、表にあれば小さい版を返す。それ以外はそのまま返す
// 事件簿の立ち絵・ドラの顔の小さい版(Android の軽い表示だけ・79-screen-xmas-novel.jsx の xmasNovelLiteSrc・r1210-002 追記5)。
//   元の絵の場所は小さい版の場所から作る(助手の絵の場所を画面のコードへ直に書かない・assistant-check)
const MH_SMALL_ART_NOVEL=[
  'images/small-art/assistant/stand-santa/atsu_angry.webp',
  'images/small-art/assistant/stand-santa/atsu_crying.webp',
  'images/small-art/assistant/stand-santa/atsu_excited.webp',
  'images/small-art/assistant/stand-santa/atsu_happy.webp',
  'images/small-art/assistant/stand-santa/atsu_normal.webp',
  'images/small-art/assistant/stand-santa/atsu_surprise.webp',
  'images/small-art/assistant/stand-santa/atsu_troubled.webp',
  'images/small-art/assistant/stand-santa/atsu_wink.webp',
  'images/small-art/assistant/stand-santa/erubin_angry.webp',
  'images/small-art/assistant/stand-santa/erubin_crying.webp',
  'images/small-art/assistant/stand-santa/erubin_excited.webp',
  'images/small-art/assistant/stand-santa/erubin_happy.webp',
  'images/small-art/assistant/stand-santa/erubin_normal.webp',
  'images/small-art/assistant/stand-santa/erubin_surprise.webp',
  'images/small-art/assistant/stand-santa/erubin_troubled.webp',
  'images/small-art/assistant/stand-santa/erubin_wink.webp',
  'images/small-art/assistant/stand-santa/kiki_angry.webp',
  'images/small-art/assistant/stand-santa/kiki_crying.webp',
  'images/small-art/assistant/stand-santa/kiki_excited.webp',
  'images/small-art/assistant/stand-santa/kiki_happy.webp',
  'images/small-art/assistant/stand-santa/kiki_normal.webp',
  'images/small-art/assistant/stand-santa/kiki_surprise.webp',
  'images/small-art/assistant/stand-santa/kiki_troubled.webp',
  'images/small-art/assistant/stand-santa/kiki_wink.webp',
  'images/small-art/assistant/stand-santa/kyuko_angry.webp',
  'images/small-art/assistant/stand-santa/kyuko_crying.webp',
  'images/small-art/assistant/stand-santa/kyuko_excited.webp',
  'images/small-art/assistant/stand-santa/kyuko_happy.webp',
  'images/small-art/assistant/stand-santa/kyuko_normal.webp',
  'images/small-art/assistant/stand-santa/kyuko_surprise.webp',
  'images/small-art/assistant/stand-santa/kyuko_troubled.webp',
  'images/small-art/assistant/stand-santa/kyuko_wink.webp',
  'images/small-art/assistant/stand-santa/momosuke_angry.webp',
  'images/small-art/assistant/stand-santa/momosuke_crying.webp',
  'images/small-art/assistant/stand-santa/momosuke_excited.webp',
  'images/small-art/assistant/stand-santa/momosuke_happy.webp',
  'images/small-art/assistant/stand-santa/momosuke_normal.webp',
  'images/small-art/assistant/stand-santa/momosuke_surprise.webp',
  'images/small-art/assistant/stand-santa/momosuke_troubled.webp',
  'images/small-art/assistant/stand-santa/momosuke_wink.webp',
  'images/small-art/assistant/stand-santa/myua_angry.webp',
  'images/small-art/assistant/stand-santa/myua_crying.webp',
  'images/small-art/assistant/stand-santa/myua_excited.webp',
  'images/small-art/assistant/stand-santa/myua_happy.webp',
  'images/small-art/assistant/stand-santa/myua_normal.webp',
  'images/small-art/assistant/stand-santa/myua_surprise.webp',
  'images/small-art/assistant/stand-santa/myua_troubled.webp',
  'images/small-art/assistant/stand-santa/myua_wink.webp',
  'images/small-art/assistant/stand-santa/sorashido_angry.webp',
  'images/small-art/assistant/stand-santa/sorashido_crying.webp',
  'images/small-art/assistant/stand-santa/sorashido_excited.webp',
  'images/small-art/assistant/stand-santa/sorashido_happy.webp',
  'images/small-art/assistant/stand-santa/sorashido_normal.webp',
  'images/small-art/assistant/stand-santa/sorashido_surprise.webp',
  'images/small-art/assistant/stand-santa/sorashido_troubled.webp',
  'images/small-art/assistant/stand-santa/sorashido_wink.webp',
  'images/small-art/assistant/santa/dra_angry.webp',
  'images/small-art/assistant/santa/dra_crying.webp',
  'images/small-art/assistant/santa/dra_excited.webp',
  'images/small-art/assistant/santa/dra_happy.webp',
  'images/small-art/assistant/santa/dra_normal.webp',
  'images/small-art/assistant/santa/dra_sleep.webp',
  'images/small-art/assistant/santa/dra_surprise.webp',
  'images/small-art/assistant/santa/dra_troubled.webp',
  'images/small-art/assistant/santa/dra_wink.webp',
];
const MH_SMALL_ART=Object.freeze({
  ...Object.fromEntries(MH_SMALL_ART_NOVEL.map((v)=>[v.split('?')[0].replace(/^images\/small-art\//,'images/'),v])),
  // モンサクの編成の列・吹き出しの助手の顔(28〜34px)と、入口の部屋に立つみゅあ(高さ 170px ほど)
  ...Object.fromEntries(['images/small-art/assistant/fullbody-view/mua__happy.webp','images/small-art/assistant/face/atsu_angry.webp','images/small-art/assistant/face/atsu_crying.webp','images/small-art/assistant/face/atsu_excited.webp','images/small-art/assistant/face/atsu_happy.webp','images/small-art/assistant/face/atsu_normal.webp','images/small-art/assistant/face/atsu_sleep.webp','images/small-art/assistant/face/atsu_surprise.webp','images/small-art/assistant/face/atsu_troubled.webp','images/small-art/assistant/face/atsu_wink.webp','images/small-art/assistant/face/dra_angry.webp','images/small-art/assistant/face/dra_crying.webp','images/small-art/assistant/face/dra_excited.webp','images/small-art/assistant/face/dra_happy.webp','images/small-art/assistant/face/dra_normal.webp','images/small-art/assistant/face/dra_surprise.webp','images/small-art/assistant/face/dra_troubled.webp','images/small-art/assistant/face/dra_wink.webp','images/small-art/assistant/face/erubin_angry.webp','images/small-art/assistant/face/erubin_crying.webp','images/small-art/assistant/face/erubin_excited.webp','images/small-art/assistant/face/erubin_happy.webp','images/small-art/assistant/face/erubin_normal.webp','images/small-art/assistant/face/erubin_surprise.webp','images/small-art/assistant/face/erubin_troubled.webp','images/small-art/assistant/face/erubin_wink.webp','images/small-art/assistant/face/kiki_angry.webp','images/small-art/assistant/face/kiki_crying.webp','images/small-art/assistant/face/kiki_excited.webp','images/small-art/assistant/face/kiki_happy.webp','images/small-art/assistant/face/kiki_normal.webp','images/small-art/assistant/face/kiki_sleep.webp','images/small-art/assistant/face/kiki_surprise.webp','images/small-art/assistant/face/kiki_troubled.webp','images/small-art/assistant/face/kiki_wink.webp','images/small-art/assistant/face/kyuko_angry.webp','images/small-art/assistant/face/kyuko_crying.webp','images/small-art/assistant/face/kyuko_excited.webp','images/small-art/assistant/face/kyuko_happy.webp','images/small-art/assistant/face/kyuko_normal.webp','images/small-art/assistant/face/kyuko_sleep.webp','images/small-art/assistant/face/kyuko_surprise.webp','images/small-art/assistant/face/kyuko_troubled.webp','images/small-art/assistant/face/kyuko_wink.webp','images/small-art/assistant/face/momosuke_angry.webp','images/small-art/assistant/face/momosuke_crying.webp','images/small-art/assistant/face/momosuke_excited.webp','images/small-art/assistant/face/momosuke_happy.webp','images/small-art/assistant/face/momosuke_normal.webp','images/small-art/assistant/face/momosuke_sleep.webp','images/small-art/assistant/face/momosuke_surprise.webp','images/small-art/assistant/face/momosuke_troubled.webp','images/small-art/assistant/face/momosuke_wink.webp','images/small-art/assistant/face/myua_angry.webp','images/small-art/assistant/face/myua_crying.webp','images/small-art/assistant/face/myua_excited.webp','images/small-art/assistant/face/myua_happy.webp','images/small-art/assistant/face/myua_normal.webp','images/small-art/assistant/face/myua_sleep.webp','images/small-art/assistant/face/myua_surprise.webp','images/small-art/assistant/face/myua_troubled.webp','images/small-art/assistant/face/myua_wink.webp','images/small-art/assistant/face/sorashido_angry.webp','images/small-art/assistant/face/sorashido_crying.webp','images/small-art/assistant/face/sorashido_excited.webp','images/small-art/assistant/face/sorashido_happy.webp','images/small-art/assistant/face/sorashido_normal.webp','images/small-art/assistant/face/sorashido_sleep.webp','images/small-art/assistant/face/sorashido_surprise.webp','images/small-art/assistant/face/sorashido_troubled.webp','images/small-art/assistant/face/sorashido_wink.webp'].map((v)=>[v.replace('/small-art/','/'),v])),
  ...Object.fromEntries(['images/small-art/breeder-icons/kiki.PNG','images/small-art/breeder-icons/poltz.PNG'].map((v)=>[v.replace('small-art/',''),v])), // 元の絵の場所は data/breeder.js の1か所だけに書く
  'images/enemies/santa-black.png':'images/small-art/enemies/santa-black.png',
  'images/enemies/santa-red.png':'images/small-art/enemies/santa-red.png',
  // タクティクスの敵9体(元は長辺480px)。全WAVE詳細の56pxの枠と、戦闘中の小さい顔(14〜16px)だけ(2026-12-22)
  'images/enemies/kawazumo.png':'images/small-art/enemies/kawazumo.png',
  'images/enemies/metalner.png':'images/small-art/enemies/metalner.png',
  'images/enemies/inari.png':'images/small-art/enemies/inari.png',
  'images/enemies/koinobori.png':'images/small-art/enemies/koinobori.png',
  'images/enemies/delpiero.png':'images/small-art/enemies/delpiero.png',
  'images/enemies/dokudoku.png':'images/small-art/enemies/dokudoku.png',
  'images/enemies/lamia.png':'images/small-art/enemies/lamia.png',
  'images/enemies/nyarlathotep.png':'images/small-art/enemies/nyarlathotep.png',
  'images/enemies/splatter.png':'images/small-art/enemies/splatter.png',
  'images/story-bg/monhero_plaza.jpg':'images/small-art/story-bg/monhero_plaza.jpg',
  'images/story-bg/monhero_plaza_evening.jpg':'images/small-art/story-bg/monhero_plaza_evening.jpg',
  'images/story-bg/monhero_night.jpg':'images/small-art/story-bg/monhero_night.jpg',
  'images/story-bg/forest_morning.jpg':'images/small-art/story-bg/forest_morning.jpg',
  'images/story-bg/forest_deep.jpg':'images/small-art/story-bg/forest_deep.jpg',
  'images/story-bg/forest_evening.jpg':'images/small-art/story-bg/forest_evening.jpg',
  'images/story-bg/forest_night.jpg':'images/small-art/story-bg/forest_night.jpg',
  // ビートクエストの物語の地図と修行の場(2026-12-13 r1213-005)
  'images/story-bg/bq_field_gate.webp':'images/small-art/story-bg/bq_field_gate.webp',
  'images/story-bg/bq_windmill_hill.webp':'images/small-art/story-bg/bq_windmill_hill.webp',
  'images/story-bg/bq_wheat_maze.webp':'images/small-art/story-bg/bq_wheat_maze.webp',
  'images/story-bg/bq_whisper_cave.webp':'images/small-art/story-bg/bq_whisper_cave.webp',
  // 第2章「港町ミナトーン」の地図と修行の場(2026-12-13)
  'images/story-bg/bq2_map_harbor.jpg':'images/small-art/story-bg/bq2_map_harbor.jpg',
  'images/story-bg/bq2_spot_breakwater.jpg':'images/small-art/story-bg/bq2_spot_breakwater.jpg',
  'images/story-bg/bq2_spot_pier_back.jpg':'images/small-art/story-bg/bq2_spot_pier_back.jpg',
  'images/story-bg/bq2_spot_night_reef.jpg':'images/small-art/story-bg/bq2_spot_night_reef.jpg',
  'images/story-bg/bq2_spot_undersea_cave.jpg':'images/small-art/story-bg/bq2_spot_undersea_cave.jpg',
  // 第3章「宝箱の島」の地図(2026-12-19)
  'images/story-bg/bq3_map_island.jpg':'images/small-art/story-bg/bq3_map_island.jpg',
  // 第3章の修行の場(2027-01-01)
  'images/story-bg/bq3_spot_beach.jpg':'images/small-art/story-bg/bq3_spot_beach.jpg',
  'images/story-bg/bq3_spot_grove.jpg':'images/small-art/story-bg/bq3_spot_grove.jpg',
  'images/story-bg/bq3_spot_hill.jpg':'images/small-art/story-bg/bq3_spot_hill.jpg',
  'images/story-bg/bq3_spot_quay.jpg':'images/small-art/story-bg/bq3_spot_quay.jpg',
  'images/home/market-scene.webp':'images/small-art/home/market-scene.webp',
  'images/home/temple-scene.webp':'images/small-art/home/temple-scene.webp',
  'images/home/management-scene.webp':'images/small-art/home/management-scene.webp',
  'images/home/temple-altar.webp':'images/small-art/home/temple-altar.webp',
  'images/small-art/':'images/small-art/small-art/',
});
const mhSmallArt=(src)=>{
  if(typeof src!=='string'||!src)return src;
  const key=src.split('?')[0].replace(/^\.?\//,'');
  return MH_SMALL_ART[key]||src;
};
const MH_SCREEN_TRAIL_KEY='mh_screen_trail_v1';
const MH_SCREEN_TRAIL=(()=>{
  const MAX=30;
  let list=[];let saveTimer=0;
  try{const raw=JSON.parse((typeof localStorage!=='undefined'&&localStorage.getItem(MH_SCREEN_TRAIL_KEY))||'[]');if(Array.isArray(raw))list=raw.filter(x=>x&&typeof x==='object'&&Number.isFinite(x.t)&&typeof x.k==='string').slice(-MAX);}catch(_){list=[];}
  const save=()=>{if(saveTimer)return;saveTimer=setTimeout(()=>{saveTimer=0;try{localStorage.setItem(MH_SCREEN_TRAIL_KEY,JSON.stringify(list));}catch(_){}},1500);};
  const push=(k,d='')=>{try{list.push({t:Date.now(),k:String(k).slice(0,8),d:String(d==null?'':d).slice(0,80)});if(list.length>MAX)list=list.slice(-MAX);save();}catch(_){}};
  // いちばん新しい「k が d で始まる」出来事から後(演奏ひとつぶんを取り出すのに使う)
  const sinceLast=(k,prefix='')=>{for(let i=list.length-1;i>=0;i--){if(list[i].k===k&&String(list[i].d).startsWith(prefix))return list.slice(i);}return [];};
  // 演奏の診断に足す短い形。「始まりからの秒:種類:中身」を最大10件・合わせて400文字まで
  const compact=(items)=>{if(!items.length)return [];const t0=items[0].t;const out=[];let size=0;for(const x of items){const s=`${Math.round((x.t-t0)/100)/10}:${x.k}:${x.d}`.slice(0,60);if(out.length>=10||size+s.length>400)break;out.push(s);size+=s.length;}return out;};
  if(typeof window!=='undefined'&&typeof document!=='undefined'){
    try{
      document.addEventListener('visibilitychange',()=>push('vis',document.visibilityState));
      window.addEventListener('pagehide',e=>push('page','hide'+(e&&e.persisted?'*':'')));
      window.addEventListener('pageshow',e=>push('page','show'+(e&&e.persisted?'*':'')));
      document.addEventListener('webglcontextlost',()=>push('gl','lost'),true);
      document.addEventListener('webglcontextrestored',()=>push('gl','restored'),true);
      // 描き直しの止まり。0.5秒ごとの見張りが1秒以上遅れたら記録する(演奏の判定・描画には触れない)
      //   2026-11-11 カルク: もとは毎コマ requestAnimationFrame で見ていたが、止まっている画面(HOME・助手ライフなど)でも
      //   ブラウザに毎秒60コマ描かせ続け、iPhone の発熱・電池の元になっていた。画面を止めるのは処理の詰まりなので、タイマーの遅れで同じく分かる。
      //   隠れていたあいだはタイマーが間引かれるので、見えていないあいだと戻った直後は数えない
      let last=0;
      document.addEventListener('visibilitychange',()=>{last=0;});
      // 検査(node)で本体を読み込んだときは、この見張りがプロセスを引き止めないようにする(unref。ブラウザの数値の戻り値には無いので何もしない)
      //   2026-11-11 ケンサ: unref が無いと boot/harness-exit-check が「抜けない」で落ち、本体を読み込む検査が終わらなくなった
      const gapWatch=setInterval(()=>{const now=(typeof performance!=='undefined'&&performance.now)?performance.now():Date.now();if(document.visibilityState!=='visible'){last=0;return;}if(last>0&&now-last>1000)push('gap',Math.round(now-last));last=now;},500);
      if(gapWatch&&typeof gapWatch.unref==='function')gapWatch.unref();
    }catch(_){}
  }
  return {push,list:()=>list.slice(),sinceLast,compact};
})();
// ==== マルチの演奏中に、勝手に別の画面へ替わらないようにする守り(2026-11-15・r1115-006) ====
// 社長の報告(11/7)「モンビー中に音は流れてるのにいきなりホームに戻された。時間がたってまたモンビーに戻った。マルチをしてたとき」。
// 演奏の画面は gameState が 'RHYTHM_PLAY' のときだけ描かれ、音は画面と別の部品なので、gameState が演奏中に HOME などへ替わると
// 「音は鳴っているのに画面だけホーム」になる。原因の道はまだ見つかっていない(記録に gs:HOME が無い)ので、
// 「マルチの演奏中に、ボタンを押していないのに、モンヒロビートの外の画面(RHYTHM_ で始まらない画面)へ替わろうとした」ものだけを止める。
//   ・止めるのは gameState の切り替えだけ(演奏・通信・保存には触れない)。演奏が終わったあとの切り替え(RHYTHM_MULTI へ)は RHYTHM_ なので通る
//   ・「押した」= 画面を押して click が起きたとき(trusted)。演奏中の指の動きは click にならない(touchstart で止めている)ので、押した扱いにならない
//   ・止めたら MH_SCREEN_TRAIL に blk と残し、診断(rhythm_touch_diagnostics)へ kind:'stray' の行を足す(呼ぶ側 60-app.jsx)
const MH_MULTI_PLAY_GUARD=(()=>{
  const GRACE_MS=1500;
  let lastClick=0;
  if(typeof document!=='undefined'&&document.addEventListener){
    try{document.addEventListener('click',(e)=>{if(!e||e.isTrusted!==false)lastClick=Date.now();},true);}catch(_){}
  }
  const shouldBlock=(current,next,playFrom,now=Date.now())=>
    current==='RHYTHM_PLAY'&&playFrom==='multi'&&typeof next==='string'&&!next.startsWith('RHYTHM_')&&now-lastClick>GRACE_MS;
  return {shouldBlock,touch:()=>{lastClick=Date.now();},lastClickAt:()=>lastClick};
})();
// ==== 見えないページのずれを戻す(全画面) ====
// 【2026-11-02 社長「押した所と反応する所がたまにずれる。横向きにしたり、更新情報の窓を開いたりしたあとになる気がする」→ 決定「A+B 両方入れる」】
// iPhone(とくにホーム画面のアプリ)では、回転・キーボードの出し入れ・動画の全画面との行き来のあとに、
// ページ(window・html/body)が見えない分だけスクロールしたまま残ることがある。すると見た目と、押した位置の数え方が食い違う。
// このゲームはページそのものをスクロールさせない作り(#root が overflow:hidden・画面の中の箱だけがスクロールする)なので、
// 画面の大きさが変わった・visualViewport が動いた・入力欄から離れた・全画面が終わった ときに、0でなければ0へ戻す。
// 文字を入力している間(キーボードが出ている間)は戻さない(入力欄が隠れないように)。フォーカスが外れたあとで戻す。
// 【2026-11-11 社長「たまにタップズレが起きる。モンビー中や、起動直後の更新情報を見るとき」→ 見張りが届いていなかった所を足す】
//   ① ページが拡大されたとき(iPhone は user-scalable=no を無視する)は、window.scrollY は0のまま visualViewport だけがずれる。
//      それまでは scrollY しか見ていなかったので気づけなかった。visualViewport の位置・倍率も見る。
//      拡大そのものは index.html の touch-action と、下の gesturestart で止める。残っていた拡大は viewport の書き直しで戻す。
//   ② 見るきっかけに、起動のとき・ほかのアプリから戻ったとき(pageshow / visibilitychange)を足す。
//   ③ ずれを見つけたら、画面の出来事の記録(MH_SCREEN_TRAIL の vv)に残す(次に起きたとき、何がずれていたかが分かる)。
//   ④ 拡大が解けたら resize を1回鳴らして、拡大中に測られた画面の大きさ(🔄横の器・押した点の直し)を測り直させる。
// 見るのは出来事のあった時と、ボタンなどを押した時(click)だけ(毎コマ・演奏中のタッチでは見ない)。演奏の判定・スコアには関わらない。
const MH_PAGE_OFFSET_GUARD=(()=>{
  if(typeof window==='undefined'||typeof document==='undefined')return {state:()=>null,check:()=>{}};
  // 「文字を打っている間」だけ戻さない。キーボードが出ない入力(スライダー・チェック・ボタンなど)は入れない。
  // 【2026-11-23 社長「設定行ったらかぶってて戻れなくなった。このバグも何回目だよ」(台帳 r1119-147)】
  //   モンヒロビートのオプションで判定ラインのスライダー(input type=range)を動かすと、フォーカスがスライダーに残る。
  //   それまでは INPUT を全部「入力中」と数えていたので、その間に iPhone がページを状態表示の高さ(47px)ぶんずらしても戻さず、
  //   🔄横の器ごと上へずれて、左上の「戻る」が状態表示の下に入って押せなくなっていた(保存を押しても戻らない)。
  const NO_KEYBOARD=new Set(['range','checkbox','radio','button','submit','reset','color','file','image','hidden']);
  const editing=()=>{const el=document.activeElement;if(!el)return false;const tag=String(el.tagName||'').toUpperCase();
    if(tag==='INPUT')return !NO_KEYBOARD.has(String(el.type||'text').toLowerCase());
    return tag==='TEXTAREA'||tag==='SELECT'||el.isContentEditable===true;};
  const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0;};
  // いまのずれ。どれも0(倍率は1)が正しい
  const state=()=>{
    const vv=window.visualViewport||null;
    const se=document.scrollingElement||document.documentElement;
    return {
      sx:num(window.scrollX)||num(se&&se.scrollLeft)||num(document.body&&document.body.scrollLeft),
      sy:num(window.scrollY)||num(se&&se.scrollTop)||num(document.body&&document.body.scrollTop),
      ox:vv?num(vv.offsetLeft):0,oy:vv?num(vv.offsetTop):0,
      scale:vv&&Number.isFinite(Number(vv.scale))&&Number(vv.scale)>0?Number(vv.scale):1,
    };
  };
  const zoomed=st=>Math.abs(st.scale-1)>0.01;
  const moved=st=>Math.abs(st.sx)>=1||Math.abs(st.sy)>=1||Math.abs(st.ox)>=1||Math.abs(st.oy)>=1;
  let lastTrailAt=0,zoomFixes=0,zoomFixAt=0,wasBig=false;
  // 拡大が解けたら、画面の大きさを測り直させる(resize を1回鳴らす)。
  // iPhone は拡大している間、window.innerWidth / innerHeight が「見えている範囲」の小ささで返る。そのあいだに測った大きさ
  // (🔄横で回した器・押した点の直し RHYTHM_VIEW_ROTATION が持つ)は、拡大が解けても resize が来ないので小さいまま残り、
  // 器と押した点がその分ずれる。回す仕組みは resize を合図に測り直すので、端末が回ったときと同じ道を通す。
  // 拡大→解けた、の切り替わりの1回だけ鳴らす(鳴らした resize でここへ戻ってきても、もう wasBig は倒れている)
  const remeasure=()=>setTimeout(()=>{try{window.dispatchEvent(new Event('resize'));}catch(_){}},0);
  // 残っている拡大を戻す。viewport の中身を一度書き直すと、ブラウザが initial-scale(1.0)へ合わせ直す。
  // 戻らない端末で繰り返さないよう、3秒に1回・続けて3回まで(倍率が1に戻ったら数え直す)
  const unzoom=()=>{
    const now=Date.now();
    if(zoomFixes>=3||now-zoomFixAt<3000)return;
    const meta=document.querySelector('meta[name="viewport"]');
    const content=meta&&meta.getAttribute('content');
    if(!content)return;
    zoomFixes++;zoomFixAt=now;
    meta.setAttribute('content',content+', minimum-scale=1.0');
    setTimeout(()=>{try{meta.setAttribute('content',content);}catch(_){}},50);
  };
  const reset=()=>{
    if(editing())return;
    try{
      const st=state();
      const bad=moved(st),big=zoomed(st);
      if(big)wasBig=true;
      else{zoomFixes=0;if(wasBig){wasBig=false;remeasure();}}
      if(!bad&&!big)return;
      const now=Date.now();
      if(now-lastTrailAt>5000&&typeof MH_SCREEN_TRAIL!=='undefined'){lastTrailAt=now;MH_SCREEN_TRAIL.push('vv',`s${Math.round(st.scale*100)/100} y${Math.round(st.sy)} o${Math.round(st.ox)},${Math.round(st.oy)}`);}
      if(bad){
        // scrollY が0でも visualViewport だけがずれていることがあるので、0でも呼ぶ
        window.scrollTo(0,0);
        for(const el of [document.scrollingElement,document.documentElement,document.body]){
          if(el&&(el.scrollTop||el.scrollLeft)){el.scrollTop=0;el.scrollLeft=0;}
        }
      }
      if(big)unzoom();
    }catch(_){}
  };
  // iOS は大きさや位置を少し遅れて直すことがあるので、すぐ・少しあと・もう少しあとの3回見る
  let timers=[];
  const soon=()=>{timers.forEach(clearTimeout);timers=[0,150,500].map(ms=>setTimeout(reset,ms));};
  const passive={passive:true};
  window.addEventListener('resize',soon,passive);
  window.addEventListener('orientationchange',soon,passive);
  // ページそのものが動いた時(2026-12-27)。「画面を下まで使う」直しでは、iPhone が高さを短く返している間、ページが時計の帯のぶんだけ指で動けるため。中の一覧の送りでは鳴らない
  window.addEventListener('scroll',soon,passive);
  if(window.visualViewport&&typeof window.visualViewport.addEventListener==='function'){
    window.visualViewport.addEventListener('resize',soon,passive);
    window.visualViewport.addEventListener('scroll',soon,passive);
  }
  // 入力欄から離れた(キーボードが閉じる)あと。次の入力欄へ移っただけのときは戻さない
  document.addEventListener('focusout',()=>setTimeout(()=>{if(!editing())soon();},60),true);
  // 動画の全画面が終わったとき(iPhone の動画は webkitendfullscreen。泡立たないので document の捕まえる段で受ける)
  ['fullscreenchange','webkitfullscreenchange'].forEach(type=>document.addEventListener(type,soon));
  document.addEventListener('webkitendfullscreen',soon,true);
  // 起動のとき・ほかのアプリや通知から戻ったとき(2026-11-11)
  window.addEventListener('load',soon,passive);
  window.addEventListener('pageshow',soon,passive);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')soon();});
  soon();
  // ボタンなどを押したとき(click)にも1回だけ見る。きっかけの合図が何も来ないままずれていても、次のひと押しで戻る。
  // 演奏エリアは click が出ない(自前で touch を止めている)ので、演奏中は動かない。ずれていなければ数を読むだけ
  document.addEventListener('click',reset,{capture:true,passive:true});
  // 2本指の拡大を、どの画面でも始めさせない(Safari だけにある合図。touch-action を知らない古い iOS のため)。
  // 演奏中は 30-rhythm-play.jsx が同じことをしている(回数も数えている)。重ねて止めても変わらない
  ['gesturestart','gesturechange'].forEach(type=>document.addEventListener(type,e=>{if(e.cancelable)e.preventDefault();},{passive:false}));
  return {state,check:soon};
})();
// iPhone(iPad)のホーム画面から開いているか。navigator.standalone は iPhone・iPad の Safari にだけあり、ホーム画面のアプリで true になる。
// Android のホーム画面のアプリは false(本体の「戻る」があるので、履歴の扱いを変えない)
function mhIsIosHomeScreenApp(){
  try{return typeof window!=='undefined'&&!!window.navigator&&window.navigator.standalone===true;}catch(_){return false;}
}
// 指で長押ししたときのメニュー(Android の「画像を保存」「リンクを開く」など)を出さない(2026-11-11 社長「ブラウザのような挙動がある」)。
// iPhone の吹き出しは index.html の -webkit-touch-callout で止めている。こちらは Android 向け。
// 止めるのは指(ペン)で押したときだけ。パソコンの右クリックと、文字の入力欄・select-text の所ではそのまま出す。
// 押した道具を覚えるだけ(数を読んで1つ書くだけ)で、演奏の判定・スコアには関わらない
const MH_TOUCH_MENU_GUARD=(()=>{
  if(typeof window==='undefined'||typeof document==='undefined')return null;
  let lastTouch=false;
  document.addEventListener('pointerdown',e=>{lastTouch=e.pointerType==='touch'||e.pointerType==='pen';},{capture:true,passive:true});
  document.addEventListener('contextmenu',e=>{
    const t=e.target;
    if(t&&typeof t.closest==='function'&&t.closest('input,textarea,[contenteditable]:not([contenteditable="false"]),.select-text'))return;
    const byFinger=e.pointerType==='touch'||e.pointerType==='pen'||(!e.pointerType&&lastTouch);
    if(byFinger&&e.cancelable)e.preventDefault();
  },{capture:true});
  return {byFinger:()=>lastTouch};
})();
// ==== アイコン: lucide-react UMDが不安定なため、インラインSVGで自己完結 ====
const _LI = {};
// lucide公式のSVGパス(strokeベース)。無いものは汎用ドットにフォールバック
const _ICON_PATHS = {
  Heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.5 4.04 3 5.5l7 7Z"/>',
  Zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  Sword: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/>',
  Shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  ShieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
  X: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  Check: '<polyline points="20 6 9 17 4 12"/>',
  Award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  Skull: '<circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M8 20v2h8v-2"/><path d="M12.5 17l-.5-1-.5 1z"/><path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>',
  PlusCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>',
  MinusCircle: '<circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/>',
  Target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  Trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  Timer: '<line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="14" x2="15" y2="11"/><circle cx="12" cy="14" r="8"/>',
  Play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  Sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  Activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  ChevronLeft: '<polyline points="15 18 9 12 15 6"/>',
  ChevronRight: '<polyline points="9 18 15 12 9 6"/>',
  Crown: '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7z"/><path d="M5 20h14"/>',
  Edit3: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  ArrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  ArrowDownCircle: '<circle cx="12" cy="12" r="10"/><polyline points="8 12 12 16 16 12"/><line x1="12" y1="8" x2="12" y2="16"/>',
  ArrowUpCircle: '<circle cx="12" cy="12" r="10"/><polyline points="16 12 12 8 8 12"/><line x1="12" y1="16" x2="12" y2="8"/>',
  Search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  Layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  AlertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  Flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
  RotateCcw: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  Star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  Users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  User: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  HelpCircle: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  BookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  Info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  RefreshCcw: '<polyline points="1 4 1 10 7 10"/><polyline points="23 20 23 14 17 14"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15"/>',
  Coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
  ShoppingBag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  // 鍵(まだもらっていない飾り枠に重ねる。2026-09-16)
  Lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  Gem: '<path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M11 3 8 9l4 12 4-12-3-6"/><path d="M2 9h20"/>',
  Package: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="M3.3 7 12 12l8.7-5"/><path d="M12 22V12"/>',
  Settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.1A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.1A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.1A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.37.35.7.6 1 .3.28.68.42 1.1.4h.1v4h-.1A1.7 1.7 0 0 0 19.4 15Z"/>',
  List: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'
};
const _icon = (name) => (props) => {
  props = props || {};
  const size = props.size || 20;
  const inner = _ICON_PATHS[name] || '<circle cx="12" cy="12" r="4"/>';
  return React.createElement('svg', {
    xmlns:'http://www.w3.org/2000/svg', width:size, height:size, viewBox:'0 0 24 24',
    fill: name==='Heart'||name==='Zap'||name==='Star'||name==='Crown'||name==='Play'||name==='Sparkles' ? 'currentColor' : 'none',
    stroke:'currentColor', strokeWidth: props.strokeWidth||2, strokeLinecap:'round', strokeLinejoin:'round',
    className: props.className||'', style: props.style||{},
    dangerouslySetInnerHTML:{ __html: inner }
  });
};
const Heart=_icon('Heart'), Zap=_icon('Zap'), Sword=_icon('Sword'), Shield=_icon('Shield'), X=_icon('X'), Award=_icon('Award'), Skull=_icon('Skull'), PlusCircle=_icon('PlusCircle'), Target=_icon('Target'), ShieldCheck=_icon('ShieldCheck'), Trophy=_icon('Trophy'), Timer=_icon('Timer'), Play=_icon('Play'), Sparkles=_icon('Sparkles'), Activity=_icon('Activity'), ChevronLeft=_icon('ChevronLeft'), ChevronRight=_icon('ChevronRight'), Crown=_icon('Crown'), Edit3=_icon('Edit3'), ArrowLeft=_icon('ArrowLeft'), Search=_icon('Search'), Layers=_icon('Layers'), AlertCircle=_icon('AlertCircle'), Flag=_icon('Flag'), RotateCcw=_icon('RotateCcw'), MinusCircle=_icon('MinusCircle'), Star=_icon('Star'), Users=_icon('Users'), User=_icon('User'), Check=_icon('Check'), HelpCircle=_icon('HelpCircle'), BookOpen=_icon('BookOpen'), Info=_icon('Info'), RefreshCcw=_icon('RefreshCcw'), ArrowDownCircle=_icon('ArrowDownCircle'), ArrowUpCircle=_icon('ArrowUpCircle'), Coins=_icon('Coins'), ShoppingBag=_icon('ShoppingBag'), Gem=_icon('Gem'), Package=_icon('Package'), Settings=_icon('Settings'), List=_icon('List'), Lock=_icon('Lock');


// --- Helpers ---
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const BATTLE_SPEEDS = [1, 1.5, 2, 3, 4];
const normalizeBattleSpeed = (value) => BATTLE_SPEEDS.includes(Number(value)) ? Number(value) : 1;
const BATTLE_SPEED_KEY = 'mh_battle_speed_v1';
// 新しいバージョンのお知らせ(画面の上へ出るバナー)の出し方。
// 2026-09-12・ユーザー依頼「更新バナーのオンオフをゲーム上の設定で出来るようにしたい」。
//   'FULL' … 横いっぱいのボタンで「新しいバージョンがあります　更新する」(これまでの形)
//   'MINI' … 小さく「更新あり」だけ出す
//   'OFF'  … 出さない(設定 →「ゲームを更新」からいつでも更新できる)
// 既定は 'FULL'。保存が無い既存ユーザーはこれまでと同じ見え方になる。
const UPDATE_NOTICE_STYLES = ['FULL', 'MINI', 'OFF'];
const normalizeUpdateNoticeStyle = (value) =>
  UPDATE_NOTICE_STYLES.includes(String(value)) ? String(value) : 'FULL';
const UPDATE_NOTICE_STYLE_KEY = 'mh_update_notice_style_v1';
// 手札のカードのダブルタップとみなす間隔(ミリ秒)。1回目で選び、この間に同じカードを押すと説明を出す
const CARD_DOUBLE_TAP_MS = 350;
const BATTLE_SCREEN_STYLES = ['TACTICS_OLD', 'TACTICS_NEW'];
const normalizeBattleScreenStyle = (value) =>
  BATTLE_SCREEN_STYLES.includes(String(value)) ? String(value) : 'TACTICS_NEW';
const BATTLE_SCREEN_STYLE_KEY = 'mh_battle_screen_style_v1';
const BATTLE_SCREEN_STYLE_LABELS = Object.freeze([
  { id:'TACTICS_OLD', label:'タクティクス旧', note:'従来のタクティクス表示' },
  { id:'TACTICS_NEW', label:'タクティクス新', note:'2×2の新しい表示' },
]);
// バトルの見た目の設定(2026-09-24 ユーザー指示「バトル設定を作って。タクティクスの旧画面とかあるし何項目か」)。
// 見た目だけに効き、戦闘の計算・進行・ランキングには触れない。保存は新しいキー1つに項目をまとめる。
// ★読むときは必ず normalizeBattleFxSettings を通す。項目を足しても、足す前に保存した人は既定値で補われる
const BATTLE_FX_SETTINGS_KEY = 'mh_battle_fx_v1';
// メモリの少ない端末か。ブラウザが教える大きさ(GB・Android の Chrome など。丸めた値)が 4 以下なら真。メモリを多く使う新しい演出を、落ちないように今までの演出のままにする時に見る
//   ★教えてくれない端末(iPhone など)・数字が読めない時は偽(新しい演出のまま)。保存はしない・設定も書き換えない
//   「画面の軽さ」を豪華・標準にしていても効く(自分で選んだのか初めのままなのかは、保存の形では見分けられないため)。軽め・最軽量は、もともと新しい演出を使わない
const FX_LOW_MEMORY_GB = 4;
const fxLowMemoryDevice = () => { try { const gb = typeof navigator !== 'undefined' ? navigator.deviceMemory : undefined; return typeof gb === 'number' && Number.isFinite(gb) && gb > 0 && gb <= FX_LOW_MEMORY_GB; } catch (e) { return false; } };
// 画面の軽さの段階。軽いほど動きと飾りを減らす(見た目だけ。戦闘の計算・進行・ランキングには触れない)
//   RICH     … 豪華。すべての飾りと演出(いままでの見た目)
//   STANDARD … 標準。枠・カード・輪の飾りの動き(光の筋・またたき・回転)を止める。飾りの見た目・モンスターの待機・攻撃の演出は残す
//   LIGHT    … 軽め。さらに敵と味方の待機の動きを止め、敵の攻撃の全画面の演出を当たりの光と技名だけにする
//   MINIMAL  … 最軽量。省エネの「軽量」と同じ表示をバトルで使う
const BATTLE_FX_LOADS = Object.freeze(['RICH', 'STANDARD', 'LIGHT', 'MINIMAL']);
const normalizeBattleFxSettings = (value) => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    idleMotion: v.idleMotion === 'OFF' ? 'OFF' : 'ON',
    shake: v.shake === 'OFF' ? 'OFF' : 'ON',
    // 画面の軽さ(2026-09-24 ユーザー指示「バトル設定で軽い画面でも出来るの作って 4種類ぐらい」)。
    // ★足す前に保存した人(load が無い)は RICH(いままでの見た目)で始まる
    load: BATTLE_FX_LOADS.includes(v.load) ? v.load : 'RICH',
    // 操作が無いときの一時停止(2026-09-25 ユーザー指示「それも設定で作って」)。
    // ★既定は OFF(休ませない)。5秒で止まるのが「動きが止まった」ように見えていたため、選んだ人だけ休ませる
    restPause: v.restPause === 'ON' ? 'ON' : 'OFF',
    // 重いときに画面の軽さを自動で下げる(2026-09-28 ユーザー指示「モンビーみたいに重さチェックやその他点検ツールを取り入れて
    // 軽くて見た目が良く出来る仕組みを作って」)。モンヒロビートの「重いときは演出を自動で控えめに」と同じ考え方。
    // ★既定は OFF(下げない)(2026-10-01 ユーザー指示「デフォルトはオフにして」)。自動で下げると敵の待機の動きなどが止まり、
    //   「動いていない」ように見えていたため、使いたい人だけ ON にする。すでに ON で保存していた人は、60-app.jsx の一度きりの移行で OFF にする
    //   下げたぶんは保存せず、アプリを開き直すと元の軽さに戻る
    autoLoad: v.autoLoad === 'ON' ? 'ON' : 'OFF',
    // ボスの必殺技ムービー(2026-09-25 ユーザー指示「設定でオンオフもつけて」)。
    // ★足す前に保存した人(specialMovie が無い)は ON(流す)で始まる
    specialMovie: v.specialMovie === 'OFF' ? 'OFF' : 'ON',
    // バトルの合間・始まり・終わりの演出(2026-10-01 ユーザー指示「設定で色々変えられるようにして」)。
    // ★足す前に保存した人(項目が無い)は、すべて既定(出す)で始まる。見た目だけに効き、戦闘の計算・進行・ランキングには触れない
    phaseBanner: v.phaseBanner === 'OFF' ? 'OFF' : 'ON',
    // BOSS … 最後のWAVE(FINAL BOSS)だけ出す(2026-12-07 r1207-008 ②-10)。読めない値は ON(出す)に戻る
    waveIntro: ['ON', 'BOSS', 'OFF'].includes(v.waveIntro) ? v.waveIntro : 'ON',
    defeatFx: v.defeatFx === 'OFF' ? 'OFF' : 'ON',
    // 成長・合流・アシストカードの結果の演出。FULL=ふつう / SHORT=短め(半分の長さ) / OFF=出さない
    resultFx: ['FULL', 'SHORT', 'OFF'].includes(v.resultFx) ? v.resultFx : 'FULL',
    countUp: v.countUp === 'OFF' ? 'OFF' : 'ON',
    endFx: v.endFx === 'OFF' ? 'OFF' : 'ON',
    // 当たりの間(2026-11-11 社長「当たりの間は入れる・設定で切れる・はじめは入」)。攻撃が当たった瞬間に、画面の動きを一瞬だけ止める。
    // ★足す前に保存した人(hitStop が無い)は ON(入れる)で始まる。見た目だけに効き、戦闘の計算・進行・ランキングには触れない
    hitStop: v.hitStop === 'OFF' ? 'OFF' : 'ON',
  };
};
// 設定画面に並べる項目。文言はここだけに書く(設定画面・ヘルプの説明と食い違わせない)
const BATTLE_FX_SETTING_ITEMS = Object.freeze([
  { key:'load', title:'画面の軽さ',
    desc:'バトル画面の飾りと演出の量です。スマホが熱くなる・動きがかくつくときは、軽いほうを選んでください。仲良し度などが上がったときの演出も、軽いほど控えめになります。ダメージや進行は変わりません。',
    options:[
      { id:'RICH', label:'豪華', note:'全ての飾りと演出' },
      { id:'STANDARD', label:'標準', note:'飾りの動きを止める' },
      { id:'LIGHT', label:'軽め', note:'待機の動きも止める' },
      { id:'MINIMAL', label:'最軽量', note:'1番軽い表示' },
    ] },
  { key:'autoLoad', title:'重いときは自動で軽く',
    desc:'タクティクス新画面で動きのかくつきが続いたとき、画面の軽さを一段ずつ自動で下げます（「軽め」まで）。下げたぶんは、アプリを開き直すか画面の軽さを選び直すと元に戻ります。ダメージや進行は変わりません。',
    options:[{ id:'ON', label:'自動で下げる', note:'かくつきを防ぐ' }, { id:'OFF', label:'下げない', note:'選んだ軽さのまま' }] },
  { key:'restPause', title:'操作がないときの一時停止',
    desc:'タクティクス新画面で、5秒ほど何も操作せず戦闘も進んでいないあいだ、飾りやモンスターの動きを一時停止してスマホを休ませます。画面に触れるか戦闘が進むと、止まったところからすぐに動き出します。',
    options:[{ id:'OFF', label:'止めない', note:'いつも動かす' }, { id:'ON', label:'5秒で止める', note:'スマホが熱くなりにくい' }] },
  { key:'idleMotion', title:'待機中の動き',
    desc:'待っているあいだのモンスターの動き（翼の羽ばたき・しっぽや花の揺れなど）と、タクティクス新画面の枠の飾り・敵の待機の動き、WAVEのあとの画面の飾りの動きです。攻撃の演出はどちらでも出ます。',
    options:[{ id:'ON', label:'動かす', note:'いつもの見た目' }, { id:'OFF', label:'止める', note:'画面が軽くなる' }] },
  { key:'shake', title:'画面の揺れ',
    desc:'会心の一撃・大技・ボスの攻撃などで画面が揺れる演出と、攻撃を受けた枠の揺れです。止めても光や数字は出ます。',
    options:[{ id:'ON', label:'揺らす', note:'いつもの見た目' }, { id:'OFF', label:'揺らさない', note:'酔いやすい人向け' }] },
  { key:'hitStop', title:'当たりの間',
    desc:'攻撃が当たった瞬間に、画面の動きをほんの一瞬だけ止めて、当たった手ごたえを出します。会心の一撃と、敵を倒したときは少し長く止まります。バトルの速さを上げているときは、そのぶん短くなります。ダメージや進行は変わりません。',
    options:[{ id:'ON', label:'入れる', note:'当たった手ごたえが出る' }, { id:'OFF', label:'入れない', note:'止めずに流す' }] },
  { key:'specialMovie', title:'必殺技ムービー',
    desc:'タクティクスバトルの覚醒ムーが必殺技「アポカリプス」を使うとき、画面を切り替えてムービーを流します。流さないときは、いつもの演出で短く進みます。ダメージや進行は変わりません。',
    options:[{ id:'ON', label:'流す', note:'画面いっぱいで見せる' }, { id:'OFF', label:'流さない', note:'いつもの演出で短く' }] },
  { key:'phaseBanner', title:'場面切り替えの帯',
    desc:'WAVEのあとの強化の画面や、ラン開始時の勇者モン選び・配置・アシストカードへ切り替わるとき、画面の真ん中を横切る帯を出します。操作は止まりません。',
    options:[{ id:'ON', label:'出す', note:'何の画面か知らせる' }, { id:'OFF', label:'出さない', note:'すぐ画面だけ出す' }] },
  { key:'waveIntro', title:'WAVEのはじまりの演出',
    desc:'バトルが始まるたびに、画面の真ん中へ「WAVE ○」と相手の名前を出します。最後のWAVEは「FINAL BOSS」です。「ボスだけ」にすると最後のWAVEだけ出します。操作は止まりません。',
    options:[{ id:'ON', label:'出す', note:'WAVEと相手を見せる' }, { id:'BOSS', label:'ボスだけ', note:'最後のWAVEだけ' }, { id:'OFF', label:'出さない', note:'すぐバトルへ' }] },
  { key:'defeatFx', title:'敵を倒したときの演出',
    desc:'敵を倒した瞬間に、白い閃光とともに敵が消え、そのあとに「VICTORY!」を出してからWAVEリザルトへ進みます。出さないときは、すぐリザルトへ進みます。',
    options:[{ id:'ON', label:'出す', note:'VICTORY!を見せる' }, { id:'OFF', label:'出さない', note:'すぐリザルトへ' }] },
  { key:'resultFx', title:'成長・合流・アシストカードの結果',
    desc:'トレーニング・供モンの合流・アシストカードのあとに出る、結果の画面の長さです。「短め」は半分の長さ、「出さない」は結果の画面を飛ばして先へ進みます。結果は強化の画面やステータスで確認できます。',
    options:[{ id:'FULL', label:'ふつう', note:'じっくり見せる' }, { id:'SHORT', label:'短め', note:'半分の長さ' }, { id:'OFF', label:'出さない', note:'すぐ先へ進む' }] },
  { key:'countUp', title:'数字が増える動き',
    desc:'トレーニングの結果・WAVEリザルト・勝敗の画面などで、数字が元の値から新しい値へ増えていく動きです。消すと、最初から新しい値を出します。',
    options:[{ id:'ON', label:'増える', note:'駆け上がる' }, { id:'OFF', label:'すぐ出す', note:'最初から最後の値' }] },
  { key:'endFx', title:'ラン終了の飾り',
    desc:'CHAMPIONの紙ふぶきや王冠、敗北・リタイアの演出などの飾りです。スコアなどの内容はそのまま出ます。',
    options:[{ id:'ON', label:'出す', note:'紙ふぶきなど' }, { id:'OFF', label:'出さない', note:'内容だけ出す' }] },
]);
const UPDATE_NOTICE_STYLE_LABELS = Object.freeze([
  { id: 'FULL', label: 'ふつう', note: '横いっぱいに出す' },
  { id: 'MINI', label: '小さく', note: '端に小さく出す' },
  { id: 'OFF', label: '出さない', note: '設定から更新する' },
]);
// 画面に出す版の日時(JST・version.json の build と同じ値)。index.html が window.__mhBuildDate で渡す(tools/stamp-version.js が打つ)。
// 本体の中に日時を書くと、ビルドのたびに本体の中身が変わり、GAME_BUILD(中身のハッシュ)も毎回変わって、
// 事前ダウンロードにためた本体を使えないため(2026-10-27 速さ部)。読めないとき(本体だけを vm で動かす検査など)は空にする
const BUILD_DATE = (typeof window !== 'undefined' && typeof window.__mhBuildDate === 'string') ? window.__mhBuildDate : '';

// --- ブリーダーレベル/絆レベル: WAVEクリアごとに獲得する経験値。WAVEが進むほど段階的に増加するが、
// 10WAVE制覇時の合計は旧仕様(一律10XP×10WAVE=100)と変わらない
const WAVE_XP_TABLE = [4, 5, 6, 7, 8, 10, 12, 14, 16, 18];
const waveXpGain = (waveNum, mult) => Math.round((WAVE_XP_TABLE[waveNum - 1] || 0) * mult);
const xpForWavesCleared = (wavesCleared, mult) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveXpGain(w, mult);
  return sum;
};
// --- ゴールド: WAVEクリアごとに獲得。経験値と同じ配分でWAVEが進むほど段階的に増加するが、
// 10WAVE制覇時の合計は旧仕様(一律100G×10WAVE=1000、Normal基準)と変わらない
const WAVE_GOLD_TABLE = WAVE_XP_TABLE.map(v => v * 10);
const waveGoldGain = (waveNum, mult) => Math.round((WAVE_GOLD_TABLE[waveNum - 1] || 0) * mult);
const goldForWavesCleared = (wavesCleared, mult) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveGoldGain(w, mult);
  return sum;
};

// ===== バトルモード =====
// チャレンジモード … これまでの通常バトル(強化フェーズあり・ランキング対象)
// クイックモード   … 強化フェーズなし。WAVEごとに味方が自動成長し、経験値とダイヤだけ1.5倍
//
// 増える値はここだけで決まる。バトル本体は複製せず、この定義とモードの分岐で振る舞いを変える。
const BATTLE_MODE_CHALLENGE = 'challenge';
const BATTLE_MODE_QUICK = 'quick';
// 種族チャレンジはデバッグのバトルモード入口だけに合流させる。
// 通常プレイの公開配列には含めず、固定計画2/4では結果も保存しない。
const BATTLE_MODE_SPECIES_CHALLENGE = 'speciesChallenge';
// 敵が技を持ち、1ターン前の予告を読んで受け方を決めるモード。
// 設計の正本: docs/spec/BATTLE_NEW_MODE_PLAN.md
//
// ★idは保存キー(mh_tactics_*)と全国ランキング(Tactics<難易度>)へ焼き付くので、公開後に変えない。
//   画面に出す名前はまだ決まっていないため label は仮のまま置く
//   (idと表示名は一致していなくてよい。プロ=pro のように揃っているのは結果であって決まりではない)。
// ★BATTLE_MODES へは入れない。極限チャレンジ・種族チャレンジと同じく外に置き、
//   モード選択の一覧で公開フラグ付きに合流させる
//   (既存3モードの「同じ見出しを同じ順で並べる」検査と、公開配列の作り方を壊さないため)。
const BATTLE_MODE_TACTICS = 'tactics';
// タクティクスバトルの中のモード。クラシックバトルの「チャレンジ／種族チャレンジ／プロ」と
// 同じ並びを、盤面がタクティクスの側にも用意する(2026-09-20 ユーザー指示
// 「通常/極限、種族とかはどっちのモードにもあるように」)。
// ★idはどちらも保存キーとランキングへ焼き付く。公開後に変えない
//   tacticsSpecies … mh_tactics_species_challenge_progress_v1 / TacticsSpecies-<血統>-<難易度>
//   tacticsPro     … mh_tactics_pro_*                          / TacticsPro<難易度>
const BATTLE_MODE_TACTICS_SPECIES = 'tacticsSpecies';
const BATTLE_MODE_TACTICS_PRO = 'tacticsPro';
// 盤面が「1体ずつライフを持つ」側のモード。バトルの中身の分岐(isTacticsMode)はこの3つ共通
const TACTICS_BATTLE_MODES = Object.freeze([
  BATTLE_MODE_TACTICS, BATTLE_MODE_TACTICS_SPECIES, BATTLE_MODE_TACTICS_PRO,
]);
// 難易度ごとの自己ベスト・クリア回数・最高到達WAVEを持つモード。
// 種族チャレンジは「種族×難易度」で持つので、ここには入れない
const TACTICS_SCORE_MODES = Object.freeze([BATTLE_MODE_TACTICS, BATTLE_MODE_TACTICS_PRO]);
// イベント・レイドボス「ジャック」の専用の1戦(docs/spec/RAID_BOSS_JACK.md)。A=ベースモン協力戦 / B=マスモンの累計ダメージ。
// 盤面・行動表はタクティクスと同じ(isTacticsMode が真になる)が、**既存の記録には一切書かない**:
//   ・自己ベスト・クリア回数・最高到達WAVE(TACTICS_SCORE_MODES に入れない・modeKeyPrefix は使われない接頭辞を返す)
//   ・全国ランキング(modeHasRanking は false・submitRunScoreOnce は手前で return・rankingDifficultyForMode は例外)
//   ・絆経験値・ゴールド・クリア報酬(ラン進行を持たない専用の1戦なので、結果は raidJackSubmitHit だけが送る)
// 与ダメージは新しい表 raid_jack_hits へ、端末の記録は新しいキー mh_raid_jack_v1 へだけ書く。
// TACTICS_BATTLE_MODES は3つのまま触らない(tactics-modes-check.js が3つを固定で見ている)。
const BATTLE_MODE_RAID_JACK_A = 'raidJackA';
const BATTLE_MODE_RAID_JACK_B = 'raidJackB';
const RAID_JACK_BATTLE_MODES = Object.freeze([BATTLE_MODE_RAID_JACK_A, BATTLE_MODE_RAID_JACK_B]);
const isRaidJackMode = (mode) => RAID_JACK_BATTLE_MODES.includes(mode);
const EMPTY_TACTICS_RECORD = Object.freeze({ hs: Object.freeze({}), clears: Object.freeze({}), waves: Object.freeze({}) });
// 種族チャレンジを一般公開するかどうかの1つのスイッチ。
// false のあいだは
//   ・通常プレイのBATTLE MODEへ出さない(デバッグのバトルモード入口からだけ見える)
//   ・クリアしても全国ランキングへ送らない
//   ・ヘルプの項目・更新履歴・助手の告知・BGMアレンジの「種族」タブも出さない
// true にするとこれらが同時に出る。
// 2026年8月にユーザーの指示で公開した。実装側から勝手に false へ戻さない
// (戻すと、すでに遊んだ人の全国ランキングだけが止まる)。
const SPECIES_CHALLENGE_PUBLIC_RELEASE = true;
// 新モードを一般公開するかどうかの1つのスイッチ。種族チャレンジとまったく同じ作り。
// false のあいだは
//   ・モード選択へ出さない(デバッグのバトルモード入口からだけ見える)
//   ・クリアしても全国ランキングへ送らない
// 画面に出す名前が決まり、敵の行動と供モン加入の調整が入ってから true にする。
// 一度 true にしたあとは、実装側から勝手に false へ戻さない
// (戻すと、すでに遊んだ人の全国ランキングだけが止まる)。
const TACTICS_MODE_PUBLIC_RELEASE = false;
// アカウント連携(Google でクラウドに保存・26-cloud-auth.jsx ほか)。ヘルプの一覧(19-difficulties-and-rules.jsx)が読み込みのときに印を読むので、ここ(前のほう)に置く
// 2026-12-11 社長の決め r1211-024: 止め絵を見せずにサイレント公開(更新履歴・ヘルプ・助手の告知はまだ出さない → CLOUD_BACKUP_NOTICE_RELEASE)
const CLOUD_BACKUP_PUBLIC_RELEASE = true;
const CLOUD_BACKUP_NOTICE_RELEASE = true; // 2026-12-11 社長の決め r1211-029: 説明がそろったのでお知らせ(更新履歴・ヘルプ・HOME のおすすめ)も出す
// ビートクエスト体験版のヘルプの節(beat-quest・2026-12-15)の印。告知(更新情報・助手の告知・お話)は社長「告知を出してから15時にあけて」で印なしで先に出す。
//   ヘルプの一覧は読み込みの時に1回だけ作るので、あとの部品の BEAT_QUEST_RELEASE(39-beat-quest.jsx)はその時まだ読めない(偽になる)。そのため印をここ(前の部品)に置く。
//   ★15時に BEAT_QUEST_RELEASE を真にするとき、これも一緒に真にする(両方が真のときだけ出る・17-release の RELEASE_FLAGS.beatQuestTrial)
const BEAT_QUEST_TRIAL_NOTICE_RELEASE = true; // 2026-12-16 体験版のお休み中は偽(お知らせの一覧を作る時は BEAT_QUEST_RELEASE が読めず、こちらだけで決まって「戻ってきました」が出てしまった)
// ビートクエストの順位(総合力・物語・モンスターのLv.・r1226-822・39-beat-quest-record-rank.jsx)の公開の印。画面・通信・更新履歴・ヘルプが、これ1つで一緒に出る(一覧は読み込みの時に1回だけ作るので、ここに置く)
//   偽に戻すと、画面も通信も出なくなる(載った記録と端末の控えは消さない)
const BEAT_QUEST_RECORD_RANK_RELEASE = true;
// ビートクエストの隊を見る(フレンドのプロフィールとランキングの行から・r1226-920・923・39-beat-quest-visit.jsx)の公開の印。画面・通信・更新履歴・ヘルプが、これ1つで一緒に出る(社長 r1226-936「この形で公開へ」)
//   偽に戻すと、画面も通信も出なくなる(届いた隊・見せる切り替え・端末の控えは消さない)
const BEAT_QUEST_VISIT_RELEASE = true;
// ビートダンジョン・無限回廊(本体・違う遊び・お話)のヘルプと更新履歴を出す印。ヘルプと更新履歴の一覧は読み込みの時に1回だけ作るので、
//   あとの部品の印(39・80 の rhythmDungeonOpen ほか)はその時まだ読めず、公開しているのに頁が出なかった(2026-12-22 総点検22番)。そのため印をここ(前の部品)に置く。
//   ★39-rhythm-dungeon.jsx の公開の印を下ろすときは、これも一緒に下ろす(食い違いは tools/help-live-flags-check.js が見張る)
const RHYTHM_DUNGEON_NOTICE_RELEASE = true;
// タクティクスバトルの公開は2段階。β版では**タクティクスプロだけ**遊べるようにする
// (2026-09-20 ユーザー指示「公開の前にβ版としてプロモードだけ出来るようにして」)。
// true のあいだは
//   ・モンヒロバトルの入口にタクティクスバトルが出る(「β版」と分かるように出す)
//   ・中に3つのカードが並び、遊べるのはタクティクスプロだけ。ほかの2つは「準備中」
//   ・タクティクスプロのスコアは**β版専用の行**(TacticsProBeta<難易度>)へ送る
// 本公開(TACTICS_MODE_PUBLIC_RELEASE)を立てると、3モードすべてが遊べるようになり、
// ランキングも TacticsPro<難易度> へ切り替わるので、本番の順位は空から始まる。
// ★β版の行は消さない。モンヒロビートの週間ランキングが週IDで区切るのと同じ考え方で、
//   キーを変えるだけにしておく(消す作業はSupabaseの管理接続が要るうえ、戻せない)。
// 一度 true にしたあとは、実装側から勝手に false へ戻さない
// (戻すと、すでに遊んだ人の全国ランキングだけが止まる)。
const TACTICS_BETA_PRO_RELEASE = true;
// イベント回想の出し分け。公開前の機能の会話は、一覧にも出さない
// (モードが見えていないのに会話だけ並ぶと、何の話か分からないうえに中身が見えてしまう)。
// EVENT_REPLAYS(data/assistants.js)は releaseFlag という「呼び名」しか持たないので、
// その名前→公開しているか の対応をここで持つ。イベントを増やすときはここへ1行足す
const EVENT_REPLAY_RELEASE_FLAGS = Object.freeze({
  tacticsBattle: TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE,
  // ジャックのストーリーと遊び方の話(releaseFlag: 'raidJack')。RELEASE_FLAGS は後ろの部品で作られるので、読み込み時ではなく見るたびに引く。
  // ★値で書くと、あとの部品の const を読み込み時に触って「初期化の前に使っている」で画面が真っ白になる(2026-10-04に実際に起きた)
  get raidJack() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.raidJack === true; },
  get raidJackRhythm() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.raidJackRhythm === true; },
  // マスモンを呼ぶ・ビートLvの知らせ(rhythm_masu_call_2026_10_07)。2026-10-07 にここへ足し忘れ、
  // 「公開前」扱いになって HOME で流れず回想にも出なかった(ユーザー報告「ストーリー流れなかった」)。
  // 見張り: tools/boot/event-replay-release-flag-check.js
  get rhythmMulti() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmMulti === true; },
  // 難易度 HELL のお話(rhythm_hell_story・2026-10-11)。HELL の公開まで回想にも出さない
  // デバッグの「公開の印が真だったら」(rhythmHellOpen・data/rhythm-mode.js)のときも出す。本番の印は RELEASE_FLAGS.rhythmHell
  get rhythmHell() { return typeof rhythmHellOpen === 'function' ? rhythmHellOpen() : (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmHell === true); },
  // 助手とおしゃべりのお話(assistant_chat_story・2026-10-14)。おしゃべりの公開と一緒に出る
  get assistantChat() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantChat === true; },
  // 助手4人がタイプを教えるお話(tactics_types・2026-10-17)。ヘイトとタイプの公開(RELEASE_FLAGS.tacticsHate・2026-10-18)と一緒に出る
  get tacticsTypes() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.tacticsHate === true; },
  // あつの加入のお話(atsu_join_2026_10_22・2026-10-22)。あつの公開と一緒に出る
  get assistantAtsu() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantAtsu === true; },
  // きゅうこの加入のお話(kyuko_join_2026_10_22・2026-10-22)。きゅうこの公開と一緒に出る
  get assistantKyuko() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantKyuko === true; },
  // ソラシドのお話(2026-10-27〜台本を書いている途中)。ソラシドの公開と一緒に出る
  get assistantSorashido() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantSorashido === true; },
  // えるびんの加入のお話(2026-11-05)。えるびんの公開と一緒に出る
  get assistantErubin() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantErubin === true; },
  // MFバトルカードのはじまり(card_battle_intro_2026・2026-10-24)。MFバトルカードの公開と一緒に出る
  get cardBattle() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.cardBattle === true; },
  // モンヒロビート本オープンのお話(rhythm_grand_open・2026-11-07)。本オープンの印と一緒に出る
  get rhythmGrandOpen() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmGrandOpen === true; },
  // 本オープンの予告のお話(rhythm_grand_open_teaser)。予告の印で出て、本オープンのあとも回想に残す
  get rhythmGrandOpenTeaser() { return typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.rhythmGrandOpenTeaser === true || RELEASE_FLAGS.rhythmGrandOpen === true); },
  // モンヒロサクセス 第1話(monsuc_beta_ep1・2026-11-14)。β版の前に先に出す予告のお話。β版の公開の印とは別
  get monsucStoryEp1() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucStoryEp1 === true; },
  // モンヒロサクセス 第2話(monsuc_beta_ep2・2026-11-15)。β版の公開の印 monheroSuccess と一緒に出る
  get monsucStoryEp2() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monheroSuccess === true; },
  // 個人杯のお話(2026-10-31)。公開の印は 99-card-cup.jsx の cardCupOpen(あとの部品なので見るたびに引く)
  get cardCup() { return typeof cardCupOpen === 'function' && cardCupOpen() === true; },
  // クリスマスのひとりで進める物語の序章(xmas_story_00・台帳 r1126-013)。11/27 13:00 から読める(r1126-060 で前倒し)(17-release の RELEASE_FLAGS.xmasStoryPrologue)
  get xmasStoryPrologue() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.xmasStoryPrologue === true; },
  // クリスマスのレイド「もうひとつの聖夜」のお話(raid_xmas_story_*・r1126-026)。レイドの開始 11/28 10:00 から(17-release の RELEASE_FLAGS.raidXmas・見るたびに時刻で決める)
  // ビートダンジョンのお話(rhythm_dungeon_story_1〜5・2026-12-10)。公開の印は 17-release の RELEASE_FLAGS.rhythmDungeonStory
  get rhythmDungeonStory() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmDungeonStory === true; },
  // ビートクエスト第1章のお話(bq_ch1_ep1〜10・2026-12-12 r1212-002)。公開の印は 17-release の RELEASE_FLAGS.beatQuestStory(ビートクエスト本体の印と同じ)
  get beatQuestStory() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.beatQuestStory === true; },
  // クリスマスのイベントが終わったあと(特別編が過去イベントに並ぶ)
  get xmasEnded() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.xmasEnded === true; },
  get raidXmas() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.raidXmas === true; },
  // お正月イベントのお話(newyear_2027)。1/1 0:00 から(見るたびに時刻で決める)
  get newyearOmikuji() { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.newyearOmikuji === true; },
});
const eventReplayReleased = (event) => !event?.releaseFlag || EVENT_REPLAY_RELEASE_FLAGS[event.releaseFlag] === true;
// 期間が終わったイベントのお話は、見ていなくても回想から誰でも読める(台帳 r1206-031 追記2・社長「終わったら誰でも」)。
//   期間中は今までどおり、見た人だけ。ここで足すのは「読める」だけで、見た印(保存)は書き換えない・報酬もない・「見たお話 n/m」の数え方も変えない
//   終わりの時刻は data/rhythm-event.js の各イベントの endAt と同じ(ジャック 11/1 4:00・クリスマス 12/31 4:00・交響祭 9/21 4:00・ゲリラ杯 9/14 5:00)
// ★期間の決まったイベントのお話の「終わり」は、下の EVENT_STORY_PERIODS の1か所にまとめる(台帳 r1206-031 追記・社長 12/7「古いイベントなんだからどことか関係なくない？」)。
//   story … そのイベントのお話の id(EVENT_REPLAYS・mh_rhythm_event_story_v1 の id)/ endAt … 終わりの時刻(data/rhythm-event.js・35-raid-*.jsx の endAt と同じ)
//   closing … 終わったあとに流すために作ったお話(閉幕・終章)。終わってから2週間(報酬の受取期限と同じ幅)だけ自動で流す
//   replayAll … 終わったら回想から誰でも読める(追記2)。書いていないイベントは今までどおり見た人だけ
//   食い違いは tools/battle/ended-event-check.js が見る
const EVENT_STORY_CLOSING_GRACE_MS = 14 * 24 * 60 * 60 * 1000;
const EVENT_STORY_PERIODS = Object.freeze([
  Object.freeze({ id:'newyear_2027', name:'みんなの初詣', story:/^newyear_2027/, endAt:'2027-01-08T04:00:00+09:00',
    closing:Object.freeze([]), replayAll:true }),
  Object.freeze({ id:'halloween_night_2026', name:'ハロウィン・ナイト／カボチャの大王ジャック', story:/^(halloween_night_2026_|raid_jack_)/, endAt:'2026-11-01T04:00:00+09:00',
    closing:Object.freeze(['raid_jack_ending_cleared', 'raid_jack_ending_notcleared']), replayAll:true }),
  Object.freeze({ id:'xmas_2026', name:'聖夜の名探偵', story:/^(xmas_story_|raid_xmas_|xmas_special_)/, endAt:'2026-12-31T04:00:00+09:00',
    closing:Object.freeze(['raid_xmas_ending_cleared', 'raid_xmas_ending_notcleared']), replayAll:true }),
  Object.freeze({ id:'symphony_2026_09_17', name:'異世界交響祭', story:/^symphony_2026_09_17/, endAt:'2026-09-21T04:00:00+09:00',
    closing:Object.freeze(['symphony_2026_09_17_thanks']), replayAll:true }),
  Object.freeze({ id:'weekend_2026_09_11', name:'モンヒロビート杯', story:/^monbeat_cup_2026_09/, endAt:'2026-09-14T05:00:00+09:00',
    closing:Object.freeze(['monbeat_cup_2026_09_thanks']), replayAll:true }),
  Object.freeze({ id:'pandora_wings_2026_11_02', name:'鍵の向こう側へ', story:/^pandora_wings_2026_/, endAt:'2026-11-09T04:00:00+09:00',
    closing:Object.freeze(['pandora_wings_2026_ep8']) }),
  Object.freeze({ id:'flower3_2026_11_23', name:'咲かせて！ハナウタ・ノート', story:/^flower3_2026_/, endAt:'2026-11-30T00:00:00+09:00',
    closing:Object.freeze(['flower3_2026_ep8']) }),
]);
const eventStoryPeriodOf = (id) => {
  const s = String(id || '');
  return EVENT_STORY_PERIODS.find(p => p.story.test(s)) || null;
};
// このお話を、いま HOME などで**自動で**流してよいか(回想から自分で読むのは別・eventReplayEnded)。
//   期間の決まったイベントのお話は、終わったら流さない(見た人・参加した人でも同じ。見た印は読むだけ)。閉幕・終章だけは終わってから2週間。
//   イベントに属さないお話は true(ほかの条件で決める)。見るたびに数え直す(CLAUDE.md ⑥-4)
const eventStoryAutoPlayOpen = (id, now = Date.now()) => {
  try {
    const period = eventStoryPeriodOf(id);
    if (!period) return true;
    const end = Date.parse(period.endAt);
    if (!Number.isFinite(end) || !Number.isFinite(now)) return false;
    if (now < end) return true;
    return period.closing.includes(String(id)) && now < end + EVENT_STORY_CLOSING_GRACE_MS;
  } catch (e) { return false; }
};
const EVENT_REPLAY_END_AT = EVENT_STORY_PERIODS.filter(p => p.replayAll).map(p => [p.story, p.endAt]);
const eventReplayEnded = (event, now = Date.now()) => {
  try {
    const id = String(event?.id || '');
    const hit = EVENT_REPLAY_END_AT.find(([re]) => re.test(id));
    return !!hit && now >= Date.parse(hit[1]);
  } catch (e) { return false; }
};
// 画面に並べるイベント回想。3か所(プロフィール・回想一覧・再生)が同じ並びを見るための唯一の入口
// ★日付(date)の新しい順に並べる(2026-09-24・ユーザー指示「日付でも管理されるようにして」)。
//   日付の無い・壊れた項目はいちばん下へ。同じ日時どうしは書いた順のまま(sort は安定)
const eventReplayDateMs = (event) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/.exec(typeof event?.date === 'string' ? event.date : '');
  if (!m) return null;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0) - 9, +(m[5] || 0));
  return Number.isFinite(ms) ? ms : null;
};
// 一覧に出す日付の文字(例: 2026/09/24)。日付が無ければ空
const eventReplayDateText = (event) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(typeof event?.date === 'string' ? event.date : '');
  return m ? `${m[1]}/${m[2]}/${m[3]}` : '';
};
// 会話の台本(EVENT_REPLAYS)ではなく、専用の読む画面で開くお話。一覧・まとまり・数え方はほかのお話と同じに並べ、押すと 60-app.jsx が reader の画面を開く。
//   しおりと既読は、その画面の今までの保存をそのまま使う(ここでは何も保存しない)
const EVENT_REPLAY_READERS = Object.freeze([
  Object.freeze({ id:'xmas_special_2026', reader:'xmas_special', date:'2026-12-19 23:33', title:'クリスマス特別編 ～光の輪に花が咲くまで～', script:Object.freeze([]), unlockedKey:'xmasSpecialSeen', releaseFlag:'xmasEnded', group:'xmas',
    photo:'images/events/xmas-special-thumb.webp' /* 一覧の写真。台本を持たないので、場面から選べない(まっさらな台紙になっていた) */ }),
]);
const eventReplaySorted = (keep) => [...((typeof EVENT_REPLAYS !== 'undefined' && EVENT_REPLAYS) || []), ...EVENT_REPLAY_READERS]
  .filter(keep)
  .map((event, index) => ({ event, index, ms: eventReplayDateMs(event) }))
  .sort((a, b) => (a.ms == null ? 1 : 0) - (b.ms == null ? 1 : 0) || (b.ms || 0) - (a.ms || 0) || a.index - b.index)
  .map(row => row.event);
const eventReplayList = () => eventReplaySorted(eventReplayReleased);
// デバッグ専用(2026-10-04・ユーザー指示「デバッグでストーリー全部の確認」)。公開前のものも含めて全部を同じ並びで返す。
// 通常の画面(プロフィールの回想)は使わない。デバッグ設定の「全ストーリーを確認」だけが読む
const eventReplayAllList = () => eventReplaySorted(() => true);
// イベント回想の一覧(プロフィール → イベント回想)に出す「まとまり」(2026-10-07・ユーザー指示「イベント回想整理して並べてほしい」)。
// 新しい順にずらっと並べると、同じお話の第1部〜終章が逆順に散らばり、まだ見ていない「？？？」も上に溜まっていた。
// そこで EVENT_REPLAYS の group で分けて、まとまりの中は日付の**古い順(お話の順)**に並べる。
// 一覧の画面は2ページ(2026-10-07・ユーザー指示「イベント単位のパネル → 押すとその内容へ」)。1ページ目がまとまりのパネル、2ページ目がそのまとまりのお話。
//   まとまり自体の並びは下の表のとおり(いま開いているイベントを上に)。
//   group が無い・知らない名前の項目は EVENT_REPLAY_GROUP_FALLBACK へ入れる(一覧から消えない)。
//   イベントを足すときは、data/assistants.js の項目へ group を1つ書く(tools/boot/event-replay-check.js が見張る)。
// ★この並びを使うのは一覧の画面だけ。再生・着替え・デバッグ一覧は今までの eventReplayList / eventReplayAllList(id で引くだけ)。
const EVENT_REPLAY_GROUPS = Object.freeze([
  { id:'newyear', genre:'event', label:'みんなの初詣', note:'お正月とおみくじのお話', color:'#f87171' },
  // 花の女3人のイベント(2026-11-23〜11-30・台帳 r1119-101)。お話の本文は社長の OK のあと data/assistants.js へ group:'flower3' で入れる
  { id:'flower3', genre:'event', emoji:'🌸', label:'花の女3人の新曲', note:'みゅあ・きき・ももの曲作りのお話', color:'#f9a8d4' },
  { id:'pandora_wings', genre:'event', emoji:'🗝️', label:'鍵の向こう側へ', note:'パンドラとふたつの翼のお話', color:'#c084fc' },
  // モンヒロサクセスのお話(2026-11-14 第1話・β版の前の予告から)
  { id:'monsuc', genre:'play', emoji:'🌱', label:'モンヒロサクセス', note:'新しい育成場のお話', color:'#4ade80' },
  // ききが初めて作った曲のお話(2026-11-15 社長 r1115-102。新曲 Sparkling Pink Overture と一緒に出る)
  // あつとみゅあの歌のお話(2026-11-22 社長 r1119-076。新曲 Beyond the Same Sky と一緒に出る)
  // イッサ博士の歌のお話(2026-12-07 社長 r1207-007。新曲「ネジは1本」と一緒に出る)
  // ビートダンジョンのお話(2026-12-10 社長 r1210-089・091)。公開の印 RELEASE_FLAGS.rhythmDungeonStory が立つまで回想にも出さない
  { id:'beat_dungeon', genre:'play', label:'ビートダンジョン', note:'穴の底の曲のお話', color:'#c084fc' },
  // ビートクエスト第1章のお話(2026-12-12 r1212-002・ゲームの中のゲーム)。公開の印 RELEASE_FLAGS.beatQuestStory(ビートクエスト本体の印と同じ)が立つまで回想にも出さない
  { id:'beat_quest', genre:'play', label:'ビートクエスト', note:'消えた歌を探す旅のお話', color:'#f5c542' },
  { id:'issa_song', genre:'song', label:'イッサ博士の歌', note:'時計塔の自動アンコール発表会のお話', color:'#e2e8f0' },
  { id:'wof_song', genre:'song', emoji:'🌌', label:'あつとみゅあの歌', note:'W.o.F のころの思い出の歌のお話', color:'#a78bfa' },
  // えるびんの歌のお話(2026-11-21 社長 r1119-079。新曲 Desert Crown と一緒に出る)
  { id:'erubin_song', genre:'song', emoji:'🏜️', label:'えるびんの歌', note:'えるびんが初めて作った曲のお話', color:'#d6b47a' },
  { id:'kiki_song', genre:'song', emoji:'🎹', label:'ききの初めての曲', note:'ききが初めて作った曲のお話', color:'#f9a8d4' },
  // クリスマスのイベント「聖夜の名探偵」(2026-11-28 序章から・台帳 r1126-013)。読む所はイベントページの「物語」タブ。回想には読んだ話だけ並ぶ
  { id:'xmas', genre:'event', emoji:'🎄', label:'聖夜の名探偵', note:'雪山のペンションのお話', color:'#f0c96c' },
  { id:'halloween', genre:'event', emoji:'🎃', label:'ハロウィン・ナイト', note:'レイドバトルとジャックのお話', color:'#fb923c' },
  { id:'update', genre:'play', emoji:'✨', label:'新しい遊びのお話', note:'新しい遊びができたときの案内', color:'#e879f9' },
  { id:'beat_point', genre:'event', emoji:'🎵', label:'ビートP', note:'ビートPと交換所のお話', color:'#34d399' },
  { id:'symphony', genre:'event', emoji:'🎼', label:'異世界交響祭', note:'モンヒロビートの大会', color:'#38bdf8' },
  { id:'cup', genre:'event', emoji:'🏆', label:'週末ゲリラ杯', note:'モンヒロビートの大会', color:'#fbbf24' },
  // あつ・きゅうこの加入のお話も、ここへ並べる(2026-10-23 社長「あつときゅうこは助手のお話のほうがいいんじゃない？」。前は「新しい遊びのお話」)
  { id:'assistant', genre:'assistant', emoji:'💬', label:'助手のお話', note:'きき・ももすけ・あつ・きゅうことの出会い', color:'#f472b6' },
]);
const EVENT_REPLAY_GROUP_FALLBACK = 'update';
const eventReplayGroups = (keep = eventReplayReleased) => {
  const known = new Set(EVENT_REPLAY_GROUPS.map(group => group.id));
  // 絞り込みは eventReplaySorted(唯一の入口)に任せ、その結果を古い順に並べ直す(同じ日時どうしは書いた順のまま)
  const asc = eventReplaySorted(keep)
    .map((event, index) => ({ event, index, ms: eventReplayDateMs(event) }))
    .sort((a, b) => (a.ms == null ? 1 : 0) - (b.ms == null ? 1 : 0) || (a.ms || 0) - (b.ms || 0) || a.index - b.index)
    .map(row => row.event);
  const groupOf = (event) => (known.has(event && event.group) ? event.group : EVENT_REPLAY_GROUP_FALLBACK);
  return EVENT_REPLAY_GROUPS
    .map(group => ({ ...group, events: asc.filter(event => groupOf(event) === group.id) }))
    .filter(group => group.events.length > 0);
};
// ── イベント回想のジャンル(2026-11-23 社長が案Bを選んだ・台帳 r1119-027) ──
// 一覧の1ページ目はジャンルの扉4枚。まとまり(EVENT_REPLAY_GROUPS)の genre で分け、まとまりと違うジャンルへ入れる話だけ下の表で個別に決める。
// 期間イベントはまとまり(シリーズ)の札、助手のお話は助手の顔、曲のお話はジャケット、遊びの案内は遊びごとの見出しで並べる。
// 保存はしない(見たかどうかは今までの回想の印を読むだけ)。まとまりを足すときは genre を書く(無ければ期間イベント)
const EVENT_REPLAY_GENRES = Object.freeze([
  { id:'event', emoji:'📅', label:'期間イベント', note:'開催したイベントのお話', color:'#fb923c' },
  { id:'assistant', emoji:'💬', label:'助手のお話', note:'出会いと季節の小話', color:'#f472b6' },
  { id:'song', emoji:'🎵', label:'曲のお話', note:'新しい曲ができるまで', color:'#a78bfa' },
  { id:'play', emoji:'🆕', label:'遊びの案内', note:'新しい遊びができた日', color:'#38bdf8' },
]);
const EVENT_REPLAY_GENRE_OF_EVENT = Object.freeze({
  // 「新しい遊びのお話」に入っていた助手の小話
  kyuko_winter_2026_11:'assistant', kiki_twintail_2026_11:'assistant',
  // ビートPのまとまりのうち、交換所の案内は遊びの案内(もう1話のキャンペーンは期間イベント)
  beat_point_always_2026_09_24:'play',
});
// 曲のお話: どの曲か(ジャケットは曲の絵をそのまま使う)と、歌った助手
const EVENT_REPLAY_SONG_STORIES = Object.freeze({
  sparkling_pink_kiki_story:{ songId:'sparkling_pink_overture', who:['kiki'] },
  desert_crown_story:{ songId:'desert_crown', who:['erubin'] },
  beyond_same_sky_story:{ songId:'beyond_the_same_sky', who:['atsu','mua'] },
  neji_wa_ippon_story:{ songId:'neji_wa_ippon', who:['dra'] },
});
// 遊びの案内の見出し(話の id の頭で決める。知らない物は「そのほか」)
const EVENT_REPLAY_PLAY_AREAS = Object.freeze([
  { id:'beat', test:/^(rhythm_|beat_point_)/, label:'🎵 モンヒロビート' },
  { id:'tactics', test:/^tactics_/, label:'⚔️ タクティクスバトル' },
  { id:'card', test:/^card_/, label:'🃏 MFバトルカード' },
  { id:'monsuc', test:/^monsuc_/, label:'🌱 モンヒロサクセス' },
  { id:'assistant', test:/^assistant_/, label:'🤝 助手と遊ぶ' },
  { id:'other', test:/.*/, label:'✨ そのほか' },
]);
const eventReplayGenreOf = (event) => {
  if (!event) return 'event';
  if (EVENT_REPLAY_GENRE_OF_EVENT[event.id]) return EVENT_REPLAY_GENRE_OF_EVENT[event.id];
  const group = EVENT_REPLAY_GROUPS.find(g => g.id === event.group) || EVENT_REPLAY_GROUPS.find(g => g.id === EVENT_REPLAY_GROUP_FALLBACK);
  return (group && group.genre) || 'event';
};
const eventReplayPlayAreaOf = (event) => EVENT_REPLAY_PLAY_AREAS.find(a => a.test.test(String((event && event.id) || ''))) || EVENT_REPLAY_PLAY_AREAS[EVENT_REPLAY_PLAY_AREAS.length - 1];
// 助手のお話・曲のお話に出す顔(話の id の頭の助手名・曲の表の助手)。分からなければ空
const eventReplayWhoOf = (event) => {
  const song = event && EVENT_REPLAY_SONG_STORIES[event.id];
  const ids = song ? song.who : [String((event && event.id) || '').split('_')[0]];
  const list = (typeof ASSISTANT_LIST !== 'undefined' && Array.isArray(ASSISTANT_LIST)) ? ASSISTANT_LIST.filter(a => typeof assistantReleased !== 'function' || assistantReleased(a.id)) : [];
  return ids.map(id => list.find(a => a.id === id)).filter(Boolean);
};
// ジャンルごとのまとまりと話(どちらも古い順)。話の無いジャンルは出さない。
// 期間イベントは「まとまりごと」に、それ以外は話を1列に並べる(まとまりの中の話がジャンルをまたぐときは、その話だけ別のジャンルへ)
const eventReplayGenreList = (keep = eventReplayReleased) => {
  const groups = eventReplayGroups(keep);
  return EVENT_REPLAY_GENRES.map(genre => {
    const events = [];
    const series = [];
    groups.forEach(group => {
      const mine = group.events.filter(event => eventReplayGenreOf(event) === genre.id);
      if (!mine.length) return;
      events.push(...mine);
      series.push({ ...group, events: mine });
    });
    const ms = (event) => eventReplayDateMs(event) || 0;
    events.sort((a, b) => ms(a) - ms(b));
    return { ...genre, series, events };
  }).filter(genre => genre.events.length > 0);
};
// 解放条件。チャレンジモードで Master / Grand Master / Hell / Legend のどれかを1回以上
// クリアしていること。判定には既存の mh_clears_<難易度> をそのまま読むので、新しい解放フラグは
// 作らない(旧セーブのプレイヤーもログインした時点で解放済みとして扱われる)。
// 極限チャレンジ(EXTREME_UNLOCK_DIFFICULTIES)とまったく同じ作りで、条件の段だけが違う
const SPECIES_CHALLENGE_UNLOCK_DIFFICULTIES = Object.freeze(['Master', 'GrandMaster', 'Hell', 'Legend']);
const SPECIES_CHALLENGE_UNLOCK_TEXT = 'チャレンジ Master以上クリアで解放';
const isSpeciesChallengeUnlocked = (clearCounts) => SPECIES_CHALLENGE_UNLOCK_DIFFICULTIES
  .some(key => (Number(clearCounts?.[key]) || 0) > 0);
// モード説明は公開時にそのまま出す本文にする。開発の進み具合・デバッグ事情は
// ここへ書かない(カード側のDEBUGバッジで分ける)。
const SPECIES_CHALLENGE_MODE = Object.freeze({
  id:BATTLE_MODE_SPECIES_CHALLENGE, label:'種族チャレンジ', short:'種族', emoji:'🧬', color:'#67e8f9',
  tagline:'1つの種族だけで挑む、しばりプレイのモード',
  highlights:[
    ['🧬','ひとつの種族だけでWAVE1〜10'],
    ['🔓','種族別に難易度を解放していく'],
    ['🏅','記録は種族別に残る'],
  ],
  points:[
    ['🧬','どんなモード','挑む前に種族(モッチー種・ピクシー種など)をひとつ選び、その種族だけでWAVE1〜10を戦い抜くモードです。使えるモンスターが限られるぶん、その種族をどこまで育てているかがそのまま結果に出ます。'],
    ['⚔️','編成','勇者モン1体と供モン最大3体で挑みます。選べるのは、その種族の解放済みベースモンと所持マスモンだけです。ふだんの編成と同じで同じモンスターは勇者・供モンを通して1体まで(重複不可)ですが、同じ種族の別のモンスターなら一緒に連れていけます(モッチー種ならモッチーとミタラシなど)。そのため実際に選べる供モンの数は、その種族のモンスターの種類によって0〜3体で変わります。供モン0体のまま挑むこともできます。'],
    ['🤝','供モンの加入','事前に選んだ供モンは、最初から全員いるわけではありません。WAVE2・4・6をクリアしたとき、まだ加入していない供モンから1体を選んで加えます。誰をいつ加えるかは、その場で決められます。'],
    ['👹','難しさ','難易度は14段階です。Beginner〜Expertは最初から挑めます。Master以降は、同じ種族で1つ前の難易度をクリアすると順に解放されます。ある種族で進めても、ほかの種族の解放には影響しません。'],
    ['🔥','上位の難易度','EXTREME以上では、極限チャレンジと同じ特殊ルールがそのまま適用されます。敵の強さや報酬の倍率も極限チャレンジと同じ設定です。'],
    ['💎','もらえるもの','経験値・ダイヤは難易度の設定どおりです。加えて、種族と難易度の組み合わせごとに初回クリア報酬があります。'],
    ['🏅','記録','自己ベストスコア・最短クリアターン・クリア回数は、種族と難易度の組み合わせごとに別々に残ります。同じ難易度でも種族が違えば別の記録です。チャレンジモードの自己ベストや最高到達WAVEは書き換わりません。'],
    ['⭐','マスモン登録','勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。チャレンジモードと同じです。'],
    ['⏩','スキップチケット','使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'],
    ['🔁','AUTO','AUTOでの自動戦闘は使えます。ただしクリア後にそのまま次の周へ入る「AUTO∞」は使えません。挑むたびに種族・難易度・編成を選び直すモードのためです。'],
    ['🎯','こんな人におすすめ','特定の種族を集中して育てている人、いつもの編成とは違う制限つきの戦いを試したい人、種族ごとにやり込みたい人向けです。'],
  ],
});
// 新モードの表示情報。見出しの並びは既存3モード(BATTLE_MODES)とそろえてある。
// ★2026-09-20 にユーザーが名前を決めた。仕組みが「タクティクスバトル」で、その中の
//   ふつうのモードがこれ。クラシックバトル側の「チャレンジモード」と同じ位置づけだが、
//   ランキングや記録で並んだときに見分けが付くよう「タクティクスチャレンジ」にしてある。
// ★本文は公開時にそのまま出るプレイヤー向けの文にする。開発の進み具合はここへ書かない。
// ★cardLabel … モード選択のカードに出す短い名前(無ければ label)。
//   入口(BATTLE_SYSTEM_SELECT)で「タクティクスバトル」を選んでいるので、その中のカードで
//   「タクティクス〜」と繰り返すと名前が長くなり、カードの中(内幅約176px)で2行に折り返す。
//   label は正式名称のまま残し(記録の一覧・ランキング・説明の見出しはこちらを使う)、
//   カードの見出しだけクラシック側と同じ短い名前にそろえる(2026-09-21 ユーザー指摘)。
const TACTICS_MODE = Object.freeze({
  id:BATTLE_MODE_TACTICS, label:'タクティクスチャレンジ', cardLabel:'チャレンジモード', short:'タクティクス', emoji:'🎯', color:'#fb923c',
  // ★売りの3行は、同じ仕組みの中の3モードを**見比べる**ためのもの。
  //   「敵が技を使い分ける」「予告を読んで受ける」はタクティクスの3モードすべてにあるので、
  //   ここには書かない(仕組みの入口カードと「詳しいルール」の担当)。
  //   クラシック側と同じ ①遊び方 ②もらえるもの ③記録 の順でそろえる(2026-09-21 ユーザー指摘)。
  tagline:'強化を選んでじっくり攻略する、基本のモード',
  highlights:[
    ['🏆','技を見てから強化を選ぶ王道'],
    ['💎','経験値・ダイヤは難易度どおり'],
    ['📊','このモード専用のスコアランキング'],
  ],
  points:[
    ['⚔️','編成','ベースモンもマスモンも自由に連れていけます。勇者モン1体と供モンで挑みます。'],
    ['❤️','ステータスの持ち方','ライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます(クラシックバトルはパーティ全員ぶんの合計)。倒れたモンスターはその場では戦えなくなり、ライフが満タンまで戻ると立ち上がります。全員が倒れたときだけ負けです。'],
    ['📈','WAVEのあいだの強化','クラシックバトルのチャレンジモードと同じで、WAVEをクリアするたびに強化フェーズがあります。敵がどんな技を使ってくるかを見てから、どこを伸ばすかを決められます。'],
    ['👹','難しさ','難易度は通常9段階と極限5段階です。敵は通常攻撃と必殺技だけでなく、間合い攻撃・連撃・貫通撃・攻撃力アップなど、それぞれ違う技を使ってきます。どの技が来るかは1ターン前に予告されるので、ガードで受けるか、間合いを変えるか、動きを止めるかをその場で選びます。'],
    ['💎','もらえる経験値とダイヤ','ブリーダー経験値・絆経験値・ダイヤは、どれも難易度の設定どおりの倍率です。モードによる上乗せはありません。'],
    ['🏆','スコアと記録','スコアはこのモード専用の全国ランキングに反映されます。自己ベストスコア・最高到達WAVE・クリア回数も専用の場所に残り、ほかのモードの記録は書き換わりません。'],
    ['🤝','供モンの加入','決まったWAVEで供モンが加わります。ただしタクティクスバトルでは、供モンが加わるとそのぶん敵も強くなります。強く育てたモンスターを連れていくほど敵も手ごわくなるので、少ない人数のまま進むという選び方もできます。'],
    ['⭐','マスモン登録','勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'],
    ['⏩','スキップチケット','使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'],
    ['🎯','こんな人におすすめ','育成の数字だけでなく、その場の判断で勝ちたい人、いつもの押し切りが通じない戦いを試したい人向けです。'],
  ],
});
// タクティクスバトルの種族チャレンジ。しばりの中身はクラシックの種族チャレンジと同じで、
// 違うのは盤面が「1体ずつライフを持つ」ことと、記録・ランキングが別枠になることだけ。
const TACTICS_SPECIES_MODE = Object.freeze({
  id:BATTLE_MODE_TACTICS_SPECIES, label:'タクティクス種族チャレンジ', cardLabel:'種族チャレンジ', short:'種族', emoji:'🧬', color:'#67e8f9',
  // ★「敵の予告を読んで誰を守るか」はタクティクスの3モードすべてにあるので売りに書かない。
  //   クラシックの種族チャレンジと同じ3行にそろえる(見比べる列をそろえるため)
  tagline:'1つの種族だけで挑む、しばりプレイのモード',
  highlights:[
    ['🧬','ひとつの種族だけでWAVE1〜10'],
    ['🔓','種族別に難易度を解放していく'],
    ['🏅','記録は種族別に残る'],
  ],
  points:[
    ['🧬','どんなモード','挑む前に種族をひとつ選び、その種族だけでWAVE1〜10を戦い抜くモードです。クラシックバトルの種族チャレンジと同じしばりで、戦い方だけがタクティクスバトルになります。'],
    ['⚔️','編成','勇者モン1体と供モン最大3体で挑みます。選べるのは、その種族の解放済みベースモンと所持マスモンだけです。同じモンスターは1体までですが、同じ種族の別のモンスターなら一緒に連れていけます。'],
    ['❤️','ステータスの持ち方','ライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます(クラシックバトルはパーティ全員ぶんの合計)。倒れたモンスターはその場では戦えなくなり、ライフが満タンまで戻ると立ち上がります。全員が倒れたときだけ負けです。'],
    ['🤝','供モンの加入','事前に選んだ供モンは、WAVE2・4・6をクリアしたときに1体ずつ加わります。加わるとそのぶん敵も強くなります。'],
    ['👹','難しさ','難易度は22段階です。最初の4段階(Hardまで)は最初から挑めます。その先は、同じ種族で1つ前の難易度をクリアすると順に解放されます。'],
    ['💎','もらえるもの','経験値・ダイヤは難易度の設定どおりです。加えて、種族と難易度の組み合わせごとに初回クリア報酬があります。'],
    ['🏅','記録','自己ベストスコア・最短クリアターン・クリア回数は、種族と難易度の組み合わせごとに別々に残ります。クラシックバトルの種族チャレンジの記録は書き換わりません。'],
    ['⭐','マスモン登録','勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'],
    ['⏩','スキップチケット','使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'],
    ['🎯','こんな人におすすめ','特定の種族を育てている人で、押し切りではなく読み合いで勝ちたい人向けです。'],
  ],
});
// タクティクスバトルのプロモード。制約(ベースモンだけ)と倍率はクラシックのプロと同じで、
// 戦い方と記録の置き場だけが違う。
const TACTICS_PRO_MODE = Object.freeze({
  id:BATTLE_MODE_TACTICS_PRO, label:'タクティクスプロ', cardLabel:'プロモード', short:'プロ', emoji:'🎓', color:'#f472b6',
  tagline:'ベースモンだけで挑む、育成に頼れない特殊モード',
  highlights:[
    ['🔥','育てたマスモンなしで挑む実力勝負'],
    ['💎','絆経験値3倍・ブリーダー経験値1.5倍'],
    ['📊','このモード専用のスコアランキング'],
  ],
  points:[
    ['⚔️','編成','育てたマスモンは1体も連れていけません。全員が素のベースモンです。積み上げたステータス・強化ポイント・固有技レベル・限界突破は、このモードでは一切使えません。'],
    ['❤️','ステータスの持ち方','ライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます(クラシックバトルはパーティ全員ぶんの合計)。倒れたモンスターはその場では戦えなくなり、ライフが満タンまで戻ると立ち上がります。全員が倒れたときだけ負けです。'],
    ['📈','WAVEのあいだの強化','WAVEをクリアするたびに強化フェーズがあります。素の状態から始まるぶん、誰をどこまで伸ばすかの判断がそのまま結果に出ます。'],
    ['👹','難しさ','難易度は通常9段階と極限5段階です。敵は間合い攻撃・連撃・貫通撃・攻撃力アップなどを使い分け、どの技が来るかは1ターン前に予告されます。育てた個体に頼れないぶん、読み合いの比重が1番大きいモードです。'],
    ['💎','もらえる経験値とダイヤ','絆経験値が3倍、ブリーダー経験値が1.5倍になります（難易度の倍率にさらにかかります）。ダイヤとスコアの倍率は難易度の設定どおりです。'],
    ['🏆','スコアと記録','スコアはこのモード専用の全国ランキングに反映されます。自己ベスト・最高到達WAVE・クリア回数も専用の場所に残り、ほかのモードの記録は書き換わりません。'],
    ['🤝','供モンの加入','始める前に供モンの候補を5体選びます。実際に加入候補として出るのは、その5体からランダムに選ばれた3体です。加わるとそのぶん敵も強くなります。'],
    ['⭐','マスモン登録','勇者モンにしたベースモンは、プレイが終わったあとマスモンとして登録できます。'],
    ['⏩','スキップチケット','使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'],
    ['🎯','こんな人におすすめ','育成の力を借りずに、その場の判断だけで勝ちたい人向けです。'],
  ],
});
// プロモード: ベースモンだけで挑み、新しいマスモンを育てる価値を高めたモード。
// バトルの中身はチャレンジと同じで、違うのは「編成がベースモン限定」「経験値の倍率」
// 「記録の置き場(mh_pro_* とプロ専用ランキング)」だけ。
// 画面はまだデバッグからしか開けない(本番のバトル導線は従来どおり)
const BATTLE_MODE_PRO = 'pro';
const normalizeBattleMode = (value) => (value === BATTLE_MODE_QUICK || value === BATTLE_MODE_PRO) ? value : BATTLE_MODE_CHALLENGE;
// クイックモードで経験値・ダイヤにかかる倍率(スコアにはかけない)
const QUICK_REWARD_MULT = 1.5;
// プロモードの倍率。「全部3倍」ではなく、絆経験値とブリーダー経験値で別々にかける
const PRO_BOND_XP_MULT = 3;
const PRO_BREEDER_XP_MULT = 1.5;
// プロモードで始める前に選ぶ供モン候補の数と、そこから実際に加入候補として出す数
const PRO_ALLY_POOL_SIZE = 5;
const PRO_ALLY_OFFER_SIZE = 3;
// 前回確定したプロ編成は、既存の進行・記録キーと混ぜず専用キーへ保存する。
const PRO_LAST_PARTY_KEY = 'mh_pro_last_party';
const EMPTY_PRO_LAST_PARTY = Object.freeze({heroBaseId:null,heroDistance:null,allyBaseIds:Object.freeze(Array(PRO_ALLY_POOL_SIZE).fill(null))});
const normalizeProLastParty = (value, unlockedBaseIds=[]) => {
  const unlocked = new Set(Array.isArray(unlockedBaseIds) ? unlockedBaseIds.filter(id=>typeof id==='string') : []);
  const validId = id => typeof id === 'string' && unlocked.has(id) ? id : null;
  const heroBaseId = validId(value?.heroBaseId);
  const heroDistance = heroBaseId && Number.isInteger(value?.heroDistance) && value.heroDistance >= 0 && value.heroDistance < 4 ? value.heroDistance : null;
  const savedAllies = Array.isArray(value?.allyBaseIds) ? value.allyBaseIds : [];
  return {
    heroBaseId,
    heroDistance,
    allyBaseIds:Array.from({length:PRO_ALLY_POOL_SIZE},(_,index)=>validId(savedAllies[index])),
  };
};
// クイックモードでWAVEごとに味方の全ステータスへかける倍率
const QUICK_GROWTH_MULT = 1.10;
const calculateRemainingHp = (currentHp, finalDamage) => Math.max(0, (Number(currentHp) || 0) - (Number(finalDamage) || 0));
// 恒久成長後の基礎最大値とバトル中の上限バフから、表示・回復上限に使う実効最大値を一意に求める。
const resolveEffectiveMaxStat = (baseMax, buffPct) => Math.floor((Number(baseMax) || 0) * (1 + (Number(buffPct) || 0)));
const quickGrowStat = (value) => Math.floor((Number(value) || 0) * QUICK_GROWTH_MULT);
const resolveQuickGrowthStats = ({hp, atk, def, guts}, growthRate=QUICK_GROWTH_MULT-1) => ({
  hp: Math.floor((Number(hp)||0)*(1+growthRate)), atk: Math.floor((Number(atk)||0)*(1+growthRate)),
  def: Math.floor((Number(def)||0)*(1+growthRate)), guts: Math.floor((Number(guts)||0)*(1+growthRate)),
});
const isQuickMode = (mode) => normalizeBattleMode(mode) === BATTLE_MODE_QUICK;
// ★タクティクスプロも「ベースモンだけで挑む」モードなので、編成・倍率・記録の分かれ方は
//   プロとまったく同じ扱いにする。normalizeBattleMode は tacticsPro を知らない(チャレンジへ落ちる)
//   ので、idそのものを先に見る
const isProMode = (mode) => mode === BATTLE_MODE_TACTICS_PRO || normalizeBattleMode(mode) === BATTLE_MODE_PRO;
// 種族チャレンジは normalizeBattleMode の対象外(未知の値はチャレンジへ落ちる)なので、
// idそのものを見る。BGMのようにモードごとに分かれる設定はここを通す
const isSpeciesChallengeMode = (mode) => mode === BATTLE_MODE_SPECIES_CHALLENGE
  || mode === BATTLE_MODE_TACTICS_SPECIES;
// 新モードも normalizeBattleMode の対象外(未知の値はチャレンジへ落ちる)なので、idそのものを見る。
// ここを normalizeBattleMode 経由にすると、記録の置き場がチャレンジと同じ mh_ になってしまう
const isTacticsMode = (mode) => TACTICS_BATTLE_MODES.includes(mode) || isRaidJackMode(mode);
// クイックの報酬方針は画面内だけで選び、保存データには増やさない。
// 周回開始時の選択をrefへ固定するため、途中の画面遷移や他モードへ影響しない。
const QUICK_REWARD_POLICY_GROWTH = 'growth';
const QUICK_REWARD_POLICY_PSYCHE = 'psyche';
const QUICK_REWARD_POLICY_DIAMOND = 'diamond';
const normalizeQuickRewardPolicy = (value) => value === QUICK_REWARD_POLICY_PSYCHE || value === QUICK_REWARD_POLICY_DIAMOND ? value : QUICK_REWARD_POLICY_GROWTH;
const applyQuickXpPolicy = (value, mode, policy) => isQuickMode(mode) && normalizeQuickRewardPolicy(policy) !== QUICK_REWARD_POLICY_GROWTH ? 0 : value;
const applyQuickPsychePolicy = (value, mode, policy) => isQuickMode(mode) && normalizeQuickRewardPolicy(policy) === QUICK_REWARD_POLICY_PSYCHE ? value * 2 : value;
// 難易度とクイックモードの倍率をすべて適用した最終ダイヤだけを、ダイヤ優先時に2倍にする。
const applyQuickDiamondPolicy = (value, mode, policy) => isQuickMode(mode) && normalizeQuickRewardPolicy(policy) === QUICK_REWARD_POLICY_DIAMOND ? value * 2 : value;
// 難易度倍率をかけたあとの獲得量へ、さらにモードの倍率をかける。
// WAVEごとの内訳と合計がずれないよう、内訳と同じ「WAVE単位で丸めてから合計」に揃える。
// 倍率はブリーダー経験値・絆経験値・ダイヤで別々に決める。
// プロは絆だけ3倍・ブリーダーは1.5倍で、ダイヤとスコアはチャレンジと同じ
const modeBreederXpMult = (mode) => isQuickMode(mode) ? QUICK_REWARD_MULT : isProMode(mode) ? PRO_BREEDER_XP_MULT : 1;
const modeBondXpMult = (mode) => isQuickMode(mode) ? QUICK_REWARD_MULT : isProMode(mode) ? PRO_BOND_XP_MULT : 1;
const modeGoldMult = (mode) => isQuickMode(mode) ? QUICK_REWARD_MULT : 1;
const applyModeReward = (value, mult) => mult === 1 ? value : Math.floor(value * mult);
const waveXpGainInMode = (waveNum, mult, mode) => applyModeReward(waveXpGain(waveNum, mult), modeBreederXpMult(mode));
const waveGoldGainInMode = (waveNum, mult, mode) => applyModeReward(waveGoldGain(waveNum, mult), modeGoldMult(mode));
// 絆経験値はブリーダー経験値と同じ基準値から作るが、かける倍率だけが違う
const waveBondXpGainInMode = (waveNum, mult, mode) => applyModeReward(waveXpGain(waveNum, mult), modeBondXpMult(mode));
const xpForWavesClearedInMode = (wavesCleared, mult, mode) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveXpGainInMode(w, mult, mode);
  return sum;
};
const goldForWavesClearedInMode = (wavesCleared, mult, mode) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveGoldGainInMode(w, mult, mode);
  return sum;
};
const bondXpForWavesClearedInMode = (wavesCleared, mult, mode) => {
  let sum = 0;
  for (let w = 1; w <= Math.min(10, wavesCleared); w++) sum += waveBondXpGainInMode(w, mult, mode);
  return sum;
};
// 自己ベスト・最高到達WAVE・クリア回数の保存キー。チャレンジは従来のキーをそのまま使い、
// クイックは別のキーへ保存して、チャレンジの記録を上書きしないようにする
// プロは mh_pro_* へ分ける。チャレンジ(mh_*)・クイック(mh_quick_*)のキーには一切触らない
// 新モードは mh_tactics_* へ分ける。チャレンジ(mh_*)・クイック(mh_quick_*)・プロ(mh_pro_*)の
// キーには一切触らない。id と同じく、公開後はこの接頭辞も変えない
// ★ジャックは isTacticsMode より前に見る。あとに置くと mh_tactics_ になり、通常タクティクスの自己ベストと同じキーを指す。
//   ジャック戦は記録を書かないので、この接頭辞は使われない(万一書いても通常の記録とは別のキーへ行く保険)
const modeKeyPrefix = (mode) => isRaidJackMode(mode) ? 'mh_raid_jack_unused_'
  : mode === BATTLE_MODE_TACTICS_PRO ? 'mh_tactics_pro_'
  : isTacticsMode(mode) ? 'mh_tactics_'
  : isQuickMode(mode) ? 'mh_quick_' : isProMode(mode) ? 'mh_pro_' : 'mh_';
const bestScoreKey = (mode, diff) => `${modeKeyPrefix(mode)}hs_${diff}`;
const bestWaveKey = (mode, diff) => `${modeKeyPrefix(mode)}highest_wave_${diff}`;
const clearCountKey = (mode, diff) => `${modeKeyPrefix(mode)}clears_${diff}`;
// その難易度を、チャレンジ・プロ・極限のどれかでクリア済みか。
// 新しい解放フラグは作らず、各モードの既存クリア回数だけを参照するため、既存セーブにも即時反映される。
const isQuickDifficultyCleared = (difficulty, challengeClears, proClears, extremeClears) =>
  [challengeClears, proClears, extremeClears]
    .some(clears => (Number(clears?.[difficulty]) || 0) > 0);
// 「その難易度と、それより上のすべて」を弱い順の並びから取り出す。
// 並びの正本は QUICK_DIFFICULTY_SETTINGS のキー順(Beginner→…→Legend→EXTREME→…→ULTIMATE)なので、
// 難易度が増えてもここは触らずに済む。表に無い難易度は自分自身だけを見る(従来どおりの判定)。
const quickDifficultiesAtOrAbove = (difficulty) => {
  const order = Object.keys(QUICK_DIFFICULTY_SETTINGS);
  const index = order.indexOf(difficulty);
  return index < 0 ? [difficulty] : order.slice(index);
};
// 上の難易度をクリアしていれば、その下の難易度もすべて選べる
// (2026-09-12・ユーザー指摘「マスターをクリアしててもイージーをクリアしなきゃイージーを選べない /
//  裏クイック条件を満たした下の難易度は選べるようにして」)。
// 下の難易度は上の難易度より必ずやさしいので、上を通せた人にわざわざ下を踏ませる意味がないため。
// 逆向き(下をクリアしても上は開かない)は従来のまま。
const isQuickDifficultyUnlocked = (difficulty, challengeClears, proClears, extremeClears) =>
  quickDifficultiesAtOrAbove(difficulty)
    .some(id => isQuickDifficultyCleared(id, challengeClears, proClears, extremeClears));
// ===== モンヒロビートで1曲遊んだぶんを、クイック∞周回の何周ぶんにするか =====
// (2026-09-07・ユーザー提案)
//   「演奏に入った段階でのバトルの周分をクリア時のみ少量扱いにする」
//   「長い曲が損する形になるから時間で周回クリア数を決める」
//   「0〜2、2周回クリア扱い。そこから1分ごとに1周ずつ増える」
//   「あくまでも決められてる曲の時間で決めて、ポーズしたりで掛かってる時間は関係なし」
//
// ★見るのは「曲の決められた長さ」だけ。実際にかかった時間・ポーズ・やり直しは一切見ない。
//   そうしないと、止めている時間だけ稼げてしまう。
//   2分25秒 → 2周 / 3分00秒 → 3周 / 3分30秒 → 3周（分の切り捨て、下限2周）。
//
// ★ここで出るのは「もとの周回数」で、実際に入るのはこれへ倍率を掛けたぶん
//   (2026-09-11・ユーザー指示「モンヒロの無限周回での演奏中の周回数を上げたい /
//    現状の2倍にしても良さそう / イベント時は対象曲は3倍」)。
//   ふだんは2倍、開催中のイベントの対象曲だけ3倍(2倍の代わりに3倍。重ねがけはしない)。
//   2分25秒 → 4周(イベント対象曲なら6周) / 3分00秒 → 6周(同9周)。
const RHYTHM_PLAY_RUN_LOOP_MIN = 2;
const RHYTHM_PLAY_RUN_LOOP_SCALE = 2;
const RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE = 3;
// ※「演奏で ◯周ぶん入りました」を曲えらびの帯へ出していたころは、時間で消すための
//   RHYTHM_PLAY_RUN_AWARD_SHOW_MS を置いていた。いまは曲リザルトで出すので不要
//   (2026-09-07・ユーザー提案「曲リザルトの画面で出すほうがいい。
//    そうしたら帯にわざわざ何周分追加とか表示する必要もない」)。
const rhythmPlayRunLoops = (durationMs, scale = RHYTHM_PLAY_RUN_LOOP_SCALE) => {
  const ms = Number(durationMs);
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  const mult = Number(scale);
  const safeMult = Number.isFinite(mult) && mult > 0 ? mult : RHYTHM_PLAY_RUN_LOOP_SCALE;
  const base = Math.max(RHYTHM_PLAY_RUN_LOOP_MIN, Math.floor(ms / 60000));
  return Math.floor(base * safeMult);
};
// その曲にかける倍率。開催中のイベント(rhythmLimitedEventAt で引いたもの)の
// 対象曲なら3倍、それ以外は2倍。
// ★イベントは引数で受け取る。ここで時刻を1回だけ見て決め打ちにすると、開きっぱなしの
//   端末で「開催したのに倍率が上がらない／終わったのに上がったまま」になる(CLAUDE.md ⑥-4)。
// campaign … 開催中のビートPキャンペーン(rhythmEventPointCampaignAt で引いたもの)。loopScale を持つものは、
//   曲を問わず**その倍率に置き換える**(ハロウィン・ナイトは全曲5倍。ランキングイベントの対象曲の3倍とも重ねない)。
//   loopScale を書いていないキャンペーンは、今までどおり何も変えない
const rhythmPlayRunLoopScale = (songId, event, campaign) => {
  const campaignScale = campaign ? Number(campaign.loopScale) : NaN;
  if (Number.isFinite(campaignScale) && campaignScale > 0) return campaignScale;
  // ショート版も対象曲として数える(songVersions・2026-11-01)
  const ids = (event && Array.isArray(event.songIds))
    ? (typeof rhythmEventPlaySongIds === 'function' ? rhythmEventPlaySongIds(event) : event.songIds) : null;
  const id = songId === null || songId === undefined ? '' : String(songId);
  return (id && ids && ids.includes(id)) ? RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE : RHYTHM_PLAY_RUN_LOOP_SCALE;
};
// 周回の倍率を上げているキャンペーン(loopScale・loopBoost を持つもの)。無ければ null。
//   画面の案内(報酬の窓・曲えらびの帯・曲リザルト)が、実際に効く倍率(rhythmPlayRunLoopScale)とずれないように使う(2026-11-02)。
//   公開フラグ(RELEASE_FLAGS.rhythmEventPoints)は呼ぶ側で見る(計算の rhythmPlayRunLoopCampaignNow と同じ)
const rhythmLoopCampaignAt = (nowMs) => {
  const c = typeof rhythmEventPointCampaignAt === 'function' ? rhythmEventPointCampaignAt(nowMs) : null;
  return c && Number(c.loopScale) > 0 && Number(c.loopBoost) > 0 ? c : null;
};
// その難易度を「クイックで」通したことがあるか。
// ★上の難易度を通していれば、その下も通したものとして扱う。下は上より必ずやさしいので、
//   上を通せた人にわざわざ下を踏ませる意味がないため(2026-09-12・ユーザー指示の考え方を
//   クイックのクリア記録にもそろえた)。並びの正本は isQuickDifficultyUnlocked と同じ。
// ★見るのは既存の mh_quick_clears_<難易度> だけ。新しい保存キーは作らない。
const isQuickModeClearedAtOrAbove = (difficulty, quickClears) =>
  quickDifficultiesAtOrAbove(difficulty)
    .some(id => (Number(quickClears?.[id]) || 0) > 0);
// 演奏を「周回クリア扱い」にしてよいか。
// ★過去にその難易度をクイックで1回でもクリアしていること(2026-09-07・ユーザー指示)。
//   これが無いと、勝てないほど高い難易度でも演奏さえすればクリア扱いになってしまう。
const rhythmPlayRunLoopsAllowed = (difficulty, quickClears) =>
  isQuickModeClearedAtOrAbove(difficulty, quickClears);
// AUTO設定「モンヒロビート中に回すクイック周回」で選べる難易度。
// ★ここはクイックのクリア記録で見る(2026-09-14・ユーザー指摘「モンビーとのクイック連携で
//   オート難易度設定の条件がチャレンジや極限クリアになってない？ これの条件はクイックの
//   その難易度をクリアしないと選べない仕様にしたはず」)。
//   クイック本体の解放条件(チャレンジ・プロ・極限＝isQuickDifficultyUnlocked)で選ばせていたため、
//   「AUTO設定では選べるのに、演奏しても周回クリアが入らない」難易度を作れてしまっていた。
//   連携のための設定なので、rhythmPlayRunLoopsAllowed と同じ判定にそろえて、
//   選べる＝演奏ぶんが入る、が構造的に一致するようにする。
const isAutoQuickRunDifficultyAllowed = (difficulty, quickClears) =>
  isQuickModeClearedAtOrAbove(difficulty, quickClears);
// 演奏の結果(クリア／失敗)で入る周回数を変える(2026-09-12・ユーザー指示
//   「終了後にクリアか失敗かもわかるようにして / それによって経験値も変わるから」)。
// 失敗＝ライフが0になったまま曲を終えた(不可逆のDOWN)こと。
//
// ★失敗は0。半分入るようにしていたが、**叩かずに放っておいても半分もらえてしまう**ため
//   0へ直した(2026-09-12・ユーザー指示「失敗しても入るようにすると放置で稼げるように
//   なるから失敗は0にして」)。周回クリア扱いにするのは、ちゃんと弾ききったときだけ。
// ★クリアかどうかを渡さない古い呼び出し(undefined)は、これまでどおり全額入る。
// ===== プロモードを遊んだぶんを、クイック周回の報酬にする =====
// (2026-09-21・ユーザー提案「プロモードをクリアしたときに限り、クイック何周分の報酬が
//  もらえるなら可能？ 演奏と同じ仕組み」)。
//
// ★バトルを2つ動かすのではない。プロのランが終わったときに「クイック何周ぶんか」を
//   数えて、その報酬だけを配る。モンヒロビートの演奏とまったく同じ立て付けで、
//   スコアもランキングも1ポイントも動かさない。
// ★決め方は「進んだWAVE数」と「プロの難易度の重さ(DIFFICULTY_SETTINGS の power)」。
//   演奏は曲の長さで決めるが、プロは難易度で1回の重さがまるで違うため
//   (2026-09-21・ユーザー選択「難易度とWAVE数で決める」)。
// ★負けても、クリアしたWAVEの段階まで入る(同・ユーザー選択)。
//   1WAVEも越えられなかったときだけ0。
//
//   周回数 = 切り捨て( 進んだWAVE数 ÷ 10 × 難易度のpower × 係数 )   ※1WAVE以上なら最低1周
//
//   係数5のとき(10WAVE完走): Normal 5周 / Expert 15周 / Master 25周 / Legend 50周
//
// ★2026-11-10 社長の表に変えた。Hard 以上(と極限)の周回数は 19-difficulties-and-rules.jsx の proQuickLoopsFor が決める
//   (完走: Hard 10 / Expert 50 / Master 100 / GrandMaster 150 / Hell 200 / Legend 300 / EXTREME 500、その上は仮で +200 ずつ。
//    途中で負けたら WAVE n の重みを n にして、表 × 進んだ重みの合計 ÷ 135 の切り捨て、1WAVE以上なら最低1周。WAVE9 でクリアの3分の1。
//    2026-11-10 社長「クリアだけは劇的に高くしないと報酬美味しすぎる」で ÷55 から ÷135 に下げた)。
//   この式(proRunQuickLoops)が使われるのは、表に無い Beginner・Easy・Normal の「10WAVE完走の数」(1・2・5周。前のまま)を出すときだけ。
//   途中で負けたときは、Normal 以下も表の難易度と同じ形(完走の数 × 重みの合計 ÷ 135 の切り捨て、最低1周)。逆転しないように 2026-11-10 社長がそろえた
const PRO_RUN_QUICK_LOOP_SCALE = 5;
const PRO_RUN_QUICK_LOOP_MIN = 1;
const proRunQuickLoops = (wavesCleared, difficultyPower, scale = PRO_RUN_QUICK_LOOP_SCALE) => {
  const waves = Math.max(0, Math.trunc(Number(wavesCleared) || 0));
  if (waves <= 0) return 0;
  const power = Number(difficultyPower);
  if (!Number.isFinite(power) || power <= 0) return 0;
  const mult = Number(scale);
  const safeScale = Number.isFinite(mult) && mult > 0 ? mult : PRO_RUN_QUICK_LOOP_SCALE;
  return Math.max(PRO_RUN_QUICK_LOOP_MIN, Math.floor((waves / 10) * power * safeScale));
};

const rhythmPlayRunLoopsForResult = (loops, cleared) => {
  const base = Math.max(0, Math.trunc(Number(loops) || 0));
  if (base <= 0) return 0;
  return cleared === false ? 0 : base;
};

// モード選択カードの最高スコアは、現在の選択難易度ではなく、そのモードで
// 記録対象になっている全難易度の自己ベストから求める。未プレイ・壊れた値は0として扱う。
const highestModeScore = (scores, difficultyIds) => Math.max(0, ...difficultyIds.map(diff => {
  const value = Number(scores?.[diff]);
  return Number.isFinite(value) && value > 0 ? value : 0;
}));
// クイックの代表記録も、難易度カードとプロフィールで同じ記録オブジェクトから集計する。
const highestModeWave = (waves, difficultyIds) => Math.max(0, ...difficultyIds.map(diff => {
  const value = Number(waves?.[diff]);
  return Number.isFinite(value) && value > 0 ? value : 0;
}));
// モードの表示情報と「？」で出す説明。文言を1か所にまとめ、タブ・カード・説明の食い違いを防ぐ。
//
// どのモードも同じ形で書く。読み比べたときに「あるモードにだけ書いてある」が起きないようにするため。
//   tagline    … 1行の紹介
//   highlights … カードへ出す3行。並びは必ず【売り】→【報酬】→【記録】の順で固定する
//   points     … 「？」の説明に出す詳細。見出しは全モード共通で、下の並び順もそろえる
//                 編成 → WAVEのあいだの強化 → 難しさ → もらえる経験値とダイヤ →
//                 スコアと記録 → 供モンの加入 → マスモン登録 → スキップチケット → こんな人におすすめ
const BATTLE_MODES = [
  {
    id: BATTLE_MODE_CHALLENGE, label: 'チャレンジモード', short: 'チャレンジ', emoji: '🏆', color: '#818cf8',
    tagline: '強化を選んでじっくり攻略する、基本のモード',
    highlights: [
      ['🏆', '伸ばす強化を自分で決める王道'],
      ['💎', '経験値・ダイヤは難易度どおり'],
      ['📊', 'スコアランキングに反映される'],
    ],
    points: [
      ['⚔️', '編成', 'ベースモンもマスモンも自由に連れていけます。勇者モン1体と供モンで挑みます。'],
      ['📈', 'WAVEのあいだの強化', 'WAVEをクリアするたびに強化フェーズがあります。ちから・丈夫さ・ライフ・ガッツのどれを伸ばすかを自分で選べるので、編成のかみ合わせを考えながら組み立てられます。ブリーダーの教えもここで選びます。'],
      ['👹', '難しさ', '9段階の難易度から選べます。強化を自分で選べるぶん、うまく組み立てれば高い難易度でも十分に戦えます。育てたマスモンをそのまま活かせる、1番素直な難しさです。'],
      ['💎', 'もらえる経験値とダイヤ', 'ブリーダー経験値・絆経験値・ダイヤは、どれも難易度の設定どおりの倍率です。モードによる上乗せはありません。'],
      ['🏆', 'スコアと記録', 'スコアは難易度ごとの全国ランキングに反映されます。自己ベストスコア・最高到達WAVE・クリア回数も難易度ごとに残ります。'],
      ['🤝', '供モンの加入', '決まったWAVEで供モンが加わります。加わるモンスターは所持しているモンスターから選べます。'],
      ['⭐', 'マスモン登録', '勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'],
      ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'],
      ['🎯', 'こんな人におすすめ', 'じっくり考えて攻略したい人、ランキング上位や自己ベスト更新を狙いたい人向けです。'],
    ],
  },
  {
    id: BATTLE_MODE_QUICK, label: 'クイックモード', short: 'クイック', emoji: '⚡', color: '#2dd4bf',
    tagline: '短い時間でモンスターを育てるためのモード',
    highlights: [
      ['⚡', '育成向き。短い時間で何周でも回せる'],
      ['💎', '経験値・ダイヤが1.5倍'],
      ['🚫', 'スコアランキングは無し'],
    ],
    points: [
      ['⚔️', '編成', 'ベースモンもマスモンも自由に連れていけます。育てたいモンスターを勇者モンにすると、そのモンスターの絆経験値が1番多く貯まります。'],
      ['📈', 'WAVEのあいだの強化', '強化を選ぶ画面は出ません。かわりにWAVEをクリアするたび、味方全員の全ステータス（ライフ・ちから・丈夫さ・ガッツ）がそのときの値から10%上がり、ライフとガッツが満タンまで回復します。'],
      ['👹', '難しさ', '9段階の難易度から選べます。強化を選べないぶん苦手をふさぎにくく、チャレンジモードとは違う難しさがあります。育成が目的なので、無理のない難易度で回すのが向いています。'],
      ['💎', 'もらえる経験値とダイヤ', 'ブリーダー経験値・絆経験値・ダイヤが、難易度の倍率にさらに1.5倍かかります。同じ時間で1番多く育つのがこのモードです。'],
      ['🏆', 'スコアと記録', 'スコアは競いません。ランキングには載らず、チャレンジモードの自己ベストも書き換わりません。記録はクイック専用の場所に、最高到達WAVEとクリア回数として残ります。'],
      ['🤝', '供モンの加入', '決まったWAVEで供モンが加わります。加わったあと、味方の誰か1体の固有技がランダムで1レベル上がります（上限Lv.8）。技を選ぶ画面は出ません。'],
      ['⭐', 'マスモン登録', '勇者モンにしたモンスターは、プレイが終わったあとマスモンとして登録できます。'],
      ['⏩', 'スキップチケット', 'このモードでだけ使えます。チケットのある難易度は、戦わずに一気にクリアぶんの報酬を受け取れます。'],
      ['🎯', 'こんな人におすすめ', '新しいモンスターを早く育てたい人、絆レベルや強化ポイントをまとめて稼ぎたい人向けです。'],
    ],
  },
  {
    id: BATTLE_MODE_PRO, label: 'プロモード', short: 'プロ', emoji: '🎓', color: '#f472b6',
    tagline: 'ベースモンだけで挑む、育成に頼れない特殊モード',
    highlights: [
      ['🔥', '育てたマスモンなしで挑む実力勝負'],
      ['💎', '絆経験値3倍・ブリーダー経験値1.5倍'],
      ['📊', 'プロ専用のスコアランキング'],
    ],
    points: [
      ['⚔️', '編成', '育てたマスモンは1体も連れていけません。全員が素のベースモンです。これまで積み上げたステータス・強化ポイント・固有技レベル・限界突破は、このモードでは一切使えません。'],
      ['📈', 'WAVEのあいだの強化', 'チャレンジモードと同じで、WAVEをクリアするたびに強化フェーズがあります。素の状態から始まるぶん、どこを伸ばすかの判断がそのまま結果に出ます。'],
      ['👹', '難しさ', '育成済みの個体を使わない特殊な制約があります。同じ難易度でも、育てた個体を使えるチャレンジモードとは違う手ごたえです。敵の強さは難易度どおりなので、上の難易度へ行くほど制約の重みが増します。'],
      ['💎', 'もらえる経験値とダイヤ', '絆経験値が3倍、ブリーダー経験値が1.5倍になります（難易度の倍率にさらにかかります）。ダイヤとスコアの倍率は難易度の設定どおりで、上乗せはありません。'],
      ['🏆', 'スコアと記録', 'スコアはチャレンジモードとは別の「プロランキング」に反映されます。同じ条件で挑んだ人どうしで競う場所です。自己ベスト・最高到達WAVE・クリア回数もプロ専用の場所に残り、チャレンジモードの記録は書き換わりません。'],
      ['🤝', '供モンの加入', '始める前に供モンの候補を5体選びます。実際に加入候補として出るのは、その5体からランダムに選ばれた3体です。誰が来てもいいように候補を組むところまでが編成です。'],
      ['⭐', 'マスモン登録', '勇者モンにしたベースモンは、プレイが終わったあとマスモンとして登録できます。厳しい条件で戦ったぶん、絆経験値は3倍ぶん貯まっています。'],
      ['⏩', 'スキップチケット', '使えません。スコアを競うモードなので、戦わずに報酬だけ取れないようにしています。'],
      ['🎯', 'こんな人におすすめ', '育成の力を借りずに腕だけで勝ちたい人、チャレンジモードが物足りなくなった人向けです。'],
    ],
  },
];
// ===== バトルの仕組み(モード選択の1つ上) =====
// 2026-09-20 ユーザー指示「モンヒロバトルに入ったらすぐモード選択ページにいかずに、
// チャレンジモードと新バトルモードとクイックモードを選べるようにして、そこの中で各種モードがあるように」。
// ★ここで選ぶものは**保存しない**(画面を分けるためだけの値)。記録もランキングも今までどおり
//   モードのid(mh_hs_* / mh_tactics_* など)で分かれるので、保存キーは1つも増えない。
//   難易度選択の「通常/極限」タブ(difficultySelectTab)と同じ扱い
// ★名前は2026-09-20にユーザーが決めた(クラシックバトル / タクティクスバトル)。
//   idと保存キーは変えないので、名前だけあとから差し替えられる
const BATTLE_SYSTEM_CLASSIC = 'systemClassic';
const BATTLE_SYSTEM_TACTICS = 'systemTactics';
const BATTLE_SYSTEM_QUICK = 'systemQuick';
// ★書き方の決めごと(2026-09-20 ユーザー指摘で整理)。
//   クラシック   … 「いままでの通常のバトル」なので、**このゲームのバトルの基本**を書く
//   タクティクス … その基本から**変わったところだけ**を書く(基本の説明を繰り返さない)
//   クイック     … 基本から強化フェーズを外したぶん、何が得かを書く
// ★ほかのバトルにもあることを売りにしない。
//   「敵の行動が1ターン前に予告される」「解析で確率が見られる」は**どのバトルにもある**ので、
//   クラシック側(＝基本)に書く。タクティクス側は「誰を狙うかまで出る」が変わったところ。
// ★違いは「ライフ」ではなく「ステータス」で書く(2026-09-21 ユーザー指摘)。
//   合算か1体ずつかが分かれるのはライフだけではない。ちから・丈夫さ・ガッツも同じで、
//   供モンが合算されずに自分の値のまま加わることが、タクティクス側の作り直しの中心
//   (仕様 4.1「合流した供モンは、合算されず自分の値のまま盤面に加わる」)。
// ★「育てた数字より読みで勝てる」とは書かない。プロ以外はどのバトルでも育成の力が要る
//   (タクティクスは基本の上に読み合いが**足された**もので、育成が要らなくなるわけではない)。
// ★持っているときだけの話(スキップチケット)や、仕様の言い換えだけの行も置かない。
// ★points は「詳しいルール」で開く本文。モードの説明モーダルと同じ形なので、
//   画面はモードと仕組みを区別せずに出せる(battleInfoById)。
// モンヒロバトルの入口の助手(立ち絵/コメント)の出し入れ。モンヒロビート用のキーは流用しない新しいキー(2026-10-08)
const BATTLE_SELECT_ASSIST_KEY = 'mh_battle_select_assist_v1';
// 難易度えらびの札で、地が暗いので白い文字にする難易度(2026-10-09 ユーザー指示「難易度にあった色合いで、強弱を」)。
// 色そのものは 77-screen-rhythm-multi.jsx の .mhbt-d-<難易度> にまとめてある
// タクティクスの難易度の札を大きくする見た目(r1119-155 案A)。難易度の画面に data-tactics-big が付いたときだけ効く(ほかのモードは今のまま)
const TACTICS_DIFFICULTY_BIG_CSS = `
[data-tactics-big] .mhbt-name{font-size:30px!important}
[data-tactics-big] .mhbt-name.text-\\[19px\\]{font-size:22px!important}
[data-tactics-big] .mhbt-cells b{font-size:20px}
[data-tactics-big] .mhbt-score:has([data-tactics-untried]){margin-top:6px}
[data-tactics-big] .mhbt-score:has([data-tactics-untried]) small{display:none}
@media (orientation:portrait){
  [data-tactics-big] .mhbt-tile{padding-top:22px!important;padding-bottom:22px!important;gap:8px}
  [data-tactics-big] .mhbt-name{font-size:36px!important}
  [data-tactics-big] .mhbt-name.text-\\[19px\\]{font-size:24px!important}
  [data-tactics-big] .mhbt-cells b{font-size:24px}
  [data-tactics-big] .mhbt-cells>div{padding:6px 0}
  [data-tactics-big] .mhbt-reward{min-height:84px!important}
  [data-tactics-big] .mhbt-reward b{font-size:11px!important}
  [data-tactics-big] .mhbt-pb{min-height:46px;font-size:13px}
  [data-tactics-big] .mhbt-go{min-height:64px;font-size:18px}
  [data-tactics-big] .mhbs-hint{margin-top:6px!important}
  [data-tactics-big] [data-difficulty-assistant]{margin-top:auto!important;margin-bottom:0!important}
}
`;
const BATTLE_DIFFICULTY_DARK_LOOKS = new Set(['Expert','Master','GrandMaster','Hell','EXTREME','NIGHTMARE','CHAOS','ULTIMATE','INFINITY','GOD','RAGNAROK','HELHEIM','ETERNAL','INFERNO','EREBUS','ACHERON','COCYTUS']);
const BATTLE_SYSTEMS = Object.freeze([
  Object.freeze({
    id: BATTLE_SYSTEM_CLASSIC, label: 'クラシックバトル', short: 'クラシック', emoji: '⚔️', color: '#818cf8',
    tagline: 'モンヒロバトルの基本。育てたモンスターで10WAVEに挑む',
    highlights: Object.freeze([
      Object.freeze(['🛡️', 'ステータスは全員ぶんの合計']),
      Object.freeze(['🃏', 'カードと間合いを選んで戦う']),
      Object.freeze(['📈', 'WAVEのたびに強化を選んで積み上げる']),
    ]),
    note: 'チャレンジ／種族チャレンジ／プロ。難易度は通常と極限から選べます',
    points: Object.freeze([
      Object.freeze(['🛡️', 'ステータスの持ち方', 'ライフ・ちから・丈夫さ・ガッツは、パーティ全員ぶんを合わせた1組です。供モンが加わるとそのモンスターのぶんが足されて、パーティがまとめて強くなります。ライフも1本なので、誰が狙われても同じライフが減り、0になったら負けです。']),
      Object.freeze(['🃏', 'カードと間合い', '手札のカードをガッツで払って使います。攻撃・ガード・回復・間合いの移動などがあり、モンスターには間合いごとの得意・不得意（間合い適性）があります。']),
      Object.freeze(['🔮', '敵の予告', '敵が次のターンに何をするかは、そのターンのうちに予告されます。「解析」を押すと、それぞれの行動が選ばれる確率と威力まで確かめられます。受けるか、攻めるか、間合いを変えるかをここで決めます。']),
      Object.freeze(['✨', '勇者特性', '勇者モンにしたモンスターの特性だけが、パーティ全体へ効きます。供モンが同じ特性を持っていても効かないので、誰を勇者モンにするかが編成の要になります。']),
      Object.freeze(['📈', 'WAVEのあいだの強化', 'WAVEをクリアするたびに強化フェーズがあります。ちから・丈夫さ・ライフ・ガッツのどれを伸ばすかを自分で選び、ブリーダーの教えもここで選びます。編成のかみ合わせを考えながら組み立てられます。']),
      Object.freeze(['👹', '難しさ', '通常の9段階に加えて、その上に極限の段があります。難易度選びの「極限」タブから挑め、段ごとに特殊ルールが付きます。']),
      Object.freeze(['🎮', '中にあるモード', 'チャレンジモード（基本）、種族チャレンジ（1つの種族だけで挑む）、プロモード（ベースモンだけで挑む）の3つです。']),
      Object.freeze(['🏆', 'スコアと記録', 'スコアは難易度ごとの全国ランキングに反映されます。自己ベスト・最高到達WAVE・クリア回数はモードごとに別々に残ります。']),
      Object.freeze(['🎯', 'こんな人におすすめ', 'じっくり考えて攻略したい人、ランキング上位や自己ベスト更新を狙いたい人向けです。']),
    ]),
    modes: Object.freeze([BATTLE_MODE_CHALLENGE, BATTLE_MODE_SPECIES_CHALLENGE, BATTLE_MODE_PRO]),
  }),
  Object.freeze({
    id: BATTLE_SYSTEM_TACTICS, label: 'タクティクスバトル', short: 'タクティクス', emoji: '🎯', color: '#fb923c',
    tagline: '基本のルールに、誰を守るかの読み合いを足したバトル',
    highlights: Object.freeze([
      Object.freeze(['❤️', 'ステータスは1体ずつ別々']),
      Object.freeze(['🎯', '敵の予告に「誰を狙うか」まで出る']),
      Object.freeze(['✨', '連れてきた全員の勇者特性が効く']),
    ]),
    note: 'タクティクスチャレンジ／種族チャレンジ／プロ。難易度は通常と極限から選べます',
    points: Object.freeze([
      Object.freeze(['❤️', 'ステータスの持ち方', '基本のバトルは全員ぶんを合わせた1組ですが、こちらはライフ・ちから・丈夫さ・ガッツを1体ずつ持ちます。供モンが加わっても合算されず、自分の値のまま並びます。攻撃はそのモンスターのちから、受けるダメージはそのモンスターの丈夫さで決まり、狙われたモンスターだけが減ります。倒れたモンスターはその場では戦えなくなり、全員が倒れたときだけ負けです。']),
      Object.freeze(['🎯', '敵の狙い', '敵の予告に「誰を狙うか」まで出ます。基本のバトルはライフが1本なので狙いという考え方がありませんが、こちらは1体ずつ持つので、誰が受けるかで結果が変わります。']),
      Object.freeze(['🌀', '敵の技が増える', '間合い攻撃・連撃・貫通撃・攻撃力アップなど、基本のバトルには無い技を使い分けます。ガードが効かない技もあるので、予告を見てから受け方を決めます。']),
      Object.freeze(['✨', '勇者特性は持っているモンスターのもの', '基本のバトルは勇者モンの特性だけが効きますが、こちらは連れてきた供モンの勇者特性も、それぞれのモンスターに効きます（効き目は勇者モンと同じ）。ライガーの「俊足」ならライガーが狙われたときに避け、ゴーレムの「怪力」ならゴーレムが攻撃したときに乗ります。供モンを選ぶ意味が「ステータスの足し算」から「どの特性を連れていくか」に変わります。']),
      Object.freeze(['🃏', 'カードを使うモンスターを選ぶ', 'カードは「誰が使うか」を選んでから出します。ガッツもそのモンスターのぶんから払うので、1体に任せきりにはできません。']),
      Object.freeze(['🤝', '供モンの加入', '供モンが加わると、そのぶん敵も強くなります。強く育てたモンスターを連れていくほど手ごわくなるので、少ない人数のまま進むという選び方もできます。']),
      Object.freeze(['🎮', '中にあるモード', 'タクティクスチャレンジ（基本）、種族チャレンジ、プロの3つです。難易度は通常と極限から選べます。']),
      Object.freeze(['🏆', 'スコアと記録', 'クラシックバトルとは別の全国ランキングに載ります。クラシックバトルの記録は書き換わりません。']),
      Object.freeze(['💪', '育成はここでも効く', '編成・カード・間合い・強化フェーズは基本のバトルと同じで、育てた強さはそのまま効きます。そのうえに「誰が受けるか」の判断が足される、という関係です。']),
      Object.freeze(['🎯', 'こんな人におすすめ', '基本のバトルに慣れて、もう一段の読み合いがほしい人向けです。同じ編成でも、受け方の判断で結果が変わります。']),
    ]),
    modes: Object.freeze([BATTLE_MODE_TACTICS, BATTLE_MODE_TACTICS_SPECIES, BATTLE_MODE_TACTICS_PRO]),
  }),
  Object.freeze({
    id: BATTLE_SYSTEM_QUICK, label: 'クイックモード', short: 'クイック', emoji: '⚡', color: '#fbbf24',
    tagline: '短い時間でモンスターを育てる、周回向けのバトル',
    highlights: Object.freeze([
      Object.freeze(['💎', '経験値・ダイヤが1.5倍もらえる']),
      Object.freeze(['⚡', '強化を選ばないから1周が速い']),
      Object.freeze(['🔁', 'AUTO∞で放置したまま何周でも']),
    ]),
    note: '中のモードは1つだけなので、選ぶとそのまま難易度選びへ進みます',
    points: Object.freeze([
      Object.freeze(['💎', 'もらえるもの', 'ブリーダー経験値・絆経験値・ダイヤが、難易度の倍率にさらに1.5倍かかります。同じ時間で1番多く育つのがこのモードです。']),
      Object.freeze(['📈', '強化のかわり', '強化を選ぶ画面は出ません。かわりにWAVEをクリアするたび、味方全員のライフ・ちから・丈夫さ・ガッツがそのときの値から10%上がり、ライフとガッツが満タンまで回復します。']),
      Object.freeze(['🔁', '放置で周回する', 'AUTO∞を使うと、10WAVEをクリアしたあとそのまま次の周へ入ります。置いておくだけで育つので、育成の周回と相性がいい遊び方です。']),
      Object.freeze(['⏩', 'スキップチケット', 'このモードでだけ使えます。チケットのある難易度は、戦わずに一気にクリアぶんの報酬を受け取れます。']),
      Object.freeze(['🎁', '報酬の方針を選べる', '難易度選びで「育成／プシュケー優先／ダイヤ優先」を選べます。いま欲しいものに合わせて、もらえるものの内訳を変えられます。']),
      Object.freeze(['🏆', 'スコアと記録', 'スコアは競いません。ランキングには載らず、ほかのモードの自己ベストも書き換わりません。記録はクイック専用の場所に、最高到達WAVEとクリア回数として残ります。']),
      Object.freeze(['🎯', 'こんな人におすすめ', '新しいモンスターを早く育てたい人、絆レベルや強化ポイントをまとめて稼ぎたい人向けです。']),
    ]),
    modes: Object.freeze([BATTLE_MODE_QUICK]),
    direct: true,
  }),
]);
// そのモードがどの仕組みに属するか。見つからなければ「これまでのバトル」に寄せる
const battleSystemOf = (modeId) => BATTLE_SYSTEMS.find(s => s.modes.includes(modeId)) || BATTLE_SYSTEMS[0];
// そのモードをいま遊べるか。公開フラグの見方はここ1か所にまとめる
// (画面・ランキング・検査がばらばらにフラグを見ると、片方だけ出し忘れる)
const battleModePlayable = (id, { debugBattle = false } = {}) => {
  if (debugBattle) return true;
  if (id === BATTLE_MODE_SPECIES_CHALLENGE) return SPECIES_CHALLENGE_PUBLIC_RELEASE;
  // ★β版はタクティクスプロだけ遊べる(2026-09-20 ユーザー指示)
  if (id === BATTLE_MODE_TACTICS_PRO) return TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE;
  // ジャックは専用の公開フラグだけで決める(タクティクスの公開とは別。typeof は検査の切り出しで未定義になるため)
  if (isRaidJackMode(id)) return typeof RAID_JACK_PUBLIC_RELEASE !== 'undefined' && RAID_JACK_PUBLIC_RELEASE === true;
  if (isTacticsMode(id)) return TACTICS_MODE_PUBLIC_RELEASE;
  return true;
};
// まだ遊べないが、カードだけは並べるモード。β版のタクティクスバトルの中だけで起きる
// (ユーザー指示「3つ並べてプロ以外は準備中」)。デバッグからは今までどおり全部遊べる
const battleModeComingSoon = (id, { debugBattle = false } = {}) => !debugBattle
  && TACTICS_BETA_PRO_RELEASE && !TACTICS_MODE_PUBLIC_RELEASE
  && isTacticsMode(id) && !isRaidJackMode(id) && !battleModePlayable(id, { debugBattle });
// 仕組みの中で実際に画面へ並べるモード。遊べないものは落とすが、
// 「準備中」として見せるものだけは残す
const battleSystemModes = (systemId, { debugBattle = false } = {}) => {
  const system = BATTLE_SYSTEMS.find(s => s.id === systemId) || BATTLE_SYSTEMS[0];
  return system.modes.filter(id => battleModePlayable(id, { debugBattle })
    || battleModeComingSoon(id, { debugBattle }));
};
// まだ遊べないが、枠だけは見せる仕組み(2026-09-20 ユーザー指示
// 「準備中の新モードもクイックの上に入れて」)。モンヒロビートの「準備中」と同じ作りで、
// 公開フラグが立つまでは押せないカードを出す。デバッグからは今までどおり遊べる。
// ★β版が立つと中のプロが遊べるので、仕組みそのものは「準備中」ではなくなる
const battleSystemComingSoon = (systemId, { debugBattle = false } = {}) =>
  systemId === BATTLE_SYSTEM_TACTICS && !TACTICS_MODE_PUBLIC_RELEASE
    && !TACTICS_BETA_PRO_RELEASE && !debugBattle;
// β版で開いている仕組み。中のモードが全部そろっていないことを入口で伝えるために使う
const battleSystemBeta = (systemId, { debugBattle = false } = {}) => !debugBattle
  && systemId === BATTLE_SYSTEM_TACTICS && TACTICS_BETA_PRO_RELEASE && !TACTICS_MODE_PUBLIC_RELEASE;
// タクティクス専用の EXスキル(設計: docs/spec/TACTICS_EX_SKILLS.md)を、プレイヤーへ出すかどうか。
// false のあいだは**デバッグのバトル(バトルモード入口)でだけ**距離枠から開ける。
// 2026-09-23 ユーザー指示「β版だし公開していいよ」で、お試しとして公開した
// (モノリス・ゴーレム・剣士モッチーの3体。不具合や変更があることを前提にしたβの公開)。
// ★タクティクスの公開フラグ(TACTICS_BETA_PRO_RELEASE ほか)とは別のスイッチ。あちらは触らない
const TACTICS_EX_SKILLS_RELEASE = true;
// EXスキルをいま出してよいか。見るのはここ1か所だけ(画面も本体も検査もここを通す)。
// ★タクティクス以外のモードでは、フラグやデバッグに関係なく必ず false
// ★練習(バトルのれんしゅう)では出さない。台本どおりに進める場面なので、別の操作を増やさない
const tacticsExSkillsEnabled = (mode, { debugBattle = false, tutorial = false } = {}) =>
  isTacticsMode(mode) && !tutorial && (TACTICS_EX_SKILLS_RELEASE || debugBattle === true);
// 画面へ並べる仕組み。中に出せるモードが1つも無いものは、準備中の枠としてだけ出す
const visibleBattleSystems = ({ debugBattle = false } = {}) =>
  BATTLE_SYSTEMS.filter(s => battleSystemModes(s.id, { debugBattle }).length > 0
    || battleSystemComingSoon(s.id, { debugBattle }));
// 「詳しいルール」で開くもの。仕組み(BATTLE_SYSTEMS)とモード(BATTLE_MODES など)を
// 同じ入口から引く。どちらも {emoji,label,color,tagline,points} を持っているので、
// 説明の画面はモードと仕組みを区別しなくてよい
const battleInfoById = (id) => BATTLE_SYSTEMS.find(s => s.id === id) || battleModeInfo(id);
// 極限チャレンジは通常の3モードとは別に持っているので、説明・ランキング画面から引けるようにここで合流させる
// (EXTREME_MODE はこの下で定義するため、呼ばれた時点で参照する)
const battleModeInfo = (mode) => {
  if (typeof EXTREME_MODE !== 'undefined' && EXTREME_MODE && mode === EXTREME_MODE.id) return EXTREME_MODE;
  if (mode === BATTLE_MODE_SPECIES_CHALLENGE) return SPECIES_CHALLENGE_MODE;
  if (mode === BATTLE_MODE_TACTICS) return TACTICS_MODE;
  if (mode === BATTLE_MODE_TACTICS_SPECIES) return TACTICS_SPECIES_MODE;
  if (mode === BATTLE_MODE_TACTICS_PRO) return TACTICS_PRO_MODE;
  // イベント・レイドボス「ジャック」: 画面の上部に「チャレンジ」と出ないよう、専用の名前と色を返す
  if (mode === BATTLE_MODE_RAID_JACK_A) return { id: mode, short: 'レイドバトル', label: 'レイドバトル', color: '#fb923c' };
  if (mode === BATTLE_MODE_RAID_JACK_B) return { id: mode, short: 'グランドスラム', label: 'グランドスラム', color: '#fbbf24' };
  return BATTLE_MODES.find(m => m.id === normalizeBattleMode(mode)) || BATTLE_MODES[0];
};
// 本番のバトル画面へ出すモード。いまは3モードすべてを公開している。
// 作りかけのモードを足すときは、ここから外せば新しい入口には出ないまま
// デバッグ・ヘルプの表・検査からだけ見える状態にできる
const PUBLIC_BATTLE_MODES = BATTLE_MODES;
// スコアランキングがあるモードかどうか。クイックだけ対象外
// 種族チャレンジは一般公開するまで全国ランキングへ送らない。
// デバッグの実戦から外部ランキングを汚さないための入口はここ1か所にまとめてある
// 新モードも、公開するまでは全国ランキングへ送らない(デバッグから遊べるため、ここで止める)
// ★タクティクス側は battleModePlayable がフラグを1か所で見る。
//   β版ではタクティクスプロだけが true になり、送り先もβ版専用の行になる
const modeHasRanking = (mode) => !isQuickMode(mode)
  && (mode !== BATTLE_MODE_SPECIES_CHALLENGE || SPECIES_CHALLENGE_PUBLIC_RELEASE)
  && !isRaidJackMode(mode)
  && (!isTacticsMode(mode) || battleModePlayable(mode));
// そのモードで遊んだときに増える、みゅあの仲良し度の行動キー。
// 既存の challenge / quick の獲得量と1日上限は変えず、プロぶんの pro を足しただけ
const modeBondAction = (mode) => isQuickMode(mode) ? 'quick' : isProMode(mode) ? 'pro' : 'challenge';
// そのモードの画面で助手(みゅあ)に話させる場面。セリフは data/assistants.js にある
const battleModeAssistantScene = (mode) => mode === EXTREME_MODE.id ? 'extremeChallenge' : isQuickMode(mode) ? 'battleQuick' : isProMode(mode) ? 'battlePro' : 'battleChallenge';
// クラシックバトルの種族チャレンジか(タクティクス側は別のidを持つ)。
// 「種族を選ぶ画面」「種族ごとの記録」はどちらのモードでも同じ入口を通すので、
// 見分けが要るのは記録の置き場とランキングのキーだけ
const isClassicSpeciesChallengeMode = (mode) => mode === BATTLE_MODE_SPECIES_CHALLENGE;
// ラン中に供モンが合流するとき、画面へ出す候補を作る。
// 「すでに編成にいる子」と「勇者モン」は必ず外す。勇者モンは編成にいるので普通は
// activeIds で外れるが、そこに頼ると取りこぼしたときに自分自身が候補として出てしまうため、
// 種idでも明示的に外している。
// プロモードは pool に「始める前に選んだ5体」が入るので、そこからランダムに offerSize 体だけ出る。
const joinRosterEntry = (mon) => mon?.masuId != null ? `masu:${mon.masuId}` : mon?.id || null;
const pickJoinCandidates = (pool, activeIds, heroId, offerSize) => {
  const used = new Set([...(Array.isArray(activeIds) ? activeIds : []), heroId].filter(Boolean));
  const list = (Array.isArray(pool) ? pool : []).filter(m => m && m.id && m.id !== heroId && !used.has(joinRosterEntry(m)));
  const shuffled = [...list].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.max(0, Number(offerSize) || 0));
};

// AUTOの供モンと配置先だけを決める。候補の合法判定は手動と同じpickJoinCandidatesを通し、
// 実際の加入ボーナスやモード別処理は既存のsetupMonへ任せる。
const chooseAutoAllyJoin = ({ pool, activeMons, heroId, setting, slots }, rng = Math.random) => {
  const activeEntries = (Array.isArray(activeMons) ? activeMons : []).map(joinRosterEntry).filter(Boolean);
  const legal = pickJoinCandidates(pool, activeEntries, heroId, Array.isArray(pool) ? pool.length : 0);
  const desired = setting?.rosterEntry;
  const mon = (desired ? legal.find(candidate => joinRosterEntry(candidate) === desired) : null)
    || legal[Math.floor(rng() * legal.length)];
  const emptySlots = (Array.isArray(slots) ? slots : []).map((value, index) => value == null ? index : null).filter(index => index != null);
  if (!mon || emptySlots.length === 0) return null;
  const preferred = Number.isInteger(setting?.slot) && emptySlots.includes(setting.slot) ? setting.slot : null;
  const slotIdx = preferred ?? emptySlots[Math.floor(rng() * emptySlots.length)];
  return { mon, slotIdx };
};

// ==================== 手放せる持ち物の数え(落ちる件・第2段 A「数えるだけ」・2026-12-14) ====================
// 画面に出ていないのに JS が握っている物(解いた音・握る絵・演奏の字や光の取り置きの canvas など)を、名前と「いまのバイト数」の関数で登録する。
// いまは数えるだけ(手放さない・遊びは変えない)。落ちたときの足あと(24-crash-watch.jsx)に合計 h<MB> を足し、場面ごとの予算を決める材料にする。
// 案: docs/progress/crash-routes-2026-12-13/stage2/PLAN.md
// (2026-12-14 社長の判断「握る絵に大きさの上限・場面を出たら手放す」「演奏の光の絵と字の取り置きは HOME に戻ったら手放す」)
//   登録のときに opts.release(手放す関数)と opts.on(この画面に入ったら手放す。'*' はどの画面でも)を渡せる。
//   画面が替わると 24-crash-watch.jsx が enter(画面) を呼ぶ。手放した物は、次に要るときにまた作る・読む
const MEM_HELD = (() => {
  const items = new Map(); // 名前 → { bytesOf: () => バイト, release, on }
  const add = (name, bytesOf, opts) => {
    if (!name || typeof bytesOf !== 'function') return;
    const o = opts && typeof opts === 'object' ? opts : {};
    items.set(String(name), { bytesOf, release: typeof o.release === 'function' ? o.release : null, on: typeof o.on === 'string' ? o.on : '' });
  };
  const enter = (screen) => {
    const s = String(screen || '');
    for (const it of items.values()) { if (it.release && it.on && (it.on === '*' || it.on === s)) { try { it.release(s); } catch (e) { /* 手放せなくても遊べる */ } } }
  };
  // canvas(と OffscreenCanvas)の画素×4。配列・入れ物は1段だけ中を見る(取り置きの { halo, frames } や { canvas } の形)
  const canvasBytes = (v, depth = 0) => {
    if (!v || typeof v !== 'object') return 0;
    if (typeof v.width === 'number' && typeof v.height === 'number' && typeof v.getContext === 'function') return v.width * v.height * 4;
    if (depth > 1) return 0;
    let sum = 0;
    if (Array.isArray(v)) { for (const x of v) sum += canvasBytes(x, depth + 1); return sum; }
    for (const k of Object.keys(v)) sum += canvasBytes(v[k], depth + 1);
    return sum;
  };
  const list = () => {
    const out = [];
    for (const [name, it] of items) { let b = 0; try { b = Number(it.bytesOf()) || 0; } catch (e) { b = 0; } out.push({ name, mb: Math.round(b / 104857.6) / 10 }); }
    return out;
  };
  const totalMB = () => Math.round(list().reduce((s, x) => s + x.mb, 0));
  return Object.freeze({ add, enter, canvasBytes, list, totalMB });
})();
