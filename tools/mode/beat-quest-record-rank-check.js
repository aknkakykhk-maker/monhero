#!/usr/bin/env node
// ビートクエストの順位(総合力・物語・モンスターのLv.・r1226-822)の、送る時の決まりを確かめる。ブラウザは使わない(1秒)。node tools/mode/beat-quest-record-rank-check.js
//   印が切の間は通信も保存もしない / 上がった時だけ送る / 3つまとめて1回 / 送れなければ控えを書かない / 体験版と本公開を混ぜない / 今ある3つの順位の印には触れない
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const part = (n) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', `${n}.jsx`), 'utf8'), SRC = part('39-beat-quest-record-rank'), KEY = 'mh_beat_quest_record_rank_v1';
const CORE = part('10-core'), R17 = part('17-release-changelog-login-missions'), data = (n) => fs.readFileSync(path.join(__dirname, '../../monster-hero/data', n), 'utf8');
const calc = SRC.slice(0, SRC.indexOf('const BEAT_QUEST_RECORD_RANK_CSS')), plain = (x) => JSON.parse(JSON.stringify(x));
const boot = ({ on = true, full = false, trial = true, reply = { ok: true } } = {}) => {
  const z = { slot: {}, can: true, calls: [], disk: {}, writes: [], members: [['Mocchi', 900, 500], ['Tiger', 1500, 700], ['Suezo', 100, 300]] };
  const ctx = vm.createContext({ console, AbortController, setTimeout, clearTimeout, Date, SUPABASE_URL: 'https://test.invalid', SB_HEADERS: {}, BEAT_QUEST_RELEASE: true, BEAT_QUEST_TRIAL: trial, beatQuestPortTryOn: () => false, ...(full ? { __mhBeatQuestFull: true } : {}),
    beatQuestForceRows: () => z.members.map(([sp, exp, v]) => ({ m: { sp, exp }, v })), beatQuestForceTotal: (r) => r.reduce((a, x) => a + x.v, 0), beatQuestLevelOf: (e) => ({ lv: 1 + Math.floor(e / 100) }), BEAT_QUEST_STORE: { get: () => ({}) }, beatQuestSlotToken: () => z.slot, beatQuestSlotCanAct: () => z.can,
    masmonPvpSelf: async () => ({ owner: 'me', key: 'k' }), storeGet: async (k, d) => { if (z.swap) z.can = false; return (k in z.disk ? z.disk[k] : d); }, storeSet: async (k, v) => { z.writes.push(k); z.disk[k] = plain(v); return true; },
    fetch: async (url, o) => { z.calls.push([String(url).split('/').pop(), JSON.parse(o.body)]); if (reply === 'down') throw Error('down'); if (reply === 'none') return { ok: false, status: 404, json: async () => ({ code: 'PGRST202' }) }; return { ok: true, json: async () => reply }; } });
  vm.runInContext(`const BEAT_QUEST_RECORD_RANK_RELEASE = ${on};\n` + calc + '\nthis.Q = { beatQuestRecordSend, beatQuestRecordFetch, beatQuestRecordStoryOf, beatQuestNormalizeRecordSent, beatQuestRecordNeed, beatQuestRecordName, rest: BEAT_QUEST_RECORD_REST };', ctx);
  return Object.assign(z, ctx.Q);
};
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('OK ' + name); } catch (e) { console.log(`NG ${name} — ${String((e && e.message) || e).split('\n')[0]}`); process.exitCode = 1; } };
const story = (k) => ({ cleared: Array.from({ length: k }, (_, i) => i + 1) }), me = { name: 'なまえ', icon: 'Mocchi', frame: null };
(async () => {
  await ok('印は切のまま・入口の板も同じ印で出し分ける', () => { assert(/^const BEAT_QUEST_RECORD_RANK_RELEASE = false;$/m.test(CORE)); assert(/trial && beatQuestRecordRankOn\(\) \? <BeatQuestRecordRankButton/.test(part('80-screen-rhythm-quest'))); });
  await ok('更新履歴とヘルプも同じ印で出し分ける', () => { assert(/get beatQuestRecordRank\(\) \{ return BEAT_QUEST_RECORD_RANK_RELEASE === true && this\.beatQuestTrial === true; \}/.test(R17)); for (const f of ['changelog.js', 'help.js']) assert(/releaseFlag:'beatQuestRecordRank'/.test(data(f)), f); });
  await ok('印が切の間・全部入りを見る抜け道では、通信も保存もしない', async () => { for (const o of [{ on: false }, { full: true }]) { const z = boot(o); await z.beatQuestRecordSend(story(3), me); await z.beatQuestRecordSend(story(3), me, true); assert.deepEqual([z.calls.length, z.writes.length], [0, 0]); } });
  await ok('3つまとめて1回で送り、控えを新しいキーにだけ書く', async () => { const z = boot(); await Promise.all([z.beatQuestRecordSend(story(7), me), z.beatQuestRecordSend(story(7), me)]); assert.equal(z.calls.length, 1); const r = z.calls[0][1].p_row; assert.deepEqual([r.season, r.force, r.story, r.exp, r.lv, r.sp, r.user_name], ['trial', 1500, 7, 1500, 16, 'Tiger', 'なまえ']); assert.deepEqual(z.writes, [KEY]); });
  await ok('上がっていなければ送らない・話が進めばすぐ・総合力だけなら10分あける・順位を開いた時は待たない', async () => {
    const z = boot(), go = (k, open) => z.beatQuestRecordSend(story(k), me, open); await go(7); await go(7); await go(7, true); assert.equal(z.calls.length, 1); await go(8); assert.equal(z.calls.length, 2);
    z.members[0][2] = 900; await go(8); assert.equal(z.calls.length, 2); await go(8, true); assert.equal(z.calls.length, 3); z.members[0][2] = 1000; z.disk[KEY].at -= 11 * 60000; await go(8); assert.equal(z.calls.length, 4); z.members[0][2] = 10; z.disk[KEY].at = 0; await go(1, true); assert.equal(z.calls.length, 4); });
  await ok('断られた・届かなかった時は、入口や種類を何度開いても10分は送らない。過ぎたらもう一度', async () => {
    for (const [reply, reason] of [['down', ''], ['none', ''], [{ ok: false, reason: 'closed' }, 'closed'], [{ ok: false, reason: 'locked' }, 'locked']]) { const z = boot({ reply }); for (let i = 0; i < 9; i++) await z.beatQuestRecordSend(story(2), me, i % 2 > 0); assert.deepEqual([z.calls.length, z.rest.reason, z.writes.length], [1, reason, 0]);
      await z.beatQuestRecordSend(story(2), me, true, true); assert.equal(z.calls.length, reason ? 1 : 2, '「もう1度読み込む」は、届かなかった時だけ送る'); const n = z.calls.length; z.rest.until = Date.now() - 1; await z.beatQuestRecordSend(story(2), me); assert.equal(z.calls.length, n + 1); } });
  await ok('待っている間にデータを替えたら送らない', async () => { const z = boot(); z.swap = true; await z.beatQuestRecordSend(story(2), me); assert.deepEqual([z.calls.length, z.writes.length], [0, 0]); });
  await ok('名前: 半分に切れた絵文字を落とす・絵文字は1字と数えて40字まで', () => { const z = boot(); assert.equal(z.beatQuestRecordName('そら\ud83d'), 'そら'); assert.equal(z.beatQuestRecordName('😀そら'), '😀そら'); assert.equal(Array.from(z.beatQuestRecordName('😀'.repeat(60))).length, 40); assert.equal(z.beatQuestRecordName(null), ''); });
  await ok('送れなかった時・断られた時は控えを書かず、休んだ後にもう一度送る', async () => { for (const reply of ['down', { ok: false, reason: 'busy' }, { ok: false, reason: 'closed' }, 'none']) { const z = boot({ reply }); await z.beatQuestRecordSend(story(2), me); z.rest.until = 0; await z.beatQuestRecordSend(story(2), me); assert.deepEqual([z.calls.length, z.writes.length], [2, 0]); } });
  await ok('体験版の控えがあっても、本公開では最初から送る', async () => { const z = boot({ trial: false }); z.disk[KEY] = { v: 1, season: 'trial', owner: 'me', force: 9e6, story: 10, exp: 9e6, at: Date.now() }; await z.beatQuestRecordSend(story(1), me); assert.deepEqual([z.calls.length, z.disk[KEY].season, z.disk[KEY].story], [1, 'main', 1]); });
  await ok('控えが壊れていても止まらない・とばした話は数えない', () => { const z = boot(); for (const x of [null, 3, 'x', [], { v: 2, force: 9 }, { v: 1, force: 'a', exp: -1, at: NaN }]) assert.deepEqual(plain(z.beatQuestNormalizeRecordSent(x)), { v: 1, season: '', owner: '', force: 0, story: 0, exp: 0, at: 0 }); assert.deepEqual([z.beatQuestRecordStoryOf({ cleared: [1, 2, 4] }), z.beatQuestRecordStoryOf(null)], [2, 0]); });
  await ok('読むのは1つの種類につき1分に1回・読めなければ null', async () => { const z = boot({ reply: { ok: true, total: 0, rows: [], me: null } }); await z.beatQuestRecordFetch('force', 'me'); await z.beatQuestRecordFetch('force', 'me'); assert.equal(z.calls.length, 1); await z.beatQuestRecordFetch('force', 'me', ['a', 'a']); assert.deepEqual(z.calls[1][1].p_ids, ['a', 'me']); for (const reply of ['down', 'none', { ok: false }, { ok: true }]) assert.equal(await boot({ reply }).beatQuestRecordFetch('lv', 'me'), null); });
  console.log(process.exitCode ? 'NG' : `すべて OK(${n}件)`);
})();
