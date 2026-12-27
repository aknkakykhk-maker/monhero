// フロリエルの「変身前の染色」の止め絵を、本物の画面で撮る(2026-12-19)。
//
//   node image/shoot-floriel-before-dye.js <出力フォルダ> [--only 名前,名前]
//   (FLORIEL_SHOT_SIZE=320x568 などで画面の大きさを替えられる。既定 390x844)
//
// 公開の印 FLORIEL_OPEN は配るときだけ真にする(data/ally-monsters.js の1行目を、配る中身の上で書き換える。ファイルは触らない)。
// 育てた子を3体入れて撮る:
//   ハナ  … 変身後の5色(colors)と変身前の5色(colorsBefore)の両方
//   ユキ  … 変身後の5色だけ(変身前は染めていない扱い = 元の色のまま出るのが正しい)
//   コハル … どちらも染めていない
const path = require('path');
const fs = require('fs');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');

const argv = process.argv.slice(2);
const OUT = argv[0] && !argv[0].startsWith('--') ? path.resolve(argv[0]) : '';
if (!OUT) { console.log('使い方: node image/shoot-floriel-before-dye.js <出力フォルダ> [--only 名前,名前]'); process.exit(1); }
const onlyAt = argv.indexOf('--only');
const ONLY = onlyAt >= 0 ? String(argv[onlyAt + 1] || '').split(',').filter(Boolean) : [];
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }

const PORT = Number(process.env.FLORIEL_SHOT_PORT) || 8994;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.PNG': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(String(req.url || '/').split('?')[0]);
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    let body = fs.readFileSync(f);
    if (/[\\/]data[\\/]ally-monsters\.js$/.test(f)) body = Buffer.from(String(body).replace(/^var FLORIEL_OPEN = false;/, 'var FLORIEL_OPEN = true;'));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(body);
  });
  server.listen(PORT, () => resolve(server));
});

// 変身後 = 予告の見本 A(桜・7部位)/ 変身前 = 見本 B(月夜・5部位)。違いが一目で分かる組み合わせ
const AFTER = ['pink_light@90', 'pink@70', 'magenta_light@85', 'red_light@60', 'yellow_light@85', 'magenta@60', 'purple@80'];
const BEFORE = ['sky_light@60', 'purple@75', 'blue_light@80', 'blue@85', 'purple_light@85'];

