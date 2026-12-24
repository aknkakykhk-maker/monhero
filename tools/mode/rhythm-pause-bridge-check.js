#!/usr/bin/env node
// ポーズの画面の全部のボタンが、指で押した時に1回ずつ働くかを確かめる。
//
// 指で触る端末では、演奏エリアの指の処理が既定の動きを止めるので、ポーズの画面のボタンには click が来ない(touchend だけ)。
// 端末によっては touchend のあとに click も来る。どちらの順番でも、1回だけ働くのが正しい。
//
// 調べるボタンは、本体(30-rhythm-play.jsx)のポーズの画面から拾う。ボタンを足しても、この検査に足し忘れることがない
// (2026-12-24 r1223-551: 「HELL に変えてやり直す」と、ダンジョンの「縦画面・横画面」を足した時、橋渡しの見分けに足し忘れて、
//  押しても何も起きなくなっていた。本物の画面での通しは rhythm-pause-touch-check.js)
//
// なぜ実際に動かすのか:
//   data/rhythm-result-replay-remount.js は以前ボタンの「文言」でどのボタンかを
//   見分けていた。ポーズの文言を「中断して音ゲーデバッグへ戻る」から
//   「曲えらびへ戻る」「練習をやめて曲えらびへ戻る」へ変えたとき、見分けが外れて
//   iPhone では戻るを押しても何も起きなくなった(2026-09-05・実機の指摘)。
//   しかも見分けから外れたボタンは、touchend で印だけ付けられ、そのあとの本物の
//   click が「橋渡し済みのghost click」と取り違えられて潰されるため、
//   「反応しない」ではなく「完全に無反応」になっていた。
//   文字列の一致を見る検査ではこれを拾えなかったので、本物のReactとブラウザの
//   イベントで、押した結果 onClick が呼ばれるところまでを見る。
const fs=require('fs'),path=require('path'),http=require('http');
const ROOT=path.resolve(__dirname,'..','..'),SITE=path.join(ROOT,'monster-hero'),PORT=8991;
const {chromium}=require(path.join(ROOT,'tools','node_modules','playwright-core'));

const TYPES={'.js':'text/javascript','.html':'text/html; charset=utf-8'};
const SRC=fs.readFileSync(path.join(SITE,'src/parts/30-rhythm-play.jsx'),'utf8'),MENU=SRC.slice(SRC.indexOf('<div data-rhythm-pause-actions'));
const BUTTONS=[...new Set([...MENU.matchAll(/<button (data-rhythm-pause-[a-z-]+)/g)].map(m=>m[1])),...(MENU.includes('<RhythmOrientationButton')?['data-rhythm-orientation-toggle']:[])];
const page=`<!doctype html><meta charset="utf-8"><div id="root"></div>
<script src="/vendor/react.production.min.js"></script>
<script src="/vendor/react-dom.production.min.js"></script>
<script src="/data/rhythm-result-replay-remount.js"></script>
<script>
window.RHYTHM_GESTURE_RUNTIME={clear(){window.__cleared=(window.__cleared||0)+1;}};
window.__calls=[];
const e=React.createElement;
// 本体のポーズメニューと同じ形。文言はわざと本体と変えてあり、
// 「文言が変わっても見分けられるか」をここで確かめる。
function RhythmTapTest(){
  const [n,setN]=React.useState(0);
  React.useEffect(()=>{window.__mounts=(window.__mounts||0)+1;},[]);
  return e('div',{'data-rhythm-play-area':''},
    e('div',{'data-rhythm-pause-menu':''},
      ...${JSON.stringify(BUTTONS)}.map((name,i)=>e('button',{key:name,[name]:'',onClick:()=>window.__calls.push(name)},'ボタン'+i)),
      // 本体にまだ無いボタン。これから足しても、押したら必ず onClick が呼ばれること(=無反応にならない)
      e('button',{'data-test-other':'',onClick:()=>window.__calls.push('data-test-other')},'なにか別のもの')),
    // ポーズの画面の外のボタン(帰還の確かめの窓など)。ここは click が来るので、橋渡ししない(すると2回働く)
    e('button',{'data-test-outside':'',onClick:()=>window.__calls.push('data-test-outside')},'外のもの'));
}
ReactDOM.createRoot(document.getElementById('root')).render(e(RhythmTapTest,null));
// 押す。how … 'touch'=touchend だけ(click が来ない。演奏中の端末の本当の姿)/ 'both'=touchend のあとに click も来る / 'click'=マウス
window.__tap=(selector,how)=>{
  const el=document.querySelector(selector);
  if(how!=='click')el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true}));
  if(how!=='touch')el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
};
</script>`;

