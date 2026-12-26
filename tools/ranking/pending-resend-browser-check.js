const { passTitle } = require('../boot/pass-boot');
const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 送れなかった記録の「送り直し」を、実際のブラウザで通して確かめる検査。
//
// 端末に未送信の記録(約450億のスコア)を仕込んだ状態で起動し、
// HOMEへ着いたあとに本当に送信が飛ぶか、送れたら印が付くかを見る。
// Supabaseへは出られないので、送信先の応答は page.route で偽って返す。
//
//   ① 未送信の記録が、起動後に自動で送られる(450億がそのまま送られる)
//   ② 送れたら端末の記録へ「送信済み」の印が付く(記録そのものは消えない)
//   ③ 送信済みの記録は二重に送らない
//   ④ 送信に失敗したときは印を付けず、記録も消さない
//   ⑤ サーバーに断られる記録が何件あっても、ほかの記録は送られる。上限が広がれば、断られていた分もそのまま送られる(2026-12-26 r1226-089)
const http = require('http');
const path = require('path');
const fs = require('fs');

const root = path.resolve(TOOLS_DIR, '..');
const PORT = 8992;

const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json',
  '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp',
  '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.ico':'image/x-icon' };

const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// 端末に残っている記録を模したもの(submitLocalScore が作る形)
const PENDING_SCORE = 45054226345;
const localRows = (extra = {}) => ([
  { userName:'けんさ', hero:'Mocchi', party:[{ role:'hero', id:'Mocchi', name:'モッチー' }],
    score: PENDING_SCORE, diff:'Legend', level:10, icon:'Mocchi', clearId:'pending-450', at: Date.now(),
    reachedWave:10, turns:12, nationalSaved:false,
    nationalError:{ message:'integer out of range', status:400, code:'22003' }, ...extra },
  { userName:'けんさ', hero:'Mocchi', party:[], score: 1000, diff:'Legend', level:10, icon:'Mocchi',
    clearId:'already-sent', at: Date.now(), nationalSaved:true },
]);

