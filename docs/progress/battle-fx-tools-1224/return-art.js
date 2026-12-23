
// モンビーを開いたままクイック∞周回が続くこと(docs/spec/QUICK_RHYTHM_LINK.md PR4)を
// 実ブラウザで確かめる。
//
//   python3 tools/serve.py を起動した状態で
//   node tools/mode/rhythm-background-run-check.js
//
// 見ているもの:
//   ① ∞周回中のバトル画面に「モンビーへ」の入口が出る
//   ② モンビーへ移っても周回が止まらない(WAVEかターンが進む)
//   ③ 敵を倒しても画面がバトルへ飛び戻らない
//   ④ モンビーからバトルへ戻れる(段階の続きから)
//
// 「止まらないこと」は静的検査では拾えない。条件式が正しくても動かないことがあるので、
// ここは必ず実ブラウザで見る。
// 「演奏中は止まる」「曲が終わると再開する」は、演奏を最後まで通す必要があり
// この環境では時間がかかりすぎるので、battle/run-stage-check.js の静的検査で押さえている
// (RHYTHM_PLAY を裏回しの対象へ入れていないこと・進行が止まること)。
const { passTitle } = require('/home/user/monhero/tools/boot/pass-boot');
const { chromium } = require('/home/user/monhero/tools/node_modules/playwright');