const server=http.createServer((req,res)=>{
  const url=req.url.split('?')[0];
  if(url==='/'||url==='/index.html'){res.writeHead(200,{'content-type':TYPES['.html']});return res.end(page);}
  const file=path.join(SITE,url.replace(/^\//,''));
  if(!file.startsWith(SITE)||!fs.existsSync(file)){res.writeHead(404);return res.end('');}
  res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'text/plain'});
  res.end(fs.readFileSync(file));
});

let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'✓':'✗'} ${name}${detail?` — ${detail}`:''}`);if(!ok)failed++;};

(async()=>{
  await new Promise(resolve=>server.listen(PORT,resolve));
  const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const ctx=await browser.newContext({hasTouch:true});
  const p=await ctx.newPage();
  const errors=[];
  p.on('pageerror',err=>errors.push(String(err)));
  await p.goto(`http://127.0.0.1:${PORT}/`,{waitUntil:'load'});
  await p.waitForFunction('window.__mounts>0');

  check('橋渡しが読み込めて画面が出ている',errors.length===0,errors.join(' / ')||'エラーなし');

  check('本体のポーズの画面から、ボタンを全部拾えている',BUTTONS.length>=5&&['resume','restart','hell','exit'].every(k=>BUTTONS.includes(`data-rhythm-pause-${k}`)),BUTTONS.join(' / '));
  const press=async(name,how)=>{
    const before=await p.evaluate(()=>{window.__calls.length=0;window.__cleared=0;return window.__mounts;});
    // 前の押し方の「橋渡しした直後の click は2回目」の見張り(0.8秒)が、次の回に掛からないようにする
    await p.waitForTimeout(850);
    await p.evaluate(([s,h])=>window.__tap(s,h),[`[${name}]`,how]);await p.waitForTimeout(60);
    return p.evaluate(b=>({calls:window.__calls.slice(),mounts:window.__mounts-b,cleared:window.__cleared||0}),before);
  };
  const HOW={touch:'指(click が来ない)',both:'指(あとから click も来る)',click:'マウス'};
  for(const name of [...BUTTONS,'data-test-other'])for(const how of Object.keys(HOW)){
    const r=await press(name,how);
    // 「リスタート」だけは、onClick ではなく、旧runを捨てて作り直す
    if(name==='data-rhythm-pause-restart')check(`${name}: ${HOW[how]}で、旧runを捨てて1回だけ作り直す`,r.mounts===1&&r.cleared===1&&!r.calls.length,JSON.stringify(r));
    else check(`${name}: ${HOW[how]}で、onClick が1回だけ呼ばれる`,r.calls.length===1&&r.calls[0]===name&&r.mounts===0,JSON.stringify(r));
  }
  for(const how of ['both','click']){const r=await press('data-test-outside',how);check(`ポーズの画面の外のボタン: ${HOW[how]}で、1回だけ呼ばれる(橋渡しと二重に働かない)`,r.calls.length===1&&r.calls[0]==='data-test-outside',JSON.stringify(r));}

  await browser.close();
  server.close();
  console.log('');
  if(failed){console.log(`${failed}件のNGがあります`);process.exit(1);}
  console.log('すべてOK');
})().catch(err=>{console.error(err);server.close();process.exit(1);});
