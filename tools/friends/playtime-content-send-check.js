#!/usr/bin/env node
// 遊びごとのプレイ時間の送り方と「フレンドに見せる」の切り替え(34-friends-api.jsx)を確かめる。通信は偽物。
//   node tools/friends/playtime-content-send-check.js
// ① 切り替えはサーバーに届いたのに返事だけ失われた時、読み直して本当の状態を返す。読み直せない時は null(切と言い切らない)
// ② 送るのに失敗した時も、次の送りまで110秒空ける。間が空いたら、届かなかった中身をまた送る
// どちらも、直す前の形へわざと戻した時に落ちることまで見る(検査が効いている証拠)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..'), part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const base = part('17-release-changelog-login-missions.jsx'), own = part('17-playtime-content.jsx'), api = part('34-friends-api.jsx');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail && !ok ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const at = api.indexOf('// ---- 遊びごとのプレイ時間(2027-01-02'), code = api.slice(at);
check('通信の所を切り出せる', at > 0);
// net(name) … 'ok' / 'lost'(届いて返事だけ失われる) / 'down'(届かない)
const world = (source, net) => {
  const server = { on: true, rows: {} }, calls = [];
  const box = { Date, friendsSafeId: (x) => String(x || ''), friendsRpcMissing: () => false, friendsWithKey: async (id, call) => ({ used: true, value: await call('k') }),
    friendsRpc: async (name, body) => {
      calls.push(name); const how = net(name, calls.length); if (how === 'down') throw new Error('offline');
      let value = null; if (name === 'friend_play_show') value = server.on = body.p_on; if (name === 'friend_play_put') server.rows = body.p_rows; if (name === 'friend_play_list') value = { on: server.on, mine: {}, f: {} };
      if (how === 'lost') throw new Error('reply lost'); return value;
    } };
  vm.createContext(box);
  vm.runInContext(`${base.slice(base.indexOf('const PLAYTIME_KEY = '), base.indexOf('const missionWeeklyPeriod'))}\n${own.replace(/const PLAYTIME_CONTENT_RELEASE = \w+/, 'const PLAYTIME_CONTENT_RELEASE = true')}\n${source}\nglobalThis.p = { friendsSyncPlay, friendsSetPlayShow, friendsFetchPlay };`, box);
  return { p: box.p, server, calls };
};
const ROWS = { aaaaaaaaaaaaaaaa: { s: '2027-01-03', c: { battle: 60000 } } };
const showTest = async (source) => {
  const ok = world(source, () => 'ok'), lost = world(source, (n) => (n === 'friend_play_show' ? 'lost' : 'ok')), down = world(source, () => 'down'), miss = world(source, (n) => (n === 'friend_play_show' ? 'down' : 'ok'));
  lost.server.on = false; miss.server.on = false;
  return (await ok.p.friendsSetPlayShow('me', false)) === false && ok.calls.length === 1 // ふつうの時は読み直さない
    && (await lost.p.friendsSetPlayShow('me', true)) === true && lost.server.on === true // 届いていた → 入
    && (await miss.p.friendsSetPlayShow('me', true)) === false // 届いていない → 切のまま
    && (await down.p.friendsSetPlayShow('me', true)) === null; // 分からない
};
const sendTest = async (source) => {
  let net = 'down'; const w = world(source, () => net), t = 1e12;
  for (const ms of [0, 1000, 2000, 109000]) await w.p.friendsSyncPlay('me', ROWS, t + ms);
  const quiet = w.calls.length === 1; net = 'ok';
  await w.p.friendsSyncPlay('me', ROWS, t + 111000); const again = w.calls.length === 2 && w.server.rows.aaaaaaaaaaaaaaaa.c.battle === 60; // 届かなかった中身をまた送る
  await w.p.friendsSyncPlay('me', ROWS, t + 300000); // 届いた後、同じ中身は送らない
  return quiet && again && w.calls.length === 2;
};
// わざと壊す: 1か所だけ前の形へ戻す
const broken = (from, to) => { if (code.split(from).length !== 2) { check('わざと壊す所が見つかる', false, from); return code; } return code.replace(from, to); };
(async () => {
  check('① 返事だけ失われた時は読み直して本当の状態・読み直せない時は null', await showTest(code));
  check('① 読み直しを外すと、この検査が落ちる', !(await showTest(broken("  const play = await friendsFetchPlay(id);\n  return play ? play.on : null;", '  return !on;'))));
  check('② 失敗しても110秒空け、その後に届かなかった中身を送る', await sendTest(code));
  check('② 失敗した時に時刻を控えないと、この検査が落ちる', !(await sendTest(broken('  _friendPlaySent = { ..._friendPlaySent, at: now };', '  const before = 0;').replace('if (used) _friendPlaySent = { ..._friendPlaySent, text };', 'if (used) _friendPlaySent = { text, at: now };'))));
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
