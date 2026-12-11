#!/usr/bin/env node
// クラウドに預ける 段2(26-cloud-save.jsx)を、偽の Supabase と2台の端末で動かして見張る(2026-12-11 開発部クラフト)
// - 預ける中身は mh_* だけ(mh_cloud_* と mh_ でないキーは入らない)。縮めて戻すと同じ
// - 初回は rev1。別の端末が初回のつもりで預けると「食い違い」で、クラウドは変わらない
// - 戻す: 先に端末の今を控えの枠へ預け、既存の口(mhApplyBackupRestore)で戻す。mh_cloud_* は戻さない。二度目は「もう戻してある」
// - 控えを預けられないとき・中身が壊れているときは、端末を1つも変えない
// - 食い違いで「この端末」: クラウドの最新は「選ばなかった方」へ移り、端末の今が最新になる
// - 消す: 3つの枠と中身が消える。端末は変わらない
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
const fakeFetch = async (url, init = {}) => {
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
const makeDevice = (initial) => {
  const store = new Map(Object.entries(initial));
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
  vm.runInContext(authSrc + '\n' + saveSrc + '\nthis.api={mhCloudAutoBackup,mhCloudSetAuto,mhCloudBackupNow,mhCloudRestore,mhCloudKeepLocal,mhCloudForget,mhCloudReadSlots,cloudReadState,cloudEncode,cloudDecode,cloudCollectLocal};', ctx);
  ls.setItem('mhcloud_auth_v1', JSON.stringify({ v: 1, access_token: 'AT', refresh_token: 'RT', expires_at: 9e9, user_id: UID, providers: ['google'] }));
  return { api: ctx.api, store, applied, pendingTimers };
};
const mhOnly = (store) => JSON.stringify([...store].filter(([k]) => k.startsWith('mh_') && !k.startsWith('mh_cloud_')).sort());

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
  check('形の壊れた状態でも自動は入のまま読む', (() => { D.store.set('mh_cloud_backup_v1', '{"auto":"x"}'); return true; })() && D.api.cloudReadState().auto === true);
};

run().then(() => {
  if (ng) { console.log(`NG: クラウドに預ける(段2・段3)に ${ng} 件の問題`); process.exit(1); }
  console.log('OK: クラウドに預ける(段2・段3)— 自動は区切りごと・90秒あける・食い違いで上書きしない・控えてから戻す・二度戻さない・mh_cloud_* は写さない');
}).catch((e) => { console.log('NG: 検査が落ちた', e && e.stack); process.exit(1); });
