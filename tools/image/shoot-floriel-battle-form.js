// フロリエルの「バトル中は変身前・攻撃のときだけ変身後」を、本物のタクティクスの対戦で撮る(2026-12-20 社長)。
//
//   node image/shoot-floriel-battle-form.js <出力フォルダ> [--sizes tate,yoko,narrow] [--who dyed,plain]
//
// 育てた子を2体入れて撮る:
//   dyed  … ハナ: 変身後 = 森のいちご(アストラの配色)・変身前 = 月夜(colorsBefore)
//   plain … ユキ: 染めていない
// AUTO で戦わせ、短い間隔で盤面を見て、フロリエルの札の絵が 待機(変身前)→ 攻撃中(変身後)→ 戻り(変身前) の3枚を撮る。動画(webm)も録る。
const path = require('path');
const fs = require('fs');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { startTactics, SCENES: VISUAL_SCENES } = require('../browser/visual-scenes');
// 育てた子(染めた子)はモンヒロバトル(クラシックのチャレンジ)の勇者に選んで撮る。タクティクスプロの編成はベースモンだけのため
const startClassicWith = async (s, name) => {
  const hero = (VISUAL_SCENES.find((x) => x.id === 'battle-hero') || {}).go;
  if (!hero) return false;
  await s.tapLabel(/^受け取る$/, 900).catch(() => {});  // テスト用の保存で出る「Lv30 上限補償」の窓を先に閉じる
  await hero(s);  // 画面の名前の見分けが外れることがあるので、戻り値は見ずに先へ進む(着いていなければ下で WAVE に入れず NG になる)
  // 札はボタンでないこともあるので、名前の字そのものを押す
  // 札の見つけ方・押し方は playbot の battle.js と同じ(総合力と絵1枚を持ついちばん内側の枠。札そのものを押すと詳しい窓が開く)
  const picked = await s.page.evaluate((name) => {
    const cards = [...document.querySelectorAll('article,button,[role="button"],div')]
      .filter((x) => /総合力/.test(x.innerText || '') && x.querySelectorAll('img').length === 1 && !(x.parentElement && /総合力/.test(x.parentElement.innerText || '') && x.parentElement.querySelectorAll('img').length === 1));
    const card = cards.find((x) => (x.innerText || '').includes(name));
    if (!card) return `札が無い(${cards.length}枚)`;
    card.scrollIntoView({ block: 'center' });
    card.click();
    return 'ok';
  }, name).catch((e) => String(e));
  if (process.env.SHOT_DEBUG) console.log('  勇者の札:', picked);
  await s.wait(900);
  if (process.env.SHOT_DEBUG) { await s.page.screenshot({ path: path.join(OUT, '_debug-after-pick.png') }); console.log('  ボタン:', (await s.page.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => (x.getAttribute('aria-label') || x.textContent || '').trim().slice(0, 20)).join(' | '))).slice(0, 600)); }
  const clickBtn = (re) => s.page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && !x.disabled && r.test((x.getAttribute('aria-label') || x.textContent || '').trim())); if (b) { b.click(); return true; } return false; }, re.source).catch(() => false);
  await clickBtn(/勇者モンに選ぶ/);
  await s.wait(900);
  await s.page.evaluate(() => { window.__mhShotPicked = 1; }).catch(() => {});
  await s.wait(900);
  for (let i = 0; i < 40; i++) {
    if (await s.page.evaluate(() => /WAVE 1\/\d+/.test(document.body.innerText) && !!document.querySelector('[data-battle-action]'))) return true;
    const step = await s.page.evaluate((name) => {
      const live = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && !x.disabled);
      const mine = live.find((x) => (x.textContent || '').includes(name) && /総合力|Lv|絆/.test(x.textContent || ''));
      if (mine && !window.__mhShotPicked) { window.__mhShotPicked = 1; mine.click(); return 'mine'; }
      const learn = live.find((x) => /^習得する$/.test((x.textContent || '').trim()));
      if (learn) { learn.click(); return 'learn'; }
      const go = live.find((x) => /出撃|バトル開始|この編成で|この子で挑む|供モン\d*にする|(?:始|はじ)める|^決定$|^確定$|勇者にする|勇者モンに選ぶ|新規習得|^習得する$/.test((x.textContent || '').trim()));
      if (go) { go.click(); return 'go'; }
      const c = live.find((x) => /^(習得する|強化する)$/.test((x.textContent || '').trim()) || /^(零|近|中|遠)距離/.test((x.textContent || '').trim()));
      if (c) { c.click(); return 'c'; }
      return null;
    }, name).catch((e) => `エラー ${e && e.message}`);
    if (process.env.SHOT_DEBUG) console.log('  手順:', step);
    if (!step || /^エラー/.test(step)) break;
    await s.wait(900);
  }
  return s.page.evaluate(() => /WAVE 1\/\d+/.test(document.body.innerText) && !!document.querySelector('[data-battle-action]'));
};

const argv = process.argv.slice(2);
const OUT = argv[0] && !argv[0].startsWith('--') ? path.resolve(argv[0]) : '';
if (!OUT) { console.log('使い方: node image/shoot-floriel-battle-form.js <出力フォルダ> [--sizes tate,yoko,narrow] [--who dyed,plain]'); process.exit(1); }
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? String(argv[i + 1] || '').split(',').filter(Boolean) : []; };
const SIZE_TAGS = opt('--sizes');
const WHO = opt('--who').length ? opt('--who') : ['dyed', 'plain'];
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }

