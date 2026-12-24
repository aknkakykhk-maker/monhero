// ビートP交換所の「曲」の売り場(新曲の札)を、本物の画面で確かめる(2026-11-14 社長「ジャケットがアップで見れない・視聴ができない」)。
//
//   node tools/mode/rhythm-song-shop-check.js            確かめるだけ
//   MH_SHOT_DIR=<dir> node tools/mode/rhythm-song-shop-check.js   止め絵も撮る(縦・横・幅320)
//
// 見張ること(縦 390×844・横 844×390・幅 320×568。3曲とも所持済みの状態と、持っていない状態の両方):
//   ・札のジャケットを押すと大きく見られる(拡大の窓が開く)
//   ・札に「▶ 試し聴き」がある。押すと、その曲が鳴り(BGM は止まる)、もう一度押す・窓を離れると止まって、BGM が戻る
//   ・売り場の説明文が、言葉の途中(short ver. など)で折れない
//   ・札の中に大きな空きが無い(曲の長さ・作者・難易度の幅が札に入っている)
// ★外へはつながない。WebSocket を偽物に差し替える(tools/mode/multi-stamp-check.js と同じ)
const http = require('http');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (_) {
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無いので測れません'); process.exit(0); }
}
const SHOT = process.env.MH_SHOT_DIR || '';
if (SHOT) fs.mkdirSync(SHOT, { recursive: true });

