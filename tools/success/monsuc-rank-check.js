// モンヒロサクセスの総合力ランキングの端末の口(56-monsuc-rank.jsx)の決まりを確かめる。ブラウザもサーバーも使わない。
//   node tools/success/monsuc-rank-check.js
// 設計 docs/progress/player-raise/RANKING.md。担当: 開発部クラフト
//   ① 公開の印 monheroSuccess が偽なら通信しない
//   ② 送らない: デビュー戦のゲームオーバー・まだ終わっていない育成・デバッグの育成
//   ③ 送る中身: 6能力は 0〜99,999 の整数・技は8つまで・熟練 0〜100・育成の id は「持ち主の番号-英数字」
//   ④ 二重に送らない: 送れた id は mh_monsuc_rank_sent_v1 に残り、同じ育成は2回目を送らない
//   ⑤ 送れなかったら mh_monsuc_rank_pending_v1(登録待ち)に積み、monsucRankFlush で1件ずつ送り直す。形で断られたものは積まない
//   ⑥ 保存は決まったキーだけ(queue_v1 には書かない)。壊れた値でも空として読める
//   ⑨ 登録待ち(r1116-002①): 鍵が書けない・通信が落ちる・途中で止まって再起動・鍵の無い端末でも、あとで1件だけ送れる。
//      queue_v1 からの移行は1回だけ・queue は消さない。持ち主の違う保留は消さず印を付けて飛ばす。本物の masmonPvpSelf(56-assistant-masmon-pvp.jsx)も読み込む
//   ⑧ 画面: 絵は ALL_PLAYER_MONSTERS[種族名] で引く/ほかの人の色は配列だけ(6つ・40字まで)に整えてから DyedMonsterImage に渡す
//   ⑦ 端末の総合力の式(MASMON_CALC.power)とサーバの SQL の式の重みがそろっている
//   ⑩ 詳細の完全版(作業H): 技ID・熟練は表示専用の tech_detail で送る(総合力には使わない)。サーバ未適用でも送る分は捨てられ、読む分は今までの列で読み直す
//   ⑪ 詳細の上限・適性(ランキング v6): 実際に効いていた上限(cap_detail)と実際の適性(apt_detail)も表示専用で送る(総合力には使わない)。
//      芯が引ければ芯の statCapOf・aptGradesOf、引けなければ上限だけ s.cap から整える。読む分は v6 の列→v5 の列→今までの列の順に読み直す
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const babel = require('@babel/core');

const root = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) { console.log(`NG: ${name}${detail ? ` — ${detail}` : ''}`); failed++; } };

const okServer = () => ({ status: 200, body: JSON.stringify({ ok: true, power: 9000, grade: 'B', place_all: 3, place_lineage: 1 }) });
const flags = { monheroSuccess: true };
// 本物の 56-assistant-masmon-pvp.jsx(masmonPvpSelf)と 56-monsuc-rank.jsx を同じ文脈に読み込む。保存(mem)は場面ごとに分けられる
// 旧版とβ4の保存を行き来する。変換結果だけ共有し、各テストの変数と保存領域は別々にする。
const scripts = ['56-assistant-masmon-pvp.jsx', '56-monsuc-rank.jsx'].map(name => {
  const src = fs.readFileSync(path.join(root, 'monster-hero/src/parts', name), 'utf8');
  return new vm.Script(babel.transformSync(src, { presets: [require.resolve('@babel/preset-react')], babelrc: false, configFile: false }).code.replace(/^const /gm, 'var '), { filename: name });
});
const loadCtx = (mem, opts = {}) => {
  const writes = [];
  const calls = [];
  const env = { server: opts.server || okServer };
  const failKeyWrites = new Set(opts.failKeyWrites || []); // このキーへの storeSet が1回だけ false を返す(鍵の書き込みの一時的な失敗)
  const ctx = vm.createContext({
    console, Math, Date, JSON, Object, Array, Number, String, Promise, RegExp, AbortController, setTimeout, clearTimeout, encodeURIComponent, Uint8Array,
    crypto: require('crypto').webcrypto,
    React: { useState: (v) => [v, () => {}], useEffect: () => {}, useMemo: (f) => f() },
    storeGet: async (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d),
    storeSet: async (k, v) => { writes.push(k); if (failKeyWrites.has(k)) { failKeyWrites.delete(k); return false; } mem[k] = JSON.parse(JSON.stringify(v)); return true; },
    RELEASE_FLAGS: flags,
    SUPABASE_URL: 'https://example.supabase.co', SB_HEADERS: { apikey: 'test', 'Content-Type': 'application/json' },
    fetch: async (url, init = {}) => {
      calls.push({ url: String(url), body: init.body ? JSON.parse(init.body) : null });
      const r = env.server(String(url), init);
      return { ok: r.status >= 200 && r.status < 300, status: r.status, headers: { get: () => null }, json: async () => JSON.parse(r.body) };
    },
    ensureBreederId: async () => (opts.breederId === undefined ? 'self-0001' : opts.breederId),
    MONSTER_LINEAGE_MAP: { Mocchi: { main: 'mocchi', sub: 'mocchi' }, Golem: { main: 'golem', sub: 'golem' } },
    MONSTER_LINEAGES: { mocchi: { id: 'mocchi', name: 'モッチー' }, golem: { id: 'golem', name: 'ゴーレム' } },
    ALL_PLAYER_MONSTERS: { Mocchi: { id: 'Mocchi', name: 'モッチー' }, Golem: { id: 'Golem', name: 'ゴーレム' } }, // 本体と同じく種族名をキーにしたオブジェクト
  });
  for (const script of scripts) script.runInContext(ctx);
  return { ctx, writes, calls, env };
};
const mem = {};
const base = loadCtx(mem);
const ctx = base.ctx; const writes = base.writes; const calls = base.calls;
let server = (fn) => { base.env.server = fn; };

