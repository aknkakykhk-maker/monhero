#!/usr/bin/env node
// クラウドに預ける 段1(26-cloud-auth.jsx)のログインの土台を見張る(2026-12-11 開発部クラフト・r1211-014)
// - 鍵・合言葉のキーが mh_ で始まらない(引き継ぎコードは mh_* を全部写すので、鍵が混ざらないこと)
// - 公開の印が false のまま
// - ログインから戻ってきたとき: 合言葉があるときだけ ?code= を受け取り、URL から印を外し、二度受け取らない
// - 合言葉が無い ?code= には触れない / 既存の mh_* を読み書き・消ししない
// - 形の壊れた鍵は「つないでいない」と読む
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const file = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '26-cloud-auth.jsx');
const src = fs.readFileSync(file, 'utf8');
let ng = 0;
const check = (name, ok) => { if (!ok) ng++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}`); };

check('公開の印 CLOUD_BACKUP_PUBLIC_RELEASE は false', /const CLOUD_BACKUP_PUBLIC_RELEASE = false;/.test(src));
const keys = [...src.matchAll(/const CLOUD_[A-Z_]*KEY = '([^']+)'/g)].map(m => m[1]);
check(`鍵のキー(${keys.join(', ')})は mh_ で始まらない`, keys.length >= 2 && keys.every(k => !k.startsWith('mh_')));
check('部品の中で mh_ のキーを書いていない', !/['"`]mh_/.test(src));
check('JSX を含まない(ランキングの検査が JS として動かす範囲)', !/<[A-Za-z][^>]*>/.test(src.replace(/\/\/.*$/gm, '')));

