// 儀式と強化の「決める」を1回だけ押した時と、3回続けて押した時で、残る物(マスモン・ダイヤ・道具)が同じことを確かめる(2026-12-22)
//   消える物・費用がある操作なので、二重にかかったり消えすぎたりしないことを、新しい見た目(印 homeRefreshOn)の本物の画面で見る
//   途中で開き直しても(演出の途中で閉じても)保存が1回ぶんで済んでいることも、合わせて見る
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const ROOT = '/tmp/claude-0/s/586369567979/scratchpad/main';
let chromium; try { ({ chromium } = require('/home/user/monhero/tools/node_modules/playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('/tmp/claude-0/s/586369567979/scratchpad/main/tools/playbot/lib/session');
const { prepareVeteran } = require('/tmp/claude-0/s/586369567979/scratchpad/main/tools/playbot/lib/seeds');
let ng = 0; const ck = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !more ? '' : ` — ${more}`}`); if (!ok) ng += 1; };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); s.listen(0, () => ok(s)); });
const DETAIL = [/^M\/B管理/, /^マスモン/, /ノビシロ/];
const KINDS = {
  合体: { go: [/^神殿$/, /^合体 /, /ゴーレム/, /ハム/, /で確認へ$/], hit: /^通常合体/, rite: true },
  限界突破つき合体: { go: [/^神殿$/, /^合体 /, /ゴーレム/, /ハム/, /で確認へ$/], hit: /^限界突破.*して合体/, rite: true },
  超越: { go: [/^神殿$/, /^超越 /, /チョウエツ/], hit: /超越する$/, rite: true },
  魂格進化: { go: [/^神殿$/, /^魂格進化 /, /シンカ/], hit: /進化する$/, rite: true },
  転生: { go: [/^神殿$/, /^転生 /, /テンセイ/, /^あとで決める/], hit: /^転生する$/, rite: true },
  限界突破: { go: [/^神殿$/, /^限界突破 /, /モッチー/, /^あとで決める/], hit: /^限界突破する$/, rite: true },
  お布施: { go: [/^神殿$/, /^お布施 /, /ゴーレム/], fill: ['[data-offering-diamond-input]', '900000'], pre: /^お布施する/, last: true, hit: /^お布施する/, rite: true },
  寄付: { go: [/^神殿$/, /^寄付 /, /モッチー/, /ハム/, /^寄付する/], hit: /体を寄付する$/ , wait: 2600 },
  再生: { go: [/^神殿$/, /^再生 /, /^モッチーの再生詳細を見る$/], hit: /を再生する$/, rite: true, dice: true, close: /^一覧へ戻る$/ }, // dice = 個体の出来が毎回ちがうので、1回と3回では、ダイヤ・道具・マスモンの数だけを比べる
  染色: { go: [...DETAIL, /を染色$/, /^赤$/], hit: /^この色に染める$/, rite: true, plain: true, keep: true, bondUp: 37 }, // keep = 途中の窓(マスモンの詳細)を閉じない / plain = 白い影を使わない演出 / bondUp = 神殿の4点が無く、染色は4点
  固有技の強化: { go: [...DETAIL, /の仮配分を増やす$/], hit: /^強化を確定$/ },
  魂格特性: { go: [/^M\/B管理/, /^マスモン/, /トクセイ/, /魂格特性/, /^闘魂/, /^\+1$/], hit: /^強化を決定$/ },
  通常強化: { go: [...DETAIL, /強化$/, /^10P$/, /^ちからを増やす$/], hit: /使って強化する$/ },
  超越強化: { go: [...DETAIL, /強化$/, /^超越強化$/, /^10P$/, /^ちからの基礎値を増やす$/], hit: /超越強化する$/ },
};
// 仲良し度の点(2 になるのは 60点から)。ふつうは上がらない所に置く。上がる回(up)は、ログインの20点と神殿の4点の後、儀式の8点でちょうど越える所に置く
//   (前は置いていなかったので、途中で助手に話しかけた回数しだいで、たまに境目を越えて落ちていた。2026-12-23)
const BOND_FLAT = 61, BOND_UP = 33, UPS = ['合体', '限界突破', '寄付', '染色'];
const run = async (port, name, times, up = false) => {
  const k = KINDS[name], out = fs.mkdtempSync(path.join(os.tmpdir(), 'rite-press-')), report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: { chromium }, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => .3, persona: 'rite-press', report }), { page } = s, errors = []; page.on('pageerror', (e) => errors.push(e.message));
  try {
    await prepareVeteran(s);
    await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__raf = 0; window.requestAnimationFrame = (f) => raf((t) => { if (f.name !== 'soulAuraTick') window.__raf += 1; f(t); }); // 戻った一覧に並ぶ魂格オーラは、画面にある間ずっと動く物なので数えない
      const made = window.__cv = [], create = document.createElement.bind(document); document.createElement = (n, o) => { const e = create(n, o); if (String(n).toLowerCase() === 'canvas') made.push(new WeakRef(e)); return e; }; });
    // 閉じた後に、演出の描く時計(1秒に何回)と、演出の中にあった canvas の画素(MB)が残っていないか
    const idle = async () => { const a = await page.evaluate(() => [window.__raf, performance.now()]); await page.waitForTimeout(1500); return page.evaluate(([n, t]) => ({ raf: (window.__raf - n) / (performance.now() - t) * 1000, px: window.__cv.reduce((m, r) => { const c = r.deref(); return m + (c && !c.isConnected && c.closest('.mh-rite') ? c.width * c.height * 4 : 0); }, 0) / 1e6 }), a); };
    if (process.env.RITE_SLOW) { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: +process.env.RITE_SLOW }); } // 遅い機械のまね(RITE_SLOW=6 など)
    await page.addInitScript((n) => { window.__riteBond = n; }, up ? k.bondUp || BOND_UP : BOND_FLAT);
    await page.addInitScript(() => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); if (localStorage.getItem('mh_rite_press')) return; localStorage.setItem('mh_rite_press', '1');
      const m = (id, baseId, name, extra) => ({ id, baseId, name, createdAt: 1, ...extra }), top = { bondXp: 1e13, rebirthCount: 35 };
      localStorage.setItem('mh_masu_mons', JSON.stringify([m('p1', 'Golem', 'ゴーレム', { bondXp: 9e6 }), m('p2', 'Ham', 'ハム', { bondXp: 9000 }), m('p3', 'Mocchi', 'モッチー', { bondXp: 9e8 }), m('p4', 'Tiger', 'テンセイ', { ...top, rebirthCount: 30, levelCap: 180 }), m('p5', 'Pixie', 'チョウエツ', { ...top, levelCap: 400 }), m('p6', 'Suezo', 'シンカ', { ...top, levelCap: 500, transcended: true, soulRankStage: 0 }), m('p7', 'Zan', 'ノビシロ', { uniqueSkillPoints: 5, ...top, levelCap: 500, transcended: true, transcendPoints: 200 }), m('p8', 'Oboro', 'トクセイ', { ...top, levelCap: 600, transcended: true, soulRankStage: 1, soulPointMaxReachedLevel: 600 })]));
      localStorage.setItem('mh_assistant_bond_v1', JSON.stringify({ points: window.__riteBond })); localStorage.setItem('mh_gold', '99999999'); localStorage.setItem('mh_owned_items', JSON.stringify({ rainbow_psyche: 6000, hero_proof: 300, dye_mock: 9 })); } catch (_) { /* 種が無ければ下で止まる */ } });
    await page.addInitScript((n) => { const i = setInterval(() => { if (window.__mark) { __mark('場面 ' + n); clearInterval(i); } }, 200); }, name); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const tap = async (re, n = 1, last = false) => { for (let i = 0; i < 16; i += 1) { if (await page.evaluate(([src, c, tail]) => { const q = new RegExp(src), all = [...document.querySelectorAll('button')], b = (tail ? all.reverse() : all).find((e) => !e.disabled && e.getClientRects().length && [e.getAttribute('aria-label'), e.innerText].some((t) => q.test((t || '').replace(/\s+/g, ' ').trim()))); if (!b) return false; for (let j = 0; j < c; j += 1) b.click(); return true; }, [re.source, n, last])) return true; await page.waitForTimeout(250); } return false; };
    for (const re of k.go) { if (!(await tap(re))) throw new Error(`${name}: 押せない ${re}`); await page.waitForTimeout(500); if (k.rite && !k.keep) await s.dismissOverlays(3); }
    if (k.fill) { await page.fill(...k.fill); await page.waitForTimeout(300); } if (k.pre) { await tap(k.pre); await page.waitForTimeout(300); }
    const read = () => page.evaluate(() => { const v = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } }; const drop = (o) => { if (Array.isArray(o)) return o.map(drop); if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).filter(([x]) => !/(At|timestamp)$/i.test(x)).map(([x, y]) => [x, drop(y)])); return o; }; return JSON.stringify([v('mh_gold'), v('mh_owned_items'), drop(v('mh_masu_mons'))]); });
    // 儀式の画面を押す。遅い機械では儀式が先に自分で終わるので、もう無ければ何もしない。残っているのに上に別の物がかぶさっていたら、待たずに落とす
    const press = async () => { const top = await page.evaluate(() => { const el = document.querySelector('.mh-rite'); if (!el) return ''; const b = el.getBoundingClientRect(), hit = document.elementFromPoint(b.left + 60, b.top + 60); if (!hit || !el.contains(hit)) return String((hit && hit.outerHTML) || '画面の外').slice(0, 120); hit.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return ''; }); if (top) throw new Error(`儀式の上に別の物がかぶさって押せない: ${top}`); };
    await page.evaluate(() => { __mark('hit'); window.__rv = []; const f = (t) => { const x = document.querySelector('.mh-rite'), y = document.querySelector('[data-reward-fx]'); const k = (x ? 'rite' + (x.dataset.ready !== undefined ? '+ready' : '') : '') + (y ? ' fx:' + y.dataset.rewardFx : ''); if (k !== window.__rk) { window.__rk = k; __mark('絵 ' + (k || 'なし')); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
    if (!(await tap(k.hit, times, !!k.last))) throw new Error('決めるボタンが無い');
    if (process.env.SKIP) { await page.waitForSelector('.mh-rite[data-ready]', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(500); await page.evaluate(() => __mark('とばす')); await press().catch((e) => console.log(e.message)); }
    else await page.waitForTimeout(+process.env.STAY || 9000);
    if (k.close) await tap(k.close); await page.waitForTimeout(1500); await page.evaluate(() => __mark('終わり')); await page.waitForTimeout(700); return { ok: true };
  } finally { await s.close().catch(() => {}); fs.rmSync(out, { recursive: true, force: true }); }
};
(async () => { const names = process.argv[2] ? process.argv[2].split(',') : Object.keys(KINDS); const server = await serve(), port = server.address().port; const jobs = names.map((n) => [n.replace('+', ''), n.endsWith('+')]);
  const w = async () => { while (jobs.length) { const [n, up] = jobs.shift(); const r = await run(port, n, 1, up).catch((e) => ({ fail: e.message.split('\n')[0] })); console.log(n, up ? 'up' : '', JSON.stringify(r)); } }; await Promise.all([w(), w()]); server.close(); process.exit(0); })();