(async () => {
  let playwright;
  try { playwright = require('playwright'); }
  catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }

  const server = await serve();
  let browser;
  try {
    browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });

    // 1回ぶんの立ち上げ。sendOk … 送れるか(行を見て決める関数でもよい)/ seed … 端末に入れておく物(キー → 値)
    const run = async (sendOk, seed = null) => {
      const posted = [];
      const errors = [];
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => errors.push(String(e)));
      // Supabaseへは出られないので、送信先の応答をここで作る
      // 通信を差し替えたので、差し替えた表だけ、ゲーム側の「自動操作では書き込まない」止めを外す(26-supabase.jsx)
      await page.addInitScript(() => { window.__mhSupabaseStubbed = ['rankings', 'bond_levels']; });
      await page.evaluate(() => { window.__mhSupabaseStubbed = ['rankings', 'bond_levels']; }).catch(() => {});
      await page.route('**/rest/v1/rankings**', async (route) => {
        const req = route.request();
        if (req.method() === 'POST') {
          try { posted.push(JSON.parse(req.postData() || '{}')); } catch { posted.push(null); }
          if (typeof sendOk === 'function' ? sendOk(posted[posted.length - 1]) : sendOk) return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
          return route.fulfill({ status: 400, contentType: 'application/json',
            body: JSON.stringify({ code:'22003', message:'integer out of range' }) });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      });
      await page.route('**/rest/v1/bond_levels**', (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(([rows, more]) => {
        localStorage.setItem('mh_breeder_name', JSON.stringify('けんさ'));
        localStorage.setItem('mh_breeder_icon', JSON.stringify('Mocchi'));
        localStorage.setItem('mh_onboarded', JSON.stringify(true));
        localStorage.setItem('mh_tutorial_seen_v1', JSON.stringify(true));
        localStorage.setItem('mh_battle_tutorial_seen_v1', JSON.stringify(true));
        localStorage.setItem('mh_battle_tutorial_guide_shown_v1', JSON.stringify(true));
        // スコアを 1/1000 にする一度きりの移行(2026-10-03)は済んだ端末として始める。
        // この検査が見るのは「int4 を超える大きい点数もそのまま送り直せること」で、移行は別の検査が見る
        localStorage.setItem('mh_battle_score_shrink_migrated_v1', JSON.stringify(true));
        localStorage.setItem('mh_rank_Legend', JSON.stringify(rows));
        if (more) { localStorage.removeItem('mh_rank_Legend'); Object.entries(more).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }
      }, [localRows(), seed]);
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.addStyleTag({ content: `.snap-mandatory{display:flex;overflow-x:auto;width:100%;}` });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 60000 });
      await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
      // 送り直しは HOME へ着いて少し待ってから始まる(RANKING_RESEND_DELAY_MS)
      await page.waitForTimeout(9000);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rank_Legend') || '[]'));
      const all = await page.evaluate(() => Object.fromEntries(['mh_rank_Normal', 'mh_rank_Hard', 'mh_rhythm_rank_pending_v1', 'mh_ranking_refused_v1'].map(k => [k, JSON.parse(localStorage.getItem(k) || 'null')])));
      await page.close();
      return { posted, saved, errors, all };
    };

    // --- 送信できるとき ---
    const [ok, ng] = await Promise.all([run(true), run(false)]); // 別々のページなので同時に動かす
    const resent = ok.posted.filter(row => row && row.clear_id === 'pending-450');
    check('未送信の記録が、起動後に自動で送られる', resent.length === 1,
      `POST ${ok.posted.length}件 / 対象 ${resent.length}件`);
    check('450億のスコアがそのまま送られる',
      resent[0] && resent[0].score === PENDING_SCORE, String(resent[0] && resent[0].score));
    check('WAVEとターン数も一緒に送られる',
      resent[0] && resent[0].reached_wave === 10 && resent[0].turns === 12);
    check('送信済みの記録は二重に送らない',
      ok.posted.filter(row => row && row.clear_id === 'already-sent').length === 0);
    const target = ok.saved.find(r => r && r.clearId === 'pending-450');
    check('送れたら端末の記録へ「送信済み」の印が付く', target && target.nationalSaved === true,
      JSON.stringify(target && target.nationalSaved));
    check('記録そのものは消えない',
      ok.saved.length === 2 && target && target.score === PENDING_SCORE);
    check('エラーの控えは消える', target && target.nationalError === undefined);
    check('実行時エラーが出ていない', ok.errors.length === 0, ok.errors[0] || '');

    // --- 送信できないとき ---
    const ngTarget = ng.saved.find(r => r && r.clearId === 'pending-450');
    check('送れなかったら印を付けない', ngTarget && ngTarget.nationalSaved === false,
      JSON.stringify(ngTarget && ngTarget.nationalSaved));
    check('送れなくても記録は消さない(次の起動で送り直せる)',
      ng.saved.length === 2 && ngTarget && ngTarget.score === PENDING_SCORE);
    check('送れなくても画面は落ちない', ng.errors.length === 0, ng.errors[0] || '');

    // --- サーバーに断られる記録があるとき ---
    const entry = (id, score, diff, status) => ({ userName:'けんさ', hero:'Mocchi', party:[], score, diff, level:10, icon:'Mocchi', clearId:id, at: Date.now() - 86400000 * 20, reachedWave:10, turns:12, nationalSaved:false, ...(status ? { nationalError:{ message:'x', status } } : {}) });
    const huge = Array.from({ length: 12 }, (_, i) => entry(`huge-${i}`, 1.48e19 * Math.pow(1.7, i), 'Normal')), normal = [entry('hard-1', 5000, 'Hard'), entry('hard-2', 6000, 'Hard')];
    const beat = { difficulty:'Rhythm-crossing_field-MASTER', user_name:'けんさ', hero:'MASTER', party:[], score:990000, clear_id:'beat-1', at: Date.now() - 1000 };
    const old = (row) => row && row.score <= 9223372036854775807, ids = (r) => r.posted.map(x => x && x.clear_id);
    // g … いまの端末。断られたわけ(400)が記録に残っている。その時は1回目から
    const [a, g] = await Promise.all([run(old, { mh_rank_Normal: huge, mh_rank_Hard: normal, mh_rhythm_rank_pending_v1: [beat] }),
      run(old, { mh_rank_Normal: huge.map(x => entry(x.clearId, x.score, 'Normal', 400)), mh_rank_Hard: normal, mh_rhythm_rank_pending_v1: [beat] })]);
    check('断られた記録には、別のキーに印が付く(1回目)', Object.keys(a.all.mh_ranking_refused_v1 || {}).length >= 8 && Object.keys(a.all.mh_ranking_refused_v1).every(id => id.startsWith('huge-')), `${Object.keys(a.all.mh_ranking_refused_v1 || {}).length}件・送った数 ${a.posted.length}`);
    check('1つの記録を、1回に何度も送らない', new Set(ids(a)).size === ids(a).length);
    const b = await run(old, a.all);
    check('次に開いた時、断られた記録より先に、ほかの記録が送られる', ['hard-1', 'hard-2', 'beat-1'].every(id => [...ids(a), ...ids(b)].includes(id)) && b.all.mh_rank_Hard.every(x => x.nationalSaved === true) && b.all.mh_rhythm_rank_pending_v1.length === 0, ids(b).join('・'));
    const c = await run(old, b.all), d = await run(old, c.all);
    check('いまの端末(断られたわけが残っている)では、1回目から、ほかの記録が先に送られる', ids(g).length === 4 && ['hard-1', 'hard-2', 'beat-1'].every((id, i) => ids(g)[i] === id) && ids(g)[3].startsWith('huge-'), ids(g).join('・'));
    check('断られた記録だけになったら、1回に1件だけ試す・毎回ちがう記録', ids(c).length === 1 && ids(d).length === 1 && ids(c)[0] !== ids(d)[0], `${ids(c)} → ${ids(d)}`);
    check('断られた記録は、1つも消えず中身も変わらない', JSON.stringify(d.all.mh_rank_Normal) === JSON.stringify(huge));
    const e = await run(true, d.all), f = await run(true, e.all);
    check('上限が広がったら、断られていた記録がそのままの点で送られる(1回に10件まで)', ids(e).length === 10 && ids(f).length === 2 && [...e.posted, ...f.posted].every(x => x.score === huge.find(h => h.clearId === x.clear_id).score && x.created_at) && new Set([...ids(e), ...ids(f)]).size === 12, `${ids(e).length}件 → ${ids(f).length}件・${Math.max(...e.posted.map(x => x.score))}`);
    check('送り終えたら、印も残らない', f.all.mh_rank_Normal.every(x => x.nationalSaved === true && huge.find(h => h.clearId === x.clearId).score === x.score) && Object.keys(f.all.mh_ranking_refused_v1 || {}).length === 0);
    check('画面は落ちない', [a, b, c, d, e, f].every(r => r.errors.length === 0));

    console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
    await browser.close(); server.close();
    process.exit(failed ? 1 : 0);
  } catch (e) {
    console.log(`NG: 確認できませんでした — ${e.message}`);
    if (browser) await browser.close();
    server.close();
    process.exit(1);
  }
})();