const runOf = (o = {}) => ({ id: 'run1234abcd', species: 'Mocchi', over: 'done', lv: 20, pop: 30,
  stats: { life: 500, pow: 1200, wise: -5, hit: 300.4, eva: 'x', tough: 400 }, techs: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'], mastery: { a: 150, b: 20 }, ...o });
const ev = { loyal: 70, lv: 20, pop: 30, power: 9999 };

(async () => {
  const S = ctx.monsucRankSubmit;
  // ① 印が偽なら通信しない
  flags.monheroSuccess = false;
  let r = await S({ run: runOf(), ev, name: 'もちまる', colors: { 0: 'red' } });
  check('① 印が偽なら off', r.reason === 'off' && calls.length === 0);
  flags.monheroSuccess = true;

  // ② 送らないもの
  for (const [why, run, debug] of [['ゲームオーバー', runOf({ over: 'gameover' })], ['途中', runOf({ over: null })], ['デバッグ', runOf(), true]]) {
    r = await S({ run, ev, name: 'x', debug });
    check(`② ${why}は送らない`, r.reason === 'skip' && calls.length === 0, JSON.stringify(r));
  }

  // ③ 送る中身
  r = await S({ run: runOf(), ev, name: 'もちまる', colors: ['red', 'blue', 7] });
  check('③ 送れた', r.ok === true && r.placeAll === 3, JSON.stringify(r));
  const body = calls[0] && calls[0].body;
  check('③ サーバの関数に送る', calls[0] && /\/rest\/v1\/rpc\/monsuc_rank_submit$/.test(calls[0].url));
  check('③ 持ち主と鍵', body && body.p_owner === 'self-0001' && body.p_key.length === 48);
  const row = body ? body.p_row : {};
  check('③ 育成の id', row.run_id === 'self-0001-run1234abcd' && /^[A-Za-z0-9_-]{1,64}-[A-Za-z0-9]{6,32}$/.test(row.run_id), row.run_id);
  check('③ 6能力は 0〜99,999 の整数(999 を超えた分も送る・上限アップ r1115-103)', JSON.stringify(row.stats) === JSON.stringify({ life: 500, pow: 1200, wise: 0, hit: 300, eva: 0, tough: 400 }), JSON.stringify(row.stats));
  check('③ 古い形(芯が techRows を返さない): 技は8つまで・熟練 0〜100', Array.isArray(row.techs) && row.techs.length === 8 && row.techs[0] === 100 && row.techs[1] === 20 && row.techs[7] === 0, JSON.stringify(row.techs));
  check('③ 血統・忠誠・名前', row.lineage === 'mocchi' && row.loyal === 70 && row.child_name === 'もちまる' && row.species === 'Mocchi');
  check('③ 色は配列だけ・文字でない所は null', JSON.stringify(row.dye) === JSON.stringify(['red', 'blue', null]), JSON.stringify(row.dye));
  check('⑧ 絵: 種族名で引ける', ctx.monsucRankMonOf('Golem') && ctx.monsucRankMonOf('Golem').name === 'ゴーレム' && ctx.monsucRankMonOf('toString') === null);
  check('⑧ ほかの人の色が配列でなければ null(画面が落ちない)', ctx.monsucRankDyeOf({}) === null && ctx.monsucRankDyeOf('x') === null && JSON.stringify(ctx.monsucRankDyeOf(['a', 3, 'x'.repeat(41), 'b', 'c', 'd', 'e'])) === JSON.stringify(['a', null, null, 'b', 'c', 'd']));
  check('③ 端末の総合力は送らない', !('power' in row) && !('grade' in row));

  // ③b 新しい形(2026-11-13): 技ごとに { r, a }。r は 1〜5・a は段の名前(知らない段は C)・数は 99 まで
  {
    const rows = [{ r: 3, a: 'A' }, { r: 9, a: 'SS+' }, { r: 0, a: 'Z' }, { r: 2.4, a: 'G' }];
    const r2 = await S({ run: runOf({ id: 'runtech2abc' }), ev: { ...ev, techRows: rows }, name: 'わざ' });
    const row2 = calls[calls.length - 1].body.p_row;
    check('③b 新しい形で送る', r2.ok === true && JSON.stringify(row2.techs) === JSON.stringify([{ r: 3, a: 'A' }, { r: 5, a: 'SS+' }, { r: 1, a: 'C' }, { r: 2, a: 'G' }]), JSON.stringify(row2.techs));
  }

  // ④ 二重に送らない
  const n = calls.length;
  r = await S({ run: runOf(), ev, name: 'もちまる' });
  check('④ 同じ育成は2回目を送らない', r.reason === 'skip' && calls.length === n);
  check('④ 印が残る', Array.isArray(mem.mh_monsuc_rank_sent_v1) && mem.mh_monsuc_rank_sent_v1.includes('self-0001-run1234abcd'));

  // ⑤ 送れなかったら積んで送り直す
  server(() => ({ status: 503, body: '{}' }));
  r = await S({ run: runOf({ id: 'run2' }), ev, name: 'ごろん' });
  check('⑤ 電波が悪いと失敗', r.ok === false && r.reason === 'network');
  check('⑤ 登録待ちに積む(run_id は送る瞬間に作る)', Array.isArray(mem.mh_monsuc_rank_pending_v1) && mem.mh_monsuc_rank_pending_v1.length === 1 && mem.mh_monsuc_rank_pending_v1[0].raw_id === 'run2' && mem.mh_monsuc_rank_pending_v1[0].run_id === null && !(mem.mh_monsuc_rank_queue_v1 || []).length);
  server(() => ({ status: 200, body: JSON.stringify({ ok: true, power: 1, grade: 'G', place_all: 9, place_lineage: 2 }) }));
  r = await ctx.monsucRankFlush();
  check('⑤ 送り直せた', r.ok === true && r.left === 0 && mem.mh_monsuc_rank_pending_v1.length === 0 && mem.mh_monsuc_rank_sent_v1.includes('self-0001-run200'), JSON.stringify(r));
  server(() => ({ status: 200, body: JSON.stringify({ ok: false, reason: 'over_cap' }) }));
  r = await S({ run: runOf({ id: 'run3abcdef' }), ev, name: 'x' });
  check('⑤ 上限で断られたら積まない', r.reason === 'over_cap' && (mem.mh_monsuc_rank_pending_v1 || []).length === 0);
  server(() => ({ status: 200, body: JSON.stringify({ ok: false, reason: 'busy' }) }));
  r = await S({ run: runOf({ id: 'run4abcdef' }), ev, name: 'x' });
  check('⑤ 混雑なら積む', r.reason === 'busy' && mem.mh_monsuc_rank_pending_v1.length === 1);

  // ⑥ 保存は決まったキーだけ・壊れた値
  check('⑥ 決まったキーだけに書く', writes.every(k => ['mh_monsuc_rank_sent_v1', 'mh_monsuc_rank_pending_v1', 'mh_monsuc_rank_pending_migrated_v1', 'mh_masmon_pvp_owner_key_v1'].includes(k)), [...new Set(writes)].join(','));
  check('⑥ queue_v1 には書かない(消さない・移行の元として残す)', !writes.includes('mh_monsuc_rank_queue_v1'));
  mem.mh_monsuc_rank_sent_v1 = 'こわれた'; mem.mh_monsuc_rank_pending_v1 = { x: 1 };
  check('⑥ 壊れた印は空', (await ctx.monsucRankSentList()).length === 0 && (await ctx.monsucRankPendingList()).length === 0);

  // ⑦ 総合力の式の重み(端末とサーバ)
  const calc = fs.readFileSync(path.join(root, 'monster-hero/src/parts/56-assistant-life-masmon-calc.jsx'), 'utf8');
  const sql = fs.readFileSync(path.join(root, 'supabase/migrations/202611120003_monsuc_rank.sql'), 'utf8');
  check('⑦ 端末の重みが変わっていない', /POWER_W = Object\.freeze\(\{ stat: 2\.5, statUp: 2, statAt: 900, tech: 100, mastery: 1, lv: 15, loyal: 10, pop: 10, techMax: 8 \}\)/.test(calc), '式を変えたら SQL の monsuc_rank_power3 も直す');
  check('⑦ SQL の式', sql.includes('* 2.5') && sql.includes('sum(100 + least(') && sql.includes('limit 8') && sql.includes('* 15 +') && /least\(greatest\(p_loyal, 0\), 100\) \* 10/.test(sql));
  const apply = fs.readFileSync(path.join(root, 'docs/sql/monsuc-rank/MONSUC_RANK_APPLY.sql'), 'utf8');
  check('⑦ docs/sql と migrations が同じ', apply === sql);

  // ⑦b 新しい式(モンサクの芯 TECH_POWER)とサーバの SQL(MONSUC_RANK_V2_TECHS.sql)がそろっている
  {
    const v2 = fs.readFileSync(path.join(root, 'docs/sql/monsuc-rank/MONSUC_RANK_V2_TECHS.sql'), 'utf8');
    const v2m = fs.readFileSync(path.join(root, 'supabase/migrations/202611130001_monsuc_rank_v2_techs.sql'), 'utf8');
    check('⑦b docs/sql と migrations が同じ(V2)', v2 === v2m);
    const core = fs.readFileSync(path.join(root, 'monster-hero/data/monhero-success.js'), 'utf8');
    check('⑦b 芯のランクの値と段の補正', /TECH_POWER = Object\.freeze\(\{ rank: Object\.freeze\(\[40, 80, 160, 320, 640\]\), aptStep: 0\.1, aptMid: 'C' \}\)/.test(core), '式を変えたら SQL の monsuc_rank_power2 も直す');
    check('⑦b 芯の段の並び', core.includes("grades: Object.freeze(['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M'])"));
    check('⑦b SQL の式', v2.includes('array[40, 80, 160, 320, 640]') && v2.includes("array['G','F','E','D','C','B','A','S','S+','SS','SS+','M'], e->>'a'), 5) - 5) * 0.1") && v2.includes('* 2.5'));
    check('⑦b 端末の段の並びと SQL', JSON.stringify(ctx.MONSUC_RANK_APT) === JSON.stringify(['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M']));
  }

  // ⑦c 総合力の第3版(2026-11-14 社長: 能力の重みを直線・M 20,000・M より上は500ごと)。端末と SQL(MONSUC_RANK_V3_POWER.sql)がそろっている
  {
    const v3 = fs.readFileSync(path.join(root, 'docs/sql/monsuc-rank/MONSUC_RANK_V3_POWER.sql'), 'utf8');
    const v3m = fs.readFileSync(path.join(root, 'supabase/migrations/202611140001_monsuc_rank_v3_power.sql'), 'utf8');
    check('⑦c docs/sql と migrations が同じ(V3)', v3 === v3m);
    check('⑦c SQL の能力の式(2.5 + 2.0 × 能力 ÷ 900)', v3.includes('sum(v * (2.5 + 2.0 * v / 900))'));
    check('⑦c SQL の M の区切りと名前', v3.includes('>= 20000') && v3.includes("array['', 'G', 'F', 'E', 'D', 'C', 'B', 'A']") && v3.includes("('SSS', 18000, 20000)"));
    check('⑦c SQL は古い列を書き換えない(新しい列だけ埋める)', !/update public\.monsuc_finishes\s+set (power|grade)\s*=/.test(v3) && v3.includes('where power_v3 is null'));
    check('⑦c 送信は IF で式を分ける(CASE だと両方の関数が先に計算される)', !/v_power := case when exists/.test(v3));
    const vm2 = require('vm'); const cx = vm2.createContext({}); vm2.runInContext(calc + ';this.C = MASMON_CALC;', cx); const C = cx.C;
    const mk = (s) => ({ life: s, pow: s, wise: s, hit: s, eva: s, tough: s });
    check('⑦c 端末の能力の重み(900 で 1あたり 4.5)', Math.round(C.statPower(900)) === 4050 && Math.round(C.statPower(0)) === 0 && C.power({ stats: mk(999), lv: 99, loyal: 100, pop: 100 }) === 31777);
    const labels = [[0, 'G'], [19999, 'SSS'], [20000, 'M'], [20500, 'M1'], [24999, 'M9'], [25000, 'MG'], [25500, 'MG1'], [30000, 'MF'], [99999, 'MA9']];
    check('⑦c 端末のランクの名前', labels.every(([p, l]) => C.rankOf(p).label === l && (p < 20000 || C.rankOf(p).key === 'M')), labels.map(([p]) => C.rankOf(p).label).join(','));
  }

  // ⑨ 登録待ちの場面(r1116-002①)。保存(mem)を分けて、本物の masmonPvpSelf ごと確かめる
  { // 鍵の書き込みが一時的に失敗 → 回復したら1件送れる
    const m2 = {}; const c2 = loadCtx(m2, { failKeyWrites: ['mh_masmon_pvp_owner_key_v1'] });
    let rr = await c2.ctx.monsucRankSubmit({ run: runOf({ id: 'runkey1abc' }), ev, name: 'かぎ' });
    check('⑨ 鍵が書けないと送れない', rr.ok === false && rr.reason === 'no_id' && c2.calls.length === 0, JSON.stringify(rr));
    check('⑨ それでも登録待ちに残る', Array.isArray(m2.mh_monsuc_rank_pending_v1) && m2.mh_monsuc_rank_pending_v1.length === 1);
    rr = await c2.ctx.monsucRankFlush();
    check('⑨ 鍵が回復したら1件送れる', rr.ok === true && c2.calls.filter(c => /monsuc_rank_submit/.test(c.url)).length === 1 && m2.mh_monsuc_rank_pending_v1.length === 0 && m2.mh_monsuc_rank_sent_v1.includes('self-0001-runkey1abc'), JSON.stringify(rr));
  }
  { // 通信が落ちたあと回復したら送れる
    const m3 = {}; const c3 = loadCtx(m3, { server: () => ({ status: 503, body: '{}' }) });
    let rr = await c3.ctx.monsucRankSubmit({ run: runOf({ id: 'runnet1abc' }), ev, name: 'でんぱ' });
    check('⑨ 通信が落ちたら登録待ち', rr.ok === false && m3.mh_monsuc_rank_pending_v1.length === 1);
    c3.env.server = okServer;
    rr = await c3.ctx.monsucRankFlush();
    check('⑨ 通信が回復したら送れる', rr.ok === true && m3.mh_monsuc_rank_pending_v1.length === 0 && m3.mh_monsuc_rank_sent_v1.includes('self-0001-runnet1abc'), JSON.stringify(rr));
  }
  { // 送る途中で止まり、再起動(文脈を作り直す)したあと送れる
    const m4 = {}; const c4a = loadCtx(m4, { server: () => ({ status: 503, body: '{}' }) });
    await c4a.ctx.monsucRankSubmit({ run: runOf({ id: 'runboot1ab' }), ev, name: 'さいき' });
    check('⑨ 止まっても登録待ちが残る', m4.mh_monsuc_rank_pending_v1.length === 1);
    const c4b = loadCtx(m4);
    const rr = await c4b.ctx.monsucRankFlush();
    check('⑨ 再起動のあと送れる', rr.ok === true && m4.mh_monsuc_rank_pending_v1.length === 0 && m4.mh_monsuc_rank_sent_v1.includes('self-0001-runboot1ab'), JSON.stringify(rr));
  }
  { // 二重に送っても載るのは1回だけ
    const m5 = {}; const c5 = loadCtx(m5);
    await c5.ctx.monsucRankSubmit({ run: runOf({ id: 'rundup1abc' }), ev, name: 'にど' });
    const n5 = c5.calls.length;
    let rr = await c5.ctx.monsucRankSubmit({ run: runOf({ id: 'rundup1abc' }), ev, name: 'にど' });
    check('⑨ 送れた育成は2回目を送らない', rr.reason === 'skip' && c5.calls.length === n5);
    rr = await c5.ctx.monsucRankFlush();
    check('⑨ 送り直しでも増えない', rr.left === 0 && c5.calls.length === n5);
    const m6 = {}; const c6 = loadCtx(m6, { server: () => ({ status: 503, body: '{}' }) });
    await c6.ctx.monsucRankSubmit({ run: runOf({ id: 'rundup2abc' }), ev, name: 'にど' });
    await c6.ctx.monsucRankSubmit({ run: runOf({ id: 'rundup2abc' }), ev, name: 'にど' });
    check('⑨ 登録待ちは同じ育成で1件だけ', m6.mh_monsuc_rank_pending_v1.length === 1);
  }
  { // 鍵の無い端末に保留があっても送れる(送り直すときに鍵を作る)
    const m7 = { mh_monsuc_rank_pending_v1: [{ raw_id: 'runkey9abc', run_id: null, user_name: '', child_name: 'てがき', species: 'Mocchi', lineage: 'mocchi', dye: [], stats: { life: 1, pow: 2, wise: 3, hit: 4, eva: 5, tough: 6 }, techs: [], lv: 10, loyal: 10, pop: 10, engine_version: 1 }] };
    const c7 = loadCtx(m7);
    const rr = await c7.ctx.monsucRankFlush();
    check('⑨ 鍵が無くても鍵を作って送れる', rr.ok === true && typeof m7.mh_masmon_pvp_owner_key_v1 === 'string' && m7.mh_monsuc_rank_pending_v1.length === 0 && c7.calls[0].body.p_row.run_id === 'self-0001-runkey9abc', JSON.stringify(rr));
  }
  { // queue_v1 からの移行は1回だけ・queue は消さない
    const row9 = { run_id: 'self-0001-runmig1abc', user_name: '', child_name: 'いこう', species: 'Mocchi', lineage: 'mocchi', dye: [], stats: { life: 1, pow: 2, wise: 3, hit: 4, eva: 5, tough: 6 }, techs: [], lv: 10, loyal: 10, pop: 10, engine_version: 1 };
    const m8 = { mh_monsuc_rank_queue_v1: [row9] };
    const c8 = loadCtx(m8);
    let rr = await c8.ctx.monsucRankFlush();
    check('⑨ 移行した分が送れる', rr.ok === true && m8.mh_monsuc_rank_sent_v1.includes('self-0001-runmig1abc'), JSON.stringify(rr));
    check('⑨ queue_v1 は消さない・移行の印が立つ', Array.isArray(m8.mh_monsuc_rank_queue_v1) && m8.mh_monsuc_rank_queue_v1.length === 1 && m8.mh_monsuc_rank_pending_migrated_v1 === true);
    const n8 = c8.calls.length;
    rr = await c8.ctx.monsucRankFlush();
    check('⑨ 移行は1回だけ(2回目は送らない)', rr.left === 0 && c8.calls.length === n8);
  }
  { // 持ち主の違う保留は消さず、印を付けて飛ばす。持ち主が戻れば送れる(印はサーバへ送らない)
    const m9 = { mh_monsuc_rank_pending_v1: [{ raw_id: 'runoth1abc', run_id: 'other-9999-runoth1abc', user_name: '', child_name: 'たにん', species: 'Mocchi', lineage: 'mocchi', dye: [], stats: { life: 1, pow: 2, wise: 3, hit: 4, eva: 5, tough: 6 }, techs: [], lv: 10, loyal: 10, pop: 10, engine_version: 1 }] };
    const c9 = loadCtx(m9);
    let rr = await c9.ctx.monsucRankFlush();
    check('⑨ 別の持ち主の保留は送らない', rr.ok === false && c9.calls.length === 0, JSON.stringify(rr));
    check('⑨ 消さず印を付けて残す', m9.mh_monsuc_rank_pending_v1.length === 1 && m9.mh_monsuc_rank_pending_v1[0].held === true);
    const c9b = loadCtx(m9, { breederId: 'other-9999' });
    rr = await c9b.ctx.monsucRankFlush();
    check('⑨ 持ち主が戻れば送れる・印は送らない', rr.ok === true && c9b.calls[0] && !('held' in c9b.calls[0].body.p_row) && !('raw_id' in c9b.calls[0].body.p_row), JSON.stringify(rr));
  }

  // ⑩ ランキング詳細の完全版(作業H・2026-11-17): 技ID・熟練は表示専用の tech_detail で送る(総合力の techs { r, a } には混ぜない)。
  //    サーバ未適用でも、送る分は捨てられるだけ・読む分は今までの列で読み直す
  {
    server(okServer);
    const rH = await S({ run: runOf({ id: 'runtechdetail1', techs: ['sk-0001', 'sk-0002', 'sk-0001', 'bad id!', 'x'.repeat(40)], mastery: { 'sk-0001': 150, 'sk-0002': 33.6 } }), ev: { ...ev, techRows: [{ r: 2, a: 'B' }] }, name: 'わざ' });
    const rowH = calls[calls.length - 1].body.p_row;
    check('⑩ tech_detail を送る(技IDと熟練・重複と悪いIDは落とす・熟練は 0〜100)', rH.ok === true && JSON.stringify(rowH.tech_detail) === JSON.stringify([{ id: 'sk-0001', m: 100 }, { id: 'sk-0002', m: 34 }]), JSON.stringify(rowH.tech_detail));
    check('⑩ techs({r,a})には技IDを混ぜない', JSON.stringify(rowH.techs) === JSON.stringify([{ r: 2, a: 'B' }]), JSON.stringify(rowH.techs));
    check('⑩ 読む側の整え方', JSON.stringify(ctx.monsucRankTechDetailOf([{ id: 'sk-1', m: 250 }, { id: 'sk-1', m: 1 }, { id: 'bad id', m: 1 }, 'x', null])) === JSON.stringify([{ id: 'sk-1', m: 100 }]) && ctx.monsucRankTechDetailOf('x') === null && ctx.monsucRankTechDetailOf([]) === null);
    const v5 = fs.readFileSync(path.join(root, 'docs/sql/monsuc-rank/MONSUC_RANK_V5_TECH_DETAIL.sql'), 'utf8');
    const v5m = fs.readFileSync(path.join(root, 'supabase/migrations/202611170001_monsuc_rank_v5_tech_detail.sql'), 'utf8');
    check('⑩ docs/sql と migrations が同じ(V5)', v5 === v5m);
    check('⑩ SQL は列と見え方と送信だけ(計算の関数は作り直さない・表は消さない)', v5.includes('add column if not exists tech_detail') && !/create or replace function public\.monsuc_rank_power/.test(v5) && !/drop table/i.test(v5) && !/delete from/i.test(v5));
    check('⑩ SQL の見え方に詳細の列(末尾)', v5.includes('as place, loyal, pop, techs, tech_detail'));
    const mH = {}; const cH = loadCtx(mH, { server: (url) => (String(url).includes('tech_detail') ? { status: 400, body: '{}' } : { status: 200, body: '[]' }) });
    const topH = await cH.ctx.monsucRankReadTop({});
    check('⑩ 未適用の見え方では今までの列で読み直す', !!topH && Array.isArray(topH.rows) && cH.calls.some(c => c.url.includes('tech_detail')) && cH.calls.some(c => !c.url.includes('tech_detail')), JSON.stringify(topH));
  }

  // ⑪ ランキング詳細の上限・適性(ランキング v6・2026-11-18): 実際に効いていた上限(cap_detail)と実際の適性(apt_detail)も表示専用で送る(総合力の stats・techs には混ぜない)。
  //    芯が引ければ芯の statCapOf・aptGradesOf、引けなければ上限だけ s.cap から整える(適性は芯なしでは送らない)。サーバ未適用でも、送る分は捨てられ、読む分は v5 の列→今までの列で読み直す
  {
    server(okServer);
    // 芯が引けない・s.cap はある: 上限は s.cap から(999 が下限・端数は整数に)、適性は送らない
    const rC = await S({ run: runOf({ id: 'runcap1abcd', cap: { life: 1299, pow: 999, wise: 2500.4, hit: 'x', eva: 1000, tough: 999 } }), ev, name: 'うわ' });
    const rowC = calls[calls.length - 1].body.p_row;
    check('⑪ cap_detail を送る(s.cap から・999 が下限)', rC.ok === true && JSON.stringify(rowC.cap_detail) === JSON.stringify({ life: 1299, pow: 999, wise: 2500, hit: 999, eva: 1000, tough: 999 }), JSON.stringify(rowC.cap_detail));
    check('⑪ 適性は芯なしでは送らない・stats には混ぜない', rowC.apt_detail === null && JSON.stringify(rowC.stats) === JSON.stringify({ life: 500, pow: 1200, wise: 0, hit: 300, eva: 0, tough: 400 }), JSON.stringify([rowC.apt_detail, rowC.stats]));
    // 芯が引ける: 上限は statCapOf・適性は aptGradesOf の結果が正(s.cap より芯を優先する)
    const mC = {}; const cC = loadCtx(mC);
    cC.ctx.msxSuc = { SUC: { statCapOf: (s, k) => ({ life: 1500, pow: 999, wise: 999, hit: 3200, eva: 999, tough: 1100 })[k], aptGradesOf: () => ['A', 'A', 'C', 'D'] } };
    const rC2 = await cC.ctx.monsucRankSubmit({ run: runOf({ id: 'runcap2abcd', cap: { life: 1, pow: 1, wise: 1, hit: 1, eva: 1, tough: 1 } }), ev, name: 'しん' });
    const rowC2 = cC.calls[cC.calls.length - 1].body.p_row;
    check('⑪ 芯が引ければ statCapOf・aptGradesOf を送る', rC2.ok === true && JSON.stringify(rowC2.cap_detail) === JSON.stringify({ life: 1500, pow: 999, wise: 999, hit: 3200, eva: 999, tough: 1100 }) && JSON.stringify(rowC2.apt_detail) === JSON.stringify(['A', 'A', 'C', 'D']), JSON.stringify([rowC2.cap_detail, rowC2.apt_detail]));
    // 読む側の整え方(ほかの人の行はだれでも入れられるので、必ず整える)
    check('⑪ 読む側の整え方(上限)', JSON.stringify(ctx.monsucRankCapDetailOf({ life: 1500, pow: 999, wise: 999, hit: 3200, eva: 999, tough: 1100 })) === JSON.stringify({ life: 1500, pow: 999, wise: 999, hit: 3200, eva: 999, tough: 1100 })
      && ctx.monsucRankCapDetailOf({ life: 500, pow: 999, wise: 999, hit: 999, eva: 999, tough: 999 }).life === 999
      && ctx.monsucRankCapDetailOf({ life: 1500 }) === null && ctx.monsucRankCapDetailOf([1, 2, 3]) === null && ctx.monsucRankCapDetailOf(null) === null && ctx.monsucRankCapDetailOf('x') === null);
    check('⑪ 読む側の整え方(適性)', JSON.stringify(ctx.monsucRankAptDetailOf(['S+', 'A', 'C', 'D'])) === JSON.stringify(['S+', 'A', 'C', 'D'])
      && ctx.monsucRankAptDetailOf(['A', 'A', 'C']) === null && ctx.monsucRankAptDetailOf(['A', 'A', 'C', 'Z']) === null && ctx.monsucRankAptDetailOf('A') === null && ctx.monsucRankAptDetailOf(null) === null);
    // 読みの3段: v6 の列が無い見え方では v5 の列、v5 の列も無ければ今までの列で読み直す
    const mR = {}; const cR = loadCtx(mR, { server: (url) => (String(url).includes('cap_detail') ? { status: 400, body: '{}' } : { status: 200, body: '[]' }) });
    const topR = await cR.ctx.monsucRankReadTop({});
    check('⑪ v6 未適用の見え方では v5 の列で読み直す', !!topR && Array.isArray(topR.rows) && cR.calls.some(c => c.url.includes('cap_detail')) && cR.calls.some(c => c.url.includes('tech_detail') && !c.url.includes('cap_detail')), JSON.stringify(topR));
    const mR2 = {}; const cR2 = loadCtx(mR2, { server: (url) => (String(url).includes('cap_detail') || String(url).includes('tech_detail') ? { status: 400, body: '{}' } : { status: 200, body: '[]' }) });
    const topR2 = await cR2.ctx.monsucRankReadTop({});
    check('⑪ v5 も未適用なら今までの列で読み直す', !!topR2 && Array.isArray(topR2.rows) && cR2.calls.some(c => !c.url.includes('tech_detail') && !c.url.includes('cap_detail')), JSON.stringify(topR2));
    // 詳細の組み立て: 行の cap_detail・apt_detail を整えて MsxMonDetail へ渡し、適性は保存があればそれを使う
    const rankSrc = fs.readFileSync(path.join(root, 'monster-hero/src/parts/56-monsuc-rank.jsx'), 'utf8');
    check('⑪ 詳細は行の上限・適性を MsxMonDetail へ渡す', rankSrc.includes('monsucRankCapDetailOf(row.cap_detail)') && rankSrc.includes('monsucRankAptDetailOf(row.apt_detail)') && rankSrc.includes('cap={capDetail}') && rankSrc.includes('if (aptDetail) grades = aptDetail'));
    const v6 = fs.readFileSync(path.join(root, 'docs/sql/monsuc-rank/MONSUC_RANK_V6_CAP_APT.sql'), 'utf8');
    const v6m = fs.readFileSync(path.join(root, 'supabase/migrations/202611180001_monsuc_rank_v6_cap_apt.sql'), 'utf8');
    check('⑪ docs/sql と migrations が同じ(V6)', v6 === v6m);
    check('⑪ SQL は列と見え方と送信だけ(計算の関数は作り直さない・表は消さない)', v6.includes('add column if not exists cap_detail') && v6.includes('add column if not exists apt_detail') && !/create or replace function public\.monsuc_rank_power/.test(v6) && !/drop table/i.test(v6) && !/delete from/i.test(v6));
    check('⑪ SQL の見え方に詳細の列(末尾)', v6.includes('as place, loyal, pop, techs, tech_detail, cap_detail, apt_detail'));
    check('⑪ SQL の前提(v5 まで流してあること)', v6.includes('MONSUC_RANK_V5_TECH_DETAIL.sql まで流してあること'));
  }

  // 更新前に始めた育成と登録待ちはβ1。新規育成は通信失敗をまたいでもβ2。
  {
    const c = loadCtx({}, { server: () => ({ status: 503, body: '{}' }) });
    await c.ctx.monsucRankSubmit({ run: runOf({ rankBeta: 2 }), ev, name: 'β2' });
    c.env.server = okServer;
    await c.ctx.monsucRankFlush();
    check('β2は送り直してもβ2の登録先', c.calls.length === 2 && c.calls.every(x => x.url.endsWith('/monsuc_rank_submit_beta2')));
    for (const beta of [2, 1]) {
      for (const lineage of [null, 'mocchi']) {
        const view = (lineage ? 'monsuc_rank_lineage' : 'monsuc_rank_all') + (beta === 2 ? '_beta2' : '');
        check('全体・血統別は指定された版の順位を使う', c.ctx.monsucRankViewOf(lineage, beta).view === view);
      }
    }
  }

  // ⑫ β3(r1204-044): β3 の中身をそろえた育成(rankBeta 3)は β3 の登録先・見え方へ。欠けた β3 の育成と、β3 の印を持つ β2 の育成は送らない
  {
    const b3 = { afit: 1, hp3: 1, uk3: 1 };
    const c = loadCtx({}, { server: () => ({ status: 503, body: '{}' }) });
    await c.ctx.monsucRankSubmit({ run: runOf({ id: 'run3mua0001', rankBeta: 3, aid: 'mua', ...b3, mh05: 1, ax3: { e: 0, n: 0, c: '' } }), ev, name: 'β3' });
    c.env.server = okServer;
    await c.ctx.monsucRankFlush();
    check('⑫ β3は送り直してもβ3の登録先', c.calls.length === 2 && c.calls.every(x => x.url.endsWith('/monsuc_rank_submit_beta3')) && c.calls.every(x => x.body.p_row.rank_beta === 3), JSON.stringify(c.calls.map(x => x.url)));
    const R = (o) => c.ctx.monsucRankRowOf({ owner: 'o', run: runOf(o), ev, name: 'x', colors: [], userName: 'u' });
    check('⑫ β3 のきき・あつも送る', !!R({ rankBeta: 3, aid: 'kiki', ...b3, ax3: { e: 0, n: 1, c: 'a' } }) && !!R({ rankBeta: 3, aid: 'atsu', ...b3, ar3: 1, arrN: 2 }));
    check('⑫ β3 の中身が欠けた育成は送らない', R({ rankBeta: 3, aid: 'mua', ...b3, ax3: { e: 0 } }) === null && R({ rankBeta: 3, aid: 'kiki', afit: 1, hp3: 1, ax3: {} }) === null
      && R({ rankBeta: 3, aid: 'atsu', ...b3 }) === null && R({ rankBeta: 3, aid: 'erubin', ...b3 }) === null);
    check('⑫ β3 の印を持つ β2 の育成(デバッグの試し)は送らない', R({ rankBeta: 2, aid: 'mua', ...b3, mh05: 1, ax3: {} }) === null && R({ rankBeta: 2, aid: 'kiki' }) === null && R({ rankBeta: 2, aid: 'atsu' }) === null);
    check('⑫ 印の無い β2・β1 の育成は今までどおり送る', !!R({ rankBeta: 2, aid: 'mua' }) && R({ rankBeta: 2, aid: 'mua' }).rank_beta === 2 && R({}).rank_beta === 1);
    for (const lineage of [null, 'mocchi']) check('⑫ β3 の見え方', c.ctx.monsucRankViewOf(lineage, 3).view === (lineage ? 'monsuc_rank_lineage_beta3' : 'monsuc_rank_all_beta3'));
    check('⑫ 公開の印が偽ならランキング画面は β2・β1 のまま', JSON.stringify(c.ctx.monsucRankBetaTabs()) === '[2,1]' && c.ctx.monsucRankBetaNow() === 2);
    c.ctx.msxBeta3Rel = () => true;
    check('⑫ 公開の印が真ならランキング画面は β3 が先頭', JSON.stringify(c.ctx.monsucRankBetaTabs()) === '[3,2,1]' && c.ctx.monsucRankBetaNow() === 3);
    const q = fs.readFileSync(path.join(root, 'docs/sql/monsuc-rank/MONSUC_RANK_BETA3.sql'), 'utf8');
    check('⑫ docs/sql と migrations が同じ(β3)', q === fs.readFileSync(path.join(root, 'supabase/migrations/202612040002_monsuc_rank_beta3.sql'), 'utf8'));
    check('⑫ β3 の SQL は見え方・入口を足すだけ(行を消さない・β1/β2 の見え方を変えない)', q.includes('monsuc_rank_all_beta3') && q.includes('monsuc_rank_submit_beta3') && !/delete from|truncate|drop table|drop view/i.test(q)
      && !/create or replace view public\.monsuc_rank_(all|lineage)(_beta2)? /.test(q));
  }

  // ⑬ β4の初期表示と再送。実際の計算の芯で作って読み直した育成を、各版の入口と見え方に照合する。
  {
    const { SUC } = require('./load').load();
    const finish = (aid, beta) => {
      const s = SUC.newRun({
        id: 'beta' + beta + 'rank' + aid, aid, species: 'Mocchi', rankBeta3: beta === 3, rankBeta4: beta === 4,
        assistFit: true, hpAssist3: true, uketsugu3: true, aidSkill3: true, muaHalf: aid === 'mua', atsuArrange3: aid === 'atsu'
      });
      return { ...SUC.restore(JSON.parse(JSON.stringify(s))), over: 'done' };
    };
    const a = finish('mua', 4), b = finish('kiki', 3);
    const m = { mh_monsuc_rank_sent_v1: ['self-0001-old0001'] };
    const c = loadCtx(m, { server: () => ({ status: 404, body: '{}' }) });
    c.ctx.msxBeta3Rel = c.ctx.msxBeta4Rel = () => true;
    check('⑬ β4の次に以前の版を並べる', JSON.stringify(c.ctx.monsucRankBetaTabs()) === '[4,3,2,1]' && c.ctx.monsucRankBetaNow() === 4);
    const rowOf = run => c.ctx.monsucRankRowOf({ owner: 'self-0001', run, ev, name: '検査' });
    for (const beta of [3, 4]) for (const aid of ['mua', 'kiki', 'atsu']) {
      const row = rowOf(finish(aid, beta));
      check('⑬ 版と計算の番号を維持 ' + beta + aid, row && row.rank_beta === beta && row.engine_version === (beta === 4 ? 11 : 9) && row.coach === aid);
    }
    check('⑬ 旧版の計算とβ4・未知の版・助手の印の不足は通さない',
      !rowOf({ ...a, v: 9 }) && !rowOf({ ...a, v: 10 }) && !rowOf({ ...a, v: 1001 }) && !rowOf({ ...a, rankBeta: 3 }) && !rowOf({ ...a, rankBeta: 8 }) && !rowOf({ ...a, afit: undefined }));
    for (const broken of [{ ...a, v: 9 }, { ...a, v: 10 }, { ...a, v: undefined }, { ...a, afit: undefined }, { ...b, v: 10 }]) {
      const resumed = SUC.restore(SUC.restore(broken));
      check('⑬ 保存の版に矛盾があれば育成を続けられても登録はしない',
        resumed && resumed.rankBeta === broken.rankBeta && resumed.rankInvalid === 1 && !rowOf({ ...resumed, over: 'done' }));
    }
    const pending = 'mh_monsuc_rank_pending_beta4_v1', sent = 'mh_monsuc_rank_sent_beta4_v1';
    const prior = await c.ctx.monsucRankSubmit({ run: b, ev, name: '旧' });
    const old = () => JSON.stringify([m.mh_monsuc_rank_pending_v1, m.mh_monsuc_rank_sent_v1]);
    const before = old();
    const next = await c.ctx.monsucRankSubmit({ run: a, ev, name: '新' });
    check('⑬ 旧端末が再送する列にβ4を混ぜず、β4の入口が未適用でも登録待ち', prior.pending && next.pending
      && m[pending]?.length === 1 && old() === before && (await c.ctx.monsucRankPendingCount()) === 2
      && await c.ctx.monsucRankStatusOf(a.id) === 'pending' && await c.ctx.monsucRankStatusOf(a.id, 3) === null);
    check('⑬ β4で失敗しても旧版の登録先へ送らない', c.calls.length === 2 && c.calls[1].url.endsWith('/monsuc_rank_submit_beta4')
      && c.calls[1].body.p_row.rank_beta === 4 && c.calls[1].body.p_row.engine_version === 11);
    const load4 = (...x) => { const r = loadCtx(...x); r.ctx.msxBeta3Rel = r.ctx.msxBeta4Rel = () => true; return r; };
    let restarted = load4(m, { server: () => ({ status: 200, body: JSON.stringify({ ok: false, reason: 'beta_mismatch' }) }) });
    await restarted.ctx.monsucRankFlush(4);
    check('⑬ 別版と判定された行も消さず誤登録しない', m[pending]?.length === 1 && !m[sent] && old() === before);
    restarted = load4(m);
    const rr = await restarted.ctx.monsucRankFlush(4);
    check('⑬ 復帰後にβ4の1件だけを送って旧版を保つ', rr.ok && rr.left === 1 && old() === before && restarted.calls.length === 1
      && restarted.calls[0].url.endsWith('/monsuc_rank_submit_beta4') && m[sent]?.[0] === 'self-0001-' + a.id && !m[pending].length);
    const twice = await restarted.ctx.monsucRankSubmit({ run: a, ev, name: '新' });
    check('⑬ β4の送信済みを二重に送らない', twice.reason === 'skip' && restarted.calls.length === 1 && await restarted.ctx.monsucRankStatusOf(a.id) === 'sent');
    const last = await restarted.ctx.monsucRankFlush();
    check('⑬ β3も元の列から送れる', last.ok && last.left === 0 && restarted.calls.length === 2 && restarted.calls[1].url.endsWith('/monsuc_rank_submit_beta3')
      && m.mh_monsuc_rank_sent_v1.join(',') === 'self-0001-old0001,self-0001-' + b.id && m[sent].length === 1);
    restarted.env.server = () => ({ status: 200, body: '[]' });
    await restarted.ctx.monsucRankReadRun(b.id, 3);
    const readBack = restarted.calls[restarted.calls.length - 1].url;
    check('⑬ 引退時の再送で今回の育成だけを読む', readBack.includes('/monsuc_rank_all_beta3?') && readBack.includes('run_id=in.(self-0001-' + b.id + ')'));
    for (const beta of [3, 4]) for (const lineage of [null, 'mocchi']) {
      const start = restarted.calls.length;
      const page = await restarted.ctx.monsucRankRead({ beta, lineage });
      const reads = restarted.calls.slice(start);
      const view = (lineage ? 'monsuc_rank_lineage_beta' : 'monsuc_rank_all_beta') + beta;
      check('⑬ 上位と自分の読み取りは同じ版 ' + view, page && reads.length === 2 && reads.every(call => call.url.includes('/' + view + '?'))
        && reads[1].url.includes(beta === 4 ? a.id : b.id) && !reads[1].url.includes(beta === 4 ? b.id : a.id));
    }
    const held = { ...m, mh_monsuc_rank_pending_v1: [{ ...rowOf(b), raw_id: b.id, run_id: 'other-001-' + b.id }],
      mh_monsuc_rank_sent_v1: [], [pending]: [{ ...rowOf(a), raw_id: a.id, run_id: null }], [sent]: [] };
    const h = loadCtx(held); h.ctx.msxBeta4Rel = () => true;
    const skipped = await h.ctx.monsucRankFlush();
    check('⑬ 他の持ち主の保留を消さず次の枠を送る', skipped.ok && skipped.left === 1 && held.mh_monsuc_rank_pending_v1[0].held === true
      && h.calls.length === 1 && h.calls[0].url.endsWith('/monsuc_rank_submit_beta4'));
    const bad = load4({ [pending]: [{ raw_id: a.id }, { raw_id: b.id, rank_beta: 3 }], [sent]: 'broken',
      mh_monsuc_rank_pending_v1: [{ raw_id: a.id, rank_beta: 4, engine_version: 10 }, { raw_id: a.id, engine_version: 10 }] });
    await bad.ctx.monsucRankFlush();
    check('⑬ 壊れたβ4の登録待ちをβ1に送らない', !bad.calls.length && !(await bad.ctx.monsucRankSentList(4)).length);
    // ⑭ 取り下げた最初のβ4(版10)の登録待ち: 送らない・件数に出さない・書き直しても1件も消えない。印が切のあいだは版11も送らず残す
    {
      const v10 = { ...rowOf(a), engine_version: 10, raw_id: 'withdrawn10', run_id: null };
      const v11 = { ...rowOf(a), raw_id: a.id, run_id: null };
      const store = { [pending]: [v10, v11], [sent]: [] };
      const off = loadCtx(store); off.ctx.msxBeta3Rel = () => true; off.ctx.msxBeta4Rel = () => false;
      await off.ctx.monsucRankFlush(4);
      check('⑭ β4を閉じているあいだは送らず残す', !off.calls.length && store[pending].length === 2 && JSON.stringify(off.ctx.monsucRankBetaTabs()) === '[3,2,1]');
      const on = load4(store);
      check('⑭ 版10は登録待ちの件数に出さない', await on.ctx.monsucRankPendingCount() === 1 && await on.ctx.monsucRankStatusOf('withdrawn10', 4) === null);
      const f1 = await on.ctx.monsucRankFlush(4); await on.ctx.monsucRankFlush(4);
      check('⑭ 版11だけ送り、版10は控えのまま残る', f1.ok && f1.left === 0 && on.calls.length === 1 && on.calls[0].body.p_row.engine_version === 11
        && JSON.stringify(store[pending]) === JSON.stringify([v10]));
      const many = { [pending]: [v10], [sent]: [] }; const mc = load4(many);
      await mc.ctx.monsucRankPendingSave(Array.from({ length: 60 }, (_, i) => ({ ...v11, raw_id: 'many' + i + 'xxxx' })), 4);
      check('⑭ 登録待ちがいっぱいでも控えは押し出されない', many[pending].length === 51 && many[pending][0].raw_id === 'withdrawn10');
      for (const aid of ['sorashido', 'kyuko', 'erubin']) {
        const s = { ...SUC.restore(JSON.parse(JSON.stringify(SUC.newRun({ id: 'aid2rank' + aid, aid, species: 'Mocchi', rankBeta4: true, assistFit: true, hpAssist3: true, uketsugu3: true, aidSkill2: true })))), over: 'done' };
        const row = rowOf(s);
        check('⑭ 新しい助手もβ4の枠へ載る ' + aid, row && row.rank_beta === 4 && row.engine_version === 11 && row.coach === aid);
        check('⑭ 新しい助手はほかの枠へ混ざらない ' + aid, !rowOf({ ...s, a2: undefined }) && !rowOf({ ...s, rankBeta: 3, v: 9 }) && !rowOf({ ...s, rankBeta: 2, v: 9 }));
      }
    }
    require('./monsuc-beta4-sql-check.js');
  }

  console.log(failed ? `NG ${failed}件` : 'OK: モンヒロサクセスの総合力ランキングの端末の口');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('NG: 例外', e && e.stack); process.exit(1); });
