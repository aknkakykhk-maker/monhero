#!/usr/bin/env node
// ビートクエストの演奏の曲と譜面(r1223-853・854・857)を確かめる。
//   node tools/mode/beat-quest-song-chart-check.js [--table <書き出す md>] [--full]
// 見ること: 曲・流れる所が違っても忙しさがそろう / ノーツが音の出だしに合う / 手の決まり / 段 D(難易度 + ランク)で必ず差が出る /
//   親指2本の物差しで押せない所が無い(配信中の譜面と同じ物差し)/ 取り寄せの上限と、遅い・失敗した時の曲の替わり方 /
//   くじ(直前と同じ曲は続かない・1つの戦いでかぶらない・ボス戦の最初はそのボスの曲・読めない時は読めている所で続ける)/ 曲の表が解析・mp3 と合う
// ばらつきの目安(自分で決めた): 同じ型・同じ段の中で、曲と所を変えた時の標準偏差が、1秒の個数 平均の3%以下・長さ 2%以下・速い連打の重さ 0.1以下・同時押しと空中の割合 0.03以下。
//   端の1つまで: 1秒の個数はどの組み合わせも平均の ±12% の中
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), P = 'monster-hero/src/parts/';
const A = process.argv.slice(2), FULL = A.includes('--full'), TABLE = A.includes('--table') ? A[A.indexOf('--table') + 1] : '';
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? `(${note})` : ''}`); };
const T = require('./rhythm-ref-tiers.js'); // 親指2本の物差し(配信中の譜面を測るのと同じ物)
const NET_MAX = Number(read(`${P}14-audio.jsx`).match(/QUEST_NET_MAX = ([\d.e]+)/)[1]); // ゲームの上限そのもの
const clips = { have: new Set(), whole: null, fail: false, kept: null, parts: new Map(), net: 0, slow: false };
const Audio_ = { isQuestPartKept: (s) => !!(s && clips.parts.has(s.id)), isQuestNetFull: () => clips.net >= NET_MAX, dropQuestParts: () => { clips.parts.clear(); clips.have.clear(); clips.net = 0; }, questWholeSong: () => clips.whole, hasQuestClip: (id) => clips.have.has(id), keepQuestClips: (ids) => { clips.kept = ids; for (const x of [...clips.have]) if (!ids.includes(x)) clips.have.delete(x); }, prepareQuestClip: (s) => { if (clips.slow) return new Promise(() => {}); const good = !clips.fail || clips.parts.has(s.id); if (good) { if (!clips.parts.has(s.id)) { clips.parts.set(s.id, s.to - s.from); clips.net += s.to - s.from; } clips.have.add(s.id); } return Promise.resolve(good); } };
const questContext = require('./lib/beat-quest-context');
const ctx = questContext({ Audio_, setTimeout: () => 0, Math, Object, Array, JSON, String, Number, Set, Map, Float32Array, Uint8Array, Promise, console, RHYTHM_LANE_COUNT: 6, ALL_PLAYER_MONSTERS: {}, beatQuestMemberStats: (m) => ({ sp: m.sp, lv: 1, atk: 14, hp: 100 }) });
const bgmSrc = require('./song-files/tracks').part('13-bgm-and-rhythm-settings.jsx', read(`${P}13-bgm-and-rhythm-settings.jsx`)), listSrc = read('monster-hero/data/rhythm-list.js');
const exp = read(`${P}39-beat-quest.jsx`).match(/^const beatQuestAdventureBaseExp = [^\n]+;/m)[0];
ctx.BGM_TRACK_BY_ID = Object.fromEntries([...bgmSrc.matchAll(/\{ id:'([^']+)',[^}]*?src:'([^']+)'/g)].map((m) => [m[1], { id: m[1], src: m[2] }]));
ctx.RHYTHM_SONGS = [...listSrc.matchAll(/songId:'([^']+)',[\s\S]{0,500}?bgmTrackId:'([^']+)'/g)].map((m) => ({ songId: m[1], bgmTrackId: m[2], artwork: '' }));
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${exp}\n${read(`${P}39-beat-quest-song-beats.jsx`)}\n${read(`${P}39-beat-quest-song-chart.jsx`)}\n${read(`${P}39-beat-quest-turn.jsx`)}\n${read(`${P}39-beat-quest-song-pick.jsx`)}
this.Q={BEAT_QUEST_SONG_BEATS,BEAT_QUEST_SONG_POOL,BEAT_QUEST_SONG_OWN,BEAT_QUEST_MINION_SONG_BY_SP,BEAT_QUEST_SONG_GRID,BEAT_QUEST_CHART_STYLE,beatQuestTechChart,beatQuestTechDan,beatQuestFoeLen,beatQuestGapLoad,beatQuestDraw,beatQuestSongTake,beatQuestSongWarm,beatQuestSongLeave,beatQuestSongQuit,beatQuestKeptSecs,BEAT_QUEST_DRAW,beatQuestSongSteps,beatQuestTechSong,beatQuestPlayedYet};`, ctx);
const { Q } = ctx, mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };

