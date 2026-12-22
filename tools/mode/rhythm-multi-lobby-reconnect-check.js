#!/usr/bin/env node
// モンヒロビートのマルチ: 受付を聞く所(待っている人の数・部屋の一覧)が、1度切れてもつなぎ直すことを確かめる(2026-12-22 総点検147番)。
//
//   node tools/mode/rhythm-multi-lobby-reconnect-check.js
//
// 本物の部品(77-screen-rhythm-multi.jsx の rhythmMultiKeepSocket・watchRooms・watchLobby)を、にせの通信路とにせの時計で動かす
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/77-screen-rhythm-multi.jsx'), 'utf8');
let ng = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) ng += 1; };
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`見つからない: ${a}`); return src.slice(i, j); };
const keep = cut('const RHYTHM_MULTI_RECONNECT_MS', 'const rhythmMultiOpenSocket = ('), rooms = cut('    watchRooms(kind, onList) {', '    // フリーマッチの受付を聞いて'), lobby = cut('    watchLobby(kind, onCount) {', '    // 部屋主の「メンバー確定」');
let now = 1000, id = 0; const timers = new Map(), socks = [];
const set = (fn, ms, every) => { id += 1; timers.set(id, { at: now + ms, fn, every: every ? ms : 0 }); return id; };
const go = (ms) => { const end = now + ms; for (;;) { const n = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0]; if (!n) break; now = n[1].at; if (n[1].every) n[1].at += n[1].every; else timers.delete(n[0]); n[1].fn(); } now = end; };
const ctx = { console, Object, Math, String, setTimeout: (f, m) => set(f, m, false), setInterval: (f, m) => set(f, m, true), clearTimeout: (i) => timers.delete(i), clearInterval: (i) => timers.delete(i), Date: { now: () => now },
  RHYTHM_MULTI_LOBBY_TOPIC: 'l:', rhythmMultiTopicTag: () => '', rhythmMultiCleanRoomNotice: (r) => r, rhythmMultiRoomList: (r) => Object.values(r).filter((x) => now - x.seen <= 8000),
  rhythmMultiOpenSocket: (o) => { const s = { ...o, closed: false, send() {}, close() { s.closed = true; } }; socks.push(s); return s; } };
vm.createContext(ctx); vm.runInContext(`${keep}\nthis.K=rhythmMultiKeepSocket;this.api={\n${rooms}\n${lobby}\n};`, ctx);
const last = () => socks[socks.length - 1], notice = () => last().onMessage({ code: 'ABCD', n: 2 });
{ let list = 'x', people = 'x'; const stopA = ctx.api.watchRooms('free', (l) => { list = l; }); const a = last();
  ok('つながる前は「まだ分からない」(null)。「部屋はありません」と出さない', list === null); a.onOpen(); go(1000); ok('つながった直後の0件も、まだ分からない', list === null);
  go(2500); ok('2.5秒聞いても知らせが無ければ、0件と分かる', Array.isArray(list) && list.length === 0); notice(); go(1000); ok('知らせが届くと1部屋', list.length === 1);
  a.onClose(); go(2000); ok('切れてもすぐには消さない', list && list.length === 1); go(600); ok('2.5秒後につなぎ直す', last() !== a && a.closed && socks.length === 2, `通信路 ${socks.length}本目`);
  go(9000); ok('つながらないあいだは「まだ分からない」に戻る(いないと決めない)', list === null); last().onOpen(); notice(); go(1000); ok('つながり直すと、また1部屋', list && list.length === 1);
  const n = socks.length; last().onClose(); last().onClose(); go(2600); ok('続けて切れた知らせが来ても、つなぎ直すのは1本', socks.length === n + 1); stopA(); const m = socks.length; last().onClose(); go(9000); ok('窓を閉じたら、つなぎ直さない・時計も残らない', socks.length === m && timers.size === 0, `時計 ${timers.size}`);
  const stopB = ctx.api.watchLobby('free', (p) => { people = p; }); go(1000); ok('人数も、つながる前は「数えています」(null)', people === null); last().onOpen(); go(3500); ok('誰もいなければ0人', people === 0); last().onClose(); go(2600); last().onOpen(); notice(); go(1000); ok('切れてつながり直すと、待っている人を数える', people === 2, String(people)); stopB(); }
ok('部屋主の知らせ・観戦の知らせ・観戦の一覧も、つなぎ直す通信路を使う', (src.match(/rhythmMultiKeepSocket\(\{/g) || []).length === 5, `${(src.match(/rhythmMultiKeepSocket\(\{/g) || []).length}か所`);
console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
