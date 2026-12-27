// multi-leave.js <写し> <写真の置き場> : 2人の部屋を作り、部屋の中のオプションで設定を変えて戻り、確認の窓が幕の上に出るかを4つの形で見る
const W=process.argv[2],OUT=process.argv[3];module.paths.unshift(W+'/tools/node_modules');
// モンヒロビートの「モードえらび」と「みんなで対戦の結果画面」の配置を、実際に開いて測る(2026-10-03)。
//
//   node tools/mode/rhythm-multi-layout-check.js
//
// 2026-10-03・ユーザー指示「配置関係の検査して」。ほかの配置の検査はこの2画面を測っていなかった。
// この日に実際に踏んだ崩れを見張る:
//   ・モードえらびの縦画面で、ルームコードの欄が右へはみ出して「入室」が切れた(ユーザー報告「サイズ感悪い」)
//   ・ももすけの立ち絵の枠に、絵のかけらが見えた(体の真ん中に合わせて切り出す枠 RHYTHM_MODE_ASSISTANT_FRAMES)
//   ・結果画面で、実機の横画面(切り欠き・ホームバーで狭い)だと定型文が2段になり、カードが押しつぶされて
//     アイコンと難易度が切れた(ユーザー報告「結果画面のアイコンとか難易度が切れてる」)
//   ・MVPの札がアイコンの後ろに隠れた(ユーザー報告「MVPが裏に回ってる」)
//
// ★外へはつながない。WebSocket を偽物に差し替え、同じブラウザの2つのページのあいだを BroadcastChannel で中継する
//   (Supabase Realtime の Broadcast を、部屋の仕組みが使うぶんだけ真似る。tools/mode/rhythm-multi-check.js と同じ考え方)。
const http = require('http');
// モード選びの助手の一言でいちばん長い台詞(data/assistants.js の rhythmModeSelect。2026-12-21 時点の57本のうち59文字)。吹き出しの重なりはこの長さで測る
const LONGEST_MODE_LINE = 'マルチにマスモンを呼べるようになったよ！ ひとりでもすぐライブできちゃう✨ 一緒に遊ぶほどビートLvが上がるんだって！';
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve((W+'/tools/mode'), '..', '..');
let playwright;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (_) {
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無いので測れません'); process.exit(0); }
}

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// 席の札の下の字(選曲では曲名・難易度選びでは難易度)が、見えている形で自分の札の外へ出た量と、「…」で切れているか(ページの中で動かす)。
//   「…」で切る欄(overflow が hidden)は、切った後の幅で見る
const SEAT_SUBS = () => [...document.querySelectorAll('[data-rhythm-multi-member]')].map((li) => {
  const el = li.querySelector('[data-rhythm-multi-member-sub]'); if (!el) return null;
  const range = document.createRange(); range.selectNodeContents(el);
  const b = range.getBoundingClientRect(), v = el.getBoundingClientRect(), c = li.getBoundingClientRect(), clip = getComputedStyle(el).overflowX !== 'visible';
  const q = clip ? { l: Math.max(b.left, v.left), r: Math.min(b.right, v.right), t: Math.max(b.top, v.top), b: Math.min(b.bottom, v.bottom) } : { l: b.left, r: b.right, t: b.top, b: b.bottom };
  return { text: el.textContent, over: Math.round(Math.max(c.left - q.l, q.r - c.right, c.top - q.t, q.b - c.bottom, 0) * 10) / 10, cut: clip && el.scrollWidth > el.clientWidth + 1 };
}).filter(Boolean);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});

