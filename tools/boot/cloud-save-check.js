#!/usr/bin/env node
// クラウドに預ける 段2(26-cloud-save.jsx)を、偽の Supabase と2台の端末で動かして見張る(2026-12-11 開発部クラフト)
// - 預ける中身は mh_* だけ(mh_cloud_* と mh_ でないキーは入らない)。縮めて戻すと同じ
// - 初回は rev1。別の端末が初回のつもりで預けると「食い違い」で、クラウドは変わらない
// - 戻す: 先に端末の今を控えの枠へ預け、既存の口(mhApplyBackupRestore)で戻す。mh_cloud_* は戻さない。二度目は「もう戻してある」
// - 控えを預けられないとき・中身が壊れているときは、端末を1つも変えない
// - 食い違いで「この端末」: クラウドの最新は「選ばなかった方」へ移り、端末の今が最新になる
// - 消す: 3つの枠と中身が消える。端末は変わらない
// - 自分の書いた版(返事が届く前に止まった)は「別の端末」と言わず続きを保存する。本当に別の端末の版・中身が入れかわった端末は、今までどおり止めて選ばせる(2026-12-24)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const dir = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const authSrc = fs.readFileSync(path.join(dir, '26-cloud-auth.jsx'), 'utf8');
const saveSrc = fs.readFileSync(path.join(dir, '26-cloud-save.jsx'), 'utf8');
let ng = 0;
const check = (name, ok) => { if (!ok) ng++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}`); };

check('JSX を含まない(ランキングの検査が JS として動かす範囲)', !/<[A-Za-z][^>]*>/.test(saveSrc.replace(/\/\/.*$/gm, '')));
check('戻すのは既存の口 mhApplyBackupRestore', /window\.mhApplyBackupRestore\(decoded\.data, decoded\.keys\)/.test(saveSrc));

const UID = '11111111-2222-3333-4444-555555555555';
// ---- 偽の Supabase(表 cloud_saves・関数 cloud_save_put / cloud_save_forget・Storage) ----
const server = { rows: {}, objects: new Map(), failUpload: false, putCalls: 0 };
const reply = (status, json) => ({ ok: status >= 200 && status < 300, status, json: async () => json, arrayBuffer: async () => new ArrayBuffer(0) });
// server.cut: 'before' … 表へ書く前に通信が切れる / 'error' … 書いたあと返事だけ通信エラー / 'stop' … 書いたあとアプリが止められ、返事が永久に来ない
const fakeFetch = async (url, init = {}) => {
  const cut = String(url).includes('/rpc/cloud_save_put') && (!server.cutSlot || JSON.parse(init.body).p_slot === server.cutSlot) ? server.cut : '';
  if (cut === 'before') throw new TypeError('Load failed');
  // server.during: その通信の途中で1回だけ起こすこと
  if (server.during && server.during.match(String(url), init)) { const run = server.during.run; server.during = null; run(); }
  const res = await fakeServer(url, init);
  if (cut === 'error') throw new TypeError('Load failed');
  if (cut === 'stop') { server.stopped(); return new Promise(() => {}); }
  return res;
};
const fakeServer = async (url, init = {}) => {
  const u = new URL(url); const p = u.pathname; const method = (init.method || 'GET').toUpperCase();
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
  if (p === '/rest/v1/rpc/cloud_save_put') {
    server.putCalls++;
    const { p_slot: slot, p_expected_rev: exp, p_object_path: obj } = body;
    if (!String(obj).startsWith(UID + '/')) return reply(200, { ok: false, reason: 'bad_path' });
    const cur = server.rows[slot];
    if (slot === 'latest' && ((cur && exp !== cur.rev) || (!cur && exp !== null))) {
      return reply(200, { ok: false, reason: 'conflict', current_rev: cur ? cur.rev : null });
    }
    const rev = cur ? cur.rev + 1 : 1;
    server.rows[slot] = { slot, rev, object_path: obj, saved_at: new Date().toISOString(), device_id: body.p_device_id, last_played_at: body.p_last_played_at, size_bytes: body.p_size_bytes, hash: body.p_hash, summary: body.p_summary };
    return reply(200, { ok: true, rev });
  }
  if (p === '/rest/v1/rpc/cloud_save_forget') { server.rows = {}; return reply(200, { ok: true }); }
  if (p === '/rest/v1/cloud_saves' && server.failRead) return reply(503, null);
  if (p === '/rest/v1/cloud_saves') return reply(200, Object.values(server.rows).map(r => ({ ...r })));
  if (p.startsWith('/storage/v1/object/list/cloud-saves')) {
    const prefix = body.prefix + '/';
    return reply(200, [...server.objects.keys()].filter(k => k.startsWith(prefix)).map(k => ({ name: k.slice(prefix.length) })));
  }
  if (p.startsWith('/storage/v1/object/authenticated/cloud-saves/')) {
    const key = p.slice('/storage/v1/object/authenticated/cloud-saves/'.length);
    const b = server.objects.get(key);
    if (!b) return reply(404, null);
    return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  }
  if (p === '/storage/v1/object/cloud-saves' && method === 'DELETE') { body.prefixes.forEach(k => server.objects.delete(k)); return reply(200, []); }
  if (p.startsWith('/storage/v1/object/cloud-saves/') && method === 'POST') {
    if (server.failUpload) return reply(500, null);
    server.objects.set(p.slice('/storage/v1/object/cloud-saves/'.length), new Uint8Array(init.body));
    return reply(200, {});
  }
  return reply(404, null);
};

// ---- 端末をつくる ----
// shared を渡すと、同じ置き場を使う別の画面になる
const makeDevice = (initial, shared = null) => {
  const store = shared || new Map(Object.entries(initial));
  const ls = {
    get length() { return store.size; }, key: i => [...store.keys()][i] ?? null,
    getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k),
  };
  const applied = [];
  const pendingTimers = [];
  const ctx = {
    console, URL, URLSearchParams, TextEncoder, TextDecoder, Promise, clearTimeout, AbortController, Blob, Response, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    // 90 秒の待ちは本当には待たない(控えて、検査から呼ぶ)
    setTimeout: (fn, ms) => { if (ms > 60000) { pendingTimers.push(fn); return 1000 + pendingTimers.length; } return setTimeout(fn, ms); },
    CompressionStream, DecompressionStream, btoa: s => Buffer.from(s, 'binary').toString('base64'),
    SUPABASE_URL: 'https://sb.test', SUPABASE_KEY: 'sb_publishable_test', navigator: { userAgent: 'test' },
    fetch: fakeFetch, levelInfo: (xp) => ({ level: Math.floor(Number(xp) / 100) + 1 }),
  };
  ctx.window = {
    localStorage: ls, crypto: { getRandomValues: a => crypto.randomFillSync(a), subtle: crypto.webcrypto.subtle },
    location: { href: 'https://x.test/', origin: 'https://x.test', pathname: '/', search: '' }, history: { replaceState() {} },
    dispatchEvent: () => true,
    mhApplyBackupRestore: (data, keys) => { applied.push(keys.slice()); keys.forEach(k => ls.setItem(k, data[k])); return { veteran: true }; },
  };
  vm.createContext(ctx);
  vm.runInContext(authSrc + '\n' + saveSrc + '\nthis.api={cloudHoldAuto,mhCloudAutoBackup,mhCloudSetAuto,mhCloudBackupNow,mhCloudRestore,mhCloudKeepLocal,mhCloudForget,mhCloudReadSlots,cloudReadState,cloudEncode,cloudDecode,cloudCollectLocal,cloudAheadSide,cloudSummaryOf};', ctx);
  ls.setItem('mhcloud_auth_v1', JSON.stringify({ v: 1, access_token: 'AT', refresh_token: 'RT', expires_at: 9e9, user_id: UID, providers: ['google'] }));
  return { api: ctx.api, store, applied, pendingTimers, ls, win: ctx.window };
};
// 本物の復元の口(data/mhsave-backup.js)を、その端末の置き場で動かす
const mhsaveSrc = fs.readFileSync(path.join(dir, '..', '..', 'data', 'mhsave-backup.js'), 'utf8');
const realBackup = (device) => {
  const win = { localStorage: device.ls, addEventListener() {} };
  const doc = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }), readyState: 'loading', body: null, documentElement: null };
  const src = mhsaveSrc.replace('window.mhApplyBackupRestore =', 'Object.assign(window, { collectBackupCode, decodeBackupCode }); window.mhApplyBackupRestore =');
  vm.runInNewContext(src, { window: win, document: doc, console, btoa, atob, setTimeout, MutationObserver: class { observe() {} disconnect() {} } });
  return win;
};
const realRestore = (device, data) => realBackup(device).mhApplyBackupRestore(data, Object.keys(data).filter(k => k.startsWith('mh_')));
const mhOnly = (store) => JSON.stringify([...store].filter(([k]) => k.startsWith('mh_') && !k.startsWith('mh_cloud_')).sort());

// ---- 自分の書いた版を「別の端末」と言わない(2026-12-24 r1223-553) ----
const ownRevision = async (check) => {
  const st = (d) => JSON.parse(d.store.get('mh_cloud_backup_v1') || '{}');
  const reset = () => { server.rows = {}; server.objects.clear(); server.cut = ''; server.cutSlot = ''; };
  const reopen = (d) => makeDevice(Object.fromEntries(d.store)); // 開き直し・丸ごと写し(置き場が全部同じ)
  const gold = async (d) => (await d.api.cloudDecode(server.objects.get(server.rows.latest.object_path))).data.mh_gold;
  const cutSend = async (d, how, slot = 'latest', send = () => d.api.mhCloudBackupNow()) => {
    server.cut = how; server.cutSlot = slot;
    const stopped = new Promise((r) => { server.stopped = r; });
    const r = await Promise.race([send(), stopped]);
    server.cut = '';
    return r;
  };
  const start = async (value = '1') => { reset(); const d = makeDevice({ mh_gold: value, mh_masu_mons: '[]' }); await d.api.mhCloudBackupNow(); return d; };
  const o0 = makeDevice({ mh_gold: '1' });
  const age = (d, patch = {}) => d.store.set('mh_cloud_backup_v1', JSON.stringify({ ...st(d), lastAt: 0, ...patch }));

  // ① 書けた直後にアプリが止まる → 進めて開き直す
  let a = await start(); a.store.set('mh_gold', '2');
  await cutSend(a, 'stop');
  check('自分の版①: 書けた直後に止まり、手元の版が1つ古い(この場面を作れている)', server.rows.latest.rev === 2 && st(a).lastRev === 1);
  a = reopen(a); a.store.set('mh_gold', '3'); age(a);
  const r1 = await a.api.mhCloudAutoBackup('home');
  check('自分の版①: 開き直して進めても帯を出さず、続きを保存する(rev3)', r1.ok && !st(a).conflictRev && server.rows.latest.rev === 3 && await gold(a) === '3' && !st(a).pending.length);
  // ② はじめての保存で止まる
  reset(); let b = makeDevice({ mh_gold: '1', mh_masu_mons: '[]' });
  await cutSend(b, 'stop'); b = reopen(b); b.store.set('mh_gold', '2');
  const r2 = await b.api.mhCloudBackupNow();
  check('自分の版②: はじめての保存で止まっても、続きを保存する', r2.ok && server.rows.latest.rev === 2 && !st(b).conflictRev);
  // ③ 返事だけ通信エラー: 最新の中身を消さない
  const c = await start(); c.store.set('mh_gold', '2');
  const r3 = await cutSend(c, 'error');
  check('自分の版③: 返事だけ届かないとき、クラウドの最新の中身を消さない', !r3.ok && r3.reason === 'network' && server.rows.latest.rev === 2 && await gold(c) === '2');
  c.store.set('mh_gold', '3');
  check('自分の版③: 次の保存で続きを預け、いらない中身は片づく', (await c.api.mhCloudBackupNow()).ok && await gold(c) === '3' && (await new Promise(r => setTimeout(r, 50)), server.objects.size === 1));
  // ④ 書く前に切れる(届いていない)を2回 → ふつうに預けられる
  const d = await start(); d.store.set('mh_gold', '2');
  await cutSend(d, 'before'); await cutSend(d, 'before');
  check('自分の版④: 届いていなかったときは、版を合わせずふつうに預ける', (await d.api.mhCloudBackupNow()).ok && server.rows.latest.rev === 2 && !st(d).pending.length);
  // ⑤ 止まったあと、別の端末がクラウドから戻して先に進めた → 必ず止めて選ばせる
  let e = await start(); e.store.set('mh_gold', '2'); await cutSend(e, 'stop');
  const other = makeDevice({ mh_gold: '0', mh_masu_mons: '[]' });
  await other.api.mhCloudRestore('latest', 'not_chosen'); other.store.set('mh_gold', '50');
  await other.api.mhCloudBackupNow();
  e = reopen(e); e.store.set('mh_gold', '3');
  const r5 = await e.api.mhCloudBackupNow();
  check('守る⑤: 別の端末が先に進めていたら、控えがあっても止めて選ばせる', !r5.ok && r5.reason === 'conflict' && await gold(e) === '50' && !!st(e).conflictRev);
  age(e); await e.api.mhCloudAutoBackup('home');
  check('守る⑤: 別の端末の版の帯は、自動でほどかない', !!st(e).conflictRev && await gold(e) === '50');
  // ⑥ 丸ごと写した2台が同じ控えを持つ: 先の1台だけ続きを預け、後の1台は止まる
  let f = await start(); f.store.set('mh_gold', '2'); await cutSend(f, 'stop');
  const f1 = reopen(f), f2 = reopen(f); f1.store.set('mh_gold', '31'); f2.store.set('mh_gold', '32');
  const rf1 = await f1.api.mhCloudBackupNow(), rf2 = await f2.api.mhCloudBackupNow();
  check('守る⑥: 丸ごと写した2台は、先の1台だけが続きを預け、後の1台は選ばせる', rf1.ok && !rf2.ok && rf2.reason === 'conflict' && await gold(f) === '31');
  // ⑦ 止まる前に写した端末(控えなし・端末の id は同じ)は、版が1つ先でも自分の版と言わない
  const g = await start(); const g2 = reopen(g); g.store.set('mh_gold', '2'); await cutSend(g, 'stop'); g2.store.set('mh_gold', '9');
  const r7 = await g2.api.mhCloudBackupNow();
  check('守る⑦: 端末の id が同じだけでは自分の版と言わない', !r7.ok && r7.reason === 'conflict' && await gold(g) === '2');
  // ⑧ 引き継ぎコードで写した端末(端末の id は別)は、写ってきた控えを使わない
  let h = await start(); h.store.set('mh_gold', '2'); await cutSend(h, 'stop');
  const h2 = makeDevice(Object.fromEntries([...h.store].filter(([k]) => k.startsWith('mh_')))); h2.store.set('mh_gold', '9');
  const r8 = await h2.api.mhCloudBackupNow();
  check('守る⑧: 引き継ぎコードで写った控えは使わず、選ばせる', st(h).pending.length === 1 && !r8.ok && r8.reason === 'conflict' && await gold(h) === '2');
  // ⑨ 止まったあとに、クラウドの印の無い古いセーブを戻した: 中身は送った版の続きではない
  let i = await start(); i.store.set('mh_gold', '2'); await cutSend(i, 'stop'); i = reopen(i);
  realRestore(i, { mh_gold: '0' });
  const r9 = await i.api.mhCloudBackupNow();
  check('守る⑨: 古いセーブを戻したあとは、控えを捨てて選ばせる', !st(i).pending.length && !r9.ok && r9.reason === 'conflict' && await gold(i) === '2');
  // ⑩ 同じ端末の古い .mhsave(状態も入っている)を戻した: 控えも一緒に古くなる
  let j = await start(); const file = Object.fromEntries([...j.store].filter(([k]) => k.startsWith('mh_')));
  j.store.set('mh_gold', '2'); await cutSend(j, 'stop'); j = reopen(j); realRestore(j, file);
  const r10 = await j.api.mhCloudBackupNow();
  check('守る⑩: 同じ端末の古い .mhsave を戻したあとも選ばせる', j.store.get('mh_gold') === '1' && !r10.ok && r10.reason === 'conflict' && await gold(j) === '2');
  // ⑪ 立ってしまった印: 控えで自分の版と分かるときだけ自動でほどく
  let k = await start(); k.store.set('mh_gold', '2'); await cutSend(k, 'stop'); k = reopen(k); k.store.set('mh_gold', '3');
  age(k, { conflictRev: 2, pending: st(k).pending.map((v) => ({ ...v, at: Date.now() - 600000 })) });
  const r11 = await k.api.mhCloudAutoBackup('home');
  check('自分の版⑪: 自分の版と分かる帯は自動でほどけ、続きを保存する', r11.ok && !st(k).conflictRev && await gold(k) === '3');
  let l = await start(); l.store.set('mh_gold', '2'); await cutSend(l, 'stop'); l = reopen(l); l.store.set('mh_gold', '3'); age(l, { conflictRev: 2, pending: undefined });
  const puts = server.putCalls;
  check('守る⑪: 控えの無い帯(前からの物)は、ほどかず選ばせる', (await l.api.mhCloudAutoBackup('home')).reason === 'conflict_wait' && !!st(l).conflictRev && server.putCalls === puts);
  let m = await start(); m.store.set('mh_gold', '2'); await cutSend(m, 'stop'); m = reopen(m); age(m, { conflictRev: 2 });
  server.failRead = true; const r12 = await m.api.mhCloudAutoBackup('home'); server.failRead = false;
  check('守る⑪: クラウドを読めないあいだは、ほどかない', r12.reason === 'conflict_wait' && !!st(m).conflictRev);
  // ⑫ 「この端末」を選んだ返事だけ届かず、もう一度選んだ: 選ばなかった別の端末のデータを消さない
  const n = await start('70'); const n2 = makeDevice({ mh_gold: '5', mh_masu_mons: '[]' });
  await n2.api.mhCloudBackupNow();
  await cutSend(n2, 'error', 'latest', () => n2.api.mhCloudKeepLocal());
  n2.store.set('mh_gold', '6');
  const r13 = await n2.api.mhCloudKeepLocal();
  const kept = await n.api.cloudDecode(server.objects.get(server.rows.not_chosen.object_path));
  check('守る⑫: 「この端末」を2回選んでも、選ばなかった方の控えは別の端末のデータのまま', r13.ok && kept.data.mh_gold === '70' && await gold(n2) === '6' && !st(n2).conflictRev);
  // ⑭ 保存の途中で中身が入れかわったとき: 途中だった保存の結果を記録に混ぜず、次の保存で選ばせる
  const isPut = (url, init) => url.includes('/rpc/cloud_save_put') && JSON.parse(init.body).p_slot === 'latest';
  const isUpload = (url, init) => url.includes('/object/cloud-saves/') && init.method === 'POST';
  const isRead = (url) => url.includes('/rest/v1/cloud_saves');
  const latestPath = () => server.rows.latest.object_path;
  let n14 = 0;
  for (const match of [isRead, isUpload, isPut]) {
    for (const stop of [true, false]) for (const withState of [true, false]) for (const same of [true, false]) {
      let q = await start('100');
      const saved = Object.fromEntries([...q.store].filter(([k]) => k.startsWith('mh_') && (withState || !k.startsWith('mh_cloud_'))));
      q.store.set('mh_gold', '900'); await q.api.mhCloudBackupNow();
      q.store.set('mh_gold', '1000');
      const by = same ? q : makeDevice({}, q.store);
      server.during = { match, run: () => realRestore(by, saved) };
      if (stop) await cutSend(q, 'stop'); else await q.api.mhCloudBackupNow();
      const hit = server.during === null; server.during = null;
      const before = latestPath(), body = await gold(q);
      q = reopen(q); age(q);
      const next = await q.api.mhCloudAutoBackup('home');
      check(`守る⑭-${++n14}: 途中で中身が入れかわっても、止めて選ばせる`, hit && q.store.get('mh_gold') === '100' && !next.ok && next.reason === 'conflict' && !!st(q).conflictRev && latestPath() === before && await gold(q) === body && Number(body) >= 900);
    }
  }
  // ⑮ 重なっていなくても、クラウドの記録の無いセーブを戻したあとは選ばせる
  const u = await start('900'); realRestore(u, { mh_gold: '100' });
  const r15 = await u.api.mhCloudBackupNow();
  check('守る⑮: 記録の無いセーブを戻したあとは、版が分からない物として選ばせる', !r15.ok && r15.reason === 'conflict' && await gold(u) === '900');
  // ⑯ クラウドから・控えから戻す(本物の復元の口)のあとは、今までどおり続けて預けられる
  const v = await start('10'); v.win.mhApplyBackupRestore = (data) => realRestore(v, data);
  v.store.set('mh_gold', '20'); await v.api.mhCloudBackupNow(); v.store.set('mh_gold', '30');
  const v1 = await v.api.mhCloudRestore('latest', 'before_restore'); v.store.set('mh_gold', '40');
  const v2 = await v.api.mhCloudBackupNow();
  const v3 = await v.api.mhCloudRestore('before_restore', 'not_chosen');
  const restored = v.store.get('mh_gold'); v.store.set('mh_gold', '50');
  const v4 = await v.api.mhCloudBackupNow();
  check('⑯: クラウドから・控えから戻したあとは、続けて預けられる', v1.ok && v2.ok && v3.ok && restored === '30' && v4.ok && !st(v).conflictRev && await gold(v) === '50');
  // ⑰ 自動の保存の途中でクラウドから戻した: 途中だった保存の結果は記録に入らない
  let w = await start('10'); w.win.mhApplyBackupRestore = (data) => realRestore(w, data);
  w.store.set('mh_gold', '20');
  let picked = null;
  server.during = { match: isUpload, run: () => { picked = w.api.mhCloudRestore('latest', 'before_restore'); } };
  await w.api.mhCloudBackupNow(); const w1 = await picked;
  const cloudNow = latestPath(); w = reopen(w); w.store.set('mh_gold', '11');
  const w2 = await w.api.mhCloudBackupNow();
  check('守る⑰: 保存とクラウドからの復元が重なっても、古い方で上書きしない', w1.ok && (w2.ok ? server.rows.latest.rev === 2 : latestPath() === cloudNow && w2.reason === 'conflict'));
  // ⑱ 「この端末」を選んだ途中で中身が入れかわった
  const x0 = await start('70'); const x = makeDevice({ mh_gold: '5', mh_masu_mons: '[]' }); await x.api.mhCloudBackupNow();
  server.during = { match: isUpload, run: () => realRestore(x, { mh_gold: '1' }) };
  const x1 = await x.api.mhCloudKeepLocal();
  check('守る⑱: 「この端末」を選んだ途中で中身が入れかわったら、書かずにやめる', !x1.ok && x1.reason === 'content_changed' && await gold(x0) === '70' && !st(x).lastRev);
  // 進み具合: 時刻では決めない。値どうしが食い違う・同じ・古い要約で値が無いときは決めつけない
  const side = o0.api.cloudAheadSide;
  check('進み具合: 端末の方が進んでいるときに「クラウドが進んでいる」と言わない', side({ lv: 5, xp: 400, play: 100 }, { lv: 5, xp: 450, play: 200 }) === 'local' && side({ lv: 6 }, { lv: 5, xp: 450, play: 200 }) === 'cloud'
    && side({ lv: 6, play: 100 }, { lv: 5, play: 200 }) === '' && side({ lv: 5 }, { lv: 5, xp: 450, play: 200 }) === '' && side(null, { lv: 5 }) === '' && side({ lv: '9' }, { lv: 5 }) === '');
  const sum = o0.api.cloudSummaryOf({ mh_playtime_v1: '{"totalMs":5000}', mh_breeder_xp: '120' });
  check('進み具合: 要約に遊んだ時間と経験値が入る(無ければ null)', sum.play === 5000 && sum.xp === 120 && o0.api.cloudSummaryOf({}).play === null && o0.api.cloudSummaryOf({}).xp === null);
  // ⑬ 控えの形が壊れていても落ちない・使わない
  const o = await start(); o.store.set('mh_gold', '2'); age(o, { pending: [null, 5, { path: 'x' }, { path: server.rows.latest.object_path }] });
  check('守る⑬: 形の壊れた控えは無い物として読む', !o.api.cloudReadState().pending.length && (await o.api.mhCloudBackupNow()).ok);
  reset();
};

// ビートクエストの3つの記録。読み書きの窓口に渡る文字列を、空白・日本語も含めて照合する。
const questSlots = async () => {
  const quest = fs.readFileSync(path.join(dir, '39-beat-quest.jsx'), 'utf8');
  const prefix = quest.match(/const BEAT_QUEST_PARTY_KEY = '(mh_beat_quest_(?:open_)?)party_v2'/)[1];
  const party = prefix + 'party_v2';
  const old = { [prefix + 'farm_v1']: '{"v":1,"exp":12,"perks":{}}', [party]: '{ "members": [{"sp":"Mocchi","exp":12,"name":"つき"}] }' };
  const extra = {
    [prefix + 'slot2_perks_v1']: '{"Tiger":{"10":"own"}}',
    [prefix + 'slot3_perks_v1']: '{"Suezo":{"10":"own"}}',
    [prefix + 'slot2_party_v2']: '{"members":[{"sp":"Tiger","exp":34,"name":"ほし"}]}',
    [prefix + 'slot3_story_v2']: '{"v":1,"started":[1,2],"cleared":[1]}',
    [prefix + 'slot_v1']: '3',
    [prefix + 'slot2_played_v1']: '1798513200000',
  };
  const all = { [party]: '{"members":[{"sp":"Pixie","exp":56}]}', ...extra };
  const app = fs.readFileSync(path.join(dir, '60-app.jsx'), 'utf8');
  const code = app.slice(app.indexOf('const generateBackupCode ='), app.indexOf('const backupFileStamp ='));
  for (const [label, source, dest] of [['3つの記録を別の端末へ', all, {}], ['以前の記録を戻してもデータ2・3と選択番号・日付は残る', old, all]]) {
    const from = makeDevice(source), backup = realBackup(from);
    const same = device => Object.entries({ ...dest, ...source }).every(([k, v]) => device.ls.getItem(k) === v);
    const file = backup.collectBackupCode();
    let written = '';
    const appBackup = vm.runInNewContext(code + '\n ({ generateBackupCode, buildBackupCodeForFile, restoreFromBackupCode })', {
      window: backup, hasLocalStorage: () => true, btoa, atob, setBackupCode: value => { written = value; },
      restoreInput: file, setRestoreMsg() {}, setTimeout() {},
    });
    appBackup.generateBackupCode();
    check('引き継ぎコードと2か所のファイルが一致・' + label, !!file && written === file && appBackup.buildBackupCodeForFile() === file);
    const copied = makeDevice(dest);
    backup.localStorage = copied.ls;
    appBackup.restoreFromBackupCode();
    check('コードから復元・' + label, same(copied));
    const local = makeDevice(dest), restore = realBackup(local), decoded = restore.decodeBackupCode(file);
    restore.mhApplyBackupRestore(decoded.data, decoded.keys);
    check('ファイルから復元・' + label, same(local));
    server.rows = {}; server.objects.clear();
    const cloud = makeDevice(dest);
    cloud.win.mhApplyBackupRestore = realBackup(cloud).mhApplyBackupRestore;
    const saved = await from.api.mhCloudBackupNow();
    const got = await cloud.api.mhCloudRestore('latest', 'before_restore');
    check('クラウドから復元・' + label, saved.ok && got.ok && got.reload && same(cloud));
  }
};

const run = async () => {
  const A = makeDevice({ mh_gold: '500', mh_breeder_xp: '1000', mh_masu_mons: '[{"id":1},{"id":2}]', mh_breeder_name: '"あ"', mh_only_a: '"a"', other_key: 'x' });
  const B = makeDevice({ mh_gold: '10', mh_breeder_xp: '0', mh_masu_mons: '[]', mh_only_b: '"b"' });

  const enc = await A.api.cloudEncode(A.api.cloudCollectLocal());
  const dec = await A.api.cloudDecode(enc.bytes);
  check('縮めて戻すと同じ中身(mh_* だけ・mh_ でないキーは入らない)', dec.data.mh_gold === '500' && !('other_key' in dec.data) && dec.hash === enc.hash);

  const a1 = await A.api.mhCloudBackupNow();
  check('A: 初回は rev1 で預けられる', a1.ok && a1.rev === 1 && server.rows.latest.rev === 1);
  check('A: 状態に rev と端末の id を控える', A.api.cloudReadState().lastRev === 1 && !!A.api.cloudReadState().deviceId);
  check('預けた中身に mh_cloud_* が入らない', !Object.keys((await A.api.cloudDecode(server.objects.get(server.rows.latest.object_path))).data).some(k => k.startsWith('mh_cloud_')));
  check('要約に Lv・マスモン数・ダイヤ', server.rows.latest.summary.lv === 11 && server.rows.latest.summary.mons === 2 && server.rows.latest.summary.gold === 500);

  const latestBefore = JSON.stringify(server.rows.latest);
  const b1 = await B.api.mhCloudBackupNow();
  check('B: 初回のつもりで預けると「食い違い」。クラウドは変わらない', !b1.ok && b1.reason === 'conflict' && JSON.stringify(server.rows.latest) === latestBefore && b1.cloud && b1.cloud.rev === 1);
  check('食い違いで残った B の中身は片づく', [...server.objects.keys()].filter(k => k.includes('/latest/')).length === 1);

  // 控えを預けられないときは戻さない
  const bBefore = mhOnly(B.store);
  server.failUpload = true;
  const bf = await B.api.mhCloudRestore('latest', 'not_chosen');
  server.failUpload = false;
  check('控えを預けられないときは戻さない(端末は変わらない)', !bf.ok && bf.reason === 'keep_failed' && mhOnly(B.store) === bBefore && B.applied.length === 0);

  // 中身が壊れているときも何もしない
  const goodPath = server.rows.latest.object_path;
  const good = server.objects.get(goodPath);
  server.objects.set(goodPath, new Uint8Array([1, 2, 3, 4, 5, 6]));
  const bb = await B.api.mhCloudRestore('latest', 'not_chosen');
  server.objects.set(goodPath, good);
  check('中身が壊れているときは控えも取らず何もしない', !bb.ok && bb.reason === 'broken' && mhOnly(B.store) === bBefore && !server.rows.not_chosen);

  // B が「クラウド」を選ぶ
  const bDevice = B.api.cloudReadState().deviceId || '';
  const br = await B.api.mhCloudRestore('latest', 'not_chosen');
  check('B: クラウドで戻せる(開き直しを求める)', br.ok && br.reload);
  check('B: 戻す前の端末の今が「選ばなかった方」に残る', !!server.rows.not_chosen && (await B.api.cloudDecode(server.objects.get(server.rows.not_chosen.object_path))).data.mh_only_b === '"b"');
  check('B: A の中身が入り、B だけのキーは消さずに残す', B.store.get('mh_gold') === '500' && B.store.get('mh_only_a') === '"a"' && B.store.get('mh_only_b') === '"b"');
  check('B: 既存の口へ mh_cloud_* を渡さない', B.applied.length === 1 && !B.applied[0].some(k => k.startsWith('mh_cloud_')));
  check('B: 状態の rev がクラウドに合う・端末の id は B のまま', B.api.cloudReadState().lastRev === 1 && (!bDevice || B.api.cloudReadState().deviceId === bDevice));
  const again = await B.api.mhCloudRestore('latest', 'before_restore');
  check('同じ版を二度戻さない', !again.ok && again.reason === 'already' && B.applied.length === 1);

  // B で遊んで預ける → 合っているので rev2
  B.store.set('mh_gold', '777');
  const b2 = await B.api.mhCloudBackupNow();
  check('B: 戻したあとは続けて預けられる(rev2)', b2.ok && b2.rev === 2);

  // A は rev1 のまま → 食い違い → 「この端末」を選ぶ
  const a2 = await A.api.mhCloudBackupNow();
  check('A: 古い rev で預けると「食い違い」', !a2.ok && a2.reason === 'conflict');
  const cloudLatestPath = server.rows.latest.object_path;
  const keep = await A.api.mhCloudKeepLocal();
  check('A: 「この端末」を選ぶと最新は A(rev3)', keep.ok && server.rows.latest.rev === 3 && (await A.api.cloudDecode(server.objects.get(server.rows.latest.object_path))).data.mh_gold === '500');
  check('A: クラウドにあった B の最新は「選ばなかった方」へ移る', server.rows.not_chosen.object_path === cloudLatestPath && server.objects.has(cloudLatestPath));
  const pointed = new Set(Object.values(server.rows).map(r => r.object_path));
  check('指されていない中身は片づく', [...server.objects.keys()].every(k => pointed.has(k)));

  // 消す
  const aBefore = mhOnly(A.store);
  const f = await A.api.mhCloudForget();
  check('消す: 枠と中身が消え、端末は変わらない', f.ok && !Object.keys(server.rows).length && server.objects.size === 0 && mhOnly(A.store) === aBefore);

  // ---- 段3: 区切りごとに自動で預ける ----
  const C = makeDevice({ mh_gold: '1', mh_masu_mons: '[]' });
  const D = makeDevice({ mh_gold: '2', mh_masu_mons: '[]' });
  const putsBefore = server.putCalls;
  C.api.mhCloudSetAuto(false);
  check('自動が切なら預けない', (await C.api.mhCloudAutoBackup('home')).reason === 'auto_off' && server.putCalls === putsBefore);
  C.api.mhCloudSetAuto(true);
  const c1 = await C.api.mhCloudAutoBackup('home');
  check('自動: はじめての区切りで預ける', c1.ok && server.rows.latest.rev === 1);
  const c2 = await C.api.mhCloudAutoBackup('hidden');
  check('自動: 90 秒の内は送らず、明けたら1回だけの予約', c2.reason === 'wait' && C.pendingTimers.length === 1);
  await C.api.mhCloudAutoBackup('home');
  check('自動: 待ちの内の区切りが続いても予約は1つ', C.pendingTimers.length === 1);
  const stAt = JSON.parse(C.store.get('mh_cloud_backup_v1'));
  C.store.set('mh_cloud_backup_v1', JSON.stringify({ ...stAt, lastAt: Date.now() - 91000 }));
  const putsMid = server.putCalls;
  check('自動: 中身が変わっていなければ送らない', (await C.api.mhCloudAutoBackup('home')).reason === 'same' && server.putCalls === putsMid);
  C.store.set('mh_gold', '99');
  const st2 = JSON.parse(C.store.get('mh_cloud_backup_v1'));
  C.store.set('mh_cloud_backup_v1', JSON.stringify({ ...st2, lastAt: Date.now() - 91000 }));
  const c3 = await C.api.mhCloudAutoBackup('home');
  check('自動: 中身が変わっていれば預ける(rev2)', c3.ok && server.rows.latest.rev === 2);

  // 別の端末 D が自動で預けようとすると食い違い → 止めて、選ぶまで送らない
  const latestC = JSON.stringify(server.rows.latest);
  const d1 = await D.api.mhCloudAutoBackup('home');
  const dState = JSON.parse(D.store.get('mh_cloud_backup_v1'));
  check('自動: 食い違ったら上書きせず、止める印を残す', !d1.ok && d1.reason === 'conflict' && JSON.stringify(server.rows.latest) === latestC && dState.conflictRev === 2);
  D.store.set('mh_cloud_backup_v1', JSON.stringify({ ...dState, lastAt: 0 }));
  const putsD = server.putCalls;
  check('自動: 止める印があるあいだは送らない', (await D.api.mhCloudAutoBackup('home')).reason === 'conflict_wait' && server.putCalls === putsD);
  const dk = await D.api.mhCloudKeepLocal();
  check('選んだら止める印が消える', dk.ok && !JSON.parse(D.store.get('mh_cloud_backup_v1')).conflictRev);
  // ---- ミハリの指摘(2026-12-11) ----
  await A.api.mhCloudForget();
  const E = makeDevice({ mh_gold: '5', mh_masu_mons: '[]' });
  await E.api.mhCloudBackupNow();
  E.store.set('mh_gold', '6');
  const [m1, m2] = await Promise.all([E.api.mhCloudBackupNow(), E.api.mhCloudAutoBackup('home')]);
  const eState = JSON.parse(E.store.get('mh_cloud_backup_v1'));
  check('指摘1: いま預けると自動が同時でも止まりが出ない', m1.ok && !eState.conflictRev && eState.lastRev === server.rows.latest.rev);
  // 預けたあと控え(状態)を書けずに終わった: クラウドの最新はこの端末の書いた版
  E.store.set('mh_cloud_backup_v1', JSON.stringify({ ...eState, lastRev: 1 }));
  E.store.set('mh_gold', '7');
  const self = await E.api.mhCloudBackupNow();
  check('状態が古いだけでも中身が違えば書き直さず、止めて選ばせる(上書きしない)', !self.ok && self.reason === 'conflict' && (await E.api.cloudDecode(server.objects.get(server.rows.latest.object_path))).data.mh_gold === '6');
  // 中身が同じなら止めずに版を合わせる
  E.store.set('mh_gold', '6');
  E.store.set('mh_cloud_backup_v1', JSON.stringify({ ...JSON.parse(E.store.get('mh_cloud_backup_v1')), lastRev: 1, conflictRev: null }));
  const same = await E.api.mhCloudBackupNow();
  check('この端末の版で中身も同じなら、止めずに版を合わせる', same.ok && same.same && JSON.parse(E.store.get('mh_cloud_backup_v1')).lastRev === server.rows.latest.rev);
  // 読み取りに失敗しても止まりの印は残す
  const F = makeDevice({ mh_gold: '8', mh_masu_mons: '[]' });
  server.failRead = true;
  const fr = await F.api.mhCloudBackupNow();
  server.failRead = false;
  check('指摘2: 食い違いで読み取りに失敗しても止まりの印は残し、上書きしない', !fr.ok && fr.reason === 'conflict' && !!JSON.parse(F.store.get('mh_cloud_backup_v1')).conflictRev);
  // 自動で失敗したら、明けたら1回だけ送り直す予約
  const G = makeDevice({ mh_gold: '9', mh_masu_mons: '[]' });
  server.failUpload = true;
  const gf = await G.api.mhCloudAutoBackup('home');
  server.failUpload = false;
  check('指摘2: 自動で送れなかったら、90 秒後に1回だけ送り直す予約', !gf.ok && G.pendingTimers.length === 1);
  check('指摘3: 止まりを窓の外(どの画面でも上の帯)に知らせる', /function CloudConflictNotice\(/.test(fs.readFileSync(path.join(dir, '41-cloud-backup-ui.jsx'), 'utf8'))
    && /<CloudConflictNotice\/>/.test(fs.readFileSync(path.join(dir, '60-app.jsx'), 'utf8')) && /mh-cloud-state/.test(saveSrc));
  check('帯から開く選ぶ窓は、お知らせの窓より手前に出す(下に隠れると、押しても何も起きないように見える)', /<CloudBackupSheet initialView="conflict" zIndex=\{2147483646\}/.test(fs.readFileSync(path.join(dir, '41-cloud-backup-ui.jsx'), 'utf8')));
  // ---- ミハリの再確認 NG(2026-12-11): 引き継ぎコードで写した端末が、別の端末のクラウドを上書きしない ----
  await A.api.mhCloudForget();
  const P = makeDevice({ mh_gold: '100', mh_masu_mons: '[{"id":1}]' });
  const p1 = await P.api.mhCloudBackupNow();
  // 引き継ぎコードと同じく mh_* を全部写す(mh_cloud_backup_v1 も入る。mhcloud_* は入らない)
  const copied = Object.fromEntries([...P.store].filter(([k]) => k.startsWith('mh_')));
  const Q = makeDevice(copied);
  check('写した先の端末は、端末の id が別になる', P.store.get('mhcloud_device_v1') && Q.api.cloudReadState().deviceId === P.store.get('mhcloud_device_v1') && !Q.store.has('mhcloud_device_v1'));
  P.store.set('mh_gold', '200');
  const p2 = await P.api.mhCloudBackupNow();
  const cloudAfterP = JSON.stringify(server.rows.latest);
  Q.store.set('mh_gold', '999');
  const q1 = await Q.api.mhCloudBackupNow();
  check('写した先の端末が預けても、別の端末のクラウドを上書きしない(食い違い)', p1.ok && p2.ok && !q1.ok && q1.reason === 'conflict' && JSON.stringify(server.rows.latest) === cloudAfterP);
  check('写した先の端末は、止まりの印を持つ', !!JSON.parse(Q.store.get('mh_cloud_backup_v1')).conflictRev);
  // 版は合っているのに、クラウドの中身の印が最後に預けた印と違う(同じ端末の状態が古い中身を指している)
  const pState = JSON.parse(P.store.get('mh_cloud_backup_v1'));
  P.store.set('mh_cloud_backup_v1', JSON.stringify({ ...pState, lastHash: '0123456789abcdef0123456789abcdef' }));
  P.store.set('mh_gold', '300');
  const before3 = JSON.stringify(server.rows.latest);
  const p3 = await P.api.mhCloudBackupNow();
  check('ミハリの案: 版が合っても中身の印が違えば上から書かない', !p3.ok && p3.reason === 'conflict' && JSON.stringify(server.rows.latest) === before3);
  // 戻したあとは、戻した印と合うので続けて預けられる
  const pr = await Q.api.mhCloudRestore('latest', 'not_chosen');
  Q.store.set('mh_gold', '1000');
  const q2 = await Q.api.mhCloudBackupNow();
  check('写した先でもクラウドで戻したあとは続けて預けられる', pr.ok && q2.ok && !JSON.parse(Q.store.get('mh_cloud_backup_v1')).conflictRev);
  // ---- ミハリの再確認(残り1点): 端末の保存領域を丸ごと移した(mhcloud_device_v1 も同じ) ----
  await A.api.mhCloudForget();
  const R = makeDevice({ mh_gold: '10', mh_masu_mons: '[]' });
  await R.api.mhCloudBackupNow();
  const S = makeDevice(Object.fromEntries([...R.store]));
  check('丸ごと移すと端末の id も同じ(この場面を作れている)', S.store.get('mhcloud_device_v1') === R.store.get('mhcloud_device_v1'));
  R.store.set('mh_gold', '20');
  const r2 = await R.api.mhCloudBackupNow();
  const cloudR = JSON.stringify(server.rows.latest);
  S.store.set('mh_gold', '30');
  const s1 = await S.api.mhCloudBackupNow();
  check('丸ごと移した端末が預けても、もう一方の端末のクラウドを上書きしない', r2.ok && !s1.ok && s1.reason === 'conflict' && JSON.stringify(server.rows.latest) === cloudR);
  await ownRevision(check);
  await questSlots();
  // ---- 端末のデータを読めないまま始めた時(cloudHoldAuto): クラウドの元のデータを上書きしない ----
  for (const signedOut of [false, true]) {
    server.rows = {}; server.objects.clear();
    const H = makeDevice({ mh_gold: '500', mh_masu_mons: '[{"id":"m"}]' });
    await H.api.mhCloudBackupNow();
    const cloud = JSON.stringify(server.rows.latest), auth = H.store.get('mhcloud_auth_v1');
    if (signedOut) H.store.delete('mhcloud_auth_v1');
    H.api.cloudHoldAuto();
    H.store.set('mhcloud_auth_v1', auth); H.store.set('mh_gold', '4'); H.store.set('mh_masu_mons', '[]');
    const st = JSON.parse(H.store.get('mh_cloud_backup_v1')); H.store.set('mh_cloud_backup_v1', JSON.stringify({ ...st, lastAt: 0 }));
    const auto = await H.api.mhCloudAutoBackup('t'), now = await H.api.mhCloudBackupNow();
    const n = signedOut ? '2' : '1';
    check(`読めないまま始めた時(${n}): 自動でも「いま保存する」でも、クラウドを上書きせず、選んでもらう`, !auto.ok && !now.ok && now.reason === 'conflict' && JSON.stringify(server.rows.latest) === cloud && !!H.api.cloudReadState().conflictRev);
    const keep = await H.api.mhCloudKeepLocal();
    const kept = server.rows.not_chosen && (await H.api.cloudDecode(server.objects.get(server.rows.not_chosen.object_path))).data.mh_gold;
    check(`読めないまま始めた時(${n}): 「この端末」を選んでも、元のデータは控えに残る`, keep.ok && kept === '500');
  }
  { // 1度も預けていない端末は、つなぐ前のまま
    const N = makeDevice({ mh_gold: '1' }); N.store.delete('mhcloud_auth_v1'); N.api.cloudHoldAuto();
    check('連携も預けた記録も無い端末では、何もしない', !N.store.has('mh_cloud_backup_v1'));
  }
  check('形の壊れた状態でも自動は入のまま読む', (() => { D.store.set('mh_cloud_backup_v1', '{"auto":"x"}'); return true; })() && D.api.cloudReadState().auto === true);
};

run().then(() => {
  if (ng) { console.log(`NG: クラウドに預ける(段2・段3)に ${ng} 件の問題`); process.exit(1); }
  console.log('OK: クラウドに預ける(段2・段3)— 自動は区切りごと・90秒あける・食い違いで上書きしない・控えてから戻す・二度戻さない・mh_cloud_* は写さない');
}).catch((e) => { console.log('NG: 検査が落ちた', e && e.stack); process.exit(1); });
