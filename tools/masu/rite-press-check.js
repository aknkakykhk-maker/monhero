// 儀式と強化の「決める」を1回だけ押した時と、3回続けて押した時で、残る物(マスモン・ダイヤ・道具)が同じことを確かめる(2026-12-22)
//   消える物・費用がある操作なので、二重にかかったり消えすぎたりしないことを、新しい見た目(印 homeRefreshOn)の本物の画面で見る
//   途中で開き直しても(演出の途中で閉じても)保存が1回ぶんで済んでいることも、合わせて見る
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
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
  染色: { go: [...DETAIL, /を染色$/, /^赤$/], hit: /^この色に染める$/, rite: true, plain: true, mute: true, keep: true, bondUp: 37 }, // keep = 途中の窓(マスモンの詳細)を閉じない / plain = 白い影を使わない演出 / mute = 専用の音がまだ無い / bondUp = 神殿の4点が無く、染色は4点
  固有技の強化: { go: [...DETAIL, /の仮配分を増やす$/], hit: /^強化を確定$/ },
  魂格特性: { go: [/^M\/B管理/, /^マスモン/, /トクセイ/, /魂格特性/, /^闘魂/, /^\+1$/], hit: /^強化を決定$/ },
  通常強化: { go: [...DETAIL, /強化$/, /^10P$/, /^ちからを増やす$/], hit: /使って強化する$/ },
  超越強化: { go: [...DETAIL, /強化$/, /^超越強化$/, /^10P$/, /^ちからの基礎値を増やす$/], hit: /超越強化する$/ },
};
// 仲良し度の点(2 になるのは 60点から)。ふつうは上がらない所に置く。上がる回(up)は、ログインの20点と神殿の4点の後、儀式の8点でちょうど越える所に置く
//   (前は置いていなかったので、途中で助手に話しかけた回数しだいで、たまに境目を越えて落ちていた。2026-12-23)
const BOND_FLAT = 61, BOND_UP = 33, UPS = ['合体', '限界突破', '寄付', '染色'];
// 台が重いと、押す前に演出が終わっている(そのあとの1回目の押しは、飛ばすのでなく閉じるになる)。その時だけ最初からやり直す。3回とも遅ければ落とす
const LATE = '押す前に演出が終わっていた(台が重い)';
const run = async (port, name, times, up = false) => {
  const k = KINDS[name], out = fs.mkdtempSync(path.join(os.tmpdir(), 'rite-press-')), report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: { chromium }, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => .3, persona: 'rite-press', report }), { page } = s, errors = []; page.on('pageerror', (e) => errors.push(e.message));
  try {
    await prepareVeteran(s);
    await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__raf = 0; window.requestAnimationFrame = (f) => raf((t) => { if (f.name !== 'soulAuraTick') window.__raf += 1; f(t); }); // 戻った一覧に並ぶ魂格オーラは、画面にある間ずっと動く物なので数えない
      const made = window.__cv = [], create = document.createElement.bind(document); document.createElement = (n, o) => { const e = create(n, o); if (String(n).toLowerCase() === 'canvas') made.push(new WeakRef(e)); return e; }; });
    // 閉じた後に、演出の描く時計(1秒に何回)と、演出の中にあった canvas の画素(MB)が残っていないか
    const idle = async () => { const a = await page.evaluate(() => [window.__raf, performance.now()]); await page.waitForTimeout(1500); return page.evaluate(([n, t]) => ({ raf: (window.__raf - n) / (performance.now() - t) * 1000, px: window.__cv.reduce((m, r) => { const c = r.deref(); return m + (c && !c.isConnected && c.closest('.mh-rite') ? c.width * c.height * 4 : 0); }, 0) / 1e6 }), a); };
    await page.addInitScript((n) => { window.__riteBond = n; }, up ? k.bondUp || BOND_UP : BOND_FLAT);
    await page.addInitScript(() => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); if (localStorage.getItem('mh_rite_press')) return; localStorage.setItem('mh_rite_press', '1');
      const m = (id, baseId, name, extra) => ({ id, baseId, name, createdAt: 1, ...extra }), top = { bondXp: 1e13, rebirthCount: 35 };
      localStorage.setItem('mh_masu_mons', JSON.stringify([m('p1', 'Golem', 'ゴーレム', { bondXp: 9e6 }), m('p2', 'Ham', 'ハム', { bondXp: 9000 }), m('p3', 'Mocchi', 'モッチー', { bondXp: 9e8 }), m('p4', 'Tiger', 'テンセイ', { ...top, rebirthCount: 30, levelCap: 180 }), m('p5', 'Pixie', 'チョウエツ', { ...top, levelCap: 400 }), m('p6', 'Suezo', 'シンカ', { ...top, levelCap: 500, transcended: true, soulRankStage: 0 }), m('p7', 'Zan', 'ノビシロ', { uniqueSkillPoints: 5, ...top, levelCap: 500, transcended: true, transcendPoints: 200 }), m('p8', 'Oboro', 'トクセイ', { ...top, levelCap: 600, transcended: true, soulRankStage: 1, soulPointMaxReachedLevel: 600 })]));
      localStorage.setItem('mh_assistant_bond_v1', JSON.stringify({ points: window.__riteBond })); localStorage.setItem('mh_gold', '99999999'); localStorage.setItem('mh_owned_items', JSON.stringify({ rainbow_psyche: 6000, hero_proof: 300, dye_mock: 9 })); } catch (_) { /* 種が無ければ下で止まる */ } });
    await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const tap = async (re, n = 1, last = false) => { for (let i = 0; i < 16; i += 1) { if (await page.evaluate(([src, c, tail]) => { const q = new RegExp(src), all = [...document.querySelectorAll('button')], b = (tail ? all.reverse() : all).find((e) => !e.disabled && e.getClientRects().length && [e.getAttribute('aria-label'), e.innerText].some((t) => q.test((t || '').replace(/\s+/g, ' ').trim()))); if (!b) return false; for (let j = 0; j < c; j += 1) b.click(); return true; }, [re.source, n, last])) return true; await page.waitForTimeout(250); } return false; };
    for (const re of k.go) { if (!(await tap(re))) throw new Error(`${name}: 押せない ${re}`); await page.waitForTimeout(500); if (k.rite && !k.keep) await s.dismissOverlays(3); }
    if (k.fill) { await page.fill(...k.fill); await page.waitForTimeout(300); } if (k.pre) { await tap(k.pre); await page.waitForTimeout(300); }
    const read = () => page.evaluate(() => { const v = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } }; const drop = (o) => { if (Array.isArray(o)) return o.map(drop); if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).filter(([x]) => !/(At|timestamp)$/i.test(x)).map(([x, y]) => [x, drop(y)])); return o; }; return JSON.stringify([v('mh_gold'), v('mh_owned_items'), drop(v('mh_masu_mons'))]); });
    const before = await read();
    // 押してから鳴らす指示を全部控える(押した音は数えない)。前からの音と新しい音が、同時に鳴っていないかを見る
    await page.evaluate(() => { const log = window.__se = []; for (const k of ['playSeFile', 'fgPlaySeFile']) { const o = Audio_[k]; Audio_[k] = (src, ...x) => { log.push(String(src).replace(/^audio\/|\.mp3$/g, '')); return o(src, ...x); }; } for (const k of Object.keys(Audio_.se)) { const o = Audio_.se[k]; if (typeof o !== 'function' || /^(tap|select|decide|cancel|back|button)/i.test(k)) continue; Audio_.se[k] = (...x) => { log.push(`se.${k}`); return o(...x); }; } });
    if (!(await tap(k.hit, times, !!k.last))) throw new Error(`${name}: 決めるボタンが無い`);
    if (k.rite || up) await page.waitForSelector('.mh-rite[data-ready]', { timeout: 8000 }); else await page.waitForTimeout(k.wait || 500);
    // 上がる回は、儀式が画面にある間をずっと見る(寄付の儀式は1.5秒で自分で終わるので、決まった時刻に1回見るのでは外れる)
    const during = !up ? null : await page.evaluate(async () => { const t0 = performance.now(); let hit = false, se = window.__se.slice(); while (document.querySelector('.mh-rite') && performance.now() - t0 < 1200) { if (document.querySelector('[data-reward-fx="happy"]')) hit = true; se = window.__se.slice(); await new Promise((f) => setTimeout(f, 30)); } return { hit, se }; }); // 音も、儀式が画面にある間の分だけを数える(寄付はすぐ終わるので、重い台では終わった後の札の音まで数えていた)
    const mid = await read(), sound = await page.evaluate(() => window.__se.slice()); let closed = true;
    // 白い影が、元の絵と同じ大きさ・位置に重なるか(絵ごとの調整を写し忘れると、小さくずれる)
    const white = !k.rite || k.plain ? null : await page.evaluate(() => { const c = document.querySelector('.mh-rite canvas[data-white]'), q0 = c && c.parentElement.previousElementSibling, a = q0 && (q0.matches('img') ? q0 : q0.querySelector('img,canvas')); if (!c || !a) return 999; const p = c.getBoundingClientRect(), q = a.getBoundingClientRect(); return Math.max(Math.abs(p.left - q.left), Math.abs(p.top - q.top), Math.abs(p.width - q.width), Math.abs(p.height - q.height)); });
    // 押すのは画面の中で1度に済ませる(演出中かを見る → その場所に演出が見えているかを見る → 押す)。page.click は押す前に待つので、重い台ではその間に演出が終わる
    const press = (skip) => page.evaluate((first) => { const r = document.querySelector('.mh-rite'); if (!r || (first && !r.querySelector('.mh-rite-skip'))) return 'late'; const at = document.elementFromPoint(60, 60); if (!at || !r.contains(at)) return `上に ${at ? `${at.tagName}.${String(at.getAttribute('class') || '').slice(0, 80)}` : 'なし'}`; at.click(); return 'ok'; }, skip);
    const must = async (skip) => { const got = await press(skip); if (got === 'late') { if (up) return; throw new Error(LATE); } if (got !== 'ok') throw new Error(`演出の上に別の物が重なっていて押せない(${got})`); }; // 上がる回は、長く見たあとなので、終わっていてもよい
    if (k.rite) { if (!k.plain) await page.waitForTimeout(300); await must(!up); await page.waitForTimeout(150); if (k.close) await tap(k.close); else await must(false); await page.waitForTimeout(400); closed = await page.evaluate(() => !document.querySelector('.mh-rite')); }
    const later = !up ? null : await page.waitForSelector('[data-reward-fx="happy"]', { timeout: 8000 }).then(() => true, () => false);
    await page.waitForTimeout(400); return { over: !!during && during.hit, later, before, white, mid, sound: during ? during.se : sound, after: await read(), closed, errors, still: k.rite || k.wait ? await idle() : null };
  } finally { await s.close().catch(() => {}); fs.rmSync(out, { recursive: true, force: true }); }
};
(async () => {
  const only = process.argv.slice(2), names = Object.keys(KINDS).filter((n) => !only.length || only.includes(n)), server = await serve(), port = server.address().port, jobs = names.flatMap((n) => [[n, 1], [n, 3], ...(UPS.includes(n) ? [[n, 'up']] : [])]), got = {};
  const worker = async () => { while (jobs.length) { const [n, t] = jobs.shift(); for (let i = 0; i < 3; i += 1) { got[`${n}${t}`] = await run(port, n, t === 'up' ? 1 : t, t === 'up').catch((e) => ({ fail: e.message.split('\n')[0] })); if (got[`${n}${t}`].fail !== LATE) break; } } };
  await Promise.all([1, 2, 3, 4].map(worker)); server.close();
  for (const n of names) { const a = got[`${n}1`], b = got[`${n}3`], u = got[`${n}up`];
    if (u) { ck(`${n}: 仲良し度のLvがちょうど上がっても、最後まで進めた`, !u.fail, u.fail);
      if (!u.fail) { ck(`${n}: Lvアップの札は、儀式の間は出ない(音も重ならない)`, !u.over && (KINDS[n].mute ? !u.sound.length : u.sound.length === 1 && /^se-rt-/.test(u.sound[0])), `札 ${u.over ? '出た' : '出ない'}・音 ${u.sound.join(' と ')}`); ck(`${n}: 儀式が終わったら、Lvアップの札が出る`, u.later); } }
    if (a.fail || b.fail) { ck(`${n}: 最後まで進めた`, false, a.fail || b.fail); continue; }
    ck(`${n}: 1回押すと、ちゃんと進む`, a.before !== a.after); const kept = (x) => { if (!KINDS[n].dice) return x; const [gold, items, mons] = JSON.parse(x); return JSON.stringify([gold, items, (mons || []).length]); }; ck(`${n}: 3回続けて押しても、残る物は1回と同じ`, kept(a.after) === kept(b.after)); if (!KINDS[n].mute) ck(`${n}: 鳴る音は1本だけ(前からの音と重ならない)`, a.sound.length === 1 && b.sound.length === 1 && /^se-rt-/.test(a.sound[0]), `1回 ${a.sound.join(' と ') || 'なし'} / 3回 ${b.sound.join(' と ') || 'なし'}`); ck(`${n}: 演出の前に保存が済んでいる`, a.mid === a.after && b.mid === b.after); if (a.still) ck(`${n}: 閉じた後に、描く時計と canvas が残らない`, [a, b].every((x) => x.still.raf < 3 && x.still.px < .1), JSON.stringify([a.still, b.still])); if (KINDS[n].rite) {  ck(`${n}: ${KINDS[n].close ? '飛ばして、戻るボタンで閉じる' : '2回押すと閉じる'}`, a.closed && b.closed); if (!KINDS[n].plain) ck(`${n}: 白い影が元の絵と重なる`, a.white < 2, `ずれ ${a.white}px`); } ck(`${n}: JSエラーが無い`, !a.errors.length && !b.errors.length, a.errors[0] || b.errors[0]); }
  process.exit(ng ? 1 : 0);
})();
