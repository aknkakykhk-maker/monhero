#!/usr/bin/env node
// ビートクエスト体験版で鳴る技の音を書き出す: 3体のふつうの技・武器の技・第1章のボスの技。何が・当たりから何msに・何dBで鳴るか(下げる表と守りの音も入れた、本当に鳴る値)
//   見る所: 全部の技に種類がある / 絵の当たり1つずつに当たりの音がある(70ms より詰まった連打は間引く)/ 守りのどの段・とどめ・会心でも山が 1.0 を超えない / 守れた合図は技の音より小さい
//   node tools/mode/beat-quest-hit-se-check.js [--out <file.json>] [--trim]     --trim = 下げる表(39-beat-quest-hit-se.jsx の trim)を作り直す
//   28体(BEAT_QUEST_HIT_KIDS)は、なかまごとに1体で、動きの全部を調べる
//   似具合(同じボスの技どうし)は python3 -I tools/art-sources/battle-se/hit-similar.py --list <file.json>
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process'), { chromium } = require('playwright'), ROOT = path.resolve(__dirname, '../..'), G = path.join(ROOT, 'monster-hero');
const A = process.argv.slice(2), OUT = A.includes('--out') ? A[A.indexOf('--out') + 1] : '';
const collect = async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((o) => srv.listen(0, o));
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), pg = await (await br.newContext({ serviceWorkers: 'block' })).newPage(); await pg.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await pg.addInitScript(() => { window.__mhBeatQuestAll31 = true; }); // 28体の技(公開の印は、この検査のブラウザの中だけ)
  await pg.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof BEAT_QUEST_BOUT === 'object' && typeof msxFxShow === 'function' && typeof beatQuestStoryBossOf === 'function' && typeof MonsucBoutSe === 'object', null, { timeout: 60000 });
  const R = await pg.evaluate(async () => {
    const L = [], far = [], add = async (who, sp, t, foe, look, kind, form) => { const v = beatQuestBoutMoveOf(sp, t, foe, look); if (!v) return L.push({ who, tech: t, none: true }); await beatQuestBoutLoad(v); const row = msxFxMoveOf(v[0], v[1]) || msxFxRowOf(v[1]); if (!row) return L.push({ who, tech: t, none: true });
      const [fsp, name] = v, K = row.k ? Math.min(row.bqLead || 1000, -msxFxKeys(row.k)[0].t) : 760, hit = 60 + K, S = msxFxShow({ name, kind: 'power', sp: fsp, dist: 1, W: 844, H: 390, G: 351, hit, cut: 40, total: hit + 1300, d: 1, ax: 200, ah: 190, aw: 60, tx: 640, th: 240, tw: 80, z: 2, rank: 3, lv: 2, res: 'hit', vl: 4, vr: 840 });
      const lent = (!row.se && ((MSX_FX_MOVES.bqfoe || {}).seOf || {})[name]) || '', [fam, src] = lent ? lent.split('/') : [S.times.fam, name]; // 絵だけを替えた敵の技は、元の技の音の並びで鳴る(舞台と同じ引き方)
      const files = beatQuestHitSeFiles(beatQuestHitSeRow(v, t, form), foe), at = beatQuestHitSeRow([fsp, src], t, form); L.push({ who, tech: form ? `${t}#${form}` : t, kind, foe, key: `${fsp}/${name}`, name: src, move: name, rid: (at || {}).id, same: !!at && files.join() === beatQuestHitSeFiles(at, foe).join(), lend: !!v[2], q: { ...S.times, hit, fam }, own: (form && (row.seArm || {})[form]) || row.se || null, arms: form ? null : row.seArm || null }); };
    for (const sp of ['Mocchi', 'Tiger', 'Suezo']) { const w = beatQuestWeaponNamesOf(sp) || {}, own = (beatQuestTechsOf(sp) || []).map((x) => x.name); for (const t of new Set(own)) await add(sp, sp, t, false, null, 'ふつう'); for (const t of new Set([...(w.n || []), ...(w.u || [])])) if (!own.includes(t)) await add(sp, sp, t, false, null, '武器'); for (const k of BEAT_QUEST_HIT_ROWS.keys()) if (k.startsWith(`${sp}/`) && k.includes('#') && !k.endsWith('#boss')) { const [t, form] = k.slice(sp.length + 1).split('#'); await add(sp, sp, t, false, null, '武器', form); } }
    for (const [f, rows] of Object.entries(BEAT_QUEST_HIT_KIDS)) { const sp = Object.keys(MSX_FX_FAMILY).find((k) => MSX_FX_FAMILY[k] === f); for (const x of rows.split(' ')) await add(`28体 ${sp}`, sp, x.slice(0, x.lastIndexOf(':')), false, null, '28体'); }
    for (let ep = 1; ep <= 10; ep++) { const f = beatQuestStoryBossOf(ep), T = beatQuestStoryFoeOriginals(`bq_story_${ep}`, f.sp, 'boss') || BEAT_QUEST_FOE_LOOK_TECHS[BEAT_QUEST_LOOK_TECH_OF[f.look] || f.look] || beatQuestTechsOf(f.sp); for (const t of T) { await add(`第${ep}話 ${f.name}`, f.sp, t.name, true, f.look, 'ボス'); const v = beatQuestBoutMoveOf(f.sp, t.name, true, f.look), id = (x) => (beatQuestHitSeRow(x, t.name, '-') || {}).id; if (id(v) !== id([v[0], `bq:${t.name}`])) far.push(`第${ep}話 ${t.name}`); } }
    return { far, L, T: await (await fetch('data/monsuc-bout-se.json')).json() };
  }); await br.close(); srv.close(); return R;
};
const SRC = ['39-beat-quest-fx-se.jsx', '39-beat-quest-hit-se.jsx'].map((f) => fs.readFileSync(path.join(G, 'src/parts', f), 'utf8')).join('\n');
const X = vm.runInNewContext(`${SRC};({beatQuestBoutSeList,beatQuestBoutTrim,beatQuestFoeOwnSe,beatQuestFoeGuardSe,beatQuestFoeTrim,beatQuestHitSeOf,beatQuestHitSeFiles,beatQuestHitSeList,beatQuestHitSeBack,beatQuestHitSeTimes,beatQuestHitSeAhead,BEAT_QUEST_HIT_SE,BEAT_QUEST_HIT_ROWS,BEAT_QUEST_HIT_KIDS})`, { Math, Object, Set, Map, Number, String });
// サクセスの表の音(種族/名前 → 時刻・ファイル・dB・高さ)。under = 当たりの音だけのずらし
const table = (T, q, name, under = 0) => { const h = T.tech[`${q.fam}/${name}`] || T.tech[name]; if (!h) return null; const db = T.master + (h[1] || 0), mk = q.marks || {};
  return [...T.rows[h[0]][0].map((r) => [r, 0]), ...T.rows[h[0]][1].map((r) => [r, under])].flatMap(([[key, n, off, d, rate = 1, step], low]) => { const [at, pick] = key.split('#'), multi = (q.multi && q.multi.length ? q.multi : [0]).map((v) => q.hit + v);
    let t = mk[at] != null && !['hit', 'multi', 'mid', 'last'].includes(at) ? [].concat(mk[at]).map((v) => q.hit + v) : at === 'multi' ? multi : at === 'mid' ? multi.slice(0, -1) : at === 'last' ? multi.slice(-1) : [].concat(q[at]).filter(Number.isFinite);
    if (pick != null) { const [a, b] = pick.includes('-') ? pick.split('-').map((v, i) => (v === '' ? 99 * i : +v)) : [+pick, +pick]; t = t.slice(a, b + 1); }
    const s = n.replace('{m}', '1').replace('{n}', '1'), f = s.includes(':') ? `audio/se-${s.replace(':', '-')}.mp3` : `audio/se-mb-${s}.mp3`; return t.map((v, i) => [v + off, f, db + d + low, rate * (step ? step ** i : 1)]); }); };