// 有料の曲の数(RHYTHM_SONG_PRICES の行数。short ver. は全編につくので数えない)
let PAID_COUNT = (() => { const m = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-rhythm-song-owned.jsx'), 'utf8').match(/RHYTHM_SONG_PRICES = Object\.freeze\(\{([^}]*)\}\)/); return m ? m[1].split(',').filter((x) => x.trim()).length : 3; })();

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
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

const POSTURES = [[390, 844, 'tate'], [844, 390, 'yoko'], [320, 568, 'narrow']].filter(([, , l]) => !process.env.ONLY_POSTURE || process.env.ONLY_POSTURE === l);
// 文字の並びを1文字ずつ測り、英字・数字・ピリオドが続く「語」の途中で行が変わっていないかを返す(short ver. が short/ver. に割れる、など)
const WRAP_PROBE = (sel) => {
  const root = document.querySelector(sel); if (!root) return { found: false, bad: [], lines: [] };
  const bad = []; const lines = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const chars = [];
  while (walker.nextNode()) { const n = walker.currentNode; for (let i = 0; i < n.data.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (b.width === 0 && b.height === 0) continue; chars.push({ ch: n.data[i], top: Math.round(b.top), left: b.left }); } }
    let cur = ''; let curTop = chars.length ? chars[0].top : 0;
  const okBreakAfter = (c) => /[。、]/.test(c);
  chars.forEach((c, i) => { if (Math.abs(c.top - curTop) > 4) { lines.push(cur); cur = ''; curTop = c.top; const prev = chars.slice(0, i).reverse().find((x) => !/\s/.test(x.ch)); if (prev && !okBreakAfter(prev.ch)) bad.push(`「${prev.ch}」と「${c.ch}」の間で折れる(…${lines[lines.length - 1].slice(-10)} / ${c.ch}…)`); } cur += c.ch; });
  if (cur) lines.push(cur);
  return { found: true, bad, lines };
};
(async () => {
  const server = await serve();
  const PORT = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  try {
    for (const owned of (process.env.ONLY_OWNED === '0' ? [false] : [true, false])) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 });
      await context.addInitScript(FAKE_WS);
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript((own) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', 'けんさ'); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', true);
        put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
        put('mh_assistant_selected_v1', 'momosuke'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
        put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
        put('mh_rhythm_event_points_v1', 20000);
        if (own) put('mh_rhythm_owned_songs_v1', ['departure', 'rpg', 'midnight_studio']);
      }, owned);
      await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
      await page.addInitScript(require('../boot/quiet-boot-seed').quietBootSeed()); await page.addInitScript(require('../boot/quiet-boot-seed').updateNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => document.body && document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
      await page.getByText('TAP TO START').click();
      // 画面の真ん中を押して扉を抜けると、扉がもう開いている時にホームのイベントの看板を押してしまい、売り場へ行けない(2026-12-24)
      await require('../boot/pass-boot').passTitle(page, { timeout: 30000 });
      await page.waitForTimeout(3000);
      await page.evaluate(() => { window.__dismiss = setInterval(() => { const x = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /^(スキップ|受け取る|閉じる|OK|あとで読む)$/.test((e.innerText || '').trim())); if (x) x.click(); const d = document.querySelector('[role=dialog]'); if (!d) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]'); if (b) b.click(); }, 700); });
      await page.waitForFunction(() => document.querySelector('button[data-home-fac="rhythm"]') && !document.querySelector('[role=dialog]'), null, { timeout: 40000 }).catch(() => {});
      // 起動のお知らせを閉じる係は、売り場を見る前に止める(止めないと、拡大の窓の「閉じる」まで押してしまう)
      await page.waitForTimeout(1500);
      await page.evaluate(() => clearInterval(window.__dismiss));
      for (const [w, h, label] of POSTURES) {
        const tag = `${owned ? '所持済み' : '未所持'}・${label}`;
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(400);
        await page.locator('[data-home-market], [data-home-fac="market"]').first().click({ timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(1200);
        await page.getByRole('button', { name: /ビートP交換所/ }).first().click({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(800);
        await page.getByRole('tab', { name: '曲' }).first().click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(900);
        const n = await page.evaluate(() => document.querySelectorAll('[data-rhythm-song-offer]').length);
        // ★数は画面と同じ rhythmPaidSongList で数える(2026-12-03)。表 RHYTHM_SONG_PRICES に載らない曲も、イベントの無料期間が終わると
        //   RHYTHM_SONG_DEFAULT_PRICE で有料になる(花の女3人のイベントの3曲)ので、表の行数だけでは足りなかった
        PAID_COUNT = await page.evaluate(() => (typeof rhythmPaidSongList === 'function' ? rhythmPaidSongList().length : -1)).catch(() => PAID_COUNT);
        // 有料の曲(買える全編)の数だけ並ぶ。曲を足すたびに数が増える(2026-11-15 Hopes and Dreams で4つ)
        check(`${tag}: 曲の札が有料の曲の数(${PAID_COUNT}つ)並ぶ`, n === PAID_COUNT, `${n}個`);
        // 同じ段の札は、試し聴きの位置と値段(所持済み)の位置が札ごとにずれない(2026-11-15 r1115-162。作者の行が折れる・short ver. つきの有無でずれていた)
        const align = await page.evaluate(() => {
          const rows = new Map();
          for (const c of document.querySelectorAll('[data-rhythm-song-offer]')) {
            const cr = c.getBoundingClientRect(); const key = Math.round(cr.top);
            const l = c.querySelector('[data-rhythm-song-listen]').getBoundingClientRect();
            const f = c.querySelector('[data-rhythm-song-offer-foot]').getBoundingClientRect();
            const row = rows.get(key) || { listenTops: [], footBottoms: [] }; row.listenTops.push(Math.round(l.top)); row.footBottoms.push(Math.round(f.bottom)); rows.set(key, row);
          }
          return [...rows.values()].filter((r) => r.listenTops.length > 1);
        });
        check(`${tag}: 同じ段の札で、試し聴きの高さと札の下の位置がそろう`, align.length > 0 && align.every((r) => new Set(r.listenTops).size === 1 && new Set(r.footBottoms).size === 1), JSON.stringify(align));
        if (SHOT) await page.screenshot({ path: path.join(SHOT, `shop-${owned ? 'own' : 'none'}-${label}.png`) });
        const info = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-song-offer]')].map((c) => { const r = c.getBoundingClientRect(); const img = c.querySelector('img'); const ir = img && img.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), img: ir ? `${Math.round(ir.width)}x${Math.round(ir.height)}` : '-', text: c.innerText.replace(/\n/g, ' / ') }; }));
        console.log(`INFO: ${tag}: ${JSON.stringify(info)}`);
        const wrap = await page.evaluate(WRAP_PROBE, '[data-rhythm-song-shop-note]');
        console.log(`INFO: ${tag}: 説明文の行 ${JSON.stringify(wrap.lines)}`);
        check(`${tag}: 売り場の説明文が言葉の途中で折れない`, wrap.found && wrap.bad.length === 0, wrap.bad.join(' / '));
        // 札の空き: 札の中の部品のすき間(縦)が大きすぎない・札が中身の高さに近い
        // 同じ段の札は「試し聴き」の高さをそろえる(社長の決まり r1115-162)。字の少ない札は、そろえるために札の下の段(data-rhythm-song-offer-foot)の上が空く。
        // 2026-12-08 窓口の判断: そろえたことで生じた空きだけを認める。札の中身だけの高さ(natural)と実際の札の高さの差を、下の段の上の空きから引いて測り、
        // その差が「同じ段のいちばん高い札に合わせた分」を超えないこと(札そのものが中身より伸びていないこと)も見る。それ以外の空きは今までどおり 32px 以内
        const gaps = await page.evaluate(() => {
          const cards = [...document.querySelectorAll('[data-rhythm-song-offer]')].map((c) => {
            const cr = c.getBoundingClientRect(), st = getComputedStyle(c);
            const els = [...c.querySelectorAll(':scope > *')].filter((e) => e.getBoundingClientRect().height > 0);
            const kids = els.map((e) => e.getBoundingClientRect());
            const rowGap = parseFloat(st.rowGap) || 0;
            const natural = kids.reduce((a, r) => a + r.height, 0) + rowGap * Math.max(0, kids.length - 1)
              + ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((a, k) => a + (parseFloat(st[k]) || 0), 0);
            const stretch = Math.max(0, cr.height - natural);
            let max = 0;
            for (let i = 1; i < kids.length; i++) { let g = kids[i].top - kids[i - 1].bottom; if (els[i].hasAttribute('data-rhythm-song-offer-foot')) g -= stretch; max = Math.max(max, g); }
            const used = kids.length ? Math.max(...kids.map((r) => r.bottom)) : 0;
            return { top: Math.round(cr.top), max: Math.round(max), tail: Math.round(cr.bottom - used), h: Math.round(cr.height), natural: Math.round(natural) };
          });
          // 同じ段(上端がそろう札)のいちばん高い中身に合わせた分だけ伸びているか
          for (const c of cards) { const row = cards.filter((x) => Math.abs(x.top - c.top) <= 2); c.rowNatural = Math.max(...row.map((x) => x.natural)); }
          return cards.map(({ top, ...g }) => g);
        });
        check(`${tag}: 札の中に大きな空きが無い(部品どうしのすき間 32px 以内・試し聴きの高さをそろえた分は除く。前は90px以上)`,
          gaps.length === PAID_COUNT && gaps.every((g) => g.max <= 32 && g.tail <= 16 && g.h <= g.rowNatural + 2), JSON.stringify(gaps.filter((g) => !(g.max <= 32 && g.tail <= 16 && g.h <= g.rowNatural + 2))));
        // ジャケットを押すと大きく見られる
        const art = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-song-offer] [data-rhythm-song-art-zoom]'); if (!b) return { found: false }; const r = b.getBoundingClientRect(); return { found: true, w: Math.round(r.width) }; });
        // 本物の指のように押す(要素に click を撃つだけでは、上に別の物が重なっていても押せたことになる)
        await page.locator('[data-rhythm-song-offer] [data-rhythm-song-art-zoom]').first().click({ timeout: 5000 }).catch((e) => console.log('INFO: 押せない: ' + String(e.message).slice(0, 900)));
        await page.waitForTimeout(700);
        const zoom = await page.evaluate(() => { const m = [...document.querySelectorAll('[aria-label$="の拡大表示"]')][0]; const img = m && m.querySelector('img'); const r = img && img.getBoundingClientRect(); return { open: !!m, w: r ? Math.round(r.width) : 0 }; });
        check(`${tag}: ジャケットが押せて(幅 ${art.w}px)、押すと大きく見られる(拡大 ${zoom.w}px)`, art.found && art.w >= 60 && zoom.open && zoom.w >= Math.min(300, w - 110, h - 160) && zoom.w >= art.w * 1.7, JSON.stringify({ art, zoom }));
        if (SHOT && label === 'tate' && owned) await page.screenshot({ path: path.join(SHOT, 'zoom-open.png') });
        await page.evaluate(() => { const m = [...document.querySelectorAll('[aria-label$="の拡大表示"]')][0]; const x = m && [...m.querySelectorAll('button')].find((e) => /閉じる|とじる|✕/.test(e.innerText || e.getAttribute('aria-label') || '')); x && x.click(); });
        await page.waitForTimeout(400);
        // 試し聴き: 押すと鳴り(previewBGM)、もう一度押すと止まる。別のタブへ移っても止まる
        await page.evaluate(() => { window.__pv = []; if (!window.__pvWrapped) { window.__pvWrapped = true; const a = Audio_.previewBGM; Audio_.previewBGM = async (k) => { const r = await a(k); window.__pv.push(['start', k, r]); return r; }; const rt = Audio_.startRhythmTrack; Audio_.startRhythmTrack = async (k, ...x) => { const r = await rt(k, ...x); window.__pv.push(['start', k, !!r]); return r; }; const st = Audio_.stopPreview; Audio_.stopPreview = (...x) => { window.__pv.push(['stop']); return st(...x); }; } });
        // 初回は音源の読み込みがあるので、再生処理の結果とボタンの切り替わりを待つ。
        let canPlay = false;
        for (const id of ['departure', 'paranoia_revolution']) {
          const selector = `[data-rhythm-song-listen="${id}"]`;
          const button = page.locator(selector);
          const l0 = await button.innerText();
          await page.evaluate(sel => { window.__pv.length = 0; document.querySelector(sel).click(); }, selector);
          await page.waitForFunction(({ sel, key }) => {
            const start = window.__pv.find(([action, track]) => action === 'start' && track === key);
            return start && (!start[2] || /とめる/.test(document.querySelector(sel)?.innerText));
          }, { sel: selector, key: 'melo_' + id }, { timeout: 10000 });
          const l1 = await button.innerText();
          const start = await page.evaluate(() => window.__pv.find(([action]) => action === 'start'));
          const pv1 = JSON.stringify(start);
          check(`${tag}: ${id} の「▶ 試し聴き」でその曲が呼ばれる`, /試し聴き/.test(l0) && start[1] === 'melo_' + id && (!canPlay || start[2]), `${l0} → ${l1} / ${pv1}`);
          canPlay = !!start[2];
          if (/とめる/.test(l1)) {
            await button.evaluate(b => b.click());
            await page.waitForFunction(sel => /試し聴き/.test(document.querySelector(sel)?.innerText), selector, { timeout: 5000 });
            const l2 = await button.innerText();
            check(`${tag}: ${id} をもう一度押すと止まり、ボタンが「▶ 試し聴き」に戻る`, /試し聴き/.test(l2), l2);
          } else console.log(`INFO: ${tag}: この環境では音が鳴らせず、試聴は「止める」表示にならなかった(${pv1})`);
        }
        // 別のタブへ移ったら止める(売り場を離れる)
        await page.evaluate(() => { window.__pv.length = 0; });
        await page.getByRole('tab', { name: 'スタンプ' }).first().click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(600);
        const left = await page.evaluate(() => JSON.stringify(window.__pv));
        check(`${tag}: 売り場を離れると試聴を止めて元の BGM へ戻す`, /stop/.test(left), left);
        await page.getByRole('tab', { name: '曲' }).first().click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(500);
        // 戻る
        await page.keyboard.press('Escape').catch(() => {});
        await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /^(←|もどる|戻る|閉じる)/.test((e.innerText || e.getAttribute('aria-label') || '').trim())); b && b.click(); });
        await page.waitForTimeout(600);
      }
      await context.close();
    }
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) { check('最後まで通る', false, String(e && e.message || e).slice(0, 300)); }
  finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