const run = async () => {
  const store = new Map([['mh_gold', '123'], ['mh_masu_mons', '[{"id":1}]']]);
  const before = JSON.stringify([...store]);
  const calls = [];
  let href = 'https://example.test/monhero/monster-hero/?code=abc123&keep=1';
  const tokenBody = { access_token: 'AT', refresh_token: 'RT', expires_in: 3600,
    user: { id: '11111111-2222-3333-4444-555555555555', email: 'x@example.test', identities: [{ provider: 'google' }] } };
  const ctx = {
    console, URL, URLSearchParams, TextEncoder, Promise, setTimeout, clearTimeout, AbortController, btoa: s => Buffer.from(s, 'binary').toString('base64'),
    SUPABASE_URL: 'https://sb.test', SUPABASE_KEY: 'sb_publishable_test',
    navigator: { userAgent: 'Mozilla/5.0 Safari' },
    fetch: async (url, init) => { calls.push({ url, init }); return { ok: true, status: 200, json: async () => tokenBody }; },
  };
  ctx.window = {
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    get location() { const u = new URL(href); return { href, origin: u.origin, pathname: u.pathname, search: u.search, assign: (x) => { ctx.assigned = x; } }; },
    history: { state: null, replaceState: (_s, _t, url) => { href = new URL(url, href).href; } },
    crypto: { getRandomValues: a => crypto.randomFillSync(a), subtle: crypto.webcrypto.subtle },
  };
  vm.createContext(ctx);
  // 起動時の受け取りは、合言葉が無いので何もしないはず
  vm.runInContext(src + '\nthis.api={mhCloudSignIn,mhCloudHandleRedirect,mhCloudGetSession,mhCloudSignOut,normalizeCloudSession,cloudReadSession,boot:mhCloudAuthBoot};', ctx);
  const api = ctx.api;
  check('合言葉が無い ?code= には触れない', (await api.boot) === null && href.includes('code=abc123') && calls.length === 0);

  // つなぐ → 合言葉を置いて Supabase の入口へ
  href = 'https://example.test/monhero/monster-hero/';
  const r = await api.mhCloudSignIn('google');
  const pk = JSON.parse(store.get('mhcloud_pkce_v1') || 'null');
  const q = ctx.assigned ? new URL(ctx.assigned).searchParams : new URLSearchParams();
  check('つなぐ: Supabase の入口へ PKCE(s256)と戻る先をつけて移る',
    r.ok && pk && q.get('provider') === 'google' && q.get('code_challenge_method') === 's256' && q.get('redirect_to') === 'https://example.test/monhero/monster-hero/');
  const expect = Buffer.from(crypto.createHash('sha256').update(pk.verifier).digest()).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  check('合言葉の印(code_challenge)が合言葉の SHA-256', q.get('code_challenge') === expect);
  href = 'https://example.test/monhero/monster-hero/index.html?x=1#y';
  await api.mhCloudSignIn('google');
  check('戻る先はファイル名・問い合わせ・# を外したフォルダ', new URL(ctx.assigned).searchParams.get('redirect_to') === 'https://example.test/monhero/monster-hero/');
  check('本番の戻る先は決まった入口', /const CLOUD_AUTH_ENTRY_URL = 'https:\/\/aknkakykhk-maker\.github\.io\/monhero\/monster-hero\/';/.test(src)
    && /if \(CLOUD_AUTH_ENTRY_URL\.startsWith\(origin \+ '\/'\)\) return CLOUD_AUTH_ENTRY_URL;/.test(src));
  href = 'https://example.test/monhero/monster-hero/';
  check('X の入口の名前は x', (await api.mhCloudSignIn('x')).ok && new URL(ctx.assigned).searchParams.get('provider') === 'x');
  check('知らない入口は断る', (await api.mhCloudSignIn('facebook')).ok === false);

  // 戻ってきた
  href = 'https://example.test/monhero/monster-hero/?code=xyz&keep=1#h';
  const got = await api.mhCloudHandleRedirect();
  const tokenCall = calls.find(c => c.url.includes('/auth/v1/token?grant_type=pkce'));
  const sess = api.cloudReadSession();
  check('戻ってきた: code と合言葉を鍵に替える', got && got.ok && tokenCall && JSON.parse(tokenCall.init.body).auth_code === 'xyz' && sess && sess.access_token === 'AT');
  check('戻ってきた: URL から code を外し、ほかの印と # は残す', !href.includes('code=') && href.includes('keep=1') && href.endsWith('#h'));
  check('合言葉は使ったら消す(二度受け取らない)', !store.has('mhcloud_pkce_v1') && (await api.mhCloudHandleRedirect()) === null);
  check('鍵にメールアドレスを持たない', !String(store.get('mhcloud_auth_v1')).includes('@'));
  check('鍵の入口が控えられる(google)', sess && sess.providers.includes('google'));

  // 形の壊れた鍵
  store.set('mhcloud_auth_v1', '{"access_token":1}');
  check('形の壊れた鍵は「つないでいない」', api.cloudReadSession() === null && (await api.mhCloudGetSession()) === null);
  store.set('mhcloud_auth_v1', 'not json');
  check('JSON でない鍵も「つないでいない」', api.cloudReadSession() === null);

  // 外す
  store.set('mhcloud_auth_v1', JSON.stringify({ v: 1, access_token: 'A', refresh_token: 'R', expires_at: 9e9, user_id: '11111111-2222-3333-4444-555555555555', providers: [] }));
  await api.mhCloudSignOut();
  check('つなぎを外すと鍵を消す', !store.has('mhcloud_auth_v1'));

  const after = JSON.stringify([...store].filter(([k]) => k.startsWith('mh_')));
  check('既存の mh_* は1つも変わっていない', after === before);
};

run().then(() => {
  if (ng) { console.log(`NG: クラウドのログインの土台に ${ng} 件の問題`); process.exit(1); }
  console.log('OK: クラウドのログインの土台(鍵は mh_ の外・受け取りは1回・既存の mh_* に触れない)');
}).catch((e) => { console.log('NG: 検査が落ちた', e && e.stack); process.exit(1); });