// 本当に鳴る並び(下げる表は入れる前)。guard = null 味方・0〜2 守りの段
const listOf = (T, q0, name, own, w, tier, guard, o = {}) => { const q = X.beatQuestHitSeTimes(q0, w, o.ko), back = X.beatQuestHitSeBack(q, w, X.beatQuestBoutSeList(q, tier, o), X.beatQuestFoeOwnSe(q, own)); return [...(own ? [] : table(T, q, name, X.BEAT_QUEST_HIT_SE.under) || []), ...back, ...X.beatQuestHitSeList(q, w, guard)]; };
const rowOf = (id) => [...X.BEAT_QUEST_HIT_ROWS.values()].find((w) => w.id === id) || null; // 画面の引き方で決まった行を、名前で受け取る
const SR = 22050, pcm = new Map(), dec = (f) => { if (!pcm.has(f)) { const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(G, f), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 27 }); pcm.set(f, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); } return pcm.get(f); };
const peak = (L) => { const x = new Float32Array(SR * 6); for (const [t0, f, d, r = 1] of L) { const s = dec(f), g = 10 ** (d / 20), a = Math.round(Math.max(0, t0) / 1000 * SR); for (let i = 0; i < s.length / r && a + i < x.length; i++) x[a + i] += g * s[i * r | 0]; } let p = 0; for (const v of x) if (Math.abs(v) > p) p = Math.abs(v); return p; };
if (require.main === module) (async () => {
  let ng = 0; const ok = (n, v, more = '') => { console.log(`${v ? 'OK' : 'NG'}: ${n}${v ? '' : ' — ' + more}`); if (!v) ng++; };
  const { L, T, far } = await collect(), none = [], gap = [], loud = [], orb = [], trims = new Map(), used = new Set(), S = X.BEAT_QUEST_HIT_SE, TRIM = A.includes('--trim');
  for (const m of L) { const w = m.none ? null : rowOf(m.rid); if (!w) { none.push(`${m.who}/${m.tech}`); continue; } used.add(w.id); m.id = w.id; m.w = w; const q = X.beatQuestHitSeTimes(m.q, w), owns = [m.own, ...Object.values(m.arms || {})].filter((v, i) => v || !i);
    const main = X.beatQuestHitSeList(q, w, m.foe ? 1 : null), hits = (q.multi && q.multi.length ? q.multi : [0]).slice(0, w.n), h = main.filter(([, f]) => /-h-/.test(f)); if (hits.some((v) => !h.some(([t]) => Math.abs(t - q.hit - v) < 71))) gap.push(`${m.who}/${m.tech}`);
    if (main.some(([t, f, db]) => /-g-/.test(f) && db - 4 >= Math.max(...h.filter(([v]) => Math.abs(v + S.guard[1] - t) < 1).map((x) => x[2])))) orb.push(`${m.who}/${m.tech}`); // 守りの音のファイルは、当たりの音より 4dB ほど小さく作ってある
    let p = 0; for (const own of owns) for (const [tier, g, o] of [...(m.foe ? [[1, 2], [1, 1], [2, 0]] : []), [1, null], [2, null], [3, null, { crit: true, ko: true }]] /* 敵の技も、味方が同じ技を持つ時がある */) p = Math.max(p, peak(listOf(T, q, m.name, own, w, tier, g, o)));
    trims.set(w.id, Math.max(trims.get(w.id) || 0, p)); const d = -(S.trim[w.id] || 0) / 10; m.peak = +(p * 10 ** (d / 20)).toFixed(2); if (m.peak > 1) loud.push(`${m.who}/${m.tech} ${m.peak}`);
    m.hits = hits; m.list = listOf(T, q, m.name, m.own, w, m.foe ? 1 : 2, m.foe ? 1 : null).map(([t, f, db, r = 1]) => [Math.round(t - q.hit), f.replace(/^audio\/se-|\.mp3$/g, ''), +(db + d).toFixed(1), +r.toFixed(3)]).sort((a, b) => a[0] - b[0]); }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(L));
  if (TRIM) { const V = [...trims].filter(([, p]) => p > 0.98).map(([k, p]) => `'${k}': ${Math.ceil(200 * Math.log10(p / 0.97))}`), f = path.join(G, 'src/parts/39-beat-quest-hit-se.jsx'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/trim: Object\.freeze\(\{[^}]*\}\)/, `trim: Object.freeze({ ${V.join(', ')} })`)); console.log(`下げる技 ${V.length}個を書いた`); process.exit(0); }
  ok(`体験版の3体・ボスと、28体の技 ${L.length}個の全部に、当たりの種類がある`, L.length > 200 && !none.length, none.join('、')); const load = L.filter((m) => !m.none && !m.same).map((m) => `${m.who}/${m.tech}`); ok('先に読む当たりの音と、鳴らす当たりの音が同じ', !load.length, load.join('、'));
  ok('ボスだけの振り付けに替わっても、振り付けを読む前に、同じ行が引ける', !far.length, `${far.join('、')}(ボスの技の名前で行を足す)`);
  ok('絵の当たり1つずつに、当たりの音がある', !gap.length, gap.join('、')); ok('守れた合図は、技の音より小さい', !orb.length, orb.slice(0, 9).join('、'));
  const top = L.filter((m) => m.peak).sort((a, b) => b.peak - a.peak).slice(0, 3).map((m) => `${m.tech} ${m.peak}`).join('・'); ok(`どの守りの段・会心・とどめでも、音の山が 1.0 を超えない(大きい順 ${top})`, !loud.length, loud.slice(0, 12).join('、'));
  const extra = [...X.BEAT_QUEST_HIT_ROWS.values()].map((w) => w.id).filter((k) => !used.has(k)); ok('表に、使わない行が残っていない', !extra.length, extra.join('、'));
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
module.exports = { X, rowOf, listOf, peak };
