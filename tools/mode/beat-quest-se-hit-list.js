#!/usr/bin/env node
// ビートクエスト体験版で鳴る技の音を書き出す: 3体のふつうの技・武器の技・第1章のボスの技。何が・当たりから何msに・何dBで鳴るか(下げる表と守りの音も入れた、本当に鳴る値)
//   行の最後が land の音は、敵の技を守れた時、種類の表(BEAT_QUEST_HIT_SE)に無い技では鳴らない(サクセスの表が守りの音だけに切り替えるため)
//   node tools/mode/beat-quest-se-hit-list.js --out <file.json>
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), { chromium } = require('playwright'), ROOT = path.resolve(__dirname, '../..'), G = path.join(ROOT, 'monster-hero');
const A = process.argv.slice(2), OUT = A[A.indexOf('--out') + 1];
const collect = async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((o) => srv.listen(0, o));
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), pg = await (await br.newContext({ serviceWorkers: 'block' })).newPage(); await pg.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await pg.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof BEAT_QUEST_BOUT === 'object' && typeof msxFxShow === 'function' && typeof beatQuestStoryBossOf === 'function' && typeof MonsucBoutSe === 'object', null, { timeout: 60000 });
  const R = await pg.evaluate(async () => {
    const L = [], add = async (who, sp, t, foe, look, kind) => { const v = beatQuestBoutMoveOf(sp, t, foe, look); if (!v) return L.push({ who, tech: t, none: true }); await beatQuestBoutLoad(v); const row = msxFxMoveOf(v[0], v[1]) || msxFxRowOf(v[1]); if (!row) return L.push({ who, tech: t, none: true });
      const [fsp, name] = v, K = row.k ? Math.min(1000, -msxFxKeys(row.k)[0].t) : 760, hit = 60 + K, S = msxFxShow({ name, kind: 'power', sp: fsp, dist: 1, W: 844, H: 390, G: 351, hit, cut: 40, total: hit + 1300, d: 1, ax: 200, ah: 190, aw: 60, tx: 640, th: 240, tw: 80, z: 2, rank: 3, lv: 2, res: 'hit', vl: 4, vr: 840 });
      L.push({ who, tech: t, kind, foe, key: `${fsp}/${name}`, name, lend: !!v[2], q: { ...S.times, hit }, own: row.se || null, arms: row.seArm || null }); };
    for (const sp of ['Mocchi', 'Tiger', 'Suezo']) { const w = beatQuestWeaponNamesOf(sp) || {}, own = (beatQuestTechsOf(sp) || []).map((x) => x.name); for (const t of new Set(own)) await add(sp, sp, t, false, null, 'ふつう'); for (const t of new Set([...(w.n || []), ...(w.u || [])])) if (!own.includes(t)) await add(sp, sp, t, false, null, '武器'); }
    for (let ep = 1; ep <= 10; ep++) { const f = beatQuestStoryBossOf(ep), T = beatQuestStoryFoeOriginals(`bq_story_${ep}`, f.sp, 'boss') || BEAT_QUEST_FOE_LOOK_TECHS[BEAT_QUEST_LOOK_TECH_OF[f.look] || f.look] || beatQuestTechsOf(f.sp); for (const t of T) await add(`第${ep}話 ${f.name}`, f.sp, t.name, true, f.look, 'ボス'); }
    return { L, T: await (await fetch('data/monsuc-bout-se.json')).json() };
  }); await br.close(); srv.close(); return R;
};
const X = vm.runInNewContext(fs.readFileSync(path.join(G, 'src/parts/39-beat-quest-fx-se.jsx'), 'utf8') + ';({beatQuestBoutSeList,beatQuestBoutTrim,beatQuestFoeOwnSe,beatQuestFoeGuardSe,beatQuestFoeTrim})', { Math, Object, Set, Number });
const table = (T, q, name) => { const h = T.tech[`${q.fam}/${name}`] || T.tech[name]; if (!h) return null; const db = T.master + (h[1] || 0), mk = q.marks || {};
  return [...T.rows[h[0]][0].map((r) => [r, 0]), ...T.rows[h[0]][1].map((r) => [r, 1])].flatMap(([[key, n, off, d, rate = 1, step], land]) => { const [at, pick] = key.split('#'), multi = (q.multi && q.multi.length ? q.multi : [0]).map((v) => q.hit + v);
    let t = mk[at] != null && !['hit', 'multi', 'mid', 'last'].includes(at) ? [].concat(mk[at]).map((v) => q.hit + v) : at === 'multi' ? multi : at === 'mid' ? multi.slice(0, -1) : at === 'last' ? multi.slice(-1) : [].concat(q[at]).filter(Number.isFinite);
    if (pick != null) { const [a, b] = pick.includes('-') ? pick.split('-').map((v, i) => (v === '' ? 99 * i : +v)) : [+pick, +pick]; t = t.slice(a, b + 1); }
    const s = n.replace('{m}', '1').replace('{n}', '1'), f = s.includes(':') ? `audio/se-${s.replace(':', '-')}.mp3` : `audio/se-mb-${s}.mp3`; return t.map((v, i) => [v + off, f, db + d, rate * (step ? step ** i : 1), land ? 'land' : 'go']); }); };
if (require.main === module) (async () => {
  const { L, T } = await collect();
  for (const m of L) { if (m.none) continue; const q = m.q, d = X.beatQuestBoutTrim(m.key) + (m.foe ? X.beatQuestFoeTrim(m.key) : 0), rel = (l, tag) => l.map(([t, f, db, r = 1, at]) => [Math.round(t - q.hit), f.replace(/^audio\/se-|\.mp3$/g, ''), +(db + d).toFixed(1), r, tag, at]);
    const tech = m.own ? X.beatQuestFoeOwnSe(q, m.own) : table(T, q, m.name); m.src = m.own ? '技の行' : 'サクセスの表'; m.list = [...rel(tech || [], '技'), ...rel(X.beatQuestBoutSeList(q, m.foe ? 1 : 2, {}), '土台'), ...(m.foe ? rel(X.beatQuestFoeGuardSe(q, 1), '守り') : [])].sort((a, b) => a[0] - b[0]); if (!tech) m.noTable = true; }
  fs.writeFileSync(OUT, JSON.stringify(L)); console.log(`${L.length}技`, L.filter((m) => m.none || m.noTable).map((m) => `${m.who}/${m.tech}`));
})().catch((e) => { console.error(e); process.exit(1); });
module.exports = { collect, table, X };
