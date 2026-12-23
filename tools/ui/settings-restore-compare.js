#!/usr/bin/env node
// データ引き継ぎの「復元」を、いまの画面(印が切)と新しい画面(印が入)で実際に押し、端末に書き込まれる中身が同じかを比べる。
//   node tools/ui/settings-restore-compare.js
// 作り物のセーブだけを使う(まっさらなブラウザ・にせの Supabase)。ファイルから / コードで の両方を確かめる
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session'); const { prepareVeteran } = require('../playbot/lib/seeds'); const { SCENES } = require('../browser/visual-scenes');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const OUT = path.join(ROOT, 'tools/out/settings-restore'); fs.mkdirSync(OUT, { recursive: true });
let bad = 0; const check = (name, ok, note = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'} ${name}${note ? ` … ${note}` : ''}`); };
const PROTO = 'mh_home_refresh_preview_proto';
const j = JSON.stringify;
// 復元する作り物のセーブ
const FAKE = { mh_onboarded: 'true', mh_breeder_name: j('ためし'), mh_breeder_xp: '123456', mh_volume_curve_migrated_v1: 'true', mh_bgm_volume: '40', mh_se_volume: '17', mh_owned_items: j({ rainbow_psyche: 321, hero_proof: 7 }), mh_title_art: j('classic'), mh_bgm_arrangement: j({ home: 'senjou_no_shippuu', title: 'original_title' }),
  mh_masu_mons: j([{ id: 'fake-1', baseId: 'Mocchi', name: 'ためしモン', bondXp: 5000, colors: [] }]) };
const CODE = Buffer.from(j(FAKE), 'utf8').toString('base64');

async function run(neo, way, port) {
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: OUT, rand: () => 0.4, persona: `r${neo}${way}`, report: { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() } });
  const p = s.page, name = `${neo ? '新しい画面' : 'いまの画面'}・${way === 'file' ? 'ファイル' : 'コード'}`;
  if (neo) await p.addInitScript(k => localStorage.setItem(k, '1'), PROTO);
  try {
    await prepareVeteran(s); await s.backHome();
    const opened = () => p.evaluate(() => [...document.querySelectorAll('h2')].some(e => e.textContent.trim() === '設定'));
    for (let i = 0; i < 4 && !(await opened()); i++) { await p.waitForTimeout(700); await s.dismissOverlays(10); await SCENES.find(x => x.id === 'settings').go(s).catch(() => {}); }
    await s.dismissOverlays(6);
    // 復元の書き込みが終わった瞬間の端末の中身を写す(このあとの読み直しで、遊ぶ側の処理が書き足す前)
    await p.evaluate(() => { const real = window.mhApplyBackupRestore; window.mhApplyBackupRestore = (data, keys) => { const r = real(data, keys); sessionStorage.setItem('__after', JSON.stringify({ keys, save: Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('mh_'))) })); return r; }; });
    await p.locator(neo ? '[data-settings-top] [data-settings-link]' : '[data-mh-screen] button', { hasText: 'データ引き継ぎ' }).first().click(); await p.waitForTimeout(400);
    const box = p.locator(neo ? '.mhs-full' : '.mh-title-dialog');
    await box.locator('button', { hasText: /^復元$/ }).click();
    // 壊れたコードは、断って何も書かない
    await box.locator('textarea').fill('こわれたコード'); await box.locator('button', { hasText: 'このコードで復元する' }).click(); await p.waitForTimeout(200);
    check(`${name}: 壊れたコードは断って、何も書かない`, (await box.innerText()).includes('コードが正しくありません') && !(await p.evaluate(() => sessionStorage.getItem('__after'))));
    if (way === 'file') {
      const file = path.join(OUT, 'fake.mhsave'); fs.writeFileSync(file, CODE);
      const [chooser] = await Promise.all([p.waitForEvent('filechooser', { timeout: 8000 }), box.locator('[data-mhsave-action="import"]').click()]); await chooser.setFiles(file);
    } else { await box.locator('textarea').fill(CODE); await box.locator('button', { hasText: 'このコードで復元する' }).click(); }
    await p.waitForFunction(() => sessionStorage.getItem('__after'), null, { timeout: 8000 });
    const said = await box.innerText().catch(() => ''); check(`${name}: 「復元しました」と出る`, said.includes('復元しました'));
    await p.waitForTimeout(6000); // 自動の読み直し
    const after = JSON.parse(await p.evaluate(() => sessionStorage.getItem('__after')));
    const now = await p.evaluate(() => ({ xp: localStorage.getItem('mh_breeder_xp'), vol: localStorage.getItem('mh_bgm_volume'), art: localStorage.getItem('mh_title_art'), mon: (localStorage.getItem('mh_masu_mons') || '').includes('ためしモン') }));
    check(`${name}: 読み直したあとも復元した中身が残る`, now.xp === '123456' && now.vol === '40' && now.art === FAKE.mh_title_art && now.mon, j(now));
    return after;
  } catch (e) { check(`${name}: 最後まで進める`, false, String(e.message || e).split('\n').slice(0, 2).join(' ')); return null; } finally { await s.close(); }
}
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => server.listen(0, ok)); const port = server.address().port;
  const [oc, nc, of, nf] = await Promise.all([run(false, 'code', port), run(true, 'code', port), run(false, 'file', port), run(true, 'file', port)]);
  // 復元と関係なく、開くたびに変わる鍵(番号・日時など)は、いまの画面どうし・新しい画面どうしの2回の違いで見分ける
  const differ = (a, b) => (a && b ? [...new Set([...Object.keys(a.save), ...Object.keys(b.save)])].filter(k => a.save[k] !== b.save[k]) : []);
  const noise = new Set([...differ(oc, of), ...differ(nc, nf)]);
  for (const [label, a, b] of [['コード', oc, nc], ['ファイル', of, nf]]) {
    if (!a || !b) { check(`${label}: 比べられる`, false); continue; }
    const wrote = a.keys.filter(k => a.save[k] !== b.save[k]);
    check(`${label}: 復元の鍵 ${a.keys.length}個の値が、いまと新しいで同じ`, j(a.keys) === j(b.keys) && !wrote.length, wrote.join(','));
    const others = [...new Set([...Object.keys(a.save), ...Object.keys(b.save)])].filter(k => k !== PROTO && !a.keys.includes(k) && a.save[k] !== b.save[k]);
    const real = others.filter(k => !noise.has(k)); check(`${label}: ほかの鍵にも、画面の違いで変わった物が無い`, !real.length, real.join(', ') || `開くたびに変わる鍵 ${others.length}個を除く`);
  }
  server.close(); console.log(bad ? `NG ${bad}件` : '全部OK'); process.exit(bad ? 1 : 0);
})();
