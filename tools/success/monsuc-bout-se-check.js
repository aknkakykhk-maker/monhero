// モンサクの新しい試合の音(src/parts/56-monsuc-bout-se.jsx と data/monsuc-bout-se.json)の見張り。画面は開かない(2秒ほど)
//   node tools/success/monsuc-bout-se-check.js
//  1. 印 RELEASE_FLAGS.monsucBoutNew が偽なら、何も読まず・何も鳴らさない
//  2. モンサクの技の名前がすべて表にあり、使う音のファイルがすべてある(余っている se-mb-* も無い)
//  3. 全部の技が、放つ前・当たる時に音を出す。外れとガードでは当たりの音を出さない
//  4. 絵の時刻どおりに鳴らす(now つき)。溜めは放つ時に止める
//  5. 止めたあとに鳴り出さない。閉じたら何も残らない
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '../..'), G = path.join(root, 'monster-hero');
const code = fs.readFileSync(path.join(G, 'src/parts/56-monsuc-bout-se.jsx'), 'utf8');
const table = JSON.parse(fs.readFileSync(path.join(G, 'data/monsuc-bout-se.json'), 'utf8'));
let bad = 0; const ok = (c, m) => { if (c) console.log('OK: ' + m); else { bad++; console.log('NG: ' + m); } };
const make = (flag) => {
  const st = { t: 0, q: [], id: 0, plays: [], stops: [], fetches: 0, pre: [] };
  const c = { console, Map, Set, Promise, Number, Math, Array, Object, String, Error, JSON,
    RELEASE_FLAGS: { monsucBoutNew: flag },
    fetch: () => { st.fetches++; return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(table))) }); },
    setTimeout: (f, ms) => { st.q.push({ id: ++st.id, at: st.t + Math.max(0, ms || 0), f }); return st.id; },
    clearTimeout: (i) => { st.q = st.q.filter((x) => x.id !== i); },
    SuccessSound: { preloadFiles: (l) => { st.pre.push(...l); return true; }, seFileHandle: (src, o) => { const p = { src, at: st.t, o }; st.plays.push(p); return Promise.resolve({ stop: () => { st.stops.push({ src, at: st.t }); } }); } } };
  vm.createContext(c); vm.runInContext(code + ';globalThis.S=MonsucBoutSe', c);
  const run = async (ms) => { const end = st.t + ms; for (;;) { await new Promise((r) => setImmediate(r)); st.q.sort((a, b) => a.at - b.at || a.id - b.id); if (!st.q.length || st.q[0].at > end) break; const x = st.q.shift(); st.t = x.at; x.f(); } st.t = end; await new Promise((r) => setImmediate(r)); };
  return { S: c.S, st, run };
};
const Q = (name, o = {}) => ({ name, gather: 60, release: 540, hit: 690, multi: [0, 110, 220], sustainEnd: 1120, blast: 860, down: 1770, stick: [], res: 'hit', body: 'soft', ...o });
(async () => {
  const off = make(false); await off.S.open(['もちき']); off.S.move(Q('もちき')); off.S.etc('hop'); off.S.crowd(true); await off.run(4000);
  ok(!off.st.fetches && !off.st.plays.length && !off.st.pre.length, '印が偽なら、表も音も読まず、何も鳴らさない');

  const ctx = { window: {} }; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(G, 'data/assistant-masmon-techs.js'), 'utf8') + ';globalThis.Q=typeof ASSISTANT_MASMON_TECHS!=="undefined"?ASSISTANT_MASMON_TECHS:null', ctx);
  const names = new Set(); const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (typeof v.name === 'string' && (v.kind || v.type || v.dist != null || v.range != null || v.guts != null)) names.add(v.name); Object.values(v).forEach(walk); } }; walk(ctx.Q);
  if (names.size) { const miss = [...names].filter((n) => !table.tech[n]); ok(!miss.length, `モンサクの技 ${names.size} 個がすべて表にある${miss.length ? ' — 無い: ' + miss.slice(0, 8).join('・') : ''}`); }
  else ok(false, 'モンサクの技の名前を data/assistant-masmon-techs.js から読めない(データの形が変わった)');

  const A = make(true); ok(await A.S.open(Object.keys(table.tech)), '印が真なら表を読める');
  const need = A.S.needOf(Object.keys(table.tech)).map(A.S.src), lost = need.filter((f) => !fs.existsSync(path.join(G, f)));
  ok(!lost.length, `使う音 ${need.length} 本がすべてある${lost.length ? ' — 無い: ' + lost.slice(0, 6).join(' ') : ''}`);
  const extra = fs.readdirSync(path.join(G, 'audio')).filter((f) => /^se-mb-/.test(f) && !need.includes('audio/' + f)); ok(!extra.length, `使わない se-mb-* が残っていない${extra.length ? ' — ' + extra.slice(0, 6).join(' ') : ''}`);
  const one = A.S.needOf(['もちき', 'でこぴん']); ok(one.length < need.length / 3, `先に読むのは、出る技の分だけ(2つの技で ${one.length} 本)`);

  const quiet = [], wrong = [], noNow = [];
  for (const n of Object.keys(table.tech)) for (const res of ['hit', 'evade', 'guard']) {
    A.st.plays.length = 0; const t0 = A.st.t; A.S.move(Q(n, { res })); await A.run(3000);
    const row = table.rows[table.tech[n][0]], land = row[1].map((r) => A.S.src(r[1].replace(/\{[nm]\}/, '')).replace('.mp3', '').replace(/-$/, ''));
    const at = (p) => p.at - t0, near = A.st.plays.filter((p) => Math.abs(at(p) - 690) <= 260 || at(p) >= 1000);
    if (res === 'hit' && !near.length) quiet.push(n);
    if (res !== 'hit' && A.st.plays.filter((p) => land.some((l) => p.src.startsWith(l))).length > row[0].length) wrong.push(n);
    if (A.st.plays.some((p) => !p.o || p.o.now !== true || !Number.isFinite(p.o.db) || p.o.db < -24)) noNow.push(n);
  }
  ok(!quiet.length, `全部の技が、当たる時に音を出す${quiet.length ? ' — ' + quiet.slice(0, 6).join('・') : ''}`);
  ok(!wrong.length, `外れとガードでは、当たりの音を出さない${wrong.length ? ' — ' + wrong.slice(0, 6).join('・') : ''}`);
  ok(!noNow.length, `絵に合わせて今すぐ鳴らす(now)・大きさが読める範囲${noNow.length ? ' — ' + noNow.slice(0, 6).join('・') : ''}`);

  // 溜めのある技は、絵を作り込むたびに入れ替わるので、いまの表から1つ選ぶ(溜め → 当たり だけの、名前だけで引く行)
  const gt = Object.keys(table.tech).find((n) => { const [go, land] = table.rows[table.tech[n][0]]; return !n.includes('/') && go.length === 1 && go[0][0] === 'gather' && go[0][2] === 0 && land[0][0] === 'hit' && land[0][2] === 0 && !/\{/.test(go[0][1] + land[0][1]); });
  const B = make(true); await B.S.open([gt, 'もちき', 'さくら吹雪']); B.S.move(Q(gt)); await B.run(3000);
  const [[gr], [lr]] = table.rows[table.tech[gt][0]], g = B.st.plays.find((p) => p.src === B.S.src(gr[1])), l = B.st.plays.find((p) => p.src === B.S.src(lr[1])), s = B.st.stops.find((p) => p.src === B.S.src(gr[1]));
  ok(g && g.at === 60 && l && l.at === 690 && s && s.at === 540, gt + ': 溜め 60 → 放つ 540 で溜めを止める → 当たり 690');
  B.st.plays.length = 0; let t = B.st.t; B.S.move(Q('さくら吹雪')); await B.run(3000);
  ok(B.st.plays.filter((p) => /fubuki-hit/.test(p.src)).map((p) => p.at - t).join() === '690,800,910', 'さくら吹雪: 3回の斬れが3回の当たりに合う');
  B.st.plays.length = 0; const h = B.S.move(Q('もちき')); await B.run(300); h.stop(); const n0 = B.st.plays.length; await B.run(3000); ok(B.st.plays.length === n0, '止めたあとに鳴り出さない');
  await B.S.open(['大パンチ', '正拳']); B.st.plays.length = 0; B.st.stops.length = 0; t = B.st.t; B.S.move(Q('大パンチ', { hit: 1000, multi: [0], swell: 440, swellEnd: 770, roll1: 1560, roll2: 1760, marks: { roll3: 900, deflate: 330, deflateEnd: 700 } })); await B.run(4000);
  const when = (re) => B.st.plays.filter((p) => re.test(p.src)).map((p) => p.at - t).join(), cut = (re) => B.st.stops.filter((p) => re.test(p.src)).map((p) => p.at - t).join();
  ok(when(/daipunch-swell/) === '440' && cut(/daipunch-swell/) === '770' && when(/daipunch-hit/) === '1000' && when(/daipunch-roll/) === '1560,1760,1900' && cut(/daipunch-deflate/) === '1700', '作り込んだ技: 瞬間の時刻に鳴り(行にそのまま・marks のどちらでも)、◯◯End で止まる');
  B.st.plays.length = 0; t = B.st.t; B.S.move(Q('大パンチ', { hit: 1000, res: 'evade', swell: 440, roll1: 1560, roll2: 1760 })); await B.run(4000); ok(when(/daipunch-swell/) === '440' && !when(/daipunch-(hit|roll)/), '作り込んだ技: 外れでは、相手が転がる音を出さない');
  await B.S.open(['体当たり']); const tk = async (fam) => { B.st.plays.length = 0; t = B.st.t; B.S.move(Q('体当たり', { fam, hit: 1000, run: [560, 780], skid: 1146, skidEnd: 1536 })); await B.run(3000); return when(/taiatari-hit/); };
  ok(await tk('tiger') === '1000' && when(/taiatari-run/) === '560,780' && when(/taiatari-skid/) === '1146' && !(await tk('ghost')) && !(await tk()), '同じ名前の技: ライガーの体当たりだけ、ライガーの音(ほかの種類は、名前の行の音)');
  B.S.crowd(true); await B.run(21000); const beds = B.st.plays.filter((p) => /crowd-bed/.test(p.src)).length; B.S.move(Q('もちき', { crit: true })); B.S.close(); const n1 = B.st.plays.length; await B.run(30000);
  ok(beds === 3, `観客のざわめきが切れずに続く(21秒で ${beds} 回)`); ok(B.st.plays.length === n1 && B.S.live() === 0, '閉じたら、ざわめきも予約も残らない');
  console.log(bad ? `NG ${bad} 件` : 'すべてOK'); process.exitCode = bad ? 1 : 0;
})();