const PORT = Number(process.env.FLORIEL_SHOT_PORT) || 8996;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.PNG': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(String(req.url || '/').split('?')[0]);
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  server.listen(PORT, () => resolve(server));
});
const SIZES = [
  { tag: 'tate', w: 390, h: 844 },
  { tag: 'yoko', w: 844, h: 390 },
  { tag: 'narrow', w: 320, h: 568 },
].filter((z) => !SIZE_TAGS.length || SIZE_TAGS.includes(z.tag));
// 森のいちご(変身後7部位)・月夜(変身前5部位)
const AFTER = ['custom:24:50:46@95', 'custom:169:34:97@70', 'custom:176:65:46@83', 'custom:160:23:96@73', 'custom:348:81:92@91', 'custom:37:22:100@87', 'custom:345:84:56@94'];
const BEFORE = ['sky_light@60', 'purple@75', 'blue_light@80', 'blue@85', 'purple_light@85'];
const WHO_DEF = { dyed: { name: 'ハナ', colors: AFTER, colorsBefore: BEFORE }, plain: { name: 'ユキ' } };

// フロリエルの札の絵が今どちらの姿か(変身前 = floriel-base / 変身後 = floriel)
const formNow = (s) => s.page.evaluate(() => {
  const el = document.querySelector('[data-form]');
  return el ? el.getAttribute('data-form') : null;
}).catch(() => null);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  process.env.PLAYBOT_HERO_IDS = process.env.PLAYBOT_HERO_IDS || 'Floriel';
  const server = await serve();
  try {
    for (const size of SIZES) for (const who of WHO) {
      const def = WHO_DEF[who];
      const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
      let seed = 4244;
      const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
      const botOut = path.join(ROOT, 'tools', 'out', 'floriel-battle-form', `${size.tag}-${who}`);
      fs.mkdirSync(botOut, { recursive: true });
      const videoDir = path.join(OUT, '_video');
      const s = await openSession({ playwright, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out: botOut, rand, persona: `floriel-form-${size.tag}-${who}`, report,
        contextOptions: { viewport: { width: size.w, height: size.h }, hasTouch: true, recordVideo: { dir: videoDir, size: { width: size.w, height: size.h } } } });
      const tag = `${who}-${size.tag}`;
      try {
        await prepareVeteran(s);
        await s.page.addInitScript((d) => { try {
          if (localStorage.getItem('mh_shot_form_seeded')) return;
          localStorage.setItem('mh_shot_form_seeded', '1');
          const prev = (() => { try { const v = JSON.parse(localStorage.getItem('mh_masu_mons') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
          const m = { id: 'flo-form', baseId: 'Floriel', name: d.name, bondXp: 9000, createdAt: Date.now() };
          if (d.colors) m.colors = d.colors;
          if (d.colorsBefore) m.colorsBefore = d.colorsBefore;
          localStorage.setItem('mh_masu_mons', JSON.stringify([m, ...prev.filter((x) => x && x.baseId !== 'Floriel')]));
          // 編成の先頭に入れる(このテスト用のブラウザの中だけ。編成の組は今の編成から作り直させる)
          if (d.colors) {
            const roster = (() => { try { const v = JSON.parse(localStorage.getItem('mh_monster_roster') || 'null'); return Array.isArray(v) ? v : null; } catch (e) { return null; } })() || ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro'];
            localStorage.setItem('mh_monster_roster', JSON.stringify(['masu:' + m.id, ...roster.filter((x) => x !== 'masu:' + m.id)].slice(0, 9)));
            localStorage.removeItem('mh_monster_roster_sets_v1');
            localStorage.removeItem('mh_monster_roster_sets_migrated_v1');
          }
        } catch (e) {} }, def);
        await s.boot();
        const ok = def.colors ? await startClassicWith(s, def.name) : await startTactics(s, { prefer: ['フロリエル'] });
        console.log(`${ok ? 'OK ' : 'NG '} ${tag} 対戦まで進んだ`);
        await s.dismissOverlays(6);
        await s.wait(1500);
        await s.page.screenshot({ path: path.join(OUT, `${tag}-1-idle.png`) });
        // AUTO にして、攻撃中(変身後)の瞬間と、そのあとの戻り(変身前)を探す
        await s.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /AUTO/.test(x.textContent || '') && x.offsetParent); if (b) b.click(); }).catch(() => {});
        await s.wait(600);
        let gotAttack = false, gotBack = false;
        for (let k = 0; k < 400 && !(gotAttack && gotBack); k++) {
          const f = await formNow(s);
          if (!gotAttack && f === 'after') {
            // 変身の光が消えたあと(攻撃の動きの途中)を撮る
            await s.wait(Number(process.env.SHOT_ATTACK_DELAY) || 340);
            await s.page.screenshot({ path: path.join(OUT, `${tag}-2-attack.png`) }); gotAttack = true;
          }
          else if (gotAttack && !gotBack && f === 'before') { await s.wait(300); await s.page.screenshot({ path: path.join(OUT, `${tag}-3-back.png`) }); gotBack = true; }
          await s.wait(60);
        }
        console.log(`   攻撃中 ${gotAttack ? '撮れた' : '撮れない'} / 戻り ${gotBack ? '撮れた' : '撮れない'}`);
      } finally {
        const video = s.page.video && s.page.video();
        await s.close();
        if (video) { try { const p = await video.path(); fs.renameSync(p, path.join(OUT, `${tag}.webm`)); } catch (e) {} }
      }
    }
  } finally { server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
