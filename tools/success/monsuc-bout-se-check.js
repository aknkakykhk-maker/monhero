// モンサクの新しい試合の音(src/parts/56-monsuc-bout-se.jsx と data/monsuc-bout-se.json)の見張り。画面は開かない(2秒ほど)
//   node tools/success/monsuc-bout-se-check.js
//  1. 印 RELEASE_FLAGS.monsucBoutNew が偽なら、何も読まず・何も鳴らさない
//  2. モンサクの技の名前がすべて表にあり、使う音のファイルがすべてある(余っている se-mb-* も無い)
//  3. 全部の技が、放つ前・当たる時に音を出す。外れとガードでは当たりの音を出さない
//  4. 絵の時刻どおりに鳴らす(now つき)。溜めは放つ時に止める
//  6. 遅れて読み終わった音は鳴らさない・同時に鳴る数の上限・見返しととばした時・事前ダウンロードに入れない・全部で 8MB まで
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
  return { S: c.S, st, run, ctx: c };
};
const Q = (name, o = {}) => ({ name, gather: 60, release: 540, hit: 690, multi: [0, 110, 220], sustainEnd: 1120, blast: 860, down: 1770, stick: [], res: 'hit', body: 'soft', ...o });
(async () => {
  const off = make(false); await off.S.open(['もちき']); off.S.move(Q('もちき')); off.S.etc('hop'); off.S.crowd(true); await off.run(4000);
  ok(!off.st.fetches && !off.st.plays.length && !off.st.pre.length, '印が偽なら、表も音も読まず、何も鳴らさない');

  const ctx = { window: {} }; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(G, 'data/assistant-masmon-techs.js'), 'utf8') + ';globalThis.Q=typeof ASSISTANT_MASMON_TECHS!=="undefined"?ASSISTANT_MASMON_TECHS:null', ctx);
  const names = new Set(); const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (typeof v.name === 'string' && (v.kind || v.type || v.dist != null || v.range != null || v.guts != null)) names.add(v.name); Object.values(v).forEach(walk); } }; walk(ctx.Q);
  require('./bout-fx/bout-floriel').florielTechs().forEach((t) => names.add(t.name)); // フロリエルは、サクセスの芯が専用の18個の名前に替える(共通の表の名前だけでは見逃す)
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

  // 溜め → 当たり だけの行は、全部の技を作り込むと表から無くなるので、試す行をここで足す(本物の表は変えない)
  const gt = '検査の溜め'; table.rows.push([[['gather', 'p-gather', 0, 0]], [['hit', 'p-hit-m', 0, 0]]]); table.tech[gt] = [table.rows.length - 1];
  const B = make(true); await B.S.open([gt, 'もちき', 'さくら吹雪']); B.S.move(Q(gt)); await B.run(3000);
  const [[gr], [lr]] = table.rows[table.tech[gt][0]], g = B.st.plays.find((p) => p.src === B.S.src(gr[1])), l = B.st.plays.find((p) => p.src === B.S.src(lr[1])), s = B.st.stops.find((p) => p.src === B.S.src(gr[1]));
  ok(g && g.at === 60 && l && l.at === 690 && s && s.at === 540, gt + ': 溜め 60 → 放つ 540 で溜めを止める → 当たり 690');
  B.st.plays.length = 0; let t = B.st.t; B.S.move(Q('さくら吹雪', { multi: [0, 110, 220, 540] })); await B.run(3000);
  ok(B.st.plays.filter((p) => /p-cut-s\./.test(p.src)).map((p) => p.at - t).join() === '690,800,910', 'さくら吹雪: 3回の斬れが3回の当たりに合う');
  B.st.plays.length = 0; const h = B.S.move(Q('もちき')); await B.run(300); h.stop(); const n0 = B.st.plays.length; await B.run(3000); ok(B.st.plays.length === n0, '止めたあとに鳴り出さない');
  await B.S.open(['ミツ', '飛び蹴り']); B.st.plays.length = 0; B.st.stops.length = 0; t = B.st.t; const mitsu = { hit: 1000, multi: [0, 927], pour: 700, pourEnd: 1357, marks: { stretch: 587 } }; B.S.move(Q('ミツ', mitsu)); await B.run(4000);
  const when = (re) => B.st.plays.filter((p) => re.test(p.src)).map((p) => p.at - t).join(), cut = (re) => B.st.stops.filter((p) => re.test(p.src)).map((p) => p.at - t).join();
  ok(when(/p-pour/) === '700' && cut(/p-pour/) === '1357' && when(/p-sticky/) === '1000' && when(/p-stretch/) === '1587' && when(/p-slap/) === '1927', '作り込んだ技: 瞬間の時刻に鳴り(行にそのまま・marks のどちらでも)、◯◯End で止まる');
  B.st.plays.length = 0; t = B.st.t; B.S.move(Q('ミツ', { ...mitsu, res: 'evade' })); await B.run(4000); ok(when(/p-pour/) === '700' && !when(/p-(sticky|stretch|slap)/), '作り込んだ技: 外れでは、当たった後の音を出さない');
  B.st.plays.length = 0; t = B.st.t; B.S.move(Q('飛び蹴り', { hit: 1000, run: [480, 570, 660], multi: [0] })); await B.run(3000); { const st = B.st.plays.filter((p) => /p-step/.test(p.src)); ok(st.map((p) => p.at - t).join() === '480,570,660' && st[0].o.rate > 1 && st[1].o.rate > st[0].o.rate && st[2].o.rate > st[1].o.rate, 'くり返す音: 時刻どおりに、1回ごとに高さが変わる'); }
  { const pick = Object.keys(table.tech).find((n) => table.rows[table.tech[n][0]][1].some((r) => /^multi#7-10$/.test(r[0]))), nm = pick && table.rows[table.tech[pick][0]][1].find((r) => r[0] === 'multi#7-10')[1]; B.st.plays.length = 0; t = B.st.t; B.S.move(Q(pick, { hit: 1000, multi: [0, 210, 350, 460, 550, 620, 680, 940, 990, 1040, 1090, 1160] })); await B.run(4000); ok(!!pick && B.st.plays.filter((p) => p.src === B.S.src(nm)).map((p) => p.at - t).join() === '1940,1990,2040,2090', `続く当たりの一部だけを選べる(${pick})`); }
  { table.rows.push([[['draw', 'p-draw', 0, 0], ['near', 'p-glint', 0, 0], ['hush', 'p-eye', 0, 0]], [['hit', 'p-boom', 0, 0]]]); table.tech['検査の静けさ'] = [table.rows.length - 1]; const H = make(true); await H.S.open(['検査の静けさ']); const go = async (o) => { H.st.plays.length = 0; H.st.stops.length = 0; const t0 = H.st.t; H.S.move(Q('検査の静けさ', { hit: 1000, multi: [0], ...o })); await H.run(9000); return H.st.stops.map((p) => p.src.replace(/.*se-mb-|\.mp3/g, '') + (p.at - t0)).join(); };
    const x = await go({ marks: { draw: -700, near: -250, hush: -200 } }), y = await go({ draw: 300, near: 750, hush: 800 }), z = await go({ marks: { draw: -700, near: -400 } });
    ok(x === 'p-draw800' && y === 'p-draw800' && z === '', `「しん」の瞬間(hush)に、前から鳴っている音だけを消す(${x} / ${y} / hush が無ければ消さない)`); }
  // 技の瞬間の名前が、仕組みの名前(gather・blast・down・stick)と同じでも、その時刻に鳴る。とどめの音は、仕組みの方の blast・down で鳴る(2026-12-23 9技の音の一部が鳴っていなかった)
  { const ks = ['gather', 'blast', 'down', 'stick']; table.rows.push([[], ks.map((k, i) => [k, ['p-gather', 'p-push', 'p-ripple', 'p-squash'][i], 0, 0])]); table.tech['検査の名前'] = [table.rows.length - 1]; const H = make(true); await H.S.open(['検査の名前']); const go = async (o) => { H.st.plays.length = 0; H.st.stops.length = 0; const t0 = H.st.t; H.S.move(Q('検査の名前', { hit: 1000, multi: [0], gather: 60, release: 940, blast: null, down: null, stick: [], marks: { gather: 100, blast: 200, down: 300, stick: 400 }, ...o })); await H.run(9000); return H.st.plays.map((p) => `${p.src.replace(/.*se-mb-|\.mp3/g, '')}${p.at - t0}`); };
    const x = await go({}), stops = H.st.stops.length, y = await go({ fin: true, blast: 1120, down: 2080 }), finAt = [...table.fin.any, ...table.fin.down.soft].filter((r) => r[0] === 'blast' || r[0] === 'down').map((r) => (r[0] === 'blast' ? 1120 : 2080) + r[2]);
    ok(x.join() === 'p-gather1100,p-push1200,p-ripple1300,p-squash1400' && !stops && finAt.length > 0 && finAt.every((t1) => y.some((n) => n.endsWith(String(t1)))), `技の瞬間の名前が仕組みの名前と重なっても、その時刻に鳴る(${x.join(' ')})`);
    ok(/marks: row\.marks \? Object\.fromEntries/.test(fs.readFileSync(path.join(G, 'src/parts/56-monsuc-boutfx-show.jsx'), 'utf8')), '絵の側が、技の瞬間を marks でも渡している'); }
  await B.S.open(['体当たり']); const tk = async (fam) => { B.st.plays.length = 0; t = B.st.t; B.S.move(Q('体当たり', { fam, hit: 1000, multi: [0, 208, 778], crouch: 380, pass: [600, 700], brake: 730, ram: 915, appear: 1478 })); await B.run(4000); return [when(/p-growl/), when(/p-appear/)].join('/'); };
  ok(await tk('tiger') === '380/' && await tk('ghost') === '/1478' && await tk() === '/', '同じ名前の技: ライガーとゴーストの体当たりは、それぞれの音(種類が分からなければ、名前だけの行の音)');
  // 読み終わらず遅れた音・同時に鳴る数・描き始めの遅れ
  { const S = make(true); let clock = 0, wait = 0, stopped = 0; S.ctx.performance = { now: () => clock }; const heard = []; S.ctx.SuccessSound.seFileHandle = (src, o) => { clock += wait; const w = o.wanted(); clock -= wait; if (w) heard.push(src); return Promise.resolve(w ? { stop: () => { stopped++; } } : null); };
    await S.S.open(['もちき']); wait = 121; S.S.move(Q('もちき')); await S.run(3000); ok(!heard.length, '読み終わりが 0.12 秒より遅れた音は、鳴らさない'); wait = 119; S.S.move(Q('もちき')); await S.run(3000); ok(heard.length > 0, '0.12 秒までの遅れなら鳴らす');
    wait = 0; stopped = 0; clock += 10000; for (let i = 0; i < 20; i++) S.S.etc('fight'); await S.run(0); ok(S.S.voices() === 12 && stopped === 8, `同時に鳴るのは12本まで(20本たのんで ${S.S.voices()} 本・古い ${stopped} 本を止めた)`); }
  { B.st.plays.length = 0; t = B.st.t; B.S.move(Q('ミツ', mitsu), 300); await B.run(4000); ok(when(/p-pour/) === '400' && when(/p-sticky/) === '700', '描き始めが 0.3 秒遅れたら、その分だけ早く鳴らして絵に合わせる'); B.st.plays.length = 0; B.S.move(Q('ミツ', mitsu), 900); await B.run(4000); ok(!when(/p-pour/) && !!when(/p-sticky/), 'もう過ぎた瞬間の音は、後から鳴らさない'); }
  { const S = make(true); await S.S.open(['もちき']); const R = (pos, e, o = {}) => S.S.row({ pos, e, q: e.ev === 'tech' ? Q('もちき') : null, ...o }), n = () => { const c = S.st.plays.length; S.st.plays.length = 0; return c; };
    R(0, { ev: 'start' }); await S.run(3000); const a = n(); R(1, { ev: 'tech' }); await S.run(3000); const b = n(); R(2, { ev: 'move' }); await S.run(900); const c = n(); R(1, { ev: 'tech' }); await S.run(3000); const d = n(); R(2, { ev: 'tech' }); await S.run(100); R(6, { ev: 'guard' }); n(); await S.run(3000); const e = n();
    ok(a >= 6 && b >= 2 && c === 2 && d === 0 && e === 0, `試合の行: 登場 ${a}・技 ${b}・動く ${c}。見返しで戻した時は鳴らさず、とばしたら前の技の音が続かない`);
    ok(S.S.takes({ ev: 'tech' }) && !S.S.takes({ ev: 'swap' }) && !S.S.takes({ ev: 'charge', why: 'sulk' }) && !make(false).S.takes({ ev: 'tech' }), '受け持つ行の時だけ前からの音を休ませる(印が偽なら、前からの音のまま)'); }
  { const M = require('../build-asset-manifest.js'), files = M.buildManifest().manifest.files, au = Object.keys(files).filter((f) => f.startsWith('audio/')); ok(au.length > 100 && !au.some((f) => /^audio\/se-mb-/.test(f)) && fs.readdirSync(path.join(G, 'audio')).filter((f) => /^se-bt-.*\.mp3$/.test(f)).every((f) => files['audio/' + f]), '事前ダウンロードの一覧に入れない(ほかの戦いの音は、今までどおり入っている)'); }
  { const b = fs.readdirSync(path.join(G, 'audio')).filter((f) => /^se-mb-/.test(f)).reduce((n, f) => n + fs.statSync(path.join(G, 'audio', f)).size, 0); ok(b <= 8 * 1048576, `音は全部で 8MB まで(いま ${(b / 1048576).toFixed(1)}MB)`); }
  { const ar = fs.readFileSync(path.join(G, 'src/parts/56-monhero-success-arena.jsx'), 'utf8'), call = (ar.match(/^  useMsaSfx\(log, pos.*$/m) || [''])[0], stage = (ar.match(/const boutFx = .*$/m) || [''])[0];
    ok(/msxFxTeamsReady\(teams\)/.test(call) && /msxFxTeamsReady\(teams\)/.test(stage) && /boutLive !== false/.test(call), '作り込みの終わっていない子が出る試合(舞台が出ない)では、前からの音を休ませない'); }
  ok(/times: \(\) => \(R && R\.sh \? \{ \.\.\.R\.sh\.times, hit: R\.hit\b/.test(fs.readFileSync(path.join(G, 'src/parts/56-monsuc-boutfx-stage.jsx'), 'utf8')), '技の瞬間の名前が hit でも(ゴーストの体当たり)、音に渡す当たりの時刻が変わらない');
  B.S.crowd(true); await B.run(21000); const beds = B.st.plays.filter((p) => /crowd-bed/.test(p.src)).length; B.S.move(Q('もちき', { crit: true })); B.S.close(); const n1 = B.st.plays.length; await B.run(30000);
  ok(beds === 3, `観客のざわめきが切れずに続く(21秒で ${beds} 回)`); ok(B.st.plays.length === n1 && B.S.live() === 0, '閉じたら、ざわめきも予約も残らない');
  console.log(bad ? `NG ${bad} 件` : 'すべてOK'); process.exitCode = bad ? 1 : 0;
})();
