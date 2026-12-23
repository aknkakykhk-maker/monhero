// 神殿の儀式の演出を、本物の画面で動画と止め絵にする(2026-12-22)。時計を止めて1コマずつ進めるので、遅い機械でも動きが崩れない。
//   使い方: node tools/masu/rite-shoot.js <場面> <出力.mp4> [new|now] [ミリ秒] [幅x高さ]
//   場面: regen(RITE_LUCK=0〜1 で個体の出来)・list(一覧のオーラ)・detail(詳細のオーラ)ほか、下の SCENES
//   止め絵だけ: RITE_STILLS=300,900,1200 を付けると、その時刻を横に並べた png を同じ名前で書く
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = '/home/user/monhero';
const { chromium } = require('playwright');
const { openSession } = require('/home/user/monhero/tools/playbot/lib/session');
const { prepareVeteran } = require('/home/user/monhero/tools/playbot/lib/seeds');
const [, , scene = 'regen', out = '/tmp/rite.mp4', look = 'new', msText = '3200', size = '390x844'] = process.argv;
const OUTS = out; const [W, H] = size.split('x').map(Number), STILLS = (process.env.RITE_STILLS || '').split(',').filter(Boolean).map(Number), MS = Math.max(Number(msText), ...STILLS) + 40;
const SCENES = { home: { go: [], keep: true }, party: { go: [/^M\/B管理/, /編成/], keep: true }, tr2: { go: [/^M\/B管理/, /^マスモン/, /シンカ5/, /魂格特性/], keep: true, see: '[data-soul-trait-card="critDamage"]' }, tr3: { go: [/^M\/B管理/, /^マスモン/, /シンカ5/, /魂格特性/, /^防御$/], keep: true }, tr4: { go: [/^M\/B管理/, /^マスモン/, /シンカ5/, /魂格特性/, /^補助$/], keep: true }, uph: { go: [/^M\/B管理/, /^マスモン/, /シンカ3/, /の仮配分を増やす$/], keep: true, see: '[data-unique-point-box]', hit: /^強化を確定$/ }, ubh: { go: [/^M\/B管理/, /^マスモン/, /シンカ5/, /のオリジナル強化を開く/, /威力を10上げる$/], keep: true, hit: /^強化を確定$/ }, ub: { go: [/^M\/B管理/, /^マスモン/, /シンカ5/, /のオリジナル強化を開く/], keep: true }, ub2: { go: [/^M\/B管理/, /^マスモン/, /シンカ5/, /のオリジナル強化を開く/, /を10上げる$/], keep: true }, up: { go: [/^M\/B管理/, /^マスモン/, /シンカ3/, /の仮配分を増やす$/], keep: true, see: '[data-unique-point-box]' }, upd: { go: [/^M\/B管理/, /^マスモン/, /シンカ5/], keep: true, see: '[data-unique-point-box],[data-unique-setting-open]' }, tlist: { go: [/^神殿$/, /^超越 /], keep: true }, slist: { go: [/^神殿$/, /^魂格進化 /], keep: true },
 c1: { go: [/^神殿$/, /^合体 /, /ゴーレム/, /ハム/, /で確認へ$/] }, c2: { go: [/^神殿$/, /^超越 /, /チョウエツ/] }, c3: { go: [/^神殿$/, /^魂格進化 /, /シンカ/] },
 c4: { go: [/^神殿$/, /^限界突破 /, /モッチー/] }, c5: { go: [/^神殿$/, /^限界突破 /, /モッチー/, /^あとで決める/] }, c6: { go: [/^神殿$/, /^転生 /, /テンセイ/] }, c7: { go: [/^神殿$/, /^転生 /, /テンセイ/, /^あとで決める/] }, c8: { go: [/^神殿$/, /^再生 /, /^ゴーレムの再生詳細を見る$/] },
  regen: { go: [/^神殿$/, /^再生 /, new RegExp(`^${process.env.RITE_MON || 'ゴーレム'}の再生詳細を見る$`)], hit: /を再生する$/ },
  list: { go: [/^M\/B管理/, /^マスモン/] },
  detail: { go: [/^M\/B管理/, /^マスモン/, new RegExp(process.env.RITE_MON || 'シンカ')], keep: true },
  battle: { run: (s) => require('/home/user/monhero/tools/browser/visual-scenes').SCENES.find((x) => x.id === 'battle-play').go(s) },
  enhance: { go: [/^M\/B管理/, /^マスモン/, new RegExp(process.env.RITE_MON || 'シンカ5'), /強化$/], keep: true, plan: true, hit: /使って強化する$/ },
  transenh: { go: [/^M\/B管理/, /^マスモン/, new RegExp(process.env.RITE_MON || 'シンカ5'), /強化$/, /^超越強化$/], keep: true, plan: true, hit: /(超越強化する|で確定)/ },
  fusion: { go: [/^神殿$/, /^合体 /, /ゴーレム/, /ハム/, /で確認へ$/], hit: /^通常合体/ },
  transcend: { go: [/^神殿$/, /^超越 /, /チョウエツ/], hit: /超越する/ },
  soul: { go: [/^神殿$/, /^魂格進化 /, /シンカ/], hit: /進化(する|させる)$/ },
  auto: { go: [/^M\/B管理/, /^マスモン/, new RegExp(process.env.RITE_MON || 'シンカ3'), /強化$/, /^オート強化$/], keep: true },
  traits: { go: [/^M\/B管理/, /^マスモン/, new RegExp(process.env.RITE_MON || 'シンカ5'), /魂格特性/], keep: true },
  traitup: { go: [/^M\/B管理/, /^マスモン/, new RegExp(process.env.RITE_MON || 'シンカ5'), /魂格特性/, /^闘魂/, /^\+5$/], keep: true, plan: true, noplan: true, hit: /^強化を決定$/ },
  donasel: { go: [/^神殿$/, /^寄付 /, /モッチー/, /ライガー/, /寄付.*(確認|進む|する)/] },
  offersel: { go: [/^神殿$/, /^お布施 /, /シンカ|テンセイ|ゴーレム/], fill: ['[data-offering-diamond-input]', '900000'] },
  donation: { go: [/^神殿$/, /^寄付 /, /モッチー/, /ライガー/, /寄付.*(確認|進む|する)/], hit: /体を寄付する$/ },
  offering: { go: [/^神殿$/, /^お布施 /, /シンカ|テンセイ|ゴーレム/], fill: ['[data-offering-diamond-input]', '900000'], pre: /^お布施する/, hit: /^お布施する/ },
  rebirth: { go: [/^神殿$/, /^限界突破 /, /モッチー/, /^あとで決める/], hit: /限界突破(する|$)/ },
  reincarnate: { go: [/^神殿$/, /^転生 /, /テンセイ/, /^あとで決める/], hit: /転生(する|$)/ },
};
const http = require('http'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); s.listen(0, () => ok(s)); });
(async () => {
  const sc = SCENES[scene]; if (!sc) { console.log('場面が無い: ' + Object.keys(SCENES).join(' ')); process.exit(1); }
  process.env.SHOT_DSF = process.env.SHOT_DSF || '1.5';
  const server = await serve(), PORT = server.address().port, bot = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rite-'));
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() }; let seed = 7; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const s = await openSession({ playwright: { chromium }, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out: bot, rand, persona: 'rite', report, viewport: { width: W, height: H } }), { page } = s;
  if (process.env.SE_LOG) { const t0=Date.now(); page.on('request', (r) => /se-(rt|ms|raid)/.test(r.url()) && console.log('SE', Date.now()-t0, r.url().split('/').pop().slice(0,30))); }
  page.on('pageerror', (e) => console.log('JSエラー', e.message));
  try {
    await prepareVeteran(s);
    await page.addInitScript(() => { window.__snd = []; window.__vis = [];
      const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w, o, d) { const c = this.context, dl = Math.max(0, (w || 0) - c.currentTime) * 1000, len = this.buffer ? this.buffer.duration : 0; if (len > 1) window.__snd.push([performance.now() + dl - (o || 0) * 1000, len, (o || 0), c.state]); return st.apply(this, arguments); };
      const mark = (k) => requestAnimationFrame((t) => window.__vis.push([k, t])); const go = () => new MutationObserver((l) => { for (const m of l) { if (m.type === 'attributes') { if (m.attributeName === 'data-ready' && m.target.getAttribute('data-ready') === '1') mark('儀式'); if (m.attributeName === 'width' && m.target.className === 'mh-enh-back' && m.target.width) mark('強化'); } else for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches('.mh-gain-light') || n.querySelector('.mh-gain-light'))) mark('行'); } }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-ready', 'width'] }); go(); });
    await page.addInitScript({ path: '/tmp/claude-0/s/809850224666/scratchpad/tone/package/build/Tone.js' });
    await page.addInitScript(({ on, soul, stage, from, ONLYTOP }) => { try {
      if (on) localStorage.setItem('mh_home_refresh_preview_proto', '1');
      if (localStorage.getItem('mh_rite_seeded')) return; localStorage.setItem('mh_rite_seeded', '1');
      const now = Date.now(), base = [['Mocchi', 'モッチー'], ['Suezo', 'スエゾー'], ['Golem', 'ゴーレム'], ['Tiger', 'ライガー'], ['Ham', 'ハム'], ['Pixie', 'ピクシー'], ['Zan', 'ザン']];
      const rows = base.map(([baseId, name], i) => ({ id: `rite-${i}`, baseId, name, bondXp: [900000, 400000, 120000, 60000, 30000, 9000, 400][i], createdAt: now - i * 1000 }));
      const top = (id, baseId, name, extra) => ({ id, baseId, name, bondXp: 1e13, rebirthCount: 35, levelCap: 500, uniqueSkillPoints: 4000, uniqueSkillLevels: { own: /5/.test(name) ? 8 : 3 }, createdAt: now + 9000, ...extra });
      if (soul) ['Suezo', 'Golem', 'Tiger', 'Pixie', 'Zan'].forEach((b, i) => rows.push(top(`rite-soul-${i}`, b, `シンカ${i + 1}`, { transcended: true, transcendPoints: 400, soulRankStage: i + 1, soulPointMaxReachedLevel: 1000, levelCap: 500 + (i + 1) * 100 })));
      else rows.push(top('rite-r', 'Tiger', 'テンセイ', { rebirthCount: 30, levelCap: 180 }), top('rite-t', 'Pixie', 'チョウエツ', { levelCap: 400 }), top('rite-s', from ? 'Zan' : 'Suezo', 'シンカ', { transcended: true, soulRankStage: from, levelCap: 500 + from * 100 }));
      localStorage.setItem('mh_masu_mons', JSON.stringify(ONLYTOP ? rows.filter((r) => r.name.startsWith('シンカ')) : rows)); localStorage.setItem('mh_gold', '99999999');
      if (soul) localStorage.setItem('mh_monster_roster_sets_migrated_v1', 'true');
      if (soul) localStorage.setItem('mh_monster_roster_sets_v1', JSON.stringify({ version: 1, activeIndex: 0, names: ['セット1', 'セット2', 'セット3', 'セット4', 'セット5'], rosters: [[...new Set([stage, 5, 4, 3, 2, 1])].map((n) => `masu:rite-soul-${n - 1}`), [], [], [], []] }));
      localStorage.setItem('mh_owned_items', JSON.stringify({ rainbow_psyche: 6000, hero_proof: 300 }));
    } catch (_) { /* 種が入らなければ場面で止まる */ } }, { ONLYTOP: !!process.env.ONLYTOP, on: look === 'new', soul: ['home', 'party', 'tr2', 'tr3', 'tr4', 'uph', 'ubh', 'ub', 'ub2', 'up', 'upd', 'list', 'detail', 'battle', 'enhance', 'transenh', 'auto', 'traits', 'traitup'].includes(scene), stage: Number(process.env.RITE_STAGE) || 5, from: Number(process.env.RITE_FROM) || 0 });
    await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const tap = async (re, last = false) => { for (let i = 0; i < 14; i += 1) { const r = await page.evaluate(([src, tail]) => { const q = new RegExp(src), all = [...document.querySelectorAll('button,[role="button"]')]; if (tail) all.reverse(); const b = all.find((e) => { const t = (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim(), a = (e.innerText || '').replace(/\s+/g, ' ').trim(); return !e.disabled && e.getClientRects().length && (q.test(t) || q.test(a)); }); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; }, [re.source, last]); if (r) return true; await page.waitForTimeout(250); } return false; };
    if (sc.run && !(await sc.run(s))) { await page.screenshot({ path: out.replace(/\.\w+$/, '-stop.png') }); throw new Error('場面へ入れなかった'); }
    for (const re of sc.go || []) { if (!(await tap(re))) { await page.screenshot({ path: out.replace(/\.\w+$/, '-stop.png') }); throw new Error('押せなかった: ' + re); } await page.waitForTimeout(700); if (!sc.keep) await s.dismissOverlays(4); }
    if (sc.fill) { await page.fill(...sc.fill); await page.waitForTimeout(300); }
    await page.waitForTimeout(1200);
    if (sc.see) await page.evaluate((q) => document.querySelector(q)?.scrollIntoView({ block: 'center' }), sc.see);
    const plan = async () => {if (sc.plan && !sc.noplan && process.env.RITE_PLAN !== '0') { await tap(/^100P$/); for (const n of ['ちから', 'ライフ', '零']) await tap(new RegExp(`^${n}.*を(増やす|上げる)$`)); await page.waitForTimeout(200); } };
    if (process.env.RITE_CPU && sc.hit && process.env.RITE_CPU !== 'idle') { await plan(); // 演出そのものの重さ: 決めるボタンを押してから MS ミリ秒の CPU とコマの間
      const cdp = await page.context().browser().newBrowserCDPSession(), cpu = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.reduce((n, p) => n + p.cpuTime, 0);
      if (sc.pre) { await tap(sc.pre); await page.waitForTimeout(400); }
      await page.evaluate(() => { const g = window.__gap = []; let last = performance.now(); const f = (t) => { g.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
      const c0 = await cpu(), t0 = Date.now(); (process.env.SE_LOG && console.log('HIT')), await tap(sc.hit, !!sc.pre); await page.waitForTimeout(MS); const load = (await cpu() - c0) / (Date.now() - t0) * 1e5, gap = await page.evaluate(() => { const g = window.__gap.slice(2).sort((x, y) => x - y); return [g[Math.floor(g.length * .5)], g[Math.floor(g.length * .95)], g[g.length - 1]].map((x) => Math.round(x)); });
      console.log(`演出の重さ ${scene} ${look}: CPU ${load.toFixed(0)} / コマの間(ミリ秒) 真ん中 ${gap[0]}・遅い5% ${gap[1]}・最長 ${gap[2]}`); return;
    }
    if (process.env.RITE_CPU) { // 重さ: 時計を止めずに、ブラウザ全体の CPU(1コア=100)・JS のメモリ・動いているかを測る
      const cdp = await page.context().browser().newBrowserCDPSession(), cpu = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.reduce((n, p) => n + p.cpuTime, 0);
      await page.waitForTimeout(3500); const one = await page.screenshot(), c0 = await cpu(), t0 = Date.now(); await page.waitForTimeout(5000); const load = (await cpu() - c0) / (Date.now() - t0) * 1e5, two = await page.screenshot();
      const pc = await page.context().newCDPSession(page), used = async () => { const h = await pc.send('Runtime.getHeapUsage'); return `${(h.usedSize / 1e6).toFixed(1)}+外${((h.backingStorageSize || 0) / 1e6).toFixed(1)}`; };
      const raw = await used(); await pc.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); const heap = `${raw} → 掃除後 ${await used()}`;
      console.log(`重さ ${scene} ${look}: CPU ${load.toFixed(1)} / JS(MB) ${heap} / 動いている ${!one.equals(two)}`); return;
    }
    if (process.env.KI) { /* KI_INJ */ const [k, crown] = process.env.KI.split(','); const eng = require('fs').readFileSync('/home/user/monhero/monster-hero/src/parts/43-rite-engine.jsx', 'utf8'), ki = require('fs').readFileSync('/tmp/claude-0/s/809850224666/scratchpad/ki/ki.js', 'utf8');
      await page.addScriptTag({ content: "(() => { const SOUL_RANK_AURA_IMAGES={5:'images/effects/soul_rank_V_rainbow.png'};" + eng + ki + ";window.__ki=async(k,crown)=>{window.__kiCrown=.115;const st=document.createElement('style');st.textContent='html[data-mh-refresh] [data-rfc-window]>div[data-mh-detail-head=\"soul\"]:first-child{padding-top:48px!important}html[data-mh-refresh] [data-rfc-window]>div[data-mh-detail-head=\"soul\"]:first-child .mh-soul-aura{left:-52%!important;top:-50%!important;width:204%!important;height:164%!important}html[data-mh-refresh] [data-rfc-window]>div[data-mh-detail-head=\"soul\"]:first-child>div:last-child{margin-top:-34px!important}';document.head.append(st);const now=await soulAuraBake(5,232),b=kiBank();for(const c of document.querySelectorAll('.mh-soul-aura>canvas')){const n=document.createElement('canvas');n.width=n.height=480;n.style.cssText='position:absolute;inset:0;width:100%;height:100%';c.style.visibility='hidden';c.parentElement.append(n);kiDraw(n.getContext('2d'),480,b,2140,.3,KI[k],crown?now.crown:null)}} })()" });
      await page.evaluate(([k, c]) => window.__ki(k, c === '1'), [k, crown]); await page.waitForTimeout(300); await page.screenshot({ path: OUTS }); return; }
    { await plan(); await page.mouse.click(3, 420); await page.waitForTimeout(2500); if (sc.pre) { await tap(sc.pre); await page.waitForTimeout(400); } if (process.env.OLD) await page.evaluate(() => { const o = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (x, p) => o(x, { wanted: p && p.wanted }); }); await page.evaluate(() => { window.__snd = []; window.__vis = []; }); await tap(sc.hit, !!sc.pre); await page.waitForTimeout(1500); const r = await page.evaluate(() => [window.__snd, window.__vis]); const v = r[1][0]; console.log('ずれ', scene, process.env.OLD ? '前' : '後', v && r[0].length ? r[0].map((x) => `${(x[0] - v[1]).toFixed(0)}ms(長さ${x[1].toFixed(2)}・${x[3]})`).join(' ') : JSON.stringify(r)); return; }
    await page.clock.install(); await page.clock.pauseAt(Date.now() + 1000);
    // CSS の動きも同じ時計で進める
    const css = (dt) => page.evaluate((d) => { for (const a of document.getAnimations()) { if (a.playState === 'running') a.pause(); if (a.playState === 'paused') a.currentTime = (Number(a.currentTime) || 0) + d; } }, dt);
    await plan();
    if (sc.pre) { await tap(sc.pre); await page.waitForTimeout(300); }
    if (sc.hit) { if (process.env.RITE_LUCK) await page.evaluate((v) => { Math.random = () => v; }, Number(process.env.RITE_LUCK)); if (!((process.env.SE_LOG && console.log('HIT')), await tap(sc.hit, !!sc.pre))) { await page.screenshot({ path: out.replace(/\.\w+$/, '-stop.png') }); throw new Error('決めるボタンが見つからない'); } for (let i = 0; i < (sc.plan ? 2 : 20); i += 1) { await page.waitForTimeout(sc.plan ? 25 : 60); await css(0); if (await page.evaluate(() => !document.querySelector('.mh-rite') || document.querySelector('.mh-rite[data-ready]'))) if (i > 8) break; } }
    const shots = []; let ff = null;
    if (!STILLS.length) { ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-r', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] }); }
    for (let f = 0, t = 0; f * 1000 / 30 <= MS; f += 1) {
      const next = Math.round(f * 1000 / 30), dt = next - t; if (dt > 0) { await page.clock.runFor(dt); await css(dt); } t = next;
      if (ff) { const j = await page.screenshot({ type: 'jpeg', quality: 94, animations: 'allow' }); if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r)); } else if (STILLS.length && t >= STILLS[shots.length]) shots.push(await page.screenshot({ animations: 'allow' }));
      if (STILLS.length && shots.length >= STILLS.length) break;
    }
    if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); } else { const sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp')), m = await sharp(shots[0]).metadata(); await sharp({ create: { width: m.width * shots.length, height: m.height, channels: 3, background: '#000' } }).composite(shots.map((input, i) => ({ input, left: i * m.width, top: 0 }))).png().toFile(out); }
    console.log('できた', out);
  } catch (e) { console.log('NG', e.message.split('\n')[0]); process.exitCode = 1; } finally { await s.close().catch(() => {}); server.close(); fs.rmSync(bot, { recursive: true, force: true }); }
})();