// プレイヤーごとに保存場所(ブラウザの入れ物)を分ける(2026-12-22)。本当のプレイヤーは別々の端末なので。
// 前は4人が1つの保存場所を使い、1人が書くと「ほかの画面でゲームが進んでいます」の窓がほかの人に出て、ボタンを押せなかった。
// 入れ物をまたぐと BroadcastChannel は届かないので、同じ名前の口を検査の側で中継する(送った本人には返さない・本物と同じ)
const RELAY_CHANNEL = () => {
  const open = new Set();
  window.__relayDeliver = (name, text) => { for (const ch of [...open]) if (ch.name === name && ch.onmessage) ch.onmessage({ data: JSON.parse(text) }); };
  window.BroadcastChannel = class {
    constructor(name) { this.name = name; this.onmessage = null; open.add(this); }
    postMessage(data) { window.__relaySend(this.name, JSON.stringify(data === undefined ? null : data)); }
    close() { open.delete(this); }
  };
};
// ページの中の偽の WebSocket。部屋(topic)ごとに BroadcastChannel(上の中継)でほかのプレイヤーのページへ届ける。
// Realtime は自分が送ったものも返ってくる(self:true)ので、自分にも返す
const FAKE_WS = () => {
  class FakeWS {
    constructor() { this.readyState = 0; this.topic = null; this.ch = null; setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); }, 0); }
    deliver(obj) { const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); }
    send(data) {
      const m = JSON.parse(data);
      if (m.event === 'phx_join') {
        this.topic = m.topic;
        this.ch = new BroadcastChannel(`fake-ws:${m.topic}`);
        this.ch.onmessage = (e) => this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: e.data } });
        this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } });
        return;
      }
      if (m.event !== 'broadcast') return;
      const payload = m.payload && m.payload.payload;
      if (this.ch) this.ch.postMessage(payload);
      this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload } });
    }
    close() { this.readyState = 3; if (this.ch) this.ch.close(); if (this.onclose) this.onclose({}); }
  }
  window.WebSocket = FakeWS;
};

// 画面の中で、ボタンや入力欄が画面の外へはみ出していないか
const overflowing = (page, rootSel) => page.evaluate((sel) => {
  const root = document.querySelector(sel);
  if (!root) return ['(画面が見つからない)'];
  return [...root.querySelectorAll('button,input')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1 || r.bottom > window.innerHeight + 1);
  }).map((el) => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 12));
}, rootSel);