const SCENES = [
  // マスモン一覧(バトル)の札
  { id: '01-roster', name: 'マスモン一覧(バトル)', go: ['M/B管理', 'マスモン一覧(バトル)'] },
  // 一覧の札から詳細
  { id: '02-detail', name: 'マスモンの詳細(ハナ)', go: ['M/B管理', 'マスモン一覧(バトル)', 'ハナ'] },
  { id: '03-dye-after', name: '染色の画面(変身後)', go: ['M/B管理', 'マスモン一覧(バトル)', 'ハナ', 'ハナを染色'] },
  { id: '04-dye-before', name: '染色の画面(変身前)', go: ['M/B管理', 'マスモン一覧(バトル)', 'ハナ', 'ハナを染色'], after: async (s) => { await s.page.locator('[data-dye-form="before"]').first().click(); await s.wait(1800); } },
  { id: '05-dye-before-pick', name: '染色の画面(ユキの変身前の①を選んだ所)', go: ['M/B管理', 'マスモン一覧(バトル)', 'ユキ', 'ユキを染色'], after: async (s) => {
    await s.page.locator('[data-dye-form="before"]').first().click(); await s.wait(800);
    await s.page.locator('[data-dye-stage] ~ * , [data-dye-sheet] button').filter({ hasText: /^.*青.*$/ }).first().click().catch(() => {});
    await s.wait(1800);
  } },
  { id: '06-party', name: 'モンスター編成', go: ['M/B管理', 'モンスター編成'] },
  { id: '07-items', name: 'プロフィール → アイテム → 染色もどき(対象を選ぶ)', go: ['プロフィールを開く', 'アイテム'], after: async (s) => { await s.page.locator('[data-item="dye_mock"]').first().click({ force: true }).catch(() => {}); await s.wait(500); await s.page.getByRole('button', { name: /^使う/ }).first().click({ force: true }).catch(() => {}); await s.wait(1500); } },
  { id: '09-enhance', name: '強化(ハナ)', go: ['M/B管理', 'マスモン一覧(バトル)', 'ハナ', '強化'] },
  { id: '08-dex', name: 'モンスター図鑑(フロリエル)', go: ['M/B管理', 'モンスター図鑑', 'フロリエル'] },
  { id: '10-dex-colors', name: '図鑑 → 色の見本にするマスモンを選ぶ', go: ['M/B管理', 'モンスター図鑑', 'フロリエル'], after: async (s) => { await s.page.locator('[data-dex-color-open]').first().click({ force: true }); await s.wait(1800); } },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  process.env.PLAYBOT_HERO_IDS = process.env.PLAYBOT_HERO_IDS || 'Floriel';
  const server = await serve();
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  let seed = 4242;
  const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const botOut = path.join(ROOT, 'tools', 'out', 'floriel-before-dye');
  fs.mkdirSync(botOut, { recursive: true });
  const s = await openSession({ playwright, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out: botOut, rand, persona: 'floriel-shot', report, viewport: (() => { const [w, h] = String(process.env.FLORIEL_SHOT_SIZE || '390x844').split('x').map(Number); return { width: w, height: h }; })() });
  const errs = [];
  s.page.on('pageerror', (e) => errs.push(String((e && e.message) || e)));
  const results = [];
  try {
    await prepareVeteran(s);
    await s.page.addInitScript(({ AFTER, BEFORE }) => { try {
      if (localStorage.getItem('mh_shot_floriel_seeded')) return;
      localStorage.setItem('mh_shot_floriel_seeded', '1');
      const now = Date.now();
      const prev = (() => { try { const v = JSON.parse(localStorage.getItem('mh_masu_mons') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
      localStorage.setItem('mh_masu_mons', JSON.stringify([
        { id: 'flo-1', baseId: 'Floriel', name: 'ハナ', bondXp: 900000, createdAt: now, colors: AFTER, colorsBefore: BEFORE },
        { id: 'flo-2', baseId: 'Floriel', name: 'ユキ', bondXp: 400000, createdAt: now - 1000, colors: AFTER },
        { id: 'flo-3', baseId: 'Floriel', name: 'コハル', bondXp: 9000, createdAt: now - 2000 },
        ...prev.filter((m) => m && m.baseId !== 'Floriel'),
      ]));
      const items = (() => { try { return JSON.parse(localStorage.getItem('mh_owned_items') || '{}') || {}; } catch (e) { return {}; } })();
      localStorage.setItem('mh_owned_items', JSON.stringify({ ...items, dye_mock: 5 }));
    } catch (e) {} }, { AFTER, BEFORE });
    await s.boot();
    for (const sc of SCENES.filter((x) => !ONLY.length || ONLY.includes(x.id))) {
      let ok = true;
      try {
        await s.backHome(); await s.dismissOverlays(10);
        for (const step of sc.go) {
          const re = new RegExp(`^${step.replace(/[()/]/g, (c) => `\\${c}`)}`);
          if (!(await s.tapLabel(re, 1500))) {
            // 札の中の名前など、ボタンの名前で引けない物は字で押す
            const t = s.page.getByText(step, { exact: true }).first();
            if (!(await t.count())) { ok = false; console.log(`  押せない: ${step}`); break; }
            await t.click({ force: true }).catch(() => { ok = false; });
            if (!ok) break;
          }
          await s.wait(700);
        }
        if (ok && sc.after) await sc.after(s);
        await s.wait(1500);
      } catch (e) { ok = false; }
      const file = path.join(OUT, `${sc.id}.png`);
      await s.page.screenshot({ path: file }).catch(() => {});
      results.push({ id: sc.id, name: sc.name, ok });
      console.log(`${ok ? 'OK ' : 'NG '} ${sc.id} ${sc.name}`);
    }
  } finally {
    await s.close();
    server.close();
  }
  if (errs.length) console.log(`JSエラー ${errs.length}件: ${errs.slice(0, 3).join(' / ')}`);
})().catch((e) => { console.error(e); process.exit(1); });