// 音の出だし(解析の値)
const on = {}; for (const d of ['tools/mode/authoring', 'tools/mode/beat-quest-beats']) for (const f of fs.readdirSync(path.join(ROOT, d)).filter((x) => x.endsWith('-v3-audio.json'))) { const x = JSON.parse(read(`${d}/${f}`)); on[path.basename(x.audio)] = x.onsets.map((o) => o.timeMs); }
const fileOf = (id) => { const g = Q.BEAT_QUEST_SONG_GRID[id], t = g.bgm || ctx.RHYTHM_SONGS.find((s) => s.songId === id).bgmTrackId; return path.basename(ctx.BGM_TRACK_BY_ID[t].src); };
const near = (a, t) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < t) lo = m + 1; else hi = m; } return Math.min(Math.abs((a[lo] ?? 1e9) - t), Math.abs((a[lo - 1] ?? -1e9) - t)); };
const measure = (c, id) => {
  const ns = c.notes, t = [...new Set(ns.map((n) => n.timeMs))].sort((a, b) => a - b), sec = (t[t.length - 1] - t[0]) / 1000; let load = 0, fast = 0, bad = '', hmin = 1e9;
  for (let i = 1; i < t.length; i++) { load += Q.beatQuestGapLoad(t[i] - t[i - 1]); if (t[i] - t[i - 1] < 130) fast++; }
  for (const x of t) { const at = ns.filter((n) => n.timeMs === x); if (at.length > 2 || (at.length === 2 && (at[0].lane < 3) === (at[1].lane < 3))) bad = '同時の置き方'; }
  for (const s of [0, 1]) { const a = ns.filter((n) => (n.lane < 3 ? 0 : 1) === s); for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], g = q.timeMs - p.timeMs; hmin = Math.min(hmin, g); if (g < 95) bad = '同じ手が95ms未満'; if (p.endTimeMs && q.timeMs < p.endTimeMs + 40) bad = '長押しの間に同じ手'; if (!!p.skyHeight !== !!q.skyHeight && q.timeMs - (p.endTimeMs || p.timeMs) < 160) bad = '地上と空中の行き来'; } }
  if (ns.some((n) => n.timeMs < c.section.startMs || (n.endTimeMs || n.timeMs) > c.section.endMs)) bad = '区間の外';
  const hit = on[fileOf(id)], r = (f) => ns.filter(f).length / ns.length; let peak = 0; for (const x of t) peak = Math.max(peak, t.filter((y) => y >= x && y < x + 1000).length);
  return { nps: ns.length / sec, sec, chord: (ns.length - t.length) / t.length, air: r((n) => n.skyHeight), load: load / t.length, fast: fast / t.length, peak, hmin, hit: r((n) => near(hit, n.timeMs) <= 30), bad };
};
const songs = Q.BEAT_QUEST_SONG_POOL, STY = Object.keys(Q.BEAT_QUEST_CHART_STYLE), HAB = ['eco', 'sure', 'crit', 'heavy', 'drain'];
const ROLE = { heal: 'heal', buff: 'cheer', debuff: 'drain', guard: 'guard', guts: 'guts' };
const techOf = (st, rank) => (HAB.includes(st) ? { id: `c-${st}`, habit: st, rank, power: 20 } : { id: `c-${st}`, habit: 'eco', rank, power: 20, role: ROLE[st], from: 'weapon' });
const cells = {}, bySong = {}; let total = 0; const bads = {}, hard = {}; let thumbs = 0;
for (const st of STY) for (const D2 of [0, 2, 4, 6, 8, 10, 12]) for (const foe of HAB.includes(st) ? [false, true] : [false]) for (const id of songs) {
  const D = D2 / 2, tier = Math.max(1, Math.min(5, Math.round(D))), rank = 3 + (D - tier) * 2, n = Q.BEAT_QUEST_SONG_BEATS[id].s.length;
  for (let k = foe ? 1 : 0; k < n; k += FULL ? 1 : 4) {
    const c = Q.beatQuestTechChart(techOf(st, rank), id, tier, foe, false, { k, seed: k * 977 + D2 }), m = measure(c, id); total++;
    const draft = T.fromRuntime(c.notes); thumbs++; for (const p of ['landscape', 'portrait']) for (const x of T.thumbCheck(draft, T.THUMB_PROFILES[p]).issues) if (x.kind === 'impossible') hard[`${st}|${D}|${id}|${k} ${x.why}`] = 1;
    if (m.bad) bads[m.bad] = (bads[m.bad] || 0) + 1;
    if (!foe) (cells[`${st}|${D}`] = cells[`${st}|${D}`] || []).push(m);
    if (!foe && HAB.includes(st)) (bySong[id] = bySong[id] || []).push({ ...m, D });
  }
}
ok('手の決まりを全部守る(同時は2つまで左右・同じ手95ms・長押しの間・地上と空中)', !Object.keys(bads).length, `${total}本${Object.keys(bads).length ? JSON.stringify(bads) : ''}`);
ok('親指2本の物差しで「押せない」所が無い(横持ち・縦持ち。同じ手の叩き直し105ms・指の速さ)', !Object.keys(hard).length, `${thumbs}本${Object.keys(hard).length ? `・${Object.keys(hard).length}か所 ${Object.keys(hard).slice(0, 3).join(' / ')}` : ''}`);
const spread = (key) => Math.max(...Object.values(cells).map((a) => sd(a.map((m) => m[key]))));
const npsSd = Math.max(...Object.values(cells).map((a) => sd(a.map((m) => m.nps)) / mean(a.map((m) => m.nps)))), npsEdge = Math.max(...Object.values(cells).map((a) => { const v = mean(a.map((m) => m.nps)); return Math.max(...a.map((m) => Math.abs(m.nps / v - 1))); }));
ok('曲・所が違っても、1秒の個数がそろう(標準偏差3%以下・端でも12%以内)', npsSd <= 0.03 && npsEdge <= 0.12, `最大 ${(npsSd * 100).toFixed(1)}%・端 ${(npsEdge * 100).toFixed(1)}%`);
ok('長さがそろう(標準偏差2%以下)', spread('sec') / 4.9 <= 0.02, `最大 ${(spread('sec') * 1000).toFixed(0)}ms`);
const loadSd = Object.entries(cells).map(([k, a]) => [k, sd(a.map((m) => m.load))]).sort((a, b) => b[1] - a[1]);
ok('速い連打の重さがそろう(標準偏差0.1以下)', loadSd[0][1] <= 0.1, `最大 ${loadSd[0][0]} ${loadSd[0][1].toFixed(3)}`);
ok('同時押し・空中の割合がそろう(標準偏差0.03以下)', spread('chord') <= 0.03 && spread('air') <= 0.03, `${spread('chord').toFixed(3)} / ${spread('air').toFixed(3)}`);
const atkHit = Object.entries(cells).filter(([k]) => HAB.includes(k.split('|')[0])).flatMap(([, a]) => a.map((m) => m.hit)), songHit = Object.entries(bySong).map(([id, a]) => [id, mean(a.map((m) => m.hit))]).sort((a, b) => a[1] - b[1]);
ok('ノーツが音の出だし(±30ms)に合う: 平均90%以上・どの曲も75%以上', mean(atkHit) >= 0.9 && songHit[0][1] >= 0.75, `平均 ${(mean(atkHit) * 100).toFixed(1)}%・いちばん低い曲 ${songHit[0][0]} ${(songHit[0][1] * 100).toFixed(1)}%`);
// 段 D
const D = (rank, tier) => Q.beatQuestTechDan({ rank }, tier), nOf = (rank, tier, foe) => mean(songs.slice(0, 9).map((id) => Q.beatQuestTechChart(techOf('eco', rank), id, tier, foe).notes.length));
ok('段 D は、どの難易度でもランク1〜5で必ず上がる(端でも差が残る)', [1, 2, 3, 4, 5].every((t) => [1, 2, 3, 4].every((r) => D(r + 1, t) - D(r, t) === 0.5 && nOf(r + 1, t, false) > nOf(r, t, false) && nOf(r + 1, t, true) > nOf(r, t, true))));
ok('防ぐ譜面の長さは、ランク1〜5でなめらかに(60%→100%)', [1, 2, 3, 4, 5].every((r) => Math.abs(Q.beatQuestFoeLen({ rank: r }) - (0.5 + r / 10)) < 1e-9));
{ const f = (foe) => songs.map((id) => measure(Q.beatQuestTechChart(techOf('eco', 5), id, 3, foe, false, { k: 1, seed: 5 }), id).nps), a = mean(f(false)), b = mean(f(true)); ok('味方の技と敵の技で、同じランクなら忙しさが同じ(3%以内)', Math.abs(a / b - 1) <= 0.03, `${a.toFixed(2)} / ${b.toFixed(2)}`); }
{ const t = techOf('crit', 3), a = Q.beatQuestTechChart(t, 'rpg', 2, false, false, { k: 1, seed: 1 }), b = Q.beatQuestTechChart(t, 'rpg', 2, false, false, { k: 1, seed: 2 }), c = Q.beatQuestTechChart(t, 'rpg', 2, false, false, { k: 1, seed: 1 }); ok('同じ曲・同じ所でも、くじの種が違えば並びが違う・同じ種なら同じ', JSON.stringify(a.notes) !== JSON.stringify(b.notes) && JSON.stringify(a.notes) === JSON.stringify(c.notes)); }
// くじ
(async () => {
  const boss = { bossId: 'x', songId: 'emerald_rush', tier: 2, foe: { kind: 'boss' }, log: [], run: { seed: 1, step: 2 } }, seq = [];
  for (let i = 0; i < 60; i++) { Q.beatQuestSongWarm(boss); await Promise.resolve(); await Promise.resolve(); const t = Q.beatQuestSongTake(boss); seq.push(t.songId); boss.log.push({ k: 'ally' }); }
  ok('ボス戦の最初は、そのボスの曲・2回目からはくじ', seq[0] === 'emerald_rush' && new Set(seq.slice(1, 12)).size === 11, seq.slice(0, 5).join('→'));
  // くじから外した原曲(r1226-388)も、ボスの最初の演奏では今までどおり流れる。途中のセーブに残っていても、開き直した戦いはくじの曲で続く
  { const own = Q.BEAT_QUEST_SONG_OWN, sp = new Set(Object.values(Q.BEAT_QUEST_MINION_SONG_BY_SP)), at = (id, log) => ({ ...boss, songId: id, log });
    const first = own.every((id) => { Q.beatQuestSongQuit(); const t = Q.beatQuestSongTake(at(id, [])); return t.songId === id && !!t.clip; });
    const back = own.every((id) => { Q.beatQuestSongQuit(); return Array.from({ length: 30 }, () => Q.beatQuestDraw(at(id, [{ k: 'ally' }]))).every((d) => songs.includes(d.songId) && Q.BEAT_QUEST_SONG_BEATS[d.songId].s[d.k]); });
    ok('くじから外した原曲も、ボスの最初の演奏では流れる・途中から開き直した戦いは、くじの曲で続く', first && back && own.every((id) => sp.has(id) || ['glass_crown', 'rebellion'].includes(id)), `${own.length}曲`); Q.beatQuestSongQuit(); clips.have.clear(); }
  ok('直前と同じ曲は続かない', seq.every((x, i) => !i || x !== seq[i - 1]));
  ok('1つの戦いの中で、全部の曲を使い切るまでかぶらない', new Set(seq.slice(0, songs.length)).size === songs.length, `${songs.length}曲`);
  ok('持つ音は、使っている1つと次の1つだけ', clips.have.size <= 2, `${clips.have.size}`);
  const mid = { ...boss, log: [{ k: 'ally' }], run: { seed: 9, step: 0 } }; Q.beatQuestSongLeave(); ok('途中で閉じて開き直した戦いは、ボスの曲へ戻らずくじから', Array.from({ length: 12 }, () => Q.beatQuestDraw(mid).songId).some((x) => x !== 'emerald_rush'));
  ok('「何もしない」「ためる」「EX」の後でも、最初の演奏はボスの曲', !Q.beatQuestPlayedYet({ log: [{ k: 'rest' }, { k: 'idle' }, { k: 'foe' }, { k: 'ex' }] }) && Q.beatQuestPlayedYet({ log: [{ k: 'foe' }] }));
  const min = { bossId: 'm', songId: 'rpg', tier: 2, foe: { kind: 'minion' }, log: [], run: { seed: 3, step: 0 } }; ok('手下戦は最初からくじ', new Set(Array.from({ length: 30 }, () => { Q.beatQuestSongLeave(); return Q.beatQuestDraw(min).songId; })).size > 8);
  Q.beatQuestSongQuit(); clips.have.clear(); clips.fail = false; Q.beatQuestSongWarm(min); await Promise.resolve(); await Promise.resolve(); const good = Q.beatQuestSongTake(min); clips.fail = true; Q.beatQuestSongWarm(min); for (let i = 0; i < 5; i++) await Promise.resolve(); const again = Q.beatQuestSongTake(min);
  ok('次が読めなかった時は、読めている所で続ける(並びは変わる)', again.songId === good.songId && again.k === good.k && again.seed !== good.seed);
  // 次が読めない・遅い・上限(r1223-853 の後の直し)
  const tick = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); }, turn = async () => { Q.beatQuestSongWarm(min); await tick(); const t = Q.beatQuestSongTake(min); min.log.push({ k: 'ally' }); return t; };
  Q.beatQuestSongQuit(); clips.fail = false; min.log = []; for (let i = 0; i < 4; i++) await turn();
  clips.slow = true; const crawl = []; for (let i = 0; i < 12; i++) { crawl.push(await turn()); } ok('次が間に合わない時も、覚えている別の曲へ替わる(同じ曲が続かない)', crawl.every((t, i) => !i || t.songId !== crawl[i - 1].songId) && crawl.every((t) => clips.parts.has(t.clip.id)), crawl.slice(0, 5).map((t) => t.songId).join('→'));
  ok('その間も、持つ広げた音は2つまで', clips.have.size <= 2, `${clips.have.size}`); clips.slow = false;
  Q.beatQuestSongQuit(); min.log = []; for (let i = 0; i < 3; i++) await turn(); const had = clips.parts.size; clips.fail = true; for (let i = 0; i < 8; i++) await turn(); clips.fail = false; for (let i = 0; i < 8; i++) await turn(); ok('取り寄せに失敗し続けた後でも、電波が戻れば新しい曲へ戻る', clips.parts.size > had + 3, `${had}→${clips.parts.size}`);
  // 通信の量の目安は、くじの曲数から出す(窓口 2026-12-27・r1226-114。曲が増えた分だけ増える。27曲の時は 4.78MB × 1.11 = 5.3MB)。曲が増えていないのに重くなったら、下の1曲あたりの上限で赤
  const partOf = songs.map((id) => Q.BEAT_QUEST_SONG_BEATS[id].s.map((x) => x[3] - x[2])), lap = partOf.reduce((a, p) => a + mean(p), 0), one = lap / songs.length, big = Math.max(...partOf.flat()), limit = lap * 1.11;
  ok('1曲あたりの取り寄せの重さは、今と同じくらい(平均 185KB まで・いちばん重い所 360KB まで)', one <= 185e3 && big <= 360e3, `平均 ${Math.round(one / 1e3)}KB・最大 ${Math.round(big / 1e3)}KB`);
  ok('ゲームの上限は、くじを1周できて、余らせすぎない(1周の平均の 1〜1.03倍)', NET_MAX >= lap && NET_MAX <= lap * 1.03, `上限 ${(NET_MAX / 1e6).toFixed(2)}MB・1周 ${(lap / 1e6).toFixed(2)}MB`);
  { let worst = 0, few = 99; for (let n = 0; n < 40; n++) { Q.beatQuestSongQuit(); min.log = []; const s = []; for (let i = 0; i < 60; i++) s.push((await turn()).songId); worst = Math.max(worst, clips.net); few = Math.min(few, new Set(s).size); if (s.some((x, i) => i && x === s[i - 1])) worst = 1e9; } ok('60回の長い戦いでも、新しく取り寄せるのは1周ぶんの1.11倍まで・全曲流れる・同じ曲は続かない', worst <= limit && few >= songs.length, `最大 ${(worst / 1e6).toFixed(1)}MB(目安 ${(limit / 1e6).toFixed(2)}MB)・いちばん少なくて ${few}曲`); }
  Q.beatQuestSongLeave(); ok('戦いを離れても取り寄せた所は覚えていて、クエストを出たら捨てる', clips.parts.size > 0 && (Q.beatQuestSongQuit(), clips.parts.size === 0));
  clips.whole = 'audio/' + fileOf('rpg'); ok('途中だけを返さない置き場では、届いた1曲の中で所だけを変える', Array.from({ length: 8 }, () => Q.beatQuestDraw(min)).every((d) => d.songId === 'rpg')); clips.whole = null;
  const story = read(`${P}80-screen-rhythm-quest.jsx`), want = { 2: 'monster_hero', 3: 'emerald_rush', 6: 'glass_crown', 9: 'rebellion' };
  ok('社長が選んだボスの曲(第2・3・6・9話)', Object.entries(want).every(([no, s]) => new RegExp(`\\n  ${no}: Object\\.freeze\\(\\{[^\\n]*song: '${s}'`).test(story)));
  let same = true; try { execFileSync(process.execPath, [path.join(__dirname, 'beat-quest-song-beats-build.js'), '--check'], { stdio: 'pipe' }); } catch (_) { same = false; } ok('曲の表は、解析と mp3 から作った物と同じ', same);
  if (TABLE) {
    const f = (v, n = 2) => v.toFixed(n), row = (a, k, n) => `${f(mean(a.map((m) => m[k])), n)} ± ${f(sd(a.map((m) => m[k])), n)}`;
    fs.writeFileSync(TABLE, `## 段ごと(攻撃の型5つ・${songs.length}曲・全部の所)\n\n| 型 | 段 D | 長さ(秒) | 1秒の個数 | 同時押し | 空中 | 間130ms未満 | 1秒の最大 | 音に合う |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${Object.entries(cells).map(([k, a]) => `| ${k.replace('|', ' | ')} | ${row(a, 'sec')} | ${row(a, 'nps')} | ${row(a, 'chord')} | ${row(a, 'air')} | ${row(a, 'fast')} | ${row(a, 'peak', 1)} | ${f(mean(a.map((m) => m.hit)) * 100, 0)}% |`).join('\n')}\n\n## 曲ごと(段 0〜6 の平均)\n\n| 曲 | 1秒の個数 | 長さ(秒) | 間130ms未満 | 音に合う |\n| --- | --- | --- | --- | --- |\n${Object.entries(bySong).map(([id, a]) => `| ${id} | ${f(mean(a.map((m) => m.nps)))} | ${f(mean(a.map((m) => m.sec)))} | ${f(mean(a.map((m) => m.fast)))} | ${f(mean(a.map((m) => m.hit)) * 100, 0)}% |`).join('\n')}\n`);
  }
  console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
})();
