// デバッグ設定の「確認待ちの試作」と、設定の画面の入口(2026-10-16 社長「デバッグモードがわかりづらい」)を実際のブラウザで確かめる。
//
//   node tools/debug-trials-check.js                  確かめる
//   node tools/debug-trials-check.js --shots <フォルダ>  画面の写しも書き出す(390×844)
//
// 見ること:
//   ・はじめての端末(デバッグ設定を開いたことが無い)では、設定の画面にデバッグ設定の入口が出ない(ふつうのプレイヤーに見せない)
//   ・ヘルプの奥の入口からデバッグ設定を開くと、「確認待ちの試作」のまとまりに DEBUG_TRIALS の全部が NEW つきで並ぶ
//     (2026-10-27 の整理で、いちばん上は「よく使う」、試作はたたんだまとまりへ移した)
//   ・入/切を押すと、試作のキーが書き換わり、「いま 入/切」が変わり、その試作の NEW が外れる
//   ・一度開いたあとは、設定の画面に「🧪 デバッグ設定」が出て、押すとデバッグ設定が開く
//   ・例外が出ない
const { passTitle } = require('./boot/pass-boot');
const http = require('http');
const path = require('path');
const fs = require('fs');
const root = path.resolve(__dirname, '..');
const PORT = 9193;
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.ico':'image/x-icon' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const src = fs.readFileSync(path.join(root, 'monster-hero/src/parts/81-debug-trials.jsx'), 'utf8');
const trialIds = [...src.matchAll(/\{ id: '([a-z0-9_]+)', added:/g)].map((m) => m[1]);
check('試作の一覧(DEBUG_TRIALS)を読めた', trialIds.length >= 1, trialIds.join(','));
const saveDoc = fs.readFileSync(path.join(root, 'docs/spec/SAVE_DATA.md'), 'utf8');
check('新しいキーが保存データの一覧に載っている', ['mh_debug_entry_v1', 'mh_debug_trials_seen_v1'].every((k) => saveDoc.includes('`' + k + '`')));

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(failed ? 1 : 0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(PORT, r));
  const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  try {
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    // ★本物の Supabase へは何も届けない(2026-10-27)。下で __mhSupabaseStubbed = true を立てると、ゲームの「自動操作のブラウザは
    //   本物へ書かない」止めが外れる。差し替えが無いまま立てていたため、名前「テスト」・アイコン Mocchi の端末が
    //   本番の breeder_levels / breeder_profiles / friend_profiles へ行を足していた(実際に起きた)。読み込みも空で返す
    await page.route(/\.supabase\.co\//, (route) => route.fulfill({ status: route.request().method() === 'GET' ? 200 : 201, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(require('./boot/quiet-boot-seed').quietBootSeed());
    await page.addInitScript(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }; put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); window.__mhSupabaseStubbed = true; });
    const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
    const clickText = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForTimeout(2000);
    for (let i = 0, q = 0; i < 60 && q < 5; i++) { if (await clickText('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|次へ)$')) { q = 0; await page.waitForTimeout(300); } else { q++; await page.waitForTimeout(300); } }
    const openSettings = async () => { await page.evaluate(() => document.querySelector('button[aria-label="設定"]')?.click()); await page.waitForTimeout(900); };
    const debugLink = () => page.evaluate(() => [...document.querySelectorAll('button')].some((b) => /デバッグ設定/.test(b.textContent) && /確認待ちの試作/.test(b.textContent)));
    await openSettings();
    check('はじめての端末では、設定の画面にデバッグ設定の入口が出ない', !(await debugLink()));
    // ヘルプの奥の入口(名前の無い 💊)から開く
    await clickText('^ヘルプ'); await page.waitForTimeout(900);
    await clickText('^💊$'); await page.waitForTimeout(1200);
    const first = await page.evaluate(() => { const panel = document.querySelector('[data-debug-trials]'); const groups = [...document.querySelectorAll('[data-debug-group]')]; return { has: !!panel, first: !!(panel && panel.closest('[data-debug-group="trials"]')) && groups[0] && groups[0].dataset.debugGroup === 'pinned', rows: [...document.querySelectorAll('[data-debug-trial]')].map((r) => ({ id: r.dataset.debugTrial, on: r.dataset.debugTrialOn, isNew: r.dataset.debugTrialNew === '1' })) }; });
    await shot('debug-trials-1-open.png');
    check('「確認待ちの試作」は試作のまとまりにあり、いちばん上は「よく使う」', first.has && first.first);
    check('試作が全部並び、どれも NEW つき', first.rows.length === trialIds.length && first.rows.every((r) => r.isNew), JSON.stringify(first.rows));
    const target = first.rows[0] && first.rows[0].id;
    await page.evaluate((id) => document.querySelector(`[data-debug-trial="${id}"] [data-debug-trial-set="on"]`)?.click(), target);
    await page.waitForTimeout(300);
    const after = await page.evaluate((id) => { const r = document.querySelector(`[data-debug-trial="${id}"]`); return { on: r && r.dataset.debugTrialOn, isNew: r && r.dataset.debugTrialNew === '1', state: r && r.querySelector('[data-debug-trial-state]')?.textContent, seen: localStorage.getItem('mh_debug_trials_seen_v1') }; }, target);
    const keyOf = { bgm_light: 'mh_bgm_light_v1', rhythm_floor3d: 'mh_rhythm_floor3d_proto_v1' };
    const stored = await page.evaluate((k) => localStorage.getItem(k), keyOf[target] || '');
    await shot('debug-trials-2-on.png');
    check('入を押すと、試作のキーが書き換わり「いま 入」になる', after.on === '1' && /入/.test(after.state || '') && (!keyOf[target] || stored === 'on'), JSON.stringify({ after, stored }));
    check('押した試作は NEW が外れる', after.isNew === false && String(after.seen).includes(target));
    await page.evaluate((id) => document.querySelector(`[data-debug-trial="${id}"] [data-debug-trial-set="off"]`)?.click(), target);
    await page.waitForTimeout(300);
    const offAgain = await page.evaluate((k) => localStorage.getItem(k), keyOf[target] || '');
    check('切を押すと、キーを消して元に戻る', offAgain === null);
    // 一度開いたので、設定の画面に入口が出る
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.querySelector('svg') && /p-3/.test(x.className)); b?.click(); });
    await page.waitForTimeout(900);
    await page.evaluate(() => { const b = document.querySelector('[data-mh-help-back]'); b?.click(); }); // ヘルプの出口は上の戻る1つ(r1119-025)
    await page.waitForTimeout(600);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /設定へ戻る|戻る/.test(x.getAttribute('aria-label') || '')); });
    // ホームから設定を開き直す
    await page.evaluate(() => { for (const label of ['戻る', 'ホームへ戻る']) { const b = document.querySelector(`button[aria-label="${label}"]`); if (b) { b.click(); break; } } });
    await page.waitForTimeout(900);
    if (!(await page.evaluate(() => !!document.querySelector('button[aria-label="設定"]')))) { await page.evaluate(() => document.querySelector('button[aria-label="戻る"]')?.click()); await page.waitForTimeout(900); }
    await openSettings();
    const linkShown = await debugLink();
    await shot('debug-trials-3-settings.png');
    check('一度開いたあとは、設定の画面に「🧪 デバッグ設定」が出る', linkShown);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /デバッグ設定/.test(b.textContent) && /確認待ちの試作/.test(b.textContent))?.click());
    await page.waitForTimeout(1000);
    check('設定の画面の入口からデバッグ設定が開く', await page.evaluate(() => !!document.querySelector('[data-debug-trials]')));
    // 同じ入口で、画面の大きさ・試作が切の端末・検索の全件を確かめる。
    const back = () => page.locator('.mh-debug-hub header button').click();
    page.setDefaultTimeout(8000);
    for (const [width,height] of [[390,844],[390,664],[375,553],[844,390],[320,568]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(350);
      const fit = await page.locator('.mh-debug-hub button:visible').evaluateAll(buttons => buttons.every(b=>{
        const r=b.getBoundingClientRect();
        return r.height>=44 && r.width>=44 && r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1 && b.scrollWidth<=b.clientWidth+1;
      }));
      check(width+'×'+height+'で全入口と戻るが収まる',fit && await page.locator('[data-category]:visible').count()===8);
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('[data-category=quest]').click();
    // ビートクエストの公開の印が真の版は、試す行も「最初からにする」も出さず、開くボタンはいつでも押せる。偽の版(公開を取り消した後)は、試す行を入れると出る
    const released = await page.evaluate(() => BEAT_QUEST_RELEASE === true);
    const preview = page.locator('[data-debug-trial="beat_quest_preview"] [role=switch]');
    if (released) {
      check('公開した版: 試す行と「最初からにする」が無い',await preview.count()===0 && await page.locator('[data-beat-quest-reset],[data-debug-beat-quest-reset]').count()===0);
      check('公開した版: 「ビートクエストを開く」が押せる',await page.locator('[data-tool="ビートクエストを開く"] button:visible').isEnabled());
    } else {
    if (await preview.getAttribute('aria-checked')==='false') await preview.click();
    await page.locator('[data-beat-quest-reset]').click();
    check('3回以内で最初からにする確認に着く',await page.locator('[data-beat-quest-reset-go]').isVisible());
    await page.locator('[data-beat-quest-reset-no]').click();
    }
    await back();
    await page.locator('[data-category=reset]').click();
    const resetRows=page.locator('[data-location=reset] button:visible');
    check(released?'既存の初期化を11行に集約(ビートクエストの分は公開で外れる)':'既存の初期化を12行に集約',await resetRows.count()===(released?11:12));
    for(const row of await resetRows.all()){
      if(await row.getAttribute('data-beat-quest-reset')!==null) continue;
      await row.click();
      const dialog=page.locator('.mh-debug-hub [role=dialog]');
      await dialog.getByText('最初からにする',{exact:true}).waitFor();
      await dialog.getByText('やめる',{exact:true}).click();
    }
    await back();
    const search=page.locator('[data-debug-menu-search]');
    const names=await page.locator('[data-tool]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tool));
    check('道具の重複・欠落がない',new Set(names).size===names.length && names.length>=110);
    for(const name of names){
      await search.fill(name);
      await page.locator('[data-result='+JSON.stringify(name)+']').waitFor();
    }
    check('全ての名前で検索できる',true,names.length+'件');
    for(const alias of ['初期化','リセット','消す','最初から','ビークエ','モンビー']){
      await search.fill(alias);
      if(released&&alias!=='モンビー'){
        if(alias!=='ビークエ') await page.locator('[data-result]').first().waitFor(); else await page.waitForTimeout(300);
        check('公開した版: 「'+alias+'」で、外した「最初からにする」が出ない',await page.locator('[data-result="ビートクエストを最初からにする"]').count()===0);
        continue;
      }
      const name=alias==='モンビー'?'座標校正':'ビートクエストを最初からにする';
      await page.locator('[data-result='+JSON.stringify(name)+']').waitFor();
    }
    await page.locator('[data-result="座標校正"]').click();
    await page.locator('[data-rhythm-debug-calibration]').waitFor();
    check('検索からモンヒロビートの設定へ移動する',await page.locator('[data-rhythm-debug-calibration]').isVisible());
    await page.locator('[data-rhythm-debug-screen] header button').first().click();
    await page.locator('[data-result="座標校正"]').waitFor();
    await search.fill('ビートダンジョン');
    await page.locator('[data-result="ビートダンジョン"]').click();
    const dungeon=page.locator('[data-debug-rhythm-dungeon]');
    await dungeon.waitFor();
    for(const name of names.filter(s=>/^(ビートダンジョン($|のお話)|ダンジョンの)/.test(s))){
      check(name+'の切り替えが検索先にある',await dungeon.getByRole('switch',{name,exact:true}).isVisible());
    }
    await page.locator('[data-rhythm-debug-screen] header button').first().click();
    await page.locator('[data-result="ビートダンジョン"]').waitFor();
    await back();
    await page.locator('[data-category="battle"]').click();
    await page.locator('[data-boost-trial-pref="new"]').click();
    await back();
    await search.fill('行動カードの絵');
    await page.locator('[data-result="行動カードの絵"]').click();
    await page.locator('[data-battle-card-art-toggle]').click();
    await back();
    await back();
    await page.locator('[data-active-trials]').click();
    for(const name of ['行動カードの絵','技の新しい演出を試す']){
      await page.getByRole('switch',{name}).waitFor();
      await page.getByRole('button',{name}).click();
      check(name+'の説明を開ける',await page.getByRole('button',{name}).getAttribute('aria-expanded')==='true');
    }
    const records = () => page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('mh_beat_quest_')&&!k.includes('preview')).sort());
    const before=await records();
    await page.getByRole('button',{name:'全部切にする'}).click();
    await page.getByText('入の試作はありません').waitFor();
    check('バトルの試作も両方切になる',await page.locator('[data-battle-card-art-toggle]').getAttribute('aria-pressed')==='false' && await page.locator('[data-boost-trial-pref="off"]').getAttribute('aria-pressed')==='true');
    check('全部切にしても記録は変わらない',JSON.stringify(before)===JSON.stringify(await records()) && !await page.locator('[data-debug-trial-on="1"]').count());
    check('実行時エラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで確かめられた', false, String(e).slice(0, 200));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
