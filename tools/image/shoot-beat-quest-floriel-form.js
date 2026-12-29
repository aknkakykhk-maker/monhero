#!/usr/bin/env node
// ビートクエストの戦いでフロリエルが「待機中は変身前・攻撃のときだけ変身後」になっているかを撮る(2026-12-20 社長・本編は #10355)。
//   node tools/image/shoot-beat-quest-floriel-form.js --out <フォルダ> [--sizes 390x844,844x390,320x568]
// 【出す物】 <染め>-idle-<大きさ>.jpg … 戦いの画面(待機中の並び・変身前)
//            <染め>-attack-<大きさ>.jpg … 技の演出(攻撃中・変身後)
//   染め: dyed … 本編から連れてきた子(from)。変身後 = 森のいちご・変身前 = 月夜(本編の保存 mh_masu_mons の colorsBefore を読む)
//         plain … 染めていない子
// 保存データは撮るブラウザの中だけ。Supabase へは送らない。戦いの計算は通さず、記録の1行だけ作る
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9433));
const SIZES = String(argOf('--sizes', '390x844,844x390,320x568')).split(',').map((s) => s.split('x').map(Number));
fs.mkdirSync(OUT, { recursive: true });
const AFTER = ['custom:24:50:46@95', 'custom:169:34:97@70', 'custom:176:65:46@83', 'custom:160:23:96@73', 'custom:348:81:92@91', 'custom:37:22:100@87', 'custom:345:84:56@94'];
const BEFORE = ['sky_light@60', 'purple@75', 'blue_light@80', 'blue@85', 'purple_light@85'];
const FROM = 'm_shot_floriel_1';

const INIT = ([from, before]) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2, 3] });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Kyubi', joined: ['Tiger', 'Suezo'] }));
  // 本編の育てた子(変身前の色だけ読む)
  put('mh_masu_mons', [{ id: from, baseId: 'Floriel', name: 'ハナ', createdAt: 1, colors: [], colorsBefore: before }]);
};

(async () => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? '/monster-hero/index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], report = [];
  const jpg = (f) => { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-q:v', '4', f.replace(/\.png$/, '.jpg')]); fs.unlinkSync(f); };
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${tag} ${String(e && e.message || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT, [FROM, BEFORE]);
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForFunction(() => typeof BeatQuestScene === 'function' || !!document.querySelector('[data-rhythm-mode-hub]'), null, { timeout: 30000 });
    if (!(await page.evaluate(() => typeof BeatQuestScene === 'function'))) {
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
      await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
      await page.waitForFunction(() => typeof BeatQuestScene === 'function', null, { timeout: 60000 });
    }
    for (const who of ['dyed', 'plain']) {
      const mk = (kind) => page.evaluate(([kind, who, from, after]) => {
        const old = document.getElementById('bq-form-shot'); if (old) { old._root.unmount(); old.remove(); }
        const fl = who === 'dyed' ? { sp: 'Floriel', from, name: 'ハナ', colors: after, exp: 400 } : { sp: 'Floriel', name: 'ユキ', exp: 400 };
        const party = { members: [fl, { sp: 'Tiger', exp: 400 }, { sp: 'Kyubi', exp: 400 }] };
        const b = beatQuestRunStart({ party, boss: BEAT_QUEST_TURN_BOSSES[0], tier: 2, seed: 7 });
        b.run.story = 3;
        const t = beatQuestTechsOf('Floriel')[0];
        if (kind === 'attack') b.log = [...b.log, { k: 'ally', i: 0, tech: t.name, id: t.id, habit: 'sure', rate: 96, v: 1220 }];
        const host = document.createElement('div'); host.id = 'bq-form-shot'; host.style.cssText = 'position:fixed;inset:0;z-index:99999;color:#fff;background:#111';
        document.body.appendChild(host);
        const root = ReactDOM.createRoot(host); host._root = root;
        const el = kind === 'attack' ? React.createElement(BeatQuestScene, { b, onDone: () => {} })
          : React.createElement('div', { className: 'mhbq', style: { position: 'absolute', inset: 0 } }, React.createElement(BeatQuestBattleView, { b, pred: null, live: false, showLog: false }));
        root.render(React.createElement(React.Fragment, null, React.createElement('style', null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + (typeof BEAT_QUEST_VIEW_CSS === 'string' ? BEAT_QUEST_VIEW_CSS : '')), el));
      }, [kind, who, FROM, AFTER]);
      for (const kind of ['idle', 'attack']) {
        await mk(kind);
        await page.waitForTimeout(kind === 'attack' ? 1400 : 2500);
        const forms = await page.evaluate(() => [...document.querySelectorAll('#bq-form-shot img[data-form]')].map((x) => `${x.dataset.form}:${(x.currentSrc || x.src).startsWith('blob:') ? '焼いた絵' : (x.currentSrc || x.src).split('/').pop().slice(0, 40)}`));
        report.push(`${tag} ${who} ${kind}: ${forms.join(' / ') || '(フロリエルの絵なし)'}`);
        const f = path.join(OUT, `${who}-${kind}-${tag}.png`); await page.screenshot({ path: f }); jpg(f);
      }
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(report.join('\n'));
  console.log(errors.length ? `画面のエラー ${errors.length} 件\n${errors.join('\n')}` : '画面のエラー 0 件');
})();
