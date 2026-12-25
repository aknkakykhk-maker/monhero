#!/usr/bin/env node
// フレンドに「声をかける」(34-friends-api.jsx の friendsVoice…・useFriendVoices)の検査。本物のサーバーへはつながない(偽サーバー)。
//   node tools/friends/friend-voice-check.js
// 見ること: ①言葉と回数(1人に1日3回・同じ言葉は1日1回・全部で30回・日が変わると戻る) ②ありがとうは声1つに1回で、3回に数えない ③見たら印が消え、次の声でまた付く
//   ④解除・ブロック・受け取らない ⑤関数が無い・返事が無い・つながらない時も、ほかのフレンドの通信は今までどおり ⑥おかしな中身を捨てる ⑦公開の印が切なら何もしない ⑧つなぐ所
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const { createFakeFriendsServer } = require('./fake-friends-server');
const part = (n) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', n), 'utf8'), source = part('34-friends-api.jsx');
let failed = 0;
const check = (name, ok, detail) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`); if (!ok) failed++; };
const SEEN = 'mh_friend_voice_seen_v1', H = 3600000, DAY = 24 * H;
let now = Date.parse('2026-12-26T03:00:00Z'); // 日本時間の昼
const world = (opt = {}) => createFakeFriendsServer({ rpc: true, voice: true, now: () => now, ...opt });
// 1台の端末。hook は、状態を覚えて呼び直すだけの小さな仕組みで動かす
const device = (server, id, disk = {}, opt = {}) => {
  disk.mh_breeder_id_v1 = JSON.stringify(id);
  const errors = [], asked = [], cells = []; let at = 0, api = null;
  class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const cell = (make) => { const i = at++; if (!(i in cells)) cells[i] = make(); return cells[i]; };
  const React = { useState: (v) => { const c = cell(() => ({ v })); return [c.v, (n) => { c.v = typeof n === 'function' ? n(c.v) : n; }]; }, useRef: (v) => cell(() => ({ current: v })), useCallback: (f) => cell(() => f), useEffect: () => {} };
  const box = { React, console: { ...console, error: (...a) => errors.push(a.join(' ')) }, URL, AbortController, setTimeout, clearTimeout, Date: FakeDate, Math, JSON, Object, Array, Number, String, Set, Promise, Uint8Array, crypto: globalThis.crypto,
    fetch: async (url, o) => { const name = (url.match(/rpc\/(\w+)/) || [])[1]; if (name) asked.push(name); if (opt.net && !opt.net(url)) throw new TypeError('Failed to fetch'); const r = await server.fetch(url, o); if (opt.after) await opt.after(url); return r; },
    storeGet: async (k, d) => { try { return k in disk ? JSON.parse(disk[k]) : d; } catch { return d; } }, storeSet: async (k, v) => { disk[k] = JSON.stringify(v); return true; },
    ensureBreederId: async () => JSON.parse(disk.mh_breeder_id_v1), SUPABASE_URL: 'https://example.supabase.co', SB_HEADERS: {}, _isMissingTableError: () => false, normalizeProfileFrameId: () => 'none', sbFetchRhythmTotalRankings: async () => [], rhythmTotalRankingEntryFromRow: (r) => r,
    ALL_PLAYER_MONSTERS: {}, RHYTHM_SONGS: [], RHYTHM_DIFFICULTIES: [], FRIEND_VOICE_RELEASE: opt.off !== true };
  vm.createContext(box);
  vm.runInContext(`${source}\n;globalThis.__api = { sbSendFriendRequest, sbRespondFriendRequest, sbRemoveFriend, sbBlockFriendUser, sbUpsertFriendProfile, sbFetchFriendSummaries, friendsKeyStart, useFriendVoices, friendsVoiceView, friendsNormalizeVoices, friendsNormalizeVoiceSeen, friendsVoiceDay };`, box);
  api = box.__api;
  const got = { ...api, id, disk, errors, asked, get voice() { at = 0; return api.useFriendVoices(true); }, view: (other) => api.friendsVoiceView(got.voice.data, other, now), refresh: () => got.voice.refresh(), send: (other, kind, re) => got.voice.send(other, kind, re), heard: () => got.voice.unheard.join() };
  return got;
};
const befriend = async (a, b) => { await a.friendsKeyStart(a.id); await b.friendsKeyStart(b.id); await a.sbSendFriendRequest(a.id, b.id); await b.sbRespondFriendRequest(b.id, a.id, 'accept'); };
(async () => {
  { // ① ② ③
    const s = world(), a = device(s, 'userA'), b = device(s, 'userB'); await befriend(a, b); await a.refresh(); await b.refresh();
    check('はじめは、あと3回・届いた声なし', a.view('userB').left === 3 && a.view('userB').got === null && b.voice.count === 0, a.view('userB'));
    check('フレンドでない人の欄は無い', a.view('userZ') === null);
    check('送れる', (await a.send('userB', 'cheer')) === 'sent' && a.view('userB').left === 2 && a.view('userB').sent.join() === 'cheer', a.view('userB'));
    now += 1000; check('同じ言葉は1日1回', (await a.send('userB', 'cheer')) === 'dup' && a.view('userB').left === 2);
    await b.refresh(); check('相手に届き、赤い数に1つ足される', b.view('userA').got.kind === 'cheer' && b.voice.count === 1 && b.heard() === 'userA', b.view('userA'));
    b.voice.see('userA'); check('見たら印が消える', b.voice.count === 0 && JSON.parse(b.disk[SEEN]).seen.userA > 0, b.disk[SEEN]);
    await b.refresh(); check('読み直しても、見た声の印は戻らない', b.voice.count === 0 && b.view('userA').got.kind === 'cheer');
    const again = device(s, 'userB', { ...b.disk }); await again.refresh(); check('開き直しても、見た声の印は戻らない', again.voice.count === 0 && !!again.view('userA').got);
    now += 1000; await a.send('userB', 'like'); await b.refresh(); check('次の声が届くと、また印が付く(出すのは最後の1つ)', b.voice.count === 1 && b.view('userA').got.kind === 'like');
    for (const k of ['like', 'cheer', 'grats']) { now += 1000; await b.send('userA', k); }
    check('3回で止まる', b.view('userA').left === 0 && (await b.send('userA', 'play')) === 'limit');
    now += 1000; check('3回使った後も、ありがとうは返せる', (await b.send('userA', 'thanks', b.view('userA').got.id)) === 'sent' && b.view('userA').got.thanked === true && b.view('userA').left === 0, b.view('userA'));
    check('ありがとうは、声1つに1回', (await b.send('userA', 'thanks', b.view('userA').got.id)) === 'dup');
    await a.refresh(); const order = []; for (let i = 0; i < 3; i++) { order.push(a.view('userB').got.kind); now += 1000; await a.send('userB', 'thanks', a.view('userB').got.id); await a.refresh(); }
    check('お礼をまだ言っていない声が、新しい方から1つずつ出る', order.join() === 'grats,cheer,like', order);
    check('お礼を言い終えると、「ありがとう」が届いているのが分かる', a.view('userB').got.kind === 'thanks' && a.voice.count === 1, a.view('userB'));
    now = Date.parse('2026-12-26T15:00:01Z'); check('日本時間の0時に、読み直さなくても回数が戻る', b.view('userA').left === 3 && b.view('userA').sent.length === 0);
    check('次の日は、同じ言葉をまた送れる', (await b.send('userA', 'like')) === 'sent' && b.view('userA').left === 2, b.view('userA'));
    now += 7 * DAY + 1000; check('7日たった声は、読み直さなくても消える', a.view('userB').got === null && a.voice.count === 0 && b.voice.count === 0);
  }
  { // お礼をまだ言っていない声が先に出る
    const s = world(), a = device(s, 'userA'), b = device(s, 'userB'); await befriend(a, b); await a.refresh(); await b.refresh();
    await a.send('userB', 'cheer'); now += 1000; await b.send('userA', 'like'); await a.refresh(); now += 1000; await a.send('userB', 'thanks', a.view('userB').got.id); await b.refresh();
    check('お礼を言う前に「ありがとう」が届いても、前の声が隠れない', b.view('userA').got.kind === 'cheer' && !b.view('userA').got.thanked, b.view('userA')); b.voice.see('userA');
    now += 1000; await b.send('userA', 'thanks', b.view('userA').got.id); await b.refresh(); check('お礼を言うと、「ありがとう」が新しい声として出る', b.view('userA').got.kind === 'thanks' && b.voice.count === 1, b.view('userA'));
  }
  { // 全部で30回
    const s = world(), a = device(s, 'userA'), ids = Array.from({ length: 11 }, (_, i) => `f${i}`); await a.friendsKeyStart('userA');
    ids.forEach((id) => s.db.friend_links.push({ requester_id: 'userA', target_id: id, status: 'accepted', blocked_by: null, created_at: s.tick(), updated_at: s.tick() }));
    await a.refresh(); let sent = 0; for (const id of ids.slice(0, 10)) for (const k of ['like', 'cheer', 'grats']) if ((await a.send(id, k)) === 'sent') sent++;
    check('全部で1日30回まで', sent === 30 && a.view('f10').left === 0 && a.view('f10').rest === false && (await a.send('f10', 'like')) === 'limit-all', [sent, a.view('f10')]);
  }
  { // ④
    const s = world(), a = device(s, 'userA'), b = device(s, 'userB'); await befriend(a, b); await a.refresh(); await a.send('userB', 'play'); await b.refresh();
    check('受け取らないを選べる', (await b.voice.accept(false)) === true && b.voice.data.on === false && b.voice.count === 0 && b.view('userA').got === null, b.voice.data);
    check('受け取らない人へは送れない', (await a.send('userB', 'like')) === 'off'); await a.refresh(); check('その人の「声をかける」は出さない(off)', a.view('userB').off === true);
    await b.voice.accept(true); await a.refresh(); check('入に戻すと、また送れる', a.view('userB').off === false && b.voice.count === 1);
    b.sbRemoveFriend && await b.sbRemoveFriend('userB', 'userA'); b.voice.drop('userA'); check('解除したら、すぐ数からも消える', b.voice.count === 0 && b.view('userA') === null);
    check('解除した人からは送れない', (await a.send('userB', 'like')) === 'gone'); await new Promise((r) => setTimeout(r, 20)); check('解除された側の欄も消える', a.view('userB') === null, a.view('userB'));
    const c = device(s, 'userC'); await befriend(a, c); await a.refresh(); await a.send('userC', 'like'); await c.refresh(); check('届いた', c.voice.count === 1); await a.sbBlockFriendUser('userA', 'userC'); await c.refresh(); check('ブロックした相手の分は、次に読むと数にも残らない', c.voice.count === 0 && c.view('userA') === null);
  }
  { // ⑤
    const s = world({ voice: false }), a = device(s, 'userA'), b = device(s, 'userB'); await befriend(a, b); await a.sbUpsertFriendProfile('userA', { place: 'home', records: { v: 1 } });
    await b.refresh(); check('関数が無い時は、何も出さない', b.voice.data === null && b.voice.count === 0 && b.errors.length === 0, b.errors);
    await b.refresh(); await b.send('userA', 'like'); check('無いと分かったら、もう呼ばない', b.asked.filter((n) => /voice/.test(n)).length === 1, b.asked);
    b.asked.length = 0; const seen = await b.sbFetchFriendSummaries(['userA']); check('関数が無くても、ほかの通信は今までの関数のまま', seen.userA.place === 'home' && b.asked.includes('friend_details_list'), b.asked);
    let up = true; const s2 = world(), c = device(s2, 'userA', {}, { net: () => up }), d = device(s2, 'userB'); await befriend(c, d); await d.refresh(); await d.send('userA', 'like'); await c.refresh();
    up = false; await c.refresh(); check('つながらない時は、前に読んだ分のまま', c.voice.count === 1); check('つながらない時は、送れなかったと分かる', (await c.send('userB', 'like')) === 'error' && c.view('userB').left === 3);
    check('切り替えも、できなかったと分かる', (await c.voice.accept(false)) === false && c.voice.data.on === true); up = true; check('つながれば送れる', (await c.send('userB', 'like')) === 'sent');
    const s3 = world({ fail: 'friend_voice_list' }), e = device(s3, 'userA'), g = device(s3, 'userB'); await befriend(e, g); await e.refresh(); check('サーバーが失敗を返しても、何も出さないだけ', e.voice.data === null && e.voice.count === 0);
    // 返事だけ届かない → もう1度押すと「済」になる
    let cut = false; const s4 = world(), h = device(s4, 'userA', {}, { after: async (u) => { if (cut && /voice_send/.test(u)) throw new TypeError('Failed to fetch'); } }), i = device(s4, 'userB'); await befriend(h, i); await h.refresh();
    cut = true; const first = await h.send('userB', 'like'); cut = false; check('返事だけ届かない時も、二重に送らない', first === 'error' && (await h.send('userB', 'like')) === 'dup' && s4.voices.length === 1 && h.view('userB').sent.join() === 'like');
    // 送る前から読んでいた古い中身が、後から着いても戻らない
    let go; const gate = new Promise((r) => { go = r; }); let hold = false; const j = device(s4, 'userB', { ...i.disk }, { after: async (u) => { if (hold && /voice_list/.test(u)) await gate; } }); await j.refresh(); hold = true; const slow = j.refresh(); await new Promise((r) => setTimeout(r, 20)); await j.send('userA', 'grats'); go(); await slow;
    check('古い中身で上書きしない', j.view('userA').sent.join() === 'grats', j.view('userA'));
  }
  { // ⑥
    const a = device(world(), 'userA'), n = (x) => a.friendsNormalizeVoices(x, now), id = '00000000-0000-4000-8000-000000000001';
    check('中身がおかしい時は、読めなかったのと同じ', [null, [], 'x', {}, { f: [] }].every((x) => n(x) === null));
    const odd = n({ on: true, day: 5, rest: 'x', f: { u1: { sent: ['like', 'like', '<b>', 'thanks'], got: { id, k: '<b>', at: now } }, u2: { sent: 'like', got: { id, k: 'constructor', at: now } }, u3: { got: { id: '<b>', k: 'like', at: now } }, u4: { got: { id, k: 'like', at: 'x' } }, u5: null, '<b>': { got: { id, k: 'like', at: now } } } });
    check('知らない言葉・おかしな番号と時刻は捨てる', odd.f.u1.sent.join() === 'like' && ['u1', 'u2', 'u3', 'u4'].every((u) => odd.f[u].got === null) && !odd.f.u5 && !odd.f['<b>'] && odd.rest === 0, odd);
    check('ほかの番号の「見た」は使わない・壊れていても動く', [null, 5, { v: 1, id: 'userZ', seen: { u1: now } }, { v: 1, id: 'userA', seen: [] }].every((x) => Object.keys(a.friendsNormalizeVoiceSeen(x, 'userA', now).seen).length === 0));
  }
  { // ⑦ ⑧
    const s = world(), a = device(s, 'userA', {}, { off: true }), b = device(s, 'userB'); await befriend(a, b); await b.refresh(); await b.send('userA', 'like'); await a.refresh(); await a.send('userB', 'like');
    check('公開の印が切なら、読まない・送らない・数えない・覚えない', a.voice.count === 0 && a.voice.data === null && !a.asked.some((n) => /voice/.test(n)) && !(SEEN in a.disk), a.asked);
    const app = part('60-app.jsx'), ui = part('75-screen-friends.jsx');
    check('ホームは申請と声の合計、プロフィールは別々に渡す', (app.match(/friendRequestCount=\{friendRequestInfo\.count\+friendVoice\.count\}/g) || []).length === 1 && (app.match(/friendVoiceCount=\{friendVoice\.count\}/g) || []).length === 1 && /<FriendsScreen[\s\S]{0,900}voice=\{friendVoice\}/.test(app));
    check('字を書ける欄が無い(決まった言葉だけ)', !/<(input type="text"|textarea)/.test(ui.slice(ui.indexOf('function FriendVoicePanel'), ui.indexOf('function FriendVoiceAcceptSetting'))));
    check('撮影の道具からは本番へ書けない', /SB_WRITE_RPCS = [\s\S]{0,1700}'friend_voice_send', 'friend_voice_accept'/.test(part('26-supabase.jsx')));
  }
  console.log(failed ? `\nNG ${failed} 件` : 'すべて OK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