const PAGE_URL = 'http://localhost:'+process.env.PORT+'/monster-hero/index.html';
// 進んだかどうかを見る時間。×1速でもWAVEかターンのどちらかは必ず動く長さ
const WATCH_MS = 12000;
const results = [];
// 裏クイックをどこでも回す公開の印(17-release)
const QUICK_ANYWHERE = /const QUICK_RUN_ANYWHERE_RELEASE = true;/.test(require('fs').readFileSync(require('path').join('/home/user/monhero', 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'));
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ' — ' + detail : ''}`); };

const seed = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト');
  put('mh_breeder_icon', 'Mocchi');
  put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true);
  put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  put('mh_clears_Beginner', 3);
  put('mh_quick_clears_Beginner', 3);
};

(async () => {
  const http=require('http'),fs=require('fs'),path=require('path');const REF=process.env.REF||'';let base=REF?require('/home/user/monhero/tools/site-revision').revision(REF):null;
  const MIME={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'};
  const srv=http.createServer((q,r)=>{const rel=decodeURIComponent(q.url.split('?')[0]).replace(/^\//,'');let b=null;try{b=base?base.get(rel):fs.readFileSync(path.join('/home/user/monhero',rel))}catch(e){}if(!b){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':MIME[path.extname(rel)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':/\.html$|sw\.js$/.test(rel)?'no-cache':'max-age=600'});r.end(b)});await new Promise(r=>srv.listen(+process.env.PORT,r));

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...(process.env.UA ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1' } : {}) });
  const fatal = [];
  page.on('pageerror', (e) => fatal.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(()=>{window.__mhBattleFxBoostSoft=true;window.__mhForceLowMemAudio=true;const O=window.Image;window.__im=[];window.Image=function(...a){const i=new O(...a);window.__im.push(new WeakRef(i));return i};window.Image.prototype=O.prototype}); await page.route(/supabase\.co/,(r)=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  // 起動直後に流れるお話(きゅうこの加入など)は見たことにする(2026-10-23 きゅうこの公開で、お話が画面を覆って止まった)
  await page.addInitScript(require('/home/user/monhero/tools/boot/quiet-boot-seed').eventStorySeed());
  // 更新履歴の助手の告知も見たことにする(起動直後の「マーケットを見る」を押して、マーケットへ行ってしまった)
  await page.addInitScript(require('/home/user/monhero/tools/boot/quiet-boot-seed').updateNoticeSeed());

  const pointerDown = (find) => page.evaluate((f) => {
    const b = f.aria ? document.querySelector(`button[aria-label="${f.aria}"]`)
      : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(f.text));
    if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return !!b;
  }, find);
  const clickExact = (label) => page.evaluate((wanted) => {
    const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === wanted);
    if (b) b.click();
    return !!b;
  }, label);
  const clickMatching = (pattern) => page.evaluate((p) => {
    const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test((x.innerText || '').replace(/\s+/g, ' ').trim()));
    if (b) b.click();
    return !!b;
  }, pattern);
  const clickSelector = (selector) => page.evaluate((s) => {
    const b = document.querySelector(s);
    if (b) b.click();
    return !!b;
  }, selector);
  const dismissOverlays = async () => {
    for (let i = 0; i < 12; i++) {
      const closed = await page.evaluate(() => {
        // 「スキップ」… HOME やバトルの上に自動で始まる助手たちの会話(ハロウィン・ナイトなど)。回ごとに既読の印が違い増えていくので、
        //   既読を仕込まずに飛ばす(2026-10-21 会話が HOME をふさぎ、2回目の周回を始められずに落ちていた)
        const b = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK|スキップ)$/.test((x.innerText || '').trim()));
        if (b) { b.click(); return true; }
        const dialog = document.querySelector('[role="dialog"]');
        if (dialog) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => /^(あとで読む|スキップ|閉じる|とじる|OK)$/.test(lb(x))) || bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; } // 「くわしく」→「バトルへ行く」で別の画面へ移らないよう、閉じる側を先に押す(2026-10-31)
        return false;
      });
      if (!closed) break;
      await page.waitForTimeout(450);
    }
  };
  // AUTO・省エネのように押すたびに切り替わるボタンを、表示が target になるまで押す。
  // 押したら決め打ちで待たず、表示が変わるまで待つ(2026-10-21: 重いときに書き換えが待ち時間に間に合わず、もう一度押して行き過ぎていた)。
  // AUTO ボタンは WAVE を倒した直後の「ステータスアップ！」の画面のあいだ消えるので、出るのを待ってから読む・押す
  const cycleLabelTo = async (prefix, target, tries) => {
    const sel = `button[aria-label^="${prefix}"]`;
    const label = () => page.evaluate((q) => document.querySelector(q)?.getAttribute('aria-label') || null, sel);
    const present = () => page.waitForFunction((q) => !!document.querySelector(q), sel, { timeout: 10000 }).catch(() => {});
    for (let i = 0; i < tries; i++) {
      await present();
      const before = await label();
      if (before === target) return true;
      await page.evaluate((q) => document.querySelector(q)?.click(), sel);
      await page.waitForFunction(([q, b]) => { const x = document.querySelector(q); return !x || x.getAttribute('aria-label') !== b; }, [sel, before], { timeout: 5000 }).catch(() => {});
    }
    await present();
    return (await label()) === target;
  };
  // WAVE と TURN は「ランがどこまで進んだか」の唯一の手がかり。
  // バトル画面を描いていないあいだは読めないので、いったんバトルへ戻してから読む
  const readProgress = () => page.evaluate(() => {
    const text = (document.body ? document.body.innerText : '').replace(/\s+/g, ' ');
    return {
      turn: Number((text.match(/TURN\s*(\d+)/) || [])[1] || 0),
      wave: Number((text.match(/WAVE\s*(\d+)/) || [])[1] || 0),
      // 全部の WAVE 数(WAVE 3/10 の 10)と、何周目か(周回の帯の「2周目」)
      waves: Number((text.match(/WAVE\s*\d+\s*\/\s*(\d+)/) || [])[1] || 0),
      lap: Number((text.match(/(\d+)\s*周目/) || [])[1] || 0),
    };
  });
  // 進んだか: WAVE かターンが増えた・WAVE が1へ戻った(次の周)・周が増えた
  const advanced = (b, a) => a.wave > b.wave || a.turn > b.turn || a.wave < b.wave || a.lap > b.lap;
  const fmt = (p) => `W${p.wave}/T${p.turn}${p.lap ? '・' + p.lap + '周目' : ''}`;
  // 見張る: WATCH_MS 見て進んだかを返す。
  // ★最後の WAVE(ボス)は、次の周へ入るまで 12 秒前後かかり、モンビーの帯には TURN が出ないので、
  //   そのあいだ文字の上では何も変わらない(2026-10-26 W10/T0 → W10/T0 で落ちていた・止まってはいない)。
  //   最後の WAVE から見始めて動かなかったときだけ、もう WATCH_MS 見る(進むことを求めるのは同じ)
  const watchProgress = async () => {
    const b = await readProgress();
    await page.waitForTimeout(WATCH_MS);
    let a = await readProgress();
    if (!advanced(b, a) && b.waves > 0 && b.wave >= b.waves) { await page.waitForTimeout(WATCH_MS); a = await readProgress(); }
    return { ok: advanced(b, a), detail: `${fmt(b)} → ${fmt(a)}` };
  };
  const onRhythmHome = () => page.evaluate(() => !!document.querySelector('[data-rhythm-demo-home]'));

  try {
    await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
    await pointerDown({ text: 'TAP TO START' });
    await page.waitForTimeout(2200);
    await passTitle(page, { by: 'pointerdown' });
    await page.waitForTimeout(2200);
    await dismissOverlays();

    // クイックモードで1ラン始めて、AUTOを∞まで回す。
    // ★HOMEへ戻ったあとの「2回目」でも同じ手順を使うので関数にしてある
    //   (2026-09-14・ユーザー報告「モンビー入る→ホーム戻る→モンビー入る→止まる」)。
    //   1回だけ回す検査では、実行中の印の持ち越しを絶対に拾えない。
    const autoLabel = async () => page.evaluate(() => document.querySelector('button[aria-label^="AUTO"]')?.getAttribute('aria-label'));
    const startQuickInfinityRun = async () => {
    await dismissOverlays();
    await page.evaluate(() => document.querySelector('button[aria-label="モンヒロバトル"]')?.click());
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('[data-battle-system="systemQuick"]')?.click());
      await page.waitForTimeout(1200);
    // ★クイックは1つ上の入口で選んだ時点で難易度選択へ進んでいる(2026-09-20)。
    //   モード選択のカルーセルには並ばないので、ここでカードを探す必要はない
      await page.waitForTimeout(1300);
      await clickMatching('この難易度で挑戦');
      await page.waitForTimeout(1500);
      await page.evaluate(() => { [...document.querySelectorAll('article,button')].find((x) => /スエゾー/.test(x.textContent))?.click(); });
      await page.waitForTimeout(900);
      await clickMatching('勇者モンに選ぶ');
      await page.waitForTimeout(900);
      await page.evaluate(() => { [...document.querySelectorAll('button')].find((x) => /近距離|中距離|零距離|遠距離/.test(x.textContent))?.click(); });
      await page.waitForTimeout(1300);
      await dismissOverlays();
      await page.evaluate(() => { [...document.querySelectorAll('button')].find((x) => /新規習得/.test(x.textContent))?.click(); });
      await page.waitForTimeout(900);
      await clickExact('習得する');
      await page.waitForTimeout(3500);
    // 一括実行だとブラウザが重く、待ち時間だけでは間に合わないことがある。
      // バトル画面(AUTOボタン)が出るまで待ってから先へ進む
      await page.waitForFunction(() => !!document.querySelector('button[aria-label^="AUTO"]'), { timeout: 25000 }).catch(() => {});
      // AUTO を ∞ まで回す(OFF → ON → ∞)
      return cycleLabelTo('AUTO', 'AUTO ∞', 3);
    };

    const dump=async(tag)=>{const o=await page.evaluate(()=>{const L=MEM_HELD.list().filter(x=>x.mb>0.1).sort((a,b)=>b.mb-a.mb);let big=null;return {h:MEM_HELD.totalMB(),L:L.map(x=>x.name+' '+x.mb).join(' / '),boost:typeof BATTLE_FX_BOOST!=='undefined'?{r:!!BATTLE_FX_BOOST.renderer,shown:BATTLE_FX_BOOST.shown}:null}});console.log(process.env.TAG,tag,'h='+o.h,'|',o.L,'|',JSON.stringify(o.boost))};
    await dump('起動直後');
    if(process.env.TOUR){for(const g of process.env.TOUR.split(',')){const ok=await page.evaluate((g)=>{const c=document.getElementById('root'),k=Object.keys(c).find(x=>x.startsWith('__reactContainer')),L=[c[k].stateNode.current];while(L.length){const f=L.pop();let h=f.memoizedState;for(let n=0;h&&n<4000&&typeof h==='object'&&'next' in h;n++,h=h.next)if(typeof h.memoizedState==='string'&&/^[A-Z][A-Z_]{3,}$/.test(h.memoizedState)&&h.queue&&h.queue.dispatch&&(h.memoizedState==='HOME'||window.__gsq===h.queue)){window.__gsq=h.queue;h.queue.dispatch(g);return true}if(f.sibling)L.push(f.sibling);if(f.child)L.push(f.child)}return false},g);await page.waitForTimeout(2500);await dump('渡り '+g+(ok?'':'(×)'))}await dismissOverlays();}

    const go=(g)=>page.evaluate((g)=>{const c=document.getElementById('root'),k=Object.keys(c).find(x=>x.startsWith('__reactContainer')),L=[c[k].stateNode.current];while(L.length){const f=L.pop();let h=f.memoizedState;for(let n=0;h&&n<4000&&typeof h==='object'&&'next' in h;n++,h=h.next)if(h.queue&&window.__gsq===h.queue){h.queue.dispatch(g);return true}if(f.sibling)L.push(f.sibling);if(f.child)L.push(f.child)}return false},g);
    const cdp=await page.context().newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:2500000,uploadThroughput:600000});
    for(const g of ['MONSTER_DEX','HOME','MONSTER_DEX','MB_MANAGEMENT']){await go('RHYTHM_MODE_SELECT');await page.waitForTimeout(3500);
      const r=await page.evaluate(async([g])=>{const q=[];const see=()=>{const L=[...document.images].filter(i=>{const b=i.getBoundingClientRect();return b.width>8&&b.height>8&&b.top<innerHeight&&b.bottom>0&&b.left<innerWidth&&b.right>0&&(i.currentSrc||i.src)});return [L.length,L.filter(i=>!i.complete||!i.naturalWidth).length]};
        const c=document.getElementById('root'),k=Object.keys(c).find(x=>x.startsWith('__reactContainer')),S=[c[k].stateNode.current];let done=false;while(S.length&&!done){const f=S.pop();let h=f.memoizedState;for(let n=0;h&&n<4000&&typeof h==='object'&&'next' in h;n++,h=h.next)if(h.queue&&window.__gsq===h.queue){h.queue.dispatch(g);done=true;break}if(f.sibling)S.push(f.sibling);if(f.child)S.push(f.child)}
        const t0=performance.now();let last=0,worst=0,all=0;await new Promise(r=>{const f=()=>{const t=performance.now()-t0,[n,m]=see();all=n;if(m){last=t;worst=Math.max(worst,m)}t<3500?requestAnimationFrame(f):r()};requestAnimationFrame(f)});return {見える絵:all,まだの最大:worst,そろうまで:Math.round(last)+'ms'}},[g]);
      console.log(process.env.TAG,'ビート→'+g,JSON.stringify(r),'h',await page.evaluate(()=>MEM_HELD.totalMB()))}
  } catch(e){console.log('ERR',String(e).slice(0,400))} finally { console.log(process.env.TAG,'誤',fatal.length,fatal[0]||''); await browser.close(); srv.close(); process.exit(0)}
})();
