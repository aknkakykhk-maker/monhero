// フロリエルが一覧・カード・選ぶ画面でふだんの姿(変身前)になっているかを撮る(2026-12-21 社長「全部ちゃんと変身前に直して」)。
//
//   node image/shoot-floriel-rest-form.js <出力フォルダ> [--rev origin/main] [--sizes tate,yoko,narrow] [--scenes mb-base,mb-master,...]
//
// --rev を付けると、その版と今の作業ツリーで違うファイルだけ、その版の中身を返して撮る(直す前の止め絵。作業ツリーは触らない)。
// 育てたフロリエル(変身後 = 森のいちご・変身前 = 月夜)を1体、編成の先頭に入れて撮る。保存データは撮るブラウザの中だけ
const path = require('path');
const fs = require('fs');
const http = require('http');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES: BASE_SCENES, tapAny } = require('../browser/visual-scenes');
// 神殿の一覧(育てたモンスターを3列の札で選ぶ所)
const tapSteps = (steps) => async (s) => { for (const re of steps) { if (!(await tapAny(s, re))) return false; await s.dismissOverlays(6); } return true; };
const SCENES = [...BASE_SCENES,
  { id: 'temple-regen', go: tapSteps([/^神殿$/, /^再生 /]) },
  { id: 'temple-rebirth', go: tapSteps([/^神殿$/, /^限界突破 /]) },
  { id: 'temple-fusion', go: tapSteps([/^神殿$/, /^合体 /]) },
  { id: 'temple-reincarnate', go: tapSteps([/^神殿$/, /^転生 /]) },
];

const argv = process.argv.slice(2);
const OUT = argv[0] && !argv[0].startsWith('--') ? path.resolve(argv[0]) : '';
if (!OUT) { console.log('使い方: node image/shoot-floriel-rest-form.js <出力フォルダ> [--rev origin/main] [--sizes tate,yoko,narrow] [--scenes ...]'); process.exit(1); }
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? String(argv[i + 1] || '').split(',').filter(Boolean) : []; };
const REV = opt('--rev')[0] || '';
const SIZE_TAGS = opt('--sizes');
const SCENE_IDS = opt('--scenes').length ? opt('--scenes') : ['monsuc-basemon', 'mb-base', 'mb-master', 'mb-dex', 'mb-party', 'battle-hero'];
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }

// --rev の版と違うファイル(と、その版にしか無いファイル)は、その版の中身を返す
const changed = new Set(REV ? execFileSync('git', ['diff', '--name-only', REV], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean) : []);
const fromRev = (rel) => { try { return execFileSync('git', ['show', `${REV}:${rel}`], { cwd: ROOT, maxBuffer: 1 << 30 }); } catch (e) { return null; } };
const PORT = Number(process.env.FLORIEL_SHOT_PORT) || 8997;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.PNG': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(String(req.url || '/').split('?')[0]);
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT)) { res.writeHead(404); res.end(); return; }
    const rel = path.relative(ROOT, f).split(path.sep).join('/');
    let body = null;
    if (REV && (changed.has(rel) || !fs.existsSync(f))) body = fromRev(rel);
    else if (fs.existsSync(f) && !fs.statSync(f).isDirectory()) body = fs.readFileSync(f);
    if (!body) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(body);
  });
  server.listen(PORT, () => resolve(server));
});
const SIZES = [
  { tag: 'tate', w: 390, h: 844 },
  { tag: 'yoko', w: 844, h: 390 },
  { tag: 'narrow', w: 320, h: 568 },
].filter((z) => !SIZE_TAGS.length || SIZE_TAGS.includes(z.tag));
const AFTER = ['custom:24:50:46@95', 'custom:169:34:97@70', 'custom:176:65:46@83', 'custom:160:23:96@73', 'custom:348:81:92@91', 'custom:37:22:100@87', 'custom:345:84:56@94'];
const BEFORE = ['sky_light@60', 'purple@75', 'blue_light@80', 'blue@85', 'purple_light@85'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const tagRev = REV ? 'before-fix' : 'after-fix';
  try {
    for (const size of SIZES) {
      const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
      let seed = 4245;
      const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
      const botOut = path.join(ROOT, 'tools', 'out', 'floriel-rest-form', `${size.tag}-${tagRev}`);
      fs.mkdirSync(botOut, { recursive: true });
      for (const id of SCENE_IDS) {
        const scene = SCENES.find((x) => x.id === id);
        if (!scene) { console.log(`NG ${id} という場面が無い`); continue; }
        const s = await openSession({ playwright, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out: botOut, rand, persona: `floriel-rest-${size.tag}-${id}`, report,
          contextOptions: { viewport: { width: size.w, height: size.h }, hasTouch: true } });
        try {
          await prepareVeteran(s);
          await s.page.addInitScript((d) => { try {
            if (localStorage.getItem('mh_shot_rest_seeded')) return;
            localStorage.setItem('mh_shot_rest_seeded', '1');
            const prev = (() => { try { const v = JSON.parse(localStorage.getItem('mh_masu_mons') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
            const m = { id: 'flo-rest', baseId: 'Floriel', name: 'ハナ', bondXp: 9000, createdAt: Date.now(), colors: d.after, colorsBefore: d.before };
            localStorage.setItem('mh_masu_mons', JSON.stringify([m, ...prev.filter((x) => x && x.baseId !== 'Floriel')]));
            // ベースモン(図鑑の登録)にもフロリエルを入れる(円盤石を交換した人と同じ)
            const un = (() => { try { const v = JSON.parse(localStorage.getItem('mh_unlocked_monsters') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
            localStorage.setItem('mh_unlocked_monsters', JSON.stringify([...new Set([...un, 'Mocchi', 'Floriel'])]));
            const roster = (() => { try { const v = JSON.parse(localStorage.getItem('mh_monster_roster') || 'null'); return Array.isArray(v) ? v : null; } catch (e) { return null; } })() || ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro'];
            localStorage.setItem('mh_monster_roster', JSON.stringify(['masu:' + m.id, ...roster.filter((x) => x !== 'masu:' + m.id)].slice(0, 9)));
            localStorage.removeItem('mh_monster_roster_sets_v1');
            localStorage.removeItem('mh_monster_roster_sets_migrated_v1');
          } catch (e) {} }, { after: AFTER, before: BEFORE });
          await s.boot();
          const ok = await scene.go(s).catch(() => false);
          await s.dismissOverlays(4).catch(() => {});
          await s.wait(1800);
          // フロリエルの札が見える所まで送る(名前「ハナ」か「フロリエル」の字)
          await s.page.evaluate(() => {
            const el = [...document.querySelectorAll('body *')].find((x) => x.children.length === 0 && /^(ハナ|フロリエル)$/.test((x.textContent || '').trim()) && x.getClientRects().length);
            if (el) el.scrollIntoView({ block: 'center' });
          }).catch(() => {});
          await s.wait(1200);
          const file = path.join(OUT, `${id}-${size.tag}-${tagRev}.png`);
          await s.page.screenshot({ path: file });
          execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-q:v', '4', file.replace(/\.png$/, '.jpg')]); fs.unlinkSync(file);
          console.log(`${ok === false ? 'NG?' : 'OK '} ${id} ${size.tag} ${tagRev}`);
        } catch (e) { console.log(`NG ${id} ${size.tag}: ${String(e && e.message || e).slice(0, 160)}`); }
        finally { await s.close().catch(() => {}); }
      }
    }
  } finally { server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
