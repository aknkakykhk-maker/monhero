// フレンド機能の検査で使う、PostgREST のごく一部(絞り込み・POST・PATCH)を真似た偽サーバー。
// 本物のサーバーへはつながない。SQL(docs/sql/friends/FRIENDS_APPLY.sql)の約束を同じ形で守る:
//   ・friend_codes: コードは8文字・重複は409。UPDATE / DELETE は通らない
//   ・friend_links: 1組は1行まで(逆向きの新規行は409)。自分への申請は弾く。blocked と blocked_by は同時
//   ・DELETE は常に403(権限が無い)
const pairKey = (a, b) => [a, b].sort().join('|');

// options.rpc … 端末の印を使う関数(friend_key_claim など)がある環境。無ければ関数は404(PGRST202)
//   options.closed … 表へじかに送れない環境 / options.fail … この名前の関数が500を返す / options.claim … 登録の答え(関数。無ければ、先に来た印だけ 'ok')
//   options.split … くわしい中身(nw)を公開の表に残さない環境。無ければ、送られたまま両方に残る
//   options.voice … 「声をかける」の関数がある環境 / options.now … 声の時計(ミリ秒を返す関数)
//   options.play … 遊びごとのプレイ時間の関数がある環境
// options.missingProfileExtra … friend_profiles に message / records の列がまだ無い環境(第3弾のSQL未適用)を真似る
const createFakeFriendsServer = (options = {}) => {
  const db = { friend_codes: [], friend_links: [], friend_invites: [], friend_profiles: [], breeder_profiles: [] };
  const keys = {}, more = {}, details = {}, blocks = new Set();   // 印と、フレンドだけが読める中身({ [番号]: { [part]: { body, updated_at } } })
  const party = {}; // ビートクエストの隊 { [番号]: { body, friend, rank } }
  const play = {}, playOff = new Set(); // 遊びごとのプレイ時間 { [番号]: { [端末]: { s, c } } } と、見せない人
  const voices = [], voiceOff = new Set(), voiceNow = () => (options.now ? options.now() : Date.now()), jstDay = (ms) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
  const calls = { methods: [], deletes: 0, sqlRejects: 0, rpc: [], claims: [], direct: 0 };
  // 時刻は「いま」を起点に1秒ずつ進める(招待の有効期限の判定が実際の時計で動くように)
  const base = Date.now() - 60 * 1000;
  let clock = 0;
  const tick = () => new Date(base + (clock += 1000)).toISOString();

  // 絞り込みの文字列を行の述語にする。対応するのは eq / in / or(and(...)) だけ
  const parseFilter = (query) => {
    const preds = [];
    for (const [key, raw] of query.entries()) {
      if (['select', 'order', 'limit', 'on_conflict'].includes(key)) continue;
      if (key === 'or') {
        const inner = raw.slice(1, -1);
        const terms = inner.match(/and\([^)]*\)|[^,()]+\.eq\.[^,()]+/g) || [];
        const orPreds = terms.map((term) => {
          const pairs = (term.startsWith('and(') ? term.slice(4, -1).split(',') : [term]).map((t) => t.split('.eq.'));
          return (row) => pairs.every(([col, val]) => row[col] === val);
        });
        preds.push((row) => orPreds.some((fn) => fn(row)));
      } else if (raw.startsWith('eq.')) {
        preds.push((row) => row[key] === raw.slice(3));
      } else if (raw.startsWith('gte.')) {
        preds.push((row) => String(row[key]) >= raw.slice(4));
      } else if (raw.startsWith('in.(')) {
        const set = raw.slice(4, -1).split(',');
        preds.push((row) => set.includes(row[key]));
      }
    }
    return (row) => preds.every((fn) => fn(row));
  };

  const linkOf = (a, b) => db.friend_links.find((r) => pairKey(r.requester_id, r.target_id) === pairKey(a, b));
  const accepted = (id) => db.friend_links.filter((r) => r.status === 'accepted' && (r.requester_id === id || r.target_id === id)).length;
  // 関数。返り値は SQL の関数と同じ言葉
  const act = (me, other, what) => {
    if (me === other) return what === 'request' ? 'self' : 'error';
    const r = linkOf(me, other), mine = !!r && r.requester_id === me, mineBlock = !!r && r.status === 'blocked' && (r.blocked_by === me || blocks.has(`${me}>${other}`)), set = (x) => { const next = patchBlock(r, { blocked_by: null, ...x }); if (next) Object.assign(r, next, { updated_at: tick() }); };
    const add = (x) => db.friend_links.push({ requester_id: me, target_id: other, blocked_by: null, created_at: tick(), updated_at: tick(), ...x });
    if (what === 'request') {
      if (db.friend_links.filter((x) => x.requester_id === me && x.status === 'pending').length >= 30) return 'limit';
      if (r && r.status === 'accepted') return 'already';
      if (r && r.status === 'blocked') return mineBlock ? 'blocked-by-me' : 'unavailable';
      if (r && r.status === 'declined' && mine) return 'unavailable';
      if (r && r.status === 'pending' && mine) return 'pending';
      if (accepted(me) >= 50) return 'full';
      if (!r) { add({ status: 'pending' }); return 'sent'; }
      if (r.status === 'pending') { if (accepted(other) >= 50) return 'their-full'; set({ status: 'accepted' }); return 'accepted'; }
      set({ requester_id: me, target_id: other, status: 'pending' }); return 'sent';
    }
    if (what === 'block') { if (!r) add({ status: 'blocked', blocked_by: me }); else if (!mineBlock) set({ status: 'blocked', blocked_by: me }); return 'blocked'; }
    if (!r) return 'gone';
    if (what === 'accept' && r.status === 'pending' && !mine) { if (accepted(me) >= 50) return 'full'; if (accepted(other) >= 50) return 'their-full'; set({ status: 'accepted' }); return 'accepted'; }
    if (what === 'decline' && r.status === 'pending' && !mine) { set({ status: 'declined' }); return 'declined'; }
    if (what === 'cancel' && r.status === 'pending' && mine) { set({ status: 'removed' }); return 'cancelled'; }
    if (what === 'remove' && r.status === 'accepted') { set({ status: 'removed' }); return 'removed'; }
    if (what === 'unblock' && mineBlock) { if (!blocks.delete(`${me}>${other}`)) set({ status: 'removed' }); return 'unblocked'; }
    return 'gone';
  };
  // 2人のブロックは別々に残る。行に出るのは先の人の分だけで、後の人の分は blocks に控える
  const patchBlock = (r, next) => {
    if (r.status === 'blocked' && next.status === 'blocked' && next.blocked_by !== r.blocked_by) { blocks.add(`${next.blocked_by}>${r.blocked_by}`); return null; }
    const other = r.blocked_by === r.requester_id ? r.target_id : r.requester_id;
    if (r.status === 'blocked' && next.status === 'removed' && blocks.delete(`${other}>${r.blocked_by}`)) return { ...next, status: 'blocked', blocked_by: other };
    return next;
  };
  const known = (id, key) => !!key && (keys[id] === key || (more[id] || []).includes(key));
  const rpc = (name, p, token) => {
    calls.rpc.push(name);
    if (options.fail === name) return { status: 500, body: { message: 'internal' } };
    if (name === 'friend_key_claim') {
      calls.claims.push({ keys: p.p_keys, token });
      if (token && options.expired) return { status: 401, body: { code: 'PGRST303', message: 'JWT expired' } };
      if (!options.claim) { if (!keys[p.p_id]) keys[p.p_id] = p.p_key; }
      else if (options.claim(p, token) && !known(p.p_id, p.p_key)) more[p.p_id] = [...(more[p.p_id] || []), p.p_key];
      return { status: 200, body: known(p.p_id, p.p_key) ? 'ok' : 'taken' };
    }
    if (!known(p.p_id, p.p_key)) return { status: 401, body: { code: '42501', message: 'friend_key' } };
    if (name === 'friend_blocks_list') return { status: 200, body: [...blocks].filter((x) => x.startsWith(`${p.p_id}>`)).map((x) => x.split('>')[1]) };
    if (name === 'friend_link_act') return { status: 200, body: act(p.p_id, p.p_other, p.p_act) };
    if (name === 'friend_profile_put') {
      const row = { ...p.p_row, breeder_id: p.p_id }, at = tick();
      if (row.records) { row.records = { ...row.records }; [...(options.split ? ['nw'] : []), 'ev', 'bq'].forEach((k) => delete row.records[k]); }
      const old = db.friend_profiles.find((r) => r.breeder_id === p.p_id);
      if (old) Object.assign(old, row, { updated_at: at }); else db.friend_profiles.push({ ...row, updated_at: at });
      details[p.p_id] = { ...(details[p.p_id] || {}) };
      if (p.p_now) details[p.p_id].now = { body: p.p_now, updated_at: at }; else delete details[p.p_id].now;
      return { status: 204 };
    }
    // 声をかける(options.voice がある環境だけ。無ければ関数は404)。voices=置いてある声 / voiceOff=受け取らない人。サーバーの本文と同じ決まり
    if (/^friend_voice_/.test(name) && !options.voice) return null;
    if (name === 'friend_voice_accept') { if (p.p_on) voiceOff.delete(p.p_id); else voiceOff.add(p.p_id); return { status: 200, body: p.p_on }; }
    if (name === 'friend_voice_send') {
      const me = p.p_id, to = p.p_to, k = p.p_kind, t = voiceNow(), d = jstDay(t), l = linkOf(me, to), say = (body) => ({ status: 200, body });
      if (!['like', 'cheer', 'grats', 'play', 'thanks'].includes(k) || me === to) return say('error');
      if (!l || l.status !== 'accepted') return say('gone');
      if (voiceOff.has(to)) return say('off');
      const mine = voices.filter((v) => v.from === me && v.day === d), pair = mine.filter((v) => v.to === to && v.kind !== 'thanks');
      const heard = voices.find((v) => v.id === p.p_re && v.from === to && v.to === me && v.kind !== 'thanks');
      if (k === 'thanks') { if (!heard) return say('gone'); if (heard.thanked) return say('dup'); }
      else { if (pair.some((v) => v.kind === k)) return say('dup'); if (pair.length >= 3) return say('limit'); }
      if (mine.length >= 30) return say('limit-all');
      voices.push({ id: `00000000-0000-4000-8000-${String(voices.length + 1).padStart(12, '0')}`, from: me, to, kind: k, day: d, at: t, thanked: false });
      if (heard && k === 'thanks') heard.thanked = true;
      return say('sent');
    }
    if (name === 'friend_voice_list') {
      const me = p.p_id, t = voiceNow(), d = jstDay(t), f = {};
      db.friend_links.filter((l) => l.status === 'accepted' && [l.requester_id, l.target_id].includes(me)).forEach((l) => {
        const other = l.requester_id === me ? l.target_id : l.requester_id;
        const got = voiceOff.has(me) ? null : voices.filter((v) => v.to === me && v.from === other && v.at > t - 7 * 86400000).sort((x, y) => (y.kind !== 'thanks' && !y.thanked) - (x.kind !== 'thanks' && !x.thanked) || y.at - x.at)[0]; // お礼をまだ言っていない声が先
        f[other] = { off: voiceOff.has(other), sent: voices.filter((v) => v.from === me && v.to === other && v.day === d && v.kind !== 'thanks').map((v) => v.kind), got: got ? { id: got.id, k: got.kind, at: got.at, ty: got.thanked } : null };
      });
      return { status: 200, body: { on: !voiceOff.has(me), day: d, rest: Math.max(0, 30 - voices.filter((v) => v.from === me && v.day === d).length), f } };
    }
    // ビートクエストの隊(options.party がある環境だけ)。見せない・届いていない・ブロック中は、どれも同じ返事(body が null)
    if (/^beat_quest_party_(put|get|show)$/.test(name)) {
      if (!options.party) return null;
      const me = p.p_id, mine = party[me] || { body: null, friend: true, rank: true };
      if (name === 'beat_quest_party_put') { party[me] = { ...mine, body: p.p_body }; return { status: 200, body: { ok: true } }; }
      if (name === 'beat_quest_party_show') { const now = party[me] = { ...mine, friend: p.p_friend === null ? mine.friend : p.p_friend, rank: p.p_rank === null ? mine.rank : p.p_rank }; return { status: 200, body: { ok: true, friend: now.friend, rank: now.rank } }; }
      if (p.p_other === me) return { status: 200, body: { ok: true, ...mine } };
      const l = linkOf(me, p.p_other), his = party[p.p_other], ok = his && !(l && l.status === 'blocked') && (l && l.status === 'accepted' ? his.friend : his.rank);
      return { status: 200, body: { ok: true, body: ok ? his.body : null } };
    }
    // 遊びごとのプレイ時間(options.play がある環境だけ)。端末ごと・遊びごとに大きい方を残し、フレンドへは足した物だけを渡す
    if (/^friend_play_(put|list|show)$/.test(name)) {
      if (!options.play) return null;
      const me = p.p_id, join = (to, row) => { Object.keys(row.c).forEach((k) => { to.c[k] = Math.max(to.c[k] || 0, row.c[k]); }); to.s = [to.s, row.s].filter(Boolean).sort()[0] || null; return to; };
      if (name === 'friend_play_show') { if (p.p_on) playOff.delete(me); else playOff.add(me); return { status: 200, body: p.p_on }; }
      if (name === 'friend_play_put') { play[me] = play[me] || {}; Object.keys(p.p_rows).forEach((d) => { play[me][d] = join(play[me][d] || { s: null, c: {} }, p.p_rows[d]); }); return { status: 204 }; }
      const f = {};
      (p.p_ids || []).forEach((id) => { const l = linkOf(me, id); if (!l || l.status !== 'accepted' || playOff.has(id) || !play[id]) return;
        f[id] = Object.values(play[id]).reduce((a, r) => { Object.keys(r.c).forEach((k) => { a.c[k] = (a.c[k] || 0) + r.c[k]; }); a.s = [a.s, r.s].filter(Boolean).sort()[0] || null; return a; }, { s: null, c: {} }); });
      return { status: 200, body: { on: !playOff.has(me), mine: play[me] || {}, f } };
    }
    if (name === 'friend_details_put') {
      if (!['ev', 'bq'].includes(p.p_part)) return { status: 400, body: { code: '22023', message: 'friend_part' } };
      details[p.p_id] = { ...(details[p.p_id] || {}) };
      if (p.p_body) details[p.p_id][p.p_part] = { body: p.p_body, updated_at: tick() }; else delete details[p.p_id][p.p_part];
      return { status: 204 };
    }
    if (name === 'friend_details_list') {
      const out = [];
      Object.keys(details).forEach((id) => { const l = linkOf(p.p_id, id); if (id === p.p_id || !l || l.status !== 'accepted' || (p.p_ids && !p.p_ids.includes(id))) return;
        p.p_parts.forEach((part) => { if (details[id][part]) out.push({ breeder_id: id, part, ...details[id][part] }); }); });
      return { status: 200, body: out };
    }
    return null;
  };

  // { status, body } を返す。body は JSON にする前の値(無ければ undefined)
  const handle = (url, method = 'GET', bodyText = null, token = '') => {
    const u = new URL(url);
    const table = u.pathname.split('/rest/v1/')[1];
    calls.methods.push(method);
    if (table.startsWith('rpc/')) {
      const name = table.slice(4), hit = options.rpc ? rpc(name, JSON.parse(bodyText || '{}'), token) : null;
      return hit || { status: 404, body: { code: 'PGRST202', message: `Could not find the function public.${name} in the schema cache` } };
    }
    if (method !== 'GET' && /^friend_(links|profiles)$/.test(table)) {
      calls.direct += 1;
      if (options.closed) return { status: 401, body: { code: '42501', message: `permission denied for table ${table}` } };
    }
    if (!db[table]) return { status: 404, body: { code: 'PGRST205', message: `Could not find the table 'public.${table}'` } };
    const rows = db[table];
    if (method === 'DELETE') { calls.deletes += 1; return { status: 403, body: { message: 'permission denied' } }; }
    const columnMissing = () => ({ status: 400, body: { code: 'PGRST204', message: "Could not find the 'records' column of 'friend_profiles' in the schema cache" } });
    if (table === 'friend_profiles' && options.missingProfileExtra && method === 'GET' && /select=[^&]*(message|records)/.test(u.search)) return columnMissing();
    if (method === 'GET') {
      let out = rows.filter(parseFilter(u.searchParams));
      const limit = Number(u.searchParams.get('limit'));
      if (limit > 0) out = out.slice(0, limit);
      return { status: 200, body: out };
    }
    const body = bodyText ? JSON.parse(bodyText) : null;
    if (method === 'POST') {
      for (const item of body) {
        const row = { ...item };
        if (table === 'friend_profiles' && options.missingProfileExtra && ('message' in row || 'records' in row)) return columnMissing();
        if (table === 'friend_profiles' && row.message != null && String(row.message).length > 40) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
        if (table === 'friend_profiles' && row.records != null && JSON.stringify(row.records).length > 12000) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
        if (table === 'friend_codes') {
          if (rows.some((r) => r.breeder_id === row.breeder_id || r.friend_code === row.friend_code)) { calls.sqlRejects += 1; return { status: 409, body: { code: '23505' } }; }
          if (!/^[A-HJ-NP-Z2-9]{8}$/.test(row.friend_code)) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
          row.created_at = tick();
        } else if (table === 'friend_profiles') {
          const PLACES = ['home', 'battle', 'rhythm', 'multi', 'masu', 'market', 'other'];
          if (row.place != null && !PLACES.includes(row.place)) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
          if (row.play_seconds != null && row.play_seconds < 0) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
          if (row.favorite != null && JSON.stringify(row.favorite).length > 6000) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
          const old = rows.find((r) => r.breeder_id === row.breeder_id);
          if (old) { Object.assign(old, row, { updated_at: tick() }); continue; }   // on_conflict の上書き(1人1行)
          row.updated_at = tick();
        } else if (table === 'friend_invites') {
          if (row.sender_id === row.target_id || !/^[A-HJ-NP-Z2-9]{4}$/.test(row.room_code)) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
          // on_conflict の上書き(同じ2人は1行)。本番の表と同じく、created_at は送られた値だけを書く(送らなければ古いまま。
          // 前は上書きで時刻が進む作りにしていて、本番で2回目の招待が届かないのを見逃した。2026-10-26)
          const old = rows.find((r) => r.sender_id === row.sender_id && r.target_id === row.target_id);
          if (old) { Object.assign(old, row); continue; }
          row.created_at = row.created_at || tick();
        } else if (table === 'friend_links') {
          if (row.requester_id === row.target_id) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
          if (rows.some((r) => pairKey(r.requester_id, r.target_id) === pairKey(row.requester_id, row.target_id))) { calls.sqlRejects += 1; return { status: 409, body: { code: '23505' } }; }
          row.status = row.status || 'pending'; row.blocked_by = row.blocked_by || null;
          row.created_at = tick(); row.updated_at = row.created_at;
          if ((row.status === 'blocked') !== (row.blocked_by !== null)) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
        }
        rows.push(row);
      }
      return { status: 201 };
    }
    if (method === 'PATCH') {
      if (table === 'friend_codes') { calls.sqlRejects += 1; return { status: 403, body: { message: 'permission denied' } }; }
      for (const row of rows.filter(parseFilter(u.searchParams))) {
        const next = table === 'friend_links' ? patchBlock(row, { ...row, ...body }) : { ...row, ...body };
        if (!next) continue;
        if (next.status !== 'blocked') next.blocked_by = null;
        if ((next.status === 'blocked') !== (next.blocked_by !== null && next.blocked_by !== undefined)) { calls.sqlRejects += 1; return { status: 400, body: { code: '23514' } }; }
        Object.assign(row, next, { updated_at: tick() });
      }
      return { status: 204 };
    }
    return { status: 405 };
  };
  // 通信層(34-friends-api.jsx)の fetch の代わりに差し込む形
  const fetch = async (url, options = {}) => {
    const { status, body } = handle(url, options.method || 'GET', options.body || null, String((options.headers || {}).Authorization || '').replace(/^Bearer /, ''));
    return { ok: status >= 200 && status < 300, status, statusText: String(status), text: async () => (body === undefined ? '' : JSON.stringify(body)) };
  };
  return { db, keys, details, party, play, playOff, voices, voiceOff, options, calls, handle, fetch, tick, pairKey };
};

module.exports = { createFakeFriendsServer, pairKey };
