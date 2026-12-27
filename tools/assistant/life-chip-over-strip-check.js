// 助手ライフで裏クイックを回している間、仲良し度の知らせ(44-growth-fx.jsx)が、周回の帯の「詳細」「止める」・時計・戻るに重ならないか。
//   node tools/assistant/life-chip-over-strip-check.js [--sizes tate,small,yoko,semi,rot,rot-small] [--shots <置き場>]
// 前は、どこにも空きが無い画面で「かかる物がいちばん軽い所」を選び、それが「止める」の上になる回があった(#11146 の CI・時々)。
// くじで変わる物(だれがどこにいるか・知らせの枚数)を、ここでは全部ならべて、知らせが出てから消えるまでのずっと見る。
const http = require('http'), path = require('path'), fs = require('fs');
const { eachPage } = require('../browser/each-page'); // 大きさごとの回を同時に進める(待ちが重なるだけ)
const root = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const SHOTS = opt('--shots', '');
const SIZES = { tate: [390, 844, 0], small: [320, 568, 0], yoko: [844, 390, 0], semi: [667, 375, 0], rot: [390, 844, 90], 'rot-small': [320, 568, 90] };
const RUN = opt('--sizes', Object.keys(SIZES).join(',')).split(',').filter(k => SIZES[k]);
let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed += 1; };
const PAIR = { ids: ['mua', 'kiki'], doing: 'snack', place: 'cafe' }, TRIO = { ids: ['dra', 'sorashido', 'erubin'], doing: 'cards', place: 'cardroom' };
const STATES = [
  ['2人', 15, { groups: [PAIR, TRIO], solo: { atsu: { doing: 'idle', place: 'home' } } }],
  ['3人', 15, { groups: [TRIO], solo: { mua: { doing: 'idle', place: 'home' } } }],
  ['見終わった2人', 17, { groups: [PAIR], solo: {}, watched: ['mua+kiki'] }],
  ['部屋の1人', 15, { groups: [], solo: { atsu: { doing: 'idle', place: 'home' } } }],
  ['外の1人', 15, { groups: [], solo: { kyuko: { doing: 'read', place: 'library' } } }],
  ['だれもいない', 15, { groups: [], solo: {} }],
  ['夜の1人', 23, { groups: [], solo: Object.fromEntries(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'].map(i => [i, { doing: 'sleep', place: 'home' }])) }],
];
const ONE = new Set(['2人', 'だれもいない', '夜の1人']); // 1枚だけの知らせ(右の空きが狭い所に入りやすい)も見る様子
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); return; }
  const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed, expeditionOffSeed } = require('../boot/quiet-boot-seed');
  const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk } = require('./life-browser-shared');
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const at = (h) => { const d = new Date(Date.now() + 9 * 3600000); d.setUTCHours(h, 0, 0, 0); return new Date(d.getTime() - 9 * 3600000); };
  try {
    await eachPage(RUN, async (size) => {
      const [width, height, rot] = SIZES[size];
      const ctx = await browser.newContext({ viewport: { width, height } }); const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', e => errs.push(String(e.message || e).slice(0, 160)));
      await page.addInitScript(() => { window.__mhSupabaseStubbed = ['assistant_life_friend']; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); });
      for (const s of [quietBootSeed(), updateNoticeSeed(), oneTimeNoticeSeed(), expeditionOffSeed()]) await page.addInitScript(s);
      await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: 40 });
      await page.addInitScript(() => { if (sessionStorage.getItem('__chipSeed')) return; sessionStorage.setItem('__chipSeed', '1'); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_clears_Beginner', 3); put('mh_quick_clears_Beginner', 3); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
        put('mh_auto_settings_v1', { strategy: 'random', allies: [0, 1, 2].map(() => ({ rosterEntry: null, slot: null })), breakthroughReserve: { gold: 0, psyche: 0 }, quickRun: { heroRosterEntry: 'Suezo', distance: 2, difficulty: 'Beginner', autoStart: true } }); });
      await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await toHome(page); await waitFaces(page); await finishTalk(page);
      await page.evaluate(() => assistantLifeOpenScreen());
      await page.locator('[data-life-quick-run="live"] [data-life-quick-run-stop]').waitFor({ timeout: 30000 });
      if (rot) await page.evaluate((a) => RHYTHM_VIEW_ROTATION.set(a), rot);
      await page.waitForTimeout(1500);
      const now = await page.locator('[data-lfn="now"]').count() === 1;
      const ng = []; let frames = 0; const spots = new Set();
      for (const [name, hour, life] of STATES) for (const n of ONE.has(name) ? [3, 1] : [3]) {
        await page.evaluate(([h, m]) => { document.documentElement.setAttribute('data-mh-tod', h < 16 ? 'day' : h < 18 ? 'evening' : 'night'); const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: m.groups, solo: m.solo, watched: m.watched || [] } }); }, [hour, life]);
        await page.waitForTimeout(250);
        const r = await page.evaluate((count) => new Promise((done) => {
          const turned = RHYTHM_VIEW_ROTATION.active(), R = (e) => (turned ? RHYTHM_VIEW_ROTATION.rectOf(e) : e.getBoundingClientRect());
          for (const [id, a, b] of [['mua', 100, 160], ['dra', 20, 30], ['atsu', 20, 30]].slice(0, count)) growthFxAssistantBond(id, a, b);
          const out = {}; let last = new Set(); const spots = new Set(), t0 = performance.now(); let frames = 0, shown = false;
          const look = () => {
            const chips = [...document.querySelectorAll('.mh-gfx-chip')].filter(c => c.getClientRects().length && Number(getComputedStyle(c).opacity) > 0.05);
            if (chips.length) { shown = true; frames += 1; const box = document.querySelector('[data-growth-fx-chips]'); if (box) spots.add(box.dataset.growthFxChipsTop || ''); const now = new Set();
              for (const c of chips) { const r = R(c); for (const o of document.querySelectorAll('[data-life-quick-run] button,[data-assistant-life-clock-box],[data-assistant-life-close],[data-alu-back],[data-alu-clock]')) { if (!o.getClientRects().length) continue; const q = R(o);
                if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) { const k = `${(o.textContent || '時計').trim().slice(0, 8)}@${box ? box.dataset.growthFxChipsTop : ''}`; now.add(k); if (last.has(k)) out[k] = (out[k] || 0) + 1; } } } last = now; } else last = new Set();
            const t = performance.now() - t0; if ((shown && !document.querySelector('.mh-gfx-chip')) || t > 9000) done({ out, spots: [...spots], frames, shown }); else next();
          };
          // 描く直前に置き直す仕組みがあるので、描いた直後の位置を見る。混んだ台では、画面が変わってから次に描くまでの間に測る事がある(まだ描かれていない)ので、2回続けて乗っていた時だけ数える
          const next = () => requestAnimationFrame(() => setTimeout(look, 0)); next();
        }), n);
        frames += r.frames; r.spots.forEach(s => spots.add(s)); const hit = Object.entries(r.out);
        if (!r.shown) ng.push(`${name}・${n}枚: 知らせが出ない`);
        if (hit.length) { ng.push(`${name}・${n}枚: ${hit.map(([k, v]) => `${k}×${v}`).join(' ')}`); }
      }
      check(`${size}: 知らせが出てから消えるまで、帯のボタン・時計・戻るに重ならない(新しい家 ${now ? 'あり' : 'なし'}・${frames}フレーム)`, !ng.length, `${ng.join(' / ')} 置き場所 ${[...spots].join(',')}`);
      check(`${size}: ページのエラーなし`, !errs.length, errs.join(' / '));
      if (SHOTS) { await page.evaluate(() => { growthFxAssistantBond('mua', 100, 160); growthFxAssistantBond('dra', 20, 30); growthFxAssistantBond('atsu', 20, 30); }); await page.waitForTimeout(1200); await page.screenshot({ path: path.join(SHOTS, `${size}.png`) }); }
      await ctx.close();
    });
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG ${failed}件` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('NG:', e && e.message); process.exit(1); });
