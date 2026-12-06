// 推理の問いの手がかり選びの「今回の候補/全件」を、実際のブラウザで確かめる(台帳 r1206-019)。
//
//   node tools/novel/xmas-novel-present-narrow-browser-check.js        (SHOTS=<フォルダ> で撮影も残す)
//
// 社長が公開版で見つけた: 第五章の「推理の問い④」で手がかりが古い順に並び、正解の鏡の手がかりまでスクロールが要った。
//
// 見ること(第四章③ Q4a・第五章④ Q5a と、候補を足した第7章 Q7h・Q7k/第8章 Q8r/第9章 Q11b/過去編 QKG1〜3 を、その問いの所から「つづきから」で開く。スマホ縦 390×844 と 320×568):
//   ・はじめは「今回の候補」で、候補だけ(正解と、もっともらしい別の候補を含む4つ)が出る
//   ・「全件」に切り替えると、取った手がかりが全部出る。まだ取っていない手がかりは出ない
//   ・「今回の候補」「全件」の字がボタンに収まる
//   ・全件から正解を選んで決定すると、正解として先へ進む(判定は従来どおり)
//   ・例外が出ない
const http = require('http');
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const PORT = 9246;
const SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const P = (f) => path.join(root, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const S = ctx.S;
const at = (rowId) => { for (const s of S.scenes) { const i = (s.rows || []).findIndex((r) => r.id === rowId); if (i >= 0) return { s, i }; } throw new Error(rowId); };
const readUpTo = (scene, idx) => S.scenes.slice(0, S.scenes.indexOf(scene) + 1).flatMap((s) => (s.rows || []).filter((r, j) => s !== scene || j < idx).map((r) => r.k)).filter(Boolean);
// 問いの行より前に手に入る手がかりを集める。本筋の場面(C0〜)のうち、その問いの章より前の章の物と、
//   同じ章(過去編 KG などは同じ頭の場面)で問いより前に並ぶ物(もしもの道 DK などの別の編は入れない)。
//   後半(C8 以降)・過去編(KG・第10章の閉じこもりの夜から分かれる)も見られるようにした(r1206-019 追記1)
const chapNo = (s) => { const m = /^C(\d+)/.exec(s.chapter || ''); return m ? Number(m[1]) : (/^KG-/.test(s.id) ? 11 : -1); };
const group = (s) => (/^KG-/.test(s.id) ? 'KG' : s.chapter);
const cluesBefore = (scene, idx) => {
  const out = [];
  const upto = chapNo(scene);
  for (const s of S.scenes) {
    const same = group(s) === group(scene);
    if (same) { if (S.scenes.indexOf(s) > S.scenes.indexOf(scene)) continue; }
    else if (!/^C\d/.test(s.id) || chapNo(s) < 0 || chapNo(s) >= upto) continue;
    (s.rows || []).forEach((r, j) => { if (s === scene && j >= idx) return; if (r.t === 'clue' && r.clue && !out.some((c) => c.n === r.clue)) out.push({ n: r.clue, d: r.x || '' }); });
  }
  return out;
};

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(PORT, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    for (const qid of (process.env.QIDS || 'Q4a,Q5a,Q7h,Q7k,Q8r,Q11b,QKG1,QKG2,QKG3').split(',')) {
      const { s, i } = at(qid);
      const q = s.rows[i];
      const clues = cluesBefore(s, i);
      const cur = { scene: s.id, idx: i, flags: { f_A1: 1, f_DET: 0, bm_snow: 1 }, clues, ans: {}, panel: {} };
      check(`${qid}: 台本に候補が4つあり、正解を含む`, Array.isArray(q.narrow) && q.narrow.length === 4 && q.answer.every((a) => q.narrow.includes(a)), JSON.stringify(q.narrow));
      for (const [w, h] of [[390, 844], [320, 568]]) {
        const page = await browser.newPage({ viewport: { width: w, height: h } });
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.addInitScript((sv) => {
          window.__mhSupabaseStubbed = true;
          const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
          put('mh_breeder_name', 'けんさ'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
          put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
          put('mh_xmas_novel_v1', sv);
        }, { v: 1, cur, read: readUpTo(s, i), endings: [], first: {}, snaps: {} });
        await page.route(/supabase|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
        await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => typeof openXmasNovel === 'function', null, { timeout: 60000 });
        await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
        await page.locator('[data-xmas-novel-continue]').click({ timeout: 10000 });
        // 問いの窓が出るまで送る
        for (let k = 0; k < 20 && !await page.locator(`[data-xmas-novel-question="${qid}"]`).count(); k++) { await page.mouse.click(w / 2, h * 0.6); await page.waitForTimeout(500); }
        const tag = `${qid} ${w}×${h}`;
        const view = () => page.evaluate(() => ({
          tabs: !!document.querySelector('[data-xmas-novel-present-tabs]'),
          on: (document.querySelector('[data-xmas-novel-present-view][data-on]') || {}).getAttribute?.('data-xmas-novel-present-view') || null,
          list: [...document.querySelectorAll('[data-xmas-novel-clue]')].map((e) => e.getAttribute('data-xmas-novel-clue')),
          fit: [...document.querySelectorAll('[data-xmas-novel-present-view]')].every((b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth),
        }));
        const v1 = await view();
        await (SHOTS && (fs.mkdirSync(SHOTS, { recursive: true }), page.screenshot({ path: path.join(SHOTS, `${qid}-${w}-narrow.png`) })));
        const wantNarrow = q.narrow.filter((n) => clues.some((c) => c.n === n));
        check(`${tag}: はじめは「今回の候補」で、候補だけが出る`, v1.tabs && v1.on === 'narrow' && v1.list.length === wantNarrow.length && wantNarrow.every((n) => v1.list.includes(n)), JSON.stringify(v1.list));
        check(`${tag}: 「今回の候補」「全件」の字がボタンに収まる`, v1.fit);
        await page.locator('[data-xmas-novel-present-view="all"]').click();
        await page.waitForTimeout(300);
        const v2 = await view();
        await (SHOTS && page.screenshot({ path: path.join(SHOTS, `${qid}-${w}-all.png`) }));
        check(`${tag}: 「全件」で取った手がかりが全部出る(まだ取っていない物は出ない)`, v2.on === 'all' && v2.list.length === clues.length && v2.list.every((n) => clues.some((c) => c.n === n)), `${v2.list.length}/${clues.length}`);
        if (w === 390) {
          // 全件から正解を選んで決定する → 正解として先へ(保存の ans に一発正解が残る)
          await page.locator(`[data-xmas-novel-present="${q.answer[0]}"]`).click();
          await page.locator('[data-xmas-novel-decide]').click();
          await page.waitForTimeout(1500);
          const ans = await page.evaluate((id) => { try { return (JSON.parse(localStorage.getItem('mh_xmas_novel_v1')).cur.ans || {})[id] || null; } catch { return null; } }, qid);
          const gone = !await page.locator(`[data-xmas-novel-question="${qid}"]`).count();
          check(`${tag}: 全件から正解を選んで決定すると、正解として先へ進む`, gone && ans && ans.done && ans.f !== false, JSON.stringify(ans));
        }
        await page.close();
      }
    }
    check('例外が出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) {
    check('検査の実行', false, String(e).split('\n')[0]);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
