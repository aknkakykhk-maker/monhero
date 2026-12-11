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

const coreSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '10-core.jsx'), 'utf8');
check('公開の印とお知らせの印は true で、ヘルプの一覧より前(10-core.jsx)にある(r1211-024・r1211-029・ミハリの指摘)', /const CLOUD_BACKUP_PUBLIC_RELEASE = true;/.test(coreSrc) && /const CLOUD_BACKUP_NOTICE_RELEASE = true;/.test(coreSrc) && !/const CLOUD_BACKUP_(PUBLIC|NOTICE)_RELEASE/.test(src));
const keys = [...src.matchAll(/const CLOUD_[A-Z_]*KEY = '([^']+)'/g)].map(m => m[1]);
check(`鍵のキー(${keys.join(', ')})は mh_ で始まらない`, keys.length >= 2 && keys.every(k => !k.startsWith('mh_')));
check('部品の中で mh_ のキーを書いていない', !/['"`]mh_/.test(src));
check('JSX を含まない(ランキングの検査が JS として動かす範囲)', !/<[A-Za-z][^>]*>/.test(src.replace(/\/\/.*$/gm, '')));

const run = async () => {
  const store = new Map([['mh_gold', '123'], ['mh_masu_mons', '[{"id":1}]']]);
  const before = JSON.stringify([...store]);
  const calls = [];
  const handoffs = new Map();
  const nav = { standalone: false };
  let href = 'https://example.test/monhero/monster-hero/?code=abc123&keep=1';
  const tokenBody = { access_token: 'AT', refresh_token: 'RT', expires_in: 3600,
    user: { id: '11111111-2222-3333-4444-555555555555', email: 'x@example.test', identities: [{ provider: 'google' }] } };
  const ctx = {
    console, URL, URLSearchParams, TextEncoder, Promise, setTimeout, clearTimeout, AbortController, btoa: s => Buffer.from(s, 'binary').toString('base64'),
    SUPABASE_URL: 'https://sb.test', SUPABASE_KEY: 'sb_publishable_test',
    navigator: { userAgent: 'Mozilla/5.0 Safari' },
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (url.includes('/rpc/cloud_handoff_put')) { const b = JSON.parse(init.body); handoffs.set(b.p_nonce, b.p_code); return { ok: true, status: 200, json: async () => ({ ok: true }) }; }
      if (url.includes('/rpc/cloud_handoff_take')) { const b = JSON.parse(init.body); const c = handoffs.get(b.p_nonce); handoffs.delete(b.p_nonce); return { ok: true, status: 200, json: async () => (c ? { ok: true, code: c } : { ok: false, reason: 'none' }) }; }
      return { ok: true, status: 200, json: async () => tokenBody };
    },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
  };
  ctx.window = {
    navigator: nav, dispatchEvent: () => true,
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    get location() { const u = new URL(href); return { href, origin: u.origin, pathname: u.pathname, search: u.search, assign: (x) => { ctx.assigned = x; } }; },
    history: { state: null, replaceState: (_s, _t, url) => { href = new URL(url, href).href; } },
    crypto: { getRandomValues: a => crypto.randomFillSync(a), subtle: crypto.webcrypto.subtle },
  };
  vm.createContext(ctx);
  // 起動時の受け取りは、合言葉が無いので何もしないはず
  vm.runInContext(src + '\nthis.api={mhCloudTakeHandoff,mhCloudSignIn,mhCloudHandleRedirect,mhCloudGetSession,mhCloudSignOut,normalizeCloudSession,cloudReadSession,boot:mhCloudAuthBoot};', ctx);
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

  // ---- 段4: ホーム画面のアプリ(印 ?mhh= の受け渡し) ----
  store.delete('mhcloud_auth_v1');
  href = 'https://example.test/monhero/monster-hero/';
  await api.mhCloudSignIn('google');
  const plainTo = new URL(ctx.assigned).searchParams.get('redirect_to');
  check('段4: ふつうのブラウザでは戻る先に印を付けない', !plainTo.includes('mhh='));
  nav.standalone = true;
  await api.mhCloudSignIn('google');
  const appTo = new URL(new URL(ctx.assigned).searchParams.get('redirect_to'));
  const nonce = appTo.searchParams.get('mhh');
  const pk4 = JSON.parse(store.get('mhcloud_pkce_v1'));
  check('段4: ホーム画面のアプリでは戻る先に使い捨ての印を付け、合言葉と一緒に控える', /^[A-Za-z0-9_-]{32,64}$/.test(nonce || '') && pk4.nonce === nonce && appTo.origin + appTo.pathname === 'https://example.test/monhero/monster-hero/');
  // Safari 側: 同じ置き場を持たない(合言葉なし)ページに戻った
  const appStore = new Map(store);
  store.delete('mhcloud_pkce_v1');
  href = `https://example.test/monhero/monster-hero/?mhh=${nonce}&code=CODE123`;
  const callsBefore = calls.length;
  const sent = await api.mhCloudHandleRedirect();
  const newCalls = calls.slice(callsBefore).map(c => c.url);
  check('段4: Safari 側は code を受け渡しの置き場へ預け、鍵には替えない', sent && sent.reason === 'handoff_sent' && handoffs.get(nonce) === 'CODE123' && !newCalls.some(u => u.includes('/auth/v1/token')) && !store.has('mhcloud_auth_v1'));
  check('段4: Safari 側の URL から code と印を外す', !href.includes('code=') && !href.includes('mhh='));
  // アプリへ戻った: 印で受け取り、アプリの合言葉で鍵に替える
  store.clear(); appStore.forEach((v, k) => store.set(k, v));
  href = 'https://example.test/monhero/monster-hero/';
  const took = await api.mhCloudTakeHandoff();
  const ex = calls.filter(c => c.url.includes('grant_type=pkce')).pop();
  check('段4: アプリは印で受け取り、アプリの合言葉で鍵に替える', took && took.ok && JSON.parse(ex.init.body).auth_code === 'CODE123' && JSON.parse(ex.init.body).code_verifier === pk4.verifier && !!api.cloudReadSession());
  check('段4: 受け取ったら合言葉も置き場も消える(二度受け取らない)', !store.has('mhcloud_pkce_v1') && !handoffs.has(nonce) && (await api.mhCloudTakeHandoff()) === null);
  // 同じ置き場(アプリの中)に戻ってきたときは、ふつうに受け取る
  store.delete('mhcloud_auth_v1');
  await api.mhCloudSignIn('google');
  const n2 = new URL(new URL(ctx.assigned).searchParams.get('redirect_to')).searchParams.get('mhh');
  href = `https://example.test/monhero/monster-hero/?mhh=${n2}&code=CODE456`;
  const direct = await api.mhCloudHandleRedirect();
  check('段4: アプリの中に戻ってきたら、置き場を通さずそのまま受け取る', direct && direct.ok && !handoffs.has(n2) && !href.includes('mhh='));
  nav.standalone = false;
  store.delete('mhcloud_auth_v1');

  const after = JSON.stringify([...store].filter(([k]) => k.startsWith('mh_')));
  check('既存の mh_* は1つも変わっていない', after === before);
};

run().then(() => {
  if (ng) { console.log(`NG: クラウドのログインの土台に ${ng} 件の問題`); process.exit(1); }
  console.log('OK: クラウドのログインの土台(鍵は mh_ の外・受け取りは1回・既存の mh_* に触れない)');
}).catch((e) => { console.log('NG: 検査が落ちた', e && e.stack); process.exit(1); });