(async () => {
  const server = await serve();
  const PORT = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const players = new Set();
  const errors = [];
  const open = async (name, withMasu = false) => {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await context.exposeFunction('__relaySend', (ch, text) => { for (const p of players) if (p !== page && !p.isClosed()) p.evaluate(([c, t]) => window.__relayDeliver && window.__relayDeliver(c, t), [ch, text]).catch(() => {}); });
    await context.addInitScript(RELAY_CHANNEL); await context.addInitScript(FAKE_WS);
    const page = await context.newPage(); players.add(page); page.on('close', () => { players.delete(page); context.close().catch(() => {}); });
    page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    await page.addInitScript(([nm, masu]) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', nm); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', true);
      put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
      put('mh_assistant_selected_v1', 'momosuke'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
      if (masu) put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'もちまる', bondXp: 5000, createdAt: 1 }]);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
    }, [name, withMasu]);
    // 起動直後に流れるお話(きゅうこの加入など)は見たことにする(2026-10-23 きゅうこの公開で、お話が画面を覆って止まった)
    await page.addInitScript(require(W+'/tools/boot/quiet-boot-seed').eventStorySeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.body && document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
    await page.getByText('TAP TO START').click();
    await page.waitForTimeout(2500);
    await page.mouse.click(422, 195);
    await page.waitForTimeout(3000);
    // お知らせ・ギフトなどの吹き出しは閉じ続ける
    await page.evaluate(() => { setInterval(() => { const d = document.querySelector('[role=dialog]'); if (!d) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:始|はじ)める|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 250); });
    await page.waitForFunction(() => document.querySelector('button[data-home-fac="rhythm"]') && !document.querySelector('[role=dialog]'), null, { timeout: 40000 });
    await page.locator('button[data-home-fac="rhythm"]').click();
    await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
    await page.waitForTimeout(800);
    return page;
  };
  try {
      const C = await open('う', true);
      const D = await open('え');
      await C.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
      await D.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
      await C.locator('[data-rhythm-mode-private-open]').click();
      await C.locator('[data-rhythm-multi-create]').click();
      await C.waitForSelector('[data-rhythm-multi-room-code]', { timeout: 15000 });
      const code2 = (await C.locator('[data-rhythm-multi-room-code]').innerText()).trim();
      await D.locator('[data-rhythm-mode-private-open]').click();
      await D.locator('[data-rhythm-multi-code-input]').fill(code2);
      await D.locator('[data-rhythm-multi-join]').click();
      await C.waitForFunction(() => typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.view() && RHYTHM_MULTI.view().members.length === 2, null, { timeout: 20000 });
      // 選曲の段で測る物が多いので、混んだ機械でも時間切れで次へ進まないよう、いちばん長い制限時間にしておく(はじめは30秒)
      await C.evaluate(() => RHYTHM_MULTI.setSelectSeconds(90));
      await C.locator('[data-rhythm-multi-confirm]').click();
      await C.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'select', null, { timeout: 15000 });

      for (const [w,h,rot,label] of [[390,844,false,'tate'],[844,390,false,'yoko'],[390,844,true,'rot'],[568,320,false,'low']]) {
        await C.setViewportSize({width:w,height:h}); await C.evaluate((on)=>RHYTHM_VIEW_ROTATION.set(on?90:0),rot); await C.waitForTimeout(900);
        await C.evaluate(()=>document.querySelector('[data-rhythm-multi-options-open]')?.click()); await C.waitForTimeout(900);
        // 石を開いて、中の切り替えを1つ押す
        const pm=C.locator('[data-rhythm-multi-options-layer] [data-rbto-plus]:enabled'); let sw='＋が無い'; if(await pm.count()){await pm.first().click({timeout:4000}).catch(e=>{sw=String(e).slice(0,80);});sw=await C.evaluate(()=>document.querySelector('[data-rhythm-options-save]')?.getAttribute('data-dirty')==='true'?'＋を押した(未保存)':'未保存にならない');}
        await C.waitForTimeout(400);
        const press=()=>C.evaluate(()=>{const l=document.querySelector('[data-rhythm-multi-options-layer]');const b=l&&[...l.querySelectorAll('button')].filter(x=>x.offsetParent&&/戻る/.test(x.getAttribute('aria-label')||x.innerText||''))[0];if(!b)return '無い';b.click();return b.getAttribute('aria-label')||b.innerText;});
        const back=[await press()]; await C.waitForTimeout(700);
        let d=await C.evaluate(()=>!!document.querySelector('[data-rhythm-options-leave]')); if(!d){back.push(await press());await C.waitForTimeout(700);}
        const r=await C.evaluate(()=>{const d=document.querySelector('[data-rhythm-options-leave]');if(!d)return {窓:'出ない',幕:!!document.querySelector('[data-rhythm-multi-options-layer]')};const o={窓:'ある',z:getComputedStyle(d).zIndex,親:d.closest('[data-rhythm-multi-options-layer]')?'幕の中':'根'};for(const k of ['save','discard','cancel']){const b=d.querySelector(`[data-rhythm-options-leave-${k}]`),q=b.getBoundingClientRect(),t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);o[k]=t&&(t===b||b.contains(t))?'押せる':'隠れて押せない(上: '+(t&&t.closest('[data-rhythm-multi-options-layer]')?'オプションの幕':(t&&t.tagName))+')';}return o;});
        console.log(label,'| 変えた:',sw,'| 戻る:',back.join('→'),'|',JSON.stringify(r));
        await C.screenshot({path:`${OUT}/multi-leave-${label}.png`});
        await C.evaluate(()=>{const b=document.querySelector('[data-rhythm-options-leave-discard]');if(b)b.click();}); await C.waitForTimeout(600);
      }
      console.log('エラー',errors.slice(0,3));
  } catch(e){console.log('失敗',String(e).slice(0,400));} finally { await browser.close(); server.close(); process.exit(0); }
})();
